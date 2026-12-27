<p align="center"><img src="docs/logo.svg" alt="" width="68"></p>
<h1 align="center">Device Preview</h1>
<p align="center">同じページを最大 4 つの画面で比較できます。入力、クリック、スクロールを同期し、モニターを定規で校正すればスマートフォンの実寸でも確認できます。</p>
<p align="center">
  <a href="https://github.com/iamh90/device-preview/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/iamh90/device-preview"></a>
  <a href="LICENSE"><img alt="PolyForm Shield" src="https://img.shields.io/badge/license-PolyForm_Shield-435574"></a>
  <img alt="Node.js 18+" src="https://img.shields.io/badge/Node.js-18%2B-27834a">
  <a href="https://github.com/iamh90/device-preview/releases"><img alt="Release downloads" src="https://img.shields.io/github/downloads/iamh90/device-preview/total"></a>
</p>
<p align="center"><a href="README.md">English</a> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ko.md">한국어</a> · <strong>日本語</strong></p>
<p align="center"><strong><a href="https://github.com/iamh90/device-preview/archive/refs/heads/main.zip">最新版 ZIP</a></strong>　·　<a href="#使い方">使い方</a>　·　<a href="https://github.com/iamh90/device-preview/issues">問題を報告</a></p>

![2 台で入力とクリックを同期し、端末を移動して定規で校正する様子。](docs/demo.webp)

<p align="center"><a href="docs/preview.png">静止画</a> · <a href="https://github.com/iamh90/device-preview/releases">リリース</a></p>

**ウェブプレビュー**は Node.js だけで動作し、Codex や Antigravity のスキルとしても使えます。**[Android プレビュー](USAGE.md#本机安卓预览)** には専用の Android Emulator と ADB が必要です。信頼できる APK を使ってください。マルチタスク対応アプリを最大 4 画面で比較できます。停止するとセッションデータが消去されます。

## 主な機能

- **実寸表示** — スマートフォン、折りたたみ端末、タブレットの 30 種類で画面と本体の大きさを確認。
- **操作の同期** — 同じローカルページで入力、クリック、スクロールの結果を比較。
- **自由な配置** — 端末を並べ、最大 4K のデスクトップ表示と比較。
- **エージェントスキル** — Codex や Antigravity で現在のプロジェクトを開くほか、単独でも実行できます。

## 使い方

ZIP を展開し、`device-preview-main` フォルダーで端末を開きます。Node.js 18 以上と Popover API 対応ブラウザーが必要です。npm によるインストールは不要です。

```sh
node preview/server.mjs
```

1. [プレビュー](http://127.0.0.1:5360/)を開きます。右上で英語・中国語・韓国語を選べます。ここでは英語を使います。別のターミナルで開発サーバーを起動します。
2. 端末一覧を開き、合計 2 台を選びます。上部にローカル URL を貼り付け、**Open on 2**、**Fit all** の順に押します。1 台の場合は **Open** と表示されます。
3. 片方をスクロールし、もう片方が追従することを確認します。終了するにはプレビュー側のターミナルで Ctrl+C を押します。

**一度だけ送信するフォーム**は、入力前に **Sync** をオフにしてください。切り替えるとページが再読み込みされ、未保存の入力内容が失われることがあります。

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
