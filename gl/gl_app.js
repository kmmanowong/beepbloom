// ===================== Grand Line Guess · หน้าเกม =====================
const REMOTE=__REMOTE__, GLDATA=__GLDATA__, GLMETA=__GLMETA__;
const LINKS={home:"__LINK_HOME__",privacy:"__LINK_PRIVACY__",terms:"__LINK_TERMS__"}, MARK="__MARK96__", MASCOT="__MARK192__";
const AS=__GLASSETS__;
// มาสคอตในเกม = ชุดคอสเพลย์โจรสลัด (p_*) ถ้ามี · ไม่มีก็ใช้ชุดปกติ (m_*)
const MK=k=>k.startsWith("m_")&&AS["p_"+k.slice(2)]?"p_"+k.slice(2):k;
const IMG=(k,cls="ico")=>{k=MK(k);return AS[k]?`<img class="${cls}" src="${AS[k]}" alt="" draggable="false">`:""};
const ICO=(k,cls)=>IMG("ic_"+k,cls==null?"ico":cls);
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const store={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
let UI=store.get("esqLang",null)||((navigator.language||"").toLowerCase().startsWith("th")?"th":"en");
const L=(k,...a)=>{const v=I18N[UI][k]??I18N.th[k];return typeof v==="function"?v(...a):v};
const tx=p=>p?(UI==="th"?p[0]:p[1])||p[0]:"";
const nm=c=>c?(UI==="th"?c.th:c.en):"";
const sub=c=>c?(UI==="th"?c.en:c.th):"";
// ---------- แกนเกม: พรีวิวใช้ข้อมูลเต็ม · เว็บจริงใช้แค่ metadata (ไม่มีเฉลย) ----------
const BASE=GLDATA||{ver:GLMETA.ver,islands:GLMETA.islands,chars:GLMETA.chars,q:GLMETA.qmeta.map(a=>({i:a[0],s:a[1],d:a[2],x:a[3],f:a[4],h:[],o:[],p:["",""]}))};
const G=makeGLCore(BASE), CFG=G.CFG, ISL=G.ISL, NI=G.NI, FILM=G.FILM, NCH=GLMETA.chars.length, GLVER=BASE.ver;
const islName=i=>i<0?L("mixed").replace(/^\S+\s/,""):(UI==="th"?ISL[i].th:ISL[i].en);
const islE=i=>i<0?"🌐":ISL[i].e;
function islArt(i,lg,lock){const a=i>=0?AS["isl_"+ISL[i].k]:null;return `<span class="isl-art${lg?" lg":""}" aria-hidden="true">${a?`<img src="${a}" alt="">`:`<span class="fe">${islE(i)}</span>`}${lock?'<span class="lk">🔒</span>':""}</span>`}
const THEMES={day:"bg_day",sunset:"bg_sunset",night:"bg_night"};
(function(){const r=document.documentElement.style;for(const t in THEMES)if(AS[THEMES[t]])r.setProperty("--bg-"+t,`url("${AS[THEMES[t]]}")`)})();
function setTheme(t){document.documentElement.style.setProperty("--bgimg",`var(--bg-${THEMES[t]?t:"day"})`)}
const themeFor=g=>!g?"day":g.mode==="rush"?"sunset":(g.kind==="boss"||g.mode==="weekly"||g.mode==="room")?"night":"day";
// ---------- รูปแบบตัวเลข ----------
function fmtB(n,long){n=Math.round(n||0);if(long)return "฿"+n.toLocaleString("en-US");const a=Math.abs(n);
  if(a>=1e9)return "฿"+(n/1e9).toFixed(a>=1e10?1:2).replace(/\.?0+$/,"")+"B";if(a>=1e6)return "฿"+(n/1e6).toFixed(a>=1e8?0:1).replace(/\.0$/,"")+"M";if(a>=1e3)return "฿"+Math.round(n/1e3)+"K";return "฿"+n}
const dayKeyTH=(ms=Date.now())=>new Date(ms+7*36e5).toISOString().slice(0,10);
function untilMidnightTH(){const now=Date.now(),d=new Date(now+7*36e5);const next=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()+1)-7*36e5;const s=Math.max(0,Math.floor((next-now)/1000));return L("countdown",Math.floor(s/3600),Math.floor(s%3600/60))}
function untilWeekEnd(){const now=Date.now(),d=new Date(now+7*36e5),dow=(d.getUTCDay()+6)%7;const end=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()+7-dow)-7*36e5;const s=Math.max(0,Math.floor((end-now)/1000));const dd=Math.floor(s/86400),h=Math.floor(s%86400/3600);return UI==="th"?`${dd} วัน ${h} ชม.`:`${dd}d ${h}h`}
// ---------- analytics hook (ไม่ส่งข้อมูลออก — เปิด CustomEvent ไว้ให้ระบบวัดผลของแพลตฟอร์มมาฟังเอง) ----------
const track=(name,props={})=>{try{window.dispatchEvent(new CustomEvent("beepbloom:analytics",{detail:{game:"grand-line",name,...props,t:Date.now()}}))}catch(e){}};
// ---------- เสียง (WebAudio สังเคราะห์ ไม่มีไฟล์เสียง) ----------
const Sound=(()=>{let on=store.get("esqSound",true)!==false,ctx=null;
  const ensure=()=>{if(!ctx){try{ctx=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return null}}if(ctx.state==="suspended")ctx.resume();return ctx};
  function tone(f,d,type,vol,when,slide){const c=ensure();if(!c)return;const t0=c.currentTime+(when||0),o=c.createOscillator(),g=c.createGain();o.type=type||"sine";o.frequency.setValueAtTime(f,t0);
    if(slide)o.frequency.exponentialRampToValueAtTime(slide,t0+d);g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(vol||.07,t0+.01);g.gain.exponentialRampToValueAtTime(.0001,t0+d);o.connect(g).connect(c.destination);o.start(t0);o.stop(t0+d+.03)}
  const fx={click:()=>tone(660,.05,"triangle",.035),hint:()=>tone(520,.12,"sine",.05,0,700),correct:()=>{tone(784,.09,"triangle");tone(1175,.15,"triangle",.06,.08)},wrong:()=>tone(240,.24,"sawtooth",.04,0,150),
    combo:()=>[880,1109,1319].forEach((f,i)=>tone(f,.1,"triangle",.05,i*.06)),rank:()=>[523,659,784,1047,1319].forEach((f,i)=>tone(f,.16,"triangle",.06,i*.09)),
    newchar:()=>[988,1319].forEach((f,i)=>tone(f,.14,"sine",.06,i*.1)),boss:()=>[196,147,110].forEach((f,i)=>tone(f,.3,"sawtooth",.04,i*.18)),win:()=>[523,659,784,1047].forEach((f,i)=>tone(f,.18,"triangle",.06,i*.11))};
  return {get on(){return on},toggle(){on=!on;store.set("esqSound",on);if(on){ensure();fx.click()}return on},play(k){if(on&&ctx!==undefined&&fx[k])try{fx[k]()}catch(e){}},unlock(){if(on)ensure()}}})();
// ---------- ผู้เล่น (ใช้ชื่อ/รหัสอุปกรณ์ร่วมกับเกมอื่นใน Beepbloom) ----------
const randHex=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>b.toString(16).padStart(2,"0")).join("");
function pid(){let p=store.get("esqPid","");if(!/^[a-f0-9]{24}$/.test(p)){p=randHex(12);store.set("esqPid",p)}return p}
const cleanName=s=>[...String(s||"").replace(/[\u0000-\u001f<>]/g,"").replace(/\s+/g," ").trim()].slice(0,20).join("");
__NAMES__
function funnyName(){for(let k=0;k<30;k++){const a=ANIMALS[Math.floor(Math.random()*ANIMALS.length)],d=ADJS[Math.floor(Math.random()*ADJS.length)],n=(UI==="th"?`${a[0]} ${a[1]}${d[0]}`:`${a[0]} ${d[1]} ${a[2]}`)+" "+(10+Math.floor(Math.random()*90));if([...n].length<=20)return n}return "🐼 Panda "+(10+Math.floor(Math.random()*90))}
// ---------- ความคืบหน้าถาวร (แยกจากสถานะรอบเล่น) ----------
const PKEY="glProg",MKEY="glMem";
function freshProg(){return {v:1,life:0,runs:0,coll:{},ach:{},jr:{},wk:{},voyage:{last:null,count:0,best:0,sm:"",su:0},daily:{},best:{rush:0},cnt:{nohint:0,fast:0,rev:0,film:0,typed:0,boss:{},made:0},set:{sp:null,tut:false,hard:false},bloom:0,cos:{frame:"classic",title:0}}}
function loadP(){const p=Object.assign(freshProg(),store.get(PKEY,{}));p.set=Object.assign(freshProg().set,p.set||{});p.cnt=Object.assign(freshProg().cnt,p.cnt||{});p.voyage=Object.assign(freshProg().voyage,p.voyage||{});p.cos=Object.assign(freshProg().cos,p.cos||{});p.bloom=p.bloom||0;p.pb=p.pb&&typeof p.pb==="object"?p.pb:{};return p}
let P=loadP();
let MEM=store.get(MKEY,{});   // index คำถาม → [เห็น, ถูก, ผิด, วันล่าสุด, เวลาเฉลี่ย×10, เร็วสุด×10, คำใบ้ที่ใช้, ผลล่าสุด(1/0)]
const saveP=()=>store.set(PKEY,P),saveM=()=>store.set(MKEY,MEM);
const SPV=[0,1,7,10,13,14,15];   // ตัวเลือกกันสปอยล์ → index เกาะสูงสุด
const spMax=()=>P.set.sp==null?NI-2:SPV[P.set.sp];
const RANK_AT=[0,30e6,100e6,300e6,1e9,5e9];
function rankOf(b){let r=0;RANK_AT.forEach((v,i)=>{if(b>=v)r=i});return r}
const rankName=r=>L("ranks")[r];
const DW=[1,1.5,2,2.5];
const islTotalW=Array.from({length:NI},(_,i)=>G.byIsl[i].reduce((a,q)=>a+DW[G.Q[q].d],0));
function mastery(i){let g=0;for(const q of G.byIsl[i]){const m=MEM[q];if(m&&m[7]===1)g+=DW[G.Q[q].d]}return Math.min(100,Math.round(100*g/(islTotalW[i]||1)))}
const stars=(i,k)=>((P.jr[i]||{})[k])||0;
const bossDone=i=>stars(i,G.stagesOf(i))>0;
const spoilOK=i=>i===FILM||i<=spMax();
const islOpen=i=>spoilOK(i)&&(i===0||(i===FILM?bossDone(0):bossDone(i-1)));
const stageOpen=(i,k)=>islOpen(i)&&(k===1||stars(i,k-1)>0);
function nextStage(i){const S=G.stagesOf(i);for(let k=1;k<=S;k++)if(!stars(i,k))return k;return S}
function curIsland(){let cur=0;for(let i=0;i<FILM;i++)if(islOpen(i))cur=i;return cur}
function journeyPct(){let a=0,b=0;for(let i=0;i<FILM;i++){const S=G.stagesOf(i);b+=S;for(let k=1;k<=S;k++)if(stars(i,k))a++}return Math.round(100*a/(b||1))}
const collCount=()=>Object.keys(P.coll).length;
// ประวัติที่ส่งให้ QuestionEngine (ใหม่ / แก้มือ / ตอบช้า)
function histPayload(){const seen=new Set(),slow=new Set(),wrongCh=new Set();
  for(const k in MEM){const q=+k,m=MEM[k];seen.add(q);if(m[7]===1&&m[4]>120)slow.add(q);if(m[7]===0)wrongCh.add(G.Q[q].x)}
  for(const k in MEM){if(MEM[k][7]===1)wrongCh.delete(G.Q[+k].x)}   // ตอบตัวละครนั้นถูกแล้วภายหลัง = หายแค้น
  return {seen:G.setToBits(seen),slow:G.setToBits(slow),wrongCh:[...wrongCh].slice(0,150),ver:GLVER}}
function memAdd(r){const m=MEM[r.i]||[0,0,0,0,0,0,0,0];m[0]++;if(r.ok)m[1]++;else m[2]++;m[3]=G.dayIndex(dayKeyTH());const t10=Math.round(r.t*10);
  m[4]=m[0]>1?Math.round((m[4]*(m[0]-1)+t10)/m[0]):t10;if(r.ok)m[5]=m[5]?Math.min(m[5],t10):t10;m[6]+=Math.max(0,(r.tier||1)-1);m[7]=r.ok?1:0;MEM[r.i]=m}
// ---------- เอนจิน: Local (พรีวิว) / Remote (เว็บจริง) ใช้หน้าตาเดียวกัน ----------
function LocalEngine(){let st=null,fin=null;const now=()=>Date.now();
  return {kind:"local",async start(o){const day=dayKeyTH(),hist=o.mode==="rush"||o.mode==="journey"?(()=>{const h=histPayload();return {seen:G.bitsToSet(h.seen),slow:G.bitsToSet(h.slow),wrongCh:h.wrongCh}})():null;
      if(o.mode==="daily"){st=G.newState({mode:"daily",qs:G.dailySet(day,GLVER),isl:G.dailyIsland(day),day,seed:Date.now(),hardcore:P.set.hard});st.official=!P.daily[day]}
      else if(o.mode==="journey"){const kind=G.stageKind(o.isl,o.stage);st=G.newState({mode:"journey",kind,qs:G.stageSet(o.isl,o.stage,Date.now()>>>0,spMax(),hist),isl:o.isl,stage:o.stage,sp:spMax(),seed:Date.now(),hardcore:P.set.hard})}
      else if(o.mode==="weekly"){const isl=G.weeklyIsland(day),wk=G.weekIndex(day);st=G.newState({mode:"weekly",kind:o.stage===5?"boss":null,qs:G.pickSet({count:CFG.STAGE_N,isl,seed:G.hashStr("gl-week|"+wk+"|"+o.stage+"|"+GLVER),diffs:[[0],[0,1],[1],[1,2],[2,3,1]][o.stage-1]}),isl,stage:o.stage,seed:Date.now(),hardcore:P.set.hard})}
      else if(o.mode==="rush"){st=G.newState({mode:"rush",sp:spMax(),seed:Date.now(),histBits:histPayload(),hardcore:P.set.hard})}
      else throw {code:"room_local"};
      if(st.mode!=="rush"&&st.qs.length<3)throw {code:"few"};
      return {sid:"local",mode:st.mode,kind:st.kind,n:st.mode==="rush"?null:st.qs.length,isl:st.isl,stage:st.stage,official:st.official,day:st.day}},
    async next(){const r=G.next(st,now());if(r.err==="finished"||(!r.q&&!r.err))return {final:fin||G.final(st)};if(r.err)throw {code:r.err};return r},
    async hint(){const r=G.hint(st,now());if(r.err)throw {code:r.err};return r},async know(){const r=G.know(st,now());if(r.err)throw {code:r.err};return r},
    async answer(a){const r=G.answer(st,a,now());if(r.err)throw {code:r.err};if(r.last){fin=G.final(st);fin.official=st.mode==="daily"?st.official:undefined;r.final=fin}return r}}}
function RemoteEngine(){let sid=null;
  async function call(path,body,method="POST"){let r;try{r=await fetch("/api/gl/"+path,method==="POST"?{method,cache:"no-store",headers:{"content-type":"application/json"},body:JSON.stringify(body)}:{cache:"no-store"})}catch(e){throw {code:"net"}}
    let j=null;try{j=await r.json()}catch(e){}if(!r.ok||!j)throw {code:(j&&j.error)||(j?"net":"no_api"),status:r.status};return j}
  return {kind:"remote",call,get sid(){return sid},async start(o){const b={pid:pid(),mode:o.mode,name:o.name||cleanName(store.get("esqName","")),sp:spMax(),film:true,hardcore:P.set.hard,ver:GLVER};
      if(o.mode==="journey"){b.isl=o.isl;b.stage=o.stage}if(o.mode==="weekly")b.stage=o.stage;if(o.mode==="room")b.code=o.code;if(o.mode==="rush"||o.mode==="journey")Object.assign(b,histPayload());
      const j=await call("start",b);sid=j.sid;return j},
    next(){return call("next",{sid})},hint(){return call("hint",{sid})},know(){return call("know",{sid})},answer(a){return call("answer",{sid,...a})},result(){return call("result",{sid})}}}
const API=REMOTE?RemoteEngine():null;
async function apiGet(path){if(!REMOTE)throw {code:"off"};let r;try{r=await fetch(path,{cache:"no-store"})}catch(e){throw {code:"net"}}let j=null;try{j=await r.json()}catch(e){}if(!r.ok||!j)throw {code:(j&&j.error)||"no_api"};return j}
async function apiPost(path,body){let r;try{r=await fetch(path,{method:"POST",cache:"no-store",headers:{"content-type":"application/json"},body:JSON.stringify(body)})}catch(e){throw {code:"net"}}let j=null;try{j=await r.json()}catch(e){}if(!r.ok||!j)throw {code:(j&&j.error)||"no_api"};return j}
const errMsg=e=>{const c=e&&e.code;if(c==="stale"){let done=true;try{done=!!sessionStorage.getItem("glReloaded");if(!done)sessionStorage.setItem("glReloaded","1")}catch(x){}if(!done)setTimeout(()=>location.reload(),600)}return (L("e")[c])||L("e").net};
// ---------- UI พื้นฐาน ----------
const VIEWS=["home","journey","island","play","result","coll","board","ach","settings","room","locker"];
let VIEW="home";
const DOCKV={home:"home",journey:"journey",island:"journey",coll:"coll",board:"board",ach:"ach",locker:"home",settings:"home"};
function show(v){VIEW=v;if(v!=="play"&&window.BBMusic)BBMusic.stop();const dk=$("dock");if(dk){const on=v in DOCKV;dk.hidden=!on;document.body.classList.toggle("dockon",on);dk.querySelectorAll("button").forEach(b=>{if(b.dataset.go===DOCKV[v])b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")})}setTheme(v==="play"?themeFor(GAME):v==="result"?themeFor(RESULT&&RESULT.g):"day");if(v!=="room"&&v!=="result")stopRoomPoll();VIEWS.forEach(x=>{$("v-"+x).hidden=x!==v});document.body.dataset.view=v;const h1=$("gl-h1");if(h1)h1.hidden=v==="result";if(v!=="result"&&window.BBResult&&BBResult.active)BBResult.active.destroy();window.scrollTo({top:0});document.querySelector("footer")&&(document.querySelector("footer").hidden=v==="play")}
function go(v,arg){if(v==="play"){show("play");return}const h="#/"+v+(arg!=null?"/"+arg:"");if(location.hash!==h)location.hash=h;else route()}
function route(){if(GAME&&GAME.active)return;{const rm=location.hash.match(/^#\/room\/([A-Z0-9]{6})$/);if(rm){openRoom(rm[1]);return}}const m=location.hash.match(/^#\/(\w+)(?:\/(-?\d+))?/);const v=m?m[1]:"home",a=m&&m[2]!=null?+m[2]:null;
  if(v==="journey")renderJourney();else if(v==="island"&&a!=null&&a>=0&&a<NI)renderIsland(a);else if(v==="coll")renderColl();else if(v==="board")renderBoard();else if(v==="ach")renderAch();else if(v==="settings")renderSettings();else if(v==="room")renderRoomHub();else if(v==="locker")renderLocker();else if(v==="daily"){renderHome();/* ลิงก์ตรงจากหน้าแรก: เริ่ม Daily Bounty ทันทีถ้าผ่านการแนะนำแล้วและยังไม่เล่น */if(P.set&&P.set.tut){const D=$("h-daily");if(D)setTimeout(()=>D.click(),80)}}else renderHome()}
window.addEventListener("hashchange",route);
function toast(t,ms=2200){const el=document.createElement("div");el.className="toast";el.setAttribute("role","status");el.textContent=t;document.body.appendChild(el);setTimeout(()=>el.remove(),ms)}
function mascot(kind,txt){const old=document.querySelector(".mpop");if(old)old.remove();const el=document.createElement("div");el.className="mpop";el.setAttribute("aria-hidden","true");el.innerHTML=`${txt?`<span>${esc(txt)}</span>`:""}<img src="${AS[MK("m_"+kind)]||MASCOT}" alt="">`;document.body.appendChild(el);setTimeout(()=>el.remove(),1950)}
function popText(t){const el=document.createElement("div");el.className="pop";el.textContent=t;document.body.appendChild(el);setTimeout(()=>el.remove(),1050)}
function confetti(n=60){if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;const c=document.createElement("div");c.className="confetti";const cols=["#86e3ff","#b47cff","#ff86cf","#ffd23f","#3ee08f"];
  for(let i=0;i<n;i++){const s=document.createElement("i");s.style.left=Math.random()*100+"%";s.style.background=cols[i%cols.length];s.style.animationDelay=Math.random()*.6+"s";s.style.animationDuration=1.4+Math.random()*1.2+"s";c.appendChild(s)}document.body.appendChild(c);setTimeout(()=>c.remove(),3200)}
function countUp(el,from,to,ms=900){if(matchMedia("(prefers-reduced-motion: reduce)").matches){el.textContent=fmtB(to,true);return}const t0=performance.now();const f=t=>{const p=Math.min(1,(t-t0)/ms),e=1-Math.pow(1-p,3);el.textContent=fmtB(from+(to-from)*e,true);if(p<1)requestAnimationFrame(f)};requestAnimationFrame(f)}
const initials=c=>{const w=(c.en||"?").replace(/[^A-Za-z .]/g,"").split(/\s+/).filter(Boolean);return ((w[0]||"?")[0]+(w.length>1?w[w.length-1][0]:"")).toUpperCase()};
function charCard(ci,o={}){const c=GLMETA.chars[ci];if(!c)return "";if(o.lock)return `<div class="ccard lock"><div class="av">${IMG("wanted","")}</div><b>???</b><small>${o.spoil?esc(L("collSpoil")):"&nbsp;"}</small></div>`;
  return `<div class="ccard ${o.isNew?"new":""} ${o.reveal?"reveal":""}"><div class="av" aria-hidden="true">${esc(initials(c))}</div><b>${esc(nm(c))}</b><small>${esc(sub(c))}</small></div>`}
function overlay(html,onClose){const o=$("ovl");o.innerHTML=`<div class="ovl" role="dialog" aria-modal="true"><div class="sheet">${html}</div></div>`;const sh=o.querySelector(".sheet");const f=sh.querySelector("button,input,a");f&&setTimeout(()=>f.focus(),30);
  const k=e=>{if(e.key==="Escape"){close()}};document.addEventListener("keydown",k);function close(){document.removeEventListener("keydown",k);o.innerHTML="";onClose&&onClose()}return {el:sh,close}}
// ---------- ชื่อผู้เล่น ----------
function askName(){return new Promise(res=>{const cur=cleanName(store.get("esqName",""));if(cur){res(cur);return}
  const ov=overlay(`<h2>${esc(L("nameH"))}</h2><p class="muted small" style="margin:0">${esc(L("nameS"))}</p><div class="typed"><input id="nm-in" maxlength="20" autocomplete="off" value=""><button class="btn ghost" id="nm-rand" type="button">${esc(L("nameRand"))}</button></div><div class="msg" id="nm-msg"></div><button class="btn block" id="nm-go" type="button">${esc(L("nameGo"))}</button>`,()=>res(null));
  const inp=$("nm-in");inp.value=funnyName();$("nm-rand").onclick=()=>{inp.value=funnyName()};
  const ok=()=>{const v=cleanName(inp.value);if(!v){$("nm-msg").textContent=L("nameBad");return}store.set("esqName",v);window.BBName&&BBName.render();$("ovl").innerHTML="";res(v)};
  $("nm-go").onclick=ok;inp.addEventListener("keydown",e=>{if(e.key==="Enter")ok()})})}
// ---------- หน้าแรกของเกม ----------
let DAILYINFO=null;
function voyageNow(){const v=P.voyage,today=G.dayIndex(dayKeyTH());if(!v.last)return 0;const d=today-G.dayIndex(v.last);return d<=1?v.count:(d===2&&canSave()?v.count:0)}
const canSave=()=>{const m=dayKeyTH().slice(0,7);return P.voyage.sm!==m||P.voyage.su<2};
function renderHome(){show("home");const life=P.life,r=rankOf(life),nextAt=RANK_AT[r+1];const day=dayKeyTH(),dI=G.dailyIsland(day),played=P.daily[day];
  const ci=curIsland(),cs=nextStage(ci),wkI=G.weeklyIsland(day),wk=P.wk[G.weekIndex(day)]||{};const wkN=Object.keys(wk).length;
  const rp=nextAt?Math.max(2,100*(life-RANK_AT[r])/(nextAt-RANK_AT[r])):100;
  // โครงเดียวกับ NINJA QUIZ: มือถือเรียงแถวเดียว · จอกว้างซ้าย = ปก สถานะ ภารกิจสัปดาห์ · ขวา = Daily Bounty ออกเรือต่อ โหมด อันดับ
  $("v-home").innerHTML=`<div class="hcol ha">
  <div class="hero hascov"><img class="gcover" src="__GLCOVER__" alt="WHO AM I? GRAND LINE" width="1280" height="720" fetchpriority="high" decoding="async"><p>${esc(L("tagline"))}</p>${IMG("m_voyage","mascot")}</div>
  <button class="status" id="h-status" type="button" aria-label="${esc(rankName(r)+", "+fmtB(life)+" — "+(nextAt?L("rankNext",fmtB(nextAt-life),rankName(r+1)):L("rankMax")))}">
    <span class="si rk">${IMG("ic_r"+r,"")}<span style="flex:1;min-width:0"><b>${esc(rankName(r))}</b><small>${nextAt?esc(fmtB(nextAt-life)+" "+L("toNext")):""}</small><span class="rbar" aria-hidden="true"><i style="width:${rp}%"></i></span></span></span>
    <span class="si">${ICO("coin","")}<span><b>${fmtB(life)}</b><small>${esc(L("stLife"))}</small></span></span>
    <span class="si"><span style="font-family:var(--emoji);font-size:24px">🔥</span><span><b>${voyageNow()}</b><small>${esc(L("stVoyage"))}</small></span></span>
    <span class="si">${ICO("coll","")}<span><b>${collCount()}</b><small>${esc(L("stColl"))}</small></span></span>
</button>
  <div class="paper weekly">${IMG("wanted","wp")}<div class="wx"><b style="color:var(--crimson);font-size:13px">${esc(L("weeklyEy"))}</b><h3 style="margin-top:2px">${esc(L("weeklyH",islName(wkI)))}</h3><div class="small muted">${esc(L("weeklyS",untilWeekEnd(),5*CFG.STAGE_N))}</div>
    <div class="dots5" aria-hidden="true">${[1,2,3,4,5].map(s=>`<i class="${wk[s]?"on":""}"></i>`).join("")}</div>
    ${wkN>=5?`<div class="small">${esc(L("weeklyDone"))}</div>`:`<button class="btn" id="h-week" type="button" style="min-height:46px;font-size:15px">${esc(L("weeklyPlay",wkN+1))}</button>`}</div></div></div><div class="hcol hb">
  <div class="paper notice"><div class="nh">${IMG("ic_daily","")}<div class="nt"><small>${esc(L("dailyEy"))} · ${esc(new Date(day+"T12:00:00Z").toLocaleDateString(L("locale"),{day:"numeric",month:"short"}))}</small><b>${esc(L("dailyH"))}</b><span>${esc(L("dailyIsl",islName(dI)))}</span></div>${islArt(dI)}</div>
    <div class="meta"><span class="chip">👤 ${esc(L("dailyMeta1",CFG.DAILY_N))}</span><span class="chip">⏳ ${esc(L("dailyMeta2"))}</span><span class="chip">🔥 ${esc(L("dailyVoy",played?voyageNow():voyageNow()+1).replace(/^🔥\s*/,""))}</span><span class="chip" id="d-live" hidden></span></div>
    ${dI>spMax()&&!played?`<div class="small" style="color:var(--crimson);font-weight:600;margin-bottom:8px">${esc(L("dailySpoil",islName(dI)))}</div>`:""}
    ${played?`<div class="done">${esc(L("dailyDone",fmtB(played.b)))}</div><div class="small muted">${esc(L("dailyNext",untilMidnightTH(),islName(G.dailyIsland(dayKeyTH(Date.now()+864e5)))))}</div><div class="cta2"><button class="btn" id="h-board" type="button">🏆 ${esc(L("seeBoard"))}</button><button class="btn ghost" id="h-dprac" type="button">${esc(L("dailyPractice"))}</button></div>`
      :`<div class="cta2"><button class="btn xl" id="h-daily" type="button">${IMG("ic_rush","bi")}<span>${esc(L("dailyPlay"))}</span></button><button class="btn ghost" id="h-board" type="button">🏆 ${esc(L("seeBoard"))}</button></div>`}</div>
  <button class="ticket t-j cont" id="h-journey" type="button"><span class="port"><span class="sc"></span>${IMG("ic_journey","")}</span><span class="tt"><b>${esc(L("actJourney"))}</b><small>${esc(L("actJourneyS",islName(ci),cs))}</small><span class="bar" aria-hidden="true"><i style="width:${mastery(ci)}%"></i></span></span><span class="gt" aria-hidden="true">›</span></button>
  <div class="gmodes">
    <button class="ticket gmode t-r" id="h-rush" type="button">${IMG("ic_rush","mi")}<b>${esc(L("actRush"))}</b><small>${esc(L("actRushS",P.best.rush))}</small></button>
    <button class="ticket gmode t-b" id="h-room" type="button">${IMG("ic_battle","mi")}<b>${esc(L("actFriends"))}</b><small>${esc(L("actFriendsS"))}</small></button>
    <button class="ticket gmode" id="h-coll" type="button">${ICO("coll","mi")}<b>${esc(L("collH"))}</b><small>${esc(L("collS",collCount(),NCH))}</small></button>
    <button class="ticket gmode" id="h-lock" type="button">${IMG("ic_bloom","mi")}<b>${esc(L("lnLocker"))}</b><small>${esc(L("lockerShort",P.bloom||0))}</small></button></div>
  <section class="glass card topc" aria-labelledby="h-th"><div class="between"><h3 id="h-th">🏆 ${esc(L("topH"))}</h3><button class="link" id="h-board2" type="button">${esc(L("seeAll"))}</button></div><ol class="lb mini" id="h-top"><li class="bstate">${esc(REMOTE?L("loading"):L("boardOff"))}</li></ol></section></div>
  <p class="disc">${esc(L("disclaimer"))}</p>`;
  const D=$("h-daily");if(D)D.onclick=()=>startGame({mode:"daily"});const DP=$("h-dprac");if(DP)DP.onclick=()=>startGame({mode:"daily"});
  $("h-journey").onclick=()=>go("island",ci);$("h-rush").onclick=()=>startGame({mode:"rush"});$("h-room").onclick=()=>go("room");$("h-coll").onclick=()=>go("coll");
  $("h-board").onclick=()=>{BTAB="today";go("board")};$("h-board2").onclick=()=>{BTAB="today";go("board")};
  const W=$("h-week");if(W)W.onclick=()=>startGame({mode:"weekly",stage:wkN+1});
  $("h-lock").onclick=()=>go("locker");$("h-status").onclick=()=>go("coll");
  if(REMOTE){apiGet("/api/gl/daily").then(j=>{DAILYINFO=j;const el=$("d-live");if(el&&j.players>0){el.hidden=false;el.textContent=L("dailyLive",j.players)}}).catch(()=>{});
    const box=$("h-top");apiGet(`/api/gl/board?type=today&pid=${pid()}`).then(j=>{if(!box)return;const top=j.list.filter(p=>!p.flag).slice(0,3);if(!top.length){box.innerHTML=`<li class="bstate">${esc(L("boardEmpty"))}</li>`;return}
      box.innerHTML=top.map((p,k)=>`<li class="${p.me?"me":""}"><span class="rk">${["🥇","🥈","🥉"][k]}</span><span class="nm">${esc(p.name)}<small>${p.ok}/${CFG.DAILY_N}</small></span><span class="sc">${fmtB(p.score)}</span></li>`).join("")}).catch(e=>{if(box)box.innerHTML=`<li class="bstate">${esc(errMsg(e))}</li>`})}
  track("game_open")}
// ---------- Journey ----------
// เส้นทางบนแผนที่: จุดซิกแซก + เส้นโค้งเชื่อม
function chartLayout(n,step,xs){const pts=[...Array(n).keys()].map(k=>({x:xs[k%xs.length],y:70+k*step}));
  const d=pts.map((p,k)=>{if(!k)return `M${p.x} ${p.y}`;const q=pts[k-1],my=(q.y+p.y)/2;return `C${q.x} ${my} ${p.x} ${my} ${p.x} ${p.y}`});return {pts,d,h:70+(n-1)*step+110}}
function routeSVG(L0,doneUpto){const segs=L0.d.slice(1).map((c,k)=>`<path class="${k<doneUpto?"done":""}" d="M${L0.pts[k].x} ${L0.pts[k].y} ${c}" vector-effect="non-scaling-stroke"/>`).join("");
  return `<svg class="route" viewBox="0 0 100 ${L0.h}" preserveAspectRatio="none" aria-hidden="true">${segs}</svg>`}
function renderJourney(){show("journey");const order=[...Array(FILM).keys(),FILM];const cur=curIsland();
  const Lj=chartLayout(order.length,170,[28,72,50,26,74,46]);const doneUpto=order.findIndex(i=>!islOpen(i));
  $("v-journey").innerHTML=`<div class="ph">${ICO("journey","")}<div><h2>${esc(L("jH"))}</h2><p class="muted small" style="margin:4px 0 0">${esc(L("jS"))}</p></div></div>
  <div class="chart" style="height:${Lj.h}px">${IMG("ic_journey","rose")}${routeSVG(Lj,doneUpto<0?order.length:doneUpto-1)}
  ${order.map((i,ix)=>{const open=islOpen(i),S=G.stagesOf(i),done=[...Array(S).keys()].filter(k=>stars(i,k+1)).length,m=mastery(i),p=Lj.pts[ix];
    const why=!spoilOK(i)?L("lockSpoil"):i===FILM?L("lockFilm"):L("lockPrev",islName(i-1));
    return `<button type="button" class="spot ${open?"":"locked"} ${i===cur&&open?"cur":""}" data-i="${i}" style="left:${p.x}%;top:${p.y-50}px" ${open?"":'aria-disabled="true"'} aria-label="${esc(islName(i)+" — "+(open?L("stageOf",done,S):why))}">${islArt(i,false,!open)}${i===cur&&open?'<span class="ship" aria-hidden="true">⛵</span>':""}<span class="plank">${esc(islName(i))}</span>${open?`<small>${esc(L("stageOf",done,S))}</small><span class="mini"><i style="width:${m}%"></i></span>`:`<small>${esc(why)}</small>`}</button>`}).join("")}</div>`;
  $("v-journey").querySelectorAll(".spot").forEach(b=>b.onclick=()=>{const i=+b.dataset.i;if(!islOpen(i)){toast(b.getAttribute("aria-label"));return}go("island",i)});
  const c=$("v-journey").querySelector(".spot.cur");c&&setTimeout(()=>c.scrollIntoView({block:"center",behavior:"smooth"}),120)}
function renderIsland(i){if(!islOpen(i)){go("journey");return}show("island");const S=G.stagesOf(i),nx=nextStage(i),m=mastery(i);
  const chs=GLMETA.chars.map((c,ci)=>c.isl===i?ci:-1).filter(x=>x>=0),got=chs.filter(ci=>P.coll[ci]).length;
  $("v-island").innerHTML=`<button class="btn ghost" type="button" id="i-back" style="align-self:flex-start">${esc(L("back"))}</button>
  <div class="glass ihead">${islArt(i,true)}<div style="flex:1;min-width:0"><span class="plank">${esc(islName(i))}</span><div class="small muted" style="margin-top:6px">${esc(L("mastery",m))} · ${esc(L("islStats",got,chs.length))}</div><div class="bar"><i style="width:${m}%"></i></div></div></div>
  ${(()=>{const Ls=chartLayout(S,118,[30,70,50,24,72,44]);return `<div class="chart" style="height:${Ls.h-20}px">${routeSVG(Ls,Math.max(0,nx-2))}${[...Array(S).keys()].map(k=>{k++;const kind=G.stageKind(i,k),open=stageOpen(i,k),s=stars(i,k),p=Ls.pts[k-1];
    return `<button type="button" class="stage ${kind==="boss"?"boss":""} ${open?"":"locked"} ${s>0?"done":""} ${k===nx&&open?"next":""}" data-k="${k}" style="left:${p.x}%;top:${p.y-36}px" ${open?"":'aria-disabled="true"'} aria-label="${esc(L("stageOf",k,S)+" · "+L("kinds")[kind])}"><span class="n">${kind==="boss"?IMG("ic_skull",""):open?k:"🔒"}</span><small>${esc(L("kinds")[kind])}</small><span class="st" aria-hidden="true">${"⭐".repeat(s)}${"☆".repeat(3-s)}</span></button>`}).join("")}</div>`})()}
  <button class="btn xl block" type="button" id="i-go">${IMG("ic_journey","bi")}<span>${esc(L("goCont"))} · ${esc(L("stageOf",nx,S))}</span></button>`;
  $("i-back").onclick=()=>go("journey");$("i-go").onclick=()=>startGame({mode:"journey",isl:i,stage:nx});
  $("v-island").querySelectorAll(".stage").forEach(b=>b.onclick=()=>{const k=+b.dataset.k;if(!stageOpen(i,k)){toast(L("stageLock"));return}startGame({mode:"journey",isl:i,stage:k})})}
// ---------- เล่นเกม ----------
let GAME=null;
const modeLabel=g=>g.mode==="daily"?L("modeDaily"):g.mode==="rush"?L("modeRush"):g.mode==="room"?L("modeRoom"):g.mode==="weekly"?L("modeWeekly")+" · "+islName(g.isl):L("modeJourney",islName(g.isl),g.stage);
async function startGame(o){Sound.unlock();let name=null;
  if(o.mode==="daily"||o.mode==="room"){name=await askName();if(!name)return}
  if(!REMOTE&&o.mode==="room"){toast(L("roomOff"));return}
  const eng=REMOTE?API:LocalEngine();
  GAME={...o,eng,active:true,busy:false,q:null,res:[],bounty:0,streak:0,label:"",tq:0,timer:0,newCh:[]};
  show("play");$("v-play").innerHTML=`<div class="empty">${IMG("m_think","")}…</div>`;
  let st;try{st=await eng.start({...o,name})}catch(e){GAME.active=false;const c=e&&e.code;showError(e,["played","not_found","few","full","finished"].includes(c)?null:()=>{if(c==="name_taken")store.del("esqName");startGame(o)},c==="played"&&o.code?o.code:null);return}
  Object.assign(GAME,{n:st.n,isl:st.isl??o.isl??-1,stage:st.stage||o.stage,kind:st.kind||null,official:st.official,day:st.day,sid:st.sid,bounty:st.bounty||0});GAME.label=modeLabel(GAME);setTheme(themeFor(GAME));
  window.BBMusic&&BBMusic.play("gl",{fast:o.mode==="rush"||GAME.kind==="boss"});
  track(o.mode==="daily"?"daily_start":o.mode==="journey"?"journey_start":o.mode+"_start",{isl:GAME.isl,stage:GAME.stage});
  if(GAME.kind==="boss"){Sound.play("boss");mascot("fight",L("boss"))}
  nextQ()}
function showError(e,retry,room){window.BBMusic&&BBMusic.stop();show("play");$("v-play").innerHTML=`<div class="glass empty">${IMG("m_think","")}<b>${esc(errMsg(e))}</b><div class="row">${retry?`<button class="btn" id="er-retry" type="button">${esc(L("retry"))}</button>`:""}${room?`<button class="btn" id="er-room" type="button">${esc(L("roomBoard"))}</button>`:""}<button class="btn ghost" id="er-home" type="button">${esc(L("home"))}</button></div></div>`;
  if(retry)$("er-retry").onclick=retry;if(room)$("er-room").onclick=()=>{GAME=null;openRoom(room)};$("er-home").onclick=()=>{GAME=null;go("home")}}
const NETERR=e=>!e||["net","no_api","busy","server"].includes(e.code);
async function call(fn,...a){if(GAME.busy)return null;GAME.busy=true;try{return await GAME.eng[fn](...a)}catch(e){
    // ส่งคำตอบไม่สำเร็จเพราะเน็ต: เก็บคำตอบไว้ในเครื่อง แล้วให้กดส่งใหม่ (ผลไม่หาย ไม่นับซ้ำ)
    if(fn==="answer"&&NETERR(e)){GAME.pendingAns={a:a[0]};return null}toast(errMsg(e),3000);if(e&&(e.code==="no_session"||e.code==="finished")){GAME.active=false;setTimeout(()=>go("home"),900)}return null}finally{GAME.busy=false}}
async function nextQ(){const r=await call("next");if(!r)return;if(r.final){finish(r.final);return}GAME.q=r.q;GAME.fb=null;GAME.typedOpen=false;GAME.tq=performance.now();GAME.limit=r.q.limit;GAME.left0=r.q.left;
  track("question_seen",{k:r.q.k});renderQ(true)}
const livesIn=n=>`${"❤️".repeat(n)}${'<span class="off">❤️</span>'.repeat(Math.max(0,CFG.LIVES-n))}`;
function hudHTML(q){const lives=q.lives!=null?`<span class="lives" aria-label="${q.lives}">${livesIn(q.lives)}</span>`:"<span></span>";
  return `<div class="hud"><button class="iconbtn" id="p-exit" type="button" aria-label="${esc(L("home"))}">✕</button><div class="lab"><b>${esc(GAME.label)}</b><small>${esc(q.n?L("qOf",q.k+1,q.n):L("qRush",q.k+1))}</small></div><span class="bounty">${IMG("ic_coin","")}<span id="p-b">${fmtB(GAME.bounty)}</span></span></div>
  <div class="tbar" id="p-tbar"><span class="hg" aria-hidden="true">⏳</span><span class="trk"><i id="p-t"></i></span><span class="ts" id="p-tl"></span></div><div class="subhud">${lives}<span class="spd" id="p-spd" title="${esc(L("bk").speedBonus)}">⚡<b></b><span class="sm"><i></i></span></span><span class="combo" id="p-combo">${q.streak>=3?esc(L("combo",G.comboOf(q.streak))):""}</span></div>`}
function renderQ(fresh){const q=GAME.q,boss=q.kind==="boss";
  const hintsHTML=q.hints.map((h,ix)=>`<li class="hint"><span class="k">${q.startHint+ix}</span><span>${esc(tx(h))}</span></li>`).join("")+(q.profile?`<li class="hint prof"><span class="k">${IMG("ic_ach","")}</span><span>${esc(tx(q.profile))}</span></li>`:"");
  const shown=q.startHint-1+q.hints.length;
  const canHint=q.tier<4&&!q.choices,cost=CFG.REWARD[Math.min(3,q.tier-1)]-CFG.REWARD[Math.min(3,q.tier)];
  $("v-play").innerHTML=hudHTML(q)+`<div class="paper qcard ${boss?"boss":""}">
    ${boss?`<span class="badge boss">${esc(L("boss"))}</span>`:""}${q.revenge?`<span class="badge rev">${esc(L("revenge"))}</span>`:""}
    <div class="who">${IMG("wanted","wp")}<div class="wt"><h2 lang="en">WHO AM I?</h2>${UI==="th"?`<div class="sub">${esc(L("whoami"))}</div>`:""}</div><span class="pot" title="${esc(L("potential"))}">${IMG("ic_coin","")}${fmtB(q.potential)}</span></div>
    <div class="htabs" aria-hidden="true">${[1,2,3].map(k=>`<span class="htab ${k<=shown?"":"off"}">HINT ${k}</span>`).join("")}</div>
    <ol class="hints" aria-live="polite">${hintsHTML}</ol></div>
  <div id="p-act"></div><div id="p-fb"></div>`;
  const act=$("p-act");
  if(q.choices){act.innerHTML=`<div class="choices" role="group">${q.choices.map((c,i)=>`<button type="button" class="ch" data-i="${i}"><span class="L">${"ABCD"[i]}</span><span class="nm"><b>${esc(nm(c))}</b><small>${esc(sub(c))}</small></span></button>`).join("")}</div>`;
    act.querySelectorAll(".ch").forEach(b=>b.onclick=()=>choose(+b.dataset.i));if(fresh!==false)setTimeout(()=>{const f=act.querySelector(".ch");f&&f.focus({preventScroll:true})},60)}
  else if(GAME.typedOpen){act.innerHTML=`<div class="glass card" style="display:flex;flex-direction:column;gap:8px"><div class="typed"><input id="p-type" autocomplete="off" placeholder="${esc(L("typeHolder"))}" aria-label="${esc(L("typeHolder"))}"><button class="btn" id="p-tgo" type="button">${esc(L("typeGo"))}</button></div><small class="muted">${esc(L("typeHelp"))}</small><button class="btn ghost" id="p-tch" type="button">${esc(L("showChoices"))}</button></div>`;
    const inp=$("p-type");inp.focus();const goT=()=>{const ci=G.matchName(inp.value);if(ci<0){toast(L("typeUnknown"));return}answer({char:ci})};$("p-tgo").onclick=goT;inp.addEventListener("keydown",e=>{if(e.key==="Enter")goT()});$("p-tch").onclick=know}
  else{act.innerHTML=`<div class="actbar"><button class="btn" id="p-know" type="button">${IMG("ic_rush","bi")}<span>${esc(L("iknow"))}</span></button><button class="btn blue" id="p-hint" type="button" ${canHint?"":"disabled"}>${IMG("ic_journey","bi")}<span class="bx">${esc(q.tier>=3?L("showChoices"):L("nextHint"))}<small>${esc(L("cost",fmtB(cost)))}</small></span></button></div>`;
    $("p-know").onclick=know;$("p-hint").onclick=hint;if(fresh)setTimeout(()=>{const f=$("p-know");f&&f.focus({preventScroll:true})},60)}
  $("p-exit").onclick=exitGame;startTimer()}
function startTimer(){cancelAnimationFrame(GAME.timer);const bar=$("p-t"),tb=$("p-tbar"),tl=$("p-tl"),sb=$("p-spd");const lim=GAME.limit,left0=GAME.left0,t0=GAME.tq;
  const Z=GAME.q.kind==="speed"?CFG.SPEEDROUND_LIMIT:CFG.SPEED_ZERO,mx=CFG.SPEED_MAX*(GAME.q.kind==="speed"?CFG.SPEEDROUND_SPEED_MULT:1);let lastS=-1;
  const step=()=>{if(!GAME||!GAME.q||GAME.fb)return;const left=Math.max(0,left0-(performance.now()-t0)/1000),el=lim-left;
    // แถบเวลา = เวลาที่เหลือจริง (ตรงกับตัวเลขวินาที) · โบนัสความเร็วแยกเป็นป้ายของตัวเอง
    const sp=Math.max(0,Math.min(1,(Z-el)/(Z-CFG.SPEED_FULL)));
    if(bar)bar.style.transform=`scaleX(${left/lim})`;if(tb)tb.classList.toggle("low",left<=Math.min(10,lim*.2));window.BBMusic&&BBMusic.urgent(left<=Math.min(10,lim*.2));
    const sec=Math.ceil(left);if(tl&&sec!==lastS){tl.textContent=sec+"s";lastS=sec}
    if(sb){sb.hidden=sp<=0;if(sp>0){sb.querySelector("b").textContent="+"+fmtB(mx*sp);sb.querySelector("i").style.transform=`scaleX(${sp})`}}
    if(left<=0){answer({why:"timeout"});return}GAME.timer=requestAnimationFrame(step)};GAME.timer=requestAnimationFrame(step)}
async function hint(){Sound.play("hint");const r=await call("hint");if(!r)return;GAME.q=r.q;track("hint_used",{tier:r.q.tier});renderQ(false);if(Math.random()<.25)mascot(Math.random()<.5?"think":"idea",L("mThink"))}
async function know(){Sound.play("click");if(P.set.hard&&!GAME.typedOpen&&!GAME.q.choices){GAME.typedOpen=true;renderQ(false);return}const r=await call("know");if(!r)return;GAME.q=r.q;GAME.typedOpen=false;renderQ(true)}
function choose(i){if(GAME.fb)return;answer({choice:i},i)}
async function answer(a,picked){cancelAnimationFrame(GAME.timer);if(GAME.fb||GAME.pendingAns)return;const r=await call("answer",a);
  if(!r){if(GAME&&GAME.pendingAns){GAME.pendingAns.picked=picked;showNetRetry();return}startTimer();return}applyAnswer(r,a,picked)}
function showNetRetry(){document.querySelectorAll(".ch,#p-know,#p-hint,#p-tgo").forEach(b=>b.disabled=true);
  $("p-fb").innerHTML=`<div class="glass fb no" role="alert"><span class="t">📡 ${esc(L("rsNetH"))}</span><span class="small muted" style="text-align:center">${esc(L("rsNetS"))}</span><button class="btn blue block" id="p-retry" type="button">↻ ${esc(L("retry"))}</button></div>`;
  $("p-retry").onclick=retryAnswer;setTimeout(()=>$("p-retry")&&$("p-retry").focus({preventScroll:true}),50)}
async function retryAnswer(){const pa=GAME&&GAME.pendingAns;if(!pa||GAME.busy)return;const btn=$("p-retry");if(btn){btn.disabled=true;btn.textContent="…"}GAME.busy=true;let r=null,err=null;
  try{r=await GAME.eng.answer(pa.a)}catch(e){err=e}finally{GAME.busy=false}
  if(r){GAME.pendingAns=null;$("p-fb").innerHTML="";applyAnswer(r,pa.a,pa.picked);return}
  if(err&&/^(no_question|finished|stale)$/.test(err.code)){   // คำตอบถึงเซิร์ฟเวอร์แล้ว แต่คำตอบกลับหาย → ดึงผลที่บันทึกไว้
    GAME.pendingAns=null;try{const j=GAME.eng.result?await GAME.eng.result():null;if(j&&j.final){finish(j.final);return}}catch(e){}toast(L("rsNetDone"),2600);nextQ();return}
  if(btn){btn.disabled=false;btn.textContent="↻ "+L("retry")}toast(errMsg(err),2600)}
function applyAnswer(r,a,picked){GAME.fb=r;const q=GAME.q;
  (GAME.ans||(GAME.ans=[]))[q.k]={yours:picked!=null&&q.choices?q.choices[picked]:a.char!=null?GLMETA.chars[a.char]:null,fact:r.fact};
  GAME.res.push({ok:r.ok});const prevB=GAME.bounty;GAME.bounty=r.bounty;GAME.streak=r.streak;
  const btns=[...document.querySelectorAll(".ch")];btns.forEach((b,k)=>{b.disabled=true;if(k===r.correct)b.classList.add("right");else if(k===picked&&!r.ok)b.classList.add("wrong");else b.classList.add("fade")});
  const bEl=$("p-b");if(bEl)countUp(bEl,prevB,GAME.bounty,600);
  // ความจำคำถาม + คอลเลกชัน (เก็บทันที กันปิดแท็บกลางคัน)
  let isNew=false;if(r.ok&&!P.coll[r.char.i]){P.coll[r.char.i]=Date.now();isNew=true;GAME.newCh.push(r.char.i);saveP();track("collection_unlock",{ch:r.char.i})}
  if(r.ok){Sound.play(r.streak>=3&&[3,5,10].includes(r.streak)?"combo":"correct");popText("+"+fmtB(r.breakdown.total));
    if(r.streak===10)mascot("great",L("superBloom"));else if(r.revenge)mascot("fight",L("revengeOk"));else if(isNew)mascot("newchar",L("newChar",nm(r.char)));else if(Math.random()<.45)mascot(["great","score","cheer","thumbs","wink"][Math.floor(Math.random()*5)],L("mOk")[Math.floor(Math.random()*3)])}
  else{Sound.play("wrong");if(Math.random()<.5)mascot(r.why==="timeout"?"oh":Math.random()<.5?"miss":"worry",L("mNo")[Math.floor(Math.random()*2)])}
  if(isNew){setTimeout(()=>Sound.play("newchar"),500)}
  track(r.ok?"answer_correct":"answer_wrong",{tier:q.tier});
  const z=r.breakdown,parts=["base","hintPenalty","speedBonus","noHintBonus","difficultyBonus","bossBonus","streakBonus","revengeBonus"].filter(k=>z[k]).map(k=>`<span>${esc(L("bk")[k])} <b>${k==="hintPenalty"?"−":"+"}${fmtB(z[k])}</b></span>`).join("");
  $("p-fb").innerHTML=`<div class="glass fb ${r.ok?"ok":"no"}" role="status">${IMG(r.ok?"correct":"wrong","stk")}<span class="t" style="text-align:center">${r.ok?esc(L("ok")):r.why==="timeout"?"⏳ "+esc(L("timeout")):esc(L("no"))}</span>
    <span class="reward ${r.ok?"":"zero"}">${IMG("ic_coin","")}+${r.ok?fmtB(z.total,true):"0"}</span>
    <div class="ans">${esc(L("ansIs",nm(r.char)))} <span class="muted small">(${esc(sub(r.char))})</span></div>${r.fact?`<div class="fact">💡 ${esc(tx(r.fact))}</div>`:""}${r.ok&&parts?`<div class="bk">${parts}${z.mult>1?`<span>${esc(L("combo",z.mult))}</span>`:""}</div>`:""}
    <button class="btn blue block" id="p-next" type="button">${esc(r.last?L("seeResult"):L("next"))}</button></div>`;
  const cb=$("p-combo");if(cb)cb.textContent=r.streak>=3?L("combo",G.comboOf(r.streak)):"";
  const lv=document.querySelector(".lives");if(lv&&r.lives!=null)lv.innerHTML=livesIn(r.lives);
  if(!document.querySelector(".ch")){$("p-act").innerHTML=""}
  const nb=$("p-next");nb.onclick=()=>{if(r.last)finish(r.final);else nextQ()};setTimeout(()=>{nb.focus({preventScroll:true});nb.scrollIntoView({block:"nearest",behavior:"smooth"})},60)}
async function exitGame(){if(GAME&&!(window.BBResult&&BBResult.confirm?await BBResult.confirm({text:L("exitAsk")}):confirm(L("exitAsk"))))return;if(VIEW!=="play")return;cancelAnimationFrame(GAME&&GAME.timer);GAME=null;go("home")}
// ---------- จบรอบ: ความคืบหน้า + ความสำเร็จ ----------
const ACH=[["first","ic_skull",s=>s.totalOk>0],["nohint10","🎯",()=>P.cnt.nohint>=10],["observe","👁️",()=>P.cnt.fast>=5],["perfectDaily","☀️",s=>s.mode==="daily"&&s.perfect],
  ["streak5","🔥",s=>s.best>=5],["streak10","🌸",s=>s.best>=10],["streak20","💮",s=>s.best>=20],["b100","💰",()=>P.life>=1e8],["b500","💎",()=>P.life>=5e8],["b1b","ic_board",()=>P.life>=1e9],["b5b","🌊",()=>P.life>=5e9],
  ["c25","🃏",()=>collCount()>=25],["c50","🎴",()=>collCount()>=50],["c100","ic_coll",()=>collCount()>=100],["call","🗺️",()=>collCount()>=NCH],
  ["ebMaster","🌊",()=>{const S=G.stagesOf(0);for(let k=1;k<=S;k++)if(!stars(0,k))return false;return true}],["boss1","⚔️",()=>Object.keys(P.cnt.boss).length>=1],["boss5","🗡️",()=>Object.keys(P.cnt.boss).length>=5],
  ["voy3","⛵",()=>P.voyage.count>=3],["voy7","🚢",()=>P.voyage.count>=7],["voy30","ic_journey",()=>P.voyage.count>=30],["rush10","❤️",()=>P.best.rush>=10],["rush25","💗",()=>P.best.rush>=25],
  ["rev5","🔁",()=>P.cnt.rev>=5],["typed","⌨️",()=>P.cnt.typed>=1],["challenger","⚔️",()=>P.cnt.made>=1],["film","🎬",()=>P.cnt.film>=20],["far","⛰️",()=>islOpen(15)]];
const achName=id=>(L("achs")[id]||[id,""]);
const achIcon=e=>e.startsWith("ic_")?IMG(e,""):e;
function checkAch(s){const got=[];for(const [id,,f] of ACH){if(!P.ach[id]){let ok=false;try{ok=f(s||{})}catch(e){}if(ok){P.ach[id]=Date.now();got.push(id)}}}return got}
function finish(fin){if(!GAME)return;window.BBMusic&&BBMusic.stop(.8);cancelAnimationFrame(GAME.timer);const g=GAME;g.active=false;GAME=null;
  P=loadP();MEM=store.get(MKEY,{});   // ค่าล่าสุดจากเครื่อง (อีกแท็บอาจเพิ่งบันทึก) แล้วค่อยบวกผลรอบนี้ครั้งเดียว
  const before={coll:collCount(),life:P.life,rank:rankOf(P.life),mast:g.isl>=0?mastery(g.isl):null,voy:P.voyage.count,rush:P.best.rush};
  (fin.res||[]).forEach(r=>{memAdd(r);if(r.ok){if(r.tier===1&&!r.typed)P.cnt.nohint++;if(r.t<2)P.cnt.fast++;if(r.rev)P.cnt.rev++;if(G.Q[r.i]&&G.Q[r.i].f)P.cnt.film++;if(r.typed)P.cnt.typed++;if(!P.coll[r.x])P.coll[r.x]=Date.now()}});
  P.life+=fin.bounty;P.runs++;
  let stageStars=0,cleared=false;
  if(g.mode==="journey"){const n=fin.n||1,ok=fin.ok;stageStars=ok>=Math.ceil(n*.9)?3:ok>=Math.ceil(n*.75)?2:ok>=Math.ceil(n*.6)?1:0;cleared=stageStars>0;const jr=P.jr[g.isl]||(P.jr[g.isl]={});jr[g.stage]=Math.max(jr[g.stage]||0,stageStars);if(cleared&&g.kind==="boss")P.cnt.boss[g.isl]=1;
    if(cleared&&g.stage===G.stagesOf(g.isl))track("journey_unlock",{isl:g.isl+1})}
  if(g.mode==="weekly"){const wk=G.weekIndex(dayKeyTH());const w=P.wk[wk]||(P.wk[wk]={});if(fin.ok>=Math.ceil((fin.n||5)*.6))w[g.stage]=Math.max(w[g.stage]||0,fin.bounty);Object.keys(P.wk).forEach(k=>{if(+k<wk-4)delete P.wk[k]})}
  let saveUsed=false;
  if(g.mode==="daily"&&fin.official!==false&&!P.daily[fin.day||dayKeyTH()]){const day=fin.day||dayKeyTH();P.daily[day]={b:fin.bounty,ok:fin.ok,n:fin.n};
    const v=P.voyage,di=G.dayIndex(day),gap=v.last?di-G.dayIndex(v.last):99;
    if(gap===1)v.count++;else if(gap===2&&canSave()){const m=day.slice(0,7);if(v.sm!==m){v.sm=m;v.su=0}v.su++;v.count++;saveUsed=true}else if(gap!==0)v.count=1;
    v.last=day;v.best=Math.max(v.best,v.count);const ks=Object.keys(P.daily).sort();while(ks.length>60)delete P.daily[ks.shift()];track("daily_complete",{b:fin.bounty})}
  let record=false;if(g.mode==="rush"){if(fin.ok>P.best.rush){record=P.best.rush>0;P.best.rush=fin.ok}}
  // สถิติส่วนตัวต่อโหมด (ค่าหัวรอบเดียว) → NEW BEST / SO CLOSE
  const pbKey=pbKeyOf(g),prevBest=pbKey?(+P.pb[pbKey]||0):0;let cmp=null;
  if(pbKey&&!(g.mode==="daily"&&fin.official===false)){if(fin.bounty>prevBest){cmp=prevBest>0?{kind:"pb",current:fin.bounty,previous:prevBest}:(fin.bounty>0?{kind:"first",current:fin.bounty}:null);P.pb[pbKey]=fin.bounty}
    else if(prevBest>0&&fin.bounty>0&&fin.bounty>=prevBest*.8)cmp={kind:"near",current:fin.bounty,best:prevBest};else if(prevBest>0)cmp={kind:"keep",best:prevBest}}
  const achs=checkAch({mode:g.mode,perfect:fin.perfect,best:fin.bestStreak,totalOk:fin.ok});
  const bloom=fin.ok+(fin.perfect?5:0)+(g.mode==="daily"&&fin.official!==false?3:0)+(stageStars===3?2:0)+(cleared&&g.kind==="boss"?5:0)+achs.length*5;
  const cosBefore=unlockedCos();P.bloom+=bloom;const cosNew=unlockedCos().filter(x=>!cosBefore.includes(x));
  saveP();saveM();track("run_complete",{mode:g.mode,b:fin.bounty});
  const after={life:P.life,rank:rankOf(P.life),mast:g.isl>=0?mastery(g.isl):null,coll:collCount()};
  if(after.rank>before.rank)track("rank_up",{rank:after.rank});
  RESULT={g,fin,before,after,stageStars,cleared,record,saveUsed,achs,bloom,cosNew,cmp,newCh:[...new Set(g.newCh)]};renderResult();history.replaceState(null,"","#/result");
  try{window.dispatchEvent(new CustomEvent("beepbloom:progress",{detail:{game:"gl",finished:true,achievement:achs.length>0,daily:g.mode==="daily"&&fin.official!==false,delay:3200}}))}catch(e){}}
let RESULT=null,ROOMLAST=null;
// ตัวละครในกรอบ WANTED: เลือกชุดตามผลงาน (คงที่ต่อรอบ ภาพบนจอกับการ์ดแชร์ตรงกัน)
function wantedPick(R){const {g,fin}=R,good=g.mode==="rush"?fin.ok>=5:(fin.ok/(fin.n||1))>=.6;
  if(fin.perfect)return "newchar";if(R.after&&R.before&&R.after.rank>R.before.rank)return "great";if(R.cleared&&g.mode==="journey"&&g.stage===G.stagesOf(g.isl))return "newisl";
  const set=good?["great","score","fight","newchar","voyage","newisl"]:["miss","oh","think","sleep"];return set[(Math.floor((fin.bounty||0)/1e5)+(fin.ok||0)+(fin.bestStreak||0))%set.length]}
const pbKeyOf=g=>g.mode==="daily"?"daily":g.mode==="rush"?"rush":g.mode==="journey"?`j${g.isl}:${g.stage}`:g.mode==="weekly"?"w"+g.stage:null;
const nextMidnightTH=()=>{const d=new Date(Date.now()+7*36e5);return Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()+1)-7*36e5};
function resultCfg(R){const {g,fin,before,after}=R,n=fin.n||fin.ok,acc=n?fin.ok/n:0,isRush=g.mode==="rush",cmp=R.cmp;
  const pct=isRush?(fin.ok>=20?1:fin.ok>=12?.9:fin.ok>=7?.75:fin.ok>=4?.55:.2):acc;
  let tk=BBResult.tone(pct,{near:cmp&&cmp.kind==="near"&&pct<.9});let title=BBResult.titleOf(tk);
  if(g.mode==="room"&&fin.rank&&fin.total>=2)title=fin.rank===1?L("rsWin"):L("rsLose");
  const eyebrow=g.mode==="daily"?(fin.official===false?L("rsDailyPrac"):L("rsDailyDone"))+" · "+islName(g.isl):g.mode==="journey"?(R.cleared?L("rsStageDone",g.stage):L("rsStageFail",Math.ceil((fin.n||10)*.6),fin.n||10))+" · "+islName(g.isl):g.mode==="rush"?"BOUNTY RUSH":g.mode==="weekly"?"WEEKLY WANTED · "+islName(g.isl):"PIRATE BATTLE";
  const chips=[];if(g.mode==="journey")chips.push({t:"⭐".repeat(R.stageStars)+"☆".repeat(3-R.stageStars),cls:"gold"});if(fin.perfect)chips.push({t:L("perfect",fmtB(fin.perfectBonus)),cls:"gold"});
  if(R.record)chips.push({t:L("newRecord"),cls:"gold"});if(g.mode==="daily"&&fin.official===false)chips.push({t:L("rsPracticeOnly"),cls:"cy"});if(after.rank>before.rank)chips.push({t:L("rankUp",rankName(after.rank)),cls:"gold"});
  const stats=[{v:isRush?String(fin.ok):Math.round(acc*100)+"%",l:isRush?L("kChars"):L("kAcc")},{v:fin.fastest!=null?L("sec",fin.fastest.toFixed(1)):"—",l:L("kFast")},{v:"×"+fin.bestStreak,l:L("kStreak")},{v:String(fin.hints),l:L("kHints")}];
  // primary ตามโหมด
  const ci=curIsland();let prim;
  if(g.mode==="room")prim={label:L("rematch"),icon:"⚔️",onClick:()=>rematch(g)};
  else if(g.mode==="journey")prim=R.cleared?{label:g.stage<G.stagesOf(g.isl)?L("ctaNextStage"):L("ctaContinue"),icon:"🧭",onClick:()=>g.stage<G.stagesOf(g.isl)?startGame({mode:"journey",isl:g.isl,stage:g.stage+1}):go("island",ci)}:{label:L("ctaRetry"),icon:"↻",onClick:()=>startGame({mode:"journey",isl:g.isl,stage:g.stage})};
  else if(g.mode==="rush")prim={label:L("ctaRetry"),icon:"↻",onClick:()=>startGame({mode:"rush"})};
  else if(g.mode==="weekly"){const wk=P.wk[G.weekIndex(dayKeyTH())]||{},nx=[1,2,3,4,5].find(s=>!wk[s]);prim=nx?{label:L("rsWeeklyNext",nx),icon:"🏴‍☠️",onClick:()=>startGame({mode:"weekly",stage:nx})}:{label:L("ctaContinue"),icon:"🧭",onClick:()=>go("island",ci)}}
  else prim={label:L("ctaContinue"),icon:"🧭",onClick:()=>go("island",ci)};
  // progress delta
  const prog=[];
  if(g.isl>=0&&before.mast!=null)prog.push({label:L("progMast",islName(g.isl)),from:before.mast,to:after.mast,max:100,fmt:v=>Math.round(v)+"%"});
  prog.push({label:L("rsColl"),from:before.coll,to:after.coll,max:NCH,fmt:v=>String(Math.round(v)),delta:after.coll>before.coll?L("rsNewN",after.coll-before.coll):""});
  const nextAt=RANK_AT[after.rank+1],base=RANK_AT[after.rank];
  prog.push({label:L("progRank")+": "+rankName(after.rank),from:after.rank>before.rank?base:before.life,to:after.life,max:nextAt||after.life,text:fmtB(after.life)+(nextAt?" / "+fmtB(nextAt):""),bar:true,fmt:v=>fmtB(v)});
  // ranking / daily
  let ranking=null;
  if(g.mode==="daily"){const tm=G.dailyIsland(dayKeyTH(Date.now()+864e5));ranking={title:L("rsToday"),main:fin.rank?"#"+fin.rank:fin.official===false?"—":"",sub:fin.better!=null?L("topPct",fin.better):fin.total?L("rsRankOf",fin.rank,fin.total):"",note:fin.official===false?L("practiceNote"):!REMOTE?L("boardOff"):"",
    daily:{streakLabel:L("rsVoyLabel"),streak:L("rsVoy",P.voyage.count),tomorrow:islName(tm),resetAt:nextMidnightTH()},link:REMOTE?{label:L("rsViewBoard"),onClick:()=>go("board")}:null}}
  else if(g.mode==="room")ranking={title:L("roomBoard"),main:fin.rank?"#"+fin.rank:"",sub:fin.total?L("rsRankOf",fin.rank,fin.total):"",link:null};
  else if(g.mode==="weekly")ranking={title:"WEEKLY WANTED",note:L("weeklyS",untilWeekEnd(),5*CFG.STAGE_N),link:null};
  // next goal (ใกล้ที่สุดก่อน)
  let goal=null;const chs=g.isl>=0?GLMETA.chars.map((c,i)=>c.isl===g.isl?i:-1).filter(i=>i>=0):[],left=chs.filter(i=>!P.coll[i]).length;
  if(cmp&&cmp.kind==="near")goal={icon:"🏆",title:L("rsGoalPB"),text:L("rsGoalPBT",fmtB(cmp.best-cmp.current,true)),pct:100*cmp.current/cmp.best};
  else if(g.isl>=0&&left>0&&left<=Math.max(5,Math.round(chs.length*.25)))goal={icon:"🏝️",title:L("rsGoalIsl",islName(g.isl)),text:L("rsGoalIslT",left),pct:100*(chs.length-left)/chs.length};
  else if(nextAt)goal={icon:"🎖️",title:L("rsGoalRank"),text:L("rankNext",fmtB(nextAt-after.life,true),rankName(after.rank+1)),pct:100*(after.life-base)/(nextAt-base)};
  // รางวัล
  const rw=[];if(R.newCh.length)rw.push(`<p style="margin:0;color:var(--bbr-mut);font-size:13.5px">✨ ${esc(L("newChars"))} · ${esc(L("collS",collCount(),NCH))}</p><div class="newch">${R.newCh.map(ci=>charCard(ci,{isNew:true,reveal:true})).join("")}</div>`);
  if(R.achs.length)rw.push(`<div class="achs">${R.achs.map(id=>{const a=ACH.find(x=>x[0]===id);return `<div class="ach"><span class="e">${achIcon(a[1])}</span><b>${esc(achName(id)[0])}</b><small>${esc(achName(id)[1])}</small></div>`}).join("")}</div>`);
  const chip2=[];if(R.bloom)chip2.push(`<span class="bbr-chip gold">🌸 ${esc(L("bloomEarn",R.bloom))}</span>`);if(R.cosNew&&R.cosNew.length)chip2.push(`<span class="bbr-chip cy">🎨 ${esc(L("cosNew"))}</span>`);if(chip2.length)rw.push(`<div class="bbr-chips" style="justify-content:flex-start">${chip2.join("")}</div>`);
  // tertiary
  const more=[];if(REMOTE&&(g.mode==="daily"||g.mode==="weekly"))more.push({label:L("rsViewBoard"),icon:"🏆",onClick:()=>go("board")});
  if(g.mode==="daily")more.push({label:L("dailyPractice"),icon:"🔁",onClick:()=>startGame({mode:"daily"})});
  if(g.mode!=="rush")more.push({label:L("actRush"),icon:"⚡",onClick:()=>startGame({mode:"rush"})});
  if(R.cosNew&&R.cosNew.length)more.push({label:L("lnLocker"),icon:"🎨",onClick:()=>go("locker")});
  more.push({label:L("rsHome"),icon:"🏠",onClick:()=>go("home")},{label:L("rsOther"),icon:"🎮",onClick:()=>{location.href=LINKS.home}});
  const celebrate=fin.perfect||(cmp&&cmp.kind==="pb")||after.rank>before.rank||(R.cleared&&g.stage===G.stagesOf(g.isl))||R.achs.length?(after.rank>before.rank||fin.perfect?"big":true):false;
  const sd=shareData();
  return {theme:"gl",tone:tk,eyebrow,title,fmt:v=>fmtB(v,true),score:{value:fin.bounty,label:L("rsBounty")},scoreSub:isRush?L("rsRushOk",fin.ok):L("rsOk",fin.ok,n),
    poster:{name:myNameGL(),title:titleName(P.cos.title),photo:AS[MK("m_"+wantedPick(R))]},compare:cmp,chips,stats,
    primary:prim,secondary:[{label:L("ctaChallenge"),icon:"⚔️",onClick:()=>challengeFromRun()},{label:L("ctaShare"),icon:"📤",kind:"share"}],
    share:{getCard:story=>drawCard(null,story),fileName:story=>cardName(story),text:sd.text,short:sd.short,caption:sd.text+"\n\n"+L("tags"),url:sd.u,alt:L("cardAlt"),save:DL?(blob,name)=>DL.save({filename:name,data:blob}):null,onShared:t=>track("share_target",{t})},
    progress:prog,ranking,nextGoal:goal,rewards:rw.length?{title:L("rsRewards"),html:rw.join("")}:null,
    review:{ok:fin.ok,wrong:(fin.res||[]).length-fin.ok,items:()=>(fin.res||[]).map((r,k)=>{const a=(g.ans||[])[k]||{};return {ok:r.ok,q:`${k+1}. ${nm(r.name||GLMETA.chars[r.x])}`,yours:a.yours?nm(a.yours):r.why==="timeout"?L("timeout"):"—",answer:r.ok?"":nm(r.name||GLMETA.chars[r.x]),note:a.fact?tx(a.fact):"",pts:r.pts?"+"+fmtB(r.pts):""}})},
    more,celebrate,sound:()=>Sound.play(after.rank>before.rank?"rank":"win")}}
const myNameGL=()=>{const a=window.BBAuth&&BBAuth.state==="authenticated"&&BBAuth.user&&BBAuth.user.user&&BBAuth.user.user.nickname;return a||cleanName(store.get("esqName",""))||"—"};
function cardName(story){const d=new Date(),p=k=>String(k).padStart(2,"0");return `beepbloom-grand-line_${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${story?"_story":""}.png`}
function renderResult(){const R=RESULT;if(!R){go("home");return}show("result");
  const v=$("v-result");v.innerHTML=`<div id="r-bbr"></div><p class="disc">${esc(L("disclaimer"))}</p>`;
  BBResult.render($("r-bbr"),resultCfg(R));
  if(R.g.mode==="room")showRoomBoard(R.g.code,true)}
// ---------- การ์ดแชร์ (สร้างในเครื่อง ไม่มีรหัสอุปกรณ์) ----------
let CARD=null;
const FRAMEC={classic:["#FBEFCF","#F4E1B5","#E6CB91","#C9A063"],sunset:["#FFE9C2","#F6C77A","#E59A2F","#B36A16"],night:["#E4E9FF","#B9C4F2","#7F8FD6","#3D4C99"],gold:["#FFF6CF","#F6D777","#E0A93A","#9C6A12"],boss:["#FFD9D3","#E9A3A9","#9C6CC9","#6A1B2A"]};
const loadImg=src=>new Promise(r=>{if(!src)return r(null);const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src});
async function drawCard(link,story){const feed=await drawFeed(link);if(!story||!feed)return feed;
  const W=1080,H=1920,c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d");const fi=await loadImg(URL.createObjectURL(feed));
  const bg=await loadImg(AS[THEMES[themeFor(RESULT.g)]]);x.fillStyle="#0D1B2A";x.fillRect(0,0,W,H);
  if(bg){const s2=Math.max(W/bg.width,H/bg.height);const bw=bg.width*s2,bh=bg.height*s2;x.filter="blur(14px) brightness(.55)";x.drawImage(bg,(W-bw)/2,(H-bh)/2,bw,bh);x.filter="none"}
  if(fi){const fw=1040,fh=1300,fy=(H-fh)/2-30;x.save();x.shadowColor="rgba(0,0,0,.6)";x.shadowBlur=50;x.shadowOffsetY=20;x.beginPath();x.roundRect((W-fw)/2,fy,fw,fh,36);x.clip();x.drawImage(fi,(W-fw)/2,fy,fw,fh);x.restore()}
  return await new Promise(r=>c.toBlob(r,"image/png"))}
async function drawFeed(link){const R=RESULT,{g,fin,after}=R;const W=1080,H=1350,c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d");
  try{await Promise.all(['64px "Rye"','64px "Lilita One"','600 40px "Mitr"'].map(f=>document.fonts.load(f)))}catch(e){}
  const [bg,masc,coin,badge]=await Promise.all([loadImg(AS[THEMES[themeFor(g)]]),loadImg(AS[MK("m_"+wantedPick(R))]),loadImg(AS.ic_coin),loadImg(AS["ic_r"+after.rank])]);
  x.fillStyle="#0D1B2A";x.fillRect(0,0,W,H);
  if(bg){const s2=Math.max(W/bg.width,H/bg.height);const bw=bg.width*s2,bh=bg.height*s2;x.drawImage(bg,(W-bw)/2,(H-bh)/2,bw,bh)}
  const ov=x.createLinearGradient(0,0,0,H);ov.addColorStop(0,"rgba(13,27,42,.25)");ov.addColorStop(.6,"rgba(13,27,42,.55)");ov.addColorStop(1,"rgba(13,27,42,.95)");x.fillStyle=ov;x.fillRect(0,0,W,H);
  const F=(w,sz,fam)=>`${w} ${sz}px ${fam||'"Lilita One", Mitr, sans-serif'}`;x.textAlign="center";x.textBaseline="alphabetic";
  // wooden sign
  x.save();x.translate(W/2,128);x.rotate(-.03);const wg=x.createLinearGradient(0,-70,0,70);wg.addColorStop(0,"#9A6233");wg.addColorStop(.55,"#7A4A22");wg.addColorStop(1,"#5A3416");x.fillStyle=wg;x.strokeStyle="#3A200C";x.lineWidth=8;x.beginPath();x.roundRect(-330,-78,660,156,22);x.fill();x.stroke();
  x.fillStyle="#F6C344";x.font=F("400",40);x.fillText("WHO AM I?",0,-22);x.lineJoin="round";x.lineWidth=10;x.strokeStyle="#3A200C";x.font=F("400",84);x.strokeText("GRAND LINE",0,52);x.fillStyle="#fff";x.fillText("GRAND LINE",0,52);x.restore();
  // wanted poster
  const fc=FRAMEC[P.cos.frame]||FRAMEC.classic,px=150,py=250,pw=W-300,ph=880;
  x.save();x.shadowColor="rgba(0,0,0,.55)";x.shadowBlur=40;x.shadowOffsetY=16;const pg=x.createRadialGradient(W/2,py+ph*.4,60,W/2,py+ph*.45,ph*.8);pg.addColorStop(0,fc[0]);pg.addColorStop(.6,fc[1]);pg.addColorStop(1,fc[2]);x.fillStyle=pg;x.fillRect(px,py,pw,ph);x.restore();
  x.strokeStyle=fc[3];x.lineWidth=8;x.strokeRect(px+4,py+4,pw-8,ph-8);x.strokeStyle="rgba(59,42,20,.35)";x.lineWidth=2;x.strokeRect(px+22,py+22,pw-44,ph-44);
  const ink="#3B2A14";x.fillStyle=ink;x.font=F("400",128,'"Rye", Mitr, serif');x.fillText("WANTED",W/2,py+150);
  const bx=W/2-190,by=py+185,bw2=380,bh2=300;x.fillStyle="rgba(255,248,226,.6)";x.fillRect(bx,by,bw2,bh2);x.strokeStyle=ink;x.lineWidth=6;x.strokeRect(bx,by,bw2,bh2);
  if(masc){const s3=Math.min((bw2-30)/masc.width,(bh2-30)/masc.height);x.drawImage(masc,W/2-masc.width*s3/2,by+bh2-6-masc.height*s3,masc.width*s3,masc.height*s3)}
  x.fillStyle=ink;x.font=F("600",58,'Mitr, sans-serif');x.fillText(cleanName(store.get("esqName",""))||"",W/2,by+bh2+80);
  const ttl=titleName(P.cos.title);if(ttl){x.fillStyle="#B71C1C";x.font=F("600",32,'Mitr, sans-serif');x.fillText(ttl,W/2,by+bh2+126)}
  const amt=fmtB(fin.bounty,true);let fs=104;x.font=F("400",fs);while(x.measureText(amt).width>pw-200&&fs>50){fs-=4;x.font=F("400",fs)}const tw=x.measureText(amt).width,cs=Math.round(fs*.8),tot=cs+16+tw,sx=W/2-tot/2;
  if(coin)x.drawImage(coin,sx,by+bh2+228-cs*.9,cs,cs);x.fillStyle=ink;x.textAlign="left";x.fillText(amt,sx+cs+16,by+bh2+228);x.textAlign="center";
  const n=fin.n||fin.ok;x.font=F("600",36,'Mitr, sans-serif');x.fillStyle="#6E5431";
  const modeTxt=(g.mode==="daily"?"DAILY BOUNTY":g.mode==="rush"?"BOUNTY RUSH":g.mode==="room"?"PIRATE BATTLE":g.mode==="weekly"?"WEEKLY WANTED":"STAGE "+g.stage)+(g.isl>=0?" · "+ISL[g.isl].en.toUpperCase():"");
  {let ms=36;while(x.measureText(modeTxt).width>pw-90&&ms>22){ms-=2;x.font=F("600",ms,'Mitr, sans-serif')}}x.fillText(modeTxt,W/2,by+bh2+290);x.font=F("600",36,'Mitr, sans-serif');
  x.fillText((g.mode==="rush"?`${fin.ok} ☠️`:`${fin.ok} / ${n}`)+`   ·   🔥 ${fin.bestStreak}`+(fin.better!=null?`   ·   Top ${100-fin.better}%`:""),W/2,by+bh2+340);
  if(badge)x.drawImage(badge,W/2+218,by+bh2-130,110,110);
  // dare + link
  x.fillStyle="#F6C344";x.font=F("400",62);x.lineWidth=8;x.strokeStyle="#3A200C";x.strokeText(L("cardDare"),W/2,1218);x.fillText(L("cardDare"),W/2,1218);
  let url=shareUrl(link);
  x.fillStyle="#A7D8FF";x.font=F("600",32,'Mitr, sans-serif');x.fillText(url.replace(/^https?:\/\//,""),W/2,1272);
  x.fillStyle="rgba(255,255,255,.55)";x.font=F("500",20,'Anuphan, sans-serif');x.fillText("Unofficial fan-made game · not affiliated with or endorsed by the original rights holders",W/2,1318);
  return await new Promise(r=>c.toBlob(r,"image/png"))}
const SITE="__SITE__",REALWEB=/^https?:$/.test(location.protocol)&&!/claude|anthropic|localhost|127\.0\.0\.1/.test(location.hostname);
const siteBase=()=>REALWEB?location.origin:SITE,GAMEURL=()=>siteBase()+"/games/grand-line"+(UI==="en"?"?lang=en":"");
function shareUrl(link){return link||(RESULT&&RESULT.g.mode==="room"&&RESULT.g.code?roomLink(RESULT.g.code):GAMEURL())}
let CARDMODE="feed",CARDTOK=0,CAPTION="",DL=null;try{window.claude&&window.claude.use&&window.claude.use("downloads").then(d=>{DL=d}).catch(()=>{})}catch(e){}
function shareData(link){const R=RESULT,{g,fin}=R,n=fin.n||fin.ok,u=shareUrl(link);
  const grid=g.mode==="rush"?"☠️".repeat(Math.min(fin.ok,15)):(fin.res||[]).map(r=>r.ok?"🟩":"🟥").join("");
  const d={name:cleanName(store.get("esqName",""))||"",b:fmtB(fin.bounty,true),m:g.mode==="journey"?g.label:g.mode==="room"?L("modeRoom"):g.label||islName(g.isl),grid,score:g.mode==="rush"?`${fin.ok} ☠️`:`${fin.ok}/${n}`,rank:rankName(R.after.rank),u};
  return {u,text:L("shareText2",d),short:L("shareX",d)}}
function cardFile(blob){const d=new Date(),p=k=>String(k).padStart(2,"0");return new File([blob],`beepbloom-grand-line_${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${CARDMODE==="story"?"_story":""}.png`,{type:"image/png"})}
const copyTxt=async(t,tip)=>{try{await navigator.clipboard.writeText(t);toast(tip||L("copied"),2600);return true}catch(e){toast(L("tipNoCopy"),2600);return false}};
// ---------- ท้าเพื่อน / ห้อง ----------
async function challengeFromRun(){const R=RESULT;if(!REMOTE){toast(L("roomOff"),3000);return}const host=await askName();if(!host)return;
  try{const room=await apiPost("/api/gl/rooms",{pid:pid(),host,sid:RESULT.g.sid,label:R.g.label});P.cnt.made++;checkAch({});saveP();track("challenge_created",{from:"result"});showRoomCreated(room)}catch(e){toast(errMsg(e),3000)}}
const roomLink=code=>siteBase()+"/g/"+code+(UI==="en"?"?lang=en":"");
__QR__
function showRoomCreated(room){remRoom(room.code,room.host);const link=roomLink(room.code);let qr="";try{qr=qrSVG(link)}catch(e){}
  const ov=overlay(`<div class="ph">${ICO("battle","")}<h2>${esc(L("roomMade"))}</h2></div><div class="small muted">${esc(room.label||islName(room.isl))} · ${room.n} 👤</div><div class="row" style="justify-content:center"><div class="code">${room.code.slice(0,3)}-${room.code.slice(3)}</div></div>
    ${qr?`<div class="row" style="justify-content:center"><div class="qr">${qr}</div></div>`:""}<div class="row"><button class="btn" id="rc-share" type="button">${esc(L("shareLink"))}</button><button class="btn ghost" id="rc-copy" type="button">${esc(L("copyLink"))}</button></div>
    ${room.top?"":`<button class="btn block" id="rc-play" type="button">${IMG("ic_battle","bi")}<span>${esc(L("playRoom"))}</span></button>`}<button class="btn ghost block" id="rc-close" type="button">✕</button>`);
  const text=L("shareText",room.top?fmtB(room.top.score,true):"",room.label||islName(room.isl),link);
  $("rc-copy").onclick=async()=>{try{await navigator.clipboard.writeText(link);toast(L("copied"))}catch(e){toast(link,4000)}};
  $("rc-share").onclick=async()=>{if(navigator.share){try{await navigator.share({text,url:link});return}catch(e){}}try{await navigator.clipboard.writeText(text);toast(L("copied"))}catch(e){toast(link,4000)}};
  const pl=$("rc-play");if(pl)pl.onclick=()=>{ov.close();startGame({mode:"room",code:room.code,isl:room.isl})};$("rc-close").onclick=()=>ov.close()}
function renderRoomHub(){show("room");setTimeout(recentRooms,0);const opts=[-1,...[...Array(NI).keys()].filter(i=>spoilOK(i))];
  $("v-room").innerHTML=`<button class="btn ghost" type="button" id="rm-back" style="align-self:flex-start">${esc(L("back"))}</button><div class="ph">${ICO("battle","")}<h2>${esc(L("roomH"))}</h2></div>
  <div class="glass card" style="display:flex;flex-direction:column;gap:10px"><h3>${esc(L("roomCreateH"))}</h3><p class="small muted" style="margin:0">${esc(L("roomCreateS"))}</p>
    <label class="small" for="rm-isl">${esc(L("roomIsl"))}</label><select id="rm-isl">${opts.map(i=>`<option value="${i}">${esc(i<0?L("mixed").replace(/^\S+\s/,""):islName(i))}</option>`).join("")}</select>
    <button class="btn" id="rm-make" type="button">${IMG("ic_battle","bi")}<span>${esc(L("roomCreate"))}</span></button><div class="msg" id="rm-msg"></div></div>
  <form class="glass card" id="rm-join" style="display:flex;flex-direction:column;gap:10px" autocomplete="off"><h3>🔑 ${esc(L("joinH"))}</h3><div class="joinrow"><input id="rm-code" type="text" maxlength="7" inputmode="text" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go" pattern="[A-Za-z2-9]{3}-?[A-Za-z2-9]{3}" placeholder="BEE-582" aria-label="${esc(L("roomCode"))}"><button class="btn" type="submit">${esc(L("joinBtn"))}</button></div><div class="msg" id="rm-jmsg"></div></form>
  ${REMOTE?"":`<p class="small muted">${esc(L("roomOff"))}</p>`}<p class="disc">${esc(L("disclaimer"))}</p>`;
  $("rm-back").onclick=()=>go("home");
  $("rm-make").onclick=async()=>{if(!REMOTE){$("rm-msg").textContent=L("roomOff");return}const host=await askName();if(!host)return;try{const room=await apiPost("/api/gl/rooms",{pid:pid(),host,isl:+$("rm-isl").value,sp:spMax()});P.cnt.made++;checkAch({});saveP();track("challenge_created",{from:"hub"});showRoomCreated(room)}catch(e){$("rm-msg").textContent=errMsg(e)}};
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
async function openRoom(code){roomHash(code);if(!REMOTE){toast(L("roomOff"));return}show("room");$("v-room").innerHTML=`<div class="empty">${IMG("m_think","")}…</div>`;let room;
  try{room=await apiGet("/api/gl/rooms/"+code);remRoom(room.code||code,room.host)}catch(e){if(e&&e.status===404)forgetRoom(code);$("v-room").innerHTML=`<div class="glass empty">${IMG("m_think","")}<b>${esc(errMsg(e))}</b><button class="btn" id="ro-h" type="button">${esc(L("home"))}</button></div>`;$("ro-h").onclick=()=>go("home");return}
  $("v-room").innerHTML=`<div class="paper wanted f-night"><span class="tag" lang="en" style="font-size:clamp(28px,8vw,40px)">PIRATE BATTLE</span><div class="photo" style="width:min(170px,46%)">${IMG("m_fight","")}</div><h2 style="margin-top:6px;color:var(--ink)">${esc(L("challenged",room.host))}</h2><div class="small muted">${esc(room.label||islName(room.isl))} · ${room.n} 👤 · ${esc(L("roomPlayers",room.players))}</div>
    ${room.top?`<div class="small" style="margin-top:12px">${esc(L("roomTop"))}</div><div class="pl">${esc(room.top.name)}</div><div class="amt">${ICO("coin")}${fmtB(room.top.score,true)}</div>`:""}<p class="muted">${esc(L("canBeat"))}</p>
    <button class="btn xl block" id="ro-acc" type="button">${IMG("ic_battle","bi")}<span>${esc(L("accept"))}</span></button></div><div id="ro-board"></div><p class="disc">${esc(L("disclaimer"))}</p>`;
  $("ro-acc").onclick=()=>{track("challenge_accepted");startGame({mode:"room",code,isl:room.isl})};showRoomBoard(code,false)}
async function showRoomBoard(code,inResult){if(!REMOTE||!code)return;let j;try{j=await apiGet(`/api/gl/rooms/${code}/scores?pid=${pid()}`)}catch(e){return}
  const list=j.list||[];if(!list.length)return;const md=["🥇","🥈","🥉"];const top=list[0],second=list[1];
  const html=`<div class="glass card" id="rbd"><div class="between" style="margin-bottom:10px"><h3>${esc(L("roomBoard"))}</h3><span class="chip">● ${esc(L("roomLive"))}</span></div><ol class="lb">${list.map((p,k)=>`<li class="${p.me?"me":""}"><span class="rk" ${p.flag?`title="${esc(L("flag"))}"`:""}>${p.flag?"🚩":k<3?md[k]:k+1}</span><span class="nm">${esc(p.name)}${p.me?` · ${esc(L("you"))}`:""}<small>${p.ok}/${j.n}</small></span><span class="sc">${fmtB(p.score)}</span></li>`).join("")}</ol>
    ${second&&!top.flag&&!second.flag&&top.score>second.score?`<p class="small" style="margin:10px 0 0;color:var(--gold)">${esc(L("winsBy",top.name,fmtB(top.score-second.score,true)))}</p>`:""}
    ${inResult?`<div class="row" style="margin-top:10px"><button class="btn ghost" id="rb-other" type="button">${esc(L("challengeOther"))}</button></div>`:""}</div>`;
  const slot=inResult&&window.BBResult&&BBResult.active?BBResult.active.slot("rank"):null;
  if(inResult){if(!slot)return;const me=list.find(p=>p.me),tie=second&&top.score===second.score;
    slot.innerHTML=`<ol class="lb">${list.slice(0,3).map((p,k)=>`<li class="${p.me?"me":""}"><span class="rk">${p.flag?"🚩":md[k]}</span><span class="nm">${esc(p.name)}${p.me?` · ${esc(L("you"))}`:""}<small>${p.ok}/${j.n}</small></span><span class="sc">${fmtB(p.score)}</span></li>`).join("")}</ol>
      <p class="small" style="margin:10px 0 0;color:var(--gold);font-weight:600">${second?esc(tie?L("rsTie"):L("winsBy",top.name,fmtB(top.score-second.score,true))):esc(L("rsWaiting"))}</p>`;
    const h=document.getElementById("bbr-h1");if(h&&me&&second)h.textContent=tie&&me.score===top.score?L("rsTie"):me===top?L("rsWin"):L("rsLose");
    startRoomPoll(code,inResult);return}
  const host=$("ro-board");if(!host)return;const prev=document.getElementById("rbd");if(prev)prev.remove();if(list.some(p=>p.me)){const ac=$("ro-acc");if(ac)ac.outerHTML=`<p class="small" style="margin:12px 0 0;color:var(--gold)">${esc(L("e").played)}</p>`}const d=document.createElement("div");d.innerHTML=html;host.appendChild(d.firstChild);
  const o=$("rb-other");if(o)o.onclick=()=>showRoomCreated({code,isl:RESULT.g.isl,n:j.n,top:{score:list[0].score},label:RESULT.g.label});
  startRoomPoll(code,inResult)}
let RPOLL=null;
function stopRoomPoll(){if(RPOLL){clearInterval(RPOLL.t);RPOLL=null}}
function startRoomPoll(code,inResult){if(RPOLL&&RPOLL.code===code)return;stopRoomPoll();const v=VIEW;RPOLL={code,t:setInterval(()=>{if(VIEW!==v||document.hidden)return;showRoomBoard(code,inResult)},15000)}}
async function rematch(g){if(!REMOTE){toast(L("roomOff"),3000);return}const host=await askName();if(!host)return;
  try{const room=await apiPost("/api/gl/rooms",{pid:pid(),host,isl:g.isl,sp:spMax()});P.cnt.made++;saveP();track("challenge_created",{from:"rematch"});showRoomCreated(room)}catch(e){toast(errMsg(e),3000)}}
// ---------- คอลเลกชัน / อันดับ / ความสำเร็จ / ตั้งค่า ----------
function renderColl(){show("coll");const groups=[...Array(NI).keys()];
  $("v-coll").innerHTML=`<div class="ph">${ICO("coll","")}<div><h2>${esc(L("collH"))}</h2><p class="small muted" style="margin:4px 0 0">${esc(L("collS",collCount(),NCH))}</p></div></div>
  ${groups.map(i=>{const chs=GLMETA.chars.map((c,ci)=>c.isl===i?ci:-1).filter(x=>x>=0);if(!chs.length)return "";const got=chs.filter(ci=>P.coll[ci]).length,sp=!spoilOK(i);
    return `<div class="grp"><div class="between"><div class="gh">${islArt(i)}<span class="plank">${esc(islName(i))}</span></div><span class="chip"><b>${got}</b>/${chs.length}</span></div><div class="grid-c">${chs.map(ci=>charCard(ci,{lock:!P.coll[ci],spoil:sp})).join("")}</div></div>`}).join("")}`;
}
let BTAB="today";
async function renderBoard(){show("board");$("v-board").innerHTML=`<div class="ph">${ICO("board","")}<div><h2>${esc(L("boardH"))}</h2><p class="small muted" style="margin:4px 0 0">${esc(L("boardS"))}</p></div></div>
  <div class="tabs" role="tablist"><button role="tab" id="b-today" aria-selected="${BTAB==="today"}">${esc(L("today"))}</button><button role="tab" id="b-week" aria-selected="${BTAB==="week"}">${esc(L("week"))}</button><button role="tab" id="b-all" aria-selected="${BTAB==="all"}">${esc(L("allTime"))}</button></div><div id="b-list"><div class="empty">…</div></div><div class="small muted" id="b-me"></div>`;
  $("b-today").onclick=()=>{BTAB="today";renderBoard()};$("b-week").onclick=()=>{BTAB="week";renderBoard()};$("b-all").onclick=()=>{BTAB="all";renderBoard()};
  const el=$("b-list");if(!REMOTE){el.innerHTML=`<div class="glass empty">${IMG("m_think","")}${esc(L("boardOff"))}</div>`;return}
  let j;try{j=await apiGet(`/api/gl/board?type=${BTAB}&pid=${pid()}`)}catch(e){el.innerHTML=`<div class="glass empty">${IMG("m_think","")}${esc(errMsg(e))}</div>`;return}
  if(!j.list.length){el.innerHTML=`<div class="glass empty">${IMG("m_think","")}${esc(BTAB==="all"?L("allEmpty"):L("boardEmpty"))}</div>${BTAB==="all"&&window.BBAuth&&BBAuth.state==="guest"?`<button class="btn blue block" id="b-sign" type="button">${esc(L("allJoin"))}</button>`:""}`;const bs=$("b-sign");if(bs)bs.onclick=()=>BBAuth.promptSave("board",true);return}
  const md=["🥇","🥈","🥉"];let r=0;el.innerHTML=`<ol class="lb">${j.list.map(p=>{const pod=!p.flag;const lab=p.flag?"🚩":r<3?md[r]:r+1;r++;return `<li class="${p.me?"me":""}"><span class="rk" ${p.flag?`title="${esc(L("flag"))}"`:""}>${lab}</span><span class="nm">${p.avatar?`<span data-av style="font-family:var(--emoji)">${esc(p.avatar)}</span> `:""}${esc(p.name)}${p.me?` · ${esc(L("you"))}`:""}<small>${BTAB==="all"?esc(rankName(p.rank||0)):BTAB==="week"?esc(L("days",p.days)):p.ok+"/"+CFG.DAILY_N}</small></span><span class="sc">${fmtB(p.score)}</span></li>`}).join("")}</ol>`;
  if(j.me&&!j.list.slice(0,50).some(p=>p.me))$("b-me").textContent=L("mine",j.me.rank,j.total)}
function renderAch(){show("ach");const got=Object.keys(P.ach).length;$("v-ach").innerHTML=`<div class="ph">${ICO("ach","")}<div><h2>${esc(L("achH"))}</h2><p class="small muted" style="margin:4px 0 0">${esc(L("achS",got,ACH.length))}</p></div></div>
  <div class="achs">${ACH.map(([id,e])=>`<div class="ach ${P.ach[id]?"":"off"}"><span class="e">${achIcon(e)}</span><b>${esc(achName(id)[0])}</b><small>${esc(achName(id)[1])}</small></div>`).join("")}</div>`}
const FRAMES=[["classic",0],["sunset",60],["night",180],["gold",450],["boss",900]];
const TITLES=[0,40,150,350,800];
const titleName=k=>(L("titles")[k]||"");
function unlockedCos(){const b=P.bloom||0;return [...FRAMES.filter(f=>b>=f[1]&&f[1]>0).map(f=>"f:"+f[0]),...TITLES.map((t,k)=>b>=t&&t>0?"t:"+k:null).filter(Boolean)]}
const cosLabel=x=>x.startsWith("f:")?L("frames")[x.slice(2)]:titleName(+x.slice(2));
function renderLocker(){show("locker");const b=P.bloom||0;
  $("v-locker").innerHTML=`<button class="btn ghost" type="button" id="l-back" style="align-self:flex-start">${esc(L("back"))}</button><div class="ph">${ICO("bloom","")}<div><h2>${esc(L("lockerH"))}</h2><p class="small muted" style="margin:4px 0 0">${esc(L("lockerS"))}</p></div></div>
  <div class="glass bloomc">${ICO("bloom","")}<div style="flex:1"><div class="v">${b.toLocaleString("en-US")}</div><div class="small muted">${esc(L("bloomTotal"))}</div></div></div>
  <div class="glass card" style="display:flex;flex-direction:column;gap:10px"><h3>${esc(L("frameH"))}</h3><div class="items">${FRAMES.map(([k,need])=>{const ok=b>=need;return `<button type="button" class="item ${ok?"":"lockd"}" data-f="${k}" aria-pressed="${P.cos.frame===k}" ${ok?"":'aria-disabled="true"'}><span class="sw f-${k}" lang="en">WANTED</span><b>${esc(L("frames")[k])}</b><small>${ok?esc(P.cos.frame===k?L("equipped"):L("tapEquip")):"🔒 "+esc(L("needBloom",need))}</small></button>`}).join("")}</div></div>
  <div class="glass card" style="display:flex;flex-direction:column;gap:10px"><h3>${esc(L("titleH"))}</h3><div class="items">${TITLES.map((need,k)=>{const ok=b>=need;return `<button type="button" class="item ${ok?"":"lockd"}" data-t="${k}" aria-pressed="${P.cos.title===k}" ${ok?"":'aria-disabled="true"'}><b>${esc(titleName(k))}</b><small>${ok?esc(P.cos.title===k?L("equipped"):L("tapEquip")):"🔒 "+esc(L("needBloom",need))}</small></button>`}).join("")}</div></div>
  <p class="small muted">${esc(L("bloomHow"))}</p><p class="disc">${esc(L("disclaimer"))}</p>`;
  $("l-back").onclick=()=>go("home");
  $("v-locker").querySelectorAll(".item").forEach(el=>el.onclick=()=>{if(el.classList.contains("lockd")){toast(el.querySelector("small").textContent);return}if(el.dataset.f)P.cos.frame=el.dataset.f;else P.cos.title=+el.dataset.t;saveP();Sound.play("click");track("cosmetic_equip",{f:el.dataset.f,t:el.dataset.t});renderLocker()})}
function spoilerHTML(){return `<div class="opt" role="radiogroup" aria-label="${esc(L("spH"))}">${L("spOpts").map((o,k)=>`<button type="button" role="radio" class="optbtn" data-k="${k}" aria-pressed="${P.set.sp===k}" aria-checked="${P.set.sp===k}">${k<6?islArt([0,1,7,10,13,14][k]):'<span class="e">🏁</span>'}<span><b>${esc(o[0])}</b>${o[1]?`<small>${esc(o[1])}</small>`:""}</span></button>`).join("")}</div>`}
function bindSpoiler(root,after){root.querySelectorAll(".optbtn[data-k]").forEach(b=>b.onclick=()=>{P.set.sp=+b.dataset.k;saveP();root.querySelectorAll(".optbtn[data-k]").forEach(x=>{const on=x===b;x.setAttribute("aria-pressed",on);x.setAttribute("aria-checked",on)});after&&after()})}
function renderSettings(){show("settings");$("v-settings").innerHTML=`<button class="btn ghost" type="button" id="s-back" style="align-self:flex-start">${esc(L("back"))}</button><div class="ph">${ICO("settings","")}<h2>${esc(L("setH"))}</h2></div>
  <div class="glass card" style="display:flex;flex-direction:column;gap:10px"><h3>${esc(L("spH"))}</h3><p class="small muted" style="margin:0">${esc(L("spS"))}</p>${spoilerHTML()}</div>
  <label class="switch"><span><b>${esc(L("hardH"))}</b><br><small class="muted">${esc(L("hardS"))}</small></span><input type="checkbox" id="s-hard" ${P.set.hard?"checked":""}></label>
  <label class="switch"><span><b>🎵 ${UI==="th"?"เพลงประกอบตอนเล่น":"In-game music"}</b><br><small class="muted">${UI==="th"?"ดนตรีเร้าใจระหว่างเล่น และเร่งจังหวะเมื่อเวลาใกล้หมด (ปิดเสียงทั้งหมดได้ที่ปุ่มลำโพง)":"Upbeat music while you play that speeds up when time runs low. The speaker button mutes everything."}</small></span><input type="checkbox" id="s-music" ${window.BBMusic&&BBMusic.on?"checked":""}></label>
  <button class="btn ghost" type="button" data-bbsave>💾 ${UI==="th"?"ย้ายเซฟไปเครื่องอื่น (สร้าง/ใส่รหัส)":"Move save to another device (code)"}</button><button class="btn ghost" id="s-tut" type="button">${esc(L("tutAgain"))}</button><button class="btn ghost" id="s-reset" type="button" style="color:var(--bad)">${esc(L("resetH"))}</button>
  <p class="small muted">${esc(L("privacyNote"))} · <a href="${LINKS.privacy}">${UI==="th"?"ความเป็นส่วนตัว":"Privacy"}</a> · <a href="${LINKS.terms}">${UI==="th"?"ข้อกำหนดการใช้งาน":"Terms"}</a></p><p class="disc">${esc(L("disclaimer"))}</p>`;
  $("s-back").onclick=()=>go("home");bindSpoiler($("v-settings"));$("s-hard").onchange=e=>{P.set.hard=e.target.checked;saveP()};const sm=$("s-music");if(sm)sm.onchange=e=>{window.BBMusic&&BBMusic.setOn(e.target.checked)};$("s-tut").onclick=()=>tutorial(true);
  $("s-reset").onclick=()=>{if(!confirm(L("resetAsk")))return;const keep={sp:P.set.sp,tut:true,hard:P.set.hard};P=freshProg();P.set=keep;MEM={};saveP();saveM();toast(L("resetDone"));renderSettings()}}
// ---------- สอนเล่น (ครั้งแรกเท่านั้น 3 ขั้น) + เลือกช่วงเรื่อง ----------
function tutorial(force){if(P.set.tut&&!force){if(P.set.sp==null)askSpoiler();return}let k=0;const steps=L("tut");
  const draw=()=>{const s=steps[k];ov.el.innerHTML=`<div class="tstep">${IMG("m_"+["think","idea","voyage"][k],"")}<h2>${esc(s[1])}</h2><p class="muted" style="margin:0">${esc(s[2])}</p></div><div class="sdots">${steps.map((_,i)=>`<i class="${i===k?"on":""}"></i>`).join("")}</div>
    <button class="btn gold block" id="t-next" type="button">${esc(k<steps.length-1?L("tutNext"):L("tutGo"))}</button>${k<steps.length-1?`<button class="btn ghost block" id="t-skip" type="button">${esc(L("tutSkip"))}</button>`:""}`;
    $("t-next").onclick=()=>{if(k<steps.length-1){k++;draw()}else done()};const sk=$("t-skip");if(sk)sk.onclick=done;$("t-next").focus()};
  const done=()=>{P.set.tut=true;saveP();ov.close()};const ov=overlay("",()=>{P.set.tut=true;saveP();if(P.set.sp==null)askSpoiler()});draw()}
function askSpoiler(){const ov=overlay(`<h2>${esc(L("spH"))}</h2><p class="small muted" style="margin:0">${esc(L("spS"))}</p>${spoilerHTML()}`,()=>{if(P.set.sp==null){P.set.sp=6;saveP()}if(VIEW==="home")renderHome()});bindSpoiler(ov.el,()=>setTimeout(()=>ov.close(),180))}
// ---------- ภาษา / เสียง ----------
function applyLang(){document.documentElement.lang=UI;document.querySelectorAll("[data-i]").forEach(el=>{const v=L(el.dataset.i);if(typeof v==="string")el.textContent=v});
  document.querySelectorAll(".lang button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.lg===UI)));sndUI()}
function sndUI(){const b=$("snd");b.textContent=Sound.on?"🔊":"🔇";b.setAttribute("aria-pressed",String(Sound.on));b.setAttribute("aria-label",Sound.on?"Sound on":"Sound off")}
document.querySelectorAll(".lang button").forEach(b=>b.onclick=()=>{UI=b.dataset.lg;store.set("esqLang",UI);applyLang();if(VIEW==="play"&&GAME&&GAME.q){GAME.label=modeLabel(GAME);if(GAME.fb){/* คงหน้าผลไว้ */}else renderQ(false)}else if(VIEW==="result")renderResult();else route()});
$("snd").onclick=()=>{Sound.toggle();sndUI()};
$("gear").innerHTML=ICO("settings","");$("gear").onclick=()=>go("settings");
document.querySelectorAll("#dock button").forEach(b=>{b.querySelector(".di").innerHTML=ICO(b.querySelector(".di").dataset.ic,"");b.onclick=()=>{Sound.play("click");go(b.dataset.go)}});
// ---------- บัญชี (ไม่บังคับ) ----------
window.BB_GL_CHARIDS=GLMETA.chars.map(c=>c.id);
// อีกแท็บบันทึกความคืบหน้า → โหลดใหม่ (กันแท็บนี้เขียนทับ)
window.addEventListener("storage",e=>{if(e.key===PKEY||e.key===MKEY){P=loadP();MEM=store.get(MKEY,{})}});
window.addEventListener("beepbloom:synced",()=>{P=loadP();MEM=store.get(MKEY,{});
  if(!GAME||!GAME.active){if(VIEW==="result")return;route()}});
// ---------- เริ่ม ----------
applyLang();
{const q=new URLSearchParams(location.search),code=(q.get("room")||"").toUpperCase().replace(/[^A-Z0-9]/g,"");
  if(code.length===6){history.replaceState(null,"",location.pathname+"#/room/"+code);openRoom(code)}else{if(location.hash==="#/result"||location.hash==="#/play")history.replaceState(null,"",location.pathname+location.search);route()}
  if(!P.set.tut||P.set.sp==null)setTimeout(()=>tutorial(false),300)}
