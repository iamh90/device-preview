(() => {
  if (window.__dpSyncInstalled || window.parent === window) return;
  window.__dpSyncInstalled = true;

  const prefix = 'device-preview-tile:';
  const tileKey = typeof window.name === 'string' && window.name.startsWith(prefix)
    ? window.name.slice(prefix.length)
    : '';
  const parentOrigin = location.origin;

  function decodeBase64Url(input) {
    try {
      const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
      const padded = normalized + '='.repeat((4 - normalized.length % 4) % 4);
      return atob(padded);
    } catch { return null; }
  }

  function currentTargetUrl() {
    const match = location.pathname.match(/^\/__p\/([^/]+)(\/.*)?$/);
    if (!match) return location.href;
    const origin = decodeBase64Url(match[1]);
    if (!origin) return location.href;
    const rest = match[2] || '/';
    return origin + rest + location.search + location.hash;
  }

  function post(payload) {
    if (!tileKey) return;
    try {
      window.parent.postMessage({ __dpSync: 1, tileKey, ...payload }, parentOrigin);
    } catch { /* Ignore cross-origin parent errors. */ }
  }

  // 稳定元素定位符生成与回查（用于同页多端镜像点击与输入）
  function cssEscapeSafe(value) {
    return typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(value) : String(value).replace(/([^\w-])/g, '\\$1');
  }

  function selectorFor(el) {
    if (!el || el.nodeType !== 1) return null;
    if (el.id) return '#' + cssEscapeSafe(el.id);
    const parts = [];
    let node = el;
    for (let depth = 0; node && node.nodeType === 1 && depth < 6; depth++) {
      let part = node.tagName.toLowerCase();
      if (node.id) {
        parts.unshift('#' + cssEscapeSafe(node.id));
        break;
      }
      const testId = node.getAttribute('data-testid');
      if (testId) {
        parts.unshift(part + '[data-testid="' + cssEscapeSafe(testId) + '"]');
        break;
      }
      const name = node.getAttribute('name');
      if (name && /^(input|textarea|select|button)$/i.test(node.tagName)) {
        part += '[name="' + cssEscapeSafe(name) + '"]';
      }
      const parent = node.parentElement;
      if (parent) {
        const siblings = Array.from(parent.children).filter(child => child.tagName === node.tagName);
        if (siblings.length > 1) part += ':nth-of-type(' + (siblings.indexOf(node) + 1) + ')';
      }
      parts.unshift(part);
      if (part === 'body' || part === 'main') break;
      node = parent;
    }
    return parts.join(' > ');
  }

  function describeElement(el) {
    const target = el?.closest?.('a, button, input, textarea, select, label, [role="button"], [role="tab"], summary') ?? el;
    if (!target || target.nodeType !== 1) return null;
    return {
      selector: selectorFor(target),
      tag: target.tagName.toLowerCase(),
      text: (target.textContent || '').trim().slice(0, 48),
      href: target.getAttribute?.('href') || '',
    };
  }

  function findElement(desc) {
    if (!desc) return null;
    if (desc.selector) {
      try {
        const hit = document.querySelector(desc.selector);
        if (hit) return hit;
      } catch { /* Fallback below. */ }
    }
    if (desc.href && desc.tag === 'a') {
      const link = Array.from(document.querySelectorAll('a[href]')).find(a => a.getAttribute('href') === desc.href);
      if (link) return link;
    }
    if (desc.text && desc.tag) {
      const match = Array.from(document.querySelectorAll(desc.tag)).find(node => (node.textContent || '').trim().slice(0, 48) === desc.text);
      if (match) return match;
    }
    return null;
  }

  function parseRgb(color) {
    const match = String(color || '').match(/rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)(?:[\s,/]+([\d.]+))?\s*\)/i);
    if (!match) return null;
    const alpha = match[4] === undefined ? 1 : Number(match[4]);
    if (alpha < 0.25) return null;
    return [Number(match[1]), Number(match[2]), Number(match[3])];
  }

  function detectStatusHint() {
    const fullscreen = Boolean(document.fullscreenElement);
    let hasBuiltinStatusBar = false;
    const candidates = document.querySelectorAll('.native-status, [data-status-bar], [class*="status-bar"], [class*="statusbar"]');
    for (const el of candidates) {
      const rect = el.getBoundingClientRect();
      if (rect.top >= -2 && rect.top <= 48 && rect.height >= 16 && rect.height <= 64 && rect.width >= window.innerWidth * 0.6) {
        hasBuiltinStatusBar = true;
        break;
      }
    }
    let tone = 'light';
    const topEl = document.elementFromPoint(Math.min(20, window.innerWidth / 2), 6);
    const probes = [topEl, topEl?.parentElement, document.body, document.documentElement];
    for (const node of probes) {
      if (!node || node.nodeType !== 1) continue;
      const rgb = parseRgb(getComputedStyle(node).backgroundColor);
      if (!rgb) continue;
      const luminance = (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;
      tone = luminance < 0.45 ? 'dark' : 'light';
      break;
    }
    post({ kind: 'statusHint', fullscreen, hasBuiltinStatusBar, tone });
  }

  let modes = {};
  function protectedInput(el) {
    const meta = [el.type, el.name, el.id, el.autocomplete, el.placeholder, el.getAttribute('aria-label')].join(' ');
    return /password|passcode|one.time|otp|pin\b|cc-|card|cvc|cvv|secret|token|captcha|verification|密码|验证码|银行卡|身份证|安全码/i.test(meta) ||
      ['file','hidden','submit','image'].includes(el.type);
  }
  function unsafeClick(el) {
    return el.closest('a,area,form button:not([type=button]),input,select,textarea,label,[contenteditable],button[type=submit],button[type=reset],[role=link]') ||
      (el.closest('button')?.form && el.closest('button').type === 'submit');
  }
  let suppressScrollUntil = 0;
  let suppressInputUntil = 0;
  let scrollFrame = 0;
  let lastScrollTarget = null;

  function emitScroll(target) {
    if (!modes.scroll || Date.now() < suppressScrollUntil) return;
    const isRoot = !target || target === document || target === window || target === document.documentElement || target === document.body;
    const scroller = isRoot ? (document.scrollingElement || document.documentElement) : target;
    if (!scroller) return;
    const maxScroll = Math.max(0, scroller.scrollHeight - (isRoot ? window.innerHeight : scroller.clientHeight));
    const scrollTop = isRoot ? window.scrollY : scroller.scrollTop;
    const ratio = maxScroll > 0 ? scrollTop / maxScroll : 0;
    post({
      kind: 'scroll',
      isRoot,
      selector: isRoot ? null : selectorFor(scroller),
      scrollTop,
      ratio,
    });
  }

  window.addEventListener('scroll', event => {
    if (Date.now() < suppressScrollUntil) return;
    lastScrollTarget = event.target;
    if (scrollFrame) return;
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = 0;
      emitScroll(lastScrollTarget);
    });
  }, true);

  document.addEventListener('click', event => {
    if (!event.isTrusted || !modes.click || unsafeClick(event.target)) return;
    const desc = describeElement(event.target);
    if (!desc) return;
    post({ kind: 'click', desc });
  }, true);

  function emitInput(event) {
    if (!event.isTrusted || Date.now() < suppressInputUntil) return;
    const el = event.target;
    if (!el || !/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
    if (!modes.input || protectedInput(el)) return;
    const desc = describeElement(el);
    if (!desc) return;
    post({
      kind: 'input',
      desc,
      value: el.value,
      checked: el.checked,
      selectedIndex: el.selectedIndex,
      inputType: el.type || '',
    });
  }
  document.addEventListener('input', emitInput, true);
  document.addEventListener('change', emitInput, true);

  function emitNavigate() {
    post({ kind: 'navigate', url: currentTargetUrl() });
    setTimeout(detectStatusHint, 120);
  }
  const origPush = history.pushState;
  const origReplace = history.replaceState;
  history.pushState = function (...args) {
    const out = origPush.apply(this, args);
    emitNavigate();
    return out;
  };
  history.replaceState = function (...args) {
    const out = origReplace.apply(this, args);
    emitNavigate();
    return out;
  };
  window.addEventListener('popstate', emitNavigate);
  window.addEventListener('hashchange', emitNavigate);
  document.addEventListener('fullscreenchange', detectStatusHint);

  function setNativeValue(el, value) {
    const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype
      : el.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
    if (descriptor?.set) descriptor.set.call(el, value);
    else el.value = value;
  }

  window.addEventListener('message', event => {
    if (event.source !== parent || event.origin !== parentOrigin) return;
    const data = event.data;
    if (!data || data.__dpSync !== 1) return;
    if (data.kind === 'modes') { modes = data.modes; return; }
    if (!modes[data.kind]) return;
    if (data.kind === 'scroll') {
      suppressScrollUntil = Date.now() + 180;
      const scroller = data.isRoot
        ? (document.scrollingElement || document.documentElement)
        : (data.selector ? document.querySelector(data.selector) : null);
      if (!scroller) return;
      const maxScroll = Math.max(0, scroller.scrollHeight - (data.isRoot ? window.innerHeight : scroller.clientHeight));
      const nextTop = maxScroll > 0 ? Math.round(data.ratio * maxScroll) : 0;
      if (data.isRoot) window.scrollTo(window.scrollX, nextTop);
      else scroller.scrollTop = nextTop;
      return;
    }
    if (data.kind === 'click') {
      const target = findElement(data.desc);
      if (!target || unsafeClick(target)) return;
      try { target.click(); } catch { /* Ignore */ }
      return;
    }
    if (data.kind === 'input') {
      const target = findElement(data.desc);
      if (!target || protectedInput(target)) return;
      suppressInputUntil = Date.now() + 150;
      if (target.type === 'checkbox' || target.type === 'radio') {
        target.checked = Boolean(data.checked);
        target.dispatchEvent(new Event('change', { bubbles: true }));
      } else {
        setNativeValue(target, data.value ?? '');
        target.dispatchEvent(new Event('input', { bubbles: true }));
        target.dispatchEvent(new Event('change', { bubbles: true }));
      }
      return;
    }
    if (data.kind === 'navigate' && typeof data.proxyUrl === 'string') {
      if (location.pathname + location.search + location.hash !== data.proxyUrl) {
        location.assign(data.proxyUrl);
      }
    }
  });

  // Only forward modified wheel gestures from this trusted preview.
  window.addEventListener('wheel', event => {
    if (!event.isTrusted || event.altKey || !(event.ctrlKey || event.metaKey || event.shiftKey)) return;
    event.preventDefault();
    event.stopPropagation();
    post({ kind: 'canvas-wheel', ctrlKey: event.ctrlKey, metaKey: event.metaKey,
      shiftKey: event.shiftKey, deltaMode: event.deltaMode, deltaX: event.deltaX, deltaY: event.deltaY,
      x: event.clientX / innerWidth, y: event.clientY / innerHeight });
  }, { capture: true, passive: false });
  window.addEventListener('keydown', event => {
    if (!event.isTrusted || !(event.ctrlKey || event.metaKey) || event.key !== '0' || event.altKey || event.shiftKey) return;
    if (window.parent.document.getElementById('canvas-reset')?.hidden === false) {
      event.preventDefault();
      post({ kind: 'canvas-reset' });
    }
  }, true);
  post({ kind: 'ready' });
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      emitNavigate();
      detectStatusHint();
    }, { once: true });
  } else {
    emitNavigate();
    detectStatusHint();
  }
  window.addEventListener('load', detectStatusHint, { once: true });
})();
