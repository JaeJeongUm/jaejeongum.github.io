import { chromium } from 'playwright';
const BASE = 'https://jaejeongum.github.io';
const browser = await chromium.launch();
for (const [w, h, name, dark] of [[390, 844, 'live-390', false], [1440, 900, 'live-1440', false]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1, colorScheme: dark ? 'dark' : 'light' });
  const bad = [];
  page.on('requestfailed', (r) => bad.push(r.url().slice(0, 80) + ' ' + r.failure()?.errorText));
  page.on('response', (r) => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url().slice(0, 80)); });
  page.on('console', (m) => { if (m.type() === 'error') bad.push('console: ' + m.text().slice(0, 90)); });
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(900);
  await page.screenshot({ path: `assets/shots/${name}.png` });
  // 환승 구간까지 내려가 노선 색이 바뀌는지
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto';
    const el = document.getElementById('transfer'); window.scrollTo(0, el.getBoundingClientRect().top + scrollY + 60); });
  await page.waitForTimeout(900);
  const st = await page.evaluate(() => ({
    now: document.getElementById('rail-now')?.textContent,
    line: document.documentElement.dataset.line,
    device: document.documentElement.dataset.device,
  }));
  await page.screenshot({ path: `assets/shots/${name}-transfer.png` });
  console.log(`${name}: 이번역=${st.now} 노선=${st.line} 기기=${st.device} | 문제 ${bad.length ? bad.join(' ;; ') : '없음'}`);
  await page.close();
}
await browser.close();
