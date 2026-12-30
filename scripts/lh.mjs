/**
 * Lighthouse 모바일 점수를 잰다. 실행: node scripts/lh.mjs [경로...]
 * 기준(12장): 성능 90 이상, 접근성·검색(SEO) 95 이상
 */
import { serve } from './shots.mjs';
import lighthouse from 'lighthouse';
import * as chromeLauncher from 'chrome-launcher';
import { writeFile, mkdir } from 'node:fs/promises';

const paths = process.argv.slice(2).filter((a) => a.startsWith('/'));
const targets = paths.length ? paths : ['/', '/support/', '/privacy/'];

const { server, port } = await serve();
const chrome = await chromeLauncher.launch({
  chromeFlags: ['--headless=new', '--no-sandbox', '--disable-gpu'],
});

await mkdir('assets/lh', { recursive: true });
const rows = [];
for (const p of targets) {
  const res = await lighthouse(
    `http://127.0.0.1:${port}${p}`,
    { port: chrome.port, output: 'html', logLevel: 'error' },
    { extends: 'lighthouse:default', settings: { formFactor: 'mobile', screenEmulation: { mobile: true, width: 390, height: 844, deviceScaleFactor: 2.625, disabled: false } } }
  );
  const c = res.lhr.categories;
  const score = (k) => Math.round((c[k]?.score ?? 0) * 100);
  const name = p.replace(/\//g, '_') || '_home';
  await writeFile(`assets/lh/${name}.html`, res.report);
  rows.push({
    path: p,
    성능: score('performance'),
    접근성: score('accessibility'),
    권장사항: score('best-practices'),
    검색: score('seo'),
  });
}
await chrome.kill();
server.close();

console.table(rows);
const bad = rows.filter((r) => r.성능 < 90 || r.접근성 < 95 || r.검색 < 95);
if (bad.length) {
  console.log('\n기준 미달:', bad.map((b) => b.path).join(', '));
  console.log('자세한 보고서: assets/lh/*.html');
  process.exitCode = 1;
} else {
  console.log('\n모든 페이지가 기준(성능 90, 접근성·검색 95)을 넘었습니다.');
}
