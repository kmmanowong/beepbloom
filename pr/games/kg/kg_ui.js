// ร้านข้าวแกงเปิดใหม่ (CURRY SHOP) · หน้าตาเกม = โมดูล GM ของเปลือก pr_shell.js
const KG_E=["🍚","🟢","🟤","🟠","🔴","🍳","🌶️","🥬","🧋"];
const kgName=t=>L("cards")[t];
const kgCard=(t,o={})=>`<${o.btn?"button type=\"button\" role=\"radio\"":"span"} class="kg-card t${t}${o.cls?" "+o.cls:""}"${o.btn?` data-k="${o.k}" aria-checked="${o.sel===o.k}"${o.dis?" disabled":""}`:""} title="${esc(kgName(t))}"><i aria-hidden="true">${KG_E[t]}</i><small>${esc(kgName(t))}</small></${o.btn?"button":"span"}>`;
// เมนู: ออเดอร์ 0–3 ของรอบ แล้วตามด้วยเมนูพื้นฐาน 5 แบบ (ลำดับเดียวกับ kg_core)
function kgMenu(v){const G0=GM._g||(GM._g=makeKGCore());return v.orders.map(o=>({c:o.c,v:o.v})).concat(G0.BASE.map(([c,p])=>({c,v:p,base:1})))}
function kgOrders(v,used){const cnt={};(used||[]).forEach(k=>{cnt[k]=(cnt[k]||0)+1});
  return `<div class="kg-orders">${v.orders.map((o,k)=>`<div class="kg-ord${cnt[k]?" on":""}"><span class="c">${o.c.map(t=>`<i title="${esc(kgName(t))}">${KG_E[t]}</i>`).join("+")}</span><b>${o.v}</b>${cnt[k]?`<em>×${cnt[k]}</em>`:""}</div>`).join("")}</div><p class="kg-base small muted">${esc(L("baseMenu"))}</p>`}
function kgUseLine(v,b){if(!b||!b.use.length)return esc(L("noneYet"));const M=kgMenu(v),c={};b.use.forEach(k=>{c[k]=(c[k]||0)+1});return Object.entries(c).map(([k,n])=>`${M[k].c.map(t=>KG_E[t]).join("")} ${n>1?"×"+n+" ":""}<b>+${M[k].v*n}</b>`).join(" · ")}
const GM={key:"kg",slug:"/games/curry-shop",icon:"🍛",make:makeKGCore,optsDef:{rounds:3},
  optsHTML(o){return `<div class="row2"><span>${esc(L("roundsL"))}</span><div class="dd-step"><button type="button" data-st="-1" aria-label="−">−</button><b id="o-rd">${o.rounds}</b><button type="button" data-st="1" aria-label="+">+</button></div></div><small class="muted">${esc(L("roundsS"))}</small>`},
  optsBind(el,o,save){el.querySelectorAll("[data-st]").forEach(b=>b.onclick=()=>{o.rounds=Math.max(1,Math.min(3,(o.rounds||3)+ +b.dataset.st));el.querySelector("#o-rd").textContent=o.rounds;save();Sound.play("click")})},
  optsRead:o=>({rounds:o.rounds||3}),
  optsLine:(o,L)=>L("roundsN",o.rounds),
  label(c){const v=c.v;if(!v)return "";const r=c.ph==="reveal"&&v.ev&&v.ev.end?v.ev.r:v.r;return L("roundOf",Math.min(r+1,v.rounds),v.rounds)},
  okLabel:()=>L("keep"),
  render(c){const v=c.v;if(!v)return "";const ev=v.ev||{};
    if(c.ph==="reveal"&&ev.end){const ov={orders:ev.orders.map(k=>{const O=(GM._g||(GM._g=makeKGCore())).ORD[k];return {k,c:O[0],v:O[1]}})};
      const rows=ev.end.map((b,i)=>({i,b})).sort((a,b)=>b.b.pts-a.b.pts);
      return `<p class="dd-ins">🧾 ${esc(L("roundEnd",ev.r+1))}</p>${kgOrders(ov)}<ol class="kg-res">${rows.map(({i,b})=>`<li class="${i===c.i?"me":""}"><b class="nm">${esc(c.names[i]||"?")}</b><span class="tr">${ev.picked[i].map(t=>KG_E[t]).join("")}</span><span class="use">${kgUseLine(ov,b)}</span><b class="p">+${b.pts}</b></li>`).join("")}</ol>`}
    if(c.ph==="reveal"){const t=c.i>=0?ev.pick[c.i]:null;return `${kgOrders(v)}<p class="dd-ins">${t!=null?`${esc(L("youKept"))} ${kgCard(t,{cls:"new"})}`:esc(L("allPicked"))}</p>${c.i>=0&&ev.auto&&ev.auto.includes(c.i)?`<p class="small muted" style="text-align:center">${esc(L("autoPick"))}</p>`:""}${GM.trays(c)}`}
    const dis=!c.myTurn||c.locked,sel=c.locked?c.mine:c.sel;
    const hand=v.hand?`<h3 class="kg-h">${esc(L("handH",v.hand.length))}</h3><div class="kg-hand" id="kg-ch" role="radiogroup" aria-label="${esc(L("handH",v.hand.length))}">${v.hand.map((t,k)=>kgCard(t,{btn:1,k,sel,dis})).join("")}</div>`:"";
    const mine=c.i>=0?`<section class="card kg-tray"><div class="between"><b>🏪 ${esc(L("myShop"))}</b><span class="chip">${esc(L("projected",v.best?v.best.pts:0))}</span></div><div class="kg-row">${v.picked[c.i].map(t=>kgCard(t)).join("")||`<small class="muted">${esc(L("emptyShop"))}</small>`}</div><small class="muted">${kgUseLine(v,v.best)}</small></section>`:"";
    return `${kgOrders(v,v.best&&v.best.use)}${hand}${mine}${c.screen?GM.trays(c):""}`},
  trays(c){const v=c.v;return `<div class="kg-trays">${v.picked.map((p,i)=>`<div class="kg-mini${i===c.i?" me":""}"><b>${esc(c.names[i]||"?")}</b><span>${p.map(t=>KG_E[t]).join("")||"·"}</span><small>${fmt(v.tot[i])}</small></div>`).join("")}</div>`},
  bind(c){const ch=document.getElementById("kg-ch");if(ch)ch.querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>{if(b.disabled)return;c.set(+b.dataset.k);ch.querySelectorAll("[data-k]").forEach(x=>x.setAttribute("aria-checked",String(x===b)))})},
  fx(c){const ev=c.v&&c.v.ev||{};c.snd(ev.end?"sting":"click");if(ev.end&&c.i>=0)c.stage(800,()=>c.snd("ok"))},
  rulesArt(){return `<div class="ra kg-ra"><div class="kg-ord on"><span class="c"><i>🍚</i>+<i>🟢</i>+<i>🍳</i></span><b>8</b></div><div class="kg-ord"><span class="c"><i>🧋</i>+<i>🧋</i></span><b>4</b></div></div>`},
  I:{th:{title:"ร้านข้าวแกงเปิดใหม่",tagline:"เกมการ์ดปาร์ตี้ เก็บเมนูทีละใบแล้วส่งต่อ จัดร้านให้ตรงออเดอร์ลูกค้า เล่นบนมือถือ 2–8 คน",
      pitch:["📱 ทุกคนใช้มือถือตัวเอง การ์ดในมือเป็นความลับ","🖥️ จอใหญ่โชว์ออเดอร์และหน้าร้านของทุกคน","🧠 เกมละราว 10 นาที ได้วางแผนแย่งเมนู"],
      how:["ทุกรอบได้การ์ดเมนูในมือ และมีออเดอร์ลูกค้า 4 ใบให้ทุกคนเห็น","ทุกตาเลือกเก็บ 1 ใบพร้อมกัน แล้วการ์ดที่เหลือส่งให้คนถัดไป จนมือหมด","จบรอบ ระบบจับการ์ดที่เก็บไว้มาเสิร์ฟออเดอร์ให้ได้แต้มมากที่สุดอัตโนมัติ","ข้าว + แกงใดก็ได้ = 3 แต้มเสมอ · ชาเย็นแก้วเดียว = 1 แต้ม"],
      scoreRule:"คะแนน = แต้มจากออเดอร์ที่เสิร์ฟได้ทุกรอบรวมกัน (การ์ดแต่ละใบใช้ได้ครั้งเดียว · ออเดอร์เดิมเสิร์ฟซ้ำได้)",
      tips:["ดูออเดอร์ก่อนเลือก เก็บให้ครบชุดได้แต้มเยอะ","ข้าวสวยใช้ได้แทบทุกเมนู แต่อย่าเก็บจนล้น","สังเกตว่าคนถัดไปรอเมนูอะไร แล้วตัดหน้าเก็บไว้ก่อน","เลือกไม่ทัน ระบบเลือกใบที่ดีที่สุดให้"],
      roundsL:"จำนวนรอบ",roundsS:"รอบละราว 3 นาที",roundsN:n=>`${n} รอบ`,roundOf:(a,b)=>`รอบ ${a}/${b}`,
      cards:["ข้าวสวย","แกงเขียวหวาน","มัสมั่น","แกงส้ม","พะแนง","ไข่ดาว","น้ำพริก","ผักลวก","ชาเย็น"],
      baseMenu:"เมนูพื้นฐาน: ข้าว + แกงใดก็ได้ = 3 · ชาเย็น 1 แก้ว = 1",noneYet:"ยังเสิร์ฟอะไรไม่ได้",keep:"เก็บใบนี้",handH:n=>`การ์ดในมือ (${n})`,
      myShop:"หน้าร้านของฉัน",projected:n=>`ตอนนี้ได้ ${n} แต้ม`,emptyShop:"ยังไม่มีเมนู",youKept:"คุณเก็บ",allPicked:"ทุกคนเลือกครบแล้ว",autoPick:"หมดเวลา ระบบเลือกใบที่ดีที่สุดให้",roundEnd:r=>`ปิดร้านรอบ ${r} · สรุปยอดขาย`},
    en:{title:"Curry Shop",tagline:"A party card game: keep one dish at a time, pass the rest on, and fill customer orders. 2–8 players on their own phones.",
      pitch:["📱 Everyone uses their own phone, hands stay secret","🖥️ The big screen shows the orders and everyone's shop","🧠 About 10 minutes a game, with real strategy to plan"],
      how:["Each round you get a hand of dish cards, and 4 customer orders are shown to everyone","Each turn everyone keeps one card at the same time and passes the rest to the next player, until the hands run out","At the end of the round your kept cards are matched to orders for the most points automatically","Rice + any curry always scores 3 · a single Thai iced tea scores 1"],
      scoreRule:"Score = points from the orders you fill, added up over all rounds (each card used once · an order can be filled more than once)",
      tips:["Read the orders before picking: full combos score big","Rice fits almost everything, but don't hoard it","Notice what the next player is after and grab it first","No pick in time? The best card is picked for you"],
      roundsL:"Rounds",roundsS:"About 3 minutes per round",roundsN:n=>`${n} rounds`,roundOf:(a,b)=>`Round ${a}/${b}`,
      cards:["rice","green curry","massaman","sour curry","panang","fried egg","chili dip","blanched veg","Thai tea"],
      baseMenu:"Basics: rice + any curry = 3 · one Thai tea = 1",noneYet:"Nothing to serve yet",keep:"Keep this card",handH:n=>`Your hand (${n})`,
      myShop:"My shop",projected:n=>`${n} pts so far`,emptyShop:"No dishes yet",youKept:"You kept",allPicked:"Everyone picked",autoPick:"Time's up, the best card was picked for you",roundEnd:r=>`Round ${r} closed · sales summary`}}};
