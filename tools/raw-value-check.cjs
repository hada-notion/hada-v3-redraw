// 부품·모듈 층에 직접 쓴 값(색 hex · px · rgba · 숫자 글자 크기/굵기 · z-index · 숫자 시간 …)이 있는지 검사한다.
// 값 이름 var(--…)만 허용. 자산(parts/자산)과 svg 속성은 검사하지 않는다. 사용: node tools/raw-value-check.cjs
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const dirs = ['parts', 'modules', 'views', 'menus', 'shell'];
const RULES = [
  ['색 hex', /#[0-9a-fA-F]{3,8}\b/],
  ['rgb/rgba/hsl', /\b(rgba?|hsla?)\(/],
  ['px 숫자', /(?<![\w-])-?\d*\.?\d+px\b/],
  ['em/rem/vh/vw 숫자', /(?<![\w-])\d*\.?\d+(em|rem|vh|vw)\b/],
  ['초/밀리초 숫자', /(?<![\w-])\d*\.?\d+m?s\b/],
  ['font-size 숫자', /font-size\s*:\s*\d/],
  ['font-weight 숫자', /font-weight\s*:\s*\d/],
  ['z-index 숫자', /z-index\s*:\s*\d/],
  ['line-height 숫자', /line-height\s*:\s*\d/],
  ['인라인 style', /\sstyle\s*=/]
];
let bad = 0, files = 0;
function scan(d) {
  if (!fs.existsSync(d)) return;
  for (const n of fs.readdirSync(d, { withFileTypes: true })) {
    const f = path.join(d, n.name);
    if (n.isDirectory()) { if (n.name !== '자산' && n.name !== 'node_modules') scan(f); continue; }
    if (!/\.(css|html|js)$/.test(n.name)) continue;
    files++;
    const rel = path.relative(root, f);
    fs.readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
      const code = line.replace(/\/\*.*?\*\//g, '').replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/\{\{자산:[^}]*\}\}/g, '');
      for (const [name, re] of RULES) if (re.test(code)) { bad++; console.log('✗ ' + rel + ':' + (i + 1) + '  ' + name + '  ' + line.trim().slice(0, 100)); }
    });
  }
}
dirs.forEach(d => scan(path.join(root, d)));
console.log(bad ? ('✗ 직접 쓴 값 ' + bad + '곳 (' + files + '개 파일)') : ('직접 쓴 값 0 (' + files + '개 파일 검사)'));
process.exit(bad ? 1 : 0);
