import { resolveSpecs } from './monitor-lookup.mjs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readLocalDisplay } from './display.mjs';

const port = 5360;
const selfHost = '127.0.0.1:' + port;
const loopback = new Set(['127.0.0.1','localhost','[::1]']);
const trusted = new Set();
for (const arg of process.argv.slice(2)) {
  let origin;
  try {
    if (!arg.startsWith('--trust=')) throw new Error();
    origin = new URL(arg.slice('--trust='.length));
    if (!['https:', 'http:'].includes(origin.protocol) || origin.username || origin.password ||
        origin.pathname !== '/' || origin.search || origin.hash || origin.hostname.includes('*')) throw new Error();
  } catch {
    console.error('请按 --trust=https://test.example.com 指定完整来源，不含账号、路径、查询参数或通配符。');
    process.exit(1);
  }
  trusted.add(origin.origin);
}
const androidAssets = new Map([
  ['/apk.webmanifest', ['apk.webmanifest','application/manifest+json']],
  ['/apk-192.png', ['apk-192.png','image/png']],
  ['/apk-512.png', ['apk-512.png','image/png']]
]);
const assets = new Map([
  ['/changelog.md', ['../docs/CHANGELOG.md','text/plain']],
  ['/android-profiles.mjs', ['android-profiles.mjs','text/javascript']],
  ['/android-mic.js', ['android-mic.js','text/javascript']],
  ['/android.mjs', ['android.mjs','text/javascript']],
  ['/', ['index.html', 'text/html']],
  ['/style.css', ['style.css', 'text/css']],
  ['/i18n.mjs', ['i18n.mjs', 'text/javascript']],
  ['/app.mjs', ['app.mjs', 'text/javascript']],
  ['/devices.mjs', ['devices.mjs', 'text/javascript']],
  ['/scale.mjs', ['scale.mjs', 'text/javascript']],
  ['/sync-bridge.js', ['sync-bridge.js', 'text/javascript']],
]);

const security = {
  'Cache-Control': 'no-store',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  // Allow Codex's annotation stylesheet by its exact content hash.
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'sha256-ZzewhgBFITQeUHvM5w6+OEK1cxiNvPd1ERZK8Kga1C8=' 'sha256-62lPaUtpvg47KrxPOXYc0Ki8fkE6PNsbY5I9DpyEwZ4='; frame-src http: https:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; object-src 'none'",
};

function decodeOriginToken(token) {
  try {
    const origin = Buffer.from(token, 'base64url').toString('utf8');
    const url = new URL(origin);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return null;
    if (loopback.has(url.hostname)) {
      if (url.port === String(port) || url.port === '5361') return null;
    } else if (!trusted.has(url.origin)) return null;
    return url.origin;
  } catch { return null; }
}

function encodeOriginToken(origin) {
  return Buffer.from(origin, 'utf8').toString('base64url');
}

function resolveProxyTarget(req, parsedUrl) {
  const direct = parsedUrl.pathname.match(/^\/__p\/([^/]+)(\/.*)?$/);
  if (direct) {
    const origin = decodeOriginToken(direct[1]);
    if (!origin) return null;
    return {
      origin,
      token: direct[1],
      targetUrl: origin + (direct[2] || '/') + parsedUrl.search,
    };
  }
  const referer = req.headers.referer;
  if (!referer) return null;
  try {
    const refUrl = new URL(referer);
    if (refUrl.host !== selfHost) return null;
    const match = refUrl.pathname.match(/^\/__p\/([^/]+)(\/.*)?$/);
    if (!match) return null;
    const origin = decodeOriginToken(match[1]);
    if (!origin) return null;
    return {
      origin,
      token: match[1],
      targetUrl: origin + parsedUrl.pathname + parsedUrl.search,
    };
  } catch { return null; }
}

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', chunk => {
      size += chunk.length;
      if (size > 8 * 1024 * 1024) {
        req.destroy();
        reject(new Error('Request body too large'));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function injectSyncBridge(html) {
  const tag = '<script src="/sync-bridge.js" defer></script>';
  if (/<\/body>/i.test(html)) return html.replace(/<\/body>/i, tag + '</body>');
  if (/<\/html>/i.test(html)) return html.replace(/<\/html>/i, tag + '</html>');
  return html + tag;
}

async function handleProxy(req, res, resolved) {
  const forwardHeaders = {};
  for (const [key, value] of Object.entries(req.headers)) {
    if (!value) continue;
    const lower = key.toLowerCase();
    if (['cookie', 'authorization', 'proxy-authorization', 'host', 'connection', 'content-length', 'accept-encoding', 'referer', 'origin', 'sec-fetch-dest', 'sec-fetch-mode', 'sec-fetch-site'].includes(lower)) continue;
    forwardHeaders[lower] = Array.isArray(value) ? value.join(', ') : value;
  }
  forwardHeaders['accept-encoding'] = 'identity';

  let body;
  if (!['GET', 'HEAD'].includes(req.method)) {
    body = await readRequestBody(req);
  }

  let upstream;
  try {
    upstream = await fetch(resolved.targetUrl, {
      method: req.method,
      headers: forwardHeaders,
      body: body?.length ? body : undefined,
      redirect: 'manual',
    });
  } catch {
    res.writeHead(502, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' })
      .end('Cannot connect / 无法连接目标网页：' + resolved.targetUrl);
    return;
  }

  const outHeaders = { 'Cache-Control': 'no-store' };
  const stripped = new Set([
    'content-encoding',
    'content-length',
    'transfer-encoding',
    'connection',
    'x-frame-options',
    'content-security-policy',
    'content-security-policy-report-only',
    'set-cookie',
  ]);
  for (const [key, value] of upstream.headers.entries()) {
    const lower = key.toLowerCase();
    if (stripped.has(lower)) continue;
    if (lower === 'location') {
      try {
        const nextUrl = new URL(value, resolved.targetUrl);
        if (['http:', 'https:'].includes(nextUrl.protocol)) {
          const token = encodeOriginToken(nextUrl.origin);
          if (!decodeOriginToken(token)) {
            res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Redirect blocked. Turn off sync and retry. / 目标跳转到了未授权联动的站点。请关闭同步后直连预览。');
            return;
          }
          outHeaders.location = '/__p/' + token + nextUrl.pathname + nextUrl.search + nextUrl.hash;
        }
      } catch { /* Ignore invalid redirect location. */ }
      continue;
    }
    outHeaders[lower] = value;
  }

  const contentType = upstream.headers.get('content-type') || '';
  if (req.method === 'HEAD') {
    res.writeHead(upstream.status, outHeaders).end();
    return;
  }

  const raw = Buffer.from(await upstream.arrayBuffer());
  if (/\btext\/html\b/i.test(contentType)) {
    const injected = Buffer.from(injectSyncBridge(raw.toString('utf8')), 'utf8');
    outHeaders['content-length'] = String(injected.length);
    res.writeHead(upstream.status, outHeaders).end(injected);
    return;
  }

  outHeaders['content-length'] = String(raw.length);
  res.writeHead(upstream.status, outHeaders).end(raw);
}

async function serve(req, res) {
  const mobile = req.socket.localPort === 5361;
  const expectedHost = mobile ? '127.0.0.1:5361' : selfHost;
  if (req.headers.host !== expectedHost) return res.writeHead(403).end();
  const parsedUrl = new URL(req.url, 'http://' + selfHost);
  const pathname = parsedUrl.pathname;
  let headers = security;
  try {
    if(!mobile && pathname==='/api/android-ready') {
      return res.writeHead(androidServer.listening?204:503,security).end();
    }
    if (mobile && pathname.startsWith('/android/')) {
      if (req.method !== 'POST' || req.headers.origin !== 'http://' + expectedHost ||
          req.headers['sec-fetch-site'] !== 'same-origin' || req.headers['x-preview'] !== 'apk') return res.writeHead(403).end();
      const {handle} = await import('./android-server.mjs');
      return await handle(req,res,pathname.slice(9));
    }
    if (pathname === '/api/sync-origins') {
      if (req.headers['sec-fetch-site'] !== 'same-origin') return res.writeHead(403).end();
      return res.writeHead(200, {...security,'Content-Type':'application/json'}).end(JSON.stringify(mobile ? [] : [...trusted]));
    }
    if (pathname === '/api/display') {
      if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405).end();
      if (req.headers['sec-fetch-site'] === 'cross-site') return res.writeHead(403).end();
      const monitor = req.method === 'HEAD' ? undefined : await readLocalDisplay();
      if (monitor && parsedUrl.searchParams.has('lookup')) {
        if (req.headers['sec-fetch-site'] !== 'same-origin') return res.writeHead(403).end();
        const result = await resolveSpecs(monitor);
        return res.writeHead(200, {...security,'Content-Type':'application/json'}).end(JSON.stringify({monitor,result}));
      }
      const data = JSON.stringify(monitor);
      return res.writeHead(200, { ...security, 'Content-Type': 'application/json' }).end(data);
    }
    const asset = assets.get(pathname) ?? (mobile && androidAssets.get(pathname));
    if (asset && (req.method === 'GET' || req.method === 'HEAD')) {
      const [file, type] = asset;
      let content = await readFile(new URL(file, import.meta.url));
      if(mobile && file==='index.html'){
        content=content.toString('utf8').replace('</head>', '<link rel="manifest" href="/apk.webmanifest"></head>');
      }
      return res.writeHead(200, { ...headers, 'Content-Type': type + '; charset=utf-8' })
        .end(req.method === 'HEAD' ? undefined : content);
    }
    if (mobile) return res.writeHead(404,security).end();
    const proxyTarget = resolveProxyTarget(req, parsedUrl);
    if (proxyTarget) {
      if (req.headers['sec-fetch-site'] !== 'same-origin' ||
          req.headers['sec-fetch-dest'] === 'document' ||
          req.headers['service-worker']) return res.writeHead(403).end();
      return await handleProxy(req, res, proxyTarget);
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405).end();
    res.writeHead(404, security).end();
  } catch {
    if(res.headersSent)res.destroy(); else res.writeHead(500, security).end();
  }
}
const server=createServer(serve);
// Keep Android controls off the origin serving user project scripts.
const androidServer=createServer(serve);
androidServer.on('error', () => console.error('Android preview port 5361 unavailable'));
server.on('listening',()=>androidServer.listen(5361,'127.0.0.1'));
server.on('error', error => {
  console.error(error.code === 'EADDRINUSE' ? '端口 5360 已占用。请检查是否已运行多端尺寸预览。' : error.message);
  process.exitCode = 1;
});
server.listen(port, '127.0.0.1', () => console.log('多端尺寸预览 · http://127.0.0.1:5360/'));

