// 값 관리 HTML을 만든다: 종류별 값 파일(.json) + viewer.tpl.html → 한 파일. 사용: node values/viewer-build.cjs <내보낼 경로>
const fs = require('fs'), path = require('path');
const dir = __dirname;
const out = process.argv[2];
if (!out) { console.error('사용: node values/viewer-build.cjs <내보낼 경로>'); process.exit(1); }
const data = {};
for (const f of fs.readdirSync(dir).filter(n => n.endsWith('.json') && n !== 'values.json').sort()) {
  data[f.replace(/\.json$/, '')] = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
}
const json = JSON.stringify(data).replace(/</g, '\\u003c');
// 사용처: 부품·모듈·보기·메뉴·틀 폴더에서 값 이름표(⟦값:이름⟧)를 쓴 자리를 모은다 → 이름 → [{file, line}]
const root = path.join(dir, '..');
const usage = {};
// 값 이름 전부(색은 '색-' 붙은 변수 이름과 맨 이름 둘 다)
const NAMES = new Set();
for (const f of Object.keys(data)) for (const g of Object.keys(data[f])) { const o = data[f][g]; if (o && typeof o === 'object') for (const k of Object.keys(o)) if (k[0] !== '_') { NAMES.add(k); if (g === '색') NAMES.add('색-' + k); if (g === '뜻') NAMES.add('뜻-' + k); } }
function scan(d) {
  if (!fs.existsSync(d)) return;
  for (const n of fs.readdirSync(d, { withFileTypes: true })) {
    const f = path.join(d, n.name);
    if (n.isDirectory()) { if (n.name !== 'node_modules' && n.name !== '.git') scan(f); continue; }
    if (!/\.(html|js|cjs|css|json|txt|md)$/.test(n.name)) continue;
    const rel = path.relative(root, f).split(path.sep).join('/');
    fs.readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
      const hit = new Set();
      for (const m of line.matchAll(/⟦값:([^|⟧\/]+)(?:\/(\d+))?/g)) { hit.add(m[1]); if (m[2]) hit.add('투명-' + m[2]); }
      // 부품 CSS · 선언 JSON은 이름표 대신 var(--이름) · "이름"으로 쓴다(대표 261216: 사용처에 부품 · 모듈도 나오게)
      for (const m of line.matchAll(/var\(--([^),\s]+)/g)) if (NAMES.has(m[1])) hit.add(m[1]);
      if (rel.endsWith('.json')) for (const m of line.matchAll(/"([^"]+)"/g)) if (NAMES.has(m[1])) hit.add(m[1]);
      for (const nm of hit) (usage[nm] = usage[nm] || []).push({ file: rel, line: i + 1 });
    });
  }
}
['parts', 'modules', 'views', 'menus', 'shell'].forEach(d => scan(path.join(root, d)));
const usageJson = JSON.stringify(usage).replace(/</g, '\\u003c');
// 틀 층 보기용: 옛 화면에서 떼어 온 틀 모양(shell/old-frame-snapshot.json)이 있으면 같이 싣는다
const frameFile = path.join(root, 'shell', 'old-frame-snapshot.json');
const frameJson = fs.existsSync(frameFile) ? JSON.stringify(JSON.parse(fs.readFileSync(frameFile, 'utf8'))).replace(/</g, '\\u003c') : 'null';
// 모듈 층 보기용: 부품 CSS + 모듈 CSS + 모듈 마크업(자산 자리 풀어서) + 정리표
function readAll(d, ext) { const out = []; if (!fs.existsSync(d)) return out; for (const n of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, n.name); if (n.isDirectory()) out.push(...readAll(f, ext)); else if (n.name.endsWith(ext)) out.push(fs.readFileSync(f, 'utf8')); } return out; }
const assetDir = path.join(root, 'parts', '자산');
const assets = {};
if (fs.existsSync(assetDir)) {
  for (const n of fs.readdirSync(assetDir)) {
    if (n.endsWith('.svg')) assets[n.replace(/\.svg$/, '')] = fs.readFileSync(path.join(assetDir, n), 'utf8').trim();
    if (/\.(webp|png|jpg)$/.test(n)) assets[n.replace(/\.(webp|png|jpg)$/, '')] = 'data:image/' + n.split('.').pop().replace('jpg', 'jpeg') + ';base64,' + fs.readFileSync(path.join(assetDir, n)).toString('base64'); // 사진 자산(예시 그림) — 그림 요소 · 대문 사진
    if (n === '아이콘.json') { const ic = JSON.parse(fs.readFileSync(path.join(assetDir, n), 'utf8')); for (const k in ic) assets['아이콘-' + k] = ic[k]; }
  }
}
// 아이콘은 값(values/아이콘.json)이 원본: 안쪽 도형에 공통 svg 틀(선 굵기 · 둥근 끝)을 씌운다
const ICON_WRAP = inner => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + '</svg>';
const iconFile = path.join(root, 'values', '아이콘.json');
if (fs.existsSync(iconFile)) { const g = JSON.parse(fs.readFileSync(iconFile, 'utf8'))['아이콘'] || {}; for (const k in g) if (k[0] !== '_') assets[k] = ICON_WRAP(g[k]); }
const modDir = path.join(root, 'modules', '입구');
const rd = f => fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '';
const mods = {
  css: readAll(path.join(root, 'parts'), '.css').join('\n') + '\n' + readAll(modDir, '.css').join('\n'),
  js: rd(path.join(modDir, '모듈.js')),
  meta: fs.existsSync(path.join(modDir, '모듈.json')) ? JSON.parse(rd(path.join(modDir, '모듈.json'))) : {},
  data: fs.existsSync(path.join(modDir, '화면.json')) ? JSON.parse(rd(path.join(modDir, '화면.json'))) : {},
  assets,
  parts: fs.existsSync(path.join(root, 'parts', '부품.json')) ? JSON.parse(rd(path.join(root, 'parts', '부품.json'))) : null,
  // 견본 부품: 견본부품.json + 견본부품-<주제>.json(하위 세션이 따로 더한 것) 합침
  seeds: (() => { const P = path.join(root, 'parts'); if (!fs.existsSync(path.join(P, '견본부품.json'))) return null; const base = JSON.parse(rd(path.join(P, '견본부품.json')));
    fs.readdirSync(P).filter(n => /^견본부품-.+\.json$/.test(n)).sort().forEach(n => { const j = JSON.parse(rd(path.join(P, n))); (j.부품 || []).forEach(r => { const i = base.부품.findIndex(x => x.code === r.code && String(x.style) === String(r.style)); if (i >= 0) base.부품[i] = r; else base.부품.push(r); }); (j.지움 || []).forEach(id => { base.지움 = (base.지움 || []).concat([id]); }); }); return base; })(),
  // 모듈 선언: modules/*-모듈.json 모두 합침(틀-모듈 · 표-모듈 …)
  frameMods: { 모듈: fs.readdirSync(path.join(root, 'modules')).filter(n => /-모듈\.json$/.test(n)).sort().flatMap(n => JSON.parse(rd(path.join(root, 'modules', n))).모듈 || []) },
  table: fs.existsSync(path.join(root, 'modules', '정리-입구.json')) ? JSON.parse(rd(path.join(root, 'modules', '정리-입구.json'))) : null
};
const modsJson = JSON.stringify(mods).replace(/</g, '\\u003c');
const tpl = fs.readFileSync(path.join(dir, 'viewer.tpl.html'), 'utf8');
let sha = ''; try { sha = require('child_process').execSync('git rev-parse --short HEAD', { cwd: root }).toString().trim(); } catch (e) {}
const buildTag = sha + ' · ' + new Date().toISOString().slice(0, 16).replace('T', ' ');
fs.writeFileSync(out, tpl.replace('/*BUILD*/', () => buildTag).replace('/*DATA*/', () => json).replace('/*USAGE*/', () => usageJson).replace('/*FRAME*/', () => frameJson).replace('/*MODS*/', () => modsJson));
console.log('사용처 찾은 이름', Object.keys(usage).length + '개');
console.log('만듦:', out, Math.round(fs.statSync(out).size / 1024) + 'KB');
