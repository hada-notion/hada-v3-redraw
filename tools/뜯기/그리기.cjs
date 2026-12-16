// 보기 선언 그리기: node 그리기.cjs <글자> [보기코드…]
//  <글자>-보기.json 의 보기마다 모듈(*-모듈.json) · 부품(견본부품.json + *-부품.json)을 풀어
//  실제 부품 그리기(docs/index.html 의 nodeHtml · boxDecls · flexCss · tokenMap · userPartCss)로 그린다.
//  모듈 · 묶음 · 반복 배치만 여기서 다시 짠다(방향 · 간격 · 정렬 · 크기 · 반복 · 열맞춤 · 최소높이/폭/최대높이 → var(--이름)).
//  내는 것: gen/<글자>-<보기>.html, <글자>-그림[-보기].png, <글자>-비교[-보기].png (첫 보기는 꼬리 없음)
//  보기 레코드의 "비교":{"원본":"그림.png","자르기":[x0,y0,x1,y1]} 이 있으면 그 크기로 그리고 왼쪽에 원본을 붙인다.
//  보기 노드의 "칸":"타이틀|본문|보조창" = 틀 겉 상자 대역(틀 몫, 값 이름으로만 그림).
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const DIR = __dirname, L = process.argv[2], ONLY = process.argv.slice(3);
if (!L) { console.log('쓰는 법: node 그리기.cjs <글자> [보기코드…]'); process.exit(1); }
const REDRAW = path.resolve(__dirname, '../..');
const rd = f => JSON.parse(fs.readFileSync(f, 'utf8'));

// 부품: 견본부품 + views 의 *-부품.json (같은 code-style 이면 바꿔 끼움 = 고침)
const parts = {};
rd(path.join(REDRAW, 'parts/견본부품.json')).부품.forEach(r => parts[r.code + '-' + r.style] = r);
fs.readdirSync(DIR).filter(f => /-부품\.json$/.test(f) && f !== '새부품.json').forEach(f =>
  (rd(path.join(DIR, f)).부품 || []).forEach(r => parts[r.code + '-' + r.style] = r));
// 모듈: views 의 *-모듈.json 모두
const mods = {};
fs.readdirSync(path.join(REDRAW,'modules')).filter(f => /-모듈\.json$/.test(f)).forEach(f => (rd(path.join(REDRAW,'modules',f)).모듈 || []).forEach(m => mods[m.코드] = m));
fs.readdirSync(path.join(REDRAW,'parts')).filter(f => /^견본부품-.+\.json$/.test(f)).forEach(f => (rd(path.join(REDRAW,'parts',f)).부품 || []).forEach(r => parts[r.code + '-' + r.style] = r));
fs.readdirSync(DIR).filter(f => /-모듈\.json$/.test(f)).forEach(f => (rd(path.join(DIR, f)).모듈 || []).forEach(m => mods[m.코드] = m));
const views = rd(path.join(DIR, L + '-보기.json')).보기.filter(v => !ONLY.length || ONLY.includes(v.코드));

// 부품 그리기 함수를 꺼내 쓰도록 만든 페이지 사본(저장소는 건드리지 않음)
const GEN = path.join(DIR, 'gen'); fs.mkdirSync(GEN, { recursive: true });
const viewerCopy = path.join(GEN, '_viewer.html');
{
  let s = fs.readFileSync(path.join(REDRAW, 'docs/index.html'), 'utf8');
  const end = s.lastIndexOf('\n})();\n</script>');
  if (end < 0) throw new Error('docs/index.html 끝 모양이 다름');
  const hook = '\nwindow.__R={nodeHtml:nodeHtml,boxDecls:boxDecls,flexCss:flexCss,tokenMap:tokenMap,familyClass:familyClass,styleClass:styleClass,userPartCss:userPartCss,css:function(){return MODS.css;},setParts:function(a){USERPARTS=a;}};';
  fs.writeFileSync(viewerCopy, s.slice(0, end) + hook + s.slice(end));
}

// ---------- 페이지 안에서 도는 배치 그리기 ----------
function layoutInPage(arg) {
  const R = window.__R, P = arg.parts, M = arg.mods;
  R.setParts(Object.values(P));
  const V = x => 'var(--' + x + ')';
  const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const warn = [];
  // 가로 줄 안에서 숨은 것(올렸을 때만 보이는 단추 등)은 폭만 차지하고 높이는 0 — 열은 그대로, 줄 높이는 안 늘림
  const HIDE = 'visibility:hidden;height:0;min-height:0;overflow:hidden;padding-top:0;padding-bottom:0;';
  const H = { '왼쪽': 'flex-start', '가운데': 'center', '오른쪽': 'flex-end', '양끝': 'space-between' }, VV = { '위': 'flex-start', '가운데': 'center', '아래': 'flex-end' };
  // 줄 값 찾기(안쪽 줄 → 바깥 줄)
  const look = (ctx, k) => {
    if (k === '칸 id') { let col = null, dat = null; for (let c = ctx; c; c = c.up) { if (c.row && c.row.키 !== undefined && !col) col = c.row; else if (c.row && col) { dat = c.row; break; } } return col && dat ? dat.id + '.' + col.키 : undefined; }   // 칸 id = 줄 id.열 키(엔진이 이어 줌)
    for (let c = ctx; c; c = c.up) if (c.row && k in c.row) return c.row[k]; return undefined; };
  const rowsOf = (n, ctx) => { const r = n.반복; let rows = ctx.over && r.자리 in ctx.over ? ctx.over[r.자리] : (r.예시 != null ? r.예시 : look(ctx, r.자리)); rows = rows || [];
    if (r.최대) rows = rows.slice(0, r.최대);
    return rows.map(x => { if (x && typeof x === 'object' && !Array.isArray(x)) return x; const a = Array.isArray(x) ? x : [x]; const o = {}; (r.칸 || []).forEach((k, i) => o[k] = a[i]); return o; }); };
  const shown1 = (b, n, ctx) => { if (!b) return true;
    if (b.조건 === '상태') return [].concat(b.값).some(x => (ctx.states || []).includes(x) || look(ctx, '상태') === x);
    if (b.조건 === '올림') return !!(b.상태 && (ctx.states || []).includes(b.상태)); // 올렸을 때만 보임 — 그림은 올리지 않은 모양(고른 줄 상태면 늘 보임)
    if (b.조건 === '값 있음') { let v = look(ctx, b.값); if (v === undefined && ctx.over && b.값 in ctx.over) v = ctx.over[b.값]; if (v === undefined && n.자리 && n.자리[b.값]) v = n.자리[b.값].예시; return v != null && v !== '' && !(Array.isArray(v) && !v.length); }
    return true; };
  const shown = (n, ctx) => { const b = n.보임; if (!b) return true; return (Array.isArray(b) ? b : [b]).every(x => shown1(x, n, ctx)); };
  const sizeCss = (n, pdir) => { let s = '';
    if (n.크기 === '채움') s += 'flex:1 1 0;' + (pdir === '가로' ? 'min-width:0;' : 'min-height:0;') + (pdir === '세로' ? 'align-self:stretch;' : '');
    if (n.크기 === '내용만큼') s += 'flex:none;';
    if (n.폭) s += 'width:' + V(n.폭) + ';flex:none;';
    if (n.최소높이) s += 'min-height:' + V(n.최소높이) + ';';
    if (n['칸 차지']) { const cs = n['칸 차지']; if (cs.폭) s += 'grid-column:span ' + Math.max(1, Math.min(4, Number(cs.폭) || 1)) + ';'; if (cs.높이) s += 'height:' + V(cs.높이) + ';'; }
    if (n.최대높이) s += 'max-height:' + V(n.최대높이) + ';overflow:auto;';
    if (n.비율) s += 'aspect-ratio:' + ({ '16:9': '16 / 9', '3:4': '3 / 4' }[n.비율] || 'auto') + ';';   /* 엔진 비율 */
    if (n.겹침 && n.겹침.자리) { const gd = n.겹침.거리 ? V(n.겹침.거리) : '0', gp = { '왼쪽 위': ['top', 'left'], '오른쪽 위': ['top', 'right'], '왼쪽 아래': ['bottom', 'left'], '오른쪽 아래': ['bottom', 'right'], '가운데': null }[n.겹침.자리]; s += 'position:absolute;z-index:2;' + (gp ? gp[0] + ':' + gd + ';' + gp[1] + ':' + gd + ';' : 'top:50%;left:50%;transform:translate(-50%,-50%);'); }   /* 엔진 겹침 */
    return s; };
  const boxCss = n => { // 묶음 배치
    let s;
    if (n.방향 === '격자') s = 'display:grid;grid-template-columns:' + (n['최소 폭'] ? 'repeat(auto-fill,minmax(' + V(n['최소 폭']) + ',1fr))' : 'repeat(' + (n.열 || 2) + ',minmax(0,1fr))') + ';' + (n.간격 ? 'gap:' + V(n.간격) + ';' : '');
    else { s = 'display:flex;flex-direction:' + (n.방향 === '가로' ? 'row' : 'column') + ';' + (n.간격 ? 'gap:' + V(n.간격) + ';' : '');
      const h = H[n['가로 정렬']], v = VV[n['세로 정렬']];
      if (n.방향 === '가로') { if (h) s += 'justify-content:' + h + ';'; if (v) s += 'align-items:' + v + ';'; }
      else { if (h && h !== 'space-between') s += 'align-items:' + h + ';'; if (v) s += 'justify-content:' + v + ';'; } }
    if ((n.안 || []).some(c => c && c.겹침)) s += 'position:relative;';
    return s; };
  const fill = (node, slots) => { // 받음 자리 채우기(복사본에)
    const rootExtra = {};
    const w = (x, isRoot) => { if (!x) return;
      if (typeof x.받음 === 'string' && x.받음 in slots) { if (x.type === '아이콘') x.이름 = slots[x.받음]; else x.글 = slots[x.받음]; }
      if (x.값 && x.값.받음) Object.entries(x.값.받음).forEach(([prop, sl]) => { if (sl in slots) x.값[prop] = slots[sl]; });
      (x.안 || []).forEach(c => w(c, false)); };
    w(node, true); return rootExtra; };
  const fw = (n, ctx) => n.폭 === '@열' ? Object.assign({}, n, { 폭: look(ctx, '폭') || '열폭-기본' }) : n;   // 열 폭(@열) = 열 선언의 폭
  function part(n, ctx, pdir) {
    n = fw(n, ctx);
    let code = n.코드; { const ck = look(ctx, '종류'); if (n.종류별 && ck in n.종류별) code = n.종류별[ck]; }   // 종류별 = 열 종류에 따라 칸 부품
    if (n.고름코드 && (look(ctx, '상태') === '고름' || (n.고름조건 && ctx.sel && (ctx.sel[n.고름조건.상태] || []).map(String).includes(String(look(ctx, n.고름조건.칸)))))) code = n.고름코드;
    const rec0 = P[code]; if (!rec0) { warn.push('부품 없음 ' + code); return '<div style="border:1px dashed red">' + esc(code) + '</div>'; }
    const rec = JSON.parse(JSON.stringify(rec0));
    const slots = {};
    // 칸 값 = 줄 자료에서 이 열(키)의 값(열 반복 줄 = '키'가 든 줄, 줄 자료 = 그 바깥 줄). 여럿이면 자리 이름(또는 칸)으로 꺼냄
    const cellOf = () => { let col = null, dat = null; for (let c = ctx; c; c = c.up) { if (c.row && c.row.키 !== undefined && !col) col = c.row; else if (c.row && col && !dat) { dat = c.row; break; } } if (!col || !dat) return undefined; const cv = dat[col.키]; const op = (col.옵션 || {})[cv]; return { cv, op }; };
    Object.entries(n.자리 || {}).forEach(([k, s]) => { let v = s.출처 === '목록 항목' && s.칸 ? look(ctx, s.칸) : undefined;
      if (v === undefined && s.출처 === '칸 값') { const q = cellOf(); if (q) { let cv = q.cv; if (cv && typeof cv === 'object' && !Array.isArray(cv)) cv = cv[s.칸 || k]; else if (Array.isArray(cv)) cv = cv[0]; if (s.변환 === '옵션 바탕') v = q.op && q.op.바탕; else if (s.변환 === '옵션 글자') v = q.op && q.op.글자; else if (s.변환 === '옵션 점') v = q.op && q.op.점; else if (s.칸 && s.칸 !== k && q.cv && typeof q.cv === 'object') v = q.cv[s.칸]; else v = cv == null ? undefined : String(cv); } } if (v === undefined) v = s.예시; if (v !== undefined) slots[k] = v; });
    fill(rec.노드, slots);
    let extra = '';
    if (rec.값 && rec.값.받음) { const o = {}; Object.entries(rec.값.받음).forEach(([prop, sl]) => { if (sl in slots) o[prop] = slots[sl]; }); if (Object.keys(o).length) extra = R.boxDecls(o); }
    extra += sizeCss(n, pdir);
    if (slots['폭 비율'] != null && slots['폭 비율'] !== '') extra += 'width:' + Math.max(0, Math.min(100, Number(slots['폭 비율']) || 0)) + '%;flex:none;'; // 막대 비율(엔진과 같음)
    if (!shown(n, ctx)) extra += (pdir === '가로' || n.폭) && n.보임.조건 !== '값 있음' ? HIDE : 'display:none;';
    let h = R.nodeHtml(rec.노드, [], true, rec, R.familyClass(rec.code));
    h = h.replace(/^<div class="([^"]*)"/, '<div class="$1" data-부품="' + code + '"');
    if (extra) h = h.replace(/^(<div[^>]*? style=")([^"]*)"/, (a, b, c) => b + c + ';' + extra + '"'); // 부품 뿌리 꾸밈 뒤에 붙여 이기게
    if (n.안 && n.안.length) { // 그릇: 부품 자기 요소 뒤에 안쪽 배치
      const inner = '<div data-그릇안 style="' + boxCss({ 방향: n.방향 || '세로', 간격: n.간격, '가로 정렬': n['가로 정렬'], '세로 정렬': n['세로 정렬'], 안: n.안 }) + 'flex:1 1 auto;min-width:0;align-self:stretch;">' + kids(n.안, ctx, n.방향 || '세로') + '</div>';
      h = h.slice(0, h.lastIndexOf('</div>')) + inner + '</div>';
    }
    return h;
  }
  function kids(list, ctx, dir) { return (list || []).map(c => draw(c, ctx, dir)).join(''); }
  function draw(n, ctx, pdir) {
    if (!n) return '';
    if (n.type === '부품') return part(n, ctx, pdir);
    if (n.type === '모듈') {
      const m = M[n.코드]; if (!m) { warn.push('모듈 없음 ' + n.코드); return ''; }
      const c2 = Object.assign({}, ctx, { sel: Object.assign({}, ctx.sel || {}, n.선택 || {}), over: Object.assign({}, ctx.over || {}, n.예시 || {}), states: (ctx.states || []).concat(n.상태 || []) });
      let st = sizeCss(n, pdir) + 'display:flex;flex-direction:column;';
      if (!shown(n, ctx)) st += 'display:none;';
      return '<div data-모듈="' + n.코드 + '" style="' + st + '">' + draw(m.노드, c2, '세로').replace(/^<div /, '<div data-모듈뿌리 ') + '</div>';
    }
    n = fw(n, ctx);
    // 묶음 (상태 '좁음'이면 노드의 "좁음" 모양으로 — 방향 · 간격 · 열)
    let st = boxCss((ctx.states || []).includes('좁음') && n.좁음 ? Object.assign({}, n, n.좁음) : n) + sizeCss(n, pdir);
    if (!shown(n, ctx)) st += (pdir === '가로' || n.폭) && n.보임.조건 !== '값 있음' ? HIDE : 'display:none;';
    let inner;
    if (n.반복) {
      const rows = rowsOf(n, ctx);
      inner = rows.map(row => kids(n.안, { row, up: ctx, over: ctx.over, states: ctx.states, sel: ctx.sel }, n.방향 || '세로')).join('');
      if (!rows.length && n.상태모양 && n.상태모양['비어 있음']) inner = '';
    } else inner = kids(n.안, ctx, n.방향 || '세로');
    return '<div data-묶음' + (n.반복 ? '="반복:' + esc(n.반복.자리) + '"' : '') + ' style="' + st + '">' + inner + '</div>';
  }
  // 보기: 칸(타이틀 · 본문 · 보조창)이 있으면 틀 대역을 그린다
  function frame(v, W, Hh) {
    const root = v.노드, ctx = { states: [] };
    const zones = (root.안 || []).filter(c => c.칸);
    let body;
    if (!zones.length) body = '<div data-보기뿌리 style="display:flex;flex-direction:column;width:100%;height:100%">' + draw(root, ctx, '세로') + '</div>'; // 칸 없는 보기도 그림 크기를 채운다(채움이 0으로 접히지 않게)
    else {
      const z = k => (root.안 || []).filter(c => c.칸 === k).map(c => draw(c, ctx, '세로')).join('');
      const hasAside = zones.some(c => c.칸 === '보조창');
      body = '<div data-틀 style="display:grid;grid-template-columns:minmax(0,1fr)' + (hasAside ? ' ' + V('보조창-폭-기본') : '') + ';grid-template-rows:auto minmax(0,1fr);width:100%;height:100%;background:' + V('색-회색-1') + ';border:' + V('선-구분') + '">' +
        '<div data-칸="타이틀" style="grid-column:1/-1;display:flex;flex-direction:column;padding:' + V('간격-틀') + ' ' + V('간격-틀') + ' 0;border-bottom:' + V('선-테두리') + '">' + z('타이틀') + '</div>' +
        '<div data-칸="본문" style="display:flex;flex-direction:column;padding:' + V('간격-묶음') + ' ' + V('간격-틀') + ' 0;overflow:hidden;min-width:0">' + z('본문') + '</div>' +
        (hasAside ? '<div data-칸="보조창" style="display:flex;flex-direction:column;border-left:' + V('선-테두리') + ';overflow:hidden;min-width:0">' + z('보조창') + '</div>' : '') + '</div>';
    }
    return body;
  }
  const out = arg.views.map(v => ({ 코드: v.코드, html: frame(v) }));
  return { out, css: R.css() + '\n' + R.userPartCss(), vars: R.tokenMap(), warn };
}

(async () => {
  const b = await chromium.launch();
  const ctxB = await b.newContext({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
  await ctxB.route(/^https?:/, r => r.abort());
  const pg = await ctxB.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + viewerCopy, { waitUntil: 'domcontentloaded' });
  await pg.waitForFunction(() => !!window.__R);
  const res = await pg.evaluate(layoutInPage, { parts, mods, views });
  if (res.warn.length) console.log('경고:', [...new Set(res.warn)].join(' · '));
  const varCss = Object.entries(res.vars).map(([k, v]) => k + ':' + v).join(';');
  for (let i = 0; i < views.length; i++) {
    const v = views[i], o = res.out[i], tail = i === 0 && !ONLY.length ? '' : '-' + v.코드;
    const cmp = v.비교 || {}; const cut = cmp.자르기 || [0, 0, 1440, 900];
    const W = cut[2] - cut[0], Hh = cut[3] - cut[1];
    const html = '<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:#fff}.mv{position:relative;box-sizing:border-box;width:' + W + 'px;height:' + Hh + 'px;overflow:hidden;font-family:var(--글꼴-기본);' + varCss + '}.mv *{box-sizing:border-box}\n' + res.css + '</style><div class="mv" data-보기="' + v.코드 + '">' + o.html + '</div>';
    const hf = path.join(GEN, L + '-' + v.코드 + '.html'); fs.writeFileSync(hf, html);
    const p2 = await ctxB.newPage(); await p2.setViewportSize({ width: W, height: Hh });
    await p2.goto('file://' + hf); await p2.waitForTimeout(150);
    const png = path.join(DIR, L + '-그림' + tail + '.png');
    await p2.locator('.mv').screenshot({ path: png });
    await p2.close();
    if (cmp.원본) {
      const orig = path.resolve(DIR, cmp.원본);
      const d64 = f => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
      const G = 24, CW = W * 2 + G * 3;
      const ch = '<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#e9e8e4;font:600 14px sans-serif;color:#333}.c{display:flex;gap:' + G + 'px;padding:' + G + 'px}.k{display:flex;flex-direction:column;gap:8px}.o{width:' + W + 'px;height:' + Hh + 'px;background:url(' + d64(orig) + ') -' + cut[0] + 'px -' + cut[1] + 'px no-repeat}</style><div class="c"><div class="k"><div>원본 ' + esc(cmp.원본) + ' (' + cut.join(',') + ')</div><div class="o"></div></div><div class="k"><div>선언 ' + v.코드 + ' ' + esc(v.이름 || '') + '</div><img src="' + d64(png) + '" width="' + W + '" height="' + Hh + '"></div></div>';
      const p3 = await ctxB.newPage(); await p3.setViewportSize({ width: CW, height: Hh + 80 });
      await p3.setContent(ch); await p3.waitForTimeout(150);
      await p3.locator('.c').screenshot({ path: path.join(DIR, L + '-비교' + tail + '.png') }); await p3.close();
    }
    console.log(v.코드, '→', path.basename(png), cmp.원본 ? '+ ' + L + '-비교' + tail + '.png' : '');
  }
  if (errs.length) console.log('페이지 오류:', errs.slice(0, 3).join(' | '));
  await b.close();
})();
function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
