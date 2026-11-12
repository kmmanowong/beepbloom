// ===================== จำให้แม่น (MEMORY · /games/memory) · เกมฝึกความจำเล่นคนเดียว เล่นในเครื่องล้วน ไม่มี API =====================
// โหมด 1 จับคู่การ์ด: เปิดทีละ 2 ใบหาคู่ · 3×4 / 4×4 / 4×5 / 6×6 · จับเวลา + นับครั้งที่เปิด (1 ครั้ง = เปิด 2 ใบ)
// โหมด 2 จำลำดับ: ปุ่ม 4 สี เสียงต่างกัน ไฟกะพริบตามลำดับ กดตามให้ถูก ยาวขึ้นทีละ 1 ผิดแล้วจบ
// ชาเลนจ์รายวัน: โจทย์เดียวกันทั้งวันจาก seed วันที่ (เวลาไทย) · ท้าเพื่อน: ลิงก์ ?c= ได้กระดาน/ลำดับเดียวกัน
// ภาพการ์ด (MMART จาก build.py): ประทัดป่วน สงกรานต์/งานวัด · ไพ่ ROUND PAW PARTY · มาสคอตต้นกล้า · ไอคอนแบรนด์ · เสียงจาก bb_sfx.js (pad/memMatch/memMiss/memWin/memBad)
// สถานะในเครื่อง (mmProg): สถิติแต่ละระดับ · ลำดับยาวสุด · ชาเลนจ์รายวัน (BBLevel นับ daily + เกมที่เคยเล่น) · ธีม/ระดับล่าสุด
const ART=__MMART__,SITE="__SITE__",LINK_HOME="__LINK_HOME__";
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const store={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const reducedMotion=()=>window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
const REALWEB=/^https?:$/.test(location.protocol)&&!/claude|anthropic|usercontent|localhost|127\.0\.0\.1/.test(location.hostname);
const BASE=(REALWEB?location.origin:SITE)+"/games/memory";
// ---------- ข้อความ 2 ภาษา ----------
const I={th:{hubBack:"← หน้าแรก",title:"จำให้แม่น",tagline:"เกมฝึกความจำ เล่นคนเดียวได้ทุกวัย จับคู่การ์ดภาพเดียวกัน หรือจำลำดับไฟและเสียงให้ยาวที่สุด",
    daily:"ชาเลนจ์วันนี้",dailyS:"ทุกคนได้โจทย์เดียวกันทั้งวัน รอบแรกของวันนับเป็นผลจริง",dMatch:"จับคู่ 4×4",dSeq:"จำลำดับ",play:"เล่น",again2:"เล่นซ้ำ (รอบฝึก)",dNot:"ยังไม่ได้เล่น",
    streak:n=>`🔥 สตรีค ${n} วัน`,streak0:"เล่นชาเลนจ์วันนี้ เริ่มสตรีคแรกเลย",
    mMatch:"จับคู่การ์ด",mMatchS:"เปิดการ์ดคว่ำทีละ 2 ใบ หาภาพที่เหมือนกันให้ครบทุกคู่",level:"ระดับ",lvN:["ง่าย","ปกติ","ยาก","โหด"],theme:"ธีมการ์ด",startMatch:"เริ่มจับคู่",
    needMore:"ธีมนี้มีภาพไม่พอสำหรับ 6×6",
    mSeq:"จำลำดับ",mSeqS:"ปุ่ม 4 สีจะกะพริบพร้อมเสียงเป็นลำดับ กดตามให้ถูก ลำดับยาวขึ้นทีละ 1 กดผิดเกมจบ",startSeq:"เริ่มจำลำดับ",
    best:"สถิติ",bestSeq:n=>`ยาวสุด ${n}`,noBest:"ยังไม่มีสถิติ",bestM:(t,m)=>`⏱ ${t} · ${m} ครั้ง`,
    statsH:"สถิติของฉัน",runs:"เล่นแล้ว",pairsAll:"คู่ที่จับได้",seqBest:"ลำดับยาวสุด",dayStreak:"สตรีครายวัน",
    howH:"วิธีเล่น",how:["จับคู่การ์ด: แตะการ์ดทีละใบ เปิดได้ครั้งละ 2 ใบ ถ้าภาพเหมือนกันจะเปิดค้างไว้ ไม่เหมือนจะคว่ำกลับ","จำให้ได้ว่าภาพไหนอยู่ตรงไหน เปิดให้น้อยครั้งและเร็วที่สุดเพื่อได้ 3 ดาว","จำลำดับ: ดูไฟกับฟังเสียง แล้วกดปุ่มสีตามลำดับเดิม ใช้แป้น 1–4 ได้","ชาเลนจ์วันนี้ทุกคนได้โจทย์เดียวกัน กดท้าเพื่อนเพื่อส่งกระดานเดียวกันให้เพื่อนลองแข่ง"],
    time:"เวลา",moves:"ครั้งที่เปิด",pairs:"คู่",quit:"ออกจากเกม",quitH:"ออกจากรอบนี้?",quitS:"รอบนี้จะไม่ถูกบันทึก",quitOk:"ออกจากรอบ",keep:"เล่นต่อ",
    card:(r,c)=>`การ์ด แถว ${r} ช่อง ${c}`,cardUp:(r,c)=>`การ์ด แถว ${r} ช่อง ${c} เปิดอยู่`,cardDone:(r,c)=>`การ์ด แถว ${r} ช่อง ${c} จับคู่แล้ว`,matchA:"เจอคู่แล้ว!",missA:"ไม่ใช่คู่กัน",
    round:"รอบ",watch:"ดูให้ดีนะ…",yourTurn:"ถึงตาคุณ! กดตามลำดับ",nice:"ถูกต้อง! ยาวขึ้นอีก 1",wrong:"อุ๊ย ผิดแล้ว",get:"กดปุ่มไหนก็ได้ เริ่มเลย",
    pads:["เขียวมะนาว","น้ำเงิน","ลาเวนเดอร์","ชมพู"],length:"ความยาว",
    score:"คะแนน",acc:"ความแม่น",stars:"ดาว",resSub:(t,m)=>`⏱ ${t} · เปิด ${m} ครั้ง`,seqSub:n=>`จำได้ยาว ${n} ลำดับ`,seqUnit:"ลำดับ",
    playAgain:"เล่นอีกรอบ",challenge:"ท้าเพื่อน",share:"แชร์",gameHome:"หน้าเกม",otherGames:"ลองเกมอื่นใน Beepbloom",harder:"ลองระดับถัดไป",
    dDone:"ชาเลนจ์วันนี้สำเร็จ",dPrac:"ชาเลนจ์วันนี้ · รอบฝึก",pracNote:"นับเฉพาะรอบแรกของวัน",tomorrow:"โจทย์ใหม่พรุ่งนี้",
    goal3:"เป้าหมายถัดไป",goal3T:n=>`เปิดไม่เกิน ${n} ครั้งเพื่อได้ 3 ดาว`,goalLv:l=>`ลองระดับ ${l} ดู ท้าทายขึ้นอีกขั้น`,goalSeq:n=>`จำให้ได้ยาว ${n} ลำดับ`,
    lvlP:"Beepbloom Level",
    chalH:"เพื่อนท้าคุณ!",chalM:(l,t,m)=>`จับคู่ ${l} · เพื่อนทำได้ ⏱ ${t} · ${m} ครั้ง`,chalS:n=>`จำลำดับ · เพื่อนจำได้ยาว ${n}`,chalGo:"รับคำท้า",chalX:"ไว้ทีหลัง",
    beat:"🏆 ชนะคำท้าเพื่อน!",lost:"เพื่อนยังนำอยู่ ลองอีกรอบ!",
    chalTxtM:(l,t,m)=>`🧠 จำให้แม่น: ฉันจับคู่การ์ด ${l} ได้ใน ${t} เปิด ${m} ครั้ง กระดานเดียวกันเลย มาแข่งกัน!`,chalTxtS:n=>`🧠 จำให้แม่น: ฉันจำลำดับไฟได้ยาว ${n} ลำดับ ลำดับเดียวกันเลย มาแข่งกัน!`,
    shareTxtM:(l,t,m,s)=>`🧠 จำให้แม่น · จับคู่ ${l} ⏱ ${t} · เปิด ${m} ครั้ง · ${s}`,shareTxtS:n=>`🧠 จำให้แม่น · จำลำดับได้ยาว ${n}`,
    cardAlt:"การ์ดผลเกม จำให้แม่น",copied:"คัดลอกลิงก์แล้ว",sound:"เสียง",
    themes:{sk:"ประทัดป่วน · สงกรานต์",wat:"ประทัดป่วน · งานวัด",paw:"ไพ่ ROUND PAW PARTY",sprout:"มาสคอตต้นกล้า",icons:"ไอคอน Beepbloom"}},
  en:{hubBack:"← Home",title:"Memory",tagline:"A memory game for every age. Match the picture pairs, or remember the light-and-sound sequence for as long as you can.",
    daily:"Today's challenge",dailyS:"Same puzzle for everyone all day. Your first run today counts.",dMatch:"Match 4×4",dSeq:"Sequence",play:"Play",again2:"Practice again",dNot:"Not played yet",
    streak:n=>`🔥 ${n}-day streak`,streak0:"Play today's challenge to start a streak",
    mMatch:"Match the cards",mMatchS:"Flip two face-down cards at a time and find every matching pair",level:"Level",lvN:["Easy","Normal","Hard","Expert"],theme:"Card theme",startMatch:"Start matching",
    needMore:"This theme doesn't have enough pictures for 6×6",
    mSeq:"Sequence",mSeqS:"Four coloured buttons light up with sounds. Repeat the order, it grows by one each round. One mistake ends it.",startSeq:"Start sequence",
    best:"Best",bestSeq:n=>`Longest ${n}`,noBest:"No record yet",bestM:(t,m)=>`⏱ ${t} · ${m} moves`,
    statsH:"My stats",runs:"Games played",pairsAll:"Pairs found",seqBest:"Longest sequence",dayStreak:"Daily streak",
    howH:"How to play",how:["Match: tap a card to flip it, two at a time. Matching pictures stay up, others flip back","Remember where each picture is. Fewer moves and less time earn 3 stars","Sequence: watch the lights, listen, then press the colours in the same order. Keys 1–4 work too","Everyone gets the same daily puzzle. Tap Challenge to send your exact board to a friend"],
    time:"Time",moves:"Moves",pairs:"Pairs",quit:"Quit",quitH:"Leave this round?",quitS:"This round won't be saved",quitOk:"Leave round",keep:"Keep playing",
    card:(r,c)=>`Card row ${r} column ${c}`,cardUp:(r,c)=>`Card row ${r} column ${c}, face up`,cardDone:(r,c)=>`Card row ${r} column ${c}, matched`,matchA:"It's a match!",missA:"Not a match",
    round:"Round",watch:"Watch closely…",yourTurn:"Your turn! Repeat the order",nice:"Correct! One more",wrong:"Oops, wrong one",get:"Press any button to start",
    pads:["Lime","Blue","Lavender","Pink"],length:"Length",
    score:"Score",acc:"Accuracy",stars:"Stars",resSub:(t,m)=>`⏱ ${t} · ${m} moves`,seqSub:n=>`Remembered ${n} in a row`,seqUnit:"in a row",
    playAgain:"Play again",challenge:"Challenge",share:"Share",gameHome:"Game home",otherGames:"Try another Beepbloom game",harder:"Try the next level",
    dDone:"Today's challenge complete",dPrac:"Today's challenge · practice",pracNote:"Only your first run of the day counts",tomorrow:"New puzzle tomorrow",
    goal3:"Next goal",goal3T:n=>`Finish in ${n} moves or fewer for 3 stars`,goalLv:l=>`Try ${l} for a bigger challenge`,goalSeq:n=>`Reach a sequence of ${n}`,
    lvlP:"Beepbloom Level",
    chalH:"A friend challenged you!",chalM:(l,t,m)=>`Match ${l} · they did ⏱ ${t} · ${m} moves`,chalS:n=>`Sequence · they reached ${n}`,chalGo:"Accept",chalX:"Later",
    beat:"🏆 You beat your friend!",lost:"Your friend is still ahead. Try again!",
    chalTxtM:(l,t,m)=>`🧠 Memory: I matched a ${l} board in ${t} with ${m} moves. Same board, can you beat me?`,chalTxtS:n=>`🧠 Memory: I remembered a sequence of ${n}. Same sequence, can you beat me?`,
    shareTxtM:(l,t,m,s)=>`🧠 Memory · Match ${l} ⏱ ${t} · ${m} moves · ${s}`,shareTxtS:n=>`🧠 Memory · sequence of ${n}`,
    cardAlt:"Memory result card",copied:"Link copied",sound:"Sound",
    themes:{sk:"Firecracker · Songkran",wat:"Firecracker · Temple Fair",paw:"ROUND PAW PARTY cards",sprout:"Sprout mascots",icons:"Beepbloom icons"}}};
let UI=(new URLSearchParams(location.search).get("lang")||store.get("esqLang",null)||(/^th/i.test(navigator.language||"th")?"th":"en"));if(!I[UI])UI="th";
const L=(k,...a)=>{const v=(I[UI]||I.th)[k];return typeof v==="function"?v(...a):v};
// ---------- เสียง: bb_sfx.js (เคารพปุ่มปิดเสียงร่วมของเว็บ esqSound) ----------
const Sound={get on(){return store.get("esqSound",true)!==false},toggle(){store.set("esqSound",!this.on);return this.on},
  play(k,...a){if(!this.on)return;if(typeof SFX!=="undefined"&&SFX.has(k))SFX.play(k,...a)}};
function toast(t,ms=2000){const el=document.createElement("div");el.className="toast";el.setAttribute("role","status");el.textContent=t;document.body.appendChild(el);setTimeout(()=>el.remove(),ms)}
function ev(name){if(!REALWEB)return;try{fetch("/api/ev",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({k:"mm:"+name}),keepalive:true}).catch(()=>{})}catch(e){}}
// ---------- สุ่มแบบมี seed (กระดาน/ลำดับเดียวกันจาก seed เดียวกัน) ----------
function hashS(s){let h=1779033703^s.length;for(let i=0;i<s.length;i++){h=Math.imul(h^s.charCodeAt(i),3432918353);h=h<<13|h>>>19}h=Math.imul(h^h>>>16,2246822507);h=Math.imul(h^h>>>13,3266489909);return (h^h>>>16)>>>0}
function rngOf(s){let a=hashS(String(s));return ()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
const shuffle=(a,r)=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const newSeed=()=>{try{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0].toString(36)}catch(e){return Math.floor(Math.random()*4294967295).toString(36)}};
const dayKey=()=>window.BBLevel?BBLevel.dayKey():new Date(Date.now()+7*36e5).toISOString().slice(0,10);
const dayIdx=d=>Math.floor(Date.parse(d+"T00:00:00Z")/864e5);
const nextMidnightTH=()=>{const d=dayKey();return Date.parse(d+"T00:00:00Z")+864e5-7*36e5};
// ---------- ระดับ · ธีม ----------
const LEVELS=[{k:"3x4",c:3,r:4},{k:"4x4",c:4,r:4},{k:"4x5",c:4,r:5},{k:"6x6",c:6,r:6}];
const lvOf=k=>LEVELS.find(x=>x.k===k)||LEVELS[0],lvName=lv=>lv.c+"×"+lv.r,pairsOf=lv=>lv.c*lv.r/2;
const THEMES=Object.keys(ART.themes);
const maxPairs=t=>ART.themes[t].faces.length+(ART.themes[t].extra||[]).length;
const lvOk=(t,lv)=>maxPairs(t)>=pairsOf(lv);
// ภาพของธีม: faces (ชุดหลัก) ก่อน · ไม่พอค่อยยืม extra (เช่น 6×6 ของประทัดป่วนยืมภาพอีกเทศกาล)
function makeDeck(theme,lv,seed){const T=ART.themes[theme],r=rngOf("mm|"+theme+"|"+lv.k+"|"+seed),n=pairsOf(lv);
  const own=shuffle(T.faces.map((_,i)=>i),r),ext=shuffle((T.extra||[]).map((_,i)=>T.faces.length+i),r),pick=own.concat(ext).slice(0,n);return shuffle(pick.concat(pick),r)}
const faceUrl=(theme,i)=>{const T=ART.themes[theme];return i<T.faces.length?T.faces[i]:T.extra[i-T.faces.length]};
const backHTML=t=>{const b=ART.themes[t].back;return b?`<img src="${esc(b)}" alt="" draggable="false">`:`<span class="mm-bk-css" aria-hidden="true"><svg viewBox="0 0 24 24">${SHAPES[0]}</svg></span>`};
const fmtT=s=>{s=Math.max(0,Math.round(s));return Math.floor(s/60)+":"+String(s%60).padStart(2,"0")};
// คะแนน: ความแม่น (คู่/ครั้งที่เปิด) × ขนาดกระดาน + โบนัสเวลา · ดาว: เปิดไม่เกิน 1.5×คู่ = 3 · 2.2×คู่ = 2
const MULT={"3x4":1,"4x4":1.5,"4x5":2,"6x6":3.5};
const scoreOf=(lv,sec,moves)=>{const n=pairsOf(lv);return Math.round(1000*MULT[lv.k]*Math.min(1,n/Math.max(n,moves))+Math.max(0,n*5-sec)*10*MULT[lv.k])};
const star3=lv=>Math.floor(pairsOf(lv)*1.5),starsOf=(lv,moves)=>moves<=star3(lv)?3:moves<=Math.floor(pairsOf(lv)*2.2)?2:1;
const starStr=n=>"★".repeat(n)+"☆".repeat(3-n);
// ---------- สถานะในเครื่อง ----------
let P=Object.assign({v:1,best:{},seq:0,runs:0,pairs:0,daily:{},theme:"sk",lv:"3x4"},store.get("mmProg",{}));
if(!P.best||typeof P.best!=="object")P.best={};if(!P.daily||typeof P.daily!=="object")P.daily={};if(!THEMES.includes(P.theme))P.theme=THEMES[0];if(!lvOk(P.theme,lvOf(P.lv)))P.lv="3x4";
const saveP=()=>store.set("mmProg",P);
const dailyTheme=d=>THEMES[((dayIdx(d)%THEMES.length)+THEMES.length)%THEMES.length];
function streakNow(){const days=[...new Set(Object.keys(P.daily).map(k=>k.slice(0,10)))].map(dayIdx).sort((a,b)=>b-a),t=dayIdx(dayKey());
  if(!days.length||t-days[0]>1)return 0;let n=1;for(let i=1;i<days.length&&days[i-1]-days[i]===1;i++)n++;return n}
// ---------- คำท้าจากลิงก์: ?c=m.<ระดับ>.<ธีม>.<seed>.<วินาที>.<ครั้ง> หรือ ?c=s.<seed>.<ความยาว> ----------
let CH=(()=>{try{const c=(new URLSearchParams(location.search).get("c")||"").split(".");
  if(c[0]==="m"&&c.length===6&&LEVELS.some(x=>x.k===c[1])&&THEMES.includes(c[2])&&/^[a-z0-9]{1,12}$/.test(c[3])&&lvOk(c[2],lvOf(c[1])))return {k:"m",lv:c[1],theme:c[2],seed:c[3],t:Math.min(5999,+c[4]||0),m:Math.min(999,+c[5]||0)};
  if(c[0]==="s"&&c.length===3&&/^[a-z0-9]{1,12}$/.test(c[1]))return {k:"s",seed:c[1],n:Math.min(99,+c[2]||0)}}catch(e){}return null})();
const chalUrl=o=>BASE+"?c="+(o.k==="m"?["m",o.lv,o.theme,o.seed,Math.round(o.t),o.m]:["s",o.seed,o.n]).join(".")+(UI==="en"?"&lang=en":"");
// ---------- มุมมอง ----------
let VIEW="home",M=null,S=null;
function show(v){const same=VIEW===v;VIEW=v;["home","match","seq","result"].forEach(k=>{$("v-"+k).hidden=k!==v});document.body.classList.toggle("mm-playing",v==="match"||v==="seq");if(v!=="match")stopClock();if(!same)scrollTo(0,0)}   // วาดหน้าเดิมซ้ำ (เลือกระดับ/ธีม/เปลี่ยนภาษา) = คงตำแหน่งเลื่อนไว้
const imgs=(t,n)=>ART.themes[t].faces.slice(0,n);
function renderHome(){show("home");const d=dayKey(),dm=P.daily[d],ds=P.daily[d+":seq"],dt=dailyTheme(d),sk=streakNow(),lv=lvOf(P.lv);
  const th=t=>`<button type="button" role="radio" class="mm-th" data-th="${t}" aria-checked="${P.theme===t}"><span class="mm-thc${ART.themes[t].fit==="contain"?" fit":""}">${(ART.themes[t].back?[ART.themes[t].back]:[]).concat(imgs(t,2)).slice(0,2).map((u,i)=>`<img src="${esc(u)}" alt="" loading="lazy" style="--k:${i}">`).join("")}</span><span>${esc(L("themes")[t])}</span></button>`;
  const lvb=(x,i)=>{const b=P.best[x.k],ok=lvOk(P.theme,x);return `<button type="button" role="radio" class="mm-lv" data-lv="${x.k}" aria-checked="${P.lv===x.k}"${ok?"":` aria-disabled="true" title="${esc(L("needMore"))}"`}><b>${lvName(x)}</b><small>${esc(L("lvN")[i])}</small><em>${b?esc(L("bestM",fmtT(b.t),b.m))+" "+starStr(b.st||1):"&nbsp;"}</em></button>`};
  const chal=CH?`<section class="card mm-chal" aria-labelledby="mm-chh"><span class="mm-chi" aria-hidden="true">⚔️</span><div><h2 id="mm-chh">${esc(L("chalH"))}</h2><p>${esc(CH.k==="m"?L("chalM",lvName(lvOf(CH.lv)),fmtT(CH.t),CH.m):L("chalS",CH.n))}</p></div>
      <div class="mm-row"><button type="button" class="btn" id="ch-go">${esc(L("chalGo"))}</button><button type="button" class="btn ghost" id="ch-x">${esc(L("chalX"))}</button></div></section>`:"";
  $("v-home").innerHTML=`${chal}
    <section class="mm-hero"><div class="mm-fan" aria-hidden="true">${imgs(dt,3).map((u,i)=>`<span class="mm-fn${ART.themes[dt].fit==="contain"?" fit":""}" style="--k:${i}"><img src="${esc(u)}" alt=""></span>`).join("")}</div>
      <div><h2>🧠 ${esc(L("title"))} <small lang="en">MEMORY</small></h2><p class="muted">${esc(L("tagline"))}</p></div></section>
    <section class="card mm-daily" aria-labelledby="mm-dh"><div class="mm-dhd"><h3 id="mm-dh">📅 ${esc(L("daily"))}</h3><span class="mm-sk">${esc(sk?L("streak",sk):L("streak0"))}</span></div><p class="small muted">${esc(L("dailyS"))}</p>
      <div class="mm-drow"><span class="mm-dic" aria-hidden="true">🃏</span><div><b>${esc(L("dMatch"))}</b><small>${esc(L("themes")[dt])} · ${esc(dm?"✓ "+L("bestM",fmtT(dm.t),dm.m)+" "+starStr(dm.st||1):L("dNot"))}</small></div><button type="button" class="btn${dm?" ghost":""}" id="d-m">${esc(dm?L("again2"):L("play"))}</button></div>
      <div class="mm-drow"><span class="mm-dic" aria-hidden="true">🎵</span><div><b>${esc(L("dSeq"))}</b><small>${esc(ds?"✓ "+L("bestSeq",ds.n):L("dNot"))}</small></div><button type="button" class="btn${ds?" ghost":""}" id="d-s">${esc(ds?L("again2"):L("play"))}</button></div></section>
    <section class="card mm-mode" aria-labelledby="mm-mh"><h3 id="mm-mh">🃏 ${esc(L("mMatch"))}</h3><p class="small muted">${esc(L("mMatchS"))}</p>
      <h4 class="mm-h4">${esc(L("level"))}</h4><div class="mm-lvs" role="radiogroup" aria-label="${esc(L("level"))}">${LEVELS.map(lvb).join("")}</div>
      <h4 class="mm-h4">${esc(L("theme"))}</h4><div class="mm-ths" role="radiogroup" aria-label="${esc(L("theme"))}">${THEMES.map(th).join("")}</div>
      <button type="button" class="btn xl mm-go" id="go-m">▶ ${esc(L("startMatch"))} · ${lvName(lv)}</button></section>
    <section class="card mm-mode" aria-labelledby="mm-sh"><h3 id="mm-sh">🎵 ${esc(L("mSeq"))}</h3><p class="small muted">${esc(L("mSeqS"))}</p>
      <div class="mm-mini" aria-hidden="true">${ART.pads.map(u=>`<img src="${esc(u)}" alt="" loading="lazy">`).join("")}</div><p class="mm-bs">${esc(L("best"))}: <b>${P.seq?esc(L("bestSeq",P.seq)):esc(L("noBest"))}</b></p>
      <button type="button" class="btn xl mm-go" id="go-s">▶ ${esc(L("startSeq"))}</button></section>
    <section class="card mm-stats"><h3>${esc(L("statsH"))}</h3><div class="mm-sg"><div><b>${P.runs}</b><small>${esc(L("runs"))}</small></div><div><b>${P.pairs}</b><small>${esc(L("pairsAll"))}</small></div><div><b>${P.seq||0}</b><small>${esc(L("seqBest"))}</small></div><div><b>${sk}</b><small>${esc(L("dayStreak"))}</small></div></div></section>
    <section class="card mm-how"><h3>${esc(L("howH"))}</h3><ol>${L("how").map(x=>`<li>${esc(x)}</li>`).join("")}</ol></section>`;
  const el=$("v-home");
  el.querySelectorAll("[data-lv]").forEach(b=>b.onclick=()=>{const x=lvOf(b.dataset.lv);if(!lvOk(P.theme,x)){toast(L("needMore"));return}P.lv=x.k;saveP();Sound.play("cardPlace");renderHome();const f=$("v-home").querySelector(`[data-lv="${x.k}"]`);f&&f.focus({preventScroll:true})});
  el.querySelectorAll("[data-th]").forEach(b=>b.onclick=()=>{P.theme=b.dataset.th;if(!lvOk(P.theme,lvOf(P.lv)))P.lv="4x5";saveP();Sound.play("cardFlip");renderHome();const f=$("v-home").querySelector(`[data-th="${P.theme}"]`);f&&f.focus({preventScroll:true})});
  $("go-m").onclick=()=>startMatch({lv:P.lv,theme:P.theme,seed:newSeed()});$("go-s").onclick=()=>startSeq({seed:newSeed()});
  $("d-m").onclick=()=>startMatch({lv:"4x4",theme:dt,seed:"d"+d,daily:d,official:!dm});$("d-s").onclick=()=>startSeq({seed:"s"+d,daily:d,official:!ds});
  if(CH){$("ch-go").onclick=()=>{const c=CH;if(c.k==="m")startMatch({lv:c.lv,theme:c.theme,seed:c.seed,chal:c});else startSeq({seed:c.seed,chal:c})};$("ch-x").onclick=()=>{CH=null;renderHome()}}}
// ---------- โหมด 1: จับคู่การ์ด ----------
let CLOCK=null;
const elapsed=()=>!M||M.t0==null?0:(M.acc+(M.run?performance.now()-M.run:0))/1000;
function stopClock(){if(CLOCK){clearInterval(CLOCK);CLOCK=null}}
function startClock(){stopClock();CLOCK=setInterval(()=>{const e=$("h-t");if(e&&M)e.textContent=fmtT(elapsed())},250)}
document.addEventListener("visibilitychange",()=>{if(!M||M.over||M.t0==null)return;if(document.hidden){if(M.run){M.acc+=performance.now()-M.run;M.run=0}}else if(!M.run)M.run=performance.now()});
function preload(urls){return Promise.all(urls.map(u=>new Promise(r=>{const i=new Image();i.onload=i.onerror=()=>r();i.src=u;setTimeout(r,2500)})))}
function startMatch(o){const lv=lvOf(o.lv);if(!lvOk(o.theme,lv))return;const deck=makeDeck(o.theme,lv,o.seed);
  M={lv,theme:o.theme,seed:o.seed,deck,up:[],done:new Set(),moves:0,t0:null,acc:0,run:0,lock:false,over:false,daily:o.daily||null,official:!!o.official,chal:o.chal||null};
  show("match");renderMatch();ev("match_"+lv.k);preload([...new Set(deck)].map(i=>faceUrl(o.theme,i)));if(window.BBMusic&&BBMusic.stop)try{BBMusic.stop(.3)}catch(e){}}
function renderMatch(){if(!M)return;const lv=M.lv,el=$("v-match"),fit=ART.themes[M.theme].fit==="contain";
  el.innerHTML=`<div class="mm-hud"><button type="button" class="mm-x" id="m-x" aria-label="${esc(L("quit"))}">✕</button>
      <div class="mm-hs"><b id="h-t">${fmtT(elapsed())}</b><small>${esc(L("time"))}</small></div><div class="mm-hs"><b id="h-m">${M.moves}</b><small>${esc(L("moves"))}</small></div><div class="mm-hs"><b id="h-p">${M.done.size/2}/${pairsOf(lv)}</b><small>${esc(L("pairs"))}</small></div></div>
    <p class="mm-eb">${esc(M.daily?L("daily"):M.chal?L("chalH"):L("mMatch"))} · ${lvName(lv)} · ${esc(L("themes")[M.theme])}</p>
    <div class="mm-gw" id="m-gw"><div class="mm-grid${fit?" fit":""}${lv.k==="6x6"?" dense":""}" id="m-grid" role="grid" aria-label="${esc(L("mMatch"))}"></div></div><p class="sr-only" id="m-live" aria-live="polite"></p>`;
  $("m-x").onclick=quitGame;drawGrid();layoutGrid();if(M.t0!=null&&!M.over)startClock()}
let COLS=4;
function drawGrid(){const g=$("m-grid");if(!g)return;const lv=M.lv,wide=wideMode();COLS=wide?Math.max(lv.c,lv.r):lv.c;g.style.setProperty("--cols",COLS);
  g.innerHTML=M.deck.map((f,i)=>{const r=Math.floor(i/COLS)+1,c=i%COLS+1,up=M.up.includes(i),dn=M.done.has(i);
    return `<button type="button" class="mm-card${up||dn?" up":""}${dn?" done":""}" data-i="${i}" aria-label="${esc(dn?L("cardDone",r,c):up?L("cardUp",r,c):L("card",r,c))}"${dn?' aria-disabled="true"':""}><span class="mm-in"><span class="mm-bk">${backHTML(M.theme)}</span><span class="mm-fc"><img src="${esc(faceUrl(M.theme,f))}" alt="" draggable="false"></span></span></button>`}).join("");
  g.onclick=e=>{const b=e.target.closest(".mm-card");if(b)flip(+b.dataset.i)}}
// จอกว้าง (คอม/แท็บเล็ตแนวนอน): วางแถวยาวตามแนวนอน · มือถือแนวตั้ง: คอลัมน์น้อยกว่า
const wideMode=()=>{const w=($("m-gw")||document.body).clientWidth,h=innerHeight;return w>h*1.05&&w>=600};
// ขนาดการ์ด: เต็มความกว้างได้แต่ไม่เกินความสูงจอ · จำกัดสูงสุด (iPad/คอม/ทีวีไม่ใหญ่เว่อร์) · แตะได้อย่างน้อย ~44px
function layoutGrid(){const g=$("m-grid"),w=$("m-gw");if(!g||!w||!M)return;const lv=M.lv,cols=COLS,rows=lv.c*lv.r/cols,gap=lv.k==="6x6"?6:innerWidth<600?8:12;
  const top=w.getBoundingClientRect().top,availH=Math.max(260,innerHeight-Math.max(0,top)-16),cap=lv.k==="6x6"?92:lv.k==="4x5"?112:124;
  const cw=Math.max(44,Math.min((w.clientWidth-gap*(cols-1))/cols,((availH-gap*(rows-1))/rows)/1.4,cap));g.style.setProperty("--cw",cw.toFixed(1)+"px");g.style.setProperty("--gap",gap+"px")}
let RZ=0;addEventListener("resize",()=>{cancelAnimationFrame(RZ);RZ=requestAnimationFrame(()=>{if(VIEW!=="match"||!M)return;const was=COLS;if((wideMode()?Math.max(M.lv.c,M.lv.r):M.lv.c)!==was)drawGrid();layoutGrid()})});
function setCard(i){const b=$("m-grid")&&$("m-grid").querySelector(`[data-i="${i}"]`);if(!b)return;const r=Math.floor(i/COLS)+1,c=i%COLS+1,up=M.up.includes(i),dn=M.done.has(i);
  b.classList.toggle("up",up||dn);b.classList.toggle("done",dn);b.setAttribute("aria-label",dn?L("cardDone",r,c):up?L("cardUp",r,c):L("card",r,c));if(dn)b.setAttribute("aria-disabled","true")}
function hud(){const m=$("h-m"),p=$("h-p");if(m)m.textContent=M.moves;if(p)p.textContent=M.done.size/2+"/"+pairsOf(M.lv)}
function flip(i){if(!M||M.over||document.body.classList.contains("modal"))return;
  // แตะใบที่ 3 ระหว่างรอคว่ำคู่ที่ไม่ตรง: คว่ำทันทีแล้วเปิดใบใหม่ (ไม่ต้องรอ)
  if(M.lock){if(M.miss){clearTimeout(M.miss.t);M.miss.fn()}else return}
  if(M.done.has(i)||M.up.includes(i))return;
  if(M.t0==null){M.t0=performance.now();M.run=M.t0;startClock()}
  M.up.push(i);setCard(i);Sound.play("cardFlip");
  if(M.up.length<2)return;
  M.moves++;hud();const [a,b]=M.up;
  if(M.deck[a]===M.deck[b]){M.done.add(a);M.done.add(b);M.up=[];setTimeout(()=>{setCard(a);setCard(b);Sound.play("memMatch");$("m-live").textContent=L("matchA")},reducedMotion()?0:260);hud();
    if(M.done.size===M.deck.length)finishMatch();return}
  M.lock=true;const fn=()=>{M.lock=false;M.miss=null;M.up=[];setCard(a);setCard(b)};M.miss={fn,t:setTimeout(()=>{fn();Sound.play("memMiss")},reducedMotion()?900:1000)};$("m-live").textContent=L("missA");
  [a,b].forEach(k=>{const e=$("m-grid").querySelector(`[data-i="${k}"]`);if(e&&!reducedMotion()){e.classList.remove("no");void e.offsetWidth;e.classList.add("no")}})}
async function quitGame(){const ok=window.BBResult?await BBResult.confirm({title:L("quitH"),text:L("quitS"),ok:L("quitOk"),cancel:L("keep"),icon:"🚪"}):true;if(!ok)return;
  if(S){S.over=true;S=null}if(M){M.over=true;if(M.miss)clearTimeout(M.miss.t);M=null}renderHome()}
function finishMatch(){M.over=true;const sec=elapsed();if(M.run){M.acc+=performance.now()-M.run;M.run=0}stopClock();const lv=M.lv,moves=M.moves,score=scoreOf(lv,sec,moves),st=starsOf(lv,moves);
  const lvBefore=window.BBLevel?BBLevel.summary():null,prev=P.best[lv.k]?{...P.best[lv.k]}:null;
  P.runs++;P.pairs+=pairsOf(lv);
  if(!prev||score>prev.s)P.best[lv.k]={s:score,t:Math.round(sec),m:moves,st};
  const official=!!(M.daily&&M.official&&!P.daily[M.daily]);if(official)P.daily[M.daily]={s:score,t:Math.round(sec),m:moves,st};
  saveP();ev("done_"+lv.k);
  const R={kind:"m",lv,theme:M.theme,seed:M.seed,sec,moves,score,st,prev,daily:M.daily,official,chal:M.chal,lvBefore};
  try{window.dispatchEvent(new CustomEvent("beepbloom:progress",{detail:{game:"mm",finished:true,daily:official,delay:3200}}))}catch(e){}
  setTimeout(()=>{Sound.play("memWin");setTimeout(()=>showResult(R),reducedMotion()?200:700)},350)}
// ---------- โหมด 2: จำลำดับ ----------
const SHAPES=['<path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 21l1.6-7L2 9.2l7.1-.6z"/>','<circle cx="12" cy="12" r="9"/>','<path d="M12 3l10 18H2z"/>','<path d="M12 1.5l10.5 10.5L12 22.5 1.5 12z"/>'];   // รูปทรงบนปุ่ม (ช่วยคนตาบอดสี)
const PADKEY={"1":0,"2":1,"3":2,"4":3,q:0,w:1,a:2,s:3};
function startSeq(o){const r=rngOf("seq|"+o.seed);S={seed:o.seed,r,seq:[],i:0,phase:"wait",over:false,daily:o.daily||null,official:!!o.official,chal:o.chal||null,tok:0};
  show("seq");preload(ART.pads);renderSeq();ev("seq");setTimeout(()=>{if(S&&!S.over)nextRound()},reducedMotion()?300:700)}
function renderSeq(){if(!S)return;const el=$("v-seq"),n=Math.max(0,S.seq.length);
  el.innerHTML=`<div class="mm-hud"><button type="button" class="mm-x" id="s-x" aria-label="${esc(L("quit"))}">✕</button>
      <div class="mm-hs"><b id="s-r">${n||1}</b><small>${esc(L("round"))}</small></div><div class="mm-hs"><b>${P.seq||0}</b><small>${esc(L("best"))}</small></div>${S.chal?`<div class="mm-hs"><b>${S.chal.n}</b><small>${esc(L("challenge"))}</small></div>`:""}</div>
    <p class="mm-eb">${esc(S.daily?L("daily")+" · "+L("dSeq"):L("mSeq"))}</p>
    <p class="mm-st" id="s-st" role="status" aria-live="polite">${esc(S.phase==="input"?L("yourTurn"):L("watch"))}</p>
    <div class="mm-pads" id="s-pads" data-ph="${S.phase}">${[0,1,2,3].map(i=>`<button type="button" class="mm-pad p${i}" data-p="${i}" aria-label="${esc((i+1)+" · "+L("pads")[i]+" "+["★","●","▲","◆"][i])}"><img src="${esc(ART.pads[i])}" alt="" draggable="false"></button>`).join("")}</div>`;
  $("s-x").onclick=quitGame;$("s-pads").onpointerdown=e=>{const b=e.target.closest("[data-p]");if(b){e.preventDefault();press(+b.dataset.p)}};
  $("s-pads").onclick=e=>{if(e.detail===0){const b=e.target.closest("[data-p]");if(b)press(+b.dataset.p)}}}   // Enter/Space บนปุ่ม (คีย์บอร์ด)
// ความยาวโน้ต (ms) ใช้ร่วมกันทั้งตอนโชว์ลำดับและตอนผู้เล่นกด: เสียง + ไฟติดยาวเท่ากัน · สั้นลงเล็กน้อยเมื่อลำดับยาวขึ้น
const noteMs=n=>Math.max(240,380-n*10),LIT=[0,0,0,0];
function lightPad(i,ms){const b=$("s-pads")&&$("s-pads").querySelector(`[data-p="${i}"]`);Sound.play("pad",i,ms/1000);if(!b)return;clearTimeout(LIT[i]);document.querySelectorAll("#s-pads .mm-pad.on").forEach(x=>{if(x!==b)x.classList.remove("on")});b.classList.add("on");LIT[i]=setTimeout(()=>b.classList.remove("on"),ms)}
const setSt=(t,cls)=>{const e=$("s-st");if(e){e.textContent=t;e.className="mm-st"+(cls?" "+cls:"")}};
const setPh=ph=>{S.phase=ph;const p=$("s-pads");if(p)p.dataset.ph=ph};
function nextRound(){if(!S||S.over)return;S.seq.push(Math.floor(S.r()*4));S.i=0;const tok=++S.tok,n=S.seq.length;const r=$("s-r");if(r)r.textContent=n;
  setPh("show");setSt(L("watch"));const on=noteMs(n),gap=Math.max(140,280-n*8);let k=0;
  const step=()=>{if(!S||S.over||tok!==S.tok)return;if(k>=S.seq.length){setPh("input");setSt(L("yourTurn"));return}lightPad(S.seq[k],on);k++;setTimeout(step,on+gap)};setTimeout(step,450)}
function press(i){if(!S||S.over||S.phase!=="input"||document.body.classList.contains("modal"))return;
  if(S.seq[S.i]===i){lightPad(i,noteMs(S.seq.length));S.i++;if(S.i===S.seq.length){setPh("wait");setSt(L("nice"),"ok");setTimeout(nextRound,reducedMotion()?500:750)}return}
  // ผิด: เสียงเตือน · กะพริบปุ่มที่ถูกให้ดู · จบเกม
  S.over=true;setPh("over");Sound.play("memBad");setSt(L("wrong"),"no");const want=S.seq[S.i],pads=$("s-pads");
  const wb=pads&&pads.querySelector(`[data-p="${i}"]`);if(wb&&!reducedMotion()){wb.classList.add("no");setTimeout(()=>wb.classList.remove("no"),500)}
  const cb=pads&&pads.querySelector(`[data-p="${want}"]`);if(cb){cb.classList.add("hint");setTimeout(()=>cb.classList.remove("hint"),1500)}
  setTimeout(finishSeq,1700)}
document.addEventListener("keydown",e=>{if(VIEW!=="seq"||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;const k=PADKEY[e.key.toLowerCase()];if(k!=null){e.preventDefault();press(k)}});
function finishSeq(){if(!S)return;const n=Math.max(0,S.seq.length-1),lvBefore=window.BBLevel?BBLevel.summary():null,prev=P.seq||0;
  P.runs++;if(n>P.seq)P.seq=n;const dk=S.daily?S.daily+":seq":null,official=!!(dk&&S.official&&!P.daily[dk]);if(official)P.daily[dk]={n};saveP();ev("seq_done");
  try{window.dispatchEvent(new CustomEvent("beepbloom:progress",{detail:{game:"mm",finished:true,daily:official,delay:3200}}))}catch(e){}
  const R={kind:"s",n,seed:S.seed,prev,daily:S.daily,official,chal:S.chal,lvBefore};S=null;showResult(R)}
// ---------- หน้าผลลัพธ์ (BBResult กลาง) ----------
const MASC=ART.masc||{};
function showResult(R){show("result");if(R.kind==="m"&&M)M=null;const isM=R.kind==="m",d=dayKey();
  const pct=isM?(R.st===3?(R.moves===pairsOf(R.lv)?1:.92):R.st===2?.75:.55):Math.min(1,R.n/12);
  const near=isM?(R.prev&&R.score<R.prev.s&&R.score>=R.prev.s*.85):(R.prev&&R.n<R.prev&&R.n>=R.prev-1&&R.n>0);
  const tk=window.BBResult?BBResult.tone(pct,{near}):"great";
  const cur=isM?R.score:R.n,best=isM?(R.prev?R.prev.s:0):R.prev;
  const compare=!best?(cur>0?{kind:"first",current:cur}:null):cur>best?{kind:"pb",current:cur,previous:best}:near?{kind:"near",current:cur,best}:{kind:"keep",best};
  const chips=[];if(isM)chips.push({t:starStr(R.st),cls:"gold"});
  if(R.chal){const win=isM?(R.sec<R.chal.t||(Math.round(R.sec)===R.chal.t&&R.moves<=R.chal.m)||R.moves<R.chal.m&&R.sec<=R.chal.t):R.n>R.chal.n;chips.push({t:win?L("beat"):L("lost"),cls:win?"gold":"cy"})}
  if(R.daily&&!R.official)chips.push({t:L("pracNote"),cls:"cy"});
  const lvA=window.BBLevel?BBLevel.summary():null,lvB=R.lvBefore;
  const progress=lvA?[{label:L("lvlP")+" "+lvA.lvl+" · "+BBLevel.title(lvA.idx,UI),from:lvB&&lvB.lvl===lvA.lvl?lvB.pts-BBLevel.AT[lvA.idx]:0,to:lvA.pts-BBLevel.AT[lvA.idx],max:lvA.next?lvA.next-BBLevel.AT[lvA.idx]:1,
    text:lvA.next?`${lvA.pts.toLocaleString("en-US")} / ${lvA.next.toLocaleString("en-US")}`:lvA.pts.toLocaleString("en-US"),delta:lvB&&lvA.pts>lvB.pts?"+"+(lvA.pts-lvB.pts):""}]:null;
  const ranking=R.daily?{title:R.official?L("dDone"):L("dPrac"),main:isM?fmtT(R.sec):String(R.n),sub:isM?L("resSub",fmtT(R.sec),R.moves):L("seqSub",R.n),note:R.official?"":L("pracNote"),
    daily:{streakLabel:L("dayStreak"),streak:"🔥 "+streakNow(),tomorrow:L("tomorrow"),resetAt:nextMidnightTH()}}:null;
  let goal=null;if(isM){const nx=LEVELS[LEVELS.indexOf(R.lv)+1];goal=R.st<3?{icon:"⭐",title:L("goal3"),text:L("goal3T",star3(R.lv)),pct:Math.min(100,100*star3(R.lv)/R.moves)}:nx&&lvOk(R.theme,nx)?{icon:"🚀",title:L("goal3"),text:L("goalLv",lvName(nx)),pct:100}:null}
  else{const g=Math.max(5,(Math.floor(Math.max(R.n,P.seq)/5)+1)*5);goal={icon:"🎯",title:L("goal3"),text:L("goalSeq",g),pct:Math.min(100,100*R.n/g)}}
  const chalO=isM?{k:"m",lv:R.lv.k,theme:R.theme,seed:R.seed,t:R.sec,m:R.moves}:{k:"s",seed:R.seed,n:R.n};
  const chalTxt=isM?L("chalTxtM",lvName(R.lv),fmtT(R.sec),R.moves):L("chalTxtS",R.n),shareTxt=isM?L("shareTxtM",lvName(R.lv),fmtT(R.sec),R.moves,starStr(R.st)):L("shareTxtS",R.n);
  const again=()=>{if(isM)startMatch({lv:R.lv.k,theme:R.theme,seed:R.chal?R.seed:newSeed(),chal:R.chal||null});else startSeq({seed:R.chal?R.seed:newSeed(),chal:R.chal||null})};
  if(!window.BBResult){renderHome();return}
  const m=MASC[{perfect:"m13",amazing:"m10",great:"m5",nice:"m2",again:"m4",close:"m9"}[tk]]||MASC.m10||"";
  const cfg={theme:"mm",tone:tk,eyebrow:(R.daily?(R.official?L("dDone"):L("dPrac")):isM?L("mMatch")+" · "+lvName(R.lv):L("mSeq")),title:BBResult.titleOf(tk),mascot:m,
    score:{value:isM?R.score:R.n,label:isM?L("score"):L("seqUnit")},scoreSub:isM?L("resSub",fmtT(R.sec),R.moves):L("seqSub",R.n),compare,chips,
    stats:isM?[{v:fmtT(R.sec),l:L("time")},{v:String(R.moves),l:L("moves")},{v:Math.round(100*pairsOf(R.lv)/R.moves)+"%",l:L("acc")},{v:starStr(R.st),l:L("stars")}]
      :[{v:String(R.n),l:L("length")},{v:String(Math.max(P.seq,R.n)),l:L("best")}],
    primary:{label:L("playAgain"),icon:"↻",onClick:again},
    secondary:[{label:L("challenge"),icon:"⚔️",onClick:()=>shareChal(chalO,chalTxt)},{label:L("share"),icon:"📤",kind:"share"}],
    share:{getCard:story=>drawCard(story,R),fileName:s=>"beepbloom-memory_"+d+(s?"_story":"")+".png",text:shareTxt+"\n"+BASE,short:shareTxt,caption:shareTxt,url:BASE,alt:L("cardAlt")},
    progress,ranking,nextGoal:goal,
    more:[{label:L("gameHome"),icon:"🏠",home:true,onClick:renderHome},...(isM?[{label:L("mSeq"),icon:"🎵",onClick:()=>startSeq({seed:newSeed()})}]:[{label:L("mMatch"),icon:"🃏",onClick:()=>startMatch({lv:P.lv,theme:P.theme,seed:newSeed()})}]),{label:L("otherGames"),icon:"🎮",onClick:()=>{location.href=LINK_HOME}}],
    celebrate:compare&&compare.kind==="pb"?"big":tk==="perfect"||tk==="amazing",sound:null};
  $("v-result").innerHTML=`<div id="r-bbr"></div>`;BBResult.render($("r-bbr"),cfg)}
async function shareChal(o,text){const url=chalUrl(o);
  if(navigator.share&&matchMedia("(pointer:coarse)").matches){try{await navigator.share({text,url});return}catch(e){if(e&&e.name==="AbortError")return}}
  try{await navigator.clipboard.writeText(text+" "+url);toast(L("copied"))}catch(e){prompt("",url)}}
// การ์ดแชร์ (PNG 4:5 / 9:16): พื้นดำ + ประกายเขียวมะนาว/น้ำเงิน · ชื่อเกม · ผล · มาสคอต
function loadImg(u){return new Promise(r=>{if(!u)return r(null);const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=u})}
async function drawCard(story,R){const W=1080,H=story?1920:1350,c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d");if(!x)return null;
  try{await document.fonts.ready}catch(e){}
  x.fillStyle="#07080F";x.fillRect(0,0,W,H);const g1=x.createRadialGradient(140,120,10,140,120,720);g1.addColorStop(0,"rgba(212,255,46,.30)");g1.addColorStop(1,"rgba(212,255,46,0)");x.fillStyle=g1;x.fillRect(0,0,W,H);
  const g2=x.createRadialGradient(W-80,H-80,10,W-80,H-80,900);g2.addColorStop(0,"rgba(42,69,255,.45)");g2.addColorStop(1,"rgba(42,69,255,0)");x.fillStyle=g2;x.fillRect(0,0,W,H);
  const F=(w,s)=>`${w} ${s}px Fredoka, Mitr, "Leelawadee UI", sans-serif`,isM=R.kind==="m",cy=story?260:150;x.textAlign="center";
  x.fillStyle="#D4FF2E";x.font=F(700,46);x.fillText("Beepbloom",W/2,cy);x.fillStyle="#F7F7FF";x.font=F(700,92);x.fillText("🧠 "+L("title"),W/2,cy+120);
  x.fillStyle="#B9A6FF";x.font=F(600,44);x.fillText(isM?L("mMatch")+" · "+lvName(R.lv):L("mSeq"),W/2,cy+190);
  const im=await loadImg(MASC.m10||MASC.m5);const my=cy+250,mh=story?520:380;if(im){const s=mh/im.height;x.drawImage(im,W/2-im.width*s/2,my,im.width*s,mh)}
  const by=my+mh+(story?150:110);x.fillStyle="#D4FF2E";x.font=F(700,story?170:150);x.fillText(isM?fmtT(R.sec):String(R.n),W/2,by);
  x.fillStyle="#F7F7FF";x.font=F(600,52);x.fillText(isM?L("resSub",fmtT(R.sec),R.moves).replace(/^⏱ \S+ · /,"")+"  "+starStr(R.st):L("seqUnit"),W/2,by+80);
  x.fillStyle="#2A45FF";const bw=640,bh=96,bx=W/2-bw/2,byy=H-(story?260:170);x.beginPath();x.roundRect?x.roundRect(bx,byy,bw,bh,48):x.rect(bx,byy,bw,bh);x.fill();
  x.fillStyle="#fff";x.font=F(700,44);x.fillText(BASE.replace(/^https?:\/\//,""),W/2,byy+63);
  return await new Promise(r=>c.toBlob(r,"image/png"))}
// ---------- ภาษา ----------
function applyLang(){document.documentElement.lang=UI;document.querySelectorAll("[data-i]").forEach(el=>{const v=L(el.dataset.i);if(typeof v==="string")el.textContent=v});
  $("lg-th").setAttribute("aria-pressed",String(UI==="th"));$("lg-en").setAttribute("aria-pressed",String(UI==="en"));
  const sb=$("snd");sb.textContent=Sound.on?"🔊":"🔇";sb.setAttribute("aria-label",L("sound"));sb.setAttribute("aria-pressed",String(Sound.on))}
$("snd").onclick=()=>{Sound.toggle();applyLang();if(Sound.on)Sound.play("cardFlip")};
document.querySelectorAll(".lang [data-lg]").forEach(b=>b.onclick=()=>{if(UI===b.dataset.lg)return;UI=b.dataset.lg;store.set("esqLang",UI);applyLang();
  if(VIEW==="home")renderHome();else if(VIEW==="match")renderMatch();else if(VIEW==="seq")renderSeq()});
applyLang();renderHome();
