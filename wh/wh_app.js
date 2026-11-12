// ===================== SPIN THE WHEEL (วงล้อสุ่ม · /games/spin-wheel) · เล่นในเครื่องล้วน ไม่มี API =====================
// รายการบนวงล้อ: กรอกชื่อคน / กรอกเอง / หมวดสำเร็จรูป · ช่องวงล้อวาดด้วย SVG ตามจำนวนรายการ (2–40)
// ภาพ (wh/art · สร้างด้วย wh/tools/wh_art.py): ขอบวงล้อ 4 สี (ธีม) · ลูกศร 4 สี · ฐานตั้ง · ปุ่มดาวกลาง · ปุ่มไอคอน · เสียงจาก bb_sfx.js
// สถานะในเครื่อง (whState): ธีม · หมวด · รายชื่อ · รายการของฉัน · ตัดตัวที่ได้ออก · ความยาวการหมุน · ประวัติ
const ART="__WHART__",RIN=__WHRIN__,COVER="__WHCOVER__",BULBS=__WHBULBS__;   // BULBS: ตำแหน่งหลอดไฟบนขอบแต่ละสี [x%,y%,ขนาด%] จาก wh/tools/wh_bulbs.py
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const store={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const img=n=>ART+n+".webp";
const reducedMotion=()=>window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
const rnd=n=>{try{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]%n}catch(e){return Math.floor(Math.random()*n)}};
// ---------- ข้อความ 2 ภาษา ----------
const I={th:{hubBack:"← หน้าแรก",title:"วงล้อสุ่ม",tagline:"กรอกชื่อคนหรือกติกาเอง หรือเลือกหมวดสำเร็จรูป แล้วหมุนลุ้นกันทั้งวง เล่นได้ทั้งมือถือ แท็บเล็ต และจอทีวี",
    spin:"หมุนเลย",spinning:"กำลังหมุน…",got:"ได้แก่",again:"หมุนอีกครั้ง",left:n=>`${n} รายการบนวงล้อ`,need2:"ใส่อย่างน้อย 2 รายการ",
    edit:"แก้รายการ",editH:"รายการบนวงล้อ",editS:"บรรทัดละ 1 รายการ (2–100 รายการ) · ใส่ \"ป้ายสั้น|ข้อความเต็ม\" ได้",editDef:"↺ คืนรายการเดิมของหมวด",edited:"แก้แล้ว",editedT:"ใช้รายการที่แก้เอง",save:"ใช้รายการนี้",cancel:"ยกเลิก",
    settings:"ตั้งค่า",theme:"สีวงล้อ",themes:{blue:"น้ำเงิน",lime:"เขียวมะนาว",purple:"ม่วง",red:"แดง"},len:"ความยาวการหมุน",lens:["สั้น","ปกติ","ลุ้นนาน"],remove:"ตัดตัวที่ได้ออกจากวงล้อ",
    reset:"คืนรายการทั้งหมด",hist:"ล่าสุด",share:"แชร์ผล",shareT:(c,x)=>`🎡 วงล้อสุ่ม (${c}) ได้: ${x}`,copied:"คัดลอกแล้ว",sound:"เสียง",full:"เต็มจอ",unfull:"ออกจากเต็มจอ",done:"เสร็จ",
    catL:"หมวด",adultQ:"หมวด 18+ สำหรับผู้ใหญ่",adultT:"เนื้อหาเป็นคำถาม/คำท้าแนวจีบ ๆ สำหรับผู้มีอายุ 18 ปีขึ้นไป ทุกข้อทำเมื่อทุกคนยินยอม และข้ามได้เสมอ · ยืนยันว่าทุกคนในวงอายุ 18+ ?",adultOk:"ทุกคนอายุ 18+ แล้ว",
    adultNote:"🔞 ผู้ใหญ่เท่านั้น · ทุกข้อทำเมื่อทุกคนยินยอม ข้ามได้เสมอ",pendT:x=>`กดหมุนครั้งถัดไปแล้ว "${x}" จะถูกตัดออก`,mode:"แบบการสุ่ม",modeKeep:"🔁 สุ่มแล้วยังอยู่",modeCut:"✂️ ตัดออกทีละตัว",
    switchQ:c=>`เปลี่ยนเป็นหมวด ${c}?`,switchT:"รายการที่กรอกไว้ยังเก็บอยู่ กลับมาเลือกหมวดเดิมได้ · ตัวที่ตัดออกไปแล้วจะกลับมาครบ",switchOk:"เปลี่ยนหมวด",
    drinkNote:"🥤 ดื่มอย่างรับผิดชอบ น้ำเปล่าแทนได้ทุกข้อ",allOut:"สุ่มครบทุกตัวแล้ว กด ↺ เพื่อเริ่มใหม่",lastOne:x=>`เหลือตัวสุดท้าย: ${x} · กด ↺ เพื่อเริ่มใหม่`,cont:"เล่นต่อ",leftN:n=>`เหลืออีก ${n} รายการบนวงล้อ`,
    sampleNames:["ผู้เล่น 1","ผู้เล่น 2","ผู้เล่น 3","ผู้เล่น 4"],
    howH:"วิธีเล่น",how:["เลือกหมวดจากรายการ หรือกด ✏️ เพื่อกรอกชื่อคน/กติกาเอง บรรทัดละ 1 รายการ","เลือกแบบการสุ่ม: สุ่มแล้วยังอยู่ หรือตัดออกทีละตัว (ตัวที่ได้ยังอยู่บนวงล้อจนกว่าจะกดหมุนครั้งถัดไป)","กดปุ่มหมุน หรือแตะดาวกลางวงล้อ ลูกศรด้านบนชี้ช่องไหนได้ช่องนั้น","กด ⛶ เปิดเต็มจอบนทีวี · หมวดปาร์ตี้กินเหล้าดื่มอย่างรับผิดชอบ น้ำเปล่าแทนได้"]},
  en:{hubBack:"← Home",title:"Spin the Wheel",tagline:"Type names or your own rules, or pick a ready-made category, then spin it together. Works on phones, tablets and the TV.",
    spin:"Spin",spinning:"Spinning…",got:"It's",again:"Spin again",left:n=>`${n} items on the wheel`,need2:"Add at least 2 items",
    edit:"Edit list",editH:"Items on the wheel",editS:"One item per line (2–100 items) · \"short label|full text\" works too",editDef:"↺ Restore the original list",edited:"edited",editedT:"Using your edited list",save:"Use this list",cancel:"Cancel",
    settings:"Settings",theme:"Wheel colour",themes:{blue:"Blue",lime:"Lime",purple:"Purple",red:"Red"},len:"Spin length",lens:["Short","Normal","Long"],remove:"Remove the winner from the wheel",
    reset:"Restore all items",hist:"Recent",share:"Share result",shareT:(c,x)=>`🎡 Spin the Wheel (${c}): ${x}`,copied:"Copied",sound:"Sound",full:"Full screen",unfull:"Exit full screen",done:"Done",
    catL:"Category",adultQ:"18+ category",adultT:"Flirty questions and dares for adults 18 and over. Only do what everyone is comfortable with, skipping is always fine · Is everyone here 18+?",adultOk:"We're 18+",
    adultNote:"🔞 Adults only · only with everyone's consent, skipping is always fine",pendT:x=>`"${x}" will be removed when you spin again`,mode:"Spin mode",modeKeep:"🔁 Keep everything",modeCut:"✂️ Remove one at a time",
    switchQ:c=>`Switch to ${c}?`,switchT:"Your typed list is kept, so you can switch back · removed items return",switchOk:"Switch",
    drinkNote:"🥤 Drink responsibly, water works for every one",allOut:"Everything has been drawn, tap ↺ to start over",lastOne:x=>`Last one left: ${x} · tap ↺ to start over`,cont:"Continue",leftN:n=>`${n} items left on the wheel`,
    sampleNames:["Player 1","Player 2","Player 3","Player 4"],
    howH:"How to play",how:["Pick a category from the list, or tap ✏️ to type names or rules, one per line","Choose a spin mode: keep everything, or remove one at a time (the winner stays until the next spin)","Press Spin or tap the star, whatever the top pointer lands on wins","Tap ⛶ for full screen on a TV · drink responsibly, water works too"]}};
let UI=(new URLSearchParams(location.search).get("lang")||store.get("esqLang",null)||(/^th/i.test(navigator.language||"th")?"th":"en"));if(!I[UI])UI="th";
const L=(k,...a)=>{const v=(I[UI]||I.th)[k];return typeof v==="function"?v(...a):v};
// ---------- เสียง: ของจริงจาก bb_sfx.js + เพลงสั้นตอนได้ผล ----------
const Sound={get on(){return store.get("esqSound",true)!==false},toggle(){store.set("esqSound",!this.on);return this.on},
  play(k,...a){if(!this.on)return;if(k==="win"){this.jingle();return}if(typeof SFX!=="undefined"&&SFX.has(k))SFX.play(k,...a)},
  jingle(){try{const c=this.ctx||(this.ctx=new (window.AudioContext||window.webkitAudioContext)());if(c.state==="suspended")c.resume();const t=c.currentTime+.02;
    [523,659,784,1047].forEach((f,i)=>{const o=c.createOscillator(),g=c.createGain();o.type="triangle";o.frequency.value=f;g.gain.setValueAtTime(.0001,t+i*.09);g.gain.exponentialRampToValueAtTime(.08,t+i*.09+.01);g.gain.exponentialRampToValueAtTime(.0001,t+i*.09+.3);o.connect(g).connect(c.destination);o.start(t+i*.09);o.stop(t+i*.09+.32)})}catch(e){}}};
function toast(t,ms=2000){const el=document.createElement("div");el.className="toast";el.setAttribute("role","status");el.textContent=t;document.body.appendChild(el);setTimeout(()=>el.remove(),ms)}
function overlay(html,label){const host=$("ovl"),prev=document.activeElement;host.innerHTML=`<div class="ovl" role="dialog" aria-modal="true" aria-label="${esc(label)}"><div class="sheet"><span class="grab" aria-hidden="true"></span>${html}</div></div>`;
  const bg=host.querySelector(".ovl");document.body.classList.add("modal");const k=e=>{if(e.key==="Escape")close()};document.addEventListener("keydown",k);bg.addEventListener("click",e=>{if(e.target===bg)close()});
  let closed=false;function close(){if(closed)return;closed=true;document.removeEventListener("keydown",k);host.innerHTML="";document.body.classList.remove("modal");try{prev&&prev.focus({preventScroll:true})}catch(e){}}
  setTimeout(()=>{const f=host.querySelector("textarea,button");f&&f.focus({preventScroll:true})},30);return {close,el:host}}
function ev(name){if(!/^https?:$/.test(location.protocol)||/localhost|127\.0\.0\.1|claude|usercontent/.test(location.hostname))return;try{fetch("/api/ev",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({k:"wh:"+name}),keepalive:true}).catch(()=>{})}catch(e){}}
// ---------- สถานะ ----------
const THEMES=["blue","lime","purple","red"];
// สีช่องของแต่ละธีม (วนตามลำดับ) · หมึกตัวอักษรเลือกตามความสว่างของช่อง
const PAL={blue:["#2A45FF","#B9A6FF","#D4FF2E","#ffffff"],lime:["#D4FF2E","#2A45FF","#B9A6FF","#ffffff"],purple:["#B9A6FF","#2A45FF","#D4FF2E","#f3efff"],red:["#ff3346","#ffffff","#2A45FF","#D4FF2E"]};
const ink=h=>{const n=parseInt(h.slice(1),16),r=n>>16,g=n>>8&255,b=n&255;return (r*299+g*587+b*114)/1000>150?"#07080F":"#ffffff"};
let W=Object.assign({theme:"blue",cat:"names",names:[],custom:[],edits:{},remove:false,out:[],hist:[],rot:0,len:1},store.get("whState",{}));
// หมวด/รายการทั้งหมดอยู่ใน wh_data.js (WH_DATA) · หมวด 18+ ต้องยืนยันอายุครั้งแรก (whAdult)
const D=()=>WH_DATA[UI]||WH_DATA.th,catName=k=>D().cats[k]||k,ADULT=WH_DATA.adult,DRINK=WH_DATA.drink,adultOk=()=>store.get("whAdult",false)===true;
if(!THEMES.includes(W.theme))W.theme="blue";if(!(W.cat in WH_DATA.th.cats)||(ADULT.includes(W.cat)&&!adultOk()))W.cat="names";if(!Array.isArray(W.out))W.out=[];if(typeof W.pend!=="string")W.pend=null;if(!W.edits||typeof W.edits!=="object")W.edits={};
const saveW=()=>store.set("whState",W);
// หมวดสำเร็จรูปแก้รายการได้เฉพาะหมวดนั้น (W.edits[ภาษา][หมวด]) · ลบรายการที่แก้ = กลับเป็นรายการเดิม
const editOf=cat=>(W.edits[UI]||{})[cat],NUMRE=/^num(\d*)$/;
function defList(cat){const m=NUMRE.exec(cat);if(m)return Array.from({length:+(m[1]||10)},(_,i)=>String(i+1));return (D().lists[cat]||[]).slice()}
function base(cat){if(cat==="names")return W.names.length>=2?W.names.slice():L("sampleNames").slice();if(cat==="custom")return W.custom.slice();
  const e=editOf(cat);return Array.isArray(e)&&e.length>=2?e.slice():defList(cat)}
// แบบตัดออก: ตัวที่เพิ่งได้ (W.pend) ยังอยู่บนวงล้อจนกว่าจะกดหมุนครั้งถัดไป · live = ตัวที่ยังสุ่มได้จริง
const items=()=>base(W.cat).filter(x=>!W.out.includes(x)),live=()=>items().filter(x=>x!==W.pend);
const clearOut=()=>{W.out=[];W.pend=null};
// ---------- วาดวงล้อ ----------
// รายการ "ป้ายสั้น|ข้อความเต็ม": บนวงล้อใช้ป้ายสั้น · ผลแสดงข้อความเต็ม (พิมพ์เองก็ใช้รูปแบบนี้ได้)
const lab=t=>String(t).split("|")[0].trim()||String(t),fullT=t=>{t=String(t);const i=t.indexOf("|");return (i<0?t:t.slice(i+1)).trim()||lab(t)};
// ความกว้างที่มองเห็น: สระบน/ล่าง วรรณยุกต์ไทยไม่กินที่
const THM=/[ัิ-ฺ็-๎]/;
const vis=s=>[...s].filter(ch=>!THM.test(ch)).length;
// ตัดเป็นหน่วยตัวอักษรที่มองเห็น (ไม่แยกสระ/วรรณยุกต์ออกจากพยัญชนะ)
const units=s=>{const u=[];for(const ch of s){if(THM.test(ch)&&u.length)u[u.length-1]+=ch;else u.push(ch)}return u};
function fitLabel(s,maxU){const u=units(s);return u.length<=maxU?s:u.slice(0,Math.max(1,maxU-1)).join("")+"…"}
function split2(s){const u=units(s),half=u.length/2;let best=-1;u.forEach((x,k)=>{if(x===" "&&(best<0||Math.abs(k-half)<Math.abs(best-half)))best=k});
  if(best>0&&Math.abs(best-half)<u.length*.3)return [u.slice(0,best).join(""),u.slice(best+1).join("")];const k=Math.ceil(half);return [u.slice(0,k).join(""),u.slice(k).join("")]}
// ป้ายบนช่อง: พื้นที่ตามแนวรัศมี ~66 หน่วย (จากขอบเข้าไปถึงปุ่มกลาง) · ความสูงตามแนวโค้งของช่อง → เลือกขนาดตัวอักษรเอง 1 บรรทัด หรือ 2 บรรทัด
function labelSVG(text,n){const len=66,cw=.56,arc=2*Math.PI*58/n*.82,one=Math.min(15,arc/1.15),two=Math.min(13,arc/2.35),v=vis(text);
  // ช่องเยอะ (เลข 1–50 / 1–100): ตัวอักษรเล็กตามความกว้างช่องใกล้ขอบ · ข้อความยาวตัดให้พอดี
  if(n>40){const f=Math.min(9,2*Math.PI*84/n*.85);return {fs:f,lines:[fitLabel(text,Math.max(2,Math.floor(26/(cw*f))))]}}
  const f1=Math.min(one,len/(cw*Math.max(v,1)));if(f1>=8.5||n>24)return {fs:Math.max(6.5,f1),lines:[f1>=6.5?text:fitLabel(text,Math.floor(len/(cw*6.5)))]};
  let [l1,l2]=split2(text);const mv=Math.max(vis(l1),vis(l2)),f2=Math.min(two,len/(cw*mv));if(f2>=6.5)return {fs:f2,lines:[l1,l2]};
  const maxU=Math.floor(len/(cw*6.5));return {fs:Math.min(two,6.5),lines:[fitLabel(l1,maxU),fitLabel(l2,maxU)]}}
function wheelSVG(list){const n=list.length,a=360/n,R=100,pal=PAL[W.theme],pt=d=>{const r=(d-90)*Math.PI/180;return [(R*Math.cos(r)).toFixed(2),(R*Math.sin(r)).toFixed(2)]};
  const col=i=>n%pal.length===1&&i===n-1?1:i%pal.length;
  let hi="";
  const svg=`<svg class="wh-svg" viewBox="-100 -100 200 200" aria-hidden="true">${list.map((t,i)=>{const [x1,y1]=pt(i*a),[x2,y2]=pt((i+1)*a),c=pal[col(i)],mid=i*a+a/2,{fs,lines}=labelSVG(lab(t),n);
    if(W.pend&&t===W.pend)hi=`<path class="wh-pend" d="M0 0L${x1} ${y1}A${R} ${R} 0 ${a>180?1:0} 1 ${x2} ${y2}Z" fill="none" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/>`;
    const tf=mid>180?`rotate(${mid+90}) translate(${-R*.9} 0)`:`rotate(${mid-90}) translate(${R*.9} 0)`;
    const body=lines.length===1?esc(lines[0]):`<tspan x="0" dy="-.6em">${esc(lines[0])}</tspan><tspan x="0" dy="1.2em">${esc(lines[1])}</tspan>`;
    return `<path d="M0 0L${x1} ${y1}A${R} ${R} 0 ${a>180?1:0} 1 ${x2} ${y2}Z" fill="${c}" stroke="#07080F" stroke-width="${n>40?.3:.7}"/><text transform="${tf}" text-anchor="${mid>180?"start":"end"}" dominant-baseline="central" font-size="${fs.toFixed(2)}" fill="${ink(c)}">${body}</text>`}).join("")}`;return svg+hi+"</svg>"}
const btn=(id,icon,label,cls="")=>`<button type="button" class="wh-ib${cls?" "+cls:""}" id="${id}" aria-label="${esc(label)}" title="${esc(label)}"><img src="${img("b-"+icon)}" alt="" width="140" height="140"></button>`;
// ไฟบนขอบวงล้อ: วางทับหลอดจริงของแต่ละสี · .run = ไฟวิ่งวนตอนหมุน · .win = กะพริบสลับตอนได้ผล
const bulbsHTML=()=>{const b=BULBS[W.theme]||[];return `<div class="wh-bulbs" id="wh-bulbs" aria-hidden="true" style="--n:${b.length}">${b.map((p,i)=>`<i style="left:${p[0]}%;top:${p[1]}%;width:${(p[2]*1.7).toFixed(2)}%;--i:${i};--d:${i%2}"></i>`).join("")}</div>`};
const lights=m=>{const el=$("wh-bulbs");if(!el)return;el.classList.remove("run","win");if(m){void el.offsetWidth;el.classList.add(m)}};
function render(){if(W.pend&&!items().includes(W.pend))W.pend=null;const list=items(),lv=live(),cnt=lv.length,b=base(W.cat),el=$("v-wheel"),inset=((1-RIN[W.theme])/2*100-.7).toFixed(2);
  const need=cnt>=2?"":W.out.length||W.pend?(cnt===1?L("lastOne",fullT(lv[0])):L("allOut")):L("need2");
  el.innerHTML=`<div class="wh-top"><div class="wh-tt"><b>🎡 ${esc(L("title"))}</b><small>${esc(L("left",cnt))}</small></div>
      <div class="wh-tools">${btn("t-edit","addp",L("edit"))}${btn("t-set","gear",L("settings"))}${btn("t-full","full",L("full"))}</div></div>
    <div class="wh-bar"><label class="wh-sel"><span>${esc(L("catL"))}</span><select id="wh-cat">${GROUPS.map(([g,ks])=>`<optgroup label="${esc(D().grp[g])}">${ks.map(k=>`<option value="${k}"${W.cat===k?" selected":""}>${esc(catName(k))}${editOf(k)?" ✎ "+esc(L("edited")):""}</option>`).join("")}</optgroup>`).join("")}</select></label>
      <div class="wh-mode" role="radiogroup" aria-label="${esc(L("mode"))}">${[[0,"modeKeep"],[1,"modeCut"]].map(([v,k])=>`<button type="button" role="radio" data-rm="${v}" aria-checked="${!!W.remove===!!v}">${esc(L(k))}</button>`).join("")}</div></div>
    ${DRINK.includes(W.cat)?`<p class="wh-note">${esc(L("drinkNote"))}</p>`:ADULT.includes(W.cat)?`<p class="wh-note">${esc(L("adultNote"))}</p>`:""}
    <div class="wh-stage" id="wh-stage" data-theme="${W.theme}">${btn("t-xfull","x",L("unfull"),"wh-fsx")}
      <div class="wh-wheel" id="wh-wheel"><img class="wh-stand" src="${img("stand")}" alt="" width="520" height="520"><img class="wh-ptr" id="wh-ptr" src="${img("ptr-"+W.theme)}" alt="" width="180" height="160">
        <div class="wh-disk" id="wh-disk" style="inset:${inset}%;transform:rotate(${W.rot}deg)">${list.length>=2?wheelSVG(list):""}</div>
        <img class="wh-rim" id="wh-rim" src="${img("rim-"+W.theme)}" alt="" width="720" height="720">${bulbsHTML()}<button type="button" class="wh-hub" id="wh-hub" aria-label="${esc(L("spin"))}"><img src="${img("hub")}" alt="" width="220" height="220"></button></div>
      <div class="wh-res" id="wh-res" aria-live="polite">${need?`<b class="wh-need">${esc(need)}</b>`:W.pend?`<small class="wh-last">${esc(L("pendT",lab(W.pend)))}</small>`:""}</div>
      <div class="wh-acts"><button type="button" class="btn xl wh-spin" id="wh-spin"${cnt<2?" disabled":""}><img src="${img("b-play")}" alt="" width="140" height="140">${esc(L("spin"))}</button>
        ${W.out.length||W.pend?btn("wh-reset","undo",L("reset")+" ("+b.length+")"):""}${W.hist.length?btn("wh-share","share",L("share")):""}</div></div>
    ${W.hist.length?`<section class="card wh-hist"><h3>${esc(L("hist"))}</h3><ol>${W.hist.map(h=>`<li>${esc(h)}</li>`).join("")}</ol></section>`:""}
    <section class="wh-hero"><img class="gcover" src="${COVER}" alt="SPIN THE WHEEL" width="1280" height="720" loading="lazy" decoding="async"><div><h2>${esc(L("title"))}</h2><p class="muted">${esc(L("tagline"))}</p></div></section>
    <section class="card wh-how"><h3>${esc(L("howH"))}</h3><ol>${L("how").map(x=>`<li>${esc(x)}</li>`).join("")}</ol></section>`;
  $("wh-cat").onchange=e=>switchCat(e.target.value,e.target);
  el.querySelectorAll("[data-rm]").forEach(x=>x.onclick=()=>{const r=x.dataset.rm==="1";if(r===!!W.remove)return;W.remove=r;clearOut();saveW();Sound.play("wheelTick");render()});
  $("t-edit").onclick=editList;$("t-set").onclick=settings;$("t-full").onclick=$("t-xfull").onclick=full;const rs=$("wh-reset");if(rs)rs.onclick=()=>{clearOut();saveW();render()};
  const sh=$("wh-share");if(sh)sh.onclick=share;$("wh-spin").onclick=$("wh-hub").onclick=startSpin}
// กดหมุน: ถ้ามีตัวที่รอตัด → ตัดออกก่อน (วงล้อวาดใหม่ให้เห็นว่าหายไป) แล้วค่อยหมุนรายการใหม่
function startSpin(){if(BUSY)return;if(!W.pend){spin(items());return}
  W.out.push(W.pend);W.pend=null;saveW();render();if(live().length<2)return;BUSY=true;setTimeout(()=>{BUSY=false;spin(items())},reducedMotion()?0:320)}
// ---------- เปลี่ยนหมวด ----------
const GROUPS=WH_DATA.groups;
const typed=c=>(c==="names"&&W.names.length>0)||(c==="custom"&&W.custom.length>0);
function switchCat(k,sel){if(k===W.cat)return;const go=()=>{W.cat=k;clearOut();saveW();Sound.play("wheelTick");if(k==="custom"&&!W.custom.length){render();editList();return}render()};
  const ask=()=>{if(!typed(W.cat)&&!W.out.length&&!W.pend){go();return}
  const ov=overlay(`<h2>${esc(L("switchQ",catName(k)))}</h2><p class="muted">${esc(L("switchT"))}</p><div class="wh-row">${btn("sw-x","x",L("cancel"))}<button type="button" class="btn" id="sw-ok"><img src="${img("b-check")}" alt="" width="140" height="140">${esc(L("switchOk"))}</button></div>`,L("switchOk"));
  $("sw-x").onclick=()=>{ov.close();if(sel)sel.value=W.cat};$("sw-ok").onclick=()=>{ov.close();go()}};
  if(!ADULT.includes(k)||adultOk()){ask();return}
  // หมวด 18+: ยืนยันอายุครั้งแรก (จำไว้ในเครื่อง)
  const ov=overlay(`<h2>🔞 ${esc(L("adultQ"))}</h2><p class="muted">${esc(L("adultT"))}</p><div class="wh-row">${btn("ad-x","x",L("cancel"))}<button type="button" class="btn" id="ad-ok"><img src="${img("b-check")}" alt="" width="140" height="140">${esc(L("adultOk"))}</button></div>`,L("adultQ"));
  $("ad-x").onclick=()=>{ov.close();if(sel)sel.value=W.cat};$("ad-ok").onclick=()=>{ov.close();store.set("whAdult",true);setTimeout(ask,0)}}
// ---------- หมุน: สุ่มช่องก่อน → หมุนตามเข็ม หลายรอบแล้วหยุดให้กลางช่อง (ขยับในช่องเล็กน้อย) ตรงลูกศร · ลิ้นลูกศรสะบัดทุกครั้งที่ผ่านหมุด ----------
const LENS=[3200,5200,8200];let BUSY=false;
function spin(list){if(BUSY||list.length<2)return;BUSY=true;const n=list.length,a=360/n,pick=rnd(n),jit=(Math.random()-.5)*a*.6,ms=reducedMotion()?0:LENS[W.len]||5200;
  const cur=((W.rot%360)+360)%360,want=((360-(pick*a+a/2+jit))%360+360)%360,turns=Math.round(ms/1000)+2+rnd(2),to=W.rot+((want-cur+360)%360)+360*turns;
  const disk=$("wh-disk"),b=$("wh-spin"),res=$("wh-res"),ptr=$("wh-ptr"),rim=$("wh-rim");b.disabled=true;b.lastChild.textContent=L("spinning");res.innerHTML="";rim.classList.remove("win");lights("run");
  disk.style.transition=ms?`transform ${ms}ms cubic-bezier(.12,.6,.06,1)`:"none";requestAnimationFrame(()=>{disk.style.transform=`rotate(${to}deg)`});
  let last=-1;const t0=performance.now();
  (function tick(){const m=getComputedStyle(disk).transform;if(m&&m!=="none"){const [x,y]=m.slice(7,-1).split(",").map(Number),deg=(Math.atan2(y,x)*180/Math.PI+360)%360,seg=Math.floor(deg/a);
      if(seg!==last){if(last>=0){Sound.play("wheelTick");if(ptr.animate&&!reducedMotion())ptr.animate([{transform:"translateX(-50%) rotate(-14deg)"},{transform:"translateX(-50%) rotate(0)"}],{duration:140,easing:"ease-out"})}last=seg}}
    if(performance.now()-t0<ms)requestAnimationFrame(tick)})();
  setTimeout(()=>{BUSY=false;W.rot=to%3600;const raw=list[pick],got=fullT(raw);W.hist=[got,...W.hist].slice(0,8);if(W.remove)W.pend=raw;saveW();Sound.play("wheelStop");setTimeout(()=>Sound.play("win"),160);ev("spin");
    render();const r=$("wh-res"),rest=live();if(r)r.innerHTML=`<small>${esc(L("got"))}</small><b class="wh-got">${esc(got)}</b>${W.remove&&rest.length===1?`<small class="wh-last">${esc(L("lastOne",fullT(rest[0])))}</small>`:""}`;
    showResult(got,rest);const rm=$("wh-rim");if(rm)rm.classList.add("win");lights("win")},ms+250)}
// ---------- ป้ายผลกลางจอ: ต้องกด "เล่นต่อ" ก่อนถึงหมุนได้ (แตะพื้นหลังไม่ปิด) · เต็มจอที่ <html> แล้ว วางใน body ก็เห็นบนทีวี ----------
function showResult(got,rest){const host=document.body,prev=document.activeElement,el=document.createElement("div");el.className="wh-pop";el.setAttribute("role","alertdialog");el.setAttribute("aria-modal","true");el.setAttribute("aria-labelledby","wh-popt");
  const left=W.remove?(rest.length>1?L("leftN",rest.length):rest.length===1?L("lastOne",fullT(rest[0])):L("allOut")):"";
  el.innerHTML=`<div class="wh-popc" data-theme="${W.theme}"><small>${esc(L("got"))}</small><b class="wh-popt" id="wh-popt">${esc(got)}</b>${left?`<p class="wh-popl">${esc(left)}</p>`:""}
    <div class="wh-popb">${btn("wh-pshare","share",L("share"))}<button type="button" class="btn xl" id="wh-pok"><img src="${img("b-play")}" alt="" width="140" height="140">${esc(L("cont"))}</button></div></div>`;
  host.appendChild(el);document.body.classList.add("modal");const k=e=>{if(e.key==="Escape"||e.key==="Enter"){e.preventDefault();close()}};document.addEventListener("keydown",k);
  function close(){document.removeEventListener("keydown",k);el.remove();document.body.classList.remove("modal");Sound.play("wheelTick");try{($("wh-spin")||prev).focus({preventScroll:true})}catch(e){}}
  $("wh-pok").onclick=close;$("wh-pshare").onclick=share;setTimeout(()=>{const b=$("wh-pok");b&&b.focus({preventScroll:true})},50)}
// ---------- แก้รายการ ----------
// ชื่อคน/รายการของฉัน = แก้รายการตัวเอง · หมวดสำเร็จรูป = แก้เฉพาะหมวดนั้น (เก็บแยกตามภาษา) และคืนรายการเดิมได้
function editList(){const c=W.cat,own=c==="names"||c==="custom",cur=c==="names"?W.names:c==="custom"?W.custom:base(c),ed=!own&&!!editOf(c);
  const ov=overlay(`<h2>✏️ ${esc(L("editH"))} · ${esc(catName(c))}</h2><p class="small muted">${esc(L("editS"))}</p><textarea id="wh-ta" class="wh-ta" rows="12" maxlength="12000">${esc(cur.join("\n"))}</textarea>
    <div class="wh-row">${ed?`<button type="button" class="btn ghost" id="wh-def">${esc(L("editDef"))}</button>`:""}${btn("wh-c","x",L("cancel"))}<button type="button" class="btn" id="wh-s"><img src="${img("b-check")}" alt="" width="140" height="140">${esc(L("save"))}</button></div>`,L("editH"));
  $("wh-c").onclick=()=>{ov.close();render()};
  const d=$("wh-def");if(d)d.onclick=()=>{const e=W.edits[UI]||{};delete e[c];clearOut();saveW();ov.close();Sound.play("cardPlace");render()};
  $("wh-s").onclick=()=>{const list=[...new Set($("wh-ta").value.split("\n").map(s=>[...s.replace(/[\u0000-\u001f<>]/g,"").trim()].slice(0,160).join("")).filter(Boolean))].slice(0,100);
    if(list.length<2){toast(L("need2"));return}
    if(c==="names")W.names=list;else if(c==="custom")W.custom=list;
    else{const e=W.edits[UI]||(W.edits[UI]={});if(list.join("\n")===defList(c).join("\n"))delete e[c];else e[c]=list}
    clearOut();saveW();ov.close();Sound.play("cardPlace");render()}}
// ---------- ตั้งค่า: ธีม · ความยาวการหมุน · ตัดตัวที่ได้ออก ----------
function settings(){const ov=overlay(`<h2>⚙️ ${esc(L("settings"))}</h2><h3 class="wh-sh">${esc(L("theme"))}</h3><div class="wh-themes" role="radiogroup">${THEMES.map(t=>`<button type="button" role="radio" class="wh-th" data-th="${t}" aria-checked="${W.theme===t}"><img src="${img("rim-"+t)}" alt="" width="720" height="720"><span>${esc(L("themes")[t])}</span></button>`).join("")}</div>
    <h3 class="wh-sh">${esc(L("len"))}</h3><div class="wh-seg" role="radiogroup">${L("lens").map((x,i)=>`<button type="button" role="radio" data-len="${i}" aria-checked="${W.len===i}">${esc(x)}</button>`).join("")}</div>
    <div class="wh-row"><button type="button" class="btn" id="wh-ok">${esc(L("done"))}</button></div>`,L("settings"));
  const el=ov.el;el.querySelectorAll("[data-th]").forEach(b=>b.onclick=()=>{W.theme=b.dataset.th;saveW();el.querySelectorAll("[data-th]").forEach(x=>x.setAttribute("aria-checked",String(x===b)));Sound.play("wheelTick")});
  el.querySelectorAll("[data-len]").forEach(b=>b.onclick=()=>{W.len=+b.dataset.len;saveW();el.querySelectorAll("[data-len]").forEach(x=>x.setAttribute("aria-checked",String(x===b)))});
  $("wh-ok").onclick=()=>{ov.close();render()}}
// ---------- เต็มจอ (ทีวี) · แชร์ผล ----------
// ขอเต็มจอที่ <html> (ไม่หายตอน render) · ห้ามขอที่ #wh-stage: render() สร้างใหม่ทุกครั้ง → เบราว์เซอร์ออกจากเต็มจอเอง
// หน้าตาเต็มจอคุมด้วยคลาส html.wh-fs (ซ่อนส่วนอื่น เหลือแต่เวที)
const fsEl=()=>document.fullscreenElement||document.webkitFullscreenElement;
function full(){const d=document.documentElement;try{if(fsEl())(document.exitFullscreen||document.webkitExitFullscreen).call(document);else{const p=(d.requestFullscreen||d.webkitRequestFullscreen).call(d);if(p&&p.catch)p.catch(()=>{})}}catch(e){}}
const fsSync=()=>{document.documentElement.classList.toggle("wh-fs",!!fsEl());if(fsEl())scrollTo(0,0)};
document.addEventListener("fullscreenchange",fsSync);document.addEventListener("webkitfullscreenchange",fsSync);
async function share(){const x=W.hist[0];if(!x)return;const text=L("shareT",catName(W.cat),x),url=location.origin+location.pathname;
  if(navigator.share){try{await navigator.share({text,url});return}catch(e){}}try{await navigator.clipboard.writeText(text+" "+url);toast(L("copied"))}catch(e){}}
// ---------- ภาษา ----------
function applyLang(){document.documentElement.lang=UI;document.querySelectorAll("[data-i]").forEach(el=>{const v=L(el.dataset.i);if(typeof v==="string")el.textContent=v});
  $("lg-th").setAttribute("aria-pressed",String(UI==="th"));$("lg-en").setAttribute("aria-pressed",String(UI==="en"));
  const sb=$("snd");sb.textContent=Sound.on?"🔊":"🔇";sb.setAttribute("aria-label",L("sound"));sb.setAttribute("aria-pressed",String(Sound.on))}
$("snd").onclick=()=>{Sound.toggle();applyLang();if(Sound.on)Sound.play("wheelTick")};
document.querySelectorAll(".lang [data-lg]").forEach(b=>b.onclick=()=>{if(UI===b.dataset.lg)return;UI=b.dataset.lg;store.set("esqLang",UI);applyLang();render()});
applyLang();render();
