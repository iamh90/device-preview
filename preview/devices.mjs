// Pixel width and height, pixels per inch, then body width and height in millimetres.
// Dimensions follow the orientation of each preview, before rounding the display corners.
const physicalDevices = new Map([
  // Apple Support: 111877/111873, 111876/111875/111872/111871, 111874/111870.
  ['iphone-12-mini', [1080, 2340, 476, 64.2, 131.5]],
  ['iphone-12-pro', [1170, 2532, 460, 71.5, 146.7]],
  ['iphone-12-max', [1284, 2778, 458, 78.1, 160.8]],
  // Apple Support: 111846, 111828, 121029, 125089, 125091, 148588.
  ['iphone-14-max', [1290, 2796, 460, 77.6, 160.7]],
  ['iphone-15-max', [1290, 2796, 460, 76.7, 159.9]],
  ['iphone-16', [1179, 2556, 460, 71.6, 147.6]],
  ['iphone-17', [1206, 2622, 460, 71.5, 149.6]],
  ['pro-max', [1320, 2868, 460, 78, 163.4]],
  ['iphone-duo-out', [1398, 2034, 460, 84.1, 117.8]],
  ['iphone-duo-in', [1878, 2670, 430, 117.8, 164.6]],
  // Apple Support: 111886/121456, SP884, 126471, 119892, 119891.
  ['ipad-mini', [1488, 2266, 326, 134.8, 195.4]],
  ['ipad-10', [1640, 2360, 264, 179.5, 248.6]],
  ['ipad-air', [1640, 2360, 264, 178.5, 247.6]],
  ['ipad-pro-11', [1668, 2420, 264, 177.5, 249.7]],
  ['ipad-pro-13', [2064, 2752, 264, 215.5, 281.6]],
  // https://support.google.com/pixelphone/answer/7158570
  ['pixel-9', [1080, 2424, 422, 72, 152.8]],
  ['pixel-9-pro', [1280, 2856, 495, 72, 152.8]],
  // https://consumer.huawei.com/cn/phones/pura80-pro/specs/
  ['pura-80-pro', [1276, 2848, 460, 76.1, 163]],
  // https://consumer.huawei.com/cn/phones/pocket-2-youxiangban/specs/
  ['pocket-2', [1136, 2690, 420, 75.5, 170]],
  // https://consumer.huawei.com/en/phones/mate-x6/specs/
  ['mate-x6-in', [2240, 2440, 417, 144.04, 156.6]],
  ['mate-x6-out', [1080, 2440, 413, 73.78, 156.6]],
]);

// Pixel width and height, rectangular display diagonal in inches, then body width and height in millimetres.
const diagonalDevices = new Map([
  // https://www.samsung.com/sec/smartphones/galaxy-s25-ultra/specs/
  ['galaxy-s25-ultra', [1440, 3120, 174.2 / 25.4, 77.6, 162.8]],
  // https://consumer.huawei.com/cn/phones/{mate80,mate70-pro,nova14-ultra,pura-x,pura-x-max}/specs/
  ['mate-80', [1280, 2832, 6.75, 76, 161.85]],
  ['mate-70-pro', [1316, 2832, 6.9, 79.5, 164.6]],
  // https://consumer.huawei.com/mx/phones/nova13/specs/
  ['nova-13', [1084, 2412, 6.7, 75.3, 161.4]],
  ['nova-14-ultra', [1272, 2860, 6.81, 75.6, 163.4]],
  ['pura-x-in', [1320, 2120, 6.3, 91.7, 143.2]],
  ['pura-x-out', [980, 980, 3.5, 74.3, 91.7]],
  ['pura-max-in', [2584, 1828, 7.7, 166.5, 120]],
  ['pura-max-out', [1264, 1848, 5.4, 85, 120]],
]);

/**
 * Hardware industrial design profile per preset:
 * - os: 'ios' | 'ipados' | 'harmony' | 'android' | 'desktop'
 * - cutout: 'notch' | 'island' | 'punch' | 'pill' | 'triple' | 'none'
 * - frame: 'iphone-notch' | 'iphone-island' | 'galaxy-ultra' | 'pixel' | 'huawei-slab' | 'fold-out' | 'fold-in' | 'fold-flip' | 'fold-square' | 'ipad' | 'desktop' | 'custom'
 * - statusHeight: top status bar height in device CSS px
 * - homeBar: boolean (bottom gesture indicator)
 */
export function deviceHardware(id, type) {
  if (type === '桌面' || type === '桌面视口') {
    return { os: 'desktop', cutout: 'none', frame: 'desktop', statusHeight: 34, homeBar: false };
  }
  if (id.startsWith('ipad-')) {
    return { os: 'ipados', cutout: 'none', frame: 'ipad', statusHeight: 24, homeBar: true };
  }
  if (/^iphone-12-/.test(id)) {
    return { os: 'ios', cutout: 'notch', frame: 'iphone-notch', statusHeight: 44, homeBar: true };
  }
  if (/^(iphone-14-|iphone-15-|iphone-16$|iphone-17$|pro-max$)/.test(id)) {
    return { os: 'ios', cutout: 'island', frame: 'iphone-island', statusHeight: 52, homeBar: true };
  }
  if (id === 'iphone-duo-out') {
    return { os: 'ios', cutout: 'island', frame: 'fold-out', statusHeight: 48, homeBar: true };
  }
  if (id === 'iphone-duo-in') {
    return { os: 'ios', cutout: 'punch', frame: 'fold-in', statusHeight: 34, homeBar: true };
  }
  if (id === 'galaxy-s25-ultra') {
    return { os: 'android', cutout: 'punch', frame: 'galaxy-ultra', statusHeight: 36, homeBar: true };
  }
  if (id.startsWith('pixel-')) {
    return { os: 'android', cutout: 'punch', frame: 'pixel', statusHeight: 38, homeBar: true };
  }
  if (id === 'mate-80' || id === 'mate-70-pro') {
    return { os: 'harmony', cutout: 'triple', frame: 'huawei-slab', statusHeight: 38, homeBar: true };
  }
  if (id === 'nova-14-ultra') {
    return { os: 'harmony', cutout: 'pill', frame: 'huawei-slab', statusHeight: 38, homeBar: true };
  }
  if (id === 'pura-80-pro' || id === 'nova-13') {
    return { os: 'harmony', cutout: 'punch', frame: 'huawei-slab', statusHeight: 36, homeBar: true };
  }
  if (id === 'pocket-2') {
    return { os: 'harmony', cutout: 'punch', frame: 'fold-flip', statusHeight: 36, homeBar: true };
  }
  if (id === 'pura-x-out') {
    return { os: 'harmony', cutout: 'none', frame: 'fold-square', statusHeight: 28, homeBar: true };
  }
  if (id === 'pura-x-in' || id === 'pura-max-in' || id === 'mate-x6-in') {
    return { os: 'harmony', cutout: 'punch', frame: 'fold-in', statusHeight: 34, homeBar: true };
  }
  if (id === 'pura-max-out' || id === 'mate-x6-out') {
    return { os: 'harmony', cutout: 'punch', frame: 'fold-out', statusHeight: 36, homeBar: true };
  }
  return { os: 'android', cutout: 'none', frame: 'custom', statusHeight: 34, homeBar: true };
}

/** @param {string} id @param {string} type @param {number} width @param {number} height */
export function previewGeometry(id, type, width, height) {
  const kind = { 手机: 'phone', 折叠屏: 'fold', 折叠屏手机: 'fold', 平板: 'tablet', 桌面: 'desktop', 桌面视口: 'desktop' }[type] ?? 'custom';
  const inset = { phone: 11, fold: 15, tablet: 18, desktop: 10, custom: 10 }[kind];
  const spec = physicalDevices.get(id);
  const diagonal = diagonalDevices.get(id);
  const [nativeWidth, nativeHeight, ppi, bodyWidthMm, bodyHeightMm] = spec ??
    (diagonal ? [diagonal[0], diagonal[1], Math.hypot(diagonal[0], diagonal[1]) / diagonal[2], diagonal[3], diagonal[4]] : []);
  const matchesViewport = Math.abs(nativeWidth / nativeHeight / (width / height) - 1) <= 0.01;
  const screenWidthMm = matchesViewport ? nativeWidth / ppi * 25.4 : null;
  const cssPxPerDeviceMm = screenWidthMm ? width / screenWidthMm : 0;
  // Preserve the emulated layout size while drawing the display at its native aspect ratio.
  const screenHeight = screenWidthMm ? width * nativeHeight / nativeWidth : height;
  const bodyWidth = screenWidthMm ? bodyWidthMm * cssPxPerDeviceMm : width + 2 * inset;
  const bodyHeight = screenWidthMm ? bodyHeightMm * cssPxPerDeviceMm : height + 2 * inset;
  return { kind, screenWidthMm, screenHeight, bodyWidth, bodyHeight };
}

export function rotateDevice(device) {
  if (!device || device.desktop || !device.layout || !device.geometry) return device;
  const [width, height] = device.layout;
  const { kind, screenWidthMm, screenHeight, bodyWidth, bodyHeight } = device.geometry;
  const screenMm = device.screenMm ? [device.screenMm[1], device.screenMm[0]] : null;
  const bodyMm = device.bodyMm ? [device.bodyMm[1], device.bodyMm[0]] : null;
  const ratio = screenWidthMm && screenHeight > 0 ? height / screenHeight : 1;
  return {
    ...device,
    layout: [height, width],
    screenMm,
    bodyMm,
    geometry: {
      kind,
      screenWidthMm: screenMm ? screenMm[0] : null,
      screenHeight: screenWidthMm ? width * ratio : width,
      bodyWidth: bodyHeight * ratio,
      bodyHeight: bodyWidth * ratio,
    },
  };
}

export const presets = [
  ["iphone-12-mini", "iPhone 12/13 mini", 375, 812, 3],
  ["iphone-12-pro", "iPhone 12/13 (Pro)", 390, 844, 3],
  ["iphone-12-max", "iPhone 12/13 Pro Max", 428, 926, 3],
  ["iphone-14-max", "iPhone 14 Pro Max", 430, 932, 3],
  ["iphone-15-max", "iPhone 15 Pro Max", 430, 932, 3],
  ["iphone-16", "iPhone 16", 393, 852, 3],
  ["iphone-17", "iPhone 17", 402, 874, 3],
  ["pro-max", "iPhone 17 Pro Max", 440, 956, 3],
  ["pixel-9", "Pixel 9", 412, 923, 2.625],
  ["pixel-9-pro", "Pixel 9 Pro", 410, 914, 3.125],
  ["galaxy-s25-ultra", "Galaxy S25 Ultra", 384, 832, 3.75],
  ["ipad-mini", "iPad mini 6/7", 744, 1133, 2],
  ["ipad-10", "iPad (第 10 代)", 820, 1180, 2],
  ["ipad-air", "iPad Air 11 (M4)", 820, 1180, 2],
  ["ipad-pro-11", "iPad Pro 11 (M4)", 834, 1210, 2],
  ["ipad-pro-13", "iPad Pro 13 (M4)", 1032, 1376, 2],
  ["iphone-duo-out", "iPhone Duo 外", 466, 678, 3],
  ["iphone-duo-in", "iPhone Duo 内", 669, 951, 3],
  ["mate-80", "HUAWEI Mate 80", 366, 809, 3.5],
  ["mate-70-pro", "HUAWEI Mate 70 Pro", 376, 809, 3.5],
  ["pura-80-pro", "HUAWEI Pura 80 Pro", 365, 814, 3.5],
  ["nova-13", "HUAWEI nova 13", 361, 804, 3],
  ["nova-14-ultra", "HUAWEI nova 14 Ultra", 363, 817, 3.5],
  ["pocket-2", "HUAWEI Pocket 2", 364, 861, 3.125],
  ["pura-x-in", "HUAWEI Pura X 内", 440, 707, 3],
  ["pura-x-out", "HUAWEI Pura X 外", 327, 327, 3],
  ["pura-max-in", "HUAWEI Pura X Max 内", 940, 665, 2.75],
  ["pura-max-out", "HUAWEI Pura X Max 外", 460, 672, 2.75],
  ["mate-x6-in", "HUAWEI Mate X6 内", 717, 781, 3.125],
  ["mate-x6-out", "HUAWEI Mate X6 外", 346, 781, 3.125],
];
