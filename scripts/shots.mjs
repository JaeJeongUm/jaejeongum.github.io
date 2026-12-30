/**
 * dist/ 를 띄우고 스크린샷을 찍는다. 화면은 반드시 눈으로 확인한다.
 *
 *   node scripts/shots.mjs                      기본 묶음
 *   node scripts/shots.mjs --w 390 --dark       폭/배색 지정
 *   node scripts/shots.mjs --path /support/ --full
 *   node scripts/shots.mjs --w 390 --at 2400    특정 스크롤 위치
 */
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { existsSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright';

const ROOT = 'dist';
const OUT = 'assets/shots';
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.avif': 'image/avif',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml', '.webmanifest': 'application/manifest+json',
};

export function serve(root = ROOT) {
  const server = createServer(async (req, res) => {
    try {
      let p = decodeURIComponent((req.url ?? '/').split('?')[0]);
      let file = join(root, normalize(p).replace(/^(\.\.[/\\])+/, ''));
      if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
      if (!existsSync(file)) {
        const alt = join(root, '404.html');
        res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' });
        res.end(existsSync(alt) ? await readFile(alt) : 'not found');
        return;
      }
      res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
      res.end(await readFile(file));
    } catch (e) {
      res.writeHead(500);
      res.end(String(e));
    }
  });
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok({ server, port: server.address().port })));
}

const arg = (k, d) => {
  const i = process.argv.indexOf('--' + k);
  return i >= 0 ? process.argv[i + 1] : d;
};
const has = (k) => process.argv.includes('--' + k);

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}` ||
    process.argv[1].endsWith('shots.mjs')) {
  await mkdir(OUT, { recursive: true });
  const { server, port } = await serve();
  const base = `http://127.0.0.1:${port}`;
  const browser = await chromium.launch();

  const jobs = has('w') || has('path')
    ? [{
        w: Number(arg('w', 390)),
        h: Number(arg('h', 844)),
        path: arg('path', '/'),
        dark: has('dark'),
        full: has('full'),
        at: arg('at', null),
        name: arg('name', 'shot'),
        dsf: Number(arg('dsf', 2)),
      }]
    : [
        { w: 390, h: 844, path: '/', dark: false, name: 'home-390' },
        { w: 390, h: 844, path: '/', dark: true, name: 'home-390-dark' },
        { w: 1440, h: 900, path: '/', dark: false, name: 'home-1440' },
        { w: 1440, h: 900, path: '/', dark: true, name: 'home-1440-dark' },
      ];

  for (const j of jobs) {
    const page = await browser.newPage({
      viewport: { width: j.w, height: j.h },
      colorScheme: j.dark ? 'dark' : 'light',
      deviceScaleFactor: Number(arg('dsf', 2)),
    });
    await page.goto(base + j.path, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    if (j.full) {
      // 전체 화면을 찍기 전에 한 번 훑어 지연 로딩 이미지를 모두 불러온다
      await page.evaluate(async () => {
        const step = innerHeight * 0.8;
        for (let y = 0; y < document.body.scrollHeight; y += step) {
          window.scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 120));
        }
        window.scrollTo(0, 0);
      });
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(600);
    }
    if (j.at) {
      await page.evaluate((y) => window.scrollTo(0, Number(y)), j.at);
      await page.waitForTimeout(700);
    }
    await page.waitForTimeout(450);
    const file = `${OUT}/${j.name}.png`;
    await page.screenshot({ path: file, fullPage: !!j.full });
    console.log(file);
    await page.close();
  }

  await browser.close();
  server.close();
}
