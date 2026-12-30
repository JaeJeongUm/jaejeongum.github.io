// 잘라 낸 조각 19장을 한 장으로 모아 눈으로 검수한다. 실행: node scripts/make-contact-sheet.mjs
import { readdir } from 'node:fs/promises';
import sharp from 'sharp';

const UI = 'src/assets/ui';
const COLS = 5, BOX = 300, PAD = 16, LABEL = 30;
const CELL_W = BOX + PAD * 2, CELL_H = BOX + PAD * 2 + LABEL;

const files = (await readdir(UI)).filter((f) => f.endsWith('.png')).sort();
const rows = Math.ceil(files.length / COLS);
const W = COLS * CELL_W, H = rows * CELL_H;

const layers = [];
for (const [i, f] of files.entries()) {
  const col = i % COLS, row = Math.floor(i / COLS);
  const x = col * CELL_W, y = row * CELL_H;
  const img = sharp(`${UI}/${f}`);
  const meta = await img.metadata();
  const buf = await img.resize({ width: BOX, height: BOX, fit: 'contain', background: '#dddddd' }).png().toBuffer();
  layers.push({ input: buf, left: x + PAD, top: y + PAD });
  const label = `${f.replace('.png', '')}  ${meta.width}x${meta.height}`;
  layers.push({
    input: Buffer.from(
      `<svg width="${CELL_W}" height="${LABEL}"><rect width="100%" height="100%" fill="#111"/>` +
      `<text x="8" y="20" font-family="monospace" font-size="15" fill="#fff">${label}</text></svg>`
    ),
    left: x, top: y + BOX + PAD * 2,
  });
}

await sharp({ create: { width: W, height: H, channels: 3, background: '#555555' } })
  .composite(layers).png().toFile('assets/contact-sheet.png');
console.log(`contact-sheet.png  ${files.length}장  ${W}x${H}`);
