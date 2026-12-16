const fs=require('fs'),path=require('path');const dir=__dirname,L=process.argv[2];
const rd=f=>fs.existsSync(f)?JSON.parse(fs.readFileSync(f,'utf8')):null;
const allow=new Set();fs.readFileSync(path.join(dir,'허용값.txt'),'utf8').split(/\s+/).forEach(w=>{if(/^(간격|모서리|선|그림자|뜻|색|아이콘|아이콘크기|높이|열폭|최대높이|칸폭|창폭)-/.test(w))allow.add(w)});
const parts={};const addP=r=>{const slots=new Set();const w=n=>{if(!n)return;if(typeof n.받음==='string')slots.add(n.받음);if(n.값&&n.값.받음)Object.values(n.값.받음).forEach(x=>slots.add(x));(n.안||[]).forEach(w)};if(r.값&&r.값.받음)Object.values(r.값.받음).forEach(x=>slots.add(x));w(r.노드);parts[r.code+'-'+r.style]={slots,그릇:!!r.그릇}};
(rd(path.join(dir,'../../parts/견본부품.json'))||{부품:[]}).부품.forEach(addP);
fs.readdirSync(dir).filter(f=>/-부품\.json$/.test(f)).forEach(f=>(rd(path.join(dir,f)).부품||[]).forEach(addP));
const mods={};fs.readdirSync(path.join(dir,'../../modules')).filter(f=>/-모듈\.json$/.test(f)).forEach(f=>(rd(path.join(dir,'../../modules',f)).모듈||[]).forEach(x=>mods[x.코드]=x));fs.readdirSync(path.join(dir,'../../parts')).filter(f=>/^견본부품-.+\.json$/.test(f)).forEach(f=>(rd(path.join(dir,'../../parts',f)).부품||[]).forEach(addP));fs.readdirSync(dir).filter(f=>/-모듈\.json$/.test(f)).forEach(f=>(rd(path.join(dir,f)).모듈||[]).forEach(m=>mods[m.코드]=m));
const errs=[];const chk=(n,w,inRep)=>{if(!n||!n.type){errs.push(w+': type 없음');return}
 if(n.간격&&!allow.has(n.간격))errs.push(w+' 간격 "'+n.간격+'"');['최소높이','최대높이','폭'].forEach(p=>{if(n[p]&&n[p]!=='@열'&&!allow.has(n[p]))errs.push(w+' '+p+' "'+n[p]+'"')});if(n.좁음&&n.좁음.간격&&!allow.has(n.좁음.간격))errs.push(w+' 좁음.간격');
 if(n.type==='부품'){const P=parts[n.코드];if(!P){errs.push(w+' 부품 "'+n.코드+'" 없음');return}
  const SL=new Set(P.slots);Object.values(n.종류별||{}).forEach(c=>{const Q=parts[c];if(Q)Q.slots.forEach(x=>SL.add(x))});Object.entries(n.자리||{}).forEach(([k,s])=>{if(!SL.has(k)&&k!=='폭 비율')errs.push(w+' '+n.코드+' 자리 "'+k+'" 없음(부품 받음: '+[...P.slots].join(',')+')');if(s.출처==='목록 항목'&&!inRep)errs.push(w+' 목록 항목인데 반복 밖')});
  if(n.안&&!P.그릇)errs.push(w+' '+n.코드+'는 그릇 부품이 아님');}
 else if(n.type==='모듈'){if(!mods[n.코드])errs.push(w+' 모듈 "'+n.코드+'" 없음')}
 else if(n.type!=='묶음')errs.push(w+' type "'+n.type+'"');
 (n.안||[]).forEach((c,i)=>chk(c,w+'.안['+i+']',inRep||!!n.반복))};
const M=rd(path.join(dir,L+'-모듈.json'))||{모듈:[]};M.모듈.forEach(m=>chk(m.노드,m.코드,!!m['반복 안 전용']));
const V=rd(path.join(dir,L+'-보기.json'))||{보기:[]};V.보기.forEach(v=>chk(v.노드,v.코드,false));
console.log(errs.length?errs.join('\n'):'맞음 (모듈 '+M.모듈.length+' · 보기 '+V.보기.length+')');process.exit(errs.length?1:0);
