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
function scan(d) {
  if (!fs.existsSync(d)) return;
  for (const n of fs.readdirSync(d, { withFileTypes: true })) {
    const f = path.join(d, n.name);
    if (n.isDirectory()) { if (n.name !== 'node_modules' && n.name !== '.git') scan(f); continue; }
    if (!/\.(html|js|cjs|css|json|txt|md)$/.test(n.name)) continue;
    const rel = path.relative(root, f).split(path.sep).join('/');
    fs.readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
      for (const m of line.matchAll(/⟦값:([^|⟧\/]+)(?:\/(\d+))?/g)) { for (const nm of [m[1], m[2] ? '투명-' + m[2] : null]) if (nm) (usage[nm] = usage[nm] || []).push({ file: rel, line: i + 1 }); }
    });
  }
}
['parts', 'modules', 'views', 'menus', 'shell'].forEach(d => scan(path.join(root, d)));
const usageJson = JSON.stringify(usage).replace(/</g, '\\u003c');
// 틀 층 보기용: 옛 화면에서 떼어 온 틀 모양(shell/old-frame-snapshot.json)이 있으면 같이 싣는다
const frameFile = path.join(root, 'shell', 'old-frame-snapshot.json');
const frameJson = fs.existsSync(frameFile) ? JSON.stringify(JSON.parse(fs.readFileSync(frameFile, 'utf8'))).replace(/</g, '\\u003c') : 'null';
const tpl = fs.readFileSync(path.join(dir, 'viewer.tpl.html'), 'utf8');
fs.writeFileSync(out, tpl.replace('/*DATA*/', () => json).replace('/*USAGE*/', () => usageJson).replace('/*FRAME*/', () => frameJson));
console.log('사용처 찾은 이름', Object.keys(usage).length + '개');
console.log('만듦:', out, Math.round(fs.statSync(out).size / 1024) + 'KB');
