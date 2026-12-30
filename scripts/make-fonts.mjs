/**
 * src/ 안에서 실제로 쓰는 글자만 담아 글꼴을 잘라 public/fonts/ 에 넣는다.
 * 실행: node scripts/make-fonts.mjs
 */
import { mkdir, readFile, writeFile, readdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import subsetFont from 'subset-font';

const SRC_FONTS = 'assets/fonts';
const OUT = 'public/fonts';
const SOURCES = {
  'PretendardVariable.ttf': 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/packages/pretendard/dist/public/variable/PretendardVariable.ttf',
  'Jua-Regular.ttf': 'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/jua/Jua-Regular.ttf',
};

/** 어떤 경우에도 들어가야 하는 기본 글자 */
const BASE =
  ' !"#$%&\'()*+,-./0123456789:;<=>?@' +
  'ABCDEFGHIJKLMNOPQRSTUVWXYZ[\]^_`abcdefghijklmnopqrstuvwxyz{|}~' +
  '©®·—–…“”‘’«»→←↑↓•※㎞㎡°' +
  'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ' +   // 초성 검색 체험용 낱자
  'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';

async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = `${dir}/${e.name}`;
    if (e.isDirectory()) out.push(...(await walk(p)));
    else if (/\.(astro|ts|tsx|js|mjs|md|css|html)$/.test(e.name)) out.push(p);
  }
  return out;
}

async function download(name) {
  const path = `${SRC_FONTS}/${name}`;
  if (existsSync(path)) return readFile(path);
  const res = await fetch(SOURCES[name]);
  if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  await mkdir(SRC_FONTS, { recursive: true });
  await writeFile(path, buf);
  return buf;
}

/** 원본을 못 구해도 이미 만들어 둔 subset 이 있으면 빌드를 막지 않는다 */
function keepExisting(out, err) {
  if (existsSync(`${OUT}/${out}`)) {
    console.warn(`글꼴 원본을 받지 못해 기존 ${out} 를 그대로 둡니다 — ${err.message}`);
    return true;
  }
  return false;
}

const files = await walk('src');
let text = BASE;
for (const f of files) text += await readFile(f, 'utf8');
const chars = [...new Set(text)].filter((c) => c.codePointAt(0) > 31).sort().join('');

await mkdir(OUT, { recursive: true });
const report = [];
for (const [name, out] of [
  ['PretendardVariable.ttf', 'pretendard-subset.woff2'],
  ['Jua-Regular.ttf', 'jua-subset.woff2'],
]) {
  let src;
  try {
    src = await download(name);
  } catch (err) {
    if (keepExisting(out, err)) continue;
    throw err;
  }
  const buf = await subsetFont(src, chars, { targetFormat: 'woff2' });
  await writeFile(`${OUT}/${out}`, buf);
  report.push(`${out} ${(buf.length / 1024).toFixed(0)}KB`);
}
console.log(`글자 ${chars.length}자 → ${report.join(', ')}`);
