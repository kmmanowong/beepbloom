// ===================== ใครคือหมาป่า (WHO'S THE WOLF?) · หน้าเกม =====================
// ไม่มีบทของใครในไฟล์นี้: ทุกอย่างมาจาก /api/ww/state ตามสิทธิ์ของผู้เล่นแต่ละคน (WW.view ฝั่งเซิร์ฟเวอร์)
// ต้องมีก่อนหน้า: WWI (ข้อความ) · WW_ROLES / WW_ORDER (ข้อมูลการ์ดสาธารณะ)
const REMOTE=__REMOTE__,ART="__WWART__",ARTV="__WWARTV__",ART_HAS=__WWARTHAS__,SITE="__SITE__",COVER="__WWCOVER__",SLUG="/games/werewolf";
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const store={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let UI=store.get("esqLang",null)||((navigator.language||"").toLowerCase().startsWith("th")?"th":"en");
{const q=new URLSearchParams(location.search).get("lang");if(q==="th"||q==="en")UI=q}
const L=(k,...a)=>{const v=(WWI[UI]&&WWI[UI][k])??WWI.th[k];return typeof v==="function"?v(...a):v};
const ALPH="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const normCode=s=>[...String(s||"").toUpperCase()].filter(c=>ALPH.includes(c)).join("").slice(0,6);
const codeFmt=c=>String(c||"").slice(0,3)+"-"+String(c||"").slice(3);
const cleanName=s=>[...String(s||"").replace(/[\u0000-\u001f<>]/g,"").replace(/\s+/g," ").trim()].slice(0,16).join("");
const REALWEB=/^https?:$/.test(location.protocol)&&!/claude|anthropic/.test(location.hostname);
const roomLink=c=>(REALWEB?location.origin:SITE)+SLUG+"?room="+c;
function toast(t,ms=2600){const el=document.createElement("div");el.className="toast";el.setAttribute("role","status");el.textContent=t;document.body.appendChild(el);setTimeout(()=>el.remove(),ms)}
function overlay(html,cls){const host=$("ovl");const prev=document.activeElement;host.innerHTML=`<div class="ovl" role="dialog" aria-modal="true"><div class="sheet ${cls||""}">${html}</div></div>`;
  const bg=host.querySelector(".ovl");document.body.classList.add("modal");const k=e=>{if(e.key==="Escape")close()};document.addEventListener("keydown",k);bg.addEventListener("click",e=>{if(e.target===bg)close()});
  let done=false;function close(){if(done)return;done=true;document.removeEventListener("keydown",k);host.innerHTML="";document.body.classList.remove("modal");try{prev&&prev.focus({preventScroll:true})}catch(e){}}
  setTimeout(()=>{const f=host.querySelector("[data-x],button");f&&f.focus({preventScroll:true})},30);return {close,el:host.querySelector(".sheet")}}
function ask(text){return new Promise(res=>{const o=overlay(`<p class="ww-q">${esc(text)}</p><div class="row ww-qb"><button class="btn ghost" type="button" data-n>${esc(L("cancel"))}</button><button class="btn" type="button" data-y>${esc(L("confirm"))}</button></div>`);
  o.el.querySelector("[data-n]").onclick=()=>{o.close();res(false)};o.el.querySelector("[data-y]").onclick=()=>{o.close();res(true)}})}
// ---------- เสียงสั้น ๆ (WebAudio) ----------
const Sound=(()=>{let on=store.get("esqSound",true)!==false,ctx=null;const ens=()=>{if(!ctx){try{ctx=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return null}}if(ctx.state==="suspended")ctx.resume();return ctx};
  const tone=(f,d,w,v,t)=>{const c=ens();if(!c)return;const t0=c.currentTime+(t||0),o=c.createOscillator(),g=c.createGain();o.type=w||"triangle";o.frequency.value=f;g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(v||.05,t0+.01);g.gain.exponentialRampToValueAtTime(.0001,t0+d);o.connect(g).connect(c.destination);o.start(t0);o.stop(t0+d+.02)};
  const fx={click:()=>tone(660,.05,"triangle",.03),phase:()=>[523,659,784].forEach((f,i)=>tone(f,.14,"triangle",.045,i*.08)),night:()=>[392,330,262].forEach((f,i)=>tone(f,.3,"sine",.05,i*.18)),dawn:()=>[523,659,784,1047].forEach((f,i)=>tone(f,.2,"triangle",.05,i*.1)),
    star:()=>tone(1320,.06,"sine",.035),win:()=>[784,988,1175,1568].forEach((f,i)=>tone(f,.18,"triangle",.06,i*.11)),lose:()=>[392,330,262].forEach((f,i)=>tone(f,.22,"sawtooth",.03,i*.14))};
  return {get on(){return on},toggle(){on=!on;store.set("esqSound",on);return on},play(k){if(on&&fx[k])try{fx[k]()}catch(e){}}}})();
// ---------- ห้องที่เคยเข้า: pid ลับต่อรหัสห้อง (รีเฟรช/ปิดแล้วกลับมาเป็นคนเดิม) ----------
const RK="wwRooms";
const ROOMS={all(){const o=store.get(RK,{}),now=Date.now();for(const k in o)if(now-(o[k].t||0)>12*36e5)delete o[k];return o},get(c){return this.all()[c]||null},
  put(c,p){const o=this.all();o[c]=Object.assign(o[c]||{},p,{t:Date.now()});store.set(RK,o)},del(c){const o=this.all();delete o[c];store.set(RK,o)}};
// ---------- API ----------
async function api(path,body){if(!REMOTE)throw {code:"no_api"};let r;try{r=await fetch(path,{method:"POST",cache:"no-store",headers:{"content-type":"application/json"},body:JSON.stringify(body||{})})}catch(e){throw {code:"net"}}
  let j=null;try{j=await r.json()}catch(e){}if(!r.ok||!j)throw {code:(j&&j.error)||(j?"net":"no_api"),status:r.status};return j}
async function apiGet(path,q){if(!REMOTE)throw {code:"no_api"};let r;try{r=await fetch(path+"?"+new URLSearchParams(q).toString(),{cache:"no-store"})}catch(e){throw {code:"net"}}
  let j=null;try{j=await r.json()}catch(e){}if(!r.ok||!j)throw {code:(j&&j.error)||(j?"net":"no_api"),status:r.status};return j}
const errMsg=e=>L("e")[e&&e.code]||L("e").net;
function setURL(code,scr){try{const u=new URL(location.href);if(code)u.searchParams.set("room",code);else u.searchParams.delete("room");if(scr)u.searchParams.set("screen","1");else u.searchParams.delete("screen");history.replaceState(null,"",u.href)}catch(e){}}
function show(v){["home","room"].forEach(x=>{$("v-"+x).hidden=x!==v});document.body.dataset.view=v}
__QR__
// ===================== การ์ดบท (ภาพจริงเมื่อมี ww/art/<img>.webp · ไม่มีภาพ = อีโมจิใหญ่ + กรอบสีฝ่าย) =====================
const R=id=>WW_ROLES[id]||{em:"❔",f:"V",t:"V",img:"",th:"?",en:"?",d:{th:"",en:""}};
const RN=id=>R(id)[UI==="th"?"th":"en"];
const artImg=id=>{const r=R(id);return ART_HAS.includes(r.img)?ART+r.img+".webp?v="+ARTV:""};
function cardHTML(id,o={}){const r=R(id),src=artImg(id),f=o.conv?"W":r.f;
  return `<div class="ww-card f-${f}${src?" art":""}${o.cls?" "+o.cls:""}"${o.lab?` role="img" aria-label="${esc(r.th+" · "+r.en)}"`:""}><div class="ww-art">${src?`<img src="${src}" alt="" width="250" height="350" loading="lazy" decoding="async">`:`<span class="ww-em" aria-hidden="true">${r.em}</span>`}</div>
    <div class="ww-cn"><b>${esc(r.th)}</b><small>${esc(r.en)}</small></div>${o.conv?`<span class="ww-tag w">🐺 ${esc(L("convTag"))}</span>`:""}${o.dead?`<span class="ww-tag d">💀 ${esc(L("deadTag"))}</span>`:""}</div>`}
// ปกไพ่: มีให้เลือก 7 แบบ (ww-back-1…7) · แต่ละคนเลือกเองในเครื่อง (wwBack) · คนอื่นไม่เห็นว่าเราใช้ปกไหน
const BACKS=ART_HAS.filter(n=>/^ww-back-\d+$/.test(n)).sort((a,b)=>+a.slice(8)-+b.slice(8));
const myBack=()=>{const i=+store.get("wwBack",0)||0;return BACKS[i]?i:0},backSrc=()=>BACKS.length?ART+BACKS[myBack()]+".webp?v="+ARTV:ART_HAS.includes("ww-back")?ART+"ww-back.webp?v="+ARTV:"";
const backPicker=()=>BACKS.length>1?`<details class="ww-bkp"${BKP_OPEN?" open":""}><summary>🂠 ${esc(L("backH"))}</summary><p class="small muted">${esc(L("backS"))}</p><div class="ww-bkg" role="radiogroup" aria-label="${esc(L("backH"))}">${BACKS.map((b,i)=>`<button type="button" role="radio" class="ww-bkc" data-bk="${i}" aria-checked="${i===myBack()}" aria-label="${esc(L("backN",i+1))}"><img src="${ART}${b}.webp?v=${ARTV}" alt="" width="100" height="140" loading="lazy"></button>`).join("")}</div></details>`:"";
// หน้าจอวาดใหม่ทุกครั้งที่โพลล์: จำว่าเปิดตัวเลือกปกไพ่ค้างไว้ไหม
let BKP_OPEN=false;document.addEventListener("toggle",e=>{if(e.target.classList&&e.target.classList.contains("ww-bkp"))BKP_OPEN=e.target.open},true);
document.addEventListener("click",e=>{const b=e.target.closest("[data-bk]");if(!b)return;store.set("wwBack",+b.dataset.bk);const s=backSrc();
  document.querySelectorAll(".ww-back .ww-art img").forEach(im=>im.src=s);document.querySelectorAll("[data-bk]").forEach(x=>x.setAttribute("aria-checked",String(x.dataset.bk===b.dataset.bk)))});
const backHTML=()=>`<div class="ww-card f-B ww-back${backSrc()?" art":""}" aria-hidden="true"><div class="ww-art">${backSrc()?`<img src="${backSrc()}" alt="" width="250" height="350">`:`<span class="ww-em">🌕</span>`}</div><div class="ww-cn"><b>${esc(L("hold"))}</b><small>${esc(L("holdS"))}</small></div></div>`;
// ===================== หน้าแรกของเกม =====================
function renderHome(){stopPoll();S.code="";setURL(null);show("home");document.body.dataset.time="plain";window.scrollTo(0,0);
  const saved=Object.entries(ROOMS.all()).filter(([,x])=>x.pid).sort((a,b)=>b[1].t-a[1].t).slice(0,2),nm=store.get("ddName","");
  $("v-home").innerHTML=`<section class="ww-hero"><img class="ww-cover" src="${COVER}" alt="ใครคือหมาป่า · WHO'S THE WOLF?" width="1280" height="720" fetchpriority="high" decoding="async">
    <div class="ww-ht"><h2>ใครคือหมาป่า <span>WHO'S THE WOLF?</span></h2><p>${esc(L("tagline"))}</p><ul class="ww-pitch">${L("pitch").map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div></section>
  <div class="ww-homeg">${saved.length?`<section class="card ww-pad ww-resl"><h3>${esc(L("resumeH"))}</h3><ul class="ww-rl">${saved.map(([c,x])=>`<li><div><b>${codeFmt(c)}</b><small class="muted">${esc(x.name||"")}</small></div><button class="btn" type="button" data-res="${c}">${esc(L("resume"))}</button><button class="iconbtn" type="button" data-fg="${c}" aria-label="${esc(L("forget"))}">✕</button></li>`).join("")}</ul></section>`:""}
  <section class="card ww-pad"><h3>${esc(L("joinH"))}</h3><form id="h-join" class="stack" autocomplete="off"><input class="dd-in code" id="h-code" maxlength="7" placeholder="ABC-DEF" autocapitalize="characters" spellcheck="false" aria-label="${esc(L("codeL"))}">
    <input class="dd-in" id="h-name" maxlength="16" placeholder="${esc(L("namePh"))}" value="${esc(nm)}" aria-label="${esc(L("namePh"))}" autocomplete="nickname"><button class="btn block" type="submit">${esc(L("joinBtn"))}</button><p class="msg" id="h-jmsg" role="alert"></p></form></section>
  <section class="card ww-pad"><h3>${esc(L("createH"))}</h3><p class="small muted">${esc(L("createS"))}</p><div class="stack"><input class="dd-in" id="h-hname" maxlength="16" placeholder="${esc(L("namePh"))}" value="${esc(nm)}" aria-label="${esc(L("namePh"))}" autocomplete="nickname">
    <label class="dd-sw ww-sw"><input type="checkbox" id="h-play"${store.get("wwPlay",true)?" checked":""}><span><b>${esc(L("playToo"))}</b><small>${esc(L("playTooS"))}</small></span></label>
    <button class="btn block" id="h-make" type="button">${esc(L("make"))}</button><p class="msg" id="h-msg" role="alert"></p>${REMOTE?"":`<p class="small muted">⚠️ ${esc(L("e").no_api)}</p>`}</div></section></div>
  <section class="card ww-pad"><h3>${esc(L("howH"))}</h3><ol class="ww-steps">${L("how").map((x,i)=>`<li><span class="n">${i+1}</span><span>${esc(x)}</span></li>`).join("")}</ol><p class="small muted">${esc(L("rulesNote"))}</p></section>
  <section class="card ww-pad"><h3>${esc(L("rolesH"))}</h3><ul class="ww-gal">${WW_ORDER.map(id=>`<li>${cardHTML(id,{lab:1})}<p class="small"><b class="ww-tm t-${R(id).t}">${esc(L("team")[R(id).t])}</b> ${esc(R(id).d[UI]||R(id).d.th)}</p></li>`).join("")}</ul></section>`;
  $("v-home").querySelectorAll("[data-res]").forEach(b=>b.onclick=()=>enterRoom(b.dataset.res));
  $("v-home").querySelectorAll("[data-fg]").forEach(b=>b.onclick=()=>{ROOMS.del(b.dataset.fg);renderHome()});
  $("h-code").addEventListener("input",e=>{const c=normCode(e.target.value);e.target.value=c.length>3?c.slice(0,3)+"-"+c.slice(3):c});
  $("h-join").onsubmit=e=>{e.preventDefault();const c=normCode($("h-code").value),m=$("h-jmsg");if(c.length!==6){m.textContent=L("joinBad");return}if(ROOMS.get(c)){enterRoom(c);return}
    const n=cleanName($("h-name").value);if(!n){m.textContent=L("needName");$("h-name").focus();return}store.set("ddName",n);doJoin(c,n,m)};
  $("h-make").onclick=async()=>{const b=$("h-make"),m=$("h-msg"),n=cleanName($("h-hname").value);if(!n){m.textContent=L("needName");$("h-hname").focus();return}
    b.disabled=true;m.textContent="";try{store.set("ddName",n);const play=$("h-play").checked;store.set("wwPlay",play);const j=await api("/api/ww/rooms",{name:n,lang:UI,play});ROOMS.put(j.code,{pid:j.pid,name:j.name});enterRoom(j.code)}catch(e){m.textContent=errMsg(e)}finally{b.disabled=false}}}
async function doJoin(code,name,msgEl){try{const sv=ROOMS.get(code);const j=await api("/api/ww/join",{code,name,pid:sv&&sv.pid});ROOMS.put(code,{pid:j.pid,name:j.name});enterRoom(code)}catch(e){if(msgEl)msgEl.textContent=errMsg(e);else toast(errMsg(e))}}
function joinForm(code,msg){stopPoll();show("room");setURL(code);document.body.dataset.time="plain";const nm=store.get("ddName","");
  $("v-room").innerHTML=`<section class="card ww-pad ww-joinc"><small class="eyebrow">${esc(L("roomCode"))}</small><h2 class="ww-code">${codeFmt(code)}</h2>${msg?`<p class="msg">${esc(msg)}</p>`:""}
    <form id="j-form" class="stack"><input class="dd-in" id="j-name" maxlength="16" placeholder="${esc(L("namePh"))}" value="${esc(nm)}" aria-label="${esc(L("namePh"))}" autocomplete="nickname"><button class="btn block" type="submit">${esc(L("joinBtn"))}</button><p class="msg" id="j-msg" role="alert"></p></form>
    <button class="btn ghost block" type="button" id="j-home">${esc(L("home"))}</button></section>`;
  $("j-home").onclick=renderHome;$("j-form").onsubmit=e=>{e.preventDefault();const n=cleanName($("j-name").value);if(!n){$("j-msg").textContent=L("needName");return}store.set("ddName",n);doJoin(code,n,$("j-msg"))}}
// ===================== ห้อง: โพลสถานะ =====================
// stars: ภารกิจหลอกกลางคืน (สุ่มตำแหน่งในเครื่อง ไม่ส่งผลต่อเกม) · sel: ตัวเลือกที่ยังไม่ส่ง (คิวปิด) · poison: แม่มดกำลังเลือกเป้ายาพิษ
const S={code:"",pid:null,st:null,off:0,rtt:1e9,timer:0,alive:false,fails:0,key:"",sel:[],poison:false,stars:null,wake:null,screen:false};
const sn=()=>Date.now()+S.off;
const screenLink=c=>roomLink(c)+"&screen=1";
const watchOnly=()=>S.screen||!!(S.st&&S.st.me&&S.st.me.watcher);
function stopPoll(){S.alive=false;clearTimeout(S.timer);releaseWake();peek(false);document.body.classList.remove("ww-scr")}
async function enterRoom(code,o={}){stopPoll();S.code=code;S.st=null;S.key="";S.sel=[];S.poison=false;S.stars=null;S.screen=!!o.screen;const sv=ROOMS.get(code);S.pid=S.screen?null:(sv&&sv.pid||null);
  show("room");setURL(code,S.screen);document.body.classList.toggle("ww-scr",S.screen);window.scrollTo(0,0);$("v-room").innerHTML=`<div class="empty"><span class="spin" aria-hidden="true"></span>${esc(L("loading"))}</div>`;
  if(S.screen){S.alive=true;poll();return}
  if(!S.pid){try{const j=await apiGet("/api/ww/state",{code,lang:UI});if(j.ph==="locked"){joinForm(code,L("lockedRoom"));return}}catch(e){if(e.code==="not_found"){gone();return}}joinForm(code,"");return}
  S.alive=true;poll()}
function gone(){stopPoll();$("v-room").innerHTML=`<div class="card empty"><b>${esc(L("gone"))}</b><button class="btn" id="g-home" type="button">${esc(L("home"))}</button></div>`;$("g-home").onclick=()=>{ROOMS.del(S.code);renderHome()}}
async function poll(){if(!S.alive)return;const code=S.code,t0=Date.now();
  try{const st=await apiGet("/api/ww/state",S.screen?{code,screen:1,lang:UI}:{code,pid:S.pid,lang:UI});if(!S.alive||S.code!==code)return;const t1=Date.now();
    if(t1-t0<S.rtt+40){S.rtt=Math.min(S.rtt,t1-t0);S.off=st.now-(t0+t1)/2}S.fails=0;net(false);
    if(!S.screen&&(st.ph==="locked"||(st.ph==="lobby"&&!st.me))){ROOMS.del(code);joinForm(code,st.ph==="locked"?L("lockedRoom"):"");return}
    apply(st)}
  catch(e){if(e.code==="not_found"){gone();return}S.fails++;if(S.fails>1)net(true)}
  // กลางคืนช่วงหมาป่าเลือก: โพลถี่ขึ้น (เห็นเพื่อนหมาป่าเลือกสด ๆ)
  if(S.alive)S.timer=setTimeout(poll,document.hidden?4000:S.st&&S.st.ph==="lobby"?2000:S.st&&S.st.ph==="n1"?900:1300)}
function net(on){const el=$("ww-net");if(el){el.hidden=!on;el.textContent=on?"⚠️ "+L("e").net:""}}
document.addEventListener("visibilitychange",()=>{if(document.hidden)peek(false);else if(S.alive){clearTimeout(S.timer);poll();wakeIfNeeded()}});
// กันจอดับระหว่างเกม (ผู้เล่นที่ยังมีชีวิตหลุดเกิน 40 วิ เกมจะหยุดชั่วคราว)
async function wakeIfNeeded(){const st=S.st,need=st&&st.ph!=="lobby"&&st.ph!=="end";if(!need){releaseWake();return}if(S.wake||!("wakeLock" in navigator)||document.hidden)return;try{S.wake=await navigator.wakeLock.request("screen");S.wake.addEventListener("release",()=>{S.wake=null})}catch(e){}}
function releaseWake(){try{S.wake&&S.wake.release()}catch(e){}S.wake=null}
async function act(a,btn){if(btn)btn.disabled=true;try{await api("/api/ww/act",Object.assign({code:S.code,pid:S.pid},a));Sound.play("click");clearTimeout(S.timer);await poll();return true}
  catch(e){toast(errMsg(e));return false}finally{if(btn)btn.disabled=false}}
// ---------- กดค้างเพื่อดูบท: สลับคลาสที่ body (ไม่วาดหน้าใหม่) · ปล่อยนิ้วที่ไหนก็ซ่อน ----------
function peek(on){document.body.classList.toggle("ww-peeking",!!on);const b=$("ww-peek");if(b)b.setAttribute("aria-pressed",String(!!on))}
document.addEventListener("pointerup",()=>peek(false));document.addEventListener("pointercancel",()=>peek(false));window.addEventListener("blur",()=>peek(false));
// ===================== วาดหน้าห้อง =====================
const nightPh=ph=>ph==="n1"||ph==="n2";
function apply(st){const prev=S.st;S.st=st;
  if(prev&&prev.ph!==st.ph){S.sel=[];S.poison=false;
    if(st.ph==="end"){const w=st.reveal&&st.me&&st.reveal.win.seats.includes(st.me.i);Sound.play(st.me&&st.me.i>=0?(w?"win":"lose"):"win")}
    else Sound.play(st.ph==="n1"?"night":st.ph==="dawn"?"dawn":"phase")}
  const nk=nightPh(st.ph)?st.ph+":"+st.night:"";if(!nk)S.stars=null;else if(!S.stars||S.stars.k!==nk)S.stars=newStars(nk,0);
  wakeIfNeeded();
  const {now,...rest}=st,key=JSON.stringify(rest)+"|"+S.sel.join()+"|"+S.poison+"|"+UI;
  if(key===S.key){tickTime();return}S.key=key;
  const y=window.scrollY;render();window.scrollTo(0,y);tickTime()}
const pName=(st,i)=>st.players[i]?st.players[i].name:"?";
function render(){const st=S.st;document.body.dataset.ph=st.ph;document.body.dataset.time=st.ph==="lobby"?"plain":nightPh(st.ph)||st.ph==="role"?"night":st.ph==="end"?"end":"day";
  if(st.ph==="lobby"){$("v-room").innerHTML=S.screen?lobbyScreenHTML(st):lobbyHTML(st);if(!S.screen)bindLobby(st);return}
  $("v-room").innerHTML=`${topHTML(st)}${st.paused?pausedHTML(st):""}
  <div class="ww-grid"><section class="ww-act card" id="ww-act" aria-live="polite">${actHTML(st)}</section>
    <aside class="ww-side">${watchOnly()||!st.priv?"":meHTML(st)}${playersHTML(st)}${setupHTML(st)}${st.me&&st.me.host&&st.ph!=="end"?`<button class="btn ghost block" type="button" data-a="abort">✕ ${esc(L("abort"))}</button>`:""}</aside></div>`;
  bindRoom(st)}
function topHTML(st){const sub=nightPh(st.ph)||st.ph==="role"?(st.night?L("nightN",st.night):""):st.day?L("dayN",st.day):"";const trial=["second","def","vote","vres"].includes(st.ph);
  return `<header class="ww-top"><div class="ww-tt"><small>${esc(L("title"))}${sub?" · "+esc(sub):""}</small><b>${nightPh(st.ph)?"🌙 ":st.ph==="dawn"?"🌅 ":""}${esc(L("ph")[st.ph]||"")}</b></div>
    ${trial&&st.dayEnd?`<div class="ww-dayt"><small>${esc(L("dayLeft"))}</small><b id="ww-dayt">--</b></div>`:""}${st.end?`<div class="ww-time" id="ww-time" role="timer" aria-label="timer">--</div>`:""}</header>`}
const fmt=s=>s>=60?Math.floor(s/60)+":"+String(s%60).padStart(2,"0"):s+L("sec");
function tickTime(){const st=S.st;if(!st)return;const ref=st.paused?st.paused.at:sn(),el=$("ww-time"),dt=$("ww-dayt");
  if(el){const s=Math.max(0,Math.ceil((st.end-ref)/1000));el.textContent=fmt(s);el.classList.toggle("low",s<=10&&!st.paused)}
  if(dt)dt.textContent=fmt(Math.max(0,Math.ceil((st.dayEnd-ref)/1000)))}
setInterval(()=>{if(S.alive&&S.st&&S.st.ph!=="lobby")tickTime()},250);
function pausedHTML(st){const off=st.paused.off.map(i=>pName(st,i)).join(", "),host=st.me&&st.me.host;
  return `<div class="ww-pause card" role="alert"><b>⏸️ ${esc(L("paused"))}</b><span>${esc(L("pausedS",off||"…"))}</span>${host?`<div class="row"><button class="btn" type="button" data-a="resume"${st.paused.off.length?" disabled":""}>${esc(L("resumeBtn"))}</button></div>`:""}</div>`}
// ---------- ล็อบบี้ ----------
// ข้อมูลบท: การ์ดใหญ่ + ฝ่าย + ความสามารถ (ข้อมูลสาธารณะ ทุกคนรู้ว่ามีบทอะไรในเกม แต่ไม่รู้ว่าใครได้)
function roleInfo(id){const r=R(id),tm=r.t,o=overlay(`<div class="ww-info">${cardHTML(id,{lab:1})}<div class="ww-infot"><h3>${esc(RN(id))}</h3><p class="small muted">${esc(UI==="th"?r.en:r.th)}</p>
    <p><b class="ww-tm t-${tm}">${esc(L("team")[tm])}</b></p><p>${esc(r.d[UI]||r.d.th)}</p></div></div><button class="btn block" type="button" data-x>${esc(L("infoClose"))}</button>`,"ww-infos");
  o.el.querySelector("[data-x]").onclick=o.close}
document.addEventListener("click",e=>{const b=e.target.closest("[data-info]");if(b){e.preventDefault();roleInfo(b.dataset.info)}});
function setupRows(st,edit){const N=st.players.length,r=st.setup;
  return `<ul class="ww-set">${WW_ORDER.map(id=>{const n=r[id]||0;if(!edit&&!n)return "";return `<li class="${n?"":"zero"}"><button type="button" class="ww-rinfo" data-info="${id}" aria-label="${esc(L("infoA",RN(id)))}"><span class="ww-mini f-${R(id).f}" aria-hidden="true">${artImg(id)?`<img src="${artImg(id)}" alt="" width="36" height="50" loading="lazy">`:R(id).em}</span><span class="nm"><b>${esc(RN(id))} <i aria-hidden="true">ⓘ</i></b><small>${esc(UI==="th"?R(id).en:R(id).th)}</small></span></button>
    ${edit?`<button class="iconbtn" type="button" data-rs="${id}" data-d="-1" aria-label="${esc(L("less")+" "+RN(id))}"${n?"":" disabled"}>−</button><b class="ww-n" aria-live="polite">${n}</b><button class="iconbtn" type="button" data-rs="${id}" data-d="1" aria-label="${esc(L("more")+" "+RN(id))}">+</button>`:`<b class="ww-n">×${n}</b>`}</li>`}).join("")}</ul>`}
function lobbyHTML(st){const me=st.me,isHost=me&&me.host,N=st.players.length;let qr="";try{qr=qrSVG(roomLink(st.code))}catch(e){}
  const tot=Object.values(st.setup).reduce((a,b)=>a+b,0),err=st.serr,okN=N>=st.cfg.min&&N<=st.cfg.max;
  const dayOpts=[];for(let s=st.cfg.dmin;s<=st.cfg.dmax;s+=30)dayOpts.push(s);
  return `<div class="ww-lobby"><div class="ww-lcol"><section class="card ww-pad ww-codec"><div class="ww-codet"><small class="eyebrow">${esc(L("lobby"))} · ${esc(L("roomCode"))}</small><h2 class="ww-code">${codeFmt(st.code)}</h2>
      <div class="row ww-codeb"><button class="btn ghost sm" type="button" id="l-copy">🔗 ${esc(L("copy"))}</button>${isHost?`<a class="btn ghost sm" href="${esc(screenLink(st.code))}" target="_blank" rel="noopener">📺 ${esc(L("screenBtn"))}</a>`:""}</div>
      ${isHost?`<p class="small muted">${esc(L("screenS"))}</p>`:""}</div>${qr?`<figure class="ww-qr"><div aria-hidden="true">${qr}</div><figcaption class="small muted">${esc(L("scan"))}</figcaption></figure>`:""}</section>
    ${me&&me.watcher?`<section class="card ww-pad ww-gm"><h3>🎬 ${esc(L("gmYou"))}</h3><p class="small muted">${esc(L("gmS"))}</p></section>`:""}
    <section class="card ww-pad"><div class="between"><h3>${esc(L("seatsH"))}</h3><span class="small muted">${N}/${st.cfg.max}</span></div><p class="small muted">${esc(L("seatsS"))}</p>
      ${st.gm?`<p class="small ww-gml">🎬 ${esc(L("gmLabel"))}: <b>${esc(st.gm.name)}</b>${st.gm.on?"":` · ⚠ ${esc(L("offline"))}`}</p>`:""}
      <ol class="ww-seats">${st.players.map((p,i)=>`<li><span class="ww-sn" aria-label="${esc(L("seatN",i+1))}">${i+1}</span><span class="nm"><b>${esc(p.name)}</b>${me&&me.i===i?`<small>${esc(L("you"))}</small>`:""}</span>${st.host===i?`<span class="chip">👑 ${esc(L("host"))}</span>`:""}${p.on?"":`<span class="ww-st off">⚠ ${esc(L("offline"))}</span>`}
        ${isHost?`<span class="ww-mv"><button class="iconbtn" type="button" data-mv="${i}" data-to="${i-1}" aria-label="${esc(L("up")+" "+p.name)}"${i?"":" disabled"}>▲</button><button class="iconbtn" type="button" data-mv="${i}" data-to="${i+1}" aria-label="${esc(L("down")+" "+p.name)}"${i<N-1?"":" disabled"}>▼</button>${me.i!==i?`<button class="iconbtn" type="button" data-kick="${i}" aria-label="${esc(L("kick")+" "+p.name)}">✕</button>`:""}</span>`:""}</li>`).join("")}</ol></section>
    ${me&&!me.watcher&&BACKS.length>1?`<section class="card ww-pad">${backPicker()}</section>`:""}</div>
    <div class="ww-rcol"><section class="card ww-pad"><div class="between"><h3>${esc(L("setH"))}</h3>${isHost&&!st.auto?`<button class="btn ghost sm" type="button" id="l-auto">↺ ${esc(L("useRec"))}</button>`:""}</div>
      <p class="small"><b class="${st.auto?"ww-okc":"ww-warnc"}">${esc(st.auto?L("setAuto"):L("setCustom"))}</b> · <span class="${tot===N?"":"ww-warnc"}">${esc(L("setCount",tot,N))}</span></p>
      ${setupRows(st,isHost)}<p class="small muted">${esc(L("bal",st.bal))}</p>
      <h4>${esc(L("dayH"))}</h4>${isHost?`<label class="ww-sel"><span class="sr-only">${esc(L("dayH"))}</span><select id="l-day">${dayOpts.map(s=>`<option value="${s}"${s===st.opt.day1?" selected":""}>${esc(fmt(s))}</option>`).join("")}</select></label>`:`<p><b>${esc(fmt(st.opt.day1))}</b></p>`}<p class="small muted">${esc(L("dayS"))}</p>
      ${isHost?`<button class="btn xl block" type="button" id="l-start"${okN&&!err?"":" disabled"}>▶ ${esc(L("start"))}</button><p class="small ww-warnc" role="status">${!okN?esc(L("needN",st.cfg.min,st.cfg.max)):err?esc(L("e")[err]||err):""}</p>`:`<p class="muted">${esc(L("waitHost"))}</p>`}
      <button class="btn ghost block" type="button" id="l-leave">${esc(L("leave"))}</button></section></div></div>`}
function lobbyScreenHTML(st){let qr="";try{qr=qrSVG(roomLink(st.code))}catch(e){}const N=st.players.length;
  return `<div class="ww-sl"><section class="card ww-pad ww-slc"><small class="eyebrow">ใครคือหมาป่า · WHO'S THE WOLF? · ${esc(L("scrJoin"))}</small><h2 class="ww-code big">${codeFmt(st.code)}</h2>
      ${qr?`<div class="ww-qr big" aria-hidden="true"><div>${qr}</div></div>`:""}<p class="ww-sll">${esc(roomLink(st.code).replace(/^https?:\/\//,""))}</p></section>
    <section class="card ww-pad"><div class="between"><h3>${esc(L("players"))} (${N}/${st.cfg.max})</h3></div>${st.gm?`<p class="small ww-gml">🎬 ${esc(L("gmLabel"))}: <b>${esc(st.gm.name)}</b></p>`:""}
      <ol class="ww-seats big">${st.players.map((p,i)=>`<li><span class="ww-sn">${i+1}</span><span class="nm"><b>${esc(p.name)}</b></span></li>`).join("")}</ol>
      <h3>${esc(L("setH"))}</h3>${setupRows(st,false)}<p class="muted">${esc(L("scrWait",N))}</p></section></div>`}
function bindLobby(st){const Rm=$("v-room");
  $("l-copy").onclick=async()=>{try{await navigator.clipboard.writeText(roomLink(st.code));toast(L("copied"))}catch(e){toast(L("noCopy"))}};
  Rm.querySelectorAll("[data-kick]").forEach(b=>b.onclick=()=>act({act:"kick",i:+b.dataset.kick},b));
  Rm.querySelectorAll("[data-mv]").forEach(b=>b.onclick=()=>act({act:"seat",i:+b.dataset.mv,to:+b.dataset.to},b));
  Rm.querySelectorAll("[data-rs]").forEach(b=>b.onclick=()=>{const r=Object.assign({},st.setup),k=b.dataset.rs;r[k]=Math.max(0,(r[k]||0)+ +b.dataset.d);if(!r[k])delete r[k];act({act:"roles",r},b)});
  if($("l-auto"))$("l-auto").onclick=e=>act({act:"roles",auto:true},e.currentTarget);
  if($("l-day"))$("l-day").onchange=e=>act({act:"opt",day1:+e.target.value});
  if($("l-start"))$("l-start").onclick=e=>act({act:"start"},e.currentTarget);
  $("l-leave").onclick=async e=>{if(st.me.watcher){renderHome();return}if(await act({act:"leave"},e.currentTarget)){ROOMS.del(st.code);renderHome()}}}
// ---------- การ์ดของฉัน (กดค้างเพื่อดู) + ข้อมูลลับที่ฉันรู้ได้ ----------
function secretHTML(st){const P=st.priv,o=[];
  if(P.notes)P.notes.filter(n=>n.k==="conv").forEach(n=>o.push(`<p class="ww-note">🐺 ${esc(L("conv",n.n))}</p>`));
  o.push(`<p class="small"><b class="ww-tm t-${P.conv?"W":R(P.role).t}">${esc(L("team")[P.conv?"W":R(P.role).t])}</b> ${esc(R(P.role).d[UI]||R(P.role).d.th)}</p>`);
  if(P.pack&&P.pack.length>1)o.push(`<h4>🐺 ${esc(L("pack"))}</h4><ul class="ww-kn">${P.pack.filter(p=>p.i!==st.me.i).map(p=>`<li>${esc(pName(st,p.i))} · ${esc(RN(p.role))}${p.conv?" ("+esc(L("convTag"))+")":""}${p.alive?"":" 💀"}</li>`).join("")}</ul>`);
  if(P.lover)o.push(`<h4>💞 ${esc(L("lover"))}</h4><ul class="ww-kn"><li>${esc(pName(st,P.lover.i))} · ${esc(RN(P.lover.role))}${P.lover.conv?" ("+esc(L("convTag"))+")":""}${P.lover.alive?"":" 💀"}</li></ul>`);
  if(P.pair)o.push(`<h4>💘 ${esc(L("pair"))}</h4><p>${esc(pName(st,P.pair[0]))} + ${esc(pName(st,P.pair[1]))}</p>`);
  if(P.peeks&&P.peeks.length)o.push(`<h4>🔮 ${esc(L("seerLog"))}</h4><ul class="ww-kn">${P.peeks.map(x=>`<li>${esc(L("nightN",x.n))}: ${esc(x.w?L("isWolf",pName(st,x.t)):L("notWolf",pName(st,x.t)))}</li>`).join("")}</ul>`);
  if(P.role==="apprentice")o.push(`<p class="small">📓 ${esc(P.promoted?L("apprNow"):L("apprWait"))}</p>`);
  if(P.info&&P.info.length)o.push(`<h4>✨ ${esc(L("infoLog"))}</h4><ul class="ww-kn">${P.info.map(x=>`<li>${esc(L("nightN",x.n))}: ${esc(x.k==="aura"?L("auraRes",pName(st,x.t),x.r):L("ghostRes",pName(st,x.t),x.r))}</li>`).join("")}</ul>`);
  if(P.seers)o.push(`<p class="small">🏮 ${esc(L("seersAre"))}: <b>${esc(P.seers.map(i=>pName(st,i)).join(", ")||"–")}</b></p>`);
  if(P.club)o.push(`<h4>🤫 ${esc(L("clubH"))}</h4><p>${esc(P.club.map(i=>pName(st,i)).join(", "))}</p>`);
  if(P.fans)o.push(`<h4>🌟 ${esc(L("fansH"))}</h4><p>${esc(P.fans.map(i=>pName(st,i)+(P.lead.includes(i)?" ("+L("leadH")+")":"")).join(", "))}</p>`);
  if(P.bully)o.push(`<p class="small">😼 ${esc(L("bullyH"))}: <b>${esc(P.bully.map(i=>pName(st,i)).join(", "))}</b></p>`);
  if(P.copy!=null&&!P.copied)o.push(`<p class="small">🪞 ${esc(L("copyH"))}: <b>${esc(pName(st,P.copy))}</b></p>`);
  if(P.used&&P.used.length&&!P.use)o.push(`<p class="small muted">${esc(L("usedP"))}</p>`);
  if(P.notes)P.notes.forEach(n=>{const m=n.k==="sleep"?L("nSleep",n.d+1,n.y):n.k==="bleed"?L("nBleed"):n.k==="fan"?L("nFan",pName(st,n.by)):n.k==="copy"?L("nCopy",RN(n.r),pName(st,n.t)):n.k==="wake"?L("nWake",RN(n.r)):n.k==="charmed"?L("nCharm"):"";if(m)o.push(`<p class="ww-note">${esc(m)}</p>`)});
  if(P.role==="witch")o.push(`<p class="small">🧪 ${esc(P.potion?L("potionOk"):L("potionUsed"))}</p>`);
  if(P.role==="guardian"&&P.guardLast>=0)o.push(`<p class="small">🛡️ ${esc(L("guardLast",pName(st,P.guardLast)))}</p>`);
  return o.join("")}
function meHTML(st){const P=st.priv;
  return `<section class="card ww-pad ww-me"><h3>${esc(L("yourRole"))}</h3><button type="button" class="ww-peek" id="ww-peek" aria-pressed="false" aria-label="${esc(L("hold"))}">
      <span class="ww-face">${cardHTML(P.role,{conv:P.conv,dead:!P.alive})}</span><span class="ww-bk">${backHTML()}</span></button>
    <div class="ww-sec" aria-live="polite">${secretHTML(st)}</div>${backPicker()}</section>`}
function playersHTML(st){const P=st.priv,me=st.me||{},showPriv=P&&nightPh(st.ph);
  const tag=i=>{if(!P)return "";let t="";if(P.pack&&P.pack.some(p=>p.i===i&&i!==me.i))t+=`<span class="ww-pt w" title="${esc(L("packmate"))}">🐺</span>`;if(P.lover&&P.lover.i===i)t+=`<span class="ww-pt l">💞</span>`;return t};
  return `<section class="card ww-pad"><h3>👥 ${esc(L("players"))} (${st.players.filter(p=>p.alive).length}/${st.N})</h3>${st.gm?`<p class="small ww-gml">🎬 ${esc(L("gmLabel"))}: <b>${esc(st.gm.name)}</b></p>`:""}
    ${me.host&&!S.screen?`<p><a class="btn ghost sm" href="${esc(screenLink(st.code))}" target="_blank" rel="noopener">📺 ${esc(L("screenBtn"))}</a></p>`:""}
    <ol class="ww-seats">${st.players.map((p,i)=>`<li class="${p.alive?"":"dead"}${me.i===i?" me":""}"><span class="ww-sn">${i+1}</span><span class="nm"><b>${esc(p.name)}</b>${me.i===i?`<small>${esc(L("you"))}</small>`:""}</span>
      ${showPriv?tag(i):`<span class="ww-sec-i">${tag(i)}</span>`}${st.pub&&st.pub[i]?`<span class="chip">${R(st.pub[i]).em} ${esc(RN(st.pub[i]))}</span>`:""}${p.alive&&i===st.silent?`<span class="chip">🤐</span>`:""}${p.alive&&i===st.away?`<span class="chip">🚪</span>`:""}${st.host===i?`<span class="chip">👑</span>`:""}${p.alive?"":`<span class="ww-st">💀 ${esc(L("deadTag"))}</span>`}${p.on?"":`<span class="ww-st off">⚠</span>`}</li>`).join("")}</ol></section>`}
function setupHTML(st){return `<section class="card ww-pad"><h3>${esc(L("setH"))}</h3>${setupRows({setup:st.setup,players:st.players},false)}</section>`}
// ---------- ปุ่มเลือกผู้เล่น (ใช้ทุกภารกิจ) ----------
// opt.dis(i) → เหตุผลที่กดไม่ได้ (string) หรือ "" · opt.on(i) → เลือกอยู่ · opt.tags(i) → ป้ายเพิ่ม · data-* = opt.data
function pickGrid(st,o){return `<div class="ww-pg">${st.players.map((p,i)=>{if(!p.alive&&!o.dead)return "";const why=o.dis?o.dis(i):"",on=o.on?o.on(i):false;
  return `<button type="button" class="ww-pk${on?" on":""}" data-${o.data}="${i}"${why?" disabled":""} aria-pressed="${on}"><span class="ww-sn">${i+1}</span><b>${esc(p.name)}</b>${why?`<small>${esc(why)}</small>`:""}${o.tags?o.tags(i):""}</button>`}).join("")}</div>`}
const newStars=(k,done)=>({k,done,left:[...Array(6).keys()].map(()=>({x:6+Math.random()*82,y:8+Math.random()*76}))});
function starsHTML(st){const s=S.stars;if(!s)return "";
  return `<div class="ww-stars"><p class="small">${esc(s.done?L("starsDone",s.done):L("starsDo"))}</p><div class="ww-sky" id="ww-sky">${s.left.map((p,k)=>p?`<button type="button" class="ww-star" data-star="${k}" style="left:${p.x}%;top:${p.y}%" aria-label="${esc(L("star")+" "+(k+1))}">⭐</button>`:"").join("")}</div></div>`}
// ---------- แผงเฟสปัจจุบัน ----------
function newsHTML(st,h){const n=st.news||[];if(!n.length)return st.ph==="dawn"||st.ph==="talk"?`<div class="ww-news"><h4>${esc(h||L("dawnH"))}</h4><p>🌤️ ${esc(L("noDeath"))}</p></div>`:"";
  const one=x=>{const p=i=>pName(st,i);switch(x.k){case "dead":return L("died",p(x.i));case "shot":return L("shotN",p(x.by),p(x.t));case "fever":return L("newsFever");case "away":return L("newsAway",p(x.i));
    case "silent":return L("newsSilent",p(x.i));case "two":return L("newsTwo");case "royal":return L("newsRoyal",p(x.i));case "saved":return L("newsSaved",p(x.i));case "vamp":return L("newsVamp",p(x.i))}return ""};
  return `<div class="ww-news"><h4>${esc(h||L("newsH"))}</h4><ul>${n.map(x=>`<li>${esc(one(x))}</li>`).join("")}</ul></div>`}
// วันนี้ฉันถูกห้ามประชุมไหม (โดนเวทเงียบ / ถูกไล่ออกนอกหมู่บ้าน)
const mutedK=st=>{const i=(st.me||{}).i;return i==null||i<0?"":i===st.away?"away":i===st.silent?"silent":""};
const dayBanner=st=>st.dayNeed>1?`<p class="ww-flag">${esc(L("twoLeft",st.dayKills||0,st.dayNeed))}</p>`:"";
function shootHTML(st){const P=st.priv;if(!P||!P.shoot)return "";
  if(P.shot!=null)return `<p class="ww-ok">${esc(P.shot>=0?L("shotDone",pName(st,P.shot)):L("noShotDone"))}</p>`;
  return `<div class="ww-task"><p class="ww-do">🏹 <b>${esc(L("shootDo"))}</b></p>${pickGrid(st,{data:"shoot",dis:i=>i===st.me.i?L("selfNo"):""})}<button class="btn ghost" type="button" data-shoot="-1">${esc(L("noShoot"))}</button></div>`}
function secretFlag(st){const P=st.priv;return P&&P.notes&&P.notes.some(n=>n.k==="conv"&&n.n===st.night)&&st.ph==="dawn"?`<p class="ww-flag">${esc(L("secretMsg"))}</p>`:""}
function actHTML(st){const me=st.me||{},P=st.priv,isHost=me.host,deadMe=P&&!P.alive,scr=watchOnly();
  const skip=isHost&&!st.paused&&(st.ph==="role"||st.ph==="talk")?`<button class="btn ghost sm" type="button" data-a="skip">⏭ ${esc(st.ph==="talk"?L("endDay"):L("skip"))}</button>`:"";
  switch(st.ph){
    case "role":return `<p class="ww-do">🃏 ${esc(scr?L("roleScr"):L("roleDo"))}</p>${skip}`;
    case "n1":case "n2":return nightHTML(st);
    case "dawn":return `${newsHTML(st,L("dawnH"))}${secretFlag(st)}${shootHTML(st)}`;
    case "talk":return `${newsHTML(st)}${dayBanner(st)}${deadMe?`<p class="ww-do">👻 ${esc(L("deadDo"))}</p>`:scr?`<p class="ww-do">💬 ${esc(L("talkDo"))}</p>`:mutedK(st)?`<p class="ww-do">${esc(L("mutedMe",mutedK(st)))}</p>`:`<p class="ww-do">💬 ${esc(L("talkDo"))}</p>${pickGrid(st,{data:"nom",dis:i=>i===me.i?L("selfNo"):i===st.away?L("awayNo"):""})}`}${skip}`;
    case "second":{const n=st.nom,can=P&&P.alive&&me.i!==n.by&&me.i!==n.t&&!mutedK(st);
      return `<p class="ww-do big">☝️ ${esc(L("secondDo",pName(st,n.by),pName(st,n.t)))}</p><p class="small muted">${esc(L("secondS"))}</p>${can?`<button class="btn xl block" type="button" data-a="second">${esc(L("secondBtn"))}</button>`:""}`}
    case "def":{const n=st.nom;return `<p class="ww-do big">🗣️ ${esc(me.i===n.t?L("defMe"):L("defDo",pName(st,n.t)))}</p><p class="small muted">${esc(L("tlNom",pName(st,n.by),pName(st,n.t),pName(st,n.sec)))}</p>${me.i===n.t?`<button class="btn xl block" type="button" data-a="done">${esc(L("doneBtn"))}</button>`:""}`}
    case "vote":{const n=st.nom,need=Math.floor(st.elig/2)+1,pct=Math.round(100*(st.sent||0)/Math.max(1,st.elig)),v=P?P.vote:null;
      return `<p class="ww-do big">🗳️ ${esc(L("voteDo",pName(st,n.t)))}</p><p class="small muted">${esc(L("voteS",need,st.elig))}</p>
        ${P&&P.alive&&mutedK(st)?`<p class="ww-do">${esc(L("mutedMe",mutedK(st)))}</p>`:P&&P.alive?`${P.role==="peace"?`<p class="small">${esc(L("peaceOnly"))}</p>`:P.role==="hothead"&&me.i!==n.t?`<p class="small">${esc(L("hotOnly"))}</p>`:""}<div class="ww-vb">${P.role==="peace"?"":`<button type="button" class="ww-vote y${v===true?" on":""}" data-vote="1" aria-pressed="${v===true}">${esc(L("yes"))}</button>`}${P.role==="hothead"&&me.i!==n.t?"":`<button type="button" class="ww-vote n${v===false?" on":""}" data-vote="0" aria-pressed="${v===false}">${esc(L("no"))}</button>`}</div>`:""}
        <div class="ww-sent"><b>${esc(L("sent",st.sent||0,st.elig))}</b><div class="ww-bar"><i style="--w:${pct}%"></i></div><p class="small muted">🔒 ${esc(L("scrNoVote"))}</p></div>`}
    case "vres":return voteResHTML(st);
    case "last":return `${voteResHTML(st)}<p class="ww-do big">🕯️ ${esc(L("lastDo",pName(st,st.lastI)))}</p>${shootHTML(st)}`;
    case "shoot":return `${newsHTML(st)}<p class="ww-do">⏳ ${esc(L("shootWait"))}</p>${shootHTML(st)}`;
    case "end":return revealHTML(st);
  }return ""}
function voteResHTML(st){const v=st.vr;if(!v)return "";const T=Math.max(1,v.elig),bar=(n,c)=>`<div class="ww-bar ${c}"><i style="--w:${Math.round(100*n/T)}%"></i></div>`;
  return `<div class="ww-vres"><p class="ww-do big">${v.royal?esc(L("royalRes",pName(st,v.t))):v.saved?esc(L("savedRes",pName(st,v.t))):v.out>=0?"🔨 "+esc(L("outRes",pName(st,v.t))):"🛡️ "+esc(L("safeRes",pName(st,v.t)))}</p>
    <div class="ww-vrow"><span>${esc(L("vYes"))}</span>${bar(v.yes,"y")}<b>${v.yes}</b></div><div class="ww-vrow"><span>${esc(L("vNo"))}</span>${bar(v.no,"n")}<b>${v.no}</b></div><div class="ww-vrow"><span>${esc(L("vAbs"))}</span>${bar(v.abs,"a")}<b>${v.abs}</b></div></div>`}
// กลางคืน: ทุกจอหน้าตาเหมือนกัน (หัวข้อ + แผงภารกิจ + ดาว) · บทที่ไม่ตื่นแตะดาว
function nightHTML(st){const P=st.priv,me=st.me||{},head=`<p class="ww-do">🌙 ${esc(L("nightDo"))}</p>`;
  if(watchOnly())return `<p class="ww-do big">${esc(L("nightScr"))}</p>`;
  if(!P||!P.alive)return `${head}<p class="small muted">👻 ${esc(L("deadDo"))}</p>`;
  const nm=i=>pName(st,i),t=P.task;let task="";
  if(t==="wolf"){const pk=P.pack.filter(p=>p.alive),mine=(P.pack.find(p=>p.i===me.i)||{}).pick||[],packSet=new Set(P.pack.map(p=>p.i));
    const key=p=>(p.pick||[]).slice().sort((a,b)=>a-b).join(),agree=pk.length&&pk.every(p=>key(p)===key(pk[0]))&&(pk[0].pick||[]).length===P.need;
    task=`<p class="ww-do">🐺 <b>${esc(L("wolfDo",P.need))}</b></p><p class="ww-agree ${agree?"ok":""}" role="status">${esc(agree?L("wolfOk"):L("wolfNo"))}</p>
      ${pickGrid(st,{data:"wolf",on:i=>mine.includes(i),dis:i=>packSet.has(i)?L("packmate"):"",tags:i=>{const by=pk.filter(p=>(p.pick||[]).includes(i));return by.length?`<span class="ww-wt">${by.map(p=>`🐺 ${esc(nm(p.i))}`).join(" ")}</span>`:""}})}`}
  else if(t==="guard")task=`<p class="ww-do">🛡️ <b>${esc(L("guardDo"))}</b></p>${pickGrid(st,{data:"guard",dis:i=>i===me.i?L("selfNo"):i===P.guardLast?L("lastNo"):""})}`;
  else if(t==="peek")task=`<p class="ww-do">🔮 <b>${esc(L("seerDo"))}</b></p>${pickGrid(st,{data:"seer",dis:i=>i===me.i?L("selfNo"):""})}`;
  else if(t==="wolfsick")task=`<p class="ww-do">🤒 <b>${esc(L("wolfSick"))}</b></p>`;
  else if(t==="use"){const k=P.use,em=R(P.role).em;
    if(k==="rabble")task=`<p class="ww-do">${em} <b>${esc(L("useDo").rabble)}</b></p><button class="btn block" type="button" id="ww-rabble">${esc(L("rabbleBtn"))}</button>`;
    else if(k==="bully")task=`<p class="ww-do">${em} <b>${esc(L("useDo").bully(P.bullyN))}</b> <span class="small muted">${esc(L("pickN",S.sel.length,P.bullyN))}</span></p>${pickGrid(st,{data:"bsel",on:i=>S.sel.includes(i),dis:i=>i===me.i?L("selfNo"):""})}<button class="btn block" type="button" id="ww-bully"${S.sel.length===P.bullyN?"":" disabled"}>${esc(L("bullyBtn"))}</button>`;
    else task=`<p class="ww-do">${em} <b>${esc(L("useDo")[k])}</b></p>${pickGrid(st,{data:"use",dis:i=>i===me.i&&k!=="charm"?L("selfNo"):k==="exile"&&i===P.exLast?L("lastNo"):k==="recruit"&&P.fans&&P.fans.includes(i)?L("fanTag"):""})}`}
  else if(t==="cupid")task=`<p class="ww-do">💘 <b>${esc(L("cupidDo"))}</b> <span class="small muted">${esc(L("pick2",S.sel.length))}</span></p>${pickGrid(st,{data:"csel",on:i=>S.sel.includes(i)})}<button class="btn block" type="button" id="ww-cupid"${S.sel.length===2?"":" disabled"}>💘 ${esc(L("cupidBtn"))}</button>`;
  else if(t==="witch"){const v=P.vic||[];
    task=S.poison?`<p class="ww-do">💜 <b>${esc(L("poisonDo"))}</b></p>${pickGrid(st,{data:"poison",dis:i=>i===me.i?L("selfNo"):""})}<button class="btn ghost" type="button" id="ww-unpoison">${esc(L("cancel"))}</button>`
      :`<p class="ww-do">🧪 <b>${esc(v.length?L("witchDo"):L("witchNone"))}</b>${v.length?" "+v.map(i=>`<span class="chip">${esc(nm(i))}</span>`).join(" "):""}</p>
        <div class="row ww-wb">${v.map(i=>`<button class="btn" type="button" data-heal="${i}">${esc(L("heal",nm(i)))}</button>`).join("")}<button class="btn ghost" type="button" id="ww-poison">${esc(L("poisonBtn"))}</button></div><p class="small muted">${esc(L("witchSkip"))}</p>`}
  // ผลของสิ่งที่ทำไปแล้วคืนนี้
  let done="";
  if(P.peeks){const x=P.peeks.find(r=>r.n===st.night);if(x)done=`<p class="ww-res ${x.w?"w":"v"}">${esc(x.w?L("isWolf",nm(x.t)):L("notWolf",nm(x.t)))}</p>`}
  if(P.did){const x=P.did,who=Array.isArray(x.t)?x.t.map(nm).join(", "):x.t>=0?nm(x.t):"";done+=`<p class="ww-ok">${esc(L("useDone",x.k,who))}</p>`;
    if(x.k==="aura")done+=`<p class="ww-res v">${esc(L("auraRes",nm(x.t),x.r))}</p>`;if(x.k==="ghost")done+=`<p class="ww-res ${x.r?"w":"v"}">${esc(L("ghostRes",nm(x.t),x.r))}</p>`}
  if(P.role==="guardian"&&P.guard>=0)done=`<p class="ww-ok">${esc(L("guardDone",nm(P.guard)))}</p>`;
  if(P.role==="cupid"&&P.cupid)done=`<p class="ww-ok">${esc(L("cupidDone",nm(P.cupid[0]),nm(P.cupid[1])))}</p>`;
  if(P.role==="witch"&&P.used)done=`<p class="ww-ok">${esc(L("witchDone",P.used.k,nm(P.used.t)))}</p>`;
  const lov=st.ph==="n2"&&st.night===1&&P.lover?`<p class="ww-flag">${esc(L("loverNew"))}</p>`:"";
  return `${head}${lov}${done}${task?`<div class="ww-task">${task}</div>`:""}${t==="wolf"||(t==="witch"&&S.poison)?"":starsHTML(st)}`}
// ---------- เฉลยตอนจบ ----------
function revealHTML(st){const Rv=st.reveal,w=Rv.win,me=st.me||{},mine=me.i>=0?w.seats.includes(me.i):null,conv=new Set(Rv.conv),lov=new Set(Rv.lovers||[]),fan=new Set(Rv.fans||[]),orig=Rv.orig||Rv.roles;
  const nm=i=>pName(st,i),list=a=>a.map(nm).join(", ");
  const tl=Rv.log.map(e=>{const o=[];
    if(e.k==="n"){if(e.cupid)o.push(L("tlCupid",nm(e.cupid.t[0]),nm(e.cupid.t[1])));
      if(e.wolf)o.push(e.wolf.t.length?L("tlWolf",list(e.wolf.by),list(e.wolf.t)):L("tlWolfNo"));
      if(e.guard)o.push(L("tlGuard",nm(e.guard.by),nm(e.guard.t)));(e.seer||[]).forEach(x=>o.push(L("tlSeer",nm(x.by),nm(x.t),x.w)));
      if(e.witch)o.push(L("tlWitch",nm(e.witch.by),e.witch.k,nm(e.witch.t)));
      (e.u||[]).forEach(x=>o.push(L("tlUse",x.k,nm(x.by),Array.isArray(x.t)?x.t.map(nm).join(", "):x.t>=0?nm(x.t):"",x.r)));
      (e.saved||[]).forEach(i=>o.push(L("tlSaved",nm(i))));(e.conv||[]).forEach(i=>o.push(L("tlConv",nm(i))));(e.bleed||[]).forEach(i=>o.push(L("tlBleed",nm(i))));(e.immune||[]).forEach(i=>o.push(L("tlImmune",nm(i))));
      if(e.fever!=null)o.push(L("tlFever",nm(e.fever)));(e.sleep||[]).forEach(x=>o.push(L("tlSleep",nm(x.by),x.y)))}
    else if(e.prince!=null)o.push(L("tlRoyal",nm(e.prince)));
    (e.charmed||[]).forEach(i=>o.push(L("tlCharm",nm(i))));(e.copy||[]).forEach(x=>o.push(L("tlCopy",nm(x.by),RN(x.r))));
    if(e.k==="d")
    (e.noms||[]).forEach(x=>{o.push(L("tlNom",nm(x.by),nm(x.t),x.sec>=0?nm(x.sec):""));if(x.sec>=0&&x.yes!=null)o.push(L("tlVote",x.yes,x.no,x.abs))});
    e.dead.forEach(d=>o.push(L("tlDead",nm(d.i),d.c,d.by!=null?nm(d.by):"")));
    return `<li><b>${esc(e.k==="n"?"🌙 "+L("nightN",e.n):"☀️ "+L("dayN",e.n))}</b><ul>${(o.length?o:[L("tlQuiet")]).map(x=>`<li>${esc(x)}</li>`).join("")}</ul></li>`}).join("");
  const wimg={V:"ww-win-village",W:"ww-win-wolf"}[w.team]||"ww-win-solo";
  return `<div class="ww-win t-${w.team}">${ART_HAS.includes(wimg)?`<img class="ww-winimg" src="${ART}${wimg}.webp?v=${ARTV}" alt="" width="1280" height="720">`:""}<b>${esc(L("win")[w.team])}</b>${mine!=null?`<span>${esc(mine?L("youWin"):L("youLose"))}</span>`:""}</div>
    <div class="ww-sec2"><h4>${esc(L("rolesAll"))}</h4><ul class="ww-rv">${st.players.map((p,i)=>`<li class="${w.seats.includes(i)?"win":""}">${cardHTML(Rv.roles[i],{conv:conv.has(i),dead:!p.alive,lab:1})}<b>${esc(p.name)}${lov.has(i)?" 💞":""}${fan.has(i)?" 🌟":""}</b>${orig[i]!==Rv.roles[i]?`<small class="muted">${esc(L("origWas",RN(orig[i])))}</small>`:""}${w.seats.includes(i)?`<small class="ww-okc">🏆 ${esc(L("winners"))}</small>`:""}</li>`).join("")}</ul></div>
    <div class="ww-sec2"><h4>${esc(L("tlH"))}</h4><ol class="ww-tl">${tl}</ol></div>
    ${me.host?`<div class="row ww-endb"><button class="btn xl" type="button" data-a="lobby">🔁 ${esc(L("againBtn"))}</button></div>`:`<p class="muted">${esc(L("waitNext"))}</p>`}`}
// ---------- ผูกปุ่ม ----------
function bindRoom(st){const Rm=$("v-room"),nm=i=>pName(st,i);
  Rm.querySelectorAll("[data-a]").forEach(b=>b.onclick=async()=>{const a=b.dataset.a;if(a==="abort"&&!(await ask(L("abortQ"))))return;act({act:a},b)});
  const pb=$("ww-peek");if(pb){pb.addEventListener("pointerdown",e=>{e.preventDefault();peek(true)});pb.addEventListener("keydown",e=>{if(e.key===" "||e.key==="Enter"){e.preventDefault();peek(true)}});pb.addEventListener("keyup",()=>peek(false));pb.addEventListener("blur",()=>peek(false));pb.addEventListener("contextmenu",e=>e.preventDefault())}
  Rm.querySelectorAll("[data-wolf]").forEach(b=>b.onclick=()=>{const P=st.priv,i=+b.dataset.wolf,cur=((P.pack.find(p=>p.i===st.me.i)||{}).pick||[]).slice();let t;
    if(cur.includes(i))t=cur.filter(x=>x!==i);else{t=cur.concat(i);if(t.length>P.need)t=t.slice(t.length-P.need)}act({act:"wolf",t},b)});
  Rm.querySelectorAll("[data-guard]").forEach(b=>b.onclick=async()=>{const i=+b.dataset.guard;if(await ask(L("guardQ",nm(i))))act({act:"guard",t:i},b)});
  Rm.querySelectorAll("[data-seer]").forEach(b=>b.onclick=async()=>{const i=+b.dataset.seer;if(await ask(L("seerQ",nm(i))))act({act:"seer",t:i},b)});
  Rm.querySelectorAll("[data-csel]").forEach(b=>b.onclick=()=>{const i=+b.dataset.csel;if(S.sel.includes(i))S.sel=S.sel.filter(x=>x!==i);else{S.sel.push(i);if(S.sel.length>2)S.sel.shift()}S.key="";apply(S.st)});
  if($("ww-cupid"))$("ww-cupid").onclick=async e=>{const [a,b]=S.sel;if(await ask(L("cupidQ",nm(a),nm(b))))act({act:"cupid",t:[a,b]},e.currentTarget)};
  Rm.querySelectorAll("[data-use]").forEach(b=>b.onclick=async()=>{const i=+b.dataset.use,k=st.priv.use;if(await ask(L("useQ",k,nm(i))))act({act:"use",k,t:i},b)});
  Rm.querySelectorAll("[data-bsel]").forEach(b=>b.onclick=()=>{const i=+b.dataset.bsel,n=st.priv.bullyN;if(S.sel.includes(i))S.sel=S.sel.filter(x=>x!==i);else{S.sel.push(i);if(S.sel.length>n)S.sel.shift()}S.key="";apply(S.st)});
  if($("ww-bully"))$("ww-bully").onclick=async e=>{if(await ask(L("useQ","bully",S.sel.map(nm).join(", "))))act({act:"use",k:"bully",t:S.sel.slice()},e.currentTarget)};
  if($("ww-rabble"))$("ww-rabble").onclick=async e=>{if(await ask(L("useQ","rabble","")))act({act:"use",k:"rabble"},e.currentTarget)};
  Rm.querySelectorAll("[data-heal]").forEach(b=>b.onclick=async()=>{const i=+b.dataset.heal;if(await ask(L("healQ",nm(i))))act({act:"witch",k:"heal",t:i},b)});
  if($("ww-poison"))$("ww-poison").onclick=()=>{S.poison=true;S.key="";apply(S.st)};
  if($("ww-unpoison"))$("ww-unpoison").onclick=()=>{S.poison=false;S.key="";apply(S.st)};
  Rm.querySelectorAll("[data-poison]").forEach(b=>b.onclick=async()=>{const i=+b.dataset.poison;if(await ask(L("poisonQ",nm(i))))act({act:"witch",k:"poison",t:i},b)});
  Rm.querySelectorAll("[data-shoot]").forEach(b=>b.onclick=async()=>{const i=+b.dataset.shoot;if(i<0||await ask(L("shootQ",nm(i))))act({act:"shoot",t:i},b)});
  Rm.querySelectorAll("[data-nom]").forEach(b=>b.onclick=async()=>{const i=+b.dataset.nom;if(await ask(L("nomQ",nm(i))))act({act:"nom",t:i},b)});
  Rm.querySelectorAll("[data-vote]").forEach(b=>b.onclick=()=>act({act:"vote",y:b.dataset.vote==="1"},b));
  const sky=$("ww-sky");if(sky)sky.onclick=e=>{const b=e.target.closest("[data-star]");if(!b||!S.stars)return;S.stars.left[+b.dataset.star]=null;b.remove();Sound.play("star");
    if(S.stars.left.every(x=>!x)){S.stars=newStars(S.stars.k,S.stars.done+1);api("/api/ww/act",{code:S.code,pid:S.pid,act:"tap"}).catch(()=>{});S.key="";apply(S.st)}}}
// ===================== หัวเว็บ: ภาษา / เสียง =====================
function i18nStatic(){document.documentElement.lang=UI;document.querySelectorAll("[data-i]").forEach(el=>{el.textContent=L(el.dataset.i)});
  ["th","en"].forEach(l=>{const b=$("lg-"+l);if(b)b.setAttribute("aria-pressed",String(UI===l))});const s=$("snd");if(s){s.textContent=Sound.on?"🔊":"🔇";s.setAttribute("aria-pressed",String(Sound.on));s.setAttribute("aria-label",L("sound"))}}
document.querySelectorAll("[data-lg]").forEach(b=>b.onclick=()=>{UI=b.dataset.lg;store.set("esqLang",UI);i18nStatic();if(S.alive){S.key="";clearTimeout(S.timer);poll()}else if(document.body.dataset.view==="home")renderHome()});
$("snd").onclick=()=>{Sound.toggle();i18nStatic()};
i18nStatic();
{const q=new URLSearchParams(location.search),c=normCode(q.get("room"));if(c.length===6)enterRoom(c,{screen:q.get("screen")==="1"});else renderHome()}
