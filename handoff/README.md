# 사람이 직접 할 일

에이전트가 할 수 없는 것만 모았습니다. 위에서부터 순서대로 하면 됩니다.

---

## 0. 지금 상태 요약

| 항목 | 값 |
| --- | --- |
| 사이트 주소 | `https://jaejeongum.github.io` |
| `app-ads.txt` | `https://jaejeongum.github.io/app-ads.txt` — `google.com, pub-9116453720353306, DIRECT, f08c47fec0942fa0` |
| 개인정보처리방침 | `https://jaejeongum.github.io/privacy/` (기존 주소도 그대로 살아 있음) |
| 고객지원 | `https://jaejeongum.github.io/support/` |
| `ADS_LIVE` | `false` — 아직 **광고 없는 버전**의 방침을 보여 주는 중 |

설정값은 전부 `src/site.config.ts` 한 파일에 있습니다.

---

## 1. 마케팅 URL 등록 — 지금 해도 되고, 다음 버전과 함께 해도 됩니다

App Store Connect → 해당 앱 → **App 정보** 또는 버전 페이지의 **마케팅 URL**에

```
https://jaejeongum.github.io
```

을 넣습니다. 이 칸은 **새 버전을 올릴 때** 고칠 수 있으므로, AdMob을 넣은 버전을 제출할 때 함께 넣어도 됩니다.

지원 URL은 바꿔도 되고 그대로 둬도 됩니다. 기존 `https://jaejeongum.github.io/nextstation-support/` 는 계속 열립니다. 새 주소로 바꾸려면 `https://jaejeongum.github.io/support/` 를 넣으세요.

---

## 2. AdMob 인증 확인 — 배포 다음 날

1. 로그인하지 않은 브라우저(시크릿 창)에서 `https://jaejeongum.github.io/app-ads.txt` 를 엽니다.
   - 글자만 한 줄 보이고, 다른 주소로 넘어가지 않아야 합니다.
2. AdMob 콘솔 → **앱** → 해당 앱 → **app-ads.txt** 상태를 봅니다.
   - **AdMob이 파일을 읽는 데 24시간 이상 걸릴 수 있습니다.** 하루 뒤에 다시 보세요.
3. 상태가 "인증됨"으로 바뀌지 않으면 App Store Connect의 마케팅 URL이 `https://jaejeongum.github.io` 로 들어가 **스토어에 반영되었는지** 먼저 확인하세요. AdMob은 스토어에 적힌 개발자 웹사이트 주소를 기준으로 파일을 찾습니다.

---

## 3. 광고가 들어간 버전을 공개하는 날 — 같은 날 네 가지를 함께

하나라도 빠지면 방침과 실제가 달라집니다.

1. **사이트**: `src/site.config.ts` 에서 `ADS_LIVE` 를 `true` 로 바꾸고 `main` 에 푸시 → 자동 배포.
2. **방침 초안 다듬기**: `src/content/privacy-ads.md` 맨 위 주석의 확인 목록을 하나씩 지우고, `effective` 를 실제 공개일로 바꿉니다. (아래 4번 참고)
3. **App Store Connect** → **앱 개인정보** → "앱이 수집하는 개인정보"를 실제 수집 항목으로 수정합니다. **앱 업데이트 없이도 고칠 수 있습니다.**
4. **앱 안의 방침 링크와 문구**가 새 내용과 맞는지 확인합니다.

바뀐 사이트가 맞는지 보려면 배포 뒤 `https://jaejeongum.github.io/privacy/` 에 AdMob 내용이 나오는지만 보면 됩니다.

---

## 4. 개인정보처리방침 초안에서 사람이 정해야 하는 것

`src/content/privacy-ads.md` 의 초안은 **법률 검토를 대신하지 않습니다.** 공개 전에 아래를 정하세요.

- [ ] AdMob 콘솔에서 실제로 켠 설정과 초안의 수집 항목이 같은지
- [ ] 맞춤형(개인 맞춤) 광고를 켤 것인지, 비개인 맞춤 광고만 쓸 것인지
- [ ] 국외 이전(Google LLC, 미국) 표기 문구
- [ ] 광고 식별자의 보유 기간 표기
- [ ] 개인정보 보호책임자 이름·연락처를 넣을지
- [ ] 만 14세 미만 이용자 처리 (앱 연령 등급은 "전체")
- [ ] 수집 항목을 <https://developers.google.com/admob/ios/privacy/data-disclosure> 로 다시 확인

---

## 5. 기존 지원 저장소에서 새 주소로 넘기기 — **승인 뒤에만**

`handoff/nextstation-support/` 에 넘김용 HTML을 만들어 두었습니다. **아직 적용하지 않았습니다.**

적용하려면 `JaeJeongUm/nextstation-support` 저장소의 같은 이름 파일을 이 파일들로 덮어쓰면 됩니다.

| 넘김용 파일 | 덮어쓸 곳 | 넘어가는 주소 |
| --- | --- | --- |
| `index.html` | `nextstation-support/index.html` | `https://jaejeongum.github.io/support/` |
| `privacy.html` | `nextstation-support/privacy.html` | `https://jaejeongum.github.io/privacy/` |

주의할 점:

- 두 파일 모두 **기존 내용을 그대로 아래에 남겨 둡니다.** 자바스크립트가 꺼져 있거나 넘어가기 전에도 읽을 수 있습니다.
- `privacy.html` 은 App Store와 앱 안에 이미 등록된 주소입니다. **지우지 마세요.**
- 급하지 않습니다. 두 주소 모두 지금도 정상이라 당장 바꿀 이유는 없습니다.

---

## 6. 아직 비어 있는 값 (`src/site.config.ts`)

채우면 사이트에 자동으로 나타납니다. 비워 두면 그 부분이 숨겨집니다.

| 키 | 채우면 생기는 것 |
| --- | --- |
| `CONTACT_EMAIL` | 고객지원 페이지에 "이메일로 문의하기" 버튼이 먼저 뜹니다. 지금은 문의 게시판만 나옵니다. |
| `INSTAGRAM_URL` | 바닥글에 인스타그램 링크가 생깁니다. |
| `NAVER_VERIFICATION` | 네이버 서치어드바이저 사이트 확인 메타 태그 |
| `GOOGLE_VERIFICATION` | 구글 서치 콘솔 사이트 확인 메타 태그 |

검색 등록은 각각 <https://searchadvisor.naver.com> 과 <https://search.google.com/search-console> 에서 받은 값을 넣고 다시 배포한 뒤 확인을 누르면 됩니다. 사이트맵은 `https://jaejeongum.github.io/sitemap-index.xml` 입니다.

---

## 7. 안드로이드를 낼 때

- Play Console → **스토어 설정** → 개발자 웹사이트에 같은 주소(`https://jaejeongum.github.io`)를 넣습니다.
- `app-ads.txt` 는 **같은 파일을 그대로 씁니다.** 새로 만들 필요가 없습니다.
- 첫 페이지의 "지금은 iPhone에서 쓸 수 있어요" 안내(안드로이드 접속 시 보이는 문구)를 그때 바꿔 주세요. `src/components/StoreCta.astro` 에 있습니다.

---

## 8. 사이트를 고칠 때

```bash
npm install          # 처음 한 번
npm run dev          # 고치면서 보기 (http://localhost:4321)
npm run build        # 빌드
npm run check        # 12장 검수 (배포 전 반드시)
npm run shots        # 모바일·데스크톱 / 밝게·어둡게 스크린샷
npm run lh           # Lighthouse 모바일 점수
npm run live         # 배포된 실제 주소 점검 (콘솔 오류·끊긴 요청·환승 색)
```

- 스토어 스크린샷이 바뀌면: `npm run assets` (원본을 다시 받고 조각을 다시 자르고 공유 이미지도 다시 만듭니다)
- 글은 `src/pages/index.astro`, 자주 묻는 질문은 `src/content/faq.ts` 에 있습니다.
- 색·글꼴 등 디자인 토큰은 `src/styles/global.css` 맨 위에 모여 있습니다.
- `main` 에 푸시하면 GitHub Actions가 빌드 → 검수 → 배포합니다. 검수에 실패하면 배포되지 않습니다.
