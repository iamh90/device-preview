<p align="center"><img src="docs/logo.svg" alt="" width="68"></p>
<h1 align="center">Device Preview</h1>
<p align="center">Check a responsive site at up to four screen sizes side by side. Interact once to spot a heading that wraps on a phone or a button that slips out of view.</p>
<p align="center">
  <a href="https://github.com/iamh90/device-preview/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/iamh90/device-preview"></a>
  <a href="LICENSE"><img alt="PolyForm Shield" src="https://img.shields.io/badge/license-PolyForm_Shield-435574"></a>
  <img alt="Node.js 18+" src="https://img.shields.io/badge/Node.js-18%2B-27834a">
  <a href="https://github.com/iamh90/device-preview/releases"><img alt="Release downloads" src="https://img.shields.io/github/downloads/iamh90/device-preview/total"></a>
</p>
<p align="center"><strong>English</strong> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ko.md">한국어</a> · <a href="README.ja.md">日本語</a></p>
<p align="center"><strong><a href="https://github.com/iamh90/device-preview/archive/refs/heads/main.zip">Download source ZIP</a></strong>　·　<a href="#quick-start">Quick start</a>　·　<a href="https://github.com/iamh90/device-preview/issues">Report an issue</a></p>

## What you can test

- **Layout** — Arrange any of 30 phone, foldable and tablet presets alongside a desktop viewport up to 4K.
- **Interaction** — Type, click or scroll in one view and watch the same local page respond in the others. All views share one browser engine. Check browser compatibility on the target devices.
- **Physical size** — Calibrate your monitor with a ruler to see the screen and body at actual size. Use **Fit all** to fit the devices in the window instead.

### Try a form at two screen sizes

In the demo, both views show the same test page. Type **Morning walk** in one and the text appears in both. Click **Save walk** once. Both buttons now read **Saved**, so you can compare the layouts after the change.

![Typing and saving once updates both views. The demo also shows how to move a device and calibrate the monitor.](docs/demo.webp)

<p align="center"><a href="docs/preview.png">Static preview</a> · <a href="https://github.com/iamh90/device-preview/releases">Releases</a></p>

## Quick start

Run the web preview on its own or as a skill in Codex or Antigravity. Extract the main branch ZIP and open a terminal in `device-preview-main`. You need Node.js 18+ and a browser with Popover API support. No npm install required.

```sh
node preview/server.mjs
```

1. Keep the terminal running and open [Device Preview](http://127.0.0.1:5360/). Choose English, Chinese or Korean at the top right. The browser remembers your choice.
2. Start your site in a second terminal. If you don’t have one ready, try the sample below.
3. Expand the device list. Keep one phone selected, switch to **Tablet** and add one tablet. Click the canvas to close the list. Paste the site URL into the top bar and choose **Open on 2**, then **Fit all**. With one device, the button reads **Open**.
4. Scroll on the phone and check that the tablet follows. Press Ctrl+C in each terminal to stop the two servers.

**Before filling out a form**, turn off **Sync** if a submission should run only once. Toggling Sync reloads the previews and can clear unsaved input.

<details>
<summary>No site handy? Try a page that changes color with its width</summary>

Run this command in a second terminal. It serves a local test page without reading files from disk.

```sh
node -e "require('node:http').createServer((req,res)=>{res.setHeader('Content-Type','text/html');res.end('<style>body{height:240vh;font:24px system-ui;background:#edf4ff} @media(min-width:700px){body{background:#dbf7eb}}</style><h1>Device Preview</h1><p>Scroll to compare</p><footer style=margin-top:180vh>Done</footer>')}).listen(5173,'127.0.0.1')"
```

Paste `http://127.0.0.1:5173/` into the top bar. The background is pale blue below 700 pixels wide and pale green at 700 pixels or more. Scroll to the bottom in one view. Both should show **Done**.

</details>

### Optional Android preview

[Android preview](USAGE.md#本机安卓预览) requires a dedicated Android Emulator and ADB. Use only trusted APKs. Apps that support multiple tasks can run on up to four displays, all sharing one emulator and its app data. Stopping the session clears the session data.

## Size and placement

On the canvas, scroll vertically, hold Shift to scroll horizontally, or Ctrl (Cmd on Mac) to zoom the board. Ctrl+0 or the canvas percentage resets the view. For direct embeds, use the frame or empty canvas. Alt+wheel on a frame still scales just that device.

- **Actual size** uses your display profile. In Display, enter the visible width and output resolution or check the line against a ruler. The measurement takes priority.
- **In hand** matches how large the phone looks at your normal viewing distance. Adjust zoom and save.
- Use the address or bookmark inside a device for that device alone. The top bar opens a page on all devices. Drag the four-way arrow above a device to move it and the sides or bottom to resize. Fit changes the zoom while preserving the CSS viewport.
- To use as an agent skill, rename the extracted folder to device-preview and place it at .agents/skills/device-preview/ in a compatible project, reload skills and ask the agent to open your project with Device Preview.

## Sync and privacy

On Windows with one active display, the tool reads EDID timing dimensions first. Missing dimensions or an incomplete model can trigger requests to supported manufacturers and a Bing query using the model or product code. No serial numbers, raw EDID or project URLs are sent for lookup. Series matches do not override local dimensions. Use manual profiles or ruler calibration for ambiguous displays.

Matching local pages sync scrolling, navigation, clicks and ordinary input by default. Switch sync off before testing actions with side effects. External sites open directly if embedding is allowed. To sync a test origin you control, stop the tool with Ctrl+C and restart it with

```sh
node preview/server.mjs --trust=https://test.example.com
```

The proxy runs scripts on the preview origin, including third-party scripts. They may access local preview settings. Use test data only. Never use production credentials or payments. Recognized sensitive inputs and form submissions are excluded, but custom actions may repeat. Keep the port private. Restart without --trust and reload to remove extra trust.

Run `node --test geometry.test.mjs display.test.mjs` to verify preset geometry and display detection.

## Common questions

**How do I preview a website at actual phone size on a monitor?** Open Display, measure the reference line with a ruler and enter the measured length in millimeters. Select Actual size. Fit all scales the canvas to the window, so it may show a smaller device.

**How do I test responsive layouts on multiple devices at once?** Compare a phone, foldable or tablet alongside a desktop viewport. The top address bar targets all selected devices. An address inside a device changes just that view. Matching local pages sync by default and share the same browser engine. Verify browser-specific behavior on real hardware.

## Troubleshooting

- Why is a preview blank? Open the page in a new tab. Check the development server and embedding permissions.
- Why does the size look wrong? Reset canvas zoom, select Actual size and check the ruler again after changing displays or browser zoom.

## Contributing

Read the [contribution guide](CONTRIBUTING.md) before submitting changes. Include the browser, viewport and steps to reproduce. Remove private data from screenshots.

## License

Source available for internal use and non-competing development under the license below. Competing products and services require separate permission. Contact us via Issues without sharing private information.

[PolyForm Shield 1.0.0](LICENSE) · [Issues](https://github.com/iamh90/device-preview/issues) · [Contributing](CONTRIBUTING.md)

Required Notice: Copyright 2026 iamh90
