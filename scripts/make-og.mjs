/**
 * 공유 이미지(og.png), App Store QR, 파비콘을 만든다.
 * 실행: node scripts/make-og.mjs   (prebuild 에서 자동 실행)
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import sharp from 'sharp';
import QRCode from 'qrcode';

const OUT = 'public';
const cfg = await readFile('src/site.config.ts', 'utf8');
const pick = (key, fallback) => cfg.match(new RegExp(`${key}\\s*=\\s*'([^']*)'`))?.[1] ?? fallback;
const APP_STORE_URL = pick('APP_STORE_URL', 'https://apps.apple.com/kr/app/id6844563358');

await mkdir(OUT, { recursive: true });

/* ── 1. QR 코드 ─────────────────────────────── */
const qr = await QRCode.toString(APP_STORE_URL, {
  type: 'svg',
  errorCorrectionLevel: 'M',
  margin: 0,
  color: { dark: '#101c28', light: '#00000000' },
});
await writeFile(`${OUT}/qr-appstore.svg`, qr, 'utf8');

/* ── 2. 파비콘 / 홈 화면 아이콘 ──────────────── */
const icon = sharp('assets/raw/icon.png');
for (const [size, name] of [
  [32, 'favicon-32.png'],
  [180, 'apple-touch-icon.png'],
  [192, 'icon-192.png'],
  [512, 'icon-512.png'],
]) {
  await icon.clone().resize(size, size).png().toFile(`${OUT}/${name}`);
}

/* ── 3. 공유 이미지 1200x630 ─────────────────── */
// 카카오톡에서 가운데만 잘려 보여도 읽히도록 글자를 가운데에 모은다.
const fontUrl = pathToFileURL(resolve('public/fonts/pretendard-subset.woff2')).href;
const juaUrl = pathToFileURL(resolve('public/fonts/jua-subset.woff2')).href;
// 열차 그림은 사이트에서 쓰는 Train.astro 에서 그대로 떼어 쓴다
const trainSrc = await readFile('src/components/Train.astro', 'utf8');
const trainInner = trainSrc
  .slice(trainSrc.indexOf('>', trainSrc.indexOf('<svg')) + 1, trainSrc.indexOf('</svg>'))
  .replace(/<!--[\s\S]*?-->/g, '')
  .replace(/\{lines && \([\s\S]*?\)\}/, '');
const trainSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 630 360" fill="none">${trainInner}</svg>`;

// 카카오톡 등에서 가운데만 잘려 보여도 읽히도록 글자를 가운데에 모으고,
// 열차는 글자와 겹치지 않게 노선 위에 올린다.
const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><style>
@font-face{font-family:P;src:url("${fontUrl}") format("woff2-variations");font-weight:100 900}
@font-face{font-family:J;src:url("${juaUrl}") format("woff2")}
*{margin:0;padding:0;box-sizing:border-box}
body{width:1200px;height:630px;background:#f0eee9;font-family:P,sans-serif;color:#101c28;
  overflow:hidden;position:relative}
.kick{position:absolute;top:104px;left:0;right:0;text-align:center;
  font-family:J,P,sans-serif;font-weight:400;font-size:30px;color:#2d6665}
h1{position:absolute;top:154px;left:50%;transform:translateX(-50%);width:1000px;
  font-size:66px;font-weight:800;letter-spacing:-.032em;line-height:1.18;text-align:center;word-break:keep-all}
.rail{position:absolute;left:0;right:0;top:466px;height:10px;background:#00a84d;opacity:.24;border-radius:99px}
.dot{position:absolute;top:455px;width:32px;height:32px;border-radius:50%;background:#f0eee9;
  box-shadow:inset 0 0 0 8px #00a84d}
.train{position:absolute;left:50%;transform:translateX(-50%);bottom:149px;width:196px;line-height:0}
.train svg{width:196px;height:auto;filter:drop-shadow(0 10px 16px rgba(16,28,40,.16))}
.sub{position:absolute;bottom:62px;left:0;right:0;text-align:center;font-size:25px;color:#4f6467}
</style></head><body>
  <p class="kick">이번역 어디야?</p>
  <h1>내릴 역이 가까워지면<br>미리 알려드려요</h1>
  <div class="rail"></div>
  <div class="dot" style="left:150px"></div>
  <div class="dot" style="left:1018px"></div>
  <div class="train">${trainSvg.replace('<svg', '<svg style="--train-body:#00a84d"')}</div>
  <p class="sub">수도권 지하철 하차 알림 · iPhone</p>
</body></html>`;

const { chromium } = await import('playwright');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.setContent(html, { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: `${OUT}/og.png` });
await browser.close();

const { size } = await (await import("node:fs/promises")).stat(`${OUT}/og.png`);
console.log(
  `og.png ${(size / 1024).toFixed(0)}KB, qr-appstore.svg, 파비콘 4종 생성`
);
