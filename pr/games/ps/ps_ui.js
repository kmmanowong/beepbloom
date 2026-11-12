// ผสมสิบ (PASOM SIP) · หน้าตาเกม = โมดูล GM ของเปลือก pr_shell.js
const PS_SU={S:"♠",H:"♥",D:"♦",C:"♣"};
const psG=()=>GM._g||(GM._g=makePSCore());
const psTxt=c=>c?c.slice(0,-1)+PS_SU[c.slice(-1)]:"";
const psRk=x=>psG().R_[x];
// ไพ่ 1 ใบ (ภาพ 5:7) · o.jk = ใบโจ๊กของตา (ติดป้ายโจ๊ก/ขี้เป็นข้อความ ไม่ใช้สีอย่างเดียว)
function psCard(code,o={}){const G=psG(),jk=o.jk,w=jk&&code!=="back"&&G.isW(code,jk),k=jk&&code!=="back"&&G.isK(code,jk);
  const tag=w?`<em class="tg w">${esc(L("wildT"))}</em>`:k?`<em class="tg k">${esc(L("kiT"))}</em>`:o.nw?`<em class="tg n">${esc(L("newT"))}</em>`:"";
  const alt=code==="back"?L("backA"):psTxt(code)+(w?" · "+L("wildT"):k?" · "+L("kiT"):"");
  const inner=`<img src="__PCCARDS__${code}.webp?v=__PCV__" alt="" draggable="false"><span class="ps-lb" aria-hidden="true">${code==="back"?"":esc(psTxt(code))}</span>${tag}`;
  const cls=`ps-card${w?" w":""}${k?" k":""}${o.nw?" nw":""}${o.cls?" "+o.cls:""}`;
  return o.btn?`<button type="button" role="radio" class="${cls}" data-k="${o.k}" aria-checked="${o.sel===o.k}" aria-label="${esc(alt)}"${o.dis?" disabled":""}>${inner}</button>`:`<span class="${cls}" role="img" aria-label="${esc(alt)}">${inner}</span>`}
// โต๊ะกลาง: ใบโจ๊ก · กองจั่ว · ใบที่เพิ่งทิ้ง · ไพ่ตาย · ผู้เล่น
function psTable(c){const v=c.v,nm=i=>c.names[i]||"?";if(!v.jk)return "";
  const ki=v.ki>=0?L("kiIs",psRk(v.ki)):L("noKi");
  // โต๊ะสูงคงที่ (UX_PLAY R3): แถวไพ่ตายจองที่เสมอ · ผู้เล่นย้ายไปแถบบนสุด (psStrip)
  return `<section class="ps-table"><div class="ps-mid">
    <div class="ps-slot"><small>${esc(L("jokerH"))}</small>${psCard(v.jk,{cls:"jk"})}<small class="ps-ki">${esc(L("wildIs",psRk(psG().ri(v.jk))))}<br>${esc(ki)}</small></div>
    <div class="ps-slot"><small>${esc(L("stockH"))}</small><div class="ps-stock">${psCard("back")}<b>${v.stock}</b></div></div>
    <div class="ps-slot"><small>${esc(v.disc?L("discBy",nm(v.dby)):L("discH"))}</small>${v.disc?psCard(v.disc,{jk:v.jk,cls:"top"}):`<span class="ps-empty">—</span>`}</div>
  </div><div class="ps-pile"><small>${v.pile.length?esc(L("deadH")):"&nbsp;"}</small><div class="ps-pilec">${v.pile.map(x=>psCard(x,{jk:v.jk,cls:"xs"})).join("")}</div></div></section>`}
// ผู้เล่น: แถบแถวเดียวสูงคงที่ (.pr-strip)
function psStrip(c){const v=c.v;
  return `<ol class="ps-seats pr-strip" id="ps-strip">${c.names.slice(0,v.N).map((n,i)=>`<li class="${i===v.cur?"cur turn":""}${i===c.i?" me":""}"><b>${i===v.cur?"▶ ":""}${esc(n)}</b><small>🂠×${v.cnt[i]} · ${fmt(v.tot[i])}${esc(L("ptsU"))}${v.sip&&v.sips[i]?` · 🍺${v.sips[i]}`:""}</small></li>`).join("")}</ol>`}
// มือถือ: ไพ่ในมือใหญ่เต็มความกว้าง (--n = จำนวนใบ ใช้คำนวณขนาด/ซ้อน) · แตะไพ่ = เลือกใบที่จะทิ้ง
function psHand(c,btn){const v=c.v;if(!v.hand)return "";const sel=c.locked?c.mine:c.sel,dis=!c.myTurn||c.locked;
  return `<div class="between ps-hh"><h3>${esc(L("handH",v.hand.length))}</h3><span class="chip">${esc(L("pairsN",v.pairs))}</span></div>
    <div class="ps-hand${btn?" pick":""}" id="ps-h" style="--n:${v.hand.length}"${btn?` role="radiogroup" aria-label="${esc(L("discQ"))}"`:""}>${v.hand.map((x,k)=>psCard(x,{jk:v.jk,btn,k,sel,dis,nw:x===v.nw})).join("")}</div>`}
// ===== จอใหญ่: โต๊ะสักหลาด · ผู้เล่นนั่งรอบโต๊ะ (ซ้าย ล่าง→บน · ขวา บน→ล่าง = ตามเข็มนาฬิกา) · ไพ่กลางโต๊ะใหญ่สุด =====
const PS_BK=`<span class="ps-card bk"><img src="__PCCARDS__back.webp?v=__PCV__" alt="" draggable="false"></span>`;
function psSeat(c,i,end){const v=c.v,n=v.cnt[i]||0,cur=!end&&i===v.cur,win=end&&end.w===i;
  return `<li class="ps-st${cur?" cur":""}${win?" win":""}" data-seat="${i}"><b>${esc(c.names[i]||"?")}</b><span class="ps-bks" role="img" aria-label="${esc(L("cardsN",n))}">${PS_BK.repeat(Math.min(n,6))}</span><small>${fmt(v.tot[i])}${esc(L("ptsU"))}${v.sip&&v.sips[i]?` · 🍺${v.sips[i]}`:""}</small>${cur?`<em class="tn">▶ ${esc(L("turnA"))}</em>`:win?`<em class="tn">🎉</em>`:""}</li>`}
function psFelt(c,mid,end){const N=c.v.N,a=Math.ceil(N/2),l=[],r=[];for(let i=0;i<N;i++)(i<a?l:r).push(i);
  return `<section class="ps-felt n${N}"><ol class="ps-sd l">${l.reverse().map(i=>psSeat(c,i,end)).join("")}</ol><div class="ps-ctr">${mid}</div><ol class="ps-sd r">${r.map(i=>psSeat(c,i,end)).join("")}</ol></section>`}
// กลางโต๊ะระหว่างเล่น: โจ๊ก · ใบที่ทิ้ง (ใหญ่สุด) · กองจั่ว · ไพ่ตาย · ps-fly = ไพ่ที่บินไปหาคนจั่ว (เฉพาะตอนเฉลยการจั่ว)
function psMidS(c){const v=c.v,ev=c.ph==="reveal"&&v.ev||{},nm=i=>c.names[i]||"?",ki=v.ki>=0?L("kiIs",psRk(v.ki)):L("noKi");
  const fly=ev.k==="draw"?`<span class="ps-fly" aria-hidden="true">${ev.src==="disc"?psCard(ev.card,{jk:v.jk}):PS_BK}</span>`:"";
  return `<div class="ps-row"><div class="ps-slot jk"><small>${esc(L("jokerH"))}</small>${psCard(v.jk,{cls:"jk"})}<small class="ps-ki">${esc(L("wildIs",psRk(psG().ri(v.jk))))}<br>${esc(ki)}</small></div>
    <div class="ps-slot dc"><small>${esc(v.disc?L("discBy",nm(v.dby)):L("discH"))}</small><div class="ps-dcw">${v.disc?psCard(v.disc,{jk:v.jk,cls:"top"}):`<span class="ps-empty">—</span>`}${ev.src==="disc"?fly:""}</div></div>
    <div class="ps-slot sk"><small>${esc(L("stockH"))}</small><div class="ps-stock">${psCard("back")}<b>${v.stock}</b>${ev.src==="stock"?fly:""}</div></div></div>
    ${v.pile.length?`<div class="ps-pile"><small>${esc(L("deadH"))}</small><div class="ps-pilec">${v.pile.map(x=>psCard(x,{jk:v.jk,cls:"xs"})).join("")}</div></div>`:""}`}
const psRM=()=>!!(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches);
// แอนิเมชันจอใหญ่: el บินจาก a → กลางโต๊ะ (สูงราวครึ่งจอ) → b · a/b = element (ที่นั่ง) หรือ null (= ที่ของ el เอง) · o.flat = ไม่ซูม · o.out = จางหายตอนจบ
function psZoom(el,a,b,ms,o={}){if(!el||!el.animate||psRM())return;const r=el.getBoundingClientRect();if(!r.width||!r.height)return;
  const f=el.closest(".ps-felt"),fr=(f||document.body).getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
  const T=(x,y,s,op)=>({transform:`translate(${(x-cx).toFixed(1)}px,${(y-cy).toFixed(1)}px) scale(${s.toFixed(3)})`,opacity:op});
  const at=(e,op=1)=>{if(!e)return T(cx,cy,1,op);const q=e.getBoundingClientRect();return T(q.left+q.width/2,q.top+q.height/2,Math.max(.12,Math.min(q.height/r.height,q.width/r.width)),op)};
  const s=Math.min(innerHeight*.5/r.height,fr.width*.94/r.width,fr.height*.96/r.height),mid=T(fr.left+fr.width/2,fr.top+fr.height/2,Math.max(1,s),1);
  const k=o.flat?[{...at(a),offset:0},{...at(b,o.out?0:1),offset:1}]:[{...at(a,a?.6:1),offset:0},{...mid,offset:.2},{...mid,offset:.66},{...at(b,o.out?0:1),offset:1}];
  el.classList.add("ps-zm");const an=el.animate(k,{duration:ms,easing:"cubic-bezier(.35,.75,.3,1)",fill:o.out?"forwards":"none"});an.onfinish=()=>el.classList.remove("ps-zm")}
function psScreen(c){const v=c.v,ev=v.ev||{},nm=i=>c.names[i]||"?";
  if(c.ph==="reveal"&&ev.end)return `<p class="dd-ins ps-line">${esc(L("handEnd",ev.end.h+1))}</p>${psFelt(c,`<div class="ps-endc">${psEnd(c,ev.end)}</div>`,ev.end)}`;
  if(!v.jk)return "";
  let line=esc(L("turnOf",nm(v.cur)));
  if(c.ph==="reveal"&&ev.k)line=ev.k==="draw"?(ev.src==="disc"?`${esc(L("tookD",nm(ev.who)))} ${psCard(ev.card,{jk:v.jk,cls:"sm"})}`:esc(L("drewS",nm(ev.who)))):`${esc(L("threw",nm(ev.who)))} ${psCard(ev.card,{jk:v.jk,cls:"sm"})}`;
  return `<p class="dd-ins ps-act ps-line">${line}${c.ph==="reveal"&&ev.auto?` <small class="muted">(${esc(L("autoT"))})</small>`:""}</p>${psFelt(c,psMidS(c))}`}
function psEnd(c,e){const nm=i=>c.names[i]||"?",G=psG();
  const sp=c.v.sip&&e.sp&&e.sp.some(x=>x)?`<div class="ps-sip"><b>🍺 ${esc(L("sipH"))}</b>${e.sp.map((n,i)=>n?`<span>${esc(nm(i))} ×${n}</span>`:"").join("")}<small class="muted">${esc(L("sipNote"))}</small></div>`:"";
  if(e.w<0)return `<div class="ps-res draw"><b>🤝 ${esc(L("drawH"))}</b><small>${esc(L("drawT"))}</small></div>${sp}`;
  const used=new Set([].concat(...e.pairs)),rest=e.hand.filter(x=>!used.has(x));
  return `<div class="ps-res win"><b>🎉 ${esc(L("knockH",nm(e.w)))}</b><small>${esc(e.suit?L("suitT",e.pts):L("knockT",e.pts))}${e.feed>=0&&e.feed!==e.w?" · "+esc(L("fedBy",nm(e.feed))):""}</small></div>
    <div class="ps-pairs">${e.pairs.map(p=>`<div class="ps-pr">${p.map(x=>psCard(x,{jk:e.jk})).join("")}</div>`).join("")}${rest.length?`<div class="ps-pr">${rest.map(x=>psCard(x,{jk:e.jk})).join("")}</div>`:""}</div>${sp}`}
const GM={key:"ps",slug:"/games/pasom-sip",icon:"🔟",make:makePSCore,optsDef:{hands:5,sip:false},
  optsHTML(o){return `<div class="row2"><span>${esc(L("handsL"))}</span><div class="dd-step"><button type="button" data-st="-1" aria-label="−">−</button><b id="o-hd">${o.hands}</b><button type="button" data-st="1" aria-label="+">+</button></div></div><small class="muted">${esc(L("handsS"))}</small>
    <label class="dd-sw"><input type="checkbox" id="o-sip"${o.sip?" checked":""}><span><b>🍺 ${esc(L("sipL"))}</b><small>${esc(L("sipS"))}</small></span></label>`},
  optsBind(el,o,save){el.querySelectorAll("[data-st]").forEach(b=>b.onclick=()=>{o.hands=Math.max(1,Math.min(9,(o.hands||5)+ +b.dataset.st));el.querySelector("#o-hd").textContent=o.hands;save();Sound.play("click")});
    const s=el.querySelector("#o-sip");if(s)s.onchange=()=>{o.sip=s.checked;save();Sound.play("click")}},
  optsRead:o=>({hands:o.hands||5,sip:!!o.sip}),
  optsLine:(o,L)=>L("handsN",o.hands)+(o.sip?" · 🍺 "+L("sipL"):""),
  label(c){const v=c.v;if(!v)return "";const h=c.ph==="reveal"&&v.ev&&v.ev.end?v.ev.end.h:v.h;return L("handOf",Math.min(h+1,v.hands),v.hands)},
  okLabel:c=>c.v&&c.v.ph==="draw"?L("drawOk"):L("discOk"),
  waitLabel:c=>c.v?L("waitTurn",c.names[c.v.cur]||"?"):"",
  // จอใหญ่: อันดับข้างจอโชว์เฉพาะตอนจบตา (เฉลยจั่ว/ทิ้งทุกตาไม่ต้องโชว์ จอจะได้ไม่กระตุก) · scr-focus = จัดจอเน้นไพ่
  scrBoard:"reveal",cardFocus:true,
  hideBoard:c=>c.ph==="reveal"&&!(c.v&&c.v.ev&&c.v.ev.end),
  render(c){const v=c.v;if(!v)return "";const ev=v.ev||{},nm=i=>c.names[i]||"?";
    if(c.screen)return psScreen(c);
    if(c.ph==="reveal"&&ev.end)return `<p class="dd-ins">${esc(L("handEnd",ev.end.h+1))}</p>${psEnd(c,ev.end)}`;
    if(!v.jk)return "";
    // ลำดับเดียวทุกตา (UX_PLAY R2): แถบผู้เล่น → โต๊ะ → สถานะ → แถวปุ่ม [จั่วกอง][เก็บใบทิ้ง][ยืนยัน] → มือ
    const flow=(st,acts,hand,me)=>`${psStrip(c)}${psTable(c)}<p class="pr-status ps-act${me?" me":""}" role="status">${st||"&nbsp;"}</p><div class="pr-acts ps-acts">${acts||""}<div id="pr-dock-slot"></div></div>${hand}`;
    if(c.ph==="reveal"){
      if(!ev.k)return flow("","",psHand(c,false));
      const line=ev.k==="draw"?(ev.src==="disc"?`${esc(L("tookD",nm(ev.who)))} ${psCard(ev.card,{jk:v.jk,cls:"sm"})}`:esc(L("drewS",nm(ev.who)))):`${esc(L("threw",nm(ev.who)))} ${psCard(ev.card,{jk:v.jk,cls:"sm"})}`;
      return flow(`${line}${ev.auto?` <small class="muted">(${esc(L("autoT"))})</small>`:""}`,"",psHand(c,false))}
    const mine=c.i===v.cur,turn=esc(mine?(v.ph==="draw"?L("yourDraw"):L("yourDisc")):L("turnOf",nm(v.cur)));
    if(v.ph==="draw"&&c.myTurn){const sel=c.locked?c.mine:c.sel,dis=c.locked,G=psG();
      const win=v.disc&&G.winOf(v.hand.concat([v.disc]),v.jk),up=v.disc&&G.bestPairs(v.hand.concat([v.disc]),v.jk).length>v.pairs;
      const ch=`<div class="ps-src" id="ps-s" role="radiogroup" aria-label="${esc(L("drawQ"))}">
        <button type="button" role="radio" class="ps-sb" data-k="0" aria-checked="${sel===0}" aria-label="${esc(L("fromStock")+" · "+L("stockN",v.stock))}"${dis||!v.stock?" disabled":""}><b>📥 ${esc(L("fromStock"))}</b></button>
        ${v.disc?`<button type="button" role="radio" class="ps-sb${win||up?" hot":""}" data-k="1" aria-checked="${sel===1}" aria-label="${esc(L("fromDisc")+" "+psTxt(v.disc)+" · "+(win?L("winHint"):up?L("pairHint"):L("discN",nm(v.dby))))}"${dis?" disabled":""}><b>✋ ${esc(L("fromDisc"))} ${esc(psTxt(v.disc))}</b></button>`:""}</div>`;
      return flow(turn+(win||up?` · <b class="ps-hot">${esc(win?L("winHint"):L("pairHint"))}</b>`:""),ch,psHand(c,false),true)}
    return flow(turn,"",psHand(c,v.ph==="disc"&&c.myTurn),mine)},
  bind(c){{const sp=document.getElementById("ps-strip"),t=sp&&sp.querySelector(".turn");if(t)sp.scrollLeft=Math.max(0,t.offsetLeft-sp.clientWidth/2+t.offsetWidth/2)}
    for(const id of ["ps-h","ps-s"]){const ch=document.getElementById(id);if(ch)ch.querySelectorAll("button[data-k]").forEach(b=>b.onclick=()=>{if(b.disabled)return;c.set(+b.dataset.k);ch.querySelectorAll("button[data-k]").forEach(x=>x.setAttribute("aria-checked",String(x===b)))})}},
  fx(c){const ev=c.v&&c.v.ev||{};
    // จอใหญ่: ไพ่ที่เปิดซูมเข้ากลางโต๊ะ (สูงราวครึ่งจอ) แล้วเลื่อนกลับที่ · prefers-reduced-motion = แสดงเฉย ๆ
    if(c.screen){const f=document.querySelector(".ps-felt");if(!f)return;const seat=i=>f.querySelector(`[data-seat="${i}"] .ps-bks`)||f.querySelector(`[data-seat="${i}"]`);
      if(ev.end){c.snd("knock");c.stage(1700,()=>c.snd(ev.end.w>=0?"sting":"no"));if(ev.end.w>=0)psZoom(f.querySelector(".ps-pairs"),seat(ev.end.w),null,3200);return}
      if(ev.k==="draw"){c.snd(ev.src==="disc"?"cardDeal":"cardDraw");psZoom(f.querySelector(".ps-fly"),null,seat(ev.who),ev.src==="disc"?1750:1000,{flat:ev.src!=="disc",out:1});return}
      c.snd("cardPlace");psZoom(f.querySelector(".ps-dcw .ps-card.top"),seat(ev.who),null,2200);return}
    if(ev.end){c.snd("knock");c.flip(".pr-stage .ps-card",{at:380,gap:140});c.stage(1700,()=>c.snd(ev.end.w>=0?"sting":"no"));if(ev.end.w===c.i&&c.i>=0)c.stage(2500,()=>c.snd("ok"));return}
    if(ev.k==="draw"){c.snd(ev.src==="disc"?"cardDeal":"cardDraw");return}
    c.snd("cardPlace");c.flip(".ps-slot .ps-card.top",{mute:1})},

  rulesArt(){const im=c=>`<img class="ps-rc" src="__PCCARDS__${c}.webp?v=__PCV__" alt="${esc(psTxt(c))}" width="100" height="140" decoding="async" draggable="false">`;return `<div class="ra ps-ra">${[["AS","9H"],["3D","7C"],["5H","5S"],["KD","KC"]].map(p=>`<span class="ps-ex2">${im(p[0])}<b>+</b>${im(p[1])}</span>`).join("")}<span class="ps-ex w">${esc(L("wildT"))} + ?</span></div>`},
  I:{th:{title:"ผสมสิบ",tagline:"ไพ่ผสมสิบแบบวงไทย จั่ว ทิ้ง จับคู่ให้ได้ 10 ครบ 3 คู่แล้วน็อก! เล่นบนมือถือ 2–6 คน",
      pitch:["📱 ทุกคนใช้มือถือตัวเอง ไพ่ในมือเป็นความลับ","🖥️ จอใหญ่โชว์ไพ่โจ๊ก กองทิ้ง และตาของทุกคน","⚡ ตาละไม่กี่นาที เล่นต่อหลายตาเพลิน ๆ"],
      how:["ใช้ไพ่ 1 สำรับ 52 ใบ แจกคนละ 5 ใบ แล้วเปิด 1 ใบกลางวงเป็น “ไพ่โจ๊ก” (ใบนี้ห้ามเก็บ)","ไพ่แต้มเดียวกับใบโจ๊กที่เหลือ 3 ใบใช้เป็นโจ๊ก คู่กับใบไหนก็ได้ · ไพ่ที่บวกกับใบโจ๊กได้ 10 เป็น “ไพ่ขี้” เข้าคู่ไม่ได้ (โจ๊ก 5/10/J/Q/K ไม่มีขี้)","คู่ที่นับได้: A+9 2+8 3+7 4+6 5+5 · 10+10 J+J Q+Q K+K (A = 1 แต้ม)","ถึงตาตัวเอง: จั่วจากกอง หรือเก็บใบที่คนก่อนหน้าเพิ่งทิ้ง แล้วทิ้ง 1 ใบให้เหลือ 5","ถือ 6 ใบเป็น 3 คู่เมื่อไหร่ = น็อก ระบบน็อกให้เอง · 6 ใบดอกเดียวกันก็น็อกได้ · กองจั่วหมด = เจ๊า","เล่นตามกติกาวงทั่วไป (วิกิพีเดียไทย และแบบโคราช) · โทษวงเหล้า: ดื่มอย่างรับผิดชอบ น้ำเปล่าก็ได้"],
      scoreRule:"น็อก +3 แต้ม · น็อกดอกเดียว 6 ใบ +6 · คนน็อกแจกตาถัดไป · โหมดวงเหล้า: คนแพ้จิบ 1 (ดอกเดียวจิบ 2) คนทิ้งให้น็อกจิบเพิ่ม 1",
      tips:["ไพ่ขี้ทิ้งไปก่อนเลย เก็บไว้ไม่มีประโยชน์","อย่าทิ้งไพ่โจ๊ก ใช้แทนได้ทุกใบ","ดูกองทิ้ง ถ้าใบที่ต้องการหมดแล้ว เปลี่ยนไปรอคู่อื่น","ระวังทิ้งใบที่คนถัดไปรอ เขาเก็บไปน็อกได้"],
      handsL:"จำนวนตา",handsS:"ตาละราว 2–3 นาที",handsN:n=>`${n} ตา`,handOf:(a,b)=>`ตาที่ ${a}/${b}`,
      sipL:"โหมดวงเหล้า",sipS:"บอกว่าใครต้องจิบหลังจบแต่ละตา · ดื่มอย่างรับผิดชอบ น้ำเปล่าก็ได้",
      cardsN:n=>`ไพ่ในมือ ${n} ใบ`,wildT:"โจ๊ก",kiT:"ขี้",newT:"ใหม่",backA:"หลังไพ่",turnA:"ตานี้",ptsU:" แต้ม",
      jokerH:"ไพ่โจ๊ก",wildIs:r=>`${r} ทุกใบ = โจ๊ก`,kiIs:r=>`${r} = ไพ่ขี้`,noKi:"ไม่มีไพ่ขี้",stockH:"กองจั่ว",discH:"ใบที่ทิ้ง",discBy:n=>`${n} ทิ้ง`,deadH:"ไพ่ตาย",
      handH:n=>`ไพ่ในมือ (${n})`,pairsN:n=>`มี ${n}/3 คู่`,discQ:"เลือกใบที่จะทิ้ง",drawQ:"จั่วจากไหน",
      yourDraw:"ตาคุณ! จั่วจากกอง หรือเก็บใบที่ทิ้ง",yourDisc:"เลือกไพ่ 1 ใบที่จะทิ้ง",turnOf:n=>`ตาของ ${n}`,waitTurn:n=>`รอ ${n} เล่น`,
      fromStock:"จั่วจากกอง",stockN:n=>`เหลือ ${n} ใบ`,fromDisc:"เก็บใบนี้",discN:n=>`${n} เพิ่งทิ้ง`,winHint:"เก็บใบนี้แล้วน็อกได้!",pairHint:"เก็บใบนี้ได้คู่เพิ่ม",
      drawOk:"จั่วเลย",discOk:"ทิ้งใบนี้",tookD:n=>`${n} เก็บ`,drewS:n=>`${n} จั่วจากกอง`,threw:n=>`${n} ทิ้ง`,autoT:"หมดเวลา ระบบเล่นให้",
      handEnd:h=>`จบตาที่ ${h}`,knockH:n=>`${n} น็อก!`,knockT:p=>`ครบ 3 คู่ +${p} แต้ม`,suitT:p=>`ดอกเดียวกันทั้ง 6 ใบ +${p} แต้ม`,fedBy:n=>`${n} ทิ้งให้`,
      drawH:"เจ๊า!",drawT:"กองจั่วหมด ไม่มีใครน็อก",sipH:"ใครต้องจิบ",sipNote:"ดื่มอย่างรับผิดชอบ น้ำเปล่าก็ได้"},
    en:{title:"Pasom Sip (Make Ten)",tagline:"The Thai card game of tens: draw, discard and make three pairs that add up to 10, then knock. 2–6 players on their own phones.",
      pitch:["📱 Everyone uses their own phone, hands stay secret","🖥️ The big screen shows the joker, the discards and whose turn it is","⚡ A few minutes a hand, play several in a row"],
      how:["One 52-card deck, 5 cards each, then one card is turned face up in the middle as the joker (it can't be picked up)","The other 3 cards of the joker's rank are wild and pair with anything · the rank that adds up to 10 with the joker is the dud (ขี้) and never pairs (no dud for a 5/10/J/Q/K joker)","Pairs: A+9 2+8 3+7 4+6 5+5 · 10+10 J+J Q+Q K+K (A = 1)","On your turn draw from the stock or take the card the previous player just threw, then discard one to get back to 5","Hold 6 cards that make 3 pairs and you knock (done for you) · 6 cards of one suit also knocks · stock runs out = no winner","Common Thai rules (Thai Wikipedia, Korat style) · Sip mode: drink responsibly, water is fine too"],
      scoreRule:"Knock +3 · six of one suit +6 · the winner starts the next hand · sip mode: losers sip 1 (2 for one suit), whoever threw the winning card sips 1 more",
      tips:["Throw the dud straight away, it's useless","Never throw a wild card, it pairs with anything","Watch the discards: if your cards are gone, chase a different pair","Careful what you throw: the next player can take it and knock"],
      handsL:"Hands",handsS:"About 2–3 minutes a hand",handsN:n=>`${n} hands`,handOf:(a,b)=>`Hand ${a}/${b}`,
      sipL:"Sip mode",sipS:"Shows who sips after each hand · drink responsibly, water is fine too",
      cardsN:n=>`${n} cards in hand`,wildT:"wild",kiT:"dud",newT:"new",backA:"card back",turnA:"turn",ptsU:" pts",
      jokerH:"Joker",wildIs:r=>`every ${r} is wild`,kiIs:r=>`${r} is the dud`,noKi:"no dud",stockH:"Stock",discH:"Discard",discBy:n=>`${n} threw`,deadH:"Dead cards",
      handH:n=>`Your hand (${n})`,pairsN:n=>`${n}/3 pairs`,discQ:"Pick a card to throw",drawQ:"Draw from",
      yourDraw:"Your turn! Draw from the stock or take the discard",yourDisc:"Pick one card to throw",turnOf:n=>`${n}'s turn`,waitTurn:n=>`Waiting for ${n}`,
      fromStock:"Draw from stock",stockN:n=>`${n} left`,fromDisc:"Take this card",discN:n=>`${n} just threw it`,winHint:"Take it and you knock!",pairHint:"Take it for one more pair",
      drawOk:"Draw",discOk:"Throw this card",tookD:n=>`${n} took`,drewS:n=>`${n} drew from the stock`,threw:n=>`${n} threw`,autoT:"time's up, auto-played",
      handEnd:h=>`Hand ${h} over`,knockH:n=>`${n} knocks!`,knockT:p=>`3 pairs +${p} pts`,suitT:p=>`six of one suit +${p} pts`,fedBy:n=>`thrown by ${n}`,
      drawH:"No winner",drawT:"The stock ran out and nobody knocked",sipH:"Who sips",sipNote:"Drink responsibly, water is fine too"}}};
