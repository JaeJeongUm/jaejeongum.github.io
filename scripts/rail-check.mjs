import { serve } from './shots.mjs';
import { chromium } from 'playwright';

const { server, port } = await serve();
const browser = await chromium.launch();

for (const vp of [{ width: 390, height: 844, tag: 'mobile' }, { width: 1440, height: 900, tag: 'desktop' }]) {
  const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  console.log(`\n== ${vp.tag} ${vp.width}x${vp.height} ==`);
  const ids = await page.evaluate(() => {
    const out = [];
    for (const el of document.querySelectorAll('.station[id]'))
      out.push({ id: el.id, top: Math.round(el.getBoundingClientRect().top + scrollY) });
    return out;
  });
  for (const s of ids) {
    await page.evaluate((y) => window.scrollTo(0, y), s.top + 60);
    await page.waitForTimeout(260);
    const r = await page.evaluate(() => {
      const t = document.getElementById(innerWidth >= 1024 ? 'rail-train-y' : 'rail-train-x');
      const cs = t ? getComputedStyle(t) : null;
      const cur = document.querySelector('.rail-stop[aria-current="true"] .nm')?.textContent ?? '-';
      return {
        now: document.getElementById('rail-now')?.textContent,
        next: document.getElementById('rail-next')?.textContent,
        line: document.documentElement.dataset.line,
        pos: innerWidth >= 1024 ? cs?.insetBlockStart : cs?.insetInlineStart,
        dot: cur,
      };
    });
    console.log(
      `${s.id.padEnd(9)} 이번역=${String(r.now).padEnd(6)} 다음=${String(r.next).padEnd(6)} 노선=${r.line} 열차위치=${r.pos} 강조된점=${r.dot}`
    );
  }
  await page.close();
}
await browser.close();
server.close();
