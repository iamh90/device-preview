<p align="center"><img src="docs/logo.svg" alt="" width="68"></p>
<h1 align="center">Device Preview</h1>
<p align="center">Device Preview はローカルでレスポンシブデザインをテストできるツールです。最大 4 台を比較でき、定規でモニターを校正するとスマホの実寸で表示できます。Codex や Antigravity のスキルとしても使えます。</p>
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

Android プレビューには専用の Google Android Emulator と ADB を使用します。マルチタスク対応の信頼できる APK を最大4画面で比較できます。停止するとセッションデータが消去されます。ウェブプレビューには Node.js のみ必要です。 [Android SDK / AVD](USAGE.md)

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

[http://127.0.0.1:5360/](http://127.0.0.1:5360/)

開発サーバーを別途起動し、上部に URL を貼り付けて「Open all」を押します。端末内で入力した URL はその端末だけで開きます。Expand で端末を選び、Fit all で比較します。右上で英語・中国語・韓国語を切り替えられます。Display で定規を使って校正すると Actual size で実寸を確認できます。In hand では普段手に持ったときの見た目に合わせて倍率を保存できます。端末上部の四方向矢印をドラッグして移動し、側辺と下辺で拡大縮小します。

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
