// 색 격자 채우기: 색 종류 10 × 단계 1~9. 이미 있는 값은 그대로 두고, 빠진 칸만 같은 색 계열에서 밝기만 맞춰 만든다.
// 사용: node values/color-ramp.cjs [--write]   (쓰지 않으면 어떤 칸을 채울지만 보여 줌)
const fs = require('fs'), path = require('path');
const file = path.join(__dirname, '색.json');
const data = JSON.parse(fs.readFileSync(file, 'utf8'));
const HUES = ['회색', '파랑', '빨강', '주황', '노랑', '초록', '청록', '보라', '분홍', '갈색'];
const STEPS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
// 밝기(OKLab L)와 진하기 곡선: 단계 1(가장 연함) → 9(가장 진함)
const L_STEP = [0.975, 0.94, 0.89, 0.80, 0.68, 0.57, 0.47, 0.37, 0.27];
const C_PROF = [0.10, 0.22, 0.42, 0.68, 0.90, 1.00, 0.95, 0.80, 0.60];
// 새로 만드는 색 종류(처음부터 만든다): 색상 각도 h, 가장 진한 채도 c
const NEW_HUES = { '분홍': { h: 5, c: 0.17 }, '갈색': { h: 60, c: 0.075 } };

const lin = v => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
const gam = v => (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
function hex2lab(hex) {
  const r = lin(parseInt(hex.slice(1, 3), 16) / 255), g = lin(parseInt(hex.slice(3, 5), 16) / 255), b = lin(parseInt(hex.slice(5, 7), 16) / 255);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { L, C: Math.hypot(A, B), h: (Math.atan2(B, A) * 180 / Math.PI + 360) % 360 };
}
function lch2rgb(L, C, h) {
  const a = C * Math.cos(h * Math.PI / 180), b = C * Math.sin(h * Math.PI / 180);
  const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3);
  const m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3);
  const s = Math.pow(L - 0.0894841775 * a - 1.291485548 * b, 3);
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}
function toHex(L, C, h) { // 색 영역 밖이면 채도를 줄여서 맞춘다
  let c = C, rgb;
  for (let i = 0; i < 40; i++) { rgb = lch2rgb(L, c, h); if (rgb.every(v => v >= -0.0005 && v <= 1.0005)) break; c *= 0.93; }
  return '#' + rgb.map(v => Math.round(Math.min(1, Math.max(0, gam(Math.min(1, Math.max(0, v))))) * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
}
const have = {}; // 색 종류 → 단계 → 값
for (const k of Object.keys(data['색'])) { const m = k.match(/^(.+)-([1-9])$/); if (m && HUES.includes(m[1])) (have[m[1]] = have[m[1]] || {})[m[2]] = data['색'][k]; }
const added = [];
for (const hue of HUES) {
  const ex = have[hue] || {};
  let h, cpeak;
  if (NEW_HUES[hue]) { h = NEW_HUES[hue].h; cpeak = NEW_HUES[hue].c; }
  else { // 이 색이 이미 가진 값에서 색상 각도와 가장 진한 채도를 읽는다(무채색 값은 각도에서 뺀다)
    const labs = Object.values(ex).map(hex2lab); const col = labs.filter(x => x.C > 0.02);
    h = col.length ? col.reduce((s, x) => s + x.h, 0) / col.length : 90;
    cpeak = Math.max(...labs.map((x, i) => x.C / Math.max(0.1, C_PROF[STEPS.indexOf(+Object.keys(ex)[i])] || 1)), 0.02);
  }
  for (const s of STEPS) {
    if (ex[s]) continue;
    const i = s - 1; const hex = toHex(L_STEP[i], cpeak * C_PROF[i], h);
    added.push(hue + '-' + s + ' ' + hex); data['색'][hue + '-' + s] = hex;
  }
}
console.log('채울 칸 ' + added.length + '개'); console.log(added.join('\n'));
if (process.argv.includes('--write')) {
  // 정렬: 색 종류 순서 × 단계, 그 뒤 나머지(옛 별칭 등)는 원래 순서
  const out = {}; const rest = Object.keys(data['색']).filter(k => !HUES.some(hh => new RegExp('^' + hh + '-[1-9]$').test(k)));
  for (const hue of HUES) for (const s of STEPS) { const k = hue + '-' + s; if (k in data['색']) out[k] = data['색'][k]; }
  for (const k of rest) out[k] = data['색'][k];
  data['색'] = out; fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n'); console.log('색.json에 썼습니다');
}
