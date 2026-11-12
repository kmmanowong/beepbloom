// ===================== THAI QUIZ · game page =====================
const REMOTE=__REMOTE__, TQDATA=__TQDATA__, TQMETA=__TQMETA__, VOCABURL="__TQVOCAB__";
const LINKS={home:"__LINK_HOME__",privacy:"__LINK_PRIVACY__",terms:"__LINK_TERMS__"}, MASCOT="__MARK192__", MASC=__TQMASC__, COVER="__TQCOVER__";
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const store={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
const PKEY="tqProg",MKEY="tqMem";
// ---------- UI language: en · zh · ja · ko (meanings follow it) ----------
const UILS=["en","zh","ja","ko"],LI={en:0,zh:1,ja:2,ko:3},LGN={en:"EN",zh:"中文",ja:"日本語",ko:"한국어"},LGS={en:"EN",zh:"中",ja:"日",ko:"한"},HTMLLANG={en:"en",zh:"zh-Hans",ja:"ja",ko:"ko"};
// ?lang=: the site's language boot script rewrites zh/ja/ko to th/en before this runs, so also read the URL the page was requested with
function urlLangParam(){const get=u=>{try{return (new URL(u,location.href).searchParams.get("lang")||"").toLowerCase().slice(0,2)}catch(e){return ""}};try{const e=performance.getEntriesByType("navigation")[0];if(e&&e.name)return get(e.name)}catch(e){}return get(location.href)}
const URLUI=urlLangParam();
function pickUI(){const q=URLUI;if(UILS.includes(q))return q;
  const s=((store.get(PKEY,{})||{}).set||{}).ui;if(UILS.includes(s))return s;
  const n=String(navigator.language||(navigator.languages&&navigator.languages[0])||"").toLowerCase().slice(0,2);return UILS.includes(n)?n:"en"}
let UI=pickUI();
const L=(k,...a)=>{const v=(I18N[UI]||I18N.en)[k]??I18N.en[k];return typeof v==="function"?v(...a):v};
const fmt=n=>Math.round(n||0).toLocaleString("en-US");
const reduced=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
const mean=m=>Array.isArray(m)?(m[LI[UI]]||m[0]||""):String(m||"");                    // [en, zh, ja, ko] → UI language
const mean2=m=>UI!=="en"&&Array.isArray(m)&&m[0]&&m[0]!==mean(m)?m[0]:"";               // English as a second line
const exMean=ex=>ex?(ex[2+LI[UI]]||ex[2]||""):"";                                       // ex = [thai, roman, en, zh, ja, ko]
// levels: 0 = Thai alphabet · 1–5 = vocabulary · only levels with data are playable
const ALL_LV=[0,1,2,3,4,5],LVS=(()=>{const a=ALL_LV.filter(l=>((TQMETA.n||{})[l]||0)>0);return a.length?a:[0]})(),TQVER=TQMETA.ver,lvT=l=>l?"L"+l:"กขค";
const PTL=LVS.filter(l=>l>0);
const lvOfId=id=>{for(const l of LVS){const r=(TQMETA.ids||{})[l];if(r&&id>=r[0]&&id<=r[1])return l}return -1};
// ---------- Thai script / romanization ----------
const TH=(s,c)=>`<span class="th${c?" "+c:""}" lang="th">${esc(s)}</span>`;
const romOn=lv=>P.set.read==="on"||(P.set.read!=="off"&&lv<=2);
const romHTML=(r,cls)=>r?`<span class="trd${cls?" "+cls:""}"><span class="rom">${esc(r)}</span></span>`:"";
const rdHTML=(r,lv,cls)=>romOn(lv)?romHTML(r,cls):"";
const topicKey=t=>t||"";
const topicName=t=>(L("topics")||{})[t]||t;
const toneNames=r=>{try{return window.TqRom?TqRom.tones(r).map(t=>L("toneName")[t]).join(" · "):""}catch(e){return ""}};
const soundTxt=(s,fin)=>!s||s==="-"?L("noneS"):fin?"-"+s:s+"-";
function unitName(lv,u){if(lv===0)return (L("unit0")||[])[u-1]||"";if(!G)return "";const ws=G.unitsOf(lv)[u-1]||[];return [...new Set(ws.map(i=>topicKey(G.W[i].topic)).filter(Boolean))].slice(0,3).map(topicName).join(" · ")}
// ---------- dates (Thailand time, same as the server) ----------
const dayKeyTH=(ms=Date.now())=>new Date(ms+7*36e5).toISOString().slice(0,10);
const dayIdx=day=>Math.floor(Date.parse(day+"T00:00:00Z")/864e5);
const nextMidnightTH=()=>{const d=new Date(Date.now()+7*36e5);return Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()+1)-7*36e5};
function untilMidnightTH(){const s=Math.max(0,nextMidnightTH()-Date.now())/1000;return L("countdown",Math.floor(s/3600),Math.floor(s%3600/60))}
const track=(name,props={})=>{try{window.dispatchEvent(new CustomEvent("beepbloom:analytics",{detail:{game:"thai-quiz",name,...props,t:Date.now()}}))}catch(e){}};
// ---------- sound effects (synthesized) ----------
const Sound=(()=>{let on=store.get("esqSound",true)!==false,ctx=null;
  const ensure=()=>{if(!ctx){try{ctx=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return null}}if(ctx.state==="suspended")ctx.resume();return ctx};
  function tone(f,d,type,vol,when,slide){const c=ensure();if(!c)return;const t0=c.currentTime+(when||0),o=c.createOscillator(),g=c.createGain();o.type=type||"sine";o.frequency.setValueAtTime(f,t0);
    if(slide)o.frequency.exponentialRampToValueAtTime(slide,t0+d);g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(vol||.07,t0+.01);g.gain.exponentialRampToValueAtTime(.0001,t0+d);o.connect(g).connect(c.destination);o.start(t0);o.stop(t0+d+.02)}
  const fx={click:()=>tone(660,.05,"triangle",.035),hint:()=>tone(520,.12,"sine",.05,0,760),correct:()=>{tone(784,.09,"triangle");tone(1175,.15,"triangle",.06,.08)},wrong:()=>tone(220,.22,"sawtooth",.04,0,150),
    combo:()=>[880,1109,1319].forEach((f,i)=>tone(f,.1,"triangle",.05,i*.06)),rank:()=>[523,659,784,1047,1319].forEach((f,i)=>tone(f,.16,"triangle",.06,i*.09)),
    tick:()=>tone(1200,.03,"square",.02),win:()=>[523,659,784,1047].forEach((f,i)=>tone(f,.18,"triangle",.06,i*.11))};
  return {get on(){return on},toggle(){on=!on;store.set("esqSound",on);if(on){ensure();fx.click()}return on},play(k){if(on&&fx[k])try{fx[k]()}catch(e){}},unlock(){if(on)ensure()}}})();
// ---------- Thai speech (device th-TH voice) · no Thai voice = hide listen buttons ----------
const Voice=(()=>{const ok="speechSynthesis" in window&&typeof SpeechSynthesisUtterance!=="undefined";let th=null;
  const pick=()=>{try{const vs=speechSynthesis.getVoices();th=vs.find(v=>/^th([-_]|$)/i.test(v.lang))||vs.find(v=>/thai|ไทย/i.test(v.name))||null}catch(e){}};
  if(ok){pick();try{speechSynthesis.addEventListener("voiceschanged",pick)}catch(e){}}
  return {get ok(){return ok},get has(){return ok&&!!th},say(t,btn){if(!ok||!t)return;try{speechSynthesis.cancel();document.querySelectorAll(".say.on").forEach(x=>x.classList.remove("on"));const u=new SpeechSynthesisUtterance(t);u.lang="th-TH";u.rate=.8;if(th)u.voice=th;
    if(btn){btn.classList.add("on");const off=()=>btn.classList.remove("on");u.onend=off;u.onerror=off;setTimeout(off,8000)}speechSynthesis.speak(u)}catch(e){}}}})();
const sayBtn=(t,label)=>Voice.has&&P.set.voice!==false&&t?`<button type="button" class="say" data-say="${esc(t)}" aria-label="${esc(L("listen")+(label?" · "+label:""))}">🔊</button>`:"";
const sayW=x=>x&&x.g!=="mark"?sayBtn(x.w,x.r||x.w):"";   // tone marks alone cannot be spoken
function bindSay(root){(root||document).querySelectorAll("[data-say]").forEach(b=>b.onclick=e=>{e.stopPropagation();Voice.say(b.dataset.say,b);track("tts_play")})}
// ---------- player (name/device id shared with other Beepbloom games) ----------
const randHex=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>b.toString(16).padStart(2,"0")).join("");
function pid(){let p=store.get("esqPid","");if(!/^[a-f0-9]{24}$/.test(p)){p=randHex(12);store.set("esqPid",p)}return p}
const cleanName=s=>[...String(s||"").replace(/[\u0000-\u001f<>]/g,"").replace(/\s+/g," ").trim()].slice(0,20).join("");
__NAMES__
function funnyName(){for(let k=0;k<30;k++){const a=ANIMALS[Math.floor(Math.random()*ANIMALS.length)],d=ADJS[Math.floor(Math.random()*ADJS.length)],n=d[1]+" "+a[1];if([...n].length<=20)return n}return "Word Hunter"}
const myName=()=>{const a=window.BBAuth&&BBAuth.state==="authenticated"&&BBAuth.user&&BBAuth.user.user&&BBAuth.user.user.nickname;return a||cleanName(store.get("esqName",""))};
// ---------- word data: embedded in preview · separate cacheable file on the live site ----------
let G=TQDATA?makeTQCore(TQDATA):null,GLOAD=null;
function core(){if(G)return Promise.resolve(G);if(!GLOAD)GLOAD=fetch(VOCABURL,{cache:"force-cache"}).then(r=>{if(!r.ok)throw {code:"net"};return r.json()}).then(d=>{G=makeTQCore(d);return G}).catch(e=>{GLOAD=null;throw e&&e.code?e:{code:"net"}});return GLOAD}
// ---------- persistent progress ----------
function freshProg(){return {v:1,pts:0,runs:0,daily:{},streak:{last:null,count:0,best:0},best:{speed:{}},units:{},pb:{},cnt:{nohint:0,fast:0,perfect:0,made:0},ach:{},set:{lv:null,read:"auto",voice:true,tut:false,types:[],ui:null}}}
function loadP(){const f=freshProg(),p=Object.assign(f,store.get(PKEY,{}));for(const k of ["set","cnt","streak","best"])p[k]=Object.assign(freshProg()[k],p[k]||{});if(!p.best.speed)p.best.speed={};if(!Array.isArray(p.set.types))p.set.types=[];if(!["auto","on","off"].includes(p.set.read))p.set.read="auto";return p}
let P=loadP(),MEM=store.get(MKEY,{});   // MEM: id → [seen, correct, wrong, last day, avg time×10, best time×10, hints used, last correct]
const saveP=()=>store.set(PKEY,P),saveM=()=>store.set(MKEY,MEM);
const LV=()=>LVS.includes(P.set.lv)?P.set.lv:LVS[0];
const stOf=id=>{const m=MEM[id];if(!m)return 0;return m[7]===1&&m[1]>=2&&m[1]>m[2]?2:1};   // 0 new · 1 learning · 2 learned
function lvStats(l){const r=(TQMETA.ids||{})[l],n=(TQMETA.n||{})[l]||0;let seen=0,mast=0;if(r)for(const k in MEM){const id=+k;if(id>=r[0]&&id<=r[1]){seen++;if(stOf(id)===2)mast++}}return {seen,mast,n,pct:n?100*mast/n:0}}
const mastAll=()=>{let n=0;for(const k in MEM)if(stOf(+k)===2)n++;return n};
function wrongIds(l){const out=[];for(const k in MEM){const m=MEM[k],id=+k;if(m[7]===0&&(l==null||lvOfId(id)===l))out.push([id,m[3]])}return out.sort((a,b)=>b[1]-a[1]).map(x=>x[0])}
function memAdd(r){const m=MEM[r.id]||[0,0,0,0,0,0,0,0];m[0]++;if(r.ok)m[1]++;else m[2]++;m[3]=dayIdx(dayKeyTH());const t10=Math.round(r.t*10);
  m[4]=m[0]>1?Math.round((m[4]*(m[0]-1)+t10)/m[0]):t10;if(r.ok)m[5]=m[5]?Math.min(m[5],t10):t10;if(r.hint)m[6]++;m[7]=r.ok?1:0;MEM[r.id]=m}
const RANK_AT=[0,3e3,12e3,35e3,9e4,2e5,45e4];
const rankOf=b=>RANK_AT.reduce((r,v,i)=>b>=v?i:r,0);
const rankName=r=>L("ranks")[r];
const nUnits=l=>{if(TQMETA.u&&TQMETA.u[l]!=null)return TQMETA.u[l];const n=(TQMETA.n||{})[l]||0,f=Math.floor(n/20),r=n%20;return r===0?f:(r<10&&f>0?f:f+1)};
const ustars=(l,u)=>((P.units[l]||{})[u])||0;
const unitOpen=(l,u)=>u===1||ustars(l,u-1)>0;
function nextUnit(l,N){for(let u=1;u<=N;u++)if(!ustars(l,u))return u;return N}
function unitsDone(l){let n=0;for(const k in (P.units[l]||{}))if(P.units[l][k]>0)n++;return n}
function streakNow(){const s=P.streak;if(!s.last)return 0;const d=dayIdx(dayKeyTH())-dayIdx(s.last);return d<=1?s.count:0}
function histPayload(){if(!G)return {};const seen=new Set(),wrong=new Set();for(const k in MEM){const i=G.byId.get(+k);if(i==null)continue;seen.add(i);if(MEM[k][7]===0)wrong.add(i)}return {seen:G.setToBits(seen),wrong:G.setToBits(wrong),ver:TQVER}}
// ---------- engines: Local (preview) / Remote (live site), same interface ----------
function LocalEngine(){let st=null,fin=null;const now=()=>Date.now();
  return {kind:"local",async start(o){await core();const day=dayKeyTH(),h=histPayload(),hist={seen:G.bitsToSet(h.seen),wrong:G.bitsToSet(h.wrong)},seed=Date.now()>>>0,lv=o.lv??LV();
      if(o.mode==="daily"){st=G.newState({mode:"daily",qs:G.dailySet(day,lv,TQVER),day,lv,seed});st.official=!P.daily[day+":"+lv]}
      else if(o.mode==="unit")st=G.newState({mode:"unit",qs:G.unitSet(lv,o.unit,seed,hist),lv,unit:o.unit,seed});
      else if(o.mode==="speed")st=G.newState({mode:"speed",lv,types:o.types&&o.types.length?o.types:null,seed,histBits:h});
      else if(o.mode==="review")st=G.newState({mode:"review",qs:G.reviewSet(o.ids||[],seed),lv,seed});
      else if(o.mode==="classic")st=G.newState({mode:"classic",qs:G.pickSet({lv,seed,types:o.types&&o.types.length?o.types:null,hist}),lv,types:o.types,seed});
      else throw {code:"room_local"};
      if(st.mode!=="speed"&&st.qs.length<3)throw {code:"few"};
      return {sid:"local",mode:st.mode,n:st.mode==="speed"?null:st.qs.length,lv:st.lv,unit:st.unit,official:st.official,day:st.day}},
    async next(){const r=G.next(st,now());if(r.err==="finished"){fin=fin||G.final(st);if(st.mode==="daily")fin.official=st.official;return {final:fin}}if(r.err)throw {code:r.err};return r},
    async hint(){const r=G.hint(st,now());if(r.err)throw {code:r.err};return r},
    async answer(a){const r=G.answer(st,a,now());if(r.err)throw {code:r.err};if(r.last){fin=G.final(st);if(st.mode==="daily")fin.official=st.official;r.final=fin}return r},
    async result(){return {final:fin}}}}
async function apiCall(path,body,method="POST"){let r;try{r=await fetch(path,method==="POST"?{method,cache:"no-store",headers:{"content-type":"application/json"},body:JSON.stringify(body||{})}:{cache:"no-store"})}catch(e){throw {code:"net"}}
  let j=null;try{j=await r.json()}catch(e){}if(!r.ok||!j)throw {code:(j&&j.error)||(j?"net":"no_api"),status:r.status};return j}
function RemoteEngine(){let sid=null;const call=(p,b)=>apiCall("/api/tq/"+p,b);
  return {kind:"remote",get sid(){return sid},async start(o){const b={pid:pid(),mode:o.mode,name:o.name||myName(),lv:o.lv??LV(),ver:TQVER};
      if(o.mode==="unit")b.unit=o.unit;if(o.mode==="room")b.code=o.code;if(o.types&&o.types.length)b.types=o.types;if(o.mode==="review")b.ids=o.ids||[];
      if(o.mode!=="daily"&&o.mode!=="room")Object.assign(b,histPayload());
      const j=await call("start",b);sid=j.sid;return j},
    next(){return call("next",{sid})},hint(){return call("hint",{sid})},answer(a){return call("answer",{sid,...a})},result(){return call("result",{sid})}}}
const API=REMOTE?RemoteEngine():null;
async function apiGet(path){if(!REMOTE)throw {code:"off"};return apiCall(path,null,"GET")}
const errMsg=e=>{const c=e&&e.code;if(c==="stale"){let done=true;try{done=!!sessionStorage.getItem("tqReloaded");if(!done)sessionStorage.setItem("tqReloaded","1")}catch(x){}if(!done)setTimeout(()=>location.reload(),600)}return (L("e")[c])||L("e").net};
// ---------- basic UI ----------
const VIEWS=["home","path","play","result","book","board","settings","room"];
let VIEW="home";
const DOCKV={home:"home",path:"path",book:"book",board:"board",room:"home",settings:"home"};
function show(v){VIEW=v;if(v!=="play"&&window.BBMusic)BBMusic.stop();const dk=$("dock");if(dk){const on=v in DOCKV;dk.hidden=!on;document.body.classList.toggle("dockon",on);dk.querySelectorAll("button").forEach(b=>{if(b.dataset.go===DOCKV[v])b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")})}
  if(v!=="room"&&v!=="result")stopRoomPoll();VIEWS.forEach(x=>{$("v-"+x).hidden=x!==v});document.body.dataset.view=v;const h1=document.querySelector("main>h1.sr-only");if(h1)h1.hidden=v==="result";
  if(v!=="play")window.scrollTo({top:0,behavior:"auto"})}
function go(v,arg){if(v==="play"){show("play");return}const h="#/"+v+(arg!=null?"/"+arg:"");if(location.hash!==h)location.hash=h;else route()}
function route(){if(GAME&&GAME.active)return;{const rm=location.hash.match(/^#\/room\/([A-Z0-9]{6})$/);if(rm){openRoom(rm[1]);return}}const m=location.hash.match(/^#\/(\w+)(?:\/(\d+))?/);const v=m?m[1]:"home",a=m&&m[2]!=null?+m[2]:null;
  if(a!=null&&LVS.includes(a)&&["path","book","board"].includes(v)&&a!==LV()){P.set.lv=a;saveP()}
  if(v==="path")renderPath();else if(v==="book")renderBook();else if(v==="board")renderBoard();else if(v==="settings")renderSettings();else if(v==="room")renderRoomHub();
  else if(v==="daily"){renderHome();setTimeout(()=>startGame({mode:"daily"}),60)}else if(v==="speed"){renderHome();setTimeout(()=>startGame({mode:"speed"}),60)}else renderHome()}
window.addEventListener("hashchange",route);
function toast(t,ms=2400){const el=document.createElement("div");el.className="toast";el.setAttribute("role","status");el.textContent=t;document.body.appendChild(el);setTimeout(()=>el.remove(),ms)}
function popText(t){const el=document.createElement("div");el.className="pop";el.setAttribute("aria-hidden","true");el.textContent=t;document.body.appendChild(el);setTimeout(()=>el.remove(),1100)}
function countUp(el,from,to,ms=700){if(!el)return;if(reduced()){el.textContent=fmt(to);return}const t0=performance.now();const f=t=>{const p=Math.min(1,(t-t0)/ms),e=1-Math.pow(1-p,3);el.textContent=fmt(from+(to-from)*e);if(p<1)requestAnimationFrame(f)};requestAnimationFrame(f)}
// bottom sheet: scrolls inside · closes with Esc / backdrop · focus trapped
function overlay(html,onClose,o={}){const host=$("ovl");const prev=document.activeElement;host.innerHTML=`<div class="ovl" role="dialog" aria-modal="true"${o.label?` aria-label="${esc(o.label)}"`:""}><div class="sheet ${o.cls||""}"><span class="grab" aria-hidden="true"></span>${html}</div></div>`;
  const sh=host.querySelector(".sheet"),bg=host.querySelector(".ovl");document.body.classList.add("modal");
  const f=sh.querySelector("button,input,a,select");f&&setTimeout(()=>f.focus({preventScroll:true}),30);
  const k=e=>{if(e.key==="Escape")close();if(e.key==="Tab"){const fs=[...sh.querySelectorAll("button:not([disabled]),input,a[href],select")];if(!fs.length)return;const a=fs[0],z=fs[fs.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}};
  document.addEventListener("keydown",k);if(o.dismiss!==false)bg.addEventListener("click",e=>{if(e.target===bg)close()});
  let closed=false;function close(){if(closed)return;closed=true;document.removeEventListener("keydown",k);host.innerHTML="";document.body.classList.remove("modal");try{prev&&prev.focus({preventScroll:true})}catch(e){}onClose&&onClose()}
  bindSay(sh);return {close,el:sh}}
function askName(){return new Promise(res=>{const cur=myName();if(cur){res(cur);return}
  const ov=overlay(`<h2>${esc(L("nameH"))}</h2><p class="muted small">${esc(L("nameS"))}</p><div class="typed"><input id="nm-in" maxlength="20" autocomplete="off" aria-label="${esc(L("nameH"))}"><button class="btn ghost" id="nm-rand" type="button" aria-label="${esc(L("nameRand"))}">🎲</button></div><div class="msg" id="nm-msg" role="alert"></div><div class="sheetbar"><button class="btn" id="nm-go" type="button">${esc(L("nameGo"))}</button></div>`,()=>res(null),{label:L("nameH")});
  const inp=$("nm-in");inp.value=funnyName();$("nm-rand").onclick=()=>{inp.value=funnyName()};
  const ok=()=>{const v=cleanName(inp.value);if(!v){$("nm-msg").textContent=L("nameBad");return}store.set("esqName",v);window.BBName&&BBName.render();res(v);res=()=>{};ov.close()};
  $("nm-go").onclick=ok;inp.addEventListener("keydown",e=>{if(e.key==="Enter")ok()})})}
const lvChip=(l,sm)=>`<span class="lvb n${l}${sm?" sm":""}"${l===0?' lang="th"':""}>${lvT(l)}</span>`;
function lvSeg(id,cur){return `<div class="lvseg" role="radiogroup" aria-label="${esc(L("lvPick"))}" id="${id}">${LVS.map(l=>`<button type="button" role="radio" class="n${l}" data-lv="${l}" aria-checked="${l===cur}"><b${l===0?' lang="th"':""}>${lvT(l)}</b><small>${esc(L("lvShort")[l])}</small></button>`).join("")}</div>`}
function bindSeg(id,fn){const el=$(id);if(!el)return;el.querySelectorAll("button[data-lv]").forEach(b=>b.onclick=()=>{const l=+b.dataset.lv;if(l===LV()&&!fn.always)return;P.set.lv=l;saveP();Sound.play("click");fn(l)})}
const modeName=g=>({daily:L("mDaily"),unit:L("unitN",g.unit),classic:L("mQuick"),speed:L("mSpeed"),review:L("mReview"),room:L("mDuel")})[g.mode]||"";
const modeLabel=g=>lvT(g.lv)+" · "+modeName(g);
// language picker (4 languages)
function langSeg(id){return `<div class="lgseg" role="radiogroup" aria-label="${esc(L("langH"))}" id="${id}">${UILS.map(l=>`<button type="button" role="radio" data-ui="${l}" lang="${HTMLLANG[l]}" aria-checked="${l===UI}">${LGN[l]}</button>`).join("")}</div>`}
function bindLang(root,after){(root||document).querySelectorAll("[data-ui]").forEach(b=>b.onclick=()=>{Sound.play("click");setUI(b.dataset.ui);after&&after()})}
function langSheet(){const ov=overlay(`<h2>🌐 ${esc(L("langH"))}</h2><p class="small muted">${esc(L("langS"))}</p>${langSeg("lg-s")}<div class="sheetbar"><button class="btn ghost" id="lg-c" type="button">${esc(L("close"))}</button></div>`,null,{label:L("langH")});
  bindLang(ov.el,()=>ov.close());$("lg-c").onclick=()=>ov.close()}
// ---------- the 5 Thai tones + tone rules (alphabet stage guide) ----------
const TONE_PITCH=[[3,3],[2,1],[5,1],[4,5],[1,4]],TONE_SET=[["คา","kaa"],["ข่า","kàa"],["ค่า","kâa"],["ค้า","káa"],["ขา","kǎa"]];
const toneSvg=i=>{const [a,b]=TONE_PITCH[i],y=p=>26-p*4.4;return `<svg class="tcv" viewBox="0 0 44 28" width="44" height="28" aria-hidden="true"><path d="M2 ${y(1)}H42M2 ${y(3)}H42M2 ${y(5)}H42" stroke="currentColor" stroke-opacity=".18" stroke-width="1"/><path d="M6 ${y(a)}C18 ${y(a)} 26 ${y(b)} 38 ${y(b)}" fill="none" stroke="var(--lc,#ffd23f)" stroke-width="3.2" stroke-linecap="round"/></svg>`};
// rows: mid / high / low · columns: live no mark, dead no mark, ่ ้ ๊ ๋ (tone index · -1 = not used · "3/2" = short/long vowel)
const RULES=[["m",[0,1,1,2,3,4]],["h",[4,1,1,2,-1,-1]],["l",[0,"3/2",2,3,-1,-1]]];
function rulesHTML(){const tn=t=>t<0?"—":typeof t==="string"?t.split("/").map(x=>L("toneName")[+x]).join(" / ")+`<small>${esc(L("rDeadL"))}</small>`:esc(L("toneName")[t]);
  return `<h3 class="rh">📐 ${esc(L("rulesH"))}</h3><div class="rulewrap"><table class="rules"><thead><tr><th></th><th>${esc(L("rLive"))}</th><th>${esc(L("rDead"))}</th>${["อ่","อ้","อ๊","อ๋"].map(m=>`<th>${TH(m)}</th>`).join("")}</tr></thead>
    <tbody>${RULES.map(([c,row])=>`<tr><th><span class="tcls c-${c}">${esc(L("cls")[c])}</span></th>${row.map(t=>`<td>${tn(t)}</td>`).join("")}</tr>`).join("")}</tbody></table></div><p class="small muted">ⓘ ${esc(L("rNote"))}</p>`}
function toneGuideHTML(compact){return `<section class="tones n0${compact?" compact":""}" aria-label="${esc(L("toneH"))}">${compact?"":`<h3>🎵 ${esc(L("toneH"))}</h3>`}<p class="small muted">${esc(L("toneS"))}</p>
  <ol class="tlist5">${L("tones").map((t,i)=>`<li><span class="tn">${i+1}</span>${toneSvg(i)}<span class="tx"><b>${esc(t[0])}</b><small>${esc(t[1])}</small></span><span class="tex">${TH(TONE_SET[i][0])}<small>${esc(TONE_SET[i][1])}</small></span>${sayBtn(TONE_SET[i][0],TONE_SET[i][1])}</li>`).join("")}</ol>
  <p class="small muted">ⓘ ${esc(L("toneNote"))}</p>${rulesHTML()}</section>`}
function toneSheet(){const ov=overlay(`${toneGuideHTML(false)}<div class="sheetbar"><button class="btn ghost" id="tg-c" type="button">${esc(L("close"))}</button></div>`,null,{label:L("toneH"),cls:"tall"});$("tg-c").onclick=()=>ov.close()}
// alphabet details: consonant class + sounds · vowel length · tone names
function infoHTML(x){if(!x||x.lv!==0)return "";
  if(x.g==="cons"){const [c,i,f]=String(x.info||"").split("|");return `<div class="tinfo">${c&&L("cls")[c]?`<span class="tcls c-${c}">${esc(L("cls")[c])}</span>`:""}<span>${esc(L("iniH"))}: <b>${esc(soundTxt(i))}</b></span><span>${esc(L("finH"))}: <b>${esc(soundTxt(f,true))}</b></span></div>`}
  if(x.g==="vow")return `<div class="tinfo">${L("vowLen")[x.info]?`<span class="tcls c-v">${esc(L("vowLen")[x.info])}</span>`:""}<span class="small muted">ⓘ ${esc(L("vowNote"))}</span></div>`;
  if(x.g==="tone"){const tn=toneNames(x.r);return `<div class="tinfo">${L("cls")[x.info]?`<span class="tcls c-${x.info}">${esc(L("cls")[x.info])}</span>`:""}${tn?`<span>🎵 ${esc(L("toneH1"))}: <b>${esc(tn)}</b></span>`:""}</div>`}
  return ""}
const wSub=x=>{if(x.lv===0&&x.g==="cons"){const c=String(x.info||"").split("|")[0];return (L("cls")[c]||"")+(mean2(x.m)?" · "+mean2(x.m):"")}if(x.lv===0&&x.g==="vow")return L("vowLen")[x.info]||"";return mean2(x.m)};
// ---------- game home ----------
let DAILYINFO=null;
function renderHome(){show("home");const lv=LV(),pts=P.pts,r=rankOf(pts),nextAt=RANK_AT[r+1],day=dayKeyTH(),played=P.daily[day+":"+lv],stk=streakNow(),S=lvStats(lv),wrAll=wrongIds(null).length;
  const rp=nextAt?Math.max(3,100*(pts-RANK_AT[r])/(nextAt-RANK_AT[r])):100,NU=nUnits(lv),nu=nextUnit(lv,NU),ud=unitsDone(lv);
  $("v-home").innerHTML=`<div class="hcol ha">
  <section class="dhero jhero" aria-label="THAI QUIZ"><img class="gcover" src="${COVER}" alt="THAI QUIZ · ภาษาไทย" width="1280" height="720" fetchpriority="high" decoding="async"><p class="tag">${esc(L("tagline"))}</p></section>
  <section class="card lvcard" aria-labelledby="h-lvh"><div class="between"><h2 id="h-lvh">${esc(L("lvH"))}</h2><button class="link" id="h-lvhelp" type="button">${esc(L("lvHelp"))}</button></div>${lvSeg("h-lv",lv)}${PTL.length?`<p class="ptlink"><button class="link" type="button" data-pt="1">📝 ${esc(L("ptBtn"))}</button>${P.set.placed&&LVS.includes(P.set.placed.lv)?` <span class="muted small">· ${esc(L("ptLast",L("lvName")[P.set.placed.lv]))}</span>`:""}</p>`:""}
    <div class="lvnow n${lv}"><div><b>${esc(L("lvName")[lv])}</b><small>${esc(L("lvDesc")[lv])}</small>${lv===0?`<button class="link tglink" id="h-tones" type="button">🎵 ${esc(L("toneBtn"))}</button>`:""}</div><div class="lvst"><b>${fmt(S.mast)}<small>/${fmt(S.n)}</small></b><small>${esc(L("mastU"))}</small></div></div>
    <span class="bar" aria-hidden="true"><i style="width:${Math.max(S.mast?2:0,S.pct).toFixed(1)}%"></i></span></section>
  <button class="status" id="h-status" type="button" aria-label="${esc(rankName(r)+" · "+fmt(pts)+" "+L("ptsU"))}"><span class="rk"><span class="rb">${r+1}</span><span class="rt"><b>${esc(rankName(r))}</b><small>${nextAt?esc(L("toNext",fmt(nextAt-pts))):esc(L("rankMax"))}</small><span class="rbar"><i style="width:${rp}%"></i></span></span></span>
    <span class="sts"><span><b>${fmt(pts)}</b><small>${esc(L("ptsU"))}</small></span><span><b>🔥 ${stk}</b><small>${esc(L("dayStreak"))}</small></span><span><b>🌱 ${fmt(mastAll())}</b><small>${esc(L("mastShort"))}</small></span></span></button></div><div class="hcol hb">
  <section class="card daily" aria-labelledby="h-dh"><div class="dh"><div><small class="eyebrow">${esc(L("dailyEy"))} · ${esc(new Date(day+"T12:00:00Z").toLocaleDateString(L("locale"),{day:"numeric",month:"short"}))}</small><h2 id="h-dh">${esc(L("dailyH",lv))}</h2>
      <p class="muted small">${esc(L("dailyS"))}</p></div><div class="dfr kana" aria-hidden="true"><span lang="th">ก</span><span lang="th">ข</span><span lang="th">ค</span></div></div>
    <div class="chips"><span class="chip">📝 ${esc(L("dailyChip1"))}</span><span class="chip">🎯 ${esc(L("dailyChip2"))}</span><span class="chip" id="d-live" hidden></span></div>
    ${played?`<div class="done"><b>${esc(L("dailyDone",fmt(played.s),played.ok,played.n))}</b><span class="small muted">${esc(L("dailyNext",untilMidnightTH()))}</span></div><div class="cta2"><button class="btn" id="h-board" type="button">🏆 ${esc(L("seeBoard"))}</button><button class="btn ghost" id="h-dprac" type="button">${esc(L("dailyPractice"))}</button></div>`
      :`<div class="cta2"><button class="btn xl" id="h-daily" type="button">${esc(L("playDaily"))}</button><button class="btn ghost" id="h-board" type="button">🏆 ${esc(L("seeBoard"))}</button></div>`}</section>
  <button class="card row-card cont" id="h-path" type="button"><span class="ic jic n${lv}" aria-hidden="true">🗺️</span><span class="tt"><small class="eyebrow">${esc(L("contEy"))}</small><b>${esc(L("unitOf",nu,NU))} · ${lvT(lv)}</b><small>${esc(lv===0?unitName(0,nu):L("unitsDone",ud,NU))}</small><span class="bar" aria-hidden="true"><i style="width:${NU?100*ud/NU:0}%"></i></span></span><span class="go" aria-hidden="true">›</span></button>
  <div class="modes jmodes">
    <button class="card mode" id="h-quick" type="button"><span class="mi" aria-hidden="true">🎯</span><b>${esc(L("mQuick"))}</b><small>${esc(L("mQuickS"))}</small></button>
    <button class="card mode" id="h-speed" type="button"><span class="mi" aria-hidden="true">⚡</span><b>${esc(L("mSpeed"))}</b><small>${esc(L("mSpeedS",P.best.speed[lv]||0))}</small></button>
    <button class="card mode" id="h-review" type="button"><span class="mi" aria-hidden="true">🔁</span><b>${esc(L("mReview"))}</b><small>${esc(wrAll?L("mReviewS",wrAll):L("mReviewNone"))}</small></button>
    <button class="card mode" id="h-room" type="button"><span class="mi" aria-hidden="true">⚔️</span><b>${esc(L("mDuel"))}</b><small>${esc(L("mDuelS"))}</small></button></div>
  <button class="card row-card" id="h-book" type="button"><span class="ic jic book" aria-hidden="true">📖</span><span class="tt"><small class="eyebrow">${esc(L("bookEy"))}</small><b>${esc(L("bookH"))}</b><small>${esc(L("bookS",fmt(S.n),fmt(S.seen),fmt(S.mast)))}</small></span><span class="go" aria-hidden="true">›</span></button>
  <section class="card topc" aria-labelledby="h-th"><div class="between"><h3 id="h-th">${esc(L("topH",lv))}</h3><button class="link" id="h-board2" type="button">${esc(L("seeAll"))}</button></div><ol class="lb mini" id="h-top"><li class="bstate">${REMOTE?`<span class="spin" aria-hidden="true"></span>`:esc(L("boardOff"))}</li></ol></section></div>
  <p class="disc">${esc(L("disclaimer"))}</p>`;
  bindSeg("h-lv",()=>renderHome());$("h-lvhelp").onclick=()=>levelGuide();const ht=$("h-tones");if(ht)ht.onclick=()=>toneSheet();
  const D=$("h-daily");if(D)D.onclick=()=>startGame({mode:"daily"});const DP=$("h-dprac");if(DP)DP.onclick=()=>startGame({mode:"daily"});
  $("h-board").onclick=()=>go("board");$("h-board2").onclick=()=>go("board");$("h-status").onclick=()=>statsSheet();
  $("h-path").onclick=()=>go("path");$("h-book").onclick=()=>go("book");$("h-quick").onclick=()=>quickSheet();$("h-speed").onclick=()=>startGame({mode:"speed"});
  $("h-review").onclick=()=>{const ids=wrongIds(lv).concat(wrongIds(null)).filter((x,i,a)=>a.indexOf(x)===i);if(ids.length<3){toast(L("mReviewNone"),2800);return}startGame({mode:"review",ids:ids.slice(0,40)})};
  $("h-room").onclick=()=>go("room");
  if(REMOTE){apiGet("/api/tq/daily").then(j=>{DAILYINFO=j;const el=$("d-live"),n=(j.players||{})[lv]||0;if(el&&n>0){el.hidden=false;el.textContent=L("dailyLive",n)}}).catch(()=>{});
    const box=$("h-top");apiGet(`/api/tq/board?type=today&lv=${lv}&limit=3&pid=${pid()}`).then(j=>{if(!box)return;if(!j.list.length){box.innerHTML=`<li class="bstate">${esc(L("boardFirst"))}</li>`;return}
      box.innerHTML=j.list.slice(0,3).map((p,k)=>`<li class="${p.me?"me":""}"><span class="rk">${["🥇","🥈","🥉"][k]}</span><span class="nm">${esc(p.name)}<small>${p.ok}/${p.n||10}</small></span><span class="sc">${fmt(p.score)}</span></li>`).join("")}).catch(e=>{if(box)box.innerHTML=`<li class="bstate">${esc(errMsg(e))}</li>`})}
  track("game_open",{lv})}
// level list incl. levels without data yet ("coming soon")
const lvOpts=cur=>ALL_LV.map(l=>{const has=LVS.includes(l),n=(TQMETA.n||{})[l]||0;return has?`<button type="button" class="optbtn" data-lv="${l}" aria-checked="${l===cur}" role="radio">${lvChip(l)}<span><b>${esc(L("lvName")[l])} · ${fmt(n)} ${esc(l?L("wordsU"):L("itemsU"))}</b><small>${esc(L("lvDesc")[l])}</small></span></button>`
  :`<button type="button" class="optbtn soon" disabled aria-disabled="true">${lvChip(l)}<span><b>${esc(L("lvName")[l])} · ${esc(L("soon"))}</b><small>${esc(L("lvDesc")[l])}</small></span></button>`}).join("");
function levelGuide(){const ov=overlay(`<h2>${esc(L("lvGuideH"))}</h2><p class="small muted">${esc(L("lvGuideS"))}</p>${ptBtnHTML()}<div class="opt lvopt">${lvOpts(LV())}</div><p class="small muted">${esc(L("lvNote"))}</p>`,null,{label:L("lvGuideH"),cls:"tall"});
  ov.el.querySelectorAll("[data-lv]").forEach(b=>b.onclick=()=>{P.set.lv=+b.dataset.lv;saveP();ov.close();route()})}
function statsSheet(){const r=rankOf(P.pts),rows=LVS.map(l=>{const s=lvStats(l);return `<li>${lvChip(l,1)}<span class="nm">${esc(L("lvName")[l])}<small>${esc(L("seenMast",fmt(s.seen),fmt(s.mast),fmt(s.n)))}</small></span><span class="sc">${s.pct.toFixed(1)}%</span></li>`}).join("");
  const ov=overlay(`<h2>🌱 ${esc(rankName(r))}</h2><p class="small muted">${esc(L("statsS",fmt(P.pts),P.runs,P.streak.best||0))}</p><ol class="lb">${rows}</ol><h3>${esc(L("achH"))}</h3><div class="achs">${ACH.map(([id,e])=>`<div class="ach${P.ach[id]?"":" off"}"><span class="e" aria-hidden="true">${e}</span><b>${esc(L("achs")[id][0])}</b><small>${esc(L("achs")[id][1])}</small></div>`).join("")}</div><div class="sheetbar"><button class="btn ghost" id="st-c" type="button">${esc(L("close"))}</button></div>`,null,{label:rankName(r),cls:"tall"});
  $("st-c").onclick=()=>ov.close()}
// quick practice: pick question styles (alphabet: no sentences, adds initial sound · words: no initial sound)
const TYPEK=["m","w","r","j","s","i"];
const tyK=lv=>lv===0?TYPEK.filter(t=>t!=="s"):TYPEK.filter(t=>t!=="i");
function quickSheet(){const tk=tyK(LV());let sel=new Set((P.set.types||[]).filter(t=>tk.includes(t)));const draw=()=>`<div class="fchips" role="group" aria-label="${esc(L("typesH"))}"><button type="button" class="fchip" data-t="" aria-pressed="${!sel.size}">🎲 ${esc(L("typeMix"))}</button>${tk.map(t=>`<button type="button" class="fchip" data-t="${t}" aria-pressed="${sel.has(t)}">${esc(L("qtIc")[t])} ${esc(L("qtShort")[t])}</button>`).join("")}</div>`;
  const ov=overlay(`<h2>🎯 ${esc(L("mQuick"))} · <span${LV()===0?' lang="th"':""}>${lvT(LV())}</span></h2><p class="small muted">${esc(L("quickS"))}</p><div id="qs-f">${draw()}</div><ul class="tlist small muted">${tk.map(t=>`<li><b>${esc(L("qtShort")[t])}</b> — ${esc(L("qtHow")[t])}</li>`).join("")}</ul><div class="sheetbar"><button class="btn" id="qs-go" type="button">${esc(L("startN",10))}</button><button class="btn ghost" id="qs-c" type="button">${esc(L("close"))}</button></div>`,null,{label:L("mQuick")});
  const bind=()=>ov.el.querySelectorAll("[data-t]").forEach(b=>b.onclick=()=>{const t=b.dataset.t;if(!t)sel.clear();else if(sel.has(t))sel.delete(t);else sel.add(t);if(sel.size===tk.length)sel.clear();$("qs-f").innerHTML=draw();bind()});bind();
  $("qs-go").onclick=()=>{P.set.types=[...sel];saveP();ov.close();startGame({mode:"classic",types:[...sel]})};$("qs-c").onclick=()=>ov.close()}
// ---------- learning path ----------
async function renderPath(){show("path");const lv=LV();$("v-path").innerHTML=`<div class="ph"><h2>${esc(L("pathH"))}</h2><p class="muted small">${esc(L("pathS"))}</p></div>${lvSeg("pa-lv",lv)}<div id="pa-body"><div class="empty"><span class="spin" aria-hidden="true"></span>${esc(L("loading"))}</div></div>`;
  bindSeg("pa-lv",()=>renderPath());
  try{await core()}catch(e){$("pa-body").innerHTML=`<div class="card empty"><img src="${MASCOT}" alt=""><b>${esc(errMsg(e))}</b><button class="btn sm" id="pa-r" type="button">${esc(L("retry"))}</button></div>`;$("pa-r").onclick=renderPath;return}
  if(VIEW!=="path"||LV()!==lv)return;
  const U=G.unitsOf(lv),N=U.length,nx=nextUnit(lv,N),done=unitsDone(lv),S=lvStats(lv);
  $("pa-body").innerHTML=`<section class="card chead n${lv}"><span class="ic jic n${lv}" aria-hidden="true">${lvChip(lv)}</span><div class="tt"><h3>${esc(L("lvName")[lv])}</h3><p class="small muted">${esc(L("lvDesc")[lv])}</p>
      <div class="small">${esc(L("unitsDone",done,N))} · ${esc(L("mastPct",S.pct.toFixed(1)))}</div><span class="bar" aria-hidden="true"><i style="width:${N?100*done/N:0}%"></i></span></div><button class="btn dk-only" type="button" id="pa-go2">▶ ${esc(L("goUnit",nx))}</button></section>
    ${lv===0?`<div class="card tcard"><p class="small muted">${esc(L("toneNote"))}</p><button class="btn ghost sm" id="pa-tones" type="button">🎵 ${esc(L("toneBtn"))}</button></div>`:""}
    <ol class="units named" aria-label="${esc(L("pathH"))}">${U.map((ws,k)=>{const u=k+1,open=unitOpen(lv,u),s=ustars(lv,u),mast=ws.filter(i=>stOf(G.W[i].id)===2).length,nm=unitName(lv,u);
      return `<li><button type="button" class="unit ${open?"":"locked"} ${s?"done":""} ${u===nx&&open?"next":""}" data-u="${u}" aria-label="${esc(L("unitN",u)+(nm?" · "+nm:"")+" · "+(open?(s?"★".repeat(s):L("notYet")):L("locked")))}"><span class="n">${open?u:"🔒"}</span>${nm?`<span class="un">${esc(nm)}</span>`:""}<span class="st" aria-hidden="true">${"★".repeat(s)}${"☆".repeat(3-s)}</span><small>${mast}/${ws.length}</small></button></li>`}).join("")}</ol>
    <div class="actdock mb-only"><button class="btn xl block" type="button" id="pa-go">${esc(L("goUnit",nx))}</button></div>`;
  bindSay($("pa-body"));const pt=$("pa-tones");if(pt)pt.onclick=()=>toneSheet();
  $("pa-go").onclick=$("pa-go2").onclick=()=>unitSheet(lv,nx);
  $("pa-body").querySelectorAll(".unit").forEach(b=>b.onclick=()=>{const u=+b.dataset.u;if(!unitOpen(lv,u)){toast(L("unitLock"));return}unitSheet(lv,u)});
  const cur=$("pa-body").querySelector(".unit.next");if(cur&&nx>12)setTimeout(()=>cur.scrollIntoView({block:"center",behavior:"auto"}),30)}
// before each unit: see every item first (study, then test)
function unitSheet(lv,u){const ws=G.unitsOf(lv)[u-1]||[],s=ustars(lv,u),nm=unitName(lv,u),hasV=ws.some(i=>G.W[i].g==="vow"),hasT=lv===0&&ws.some(i=>G.W[i].g==="tone"||G.W[i].g==="mark");
  const ov=overlay(`<div class="between"><div><small class="eyebrow"><span${lv===0?' lang="th"':""}>${lvT(lv)}</span> · ${esc(L("pathH"))}</small><h2>${esc(L("unitN",u))}${nm?" · "+esc(nm):""} ${s?`<span class="stars" aria-label="${s}/3">${"★".repeat(s)}${"☆".repeat(3-s)}</span>`:""}</h2></div></div>
    ${hasT?`<details class="tgd"><summary>🎵 ${esc(L("toneH"))}</summary>${toneGuideHTML(true)}</details>`:""}
    ${hasV?`<p class="vnote small">ⓘ ${esc(L("vowNote"))}</p>`:""}
    <p class="small muted">${esc(L("unitS",ws.length))}</p><ul class="wlist compact">${ws.map(i=>wordRow(G.W[i])).join("")}</ul>
    <div class="sheetbar"><button class="btn" id="us-go" type="button">${esc(L("unitPlay"))}</button><button class="btn ghost" id="us-c" type="button">${esc(L("close"))}</button></div>`,null,{label:L("unitN",u),cls:"tall"});
  $("us-go").onclick=()=>{ov.close();startGame({mode:"unit",unit:u,lv})};$("us-c").onclick=()=>ov.close();
  ov.el.querySelectorAll(".wrow[data-id]").forEach(b=>b.onclick=()=>{ov.close();wordSheet(+b.dataset.id,()=>unitSheet(lv,u))})}
// ---------- word book ----------
const wordRow=x=>{const s=stOf(x.id);return `<li class="wli"><button type="button" class="wrow" data-id="${x.id}"><span class="dot s${s}" role="img" aria-label="${esc(L("stName")[s])}"></span><span class="jw"><b lang="th">${esc(x.w)}</b>${romHTML(x.r)}</span><span class="wm">${esc(mean(x.m))}<small>${esc(wSub(x))}</small></span></button>${sayW(x)}</li>`};
// search: Thai, romanization (tone marks optional, ɛ ɔ ʉ ə typed as e o u e) or meaning in any language
const romKey=s=>String(s||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase().replace(/ɛ/g,"e").replace(/ɔ/g,"o").replace(/ʉ/g,"u").replace(/ə/g,"e").replace(/[^a-z0-9]/g,"");
const romLoose=s=>romKey(s).replace(/bp/g,"p").replace(/dt/g,"t").replace(/([kpt])h/g,"$1").replace(/([a-z])\1+/g,"$1");   // "khop" / "sawasdee" style spellings
const senseList=m=>(m||[]).flatMap(s=>String(s||"").toLowerCase().split(/[;；,，、]\s*/).map(t=>t.replace(/^to /,"").replace(/\(.*?\)|（.*?）/g,"").trim())).filter(Boolean);
let BOOK={q:"",f:-1,t:"",lim:60};
async function renderBook(){show("book");const lv=LV();$("v-book").innerHTML=`<div class="ph"><h2>${esc(L("bookH"))}</h2><p class="muted small">${esc(L("bookPS"))}</p></div>${lvSeg("bk-lv",lv)}
  <div class="bsearch"><input id="bk-q" type="search" inputmode="search" autocomplete="off" spellcheck="false" placeholder="${esc(L("bookQ"))}" aria-label="${esc(L("bookQ"))}" value="${esc(BOOK.q)}"></div>
  <div class="fchips" role="radiogroup" aria-label="${esc(L("bookFilter"))}" id="bk-f">${[-1,0,1,2].map(f=>`<button type="button" class="fchip" role="radio" data-f="${f}" aria-checked="${BOOK.f===f}">${f<0?esc(L("all")):`<span class="dot s${f}" aria-hidden="true"></span> ${esc(L("stName")[f])}`}<small class="ct" data-c="${f}"></small></button>`).join("")}</div>
  <div id="bk-tw"></div><div id="bk-list"><div class="empty"><span class="spin" aria-hidden="true"></span>${esc(L("loading"))}</div></div>`;
  bindSeg("bk-lv",()=>{BOOK.lim=60;BOOK.t="";renderBook()});
  try{await core()}catch(e){$("bk-list").innerHTML=`<div class="card empty"><img src="${MASCOT}" alt=""><b>${esc(errMsg(e))}</b><button class="btn sm" id="bk-r" type="button">${esc(L("retry"))}</button></div>`;$("bk-r").onclick=renderBook;return}
  if(VIEW!=="book"||LV()!==lv)return;
  const all=G.byLv[lv].map(i=>G.W[i]),KEY=new Map(all.map(x=>[x,{r:romKey(x.r),rl:romLoose(x.r),s:senseList(x.m),m:(x.m||[]).join(" ; ").toLowerCase()}]));
  const cnt=[0,0,0];for(const x of all)cnt[stOf(x.id)]++;$("bk-f").querySelectorAll(".ct").forEach(el=>{const f=+el.dataset.c;el.textContent=" "+fmt(f<0?all.length:cnt[f])});
  const tops=[...new Set(all.map(x=>topicKey(x.topic)).filter(Boolean))];if(!tops.includes(BOOK.t))BOOK.t="";
  if(tops.length>1){$("bk-tw").innerHTML=`<label class="bktopic"><span class="small muted">${esc(L("bookTopic"))}</span><select id="bk-t"><option value="">${esc(L("allTopics"))}</option>${tops.map(t=>`<option value="${esc(t)}"${t===BOOK.t?" selected":""}>${esc(topicName(t))}</option>`).join("")}</select></label>`;
    $("bk-t").onchange=e=>{BOOK.t=e.target.value;BOOK.lim=60;draw()}}
  const draw=()=>{const q=BOOK.q.trim().toLowerCase(),isR=/[a-z]/i.test(q.normalize("NFD"))&&!/[฀-๿]/.test(q),qr=romKey(q),ql=romLoose(q);
    let list=all.filter(x=>(BOOK.f<0||stOf(x.id)===BOOK.f)&&(!BOOK.t||topicKey(x.topic)===BOOK.t));
    if(q){// rank: exact word/reading/meaning first, then prefixes, then substrings
      const sc=x=>{const k=KEY.get(x);
        if(x.w===q||(isR&&qr&&k.r===qr)||k.s.includes(q))return 0;
        if(x.w.startsWith(q)||(isR&&qr&&(k.r.startsWith(qr)||k.rl===ql))||k.s.some(s=>s.startsWith(q)))return 1;
        if(x.w.includes(q)||(isR&&qr.length>=2&&(k.r.includes(qr)||k.rl.startsWith(ql)))||k.m.includes(q))return 2;
        if(isR&&ql.length>=3&&k.rl.includes(ql))return 3;return 9};
      list=list.map(x=>[x,sc(x)]).filter(a=>a[1]<9).sort((a,b)=>a[1]-b[1]).map(a=>a[0])}
    const el=$("bk-list");if(!list.length){el.innerHTML=`<div class="card empty"><img src="${MASCOT}" alt="">${esc(L("bookNone"))}</div>`;return}
    el.innerHTML=`<p class="small muted" aria-live="polite">${esc(L("bookCount",fmt(list.length)))}</p><ul class="wlist">${list.slice(0,BOOK.lim).map(wordRow).join("")}</ul>${list.length>BOOK.lim?`<button class="btn ghost block" id="bk-more" type="button">${esc(L("showMore",fmt(list.length-BOOK.lim)))}</button>`:""}`;
    bindSay(el);el.querySelectorAll(".wrow[data-id]").forEach(b=>b.onclick=()=>wordSheet(+b.dataset.id));
    const mo=$("bk-more");if(mo)mo.onclick=()=>{BOOK.lim+=120;draw()}};
  let tm=0;$("bk-q").addEventListener("input",e=>{clearTimeout(tm);tm=setTimeout(()=>{BOOK.q=e.target.value;BOOK.lim=60;draw()},160)});
  $("bk-f").querySelectorAll("[data-f]").forEach(b=>b.onclick=()=>{BOOK.f=+b.dataset.f;BOOK.lim=60;$("bk-f").querySelectorAll("[data-f]").forEach(x=>x.setAttribute("aria-checked",String(x===b)));draw()});
  draw()}
const exHTML=ex=>ex?`<div class="exs"><p>${TH(ex[0])} ${sayBtn(ex[0])}</p>${ex[1]?`<span class="exr">${esc(ex[1])}</span>`:""}<small>${esc(exMean(ex))}</small></div>`:"";
function wordSheet(id,back){if(!G)return;const i=G.byId.get(id);if(i==null)return;const x=G.W[i],m=MEM[id],s=stOf(id),u=G.unitsOf(x.lv).findIndex(ws=>ws.includes(i))+1,tk=x.lv?topicKey(x.topic):"";
  const ov=overlay(`<div class="wsheet"><small class="eyebrow">${lvChip(x.lv,1)} · ${esc(L("gName")[x.g]||x.g||"")}${tk?" · "+esc(topicName(tk)):""}</small><div class="wbig"><b lang="th">${esc(x.w)}</b>${sayW(x)}</div>
    <p class="wr wrom">${esc(x.r)}</p>${x.lv===0&&x.g==="vow"?`<p class="vnote small">ⓘ ${esc(L("vowNote"))}</p>`:""}
    <dl class="facts"><div><dt>${esc(L("meanH"))}</dt><dd>${esc(mean(x.m))}</dd></div>${mean2(x.m)?`<div><dt>${esc(L("enH"))}</dt><dd>${esc(mean2(x.m))}</dd></div>`:""}${x.lv>0&&toneNames(x.r)?`<div><dt>${esc(L("toneH1"))}</dt><dd>${esc(toneNames(x.r))}</dd></div>`:""}<div><dt>${esc(L("status"))}</dt><dd><span class="dot s${s}" aria-hidden="true"></span> ${esc(L("stName")[s])}${m?` · ${esc(L("seenOk",m[0],m[1]))}`:""}</dd></div>${u?`<div><dt>${esc(L("inUnit"))}</dt><dd>${esc(L("unitN",u))}${x.lv===0?" · "+esc(unitName(0,u)):""}</dd></div>`:""}</dl>
    ${infoHTML(x)}${exHTML(x.ex)}</div>
    <div class="sheetbar">${u&&unitOpen(x.lv,u)?`<button class="btn" id="ws-u" type="button">${esc(L("practiceUnit",u))}</button>`:""}<button class="btn ghost" id="ws-c" type="button">${esc(back?L("back"):L("close"))}</button></div>`,null,{label:x.w});
  $("ws-c").onclick=()=>{ov.close();back&&back()};const pu=$("ws-u");if(pu)pu.onclick=()=>{ov.close();P.set.lv=x.lv;saveP();startGame({mode:"unit",unit:u,lv:x.lv})}}
// ---------- play ----------
let GAME=null;
async function startGame(o){Sound.unlock();let name=null;if(GAME&&GAME.active)return;
  if(o.mode==="daily"||o.mode==="room"){name=await askName();if(!name)return}
  if(!REMOTE&&o.mode==="room"){toast(L("e").room_local);return}
  const eng=REMOTE?API:LocalEngine(),lv=o.lv??LV();
  GAME={...o,lv,eng,active:true,busy:false,q:null,res:[],score:0,streak:0,label:"",timer:0,ans:[]};
  show("play");$("v-play").innerHTML=`<div class="empty"><span class="spin" aria-hidden="true"></span><span>${esc(L("loading"))}</span></div>`;
  if(REMOTE)core().catch(()=>{});
  let st;try{st=await eng.start({...o,lv,name})}catch(e){GAME.active=false;const c=e&&e.code;showError(e,["played","not_found","few","full","finished"].includes(c)?null:()=>{if(c==="name_taken")store.del("esqName");GAME=null;startGame(o)},c==="played"&&o.code?o.code:null);return}
  Object.assign(GAME,{n:st.n,lv:st.lv??lv,unit:st.unit||o.unit,official:st.official,day:st.day,sid:st.sid,score:st.score||0});GAME.label=modeLabel(GAME);
  window.BBMusic&&BBMusic.play("hsk",{fast:GAME.mode==="speed"});
  track(GAME.mode+"_start",{lv:GAME.lv,unit:GAME.unit});nextQ()}
function showError(e,retry,room){window.BBMusic&&BBMusic.stop();show("play");$("v-play").innerHTML=`<div class="card empty"><img src="${MASCOT}" alt=""><b>${esc(errMsg(e))}</b><div class="row">${retry?`<button class="btn" id="er-retry" type="button">${esc(L("retry"))}</button>`:""}${room?`<button class="btn" id="er-room" type="button">${esc(L("roomBoard"))}</button>`:""}<button class="btn ghost" id="er-home" type="button">${esc(L("home"))}</button></div></div>`;
  if(retry)$("er-retry").onclick=retry;if(room)$("er-room").onclick=()=>{GAME=null;openRoom(room)};$("er-home").onclick=()=>{GAME=null;go("home")}}
const NETERR=e=>!e||["net","no_api","busy","server"].includes(e.code);
async function call(fn,...a){if(GAME.busy)return null;GAME.busy=true;try{return await GAME.eng[fn](...a)}catch(e){
    if(fn==="answer"&&NETERR(e)){GAME.pendingAns={a:a[0]};return null}toast(errMsg(e),3000);if(e&&(e.code==="no_session"||e.code==="finished")){GAME.active=false;setTimeout(()=>{GAME=null;go("home")},900)}return null}finally{if(GAME)GAME.busy=false}}
async function nextQ(){const r=await call("next");if(!r)return;if(r.final){finish(r.final);return}GAME.q=r.q;GAME.fb=null;GAME.tq=performance.now();
  if(GAME.mode==="speed"){GAME.gleft=r.q.left;GAME.glimit=r.q.limit}else{GAME.left0=r.q.left;GAME.limit=r.q.limit}
  track("question_seen",{k:r.q.k,t:r.q.t});renderQ(true)}
// question text: the alphabet stage has its own wording per group
const qtText=q=>(q.lv===0&&((L("qt0")||{})[q.g]||{})[q.t])||L("qt")[q.t];
// word choices: Thai script (+ romanization) · j questions never show the reading in the choices
const thChoice=(c,lv,withRd)=>`<span class="nm stk">${TH(c.w,"jword")}${withRd&&c.r?rdHTML(c.r,lv,"sm"):""}</span>`;
function renderQ(fresh){const q=GAME.q,speed=GAME.mode==="speed",vow=q.lv===0&&q.g==="vow";
  let prompt="",sub="";
  if(q.t==="m"){prompt=`<div class="qword" lang="th">${esc(q.word)}</div>${rdHTML(q.reading,q.lv,"qrd")}`;sub=q.g==="mark"?"":sayBtn(q.word,q.word)}
  else if(q.t==="r"||q.t==="i")prompt=`<div class="qword" lang="th">${esc(q.word)}</div>`;   // reading/initial sound is the answer: never shown
  else if(q.t==="w")prompt=`<div class="qmean">${esc(mean(q.meaning))}</div><div class="qmean2">${esc(mean2(q.meaning))}</div>`;
  else if(q.t==="j")prompt=`<div class="qrom">${esc(q.reading)}</div>`;
  else prompt=`<div class="qsent" lang="th">${esc(q.sent).replace("＿＿",'<span class="blank" aria-label="blank">＿＿</span>')}</div>${q.sentTr?`<div class="qmean2 qstr">${esc(L("sentTrH"))}: ${esc(mean(q.sentTr))}</div>`:""}`;
  if(vow)prompt+=`<p class="vnote small">ⓘ ${esc(L("vowNote"))}</p>`;
  const ch=c=>q.t==="m"?`<span class="nm">${esc(mean(c))}</span>`:q.t==="r"||q.t==="i"?`<span class="nm"><span class="romc">${esc(q.t==="i"?soundTxt(c):c)}</span></span>`:thChoice(c,q.lv,q.t!=="j");
  $("v-play").innerHTML=`<div class="hud"><button class="iconbtn" id="p-exit" type="button" aria-label="${esc(L("exit"))}">✕</button><div class="lab"><b>${esc(GAME.label)}</b><small>${esc(q.n?L("qOf",q.k+1,q.n):L("qSpeed",q.k+1))}</small></div>
    <span class="score" aria-label="${esc(L("scoreU"))}"><span id="p-s">${fmt(GAME.score)}</span></span></div>
  <div class="tbar${speed?" gl":""}" id="p-tbar"><span class="trk"><i id="p-t"></i></span><span class="ts" id="p-tl" aria-hidden="true"></span></div>
  <div class="subhud"><span class="chip qt">${esc(L("qtIc")[q.t])} ${esc(L("qtShort")[q.t])}</span><span class="combo" id="p-combo">${q.streak>=2?"🔥 "+q.streak:""}</span></div>
  <article class="qcard jq tqq t-${q.t}" aria-labelledby="p-qt"><div class="qtop">${lvChip(q.lv,1)}<h2 id="p-qt" class="qask">${esc(qtText(q))}</h2>${sub}<span class="pot" title="${esc(L("potential"))}">+${fmt(q.potential)}</span></div>
    <div class="qbody">${prompt}</div></article>
  <div id="p-act"><div class="choices jch${q.t==="m"?" long":""}" role="group" aria-label="${esc(L("choicesL"))}">${q.choices.map((c,i)=>`<button type="button" class="ch" data-i="${i}" ${q.removed.includes(i)?'disabled aria-disabled="true"':""}><span class="L" aria-hidden="true">${i+1}</span>${ch(c)}</button>`).join("")}</div>
    <div class="hintrow"><button class="btn ghost sm" id="p-hint" type="button" ${q.hint?"disabled":""}>💡 ${esc(L("fifty"))} <small>${esc(L("fiftyCost"))}</small></button></div></div>
  <div id="p-fb"></div><div id="p-nx" class="actdock sticky"></div>`;
  q.removed.forEach(i=>{const b=document.querySelector(`.ch[data-i="${i}"]`);if(b)b.classList.add("cut")});
  document.querySelectorAll(".ch").forEach(b=>b.onclick=()=>choose(+b.dataset.i));$("p-hint").onclick=hint;$("p-exit").onclick=exitGame;bindSay($("v-play"));
  if(fresh!==false){const f=document.querySelector(".ch:not(:disabled)");f&&setTimeout(()=>f.focus({preventScroll:true}),60)}
  startTimer()}
function startTimer(){cancelAnimationFrame(GAME.timer);const bar=$("p-t"),tb=$("p-tbar"),tl=$("p-tl"),speed=GAME.mode==="speed",t0=GAME.tq;let lastS=-1;
  const lim=speed?GAME.glimit:GAME.limit,left0=speed?GAME.gleft:GAME.left0;
  const step=()=>{if(!GAME||!GAME.q||GAME.fb)return;const left=Math.max(0,left0-(performance.now()-t0)/1000);
    if(bar)bar.style.transform=`scaleX(${Math.min(1,left/lim)})`;if(tb)tb.classList.toggle("low",left<=(speed?10:5));window.BBMusic&&BBMusic.urgent(left<=(speed?10:5));const sec=Math.ceil(left);if(tl&&sec!==lastS){tl.textContent=sec+"s";if(speed&&sec<=5&&sec>0&&lastS!==-1)Sound.play("tick");lastS=sec}
    if(left<=0){answer({why:"timeout"});return}GAME.timer=requestAnimationFrame(step)};GAME.timer=requestAnimationFrame(step)}
async function hint(){if(!GAME||GAME.fb||GAME.q.hint)return;Sound.play("hint");const r=await call("hint");if(!r)return;
  const keep={tq:GAME.tq};GAME.q=r.q;GAME.tq=keep.tq;track("hint_used");renderQ(false);const f=document.querySelector(".ch:not(:disabled)");f&&f.focus({preventScroll:true})}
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
function wordCard(w,o={}){return `<div class="wcard n${w.lv}"><div class="wtop"><span class="jw"><b lang="th">${esc(w.w)}</b>${romHTML(w.r)}</span>${sayW(w)}${lvChip(w.lv,1)}</div>
  <p class="wm"><b>${esc(mean(w.m))}</b><small>${esc(mean2(w.m))}</small></p>${infoHTML(w)}${w.ex&&o.ex!==false?exHTML(w.ex):""}</div>`}
function applyAnswer(r,a,picked){GAME.fb=r;const q0=GAME.q;
  const show=(c)=>q0.t==="m"?mean(c):q0.t==="i"?soundTxt(c):q0.t==="r"?c:c.w+(c.r?" ("+c.r+")":"");
  GAME.ans[q0.k]={t:q0.t,yours:picked!=null?show(q0.choices[picked]):null,answer:show(q0.choices[r.correct])};
  GAME.res.push({ok:r.ok});const prev=GAME.score;GAME.score=r.score;GAME.streak=r.streak;
  document.querySelectorAll(".ch").forEach((b,k)=>{b.disabled=true;if(k===r.correct)b.classList.add("right");else if(k===picked&&!r.ok)b.classList.add("wrong");else b.classList.add("fade")});
  const hb=$("p-hint");if(hb)hb.parentElement.remove();
  countUp($("p-s"),prev,GAME.score,500);
  if(r.ok){Sound.play(r.streak>0&&r.streak%5===0?"combo":"correct");popText("+"+fmt(r.breakdown.total))}else Sound.play("wrong");
  track(r.ok?"answer_correct":"answer_wrong",{t:q0.t});
  const z=r.breakdown,parts=["base","levelBonus","hintPenalty","speedBonus","streakBonus"].filter(k=>z[k]).map(k=>`<span>${esc(L("bk")[k])} <b>${k==="hintPenalty"?"−":"+"}${fmt(z[k])}</b></span>`).join("");
  const speed=GAME.mode==="speed";
  $("p-fb").innerHTML=`<section class="fbk ${r.ok?"ok":"no"}" role="status" aria-live="polite"><div class="fbh"><b>${r.ok?"✓ "+esc(L("okMsg")[r.streak%L("okMsg").length]):r.why==="timeout"?"⏳ "+esc(L("timeout")):"✗ "+esc(L("no"))}</b><span class="reward ${r.ok?"":"zero"}">${r.penalty?`−${r.penalty}s`:"+"+(r.ok?fmt(z.total):"0")}</span></div>
    ${wordCard(r.word,{ex:!speed})}${r.ok&&parts&&!speed?`<div class="bk">${parts}</div>`:""}</section>`;
  bindSay($("p-fb"));
  const cb=$("p-combo");if(cb)cb.textContent=r.streak>=2?"🔥 "+r.streak:"";
  if(speed&&r.left!=null){GAME.gleft=r.left;GAME.tq=performance.now()}
  $("p-nx").innerHTML=`<button class="btn xl block" id="p-next" type="button">${esc(r.last?L("seeResult"):L("next"))}</button>`;
  const nb=$("p-next");nb.onclick=()=>{if(r.last)finish(r.final);else nextQ()};
  if(speed&&!r.last){// Speed Run: auto-advance (the global clock keeps running)
    GAME.auto=setTimeout(()=>{if(GAME&&GAME.fb===r)nextQ()},r.ok?650:1500)}
  setTimeout(()=>{nb.focus({preventScroll:true});if(!speed)$("p-fb").scrollIntoView({block:"nearest",behavior:reduced()?"auto":"smooth"})},60)}
async function exitGame(){patchBBR();if(GAME&&!(window.BBResult&&BBResult.confirm?await BBResult.confirm({text:L("exitAsk")}):confirm(L("exitAsk"))))return;if(VIEW!=="play")return;if(GAME){cancelAnimationFrame(GAME.timer);clearTimeout(GAME.auto)}GAME=null;go("home")}
// shortcuts: 1–4 answer · H lifeline
document.addEventListener("keydown",e=>{if(VIEW!=="play"||!GAME||!GAME.q||document.body.classList.contains("modal"))return;const t=e.target;if(t&&/INPUT|TEXTAREA|SELECT/.test(t.tagName))return;
  if(!GAME.fb&&/^[1-4]$/.test(e.key)){e.preventDefault();choose(+e.key-1)}else if(!GAME.fb&&(e.key==="h"||e.key==="H")){e.preventDefault();hint()}});
// ---------- end of round ----------
const ACH=[["first","🌱",s=>P.runs>=1],["daily1","☀️",s=>s.mode==="daily"&&s.official!==false],["perfect","💯",s=>s.perfect],["streak10","🔥",s=>s.best>=10],["speed20","⚡",()=>Object.values(P.best.speed).some(v=>v>=20)],
  ["mast50","📗",()=>mastAll()>=50],["mast300","📚",()=>mastAll()>=300],["mast1000","🛕",()=>mastAll()>=1000],["unit5","🗺️",()=>LVS.some(l=>unitsDone(l)>=5)],["day7","📅",()=>P.streak.best>=7],["tones","🎵",s=>s.lv===0&&s.n>=10&&s.ok/s.n>=.8],["duel","⚔️",()=>P.cnt.made>=1]];
function checkAch(s){const got=[];for(const [id,,f] of ACH){if(!P.ach[id]){let ok=false;try{ok=f(s||{})}catch(e){}if(ok){P.ach[id]=Date.now();got.push(id)}}}return got}
let RESULT=null;
function finish(fin){if(!GAME)return;window.BBMusic&&BBMusic.stop(.8);cancelAnimationFrame(GAME.timer);clearTimeout(GAME.auto);const g=GAME;g.active=false;GAME=null;
  P=loadP();MEM=store.get(MKEY,{});
  const before={pts:P.pts,rank:rankOf(P.pts),lv:lvStats(g.lv),mast:mastAll()},st0=new Map((fin.res||[]).map(r=>[r.id,stOf(r.id)]));
  (fin.res||[]).forEach(r=>{memAdd(r);if(r.ok){if(!r.hint)P.cnt.nohint++;if(r.t<2)P.cnt.fast++}});
  const newMast=(fin.res||[]).filter(r=>st0.get(r.id)!==2&&stOf(r.id)===2).map(r=>r.word);
  P.pts+=fin.score;P.runs++;if(fin.perfect)P.cnt.perfect++;
  let stars=0,cleared=false;
  if(g.mode==="unit"){const n=fin.n||1,ok=fin.ok;stars=ok>=Math.ceil(n*.9)?3:ok>=Math.ceil(n*.7)?2:ok>=Math.ceil(n*.5)?1:0;cleared=stars>0;const u=P.units[g.lv]||(P.units[g.lv]={});u[g.unit]=Math.max(u[g.unit]||0,stars)}
  let streakUp=false;const day=fin.day||dayKeyTH(),dk=day+":"+g.lv;
  if(g.mode==="daily"&&fin.official!==false&&!P.daily[dk]){P.daily[dk]={s:fin.score,ok:fin.ok,n:fin.n};
    const s=P.streak,gap=s.last?dayIdx(day)-dayIdx(s.last):99;s.count=gap===1?s.count+1:gap===0?s.count:1;s.last=day;s.best=Math.max(s.best,s.count);streakUp=gap!==0;
    const ks=Object.keys(P.daily).sort();while(ks.length>300)delete P.daily[ks.shift()];track("daily_complete",{lv:g.lv,s:fin.score})}
  let record=false;if(g.mode==="speed"&&fin.ok>(P.best.speed[g.lv]||0)){record=(P.best.speed[g.lv]||0)>0;P.best.speed[g.lv]=fin.ok}
  const achs=checkAch({mode:g.mode,perfect:fin.perfect,best:fin.bestStreak,official:fin.official,lv:g.lv,ok:fin.ok,n:fin.n});
  const pbKey=g.mode==="daily"?"daily"+g.lv:g.mode==="unit"?`u${g.lv}:${g.unit}`:g.mode==="room"||g.mode==="review"?null:g.mode+g.lv,prevBest=pbKey?(+P.pb[pbKey]||0):0;let cmp=null;
  if(pbKey&&!(g.mode==="daily"&&fin.official===false)){if(fin.score>prevBest){cmp=prevBest>0?{kind:"pb",current:fin.score,previous:prevBest}:(fin.score>0?{kind:"first",current:fin.score}:null);P.pb[pbKey]=fin.score}
    else if(prevBest>0&&fin.score>0&&fin.score>=prevBest*.8)cmp={kind:"near",current:fin.score,best:prevBest};else if(prevBest>0)cmp={kind:"keep",best:prevBest}}
  saveP();saveM();track("run_complete",{mode:g.mode,lv:g.lv,s:fin.score});
  const after={pts:P.pts,rank:rankOf(P.pts),lv:lvStats(g.lv),mast:mastAll()};
  RESULT={g,fin,before,after,stars,cleared,record,streakUp,achs,cmp,newMast};renderResult();history.replaceState(null,"","#/result");
  try{window.dispatchEvent(new CustomEvent("beepbloom:progress",{detail:{game:"tq",finished:true,achievement:achs.length>0,daily:g.mode==="daily"&&fin.official!==false,delay:3200}}))}catch(e){}}
function resultCfg(R){const {g,fin,before,after}=R,n=fin.n||fin.ok,acc=n?fin.ok/n:0,isSpeed=g.mode==="speed",cmp=R.cmp;
  const pct=isSpeed?(fin.ok>=25?1:fin.ok>=18?.9:fin.ok>=12?.75:fin.ok>=6?.55:.2):acc;
  const tk=BBResult.tone(pct,{near:cmp&&cmp.kind==="near"&&pct<.9});let title=BBResult.titleOf(tk);
  if(g.mode==="room"&&fin.rank&&fin.total>=2)title=fin.rank===1?L("rsWin"):L("rsLose");
  const masc={perfect:"great",amazing:"cheer",great:"score",nice:"thumbs",again:"think",close:"oh"}[tk]||"great";
  const eyebrow=g.mode==="daily"?(fin.official===false?L("rsDailyPrac"):L("rsDailyDone",g.lv)):g.mode==="unit"?(R.cleared?L("rsUnitDone",g.unit):L("rsUnitFail",Math.ceil((fin.n||10)*.5),fin.n||10))+" · "+lvT(g.lv):g.label;
  const chips=[];if(g.mode==="unit")chips.push({t:"★".repeat(R.stars)+"☆".repeat(3-R.stars),cls:"gold"});if(fin.perfect)chips.push({t:"✨ "+L("perfect",fmt(fin.perfectBonus)),cls:"gold"});
  if(R.record)chips.push({t:L("newRecord"),cls:"gold"});if(g.mode==="daily"&&fin.official===false)chips.push({t:L("rsPracticeOnly"),cls:"cy"});if(after.rank>before.rank)chips.push({t:L("rankUp",rankName(after.rank)),cls:"gold"});
  if(R.streakUp&&P.streak.count>1)chips.push({t:"🔥 "+L("streakDays",P.streak.count),cls:"gold"});
  const stats=[{v:isSpeed?String(fin.ok):Math.round(acc*100)+"%",l:isSpeed?L("kSpeedOk"):L("kAcc")},{v:fin.avg!=null?L("sec",fin.avg.toFixed(1)):"—",l:L("kAvg")},{v:"×"+fin.bestStreak,l:L("kStreak")},{v:String(fin.hints),l:L("kHints")}];
  const N=G?G.unitsOf(g.lv).length:0,nu=nextUnit(g.lv,N||1);let prim;
  if(g.mode==="room")prim={label:L("rematch"),icon:"⚔️",onClick:()=>rematch(g)};
  else if(g.mode==="unit")prim=R.cleared?(g.unit<N?{label:L("ctaNextUnit",g.unit+1),icon:"🗺️",onClick:()=>startGame({mode:"unit",lv:g.lv,unit:g.unit+1})}:{label:L("ctaPath"),icon:"🗺️",onClick:()=>go("path")}):{label:L("ctaTry"),icon:"↻",onClick:()=>startGame({mode:"unit",lv:g.lv,unit:g.unit})};
  else if(g.mode==="daily")prim={label:L("ctaPathGo",nu),icon:"🗺️",onClick:()=>startGame({mode:"unit",lv:g.lv,unit:nu})};
  else if(g.mode==="review"){const ids=wrongIds(null);prim=ids.length>=3?{label:L("ctaReviewMore",ids.length),icon:"🔁",onClick:()=>startGame({mode:"review",ids:ids.slice(0,40)})}:{label:L("ctaPathGo",nu),icon:"🗺️",onClick:()=>startGame({mode:"unit",lv:g.lv,unit:nu})}}
  else prim={label:cmp&&cmp.kind==="near"||isSpeed?L("ctaTry"):L("ctaAgain"),icon:"↻",onClick:()=>startGame({mode:g.mode,lv:g.lv,types:g.types})};
  const prog=[];
  prog.push({label:L("progMast",g.lv),from:before.lv.mast,to:after.lv.mast,max:after.lv.n,fmt:v=>fmt(v),delta:after.lv.mast>before.lv.mast?L("rsNewMast",after.lv.mast-before.lv.mast):""});
  const nextAt=RANK_AT[after.rank+1],base=RANK_AT[after.rank];
  prog.push({label:L("progRank")+": "+rankName(after.rank),from:after.rank>before.rank?base:before.pts,to:after.pts,max:nextAt||after.pts,text:fmt(after.pts)+(nextAt?" / "+fmt(nextAt):""),fmt});
  let ranking=null;
  if(g.mode==="daily")ranking={title:L("rsToday",g.lv),main:fin.rank?"#"+fin.rank:"",sub:fin.better!=null?L("topPct",fin.better):fin.total?L("rsRankOf",fin.rank,fin.total):"",note:fin.official===false?L("practiceNote"):!REMOTE?L("boardOff"):"",
    daily:{streakLabel:L("dayStreak"),streak:"🔥 "+P.streak.count,tomorrow:L("rsTomorrow"),resetAt:nextMidnightTH()},link:REMOTE?{label:L("rsViewBoard"),onClick:()=>go("board")}:null};
  else if(g.mode==="room")ranking={title:L("roomBoard"),main:fin.rank?"#"+fin.rank:"",sub:fin.total?L("rsRankOf",fin.rank,fin.total):""};
  let goal=null;const wr=(fin.res||[]).filter(r=>!r.ok).length;
  if(cmp&&cmp.kind==="near")goal={icon:"🏆",title:L("rsGoalPB"),text:L("rsGoalPBT",fmt(cmp.best-cmp.current)),pct:100*cmp.current/cmp.best};
  else if(wr>=2&&g.mode!=="review")goal={icon:"🔁",title:L("rsGoalFix"),text:L("rsGoalFixT",wr),pct:100*(n-wr)/Math.max(1,n)};
  else if(nextAt)goal={icon:"🌱",title:L("rsGoalRank"),text:L("rankNext",fmt(nextAt-after.pts),rankName(after.rank+1)),pct:100*(after.pts-base)/(nextAt-base)};
  const rw=[];if(R.newMast.length)rw.push(`<p style="margin:0;color:var(--bbr-mut);font-size:13.5px">🌸 ${esc(L("newMastH",R.newMast.length))}</p><div class="mchips">${R.newMast.slice(0,12).map(w=>`<span class="mchip"><span lang="th">${esc(w.w)}</span><small>${esc(mean(w.m))}</small></span>`).join("")}</div>`);
  if(R.achs.length)rw.push(`<div class="achs">${R.achs.map(id=>{const a=ACH.find(x=>x[0]===id);return `<div class="ach"><span class="e" aria-hidden="true">${a[1]}</span><b>${esc(L("achs")[id][0])}</b><small>${esc(L("achs")[id][1])}</small></div>`}).join("")}</div>`);
  const more=[];if(REMOTE&&g.mode==="daily")more.push({label:L("rsViewBoard"),icon:"🏆",onClick:()=>go("board")});
  if(wr&&g.mode!=="review")more.push({label:L("mReview"),icon:"🔁",onClick:()=>{const ids=(fin.res||[]).filter(r=>!r.ok).map(r=>r.id).concat(wrongIds(null)).filter((x,i,a)=>a.indexOf(x)===i);startGame({mode:"review",ids:ids.slice(0,40)})}});
  if(g.mode==="daily")more.push({label:L("dailyPractice"),icon:"🔁",onClick:()=>startGame({mode:"daily"})});
  if(g.mode!=="speed")more.push({label:L("mSpeed"),icon:"⚡",onClick:()=>startGame({mode:"speed",lv:g.lv})});
  more.push({label:L("bookH"),icon:"📖",onClick:()=>go("book")},{label:L("rsHome"),icon:"🏠",onClick:()=>go("home")},{label:L("rsOther"),icon:"🎮",onClick:()=>{location.href=LINKS.home}});
  const celebrate=fin.perfect||(cmp&&cmp.kind==="pb")||after.rank>before.rank||R.achs.length||R.stars===3?(after.rank>before.rank||fin.perfect?"big":true):false;
  const sd=shareData();
  return {theme:"hsk",tone:tk,eyebrow,title,who:myName()||"",fmt,mascot:MASC[masc]||MASC.great,score:{value:fin.score,label:L("rsScore")},scoreSub:isSpeed?L("rsSpeedOk",fin.ok):L("rsOk",fin.ok,n),compare:cmp,chips,stats,
    primary:prim,secondary:[{label:L("ctaChallenge"),icon:"⚔️",onClick:()=>challengeFromRun()},{label:L("ctaShare"),icon:"📤",kind:"share"}],
    share:{getCard:story=>drawCard(story),fileName:story=>cardName(story),text:sd.text,short:sd.short,caption:sd.text+"\n\n"+L("tags"),url:sd.u,alt:L("cardAlt"),save:DL?(blob,name)=>DL.save({filename:name,data:blob}):null,onShared:t=>track("share_target",{t})},
    progress:prog,ranking,nextGoal:goal,rewards:rw.length?{title:L("rsRewards"),html:rw.join("")}:null,
    review:{ok:fin.ok,wrong:(fin.res||[]).length-fin.ok,items:()=>(fin.res||[]).map((r,k)=>{const a=g.ans[k]||{},w=r.word||{};return {ok:r.ok,q:`${k+1}. ${w.w||""}${w.r?" ("+w.r+")":""} · ${(L("qtShort")||{})[r.ty]||""}`,yours:a.yours!=null?a.yours:r.why==="timeout"?L("timeout"):"—",answer:a.answer||mean(w.m),note:mean(w.m)+(mean2(w.m)?" · "+mean2(w.m):""),pts:r.pts?"+"+fmt(r.pts):""}})},
    more,celebrate,sound:()=>Sound.play(after.rank>before.rank?"rank":"win")}}
function cardName(story){const d=new Date(),p=k=>String(k).padStart(2,"0");return `beepbloom-thai-quiz_${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${story?"_story":""}.png`}
function renderResult(){const R=RESULT;if(!R){go("home");return}show("result");patchBBR();
  $("v-result").innerHTML=`<div id="r-bbr"></div><p class="disc">${esc(L("disclaimer"))}</p>`;
  BBResult.render($("r-bbr"),resultCfg(R));
  if(R.g.mode==="room")showRoomBoard(R.g.code,true)}
// BBResult only knows th/en: on this page its "th" slot carries the current UI language (this page never shows Thai UI)
function patchBBR(){const B=window.BBResult;if(!B||!B.strings||!B.strings.en)return;const S=B.strings;if(!S._en)S._en=S.en;const x=L("bbr")||{};const loc=Object.assign({},S._en,x);loc.titles=Object.assign({},S._en.titles,x.titles||{});S.th=loc}
// ---------- share card (drawn on device) ----------
const SITE="__SITE__",REALWEB=/^https?:$/.test(location.protocol)&&!/claude|anthropic|localhost|127\.0\.0\.1/.test(location.hostname);
const lgQ=sep=>UI==="en"?"":sep+"lang="+UI;
const siteBase=()=>REALWEB?location.origin:SITE,GAMEURL=()=>siteBase()+"/games/thai-quiz"+lgQ("?");
const roomLink=code=>siteBase()+"/games/thai-quiz?room="+code+lgQ("&");
const shareUrl=()=>RESULT&&RESULT.g.mode==="room"&&RESULT.g.code?roomLink(RESULT.g.code):GAMEURL();
let DL=null;try{window.claude&&window.claude.use&&window.claude.use("downloads").then(d=>{DL=d}).catch(()=>{})}catch(e){}
const copyTxt=async(t,tip)=>{try{await navigator.clipboard.writeText(t);toast(tip||L("copied"),2600);return true}catch(e){toast(L("tipNoCopy"),2600);return false}};
function shareData(){const R=RESULT,{g,fin}=R,u=shareUrl();const grid=g.mode==="speed"?"🌱".repeat(Math.min(fin.ok,15)):(fin.res||[]).map(r=>r.ok?(r.hint?"🟨":"🟩"):"🟥").join("");
  const d={name:myName()||"",s:fmt(fin.score),m:g.label,lv:g.lv,grid,score:g.mode==="speed"?`${fin.ok} ✓`:`${fin.ok}/${fin.n}`,rank:rankName(R.after.rank),mast:R.after.mast,u};return {u,text:L("shareText",d),short:L("shareX",d)}}
const loadImg=src=>new Promise(r=>{if(!src)return r(null);const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src});
const CJK='"PingFang SC","Hiragino Sans","Apple SD Gothic Neo","Microsoft YaHei","Yu Gothic","Malgun Gothic","Noto Sans CJK SC",sans-serif';
async function drawCard(story){const R=RESULT,{g,fin,after}=R;const W=1080,H=story?1920:1350,c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d");
  try{await Promise.all(['700 64px "Fredoka"','600 40px "Mitr"'].map(f=>document.fonts.load(f)))}catch(e){}
  const bg=x.createLinearGradient(0,0,W,H);bg.addColorStop(0,"#140f2a");bg.addColorStop(.6,"#2c1840");bg.addColorStop(1,"#0f2a3a");x.fillStyle=bg;x.fillRect(0,0,W,H);
  const glow=(cx,cy,r,col)=>{const gg=x.createRadialGradient(cx,cy,0,cx,cy,r);gg.addColorStop(0,col);gg.addColorStop(1,"rgba(0,0,0,0)");x.fillStyle=gg;x.fillRect(0,0,W,H)};glow(W*.2,H*.15,520,"rgba(242,177,52,.30)");glow(W*.9,H*.45,480,"rgba(232,96,122,.2)");glow(W*.5,H,620,"rgba(63,184,160,.18)");
  const F=(w,sz,fam)=>`${w} ${sz}px ${fam||'"Fredoka", Mitr, '+CJK}`,FM=(w,sz)=>F(w,sz,"Mitr, "+CJK);x.textAlign="center";
  const cov=await loadImg(COVER);const top=story?140:60,cw=W-120,ch=Math.round(cw*720/1280);
  if(cov){x.save();x.beginPath();x.roundRect(60,top,cw,ch,36);x.clip();x.drawImage(cov,60,top,cw,ch);x.restore();x.strokeStyle="rgba(255,214,150,.5)";x.lineWidth=3;x.beginPath();x.roundRect(60,top,cw,ch,36);x.stroke()}
  const by=top+ch+(story?90:50),bx=110,bw=W-220,bh=story?620:520;
  x.fillStyle="rgba(255,255,255,.08)";x.strokeStyle="rgba(255,214,150,.5)";x.lineWidth=3;x.beginPath();x.roundRect(bx,by,bw,bh,44);x.fill();x.stroke();
  const LC={0:"#f2b134",1:"#e8607a",2:"#3fb8a0",3:"#4f8fe0",4:"#8f6ee8",5:"#d0589c"};x.fillStyle=LC[g.lv]||"#f2b134";x.beginPath();x.roundRect(W/2-90,by-34,180,68,34);x.fill();x.fillStyle="#fff";x.font=F("700",44);x.fillText(lvT(g.lv),W/2,by+15);
  x.fillStyle="#f2e2cf";x.font=FM("600",36);x.fillText(modeName(g),W/2,by+90);
  x.fillStyle="#fff";x.font=F("700",140);x.fillText(fmt(fin.score),W/2,by+240);x.fillStyle="#d9c8b6";x.font=FM("600",32);x.fillText(L("ptsU").toUpperCase(),W/2,by+288);
  const k=[[g.mode==="speed"?fin.ok+"":fin.acc+"%",g.mode==="speed"?L("kSpeedOk"):L("kAcc")],["🔥 "+fin.bestStreak,L("kStreak")],["🌱 "+fmt(after.mast),L("mastShort")]];
  k.forEach(([v,l],i)=>{const cx=bx+bw*(i+.5)/3;x.fillStyle="#ffd23f";x.font=F("700",56);x.fillText(v,cx,by+390);x.fillStyle="#d9c8b6";x.font=FM("500",28);x.fillText(l,cx,by+432)});
  x.fillStyle="#fff";x.font=FM("600",38);const nm=(myName()||"").slice(0,20);if(nm)x.fillText(nm+" · "+rankName(after.rank),W/2,by+bh-40);
  const dy=by+bh+(story?150:100);x.fillStyle="#ffd23f";x.font=F("700",54);x.fillText(L("cardDare"),W/2,dy);
  x.fillStyle="#9fe8d8";x.font=FM("600",34);x.fillText(shareUrl().replace(/^https?:\/\//,""),W/2,dy+56);
  return await new Promise(r=>c.toBlob(r,"image/png"))}
// ---------- duel a friend (rooms) ----------
async function challengeFromRun(){const R=RESULT;if(!REMOTE){toast(L("e").room_local,3000);return}const host=await askName();if(!host)return;
  try{const room=await apiCall("/api/tq/rooms",{pid:pid(),host,sid:R.g.sid,label:R.g.label});P.cnt.made++;checkAch({});saveP();track("challenge_created",{from:"result"});showRoomCreated(room)}catch(e){toast(errMsg(e),3000)}}
__QR__
function showRoomCreated(room){remRoom(room.code,room.host);const link=roomLink(room.code);let qr="";try{qr=qrSVG(link)}catch(e){}
  const ov=overlay(`<h2>⚔️ ${esc(L("roomMade"))}</h2><p class="small muted">${esc(room.label||lvT(room.lv))} · ${room.n} ${esc(L("qU"))}</p><div class="code" aria-label="${esc(L("roomCode"))}">${room.code.slice(0,3)}-${room.code.slice(3)}</div>
    ${qr?`<div class="qr">${qr}</div>`:""}<div class="btnrow2"><button class="btn" id="rc-share" type="button">${esc(L("shareLink"))}</button><button class="btn ghost" id="rc-copy" type="button">${esc(L("copyLink"))}</button></div>
    ${room.top?"":`<button class="btn block" id="rc-play" type="button">${esc(L("playRoom"))}</button>`}<button class="btn ghost block" id="rc-close" type="button">${esc(L("close"))}</button>`,null,{label:L("roomMade")});
  const text=L("roomShare",room.top?fmt(room.top.score):"",room.label||lvT(room.lv),link);
  $("rc-copy").onclick=()=>copyTxt(link);
  $("rc-share").onclick=async()=>{if(navigator.share){try{await navigator.share({text,url:link});return}catch(e){}}copyTxt(text)};
  const pl=$("rc-play");if(pl)pl.onclick=()=>{ov.close();startGame({mode:"room",code:room.code,lv:room.lv})};$("rc-close").onclick=()=>ov.close()}
function renderRoomHub(){show("room");setTimeout(recentRooms,0);const lv=LV();
  $("v-room").innerHTML=`<button class="btn ghost sm back" type="button" id="rm-back">← ${esc(L("back"))}</button><div class="ph"><h2>⚔️ ${esc(L("roomH"))}</h2><p class="muted small">${esc(L("roomS"))}</p></div>
  <section class="card stack"><h3>${esc(L("roomCreateH"))}</h3>${lvSeg("rm-lv",lv)}<label class="small" for="rm-type">${esc(L("typesH"))}</label><select id="rm-type"><option value="">🎲 ${esc(L("typeMix"))}</option>${tyK(lv).map(t=>`<option value="${t}">${esc(L("qtIc")[t]+" "+L("qtShort")[t])}</option>`).join("")}</select>
    <button class="btn" id="rm-make" type="button">${esc(L("roomCreate"))}</button><div class="msg" id="rm-msg" role="alert"></div></section>
  <form class="card stack" id="rm-join" autocomplete="off"><h3>🔑 ${esc(L("joinH"))}</h3><div class="joinrow"><input id="rm-code" type="text" maxlength="7" inputmode="text" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go" placeholder="BEE-582" aria-label="${esc(L("roomCode"))}"><button class="btn" type="submit">${esc(L("joinBtn"))}</button></div><div class="msg" id="rm-jmsg" role="alert"></div></form>
  ${REMOTE?"":`<p class="small muted">${esc(L("e").room_local)}</p>`}`;
  bindSeg("rm-lv",()=>renderRoomHub());$("rm-back").onclick=()=>go("home");
  $("rm-make").onclick=async()=>{if(!REMOTE){$("rm-msg").textContent=L("e").room_local;return}const host=await askName();if(!host)return;const t=$("rm-type").value;
    try{const room=await apiCall("/api/tq/rooms",{pid:pid(),host,lv:LV(),types:t?[t]:[]});P.cnt.made++;checkAch({});saveP();track("challenge_created",{from:"hub"});showRoomCreated(room)}catch(e){$("rm-msg").textContent=errMsg(e)}};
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
  try{room=await apiGet("/api/tq/rooms/"+code);remRoom(room.code||code,room.host)}catch(e){if(e&&e.status===404)forgetRoom(code);$("v-room").innerHTML=`<div class="card empty"><img src="${MASCOT}" alt=""><b>${esc(errMsg(e))}</b><button class="btn" id="ro-h" type="button">${esc(L("home"))}</button></div>`;$("ro-h").onclick=()=>go("home");return}
  $("v-room").innerHTML=`<section class="card hero-r"><small class="eyebrow"><span lang="th">ภาษาไทย</span> DUEL · ${room.code.slice(0,3)}-${room.code.slice(3)}</small><h2>${esc(L("challenged",room.host))}</h2><p class="small muted">${lvChip(room.lv,1)} ${esc(room.label||L("lvName")[room.lv])} · ${room.n} ${esc(L("qU"))} · ${esc(L("roomPlayers",room.players))}</p>
    ${room.top?`<p class="small">${esc(L("roomTop"))}</p><div class="who">${esc(room.top.name)}</div><div class="amt"><span>${fmt(room.top.score)}</span><small>${esc(L("ptsU"))}</small></div>`:""}<p class="muted">${esc(L("canBeat"))}</p></section>
    <div class="actdock"><button class="btn xl block" id="ro-acc" type="button">${esc(L("accept"))}</button></div><div id="ro-board"></div>`;
  $("ro-acc").onclick=()=>{track("challenge_accepted");startGame({mode:"room",code,lv:room.lv})};showRoomBoard(code,false)}
async function showRoomBoard(code,inResult){if(!REMOTE||!code)return;let j;try{j=await apiGet(`/api/tq/rooms/${code}/scores?pid=${pid()}`)}catch(e){return}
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
  $("rb-re").onclick=()=>rematch({lv:LV()});startRoomPoll(code,inResult)}
let RPOLL=null;
function stopRoomPoll(){if(RPOLL){clearInterval(RPOLL.t);RPOLL=null}}
function startRoomPoll(code,inResult){if(RPOLL&&RPOLL.code===code)return;stopRoomPoll();const v=VIEW;RPOLL={code,t:setInterval(()=>{if(VIEW!==v||document.hidden)return;showRoomBoard(code,inResult)},15000)}}
async function rematch(g){if(!REMOTE){toast(L("e").room_local,3000);return}const host=await askName();if(!host)return;
  try{const room=await apiCall("/api/tq/rooms",{pid:pid(),host,lv:g.lv??LV()});P.cnt.made++;saveP();track("challenge_created",{from:"rematch"});showRoomCreated(room)}catch(e){toast(errMsg(e),3000)}}
// ---------- ranking ----------
let BTAB="today";
async function renderBoard(){show("board");const lv=LV();$("v-board").innerHTML=`<div class="ph"><h2>${esc(L("boardH"))}</h2><p class="muted small">${esc(L("boardS"))}</p></div>${lvSeg("b-lv",lv)}
  <div class="seg wide" role="tablist"><button role="tab" id="b-today" aria-selected="${BTAB==="today"}">${esc(L("today"))}</button><button role="tab" id="b-week" aria-selected="${BTAB==="week"}">${esc(L("week"))}</button></div><div id="b-list"><div class="empty"><span class="spin" aria-hidden="true"></span></div></div><p class="small muted" id="b-me"></p>`;
  bindSeg("b-lv",()=>renderBoard());$("b-today").onclick=()=>{BTAB="today";renderBoard()};$("b-week").onclick=()=>{BTAB="week";renderBoard()};
  const el=$("b-list");if(!REMOTE){el.innerHTML=`<div class="card empty"><img src="${MASCOT}" alt="">${esc(L("boardOff"))}</div>`;return}
  let j;try{j=await apiGet(`/api/tq/board?type=${BTAB}&lv=${lv}&pid=${pid()}`)}catch(e){el.innerHTML=`<div class="card empty"><img src="${MASCOT}" alt="">${esc(errMsg(e))}<button class="btn sm" id="b-retry" type="button">${esc(L("retry"))}</button></div>`;$("b-retry").onclick=renderBoard;return}
  if(VIEW!=="board"||LV()!==lv)return;
  if(!j.list.length){el.innerHTML=`<div class="card empty"><img src="${MASCOT}" alt="">${esc(L("boardEmpty",lv))}<button class="btn sm" id="b-play" type="button">${esc(L("playDaily"))}</button></div>`;$("b-play").onclick=()=>startGame({mode:"daily"});return}
  const md=["🥇","🥈","🥉"];let r=0;el.innerHTML=`<ol class="lb">${j.list.map(p=>{const lab=p.flag?"🚩":r<3?md[r]:r+1;r++;return `<li class="${p.me?"me":""}"><span class="rk" ${p.flag?`title="${esc(L("flag"))}"`:""}>${lab}</span><span class="nm">${esc(p.name)}${p.me?` · ${esc(L("you"))}`:""}<small>${BTAB==="week"?esc(L("days",p.days)):p.ok+"/"+(p.n||10)+" · 💡"+(p.hints||0)}</small></span><span class="sc">${fmt(p.score)}</span></li>`}).join("")}</ol>`;
  if(j.me&&!j.list.some(p=>p.me))$("b-me").textContent=L("mine",j.me.rank,j.total)}
// ---------- settings ----------
function renderSettings(){show("settings");const F=P.set.read||"auto";
  $("v-settings").innerHTML=`<button class="btn ghost sm back" type="button" id="s-back">← ${esc(L("back"))}</button><div class="ph"><h2>${esc(L("setH"))}</h2></div>
  <section class="card stack"><h3>🌐 ${esc(L("langH"))}</h3><p class="small muted">${esc(L("langS"))}</p>${langSeg("s-lg")}</section>
  <section class="card stack"><h3>${esc(L("lvH"))}</h3>${lvSeg("s-lv",LV())}</section>
  <section class="card stack"><h3>${esc(L("readH"))}</h3><p class="small muted">${esc(L("readS"))}</p><div class="opt" role="radiogroup" aria-label="${esc(L("readH"))}">${["auto","on","off"].map(k=>`<button type="button" role="radio" class="optbtn" data-read="${k}" aria-checked="${F===k}"><span class="e" aria-hidden="true"${k==="off"?' lang="th"':""}>${{auto:"🌱",on:"Aa",off:"ก"}[k]}</span><span><b>${esc(L("readO")[k][0])}</b><small>${esc(L("readO")[k][1])}</small></span></button>`).join("")}</div>
    <p class="small muted rdemo">${TH("สวัสดี")} → <span class="trd inl"><span class="rom">sà-wàt-dii</span></span></p></section>
  <section class="card stack"><h3>🎵 ${esc(L("toneH"))}</h3><button class="btn ghost" id="s-tones" type="button">${esc(L("toneBtn"))}</button></section>
  <label class="switch"><span><b>🔊 ${esc(L("voiceH"))}</b><small class="muted">${esc(Voice.ok?(Voice.has?L("voiceS"):L("voiceNoTh")):L("voiceNo"))}</small></span><input type="checkbox" id="s-voice" ${P.set.voice!==false?"checked":""} ${Voice.has?"":"disabled"}></label>
  <label class="switch"><span><b>🎵 ${esc(L("music"))}</b><small class="muted">${esc(L("musicS"))}</small></span><input type="checkbox" id="s-music" ${window.BBMusic&&BBMusic.on?"checked":""}></label>
  <div class="btnrow">${Voice.has?`<button class="btn ghost" id="s-test" type="button">${esc(L("voiceTest"))}</button>`:""}
  <button class="btn ghost" type="button" data-bbsave>💾 ${esc(L("moveSave"))}</button><button class="btn ghost" id="s-tut" type="button">${esc(L("tutAgain"))}</button><button class="btn danger" id="s-reset" type="button">${esc(L("resetH"))}</button></div>
  <p class="small muted">${esc(L("privacyNote"))} · <a href="${LINKS.privacy}">${esc(L("privacy"))}</a> · <a href="${LINKS.terms}">${esc(L("terms"))}</a></p><p class="disc">${esc(L("credits"))}</p><p class="disc">${esc(L("disclaimer"))}</p>`;
  $("s-back").onclick=()=>go("home");bindSeg("s-lv",()=>renderSettings());$("s-tones").onclick=()=>toneSheet();bindLang($("v-settings"));
  $("v-settings").querySelectorAll("[data-read]").forEach(b=>b.onclick=()=>{P.set.read=b.dataset.read;saveP();$("v-settings").querySelectorAll("[data-read]").forEach(x=>x.setAttribute("aria-checked",String(x===b)))});
  $("s-voice").onchange=e=>{P.set.voice=e.target.checked;saveP()};const sm=$("s-music");if(sm)sm.onchange=e=>{window.BBMusic&&BBMusic.setOn(e.target.checked)};const ts=$("s-test");if(ts)ts.onclick=()=>Voice.say("สวัสดีครับ มาเรียนภาษาไทยกัน",ts);
  $("s-tut").onclick=()=>onboarding(true);
  $("s-reset").onclick=async()=>{patchBBR();const ok=window.BBResult&&BBResult.confirm?await BBResult.confirm({text:L("resetAsk")}):confirm(L("resetAsk"));if(!ok)return;const keep={...P.set,tut:true};P=freshProg();P.set=keep;MEM={};saveP();saveM();toast(L("resetDone"));renderSettings()}}
// first visit: language + quick how-to + level (changeable any time)
function onboarding(force){if(P.set.tut&&P.set.lv!=null&&!force)return;
  const body=()=>`<div class="onb">${langSeg("onb-lg")}<img class="onbimg" src="${COVER}" alt="" width="640" height="360"><h2>${esc(L("onbH"))}</h2><ol class="how">${L("how").map(s=>`<li><span aria-hidden="true">${s[0]}</span><span><b>${esc(s[1])}</b><small>${esc(s[2])}</small></span></li>`).join("")}</ol></div>
   <h3>${esc(L("lvGuideH"))}</h3>${ptBtnHTML()}<div class="opt lvopt" role="radiogroup">${lvOpts(P.set.lv)}</div><p class="small muted">${esc(L("lvLater"))}</p>`;
  const ov=overlay(`<div id="onb-b">${body()}</div>`,()=>{P.set.tut=true;if(P.set.lv==null)P.set.lv=LVS[0];saveP();if(VIEW==="home")renderHome()},{cls:"tall",label:L("onbH")});
  const bind=()=>{const b0=ov.el.querySelector("#onb-b");if(!b0)return;bindLang(b0,()=>{b0.innerHTML=body();bind()});
    b0.querySelectorAll("[data-lv]").forEach(b=>b.onclick=()=>{P.set.lv=+b.dataset.lv;saveP();b0.querySelectorAll("[data-lv]").forEach(x=>x.setAttribute("aria-checked",String(x===b)));setTimeout(()=>ov.close(),220)})};bind()}
// ---------- language / sound ----------
function applyLang(){document.documentElement.lang=HTMLLANG[UI];document.querySelectorAll("[data-i]").forEach(el=>{const v=L(el.dataset.i);if(typeof v==="string")el.textContent=v});
  document.querySelectorAll(".lang [data-lg]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.lg===UI)));const lb=$("lgbtn");if(lb){lb.textContent="🌐 "+LGS[UI];lb.setAttribute("aria-label",L("langH")+": "+LGN[UI])}
  patchBBR();sndUI()}
function urlLang(){try{const u=new URL(location.href);if(UI==="en"&&!u.searchParams.has("lang"))return;u.searchParams.set("lang",UI);history.replaceState(history.state,"",u.href)}catch(e){}}
function setUI(l){if(!UILS.includes(l)||l===UI)return;UI=l;P.set.ui=l;saveP();applyLang();urlLang();
  if(VIEW==="play"&&GAME&&GAME.q){GAME.label=modeLabel(GAME);if(!GAME.fb)renderQ(false)}else if(VIEW==="result")renderResult();else route()}
function sndUI(){const b=$("snd");b.textContent=Sound.on?"🔊":"🔇";b.setAttribute("aria-pressed",String(Sound.on));b.setAttribute("aria-label",Sound.on?"Sound on":"Sound off")}
document.querySelectorAll(".lang [data-lg]").forEach(b=>b.onclick=()=>setUI(b.dataset.lg));
{const lb=$("lgbtn");if(lb)lb.onclick=()=>langSheet()}
$("snd").onclick=()=>{Sound.toggle();sndUI()};$("gear").onclick=()=>go("settings");
document.querySelectorAll("#dock button").forEach(b=>b.onclick=()=>{Sound.play("click");go(b.dataset.go)});
// ---------- account (optional) ----------
window.addEventListener("storage",e=>{if(e.key===PKEY||e.key===MKEY){P=loadP();MEM=store.get(MKEY,{})}});
window.addEventListener("beepbloom:synced",()=>{P=loadP();MEM=store.get(MKEY,{});if(!GAME||!GAME.active){if(VIEW==="result")return;route()}});
// ---------- placement test (vocabulary levels with data · fails the first level → recommend the alphabet stage) ----------
function placeTest(){if(!PTL.length){levelGuide();return}const ov=overlay(`<div class="ptbox" id="pt-box" aria-live="polite"></div>`,null,{label:L("ptH"),cls:"tall"}),box=ov.el.querySelector("#pt-box");
  const intro=()=>{box.innerHTML=`<h2>📝 ${esc(L("ptH"))}</h2><p class="small muted">${esc(L("ptS",PTL.length))}</p><div class="ptlv">${PTL.map(l=>lvChip(l)).join("")}</div><p class="small">💡 ${esc(L("ptTip"))}</p>
    <div class="sheetbar"><button class="btn" id="pt-go" type="button">${esc(L("ptStart"))}</button><button class="btn ghost" id="pt-x" type="button">${esc(L("close"))}</button></div>`;
    box.querySelector("#pt-go").onclick=begin;box.querySelector("#pt-x").onclick=()=>ov.close();box.querySelector("#pt-go").focus()};
  let G2=null,li=0,qs=[],qi=0,ok=0,bad=0,res={},n=0,busy=false;
  const begin=()=>{box.innerHTML=`<p class="muted">${esc(L("ptLoad"))}</p>`;core().then(g=>{G2=g;li=0;res={};n=0;level()}).catch(()=>{box.innerHTML=`<p>${esc(L("ptErr"))}</p><div class="sheetbar"><button class="btn" id="pt-r" type="button">${esc(L("ptAgain"))}</button></div>`;box.querySelector("#pt-r").onclick=begin})};
  const level=()=>{const lv=PTL[li];qs=G2.pickSet({lv,count:4,seed:(Math.random()*4294967296)>>>0,types:["m"]}).filter(q=>q&&q.t==="m");qi=0;ok=0;bad=0;if(!qs.length){res[lv]="skip";return step()}ask()};
  const step=()=>{const lv=PTL[li];if((res[lv]==="pass"||res[lv]==="skip")&&li<PTL.length-1){li++;level();return}finish()};
  const ask=()=>{const lv=PTL[li],st=G2.newState({mode:"quick",lv,qs});st.k=qi;st.answered=false;const o=G2.out(st,Date.now()),c=qs[qi].c;n++;busy=false;
    box.innerHTML=`<div class="pthead"><b>${esc(L("ptH"))}</b><span class="small muted">${esc(L("ptQ",n))}</span>${lvChip(lv,1)}</div>
    <div class="ptbar" aria-hidden="true">${PTL.map((l,i)=>`<i class="${i<li?"on":i===li?"cur":""}"></i>`).join("")}</div>
    <article class="qcard jq tqq t-m"><div class="qtop"><h3 class="qask">${esc(L("ptAsk"))}</h3></div><div class="qbody">${PT_PROMPT(o,lv)}</div></article>
    <div class="choices jch long" role="group">${o.choices.map((x,i)=>`<button type="button" class="ch" data-i="${i}"><span class="L" aria-hidden="true">${i+1}</span><span class="nm">${PT_CH(x)}</span></button>`).join("")}</div>
    <div class="ptdk"><button class="btn ghost sm" id="pt-dk" type="button">🤔 ${esc(L("ptDK"))}</button></div>`;
    const pick=i=>{if(busy)return;busy=true;const right=i===c;box.querySelectorAll(".ch").forEach(b=>{b.disabled=true;const j=+b.dataset.i;if(j===c)b.classList.add("ok");else if(j===i)b.classList.add("bad")});
      if(right)ok++;else bad++;Sound.play(right?"correct":"wrong");
      setTimeout(()=>{if(ok>=3){res[lv]="pass";step()}else if(bad>=2){res[lv]="fail";finish()}else if(qi>=qs.length-1){res[lv]=ok>bad?"pass":"fail";res[lv]==="pass"?step():finish()}else{qi++;ask()}},right?450:900)};
    box.querySelectorAll(".ch").forEach(b=>b.onclick=()=>pick(+b.dataset.i));box.querySelector("#pt-dk").onclick=()=>pick(-1);
    box.onkeydown=e=>{const k=+e.key;if(k>=1&&k<=4){e.preventDefault();pick(k-1)}};const f=box.querySelector(".ch");f&&f.focus({preventScroll:true})};
  const finish=()=>{let rec=PTL[0];for(let i=0;i<PTL.length;i++){const r=res[PTL[i]];if(r==="fail"){rec=PTL[i];break}if(r==="pass")rec=PTL[i]}
    const allPass=PTL.every(l=>res[l]==="pass"||res[l]==="skip")&&res[PTL[PTL.length-1]]==="pass",first=res[PTL[0]]==="fail";
    if(first&&LVS.includes(0))rec=0;   // first vocabulary level not passed → start with the alphabet
    P.set.placed={lv:rec,at:Date.now()};saveP();try{track("placement",{lv:rec})}catch(e){}
    box.innerHTML=`<h2>🎯 ${esc(L("ptRes"))}</h2><div class="ptrec">${lvChip(rec)}<span><b>${esc(L("lvName")[rec])}</b><small>${esc(L("lvDesc")[rec])}</small></span></div>
    <p class="small muted">${esc(allPass?L("ptNoteTop"):first?L("ptNoteFirst"):L("ptNote"))}</p>
    <ol class="ptlist">${PTL.map(l=>{const r=res[l];return `<li class="${r||"none"}">${lvChip(l,1)}<span>${esc(r==="pass"?L("ptPass"):r==="fail"?L("ptFail"):L("ptSkip"))}</span><span aria-hidden="true">${r==="pass"?"✅":r==="fail"?"❌":"·"}</span></li>`}).join("")}</ol>
    <div class="sheetbar"><button class="btn" id="pt-use" type="button">${esc(L("ptUse"))}</button><button class="btn ghost" id="pt-pick" type="button">${esc(L("ptPick"))}</button><button class="btn ghost" id="pt-again" type="button">↻ ${esc(L("ptAgain"))}</button></div>`;
    box.querySelector("#pt-use").onclick=()=>{P.set.lv=rec;P.set.tut=true;saveP();ov.close();route()};box.querySelector("#pt-pick").onclick=()=>{P.set.tut=true;saveP();ov.close();levelGuide()};box.querySelector("#pt-again").onclick=intro;
    box.querySelector("#pt-use").focus()};
  intro()}
const ptBtnHTML=()=>PTL.length?`<button type="button" class="ptcta" data-pt="1"><span aria-hidden="true">📝</span><span><b>${esc(L("ptBtn"))}</b><small>${esc(L("ptS",PTL.length).split(/[.(（。]/)[0])}</small></span></button>`:"";
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-pt]");if(b){e.preventDefault();placeTest()}});
const PT_PROMPT=(o,lv)=>`<div class="qword" lang="th">${esc(o.word)}</div>${rdHTML(o.reading,lv,"qrd")}`,PT_CH=c=>esc(mean(c));
// ---------- start ----------
applyLang();if(UI!=="en")urlLang();
{const q=new URLSearchParams(location.search),code=(q.get("room")||"").toUpperCase().replace(/[^A-Z0-9]/g,""),lvq=parseInt(q.get("lv")||"",10);
  if(LVS.includes(lvq)){P.set.lv=lvq;saveP()}
  if(code.length===6){history.replaceState(null,"",location.pathname+lgQ("?")+"#/room/"+code);openRoom(code)}else{if(location.hash==="#/result"||location.hash==="#/play")history.replaceState(null,"",location.pathname+location.search);route()}
  if((!P.set.tut||P.set.lv==null)&&code.length!==6&&!/^#\/(daily|speed)/.test(location.hash))setTimeout(()=>onboarding(false),300);
  if(!G)setTimeout(()=>core().catch(()=>{}),600)}
