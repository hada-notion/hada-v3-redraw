// 값 파일(종류별 .json)을 한 덩어리로 합친다. 사용: node values/build.cjs [--check]
const fs = require('fs'), path = require('path');
const dir = __dirname;
const out = {};
for (const f of fs.readdirSync(dir).filter(n => n.endsWith('.json') && n !== 'values.json').sort()) {
  const o = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  for (const k of Object.keys(o)) {
    if (k in out) { console.error('✗ 같은 묶음이 두 파일에 있음:', k, f); process.exit(1); }
    out[k] = o[k];
  }
}
const text = JSON.stringify(out, null, 2) + '\n';
const target = path.join(dir, 'values.json');
if (process.argv.includes('--check')) {
  const now = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : '';
  if (now !== text) { console.error('✗ values.json이 종류별 파일과 다름 — node values/build.cjs'); process.exit(1); }
  console.log('모두 맞음 (묶음 ' + Object.keys(out).length + '개)');
} else { fs.writeFileSync(target, text); console.log('values.json 만듦 (묶음 ' + Object.keys(out).length + '개)'); }
