[English](README.md) · [简体中文](README.zh-CN.md) · [한국어](README.ko.md) · [日本語](README.ja.md)

# Device Preview

Compare up to four devices on one canvas. Choose from 30 phone, foldable and tablet presets or test a desktop viewport. Calibrate once with a ruler to see screens and bodies at physical size.

![Device Preview](docs/preview.png)

## Quick start

[Download ZIP](https://github.com/iamh90/device-preview/releases/latest/download/device-preview.zip), extract it and open a terminal in the device-preview folder. Use Node.js 18+ and a modern browser with Popover support. No npm install required.

```sh
node preview/server.mjs
```

[http://127.0.0.1:5360/](http://127.0.0.1:5360/)

Start your own development server separately. Paste its URL into Device Preview, choose Open all, expand the device list and select a second device. Choose Fit all to compare layouts. The top-right button switches between English and Chinese and remembers your choice.

## Size and placement

On the canvas, scroll vertically, hold Shift to scroll horizontally, or Ctrl (Cmd on Mac) to zoom the board. Ctrl+0 or the canvas percentage resets the view. For direct embeds, use the frame or empty canvas. Alt+wheel on a frame still scales just that device.

- **Actual size** uses your display profile. In Display, enter the visible width and output resolution or check the line against a ruler. The measurement takes priority.
- **In hand** matches how large the phone looks at your normal viewing distance. Adjust zoom and save.
- Use the address or bookmark inside a device for that device alone. The top bar opens a page on all devices. Drag the four-way arrow above a device to move it and the sides or bottom to resize. Fit changes the zoom while preserving the CSS viewport.
- To use as an agent skill, place the complete folder at .agents/skills/device-preview/ in a compatible project, reload skills and ask the agent to open your project with Device Preview.

## Sync and privacy

On Windows with one active display, the tool reads EDID timing dimensions first. Missing dimensions or an incomplete model can trigger requests to supported manufacturers and a Bing query using the model or product code. No serial numbers, raw EDID or project URLs are sent for lookup. Series matches do not override local dimensions. Use manual profiles or ruler calibration for ambiguous displays.

Matching local pages sync scrolling, navigation, clicks and ordinary input by default. Switch sync off before testing actions with side effects. External sites open directly if embedding is allowed. To sync a test origin you control, stop the tool with Ctrl+C and restart it with

```sh
node preview/server.mjs --trust=https://test.example.com
```

The proxy runs scripts on the preview origin, including third-party scripts. They may access local preview settings. Use test data only. Never use production credentials or payments. Recognized sensitive inputs and form submissions are excluded, but custom actions may repeat. Keep the port private. Restart without --trust and reload to remove extra trust. If a page is blank, open it in a new tab to check availability and embedding restrictions.

Run `node --test geometry.test.mjs` to verify preset geometry.

## License

Source available for internal use and non-competing development under the license below. Competing products and services require separate permission. Contact us via Issues without sharing private information.

[PolyForm Shield 1.0.0](LICENSE) · [Issues](https://github.com/iamh90/device-preview/issues) · [Contributing](CONTRIBUTING.md)

Required Notice: Copyright 2026 iamh90
