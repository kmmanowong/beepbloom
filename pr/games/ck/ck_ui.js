// ชิงตำแหน่ง (COURT OF WHISPERS) · หน้าตาเกม = โมดูล GM ของเปลือก pr_shell.js
// การ์ดตำแหน่งตอนนี้เป็นการ์ดข้อความ + กรอบลายไทยด้วย CSS · เมื่อมีภาพจริง ตั้ง CK_ART = true แล้ววางไฟล์ pr/games/ck/art/role-0..4.webp + back.webp
const CK_ART=true;
const CK_IMG=["__PRART__role-0.webp","__PRART__role-1.webp","__PRART__role-2.webp","__PRART__role-3.webp","__PRART__role-4.webp","__PRART__back.webp"];   // เขียนเต็มชื่อให้ build ติด ?v=แฮช
const CK_IC=["💰","🕵️","🔮","⚔️","📜"];
// ไอคอนชุดของเกม (ภาพโปร่งใส) · เบี้ยหอย · แอ็กชันพื้นฐาน · คัดค้าน/ขวาง · พระราชโองการ
const CK_ICO={coin:"__PRART__coin.webp",tax:"__PRART__ic-tax.webp",aid:"__PRART__ic-aid.webp",petition:"__PRART__ic-petition.webp",object:"__PRART__ic-object.webp",block:"__PRART__ic-block.webp",rite:"__PRART__ic-rite.webp",drought:"__PRART__ic-drought.webp",audit:"__PRART__ic-audit.webp",merit:"__PRART__ic-merit.webp"};
const ckI=(k,cls)=>`<img class="ck-ic${cls?" "+cls:""}" src="${CK_ICO[k]}" alt="" width="80" height="80" decoding="async">`;
const CK_DEC=["","rite","drought","audit","merit"],CK_COIN=ckI("coin");
// การ์ดย่อเป็นไอคอนในบรรทัด: ตำแหน่ง r (0–4) · 5 = หลังการ์ด
const ckR=(r,cls)=>`<img class="ck-ic cardi${cls?" "+cls:""}" src="${CK_IMG[r]}" alt="" width="40" height="56" decoding="async">`;
const ckRN=r=>L("roles")[r]||"?";
const ckCard=(r,o={})=>{const up=o.up,face=r>=0;const cls=`ck-card${face?" r"+r:" back"}${up?" up":""}${o.big?" big":""}${o.sel?" sel":""}`;
  const art=CK_ART?`<img src="${CK_IMG[face?r:5]}" alt="" width="200" height="280" decoding="async">`:face?`<i aria-hidden="true">${CK_IC[r]}</i>`:`<i aria-hidden="true">🌸</i>`;
  const lab=esc(face?ckRN(r)+(up?" ("+L("revealed")+")":""):L("hiddenA"));
  // มีภาพ: การ์ดเป็นภาพล้วน · การ์ดใหญ่มีชื่อ + ความสามารถอยู่ใต้ภาพ
  if(CK_ART){const card=`<span class="${cls} art" data-r="${r}" role="img" aria-label="${lab}">${art}</span>`;
    return o.big&&face?`<span class="ck-cw${up?" up":""}">${card}<b>${esc(ckRN(r))}</b><small>${esc(L("roleS")[r])}</small></span>`:card}
  return `<span class="${cls}" role="img" aria-label="${lab}">${art}${face?`<b>${esc(ckRN(r))}</b>`:""}${face&&o.big?`<small>${esc(L("roleS")[r])}</small>`:""}</span>`};
const ckNm=(c,i)=>esc(c.names[i]||"?");
// ข้อความเหตุการณ์ 1 บรรทัด (HTML ที่ escape แล้ว)
function ckLine(c,x){const n=i=>`<b>${ckNm(c,i)}</b>`,A=L("acts");
  switch(x.t){
    case "act":{const a=A[x.a];return `${n(x.p)} ${esc(a.v)}${x.x>=0?" → "+n(x.x):""}${a.c>=0?` <span class="ck-tag">${esc(L("claimT",ckRN(a.c)))}</span>`:""}`}
    case "pass":return `${ckR(x.r)} ${esc(L("noCh",ckRN(x.r)))}`;
    case "ch":return x.ok?`${ckI("object")} ${n(x.by)} ${esc(L("chBy"))} → ${n(x.p)} ${esc(L("chTrue",ckRN(x.r)))}`:`${ckI("object")} ${n(x.by)} ${esc(L("chBy"))} → ${n(x.p)} ${esc(L("chFalse",ckRN(x.r)))}`;
    case "blk":return `${ckI("block")} ${n(x.by)} ${esc(L("blkT",ckRN(x.r)))}`;
    case "stop":return `${ckI("block")} ${esc(L("stopT"))}`;
    case "lose":return `${ckR(x.r,"dim")} ${n(x.p)} ${esc(L("loseT",ckRN(x.r)))}`;
    case "out":return `${ckR(5,"dim")} ${n(x.p)} ${esc(L("outT"))}`;
    case "gain":return `${CK_COIN} ${n(x.p)} ${esc(L("gainT",x.n))}`;
    case "steal":return `${ckR(3)} ${n(x.p)} ${esc(L("stealT",x.n))} ${n(x.x)}`;
    case "hit":return `${x.a===2?ckI("petition"):ckR(1)} ${n(x.x)} ${esc(L(x.a===2?"hitCoup":"hitSpy"))}`;
    case "ex":return `${ckR(2)} ${n(x.p)} ${esc(L("exT"))}`;
    case "dec":return `${ckI(CK_DEC[x.d])} ${esc(L("decN")[x.d])}`;
    case "pay":return `${ckI("audit")} ${n(x.p)} ${esc(L("payT",x.n))}`;
    case "win":return `🏆 ${n(x.p)} ${esc(L("winT"))}`}
  return ""}
// จอใหญ่: การ์ดของขุนนาง p ซูมจากที่นั่งเข้ากลางจอ (สูงครึ่งจอ) ค้างไว้ แล้วเลื่อนกลับที่นั่ง · cap = บรรทัดเหตุการณ์ใต้การ์ด
function ckZoom(p,r,cap,D){const R=document.getElementById("v-room"),seat=R&&R.querySelector(`.ck-seat[data-p="${p}"]`);if(!seat)return;
  const src=[...seat.querySelectorAll(".ck-card.up")].find(e=>+e.dataset.r===r&&!e.dataset.z)||null,from=(src||seat.querySelector(".ck-card")).getBoundingClientRect();
  if(src){src.dataset.z="1";src.style.visibility="hidden"}
  const z=document.createElement("div");z.className="ck-zoom";z.setAttribute("aria-hidden","true");z.innerHTML=`<i class="bd"></i><div class="zc">${ckCard(r)}</div><p>${cap}</p>`;R.appendChild(z);
  const zc=z.querySelector(".zc"),to=zc.getBoundingClientRect(),o=`translate(${from.left+from.width/2-(to.left+to.width/2)}px,${from.top+from.height/2-(to.top+to.height/2)}px) scale(${(from.width/Math.max(1,to.width)).toFixed(4)})`,ez="cubic-bezier(.3,.7,.25,1)";
  const f=[{opacity:0,easing:ez},{opacity:1,offset:.28},{opacity:1,offset:.74,easing:ez},{opacity:0}];
  const an=zc.animate([{transform:o,easing:ez},{transform:"none",offset:.28},{transform:"none",offset:.74,easing:ez},{transform:o}],{duration:D,fill:"both"});
  z.querySelector(".bd").animate(f,{duration:D,fill:"both"});z.querySelector("p").animate(f,{duration:D,fill:"both"});
  an.onfinish=()=>{z.remove();if(src)src.style.visibility=""}}
const GM={key:"ck",slug:"/games/court-of-whispers",icon:`<img src="${CK_ICO.petition}" alt="" style="width:1.2em;height:1.2em;object-fit:contain;vertical-align:-.22em">`,make:makeCKCore,optsDef:{games:1,sip:false,dc:true},
  // จอใหญ่เน้นการ์ด: อันดับข้างจอโชว์เฉพาะตอนจบเกมย่อย (แต้มเปลี่ยนแค่ตอนนั้น) · ไม่ให้เลย์เอาต์โต๊ะกระตุกทุกช่วงเฉลย
  scrBoard:"reveal",cardFocus:true,hideBoard:c=>!!c.screen&&!(c.v&&c.v.ev&&c.v.ev.gend),
  optsHTML(o){const seg=(k,v,a,b)=>`<div class="ck-seg" role="radiogroup">${[1,0].map(s=>`<button type="button" role="radio" data-${k}="${s}" aria-checked="${!!v===!!s}">${esc(L(s?a:b))}</button>`).join("")}</div>`;
    return `<div class="row2"><span>${esc(L("gamesL"))}</span><div class="dd-step"><button type="button" data-st="-1" aria-label="−">−</button><b id="o-g">${o.games||1}</b><button type="button" data-st="1" aria-label="+">+</button></div></div><small class="muted">${esc(L("gamesS"))}</small>
    <div class="row2"><span>${esc(L("dcL"))}</span>${seg("dc",o.dc!==false,"on","off")}</div><small class="muted">${esc(L("dcS"))}</small>
    <div class="row2"><span>${esc(L("sipL"))}</span>${seg("sp",!!o.sip,"on","off")}</div><small class="muted">${esc(L("sipS"))}</small>`},
  optsBind(el,o,save){el.querySelectorAll("[data-st]").forEach(b=>b.onclick=()=>{o.games=Math.max(1,Math.min(5,(o.games||1)+ +b.dataset.st));el.querySelector("#o-g").textContent=o.games;save();Sound.play("click")});
    const seg=(k,f)=>el.querySelectorAll(`[data-${k}]`).forEach(b=>b.onclick=()=>{f(b.getAttribute("data-"+k)==="1");el.querySelectorAll(`[data-${k}]`).forEach(x=>x.setAttribute("aria-checked",String(x===b)));save();Sound.play("click")});
    seg("sp",v=>o.sip=v);seg("dc",v=>o.dc=v)},
  optsRead:o=>({games:o.games||1,sip:!!o.sip,dc:o.dc!==false}),
  optsLine:(o,L)=>L("gamesN",o.games||1)+(o.dc!==false?" · "+L("dcL"):"")+(o.sip?" · "+L("sipL"):""),
  label(c){const v=c.v;if(!v)return "";const ev=v.ev||{};if(c.ph==="reveal"&&ev.gend)return L("gameOf",ev.gend.g+1,v.games)+" · "+L("gameEndL");return (v.games>1?L("gameOf",Math.min(v.gi+1,v.games),v.games)+" · ":"")+L("rndN",v.rnd)+" · "+L("turnOf",c.names[v.turn]||"?")},
  drawKey:c=>{const v=c.v;return v?[v.k,v.cur?v.cur.st:"",v.lose].join(","):""},
  confirm:c=>{const k=c.v&&c.v.k;return k==="act"||k==="lose"||k==="ex"},
  okLabel(c){const v=c.v,s=c.sel;if(!v)return L("confirm");if(v.k==="act"&&Array.isArray(s)){const a=L("acts")[s[0]];return a.v+(s[1]>=0?" → "+(c.names[s[1]]||"?"):"")}if(v.k==="lose")return L("loseOk");if(v.k==="ex")return L("exOk");return L("confirm")},
  waitLabel:c=>GM.wait(c),
  wait(c){const v=c.v;if(!v)return "";const nm=i=>c.names[i]||"?";if(c.i>=0&&!v.cards[c.i].some(x=>!x.up))return L("youOut");
    if(v.k==="act")return L("waitAct",nm(v.turn));if(v.k==="lose")return L("waitLose",nm(v.lose));if(v.k==="ex")return L("waitEx",nm(v.cur.p));if(v.k==="blk")return L("waitBlk");return L("waitCh")},
  // ขุนนางทุกคน: ชื่อ · เบี้ย · การ์ด 2 ใบ (คว่ำ/เปิดแล้ว)
  table(c){const v=c.v;return `<ul class="ck-table">${v.cards.map((h,k)=>{const out=!h.some(x=>!x.up),cur=v.cur;
    const tag=out?`<span class="chip ck-out">${ckR(5,"dim")} ${esc(L("outC"))}</span>`:k===v.turn?`<span class="chip ck-now">⏳ ${esc(L("nowC"))}</span>`:cur&&cur.t===k?`<span class="chip ck-tg">🎯 ${esc(L("tgC"))}</span>`:"";
    return `<li class="${k===c.i?"me":""}${out?" out":""}${k===v.turn&&!out?" now":""}"><div class="nm"><b>${ckNm(c,k)}</b>${tag}</div><span class="ck-cs">${h.map(x=>ckCard(k===c.i||x.up?x.r:-1,{up:x.up})).join("")}</span><span class="ck-coin" aria-label="${esc(L("coinA",v.coin[k]))}">${CK_COIN} ${v.coin[k]}</span></li>`}).join("")}</ul>`},
  // ---------- จอใหญ่ = โต๊ะ: การ์ดคำอ้างใหญ่กลางโต๊ะ · ขุนนางนั่งรอบโต๊ะตามเข็มนาฬิกา (บน → ขวา → ล่าง → ซ้าย) ----------
  seat(c,k){const v=c.v,h=v.cards[k],out=!h.some(x=>!x.up),cu=v.cur,tg=cu&&(cu.t===k||cu.b===k);
    const tag=out?`<span class="chip ck-out">${esc(L("outC"))}</span>`:k===v.turn?`<span class="chip ck-now">⏳ ${esc(L("nowC"))}</span>`:cu&&cu.b===k?`<span class="chip ck-tg">${ckI("block")} ${esc(L("blkC"))}</span>`:cu&&cu.t===k?`<span class="chip ck-tg">🎯 ${esc(L("tgC"))}</span>`:"";
    return `<li class="ck-seat${out?" out":""}${k===v.turn&&!out?" now":""}${tg&&!out?" tgt":""}" data-p="${k}"><span class="ck-cs">${h.map(x=>ckCard(x.r,{up:x.up})).join("")}</span><div class="tx"><b>${ckNm(c,k)}</b><span class="ck-coin" aria-label="${esc(L("coinA",v.coin[k]))}">${CK_COIN} ${v.coin[k]}</span>${tag}</div></li>`},
  tvMid(c){const v=c.v,cu=v.cur,A=L("acts"),nm=i=>ckNm(c,i),ev=v.ev||{},hs=v.hist||[];let cd="",t="";
    if(cu){const a=A[cu.a];cd=a.c>=0?`<span class="ck-tc">${ckCard(a.c)}<em>${esc(L("claimT",ckRN(a.c)))}</em></span>`:`<span class="ck-tc ic">${ckI(["tax","aid","petition"][cu.a]||"petition","tv")}<em>${esc(a.n)}</em></span>`;
      if(cu.b>=0)cd+=`<span class="ck-tc bl">${ckCard(cu.br)}<em>${ckI("block")} ${esc(L("blkBy",c.names[cu.b]||"?"))}</em></span>`;
      t=`${nm(cu.p)} ${esc(a.v)}${cu.t>=0?` → ${nm(cu.t)}`:""}`}
    else{cd=`<span class="ck-tc dk">${ckCard(-1)}<em>${esc(L("deckN",v.deckN))}</em></span>`;t=esc(L("turnOf",c.names[v.turn]||"?"))}
    const d=v.dec?`<span class="ck-tdec">${ckI(CK_DEC[v.dec])}<b>${esc(L("decN")[v.dec])}</b><small>${esc(L("decS")[v.dec])}</small></span>`:"";
    // บรรทัดเหตุการณ์บรรทัดเดียว: ช่วงเฉลย = เหตุการณ์แรกของรอบนี้ (fx ไล่เปลี่ยน) · ระหว่างเล่น = ล่าสุด
    const ln=c.ph==="reveal"&&(ev.log||[]).length?ev.log[0]:hs[hs.length-1],st=c.ph==="move"?GM.wait(c):"";
    return `<div class="ck-tcs">${cd}</div><div class="ck-ttx">${d}<b class="tt">${t}</b>${st?`<p class="st">${esc(st)}</p>`:""}<p class="ev" id="ck-evl" aria-live="polite">${ln?ckLine(c,ln):""}</p></div>`},
  tvHTML(c){const v=c.v,N=v.N,sd=N>=5?1:0,top=Math.ceil((N-2*sd)/2),ks=[...Array(N).keys()];
    const row=(l,cl)=>`<ul class="ck-row ${cl}">${l.map(k=>GM.seat(c,k)).join("")}</ul>`;
    return `<div class="ck-tv">${row(ks.slice(0,top),"t")}${row(ks.slice(N-sd),"l")}<div class="ck-felt"><div class="ck-fi">${GM.tvMid(c)}</div></div>${row(ks.slice(top,top+sd),"r")}${row(ks.slice(top+sd,N-sd).reverse(),"b")}</div>`},
  mine(c){const v=c.v;if(c.i<0)return "";const h=v.cards[c.i];return `<section class="card ck-mine"><div class="between"><b>🔒 ${esc(L("mineH"))}</b><span class="chip ck-cn">${CK_COIN} ${v.coin[c.i]}</span></div><div class="ck-cs big">${h.map(x=>ckCard(x.r,{up:x.up,big:1})).join("")}</div></section>`},
  decHTML(c){const d=c.v.dec;return d?`<div class="ck-dec d${d}">${ckI(CK_DEC[d],"big")}<div><b>${esc(L("decN")[d])}</b><small>${esc(L("decS")[d])}</small></div></div>`:""},
  // คำอ้างที่กำลังรอคัดค้าน/ขวาง
  curHTML(c){const v=c.v,cu=v.cur;if(!cu)return "";const a=L("acts")[cu.a],nm=i=>ckNm(c,i);
    let s=`<p class="ck-cl"><b>${nm(cu.p)}</b> ${esc(a.v)}${cu.t>=0?` → <b>${nm(cu.t)}</b>`:""}</p>`;
    if(a.c>=0)s+=`<span class="ck-claim">${ckCard(a.c)}<small>${esc(L("claimT",ckRN(a.c)))}</small></span>`;
    if(cu.b>=0)s+=`<p class="ck-bl">${ckI("block")} <b>${nm(cu.b)}</b> ${esc(L("blkT",ckRN(cu.br)))}</p>`;
    return `<section class="card ck-cur">${s}</section>`},
  histHTML(c){const h=(c.v.hist||[]).slice(-6).reverse();return h.length?`<details class="card ck-hist"><summary>📖 ${esc(L("histH"))}</summary><ol>${h.map(x=>`<li>${ckLine(c,x)}</li>`).join("")}</ol></details>`:""},
  askHTML(c){const v=c.v,k=v.k,cu=v.cur,sel=c.locked?c.mine:c.sel,dis=c.locked?" disabled":"";
    if(k==="act"){const me=c.i,cn=v.coin[me],must=cn>=10,A=L("acts"),cost=[0,0,7,0,3,0,0],sa=Array.isArray(sel)?sel:[-1,-1],mh=v.cards[me].filter(x=>!x.up).map(x=>x.r);
      // อ้างตำแหน่ง = แตะการ์ดตำแหน่ง (การ์ดใหญ่) · แอ็กชันพื้นฐาน = ไอคอนใหญ่
      const btn=(a)=>{const x=A[a],off=(must&&a!==2)||cn<cost[a],cd=x.c>=0;return `<button type="button" class="ck-a${cd?" cd":""}${sa[0]===a?" on":""}" data-ca="${a}"${off||c.locked?" disabled":""} aria-pressed="${sa[0]===a}" aria-label="${esc(x.n+" · "+x.s+(cd?" · "+L("claimT",ckRN(x.c)):""))}">${cd?ckCard(x.c)+(mh.includes(x.c)?`<span class="hv">${esc(L("haveT"))}</span>`:""):ckI(["tax","aid","petition"][a],"big")}<b>${esc(x.n)}</b><small>${esc(x.s)}</small></button>`};
      const tg=sa[0]===2||sa[0]===4||sa[0]===6;
      // เลือกเป้าหมาย = แผงลอยเหนือเมนู (.pr-pop) ไม่ดันเลย์เอาต์ · คำถามอยู่ในบรรทัดสถานะ (GM.parts)
      const tgs=tg?`<div class="ck-tgs pr-pop" role="group" aria-label="${esc(L("pickTg"))}"><b>🎯 ${esc(L("pickTg"))}</b>${v.cards.map((h,j)=>j===me||!h.some(x=>!x.up)?"":`<button type="button" class="ck-t${sa[1]===j?" on":""}" data-ct="${j}" aria-pressed="${sa[1]===j}"${dis}><b>${ckNm(c,j)}</b><small>${CK_COIN} ${v.coin[j]} · ${ckR(5).repeat(h.filter(x=>!x.up).length)}</small></button>`).join("")}</div>`:"";
      return `<div class="ck-acts b3">${[0,1,2].map(btn).join("")}</div><p class="ck-sub">${esc(L("roleActs"))}</p><div class="ck-acts cds">${[3,4,5,6].map(btn).join("")}</div>${tgs}`}
    if(k==="ch"||k==="bch"){const who=k==="ch"?cu.p:cu.b,role=k==="ch"?L("acts")[cu.a].c:cu.br;
      return `<p class="dd-ins">${esc(L("askCh",c.names[who]||"?",ckRN(role)))}</p><div class="ck-yn"><button type="button" class="ck-b no" data-cm="0"${dis}>${ckI("aid","big")}<b>${esc(L("passB"))}</b><small>${esc(L("passS"))}</small></button><button type="button" class="ck-b yes" data-cm="1"${dis}>${ckI("object","big")}<b>${esc(L("chB"))}</b><small>${esc(L("chS"))}</small></button></div>`}
    if(k==="blk"){const a=cu.a,rs=a===1?[2]:a===4?[4]:[3,4];
      return `<p class="dd-ins">${esc(a===1?L("askBlkAid",c.names[cu.p]||"?"):L("askBlk",c.names[cu.p]||"?"))}</p><div class="ck-yn">${rs.map(r=>`<button type="button" class="ck-b yes cd" data-cm="${r+1}"${dis} aria-label="${esc(L("blkB",ckRN(r))+" · "+L("blkS"))}"><span class="ck-bc">${ckCard(r)}${ckI("block","bi")}</span><b>${esc(L("blkB",ckRN(r)))}</b><small>${esc(L("blkS"))}</small></button>`).join("")}<button type="button" class="ck-b no" data-cm="0"${dis}>${ckI("aid","big")}<b>${esc(L("noBlkB"))}</b></button></div>`}
    if(k==="lose"){const h=v.cards[c.i];return `<p class="dd-ins">${ckR(5)} ${esc(L("askLose"))}</p><div class="ck-pick">${h.map((x,j)=>x.up?"":`<button type="button" class="ck-p${sel===j?" on":""}" data-cl="${j}" aria-pressed="${sel===j}"${dis}>${ckCard(x.r,{big:1})}</button>`).join("")}</div>`}
    if(k==="ex"&&v.exo){const n=v.cards[c.i].filter(x=>!x.up).length,s=Array.isArray(sel)?sel:[];
      return `<p class="dd-ins">${ckR(2)} ${esc(L("askEx",n))}</p><div class="ck-pick ex" style="--n:${v.exo.length}">${v.exo.map((r,j)=>`<button type="button" class="ck-p${s.includes(j)?" on":""}" data-cx="${j}" aria-pressed="${s.includes(j)}"${dis}>${ckCard(r,{big:1})}</button>`).join("")}</div><small class="muted">${esc(L("exHint"))}</small>`}
    return ""},
  render(c){const v=c.v;if(!v)return "";const ev=v.ev||{};
    if(c.ph==="reveal"&&ev.gend){const g=ev.gend,ord=g.order.slice().reverse();
      return `<div class="ck-big win"><b>🏆 ${esc(L("gameWin",c.names[g.w]||"?"))}</b><span>${esc(L("gameOf",g.g+1,v.games))}</span></div><ol class="ck-res">${ord.map((p,k)=>`<li class="${p===c.i?"me":""}"><span class="rk">${k+1}</span><b>${ckNm(c,p)}</b><span class="ck-cs">${g.cards[p].map(r=>ckCard(r)).join("")}</span><em>+${g.pts[p]}</em></li>`).join("")}</ol>${GM.logHTML(c,ev)}`}
    if(c.screen)return GM.tvHTML(c);
    // ลำดับเดียวทุกขั้น (UX_PLAY): แถบขุนนาง → ท้องพระโรง (คำประกาศ + คำอ้าง/เหตุการณ์ · สูงคงที่) → สถานะ → แถวปุ่ม → ช่องการ์ดของเรา/เมนู (สูงคงที่) → ประวัติ
    const P=c.ph==="reveal"?{st:"",acts:"",zone:GM.mine(c)}:GM.parts(c);
    return `${GM.strip(c)}${GM.court(c,ev)}<p class="pr-status${c.myTurn&&!c.locked?" me":""}" role="status">${P.st||"&nbsp;"}</p><div class="pr-acts ck-acts2${P.acts?" on":""}">${P.acts}<div id="pr-dock-slot"></div></div>${c.i>=0?`<div class="ck-zone">${P.zone}</div>`:""}${GM.histHTML(c)}`},
  strip(c){const v=c.v,cu=v.cur;return `<ol class="ck-strip pr-strip" id="ck-strip">${v.cards.map((h,k)=>{const out=!h.some(x=>!x.up),now=k===v.turn&&!out,tg=!!cu&&(cu.t===k||cu.b===k)&&!out,n=h.filter(x=>!x.up).length;
    return `<li class="${k===c.i?"me ":""}${now?"turn ":""}${out?"dead ":""}${tg?"tg":""}"><b>${now?"▶ ":tg?"🎯 ":""}${ckNm(c,k)}</b><span>${CK_COIN} ${v.coin[k]} · ${n?ckR(5).repeat(n):esc(L("outC"))}</span></li>`}).join("")}</ol>`},
  // ท้องพระโรง (กองกลางของเกมนี้): สูงคงที่ · เดิน = คำอ้างที่รอคัดค้าน/ขวาง หรือ ตาใคร + เหตุการณ์ล่าสุด · เฉลย = เหตุการณ์ของรอบ
  court(c,ev){const v=c.v,cu=v.cur,nm=i=>ckNm(c,i);let body;
    if(c.ph==="reveal"){const l=(ev.log||[]).map(x=>ckLine(c,x)).filter(Boolean);body=`<ol class="ck-log2">${l.map((x,k)=>`<li style="--d:${k*650}ms">${x}</li>`).join("")}</ol>`}
    else if(cu&&v.k!=="act"){const a=L("acts")[cu.a];
      body=`<span class="ck-claim2">${a.c>=0?ckCard(a.c):ckI(["tax","aid","petition"][cu.a]||"petition","big")}</span><div class="ck-ct"><p class="ck-cl"><b>${nm(cu.p)}</b> ${esc(a.v)}${cu.t>=0?` → <b>${nm(cu.t)}</b>`:""}</p>${a.c>=0?`<small>${esc(L("claimT",ckRN(a.c)))}</small>`:""}${cu.b>=0?`<p class="ck-bl">${ckI("block")} <b>${nm(cu.b)}</b> ${esc(L("blkT",ckRN(cu.br)))}</p>`:""}</div>`}
    else{const hs=v.hist||[],ln=hs[hs.length-1];
      body=`<span class="ck-claim2">${ckCard(-1)}</span><div class="ck-ct"><p class="ck-cl">${esc(L("turnOf",c.names[v.turn]||"?"))}</p><small>${esc(L("deckN",v.deckN))}</small>${ln?`<p class="ck-last">${ckLine(c,ln)}</p>`:""}</div>`}
    // แถวพระราชโองการจองที่ตลอดเกมเมื่อเปิดตัวเลือกนี้ (โองการเริ่ม/หมด ท้องพระโรงไม่ยืดหด)
    const dcOn=!(c.st.o&&c.st.o.dc===false),d=v.dec?`<div class="ck-dec2">${ckI(CK_DEC[v.dec])}<b>${esc(L("decN")[v.dec])}</b><small>${esc(L("decS")[v.dec])}</small></div>`:dcOn?`<div class="ck-dec2" aria-hidden="true"></div>`:"";
    return `<section class="ck-court${d?" has-dec":""}">${d}<div class="ck-cb">${body}</div></section>`},
  // ส่วนของตาเรา: st = คำถาม (บรรทัดสถานะ) · acts = ปุ่มในแถวปุ่ม · zone = ช่องการ์ดของเรา (เมนูแอ็กชัน/เลือกการ์ด ใช้ช่องเดียวกัน)
  parts(c){const v=c.v,k=v.k,cu=v.cur,sel=c.locked?c.mine:c.sel,dis=c.locked?" disabled":"";
    if(!c.myTurn||c.locked)return {st:c.locked?"":esc(GM.wait(c)),acts:"",zone:GM.mine(c)};
    if(k==="act"){const must=v.coin[c.i]>=10;return {st:esc(must?L("mustCoup"):L("askAct")),acts:"",zone:`<div id="ck-ask" class="ck-menu">${GM.askHTML(c)}</div>`}}
    if(k==="ch"||k==="bch"){const who=k==="ch"?cu.p:cu.b,role=k==="ch"?L("acts")[cu.a].c:cu.br;
      return {st:esc(L("askCh",c.names[who]||"?",ckRN(role))),zone:GM.mine(c),acts:`<button type="button" class="btn ghost ck-b no" data-cm="0"${dis} aria-label="${esc(L("passB")+" · "+L("passS"))}">${ckI("aid")} ${esc(L("passB"))}</button><button type="button" class="btn ck-b yes" data-cm="1"${dis} aria-label="${esc(L("chB")+" · "+L("chS"))}">${ckI("object")} ${esc(L("chB"))}</button>`}}
    if(k==="blk"){const a=cu.a,rs=a===1?[2]:a===4?[4]:[3,4];
      return {st:esc(a===1?L("askBlkAid",c.names[cu.p]||"?"):L("askBlk",c.names[cu.p]||"?")),zone:GM.mine(c),acts:`${rs.map(r=>`<button type="button" class="btn ck-b yes" data-cm="${r+1}"${dis} aria-label="${esc(L("blkB",ckRN(r))+" · "+L("blkS"))}">${ckI("block")} ${esc(ckRN(r))}</button>`).join("")}<button type="button" class="btn ghost ck-b no" data-cm="0"${dis}>${esc(L("noBlkB"))}</button>`}}
    if(k==="lose"){const h=v.cards[c.i];return {st:`${ckR(5)} ${esc(L("askLose"))}`,acts:"",zone:`<div class="ck-pick">${h.map((x,j)=>x.up?"":`<button type="button" class="ck-p${sel===j?" on":""}" data-cl="${j}" aria-pressed="${sel===j}"${dis}>${ckCard(x.r,{big:1})}</button>`).join("")}</div>`}}
    if(k==="ex"&&v.exo){const n=v.cards[c.i].filter(x=>!x.up).length,s=Array.isArray(sel)?sel:[];
      return {st:`${ckR(2)} ${esc(L("askEx",n))} · ${esc(L("exHint"))}`,acts:"",zone:`<div class="ck-pick ex" style="--n:${v.exo.length}">${v.exo.map((r,j)=>`<button type="button" class="ck-p${s.includes(j)?" on":""}" data-cx="${j}" aria-pressed="${s.includes(j)}"${dis}>${ckCard(r,{big:1})}</button>`).join("")}</div>`}}
    return {st:esc(GM.wait(c)),acts:"",zone:GM.mine(c)}},
  logHTML(c,ev){const l=(ev.log||[]).map(x=>ckLine(c,x)).filter(Boolean);return l.length?`<ol class="card ck-log">${l.map((x,k)=>`<li style="--d:${k*650}ms">${x}</li>`).join("")}</ol>`:""},
  bind(c){const v=c.v;if(!v||!c.myTurn||c.locked)return;const R=document.getElementById("v-room");
    const rd=()=>{const ok=document.getElementById("dd-ok");if(ok)ok.textContent=GM.okLabel({v,sel:c.sel,names:c.names})};
    // เลือกแอ็กชัน: เลือกท่าก่อน ถ้าต้องมีเป้าหมายค่อยเลือกคน (ยังไม่ครบ = ปุ่มยืนยันกดไม่ได้)
    if(v.k==="act"){const box=document.getElementById("ck-ask"),tgA=a=>a===2||a===4||a===6,full=s=>s[0]>=0&&(!tgA(s[0])||s[1]>=0);
      let s=Array.isArray(c.sel)?c.sel.slice():[-1,-1];
      const apply=()=>{c.set(full(s)?s.slice():null,true);box.innerHTML=GM.askHTML({...c,sel:s});hook();const ok=document.getElementById("dd-ok");if(ok){ok.disabled=!full(s);ok.textContent=full(s)?GM.okLabel({v,sel:s,names:c.names}):L("confirm")}Sound.play("pick")};
      const hook=()=>{box.querySelectorAll("[data-ca]").forEach(b=>b.onclick=()=>{if(b.disabled)return;const a=+b.dataset.ca;s=[a,-1];
          if(tgA(a)){const al=v.cards.map((h,j)=>j!==c.i&&h.some(x=>!x.up)?j:-1).filter(j=>j>=0);if(al.length===1)s[1]=al[0]}apply()});
        box.querySelectorAll("[data-ct]").forEach(b=>b.onclick=()=>{if(b.disabled)return;s=[s[0],+b.dataset.ct];apply()})};
      hook();const ok=document.getElementById("dd-ok");if(ok)ok.disabled=!full(s);rd();return}
    R.querySelectorAll("[data-cm]").forEach(b=>b.onclick=()=>{if(b.disabled)return;R.querySelectorAll("[data-cm]").forEach(x=>x.disabled=true);c.submit(+b.dataset.cm)});
    R.querySelectorAll("[data-cl]").forEach(b=>b.onclick=()=>{if(b.disabled)return;c.set(+b.dataset.cl);R.querySelectorAll("[data-cl]").forEach(x=>{const on=x===b;x.classList.toggle("on",on);x.setAttribute("aria-pressed",String(on))});rd()});
    if(v.k==="ex"&&v.exo){const n=v.cards[c.i].filter(x=>!x.up).length;let s=Array.isArray(c.sel)?c.sel.slice():[];
      const ok=document.getElementById("dd-ok");if(ok)ok.disabled=s.length!==n;
      R.querySelectorAll("[data-cx]").forEach(b=>b.onclick=()=>{const j=+b.dataset.cx;if(s.includes(j))s=s.filter(x=>x!==j);else{s.push(j);if(s.length>n)s.shift()}
        R.querySelectorAll("[data-cx]").forEach(x=>{const on=s.includes(+x.dataset.cx);x.classList.toggle("on",on);x.setAttribute("aria-pressed",String(on))});
        if(s.length===n)c.set(s.slice());else{c.set(null,true)}const o2=document.getElementById("dd-ok");if(o2)o2.disabled=s.length!==n;rd()})}},
  fx(c){const ev=c.v&&c.v.ev||{};const l=ev.log||[];if(ev.gend){c.snd("win");return}
    const sf=x=>x.t==="ch"?(x.ok?"chips":"no"):x.t==="lose"||x.t==="out"?"cardFlip":x.t==="gain"||x.t==="steal"?"chips":x.t==="blk"?"knock":"click";
    if(!l.length){c.snd("click");return}
    if(!c.screen){l.forEach((x,k)=>c.stage(k*650+80,()=>c.snd(sf(x))));return}
    // จอใหญ่: การ์ดที่เปิด (คัดค้านแล้วพูดจริง / เสียอิทธิพล) ซูมเข้ากลางจอทีละใบแล้วกลับที่นั่ง · เวลารวมพอดี revealMs ของแกนเกม · ลดการเคลื่อนไหว = ไม่ซูม
    const zm=x=>(x.t==="ch"&&x.ok)||x.t==="lose",rm=matchMedia("(prefers-reduced-motion: reduce)").matches,nz=rm?0:l.filter(zm).length,nn=l.length-nz;
    const D=nz?Math.max(700,Math.min(1300,(1200+650*Math.min(5,l.length)-300-420*nn)/nz)):0;let t=80;
    l.forEach(x=>{const z=nz>0&&zm(x);c.stage(t,()=>{const e=document.getElementById("ck-evl");if(e)e.innerHTML=ckLine(c,x);c.snd(sf(x));if(z)ckZoom(x.p,x.r,ckLine(c,x),D)});t+=z?D:420})},
  endExtra(c){const v=c.v;if(!v||!v.sip)return "";const rows=v.sips.map((n,i)=>({i,n})).filter(x=>x.n>0).sort((a,b)=>b.n-a.n);
    return rows.length?`<section class="card ck-sips"><h3>🍺 ${esc(L("sipTot"))}</h3><ul>${rows.map(x=>`<li><b>${ckNm(c,x.i)}</b><span>${esc(L("sipN",x.n))}</span></li>`).join("")}</ul><small class="muted">${esc(L("drinkOk"))}</small></section>`:""},
  rulesArt(){return `<div class="ra ck-ra">${[0,1,2,3,4].map(r=>`<div>${ckCard(r,{big:1})}</div>`).join("")}</div>`},
  I:{th:{title:"ชิงตำแหน่ง",tagline:"เกมบลัฟในราชสำนักสมมติ อ้างตำแหน่งลับ ชิงเบี้ย แฉคู่แข่ง จับคนโกหกให้ได้ ขุนนางคนสุดท้ายที่รอดได้เป็นอัครมหาเสนาบดี เล่นบนมือถือ 3–8 คน",
      pitch:["🎭 อ้างตำแหน่งอะไรก็ได้ ถึงไม่มีการ์ดจริงก็ตาม แต่โดนจับได้เมื่อไร เสียอิทธิพล","📱 การ์ดลับอยู่บนมือถือตัวเอง จอใหญ่โชว์ทั้งราชสำนัก","🔔 พระราชโองการเปลี่ยนกติกาทุกรอบ ไม่มีเกมไหนเหมือนกัน"],
      how:["ทุกคนเป็นขุนนางในอาณาจักรสมมติ ได้การ์ดตำแหน่งลับ 2 ใบ (อิทธิพล 2) และเบี้ย 2 · เสียอิทธิพลครบ 2 = ถูกปลดจากราชการ · คนสุดท้ายที่เหลือชนะ","ถึงตาเลือก 1 อย่าง: เก็บภาษี +1 · ทูลขอพระราชทาน +2 (คนที่อ้างเป็นโหรขวางได้) · ถวายฎีกาปลด จ่าย 7 ให้เป้าหมายเสียอิทธิพล (ขวางไม่ได้ · มี 10 เบี้ยต้องทำ)","หรืออ้างตำแหน่ง (จะมีจริงหรือไม่ก็ได้): คลัง +3 · สายลับ จ่าย 3 แฉให้เป้าหมายเสียอิทธิพล · โหร จั่ว 2 ใบแล้วเลือกเก็บ · ทหาร ยึดเบี้ย 2 จากเป้าหมาย","ทุกคนกด “กราบทูลคัดค้าน” ได้ภายใน 15 วินาที: ถ้าคนอ้างมีตำแหน่งจริง เปิดให้ดูแล้วสลับใบใหม่ คนคัดค้านเสียอิทธิพล · ถ้าไม่มี คนอ้างเสียอิทธิพลและแอ็กชันไม่เกิด","การขวาง: ราชครูขวางสายลับ · ทหารหรือราชครูขวางการยึดเบี้ย · โหรขวางการทูลขอ · การขวางก็โดนคัดค้านได้เหมือนกัน","พระราชโองการ (ตัวเลือก) สุ่มทุกรอบ เช่น งดคัดค้าน ฝนแล้ง ตรวจท้องพระคลัง · โหมดวงเหล้า: โกหกโดนจับหรือคัดค้านผิดจิบ 1 ถูกปลดจิบ 2 · ดื่มอย่างรับผิดชอบ น้ำเปล่าก็ได้"],
      scoreRule:"แต่ละเกม ถูกปลดคนแรกได้ 0 แต้ม คนถัดไปได้มากขึ้นทีละ 1 · ผู้ชนะได้แต้มสูงสุด +2 โบนัส · เป็นแต้ม ไม่มีเงินจริง",
      tips:["โกหกแบบมีเหตุผล: อ้างคลังตั้งแต่ต้นเกมน่าเชื่อกว่าอ้างตอนจวนตัว","จำการ์ดที่เปิดแล้ว ถ้าเปิดสายลับไป 3 ใบแล้ว ใครอ้างสายลับอีกคือโกหกแน่","อิทธิพลเหลือใบเดียว อย่าคัดค้านมั่ว พลาดครั้งเดียวถูกปลดทันที","เบี้ยใกล้ 7 เมื่อไร คนอื่นจะเริ่มเล็งคุณ รีบใช้ก่อนโดนยึด"],
      roles:["เจ้าพระยาคลัง","ขุนแผนสายลับ","พระโหราธิบดี","นายกองทหาร","พระมหาราชครู"],
      roleS:["รับเบี้ย +3","จ่าย 3 แฉ ให้เป้าหมายเสียอิทธิพล","จั่ว 2 เลือกเก็บ · ขวางการทูลขอ","ยึดเบี้ย 2 · ขวางการยึด","ขวางสายลับ · ขวางการยึด"],
      acts:[{i:"🌱",n:"เก็บภาษี",s:"+1 เบี้ย",v:"เก็บภาษีหมู่บ้าน",c:-1},{i:"🙋",n:"ทูลขอพระราชทาน",s:"+2 · โหรขวางได้",v:"ทูลขอพระราชทาน",c:-1},{i:"⚖️",n:"ถวายฎีกาปลด",s:"จ่าย 7 · ขวางไม่ได้",v:"ถวายฎีกาปลด",c:-1},
        {i:"💰",n:"เบิกท้องพระคลัง",s:"+3 เบี้ย",v:"เบิกท้องพระคลัง",c:0},{i:"🕵️",n:"ส่งสายลับแฉ",s:"จ่าย 3 · เป้าหมายเสียอิทธิพล",v:"ส่งสายลับแฉ",c:1},{i:"🔮",n:"ดูดวงเปลี่ยนไพ่",s:"จั่ว 2 เลือกเก็บ",v:"ดูดวงเปลี่ยนไพ่",c:2},{i:"⚔️",n:"ยึดเบี้ย",s:"ยึด 2 จากเป้าหมาย",v:"ยึดเบี้ย",c:3}],
      decN:["","งานพระราชพิธี","ฝนแล้ง","ตรวจท้องพระคลัง","บุญใหญ่"],decS:["","รอบนี้งดคัดค้าน คำอ้างและการขวางผ่านทันที","รอบนี้เก็บภาษีได้ 0 เบี้ย","คนที่มีเบี้ยมากที่สุดเสีย 2 เบี้ย","ทุกคนได้เบี้ย +1"],
      gamesL:"จำนวนเกม",gamesS:"เกมละราว 10–15 นาที · หลายเกมรวมแต้ม",gamesN:n=>`${n} เกม`,dcL:"พระราชโองการ",dcS:"สุ่มเหตุการณ์ทุกรอบ เล่นกี่เกมก็ไม่ซ้ำ",sipL:"โหมดวงเหล้า",sipS:"โกหกโดนจับ/คัดค้านผิด จิบ 1 · ถูกปลด จิบ 2 · ดื่มอย่างรับผิดชอบ น้ำเปล่าก็ได้",on:"เปิด",off:"ปิด",
      gameOf:(a,b)=>`เกม ${a}/${b}`,rndN:n=>`รอบ ${n}`,turnOf:n=>`ตาของ ${n}`,revealed:"เปิดแล้ว",hiddenA:"การ์ดคว่ำ",coinA:n=>`${n} เบี้ย`,
      outC:"ถูกปลด",nowC:"ถึงตา",tgC:"เป้าหมาย",blkC:"ขวาง",blkBy:n=>`${n} ขวาง`,deckN:n=>`กองการ์ด ${n} ใบ`,haveT:"มีใบนี้",mineH:"ตำแหน่งลับของคุณ (เห็นคนเดียว)",histH:"เหตุการณ์ล่าสุด",
      claimT:r=>`อ้างเป็น${r}`,noCh:r=>`ไม่มีใครคัดค้าน (${r})`,chBy:"กราบทูลคัดค้าน",chTrue:r=>`เป็น${r}จริง! คนคัดค้านเสียอิทธิพล`,chFalse:r=>`ไม่ใช่${r}! โกหกถูกจับได้`,
      blkT:r=>`ขวางโดยอ้างเป็น${r}`,stopT:"แอ็กชันถูกขวาง",loseT:r=>`เสียอิทธิพล เปิดการ์ด ${r}`,outT:"ถูกปลดจากราชการ",gainT:n=>`ได้ ${n} เบี้ย`,stealT:n=>`ยึด ${n} เบี้ยจาก`,
      hitCoup:"ถูกถวายฎีกาปลด",hitSpy:"ถูกสายลับแฉ",exT:"ดูดวงเปลี่ยนไพ่",payT:n=>`เสีย ${n} เบี้ยให้ท้องพระคลัง`,winT:"ได้เป็นอัครมหาเสนาบดี!",
      askAct:"ตาคุณ เลือกแอ็กชัน",mustCoup:"มีเบี้ย 10 ขึ้นไป ต้องถวายฎีกาปลด",roleActs:"อ้างตำแหน่ง (จะมีจริงหรือไม่ก็ได้)",pickTg:"เลือกเป้าหมาย",
      askCh:(n,r)=>`${n} อ้างเป็น${r} · จะคัดค้านไหม?`,passB:"ผ่าน",passS:"เชื่อ",chB:"กราบทูลคัดค้าน!",chS:"คิดว่าโกหก",
      askBlk:n=>`${n} เล็งคุณ · จะขวางไหม?`,askBlkAid:n=>`${n} ทูลขอพระราชทาน · จะขวางไหม?`,blkB:r=>`ขวาง (${r})`,blkS:"อ้างตำแหน่งนี้",noBlkB:"ไม่ขวาง",
      askLose:"คุณต้องเสียอิทธิพล 1 ใบ เลือกการ์ดที่จะเปิด",loseOk:"เปิดการ์ดใบนี้",askEx:n=>`เลือกเก็บ ${n} ใบ ที่เหลือคืนกอง`,exOk:"เก็บการ์ดชุดนี้",exHint:"การ์ดชุดนี้เห็นคนเดียว",
      waitAct:n=>`รอ ${n} เลือกแอ็กชัน`,waitLose:n=>`รอ ${n} เลือกการ์ดที่จะเปิด`,waitEx:n=>`รอ ${n} เลือกการ์ด`,waitBlk:"รอเป้าหมายตัดสินใจว่าจะขวางไหม",waitCh:"รอทุกคนตัดสินใจว่าจะคัดค้านไหม",youOut:"คุณถูกปลดแล้ว นั่งดูเกมต่อได้เลย",
      gameWin:n=>`${n} ได้เป็นอัครมหาเสนาบดี!`,gameEndL:"จบเกม",sipN:n=>`จิบ ${n} ครั้ง`,sipTot:"สรุปจิบทั้งเกม",drinkOk:"ดื่มอย่างรับผิดชอบ น้ำเปล่าก็ได้"},
    en:{title:"Court of Whispers",tagline:"A bluffing game set in an imaginary royal court: claim secret offices, grab cowries, expose rivals and catch the liars. The last noble standing becomes Chief Minister. 3–8 players on their own phones.",
      pitch:["🎭 Claim any office, whether you hold it or not. Get caught and you lose influence","📱 Your secret cards stay on your own phone; the big screen shows the whole court","🔔 Royal decrees change the rules every round, so no two games are alike"],
      how:["Everyone is a noble in an imaginary kingdom with 2 secret office cards (2 influence) and 2 cowries · lose both influence and you are dismissed · the last noble standing wins","On your turn pick one: Collect taxes +1 · Petition the court +2 (anyone claiming Astrologer can block) · Royal dismissal: pay 7, the target loses influence (cannot be blocked · with 10 cowries you must)","Or claim an office (true or not): Treasurer +3 · Spy: pay 3, the target loses influence · Astrologer: draw 2 and choose what to keep · General: take 2 cowries from a target","Anyone can press “Object!” within 15 seconds: if the claimer really holds the office they show it and swap it, and the objector loses influence · if not, the claimer loses influence and the action fails","Blocks: the Royal Tutor blocks the Spy · the General or Royal Tutor blocks taking cowries · the Astrologer blocks petitions · blocks can be challenged too","Royal decrees (optional) are drawn each round: no objections, drought, treasury audit… · Drinking mode: caught lying or a wrong objection = 1 sip, dismissed = 2 · drink responsibly, water is fine"],
      scoreRule:"In each game the first noble dismissed scores 0 and each later one scores 1 more · the winner scores the most +2 bonus · points only, no real money",
      tips:["Lie with a story: claiming Treasurer early is more believable than in a panic","Track revealed cards: if all 3 Spies are face up, the next Spy claim is a lie","Down to one card? Don't object lightly, one mistake and you're out","Nearing 7 cowries makes you a target: spend them before someone seizes them"],
      roles:["Treasurer","Spy","Astrologer","General","Royal Tutor"],
      roleS:["Take 3 cowries","Pay 3, target loses influence","Draw 2, keep the best · blocks petitions","Take 2 cowries · blocks taking","Blocks the Spy · blocks taking"],
      acts:[{i:"🌱",n:"Collect taxes",s:"+1 cowrie",v:"collects taxes",c:-1},{i:"🙋",n:"Petition the court",s:"+2 · Astrologer can block",v:"petitions the court",c:-1},{i:"⚖️",n:"Royal dismissal",s:"Pay 7 · can't be blocked",v:"files a royal dismissal",c:-1},
        {i:"💰",n:"Draw on the treasury",s:"+3 cowries",v:"draws on the treasury",c:0},{i:"🕵️",n:"Send the spy",s:"Pay 3 · target loses influence",v:"sends the spy",c:1},{i:"🔮",n:"Read the stars",s:"Draw 2, keep the best",v:"reads the stars",c:2},{i:"⚔️",n:"Seize cowries",s:"Take 2 from a target",v:"seizes cowries",c:3}],
      decN:["","Royal ceremony","Drought","Treasury audit","Great merit"],decS:["","No objections this round: claims and blocks go through","Collecting taxes gives 0 this round","The richest noble loses 2 cowries","Everyone gets +1 cowrie"],
      gamesL:"Games",gamesS:"About 10–15 minutes per game · points add up over several games",gamesN:n=>`${n} game${n>1?"s":""}`,dcL:"Royal decrees",dcS:"A random event every round so every game plays differently",sipL:"Drinking mode",sipS:"Caught lying / wrong objection: 1 sip · dismissed: 2 · drink responsibly, water is fine",on:"On",off:"Off",
      gameOf:(a,b)=>`Game ${a}/${b}`,rndN:n=>`Round ${n}`,turnOf:n=>`${n}'s turn`,revealed:"revealed",hiddenA:"face-down card",coinA:n=>`${n} cowries`,
      outC:"Dismissed",nowC:"Turn",tgC:"Target",blkC:"Blocks",blkBy:n=>`${n} blocks`,deckN:n=>`${n} cards in the deck`,haveT:"You hold it",mineH:"Your secret offices (only you see them)",histH:"Recent events",
      claimT:r=>`claims ${r}`,noCh:r=>`No objection (${r})`,chBy:"objects",chTrue:r=>`really is the ${r}! The objector loses influence`,chFalse:r=>`is not the ${r}! Caught lying`,
      blkT:r=>`blocks, claiming ${r}`,stopT:"The action is blocked",loseT:r=>`loses influence, reveals ${r}`,outT:"is dismissed from court",gainT:n=>`gains ${n} cowrie${n===1?"":"s"}`,stealT:n=>`takes ${n} from`,
      hitCoup:"is hit by a royal dismissal",hitSpy:"is exposed by the spy",exT:"reads the stars",payT:n=>`pays ${n} to the treasury`,winT:"becomes Chief Minister!",
      askAct:"Your turn: choose an action",mustCoup:"10 or more cowries: you must file a royal dismissal",roleActs:"Claim an office (true or not)",pickTg:"Choose a target",
      askCh:(n,r)=>`${n} claims ${r} · object?`,passB:"Pass",passS:"I believe it",chB:"Object!",chS:"I think it's a lie",
      askBlk:n=>`${n} is targeting you · block?`,askBlkAid:n=>`${n} petitions the court · block?`,blkB:r=>`Block (${r})`,blkS:"Claim this office",noBlkB:"Don't block",
      askLose:"You must lose 1 influence: choose a card to reveal",loseOk:"Reveal this card",askEx:n=>`Keep ${n} card${n>1?"s":""}, the rest go back`,exOk:"Keep these cards",exHint:"Only you can see these cards",
      waitAct:n=>`Waiting for ${n} to act`,waitLose:n=>`Waiting for ${n} to reveal a card`,waitEx:n=>`Waiting for ${n} to choose`,waitBlk:"Waiting for the target to decide whether to block",waitCh:"Waiting for everyone to decide whether to object",youOut:"You're dismissed. Stick around and watch",
      gameWin:n=>`${n} becomes Chief Minister!`,gameEndL:"Game over",sipN:n=>`${n} sip${n===1?"":"s"}`,sipTot:"Sips this game",drinkOk:"Drink responsibly, water is fine"}}};
