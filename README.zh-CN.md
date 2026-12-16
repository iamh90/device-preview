[English](README.md) · [简体中文](README.zh-CN.md) · [한국어](README.ko.md) · [日本語](README.ja.md)

# 多端尺寸预览 · Device Preview

在同一张画布对比手机、折叠屏、平板和桌面网页。用实体尺校准一次，即可按同一比例查看各设备的亮屏和机身。支持 30 个移动预设和最多 4 台设备。可独立运行，也可以作为智能助手技能使用。

![Device Preview](docs/preview.png)

[下载 ZIP](https://github.com/iamh90/device-preview/releases/latest/download/device-preview.zip) · 解压后进入 device-preview 文件夹。右上角 EN 可切换英语，选择保存在当前浏览器。

## 先跑起来

准备 Node.js 18 或更新版本（建议使用仍在维护的 LTS 版本）和支持 Popover API 的新版浏览器。无需 npm install。

```sh
git clone https://github.com/iamh90/device-preview.git
cd device-preview
node preview/server.mjs
```

1. 浏览器打开 [本机预览器](http://127.0.0.1:5360/)。保留启动它的终端。
2. 在另一个终端按你项目自己的说明启动开发服务器。把它输出的地址（例如 http://localhost:5173/ ）粘贴到工具顶部，点「打开」。
3. 展开设备，选择两个机型，点画布收起列表。点击「全部适应」同时查看两台设备。
4. 在第一台设备上滚动，检查第二台是否联动。点「同步开」可关闭联动。
5. 停止工具时在启动终端按 Ctrl+C。项目服务单独停止。

没有现成网页时，另开一个终端执行下方命令，再把 http://127.0.0.1:5173/ 填入预览器。这个例子不会读取磁盘文件。

```sh
node -e "require('node:http').createServer((req,res)=>{res.setHeader('Content-Type','text/html');res.end('<style>body{height:240vh;font:24px system-ui;background:#edf4ff} @media(min-width:700px){body{background:#dbf7eb}}</style><h1>Device Preview</h1><p>Scroll to compare</p><footer style=margin-top:180vh>Done</footer>')}).listen(5173,'127.0.0.1')"
```

## 作为技能使用

将仓库完整放入客户端的技能根目录，目录名为 `device-preview`，保证入口是 `device-preview/SKILL.md`。用 GitHub 下载 ZIP 后请先解压，避免多嵌套一层。使用项目级目录时可放在 `.agents/skills/device-preview/`。重新加载技能后，向助手说「用多端尺寸预览打开当前项目」。只需一份工具，多个项目可共用同一服务。

## 看真实大小还是看完整布局

- **实物尺寸**：打开「显示器设置」，核对当前显示器和有效显示区域。无法自动识别时填写可视宽度、输出分辨率或对角线。曲面屏优先使用厂商可视宽度。展开「用尺核对」，将尺贴近屏面，输入线段实测毫米数。校准值优先于规格估算。
- **适应窗口**：只缩放显示效果。多机「全部适应」保留相对位置，设备重叠时先用「整理排列」。桌面视口按 CSS 像素排版，不代表桌面显示器的物理尺寸。
- **握持观感**：点击「握持观感」自动估算手持大小，空间不足时自动缩小，可手动微调并保存，和实体尺校准分开使用。
- **单台调整**：拖上边框移动，拖左右侧或底边等比缩放。悬停上边框可换项目、刷新、旋转、恢复大小或移除。顶部地址和收藏切换所有设备。更多操作见 [使用说明](USAGE.md)。

## 联动自己的线上测试站

默认只代理本机的 localhost、127.0.0.1 和 [::1]。其他网址可在允许嵌入时直接预览，默认不联动。需要同步时，先关闭已启动的预览服务，再从技能目录运行下列命令，将示例地址换成你控制的测试站。

```sh
node preview/server.mjs --trust=https://test.example.com
```

参数只接受完整来源（协议、主机和可选端口），不能包含网页路径、用户名、参数或通配符。多个站点分别添加 --trust 参数。请优先使用 HTTPS。信任范围是该来源的所有页面和脚本。代理会在预览器来源运行目标页脚本，包括第三方依赖，可能访问本机的预览设置与同源页面。仅为自己控制的开发站点开启。重启时不带参数即可撤销额外信任，随后刷新浏览器。

## 使用边界与常见问题

- 只在本机使用，只预览自己控制、信任的开发页面。同步会通过本机代理加载网页并注入事件桥，页面可和预览器共享来源与浏览器存储。不要公开转发端口，不要在预览中输入真实凭据、执行付款或使用生产数据。
- 同页默认同步滚动、跳转、点击与普通输入。表单提交、密码及可识别的敏感字段会被过滤，自定义按钮仍可能执行多次业务操作。对有副作用的页面请关闭同步。
- 收藏、显示器配置和主题保存在当前浏览器，当前画布在同一标签刷新时恢复。不要收藏带令牌的网址。Windows 自动检测通过本机 PowerShell 读取显示器数据，其他平台可手动设置。「查厂商规格」会在外部网站打开对应型号的页面或搜索。
- 页面空白时先点「独立打开」，确认项目服务已运行。网页可能禁止嵌入，也可能依赖登录、跨域策略或特殊路由。代理模式不能完整复现 Cookie、WebSocket、热更新、浏览器内核或真机硬件。必要时关闭同步并用真实设备复核。
- 端口 5360 被占用时先确认是否已有工具运行。换显示器或改变浏览器缩放后重新核对标尺。机身与亮屏按规格近似换算，圆角、边框与系统状态栏为模拟效果。

## 开发与验证

`preview/server.mjs` 提供本机 HTTP 服务，`preview/devices.mjs` 保存机型数据，`preview/scale.mjs` 处理尺寸换算。执行 `node --test geometry.test.mjs` 检查预设的横竖屏换算。反馈问题时请注明操作系统、浏览器、视口和复现步骤，截图时遮盖私人网址与数据。


## 使用许可与商业合作

Required Notice: Copyright 2026 iamh90

项目按 [PolyForm Shield 1.0.0](LICENSE) 公开源码。欢迎个人和企业在许可范围内使用和修改，包括内部调试、开发与本工具不构成竞争的商业产品。请在分发时遵守许可和通知要求。

基于本软件提供竞争产品或服务（含免费竞品）不在默认授权范围内。需要额外授权，可在 [GitHub Issues](https://github.com/iamh90/device-preview/issues) 发起商业合作咨询。费用、分成和具体权利以另行达成的书面协议为准。请勿在公开讨论中透露合同、客户或联系方式等私密信息。完整条款以 [官方许可原文](https://polyformproject.org/licenses/shield/1.0.0) 为准。

欢迎提出反馈和改进建议。参与前请阅读 [贡献说明](CONTRIBUTING.md)。

