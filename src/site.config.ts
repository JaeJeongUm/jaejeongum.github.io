/**
 * 사이트 전체가 읽는 단 하나의 설정 파일.
 * 도메인을 사거나 값이 정해지면 여기만 고친다.
 */

/** 빈 문자열이면 "아직 값이 없음"을 뜻한다. 각 페이지가 알아서 그 부분을 숨긴다. */
type Blank = '';

/**
 * 배포 주소. 끝에 슬래시를 붙이지 않는다.
 * Vercel에서는 빌드 환경변수 PUBLIC_SITE_URL 로 덮어쓸 수 있다.
 */
export const SITE_URL: string = (
  import.meta.env?.PUBLIC_SITE_URL ?? 'https://jaejeongum.github.io'
).replace(/\/+$/, '');

export const APP_STORE_URL = 'https://apps.apple.com/kr/app/id6844563358';
export const APP_STORE_ID = '6844563358';

/** AdMob 게시자 ID. `pub-` + 숫자 16자리. 비어 있으면 app-ads.txt를 만들지 않는다. */
export const ADMOB_PUBLISHER_ID: string | Blank = 'pub-9116453720353306';

/** 광고가 들어간 버전이 스토어에 공개되는 날 true 로 바꾼다. 개인정보처리방침이 함께 바뀐다. */
export const ADS_LIVE = false;

/** 비어 있으면 문의 게시판으로만 연결한다. */
export const CONTACT_EMAIL: string | Blank = '';

/** 비어 있으면 인스타그램 링크를 숨긴다. */
export const INSTAGRAM_URL: string | Blank = '';

/** 검색 등록용 메타 태그. 비어 있으면 태그를 넣지 않는다. */
export const NAVER_VERIFICATION: string | Blank = '';
export const GOOGLE_VERIFICATION: string | Blank = '';

/* ── 아래는 3장에서 확정된 사실이라 바꿀 일이 거의 없다 ── */

export const APP_NAME = '이번역 어디야?';
export const APP_TITLE_FULL = '이번역 어디야? - 실시간 지하철 노선도·하차알림';
export const APP_SUBTITLE = '자동 열차 선택과 환승 안내, 잠금화면·애플워치';
export const COPYRIGHT = '© 2026 JaeJeongUm';

export const LEGACY_SUPPORT_URL = 'https://jaejeongum.github.io/nextstation-support/';
export const LEGACY_PRIVACY_URL = 'https://jaejeongum.github.io/nextstation-support/privacy.html';
export const ISSUES_URL = 'https://github.com/JaeJeongUm/nextstation-support/issues';

export const APPLE_TRADEMARK_NOTICE =
  'Apple, Apple 로고, iPhone, Apple Watch는 미국 및 다른 국가에 등록된 Apple Inc.의 상표입니다. App Store는 Apple Inc.의 서비스 마크입니다.';

export const DATA_SOURCES = [
  '실시간 열차 정보: 서울 열린데이터광장 등 공공데이터',
  '서울교통공사(공공누리 제1유형)',
  '© OpenStreetMap contributors',
];

/** 문의처를 한 군데서 결정한다. */
export const hasEmail = CONTACT_EMAIL.length > 0;
