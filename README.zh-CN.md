<p align="center"><img src="docs/logo.svg" alt="" width="68"></p>
<h1 align="center">多端尺寸预览</h1>
<p align="center">在电脑上并排对比最多四个屏幕尺寸。滚动、输入或点击一次，就能看到同一网页在各屏幕上的变化。用尺校准后，还能按手机实物大小预览。</p>
<p align="center">
  <a href="https://github.com/iamh90/device-preview/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/iamh90/device-preview"></a>
  <a href="LICENSE"><img alt="PolyForm Shield" src="https://img.shields.io/badge/license-PolyForm_Shield-435574"></a>
  <img alt="Node.js 18+" src="https://img.shields.io/badge/Node.js-18%2B-27834a">
  <a href="https://github.com/iamh90/device-preview/releases"><img alt="Release downloads" src="https://img.shields.io/github/downloads/iamh90/device-preview/total"></a>
</p>
<p align="center"><a href="README.md">English</a> · <strong>简体中文</strong> · <a href="README.ko.md">한국어</a> · <a href="README.ja.md">日本語</a></p>
<p align="center"><strong><a href="https://github.com/iamh90/device-preview/archive/refs/heads/main.zip">下载最新版 ZIP</a></strong>　·　<a href="#快速开始">快速开始</a>　·　<a href="https://github.com/iamh90/device-preview/issues">反馈问题</a></p>

![两台设备同步输入与点击，随后移动一台设备并演示用尺校准。](docs/demo.webp)

<p align="center"><a href="docs/preview.png">查看静态图</a> · <a href="https://github.com/iamh90/device-preview/releases">正式版本</a></p>

**网页预览**只需 Node.js，可独立运行，也能作为 Codex 或 Antigravity 技能使用。**[安卓预览](USAGE.md#本机安卓预览)** 另需专用的安卓模拟器和 ADB 调试工具。请使用可信安装包，支持多任务的应用最多可在四块屏幕上对比。停止后清除会话数据。

## 可以用它做什么

- **实物尺寸** — 对照 30 个手机、折叠屏和平板预设，分别查看亮屏和机身大小。
- **同步操作** — 在一台设备上输入、点击或滚动，对比其他设备上同一本机页面的响应。
- **自由画布** — 独立摆放每台设备，也能并排检查最高 4K 的桌面视口。
- **智能助手技能** — 在 Codex 或 Antigravity 中打开当前项目，也可以独立运行。

## 快速开始

解压主分支 ZIP，在 `device-preview-main` 文件夹内打开终端。使用 Node.js 18 或更新版本，以及支持 Popover API 的新版浏览器。无需安装 npm 依赖。

```sh
node preview/server.mjs
```

1. 浏览器打开 [本机预览器](http://127.0.0.1:5360/)。保留启动它的终端。
2. 在另一个终端启动你的网页项目。展开预览器的设备列表，选到共两台设备，点击画布收起列表。
3. 把项目地址（如 `http://localhost:5173/` ）粘贴到顶部，点「在 2 台打开」，再点「全部适应」。只选一台时，按钮显示「打开」。
4. 在第一台设备上滚动，检查第二台是否跟随。
5. 停止工具时在启动终端按 Ctrl+C。项目服务单独停止。

**表单只需提交一次时，请在填写前关闭「同步操作」。** 切换开关会重新加载预览页，未保存的输入可能丢失。

没有现成网页时，另开一个终端执行下方命令，再把 http://127.0.0.1:5173/ 填入预览器。这个例子不会读取磁盘文件。

```sh
node -e "require('node:http').createServer((req,res)=>{res.setHeader('Content-Type','text/html');res.end('<style>body{height:240vh;font:24px system-ui;background:#edf4ff} @media(min-width:700px){body{background:#dbf7eb}}</style><h1>Device Preview</h1><p>Scroll to compare</p><footer style=margin-top:180vh>Done</footer>')}).listen(5173,'127.0.0.1')"
```

## 作为技能使用

将解压后的文件夹改名为 `device-preview` ，放入客户端的技能根目录，确认入口是 `device-preview/SKILL.md` 。使用项目级目录时可放在 `.agents/skills/device-preview/`。重新加载技能后，向助手说「用多端尺寸预览打开当前项目」。只需一份工具，多个项目可共用同一服务。

## 怎么在电脑上按手机实际大小预览网页？

- **画布快捷键**：画布空白处滚轮上下移动，Shift + 滚轮左右移动，Ctrl + 滚轮缩放整张画布（Mac 用 ⌘），Ctrl + 0 或点击画布右上角的倍率还原。可缩放至 25%–400%，不改变网页排版或单台设备的倍率。实物尺寸、握持观感和适应窗口会还原画布倍率。设备内的普通滚轮仍滚动网页，联动代理加载的页面也支持画布组合键。直连页面请在外框或空白处使用。

- **实物尺寸**：打开「显示器设置」，核对当前显示器和有效显示区域。无法自动识别时填写可视宽度、输出分辨率或对角线。曲面屏优先使用厂商可视宽度。在「用尺核对」处将尺贴近屏面，输入线段实测毫米数。校准值优先于规格估算。
- **适应窗口**：只缩放显示效果。多机「全部适应」保留相对位置，设备重叠时先用底栏的「排列全部」。桌面视口按 CSS 像素排版，不代表桌面显示器的物理尺寸。
- **握持观感**：点击「握持观感」自动估算手持大小，空间不足时自动缩小，可手动微调并保存，和实体尺校准分开使用。
- **单台调整**：按住设备上方的四向箭头移动，拖左右侧或底边等比缩放。鼠标移入设备后可换项目、刷新、旋转、恢复大小或移除。设备内的网址和收藏只控制这一台。顶部地址和收藏切换所有设备。更多操作见 [使用说明](USAGE.md)。

## 如何让多台设备同步测试同一个网页？

顶部地址栏控制所有已选设备，设备内的地址栏只控制这一台。用顶部地址栏打开同一本机网页，保持同步开启，在一台设备上输入或滚动即可对比其他设备的响应。各设备共用当前浏览器内核，涉及 Safari 等特定浏览器的兼容性仍需实机验证。

### 联动自己的线上测试站

默认只代理本机的 localhost、127.0.0.1 和 [::1]。其他网址可在允许嵌入时直接预览，默认不联动。需要同步时，先关闭已启动的预览服务，再从技能目录运行下列命令，将示例地址换成你控制的测试站。

```sh
node preview/server.mjs --trust=https://test.example.com
```

参数只接受完整来源（协议、主机和可选端口），不能包含网页路径、用户名、参数或通配符。多个站点分别添加 --trust 参数。请优先使用 HTTPS。信任范围是该来源的所有页面和脚本。代理会在预览器来源运行目标页脚本，包括第三方依赖，可能访问本机的预览设置与同源页面。仅为自己控制的开发站点开启。重启时不带参数即可撤销额外信任，随后刷新浏览器。

## 使用边界与常见问题

- 只在本机使用，只预览自己控制、信任的开发页面。同步会通过本机代理加载网页并注入事件桥，页面可和预览器共享来源与浏览器存储。不要公开转发端口，不要在预览中输入真实凭据、执行付款或使用生产数据。
- 同页默认同步滚动、跳转、点击与普通输入。表单提交、密码及可识别的敏感字段会被过滤，自定义按钮仍可能执行多次业务操作。对有副作用的页面请关闭同步。
- 收藏、显示器配置和主题保存在当前浏览器，当前画布在同一标签刷新时恢复。不要收藏带令牌的网址。Windows 单屏先读取 EDID 详细时序的毫米尺寸。缺少可信尺寸或完整型号时，工具会尝试访问支持的厂商官网，必要时向 Bing 发送型号或硬件型号代码检索官网。不会发送序列号、原始 EDID 或项目网址。仅匹配系列时保留本机读数。查询失败可手动搜索、填写规格或用尺校准。多屏无法确认时请手动选择配置。
- 页面空白时先点「独立打开」，确认项目服务已运行。网页可能禁止嵌入，也可能依赖登录、跨域策略或特殊路由。代理模式不能完整复现 Cookie、WebSocket、热更新、浏览器内核或真机硬件。必要时关闭同步并用真实设备复核。
- 端口 5360 被占用时先确认是否已有工具运行。换显示器或改变浏览器缩放后重新核对标尺。机身与亮屏按规格近似换算，圆角、边框与系统状态栏为模拟效果。

## 参与贡献与验证

提交改动前请阅读 [贡献说明](CONTRIBUTING.md)。

`preview/server.mjs` 提供本机 HTTP 服务，`preview/devices.mjs` 保存机型数据，`preview/scale.mjs` 处理尺寸换算。执行 `node --test geometry.test.mjs` 检查预设的横竖屏换算。反馈问题时请注明操作系统、浏览器、视口和复现步骤，截图时遮盖私人网址与数据。


## 使用许可与商业合作

Required Notice: Copyright 2026 iamh90

项目按 [PolyForm Shield 1.0.0](LICENSE) 公开源码。欢迎个人和企业在许可范围内使用和修改，包括内部调试、开发与本工具不构成竞争的商业产品。请在分发时遵守许可和通知要求。

基于本软件提供竞争产品或服务（含免费竞品）不在默认授权范围内。需要额外授权，可在 [GitHub Issues](https://github.com/iamh90/device-preview/issues) 发起商业合作咨询。费用、分成和具体权利以另行达成的书面协议为准。请勿在公开讨论中透露合同、客户或联系方式等私密信息。完整条款以 [官方许可原文](https://polyformproject.org/licenses/shield/1.0.0) 为准。
