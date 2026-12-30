/**
 * src/ 안에서 실제로 쓰는 글자만 담아 글꼴을 잘라 public/fonts/ 에 넣는다.
 * 실행: node scripts/make-fonts.mjs   (prebuild 에서 자동 실행)
 *
 * Pretendard: 본문과 제목 전부. src/ 전체에서 글자를 모은다.
 * Jua: 역 이름표에만 쓴다. 쓰는 자리가 정해져 있어 글자를 직접 적어 둔다.
 *      ↳ Jua 를 다른 곳에 쓰게 되면 아래 JUA_TEXT 에 그 글자를 꼭 추가할 것.
 */
import { mkdir, readFile, writeFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import subsetFont from 'subset-font';

const SRC_FONTS = 'assets/fonts';
const OUT = 'public/fonts';
const SOURCES = {
  'PretendardVariable.ttf':
    'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/packages/pretendard/dist/public/variable/PretendardVariable.ttf',
  'Jua-Regular.ttf': 'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/jua/Jua-Regular.ttf',
};

/** 어떤 경우에도 들어가야 하는 기본 글자 */
const BASE =
  ' !"#$%&\'()*+,-./0123456789:;<=>?@' +
  'ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~' +
  '©®·—–…“”‘’«»→←↑↓•※°';

/**
 * Jua 가 실제로 그리는 글자.
 * - 노선 띠와 구간 눈썹의 역 이름 (stations.ts 에서 자동으로 가져온다)
 * - 아래 적어 둔 나머지 자리
 */
const JUA_TEXT =
  '이번 역' + // 노선 띠 왼쪽
  '다음' + // 노선 띠 오른쪽
  '도착' + // 마지막 구간에서 "다음" 대신
  '고객지원' + // 고객지원 페이지 눈썹
  '개인정보처리방침' + // 방침 페이지 눈썹
  'ㅎㄷㅇㄱ홍대입구→' + // ⑧ 초성 검색 체험
  '이번역 어디야?'; // 공유 이미지(og.png) 윗줄

async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = `${dir}/${e.name}`;
    if (e.isDirectory()) out.push(...(await walk(p)));
    else if (/\.(astro|ts|tsx|js|mjs|md|css|html)$/.test(e.name)) out.push(p);
  }
  return out;
}

/** 주석은 화면에 그려지지 않으므로 글자 수에서 뺀다 */
const stripComments = (t) =>
  t
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:/])\/\/[^\n]*/g, '$1');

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

const uniq = (s) =>
  [...new Set(s)]
    .filter((c) => c.codePointAt(0) > 31)
    .sort()
    .join('');

/** 두 글꼴에 넣을 글자. 검수 스크립트도 이 함수를 그대로 쓴다. */
export async function charsets() {
  // Pretendard: src/ 전체에서 모은다
  let all = BASE;
  for (const f of await walk('src')) all += stripComments(await readFile(f, 'utf8'));

  // Jua: 역 이름 + 정해진 자리
  const stations = await readFile('src/content/stations.ts', 'utf8');
  const stationNames = [...stations.matchAll(/name:\s*'([^']+)'/g)].map((m) => m[1]).join('');

  return {
    pretendard: uniq(all),
    jua: uniq(JUA_TEXT + stationNames + ' 0123456789'),
  };
}

// 직접 실행했을 때만 글꼴을 만든다
if (!process.argv[1]?.endsWith('make-fonts.mjs')) {
  // 다른 스크립트가 import 한 경우: charsets() 만 내보내고 끝낸다
} else {
  await build();
}

async function build() {
const { pretendard: pretendardChars, jua: juaChars } = await charsets();

await mkdir(OUT, { recursive: true });
const report = [];
for (const [name, out, chars] of [
  ['PretendardVariable.ttf', 'pretendard-subset.woff2', pretendardChars],
  ['Jua-Regular.ttf', 'jua-subset.woff2', juaChars],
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
  report.push(`${out} ${chars.length}자 ${(buf.length / 1024).toFixed(0)}KB`);
}
console.log(report.join(' / '));
}
