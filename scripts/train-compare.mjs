import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

let s = readFileSync('src/components/Train.astro', 'utf8');
// <svg ...> 의 내용만 떼어 깨끗한 svg 로 다시 감싼다
const inner = s.slice(s.indexOf('>', s.indexOf('<svg')) + 1, s.indexOf('</svg>'))
  .replace(/<!--[\s\S]*?-->/g, '')
  .replace(/\{lines && \([\s\S]*?\)\}/, '')      // 속도선 블록 제거
  .replace(/var\(--train-body, (#\w+)\)/g, '$1')
  .replace(/var\(--train-stripe, (#\w+)\)/g, '$1');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="630" height="360" viewBox="0 0 630 360" fill="none">${inner}</svg>`;
writeFileSync('assets/_train.svg', svg);

const mine = await sharp(Buffer.from(svg)).png().toBuffer();
const icon = await sharp('assets/raw/icon.png').extract({ left: 245, top: 328, width: 630, height: 360 }).png().toBuffer();
const label = (t, x) => ({
  input: Buffer.from(`<svg width="300" height="30"><text x="4" y="22" font-size="20" font-family="monospace" fill="#111">${t}</text></svg>`),
  left: x, top: 2,
});
await sharp({ create: { width: 1290, height: 394, channels: 4, background: { r: 242, g: 240, b: 236, alpha: 1 } } })
  .composite([{ input: icon, left: 0, top: 34 }, { input: mine, left: 660, top: 34 }, label('icon (original)', 4), label('my SVG', 664)])
  .png().toFile('assets/_train_compare.png');
console.log('ok');
