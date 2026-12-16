// 견본 부품 선언 검사: 값 이름이 허용값에 있는지, 모양이 맞는지
const fs=require('fs'),path=require('path');const dir=__dirname;
const allow=new Set();fs.readFileSync(path.join(dir,'허용값.txt'),'utf8').split(/\s+/).forEach(w=>{if(/^(간격|모서리|선|그림자|뜻|색|아이콘|높이|열폭|아이콘크기)-/.test(w))allow.add(w)});for(let i=1;i<=9;i++)allow.add('투명-'+i+'0');
const KIND=['표지','타이틀','본문제목','본문소제목','본문','세부설명'];
const f=process.argv[2];const j=JSON.parse(fs.readFileSync(path.isAbsolute(f)?f:path.join(dir,f),'utf8'));const errs=[];const seen=new Set();
const chkV=(v,w)=>{if(!v)return;for(const k of Object.keys(v)){if(k==='테두리 쪽'||k==='받음'||k==='정렬')continue;const x=v[k];const L=typeof x==='string'?[x.replace(/\/\d0$/,'')]:Array.isArray(x)?x:Object.values(x||{});L.forEach(n=>{if(n&&n!=='없음'&&!allow.has(n))errs.push(w+' '+k+': "'+n+'" 허용값에 없음')})}};
const walk=(n,w)=>{if(!n||!['박스','텍스트','아이콘','그림'].includes(n.type)){errs.push(w+': type 잘못');return}
 if(n.간격&&!allow.has(n.간격))errs.push(w+' 간격 "'+n.간격+'"');if(n.type==='텍스트'&&n.종류&&!KIND.includes(n.종류))errs.push(w+' 종류 "'+n.종류+'"');
 if(n.type==='아이콘'&&!allow.has(n.이름))errs.push(w+' 아이콘 "'+n.이름+'"');if(n.type==='그림'&&!fs.existsSync(path.join(dir,'..','..','parts','자산',n.이름+'.svg')))errs.push(w+' 그림 자산 없음 "'+n.이름+'"');if(false)errs.push(w+' 아이콘 "'+n.이름+'"');chkV(n.값,w+' 값');(n.안||[]).forEach((c,i)=>walk(c,w+'.안['+i+']'))};
(j.부품||[]).forEach((r,i)=>{const w=(r.code||'?')+'-'+(r.style||'?');if(!/^P\d\d$/.test(r.code||''))errs.push(w+': code');if(seen.has(w))errs.push(w+': 중복');seen.add(w);if(!r.이름)errs.push(w+': 이름 없음');chkV(r.값,w+' 값');if(!r.노드||r.노드.type!=='박스')errs.push(w+': 노드는 박스');else walk(r.노드,w+' 노드')});
console.log(errs.length?errs.join('\n'):'맞음 ('+(j.부품||[]).length+'개)');process.exit(errs.length?1:0);
