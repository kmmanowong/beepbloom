// ===================== WHO LIED? · หน้าเกม =====================
// ไม่มีข้อมูลคดีหรือเฉลยในไฟล์นี้: ทุกอย่างมาจาก /api/wl/state ตามสิทธิ์ของผู้เล่นแต่ละคน (WL.view ฝั่งเซิร์ฟเวอร์)
// ต้องมีก่อนหน้า: WLI (ข้อความ) · WL_CHARS (ตัวละครสาธารณะ)
const REMOTE=__REMOTE__,ART="__WLART__",ARTV="__WLARTV__",SITE="__SITE__",COVER="__WLCOVER__",SLUG="/games/who-lied";
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const store={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let UI=store.get("esqLang",null)||((navigator.language||"").toLowerCase().startsWith("th")?"th":"en");
{const q=new URLSearchParams(location.search).get("lang");if(q==="th"||q==="en")UI=q}
const L=(k,...a)=>{const v=(WLI[UI]&&WLI[UI][k])??WLI.th[k];return typeof v==="function"?v(...a):v};
const CHS=new Map(WL_CHARS.map(c=>[c.id,c]));
const jobOf=id=>{const c=CHS.get(id);return c?(UI==="th"&&c.jobTh?c.jobTh:c.job):""};   // อาชีพบนการ์ดเป็นภาษาอังกฤษ · เมนูไทยแสดงคำแปล
const chImg=id=>ART+"ch/"+id+".webp?v="+ARTV, evImg=a=>ART+"ev/"+a+".webp?v="+ARTV;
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
function ask(text){return new Promise(res=>{const o=overlay(`<p class="wl-q">${esc(text)}</p><div class="row wl-qb"><button class="btn ghost" type="button" data-n>${esc(UI==="th"?"ยกเลิก":"Cancel")}</button><button class="btn" type="button" data-y>${esc(UI==="th"?"ยืนยัน":"Confirm")}</button></div>`);
  o.el.querySelector("[data-n]").onclick=()=>{o.close();res(false)};o.el.querySelector("[data-y]").onclick=()=>{o.close();res(true)}})}
// ---------- เสียงสั้น ๆ (WebAudio) ----------
const Sound=(()=>{let on=store.get("esqSound",true)!==false,ctx=null;const ens=()=>{if(!ctx){try{ctx=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return null}}if(ctx.state==="suspended")ctx.resume();return ctx};
  const tone=(f,d,w,v,t)=>{const c=ens();if(!c)return;const t0=c.currentTime+(t||0),o=c.createOscillator(),g=c.createGain();o.type=w||"triangle";o.frequency.value=f;g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(v||.05,t0+.01);g.gain.exponentialRampToValueAtTime(.0001,t0+d);o.connect(g).connect(c.destination);o.start(t0);o.stop(t0+d+.02)};
  const fx={click:()=>tone(660,.05,"triangle",.03),phase:()=>[523,659,784].forEach((f,i)=>tone(f,.14,"triangle",.045,i*.08)),turn:()=>{tone(880,.1);tone(1175,.16,"triangle",.05,.09)},tick:()=>tone(1100,.03,"square",.02),win:()=>[784,988,1175,1568].forEach((f,i)=>tone(f,.18,"triangle",.06,i*.11)),lose:()=>[392,330,262].forEach((f,i)=>tone(f,.22,"sawtooth",.03,i*.14))};
  return {get on(){return on},toggle(){on=!on;store.set("esqSound",on);return on},play(k){if(on&&fx[k])try{fx[k]()}catch(e){}}}})();
// ---------- ห้องที่เคยเข้า: pid ลับต่อรหัสห้อง (รีเฟรช/ปิดแล้วกลับมาเป็นคนเดิม) ----------
const RK="wlRooms";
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
// พื้นหลังตามช่วงเกม: CSS เลือกภาพแนวนอน/แนวตั้งตามสัดส่วนจอจริง (wl_css.css · body[data-bg])
function setBg(n){document.body.dataset.bg=n}
__QR__
// ===================== หน้าแรกของเกม =====================
function renderHome(){stopPoll();S.code="";setURL(null);show("home");setBg("plain");window.scrollTo(0,0);
  const saved=Object.entries(ROOMS.all()).filter(([,x])=>x.pid).sort((a,b)=>b[1].t-a[1].t).slice(0,2),nm=store.get("ddName","");
  $("v-home").innerHTML=`<section class="wl-hero"><img class="wl-cover" src="${COVER}" alt="WHO LIED? ${esc(L("title"))}" width="1280" height="720" fetchpriority="high" decoding="async">
    <div class="wl-ht"><h2>WHO LIED? <span>${UI==="th"?"ใครโกหก?":""}</span></h2><p>${esc(L("tagline"))}</p><ul class="wl-pitch">${L("pitch").map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div></section>
  <div class="wl-homeg">${saved.length?`<section class="card wl-pad wl-resl"><h3>${esc(L("resumeH"))}</h3><ul class="wl-rl">${saved.map(([c,x])=>`<li><div><b>${codeFmt(c)}</b><small class="muted">${esc(x.name||"")}</small></div><button class="btn" type="button" data-res="${c}">${esc(L("resume"))}</button><button class="iconbtn" type="button" data-fg="${c}" aria-label="${esc(L("forget"))}">✕</button></li>`).join("")}</ul></section>`:""}
  <section class="card wl-pad"><h3>${esc(L("joinH"))}</h3><form id="h-join" class="stack" autocomplete="off"><input class="dd-in code" id="h-code" maxlength="7" placeholder="ABC-DEF" autocapitalize="characters" spellcheck="false" aria-label="${esc(L("codeL"))}">
    <input class="dd-in" id="h-name" maxlength="16" placeholder="${esc(L("namePh"))}" value="${esc(nm)}" aria-label="${esc(L("namePh"))}" autocomplete="nickname"><button class="btn block" type="submit">${esc(L("joinBtn"))}</button><p class="msg" id="h-jmsg" role="alert"></p></form></section>
  <section class="card wl-pad"><h3>${esc(L("createH"))}</h3><p class="small muted">${esc(L("createS"))}</p><div class="stack"><input class="dd-in" id="h-hname" maxlength="16" placeholder="${esc(L("namePh"))}" value="${esc(nm)}" aria-label="${esc(L("namePh"))}" autocomplete="nickname">
    <label class="dd-sw wl-sw"><input type="checkbox" id="h-play"${store.get("wlPlay",true)?" checked":""}><span><b>${esc(L("playToo"))}</b><small>${esc(L("playTooS"))}</small></span></label>
    <button class="btn block" id="h-make" type="button">${esc(L("make"))}</button><p class="msg" id="h-msg" role="alert"></p>${REMOTE?"":`<p class="small muted">⚠️ ${esc(L("e").no_api)}</p>`}</div></section></div>
  <section class="card wl-pad"><h3>${esc(L("howH"))}</h3><ol class="wl-steps">${L("how").map((x,i)=>`<li><span class="n">${i+1}</span><span>${esc(x)}</span></li>`).join("")}</ol><p class="small muted">${esc(L("rulesNote"))}</p>
    <div class="wl-chstrip" aria-hidden="true">${WL_CHARS.map(c=>`<img src="${chImg(c.id)}" alt="" width="80" height="108" loading="lazy">`).join("")}</div></section>`;
  $("v-home").querySelectorAll("[data-res]").forEach(b=>b.onclick=()=>enterRoom(b.dataset.res));
  $("v-home").querySelectorAll("[data-fg]").forEach(b=>b.onclick=()=>{ROOMS.del(b.dataset.fg);renderHome()});
  $("h-code").addEventListener("input",e=>{const c=normCode(e.target.value);e.target.value=c.length>3?c.slice(0,3)+"-"+c.slice(3):c});
  $("h-join").onsubmit=e=>{e.preventDefault();const c=normCode($("h-code").value),m=$("h-jmsg");if(c.length!==6){m.textContent=L("joinBad");return}if(ROOMS.get(c)){enterRoom(c);return}
    const n=cleanName($("h-name").value);if(!n){m.textContent=L("needName");$("h-name").focus();return}store.set("ddName",n);doJoin(c,n,m)};
  $("h-make").onclick=async()=>{const b=$("h-make"),m=$("h-msg"),n=cleanName($("h-hname").value);if(!n){m.textContent=L("needName");$("h-hname").focus();return}
    b.disabled=true;m.textContent="";try{store.set("ddName",n);const play=$("h-play").checked;store.set("wlPlay",play);const j=await api("/api/wl/rooms",{name:n,lang:UI,play});ROOMS.put(j.code,{pid:j.pid,name:j.name});enterRoom(j.code)}catch(e){m.textContent=errMsg(e)}finally{b.disabled=false}}}
async function doJoin(code,name,msgEl){try{const sv=ROOMS.get(code);const j=await api("/api/wl/join",{code,name,pid:sv&&sv.pid});ROOMS.put(code,{pid:j.pid,name:j.name});enterRoom(code)}catch(e){if(msgEl)msgEl.textContent=errMsg(e);else toast(errMsg(e))}}
function joinForm(code,msg){stopPoll();show("room");setURL(code);setBg("plain");const nm=store.get("ddName","");
  $("v-room").innerHTML=`<section class="card wl-pad wl-joinc"><small class="eyebrow">${esc(L("roomCode"))}</small><h2 class="wl-code">${codeFmt(code)}</h2>${msg?`<p class="msg">${esc(msg)}</p>`:""}
    <form id="j-form" class="stack"><input class="dd-in" id="j-name" maxlength="16" placeholder="${esc(L("namePh"))}" value="${esc(nm)}" aria-label="${esc(L("namePh"))}" autocomplete="nickname"><button class="btn block" type="submit">${esc(L("joinBtn"))}</button><p class="msg" id="j-msg" role="alert"></p></form>
    <button class="btn ghost block" type="button" id="j-home">${esc(L("home"))}</button></section>`;
  $("j-home").onclick=renderHome;$("j-form").onsubmit=e=>{e.preventDefault();const n=cleanName($("j-name").value);if(!n){$("j-msg").textContent=L("needName");return}store.set("ddName",n);doJoin(code,n,$("j-msg"))}}
// ===================== ห้อง: โพลสถานะ =====================
const S={code:"",pid:null,st:null,off:0,rtt:1e9,timer:0,alive:false,fails:0,key:"",tab:"case",priv:false,sel:[],lastPh:"",lastTurn:-1,wake:null,ui:0,screen:false};
const sn=()=>Date.now()+S.off;
// จอกลาง (?room=CODE&screen=1): ไม่ใช่ผู้เล่น · เห็นเฉพาะข้อมูลสาธารณะ · ไม่นับเป็นคนออนไลน์ในห้อง
const screenLink=c=>roomLink(c)+"&screen=1";
const watchOnly=()=>S.screen||!!(S.st&&S.st.me&&S.st.me.watcher);
function stopPoll(){S.alive=false;clearTimeout(S.timer);releaseWake();document.body.classList.remove("wl-scr")}
async function enterRoom(code,o={}){stopPoll();S.code=code;S.st=null;S.key="";S.sel=[];S.priv=false;S.tab="case";S.screen=!!o.screen;const sv=ROOMS.get(code);S.pid=S.screen?null:(sv&&sv.pid||null);
  show("room");setURL(code,S.screen);document.body.classList.toggle("wl-scr",S.screen);window.scrollTo(0,0);$("v-room").innerHTML=`<div class="empty"><span class="spin" aria-hidden="true"></span>${esc(L("loading"))}</div>`;
  if(S.screen){S.alive=true;poll();return}
  if(!S.pid){try{const j=await apiGet("/api/wl/state",{code,lang:UI});if(j.ph==="locked"){joinForm(code,L("lockedRoom"));return}}catch(e){if(e.code==="not_found"){gone();return}}joinForm(code,"");return}
  S.alive=true;poll()}
function gone(){stopPoll();$("v-room").innerHTML=`<div class="card empty"><b>${esc(L("gone"))}</b><button class="btn" id="g-home" type="button">${esc(L("home"))}</button></div>`;$("g-home").onclick=()=>{ROOMS.del(S.code);renderHome()}}
async function poll(){if(!S.alive)return;const code=S.code,t0=Date.now();
  try{const st=await apiGet("/api/wl/state",S.screen?{code,screen:1,lang:UI}:{code,pid:S.pid,lang:UI});if(!S.alive||S.code!==code)return;const t1=Date.now();
    if(t1-t0<S.rtt+40){S.rtt=Math.min(S.rtt,t1-t0);S.off=st.now-(t0+t1)/2}S.fails=0;net(false);
    if(!S.screen&&(st.ph==="locked"||(st.ph==="lobby"&&!st.me))){ROOMS.del(code);joinForm(code,st.ph==="locked"?L("lockedRoom"):"");return}
    apply(st)}
  catch(e){if(e.code==="not_found"){gone();return}S.fails++;if(S.fails>1)net(true)}
  if(S.alive)S.timer=setTimeout(poll,document.hidden?4000:S.st&&S.st.ph==="lobby"?2000:1300)}
function net(on){const el=$("wl-net");if(el){el.hidden=!on;el.textContent=on?"⚠️ "+L("e").net:""}}
document.addEventListener("visibilitychange",()=>{if(document.hidden){if(S.priv){S.priv=false;S.key=""}}else if(S.alive){clearTimeout(S.timer);poll();wakeIfNeeded()}});
// กันจอดับระหว่างคดี (หลุดเกิน 40 วิ เกมจะหยุดชั่วคราว)
async function wakeIfNeeded(){const st=S.st,need=st&&st.ph!=="lobby"&&st.ph!=="reveal";if(!need){releaseWake();return}if(S.wake||!("wakeLock" in navigator)||document.hidden)return;try{S.wake=await navigator.wakeLock.request("screen");S.wake.addEventListener("release",()=>{S.wake=null})}catch(e){}}
function releaseWake(){try{S.wake&&S.wake.release()}catch(e){}S.wake=null}
async function act(a,btn){if(btn)btn.disabled=true;try{await api("/api/wl/act",Object.assign({code:S.code,pid:S.pid},a));Sound.play("click");clearTimeout(S.timer);await poll();return true}
  catch(e){toast(errMsg(e));return false}finally{if(btn)btn.disabled=false}}
// ===================== วาดหน้าห้อง =====================
function apply(st){const prev=S.st;S.st=st;
  if(prev&&prev.ph!==st.ph){Sound.play(st.ph==="reveal"?(st.reveal&&st.reveal.res.win===(st.priv&&st.priv.role==="inv"?"inv":"cul")?"win":"lose"):"phase");if(st.ph!=="evote")S.sel=[];
    if(st.ph==="private"){S.tab="private"}else if(st.ph==="read"&&S.tab==="case")S.tab="evidence";S.priv=false}
  if(st.spk&&st.me&&st.spk.cur===st.me.i&&S.lastTurn!==st.spk.i){S.lastTurn=st.spk.i;Sound.play("turn")}
  wakeIfNeeded();
  const {now,...rest}=st,key=JSON.stringify(rest)+"|"+S.tab+"|"+S.priv+"|"+S.sel.join()+"|"+UI;
  if(key===S.key){tickTime();return}S.key=key;
  const y=window.scrollY;render();window.scrollTo(0,y);tickTime()}
const bgOf=ph=>({lobby:"lobby",brief:"briefing",private:"briefing",read:"evidence",talk:"discussion",extra:"discussion",vote:"vote",evote:"vote",tie:"vote",reveal:"reveal"})[ph]||"lobby";
const seatName=(st,i)=>{const p=st.players[i];if(!p)return "?";const c=CHS.get(p.ch);return (c?c.name:"?")};
const seatFull=(st,i)=>{const p=st.players[i];return p?`${seatName(st,i)} · ${p.name}`:"?"};
function render(){const st=S.st;setBg(bgOf(st.ph));document.body.dataset.ph=st.ph;
  if(st.ph==="lobby"){if(S.screen){$("v-room").innerHTML=lobbyScreenHTML(st);return}$("v-room").innerHTML=lobbyHTML(st);bindLobby(st);return}
  const tabs=watchOnly()?["case","evidence","players"]:["case","evidence","players","private"];
  if(!tabs.includes(S.tab))S.tab="evidence";
  const handN=st.priv?st.priv.hand.filter(h=>h.st==="private").length:0;
  $("v-room").innerHTML=`${topHTML(st)}${st.paused?pausedHTML(st):""}
  <div class="wl-grid"><section class="wl-act card" id="wl-act" aria-live="polite">${actHTML(st)}</section>
    ${tabs.map(t=>`<section class="wl-tab wl-t-${t}" data-tab="${t}"${S.tab===t?" data-on":""} aria-label="${esc(L("tabs")[t])}">${tabHTML(st,t)}</section>`).join("")}</div>
  <nav class="wl-nav" aria-label="WHO LIED?">${tabs.map(t=>`<button type="button" data-tb="${t}" aria-pressed="${S.tab===t}"><span aria-hidden="true">${{case:"🗂️",evidence:"🔎",players:"👥",private:"🔒"}[t]}</span>${esc(L("tabs")[t])}${t==="evidence"&&handN?`<i class="wl-dot">${handN}</i>`:""}</button>`).join("")}</nav>`;
  bindRoom(st)}
function topHTML(st){const ph=st.ph==="talk"&&st.rnd===3?L("finalTalk"):(L("ph")[st.ph]||"");
  return `<header class="wl-top"><div class="wl-tt"><small>${esc(st.case.code)} · ${esc(st.case.title)}</small><b>${esc(ph)}${st.rnd&&["read","talk"].includes(st.ph)?` <span class="wl-rd">${esc(L("round",st.rnd))}</span>`:""}</b></div>
    ${st.end?`<div class="wl-time" id="wl-time" role="timer" aria-label="timer">--</div>`:""}</header>`}
function tickTime(){const st=S.st,el=$("wl-time");if(st&&el){const ref=st.paused?st.paused.at:sn(),s=Math.max(0,Math.ceil((st.end-ref)/1000));el.textContent=(s>=60?Math.floor(s/60)+":"+String(s%60).padStart(2,"0"):s+L("sec"));el.classList.toggle("low",s<=10&&!st.paused)}
  const sp=$("wl-spkt");if(st&&sp&&st.spk&&st.spk.until){sp.textContent=Math.max(0,Math.ceil((st.spk.until-sn())/1000))+L("sec")}}
setInterval(()=>{if(S.alive&&S.st&&S.st.ph!=="lobby")tickTime()},250);
function pausedHTML(st){const off=st.paused.off.map(i=>seatFull(st,i)).join(", "),host=st.me&&st.me.host;
  return `<div class="wl-pause card" role="alert"><b>⏸️ ${esc(L("paused"))}</b><span>${esc(L("pausedS",off||"…"))}</span>${host?`<div class="row"><button class="btn" type="button" data-a="resume"${st.paused.off.length?" disabled":""}>${esc(L("resume"))}</button><button class="btn ghost" type="button" data-a="abort">${esc(L("abort"))}</button></div>`:""}</div>`}
// ---------- ล็อบบี้ ----------
function lobbyHTML(st){const me=st.me,isHost=me&&me.host,N=st.players.length,mine=me&&me.ch;let qr="";try{qr=qrSVG(roomLink(st.code))}catch(e){}
  const taken=new Map(st.players.filter(p=>p.ch).map(p=>[p.ch,p]));
  const cs=st.catalog,myst=st.caseId==="mystery",cur=myst?{fits:cs.some(c=>c.ready&&c.fits)}:cs.find(c=>c.id===st.caseId)||cs[0],allReady=N>=st.cfg.min&&N<=st.cfg.max&&st.players.every(p=>p.ch&&p.ready);
  return `<div class="wl-lobby"><section class="card wl-pad wl-codec"><div><small class="eyebrow">${esc(L("lobby"))} · ${esc(L("roomCode"))}</small><h2 class="wl-code">${codeFmt(st.code)}</h2>
      <div class="row wl-codeb"><button class="btn ghost sm" type="button" id="l-copy">🔗 ${esc(L("copy"))}</button>${isHost?`<a class="btn ghost sm" id="l-scr" href="${esc(screenLink(st.code))}" target="_blank" rel="noopener">📺 ${esc(L("screenBtn"))}</a>`:""}</div>
      ${isHost?`<p class="small muted">${esc(L("screenS"))}</p>`:""}</div>${qr?`<figure class="wl-qr"><div aria-hidden="true">${qr}</div><figcaption class="small muted">${esc(L("scan"))}</figcaption></figure>`:""}</section>
    ${me&&me.watcher?`<section class="card wl-pad wl-gm"><h3>🎬 ${esc(L("gmYou"))}</h3><p class="small muted">${esc(L("gmS"))}</p></section>`:`
    <section class="card wl-pad"><div class="between"><h3>${esc(L("pickCh"))}</h3><span class="small muted">${N}/${st.cfg.max}</span></div><p class="small muted">${esc(L("pickChS"))}</p>
      <div class="wl-chg">${WL_CHARS.map(c=>{const t=taken.get(c.id),isMe=mine===c.id;return `<button type="button" class="wl-chc${isMe?" me":""}${t&&!isMe?" tk":""}" data-ch="${c.id}"${t&&!isMe?" disabled":""} aria-pressed="${isMe}" aria-label="${esc(c.name+" · "+jobOf(c.id)+(t?" · "+(isMe?L("you"):L("taken")+" "+t.name):""))}">
        <img src="${chImg(c.id)}" alt="" width="150" height="200" loading="lazy">${t?(isMe?`<span class="wl-own">✓ ${esc(L("you"))}</span>`:`<span class="wl-tkb" aria-hidden="true">${esc(L("taken"))}</span><span class="wl-own">${esc(t.name)}</span>`):""}</button>`}).join("")}</div>
      <div class="wl-readyrow"><button class="btn xl block${me&&me.ready?" ghost":""}" type="button" id="l-ready"${mine?"":" disabled"}>${me&&me.ready?"↩ "+esc(L("unready")):"✓ "+esc(L("imReady"))}</button></div></section>`}
    <section class="card wl-pad"><h3>${esc(L("players"))} (${N})</h3>${st.gm?`<p class="small wl-gml">🎬 ${esc(L("gmLabel"))}: <b>${esc(st.gm.name)}</b>${st.gm.on?"":` · ⚠ ${esc(L("offline"))}`}</p>`:""}<ul class="wl-pl">${st.players.map((p,i)=>`<li>${p.ch?`<img src="${chImg(p.ch)}" alt="" width="36" height="48">`:`<span class="wl-noch" aria-hidden="true">?</span>`}
      <span class="nm"><b>${esc(p.name)}</b>${p.ch?`<small>${esc(CHS.get(p.ch).name)} · ${esc(jobOf(p.ch))}</small>`:""}</span>${st.host===i?`<span class="chip">👑 ${esc(L("host"))}</span>`:""}
      <span class="wl-st ${p.ready?"ok":""}">${p.ready?"✓ "+esc(L("ready")):"… "+esc(L("notReady"))}</span>${p.on?"":`<span class="wl-st off">⚠ ${esc(L("offline"))}</span>`}
      ${isHost&&me.i!==i?`<button class="iconbtn" type="button" data-kick="${i}" aria-label="${esc(L("kick")+" "+p.name)}">✕</button>`:""}</li>`).join("")}</ul></section>
    <section class="card wl-pad"><div class="between"><h3>${esc(L("caseH"))}</h3>${isHost?`<button class="btn ghost sm" type="button" id="l-rnd">🎲 ${esc(L("rndCase"))}</button>`:""}</div><div class="wl-cases"><button type="button" class="wl-case wl-myst${myst?" on":""}" data-case="mystery"${isHost?"":" disabled"} aria-pressed="${myst}"><small>???</small><b>❓ ${esc(L("mystT"))}</b><span class="small">${esc(L("mystS"))}</span></button>${cs.map(c=>`<button type="button" class="wl-case${c.id===st.caseId?" on":""}" data-case="${c.id}"${!c.ready||!isHost?" disabled":""} aria-pressed="${c.id===st.caseId}">
        <small>${esc(c.code)}</small><b>${esc(c.title)}</b><span class="small">${c.ready?esc(L("diff",c.diff))+" · "+c.min+"–"+c.max+(UI==="th"?" คน":" players"):"🔒 "+esc(L("soon"))}</span></button>`).join("")}</div>
      ${st.played.includes(st.caseId)?`<p class="small wl-warn">↻ ${esc(L("played"))}</p>`:""}
      ${isHost?`<button class="btn xl block" type="button" id="l-start"${allReady&&cur&&cur.fits?"":" disabled"}>▶ ${esc(L("start"))}</button><p class="small muted">${N<st.cfg.min||N>st.cfg.max?esc(L("needN",st.cfg.min,st.cfg.max)):!allReady?esc(L("needReady")):""}</p>`:`<p class="muted">${esc(L("waitHost"))}</p>`}
      <button class="btn ghost block" type="button" id="l-leave">${esc(L("leave"))}</button></section></div>`}
// จอกลางตอนรอผู้เล่น: รหัสห้อง + QR ขนาดใหญ่ + ตัวละครที่ถูกเลือก (ไม่มีปุ่มกด)
function lobbyScreenHTML(st){let qr="";try{qr=qrSVG(roomLink(st.code))}catch(e){}const N=st.players.length,ready=st.players.filter(p=>p.ch&&p.ready).length;
  const cur=st.catalog.find(c=>c.id===st.caseId),myst=st.caseId==="mystery";
  return `<div class="wl-sl"><section class="card wl-pad wl-slc"><small class="eyebrow">WHO LIED? · ${esc(L("scrJoin"))}</small><h2 class="wl-code big">${codeFmt(st.code)}</h2>
      ${qr?`<div class="wl-qr big" aria-hidden="true"><div>${qr}</div></div>`:""}<p class="wl-sll">${esc(roomLink(st.code).replace(/^https?:\/\//,""))}</p>
      ${cur?`<p class="wl-slcase"><b>${esc(cur.code)} · ${esc(cur.title)}</b> · ${esc(L("diff",cur.diff))}</p>`:myst?`<p class="wl-slcase"><b>❓ ${esc(L("mystT"))}</b> · ${esc(L("mystScr"))}</p>`:""}</section>
    <section class="card wl-pad"><div class="between"><h3>${esc(L("players"))} (${N}/${st.cfg.max})</h3><span class="chip">✓ ${ready}/${N}</span></div>
      ${st.gm?`<p class="small wl-gml">🎬 ${esc(L("gmLabel"))}: <b>${esc(st.gm.name)}</b></p>`:""}
      <div class="wl-slg">${st.players.map(p=>`<div class="wl-slp${p.ready?" ok":""}">${p.ch?`<img src="${chImg(p.ch)}" alt="" width="150" height="200">`:`<span class="wl-noch big" aria-hidden="true">?</span>`}<b>${esc(p.name)}</b><small>${p.ready?"✓ "+esc(L("ready")):"… "+esc(L("notReady"))}</small></div>`).join("")}</div>
      <p class="muted">${esc(L("scrWait",N))}</p></section></div>`}
function bindLobby(st){const R=$("v-room");
  $("l-copy").onclick=async()=>{try{await navigator.clipboard.writeText(roomLink(st.code));toast(L("copied"))}catch(e){toast(L("noCopy"))}};
  R.querySelectorAll("[data-ch]").forEach(b=>b.onclick=()=>act({act:"ch",ch:st.me.ch===b.dataset.ch?null:b.dataset.ch},b));
  if($("l-ready"))$("l-ready").onclick=e=>act({act:"ready",on:!st.me.ready},e.currentTarget);
  R.querySelectorAll("[data-kick]").forEach(b=>b.onclick=()=>act({act:"kick",i:+b.dataset.kick},b));
  R.querySelectorAll("[data-case]").forEach(b=>b.onclick=()=>act({act:"case",cid:b.dataset.case},b));
  if($("l-rnd"))$("l-rnd").onclick=async e=>{if(await act({act:"case",cid:"random"},e.currentTarget)){const c=(S.st.catalog||[]).find(x=>x.id===S.st.caseId);if(c)toast("🎲 "+c.code+" · "+c.title)}};
  if($("l-start"))$("l-start").onclick=e=>act({act:"start"},e.currentTarget);
  $("l-leave").onclick=async e=>{if(st.me.watcher){renderHome();return}if(await act({act:"leave"},e.currentTarget)){ROOMS.del(st.code);renderHome()}}}
// ---------- แผงเฟสปัจจุบัน ----------
function chCard(st,i,extra=""){const p=st.players[i];return `<img src="${chImg(p.ch)}" alt="" width="90" height="120" loading="lazy"><span class="nm"><b>${esc(seatName(st,i))}</b><small>${esc(p.name)}</small></span>${extra}`}
function actHTML(st){const me=st.me||{},isHost=me.host,skip=isHost&&["brief","talk","extra"].includes(st.ph)&&!st.paused?`<button class="btn ghost sm" type="button" data-a="skip">⏭ ${esc(L("skip"))}</button>`:"";
  switch(st.ph){
    case "brief":return `<p class="wl-do">🗂️ ${esc(L("briefDo"))}</p>${skip}`;
    case "private":return `<p class="wl-do">🔒 ${esc(L("privDo"))}</p>`;
    case "read":return `<p class="wl-do">🔎 ${esc(L("readDo"))}</p>${st.notices.map(n=>`<p class="wl-notice">⏳ ${esc(L("notice",L("cat")[n.cat],n.r))}</p>`).join("")}`;
    case "talk":return `<p class="wl-do">💬 ${esc(st.rnd===3?L("finalDo"):L("talkDo"))}</p>${spkHTML(st)}${skip}`;
    case "extra":return `<p class="wl-do">💬 ${esc(L("extraDo"))}</p>${voteRes(st)}${skip}`;
    case "vote":if(watchOnly())return watchVoteHTML(st);return `<p class="wl-do">🗳️ ${st.att===2?"<b>"+esc(L("voteAgain"))+"</b> · ":""}${esc(L("voteDo",st.need))}</p><p class="small muted">${esc(L("sent",st.sent,st.N))}</p>
      <div class="wl-vg">${st.players.map((p,i)=>`<button type="button" class="wl-vc${me.vote===i?" on":""}" data-vote="${i}" aria-pressed="${me.vote===i}">${chCard(st,i,me.vote===i?`<span class="wl-chk">✓ ${esc(L("myPick"))}</span>`:"")}</button>`).join("")}</div>`;
    case "evote":if(watchOnly())return watchVoteHTML(st);return `<p class="wl-do">🧷 ${esc(L("evoteDo"))}</p><div class="wl-accd">${esc(L("accused"))}: <b>${esc(seatFull(st,st.acc))}</b></div><p class="small muted">${esc(L("sent",st.sent,st.N))} · ${esc(L("pick2",S.sel.length))}</p>
      ${me.evote?`<p class="wl-ok">✓ ${esc(L("pairSent"))}: <b>${esc(me.evote.replace("|"," + "))}</b></p>`:""}
      <div class="wl-pick">${st.board.map(e=>`<button type="button" class="wl-pk${S.sel.includes(e.id)?" on":""}" data-pk="${e.id}" aria-pressed="${S.sel.includes(e.id)}"><img src="${evImg(e.asset)}" alt="" width="44" height="44" loading="lazy"><span><b>${e.id}</b> ${esc(e.title)}</span><span class="wl-chk">${S.sel.includes(e.id)?"✓":""}</span></button>`).join("")}</div>
      <button class="btn xl block wl-sticky" type="button" id="wl-sendpair"${S.sel.length===2?"":" disabled"}>${esc(L("submitPair"))}${S.sel.length===2?" ("+S.sel.join(" + ")+")":""}</button>`;
    case "tie":if(watchOnly())return watchVoteHTML(st);return `<p class="wl-do">⚖️ ${esc(L("tieDo"))}</p><p class="small muted">${esc(L("sent",st.sent,st.N))}</p><div class="wl-ties">${st.tie.map(k=>{const [a,b]=k.split("|"),ea=st.board.find(x=>x.id===a),eb=st.board.find(x=>x.id===b);
      return `<button type="button" class="wl-tc${me.tv===k?" on":""}" data-tie="${k}" aria-pressed="${me.tv===k}"><b>${a} + ${b}</b><small>${esc(ea?ea.title:"")} · ${esc(eb?eb.title:"")}</small>${me.tv===k?`<span class="wl-chk">✓ ${esc(L("myPick"))}</span>`:""}</button>`}).join("")}</div>`;
    case "reveal":return revealHTML(st);
  }return ""}
// จอกลาง / ผู้คุมเกม ช่วงโหวต: บอกแค่ว่ากำลังโหวตอะไร ส่งแล้วกี่คน (ไม่เห็นตัวเลือกใคร)
function watchVoteHTML(st){const pct=Math.round(100*(st.sent||0)/st.N);
  const what=st.ph==="vote"?`🗳️ ${st.att===2?"<b>"+esc(L("voteAgain"))+"</b> · ":""}${esc(L("voteDo",st.need))}`:st.ph==="evote"?`🧷 ${esc(L("evoteDo"))}`:`⚖️ ${esc(L("tieDo"))}`;
  return `<p class="wl-do">${what}</p>${st.acc>=0&&st.ph!=="vote"?`<div class="wl-accd">${esc(L("accused"))}: <b>${esc(seatFull(st,st.acc))}</b></div>`:""}
    ${st.ph==="tie"?`<div class="wl-ties">${st.tie.map(k=>`<div class="wl-tc"><b>${esc(k.replace("|"," + "))}</b></div>`).join("")}</div>`:""}
    <div class="wl-sent"><b>${esc(L("sent",st.sent||0,st.N))}</b><div class="wl-bar"><i style="--w:${pct}%"></i></div><p class="small muted">🔒 ${esc(L("scrNoVote"))}</p></div>
    ${st.ph==="vote"?`<div class="wl-vg ro">${st.players.map((p,i)=>`<div class="wl-vc">${chCard(st,i)}</div>`).join("")}</div>`:""}`}
function spkHTML(st){const sp=st.spk;if(!sp)return "";const me=st.me||{};
  if(sp.cur<0)return `<p class="wl-spk free">🗣️ ${esc(L("freeTalk"))}</p>`;
  const mine=sp.cur===me.i;
  return `<div class="wl-spk${mine?" me":""}"><div class="wl-spkc">${chCard(st,sp.cur)}</div><div><small>${esc(mine?L("yourTurn"):L("speaker"))}</small><b id="wl-spkt">--</b>${mine?`<button class="btn sm" type="button" data-a="pass">${esc(L("pass"))} ⏭</button>`:""}</div></div>
    <ol class="wl-spko" aria-label="${esc(L("spkOrder"))}">${sp.order.map((s,k)=>`<li class="${k<sp.i?"done":k===sp.i?"now":""}">${esc(seatName(st,s))}</li>`).join("")}</ol>`}
function voteRes(st){if(!st.vres||!st.vres.length)return "";const v=st.vres[st.vres.length-1];
  return `<div class="wl-vres"><h4>${esc(L("votesH"))}</h4>${v.tally.map((n,i)=>({n,i})).filter(x=>x.n).sort((a,b)=>b.n-a.n).map(x=>`<div class="wl-bar"><span>${esc(seatFull(st,x.i))}</span><i style="--w:${Math.round(100*x.n/st.N)}%"></i><b>${esc(L("votesN",x.n))}</b></div>`).join("")||`<p class="small muted">–</p>`}</div>`}
function revealHTML(st){const R=st.reveal,res=R.res,win=res.win==="inv",me=st.me||{};
  const accRole=res.accused>=0?L("role")[R.roles[res.accused]]:"";
  return `<div class="wl-win ${win?"inv":"cul"}"><b>${win?"🔎 "+esc(L("winInv")):"🎭 "+esc(L("winCul"))}</b>${res.why!=="ok"?`<span>${esc(L("why")[res.why])}</span>`:""}</div>
    <div class="wl-resg">${res.accused>=0?`<div class="wl-resc"><small>${esc(L("resAcc"))}</small><div class="wl-mini">${chCard(st,res.accused)}</div><b class="${res.accRole==="cul"?"ok":"bad"}">${res.accRole==="cul"?esc(L("wasCul")):esc(L("notCul",accRole))}</b></div>`:""}
    ${res.pair?`<div class="wl-resc"><small>${esc(L("resPair"))}</small><b class="wl-pairb">${esc(res.pair.replace("|"," + "))}</b><b class="${res.pairOk?"ok":"bad"}">${res.pairOk?esc(L("pairOk")):esc(L("pairBad"))}</b></div>`:""}</div>
    ${R.note?`<div class="wl-sec"><h4>${esc(L("noteH"))}</h4><p>${esc(R.note)}</p></div>`:""}
    <div class="wl-sec"><h4>${esc(L("ansH"))}</h4>${R.answers.map(a=>`<p><b>${a.pair.join(" + ")}</b> · ${esc(a.why)}</p>`).join("")}</div>
    <div class="wl-sec"><h4>${esc(L("rolesH"))}</h4><ul class="wl-roles">${st.players.map((p,i)=>`<li class="r-${R.roles[i]}"><img src="${chImg(p.ch)}" alt="" width="44" height="58"><div><b>${esc(seatFull(st,i))}</b> <span class="wl-role ${R.roles[i]}">${esc(L("role")[R.roles[i]])}</span><small>“${esc(R.stories[i].claim)}”</small><small><b>${esc(L("secret"))}:</b> ${esc(R.stories[i].secret)}</small></div></li>`).join("")}</ul></div>
    <div class="wl-sec"><h4>${esc(L("truthH"))}</h4><ol class="wl-tl">${R.truth.map(t=>`<li><time>${esc(t.t)}</time><span>${esc(t.s)}</span></li>`).join("")}</ol></div>
    <div class="wl-sec"><h4>${esc(L("herrH"))}</h4>${R.herrings.map(h=>`<p><b>${h.ids.join(", ")}</b> · ${esc(h.s)}</p>`).join("")}</div>
    ${voteRes(st)}${st.ep&&Object.keys(st.ep.tally).length?`<div class="wl-vres"><h4>${esc(L("ph").evote)}</h4>${Object.entries(st.ep.tally).sort((a,b)=>b[1]-a[1]).map(([k,n])=>`<div class="wl-bar"><span>${esc(k.replace("|"," + "))}</span><i style="--w:${Math.round(100*n/st.N)}%"></i><b>${esc(L("votesN",n))}</b></div>`).join("")}</div>`:""}
    ${me.host?`<div class="row wl-endb"><button class="btn xl" type="button" data-a="lobby">🔁 ${esc(L("againBtn"))}</button><button class="btn ghost" type="button" data-a="lobby">${esc(L("backBtn"))}</button></div>`:`<p class="muted">${esc(L("waitNext"))}</p>`}`}
// ---------- แท็บ ----------
function tabHTML(st,t){
  if(t==="case"){const c=st.case;return `<div class="card wl-pad"><h3>${esc(c.code)} · ${esc(c.title)}</h3><p class="wl-brief">${esc(c.brief)}</p><p class="small"><b>${esc(L("victim"))}:</b> ${esc(c.victim)}</p>
    <h4>${esc(L("facts"))}</h4><ul class="wl-facts">${c.facts.map(f=>`<li>${esc(f)}</li>`).join("")}</ul>${c.map?`<h4>${esc(L("mapH"))}</h4>${uiHTML(c.map)}`:""}
    <h4>${esc(L("people"))}</h4><ul class="wl-people">${c.people.map((p,i)=>`<li><img src="${chImg(st.players[i].ch)}" alt="" width="54" height="72" loading="lazy"><div><b>${esc(seatFull(st,i))}</b><small>${esc(jobOf(st.players[i].ch))}</small><small>${esc(L("rel"))}: ${esc(p.rel)}</small><q>${esc(p.claim)}</q><small class="wl-claimtag">💬 ${esc(L("claim"))}</small></div></li>`).join("")}</ul></div>`}
  if(t==="evidence"){const P=st.priv,hand=P?P.hand:[];
    return `${watchOnly()?"":`<div class="card wl-pad"><h3>🔒 ${esc(L("myHand"))}</h3>${hand.length?`<div class="wl-hand">${hand.map(h=>h.st==="delayed"?`<div class="wl-ev delayed"><div class="wl-evi">⏳</div><div><b>${esc(L("roundTag",h.r))} · ${esc(L("catIco")[h.cat])} ${esc(L("cat")[h.cat])}</b><small>${esc(L("delayedS",h.at))}</small></div><span class="wl-stt">⏳ ${esc(L("delayed"))}</span></div>`:evCard(st,h,true)).join("")}</div>`:`<p class="muted small">${esc(L("handEmpty"))}</p>`}</div>`}
    <div class="card wl-pad"><div class="between"><h3>📌 ${esc(L("board"))}</h3><span class="small muted">${st.open?esc(L("allOpen",st.case.total)):esc(L("cnt",st.board.length,st.case.total))}</span></div>
    ${st.notices.map(n=>`<p class="wl-notice">⏳ ${esc(L("notice",L("cat")[n.cat],n.r))}</p>`).join("")}
    ${st.board.length?`<div class="wl-board">${st.board.map(e=>evCard(st,e,false)).join("")}</div>`:`<p class="muted small">${esc(L("boardEmpty"))}</p>`}</div>`}
  if(t==="players")return `<div class="card wl-pad"><h3>👥 ${esc(L("players"))} (${st.N})</h3>${st.gm?`<p class="small wl-gml">🎬 ${esc(L("gmLabel"))}: <b>${esc(st.gm.name)}</b>${st.gm.on?"":` · ⚠ ${esc(L("offline"))}`}</p>`:""}${st.me&&st.me.host&&!S.screen?`<p><a class="btn ghost sm" href="${esc(screenLink(st.code))}" target="_blank" rel="noopener">📺 ${esc(L("screenBtn"))}</a></p>`:""}<ul class="wl-pl big">${st.players.map((p,i)=>{const pubN=st.board.filter(e=>e.by===i).length;
    return `<li><img src="${chImg(p.ch)}" alt="" width="54" height="72" loading="lazy"><span class="nm"><b>${esc(seatName(st,i))}</b><small>${esc(p.name)} · ${esc(jobOf(p.ch))}</small></span>${st.host===i?`<span class="chip">👑</span>`:""}
      <span class="wl-st ${p.on?"ok":"off"}">${p.on?"● "+esc(L("online")):"⚠ "+esc(L("offline"))}</span>${pubN?`<span class="chip">📌 ${pubN}</span>`:""}</li>`}).join("")}</ul></div>`;
  if(t==="private")return privHTML(st);
  return ""}
function evCard(st,e,mine){const status=mine?(e.st==="published"?`<span class="wl-stt pub">📌 ${esc(L("published"))}</span>`:`<span class="wl-stt">🔒 ${esc(L("private"))}</span>`):"";
  const canPub=mine&&e.st==="private"&&["read","talk"].includes(st.ph)&&!st.open&&!st.paused;
  const who=!mine?(e.by!=null?L("by",seatName(st,e.by)):e.holder!=null?L("holder",seatName(st,e.holder)):""):"";
  return `<div class="wl-ev"><button type="button" class="wl-evb" data-ev="${e.id}" aria-label="${esc(e.id+" "+e.title)}"><img class="wl-evi" src="${evImg(e.asset)}" alt="" width="72" height="72" loading="lazy">
    <span class="wl-evt"><small>${e.id} · ${esc(L("catIco")[e.cat])} ${esc(L("cat")[e.cat])} · ${esc(L("roundTag",e.r))}</small><b>${esc(e.title)}</b>${kindTag(e)}<span class="wl-evf">${esc(e.fact)}</span>${e.ui?`<small class="wl-uichip">${esc(L("uiOpen")[e.ui.type]||L("uiOpen").table)} ›</small>`:""}
    ${e.time||e.place?`<small class="wl-evm">${e.time?"🕘 "+esc(e.time):""}${e.place?" · 📍 "+esc(e.place):""}</small>`:""}${who?`<small class="wl-evm">${esc(who)}</small>`:""}</span></button>
    <div class="wl-evx">${status}${canPub?`<button class="btn sm" type="button" data-pub="${e.id}">📌 ${esc(L("publish"))}</button>`:""}</div></div>`}
// ===== แผงข้อมูลของหลักฐาน/คดี (สร้างจากข้อความในข้อมูลคดี ไม่ใช่ภาพ) =====
//   table {cols,rows} · chat {msgs:[{from,at,text}]} · timeline {rows:[{t,text,tag}]} · chain {nodes,edges} · map {nodes:[{id,x,y,label,kind}],edges:[{a,b,label,dash}],note}
function uiHTML(u){if(!u||!u.type)return "";const E=s=>esc(s==null?"":s);
  if(u.type==="table")return `<div class="wl-ui wl-tbl" role="region" tabindex="0"><table>${u.cols?`<thead><tr>${u.cols.map(c=>`<th scope="col">${E(c)}</th>`).join("")}</tr></thead>`:""}<tbody>${(u.rows||[]).map(r=>`<tr>${r.map((c,k)=>k?`<td>${E(c)}</td>`:`<th scope="row">${E(c)}</th>`).join("")}</tr>`).join("")}</tbody></table>${u.note?`<p class="small muted">${E(u.note)}</p>`:""}</div>`;
  if(u.type==="chat")return `<div class="wl-ui wl-chat">${(u.msgs||[]).map(m=>`<div class="wl-msg"><div class="wl-mh"><b>${E(m.from)}</b>${m.at?`<time>${E(m.at)}</time>`:""}</div><p>${E(m.text)}</p></div>`).join("")}${u.note?`<p class="small muted">${E(u.note)}</p>`:""}</div>`;
  if(u.type==="timeline")return `<ol class="wl-ui wl-tline">${(u.rows||[]).map(r=>`<li><time>${E(r.t)}</time><span>${E(r.text)}${r.tag?` <em>${E(r.tag)}</em>`:""}</span></li>`).join("")}</ol>${u.note?`<p class="small muted">${E(u.note)}</p>`:""}`;
  if(u.type==="chain"){const n=u.nodes||[],ed=u.edges||[];return `<div class="wl-ui wl-chain">${n.map((x,k)=>`<span class="wl-node">${E(x)}</span>${k<n.length-1?`<span class="wl-arr" aria-hidden="true">${ed[k]?`<small>${E(ed[k])}</small>`:""}➜</span>`:""}`).join("")}</div>${u.note?`<p class="small muted">${E(u.note)}</p>`:""}`}
  if(u.type==="map"){const W=u.w||100,H=u.h||60,P=new Map((u.nodes||[]).map(n=>[n.id,n]));
    const ed=(u.edges||[]).map(e=>{const a=P.get(e.a),b=P.get(e.b);if(!a||!b)return "";const mx=(a.x+b.x)/2,my=(a.y+b.y)/2;
      return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="wl-me${e.dash?" d":""}${e.hi?" hi":""}"/>${e.label?`<text x="${mx}" y="${my-1.2}" class="wl-ml">${E(e.label)}</text>`:""}`}).join("");
    const nd=(u.nodes||[]).map(n=>{const lab=E(n.label),w=Math.max(12,Math.min(34,String(n.label||"").length*1.9+4));
      return n.kind==="point"?`<circle cx="${n.x}" cy="${n.y}" r="1.6" class="wl-mp${n.hi?" hi":""}"/><text x="${n.x}" y="${n.y+4.4}" class="wl-mt">${lab}</text>`
        :`<rect x="${n.x-w/2}" y="${n.y-4}" width="${w}" height="8" rx="1.6" class="wl-mr${n.hi?" hi":""}"/><text x="${n.x}" y="${n.y+1.2}" class="wl-mt">${lab}</text>`}).join("");
    return `<figure class="wl-ui wl-map"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${E(u.title||u.note||"map")}">${ed}${nd}</svg>${u.note?`<figcaption class="small muted">${E(u.note)}</figcaption>`:""}</figure>`}
  return ""}
function findEv(st,id){return st.board.find(e=>e.id===id)||(st.priv&&st.priv.hand.find(e=>e.id===id))}
// ป้ายชนิดข้อมูล: ข้อเท็จจริงที่ตรวจสอบแล้ว (เป็นจริงเสมอ) · คำกล่าวอ้าง/ข้อความ (ยืนยันได้แค่ว่ามีคนพูดหรือเขียนแบบนี้)
const kindTag=e=>e.kind==="statement"?`<span class="wl-kind st">💬 ${esc(L("kindSt"))}</span>`:`<span class="wl-kind ft">✅ ${esc(L("kindFt"))}</span>`;
function evModal(st,id){const e=findEv(st,id);if(!e)return;const o=overlay(`<div class="wl-evbig"><figure><img src="${evImg(e.asset)}" alt="" width="256" height="256"><figcaption>${esc(L("illus"))}</figcaption></figure><div><small>${e.id} · ${esc(L("catIco")[e.cat])} ${esc(L("cat")[e.cat])} · ${esc(L("roundTag",e.r))}</small><h3>${esc(e.title)}</h3>${kindTag(e)}</div></div>
  <p class="wl-evfull">${esc(e.fact)}</p>${e.ui?uiHTML(e.ui):""}${e.time?`<p>🕘 ${esc(e.time)}</p>`:""}${e.place?`<p>📍 ${esc(e.place)}</p>`:""}<button class="btn block" type="button" data-x>${esc(L("close"))}</button>`,"wl-evsheet");o.el.querySelector("[data-x]").onclick=o.close}
function privHTML(st){const P=st.priv;
  if(!P)return `<div class="card wl-pad"><h3>🔒 ${esc(L("tabs").private)}</h3><p class="muted">${esc(L("privLocked"))}</p></div>`;
  if(!S.priv)return `<div class="card wl-pad"><button type="button" class="wl-reveal" id="wl-show"><span aria-hidden="true">🕵️</span><b>${esc(L("tapReveal"))}</b><small>${esc(L("tapRevealS"))}</small></button></div>`;
  const partner=P.partner!=null&&P.partner>=0?`<div class="wl-partner"><small>${esc(L("partner",P.role))}</small><div class="wl-mini">${chCard(st,P.partner)}</div></div>`:P.role==="cul"?`<p class="small muted">${esc(L("noPartner"))}</p>`:"";
  return `<div class="card wl-pad wl-priv r-${P.role}"><div class="between"><span class="wl-role big ${P.role}">${P.role==="inv"?"🔎":P.role==="cul"?"🎭":"🤝"} ${esc(L("role")[P.role])}</span><button class="btn ghost sm" type="button" id="wl-hide">${esc(L("hide"))}</button></div>
    <p class="wl-rs">${esc(L("roleS")[P.role])}</p>${partner}
    <h4>${esc(L("yourClaim"))}</h4><q class="wl-myclaim">${esc(P.claim)}</q>
    <h4>${esc(L("story"))}</h4><p>${esc(P.story)}</p><h4>${esc(L("secret"))}</h4><p>${esc(P.secret)}</p>
    ${P.tips?`<h4>💡 ${esc(L("tips"))}</h4><p>${esc(P.tips)}</p>`:""}${P.role!=="inv"?`<p class="small muted">${esc(L("lie"))}</p>`:""}
    ${P.delay?dcHTML(st,P.delay):""}</div>`}
function dcHTML(st,d){
  return `<div class="wl-dc"><h4>⏳ ${esc(L("dcH"))}</h4>${d.used?`<p class="small">✓ ${esc(L("dcUsed"))}</p>`:!d.r||st.paused?`<p class="small muted">${esc(L("dcNo"))}</p>`:
    `<p class="small">${esc(L("dcS",d.r))}</p><div class="wl-dcb">${d.cats.map(c=>`<button class="btn sm${c.ok?"":" ghost"}" type="button" data-dc="${c.cat}"${c.ok?"":" disabled"}>${esc(L("catIco")[c.cat])} ${esc(L("cat")[c.cat])}${c.ok?"":" · "+esc(L("dcEmpty"))}</button>`).join("")}</div>`}</div>`}
function bindRoom(st){const R=$("v-room");
  R.querySelectorAll("[data-tb]").forEach(b=>b.onclick=()=>{S.tab=b.dataset.tb;S.priv=false;S.key="";apply(S.st);window.scrollTo({top:0})});
  R.querySelectorAll("[data-a]").forEach(b=>b.onclick=async()=>{const a=b.dataset.a;if(a==="abort"&&!(await ask(L("abortQ"))))return;act({act:a},b)});
  R.querySelectorAll("[data-vote]").forEach(b=>b.onclick=()=>act({act:"vote",t:+b.dataset.vote},b));
  R.querySelectorAll("[data-tie]").forEach(b=>b.onclick=()=>act({act:"tie",k:b.dataset.tie},b));
  R.querySelectorAll("[data-pk]").forEach(b=>b.onclick=()=>{const id=b.dataset.pk;if(S.sel.includes(id))S.sel=S.sel.filter(x=>x!==id);else{S.sel.push(id);if(S.sel.length>2)S.sel.shift()}S.key="";apply(S.st)});
  if($("wl-sendpair"))$("wl-sendpair").onclick=e=>act({act:"evote",pair:S.sel.slice()},e.currentTarget);
  R.querySelectorAll("[data-ev]").forEach(b=>b.onclick=()=>evModal(st,b.dataset.ev));
  R.querySelectorAll("[data-pub]").forEach(b=>b.onclick=async()=>{if(await ask(L("publishQ")))act({act:"publish",eid:b.dataset.pub},b)});
  R.querySelectorAll("[data-dc]").forEach(b=>b.onclick=async()=>{if(await ask(L("dcQ",L("cat")[b.dataset.dc])))if(await act({act:"delay",cat:b.dataset.dc},b))toast(L("dcDone"))});
  if($("wl-show"))$("wl-show").onclick=()=>{S.priv=true;S.key="";apply(S.st)};
  if($("wl-hide"))$("wl-hide").onclick=()=>{S.priv=false;S.key="";apply(S.st)}}
// ===================== หัวเว็บ: ภาษา / เสียง =====================
function i18nStatic(){document.documentElement.lang=UI;document.querySelectorAll("[data-i]").forEach(el=>{el.textContent=L(el.dataset.i)});
  ["th","en"].forEach(l=>{const b=$("lg-"+l);if(b)b.setAttribute("aria-pressed",String(UI===l))});const s=$("snd");if(s){s.textContent=Sound.on?"🔊":"🔇";s.setAttribute("aria-pressed",String(Sound.on));s.setAttribute("aria-label",L("sound"))}}
document.querySelectorAll("[data-lg]").forEach(b=>b.onclick=()=>{UI=b.dataset.lg;store.set("esqLang",UI);i18nStatic();if(S.alive){S.key="";clearTimeout(S.timer);poll()}else if(document.body.dataset.view==="home")renderHome()});
$("snd").onclick=()=>{Sound.toggle();i18nStatic()};
i18nStatic();
{const q=new URLSearchParams(location.search),c=normCode(q.get("room"));if(c.length===6)enterRoom(c,{screen:q.get("screen")==="1"});else renderHome()}
