{
const $=i=>document.getElementById(i);
const WD='일월화수목금토';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const P=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const today=()=>ymd(new Date());
const addD=(s,n)=>{const d=P(s);d.setDate(d.getDate()+n);return ymd(d)};
const dim=(y,m)=>new Date(y,m+1,0).getDate();
const addM=(s,n,D)=>{const d=P(s),t=d.getMonth()+n,y=d.getFullYear()+Math.floor(t/12),m=((t%12)+12)%12;const day=D===-1?dim(y,m):Math.min(D||d.getDate(),dim(y,m));return ymd(new Date(y,m,day))};
const diff=s=>Math.round((P(s)-P(today()))/864e5);
const fromRR=s=>{if(!s)return null;const o={};s.split(';').forEach(p=>{const[k,v]=p.split('=');o[k]=v});return{F:o.FREQ,I:+o.INTERVAL||1,D:o.BYMONTHDAY!=null?+o.BYMONTHDAY:null}};
const toRR=r=>r?`FREQ=${r.F};INTERVAL=${r.I}`+(r.D!=null?`;BYMONTHDAY=${r.D}`:''):'';
const next=(due,rr)=>{const r=fromRR(rr);if(!r)return due;if(r.F==='DAILY')return addD(due,r.I);if(r.F==='WEEKLY')return addD(due,7*r.I);if(r.F==='MONTHLY')return addM(due,r.I,r.D);return addM(due,12*r.I,r.D)};
const rrLabel=rr=>{const r=fromRR(rr);if(!r)return'';const i=r.I,e=r.D===-1?' 말일':'';
  if(r.F==='DAILY')return i===1?'매일':`${i}일마다`;
  if(r.F==='WEEKLY')return i===1?'매주':i===2?'격주':`${i}주마다`;
  if(r.F==='MONTHLY')return(i===1?'매월':i===3?'분기마다':i===6?'반기마다':`${i}개월마다`)+e;
  return(i===1?'매년':`${i}년마다`)+e};
const fmt=s=>{if(!s)return'';const n=diff(s),d=P(s);if(n===0)return'오늘';if(n===1)return'내일';if(n===-1)return'어제';if(n<0)return`${d.getMonth()+1}월 ${d.getDate()}일`;if(n<7)return WD[d.getDay()]+'요일';return(d.getFullYear()!==new Date().getFullYear()?d.getFullYear()+'년 ':'')+`${d.getMonth()+1}월 ${d.getDate()}일`};
const long=s=>{const d=P(s);return`${d.getFullYear()}년 ${d.getMonth()+1}월 ${d.getDate()}일 ${WD[d.getDay()]}요일`};
const md=s=>{const d=P(s);return`${d.getMonth()+1}월 ${d.getDate()}일 ${WD[d.getDay()]}요일`};
const I={
  clr:'<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M8.5 15.5l2.2 2.2 4.8-4.7"/></svg>',
  sun:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  cal:'<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  up:'<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M8 14h3M8 17h6"/></svg>',
  all:'<svg viewBox="0 0 24 24"><path d="M9 6h12M9 12h12M9 18h12"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/></svg>',
  yr:'<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>',
  done:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/></svg>',
  tag:'<svg viewBox="0 0 24 24"><path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1"/></svg>',
  rep:'<svg viewBox="0 0 24 24"><path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 013-3h15M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 01-3 3H3"/></svg>',
  chev:'<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>',
  chk:'<svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg>',
  note:'<svg viewBox="0 0 24 24"><path d="M5 4h14v16H5zM9 9h6M9 13h6"/></svg>',
  gc:'<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M9 15.5a3 3 0 015-1.5l1 1M15 13v2h-2"/></svg>',
  bell:'<svg viewBox="0 0 24 24"><path d="M6 17V11a6 6 0 0112 0v6l2 2H4zM10 21h4"/></svg>',
  brd:'<svg viewBox="0 0 24 24"><rect x="3" y="4" width="5" height="16" rx="1"/><rect x="10" y="4" width="5" height="10" rx="1"/><rect x="17" y="4" width="4" height="13" rx="1"/></svg>',
  lnk:'<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/></svg>',
  sl:'<svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/></svg>',
  usr:'<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg>'};

/* ---- quick-add parser ---- */
function parseQuick(raw){
  let s=' '+raw+' ',m,rr=null,due=null,wd=null,me=false;const labels=[];let pr=4,who='';
  const cut=re=>{const x=s.match(re);if(x)s=s.replace(x[0],' ');return x};
  while((m=s.match(/(^|\s)#([^\s#]+)/))){labels.push(m[2]);s=s.replace(m[0],' ')}
  if(m=cut(/(^|\s)!([1-4])(?=\s)/))pr=+m[2];
  if(m=cut(/(^|\s)@(\S+)/))who=m[2];
  let tm='';
  if(m=cut(/(^|\s)(오전|오후)?\s*(\d{1,2})\s*시(?!간)\s*(?:(\d{1,2})\s*분|(반))?(?=\s)/)){let h=+m[3];const mi=m[5]?30:+(m[4]||0);if(m[2]==='오후'&&h<12)h+=12;else if(m[2]==='오전'&&h===12)h=0;else if(!m[2]&&h>=1&&h<=7)h+=12;if(h<24&&mi<60)tm=pad(h)+':'+pad(mi)}
  else if(m=cut(/(^|\s)(\d{1,2}):(\d{2})(?=\s)/)){if(+m[2]<24&&+m[3]<60)tm=pad(+m[2])+':'+m[3]}
  const T=today(),Y=+T.slice(0,4);
  const R=[
    [/매\s*(월|달)\s*(말일|말)/,()=>({F:'MONTHLY',I:1,D:-1})],
    [/매\s*(월|달)\s*(\d{1,2})\s*일/,x=>({F:'MONTHLY',I:1,D:+x[2]})],
    [/(\d+)\s*일\s*마다/,x=>({F:'DAILY',I:+x[1]})],
    [/매\s*일/,()=>({F:'DAILY',I:1})],
    [/(\d+)\s*주\s*마다/,x=>({F:'WEEKLY',I:+x[1]})],
    [/격주/,()=>({F:'WEEKLY',I:2})],
    [/매\s*주/,()=>({F:'WEEKLY',I:1})],
    [/매?\s*반기(\s*마다)?/,()=>({F:'MONTHLY',I:6})],
    [/매?\s*분기(\s*마다)?/,()=>({F:'MONTHLY',I:3})],
    [/(\d+)\s*(개월|달)\s*마다/,x=>({F:'MONTHLY',I:+x[1]})],
    [/매\s*(월|달)/,()=>({F:'MONTHLY',I:1})],
    [/(\d+)\s*년\s*마다/,x=>({F:'YEARLY',I:+x[1]})],
    [/매\s*(년|해)/,()=>({F:'YEARLY',I:1})]];
  for(const[re,f]of R){if(m=cut(re)){rr=f(m);break}}
  const roll=(mo,day)=>{let y=Y,dd=day===-1?dim(y,mo):Math.min(day,dim(y,mo)),c=ymd(new Date(y,mo,dd));if(c<T){y++;dd=day===-1?dim(y,mo):Math.min(day,dim(y,mo));c=ymd(new Date(y,mo,dd))}return c};
  if(m=cut(/(\d{4})[-.\/](\d{1,2})[-.\/](\d{1,2})/))due=ymd(new Date(+m[1],m[2]-1,+m[3]));
  else if(m=cut(/(\d{1,2})\s*월\s*(말일|말)/)){due=roll(m[1]-1,-1);me=true}
  else if((m=cut(/(\d{1,2})\s*월\s*(\d{1,2})\s*일/))||(m=cut(/(?<!\d)(\d{1,2})\/(\d{1,2})(?!\d)/)))due=roll(m[1]-1,+m[2]);
  else if(m=cut(/(?<![\d개])(\d{1,2})\s*월(?=\s)/))due=roll(m[1]-1,1);
  else if(m=cut(/(^|\s)(오늘|내일|모레|글피)(?=\s)/))due=addD(T,{오늘:0,내일:1,모레:2,글피:3}[m[2]]);
  else if(m=cut(/(다음\s*주|이번\s*주)\s*([일월화수목금토])\s*요일/)){const d=new Date(),k=WD.indexOf(m[2]),mon=(d.getDay()+6)%7;let o=-mon+(k+6)%7;if(/다음/.test(m[1]))o+=7;due=addD(T,o)}
  if(m=cut(/([일월화수목금토])\s*요일/))wd=WD.indexOf(m[1]);
  if(wd!=null&&!due){const o=(wd-new Date().getDay()+7)%7;due=addD(T,rr?o:(o||7))}
  if(tm&&!due&&!rr)due=T;
  if(rr&&!due){
    if(rr.F==='MONTHLY'&&rr.D!=null){const d=P(T);let y=d.getFullYear(),mo=d.getMonth(),c=ymd(new Date(y,mo,rr.D===-1?dim(y,mo):Math.min(rr.D,dim(y,mo))));if(c<T)c=addM(ymd(new Date(y,mo,1)),1,rr.D);due=c}
    else due=T}
  if(rr&&(rr.F==='MONTHLY'||rr.F==='YEARLY')&&rr.D==null)rr.D=me?-1:P(due).getDate();
  return{title:s.replace(/\s+/g,' ').trim(),due,rrule:toRR(rr),labels,priority:pr,assignee:who,...(tm?{remindAt:tm}:{})}}

/* ---- state ---- */
let db=true,tasks=new Map(),view='today',year=new Date().getFullYear(),mY=new Date().getFullYear(),mM=new Date().getMonth(),ready=false,edId=null,showDone=true,busy=new Set(),edMy=false;
const PC={1:'var(--ro)',2:'var(--or)',3:'var(--ac)',4:'var(--gy)'};
// 사이드바: 자주 쓰는 보기만 위에, 연동(슬랙·구글 캘린더)은 맨 아래 한 줄, 라벨은 접기
// 할 일 = 오늘+다가오는+보드(목록/보드 전환), 월간 = 월별 클리어
const VIEWS=[['today','할 일',I.sun],['clear','월간',I.clr],['all','전체',I.all],['year','연간',I.yr],['done','완료 기록',I.done]];
let tdMode='list';try{tdMode=localStorage.getItem('abter.tdMode')==='board'?'board':'list'}catch{}
const TOOLS=[['slack','슬랙',I.sl],['gcal','구글 캘린더',I.gc]];
let labOpen=false;try{labOpen=localStorage.getItem('abter.labOpen')==='1'}catch{}
const sortT=(a,b)=>(a.due||'9999')<(b.due||'9999')?-1:(a.due||'9999')>(b.due||'9999')?1:(a.priority||4)-(b.priority||4)||String(a.title).localeCompare(String(b.title),'ko');
const q=()=>$('s').value.trim().toLowerCase();
const match=t=>{const k=q();if(!k)return true;return[t.title,t.notes,t.assignee,...(t.labels||[])].join(' ').toLowerCase().includes(k)};
const isToday=t=>t.status!=='done'&&((t.due&&diff(t.due)===0)||t.myDay===today());
const STG={todo:'할 일',doing:'진행 중',waiting:'대기'};
const stg=t=>STG[t.stage]&&t.status!=='done'?t.stage:'todo';
const isOver=t=>t.status!=='done'&&t.due&&diff(t.due)<0;

function rowHTML(t,o={}){
  const n=t.due?diff(t.due):null,dn=o.dn||t.status==='done';
  const meta=[];
  if(t.myDay===today()&&o.v!=='today')meta.push(`<i class="t">${I.sun}오늘 할 일</i>`);
  if(t.due&&!o.noDate)meta.push(`<i class="${n<0&&!dn?'o':n===0?'t':''}">${I.cal}${esc(fmt(t.due))}</i>`);
  if(o.hist)meta.push(`<i>${esc(o.hist)}</i>`);
  if(t.rrule)meta.push(`<i class="r">${I.rep}${esc(rrLabel(t.rrule))}</i>`);
  if(!dn&&stg(t)!=='todo'){const n2=t.stageAt?-diff(t.stageAt):0;meta.push(`<i class="${t.stage==='waiting'?'w':'r'}">${STG[t.stage]}${n2>0?` ${n2}일째`:''}</i>`)}
  if(t.remindAt&&!dn)meta.push(`<i>${I.bell}${esc(t.remindAt)}</i>`);
  {const s=t.subtasks||[];if(s.length)meta.push(`<i>${I.done}${s.filter(x=>x.done).length}/${s.length}</i>`)}
  if(t.notes)meta.push(`<i>${I.note}메모</i>`);
  if((t.links||[]).length)meta.push(`<i>${I.lnk}${t.links.length}</i>`);
  (t.labels||[]).forEach(l=>meta.push(`<i>#${esc(l)}</i>`));
  if(t.assignee)meta.push(`<i>${I.usr}${esc(t.assignee)}</i>`);
  if(/^https:\/\//.test(t.sourceUrl||''))meta.push(`<a href="${esc(t.sourceUrl)}" target="_blank" rel="noopener">원문</a>`);
  const my=t.myDay===today();
  return`<div class="row${dn?' dn':''}${t.id===edId?' sel':''}" data-id="${esc(t.id)}"${o.h!=null?` data-h="${o.h}"`:''}${o.drag?' draggable="true"':''} style="--p:${PC[t.priority]||PC[4]}"><button class="ck" type="button" aria-label="${dn?'완료 취소':'완료'}">${I.chk}</button><div class="bd"><div class="tt">${esc(t.title)}</div>${meta.length?`<div class="mt">${meta.join('')}</div>`:''}</div>${dn?'':`<button class="sun${my?' on':''}" type="button" title="${my?'오늘 할 일에서 빼기':'오늘 할 일에 추가'}" aria-label="${my?'오늘 할 일에서 빼기':'오늘 할 일에 추가'}">${I.sun}</button>`}</div>`}
const sec=(h,n,c,ac)=>`<div class="sec ${c||''}">${h}<span class="n">${n}</span>${ac||''}</div>`;

function doneToday(list){
  const T=today(),E=[];
  for(const t of list){
    if(t.status==='done'&&t.doneAt===T&&!t.rrule)E.push(rowHTML(t,{dn:true}));
    else if(t.rrule)(t.history||[]).forEach((h,i)=>{if(h.doneAt===T&&!h.skipped)E.push(rowHTML({...t,due:h.due},{dn:true,h:i,noDate:false}))})}
  return E}

function vToday(list){
  const ov=list.filter(isOver).sort(sortT),td=list.filter(t=>isToday(t)&&!isOver(t)).sort(sortT),dn=doneToday(list);
  let h='';
  if(ov.length)h+=sec('지난 일정',ov.length,'ov',`<button class="ac" type="button" id="resched">오늘로 옮기기</button>`)+ov.map(t=>rowHTML(t,{v:'today'})).join('');
  if(ov.length&&td.length)h+=sec('오늘',td.length);
  h+=td.map(t=>rowHTML(t,{v:'today',noDate:true})).join('');
  if(!ov.length&&!td.length)h+=`<div class="msg">${dn.length?'오늘 할 일을 모두 끝냈어요.':'오늘 할 일이 없어요. 아래에 바로 입력하거나, 다른 목록의 항목에서 해 모양을 눌러 오늘 할 일에 추가하세요.'}</div>`;
  if(dn.length)h+=`<button class="sec tg" type="button" id="tgd" aria-expanded="${showDone}">${I.chev}완료됨<span class="n">${dn.length}</span></button>`+(showDone?dn.join(''):'');
  return h}

function vTodo(list){
  const sw=`<div class="vm" role="tablist"><button type="button" data-m="list" aria-selected="${tdMode==='list'}">목록</button><button type="button" data-m="board" aria-selected="${tdMode==='board'}">보드</button></div>`;
  if(tdMode==='board')return sw+vBoard(list);
  let h=sw+vToday(list);
  const act=list.filter(t=>t.status!=='done'&&t.due&&diff(t.due)>0).sort(sortT),T=today(),soon=act.filter(t=>diff(t.due)<=7),later=act.filter(t=>diff(t.due)>7&&diff(t.due)<=31);
  if(soon.length||later.length)h+=`<div class="up-h">다가오는 일</div>`;
  for(let i=1;i<=7;i++){const d=addD(T,i),g=soon.filter(t=>t.due===d);if(g.length)h+=`<div class="dh">${md(d)}<span>${i===1?'내일':WD[P(d).getDay()]+'요일'}</span></div>`+g.map(t=>rowHTML(t,{noDate:true})).join('')}
  if(later.length)h+=`<div class="dh">30일 안<span>${later.length}</span></div>`+later.map(t=>rowHTML(t)).join('');
  return h}
function vUp(list){
  const act=list.filter(t=>t.status!=='done'&&t.due).sort(sortT),T=today();let h='';
  const ov=act.filter(t=>diff(t.due)<0);
  if(ov.length)h+=sec('지난 일정',ov.length,'ov',`<button class="ac" type="button" id="resched">오늘로 옮기기</button>`)+ov.map(t=>rowHTML(t)).join('');
  for(let i=0;i<7;i++){const d=addD(T,i),g=act.filter(t=>t.due===d);
    h+=`<div class="dh">${md(d)}<span>${i===0?'오늘':i===1?'내일':''}</span></div>`+(g.length?g.map(t=>rowHTML(t,{noDate:true})).join(''):'')}
  const later=act.filter(t=>diff(t.due)>=7&&diff(t.due)<=31);
  if(later.length)h+=`<div class="dh">30일 안<span>${later.length}</span></div>`+later.map(t=>rowHTML(t)).join('');
  return h}

function vBoard(list){
  const T=today(),act=list.filter(t=>t.status!=='done').sort(sortT),from=addD(T,-7),D=[];
  for(const t of list){
    if(t.status==='done'&&!t.rrule&&(t.doneAt||'')>=from)D.push({k:t.doneAt,html:rowHTML(t,{dn:true,drag:true})});
    else if(t.rrule)(t.history||[]).forEach((h,i)=>{if(!h.skipped&&(h.doneAt||'')>=from)D.push({k:h.doneAt,html:rowHTML({...t,due:h.due},{dn:true,h:i})})})}
  D.sort((a,b)=>a.k<b.k?1:a.k>b.k?-1:0);
  const C=[['todo',act.filter(t=>stg(t)==='todo'&&(isOver(t)||isToday(t)||(t.due&&diff(t.due)<=7)))],['doing',act.filter(t=>stg(t)==='doing')],['waiting',act.filter(t=>stg(t)==='waiting')]];
  return'<div class="kb">'+C.map(([k,a])=>`<div class="kcol" data-col="${k}">${sec(STG[k],a.length)}${a.map(t=>rowHTML(t,{drag:true})).join('')}</div>`).join('')+`<div class="kcol" data-col="done">${sec('완료',D.length)}${D.map(d=>d.html).join('')}</div></div>`}

function vAll(list,lab){
  const act=list.filter(t=>t.status!=='done'&&(!lab||(t.labels||[]).includes(lab))).sort(sortT);
  if(!act.length)return`<div class="msg">${tasks.size?'조건에 맞는 할 일이 없어요.':'아직 할 일이 없어요. 아래에 “소방점검 매년 3/10 #총무”처럼 입력해 보세요.'}</div>`;
  const G=[['지난 일정',t=>t.due&&diff(t.due)<0,'ov'],['오늘',t=>t.due&&diff(t.due)===0],['7일 안',t=>t.due&&diff(t.due)>0&&diff(t.due)<=7],['30일 안',t=>t.due&&diff(t.due)>7&&diff(t.due)<=30],['이후',t=>t.due&&diff(t.due)>30],['날짜 없음',t=>!t.due]];
  return G.map(([h,f,c])=>{const g=act.filter(f);return g.length?sec(h,g.length,c)+g.map(t=>rowHTML(t)).join(''):''}).join('')}

function occ(list,from,to){
  const T=today(),out=[];
  for(const t of list){
    for(const h of t.history||[])if(h.due>=from&&h.due<=to)out.push({t,d:h.due,c:h.skipped?'k':'x'});
    if((t.status==='done'&&!t.rrule)||!t.due)continue;
    let d=t.due,k=0;
    while(d<=to&&k++<800){if(d>=from)out.push({t,d,c:d<T?'o':''});if(!t.rrule)break;d=next(d,t.rrule)}}
  return out}
function vMonth(list){
  const first=new Date(mY,mM,1),start=addD(ymd(first),-first.getDay()),end=addD(start,41),T=today();
  const by={};for(const o of occ(list,start,end))(by[o.d]=by[o.d]||[]).push(o);
  let h=`<div class="yh"><button type="button" id="mp" aria-label="이전 달">‹</button><b>${mY}.${String(mM+1).padStart(2,'0')}</b><button type="button" id="mn" aria-label="다음 달">›</button><button type="button" id="mt" class="tb">오늘</button></div><div class="cal"><div class="cw">${[...WD].map((w,i)=>`<span class="${i===0?'su':i===6?'sa':''}">${w}</span>`).join('')}</div><div class="cg">`;
  for(let i=0;i<42;i++){
    const d=addD(start,i),dt=P(d),a=(by[d]||[]).sort((x,z)=>(x.t.priority||4)-(z.t.priority||4));
    const cls=['cd',dt.getMonth()!==mM?'out':'',d===T?'td':'',dt.getDay()===0?'su':dt.getDay()===6?'sa':''].join(' ');
    h+=`<div class="${cls}" data-d="${d}"><div class="dn">${dt.getDate()}</div>`+a.slice(0,4).map(o=>`<div class="ci ${o.c}" data-id="${esc(o.t.id)}" style="--p:${PC[o.t.priority]||PC[4]}" title="${esc(o.t.title)}">${esc(o.t.title)}</div>`).join('')+(a.length>4?`<div class="more">+${a.length-4}개</div>`:'')+'</div>'}
  return h+'</div></div>'}
// 월별 클리어: 이번 달에 해야 할 회차를 달력으로 보여주고 완료·놓침·남음을 센다(건너뜀은 처리한 것으로 봄)
function vClear(list){
  const first=new Date(mY,mM,1),start=addD(ymd(first),-first.getDay()),end=addD(start,41),T=today();
  const m0=ymd(first),m1=ymd(new Date(mY,mM+1,0));
  // 반복 없는 일을 끝낸 것도 그 달에 챙긴 것으로 보여준다(occ는 완료된 단발 일을 빼므로 따로 넣음)
  const all=occ(list,start,end);
  for(const t of list)if(t.status==='done'&&!t.rrule&&!(t.history||[]).length){const d=t.due||t.doneAt;if(d&&d>=start&&d<=end)all.push({t,d,c:'x'})}
  const by={};for(const o of all)(by[o.d]=by[o.d]||[]).push(o);
  const mon=all.filter(o=>o.d>=m0&&o.d<=m1),dn=mon.filter(o=>o.c==='x'||o.c==='k').length,miss=mon.filter(o=>o.c==='o'),left=mon.filter(o=>o.c==='').length,tot=mon.length,pct=tot?Math.round(dn/tot*100):0;
  const mk={x:'✓',k:'–',o:'!','':''};
  let h=`<div class="yh"><button type="button" id="mp" aria-label="이전 달">‹</button><b>${mY}.${String(mM+1).padStart(2,'0')}</b><button type="button" id="mn" aria-label="다음 달">›</button><button type="button" id="mt" class="tb">이번 달</button></div>`+
    `<div class="clr${tot&&dn===tot?' all':''}"><div class="clr-t"><b>${tot?(dn===tot?'이번 달 모두 클리어':`${pct}% 클리어`):'이번 달 일정 없음'}</b><span>완료 <b>${dn}</b> / ${tot}</span>${miss.length?`<span class="o">놓침 <b>${miss.length}</b></span>`:''}<span>남음 <b>${left}</b></span></div><div class="clr-bar"><i style="width:${pct}%"></i></div></div>`+
    `<div class="cal clrcal"><div class="cw">${[...WD].map((w,i)=>`<span class="${i===0?'su':i===6?'sa':''}">${w}</span>`).join('')}</div><div class="cg">`;
  for(let i=0;i<42;i++){
    const d=addD(start,i),dt=P(d),a=(by[d]||[]).sort((x,z)=>(x.c==='o'?0:x.c===''?1:2)-(z.c==='o'?0:z.c===''?1:2)||(x.t.priority||4)-(z.t.priority||4));
    const st=!a.length||dt.getMonth()!==mM?'':a.some(o=>o.c==='o')?' ms':a.every(o=>o.c==='x'||o.c==='k')?' ok':'';
    const cls=['cd',dt.getMonth()!==mM?'out':'',d===T?'td':'',dt.getDay()===0?'su':dt.getDay()===6?'sa':''].join(' ')+st;
    h+=`<div class="${cls}" data-d="${d}"><div class="kh"><span class="dd">${dt.getDate()}</span>${st===' ok'?'<span class="dk">✓</span>':''}</div>`+a.slice(0,6).map(o=>{const cur=o.t.status!=='done'&&o.t.due===o.d&&(o.c==='o'||o.c==='');return`<div class="ci kc ${o.c}" data-id="${esc(o.t.id)}" style="--p:${PC[o.t.priority]||PC[4]}" title="${esc(o.t.title)}">${cur?`<button class="ck" type="button" aria-label="완료">${I.chk}</button>`:`<i>${mk[o.c]}</i>`}<span>${esc(o.t.title)}</span></div>`}).join('')+(a.length>6?`<div class="more">+${a.length-6}개</div>`:'')+'</div>'}
  h+='</div></div>';
  const uniq=a=>[...new Map(a.map(o=>[o.t.id,o.t])).values()];
  const mt=uniq(miss),lt=uniq(mon.filter(o=>o.c===''&&o.t.due===o.d)).sort(sortT);
  if(mt.length)h+=sec('놓친 업무',mt.length,'ov')+mt.sort(sortT).map(t=>rowHTML(t)).join('');
  if(lt.length)h+=sec('이번 달 남은 일',lt.length)+lt.map(t=>rowHTML(t)).join('');
  const dl=mon.filter(o=>o.c==='x'||o.c==='k').sort((x,z)=>x.d<z.d?-1:1);
  if(dl.length)h+=sec('이번 달 챙긴 일',dl.length)+dl.map(o=>`<div class="oc dlr ${o.c}" data-id="${esc(o.t.id)}"><b>${o.c==='k'?'–':'✓'}</b><i>${P(o.d).getMonth()+1}/${P(o.d).getDate()}</i><span>${o.c==='k'?'건너뜀 · ':''}${esc(o.t.title)}</span></div>`).join('');
  return h}
function vYear(list){
  const y0=`${year}-01-01`,y1=`${year}-12-31`,T=today(),M=Array.from({length:12},()=>[]);
  for(const t of list){
    for(const h of t.history||[])if(h.due>=y0&&h.due<=y1)M[P(h.due).getMonth()].push({t,d:h.due,c:h.skipped?'k':'x'});
    if((t.status==='done'&&!t.rrule)||!t.due)continue;
    let d=t.due,k=0;
    while(d<=y1&&k++<400){if(d>=y0)M[P(d).getMonth()].push({t,d,c:d<T?'o':''});if(!t.rrule)break;d=next(d,t.rrule)}}
  const cm=new Date().getFullYear()===year?new Date().getMonth():-1;
  return`<div class="yh"><button type="button" id="yp" aria-label="이전 해">‹</button><b>${year}</b><button type="button" id="yn" aria-label="다음 해">›</button><span class="mu" style="font-size:14px">반복 일정은 앞으로의 회차까지 보여요</span></div><div class="yg">`+
  M.map((a,i)=>{a.sort((x,z)=>x.d<z.d?-1:x.d>z.d?1:0);return`<div class="mo${i===cm?' cur':''}"><h3>${i+1}월<span>${a.length||''}</span></h3>`+(a.length?a.map(o=>`<div class="oc ${o.c}" data-id="${esc(o.t.id)}"><i>${P(o.d).getDate()}</i><span>${esc(o.t.title)}</span></div>`).join(''):'<div class="e">—</div>')+'</div>'}).join('')+'</div>'}

// 완료 기록: 끝낸 날짜별로 묶어 "이거 했나?"를 바로 확인(월 구분, 예정일과 다르면 표시)
function vDone(list){
  const E=[],T=today();
  for(const t of list){
    if(t.status==='done'&&!t.rrule){E.push({d:t.doneAt||t.due||'',due:t.due,t,o:{dn:true}});continue}
    (t.history||[]).forEach((h,i)=>E.push({d:h.doneAt||h.due,due:h.due,sk:h.skipped,t:{...t,due:h.due},o:{dn:true,h:i}}))}
  if(!E.length)return'<div class="msg">아직 완료한 일이 없어요.</div>';
  E.sort((a,b)=>a.d<b.d?1:a.d>b.d?-1:0);
  let h='<div class="dlog">',mo='',dd='';const sh=E.slice(0,400);
  for(const e of sh){
    const m=e.d.slice(0,7);
    if(m!==mo){mo=m;const n=E.filter(x=>x.d.slice(0,7)===m).length;h+=`<div class="dl-m">${m.slice(0,4)}년 ${+m.slice(5,7)}월<span>${n}건</span></div>`}
    if(e.d!==dd){dd=e.d;const n=E.filter(x=>x.d===dd).length,dt=P(dd),k=diff(dd);h+=`<div class="dl-d"><b>${dt.getMonth()+1}월 ${dt.getDate()}일</b> ${WD[dt.getDay()]}요일${k===0?'<em>오늘</em>':k===-1?'<em>어제</em>':''}<span>${n}건</span></div>`}
    const ds=x=>`${+x.slice(5,7)}/${+x.slice(8,10)}`,late=e.due&&e.due!==e.d?(e.due<e.d?`예정 ${ds(e.due)} · ${-diff(e.due)+diff(e.d)}일 늦게`:`예정 ${ds(e.due)} · 미리`):'';
    h+=rowHTML(e.t,{...e.o,noDate:true,hist:[e.sk?'건너뜀':'',late].filter(Boolean).join(' · ')})}
  if(E.length>sh.length)h+=`<div class="msg">최근 ${sh.length}건까지 보여요. 검색으로 더 찾을 수 있어요.</div>`;
  return h+'</div>'}

function renderNav(){
  const all=[...tasks.values()];
  const cnt={today:all.filter(t=>isToday(t)||isOver(t)).length,up:all.filter(t=>t.status!=='done'&&t.due&&diff(t.due)>=0&&diff(t.due)<7).length,all:all.filter(t=>t.status!=='done').length,board:all.filter(t=>stg(t)!=='todo').length,slack:slNew().length,clear:all.filter(isOver).length};
  const ov=all.filter(isOver).length;
  $('nm').innerHTML=VIEWS.map(([k,n,ic])=>`<button class="nv" type="button" data-v="${k}" aria-current="${view===k}">${ic}<span>${n}</span>${k==='gcal'?(gst.connected?`<em class="${gst.lastError?'o':''}">${gst.lastError?'오류':'연결됨'}</em>`:''):cnt[k]?`<em class="${(k==='today'&&ov)||k==='clear'?'o':''}">${cnt[k]}</em>`:''}</button>`).join('');
  const L=[...new Set(all.flatMap(t=>t.labels||[]))].sort((a,b)=>a.localeCompare(b,'ko'));
  $('nt').innerHTML=TOOLS.map(([k,n,ic])=>{const bad=k==='gcal'?(gst.connected?(gst.lastError?'!':''):''):cnt[k]?cnt[k]:'';return`<button class="nv ic${k==='gcal'&&gst.lastError?' er':''}" type="button" data-v="${k}" aria-current="${view===k}" title="${n}${k==='gcal'?(gst.connected?(gst.lastError?' · 오류':' · 연결됨'):' · 연결 안 됨'):''}" aria-label="${n}">${ic}${bad?`<em>${bad}</em>`:''}</button>`}).join('');
  const lo=labOpen||String(view).startsWith('L:');$('lt').setAttribute('aria-expanded',lo);$('lt').innerHTML=`<span>라벨</span><em>${L.length||''}</em><i>${lo?'▾':'▸'}</i>`;$('nl').hidden=!lo;
  $('nl').innerHTML=L.map(l=>{const k='L:'+l,c=all.filter(t=>t.status!=='done'&&(t.labels||[]).includes(l)).length;return`<button class="nv" type="button" data-v="${esc(k)}" aria-current="${view===k}">${I.tag}<span>${esc(l)}</span>${c?`<em>${c}</em>`:''}</button>`}).join('')}

function render(){
  renderNav();
  const lab=view.startsWith('L:')?view.slice(2):null;
  const titles={board:'보드',slack:'슬랙',gcal:'구글 캘린더',today:'할 일',clear:'월간',up:'다가오는',month:`${mY}년 ${mM+1}월`,all:'전체',year:'연간',done:'완료 기록'};
  $('vt').textContent=lab?'#'+lab:titles[view];
  $('vs').textContent=view==='today'?long(today())+(tdMode==='board'?' · 진행 중 · 대기 · 최근 7일 완료':' · 지난 일정 · 오늘 · 다가오는 일'):view==='up'?'앞으로 7일':view==='board'?'7일 안의 할 일 · 진행 중 · 대기 · 최근 7일 완료':view==='year'?'한 해의 반복 일정과 완료 기록':view==='month'?'날짜 칸을 누르면 그 날짜로 바로 입력해요':view==='clear'?'이번 달 할 일을 빠짐없이 끝냈는지 확인해요':view==='done'?'끝낸 날짜별 기록 · 검색으로 "이거 했나?" 바로 확인':'';
  $('qa').style.display=$('pv').style.display=view==='done'||view==='year'||view==='gcal'||view==='slack'?'none':'';
  if(view==='gcal'){if(!$('gcform'))$('list').innerHTML=vGcal();updGcal();return}
  if(!ready)return;
  if(view==='slack'){if(sst.connected||!$('slform'))$('list').innerHTML=vSlack();return}
  const list=[...tasks.values()].filter(match);
  if(view==='up')view='today',tdMode='list';if(view==='board')view='today',tdMode='board';
  $('list').innerHTML=view==='today'?vTodo(list):view==='board'?vBoard(list):view==='up'?vUp(list):view==='year'?vYear(list):view==='month'?vMonth(list):view==='clear'?vClear(list):view==='done'?vDone(list):vAll(list,lab)}

/* ---- writes (local file via main process) ---- */
const clone=o=>JSON.parse(JSON.stringify(o));
const strip=o=>clone(o);
const newId=()=>'t'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
let readOnly=false;
async function persist(){if(readOnly){toast('파일을 읽지 못한 상태라 저장하지 않았어요');return}try{await window.api.save([...tasks.values()].map(strip))}catch(e){toast('저장 못 했어요: '+(e&&e.message||'오류'))}}
async function put(id,o){if(readOnly){toast('파일을 읽지 못한 상태라 저장하지 않았어요');return}tasks.set(id,{...clone(o),id});render();await persist()}
async function del(id){tasks.delete(id);render();await persist()}
let undoFn=null,tt=0;
function toast(m,u,label){$('tm').textContent=m;undoFn=u||null;$('tu').textContent=label||'되돌리기';$('tu').style.display=u?'':'none';$('toast').classList.add('on');clearTimeout(tt);tt=setTimeout(()=>$('toast').classList.remove('on'),u?(label?60000:6000):3000)}
$('tu').onclick=()=>{const f=undoFn;undoFn=null;$('toast').classList.remove('on');f&&f()};
const nowISO=()=>new Date().toISOString();

async function complete(id,hIdx){
  const t=tasks.get(id);if(!t||!db)return;const prev=clone(t),T=today();let n,msg;
  if(hIdx!=null){const h=prev.history||[];if(hIdx!==h.length-1){toast('가장 최근 완료만 되돌릴 수 있어요');return}
    n={...prev,due:h[hIdx].due,history:h.slice(0,-1),updatedAt:nowISO()};msg='완료를 취소했어요'}
  else if(t.status==='done'){n={...prev,status:'todo',doneAt:null,history:(prev.history||[]).slice(0,-1),updatedAt:nowISO()};msg='다시 할 일로 돌렸어요'}
  else if(t.rrule&&t.due){n={...prev,due:next(t.due,t.rrule),myDay:null,stage:undefined,stageAt:undefined,...(prev.subtasks?{subtasks:prev.subtasks.map(s=>({...s,done:false}))}:{}),history:[...(prev.history||[]),{due:t.due,doneAt:T}].slice(-40),updatedAt:nowISO()};msg=`완료 · 다음 회차 ${long(n.due)}`}
  else{n={...prev,status:'done',doneAt:T,stage:undefined,stageAt:undefined,history:[...(prev.history||[]),{due:t.due||T,doneAt:T}].slice(-40),updatedAt:nowISO()};msg='완료했어요'}
  await put(id,n);toast(msg,()=>put(id,prev))}

function checkAnim(row){
  const id=row.dataset.id,h=row.dataset.h!=null?+row.dataset.h:null;
  if(busy.has(id))return;busy.add(id);
  if(!row.classList.contains('dn')){row.classList.add('chk');setTimeout(()=>complete(id,h).finally(()=>busy.delete(id)),380)}
  else complete(id,h).finally(()=>busy.delete(id))}

async function setStage(id,s){
  const t=tasks.get(id);if(!t||!STG[s])return;const prev=clone(t),n={...prev,updatedAt:nowISO()};
  if(t.status==='done'){if(t.rrule)return;n.status='todo';n.doneAt=null;n.history=(prev.history||[]).slice(0,-1)}
  else if(stg(t)===s)return;
  if(s==='todo'){delete n.stage;delete n.stageAt}else{n.stage=s;n.stageAt=today()}
  await put(id,n);toast(`${STG[s]}(으)로 옮겼어요`,()=>put(id,prev))}
async function toggleMy(id){const t=tasks.get(id);if(!t)return;const n={...clone(t),myDay:t.myDay===today()?null:today(),updatedAt:nowISO()};await put(id,n);toast(n.myDay?'오늘 할 일에 추가했어요':'오늘 할 일에서 뺐어요')}

async function resched(){const T=today(),ov=[...tasks.values()].filter(isOver);for(const t of ov)await put(t.id,{...clone(t),due:T,updatedAt:nowISO()});toast(`${ov.length}개를 오늘로 옮겼어요`)}

async function addQuick(){
  const v=$('q').value.trim();if(!v||!db)return;const p=parseQuick(v);if(!p.title){toast('제목을 입력해 주세요');return}
  const lab=view.startsWith('L:')?view.slice(2):null;if(lab&&!p.labels.includes(lab))p.labels.push(lab);
  const T=today();let my=null;
  if((view==='today'||view==='board')&&!p.due)p.due=T;
  const now=nowISO(),ref={id:newId()};
  $('q').value='';preview();
  await put(ref.id,{...p,notes:'',status:'todo',myDay:my,project:'총무',history:[],source:'local',externalId:'',createdAt:now,updatedAt:now});
  toast(`추가했어요 · ${p.due?long(p.due)+(view==='today'&&p.due!==T?' (오늘 목록엔 안 보여요)':''):'날짜 없음'}${p.rrule?' · '+rrLabel(p.rrule):''}`)}

function preview(){
  const v=$('q').value.trim();if(!v){$('pv').innerHTML='';return}
  const p=parseQuick(v);
  $('pv').innerHTML=`<span class="chip d">${esc(p.title||'(제목 없음)')}</span>`+(p.due?`<span class="chip">${esc(long(p.due))}</span>`:view==='today'||view==='board'?'<span class="chip">오늘</span>':'')+(p.remindAt?`<span class="chip">${p.remindAt} 알림</span>`:'')+(p.rrule?`<span class="chip r">${esc(rrLabel(p.rrule))}</span>`:'')+p.labels.map(l=>`<span class="chip">#${esc(l)}</span>`).join('')+(p.priority<4?`<span class="chip">!${p.priority}</span>`:'')+(p.assignee?`<span class="chip">@${esc(p.assignee)}</span>`:'')}

/* ---- detail panel ---- */
function edRule(){const F=$('ef').value;if(!F)return'';const n=Math.max(1,+$('ei').value||1),due=$('edue').value;let D=null;if(F==='MONTHLY'||F==='YEARLY')D=$('eend').checked?-1:due?P(due).getDate():null;return toRR({F,I:n,D})}
function edNext(){const rr=edRule(),due=$('edue').value;$('eend').parentElement.style.visibility=/MONTHLY|YEARLY/.test($('ef').value)?'visible':'hidden';
  if(!rr||!due){$('enx').textContent=rr?'반복하려면 기한을 정해 주세요':'';return}let d=due;const a=[];for(let i=0;i<3;i++){d=next(d,rr);a.push(md(d))}$('enx').textContent=`${rrLabel(rr)} · 다음 ${a.join(', ')}`}
function setMy(on){edMy=on;$('emy').classList.toggle('on',on);$('emyt').textContent=on?'오늘 할 일에 추가됨':'오늘 할 일에 추가'}
let edSubs=[],edLinks=[];
const linkName=l=>l.title||(/^https?:/i.test(l.url)?l.url.replace(/^https?:\/\/(www\.)?/i,'').replace(/[?#].*$/,'').replace(/\/$/,''):l.url.replace(/[\\/]+$/,'').split(/[\\/]/).pop()||l.url);
function edLists(){
  $('esl').innerHTML=edSubs.map(s=>`<div class="si${s.done?' dn':''}" data-s="${esc(s.id)}"><button class="ck" type="button" aria-label="${s.done?'완료 취소':'완료'}">${I.chk}</button><span class="tt">${esc(s.title)}</span><button class="x" type="button" data-del aria-label="하위 항목 삭제"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`).join('');
  $('ell').innerHTML=edLinks.map((l,i)=>`<div class="si" data-l="${i}">${/^https?:/i.test(l.url)?`<a class="lk" href="${esc(l.url)}" target="_blank" rel="noopener" title="${esc(l.url)}">${esc(linkName(l))}</a>`:`<button class="lk" type="button" data-open title="${esc(l.url)}">${esc(linkName(l))}</button>`}<button class="x" type="button" data-del aria-label="링크 삭제"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`).join('')}
// 하위 항목·링크는 저장 버튼 없이 바로 반영(새로 만드는 중이면 저장할 때 함께)
async function edCommit(){edLists();const t=edId&&tasks.get(edId);if(t)await put(edId,{...clone(t),subtasks:clone(edSubs),links:clone(edLinks),updatedAt:nowISO()})}
$('esn').onkeydown=e=>{if(e.key!=='Enter'||e.isComposing)return;e.preventDefault();const v=$('esn').value.trim();if(!v)return;edSubs.push({id:newId(),title:v,done:false});$('esn').value='';edCommit()};
$('eln').onkeydown=e=>{if(e.key!=='Enter'||e.isComposing)return;e.preventDefault();
  const m=$('eln').value.trim().replace(/^"|"$/g,'').match(/^(.*?)\s*"?((?:https?:\/\/|[a-zA-Z]:[\\/]|\\\\)[^"]*)"?$/);
  if(!m){toast('https:// 주소나 파일·폴더 전체 경로를 넣어 주세요');return}
  edLinks.push({title:m[1].trim(),url:m[2].trim()});$('eln').value='';edCommit()};
$('esl').onclick=e=>{const r=e.target.closest('[data-s]');if(!r)return;const i=edSubs.findIndex(s=>s.id===r.dataset.s);if(i<0)return;if(e.target.closest('[data-del]'))edSubs.splice(i,1);else if(e.target.closest('.ck'))edSubs[i].done=!edSubs[i].done;else return;edCommit()};
$('ell').onclick=async e=>{const r=e.target.closest('[data-l]');if(!r)return;const l=edLinks[+r.dataset.l];
  if(e.target.closest('[data-del]')){edLinks.splice(+r.dataset.l,1);edCommit()}
  else if(e.target.closest('[data-open]')){try{await window.api.openPath(l.url)}catch(x){toast(errMsg(x))}}};
$('etmx').onclick=()=>{$('etm').value=''};
function openEd(id){
  const t=id?tasks.get(id):null;if(id&&!t)return;edId=id;
  $('et').value=t?t.title:'';$('edue').value=t?t.due||'':'';$('epr').value=String(t?t.priority||4:4);
  $('eck').style.setProperty('--p',PC[t?t.priority||4:4]);$('eck').style.display=t?'':'none';
  const r=fromRR(t&&t.rrule);$('ef').value=r?r.F:'';$('ei').value=r?r.I:1;$('eend').checked=!!(r&&r.D===-1);
  $('el').value=t?(t.labels||[]).join(', '):'';$('ea').value=t?t.assignee||'':'';$('en').value=t?t.notes||'':'';
  $('etm').value=t&&t.remindAt||'';$('est').value=t?stg(t):'todo';$('est').disabled=!!(t&&t.status==='done');
  edSubs=clone(t&&t.subtasks||[]);edLinks=clone(t&&t.links||[]);$('esn').value=$('eln').value='';edLists();
  setMy(!!(t&&t.myDay===today()));
  const h=t?t.history||[]:[];$('ehw').style.display=h.length?'':'none';
  $('eh2').innerHTML='<b>완료 기록</b>'+h.slice().reverse().map(x=>`<div>${x.skipped?'건너뜀':'완료'} ${esc(x.doneAt||'')} · 예정 ${esc(x.due)}</div>`).join('');
  $('eskip').style.display=t&&t.rrule&&t.status!=='done'?'':'none';$('edel').style.display=t?'':'none';$('edel').classList.remove('arm');$('edel').textContent='삭제';
  edNext();$('dp').classList.add('on');render();if(!t)setTimeout(()=>$('et').focus(),50)}
const closeEd=()=>{$('dp').classList.remove('on');edId=null;render()};
$('emy').onclick=()=>setMy(!edMy);
$('eck').onclick=async()=>{const id=edId;closeEd();await complete(id)};
$('dp').onsubmit=async e=>{e.preventDefault();if(!db)return;const title=$('et').value.trim();if(!title)return;
  const old=edId?tasks.get(edId):null,id=edId||newId(),now=nowISO();
  const f={title,due:$('edue').value||null,priority:+$('epr').value,rrule:edRule(),labels:$('el').value.split(/[,\s]+/).map(x=>x.replace(/^#/,'')).filter(Boolean),assignee:$('ea').value.trim(),notes:$('en').value.trim(),myDay:edMy?today():null,updatedAt:now};
  if(f.rrule&&!f.due){toast('반복하려면 기한을 정해 주세요');return}
  const tm=$('etm').value,s=$('est').value;
  if(tm&&!f.due&&!f.myDay)f.due=today();
  Object.assign(f,{remindAt:tm||undefined,subtasks:clone(edSubs),links:clone(edLinks)});
  if(!(old&&old.status==='done')&&s!==(old?stg(old):'todo'))Object.assign(f,s==='todo'?{stage:undefined,stageAt:undefined}:{stage:s,stageAt:today()});
  const o=old?{...clone(old),...f}:{...f,status:'todo',project:'총무',history:[],source:'local',externalId:'',createdAt:now};
  closeEd();await put(id,o);toast(old?'저장했어요':'추가했어요')};
$('eskip').onclick=async()=>{const t=tasks.get(edId);if(!t)return;const prev=clone(t),id=edId;const n={...prev,due:next(t.due,t.rrule),myDay:null,history:[...(prev.history||[]),{due:t.due,doneAt:today(),skipped:true}].slice(-40),updatedAt:nowISO()};closeEd();await put(id,n);toast(`건너뜀 · 다음 회차 ${long(n.due)}`,()=>put(id,prev))};
$('edel').onclick=async()=>{const b=$('edel');if(!b.classList.contains('arm')){b.classList.add('arm');b.textContent='한 번 더 누르면 삭제';return}
  const id=edId,prev=clone(tasks.get(id));closeEd();await del(id);toast('삭제했어요',()=>put(id,prev))};
$('ecl').onclick=closeEd;
['ef','ei','edue','eend'].forEach(i=>$(i).addEventListener('input',edNext));

/* ---- events ---- */
$('qa').onsubmit=e=>{e.preventDefault();addQuick()};
$('q').addEventListener('input',preview);
$('s').addEventListener('input',()=>{if(q()&&(view==='today'||view==='up'))view='all';render()});
$('side').onclick=e=>{if(e.target.closest('#lt')){labOpen=$('lt').getAttribute('aria-expanded')!=='true';try{localStorage.setItem('abter.labOpen',labOpen?'1':'0')}catch{}if(!labOpen&&String(view).startsWith('L:'))view='today';render();return}const b=e.target.closest('.nv');if(!b)return;view=b.dataset.v;if(view==='slack')slLoad();if(edId)$('dp').classList.remove('on'),edId=null;render();$('mainwrap').scrollIntoView?.({block:'start'})};
let dragId=null;
$('list').addEventListener('dragstart',e=>{const r=e.target.closest&&e.target.closest('.row[draggable]');if(!r)return;dragId=r.dataset.id;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',dragId)});
$('list').addEventListener('dragover',e=>{const c=e.target.closest&&e.target.closest('.kcol');if(!c||!dragId)return;e.preventDefault();document.querySelectorAll('.kcol.over').forEach(x=>x!==c&&x.classList.remove('over'));c.classList.add('over')});
$('list').addEventListener('dragend',()=>{dragId=null;document.querySelectorAll('.kcol.over').forEach(x=>x.classList.remove('over'))});
$('list').addEventListener('drop',e=>{const c=e.target.closest&&e.target.closest('.kcol'),id=dragId;dragId=null;if(!c||!id)return;e.preventDefault();c.classList.remove('over');
  const t=tasks.get(id);if(!t)return;
  if(c.dataset.col==='done'){if(t.status!=='done')complete(id)}else setStage(id,c.dataset.col)});
$('list').onclick=e=>{
  const t=e.target;
  if(t.closest('a'))return;
  {const b=t.closest('[data-sl]');if(b){slAct(b);return}}
  if(t.closest('#mp')){if(--mM<0){mM=11;mY--}render();return}if(t.closest('#mn')){if(++mM>11){mM=0;mY++}render();return}if(t.closest('#mt')){mY=new Date().getFullYear();mM=new Date().getMonth();render();return}
  {const c=t.closest('.cd');if(c&&!t.closest('[data-id]')){$('q').value=c.dataset.d+' ';preview();$('q').focus();return}}
  if(t.closest('#yp')){year--;render();return}if(t.closest('#yn')){year++;render();return}
  {const b=t.closest('#gcform button');if(b){gcAct(b.id);return}}
  const vmb=t.closest('.vm [data-m]');if(vmb){tdMode=vmb.dataset.m;try{localStorage.setItem('abter.tdMode',tdMode)}catch{}render();return}
  if(t.closest('#resched')){resched();return}
  if(t.closest('#tgd')){showDone=!showDone;render();return}
  const r=t.closest('[data-id]');if(!r)return;
  if(t.closest('.ck')){checkAnim(r);return}
  if(t.closest('.sun')){toggleMy(r.dataset.id);return}
  openEd(r.dataset.id)};
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&$('dp').classList.contains('on')){closeEd();return}
  if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key==='q'||e.key==='n'){e.preventDefault();$('q').focus()}
  else if(e.key==='/'){e.preventDefault();$('s').focus()}});
function importArr(a){
  if(a&&!Array.isArray(a)&&Array.isArray(a.tasks))a=a.tasks;
  if(!Array.isArray(a)){toast('배열이나 {tasks:[...]} 형식이어야 해요');return}
  let n=0,u=0;const now=nowISO();
  for(const o of a){if(!o||typeof o.title!=='string'||!o.title.trim())continue;
    const id=typeof o.id==='string'&&/^[\w\-.~:@+]{1,100}$/.test(o.id)?o.id:newId();
    if(tasks.has(id))u++;else n++;
    tasks.set(id,{priority:4,notes:'',rrule:'',assignee:'',myDay:null,project:'총무',source:'import',externalId:'',createdAt:now,...o,id,status:o.status||'todo',history:Array.isArray(o.history)?o.history:[],labels:Array.isArray(o.labels)?o.labels:[],updatedAt:o.updatedAt||now})}
  render();persist();toast(`새로 ${n}개${u?`, 갱신 ${u}개`:''} 가져왔어요`)}
$('exp').onclick=async()=>{const a=[...tasks.values()].map(clone);try{await navigator.clipboard.writeText(JSON.stringify({version:1,tasks:a},null,1));toast(`${a.length}개 항목을 복사했어요`)}catch(e){$('ij').value=JSON.stringify({version:1,tasks:a},null,1);toast('복사가 막혀서 아래 칸에 넣어 뒀어요')}};
$('imp').onclick=()=>{let a;try{a=JSON.parse($('ij').value)}catch(e){toast('JSON 형식이 아니에요');return}importArr(a);$('ij').value=''};
$('impf').onclick=async()=>{const raw=await window.api.importFile();if(raw==null)return;try{importArr(JSON.parse(raw))}catch(e){toast('JSON 형식이 아니에요')}};
$('odir').onclick=()=>window.api.openDataDir();

/* ---- slack ---- */
let sst={},slBox=[],slBusy=false,slErr='';
const errMsg=e=>String(e&&e.message||e).replace(/^Error invoking remote method '[^']+': (Error: )?/,'');
const slNew=()=>{const have=new Set([...tasks.values()].map(t=>t.sourceUrl).filter(Boolean));return slBox.filter(m=>!have.has(m.url))};
function vSlack(){
  if(!sst.connected)return`<form id="slform" class="gc" autocomplete="off"><div class="gstep"><div><div class="gt">슬랙 연결</div><label for="sltok">사용자 토큰 (search:read 권한)</label><input id="sltok" type="password" placeholder="xoxp-…" spellcheck="false"><div class="row2"><button class="btn pri" type="button" data-sl="connect">연결</button></div></div></div></form>`;
  const L=slNew();
  return`<div class="row2"><button class="btn" type="button" data-sl="load"${slBusy?' disabled':''}>${slBusy?'불러오는 중…':'새로고침'}</button><button class="btn" type="button" id="sldis" data-sl="disconnect">연결 해제</button></div>`+
  (slErr?`<div class="msg">${esc(slErr)}</div>`:L.length?L.map(m=>{const d=new Date(m.at);return`<div class="sm"><div class="bd"><div class="tt">${esc(m.text)}</div><div class="mt"><i>${esc(m.from)}</i><i>${d.getMonth()+1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}</i><a href="${esc(m.url)}" target="_blank" rel="noopener">원문</a></div></div><button class="btn pri" type="button" data-sl="add" data-u="${esc(m.url)}">추가</button><button class="btn" type="button" data-sl="skip" data-u="${esc(m.url)}">제외</button></div>`}).join(''):slBusy?'':'<div class="msg">최근 3일 안에 새로 받은 메시지가 없어요.</div>')}
async function slLoad(){
  if(!sst.connected||slBusy)return;slBusy=true;slErr='';if(view==='slack')render();
  try{slBox=await window.api.slack.inbox()}catch(e){slErr=errMsg(e)}
  slBusy=false;if(view==='slack')render();else renderNav()}
async function slAct(b){
  const a=b.dataset.sl,s=window.api.slack,m=slBox.find(x=>x.url===b.dataset.u);
  if(a==='load'){slLoad();return}
  if(a==='disconnect'&&!b.classList.contains('arm')){b.classList.add('arm');b.textContent='한 번 더 누르면 해제';return}
  b.disabled=true;
  try{
    if(a==='connect'){sst=await s.connect($('sltok').value);render();slLoad()}
    else if(a==='disconnect'){sst=await s.disconnect();slBox=[];slErr='';render()}
    else if(a==='skip'){await s.skip(m.url);slBox=slBox.filter(x=>x!==m);render()}
    else if(a==='add'&&!readOnly){const now=nowISO(),id=newId();
      await put(id,{title:m.text,notes:'',due:today(),rrule:'',status:'todo',priority:4,labels:[],assignee:'',myDay:null,history:[],project:'총무',source:'slack',sourceUrl:m.url,externalId:'',createdAt:now,updatedAt:now});
      toast('오늘 할 일에 추가했어요',()=>del(id))}
    else if(a==='add')toast('파일을 읽지 못한 상태라 저장하지 않았어요');
  }catch(e){toast(errMsg(e))}
  b.disabled=false}


/* ---- google calendar ---- */
let gst={};
function vGcal(){return`<form id="gcform" class="gc" autocomplete="off">
<p class="lead">기한이 있는 할 일을 구글 캘린더의 <b>ABTER 총무</b> 캘린더에 올리고, 5분마다 양쪽 변경을 맞춰요. 캘린더에서 고친 제목·날짜·메모·반복은 앱에도 반영되고, 캘린더에서 새로 만든 일정은 할 일로 들어와요. 앱이 만든 캘린더만 다루고 개인 일정은 보지 않아요.</p>
<div class="gstep"><b>1</b><div><div class="gt">앱 등록 정보</div><div class="gd">구글 클라우드에서 만든 OAuth 클라이언트(데스크톱 앱)의 ID와 보안 비밀번호예요. 이 PC에만 저장돼요.</div>
<label for="gcid">클라이언트 ID</label><input id="gcid" placeholder="xxxx.apps.googleusercontent.com" spellcheck="false">
<label for="gcsec">클라이언트 보안 비밀번호</label><input id="gcsec" type="password" placeholder="GOCSPX-…" spellcheck="false">
<div class="row2"><button class="btn" type="button" id="gcsave">저장</button><span class="mu" id="gcsaved"></span></div></div></div>
<div class="gstep"><b>2</b><div><div class="gt">구글 계정 연결</div><div class="gd">브라우저에서 회사 구글 계정으로 로그인하고 허용을 누르면 돼요.</div>
<div class="row2"><button class="btn pri" type="button" id="gcconn">구글 계정 연결</button></div></div></div>
<div class="gstep"><b>3</b><div><div class="gt">동기화</div><div class="gd" id="gcst">—</div>
<div class="row2"><button class="btn" type="button" id="gcsync">지금 동기화</button><button class="btn" type="button" id="gcopen">구글 캘린더 열기</button><button class="btn" type="button" id="gcdis">연결 해제</button></div></div></div>
</form>`}
function updGcal(){
  if(!$('gcform'))return;const s=gst;
  if(s.hasClient&&!$('gcid').value&&document.activeElement!==$('gcid'))$('gcsaved').textContent='저장된 등록 정보가 있어요';
  $('gcconn').textContent=s.connected?'다시 연결':'구글 계정 연결';
  $('gcconn').disabled=!s.hasClient;
  ['gcsync','gcdis'].forEach(i=>$(i).disabled=!s.connected||s.syncing);$('gcopen').disabled=!s.calendarId;
  const t=s.lastSync?new Date(s.lastSync):null;
  $('gcst').textContent=!s.hasClient?'1단계 등록 정보를 먼저 저장해 주세요.':!s.connected?'아직 연결되지 않았어요.':s.syncing?('동기화하는 중…'+(s.progress?` (${s.progress})`:'')):(s.lastError?'문제: '+s.lastError:'정상')+(t?` · 마지막 동기화 ${t.getMonth()+1}/${t.getDate()} ${String(t.getHours()).padStart(2,'0')}:${String(t.getMinutes()).padStart(2,'0')}`:'');
  $('gcst').className='gd'+(s.lastError&&!s.syncing?' err':'');}
async function gcAct(id){
  const g=window.api.gcal;if(!g)return;
  try{
    if(id==='gcsave'){const a=$('gcid').value.trim(),b=$('gcsec').value.trim();if(!a||!b){toast('ID와 보안 비밀번호를 모두 넣어 주세요');return}gst=await g.setClient(a,b);$('gcid').value='';$('gcsec').value='';$('gcsaved').textContent='저장했어요';}
    else if(id==='gcconn'){toast('브라우저에서 구글 로그인을 마쳐 주세요');gst=await g.connect();toast('구글 계정을 연결했어요');}
    else if(id==='gcsync'){gst=await g.sync();toast(gst.lastError?'동기화 중 문제가 있었어요':'동기화했어요');}
    else if(id==='gcopen'){await g.open()}
    else if(id==='gcdis'){const b=$('gcdis');if(!b.classList.contains('arm')){b.classList.add('arm');b.textContent='한 번 더 누르면 해제';return}gst=await g.disconnect();b.classList.remove('arm');b.textContent='연결 해제';toast('연결을 해제했어요. 캘린더의 일정은 남아 있어요')}
  }catch(e){toast(errMsg(e))}
  renderNav();updGcal()}

/* ---- boot ---- */
function setData(d){
  readOnly=!!d.error;
  tasks=new Map((d.tasks||[]).filter(t=>t&&t.id).map(t=>[t.id,t]));
  if(d.error)$('list').innerHTML='<div class="msg">tasks.json을 읽지 못했어요. 파일 형식을 확인해 주세요. 그동안은 저장하지 않아요.</div>'}
render();
(async()=>{
  const d=await window.api.load();setData(d);ready=true;if(!d.error)render();else renderNav();
  window.api.onExternal(x=>{setData(x);if(!x.error){render();toast('데이터 파일이 바뀌어 다시 불러왔어요')}});
  let updReady=false;
  window.api.onUpdate(u=>{const b=$('upd');if(u.state==='downloading'&&b)b.textContent=`새 버전 ${u.version} 받는 중…`;if(u.state==='ready'){updReady=true;if(b){b.textContent=`${u.version} 재시작해서 업데이트`;b.classList.add('rd')}toast(`새 버전 ${u.version} 준비됨`,()=>window.api.installUpdate(),'재시작해서 업데이트')}});
  if($('upd'))$('upd').onclick=()=>updReady?window.api.installUpdate():window.api.checkUpdate&&window.api.checkUpdate();
  if(window.api.gcal){gst=await window.api.gcal.status();window.api.gcal.onStatus(s=>{gst=s;renderNav();updGcal()});renderNav()}
  if(window.api.onOpenTask)window.api.onOpenTask(id=>{if(tasks.has(id))openEd(id)});
  if(window.api.slack){sst=await window.api.slack.status();slLoad()}
  const inf=await window.api.info();if(inf.acrylic)document.documentElement.classList.add('acrylic');$('dpath').textContent=inf.dataFile;if($('upd'))$('upd').textContent=`v${inf.version} · 업데이트 확인`;$('ver').textContent=`버전 ${inf.version} · 창 열기/숨기기 ${inf.hotkey.replace('Control','Ctrl')}`;
})();
}
// 좁은 창에서 위쪽 탭 줄: 마우스 휠로 가로 스크롤, 선택한 탭이 보이게
(()=>{const sd=document.getElementById('side');if(!sd)return;
  sd.addEventListener('wheel',e=>{if(innerWidth>760||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;sd.scrollLeft+=e.deltaY;e.preventDefault()},{passive:false});
  new MutationObserver(()=>{if(innerWidth>760)return;const a=sd.querySelector('#nm .nv[aria-current="true"]');a&&a.scrollIntoView({inline:'nearest',block:'nearest'})}).observe(document.getElementById('nm'),{childList:true});
})();
