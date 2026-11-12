// ===================== Devil Fruit Lab · หน้าเกม =====================
const REMOTE=__REMOTE__, DFDATA=__DFDATA__, DFMETA=__DFMETA__;
const LINKS={home:"__LINK_HOME__",privacy:"__LINK_PRIVACY__",terms:"__LINK_TERMS__"}, MASCOT="__MARK192__";
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const store={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
let UI=store.get("esqLang",null)||((navigator.language||"").toLowerCase().startsWith("th")?"th":"en");
const L=(k,...a)=>{const v=I18N[UI][k]??I18N.th[k];return typeof v==="function"?v(...a):v};
const tx=p=>p?(UI==="th"?p[0]:p[1])||p[0]:"";
const fmt=n=>Math.round(n||0).toLocaleString("en-US");
const reduced=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
// ---------- แกนเกม: พรีวิวใช้ข้อมูลเต็ม · เว็บจริงใช้ metadata (ไม่มีโจทย์/เฉลย) ----------
const BASE=DFDATA||{ver:DFMETA.ver,qt:DFMETA.qt,cats:DFMETA.cats,fruits:DFMETA.fruits,users:[],ual:[],q:DFMETA.qmeta.map(a=>({f:a[0],t:a[1],d:a[2],s:a[3],n:a[4],a:a[5]?"?":"",v:a[6],h:[],o:[],q:["",""]}))};
const G=makeDFCore(BASE),CFG=G.CFG,FR=G.FR,NF=FR.length,NC=G.NC,DFVER=BASE.ver;
const CK=G.CATS;   // ["para","zoan","ancient","mythic","logia","mystery","film"]
const FILMC=CK.indexOf("film");
const catName=c=>c<0?L("allCats"):L("cats")[CK[c]][0];
const catSub=c=>c<0?"":L("cats")[CK[c]][1];
const qtName=k=>(L("qt")[k]||k);
const DIFFN=()=>L("diffs");
// ---------- ภาพผลปีศาจ (ออกแบบเอง: รูปทรงผลไม้ + ลายวน + สีตามหมวด · ไม่ใช้ภาพจากต้นฉบับ) ----------
const PAL=[["#c9a2ff","#8a55f0","#4a2399"],["#ff8cc6","#e0479a","#7d1650"],["#ffc777","#e88a1f","#7a3f06"],["#fff08a","#f2c230","#8a6200"],["#9cf1ff","#2fc3e8","#0b5a73"],["#c8c3e6","#8a84b8","#3e3966"],["#9db8ff","#5b84f5","#1f3a99"]];
function hsh(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
const SHAPES=["M50 18C72 18 86 36 86 58C86 80 70 94 50 94C30 94 14 80 14 58C14 36 28 18 50 18Z","M50 16C64 16 70 30 72 40C84 48 88 62 84 74C78 90 64 96 50 96C36 96 22 90 16 74C12 62 16 48 28 40C30 30 36 16 50 16Z",
  "M50 14C68 14 80 34 80 56C80 80 66 96 50 96C34 96 20 80 20 56C20 34 32 14 50 14Z","M50 26C58 14 80 16 86 34C92 54 78 80 50 94C22 80 8 54 14 34C20 16 42 14 50 26Z"];
function fruitSVG(fi,o={}){const f=FR[fi]||{id:"x",cat:5},h=hsh(f.id||String(fi)),p=PAL[f.cat]||PAL[5],sh=SHAPES[h%SHAPES.length],uid="g"+fi+"_"+(o.k||"");
  const lock=!!o.lock,sw=6+(h>>3)%3,spots=[];for(let k=0;k<sw;k++){const a=(h>>(k*3))&255,g=(k*97+h%89)%100,x=22+((a*37+k*53+g)%58),y=32+((a*19+k*29+g*3)%56),r=6+((a>>2)%6);spots.push([x,y,r,(a&1)?1:-1])}
  const spiral=([x,y,r,dir])=>`<path d="M${x} ${y}m${-r*.25} 0a${r*.25} ${r*.25} 0 1 ${dir>0?1:0} ${r*.5} 0a${r*.5} ${r*.5} 0 1 ${dir>0?1:0} ${-r} 0a${r*.75} ${r*.75} 0 1 ${dir>0?1:0} ${r*1.5} 0a${r} ${r} 0 1 ${dir>0?1:0} ${-r*2} 0"/>`;
  const leafR=-30+(h%50);
  const lbl=o.label?` role="img" aria-label="${esc(o.label)}"`:' aria-hidden="true"';
  if(lock)return `<svg class="fsvg lock" viewBox="0 0 100 104"${lbl}><path d="${sh}" fill="#151834" stroke="#3a3f72" stroke-width="2.5" stroke-dasharray="5 4"/><path d="M50 18c0-6 2-10 6-13" fill="none" stroke="#3a3f72" stroke-width="3" stroke-linecap="round"/><text x="50" y="68" text-anchor="middle" font-family="Fredoka,Mitr,sans-serif" font-weight="700" font-size="34" fill="#5c5f9a">?</text></svg>`;
  return `<svg class="fsvg" viewBox="0 0 100 104"${lbl}><defs><radialGradient id="${uid}b" cx="38%" cy="34%" r="75%"><stop offset="0" stop-color="${p[0]}"/><stop offset=".55" stop-color="${p[1]}"/><stop offset="1" stop-color="${p[2]}"/></radialGradient><clipPath id="${uid}c"><path d="${sh}"/></clipPath></defs>
  <path d="${sh}" fill="url(#${uid}b)"/><g clip-path="url(#${uid}c)" fill="none" stroke="${p[2]}" stroke-opacity=".75" stroke-width="2.6" stroke-linecap="round">${spots.map(spiral).join("")}</g>
  <ellipse cx="36" cy="38" rx="9" ry="5" fill="#fff" opacity=".35" transform="rotate(-30 36 38)"/><path d="M50 20c0-7 3-12 8-15" fill="none" stroke="#2a1a3f" stroke-width="4" stroke-linecap="round"/>
  <path d="M55 9c8-6 18-4 22 2c-8 6-17 5-22-2Z" fill="#3ee0a1" stroke="#0e6b4b" stroke-width="1.5" transform="rotate(${leafR} 55 9)"/></svg>`}
const logoHTML=()=>`<div class="dlogo" role="img" aria-label="DEVIL FRUIT LAB"><span class="dl-f">${fruitSVG(0,{k:"logo"})}</span><span class="dl-t"><b>DEVIL FRUIT</b><i>LAB</i></span></div>`;
// ---------- ตัวเลข/วัน ----------
const dayKeyTH=(ms=Date.now())=>new Date(ms+7*36e5).toISOString().slice(0,10);
function untilMidnightTH(){const now=Date.now(),d=new Date(now+7*36e5);const next=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()+1)-7*36e5;const s=Math.max(0,Math.floor((next-now)/1000));return L("countdown",Math.floor(s/3600),Math.floor(s%3600/60))}
const track=(name,props={})=>{try{window.dispatchEvent(new CustomEvent("beepbloom:analytics",{detail:{game:"devil-fruit",name,...props,t:Date.now()}}))}catch(e){}};
// ---------- เสียง (สังเคราะห์) ----------
const Sound=(()=>{let on=store.get("esqSound",true)!==false,ctx=null;
  const ensure=()=>{if(!ctx){try{ctx=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return null}}if(ctx.state==="suspended")ctx.resume();return ctx};
  function tone(f,d,type,vol,when,slide){const c=ensure();if(!c)return;const t0=c.currentTime+(when||0),o=c.createOscillator(),g=c.createGain();o.type=type||"sine";o.frequency.setValueAtTime(f,t0);
    if(slide)o.frequency.exponentialRampToValueAtTime(slide,t0+d);g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(vol||.07,t0+.01);g.gain.exponentialRampToValueAtTime(.0001,t0+d);o.connect(g).connect(c.destination);o.start(t0);o.stop(t0+d+.03)}
  const fx={click:()=>tone(660,.05,"triangle",.035),hint:()=>tone(520,.12,"sine",.05,0,760),correct:()=>{tone(784,.09,"triangle");tone(1175,.15,"triangle",.06,.08)},wrong:()=>tone(240,.24,"sawtooth",.04,0,150),
    combo:()=>[880,1109,1319].forEach((f,i)=>tone(f,.1,"triangle",.05,i*.06)),rank:()=>[523,659,784,1047,1319].forEach((f,i)=>tone(f,.16,"triangle",.06,i*.09)),
    discover:()=>[659,988,1319,1760].forEach((f,i)=>tone(f,.14,"sine",.06,i*.08)),win:()=>[523,659,784,1047].forEach((f,i)=>tone(f,.18,"triangle",.06,i*.11))};
  return {get on(){return on},toggle(){on=!on;store.set("esqSound",on);if(on){ensure();fx.click()}return on},play(k){if(on&&fx[k])try{fx[k]()}catch(e){}},unlock(){if(on)ensure()}}})();
// ---------- ผู้เล่น (ชื่อ/รหัสอุปกรณ์ใช้ร่วมกับเกมอื่นใน Beepbloom) ----------
const randHex=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>b.toString(16).padStart(2,"0")).join("");
function pid(){let p=store.get("esqPid","");if(!/^[a-f0-9]{24}$/.test(p)){p=randHex(12);store.set("esqPid",p)}return p}
const cleanName=s=>[...String(s||"").replace(/[\u0000-\u001f<>]/g,"").replace(/\s+/g," ").trim()].slice(0,20).join("");
__NAMES__
function funnyName(){for(let k=0;k<30;k++){const a=ANIMALS[Math.floor(Math.random()*ANIMALS.length)],d=ADJS[Math.floor(Math.random()*ADJS.length)],n=(UI==="th"?`${a[0]} ${a[1]}${d[0]}`:`${a[0]} ${d[1]} ${a[2]}`)+" "+(10+Math.floor(Math.random()*90));if([...n].length<=20)return n}return "🐼 Panda "+(10+Math.floor(Math.random()*90))}
const myName=()=>{const a=window.BBAuth&&BBAuth.state==="authenticated"&&BBAuth.user&&BBAuth.user.user&&BBAuth.user.user.nickname;return a||cleanName(store.get("esqName",""))};
// ---------- ความคืบหน้าถาวร ----------
const PKEY="dfProg",MKEY="dfMem";
function freshProg(){return {v:1,pb:{},pts:0,runs:0,dex:{},ach:{},jr:{},daily:{},streak:{last:null,count:0,best:0},best:{rush:0},cnt:{nohint:0,fast:0,typed:0,perfect:0,made:0},set:{sp:null,film:true,hard:false,tut:false},filt:{cat:-1,diffs:[],types:[],typed:false}}}
function loadP(){const f=freshProg(),p=Object.assign(f,store.get(PKEY,{}));for(const k of ["set","cnt","streak","best","filt"])p[k]=Object.assign(freshProg()[k],p[k]||{});for(const k of ["dex","ach","jr","daily","pb"])p[k]=p[k]&&typeof p[k]==="object"?p[k]:{};return p}
let P=loadP(),MEM=store.get(MKEY,{});   // MEM: index คำถาม → [เห็น, ถูก, ผิด, วันล่าสุด, เวลาเฉลี่ย×10, เร็วสุด×10, คำใบ้ที่ใช้, ผลล่าสุด(1/0)]
const saveP=()=>store.set(PKEY,P),saveM=()=>store.set(MKEY,MEM);
const SPV=[0,0,0,1,2,2];   // ตอบ "อ่านถึงไหน" → ระดับสปอยล์สูงสุดของข้อมูล (Canon / Wano / Final Saga)
const spMax=()=>P.set.sp==null?2:SPV[P.set.sp];
const filmOn=()=>P.set.film!==false;
const RANK_AT=[0,15e3,50e3,120e3,300e3,700e3,1.5e6];
const rankOf=b=>RANK_AT.reduce((r,v,i)=>b>=v?i:r,0);
const rankName=r=>L("ranks")[r];
const DW=[1,1.5,2,2.5];
const catW=Array.from({length:NC},(_,c)=>G.byCat[c].reduce((a,q)=>a+DW[G.Q[q].d],0)),allW=G.Q.reduce((a,q)=>a+DW[q.d],0);
// Mastery: นับเฉพาะ "คำถามไม่ซ้ำ" ที่ผลล่าสุดตอบถูก ถ่วงตามความยาก → ตอบข้อง่ายข้อเดิมซ้ำ ๆ ไม่ทำให้ค่าเฟ้อ
function mastery(c){let g=0;const list=c<0?G.Q.map((_,i)=>i):G.byCat[c];for(const q of list){const m=MEM[q];if(m&&m[7]===1)g+=DW[G.Q[q].d]}const v=100*g/((c<0?allW:catW[c])||1);return Math.min(100,v<10?Math.floor(v*10)/10:Math.floor(v))}
function fruitStars(fi){const l=G.byFruit[fi];if(!l||!l.length)return 0;const ok=l.filter(q=>MEM[q]&&MEM[q][7]===1).length,r=ok/l.length;return r>=.7?3:r>=.4?2:ok>0?1:0}
const dexN=()=>Object.keys(P.dex).length;
const dexCat=c=>FR.reduce((a,f,i)=>a+(f.cat===c&&P.dex[i]?1:0),0);
const catTotal=c=>FR.filter(f=>f.cat===c).length;
const stars=(c,k)=>((P.jr[c]||{})[k])||0;
const needStage=c=>Math.min(3,G.stagesOf(c));
const catOpen=c=>{if(c===FILMC&&!filmOn())return false;if(c===0)return true;let p=c-1;if(p===FILMC)p--;return stars(p,needStage(p))>0};
const stageOpen=(c,k)=>catOpen(c)&&(k===1||stars(c,k-1)>0);
function nextStage(c){const S=G.stagesOf(c);for(let k=1;k<=S;k++)if(!stars(c,k))return k;return S}
function curCat(){let cur=0;for(let c=0;c<NC;c++)if(catOpen(c)&&c!==FILMC){cur=c;if(nextStage(c)<G.stagesOf(c)||!stars(c,G.stagesOf(c)))break}return cur}
const journeyDone=c=>{const S=G.stagesOf(c);let n=0;for(let k=1;k<=S;k++)if(stars(c,k))n++;return n};
function streakNow(){const s=P.streak;if(!s.last)return 0;const d=G.dayIndex(dayKeyTH())-G.dayIndex(s.last);return d<=1?s.count:0}
function histPayload(){const seen=new Set(),slow=new Set(),wrongF=new Set();
  for(const k in MEM){const q=+k,m=MEM[k];if(!G.Q[q])continue;seen.add(q);if(m[7]===1&&m[4]>150)slow.add(q);if(m[7]===0)wrongF.add(G.Q[q].f)}
  for(const k in MEM){if(MEM[k][7]===1&&G.Q[+k])wrongF.delete(G.Q[+k].f)}
  return {seen:G.setToBits(seen),slow:G.setToBits(slow),wrongF:[...wrongF].slice(0,150),ver:DFVER}}
function memAdd(r){if(!G.Q[r.i])return;const m=MEM[r.i]||[0,0,0,0,0,0,0,0];m[0]++;if(r.ok)m[1]++;else m[2]++;m[3]=G.dayIndex(dayKeyTH());const t10=Math.round(r.t*10);
  m[4]=m[0]>1?Math.round((m[4]*(m[0]-1)+t10)/m[0]):t10;if(r.ok)m[5]=m[5]?Math.min(m[5],t10):t10;m[6]+=Math.max(0,(r.tier||1)-1);m[7]=r.ok?1:0;MEM[r.i]=m}
// ---------- เอนจิน: Local (พรีวิว) / Remote (เว็บจริง) หน้าตาเดียวกัน ----------
function LocalEngine(){let st=null,fin=null;const now=()=>Date.now();
  return {kind:"local",async start(o){const day=dayKeyTH(),h=histPayload(),hist={seen:G.bitsToSet(h.seen),slow:G.bitsToSet(h.slow),wrongF:h.wrongF};const sp=spMax(),film=filmOn(),hard=P.set.hard||o.mode==="hardcore";
      if(o.mode==="daily"){st=G.newState({mode:"daily",qs:G.dailySet(day,DFVER),day,sp:0,film:false,seed:Date.now()});st.official=!P.daily[day]}
      else if(o.mode==="journey")st=G.newState({mode:"journey",qs:G.stageSet(o.cat,o.stage,Date.now()>>>0,sp,film,hist),cat:o.cat,stage:o.stage,sp,film,seed:Date.now(),hardcore:hard});
      else if(o.mode==="rush")st=G.newState({mode:"rush",sp,film,cat:o.cat??-1,seed:Date.now(),histBits:h,hardcore:hard});
      else if(["whoate","power","hardcore","practice"].includes(o.mode))st=G.newState({mode:o.mode,qs:G.modeSet(o.mode,{cat:o.cat??-1,sp,film,seed:Date.now()>>>0,hist,diffs:o.diffs,types:o.types,typed:o.typed}),cat:o.cat??-1,sp,film,seed:Date.now(),hardcore:hard||(o.mode==="practice"&&!!o.typed)});
      else throw {code:"room_local"};
      if(st.mode!=="rush"&&st.qs.length<3)throw {code:"few"};
      return {sid:"local",mode:st.mode,n:st.mode==="rush"?null:st.qs.length,cat:st.cat,stage:st.stage,official:st.official,day:st.day}},
    async next(){const r=G.next(st,now());if(r.err==="finished"||(!r.q&&!r.err))return {final:fin||G.final(st)};if(r.err)throw {code:r.err};return r},
    async hint(){const r=G.hint(st,now());if(r.err)throw {code:r.err};return r},async know(){const r=G.know(st,now());if(r.err)throw {code:r.err};return r},
    async answer(a){const r=G.answer(st,a,now());if(r.err)throw {code:r.err};if(r.last){fin=G.final(st);fin.official=st.mode==="daily"?st.official:undefined;r.final=fin}return r}}}
async function apiCall(path,body,method="POST"){let r;try{r=await fetch(path,method==="POST"?{method,cache:"no-store",headers:{"content-type":"application/json"},body:JSON.stringify(body)}:{cache:"no-store"})}catch(e){throw {code:"net"}}
  let j=null;try{j=await r.json()}catch(e){}if(!r.ok||!j)throw {code:(j&&j.error)||(j?"net":"no_api"),status:r.status};return j}
function RemoteEngine(){let sid=null;const call=(p,b)=>apiCall("/api/df/"+p,b);
  return {kind:"remote",get sid(){return sid},async start(o){const b={pid:pid(),mode:o.mode,name:o.name||myName(),sp:spMax(),film:filmOn(),hardcore:P.set.hard,ver:DFVER,cat:o.cat??-1};
      if(o.mode==="journey")b.stage=o.stage;if(o.mode==="room")b.code=o.code;if(o.mode==="practice"){b.diffs=o.diffs||[];b.types=o.types||[];b.typed=!!o.typed}
      if(o.mode!=="daily"&&o.mode!=="room")Object.assign(b,histPayload());
      const j=await call("start",b);sid=j.sid;return j},
    next(){return call("next",{sid})},hint(){return call("hint",{sid})},know(){return call("know",{sid})},answer(a){return call("answer",{sid,...a})},result(){return call("result",{sid})}}}
const API=REMOTE?RemoteEngine():null;
async function apiGet(path){if(!REMOTE)throw {code:"off"};return apiCall(path,null,"GET")}
const errMsg=e=>{const c=e&&e.code;if(c==="stale"){let done=true;try{done=!!sessionStorage.getItem("dfReloaded");if(!done)sessionStorage.setItem("dfReloaded","1")}catch(x){}if(!done)setTimeout(()=>location.reload(),600)}return (L("e")[c])||L("e").net};
// ---------- UI พื้นฐาน ----------
const VIEWS=["home","journey","cat","play","result","dex","board","settings","room","practice"];
let VIEW="home";
const DOCKV={home:"home",journey:"journey",cat:"journey",practice:"practice",dex:"dex",board:"board",settings:"home",room:"home"};
function show(v){VIEW=v;if(v!=="play"&&window.BBMusic)BBMusic.stop();const dk=$("dock");if(dk){const on=v in DOCKV;dk.hidden=!on;document.body.classList.toggle("dockon",on);dk.querySelectorAll("button").forEach(b=>{if(b.dataset.go===DOCKV[v])b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")})}
  if(v!=="room"&&v!=="result")stopRoomPoll();VIEWS.forEach(x=>{$("v-"+x).hidden=x!==v});document.body.dataset.view=v;const h1=document.querySelector("main>h1.sr-only");if(h1)h1.hidden=v==="result";if(v!=="result"&&window.BBResult&&BBResult.active)BBResult.active.destroy();window.scrollTo({top:0});const ft=document.querySelector("footer");if(ft)ft.hidden=v==="play"}
function go(v,arg){if(v==="play"){show("play");return}const h="#/"+v+(arg!=null?"/"+arg:"");if(location.hash!==h)location.hash=h;else route()}
function route(){if(GAME&&GAME.active)return;{const rm=location.hash.match(/^#\/room\/([A-Z0-9]{6})$/);if(rm){openRoom(rm[1]);return}}const m=location.hash.match(/^#\/(\w+)(?:\/(-?\d+))?/);const v=m?m[1]:"home",a=m&&m[2]!=null?+m[2]:null;
  if(v==="journey")renderJourney();else if(v==="cat"&&a!=null&&a>=0&&a<NC)renderCat(a);else if(v==="dex")renderDex();else if(v==="board")renderBoard();else if(v==="settings")renderSettings();
  else if(v==="room")renderRoomHub();else if(v==="practice")renderPractice();else if(v==="rush"){renderHome();if(P.set.tut)setTimeout(()=>startGame({mode:"rush"}),60)}
  else if(v==="daily"){renderHome();if(P.set.tut){const D=$("h-daily");if(D)setTimeout(()=>D.click(),80)}}else renderHome()}
window.addEventListener("hashchange",route);
function toast(t,ms=2400){const el=document.createElement("div");el.className="toast";el.setAttribute("role","status");el.textContent=t;document.body.appendChild(el);setTimeout(()=>el.remove(),ms)}
function popText(t){const el=document.createElement("div");el.className="pop";el.setAttribute("aria-hidden","true");el.textContent=t;document.body.appendChild(el);setTimeout(()=>el.remove(),1050)}
function confetti(n=60){if(reduced())return;const c=document.createElement("div");c.className="confetti";const cols=["#86e3ff","#a97bff","#ff5fa2","#ffd23f","#3ee0a1"];
  for(let i=0;i<n;i++){const s=document.createElement("i");s.style.left=Math.random()*100+"%";s.style.background=cols[i%cols.length];s.style.animationDelay=Math.random()*.6+"s";s.style.animationDuration=1.4+Math.random()*1.2+"s";c.appendChild(s)}document.body.appendChild(c);setTimeout(()=>c.remove(),3200)}
function countUp(el,from,to,ms=900){if(!el)return;if(reduced()){el.textContent=fmt(to);return}const t0=performance.now();let done=false;const f=t=>{if(done)return;const p=Math.min(1,(t-t0)/ms),e=1-Math.pow(1-p,3);el.textContent=fmt(from+(to-from)*e);if(p<1)requestAnimationFrame(f);else done=true};requestAnimationFrame(f);setTimeout(()=>{done=true;el.textContent=fmt(to)},ms+120)}
// แผ่นล่าง (bottom sheet) / กล่องโต้ตอบ: เลื่อนได้ในตัว · ปิดด้วย Esc / ปุ่ม / แตะพื้นหลัง
function overlay(html,onClose,o={}){const host=$("ovl");const prev=document.activeElement;host.innerHTML=`<div class="ovl" role="dialog" aria-modal="true"${o.label?` aria-label="${esc(o.label)}"`:""}><div class="sheet${o.cls?" "+o.cls:""}">${o.grab===false?"":'<span class="grab" aria-hidden="true"></span>'}${html}</div></div>`;
  const sh=host.querySelector(".sheet"),bg=host.querySelector(".ovl");document.body.classList.add("modal");
  const f=sh.querySelector("button,input,a,select");f&&setTimeout(()=>f.focus({preventScroll:true}),30);
  const k=e=>{if(e.key==="Escape")close();if(e.key==="Tab"){const fs=[...sh.querySelectorAll("button:not([disabled]),input,a[href],select")];if(!fs.length)return;const a=fs[0],b=fs[fs.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();b.focus()}else if(!e.shiftKey&&document.activeElement===b){e.preventDefault();a.focus()}}};
  document.addEventListener("keydown",k);if(o.dismiss!==false)bg.addEventListener("click",e=>{if(e.target===bg)close()});
  let closed=false;function close(){if(closed)return;closed=true;document.removeEventListener("keydown",k);host.innerHTML="";document.body.classList.remove("modal");try{prev&&prev.focus&&prev.focus({preventScroll:true})}catch(e){}onClose&&onClose()}return {el:sh,close}}
function askName(){return new Promise(res=>{const cur=myName();if(cur){res(cur);return}
  const ov=overlay(`<h2>${esc(L("nameH"))}</h2><p class="muted small">${esc(L("nameS"))}</p><div class="typed"><input id="nm-in" maxlength="20" autocomplete="off" enterkeyhint="done" aria-label="${esc(L("nameH"))}"><button class="btn ghost sm" id="nm-rand" type="button" aria-label="${esc(L("nameRand"))}">🎲</button></div><div class="msg" id="nm-msg" role="alert"></div><button class="btn block" id="nm-go" type="button">${esc(L("nameGo"))}</button>`,()=>res(null));
  const inp=$("nm-in");inp.value=funnyName();$("nm-rand").onclick=()=>{inp.value=funnyName()};
  const ok=()=>{const v=cleanName(inp.value);if(!v){$("nm-msg").textContent=L("nameBad");return}store.set("esqName",v);window.BBName&&BBName.render();res(v);res=()=>{};ov.close()};
  $("nm-go").onclick=ok;inp.addEventListener("keydown",e=>{if(e.key==="Enter")ok()})})}
const fruitName=fi=>FR[fi]?FR[fi].n:"";
function fruitCard(fi,o={}){const f=FR[fi];if(!f)return "";const got=!!P.dex[fi];
  if(o.lock||!got&&!o.show)return `<button type="button" class="fcard lock" data-f="${fi}" aria-label="${esc(L("undiscovered"))}">${fruitSVG(fi,{lock:true})}<b>???</b><small>${esc(catName(f.cat))}</small></button>`;
  const s=fruitStars(fi);return `<button type="button" class="fcard c${f.cat}${o.isNew?" new":""}" data-f="${fi}" aria-label="${esc(f.n+" · "+catName(f.cat))}">${fruitSVG(fi,{k:o.k||"c"})}<b>${esc(f.n)}</b><small>${esc(L("subT")[f.st]||f.st)}</small><span class="st" aria-hidden="true">${"★".repeat(s)}${"☆".repeat(3-s)}</span></button>`}
// ---------- หน้าแรกของเกม ----------
let DAILYINFO=null,BOARDTOP=null;
function recommend(){   // โหมดแนะนำ: หมวดที่ยังอ่อนสุด (เปิดแล้ว) → ฝึกหมวดนั้น · ยังไม่เคยเล่นโหมดพิเศษ → แนะนำโหมดนั้น
  if(!P.cnt.typed&&P.runs>=3)return {mode:"hardcore",t:L("recHard"),s:L("recHardS")};
  const open=[...Array(NC).keys()].filter(c=>catOpen(c)&&G.byCat[c].length);let best=null;for(const c of open){const m=mastery(c);if(!best||m<best.m)best={c,m}}
  if(P.runs<2)return {mode:"whoate",t:L("mWho"),s:L("mWhoS")};
  return best?{mode:"practice",cat:best.c,t:L("recCat",catName(best.c)),s:L("recCatS",best.m)}:{mode:"power",t:L("mPow"),s:L("mPowS")}}
function renderHome(){show("home");const pts=P.pts,r=rankOf(pts),nextAt=RANK_AT[r+1];const day=dayKeyTH(),played=P.daily[day],stk=streakNow();
  const cc=curCat(),cs=nextStage(cc),S=G.stagesOf(cc),rp=nextAt?Math.max(3,100*(pts-RANK_AT[r])/(nextAt-RANK_AT[r])):100,rec=recommend(),dn=dexN();
  // โครงเดียวกับ NINJA QUIZ: มือถือเรียงแถวเดียว · จอกว้างซ้าย = ปก สถานะ คำแนะนำ · ขวา = ภารกิจวันนี้ โหมด อันดับ
  $("v-home").innerHTML=`<div class="hcol ha">
  <section class="dhero" aria-label="DEVIL FRUIT LAB"><img class="gcover" src="__DFCOVER__" alt="DEVIL FRUIT LAB" width="1280" height="720" fetchpriority="high" decoding="async"><p class="tag">${esc(L("tagline"))}</p></section>
  <button class="status" id="h-status" type="button" aria-label="${esc(rankName(r)+" · "+fmt(pts)+" "+L("ptsU"))}"><span class="rk"><span class="rb">${r+1}</span><span class="rt"><b>${esc(rankName(r))}</b><small>${nextAt?esc(L("toNext",fmt(nextAt-pts))):esc(L("rankMax"))}</small><span class="rbar" aria-hidden="true"><i style="width:${rp}%"></i></span></span></span>
    <span class="sts"><span><b>${fmt(pts)}</b><small>${esc(L("ptsU"))}</small></span><span><b>🔥 ${stk}</b><small>${esc(L("dayStreak"))}</small></span><span><b>🍇 ${dn}/${NF}</b><small>${esc(L("dexShort"))}</small></span></span></button>
  <section class="card rec" aria-labelledby="h-rh"><small class="eyebrow">${esc(L("recEy"))}</small><div class="between"><div><h3 id="h-rh">${esc(rec.t)}</h3><p class="muted small">${esc(rec.s)}</p></div><button class="btn sm" id="h-rec" type="button">${esc(L("goPlay"))}</button></div></section></div><div class="hcol hb">
  <section class="card daily" aria-labelledby="h-dh"><div class="dh"><div><small class="eyebrow">${esc(L("dailyEy"))} · ${esc(new Date(day+"T12:00:00Z").toLocaleDateString(L("locale"),{day:"numeric",month:"short"}))}</small><h2 id="h-dh">${esc(L("dailyH"))}</h2>
      <p class="muted small">${esc(L("dailyS",CFG.DAILY_N))}</p></div><div class="dfr" aria-hidden="true">${[3,41,77].map((f,i)=>fruitSVG((f+G.dayIndex(day)*7)%NF,{k:"d"+i})).join("")}</div></div>
    <div class="chips"><span class="chip">🧪 ${esc(L("dailyChip1",CFG.DAILY_N))}</span><span class="chip">🎯 ${esc(L("dailyChip2"))}</span><span class="chip">🔥 ${esc(L("dailyChip3",played?stk:stk+1))}</span><span class="chip" id="d-live" hidden></span></div>
    ${played?`<div class="done"><b>${esc(L("dailyDone",fmt(played.s)))}</b><span class="small muted">${esc(L("dailyNext",untilMidnightTH()))}</span></div><div class="cta2"><button class="btn" id="h-board" type="button">🏆 ${esc(L("seeBoard"))}</button><button class="btn ghost" id="h-dprac" type="button">${esc(L("dailyPractice"))}</button></div>`
      :`<div class="cta2"><button class="btn xl" id="h-daily" type="button">${esc(L("playDaily"))}</button><button class="btn ghost" id="h-board" type="button">🏆 ${esc(L("seeBoard"))}</button></div>`}</section>
  <button class="card row-card cont" id="h-journey" type="button"><span class="ic">${fruitSVG(FR.findIndex(f=>f.cat===cc),{k:"j"})}</span><span class="tt"><small class="eyebrow">${esc(L("contEy"))}</small><b>${esc(catName(cc))}</b><small>${esc(L("stageOf",cs,S))} · ${esc(L("mastery",mastery(cc)))}</small><span class="bar" aria-hidden="true"><i style="width:${Math.round(100*journeyDone(cc)/S)}%"></i></span></span><span class="go" aria-hidden="true">›</span></button>
  <div class="modes hmodes">
    <button class="card mode" id="h-prac" type="button"><span class="mi" aria-hidden="true">🎯</span><b>${esc(L("modePractice"))}</b><small>${esc(L("homePracS"))}</small></button>
    <button class="card mode" id="h-rush" type="button"><span class="mi" aria-hidden="true">⚡</span><b>${esc(L("mRush"))}</b><small>${esc(L("mRushS",CFG.LIVES,P.best.rush))}</small></button>
    <button class="card mode" id="h-room" type="button"><span class="mi" aria-hidden="true">⚔️</span><b>${esc(L("friendsH"))}</b><small>${esc(L("friendsS"))}</small></button>
    <button class="card mode" id="h-dex" type="button"><span class="mi" aria-hidden="true">🍇</span><b>${esc(L("collH"))}</b><small>${esc(L("collS",dn,NF))}</small></button></div>
  <section class="card topc" aria-labelledby="h-th"><div class="between"><h3 id="h-th">🏆 ${esc(L("topH"))}</h3><button class="link" id="h-board2" type="button">${esc(L("seeAll"))}</button></div><ol class="lb mini" id="h-top"><li class="bstate">${esc(REMOTE?L("loading"):L("boardOff"))}</li></ol></section></div>
  <p class="disc">${esc(L("disclaimer"))}</p>`;
  const D=$("h-daily");if(D)D.onclick=()=>startGame({mode:"daily"});const DP=$("h-dprac");if(DP)DP.onclick=()=>startGame({mode:"daily"});
  $("h-rush").onclick=()=>startGame({mode:"rush"});$("h-prac").onclick=()=>go("practice");$("h-journey").onclick=()=>go("cat",cc);$("h-dex").onclick=()=>go("dex");$("h-status").onclick=()=>go("dex");
  $("h-rec").onclick=()=>startGame(rec.mode==="practice"?{mode:"practice",cat:rec.cat}:{mode:rec.mode});$("h-room").onclick=()=>go("room");$("h-board").onclick=()=>go("board");$("h-board2").onclick=()=>go("board");
  if(REMOTE){apiGet("/api/df/daily").then(j=>{DAILYINFO=j;const el=$("d-live");if(el&&j.players>0){el.hidden=false;el.textContent=L("dailyLive",j.players)}}).catch(()=>{});
    const box=$("h-top");apiGet(`/api/df/board?type=today&limit=3&pid=${pid()}`).then(j=>{if(!box)return;BOARDTOP=j;if(!j.list.length){box.innerHTML=`<li class="bstate">${esc(L("boardEmpty"))}</li>`;return}
      box.innerHTML=j.list.slice(0,3).map((p,k)=>`<li class="${p.me?"me":""}"><span class="rk">${["🥇","🥈","🥉"][k]}</span><span class="nm">${esc(p.name)}<small>${p.ok}/${p.n||CFG.DAILY_N}</small></span><span class="sc">${fmt(p.score)}</span></li>`).join("")}).catch(e=>{if(box)box.innerHTML=`<li class="bstate">${esc(errMsg(e))}</li>`})}
  track("game_open")}
// ---------- Fruit Journey ----------
function renderJourney(){show("journey");
  $("v-journey").innerHTML=`<div class="ph"><h2>${esc(L("jH"))}</h2><p class="muted small">${esc(L("jS"))}</p></div><div class="cats">
  ${[...Array(NC).keys()].map(c=>{const open=catOpen(c),S=G.stagesOf(c),done=journeyDone(c),m=mastery(c),fi=FR.findIndex(f=>f.cat===c);let p=c-1;if(p===FILMC)p--;
    const why=c===FILMC&&!filmOn()?L("lockFilm"):p>=0?L("lockPrev",catName(p),needStage(p)):"";
    return `<button type="button" class="card catc c${c} ${open?"":"locked"}" data-c="${c}" ${open?"":'aria-disabled="true"'} aria-label="${esc(catName(c)+" — "+(open?L("stageOf",done,S):why))}"><span class="ic">${fruitSVG(fi,{k:"cat",lock:!open})}</span>
      <span class="tt"><b>${esc(catName(c))}</b><small>${esc(catSub(c))}</small>${open?`<span class="meta"><span>${esc(L("stagesDone",done,S))}</span><span>${esc(L("mastery",m))}</span><span>${dexCat(c)}/${catTotal(c)} 🍇</span></span><span class="bar" aria-hidden="true"><i style="width:${m}%"></i></span>`:`<small class="why">🔒 ${esc(why)}</small>`}</span></button>`}).join("")}
    <div class="card catc soon" aria-disabled="true"><span class="ic soonic" aria-hidden="true">🧬</span><span class="tt"><b>${esc(L("artH"))}</b><small>${esc(L("artS"))}</small><small class="why">⏳ ${esc(L("soon"))}</small></span></div></div>`;
  $("v-journey").querySelectorAll(".catc[data-c]").forEach(b=>b.onclick=()=>{const c=+b.dataset.c;if(!catOpen(c)){toast(b.getAttribute("aria-label"));return}go("cat",c)})}
function renderCat(c){if(!catOpen(c)){go("journey");return}show("cat");const S=G.stagesOf(c),nx=nextStage(c),m=mastery(c);
  $("v-cat").innerHTML=`<button class="btn ghost sm back" type="button" id="c-back">← ${esc(L("back"))}</button>
  <div class="card chead c${c}"><span class="ic">${fruitSVG(FR.findIndex(f=>f.cat===c),{k:"ch"})}</span><div class="tt"><h2>${esc(catName(c))}</h2><p class="muted small">${esc(catSub(c))}</p>
    <div class="small">${esc(L("mastery",m))} · ${dexCat(c)}/${catTotal(c)} ${esc(L("fruitsU"))}</div><span class="bar" aria-hidden="true"><i style="width:${m}%"></i></span></div></div>
  <ol class="stages">${[...Array(S).keys()].map(k=>{k++;const open=stageOpen(c,k),s=stars(c,k),boss=k===S,d=G.stageDiffs(c,k);
    return `<li><button type="button" class="stg ${boss?"boss":""} ${open?"":"locked"} ${s?"done":""} ${k===nx&&open?"next":""}" data-k="${k}" ${open?"":'aria-disabled="true"'} aria-label="${esc(L("stageOf",k,S)+" · "+d.map(x=>DIFFN()[x]).join("/")+(s?" · "+s+"★":""))}">
      <span class="n">${boss?"👑":open?k:"🔒"}</span><span class="tt"><b>${esc(boss?L("bossStage"):L("stageN",k))}</b><small>${esc(d.map(x=>DIFFN()[x]).join(" · "))}</small></span><span class="st" aria-hidden="true">${"★".repeat(s)}${"☆".repeat(3-s)}</span></button></li>`}).join("")}</ol>
  <div class="actdock"><button class="btn xl block" type="button" id="c-go">${esc(L("goCont"))} · ${esc(L("stageOf",nx,S))}</button></div>`;
  $("c-back").onclick=()=>go("journey");$("c-go").onclick=()=>startGame({mode:"journey",cat:c,stage:nx});
  $("v-cat").querySelectorAll(".stg").forEach(b=>b.onclick=()=>{const k=+b.dataset.k;if(!stageOpen(c,k)){toast(L("stageLock"));return}startGame({mode:"journey",cat:c,stage:k})})}
// ---------- ฝึกเล่น / ตัวกรอง ----------
function filterChips(){const F=P.filt;return `<div class="fchips" role="radiogroup" aria-label="${esc(L("filterCat"))}">
  ${[-1,...[...Array(NC).keys()]].map(c=>{const dis=c===FILMC&&!filmOn();return `<button type="button" class="fchip ${c>=0?"c"+c:""}" role="radio" data-c="${c}" aria-checked="${F.cat===c}" ${dis?'aria-disabled="true"':""}>${esc(c<0?L("allCats"):catName(c))}</button>`}).join("")}
  <button type="button" class="fchip" aria-disabled="true" title="${esc(L("soon"))}">🧬 ${esc(L("artShort"))}</button><span class="fsep" aria-hidden="true"></span>
  <button type="button" class="fchip hc" id="f-hc" aria-pressed="${!!F.typed}">⌨️ Hardcore</button></div>`}
function renderPractice(){show("practice");const F=P.filt,adv=(F.diffs.length?1:0)+(F.types.length?1:0);
  $("v-practice").innerHTML=`<div class="ph"><h2>${esc(L("pH"))}</h2><p class="muted small">${esc(L("pS"))}</p></div>
  <div class="modes">
    <button class="card mode m-who" id="p-who" type="button"><span class="mi" aria-hidden="true">🕵️</span><b>${esc(L("mWho"))}</b><small>${esc(L("mWhoS"))}</small></button>
    <button class="card mode m-pow" id="p-pow" type="button"><span class="mi" aria-hidden="true">💥</span><b>${esc(L("mPow"))}</b><small>${esc(L("mPowS"))}</small></button>
    <button class="card mode m-rush" id="p-rush" type="button"><span class="mi" aria-hidden="true">⚡</span><b>${esc(L("mRush"))}</b><small>${esc(L("mRushS",CFG.LIVES,P.best.rush))}</small></button>
    <button class="card mode m-hard" id="p-hard" type="button"><span class="mi" aria-hidden="true">⌨️</span><b>Hardcore</b><small>${esc(L("mHardS"))}</small></button></div>
  <section class="card" aria-labelledby="p-fh"><div class="between"><h3 id="p-fh">${esc(L("customH"))}</h3><button class="btn ghost sm" id="p-adv" type="button">⚙️ ${esc(L("advF"))}${adv?` <span class="badge">${adv}</span>`:""}</button></div>
    <p class="muted small">${esc(L("customS"))}</p>${filterChips()}<p class="small muted" id="p-sum">${esc(filterSummary())}</p></section>
  <div class="actdock"><button class="btn xl block" id="p-go" type="button">${esc(L("startPractice"))}</button></div>`;
  const v=$("v-practice");
  v.querySelectorAll(".fchip[data-c]").forEach(b=>b.onclick=()=>{if(b.getAttribute("aria-disabled")==="true"){toast(L("lockFilm"));return}P.filt.cat=+b.dataset.c;saveP();renderPractice()});
  v.querySelector('.fchip[aria-disabled="true"]:not([data-c])').onclick=()=>toast(L("artSoon"));
  $("f-hc").onclick=()=>{P.filt.typed=!P.filt.typed;saveP();renderPractice()};
  $("p-adv").onclick=advSheet;$("p-go").onclick=()=>startGame({mode:"practice",cat:P.filt.cat,diffs:P.filt.diffs,types:P.filt.types,typed:P.filt.typed});
  $("p-who").onclick=()=>startGame({mode:"whoate",cat:P.filt.cat});$("p-pow").onclick=()=>startGame({mode:"power",cat:P.filt.cat});$("p-rush").onclick=()=>startGame({mode:"rush",cat:P.filt.cat});$("p-hard").onclick=()=>startGame({mode:"hardcore",cat:P.filt.cat})}
function filterSummary(){const F=P.filt,n=G.pool({cat:F.cat,sp:spMax(),film:filmOn(),diffs:F.diffs.length?F.diffs:null,types:F.types.length?F.types:null,typed:F.typed}).length;return L("poolN",n)+(F.typed?" · "+L("typedOn"):"")}
function advSheet(){const F=P.filt;const D=new Set(F.diffs),T=new Set(F.types);
  const ov=overlay(`<h2>${esc(L("advF"))}</h2>
   <fieldset><legend>${esc(L("fDiff"))}</legend><div class="tgl">${DIFFN().map((d,i)=>`<label class="tg"><input type="checkbox" data-d="${i}" ${D.has(i)?"checked":""}><span>${esc(d)}</span></label>`).join("")}</div></fieldset>
   <fieldset><legend>${esc(L("fType"))}</legend><div class="tgl">${G.QT.map((k,i)=>`<label class="tg"><input type="checkbox" data-t="${i}" ${T.has(i)?"checked":""}><span>${esc(qtName(k))}</span></label>`).join("")}</div></fieldset>
   <label class="switch"><span><b>${esc(L("filmH"))}</b><small class="muted">${esc(L("filmS"))}</small></span><input type="checkbox" id="a-film" ${filmOn()?"checked":""}></label>
   <label class="switch"><span><b>Hardcore</b><small class="muted">${esc(L("hardS"))}</small></span><input type="checkbox" id="a-typed" ${F.typed?"checked":""}></label>
   <p class="small muted" id="a-n" aria-live="polite"></p>
   <div class="sheetbar"><button class="btn ghost" id="a-reset" type="button">${esc(L("fReset"))}</button><button class="btn" id="a-ok" type="button">${esc(L("fApply"))}</button></div>`,()=>{if(VIEW==="practice")renderPractice()},{cls:"tall",label:L("advF")});
  const el=ov.el,read=()=>{F.diffs=[...el.querySelectorAll("[data-d]")].filter(x=>x.checked).map(x=>+x.dataset.d);F.types=[...el.querySelectorAll("[data-t]")].filter(x=>x.checked).map(x=>+x.dataset.t);F.typed=$("a-typed").checked;P.set.film=$("a-film").checked;if(!P.set.film&&F.cat===FILMC)F.cat=-1;saveP();$("a-n").textContent=filterSummary()};
  el.querySelectorAll("input").forEach(i=>i.onchange=read);read();
  $("a-reset").onclick=()=>{el.querySelectorAll("[data-d],[data-t]").forEach(x=>x.checked=false);$("a-typed").checked=false;read()};$("a-ok").onclick=()=>ov.close()}
// ---------- เล่นเกม ----------
let GAME=null;
const MODEK={daily:"modeDaily",rush:"modeRush",room:"modeRoom",whoate:"mWho",power:"mPow",hardcore:"modeHard",practice:"modePractice"};
const modeLabel=g=>g.mode==="journey"?L("modeJourney",catName(g.cat),g.stage):L(MODEK[g.mode]||"modePractice")+(g.cat>=0&&g.mode!=="journey"&&g.mode!=="daily"?" · "+catName(g.cat):"");
async function startGame(o){Sound.unlock();let name=null;
  if(o.mode==="daily"||o.mode==="room"){name=await askName();if(!name)return}
  if(!REMOTE&&o.mode==="room"){toast(L("roomOff"));return}
  const eng=REMOTE?API:LocalEngine();
  GAME={...o,eng,active:true,busy:false,q:null,res:[],score:0,streak:0,label:"",tq:0,timer:0,newF:[],cat:o.cat??-1};
  show("play");$("v-play").innerHTML=`<div class="empty"><span class="spin" aria-hidden="true"></span><span>${esc(L("loading"))}</span></div>`;
  let st;try{st=await eng.start({...o,name})}catch(e){GAME.active=false;const c=e&&e.code;showError(e,["played","not_found","few","full","finished"].includes(c)?null:()=>{if(c==="name_taken")store.del("esqName");startGame(o)},c==="played"&&o.code?o.code:null);return}
  Object.assign(GAME,{n:st.n,cat:st.cat??o.cat??-1,stage:st.stage||o.stage,official:st.official,day:st.day,sid:st.sid,score:st.score||0});GAME.label=modeLabel(GAME);
  window.BBMusic&&BBMusic.play("df",{fast:o.mode==="rush"});
  track(o.mode+"_start",{cat:GAME.cat,stage:GAME.stage});nextQ()}
function showError(e,retry,room){window.BBMusic&&BBMusic.stop();show("play");$("v-play").innerHTML=`<div class="card empty"><img src="${MASCOT}" alt=""><b>${esc(errMsg(e))}</b><div class="row">${retry?`<button class="btn" id="er-retry" type="button">${esc(L("retry"))}</button>`:""}${room?`<button class="btn" id="er-room" type="button">${esc(L("roomBoard"))}</button>`:""}<button class="btn ghost" id="er-home" type="button">${esc(L("home"))}</button></div></div>`;
  if(retry)$("er-retry").onclick=retry;if(room)$("er-room").onclick=()=>{GAME=null;openRoom(room)};$("er-home").onclick=()=>{GAME=null;go("home")}}
const NETERR=e=>!e||["net","no_api","busy","server"].includes(e.code);
async function call(fn,...a){if(GAME.busy)return null;GAME.busy=true;try{return await GAME.eng[fn](...a)}catch(e){
    if(fn==="answer"&&NETERR(e)){GAME.pendingAns={a:a[0]};return null}toast(errMsg(e),3000);if(e&&(e.code==="no_session"||e.code==="finished")){GAME.active=false;setTimeout(()=>go("home"),900)}return null}finally{if(GAME)GAME.busy=false}}
async function nextQ(){const r=await call("next");if(!r)return;if(r.final){finish(r.final);return}GAME.q=r.q;GAME.fb=null;GAME.typedOpen=!!r.q.typed;GAME.tq=performance.now();GAME.limit=r.q.limit;GAME.left0=r.q.left;
  track("question_seen",{k:r.q.k});renderQ(true)}
const livesIn=n=>`${"❤️".repeat(n)}${'<span class="off">❤️</span>'.repeat(Math.max(0,CFG.LIVES-n))}`;
function renderQ(fresh){const q=GAME.q,shown=q.hints.length,canHint=q.tier<4&&!q.choices,cost=CFG.REWARD[Math.min(3,q.tier-1)]-CFG.REWARD[Math.min(3,q.tier)];
  $("v-play").innerHTML=`<div class="hud"><button class="iconbtn" id="p-exit" type="button" aria-label="${esc(L("exit"))}">✕</button><div class="lab"><b>${esc(GAME.label)}</b><small>${esc(q.n?L("qOf",q.k+1,q.n):L("qRush",q.k+1))}</small></div>
    <span class="score" aria-label="${esc(L("scoreU"))}"><span id="p-s">${fmt(GAME.score)}</span></span></div>
  <div class="tbar" id="p-tbar"><span class="trk"><i id="p-t"></i></span><span class="ts" id="p-tl" aria-hidden="true"></span></div>
  <div class="subhud">${q.lives!=null?`<span class="lives" aria-label="${esc(L("livesU",q.lives))}">${livesIn(q.lives)}</span>`:"<span></span>"}<span class="combo" id="p-combo">${q.streak>=2?"🔥 "+q.streak:""}</span></div>
  <article class="qcard" aria-labelledby="p-qt"><div class="qtop"><span class="chip qt">${esc(qtName(q.t))}</span><span class="chip d${q.d}">${esc(DIFFN()[q.d])}</span>${q.revenge?`<span class="chip rev">${esc(L("revenge"))}</span>`:""}<span class="pot" title="${esc(L("potential"))}">+${fmt(q.potential)}</span></div>
    <h2 id="p-qt" class="prompt">${esc(tx(q.prompt))}</h2>
    <ol class="ladder" aria-label="${esc(L("hintsL"))}" aria-live="polite">${[0,1,2].map(i=>i<shown?`<li class="hint on"><span class="k">${i+1}</span><span>${esc(tx(q.hints[i]))}</span></li>`:`<li class="hint off" aria-hidden="true"><span class="k">${i+1}</span><span>${esc(L("hintLocked",[75,50,25][i-1]??25))}</span></li>`).join("")}</ol>
    <div class="rw" aria-hidden="true">${[100,75,50,25].map((p,i)=>`<span class="${i===Math.min(3,q.tier-1)?"on":i<q.tier-1?"used":""}">${p}%</span>`).join("")}</div></article>
  <div id="p-act"></div><div id="p-fb"></div><div id="p-nx" class="actdock sticky"></div>`;
  const act=$("p-act");
  if(q.choices){act.innerHTML=`<div class="choices" role="group" aria-label="${esc(L("choicesL"))}">${q.choices.map((c,i)=>`<button type="button" class="ch" data-i="${i}"><span class="L" aria-hidden="true">${"ABCD"[i]}</span><span class="nm">${esc(tx(c))}</span></button>`).join("")}</div>`;
    act.querySelectorAll(".ch").forEach(b=>b.onclick=()=>choose(+b.dataset.i));if(fresh!==false)setTimeout(()=>{const f=act.querySelector(".ch");f&&f.focus({preventScroll:true});act.scrollIntoView({block:"nearest",behavior:reduced()?"auto":"smooth"})},60)}
  else if(GAME.typedOpen){act.className="typedock";act.innerHTML=`<div class="typebox"><label class="small" for="p-type">${esc(q.ans==="u"?L("typeUser"):L("typeFruit"))}</label><div class="typed"><input id="p-type" autocomplete="off" autocapitalize="words" autocorrect="off" spellcheck="false" enterkeyhint="send" list="df-names" placeholder="${esc(q.ans==="u"?"Monkey D. Luffy":"Gomu Gomu no Mi")}"><button class="btn" id="p-tgo" type="button">${esc(L("typeGo"))}</button></div>
      <div class="row"><button class="btn ghost sm" id="p-hint" type="button" ${canHint&&q.tier<3?"":"disabled"}>💡 ${esc(L("nextHint"))} <small>−${fmt(cost)}</small></button><button class="btn ghost sm" id="p-tch" type="button">${esc(L("showChoices"))}</button></div></div>`;
    const inp=$("p-type");const goT=()=>{const v=inp.value.trim();if(v.length<2){toast(L("typeShort"));return}if(!knownName(v)){toast(L("typeUnknown"));return}answer({text:v})};
    $("p-tgo").onclick=goT;inp.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();goT()}});$("p-tch").onclick=know;$("p-hint").onclick=hint;
    keepVisible(inp);if(fresh!==false&&matchMedia("(pointer:fine)").matches)inp.focus({preventScroll:true})}
  else{act.className="actdock sticky";act.innerHTML=`<div class="actbar"><button class="btn xl know" id="p-know" type="button">${esc(L("iknow"))}</button><button class="btn xl ghost" id="p-hint" type="button" ${canHint?"":"disabled"}><span class="bx">${esc(q.tier>=3?L("showChoices"):L("nextHint"))}<small>−${fmt(cost)}</small></span></button></div>`;
    $("p-know").onclick=know;$("p-hint").onclick=hint;if(fresh)setTimeout(()=>{const f=$("p-know");f&&f.focus({preventScroll:true})},60)}
  $("p-exit").onclick=exitGame;startTimer()}
// ช่องพิมพ์ไม่ให้คีย์บอร์ดบัง: เลื่อนช่องขึ้นมากลางจอเมื่อโฟกัส/คีย์บอร์ดเปลี่ยนขนาด
function keepVisible(inp){const fix=()=>{if(document.activeElement===inp)setTimeout(()=>inp.scrollIntoView({block:"center",behavior:reduced()?"auto":"smooth"}),120)};inp.addEventListener("focus",fix);if(window.visualViewport){const vv=window.visualViewport,h=()=>fix();vv.addEventListener("resize",h);const mo=new MutationObserver(()=>{if(!document.body.contains(inp)){vv.removeEventListener("resize",h);mo.disconnect()}});mo.observe($("v-play"),{childList:true,subtree:true})}}
const NAMESET=new Set((DFMETA.names||[]).map(G.norm));
const knownName=v=>{const k=G.norm(v);if(NAMESET.has(k))return true;for(const n of NAMESET)if(n.includes(k)&&k.length>=4)return true;return !DFMETA.names};
function startTimer(){cancelAnimationFrame(GAME.timer);const bar=$("p-t"),tb=$("p-tbar"),tl=$("p-tl");const lim=GAME.limit,left0=GAME.left0,t0=GAME.tq;let lastS=-1;
  const step=()=>{if(!GAME||!GAME.q||GAME.fb)return;const left=Math.max(0,left0-(performance.now()-t0)/1000);
    if(bar)bar.style.transform=`scaleX(${left/lim})`;if(tb)tb.classList.toggle("low",left<=10);window.BBMusic&&BBMusic.urgent(left<=10);const sec=Math.ceil(left);if(tl&&sec!==lastS){tl.textContent=sec+"s";lastS=sec}
    if(left<=0){answer({why:"timeout"});return}GAME.timer=requestAnimationFrame(step)};GAME.timer=requestAnimationFrame(step)}
async function hint(){Sound.play("hint");const r=await call("hint");if(!r)return;GAME.q=r.q;track("hint_used",{tier:r.q.tier});if(r.q.choices)GAME.typedOpen=false;renderQ(false);const l=document.querySelector(".hint.on:last-of-type");l&&l.scrollIntoView({block:"nearest",behavior:reduced()?"auto":"smooth"})}
async function know(){Sound.play("click");const r=await call("know");if(!r)return;GAME.q=r.q;GAME.typedOpen=false;renderQ(true)}
function choose(i){if(GAME.fb)return;answer({choice:i},i)}
async function answer(a,picked){cancelAnimationFrame(GAME.timer);if(GAME.fb||GAME.pendingAns)return;const r=await call("answer",a);
  if(!r){if(GAME&&GAME.pendingAns){GAME.pendingAns.picked=picked;showNetRetry();return}startTimer();return}applyAnswer(r,a,picked)}
function showNetRetry(){document.querySelectorAll(".ch,#p-know,#p-hint,#p-tgo,#p-tch").forEach(b=>b.disabled=true);
  $("p-fb").innerHTML=`<section class="fbk no" role="alert"><div class="fbh"><b>📡 ${esc(L("rsNetH"))}</b></div><p class="small muted">${esc(L("rsNetS"))}</p><button class="btn block" id="p-retry" type="button">↻ ${esc(L("retry"))}</button></section>`;
  $("p-retry").onclick=retryAnswer;setTimeout(()=>$("p-retry")&&$("p-retry").focus({preventScroll:true}),50)}
async function retryAnswer(){const pa=GAME&&GAME.pendingAns;if(!pa||GAME.busy)return;const btn=$("p-retry");if(btn){btn.disabled=true;btn.textContent="…"}GAME.busy=true;let r=null,err=null;
  try{r=await GAME.eng.answer(pa.a)}catch(e){err=e}finally{GAME.busy=false}
  if(r){GAME.pendingAns=null;$("p-fb").innerHTML="";applyAnswer(r,pa.a,pa.picked);return}
  if(err&&/^(no_question|finished|stale)$/.test(err.code)){GAME.pendingAns=null;try{const j=GAME.eng.result?await GAME.eng.result():null;if(j&&j.final){finish(j.final);return}}catch(e){}toast(L("rsNetDone"),2600);nextQ();return}
  if(btn){btn.disabled=false;btn.textContent="↻ "+L("retry")}toast(errMsg(err),2600)}
function applyAnswer(r,a,picked){GAME.fb=r;const q0=GAME.q;(GAME.ans||(GAME.ans=[]))[q0.k]={q:q0.prompt,yours:picked!=null&&q0.choices?q0.choices[picked]:a.text!=null?a.text:null,answer:r.answer};
  GAME.res.push({ok:r.ok});const prev=GAME.score;GAME.score=r.score;GAME.streak=r.streak;
  document.querySelectorAll(".ch").forEach((b,k)=>{b.disabled=true;if(k===r.correct)b.classList.add("right");else if(k===picked&&!r.ok)b.classList.add("wrong");else b.classList.add("fade")});
  countUp($("p-s"),prev,GAME.score,600);
  const fi=r.fruit.i;let isNew=false;
  if(r.ok&&!P.dex[fi]){P.dex[fi]=[Date.now(),r.fruit.u,r.fruit.ab[0],r.fruit.ab[1]];isNew=true;GAME.newF.push(fi);saveP();track("collection_unlock",{f:fi})}
  else if(P.dex[fi]&&!P.dex[fi][1]){P.dex[fi]=[P.dex[fi][0],r.fruit.u,r.fruit.ab[0],r.fruit.ab[1]];saveP()}
  if(r.ok){Sound.play(r.streak>0&&r.streak%CFG.STREAK_EVERY===0?"combo":"correct");popText("+"+fmt(r.breakdown.total))}else Sound.play("wrong");
  if(isNew)setTimeout(()=>Sound.play("discover"),450);
  track(r.ok?"answer_correct":"answer_wrong",{tier:GAME.q.tier});
  const z=r.breakdown,parts=["base","hintPenalty","speedBonus","noHintBonus","difficultyBonus","hardcoreBonus","streakBonus"].filter(k=>z[k]).map(k=>`<span>${esc(L("bk")[k])} <b>${k==="hintPenalty"?"−":"+"}${fmt(z[k])}</b></span>`).join("");
  const f=r.fruit;
  $("p-fb").innerHTML=`<section class="fbk ${r.ok?"ok":"no"}" role="status" aria-live="polite"><div class="fbh"><b>${r.ok?"✓ "+esc(L("ok")):r.why==="timeout"?"⏳ "+esc(L("timeout")):"✗ "+esc(L("no"))}</b><span class="reward ${r.ok?"":"zero"}">+${r.ok?fmt(z.total):"0"}</span></div>
    ${isNew?`<div class="disc-b" role="note"><span>✨</span><b>${esc(L("discovered"))}</b><small>${esc(L("dexCount",dexN(),NF))}</small></div>`:""}
    ${r.ok?"":`<div class="ans">${esc(L("ansIs"))} <b>${esc(tx(r.answer))}</b></div>`}
    <div class="fruitcard c${f.cat}${isNew?" new":""}">${fruitSVG(fi,{k:"fb"})}<div><b>${esc(f.n)}</b><small>${esc(L("subT")[f.st]||f.st)} · ${esc(f.c?L("canon"):L("nonCanon"))}</small><span>👤 ${esc(f.u)}</span><span>✦ ${esc(tx(f.ab))}</span></div></div>
    ${r.ok&&parts?`<div class="bk">${parts}</div>`:""}</section>`;
  const cb=$("p-combo");if(cb)cb.textContent=r.streak>=2?"🔥 "+r.streak:"";
  const lv=document.querySelector(".lives");if(lv&&r.lives!=null)lv.innerHTML=livesIn(r.lives);
  const act=$("p-act");act.className="";if(!act.querySelector(".choices"))act.innerHTML="";
  $("p-nx").innerHTML=`<button class="btn xl block" id="p-next" type="button">${esc(r.last?L("seeResult"):L("next"))}</button>`;
  const nb=$("p-next");nb.onclick=()=>{if(r.last)finish(r.final);else nextQ()};setTimeout(()=>{nb.focus({preventScroll:true});$("p-fb").scrollIntoView({block:"nearest",behavior:reduced()?"auto":"smooth"})},60)}
async function exitGame(){if(GAME&&!(window.BBResult&&BBResult.confirm?await BBResult.confirm({text:L("exitAsk")}):confirm(L("exitAsk"))))return;if(VIEW!=="play")return;cancelAnimationFrame(GAME&&GAME.timer);GAME=null;go("home")}
// ---------- จบรอบ ----------
const ACH=[["first","🍇",()=>dexN()>=1],["d10","🧪",()=>dexN()>=10],["d50","🔬",()=>dexN()>=50],["d100","🏆",()=>dexN()>=100],["dall","👑",()=>dexN()>=NF],
  ["nohint10","🎯",()=>P.cnt.nohint>=10],["fast5","⚡",()=>P.cnt.fast>=5],["perfectDaily","☀️",s=>s.mode==="daily"&&s.perfect],["streak5","🔥",s=>s.best>=5],["streak10","💥",s=>s.best>=10],
  ["rush10","❤️",()=>P.best.rush>=10],["rush25","💗",()=>P.best.rush>=25],["typed","⌨️",()=>P.cnt.typed>=1],["day7","📅",()=>P.streak.best>=7],["catDone","🗺️",()=>[...Array(NC).keys()].some(c=>journeyDone(c)===G.stagesOf(c))],["challenger","⚔️",()=>P.cnt.made>=1]];
function checkAch(s){const got=[];for(const [id,,f] of ACH){if(!P.ach[id]){let ok=false;try{ok=f(s||{})}catch(e){}if(ok){P.ach[id]=Date.now();got.push(id)}}}return got}
let RESULT=null;
function finish(fin){if(!GAME)return;window.BBMusic&&BBMusic.stop(.8);cancelAnimationFrame(GAME.timer);const g=GAME;g.active=false;GAME=null;
  P=loadP();MEM=store.get(MKEY,{});   // ค่าล่าสุด (อีกแท็บอาจเพิ่งบันทึก) แล้วบวกผลรอบนี้ครั้งเดียว
  const newF=[...new Set(g.newF)];const before={pts:P.pts,rank:rankOf(P.pts),mast:mastery(g.cat),dex:dexN()-newF.filter(fi=>P.dex[fi]).length,rush:P.best.rush};
  (fin.res||[]).forEach(r=>{memAdd(r);if(r.ok){if(r.tier===1)P.cnt.nohint++;if(r.t<3)P.cnt.fast++;if(r.typed)P.cnt.typed++;if(!P.dex[r.f]&&r.fruit)P.dex[r.f]=[Date.now(),r.fruit.u,r.fruit.ab[0],r.fruit.ab[1]]}});
  P.pts+=fin.score;P.runs++;if(fin.perfect)P.cnt.perfect++;
  let stageStars=0,cleared=false;
  if(g.mode==="journey"){const n=fin.n||1,ok=fin.ok;stageStars=ok>=Math.ceil(n*.9)?3:ok>=Math.ceil(n*.75)?2:ok>=Math.ceil(n*.6)?1:0;cleared=stageStars>0;const jr=P.jr[g.cat]||(P.jr[g.cat]={});jr[g.stage]=Math.max(jr[g.stage]||0,stageStars)}
  let streakUp=false;
  if(g.mode==="daily"&&fin.official!==false&&!P.daily[fin.day||dayKeyTH()]){const day=fin.day||dayKeyTH();P.daily[day]={s:fin.score,ok:fin.ok,n:fin.n};
    const s=P.streak,gap=s.last?G.dayIndex(day)-G.dayIndex(s.last):99;s.count=gap===1?s.count+1:gap===0?s.count:1;s.last=day;s.best=Math.max(s.best,s.count);streakUp=true;
    const ks=Object.keys(P.daily).sort();while(ks.length>60)delete P.daily[ks.shift()];track("daily_complete",{s:fin.score})}
  let record=false;if(g.mode==="rush"&&fin.ok>P.best.rush){record=P.best.rush>0;P.best.rush=fin.ok}
  const achs=checkAch({mode:g.mode,perfect:fin.perfect,best:fin.bestStreak});
  const pbKey=g.mode==="daily"?"daily":g.mode==="journey"?`j${g.cat}:${g.stage}`:g.mode==="room"?null:g.mode+(g.cat>=0?":"+g.cat:""),prevBest=pbKey?(+P.pb[pbKey]||0):0;let cmp=null;
  if(pbKey&&!(g.mode==="daily"&&fin.official===false)){if(fin.score>prevBest){cmp=prevBest>0?{kind:"pb",current:fin.score,previous:prevBest}:(fin.score>0?{kind:"first",current:fin.score}:null);P.pb[pbKey]=fin.score}
    else if(prevBest>0&&fin.score>0&&fin.score>=prevBest*.8)cmp={kind:"near",current:fin.score,best:prevBest};else if(prevBest>0)cmp={kind:"keep",best:prevBest}}
  saveP();saveM();track("run_complete",{mode:g.mode,s:fin.score});
  const after={pts:P.pts,rank:rankOf(P.pts),mast:mastery(g.cat),dex:dexN()};
  RESULT={g,fin,before,after,stageStars,cleared,record,streakUp,achs,cmp,newF};renderResult();history.replaceState(null,"","#/result");
  try{window.dispatchEvent(new CustomEvent("beepbloom:progress",{detail:{game:"df",finished:true,achievement:achs.length>0,daily:g.mode==="daily"&&fin.official!==false,delay:3200}}))}catch(e){}}
const nextMidnightTH=()=>{const d=new Date(Date.now()+7*36e5);return Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()+1)-7*36e5};
const MASC=__DFMASC__;
function resultCfg(R){const {g,fin,before,after}=R,n=fin.n||fin.ok,acc=n?fin.ok/n:0,isRush=g.mode==="rush",cmp=R.cmp;
  const pct=isRush?(fin.ok>=20?1:fin.ok>=12?.9:fin.ok>=7?.75:fin.ok>=4?.55:.2):acc;
  const tk=BBResult.tone(pct,{near:cmp&&cmp.kind==="near"&&pct<.9});let title=BBResult.titleOf(tk);
  if(g.mode==="room"&&fin.rank&&fin.total>=2)title=fin.rank===1?L("rsWin"):L("rsLose");
  const masc={perfect:"great",amazing:"cheer",great:"score",nice:"thumbs",again:"think",close:"oh"}[tk]||"great";
  const eyebrow=g.mode==="daily"?(fin.official===false?L("rsDailyPrac"):L("rsDailyDone")):g.mode==="journey"?(R.cleared?L("rsStageDone",g.stage):L("rsStageFail",Math.ceil((fin.n||10)*.6),fin.n||10))+" · "+catName(g.cat):g.label;
  const chips=[];if(g.mode==="journey")chips.push({t:"★".repeat(R.stageStars)+"☆".repeat(3-R.stageStars),cls:"gold"});if(fin.perfect)chips.push({t:"✨ "+L("perfect",fmt(fin.perfectBonus)),cls:"gold"});
  if(R.record)chips.push({t:L("newRecord"),cls:"gold"});if(g.mode==="daily"&&fin.official===false)chips.push({t:L("rsPracticeOnly"),cls:"cy"});if(after.rank>before.rank)chips.push({t:L("rankUp",rankName(after.rank)),cls:"gold"});
  const stats=[{v:isRush?String(fin.ok):Math.round(acc*100)+"%",l:isRush?L("kSurvived"):L("kAcc")},{v:fin.fastest!=null?L("sec",fin.fastest.toFixed(1)):"—",l:L("kFast")},{v:"×"+fin.bestStreak,l:L("kStreak")},{v:String(fin.hints),l:L("kHints")}];
  const cc=curCat();let prim;
  if(g.mode==="room")prim={label:L("rematch"),icon:"⚔️",onClick:()=>rematch(g)};
  else if(g.mode==="journey")prim=R.cleared?{label:g.stage<G.stagesOf(g.cat)?L("ctaNextStage"):L("ctaCollect"),icon:"🧭",onClick:()=>g.stage<G.stagesOf(g.cat)?startGame({mode:"journey",cat:g.cat,stage:g.stage+1}):go("journey")}:{label:L("ctaTry"),icon:"↻",onClick:()=>startGame({mode:"journey",cat:g.cat,stage:g.stage})};
  else if(g.mode==="daily")prim={label:L("ctaCollect"),icon:"🧭",onClick:()=>startGame({mode:"journey",cat:cc,stage:nextStage(cc)})};
  else prim={label:cmp&&cmp.kind==="near"||isRush?L("ctaTry"):L("ctaAgain"),icon:"↻",onClick:()=>startGame({mode:g.mode,cat:g.cat,diffs:g.diffs,types:g.types,typed:g.typed})};
  const prog=[];
  prog.push({label:L("rsDex"),from:before.dex,to:after.dex,max:NF,fmt:v=>String(Math.round(v)),delta:after.dex>before.dex?L("rsNewF",after.dex-before.dex):""});
  prog.push({label:g.cat>=0?L("progMastCat",catName(g.cat)):L("progMastAll"),from:before.mast,to:after.mast,max:100,fmt:v=>(Math.round(v*10)/10)+"%"});
  const nextAt=RANK_AT[after.rank+1],base=RANK_AT[after.rank];
  prog.push({label:L("progRank")+": "+rankName(after.rank),from:after.rank>before.rank?base:before.pts,to:after.pts,max:nextAt||after.pts,text:fmt(after.pts)+(nextAt?" / "+fmt(nextAt):""),fmt});
  let ranking=null;
  if(g.mode==="daily")ranking={title:L("rsToday"),main:fin.rank?"#"+fin.rank:"",sub:fin.better!=null?L("topPct",fin.better):fin.total?L("rsRankOf",fin.rank,fin.total):"",note:fin.official===false?L("practiceNote"):!REMOTE?L("boardOff"):"",
    daily:{streakLabel:L("dayStreak"),streak:"🔥 "+P.streak.count,tomorrow:L("rsTomorrowDF"),resetAt:nextMidnightTH()},link:REMOTE?{label:L("rsViewBoard"),onClick:()=>go("board")}:null};
  else if(g.mode==="room")ranking={title:L("roomBoard"),main:fin.rank?"#"+fin.rank:"",sub:fin.total?L("rsRankOf",fin.rank,fin.total):""};
  let goal=null;const catLeft=g.cat>=0?catTotal(g.cat)-dexCat(g.cat):0;
  if(cmp&&cmp.kind==="near")goal={icon:"🏆",title:L("rsGoalPB"),text:L("rsGoalPBT",fmt(cmp.best-cmp.current)),pct:100*cmp.current/cmp.best};
  else if(g.cat>=0&&catLeft>0&&catLeft<=Math.max(4,Math.round(catTotal(g.cat)*.25)))goal={icon:"🍇",title:L("rsGoalCat",catName(g.cat)),text:L("rsGoalCatT",catLeft),pct:100*dexCat(g.cat)/catTotal(g.cat)};
  else if(nextAt)goal={icon:"🎖️",title:L("rsGoalRank"),text:L("rankNext",fmt(nextAt-after.pts),rankName(after.rank+1)),pct:100*(after.pts-base)/(nextAt-base)};
  const rw=[];if(R.newF.length)rw.push(`<p style="margin:0;color:var(--bbr-mut);font-size:13.5px">✨ ${esc(L("newFruitsH",R.newF.length))} · ${esc(L("dexCount",after.dex,NF))}</p><div class="fgrid">${R.newF.map(fi=>fruitCard(fi,{isNew:true,k:"r"})).join("")}</div>`);
  if(R.achs.length)rw.push(`<div class="achs">${R.achs.map(id=>{const a=ACH.find(x=>x[0]===id);return `<div class="ach"><span class="e" aria-hidden="true">${a[1]}</span><b>${esc((L("achs")[id]||[id])[0])}</b><small>${esc((L("achs")[id]||["",""])[1])}</small></div>`}).join("")}</div>`);
  const more=[];if(REMOTE&&g.mode==="daily")more.push({label:L("rsViewBoard"),icon:"🏆",onClick:()=>go("board")});
  if(R.newF.length)more.push({label:L("rsOpenDex"),icon:"🍇",onClick:()=>go("dex")});
  if(g.mode==="daily")more.push({label:L("dailyPractice"),icon:"🔁",onClick:()=>startGame({mode:"daily"})});
  if(g.mode!=="rush")more.push({label:L("mRush"),icon:"⚡",onClick:()=>startGame({mode:"rush"})});
  more.push({label:L("rsHome"),icon:"🏠",onClick:()=>go("home")},{label:L("rsOther"),icon:"🎮",onClick:()=>{location.href=LINKS.home}});
  const celebrate=fin.perfect||(cmp&&cmp.kind==="pb")||after.rank>before.rank||(R.cleared&&g.stage===G.stagesOf(g.cat))||R.achs.length?(after.rank>before.rank||fin.perfect?"big":true):false;
  const sd=shareData();
  return {theme:"df",tone:tk,eyebrow,title,who:myName()||"",fmt,mascot:MASC[masc]||MASC.great,score:{value:fin.score,label:L("rsScore")},scoreSub:isRush?L("rsRushOk",fin.ok):L("rsOk",fin.ok,n),compare:cmp,chips,stats,
    primary:prim,secondary:[{label:L("ctaChallenge"),icon:"⚔️",onClick:()=>challengeFromRun()},{label:L("ctaShare"),icon:"📤",kind:"share"}],
    share:{getCard:story=>drawCard(story),fileName:story=>cardName(story),text:sd.text,short:sd.short,caption:sd.text+"\n\n"+L("tags"),url:sd.u,alt:L("cardAlt"),save:DL?(blob,name)=>DL.save({filename:name,data:blob}):null,onShared:t=>track("share_target",{t})},
    progress:prog,ranking,nextGoal:goal,rewards:rw.length?{title:L("rsRewards"),html:rw.join("")}:null,
    review:{ok:fin.ok,wrong:(fin.res||[]).length-fin.ok,items:()=>(fin.res||[]).map((r,k)=>{const a=(g.ans||[])[k]||{};return {ok:r.ok,q:`${k+1}. ${a.q?tx(a.q):(r.fruit?r.fruit.n:fruitName(r.f))}`,yours:a.yours!=null?(Array.isArray(a.yours)?tx(a.yours):a.yours):r.why==="timeout"?L("timeout"):"—",answer:a.answer?tx(a.answer):"",note:r.fruit?r.fruit.n+" · "+tx(r.fruit.ab):"",pts:r.pts?"+"+fmt(r.pts):""}})},
    more,celebrate,sound:()=>Sound.play(after.rank>before.rank?"rank":"win")}}
function cardName(story){const d=new Date(),p=k=>String(k).padStart(2,"0");return `beepbloom-devil-fruit-lab_${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${story?"_story":""}.png`}
function renderResult(){const R=RESULT;if(!R){go("home");return}show("result");
  $("v-result").innerHTML=`<div id="r-bbr"></div><p class="disc">${esc(L("disclaimer"))}</p>`;
  BBResult.render($("r-bbr"),resultCfg(R));
  $("v-result").querySelectorAll(".fcard[data-f]").forEach(b=>b.onclick=()=>fruitSheet(+b.dataset.f));
  if(R.g.mode==="room")showRoomBoard(R.g.code,true)}
// ---------- การ์ดแชร์ (สร้างในเครื่อง) ----------
const SITE="__SITE__",REALWEB=/^https?:$/.test(location.protocol)&&!/claude|anthropic|localhost|127\.0\.0\.1/.test(location.hostname);
const siteBase=()=>REALWEB?location.origin:SITE,GAMEURL=()=>siteBase()+"/games/devil-fruit"+(UI==="en"?"?lang=en":"");
const roomLink=code=>siteBase()+"/g/"+code+(UI==="en"?"?lang=en":"");
const shareUrl=()=>RESULT&&RESULT.g.mode==="room"&&RESULT.g.code?roomLink(RESULT.g.code):GAMEURL();
let CARDMODE="feed",CARDTOK=0,CAPTION="",CARD=null,DL=null;try{window.claude&&window.claude.use&&window.claude.use("downloads").then(d=>{DL=d}).catch(()=>{})}catch(e){}
const copyTxt=async(t,tip)=>{try{await navigator.clipboard.writeText(t);toast(tip||L("copied"),2600);return true}catch(e){toast(L("tipNoCopy"),2600);return false}};
function shareData(){const R=RESULT,{g,fin}=R,u=shareUrl();const grid=g.mode==="rush"?"🍇".repeat(Math.min(fin.ok,15)):(fin.res||[]).map(r=>r.ok?(r.tier===1?"🟪":"🟩"):"🟥").join("");
  const d={name:myName()||"",s:fmt(fin.score),m:g.label,grid,score:g.mode==="rush"?`${fin.ok} 🍇`:`${fin.ok}/${fin.n}`,rank:rankName(R.after.rank),dex:R.after.dex,nf:NF,u};return {u,text:L("shareText",d),short:L("shareX",d)}}
function cardFile(blob){const d=new Date(),p=k=>String(k).padStart(2,"0");return new File([blob],`beepbloom-devil-fruit-lab_${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${CARDMODE==="story"?"_story":""}.png`,{type:"image/png"})}
const loadImg=src=>new Promise(r=>{if(!src)return r(null);const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src});
const svgImg=html=>loadImg("data:image/svg+xml;charset=utf-8,"+encodeURIComponent(html.replace("<svg ",'<svg xmlns="http://www.w3.org/2000/svg" width="300" height="312" ')));
async function drawCard(story){const R=RESULT,{g,fin,after}=R;const W=1080,H=story?1920:1350,c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d");
  try{await Promise.all(['700 64px "Fredoka"','600 40px "Mitr"'].map(f=>document.fonts.load(f)))}catch(e){}
  const bg=x.createLinearGradient(0,0,W,H);bg.addColorStop(0,"#0b0e22");bg.addColorStop(.55,"#1d1046");bg.addColorStop(1,"#3a0d3a");x.fillStyle=bg;x.fillRect(0,0,W,H);
  const glow=(cx,cy,r,col)=>{const gg=x.createRadialGradient(cx,cy,0,cx,cy,r);gg.addColorStop(0,col);gg.addColorStop(1,"rgba(0,0,0,0)");x.fillStyle=gg;x.fillRect(0,0,W,H)};glow(W*.15,H*.1,520,"rgba(169,123,255,.35)");glow(W*.9,H*.3,480,"rgba(255,95,162,.25)");glow(W*.5,H,620,"rgba(134,227,255,.18)");
  const F=(w,sz,fam)=>`${w} ${sz}px ${fam||'"Fredoka", Mitr, sans-serif'}`;x.textAlign="center";const y0=story?260:110;
  const show=(R.newF.length?R.newF:(fin.res||[]).filter(r=>r.ok).map(r=>r.f)).slice(0,3);const fruits=await Promise.all((show.length?show:[0,5,9]).map((fi,i)=>svgImg(fruitSVG(fi,{k:"s"+i}))));
  fruits.forEach((im,i)=>{if(!im)return;const sz=i===1?230:180,cx=W/2+(i-1)*250,cy=y0+120+(i===1?-10:30);x.drawImage(im,cx-sz/2,cy-sz/2,sz,sz*1.04)});
  x.fillStyle="#fff";x.font=F("700",96);const ty=y0+370;const gr=x.createLinearGradient(W/2-360,0,W/2+360,0);gr.addColorStop(0,"#86e3ff");gr.addColorStop(.5,"#c9a2ff");gr.addColorStop(1,"#ff8cc6");x.fillStyle=gr;x.fillText("DEVIL FRUIT",W/2,ty);
  x.fillStyle="#ffd23f";x.font=F("700",54);x.fillText("— LAB —",W/2,ty+66);
  x.fillStyle="rgba(255,255,255,.08)";x.strokeStyle="rgba(201,162,255,.5)";x.lineWidth=3;const bx=110,by=ty+120,bw=W-220,bh=story?640:560;x.beginPath();x.roundRect(bx,by,bw,bh,44);x.fill();x.stroke();
  x.fillStyle="#b9b3d9";x.font=F("600",38,'Mitr, sans-serif');x.fillText(g.label,W/2,by+80);
  x.fillStyle="#fff";x.font=F("700",150);x.fillText(fmt(fin.score),W/2,by+250);x.fillStyle="#b9b3d9";x.font=F("600",34,'Mitr, sans-serif');x.fillText(L("ptsU").toUpperCase(),W/2,by+300);
  const k=[[g.mode==="rush"?fin.ok+"":fin.acc+"%",g.mode==="rush"?L("kSurvived"):L("kAcc")],["🔥 "+fin.bestStreak,L("kStreak")],[after.dex+"/"+NF,L("dexShort")]];
  k.forEach(([v,l],i)=>{const cx=bx+bw*(i+.5)/3;x.fillStyle="#ffd23f";x.font=F("700",60);x.fillText(v,cx,by+410);x.fillStyle="#b9b3d9";x.font=F("500",28,'Mitr, sans-serif');x.fillText(l,cx,by+455)});
  x.fillStyle="#fff";x.font=F("600",40,'Mitr, sans-serif');const nm=(myName()||"").slice(0,20);if(nm)x.fillText(nm+" · "+rankName(after.rank),W/2,by+bh-50);
  const dy=by+bh+(story?150:110);x.fillStyle="#ffd23f";x.font=F("700",58);x.fillText(L("cardDare"),W/2,dy);
  x.fillStyle="#86e3ff";x.font=F("600",34,'Mitr, sans-serif');x.fillText(shareUrl().replace(/^https?:\/\//,""),W/2,dy+58);
  x.fillStyle="rgba(255,255,255,.5)";x.font=F("500",20,'Anuphan, sans-serif');x.fillText("Unofficial fan-made quiz · not affiliated with or endorsed by the original rights holders",W/2,H-40);
  return await new Promise(r=>c.toBlob(r,"image/png"))}
// ---------- ท้าเพื่อน / ห้อง ----------
async function challengeFromRun(){const R=RESULT;if(!REMOTE){toast(L("roomOff"),3000);return}const host=await askName();if(!host)return;
  try{const room=await apiCall("/api/df/rooms",{pid:pid(),host,sid:R.g.sid,label:R.g.label});P.cnt.made++;checkAch({});saveP();track("challenge_created",{from:"result"});showRoomCreated(room)}catch(e){toast(errMsg(e),3000)}}
__QR__
function showRoomCreated(room){remRoom(room.code,room.host);const link=roomLink(room.code);let qr="";try{qr=qrSVG(link)}catch(e){}
  const ov=overlay(`<h2>⚔️ ${esc(L("roomMade"))}</h2><p class="small muted">${esc(room.label||catName(room.cat))} · ${room.n} ${esc(L("qU"))}</p><div class="code" aria-label="${esc(L("roomCode"))}">${room.code.slice(0,3)}-${room.code.slice(3)}</div>
    ${qr?`<div class="qr">${qr}</div>`:""}<div class="btnrow2"><button class="btn" id="rc-share" type="button">${esc(L("shareLink"))}</button><button class="btn ghost" id="rc-copy" type="button">${esc(L("copyLink"))}</button></div>
    ${room.top?"":`<button class="btn block" id="rc-play" type="button">${esc(L("playRoom"))}</button>`}<button class="btn ghost block" id="rc-close" type="button">${esc(L("close"))}</button>`,null,{label:L("roomMade")});
  const text=L("roomShare",room.top?fmt(room.top.score):"",room.label||catName(room.cat),link);
  $("rc-copy").onclick=()=>copyTxt(link);
  $("rc-share").onclick=async()=>{if(navigator.share){try{await navigator.share({text,url:link});return}catch(e){}}copyTxt(text)};
  const pl=$("rc-play");if(pl)pl.onclick=()=>{ov.close();startGame({mode:"room",code:room.code,cat:room.cat})};$("rc-close").onclick=()=>ov.close()}
function renderRoomHub(){show("room");setTimeout(recentRooms,0);const opts=[-1,...[...Array(NC).keys()].filter(c=>c!==FILMC||filmOn())];
  $("v-room").innerHTML=`<button class="btn ghost sm back" type="button" id="rm-back">← ${esc(L("back"))}</button><div class="ph"><h2>⚔️ ${esc(L("roomH"))}</h2><p class="muted small">${esc(L("roomS"))}</p></div>
  <section class="card stack"><h3>${esc(L("roomCreateH"))}</h3><label class="small" for="rm-cat">${esc(L("roomCat"))}</label><select id="rm-cat">${opts.map(c=>`<option value="${c}">${esc(catName(c))}</option>`).join("")}</select>
    <button class="btn" id="rm-make" type="button">${esc(L("roomCreate"))}</button><div class="msg" id="rm-msg" role="alert"></div></section>
  <form class="card stack" id="rm-join" autocomplete="off"><h3>🔑 ${esc(L("joinH"))}</h3><div class="joinrow"><input id="rm-code" type="text" maxlength="7" inputmode="text" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go" pattern="[A-Za-z2-9]{3}-?[A-Za-z2-9]{3}" placeholder="BEE-582" aria-label="${esc(L("roomCode"))}"><button class="btn" type="submit">${esc(L("joinBtn"))}</button></div><div class="msg" id="rm-jmsg" role="alert"></div></form>
  ${REMOTE?"":`<p class="small muted">${esc(L("roomOff"))}</p>`}`;
  $("rm-back").onclick=()=>go("home");
  $("rm-make").onclick=async()=>{if(!REMOTE){$("rm-msg").textContent=L("roomOff");return}const host=await askName();if(!host)return;try{const room=await apiCall("/api/df/rooms",{pid:pid(),host,cat:+$("rm-cat").value,sp:spMax(),film:filmOn()});P.cnt.made++;checkAch({});saveP();track("challenge_created",{from:"hub"});showRoomCreated(room)}catch(e){$("rm-msg").textContent=errMsg(e)}};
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
async function openRoom(code){roomHash(code);if(!REMOTE){toast(L("roomOff"));return}show("room");$("v-room").innerHTML=`<div class="empty"><span class="spin" aria-hidden="true"></span>${esc(L("loading"))}</div>`;let room;
  try{room=await apiGet("/api/df/rooms/"+code);remRoom(room.code||code,room.host)}catch(e){if(e&&e.status===404)forgetRoom(code);$("v-room").innerHTML=`<div class="card empty"><img src="${MASCOT}" alt=""><b>${esc(errMsg(e))}</b><button class="btn" id="ro-h" type="button">${esc(L("home"))}</button></div>`;$("ro-h").onclick=()=>go("home");return}
  $("v-room").innerHTML=`<section class="card hero-r"><small class="eyebrow">FRUIT BATTLE · ${room.code.slice(0,3)}-${room.code.slice(3)}</small><h2>${esc(L("challenged",room.host))}</h2><p class="small muted">${esc(room.label||catName(room.cat))} · ${room.n} ${esc(L("qU"))} · ${esc(L("roomPlayers",room.players))}</p>
    ${room.top?`<p class="small">${esc(L("roomTop"))}</p><div class="who">${esc(room.top.name)}</div><div class="amt"><span>${fmt(room.top.score)}</span><small>${esc(L("ptsU"))}</small></div>`:""}<p class="muted">${esc(L("canBeat"))}</p></section>
    <div class="actdock"><button class="btn xl block" id="ro-acc" type="button">${esc(L("accept"))}</button></div><div id="ro-board"></div>`;
  $("ro-acc").onclick=()=>{track("challenge_accepted");startGame({mode:"room",code,cat:room.cat})};showRoomBoard(code,false)}
async function showRoomBoard(code,inResult){if(!REMOTE||!code)return;let j;try{j=await apiGet(`/api/df/rooms/${code}/scores?pid=${pid()}`)}catch(e){return}
  const list=j.list||[];if(!list.length)return;const md=["🥇","🥈","🥉"],top=list[0],second=list[1];
  const html=`<section class="card" id="rbd"><div class="between"><h3>${esc(L("roomBoard"))}</h3><span class="chip">● ${esc(L("roomLive"))}</span></div>
    <div class="cmp" role="table" aria-label="${esc(L("roomBoard"))}"><div class="cr hd" role="row"><span role="columnheader">#</span><span role="columnheader">${esc(L("player"))}</span><span role="columnheader">${esc(L("scoreU"))}</span><span role="columnheader">${esc(L("kAcc"))}</span><span role="columnheader">${esc(L("kSpeed"))}</span><span role="columnheader">${esc(L("kHints"))}</span></div>
    ${list.map((p,k)=>`<div class="cr${p.me?" me":""}" role="row"><span role="cell">${p.flag?"🚩":k<3?md[k]:k+1}</span><span class="nm" role="cell">${esc(p.name)}${p.me?` <small>(${esc(L("you"))})</small>`:""}</span><span role="cell" class="sc">${fmt(p.score)}</span><span role="cell">${p.n?Math.round(100*p.ok/p.n):0}%</span><span role="cell">${p.avg!=null?p.avg+"s":"—"}</span><span role="cell">${p.hints}</span></div>`).join("")}</div>
    ${second&&!top.flag&&!second.flag&&top.score>second.score?`<p class="small hl">${esc(L("winsBy",top.name,fmt(top.score-second.score)))}</p>`:""}
    <div class="row"><button class="btn sm" id="rb-re" type="button">🔁 ${esc(L("rematch"))}</button></div></section>`;
  if(inResult){const slot=window.BBResult&&BBResult.active?BBResult.active.slot("rank"):null;if(!slot)return;const me=list.find(p=>p.me),tie=second&&top.score===second.score;
    slot.innerHTML=html.replace('<section class="card" id="rbd">','<div id="rbd">').replace(/<div class="between">.*?<\/div>/,"").replace(/<div class="row">.*?<\/div><\/section>$/,"</div>");
    const h=document.getElementById("bbr-h1");if(h&&me&&second)h.textContent=tie&&me.score===top.score?L("rsTie"):me===top?L("rsWin"):L("rsLose");startRoomPoll(code,inResult);return}
  const host=$("ro-board");if(!host)return;const prev=document.getElementById("rbd");if(prev)prev.remove();
  if(!inResult&&list.some(p=>p.me)){const ac=$("ro-acc");if(ac)ac.outerHTML=`<p class="small hl">${esc(L("e").played)}</p>`}
  const d=document.createElement("div");d.innerHTML=html;host.appendChild(d.firstChild);
  $("rb-re").onclick=()=>rematch({cat:-1,label:null});startRoomPoll(code,inResult)}
let RPOLL=null;
function stopRoomPoll(){if(RPOLL){clearInterval(RPOLL.t);RPOLL=null}}
function startRoomPoll(code,inResult){if(RPOLL&&RPOLL.code===code)return;stopRoomPoll();const v=VIEW;RPOLL={code,t:setInterval(()=>{if(VIEW!==v||document.hidden)return;showRoomBoard(code,inResult)},15000)}}
async function rematch(g){if(!REMOTE){toast(L("roomOff"),3000);return}const host=await askName();if(!host)return;
  try{const room=await apiCall("/api/df/rooms",{pid:pid(),host,cat:g.cat??-1,sp:spMax(),film:filmOn()});P.cnt.made++;saveP();track("challenge_created",{from:"rematch"});showRoomCreated(room)}catch(e){toast(errMsg(e),3000)}}
// ---------- Fruit Dex ----------
let DEXCAT=-1;
function renderDex(){show("dex");const dn=dexN();
  const list=FR.map((f,i)=>i).filter(i=>DEXCAT<0||FR[i].cat===DEXCAT).filter(i=>FR[i].cat!==FILMC||filmOn()||P.dex[i]);
  $("v-dex").innerHTML=`<div class="ph"><h2>${esc(L("dexH"))}</h2><p class="muted small">${esc(L("dexS"))}</p></div>
  <section class="card dexsum"><div class="between"><b class="big">${dn}<small>/${NF}</small></b><span class="small muted">${esc(L("mastery",mastery(-1)))}</span></div><span class="bar" aria-hidden="true"><i style="width:${Math.round(100*dn/NF)}%"></i></span>
    <div class="cgrid"><button type="button" class="cstat" data-c="-1" aria-pressed="${DEXCAT<0}"><b>${dn}/${NF}</b><small>${esc(L("allCats"))}</small></button>${[...Array(NC).keys()].map(c=>`<button type="button" class="cstat c${c}" data-c="${c}" aria-pressed="${DEXCAT===c}"><b>${dexCat(c)}/${catTotal(c)}</b><small>${esc(catName(c))}</small></button>`).join("")}</div></section>
  <div class="fgrid" id="dex-grid">${list.map(i=>fruitCard(i,{k:"x"})).join("")}</div>
  <section class="card art"><h3>🧬 ${esc(L("artH"))} <span class="chip">${esc(L("soon"))}</span></h3><p class="small muted">${esc(L("artNote"))}</p><ul class="artl">${(DFMETA.art||[]).map(a=>`<li><b>${esc(a.name)}</b><small>${esc(a.category)} · ${esc(UI==="th"?a.desc.th:a.desc.en)}</small></li>`).join("")}</ul></section>`;
  const v=$("v-dex");v.querySelectorAll(".cstat").forEach(b=>b.onclick=()=>{const c=+b.dataset.c;DEXCAT=DEXCAT===c?-1:c;renderDex();const g=$("dex-grid");g&&g.scrollIntoView({block:"start",behavior:reduced()?"auto":"smooth"})});
  v.querySelectorAll(".fcard").forEach(b=>b.onclick=()=>fruitSheet(+b.dataset.f))}
function fruitSheet(fi){const f=FR[fi],d=P.dex[fi];if(!d){toast(L("undiscoveredT"));return}const s=fruitStars(fi);
  const ov=overlay(`<div class="fsheet c${f.cat}">${fruitSVG(fi,{k:"sh",label:f.n})}<div><small class="eyebrow">${esc(catName(f.cat))}</small><h2>${esc(f.n)}</h2><p class="small muted">${esc(L("subT")[f.st]||f.st)} · ${esc(f.c?L("canon"):L("nonCanon"))}</p></div></div>
   <dl class="facts"><div><dt>${esc(L("fUser"))}</dt><dd>${esc(d[1]||"—")}</dd></div><div><dt>${esc(L("fPower"))}</dt><dd>${esc((UI==="th"?d[2]:d[3])||"—")}</dd></div><div><dt>${esc(L("fMastery"))}</dt><dd>${"★".repeat(s)}${"☆".repeat(3-s)}</dd></div><div><dt>${esc(L("fFound"))}</dt><dd>${esc(new Date(d[0]).toLocaleDateString(L("locale"),{day:"numeric",month:"short",year:"numeric"}))}</dd></div></dl>
   <div class="sheetbar"><button class="btn" id="fs-p" type="button">${esc(L("practiceThis"))}</button><button class="btn ghost" id="fs-c" type="button">${esc(L("close"))}</button></div>`,null,{label:f.n});
  $("fs-c").onclick=()=>ov.close();$("fs-p").onclick=()=>{ov.close();startGame({mode:"practice",cat:f.cat})}}
// ---------- อันดับ ----------
let BTAB="today";
async function renderBoard(){show("board");$("v-board").innerHTML=`<div class="ph"><h2>${esc(L("boardH"))}</h2><p class="muted small">${esc(L("boardS"))}</p></div>
  <div class="seg wide" role="tablist"><button role="tab" id="b-today" aria-selected="${BTAB==="today"}">${esc(L("today"))}</button><button role="tab" id="b-week" aria-selected="${BTAB==="week"}">${esc(L("week"))}</button></div><div id="b-list"><div class="empty"><span class="spin" aria-hidden="true"></span></div></div><p class="small muted" id="b-me"></p>`;
  $("b-today").onclick=()=>{BTAB="today";renderBoard()};$("b-week").onclick=()=>{BTAB="week";renderBoard()};
  const el=$("b-list");if(!REMOTE){el.innerHTML=`<div class="card empty"><img src="${MASCOT}" alt="">${esc(L("boardOff"))}</div>`;return}
  let j;try{j=await apiGet(`/api/df/board?type=${BTAB}&pid=${pid()}`)}catch(e){el.innerHTML=`<div class="card empty"><img src="${MASCOT}" alt="">${esc(errMsg(e))}<button class="btn sm" id="b-retry" type="button">${esc(L("retry"))}</button></div>`;$("b-retry").onclick=renderBoard;return}
  if(!j.list.length){el.innerHTML=`<div class="card empty"><img src="${MASCOT}" alt="">${esc(L("boardEmpty"))}<button class="btn sm" id="b-play" type="button">${esc(L("playDaily"))}</button></div>`;$("b-play").onclick=()=>startGame({mode:"daily"});return}
  const md=["🥇","🥈","🥉"];let r=0;el.innerHTML=`<ol class="lb">${j.list.map(p=>{const lab=p.flag?"🚩":r<3?md[r]:r+1;r++;return `<li class="${p.me?"me":""}"><span class="rk" ${p.flag?`title="${esc(L("flag"))}"`:""}>${lab}</span><span class="nm">${esc(p.name)}${p.me?` · ${esc(L("you"))}`:""}<small>${BTAB==="week"?esc(L("days",p.days)):p.ok+"/"+(p.n||CFG.DAILY_N)+" · 💡"+(p.hints||0)}</small></span><span class="sc">${fmt(p.score)}</span></li>`}).join("")}</ol>`;
  if(j.me&&!j.list.some(p=>p.me))$("b-me").textContent=L("mine",j.me.rank,j.total)}
// ---------- ตั้งค่า / กันสปอยล์ ----------
function spoilerHTML(){return `<div class="opt" role="radiogroup" aria-label="${esc(L("spH"))}">${L("spOpts").map((o,k)=>`<button type="button" role="radio" class="optbtn" data-k="${k}" aria-checked="${P.set.sp===k}"><span class="e" aria-hidden="true">${["⛵","⚓","🌹","🌸","🔬","🏁"][k]}</span><span><b>${esc(o[0])}</b>${o[1]?`<small>${esc(o[1])}</small>`:""}</span></button>`).join("")}</div>`}
function bindSpoiler(root,after){root.querySelectorAll(".optbtn[data-k]").forEach(b=>b.onclick=()=>{P.set.sp=+b.dataset.k;saveP();root.querySelectorAll(".optbtn[data-k]").forEach(x=>x.setAttribute("aria-checked",x===b));after&&after()})}
function renderSettings(){show("settings");$("v-settings").innerHTML=`<button class="btn ghost sm back" type="button" id="s-back">← ${esc(L("back"))}</button><div class="ph"><h2>${esc(L("setH"))}</h2></div>
  <section class="card stack"><h3>${esc(L("spH"))}</h3><p class="small muted">${esc(L("spS"))}</p>${spoilerHTML()}<p class="small muted">${esc(L("spNote"))}</p></section>
  <label class="switch"><span><b>${esc(L("filmH"))}</b><small class="muted">${esc(L("filmS"))}</small></span><input type="checkbox" id="s-film" ${filmOn()?"checked":""}></label>
  <label class="switch"><span><b>Hardcore</b><small class="muted">${esc(L("hardS"))}</small></span><input type="checkbox" id="s-hard" ${P.set.hard?"checked":""}></label>
  <label class="switch"><span><b>🎵 ${UI==="th"?"เพลงประกอบตอนเล่น":"In-game music"}</b><small class="muted">${UI==="th"?"ดนตรีเร้าใจระหว่างเล่น และเร่งจังหวะเมื่อเวลาใกล้หมด (ปิดเสียงทั้งหมดได้ที่ปุ่มลำโพง)":"Upbeat music while you play that speeds up when time runs low. The speaker button mutes everything."}</small></span><input type="checkbox" id="s-music" ${window.BBMusic&&BBMusic.on?"checked":""}></label>
  <button class="btn ghost" type="button" data-bbsave>💾 ${UI==="th"?"ย้ายเซฟไปเครื่องอื่น (สร้าง/ใส่รหัส)":"Move save to another device (code)"}</button><button class="btn ghost" id="s-tut" type="button">${esc(L("tutAgain"))}</button><button class="btn danger" id="s-reset" type="button">${esc(L("resetH"))}</button>
  <p class="small muted">${esc(L("privacyNote"))} · <a href="${LINKS.privacy}">${esc(L("privacy"))}</a> · <a href="${LINKS.terms}">${esc(L("terms"))}</a></p><p class="disc">${esc(L("disclaimer"))}</p>`;
  $("s-back").onclick=()=>go("home");bindSpoiler($("v-settings"));$("s-film").onchange=e=>{P.set.film=e.target.checked;if(!P.set.film&&P.filt.cat===FILMC)P.filt.cat=-1;saveP()};$("s-hard").onchange=e=>{P.set.hard=e.target.checked;saveP()};const sm=$("s-music");if(sm)sm.onchange=e=>{window.BBMusic&&BBMusic.setOn(e.target.checked)};$("s-tut").onclick=()=>onboarding(true);
  $("s-reset").onclick=()=>{if(!confirm(L("resetAsk")))return;const keep={...P.set,tut:true};P=freshProg();P.set=keep;MEM={};saveP();saveM();toast(L("resetDone"));renderSettings()}}
// ครั้งแรก: วิธีเล่นสั้น ๆ + ถามว่า "อ่าน/ดูถึงไหน" (เปลี่ยนได้ในตั้งค่า)
function onboarding(force){if(P.set.tut&&P.set.sp!=null&&!force)return;
  const ov=overlay(`<div class="onb">${logoHTML()}<h2>${esc(L("onbH"))}</h2><ol class="how">${L("how").map(s=>`<li><span aria-hidden="true">${s[0]}</span><span><b>${esc(s[1])}</b><small>${esc(s[2])}</small></span></li>`).join("")}</ol></div>
   <h3>${esc(L("spQ"))}</h3><p class="small muted">${esc(L("spS"))}</p>${spoilerHTML()}<p class="small muted">${esc(L("spLater"))}</p>`,()=>{P.set.tut=true;if(P.set.sp==null)P.set.sp=5;saveP();if(VIEW==="home")renderHome()},{cls:"tall",label:L("onbH")});
  bindSpoiler(ov.el,()=>setTimeout(()=>ov.close(),220))}
// ---------- ภาษา / เสียง ----------
function applyLang(){document.documentElement.lang=UI;document.querySelectorAll("[data-i]").forEach(el=>{const v=L(el.dataset.i);if(typeof v==="string")el.textContent=v});
  document.querySelectorAll(".lang button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.lg===UI)));sndUI()}
function sndUI(){const b=$("snd");b.textContent=Sound.on?"🔊":"🔇";b.setAttribute("aria-pressed",String(Sound.on));b.setAttribute("aria-label",Sound.on?"Sound on":"Sound off")}
document.querySelectorAll(".lang button").forEach(b=>b.onclick=()=>{UI=b.dataset.lg;store.set("esqLang",UI);applyLang();if(VIEW==="play"&&GAME&&GAME.q){GAME.label=modeLabel(GAME);if(!GAME.fb)renderQ(false)}else if(VIEW==="result")renderResult();else route()});
$("snd").onclick=()=>{Sound.toggle();sndUI()};$("gear").onclick=()=>go("settings");
document.querySelectorAll("#dock button").forEach(b=>b.onclick=()=>{Sound.play("click");go(b.dataset.go)});
// ช่องพิมพ์ Hardcore: รายชื่อแนะนำ (ชื่อผลไม้ + ผู้ใช้ ไม่บอกว่าใครกินผลไหน)
{const dl=document.createElement("datalist");dl.id="df-names";dl.innerHTML=(DFMETA.names||[]).map(n=>`<option value="${esc(n)}">`).join("");document.body.appendChild(dl)}
// ---------- บัญชี (ไม่บังคับ) ----------
window.addEventListener("storage",e=>{if(e.key===PKEY||e.key===MKEY){P=loadP();MEM=store.get(MKEY,{})}});
window.addEventListener("beepbloom:synced",()=>{P=loadP();MEM=store.get(MKEY,{});if(!GAME||!GAME.active){if(VIEW==="result")return;route()}});
// ---------- เริ่ม ----------
applyLang();
{const q=new URLSearchParams(location.search),code=(q.get("room")||"").toUpperCase().replace(/[^A-Z0-9]/g,"");
  if(code.length===6){history.replaceState(null,"",location.pathname+"#/room/"+code);openRoom(code)}else{if(location.hash==="#/result"||location.hash==="#/play")history.replaceState(null,"",location.pathname+location.search);route()}
  if(!P.set.tut||P.set.sp==null)setTimeout(()=>onboarding(false),300)}
