// 실행: node scripts/fetch-assets.mjs   (Node 20 이상, 먼저 npm i -D sharp)
import { mkdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const APP_ID = '6844563358';
const CDN = 'https://is1-ssl.mzstatic.com/image/thumb/';
const RAW = 'assets/raw';      // 원본 보관 (수정 금지)
const UI = 'src/assets/ui';    // 사이트에서 쓰는 조각

const ICON = CDN + 'PurpleSource221/v4/03/51/50/03515018-1199-5d41-786a-bc58bbb37894/Placeholder.mill/1024x1024bb.png';
const SHOTS = {
  '01_lock_screen': 'PurpleSource221/v4/6d/09/1c/6d091c04-a5eb-d02e-e7b2-b639b1e9af33/01_lock_screen.png',
  '02_arrival_notification': 'PurpleSource221/v4/26/e7/5c/26e75c7b-1154-236f-e365-354e4152203b/02_arrival_notification.png',
  '03_auto_train_selection': 'PurpleSource211/v4/66/c4/a1/66c4a164-97f3-12e3-f308-66183a7dde36/03_auto_train_selection.png',
  '04_auto_transfer': 'PurpleSource211/v4/73/a5/77/73a577c5-e2a4-a2fa-3f90-c7dd4aef0a34/04_auto_transfer.png',
  '05_realtime_train': 'PurpleSource211/v4/dd/0c/a2/dd0ca2ad-6012-9a6f-e5fc-dffe6697f2e3/05_realtime_train.png',
  '06_apple_watch': 'PurpleSource221/v4/ea/b0/63/eab06321-7e40-73b8-3ee1-9ad4d35bcb38/06_apple_watch.png',
};
const SIZE = { width: 1206, height: 2622 };   // 아래 좌표의 기준 크기

// 이름: [원본, x, y, 너비, 높이]
const CROPS = {
  'lock-clock':       ['01_lock_screen', 66, 749, 1074, 428],
  'lock-moving':      ['01_lock_screen', 66, 1284, 1074, 420],
  'lock-arriving':    ['01_lock_screen', 66, 1874, 1074, 420],
  'alert-before':     ['02_arrival_notification', 102, 571, 617, 926],
  'alert-before-watch': ['02_arrival_notification', 812, 571, 292, 354],
  'alert-arrive':     ['02_arrival_notification', 102, 1626, 617, 924],
  'alert-arrive-watch': ['02_arrival_notification', 812, 1626, 292, 354],
  'pick-searching':   ['03_auto_train_selection', 66, 653, 1074, 838],
  'pick-selected':    ['03_auto_train_selection', 66, 1671, 1074, 790],
  'transfer-before':  ['04_auto_transfer', 138, 566, 928, 619],
  'transfer-card':    ['04_auto_transfer', 138, 1333, 928, 520],
  'transfer-after':   ['04_auto_transfer', 138, 1873, 928, 665],
  'live-train':       ['05_realtime_train', 106, 570, 994, 534],
  'live-step1':       ['05_realtime_train', 106, 1203, 994, 351],
  'live-step2':       ['05_realtime_train', 106, 1695, 994, 351],
  'live-step3':       ['05_realtime_train', 106, 2187, 994, 351],
  'watch-main':       ['06_apple_watch', 200, 692, 806, 984],
  'watch-before':     ['06_apple_watch', 70, 1864, 472, 574],
  'watch-arrive':     ['06_apple_watch', 664, 1864, 472, 574],
};

async function get(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

// 스토어 이미지가 교체되면 위 주소가 죽을 수 있어, 그때만 Apple 공식 조회 API로 새 주소를 찾는다
let lookup;
async function fromStore(name) {
  lookup ??= JSON.parse(await get(`https://itunes.apple.com/lookup?id=${APP_ID}&country=kr`)).results?.[0] ?? {};
  const url = name === 'icon'
    ? lookup.artworkUrl512
    : lookup.screenshotUrls?.find((u) => u.includes(`/${name}.png/`));
  if (!url) throw new Error('스토어에도 같은 이름의 이미지가 없음');
  return get(url.replace(/\/[^/]+$/, name === 'icon' ? '/1024x1024bb.png' : '/1320x2868bb.png'));
}

const problems = [];
async function fetchImage(name, url) {
  try { return await get(url); } catch (first) {
    try { return await fromStore(name); } catch (second) {
      problems.push(`${name}: ${first.message} / ${second.message}`);
      return null;
    }
  }
}

await mkdir(RAW, { recursive: true });
await mkdir(UI, { recursive: true });

const icon = await fetchImage('icon', ICON);
if (icon) await writeFile(`${RAW}/icon.png`, icon);

const shots = {};
for (const [name, path] of Object.entries(SHOTS)) {
  const buf = await fetchImage(name, `${CDN}${path}/1320x2868bb.png`);
  if (!buf) continue;
  await writeFile(`${RAW}/${name}.png`, buf);
  const { width, height } = await sharp(buf).metadata();
  if (width !== SIZE.width || height !== SIZE.height) {
    problems.push(`${name}: 크기가 ${width}x${height}로 바뀜. 좌표를 새로 재야 함`);
    continue;
  }
  shots[name] = buf;
}

let made = 0;
for (const [name, [shot, left, top, width, height]] of Object.entries(CROPS)) {
  if (!shots[shot]) continue;
  await sharp(shots[shot]).extract({ left, top, width, height }).png().toFile(`${UI}/${name}.png`);
  made++;
}

console.log(`원본 ${Object.keys(shots).length}/6장, 아이콘 ${icon ? 1 : 0}/1장, 조각 ${made}/${Object.keys(CROPS).length}장`);
if (problems.length) {
  console.error('확인 필요:\n- ' + problems.join('\n- '));
  process.exitCode = 1;
}
