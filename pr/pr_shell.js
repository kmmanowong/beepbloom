// ===================== PARTY ROOMS · หน้าเกม (เปลือกกลางของเกมปาร์ตี้หลายมือถือ: บ้าน · เข้าห้อง · ล็อบบี้ QR · โพลสถานะ · จอใหญ่ · คนคุมเกม · จบเกม) =====================
// ต้องมีก่อนหน้า: PRI (ข้อความกลาง) · PR (pr_room.js) · GM (โมดูลหน้าตาของเกม: key, slug, make, I, optsHTML, optsRead, render, bind, label, confirm, fx)
const REMOTE=__REMOTE__,LINKS={home:"__LINK_HOME__"},SITE="__SITE__",COVER="__PRCOVER__",G=GM.make(),K=GM.key;
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const store={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
const sstore={get(k,d){try{const v=sessionStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{sessionStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let UI=store.get("esqLang",null)||((navigator.language||"").toLowerCase().startsWith("th")?"th":"en");
{const q=new URLSearchParams(location.search).get("lang");if(q==="th"||q==="en")UI=q}
// ข้อความ: ของเกมก่อน (GM.I) แล้วค่อยข้อความกลาง (PRI)
const L=(k,...a)=>{const v=(GM.I[UI]&&GM.I[UI][k])??(PRI[UI]&&PRI[UI][k])??GM.I.th[k]??PRI.th[k];return typeof v==="function"?v(...a):v};
const track=(name,props={})=>{try{window.dispatchEvent(new CustomEvent("beepbloom:analytics",{detail:{game:GM.slug.replace(/^\/games\//,""),name,...props,t:Date.now()}}))}catch(e){}};
const fmt=n=>Math.round(n||0).toLocaleString("en-US");
const reduced=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
const ALPH="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const normCode=s=>[...String(s||"").toUpperCase()].filter(c=>ALPH.includes(c)).join("").slice(0,6);
const codeFmt=c=>String(c||"").slice(0,3)+"-"+String(c||"").slice(3);
const cleanName=s=>[...String(s||"").replace(/[\u0000-\u001f<>]/g,"").replace(/\s+/g," ").trim()].slice(0,16).join("");
// ---------- เสียงเอฟเฟกต์ (สังเคราะห์ WebAudio แบบเดียวกับ DESK DUEL) ----------
const Sound=(()=>{let on=store.get("esqSound",true)!==false,ctx=null;
  const ensure=()=>{if(!ctx){try{ctx=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return null}}if(ctx.state==="suspended")ctx.resume();return ctx};
  function tone(f,d,type,vol,when,slide){const c=ensure();if(!c)return;const t0=c.currentTime+(when||0),o=c.createOscillator(),g=c.createGain();o.type=type||"sine";o.frequency.setValueAtTime(f,t0);
    if(slide)o.frequency.exponentialRampToValueAtTime(slide,t0+d);g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(vol||.07,t0+.008);g.gain.exponentialRampToValueAtTime(.0001,t0+d);o.connect(g).connect(c.destination);o.start(t0);o.stop(t0+d+.02)}
  const fx={click:()=>tone(660,.05,"triangle",.035),pick:()=>tone(880,.05,"triangle",.04,0,1100),lock:()=>{tone(520,.07,"square",.03);tone(1040,.14,"triangle",.05,.06)},
    tick:()=>tone(1100,.03,"square",.022),tock:()=>tone(700,.07,"square",.025),go:()=>[523,784,1047].forEach((f,i)=>tone(f,.12,"triangle",.05,i*.07)),
    drum:()=>{for(let i=0;i<12;i++)tone(180+i*10,.05,"triangle",.03,i*.05)},sting:()=>{[392,523,659,784].forEach((f,i)=>tone(f,.2,"sawtooth",.028,i*.06));tone(1047,.4,"triangle",.05,.26)},
    ok:()=>{tone(784,.09,"triangle",.05);tone(1175,.16,"triangle",.05,.08)},no:()=>tone(220,.22,"sawtooth",.035,0,150),splash:()=>tone(300,.3,"sine",.05,0,90),
    win:()=>[784,988,1175,1568].forEach((f,i)=>tone(f,.16,"triangle",.06,i*.11))};
  return {get on(){return on},toggle(){on=!on;store.set("esqSound",on);if(on){ensure();fx.click()}return on},play(k,...a){if(!on)return;if(fx[k]){try{fx[k]()}catch(e){}}else if(typeof SFX!=="undefined"&&SFX.has(k))SFX.play(k,...a)},unlock(){if(on)ensure()}}})();
// ---------- ห้องที่เคยเข้า (pid / hostKey ต่อรหัสห้อง: รีโหลดหรือปิดหน้าแล้วกลับมาเล่นต่อได้) ----------
const RKEY="prRooms_"+K;
const ROOMS={all(){const o=store.get(RKEY,{}),now=Date.now();let ch=false;for(const k in o)if(now-(o[k].t||0)>12*36e5){delete o[k];ch=true}if(ch)store.set(RKEY,o);return o},
  get(c){return this.all()[c]||null},put(c,p){const o=this.all();o[c]=Object.assign(o[c]||{},p,{t:Date.now()});store.set(RKEY,o)},del(c){const o=this.all();delete o[c];store.set(RKEY,o)}};
// ---------- UI พื้นฐาน ----------
function show(v){["home","room"].forEach(x=>{$("v-"+x).hidden=x!==v});document.body.dataset.view=v}
function toast(t,ms=2400){const el=document.createElement("div");el.className="toast";el.setAttribute("role","status");el.textContent=t;document.body.appendChild(el);setTimeout(()=>el.remove(),ms)}
function overlay(html,o={}){const host=$("ovl");const prev=document.activeElement;host.innerHTML=`<div class="ovl" role="dialog" aria-modal="true"${o.label?` aria-label="${esc(o.label)}"`:""}><div class="sheet ${o.cls||""}"><span class="grab" aria-hidden="true"></span>${html}</div></div>`;
  const sh=host.querySelector(".sheet"),bg=host.querySelector(".ovl");document.body.classList.add("modal");
  const k=e=>{if(e.key==="Escape")close()};document.addEventListener("keydown",k);bg.addEventListener("click",e=>{if(e.target===bg)close()});
  let closed=false;function close(){if(closed)return;closed=true;document.removeEventListener("keydown",k);host.innerHTML="";document.body.classList.remove("modal");try{prev&&prev.focus({preventScroll:true})}catch(e){}}
  setTimeout(()=>{const f=sh.querySelector("input,button");f&&f.focus({preventScroll:true})},30);return {close,el:sh}}
const confirmBox=o=>window.BBResult&&BBResult.confirm?BBResult.confirm(o):Promise.resolve(confirm(o.text||o.title));
function countTo(el,to,ms=800,from=0){if(!el)return;if(reduced()||ms<=0){el.textContent=fmt(to);return}const t0=performance.now();const f=t=>{const p=Math.min(1,(t-t0)/ms),e=1-Math.pow(1-p,3);el.textContent=fmt(from+(to-from)*e);if(p<1)requestAnimationFrame(f)};requestAnimationFrame(f)}
const REALWEB=/^https?:$/.test(location.protocol)&&!/claude|anthropic|localhost|127\.0\.0\.1/.test(location.hostname);
const roomLink=code=>(REALWEB?location.origin:SITE)+GM.slug+"?room="+code;
const screenUrl=code=>{const u=new URL(location.href);u.search="";u.hash="";u.searchParams.set("room",code);u.searchParams.set("screen","1");return u.href};
const copyTxt=async t=>{try{await navigator.clipboard.writeText(t);toast(L("copied"));return true}catch(e){toast(L("noCopy"));return false}};
function setURL(code,screen){try{const u=new URL(location.href);if(code)u.searchParams.set("room",code);else u.searchParams.delete("room");if(screen)u.searchParams.set("screen","1");else u.searchParams.delete("screen");history.replaceState(null,"",u.href)}catch(e){}}
__QR__
// ===================== เรียก API (เว็บจริง = fetch · พรีวิว = makeMock) =====================
let MOCK=null;
// โหมดเล่นคนเดียวกับบอท (GM.solo): ใช้ห้องจำลองในเครื่อง (makeMock) แม้บนเว็บจริง · ห้องแบบนี้จำไว้ใน ROOMS ด้วย solo:true
let SOLO=false;const useMock=()=>!REMOTE||SOLO;
async function api(path,body){if(useMock()){MOCK=MOCK||makeMock();const r=MOCK.call("POST",path,body||{});await new Promise(x=>setTimeout(x,40+Math.random()*80));if(r.s>=400)throw {code:r.j.error,status:r.s};return r.j}
  let r;try{r=await fetch(path,{method:"POST",cache:"no-store",headers:{"content-type":"application/json"},body:JSON.stringify(body||{})})}catch(e){throw {code:"net"}}
  let j=null;try{j=await r.json()}catch(e){}if(!r.ok||!j)throw {code:(j&&j.error)||(j?"net":"no_api"),status:r.status};return j}
async function apiGet(path,q){if(useMock()){MOCK=MOCK||makeMock();const r=MOCK.call("GET",path,q||{});await new Promise(x=>setTimeout(x,30+Math.random()*60));if(r.s>=400)throw {code:r.j.error,status:r.s};return r.j}
  let r;try{r=await fetch(path+"?"+new URLSearchParams(q||{}).toString(),{cache:"no-store"})}catch(e){throw {code:"net"}}
  let j=null;try{j=await r.json()}catch(e){}if(!r.ok||!j)throw {code:(j&&j.error)||(j?"net":"no_api"),status:r.status};return j}
const errMsg=e=>(L("e")[e&&e.code])||L("e").net;
// ===================== MOCK (พรีวิวในเครื่อง: สัญญาเดียวกับ pr_server.js · บอท 5 ตัว · เก็บใน localStorage) =====================
function makeMock(){
  const KEY="prMock_"+K,BOTS=[["น้องนก","Nok"],["พี่บี","Bee"],["มิ้นท์","Mint"],["พลอย","Ploy"],["โทนี่","Tony"]];
  const load=()=>store.get(KEY,{rooms:{}}),save=d=>store.set(KEY,d);
  const hex=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(x=>x.toString(16).padStart(2,"0")).join("");
  const J=(j,s=200)=>({s,j:JSON.parse(JSON.stringify(j))}),E=(e,s=400)=>J({error:e},s);
  const rng=seed=>{let a=seed>>>0;return ()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}};
  function bots(st,now){if(!st.order||st.over||st.fin||now<st.at)return;const ph=PR.phase(st,G,now,0);if(ph.ph!=="move")return;const mv=st.mv[st.n]||(st.mv[st.n]={});
    ph.sp.who.forEach(i=>{const p=st.players.find(x=>x.pid===st.order[i]);if(!p||!p.bot||mv[i]!==undefined)return;const r=rng(PR.mix(st.seed,st.n*97+i));const at=st.at+Math.max(ph.sp.who.length===1?1500:0,Math.min(ph.sp.ms||6000,6000)*(.15+.5*r()));/* บอทผลัดตา: รออย่างน้อย 1.5 วิ ให้คนดูทันว่าตาใคร */if(now<at)return;const m=G.bot(st.gs,i,r);if(G.valid(st.gs,i,m))mv[i]=m})}
  function tick(st,now){bots(st,now);for(let k=0;k<3;k++){const mv=st.mv[st.n]||{},ph=PR.phase(st,G,now,0);if(ph.ph!=="move")return;const moved=ph.sp.who.filter(i=>mv[i]!==undefined).length;
    if(!PR.phase(st,G,now,moved).due)return;const moves=Array(st.order.length);for(const i in mv)moves[i]=mv[i];PR.resolve(st,G,moves,now)}}
  function call(m,path,b){const d=load(),now=Date.now();for(const c in d.rooms)if(now-d.rooms[c].created>12*36e5)delete d.rooms[c];
    if(path==="/api/pr/rooms"){const o=G.opts(b.o||{}),key=hex(16),lang=b.lang==="en"?"en":"th";let code;do{code=[...crypto.getRandomValues(new Uint8Array(6))].map(x=>ALPH[x%ALPH.length]).join("")}while(d.rooms[code]);
      d.rooms[code]={code,game:K,hk:key,lang,o,seed:Math.floor(Math.random()*2**31),created:now,players:BOTS.slice(0,Math.min(BOTS.length,G.max-1,b.bots>0?b.bots|0:BOTS.length)).map((x,i)=>({pid:hex(12),name:x[lang==="en"?1:0],joined:now+i,bot:true})),mv:{},order:null};save(d);return J({code,hostKey:key,o,lang},201)}
    const code=normCode(b.code);const st=d.rooms[code];if(!st)return E("not_found",404);tick(st,now);const done=x=>{save(d);return x};
    const idx=pid=>st.order?st.order.indexOf(pid):-1,names=()=>st.order?st.order.map(p=>(st.players.find(x=>x.pid===p)||{}).name||"?"):[];
    if(path==="/api/pr/join"){const pid=String(b.pid||""),name=cleanName(b.name);const meP=st.players.find(p=>p.pid===pid);if(meP)return done(J({pid,name:meP.name,back:true}));if(!name)return E("name_bad");
      const same=st.players.find(p=>p.name.toLowerCase()===name.toLowerCase());if(same)return b.reclaim===true?done(J({pid:same.pid,name,back:true})):E("name_taken",409);
      if(st.players.length>=G.max&&!st.order)return E("full",409);const np=hex(12);st.players.push({pid:np,name,joined:now});return done(J({pid:np,name},201))}
    if(path==="/api/pr/state"){const pid=String(b.pid||""),me=st.players.find(p=>p.pid===pid),i=idx(pid),mv=st.mv[st.n]||{};const ph0=PR.phase(st,G,now,0),moved=ph0.sp?ph0.sp.who.filter(k=>mv[k]!==undefined):[];
      const ph=PR.phase(st,G,now,moved.length),nm=names();
      const out={code,game:K,lang:st.lang,o:st.o,ph:ph.ph,end:ph.end,hold:!!ph.hold,g:st.g||0,now,n:st.n||0,players:st.order?st.order.length:st.players.length,pl:nm,moved,who:ph.sp?ph.sp.who:[],k:ph.sp?ph.sp.k:null,
        view:st.order?G.view(st.gs,i,st.ev,ph.ph):null,board:st.order?PR.board(st,G,nm):null};
      if(pid)out.me=me?{name:me.name,i,m:i>=0&&mv[i]!==undefined?mv[i]:null}:null;
      if(ph.ph==="lobby")out.names=st.players.map(p=>p.name);return done(J(out))}
    if(path==="/api/pr/move"){const pid=String(b.pid||""),i=idx(pid);const ph=PR.phase(st,G,now,0);if(ph.ph!=="move"||b.n!==st.n)return done(E("closed",409));if(i<0||!ph.sp.who.includes(i))return done(E("not_you",409));
      let mm=b.m;if(typeof mm==="string")mm=cleanName(mm).slice(0,24);if(!PR.shape(mm)||!G.valid(st.gs,i,mm))return done(E("bad"));const mv=st.mv[st.n]||(st.mv[st.n]={});if(mv[i]!==undefined)return done(E("locked",409));mv[i]=mm;tick(st,now);return done(J({ok:true}))}
    if(path==="/api/pr/host"){if(b.key!==st.hk)return E("not_host",403);const act=b.act;
      if(act==="start"){if(st.order)return done(J({ok:true}));if(st.players.length<G.min)return E("few",409);PR.start(st,G,st.players.map(p=>p.pid),now)}
      else if(act==="skip"){const ph=PR.phase(st,G,now,0);if(ph.ph==="move"){st.skip=st.n;tick(st,now)}}
      else if(act==="next")PR.next(st,now);
      else if(act==="again"){if(!st.order)return done(J({ok:true}));const ps=st.players.slice(0,G.max).map(p=>p.pid);if(ps.length<G.min)return E("few",409);st.mv={};PR.again(st,G,ps,Math.floor(Math.random()*2**31),now)}
      else if(act==="end")st.over=true;
      else if(act==="kick"){const name=cleanName(b.name),p=st.players.find(x=>x.name===name);if(p&&!st.order)st.players=st.players.filter(x=>x!==p);return done(J({ok:!!p&&!st.order}))}
      else return E("bad");return done(J({ok:true}))}
    return E("not_found",404)}
  return {call}}
// ===================== หน้าแรกของเกม =====================
const soloRange=()=>[Math.max(1,G.min-1),Math.min(5,G.max-1)];
function soloHTML(nb){const [a,b]=soloRange();return `<section class="card stack dd-pad pr-solo"><h3>${esc(L("soloH"))}</h3><small class="muted">${esc(L("soloS"))}</small>
    <div class="row2"><span>${esc(L("soloBots"))}</span><div class="dd-step"><button type="button" data-sb="-1" aria-label="−"${nb<=a?" disabled":""}>−</button><b id="h-nb">${nb}</b><button type="button" data-sb="1" aria-label="+"${nb>=b?" disabled":""}>+</button></div></div>
    <button class="btn xl block" id="h-solo" type="button">${esc(L("soloGo"))}</button><p class="msg" id="h-smsg" role="alert"></p></section>`}
function renderHome(){leaveRoomState();SOLO=false;setURL(null,false);show("home");window.scrollTo(0,0);
  const saved=Object.entries(ROOMS.all()).filter(([,x])=>x.pid||x.hk).sort((a,b)=>b[1].t-a[1].t);
  // ห้องที่ค้างไว้: การ์ดเดียว แถวละห้อง (ใหม่สุดก่อน) โชว์ 3 แถว ที่เหลือซ่อนไว้หลังปุ่ม "ดูทั้งหมด" (หน้าแรกไม่ยาวข้างเดียว · 12 พ.ย. 2569)
  const roomsCard=saved.length?`<section class="card pr-rooms"><h3>↩️ ${esc(L("roomsH",saved.length))}</h3><ul>${saved.map(([c,x],k)=>`<li${k>=3?' class="more"':""}><b class="cd">${codeFmt(c)}</b><span class="tg">${esc(x.solo?"🤖 "+L("soloResume"):x.pid?L("resumeAs",x.name||""):L("resumeHost"))}</span><button class="btn sm" type="button" data-res="${c}" aria-label="${esc(L("resume")+" "+codeFmt(c))}">${esc(L("resumeS"))}</button><button class="iconbtn sm" type="button" data-fg="${c}" aria-label="${esc(L("forget")+" "+codeFmt(c))}">✕</button></li>`).join("")}</ul>${saved.length>3?`<button class="pr-rmore" type="button" id="h-rmore" aria-expanded="false">${esc(L("roomsAll",saved.length))}</button>`:""}</section>`:"";
  let LG=store.get("prScrLang",UI);const O=Object.assign({},GM.optsDef||{},store.get("prOpts_"+K,{})),play=store.get("prPlay",true),nm=store.get("ddName","");
  const [na,nb0]=soloRange();let NB=Math.max(na,Math.min(nb0,store.get("prSoloBots_"+K,3)));
  $("v-home").innerHTML=`<div class="dd-hrow"><section class="dd-hero"><img class="gcover" src="${COVER}" alt="${esc(L("title"))}" width="1280" height="720" fetchpriority="high" decoding="async">
    <div class="dd-ht"><h2>${esc(L("title"))}</h2><p class="muted">${esc(L("tagline"))}</p></div><ul class="dd-pitch">${L("pitch").map(x=>`<li>${esc(x)}</li>`).join("")}</ul></section>
  <div class="dd-act">${GM.solo?soloHTML(NB):""}${roomsCard}
  <section class="card stack dd-pad dd-joinc"><h3>${esc(L("joinH"))}</h3><form id="h-join" class="stack" autocomplete="off"><input class="dd-in code" id="h-code" maxlength="7" placeholder="ABC-DEF" autocapitalize="characters" autocorrect="off" spellcheck="false" aria-label="${esc(L("codeL"))}" enterkeyhint="next">
    <input class="dd-in" id="h-name" maxlength="16" placeholder="${esc(L("namePh"))}" value="${esc(nm)}" aria-label="${esc(L("yourName"))}" autocomplete="nickname" enterkeyhint="go"><button class="btn xl block" type="submit">${esc(L("joinBtn"))}</button><p class="msg" id="h-jmsg" role="alert"></p></form>
    <a class="dd-tocreate" href="#h-create">${esc(L("createH"))} ↓</a></section></div></div>
  <section class="card dd-pad dd-create" id="h-create"><div class="between"><h3>${esc(L("createH"))}</h3><span class="small muted">${esc(L("players",G.min,G.max))}</span></div><div class="pr-opts" id="h-opts">${GM.optsHTML?GM.optsHTML(O):""}</div>
    <div class="dd-cset"><div class="opts"><div class="lgw"><span class="small muted">${esc(L("scrLang"))}</span><div class="seg dd-seg two" id="h-lg" role="group" aria-label="${esc(L("scrLang"))}"><button type="button" data-l="th" aria-pressed="${LG==="th"}">ไทย</button><button type="button" data-l="en" aria-pressed="${LG==="en"}">English</button></div></div>
      <div class="plw"><label class="dd-sw"><input type="checkbox" id="h-play"${play?" checked":""}><span><b>${esc(L("playToo"))}</b><small>${esc(L("playTooS"))}</small></span></label>
      <input class="dd-in" id="h-hname" maxlength="16" placeholder="${esc(L("yourName"))}" value="${esc(nm)}" aria-label="${esc(L("yourName"))}" autocomplete="nickname"${play?"":" hidden"}></div></div>
    <div class="go"><button class="btn xl block" id="h-make" type="button">${esc(L("make"))}</button><p class="msg" id="h-msg" role="alert"></p>${REMOTE?"":`<p class="small muted">🤖 ${esc(L("mock"))}</p>`}</div></div></section>
  <section class="card dd-pad dd-rulesc"><h3>${esc(L("howH"))}</h3><ol class="steps pr-steps">${L("how").map((x,i)=>`<li><span class="n">${i+1}</span><span>${esc(x)}</span></li>`).join("")}</ol>${GM.rulesArt?GM.rulesArt():""}<p class="sc">🏅 ${esc(L("scoreRule"))}</p></section>
  <section class="card dd-pad dd-tipsc"><h3>💡 ${esc(L("tipsH"))}</h3><ul class="dd-tips">${L("tips").map(x=>`<li>${esc(x)}</li>`).join("")}</ul></section>`;
  if(GM.optsBind)GM.optsBind($("h-opts"),O,()=>store.set("prOpts_"+K,O));
  $("h-lg").querySelectorAll("[data-l]").forEach(b=>b.onclick=()=>{LG=b.dataset.l;store.set("prScrLang",LG);$("h-lg").querySelectorAll("[data-l]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));Sound.play("click")});
  $("h-play").onchange=()=>{store.set("prPlay",$("h-play").checked);$("h-hname").hidden=!$("h-play").checked};
  $("v-home").querySelectorAll("[data-res]").forEach(b=>b.onclick=()=>enterRoom(b.dataset.res));
  $("v-home").querySelectorAll("[data-fg]").forEach(b=>b.onclick=()=>{const y=window.scrollY;ROOMS.del(b.dataset.fg);renderHome();window.scrollTo(0,y)});   // ลืมห้อง: ไม่ดีดจอขึ้นบน
  {const rm=$("h-rmore");if(rm)rm.onclick=()=>{const on=rm.getAttribute("aria-expanded")!=="true";rm.setAttribute("aria-expanded",String(on));rm.closest(".pr-rooms").classList.toggle("all",on);rm.textContent=on?L("roomsLess"):L("roomsAll",saved.length)}}
  $("h-code").addEventListener("input",e=>{const c=normCode(e.target.value);e.target.value=c.length>3?c.slice(0,3)+"-"+c.slice(3):c});
  $("h-join").onsubmit=e=>{e.preventDefault();const c=normCode($("h-code").value),m=$("h-jmsg");if(c.length!==6){m.textContent=L("joinBad");$("h-code").focus();return}
    const sv=ROOMS.get(c);if(sv&&sv.pid){enterRoom(c);return}const n=cleanName($("h-name").value);if(!n){m.textContent=L("needName");$("h-name").focus();return}store.set("ddName",n);doJoin(c,n,false,m)};
  $("h-make").onclick=async()=>{const b=$("h-make"),m=$("h-msg"),pl=$("h-play").checked,n=cleanName($("h-hname").value);if(pl&&!n){m.textContent=L("needName");$("h-hname").focus();return}
    b.disabled=true;m.textContent="";try{const o=GM.optsRead?GM.optsRead(O):O;const j=await api("/api/pr/rooms",{game:K,o,lang:LG});ROOMS.put(j.code,{hk:j.hostKey});track("room_create",{lang:LG,play:pl});
      if(pl){store.set("ddName",n);await doJoin(j.code,n,false,m)}else enterRoom(j.code)}catch(e){m.textContent=errMsg(e)}finally{b.disabled=false}};
  // เล่นคนเดียวกับบอท: สร้างห้องจำลอง (ตัวเลือกเกมจากส่วนสร้างห้อง) → เข้าห้องด้วยชื่อตัวเอง → เริ่มเกมทันที (ไม่มีล็อบบี้)
  $("v-home").querySelectorAll("[data-sb]").forEach(b=>b.onclick=()=>{NB=Math.max(na,Math.min(nb0,NB+ +b.dataset.sb));store.set("prSoloBots_"+K,NB);$("h-nb").textContent=NB;
    $("v-home").querySelectorAll("[data-sb]").forEach(x=>x.disabled=+x.dataset.sb<0?NB<=na:NB>=nb0);Sound.play("click")});
  const sg=$("h-solo");if(sg)sg.onclick=async()=>{const m=$("h-smsg");sg.disabled=true;m.textContent="";SOLO=true;
    try{const o=GM.optsRead?GM.optsRead(O):O,name=cleanName(store.get("ddName",""))||L("soloMe");const j=await api("/api/pr/rooms",{game:K,o,lang:UI,bots:NB});
      const p=await api("/api/pr/join",{code:j.code,name,reclaim:true});ROOMS.put(j.code,{hk:j.hostKey,pid:p.pid,name:p.name,solo:true});
      await api("/api/pr/host",{code:j.code,key:j.hostKey,act:"start"});track("solo_start",{bots:NB});await enterRoom(j.code)}
    catch(e){SOLO=false;m.textContent=errMsg(e);sg.disabled=false}}}
// ===================== ห้อง: สถานะ + โพล =====================
const S={code:"",pid:null,name:"",hk:null,screen:false,st:null,off:0,rtt:1e9,alive:false,timer:0,inflight:false,again:false,fails:0,key:"",sel:null,pre:null,raf:0,stage:[],live:false,busy:false,tickS:-1};
const role=()=>S.screen?"scr":S.pid?"ply":"host";
const sn=()=>Date.now()+S.off;
const inGame=()=>{const st=S.st;return !!(S.alive&&st&&st.ph!=="lobby"&&st.ph!=="end"&&S.pid&&!S.screen)};
function clearStages(){S.stage.forEach(clearTimeout);S.stage=[]}
function leaveRoomState(){stopPoll();cancelAnimationFrame(S.raf);clearStages();S.key="";S.st=null;S.pre=null;S.code="";document.body.classList.remove("scr");netBadge(false)}
async function enterRoom(code,o={}){leaveRoomState();S.code=code;S.screen=!!o.screen;const sv=ROOMS.get(code)||{};SOLO=!!sv.solo;S.hk=sv.hk||null;S.pid=S.screen?null:(sv.pid||null);S.name=sv.name||"";S.rtt=1e9;
  setURL(code,S.screen);show("room");document.body.classList.toggle("scr",S.screen);window.scrollTo(0,0);
  $("v-room").innerHTML=`<div class="empty"><span class="spin" aria-hidden="true"></span>${esc(L("loading"))}</div>`;
  let st;try{st=await fetchState()}catch(e){if(S.code!==code)return;if(e.code==="not_found"){roomGone();return}
    $("v-room").innerHTML=`<div class="card empty"><b>${esc(errMsg(e))}</b><button class="btn" id="pr-retry" type="button">${esc(L("retry"))}</button><button class="btn ghost" id="pr-home" type="button">${esc(L("goneHome"))}</button></div>`;
    $("pr-retry").onclick=()=>enterRoom(code,o);$("pr-home").onclick=renderHome;return}
  if(S.code!==code)return;
  if(S.pid&&!st.me){ROOMS.put(code,{pid:null});S.pid=null;if(!S.hk){toast(L("kickedMe"),3500);joinForm(code,S.name);return}}
  if(!S.screen&&!S.pid&&!S.hk){joinForm(code,"");return}
  if(S.pid)ROOMS.put(code,{pid:S.pid,name:st.me.name});else if(S.hk&&!S.screen)ROOMS.put(code,{});
  S.st=null;S.alive=true;apply(st);schedule();S.raf=requestAnimationFrame(frame)}
function joinForm(code,name){leaveRoomState();S.code=code;show("room");setURL(code,false);
  $("v-room").innerHTML=`<div class="dd-top"><button class="iconbtn" id="dd-x" type="button" aria-label="${esc(L("goneHome"))}">✕</button><div class="dd-tt"><b>${esc(L("title"))}</b><small>${esc(L("codeL"))} ${codeFmt(code)}</small></div></div>
  <form class="card stack dd-pad dd-jform" id="pr-jf" autocomplete="off"><h2>🙋 ${esc(L("joinRoomH",codeFmt(code)))}</h2><label class="small muted" for="pr-jn">${esc(L("yourName"))}</label>
  <input class="dd-in" id="pr-jn" maxlength="16" value="${esc(name||store.get("ddName",""))}" placeholder="${esc(L("namePh"))}" enterkeyhint="go" autocomplete="nickname"><button class="btn xl block" type="submit">${esc(L("joinBtn"))}</button><p class="msg" id="pr-jm" role="alert"></p></form>
  <section class="card stack dd-pad"><h3>${esc(L("howH"))}</h3><ol class="steps pr-steps">${L("how").map((x,i)=>`<li><span class="n">${i+1}</span><span>${esc(x)}</span></li>`).join("")}</ol></section>`;
  $("dd-x").onclick=renderHome;
  $("pr-jf").onsubmit=e=>{e.preventDefault();const nm=cleanName($("pr-jn").value);if(!nm){$("pr-jm").textContent=L("needName");return}store.set("ddName",nm);doJoin(code,nm,false,$("pr-jm"))};
  setTimeout(()=>{const i=$("pr-jn");if(i&&!i.value)i.focus()},60)}
let JOINING=false;
async function doJoin(code,name,reclaim,msgEl){if(JOINING)return;JOINING=true;
  try{const j=await api("/api/pr/join",{code,name,reclaim:!!reclaim});JOINING=false;ROOMS.put(code,{pid:j.pid,name:j.name});store.set("ddName",j.name);track("join",{back:!!j.back});if(j.back)toast(L("welcome"));await enterRoom(code)}
  catch(e){JOINING=false;if(e.code==="name_taken"){const ok=await confirmBox({title:L("takenH"),text:L("takenT",name),ok:L("takenOk"),cancel:L("takenNo"),icon:"🙋"});if(ok)return doJoin(code,name,true,msgEl);if(msgEl)msgEl.textContent=L("takenH");return}
    if(e.code==="not_found"){S.code=code;roomGone();return}if(msgEl)msgEl.textContent=errMsg(e);else toast(errMsg(e))}}
function roomGone(){const c=S.code;leaveRoomState();if(c)ROOMS.del(c);show("room");setURL(null,false);
  $("v-room").innerHTML=`<div class="card empty"><span class="dd-big" aria-hidden="true">🗄️</span><b>${esc(L("gone"))}</b><button class="btn" id="pr-home" type="button">${esc(L("goneHome"))}</button></div>`;$("pr-home").onclick=renderHome}
async function fetchState(){const t0=Date.now();const st=await apiGet("/api/pr/state",S.pid?{code:S.code,pid:S.pid}:{code:S.code});const t1=Date.now(),rtt=t1-t0;
  if(rtt<=S.rtt+40){S.off=st.now-(t0+t1)/2;S.rtt=Math.min(S.rtt,rtt)}else S.rtt+=10;return st}
function nextDelay(){const st=S.st;if(S.fails)return Math.min(8000,1000*2**(S.fails-1));if(!st)return 2000;if(document.hidden)return 4000;
  if(st.ph==="lobby")return 2000;if(st.ph==="end")return 3000;if(st.ph==="reveal"&&st.hold&&!st.end)return 1500;const left=st.end-sn();if(st.ph==="reveal")return Math.max(120,Math.min(1500,left+60));return st.end?Math.max(150,Math.min(1000,left+60)):1000}
function schedule(ms){clearTimeout(S.timer);if(S.alive)S.timer=setTimeout(poll,ms??nextDelay())}
function stopPoll(){S.alive=false;clearTimeout(S.timer)}
function pollNow(){if(!S.alive)return;if(S.inflight){S.again=true;return}clearTimeout(S.timer);poll()}
async function poll(){if(!S.alive||S.inflight)return;S.inflight=true;S.again=false;const code=S.code;let gone=false;
  try{const st=await fetchState();if(code===S.code&&S.alive){S.fails=0;netBadge(false);apply(st)}}
  catch(e){if(code===S.code){if(e.code==="not_found")gone=true;else{S.fails++;netBadge(S.fails>=2)}}}
  S.inflight=false;if(code!==S.code)return;if(gone){roomGone();return}schedule(S.again?0:undefined)}
function netBadge(on){const b=$("dd-net");if(!b)return;b.hidden=!on;b.textContent="📡 "+L("net")}
const selKey=()=>S.code+"|"+(S.st?(S.st.g||0)+"."+S.st.n:-1);
function apply(st){const prev=S.st;
  if(S.pid&&st.me===null){ROOMS.put(S.code,{pid:null});S.pid=null;toast(L("kickedMe"),3500);if(!S.hk){joinForm(S.code,S.name);return}}
  if(!prev||prev.n!==st.n||prev.ph!==st.ph||(prev.g||0)!==(st.g||0)){const x=sstore.get("prSel",null);S.sel=x&&x.k===S.code+"|"+(st.g||0)+"."+st.n?x.a:null;S.tickS=-1}
  if(prev&&prev.ph==="move"&&st.ph==="reveal"&&prev.board)S.pre=prev.board;
  S.st=st;
  // ไม่ดีดจอขึ้นบนทุกสเต็ป (UX_PLAY R6): เลื่อนขึ้นบนเฉพาะตอนเข้า/ออกจากล็อบบี้ จบเกม หรือเริ่มเกมใหม่
  if(prev&&(prev.ph!==st.ph||prev.n!==st.n)){if(st.ph==="reveal")S.live=true;if(st.ph==="end")Sound.play("win");if(st.ph==="move"&&!turnCheck(st))Sound.play("click");
    if(prev.ph==="lobby"||prev.ph==="end"||st.ph==="end"||(prev.g||0)!==(st.g||0))window.scrollTo({top:0,behavior:"auto"})}
  else if(!prev)turnCheck(st,true);
  draw()}
// เปลี่ยนคนเล่น (สเต็ปที่มีคนเดินคนเดียว ไม่ใช่คนเดิม): ป้ายใหญ่กลางจอ "ถึงตาคุณแล้ว!" / "ตาของ …" ราว 1.6 วิ (ไม่บังการกด) · คืน true เมื่อขึ้นป้าย
function turnCheck(st,quiet){const w=st.ph==="move"&&(st.who||[]).length===1?st.who[0]:-1,key=S.code+"|"+(st.g||0);if(S.twKey!==key){S.twKey=key;S.tw=-1}
  if(w<0||w===S.tw)return false;S.tw=w;if(quiet)return false;const me=S.pid&&st.me&&st.me.i===w,nm=(st.pl||[])[w]||"?";
  document.querySelectorAll(".pr-turn").forEach(e=>e.remove());const el=document.createElement("div");el.className="pr-turn"+(me?" me":"");el.setAttribute("role","status");
  el.innerHTML=me?`<b>${esc(L("turnMe"))}</b>`:`<small>${esc(L("turnNext"))}</small><b>${esc(nm)}</b>`;document.body.appendChild(el);setTimeout(()=>el.remove(),reduced()?1400:1700);
  Sound.play(me?"go":"tock");if(me&&navigator.vibrate)try{navigator.vibrate(60)}catch(e){}return true}
// ทุกเฟรม: แถบเวลา · เสียงติ๊ก 3 วิสุดท้าย · โพลทันทีเมื่อช่วงหมด
function frame(){S.raf=requestAnimationFrame(frame);const st=S.st;if(!st||!S.alive||!st.end)return;const left=st.end-sn();
  const tb=$("dd-tbar");if(tb){const tot=st.ms0||1,p=Math.max(0,Math.min(1,left/tot));tb.style.transform=`scaleX(${p.toFixed(4)})`;const ts=$("dd-tsec"),s=String(Math.max(0,Math.ceil(left/1000)));if(ts&&ts.textContent!==s)ts.textContent=s;const tm=$("dd-timer");if(tm)tm.classList.toggle("low",st.ph==="move"&&left<5000)}
  const cd=$("dd-cd");if(cd){const s=String(Math.max(1,Math.ceil(left/1000)));if(cd.textContent!==s){cd.textContent=s;cd.classList.remove("bump");void cd.offsetWidth;cd.classList.add("bump");Sound.play("tock")}}
  if(st.ph==="move"&&S.pid&&st.me&&st.me.m==null&&(st.who||[]).includes(st.me.i)){const s=Math.ceil(left/1000);if(s<=3&&s>=1&&s!==S.tickS){S.tickS=s;Sound.play("tick")}}
  if(left<=-40&&Date.now()-(S.lastEarly||0)>350){S.lastEarly=Date.now();pollNow()}}
// ===================== วาดหน้าจอ =====================
const myI=()=>S.st&&S.st.me?S.st.me.i:-1;
// เปิดไพ่: ไพ่ตาม selector (หรืออาร์เรย์ element) พลิกเข้าทีละใบห่างกัน gap มิลลิวินาที เริ่มที่ at · last = เฉพาะ n ใบท้าย · เสียงพลิกไพ่ตรงจังหวะ (mute = ไม่มีเสียง)
function flipCards(sel,o={},live){let els=typeof sel==="string"?[...document.querySelectorAll(sel)]:[...sel];if(o.last)els=els.slice(-o.last);const at=o.at||0,gap=o.gap==null?160:o.gap;
  els.forEach((e,k)=>{const d=at+k*gap;e.style.setProperty("--fd",d+"ms");e.classList.remove("bbflip");void e.offsetWidth;e.classList.add("bbflip");if(!o.mute&&live)S.stage.push(setTimeout(()=>Sound.play("cardFlip"),reduced()?0:d+60))})}
function ctx(){const st=S.st,i=myI(),live=S.live;return {st,v:st.view,ph:st.ph,i,me:st.me,ply:!!(S.pid&&st.me&&i>=0),myTurn:!!(S.pid&&st.me&&i>=0&&st.ph==="move"&&(st.who||[]).includes(i)),locked:!!(st.me&&st.me.m!=null),mine:st.me?st.me.m:null,
  sel:S.sel,screen:S.screen,host:!!S.hk,names:st.pl||[],L,esc,fmt,set:(x,quiet)=>{S.sel=x;sstore.set("prSel",{k:selKey(),a:x});const ok=$("dd-ok");if(ok)ok.disabled=x==null||x==="";if(!quiet)Sound.play("pick")},submit,stage:(ms,fn)=>S.stage.push(setTimeout(fn,reduced()?0:ms)),snd:(k,...a)=>{if(live)Sound.play(k,...a)},sound:(k,...a)=>Sound.play(k,...a),flip:(sel,o)=>flipCards(sel,o,live),live}}
function draw(){const st=S.st;if(!st)return;const k=[role(),st.ph,st.n,st.hold?1:0,st.g||0,st.me&&st.me.m!=null?1:0,S.hk?1:0,UI,GM.drawKey?GM.drawKey(ctx()):""].join("|");if(k!==S.key){S.key=k;build()}update()}
function build(){const st=S.st,ph=st.ph,el=$("v-room");clearStages();
  if(ph==="move"&&st.end){st.ms0=Math.max(1000,st.end-sn())}
  const c=ctx();let body;
  if(ph==="lobby")body=lobbyHTML();else if(ph==="end")body=endHTML();else if(ph==="reveal"&&st.view&&st.view.ev&&st.view.ev.intro)body=introHTML();else body=`<div class="dd-stage pr-stage">${GM.render(c)}</div>${ph==="move"?dockHTML(c):""}${!S.screen&&ph==="reveal"&&!(GM.hideBoard&&GM.hideBoard(c))?miniBoard():""}${ph==="reveal"&&st.hold&&!S.hk?`<div class="dd-dock watch pr-hold"><b>${esc(L("holdWait"))}</b></div>`:""}`;
  // GM.scrBoard==="reveal": จอใหญ่โชว์อันดับเฉพาะช่วงเฉลย (ระหว่างเล่นให้ไพ่เต็มจอ) · GM.cardFocus: ใส่คลาส scr-focus ให้เกมจัดจอเน้นไพ่
  const scr=S.screen&&ph!=="lobby",side=scr&&ph!=="end"&&!(st.view&&st.view.ev&&st.view.ev.intro)&&!(GM.hideBoard&&GM.hideBoard(c))&&!(GM.scrBoard==="reveal"&&ph!=="reveal")?scrSide():"";   // GM.hideBoard: ซ่อนอันดับระหว่างเล่น (เช่น บิงโก)
  el.innerHTML=topHTML()+(scr?`<div class="scr-body ph-${ph}${side?" has-side":""}${GM.cardFocus?" scr-focus":""}"><div class="scr-main">${body}</div>${side}</div>`:body)+(S.screen?"":hostBarHTML());el.classList.toggle("scr-room",!!S.screen);el.dataset.ph=ph;el.dataset.k=st.k||"";
  // เกมใส่ <div id="pr-dock-slot"> ไว้ในแถวปุ่ม (.pr-acts) ได้: ย้ายแถบยืนยันไปไว้ตรงนั้น · ช่วงเฉลยไม่มีแถบ = ใส่ช่องว่างขนาดเท่ากันแทน (หน้าจอไม่ขยับ)
  {const slot=el.querySelector("#pr-dock-slot"),dk=el.querySelector(".dd-dock:not(.pr-hold)");if(slot){if(dk){dk.classList.add("in-slot");slot.replaceWith(dk)}else slot.outerHTML=`<div class="dd-dock watch in-slot idle" aria-hidden="true"><b>&nbsp;</b></div>`}}
  $("dd-x").onclick=askLeave;bindBody();bindHost();
  if(ph!=="lobby"&&ph!=="end"&&GM.bind)GM.bind(c);
  if(ph==="reveal"&&GM.fx&&!(st.view.ev&&st.view.ev.intro)){GM.fx(c);if(S.screen)c.stage(1200,flipBoard)}
  if(ph==="reveal")S.live=false;
  if(ph==="end")runEnd()}
function update(){const st=S.st;const c=$("dd-cnt");if(c)c.textContent=L("answered",(st.moved||[]).length,(st.who||[]).length);
  const ab=$("dd-abar");if(ab)ab.style.width=(100*(st.moved||[]).length/Math.max(1,(st.who||[]).length)).toFixed(1)+"%";
  if(st.ph==="lobby")updNames();if(GM.update)GM.update(ctx())}
function topHTML(){const st=S.st,ph=st.ph,lab=ph==="lobby"?L("lobbyH"):ph==="end"?L("finalH"):GM.label?GM.label(ctx()):"";
  const sub=[codeFmt(S.code),S.pid&&st.me?st.me.name:S.screen?L("watchTag"):L("hostTag")].filter(Boolean).join(" · ");
  // แถบเวลาจองที่ตลอดช่วงเล่น (เดิน + เฉลย): ช่วงเฉลย = ซ่อนแต่ไม่ถอดออก ไม่ให้ทั้งหน้าเด้ง 28px ทุกสเต็ป (UX_PLAY R1)
  const play=ph==="move"||(ph==="reveal"&&!(st.view&&st.view.ev&&st.view.ev.intro));
  const tm=play?`<div class="dd-timer${ph==="move"&&st.end?"":" idle"}" id="dd-timer" aria-hidden="true"><i id="dd-tbar"></i><span id="dd-tsec"></span></div>`:"";
  if(S.screen){const cnt=ph==="move"?`<div class="scr-cnt"><b id="dd-cnt">${esc(L("answered",(st.moved||[]).length,(st.who||[]).length))}</b><span class="dd-ab"><i id="dd-abar" style="width:0%"></i></span></div>`:"";
    return `<div class="scr-top"><button class="iconbtn" id="dd-x" type="button" aria-label="${esc(L("leave"))}">✕</button><span class="scr-gi" aria-hidden="true">${gIcon()}</span><div class="dd-tt"><b>${esc(L("title"))}</b><small>${esc([lab,sub].filter(Boolean).join(" · "))}</small></div>${cnt}${hostBarHTML()}${tm}</div>`}
  return `<div class="dd-top"><button class="iconbtn" id="dd-x" type="button" aria-label="${esc(L("leave"))}">✕</button><div class="dd-tt"><b>${esc(lab||L("title"))}</b><small>${esc(sub)}</small></div>${hostBarHTML(true)}</div>${tm}`}
function scrSide(){const st=S.st,b=st.board;if(!b||!b.length)return "";return `<aside class="card scr-side"><h3>🏆 ${esc(L("topH"))}</h3>${boardHTML(b,8,st.ph==="reveal",st.ph==="reveal"?S.pre:null)}</aside>`}
function miniBoard(){const st=S.st,b=st.board;if(!b||!b.length)return "";const mi=myI();const top=b.slice(0,5),meRow=b.find(x=>x.i===mi);
  return `<section class="card dd-bd"><h3>🏆 ${esc(L("topH"))}</h3>${boardHTML(top,5,false)}${meRow&&!top.includes(meRow)?`<p class="small dd-meline">… #${meRow.rank} ${esc(meRow.name)} · ${fmt(meRow.score)}</p>`:""}</section>`}
async function askLeave(){const st=S.st;if(st&&st.ph!=="end"&&st.ph!=="lobby"&&!S.screen&&(S.pid||S.hk)){const ok=await confirmBox({title:L("leaveH"),text:L("leaveT"),ok:L("leaveOk"),cancel:L("stay"),icon:"🚪"});if(!ok)return}track("leave",{ph:st&&st.ph});renderHome()}
// ---------- ล็อบบี้ ----------
function lobbyHTML(){const st=S.st,link=roomLink(S.code);let qr="";try{qr=qrSVG(link)}catch(e){}
  const codeBox=`<section class="card dd-lobby${S.pid&&!S.hk?" small":""}"><small class="eyebrow">${esc(L("codeL"))}</small><div class="dd-code">${codeFmt(S.code)}</div>${qr?`<div class="dd-qr">${qr}</div>`:""}<p class="small muted">${esc(L("scan"))}</p><p class="dd-link">${esc(link.replace(/^https?:\/\//,""))}</p>
    ${S.screen?"":`<div class="btnrow2"><button class="btn" id="lb-share" type="button">${esc(L("share"))}</button><button class="btn ghost" id="lb-copy" type="button">${esc(L("copy"))}</button></div>`}</section>`;
  const names=`<section class="card stack dd-pad dd-pl"><div class="between"><h3>👥 ${esc(L("playersH"))}</h3><span class="chip" id="dd-np">${st.players}</span></div><ul class="dd-names" id="dd-names"></ul><small class="muted">${esc(L("players",G.min,G.max))}</small></section>`;
  let ctl="";
  if(S.hk)ctl=`<section class="card stack dd-pad dd-ctl"><button class="btn xl block" id="lb-start" type="button">${esc(L("start"))}</button>${S.screen?"":`<button class="btn ghost block" id="lb-scr" type="button">${esc(L("openScr"))}</button><small class="muted">${esc(L("scrS"))}</small>`}
    ${!S.pid&&!S.screen?`<button class="btn ghost block" id="lb-join" type="button">${esc(L("joinToo"))}</button>`:""}${GM.optsLine?`<small class="muted">${esc(GM.optsLine(st.o,L))}</small>`:""}</section>`;
  else if(S.pid)ctl=`<section class="card dd-wait"><span class="spin" aria-hidden="true"></span><b>${esc(L("waitHost"))}</b><small>${esc(L("youAre",st.me?st.me.name:S.name))}</small></section>`;
  const how=`<section class="card stack dd-pad"><h3>${esc(L("howH"))}</h3><ol class="steps pr-steps">${L("how").map((x,i)=>`<li><span class="n">${i+1}</span><span>${esc(x)}</span></li>`).join("")}</ol></section>`;
  const mock=REMOTE?"":`<p class="small muted dd-mock">🤖 ${esc(L("mock"))}</p>`;
  if(S.screen)return `<div class="dd-scrlobby"><div>${codeBox}</div><div class="stack">${names}${ctl}${how}</div></div>`;
  return (S.pid&&!S.hk?ctl+names+how+codeBox:codeBox+ctl+names+how)+mock}
function updNames(){const ul=$("dd-names");if(!ul)return;const st=S.st,nm=st.names||[],me=st.me&&st.me.name;const sig=nm.join("\n")+"|"+(S.hk?1:0);const np=$("dd-np");if(np)np.textContent=st.players;
  if(ul.dataset.sig===sig)return;const old=new Set((ul.dataset.sig||"").split("|")[0].split("\n"));ul.dataset.sig=sig;
  ul.innerHTML=nm.length?nm.map(n=>`<li class="${n===me?"me":""}${ul.dataset.init&&!old.has(n)?" new":""}"><span>${esc(n)}</span>${S.hk&&n!==me?`<button class="dd-kick" type="button" data-k="${esc(n)}" aria-label="${esc(L("kickA",n))}">✕</button>`:""}</li>`).join(""):`<li class="none">${esc(L("nobody"))}</li>`;
  ul.dataset.init="1";
  ul.querySelectorAll("[data-k]").forEach(b=>b.onclick=async()=>{const n=b.dataset.k;const ok=await confirmBox({title:L("kickQ",n),text:L("kickT"),ok:L("kickOk"),cancel:L("stay"),icon:"👋"});if(!ok)return;const j=await hostAct("kick",{name:n});if(j&&j.ok)toast(L("kicked",n))})}
function gIcon(){const s=GM.img&&window.BB_ICONS&&BB_ICONS[GM.img];return s?`<img src="${s}" alt="" style="width:1.2em;height:1.2em;object-fit:contain;vertical-align:-.22em">`:GM.icon}
function introHTML(){const st=S.st;return `<section class="dd-intro"><span class="dd-gic" aria-hidden="true">${gIcon()}</span><h2>${esc(L("title"))}</h2><p>${esc(L("tagline"))}</p><div class="dd-cd" id="dd-cd" aria-live="polite">${Math.max(1,Math.ceil((st.end-sn())/1000))}</div><small class="muted">${esc(L("youAre",st.me?st.me.name:L("watchTag")))}</small></section>`}
// ---------- แถบยืนยัน ----------
function dockHTML(c){const st=S.st,bar=`<span class="dd-ab"><i id="dd-abar" style="width:0%"></i></span>`;
  if(c.myTurn){if(c.locked)return `<div class="dd-dock locked"><b>🔒 ${esc(L("locked"))}</b><small id="dd-cnt">${esc(L("answered",(st.moved||[]).length,(st.who||[]).length))}</small>${bar}</div>`;
    if(!GM.confirm||GM.confirm(c))return `<div class="dd-dock"><button class="btn block" id="dd-ok" type="button"${S.sel==null?" disabled":""}>${esc(GM.okLabel?GM.okLabel(c):L("confirm"))}</button><small class="muted">${esc(L("canChange"))}</small>${bar}</div>`;
    return `<div class="dd-dock watch"><b id="dd-cnt">${esc(L("answered",(st.moved||[]).length,(st.who||[]).length))}</b>${bar}</div>`}
  if(S.screen)return "";
  // .wl = ข้อความรอ (ในแถวปุ่มของเกม #pr-dock-slot โชว์แทนตัวนับ "ส่งแล้ว x/y" ให้สูงเท่าปุ่ม)
  return `<div class="dd-dock watch"><b id="dd-cnt">${esc(L("answered",(st.moved||[]).length,(st.who||[]).length))}</b>${bar}${c.ply?`<small class="muted wl">${esc(GM.waitLabel?GM.waitLabel(c):L("notYourTurn"))}</small>`:""}</div>`}
function bindBody(){const ok=$("dd-ok");if(ok)ok.onclick=()=>submit(S.sel);
  const sh=$("lb-share");if(sh)sh.onclick=async()=>{const link=roomLink(S.code),text=L("shareText",codeFmt(S.code));if(navigator.share){try{await navigator.share({text,url:link});return}catch(e){}}copyTxt(text+" "+link)};
  const cp=$("lb-copy");if(cp)cp.onclick=()=>copyTxt(roomLink(S.code));
  const sc=$("lb-scr");if(sc)sc.onclick=()=>{window.open(screenUrl(S.code),"_blank");track("big_screen")};
  const st2=$("lb-start");if(st2)st2.onclick=async()=>{const p=S.st.players;if(p<G.min){toast(L("needMin",G.min));return}st2.disabled=true;const j=await hostAct("start");if(!j)st2.disabled=false;else track("game_start",{n:p})};
  const jt=$("lb-join");if(jt)jt.onclick=()=>{const ov=overlay(`<h2>🙋 ${esc(L("joinToo"))}</h2><input class="dd-in" id="ov-n" maxlength="16" value="${esc(store.get("ddName",""))}" placeholder="${esc(L("yourName"))}" autocomplete="nickname"><p class="msg" id="ov-m" role="alert"></p><div class="btnrow2"><button class="btn ghost" id="ov-c" type="button">${esc(L("close"))}</button><button class="btn" id="ov-ok" type="button">${esc(L("joinBtn"))}</button></div>`,{label:L("joinToo")});
    const go=()=>{const n=cleanName($("ov-n").value);if(!n){$("ov-m").textContent=L("needName");return}store.set("ddName",n);ov.close();doJoin(S.code,n,false,null)};$("ov-ok").onclick=go;$("ov-c").onclick=ov.close;$("ov-n").onkeydown=e=>{if(e.key==="Enter")go()}}}
async function submit(m){const st=S.st;if(!st||!S.pid||S.busy||st.ph!=="move")return;if(m==null){toast(L("pickFirst"));return}
  S.busy=true;const b=$("dd-ok");if(b)b.disabled=true;
  try{await api("/api/pr/move",{code:S.code,pid:S.pid,n:st.n,m});Sound.play("lock");if(S.st&&S.st.n===st.n&&S.st.me&&S.st.me.m==null){S.st.me.m=m;S.st.moved=(S.st.moved||[]).concat([S.st.me.i])}track("move",{k:st.k});draw();pollNow()}
  catch(e){if(e.code==="locked")pollNow();else{toast(errMsg(e));if(b)b.disabled=false;if(e.code==="closed")pollNow()}}
  finally{S.busy=false}}
// ---------- ปุ่มคนคุมเกม ----------
// แถบคนคุมห้อง: มือถือ = แถบล่าง (ติดขอบล่าง) · จอกว้าง ≥ 900px = ปุ่มเล็กมุมขวาบนใน .dd-top (mini) ไม่บังปุ่มเล่น (11 พ.ย. 2569)
function hostBarHTML(mini){if(!S.hk)return "";const st=S.st,ph=st.ph,h=(k,cls,t)=>mini?`<button class="btn ${cls}" data-hb="${k}" type="button">${esc(t)}</button>`:`<button class="btn ${cls}" id="hb-${k}" type="button">${esc(t)}</button>`;
  const wrap=(b,c="")=>mini?`<div class="pr-hmini${c}" role="group" aria-label="${esc(L("hostTag"))}">${b}</div>`:`<div class="dd-hbar pr-hbb${c}" role="group" aria-label="${esc(L("hostTag"))}">${b}</div>`;
  if(ph==="reveal"&&st.hold)return wrap(h("next",mini?"sm":"xl",L("nextHand"))+h("end","ghost sm",L("endGame"))," hold");
  if(ph!=="move"&&ph!=="reveal")return "";
  // เล่นกับบอท: มีแค่ปุ่มเล็ก "จบเกม" มุมขวาบนทุกขนาดจอ (ไม่มีแถบล่าง ไม่บังปุ่มเล่น)
  if(SOLO)return mini?wrap(h("end","ghost sm",L("endGame"))," solo"):"";
  // ช่วงเฉลย: ปุ่มชุดเดิมอยู่ที่เดิม · "ข้าม" ใช้ไม่ได้ = ซ่อนแต่จองที่ (แถบบนไม่ยืด/หดทุกสเต็ป)
  return wrap(h("skip",(mini?"ghost sm":"")+(ph==="move"?"":" pr-hid"),L("skip"))+h("end","ghost sm",L("endGame")))}
function bindHost(){const q=k=>[...document.querySelectorAll(`#hb-${k},[data-hb="${k}"]`)];
  q("skip").forEach(sk=>sk.onclick=async()=>{sk.disabled=true;if(!await hostAct("skip"))sk.disabled=false});
  q("end").forEach(en=>en.onclick=async()=>{const ok=await confirmBox({title:L("endQ"),text:L("endT"),ok:L("endOk"),cancel:L("stay"),icon:"🏁"});if(ok)hostAct("end")});
  q("next").forEach(nx=>nx.onclick=async()=>{nx.disabled=true;if(!await hostAct("next"))nx.disabled=false});
  const pa=$("hb-again");if(pa)pa.onclick=playAgain}
async function hostAct(act,extra={}){if(!S.hk)return null;try{const j=await api("/api/pr/host",{code:S.code,key:S.hk,act,...extra});pollNow();return j}catch(e){toast(errMsg(e));pollNow();return null}}
// ---------- อันดับ / จบเกม ----------
const rkIcon=r=>r===1?"🥇":r===2?"🥈":r===3?"🥉":String(r);
function boardHTML(b,max,anim,pre){const pm=pre?new Map(pre.map(x=>[x.name,x.score])):null,mi=myI();
  return `<ol class="dd-board${anim?" anim":""}" id="dd-board">${b.slice(0,max).map(x=>{const dl=pm?x.score-(pm.get(x.name)||0):0,me=x.i===mi&&!!S.pid;return `<li class="${me?"me":""}" data-n="${esc(x.name)}"><span class="rk">${rkIcon(x.rank)}</span><b>${esc(x.name)}${me?` <small>(${esc(L("you"))})</small>`:""}</b>${dl>0?`<em class="dl">+${dl}</em>`:dl<0?`<em class="dl neg">${dl}</em>`:""}<span class="sc" data-v="${x.score}">${fmt(x.score)}</span></li>`}).join("")}</ol>`}
// .anim li เริ่มที่ opacity 0 → ต้องใส่ go (ไม่ใส่ = อันดับจอใหญ่ช่วงเฉลยว่างเปล่า)
function flipBoard(){const ol=$("dd-board");if(!ol)return;ol.classList.add("go");const pre=S.pre||[],idx={};pre.forEach((x,i)=>{idx[x.name]={i,s:x.score}});const lis=[...ol.children],h=lis[0]?lis[0].offsetHeight+8:48;
  lis.forEach((li,i)=>{const p=idx[li.dataset.n],sc=li.querySelector(".sc");if(p)countTo(sc,+sc.dataset.v,1000,p.s);const d=((p?Math.min(p.i,lis.length):lis.length)-i)*h;
    if(d&&!reduced()){li.style.transition="none";li.style.transform=`translateY(${d}px)`;requestAnimationFrame(()=>requestAnimationFrame(()=>{li.style.transition="transform 1s cubic-bezier(.2,.8,.2,1)";li.style.transform=""}))}})}
function podiumHTML(b){const top=b.slice(0,3),ord=[top[1],top[0],top[2]],mi=myI();
  return `<div class="dd-podium">${ord.map((x,i)=>x?`<div class="pod p${[2,1,3][i]}${x.i===mi&&S.pid?" me":""}" style="--d:${[700,1300,200][i]}ms"><span class="pn">${esc(x.name)}</span><span class="ps">${fmt(x.score)}</span><div class="blk"><b>${rkIcon(x.rank)}</b></div></div>`:`<div class="pod none"></div>`).join("")}</div>`}
function endHTML(){const st=S.st,b=st.board||[],mi=myI(),me=b.find(x=>x.i===mi);
  const mine=S.pid&&me&&!S.screen?`<section class="card dd-mine good"><small>${esc(L("youPlaced",me.rank))}</small><b class="pts">${fmt(me.score)}</b><small>${esc(L("rankOf",me.rank,b.length))}</small></section>`:"";
  return `<section class="dd-final${S.screen?" big":""}"><small class="eyebrow">${esc(L("title"))} · ${codeFmt(S.code)}</small><h2>🏆 ${esc(L("finalH"))}</h2>${podiumHTML(b)}${GM.endExtra?GM.endExtra(ctx()):""}${boardHTML(b,S.screen?10:40)}</section>${mine}
    ${S.hk&&!S.screen?`<div class="dd-hbar"><button class="btn xl" id="hb-again" type="button">↻ ${esc(L("playAgain"))}</button></div>`:S.pid&&!S.screen?`<p class="pr-againwait muted small">⏳ ${esc(L("againWait"))}</p>`:""}${S.screen?"":`<div class="btnrow2"><button class="btn ghost" id="pr-eh" type="button">🏠 ${esc(L("home"))}</button><a class="btn ghost" href="${LINKS.home}">🎮 ${esc(L("otherGames"))}</a></div>`}`}
function runEnd(){const eh=$("pr-eh");if(eh)eh.onclick=renderHome;const st=S.st,b=st.board||[],me=b.find(x=>x.i===myI());if(me&&me.rank===1&&S.pid)Sound.play("win")}
async function playAgain(){const b=$("hb-again");if(b)b.disabled=true;hostAct("again").then(j=>{if(j){track("room_again");toast(L("againOk"),2500)}else if(b)b.disabled=false})}
// ===================== เริ่ม =====================
function applyLang(){document.documentElement.lang=UI;document.querySelectorAll("[data-i]").forEach(el=>{const v=L(el.dataset.i);if(typeof v==="string")el.textContent=v});
  $("lg-th").setAttribute("aria-pressed",String(UI==="th"));$("lg-en").setAttribute("aria-pressed",String(UI==="en"));$("snd").textContent=Sound.on?"🔊":"🔇";$("snd").setAttribute("aria-label",L("sound"));$("snd").setAttribute("aria-pressed",String(Sound.on))}
document.querySelectorAll(".lang [data-lg]").forEach(b=>b.onclick=()=>{if(UI===b.dataset.lg)return;UI=b.dataset.lg;store.set("esqLang",UI);applyLang();
  if(S.alive&&S.st){S.key="";draw()}else if(!$("v-home").hidden)renderHome();else if(S.code&&$("pr-jf")){joinForm(S.code,$("pr-jn").value)}});
$("snd").onclick=()=>{Sound.toggle();applyLang()};
document.addEventListener("pointerdown",()=>Sound.unlock(),{once:true,capture:true});
document.addEventListener("visibilitychange",()=>{if(!document.hidden)pollNow()});
window.addEventListener("beforeunload",e=>{if(inGame()){e.preventDefault();e.returnValue=""}});
applyLang();
{const q=new URLSearchParams(location.search),c=normCode(q.get("room"));if(c.length===6)enterRoom(c,{screen:q.get("screen")==="1"});else renderHome()}
