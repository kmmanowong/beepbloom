// BEEPBLOOM BINGO (บิงโกปาร์ตี้) · หน้าตาเกม = โมดูล GM ของเปลือก pr_shell.js · ภาพอยู่ที่ __PRART__ (tiles/balls = สไปรต์ 15×5 · เลข n อยู่ช่อง n-1)
const BN_L="BINGO";
const bnLet=n=>BN_L[Math.floor((n-1)/15)]||"";
const bnPos=n=>`--x:${(n-1)%15};--y:${Math.floor((n-1)/15)}`;
const bnBall=(n,cls)=>n?`<span class="bn-ball${cls?" "+cls:""}" style="${bnPos(n)}" role="img" aria-label="${bnLet(n)} ${n}"></span>`:"";
// สีเหรียญประทับของผู้เล่น (0 ไลม์ · 1 ฟ้า · 2 ม่วง) เก็บในเครื่อง · เปลี่ยนได้ตลอดเกม (มีผลเฉพาะหน้าจอตัวเอง)
const bnChip=()=>{const v=+store.get("bnChip",0);return v>=0&&v<=2?v:0};
const bnChipsHTML=()=>`<div class="bn-chips" role="radiogroup" aria-label="${esc(L("chipL"))}"><small>${esc(L("chipL"))}</small>${[0,1,2].map(i=>`<button type="button" role="radio" class="bn-chipb" data-chip="${i}" style="--chip:${i}" aria-checked="${bnChip()===i}" aria-label="${esc(L("chipN")[i])}"><i aria-hidden="true"></i></button>`).join("")}</div>`;
// การ์ด 5×5 · mk = บิตมาสก์ช่องที่ประทับแล้ว · hot = ช่องที่แตะได้ตอนนี้ · ln = เส้นที่ BINGO (ไฮไลต์) · tag = ป้าย "ใบที่ n"
function bnCard(cd,mk,o={}){const ln=o.ln!=null&&o.ln>=0?makeBNCore().LINES[o.ln]:0;
  return `<div class="bn-card${o.cls?" "+o.cls:""}" style="--chip:${bnChip()}">${o.tag?`<small class="bn-tag">${esc(o.tag)}</small>`:""}<div class="bn-head">${[...BN_L].map(x=>`<b>${x}</b>`).join("")}</div><div class="bn-grid">${cd.map((n,k)=>{const on=mk&(1<<k),hot=o.hot===k,win=ln&(1<<k);
    const cls=["bn-cell",n?"":"free",on?"on":"",hot?"hot":"",win?"win":""].filter(Boolean).join(" ");
    return n?`<button type="button" class="${cls}" data-k="${k}" style="${bnPos(n)}" aria-label="${bnLet(n)} ${n}${on?" ✓":""}"${hot?"":" tabindex=\"-1\""}><i aria-hidden="true"></i></button>`:`<span class="${cls}" role="img" aria-label="FREE"><i aria-hidden="true"></i></span>`}).join("")}</div></div>`}
// กระดานเลข 1–75 (จอใหญ่)
function bnBoard(called,cur){const s=new Set(called);return `<div class="bn-board">${[...BN_L].map((x,r)=>`<div class="bn-brow"><b>${x}</b>${Array.from({length:15},(_,k)=>{const n=r*15+k+1;return `<span class="${n===cur?"cur":s.has(n)?"on":""}">${n}</span>`}).join("")}</div>`).join("")}</div>`}
const bnSpin=()=>`<div class="bn-drop" aria-hidden="true"><span class="bn-spin"></span></div>`;
// เครื่องหมุนบิงโกบนจอใหญ่: หมุนตอนออกลูก (สไปรต์ 24 เฟรม) · นิ่งระหว่างรอ · ลูกที่ออกกลิ้งออกมาข้างเครื่อง
const bnMachine=(cur,spin,still)=>`<div class="bn-mach${spin?" spin":""}"><span class="bn-spin" aria-hidden="true"></span>${cur&&!still?`<div class="bn-out">${bnBall(cur,"big"+(spin?" bn-pop":""))}<b class="bn-call${spin?" bn-pop":""}">${bnLet(cur)} ${cur}</b></div>`:""}</div>`;
const GM={key:"bn",slug:"/games/bingo-party",icon:"🎱",make:makeBNCore,optsDef:{rounds:3,cm:"same",cards:1},
  optsHTML(o){const st=(id,v)=>`<div class="dd-step"><button type="button" data-st="${id}" data-d="-1" aria-label="−">−</button><b id="o-${id}">${v}</b><button type="button" data-st="${id}" data-d="1" aria-label="+">+</button></div>`;
    return `<div class="row2"><span>${esc(L("roundsL"))}</span>${st("rounds",o.rounds||3)}</div><small class="muted">${esc(L("roundsS"))}</small>
      <div class="row2"><span>${esc(L("cmL"))}</span><div class="bn-seg" role="radiogroup">${["same","each"].map(m=>`<button type="button" role="radio" data-cm="${m}" aria-checked="${(o.cm||"same")===m}">${esc(L("cm_"+m))}</button>`).join("")}</div></div>
      <div class="row2" id="o-cardsrow"${(o.cm||"same")==="each"?" hidden":""}><span>${esc(L("cardsL"))}</span>${st("cards",o.cards||1)}</div><small class="muted" id="o-cmS">${esc(L((o.cm||"same")==="each"?"cmS_each":"cmS_same"))}</small>`},
  optsBind(el,o,save){const lim={rounds:[1,5],cards:[1,5]};
    el.querySelectorAll("[data-st]").forEach(b=>b.onclick=()=>{const k=b.dataset.st;o[k]=Math.max(lim[k][0],Math.min(lim[k][1],(o[k]||(k==="rounds"?3:1))+ +b.dataset.d));el.querySelector("#o-"+k).textContent=o[k];save();Sound.play("click")});
    el.querySelectorAll("[data-cm]").forEach(b=>b.onclick=()=>{o.cm=b.dataset.cm;el.querySelectorAll("[data-cm]").forEach(x=>x.setAttribute("aria-checked",String(x===b)));
      el.querySelector("#o-cardsrow").hidden=o.cm==="each";el.querySelector("#o-cmS").textContent=L(o.cm==="each"?"cmS_each":"cmS_same");save();Sound.play("click")})},
  optsRead:o=>({rounds:o.rounds||3,cm:o.cm==="each"?"each":"same",cards:o.cards||1}),
  optsLine:(o,L)=>L("roundsN",o.rounds)+" · "+(o.cm==="each"?L("cm_each"):L("cardsN",o.cards||1)),
  label(c){const v=c.v;if(!v)return "";const ev=v.ev||{};if(v.pick||ev.picked&&c.ph==="reveal")return L("pickH");
    const r=c.ph==="reveal"&&(ev.win||ev.dry)?ev.r:v.r;return L("roundOf",Math.min(r+1,v.R),v.R)+(c.ph==="reveal"&&(ev.win||ev.dry)?"":" · "+L("ballN",v.called.length))},
  confirm:()=>false,   // แตะแล้วส่งทันที
  waitLabel:c=>c.v&&c.v.pick?L("pickWait"):c.v&&c.v.me&&!c.v.me.has?L("noNum"):L("notYourTurn"),
  // อันดับ/คะแนนรวม (จอใหญ่ + มือถือ) ซ่อนระหว่างเล่น ไม่ให้รู้ว่าใครใกล้ BINGO · โชว์ตอนจบรอบ (เฉลย BINGO / ลูกหมด)
  hideBoard(c){const ev=c.v&&c.v.ev||{};return !(c.ph==="reveal"&&(ev.win||ev.dry))},
  render(c){const v=c.v;if(!v)return "";const ev=v.ev||{},nm=i=>c.names[i]||"?",me=v.me;
    // ----- เลือกจำนวนการ์ด (โหมด แต่ละคนเลือกเอง) -----
    if(v.pick){if(c.screen)return `<div class="bn-scr bn-pickscr">${bnMachine(0,false,true)}<div class="bn-msg"><b>🃏 ${esc(L("pickH"))}</b><small>${esc(L("pickScr"))}</small></div></div>`;
      if(c.myTurn&&!c.locked)return `<div class="bn-pick"><h3>${esc(L("pickQ"))}</h3><p class="muted small">${esc(L("pickS"))}</p><div class="bn-pickb">${[1,2,3,4,5].map(n=>`<button type="button" class="btn" data-pick="${n}">${n}<small>${esc(L("cardU"))}</small></button>`).join("")}</div></div>`;
      return `<div class="bn-msg"><b>🃏 ${c.locked?esc(L("pickedN",c.mine)):esc(L("pickWait"))}</b><small>${esc(L("pickWait"))}</small></div>`}
    if(c.ph==="reveal"&&ev.picked){const list=ev.picked.map((n,i)=>`<li${i===c.i?' class="me"':""}><span>${esc(nm(i))}</span><b>${esc(L("cardsN",n))}</b></li>`).join("");
      return `<div class="bn-bingo"><h2 class="bn-sub">🃏 ${esc(L("pickDone"))}</h2>${c.screen?`<ul class="bn-nclist">${list}</ul>`:me?`<section class="card dd-mine good"><small>${esc(L("youPlay"))}</small><b class="pts">${esc(L("cardsN",me.nc))}</b></section>`:""}</div>`}
    // ----- BINGO! -----
    if(c.ph==="reveal"&&ev.win){const w=ev.win,mine=c.i>=0&&w.some(x=>x.i===c.i),show=w.slice(0,c.screen?3:1);
      return `<div class="bn-bingo"><h2 class="bn-shout">BINGO!</h2><p class="bn-who">${w.map(x=>`<span${x.i===c.i?' class="me"':""}>${esc(nm(x.i))}</span>`).join("")}<b>+${ev.gain}</b></p>
        <div class="bn-wins">${show.map(x=>`<figure>${bnCard(x.card,x.mk,{ln:x.line,cls:"bn-mini"})}<figcaption>${esc(nm(x.i))}${v.nc&&v.nc[x.i]>1?" · "+esc(L("cardOf",x.c+1)):""}</figcaption></figure>`).join("")}</div>
        ${mine?`<section class="card dd-mine good"><small>${esc(L("youBingo"))}</small><b class="pts">+${ev.gain}</b></section>`:""}
        ${ev.newRound?`<p class="bn-next">${esc(L("newCards"))}</p>`:""}</div>`}
    if(c.ph==="reveal"&&ev.dry)return `<div class="bn-msg"><b>🫙 ${esc(L("dryH"))}</b><small>${esc(ev.newRound?L("newCards"):L("roundEnd"))}</small></div>`;
    // ----- ระหว่างออกลูก -----
    const reveal=c.ph==="reveal",cur=v.cur,lastFive=v.called.slice(-6,-1).reverse();
    const nHold=(ev.daubed||[]).length+(ev.auto||[]).length,autoMe=reveal&&c.i>=0&&(ev.auto||[]).includes(c.i);
    const none=reveal&&v.noone?`<p class="bn-none" role="status">😶 ${esc(L("noneH",bnLet(cur)+" "+cur))}<small>${esc(L("noneS"))}</small></p>`:"";
    const res=reveal&&ev.ball?`<p class="bn-res">${bnBall(ev.ball,"xs")} ${esc(nHold?L("heldN",nHold):L("nobodyHad"))}${autoMe?` · <em>${esc(L("autoMe"))}</em>`:""}</p>`:"";
    if(c.screen)return `<div class="bn-scr"><div class="bn-scr-l">${bnMachine(cur,reveal)}${none}<div class="bn-last">${lastFive.map(n=>bnBall(n,"sm")).join("")}</div>${res}</div><div class="bn-scr-r">${bnBoard(v.called,cur)}</div></div>`;
    const ball=`<div class="bn-now">${reveal?bnSpin():""}${bnBall(cur,reveal?"big bn-pop":"big")}<b class="bn-call${reveal?" bn-pop":""}">${bnLet(cur)} ${cur}</b></div>`;
    if(!me||!me.cards)return `${ball}<div class="bn-last">${lastFive.map(n=>bnBall(n,"sm")).join("")}</div>${res}${bnBoard(v.called,cur)}`;
    const can=c.myTurn&&!c.locked&&!reveal,done=c.locked&&c.mine===1,multi=me.cards.length>1;
    const nOn=me.cards.filter(cd=>cd.indexOf(cur)>=0).length;
    const tip=reveal?"":can?`<button type="button" class="btn xl block bn-daub" id="bn-daub">🪙 ${esc(L("daubBtn",bnLet(cur)+" "+cur,nOn))}</button><p class="bn-tip go">${esc(L("autoTip"))}</p>`:done?`<p class="bn-tip ok">✅ ${esc(L("stamped"))}</p>`:`<p class="bn-tip">${esc(L("noNum"))}</p>`;
    const cards=me.cards.map((cd,ci)=>{const k=cd.indexOf(cur),mk=me.mks[ci]|(done&&k>=0?1<<k:0);return bnCard(cd,mk,{hot:can?k:-1,cls:can&&k>=0?"live":"",tag:multi?L("cardOf",ci+1):""})}).join("");
    // แถวสถานะช่องเดียวสูงคงที่ (UX_PLAY): ไม่มีใครมีเลข / ผลลูกนี้ / ปุ่มวางเหรียญ / ประทับแล้ว · บัตรไม่เลื่อนทุกลูก
    return `<div class="bn-play${multi?" multi":""}">${ball}<div class="bn-stat">${none}${res}${tip}</div><div class="bn-cards n${me.cards.length}">${cards}</div>
      <div class="bn-me"><span><small>${esc(L("ptsL"))}</small><b>${fmt(me.pts)}</b></span><span><small>BINGO</small><b>${me.bingos}</b></span>${multi?`<span><small>${esc(L("cardsL"))}</small><b>${me.nc}</b></span>`:""}${me.reach?`<span class="hot"><b>🔥 ${esc(L("oneMore"))}</b></span>`:""}</div>
      ${bnChipsHTML()}<div class="bn-last">${lastFive.map(n=>bnBall(n,"sm")).join("")}</div></div>`},
  // สรุปท้ายเกม: แต่ละคนเล่นกี่ใบ
  endExtra(c){const v=c.v;if(!v||!v.nc)return "";const same=v.nc.every(n=>n===v.nc[0]);
    return `<section class="card bn-endnc"><h3>🃏 ${esc(L("ncH"))}</h3>${same?`<p>${esc(L("ncSame",v.nc[0]))}</p>`:`<ul class="bn-nclist">${v.nc.map((n,i)=>`<li${i===c.i?' class="me"':""}><span>${esc(c.names[i]||"?")}</span><b>${esc(L("cardsN",n))}</b></li>`).join("")}</ul>`}</section>`},
  bind(c){document.querySelectorAll(".bn-chipb[data-chip]").forEach(b=>b.onclick=()=>{const i=+b.dataset.chip;store.set("bnChip",i);
      document.querySelectorAll(".bn-card").forEach(x=>x.style.setProperty("--chip",i));document.querySelectorAll(".bn-chipb").forEach(x=>x.setAttribute("aria-checked",String(+x.dataset.chip===i)));c.sound("pick")});
    document.querySelectorAll("[data-pick]").forEach(b=>b.onclick=()=>{document.querySelectorAll("[data-pick]").forEach(x=>x.disabled=true);c.submit(+b.dataset.pick)});
    // แตะช่องที่เรืองแสง (ใบไหนก็ได้) หรือปุ่มวางเหรียญ = ประทับเลขนี้ทุกใบ
    const daub=()=>{c.sound("daub");document.querySelectorAll(".bn-card.live .bn-cell.hot").forEach(x=>x.classList.add("on"));document.querySelectorAll(".bn-card .bn-cell,#bn-daub").forEach(x=>x.disabled=true);c.submit(1)};
    const db=document.getElementById("bn-daub");if(db)db.onclick=daub;
    document.querySelectorAll(".bn-card.live .bn-cell[data-k]").forEach(b=>b.onclick=()=>{if(!b.classList.contains("hot")){b.classList.remove("nope");void b.offsetWidth;b.classList.add("nope");c.sound("no");return}daub()})},
  fx(c){const ev=c.v&&c.v.ev||{};if(ev.picked){c.snd("cardShuffle");return}if(ev.win){c.snd("win");return}if(ev.dry){c.snd("no");return}
    c.snd("cageSpin",0,1.35);c.stage(1380,()=>c.snd("ballDrop"));c.stage(1900,()=>{if(c.v.me&&c.v.me.has)c.snd("go")})},

  rulesArt(){const cd=[3,18,33,47,62,7,21,39,52,70,11,27,0,58,66,1,16,44,49,74,14,30,41,55,61];return `<div class="bn-rart">${bnCard(cd,(1<<12)|(1<<10)|(1<<11)|(1<<13)|(1<<14)|(1<<2)|(1<<20),{ln:4,cls:"bn-mini"})}${bnBall(52,"big")}</div>`},
  I:{th:{title:"บิงโกปาร์ตี้",tagline:"บิงโกวงใหญ่บนมือถือ จอใหญ่หมุนเครื่องออกลูก ทุกคนถือการ์ดคนละ 1–5 ใบ ใครครบแถวก่อนคว้า BINGO! เล่นพร้อมกัน 2–40 คน",
      pitch:["📱 ทุกคนใช้มือถือตัวเอง ไม่ต้องสมัคร","🖥️ เปิดจอใหญ่ หมุนเครื่องบิงโกลุ้นพร้อมกันทั้งห้อง","🃏 คนละ 1–5 ใบ จะให้เท่ากันหรือเลือกเองก็ได้"],
      how:["ทุกคนได้การ์ดบิงโก 5×5 คนละ 1–5 ใบ ช่องกลางฟรี (คนคุมตั้งให้ทุกคนเท่ากัน หรือให้แต่ละคนเลือกเอง)","จอใหญ่หมุนเครื่องออกลูกบอลทีละลูก B·I·N·G·O","มีเลขที่ออก แตะวางเหรียญได้เลย ถ้าไม่ทันหรือคนคุมกดข้าม ระบบวางเหรียญให้อัตโนมัติ ไม่มีพลาดเลข","ครบ 5 ช่องเป็นแถว คอลัมน์ หรือแนวทแยง ใบไหนก็ได้ = BINGO! จบรอบแล้วแจกการ์ดใหม่"],
      scoreRule:"ทุกช่องที่ได้ +10 (นับทุกใบ) · BINGO +100 · BINGO คนเดียว +50 · คะแนนรวมทุกรอบ",
      tips:["แตะช่องที่เรืองแสงใบไหนก็ได้ หรือกดปุ่มวางเหรียญ ระบบวางให้ทุกใบที่มีเลขนี้","อันดับเฉลยตอนจบรอบ ระหว่างเล่นไม่มีใครรู้ว่าใครเกือบ BINGO แล้ว","เปลี่ยนสีเหรียญของตัวเองได้ใต้การ์ด","เผลอปิดหน้าไป เปิดลิงก์ห้องเดิมได้เลย แต้มไม่หาย"],
      roundsL:"จำนวนรอบ",roundsS:"รอบละราว 4–8 นาที",roundsN:n=>`${n} รอบ`,roundOf:(a,b)=>`รอบ ${a}/${b}`,ballN:n=>`ลูกที่ ${n}`,
      cmL:"จำนวนการ์ด",cm_same:"ทุกคนเท่ากัน",cm_each:"แต่ละคนเลือกเอง",cmS_same:"ทุกคนได้การ์ดจำนวนเท่ากัน",cmS_each:"ตอนเริ่มเกม แต่ละคนเลือกเองว่าจะเล่นกี่ใบ (สูงสุด 5 ใบ)",cardsL:"การ์ดต่อคน",cardsN:n=>`${n} ใบ`,cardU:"ใบ",cardOf:n=>`ใบที่ ${n}`,
      pickH:"เลือกจำนวนการ์ด",pickQ:"จะเล่นกี่ใบ?",pickS:"ยิ่งหลายใบ ยิ่งมีลุ้น BINGO · เลือกได้ 1–5 ใบ (เลือกไม่ทัน = ใช้ค่าตั้งต้น)",pickWait:"รอทุกคนเลือกจำนวนการ์ด",pickedN:n=>`คุณเลือก ${n} ใบ`,
      pickScr:"ทุกคนกำลังเลือกจำนวนการ์ดบนมือถือ",pickDone:"แจกการ์ดแล้ว เริ่มหมุน!",youPlay:"คุณเล่น",
      noNum:"การ์ดคุณไม่มีเลขนี้ รอลุ้นลูกหน้า",daubBtn:(x,n)=>n>1?`วางเหรียญ ${x} (${n} ใบ)`:`วางเหรียญ ${x}`,autoTip:"กดไม่ทันไม่เป็นไร หมดเวลาระบบวางให้เอง",stamped:"วางเหรียญแล้ว!",
      ptsL:"แต้ม",chipL:"สีเหรียญของฉัน",chipN:["ไลม์","ฟ้า","ม่วง"],oneMore:"อีกช่องเดียว!",
      heldN:n=>`มีเลขนี้ ${n} คน`,nobodyHad:"ไม่มีใครมีเลขนี้",autoMe:"ระบบวางเหรียญให้คุณแล้ว",youBingo:"คุณได้ BINGO!",
      newCards:"แจกการ์ดใหม่แล้ว รอคนคุมห้องเริ่มรอบต่อไป",noneH:x=>`ไม่มีใครมีเลข ${x}`,noneS:"กำลังหมุนลูกต่อไป",roundEnd:"จบรอบ",dryH:"ลูกหมดเครื่อง รอบนี้ไม่มีใคร BINGO",
      ncH:"จำนวนการ์ดที่เล่น",ncSame:n=>`ทุกคนเล่นคนละ ${n} ใบ`},
    en:{title:"Bingo Party",tagline:"Big-room bingo on your phones: the big screen spins the cage, everyone plays 1–5 cards, and the first to finish a line gets BINGO! 2–40 players.",
      pitch:["📱 Everyone uses their own phone, no sign-up","🖥️ Spin the bingo cage on the big screen together","🃏 1–5 cards each: same for all, or everyone picks"],
      how:["Everyone gets 1–5 cards of their own (5×5, free centre). The host sets the same number for all, or lets each player choose","The big screen spins the cage and calls one ball at a time","Have the number? Tap to place your chip. Too slow, or the host skips? It's placed for you, no number is ever missed","Five in a row, column or diagonal on any card = BINGO! The round ends and new cards are dealt"],
      scoreRule:"Every square you get +10 (on every card) · BINGO +100 · solo BINGO +50 · scores add up across rounds",
      tips:["Tap any glowing square or the chip button to mark every card with that number","Rankings stay hidden until the round ends, so nobody knows who's close to BINGO","Change your own chip colour under your card","Closed the page by accident? Reopen the room link, your points are safe"],
      roundsL:"Rounds",roundsS:"About 4–8 minutes per round",roundsN:n=>`${n} rounds`,roundOf:(a,b)=>`Round ${a}/${b}`,ballN:n=>`Ball ${n}`,
      cmL:"Cards",cm_same:"Same for all",cm_each:"Each player picks",cmS_same:"Everyone gets the same number of cards",cmS_each:"At the start, each player chooses how many cards to play (up to 5)",cardsL:"Cards each",cardsN:n=>n===1?"1 card":`${n} cards`,cardU:"cards",cardOf:n=>`Card ${n}`,
      pickH:"Choose your cards",pickQ:"How many cards?",pickS:"More cards, more shots at BINGO · pick 1–5 (no pick in time = the default)",pickWait:"Waiting for everyone to pick their cards",pickedN:n=>`You picked ${n}`,
      pickScr:"Players are choosing how many cards to play on their phones",pickDone:"Cards dealt, let's spin!",youPlay:"You're playing",
      noNum:"Not on your cards. Next ball coming up",daubBtn:(x,n)=>n>1?`Place chip ${x} (${n} cards)`:`Place chip ${x}`,autoTip:"Too slow? No worries, it's placed for you when time's up",stamped:"Chip placed!",
      ptsL:"Points",chipL:"My chip colour",chipN:["Lime","Blue","Purple"],oneMore:"One to go!",
      heldN:n=>`${n} had this number`,nobodyHad:"Nobody had this one",autoMe:"Your chip was placed for you",youBingo:"You got BINGO!",
      newCards:"New cards dealt. Waiting for the host to start the next round",noneH:x=>`Nobody has ${x}`,noneS:"Spinning the next ball…",roundEnd:"Round over",dryH:"The cage is empty, no BINGO this round",
      ncH:"Cards played",ncSame:n=>`Everyone played ${n===1?"1 card":n+" cards"}`}}};
