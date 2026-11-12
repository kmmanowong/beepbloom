// ===================== DESK DUEL · หน้าเกม (ปาร์ตี้ออฟฟิศ หลายมือถือ + จอใหญ่ · โพลสถานะจาก /api/dd/*) =====================
const REMOTE=__REMOTE__, BANK=__DDDATA__, VBANK=__DDVDATA__;
const LINKS={home:"__LINK_HOME__"}, SITE="__SITE__", COVER="__DDCOVER__";
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const store={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
const sstore={get(k,d){try{const v=sessionStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{sessionStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let UI=store.get("esqLang",null)||((navigator.language||"").toLowerCase().startsWith("th")?"th":"en");
{const q=new URLSearchParams(location.search).get("lang");if(q==="th"||q==="en")UI=q}
const L=(k,...a)=>{const v=I18N[UI][k]??I18N.th[k];return typeof v==="function"?v(...a):v};
const track=(name,props={})=>{try{window.dispatchEvent(new CustomEvent("beepbloom:analytics",{detail:{game:"desk-duel",name,...props,t:Date.now()}}))}catch(e){}};
const C=makeDDCore(BANK,VBANK);
// ภาพของบนโต๊ะ (dd/art/items) · โหลดล่วงหน้าทั้งชุด เพราะช่วงดูโต๊ะมีแค่ 8 วินาที
const ART="__DDART__",ARTV="__DDARTV__",itemImg=i=>`<img src="${ART}items/${C.ITEMS[i][0]}.webp?v=${ARTV}" alt="" width="200" height="200" draggable="false" decoding="async">`;
try{C.ITEMS.forEach(x=>{const im=new Image();im.src=ART+"items/"+x[0]+".webp?v="+ARTV})}catch(e){}
// ภาพเป่ายิ้งฉุบ (dd/art/rps) · 0 ค้อน · 1 กระดาษ · 2 กรรไกร · โหลดล่วงหน้า
const RPSK=["rock","paper","scissors"],rpsSrc=(kind,a)=>ART+"rps/"+kind+(a==null?"":"-"+RPSK[a])+".webp?v="+ARTV;
const rpsImg=(kind,a,cls)=>`<img${cls?` class="${cls}"`:""} src="${rpsSrc(kind,a)}" alt="" draggable="false" decoding="async">`;
try{["btn","chip","hand"].forEach(k=>[0,1,2].forEach(a=>{new Image().src=rpsSrc(k,a)}));["vs","win","lose","draw","burst-gold","burst-blue","burst-fire"].forEach(k=>{new Image().src=rpsSrc(k)})}catch(e){}
const fmt=n=>Math.round(n||0).toLocaleString("en-US");
const reduced=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
const ALPH="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const normCode=s=>[...String(s||"").toUpperCase()].filter(c=>ALPH.includes(c)).join("").slice(0,6);
const codeFmt=c=>String(c||"").slice(0,3)+"-"+String(c||"").slice(3);
const cleanName=s=>[...String(s||"").replace(/[\u0000-\u001f<>]/g,"").replace(/\s+/g," ").trim()].slice(0,16).join("");
const GIC={m:"🧐",c:"🔍",d:"🦄",u:"🔢",e:"🍬",t:"⏱️",v:"🗳️",b:"🧧",f:"🎣",r:"✊",s:"🦾"};   // อีโมจิที่ bb_icons.js แทนด้วยไอคอนของเกม (🧧 ประมูลลับ · 🦾 เอาตัวรอด)
// เกมที่เลือกในห้อง (g จาก state) → ชนิดเกมตามลำดับ · s = เป่ายิ้งฉุบเอาตัวรอด (ด่านสุดท้าย)
const gList=g=>g?["m","c","d","u","v","e","t","b","f"].filter(t=>g[t]>0).concat(g.r?[g.rps==="survive"?"s":"r"]:[]):["m","d","e"];
const RMIN={m:.75,c:.7,d:.7,u:.55,e:.7,t:.8,v:.6,b:.7,f:.8,r:.4,s:3};   // นาทีต่อรอบโดยประมาณ (เอาตัวรอดหลายตา)
const planInfo=g=>{const pl=C.plan(g||3);return {n:pl.length,min:Math.max(1,Math.round(pl.reduce((a,t)=>a+RMIN[t],0)))}};
// เลขรอบที่แสดง: ด่านเอาตัวรอดนับเป็น 1 รอบ (ตาที่งอกเพิ่มระหว่างเล่นไม่นับเป็นรอบใหม่)
const baseN=pl=>pl.filter(t=>t!=="s").length+(pl.includes("s")?1:0);
const roundNo=(pl,r)=>pl[r]==="s"?baseN(pl):r+1;
// ตกปลา: ภาพปลา (ตามชนิด 0–4) และอุปสรรค (0 พายุ · 1 รองเท้าเก่า · 2 จระเข้)
const FI=["🐟","🐠","🦐","🦀","🐋"],FH=["⛈️","👢","🐊"];
// ป้ายเลข 1–20 (assets/icons/num-*.webp ผ่าน window.BB_ICONS) · ไม่มีภาพ = ตัวเลขธรรมดา
const numIc=n=>window.BB_ICONS&&window.BB_ICONS["num-"+n]||null;
const numHTML=n=>{const ic=numIc(n);return ic?`<img class="nimg" src="${ic}" alt="" width="96" height="96" draggable="false"><span class="sr-only">${n}</span>`:String(n)};
const gIcon=t=>t==="r"||t==="s"?rpsImg("chip",0,"gi"):GIC[t];   // ใช้ในที่ที่เป็น HTML เท่านั้น
const gName=t=>I18N[UI].g[t][0];
// ภาษาเนื้อหา: มือถือใช้ภาษาที่เลือก · จอใหญ่ใช้ภาษาของห้อง (แสดงอีกภาษาเป็นบรรทัดรอง)
const CL=()=>S.screen&&S.st&&S.st.lang?S.st.lang:UI;
const tx=p=>p?(CL()==="th"?p[0]:p[1])||p[0]:"";
const tx2=p=>p?(CL()==="th"?p[1]:p[0])||"":"";
const itemName=i=>C.ITEMS[i][CL()==="th"?1:2];
const rpsName=a=>I18N[CL()==="th"?"th":"en"].rps[a];
// ---------- เสียงเอฟเฟกต์ (สังเคราะห์ด้วย WebAudio แบบเดียวกับ ROUND PAW PARTY) ----------
const Sound=(()=>{let on=store.get("esqSound",true)!==false,ctx=null;
  const ensure=()=>{if(!ctx){try{ctx=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return null}}if(ctx.state==="suspended")ctx.resume();return ctx};
  function tone(f,d,type,vol,when,slide){const c=ensure();if(!c)return;const t0=c.currentTime+(when||0),o=c.createOscillator(),g=c.createGain();o.type=type||"sine";o.frequency.setValueAtTime(f,t0);
    if(slide)o.frequency.exponentialRampToValueAtTime(slide,t0+d);g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(vol||.07,t0+.008);g.gain.exponentialRampToValueAtTime(.0001,t0+d);o.connect(g).connect(c.destination);o.start(t0);o.stop(t0+d+.02)}
  let nb=null;function noise(d,vol,when,type,from,to,q){const c=ensure();if(!c)return;if(!nb){nb=c.createBuffer(1,c.sampleRate,c.sampleRate);const x=nb.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=Math.random()*2-1}
    const t0=c.currentTime+(when||0),s=c.createBufferSource(),fl=c.createBiquadFilter(),g=c.createGain();s.buffer=nb;fl.type=type||"bandpass";fl.Q.value=q||1.2;fl.frequency.setValueAtTime(from,t0);if(to)fl.frequency.exponentialRampToValueAtTime(to,t0+d);
    g.gain.setValueAtTime(.0001,t0);g.gain.exponentialRampToValueAtTime(vol,t0+d*.35);g.gain.exponentialRampToValueAtTime(.0001,t0+d);s.connect(fl).connect(g).connect(c.destination);s.start(t0,Math.random()*.5);s.stop(t0+d+.05)}
  const fx={click:()=>tone(660,.05,"triangle",.035),pick:()=>tone(880,.05,"triangle",.04,0,1100),
    lock:()=>{tone(520,.07,"square",.03);tone(1040,.14,"triangle",.05,.06)},
    tick:()=>{tone(1100,.03,"square",.022);noise(.03,.05,0,"highpass",3200,0,.7)},tock:()=>tone(700,.07,"square",.025),
    go:()=>[523,784,1047].forEach((f,i)=>tone(f,.12,"triangle",.05,i*.07)),cover:()=>noise(.35,.1,0,"bandpass",2400,300,.9),
    drum:()=>{for(let i=0;i<16;i++)noise(.05,.03+i*.005,i*.055,"bandpass",900,0,1.2)},bar:()=>tone(440+Math.random()*400,.06,"triangle",.03),
    sting:()=>{[392,523,659,784].forEach((f,i)=>tone(f,.2,"sawtooth",.028,i*.06));tone(1047,.4,"triangle",.05,.26);noise(.6,.05,.24,"highpass",5000,0,.5)},
    ok:()=>{tone(784,.09,"triangle",.05);tone(1175,.16,"triangle",.05,.08)},no:()=>tone(220,.22,"sawtooth",.035,0,150),
    win:()=>[784,988,1175,1568].forEach((f,i)=>tone(f,.16,"triangle",.06,i*.11))};
  return {get on(){return on},toggle(){on=!on;store.set("esqSound",on);if(on){ensure();fx.click()}return on},play(k){if(on&&fx[k])try{fx[k]()}catch(e){}},unlock(){if(on)ensure()}}})();
// ---------- ห้องที่เคยเข้า (จำ pid / hostKey ต่อรหัสห้อง: รีโหลดหรือปิดหน้าแล้วกลับมาเล่นต่อได้) ----------
const ROOMS={all(){const o=store.get("ddRooms",{}),now=Date.now();let ch=false;for(const k in o)if(now-(o[k].t||0)>12*36e5){delete o[k];ch=true}if(ch)store.set("ddRooms",o);return o},
  get(c){return this.all()[c]||null},put(c,p){const o=this.all();o[c]=Object.assign(o[c]||{},p,{t:Date.now()});store.set("ddRooms",o)},del(c){const o=this.all();delete o[c];store.set("ddRooms",o)}};
const loadSel=r=>{const x=sstore.get("ddSel",null);return x&&x.code===S.code&&x.r===r&&x.pid===S.pid?x.a:null};
const saveSel=()=>sstore.set("ddSel",{code:S.code,r:S.st?S.st.r:-1,pid:S.pid,a:S.sel});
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
const siteBase=()=>REALWEB?location.origin:SITE;
const roomLink=code=>siteBase()+"/games/desk-duel?room="+code;
const screenUrl=code=>{const u=new URL(location.href);u.search="";u.hash="";u.searchParams.set("room",code);u.searchParams.set("screen","1");return u.href};
const copyTxt=async t=>{try{await navigator.clipboard.writeText(t);toast(L("copied"));return true}catch(e){toast(L("noCopy"));return false}};
function setURL(code,screen){try{const u=new URL(location.href);if(code)u.searchParams.set("room",code);else u.searchParams.delete("room");if(screen)u.searchParams.set("screen","1");else u.searchParams.delete("screen");history.replaceState(null,"",u.href)}catch(e){}}
__QR__
// ===================== เรียก API (เว็บจริง = fetch · พรีวิวในเครื่อง = makeMock) =====================
let MOCK=null;
async function api(path,body){
  if(!REMOTE){MOCK=MOCK||makeMock();const r=await MOCK.call("POST",path,body||{});if(r.s>=400)throw {code:r.j.error,status:r.s};return r.j}
  let r;try{r=await fetch(path,{method:"POST",cache:"no-store",headers:{"content-type":"application/json"},body:JSON.stringify(body||{})})}catch(e){throw {code:"net"}}
  let j=null;try{j=await r.json()}catch(e){}if(!r.ok||!j)throw {code:(j&&j.error)||(j?"net":"no_api"),status:r.status};return j}
async function apiGet(path,q){
  if(!REMOTE){MOCK=MOCK||makeMock();const r=await MOCK.call("GET",path,q||{});if(r.s>=400)throw {code:r.j.error,status:r.s};return r.j}
  let r;try{r=await fetch(path+"?"+new URLSearchParams(q||{}).toString(),{cache:"no-store"})}catch(e){throw {code:"net"}}
  let j=null;try{j=await r.json()}catch(e){}if(!r.ok||!j)throw {code:(j&&j.error)||(j?"net":"no_api"),status:r.status};return j}
const errMsg=e=>(L("e")[e&&e.code])||L("e").net;

// ===================== MOCK BACKEND (เฉพาะพรีวิวในเครื่องที่ไม่มี /api) =====================
// จำลอง /api/dd/* ตามสัญญาเดียวกับ dd_server.js · เก็บสถานะใน localStorage (แท็บจอใหญ่เห็นห้องเดียวกัน รีโหลดแล้วเล่นต่อได้) · บอท 5 ตัวตอบในเวลาสุ่ม
function makeMock(){
  const KEY="ddMock1",TTL=12*36e5,BOTS=[["น้องนก","Nok"],["พี่บี","Bee"],["มิ้นท์","Mint"],["พลอย","Ploy"],["โทนี่","Tony"]];
  const load=()=>store.get(KEY,{rooms:{}}),save=d=>store.set(KEY,d);
  const hex=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(x=>x.toString(16).padStart(2,"0")).join("");
  const rnd=(...k)=>C.rng(C.hashStr(k.join("|")))();
  const J=(j,s=200)=>({s,j:JSON.parse(JSON.stringify(j))}),E=(e,s=400)=>J({error:e},s);
  const ansOf=(st,r)=>st.ans[r]||(st.ans[r]={});
  // ddCounts: ด่านเอาตัวรอดนับเฉพาะคนที่ยังไม่ตก
  const cnts=st=>{const A=st.ans[st.r]||{},surv=st.sv&&st.plan[st.r]==="s";return {answered:Object.keys(A).length,players:surv?st.sv.alive.length:st.players.length}};
  function phase(st,now){if(st.r<0)return {ph:"lobby",end:0};if(st.over)return {ph:"end",end:0};if(!st.start)return {ph:"rules",end:0};const t=st.plan[st.r],c=cnts(st);
    const early=c.players>0&&c.answered>=c.players&&now>=st.start+C.CFG.INTRO+C.answerFrom(t);return C.phaseAt(t,st.start,now,early||st.revealed===st.r)}
  const survStart=st=>{const ps=st.players.map(p=>p.pid);st.sv={all:ps,alive:ps.slice(),out:{},t:0,now:[],done:false}};
  function bots(st,now){if(st.r<0||st.over||!st.start||st.revealed===st.r||st.scored>=st.r)return;const t=st.plan[st.r],from=st.start+C.CFG.INTRO+C.answerFrom(t),dur=C.phases(t).slice(-1)[0][1];if(now<from)return;
    const rd=C.round(st.seed,st.plan,st.r),A=ansOf(st,st.r);
    st.players.forEach((p,b)=>{if(!p.bot||A[p.pid])return;if(t==="s"&&!(st.sv&&st.sv.alive.includes(p.pid)))return;const at=from+dur*(.12+.75*rnd(st.seed,st.r,b,"t"));if(now<at)return;const x=rnd(st.seed,st.r,b,"a");let a;
      if(t==="m")a=x<.55?rd.ans:Math.floor(rnd(st.seed,st.r,b,"m")*4);else if(t==="c")a=x<.5?rd.cell:Math.floor(rnd(st.seed,st.r,b,"c")*12);else if(t==="u")a=1+Math.floor(x*7);else if(t==="f")a=2+Math.floor(x*6);else if(t==="t")a=Math.round(rd.T*1000*(.75+.5*x));else if(t==="d")a=Math.floor(x*6);else if(t==="r"||t==="s")a=Math.floor(x*3);else if(t==="v")a=Math.floor(x*rd.opts.length);else if(t==="b")a=Math.round(15+70*x);else a=Math.max(0,Math.round(rd.n*(.7+.6*x)));A[p.pid]={a,pts:null}})}
  function score(st){if(st.scored>=st.r)return;const rd=C.round(st.seed,st.plan,st.r),AA=ansOf(st,st.r),rs=Object.values(AA);if(rd.t==="s"){scoreSurv(st,AA);return}
    const as=rs.map(x=>x.a),D=rd.t==="d"?C.scoreD(rd,as):rd.t==="r"?C.scoreR(as):rd.t==="v"?C.scoreV(rd,as):rd.t==="b"?C.scoreB(as):C.isNew(rd.t)?{pts:C.ptsNew(rd,as)}:null;
    for(const x of rs)x.pts=rd.t==="m"?C.scoreM(rd,x.a):rd.t==="e"?C.scoreE(rd,x.a):D.pts(x.a);st.scored=st.r;st.revealed=st.r}
  // ddScoreSurv: ตัดคนแพ้/ไม่ออกมือ · ยังเกิน keep → ต่อตาใหม่ (plan งอก) · จบด่าน → แจกคะแนนตามลำดับที่อยู่รอด
  function scoreSurv(st,AA){const sv=st.sv,alive=new Set(sv.alive),A=new Map(Object.entries(AA).filter(([p])=>alive.has(p)).map(([p,x])=>[p,x.a]));let out=[];
    if(A.size){const lose=new Set(C.rpsOut([...A.values()]).out);out=sv.alive.filter(p=>!A.has(p)||lose.has(A.get(p)));
      if(out.length>=sv.alive.length)out=sv.alive.filter(p=>!A.has(p)).length<sv.alive.length?sv.alive.filter(p=>!A.has(p)):[]}
    for(const p of out)sv.out[p]=sv.t;sv.alive=sv.alive.filter(p=>!out.includes(p));sv.now=out;sv.t++;
    const G=C.games(st.g||st.k);sv.done=sv.alive.length<=G.keep||sv.t>=C.CFG.R.cap;
    if(sv.done){const N=sv.all.length,outs=Object.values(sv.out),pts=p=>alive.has(p)&&!(p in sv.out)?100:N>1?Math.round(100*outs.filter(t=>t<sv.out[p]).length/(N-1)):0;
      for(const p of sv.all){if(AA[p])AA[p].pts=pts(p);else AA[p]={a:-1,pts:pts(p)}}}
    else{st.plan.push("s");for(const x of Object.values(AA))x.pts=0}
    st.scored=st.r;st.revealed=st.r}
  function board(st){const rows=st.players.map(p=>({pid:p.pid,name:p.name,joined:p.joined,score:Object.values(st.ans).reduce((s,A)=>s+((A[p.pid]&&A[p.pid].pts)||0),0)})).sort((a,b)=>b.score-a.score||a.joined-b.joined);
    let rank=0,prev=null;return rows.map((x,i)=>{if(x.score!==prev){rank=i+1;prev=x.score}return {pid:x.pid,name:x.name,score:x.score,rank}})}
  function view(st,ph,rd){if(!rd)return null;const v={t:rd.t};
    if(ph==="rules"){if(rd.t==="r"||rd.t==="s"){const G=C.games(st.g||st.k);v.mode=G.rps;v.keep=G.keep}return v}
    if(C.isNew(rd.t))return C.viewNew(rd,ph);
    if(rd.t==="m"){if(ph==="show"||ph==="reveal")v.desk=rd.desk;if(ph==="answer"||ph==="reveal"){v.after=rd.desk.filter((_,i)=>i!==rd.miss);v.choices=rd.choices}if(ph==="reveal"){v.ans=rd.ans;v.miss=rd.miss}}
    else if(rd.t==="d"){v.q=rd.q;v.opts=rd.opts;if(ph==="reveal")v.ok=rd.ok}
    else if(rd.t==="v"){v.q=rd.q;v.opts=rd.opts}
    else if(rd.t==="b"){}
    else if(rd.t==="r"||rd.t==="s"){const G=C.games(st.g||st.k);v.mode=G.rps;v.keep=G.keep;
      if(rd.t==="s"&&st.sv){v.alive=st.sv.alive.length;v.all=st.sv.all.length;v.throw=st.sv.t+(ph==="reveal"?0:1);if(ph==="reveal"){v.done=st.sv.done;v.outNow=st.sv.now.length}}}
    else{v.jar=rd.jar;v.n=ph==="reveal"?rd.n:null;v.x=rd.n^(rd.jar&1023)}return v}
  async function call(m,path,b){await new Promise(r=>setTimeout(r,40+Math.random()*90));const d=load(),now=Date.now();
    for(const c in d.rooms)if(now-d.rooms[c].created>TTL)delete d.rooms[c];
    if(path==="/api/dd/rooms"&&m==="POST"){const g=C.games(b.games&&typeof b.games==="object"?b.games:Number.isInteger(b.k)&&b.k>=1&&b.k<=5?b.k:3),k=Math.max(g.m,g.d,g.e,g.r);   // ตามเซิร์ฟเวอร์ (ไม่รวม v b)
      if(!C.plan(g).length)return E("no_games");const lang=b.lang==="en"?"en":"th",key=hex(16);let code;do{code=[...crypto.getRandomValues(new Uint8Array(6))].map(x=>ALPH[x%ALPH.length]).join("")}while(d.rooms[code]);
      const st={code,hk:key,lang,k,g,plan:C.plan(g),seed:Math.floor(Math.random()*2**31),r:-1,start:0,scored:-1,revealed:-1,over:false,created:now,players:BOTS.map((x,i)=>({pid:hex(12),name:x[lang==="en"?1:0],joined:now+i,bot:true})),ans:{}};
      d.rooms[code]=st;save(d);return J({code,hostKey:key,k,g,lang,n:st.plan.length},201)}
    const code=normCode(b.code);if(code.length!==6)return E("bad");const st=d.rooms[code];if(!st)return E("not_found",404);
    bots(st,now);
    const done=x=>{save(d);return x};
    if(path==="/api/dd/join"&&m==="POST"){const pid=String(b.pid||""),name=cleanName(b.name);
      const meP=st.players.find(p=>p.pid===pid);if(meP)return done(J({pid,name:meP.name,back:true}));if(!name)return E("name_bad");
      const same=st.players.find(p=>p.name.toLowerCase()===name.toLowerCase());if(same)return b.reclaim===true?done(J({pid:same.pid,name,back:true})):E("name_taken",409);
      if(st.players.length>=C.CFG.MAX_PLAYERS)return E("full",409);const np=hex(12);st.players.push({pid:np,name,joined:now});return done(J({pid:np,name},201))}
    if(path==="/api/dd/state"&&m==="GET"){const pid=String(b.pid||"");let {ph,end}=phase(st,now);if(ph==="reveal")score(st);
      const rd=st.r>=0&&!st.over?C.round(st.seed,st.plan,st.r):null,A=rd?ansOf(st,st.r):{};
      const cn=rd?cnts(st):{answered:0,players:st.players.length};
      const out={code,lang:st.lang,k:st.k,g:C.games(st.g||st.k),n:st.plan.length,plan:st.plan,r:st.r,ph,end,now,start:st.start,intro:C.CFG.INTRO,players:cn.players,answered:cn.answered,view:view(st,ph,rd)};
      if(pid){const me=st.players.find(p=>p.pid===pid);out.me=me?{name:me.name}:null;if(me&&rd){const a=A[pid];out.me.a=a?a.a:null;if(ph==="reveal")out.me.pts=a&&a.pts!=null?a.pts:0;
        if(st.sv&&st.plan[st.r]==="s"){out.me.alive=st.sv.alive.includes(pid);out.me.inSurv=st.sv.all.includes(pid);out.me.outNow=st.sv.now.includes(pid)}}}
      if(ph==="reveal"&&rd&&C.isNew(rd.t)){const nm=new Map(st.players.map(p=>[p.pid,p.name]));out.dist=C.distNew(rd,Object.entries(A).map(([p,x])=>({a:x.a,name:nm.get(p)})))}
      else if(ph==="reveal"&&rd){const rs=Object.values(A);if(rd.t==="e"){const g=rs.map(x=>x.a).sort((x,y)=>x-y);out.dist={guesses:g.slice(0,200),best:rs.length?Math.max(...rs.map(x=>x.pts||0)):0}}
        else if(rd.t==="b"){const B=C.scoreB(rs.map(x=>x.a));out.dist={bids:rs.map(x=>x.a).sort((x,y)=>x-y).slice(0,200),avg:B.avg,win:B.win,winners:rs.filter(x=>x.a===B.win).length}}
        else if(rd.t==="v"){const V=C.scoreV(rd,rs.map(x=>x.a));out.dist={cnt:V.cnt,top:V.top}}
        else{const c=Array(rd.t==="d"?6:rd.t==="r"||rd.t==="s"?3:4).fill(0);for(const x of rs)if(x.a>=0&&x.a<c.length)c[x.a]++;out.dist={cnt:c}}}
      if(ph==="reveal"&&rd&&rd.t==="s"&&st.sv){const nm=new Map(st.players.map(p=>[p.pid,p.name]));out.surv={outNow:st.sv.now.map(p=>nm.get(p)).filter(Boolean).slice(0,40),alive:st.sv.alive.map(p=>nm.get(p)).filter(Boolean).slice(0,40),done:st.sv.done}}
      if(ph==="lobby")out.names=st.players.slice(0,100).map(p=>p.name);
      if(ph==="reveal"||ph==="end"||ph==="intro"){const bd=board(st);out.board=bd.slice(0,80).map(({pid:x,...rest})=>({...rest,me:!!pid&&x===pid}));if(pid){const mm=bd.find(x=>x.pid===pid);if(mm)out.myRank={rank:mm.rank,score:mm.score,of:bd.length}}}
      return done(J(out))}
    if(path==="/api/dd/answer"&&m==="POST"){const pid=String(b.pid||"");if(st.r<0||st.over||b.r!==st.r)return done(E("closed",409));if(!st.players.find(p=>p.pid===pid))return done(E("no_player",404));
      const t=st.plan[st.r],from=st.start+C.CFG.INTRO+C.answerFrom(t),to=from+C.phases(t).slice(-1)[0][1]+C.CFG.GRACE;if(now<from||now>to||st.revealed===st.r)return done(E("closed",409));
      const rd=C.round(st.seed,st.plan,st.r);if(!C.valid(rd,b.a))return done(E("bad"));if(rd.t==="s"&&!(st.sv&&st.sv.alive.includes(pid)))return done(E("out",409));const A=ansOf(st,st.r);if(A[pid])return done(E("locked",409));A[pid]={a:b.a,pts:null};return done(J({ok:true,a:b.a}))}
    if(path==="/api/dd/host"&&m==="POST"){if(b.key!==st.hk)return done(E("not_host",403));const act=b.act;
      if(act==="start"||act==="next"){if(st.over)return done(E("over",409));if(st.r>=0){if(phase(st,now).ph!=="reveal")return done(E("not_yet",409));score(st)}
        if(act==="start"&&st.r>=0)return done(J({ok:true}));if(st.r>=st.plan.length-1)st.over=true;
        else{st.r++;const t=st.plan[st.r],first=!st.plan.slice(0,st.r).some(x=>x===t||(t==="s"&&x==="s"));st.start=first&&b.rules!==false?0:now;if(t==="s"&&!st.sv)survStart(st)}}
      else if(act==="go"){if(st.r<0||st.over||st.start)return done(J({ok:true}));st.start=now}
      else if(act==="reveal"){if(st.r<0||st.over)return done(E("bad"));if(phase(st,now).ph!=="answer")return done(E("not_yet",409));st.revealed=st.r}
      else if(act==="end")st.over=true;
      else if(act==="kick"){const name=cleanName(b.name),p=st.players.find(x=>x.name===name);if(p){st.players=st.players.filter(x=>x!==p);for(const r in st.ans)delete st.ans[r][p.pid];if(st.sv&&st.sv.alive.includes(p.pid)){st.sv.alive=st.sv.alive.filter(x=>x!==p.pid);st.sv.all=st.sv.all.filter(x=>x!==p.pid)}}return done(J({ok:!!p}))}
      else return done(E("bad"));
      return done(J({ok:true,r:st.r,over:st.over}))}
    return E("not_found",404)}
  return {call}}

// ===================== หน้าแรก =====================
function renderHome(){leaveRoomState();setURL(null,false);show("home");window.scrollTo(0,0);
  const saved=Object.entries(ROOMS.all()).filter(([,x])=>x.pid||x.hk).sort((a,b)=>b[1].t-a[1].t).slice(0,3);
  let LG=store.get("ddScrLang",UI);const G0=store.get("ddGames",{}),GS={on:Object.assign({m:true,c:true,d:true,u:true,v:true,e:true,t:true,b:true,f:true,r:true},G0.on),n:Object.assign({m:2,c:2,d:2,u:2,v:2,e:2,t:2,b:2,f:2,r:2},G0.v2?G0.n:{}),rps:G0.rps==="survive"?"survive":"rounds",keep:G0.keep||1,nr:!!G0.nr,v2:1};
  const gObj=()=>({m:GS.on.m?GS.n.m:0,c:GS.on.c?GS.n.c:0,d:GS.on.d?GS.n.d:0,u:GS.on.u?GS.n.u:0,e:GS.on.e?GS.n.e:0,t:GS.on.t?GS.n.t:0,v:GS.on.v?GS.n.v:0,b:GS.on.b?GS.n.b:0,f:GS.on.f?GS.n.f:0,r:GS.on.r?(GS.rps==="survive"?1:GS.n.r):0,rps:GS.rps,keep:GS.keep});const play=store.get("ddPlay",true),nm=store.get("ddName","");
  $("v-home").innerHTML=`<div class="dd-hrow"><section class="dd-hero"><img class="gcover" src="${COVER}" alt="DESK DUEL" width="1280" height="720" fetchpriority="high" decoding="async">
    <div class="dd-ht"><h2>DESK DUEL</h2><p class="muted">${esc(L("tagline"))}</p></div><ul class="dd-pitch">${L("pitch").map(x=>`<li>${esc(x)}</li>`).join("")}</ul></section>
  <div class="dd-act">${saved.map(([c,x])=>`<section class="card dd-res"><div class="tt"><small class="eyebrow">${esc(L("resumeH"))}</small><b>${codeFmt(c)}</b><small class="muted">${esc(x.pid?L("resumeAs",x.name||""):L("resumeHost"))}</small></div><button class="btn" type="button" data-res="${c}">${esc(L("resume"))}</button><button class="iconbtn" type="button" data-fg="${c}" aria-label="${esc(L("forget"))}">✕</button></section>`).join("")}
  <section class="card stack dd-pad dd-joinc"><h3>${esc(L("joinH"))}</h3><form id="h-join" class="stack" autocomplete="off"><input class="dd-in code" id="h-code" maxlength="7" placeholder="ABC-DEF" autocapitalize="characters" autocorrect="off" spellcheck="false" aria-label="${esc(L("codeL"))}" enterkeyhint="next">
    <input class="dd-in" id="h-name" maxlength="16" placeholder="${esc(L("namePh"))}" value="${esc(nm)}" aria-label="${esc(L("yourName"))}" autocomplete="nickname" enterkeyhint="go"><button class="btn xl block" type="submit">${esc(L("joinBtn"))}</button><p class="msg" id="h-jmsg" role="alert"></p></form>
    <a class="dd-tocreate" href="#h-create">${esc(L("createH"))} ↓</a></section></div></div>
  <section class="card dd-pad dd-create" id="h-create"><div class="between"><h3>${esc(L("createH"))}</h3><span class="small muted">${esc(L("pickH"))}</span></div><div class="dd-pick" id="h-pick"></div>
    <div class="dd-cset"><div class="opts">
      <label class="dd-sw"><input type="checkbox" id="h-nr"${GS.nr?" checked":""}><span><b>${esc(L("skipRules"))}</b><small>${esc(L("skipRulesS"))}</small></span></label>
      <div class="lgw"><span class="small muted">${esc(L("scrLang"))}</span><div class="seg dd-seg two" id="h-lg" role="group" aria-label="${esc(L("scrLang"))}"><button type="button" data-l="th" aria-pressed="${LG==="th"}">ไทย</button><button type="button" data-l="en" aria-pressed="${LG==="en"}">English</button></div></div>
      <div class="plw"><label class="dd-sw"><input type="checkbox" id="h-play"${play?" checked":""}><span><b>${esc(L("playToo"))}</b><small>${esc(L("playTooS"))}</small></span></label>
      <input class="dd-in" id="h-hname" maxlength="16" placeholder="${esc(L("yourName"))}" value="${esc(nm)}" aria-label="${esc(L("yourName"))}" autocomplete="nickname"${play?"":" hidden"}></div></div>
    <div class="go"><small class="muted dd-est" id="h-est"></small><button class="btn xl block" id="h-make" type="button">${esc(L("make"))}</button><p class="msg" id="h-msg" role="alert"></p>${REMOTE?"":`<p class="small muted">🤖 ${esc(L("mock"))}</p>`}</div></div></section>
  <section class="card dd-pad dd-rulesc"><h3>${esc(L("rulesH"))}</h3><ol class="dd-rules dd-rgrid">${["m","c","d","u","v","e","t","b","f","r","s"].map(t=>`<li class="g-${t}"><span class="ic" aria-hidden="true">${gIcon(t)}</span><div><b>${esc(gName(t))}</b> <small class="muted">${esc(I18N[UI].g[t][1])}</small><p>${esc(L("gRule")[t])}</p><p class="sc">🏅 ${esc(L("gScore")[t])}</p></div></li>`).join("")}</ol></section>
  <section class="card dd-pad dd-tipsc"><h3>💡 ${esc(L("tipsH"))}</h3><ul class="dd-tips">${L("tips").map(x=>`<li>${esc(x)}</li>`).join("")}</ul></section>`;
  const bi=(n,f)=>window.BB_ICONS&&BB_ICONS[n]?`<img src="${BB_ICONS[n]}" alt="" aria-hidden="true">`:f;   // ปุ่ม + − จากชุดไอคอน (ไม่มีชุดไอคอนใช้ตัวอักษร)
  const step=(id,v,mn,mx)=>`<div class="dd-step"><button type="button" data-st="${id}" data-d="-1" aria-label="${esc(L("less"))}"${v<=mn?" disabled":""}>${bi("minus","−")}</button><b>${v}</b><button type="button" data-st="${id}" data-d="1" aria-label="${esc(L("more"))}"${v>=mx?" disabled":""}>${bi("plus","+")}</button></div>`;
  const drawPick=()=>{const P=$("h-pick");P.innerHTML=["m","c","d","u","v","e","t","b","f","r"].map(t=>{const on=GS.on[t],sv=t==="r"&&GS.rps==="survive";
      return `<div class="dd-gc g-${t}${on?" on":""}"><label class="hd"><span class="ic" aria-hidden="true">${gIcon(t)}</span><span class="nm"><b>${esc(gName(t))}</b><small>${esc(L("gShort")[t])}</small></span><input type="checkbox" class="dd-tg" data-on="${t}"${on?" checked":""} aria-label="${esc(gName(t))}"></label>
      ${on?`<div class="ctl">${t==="r"?`<div class="seg dd-seg two" role="group"><button type="button" data-rm="rounds" aria-pressed="${!sv}">${esc(L("rpsModeR"))}</button><button type="button" data-rm="survive" aria-pressed="${sv}">${esc(L("rpsModeS"))}</button></div>`:""}
      ${sv?`<div class="row2"><span>${esc(L("keepL"))}</span>${step("keep",GS.keep,1,10)}</div><small class="muted">${esc(L("survLast"))}</small>`:`<div class="row2"><span>${esc(L("roundsN",GS.n[t]))}</span>${step(t,GS.n[t],1,5)}</div>`}</div>`:""}</div>`}).join("");
    P.querySelectorAll("[data-on]").forEach(x=>x.onchange=()=>{GS.on[x.dataset.on]=x.checked;saveG();Sound.play("click");drawPick()});
    P.querySelectorAll("[data-st]").forEach(x=>x.onclick=()=>{const id=x.dataset.st,d=+x.dataset.d;if(id==="keep")GS.keep=Math.max(1,Math.min(10,GS.keep+d));else GS.n[id]=Math.max(1,Math.min(5,GS.n[id]+d));saveG();Sound.play("click");drawPick()});
    P.querySelectorAll("[data-rm]").forEach(x=>x.onclick=()=>{GS.rps=x.dataset.rm;saveG();Sound.play("click");drawPick()});est()};
  const saveG=()=>store.set("ddGames",GS);
  $("h-nr").onchange=()=>{GS.nr=$("h-nr").checked;saveG()};
  const est=()=>{const i=planInfo(gObj());$("h-est").textContent=i.n?L("est",i.n,i.min):L("noGames");$("h-make").disabled=!i.n};drawPick();
  $("h-lg").querySelectorAll("[data-l]").forEach(b=>b.onclick=()=>{LG=b.dataset.l;store.set("ddScrLang",LG);$("h-lg").querySelectorAll("[data-l]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));Sound.play("click")});
  $("h-play").onchange=()=>{store.set("ddPlay",$("h-play").checked);$("h-hname").hidden=!$("h-play").checked};
  $("v-home").querySelectorAll("[data-res]").forEach(b=>b.onclick=()=>enterRoom(b.dataset.res));
  $("v-home").querySelectorAll("[data-fg]").forEach(b=>b.onclick=()=>{ROOMS.del(b.dataset.fg);renderHome()});
  $("h-code").addEventListener("input",e=>{const c=normCode(e.target.value);e.target.value=c.length>3?c.slice(0,3)+"-"+c.slice(3):c});
  $("h-join").onsubmit=e=>{e.preventDefault();const c=normCode($("h-code").value),m=$("h-jmsg");if(c.length!==6){m.textContent=L("joinBad");$("h-code").focus();return}
    const sv=ROOMS.get(c);if(sv&&sv.pid){enterRoom(c);return}const n=cleanName($("h-name").value);if(!n){m.textContent=L("needName");$("h-name").focus();return}store.set("ddName",n);doJoin(c,n,false,m)};
  $("h-make").onclick=async()=>{const b=$("h-make"),m=$("h-msg"),pl=$("h-play").checked,n=cleanName($("h-hname").value);if(pl&&!n){m.textContent=L("needName");$("h-hname").focus();return}
    b.disabled=true;m.textContent="";try{const g=gObj();if(!planInfo(g).n){m.textContent=L("noGames");b.disabled=false;return}const j=await api("/api/dd/rooms",{games:g,lang:LG});ROOMS.put(j.code,{hk:j.hostKey,nr:GS.nr});track("room_create",{games:gList(g).join(""),n:j.n,lang:LG,play:pl});
      if(pl){store.set("ddName",n);await doJoin(j.code,n,false,m)}else enterRoom(j.code)}catch(e){m.textContent=errMsg(e)}finally{b.disabled=!planInfo(gObj()).n}}}

// ===================== ห้อง: สถานะ + โพล =====================
const S={code:"",pid:null,name:"",hk:null,screen:false,st:null,off:0,rtt:1e9,alive:false,timer:0,inflight:false,again:false,fails:0,key:"",sel:null,pre:null,myScore:null,lastEarly:0,tickS:-1,raf:0,stage:[],live:false,coverR:-1,busy:false};
const role=()=>S.screen?"scr":S.pid?"ply":"host";
const sn=()=>Date.now()+S.off;
const inGame=()=>{const st=S.st;return !!(S.alive&&st&&st.r>=0&&st.ph!=="end"&&(S.pid||S.hk)&&!S.screen)};
function leaveRoomState(){stopPoll();cancelAnimationFrame(S.raf);clearStages();S.key="";S.st=null;S.pre=null;S.myScore=null;S.code="";document.body.classList.remove("scr");try{window.BBResult&&BBResult.active&&BBResult.active.destroy()}catch(e){}netBadge(false)}
async function enterRoom(code,o={}){leaveRoomState();S.code=code;S.screen=!!o.screen;const sv=ROOMS.get(code)||{};S.hk=sv.hk||null;S.pid=S.screen?null:(sv.pid||null);S.name=sv.name||"";S.rtt=1e9;
  setURL(code,S.screen);show("room");document.body.classList.toggle("scr",S.screen);window.scrollTo(0,0);
  $("v-room").innerHTML=`<div class="empty"><span class="spin" aria-hidden="true"></span>${esc(L("loading"))}</div>`;
  let st;try{st=await fetchState()}catch(e){if(S.code!==code)return;if(e.code==="not_found"){roomGone();return}
    $("v-room").innerHTML=`<div class="card empty"><b>${esc(errMsg(e))}</b><button class="btn" id="dd-retry" type="button">${esc(L("retry"))}</button><button class="btn ghost" id="dd-home" type="button">${esc(L("goneHome"))}</button></div>`;
    $("dd-retry").onclick=()=>enterRoom(code,o);$("dd-home").onclick=renderHome;return}
  if(S.code!==code)return;
  if(S.pid&&!st.me){ROOMS.put(code,{pid:null});S.pid=null;if(!S.hk){toast(L("kickedMe"),3500);joinForm(code,S.name,st.g);return}}
  if(!S.screen&&!S.pid&&!S.hk){joinForm(code,"",st.g);return}
  if(S.pid)ROOMS.put(code,{pid:S.pid,name:st.me.name});else if(S.hk&&!S.screen)ROOMS.put(code,{});
  S.st=null;S.alive=true;apply(st);schedule();S.raf=requestAnimationFrame(frame)}
function joinForm(code,name,g){leaveRoomState();S.code=code;S.jg=g||null;show("room");setURL(code,false);
  $("v-room").innerHTML=`<div class="dd-top"><button class="iconbtn" id="dd-x" type="button" aria-label="${esc(L("goneHome"))}">✕</button><div class="dd-tt"><b>DESK DUEL</b><small>${esc(L("codeL"))} ${codeFmt(code)}</small></div></div>
  <form class="card stack dd-pad dd-jform" id="dd-jf" autocomplete="off"><h2>🙋 ${esc(L("joinRoomH",codeFmt(code)))}</h2><label class="small muted" for="dd-jn">${esc(L("yourName"))}</label>
  <input class="dd-in" id="dd-jn" maxlength="16" value="${esc(name||store.get("ddName",""))}" placeholder="${esc(L("namePh"))}" enterkeyhint="go" autocomplete="nickname"><button class="btn xl block" type="submit">${esc(L("joinBtn"))}</button><p class="msg" id="dd-jm" role="alert"></p></form>
  <section class="card stack dd-pad"><h3>${esc(L("rulesH"))}</h3><ol class="dd-rules">${gList(g).map(t=>`<li class="g-${t}"><span class="ic" aria-hidden="true">${gIcon(t)}</span><div><b>${esc(gName(t))}</b><p>${esc(L("gShort")[t])} · ${esc(L("gScore")[t])}</p></div></li>`).join("")}</ol></section>`;
  $("dd-x").onclick=renderHome;
  $("dd-jf").onsubmit=e=>{e.preventDefault();const nm=cleanName($("dd-jn").value);if(!nm){$("dd-jm").textContent=L("needName");return}store.set("ddName",nm);doJoin(code,nm,false,$("dd-jm"))};
  setTimeout(()=>{const i=$("dd-jn");if(i&&!i.value)i.focus()},60)}
let JOINING=false;
async function doJoin(code,name,reclaim,msgEl){if(JOINING)return;JOINING=true;
  try{const j=await api("/api/dd/join",{code,name,reclaim:!!reclaim});JOINING=false;ROOMS.put(code,{pid:j.pid,name:j.name});store.set("ddName",j.name);track("join",{back:!!j.back});if(j.back)toast(L("welcome"));await enterRoom(code)}
  catch(e){JOINING=false;if(e.code==="name_taken"){const ok=await confirmBox({title:L("takenH"),text:L("takenT",name),ok:L("takenOk"),cancel:L("takenNo"),icon:"🙋"});if(ok)return doJoin(code,name,true,msgEl);if(msgEl)msgEl.textContent=L("takenH");return}
    if(e.code==="not_found"){S.code=code;roomGone();return}if(msgEl)msgEl.textContent=errMsg(e);else toast(errMsg(e))}}
function roomGone(){const c=S.code;leaveRoomState();if(c)ROOMS.del(c);show("room");setURL(null,false);
  $("v-room").innerHTML=`<div class="card empty"><span class="dd-big" aria-hidden="true">🗄️</span><b>${esc(L("gone"))}</b><button class="btn" id="dd-home" type="button">${esc(L("goneHome"))}</button></div>`;$("dd-home").onclick=renderHome}
async function fetchState(){const t0=Date.now();const st=await apiGet("/api/dd/state",S.pid?{code:S.code,pid:S.pid}:{code:S.code});const t1=Date.now(),rtt=t1-t0;
  if(rtt<=S.rtt+40){S.off=st.now-(t0+t1)/2;S.rtt=Math.min(S.rtt,rtt)}else S.rtt+=10;return st}
function nextDelay(){const st=S.st;if(S.fails)return Math.min(8000,1000*2**(S.fails-1));if(!st)return 2000;if(document.hidden)return 4000;
  if(st.ph==="lobby")return 2000;if(st.ph==="end")return 6000;if(st.ph==="rules")return 1000;if(st.ph==="reveal")return 1500;const left=st.end-sn();return Math.max(100,Math.min(1000,left+60))}
function schedule(ms){clearTimeout(S.timer);if(S.alive)S.timer=setTimeout(poll,ms??nextDelay())}
function stopPoll(){S.alive=false;clearTimeout(S.timer)}
function pollNow(){if(!S.alive)return;if(S.inflight){S.again=true;return}clearTimeout(S.timer);poll()}
async function poll(){if(!S.alive||S.inflight)return;S.inflight=true;S.again=false;const code=S.code;let gone=false;
  try{const st=await fetchState();if(code===S.code&&S.alive){S.fails=0;netBadge(false);apply(st)}}
  catch(e){if(code===S.code){if(e.code==="not_found")gone=true;else{S.fails++;netBadge(S.fails>=2)}}}
  S.inflight=false;if(code!==S.code)return;if(gone){roomGone();return}schedule(S.again?0:undefined)}
function netBadge(on){const b=$("dd-net");if(!b)return;b.hidden=!on;b.textContent="📡 "+L("net")}
function apply(st){const prev=S.st;
  if(S.pid&&st.me===null){ROOMS.put(S.code,{pid:null});S.pid=null;toast(L("kickedMe"),3500);if(!S.hk){joinForm(S.code,S.name,st.g);return}}
  if(st.myRank)S.myScore=st.myRank.score;
  if(st.ph==="intro"&&st.board)S.pre=st.board;if(st.board)S.lastBoard=st.board;
  if(!prev||prev.r!==st.r){S.sel=loadSel(st.r);S.tickS=-1}
  S.st=st;
  if(prev&&(prev.ph!==st.ph||prev.r!==st.r))onPhase(prev,st);
  draw()}
function onPhase(prev,st){const ph=st.ph;
  if(ph==="intro")Sound.play("go");
  else if(ph==="blank"&&S.coverR!==st.r){S.coverR=st.r;Sound.play("cover")}
  else if(ph==="reveal")S.live=true;
  else if(ph==="end")Sound.play("win");
  if(ph==="rules")Sound.play("sting");
  if(ph==="intro"||ph==="end"||ph==="reveal"||ph==="rules")window.scrollTo({top:0,behavior:"auto"})}
function phaseLen(st){if(st.ph==="intro")return C.CFG.INTRO;const t=st.plan[st.r],p=C.phases(t).find(x=>x[0]===st.ph);return p?p[1]:1000}
// ทุกเฟรม: แถบเวลา (ตามนาฬิกาเซิร์ฟเวอร์) · นับถอยหลัง · เสียงติ๊ก 3 วิสุดท้าย · ปิดโต๊ะทันทีเมื่อหมดเวลาดู · โพลทันทีเมื่อช่วงหมด
function frame(){S.raf=requestAnimationFrame(frame);const st=S.st;if(!st||!S.alive||!st.end)return;const left=st.end-sn();
  const tb=$("dd-tbar");if(tb){const p=Math.max(0,Math.min(1,left/phaseLen(st)));tb.style.transform=`scaleX(${p.toFixed(4)})`;const ts=$("dd-tsec"),s=String(Math.max(0,Math.ceil(left/1000)));if(ts&&ts.textContent!==s)ts.textContent=s;$("dd-timer").classList.toggle("low",st.ph==="answer"&&left<5000)}
  const cd=$("dd-cd");if(cd){const s=String(Math.max(1,Math.ceil(left/1000)));if(cd.textContent!==s){cd.textContent=s;cd.classList.remove("bump");void cd.offsetWidth;cd.classList.add("bump");Sound.play("tock")}}
  if(st.ph==="answer"&&!(st.view&&st.view.t==="t")){const s=Math.ceil(left/1000);if(s<=3&&s>=1&&s!==S.tickS){S.tickS=s;Sound.play("tick")}const ok=$("dd-ok");if(ok)ok.classList.toggle("hurry",left<5000)}
  if(st.ph==="show"&&left<=0){const d=$("dd-desk");if(d&&!d.classList.contains("covered")){d.classList.add("covered");if(S.coverR!==st.r){S.coverR=st.r;Sound.play("cover")}}}
  if(left<=-40&&Date.now()-S.lastEarly>350){S.lastEarly=Date.now();pollNow()}}
function clearStages(){S.stage.forEach(clearTimeout);S.stage=[]}

// ===================== ห้อง: วาดหน้าจอ =====================
function draw(){const st=S.st;if(!st)return;const lk=st.me&&st.me.a!=null?1:0;const k=[role(),st.ph,st.r,lk,S.hk?1:0,UI].join("|");if(k!==S.key){S.key=k;build()}update()}
function build(){const st=S.st,ph=st.ph,el=$("v-room");clearStages();try{window.BBResult&&BBResult.active&&BBResult.active.destroy()}catch(e){}
  const body=ph==="lobby"?lobbyHTML():ph==="end"?endHTML():ph==="intro"?introHTML():ph==="rules"?rulesHTML():ph==="reveal"?revealHTML():playHTML();
  const scr=S.screen&&ph!=="lobby",side=scr&&!["rules","end","intro"].includes(ph)?scrSide():"";
  el.innerHTML=topHTML()+(scr?`<div class="scr-body ph-${ph}${side?" has-side":""}"><div class="scr-main">${body}</div>${side}</div>`:body)+(S.screen?"":hostBarHTML());el.classList.toggle("scr-room",!!S.screen);el.dataset.ph=ph;el.dataset.t=st.view?st.view.t:"";
  $("dd-x").onclick=askLeave;bindBody();bindHost();
  if(ph==="reveal"){runReveal();S.live=false}
  if(ph==="end")runEnd()}
function update(){const st=S.st;
  const c=$("dd-cnt");if(c)c.textContent=S.pid&&st.me&&st.me.a!=null?L("waitOthers",st.answered,st.players):L("answered",st.answered,st.players);
  const c2=$("dd-cnt2");if(c2)c2.textContent=L("canChange")+" · "+L("answered",st.answered,st.players);
  const ab=$("dd-abar");if(ab)ab.style.width=(100*st.answered/Math.max(1,st.players)).toFixed(1)+"%";
  const sc=$("dd-sc");if(sc&&S.myScore!=null)sc.textContent="⭐ "+fmt(S.myScore);
  if(st.ph==="lobby")updNames()}
const roundLabel=st=>{const t=st.plan[st.r];return L("roundOf",roundNo(st.plan,st.r),baseN(st.plan))+(t==="s"&&st.view&&st.view.throw?" · "+L("throwN",st.view.throw):"")};
function topHTML(){const st=S.st,r=st.r,t=r>=0?st.plan[r]:null;
  const title=st.ph==="lobby"?L("lobbyH"):st.ph==="end"?L("finalH"):`${GIC[t]} ${gName(t)}`;
  const sub=[codeFmt(S.code),t&&st.ph!=="end"?roundLabel(st):"",S.pid&&st.me?st.me.name:S.screen?L("watchTag"):L("hostTag")].filter(Boolean).join(" · ");
  const sc=S.pid&&S.myScore!=null&&st.ph!=="lobby"?`<span class="dd-sc" id="dd-sc">⭐ ${fmt(S.myScore)}</span>`:"";
  const tm=["show","blank","answer"].includes(st.ph)&&t!=="t"?`<div class="dd-timer" id="dd-timer" aria-hidden="true"><i id="dd-tbar"></i><span id="dd-tsec"></span></div>`:"";
  if(S.screen){const cnt=["show","blank","answer"].includes(st.ph)?`<div class="scr-cnt"><b id="dd-cnt">${esc(L("answered",st.answered,st.players))}</b><span class="dd-ab"><i id="dd-abar" style="width:${(100*st.answered/Math.max(1,st.players)).toFixed(1)}%"></i></span></div>`:"";
    return `<div class="scr-top"><button class="iconbtn" id="dd-x" type="button" aria-label="${esc(L("leave"))}">✕</button><span class="scr-gi" aria-hidden="true">${t&&st.ph!=="end"?gIcon(t):"🏆"}</span><div class="dd-tt"><b>${esc(t&&st.ph!=="end"?gName(t):title)}</b><small>${esc(sub)}</small></div>${cnt}${hostBarHTML()}${tm}</div>`}
  return `<div class="dd-top"><button class="iconbtn" id="dd-x" type="button" aria-label="${esc(L("leave"))}">✕</button><div class="dd-tt"><b>${esc(title)}</b><small>${esc(sub)}</small></div>${sc}</div>${tm}`}
// แผงข้างจอใหญ่: อันดับ 5 คนแรก (+คะแนนที่เพิ่มรอบนี้ตอนเฉลย)
function scrSide(){const st=S.st,rv=st.ph==="reveal",b=rv?st.board:S.lastBoard;if(!b||!b.length)return "";
  if(rv&&st.view&&st.view.t==="s"&&!st.view.done)return "";
  return `<aside class="card scr-side"><h3>🏆 ${esc(L("topH"))}</h3>${boardHTML(b,80,rv,rv?S.pre:null)}</aside>`}
async function askLeave(){const st=S.st;if(st&&st.ph!=="end"&&!S.screen&&(S.pid||S.hk)){const ok=await confirmBox({title:L("leaveH"),text:L("leaveT"),ok:L("leaveOk"),cancel:L("stay"),icon:"🚪"});if(!ok)return}track("leave",{ph:st&&st.ph});renderHome()}
// ---------- ล็อบบี้ ----------
function lobbyHTML(){const st=S.st,link=roomLink(S.code);let qr="";try{qr=qrSVG(link)}catch(e){}
  const codeBox=`<section class="card dd-lobby${S.pid&&!S.hk?" small":""}"><small class="eyebrow">${esc(L("codeL"))}</small><div class="dd-code">${codeFmt(S.code)}</div>${qr?`<div class="dd-qr">${qr}</div>`:""}<p class="small muted">${esc(L("scan"))}</p><p class="dd-link">${esc(link.replace(/^https?:\/\//,""))}</p>
    ${S.screen?"":`<div class="btnrow2"><button class="btn" id="lb-share" type="button">${esc(L("share"))}</button><button class="btn ghost" id="lb-copy" type="button">${esc(L("copy"))}</button></div>`}</section>`;
  const names=`<section class="card stack dd-pad dd-pl"><div class="between"><h3>👥 ${esc(L("playersH"))}</h3><span class="chip" id="dd-np">${st.players}</span></div><ul class="dd-names" id="dd-names"></ul></section>`;
  let ctl="";
  if(S.hk)ctl=`<section class="card stack dd-pad dd-ctl"><button class="btn xl block" id="lb-start" type="button">${esc(L("start"))}</button>${S.screen?"":`<button class="btn ghost block" id="lb-scr" type="button">${esc(L("openScr"))}</button><small class="muted">${esc(L("scrS"))}</small>`}
    ${!S.pid&&!S.screen?`<button class="btn ghost block" id="lb-join" type="button">${esc(L("joinToo"))}</button>`:""}<small class="muted">${esc((i=>L("est",i.n,i.min))(planInfo(st.g)))}</small></section>`;
  else if(S.pid)ctl=`<section class="card dd-wait"><span class="spin" aria-hidden="true"></span><b>${esc(L("waitHost"))}</b><small>${esc(L("youAre",st.me?st.me.name:S.name))}</small></section>`;
  const mock=REMOTE?"":`<p class="small muted dd-mock">🤖 ${esc(L("mock"))}</p>`;
  if(S.screen)return `<div class="dd-scrlobby"><div>${codeBox}</div><div class="stack">${names}${ctl}<ol class="dd-rules dd-rmini">${gList(st.g).map(t=>`<li class="g-${t}"><span class="ic">${gIcon(t)}</span><div><b>${esc(gName(t))}</b><p>${esc(L("gShort")[t])}</p></div></li>`).join("")}</ol></div></div>`;
  const gl=`<div class="dd-glist">${gList(st.g).map(t=>`<span class="chip">${gIcon(t)} ${esc(gName(t))}${t==="s"?" · "+esc(L("keepN",st.g.keep)):t==="r"?" ×"+st.g.r:" ×"+st.g[t]}</span>`).join("")}</div>`;
  return (S.pid&&!S.hk?ctl+gl+names+codeBox:codeBox+ctl+gl+names)+mock}
function updNames(){const ul=$("dd-names");if(!ul)return;const st=S.st,nm=st.names||[],me=st.me&&st.me.name;const sig=nm.join("\n")+"|"+(S.hk?1:0);const np=$("dd-np");if(np)np.textContent=st.players;
  if(ul.dataset.sig===sig)return;const old=new Set((ul.dataset.sig||"").split("|")[0].split("\n"));ul.dataset.sig=sig;
  ul.innerHTML=nm.length?nm.map(n=>`<li class="${n===me?"me":""}${ul.dataset.init&&!old.has(n)?" new":""}"><span>${esc(n)}</span>${S.hk&&n!==me?`<button class="dd-kick" type="button" data-k="${esc(n)}" aria-label="${esc(L("kickA",n))}">✕</button>`:""}</li>`).join(""):`<li class="none">${esc(L("nobody"))}</li>`;
  ul.dataset.init="1";
  ul.querySelectorAll("[data-k]").forEach(b=>b.onclick=async()=>{const n=b.dataset.k;const ok=await confirmBox({title:L("kickQ",n),text:L("kickT"),ok:L("kickOk"),cancel:L("stay"),icon:"👋"});if(!ok)return;const j=await hostAct("kick",{name:n});if(j&&j.ok)toast(L("kicked",n))})}
// ---------- หน้ากติกา (รอบแรกของแต่ละเกมย่อย · คนคุมกด "เริ่มเกมนี้") ----------
function rulesArt(t,keep){
  if(t==="m"){const its=[3,20,40,13];return `<div class="ra ra-m"><div class="rmd">${its.map(i=>`<span>${itemImg(i)}</span>`).join("")}</div><b class="arr">→</b><div class="rmd">${its.map((i,k)=>`<span>${k===1?`<i class="q">?</i>`:itemImg(i)}</span>`).join("")}</div></div>`}
  if(t==="c"){const a=[3,20,40,13],b=[3,20,55,13];return `<div class="ra ra-m"><div class="rmd">${a.map(i=>`<span>${itemImg(i)}</span>`).join("")}</div><b class="arr">→</b><div class="rmd">${b.map((i,k)=>`<span${k===2?' class="hl"':""}>${itemImg(i)}</span>`).join("")}</div></div>`}
  if(t==="u")return `<div class="ra ra-u">${[[1,2,"dup"],[2,1,"win"],[3,2,"dup"],[5,1,"uniq"]].map(([n,k,c])=>`<span class="${c}"><b>${numHTML(n)}</b><small>×${k}${c==="win"?" 👑":""}</small></span>`).join("")}</div>`;
  if(t==="f")return `<div class="ra ra-f">${[["🐟","+6"],["🐠","+12"],["⛈️","⚠️"],["🦐","+18"],["⛈️","💥"]].map(([e,b],i)=>`<span class="${i===4?"sink":i===2?"hz":""}"><i>${e}</i><b>${b}</b></span>`).join("")}</div>`;
  if(t==="t")return `<div class="ra ra-t"><span class="tg"><small>${esc(L("tGoal"))}</small><b>10.00</b></span><b class="arr">→</b><span class="me"><small>⏹</small><b>9.42</b></span></div>`;
  if(t==="d")return `<div class="ra ra-d">${[["A",1,1,"+100"],["B",2,1,"+50"],["C",3,0,"0"]].map(([k,n,ok,p])=>`<span class="op ${ok?"ok":"no"}"><b>${k}</b><span>${"👤".repeat(n)}</span><i>${ok?"✓":"✗"}</i><small>${p}</small></span>`).join("")}</div>`;
  if(t==="v")return `<div class="ra ra-v">${[["A",6,1],["B",4,0]].map(([k,n,top])=>`<div class="vb${top?" top":""}"><b>${k}</b><span class="trk"><i style="width:${n*10}%"></i></span><span>${n}${top?" 👑":""}</span></div>`).join("")}</div>`;
  if(t==="e")return `<div class="ra ra-e">${jarSVG(424242,36,false)}</div>`;
  if(t==="b")return `<div class="ra ra-b">${bidLineHTML([20,40,60,90],52.5,40,null)}</div>`;
  return `<div class="ra ra-r">${[0,1,2].map(a=>`<span>${rpsImg("hand",a)}<small>${esc(rpsName(a))}</small></span>`).join("")}<p class="small muted">${esc(L("rpsBeats"))}</p>${t==="s"?`<p class="ra-k">🏁 ${esc(L("keepN",keep))}</p>`:""}</div>`}
function rulesHTML(){const st=S.st,t=st.plan[st.r],v=st.view||{},keep=v.keep||(st.g&&st.g.keep)||1,how=L("how")[t],steps=typeof how==="function"?how(keep):how;
  const ans=C.phases(t).slice(-1)[0][1]/1000,time=t==="m"?L("tM"):t==="c"?L("tC"):t==="t"?L("tT"):L("secs",ans);
  return `<section class="dd-rulescr g-${t}"><div class="hero"><span class="gic" aria-hidden="true">${gIcon(t)}</span><div><small class="eyebrow">${esc(L("rulesEb"))} · ${esc(roundLabel(st))}</small><h2>${esc(gName(t))}</h2><p>${esc(L("gShort")[t])}</p></div></div>
    ${rulesArt(t,keep)}<h3 class="hh">${esc(L("howH"))}</h3><ol class="steps">${steps.map((x,i)=>`<li><span class="n">${i+1}</span><span>${esc(x)}</span></li>`).join("")}</ol>
    <div class="score"><b>🏅 ${esc(L("gScore")[t])}</b><small>💡 ${esc(L("ex")[t])}</small></div>
    <div class="rfacts"><span>${esc(time)}</span><span>${esc(L("lockRule"))}</span></div>
    ${S.hk?"":`<p class="wait"><span class="spin" aria-hidden="true"></span>${esc(L("listenHost"))}</p>`}</section>`}
// ---------- นับถอยหลังก่อนรอบ ----------
function introHTML(){const st=S.st,t=st.plan[st.r];
  const pl=st.plan,fs=pl.indexOf("s"),row=pl.map((x,i)=>[x,i]).filter(([x,i])=>x!=="s"||i===fs),v=st.view||{};
  return `<section class="dd-intro g-${t}"><div class="dd-planrow" aria-hidden="true">${row.map(([x,i])=>{const cur=x==="s"?t==="s":i===st.r,dn=x!=="s"&&i<st.r;return `<span class="${dn?"done":cur?"cur":""}">${gIcon(x)}</span>`}).join("")}</div><small class="eyebrow">${esc(roundLabel(st))}</small>
    ${t==="s"&&v.alive!=null?`<p class="dd-ins">${esc(L("survAlive",v.alive,v.all))} · ${esc(L("keepN",v.keep))}</p>`:""}
    <span class="dd-gic" aria-hidden="true">${GIC[t]}</span><h2>${esc(gName(t))}</h2><p>${esc(L("gShort")[t])}</p><small class="muted">🏅 ${esc(L("gScore")[t])}</small><div class="dd-cd" id="dd-cd" aria-live="polite">${Math.max(1,Math.ceil((st.end-sn())/1000))}</div>
    ${S.pid&&st.myRank?`<p class="small muted">${esc(L("total"))} ${fmt(st.myRank.score)} · ${esc(L("rankOf",st.myRank.rank,st.myRank.of))}</p>`:""}</section>`}
// ---------- โต๊ะ / โหล / คำถาม ----------
const itemHTML=(d,cls,i)=>`<span class="dd-it${cls?" "+cls:""}" style="left:${d.x.toFixed(2)}%;top:${d.y.toFixed(2)}%;--r:${d.rot}deg;--s:${d.s.toFixed(3)};--i:${i||0}" title="${esc(itemName(d.it))}">${itemImg(d.it)}</span>`;
function deskHTML(items,o={}){return `<div class="dd-desk${o.cls?" "+o.cls:""}"${o.id?` id="${o.id}"`:""} role="img" aria-label="${esc(items.map(d=>itemName(d.it)).join(", "))}"><div class="dd-desk-in">${items.map((d,i)=>itemHTML(d,o.miss===i?"miss":"",i)).join("")}</div><div class="dd-curtain" aria-hidden="true"><span>${esc(L("cover"))}</span></div></div>`}
// จับผิดโต๊ะ: ตาราง 4×3 ช่อง (c = 0–11) · แตะได้ทุกช่องรวมช่องว่าง · marks = [[ช่อง, "ok"|"no"]] วงเฉลย/วงที่ฉันแตะ
const cellXY=c=>`left:${(c%4)*25}%;top:${(Math.floor(c/4)*100/3).toFixed(3)}%`;
function cDeskHTML(items,o={}){const cells=o.tap?`<div class="dd-cells" id="dd-ch" role="radiogroup" aria-label="${esc(L("cQ"))}">${[...Array(C.CFG.C.cells).keys()].map(c=>`<button type="button" role="radio" class="dd-cell" data-a="${c}" style="${cellXY(c)}" aria-checked="${o.cur===c}" aria-label="${esc(L("cellA",c+1))}"${o.dis?" disabled":""}></button>`).join("")}</div>`:"";
  const marks=(o.marks||[]).map(([c,k])=>`<span class="dd-cmark ${k}" style="${cellXY(c)}" aria-hidden="true"></span>`).join("");
  return `<div class="dd-desk dd-cdesk${o.cls?" "+o.cls:""}"${o.id?` id="${o.id}"`:""}${o.tap?"":` role="img" aria-label="${esc(items.map(d=>itemName(d.it)).join(", "))}"`}><div class="dd-desk-in">${items.map((d,i)=>itemHTML(d,o.hl===d.c?"miss":"",i)).join("")}${marks}${cells}</div><div class="dd-curtain" aria-hidden="true"><span>${esc(L("cover"))}</span></div></div>`}
let JARN=0;
function jarSVG(jar,n,labels,crop){const cs=C.jarLayout(jar,n),id="j"+(++JARN);const top=crop&&cs.length?Math.max(0,Math.floor(Math.min(...cs.map(c=>c.y-c.r))-10)):0;const body="M16 24 Q10 24 10 31 L10 122 Q10 132 20 132 L80 132 Q90 132 90 122 L90 31 Q90 24 84 24 Z";
  return `<svg class="dd-jarsvg${top?" crop":""}" viewBox="0 ${top} 100 ${140-top}" role="img" aria-label="${esc(L("eQ"))}"><defs><linearGradient id="${id}g" x1="0" x2="1"><stop offset="0" stop-color="#bfe9ff" stop-opacity=".2"/><stop offset=".5" stop-color="#fff" stop-opacity=".04"/><stop offset="1" stop-color="#bfe9ff" stop-opacity=".22"/></linearGradient><clipPath id="${id}c"><path d="${body}"/></clipPath></defs>
    <ellipse cx="50" cy="134" rx="42" ry="3.5" fill="#000" opacity=".35"/><path d="${body}" fill="url(#${id}g)"/>
    <g clip-path="url(#${id}c)">${cs.map(c=>`<circle cx="${c.x}" cy="${c.y}" r="${c.r.toFixed(2)}" fill="${c.c}"/><circle cx="${(c.x-c.r*.36).toFixed(2)}" cy="${(c.y-c.r*.38).toFixed(2)}" r="${(c.r*.3).toFixed(2)}" fill="#fff" opacity=".6"/>`).join("")}
    ${labels?`<g class="lbl">${cs.map(c=>`<text x="${c.x}" y="${(c.y+.9).toFixed(2)}">${c.i}</text>`).join("")}</g>`:""}</g>
    <path d="${body}" fill="none" stroke="rgba(220,240,255,.8)" stroke-width="1.2"/><path d="M15.5 36 Q13.5 72 15.5 114" stroke="#fff" stroke-opacity=".35" stroke-width="2" fill="none" stroke-linecap="round"/>
    <rect x="17" y="19" width="66" height="6" rx="3" fill="#c23b7c"/><rect x="20" y="7" width="60" height="13" rx="3.5" fill="#ff5fa2"/><rect x="22" y="8.5" width="56" height="3.5" rx="1.75" fill="#fff" opacity=".28"/></svg>`}
const qHTML=q=>`<b>${esc(tx(q))}</b>${S.screen&&tx2(q)?`<small>${esc(tx2(q))}</small>`:""}`;
function playHTML(){const st=S.st,v=st.view,ph=st.ph,t=v.t,me=st.me,ply=!!(S.pid&&me),lk=ply&&me.a!=null,cur=lk?me.a:S.sel,dis=!ply||lk||ph!=="answer";let h="";
  if(t==="m"){
    if(ph==="show")h=`<p class="dd-ins pulse">${esc(L("memo"))}</p>${deskHTML(v.desk,{id:"dd-desk"})}`;
    else if(ph==="blank")h=`<p class="dd-ins">${esc(L("cover"))}</p>${deskHTML([],{cls:"covered"})}`;
    else h=`<p class="dd-ins">${esc(L("whichGone"))}</p>${deskHTML(v.after,{cls:"after"})}<div class="dd-ch4" id="dd-ch" role="radiogroup" aria-label="${esc(L("whichGone"))}">${v.choices.map((it,i)=>`<button type="button" role="radio" class="dd-ch" data-a="${i}" aria-checked="${cur===i}"${dis?" disabled":""}><span class="e">${itemImg(it)}</span><span>${esc(itemName(it))}</span></button>`).join("")}</div>`}
  else if(t==="d")h=`<div class="dd-q">${qHTML(v.q)}</div><p class="dd-hint small muted">${esc(L("dHint"))}</p><div class="dd-opts" id="dd-ch" role="radiogroup">${v.opts.map((o,i)=>`<button type="button" role="radio" class="dd-op" data-a="${i}" aria-checked="${cur===i}"${dis?" disabled":""}><span class="k">${"ABCDEF"[i]}</span><span class="tx">${esc(tx(o))}${S.screen?`<small>${esc(tx2(o))}</small>`:""}</span></button>`).join("")}</div>`;
  else if(t==="r"||t==="s")h=rpsPlayHTML(dis,cur);
  else if(t==="v")h=`<div class="dd-q">${qHTML(v.q)}</div><p class="dd-hint small muted">${esc(L("vHint"))}</p><div class="dd-opts v${v.opts.length}" id="dd-ch" role="radiogroup">${v.opts.map((o,i)=>`<button type="button" role="radio" class="dd-op" data-a="${i}" aria-checked="${cur===i}"${dis?" disabled":""}><span class="k">${"ABCD"[i]}</span><span class="tx">${esc(tx(o))}${S.screen?`<small>${esc(tx2(o))}</small>`:""}</span></button>`).join("")}</div>`;
  else if(t==="b")h=`<p class="dd-ins">${esc(L("bQ"))}</p><p class="dd-hint small muted">${esc(L("bHint"))}</p>${ply?`<div class="dd-bid"><output id="dd-bidv">${cur!=null?cur:"?"}</output>
    <input type="range" id="dd-rng" min="0" max="100" step="1" value="${cur!=null?cur:50}"${dis?" disabled":""} aria-label="${esc(L("bQ"))}">
    <div class="qk">${[0,10,25,40,50,60,75,100].map(x=>`<button type="button" class="dd-qk" data-q="${x}"${dis?" disabled":""}>${x}</button>`).join("")}</div>
    <div class="dd-guess"><input class="dd-in num" id="dd-bid" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="3" autocomplete="off" value="${cur!=null?cur:""}" placeholder="0–100"${dis?" disabled":""} aria-label="${esc(L("bQ"))}"></div></div>`:`<div class="card dd-secret"><span aria-hidden="true">🧧</span><b>${esc(L("secret"))}</b></div>`}`;
  else if(t==="c"){
    if(ph==="show")h=`<p class="dd-ins pulse">${esc(L("cMemo"))}</p>${cDeskHTML(v.desk,{id:"dd-desk"})}`;
    else if(ph==="blank")h=`<p class="dd-ins">${esc(L("cover"))}</p>${deskHTML([],{cls:"covered"})}`;
    else h=`<p class="dd-ins">${esc(L("cQ"))}</p>${ply&&!lk?`<p class="dd-hint small muted">${esc(L("cTap"))}</p>`:""}${cDeskHTML(v.after,{cls:"after",tap:ply,cur,dis})}`}
  else if(t==="u")h=`<p class="dd-ins">${esc(L("uQ"))}</p><p class="dd-hint small muted">${esc(L("uHint"))}</p>${ply?`<div class="dd-nums" id="dd-ch" role="radiogroup" aria-label="${esc(L("uQ"))}">${Array.from({length:v.max},(_,i)=>i+1).map(n=>`<button type="button" role="radio" class="dd-num${numIc(n)?" im":""}" data-a="${n}" aria-checked="${cur===n}"${dis?" disabled":""}>${numHTML(n)}</button>`).join("")}</div>`:`<div class="card dd-secret"><span aria-hidden="true">🔢</span><b>${esc(L("uSecret"))}</b></div>`}`;
  else if(t==="f")h=`<p class="dd-ins">${esc(L("fQ"))}</p><p class="dd-hint small muted">${esc(L("fHint"))}</p><div class="dd-fleg" aria-hidden="true">${FH.map((e,i)=>`<span>${e} ${esc(L("fHz")[i])}</span>`).join("")}</div>${ply?`<div class="dd-nums f10" id="dd-ch" role="radiogroup" aria-label="${esc(L("fQ"))}">${Array.from({length:v.max},(_,i)=>i+1).map(n=>`<button type="button" role="radio" class="dd-num${numIc(n)?" im":""}" data-a="${n}" aria-checked="${cur===n}"${dis?" disabled":""}>${numHTML(n)}</button>`).join("")}</div>`:`<div class="card dd-secret"><span aria-hidden="true">🎣</span><b>${esc(L("fSecret"))}</b></div>`}`;
  else if(t==="t"){const run=!!(S.tc&&S.tc.r===st.r&&!S.tc.done);
    h=`<div class="dd-rvn dd-tgoal"><small>${esc(L("tGoal"))}</small><b>${v.T}</b><small>${esc(L("secU"))}</small></div><p class="dd-ins">${esc(L("tQ",v.T))}</p>`+
      (ply&&!lk?`<button type="button" class="dd-clk${run?" run":""}" id="dd-clk"${ph!=="answer"||S.sel!=null?" disabled":""}>${esc(run?L("tStop"):L("tStart"))}</button><p class="dd-hint small muted" id="dd-trun"${run?"":" hidden"}>${esc(L("tRun"))}</p>`
        :ply?"":`<div class="card dd-secret"><span aria-hidden="true">⏱️</span><b>${esc(L("tScr"))}</b></div>`)}
  else{const n=v.x^(v.jar&1023);h=`<p class="dd-ins">${esc(L("eQ"))}</p><div class="dd-jar">${jarSVG(v.jar,n,false)}</div>${ply?`<div class="dd-guess"><input class="dd-in num" id="dd-in" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" value="${cur!=null?cur:""}" placeholder="?"${lk?" disabled":""} aria-label="${esc(L("eQ"))}"><span>${esc(L("candies"))}</span></div>`:""}`}
  if(ph==="answer")h+=dockHTML();
  return `<div class="dd-stage">${h}</div>`}
function rpsPlayHTML(dis,cur){const st=S.st,v=st.view,me=st.me,ply=!!(S.pid&&me),surv=v.t==="s";
  const head=surv?`<p class="dd-ins">${esc(L("survAlive",v.alive,v.all))} · ${esc(L("keepN",v.keep))}</p>`:`<p class="dd-ins">${esc(L("rpsQ"))}</p>`;
  if(ply&&surv&&!me.alive)return head+`<div class="card dd-rout">${rpsImg("lose")}<b>${esc(me.inSurv?L("youOut"):L("lateWatch"))}</b></div>`;
  if(!ply)return head+`<div class="dd-rps show">${[0,1,2].map(a=>`<div class="dd-rb">${rpsImg("btn",a)}<span>${esc(rpsName(a))}</span></div>`).join("")}</div>`;
  return head+`<div class="dd-rps" id="dd-ch" role="radiogroup" aria-label="${esc(L("rpsQ"))}">${[0,1,2].map(a=>`<button type="button" role="radio" class="dd-rb" data-a="${a}" aria-checked="${cur===a}"${dis?" disabled":""}>${rpsImg("btn",a)}<span>${esc(rpsName(a))}</span></button>`).join("")}</div>`}
function dockHTML(){const st=S.st,me=st.me,bar=`<span class="dd-ab"><i id="dd-abar" style="width:${(100*st.answered/Math.max(1,st.players)).toFixed(1)}%"></i></span>`;
  if(S.pid&&me&&!(st.view&&st.view.t==="s"&&!me.alive)){if(me.a!=null)return `<div class="dd-dock locked"><b>🔒 ${esc(L("locked"))}</b><small id="dd-cnt">${esc(L("waitOthers",st.answered,st.players))}</small>${bar}</div>`;
    if(st.view&&st.view.t==="t"&&S.sel==null)return `<div class="dd-dock watch"><b id="dd-cnt">${esc(L("answered",st.answered,st.players))}</b>${bar}</div>`;   // นาฬิกาในใจ: กดหยุด = ส่งทันที (ปุ่มยืนยันโผล่เฉพาะตอนส่งไม่สำเร็จ)
    return `<div class="dd-dock"><button class="btn xl block" id="dd-ok" type="button"${S.sel==null?" disabled":""}>${esc(L("confirm"))}</button><small class="muted" id="dd-cnt2">${esc(L("canChange"))} · ${esc(L("answered",st.answered,st.players))}</small>${bar}</div>`}
  if(S.screen)return "";
  return `<div class="dd-dock watch"><b id="dd-cnt">${esc(L("answered",st.answered,st.players))}</b>${bar}</div>`}
function bindBody(){const st=S.st;
  const ch=$("dd-ch");if(ch)ch.querySelectorAll("[data-a]").forEach(b=>b.onclick=()=>{if(b.disabled)return;S.sel=+b.dataset.a;saveSel();ch.querySelectorAll("[data-a]").forEach(x=>x.setAttribute("aria-checked",String(x===b)));const ok=$("dd-ok");if(ok)ok.disabled=false;Sound.play("pick")});
  const inp=$("dd-in");if(inp){inp.oninput=()=>{const v=inp.value.replace(/\D/g,"").slice(0,4);if(v!==inp.value)inp.value=v;S.sel=v===""?null:Math.min(9999,parseInt(v,10));saveSel();const ok=$("dd-ok");if(ok)ok.disabled=S.sel==null};
    inp.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();submit()}};if(st.ph==="answer"&&!inp.disabled&&matchMedia("(pointer:fine)").matches)setTimeout(()=>inp.focus({preventScroll:true}),50)}
  const bv=$("dd-bidv");if(bv){const set=(x,src)=>{x=Math.max(0,Math.min(100,x|0));S.sel=x;saveSel();bv.textContent=x;const r=$("dd-rng"),i=$("dd-bid");if(r&&src!=="r")r.value=x;if(i&&src!=="i")i.value=x;const k=$("dd-ok");if(k)k.disabled=false};
    const r=$("dd-rng");if(r)r.oninput=()=>set(+r.value,"r");
    document.querySelectorAll(".dd-qk").forEach(b=>b.onclick=()=>{set(+b.dataset.q);Sound.play("pick")});
    const i=$("dd-bid");if(i){i.oninput=()=>{const v=i.value.replace(/\D/g,"").slice(0,3);if(v!==i.value)i.value=v;if(v==="")return;set(parseInt(v,10),"i");if(+v>100)i.value=100};i.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();submit()}}}}
  const ok=$("dd-ok");if(ok)ok.onclick=submit;
  // นาฬิกาในใจ: จับเวลาด้วยนาฬิกาของเครื่องเอง (performance.now) ไม่ขึ้นกับความหน่วงของการโพล
  const clk=$("dd-clk");if(clk)clk.onclick=()=>{const s=S.st;if(!s||s.ph!=="answer"||S.busy||S.sel!=null)return;
    if(!(S.tc&&S.tc.r===s.r&&!S.tc.done)){S.tc={r:s.r,t0:performance.now()};clk.classList.add("run");clk.textContent=L("tStop");const tr=$("dd-trun");if(tr)tr.hidden=false;Sound.play("go");return}
    S.sel=Math.min(120000,Math.round(performance.now()-S.tc.t0));S.tc.done=true;saveSel();clk.disabled=true;clk.classList.remove("run");Sound.play("pick");submit()};
  const sh=$("lb-share");if(sh)sh.onclick=async()=>{const link=roomLink(S.code),text=L("shareText",codeFmt(S.code));if(navigator.share){try{await navigator.share({text,url:link});return}catch(e){}}copyTxt(text+" "+link)};
  const cp=$("lb-copy");if(cp)cp.onclick=()=>copyTxt(roomLink(S.code));
  const sc=$("lb-scr");if(sc)sc.onclick=()=>{window.open(screenUrl(S.code),"_blank");track("big_screen")};
  const st2=$("lb-start");if(st2)st2.onclick=async()=>{const p=S.st.players;if(p<1){toast(L("needPlayers"));return}
    if(p<4){const ok=await confirmBox({title:L("fewH"),text:L("fewT"),ok:L("fewOk"),cancel:L("wait"),icon:"👥"});if(!ok)return}st2.disabled=true;const j=await hostAct("start");if(!j)st2.disabled=false;else track("game_start",{n:p})};
  const jt=$("lb-join");if(jt)jt.onclick=()=>{const ov=overlay(`<h2>🙋 ${esc(L("joinToo"))}</h2><input class="dd-in" id="ov-n" maxlength="16" value="${esc(store.get("ddName",""))}" placeholder="${esc(L("yourName"))}" autocomplete="nickname"><p class="msg" id="ov-m" role="alert"></p><div class="btnrow2"><button class="btn ghost" id="ov-c" type="button">${esc(L("close"))}</button><button class="btn" id="ov-ok" type="button">${esc(L("joinBtn"))}</button></div>`,{label:L("joinToo")});
    const go=()=>{const n=cleanName($("ov-n").value);if(!n){$("ov-m").textContent=L("needName");return}store.set("ddName",n);ov.close();doJoin(S.code,n,false,null)};$("ov-ok").onclick=go;$("ov-c").onclick=ov.close;$("ov-n").onkeydown=e=>{if(e.key==="Enter")go()}}}
async function submit(){const st=S.st;if(!st||!S.pid||S.busy||st.ph!=="answer")return;const a=S.sel;if(a==null||!Number.isInteger(a)){toast(st.view.t==="e"?L("typeFirst"):L("pickFirst"));return}
  S.busy=true;const b=$("dd-ok");if(b)b.disabled=true;
  try{await api("/api/dd/answer",{code:S.code,pid:S.pid,r:st.r,a});Sound.play("lock");if(S.st&&S.st.r===st.r&&S.st.me&&S.st.me.a==null){S.st.me.a=a;S.st.answered++}track("answer",{t:st.view.t});draw();pollNow()}
  catch(e){if(e.code==="locked")pollNow();else{toast(errMsg(e));if(b)b.disabled=false;if(e.code==="out"||e.code==="closed")pollNow()}}
  finally{S.busy=false}}
// ---------- ปุ่มคนคุมเกม ----------
function hostBarHTML(){if(!S.hk)return "";const st=S.st,ph=st.ph;if(ph!=="answer"&&ph!=="reveal"&&ph!=="rules")return "";let b="";
  if(ph==="rules")b=`<button class="btn xl dd-go" id="hb-go" type="button">${esc(L("goBtn"))}</button>`;
  if(ph==="answer")b=`<button class="btn" id="hb-rev" type="button">${esc(L("revealNow"))}</button>`;
  else if(ph==="reveal")b=`<button class="btn xl" id="hb-next" type="button">${esc(st.view&&st.view.t==="s"&&!st.view.done?L("nextThrow"):st.r>=st.n-1?L("final"):L("next"))}</button>`;
  return `<div class="dd-hbar" role="group" aria-label="${esc(L("hostTag"))}">${b}<button class="btn ghost sm" id="hb-end" type="button">${esc(L("endGame"))}</button></div>`}
function bindHost(){const go=$("hb-go");if(go)go.onclick=async()=>{go.disabled=true;if(await hostAct("go"))Sound.play("go");else go.disabled=false};
  const rv=$("hb-rev");if(rv)rv.onclick=async()=>{rv.disabled=true;if(!await hostAct("reveal"))rv.disabled=false};
  const nx=$("hb-next");if(nx)nx.onclick=async()=>{nx.disabled=true;if(!await hostAct("next"))nx.disabled=false};
  const en=$("hb-end");if(en)en.onclick=async()=>{const ok=await confirmBox({title:L("endQ"),text:L("endT"),ok:L("endOk"),cancel:L("stay"),icon:"🏁"});if(ok)hostAct("end")};
  const pa=$("hb-again");if(pa)pa.onclick=playAgain}
async function hostAct(act,extra={}){if(!S.hk)return null;if((act==="start"||act==="next")&&(ROOMS.get(S.code)||{}).nr)extra=Object.assign({rules:false},extra);try{const j=await api("/api/dd/host",{code:S.code,key:S.hk,act,...extra});pollNow();return j}catch(e){toast(errMsg(e));pollNow();return null}}
// ---------- เฉลย ----------
function revealHTML(){const st=S.st,v=st.view,t=v.t,me=st.me,ply=!!(S.pid&&me);let h="";
  if(t==="m"){const cnt=(st.dist&&st.dist.cnt)||[0,0,0,0];h=`<p class="dd-ins">${esc(L("rvM"))} <b class="dd-mi">${itemImg(v.choices[v.ans])} ${esc(itemName(v.choices[v.ans]))}</b></p>${deskHTML(v.desk,{miss:v.miss,cls:"rv"})}
    <div class="dd-ch4 rv">${v.choices.map((it,i)=>`<div class="dd-ch ${i===v.ans?"ok":"no"}${ply&&me.a===i?" mine":""}"><span class="e">${itemImg(it)}</span><span>${esc(itemName(it))}</span><b class="n">${i===v.ans?"✓ ":""}${cnt[i]}</b></div>`).join("")}</div>`}
  else if(t==="d")h=`<div class="dd-q">${qHTML(v.q)}</div><p class="dd-ins">${esc(L("rvD"))}</p>${dBarsHTML(v,st.dist||{cnt:[0,0,0,0,0,0]},ply?me.a:null)}`;
  else if(t==="r"||t==="s")h=rpsRevealHTML();
  else if(t==="v")h=vRevealHTML();
  else if(t==="c"){const d=st.dist||{ok:0,n:0},nm=x=>x==null?"":itemName(x),K=L("cK"),kt=v.kind==="swap"?K.swap(nm(v.was),nm(v.now)):v.kind==="add"?K.add(nm(v.now)):K.gone(nm(v.was));
    const my=ply&&me.a!=null&&me.a>=0?me.a:null,marks=[[v.cell,"ok"]];if(my!=null&&my!==v.cell)marks.push([my,"no"]);
    h=`<p class="dd-ins">${esc(L("rvC"))} <b class="dd-mi">${esc(kt)}</b></p>${cDeskHTML(v.kind==="gone"?v.desk:v.after,{cls:"rv",hl:v.cell,marks})}<p class="small muted dd-c">${esc(L("cOk",d.ok,d.n))}</p>`}
  else if(t==="u"){const d=st.dist||{cnt:[],win:null,name:null},my=ply&&me.a>=1?me.a:null;
    h=`<p class="dd-ins">${esc(L("rvU"))}</p><ol class="dd-ugrid" id="dd-ug">${d.cnt.map((k,i)=>{const n=i+1,cls=n===d.win?"win":k===1?"uniq":k>1?"dup":"none";return `<li class="${cls}${n===my?" mine":""}" style="--d:${i*55}ms"><b>${numHTML(n)}</b><small>${k?"×"+k:""}</small></li>`}).join("")}</ol><p class="dd-vroom on">${esc(d.win!=null?L("uWin",d.win,d.name):L("uNone"))}</p>`}
  else if(t==="f"){const d=st.dist||{cnt:[],safe:0,n:0},my=ply&&me.a>=1?me.a:null;
    h=`<p class="dd-ins">${esc(L("rvF"))}</p><ol class="dd-fseq" id="dd-fseq">${v.seq.map((c,i)=>{const pos=i+1,sink=v.bust===pos,aft=v.bust&&pos>v.bust;return `<li class="${c.h!=null?"hz":"fs"}${sink?" sink":""}${aft?" aft":""}${my===pos?" mine":""}" style="--d:${i*420}ms"><span class="e" aria-hidden="true">${c.h!=null?FH[c.h]:FI[c.f]}</span><b>${c.h!=null?(sink?"💥":"⚠️"):"+"+c.v}</b><small>${aft?"":esc(L("fSum",sink?0:v.haul[i]))}</small><i class="who">${d.cnt[i]?"🏠×"+d.cnt[i]:""}</i></li>`}).join("")}</ol><p class="dd-vroom" id="dd-fend">${esc(v.bust?L("fSank",v.bust):L("fSafeAll"))}</p><p class="small muted dd-c">${esc(L("fSafeN",d.safe,d.n))}</p>`}
  else if(t==="t"){const d=st.dist||{times:[],best:[]},sec=x=>(x/1000).toFixed(2),g=d.times.map(x=>+(x/1000).toFixed(2)),my=ply&&me.a!=null&&me.a>=0?+(me.a/1000).toFixed(2):null;
    h=`<div class="dd-rvn"><small>${esc(L("tGoal"))}</small><b>${v.T}</b><small>${esc(L("secU"))}</small></div>${spreadHTML(g,v.T,my)}
      ${d.best.length?`<section class="card dd-tbest"><h3>🎯 ${esc(L("tBest"))}</h3><ol>${d.best.map((x,i)=>`<li><span class="rk">${rkIcon(i+1)}</span><b>${esc(x.name)}</b><span>${sec(x.a)} s</span></li>`).join("")}</ol></section>`:""}`}
  else if(t==="b"){const d=st.dist||{bids:[],avg:0,win:null,winners:0};h=`<p class="dd-ins">${esc(L("rvB"))}</p><div class="dd-bidrv" id="dd-bidrv">${bidLineHTML(d.bids,d.avg,d.win,ply&&me.a!=null&&me.a>=0?me.a:null)}</div>
    <div class="dd-bstat"><span>📏 ${esc(L("avgL",d.avg))}</span><span>🏆 ${esc(d.win!=null?L("winBid",d.win,d.winners):L("noWin"))}</span></div>`}
  else{const g=(st.dist&&st.dist.guesses)||[];h=`<div class="dd-rvn"><small>${esc(L("rvE"))}</small><b id="dd-n">${reduced()?v.n:0}</b><small>${esc(L("candies"))}</small></div><div class="dd-jar rv" id="dd-jar">${jarSVG(v.jar,v.n,true,true)}</div>
    ${S.screen?"":`<button class="btn ghost sm dd-zb" id="dd-zoom" type="button">${esc(L("zoom"))}</button>`}${spreadHTML(g,v.n,ply?me.a:null)}<p class="small muted dd-c">${esc(L("guessN",g.length))}${g.length?" · "+esc(L("best",st.dist.best)):""}</p>`}
  const survMid=t==="s"&&!v.done,mine=ply&&!survMid&&!(t==="s"&&!me.inSurv)?mineHTML():"";
  const bd=st.board&&!survMid?`<section class="card dd-bd${S.screen?" big":""}"><h3>🏆 ${esc(L("topH"))}</h3>${boardHTML(st.board,80,S.screen)}${!S.screen&&ply&&st.myRank&&!st.board.some(x=>x.me)?`<p class="small dd-meline">… #${st.myRank.rank} ${esc(me.name)} · ${fmt(st.myRank.score)}</p>`:""}</section>`:"";
  if(S.screen)return `<div class="dd-stage rv">${h}</div>`;
  return `<div class="dd-stage">${h}</div>${mine}${bd}`}
// เป่ายิ้งฉุบ: VS → มือ 3 แบบพร้อมจำนวน → ผลของฉัน (ชนะ/แพ้/เสมอ · รอด/ตก/เป่าใหม่) · เอาตัวรอดแสดงชื่อคนตก + คนที่ยังอยู่
function rpsRevealHTML(){const st=S.st,v=st.view,me=st.me,ply=!!(S.pid&&me),surv=v.t==="s",cnt=(st.dist&&st.dist.cnt)||[0,0,0],mx=Math.max(1,...cnt);
  const my=ply&&me.a!=null&&me.a>=0?me.a:null,outS=surv?C.rpsOut([0,1,2].flatMap(k=>Array(cnt[k]).fill(k))).out:[];
  const res=k=>{if(!cnt[k])return "none";if(surv)return outS.includes(k)?"lose":outS.length?"win":"draw";const w=cnt[(k+2)%3]>0,l=cnt[(k+1)%3]>0;return w&&!l?"win":l&&!w?"lose":"draw"};
  const hands=`<div class="dd-hands">${[0,1,2].map(k=>{const r=res(k);return `<div class="dd-hand ${r}${my===k?" mine":""}" style="--d:${k*160}ms;--w:${(cnt[k]/mx*100).toFixed(1)}%"><div class="im">${rpsImg("hand",k)}<span class="mk" aria-hidden="true">${r==="lose"?"✗":r==="win"?"✓":""}</span></div><b class="cnt" data-n="${cnt[k]}">0</b><span class="trk"><i></i></span><span class="nm">${esc(rpsName(k))}</span></div>`}).join("")}</div>`;
  let ban=null;
  if(ply){if(surv){if(!me.inSurv)ban=["draw",L("lateWatch"),L("survAlive",v.alive,v.all)];else if(me.outNow)ban=["lose",L("sOut"),L("survAlive",v.alive,v.all)];
      else if(me.alive)ban=v.outNow?["win",L("sSafe"),L("survAlive",v.alive,v.all)]:["draw",L("sReplay"),L("sReplayT")];else ban=["draw",L("youOut"),L("survAlive",v.alive,v.all)]}
    else if(my==null)ban=["lose",L("noAns"),"+0"];
    else{const b=cnt[(my+2)%3],l=cnt[(my+1)%3],k=b&&!l?"win":!b&&l?"lose":"draw";ban=[k,L(k==="win"?"rWin":k==="lose"?"rLose":"rDraw"),L("rBeat",b,l)+" · +"+(me.pts||0)]}}
  else if(surv)ban=v.done?["win",L("survDone"),L("survAlive",v.alive,v.all)]:v.outNow?["lose",L("outNowH")+" · "+v.outNow,L("survAlive",v.alive,v.all)]:["draw",L("sReplay"),L("sReplayT")];
  const banner=ban?`<div class="dd-rban ${ban[0]}">${rpsImg(ban[0])}<div><b>${esc(ban[1])}</b>${ban[2]?`<small>${esc(ban[2])}</small>`:""}</div></div>`:"";
  let sv="";if(surv&&st.surv){const o=st.surv.outNow||[],al=st.surv.alive||[],mn=me&&me.name;
    sv=st.surv.done?`<section class="card dd-surv done"><h3>🏆 ${esc(L("survDone"))}</h3><div class="dd-survpod">${al.map(n=>`<span class="sp${n===mn?" me":""}">👑 ${esc(n)}</span>`).join("")}</div>${o.length?`<p class="small muted">${esc(L("outNowH"))}: ${esc(o.join(", "))}</p>`:""}</section>`
      :`<section class="card dd-surv"><div><h3>💥 ${esc(L("outNowH"))} · ${o.length}</h3><p class="nl out">${o.length?o.map(n=>`<span${n===mn?' class="me"':""}>${esc(n)}</span>`).join(""):esc(L("noneOut"))}</p></div><div><h3>💪 ${esc(L("aliveH"))} · ${v.alive}</h3><p class="nl">${al.map(n=>`<span${n===mn?' class="me"':""}>${esc(n)}</span>`).join("")}</p></div></section>`}
  return `<div class="dd-rpsrv" id="dd-rps"><div class="dd-vs" aria-hidden="true">${rpsImg("burst-"+(surv?"fire":"gold"),null,"bst")}${rpsImg("vs",null,"vsi")}</div>${hands}${banner}</div>${sv}`}
function dBarsHTML(v,dist,myA){const cnt=dist.cnt,mx=Math.max(1,...cnt);
  return `<ol class="dd-bars" id="dd-bars">${v.opts.map((o,i)=>{const ok=v.ok[i],k=cnt[i],p=ok&&k?Math.round(100/k):0;
    return `<li class="dd-bar ${ok?"ok":"no"}${i===myA?" mine":""}" style="--w:${(k/mx*100).toFixed(1)}%;--d:${i*180}ms"><span class="k">${"ABCDEF"[i]}</span><span class="lab">${esc(tx(o))}${S.screen?`<small>${esc(tx2(o))}</small>`:""}</span><b class="cnt" data-n="${k}">0</b>
      <span class="trk"><i></i></span><span class="stamp" aria-label="${esc(ok?L("okL"):L("noL"))}">${ok?"✓":"✗"}</span><span class="pp">${ok?(k?esc(L("each",p)):"—"):"0"}</span></li>`}).join("")}</ol>`}
function spreadHTML(g,n,mine){if(!g.length)return "";const a=Math.max(0,Math.min(n,...g)),b=Math.min(Math.max(n,...g),n*3),span=Math.max(4,b-a),lo=Math.max(0,a-span*.06),hi=b+span*.06;
  const P=v=>(Math.max(0,Math.min(1,(v-lo)/(hi-lo)))*100).toFixed(2),stk={};
  const dots=g.map(v=>{const k=Math.round(+P(v)/2.2);const h=stk[k]=(stk[k]||0)+1;return `<i class="dot${v===mine?" me":""}${v>hi?" far":""}" style="left:${P(v)}%;--h:${Math.min(h-1,6)}" title="${v}"></i>`});
  return `<div class="dd-spread" aria-hidden="true"><div class="line">${dots.join("")}<b class="truth" style="left:${P(n)}%"><span>${n}</span></b></div><div class="ends"><span>${Math.round(lo)}</span><span>${Math.round(hi)}${b<Math.max(...g)?"+":""}</span></div></div>`}
// เสียงส่วนใหญ่: แถบนับโหวต + มงกุฎข้อที่คนเลือกมากสุด + ประโยคสรุปห้อง
function vRevealHTML(){const st=S.st,v=st.view,me=st.me,ply=!!(S.pid&&me),d=st.dist||{},cnt=d.cnt||v.opts.map(()=>0),top=d.top||[],mx=Math.max(1,...cnt),tops=top.filter(Boolean).length,my=ply?me.a:null;
  const fun=tops===1?L("vRoom",tx(v.opts[top.indexOf(true)])):tops>1?L("vRoomTie"):"";
  return `<div class="dd-q">${qHTML(v.q)}</div><p class="dd-ins">${esc(L("rvV"))}</p><ol class="dd-bars dd-vbars" id="dd-bars">${v.opts.map((o,i)=>`<li class="dd-bar ${top[i]?"ok":"no"}${i===my?" mine":""}" style="--w:${(cnt[i]/mx*100).toFixed(1)}%;--d:${i*200}ms"><span class="k">${"ABCD"[i]}</span><span class="lab">${esc(tx(o))}${S.screen?`<small>${esc(tx2(o))}</small>`:""}</span><b class="cnt" data-n="${cnt[i]}">0</b>
    <span class="trk"><i></i></span><span class="stamp" aria-hidden="true">${top[i]?"👑":""}</span><span class="pp">${top[i]?(tops>1?"+50":"+100"):"0"}</span></li>`).join("")}</ol>${fun?`<p class="dd-vroom" id="dd-vroom">${esc(fun)}</p>`:""}`}
// ประมูลลับ: เส้น 0–100 · จุดทุกคน · เส้นค่าเฉลี่ย · ผู้ชนะเรืองแสง · เกินเส้นจาง
function bidLineHTML(bids,avg,win,mine){const stk={},P=x=>Math.max(0,Math.min(100,x)).toFixed(1);let mineDone=false;
  const dots=(bids||[]).map((x,i)=>{const k=Math.round(x/3);const h=stk[k]=(stk[k]||0)+1;const me=mine!=null&&x===mine&&!mineDone;if(me)mineDone=true;
    return `<i class="dot${x>avg?" over":""}${win!=null&&x===win?" win":""}${me?" me":""}" style="left:${P(x)}%;--h:${Math.min(h-1,7)};--d:${Math.min(i,30)*40}ms" title="${x}"></i>`}).join("");
  return `<div class="dd-bline"><div class="zone" style="width:${P(avg)}%"></div><div class="line">${dots}</div><b class="avg" style="left:${P(avg)}%"><span>${avg}</span></b>
    <div class="ticks"><span>0</span><span>50</span><span>100</span></div></div>`}
function mineHTML(){const st=S.st,me=st.me,t=st.view.t,pts=me.pts||0,na=t!=="s"&&(me.a==null||me.a<0);let ex="";
  if(t==="e"&&!na)ex=`${L("yourGuess",me.a)} · ${L("offBy",Math.abs(me.a-st.view.n))}`;
  if(t==="v"&&!na)ex=pts>=100?L("vCrowd"):pts>0?L("vTie"):L("vMinor");
  if(t==="c"&&!na)ex=pts>0?L("cRight"):L("cWrong");
  if(t==="u"&&!na&&st.dist){const U=L("uMine"),k=st.dist.cnt[me.a-1];ex=`${L("yourNum",me.a)} · ${me.a===st.dist.win?U.win:k===1?U.uniq:U.dup}`}
  if(t==="f"&&!na)ex=`${L("fMine",me.a)} · ${st.view.bust&&me.a>=st.view.bust?L("fSunk"):L("fGot",st.view.haul[me.a-1])}`;
  if(t==="t"&&!na)ex=L("yourTime",(me.a/1000).toFixed(2),(Math.abs(me.a-st.view.T*1000)/1000).toFixed(2));
  if(t==="b"&&!na&&st.dist)ex=`${L("yourBid",me.a)} · ${me.a>st.dist.avg?L("overLine"):pts>=100?L("bWin"):L("underLine")}`;
  return `<section class="card dd-mine ${pts>0?"good":"zero"}" id="dd-mine"><small>${esc(na?L("noAns"):L("youGot"))}</small><b class="pts">+${pts}</b>${ex?`<small>${esc(ex)}</small>`:""}
    ${st.myRank?`<div class="tot"><span>${esc(L("total"))} <b>${fmt(st.myRank.score)}</b></span><span>${esc(L("rankOf",st.myRank.rank,st.myRank.of))}</span></div>`:""}</section>`}
const rkIcon=r=>r===1?"🥇":r===2?"🥈":r===3?"🥉":String(r);
// ตารางอันดับยาว: เลื่อนในกล่องไปให้เห็นแถวของตัวเอง (ไม่ขยับทั้งหน้า)
function boardFocus(){const o=document.getElementById("dd-board"),m=o&&o.querySelector("li.me");if(!o||!m||o.dataset.f)return;o.dataset.f="1";if(o.scrollHeight>o.clientHeight+4)o.scrollTop=Math.max(0,m.offsetTop-o.clientHeight/2+m.offsetHeight/2)}
try{new MutationObserver(()=>{if(document.getElementById("dd-board"))requestAnimationFrame(boardFocus)}).observe(document.body,{childList:true,subtree:true})}catch(e){}
function boardHTML(b,max,anim,pre){const pm=pre?new Map(pre.map(x=>[x.name,x.score])):null;
  return `<ol class="dd-board scroll${anim?" anim":""}" id="dd-board">${b.slice(0,max).map(x=>{const dl=pm?x.score-(pm.get(x.name)||0):0;return `<li class="${x.me?"me":""}" data-n="${esc(x.name)}"><span class="rk">${rkIcon(x.rank)}</span><b>${esc(x.name)}${x.me?` <small>(${esc(L("you"))})</small>`:""}</b>${dl>0?`<em class="dl">+${dl}</em>`:""}<span class="sc" data-v="${x.score}">${fmt(x.score)}</span></li>`}).join("")}</ol>`}
function runReveal(){const st=S.st,t=st.view.t,rm=reduced(),me=st.me,ply=!!(S.pid&&me),live=S.live;const stage=(ms,fn)=>S.stage.push(setTimeout(fn,rm?0:ms));const snd=k=>{if(live)Sound.play(k)};
  if(t==="b"){const box=$("dd-bidrv");if(box){snd("drum");stage(200,()=>box.classList.add("s1"));stage(1500,()=>{box.classList.add("s2");snd("sting")});stage(2300,()=>{box.classList.add("s3");if(ply)snd(me.pts>0?"ok":"no")})}}
  else if(t==="d"||t==="v"){const box=$("dd-bars");if(box){snd("drum");
    stage(300,()=>{box.classList.add("s1");box.querySelectorAll(".cnt").forEach((c,i)=>S.stage.push(setTimeout(()=>{countTo(c,+c.dataset.n,600);snd("bar")},rm?0:i*180)))});
    stage(2000,()=>{box.classList.add("s2");snd("sting")});stage(2800,()=>{box.classList.add("s3");const f=$("dd-vroom");if(f)f.classList.add("on");if(ply)snd(me.pts>0?"ok":"no")})}}
  else if(t==="r"||t==="s"){const box=$("dd-rps");if(box){snd("drum");
    stage(700,()=>{box.classList.add("s1");box.querySelectorAll(".cnt").forEach((c,i)=>S.stage.push(setTimeout(()=>{countTo(c,+c.dataset.n,500);snd("bar")},rm?0:i*160)))});
    stage(1500,()=>{box.classList.add("s2");snd("sting")});stage(2200,()=>{box.classList.add("s3");const b=box.querySelector(".dd-rban");if(b&&ply)snd(b.classList.contains("lose")?"no":b.classList.contains("win")?"ok":"click")})}}
  else if(t==="f"){const box=$("dd-fseq");if(box){box.classList.add("go");const n=st.view.seq.length;st.view.seq.forEach((c,i)=>stage(i*420+250,()=>snd(st.view.bust===i+1?"no":c.h!=null?"tock":"bar")));stage(n*420+300,()=>{const e=$("dd-fend");if(e)e.classList.add("on");snd("sting");if(ply)stage(500,()=>snd(me.pts>0?"ok":"no"))})}}
  else if(t==="e"){countTo($("dd-n"),st.view.n,1300);snd("sting");stage(1400,()=>{if(ply)snd(me.pts>0?"ok":"no")});const z=$("dd-zoom");if(z)z.onclick=()=>zoomJar(st.view.jar,st.view.n)}
  else{snd("sting");stage(900,()=>{if(ply)snd(me.pts>0?"ok":"no")})}
  if(S.screen)stage(t==="f"?5200:t==="d"||t==="v"?3300:t==="r"||t==="s"||t==="b"?2600:1700,flipBoard)}
// กระดานจอใหญ่: แถวเลื่อนจากอันดับก่อนรอบนี้ไปอันดับใหม่ (FLIP) + คะแนนนับขึ้น
function flipBoard(){const ol=$("dd-board");if(!ol)return;const pre=S.pre||[],idx={};pre.forEach((x,i)=>{idx[x.name]={i,s:x.score}});const lis=[...ol.children],h=lis[0]?lis[0].offsetHeight+8:48;
  ol.classList.add("go");lis.forEach((li,i)=>{const p=idx[li.dataset.n],sc=li.querySelector(".sc");if(p)countTo(sc,+sc.dataset.v,1200,p.s);const d=((p?Math.min(p.i,lis.length):lis.length)-i)*h;
    if(d&&!reduced()){li.style.transition="none";li.style.transform=`translateY(${d}px)`;requestAnimationFrame(()=>requestAnimationFrame(()=>{li.style.transition="transform 1s cubic-bezier(.2,.8,.2,1),opacity .4s";li.style.transform=""}))}})}
function zoomJar(jar,n){const ov=overlay(`<div class="dd-zoomj">${jarSVG(jar,n,true)}</div><p class="small muted" style="text-align:center;margin:0">${esc(L("rvE"))}: <b>${n}</b></p><button class="btn ghost block" type="button" id="zj-c">${esc(L("close"))}</button>`,{cls:"dd-wide",label:L("zoom")});$("zj-c").onclick=ov.close}
// ---------- จบเกม ----------
function podiumHTML(b){const top=b.slice(0,3),ord=[top[1],top[0],top[2]];
  return `<div class="dd-podium">${ord.map((x,i)=>x?`<div class="pod p${[2,1,3][i]}${x.me?" me":""}" style="--d:${[700,1300,200][i]}ms"><span class="pn">${esc(x.name)}</span><span class="ps">${fmt(x.score)}</span><div class="blk"><b>${rkIcon(x.rank)}</b></div></div>`:`<div class="pod none"></div>`).join("")}</div>`}
function endHTML(){const st=S.st,b=st.board||[],me=st.me,mr=st.myRank;
  if(S.pid&&me&&mr&&!S.screen)return `<div id="dd-bbr"></div>`;
  return `<section class="dd-final${S.screen?" big":""}"><small class="eyebrow">DESK DUEL · ${codeFmt(S.code)}</small><h2>🏆 ${esc(L("finalH"))}</h2>${podiumHTML(b)}${boardHTML(b,80)}</section>
    ${S.hk&&!S.screen?`<div class="dd-hbar"><button class="btn xl" id="hb-again" type="button">↻ ${esc(L("playAgain"))}</button></div>`:""}${S.screen?"":`<button class="btn ghost block" id="dd-eh" type="button">🏠 ${esc(L("home"))}</button>`}`}
function runEnd(){const st=S.st,b=st.board||[],me=st.me,mr=st.myRank;const eh=$("dd-eh");if(eh)eh.onclick=renderHome;
  if(!$("dd-bbr"))return;
  const tone=mr.rank===1?"perfect":mr.rank<=3?"great":"nice";
  BBResult.render($("dd-bbr"),{theme:"df",tone,eyebrow:"DESK DUEL · "+codeFmt(S.code),title:L("youPlaced",mr.rank),who:me.name,fmt,score:{value:mr.score,label:L("ptsU")},scoreSub:L("rankOf",mr.rank,mr.of),
    stats:[{v:"#"+mr.rank,l:L("sRank")},{v:fmt(mr.score),l:L("sScore")},{v:String(mr.of),l:L("sPlayers")}],
    primary:S.hk?{label:L("playAgain"),icon:"↻",onClick:playAgain}:{label:L("home"),icon:"🏠",onClick:renderHome},
    rewards:{title:L("finalH"),html:podiumHTML(b)+boardHTML(b,80)},
    more:[{label:L("home"),icon:"🏠",onClick:renderHome},{label:L("otherGames"),icon:"🎮",onClick:()=>{location.href=LINKS.home}}],
    celebrate:mr.rank===1?"big":mr.rank<=3})}
async function playAgain(){const st=S.st,k=st?st.k:3,lang=st?st.lang:UI,nm=S.pid&&st&&st.me?st.me.name:null;
  try{const nr=!!(ROOMS.get(S.code)||{}).nr,j=await api("/api/dd/rooms",st&&st.g?{games:st.g,lang}:{k,lang});ROOMS.put(j.code,{hk:j.hostKey,nr});track("room_again",{k});toast(L("newRoomOk"),3500);if(nm)await doJoin(j.code,nm,false,null);else enterRoom(j.code)}catch(e){toast(errMsg(e))}}

// ===================== เริ่ม =====================
function applyLang(){document.documentElement.lang=UI;document.querySelectorAll("[data-i]").forEach(el=>{const v=L(el.dataset.i);if(typeof v==="string")el.textContent=v});
  $("lg-th").setAttribute("aria-pressed",String(UI==="th"));$("lg-en").setAttribute("aria-pressed",String(UI==="en"));$("snd").textContent=Sound.on?"🔊":"🔇";$("snd").setAttribute("aria-label",L("sound"));$("snd").setAttribute("aria-pressed",String(Sound.on));
  const nb=$("dd-net");if(nb&&!nb.hidden)nb.textContent="📡 "+L("net")}
document.querySelectorAll(".lang [data-lg]").forEach(b=>b.onclick=()=>{if(UI===b.dataset.lg)return;UI=b.dataset.lg;store.set("esqLang",UI);applyLang();
  if(S.alive&&S.st){S.key="";draw()}else if(!$("v-home").hidden)renderHome();else if(S.code&&$("dd-jf")){const v=$("dd-jn").value;joinForm(S.code,v,S.jg)}});
$("snd").onclick=()=>{Sound.toggle();applyLang()};
document.addEventListener("pointerdown",()=>Sound.unlock(),{once:true,capture:true});
document.addEventListener("visibilitychange",()=>{if(!document.hidden)pollNow()});
window.addEventListener("beforeunload",e=>{if(inGame()){e.preventDefault();e.returnValue=""}});
applyLang();
{const q=new URLSearchParams(location.search),c=normCode(q.get("room"));if(c.length===6)enterRoom(c,{screen:q.get("screen")==="1"});else renderHome()}
