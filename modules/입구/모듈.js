// 입구 모듈: 입력 묶음(객체 하나)을 받아 부품 클래스로 짠 HTML을 돌려준다.
// 글자(문구)는 입력 값으로 들어오고, 모양은 부품(parts/*.css)이 정한다. 이 파일에는 색 · px 같은 값을 쓰지 않는다.
// 쓰는 쪽: new Function('ASSETS', 이 파일 내용)(자산 모음) → MOD
var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
var A = function (k) { return (ASSETS && ASSETS[k]) || ''; };
var 줄 = function (l) { return (l || []).map(esc).join('<br>'); };
var MOD = {};

// ── 부품 단위(입력 묶음 하나로 한 개를 그림) ─────────────────────────────
// 목록 항목 입력: { 이름, 글자(아이콘 칸에 넣을 한 자), 색('강조'|'정상'), 선택(true/false), 강조(true/false), 오른쪽(글), 아이콘(자산 이름) }
MOD.목록항목 = function (o) {
  var cls = 'p-목록항목' + (o.선택 ? ' 선택' : '') + (o.강조 ? ' 강조' : '') + (o.합계 ? ' 합계' : '');
  var 칸 = o.아이콘 ? A('아이콘-' + o.아이콘) : '<span class="p-아이콘칸' + (o.색 === '정상' ? ' 정상' : '') + '">' + esc(o.글자 || String(o.이름 || '').slice(0, 1)) + '</span>';
  return '<button class="' + cls + '" type="button">' + 칸 + '<span class="이름">' + esc(o.이름) + '</span>' + (o.오른쪽 ? '<span class="p-글 세부설명">' + esc(o.오른쪽) + '</span>' : A('아이콘-chevron-right')) + '</button>';
};
// 상단 줄 입력: { 환경(글), 사용자: { 글자, 이름 } }
MOD.입구상단줄 = function (o) {
  var 사용자 = o.사용자 ? '<button class="p-사용자칸" type="button"><span class="p-아바타">' + esc(o.사용자.글자) + '</span>' + esc(o.사용자.이름) + A('아이콘-chevron-down') + '</button>' : '<span></span>';
  return '<div class="m-상단줄" data-모듈="입구상단줄"><span></span><button class="p-환경표시" type="button"><span class="p-점"></span>' + esc(o.환경) + '</button>' + 사용자 + '</div>';
};

// ── 모듈 단위(입력 묶음 하나로 덩어리 하나를 그림) ───────────────────────
// 소개 판 입력: { 제목:[줄,줄], 부제, 기능:[{ 아이콘, 제목, 설명 }], 하단 }
MOD.입구소개판 = function (o) {
  var 기능 = (o.기능 || []).map(function (f) { return '<li class="m-기능행"><span class="p-아이콘칸">' + A('아이콘-' + f.아이콘) + '</span><span class="글"><b class="p-글 본문소제목 강조">' + esc(f.제목) + '</b><span class="p-글 본문">' + esc(f.설명) + '</span></span></li>'; }).join('');
  return '<aside class="m-소개판" data-모듈="입구소개판"><div class="m-로고">' + A('로고') + '</div><div class="m-소개본문"><div class="p-글 표지">' + 줄(o.제목) + '</div><div class="p-글 본문소제목">' + esc(o.부제) + '</div><ul class="m-기능목록">' + 기능 + '</ul></div><div class="p-글 세부설명">' + esc(o.하단) + '</div></aside>';
};
// 로그인 칸 입력: { 제목, 안내, 로그인: { 글, 설명 }, 링크: { 글 } }
MOD.로그인칸 = function (o) {
  return '<div class="m-로그인" data-모듈="로그인칸"><div class="m-제목묶음"><div class="p-글 타이틀">' + esc(o.제목) + '</div><div class="p-글 본문">' + esc(o.안내) + '</div></div>' +
    '<div class="p-칸카드 m-로그인칸"><button class="p-단추" type="button">' + A('google') + esc(o.로그인.글) + '</button><div class="p-글 세부설명 안내">' + esc(o.로그인.설명) + '</div></div>' +
    '<button class="p-글자단추" type="button">' + A('아이콘-lock') + esc(o.링크.글) + '</button></div>';
};
// 관 사진 판 입력: { 사진단추(글), 환영: { 인사, 이름, 통계:[{ 숫자, 이름, 배치('세로'|'가로') }] }, 하단 }
MOD.관사진판 = function (o) {
  var 통계 = (o.환영.통계 || []).map(function (s) { return '<div class="p-통계상자' + (s.배치 === '가로' ? ' 가로' : '') + '"><span class="숫자">' + esc(s.숫자) + '</span><span class="이름">' + esc(s.이름) + '</span></div>'; }).join('');
  return '<aside class="m-사진판" data-모듈="관사진판"><div class="자리"></div><div class="m-로고">' + A('로고') + '</div><button class="p-글자단추" type="button">' + A('아이콘-camera') + esc(o.사진단추) + '</button><div class="m-환영"><div class="p-글 본문소제목">' + esc(o.환영.인사) + '</div><div class="p-글 표지">' + esc(o.환영.이름) + '</div>' + 통계 + '</div><div class="p-글 세부설명">' + esc(o.하단) + '</div></aside>';
};
// 관 선택 입력: { 제목, 안내, 관:[목록 항목 입력], 전체: { 이름, 오른쪽 }, 설명 }
MOD.관선택목록 = function (o) {
  var 관 = (o.관 || []).map(MOD.목록항목).join('');
  var 전체 = o.전체 ? MOD.목록항목({ 이름: o.전체.이름, 오른쪽: o.전체.오른쪽, 아이콘: '격자', 합계: true }) : '';
  return '<div class="m-관선택" data-모듈="관선택목록"><div class="p-글 타이틀">' + esc(o.제목) + '</div><div class="p-글 본문">' + esc(o.안내) + '</div>' + 관 + 전체 + '<div class="p-글 세부설명">' + esc(o.설명) + '</div></div>';
};

// ── 틀 단위(자리 둘에 모듈을 끼움) ───────────────────────────────────────
// 입구 틀 입력: { 왼쪽: { 모듈, 입력 }, 오른쪽: { 모듈, 입력 }, 상단줄: 상단 줄 입력 }
MOD.입구틀 = function (o) {
  return '<div class="m-입구">' + MOD[o.왼쪽.모듈](o.왼쪽.입력) + '<section class="m-입구판">' + MOD.입구상단줄(o.상단줄) + MOD[o.오른쪽.모듈](o.오른쪽.입력) + '</section></div>';
};
return MOD;
