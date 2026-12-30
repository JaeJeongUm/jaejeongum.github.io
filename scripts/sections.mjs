import { serve } from './shots.mjs';
import { chromium } from 'playwright';
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';

const W = Number(process.argv[2] ?? 1440);
const H = Number(process.argv[3] ?? 900);
const DARK = process.argv.includes('--dark');
const TAG = process.argv[4] && !process.argv[4].startsWith('--') ? process.argv[4] : `${W}`;

await mkdir('assets/shots/sec', { recursive: true });
const { server, port } = await serve();
const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: W, height: H },
  deviceScaleFactor: 1,
  colorScheme: DARK ? 'dark' : 'light',
});
await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);

const ids = await page.evaluate(() =>
  [...document.querySelectorAll('.station[id]')].map((el) => el.id)
);

for (const id of ids) {
  const box = await page.evaluate((i) => {
    const el = document.getElementById(i);
    el.scrollIntoView({ block: 'start', behavior: 'instant' });
    window.scrollBy(0, -56);
    return { h: el.getBoundingClientRect().height };
  }, id);
  await page.waitForTimeout(2200);
  const shots = Math.max(1, Math.ceil(box.h / H));
  for (let k = 0; k < shots; k++) {
    if (k > 0) {
      await page.evaluate((dy) => window.scrollBy(0, dy), H);
      await page.waitForTimeout(900);
    }
    await page.screenshot({ path: `assets/shots/sec/${TAG}-${id}${k ? '-' + k : ''}.png` });
  }
}
await browser.close();
server.close();

// 세로로 이어 붙여 한 번에 본다
const { readdir } = await import('node:fs/promises');
const files = (await readdir('assets/shots/sec')).filter((f) => f.startsWith(TAG + '-')).sort();
console.log(files.length, 'shots:', files.join(' '));
