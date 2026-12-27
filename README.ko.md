<p align="center"><img src="docs/logo.svg" alt="" width="68"></p>
<h1 align="center">Device Preview</h1>
<p align="center">반응형 웹사이트를 만들 때 같은 페이지를 최대 네 가지 화면 크기로 나란히 비교하세요. 한 번만 조작해도 작은 화면에서 제목이 줄바꿈되거나 버튼이 화면 밖으로 밀리는지 확인할 수 있습니다.</p>
<p align="center">
  <a href="https://github.com/iamh90/device-preview/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/iamh90/device-preview"></a>
  <a href="LICENSE"><img alt="PolyForm Shield" src="https://img.shields.io/badge/license-PolyForm_Shield-435574"></a>
  <img alt="Node.js 18+" src="https://img.shields.io/badge/Node.js-18%2B-27834a">
  <a href="https://github.com/iamh90/device-preview/releases"><img alt="Release downloads" src="https://img.shields.io/github/downloads/iamh90/device-preview/total"></a>
</p>
<p align="center"><a href="README.md">English</a> · <a href="README.zh-CN.md">简体中文</a> · <strong>한국어</strong> · <a href="README.ja.md">日本語</a></p>
<p align="center"><strong><a href="https://github.com/iamh90/device-preview/archive/refs/heads/main.zip">소스 ZIP 다운로드</a></strong>　·　<a href="#시작하기">시작하기</a>　·　<a href="https://github.com/iamh90/device-preview/issues">문제 신고</a></p>

## 주요 기능

- **화면 배치**　스마트폰, 폴더블, 태블릿 프리셋 30종에서 원하는 기기를 골라 옮기고 최대 4K 데스크톱 화면과 나란히 놓을 수 있습니다.
- **동작 동기화**　같은 로컬 페이지를 연 화면끼리 입력, 클릭, 스크롤이 동기화됩니다. 브라우저 엔진은 모두 같으므로 브라우저별 호환성은 실제 기기에서 확인하세요.
- **실제 크기**　자로 모니터를 보정하면 기기 화면과 본체를 실제 크기로 볼 수 있습니다. 모든 기기를 한 창에 넣으려면 **모두 맞춤**을 선택하세요.

### 두 화면에서 같은 입력 양식 비교하기

아래 예시에서는 두 화면에 같은 테스트 페이지를 열었습니다. 한쪽에 **Morning walk**를 입력하면 다른 쪽에도 같은 문구가 나타납니다. **Save walk**를 한 번 누르면 양쪽 버튼이 모두 **Saved**로 바뀌어 저장 후의 화면을 비교할 수 있습니다.

![한 번의 입력과 저장으로 두 화면이 함께 바뀝니다. 이어서 기기를 옮기고 자로 모니터를 보정합니다.](docs/demo.webp)

<p align="center"><a href="docs/preview.png">정지 화면</a> · <a href="https://github.com/iamh90/device-preview/releases">릴리스</a></p>

## 시작하기

웹 미리보기는 단독으로 실행하거나 Codex와 Antigravity에서 스킬로 사용할 수 있습니다. 기본 브랜치의 ZIP 파일을 풀고 `device-preview-main` 폴더에서 터미널을 여세요. Node.js 18 이상과 Popover API를 지원하는 브라우저가 필요합니다. npm으로 패키지를 설치할 필요가 없습니다.

```sh
node preview/server.mjs
```

1. 터미널을 열어 둔 채 [미리보기](http://127.0.0.1:5360/)를 여세요. 오른쪽 위에서 한국어, 영어, 중국어를 선택할 수 있습니다.
2. 다른 터미널에서 웹사이트의 개발 서버를 실행하세요. 준비된 사이트가 없다면 아래 예시를 사용하세요.
3. 기기 목록을 펼치고 휴대폰 한 대를 선택한 상태에서 **태블릿** 탭으로 이동해 한 대를 추가하세요. 캔버스를 눌러 목록을 닫으세요. 상단에 사이트 주소를 붙여 넣고 **2대에서 열기**를 누른 뒤 **모두 맞춤**을 선택하세요. 한 대만 선택하면 **열기**로 표시됩니다.
4. 휴대폰 화면을 스크롤하면 태블릿 화면도 따라옵니다. 종료하려면 두 터미널에서 각각 Ctrl+C를 누르세요.

**한 번만 제출해야 하는 양식**은 입력 전에 **동작 동기화**를 끄세요. 동기화 설정을 바꾸면 페이지가 새로고침되어 저장하지 않은 내용이 사라질 수 있습니다.

<details>
<summary>사이트가 없다면 화면 너비에 따라 배경색이 바뀌는 예시로 시작하세요</summary>

다른 터미널에서 아래 명령을 실행하세요. 디스크의 파일을 읽지 않고 로컬 테스트 페이지를 엽니다.

```sh
node -e "require('node:http').createServer((req,res)=>{res.setHeader('Content-Type','text/html');res.end('<style>body{height:240vh;font:24px system-ui;background:#edf4ff} @media(min-width:700px){body{background:#dbf7eb}}</style><h1>Device Preview</h1><p>Scroll to compare</p><footer style=margin-top:180vh>Done</footer>')}).listen(5173,'127.0.0.1')"
```

상단에 `http://127.0.0.1:5173/` 주소를 입력하세요. 페이지 너비가 700픽셀 미만이면 배경이 연한 파란색, 700픽셀 이상이면 연한 초록색입니다. 한쪽에서 맨 아래까지 스크롤하면 두 화면 모두 **Done**이 보입니다.

</details>

### 안드로이드 앱 미리보기 옵션

[안드로이드 미리보기](USAGE.md#本机安卓预览)에는 전용 Android Emulator와 ADB가 필요합니다. 신뢰할 수 있는 APK만 사용하세요. 멀티태스킹을 지원하는 앱은 최대 네 화면에서 비교할 수 있습니다. 모든 화면은 하나의 에뮬레이터와 앱 데이터를 공유하며 세션을 종료하면 해당 세션의 데이터가 삭제됩니다.

### 화면 크기와 배치

기기 안에서 입력한 주소는 해당 기기에서만 열립니다. 디스플레이 설정에서 자로 보정하면 실제 크기로 볼 수 있습니다. 손에 든 크기는 평소 손에 든 기기와 비슷하게 보이도록 배율을 저장합니다. 기기 위의 네 방향 화살표를 드래그해 이동하고 옆이나 아래쪽으로 크기를 조절합니다.

## 동기화와 개인정보 보호

Windows에서 화면 크기 또는 모델이 불확실하면 제조사 공식 사이트와 Bing에 모델명 또는 제품 코드를 보내 사양을 검색합니다. 일련번호나 프로젝트 URL은 전송하지 않습니다.

같은 로컬 페이지의 스크롤, 이동, 클릭 및 일반 입력이 기본으로 동기화됩니다. 직접 관리하는 테스트 사이트를 추가하려면 종료 후 다음과 같이 실행하세요.

```sh
node preview/server.mjs --trust=https://test.example.com
```

프록시에서 사이트 스크립트가 도구 설정에 접근할 수 있고 클릭이 반복 실행될 수 있습니다. 테스트 데이터만 사용하세요. 결제와 실제 로그인을 피하세요. 포트를 공개하지 마세요. 빈 화면은 새 탭에서 확인하세요.

## 자주 묻는 질문

- 빈 화면이 나오면 새 탭에서 개발 서버와 임베드 허용 여부를 확인하세요.
- 크기가 다르면 캔버스 배율을 초기화하고 실제 크기를 선택한 뒤 자로 다시 보정하세요.

## 기여 방법

[기여 안내](CONTRIBUTING.md)를 확인하세요. 문제를 신고할 때는 브라우저, 화면 크기, 재현 순서를 포함하고 개인 정보는 삭제하세요.

## 라이선스

내부 사용은 허용됩니다. 경쟁 제품과 서비스는 별도 허가가 필요합니다.

[PolyForm Shield 1.0.0](LICENSE) · [Issues](https://github.com/iamh90/device-preview/issues) · [Contributing](CONTRIBUTING.md)

Required Notice: Copyright 2026 iamh90
