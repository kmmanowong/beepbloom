// ===================== NINJA QUIZ · หน้าเกม =====================
const REMOTE=__REMOTE__, NJDATA=__NJDATA__, NJMETA=__NJMETA__;
const LINKS={home:"__LINK_HOME__",privacy:"__LINK_PRIVACY__",terms:"__LINK_TERMS__"}, MASCOT="__MARK192__", MASC=__NJMASC__, COVER="__NJCOVER__", IC=__NJICONS__;
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const store={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
let UI=store.get("esqLang",null)||((navigator.language||"").toLowerCase().startsWith("th")?"th":"en");
const L=(k,...a)=>{const v=I18N[UI][k]??I18N.th[k];return typeof v==="function"?v(...a):v};
const fmt=n=>Math.round(n||0).toLocaleString("en-US");
const reduced=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
const tx=p=>p?(UI==="th"?p[0]:p[1])||p[0]||"":"";          // [ไทย, อังกฤษ] → ตามภาษาที่เลือก
const tx2=p=>p?(UI==="th"?p[1]:p[0])||"":"";               // อีกภาษา
const NJVER=NJMETA.ver,NARC=NJMETA.arcs.length,IDS=NJMETA.ids,IDX=new Map(IDS.map((id,i)=>[id,i]));
const icon=(k,cls)=>`<img class="nic ${cls||""}" src="${IC[k]}" alt="" width="64" height="64" decoding="async">`;
// ---------- วัน/เวลา (เวลาไทย) ----------
const dayKeyTH=(ms=Date.now())=>new Date(ms+7*36e5).toISOString().slice(0,10);
const dayIdx=day=>Math.floor(Date.parse(day+"T00:00:00Z")/864e5);
const nextMidnightTH=()=>{const d=new Date(Date.now()+7*36e5);return Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()+1)-7*36e5};
function untilMidnightTH(){const s=Math.max(0,nextMidnightTH()-Date.now())/1000;return L("countdown",Math.floor(s/3600),Math.floor(s%3600/60))}
const track=(name,props={})=>{try{window.dispatchEvent(new CustomEvent("beepbloom:analytics",{detail:{game:"ninja-quiz",name,...props,t:Date.now()}}))}catch(e){}};
// ---------- เสียงเอฟเฟกต์ (สังเคราะห์) ----------
const Sound=(()=>{let on=store.get("esqSound",true)!==false,ctx=null;
  const ensure=()=>{if(!ctx){try{ctx=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return null}}if(ctx.state==="suspended")ctx.resume();return ctx};
  function tone(f,d,type,vol,when,slide){const c=ensure();if(!c)return;const t0=c.currentTime+(when||0),o=c.createOscillator(),g=c.createGain();o.type=type||"sine";o.frequency.setValueAtTime(f,t0);
    if(slide)o.frequency.exponentialRampToValueAtTime(slide,t0+d);g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(vol||.07,t0+.01);g.gain.exponentialRampToValueAtTime(.0001,t0+d);o.connect(g).connect(c.destination);o.start(t0);o.stop(t0+d+.02)}
  const fx={click:()=>tone(660,.05,"triangle",.035),hint:()=>tone(520,.12,"sine",.05,0,760),correct:()=>{tone(784,.09,"triangle");tone(1175,.15,"triangle",.06,.08)},wrong:()=>tone(220,.22,"sawtooth",.04,0,150),
    life:()=>[330,262,196].forEach((f,i)=>tone(f,.16,"square",.035,i*.1)),combo:()=>[880,1109,1319].forEach((f,i)=>tone(f,.1,"triangle",.05,i*.06)),rank:()=>[523,659,784,1047,1319].forEach((f,i)=>tone(f,.16,"triangle",.06,i*.09)),
    tick:()=>tone(1200,.03,"square",.02),win:()=>[523,659,784,1047].forEach((f,i)=>tone(f,.18,"triangle",.06,i*.11))};
  return {get on(){return on},toggle(){on=!on;store.set("esqSound",on);if(on){ensure();fx.click()}return on},play(k){if(on&&fx[k])try{fx[k]()}catch(e){}},unlock(){if(on)ensure()}}})();
// ---------- ผู้เล่น (ชื่อ/รหัสอุปกรณ์ใช้ร่วมกับเกมอื่นใน Beepbloom) ----------
const randHex=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>b.toString(16).padStart(2,"0")).join("");
function pid(){let p=store.get("esqPid","");if(!/^[a-f0-9]{24}$/.test(p)){p=randHex(12);store.set("esqPid",p)}return p}
const cleanName=s=>[...String(s||"").replace(/[\u0000-\u001f<>]/g,"").replace(/\s+/g," ").trim()].slice(0,20).join("");
__NAMES__
function funnyName(){for(let k=0;k<30;k++){const a=ANIMALS[Math.floor(Math.random()*ANIMALS.length)],d=ADJS[Math.floor(Math.random()*ADJS.length)],n=(UI==="th"?a[0]+d[0]:d[1]+" "+a[1]);if([...n].length<=20)return n}return UI==="th"?"นินจาฝึกหัด":"Rookie Ninja"}
const myName=()=>{const a=window.BBAuth&&BBAuth.state==="authenticated"&&BBAuth.user&&BBAuth.user.user&&BBAuth.user.user.nickname;return a||cleanName(store.get("esqName",""))};
// ---------- คลังคำถาม: พรีวิวฝังในหน้า · เว็บจริงอยู่ที่เซิร์ฟเวอร์เท่านั้น (ไม่ส่งเฉลยมาที่เครื่อง) ----------
const G=NJDATA?makeNJCore(NJDATA):null;
// ---------- ความคืบหน้าถาวร ----------
const PKEY="njProg",MKEY="njMem",BKEY="njBook",BOOKMAX=150;
function freshProg(){return {v:1,pts:0,runs:0,daily:{},streak:{last:null,count:0,best:0},best:{rush:0,survive:0},arcs:{},pb:{},cnt:{nohint:0,fast:0,perfect:0,made:0,hardA:0},ach:{},set:{cp:null,filler:false,movie:false,tut:false,cat:-1,d:0}}}
function loadP(){const f=freshProg(),p=Object.assign(f,store.get(PKEY,{}));for(const k of ["set","cnt","streak","best"])p[k]=Object.assign(freshProg()[k],p[k]||{});if(!p.arcs||typeof p.arcs!=="object")p.arcs={};return p}
let P=loadP(),MEM=store.get(MKEY,{}),BOOK=store.get(BKEY,[]);   // MEM: id → [เห็น, ถูก, ผิด, วันล่าสุด, เวลาเฉลี่ย×10, เร็วสุด×10, คำใบ้, ล่าสุดถูก]
if(!Array.isArray(BOOK))BOOK=[];
const saveP=()=>store.set(PKEY,P),saveM=()=>store.set(MKEY,MEM),saveB=()=>store.set(BKEY,BOOK);
const CP=()=>P.set.cp||6;
const MD=()=>[0].concat(P.set.filler?[1]:[],P.set.movie?[2]:[]);
const filt=(o={})=>({cp:CP(),md:MD(),cat:o.cat??-1,d:o.d??0});
// จำนวนคำถามตามตัวกรอง (ตารางนับจาก build: cnt[หมวด][จุดสปอยล์-1][ระดับ-1][สื่อ])
function poolCount(f){let n=0;const cats=f.cat>=0?[f.cat]:NJMETA.catn.map((_,i)=>i);let md=f.md.slice();const cn=NJMETA.catn[f.cat];if(cn==="filler"&&!md.includes(1))md.push(1);if(cn==="movie"&&!md.includes(2))md.push(2);
  for(const c of cats)for(let p=0;p<f.cp;p++)for(let d=1;d<=4;d++){if(f.d&&d!==f.d)continue;for(const m of md)n+=NJMETA.cnt[c][p][d-1][m]||0}return n}
function memAdd(r){const m=MEM[r.id]||[0,0,0,0,0,0,0,0];m[0]++;if(r.ok)m[1]++;else m[2]++;m[3]=dayIdx(dayKeyTH());const t10=Math.round(r.t*10);
  m[4]=m[0]>1?Math.round((m[4]*(m[0]-1)+t10)/m[0]):t10;if(r.ok)m[5]=m[5]?Math.min(m[5],t10):t10;if(r.hints)m[6]++;m[7]=r.ok?1:0;MEM[r.id]=m}
function wrongIds(){const out=[];for(const k in MEM){const m=MEM[k];if(m[7]===0)out.push([+k,m[3]])}return out.sort((a,b)=>b[1]-a[1]).map(x=>x[0])}
// ประวัติสำหรับคัดคำถาม (ใหม่/เคยผิด) → บิตตามลำดับคำถามในคลัง
function toB64(set){const b=new Uint8Array(Math.ceil(IDS.length/8));for(const i of set)b[i>>3]|=1<<(i&7);let t="";for(const x of b)t+=String.fromCharCode(x);return btoa(t)}
function histPayload(){const seen=new Set(),wrong=new Set();for(const k in MEM){const i=IDX.get(+k);if(i==null)continue;seen.add(i);if(MEM[k][7]===0)wrong.add(i)}return {seen:toB64(seen),wrong:toB64(wrong),ver:NJVER}}
const RANK_AT=[0,2e3,8e3,25e3,6e4,12e4,25e4,5e5];
const rankOf=b=>RANK_AT.reduce((r,v,i)=>b>=v?i:r,0);
const rankName=r=>L("ranks")[r];
const astars=a=>P.arcs[a]||0;
const arcOpen=a=>a===0||astars(a-1)>0;
const arcsDone=()=>{let n=0;for(let a=0;a<NARC;a++)if(astars(a)>0)n++;return n};
function nextArc(){for(let a=0;a<NARC;a++)if(!astars(a))return a;return NARC-1}
const arcHidden=a=>NJMETA.arcs[a][2]>CP()&&!astars(a);
const arcName=a=>arcHidden(a)?L("arcSecret"):tx(NJMETA.arcs[a]);
function streakNow(){const s=P.streak;if(!s.last)return 0;const d=dayIdx(dayKeyTH())-dayIdx(s.last);return d<=1?s.count:0}
// ---------- คัมภีร์ (บันทึกข้อที่เล่น พร้อมเฉลย) ----------
function bookAdd(res,ans){const byId=new Map(BOOK.map(b=>[b.id,b]));
  res.forEach((r,k)=>{if(!r.card)return;const a=ans[k]||{};byId.delete(r.id);byId.set(r.id,{id:r.id,ok:r.ok,at:Date.now(),you:a.yours||null,c:{q:r.card.q,a:r.card.a,x:r.card.x,d:r.card.d,cat:r.card.cat,md:r.card.md,ty:r.card.ty}})});
  BOOK=[...byId.values()].sort((a,b)=>b.at-a.at).slice(0,BOOKMAX);saveB()}
// ---------- เอนจิน: Local (พรีวิว) / Remote (เว็บจริง) หน้าตาเดียวกัน ----------
function LocalEngine(){let st=null,fin=null;const now=()=>Date.now();
  return {kind:"local",async start(o){const day=dayKeyTH(),h=histPayload(),hist={seen:G.bitsToSet(h.seen),wrong:G.bitsToSet(h.wrong)},seed=Date.now()>>>0,f=filt(o);
      if(o.mode==="daily"){st=G.newState({mode:"daily",qs:G.dailySet(day,NJVER),day,f:{cp:6,md:[0]},seed});st.official=!P.daily[day]}
      else if(o.mode==="path")st=G.newState({mode:"path",qs:G.arcSet(o.arc,seed,hist),arc:o.arc,f,seed});
      else if(o.mode==="rush"||o.mode==="survive"){if(G.countOf({...f,short:o.mode==="rush"})<20)throw {code:"few"};st=G.newState({mode:o.mode,f,seed,histBits:h})}
      else if(o.mode==="review")st=G.newState({mode:"review",qs:G.reviewSet(o.ids||[],seed),f,seed});
      else if(o.mode==="practice"){const qs=G.pickSmart({pool:G.poolOf(f),seed,hist});if(qs.length<5)throw {code:"few"};st=G.newState({mode:"practice",qs,f,seed})}
      else throw {code:"room_local"};
      if(!["rush","survive"].includes(st.mode)&&st.qs.length<3)throw {code:"few"};
      return {sid:"local",mode:st.mode,n:["rush","survive"].includes(st.mode)?null:st.qs.length,arc:st.arc,lives:st.lives,official:st.official,day:st.day}},
    async next(){const r=G.next(st,now());if(r.err==="finished"){fin=fin||G.final(st);if(st.mode==="daily")fin.official=st.official;return {final:fin}}if(r.err)throw {code:r.err};return r},
    async hint(){const r=G.hint(st,now());if(r.err)throw {code:r.err};return r},
    async answer(a){const r=G.answer(st,a,now());if(r.err)throw {code:r.err};if(r.last){fin=G.final(st);if(st.mode==="daily")fin.official=st.official;r.final=fin}return r},
    async result(){return {final:fin}}}}
async function apiCall(path,body,method="POST"){let r;try{r=await fetch(path,method==="POST"?{method,cache:"no-store",headers:{"content-type":"application/json"},body:JSON.stringify(body||{})}:{cache:"no-store"})}catch(e){throw {code:"net"}}
  let j=null;try{j=await r.json()}catch(e){}if(!r.ok||!j)throw {code:(j&&j.error)||(j?"net":"no_api"),status:r.status};return j}
function RemoteEngine(){let sid=null;const call=(p,b)=>apiCall("/api/nj/"+p,b);
  return {kind:"remote",get sid(){return sid},async start(o){const b={pid:pid(),mode:o.mode,name:o.name||myName(),ver:NJVER,f:filt(o)};
      if(o.mode==="path")b.arc=o.arc;if(o.mode==="room")b.code=o.code;if(o.mode==="review")b.ids=o.ids||[];
      if(o.mode!=="daily"&&o.mode!=="room")Object.assign(b,histPayload());
      const j=await call("start",b);sid=j.sid;return j},
    next(){return call("next",{sid})},hint(){return call("hint",{sid})},answer(a){return call("answer",{sid,...a})},result(){return call("result",{sid})}}}
const API=REMOTE?RemoteEngine():null;
async function apiGet(path){if(!REMOTE)throw {code:"off"};return apiCall(path,null,"GET")}
const errMsg=e=>{const c=e&&e.code;if(c==="stale"){let done=true;try{done=!!sessionStorage.getItem("njReloaded");if(!done)sessionStorage.setItem("njReloaded","1")}catch(x){}if(!done)setTimeout(()=>location.reload(),600)}return (L("e")[c])||L("e").net};
// ---------- UI พื้นฐาน ----------
const VIEWS=["home","path","play","result","book","board","settings","room"];
let VIEW="home";
const DOCKV={home:"home",path:"path",book:"book",board:"board",room:"home",settings:"home"};
function show(v){VIEW=v;if(v!=="play"&&window.BBMusic)BBMusic.stop();const dk=$("dock");if(dk){const on=v in DOCKV;dk.hidden=!on;document.body.classList.toggle("dockon",on);dk.querySelectorAll("button").forEach(b=>{if(b.dataset.go===DOCKV[v])b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")})}
  if(v!=="room"&&v!=="result")stopRoomPoll();VIEWS.forEach(x=>{$("v-"+x).hidden=x!==v});document.body.dataset.view=v;const h1=document.querySelector("main>h1.sr-only");if(h1)h1.hidden=v==="result";
  if(v!=="play")window.scrollTo({top:0,behavior:"auto"})}
function go(v,arg){if(v==="play"){show("play");return}const h="#/"+v+(arg!=null?"/"+arg:"");if(location.hash!==h)location.hash=h;else route()}
function route(){if(GAME&&GAME.active)return;{const rm=location.hash.match(/^#\/room\/([A-Z0-9]{6})$/);if(rm){openRoom(rm[1]);return}}const m=location.hash.match(/^#\/(\w+)(?:\/(\d+))?/);const v=m?m[1]:"home";
  if(v==="path")renderPath();else if(v==="book")renderBook();else if(v==="board")renderBoard();else if(v==="settings")renderSettings();else if(v==="room")renderRoomHub();
  else if(v==="daily"){renderHome();setTimeout(()=>startGame({mode:"daily"}),60)}else if(v==="rush"){renderHome();setTimeout(()=>startGame({mode:"rush"}),60)}else renderHome()}
window.addEventListener("hashchange",route);
function toast(t,ms=2400){const el=document.createElement("div");el.className="toast";el.setAttribute("role","status");el.textContent=t;document.body.appendChild(el);setTimeout(()=>el.remove(),ms)}
function popText(t){const el=document.createElement("div");el.className="pop";el.setAttribute("aria-hidden","true");el.textContent=t;document.body.appendChild(el);setTimeout(()=>el.remove(),1100)}
function countUp(el,from,to,ms=700){if(!el)return;if(reduced()){el.textContent=fmt(to);return}const t0=performance.now();const f=t=>{const p=Math.min(1,(t-t0)/ms),e=1-Math.pow(1-p,3);el.textContent=fmt(from+(to-from)*e);if(p<1)requestAnimationFrame(f)};requestAnimationFrame(f)}
// แผ่นล่าง (bottom sheet): เลื่อนได้ในตัว · ปิดด้วย Esc / พื้นหลัง · โฟกัสวนในแผ่น
function overlay(html,onClose,o={}){const host=$("ovl");const prev=document.activeElement;host.innerHTML=`<div class="ovl" role="dialog" aria-modal="true"${o.label?` aria-label="${esc(o.label)}"`:""}><div class="sheet ${o.cls||""}"><span class="grab" aria-hidden="true"></span>${html}</div></div>`;
  const sh=host.querySelector(".sheet"),bg=host.querySelector(".ovl");document.body.classList.add("modal");
  const f=sh.querySelector("button,input,a,select");f&&setTimeout(()=>f.focus({preventScroll:true}),30);
  const k=e=>{if(e.key==="Escape")close();if(e.key==="Tab"){const fs=[...sh.querySelectorAll("button:not([disabled]),input,a[href],select")];if(!fs.length)return;const a=fs[0],z=fs[fs.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}};
  document.addEventListener("keydown",k);if(o.dismiss!==false)bg.addEventListener("click",e=>{if(e.target===bg)close()});
  let closed=false;function close(){if(closed)return;closed=true;document.removeEventListener("keydown",k);host.innerHTML="";document.body.classList.remove("modal");try{prev&&prev.focus({preventScroll:true})}catch(e){}onClose&&onClose()}
  return {close,el:sh}}
function askName(){return new Promise(res=>{const cur=myName();if(cur){res(cur);return}
  const ov=overlay(`<h2>${esc(L("nameH"))}</h2><p class="muted small">${esc(L("nameS"))}</p><div class="typed"><input id="nm-in" maxlength="20" autocomplete="off" aria-label="${esc(L("nameH"))}"><button class="btn ghost" id="nm-rand" type="button" aria-label="${esc(L("nameRand"))}">🎲</button></div><div class="msg" id="nm-msg" role="alert"></div><div class="sheetbar"><button class="btn" id="nm-go" type="button">${esc(L("nameGo"))}</button></div>`,()=>res(null),{label:L("nameH")});
  const inp=$("nm-in");inp.value=funnyName();$("nm-rand").onclick=()=>{inp.value=funnyName()};
  const ok=()=>{const v=cleanName(inp.value);if(!v){$("nm-msg").textContent=L("nameBad");return}store.set("esqName",v);window.BBName&&BBName.render();res(v);res=()=>{};ov.close()};
  $("nm-go").onclick=ok;inp.addEventListener("keydown",e=>{if(e.key==="Enter")ok()})})}
const dChip=(d,sm)=>`<span class="rkb r${d}${sm?" sm":""}">${"DCBA"[4-d]}</span>`;
const modeName=g=>({daily:L("mDaily"),path:L("arcN",(g.arc??0)+1),practice:g.cat>=0?L("cats")[g.cat]:L("mPractice"),rush:L("mRush"),survive:L("mSurvive"),review:L("mReview"),room:L("mDuel")})[g.mode]||"";
const modeLabel=g=>modeName(g);
// ---------- หน้าแรกของเกม ----------
function renderHome(){show("home");const pts=P.pts,r=rankOf(pts),nextAt=RANK_AT[r+1],day=dayKeyTH(),played=P.daily[day],stk=streakNow(),wr=wrongIds().length,na=nextArc(),ad=arcsDone();
  const rp=nextAt?Math.max(3,100*(pts-RANK_AT[r])/(nextAt-RANK_AT[r])):100;
  $("v-home").innerHTML=`<div class="hcol ha">
  <section class="dhero nhero" aria-label="NINJA QUIZ"><img class="gcover" src="${COVER}" alt="NINJA QUIZ" width="1280" height="720" fetchpriority="high" decoding="async"><p class="tag">${esc(L("tagline",fmt(Math.floor(NJMETA.n/100)*100)))}</p></section>
  <button class="status" id="h-status" type="button" aria-label="${esc(rankName(r)+" · "+fmt(pts)+" "+L("ptsU"))}"><span class="rk"><span class="rb">${icon("coin","sm")}</span><span class="rt"><b>${esc(rankName(r))}</b><small>${nextAt?esc(L("toNext",fmt(nextAt-pts))):esc(L("rankMax"))}</small><span class="rbar"><i style="width:${rp}%"></i></span></span></span>
    <span class="sts"><span><b>${fmt(pts)}</b><small>${esc(L("ptsU"))}</small></span><span><b>${icon("fire","xs")} ${stk}</b><small>${esc(L("dayStreak"))}</small></span><span><b>📜 ${ad}/${NARC}</b><small>${esc(L("mPath"))}</small></span></span></button>
  <button class="card spoil" id="h-cp" type="button"><span aria-hidden="true">🛡️</span><span><b>${esc(L("cpNow",CP()))}</b><small>${esc(L("cp")[CP()][1])}${P.set.filler?" · "+esc(L("mdTag")[1]):""}${P.set.movie?" · "+esc(L("mdTag")[2]):""}</small></span><span class="go" aria-hidden="true">›</span></button></div><div class="hcol hb">
  <section class="card daily ndaily" aria-labelledby="h-dh"><div class="dh"><div><small class="eyebrow">${esc(L("dailyEy"))} · ${esc(new Date(day+"T12:00:00Z").toLocaleDateString(L("locale"),{day:"numeric",month:"short"}))}</small><h2 id="h-dh">${esc(L("dailyH"))}</h2>
      <p class="muted small">${esc(L("dailyS"))}</p></div><div class="dic" aria-hidden="true">${icon("scroll")}</div></div>
    <div class="chips"><span class="chip">📝 ${esc(L("dailyChip1"))}</span><span class="chip">🎯 ${esc(L("dailyChip2"))}</span><span class="chip">⚠️ ${esc(L("dailyChip3"))}</span><span class="chip" id="d-live" hidden></span></div>
    ${played?`<div class="done"><b>${esc(L("dailyDone",fmt(played.s),played.ok,played.n))}</b><span class="small muted">${esc(L("dailyNext",untilMidnightTH()))}</span></div><div class="cta2"><button class="btn" id="h-board" type="button">🏆 ${esc(L("seeBoard"))}</button><button class="btn ghost" id="h-dprac" type="button">${esc(L("dailyPractice"))}</button></div>`
      :`<div class="cta2"><button class="btn xl" id="h-daily" type="button">${icon("play","btnic")} ${esc(L("playDaily"))}</button><button class="btn ghost" id="h-board" type="button">🏆 ${esc(L("seeBoard"))}</button></div>`}</section>
  <button class="card row-card cont" id="h-path" type="button"><span class="ic nic-box" aria-hidden="true">${icon("chest")}</span><span class="tt"><small class="eyebrow">${esc(L("contEy"))}</small><b>${esc(L("arcOf",na+1,NARC))} · ${esc(arcName(na))}</b><small>${esc(L("arcsDone",ad,NARC))}</small><span class="bar" aria-hidden="true"><i style="width:${100*ad/NARC}%"></i></span></span><span class="go" aria-hidden="true">›</span></button>
  <div class="modes nmodes">
    <button class="card mode" id="h-prac" type="button">${icon("bulb","mi")}<b>${esc(L("mPractice"))}</b><small>${esc(L("mPracticeS"))}</small></button>
    <button class="card mode" id="h-rush" type="button">${icon("timer","mi")}<b>${esc(L("mRush"))}</b><small>${esc(L("mRushS",P.best.rush||0))}</small></button>
    <button class="card mode" id="h-surv" type="button">${icon("heart","mi")}<b>${esc(L("mSurvive"))}</b><small>${esc(L("mSurviveS",P.best.survive||0))}</small></button>
    <button class="card mode" id="h-room" type="button">${icon("play","mi")}<b>${esc(L("mDuel"))}</b><small>${esc(L("mDuelS"))}</small></button></div>
  <button class="card row-card" id="h-book" type="button"><span class="ic nic-box" aria-hidden="true">${icon("scroll")}</span><span class="tt"><small class="eyebrow">${esc(L("bookEy"))}</small><b>${esc(L("bookH"))}</b><small>${esc(L("bookS",BOOK.length,BOOK.filter(b=>!b.ok).length))}${wr?" · "+esc(L("mReviewS",wr)):""}</small></span><span class="go" aria-hidden="true">›</span></button>
  <section class="card topc" aria-labelledby="h-th"><div class="between"><h3 id="h-th">${icon("trophy","xs")} ${esc(L("topH"))}</h3><button class="link" id="h-board2" type="button">${esc(L("seeAll"))}</button></div><ol class="lb mini" id="h-top"><li class="bstate">${REMOTE?`<span class="spin" aria-hidden="true"></span>`:esc(L("boardOff"))}</li></ol></section></div>
  <p class="disc">${esc(L("disclaimer"))}</p>`;
  const D=$("h-daily");if(D)D.onclick=()=>startGame({mode:"daily"});const DP=$("h-dprac");if(DP)DP.onclick=()=>startGame({mode:"daily"});
  $("h-board").onclick=()=>go("board");$("h-board2").onclick=()=>go("board");$("h-status").onclick=()=>statsSheet();$("h-cp").onclick=()=>spoilerSheet(()=>renderHome());
  $("h-path").onclick=()=>go("path");$("h-book").onclick=()=>go("book");$("h-prac").onclick=()=>practiceSheet();$("h-rush").onclick=()=>startGame({mode:"rush"});$("h-surv").onclick=()=>startGame({mode:"survive"});
  $("h-room").onclick=()=>go("room");
  if(REMOTE){apiGet("/api/nj/daily").then(j=>{const el=$("d-live"),n=j.players||0;if(el&&n>0){el.hidden=false;el.textContent=L("dailyLive",n)}}).catch(()=>{});
    const box=$("h-top");apiGet(`/api/nj/board?type=today&limit=3&pid=${pid()}`).then(j=>{if(!box)return;if(!j.list.length){box.innerHTML=`<li class="bstate">${esc(L("boardFirst"))}</li>`;return}
      box.innerHTML=j.list.slice(0,3).map((p,k)=>`<li class="${p.me?"me":""}"><span class="rk">${["🥇","🥈","🥉"][k]}</span><span class="nm">${esc(p.name)}<small>${p.ok}/${p.n||10}</small></span><span class="sc">${fmt(p.score)}</span></li>`).join("")}).catch(e=>{if(box)box.innerHTML=`<li class="bstate">${esc(errMsg(e))}</li>`})}
  track("game_open")}
function spoilerHTML(id){return `<div class="opt" role="radiogroup" aria-label="${esc(L("cpH"))}" id="${id}">${[1,2,3,4,5,6].map(c=>`<button type="button" role="radio" class="optbtn" data-cp="${c}" aria-checked="${c===P.set.cp}"><span class="e cpn" aria-hidden="true">${c}</span><span><b>${esc(L("cp")[c][0])}</b><small>${esc(L("cp")[c][1])}</small></span></button>`).join("")}</div>`}
function bindSpoiler(root,after){root.querySelectorAll("[data-cp]").forEach(b=>b.onclick=()=>{P.set.cp=+b.dataset.cp;saveP();Sound.play("click");root.querySelectorAll("[data-cp]").forEach(x=>x.setAttribute("aria-checked",String(x===b)));after&&after()})}
function spoilerSheet(after){const ov=overlay(`<h2>🛡️ ${esc(L("cpH"))}</h2><p class="small muted">${esc(L("cpS"))}</p>${spoilerHTML("sp-cp")}
    <label class="switch"><span><b>🎬 ${esc(L("fillerH"))}</b><small class="muted">${esc(L("fillerS"))}</small></span><input type="checkbox" id="sp-fl" ${P.set.filler?"checked":""}></label>
    <label class="switch"><span><b>🎞️ ${esc(L("movieH"))}</b><small class="muted">${esc(L("movieS"))}</small></span><input type="checkbox" id="sp-mv" ${P.set.movie?"checked":""}></label>
    <div class="sheetbar"><button class="btn" id="sp-ok" type="button">${esc(L("close"))}</button></div>`,()=>after&&after(),{label:L("cpH"),cls:"tall"});
  bindSpoiler(ov.el);$("sp-fl").onchange=e=>{P.set.filler=e.target.checked;saveP()};$("sp-mv").onchange=e=>{P.set.movie=e.target.checked;saveP()};$("sp-ok").onclick=()=>ov.close()}
function statsSheet(){const r=rankOf(P.pts);
  const ov=overlay(`<h2>${icon("coin","xs")} ${esc(rankName(r))}</h2><p class="small muted">${fmt(P.pts)} ${esc(L("ptsU"))} · ${esc(L("arcsDone",arcsDone(),NARC))} · ${esc(L("dayStreak"))} ${P.streak.best||0}</p>
    <ol class="lb ranks">${L("ranks").map((n,i)=>`<li class="${i===r?"me":""}"><span class="rk">${i+1}</span><span class="nm">${esc(n)}</span><span class="sc">${fmt(RANK_AT[i])}</span></li>`).join("")}</ol>
    <h3>${esc(UI==="th"?"เหรียญรางวัล":"Badges")}</h3><div class="achs">${ACH.map(([id,e])=>`<div class="ach${P.ach[id]?"":" off"}"><span class="e" aria-hidden="true">${e}</span><b>${esc(L("achs")[id][0])}</b><small>${esc(L("achs")[id][1])}</small></div>`).join("")}</div><div class="sheetbar"><button class="btn ghost" id="st-c" type="button">${esc(L("close"))}</button></div>`,null,{label:rankName(r),cls:"tall"});
  $("st-c").onclick=()=>ov.close()}
// ฝึกวิชา: เลือกหมวด + ระดับภารกิจ
function practiceSheet(){let cat=P.set.cat??-1,d=P.set.d||0;
  const draw=()=>{const n=poolCount(filt({cat,d}));return `<h3 class="small">${esc(L("pracCat"))}</h3><div class="fchips" role="radiogroup" aria-label="${esc(L("pracCat"))}"><button type="button" role="radio" class="fchip" data-cat="-1" aria-checked="${cat<0}">🎲 ${esc(L("catAll"))}</button>${L("cats").map((c,i)=>`<button type="button" role="radio" class="fchip" data-cat="${i}" aria-checked="${cat===i}">${L("catIc")[i]} ${esc(c)}</button>`).join("")}</div>
    <h3 class="small">${esc(L("pracD"))}</h3><div class="fchips" role="radiogroup" aria-label="${esc(L("pracD"))}">${[0,1,2,3,4].map(k=>`<button type="button" role="radio" class="fchip" data-d="${k}" aria-checked="${d===k}">${k?dChip(k,1)+" ":"🎲 "}${esc(L("dShort")[k])}</button>`).join("")}</div>
    <p class="small ${n<5?"warn":"muted"}" aria-live="polite">${esc(n<5?L("pracFew"):L("pracPool",fmt(n)))} · ${esc(L("cpNow",CP()))}</p>`};
  const ov=overlay(`<h2>${icon("bulb","xs")} ${esc(L("pracH"))}</h2><p class="small muted">${esc(L("pracS"))}</p><div id="pr-f">${draw()}</div><div class="sheetbar"><button class="btn" id="pr-go" type="button">${esc(L("startN",10))}</button><button class="btn ghost" id="pr-sp" type="button">🛡️</button><button class="btn ghost" id="pr-c" type="button">${esc(L("close"))}</button></div>`,null,{label:L("pracH"),cls:"tall"});
  const bind=()=>{ov.el.querySelectorAll("[data-cat]").forEach(b=>b.onclick=()=>{cat=+b.dataset.cat;$("pr-f").innerHTML=draw();bind()});ov.el.querySelectorAll("[data-d]").forEach(b=>b.onclick=()=>{d=+b.dataset.d;$("pr-f").innerHTML=draw();bind()});$("pr-go").disabled=poolCount(filt({cat,d}))<5};bind();
  $("pr-go").onclick=()=>{P.set.cat=cat;P.set.d=d;saveP();ov.close();startGame({mode:"practice",cat,d})};$("pr-c").onclick=()=>ov.close();$("pr-sp").onclick=()=>{ov.close();spoilerSheet(()=>practiceSheet())}}
// ---------- เส้นทางนินจา ----------
function renderPath(){show("path");const na=nextArc(),done=arcsDone(),eras=[[0,7,UI==="th"?"นารูโตะ ภาคแรก":"Naruto · Part I"],[7,NARC,UI==="th"?"นารูโตะ ชิปปูเด็น":"Naruto Shippuden"]];
  $("v-path").innerHTML=`<div class="ph"><h2>${icon("chest","xs")} ${esc(L("pathH"))}</h2><p class="muted small">${esc(L("pathS"))}</p></div>
    <section class="card chead"><div class="tt"><b>${esc(L("arcsDone",done,NARC))}</b><small class="muted">${esc(L("cpNow",CP()))}</small><span class="bar" aria-hidden="true"><i style="width:${100*done/NARC}%"></i></span></div><button class="btn dk-only" type="button" id="pa-go2">▶ ${esc(L("goArc",na+1))}</button></section>
    ${eras.map(([a0,a1,t])=>`<h3 class="era">${esc(t)}</h3><ol class="arcs">${Array.from({length:a1-a0},(_,k)=>{const a=a0+k,open=arcOpen(a),s=astars(a),hid=arcHidden(a);
      return `<li><button type="button" class="arc ${open?"":"locked"} ${s?"done":""} ${a===na&&open?"next":""} ${hid?"secret":""}" data-a="${a}"><span class="n">${open?a+1:"🔒"}</span><span class="an"><b>${esc(arcName(a))}</b><small>${open?(s?"★".repeat(s)+"☆".repeat(3-s):esc(L("notYet"))):esc(L("locked"))}</small></span></button></li>`}).join("")}</ol>`).join("")}
    <div class="actdock mb-only"><button class="btn xl block" type="button" id="pa-go">${esc(L("goArc",na+1))}</button></div>`;
  $("pa-go").onclick=$("pa-go2").onclick=()=>arcSheet(na);
  $("v-path").querySelectorAll(".arc").forEach(b=>b.onclick=()=>{const a=+b.dataset.a;if(!arcOpen(a)){toast(L("arcLock"));return}arcSheet(a)});
  const cur=$("v-path").querySelector(".arc.next");if(cur&&na>5)setTimeout(()=>cur.scrollIntoView({block:"center",behavior:"auto"}),30)}
function arcSheet(a){const s=astars(a),hid=arcHidden(a),n=NJMETA.arcs[a][3];
  const ov=overlay(`<small class="eyebrow">${esc(L("pathH"))} · ${esc(L("arcN",a+1))}</small><h2>${esc(arcName(a))} ${s?`<span class="stars" aria-label="${s}/3">${"★".repeat(s)}${"☆".repeat(3-s)}</span>`:""}</h2>
    ${hid?`<p class="small warn">⚠️ ${esc(L("arcSpoil"))}</p>`:""}<p class="small muted">${esc(L("arcSheetS",n))}</p>
    <div class="sheetbar"><button class="btn" id="as-go" type="button">${icon("play","btnic")} ${esc(L("arcPlay"))}</button><button class="btn ghost" id="as-c" type="button">${esc(L("close"))}</button></div>`,null,{label:L("arcN",a+1)});
  $("as-go").onclick=()=>{ov.close();startGame({mode:"path",arc:a})};$("as-c").onclick=()=>ov.close()}
// ---------- คัมภีร์นินจา ----------
let BK={q:"",f:"all",lim:30};
function bookItem(b){const c=b.c;return `<li class="bki ${b.ok?"ok":"no"}"><div class="bq"><span class="bmark" aria-label="${esc(b.ok?L("bookRight"):L("bookWrong"))}">${b.ok?"✓":"✗"}</span><span>${esc(tx(c.q))}</span></div>
  <div class="ba"><small>${esc(L("bookA"))}</small><b>${esc(tx(c.a))}</b>${!b.ok&&b.you?`<small class="you">${esc(L("bookYou"))}: ${esc(tx(b.you))}</small>`:""}</div>${c.x&&tx(c.x)?`<details><summary>${esc(L("bookX"))}</summary><p>${esc(tx(c.x))}</p></details>`:""}
  <div class="bmeta">${dChip(c.d,1)} ${esc(L("cats")[c.cat]||"")}${c.md?` · ${esc(L("mdTag")[c.md])}`:""}</div></li>`}
function renderBook(){show("book");const wr=wrongIds();
  $("v-book").innerHTML=`<div class="ph"><h2>${icon("scroll","xs")} ${esc(L("bookH"))}</h2><p class="muted small">${esc(L("bookPS"))}</p></div>
  ${wr.length>=3?`<button class="btn block" id="bk-rev" type="button">🔁 ${esc(L("mReview"))} · ${esc(L("mReviewS",wr.length))}</button>`:""}
  <div class="bsearch"><input id="bk-q" type="search" inputmode="search" autocomplete="off" spellcheck="false" placeholder="${esc(L("bookQ"))}" aria-label="${esc(L("bookQ"))}" value="${esc(BK.q)}"></div>
  <div class="fchips" role="radiogroup" aria-label="${esc(L("bookFilter"))}" id="bk-f">${[["all",L("all")],["no",L("bookWrong")],["ok",L("bookRight")]].map(([k,t])=>`<button type="button" class="fchip" role="radio" data-f="${k}" aria-checked="${BK.f===k}">${esc(t)}</button>`).join("")}</div>
  <div id="bk-list"></div>`;
  const rv=$("bk-rev");if(rv)rv.onclick=()=>startGame({mode:"review",ids:wr.slice(0,40)});
  const draw=()=>{const q=BK.q.trim().toLowerCase();let list=BOOK.filter(b=>BK.f==="all"||(BK.f==="ok")===!!b.ok);
    if(q)list=list.filter(b=>[b.c.q,b.c.a,b.c.x].some(p=>p&&(String(p[0]).toLowerCase().includes(q)||String(p[1]).toLowerCase().includes(q))));
    const el=$("bk-list");if(!list.length){el.innerHTML=`<div class="card empty">${icon("scroll")}${esc(BOOK.length?L("bookNoHit"):L("bookNone"))}</div>`;return}
    el.innerHTML=`<p class="small muted" aria-live="polite">${esc(L("bookCount",fmt(list.length)))}</p><ul class="blist">${list.slice(0,BK.lim).map(bookItem).join("")}</ul>${list.length>BK.lim?`<button class="btn ghost block" id="bk-more" type="button">${esc(L("showMore",fmt(list.length-BK.lim)))}</button>`:""}`;
    const mo=$("bk-more");if(mo)mo.onclick=()=>{BK.lim+=60;draw()}};
  let tm=0;$("bk-q").addEventListener("input",e=>{clearTimeout(tm);tm=setTimeout(()=>{BK.q=e.target.value;BK.lim=30;draw()},160)});
  $("bk-f").querySelectorAll("[data-f]").forEach(b=>b.onclick=()=>{BK.f=b.dataset.f;BK.lim=30;$("bk-f").querySelectorAll("[data-f]").forEach(x=>x.setAttribute("aria-checked",String(x===b)));draw()});
  draw()}
// ---------- เล่น ----------
let GAME=null;
async function startGame(o){Sound.unlock();let name=null;if(GAME&&GAME.active)return;
  if(o.mode==="daily"||o.mode==="room"){name=await askName();if(!name)return}
  if(!REMOTE&&o.mode==="room"){toast(L("e").room_local);return}
  const eng=REMOTE?API:LocalEngine();
  GAME={...o,eng,active:true,busy:false,q:null,res:[],score:0,streak:0,label:"",timer:0,ans:[],lives:o.mode==="survive"?3:null};
  show("play");$("v-play").innerHTML=`<div class="empty"><span class="spin" aria-hidden="true"></span><span>${esc(L("loading"))}</span></div>`;
  let st;try{st=await eng.start({...o,name})}catch(e){GAME.active=false;const c=e&&e.code;showError(e,["played","not_found","few","full","finished"].includes(c)?null:()=>{if(c==="name_taken")store.del("esqName");GAME=null;startGame(o)},c==="played"&&o.code?o.code:null);return}
  Object.assign(GAME,{n:st.n,arc:st.arc??o.arc,official:st.official,day:st.day,sid:st.sid,score:st.score||0,lives:st.lives??GAME.lives});GAME.label=modeLabel(GAME);
  window.BBMusic&&BBMusic.play("nj",{fast:GAME.mode==="rush"||GAME.mode==="survive"});
  track(GAME.mode+"_start",{arc:GAME.arc,cat:GAME.cat});nextQ()}
function showError(e,retry,room){window.BBMusic&&BBMusic.stop();show("play");$("v-play").innerHTML=`<div class="card empty"><img src="${MASCOT}" alt=""><b>${esc(errMsg(e))}</b><div class="row">${retry?`<button class="btn" id="er-retry" type="button">${esc(L("retry"))}</button>`:""}${room?`<button class="btn" id="er-room" type="button">${esc(L("roomBoard"))}</button>`:""}<button class="btn ghost" id="er-home" type="button">${esc(L("home"))}</button></div></div>`;
  if(retry)$("er-retry").onclick=retry;if(room)$("er-room").onclick=()=>{GAME=null;openRoom(room)};$("er-home").onclick=()=>{GAME=null;go("home")}}
const NETERR=e=>!e||["net","no_api","busy","server"].includes(e.code);
async function call(fn,...a){if(GAME.busy)return null;GAME.busy=true;try{return await GAME.eng[fn](...a)}catch(e){
    if(fn==="answer"&&NETERR(e)){GAME.pendingAns={a:a[0]};return null}toast(errMsg(e),3000);if(e&&(e.code==="no_session"||e.code==="finished")){GAME.active=false;setTimeout(()=>{GAME=null;go("home")},900)}return null}finally{if(GAME)GAME.busy=false}}
async function nextQ(){const r=await call("next");if(!r)return;if(r.final){finish(r.final);return}GAME.q=r.q;GAME.fb=null;GAME.tq=performance.now();
  if(GAME.mode==="rush"){GAME.gleft=r.q.left;GAME.glimit=r.q.limit}else{GAME.left0=r.q.left;GAME.limit=r.q.limit}
  track("question_seen",{k:r.q.k,ty:r.q.ty});renderQ(true)}
const hearts=n=>n==null?"":`<span class="lives" aria-label="${esc(L("livesL",n))}">${[0,1,2].map(i=>`<img class="nic xs ${i<n?"":"lost"}" src="${IC.heart}" alt="" width="64" height="64">`).join("")}</span>`;
function renderQ(fresh){const q=GAME.q,rush=GAME.mode==="rush";
  $("v-play").innerHTML=`<div class="hud"><button class="iconbtn" id="p-exit" type="button" aria-label="${esc(L("exit"))}">✕</button><div class="lab"><b>${esc(GAME.label)}</b><small>${esc(q.n?L("qOf",q.k+1,q.n):L("qEndless",q.k+1))}</small></div>
    <span class="score" aria-label="${esc(L("scoreU"))}">${icon("coin","xs")}<span id="p-s">${fmt(GAME.score)}</span></span></div>
  <div class="tbar${rush?" gl":""}" id="p-tbar"><span class="trk"><i id="p-t"></i></span><span class="ts" id="p-tl" aria-hidden="true"></span></div>
  <div class="subhud"><span class="chip qt">${dChip(q.d,1)} ${esc(L("ty")[q.ty]||"")}</span>${q.md?`<span class="chip mdt">${esc(L("mdTag")[q.md])}</span>`:""}${hearts(q.lives)}<span class="combo" id="p-combo">${q.streak>=2?"🔥 "+q.streak:""}</span></div>
  <article class="qcard nq" aria-labelledby="p-qt"><div class="qtop"><small class="eyebrow">${esc(L("cats")[q.cat]||"")}</small><span class="pot" title="${esc(L("potential"))}">+${fmt(q.potential)}</span></div>
    <h2 id="p-qt" class="qtext">${esc(tx(q.q))}</h2>${q.hints.length?`<ol class="clues" aria-label="${esc(L("hintBtn",q.hints.length,q.hintMax))}">${q.hints.map(h=>`<li>💡 ${esc(tx(h))}</li>`).join("")}</ol>`:""}</article>
  <div id="p-act"><div class="choices nch${q.long?" long":""}" role="group" aria-label="${esc(L("choicesL"))}">${q.choices.map((c,i)=>`<button type="button" class="ch" data-i="${i}"><span class="L" aria-hidden="true">${"ABCD"[i]}</span><span class="nm">${esc(tx(c))}</span></button>`).join("")}</div>
    <div class="hintrow">${q.hintMax?`<button class="btn ghost sm" id="p-hint" type="button" ${q.hints.length>=q.hintMax?"disabled":""}>${icon("bulb","xs")} ${esc(q.hints.length>=q.hintMax?L("hintAll"):L("hintBtn",q.hints.length+1,q.hintMax))} <small>${esc(L("hintCost"))}</small></button>`:`<small class="muted">${esc(L("hintNone"))}</small>`}</div></div>
  <div id="p-fb"></div><div id="p-nx" class="actdock sticky"></div>`;
  document.querySelectorAll(".ch").forEach(b=>b.onclick=()=>choose(+b.dataset.i));const hb=$("p-hint");if(hb)hb.onclick=hint;$("p-exit").onclick=exitGame;
  if(fresh!==false){const f=document.querySelector(".ch");f&&setTimeout(()=>f.focus({preventScroll:true}),60)}
  startTimer()}
function startTimer(){cancelAnimationFrame(GAME.timer);const bar=$("p-t"),tb=$("p-tbar"),tl=$("p-tl"),rush=GAME.mode==="rush",t0=GAME.tq;let lastS=-1;
  const lim=rush?GAME.glimit:GAME.limit,left0=rush?GAME.gleft:GAME.left0,low=rush?10:8;
  const step=()=>{if(!GAME||!GAME.q||GAME.fb)return;const left=Math.max(0,left0-(performance.now()-t0)/1000);
    if(bar)bar.style.transform=`scaleX(${Math.min(1,left/lim)})`;if(tb)tb.classList.toggle("low",left<=low);window.BBMusic&&BBMusic.urgent(left<=low);const sec=Math.ceil(left);if(tl&&sec!==lastS){tl.textContent=sec+"s";if(sec<=5&&sec>0&&lastS!==-1)Sound.play("tick");lastS=sec}
    if(left<=0){answer({why:"timeout"});return}GAME.timer=requestAnimationFrame(step)};GAME.timer=requestAnimationFrame(step)}
async function hint(){if(!GAME||GAME.fb||GAME.q.hints.length>=GAME.q.hintMax)return;Sound.play("hint");const r=await call("hint");if(!r)return;
  const keep={tq:GAME.tq};GAME.q=r.q;GAME.tq=keep.tq;track("hint_used",{k:r.q.hints.length});renderQ(false);const cl=document.querySelector(".clues li:last-child");if(cl)cl.classList.add("new");const f=document.querySelector(".ch");f&&f.focus({preventScroll:true})}
function choose(i){if(!GAME||GAME.fb||GAME.busy)return;const b=document.querySelector(`.ch[data-i="${i}"]`);if(!b||b.disabled)return;answer({choice:i},i)}
async function answer(a,picked){if(!GAME)return;cancelAnimationFrame(GAME.timer);if(GAME.fb||GAME.pendingAns)return;const r=await call("answer",a);
  if(!r){if(GAME&&GAME.pendingAns){GAME.pendingAns.picked=picked;showNetRetry();return}if(GAME&&GAME.active)startTimer();return}applyAnswer(r,a,picked)}
function showNetRetry(){document.querySelectorAll(".ch,#p-hint").forEach(b=>b.disabled=true);
  $("p-fb").innerHTML=`<section class="fbk no" role="alert"><div class="fbh"><b>📡 ${esc(L("rsNetH"))}</b></div><p class="small muted">${esc(L("rsNetS"))}</p><button class="btn block" id="p-retry" type="button">↻ ${esc(L("retry"))}</button></section>`;
  $("p-retry").onclick=retryAnswer;setTimeout(()=>$("p-retry")&&$("p-retry").focus({preventScroll:true}),50)}
async function retryAnswer(){const pa=GAME&&GAME.pendingAns;if(!pa||GAME.busy)return;const btn=$("p-retry");if(btn){btn.disabled=true;btn.textContent="…"}GAME.busy=true;let r=null,err=null;
  try{r=await GAME.eng.answer(pa.a)}catch(e){err=e}finally{GAME.busy=false}
  if(r){GAME.pendingAns=null;$("p-fb").innerHTML="";applyAnswer(r,pa.a,pa.picked);return}
  if(err&&/^(no_question|finished|stale)$/.test(err.code)){GAME.pendingAns=null;try{const j=GAME.eng.result?await GAME.eng.result():null;if(j&&j.final){finish(j.final);return}}catch(e){}toast(L("rsNetDone"),2600);nextQ();return}
  if(btn){btn.disabled=false;btn.textContent="↻ "+L("retry")}toast(errMsg(err),2600)}
function applyAnswer(r,a,picked){GAME.fb=r;const q0=GAME.q;
  GAME.ans[q0.k]={yours:picked!=null?q0.choices[picked]:null};
  GAME.res.push({ok:r.ok});const prev=GAME.score;GAME.score=r.score;GAME.streak=r.streak;const lostLife=GAME.mode==="survive"&&!r.ok;if(r.lives!=null)GAME.lives=r.lives;
  document.querySelectorAll(".ch").forEach((b,k)=>{b.disabled=true;if(k===r.correct)b.classList.add("right");else if(k===picked&&!r.ok)b.classList.add("wrong");else b.classList.add("fade")});
  const hr=document.querySelector(".hintrow");if(hr)hr.remove();
  countUp($("p-s"),prev,GAME.score,500);
  if(r.ok){Sound.play(r.streak>0&&r.streak%5===0?"combo":"correct");popText("+"+fmt(r.breakdown.total))}else Sound.play(lostLife?"life":"wrong");
  if(lostLife){const lv=document.querySelector(".subhud .lives");if(lv)lv.outerHTML=hearts(GAME.lives)}
  track(r.ok?"answer_correct":"answer_wrong",{ty:q0.ty});
  const z=r.breakdown,parts=["base","diffBonus","hintPenalty","speedBonus","streakBonus"].filter(k=>z[k]).map(k=>`<span>${esc(L("bk")[k])} <b>${k==="hintPenalty"?"−":"+"}${fmt(z[k])}</b></span>`).join("");
  const rush=GAME.mode==="rush",c=r.card||{};
  $("p-fb").innerHTML=`<section class="fbk ${r.ok?"ok":"no"}" role="status" aria-live="polite"><div class="fbh"><b>${r.ok?"✓ "+esc(L("okMsg")[r.streak%L("okMsg").length]):r.why==="timeout"?"⏳ "+esc(L("timeout")):"✗ "+esc(L("no"))}${lostLife?" · 💔 "+esc(L("lostLife")):""}</b><span class="reward ${r.ok?"":"zero"}">${r.penalty?`−${r.penalty}s`:"+"+(r.ok?fmt(z.total):"0")}</span></div>
    ${r.ok?"":`<p class="ans"><small>${esc(L("bookA"))}</small><b>${esc(tx(c.a))}</b></p>`}${!rush&&c.x&&tx(c.x)?`<p class="expl">${esc(tx(c.x))}</p>`:""}${r.ok&&parts&&!rush?`<div class="bk">${parts}</div>`:""}</section>`;
  const cb=$("p-combo");if(cb)cb.textContent=r.streak>=2?"🔥 "+r.streak:"";
  if(rush&&r.left!=null){GAME.gleft=r.left;GAME.tq=performance.now()}
  $("p-nx").innerHTML=`<button class="btn xl block" id="p-next" type="button">${esc(r.last?L("seeResult"):L("next"))}</button>`;
  const nb=$("p-next");nb.onclick=()=>{if(r.last)finish(r.final);else nextQ()};
  if(rush&&!r.last){GAME.auto=setTimeout(()=>{if(GAME&&GAME.fb===r)nextQ()},r.ok?700:1800)}
  setTimeout(()=>{nb.focus({preventScroll:true});if(!rush)$("p-fb").scrollIntoView({block:"nearest",behavior:reduced()?"auto":"smooth"})},60)}
async function exitGame(){if(GAME&&!(window.BBResult&&BBResult.confirm?await BBResult.confirm({text:L("exitAsk")}):confirm(L("exitAsk"))))return;if(VIEW!=="play")return;if(GAME){cancelAnimationFrame(GAME.timer);clearTimeout(GAME.auto)}GAME=null;go("home")}
// คีย์ลัด: 1–4 / A–D เลือกคำตอบ · H คำใบ้
document.addEventListener("keydown",e=>{if(VIEW!=="play"||!GAME||!GAME.q||document.body.classList.contains("modal"))return;const t=e.target;if(t&&/INPUT|TEXTAREA|SELECT/.test(t.tagName))return;
  if(GAME.fb)return;const k=e.key.toLowerCase();if(/^[1-4]$/.test(k)){e.preventDefault();choose(+k-1)}else if(/^[a-d]$/.test(k)&&!e.ctrlKey&&!e.metaKey){e.preventDefault();choose("abcd".indexOf(k))}else if(k==="h"){e.preventDefault();hint()}});
// ---------- จบรอบ ----------
const ACH=[["first","🌱",()=>P.runs>=1],["daily1","📜",s=>s.mode==="daily"&&s.official!==false],["perfect","💯",s=>s.perfect],["streak10","🔥",s=>s.best>=10],["rush20","🌀",()=>(P.best.rush||0)>=20],
  ["surv15","❤️",()=>(P.best.survive||0)>=15],["arc5","🎓",()=>arcsDone()>=7],["arc25","🏯",()=>arcsDone()>=NARC],["day7","📅",()=>P.streak.best>=7],["hardA","🅰️",()=>P.cnt.hardA>=30],["nohint","🧠",()=>P.cnt.nohint>=100],["duel","⚔️",()=>P.cnt.made>=1]];
function checkAch(s){const got=[];for(const [id,,f] of ACH){if(!P.ach[id]){let ok=false;try{ok=f(s||{})}catch(e){}if(ok){P.ach[id]=Date.now();got.push(id)}}}return got}
let RESULT=null;
function finish(fin){if(!GAME)return;window.BBMusic&&BBMusic.stop(.8);cancelAnimationFrame(GAME.timer);clearTimeout(GAME.auto);const g=GAME;g.active=false;GAME=null;
  P=loadP();MEM=store.get(MKEY,{});BOOK=store.get(BKEY,[]);if(!Array.isArray(BOOK))BOOK=[];
  const before={pts:P.pts,rank:rankOf(P.pts),arcs:arcsDone()};
  (fin.res||[]).forEach(r=>{memAdd(r);if(r.ok){if(!r.hints)P.cnt.nohint++;if(r.t<3)P.cnt.fast++;if(r.card&&r.card.d===4)P.cnt.hardA++}});
  bookAdd(fin.res||[],g.ans);
  P.pts+=fin.score;P.runs++;if(fin.perfect)P.cnt.perfect++;
  let stars=0,cleared=false,opened=null;
  if(g.mode==="path"){const n=fin.n||1,ok=fin.ok;stars=ok>=Math.ceil(n*.9)?3:ok>=Math.ceil(n*.7)?2:ok>=Math.ceil(n*.5)?1:0;cleared=stars>0;const was=astars(g.arc);P.arcs[g.arc]=Math.max(was,stars);if(!was&&cleared&&g.arc+1<NARC)opened=g.arc+1}
  let streakUp=false;const day=fin.day||dayKeyTH();
  if(g.mode==="daily"&&fin.official!==false&&!P.daily[day]){P.daily[day]={s:fin.score,ok:fin.ok,n:fin.n};
    const s=P.streak,gap=s.last?dayIdx(day)-dayIdx(s.last):99;s.count=gap===1?s.count+1:gap===0?s.count:1;s.last=day;s.best=Math.max(s.best,s.count);streakUp=gap!==0;
    const ks=Object.keys(P.daily).sort();while(ks.length>300)delete P.daily[ks.shift()];track("daily_complete",{s:fin.score})}
  let record=false;if((g.mode==="rush"||g.mode==="survive")&&fin.ok>(P.best[g.mode]||0)){record=(P.best[g.mode]||0)>0;P.best[g.mode]=fin.ok}
  const achs=checkAch({mode:g.mode,perfect:fin.perfect,best:fin.bestStreak,official:fin.official,ok:fin.ok,n:fin.n});
  const pbKey=g.mode==="daily"?"daily":g.mode==="path"?"arc"+g.arc:g.mode==="practice"?"prac":g.mode==="room"||g.mode==="review"?null:g.mode,prevBest=pbKey?(+P.pb[pbKey]||0):0;let cmp=null;
  if(pbKey&&!(g.mode==="daily"&&fin.official===false)){if(fin.score>prevBest){cmp=prevBest>0?{kind:"pb",current:fin.score,previous:prevBest}:(fin.score>0?{kind:"first",current:fin.score}:null);P.pb[pbKey]=fin.score}
    else if(prevBest>0&&fin.score>0&&fin.score>=prevBest*.8)cmp={kind:"near",current:fin.score,best:prevBest};else if(prevBest>0)cmp={kind:"keep",best:prevBest}}
  saveP();saveM();track("run_complete",{mode:g.mode,s:fin.score});
  const after={pts:P.pts,rank:rankOf(P.pts),arcs:arcsDone()};
  RESULT={g,fin,before,after,stars,cleared,opened,record,streakUp,achs,cmp};renderResult();history.replaceState(null,"","#/result");
  try{window.dispatchEvent(new CustomEvent("beepbloom:progress",{detail:{game:"nj",finished:true,achievement:achs.length>0,daily:g.mode==="daily"&&fin.official!==false,delay:3200}}))}catch(e){}}
function resultCfg(R){const {g,fin,before,after}=R,n=fin.n||fin.ok,acc=n?fin.ok/n:0,endless=g.mode==="rush"||g.mode==="survive",cmp=R.cmp;
  const pct=g.mode==="rush"?(fin.ok>=22?1:fin.ok>=16?.9:fin.ok>=10?.75:fin.ok>=5?.55:.2):g.mode==="survive"?(fin.ok>=20?1:fin.ok>=12?.9:fin.ok>=7?.75:fin.ok>=3?.55:.2):acc;
  const tk=BBResult.tone(pct,{near:cmp&&cmp.kind==="near"&&pct<.9});let title=BBResult.titleOf(tk);
  if(g.mode==="room"&&fin.rank&&fin.total>=2)title=fin.rank===1?L("rsWin"):L("rsLose");
  const masc={perfect:"great",amazing:"cheer",great:"score",nice:"thumbs",again:"think",close:"oh"}[tk]||"great";
  const eyebrow=g.mode==="daily"?(fin.official===false?L("rsDailyPrac"):L("rsDailyDone")):g.mode==="path"?(R.cleared?L("rsArcDone",g.arc+1):L("rsArcFail",Math.ceil((fin.n||10)*.5),fin.n||10)):g.label;
  const chips=[];if(g.mode==="path")chips.push({t:"★".repeat(R.stars)+"☆".repeat(3-R.stars),cls:"gold"});if(R.opened!=null)chips.push({t:L("arcOpen",R.opened+1),cls:"cy"});if(fin.perfect)chips.push({t:"✨ "+L("perfect",fmt(fin.perfectBonus)),cls:"gold"});
  if(R.record)chips.push({t:L("newRecord"),cls:"gold"});if(g.mode==="daily"&&fin.official===false)chips.push({t:L("rsPracticeOnly"),cls:"cy"});if(after.rank>before.rank)chips.push({t:L("rankUp",rankName(after.rank)),cls:"gold"});
  if(R.streakUp&&P.streak.count>1)chips.push({t:"🔥 "+L("streakDays",P.streak.count),cls:"gold"});
  const stats=[{v:endless?String(fin.ok):Math.round(acc*100)+"%",l:g.mode==="rush"?L("kRushOk"):g.mode==="survive"?L("kSurv"):L("kAcc")},{v:fin.avg!=null?L("sec",fin.avg.toFixed(1)):"—",l:L("kAvg")},{v:"×"+fin.bestStreak,l:L("kStreak")},{v:String(fin.hints),l:L("kHints")}];
  const na=nextArc();let prim;
  if(g.mode==="room")prim={label:L("rematch"),icon:"⚔️",onClick:()=>rematch()};
  else if(g.mode==="path")prim=R.cleared?(g.arc+1<NARC?{label:L("ctaNextArc",g.arc+2),icon:"📜",onClick:()=>startGame({mode:"path",arc:g.arc+1})}:{label:L("ctaPath"),icon:"📜",onClick:()=>go("path")}):{label:L("ctaTry"),icon:"↻",onClick:()=>startGame({mode:"path",arc:g.arc})};
  else if(g.mode==="daily")prim={label:L("ctaPathGo",na+1),icon:"📜",onClick:()=>startGame({mode:"path",arc:na})};
  else if(g.mode==="review"){const ids=wrongIds();prim=ids.length>=3?{label:L("ctaReviewMore",ids.length),icon:"🔁",onClick:()=>startGame({mode:"review",ids:ids.slice(0,40)})}:{label:L("ctaPathGo",na+1),icon:"📜",onClick:()=>startGame({mode:"path",arc:na})}}
  else prim={label:cmp&&cmp.kind==="near"||endless?L("ctaTry"):L("ctaAgain"),icon:"↻",onClick:()=>startGame({mode:g.mode,cat:g.cat,d:g.d})};
  const prog=[];
  prog.push({label:L("progArcs"),from:before.arcs,to:after.arcs,max:NARC,fmt:v=>fmt(v)});
  const nextAt=RANK_AT[after.rank+1],base=RANK_AT[after.rank];
  prog.push({label:L("progRank")+": "+rankName(after.rank),from:after.rank>before.rank?base:before.pts,to:after.pts,max:nextAt||after.pts,text:fmt(after.pts)+(nextAt?" / "+fmt(nextAt):""),fmt});
  let ranking=null;
  if(g.mode==="daily")ranking={title:L("rsToday"),main:fin.rank?"#"+fin.rank:"",sub:fin.better!=null?L("topPct",fin.better):fin.total?L("rsRankOf",fin.rank,fin.total):"",note:fin.official===false?L("practiceNote"):!REMOTE?L("boardOff"):"",
    daily:{streakLabel:L("dayStreak"),streak:"🔥 "+P.streak.count,tomorrow:L("rsTomorrow"),resetAt:nextMidnightTH()},link:REMOTE?{label:L("rsViewBoard"),onClick:()=>go("board")}:null};
  else if(g.mode==="room")ranking={title:L("roomBoard"),main:fin.rank?"#"+fin.rank:"",sub:fin.total?L("rsRankOf",fin.rank,fin.total):""};
  let goal=null;const wr=(fin.res||[]).filter(r=>!r.ok).length;
  if(cmp&&cmp.kind==="near")goal={icon:"🏆",title:L("rsGoalPB"),text:L("rsGoalPBT",fmt(cmp.best-cmp.current)),pct:100*cmp.current/cmp.best};
  else if(wr>=2&&g.mode!=="review")goal={icon:"📜",title:L("rsGoalFix"),text:L("rsGoalFixT",wr),pct:100*(n-wr)/Math.max(1,n)};
  else if(nextAt)goal={icon:"🌀",title:L("rsGoalRank"),text:L("rankNext",fmt(nextAt-after.pts),rankName(after.rank+1)),pct:100*(after.pts-base)/(nextAt-base)};
  const rw=[];if(R.achs.length)rw.push(`<div class="achs">${R.achs.map(id=>{const a=ACH.find(x=>x[0]===id);return `<div class="ach"><span class="e" aria-hidden="true">${a[1]}</span><b>${esc(L("achs")[id][0])}</b><small>${esc(L("achs")[id][1])}</small></div>`}).join("")}</div>`);
  const more=[];if(REMOTE&&g.mode==="daily")more.push({label:L("rsViewBoard"),icon:"🏆",onClick:()=>go("board")});
  if(wr&&g.mode!=="review")more.push({label:L("mReview"),icon:"🔁",onClick:()=>{const ids=(fin.res||[]).filter(r=>!r.ok).map(r=>r.id).concat(wrongIds()).filter((x,i,a)=>a.indexOf(x)===i);startGame({mode:"review",ids:ids.slice(0,40)})}});
  if(g.mode==="daily")more.push({label:L("dailyPractice"),icon:"🔁",onClick:()=>startGame({mode:"daily"})});
  if(g.mode!=="rush")more.push({label:L("mRush"),icon:"🌀",onClick:()=>startGame({mode:"rush"})});
  more.push({label:L("bookH"),icon:"📜",onClick:()=>go("book")},{label:L("rsHome"),icon:"🏠",onClick:()=>go("home")},{label:L("rsOther"),icon:"🎮",onClick:()=>{location.href=LINKS.home}});
  const celebrate=fin.perfect||(cmp&&cmp.kind==="pb")||after.rank>before.rank||R.achs.length||R.stars===3?(after.rank>before.rank||fin.perfect?"big":true):false;
  const sd=shareData();
  return {theme:"nj",tone:tk,eyebrow,title,who:myName()||"",fmt,mascot:MASC[masc]||MASC.great,score:{value:fin.score,label:L("rsScore")},scoreSub:g.mode==="rush"?L("rsRushOk",fin.ok):g.mode==="survive"?L("rsSurvOk",fin.ok):L("rsOk",fin.ok,n),compare:cmp,chips,stats,
    primary:prim,secondary:[{label:L("ctaChallenge"),icon:"⚔️",onClick:()=>challengeFromRun()},{label:L("ctaShare"),icon:"📤",kind:"share"}],
    share:{getCard:story=>drawCard(story),fileName:story=>cardName(story),text:sd.text,short:sd.short,caption:sd.text+"\n\n"+L("tags"),url:sd.u,alt:L("cardAlt"),save:DL?(blob,name)=>DL.save({filename:name,data:blob}):null,onShared:t=>track("share_target",{t})},
    progress:prog,ranking,nextGoal:goal,rewards:rw.length?{title:L("rsRewards"),html:rw.join("")}:null,
    review:{ok:fin.ok,wrong:(fin.res||[]).length-fin.ok,items:()=>(fin.res||[]).map((r,k)=>{const a=g.ans[k]||{},c=r.card||{};return {ok:r.ok,q:`${k+1}. ${tx(c.q)}`,yours:a.yours?tx(a.yours):r.why==="timeout"?L("timeout"):"—",answer:tx(c.a),note:tx(c.x),pts:r.pts?"+"+fmt(r.pts):""}})},
    more,celebrate,sound:()=>Sound.play(after.rank>before.rank?"rank":"win")}}
function cardName(story){const d=new Date(),p=k=>String(k).padStart(2,"0");return `beepbloom-ninja-quiz_${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${story?"_story":""}.png`}
function renderResult(){const R=RESULT;if(!R){go("home");return}show("result");
  $("v-result").innerHTML=`<div id="r-bbr"></div><p class="disc">${esc(L("disclaimer"))}</p>`;
  BBResult.render($("r-bbr"),resultCfg(R));
  if(R.g.mode==="room")showRoomBoard(R.g.code,true)}
// ---------- การ์ดแชร์ (สร้างในเครื่อง) ----------
const SITE="__SITE__",REALWEB=/^https?:$/.test(location.protocol)&&!/claude|anthropic|localhost|127\.0\.0\.1/.test(location.hostname);
const siteBase=()=>REALWEB?location.origin:SITE,GAMEURL=()=>siteBase()+"/games/ninja-quiz"+(UI==="en"?"?lang=en":"");
const roomLink=code=>siteBase()+"/g/"+code+(UI==="en"?"?lang=en":"");
const shareUrl=()=>RESULT&&RESULT.g.mode==="room"&&RESULT.g.code?roomLink(RESULT.g.code):GAMEURL();
let DL=null;try{window.claude&&window.claude.use&&window.claude.use("downloads").then(d=>{DL=d}).catch(()=>{})}catch(e){}
const copyTxt=async(t,tip)=>{try{await navigator.clipboard.writeText(t);toast(tip||L("copied"),2600);return true}catch(e){toast(L("tipNoCopy"),2600);return false}};
function shareData(){const R=RESULT,{g,fin}=R,u=shareUrl();const grid=g.mode==="rush"||g.mode==="survive"?"🌀".repeat(Math.min(fin.ok,15)):(fin.res||[]).map(r=>r.ok?(r.hints?"🟨":"🟩"):"🟥").join("");
  const d={name:myName()||"",s:fmt(fin.score),m:g.label,grid,score:g.mode==="rush"||g.mode==="survive"?`${fin.ok} ✓`:`${fin.ok}/${fin.n}`,rank:rankName(R.after.rank),u};return {u,text:L("shareText",d),short:L("shareX",d)}}
const loadImg=src=>new Promise(r=>{if(!src)return r(null);const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src});
async function drawCard(story){const R=RESULT,{g,fin,after}=R;const W=1080,H=story?1920:1350,c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d");
  try{await Promise.all(['700 64px "Fredoka"','600 40px "Mitr"'].map(f=>document.fonts.load(f)))}catch(e){}
  const bg=x.createLinearGradient(0,0,W,H);bg.addColorStop(0,"#120c2a");bg.addColorStop(.6,"#2a1652");bg.addColorStop(1,"#3a1c3e");x.fillStyle=bg;x.fillRect(0,0,W,H);
  const glow=(cx,cy,r,col)=>{const gg=x.createRadialGradient(cx,cy,0,cx,cy,r);gg.addColorStop(0,col);gg.addColorStop(1,"rgba(0,0,0,0)");x.fillStyle=gg;x.fillRect(0,0,W,H)};glow(W*.2,H*.15,520,"rgba(140,100,240,.35)");glow(W*.9,H*.45,480,"rgba(255,150,60,.2)");glow(W*.5,H,620,"rgba(255,200,90,.12)");
  const F=(w,sz,fam)=>`${w} ${sz}px ${fam||'"Fredoka", Mitr, sans-serif'}`;x.textAlign="center";
  const cov=await loadImg(COVER);const top=story?140:60,cw=W-120,ch=Math.round(cw*720/1280);
  if(cov){x.save();x.beginPath();x.roundRect(60,top,cw,ch,36);x.clip();x.drawImage(cov,60,top,cw,ch);x.restore();x.strokeStyle="rgba(255,190,90,.55)";x.lineWidth=3;x.beginPath();x.roundRect(60,top,cw,ch,36);x.stroke()}
  const by=top+ch+(story?90:50),bx=110,bw=W-220,bh=story?620:520;
  x.fillStyle="rgba(255,255,255,.08)";x.strokeStyle="rgba(255,190,90,.5)";x.lineWidth=3;x.beginPath();x.roundRect(bx,by,bw,bh,44);x.fill();x.stroke();
  x.fillStyle="#ff9a3c";x.beginPath();x.roundRect(W/2-170,by-34,340,68,34);x.fill();x.fillStyle="#1a1030";x.font=F("700",36,'Mitr, "Fredoka", sans-serif');x.fillText(modeName(g).slice(0,22),W/2,by+13);
  x.fillStyle="#fff";x.font=F("700",140);x.fillText(fmt(fin.score),W/2,by+200);x.fillStyle="#c9c1ea";x.font=F("600",32,'Mitr, sans-serif');x.fillText(L("ptsU").toUpperCase(),W/2,by+248);
  const endless=g.mode==="rush"||g.mode==="survive";const k=[[endless?fin.ok+"":fin.acc+"%",endless?L("kRushOk"):L("kAcc")],["🔥 "+fin.bestStreak,L("kStreak")],["📜 "+after.arcs+"/"+NARC,L("mPath")]];
  k.forEach(([v,l],i)=>{const cx=bx+bw*(i+.5)/3;x.fillStyle="#ffd23f";x.font=F("700",56);x.fillText(v,cx,by+360);x.fillStyle="#c9c1ea";x.font=F("500",28,'Mitr, sans-serif');x.fillText(l,cx,by+402)});
  x.fillStyle="#fff";x.font=F("600",38,'Mitr, sans-serif');const nm=(myName()||"").slice(0,20);x.fillText((nm?nm+" · ":"")+rankName(after.rank),W/2,by+bh-40);
  const dy=by+bh+(story?150:100);x.fillStyle="#ffd23f";x.font=F("700",54,'"Fredoka", Mitr, sans-serif');x.fillText(L("cardDare"),W/2,dy);
  x.fillStyle="#ffb36b";x.font=F("600",34,'Mitr, sans-serif');x.fillText(shareUrl().replace(/^https?:\/\//,""),W/2,dy+56);
  return await new Promise(r=>c.toBlob(r,"image/png"))}
// ---------- ดวลกับเพื่อน (ห้อง) ----------
async function challengeFromRun(){const R=RESULT;if(!REMOTE){toast(L("e").room_local,3000);return}const host=await askName();if(!host)return;
  try{const room=await apiCall("/api/nj/rooms",{pid:pid(),host,sid:R.g.sid,label:R.g.label});P.cnt.made++;checkAch({});saveP();track("challenge_created",{from:"result"});showRoomCreated(room)}catch(e){toast(errMsg(e),3000)}}
__QR__
function showRoomCreated(room){remRoom(room.code,room.host);const link=roomLink(room.code);let qr="";try{qr=qrSVG(link)}catch(e){}
  const ov=overlay(`<h2>⚔️ ${esc(L("roomMade"))}</h2><p class="small muted">${esc(room.label||L("mDuel"))} · ${room.n} ${esc(L("qU"))}</p><div class="code" aria-label="${esc(L("roomCode"))}">${room.code.slice(0,3)}-${room.code.slice(3)}</div>
    ${qr?`<div class="qr">${qr}</div>`:""}<div class="btnrow2"><button class="btn" id="rc-share" type="button">${esc(L("shareLink"))}</button><button class="btn ghost" id="rc-copy" type="button">${esc(L("copyLink"))}</button></div>
    ${room.top?"":`<button class="btn block" id="rc-play" type="button">${esc(L("playRoom"))}</button>`}<button class="btn ghost block" id="rc-close" type="button">${esc(L("close"))}</button>`,null,{label:L("roomMade")});
  const text=L("roomShare",room.top?fmt(room.top.score):"",room.label||L("mDuel"),link);
  $("rc-copy").onclick=()=>copyTxt(link);
  $("rc-share").onclick=async()=>{if(navigator.share){try{await navigator.share({text,url:link});return}catch(e){}}copyTxt(text)};
  const pl=$("rc-play");if(pl)pl.onclick=()=>{ov.close();startGame({mode:"room",code:room.code})};$("rc-close").onclick=()=>ov.close()}
function renderRoomHub(){show("room");setTimeout(recentRooms,0);
  $("v-room").innerHTML=`<button class="btn ghost sm back" type="button" id="rm-back">← ${esc(L("back"))}</button><div class="ph"><h2>⚔️ ${esc(L("roomH"))}</h2><p class="muted small">${esc(L("roomS"))}</p></div>
  <section class="card stack"><h3>${esc(L("roomCreateH"))}</h3><label class="small" for="rm-cat">${esc(L("pracCat"))}</label><select id="rm-cat"><option value="-1">🎲 ${esc(L("catAll"))}</option>${L("cats").map((c,i)=>`<option value="${i}">${L("catIc")[i]} ${esc(c)}</option>`).join("")}</select>
    <p class="small muted">${esc(L("cpNow",CP()))} · ${esc(L("roomSpoil"))}</p><button class="btn" id="rm-make" type="button">${esc(L("roomCreate"))}</button><div class="msg" id="rm-msg" role="alert"></div></section>
  <form class="card stack" id="rm-join" autocomplete="off"><h3>🔑 ${esc(L("joinH"))}</h3><div class="joinrow"><input id="rm-code" type="text" maxlength="7" inputmode="text" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go" placeholder="BEE-582" aria-label="${esc(L("roomCode"))}"><button class="btn" type="submit">${esc(L("joinBtn"))}</button></div><div class="msg" id="rm-jmsg" role="alert"></div></form>
  ${REMOTE?"":`<p class="small muted">${esc(L("e").room_local)}</p>`}`;
  $("rm-back").onclick=()=>go("home");
  $("rm-make").onclick=async()=>{if(!REMOTE){$("rm-msg").textContent=L("e").room_local;return}const host=await askName();if(!host)return;const cat=+$("rm-cat").value;
    try{const room=await apiCall("/api/nj/rooms",{pid:pid(),host,f:filt({cat}),label:cat>=0?L("cats")[cat]:null});P.cnt.made++;checkAch({});saveP();track("challenge_created",{from:"hub"});showRoomCreated(room)}catch(e){$("rm-msg").textContent=errMsg(e)}};
  const A="ABCDEFGHJKLMNPQRSTUVWXYZ23456789",norm=s=>[...String(s||"").toUpperCase()].filter(c=>A.includes(c)).join("").slice(0,6);
  $("rm-code").addEventListener("input",e=>{const c=norm(e.target.value);e.target.value=c.length>3?c.slice(0,3)+"-"+c.slice(3):c});
  $("rm-join").onsubmit=e=>{e.preventDefault();const c=norm($("rm-code").value);if(c.length!==6){$("rm-jmsg").textContent=L("joinBad");return}openRoom(c)}}
// ห้องที่เคยเข้า/สร้าง: กลับเข้าห้องเดิมได้หลังออกไป · โค้ดห้องอยู่ใน #/room/<โค้ด> (สลับภาษา/ซิงก์บัญชีแล้วห้องไม่หลุด)
const RKEY="bbRooms_"+location.pathname.split("/").pop().replace(/\.html$/,"");
function roomHash(c){try{const h="#/room/"+c;if(location.hash!==h)history.replaceState(history.state,"",location.pathname+location.search+h)}catch(e){}}
function myRooms(){try{const a=JSON.parse(localStorage.getItem(RKEY)||"[]");return Array.isArray(a)?a.filter(x=>x&&/^[A-Z0-9]{6}$/.test(x.c)&&Date.now()-x.t<7*864e5):[]}catch(e){return[]}}
function remRoom(c,h){if(!c)return;const a=myRooms().filter(x=>x.c!==c);a.unshift({c,h:String(h||"").slice(0,24),t:Date.now()});try{localStorage.setItem(RKEY,JSON.stringify(a.slice(0,6)))}catch(e){}}
function forgetRoom(c){try{localStorage.setItem(RKEY,JSON.stringify(myRooms().filter(x=>x.c!==c)))}catch(e){}}
function recentRooms(){const v=$("v-room"),a=myRooms();if(!v||!a.length||v.querySelector("#rm-recent"))return;const en=UI==="en",s=document.createElement("section");s.className="card stack";s.id="rm-recent";
  s.innerHTML=`<h3>🕘 ${en?"Your recent rooms":"ห้องล่าสุดของคุณ"}</h3><div class="row" style="flex-wrap:wrap;gap:8px">${a.map(x=>`<button class="btn ghost sm" type="button" data-rc="${x.c}">${x.c.slice(0,3)}-${x.c.slice(3)}${x.h?" · "+esc(x.h):""}</button>`).join("")}</div>`;
  const ph=v.querySelector(".ph");if(ph)ph.after(s);else v.prepend(s);s.querySelectorAll("[data-rc]").forEach(b=>b.onclick=()=>openRoom(b.dataset.rc))}
async function openRoom(code){roomHash(code);if(!REMOTE){toast(L("e").room_local);return}show("room");$("v-room").innerHTML=`<div class="empty"><span class="spin" aria-hidden="true"></span>${esc(L("loading"))}</div>`;let room;
  try{room=await apiGet("/api/nj/rooms/"+code);remRoom(room.code||code,room.host)}catch(e){if(e&&e.status===404)forgetRoom(code);$("v-room").innerHTML=`<div class="card empty"><img src="${MASCOT}" alt=""><b>${esc(errMsg(e))}</b><button class="btn" id="ro-h" type="button">${esc(L("home"))}</button></div>`;$("ro-h").onclick=()=>go("home");return}
  $("v-room").innerHTML=`<section class="card hero-r"><small class="eyebrow">NINJA DUEL · ${room.code.slice(0,3)}-${room.code.slice(3)}</small><h2>${esc(L("challenged",room.host))}</h2><p class="small muted">${esc(room.label||L("catAll"))} · ${room.n} ${esc(L("qU"))} · ${esc(L("roomPlayers",room.players))}</p>
    ${room.top?`<p class="small">${esc(L("roomTop"))}</p><div class="who">${esc(room.top.name)}</div><div class="amt"><span>${fmt(room.top.score)}</span><small>${esc(L("ptsU"))}</small></div>`:""}<p class="muted">${esc(L("canBeat"))}</p></section>
    <div class="actdock"><button class="btn xl block" id="ro-acc" type="button">${esc(L("accept"))}</button></div><div id="ro-board"></div>`;
  $("ro-acc").onclick=()=>{track("challenge_accepted");startGame({mode:"room",code})};showRoomBoard(code,false)}
async function showRoomBoard(code,inResult){if(!REMOTE||!code)return;let j;try{j=await apiGet(`/api/nj/rooms/${code}/scores?pid=${pid()}`)}catch(e){return}
  const list=j.list||[];if(!list.length)return;const md=["🥇","🥈","🥉"],top=list[0],second=list[1];
  const html=`<section class="card" id="rbd"><div class="between"><h3>${esc(L("roomBoard"))}</h3><span class="chip">● ${esc(L("roomLive"))}</span></div>
    <div class="cmp" role="table" aria-label="${esc(L("roomBoard"))}"><div class="cr hd" role="row"><span role="columnheader">#</span><span role="columnheader">${esc(L("player"))}</span><span role="columnheader">${esc(L("scoreU"))}</span><span role="columnheader">${esc(L("kAcc"))}</span><span role="columnheader">${esc(L("kAvg"))}</span><span role="columnheader">${esc(L("kHints"))}</span></div>
    ${list.map((p,k)=>`<div class="cr${p.me?" me":""}" role="row"><span role="cell">${p.flag?"🚩":k<3?md[k]:k+1}</span><span class="nm" role="cell">${esc(p.name)}${p.me?` <small>(${esc(L("you"))})</small>`:""}</span><span role="cell" class="sc">${fmt(p.score)}</span><span role="cell">${p.n?Math.round(100*p.ok/p.n):0}%</span><span role="cell">${p.avg!=null?p.avg+"s":"—"}</span><span role="cell">${p.hints}</span></div>`).join("")}</div>
    ${second&&!top.flag&&!second.flag&&top.score>second.score?`<p class="small hl">${esc(L("winsBy",top.name,fmt(top.score-second.score)))}</p>`:""}
    <div class="row"><button class="btn sm" id="rb-re" type="button">🔁 ${esc(L("rematch"))}</button></div></section>`;
  if(inResult){const slot=window.BBResult&&BBResult.active?BBResult.active.slot("rank"):null;if(!slot)return;const me=list.find(p=>p.me),tie=second&&top.score===second.score;
    slot.innerHTML=html.replace('<section class="card" id="rbd">','<div id="rbd">').replace(/<div class="between">.*?<\/div>/,"").replace(/<div class="row">.*?<\/div><\/section>$/,"</div>");
    const h=document.getElementById("bbr-h1");if(h&&me&&second)h.textContent=tie&&me.score===top.score?L("rsTie"):me===top?L("rsWin"):L("rsLose");startRoomPoll(code,inResult);return}
  const host=$("ro-board");if(!host)return;const prev=document.getElementById("rbd");if(prev)prev.remove();
  if(!inResult&&list.some(p=>p.me)){const ac=$("ro-acc");if(ac)ac.outerHTML=`<p class="small hl">${esc(L("e").played)}</p>`}
  const d=document.createElement("div");d.innerHTML=html;host.appendChild(d.firstChild);
  $("rb-re").onclick=()=>rematch();startRoomPoll(code,inResult)}
let RPOLL=null;
function stopRoomPoll(){if(RPOLL){clearInterval(RPOLL.t);RPOLL=null}}
function startRoomPoll(code,inResult){if(RPOLL&&RPOLL.code===code)return;stopRoomPoll();const v=VIEW;RPOLL={code,t:setInterval(()=>{if(VIEW!==v||document.hidden)return;showRoomBoard(code,inResult)},15000)}}
async function rematch(){if(!REMOTE){toast(L("e").room_local,3000);return}const host=await askName();if(!host)return;
  try{const room=await apiCall("/api/nj/rooms",{pid:pid(),host,f:filt({})});P.cnt.made++;saveP();track("challenge_created",{from:"rematch"});showRoomCreated(room)}catch(e){toast(errMsg(e),3000)}}
// ---------- อันดับ ----------
let BTAB="today";
async function renderBoard(){show("board");$("v-board").innerHTML=`<div class="ph"><h2>${icon("trophy","xs")} ${esc(L("boardH"))}</h2><p class="muted small">${esc(L("boardS"))}</p></div>
  <div class="seg wide" role="tablist"><button role="tab" id="b-today" aria-selected="${BTAB==="today"}">${esc(L("today"))}</button><button role="tab" id="b-week" aria-selected="${BTAB==="week"}">${esc(L("week"))}</button></div><div id="b-list"><div class="empty"><span class="spin" aria-hidden="true"></span></div></div><p class="small muted" id="b-me"></p>`;
  $("b-today").onclick=()=>{BTAB="today";renderBoard()};$("b-week").onclick=()=>{BTAB="week";renderBoard()};
  const el=$("b-list");if(!REMOTE){el.innerHTML=`<div class="card empty"><img src="${MASCOT}" alt="">${esc(L("boardOff"))}</div>`;return}
  let j;try{j=await apiGet(`/api/nj/board?type=${BTAB}&pid=${pid()}`)}catch(e){el.innerHTML=`<div class="card empty"><img src="${MASCOT}" alt="">${esc(errMsg(e))}<button class="btn sm" id="b-retry" type="button">${esc(L("retry"))}</button></div>`;$("b-retry").onclick=renderBoard;return}
  if(VIEW!=="board")return;
  if(!j.list.length){el.innerHTML=`<div class="card empty"><img src="${MASCOT}" alt="">${esc(L("boardEmpty"))}<button class="btn sm" id="b-play" type="button">${esc(L("playDaily"))}</button></div>`;$("b-play").onclick=()=>startGame({mode:"daily"});return}
  const md=["🥇","🥈","🥉"];let r=0;el.innerHTML=`<ol class="lb">${j.list.map(p=>{const lab=p.flag?"🚩":r<3?md[r]:r+1;r++;return `<li class="${p.me?"me":""}"><span class="rk" ${p.flag?`title="${esc(L("flag"))}"`:""}>${lab}</span><span class="nm">${esc(p.name)}${p.me?` · ${esc(L("you"))}`:""}<small>${BTAB==="week"?esc(L("days",p.days)):p.ok+"/"+(p.n||10)+" · 💡"+(p.hints||0)}</small></span><span class="sc">${fmt(p.score)}</span></li>`}).join("")}</ol>`;
  if(j.me&&!j.list.some(p=>p.me))$("b-me").textContent=L("mine",j.me.rank,j.total)}
// ---------- ตั้งค่า ----------
function renderSettings(){show("settings");
  $("v-settings").innerHTML=`<button class="btn ghost sm back" type="button" id="s-back">← ${esc(L("back"))}</button><div class="ph"><h2>${esc(L("setH"))}</h2></div>
  <section class="card stack"><h3>🛡️ ${esc(L("cpH"))}</h3><p class="small muted">${esc(L("cpS"))}</p>${spoilerHTML("s-cp")}</section>
  <label class="switch"><span><b>🎬 ${esc(L("fillerH"))}</b><small class="muted">${esc(L("fillerS"))}</small></span><input type="checkbox" id="s-fl" ${P.set.filler?"checked":""}></label>
  <label class="switch"><span><b>🎞️ ${esc(L("movieH"))}</b><small class="muted">${esc(L("movieS"))}</small></span><input type="checkbox" id="s-mv" ${P.set.movie?"checked":""}></label>
  <label class="switch"><span><b>🎵 ${UI==="th"?"เพลงประกอบตอนเล่น":"In-game music"}</b><small class="muted">${UI==="th"?"ดนตรีเร้าใจระหว่างเล่น และเร่งจังหวะเมื่อเวลาใกล้หมด (ปิดเสียงทั้งหมดได้ที่ปุ่มลำโพง)":"Upbeat music while you play that speeds up when time runs low. The speaker button mutes everything."}</small></span><input type="checkbox" id="s-music" ${window.BBMusic&&BBMusic.on?"checked":""}></label>
  <div class="btnrow"><button class="btn ghost" type="button" data-bbsave>💾 ${UI==="th"?"ย้ายเซฟไปเครื่องอื่น (สร้าง/ใส่รหัส)":"Move save to another device (code)"}</button><button class="btn ghost" id="s-tut" type="button">${esc(L("tutAgain"))}</button><button class="btn danger" id="s-reset" type="button">${esc(L("resetH"))}</button></div>
  <p class="small muted">${esc(L("privacyNote"))} · <a href="${LINKS.privacy}">${esc(L("privacy"))}</a> · <a href="${LINKS.terms}">${esc(L("terms"))}</a></p><p class="disc">${esc(L("disclaimer"))}</p>`;
  $("s-back").onclick=()=>go("home");bindSpoiler($("v-settings"));
  $("s-fl").onchange=e=>{P.set.filler=e.target.checked;saveP()};$("s-mv").onchange=e=>{P.set.movie=e.target.checked;saveP()};
  const sm=$("s-music");if(sm)sm.onchange=e=>{window.BBMusic&&BBMusic.setOn(e.target.checked)};
  $("s-tut").onclick=()=>onboarding(true);
  $("s-reset").onclick=()=>{if(!confirm(L("resetAsk")))return;const keep={...P.set,tut:true};P=freshProg();P.set=keep;MEM={};BOOK=[];saveP();saveM();saveB();toast(L("resetDone"));renderSettings()}}
// ครั้งแรก: วิธีเล่นสั้น ๆ + ถามว่าดูถึงไหนแล้ว (กันสปอยล์)
function onboarding(force){if(P.set.tut&&P.set.cp&&!force)return;
  const ov=overlay(`<div class="onb"><img class="onbimg" src="${COVER}" alt="" width="640" height="360"><h2>${esc(L("onbH"))}</h2><ol class="how">${L("how").map(s=>`<li><span aria-hidden="true">${s[0]}</span><span><b>${esc(s[1])}</b><small>${esc(s[2])}</small></span></li>`).join("")}</ol></div>
   <h3>🛡️ ${esc(L("cpH"))}</h3><p class="small muted">${esc(L("cpS"))}</p>${spoilerHTML("ob-cp")}`,
   ()=>{P.set.tut=true;if(!P.set.cp)P.set.cp=6;saveP();if(VIEW==="home")renderHome()},{cls:"tall",label:L("onbH")});
  ov.el.querySelectorAll("[data-cp]").forEach(b=>b.onclick=()=>{P.set.cp=+b.dataset.cp;saveP();ov.el.querySelectorAll("[data-cp]").forEach(x=>x.setAttribute("aria-checked",String(x===b)));setTimeout(()=>ov.close(),220)})}
// ---------- ภาษา / เสียง ----------
function applyLang(){document.documentElement.lang=UI;document.querySelectorAll("[data-i]").forEach(el=>{const v=L(el.dataset.i);if(typeof v==="string")el.textContent=v});
  document.querySelectorAll(".lang button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.lg===UI)));sndUI()}
function sndUI(){const b=$("snd");b.textContent=Sound.on?"🔊":"🔇";b.setAttribute("aria-pressed",String(Sound.on));b.setAttribute("aria-label",Sound.on?"Sound on":"Sound off")}
document.querySelectorAll(".lang button").forEach(b=>b.onclick=()=>{UI=b.dataset.lg;store.set("esqLang",UI);applyLang();if(VIEW==="play"&&GAME&&GAME.q){GAME.label=modeLabel(GAME);if(!GAME.fb)renderQ(false)}else if(VIEW==="result")renderResult();else route()});
$("snd").onclick=()=>{Sound.toggle();sndUI()};$("gear").onclick=()=>go("settings");
document.querySelectorAll("#dock button").forEach(b=>b.onclick=()=>{Sound.play("click");go(b.dataset.go)});
// ---------- บัญชี (ไม่บังคับ) ----------
window.addEventListener("storage",e=>{if(e.key===PKEY||e.key===MKEY||e.key===BKEY){P=loadP();MEM=store.get(MKEY,{});BOOK=store.get(BKEY,[])||[]}});
window.addEventListener("beepbloom:synced",()=>{P=loadP();MEM=store.get(MKEY,{});if(!GAME||!GAME.active){if(VIEW==="result")return;route()}});
// ---------- เริ่ม ----------
applyLang();
{const q=new URLSearchParams(location.search),code=(q.get("room")||"").toUpperCase().replace(/[^A-Z0-9]/g,"");
  if(code.length===6){history.replaceState(null,"",location.pathname+"#/room/"+code);openRoom(code)}else{if(location.hash==="#/result"||location.hash==="#/play")history.replaceState(null,"",location.pathname+location.search);route()}
  if((!P.set.tut||!P.set.cp)&&code.length!==6&&!/^#\/(daily|rush)/.test(location.hash))setTimeout(()=>onboarding(false),300)}
