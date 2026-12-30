# 이번역 어디야? 공식 웹사이트

iPhone 앱 [「이번역 어디야?」](https://apps.apple.com/kr/app/id6844563358)의 공식 웹사이트입니다.
정적 파일만 만들어 GitHub Pages로 배포합니다. 서버 함수와 DB는 쓰지 않습니다.

- 앱 소개: `https://jaejeongum.github.io`
- 고객지원: `https://jaejeongum.github.io/support/`
- 개인정보처리방침: `https://jaejeongum.github.io/privacy/`
- AdMob 인증: `https://jaejeongum.github.io/app-ads.txt`

사람이 직접 해야 하는 일은 [`handoff/README.md`](handoff/README.md)에 모았습니다.

## 쓰는 법

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # dist/
npm run check    # 배포 전 검수 (빌드 뒤에 실행)
npm run shots    # 모바일·데스크톱 / 밝게·어둡게 스크린샷 → assets/shots/
npm run lh       # Lighthouse 모바일 점수
npm run assets   # 스토어 스크린샷·아이콘을 다시 받고 조각·공유 이미지를 다시 만듦
```

`main` 에 푸시하면 GitHub Actions가 **빌드 → 검수 → 배포** 합니다. 검수에 실패하면 배포되지 않습니다.

## 어디를 고치면 되나

| 고치고 싶은 것 | 파일 |
| --- | --- |
| 도메인, AdMob ID, 연락처, 광고 전환 스위치 | `src/site.config.ts` |
| 첫 페이지의 글과 구간 배치 | `src/pages/index.astro` |
| 노선 띠의 역 이름과 순서 | `src/content/stations.ts` |
| 자주 묻는 질문 | `src/content/faq.ts` |
| 개인정보처리방침 | `src/content/privacy-current.md`, `src/content/privacy-ads.md` |
| 색·글꼴·간격 등 디자인 토큰 | `src/styles/global.css` 맨 위 |
| 열차 캐릭터 | `src/components/Train.astro` |

## 폴더

```
assets/raw/            App Store 원본 이미지 (배포하지 않음, git 에도 넣지 않음)
public/                app-ads.txt, 공유 이미지, 파비콘, 글꼴 subset, App Store 배지
scripts/               이미지 받기·자르기, 글꼴 subset, app-ads.txt, 검수, 스크린샷, Lighthouse
src/site.config.ts     사이트 전체가 읽는 단 하나의 설정
src/content/           글(방침·FAQ·역 목록)
src/assets/ui/         잘라 낸 앱 화면 조각 19장
src/components/        LineRail, Train, Station, Screen, ScreenPair, StoreCta, FaqList, ChosungDemo
src/layouts/ pages/ styles/
docs/design-notes.md   디자인 트렌드 조사 메모
handoff/               사람이 직접 할 일과 적용 대기 중인 파일
```

## 알아 둘 점

- **화면 이미지는 전부 실제 앱 화면입니다.** 스토어 스크린샷에서 잘라 썼고, 없는 화면은 지어내지 않고 글로만 설명합니다.
- **열차 캐릭터**는 앱 아이콘을 픽셀 단위로 재서 SVG로 다시 그린 것입니다. 차체 색은 CSS 변수 `--train-body` 로 노선 색을 따라갑니다.
- **Apple 규칙**: 기기 삽화(아이폰·워치 테두리 그림)를 쓰지 않고 앱 화면 조각만 둥근 카드로 보여 줍니다. App Store 배지는 Apple 공식 한국어 검정 배지를 받아 그대로 쓰고, 한 화면 구성에 하나만 둡니다.
- **광고 전환**: `ADS_LIVE` 가 `false` 인 동안은 기존 개인정보처리방침을 글자 그대로 보여 줍니다. 광고 버전을 공개하는 날 `true` 로 바꾸면 광고 반영본으로 바뀝니다. 자세한 절차는 `handoff/README.md` 3번.
- 방문자 분석·광고·추적 스크립트와 쿠키를 넣지 않습니다. 쿠키 동의창도 필요 없습니다.

## 데이터와 상표

실시간 열차 정보: 서울 열린데이터광장 등 공공데이터 · 서울교통공사(공공누리 제1유형) · © OpenStreetMap contributors

Apple, Apple 로고, iPhone, Apple Watch는 미국 및 다른 국가에 등록된 Apple Inc.의 상표입니다. App Store는 Apple Inc.의 서비스 마크입니다.

© 2026 JaeJeongUm
