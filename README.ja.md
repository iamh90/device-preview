<p align="center"><img src="docs/logo.svg" alt="" width="68"></p>
<h1 align="center">Device Preview</h1>
<p align="center">レスポンシブなサイトを作るとき、同じページを最大 4 種類の画面サイズで並べて確認できます。一度の操作で、狭い画面での見出しの折り返しやボタンのはみ出しを見つけられます。</p>
<p align="center">
  <a href="https://github.com/iamh90/device-preview/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/iamh90/device-preview"></a>
  <a href="LICENSE"><img alt="PolyForm Shield" src="https://img.shields.io/badge/license-PolyForm_Shield-435574"></a>
  <img alt="Node.js 18+" src="https://img.shields.io/badge/Node.js-18%2B-27834a">
  <a href="https://github.com/iamh90/device-preview/releases"><img alt="Release downloads" src="https://img.shields.io/github/downloads/iamh90/device-preview/total"></a>
</p>
<p align="center"><a href="README.md">English</a> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ko.md">한국어</a> · <strong>日本語</strong></p>
<p align="center"><strong><a href="https://github.com/iamh90/device-preview/archive/refs/heads/main.zip">ソース ZIP をダウンロード</a></strong>　·　<a href="#使い方">使い方</a>　·　<a href="https://github.com/iamh90/device-preview/issues">問題を報告</a></p>

## 主な機能

- **レイアウト**　スマートフォン、折りたたみ端末、タブレットの 30 種類のプリセットから選び、自由に動かして最大 4K のデスクトップ画面と比較できます。
- **操作の同期**　同じローカルページを開くと、入力、クリック、スクロールがほかの画面にも反映されます。すべて同じブラウザーエンジンを使うため、ブラウザーごとの動作は実機で確認してください。
- **実寸表示**　定規でモニターを校正すると、画面と本体を実寸で確認できます。すべての端末をウィンドウに収めるには **Fit all** を使います。

### 2 つの画面で同じフォームを試す

下の例では、両方の画面で同じテストページを開いています。片方に **Morning walk** と入力すると、もう片方にも同じ文字が表示されます。**Save walk** を一度押すと両方のボタンが **Saved** に変わり、保存後のレイアウトを見比べられます。

![一度の入力と保存が両方の画面に反映されます。続いて端末の移動と定規による校正を示します。](docs/demo.webp)

<p align="center"><a href="docs/preview.png">静止画</a> · <a href="https://github.com/iamh90/device-preview/releases">リリース</a></p>

## 使い方

ウェブプレビューは単独でも、Codex や Antigravity のスキルとしても使えます。メインブランチの ZIP を展開し、`device-preview-main` フォルダーでターミナルを開きます。Node.js 18 以上と Popover API 対応ブラウザーが必要です。npm でのパッケージのインストールは不要です。

```sh
node preview/server.mjs
```

1. ターミナルを開いたまま[プレビュー](http://127.0.0.1:5360/)を開きます。右上で英語・中国語・韓国語を選べます。以下では英語の画面を使います。
2. 別のターミナルでサイトの開発サーバーを起動します。手元にサイトがない場合は、下の例をお試しください。
3. 端末一覧を開き、スマートフォンを 1 台選んだ状態で **Tablet** に切り替え、1 台追加します。キャンバスをクリックして一覧を閉じます。上部にサイトの URL を貼り付け、**Open on 2**、**Fit all** の順に押します。1 台の場合は **Open** と表示されます。
4. スマートフォン側をスクロールし、タブレット側も追従することを確認します。終了するときは 2 つのターミナルでそれぞれ Ctrl+C を押します。

**一度だけ送信するフォーム**は、入力前に **Sync** をオフにしてください。切り替えるとページが再読み込みされ、未保存の入力内容が失われることがあります。

<details>
<summary>サイトが手元にない場合は、画面幅で背景色が変わるページを試せます</summary>

別のターミナルで次のコマンドを実行します。ディスク上のファイルを読み込まず、ローカルでテストページを配信します。

```sh
node -e "require('node:http').createServer((req,res)=>{res.setHeader('Content-Type','text/html');res.end('<style>body{height:240vh;font:24px system-ui;background:#edf4ff} @media(min-width:700px){body{background:#dbf7eb}}</style><h1>Device Preview</h1><p>Scroll to compare</p><footer style=margin-top:180vh>Done</footer>')}).listen(5173,'127.0.0.1')"
```

上部に `http://127.0.0.1:5173/` を入力します。ページ幅が 700 ピクセル未満なら背景は水色、700 ピクセル以上なら薄緑色です。片方で一番下までスクロールすると、両方の画面に **Done** が表示されます。

</details>

### Android アプリのプレビュー（任意）

[Android プレビュー](USAGE.md#本机安卓预览)には専用の Android Emulator と ADB が必要です。信頼できる APK のみ使用してください。マルチタスク対応のアプリは最大 4 画面で比較できます。全画面で 1 台のエミュレーターとアプリデータを共有し、セッションを停止すると、そのセッションのデータが消去されます。

### サイズと配置

端末内で入力した URL はその端末だけで開きます。Display で定規を使って校正すると Actual size で実寸を確認できます。In hand では普段手に持ったときの見た目に合わせて倍率を保存できます。端末上部の四方向矢印をドラッグして移動し、側辺と下辺で拡大縮小します。

## 同期とプライバシー

Windows で表示寸法や型番が不明な場合、メーカー公式サイトと Bing に型番または製品コードを送って仕様を検索します。シリアル番号やプロジェクト URL は送信しません。

同じローカルページのスクロール、移動、クリック、通常の入力は既定で同期されます。自分で管理するテストサイトを追加する場合は停止後に次のコマンドで起動します。

```sh
node preview/server.mjs --trust=https://test.example.com
```

プロキシ経由のスクリプトはツールの設定にアクセスでき、クリックが複数回実行される場合があります。テストデータのみを使い、決済や実際のログインは避けてください。ポートは公開しないでください。空白のページは別タブで確認してください。

## よくある質問

- 表示されない場合は別タブで開き、開発サーバーと埋め込みの許可を確認してください。
- 大きさが合わない場合はキャンバスの倍率を戻し、Actual size を選び、定規で再度校正してください。

## 貢献方法

[貢献ガイド](CONTRIBUTING.md)をご覧ください。報告にはブラウザー、表示サイズ、再現手順を添え、個人情報は除いてください。

## ライセンス

社内利用が可能です。競合する製品やサービスには別途許可が必要です。

[PolyForm Shield 1.0.0](LICENSE) · [Issues](https://github.com/iamh90/device-preview/issues) · [Contributing](CONTRIBUTING.md)

Required Notice: Copyright 2026 iamh90
