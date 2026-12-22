import { tr, modelName, lang } from './i18n.mjs';
import { deviceHardware, presets, previewGeometry, rotateDevice } from './devices.mjs';
import {
  calibrate,
  framePositionByKey,
  monitorWidth,
  pixelsPerMillimetre,
  projectUrl,
  resizeAnchor,
  resizeScale,
  zoomLimits,
} from './scale.mjs';

const element = id => document.getElementById(id);
const stage = element('stage');
const board = element('board');
const canvasReset = element('canvas-reset');
const extentBox = element('canvas-extent');
let canvasZoom = 1, canvasLeft = 0, canvasTop = 0, canvasBounds;
function canvasCenter(width) {
  return {
    x: (stage.scrollLeft - canvasLeft) / canvasZoom + Math.max(margin, (stage.clientWidth / canvasZoom - width) / 2),
    y: (stage.scrollTop - canvasTop) / canvasZoom + topMargin,
  };
}
const addressInput = element('address');
const clearAddressButton = element('clear-address');
const reloadPreviewButton = element('reload-preview');
const bookmarkButton = element('bookmark-address');
const syncToggleButton = element('sync-toggle');
const globalStatusToggleButton = element('global-status-toggle');
const catalogPanel = document.querySelector('.catalog-panel');
const catalogBody = element('catalog-body');
const deviceSearch = element('device-search');
const searchEmpty = element('search-empty');
const arrangeBoardButton = element('arrange-board');
const toggleCatalogButton = element('more-devices');
const catalogList = catalogBody.querySelector('.catalog-body');
const brandOptions = element('brand-options');
const desktopForm = element('desktop-form');
const desktopPresets = { fhd: [1920, 1080], qhd: [2560, 1440], uhd: [3840, 2160] };
const profilePicker = element('profiles');
const monitorForm = element('monitor-form');
const customForm = element('custom-form');
const rulerLine = element('ruler-line');
const quickRuler = element('quick-ruler');
const quickRulerLine = element('quick-ruler-line');
const singleFooter = element('single-footer');
const singleDevice = element('single-device');
const singleDimensions = element('single-dimensions');
const singleNote = element('single-note');
const singleActual = element('single-actual');
const singleHandheld = element('single-handheld');
const singleFit = element('single-fit');
const singleRange = element('single-range');
const singleReadout = element('single-readout');
const saveHandheldQuick = element('save-handheld-quick');
const handheldPanel = element('handheld-panel');
const handheldStatus = element('handheld-status');
const saveHandheldButton = element('save-handheld');
const clearHandheldButton = element('clear-handheld');
const zoomOutButton = element('zoom-out');
const zoomInButton = element('zoom-in');
const deviceReloadButton = element('device-reload');
const settingsKey = 'device-preview.settings.v1';
const pageKey = 'device-preview.target.v1';
const workspaceKey = 'device-preview.workspace.v1';
const collectionsKey = 'device-preview.collections.v1';

function stored(type, key, fallback) {
  try { return JSON.parse(window[type].getItem(key)) ?? fallback; }
  catch { return fallback; }
}
function save(type, key, value) {
  try { window[type].setItem(key, JSON.stringify(value)); }
  catch { /* Still usable for this page. */ }
}
const catalog = new Map(presets.map(([id, label, width, height]) => {
  const type = id.startsWith('ipad-') ? '平板' :
    /^(iphone-duo-|pura-x-|pura-max-|mate-x6-|pocket-2$)/.test(id) ? '折叠屏手机' : '手机';
  const geometry = previewGeometry(id, type, width, height);
  const millimetresPerPixel = geometry.screenWidthMm / width;
  return [id, {
    id,
    label: modelName(label),
    type,
    layout: [width, height],
    geometry,
    hardware: deviceHardware(id, type),
    screenMm: [geometry.screenWidthMm, geometry.screenHeight * millimetresPerPixel],
    bodyMm: [geometry.bodyWidth * millimetresPerPixel, geometry.bodyHeight * millimetresPerPixel],
  }];
}));

const clampPercent = value => Number.isFinite(value) ? Math.max(1, Math.min(250, Math.round(value))) : 100;

const state = stored('localStorage', settingsKey, {});
state.profiles = Array.isArray(state.profiles) ? state.profiles : [];
state.profile = state.profiles.some(profile => profile.id === state.profile) ? state.profile : 'auto';

const localText=(zh,en,ko)=>lang==='en'?en:lang==='ko'?ko:zh;
const customName=localText('自定义设备','Custom device','사용자 지정 기기');
const customTypes=new Map([['custom','手机'],['custom-fold','折叠屏手机'],['custom-tablet','平板']]);
const averages=new Map();
function setCustomDevice(key,profile){
  const type=customTypes.get(key);
  const {layout,screenMm}=profile;
  catalog.set(key,{id:key,type,label:customName+' · '+tr(type),layout,screenMm,
    geometry:customGeometry(layout,screenMm),hardware:deviceHardware('custom',type)});
}
for(const [key,type] of customTypes){
  const rows=[...catalog.values()].filter(d=>d.type===type);
  const mean=(field,precision)=>[0,1].map(i=>Number((rows.reduce((sum,d)=>sum+d[field][i],0)/rows.length).toFixed(precision)));
  const average={layout:mean('layout',0),screenMm:mean('screenMm',1)};
  averages.set(key,average);
  setCustomDevice(key,state[key]??average);
}
const legacyDevice = catalog.has(state.device) || (state.device === 'custom' && state.custom)
  ? state.device : 'galaxy-s25-ultra';
state.theme = state.theme === 'dark' ? 'dark' : 'light';
state.catalogCollapsed = true;
state.syncEnabled = state.syncEnabled !== false;
state.showStatusBar = state.showStatusBar !== false;
// Older releases saved the slider ceiling as a global default.
state.handheld = (state.handheld?.version === 2 || state.handheld?.ratio !== 2.5) && Number.isFinite(state.handheld?.ratio) && state.handheld.ratio >= .01 && state.handheld.ratio <= 2.5
  ? {
    version: 2,
    ratio: state.handheld.ratio,
    basis: state.handheld.basis === 'physical' ? 'physical' : 'css',
    sampleLabel: typeof state.handheld.sampleLabel === 'string' ? state.handheld.sampleLabel : '',
  }
  : null;

const maximumTiles = 4;
const androidMode = location.port === '5361';
element('device-cards').setAttribute('aria-description', tr('最多同时预览 {max} 台', {max: maximumTiles}));
const groups = androidMode ? ['手机', '折叠屏手机', '平板'] : ['手机', '折叠屏手机', '平板', '桌面'];
let chooseAndroidScreen,rotateAndroidScreen,registerScreen;
let screenLocked = false;
const desktopLabels = { fluid: tr('跟随窗口'), fhd: '1080p / FHD', qhd: '1440p / QHD', uhd: '4K / UHD', custom: tr('自定义桌面视口') };
const desktopKey = id => 'desktop:' + id;
const legacyDesktop = Object.hasOwn(desktopPresets, state.desktop) || (state.desktop === 'custom' && state.desktopCustom)
  ? state.desktop : 'fluid';
const legacyKey = state.mode === 'desktop' ? desktopKey(legacyDesktop) : legacyDevice;

function customGeometry(layout, screenMm) {
  const [width, height] = layout;
  const screenWidthMm = screenMm?.[0] ?? null;
  const screenHeight = screenWidthMm && screenMm?.[1] ? width * screenMm[1] / screenWidthMm : height;
  return {
    kind: 'custom',
    screenWidthMm,
    screenHeight,
    bodyWidth: width + 20,
    bodyHeight: screenHeight + 20,
  };
}

function desktopGeometry(layout) {
  const [width, height] = layout;
  return {
    kind: 'desktop',
    screenWidthMm: null,
    screenHeight: height,
    bodyWidth: width + 20,
    bodyHeight: height + 20,
  };
}

function deviceFor(key) {
  if (key.startsWith('desktop:')) {
    const id = key.slice('desktop:'.length);
    if (!Object.hasOwn(desktopLabels, id)) return null;
    const layout = id === 'custom' ? (state.desktopCustom ?? desktopPresets.fhd) : desktopPresets[id];
    if (!layout && id !== 'fluid') return null;
    return {
      id,
      label: desktopLabels[id],
      type: '桌面',
      layout,
      desktop: true,
      geometry: layout ? desktopGeometry(layout) : null,
      hardware: deviceHardware(id, '桌面'),
    };
  }
  return catalog.get(key) ?? null;
}

function savedUrl(value) {
  return typeof value === 'string' ? projectUrl(value, location.origin) : null;
}

function cleanPosition(value) {
  if (!Number.isFinite(value?.x) || !Number.isFinite(value?.y)) return null;
  return { x: Math.max(16, value.x), y: Math.max(56, value.y) };
}

document.body.classList.toggle('android-mode',androidMode);
const webMode = element('web-mode'), appMode = element('app-mode');
webMode.setAttribute('aria-pressed',String(!androidMode));
appMode.setAttribute('aria-pressed',String(androidMode));
if (!androidMode) appMode.onclick = async () => {
  const ready = await fetch('/api/android-ready').catch(()=>null);
  if(!ready?.ok) {
    setError('address-error',tr('安卓预览端口 5361 不可用。'));
    return;
  }
  const {profiles, profile, handheld, theme, confirmedDisplay} = state;
  const data = {lang,settings:{profiles,profile,handheld,theme,confirmedDisplay}};
  location.assign('http://127.0.0.1:5361/#settings='+encodeURIComponent(JSON.stringify(data)));
};
const previousWorkspace = androidMode ? null : stored('sessionStorage', workspaceKey, null);
const legacyDevices = state.arrangement === 'grid' && Array.isArray(state.tiles) ? state.tiles : [legacyKey];
const androidSettings=androidMode ? stored('localStorage','device-preview.android.v1',null) : null;
let rememberAndroidLayout=androidSettings?.rememberLayout!==false;
const chosenDevices = androidMode ? [catalog.has(androidSettings?.screen)?androidSettings.screen:'galaxy-s25-ultra'] : Array.isArray(previousWorkspace?.devices) ? previousWorkspace.devices : legacyDevices;
const workspace = {
  fitAll: Boolean(previousWorkspace?.fitAll),
  devices: [...new Set(chosenDevices.filter(key => typeof key === 'string' && deviceFor(key)))].slice(0, maximumTiles),
  frames: new Map(),
  active: androidMode ? chosenDevices[0] : previousWorkspace?.active,
};
for (const key of workspace.devices) {
  const frame = androidMode ? rememberAndroidLayout && stored('localStorage','device-preview.android.layout',{})?.[key] : previousWorkspace?.frames?.[key];
  const legacyZoom = state.arrangement === 'grid' ? state.tileZoom?.[key]
    : state.mode === 'desktop' ? { mode: state.desktopZoom, percent: state.desktopPercent }
      : { mode: state.zoom, percent: state.manualPercent };
  const zoom = frame?.zoom ?? (legacyZoom?.mode === 'manual' ? legacyZoom : {});
  workspace.frames.set(key, {
    url: savedUrl(frame?.url),
    position: cleanPosition(frame?.position),
    pinned: frame?.pinned ?? Boolean(frame?.position),
    rotated: Boolean(frame?.rotated),
    statusBar: ['auto', 'show', 'hide'].includes(frame?.statusBar) ? frame.statusBar : 'auto',
    zoom: ['fit', 'manual', 'handheld'].includes(zoom.mode)
      ? { mode: zoom.mode, percent: clampPercent(zoom.percent) }
      : { mode: 'full', percent: 100 },
  });
}
for (const field of ['device', 'desktop', 'mode', 'arrangement', 'tiles', 'zoom', 'manualPercent', 'desktopZoom', 'desktopPercent', 'tileZoom']) {
  delete state[field];
}

let group = deviceFor(workspace.devices[0] ?? legacyKey)?.type ?? '手机';
const brands = [
  ['Apple', localText('苹果', 'Apple', '애플'), /^(iphone-|ipad-|pro-max$)/],
  ['Samsung', localText('三星', 'Samsung', '삼성'), /^galaxy-/],
  ['Huawei', localText('华为', 'Huawei', '화웨이'), /^(mate-|nova-|pura-|pocket-)/],
  ['Google', localText('谷歌', 'Google', '구글'), /^pixel-/],
];
const brandOf = key => brands.find(([, , pattern]) => pattern.test(key));
let brand = '';
brandOptions.setAttribute('aria-label', localText('品牌', 'Brand', '브랜드'));
let searchQuery = '';
let pendingFocusKey = null;

const tiles = new Map();
const groupButtons = new Map();
const groupCounts = new Map();
let renderQueued = false;
function scheduleRender() {
  if (renderQueued) return;
  renderQueued = true;
  requestAnimationFrame(() => {
    renderQueued = false;
    render();
  });
}
const observeSize = new ResizeObserver(scheduleRender);
let address = androidMode ? null : savedUrl(previousWorkspace?.address ?? stored('sessionStorage', pageKey, ''));
let systemDisplay = null;
let editing = null;
let screenNeedsCheck = false;
let displayRequest = 0;
let lookupResult;
const screenSignature = () => screen.width + '×' + screen.height + ':' + String(screen.isExtended);
let lastScreen = screenSignature();
let lastDpr = devicePixelRatio;

const remember = () => save('localStorage', settingsKey, state);
const selectedProfile = () => state.profiles.find(profile => profile.id === state.profile);
const displayIdentity = spec => spec && JSON.stringify([spec.modelCode, spec.widthMm, spec.heightMm, spec.widthPx, spec.heightPx]);
const canUseDetectedDisplay = () => !screen.isExtended && Boolean(monitorWidth(systemDisplay));
const displaySpec = () => screenNeedsCheck ? null : selectedProfile() ??
  (canUseDetectedDisplay() && state.confirmedDisplay === displayIdentity(systemDisplay) ? systemDisplay : null);
const pinchZoomed = () => Math.abs((visualViewport?.scale ?? 1) - 1) > .01;
const mm = values => values.map(value => value.toFixed(1)).join(' × ') + tr(' 毫米');

function setError(id, message, field) {
  const el = element(id);
  el.textContent = message;
  el.hidden = !message;
  if (message) field?.focus();
}
function inRange(field, integer = false) {
  const value = field.valueAsNumber;
  return Number.isFinite(value) && field.validity.valid && (!integer || Number.isInteger(value)) ? value : null;
}

const sizeText = size => size.map(value => Math.round(value)).join(' × ');

function keysForGroup(type) {
  if (type === '桌面') {
    return Object.keys(desktopLabels)
      .map(desktopKey)
      .filter(key => Boolean(deviceFor(key)));
  }
  return [...catalog]
    .filter(([, device]) => device.type === type)
    .map(([key]) => key);
}

function makeDeviceIcon(type) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('card-icon');
  const add = (tag, attrs) => {
    const node = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    svg.append(node);
  };
  if (type === '手机') {
    add('rect', { x: 4.5, y: 1.5, width: 7, height: 13, rx: 1.5 });
    add('line', { x1: 7.2, y1: 12.2, x2: 8.8, y2: 12.2 });
  } else if (type === '折叠屏手机') {
    add('rect', { x: 2.2, y: 2.2, width: 11.6, height: 11.6, rx: 1.5 });
    add('line', { x1: 8, y1: 2.2, x2: 8, y2: 13.8 });
  } else if (type === '平板') {
    add('rect', { x: 2.5, y: 1.5, width: 11, height: 13, rx: 1.6 });
    add('line', { x1: 7, y1: 12.3, x2: 9, y2: 12.3 });
  } else {
    add('rect', { x: 1.5, y: 2.3, width: 13, height: 9, rx: 1.4 });
    add('line', { x1: 5.5, y1: 13.7, x2: 10.5, y2: 13.7 });
    add('line', { x1: 8, y1: 11.3, x2: 8, y2: 13.7 });
  }
  return svg;
}

function selectionMessage(message = '', warning = false) {
  const status = element('selection-status');
  status.textContent = message || tr('已选 {n} / {max} 台', {n: workspace.devices.length, max: maximumTiles});
  status.classList.toggle('is-warning', Boolean(warning && message));
}

function findCard(key) {
  return [...element('device-cards').querySelectorAll('.device-card')].find(card => card.dataset.key === key);
}

function renderCatalogCollapse() {
  const collapsed = state.catalogCollapsed;
  catalogPanel.classList.toggle('is-collapsed', collapsed);
  catalogBody.hidden = collapsed;
  toggleCatalogButton.title = collapsed ? tr('展开设备') : tr('收起设备');
  toggleCatalogButton.setAttribute('aria-label', toggleCatalogButton.title);
  toggleCatalogButton.setAttribute('aria-expanded', String(!collapsed));
}

function setCatalogCollapsed(collapsed) {
  state.catalogCollapsed = Boolean(collapsed);
  remember();
  renderCatalogCollapse();
}

function allCatalogKeys() {
  return groups.flatMap(keysForGroup);
}

function filterBrands(keys, searching) {
  const available = brands.filter(([, , pattern]) => keys.some(key => pattern.test(key)));
  brandOptions.hidden = searching || available.length < 2;
  if (searching) return;
  if (!available.some(([id]) => id === brand)) brand = '';
  if (brandOptions.hidden) return;
  const choices = [['', localText('全部', 'All', '전체')], ...available];
  brandOptions.replaceChildren(...choices.map(([id, label]) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.setAttribute('aria-pressed', String(brand === id));
    button.onclick = () => {
      if (brand === id) return;
      brand = id;
      catalogList.scrollTop = 0;
      renderCatalog();
      brandOptions.querySelector('[aria-pressed=true]').focus({preventScroll:true});
    };
    return button;
  }));
}

function renderCatalog(restoreKey) {
  const selected = new Set(workspace.devices);
  const query = searchQuery.trim().toLowerCase().replace(/(\d)\s*[x×*]\s*(?=\d)/g, '$1x');
  for (const type of groups) {
    groupButtons.get(type).setAttribute('aria-pressed', String(!query && type === group));
    groupCounts.get(type).textContent = String(keysForGroup(type).length-1);
  }
  const keys = keysForGroup(group);
  filterBrands(keys, Boolean(query));
  let shown;
  if (query) {
    shown = allCatalogKeys().filter(key => {
      const device = deviceFor(key);
      if (!device) return false;
      const haystack = [
        device.label,
        ...(brandOf(key)?.slice(0, 2) ?? []),
        tr(device.type),
        device.layout ? device.layout.join('x') + ' ' + sizeText(device.layout) : tr('跟随窗口 自适应'),
      ].join(' ').toLowerCase();
      return haystack.includes(query);
    });
  } else {
    // Each category ends with its own custom device, independent of brand.
    shown = keys.filter(key => !brand || key === keys.at(-1) || brandOf(key)?.[0] === brand);
  }
  const cards = shown.flatMap(key => {
    const device = deviceFor(key);
    if (!device) return [];
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'device-card';
    card.dataset.key = key;
    card.disabled = screenLocked;
    card.setAttribute('aria-pressed', String(selected.has(key)));
    const text = document.createElement('div');
    text.className = 'card-text';
    const name = document.createElement('strong');
    const desktop=key==='desktop:custom';
    const custom=customTypes.has(key)||desktop;
    const saved=desktop?state.desktopCustom:state[key];
    name.textContent=custom&&!query?customName:device.label;
    const dimensions = document.createElement('span');
    dimensions.textContent = device.layout ? sizeText(device.layout) + (androidMode ? ' dp' : '') : tr('自适应画布');
    card.title = name.textContent + ' · ' + dimensions.textContent;
    text.append(name, dimensions);
    if (query) card.append(makeDeviceIcon(device.type));
    card.append(text);
    const edit=()=>desktop?openDesktop():openCustom(key);
    if(custom&&!saved){
      card.title=customName+' · '+tr(device.type)+' · '+dimensions.textContent;
      name.textContent='＋ '+name.textContent;
      card.classList.add('new-device');
    }
    card.addEventListener('click',custom&&!saved?edit:()=>selectDevice(key));
    if(custom&&saved){
      const cell=document.createElement('div');
      cell.className='custom-cell';
      const modify=document.createElement('button');
      modify.type='button';
      modify.disabled=screenLocked;
      modify.textContent=localText('编辑','Edit','편집');
      modify.setAttribute('aria-label',modify.textContent+' '+device.label);
      modify.onclick=edit;
      cell.append(card,modify);
      return [cell];
    }
    return [card];
  });
  element('device-cards').replaceChildren(...cards);
  searchEmpty.hidden = !query || cards.length > 0;
  arrangeBoardButton.hidden = workspace.devices.length === 0;
  selectionMessage();
  renderCatalogCollapse();
  if (restoreKey) (findCard(restoreKey) ?? groupButtons.get(group)).focus();
}

let saveTimer;
function deferWorkspaceSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(rememberWorkspace, 150);
}
function flushWorkspace() {
  if (saveTimer || [...tiles.values()].some(t => t.drag?.moved)) rememberWorkspace();
}
window.addEventListener('pagehide', flushWorkspace);
singleRange.addEventListener('change', flushWorkspace);

function rememberWorkspace() {
  if (androidMode) {
    clearTimeout(saveTimer);saveTimer=null;
    if(!chooseAndroidScreen||!rememberAndroidLayout)return;
    const layout=stored('localStorage','device-preview.android.layout',{})||{};
    for(const [id,x] of workspace.frames)layout[id]={position:x.pinned?x.position:null,zoom:x.zoom};
    save('localStorage','device-preview.android.layout',layout);
    return;
  }
  clearTimeout(saveTimer);
  saveTimer = null;
  save('sessionStorage', workspaceKey, { ...workspace, frames: Object.fromEntries(workspace.frames), address });
}

function changeSelection(restoreKey) {
  rememberWorkspace();
  renderCatalog(restoreKey);
  render();
}

function selectDevice(key, restoreKey = key) {
  if (androidMode) {
    if (screenLocked) return;
    if (workspace.devices.length === 1 && workspace.devices[0] === key) {
      selectionMessage(localText('请先选另一台，再取消当前设备。', 'Select another device first.', '먼저 다른 기기를 선택하세요.'), true);
      return;
    }
    if (!chooseAndroidScreen?.(key)) return;
    renderCatalog(restoreKey);
    return;
  }
  if (workspace.frames.has(key)) {
    workspace.devices = workspace.devices.filter(id => id !== key);
    workspace.frames.delete(key);
    if (workspace.active === key) workspace.active = workspace.devices.at(-1);
  } else {
    if (workspace.devices.length >= maximumTiles) {
      selectionMessage(tr('最多同时预览 {max} 台，请先移除一台。', {max: maximumTiles}), true);
      return;
    }
    workspace.devices.push(key);
    workspace.frames.set(key, { url: null, position: null, rotated: false, statusBar: 'auto', zoom: { mode: 'full', percent: 100 } });
    workspace.active = key;
    pendingFocusKey = key;
  }
  changeSelection(restoreKey);
}

function useCustom(key) {
  remember();
  if (workspace.frames.has(key)) changeSelection(key);
  else {renderCatalog();selectDevice(key)}
}


for (const type of groups) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'group-tab';
  const label = document.createElement('span');
  label.textContent = tr(type);
  const count = document.createElement('span');
  count.className = 'tab-count';
  button.append(label, count);
  button.addEventListener('click', () => {
    group = type;
    catalogList.scrollTop = 0;
    brand = '';
    if (searchQuery) {
      searchQuery = '';
      deviceSearch.value = '';
    }
    if (state.catalogCollapsed) {
      state.catalogCollapsed = false;
      remember();
    }
    renderCatalog();
  });
  groupButtons.set(type, button);
  groupCounts.set(type, count);
  element('groups').append(button);
}

deviceSearch.addEventListener('input', () => {
  searchQuery = deviceSearch.value;
  catalogList.scrollTop = 0;
  if (searchQuery.trim() && state.catalogCollapsed) {
    state.catalogCollapsed = false;
    remember();
  }
  renderCatalog();
});
function collapseCatalog() {
  if (!state.catalogCollapsed) setCatalogCollapsed(true);
}
stage.addEventListener('pointerdown', collapseCatalog);
window.addEventListener('blur', () => {
  if (stage.contains(document.activeElement)) collapseCatalog();
});
toggleCatalogButton.addEventListener('click', event => {
  setCatalogCollapsed(!state.catalogCollapsed);
  selectionMessage();
  if (!state.catalogCollapsed && event.detail === 0) {
    (brandOptions.hidden ? catalogList.querySelector('button:enabled') : brandOptions.querySelector('[aria-pressed=true]'))?.focus();
  }
});
catalogPanel.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || state.catalogCollapsed || (event.target === deviceSearch && deviceSearch.value)) return;
  setCatalogCollapsed(true);
  toggleCatalogButton.focus();
});
arrangeBoardButton.addEventListener('click', () => {
  resetCanvas();
  for (const frame of workspace.frames.values()) {
    frame.position = null;
    frame.pinned = false;
  }
  stage.scrollTo({ left: 0, top: 0, behavior: 'smooth' });
  rememberWorkspace();
  render();
});

const themeToggle = element('theme-toggle');
themeToggle.addEventListener('click', () => {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  remember();
  renderTheme();
});
function renderTheme() {
  const dark = state.theme === 'dark';
  document.documentElement.dataset.theme = state.theme;
  themeToggle.setAttribute('aria-checked', String(dark));
  themeToggle.title = dark ? tr('切换到浅色模式') : tr('切换到深色模式');
}
renderTheme();

function setBox(el, size) {
  el.style.width = size ? size[0] + 'px' : '';
  el.style.height = size ? size[1] + 'px' : '';
}

const gap = 48;
const margin = 16;
const topMargin = 56;
const selectedTile = () => tiles.get(workspace.active);
const tileUrl = tile => workspace.frames.get(tile.key)?.url ?? address;

function viewportSize() {
  return {
    width: Math.max(1, stage.clientWidth - margin * 2),
    height: Math.max(1, stage.clientHeight - topMargin - margin),
  };
}

function firstPosition(width, height, available, placed) {
  if (!placed.length) return { x: margin + Math.max(0, (available.width - width) / 2), y: topMargin };
  const lastY = Math.max(...placed.map(rect => rect.y + rect.height)) + gap;
  for (let y = topMargin; y < lastY; y += gap) {
    for (let x = margin; x <= margin + Math.max(0, available.width - width); x += gap) {
      if (placed.every(rect => x + width + gap <= rect.x || rect.x + rect.width + gap <= x ||
          y + height + gap <= rect.y || rect.y + rect.height + gap <= y)) return { x, y };
    }
  }
  return { x: margin, y: lastY };
}

function activateTile(tile) {
  if (workspace.active === tile.key) return;
  workspace.active = tile.key;
  rememberWorkspace();
  scheduleRender();
}

function defaultLabelForUrl(url) {
  try {
    const parsed = new URL(url);
    const pathPart = parsed.pathname && parsed.pathname !== '/' ? parsed.pathname.replace(/\/$/, '') : '';
    return (parsed.host + pathPart).slice(0, 40);
  } catch {
    return url.slice(0, 40);
  }
}

function mixedProjects() {
  return new Set([...tiles.values()].map(tileUrl)).size > 1;
}
function syncAddressActions() {
  element('mixed').hidden = !mixedProjects();
  element('direct-note').hidden = !state.syncEnabled || ![...tiles.values()].some(t => tileUrl(t) && !proxyPathFor(tileUrl(t)));
  element('project').querySelector('[type=submit]').textContent = tiles.size > 1 ? tr('在 {n} 台打开', {n: tiles.size}) : tr('打开');
  clearAddressButton.hidden = !address && !addressInput.value.trim();
  reloadPreviewButton.hidden = ![...tiles.values()].some(tileUrl);
  element('external').hidden = !address;
  if (address) element('external').href = address;
  else element('external').removeAttribute('href');
  element('frame-help').hidden = reloadPreviewButton.hidden;
  const candidate = savedUrl(addressInput.value) ?? address;
  bookmarkButton.hidden = !candidate;
  if (candidate) {
    const existing = readCollections().find(entry => entry.url === candidate);
    bookmarkButton.setAttribute('aria-pressed', String(Boolean(existing)));
    const tip = existing ? tr('已收藏：') + existing.label + tr('（点击管理）') : tr('收藏当前网址');
    bookmarkButton.title = tip;
    bookmarkButton.setAttribute('aria-label', tip);
  }
}

function openOnTile(tile, url) {
  activateTile(tile);
  workspace.frames.get(tile.key).url = url;
  setTileAddress(tile);
  rememberWorkspace();
  syncAddressActions();
}

function renderEmptyQuick(tile) {
  const entries = readCollections().slice(0, 3);
  tile.emptyQuick.hidden = !entries.length;
  tile.emptyQuick.replaceChildren(...entries.map(entry => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = entry.label;
    button.title = entry.url;
    button.addEventListener('click', () => openOnTile(tile, entry.url));
    return button;
  }));
}

function renderAllEmptyQuick() {
  for (const tile of tiles.values()) renderEmptyQuick(tile);
}

function showZoomHud(tile, percent, layout, sticky = false) {
  clearTimeout(tile.hudTimer);
  tile.zoomHud.textContent = percent + '% · ' + layout[0] + '×' + layout[1];
  tile.zoomHud.hidden = false;
  if (!sticky) {
    tile.hudTimer = setTimeout(() => {
      tile.zoomHud.hidden = true;
    }, 850);
  }
}

function hideZoomHud(tile, delay = 600) {
  clearTimeout(tile.hudTimer);
  tile.hudTimer = setTimeout(() => {
    tile.zoomHud.hidden = true;
  }, delay);
}

function centerTile(tile) {
    commitFit();
  if (!tile.metrics) return;
  const center = canvasCenter(tile.metrics.width);
  workspace.frames.get(tile.key).position = cleanPosition(center);
  workspace.frames.get(tile.key).pinned = true;
  rememberWorkspace();
  render();
}

function scrollTileIntoView(tile) {
  if (!tile?.metrics) return;
  const m = tile.metrics;
  const width = m.width * canvasZoom, height = m.height * canvasZoom;
  const position = { x: m.position.x * canvasZoom + canvasLeft, y: m.position.y * canvasZoom + canvasTop };
  const viewLeft = stage.scrollLeft;
  const viewTop = stage.scrollTop;
  const viewRight = viewLeft + stage.clientWidth;
  const viewBottom = viewTop + stage.clientHeight;
  const visible = position.x >= viewLeft && position.x + Math.min(width, stage.clientWidth - margin * 2) <= viewRight &&
    position.y >= viewTop + 36 && position.y + Math.min(height, stage.clientHeight - topMargin) <= viewBottom;
  if (visible) return;
  stage.scrollTo({
    left: Math.max(0, position.x - Math.max(margin, (stage.clientWidth - width) / 2)),
    top: Math.max(0, position.y - topMargin),
    behavior: 'smooth',
  });
}

function stepZoom(tile, delta) {
  if (!tile?.metrics) return;
  const zoom = workspace.frames.get(tile.key).zoom;
  const current = !workspace.fitAll && zoom.mode === 'manual' ? zoom.percent : tile.metrics.percent;
  const next = clampPercent(current + delta);
  setZoom(tile, 'manual', next);
  deferWorkspaceSave();
  scheduleRender();
  showZoomHud(tile, next, tile.metrics.device.layout);
}

function encodeOriginBase64Url(origin) {
  const bytes = new TextEncoder().encode(origin);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

const trustedOrigins = new Set(await fetch('/api/sync-origins')
  .then(res => res.ok ? res.json() : []).catch(() => []));
function proxyPathFor(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.origin === 'http://127.0.0.1:5361' || !['http:', 'https:'].includes(parsed.protocol)) return null;
    if (!['127.0.0.1','localhost','[::1]'].includes(parsed.hostname) && !trustedOrigins.has(parsed.origin)) return null;
    return '/__p/' + encodeOriginBase64Url(parsed.origin) + parsed.pathname + parsed.search + parsed.hash;
  } catch { return null; }
}

function proxyUrlFor(rawUrl) {
  const path = proxyPathFor(rawUrl);
  return path ? location.origin + path : rawUrl;
}

function normalizePageKey(rawUrl) {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl);
    const pathname = parsed.pathname.length > 1 ? parsed.pathname.replace(/\/+$/, '') : '/';
    return parsed.origin + pathname + parsed.search + parsed.hash;
  } catch { return rawUrl; }
}

function syncGroupKey(tile) {
  return normalizePageKey(tile?.currentLiveUrl ?? tileUrl(tile));
}

// Native popovers keep menus outside the scrolling canvas.
function bindFly(button, panel, above = false) {
  button.popoverTargetElement = panel;
  const position = () => {
    const r = button.getBoundingClientRect();
    panel.style.left = Math.max(6, Math.min(innerWidth - panel.offsetWidth - 8, r.right - panel.offsetWidth)) + 'px';
    const bottom = innerHeight - r.bottom - 8;
    const up = above || (bottom < panel.offsetHeight && r.top > bottom);
    panel.style.maxHeight = Math.max(60, (up ? r.top : bottom) - 10) + 'px';
    panel.style.top = (up ? Math.max(5, r.top - panel.offsetHeight - 6) : r.bottom + 5) + 'px';
  };
  new ResizeObserver(() => { if (panel.matches(':popover-open')) position(); }).observe(panel);
  panel.addEventListener('toggle', () => {
    if (panel.matches(':popover-open')) position();
  });
}

bindFly(element('top-more'), element('top-options'));
bindFly(element('zoom-more'), element('zoom-options'), true);
const compact = matchMedia('(max-width: 720px)');
const topOptions = element('top-options');
const footOptions = element('zoom-options');
element('monitor-open').title = tr('显示器设置');
element('monitor-open').setAttribute('aria-label', tr('显示器设置'));
function responsiveControls() {
  for (const panel of [topOptions, footOptions]) if (panel.matches(':popover-open')) panel.hidePopover();
  if (compact.matches) topOptions.append(globalStatusToggleButton, themeToggle);
  else {
    syncToggleButton.after(globalStatusToggleButton);
    topOptions.after(themeToggle);
  }
  element('top-more').hidden = !compact.matches;
  footOptions.append(singleDimensions, saveHandheldQuick, handheldPanel, quickRuler);
  renderTopToggles();
}
const modes = { scroll: true, navigate: true, click: true, input: true };
function sendModes(tile) {
  if (state.syncEnabled) tile.frame.contentWindow?.postMessage({ __dpSync: 1, kind: 'modes', modes }, location.origin);
}
function renderTopToggles() {
  syncToggleButton.setAttribute('aria-pressed', String(state.syncEnabled));
  globalStatusToggleButton.setAttribute('aria-pressed', String(state.showStatusBar));
}
renderTopToggles();

responsiveControls();
compact.addEventListener('change', responsiveControls);
syncToggleButton.onclick = () => {
  state.syncEnabled = !state.syncEnabled;
  remember();
  renderTopToggles();
  for (const tile of tiles.values()) if (tileUrl(tile)) setTileAddress(tile, true);
  syncAddressActions();
};
globalStatusToggleButton.addEventListener('click', () => {
  state.showStatusBar = !state.showStatusBar;
  for (const frame of workspace.frames.values()) frame.statusBar = 'auto';
  remember();
  rememberWorkspace();
  renderTopToggles();
  render();
});

function isStatusBarShown(tile, settings, device) {
  if (androidMode) return false;
  if (settings.statusBar === 'hide') return false;
  if (settings.statusBar === 'show') return true;
  if (!state.showStatusBar) return false;
  if (!device.desktop && (tile.autoHint.fullscreen || tile.autoHint.hasBuiltinStatusBar)) return false;
  return true;
}

function setTileAddress(tile, reload = false) {
  const url = tileUrl(tile);
  tile.empty.hidden = Boolean(url);
  if (url) {
    tile.urlForm.reset();
    tile.urlForm.querySelector('.error').hidden = true;
  }
  tile.frame.hidden = !url;
  tile.error.hidden = true;
  tile.autoHint = { fullscreen: false, hasBuiltinStatusBar: false, tone: 'light' };
  tile.currentLiveUrl = url ?? null;
  tile.frame.name = 'device-preview-tile:' + tile.key;
  if (url) {
    tile.errorLink.href = url;
    const frameSrc = state.syncEnabled ? proxyUrlFor(url) : url;
    if (reload || tile.frame.src !== frameSrc) tile.frame.src = frameSrc;
    // Empty previews need no child document for browser inspectors to visit.
    if (!tile.frame.parentNode) tile.viewportHost.append(tile.frame);
  } else {
    tile.frame.remove();
    tile.errorLink.removeAttribute('href');
    if (tile.frame.hasAttribute('src')) tile.frame.removeAttribute('src');
  }
  scheduleRender();
}

// Fit is a reversible projection. Only a direct edit commits the visible layout.
function commitFit() {
  if (!workspace.fitAll) return;
  workspace.fitAll = false;
  for (const tile of tiles.values()) {
    const f = workspace.frames.get(tile.key);
    if (!f || !tile.metrics) continue;
    f.position = { ...tile.metrics.position };
    f.pinned = true;
    f.zoom = {mode:'manual', percent: tile.metrics.percent};
  }
}
function setZoom(tile, mode, percent = 100) {
  if (mode === 'full' || mode === 'handheld') resetCanvas();
  commitFit();
  workspace.frames.get(tile.key).zoom = { mode, percent: clampPercent(percent) };
}

function resetTileSize(tile) {
  if (tile.metrics?.canFull) {
    setZoom(tile, 'full');
    rememberWorkspace();
    render();
    return;
  }
  if (customTypes.has(tile.key) && !tile.metrics?.device.screenMm) openCustom(tile.key);
  else element('monitor-open').click();
}

function makeTile(key) {
  const root = element('preview-tile').content.firstElementChild.cloneNode(true);
  const select = name => root.querySelector(name);
  const frame = document.createElement('iframe');
  frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-modals allow-popups');
  frame.referrerPolicy = 'no-referrer';
  frame.name = 'device-preview-tile:' + key;
  const tile = {
    key, root, frame,
    frameSpace: select('.frame-space'),
    shell: select('.device-shell'),
    glass: select('.glass'),
    statusBar: select('.device-statusbar'),
    sbDate: select('.sb-date'),
    desktopChrome: select('.desktop-chrome'),
    desktopUrl: select('.dc-url'),
    viewportHost: select('.viewport-host'),
    empty: select('.empty'),
    urlForm: select('.device-url'),
    emptySize: select('.empty-size'),
    emptyQuick: select('.empty-quick'),
    zoomHud: select('.zoom-hud'),
    badge: select('.frame-badge'),
    error: select('.frame-error'),
    errorLink: select('.frame-error a'),
    toggleStatus: select('.toggle-statusbar'),
    rotate: select('.rotate-device'),
    reset: select('.reset-size'),
    remove: select('.remove-device'),
    moveHandle: select('[data-resize="move"]'),
    drag: null,
    metrics: null,
    hudTimer: 0,
    autoHint: { fullscreen: false, hasBuiltinStatusBar: false, tone: 'light' },
    currentLiveUrl: null,
  };
  frame.addEventListener('error', () => { if (tileUrl(tile)) tile.error.hidden = false; });
  const actions = select('.frame-actions');
  const extra = select('.tile-options');
  bindFly(select('.tile-more'), extra);
  select('.tile-refresh').onclick = () => setTileAddress(tile, true);
  extra.addEventListener('click', () => extra.hidePopover());
  tile.alignActions = () => {
    const rect = root.getBoundingClientRect();
    const view = stage.getBoundingClientRect();
    const width = actions.offsetWidth * canvasZoom;
    const left = Math.max(view.left + 4, Math.min(view.left + stage.clientWidth - width - 4,
      rect.left + (rect.width - width) / 2));
    return [actions, (left - rect.left) / canvasZoom + 'px'];
  };
  root.addEventListener('pointerdown', () => activateTile(tile), true);
  root.addEventListener('focusin', () => activateTile(tile));
  const field = tile.urlForm.elements.url;
  const error = tile.urlForm.querySelector('.error');
  field.addEventListener('input', () => { error.hidden = true; });
  tile.urlForm.addEventListener('submit', event => {
    event.preventDefault();
    const url = savedUrl(field.value);
    if (!url) {
      error.textContent = tr('请输入有效的网址。');
      error.hidden = false;
      field.focus();
      return;
    }
    openOnTile(tile, url);
  });
  select('.change-project').addEventListener('click', event => {
    event.preventDefault();
    activateTile(tile);
    openDeviceProject(tile, event.currentTarget);
  });
  tile.toggleStatus.addEventListener('click', () => {
    const settings = workspace.frames.get(key);
    const device = tile.metrics?.device ?? deviceFor(key);
    if (!settings || !device) return;
    activateTile(tile);
    const currentlyShown = isStatusBarShown(tile, settings, device);
    settings.statusBar = currentlyShown ? 'hide' : 'show';
    rememberWorkspace();
    render();
  });
  tile.rotate.addEventListener('click', () => {
    const settings = workspace.frames.get(key);
    const original = deviceFor(key);
    if (!settings || !original || original.desktop) return;
    activateTile(tile);
    if (androidMode) {
      rotateAndroidScreen?.(key);
      return;
    }
    applyRotation(tile, !settings.rotated);
    rememberWorkspace();
    render();
  });
  tile.reset.addEventListener('click', () => {
    activateTile(tile);
    resetTileSize(tile);
  });
  tile.remove.addEventListener('click', () => {
    selectDevice(key, null);
    (selectedTile()?.moveHandle ?? stage).focus({ preventScroll: true });
  });
  tile.moveHandle.addEventListener('focus', () => root.classList.add('show-actions'));
  tile.moveHandle.addEventListener('click', event => {
    if (event.detail === 0) root.classList.add('show-actions');
  });
  tile.moveHandle.addEventListener('dblclick', event => {
    event.preventDefault();
    activateTile(tile);
    centerTile(tile);
  });
  tile.moveHandle.addEventListener('keydown', event => {
    if (!tile.metrics) return;
    if (event.key === 'Escape') {
      root.classList.remove('show-actions');
      return;
    }
    const { position, width } = tile.metrics;
    const next = framePositionByKey(event.key, event.shiftKey ? 48 : 16, position);
    if (next === undefined) return;
    commitFit();
    event.preventDefault();
    const center = canvasCenter(width);
    workspace.frames.get(key).position = cleanPosition(next ?? center);
    workspace.frames.get(key).pinned = true;
    rememberWorkspace();
    render();
  });

  tile.frameSpace.addEventListener('wheel', event => {
    if (!event.altKey || !tile.metrics || (androidMode && document.body.classList.contains('apk-fixed'))) return;
    event.preventDefault();
    activateTile(tile);
    stepZoom(tile, event.deltaY < 0 ? 5 : -5);
  }, { passive: false });

  tile.frameSpace.addEventListener('pointerdown', event => {
    const axis = event.target.closest('[data-resize]')?.dataset.resize;
    if (axis!=='move' && androidMode && document.body.classList.contains('apk-fixed')) return;
    if (!axis || tile.drag || event.button !== 0 || !tile.metrics) return;
    event.preventDefault();
    activateTile(tile);
    // Capture before the first move can leave the narrow edge. Keep the
    // original target so clicks and double-clicks still reach the handle.
    try { event.target.setPointerCapture(event.pointerId); } catch { /* Pointer already released */ }
    tile.frameSpace.addEventListener('pointermove', moveDrag);
    tile.drag = {
      id: event.pointerId, axis, x: event.clientX, y: event.clientY,
      scrollX: stage.scrollLeft, scrollY: stage.scrollTop, moved: false,
      origin: tile.metrics.position, scale: tile.metrics.canvasScale,
    };
  });
  function moveDrag(event) {
    const drag = tile.drag;
    if (!drag || drag.id !== event.pointerId) return;
    const dx = (event.clientX - drag.x + stage.scrollLeft - drag.scrollX) / canvasZoom;
    const dy = (event.clientY - drag.y + stage.scrollTop - drag.scrollY) / canvasZoom;
    if (!drag.moved && Math.hypot(dx, dy) < 3) return;
    if (!drag.moved) {
      commitFit();
      drag.moved = true;
      root.classList.add('is-dragging');
    }
    const settings = workspace.frames.get(key);
    settings.pinned = true;
    if (drag.axis === 'move') {
      settings.position = cleanPosition({ x: drag.origin.x + dx, y: drag.origin.y + dy });
    } else {
      const { device, zoom } = tile.metrics;
      const { bodyWidth, bodyHeight } = device.geometry;
      const next = resizeScale(drag.scale, bodyWidth, bodyHeight, drag.axis, dx, dy);
      const percent = clampPercent(next / zoom.base * 100);
      const delta = zoom.base * percent / 100 - drag.scale;
      settings.position = cleanPosition(resizeAnchor(drag.origin, drag.axis, bodyWidth * delta, bodyHeight * delta));
      setZoom(tile, 'manual', percent);
      showZoomHud(tile, percent, device.layout, true);
    }
    scheduleRender();
  }
  const endDrag = event => {
    const drag = tile.drag;
    if (!drag || drag.id !== event.pointerId) return;
    tile.drag = null;
    tile.frameSpace.removeEventListener('pointermove', moveDrag);
    root.classList.remove('is-dragging');
    if (drag.axis !== 'move' && drag.moved) hideZoomHud(tile);
    if (drag.moved) {
      rememberWorkspace();
      scheduleRender();
    }
    else if (drag.axis === 'move' && event.type === 'pointerup' && event.pointerType !== 'mouse') {
      root.classList.toggle('show-actions');
    }
  };
  tile.frameSpace.addEventListener('pointerup', endDrag);
  tile.frameSpace.addEventListener('pointercancel', endDrag);
  tile.frameSpace.addEventListener('lostpointercapture', endDrag);
  renderEmptyQuick(tile);
  setTileAddress(tile);
  return tile;
}

function applyRotation(tile, turned) {
  const settings = workspace.frames.get(tile.key);
  if (settings.rotated === turned) return;
  const prev = tile.metrics;
  commitFit();
  settings.rotated = turned;
  if (prev?.position) {
    const centerX = prev.position.x + prev.width / 2;
    const centerY = prev.position.y + prev.height / 2;
    settings.position = cleanPosition({x:centerX - prev.height / 2, y:centerY - prev.width / 2});
  }
}

function updateRotationControl(tile) {
  const {device, rotated} = tile.metrics;
  const [w,h] = device.layout;
  const square = androidMode && w === h;
  const landscape = w > h;
  const label = screenLocked ? localText('停止预览后可旋转','Stop preview to rotate','미리보기 중지 후 회전 가능')
    : square ? localText('正方形屏幕无需旋转','Square display','정사각형 화면')
    : landscape ? tr('切回竖屏') : tr('旋转为横屏');
  tile.rotate.hidden = Boolean(device.desktop);
  tile.rotate.disabled = screenLocked || square;
  tile.rotate.setAttribute('aria-pressed', String(rotated));
  tile.rotate.setAttribute('aria-label', label);
  tile.rotate.title = label;
}

function measureTile(tile, density, available) {
  const original = deviceFor(tile.key);
  const settings = workspace.frames.get(tile.key);
  const rotated = Boolean(settings.rotated) && !original.desktop;
  const layout = original.layout ?? [available.width, available.height];
  const baseDevice = original.layout ? original : { ...original, layout, geometry: desktopGeometry(layout) };
  let device = rotated ? rotateDevice(baseDevice) : baseDevice;
  if (device.desktop && isStatusBarShown(tile, settings, device)) {
    device = {...device, geometry: {...device.geometry,
      bodyHeight: device.geometry.bodyHeight + device.hardware.statusHeight}};
  }
  const zoom = zoomLimits(device.geometry, device.layout[0], device.desktop ? null : density, available);
  const canFull = device.desktop || Boolean(zoom.actual);
  let active = settings.zoom.mode;
  if (device.desktop && active === 'handheld') active = 'full';
  if (active === 'full' && !canFull) active = 'fit';
  let percent = active === 'fit' ? zoom.fitPercent : active === 'full' ? 100 : settings.zoom.percent;
  let canvasScale = active === 'fit' ? zoom.fit : zoom.base * percent / 100;
  if (active === 'handheld') {
    // Estimated eye distances: 60 cm to the monitor, 35 cm to a phone.
    // Unconfirmed monitor data only affects this estimate, never Actual size.
    const detected = !density && !screenNeedsCheck && !pinchZoomed() && canUseDetectedDisplay()
      ? pixelsPerMillimetre(systemDisplay, devicePixelRatio) : null;
    const physical = zoom.actual ?? zoomLimits(device.geometry, device.layout[0], detected, available).actual;
    const target = state.handheld && (state.handheld.basis === 'css' || physical)
      ? state.handheld.ratio * (state.handheld.basis === 'css' ? 1 : physical)
      : physical ? physical * (60 / 35) : zoom.base;
    canvasScale = Math.min(target, zoom.base * 2.5,
      available.width / device.geometry.bodyWidth, available.height / device.geometry.bodyHeight);
    percent = clampPercent(100 * canvasScale / zoom.base);
  }
  const width = device.geometry.bodyWidth * canvasScale;
  const height = device.geometry.bodyHeight * canvasScale;
  return { device, rotated, zoom, active, canFull, percent, canvasScale, width, height, position: settings.position };
}

function renderTile(tile, activeKey) {
  const { device, rotated, position, width, height, canvasScale, percent, canFull } = tile.metrics;
  const settings = workspace.frames.get(tile.key);
  const hardware = device.hardware ?? deviceHardware(device.id, device.type);
  const [layoutWidth, layoutHeight] = device.layout;
  const screenWidth = layoutWidth * canvasScale;
  const screenHeight = device.geometry.screenHeight * canvasScale;
  const showBar = isStatusBarShown(tile, settings, device);
  const statusLogicHeight = showBar
    ? (device.desktop ? hardware.statusHeight : (rotated ? Math.min(hardware.statusHeight, 26) : hardware.statusHeight))
    : 0;
  const statusPxHeight = statusLogicHeight * canvasScale;
  // Desktop chrome belongs to the frame, never subtract it from a CSS breakpoint.
  const hostHeight = device.desktop ? screenHeight : Math.max(1, screenHeight - statusPxHeight);
  const frameLogicHeight = device.desktop ? layoutHeight : Math.max(120, layoutHeight - statusLogicHeight);


  tile.root.classList.toggle('active-tile', tile.key === activeKey);
  tile.root.style.zIndex = String(tile.key === activeKey ? maximumTiles + 1 : workspace.devices.indexOf(tile.key) + 1);
  // Keep the iframe's layout origin fixed during a move. Commit it on release.
  const drag = tile.drag;
  if (drag?.moved && drag.axis === 'move') {
    tile.root.style.transform = 'translate3d(' + (position.x - drag.origin.x) + 'px,' +
      (position.y - drag.origin.y) + 'px,0)';
  } else {
    tile.root.style.transform = '';
    tile.root.style.left = position.x + 'px';
    tile.root.style.top = position.y + 'px';
  }
  // Exclude position and focus: moving a device should not repaint its contents.
  const size = [width, height, canvasScale, screenHeight, statusPxHeight, layoutWidth, layoutHeight, percent];
  if (!tile.lastSize || size.some((v, i) => v !== tile.lastSize[i])) {
    tile.lastSize = size;
    if (showBar) (device.desktop ? tile.desktopChrome : tile.statusBar).style.height = statusPxHeight + 'px';
    setBox(tile.root, [width, height]);
    tile.frameSpace.style.setProperty('--edge-x', Math.max(12, 6 + (width - screenWidth) / 2) + 'px');
    tile.frameSpace.style.setProperty('--edge-y', Math.max(12, 6 + (height - screenHeight) / 2) + 'px');

    tile.shell.style.setProperty('--shell-scale', String(canvasScale));

    tile.badge.textContent = device.label + ' · ' + layoutWidth + '×' + layoutHeight + ' · ' + percent + '%';
    setBox(tile.shell, [width, height]);
    setBox(tile.glass, [screenWidth, screenHeight + (device.desktop ? statusPxHeight : 0)]);
    tile.frame.style.transform = 'scale(' + (screenWidth / layoutWidth) + ',' + (hostHeight / frameLogicHeight) + ')';
  }

  // Device labels, hardware and iframe viewport don't change with visual zoom.
  const inputs = [device.id, device.label, layoutWidth, layoutHeight, frameLogicHeight, rotated,
    canFull, showBar, settings.statusBar, tile.autoHint.tone, tile.autoHint.fullscreen,
    tile.autoHint.hasBuiltinStatusBar, tile.currentLiveUrl, tileUrl(tile)];
  if (tile.lastInputs && inputs.every((v, i) => v === tile.lastInputs[i])) return;
  tile.lastInputs = inputs;
  tile.root.setAttribute('aria-label', device.label + (rotated ? tr('（横屏）') : ''));
  tile.shell.dataset.kind = device.geometry.kind;
  tile.shell.dataset.model = device.id;
  tile.shell.dataset.frame = hardware.frame;
  tile.shell.dataset.os = hardware.os;
  tile.shell.dataset.cutout = rotated ? 'none' : hardware.cutout;
  tile.shell.dataset.homebar = String(Boolean(hardware.homeBar));
  tile.shell.dataset.statusbar = showBar ? 'shown' : 'hidden';
  tile.shell.dataset.sbTone = tile.autoHint.tone === 'dark' ? 'dark' : 'light';
  tile.shell.dataset.rotated = String(Boolean(rotated));
  tile.statusBar.hidden = device.desktop || !showBar;
  tile.desktopChrome.hidden = !device.desktop || !showBar;
  if (!tile.statusBar.hidden) {
    tile.sbDate.textContent = hardware.os === 'ipados' ? tr('11月24日') : '';
  }
  if (!tile.desktopChrome.hidden) {
    const live = tile.currentLiveUrl ?? tileUrl(tile);
    tile.desktopUrl.textContent = live ? live.replace(/^https?:\/\//i, '') : 'about:blank';
  }

  tile.moveHandle.setAttribute('aria-label', device.label + tr('，拖动移动，双击居中，方向键移动，Home 居中'));
  tile.toggleStatus.textContent = device.desktop ? (showBar ? tr('收起顶栏') : tr('显示顶栏')) : (showBar ? tr('收起状态栏') : tr('显示状态栏'));
  tile.toggleStatus.setAttribute('aria-pressed', String(showBar));
  tile.toggleStatus.title = settings.statusBar === 'auto' && !showBar && (tile.autoHint.fullscreen || tile.autoHint.hasBuiltinStatusBar)
    ? tr('检测到当前页面已自带状态栏或全屏，已自动收起')
    : tr('切换当前设备的状态栏显示或收起');
  updateRotationControl(tile);
  const liveUrl = tile.currentLiveUrl || tileUrl(tile);
  const link = tile.root.querySelector('.tile-external');
  link.hidden = !liveUrl;
  if (liveUrl) link.href = liveUrl;
  tile.root.querySelector('.tile-refresh').disabled = !liveUrl;
  tile.reset.setAttribute('aria-label', device.desktop ? tr('原始像素') : tr('实物尺寸'));
  tile.reset.title = device.desktop ? tr('恢复原始像素') : canFull ? tr('按 1:1 真实物理尺寸显示') : (device.screenMm ? tr('点击设置屏幕参数以启用 1:1 实物尺寸') : tr('点击填写设备实物毫米尺寸'));
  tile.remove.setAttribute('aria-label', tr('移除 ') + device.label);
  tile.frame.title = device.label + tr(' 网页预览');
  tile.emptySize.textContent = layoutWidth + ' × ' + layoutHeight + ' px';

  setBox(tile.frame, [layoutWidth, frameLogicHeight]);
}

function renderFooter(tile, spec, density) {
  singleFooter.hidden = !tile;
  if (!tile) {
    singleDevice.after(arrangeBoardButton);
    return;
  }
  const { device, rotated, zoom, active, percent, canFull } = tile.metrics;
  const hasSize = Boolean(device.screenMm);
  singleDevice.textContent = (androidMode ? (tr('外框 · ')):'') + device.label + (rotated ? (device.layout[0]>device.layout[1]?tr('（横屏）'):localText('（竖屏）',' (portrait)',' (세로)')) : '');
  singleDimensions.textContent = device.desktop ? sizeText(device.layout) + tr(' 逻辑像素')
    : hasSize ? tr('亮屏 ') + mm(device.screenMm) + (device.bodyMm ? tr(' · 机身 ') + mm(device.bodyMm) : '')
      : tr('网页尺寸 ') + sizeText(device.layout) + ' px';
  singleNote.textContent = device.desktop ? '' : pinchZoomed() ? tr('请恢复手势缩放后核对实物尺寸')
    : screenNeedsCheck ? tr('显示器已变化，请重新选择或核对')
    : !hasSize ? tr('填写实物宽高后可使用实物尺寸')
    : spec?.calibration ? tr('已校准') : density ? tr('规格估算') : tr('点击「实物尺寸」设置屏幕参数');
  if (compact.matches && !density && !device.desktop && hasSize && !screenNeedsCheck && !pinchZoomed()) {
    singleNote.textContent = tr('待设置显示器');
  }
  singleNote.hidden = !singleNote.textContent;
  singleActual.textContent = device.desktop ? tr('原始像素') : tr('实物尺寸');
  singleActual.disabled = false;
  singleActual.classList.toggle('needs-setup', !canFull);
  singleActual.title = canFull
    ? (device.desktop ? tr('按 100% 原始 CSS 像素显示') : tr('按当前显示器参数 1:1 还原真机物理尺寸'))
    : (device.screenMm ? tr('尚未确认显示器参数，点击立即设置') : tr('点击填写自定义设备的物理毫米尺寸'));
  singleActual.setAttribute('aria-pressed', String(canvasZoom === 1 && active === 'full'));
  const global = element('global-modes');
  const multi = tiles.size > 1;
  const mobile = [...tiles.values()].filter(t => !t.metrics.device.desktop);
  if (multi && singleActual.parentElement !== global) global.append(singleFit, singleActual, arrangeBoardButton);
  if (!multi && singleActual.parentElement === global) {
    singleHandheld.before(singleActual);
    singleHandheld.after(singleFit);
    singleDevice.after(arrangeBoardButton);
  }
  global.hidden = !multi;
  arrangeBoardButton.textContent = multi ? tr('排列全部') : tr('位置复位');
  singleFooter.classList.toggle('multi', multi);
  singleFit.textContent = multi ? tr('全部适应') : tr('适应窗口');
  if (multi) {
    singleActual.textContent = mobile.length ? tr('全部实物尺寸') : tr('全部原始像素');
    singleActual.title = mobile.length ? tr('所有移动设备恢复实物尺寸，桌面保持原有视口') : tr('所有桌面恢复原始像素');
    singleActual.setAttribute('aria-pressed', String(canvasZoom === 1 && !workspace.fitAll &&
      (mobile.length ? mobile : [...tiles.values()]).every(t => t.metrics.active === 'full')));
  }
  const hasHandheld = Boolean(state.handheld?.ratio);
  const handheldPercent = hasHandheld ? clampPercent(state.handheld.ratio * 100) : null;
  singleHandheld.textContent = tr('握持观感');
  singleHandheld.hidden = Boolean(device.desktop);
  singleHandheld.setAttribute('aria-pressed', String(canvasZoom === 1 && active === 'handheld'));
  singleHandheld.title = tr('模拟平时手持设备时看到的大小，空间不足时自动缩小。');
  singleFit.setAttribute('aria-pressed', String(canvasZoom === 1 && (multi ? workspace.fitAll : active === 'fit')));
  singleRange.min = String(zoom.min);
  singleRange.max = String(zoom.max);
  singleRange.value = String(percent);
  singleRange.setAttribute('aria-valuetext', percent + '%');
  zoomOutButton.disabled = percent <= zoom.min;
  zoomInButton.disabled = percent >= zoom.max;
  singleReadout.textContent = percent + '%';
  singleReadout.title = canFull ? tr('点击恢复 100% ') + (device.desktop ? tr('原始像素') : tr('实物尺寸')) : tr('点击恢复 100%');
  saveHandheldQuick.hidden = Boolean(device.desktop) || active !== 'manual' || (hasHandheld && handheldPercent === percent);
  handheldPanel.hidden = Boolean(device.desktop);
  if (handheldPanel.hidden) handheldPanel.open = false;
  handheldStatus.textContent = hasHandheld
    ? tr('当前已保存：') + handheldPercent + '%' + (state.handheld.basis === 'physical' ? tr(' 实物尺寸') : tr(' 缩放基准')) +
      (state.handheld.sampleLabel ? tr('（基于 ') + modelName(state.handheld.sampleLabel) + (lang === 'zh' ? '）' : ')') : '') +
      (state.handheld.basis !== 'physical' && density ? tr('。已配置显示器参数，可重新保存一次以跨机型精确同步。') : '')
    : tr('自动估算');
  saveHandheldButton.textContent = hasHandheld ? tr('更新握持观感（当前 ') + percent + (lang === 'zh' ? '%）' : '%)') : tr('保存当前为握持观感（') + percent + (lang === 'zh' ? '%）' : '%)');
  clearHandheldButton.hidden = !hasHandheld;
  const showQuickRuler = !device.desktop && hasSize;
  quickRuler.hidden = !showQuickRuler;
  if (!showQuickRuler) quickRuler.open = false;
  quickRulerLine.style.width = (density ? density * 50 : 180) + 'px';
  element('quick-ruler-help').textContent = pinchZoomed() ? tr('请先恢复浏览器手势缩放。') :
    (density ? tr('目标 50 毫米。') : tr('把尺贴近屏面。')) + tr('量线段两端，填写实测毫米数。');
  element('quick-clear-ruler').hidden = !selectedProfile()?.calibration;
}

function fitBoard(placed, available) {
  const x = Math.min(...placed.map(r => r.x));
  const y = Math.min(...placed.map(r => r.y));
  const w = Math.max(...placed.map(r => r.x + r.width)) - x;
  const h = Math.max(...placed.map(r => r.y + r.height)) - y;
  const factor = Math.min(1, available.width / w, available.height / h);
  for (const { metrics: m } of tiles.values()) {
    m.position = {
      x: margin + (available.width - w * factor) / 2 + (m.position.x - x) * factor,
      y: topMargin + (m.position.y - y) * factor,
    };
    m.width *= factor;
    m.height *= factor;
    m.canvasScale *= factor;
    m.percent = clampPercent(100 * m.canvasScale / m.zoom.base);
    m.active = 'fit';
  }
}
stage.addEventListener('scroll', () => {
  alignAllActions();
}, {passive:true});
function alignAllActions() {
  const positions = Array.from(tiles.values(), tile => tile.alignActions());
  for (const [actions, left] of positions) actions.style.left = left;
}
function render() {
  const keys = workspace.devices;
  if (!keys.length) canvasZoom = 1;
  for (const [key, tile] of tiles) {
    if (keys.includes(key)) continue;
    if (deviceProjectKey === key) closeDeviceProject();
    clearTimeout(tile.hudTimer);
    tile.root.remove();
    tiles.delete(key);
  }
  if (keys.length < 2) workspace.fitAll = false;
  if (!keys.includes(workspace.active)) workspace.active = keys.at(-1);
  const spec = displaySpec();
  const density = pinchZoomed() ? null : pixelsPerMillimetre(spec, devicePixelRatio);
  const available = viewportSize();
  const stageWidth = stage.clientWidth;
  const stageHeight = stage.clientHeight;
  const placed = [];
  let changed = false;
  for (const key of keys) {
    if (!tiles.has(key)) {
      const tile = makeTile(key);
      tiles.set(key, tile);
      board.append(tile.root);
    }
    const tile = tiles.get(key);
    const settings = workspace.frames.get(key);
    tile.priorPosition = settings.position;
    if (!settings.pinned) settings.position = null;
    const metrics = tile.metrics = measureTile(tile, density, available);
    if (metrics.position) placed.push({ ...metrics.position, width: metrics.width, height: metrics.height });
  }
  for (const tile of tiles.values()) {
    const settings = workspace.frames.get(tile.key);
    const { width, height } = tile.metrics;
    if (!settings.position) {
      // Pack auto-placed devices side by side. Only explicit user moves pin a device.
      settings.position = keys.length > 1 && !keys.some(id => workspace.frames.get(id).pinned)
        ? {x: placed.length ? placed.at(-1).x + placed.at(-1).width + gap : margin, y:topMargin}
        : firstPosition(width, height, available, placed);
      settings.pinned = false;
      tile.metrics.position = settings.position;
      placed.push({ ...settings.position, width, height });
      if (tile.priorPosition?.x !== settings.position.x || tile.priorPosition?.y !== settings.position.y) changed = true;
    }
  }
  if (workspace.fitAll) fitBoard(placed, available);
  for (const tile of tiles.values()) {
    renderTile(tile, workspace.active);
  }
  // clientWidth/Height round fractional CSS pixels. Writing them back as
  // minimums can toggle scrollbars and retrigger the stage ResizeObserver.
  const right = Math.max(0, ...placed.map(rect => rect.x + Math.max(rect.width, 212) + margin));
  const bottom = Math.max(0, ...placed.map(rect => rect.y + rect.height + margin));
  const fillX = workspace.fitAll || right <= stageWidth + 1;
  const fillY = workspace.fitAll || bottom <= stageHeight + 1;
  canvasBounds = { width: fillX ? stageWidth : right, height: fillY ? stageHeight : bottom, fillX, fillY };
  sizeCanvas();
  if (![...tiles.values()].some(tile => tile.drag?.moved)) alignAllActions();
  element('no-device').hidden = keys.length > 0;
  arrangeBoardButton.hidden = keys.length === 0;
  const selected = selectedTile();
  const moving = selected?.drag?.moved && selected.drag.axis === 'move';
  if (!moving) renderFooter(selected, spec, density);
  if (!selected?.drag?.moved) syncAddressActions();
  if (element('monitor-dialog').open) renderMonitor();
  if (changed) deferWorkspaceSave();
  if (pendingFocusKey) {
    const targetTile = tiles.get(pendingFocusKey);
    pendingFocusKey = null;
    if (targetTile) scrollTileIntoView(targetTile);
  }
}

function saveCurrentAsHandheld() {
  const tile = selectedTile();
  if (!tile?.metrics || tile.metrics.device.desktop) return;
  const ratio = Math.max(.01, Math.min(2.5, tile.metrics.percent / 100));
  state.handheld = {
    version: 2,
    ratio,
    basis: tile.metrics.zoom.actual ? 'physical' : 'css',
    sampleLabel: tile.metrics.device.label,
  };
  setZoom(tile, 'handheld', clampPercent(ratio * 100));
  handheldPanel.open = false;
  remember();
  rememberWorkspace();
  render();
  if (tile.metrics) showZoomHud(tile, tile.metrics.percent, tile.metrics.device.layout);
}

singleActual.addEventListener('click', () => {
  if (tiles.size < 2) return selectedTile() && resetTileSize(selectedTile());
  const mobile = [...tiles.values()].filter(t => !t.metrics.device.desktop);
  const missing = mobile.find(t => !t.metrics.canFull);
  if (missing) return resetTileSize(missing);
  workspace.fitAll = false;
  for (const t of mobile.length ? mobile : tiles.values()) setZoom(t, 'full');
  rememberWorkspace();
  render();
  scrollTileIntoView(selectedTile());
});
singleHandheld.addEventListener('click', () => {
  const tile = selectedTile();
  if (!tile || tile.metrics?.device.desktop) return;
  setZoom(tile, 'handheld');
  rememberWorkspace();
  render();
  if (tile.metrics) showZoomHud(tile, tile.metrics.percent, tile.metrics.device.layout);
});
saveHandheldQuick.addEventListener('click', saveCurrentAsHandheld);
saveHandheldButton.addEventListener('click', saveCurrentAsHandheld);
clearHandheldButton.addEventListener('click', () => {
  state.handheld = null;
  for (const [key, frame] of workspace.frames) {
    if (frame.zoom?.mode === 'handheld') frame.zoom.percent = 100;
  }
  handheldPanel.open = false;
  remember();
  rememberWorkspace();
  render();
});
handheldPanel.addEventListener('keydown', event => {
  if (event.key === 'Escape' && handheldPanel.open) {
    event.preventDefault();
    handheldPanel.open = false;
    handheldPanel.querySelector('summary').focus();
  }
});
singleFit.addEventListener('click', () => {
  resetCanvas();
  const tile = selectedTile();
  if (!tile) return;
  if (tiles.size > 1) {
    workspace.fitAll = true;
    stage.scrollTo(0, 0);
  } else setZoom(tile, 'fit');
  if (workspace.devices.length === 1) {
    workspace.frames.get(tile.key).position = null;
    workspace.frames.get(tile.key).pinned = false;
  }
  rememberWorkspace();
  render();
});
zoomOutButton.addEventListener('click', () => stepZoom(selectedTile(), -10));
zoomInButton.addEventListener('click', () => stepZoom(selectedTile(), 10));
singleReadout.addEventListener('click', () => {
  const tile = selectedTile();
  if (!tile) return;
  if (tile.metrics?.canFull) resetTileSize(tile);
  else {
    setZoom(tile, 'manual', 100);
    rememberWorkspace();
    render();
  }
});
singleRange.addEventListener('input', () => {
  const tile = selectedTile();
  if (!tile) return;
  setZoom(tile, 'manual', singleRange.valueAsNumber);
  deferWorkspaceSave();
  scheduleRender();
  showZoomHud(tile, singleRange.valueAsNumber, tile.metrics.device.layout);
});
quickRuler.addEventListener('keydown', event => {
  if (event.key === 'Escape' && quickRuler.open) {
    event.preventDefault();
    quickRuler.open = false;
    quickRuler.querySelector('summary').focus();
  }
});
document.addEventListener('pointerdown', event => {
  for (const tile of tiles.values()) {
    if (!tile.root.contains(event.target)) tile.root.classList.remove('show-actions');
  }
  if (handheldPanel.open && !handheldPanel.contains(event.target) && event.target !== singleHandheld) {
    handheldPanel.open = false;
  }
  if (quickRuler.open && !quickRuler.contains(event.target)) {
    quickRuler.open = false;
  }
});


function renderMonitor() {
  if (!Array.from(profilePicker.options).some(option => option.value === state.profile) ||
      profilePicker.options.length !== state.profiles.length + 1) {
    profilePicker.replaceChildren(new Option(tr('系统自动识别'), 'auto'),
      ...state.profiles.map(profile => new Option(profile.label, profile.id)));
  }
  const autoLabel = [tr('系统自动识别'), systemDisplay?.model, systemDisplay?.modelCode].filter(Boolean).join(' · ');
  if (profilePicker.options[0].text !== autoLabel) profilePicker.options[0].text = autoLabel;
  profilePicker.value = state.profile;
  const profile = selectedProfile();
  const spec = displaySpec();
  const width = monitorWidth(spec);
  const density = pixelsPerMillimetre(spec, devicePixelRatio);
  const note = element('auto-note');
  note.removeAttribute('title');
  note.replaceChildren();
  if (!spec || screenNeedsCheck) {
    note.textContent = screenNeedsCheck ? tr('显示器已变化，请选择对应配置或用尺核对。') : tr('请添加显示器规格或用尺核对。');
  } else {
    const fields = [[tr('当前依据'), spec.calibration ? tr('已校准 · 实体尺') : tr('规格估算')]];
    if (density) note.title = tr('生效比例') + ' ' + density.toFixed(4) + tr(' CSS 像素 / 毫米');
    if (width) fields.push([tr('规格可视区域'), Number(width.toFixed(3)) + ' × ' +
      Number((spec.heightMm || width * spec.heightPx / spec.widthPx).toFixed(3)) + ' mm'],
      [tr('输出分辨率'), spec.widthPx + ' × ' + spec.heightPx]);
    for (const [key,value] of fields) {
      const row = document.createElement('span');
      const label = document.createElement('strong');
      label.textContent = value;
      row.append(key, label);
      note.append(row);
    }
  }
  element('profile-actions').hidden = !profile;
  renderDetectedDisplay();
  element('edit-monitor').hidden = !profile;
  element('remove-monitor').hidden = !profile;
  element('clear-ruler').hidden = !profile?.calibration;
  rulerLine.style.width = (density ? density * 50 : 180) + 'px';
  element('ruler-help').textContent = pinchZoomed() ? tr('请先恢复浏览器手势缩放。') :
    (density ? tr('目标 50 毫米。') : tr('把尺贴近屏面。')) + tr('量线段两端，填写实测毫米数。线段较长时可以横向滚动。');
}

async function refreshDisplay() {
  const request = ++displayRequest;
  try {
    const res = await fetch('/api/display');
    const info = res.ok ? await res.json() : null;
    if (request !== displayRequest) return;
    systemDisplay = info?.modelCode ? info : null;
    lookupResult = null;
    if (systemDisplay && !screen.isExtended) {
      const previous = state.confirmedDisplay;
      // Keep prior consent for the same output when only cm rounding changed.
      if (info.source === 'edid' && previous && previous !== displayIdentity(info)) {
        try {
          const [id,w,h,x,y] = JSON.parse(previous);
          if (id === info.modelCode && x === info.widthPx && y === info.heightPx &&
              Math.abs(w-info.widthMm)<=10 && Math.abs(h-info.heightMm)<=10) {
            state.confirmedDisplay = displayIdentity(info);
            remember();
          }
        } catch {}
      }
      lookupResult = {status:'pending'};
      if (info.source === 'edid' || !state.confirmedDisplay) render();
      try {
        const response = await fetch('/api/display?lookup');
        const data = await response.json();
        if (request !== displayRequest) return;
        if (displayIdentity(data.monitor) !== displayIdentity(info)) throw Error();
        lookupResult = data.result;
        if (lookupResult.status === 'verified' && info.source !== 'edid' && state.confirmedDisplay !== displayIdentity(info)) {
          systemDisplay = {...info, widthMm:lookupResult.widthMm,heightMm:lookupResult.heightMm,source:'vendor'};
        }
      } catch {
        if (request !== displayRequest) return;
        lookupResult = {status:'manual'};
      }
    }
  } catch {
    if (request === displayRequest) systemDisplay = null;
  }
  if (request === displayRequest) render();
}

function checkScreen() {
  const current = screenSignature();
  if (current !== lastScreen) {
    lastScreen = current;
    if (state.profile !== 'auto') screenNeedsCheck = true;
    systemDisplay = null;
    void refreshDisplay();
  }
  lastDpr = devicePixelRatio;
  render();
}
if (selectedProfile()?.signature && selectedProfile().signature !== lastScreen) screenNeedsCheck = true;
window.addEventListener('resize', checkScreen);
visualViewport?.addEventListener('resize', checkScreen);
let resolutionQuery;
function watchResolution() {
  resolutionQuery?.removeEventListener('change', watchResolution);
  resolutionQuery = matchMedia('(resolution: ' + devicePixelRatio + 'dppx)');
  resolutionQuery.addEventListener('change', watchResolution);
  if (lastDpr !== devicePixelRatio) checkScreen();
}
watchResolution();

const collectionsDialog = element('collections-dialog');
const collectionForm = element('collection-form');
const deviceProjectMenu = element('device-project-menu');
const deviceProjectForm = element('device-project-form');
const deviceProjectOptions = element('device-project-options');
let editedCollection = null;
let deviceProjectKey = null;
let deviceProjectAnchor = null;

function readCollections() {
  const list = stored('localStorage', collectionsKey, []);
  return Array.isArray(list) ? list.flatMap(entry => {
    const url = savedUrl(entry?.url);
    return url && typeof entry.id === 'string' && typeof entry.label === 'string'
      ? [{ id: entry.id, label: entry.label, url }] : [];
  }) : [];
}

function openProject(url, reload = false, approved = false) {
  if (!approved && mixedProjects()) {
    const dialog = element('replace-dialog');
    element('replace-title').textContent = tr(url ? '统一切换 {n} 台设备的网址？' : '清空 {n} 台设备的网址？', {n: tiles.size});
    element('replace-yes').textContent = url ? tr('全部切换') : tr('全部清空');
    element('replace-yes').onclick = () => {
      dialog.close();
      openProject(url, reload, true);
    };
    dialog.showModal();
    return;
  }
  address = url;
  addressInput.value = url ?? '';
  for (const tile of tiles.values()) {
    workspace.frames.get(tile.key).url = null;
    setTileAddress(tile, reload);
  }
  rememberWorkspace();
  syncAddressActions();
}

function showCollectionForm(entry) {
  editedCollection = entry?.id ?? null;
  collectionForm.elements.label.value = entry?.label ?? '';
  collectionForm.elements.url.value = entry?.url ?? addressInput.value.trim();
  element('save-collection').textContent = entry ? tr('保存修改') : tr('保存收藏');
  element('new-collection').hidden = !entry;
  setError('collection-error', '');
}

function renderCollections() {
  const list = readCollections();
  element('collections-empty').hidden = Boolean(list.length);
  const items = list.map(entry => {
    const row = document.createElement('li');
    const choice = document.createElement('button');
    choice.type = 'button';
    choice.className = 'collection-choice';
    choice.textContent = entry.label;
    choice.title = entry.url;
    choice.addEventListener('click', () => {
      collectionsDialog.close();
      openProject(entry.url);
    });
    const edit = document.createElement('button');
    edit.type = 'button';
    edit.textContent = tr('编辑');
    edit.setAttribute('aria-label', tr('编辑 ') + entry.label);
    edit.addEventListener('click', () => {
      showCollectionForm(entry);
      collectionForm.elements.label.focus();
    });
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = tr('删除');
    remove.setAttribute('aria-label', tr('删除 ') + entry.label);
    remove.addEventListener('click', () => {
      save('localStorage', collectionsKey, readCollections().filter(item => item.id !== entry.id));
      if (editedCollection === entry.id) showCollectionForm();
      renderCollections();
      syncAddressActions();
      renderAllEmptyQuick();
      collectionForm.elements.label.focus();
    });
    row.append(choice, edit, remove);
    return row;
  });
  element('collections-list').replaceChildren(...items);
}

element('open-collections').addEventListener('click', () => {
  showCollectionForm();
  renderCollections();
  collectionsDialog.showModal();
});
bookmarkButton.addEventListener('click', () => {
  const candidate = savedUrl(addressInput.value) ?? address;
  if (!candidate) return;
  const existing = readCollections().find(entry => entry.url === candidate);
  renderCollections();
  if (existing) {
    showCollectionForm(existing);
  } else {
    showCollectionForm();
    collectionForm.elements.label.value = defaultLabelForUrl(candidate);
    collectionForm.elements.url.value = candidate;
  }
  collectionsDialog.showModal();
  collectionForm.elements.label.focus();
  collectionForm.elements.label.select();
});
element('new-collection').addEventListener('click', () => {
  showCollectionForm();
  collectionForm.elements.label.focus();
});
collectionForm.addEventListener('submit', event => {
  event.preventDefault();
  const { label, url } = collectionForm.elements;
  const name = label.value.trim();
  const target = savedUrl(url.value);
  if (!name || !target) {
    setError('collection-error', name ? tr('请输入有效的网址。') : tr('请输入项目名称。'), name ? url : label);
    return;
  }
  const list = readCollections();
  const record = { id: editedCollection ?? crypto.randomUUID(), label: name, url: target };
  const position = list.findIndex(entry => entry.id === record.id);
  if (position < 0) list.push(record);
  else list[position] = record;
  save('localStorage', collectionsKey, list);
  renderCollections();
  syncAddressActions();
  renderAllEmptyQuick();
  showCollectionForm();
  collectionForm.elements.label.focus();
});

function populateDeviceProjectOptions() {
  const entries = readCollections();
  const tile = tiles.get(deviceProjectKey);
  const current = tile ? tileUrl(tile) : null;
  element('device-project-empty').hidden = Boolean(entries.length);
  deviceProjectOptions.replaceChildren(...entries.map(entry => {
    const row = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'project-choice';
    button.textContent = entry.label;
    button.title = entry.url;
    if (entry.url === current) button.setAttribute('aria-current', 'true');
    button.addEventListener('click', () => applyDeviceProject(entry.url));
    row.append(button);
    return row;
  }));
}

function positionDeviceProject() {
  if (!deviceProjectMenu.matches(':popover-open') || !deviceProjectAnchor) return;
  const rect = deviceProjectAnchor.getBoundingClientRect();
  const stageRect = stage.getBoundingClientRect();
  const viewport = document.documentElement;
  const margin = 8;
  const gap = 4;
  if (rect.bottom <= Math.max(0, stageRect.top) || rect.top >= Math.min(stageRect.bottom, viewport.clientHeight) ||
      rect.right <= Math.max(0, stageRect.left) || rect.left >= Math.min(stageRect.right, viewport.clientWidth)) {
    closeDeviceProject();
    return;
  }
  const below = viewport.clientHeight - rect.bottom - gap - margin;
  const above = rect.top - gap - margin;
  deviceProjectMenu.style.maxHeight = Math.min(400, Math.max(1, below, above)) + 'px';
  const menu = deviceProjectMenu.getBoundingClientRect();
  const left = Math.max(margin, Math.min(rect.left, viewport.clientWidth - menu.width - margin));
  const fitsBelow = below >= menu.height || below >= above;
  deviceProjectMenu.style.left = left + 'px';
  deviceProjectMenu.style.top = (fitsBelow ? rect.bottom + gap : rect.top - gap - menu.height) + 'px';
}

function closeDeviceProject() {
  if (deviceProjectMenu.matches(':popover-open')) deviceProjectMenu.hidePopover();
}

function openDeviceProject(tile, anchor) {
  const sameMenu = deviceProjectAnchor === anchor && deviceProjectMenu.matches(':popover-open');
  closeDeviceProject();
  if (sameMenu) return;
  deviceProjectKey = tile.key;
  deviceProjectAnchor = anchor;
  element('device-scope').textContent = tile.metrics.device.label + tr(' · 仅此设备');
  populateDeviceProjectOptions();
  const url = tileUrl(tile);
  deviceProjectForm.elements.url.value = url ?? '';
  deviceReloadButton.hidden = !url;
  const external = element('device-external');
  external.hidden = !url;
  if (url) external.href = url;
  else external.removeAttribute('href');
  setError('device-project-error', '');
  anchor.setAttribute('aria-expanded', 'true');
  deviceProjectMenu.showPopover({ source: anchor });
  positionDeviceProject();
  if (deviceProjectMenu.matches(':popover-open')) element('use-current-project').focus({ preventScroll: true });
}

function applyDeviceProject(url) {
  const tile = tiles.get(deviceProjectKey);
  if (!tile) return;
  openOnTile(tile, url);
  const anchor = deviceProjectAnchor;
  closeDeviceProject();
  anchor?.focus({ preventScroll: true });
}

deviceProjectMenu.addEventListener('beforetoggle', event => {
  if (event.newState === 'closed') {
    deviceProjectAnchor?.setAttribute('aria-expanded', 'false');
    deviceProjectAnchor = null;
    deviceProjectKey = null;
  }
});
window.addEventListener('resize', positionDeviceProject);
window.addEventListener('scroll', positionDeviceProject, { capture: true, passive: true });

deviceProjectForm.addEventListener('submit', event => {
  event.preventDefault();
  const field = deviceProjectForm.elements.url;
  const url = savedUrl(field.value);
  if (url) applyDeviceProject(url);
  else setError('device-project-error', tr('请选择收藏或输入有效的网址。'), field);
});
element('use-current-project').addEventListener('click', () => applyDeviceProject(null));
deviceReloadButton.addEventListener('click', () => {
  const tile = tiles.get(deviceProjectKey);
  const anchor = deviceProjectAnchor;
  if (tile && tileUrl(tile)) setTileAddress(tile, true);
  closeDeviceProject();
  anchor?.focus({ preventScroll: true });
});
window.addEventListener('storage', event => {
  if (event.key !== collectionsKey) return;
  syncAddressActions();
  renderAllEmptyQuick();
  if (collectionsDialog.open) renderCollections();
  if (deviceProjectMenu.matches(':popover-open')) {
    populateDeviceProjectOptions();
    positionDeviceProject();
  }
});

addressInput.addEventListener('input', syncAddressActions);
clearAddressButton.addEventListener('click', () => {
  openProject(null);
  setError('address-error', '');
  addressInput.focus();
});
reloadPreviewButton.addEventListener('click', () => {
  for (const tile of tiles.values()) setTileAddress(tile, true);
});
element('project').addEventListener('submit', event => {
  event.preventDefault();
  const url = savedUrl(addressInput.value);
  if (url) openProject(url, true);
  setError('address-error', url ? '' : tr('请输入有效的网址，例如 http://localhost:5173 或 example.com。'), addressInput);
});



function renderDetectedDisplay() {
  const detected = element('detected-display');
  detected.hidden = !systemDisplay;
  if (!systemDisplay) {
    const fallback = document.createElement('a');
    fallback.href = 'https://www.google.com/search?q=monitor+model+active+display+area+mm';
    fallback.target = '_blank';
    fallback.rel = 'noopener noreferrer';
    fallback.textContent = tr('手动搜索 ↗');
    element('auto-note').append(' ', fallback);
    return;
  }
  const info = systemDisplay;
  const width = info.widthMm;
  const size = width && info.heightMm ? width + ' × ' + info.heightMm + tr(' 毫米')
    : width ? tr('可视宽 ') + width.toFixed(3) + tr(' 毫米') : tr('未读到可用的实物尺寸');
  const sourceLabel = info.source === 'vendor' ? tr('厂商规格') : info.source === 'edid' ? tr('EDID（毫米级）') : tr('Windows 上报（厘米级）');
  element('detected-model').textContent = info.model || info.modelCode;
  element('detected-spec').textContent = [size, info.widthPx && info.heightPx ? info.widthPx + ' × ' + info.heightPx + tr(' 像素') : '',
    sourceLabel].filter(Boolean).join(' · ');
  const confirm = element('confirm-display');
  confirm.hidden = !canUseDetectedDisplay();
  const confirmed = state.profile === 'auto' && displaySpec() === info;
  confirm.textContent = confirmed ? tr('已采用此尺寸') : tr('使用这个尺寸');
  confirm.hidden ||= confirmed;
  element('detected-model').hidden = state.profile === 'auto';
  if (confirmed) element('detected-spec').textContent = sourceLabel;
  const link = element('vendor-lookup');
  const status = lookupResult?.status;
  link.href = lookupResult?.url || 'https://www.google.com/search?q=' + encodeURIComponent((info.model || '') + ' ' + info.modelCode + ' manufacturer official active display size');
  link.textContent = lookupResult?.url ? tr('查厂商规格 ↗') : tr('手动搜索 ↗');
  const label = status === 'pending' ? tr('正在核对规格…') : status === 'series' ? tr('仅匹配系列，沿用本机尺寸') :
    status === 'manual' ? tr('未核实官网尺寸') : '';
  if (label) element('detected-spec').textContent += ' · ' + label;
}
const warning = element('switch-warning');
element('keep-scale').onclick = () => warning.hidden = true;
profilePicker.addEventListener('change', () => warning.hidden = true);
element('monitor-dialog').addEventListener('close', () => warning.hidden = true);
element('confirm-display').onclick = () => {
  if (selectedProfile()?.calibration) {
    warning.hidden = false;
    element('keep-scale').focus();
  } else element('use-spec').click();
};
element('use-spec').addEventListener('click', () => {
  warning.hidden = true;
  if (!canUseDetectedDisplay()) return;
  state.confirmedDisplay = displayIdentity(systemDisplay);
  state.profile = 'auto';
  screenNeedsCheck = false;
  remember();
  render();
});


function openDesktop() {
  const [width, height] = state.desktopCustom ?? desktopPresets.fhd;
  desktopForm.elements.width.value = width;
  desktopForm.elements.height.value = height;
  setError('desktop-error', '');
  element('desktop-dialog').showModal();
}
desktopForm.addEventListener('submit', event => {
  event.preventDefault();
  const { width, height } = desktopForm.elements;
  const w = inRange(width, true), h = inRange(height, true);
  if (!w || !h) return setError('desktop-error', tr('请输入 200–7680 像素的整数宽高。'), w ? height : width);
  state.desktopCustom = [w, h];
  element('desktop-dialog').close();
  useCustom(desktopKey('custom'));
});

let editingKey;
const averageButton=document.createElement('button');
averageButton.type='button';
averageButton.textContent=localText('恢复平均尺寸','Reset to average','평균 크기로 복원');
customForm.append(averageButton);
function fillCustom(profile){
  const {w,h,wm,hm}=customForm.elements;
  [w.value,h.value]=profile.layout;
  [wm.value,hm.value]=profile.screenMm??['',''];
  setError('custom-error','');
}
averageButton.onclick=()=>fillCustom(averages.get(editingKey));
function openCustom(key) {
  editingKey=key;
  element('custom-title').textContent=deviceFor(key).label;
  if(androidMode){
    const {w,h}=customForm.elements;
    customForm.querySelector('.subtle').textContent=localText('布局使用 dp，毫米尺寸用于实物大小预览。','Layout uses dp. Dimensions in mm set the physical preview size.','레이아웃은 dp, 실제 크기는 mm를 사용합니다.');
    w.previousSibling.textContent=localText('布局宽','Layout width','레이아웃 너비')+' (dp) ';
    h.previousSibling.textContent=localText('布局高','Layout height','레이아웃 높이')+' (dp) ';
  }
  fillCustom(state[key]??averages.get(key));
  setError('custom-error', '');
  element('custom-dialog').showModal();
}
customForm.addEventListener('submit', event => {
  event.preventDefault();
  const { w, h, wm, hm } = customForm.elements;
  const width = inRange(w, true), height = inRange(h, true);
  const widthMm = inRange(wm), heightMm = inRange(hm);
  if (!width || !height) return setError('custom-error', tr('请输入 200–2400 像素的整数宽高。'), width ? h : w);
  if ((wm.value || hm.value) && (!widthMm || !heightMm)) {
    return setError('custom-error', tr('请同时填写有效的可视宽高（15–700 毫米），或将两项留空。'), widthMm ? hm : wm);
  }
  const key=editingKey;
  const profile={layout:[width,height],screenMm:widthMm&&heightMm?[widthMm,heightMm]:null};
  if(androidMode){
    try{registerScreen(key,deviceFor(key).label,profile.layout)}
    catch{return setError('custom-error',localText('安卓短边至少 240 dp，长宽比不超过 3.5，过大时请缩小尺寸。','Use at least 240 dp per side, up to 3.5:1. Reduce oversized dimensions.','최소 240dp, 비율은 3.5 이하입니다. 크기를 줄여 보세요.'),w)}
  }
  state[key]=profile;
  setCustomDevice(key,profile);
  element('custom-dialog').close();
  if(androidMode&&workspace.frames.has(key)){
    remember();chooseAndroidScreen(key,true);renderCatalog(key);
  }else useCustom(key);
});

for (const button of document.querySelectorAll('[data-close]')) {
  button.addEventListener('click', () => element(button.dataset.close).close());
}
element('monitor-open').addEventListener('click', () => {
  monitorForm.hidden = true;
  setError('ruler-error', '');
  element('monitor-dialog').showModal();
  renderMonitor();
  void refreshDisplay();
});
profilePicker.addEventListener('change', () => {
  if (profilePicker.value === 'auto' && selectedProfile()?.calibration && canUseDetectedDisplay()) {
    profilePicker.value = state.profile;
    element('confirm-display').click();
    return;
  }
  state.profile = profilePicker.value;
  screenNeedsCheck = false;
  if (selectedProfile()) selectedProfile().signature = screenSignature();
  monitorForm.hidden = true;
  remember();
  render();
});

function setBasis() {
  const byWidth = monitorForm.elements.basis.value === 'width';
  element('width-field').hidden = !byWidth;
  element('diagonal-field').hidden = byWidth;
}
monitorForm.elements.basis.addEventListener('change', setBasis);
function editMonitor(profile) {
  warning.hidden = true;
  editing = profile ?? null;
  monitorForm.reset();
  const fields = monitorForm.elements;
  if (profile) {
    for (const name of ['label', 'widthMm', 'diagonalIn', 'widthPx', 'heightPx']) fields[name].value = profile[name] ?? '';
    fields.basis.value = profile.diagonalIn ? 'diagonal' : 'width';
  }
  setBasis();
  setError('monitor-error', '');
  monitorForm.hidden = false;
  fields.label.focus();
}
element('cancel-monitor').onclick = () => {
  monitorForm.hidden = true;
  element(editing ? 'edit-monitor' : 'add-monitor').focus();
};
element('add-monitor').addEventListener('click', () => editMonitor());
element('edit-monitor').addEventListener('click', () => editMonitor(selectedProfile()));

const monitorQuickPresets = [
  [tr('14" 笔记本'), 14, 2560, 1600],
  [tr('15.6" 笔记本'), 15.6, 1920, 1080],
  [tr('16" 笔记本'), 16, 2560, 1600],
  ['24" FHD', 23.8, 1920, 1080],
  ['27" 2K', 27, 2560, 1440],
  ['27" 4K', 27, 3840, 2160],
  ['32" 4K', 31.5, 3840, 2160],
  [tr('34" 带鱼屏'), 34, 3440, 1440],
];
for (const [label, diagonalIn, widthPx, heightPx] of monitorQuickPresets) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.addEventListener('click', () => {
    setError('monitor-error', '');
    const fields = monitorForm.elements;
    if (!editing) fields.label.value = label;
    fields.basis.value = 'diagonal';
    setBasis();
    fields.diagonalIn.value = String(diagonalIn);
    fields.widthPx.value = String(widthPx);
    fields.heightPx.value = String(heightPx);
    fields.label.focus();
  });
  element('monitor-presets').append(button);
}

function addProfile(label, spec) {
  const profile = { ...spec, label, id: crypto.randomUUID(), signature: screenSignature() };
  state.profiles.push(profile);
  state.profile = profile.id;
  return profile;
}
monitorForm.addEventListener('submit', event => {
  event.preventDefault();
  const fields = monitorForm.elements;
  const label = fields.label.value.trim();
  const widthPx = inRange(fields.widthPx, true), heightPx = inRange(fields.heightPx, true);
  const field = fields.basis.value === 'width' ? fields.widthMm : fields.diagonalIn;
  const measurement = inRange(field);
  if (!label || !measurement || !widthPx || !heightPx) {
    const missing = !label ? fields.label : !measurement ? field : !widthPx ? fields.widthPx : fields.heightPx;
    return setError('monitor-error', tr('请补全显示器名称、实物尺寸和输出分辨率。'), missing);
  }
  const spec = { widthPx, heightPx, [field.name]: measurement };
  if (editing) {
    Object.assign(editing, { ...spec, label, signature: screenSignature() });
    delete editing[field.name === 'widthMm' ? 'diagonalIn' : 'widthMm'];
    profilePicker.replaceChildren();
  } else addProfile(label, spec);
  screenNeedsCheck = false;
  monitorForm.hidden = true;
  const activeTile = selectedTile();
  if (activeTile && !activeTile.metrics?.device.desktop && activeTile.metrics?.device.screenMm) {
    workspace.fitAll = false;
    setZoom(activeTile, 'full');
    rememberWorkspace();
  }
  remember();
  render();
  profilePicker.focus();
});

element('remove-monitor').addEventListener('click', () => {
  if (!selectedProfile()) return;
  state.profiles = state.profiles.filter(profile => profile.id !== state.profile);
  state.profile = 'auto';
  screenNeedsCheck = false;
  monitorForm.hidden = true;
  remember();
  render();
  profilePicker.focus();
});

function applyRulerCalibration(lineEl, field, errorId, onSuccess) {
  const value = inRange(field);
  const width = lineEl.getBoundingClientRect().width;
  if (pinchZoomed()) return setError(errorId, tr('请先恢复浏览器手势缩放。'), field);
  const calibration = calibrate(width, value, devicePixelRatio);
  if (!calibration) return setError(errorId, tr('请输入线段实际量到的毫米数。'), field);
  const profile = selectedProfile() ?? addProfile(systemDisplay?.model ?? tr('本机显示器'), displaySpec() ?? {});
  Object.assign(profile, { calibration, signature: screenSignature() });
  screenNeedsCheck = false;
  const activeTile = selectedTile();
  if (activeTile && !activeTile.metrics?.device.desktop && activeTile.metrics?.device.screenMm) {
    workspace.fitAll = false;
    setZoom(activeTile, 'full');
    rememberWorkspace();
  }
  field.value = '';
  setError(errorId, '');
  remember();
  render();
  onSuccess?.();
}

function clearRulerCalibration(onSuccess) {
  const profile = selectedProfile();
  if (!profile) return;
  delete profile.calibration;
  remember();
  render();
  onSuccess?.();
}

element('ruler-form').addEventListener('submit', event => {
  event.preventDefault();
  applyRulerCalibration(rulerLine, event.currentTarget.elements.namedItem('length'), 'ruler-error');
});
element('clear-ruler').addEventListener('click', () => clearRulerCalibration());

element('quick-ruler-form').addEventListener('submit', event => {
  event.preventDefault();
  applyRulerCalibration(quickRulerLine, event.currentTarget.elements.namedItem('length'), 'quick-ruler-error', () => {
    quickRuler.open = false;
    quickRuler.querySelector('summary').focus();
  });
});
element('quick-clear-ruler').addEventListener('click', () => clearRulerCalibration(() => {
  quickRuler.open = false;
  quickRuler.querySelector('summary').focus();
}));

// 同页多端实时同步、异页自动分开处理 & 状态栏自动识别监听
window.addEventListener('message', event => {
  if (event.origin !== location.origin) return;
  const data = event.data;
  if (!data || data.__dpSync !== 1 || typeof data.tileKey !== 'string') return;
  const source = tiles.get(data.tileKey);
  if (!source || event.source !== source.frame.contentWindow) return;
  if (data.kind === 'canvas-wheel' && Number.isFinite(data.x) && Number.isFinite(data.y)) {
    return canvasWheel(data, source.frame);
  }
  if (data.kind === 'canvas-reset') return resetCanvas();
  if (data.kind === 'ready') return sendModes(source);

  if (data.kind === 'statusHint') {
    const nextHint = {
      fullscreen: Boolean(data.fullscreen),
      hasBuiltinStatusBar: Boolean(data.hasBuiltinStatusBar),
      tone: data.tone === 'dark' ? 'dark' : 'light',
    };
    const prev = source.autoHint;
    if (prev.fullscreen !== nextHint.fullscreen ||
        prev.hasBuiltinStatusBar !== nextHint.hasBuiltinStatusBar ||
        prev.tone !== nextHint.tone) {
      source.autoHint = nextHint;
      scheduleRender();
    }
    return;
  }

  if (!state.syncEnabled) return;
  const groupKey = syncGroupKey(source);
  if (!groupKey) return;
  const peers = [...tiles.values()].filter(peer => peer !== source && syncGroupKey(peer) === groupKey);

  if (data.kind === 'navigate' && typeof data.url === 'string') {
    const clean = savedUrl(data.url);
    if (!clean) return;
    const prevKey = normalizePageKey(source.currentLiveUrl);
    const nextKey = normalizePageKey(clean);
    source.currentLiveUrl = clean;
    if (source.desktopUrl && !source.desktopChrome.hidden) {
      source.desktopUrl.textContent = clean.replace(/^https?:\/\//i, '');
    }
    if (modes.navigate && prevKey && nextKey && prevKey !== nextKey) {
      const targetProxyPath = proxyPathFor(clean);
      for (const peer of peers) {
        peer.currentLiveUrl = clean;
        if (peer.desktopUrl && !peer.desktopChrome.hidden) {
          peer.desktopUrl.textContent = clean.replace(/^https?:\/\//i, '');
        }
        if (targetProxyPath) {
          peer.frame.contentWindow?.postMessage({ __dpSync: 1, kind: 'navigate', proxyUrl: targetProxyPath }, location.origin);
        }
      }
    }
    return;
  }

  if (modes[data.kind] && ['scroll', 'click', 'input'].includes(data.kind)) {
    for (const peer of peers) {
      peer.frame.contentWindow?.postMessage({ ...data, __dpSync: 1 }, location.origin);
    }
  }
});

// Canvas zoom changes the view, never the iframe's layout size or saved device scale.
function sizeCanvas() {
  const { width, height, fillX, fillY } = canvasBounds;
  const normal = canvasZoom === 1;
  const scaledWidth = width * canvasZoom;
  const scaledHeight = height * canvasZoom;
  const clientWidth = stage.clientWidth;
  const clientHeight = stage.clientHeight;
  canvasLeft = normal ? 0 : Math.max(0, (clientWidth - scaledWidth) / 2);
  canvasTop = normal ? 0 : Math.max(0, (clientHeight - scaledHeight) / 2);
  board.style.width = normal && fillX ? '100%' : width + 'px';
  board.style.height = normal && fillY ? '100%' : height + 'px';
  extentBox.style.width = (normal ? fillX : scaledWidth <= clientWidth) ? '100%' : scaledWidth + 'px';
  extentBox.style.height = (normal ? fillY : scaledHeight <= clientHeight) ? '100%' : scaledHeight + 'px';
  board.style.transform = normal ? '' :
    'translate(' + canvasLeft + 'px,' + canvasTop + 'px) scale(' + canvasZoom + ')';
  canvasReset.hidden = normal;
  if (!normal) canvasReset.textContent = tr('画布') + ' ' + Math.round(canvasZoom * 100) + '% ↺';
}

function changeCanvasZoom(next, x, y) {
  if (!canvasBounds || next === canvasZoom || [...tiles.values()].some(t => t.drag)) return;
  const worldX = (stage.scrollLeft + x - canvasLeft) / canvasZoom;
  const worldY = (stage.scrollTop + y - canvasTop) / canvasZoom;
  const modeChanged = (canvasZoom === 1) !== (next === 1);
  canvasZoom = next;
  if (modeChanged) {
    const spec = displaySpec();
    renderFooter(selectedTile(), spec, pinchZoomed() ? null : pixelsPerMillimetre(spec, devicePixelRatio));
  }
  sizeCanvas();
  stage.scrollTo(worldX * next + canvasLeft - x, worldY * next + canvasTop - y);
  alignAllActions();
  if (deviceProjectMenu.matches(':popover-open')) closeDeviceProject();
}

function resetCanvas() {
  if (canvasZoom !== 1) changeCanvasZoom(1, stage.clientWidth / 2, stage.clientHeight / 2);
}
canvasReset.addEventListener('click', resetCanvas);
document.addEventListener('keydown', event => {
  if (canvasZoom === 1 || !(event.ctrlKey || event.metaKey) || event.key !== '0' ||
      event.altKey || event.shiftKey || document.querySelector('dialog[open]')) return;
  event.preventDefault();
  resetCanvas();
});

function canvasWheel(event, frame) {
  if (event.altKey) return;
  const zooming = event.ctrlKey || event.metaKey;
  if (!zooming && !event.shiftKey) return; // Native vertical scrolling, including inside previews.
  const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
  if (!Number.isFinite(delta) || !delta) return;
  if (!frame && event.cancelable) event.preventDefault();
  const pixels = delta * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stage.clientWidth : 1);
  if (!zooming) {
    stage.scrollLeft += pixels;
    return;
  }
  const bounds = stage.getBoundingClientRect();
  const rect = frame?.getBoundingClientRect();
  const x = (rect ? rect.left + rect.width * event.x : event.clientX) - bounds.left - stage.clientLeft;
  const y = (rect ? rect.top + rect.height * event.y : event.clientY) - bounds.top - stage.clientTop;
  const step = Math.max(-0.25, Math.min(0.25, pixels / 1000));
  const next = Math.min(4, Math.max(.25, canvasZoom * Math.exp(-step)));
  changeCanvasZoom(Math.abs(next - 1) < .005 ? 1 : next, x, y);
}
stage.addEventListener('wheel', event => canvasWheel(event), { passive: false });


observeSize.observe(stage);
addressInput.value = address ?? '';
syncAddressActions();
renderCatalog();
render();
rememberWorkspace();
void refreshDisplay();

if (androidMode) {
  const {mountAndroid,registerCustomScreen} = await import('./android.mjs');
  registerScreen=registerCustomScreen;
  for(const key of customTypes.keys()){
    const d=deviceFor(key);
    registerScreen(key,d.label,d.layout);
  }
  const android = mountAndroid(selectedTile().viewportHost,stage,androidSettings,(keys,isTurned)=>{
    const layout=rememberAndroidLayout&&stored('localStorage','device-preview.android.layout',{})||{};
    const primary=keys[0];
    const oldZoom=workspace.frames.get(workspace.devices[0]).zoom;
    workspace.devices=keys;
    if(!keys.includes(workspace.active))workspace.active=primary;
    for(const id of workspace.frames.keys())if(!keys.includes(id))workspace.frames.delete(id);
    for(const key of keys){
      if(!workspace.frames.has(key)){
        const position=cleanPosition(layout[key]?.position);
        const zoom=layout[key]?.zoom;
        workspace.frames.set(key,{url:null,position,pinned:!!position,rotated:false,statusBar:'hide',
          zoom:['fit','full','handheld','manual'].includes(zoom?.mode)?{mode:zoom.mode,percent:clampPercent(zoom.percent)}:{...oldZoom}});
      }
    }
    for (const key of keys) {
      const turned=isTurned(key), tile=tiles.get(key);
      if (tile) applyRotation(tile,turned);
      else workspace.frames.get(key).rotated=turned;
    }
    renderCatalog();
    render();
    if(keys.length===1)scrollTileIntoView(selectedTile());
    return keys.map(key=>tiles.get(key));
  }, locked => {
    screenLocked = locked;
    for (const tile of tiles.values()) updateRotationControl(tile);
    for (const card of element('device-cards').querySelectorAll('button')) card.disabled = locked;
  },()=>workspace.devices.indexOf(workspace.active),()=>selectionMessage(tr('最多同时预览 {max} 台，请先移除一台。',{max:maximumTiles}),true),
  (key,turned)=>{
    const f=workspace.frames.get(key);
    if(f&&f.rotated!==turned){f.rotated=turned;render()}
  },on=>{
    rememberAndroidLayout=on;
    if(on)rememberWorkspace();
  },alignAllActions);
  chooseAndroidScreen=android.selectScreen;
  rotateAndroidScreen=android.rotateScreen;
}
