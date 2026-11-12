// ไพ่แคง (KAENG) · หน้าตาเกม = โมดูล GM ของเปลือก pr_shell.js
const KE_SY={C:"♣",D:"♦",H:"♥",S:"♠"};
const keSrc=c=>"__PCCARDS__"+c+".webp?v=__PCV__";
const keR=c=>c.slice(0,-1),keAlt=c=>keR(c)+KE_SY[c.slice(-1)];
const keG=()=>GM._g||(GM._g=makeKECore());
const keImg=(c,cls)=>`<img class="ke-cd${cls?" "+cls:""}" src="${keSrc(c)}" alt="${esc(keAlt(c))}" decoding="async" draggable="false">`;
const keBack=cls=>`<img class="ke-cd back${cls?" "+cls:""}" src="${keSrc("back")}" alt="" aria-hidden="true" draggable="false">`;
const keRow=(cs,cls)=>`<span class="ke-row${cls?" "+cls:""}">${cs.map(c=>keImg(c)).join("")}</span>`;
// ตรวจกลุ่มที่เลือก (หน้าเดียวกัน 1–4 ใบ)
const keGroup=(h,a)=>Array.isArray(a)&&a.length>0&&a.length<=4&&a.every(k=>k>=0&&k<h.length)&&a.every(k=>keR(h[k])===keR(h[a[0]]));
// ผู้เล่น: แถบผู้เล่นแถวเดียว (.pr-strip) → กองกลาง (สูงคงที่) · คำบอกตาย้ายไปบรรทัดสถานะ (keStatus)
function keTable(c){const v=c.v,nm=j=>c.names[j]||"?",act=v.ph==="turn"||v.ph==="disc";
  const seats=v.sizes.map((n,j)=>`<li class="${act&&j===v.cur?"turn":""}${j===c.i?" me":""}"><b>${act&&j===v.cur?"▶ ":""}${esc(nm(j))}</b><small>🂠 ${n} · ${fmt(v.sc[j])} ${esc(L("ptsU"))}${v.sip&&v.sp[j]?` · 🍺${v.sp[j]}`:""}</small></li>`).join("");
  const top=v.top&&v.top.length?`<div class="ke-pile"><span class="ke-row big">${v.top.map(x=>keImg(x)).join("")}</span><small>${esc(L("topBy",nm(v.topBy)))}</small></div>`:`<div class="ke-pile none"><span class="ke-slot" aria-hidden="true"></span><small>${esc(L("noTop"))}</small></div>`;
  const deck=`<div class="ke-deck">${keBack("big")}<b>${v.deck}</b><small>${esc(L("deckL"))}</small></div>`;
  return `<ol class="ke-strip pr-strip" id="ke-strip">${seats}</ol><div class="ke-mid">${deck}${top}</div>`}
// noCd = ไม่ใส่ภาพไพ่ (จอใหญ่/บรรทัดสถานะ: ไพ่โชว์บนกองกลางอยู่แล้ว)
function keBanT(c,noCd){const v=c.v,ev=v.ev||{},nm=j=>c.names[j]||"?",cd=x=>noCd?"":" "+keRow(x);let t="";
  if(ev.k==="flow")t=`🌊 ${esc(L("evFlow",nm(ev.who)))}${cd(ev.cards)} <b class="ke-plus">+1</b>${ev.sipBy!=null?` <small>🍺 ${esc(L("sipFlow",nm(ev.sipBy)))}</small>`:""}`;
  else if(ev.k==="disc")t=`🃏 ${esc(L("evDisc",nm(ev.who)))}${cd(ev.cards)}`;
  else if(ev.k==="draw")t=`🂠 ${esc(L("evDraw",nm(ev.who)))}`;
  return t?`${t}${ev.auto?` <small class="muted">(${esc(L("autoMv"))})</small>`:""}`:""}
function keBanner(c,noCd){const t=keBanT(c,noCd);return t?`<p class="ke-ban">${t}</p>`:""}
// บรรทัดสถานะสูงคงที่ + แถวปุ่มสูงคงที่ (UX_PLAY): เฉลย = ข่าวล่าสุด · ระหว่างเล่น = ตาใคร/คำแนะนำ
function keStatus(c){const v=c.v,nm=j=>c.names[j]||"?",act=v.ph==="turn"||v.ph==="disc",turn=c.myTurn&&!c.locked;
  const t=c.ph==="reveal"?keBanT(c,1):c.locked?`🔒 ${esc(L("locked"))}`:act?esc(v.ph==="disc"?(turn?L("discHint"):L("isDisc",nm(v.cur))):v.cur===c.i?L("yourTurn"):L("turnOf",nm(v.cur))):"";
  return `<p class="pr-status${turn?" me":""}" role="status">${t||"&nbsp;"}</p>`}
function keActs(c){const v=c.v,turn=c.myTurn&&!c.locked&&!!v.hand,fl=new Set(v.flow||[]);let a="";
  if(turn&&v.ph==="turn")a=`<button type="button" class="ke-tile" id="ke-draw"><span class="ic">${keBack("ti")}</span><b>${esc(L("drawB"))}</b></button>${fl.size?`<button type="button" class="ke-tile flow" id="ke-flow" disabled><span class="ic" aria-hidden="true">🌊</span><b>${esc(L("flowT"))}</b><small>${esc(L("tapCd"))}</small></button>`:""}<button type="button" class="ke-tile call" id="ke-call"><span class="ic" aria-hidden="true">📣</span><b>${esc(L("callT"))}</b></button>`;
  else if(turn&&v.ph==="disc")a=`<button type="button" class="ke-tile disc" id="ke-disc" disabled><span class="ic" aria-hidden="true">🃏</span><b>${esc(L("discB",0))}</b></button>`;
  return `<div class="pr-acts ke-acts${a?" on":""}"><div id="pr-dock-slot"></div>${a}</div>`}
// มือถือ: ไพ่ในมือใหญ่เต็มความกว้าง (ซ้อนเป็นพัดเมื่อหลายใบ) · แตะไพ่ = เลือก/ยกเลิก · การกระทำอื่นเป็นปุ่มไอคอนใหญ่
function keHand(c){const v=c.v;if(c.i<0||!v.hand)return "";const turn=c.myTurn&&!c.locked,fl=new Set(v.flow||[]),n=v.hand.length;
  const cards=v.hand.map((x,k)=>{const can=turn&&(v.ph==="disc"||fl.has(k));return `<button type="button" class="ke-hc${v.drawn===x?" new":""}${fl.has(k)?" fl":""}" data-k="${k}" style="--r:${((k-(n-1)/2)*2.2).toFixed(1)}deg" aria-pressed="false"${can?"":" disabled"} aria-label="${esc(keAlt(x)+(v.drawn===x?" · "+L("newTag"):fl.has(k)?" · "+L("flowTag"):""))}">${keImg(x)}${v.drawn===x?`<i class="tag">${esc(L("newTag"))}</i>`:fl.has(k)?`<i class="tag fl">${esc(L("flowTag"))}</i>`:""}<i class="ck" aria-hidden="true">✓</i></button>`}).join("");
  return `<section class="ke-me"><div class="between"><b>🖐️ ${esc(L("myHand"))}</b><span class="chip">${esc(L("handPts",v.tot))}</span></div><div class="ke-hand" id="ke-hand" style="--n:${n}">${cards}</div></section>`}
function keHead(c,ev){const nm=j=>c.names[j]||"?",w=ev.win.map(nm).join(", ");
  return {call:`📣 ${L("wCall",nm(ev.caller))}`,fail:`🚢 ${L("wFail",nm(ev.caller),w)}`,out:`🙌 ${L("wOut",w)}`,special:`✨ ${L("wSpec",w,L("spN")[ev.kind])}`,dry:`🂠 ${L("wDry",w)}`}[ev.why]}
// จอใหญ่: ที่นั่งเรียงรอบวงรี (คนที่ 0 ล่างกลาง ตามเข็มนาฬิกา) · ป้ายยึดขอบกล่องจึงไม่ล้นจอ
const keSeatPos=(j,N)=>{const a=Math.PI/2+j*2*Math.PI/N,x=Math.cos(a),y=Math.sin(a),f=t=>t.toFixed(1);return `left:${f(50+50*x)}%;top:${f(50+50*y)}%;transform:translate(${f(-50-50*x)}%,${f(-50-50*y)}%)`};
function keScr(c){const v=c.v,ev=v.ev||{},E=c.ph==="reveal"&&ev.end?ev.end:null,N=E?E.hands.length:v.sizes.length,nm=j=>c.names[j]||"?",act=!E&&(v.ph==="turn"||v.ph==="disc");
  const seats=Array.from({length:N},(_,j)=>{const n=E?E.hands[j].length:v.sizes[j],cur=act&&j===v.cur,win=E&&E.win.includes(j),p=E?E.pts[j]:0;
    return `<div class="ke-ts${cur?" cur":""}${win?" win":""}${E?" end":""}" data-j="${j}" style="${keSeatPos(j,N)}">${cur?`<em>▶ ${esc(L("nowTurn"))}</em>`:""}<div class="hd"><b class="nm">${win?"👑 ":""}${E&&j===E.caller?"📣 ":""}${esc(nm(j))}</b>${E?`<b class="p">${p>0?"+":p<0?"−":"±"}${Math.abs(p)}</b>`:""}</div><div class="stk"><span class="ke-backs" aria-hidden="true">${Array.from({length:Math.min(n,6)},()=>keBack("mini")).join("")}</span>${E?`<span class="ke-sh">${keRow(E.hands[j])}</span>`:""}</div><small>${E?`<b class="ht">${esc(L("handIn",E.tot[j]))}</b> · `:esc(L("nCards",n))+" · "}${fmt(v.sc[j])} ${esc(L("ptsU"))}${E&&E.sip&&E.sip[j]?` · 🍺 ${esc(L("sipN",E.sip[j]))}`:!E&&v.sip&&v.sp[j]?` · 🍺${v.sp[j]}`:""}</small></div>`}).join("");
  let mid;
  if(E)mid=`<div class="ke-hl ${E.why==="fail"?"bad":"ok"}"><small>${esc(L("roundEnd",E.r+1))}</small><b>${esc(keHead(c,E))}</b>${E.sip?`<small>${esc(L("sipNote"))}</small>`:""}</div>`;
  else{const line=c.ph==="reveal"?keBanner(c,1):act?`<p class="ke-ban">${esc(v.ph==="disc"?L("isDisc",nm(v.cur)):L("turnOf",nm(v.cur)))}</p>`:"";
    mid=`<div class="ke-pl"><div class="ke-dk">${keBack()}<b>${v.deck}</b><small>${esc(L("deckL"))}</small></div><div class="ke-pi">${v.top&&v.top.length?`<span class="ke-row pr">${v.top.map(x=>keImg(x)).join("")}</span><small>${esc(L("topBy",nm(v.topBy)))}</small>`:`<span class="ke-slot" aria-hidden="true"></span><small>${esc(L("noTop"))}</small>`}</div></div>${line}`}
  return `<div class="ke-tv n${N}${N%2&&N<5?"":" tb"}${E?" fin":""}"><div class="ke-felt" aria-hidden="true"></div>${seats}<div class="ke-ctr">${mid}</div></div>`}
// ไพ่ลอย: สร้างสำเนาขนาดจริง (คมชัด) กลางจอ แล้วเคลื่อนจาก from → กลางจอ (สูง ~ครึ่งจอ) → to · big=false บินตรงขนาดเท่าต้นทาง
function keFly(html,n,from,to,ms,big,done){const m=document.querySelector(".scr-main")||document.body,mr=m.getBoundingClientRect(),z=document.createElement("div"),fr=from.getBoundingClientRect();
  z.className="ke-zm"+(big?" big":"");z.setAttribute("aria-hidden","true");z.innerHTML=html;
  const ch=Math.min(innerHeight*.5,mr.width*.84/(5/7*(1+(n-1)*.55)));z.style.setProperty("--zw",(big?ch*5/7:fr.width)+"px");document.body.appendChild(z);
  const r=z.getBoundingClientRect(),x0=big?mr.left+mr.width/2-r.width/2:fr.left,y0=big?mr.top+mr.height/2-r.height/2:fr.top;z.style.left=x0+"px";z.style.top=y0+"px";z.style.opacity="0";
  const T=e=>{const q=e.getBoundingClientRect(),s=Math.max(.05,Math.min(q.width/r.width,q.height/r.height));return `translate(${(q.left+q.width/2-x0-r.width/2).toFixed(1)}px,${(q.top+q.height/2-y0-r.height/2).toFixed(1)}px) scale(${s.toFixed(3)})`};
  const e="cubic-bezier(.3,.7,.3,1)",k=big?[{transform:T(from),opacity:.6,easing:e},{transform:"none",opacity:1,offset:.28},{transform:"none",opacity:1,offset:.72,easing:"ease-in-out"},{transform:T(to),opacity:1}]:[{transform:"none",easing:e},{transform:T(to),opacity:.9}];
  // รอภาพไพ่ถอดรหัสก่อน (ไม่ให้เห็นไพ่ขาวว่าง) สูงสุด 450ms
  const go=()=>{z.style.opacity="";const a=z.animate(k,{duration:ms,fill:"forwards"});a.onfinish=()=>{z.remove();if(done)done()}};
  Promise.race([Promise.all([...z.querySelectorAll("img")].map(i=>i.decode().catch(()=>0))),new Promise(r=>setTimeout(r,450))]).then(go)}
// จอใหญ่: เปิดไพ่ทีละคน (แต้มมากก่อน ผู้ชนะท้ายสุด) · ไพ่ทิ้ง/ไหล ซูมกลางจอแล้วลงกอง · จั่ว บินจากกองไปที่นั่ง
function keTvFx(c,ev){const tv=document.querySelector(".ke-tv");if(!tv)return;const red=matchMedia("(prefers-reduced-motion: reduce)").matches,go=c.live&&!red,seat=j=>tv.querySelector(`.ke-ts[data-j="${j}"]`);
  if(ev.end){const E=ev.end,bad=E.why==="fail",ss=[...tv.querySelectorAll(".ke-ts")];c.snd(bad?"no":"knock");
    if(!go){ss.forEach(s=>s.classList.add("op"));c.stage(900,()=>c.snd(bad?"no":"sting"));return}
    const ord=ss.map((_,j)=>j).sort((a,b)=>(E.win.includes(a)-E.win.includes(b))||E.tot[b]-E.tot[a]||a-b),gap=Math.min(1450,8000/Math.max(1,ord.length));
    ord.forEach((j,k)=>c.stage(500+k*gap,()=>{const s=ss[j],sh=s.querySelector(".ke-sh");if(!sh||!sh.isConnected)return;s.classList.add("zm");c.snd("cardFlip");
      keFly(`<b>${esc(c.names[j]||"?")}</b>${keRow(E.hands[j])}<small>${esc(L("handPts",E.tot[j]))}</small>`,E.hands[j].length,sh,sh,gap-120,1,()=>{s.classList.remove("zm");s.classList.add("op")})}));
    c.stage(500+ord.length*gap,()=>c.snd(bad?"no":"sting"));if(c.i>=0&&E.win.includes(c.i))c.stage(900+ord.length*gap,()=>c.snd("ok"));return}
  const s=seat(ev.who);if(!go||!s)return;
  if((ev.k==="disc"||ev.k==="flow")&&ev.cards){const pr=tv.querySelector(".ke-pi .ke-row");if(!pr)return;pr.classList.add("hid");
    keFly(keRow(ev.cards),ev.cards.length,s,pr,ev.k==="flow"?1900:1600,1,()=>pr.classList.remove("hid"))}
  else if(ev.k==="draw"){const d=tv.querySelector(".ke-dk .ke-cd");if(d)keFly(keBack(),1,d,s.querySelector(".ke-backs")||s,650,0)}}
function keShow(c){const ev=c.v.ev.end,nm=j=>c.names[j]||"?",H=keHead(c,ev);
  const rows=ev.hands.map((h,j)=>({j,h,t:ev.tot[j]})).sort((a,b)=>a.t-b.t||a.j-b.j);
  return `<p class="dd-ins">${esc(L("roundEnd",ev.r+1))}</p><div class="ke-res ${ev.why==="fail"?"bad":"ok"}"><b>${esc(H)}</b></div><ol class="ke-sd">${rows.map(({j,h,t})=>`<li class="${j===c.i?"me":""}${ev.win.includes(j)?" win":""}"><b class="nm">${ev.win.includes(j)?"👑 ":""}${j===ev.caller?"📣 ":""}${esc(nm(j))}</b>${keRow(h)}<span class="t">${esc(L("handPts",t))}</span><b class="p">${ev.pts[j]>0?"+":ev.pts[j]<0?"−":"±"}${Math.abs(ev.pts[j])}</b>${ev.sip&&ev.sip[j]?`<span class="sip">🍺 ${esc(L("sipN",ev.sip[j]))}</span>`:""}</li>`).join("")}</ol>${ev.sip?`<p class="small muted ke-hint">${esc(L("sipNote"))}</p>`:""}`}
const GM={key:"ke",slug:"/games/kaeng-cards",icon:"🎴",make:makeKECore,optsDef:{rounds:5,sip:false},
  optsHTML(o){return `<div class="row2"><span>${esc(L("roundsL"))}</span><div class="dd-step"><button type="button" data-st="-1" aria-label="−">−</button><b id="o-rd">${o.rounds}</b><button type="button" data-st="1" aria-label="+">+</button></div></div><small class="muted">${esc(L("roundsS"))}</small>
    <label class="row2 ke-opt"><span>🍺 ${esc(L("sipL"))}</span><input type="checkbox" id="o-sip"${o.sip?" checked":""}></label><small class="muted">${esc(L("sipS"))}</small>`},
  optsBind(el,o,save){el.querySelectorAll("[data-st]").forEach(b=>b.onclick=()=>{o.rounds=Math.max(3,Math.min(10,(o.rounds||5)+ +b.dataset.st));el.querySelector("#o-rd").textContent=o.rounds;save();Sound.play("click")});
    const s=el.querySelector("#o-sip");if(s)s.onchange=()=>{o.sip=s.checked;save();Sound.play("click")}},
  optsRead:o=>({rounds:o.rounds||5,sip:!!o.sip}),
  optsLine:(o,L)=>L("roundsN",o.rounds)+(o.sip?" · 🍺 "+L("sipL"):""),
  label(c){const v=c.v;if(!v)return "";const ev=v.ev||{},r=c.ph==="reveal"&&ev.end?ev.end.r:v.r;return L("roundOf",Math.min(r+1,v.rounds),v.rounds)},
  confirm:()=>false,scrBoard:"reveal",cardFocus:true,
  // อันดับข้างจอ: เฉพาะตอนจบรอบ (ผลตาย่อยมีทุกตา ไม่ให้โต๊ะขยับไปมา)
  hideBoard:c=>c.ph==="reveal"&&!(c.v&&c.v.ev&&c.v.ev.end),
  waitLabel(c){const v=c.v;return v&&(v.ph==="turn"||v.ph==="disc")?L("turnOf",c.names[v.cur]||"?"):L("notYourTurn")},
  render(c){const v=c.v;if(!v)return "";const ev=v.ev||{};
    if(c.screen)return keScr(c);
    if(c.ph==="reveal"&&ev.end)return keShow(c);
    // ลำดับเดียวทุกตา (UX_PLAY): แถบผู้เล่น → กองกลาง → สถานะ → แถวปุ่ม → มือ
    return `${keTable(c)}${keStatus(c)}${c.i>=0&&v.hand?keActs(c):""}${keHand(c)}`},
  bind(c){{const sp=document.getElementById("ke-strip"),t=sp&&sp.querySelector(".turn");if(t)sp.scrollLeft=Math.max(0,t.offsetLeft-sp.clientWidth/2+t.offsetWidth/2)}
    const hd=document.getElementById("ke-hand"),v=c.v;if(!hd||!v||!v.hand)return;
    let sel=Array.isArray(c.sel)&&c.sel.every(k=>Number.isInteger(k)&&k>=0&&k<v.hand.length)?c.sel.slice():[];
    const fl=new Set(v.flow||[]),$b=id=>document.getElementById(id);
    const lab=(b,t)=>{const x=b&&b.querySelector("b");if(x)x.textContent=t};
    const sync=()=>{hd.querySelectorAll("[data-k]").forEach(b=>b.setAttribute("aria-pressed",String(sel.includes(+b.dataset.k))));
      const f=$b("ke-flow");if(f){f.disabled=!(sel.length&&sel.every(k=>fl.has(k)));const s=f.querySelector("small");if(s)s.textContent=f.disabled?L("tapCd"):L("nCards",sel.length)}
      const d=$b("ke-disc");if(d){const ok=keGroup(v.hand,sel);d.disabled=!ok;lab(d,L("discB",ok?sel.length:0))}};
    // เลือกได้เฉพาะหน้าเดียวกัน (แตะใบอื่นหน้าต่างกัน = เปลี่ยนชุด)
    hd.querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>{if(b.disabled)return;const k=+b.dataset.k;
      if(sel.includes(k))sel=sel.filter(x=>x!==k);else{sel=sel.filter(x=>keR(v.hand[x])===keR(v.hand[k]));sel.push(k)}
      c.set(sel.length?sel.slice():null);sync()});
    sync();
    const call=$b("ke-call");if(call)call.onclick=()=>{if(call.dataset.arm){c.submit("k");return}call.dataset.arm="1";lab(call,L("callSure"));Sound.play("click");setTimeout(()=>{if(call.isConnected){delete call.dataset.arm;lab(call,L("callT"))}},3500)};
    const dr=$b("ke-draw");if(dr)dr.onclick=()=>c.submit("d");
    const f=$b("ke-flow");if(f)f.onclick=()=>{if(sel.length&&sel.every(k=>fl.has(k)))c.submit(sel.slice())};
    const d=$b("ke-disc");if(d)d.onclick=()=>{if(keGroup(v.hand,sel))c.submit(sel.slice())}},
  fx(c){const ev=c.v&&c.v.ev||{};
    if(c.screen){keTvFx(c,ev);if(ev.end)return}
    else if(ev.end){c.snd(ev.end.why==="fail"?"no":"knock");c.flip(".pr-stage .ke-cd",{at:420,gap:80});c.stage(1900,()=>c.snd(ev.end.why==="fail"?"no":"sting"));if(c.i>=0&&ev.end.win.includes(c.i))c.stage(2600,()=>c.snd("ok"));return}
    if(ev.k==="call"){c.snd("knock");return}
    if(ev.k==="flow"){c.snd("cardSlap");return}
    if(ev.k==="draw"){c.snd("cardDraw");return}
    c.snd("cardPlace")},

  rulesArt(){return `<div class="ra ke-ra">${keRow(["AH","2C","3D","5S","KH"])}<b>= 21</b></div>`},
  I:{th:{title:"ไพ่แคง",tagline:"ไพ่แคงวงเพื่อนบนมือถือ 2–5 คน จั่ว ทิ้ง ไหล ทำแต้มในมือให้น้อยที่สุด แล้วขาน “แคง!” ให้ถูกจังหวะ",
      pitch:["📱 ทุกคนใช้มือถือตัวเอง ไพ่ในมือเป็นความลับ","🖥️ จอใหญ่เป็นโต๊ะไพ่ เห็นกองทิ้งและจำนวนไพ่ทุกคน","🍺 มีโหมดวงเหล้าให้เลือก ใครแพ้จิบ"],
      how:["สำรับเดียว แจกคนละ 5 ใบ · A = 1, 2–10 ตามหน้าไพ่, J Q K = 10 · แต้มรวมในมือน้อยสุดชนะ","ผลัดกันเล่นทีละคน ตาละ 1 อย่าง: จั่ว 1 ใบแล้วทิ้ง 1 ใบ หรือทิ้งคู่/ตองหน้าเดียวกันพร้อมกัน","ไหล: มีไพ่หน้าเดียวกับใบที่คนก่อนหน้าเพิ่งทิ้ง ทิ้งตามได้เลยไม่ต้องจั่ว (+1 แต้ม)","มั่นใจว่าแต้มน้อยสุด กด “แคง!” ทุกคนหงายไพ่ · ถ้ามีคนแต้มน้อยกว่าหรือเท่ากับเรา = เรือล่ม โดนปรับ","ทิ้งจนหมดมือชนะทันที · กองจั่วหมดหงายไพ่นับแต้ม · แจกได้ตอง / สี (ดอกเดียวกัน) / เรียง ตั้งแต่ 5 ใบแรก ชนะทันที","ใช้กติกาแบบที่นิยมในแอปและวงทั่วไป (ไม่มีจ่ายไหลหรือเทียบดอก) · หมดเวลา ระบบไหลหรือจั่วแล้วทิ้งใบแต้มสูงให้ ไม่ขานแคงแทน"],
      scoreRule:"แคงสำเร็จ +3 · เรือล่ม คนขาน −2 คนแต้มน้อยสุด +2 · หมดมือ +4 · ไพ่พิเศษ ตอง +3 สี/เรียง +4 · กองหมด แต้มน้อยสุด +2 · ไหล +1 · โหมดวงเหล้า: ผู้แพ้จิบตามผล ดื่มอย่างรับผิดชอบ น้ำเปล่าก็ได้",
      tips:["ทิ้งไพ่หน้าใหญ่ (10 J Q K) ก่อน แต้มลดเร็ว","เก็บคู่ไว้ ทิ้งพร้อมกันทีเดียวสองใบ","ดูจำนวนไพ่ในมือคนอื่น ใครเหลือน้อยระวังโดนแคงตัดหน้า","แต้มเท่ากันถือว่าคนขานแพ้ แคงเมื่อมั่นใจจริง ๆ"],
      roundsL:"จำนวนรอบ",roundsS:"รอบละราว 2–3 นาที",roundsN:n=>`${n} รอบ`,roundOf:(a,b)=>`รอบ ${a}/${b}`,
      sipL:"โหมดวงเหล้า",sipS:"จบแต่ละรอบบอกว่าใครต้องจิบกี่ครั้ง · ดื่มอย่างรับผิดชอบ น้ำเปล่าก็ได้",
      nowTurn:"ตานี้",nCards:n=>`${n} ใบ`,ptsU:"แต้ม",topBy:n=>`${n} ทิ้ง`,noTop:"ยังไม่มีไพ่ทิ้ง",deckL:"กองจั่ว",
      isDisc:n=>`${n} จั่วแล้ว กำลังเลือกทิ้ง`,yourTurn:"ตาคุณแล้ว!",turnOf:n=>`ตาของ ${n}`,
      evFlow:n=>`${n} ไหล`,evDisc:n=>`${n} ทิ้ง`,evDraw:n=>`${n} จั่ว 1 ใบ`,sipFlow:n=>`${n} จิบ 1`,autoMv:"หมดเวลา ระบบเล่นให้",
      newTag:"ใหม่",flowTag:"ไหลได้",callB:n=>`แคง! (${n})`,callSure:"แตะอีกทีเพื่อแคง",drawB:"จั่ว",flowB:"ไหลใบที่เลือก",flowT:"ไหล",callT:"แคง!",tapCd:"แตะไพ่ที่ไหลได้",discB:n=>n?`ทิ้ง ${n} ใบ`:"แตะไพ่ที่จะทิ้ง",
      flowHint:"ไพ่ที่ติด “ไหลได้” หน้าเดียวกับกองทิ้ง เลือกแล้วกดไหล ไม่ต้องจั่ว",turnHint:"จั่วแล้วทิ้ง หรือแคงถ้ามั่นใจว่าแต้มน้อยสุด",discHint:"เลือก 1 ใบ หรือคู่/ตองหน้าเดียวกัน",
      myHand:"ไพ่ในมือ",handIn:n=>`ในมือ ${n}`,handPts:n=>`${n} แต้ม`,roundEnd:r=>`จบรอบ ${r} · หงายไพ่`,
      wCall:n=>`${n} แคงสำเร็จ!`,wFail:(n,w)=>`เรือล่ม! ${n} แคงพลาด · ${w} แต้มน้อยกว่า`,wOut:w=>`${w} ทิ้งหมดมือ ชนะ!`,wSpec:(w,k)=>`${w} ได้ไพ่พิเศษ ${k} ชนะทันที!`,wDry:w=>`กองจั่วหมด · ${w} แต้มน้อยสุด`,
      spN:{tong:"ตอง",flush:"สี",straight:"เรียง"},sipN:n=>`จิบ ${n}`,sipNote:"ดื่มอย่างรับผิดชอบ น้ำเปล่าก็ได้"},
    en:{title:"Kaeng (Thai Rummy)",tagline:"The Thai low-hand card game on your phones, 2–5 players: draw, discard, flow, and call “Kaeng!” at the right moment",
      pitch:["📱 Everyone uses their own phone, hands stay secret","🖥️ The big screen is the card table: discard pile and everyone's card count","🍺 Optional drinking-game mode: the losers sip"],
      how:["One deck, 5 cards each · A = 1, 2–10 face value, J Q K = 10 · the lowest hand total wins","Take turns one at a time, one action per turn: draw 1 card then discard 1, or discard a pair/three of a kind together","Flow: holding the same rank as the card the previous player just discarded? Throw it straight away without drawing (+1 point)","Sure you're the lowest? Tap “Kaeng!” and everyone shows their hand · if anyone is lower or equal, the boat sinks and you're penalised","Empty your hand to win at once · deck runs out: everyone shows and counts · dealt three of a kind / flush / straight in your first 5 cards wins at once","Uses the rules most apps and casual groups play (no flow payments or suit tiebreaks) · out of time: the game flows or draws and dumps your highest card for you, never calls"],
      scoreRule:"Kaeng +3 · boat sinks: caller −2, lowest hand +2 · empty hand +4 · special hand: three of a kind +3, flush/straight +4 · deck out: lowest +2 · flow +1 · drinking mode: losers sip as shown, drink responsibly, water is fine",
      tips:["Dump high cards (10 J Q K) first","Keep pairs and throw them together","Watch everyone's card count: someone with few cards may call first","A tie counts against the caller, so only call when you're sure"],
      roundsL:"Rounds",roundsS:"About 2–3 minutes per round",roundsN:n=>`${n} rounds`,roundOf:(a,b)=>`Round ${a}/${b}`,
      sipL:"Drinking mode",sipS:"After each round, shows who sips and how many · drink responsibly, water is fine",
      nowTurn:"turn",nCards:n=>`${n} card${n===1?"":"s"}`,ptsU:"pts",topBy:n=>`discarded by ${n}`,noTop:"No discards yet",deckL:"deck",
      isDisc:n=>`${n} drew and is choosing a discard`,yourTurn:"Your turn!",turnOf:n=>`${n}'s turn`,
      evFlow:n=>`${n} flowed`,evDisc:n=>`${n} discarded`,evDraw:n=>`${n} drew a card`,sipFlow:n=>`${n} sips 1`,autoMv:"time's up, auto-played",
      newTag:"new",flowTag:"flow",callB:n=>`Kaeng! (${n})`,callSure:"Tap again to call",drawB:"Draw",flowB:"Flow selected",flowT:"Flow",callT:"Kaeng!",tapCd:"Tap a flow card",discB:n=>n?`Discard ${n}`:"Tap cards to discard",
      flowHint:"Cards marked “flow” match the discard pile: select and flow, no draw needed",turnHint:"Draw then discard, or call Kaeng if you're sure you're lowest",discHint:"Pick 1 card, or a pair/three of the same rank",
      myHand:"Your hand",handIn:n=>`hand ${n}`,handPts:n=>`${n} pts`,roundEnd:r=>`Round ${r} over · show your hands`,
      wCall:n=>`${n} called Kaeng and won!`,wFail:(n,w)=>`The boat sinks! ${n} called wrong · ${w} had less`,wOut:w=>`${w} emptied their hand and wins!`,wSpec:(w,k)=>`${w} was dealt a ${k} and wins at once!`,wDry:w=>`Deck's out · ${w} had the lowest`,
      spN:{tong:"three of a kind",flush:"flush",straight:"straight"},sipN:n=>`sip ${n}`,sipNote:"Drink responsibly, water is fine"}}};
