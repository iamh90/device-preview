import assert from 'node:assert/strict';
import test from 'node:test';
import {presets, previewGeometry, rotateDevice} from './preview/devices.mjs';
import {calibrate, pixelsPerMillimetre, zoomLimits} from './preview/scale.mjs';

test('校准、显示缩放与 30 款设备横竖屏换算', () => {
  assert.equal(new Set(presets.map(row => row[0])).size, 30);
  for (const dpr of [1, 1.5, 2]) {
    const spec = {widthPx: 2560, heightPx: 1440, widthMm: 600, calibration: calibrate(180, 50, dpr)};
    const density = pixelsPerMillimetre(spec, dpr);
    assert.equal(density, 3.6);
    for (const [id, label, w, h] of presets) {
      const g = previewGeometry(id, '手机', w, h);
      assert.ok(g.screenWidthMm > 0, label);
      const mm = g.screenWidthMm / w;
      const device = {layout:[w,h], geometry:g, screenMm:[w*mm,g.screenHeight*mm], bodyMm:[g.bodyWidth*mm,g.bodyHeight*mm]};
      for (const d of [device,rotateDevice(device)]) {
        const z = zoomLimits(d.geometry,d.layout[0],density,{width:320,height:480});
        const actual = [d.layout[0], d.geometry.screenHeight, d.geometry.bodyWidth, d.geometry.bodyHeight];
        [...d.screenMm,...d.bodyMm].forEach((v,i)=>assert.ok(Math.abs(v-actual[i]*z.actual/density)<1e-6,label));
        assert.ok(z.fit <= z.actual);
      }
    }
  }
});

