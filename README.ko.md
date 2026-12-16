[English](README.md) · [简体中文](README.zh-CN.md) · [한국어](README.ko.md) · [日本語](README.ja.md)

# Device Preview

한 화면에서 최대 4대의 기기를 비교하세요. 휴대폰, 폴더블, 태블릿 프리셋 30개와 데스크톱 뷰포트를 지원합니다.

![Device Preview](docs/preview.png)

## 시작하기

[ZIP 다운로드](https://github.com/iamh90/device-preview/releases/latest/download/device-preview.zip) 후 압축을 풀고 device-preview 폴더에서 실행하세요. Node.js 18 이상과 최신 브라우저가 필요합니다.

```sh
node preview/server.mjs
```

[http://127.0.0.1:5360/](http://127.0.0.1:5360/)

개발 서버를 별도로 실행하고 상단에 주소를 붙여 넣은 뒤 Open all을 누르세요. 기기 안에서 입력한 주소는 해당 기기에서만 열립니다. Expand에서 기기를 추가하고 Fit all로 비교하세요. 오른쪽 위에서 영어와 중국어를 전환할 수 있습니다. Display에서 자로 보정하면 Actual size로 실물 크기를 볼 수 있습니다. In hand는 평소 손에 든 기기와 비슷하게 보이도록 배율을 저장합니다. 기기 위의 네 방향 화살표를 드래그해 이동하고 옆이나 아래쪽으로 크기를 조절합니다.

Windows에서 화면 크기 또는 모델이 불확실하면 제조사 공식 사이트와 Bing에 모델명 또는 제품 코드를 보내 사양을 검색합니다. 일련번호나 프로젝트 URL은 전송하지 않습니다.

같은 로컬 페이지의 스크롤, 이동, 클릭 및 일반 입력이 기본으로 동기화됩니다. 직접 관리하는 테스트 사이트를 추가하려면 종료 후 다음과 같이 실행하세요.

```sh
node preview/server.mjs --trust=https://test.example.com
```

프록시에서 사이트 스크립트가 도구 설정에 접근할 수 있고 클릭이 반복 실행될 수 있습니다. 테스트 데이터만 사용하세요. 결제와 실제 로그인을 피하세요. 포트를 공개하지 마세요. 빈 화면은 새 탭에서 확인하세요.

## 라이선스

내부 사용은 허용됩니다. 경쟁 제품과 서비스는 별도 허가가 필요합니다.

[PolyForm Shield 1.0.0](LICENSE) · [Issues](https://github.com/iamh90/device-preview/issues) · [Contributing](CONTRIBUTING.md)

Required Notice: Copyright 2026 iamh90
