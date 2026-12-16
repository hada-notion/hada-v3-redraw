// 옛 저장소(hada-v3-design) 앱의 입구·틀 화면 세 장(로그인 · 관 고르기 · 기본 틀)을 그림으로 저장한다(1440x900, 2배 선명).
// 보기용 참고이며 그대로 쓰는 코드가 아니다(틀 코드는 shell/에서 새로 만든다).
// 사용: 옛 저장소 docs를 http로 띄운 뒤(예: python3 -m http.server 5188 --directory docs)
//   node shell/snapshot-old-frame.cjs http://localhost:5188 shell/old-frame-snapshot.json
const { chromium } = require('playwright');
const fs = require('fs');
const [base, out] = [process.argv[2], process.argv[3]];
if (!base || !out) { console.error('사용: node shell/snapshot-old-frame.cjs <옛 docs 주소> <내보낼 json>'); process.exit(1); }
// 사진이 큰 화면은 jpeg로(용량), 나머지는 png
const shot = async (p, jpeg) => jpeg ? 'data:image/jpeg;base64,' + (await p.screenshot({ type: 'jpeg', quality: 82 })).toString('base64') : 'data:image/png;base64,' + (await p.screenshot({ type: 'png' })).toString('base64');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  const screens = [];
  // 1) 로그인: 입구 첫 화면
  await p.goto(base + '/index.html', { waitUntil: 'load' }); await p.waitForTimeout(1800);
  screens.push({ id: '로그인', file: 'index.html', png: await shot(p), regions: [
    { n: '소개 판', x: 0, y: 0, w: 720, h: 900 }, { n: '입구 판', x: 720, y: 0, w: 720, h: 900 }, { n: '로그인 칸', x: 890, y: 400, w: 380, h: 135 }
  ] });
  // 2) 관 고르기: 로그인 단추를 누른 뒤 화면(예시 데이터는 2관)
  await p.click('text=Google 계정으로 계속하기'); await p.waitForTimeout(1800);
  screens.push({ id: '관 고르기', file: 'index.html (로그인 뒤)', png: await shot(p, true), regions: [
    { n: '관 사진 판', x: 0, y: 0, w: 720, h: 900 }, { n: '상단 줄', x: 720, y: 0, w: 720, h: 56 }, { n: '관 선택 칸', x: 860, y: 355, w: 440, h: 255 }
  ] });
  // 3) 기본 틀: 본문 · 보조창 자리가 비어 있는 틀 화면
  await p.goto(base + '/app/frame.html?srv=0&demo=1', { waitUntil: 'load' }); await p.waitForTimeout(1800);
  screens.push({ id: '기본 틀', file: 'app/frame.html', png: await shot(p), regions: [
    { n: '학원 칸', x: 0, y: 0, w: 281, h: 56 }, { n: '상단 바', x: 281, y: 0, w: 1159, h: 56 },
    { n: '사이드(아이콘 줄)', x: 0, y: 56, w: 80, h: 844 }, { n: '서브 메뉴', x: 80, y: 56, w: 201, h: 844 },
    { n: '제목 줄', x: 281, y: 56, w: 1095, h: 78 }, { n: '탭 줄 · 도구 줄', x: 281, y: 134, w: 1095, h: 56 },
    { n: '본문', x: 281, y: 190, w: 716, h: 710 }, { n: '보조창', x: 997, y: 190, w: 379, h: 710 }, { n: '채팅 띠', x: 1376, y: 56, w: 64, h: 844 }
  ] });
  screens.forEach(s => { s.w = 1440; s.h = 900; });
  fs.writeFileSync(out, JSON.stringify({ from: '옛 저장소 앱(1440x900)', screens }) + '\n');
  console.log('저장:', out, Math.round(fs.statSync(out).size / 1024) + 'KB', screens.map(s => s.id).join(' · '));
  await b.close();
})();
