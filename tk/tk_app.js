// ===================== คนไทยแท้ต้องตอบได้ (THAI KNOW-IT-ALL) · หน้าเกม =====================
// พอร์ตจาก NINJA QUIZ · พรีวิว (art) ฝังคลังคำถามในหน้าแล้วเล่นในเครื่อง · เว็บจริงคลังอยู่ที่เซิร์ฟเวอร์เท่านั้น (ไม่ส่งเฉลยมาก่อนตอบ)
const REMOTE=__REMOTE__, TKDATA=__TKDATA__, TKMETA=__TKMETA__;
const LINKS={home:"__LINK_HOME__",privacy:"__LINK_PRIVACY__",terms:"__LINK_TERMS__"}, MASCOT="__MARK192__", MASC=__TKMASC__, COVER="__TKCOVER__";
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const store={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
let UI=store.get("esqLang",null)||((navigator.language||"").toLowerCase().startsWith("th")?"th":"en");if(UI!=="th"&&UI!=="en")UI="th";
const L=(k,...a)=>{const v=I18N[UI][k]??I18N.th[k];return typeof v==="function"?v(...a):v};
const fmt=n=>Math.round(n||0).toLocaleString("en-US");
const reduced=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
const TKVER=TKMETA.ver,NCAT=TKMETA.cats.length,TIERS=4,STAGE_Q=8,IDS=TKMETA.ids,IDX=new Map(IDS.map((id,i)=>[id,i]));
// ไอคอน: อีโมจิในช่อง aria-hidden → bb_icons.js แทนด้วยไอคอนชุด Beepbloom ให้เอง
const EMO={coin:"🪙",play:"▶️",trophy:"🏆",timer:"⏱️",scroll:"📜",bulb:"💡",chest:"🎁",fire:"🔥",book:"📖",duel:"⚔️",retry:"🔁",daily:"📅",target:"🎯",temple:"🛕",brain:"🧠",grad:"🎓",lock:"🔒"};
const icon=(k,cls)=>`<span class="nic ${cls||""}" aria-hidden="true">${EMO[k]||""}</span>`;
const CATIC=["🔤","🍬","🛕","🗺️","📜"];
const catIc=c=>CATIC[c]||"🎲";
// หัวข้อย่อยในคลังเป็นคีย์อังกฤษ (เช่น idiom) → ชื่อที่แสดง · คีย์ที่ไม่รู้จักและเป็นภาษาอังกฤษล้วนจะไม่แสดง
const subName=s=>{const m=L("subs")||{};return m[s]||(/^[a-z0-9_-]+$/i.test(String(s||""))?"":String(s||""))};
// ---------- วัน/เวลา (เวลาไทย) ----------
const dayKeyTH=(ms=Date.now())=>new Date(ms+7*36e5).toISOString().slice(0,10);
const dayIdx=day=>Math.floor(Date.parse(day+"T00:00:00Z")/864e5);
const nextMidnightTH=()=>{const d=new Date(Date.now()+7*36e5);return Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()+1)-7*36e5};
function untilMidnightTH(){const s=Math.max(0,nextMidnightTH()-Date.now())/1000;return L("countdown",Math.floor(s/3600),Math.floor(s%3600/60))}
const track=(name,props={})=>{try{window.dispatchEvent(new CustomEvent("beepbloom:analytics",{detail:{game:"thai-know-it-all",name,...props,t:Date.now()}}))}catch(e){}};
// ---------- เสียงเอฟเฟกต์ (สังเคราะห์) ----------
const Sound=(()=>{let on=store.get("esqSound",true)!==false,ctx=null;
  const ensure=()=>{if(!ctx){try{ctx=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return null}}if(ctx.state==="suspended")ctx.resume();return ctx};
  function tone(f,d,type,vol,when,slide){const c=ensure();if(!c)return;const t0=c.currentTime+(when||0),o=c.createOscillator(),g=c.createGain();o.type=type||"sine";o.frequency.setValueAtTime(f,t0);
    if(slide)o.frequency.exponentialRampToValueAtTime(slide,t0+d);g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(vol||.07,t0+.01);g.gain.exponentialRampToValueAtTime(.0001,t0+d);o.connect(g).connect(c.destination);o.start(t0);o.stop(t0+d+.02)}
  const fx={click:()=>tone(660,.05,"triangle",.035),hint:()=>tone(520,.12,"sine",.05,0,760),correct:()=>{tone(784,.09,"triangle");tone(1175,.15,"triangle",.06,.08)},wrong:()=>tone(220,.22,"sawtooth",.04,0,150),
    combo:()=>[880,1109,1319].forEach((f,i)=>tone(f,.1,"triangle",.05,i*.06)),rank:()=>[523,659,784,1047,1319].forEach((f,i)=>tone(f,.16,"triangle",.06,i*.09)),
    tick:()=>tone(1200,.03,"square",.02),win:()=>[523,659,784,1047].forEach((f,i)=>tone(f,.18,"triangle",.06,i*.11))};
  return {get on(){return on},toggle(){on=!on;store.set("esqSound",on);if(on){ensure();fx.click()}return on},play(k){if(on&&fx[k])try{fx[k]()}catch(e){}},unlock(){if(on)ensure()}}})();
// ---------- ผู้เล่น (ชื่อ/รหัสอุปกรณ์ใช้ร่วมกับเกมอื่นใน Beepbloom) ----------
const randHex=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>b.toString(16).padStart(2,"0")).join("");
function pid(){let p=store.get("esqPid","");if(!/^[a-f0-9]{24}$/.test(p)){p=randHex(12);store.set("esqPid",p)}return p}
const cleanName=s=>[...String(s||"").replace(/[\u0000-\u001f<>]/g,"").replace(/\s+/g," ").trim()].slice(0,20).join("");
__NAMES__
function funnyName(){for(let k=0;k<30;k++){const a=ANIMALS[Math.floor(Math.random()*ANIMALS.length)],d=ADJS[Math.floor(Math.random()*ADJS.length)],n=(UI==="th"?a[1]+d[0]:d[1]+" "+a[2]);if([...n].length<=20)return n}return UI==="th"?"คนไทยฝึกหัด":"Thai Rookie"}
const myName=()=>{const a=window.BBAuth&&BBAuth.state==="authenticated"&&BBAuth.user&&BBAuth.user.user&&BBAuth.user.user.nickname;return a||cleanName(store.get("esqName",""))};
// ---------- คลังคำถาม: พรีวิวฝังในหน้า · เว็บจริงอยู่ที่เซิร์ฟเวอร์เท่านั้น ----------
const G=TKDATA?makeTKCore(TKDATA):null;
// ---------- ความคืบหน้าถาวร ----------
const PKEY="tkProg",MKEY="tkMem",BKEY="tkBook",BOOKMAX=150;
function freshProg(){return {v:1,pts:0,runs:0,daily:{},streak:{last:null,count:0,best:0},best:{rush:0,thai:0},units:{},stg:{},pb:{},cnt:{nohint:0,fast:0,perfect:0,made:0,hard:0,src:0},ach:{},set:{tut:false,cat:-1,d:0}}}
function loadP(){const f=freshProg(),raw=store.get(PKEY,{})||{},p=Object.assign(f,raw);for(const k of ["set","cnt","streak","best"])p[k]=Object.assign(freshProg()[k],p[k]||{});if(!p.units||typeof p.units!=="object")p.units={};
  // ผังเก่า 16 ด่าน (u = (ระดับ-1)×4 + หมวด) → ดาวย้ายไปตอนแรกของช่องนั้น
  if(!raw.stg||typeof raw.stg!=="object"){p.stg={};for(const u in p.units){const s=+p.units[u]||0,n=+u;if(s>0&&n>=0&&n<16)p.stg[(Math.floor(n/4)+1)+"."+(n%4)+".0"]=s}}return p}
let P=loadP(),MEM=store.get(MKEY,{}),BOOK=store.get(BKEY,[]);   // MEM: id → [เห็น, ถูก, ผิด, วันล่าสุด, เวลาเฉลี่ย×10, เร็วสุด×10, คำใบ้, ล่าสุดถูก]
if(!Array.isArray(BOOK))BOOK=[];
const saveP=()=>store.set(PKEY,P),saveM=()=>store.set(MKEY,MEM),saveB=()=>store.set(BKEY,BOOK);
const filt=(o={})=>({cat:o.cat??-1,d:o.d??0});
// จำนวนคำถามตามตัวกรอง (ตารางนับจาก build: cnt[หมวด][ระดับ-1])
function poolCount(f){let n=0;for(let c=0;c<NCAT;c++){if(f.cat>=0&&c!==f.cat)continue;for(let d=1;d<=4;d++){if(f.d&&d!==f.d)continue;n+=(TKMETA.cnt[c]||[])[d-1]||0}}return n}
function memAdd(r){const m=MEM[r.id]||[0,0,0,0,0,0,0,0];m[0]++;if(r.ok)m[1]++;else m[2]++;m[3]=dayIdx(dayKeyTH());const t10=Math.round(r.t*10);
  m[4]=m[0]>1?Math.round((m[4]*(m[0]-1)+t10)/m[0]):t10;if(r.ok)m[5]=m[5]?Math.min(m[5],t10):t10;if(r.hints)m[6]++;m[7]=r.ok?1:0;MEM[r.id]=m}
function wrongIds(){const out=[];for(const k in MEM){const m=MEM[k];if(m[7]===0&&IDX.has(k))out.push([k,m[3]])}return out.sort((a,b)=>b[1]-a[1]).map(x=>x[0])}
// ประวัติสำหรับคัดคำถาม (ใหม่/เคยผิด) → บิตตามลำดับคำถามในคลังรุ่นนี้
function toB64(set){const b=new Uint8Array(Math.ceil(IDS.length/8));for(const i of set)b[i>>3]|=1<<(i&7);let t="";for(const x of b)t+=String.fromCharCode(x);return btoa(t)}
function histPayload(){const seen=new Set(),wrong=new Set();for(const k in MEM){const i=IDX.get(k);if(i==null)continue;seen.add(i);if(MEM[k][7]===0)wrong.add(i)}return {seen:toB64(seen),wrong:toB64(wrong),ver:TKVER}}
const RANK_AT=[0,2e3,8e3,25e3,6e4,12e4,25e4,5e5];
const rankOf=b=>RANK_AT.reduce((r,v,i)=>b>=v?i:r,0);
const rankName=r=>L("ranks")[r];
// ---------- ด่าน: 4 ระดับ × ทุกหมวด × หลายตอน (ตอนละ ~8 ข้อ) · ผังต้องตรงกับ STAGES ใน tk_core.js ----------
const STAGES=[];for(let t=1;t<=TIERS;t++)for(let c=0;c<NCAT;c++){const n=(TKMETA.cnt[c]||[])[t-1]||0,S=n?Math.max(1,Math.round(n/STAGE_Q)):0;for(let k=0;k<S;k++)STAGES.push({tier:t,cat:c,k,S,n:Math.floor((n-k-1)/S)+1})}
const NUNIT=STAGES.length;
const unitOf=u=>STAGES[u]||STAGES[0]||{tier:1,cat:0,k:0,S:1,n:0};
const ukey=u=>{const s=unitOf(u);return s.tier+"."+s.cat+"."+s.k};
const uidx=(t,c,k)=>STAGES.findIndex(s=>s.tier===t&&s.cat===c&&s.k===k);
const ustars=u=>+P.stg[ukey(u)]||0;
const tierUnits=t=>STAGES.map((s,u)=>s.tier===t?u:-1).filter(u=>u>=0);
const tierDone=t=>tierUnits(t).filter(u=>ustars(u)>0).length;
const TIER_PCT=.75;   // ผ่าน 75% ของด่านในระดับก่อนหน้า = เปิดระดับถัดไป
const tierNeed=t=>Math.ceil(tierUnits(t).length*TIER_PCT);
const tierOpen=t=>t<=1||tierDone(t-1)>=tierNeed(t-1);
const unitAvail=u=>unitOf(u).n>=3;
// ในหมวดเดียวกัน ต้องผ่านตอนก่อนหน้าก่อน
const unitOpen=u=>{const s=unitOf(u);return tierOpen(s.tier)&&unitAvail(u)&&(s.k===0||ustars(u-1)>0)};
const unitsDone=()=>{let n=0;for(let u=0;u<NUNIT;u++)if(ustars(u)>0)n++;return n};
function nextUnit(){for(let u=0;u<NUNIT;u++)if(unitOpen(u)&&!ustars(u))return u;for(let u=NUNIT-1;u>=0;u--)if(unitOpen(u))return u;return 0}
const tierName=t=>L("tiers")[t-1]||"";
const unitName=u=>{const {tier,cat,k,S}=unitOf(u);return tierName(tier)+" · "+L("cats")[cat]+(S>1?" "+(k+1):"")};
function streakNow(){const s=P.streak;if(!s.last)return 0;const d=dayIdx(dayKeyTH())-dayIdx(s.last);return d<=1?s.count:0}
// "คนไทยแท้กี่ %" → ระดับและคำแซว
const thaiBand=p=>p>=100?0:p>=90?1:p>=75?2:p>=60?3:p>=45?4:p>=30?5:6;
const thaiLv=p=>L("thaiLv")[thaiBand(p)];
// ---------- ที่มา (ลิงก์ https เท่านั้น · เปิดแท็บใหม่) ----------
function safeSrc(src){const out=[];for(const s of src||[]){if(!Array.isArray(s))continue;let U=null;try{U=new URL(String(s[1]||""))}catch(e){}if(!U||U.protocol!=="https:")continue;out.push({t:String(s[0]||"")||U.hostname,u:U.href,h:U.hostname.replace(/^www\./,"")})}return out}
function srcHTML(src,o={}){const s=safeSrc(src);if(!s.length)return "";
  return `<div class="srcs${o.cls?" "+o.cls:""}"><p class="srch"><span aria-hidden="true">📖</span> ${esc(L("srcH"))}</p><ul>${s.map(x=>`<li><a href="${esc(x.u)}" target="_blank" rel="noopener noreferrer" data-src="1">${esc(x.t)}<span class="sr-only"> ${esc(L("newTab"))}</span></a><small>${esc(x.h)} ↗</small></li>`).join("")}</ul></div>`}
document.addEventListener("click",e=>{const a=e.target.closest&&e.target.closest("a[data-src]");if(!a)return;P=loadP();P.cnt.src=(+P.cnt.src||0)+1;checkAch({});saveP();track("source_open",{h:(()=>{try{return new URL(a.href).hostname}catch(x){return ""}})()})});
// ---------- สมุดความรู้ (บันทึกข้อที่เล่น พร้อมเฉลย คำอธิบาย และที่มา) ----------
function bookAdd(res,ans){const byId=new Map(BOOK.map(b=>[b.id,b]));
  res.forEach((r,k)=>{if(!r.card)return;const a=ans[k]||{};byId.delete(r.id);byId.set(r.id,{id:r.id,ok:r.ok,at:Date.now(),you:a.yours||null,c:{q:r.card.q,a:r.card.a,x:r.card.x,d:r.card.d,cat:r.card.cat,sub:r.card.sub,src:r.card.src,conf:r.card.conf}})});
  BOOK=[...byId.values()].sort((a,b)=>b.at-a.at).slice(0,BOOKMAX);saveB()}
// ---------- เอนจิน: Local (พรีวิว) / Remote (เว็บจริง) หน้าตาเดียวกัน ----------
function LocalEngine(){let st=null,fin=null;const now=()=>Date.now();
  return {kind:"local",async start(o){const day=dayKeyTH(),h=histPayload(),hist={seen:G.bitsToSet(h.seen),wrong:G.bitsToSet(h.wrong)},seed=Date.now()>>>0,f=filt(o);
      if(o.mode==="daily"){st=G.newState({mode:"daily",qs:G.dailySet(day,TKVER),day,f:{},seed});st.official=!P.daily[day]}
      else if(o.mode==="path")st=G.newState({mode:"path",qs:G.unitSet(o.unit,seed,hist),unit:o.unit,f:{cat:unitOf(o.unit).cat},seed});
      else if(o.mode==="rush"){if(G.countOf(f)<G.CFG.RUSH_MIN)throw {code:"few"};st=G.newState({mode:"rush",f,seed,histBits:h})}
      else if(o.mode==="review")st=G.newState({mode:"review",qs:G.reviewSet(o.ids||[],seed),f,seed});
      else if(o.mode==="practice"){const qs=G.pickSmart({pool:G.poolOf(f),seed,hist});if(qs.length<5)throw {code:"few"};st=G.newState({mode:"practice",qs,f,seed})}
      else throw {code:"room_local"};
      if(st.mode!=="rush"&&st.qs.length<3)throw {code:"few"};
      return {sid:"local",mode:st.mode,n:st.mode==="rush"?null:st.qs.length,unit:st.unit,official:st.official,day:st.day}},
    async next(){const r=G.next(st,now());if(r.err==="finished"){fin=fin||G.final(st);if(st.mode==="daily")fin.official=st.official;return {final:fin}}if(r.err)throw {code:r.err};return r},
    async hint(){const r=G.hint(st,now());if(r.err)throw {code:r.err};return r},
    async answer(a){const r=G.answer(st,a,now());if(r.err)throw {code:r.err};if(r.last){fin=G.final(st);if(st.mode==="daily")fin.official=st.official;r.final=fin}return r},
    async result(){return {final:fin}}}}
async function apiCall(path,body,method="POST"){let r;try{r=await fetch(path,method==="POST"?{method,cache:"no-store",headers:{"content-type":"application/json"},body:JSON.stringify(body||{})}:{cache:"no-store"})}catch(e){throw {code:"net"}}
  let j=null;try{j=await r.json()}catch(e){}if(!r.ok||!j)throw {code:(j&&j.error)||(j?"net":"no_api"),status:r.status};return j}
function RemoteEngine(){let sid=null;const call=(p,b)=>apiCall("/api/tk/"+p,b);
  return {kind:"remote",get sid(){return sid},async start(o){const b={pid:pid(),mode:o.mode,name:o.name||myName(),ver:TKVER,f:filt(o)};
      if(o.mode==="path")b.unit=o.unit;if(o.mode==="room")b.code=o.code;if(o.mode==="review")b.ids=o.ids||[];
      if(o.mode!=="daily"&&o.mode!=="room")Object.assign(b,histPayload());
      const j=await call("start",b);sid=j.sid;return j},
    next(){return call("next",{sid})},hint(){return call("hint",{sid})},answer(a){return call("answer",{sid,...a})},result(){return call("result",{sid})}}}
const API=REMOTE?RemoteEngine():null;
async function apiGet(path){if(!REMOTE)throw {code:"off"};return apiCall(path,null,"GET")}
const errMsg=e=>{const c=e&&e.code;if(c==="stale"){let done=true;try{done=!!sessionStorage.getItem("tkReloaded");if(!done)sessionStorage.setItem("tkReloaded","1")}catch(x){}if(!done)setTimeout(()=>location.reload(),600)}return (L("e")[c])||L("e").net};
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
const dChip=(d,sm)=>`<span class="rkb r${d}${sm?" sm":""}" title="${esc(L("dName")[d])}">${d}</span>`;
const modeName=g=>({daily:L("mDaily"),path:g.unit!=null&&g.unit>=0?unitName(g.unit):L("mPath"),practice:g.cat>=0?L("cats")[g.cat]:L("mPractice"),rush:L("mRush"),review:L("mReview"),room:L("mDuel")})[g.mode]||"";
const modeLabel=g=>modeName(g);
// ---------- หน้าแรกของเกม ----------
function renderHome(){show("home");const pts=P.pts,r=rankOf(pts),nextAt=RANK_AT[r+1],day=dayKeyTH(),played=P.daily[day],stk=streakNow(),wr=wrongIds().length,nu=nextUnit(),ud=unitsDone();
  const rp=nextAt?Math.max(3,100*(pts-RANK_AT[r])/(nextAt-RANK_AT[r])):100,nt=unitOf(nu).tier;
  $("v-home").innerHTML=`<div class="hcol ha">
  <section class="dhero nhero" aria-label="${esc(L("gameName"))}"><img class="gcover" src="${COVER}" alt="${esc(L("coverAlt"))}" width="1280" height="720" fetchpriority="high" decoding="async"><p class="tag">${esc(L("tagline",fmt(TKMETA.n>=100?Math.floor(TKMETA.n/100)*100:TKMETA.n)))}</p>${UI==="en"?`<p class="small muted tk-thonly">💬 ${esc(L("thaiOnly"))}</p>`:""}${TKMETA.sample?`<p class="small warn">⚠️ ${esc(L("sampleNote"))}</p>`:""}</section>
  <button class="status" id="h-status" type="button" aria-label="${esc(rankName(r)+" · "+fmt(pts)+" "+L("ptsU"))}"><span class="rk"><span class="rb">${icon("coin","sm")}</span><span class="rt"><b>${esc(rankName(r))}</b><small>${nextAt?esc(L("toNext",fmt(nextAt-pts))):esc(L("rankMax"))}</small><span class="rbar"><i style="width:${rp}%"></i></span></span></span>
    <span class="sts"><span><b>${fmt(pts)}</b><small>${esc(L("ptsU"))}</small></span><span><b>${icon("fire","xs")} ${stk}</b><small>${esc(L("dayStreak"))}</small></span><span><b>${icon("temple","xs")} ${P.best.thai||0}%</b><small>${esc(L("bestThai"))}</small></span></span></button></div><div class="hcol hb">
  <section class="card daily ndaily" aria-labelledby="h-dh"><div class="dh"><div><small class="eyebrow">${esc(L("dailyEy"))} · ${esc(new Date(day+"T12:00:00Z").toLocaleDateString(L("locale"),{day:"numeric",month:"short"}))}</small><h2 id="h-dh">${esc(L("dailyH"))}</h2>
      <p class="muted small">${esc(L("dailyS"))}</p></div><div class="dic" aria-hidden="true">${icon("daily")}</div></div>
    <div class="chips"><span class="chip">📝 ${esc(L("dailyChip1"))}</span><span class="chip">🎯 ${esc(L("dailyChip2"))}</span><span class="chip">📖 ${esc(L("dailyChip3"))}</span><span class="chip" id="d-live" hidden></span></div>
    ${played?`<div class="done"><b>${esc(L("dailyDone",fmt(played.s),played.ok,played.n))}</b><span class="small muted">${esc(L("dailyNext",untilMidnightTH()))}</span></div><div class="cta2"><button class="btn" id="h-board" type="button">🏆 ${esc(L("seeBoard"))}</button><button class="btn ghost" id="h-dprac" type="button">${esc(L("dailyPractice"))}</button></div>`
      :`<div class="cta2"><button class="btn xl" id="h-daily" type="button">${icon("play","btnic")} ${esc(L("playDaily"))}</button><button class="btn ghost" id="h-board" type="button">🏆 ${esc(L("seeBoard"))}</button></div>`}</section>
  <button class="card row-card cont" id="h-path" type="button"><span class="ic nic-box" aria-hidden="true">${catIc(unitOf(nu).cat)}</span><span class="tt"><small class="eyebrow">${esc(L("contEy"))}</small><b>${esc(L("tierN",nt))} · ${esc(unitName(nu))}</b><small>${esc(L("unitsDone",ud,NUNIT))}</small><span class="bar" aria-hidden="true"><i style="width:${100*ud/NUNIT}%"></i></span></span><span class="go" aria-hidden="true">›</span></button>
  <div class="modes nmodes">
    <button class="card mode" id="h-prac" type="button">${icon("bulb","mi")}<b>${esc(L("mPractice"))}</b><small>${esc(L("mPracticeS"))}</small></button>
    <button class="card mode" id="h-rush" type="button">${icon("timer","mi")}<b>${esc(L("mRush"))}</b><small>${esc(L("mRushS",P.best.rush||0))}</small></button>
    <button class="card mode" id="h-rev" type="button" ${wr<3?'aria-disabled="true"':""}>${icon("retry","mi")}<b>${esc(L("mReview"))}</b><small>${esc(wr?L("mReviewS",wr):L("mReviewNone"))}</small></button>
    <button class="card mode" id="h-room" type="button">${icon("duel","mi")}<b>${esc(L("mDuel"))}</b><small>${esc(L("mDuelS"))}</small></button></div>
  <button class="card row-card" id="h-book" type="button"><span class="ic nic-box" aria-hidden="true">📖</span><span class="tt"><small class="eyebrow">${esc(L("bookEy"))}</small><b>${esc(L("bookH"))}</b><small>${esc(L("bookS",BOOK.length,BOOK.filter(b=>!b.ok).length))}</small></span><span class="go" aria-hidden="true">›</span></button>
  <section class="card topc" aria-labelledby="h-th"><div class="between"><h3 id="h-th">🏆 ${esc(L("topH"))}</h3><button class="link" id="h-board2" type="button">${esc(L("seeAll"))}</button></div><ol class="lb mini" id="h-top"><li class="bstate">${REMOTE?`<span class="spin" aria-hidden="true"></span>`:esc(L("boardOff"))}</li></ol></section></div>
  <p class="disc">${esc(L("disclaimer"))}</p>`;
  const D=$("h-daily");if(D)D.onclick=()=>startGame({mode:"daily"});const DP=$("h-dprac");if(DP)DP.onclick=()=>startGame({mode:"daily"});
  $("h-board").onclick=()=>go("board");$("h-board2").onclick=()=>go("board");$("h-status").onclick=()=>statsSheet();
  $("h-path").onclick=()=>go("path");$("h-book").onclick=()=>go("book");$("h-prac").onclick=()=>practiceSheet();$("h-rush").onclick=()=>startGame({mode:"rush"});
  $("h-rev").onclick=()=>{const ids=wrongIds();if(ids.length<3){toast(L("mReviewNone"));return}startGame({mode:"review",ids:ids.slice(0,40)})};
  $("h-room").onclick=()=>go("room");
  if(REMOTE){apiGet("/api/tk/daily").then(j=>{const el=$("d-live"),n=j.players||0;if(el&&n>0){el.hidden=false;el.textContent=L("dailyLive",n)}}).catch(()=>{});
    const box=$("h-top");apiGet(`/api/tk/board?type=today&limit=3&pid=${pid()}`).then(j=>{if(!box)return;if(!j.list.length){box.innerHTML=`<li class="bstate">${esc(L("boardFirst"))}</li>`;return}
      box.innerHTML=j.list.slice(0,3).map((p,k)=>`<li class="${p.me?"me":""}"><span class="rk">${["🥇","🥈","🥉"][k]}</span><span class="nm">${esc(p.name)}<small>${p.ok}/${p.n||10}</small></span><span class="sc">${fmt(p.score)}</span></li>`).join("")}).catch(e=>{if(box)box.innerHTML=`<li class="bstate">${esc(errMsg(e))}</li>`})}
  track("game_open")}
function statsSheet(){const r=rankOf(P.pts);
  const ov=overlay(`<h2>${icon("coin","xs")} ${esc(rankName(r))}</h2><p class="small muted">${fmt(P.pts)} ${esc(L("ptsU"))} · ${esc(L("unitsDone",unitsDone(),NUNIT))} · ${esc(L("dayStreak"))} ${P.streak.best||0}</p>
    <ol class="lb ranks">${L("ranks").map((n,i)=>`<li class="${i===r?"me":""}"><span class="rk">${i+1}</span><span class="nm">${esc(n)}</span><span class="sc">${fmt(RANK_AT[i])}</span></li>`).join("")}</ol>
    <h3>${esc(L("badgesH"))}</h3><div class="achs">${ACH.map(([id,e])=>`<div class="ach${P.ach[id]?"":" off"}"><span class="e" aria-hidden="true">${e}</span><b>${esc(L("achs")[id][0])}</b><small>${esc(L("achs")[id][1])}</small></div>`).join("")}</div><div class="sheetbar"><button class="btn ghost" id="st-c" type="button">${esc(L("close"))}</button></div>`,null,{label:rankName(r),cls:"tall"});
  $("st-c").onclick=()=>ov.close()}
// ฝึกเดี่ยว: เลือกหมวด + ระดับ
function practiceSheet(){let cat=P.set.cat??-1,d=P.set.d||0;
  const draw=()=>{const n=poolCount(filt({cat,d}));return `<h3 class="small">${esc(L("pracCat"))}</h3><div class="fchips" role="radiogroup" aria-label="${esc(L("pracCat"))}"><button type="button" role="radio" class="fchip" data-cat="-1" aria-checked="${cat<0}">🎲 ${esc(L("catAll"))}</button>${L("cats").map((c,i)=>`<button type="button" role="radio" class="fchip" data-cat="${i}" aria-checked="${cat===i}">${catIc(i)} ${esc(c)}</button>`).join("")}</div>
    <h3 class="small">${esc(L("pracD"))}</h3><div class="fchips" role="radiogroup" aria-label="${esc(L("pracD"))}">${[0,1,2,3,4].map(k=>`<button type="button" role="radio" class="fchip" data-d="${k}" aria-checked="${d===k}">${k?dChip(k,1)+" ":"🎲 "}${esc(L("dShort")[k])}</button>`).join("")}</div>
    <p class="small ${n<5?"warn":"muted"}" aria-live="polite">${esc(n<5?L("pracFew"):L("pracPool",fmt(n)))}</p>`};
  const ov=overlay(`<h2>${icon("bulb","xs")} ${esc(L("pracH"))}</h2><p class="small muted">${esc(L("pracS"))}</p><div id="pr-f">${draw()}</div><div class="sheetbar"><button class="btn" id="pr-go" type="button">${esc(L("startN",10))}</button><button class="btn ghost" id="pr-c" type="button">${esc(L("close"))}</button></div>`,null,{label:L("pracH"),cls:"tall"});
  const bind=()=>{ov.el.querySelectorAll("[data-cat]").forEach(b=>b.onclick=()=>{cat=+b.dataset.cat;$("pr-f").innerHTML=draw();bind()});ov.el.querySelectorAll("[data-d]").forEach(b=>b.onclick=()=>{d=+b.dataset.d;$("pr-f").innerHTML=draw();bind()});$("pr-go").disabled=poolCount(filt({cat,d}))<5};bind();
  $("pr-go").onclick=()=>{P.set.cat=cat;P.set.d=d;saveP();ov.close();startGame({mode:"practice",cat,d})};$("pr-c").onclick=()=>ov.close()}
// ---------- เส้นทางคนไทยแท้: 4 ระดับ × ทุกหมวด ----------
function renderPath(){show("path");const nu=nextUnit(),done=unitsDone();
  $("v-path").innerHTML=`<div class="ph"><h2>${icon("grad","xs")} ${esc(L("pathH"))}</h2><p class="muted small">${esc(L("pathS"))}</p></div>
    <section class="card chead"><div class="tt"><b>${esc(L("unitsDone",done,NUNIT))}</b><small class="muted">${esc(L("tierNow",tierName(unitOf(nu).tier)))}</small><span class="bar" aria-hidden="true"><i style="width:${100*done/NUNIT}%"></i></span></div><button class="btn dk-only" type="button" id="pa-go2">▶ ${esc(L("goUnit"))}</button></section>
    ${[1,2,3,4].map(t=>{const open=tierOpen(t),tu=tierUnits(t);return `<h3 class="era tier t${t}${open?"":" locked"}"><span class="tn">${t}</span><span><b>${esc(tierName(t))}</b><small>${esc(open?L("tierS",tierDone(t),tu.length):L("tierLock",tierNeed(t-1),tierName(t-1)))}</small></span></h3><div class="lanes">${Array.from({length:NCAT},(_,c)=>{const us=tu.filter(u=>unitOf(u).cat===c);if(!us.length)return "";const dn=us.filter(u=>ustars(u)>0).length;
      return `<section class="lane${open?"":" locked"}"><div class="lh"><span class="n" aria-hidden="true">${open?catIc(c):"🔒"}</span><b>${esc(L("cats")[c])}</b><small>${dn}/${us.length}</small></div><ol class="stgs">${us.map(u=>{const uo=unitOpen(u),s=ustars(u),k=unitOf(u).k;
        return `<li><button type="button" class="stg ${uo?"":"locked"} ${s?"done":""} ${u===nu&&uo?"next":""}" data-u="${u}" aria-label="${esc(unitName(u)+" · "+(uo?(s?s+"/3 ★":L("notYet")):L("locked")))}"><b>${uo||s?k+1:"🔒"}</b><small aria-hidden="true">${s?"★".repeat(s):uo?"·":""}</small></button></li>`}).join("")}</ol></section>`}).join("")}</div>`}).join("")}
    <div class="actdock mb-only"><button class="btn xl block" type="button" id="pa-go">${esc(L("goUnit"))}: ${esc(unitName(nu))}</button></div>`;
  $("pa-go").onclick=$("pa-go2").onclick=()=>unitSheet(nu);
  $("v-path").querySelectorAll(".stg").forEach(b=>b.onclick=()=>{const u=+b.dataset.u,st=unitOf(u);if(!unitAvail(u)){toast(L("soonU"));return}if(!tierOpen(st.tier)){toast(L("tierLock",tierNeed(st.tier-1),tierName(st.tier-1)));return}if(!unitOpen(u)){toast(L("stgLock",st.k));return}unitSheet(u)});
  const cur=$("v-path").querySelector(".stg.next");if(cur&&unitOf(nu).tier>1)setTimeout(()=>cur.scrollIntoView({block:"center",behavior:"auto"}),30)}
function unitSheet(u){const s=ustars(u),{tier,cat,k,S,n}=unitOf(u);
  const ov=overlay(`<small class="eyebrow">${esc(L("tierN",tier))} · ${esc(tierName(tier))}</small><h2>${catIc(cat)} ${esc(L("cats")[cat])}${S>1?" "+esc(L("stgN",k+1,S)):""} ${s?`<span class="stars" aria-label="${s}/3">${"★".repeat(s)}${"☆".repeat(3-s)}</span>`:""}</h2>
    <p class="small muted">${esc(L("unitSheetS",n))}</p>
    <div class="sheetbar"><button class="btn" id="as-go" type="button">${icon("play","btnic")} ${esc(L("unitPlay"))}</button><button class="btn ghost" id="as-c" type="button">${esc(L("close"))}</button></div>`,null,{label:unitName(u)});
  $("as-go").onclick=()=>{ov.close();startGame({mode:"path",unit:u})};$("as-c").onclick=()=>ov.close()}
// ---------- สมุดความรู้ ----------
let BK={q:"",f:"all",lim:30};
function bookItem(b){const c=b.c;return `<li class="bki ${b.ok?"ok":"no"}"><div class="bq"><span class="bmark" aria-label="${esc(b.ok?L("bookRight"):L("bookWrong"))}">${b.ok?"✓":"✗"}</span><span>${esc(c.q)}</span></div>
  <div class="ba"><small>${esc(L("bookA"))}</small><b>${esc(c.a)}</b>${!b.ok&&b.you?`<small class="you">${esc(L("bookYou"))}: ${esc(b.you)}</small>`:""}</div>${c.x?`<details><summary>${esc(L("bookX"))}</summary><p>${esc(c.x)}</p>${srcHTML(c.src,{cls:"in"})}</details>`:""}
  <div class="bmeta">${dChip(c.d,1)} ${catIc(c.cat)} ${esc(L("cats")[c.cat]||"")}${subName(c.sub)?` · ${esc(subName(c.sub))}`:""}</div></li>`}
function renderBook(){show("book");const wr=wrongIds();
  $("v-book").innerHTML=`<div class="ph"><h2>📖 ${esc(L("bookH"))}</h2><p class="muted small">${esc(L("bookPS"))}</p></div>
  ${wr.length>=3?`<button class="btn block" id="bk-rev" type="button">🔁 ${esc(L("mReview"))} · ${esc(L("mReviewS",wr.length))}</button>`:""}
  <div class="bsearch"><input id="bk-q" type="search" inputmode="search" autocomplete="off" spellcheck="false" placeholder="${esc(L("bookQ"))}" aria-label="${esc(L("bookQ"))}" value="${esc(BK.q)}"></div>
  <div class="fchips" role="radiogroup" aria-label="${esc(L("bookFilter"))}" id="bk-f">${[["all",L("all")],["no",L("bookWrong")],["ok",L("bookRight")]].map(([k,t])=>`<button type="button" class="fchip" role="radio" data-f="${k}" aria-checked="${BK.f===k}">${esc(t)}</button>`).join("")}</div>
  <div id="bk-list"></div>`;
  const rv=$("bk-rev");if(rv)rv.onclick=()=>startGame({mode:"review",ids:wr.slice(0,40)});
  const draw=()=>{const q=BK.q.trim().toLowerCase();let list=BOOK.filter(b=>BK.f==="all"||(BK.f==="ok")===!!b.ok);
    if(q)list=list.filter(b=>[b.c.q,b.c.a,b.c.x,subName(b.c.sub)].some(p=>p&&String(p).toLowerCase().includes(q)));
    const el=$("bk-list");if(!list.length){el.innerHTML=`<div class="card empty"><span class="nic mi" aria-hidden="true">📖</span>${esc(BOOK.length?L("bookNoHit"):L("bookNone"))}</div>`;return}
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
  GAME={...o,eng,active:true,busy:false,q:null,res:[],score:0,streak:0,label:"",timer:0,ans:[]};
  show("play");$("v-play").innerHTML=`<div class="empty"><span class="spin" aria-hidden="true"></span><span>${esc(L("loading"))}</span></div>`;
  let st;try{st=await eng.start({...o,name})}catch(e){GAME.active=false;const c=e&&e.code;showError(e,["played","not_found","few","full","finished"].includes(c)?null:()=>{if(c==="name_taken")store.del("esqName");GAME=null;startGame(o)},c==="played"&&o.code?o.code:null);return}
  Object.assign(GAME,{n:st.n,unit:st.unit??o.unit,official:st.official,day:st.day,sid:st.sid,score:st.score||0});GAME.label=modeLabel(GAME);
  window.BBMusic&&BBMusic.play("en",{fast:GAME.mode==="rush"});
  track(GAME.mode+"_start",{unit:GAME.unit,cat:GAME.cat});nextQ()}
function showError(e,retry,room){window.BBMusic&&BBMusic.stop();show("play");$("v-play").innerHTML=`<div class="card empty"><img src="${MASCOT}" alt=""><b>${esc(errMsg(e))}</b><div class="row">${retry?`<button class="btn" id="er-retry" type="button">${esc(L("retry"))}</button>`:""}${room?`<button class="btn" id="er-room" type="button">${esc(L("roomBoard"))}</button>`:""}<button class="btn ghost" id="er-home" type="button">${esc(L("home"))}</button></div></div>`;
  if(retry)$("er-retry").onclick=retry;if(room)$("er-room").onclick=()=>{GAME=null;openRoom(room)};$("er-home").onclick=()=>{GAME=null;go("home")}}
const NETERR=e=>!e||["net","no_api","busy","server"].includes(e.code);
async function call(fn,...a){if(GAME.busy)return null;GAME.busy=true;try{return await GAME.eng[fn](...a)}catch(e){
    if(fn==="answer"&&NETERR(e)){GAME.pendingAns={a:a[0]};return null}toast(errMsg(e),3000);if(e&&(e.code==="no_session"||e.code==="finished")){GAME.active=false;setTimeout(()=>{GAME=null;go("home")},900)}return null}finally{if(GAME)GAME.busy=false}}
async function nextQ(){const r=await call("next");if(!r)return;if(r.final){finish(r.final);return}GAME.q=r.q;GAME.fb=null;GAME.tq=performance.now();
  if(GAME.mode==="rush"){GAME.gleft=r.q.left;GAME.glimit=r.q.limit}else{GAME.left0=r.q.left;GAME.limit=r.q.limit}
  track("question_seen",{k:r.q.k,cat:r.q.cat});renderQ(true)}
function renderQ(fresh){const q=GAME.q,rush=GAME.mode==="rush";
  $("v-play").innerHTML=`<div class="hud"><button class="iconbtn" id="p-exit" type="button" aria-label="${esc(L("exit"))}">✕</button><div class="lab"><b>${esc(GAME.label)}</b><small>${esc(q.n?L("qOf",q.k+1,q.n):L("qEndless",q.k+1))}</small></div>
    <span class="score" aria-label="${esc(L("scoreU"))}">${icon("coin","xs")}<span id="p-s">${fmt(GAME.score)}</span></span></div>
  <div class="tbar${rush?" gl":""}" id="p-tbar"><span class="trk"><i id="p-t"></i></span><span class="ts" id="p-tl" aria-hidden="true"></span></div>
  <div class="subhud"><span class="chip qt">${dChip(q.d,1)} ${esc(L("dShort")[q.d]||"")}</span>${subName(q.sub)?`<span class="chip mdt">${esc(subName(q.sub))}</span>`:""}<span class="combo" id="p-combo">${q.streak>=2?"🔥 "+q.streak:""}</span></div>
  <article class="qcard nq" aria-labelledby="p-qt" lang="th"><div class="qtop"><small class="eyebrow">${catIc(q.cat)} ${esc(L("cats")[q.cat]||"")}</small><span class="pot" title="${esc(L("potential"))}">+${fmt(q.potential)}</span></div>
    <h2 id="p-qt" class="qtext">${esc(q.q)}</h2>${q.hints.length?`<ol class="clues" aria-label="${esc(L("hintBtn",q.hints.length,q.hintMax))}">${q.hints.map(h=>`<li>💡 ${esc(h)}</li>`).join("")}</ol>`:""}</article>
  <div id="p-act"><div class="choices nch" role="group" aria-label="${esc(L("choicesL"))}" lang="th">${q.choices.map((c,i)=>`<button type="button" class="ch" data-i="${i}"><span class="L" aria-hidden="true">${"ABCD"[i]}</span><span class="nm">${esc(c)}</span></button>`).join("")}</div>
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
  GAME.res.push({ok:r.ok});const prev=GAME.score;GAME.score=r.score;GAME.streak=r.streak;
  document.querySelectorAll(".ch").forEach((b,k)=>{b.disabled=true;if(k===r.correct)b.classList.add("right");else if(k===picked&&!r.ok)b.classList.add("wrong");else b.classList.add("fade")});
  const hr=document.querySelector(".hintrow");if(hr)hr.remove();
  countUp($("p-s"),prev,GAME.score,500);
  if(r.ok){Sound.play(r.streak>0&&r.streak%5===0?"combo":"correct");popText("+"+fmt(r.breakdown.total))}else Sound.play("wrong");
  track(r.ok?"answer_correct":"answer_wrong",{cat:q0.cat});
  const z=r.breakdown,parts=["base","diffBonus","hintPenalty","speedBonus","streakBonus"].filter(k=>z[k]).map(k=>`<span>${esc(L("bk")[k])} <b>${k==="hintPenalty"?"−":"+"}${fmt(z[k])}</b></span>`).join("");
  const rush=GAME.mode==="rush",c=r.card||{};
  $("p-fb").innerHTML=`<section class="fbk ${r.ok?"ok":"no"}" role="status" aria-live="polite"><div class="fbh"><b>${r.ok?"✓ "+esc(L("okMsg")[r.streak%L("okMsg").length]):r.why==="timeout"?"⏳ "+esc(L("timeout")):"✗ "+esc(L("no")[Math.floor(Math.random()*L("no").length)])}</b><span class="reward ${r.ok?"":"zero"}">${r.penalty?`−${r.penalty}s`:"+"+(r.ok?fmt(z.total):"0")}</span></div>
    ${r.ok?"":`<p class="ans"><small>${esc(L("bookA"))}</small><b lang="th">${esc(c.a)}</b></p>`}${!rush&&c.x?`<p class="expl" lang="th">${esc(c.x)}</p>`:""}${!rush?srcHTML(c.src):""}${!rush&&c.conf===0?`<p class="small muted conf"><span aria-hidden="true">ℹ️</span> ${esc(L("confMed"))}</p>`:""}${r.ok&&parts&&!rush?`<div class="bk">${parts}</div>`:""}</section>`;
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
const ACH=[["first","🌱",()=>P.runs>=1],["daily1","📅",s=>s.mode==="daily"&&s.official!==false],["perfect","💯",s=>s.perfect],["streak10","🔥",s=>s.best>=10],["rush15","⏱️",()=>(P.best.rush||0)>=15],
  ["thai90","🛕",()=>(P.best.thai||0)>=90],["tier2","🎓",()=>tierOpen(2)],["tier4","🏯",()=>tierOpen(4)],["allunits","👑",()=>unitsDone()>=NUNIT],["day7","📆",()=>P.streak.best>=7],
  ["hard","🧠",()=>P.cnt.hard>=30],["nohint","💡",()=>P.cnt.nohint>=100],["reader","📖",()=>(P.cnt.src||0)>=20],["duel","⚔️",()=>P.cnt.made>=1]];
function checkAch(s){const got=[];for(const [id,,f] of ACH){if(!P.ach[id]){let ok=false;try{ok=f(s||{})}catch(e){}if(ok){P.ach[id]=Date.now();got.push(id)}}}return got}
let RESULT=null;
function finish(fin){if(!GAME)return;window.BBMusic&&BBMusic.stop(.8);cancelAnimationFrame(GAME.timer);clearTimeout(GAME.auto);const g=GAME;g.active=false;GAME=null;
  P=loadP();MEM=store.get(MKEY,{});BOOK=store.get(BKEY,[]);if(!Array.isArray(BOOK))BOOK=[];
  const before={pts:P.pts,rank:rankOf(P.pts),units:unitsDone(),thai:P.best.thai||0};
  (fin.res||[]).forEach(r=>{memAdd(r);if(r.ok){if(!r.hints)P.cnt.nohint++;if(r.t<3)P.cnt.fast++;if(r.card&&r.card.d===4)P.cnt.hard++}});
  bookAdd(fin.res||[],g.ans);
  P.pts+=fin.score;P.runs++;if(fin.perfect)P.cnt.perfect++;
  const thai=fin.thai!=null?fin.thai:0,thaiCounts=g.mode!=="rush"&&(fin.n||0)>=5;let thaiRec=false;if(thaiCounts&&thai>(P.best.thai||0)){thaiRec=(P.best.thai||0)>0;P.best.thai=thai}
  let stars=0,cleared=false,opened=null;
  if(g.mode==="path"){const n=fin.n||1,ok=fin.ok;stars=ok>=Math.ceil(n*.9)?3:ok>=Math.ceil(n*.7)?2:ok>=Math.ceil(n*.5)?1:0;cleared=stars>0;const t=unitOf(g.unit).tier,was=tierOpen(t+1);P.stg[ukey(g.unit)]=Math.max(ustars(g.unit),stars);if(t<TIERS&&!was&&tierOpen(t+1))opened=t+1}
  let streakUp=false;const day=fin.day||dayKeyTH();
  if(g.mode==="daily"&&fin.official!==false&&!P.daily[day]){P.daily[day]={s:fin.score,ok:fin.ok,n:fin.n};
    const s=P.streak,gap=s.last?dayIdx(day)-dayIdx(s.last):99;s.count=gap===1?s.count+1:gap===0?s.count:1;s.last=day;s.best=Math.max(s.best,s.count);streakUp=gap!==0;
    const ks=Object.keys(P.daily).sort();while(ks.length>300)delete P.daily[ks.shift()];track("daily_complete",{s:fin.score})}
  let record=false;if(g.mode==="rush"&&fin.ok>(P.best.rush||0)){record=(P.best.rush||0)>0;P.best.rush=fin.ok}
  const achs=checkAch({mode:g.mode,perfect:fin.perfect,best:fin.bestStreak,official:fin.official,ok:fin.ok,n:fin.n});
  const pbKey=g.mode==="daily"?"daily":g.mode==="path"?"s"+ukey(g.unit):g.mode==="practice"?"prac":g.mode==="room"||g.mode==="review"?null:g.mode,prevBest=pbKey?(+P.pb[pbKey]||0):0;let cmp=null;
  if(pbKey&&!(g.mode==="daily"&&fin.official===false)){if(fin.score>prevBest){cmp=prevBest>0?{kind:"pb",current:fin.score,previous:prevBest}:(fin.score>0?{kind:"first",current:fin.score}:null);P.pb[pbKey]=fin.score}
    else if(prevBest>0&&fin.score>0&&fin.score>=prevBest*.8)cmp={kind:"near",current:fin.score,best:prevBest};else if(prevBest>0)cmp={kind:"keep",best:prevBest}}
  saveP();saveM();track("run_complete",{mode:g.mode,s:fin.score,thai});
  const after={pts:P.pts,rank:rankOf(P.pts),units:unitsDone(),thai:P.best.thai||0};
  RESULT={g,fin,before,after,stars,cleared,opened,record,thaiRec,streakUp,achs,cmp,thai};renderResult();history.replaceState(null,"","#/result");
  try{window.dispatchEvent(new CustomEvent("beepbloom:progress",{detail:{game:"tk",finished:true,achievement:achs.length>0,daily:g.mode==="daily"&&fin.official!==false,delay:3200}}))}catch(e){}}
function resultCfg(R){const {g,fin,before,after}=R,n=fin.n||fin.ok,acc=n?fin.ok/n:0,rush=g.mode==="rush",cmp=R.cmp,thai=R.thai;
  const pct=rush?(fin.ok>=22?1:fin.ok>=16?.9:fin.ok>=10?.75:fin.ok>=5?.55:.2):acc;
  const tk=BBResult.tone(pct,{near:cmp&&cmp.kind==="near"&&pct<.9});
  let title=rush?BBResult.titleOf(tk):L("rsThaiT",thai);
  const masc={perfect:"great",amazing:"cheer",great:"score",nice:"thumbs",again:"think",close:"oh"}[tk]||"great";
  let eyebrow=g.mode==="daily"?(fin.official===false?L("rsDailyPrac"):L("rsDailyDone")):g.mode==="path"?(R.cleared?L("rsUnitDone",unitName(g.unit)):L("rsUnitFail",Math.ceil((fin.n||10)*.5),fin.n||10)):g.label;
  if(g.mode==="room"&&fin.rank&&fin.total>=2)eyebrow=fin.rank===1?L("rsWin"):L("rsLose");
  const chips=[];if(!rush)chips.push({t:"🛕 "+thaiLv(thai)[0],cls:"gold"});if(g.mode==="path")chips.push({t:"★".repeat(R.stars)+"☆".repeat(3-R.stars),cls:"gold"});if(R.opened!=null)chips.push({t:L("tierOpened",tierName(R.opened)),cls:"cy"});if(fin.perfect)chips.push({t:"✨ "+L("perfect",fmt(fin.perfectBonus)),cls:"gold"});
  if(R.record)chips.push({t:L("newRecord"),cls:"gold"});if(R.thaiRec)chips.push({t:L("thaiRecord"),cls:"gold"});if(g.mode==="daily"&&fin.official===false)chips.push({t:L("rsPracticeOnly"),cls:"cy"});if(after.rank>before.rank)chips.push({t:L("rankUp",rankName(after.rank)),cls:"gold"});
  if(R.streakUp&&P.streak.count>1)chips.push({t:"🔥 "+L("streakDays",P.streak.count),cls:"gold"});
  const stats=[{v:rush?String(fin.ok):Math.round(acc*100)+"%",l:rush?L("kRushOk"):L("kAcc")},{v:fin.avg!=null?L("sec",fin.avg.toFixed(1)):"—",l:L("kAvg")},{v:"×"+fin.bestStreak,l:L("kStreak")},{v:String(fin.hints),l:L("kHints")}];
  const nu=nextUnit();let prim;
  if(g.mode==="room")prim={label:L("rematch"),icon:"⚔️",onClick:()=>rematch()};
  else if(g.mode==="path")prim=R.cleared?{label:L("ctaNextUnit"),icon:"🎓",onClick:()=>{const u=nextUnit();if(u!==g.unit||!ustars(u))startGame({mode:"path",unit:u});else go("path")}}:{label:L("ctaTry"),icon:"↻",onClick:()=>startGame({mode:"path",unit:g.unit})};
  else if(g.mode==="daily")prim={label:L("ctaPathGo",unitName(nu)),icon:"🎓",onClick:()=>startGame({mode:"path",unit:nu})};
  else if(g.mode==="review"){const ids=wrongIds();prim=ids.length>=3?{label:L("ctaReviewMore",ids.length),icon:"🔁",onClick:()=>startGame({mode:"review",ids:ids.slice(0,40)})}:{label:L("ctaPathGo",unitName(nu)),icon:"🎓",onClick:()=>startGame({mode:"path",unit:nu})}}
  else prim={label:cmp&&cmp.kind==="near"||rush?L("ctaTry"):L("ctaAgain"),icon:"↻",onClick:()=>startGame({mode:g.mode,cat:g.cat,d:g.d})};
  const prog=[];
  prog.push({label:L("progUnits"),from:before.units,to:after.units,max:NUNIT,fmt:v=>fmt(v)});
  const nextAt=RANK_AT[after.rank+1],base=RANK_AT[after.rank];
  prog.push({label:L("progRank")+": "+rankName(after.rank),from:after.rank>before.rank?base:before.pts,to:after.pts,max:nextAt||after.pts,text:fmt(after.pts)+(nextAt?" / "+fmt(nextAt):""),fmt});
  let ranking=null;
  if(g.mode==="daily")ranking={title:L("rsToday"),main:fin.rank?"#"+fin.rank:"",sub:fin.better!=null?L("topPct",fin.better):fin.total?L("rsRankOf",fin.rank,fin.total):"",note:fin.official===false?L("practiceNote"):!REMOTE?L("boardOff"):"",
    daily:{streakLabel:L("dayStreak"),streak:"🔥 "+P.streak.count,tomorrow:L("rsTomorrow"),resetAt:nextMidnightTH()},link:REMOTE?{label:L("rsViewBoard"),onClick:()=>go("board")}:null};
  else if(g.mode==="room")ranking={title:L("roomBoard"),main:fin.rank?"#"+fin.rank:"",sub:fin.total?L("rsRankOf",fin.rank,fin.total):""};
  let goal=null;const wr=(fin.res||[]).filter(r=>!r.ok).length;
  if(cmp&&cmp.kind==="near")goal={icon:"🏆",title:L("rsGoalPB"),text:L("rsGoalPBT",fmt(cmp.best-cmp.current)),pct:100*cmp.current/cmp.best};
  else if(wr>=2&&g.mode!=="review")goal={icon:"📖",title:L("rsGoalFix"),text:L("rsGoalFixT",wr),pct:100*(n-wr)/Math.max(1,n)};
  else if(nextAt)goal={icon:"🎯",title:L("rsGoalRank"),text:L("rankNext",fmt(nextAt-after.pts),rankName(after.rank+1)),pct:100*(after.pts-base)/(nextAt-base)};
  const rw=[];if(R.achs.length)rw.push(`<div class="achs">${R.achs.map(id=>{const a=ACH.find(x=>x[0]===id);return `<div class="ach"><span class="e" aria-hidden="true">${a[1]}</span><b>${esc(L("achs")[id][0])}</b><small>${esc(L("achs")[id][1])}</small></div>`}).join("")}</div>`);
  const more=[];if(REMOTE&&g.mode==="daily")more.push({label:L("rsViewBoard"),icon:"🏆",onClick:()=>go("board")});
  if(wr&&g.mode!=="review")more.push({label:L("mReview"),icon:"🔁",onClick:()=>{const ids=(fin.res||[]).filter(r=>!r.ok).map(r=>r.id).concat(wrongIds()).filter((x,i,a)=>a.indexOf(x)===i);startGame({mode:"review",ids:ids.slice(0,40)})}});
  if(g.mode==="daily")more.push({label:L("dailyPractice"),icon:"🔁",onClick:()=>startGame({mode:"daily"})});
  if(g.mode!=="rush")more.push({label:L("mRush"),icon:"⏱️",onClick:()=>startGame({mode:"rush"})});
  more.push({label:L("bookH"),icon:"📖",onClick:()=>go("book")},{label:L("rsHome"),icon:"🏠",onClick:()=>go("home")},{label:L("rsOther"),icon:"🎮",onClick:()=>{location.href=LINKS.home}});
  const celebrate=fin.perfect||(cmp&&cmp.kind==="pb")||after.rank>before.rank||R.achs.length||R.stars===3||thai>=90?(after.rank>before.rank||fin.perfect?"big":true):false;
  const sd=shareData();
  return {theme:"tk",tone:tk,eyebrow,title,who:myName()||"",fmt,mascot:MASC[masc]||MASC.great,score:{value:fin.score,label:L("rsScore")},scoreSub:rush?L("rsRushOk",fin.ok):L("rsOk",fin.ok,n),compare:cmp,chips,stats,
    primary:prim,secondary:[{label:L("ctaChallenge"),icon:"⚔️",onClick:()=>challengeFromRun()},{label:L("ctaShare"),icon:"📤",kind:"share"}],
    share:{getCard:story=>drawCard(story),fileName:story=>cardName(story),text:sd.text,short:sd.short,caption:sd.text+"\n\n"+L("tags"),url:sd.u,alt:L("cardAlt"),save:DL?(blob,name)=>DL.save({filename:name,data:blob}):null,onShared:t=>track("share_target",{t})},
    progress:prog,ranking,nextGoal:goal,rewards:rw.length?{title:L("rsRewards"),html:rw.join("")}:null,
    review:{ok:fin.ok,wrong:(fin.res||[]).length-fin.ok,items:()=>(fin.res||[]).map((r,k)=>{const a=g.ans[k]||{},c=r.card||{};return {ok:r.ok,q:`${k+1}. ${c.q||""}`,yours:a.yours?a.yours:r.why==="timeout"?L("timeout"):"—",answer:c.a||"",note:c.x||"",pts:r.pts?"+"+fmt(r.pts):""}})},
    more,celebrate,sound:()=>Sound.play(after.rank>before.rank?"rank":"win")}}
function cardName(story){const d=new Date(),p=k=>String(k).padStart(2,"0");return `beepbloom-thai-know-it-all_${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${story?"_story":""}.png`}
// มาตรวัดความเป็นคนไทยแท้ + ที่มาของทุกข้อในรอบนี้ (ใต้การ์ดผลคะแนน)
function extraHTML(R){const {g,fin,thai}=R,rush=g.mode==="rush",lv=thaiLv(thai);
  const meter=rush?"":`<section class="card tkmeter" aria-label="${esc(L("meterH"))}"><small class="eyebrow">${esc(L("meterH"))}</small><div class="mv"><b>${thai}%</b><span>${esc(lv[0])}</span></div>
    <div class="mbar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${thai}" aria-label="${esc(L("meterH"))}"><i style="width:${Math.max(2,thai)}%"></i></div><p class="small">${esc(lv[1])}</p></section>`;
  const items=(fin.res||[]).map((r,k)=>({k,c:r.card||{},ok:r.ok})).filter(x=>safeSrc(x.c.src).length);
  const src=items.length?`<section class="card tksrc"><details><summary><span aria-hidden="true">📖</span> ${esc(L("srcAllH",items.length))}</summary><ol class="srcl">${items.map(x=>`<li class="${x.ok?"ok":"no"}"><b lang="th">${x.k+1}. ${esc(x.c.q)}</b><small lang="th">${esc(L("bookA"))}: ${esc(x.c.a)}</small>${srcHTML(x.c.src,{cls:"in"})}</li>`).join("")}</ol></details></section>`:"";
  return meter+src}
function renderResult(){const R=RESULT;if(!R){go("home");return}show("result");
  $("v-result").innerHTML=`<div id="r-bbr"></div><p class="disc">${esc(L("disclaimer"))}</p>`;
  const A=BBResult.render($("r-bbr"),resultCfg(R));const sl=A&&A.slot?A.slot("extra"):null;if(sl)sl.innerHTML=extraHTML(R);
  if(R.g.mode==="room")showRoomBoard(R.g.code,true)}
// ---------- การ์ดแชร์ (สร้างในเครื่อง) ----------
const SITE="__SITE__",REALWEB=/^https?:$/.test(location.protocol)&&!/claude|anthropic|localhost|127\.0\.0\.1/.test(location.hostname);
const siteBase=()=>REALWEB?location.origin:SITE,GAMEURL=()=>siteBase()+"/games/thai-know-it-all"+(UI==="en"?"?lang=en":"");
const roomLink=code=>siteBase()+"/g/"+code+(UI==="en"?"?lang=en":"");
const shareUrl=()=>RESULT&&RESULT.g.mode==="room"&&RESULT.g.code?roomLink(RESULT.g.code):GAMEURL();
let DL=null;try{window.claude&&window.claude.use&&window.claude.use("downloads").then(d=>{DL=d}).catch(()=>{})}catch(e){}
const copyTxt=async(t,tip)=>{try{await navigator.clipboard.writeText(t);toast(tip||L("copied"),2600);return true}catch(e){toast(L("tipNoCopy"),2600);return false}};
function shareData(){const R=RESULT,{g,fin}=R,u=shareUrl(),rush=g.mode==="rush";const grid=rush?"⏱️".repeat(Math.min(fin.ok,15)):(fin.res||[]).map(r=>r.ok?(r.hints?"🟨":"🟩"):"🟥").join("");
  const d={name:myName()||"",s:fmt(fin.score),m:g.label,grid,score:rush?`${fin.ok} ✓`:`${fin.ok}/${fin.n}`,pct:R.thai,lv:thaiLv(R.thai)[0],rush,u};return {u,text:L("shareText",d),short:L("shareX",d)}}
const loadImg=src=>new Promise(r=>{if(!src)return r(null);const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src});
async function drawCard(story){const R=RESULT,{g,fin}=R,rush=g.mode==="rush";const W=1080,H=story?1920:1350,c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d");
  try{await Promise.all(['700 64px "Fredoka"','600 40px "Mitr"'].map(f=>document.fonts.load(f)))}catch(e){}
  const bg=x.createLinearGradient(0,0,W,H);bg.addColorStop(0,"#151a4a");bg.addColorStop(.6,"#2a1f66");bg.addColorStop(1,"#4a1f5e");x.fillStyle=bg;x.fillRect(0,0,W,H);
  const glow=(cx,cy,r,col)=>{const gg=x.createRadialGradient(cx,cy,0,cx,cy,r);gg.addColorStop(0,col);gg.addColorStop(1,"rgba(0,0,0,0)");x.fillStyle=gg;x.fillRect(0,0,W,H)};glow(W*.2,H*.15,520,"rgba(255,201,74,.25)");glow(W*.9,H*.45,480,"rgba(255,122,182,.22)");glow(W*.5,H,620,"rgba(120,150,255,.16)");
  const F=(w,sz,fam)=>`${w} ${sz}px ${fam||'Mitr, "Fredoka", sans-serif'}`;x.textAlign="center";
  const cov=await loadImg(COVER);const top=story?140:60,cw=W-120,ch=Math.round(cw*720/1280);
  if(cov){x.save();x.beginPath();x.roundRect(60,top,cw,ch,36);x.clip();x.drawImage(cov,60,top,cw,ch);x.restore();x.strokeStyle="rgba(255,201,74,.6)";x.lineWidth=3;x.beginPath();x.roundRect(60,top,cw,ch,36);x.stroke()}
  const by=top+ch+(story?90:50),bx=110,bw=W-220,bh=story?620:520;
  x.fillStyle="rgba(255,255,255,.08)";x.strokeStyle="rgba(255,201,74,.55)";x.lineWidth=3;x.beginPath();x.roundRect(bx,by,bw,bh,44);x.fill();x.stroke();
  x.fillStyle="#ffc94a";x.beginPath();x.roundRect(W/2-200,by-34,400,68,34);x.fill();x.fillStyle="#1a1040";x.font=F("600",34);x.fillText(String(modeName(g)).slice(0,24),W/2,by+12);
  if(rush){x.fillStyle="#fff";x.font=F("700",140,'"Fredoka", Mitr, sans-serif');x.fillText(fmt(fin.score),W/2,by+200);x.fillStyle="#cfc8f0";x.font=F("600",32);x.fillText(L("ptsU"),W/2,by+248)}
  else{x.fillStyle="#cfc8f0";x.font=F("600",40);x.fillText(L("cardYou"),W/2,by+90);x.fillStyle="#fff";x.font=F("700",150,'"Fredoka", Mitr, sans-serif');x.fillText(R.thai+"%",W/2,by+240);
    x.fillStyle="#ffd98a";x.font=F("600",40);const lv=thaiLv(R.thai)[0];x.fillText(lv.length>26?lv.slice(0,25)+"…":lv,W/2,by+300)}
  const k=[[rush?fin.ok+"":fin.ok+"/"+fin.n,rush?L("kRushOk"):L("kOk")],[fmt(fin.score),L("ptsU")],["🔥 "+fin.bestStreak,L("kStreak")]];
  k.forEach(([v,l],i)=>{const cx=bx+bw*(i+.5)/3;x.fillStyle="#ffc94a";x.font=F("700",52,'"Fredoka", Mitr, sans-serif');x.fillText(v,cx,by+bh-130);x.fillStyle="#cfc8f0";x.font=F("500",28);x.fillText(l,cx,by+bh-90)});
  x.fillStyle="#fff";x.font=F("600",34);const nm=(myName()||"").slice(0,20);x.fillText((nm?nm+" · ":"")+rankName(R.after.rank),W/2,by+bh-30);
  const dy=by+bh+(story?150:100);x.fillStyle="#ffc94a";x.font=F("700",52);x.fillText(L("cardDare"),W/2,dy);
  x.fillStyle="#ff9fcd";x.font=F("600",34);x.fillText(shareUrl().replace(/^https?:\/\//,""),W/2,dy+56);
  return await new Promise(r=>c.toBlob(r,"image/png"))}
// ---------- ดวลกับเพื่อน (ห้อง) ----------
async function challengeFromRun(){const R=RESULT;if(!REMOTE){toast(L("e").room_local,3000);return}const host=await askName();if(!host)return;
  try{const room=await apiCall("/api/tk/rooms",{pid:pid(),host,sid:R.g.sid,label:R.g.label});P.cnt.made++;checkAch({});saveP();track("challenge_created",{from:"result"});showRoomCreated(room)}catch(e){toast(errMsg(e),3000)}}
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
  <section class="card stack"><h3>${esc(L("roomCreateH"))}</h3><label class="small" for="rm-cat">${esc(L("pracCat"))}</label><select id="rm-cat"><option value="-1">🎲 ${esc(L("catAll"))}</option>${L("cats").map((c,i)=>`<option value="${i}">${catIc(i)} ${esc(c)}</option>`).join("")}</select>
    <button class="btn" id="rm-make" type="button">${esc(L("roomCreate"))}</button><div class="msg" id="rm-msg" role="alert"></div></section>
  <form class="card stack" id="rm-join" autocomplete="off"><h3>🔑 ${esc(L("joinH"))}</h3><div class="joinrow"><input id="rm-code" type="text" maxlength="7" inputmode="text" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go" placeholder="BEE-582" aria-label="${esc(L("roomCode"))}"><button class="btn" type="submit">${esc(L("joinBtn"))}</button></div><div class="msg" id="rm-jmsg" role="alert"></div></form>
  ${REMOTE?"":`<p class="small muted">${esc(L("e").room_local)}</p>`}`;
  $("rm-back").onclick=()=>go("home");
  $("rm-make").onclick=async()=>{if(!REMOTE){$("rm-msg").textContent=L("e").room_local;return}const host=await askName();if(!host)return;const cat=+$("rm-cat").value;
    try{const room=await apiCall("/api/tk/rooms",{pid:pid(),host,f:filt({cat}),label:cat>=0?L("cats")[cat]:null});P.cnt.made++;checkAch({});saveP();track("challenge_created",{from:"hub"});showRoomCreated(room)}catch(e){$("rm-msg").textContent=errMsg(e)}};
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
  try{room=await apiGet("/api/tk/rooms/"+code);remRoom(room.code||code,room.host)}catch(e){if(e&&e.status===404)forgetRoom(code);$("v-room").innerHTML=`<div class="card empty"><img src="${MASCOT}" alt=""><b>${esc(errMsg(e))}</b><button class="btn" id="ro-h" type="button">${esc(L("home"))}</button></div>`;$("ro-h").onclick=()=>go("home");return}
  $("v-room").innerHTML=`<section class="card hero-r"><small class="eyebrow">THAI KNOW-IT-ALL DUEL · ${room.code.slice(0,3)}-${room.code.slice(3)}</small><h2>${esc(L("challenged",room.host))}</h2><p class="small muted">${esc(room.label||L("catAll"))} · ${room.n} ${esc(L("qU"))} · ${esc(L("roomPlayers",room.players))}</p>
    ${room.top?`<p class="small">${esc(L("roomTop"))}</p><div class="who">${esc(room.top.name)}</div><div class="amt"><span>${fmt(room.top.score)}</span><small>${esc(L("ptsU"))}</small></div>`:""}<p class="muted">${esc(L("canBeat"))}</p></section>
    <div class="actdock"><button class="btn xl block" id="ro-acc" type="button">${esc(L("accept"))}</button></div><div id="ro-board"></div>`;
  $("ro-acc").onclick=()=>{track("challenge_accepted");startGame({mode:"room",code})};showRoomBoard(code,false)}
async function showRoomBoard(code,inResult){if(!REMOTE||!code)return;let j;try{j=await apiGet(`/api/tk/rooms/${code}/scores?pid=${pid()}`)}catch(e){return}
  const list=j.list||[];if(!list.length)return;const md=["🥇","🥈","🥉"],top=list[0],second=list[1];
  const html=`<section class="card" id="rbd"><div class="between"><h3>${esc(L("roomBoard"))}</h3><span class="chip">● ${esc(L("roomLive"))}</span></div>
    <div class="cmp" role="table" aria-label="${esc(L("roomBoard"))}"><div class="cr hd" role="row"><span role="columnheader">#</span><span role="columnheader">${esc(L("player"))}</span><span role="columnheader">${esc(L("scoreU"))}</span><span role="columnheader">${esc(L("kAcc"))}</span><span role="columnheader">${esc(L("kAvg"))}</span><span role="columnheader">${esc(L("kHints"))}</span></div>
    ${list.map((p,k)=>`<div class="cr${p.me?" me":""}" role="row"><span role="cell">${p.flag?"🚩":k<3?md[k]:k+1}</span><span class="nm" role="cell">${esc(p.name)}${p.me?` <small>(${esc(L("you"))})</small>`:""}</span><span role="cell" class="sc">${fmt(p.score)}</span><span role="cell">${p.n?Math.round(100*p.ok/p.n):0}%</span><span role="cell">${p.avg!=null?p.avg+"s":"—"}</span><span role="cell">${p.hints}</span></div>`).join("")}</div>
    ${second&&!top.flag&&!second.flag&&top.score>second.score?`<p class="small hl">${esc(L("winsBy",top.name,fmt(top.score-second.score)))}</p>`:""}
    <div class="row"><button class="btn sm" id="rb-re" type="button">🔁 ${esc(L("rematch"))}</button></div></section>`;
  if(inResult){const slot=window.BBResult&&BBResult.active?BBResult.active.slot("rank"):null;if(!slot)return;const me=list.find(p=>p.me),tie=second&&top.score===second.score;
    slot.innerHTML=html.replace('<section class="card" id="rbd">','<div id="rbd">').replace(/<div class="between">.*?<\/div>/,"").replace(/<div class="row">.*?<\/div><\/section>$/,"</div>");
    const h=document.querySelector(".bbr-eyebrow");if(h&&me&&second)h.textContent=tie&&me.score===top.score?L("rsTie"):me===top?L("rsWin"):L("rsLose");startRoomPoll(code,inResult);return}
  const host=$("ro-board");if(!host)return;const prev=document.getElementById("rbd");if(prev)prev.remove();
  if(!inResult&&list.some(p=>p.me)){const ac=$("ro-acc");if(ac)ac.outerHTML=`<p class="small hl">${esc(L("e").played)}</p>`}
  const d=document.createElement("div");d.innerHTML=html;host.appendChild(d.firstChild);
  $("rb-re").onclick=()=>rematch();startRoomPoll(code,inResult)}
let RPOLL=null;
function stopRoomPoll(){if(RPOLL){clearInterval(RPOLL.t);RPOLL=null}}
function startRoomPoll(code,inResult){if(RPOLL&&RPOLL.code===code)return;stopRoomPoll();const v=VIEW;RPOLL={code,t:setInterval(()=>{if(VIEW!==v||document.hidden)return;showRoomBoard(code,inResult)},15000)}}
async function rematch(){if(!REMOTE){toast(L("e").room_local,3000);return}const host=await askName();if(!host)return;
  try{const room=await apiCall("/api/tk/rooms",{pid:pid(),host,f:filt({})});P.cnt.made++;saveP();track("challenge_created",{from:"rematch"});showRoomCreated(room)}catch(e){toast(errMsg(e),3000)}}
// ---------- อันดับ ----------
let BTAB="today";
async function renderBoard(){show("board");$("v-board").innerHTML=`<div class="ph"><h2>🏆 ${esc(L("boardH"))}</h2><p class="muted small">${esc(L("boardS"))}</p></div>
  <div class="seg wide" role="tablist"><button role="tab" id="b-today" aria-selected="${BTAB==="today"}">${esc(L("today"))}</button><button role="tab" id="b-week" aria-selected="${BTAB==="week"}">${esc(L("week"))}</button></div><div id="b-list"><div class="empty"><span class="spin" aria-hidden="true"></span></div></div><p class="small muted" id="b-me"></p>`;
  $("b-today").onclick=()=>{BTAB="today";renderBoard()};$("b-week").onclick=()=>{BTAB="week";renderBoard()};
  const el=$("b-list");if(!REMOTE){el.innerHTML=`<div class="card empty"><img src="${MASCOT}" alt="">${esc(L("boardOff"))}</div>`;return}
  let j;try{j=await apiGet(`/api/tk/board?type=${BTAB}&pid=${pid()}`)}catch(e){el.innerHTML=`<div class="card empty"><img src="${MASCOT}" alt="">${esc(errMsg(e))}<button class="btn sm" id="b-retry" type="button">${esc(L("retry"))}</button></div>`;$("b-retry").onclick=renderBoard;return}
  if(VIEW!=="board")return;
  if(!j.list.length){el.innerHTML=`<div class="card empty"><img src="${MASCOT}" alt="">${esc(L("boardEmpty"))}<button class="btn sm" id="b-play" type="button">${esc(L("playDaily"))}</button></div>`;$("b-play").onclick=()=>startGame({mode:"daily"});return}
  const md=["🥇","🥈","🥉"];let r=0;el.innerHTML=`<ol class="lb">${j.list.map(p=>{const lab=p.flag?"🚩":r<3?md[r]:r+1;r++;return `<li class="${p.me?"me":""}"><span class="rk" ${p.flag?`title="${esc(L("flag"))}"`:""}>${lab}</span><span class="nm">${esc(p.name)}${p.me?` · ${esc(L("you"))}`:""}<small>${BTAB==="week"?esc(L("days",p.days)):p.ok+"/"+(p.n||10)+" · 💡"+(p.hints||0)}</small></span><span class="sc">${fmt(p.score)}</span></li>`}).join("")}</ol>`;
  if(j.me&&!j.list.some(p=>p.me))$("b-me").textContent=L("mine",j.me.rank,j.total)}
// ---------- ตั้งค่า ----------
function renderSettings(){show("settings");
  $("v-settings").innerHTML=`<button class="btn ghost sm back" type="button" id="s-back">← ${esc(L("back"))}</button><div class="ph"><h2>${esc(L("setH"))}</h2></div>
  <label class="switch"><span><b>🎵 ${esc(L("musicH"))}</b><small class="muted">${esc(L("musicS"))}</small></span><input type="checkbox" id="s-music" ${window.BBMusic&&BBMusic.on?"checked":""}></label>
  <div class="btnrow"><button class="btn ghost" type="button" data-bbsave>💾 ${esc(L("saveMove"))}</button><button class="btn ghost" id="s-tut" type="button">${esc(L("tutAgain"))}</button><button class="btn danger" id="s-reset" type="button">${esc(L("resetH"))}</button></div>
  <p class="small muted">${esc(L("privacyNote"))} · <a href="${LINKS.privacy}">${esc(L("privacy"))}</a> · <a href="${LINKS.terms}">${esc(L("terms"))}</a></p><p class="disc">${esc(L("disclaimer"))}</p>`;
  $("s-back").onclick=()=>go("home");
  const sm=$("s-music");if(sm)sm.onchange=e=>{window.BBMusic&&BBMusic.setOn(e.target.checked)};
  $("s-tut").onclick=()=>onboarding(true);
  $("s-reset").onclick=()=>{if(!confirm(L("resetAsk")))return;const keep={...P.set,tut:true};P=freshProg();P.set=keep;MEM={};BOOK=[];saveP();saveM();saveB();toast(L("resetDone"));renderSettings()}}
// ครั้งแรก: วิธีเล่นสั้น ๆ
function onboarding(force){if(P.set.tut&&!force)return;
  const ov=overlay(`<div class="onb"><img class="onbimg" src="${COVER}" alt="" width="640" height="360"><h2>${esc(L("onbH"))}</h2><ol class="how">${L("how").map(s=>`<li><span aria-hidden="true">${s[0]}</span><span><b>${esc(s[1])}</b><small>${esc(s[2])}</small></span></li>`).join("")}</ol>${UI==="en"?`<p class="small muted">💬 ${esc(L("thaiOnly"))}</p>`:""}</div>
   <div class="sheetbar"><button class="btn" id="ob-go" type="button">${esc(L("onbGo"))}</button></div>`,
   ()=>{P.set.tut=true;saveP();if(VIEW==="home")renderHome()},{cls:"tall",label:L("onbH")});
  $("ob-go").onclick=()=>ov.close()}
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
  if(!P.set.tut&&code.length!==6&&!/^#\/(daily|rush)/.test(location.hash))setTimeout(()=>onboarding(false),300)}
