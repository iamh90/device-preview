<p align="center"><img src="docs/logo.svg" alt="" width="68"></p>
<h1 align="center">Device Preview</h1>
<p align="center">Compare a local site on up to four screens. Type, click or scroll once and watch each layout respond. Calibrate with a ruler to check a phone at actual size.</p>
<p align="center">
  <a href="https://github.com/iamh90/device-preview/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/iamh90/device-preview"></a>
  <a href="LICENSE"><img alt="PolyForm Shield" src="https://img.shields.io/badge/license-PolyForm_Shield-435574"></a>
  <img alt="Node.js 18+" src="https://img.shields.io/badge/Node.js-18%2B-27834a">
  <a href="https://github.com/iamh90/device-preview/releases"><img alt="Release downloads" src="https://img.shields.io/github/downloads/iamh90/device-preview/total"></a>
</p>
<p align="center"><strong>English</strong> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ko.md">한국어</a> · <a href="README.ja.md">日本語</a></p>
<p align="center"><strong><a href="https://github.com/iamh90/device-preview/archive/refs/heads/main.zip">Download latest ZIP</a></strong>　·　<a href="#quick-start">Quick start</a>　·　<a href="https://github.com/iamh90/device-preview/issues">Report an issue</a></p>

![Two previews sync a note and a click, then one moves before ruler calibration.](docs/demo.webp)

<p align="center"><a href="docs/preview.png">Static preview</a> · <a href="https://github.com/iamh90/device-preview/releases">Releases</a></p>

**Web preview** runs with Node.js alone, either as a standalone tool or as a skill for Codex and Antigravity. **[Android preview](USAGE.md#本机安卓预览)** requires a dedicated Android Emulator and ADB. Use a trusted APK. Apps that support multiple tasks can run on up to four displays. Stopping clears the session.

## What you can test

- **Physical size** — Check screen and body dimensions across 30 phone, foldable and tablet presets.
- **Synchronized actions** — Type, click or scroll once and compare matching local pages.
- **Free placement** — Move devices independently and compare them with a desktop viewport up to 4K.
- **Agent skill** — Open the current project from Codex or Antigravity, or run the tool on its own.

## Quick start

Extract the main branch ZIP and open a terminal in `device-preview-main`. Use Node.js 18+ and a modern browser with Popover support. No npm install required.

```sh
node preview/server.mjs
```

1. Open [Device Preview](http://127.0.0.1:5360/) and keep the terminal running. Start your site in a second terminal.
2. Expand the device list and select two devices in total. Paste the local site URL into the top bar and choose **Open on 2**, then **Fit all**. With one device the button reads **Open**.
3. Scroll in one preview and watch the other follow. Press Ctrl+C in the preview terminal to stop the tool.

**Before filling out a form**, turn off **Sync** if a submission should run only once. Toggling Sync reloads the previews and can clear unsaved input.

Use the language switcher at the top right for English, Chinese or Korean. The browser remembers your choice.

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
