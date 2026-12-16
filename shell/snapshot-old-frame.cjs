// 옛 저장소(hada-v3-design) 앱 화면의 '틀' 모양(사이드 · 상단 바 · 제목 줄 · 탭 줄 · 채팅 띠)을 그림 한 장으로 저장한다.
// 보기용 참고이며 그대로 쓰는 코드가 아니다(틀 코드는 shell/에서 새로 만든다). 본문 자리는 보는 쪽에서 덮어 비운다.
// 사용: 옛 저장소 docs를 http로 띄운 뒤(예: python3 -m http.server 5188 --directory docs)
//   node shell/snapshot-old-frame.cjs "http://localhost:5188/app/stu.html?srv=0&demo=1" shell/old-frame-snapshot.json
const { chromium } = require('playwright');
const fs = require('fs');
const [url, out] = [process.argv[2], process.argv[3]];
if (!url || !out) { console.error('사용: node shell/snapshot-old-frame.cjs <앱 주소> <내보낼 json>'); process.exit(1); }
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  await p.goto(url, { waitUntil: 'load' }); await p.waitForTimeout(2500);
  const png = await p.screenshot({ type: 'png' });
  // 구역 표지(1440x900 기준 좌표) — 보기용 이름표
  const regions = [
    { n: '학원 칸', x: 0, y: 0, w: 281, h: 56 }, { n: '상단 바', x: 281, y: 0, w: 1159, h: 56 },
    { n: '사이드(아이콘 줄)', x: 0, y: 56, w: 80, h: 844 }, { n: '서브 메뉴', x: 80, y: 56, w: 201, h: 844 },
    { n: '제목 줄', x: 281, y: 56, w: 1095, h: 78 }, { n: '탭 줄', x: 281, y: 134, w: 1095, h: 56 },
    { n: '본문', x: 281, y: 190, w: 1095, h: 710 }, { n: '채팅 띠', x: 1376, y: 56, w: 64, h: 844 }
  ];
  const json = { from: '옛 저장소 앱 화면(1440x900)', w: 1440, h: 900, main: { x: 281, y: 190, w: 1095, h: 710 }, regions, png: 'data:image/png;base64,' + png.toString('base64') };
  fs.writeFileSync(out, JSON.stringify(json) + '\n');
  console.log('저장:', out, Math.round(fs.statSync(out).size / 1024) + 'KB');
  await b.close();
})();
