<p align="center"><img src="docs/logo.svg" alt="" width="68"></p>
<h1 align="center">Device Preview</h1>
<p align="center">Device Preview는 로컬에서 반응형 웹을 테스트하는 도구입니다. 최대 네 기기를 비교하고 모니터를 자로 보정해 휴대폰의 실제 크기로 웹페이지를 볼 수 있습니다. Codex와 Antigravity 스킬로도 사용할 수 있습니다.</p>
<p align="center">
  <a href="https://github.com/iamh90/device-preview/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/iamh90/device-preview"></a>
  <a href="LICENSE"><img alt="PolyForm Shield" src="https://img.shields.io/badge/license-PolyForm_Shield-435574"></a>
  <img alt="Node.js 18+" src="https://img.shields.io/badge/Node.js-18%2B-27834a">
  <a href="https://github.com/iamh90/device-preview/releases"><img alt="Release downloads" src="https://img.shields.io/github/downloads/iamh90/device-preview/total"></a>
</p>
<p align="center"><a href="README.md">English</a> · <a href="README.zh-CN.md">简体中文</a> · <strong>한국어</strong> · <a href="README.ja.md">日本語</a></p>
<p align="center"><strong><a href="https://github.com/iamh90/device-preview/archive/refs/heads/main.zip">최신 ZIP 다운로드</a></strong>　·　<a href="#시작하기">시작하기</a>　·　<a href="https://github.com/iamh90/device-preview/issues">문제 신고</a></p>

![두 기기에서 입력과 클릭이 동기화된 뒤 기기를 옮기고 자로 보정하는 모습입니다.](docs/demo.webp)

<p align="center"><a href="docs/preview.png">정지 화면</a> · <a href="https://github.com/iamh90/device-preview/releases">릴리스</a></p>

Android 미리보기에는 전용 Google Android Emulator와 ADB가 필요합니다. 멀티태스킹을 지원하는 신뢰할 수 있는 APK를 최대 4개 화면에서 비교합니다. 중지하면 세션 데이터가 삭제됩니다. 웹 미리보기에는 Node.js만 필요합니다. [Android SDK / AVD](USAGE.md)

## 주요 기능

- **실제 크기** — 스마트폰, 폴더블, 태블릿 프리셋 30종에서 화면과 본체 크기를 확인하세요.
- **동기화** — 같은 로컬 페이지에서 입력, 클릭, 스크롤을 비교하세요.
- **자유 배치** — 기기를 옮기고 최대 4K 데스크톱 뷰포트와 비교하세요.
- **에이전트 스킬** — Codex 또는 Antigravity에서 현재 프로젝트를 열거나 독립 실행하세요.

## 시작하기

ZIP 압축을 풀고 `device-preview-main` 폴더에서 터미널을 여세요. Node.js 18 이상과 Popover API를 지원하는 브라우저가 필요합니다. npm 설치 과정은 없습니다.

```sh
node preview/server.mjs
```

[http://127.0.0.1:5360/](http://127.0.0.1:5360/)

개발 서버를 별도로 실행하고 상단에 주소를 붙여 넣은 뒤 Open all을 누르세요. 기기 안에서 입력한 주소는 해당 기기에서만 열립니다. Expand에서 기기를 추가하고 Fit all로 비교하세요. 오른쪽 위에서 영어, 중국어, 한국어를 전환할 수 있습니다. Display에서 자로 보정하면 Actual size로 실물 크기를 볼 수 있습니다. In hand는 평소 손에 든 기기와 비슷하게 보이도록 배율을 저장합니다. 기기 위의 네 방향 화살표를 드래그해 이동하고 옆이나 아래쪽으로 크기를 조절합니다.

## 동기화와 개인정보 보호

Windows에서 화면 크기 또는 모델이 불확실하면 제조사 공식 사이트와 Bing에 모델명 또는 제품 코드를 보내 사양을 검색합니다. 일련번호나 프로젝트 URL은 전송하지 않습니다.

같은 로컬 페이지의 스크롤, 이동, 클릭 및 일반 입력이 기본으로 동기화됩니다. 직접 관리하는 테스트 사이트를 추가하려면 종료 후 다음과 같이 실행하세요.

```sh
node preview/server.mjs --trust=https://test.example.com
```

프록시에서 사이트 스크립트가 도구 설정에 접근할 수 있고 클릭이 반복 실행될 수 있습니다. 테스트 데이터만 사용하세요. 결제와 실제 로그인을 피하세요. 포트를 공개하지 마세요. 빈 화면은 새 탭에서 확인하세요.

## 자주 묻는 질문

- 빈 화면이 나오면 새 탭에서 개발 서버와 임베드 허용 여부를 확인하세요.
- 크기가 다르면 캔버스 배율을 초기화하고 Actual size를 선택한 뒤 자로 다시 보정하세요.

## 기여 방법

[기여 안내](CONTRIBUTING.md)를 확인하세요. 문제를 신고할 때는 브라우저, 화면 크기, 재현 순서를 포함하고 개인 정보는 삭제하세요.

## 라이선스

내부 사용은 허용됩니다. 경쟁 제품과 서비스는 별도 허가가 필요합니다.

[PolyForm Shield 1.0.0](LICENSE) · [Issues](https://github.com/iamh90/device-preview/issues) · [Contributing](CONTRIBUTING.md)

Required Notice: Copyright 2026 iamh90
