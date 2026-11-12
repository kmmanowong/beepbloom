// ===================== TYPING SPROUT · หน้าเกม (ฝึกพิมพ์ไทย / อังกฤษ) =====================
const REMOTE=__REMOTE__, TYDATA=__TYDATA__;
const LINKS={home:"__LINK_HOME__",privacy:"__LINK_PRIVACY__"}, MASCOT="__MARK192__", MASC=__TYMASC__, COVER="__TYCOVER__", SPR=__TYSPR__;
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const store={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let UI=store.get("esqLang",null)||((navigator.language||"").toLowerCase().startsWith("th")?"th":"en");
const L=(k,...a)=>{const v=I18N[UI][k]??I18N.th[k];return typeof v==="function"?v(...a):v};
const fmt=n=>Math.round(n||0).toLocaleString("en-US");
const reduced=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
const dayKeyTH=(ms=Date.now())=>new Date(ms+7*36e5).toISOString().slice(0,10);
const dayIdx=day=>Math.floor(Date.parse(day+"T00:00:00Z")/864e5);
const nextMidnightTH=()=>{const d=new Date(Date.now()+7*36e5);return Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()+1)-7*36e5};
const untilMidnight=()=>{const s=Math.max(0,nextMidnightTH()-Date.now())/1000;return L("countdown",Math.floor(s/3600),Math.floor(s%3600/60))};
const track=(name,props={})=>{try{window.dispatchEvent(new CustomEvent("beepbloom:analytics",{detail:{game:"typing-sprout",name,...props,t:Date.now()}}))}catch(e){}};
const G=makeTYCore(TYDATA),TYVER=TYDATA.ver;
// ---------- เสียงเอฟเฟกต์ (สังเคราะห์) ----------
const Sound=(()=>{let on=store.get("esqSound",true)!==false,ctx=null;
  const ensure=()=>{if(!ctx){try{ctx=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return null}}if(ctx.state==="suspended")ctx.resume();return ctx};
  function tone(f,d,type,vol,when,slide){const c=ensure();if(!c)return;const t0=c.currentTime+(when||0),o=c.createOscillator(),g=c.createGain();o.type=type||"sine";o.frequency.setValueAtTime(f,t0);
    if(slide)o.frequency.exponentialRampToValueAtTime(slide,t0+d);g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(vol||.07,t0+.008);g.gain.exponentialRampToValueAtTime(.0001,t0+d);o.connect(g).connect(c.destination);o.start(t0);o.stop(t0+d+.02)}
  const fx={key:()=>tone(1500+Math.random()*300,.025,"triangle",.018),wrong:()=>tone(200,.16,"sawtooth",.035,0,140),pop:()=>{tone(660,.06,"triangle",.05,0,1320);tone(1320,.08,"sine",.03,.04)},
    miss:()=>tone(300,.25,"sine",.05,0,120),fever:()=>[880,1109,1319,1760].forEach((f,i)=>tone(f,.09,"triangle",.05,i*.05)),star:()=>[784,988,1175].forEach((f,i)=>tone(f,.14,"triangle",.06,i*.12)),
    win:()=>[523,659,784,1047].forEach((f,i)=>tone(f,.18,"triangle",.06,i*.11)),click:()=>tone(660,.05,"triangle",.035),go:()=>tone(988,.12,"triangle",.06),tick:()=>tone(700,.06,"square",.03)};
  return {get on(){return on},toggle(){on=!on;store.set("esqSound",on);if(on){ensure();fx.click()}return on},play(k){if(on&&fx[k])try{fx[k]()}catch(e){}}}})();
// ---------- ผู้เล่น ----------
const randHex=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>b.toString(16).padStart(2,"0")).join("");
function pid(){let p=store.get("esqPid","");if(!/^[a-f0-9]{24}$/.test(p)){p=randHex(12);store.set("esqPid",p)}return p}
const cleanName=s=>[...String(s||"").replace(/[\u0000-\u001f<>]/g,"").replace(/\s+/g," ").trim()].slice(0,20).join("");
__NAMES__
function funnyName(){for(let k=0;k<30;k++){const a=ANIMALS[Math.floor(Math.random()*ANIMALS.length)],d=ADJS[Math.floor(Math.random()*ADJS.length)],n=(UI==="th"?a[0]+d[0]:d[1]+" "+a[1]);if([...n].length<=20)return n}return UI==="th"?"ต้นกล้านิ้วไว":"Swift Sprout"}
const myName=()=>{const a=window.BBAuth&&BBAuth.state==="authenticated"&&BBAuth.user&&BBAuth.user.user&&BBAuth.user.user.nickname;return a||cleanName(store.get("esqName",""))};
// ---------- ความคืบหน้า ----------
const PKEY="tyProg";
function freshProg(){return {v:1,pts:0,runs:0,keys:0,plots:{th:{},en:{}},kst:{th:{},en:{}},best:{th:{},en:{}},daily:{},streak:{last:null,count:0,best:0},set:{lang:null,tut:false,kb:true}}}
function loadP(){const f=freshProg(),p=Object.assign(f,store.get(PKEY,{}));for(const k of ["plots","kst","best"])p[k]=Object.assign({th:{},en:{}},p[k]||{});p.set=Object.assign(freshProg().set,p.set||{});p.streak=Object.assign(freshProg().streak,p.streak||{});return p}
let P=loadP();const saveP=()=>store.set(PKEY,P);
const CL=()=>P.set.lang||(UI==="en"?"en":"th");   // คอร์สที่เลือก (แยกจากภาษาของหน้าจอ)
const LANGN=l=>L("langN")[l];
function streakNow(){const s=P.streak;if(!s.last)return 0;return dayIdx(dayKeyTH())-dayIdx(s.last)<=1?s.count:0}
function bumpStreak(){const d=dayKeyTH(),s=P.streak;if(s.last===d)return false;s.count=s.last&&dayIdx(d)-dayIdx(s.last)===1?s.count+1:1;s.last=d;s.best=Math.max(s.best||0,s.count);return true}
// สถิติรายปุ่ม: [จำนวนครั้ง, พลาด]
function stat(lang,ch,ok){if(ch===" ")return;const m=P.kst[lang],v=m[ch]||(m[ch]=[0,0]);v[0]++;if(!ok)v[1]++;if(v[0]>400){v[0]=Math.round(v[0]/2);v[1]=Math.round(v[1]/2)}}
function weakKeys(lang,n=4){return Object.entries(P.kst[lang]).filter(([c,v])=>v[0]>=8&&v[1]/v[0]>.06).sort((a,b)=>b[1][1]/b[1][0]-a[1][1]/a[1][0]).slice(0,n).map(x=>x[0])}
function mastered(lang){return Object.values(P.kst[lang]).filter(v=>v[0]>=15&&v[1]/v[0]<=.05).length}
const totalKeys=lang=>G.COURSE[lang].reduce((a,p)=>a+p.keys.length,0);
// บทเรียน: แปลง × 5 บท ปลดล็อกทีละบท
const LIDS=lang=>G.COURSE[lang].flatMap(p=>Array.from({length:G.LESSONS},(_,i)=>p.id+"-"+(i+1)));
const starsOf=(lang,id)=>P.plots[lang][id]||0;
function unlocked(lang,id){const ids=LIDS(lang),i=ids.indexOf(id);return i<=0||starsOf(lang,ids[i-1])>0}
function nextLesson(lang){const ids=LIDS(lang);for(const id of ids)if(unlocked(lang,id)&&!starsOf(lang,id))return id;return ids.filter(id=>unlocked(lang,id)).slice(-1)[0]||ids[0]}
const starTotal=lang=>Object.values(P.plots[lang]).reduce((a,b)=>a+b,0);
const plotName=(lang,id)=>L("plots")[lang][id-1]||"";
const lessonName=k=>L("lessonK")[k-1]||"";
// ---------- เอนจิน: Local (พรีวิว) / Remote (เว็บจริง) ----------
async function apiCall(path,body,method="POST"){let r;try{r=await fetch(path,method==="POST"?{method,cache:"no-store",headers:{"content-type":"application/json"},body:JSON.stringify(body||{})}:{cache:"no-store"})}catch(e){throw {code:"net"}}
  let j=null;try{j=await r.json()}catch(e){}if(!r.ok)throw {code:(j&&j.error)||"net",status:r.status};return j}
const API={start:o=>apiCall("/api/ty/start",{pid:pid(),name:myName(),ver:TYVER,...o}),finish:(sid,log)=>apiCall("/api/ty/finish",{sid,log})};
function LocalEngine(){let drops=null,mode=null;return {
  async start(o){mode=o.mode;const day=dayKeyTH();drops=G.schedule(o.mode==="daily"?G.dailySeed(day,o.lang):(Math.random()*4294967296)>>>0,o.lang,o.mode);return {sid:"local",mode,lang:o.lang,day,official:false,drops,local:true}},
  async finish(sid,log){const fin=G.replay(drops,mode,log);return {final:fin}}}}
const errMsg=e=>{const c=e&&e.code;if(c==="stale"){try{if(!sessionStorage.getItem("tyReloaded")){sessionStorage.setItem("tyReloaded","1");setTimeout(()=>location.reload(),600)}}catch(x){}}return (L("e")[c])||L("e").net};
// ---------- UI พื้นฐาน ----------
const VIEWS=["home","path","lesson","rush","proverb","race","room","result","board","settings"];
let VIEW="home",ACTIVE=null;   // ACTIVE: เกม/บทเรียนที่กำลังพิมพ์อยู่
const DOCKV={home:"home",path:"path",rush:"rush",room:"rush",board:"board",settings:"home"};
function show(v){VIEW=v;if(v!=="rush"&&v!=="race"&&window.BBMusic)BBMusic.stop();if(v!=="room")clearInterval(ROOMPOLL);const dk=$("dock");if(dk){const on=v in DOCKV&&!(v==="rush"&&ACTIVE);dk.hidden=!on;document.body.classList.toggle("dockon",on);dk.querySelectorAll("button").forEach(b=>{if(b.dataset.go===DOCKV[v])b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")})}
  VIEWS.forEach(x=>{$("v-"+x).hidden=x!==v});document.body.dataset.view=v;if(v!=="lesson"&&v!=="rush")window.scrollTo({top:0,behavior:"auto"})}
function go(v,arg){const h="#/"+v+(arg!=null?"/"+arg:"");if(location.hash!==h)location.hash=h;else route()}
function route(){if(ACTIVE&&!ACTIVE.done&&ACTIVE.mode)return;ACTIVE=null;const m=location.hash.match(/^#\/(\w+)(?:\/([\w-]+))?/);const v=m?m[1]:"home",a=m&&m[2];
  if(a&&(a==="th"||a==="en")&&["path","board","rush","daily"].includes(v)){P.set.lang=a;saveP()}
  if(v==="path")renderPath();else if(v==="board")renderBoard();else if(v==="rush")renderRushHub();else if(v==="settings")renderSettings();
  else if(v==="lesson"&&a&&/^\d-\d$/.test(a))startLesson(CL(),a);else if(v==="room"&&a&&/^[A-Z2-9]{6}$/.test(a))renderRoom(a);else if(v==="proverb")renderRushHub();else if(v==="daily"){renderHome();setTimeout(()=>startRush({mode:"daily"}),60)}else renderHome()}
window.addEventListener("hashchange",route);
function toast(t,ms=2400){const el=document.createElement("div");el.className="toast";el.setAttribute("role","status");el.textContent=t;document.body.appendChild(el);setTimeout(()=>el.remove(),ms)}
function overlay(html,onClose,o={}){const host=$("ovl");const prev=document.activeElement;host.innerHTML=`<div class="ovl" role="dialog" aria-modal="true"${o.label?` aria-label="${esc(o.label)}"`:""}><div class="sheet ${o.cls||""}"><span class="grab" aria-hidden="true"></span>${html}</div></div>`;
  const sh=host.querySelector(".sheet"),bg=host.querySelector(".ovl");document.body.classList.add("modal");
  const f=sh.querySelector("button,input,a,select");f&&setTimeout(()=>f.focus({preventScroll:true}),30);
  const k=e=>{if(e.key==="Escape")close()};document.addEventListener("keydown",k);if(o.dismiss!==false)bg.addEventListener("click",e=>{if(e.target===bg)close()});
  let closed=false;function close(){if(closed)return;closed=true;document.removeEventListener("keydown",k);host.innerHTML="";document.body.classList.remove("modal");try{prev&&prev.focus({preventScroll:true})}catch(e){}onClose&&onClose()}
  return {close,el:sh}}
async function askName(){const cur=myName();if(cur)return cur;if(window.BBName){const v=await BBName.open({suggest:true});return v?cleanName(v):null}const v=cleanName(funnyName());store.set("esqName",v);return v}
function langTabs(id,cur){return `<div class="tracks" role="tablist" aria-label="${esc(L("courseAria"))}" id="${id}">${["th","en"].map(l=>`<button type="button" role="tab" class="trk t-${l}" data-l="${l}" aria-selected="${l===cur}"><span class="tg" aria-hidden="true">${l==="th"?"ก":"Aa"}</span><span class="tt"><b>${esc(L("courseN")[l])}</b><small>${esc(L("courseS",l,mastered(l),totalKeys(l),P.best[l].wpm||0))}</small></span></button>`).join("")}</div>`}
function bindTabs(id,fn){const el=$(id);if(!el)return;el.querySelectorAll("[data-l]").forEach(b=>b.onclick=()=>{const l=b.dataset.l;if(l===CL())return;P.set.lang=l;saveP();Sound.play("click");fn(l)})}
// ---------- หน้าแรกของเกม ----------
let DAILYINFO=null;
function renderHome(){show("home");const lang=CL(),day=dayKeyTH(),played=P.daily[day+":"+lang],nl=nextLesson(lang),[pl,lk]=nl.split("-").map(Number),wk=weakKeys(lang),stk=streakNow();
  const nLess=LIDS(lang).length,done=LIDS(lang).filter(id=>starsOf(lang,id)).length;
  $("v-home").innerHTML=`<div class="hcol ha">
  <section class="dhero" aria-label="TYPING SPROUT"><img class="gcover" src="${COVER}" alt="TYPING SPROUT · ฝึกพิมพ์ไทย · English typing" width="1280" height="720" fetchpriority="high" decoding="async"><p class="tag">${esc(L("tagline"))}</p></section>
  ${langTabs("h-tabs",lang)}
  <section class="card skill" aria-labelledby="h-sk"><h2 id="h-sk">${esc(L("skillH",lang))}</h2>
    <div class="sstat"><span><b>${fmt(P.best[lang].wpm||0)}</b><small>${esc(L("bestWpm"))}</small></span><span><b>${mastered(lang)}<small>/${totalKeys(lang)}</small></b><small>${esc(L("keysM"))}</small></span><span><b>🔥 ${stk}</b><small>${esc(L("dayStreak"))}</small></span></div>
    ${wk.length?`<div class="weak"><small class="muted">${esc(L("weakH"))}</small><span>${wk.map(c=>`<b class="kc${G.isComb(c)?" cm":""}">${esc(G.isComb(c)?"◌"+c:c)}</b>`).join("")}</span></div>`:`<p class="muted small">${esc(L("weakNone"))}</p>`}</section></div>
  <div class="hcol hb">
  <section class="card daily" aria-labelledby="h-dh"><div class="dh"><div><small class="eyebrow">${esc(L("dailyEy"))} · ${esc(new Date(day+"T12:00:00Z").toLocaleDateString(L("locale"),{day:"numeric",month:"short"}))}</small><h2 id="h-dh">${esc(L("dailyH",lang))}</h2>
      <p class="muted small">${esc(L("dailyS"))}</p></div><img class="dmasc" src="${SPR.run}" alt="" width="96" height="78"></div>
    <div class="chips"><span class="chip">⏱️ ${esc(L("chip60"))}</span><span class="chip">🌱 ${esc(L("chipSame"))}</span><span class="chip" id="d-live" hidden></span></div>
    ${played?`<div class="done"><b>${esc(L("dailyDone",fmt(played.s),played.w))}</b><span class="small muted">${esc(L("dailyNext",untilMidnight()))}</span></div><div class="cta2"><button class="btn" id="h-board" type="button">🏆 ${esc(L("seeBoard"))}</button><button class="btn ghost" id="h-dprac" type="button">${esc(L("dailyPractice"))}</button></div>`
      :`<div class="cta2"><button class="btn xl" id="h-daily" type="button">${esc(L("playDaily"))}</button><button class="btn ghost" id="h-board" type="button">🏆 ${esc(L("seeBoard"))}</button></div>`}</section>
  <button class="card row-card cont" id="h-next" type="button"><span class="ic" aria-hidden="true">🌱</span><span class="tt"><small class="eyebrow">${esc(L("contEy"))}</small><b>${esc(L("plotN",pl))} · ${esc(plotName(lang,pl))}</b><small>${esc(L("lessonOf",lk,lessonName(lk)))} · ${esc(L("doneOf",done,nLess))}</small><span class="bar" aria-hidden="true"><i style="width:${(100*done/nLess).toFixed(1)}%"></i></span></span><span class="go" aria-hidden="true">›</span></button>
  <div class="modes">
    <button class="card mode" id="h-speed" type="button"><span class="mi" aria-hidden="true">⚡</span><b>${esc(L("mSpeed"))}</b><small>${esc(L("mSpeedS",fmt(P.best[lang].speed||0)))}</small></button>
    <button class="card mode" id="h-path" type="button"><span class="mi" aria-hidden="true">🗺️</span><b>${esc(L("mPath"))}</b><small>${esc(L("mPathS",starTotal(lang),nLess*3))}</small></button>
    <button class="card mode" id="h-pv" type="button"><span class="mi" aria-hidden="true">📜</span><b>${esc(L("pvName",lang))}</b><small>${esc(L("pvShort"))}</small></button>
    <button class="card mode" id="h-race" type="button"><span class="mi" aria-hidden="true">🏁</span><b>${esc(L("raceH"))}</b><small>${esc(L("raceShort"))}</small></button></div>
  <p class="kbnote">⌨️ ${esc(L("kbNote"))}</p></div>`;
  bindTabs("h-tabs",()=>renderHome());
  const d=$("h-daily");if(d)d.onclick=()=>startRush({mode:"daily"});const dp=$("h-dprac");if(dp)dp.onclick=()=>startRush({mode:"daily"});
  $("h-board").onclick=()=>go("board");$("h-next").onclick=()=>startLesson(lang,nl);$("h-speed").onclick=()=>startRush({mode:"speed"});$("h-path").onclick=()=>go("path");$("h-pv").onclick=()=>go("rush");$("h-race").onclick=()=>go("rush");
  if(REMOTE&&!DAILYINFO)apiCall("/api/ty/daily",null,"GET").then(j=>{DAILYINFO=j;liveChip()}).catch(()=>{});else liveChip()}
function liveChip(){const el=$("d-live");if(!el||!DAILYINFO)return;const n=(DAILYINFO.players||{})[CL()]||0;if(n){el.hidden=false;el.textContent="👥 "+L("players",fmt(n))}}
// ---------- เส้นทาง (สวนต้นกล้า) ----------
function renderPath(){show("path");const lang=CL(),C=G.COURSE[lang];
  $("v-path").innerHTML=`<div class="phead"><h2>${esc(L("pathH"))}</h2><p class="muted small">${esc(L("pathS"))}</p></div>${langTabs("p-tabs",lang)}
  <ol class="tplots">${C.map(p=>{const ks=p.keys.slice(0,14),ids=Array.from({length:G.LESSONS},(_,i)=>p.id+"-"+(i+1)),open=unlocked(lang,ids[0]),st=ids.reduce((a,id)=>a+starsOf(lang,id),0);
    return `<li class="card tplot${open?"":" locked"}"><div class="tph"><span class="pn">${p.id}</span><span class="pt"><b>${esc(plotName(lang,p.id))}</b><small>${ks.length?ks.map(c=>esc(G.isComb(c)?"◌"+c:c)).join(" "):esc(L("plotAll"))}</small></span><span class="pst">${st}/${G.LESSONS*3} ★</span></div>
      <div class="lessons">${ids.map((id,i)=>{const s=starsOf(lang,id),u=unlocked(lang,id);return `<button type="button" class="les${s?" done":""}${u?"":" lock"}" data-id="${id}"${u?"":" disabled"} aria-label="${esc(L("lessonOf",i+1,lessonName(i+1))+(u?" · "+s+"★":" · "+L("locked")))}"><b>${i+1}</b><small>${u?(s?"★".repeat(s)+"☆".repeat(3-s):esc(lessonName(i+1))):"🔒"}</small></button>`}).join("")}</div></li>`}).join("")}</ol>`;
  bindTabs("p-tabs",()=>renderPath());
  $("v-path").querySelectorAll(".les[data-id]").forEach(b=>b.onclick=()=>startLesson(lang,b.dataset.id))}
// ---------- แป้นพิมพ์บนจอ ----------
function kbHTML(lang,set){const lay=G.LAYOUT[lang],row=(codes,ri)=>`<div class="kr r${ri}">${ri===3?`<span class="k wide shift" data-code="ShiftLeft">Shift</span>`:ri===2?`<span class="k wide caps" aria-hidden="true"></span>`:ri===1?`<span class="k wide tab" aria-hidden="true"></span>`:""}${codes.map(c=>{const [n,s]=lay[c],f=G.POS[c].finger,on=set.has(n)||set.has(s);
    const lab=x=>G.isComb(x)||x==="ำ"&&false?"◌"+x:x;return `<span class="k f${f}${on?"":" off"}" data-code="${c}"><b>${esc(lab(n))}</b>${lang==="th"||/[^a-z0-9]/i.test(s)?`<i>${esc(lab(s))}</i>`:""}</span>`}).join("")}${ri===3?`<span class="k wide shift" data-code="ShiftRight">Shift</span>`:""}</div>`;
  return `<div class="kb" aria-hidden="true">${G.ROWS.map(row).join("")}<div class="kr r4"><span class="k space f8" data-code="Space"></span></div></div>`}
function kbMark(root,lang,ch){root.querySelectorAll(".k.next,.k.shiftnext").forEach(k=>k.classList.remove("next","shiftnext"));if(ch==null)return null;
  const k=ch===" "?{code:"Space",shift:false}:G.keyOf(lang,ch);if(!k)return null;const el=root.querySelector(`[data-code="${k.code}"]`);el&&el.classList.add("next");
  if(k.shift){const f=G.POS[k.code].finger;root.querySelector(`[data-code="${f<=3?"ShiftRight":"ShiftLeft"}"]`)?.classList.add("shiftnext")}return k}
const fingerName=f=>L("fingers")[f]||"";
// ---------- การพิมพ์ (ใช้ร่วมบทเรียน/งอกไว) ----------
const KIN=()=>$("kin");
document.addEventListener("keydown",e=>{if(!ACTIVE||ACTIVE.done||document.body.classList.contains("modal"))return;if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;
  if(e.key==="Escape"){e.preventDefault();ACTIVE.onEsc&&ACTIVE.onEsc();return}
  if(e.key==="Backspace"||e.key==="Enter"||e.key==="Tab"){e.preventDefault();return}
  let ch=null;if(P.set.kb!==false)ch=e.code==="Space"?" ":G.charOf(ACTIVE.lang,e.code,e.shiftKey);
  if(ch==null&&e.key&&[...e.key].length===1)ch=e.key;
  if(ch!=null){e.preventDefault();ACTIVE.feed(ch)}});
function bindKin(){const k=KIN();if(k._b)return;k._b=1;k.addEventListener("input",()=>{const v=k.value;k.value="";if(!ACTIVE||ACTIVE.done)return;for(const c of Array.from(v))ACTIVE.feed(c)});
  ["paste","drop","cut"].forEach(ev=>k.addEventListener(ev,e=>e.preventDefault()));document.addEventListener("paste",e=>{if(ACTIVE)e.preventDefault()})}
const focusKin=()=>{try{KIN().focus({preventScroll:true})}catch(e){}};
// กลุ่มตัวอักษรตามการแสดงผล (พยัญชนะ+สระบน/ล่าง+วรรณยุกต์ = 1 กลุ่ม) · ตรวจทีละตัวตามลำดับการกด
function clusters(text){const cp=Array.from(text),out=[];let i=0;
  const seg=typeof Intl!=="undefined"&&Intl.Segmenter?[...new Intl.Segmenter("th",{granularity:"grapheme"}).segment(text)].map(x=>x.segment):cp;
  for(const s of seg){const n=Array.from(s).length;out.push({s,a:i,b:i+n});i+=n}return out}
// ข้อความบทเรียน: ห่อแต่ละคำไม่ให้ตัดบรรทัดกลางคำ (ภาษาไทยตัดคำเองได้ทุกที่)
function wordsHTML(cl){let out="",w="";cl.forEach((c,i)=>{if(c.s===" "){out+=(w?`<span class="wd">${w}</span>`:"")+`<span class="c sp" data-i="${i}"> </span>`;w=""}else w+=`<span class="c" data-i="${i}">${esc(c.s)}</span>`});return out+(w?`<span class="wd">${w}</span>`:"")}
// แป้นพิมพ์บนจอ: ย่อให้พอดีความกว้าง
function fitKb(id){const w=$(id);if(!w)return;const kb=w.querySelector(".kb");if(!kb)return;kb.style.transform="";const sc=Math.min(1,(w.clientWidth-4)/kb.scrollWidth);kb.style.transform=sc<1?`scale(${sc})`:"";kb.style.transformOrigin="top left";kb.style.margin=sc<1?"0":"";w.style.height=sc<1?Math.ceil(kb.scrollHeight*sc)+"px":""}
addEventListener("resize",()=>fitKb("l-kb"));
// ---------- บทเรียน ----------
function startLesson(lang,id){if(!unlocked(lang,id)){toast(L("lockedT"));return}const [pl,k]=id.split("-").map(Number);
  const text=G.lesson(lang,pl,k,(Math.random()*4294967296)>>>0,weakKeys(lang,4));
  const cp=Array.from(text),cl=clusters(text);
  const S={lang,id,pl,k,text,cp,cl,pos:0,ok:0,err:0,t0:null,tl:null,errAt:new Set(),done:false,onEsc:()=>{ACTIVE=null;renderPath()}};
  ACTIVE=S;show("lesson");if(location.hash!=="#/lesson/"+id)history.replaceState(null,"","#/lesson/"+id);
  $("v-lesson").innerHTML=`<div class="lhead"><button class="iconbtn" id="l-back" type="button" aria-label="${esc(L("back"))}">←</button><span class="lt"><small class="eyebrow">${esc(L("courseN")[lang])} · ${esc(L("plotN",pl))} ${esc(plotName(lang,pl))}</small><b>${esc(L("lessonOf",k,lessonName(k)))}</b></span>
    <span class="lstats"><span><b id="l-acc">100%</b><small>${esc(L("acc"))}</small></span><span><b id="l-wpm">0</b><small>WPM</small></span></span></div>
  <div class="card ltext" id="l-text" lang="${lang}">${wordsHTML(cl)}</div>
  <p class="lhint" id="l-hint" aria-live="polite"></p>
  <div class="kbwrap" id="l-kb">${kbHTML(lang,G.allowed(lang,pl))}</div>
  <p class="muted small center tapnote">${esc(L("tapNote"))}</p>`;
  fitKb("l-kb");$("l-back").onclick=()=>{ACTIVE=null;go("path")};$("l-text").onclick=focusKin;
  S.feed=ch=>lessonFeed(S,ch);lessonPaint(S);if(matchMedia("(pointer:coarse)").matches)focusKin();track("lesson_start",{lang,id})}
function lessonPaint(S){const root=$("l-text");if(!root)return;const ci=S.cl.findIndex(c=>S.pos<c.b);
  root.querySelectorAll(".c").forEach((el,i)=>{const c=S.cl[i];el.classList.toggle("ok",S.pos>=c.b);el.classList.toggle("cur",i===ci);el.classList.toggle("bad",[...S.errAt].some(p=>p>=c.a&&p<c.b))});
  const cur=root.querySelector(".c.cur");if(cur&&cur.scrollIntoView&&root.scrollHeight>root.clientHeight)cur.scrollIntoView({block:"nearest"});
  const exp=S.cp[S.pos],k=kbMark($("l-kb"),S.lang,exp);
  $("l-hint").innerHTML=exp==null?"":`${esc(L("nextKey"))} <b class="kc${G.isComb(exp)?" cm":""}">${exp===" "?esc(L("space")):esc(G.isComb(exp)?"◌"+exp:exp)}</b> · ${esc(k?fingerName(k.code==="Space"?8:G.POS[k.code].finger):"")}${k&&k.shift?" + Shift":""}`;
  const tot=S.ok+S.err;$("l-acc").textContent=(tot?Math.round(100*S.ok/tot):100)+"%";$("l-wpm").textContent=S.t0&&S.tl-S.t0>1500?Math.min(250,Math.round(G.wpmOf(S.pos,S.tl-S.t0))):0}
function lessonFeed(S,ch){if(S.done)return;const now=performance.now(),exp=S.cp[S.pos];if(S.t0==null)S.t0=now;
  if(ch===exp){S.pos++;S.ok++;stat(S.lang,exp,true);Sound.play("key");S.tl=now;if(S.pos>=S.cp.length){lessonDone(S);return}}
  else{S.err++;stat(S.lang,exp,false);S.errAt.add(S.pos);Sound.play("wrong");const el=$("l-text");el&&(el.classList.remove("shake"),void el.offsetWidth,el.classList.add("shake"))}
  lessonPaint(S)}
function lessonDone(S){S.done=true;const ms=Math.max(1000,S.tl-S.t0),acc=S.ok/Math.max(1,S.ok+S.err),wpm=G.wpmOf(S.cp.length,ms),stars=G.lessonStars(S.lang,S.pl,acc,wpm);
  const prev=starsOf(S.lang,S.id);if(stars>prev)P.plots[S.lang][S.id]=stars;P.keys+=S.ok+S.err;P.runs++;P.pts+=Math.round(S.cp.length*acc);P.best[S.lang].wpm=Math.max(P.best[S.lang].wpm||0,stars?Math.min(200,Math.round(wpm)):0);
  const up=bumpStreak();saveP();track("lesson_done",{lang:S.lang,id:S.id,stars,wpm:Math.round(wpm),acc:Math.round(acc*100)});
  const ids=LIDS(S.lang),nx=ids[ids.indexOf(S.id)+1],canNext=nx&&unlocked(S.lang,nx),weakNow=[...S.errAt].map(i=>S.cp[i]).filter((c,i,a)=>c!==" "&&a.indexOf(c)===i).slice(0,6);
  const P0=G.COURSE[S.lang].find(p=>p.id===S.pl);
  $("v-lesson").innerHTML=`<section class="card lres" aria-labelledby="lr-h"><img src="${stars>=2?SPR.cele:stars?SPR.love:SPR.pack}" alt="" width="150" height="124" class="lrm">
    <h2 id="lr-h">${esc(stars?L("lrTitle")[stars-1]:L("lrRetry"))}</h2><div class="lrst" aria-label="${stars} ★">${[1,2,3].map(i=>`<span class="${i<=stars?"on":""}">★</span>`).join("")}</div>
    <div class="sstat"><span><b>${Math.round(wpm)}</b><small>WPM</small></span><span><b>${Math.round(acc*100)}%</b><small>${esc(L("acc"))}</small></span><span><b>${S.err}</b><small>${esc(L("errors"))}</small></span></div>
    <p class="muted small">${esc(stars?L("lrNeed3",Math.round(P0.wpm*1.3)):L("lrNeed",90))}</p>
    ${weakNow.length?`<div class="weak"><small class="muted">${esc(L("missedKeys"))}</small><span>${weakNow.map(c=>`<b class="kc${G.isComb(c)?" cm":""}">${esc(G.isComb(c)?"◌"+c:c)}</b>`).join("")}</span></div>`:""}
    ${up&&P.streak.count>1?`<p class="chip gold">🔥 ${esc(L("streakDays",P.streak.count))}</p>`:""}
    <div class="cta2">${canNext?`<button class="btn xl" id="lr-next" type="button">${esc(L("nextLesson"))} ›</button>`:""}<button class="btn ${canNext?"ghost":"xl"}" id="lr-again" type="button">↻ ${esc(L("again"))}</button></div>
    <div class="cta2"><button class="btn ghost" id="lr-path" type="button">🗺️ ${esc(L("mPath"))}</button><button class="btn ghost" id="lr-rush" type="button">⚡ ${esc(L("tryRush"))}</button></div></section>`;
  Sound.play(stars?"star":"miss");if(stars>=3&&window.BBResult&&BBResult.confetti)try{BBResult.confetti()}catch(e){}
  const n=$("lr-next");if(n)n.onclick=()=>startLesson(S.lang,nx);$("lr-again").onclick=()=>startLesson(S.lang,S.id);$("lr-path").onclick=()=>{ACTIVE=null;go("path")};$("lr-rush").onclick=()=>{ACTIVE=null;startRush({mode:"speed"})};
  try{window.dispatchEvent(new CustomEvent("beepbloom:progress",{detail:{game:"ty",finished:true,delay:3200}}))}catch(e){}}
// ---------- งอกไว (Sprout Rush) ----------
async function startRush(o){const lang=CL();if(o.mode==="daily"&&REMOTE){const n=await askName();if(!n)return}
  let eng=REMOTE?API:LocalEngine(),j;
  try{j=await eng.start({mode:o.mode,lang})}catch(e){   // ออฟไลน์ (แอปที่ติดตั้งไว้): โหมดฝึกเล่นในเครื่องได้ · daily ต้องต่อเน็ต
    if(!(REMOTE&&e&&e.code==="net"&&o.mode!=="daily"))return toast(errMsg(e));
    eng=LocalEngine();try{j=await eng.start({mode:o.mode,lang})}catch(e2){toast(errMsg(e2));return}}
  const S={lang,mode:o.mode,eng,sid:j.sid,official:j.official!==false&&!j.local,drops:j.drops,st:G.newRush(j.drops,o.mode),log:[],lastT:0,t0:null,done:false,els:{},soil:0,best:j.best,
    onEsc:()=>quitPlay(S)};
  ACTIVE=S;show("rush");document.body.classList.remove("dockon");$("dock").hidden=true;
  $("v-rush").innerHTML=`<div class="lhead"><button class="iconbtn" id="r-x" type="button" aria-label="${esc(L("exit"))}">✕</button><span class="lt"><small class="eyebrow">${esc(o.mode==="daily"?L("dailyH",lang):L("mSpeed"))}</small><b>${esc(L("rushH"))} · ${esc(L("courseN")[lang])}</b></span></div>
  <div class="rhud"><span class="hs"><b id="r-score">0</b><small>${esc(L("score"))}</small></span><span class="hs"><b id="r-combo">x0</b><small>${esc(L("combo"))}</small></span><span class="hs"><b id="r-wpm">0</b><small>WPM</small></span>
    <span class="hs" id="r-tw">${o.mode==="daily"?`<b id="r-time">1:00</b><small>${esc(L("timeLeft"))}</small>`:`<b id="r-lives">🌿🌿🌿</b><small>${esc(L("lives"))}</small>`}</span></div>
  <div class="fever" aria-hidden="true"><i id="r-fever"></i></div>
  <div class="field" id="r-field" lang="${lang}"><div class="lanes" aria-hidden="true"><span></span><span></span><span></span></div><div class="soil" id="r-soil" aria-hidden="true"></div><div class="cdown" id="r-cd" aria-live="assertive"></div></div>
  <div class="rtype"><span class="muted small">${esc(L("typing"))}</span><b id="r-buf" lang="${lang}"></b><span class="muted small" id="r-hint">${esc(o.mode==="daily"&&!S.official&&REMOTE?L("practiceRun"):L("rushTip"))}</span></div>`;
  $("r-x").onclick=()=>quitPlay(S);$("r-field").onclick=focusKin;S.feed=ch=>rushFeed(S,ch);if(matchMedia("(pointer:coarse)").matches)focusKin();
  track("rush_start",{lang,mode:o.mode});
  const cd=$("r-cd");let n=3;const tick=()=>{if(S.done)return;if(n>0){cd.textContent=n;Sound.play("tick");n--;setTimeout(tick,650)}else{cd.textContent=L("go");Sound.play("go");setTimeout(()=>{cd.textContent="";cd.hidden=true},400);S.t0=performance.now();window.BBMusic&&BBMusic.play("ty",{fast:o.mode==="speed"});requestAnimationFrame(()=>rushFrame(S))}};tick()}
function rushT(S){return S.t0==null?0:performance.now()-S.t0}
function rushFeed(S,ch){if(S.done||S.t0==null)return;const t=Math.round(rushT(S));S.log.push([t-S.lastT,ch]);S.lastT=t;const r=G.key(S.st,t,ch);
  if(r.err){Sound.play("wrong");const b=$("r-buf");b&&(b.classList.remove("shake"),void b.offsetWidth,b.classList.add("shake"));if(r.i!=null){const e=S.els[r.i];e&&(e.classList.remove("shake"),void e.offsetWidth,e.classList.add("shake"))}}
  else if(r.clear!=null){Sound.play(r.fever?"fever":"pop");const e=S.els[r.clear];if(e){e.classList.add("pop");setTimeout(()=>e.remove(),420);delete S.els[r.clear]}sprout(S,r.pts)}
  else Sound.play("key");
  rushHud(S)}
function sprout(S,pts){const so=$("r-soil");if(!so)return;S.soil++;const im=document.createElement("img");im.src=[SPR.run,SPR.cele,SPR.love,SPR.pack][S.soil%4];im.alt="";im.className="sp";im.style.left=(4+Math.random()*88)+"%";so.appendChild(im);
  if(so.children.length>14)so.firstElementChild.remove();const p=document.createElement("span");p.className="ptpop";p.textContent="+"+pts;p.style.left=im.style.left;so.appendChild(p);setTimeout(()=>p.remove(),900)}
function rushHud(S){const st=S.st,t=rushT(S);$("r-score").textContent=fmt(st.score);$("r-combo").textContent="x"+st.combo;$("r-wpm").textContent=Math.round(G.wpmOf(st.typed,Math.max(3000,Math.min(t,st.endT||t))));
  const fv=$("r-fever");if(fv){fv.style.width=Math.min(100,st.combo*10)+"%";fv.parentElement.classList.toggle("on",G.fever(st))}$("r-field").classList.toggle("fev",G.fever(st));
  if(S.mode==="daily"){const s=Math.max(0,Math.ceil((G.CFG.DAILY_MS-t)/1000));$("r-time").textContent=Math.floor(s/60)+":"+String(s%60).padStart(2,"0")}else $("r-lives").textContent="🌿".repeat(Math.max(0,st.lives))+"🥀".repeat(Math.max(0,G.CFG.LIVES-st.lives));
  const b=$("r-buf");if(b){if(st.tgt>=0){const d=st.drops[st.tgt];b.textContent=d.ch.slice(0,st.buf).join("")}else b.textContent=""}}
function rushFrame(S){if(S.done||ACTIVE!==S)return;const t=rushT(S),st=S.st,field=$("r-field");if(!field)return;const H=field.clientHeight-70,W=field.clientWidth;
  const before=st.missed;G.advance(st,t);if(st.missed>before){Sound.play("miss");for(const e of st.ev.slice(-(st.missed-before)*2))if(e.k==="miss"){const el=S.els[e.i];if(el){el.classList.add("wilt");setTimeout(()=>el.remove(),500);delete S.els[e.i]}}rushHud(S)}
  for(const d of st.drops){if(d.st!==0||d.t0>t)continue;let el=S.els[d.i];
    if(!el){el=document.createElement("div");el.className="drop";el.innerHTML=`<span class="w">${clusters(d.w).map(c=>`<span data-a="${c.a}" data-b="${c.b}">${esc(c.s)}</span>`).join("")}</span><span class="seed" aria-hidden="true"></span>`;el.style.left=((d.lane+.5)/G.CFG.LANES*100)+"%";field.appendChild(el);S.els[d.i]=el}
    const p=Math.min(1,(t-d.t0)/d.dur);el.style.transform=`translate(-50%,${Math.round(p*H)}px)`;el.classList.toggle("tgt",st.tgt===d.i);el.classList.toggle("low",p>.72);
    if(st.tgt===d.i)el.querySelectorAll("[data-a]").forEach(s=>s.classList.toggle("ok",st.buf>=+s.dataset.b));else if(el._ok){el.querySelectorAll(".ok").forEach(s=>s.classList.remove("ok"))}el._ok=st.tgt===d.i}
  if(S.mode==="daily"&&Math.floor(t/250)!==S._tk){S._tk=Math.floor(t/250);rushHud(S)}
  if(st.over){rushEnd(S);return}requestAnimationFrame(()=>rushFrame(S))}
async function rushEnd(S){if(S.done)return;S.done=true;window.BBMusic&&BBMusic.stop(.8);const t=Math.round(rushT(S));
  let fin;try{const r=await S.eng.finish(S.sid,S.log);fin=r.final}catch(e){fin=G.finish(S.st,t);fin.offline=true;toast(errMsg(e))}
  const lang=S.lang,day=dayKeyTH(),before={best:P.best[lang].speed||0,wpm:P.best[lang].wpm||0};
  P.runs++;P.keys+=fin.keys||0;P.pts+=fin.score;if(!fin.flag)P.best[lang].wpm=Math.max(P.best[lang].wpm||0,Math.min(200,Math.round(fin.wpm||0)));
  if(S.mode==="speed")P.best[lang].speed=Math.max(P.best[lang].speed||0,fin.score);
  if(S.mode==="daily"){const k=day+":"+lang;if(!P.daily[k]||fin.score>P.daily[k].s)P.daily[k]={s:fin.score,w:Math.round(fin.wpm||0)}}
  const up=bumpStreak();saveP();track("rush_done",{lang,mode:S.mode,score:fin.score,wpm:fin.wpm});
  ACTIVE=null;showRushResult(S,fin,before,up);try{window.dispatchEvent(new CustomEvent("beepbloom:progress",{detail:{game:"ty",finished:true,daily:S.mode==="daily"&&fin.official!==false,delay:3200}}))}catch(e){}}
function showRushResult(S,fin,before,up){show("result");const lang=S.lang,isD=S.mode==="daily",pb=S.mode==="speed"&&fin.score>before.best&&before.best>0;
  const pct=Math.min(1,(fin.wpm||0)/(lang==="th"?40:55)),tk=BBResult.tone(pct);const masc={perfect:"great",amazing:"cheer",great:"score",nice:"thumbs",again:"think",close:"oh"}[tk]||"great";
  const chips=[];if(pb)chips.push({t:L("newRecord"),cls:"gold"});if(isD&&fin.official===false)chips.push({t:L("practiceOnly"),cls:"cy"});if(up&&P.streak.count>1)chips.push({t:"🔥 "+L("streakDays",P.streak.count),cls:"gold"});if(fin.flag)chips.push({t:L("flagged"),cls:"cy"});
  const ranking=isD?{title:L("rsToday",lang),main:fin.rank?"#"+fin.rank:"",sub:fin.better!=null?L("topPct",fin.better):fin.total?L("rankOf",fin.rank,fin.total):"",note:fin.official===false?L("practiceNote"):!REMOTE?L("boardOff"):"",
    daily:{streakLabel:L("dayStreak"),streak:"🔥 "+streakNow(),tomorrow:L("rsTomorrow"),resetAt:nextMidnightTH()},link:REMOTE?{label:L("seeBoard"),onClick:()=>go("board")}:null}:null;
  const nl=nextLesson(lang),wk=weakKeys(lang,3);
  const goal=wk.length?{icon:"🌱",title:L("goalWeak"),text:L("goalWeakT",wk.map(c=>G.isComb(c)?"◌"+c:c).join(" ")),pct:60}:{icon:"🗺️",title:L("goalPath"),text:L("lessonOf",+nl.split("-")[1],lessonName(+nl.split("-")[1]))+" · "+L("plotN",+nl.split("-")[0]),pct:30};
  const cfg={theme:"ty",tone:tk,eyebrow:(isD?L("dailyH",lang):L("mSpeed")+" · "+L("courseN")[lang]),title:BBResult.titleOf(tk),who:myName()||"",fmt,mascot:MASC[masc]||MASC.great,
    score:{value:fin.score,label:L("score")},scoreSub:L("rsSub",fin.cleared,fin.missed),compare:S.mode==="speed"&&before.best?{kind:fin.score>before.best?"pb":"below",current:fin.score,best:Math.max(before.best,fin.score),prev:before.best}:null,chips,
    stats:[{v:String(Math.round(fin.wpm||0)),l:"WPM"},{v:Math.round(fin.acc||0)+"%",l:L("acc")},{v:"x"+fin.maxCombo,l:L("maxCombo")},{v:String(fin.cleared),l:L("words")}],
    primary:{label:L("again"),icon:"↻",onClick:()=>startRush({mode:S.mode})},secondary:[{label:L("nextLesson"),icon:"🌱",onClick:()=>startLesson(lang,nl)},{label:L("share"),icon:"📤",kind:"share"}],
    share:{getCard:story=>drawCard(story,fin,S),fileName:story=>"beepbloom-typing_"+dayKeyTH()+(story?"_story":"")+".png",text:shareText(fin,S),short:shareText(fin,S),caption:shareText(fin,S),url:shareUrl(),alt:L("cardAlt")},
    progress:[{label:L("bestWpm")+" · "+L("courseN")[lang],from:before.wpm,to:P.best[lang].wpm,max:Math.max(lang==="th"?40:60,P.best[lang].wpm),fmt:v=>fmt(v)}],ranking,nextGoal:goal,
    more:[{label:L("mPath"),icon:"🗺️",onClick:()=>go("path")},{label:L("dkHome"),icon:"🏠",onClick:()=>go("home")},{label:L("otherGames"),icon:"🎮",onClick:()=>{location.href=LINKS.home}}],
    celebrate:pb||tk==="perfect"||tk==="amazing",sound:()=>Sound.play("win")};
  $("v-result").innerHTML=`<div id="r-bbr"></div>`;BBResult.render($("r-bbr"),cfg)}
const SITE="__SITE__",REALWEB=/^https?:$/.test(location.protocol)&&!/claude|anthropic|localhost|127\.0\.0\.1/.test(location.hostname);
const shareUrl=()=>(REALWEB?location.origin:SITE)+"/games/typing-sprout"+(UI==="en"?"?lang=en":"");
const shareText=(fin,S)=>L("shareT",L("courseN")[S.lang],fmt(fin.score),Math.round(fin.wpm||0),Math.round(fin.acc||0))+"\n"+shareUrl();
function drawCard(story,fin,S){return new Promise(res=>{const W=1080,H=story?1920:1350,c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d");
  const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,"#151a3a");g.addColorStop(1,"#2a1440");x.fillStyle=g;x.fillRect(0,0,W,H);
  const F=(w,s)=>`${w} ${s}px Fredoka, Mitr, sans-serif`;x.textAlign="center";x.fillStyle="#86e3ff";x.font=F(700,44);x.fillText("TYPING SPROUT",W/2,story?260:170);
  x.fillStyle="#f6f3ff";x.font=F(600,54);x.fillText(L("courseN")[S.lang]+" · "+(S.mode==="daily"?"Daily":L("mSpeed")),W/2,story?350:250);
  x.fillStyle="#ffd23f";x.font=F(700,190);x.fillText(fmt(fin.score),W/2,story?820:600);x.fillStyle="#b9b3d9";x.font=F(600,48);x.fillText(L("score"),W/2,story?900:675);
  const st=[[Math.round(fin.wpm||0),"WPM"],[Math.round(fin.acc||0)+"%",L("acc")],["x"+fin.maxCombo,L("maxCombo")]];st.forEach(([v,l],i)=>{const cx=W/2+(i-1)*300,cy=story?1120:880;x.fillStyle="rgba(255,255,255,.08)";x.beginPath();x.roundRect?x.roundRect(cx-130,cy-90,260,170,28):x.rect(cx-130,cy-90,260,170);x.fill();x.fillStyle="#f6f3ff";x.font=F(700,64);x.fillText(String(v),cx,cy+10);x.fillStyle="#b9b3d9";x.font=F(600,34);x.fillText(l,cx,cy+60)});
  x.fillStyle="#f6f3ff";x.font=F(600,40);x.fillText((myName()||"")+"",W/2,story?1400:1060);x.fillStyle="#86e3ff";x.font=F(600,36);x.fillText(shareUrl().replace(/^https?:\/\//,"").replace(/\?.*$/,""),W/2,H-(story?220:110));
  const im=new Image();im.onload=()=>{x.drawImage(im,W/2-110,story?1480:1100,220,180);c.toBlob(b=>res(b),"image/png")};im.onerror=()=>c.toBlob(b=>res(b),"image/png");im.src=SPR.cele})}
// ---------- หน้า "เล่น": งอกไว · ต่อสุภาษิต · แข่งพิมพ์ ----------
function renderRushHub(){show("rush");const lang=CL(),day=dayKeyTH(),played=P.daily[day+":"+lang],pd=(P.pdaily||{})[day+":"+lang];
  $("v-rush").innerHTML=`<div class="phead"><h2>${esc(L("playH"))}</h2><p class="muted small">${esc(L("playS"))}</p></div>${langTabs("r-tabs",lang)}
  <h3 class="gh">⚡ ${esc(L("rushH"))}</h3><div class="modes">
    <button class="card mode big" id="r-daily" type="button"><span class="mi" aria-hidden="true">📅</span><b>${esc(L("dailyH",lang))}</b><small>${esc(played?L("dailyDone",fmt(played.s),played.w):L("dailyS"))}</small></button>
    <button class="card mode big" id="r-speed" type="button"><span class="mi" aria-hidden="true">⚡</span><b>${esc(L("mSpeed"))}</b><small>${esc(L("mSpeedS",fmt(P.best[lang].speed||0)))}</small></button></div>
  <h3 class="gh">📜 ${esc(L("pvName",lang))}</h3><div class="modes">
    <button class="card mode big" id="r-pdaily" type="button"><span class="mi" aria-hidden="true">📅</span><b>${esc(L("pvDaily",lang))}</b><small>${esc(pd?L("pvDone",fmt(pd.s),pd.ok):L("pvS",lang))}</small></button>
    <button class="card mode big" id="r-pprac" type="button"><span class="mi" aria-hidden="true">🌱</span><b>${esc(L("pvPractice"))}</b><small>${esc(L("pvPracS",fmt(P.best[lang].proverb||0)))}</small></button></div>
  <h3 class="gh">🏁 ${esc(L("raceH"))}</h3><div class="modes">
    <button class="card mode big" id="r-room" type="button"><span class="mi" aria-hidden="true">⚔️</span><b>${esc(L("raceRoom"))}</b><small>${esc(L("raceRoomS"))}</small></button>
    <button class="card mode big" id="r-bots" type="button"><span class="mi" aria-hidden="true">🤖</span><b>${esc(L("raceBots"))}</b><small>${esc(L("raceBotsS",fmt(P.best[lang].race||0)))}</small></button></div>
  <form class="card joinf" id="r-join" autocomplete="off"><label for="r-code"><b>${esc(L("joinH"))}</b></label><div class="jr"><input id="r-code" maxlength="7" autocapitalize="characters" spellcheck="false" placeholder="BEE-582"><button class="btn" type="submit">${esc(L("joinBtn"))}</button></div></form>
  <section class="card howto"><h3>${esc(L("howH"))}</h3><ol>${L("how").map(x=>`<li>${esc(x)}</li>`).join("")}</ol></section>`;
  bindTabs("r-tabs",()=>renderRushHub());$("r-daily").onclick=()=>startRush({mode:"daily"});$("r-speed").onclick=()=>startRush({mode:"speed"});
  $("r-pdaily").onclick=()=>startProverb({mode:"daily"});$("r-pprac").onclick=()=>startProverb({mode:"practice"});
  $("r-room").onclick=createRoom;$("r-bots").onclick=()=>startRace({bots:true});
  $("r-join").onsubmit=e=>{e.preventDefault();const c=normCode($("r-code").value);if(c.length!==6){toast(L("codeBad"));return}go("room",c)}}
const RALPH="ABCDEFGHJKLMNPQRSTUVWXYZ23456789",normCode=s=>[...String(s||"").toUpperCase()].filter(c=>RALPH.includes(c)).join("").slice(0,6);
// ---------- ต่อสุภาษิต / Idiom Fill ----------
function LocalProverb(){let st=null;return {
  async pstart(o){const day=dayKeyTH(),items=G.proverbSet(o.lang,o.mode==="daily"?(G.dailySeed(day,o.lang)^0x5bd1e995)>>>0:(Math.random()*4294967296)>>>0,G.PCFG.N);st={lang:o.lang,items,k:0,t:Date.now(),h:0,res:[]};
    return {sid:"local",mode:o.mode,lang:o.lang,official:false,n:items.length,prompts:items.map(i=>G.proverb(o.lang,i).a),limit:G.PCFG.LIMIT,local:true}},
  async phint(){if(st.h)throw {code:"no_more"};st.h=1;return {hint:G.firstGrapheme(G.proverb(st.lang,st.items[st.k]).b)}},
  async panswer(sid,o){const it=G.proverb(st.lang,st.items[st.k]),secs=(Date.now()-st.t)/1000,ok=!o.skip&&G.checkProverb(st.lang,it.i,o.text),pts=G.proverbPts(ok,secs,st.h);st.res.push({ok,pts,s:secs,h:st.h});st.k++;st.h=0;st.t=Date.now();
    const r={ok,pts,answer:it.b,full:it.a+it.b,meaning:it.m,k:st.k,score:st.res.reduce((a,x)=>a+x.pts,0)};if(st.k>=st.items.length)r.final={score:r.score,ok:st.res.filter(x=>x.ok).length,n:st.res.length};return r}}}
const PAPI={pstart:o=>apiCall("/api/ty/pstart",{pid:pid(),name:myName(),ver:TYVER,...o}),phint:sid=>apiCall("/api/ty/phint",{sid}),panswer:(sid,o)=>apiCall("/api/ty/panswer",{sid,...o})};
async function startProverb(o){const lang=CL();if(o.mode==="daily"&&REMOTE){const n=await askName();if(!n)return}
  let eng=REMOTE?PAPI:LocalProverb(),j;try{j=await eng.pstart({mode:o.mode,lang})}catch(e){
    if(!(REMOTE&&e&&e.code==="net"&&o.mode!=="daily"))return toast(errMsg(e));
    eng=LocalProverb();try{j=await eng.pstart({mode:o.mode,lang})}catch(e2){toast(errMsg(e2));return}}
  const S={kind:"p",lang,mode:o.mode,eng,sid:j.sid,prompts:j.prompts,n:j.n,k:0,score:0,ok:0,limit:j.limit||G.PCFG.LIMIT,official:!!j.official,busy:false,timer:0,res:[]};
  ACTIVE=null;show("proverb");pvItem(S);track("proverb_start",{lang,mode:o.mode})}
function pvItem(S){clearInterval(S.timer);const lang=S.lang,a=S.prompts[S.k];S.t0=Date.now();S.hinted=false;
  $("v-proverb").innerHTML=`<div class="lhead"><button class="iconbtn" id="pv-back" type="button" aria-label="${esc(L("back"))}">←</button><span class="lt"><small class="eyebrow">${esc(S.mode==="daily"?L("pvDaily",lang):L("pvPractice"))}${S.mode==="daily"&&!S.official&&REMOTE?" · "+esc(L("practiceOnly")):""}</small><b>${esc(L("pvQ",S.k+1,S.n))}</b></span>
    <span class="lstats"><span><b id="pv-score">${fmt(S.score)}</b><small>${esc(L("score"))}</small></span><span><b id="pv-t">${S.limit}</b><small>${esc(L("secs"))}</small></span></span></div>
  <div class="pvbar" aria-hidden="true"><i id="pv-bar"></i></div>
  <section class="card pvcard" aria-live="polite"><p class="pvq" lang="${lang}"><span>${esc(a)}</span><span class="blank">${lang==="th"?"…………":"_____"}</span></p>
    <label class="sr-only" for="pv-in">${esc(L("pvPrompt"))}</label><input id="pv-in" class="pvin" lang="${lang}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="${esc(L("pvPrompt"))}" enterkeyhint="send">
    <p class="pvhint muted small" id="pv-hint"></p>
    <div class="cta2"><button class="btn xl" id="pv-send" type="button">${esc(L("pvSend"))}</button><button class="btn ghost" id="pv-help" type="button">💡 ${esc(L("pvHint"))}</button><button class="btn ghost" id="pv-skip" type="button">${esc(L("pvSkip"))}</button></div></section>
  <div id="pv-fb"></div>`;
  const inp=$("pv-in");setTimeout(()=>inp.focus({preventScroll:true}),40);
  inp.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();pvSend(S,false);return}
    if(P.set.kb!==false&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.isComposing){const ch=e.code==="Space"?" ":G.charOf(lang,e.code,e.shiftKey);if(ch!=null&&e.code!=="Space"||ch===" "){e.preventDefault();inp.setRangeText(ch,inp.selectionStart,inp.selectionEnd,"end");Sound.play("key")}}});
  ["paste","drop"].forEach(ev=>inp.addEventListener(ev,e=>e.preventDefault()));
  $("pv-send").onclick=()=>pvSend(S,false);$("pv-skip").onclick=()=>pvSend(S,true);$("pv-back").onclick=()=>{clearInterval(S.timer);go("rush")};
  $("pv-help").onclick=async()=>{if(S.hinted)return;try{const h=await S.eng.phint(S.sid);S.hinted=true;$("pv-hint").textContent=L("pvHintT",h.hint);$("pv-help").disabled=true;if(!inp.value)inp.value=h.hint;inp.focus()}catch(e){toast(errMsg(e))}};
  S.timer=setInterval(()=>{const left=Math.max(0,S.limit-(Date.now()-S.t0)/1000);const tb=$("pv-t");if(!tb){clearInterval(S.timer);return}tb.textContent=Math.ceil(left);$("pv-bar").style.width=(100*left/S.limit)+"%";if(left<=0){clearInterval(S.timer);pvSend(S,false)}},200)}
async function pvSend(S,skip){if(S.busy)return;S.busy=true;clearInterval(S.timer);const text=($("pv-in")||{}).value||"";let r;
  try{r=await S.eng.panswer(S.sid,{k:S.k,text,skip})}catch(e){S.busy=false;toast(errMsg(e));return}
  S.busy=false;S.k=r.k;S.score=r.score;if(r.ok)S.ok++;S.res.push({ok:r.ok,full:r.full,m:r.meaning});Sound.play(r.ok?"pop":"wrong");
  ["pv-in","pv-send","pv-skip","pv-help"].forEach(id=>{const e=$(id);if(e)e.disabled=true});$("pv-score").textContent=fmt(r.score);
  $("pv-fb").innerHTML=`<section class="card pvfb ${r.ok?"ok":"no"}"><b>${esc(r.ok?L("pvRight",r.pts):r.late?L("pvLate"):L("pvWrong"))}</b><p class="pvfull" lang="${S.lang}">${esc(r.full)}</p><p class="muted small">${esc(L("pvMeaning"))}: ${esc(r.meaning)}</p>
    <button class="btn" id="pv-next" type="button">${esc(r.final?L("pvSeeResult"):L("pvNext"))} ›</button></section>`;
  const nx=()=>{clearTimeout(S.auto);if(r.final)pvEnd(S,r.final);else pvItem(S)};$("pv-next").onclick=nx;$("pv-next").focus({preventScroll:true});S.auto=setTimeout(()=>{if($("pv-next"))nx()},r.ok?2200:4200)}
function pvEnd(S,fin){const lang=S.lang,day=dayKeyTH();P.runs++;P.pts+=fin.score;P.best[lang].proverb=Math.max(P.best[lang].proverb||0,fin.score);
  if(S.mode==="daily"){P.pdaily=P.pdaily||{};const k=day+":"+lang;if(!P.pdaily[k]||fin.score>P.pdaily[k].s)P.pdaily[k]={s:fin.score,ok:fin.ok}}
  const up=bumpStreak();saveP();track("proverb_done",{lang,mode:S.mode,score:fin.score});
  const pct=fin.ok/Math.max(1,fin.n),tk=BBResult.tone(pct),masc={perfect:"great",amazing:"cheer",great:"score",nice:"thumbs",again:"think",close:"oh"}[tk]||"great";
  const chips=[];if(S.mode==="daily"&&fin.official===false)chips.push({t:L("practiceOnly"),cls:"cy"});if(up&&P.streak.count>1)chips.push({t:"🔥 "+L("streakDays",P.streak.count),cls:"gold"});
  const ranking=S.mode==="daily"?{title:L("pvToday",lang),main:fin.rank?"#"+fin.rank:"",sub:fin.total?L("rankOf",fin.rank,fin.total):"",note:fin.official===false?L("practiceNote"):!REMOTE?L("boardOff"):"",
    daily:{streakLabel:L("dayStreak"),streak:"🔥 "+streakNow(),tomorrow:L("rsTomorrow"),resetAt:nextMidnightTH()}}:null;
  show("result");$("v-result").innerHTML=`<div id="r-bbr"></div>`;
  BBResult.render($("r-bbr"),{theme:"ty",tone:tk,eyebrow:S.mode==="daily"?L("pvDaily",lang):L("pvPractice"),title:BBResult.titleOf(tk),who:myName()||"",fmt,mascot:MASC[masc]||MASC.great,
    score:{value:fin.score,label:L("score")},scoreSub:L("pvSub",fin.ok,fin.n),chips,stats:[{v:fin.ok+"/"+fin.n,l:L("pvOk")},{v:String(fin.hints||0),l:L("pvHint")}],
    primary:{label:L("again"),icon:"↻",onClick:()=>startProverb({mode:"practice"})},secondary:[{label:L("playH"),icon:"🎮",onClick:()=>go("rush")},{label:L("share"),icon:"📤",kind:"share"}],
    share:{text:L("pvShare",L("pvName",lang),fin.ok,fin.n,fmt(fin.score))+"\n"+shareUrl(),short:L("pvShare",L("pvName",lang),fin.ok,fin.n,fmt(fin.score)),caption:L("pvShare",L("pvName",lang),fin.ok,fin.n,fmt(fin.score)),url:shareUrl(),getCard:story=>drawCard(story,{score:fin.score,wpm:0,acc:Math.round(100*pct),maxCombo:fin.ok},{lang,mode:"proverb"}),fileName:s=>"beepbloom-proverb_"+day+(s?"_story":"")+".png",alt:L("cardAlt")},
    ranking,review:{ok:fin.ok,wrong:fin.n-fin.ok,items:()=>S.res.map((x,i)=>({ok:x.ok,q:`${i+1}. ${x.full}`,yours:"",answer:x.full,note:x.m}))},
    more:[{label:L("dkHome"),icon:"🏠",onClick:()=>go("home")},{label:L("otherGames"),icon:"🎮",onClick:()=>{location.href=LINKS.home}}],celebrate:pct>=.9,sound:()=>Sound.play("win")});
  try{window.dispatchEvent(new CustomEvent("beepbloom:progress",{detail:{game:"ty",finished:true,daily:S.mode==="daily"&&fin.official!==false,delay:3200}}))}catch(e){}}
// ---------- แข่งพิมพ์ (ห้องกับเพื่อน / บอท) ----------
const RAPI={rooms:o=>apiCall("/api/ty/rooms",{pid:pid(),host:myName(),...o}),room:c=>apiCall(`/api/ty/room?code=${c}&pid=${pid()}`,null,"GET"),rstart:c=>apiCall("/api/ty/rstart",{pid:pid(),name:myName(),code:c}),rfinish:(sid,log)=>apiCall("/api/ty/rfinish",{sid,log})};
async function createRoom(){if(!REMOTE){toast(L("roomOff"));return}const n=await askName();if(!n)return;try{const r=await RAPI.rooms({lang:CL()});track("room_create",{lang:CL()});showRoomCreated(r.code,CL())}catch(e){toast(errMsg(e))}}
__QR__
async function copyLink(t){try{await navigator.clipboard.writeText(t);toast(L("copied"))}catch(e){toast(t,5000)}}
function showRoomCreated(code,lang){const link=roomUrl(code,lang),cc=code.slice(0,3)+"-"+code.slice(3);let qr="";try{qr=qrSVG(link)}catch(e){}
  const ov=overlay(`<h2>⚔️ ${esc(L("roomMade"))}</h2><p class="small muted">${esc(L("raceH"))} · ${esc(L("courseN")[lang])}</p><div class="code" aria-label="${esc(L("roomCode"))}">${cc}</div>
    ${qr?`<div class="qr">${qr}</div>`:""}<div class="btnrow2"><button class="btn" id="rc-share" type="button">${esc(L("shareLink"))}</button><button class="btn ghost" id="rc-copy" type="button">${esc(L("copyLink"))}</button></div>
    <button class="btn block" id="rc-play" type="button">🏁 ${esc(L("playRoom"))}</button><button class="btn ghost block" id="rc-close" type="button">${esc(L("close"))}</button>`,null,{label:L("roomMade")});
  const text=L("roomInvite",cc);$("rc-copy").onclick=()=>copyLink(link);
  $("rc-share").onclick=async()=>{if(navigator.share){try{await navigator.share({text,url:link});return}catch(e){if(e&&e.name==="AbortError")return}}copyLink(text+" "+link)};
  $("rc-play").onclick=()=>{ov.close();go("room",code)};$("rc-close").onclick=()=>ov.close()}
// ออกกลางเกม (✕ / Esc): ถามยืนยันก่อน · ระหว่างถามเกมยังเดินต่อ
async function quitPlay(S){if(S.done)return;const ok=window.BBResult&&BBResult.confirm?await BBResult.confirm({text:L("exitAsk")}):confirm(L("exitAsk"));if(!ok||S.done||ACTIVE!==S)return;
  S.done=true;ACTIVE=null;window.BBMusic&&BBMusic.stop(.3);go("rush")}
let ROOMPOLL=0;
async function renderRoom(code){show("room");clearInterval(ROOMPOLL);if(!REMOTE){$("v-room").innerHTML=`<div class="card"><p>${esc(L("roomOff"))}</p></div>`;return}
  $("v-room").innerHTML=`<div class="card"><p class="muted">${esc(L("loading"))}</p></div>`;
  const draw=async()=>{let j;try{j=await RAPI.room(code)}catch(e){$("v-room").innerHTML=`<div class="card"><p>${esc(e.code==="not_found"?L("roomGone"):errMsg(e))}</p><button class="btn ghost" id="rm-back" type="button">← ${esc(L("playH"))}</button></div>`;$("rm-back").onclick=()=>go("rush");clearInterval(ROOMPOLL);return}
    if(VIEW!=="room")return;const url=roomUrl(code,j.lang),list=j.list||[];
    $("v-room").innerHTML=`<section class="card roomc"><small class="eyebrow">${esc(L("raceH"))} · ${esc(L("courseN")[j.lang])}</small><h2>${esc(L("roomH",code.slice(0,3)+"-"+code.slice(3)))}</h2><p class="muted small">${esc(L("roomS",j.host,list.length))}</p>
      <div class="cta2">${j.played?`<button class="btn ghost" id="rm-prac" type="button">↻ ${esc(L("roomPrac"))}</button>`:`<button class="btn xl" id="rm-go" type="button">🏁 ${esc(L("roomStart"))}</button>`}<button class="btn ghost" id="rm-share" type="button">🔗 ${esc(L("roomShare"))}</button></div>
      <p class="muted small" id="rm-msg" role="status"></p></section>
    <section class="card lb"><h3>${esc(L("roomBoard"))}</h3>${list.length?`<ol class="rows">${list.map((p,i)=>`<li class="${p.me?"me":""}"><span class="rk">${i<3&&p.done?["🥇","🥈","🥉"][i]:i+1}</span><span class="nm">${esc(p.name)}${p.flag?" 🚩":""}</span><span class="wp">${p.done?(p.ms/1000).toFixed(1)+"s":esc(L("dnf"))}</span><span class="sc">${Math.round(p.wpm)} WPM</span></li>`).join("")}</ol>`:`<p class="muted">${esc(L("roomEmpty"))}</p>`}</section>`;
    const g=$("rm-go");if(g)g.onclick=()=>startRace({code,room:j});const pr=$("rm-prac");if(pr)pr.onclick=()=>startRace({code,room:j,practice:true});
    $("rm-share").onclick=async()=>{const text=L("roomInvite",code.slice(0,3)+"-"+code.slice(3));if(navigator.share){try{await navigator.share({text,url});return}catch(e){if(e&&e.name==="AbortError")return}}try{await navigator.clipboard.writeText(text+" "+url);$("rm-msg").textContent=L("copied")}catch(e){$("rm-msg").textContent=url}}};
  await draw();ROOMPOLL=setInterval(()=>{if(VIEW!=="room"||document.hidden)return;draw()},8000)}
const roomUrl=(code,lang)=>(REALWEB?location.origin:SITE)+"/games/typing-sprout?room="+code+(UI==="en"?"&lang=en":"");
function botTimes(text,wpm,seed){const r=G.rng(seed),n=G.chars(text).length,base=60000/(wpm*5),out=[];let t=0;for(let i=0;i<n;i++){t+=base*(.6+r()*.8)+(r()<.04?400+r()*500:0);out.push(Math.round(t))}return out}
const decodeTm=s=>{try{const d=JSON.parse(s||"[]");let t=0;return d.map(x=>(t+=x))}catch(e){return []}};
async function startRace(o){const lang=o.room?o.room.lang:CL();let text,sid=null,ghosts=[];
  if(o.bots){text=G.passage(lang,(Math.random()*4294967296)>>>0);const W=lang==="th"?[16,26,36]:[22,36,52];ghosts=W.map((w,i)=>({name:L("bots")[i],times:botTimes(text,w,(Math.random()*1e9)>>>0),bot:true}))}
  else{if(!o.practice){const n=await askName();if(!n)return;try{const j=await RAPI.rstart(o.code);sid=j.sid;text=j.text}catch(e){if(e.code==="played"){toast(L("roomPlayed"));return}toast(errMsg(e));return}}else text=o.room.text;
    ghosts=(o.room.list||[]).filter(p=>p.tm&&!p.me).slice(0,5).map(p=>({name:p.name,times:decodeTm(p.tm)}));const mine=(o.room.list||[]).find(p=>p.me&&p.tm);if(o.practice&&mine)ghosts.unshift({name:L("raceMyGhost"),times:decodeTm(mine.tm)})}
  const cp=G.chars(text),cl=clusters(text);
  const S={mode:"race",lang,text,cp,cl,pos:0,ok:0,err:0,log:[],lastT:0,t0:null,done:false,ghosts,sid,code:o.code||null,bots:!!o.bots,practice:!!o.practice,room:o.room||null,times:[],onEsc:()=>quitPlay(S)};
  ACTIVE=S;show("race");$("dock").hidden=true;document.body.classList.remove("dockon");
  const lane=(n,cls,i)=>`<div class="rlane ${cls}"><span class="rn">${esc(n)}</span><span class="rt"><img src="${[SPR.run,SPR.pack,SPR.love,SPR.cele][i%4]}" alt="" id="rg-${i}" class="rsp"></span><span class="rf" aria-hidden="true">🏁</span></div>`;
  $("v-race").innerHTML=`<div class="lhead"><button class="iconbtn" id="x-x" type="button" aria-label="${esc(L("exit"))}">✕</button><span class="lt"><small class="eyebrow">${esc(S.bots?L("raceBots"):L("roomH",S.code.slice(0,3)+"-"+S.code.slice(3)))}${S.practice?" · "+esc(L("practiceOnly")):""}</small><b>${esc(L("raceH"))} · ${esc(L("courseN")[lang])}</b></span>
    <span class="lstats"><span><b id="x-wpm">0</b><small>WPM</small></span><span><b id="x-acc">100%</b><small>${esc(L("acc"))}</small></span></span></div>
  <div class="track card">${lane(L("raceYou"),"me",0)}${ghosts.map((g,i)=>lane(g.name,"gh",i+1)).join("")}</div>
  <div class="card ltext" id="x-text" lang="${lang}">${wordsHTML(cl)}</div><p class="lhint" id="x-hint" aria-live="polite"></p><div class="cdown rcd" id="x-cd"></div>`;
  $("x-x").onclick=()=>quitPlay(S);$("x-text").onclick=focusKin;S.feed=ch=>raceFeed(S,ch);if(matchMedia("(pointer:coarse)").matches)focusKin();
  const paint=()=>{const root=$("x-text");if(!root)return;const ci=S.cl.findIndex(c=>S.pos<c.b);root.querySelectorAll(".c").forEach((el,i)=>{const c=S.cl[i];el.classList.toggle("ok",S.pos>=c.b);el.classList.toggle("cur",i===ci)});
    const exp=S.cp[S.pos];$("x-hint").innerHTML=exp==null?"":`${esc(L("nextKey"))} <b class="kc${G.isComb(exp)?" cm":""}">${exp===" "?esc(L("space")):esc(G.isComb(exp)?"◌"+exp:exp)}</b>`};S.paint=paint;paint();
  const cd=$("x-cd");let n=3;const tick=()=>{if(S.done)return;if(n>0){cd.textContent=n;Sound.play("tick");n--;setTimeout(tick,650)}else{cd.textContent=L("go");Sound.play("go");setTimeout(()=>{cd.hidden=true},400);S.t0=performance.now();window.BBMusic&&BBMusic.play("ty",{fast:true});requestAnimationFrame(()=>raceFrame(S))}};tick();
  track("race_start",{lang,bots:S.bots})}
function raceFeed(S,ch){if(S.done||S.t0==null)return;const t=Math.round(performance.now()-S.t0);S.log.push([t-S.lastT,ch]);S.lastT=t;
  if(ch===S.cp[S.pos]){S.pos++;S.ok++;S.times.push(t);stat(S.lang,ch,true);Sound.play("key");if(S.pos>=S.cp.length){raceEnd(S);return}}
  else{S.err++;stat(S.lang,S.cp[S.pos],false);Sound.play("wrong");const el=$("x-text");el&&(el.classList.remove("shake"),void el.offsetWidth,el.classList.add("shake"))}
  S.paint();const tot=S.ok+S.err;$("x-acc").textContent=(tot?Math.round(100*S.ok/tot):100)+"%";$("x-wpm").textContent=t>1500?Math.min(250,Math.round(G.wpmOf(S.pos,t))):0}
function raceFrame(S){if(S.done||ACTIVE!==S)return;const t=performance.now()-S.t0,n=S.cp.length,setX=(i,p)=>{const el=$("rg-"+i);if(el)el.style.left=`calc(${(100*Math.min(1,p)).toFixed(2)}% - ${Math.round(28*Math.min(1,p))}px)`};
  setX(0,S.pos/n);S.ghosts.forEach((g,i)=>setX(i+1,G.ghostAt(g.times,t)/n));if(t>15*60000){raceEnd(S);return}requestAnimationFrame(()=>raceFrame(S))}
async function raceEnd(S){if(S.done)return;S.done=true;window.BBMusic&&BBMusic.stop(.6);const myT=S.times[S.times.length-1]||0,n=S.cp.length;
  let fin={done:S.pos>=n,ms:myT,wpm:Math.round(G.wpmOf(n,Math.max(1000,myT))*10)/10,acc:Math.round(1000*S.ok/Math.max(1,S.ok+S.err))/10};
  if(S.sid){try{const r=await RAPI.rfinish(S.sid,S.log);fin=r.final}catch(e){toast(errMsg(e))}}
  const lang=S.lang;P.runs++;P.keys+=S.ok+S.err;if(!fin.flag)P.best[lang].race=Math.max(P.best[lang].race||0,Math.min(200,Math.round(fin.wpm||0)));if(!fin.flag)P.best[lang].wpm=Math.max(P.best[lang].wpm||0,Math.min(200,Math.round(fin.wpm||0)));bumpStreak();saveP();
  const board=[{name:L("raceYou"),ms:fin.ms,me:true}].concat(S.ghosts.map(g=>({name:g.name,ms:g.times.length>=n?g.times[n-1]:Infinity}))).sort((a,b)=>a.ms-b.ms);
  const rank=S.sid&&fin.rank?fin.rank:board.findIndex(x=>x.me)+1;ACTIVE=null;Sound.play(rank===1?"win":"star");track("race_done",{lang,wpm:fin.wpm,rank});
  $("v-race").innerHTML=`<section class="card lres"><img src="${rank===1?SPR.cele:SPR.love}" alt="" width="150" height="124" class="lrm"><h2>${esc(rank===1?L("raceWin"):L("raceRank",rank))}</h2>
    <div class="sstat"><span><b>${Math.round(fin.wpm||0)}</b><small>WPM</small></span><span><b>${Math.round(fin.acc||0)}%</b><small>${esc(L("acc"))}</small></span><span><b>${((fin.ms||0)/1000).toFixed(1)}s</b><small>${esc(L("time"))}</small></span></div>
    ${fin.flag?`<p class="chip cy">${esc(L("flagged"))}</p>`:""}
    <ol class="rows rres">${board.map((p,i)=>`<li class="${p.me?"me":""}"><span class="rk">${i+1}</span><span class="nm">${esc(p.name)}</span><span class="sc">${isFinite(p.ms)?(p.ms/1000).toFixed(1)+"s":esc(L("dnf"))}</span></li>`).join("")}</ol>
    ${S.code&&fin.total?`<p class="muted small">${esc(L("roomRankOf",fin.rank,fin.total))}</p>`:""}
    <div class="cta2">${S.code?`<button class="btn xl" id="xr-room" type="button">${esc(L("raceBackRoom"))}</button>`:`<button class="btn xl" id="xr-again" type="button">↻ ${esc(L("again"))}</button>`}<button class="btn ghost" id="xr-new" type="button">⚔️ ${esc(L("raceRoom"))}</button></div><button class="btn ghost block" id="xr-home" type="button">🏠 ${esc(L("dkHome"))}</button></section>`;
  const a=$("xr-again");if(a)a.onclick=()=>startRace({bots:true});const rb=$("xr-room");if(rb)rb.onclick=()=>go("room",S.code);$("xr-new").onclick=createRoom;$("xr-home").onclick=()=>go("home");
  try{window.dispatchEvent(new CustomEvent("beepbloom:progress",{detail:{game:"ty",finished:true,delay:3200}}))}catch(e){}}
// ---------- อันดับ ----------
let BTYPE="today";
async function renderBoard(){show("board");const lang=CL();
  $("v-board").innerHTML=`<div class="phead"><h2>${esc(L("boardH"))}</h2></div>${langTabs("b-tabs",lang)}<div class="seg" role="tablist"><button type="button" role="tab" data-t="today" aria-selected="${BTYPE==="today"}">${esc(L("today"))}</button><button type="button" role="tab" data-t="week" aria-selected="${BTYPE==="week"}">${esc(L("week"))}</button><button type="button" role="tab" data-t="proverb" aria-selected="${BTYPE==="proverb"}">📜 ${esc(L("pvName",lang))}</button></div><div class="card lb" id="b-list"><p class="muted">${esc(REMOTE?L("loading"):L("boardOff"))}</p></div>`;
  bindTabs("b-tabs",()=>renderBoard());$("v-board").querySelectorAll(".seg [data-t]").forEach(b=>b.onclick=()=>{BTYPE=b.dataset.t;renderBoard()});
  if(!REMOTE)return;try{const j=await apiCall((BTYPE==="proverb"?`/api/ty/board?game=proverb&lang=${lang}&pid=${pid()}`:`/api/ty/board?type=${BTYPE}&lang=${lang}&pid=${pid()}`),null,"GET");const el=$("b-list");if(!el)return;
    if(!j.list.length){el.innerHTML=`<p class="muted">${esc(L("boardEmpty"))}</p>`;return}
    el.innerHTML=`<ol class="rows">${j.list.map((p,i)=>`<li class="${p.me?"me":""}"><span class="rk">${i<3?["🥇","🥈","🥉"][i]:i+1}</span><span class="nm">${esc(p.name)}${p.flag?" 🚩":""}</span><span class="wp">${p.wpm!=null?Math.round(p.wpm)+" WPM":p.ok!=null?p.ok+"/"+p.n:""}</span><span class="sc">${fmt(p.score)}</span></li>`).join("")}</ol>${j.me?`<p class="muted small">${esc(L("rankOf",j.me.rank,j.total))}</p>`:""}`}
  catch(e){const el=$("b-list");if(el)el.innerHTML=`<p class="muted">${esc(errMsg(e))}</p>`}}
// ---------- ตั้งค่า ----------
function renderSettings(){show("settings");$("v-settings").innerHTML=`<div class="phead"><h2>${esc(L("setH"))}</h2></div><section class="card">
  <label class="switch"><span><b>⌨️ ${esc(L("kbMap"))}</b><br><small class="muted">${esc(L("kbMapS"))}</small></span><input type="checkbox" id="s-kb"${P.set.kb!==false?" checked":""}></label>
  <label class="switch"><span><b>🎵 ${esc(L("music"))}</b><br><small class="muted">${esc(L("musicS"))}</small></span><input type="checkbox" id="s-music"${!window.BBMusic||BBMusic.on?" checked":""}></label>
  <button class="btn ghost" id="s-back" type="button">← ${esc(L("back"))}</button></section>`;
  $("s-kb").onchange=e=>{P.set.kb=e.target.checked;saveP()};$("s-music").onchange=e=>{window.BBMusic&&BBMusic.setOn(e.target.checked)};$("s-back").onclick=()=>go("home")}
// ---------- ส่วนหัว ----------
function applyLang(){document.documentElement.lang=UI;document.querySelectorAll("[data-i]").forEach(el=>{const v=L(el.dataset.i);if(typeof v==="string")el.textContent=v});
  $("lg-th").setAttribute("aria-pressed",String(UI==="th"));$("lg-en").setAttribute("aria-pressed",String(UI==="en"));$("gear").setAttribute("aria-label",L("setH"));
  $("snd").textContent=Sound.on?"🔊":"🔇";$("snd").setAttribute("aria-pressed",String(Sound.on));$("snd").setAttribute("aria-label",L("sound"))}
document.querySelectorAll(".lang [data-lg]").forEach(b=>b.onclick=()=>{if(UI===b.dataset.lg)return;UI=b.dataset.lg;store.set("esqLang",UI);applyLang();if(!ACTIVE)route()});
$("snd").onclick=()=>{Sound.toggle();applyLang();window.BBMusic&&BBMusic.sync()};$("gear").onclick=()=>go("settings");
document.querySelectorAll("#dock [data-go]").forEach(b=>b.onclick=()=>{Sound.play("click");go(b.dataset.go)});
window.addEventListener("beepbloom:synced",()=>{P=loadP();if(!ACTIVE)route()});
bindKin();applyLang();{const rc=normCode(new URLSearchParams(location.search).get("room"));if(rc.length===6&&!/^#\/room\//.test(location.hash))history.replaceState(null,"",location.pathname+location.search+"#/room/"+rc)}route();
