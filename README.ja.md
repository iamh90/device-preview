[English](README.md) · [简体中文](README.zh-CN.md) · [한국어](README.ko.md) · [日本語](README.ja.md)

# Device Preview

スマートフォン、折りたたみ端末、タブレットの30種類のプリセットとデスクトップ表示に対応。最大4台を同じ画面で比較できます。

![Device Preview](docs/preview.png)

## 使い方

[ZIP をダウンロード](https://github.com/iamh90/device-preview/releases/latest/download/device-preview.zip)して展開し、device-preview フォルダーで実行します。Node.js 18 以上と最新のブラウザーが必要です。

```sh
node preview/server.mjs
```

[http://127.0.0.1:5360/](http://127.0.0.1:5360/)

開発サーバーを別途起動し、上部に URL を貼り付けて「Open all」を押します。端末内で入力した URL はその端末だけで開きます。Expand で端末を選び、Fit all で比較します。右上で英語と中国語を切り替えられます。Display で定規を使って校正すると Actual size で実寸を確認できます。In hand では普段手に持ったときの見た目に合わせて倍率を保存できます。端末上部の四方向矢印をドラッグして移動し、側辺と下辺で拡大縮小します。

Windows で表示寸法や型番が不明な場合、メーカー公式サイトと Bing に型番または製品コードを送って仕様を検索します。シリアル番号やプロジェクト URL は送信しません。

同じローカルページのスクロール、移動、クリック、通常の入力は既定で同期されます。自分で管理するテストサイトを追加する場合は停止後に次のコマンドで起動します。

```sh
node preview/server.mjs --trust=https://test.example.com
```

プロキシ経由のスクリプトはツールの設定にアクセスでき、クリックが複数回実行される場合があります。テストデータのみを使い、決済や実際のログインは避けてください。ポートは公開しないでください。空白のページは別タブで確認してください。

## ライセンス

社内利用が可能です。競合する製品やサービスには別途許可が必要です。

[PolyForm Shield 1.0.0](LICENSE) · [Issues](https://github.com/iamh90/device-preview/issues) · [Contributing](CONTRIBUTING.md)

Required Notice: Copyright 2026 iamh90
