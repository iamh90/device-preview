const valid = value => Number.isFinite(value) && value > 0;

export function monitorWidth(spec) {
  if (!valid(spec?.widthPx) || !valid(spec?.heightPx)) return null;
  if (valid(spec.widthMm)) return spec.widthMm;
  if (!valid(spec.diagonalIn)) return null;
  return spec.diagonalIn * 25.4 * spec.widthPx / Math.hypot(spec.widthPx, spec.heightPx);
}

export function pixelsPerMillimetre(spec, dpr) {
  if (!valid(dpr)) return null;
  if (valid(spec?.calibration)) return spec.calibration / dpr;
  const width = monitorWidth(spec);
  return width ? spec.widthPx / width / dpr : null;
}

export function calibrate(measuredPx, measuredMm, dpr) {
  return [measuredPx, measuredMm, dpr].every(valid) ? measuredPx * dpr / measuredMm : null;
}

export function canvasSize(device, density, viewport, actual) {
  const sizeKnown = valid(device.screenMm?.[0]) && valid(device.screenMm?.[1]);
  const screen = sizeKnown ? device.screenMm : device.layout;
  const body = device.bodyMm ?? screen;
  const base = sizeKnown && valid(density) ? density : device.layout[0] / screen[0];
  const scale = actual && sizeKnown && valid(density)
    ? base
    : Math.max(.001, Math.min(base, viewport.width / body[0], viewport.height / body[1]));
  return { screen: screen.map(value => value * scale), body: body.map(value => value * scale) };
}

export function zoomLimits(geometry, width, cssPixelsPerMm, stage) {
  const actual = valid(geometry?.screenWidthMm) && valid(cssPixelsPerMm) && valid(width)
    ? geometry.screenWidthMm * cssPixelsPerMm / width
    : null;
  const base = actual ?? 1;
  const stageWidth = Math.max(1, stage?.width ?? 1);
  const stageHeight = Math.max(1, stage?.height ?? 1);
  const fit = Math.max(.001, Math.min(base, stageWidth / geometry.bodyWidth, stageHeight / geometry.bodyHeight));
  const fitPercent = Math.max(1, Math.min(250, Math.round(fit / base * 100)));
  return { actual, base, fit, fitPercent, min: 1, max: 250 };
}

export function framePosition(stage, width, height, position) {
  const limitX = Math.max(0, stage.width - width);
  const limitY = Math.max(0, stage.height - Math.min(height, 44));
  return {
    x: Math.max(0, Math.min(limitX, position?.x ?? limitX / 2)),
    y: Math.max(0, Math.min(limitY, position?.y ?? 0)),
  };
}

export function resizeScale(startScale, shellWidth, shellHeight, axis, dx, dy) {
  const x = axis.includes('left') ? -shellWidth : axis.includes('right') ? shellWidth : 0;
  const y = axis.includes('top') ? -shellHeight : axis.includes('bottom') ? shellHeight : 0;
  const denominator = x * x + y * y;
  return denominator > 0 ? startScale + (x * dx + y * dy) / denominator : startScale;
}

export function resizeAnchor(start, axis, deltaWidth, deltaHeight) {
  return {
    x: start.x - deltaWidth * (axis.includes('left') ? 1 : axis.includes('right') ? 0 : .5),
    y: start.y - deltaHeight * (axis.includes('top') ? 1 : axis.includes('bottom') ? 0 : .5),
  };
}

export function framePositionByKey(key, distance, current) {
  if (key === 'ArrowLeft') return { x: current.x - distance, y: current.y };
  if (key === 'ArrowRight') return { x: current.x + distance, y: current.y };
  if (key === 'ArrowUp') return { x: current.x, y: current.y - distance };
  if (key === 'ArrowDown') return { x: current.x, y: current.y + distance };
  if (key === 'Home') return null;
}

export function projectUrl(value, self) {
  const address = value.trim();
  if (!address || /\s/.test(address)) return null;
  let candidate = address;
  if (!/^https?:\/\//i.test(address)) {
    if (/^(?:localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})(?=[:/]|$)/i.test(address)) {
      candidate = 'http://' + address;
    } else if (!/^[a-z][a-z0-9+.-]*:(?!\d+(?:[/?#]|$))/i.test(address) && /^[^/?#]+\.[^/?#]+/.test(address)) {
      candidate = 'https://' + address;
    }
  }
  try {
    const url = new URL(candidate);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return null;
    if (url.origin === self || (url.port === '5360' && ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname))) return null;
    return url.href;
  } catch { return null; }
}
