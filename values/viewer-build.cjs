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
const tpl = fs.readFileSync(path.join(dir, 'viewer.tpl.html'), 'utf8');
fs.writeFileSync(out, tpl.replace('/*DATA*/', () => json));
console.log('만듦:', out, Math.round(fs.statSync(out).size / 1024) + 'KB');
