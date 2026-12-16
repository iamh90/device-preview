// Never accept a URL, model or query from a browser request.
const brands = {
  SAM:'samsung.com', DEL:'dell.com', AUS:'asus.com', ACI:'asus.com', GSM:'lg.com',
  ACR:'acer.com', BNQ:'benq.com', HPN:'hp.com', HWP:'hp.com', LEN:'lenovo.com',
  PHL:'philips.com', AOC:'aoc.com', MSI:'msi.com', VSC:'viewsonic.com',
  EIZ:'eizoglobal.com', ENC:'eizoglobal.com', GBT:'gigabyte.com', SNY:'sony.com',
  APP:'apple.com', IVM:'iiyama.com', NEC:'sharpnecdisplays.us', LGD:'lgdisplay.com'
};
const neo = 'https://www.samsung.com/au/monitors/gaming/odyssey-neo-g8-g85nb-32-inch-ls32bg852nexxy/';
const domain = d => brands[d.modelCode.slice(0,3)];
const close = (a,b,t) => Math.abs(a-b)<=t;
function compatible(d,w,h) {
  return w>=50 && h>=40 && w<=4000 && h<=4000 &&
    (!d.widthPx || !d.heightPx || Math.abs(w/h*d.heightPx/d.widthPx-1)<.035) &&
    (!d.widthMm || close(d.widthMm,w,10)) && (!d.heightMm || close(d.heightMm,h,10));
}

export function localSize(d) {
  const {timings=[],...base}=d;
  const sizes=timings.filter(([w,h])=>compatible(d,w,h));
  if (!sizes.length || sizes.some(([w,h])=>!close(w,sizes[0][0],1)||!close(h,sizes[0][1],1))) return base;
  return {...base,widthMm:sizes[0][0],heightMm:sizes[0][1],source:'edid'};
}

function modelToken(d) {
  return d.model?.toUpperCase().split(/\s+/).find(t=>/^(?=.*[A-Z])(?=.*\d.*\d)[A-Z0-9-]{5,18}$/.test(t));
}
export function parseArea(html) {
  const text=html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,' ')
    .replace(/<[^>]*>/g,' ').replace(/&nbsp;|&#160;/g,' ').replace(/&times;|&#215;/g,'×').replace(/\s+/g,' ');
  const matches=[...text.matchAll(/(?:active display size|display viewing area|active (?:display |viewing )?area|display area|viewable area|有效显示区域|可视区域|액티브 디스플레이 사이즈)\s*(?:\([hwv×x /.*]+\))?\s*(\(mm\))?\s*[:：]?\s*(\d{2,4}(?:\.\d+)?)\s*(?:mm)?\s*(?:\(H\))?\s*[x×*]\s*(\d{2,4}(?:\.\d+)?)\s*(?:\(V\))?\s*(mm)?/gi)]
    .filter(m=>m[1]||m[4]).map(m=>[Number(m[2]),Number(m[3])]);
  if (new Set(matches.map(String)).size===1) return matches[0];
}

function allowed(url,host) {
  try {
    const u=new URL(url);
    return u.protocol==='https:' && !u.port && !u.username && !u.password &&
      (u.hostname===host || u.hostname.endsWith('.'+host));
  } catch {return false}
}
async function download(url,host,signal) {
  for (let i=0;i<3 && allowed(url,host);i++) {
    const res=await fetch(url,{signal,redirect:'manual',headers:{'User-Agent':'DevicePreview/1.1 (monitor specification lookup)'}});
    if (res.status>=300 && res.status<400 && res.headers.has('location')) {
      await res.body?.cancel();
      url=new URL(res.headers.get('location'),url).href;
      continue;
    }
    if (!res.ok || !/html|xml/i.test(res.headers.get('content-type')||'')) {await res.body?.cancel(); break}
    let size=0;
    const chunks=[];
    for await(const chunk of res.body) {
      if ((size+=chunk.length)>3500000) return;
      chunks.push(chunk);
    }
    return {url,html:Buffer.concat(chunks).toString()};
  }
}
export async function lookup(d,read=download) {
  const host=domain(d), token=modelToken(d);
  if (d.source==='edid' && token) return {status:'local'};
  if (!host || !/^[A-Z]{3}[\dA-F]{4}$/.test(d.modelCode)) return {status:'manual'};
  const signal=AbortSignal.timeout(7500);
  const candidate = ['SAM7257','SAM71EE'].includes(d.modelCode) && /Odyssey (?:Neo )?G8/i.test(d.model||'') &&
    d.widthPx===3840 && d.heightPx===2160 && d.widthMm && d.heightMm && compatible(d,697.306,392.234);
  const urls=[];
  if (candidate) urls.push(neo);
  if (host==='asus.com' && /^PA\d/.test(token)) urls.push('https://www.asus.com/us/displays-desktops/monitors/proart/proart-display-'+token.toLowerCase()+'/techspec/');
  if (token) {
    const slug=token.toLowerCase();
    if (host==='benq.com') urls.push('https://www.benq.com/en-us/monitor/'+(/^PD|^SW/.test(token)?'professional':'home')+'/'+slug+'/spec.html');
    if (host==='asus.com' && /^VG\d/.test(token)) urls.push('https://www.asus.com/us/displays-desktops/monitors/tuf-gaming/tuf-gaming-'+slug+'/techspec/');
    if (host==='gigabyte.com') urls.push('https://www.gigabyte.com/Monitor/'+token+'/sp');
    if (host==='viewsonic.com') urls.push('https://www.viewsonic.com/global/products/lcd/'+token);
  }
  async function verify(url) {
    if (!allowed(url,host)) return;
    const page=await read(url,host,signal);
    if (!page || !allowed(page.url,host)) return;
    const area=parseArea(page.html);
    if (!area || !compatible(d,...area)) return;
    const [widthMm,heightMm]=area;
    if (candidate && url===neo && page.url===neo && widthMm===697.306 && heightMm===392.234)
      return {status:'series',url:page.url,widthMm,heightMm};
    const path=new URL(page.url).pathname.toUpperCase();
    if (!token || !new RegExp('(?:^|[^A-Z0-9])'+token+'(?:$|[^A-Z0-9])').test(path)) return;
    const heading=page.html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1]?.toUpperCase();
    if (!heading || !new RegExp('(?:^|[^A-Z0-9])'+token+'(?:$|[^A-Z0-9])').test(heading)) return;
    return {status:'verified',url:page.url,widthMm,heightMm};
  }
  for (const url of urls) {
    const hit=await verify(url).catch(()=>null);
    if (hit) return hit;
  }
  const q='site:'+host+' "'+(token||d.modelCode)+'" monitor active display area mm';
  const results=await read('https://www.bing.com/search?format=rss&q='+encodeURIComponent(q),'bing.com',signal);
  const links=new Set();
  for(const [,link] of (results?.html||'').matchAll(/<link>(https:\/\/[^<]+)<\/link>/gi)) {
    if (allowed(link,host) && link.toUpperCase().includes(token||d.modelCode)) links.add(link.replaceAll('&amp;','&'));
    if (links.size===3) break;
  }
  const hits=(await Promise.all([...links].map(url=>verify(url).catch(()=>null)))).filter(Boolean);
  if (hits.length && hits.every(h=>h.widthMm===hits[0].widthMm && h.heightMm===hits[0].heightMm)) return hits[0];
  return {status:'manual'};
}

const cache=new Map();
export function resolveSpecs(d) {
  const key=JSON.stringify(d);
  if (cache.get(key)?.expires>Date.now()) return cache.get(key).result;
  if (cache.size>=32) cache.delete(cache.keys().next().value);
  const entry={expires:Date.now()+300000};
  entry.result=lookup(d).catch(()=>({status:'manual'})).then(result=>{
    if (result.url) entry.expires=Date.now()+86400000;
    return result;
  });
  cache.set(key,entry);
  return entry.result;
}
