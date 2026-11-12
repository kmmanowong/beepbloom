// ===================== ROUND PAW PARTY · หน้าเกม (มือถือเครื่องเดียววางกลางวง · เล่นในเครื่องล้วน) =====================
const LINKS={home:"__LINK_HOME__"}, ART="__PCART__", COVER="__PCCOVER__";
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const store={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
let UI=store.get("esqLang",null)||((navigator.language||"").toLowerCase().startsWith("th")?"th":"en");
{const q=new URLSearchParams(location.search).get("lang");if(q==="th"||q==="en")UI=q}
const L=(k,...a)=>{const v=I18N[UI][k]??I18N.th[k];return typeof v==="function"?v(...a):v};
const track=(name,props={})=>{try{window.dispatchEvent(new CustomEvent("beepbloom:analytics",{detail:{game:"round-paw-party",name,...props,t:Date.now()}}))}catch(e){}};
const C=makePCCore();
// นับการเล่นแต่ละโหมด (หน้าแอดมิน) · เกมนี้เล่นในเครื่องล้วน จึงส่งสัญญาณสั้น ๆ ตอนเริ่ม · พรีวิว/ออฟไลน์ = ข้าม
function pcEv(mode){if(!/^https?:$/.test(location.protocol)||/localhost|127\.0\.0\.1|claude|usercontent/.test(location.hostname))return;try{fetch("/api/ev",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({k:"pc:"+mode}),keepalive:true}).catch(()=>{})}catch(e){}}
// ไพ่ Beepbloom ชุดใหม่ทั้งสำรับ (9 พ.ย. 2569): ?v กันเบราว์เซอร์ใช้รูปเก่าในแคช
// PCV = แฮชของภาพทั้งโฟลเดอร์ pc/art (build ใส่ให้) · เปลี่ยนภาพเมื่อไหร่ URL เปลี่ยนเอง เครื่องที่เคยเปิดได้ภาพใหม่ทันที (เดิมใส่วันที่เอง ภาพไพ่เก่าค้างในแคช)
const PCV="__PCV__",cardSrc=code=>ART+"cards/"+code+".webp?v="+PCV, artSrc=n=>ART+n+".webp?v="+PCV;
// ต้นอ่อนบีพบลูม (m1–m10 ท่าทั่วไป · m11 แจ็ค m12 ราชินี m13 ราชา) สุ่มท่าประกอบหน้าต่าง ๆ
const mascImg=(cls,pool)=>{const a=pool||[1,2,3,4,5,6,7,8,9,10];return `<img class="pc-masc ${cls||""}" src="${artSrc("m"+a[Math.floor(Math.random()*a.length)])}" alt="" width="234" height="256" decoding="async" aria-hidden="true">`};
// ---------- เสียงเอฟเฟกต์ (สังเคราะห์) ----------
const Sound=(()=>{let on=store.get("esqSound",true)!==false,ctx=null;
  const ensure=()=>{if(!ctx){try{ctx=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return null}}if(ctx.state==="suspended")ctx.resume();return ctx};
  function tone(f,d,type,vol,when,slide){const c=ensure();if(!c)return;const t0=c.currentTime+(when||0),o=c.createOscillator(),g=c.createGain();o.type=type||"sine";o.frequency.setValueAtTime(f,t0);
    if(slide)o.frequency.exponentialRampToValueAtTime(slide,t0+d);g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(vol||.07,t0+.008);g.gain.exponentialRampToValueAtTime(.0001,t0+d);o.connect(g).connect(c.destination);o.start(t0);o.stop(t0+d+.02)}
  // เสียงลม/แตะไพ่: สัญญาณรบกวนผ่านฟิลเตอร์ · from→to = กวาดความถี่
  let nb=null;function noise(d,vol,when,type,from,to,q){const c=ensure();if(!c)return;if(!nb){nb=c.createBuffer(1,c.sampleRate,c.sampleRate);const x=nb.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=Math.random()*2-1}
    const t0=c.currentTime+(when||0),s=c.createBufferSource(),fl=c.createBiquadFilter(),g=c.createGain();s.buffer=nb;fl.type=type||"bandpass";fl.Q.value=q||1.2;fl.frequency.setValueAtTime(from,t0);if(to)fl.frequency.exponentialRampToValueAtTime(to,t0+d);
    g.gain.setValueAtTime(.0001,t0);g.gain.exponentialRampToValueAtTime(vol,t0+d*.35);g.gain.exponentialRampToValueAtTime(.0001,t0+d);s.connect(fl).connect(g).connect(c.destination);s.start(t0,Math.random()*.5);s.stop(t0+d+.05)}
  const fx={
    // ลุ้นก่อนพลิก: ติ๊กไล่เสียงขึ้นเร็ว ๆ + ลมเบา ๆ
    charge:()=>{[0,1,2,3,4].forEach(i=>tone(520+i*130,.05,"square",.018,i*.042));noise(.24,.05,0,"bandpass",500,2400,1.4)},
    // พลิก: ลมวืด + เสียงไพ่ตบ "ปั้บ"
    whoosh:()=>SFX.play("cardDeal"),
    snap:()=>SFX.play("cardFlip"),
    // เผยไพ่: ไพ่เลข / หน้าไพ่ J Q / เอซ / ราชา
    revNum:()=>{tone(880,.09,"triangle",.05);tone(1320,.12,"triangle",.04,.06)},
    revFace:()=>{[523,659,784].forEach((f,i)=>tone(f,.14,"triangle",.055,i*.07));tone(1047,.3,"sine",.045,.21)},
    revAce:()=>{[1568,1976,2349,2637,3136].forEach((f,i)=>tone(f,.22,"sine",.03,i*.05));noise(.4,.04,0,"highpass",6000,0,.5)},
    revKing:()=>{for(let i=0;i<9;i++)noise(.05,.06+i*.012,i*.035,"bandpass",1800,0,1);[392,523,659,784,1047].forEach((f,i)=>tone(f,.24,"sawtooth",.035,.34+i*.06));tone(98,.5,"sine",.12,.34,49);noise(1,.1,.34,"highpass",5000,0,.5)},
    tick:()=>{tone(1100,.03,"square",.022);noise(.03,.06,0,"highpass",3200,0,.7)},
    flip:()=>{tone(420,.08,"triangle",.05,0,880);tone(1200,.05,"sine",.02,.05)},hit:()=>tone(240,.18,"sawtooth",.035,0,150),pop:()=>{tone(660,.06,"triangle",.05,0,1320);tone(1320,.08,"sine",.03,.04)},
    click:()=>tone(660,.05,"triangle",.035),king:()=>[523,659,784,1047].forEach((f,i)=>tone(f,.16,"triangle",.06,i*.1)),win:()=>[784,988,1175,1568].forEach((f,i)=>tone(f,.16,"triangle",.06,i*.11))};
  return {get on(){return on},toggle(){on=!on;store.set("esqSound",on);if(on){ensure();fx.click()}return on},play(k,...a){if(!on)return;if(fx[k]){try{fx[k]()}catch(e){}}else if(typeof SFX!=="undefined"&&SFX.has(k))SFX.play(k,...a)}}})();
// ---------- ข้อมูลในเครื่อง ----------
const cleanName=s=>[...String(s||"").replace(/[\u0000-\u001f<>]/g,"").replace(/\s+/g," ").trim()].slice(0,16).join("");
let SET=Object.assign({names:[],mode:"sip",game:"deck",theme:"friends",kingToo:true},store.get("pcSet",{}));
// โหมดเนื้อหา 18+: ยืนยันอายุครั้งเดียวต่อเครื่อง
async function themeOk(k){if(!ADULT_TH.includes(k)||store.get("pcAdult",false))return true;const ok=window.BBResult&&BBResult.confirm?await BBResult.confirm({title:L("adultH"),text:L("adultAsk"),ok:L("adultOk"),cancel:L("adultNo"),icon:"🔞"}):confirm(L("adultAsk"));if(ok)store.set("pcAdult",true);return ok}
const themeChips=(cur,id,keys)=>`<div class="pc-tchips" id="${id}" role="radiogroup">${(keys||THEME_KEYS).map(k=>{const x=typeof deckCatLab==="function"?deckCatLab(k):TH(k);return `<button type="button" role="radio" class="pc-tchip" data-th="${k}" aria-checked="${cur===k}" title="${esc(x.s)}">${x.e} ${esc(x.t)}</button>`}).join("")}</div>`;const saveSet=()=>store.set("pcSet",SET);
let HOUSE=store.get("pcRules",{});
let T=store.get("pcTable",null),UNDO=[];const saveT=()=>{if(T)store.set("pcTable",T);else store.del("pcTable")};
const ruleT=r=>L("rules")[r].t, ruleD=r=>(HOUSE[UI]&&HOUSE[UI][r])||L("rules")[r].d;
const pen=(n=1)=>L("P")[T?T.mode:SET.mode](n);
const fill=s=>s.replace(/\{P\}/g,pen(1));
const nm=i=>T.players[i].n;
const pickOne=a=>a[C.rnd(a.length)];
// ---------- UI พื้นฐาน ----------
const VIEWS=["home","setup","play","result","rules","house","king","bomb","hilo","dice","hot","act","tod","chal","nh"];
// โหมดในหน้าเลือกเกม: c = เกมไพ่ · p = เกมปาร์ตี้ (ic = ไพ่ตัวอย่าง หรือ em = อีโมจิ)
const GAMES_UI=[{g:"deck",k:"gDeck",ic:"AS",grp:"c"},{g:"king",k:"gKing",ic:"KS",grp:"c",cls:"king"},{g:"hilo",k:"gHilo",ic:"7H",grp:"c",cls:"hilo"},{g:"bomb",k:"gBomb",em:"💣",grp:"p",cls:"bomb"},{g:"dice",k:"gDice",em:"🎲",grp:"p",cls:"dice"},{g:"hot",k:"gHot",em:"⏱️",grp:"p",cls:"hot"},{g:"act",k:"gAct",art:"dk-act-back",grp:"d",cls:"dk act"},{g:"tod",k:"gTod",art:"dk-tod-back",grp:"d",cls:"dk tod"},{g:"chal",k:"gChal",art:"dk-chal-back",grp:"d",cls:"dk chal"},{g:"nh",k:"gNh",art:"dk-nh-back",grp:"d",cls:"dk nh"}];
// หน้าเลือกโหมดแบบหน้าแรกของเว็บ: ค้นหา + หมวด (ชิป) + ชั้นตามหมวด · การ์ดใช้ไอคอนเดิม (ไพ่ตัวอย่าง / หลังสำรับ / อีโมจิ) แทนภาพปก
const PC_CATS=[["d","🎴","grpDeck"],["c","🃏","grpCards"],["p","🎉","grpParty"]];
const gName=x=>L(x.k)[0].replace(/^\S+\s/,""),gDesc=x=>L(x.k)[1];
const gameIcon=x=>x.art?`<img class="pc-dkimg" src="${artSrc(x.art)}" alt="" width="64" height="90">`:x.ic?`<img src="${cardSrc(x.ic)}" alt="" width="64" height="90">`:`<span class="pc-gem" aria-hidden="true">${x.em}</span>`;
const gameBtn=x=>`<button class="pc-gc${x.cls?" "+x.cls:""}" data-g="${x.g}" type="button"><span class="pc-gcv">${gameIcon(x)}</span><b>${esc(gName(x))}</b><small>${esc(gDesc(x))}</small></button>`;let VIEW="home";
function show(v){VIEW=v;if(v!=="king"&&typeof kdClear==="function")kdClear();VIEWS.forEach(x=>{$("v-"+x).hidden=x!==v});document.body.dataset.view=v;window.scrollTo({top:0,behavior:"auto"});
  // หน้าเล่น (fz): จอกว้างเต็ม · ออกจากหน้าเล่นแล้วออกจากเต็มจอ (ยังจำค่าโหมดโชว์ไว้)
  const fv=FZ_VIEWS.includes(v);document.body.classList.toggle("pc-fzv",fv);fzEnd();if(!fv&&fsEl())fzFs(false);else if(fv)fzApply()}
function go(v){const h="#/"+v;if(location.hash!==h)location.hash=h;else route()}
function route(){const v=(location.hash.match(/^#\/(\w+)/)||[])[1]||"home";
  if(v==="play"&&T&&C.cardsLeft(T)>=0)renderPlay();else if(v==="king")renderKing();else if(v==="bomb")renderBomb();else if(v==="hilo")renderHilo();else if(v==="dice")renderDice();else if(v==="hot")renderHot();else if(["act","tod","chal","nh"].includes(v))renderDeck(v);else if(v==="setup")renderSetup();else if(v==="rules")renderRules();else if(v==="house")renderHouse();else if(v==="result"&&T)renderResult();else renderHome()}
window.addEventListener("hashchange",route);
function toast(t,ms=2200){const el=document.createElement("div");el.className="toast";el.setAttribute("role","status");el.textContent=t;document.body.appendChild(el);setTimeout(()=>el.remove(),ms)}
function overlay(html,o={}){const host=$("ovl");const prev=document.activeElement;host.innerHTML=`<div class="ovl" role="dialog" aria-modal="true"${o.label?` aria-label="${esc(o.label)}"`:""}><div class="sheet"><span class="grab" aria-hidden="true"></span>${html}</div></div>`;
  const sh=host.querySelector(".sheet"),bg=host.querySelector(".ovl");document.body.classList.add("modal");
  const k=e=>{if(e.key==="Escape")close()};document.addEventListener("keydown",k);bg.addEventListener("click",e=>{if(e.target===bg)close()});
  let closed=false;function close(){if(closed)return;closed=true;document.removeEventListener("keydown",k);host.innerHTML="";document.body.classList.remove("modal");try{prev&&prev.focus({preventScroll:true})}catch(e){}}
  setTimeout(()=>{const f=sh.querySelector("button,input");f&&f.focus({preventScroll:true})},30);return {close,el:sh}}
// ---------- โฟกัสไพ่ (fz · 10 พ.ย. 2569): ไพ่ใหญ่ตามความสูงจอ · ข้อความบนไพ่ · แตะไพ่ = ทำต่อ · แถบไอคอนล่าง · โหมดโชว์เต็มจอ · ซูมไพ่ตอนเปิด ----------
const FZ_VIEWS=["play","king","bomb","hilo","dice","hot","act","tod","chal","nh"];
const noIc=s=>String(s||"").replace(/^[^\p{L}\p{N}]+\s*/u,"").replace(/\s*[›▶➜]+$/u,"");
// หัวจอ: ชื่อคนที่ถึงตาตัวใหญ่ + ข้อมูลรองตัวเล็ก (o.w / o.s = id ของชื่อ / ข้อมูลรอง · o.x = ต่อท้าย)
const fzHead=(who,sub,o={})=>`<header class="fz-head"><b class="fz-who"${o.w?` id="${o.w}"`:""}>${esc(who)}</b><small class="fz-sub"${o.s?` id="${o.s}"`:""}>${esc(sub||"")}</small>${o.x||""}</header>`;
// ปุ่มไอคอน: t = ชื่อปุ่ม (aria-label) · pri = ปุ่มหลักมีข้อความ · lab = ข้อความสั้นบนปุ่ม
const fzBtn=x=>`<button class="fz-ib${x.pri?" pri":""}${x.cls?" "+x.cls:""}"${x.id?` id="${x.id}"`:""} type="button" aria-label="${esc(noIc(x.t))}" title="${esc(x.tip||noIc(x.t))}"${x.dis?" disabled":""}${x.hid?" hidden":""}${x.attr||""}><span class="fz-ic" aria-hidden="true">${x.ic}</span>${x.pri||x.lab?`<span class="fz-il">${esc(x.lab||noIc(x.t))}</span>`:""}</button>`;
const fzBar=items=>`<nav class="fz-bar" aria-label="${esc(L("fzBar"))}">${items.filter(Boolean).map(fzBtn).join("")}${fzBtn({ic:"⛶",t:L("fzShow"),cls:"fz-shw",attr:` data-fz="show" aria-pressed="${FZ.on}"`})}</nav>`;
const fzLive=t=>`<p class="sr-only" aria-live="polite">${esc(t)}</p>`;
const fzHint=t=>`<span class="fz-hint">👆 ${esc(noIc(t))}</span>`;
// แตะ/Enter/Space = ทำต่อ (ข้ามระหว่างซูม)
function fzTap(el,fn){if(!el)return;el.onclick=e=>{if(FZZ)return;fn(e)};el.onkeydown=e=>{if((e.key==="Enter"||e.key===" ")&&e.target===el){e.preventDefault();if(!FZZ)fn(e)}}}
// โหมดโชว์: ซ่อนทุกอย่างเหลือไพ่ + ชื่อคนที่ถึงตา · ใช้ Fullscreen API ถ้ามี + คลาส pc-show สำรอง · จำต่อเครื่อง (pcShow)
const FZ={on:!!store.get("pcShow",false),fs:false,pk:0};
const fsEl=()=>document.fullscreenElement||document.webkitFullscreenElement;
function fzApply(){document.body.classList.toggle("pc-show",FZ.on);if(!FZ.on)document.body.classList.remove("fz-peek");document.querySelectorAll('[data-fz="show"]').forEach(x=>x.setAttribute("aria-pressed",String(FZ.on)))}
function fzFs(on){const d=document.documentElement;try{if(on&&!fsEl()){const f=d.requestFullscreen||d.webkitRequestFullscreen;if(!f)return;FZ.fs=true;const r=f.call(d,{navigationUI:"hide"});if(r&&r.catch)r.catch(()=>{FZ.fs=false})}
  else if(!on&&fsEl()){FZ.fs=false;const x=document.exitFullscreen||document.webkitExitFullscreen;const r=x&&x.call(document);if(r&&r.catch)r.catch(()=>{})}}catch(e){FZ.fs=false}}
function fzSet(on){FZ.on=!!on;store.set("pcShow",FZ.on);fzApply();fzFs(FZ.on);if(FZ.on)toast(L("fzHint"),2800);fzResize()}
function fzPeek(){clearTimeout(FZ.pk);document.body.classList.add("fz-peek");FZ.pk=setTimeout(()=>document.body.classList.remove("fz-peek"),5000)}
document.addEventListener("click",e=>{const t=e.target;if(!t||!t.closest)return;if(t.closest('[data-fz="show"]')){fzSet(!FZ.on);return}
  if(!FZ.on||!document.body.classList.contains("pc-fzv")||FZZ||t.closest("button,input,a,label,[role=button],.fz-tray,.ovl,.fz-bar"))return;
  const m=Math.max(44,Math.min(innerWidth,innerHeight)*.14),x=e.clientX,y=e.clientY;
  if(x<m||y<m||innerWidth-x<m||innerHeight-y<m||t.classList.contains("fz")||t.classList.contains("fz-stage")||t.classList.contains("view"))fzPeek()});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&FZ.on&&!document.body.classList.contains("modal")&&!FZZ)fzSet(false);else if(e.key==="Escape"&&FZZ)fzEnd()});
const fsChg=()=>{if(!fsEl()&&FZ.fs){FZ.fs=false;if(FZ.on)fzSet(false)}};document.addEventListener("fullscreenchange",fsChg);document.addEventListener("webkitfullscreenchange",fsChg);
// ซูมไพ่ตอนเปิด: โคลนไพ่ลอยขึ้นกลางจอใหญ่ ~1.4 วิ แล้วกลับที่เดิม (ตัวจริงซ่อนไว้ระหว่างนั้น) · แตะ = ข้าม · ลดการเคลื่อนไหว = ไม่ซูม
let FZZ=null;
function fzFocus(els,o={}){fzEnd();if(reducedMotion())return null;els=[].concat(els).filter(e=>e&&e.isConnected);if(!els.length)return null;
  // กลางจอ = กลางของพื้นที่ที่มองเห็นจริง (visualViewport) · มือถือบางรุ่น innerWidth กว้างกว่าจอจริงเมื่อมีของล้นนิดเดียว → ไพ่ที่ซูมเยื้องขวา (11 พ.ย. 2569)
  const vv=window.visualViewport,W=vv?vv.width:document.documentElement.clientWidth,H=vv?vv.height:innerHeight,ox=vv?vv.offsetLeft:0,oy=vv?vv.offsetTop:0,rs=els.map(e=>e.getBoundingClientRect());if(rs.some(r=>r.width<20||r.height<20))return null;
  const n=els.length,gap=Math.round(Math.min(W,H)*.03),sw=rs.reduce((a,r)=>a+r.width,0),mh=Math.max(...rs.map(r=>r.height));
  const s=Math.min(H*.86/mh,(W*.9-gap*(n-1))/sw,o.max||2.6);if(s<1.1)return null;
  const ms=o.ms||1400,lay=document.createElement("div");lay.className="fz-layer";lay.setAttribute("aria-hidden","true");lay.innerHTML=`<i class="fz-dim" style="animation-duration:${ms}ms"></i>`;let x=ox+(W-(sw*s+gap*(n-1)))/2;
  els.forEach((e,i)=>{const r=rs[i],c=e.cloneNode(true),cx=x+r.width*s/2;x+=r.width*s+gap;c.removeAttribute("id");c.querySelectorAll("[id]").forEach(z=>z.removeAttribute("id"));c.querySelectorAll("[aria-live]").forEach(z=>z.removeAttribute("aria-live"));
    // o.fix: ชิ้นในที่ขนาดขึ้นกับกรอบแม่ (เช่น ลูกเต๋า) ล็อกขนาดจริงไว้ในโคลน
    if(o.fix){const a=e.querySelectorAll(o.fix),b=c.querySelectorAll(o.fix);a.forEach((z,k)=>{const q=z.getBoundingClientRect(),y=b[k];if(y){y.style.width=q.width+"px";y.style.height=q.height+"px";y.style.fontSize=getComputedStyle(z).fontSize}})}
    c.classList.add("fz-clone");Object.assign(c.style,{position:"fixed",left:r.left+"px",top:r.top+"px",width:r.width+"px",height:r.height+"px",margin:"0",animationDuration:ms+"ms"});
    c.style.setProperty("--zx",Math.round(cx-(r.left+r.width/2))+"px");c.style.setProperty("--zy",Math.round(oy+H/2-(r.top+r.height/2))+"px");c.style.setProperty("--zs",s.toFixed(3));lay.appendChild(c);e.classList.add("fz-hide")});
  document.body.appendChild(lay);lay.onclick=fzEnd;FZZ={lay,els,t:setTimeout(fzEnd,ms)};return lay}
function fzEnd(){if(!FZZ)return;const z=FZZ;FZZ=null;clearTimeout(z.t);z.lay.remove();z.els.forEach(e=>e.classList.remove("fz-hide"))}
// ไพ่หลายใบ (เกม King): หาจำนวนคอลัมน์ที่ไพ่ใหญ่สุดในพื้นที่ (--kw = ความกว้างไพ่)
function fitGrid(g,n,ar=5/7){if(!g||!n)return;const W=g.clientWidth,H=g.clientHeight;if(!W||!H)return;const gap=Math.max(8,Math.round(Math.min(W,H)*.03));let best=0;
  for(let c=1;c<=n;c++){const r=Math.ceil(n/c),w=Math.min((W-gap*(c-1))/c,((H-gap*(r-1))/r-12)*ar);if(w>best)best=w}
  g.style.setProperty("--kw",Math.max(56,Math.floor(best))+"px");g.style.setProperty("--kg",gap+"px")}
function fzResize(){if(VIEW==="king"){const g=$("k-grid");if(g)fitGrid(g,g.children.length)}}
{let rt=0;window.addEventListener("resize",()=>{clearTimeout(rt);rt=setTimeout(fzResize,80)})}
// ---------- หน้าแรก ----------
function renderHome(){show("home");const live=T&&C.cardsLeft(T)>0;
  $("v-home").innerHTML=`<section class="pc-hero"><img class="gcover" src="${COVER}" alt="ROUND PAW PARTY" width="1280" height="720" fetchpriority="high" decoding="async">
    <div class="pc-ht"><h2>${esc(L("title"))}</h2><p class="muted">${esc(L("tagline"))}</p></div>
    ${live?`<div class="pc-cta"><button class="btn xl block" id="h-cont" type="button">▶ ${esc(L("cont"))} · ${esc(L("left",C.cardsLeft(T)))}</button></div>`:""}</section>
  <section class="pc-pick" aria-labelledby="pc-pickh"><h2 class="pc-pickh" id="pc-pickh">${esc(L("pickH"))}</h2>
    <div class="pc-finder"><label class="pc-search"><span class="ic" aria-hidden="true">🔍</span><input id="pc-q" type="search" enterkeyhint="search" autocomplete="off" placeholder="${esc(L("findPh"))}" aria-label="${esc(L("findA"))}" value="${esc(PQ)}"></label>
      <div class="pc-chips" role="group" aria-label="${esc(L("pickH"))}">${[["all","",L("catAll"),GAMES_UI.length],...PC_CATS.map(([k,e,t])=>[k,e,L(t),GAMES_UI.filter(g=>g.grp===k).length])].map(([k,e,t,n])=>`<button type="button" data-cat="${k}" aria-pressed="${PCAT===k}">${e?`<span aria-hidden="true">${e}</span> `:""}${esc(t)} <small>(${n})</small></button>`).join("")}</div></div>
    <div class="pc-shelves" id="pc-shelves" aria-live="polite"></div></section>
  <section class="card pc-how"><div class="pc-howh"><img src="${artSrc("mascot-nopoint")}" alt="" width="84" height="90"><h3>${esc(L("howH"))}</h3></div><ol>${L("how").map(x=>`<li>${esc(x)}</li>`).join("")}</ol></section>
  <p class="pc-care">🥤 ${esc(L("care"))}</p>`;
  const c=$("h-cont");if(c)c.onclick=()=>go("play");
  const setCat=k=>{PCAT=k;try{sessionStorage.setItem("pcCat",k)}catch(e){}$("v-home").querySelectorAll("[data-cat]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.cat===k)));drawShelves()};
  $("v-home").querySelectorAll(".pc-chips [data-cat]").forEach(b=>b.onclick=()=>{Sound.play("click");setCat(b.dataset.cat)});
  const q=$("pc-q");q.oninput=()=>{PQ=q.value;drawShelves()};
  // ชั้นเกม: ค้นหา → ผลรวมทุกหมวด · ทั้งหมด → ทุกชั้น (มีปุ่มดูทั้งหมด) · เลือกหมวด → ชั้นเดียว
  function drawShelves(){const box=$("pc-shelves"),s=PQ.trim().toLowerCase();let html;
    if(s){const hit=GAMES_UI.filter(x=>(gName(x)+" "+gDesc(x)+" "+L(x.k)[0]).toLowerCase().includes(s));
      html=hit.length?`<div class="pc-grid">${hit.map(gameBtn).join("")}</div>`:`<p class="pc-none">${esc(L("noFind"))}</p>`}
    else html=PC_CATS.filter(([k])=>PCAT==="all"||PCAT===k).map(([k,e,t])=>{const gs=GAMES_UI.filter(g=>g.grp===k);
      return `<div class="pc-shelf"><div class="pc-shh"><h3><span aria-hidden="true">${e}</span> ${esc(L(t))}</h3>${PCAT==="all"?`<button type="button" class="pc-more" data-cat="${k}">${esc(L("seeAll",gs.length))} →</button>`:""}</div><div class="pc-grid">${gs.map(gameBtn).join("")}</div></div>`}).join("");
    box.innerHTML=html;
    box.querySelectorAll(".pc-more").forEach(b=>b.onclick=()=>{Sound.play("click");setCat(b.dataset.cat);$("pc-pickh").scrollIntoView({behavior:reducedMotion()?"auto":"smooth",block:"start"})});
    box.querySelectorAll("[data-g]").forEach(b=>b.onclick=()=>{const g=b.dataset.g;SET.game=g;saveSet();const live={bomb:BM,hilo:HL,dice:DC,hot:HT}[g]||(DKS&&DKS.g===g);go(live?g:"setup")})}
  drawShelves()}
let PCAT=(()=>{try{const v=sessionStorage.getItem("pcCat");return ["all","d","c","p"].includes(v)?v:"all"}catch(e){return "all"}})(),PQ="";
// ปุ่มกติกาแต่ละใบ / กติกาบ้าน: ใช้กับไพ่มือกลมเท่านั้น จึงอยู่ในหน้าตั้งวงและหน้าเล่นของไพ่มือกลม (ไม่อยู่หน้าแรก)
const rulesRow=p=>`<div class="pc-row pc-rrow"><button class="btn ghost" id="${p}-rules" type="button">📖 ${esc(L("rulesBtn"))}</button><button class="btn ghost" id="${p}-house" type="button">📝 ${esc(L("houseBtn"))}</button></div>`;
const bindRules=p=>{const a=$(p+"-rules"),b=$(p+"-house");if(a)a.onclick=()=>go("rules");if(b)b.onclick=()=>go("house")};
// ---------- ตั้งวง ----------
function renderSetup(){show("setup");const KM=SET.game==="king",MIN=KM?3:2,DG=DECK_GAMES.includes(SET.game),CT=()=>DG?deckCat(SET.game):SET.theme;if(CT()==="school"&&SET.mode==="sip")SET.mode="pts";while(SET.names.length<MIN)SET.names.push("");
  const draw=()=>{$("v-setup").innerHTML=`<div class="phead pc-mhead">${mascImg("", KM?[13]:null)}<h2>${(GAMES_UI.find(x=>x.g===SET.game)||{}).em||(KM?"👑":"🃏")} ${esc(L("setupH"))} · ${esc(L((GAMES_UI.find(x=>x.g===SET.game)||GAMES_UI[0]).k)[0].replace(/^\S+\s/,""))}</h2><p class="muted small">${esc(L("setupS"))}</p></div>
    <section class="card stack pc-names"><ol class="pc-plist">${SET.names.map((n,i)=>`<li><span class="pc-seat" aria-hidden="true">${i+1}</span><input type="text" maxlength="16" value="${esc(n)}" data-i="${i}" placeholder="${esc(L("pName"))} ${i+1}" aria-label="${esc(L("pName"))} ${i+1}" autocomplete="off" enterkeyhint="next">
      ${i?`<button class="iconbtn sm" type="button" data-up="${i}" aria-label="${esc(L("up"))}">↑</button>`:`<span class="pc-sp"></span>`}<button class="iconbtn sm" type="button" data-rm="${i}" aria-label="${esc(L("remove"))}"${SET.names.length<=MIN?" disabled":""}>✕</button></li>`).join("")}</ol>
      ${SET.names.length<12?`<button class="btn ghost block" id="s-add" type="button">${esc(L("addP"))}</button>`:""}</section>
    <section class="card stack"><h3>${esc(L("themeH"))}</h3>${themeChips(CT(),"s-th",DG?deckCatsFor(SET.game):null)}<p class="small muted">${esc((DG?deckCatLab(CT()):TH(CT())).s)}${ADULT_TH.includes(CT())?" · "+esc(L("consent")):""}</p></section>
    ${KM?`<section class="card stack"><label class="pc-sw"><input type="checkbox" id="s-ktoo"${SET.kingToo?" checked":""}><span><b>${esc(L("kToo"))}</b><small>${esc(L("kTooS"))}</small></span></label></section><p class="pc-care small">🤫 ${esc(L("kSecret"))}</p>`:""}<section class="card stack"${KM?" hidden":""}><h3>${esc(L("modeH"))}</h3><div class="pc-modes" role="radiogroup">${Object.entries(L("modes")).filter(([k])=>!(CT()==="school"&&k==="sip")).map(([k,[t,s]])=>`<button type="button" role="radio" class="pc-mode" data-m="${k}" aria-checked="${SET.mode===k}"><b>${esc(t)}</b><small>${esc(s)}</small></button>`).join("")}</div></section>
    ${SET.game==="deck"?rulesRow("s"):""}
    <p class="pc-care small">${esc(L("care"))}</p>
    <div class="pc-row"><button class="btn ghost" id="s-back" type="button">← ${esc(L("hubBack").replace("← ",""))}</button><button class="btn xl" id="s-go" type="button">${esc((L("goG")||{})[SET.game]||L("go"))}</button></div>`;
    bindRules("s");
    const sync=()=>$("v-setup").querySelectorAll("input[data-i]").forEach(x=>SET.names[+x.dataset.i]=x.value);
    $("v-setup").querySelectorAll("input[data-i]").forEach(x=>{x.oninput=()=>{SET.names[+x.dataset.i]=x.value;saveSet()};x.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();const n=$("v-setup").querySelector(`input[data-i="${+x.dataset.i+1}"]`);n?n.focus():$("s-add")&&$("s-add").click()}}});
    $("v-setup").querySelectorAll("[data-rm]").forEach(b=>b.onclick=()=>{sync();SET.names.splice(+b.dataset.rm,1);saveSet();draw()});
    $("v-setup").querySelectorAll("[data-up]").forEach(b=>b.onclick=()=>{sync();const i=+b.dataset.up;[SET.names[i-1],SET.names[i]]=[SET.names[i],SET.names[i-1]];saveSet();draw()});
    $("v-setup").querySelectorAll("[data-m]").forEach(b=>b.onclick=()=>{SET.mode=b.dataset.m;saveSet();Sound.play("click");draw()});
    $("v-setup").querySelectorAll("[data-th]").forEach(b=>b.onclick=async()=>{sync();const k=b.dataset.th;if(!await themeOk(k))return;if(DG)SET.dtheme=k;else SET.theme=k;if(k==="school"&&SET.mode==="sip")SET.mode="pts";saveSet();Sound.play("click");draw()});
    const kt=$("s-ktoo");if(kt)kt.onchange=()=>{SET.kingToo=kt.checked;saveSet()};
    const add=$("s-add");if(add)add.onclick=()=>{sync();SET.names.push("");saveSet();draw();const ins=$("v-setup").querySelectorAll("input[data-i]");ins[ins.length-1].focus()};
    $("s-back").onclick=()=>go("home");
    $("s-go").onclick=()=>{sync();const names=SET.names.map(cleanName).filter(Boolean);if(names.length<MIN){toast(KM?L("kNeed3"):L("needP"));return}
      if(new Set(names.map(x=>x.toLowerCase())).size!==names.length){toast(L("dupName"));return}
      SET.names=names;saveSet();pcEv(KM?"king":["bomb","hilo","dice","hot",...DECK_GAMES].includes(SET.game)?SET.game:"deck");if(["bomb","hilo","dice","hot",...DECK_GAMES].includes(SET.game)){startMini(SET.game,names);return}if(KM){KG=newKing(names,{theme:SET.theme,kingToo:SET.kingToo});saveK();track("king_start",{n:names.length});go("king");return}T=C.newTable(names,SET.mode);T.theme=SET.theme;UNDO=[];saveT();track("table_start",{n:names.length,mode:SET.mode});go("play")}};
  draw()}
// ---------- โต๊ะไพ่ ----------
function statusHTML(){const s=[];if(T.buddy)s.push(L("stBuddy",nm(T.buddy[0]),nm(T.buddy[1])));if(T.queen!=null)s.push(L("stQueen",nm(T.queen)));
  if(T.kN>0&&T.kN<4)s.push(L("stKing",L("kSentence",...T.king)));return s.map(x=>`<span class="chip pc-st">${esc(x)}</span>`).join("")}
function playersHTML(){const d=T.cur?T.cur.drawer:T.turn;return T.players.map((p,i)=>`<li class="${i===d?"cur":""}${T.cur&&T.cur.hit.includes(i)?" hit":""}"><b>${esc(p.n)}</b><span>${p.p}</span></li>`).join("")}
function renderPlay(){if(!T){go("setup");return}show("play");
  // โฟกัสไพ่: ชื่อคนเปิด → ไพ่ใหญ่ (กติกาวางบนไพ่) → ช่องเลือกคน (ถ้าต้องเลือก) → แถบไอคอน → คะแนน
  $("v-play").innerHTML=`<div class="fz fz-one" id="p-fz">${fzHead("","",{w:"p-turn",s:"p-left",x:`<div class="pc-status" id="p-st" aria-live="polite"></div>`})}
  <div class="fz-stage pc-stage"><div class="fz-cw" id="p-cw"><button class="pc-card" id="p-card" type="button" aria-label="${esc(L("tapFlip"))}"><span class="pc-in"><img class="pc-f pc-back" src="${cardSrc("back")}" alt="" width="400" height="560"><img class="pc-f pc-front" id="p-front" alt="" width="400" height="560"></span></button><div class="fz-ov" id="p-plate" aria-live="polite"></div></div></div>
  <div class="fz-tray" id="p-rule" aria-live="polite"></div>
  ${fzBar([{id:"p-x",ic:"←",t:L("exit"),lab:L("backPc"),cls:"fz-back"},{id:"p-undo",ic:"↶",t:L("undo")},{id:"p-point",ic:"☝️",t:L("pointBtn"),pri:1,cls:"alt"},{id:"p-queen",ic:"🤐",t:L("queenBtn"),hid:1},{id:"p-rules",ic:"📖",t:L("rulesBtn")},{id:"p-house",ic:"📝",t:L("houseBtn")}])}
  <div class="fz-more"><ol class="pc-board" id="p-board"></ol></div></div>`;
  bindRules("p");
  {const nx=T.deck[T.pos];if(nx){const im=new Image();im.src=cardSrc(nx)}}   // โหลดไพ่ใบถัดไปไว้ก่อน (เปิดแล้วไม่ว่าง)
  // แตะไพ่: ยังไม่เปิด = เปิด · ทำเสร็จแล้ว = ใบต่อไป · ภารกิจ/K ใบสุดท้าย = ทำแล้ว · ต้องเลือกคน = ไปที่ช่องเลือก
  $("p-x").onclick=endAsk;$("p-undo").onclick=undo;
  $("p-card").onclick=()=>{if(FZZ||FLIPPING)return;const c=T.cur;if(!c){doFlip();return}
    if(c.done){Sound.play("click");if(!C.next(T)){saveT();finish();return}saveT();paint();return}
    const b=$("p-rule").querySelector("#r-done,#r-kdone");if(b){b.click();return}const f=$("p-rule").querySelector("input,button");if(f){f.focus();const tr=$("p-rule");tr.classList.remove("nudge");void tr.offsetWidth;tr.classList.add("nudge")}};
  $("p-point").onclick=()=>pickSheet(L("pointAsk"),i=>{const h=C.penalty(T,i);saveT();Sound.play("hit");toast(hitText(h));paint()});
  $("p-queen").onclick=()=>pickSheet(L("queenAsk"),i=>{const h=C.penalty(T,i);saveT();Sound.play("hit");toast(hitText(h));paint()},T.queen);
  paint()}
const hitText=(h,n=1)=>h.length===T.players.length&&h.length>2?L("gotAll",pen(n)):h.map(i=>L("got",nm(i),pen(n))).join(" · ");
function paint(){if(VIEW!=="play")return;const c=T.cur,d=c?c.drawer:T.turn;
  $("p-turn").textContent=L("turnOf",nm(d));$("p-left").textContent=L("left",C.cardsLeft(T))+" · "+L("kingsLeft",C.kingsLeft(T));
  $("p-st").innerHTML=statusHTML();$("p-board").innerHTML=playersHTML();$("p-undo").disabled=!UNDO.length;$("p-queen").hidden=T.queen==null;
  const card=$("p-card");card.classList.toggle("up",!!c);if(c)$("p-front").src=cardSrc(c.code);
  const act=!c?L("tapFlip"):c.done?(C.cardsLeft(T)?L("next"):L("sumH")):c.act==="dare"||(c.act==="king"&&c.k>=4)?L("dareDone"):"";
  card.setAttribute("aria-label",act?noIc(act):ruleT(c.rank)+" · "+fill(ruleD(c.rank)));
  $("p-plate").innerHTML=(c?plateHTML(c):"")+(act?fzHint(act):"");
  $("p-rule").innerHTML=c&&!c.done?ruleHTML(c):"";$("p-fz").classList.toggle("tray-on",!!(c&&!c.done));if(c)bindRule(c)}
// กติกาของไพ่ใบนี้ วางบนหน้าไพ่ (ตัวใหญ่ตามขนาดไพ่) · หมวด/ภารกิจ/ประโยค K/ผลที่โดน อยู่บนไพ่ด้วย
function plateHTML(c){const r=c.rank;let x="",res="";
  if(c.act==="cat"&&c.cat)x=`<span class="fz-big"><small>${esc(L("catH"))}</small>${esc(c.cat)}</span>`;
  if(c.act==="dare"&&c.dare)x=`<span class="fz-big"><small>${esc(L("dareH"))} · ${esc(nm(c.drawer))}</small>${esc(c.dare)}</span>`;
  if(c.act==="king"&&!(c.done&&c.k>=4))x=c.k<4?`<span class="fz-mid">📜 ${esc(L("kSentence",...T.king.map((y,i)=>!c.done&&i===c.k-1?"___":y)))}</span>`:`<span class="fz-big king"><small>${esc(L("kFinal"))} ${esc(nm(c.drawer))}</small>${esc(L("kSentence",...T.king))}</span>`;
  if(c.done){res=c.msg||"";if(c.act==="queen")res=L("stQueen",nm(c.drawer));if(c.act==="buddy"&&T.buddy)res=L("stBuddy",nm(T.buddy[0]),nm(T.buddy[1]))}
  const d=fill(ruleD(r)),long=d.length+(x?60:0)>110;
  return `<div class="fz-pl${long?" long":""}"><span class="fz-ph"><b class="pc-rk">${esc(r)}</b>${cupImg(r)}<b class="fz-pt">${esc(ruleT(r))}</b></span><span class="fz-pd">${esc(d)}</span>${x}${res?`<span class="fz-res">${esc(res)}</span>`:""}</div>`}
// พลิกไพ่: ลุ้น (ยก + สั่น) → พลิก (ลมวืด + ตบไพ่) → เผย (แสงวาบ + ประกายสีตามดอก + เสียงตามแต้ม)
let FLIPPING=false;
const FX_COL={H:["#ff7aa8","#ffe0ea"],D:["#ffc84d","#fff3c2"],C:["#c9a2ff","#f3ebff"],S:["#72bcff","#d4f6ff"]};
function burst(c,host){const st=host||document.querySelector(".pc-stage");if(!st||reducedMotion())return;const big=["A","J","Q","K"].includes(c.rank),col=big?["#ffe066","#fffbe6"]:FX_COL[C.suitOf(c.code)];
  const b=document.createElement("div");b.className="pc-burst"+(big?" big":"");b.style.setProperty("--c1",col[0]);b.style.setProperty("--c2",col[1]);
  const n=big?18:11;for(let i=0;i<n;i++){const p=document.createElement("i"),a=(i/n)*Math.PI*2+Math.random()*.4,d=(big?150:110)+Math.random()*60;p.style.setProperty("--x",Math.round(Math.cos(a)*d)+"px");p.style.setProperty("--y",Math.round(Math.sin(a)*d)+"px");p.style.setProperty("--s",(.6+Math.random()*.9).toFixed(2));p.style.animationDelay=Math.round(Math.random()*80)+"ms";b.appendChild(p)}
  st.appendChild(b);setTimeout(()=>b.remove(),1100)}
const reducedMotion=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
function doFlip(){if(FLIPPING)return;if(C.cardsLeft(T)<=0){finish();return}
  const card=$("p-card"),rm=reducedMotion();FLIPPING=true;
  if(!rm){card.classList.add("charge");Sound.play("charge")}
  setTimeout(()=>{if(VIEW!=="play"){FLIPPING=false;return}card.classList.remove("charge");doFlipNow();const pr=$("p-rule");if(pr&&!rm){pr.classList.add("rin");setTimeout(()=>pr.classList.remove("rin"),1000)}
    const c=T.cur;if(!c){FLIPPING=false;return}const big=["A","J","Q","K"].includes(c.rank);
    // ซูมไพ่ขึ้นกลางจอระหว่างพลิก (ประกายวาบตามไปอยู่กลางจอด้วย)
    const lay=fzFocus($("p-cw"),{ms:1500});
    Sound.play("whoosh");setTimeout(()=>{Sound.play("snap");burst(c,lay&&lay.isConnected?lay:null);card.classList.add(big?"boom":"pop")},rm?0:300);
    setTimeout(()=>{Sound.play(c.rank==="K"?"revKing":c.rank==="A"?"revAce":big?"revFace":"revNum");if(c.hit.length)setTimeout(()=>Sound.play("hit"),c.rank==="K"?650:260)},rm?0:380);
    setTimeout(()=>{card.classList.remove("pop","boom");FLIPPING=false},rm?50:900)},rm?0:260)}
function doFlipNow(){UNDO.push(JSON.stringify(T));if(UNDO.length>30)UNDO.shift();
  const c=C.flip(T);
  if(["self","left","right","all"].includes(c.act)){const h=C.resolve(T);c.msg=hitText(h)}
  const TT=TH(T.theme);if(c.act==="cat"){c.cat=pickOne(TT.cats)}if(c.act==="dare"){c.dare=pickOne(TT.dares)}
  saveT();track("card",{r:c.rank});const nx=T.deck[T.pos];if(nx){const im=new Image();im.src=cardSrc(nx)}paint()}
const chips=(sel,ex)=>`<div class="pc-pick">${T.players.map((p,i)=>i===ex?"":`<button type="button" class="pc-pch" data-p="${i}" aria-pressed="${sel.includes(i)}">${esc(p.n)}</button>`).join("")}</div>`;
// แก้วประจำกติกา (เฉพาะโหมดจิบ · ไอคอนจาก window.BB_ICONS) · Q K ไม่มีการจิบโดยตรง
const CUP={A:"cup-tilt",2:"cup-hand",3:"cup-trio",4:"cup-bounce",5:"cup-cheers",6:"cup-sparkle",7:"cup-spill",8:"cup-buddy",9:"cup-stack",10:"cup-stars",J:"cup-ice"};
const cupImg=r=>{const u=T&&T.mode==="sip"&&CUP[r]&&window.BB_ICONS&&window.BB_ICONS[CUP[r]];return u?`<img class="pc-cup" src="${u}" alt="" width="96" height="96" draggable="false">`:""};
// ช่องตอบของไพ่ใบนี้ (เลือกคน · สุ่มหมวดใหม่ · ทำ/ไม่ทำภารกิจ · แต่งประโยค K) · ข้อความกติกาอยู่บนไพ่แล้ว (plateHTML)
function ruleHTML(c){let body="";
  switch(c.act){
    case "pick1":case "buddy":body=`<p class="fz-q">${esc(L("pickOne"))}</p>${chips([],c.drawer)}`;break;
    case "pick2":body=`<p class="fz-q">${esc(L("pickTwo"))}</p>${chips(c.sel||[],c.drawer)}`;break;
    case "loser":body=`<p class="fz-q">${esc(L("pickLoser"))}</p>${chips([],-1)}<button class="btn ghost block" id="r-none" type="button">${esc(L("nobody"))}</button>`;break;
    case "cat":body=`<p class="fz-q">${esc(L("pickLoser"))}</p>${chips([],-1)}<div class="pc-row"><button class="btn ghost" id="r-reroll" type="button">🎲 ${esc(L("reroll"))}</button><button class="btn ghost" id="r-none" type="button">${esc(L("nobody"))}</button></div>`;break;
    case "dare":body=`<div class="pc-row"><button class="btn" id="r-done" type="button">${esc(L("dareDone"))}</button><button class="btn ghost" id="r-skip" type="button">${esc(L("dareSkip"))}</button></div>`;break;
    case "king":if(c.k<4){const q=[L("kWhat"),L("kWhere"),L("kTimes")][c.k-1];body=`<label class="pc-kq fz-q" for="r-kin"><b>K ${c.k}/4 · ${esc(q)}</b></label><div class="pc-krow"><input id="r-kin" type="text" maxlength="40" autocomplete="off" enterkeyhint="done"><button class="btn ghost sm" id="r-ksug" type="button">🎲 ${esc(L("kSuggest"))}</button></div><button class="btn block" id="r-ksave" type="button">${esc(L("kSave"))}</button>`}
      else body=`<button class="btn block" id="r-kdone" type="button">${esc(L("dareDone"))}</button>`;break}
  return body}
function settle(o){const c=T.cur,h=C.resolve(T,o);if(h.length){c.msg=hitText(h,c.act==="dare"?2:1);Sound.play("hit")}else Sound.play("pop");
  if(c.act==="king"&&c.k===4){T.kN=4}saveT();paint()}
function bindRule(c){const q=s=>$("p-rule").querySelector(s);
  const nx=q("#r-next");if(nx){nx.onclick=()=>{Sound.play("click");if(!C.next(T)){saveT();finish();return}saveT();paint()};return}
  $("p-rule").querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>{const i=+b.dataset.p;
    if(c.act==="pick2"){c.sel=c.sel||[];c.sel=c.sel.includes(i)?c.sel.filter(x=>x!==i):c.sel.concat(i);if(c.sel.length>=Math.min(2,T.players.length-1)){settle({pick:c.sel})}else paint();return}
    if(c.act==="pick1"||c.act==="buddy")settle({pick:[i]});else settle({loser:i})});
  const none=q("#r-none");if(none)none.onclick=()=>settle({loser:null});
  const rr=q("#r-reroll");if(rr)rr.onclick=()=>{c.cat=pickOne(TH(T.theme).cats.filter(x=>x!==c.cat));saveT();paint()};
  const dn=q("#r-done");if(dn)dn.onclick=()=>settle({});const sk=q("#r-skip");if(sk)sk.onclick=()=>settle({skip:true});
  const kin=q("#r-kin");if(kin){const sug=[TH(T.theme).kWhat,TH(T.theme).kWhere,L("kTimesS")][c.k-1];q("#r-ksug").onclick=()=>{kin.value=pickOne(sug)};
    const save=()=>{const v=[...String(kin.value).replace(/[\u0000-\u001f<>]/g,"").replace(/\s+/g," ").trim()].slice(0,40).join("")||pickOne(sug);settle({part:v})};q("#r-ksave").onclick=save;kin.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();save()}}}
  const kd=q("#r-kdone");if(kd)kd.onclick=()=>{T.king=["","",""];T.kN=4;settle({})}}
function pickSheet(title,fn,ex){const ov=overlay(`<h2>${esc(title)}</h2><div class="pc-pick">${T.players.map((p,i)=>i===ex?"":`<button type="button" class="pc-pch" data-p="${i}">${esc(p.n)}</button>`).join("")}</div><button class="btn ghost block" type="button" data-c>${esc(L("close"))}</button>`,{label:title});
  ov.el.querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>{ov.close();fn(+b.dataset.p)});ov.el.querySelector("[data-c]").onclick=()=>ov.close()}
function undo(){const s=UNDO.pop();if(!s)return;T=JSON.parse(s);saveT();toast(L("undone"));paint()}
async function endAsk(){const ok=window.BBResult&&BBResult.confirm?await BBResult.confirm({title:L("exit")+"?",text:L("exitAsk"),ok:L("exitOk"),icon:"🃏"}):confirm(L("exitAsk"));if(ok)finish()}
function finish(){track("table_end",{flips:T.flips});go("result")}
// ---------- เกม King: สุ่ม King · เลขลับ · King สั่งแล้วเปิดไพ่ ----------
const NUMC=k=>["AH","2H","3H","4H","5H","6H","7H","8H","9H","10H","JH","QH"][k-1];   // เลข 1–12 ใช้ไพ่ดอกโพแดง A–Q
let KG=store.get("pcKing",null);const saveK=()=>{if(KG)store.set("pcKing",KG);else store.del("pcKing")};
function dealKing(K){const N=K.names.length;let k;do{k=C.rnd(N)}while(N>3&&k===K.king&&K.round>0);
  const others=K.names.map((_,i)=>i).filter(i=>K.kingToo||i!==k);   // King โดนด้วย: King ได้เลขลับเหมือนคนอื่น (ไม่รู้ว่าเลขไหน)
  // สับเลขลับ (เดิมบรรทัดนี้ต่อท้ายคอมเมนต์ข้างบนจนไม่ทำงาน: เลขเรียงตามลำดับชื่อทุกรอบ)
  for(let i=others.length-1;i>0;i--){const j=C.rnd(i+1);[others[i],others[j]]=[others[j],others[i]]}
  Object.assign(K,{king:k,nums:others,sel:[],open:[],revealed:false,idea:"",sugs:null,ideasOpen:false,round:K.round+1,draw:true});K.stats.k[k]++}
function newKing(names,o={}){const K={names,round:0,king:-1,nums:[],sel:[],open:[],revealed:false,idea:"",theme:o.theme||"friends",kingToo:!!o.kingToo,stats:{k:names.map(()=>0),p:names.map(()=>0)}};dealKing(K);return K}
function renderKing(){if(!KG){go("setup");return}show("king");const K=KG,kn=K.names[K.king];if(K.draw){renderKingDraw();return}$("v-king").classList.remove("pc-drawing");
  const cards=K.nums.map((p,i)=>{const sel=K.sel.includes(i),op=K.open.includes(i);return `<button type="button" class="pc-card kc${sel?" sel":""}${op?" up done":""}" data-k="${i}" aria-pressed="${sel}" aria-label="${esc(L("kNum",i+1))}${op?" · "+esc(K.names[p]):""}"${K.revealed?" disabled":""}>
    <span class="pc-in"><img class="pc-f pc-back" src="${cardSrc("back")}" alt="" width="400" height="560"><img class="pc-f pc-front" src="${cardSrc(NUMC(i+1))}" alt="" width="400" height="560"></span><span class="pc-knum">${i+1}</span>${op?`<span class="pc-kname">${esc(K.names[p])}${p===K.king?" 👑":""}</span>`:""}</button>`}).join("");
  const ans=K.revealed?K.sel.slice().sort((a,b)=>a-b).map(i=>L("kIs2",L("kNum",i+1),K.names[K.nums[i]]+(K.nums[i]===K.king?" 👑":""))).join(" · "):"",selfHit=K.revealed&&K.sel.some(i=>K.nums[i]===K.king);
  // โฟกัสไพ่: ชื่อ King ตัวใหญ่ · คำสั่ง/เฉลยวางเป็นป้ายบนกระดาน · ไพ่เลขขยายเต็มพื้นที่ (fitGrid) · ปุ่มหลัก (เปิดไพ่/รอบต่อไป) อยู่ในแถบล่าง
  const banner=K.revealed?`<b>${esc(ans)}</b><span>${esc(L("kMust"))}</span>${selfHit?`<span class="pc-kselfhit">👑 ${esc(L("kSelfHit"))}</span>`:""}`:K.idea?`<b>💡 ${esc(K.idea)}</b><span>${esc(L("kPick"))}</span>`:`<span>${esc(L("kHow"))}</span>`;
  $("v-king").innerHTML=`<div class="fz fz-multi" id="k-fz">${fzHead("👑 "+L("kIs",kn),L("kH")+" · "+L("kRound",K.round))}
  <div class="fz-stage"><div class="fz-banner${K.revealed?" ans":K.idea?" idea":""}" aria-live="polite">${banner}</div><div class="pc-kgrid" id="k-grid">${cards}</div></div>
  ${fzBar([{id:"k-x",ic:"←",t:L("exit"),lab:L("backPc"),cls:"fz-back"},K.revealed?null:{id:"k-idea",ic:"💡",t:L("kIdea")},K.revealed&&K.open.length<K.nums.length?{id:"k-rest",ic:"🂠",t:L("kRest"),lab:L("kRest")}:null,
    K.revealed?{id:"k-next",ic:"👑",t:L("kNext"),lab:L("kNextS"),pri:1}:{id:"k-open",ic:"🃏",t:L("kOpen"),lab:L("kOpenS"),pri:1,dis:!K.sel.length}])}
  <div class="fz-more"><ol class="pc-board pc-kstat">${K.names.map((nm2,i)=>`<li class="${i===K.king?"cur":""}"><b>${esc(nm2)}</b><span title="${esc(L("kKings"))}">👑${K.stats.k[i]}</span><span title="${esc(L("kPicked"))}">🎯${K.stats.p[i]}</span></li>`).join("")}</ol></div></div>`;
  fitGrid($("k-grid"),K.nums.length);requestAnimationFrame(()=>fitGrid($("k-grid"),K.nums.length));
  $("k-x").onclick=async()=>{const ok=window.BBResult&&BBResult.confirm?await BBResult.confirm({title:L("exit")+"?",text:L("exitAsk"),ok:L("exitOk"),icon:"👑"}):confirm(L("exitAsk"));if(ok){KG=null;saveK();go("home")}};
  $("k-grid").querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>{if(K.revealed||FZZ)return;const i=+b.dataset.k;K.sel=K.sel.includes(i)?K.sel.filter(x=>x!==i):K.sel.concat(i);saveK();Sound.play("click");
    b.classList.toggle("sel",K.sel.includes(i));b.setAttribute("aria-pressed",String(K.sel.includes(i)));const o=$("k-open");if(o)o.disabled=!K.sel.length});
  // ไอเดียคำสั่ง: เปิดเป็นแผ่นด้านล่าง (เดิมเป็นกล่องในหน้า)
  const id=$("k-idea");if(id)id.onclick=()=>{if(!K.sugs)K.sugs=kingSugs(K);saveK();Sound.play("pop");kingIdeas(K)};
  const op=$("k-open");if(op)op.onclick=()=>{if(!K.sel.length){toast(L("kNeedPick"));return}flipKing(K.sel)};
  const rs=$("k-rest");if(rs)rs.onclick=()=>flipKing(K.nums.map((_,i)=>i).filter(i=>!K.open.includes(i)),true);
  const nx=$("k-next");if(nx)nx.onclick=()=>{dealKing(K);saveK();Sound.play("revKing");renderKing()}}
// คำสั่งแนะนำ 3 ข้อตามโหมดเนื้อหา · เติมเลขจริงให้ · ข้อที่พูดถึง King ใช้เมื่อเปิด King โดนด้วย
function kingSugs(K){const nums=K.nums.map((_,i)=>i+1),pool=TH(K.theme||"friends").kIdeas,out=[],used=new Set();
  for(let g=0;g<40&&out.length<3;g++){const tpl=pickOne(pool);if(used.has(tpl))continue;used.add(tpl);const a=pickOne(nums),b=pickOne(nums.filter(x=>x!==a));
    const sel=[a].concat(tpl.includes("{b}")?[b]:[]).map(x=>x-1);out.push({t:tpl.replace(/\{a\}/g,a).replace(/\{b\}/g,b),sel})}return out}
function kingIdeas(K){const ov=overlay(`<h2>${esc(L("kIdeasH"))}</h2><div class="pc-ideas" id="ki-body"></div>`,{label:L("kIdeasH")});
  const draw=()=>{const b=ov.el.querySelector("#ki-body");if(!b)return;
    b.innerHTML=`${themeChips(K.theme||"friends","k-th")}<p class="small muted">${esc(L("kUseS"))}${ADULT_TH.includes(K.theme)?" · "+esc(L("consent")):""}</p><div class="pc-ilist">${(K.sugs||[]).map((x,j)=>`<button type="button" class="pc-isug" data-s="${j}">${esc(x.t)}</button>`).join("")}</div><div class="pc-row"><button class="btn ghost" id="k-reroll" type="button">${esc(L("kReroll"))}</button><button class="btn ghost" type="button" data-c>${esc(L("close"))}</button></div>`;
    b.querySelectorAll("[data-th]").forEach(x=>x.onclick=async()=>{const k=x.dataset.th;if(!await themeOk(k))return;K.theme=k;K.sugs=kingSugs(K);saveK();Sound.play("click");draw()});
    b.querySelectorAll("[data-s]").forEach(x=>x.onclick=()=>{const s=K.sugs[+x.dataset.s];K.idea=s.t;K.sel=s.sel.slice();saveK();Sound.play("pop");ov.close();renderKing()});
    b.querySelector("#k-reroll").onclick=()=>{K.sugs=kingSugs(K);saveK();Sound.play("click");draw()};b.querySelector("[data-c]").onclick=()=>ov.close()};
  draw()}
// สุ่ม King: ไพ่ทุกใบหมุนช้า ๆ · ไฟวิ่งวนแล้วค่อย ๆ ช้าลง (เสียงติ๊ก) · หยุดที่ King แล้วพลิกเป็นไพ่ K
let KDRAW=[];const kdClear=()=>{KDRAW.forEach(clearTimeout);KDRAW=[]};
function renderKingDraw(){const K=KG,N=K.names.length,rm=reducedMotion();kdClear();$("v-king").classList.add("pc-drawing");
  $("v-king").innerHTML=`<div class="pc-top"><button class="iconbtn" id="k-x" type="button" aria-label="${esc(L("exit"))}">✕</button><div class="pc-tt"><b>👑 ${esc(L("kDraw"))}</b><small>${esc(L("kRound",K.round))}</small></div><button class="btn ghost sm" id="kd-skip" type="button">${esc(L("kSkip"))}</button></div>
  <p class="pc-kdh">${esc(L("kDrawS"))}</p>
  <div class="pc-kdraw" id="kd" aria-live="polite">${K.names.map((nm2,i)=>`<div class="kd" data-i="${i}" style="--i:${i}"><span class="kd-in"><img src="${cardSrc("back")}" alt="" width="400" height="560"><img class="kd-b2" src="${cardSrc("back")}" alt="" width="400" height="560"></span><b>${esc(nm2)}</b></div>`).join("")}</div>`;
  const done=()=>{kdClear();if(KG!==K)return;K.draw=false;saveK();if(VIEW==="king")renderKing()};
  $("k-x").onclick=async()=>{const ok=window.BBResult&&BBResult.confirm?await BBResult.confirm({title:L("exit")+"?",text:L("exitAsk"),ok:L("exitOk"),icon:"👑"}):confirm(L("exitAsk"));if(ok){kdClear();KG=null;saveK();go("home")}};
  $("kd-skip").onclick=()=>{Sound.play("revKing");done()};
  const cells=[...$("kd").querySelectorAll(".kd")],start=C.rnd(N),steps=N*Math.max(2,Math.ceil(18/N))+((K.king-start+N)%N);
  const land=()=>{const box=$("kd");if(!box)return;box.classList.add("stop");cells.forEach(c=>c.classList.remove("on"));const w=cells[K.king];w.classList.add("on");
    w.querySelector(".kd-b2").src=cardSrc("KS");KDRAW.push(setTimeout(()=>{w.classList.add("win");Sound.play("whoosh");
      KDRAW.push(setTimeout(()=>{Sound.play("snap");Sound.play("revKing");burst({rank:"K",code:"KS"},w)},300));KDRAW.push(setTimeout(done,1700))},250))};
  if(rm){land();return}
  let t=350;for(let s=0;s<=steps;s++){const p=(start+s)%N,last=s===steps;KDRAW.push(setTimeout(()=>{cells.forEach((c,j)=>c.classList.toggle("on",j===p));Sound.play("tick");if(last)KDRAW.push(setTimeout(land,420))},t));
    const f=s/steps;t+=Math.round(70+360*Math.pow(f,2.3))}}   // เร็วตอนต้น แล้วค่อย ๆ ช้าลงจนหยุด
// เปิดไพ่ของ King: พลิกพร้อมกันทุกใบที่เลือก (ใช้ลูกเล่นเดียวกับไพ่มือกลม) แล้วค่อยเฉลยชื่อ
function flipKing(idx,rest){if(FLIPPING||!idx.length)return;const K=KG,rm=reducedMotion();FLIPPING=true;
  const els=idx.map(i=>$("k-grid").querySelector(`[data-k="${i}"]`)).filter(Boolean);
  if(!rm){els.forEach(e=>e.classList.add("charge"));Sound.play("charge")}
  setTimeout(()=>{els.forEach(e=>{e.classList.remove("charge");e.classList.add("up")});Sound.play("whoosh");
    setTimeout(()=>{Sound.play("snap");els.forEach((e,j)=>{const num=+e.dataset.k+1;burst({rank:NUMC(num).slice(0,-1),code:NUMC(num)},e)})},rm?0:300);
    setTimeout(()=>{Sound.play(rest?"revNum":"revFace");if(!rest)for(const i of idx)K.stats.p[K.nums[i]]++;K.open=K.open.concat(idx);K.revealed=true;saveK();FLIPPING=false;renderKing();
      // ซูมไพ่ที่เพิ่งเปิด (พร้อมชื่อเจ้าของเลข) ขึ้นกลางจอ
      const g=$("k-grid");if(g)fzFocus(idx.map(i=>g.querySelector(`[data-k="${i}"]`)),{ms:1500})},rm?50:720)},rm?0:260)}
// ---------- สรุปวง ----------
function renderResult(){show("result");const S=C.summary(T),tt=L("titles");Sound.play("win");
  const ttl=[S.king!=null?[tt.king,nm(S.king)]:null,S.dodge!=null&&S.dodge!==S.king?[tt.dodge,nm(S.dodge)]:null,S.buddy!=null?[tt.buddy,nm(S.buddy)]:null].filter(Boolean);
  const list=`<ol class="pc-sum">${S.rank.map((p,k)=>`<li><span class="rk">${k+1}</span><b>${esc(p.n)}</b><span>${esc(L("times",p.p))}</span></li>`).join("")}</ol>`;
  $("v-result").innerHTML=`<div id="r-bbr"></div>`;
  BBResult.render($("r-bbr"),{theme:"df",tone:"great",eyebrow:"ROUND PAW PARTY",title:L("sumH"),who:"",mascot:artSrc("king"),
    score:{value:S.total,label:L("sumTotal")},scoreSub:L("sumS",S.flips,S.n),chips:ttl.map(([a,b])=>({t:a+" · "+b,cls:"gold"})),
    stats:[{v:String(S.flips),l:L("sCards")},{v:String(S.n),l:L("sPlayers")},{v:S.rank[0]?String(S.rank[0].p):"0",l:L("sTop")}],
    primary:{label:L("again"),icon:"↻",onClick:()=>{const th=T.theme;T=C.newTable(T.players.map(p=>p.n),T.mode);T.theme=th;UNDO=[];saveT();go("play")}},
    secondary:[{label:L("newTable"),icon:"🃏",onClick:()=>{T=null;saveT();go("setup")}},{label:L("rulesBtn"),icon:"📖",onClick:()=>go("rules")}],
    rewards:{title:L("sumH"),html:list},more:[{label:L("home"),icon:"🏠",onClick:()=>{T=null;saveT();go("home")}},{label:L("otherGames"),icon:"🎮",onClick:()=>{location.href=LINKS.home}}],celebrate:true})}
// ---------- กติกา / กติกาบ้าน ----------
function renderRules(){show("rules");$("v-rules").innerHTML=`<div class="phead pc-mhead">${mascImg("",[4,11,12,13])}<h2>📖 ${esc(L("rulesH"))}</h2><p class="muted small">${esc(L("special"))}</p></div>
  <ul class="pc-rlist">${C.RANKS.map(r=>`<li class="card"><img src="${cardSrc(r+(r==="K"||r==="J"||r==="Q"?"S":"H"))}" alt="${esc(r)}" width="80" height="112" loading="lazy"><div><b>${esc(r)} · ${esc(ruleT(r))}</b><p class="small muted">${esc(fill(ruleD(r)))}</p></div></li>`).join("")}</ul>
  <div class="pc-row"><button class="btn ghost" id="ru-back" type="button">← ${esc(L("hubBack").replace("← ",""))}</button><button class="btn" id="ru-house" type="button">📝 ${esc(L("houseBtn"))}</button></div>`;
  $("ru-back").onclick=()=>history.length>1?history.back():go("home");$("ru-house").onclick=()=>go("house")}
function renderHouse(){show("house");const mine=HOUSE[UI]||{};
  $("v-house").innerHTML=`<div class="phead"><h2>📝 ${esc(L("houseH"))}</h2><p class="muted small">${esc(L("houseS"))}</p></div>
  <section class="card stack">${C.RANKS.map(r=>`<label class="pc-hr"><span><b>${esc(r)}</b> · ${esc(ruleT(r))}</span><textarea data-r="${r}" rows="2" maxlength="160">${esc(mine[r]||L("rules")[r].d)}</textarea></label>`).join("")}</section>
  <div class="pc-row"><button class="btn ghost" id="hs-reset" type="button">${esc(L("reset"))}</button><button class="btn" id="hs-save" type="button">${esc(L("kSave"))}</button></div>`;
  $("hs-save").onclick=()=>{const o={};$("v-house").querySelectorAll("textarea[data-r]").forEach(t=>{const v=t.value.replace(/\s+/g," ").trim();if(v&&v!==L("rules")[t.dataset.r].d)o[t.dataset.r]=v});HOUSE[UI]=o;store.set("pcRules",HOUSE);toast(L("saved"));go("home")};
  $("hs-reset").onclick=()=>{delete HOUSE[UI];store.set("pcRules",HOUSE);toast(L("saved"));renderHouse()}}
// ---------- เริ่ม ----------
function applyLang(){document.documentElement.lang=UI;document.querySelectorAll("[data-i]").forEach(el=>{const v=L(el.dataset.i);if(typeof v==="string")el.textContent=v});
  $("lg-th").setAttribute("aria-pressed",String(UI==="th"));$("lg-en").setAttribute("aria-pressed",String(UI==="en"));$("snd").textContent=Sound.on?"🔊":"🔇";$("snd").setAttribute("aria-label",L("sound"))}
document.querySelectorAll(".lang [data-lg]").forEach(b=>b.onclick=()=>{if(UI===b.dataset.lg)return;UI=b.dataset.lg;store.set("esqLang",UI);applyLang();route()});
$("snd").onclick=()=>{Sound.toggle();applyLang()};
applyLang();setTimeout(route,0);   // โหมดเพิ่ม (pc_minis.js) ต่อท้ายสคริปต์นี้: รอให้โหลดครบก่อน
