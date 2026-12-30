/**
 * site.config.ts 의 ADMOB_PUBLISHER_ID 로 public/app-ads.txt 를 만든다.
 * 값이 비어 있으면 파일을 만들지 않는다(있던 파일은 지운다).
 * 형식이 틀리면 빌드를 실패시킨다.
 */
import { readFile, writeFile, unlink } from 'node:fs/promises';
import { existsSync } from 'node:fs';

const OUT = 'public/app-ads.txt';
const cfg = await readFile('src/site.config.ts', 'utf8');
const m = cfg.match(/ADMOB_PUBLISHER_ID:\s*string\s*\|\s*Blank\s*=\s*'([^']*)'/);
if (!m) {
  console.error('site.config.ts 에서 ADMOB_PUBLISHER_ID 를 읽지 못했습니다.');
  process.exit(1);
}
const id = m[1].trim();

if (!id) {
  if (existsSync(OUT)) await unlink(OUT);
  console.log('app-ads.txt: ADMOB_PUBLISHER_ID 가 비어 있어 만들지 않았습니다.');
  process.exit(0);
}

// pub- + 숫자 16자리만 통과. ca-app-pub-…~… (앱 ID), ca-app-pub-…/… (광고 단위 ID) 를 거른다.
if (!/^pub-\d{16}$/.test(id)) {
  console.error(
    `app-ads.txt: ADMOB_PUBLISHER_ID 형식이 올바르지 않습니다 -> "${id}"\n` +
      '  · "pub-" 뒤에 숫자 16자리여야 합니다. 예: pub-1234567890123456\n' +
      '  · ca-app-pub-…~…(앱 ID), ca-app-pub-…/…(광고 단위 ID) 는 여기에 넣는 값이 아닙니다.\n' +
      '  · AdMob 콘솔 > 설정 > 계정 정보 의 "게시자 ID" 를 넣으세요.'
  );
  process.exit(1);
}

await writeFile(OUT, `google.com, ${id}, DIRECT, f08c47fec0942fa0\n`, 'utf8');
console.log(`app-ads.txt 생성: google.com, ${id}, DIRECT, f08c47fec0942fa0`);
