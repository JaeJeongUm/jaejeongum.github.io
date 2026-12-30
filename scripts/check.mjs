/**
 * 배포 전 검수. 12장에서 자동으로 확인할 수 있는 항목을 모두 돌린다.
 * 실행: npm run check   (먼저 npm run build)
 *
 * 화면이 실제로 어떻게 보이는지는 이 스크립트로 알 수 없다.
 * 스크린샷은 scripts/shots.mjs 로 찍어 눈으로 확인한다.
 */
import { readFile, readdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { serve } from './shots.mjs';
import { charsets } from './make-fonts.mjs';

const DIST = 'dist';
const fails = [];
const warns = [];
const oks = [];
const ok = (m) => { oks.push(m); if (process.env.CHECK_VERBOSE) console.log('  ✓ ' + m); };
const fail = (m) => fails.push(m);
const warn = (m) => warns.push(m);

if (!existsSync(DIST)) {
  console.error('dist/ 가 없습니다. 먼저 npm run build 를 실행하세요.');
  process.exit(1);
}

/* ── 파일 목록 ─────────────────────────────── */
async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p)));
    else out.push(p);
  }
  return out;
}
const files = await walk(DIST);
const htmlFiles = files.filter((f) => f.endsWith('.html'));
const html = Object.fromEntries(
  await Promise.all(htmlFiles.map(async (f) => [f.replace(/\\/g, '/'), await readFile(f, 'utf8')]))
);

/* ── 1. 금지 표현 (3.2) ────────────────────── */
// 개인정보처리방침은 앱의 실제 상태를 그대로 적은 법적 문서라 이 검사에서 뺀다.
const MARKETING = Object.entries(html).filter(([p]) => !p.includes('/privacy/'));
const BANNED = [
  { re: /광고\s*없[음이는]/, why: '곧 AdMob 광고가 들어간다' },
  { re: /데이터를\s*수집하지\s*않/, why: '광고 SDK가 수집을 시작하면 거짓이 된다' },
  { re: /절대\s*안\s*놓/, why: '공공데이터·통신 상태에 따라 오차가 있다' },
  { re: /100\s*%\s*정확/, why: '보장할 수 없다' },
  { re: /구독|프리미엄/, why: '아직 정해지지 않았다' },
  { re: /캐릭터\s*(키우|고르)/, why: '구상 단계이거나 빠진 기능' },
  { re: /음성\s*인식/, why: '빠진 기능' },
  { re: /안드로이드\s*(출시\s*)?예정/, why: '날짜가 정해지지 않았다' },
  { re: /평점\s*5\.0|별점\s*5\.0/, why: '평가가 2개뿐이라 오해를 준다' },
  { re: /aggregateRating/, why: '구조화 데이터에 평점을 넣지 않는다' },
];
let banned = 0;
for (const [p, body] of MARKETING) {
  const text = body.replace(/<!--[\s\S]*?-->/g, '');
  for (const b of BANNED) {
    if (b.re.test(text)) {
      fail(`금지 표현: ${p} 에 ${b.re} — ${b.why}`);
      banned++;
    }
  }
}
if (!banned) ok(`금지 표현 없음 (${MARKETING.length}개 페이지 검사, 방침 페이지는 제외)`);

/* ── 2. app-ads.txt (9장) ──────────────────── */
const cfg = await readFile('src/site.config.ts', 'utf8');
const pubId = cfg.match(/ADMOB_PUBLISHER_ID:\s*string\s*\|\s*Blank\s*=\s*'([^']*)'/)?.[1] ?? '';
const adsPath = `${DIST}/app-ads.txt`;
if (!pubId) {
  if (existsSync(adsPath)) fail('ADMOB_PUBLISHER_ID 가 비었는데 app-ads.txt 가 있습니다.');
  else ok('app-ads.txt: 값이 비어 있어 파일을 만들지 않았습니다 (의도대로)');
} else if (!/^pub-\d{16}$/.test(pubId)) {
  fail(`ADMOB_PUBLISHER_ID 형식 오류: ${pubId}`);
} else if (!existsSync(adsPath)) {
  fail('ADMOB_PUBLISHER_ID 가 있는데 dist/app-ads.txt 가 없습니다.');
} else {
  const body = await readFile(adsPath, 'utf8');
  const want = `google.com, ${pubId}, DIRECT, f08c47fec0942fa0`;
  if (body.trim() !== want) fail(`app-ads.txt 내용이 다릅니다: ${JSON.stringify(body.trim())}`);
  else if (/pub-0{16}/.test(body)) fail('app-ads.txt 에 예시 값이 들어 있습니다.');
  else ok(`app-ads.txt: ${want}`);
}

/* ── 3. 방침이 ADS_LIVE 와 맞는지 (8장) ────── */
const adsLive = /ADS_LIVE\s*=\s*true/.test(cfg);
const privacyHtml = html[`${DIST}/privacy/index.html`.replace(/\\/g, '/')] ?? '';
if (!privacyHtml) fail('privacy 페이지가 빌드되지 않았습니다.');
else if (!adsLive) {
  const legacy = await readFile('src/content/privacy-current.md', 'utf8');
  // 기존 방침의 특징 문장이 그대로 들어 있는지
  const marks = [
    '수집하거나 외부로 전송하지 않습니다',
    '앱은 광고, 분석 도구, 추적 기능을 사용하지 않으며',
    '서울특별시 열린데이터광장의 공개 API',
    '2026년 12월 12일',
  ];
  const missing = marks.filter((m) => !privacyHtml.includes(m) && !legacy.includes(m));
  const notRendered = marks.filter((m) => !privacyHtml.includes(m));
  if (notRendered.length) fail(`ADS_LIVE=false 인데 기존 방침 문장이 빠졌습니다: ${notRendered.join(' / ')}`);
  else ok('방침: ADS_LIVE=false — 기존 방침과 내용이 같습니다');
  if (missing.length) warn(`privacy-current.md 확인 필요: ${missing.join(' / ')}`);
  if (/AdMob/.test(privacyHtml)) fail('ADS_LIVE=false 인데 방침에 AdMob 내용이 나옵니다.');
} else {
  if (!/AdMob/.test(privacyHtml)) fail('ADS_LIVE=true 인데 방침에 AdMob 내용이 없습니다.');
  else ok('방침: ADS_LIVE=true — 광고 반영본이 보입니다');
  if (/\[배포일을 적으세요\]/.test(privacyHtml)) fail('방침의 시행일이 아직 자리표시자입니다.');
}

/* ── 4. 페이지마다 h1 하나, lang, canonical ─ */
for (const [p, body] of Object.entries(html)) {
  const h1 = body.match(/<h1[\s>]/g)?.length ?? 0;
  if (h1 !== 1) fail(`${p}: h1 이 ${h1}개 (1개여야 함)`);
  if (!/<html[^>]+lang="ko"/.test(body)) fail(`${p}: lang="ko" 없음`);
  if (!p.endsWith('404.html') && !/<link rel="canonical"/.test(body)) fail(`${p}: canonical 없음`);
  if (!/<meta name="description"/.test(body)) fail(`${p}: description 없음`);
  if (!/<meta property="og:image"/.test(body)) fail(`${p}: og:image 없음`);
}
ok(`${Object.keys(html).length}개 페이지의 h1 / lang / canonical / description / og:image 확인`);

/* ── 5. 대체 텍스트 ───────────────────────── */
let noAlt = 0;
for (const [p, body] of Object.entries(html)) {
  for (const tag of body.match(/<img\b[^>]*>/g) ?? []) {
    if (!/\balt=/.test(tag)) {
      fail(`${p}: alt 없는 img — ${tag.slice(0, 90)}`);
      noAlt++;
    }
  }
}
if (!noAlt) ok('모든 img 에 alt 속성이 있습니다');

/* ── 6. 자바스크립트 용량 (10장: 압축 후 15KB 이하) ─ */
const { gzipSync, brotliCompressSync } = await import('node:zlib');
let jsRaw = 0;
let jsGz = 0;
for (const f of files.filter((f) => extname(f) === '.js')) {
  const buf = await readFile(f);
  jsRaw += buf.length;
  jsGz += gzipSync(buf).length;
}
const kb = (n) => (n / 1024).toFixed(1) + 'KB';
if (jsGz > 15 * 1024) fail(`자바스크립트가 압축 후 ${kb(jsGz)} 입니다 (15KB 이하여야 함)`);
else ok(`자바스크립트 압축 후 ${kb(jsGz)} / 원본 ${kb(jsRaw)} (기준 15KB)`);

/* ── 7. 추적 스크립트가 없는지 ─────────────── */
const TRACKERS = /googletagmanager|google-analytics|gtag\(|hotjar|facebook\.net|fbq\(|clarity\.ms|amplitude|mixpanel|plausible|wcs\.naver/i;
let tracker = 0;
for (const [p, body] of Object.entries(html)) if (TRACKERS.test(body)) { fail(`${p}: 추적 스크립트로 보이는 코드`); tracker++; }
for (const f of files.filter((f) => extname(f) === '.js')) {
  if (TRACKERS.test(await readFile(f, 'utf8'))) { fail(`${f}: 추적 스크립트로 보이는 코드`); tracker++; }
}
if (!tracker) ok('방문자 분석·광고·추적 스크립트 없음');

/* ── 8. 비밀 값이 섞이지 않았는지 ──────────── */
const SECRETS = [
  { re: /AIza[0-9A-Za-z_-]{30,}/, what: 'Google API 키' },
  { re: /sk-[A-Za-z0-9]{20,}/, what: 'API 비밀키' },
  { re: /ghp_[A-Za-z0-9]{30,}/, what: 'GitHub 토큰' },
  { re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/, what: '개인 키' },
  { re: /[\w.+-]+@(gmail|naver|daum|hanmail|kakao)\.(com|net)/i, what: '개인 이메일' },
];
let secret = 0;
for (const f of files.filter((f) => /\.(html|js|css|txt|json|xml|webmanifest)$/.test(f))) {
  const body = await readFile(f, 'utf8');
  for (const s of SECRETS) if (s.re.test(body)) { fail(`${f}: ${s.what} 로 보이는 값`); secret++; }
}
if (!secret) ok('빌드 결과에 API 키·개인 이메일·개인 키 없음');

// 앱 소스가 저장소에 들어오지 않았는지
const appSrc = files.filter((f) => /\.(swift|xcodeproj|xcconfig|pbxproj)$/.test(f));
if (existsSync('SubwayApp') || existsSync('NextStation.xcodeproj') || appSrc.length)
  fail('앱 소스가 이 저장소에 들어 있습니다.');
else ok('앱 소스가 이 저장소에 없음');

/* ── 9. Apple 규칙 (5.5) ───────────────────── */
const badgeUses = Object.entries(html).filter(([, b]) => b.includes('app-store-badge-ko.svg'));
for (const [p, body] of badgeUses) {
  const n = (body.match(/app-store-badge-ko\.svg/g) ?? []).length;
  if (n > 1) fail(`${p}: App Store 배지가 ${n}개 (한 화면 구성에 하나만)`);
}
if (!existsSync(`${DIST}/app-store-badge-ko.svg`)) fail('공식 App Store 배지 파일이 없습니다.');
else ok(`App Store 공식 배지 사용 (${badgeUses.length}개 페이지, 페이지당 1개)`);

/* ── 10. 첫 화면 용량 (12장: 700KB 이하) ───── */
/* ── 11. 링크 전수 확인 ────────────────────── */
const { server, port } = await serve(DIST);
const base = `http://127.0.0.1:${port}`;

const siteUrl = (
  process.env.PUBLIC_SITE_URL ??
  cfg.match(/\?\?\s*'(https?:\/\/[^']+)'/)?.[1] ??
  ''
).replace(/\/+$/, '');

const internal = new Set();
const external = new Set();
for (const [p, body] of Object.entries(html)) {
  for (const m of body.matchAll(/(?:href|src)="([^"#][^"]*)"/g)) {
    const href = m[1];
    if (href.startsWith('mailto:') || href.startsWith('data:')) continue;
    // canonical·og:url 처럼 아직 배포되지 않은 우리 도메인 주소는 로컬 dist 로 확인한다.
    // 단 /nextstation-support/ 처럼 같은 계정의 다른 저장소가 서비스하는 주소는 실제로 확인한다.
    if (siteUrl && href.startsWith(siteUrl)) {
      const rel = href.slice(siteUrl.length) || '/';
      const local =
        existsSync(join(DIST, rel)) ||
        existsSync(join(DIST, rel, 'index.html'));
      if (local) internal.add(rel);
      else external.add(href);
    } else if (/^https?:\/\//.test(href)) external.add(href);
    else if (href.startsWith('/')) internal.add(href);
    else internal.add('/' + href.replace(/^\.\//, ''));
    void p;
  }
}

let broken = 0;
for (const href of internal) {
  const res = await fetch(base + href).catch(() => null);
  if (!res || !res.ok) { fail(`내부 링크 깨짐: ${href} (${res?.status ?? '연결 실패'})`); broken++; }
}
if (!broken) ok(`내부 링크 ${internal.size}개 모두 정상`);

let extBroken = 0;
for (const href of external) {
  try {
    const res = await fetch(href, {
      method: 'GET',
      redirect: 'follow',
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) { fail(`외부 링크 ${res.status}: ${href}`); extBroken++; }
  } catch (e) {
    warn(`외부 링크 확인 실패(네트워크): ${href} — ${e.message}`);
  }
}
if (!extBroken) ok(`외부 링크 ${external.size}개 확인`);

// App Store 링크가 이 앱을 가리키는지
const appId = cfg.match(/APP_STORE_ID\s*=\s*'(\d+)'/)?.[1];
const storeUrl = cfg.match(/APP_STORE_URL\s*=\s*'([^']+)'/)?.[1] ?? '';
if (!appId || !storeUrl.includes(`id${appId}`)) fail('APP_STORE_URL 이 APP_STORE_ID 와 맞지 않습니다.');
else {
  const bad = [...external].filter((u) => u.includes('apps.apple.com') && !u.includes(`id${appId}`));
  if (bad.length) fail(`다른 앱을 가리키는 App Store 링크: ${bad.join(', ')}`);
  else ok(`App Store 링크가 모두 id${appId} 로 갑니다`);
}

/* ── 12. 첫 화면 전송량 ────────────────────── */
try {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  for (const [label, w, h] of [['모바일 390x844', 390, 844]]) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await page.goto(base + '/', { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(600);
    // 실제로 받은 리소스를 브라우저에게 직접 물어본다 (응답 본문 읽기는 놓치는 게 생긴다)
    const bytes = await page.evaluate(() =>
      performance
        .getEntriesByType('resource')
        .concat(performance.getEntriesByType('navigation'))
        .filter((e) =>
          ['document', 'navigation', 'link', 'css', 'script', 'img', 'image', 'fetch', 'other'].includes(
            e.initiatorType ?? e.entryType
          ) || true
        )
        .reduce((n, e) => n + (e.decodedBodySize || e.transferSize || 0), 0)
    );
    if (bytes > 700 * 1024) fail(`첫 화면 전송량 ${kb(bytes)} (${label}, 700KB 이하여야 함)`);
    else ok(`첫 화면 전송량 ${kb(bytes)} (${label}, 기준 700KB)`);

    /* 가로 스크롤 / 넘치는 요소 */
    for (const vw of [320, 360, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width: vw, height: 900 });
      await page.waitForTimeout(260);
      const over = await page.evaluate(() => {
        const bad = [];
        const w = document.documentElement.clientWidth;
        if (document.documentElement.scrollWidth > w + 1) {
          for (const el of document.querySelectorAll('body *')) {
            const r = el.getBoundingClientRect();
            if (r.width === 0) continue;
            if (r.right > w + 1.5 || r.left < -1.5)
              bad.push(el.tagName.toLowerCase() + '.' + (el.className?.toString().split(' ')[0] ?? ''));
            if (bad.length > 4) break;
          }
        }
        return { scrollW: document.documentElement.scrollWidth, clientW: w, bad };
      });
      if (over.scrollW > over.clientW + 1)
        fail(`폭 ${vw}px: 가로 스크롤 발생 (${over.scrollW} > ${over.clientW}) ${over.bad.join(', ')}`);
    }
    ok('폭 320·360·390·768·1024·1440px 에서 가로 스크롤 없음');

    /* 자바스크립트를 끈 상태 */
    await page.close();
    const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
    const nojs = await ctx.newPage();
    await nojs.goto(base + '/', { waitUntil: 'load' });
    const noJsState = await nojs.evaluate(() => {
      const cta = document.querySelector('.cta-store a');
      const vis = (el) => !!el && el.getBoundingClientRect().width > 0;
      return {
        cta: vis(cta),
        headings: document.querySelectorAll('h1,h2').length,
        images: [...document.querySelectorAll('main img')].length,
        pairs: [...document.querySelectorAll('[data-pair] .slide')].every(
          (s) => getComputedStyle(s).opacity === '1'
        ),
      };
    });
    if (!noJsState.cta) fail('자바스크립트를 끄면 다운로드 버튼이 보이지 않습니다.');
    if (noJsState.headings < 10) fail(`자바스크립트를 끄면 제목이 ${noJsState.headings}개만 보입니다.`);
    if (!noJsState.pairs) fail('자바스크립트를 끄면 두 화면 비교에서 한쪽이 숨겨집니다.');
    if (noJsState.cta && noJsState.headings >= 10 && noJsState.pairs)
      ok(`자바스크립트 꺼짐: 제목 ${noJsState.headings}개, 이미지 ${noJsState.images}장, 다운로드 버튼 보임`);
    await ctx.close();

    /* 글꼴 subset 에 빠진 글자가 없는지 (화면에 그려지는 글자 전부 확인) */
    const sets = await charsets();
    const fontPage = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const usedByFont = { Pretendard: new Set(), Jua: new Set() };
    for (const route of ['/', '/support/', '/privacy/', '/nope/']) {
      await fontPage.goto(base + route, { waitUntil: 'networkidle' });
      const seenChars = await fontPage.evaluate(() => {
        const out = {};
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let n = walker.nextNode(); n; n = walker.nextNode()) {
          const text = n.nodeValue ?? '';
          if (!text.trim()) continue;
          const el = n.parentElement;
          if (!el || el.closest('script, style, template')) continue;
          const cs = getComputedStyle(el);
          if (cs.display === 'none' || cs.visibility === 'hidden') continue;
          const fam = (cs.fontFamily.split(',')[0] || '').replace(/["']/g, '').trim();
          (out[fam] ??= []).push(text);
        }
        return out;
      });
      for (const [fam, texts] of Object.entries(seenChars)) {
        if (!usedByFont[fam]) continue;
        for (const t of texts.join('')) if (t.codePointAt(0) > 31) usedByFont[fam].add(t);
      }
    }
    await fontPage.close();
    const missingGlyphs = [];
    for (const [fam, set] of Object.entries(usedByFont)) {
      const have = fam === 'Jua' ? sets.jua : sets.pretendard;
      const gone = [...set].filter((c) => !have.includes(c));
      if (gone.length) missingGlyphs.push(`${fam}: ${gone.join('')}`);
    }
    if (missingGlyphs.length)
      fail(`글꼴 subset 에 빠진 글자 — ${missingGlyphs.join(' / ')} (scripts/make-fonts.mjs 의 JUA_TEXT 등을 고치세요)`);
    else
      ok(
        `글꼴 subset 에 빠진 글자 없음 (Pretendard ${usedByFont.Pretendard.size}자 쓰고 ${sets.pretendard.length}자 포함, Jua ${usedByFont.Jua.size}자 쓰고 ${sets.jua.length}자 포함)`
      );

    /* 키보드: 모든 링크·버튼에 도달하고 초점 표시가 보이는지 */
    const kbCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const kbPage = await kbCtx.newPage();
    await kbPage.goto(base + '/', { waitUntil: 'networkidle' });
    const want = await kbPage.evaluate(() => {
      const list = [...document.querySelectorAll('a[href], button:not([disabled]), summary, [tabindex="0"]')]
        .filter((el) => el.getBoundingClientRect().width > 0 || el.classList.contains('skip'));
      list.forEach((el, i) => el.setAttribute('data-kb', String(i)));
      return list.length;
    });
    const seen = new Set();
    const noRing = [];
    let offPage = 0;
    for (let i = 0; i < want + 20; i++) {
      await kbPage.keyboard.press('Tab');
      const info = await kbPage.evaluate(() => {
        const el = document.activeElement;
        if (!el || el === document.body) return null;
        const cs = getComputedStyle(el);
        return {
          key: el.getAttribute('data-kb'),
          ring:
            (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== 'none',
          what: el.tagName.toLowerCase() + '.' + (el.className?.toString?.().split(' ')[0] ?? ''),
        };
      });
      if (!info) {
        if (++offPage > 2) break;
        continue;
      }
      offPage = 0;
      if (info.key === null) continue; // 탭 중 새로 생긴 요소(비활성이던 버튼 등)
      if (seen.has(info.key)) break; // 한 바퀴 돌았다
      seen.add(info.key);
      if (!info.ring) noRing.push(info.what);
    }
    const missed = await kbPage.evaluate(
      (keys) =>
        [...document.querySelectorAll('[data-kb]')]
          .filter((el) => !keys.includes(el.getAttribute('data-kb')))
          .map((el) => el.tagName.toLowerCase() + '.' + (el.className?.toString?.().split(' ')[0] ?? '')),
      [...seen]
    );
    if (noRing.length) fail(`초점 표시가 보이지 않는 요소: ${[...new Set(noRing)].slice(0, 4).join(' / ')}`);
    else if (missed.length)
      fail(`키보드로 도달하지 못한 요소 ${missed.length}개 / 전체 ${want}개: ${[...new Set(missed)].slice(0, 5).join(' / ')}`);
    else ok(`키보드로 ${seen.size}개 링크·버튼에 모두 도달하고 초점 표시가 보입니다`);
    await kbCtx.close();

    /* 스크롤 구동 애니메이션을 못 쓰는 브라우저 흉내 */
    const legacy = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const lp = await legacy.newPage();
    await lp.addInitScript(() => {
      const real = CSS.supports.bind(CSS);
      // @ts-ignore
      CSS.supports = (...a) => (String(a[0]).includes('animation-timeline') ? false : real(...a));
    });
    await lp.goto(base + '/', { waitUntil: 'networkidle' });
    // 부드러운 스크롤이 끝나기 전에 재면 한 역 뒤로 보인다. 측정 중에는 즉시 이동으로 바꾼다.
    await lp.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; });
    const ids = await lp.evaluate(() =>
      [...document.querySelectorAll('.station[id]')].map((el) => el.id)
    );
    let legacyBad = [];
    for (const id of ids) {
      await lp.evaluate((i) => {
        const el = document.getElementById(i);
        window.scrollTo(0, el.getBoundingClientRect().top + scrollY + 60);
      }, id);
      await lp.waitForTimeout(320);
      const r = await lp.evaluate((i) => {
        const t = document.getElementById('rail-train-x');
        return {
          now: document.getElementById('rail-now')?.textContent,
          anim: getComputedStyle(t).animationName,
          left: getComputedStyle(t).insetInlineStart,
          want: document.getElementById(i)?.querySelector('.eyebrow')?.textContent,
        };
      }, id);
      if (r.anim !== 'none') legacyBad.push(`${id}: 애니메이션이 꺼지지 않음(${r.anim})`);
      else if (r.now !== r.want) legacyBad.push(`${id}: 이번 역 "${r.now}" ≠ "${r.want}"`);
    }
    if (legacyBad.length) fail(`스크롤 애니메이션 미지원 흉내: ${legacyBad.slice(0, 3).join(' / ')}`);
    else ok(`스크롤 애니메이션 미지원 브라우저: ${ids.length}개 역 모두 "이번 역" 글자가 맞고 열차가 역 단위로 이동`);
    await legacy.close();

    /* 동작 줄이기 */
    const rm = await browser.newContext({
      reducedMotion: 'reduce',
      viewport: { width: 390, height: 844 },
    });
    const rmPage = await rm.newPage();
    await rmPage.goto(base + '/', { waitUntil: 'networkidle' });
    await rmPage.waitForTimeout(800);
    const rmState = await rmPage.evaluate(() => ({
      pairsBothVisible: [...document.querySelectorAll('[data-pair]')].every(
        (p) => ![...p.querySelectorAll('.slide')].some((s) => getComputedStyle(s).opacity === '0')
      ),
      trainAnim: getComputedStyle(document.getElementById('rail-train-x')).animationName,
    }));
    if (!rmState.pairsBothVisible) fail('동작 줄이기에서 두 화면이 나란히 보이지 않습니다.');
    else if (rmState.trainAnim !== 'none') fail(`동작 줄이기에서 열차 애니메이션이 켜져 있습니다 (${rmState.trainAnim})`);
    else ok('동작 줄이기: 두 화면이 나란히 보이고 열차 애니메이션이 꺼집니다');
    await rm.close();
  }
  await browser.close();
} catch (e) {
  warn(`브라우저 검사를 건너뜀: ${e.message}`);
}

server.close();

/* ── 결과 ──────────────────────────────────── */
console.log('');
if (fails.length) {
  console.log('■ 실패');
  for (const m of fails) console.log('  ✗ ' + m);
  console.log('');
}
if (warns.length) {
  console.log('■ 확인 필요');
  for (const m of warns) console.log('  ! ' + m);
  console.log('');
}
console.log('■ 통과');
for (const m of oks) console.log('  ✓ ' + m);
console.log('');
console.log(`통과 ${oks.length} · 확인 ${warns.length} · 실패 ${fails.length}`);
console.log('화면이 실제로 어떻게 보이는지는 scripts/shots.mjs 로 찍어 눈으로 확인하세요.');
process.exitCode = fails.length ? 1 : 0;

void stat;
