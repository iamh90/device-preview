import {presets} from './devices.mjs';

// Reuse physical templates only. They do not change the Android image or build identity.
export const screens = new Map(presets.map(([id, name, dpWidth, dpHeight]) => {
  // Large tablets keep their logical layout without requiring a 2.7K encoder.
  const scale = dpHeight > 1000 && dpHeight % 2 === 0 && dpWidth % 2 === 0 ? 1 : 2;
  return [id, {id, name, dpWidth, dpHeight, width:dpWidth*scale, height:dpHeight*scale, dpi:160*scale}];
}));
export const performanceModes = new Map([
  ['light', {cores:2, memoryMB:2048}],
  ['balanced', {cores:4, memoryMB:4096}],
]);

export function androidProfile(screen='galaxy-s25-ultra', mode='light', options={}) {
  const base=screens.get(screen)??(['custom','custom-fold','custom-tablet'].includes(screen)?{id:screen}:null);
  if (!base || !performanceModes.has(mode)) throw Error('profile');
  if (!options || typeof options!=='object' || Array.isArray(options)) throw Error('profile');
  const {width,height,dpi,cores,memoryMB,gpu='auto'}={...base,...performanceModes.get(mode),...options};
  if (![width,height].every(n=>Number.isInteger(n) && n>=320 && n<=3200 && n%2===0)
    || width*height>4500000 || Math.max(width,height)>3.5*Math.min(width,height)
    || !Number.isInteger(dpi) || dpi<120 || dpi>640 || Math.min(width,height)*160/dpi<240
    || ![2,4,6,8].includes(cores) || ![2048,3072,4096,6144,8192].includes(memoryMB)
    || !['auto','host','software','swiftshader','swangle','lavapipe'].includes(gpu)) throw Error('profile');
  return {...base,width,height,dpi,cores,memoryMB,gpu,mode,
    dpWidth:Math.round(width*160/dpi),dpHeight:Math.round(height*160/dpi)};
}

// Rotate the virtual display itself. Keep the preset immutable for the other slots.
export function peerProfiles(primary, {peers = [], rotatedPeers = [], customPeers}) {
  if (!Array.isArray(peers) || peers.length > 3 || new Set([primary, ...peers]).size !== peers.length + 1 ||
      !Array.isArray(rotatedPeers) || rotatedPeers.length > peers.length ||
      new Set(rotatedPeers).size !== rotatedPeers.length || rotatedPeers.some(key => !peers.includes(key))) {
    throw Error('profile');
  }
  return peers.map(key => {
    if (typeof key !== 'string') throw Error('profile');
    const custom = key.startsWith('custom') ? customPeers?.[key] : undefined;
    const p = androidProfile(key, 'light', custom);
    return rotatedPeers.includes(key)
      ? {...p, width:p.height, height:p.width, dpWidth:p.dpHeight, dpHeight:p.dpWidth}
      : p;
  });
}

export function googleArguments({cores,memoryMB,gpu}) {
  return ['-avd','device-preview','-port','5580','-no-window','-no-audio',
    '-no-snapshot','-feature','-QuickbootFileBacked','-read-only','-no-boot-anim','-gpu',gpu,'-cores',String(cores),'-memory',String(memoryMB)];
}

export function touchPixels([x,y,u,v],{width,height}) {
  return [x,y,u,v].map((n,i)=>Math.round(n*((i%2 ? height : width)-1)));
}

export function isPreviewAvd(name,virtual) {
  // The Windows adb console can terminate each line with CR CR LF.
  return name.split(/[\r\n]/,1)[0].trim()==='device-preview' && virtual.trim()==='1';
}
