// ป๊อกเด้ง (POK DENG) · หน้าตาเกม = โมดูล GM ของเปลือก pr_shell.js
const PD_SY={S:"♠",H:"♥",D:"♦",C:"♣"};
const pdImg=c=>"__PCCARDS__"+c+".webp?v=__PCV__";
const pdAlt=c=>c==="back"?L("backA"):c.slice(0,-1)+PD_SY[c.slice(-1)];
const pdCard=(c,cls)=>`<span class="pd-c${cls?" "+cls:""}"><img src="${pdImg(c)}" alt="${esc(pdAlt(c))}" width="100" height="140" decoding="async"></span>`;
const pdCards=(h,o={})=>`<span class="pd-cs${o.big?" big n"+h.length:""}">${h.map((c,k)=>pdCard(c,o.nw&&k===2?"new":"")).join("")}</span>`;
// เปิดไพ่ลุ้น: หลังไพ่พลิกออกทีละใบตามเวลา --d (มิลลิวินาที) แล้วหน้าไพ่หมุนเข้า · g = ระยะห่างระหว่างใบ
const pdFlip=(h,d,g=260)=>`<span class="pd-cs fl n${h.length}">${h.map((c,k)=>`<span class="pd-c pd-fl" style="--d:${d+k*g}ms"><img src="${pdImg(c)}" alt="${esc(pdAlt(c))}" width="100" height="140" decoding="async"><img class="bk" src="${pdImg("back")}" alt="" width="100" height="140" decoding="async"></span>`).join("")}</span>`;
// ลำดับรอบวง: เจ้ามือก่อน แล้ววนตามที่นั่ง (d+1, d+2 …) · ใช้ทั้งจอใหญ่/มือถือ/เสียง ให้เปิดไพ่ตรงกัน
const pdOrd=(d,N)=>[d,...Array.from({length:N-1},(_,j)=>(d+1+j)%N)];
// จอใหญ่: ตำแหน่งที่นั่งลูกขา (x%, y% ของโต๊ะ) ตามจำนวนลูกขา 1–8 · เจ้ามืออยู่บนกลาง · ไล่จากซ้ายบน ลงล่าง ไปขวา
const PD_SEAT=[[],[[50,84]],[[28,82],[72,82]],[[12,58],[50,84],[88,58]],[[11,50],[34,84],[66,84],[89,50]],[[10,44],[24,82],[50,85],[76,82],[90,44]],[[9,42],[15,76],[38,85],[62,85],[85,76],[91,42]],[[9,40],[10,72],[30,85],[50,85],[70,85],[90,72],[91,40]],[[9,37],[9,66],[26,85],[42,85],[58,85],[74,85],[91,66],[91,37]]];
// เวลาเปิดไพ่ของคนที่ j ในลำดับ (เจ้ามือ j=0) · คนละ 1.8 วิ (ซูมเข้า-พลิก-ค้าง-กลับที่นั่ง)
const pdT=j=>500+1800*j;
const pdBacks=n=>`<span class="pd-cs">${Array.from({length:n},()=>pdCard("back")).join("")}</span>`;
// ชื่อมือ เช่น "ป๊อก 9 · 2 เด้ง"
const pdHN=e=>e?(e.t==="pok"?L("pokN",e.p):e.t==="pt"?L("ptN",e.p):L("hn")[e.t])+(e.x>1?" · "+L("dengN",e.x):""):"";
const pdSgn=n=>n>0?"+"+fmt(n):n<0?"−"+fmt(-n):"0";
const GM={key:"pd",hideBoard:c=>c.ph==="reveal"&&!(c.v&&c.v.ev&&c.v.ev.k==="show"),   // แต้มเปลี่ยนเฉพาะตอนเปิดไพ่จบตา: ไม่ต้องโชว์อันดับตอนเลือก/จั่ว
solo:true,slug:"/games/pok-deng",icon:"🃏",make:makePDCore,scrBoard:"reveal",cardFocus:true,optsDef:{laps:2,sip:false,dm:"rotate"},
  optsHTML(o){return `<div class="row2"><span>${esc(L("dmL"))}</span><div class="pd-seg" role="radiogroup" aria-label="${esc(L("dmL"))}">${["rotate","fixed"].map(s=>`<button type="button" role="radio" data-dm="${s}" aria-checked="${(o.dm||"rotate")===s}">${esc(L("dm_"+s))}</button>`).join("")}</div></div><small class="muted">${esc(L("dmS_"+(o.dm||"rotate")))}</small>
    <div class="row2"><span>${esc(L("lapsL"))}</span><div class="dd-step"><button type="button" data-st="-1" aria-label="−">−</button><b id="o-lp">${o.laps||2}</b><button type="button" data-st="1" aria-label="+">+</button></div></div><small class="muted">${esc(L("lapsS"))}</small>
    <div class="row2"><span>${esc(L("sipL"))}</span><div class="pd-seg" role="radiogroup" aria-label="${esc(L("sipL"))}">${[0,1].map(s=>`<button type="button" role="radio" data-sp="${s}" aria-checked="${!!o.sip===!!s}">${esc(L(s?"on":"off"))}</button>`).join("")}</div></div><small class="muted">${esc(L("sipS"))}</small>`},
  optsBind(el,o,save){el.querySelectorAll("[data-st]").forEach(b=>b.onclick=()=>{o.laps=Math.max(1,Math.min(5,(o.laps||2)+ +b.dataset.st));el.querySelector("#o-lp").textContent=o.laps;save();Sound.play("click")});
    el.querySelectorAll("[data-sp]").forEach(b=>b.onclick=()=>{o.sip=b.dataset.sp==="1";el.querySelectorAll("[data-sp]").forEach(x=>x.setAttribute("aria-checked",String(x===b)));save();Sound.play("click")});
    el.querySelectorAll("[data-dm]").forEach(b=>b.onclick=()=>{o.dm=b.dataset.dm;el.querySelectorAll("[data-dm]").forEach(x=>x.setAttribute("aria-checked",String(x===b)));const s=b.closest(".row2").nextElementSibling;if(s)s.textContent=L("dmS_"+o.dm);save();Sound.play("click")})},
  optsRead:o=>({laps:o.laps||2,sip:!!o.sip,dm:o.dm==="fixed"?"fixed":"rotate"}),
  optsLine:(o,L)=>(o.dm==="fixed"?"👑 "+L("dm_fixed")+" · ":"")+L("lapsN",o.laps)+(o.sip?" · 🍺 "+L("sipL"):""),
  label(c){const v=c.v;if(!v)return "";if(v.ph==="pick"&&c.ph!=="reveal")return "👑 "+L("pickH");const ev=v.ev||{},sh=c.ph==="reveal"&&ev.k==="show",r=sh?ev.r:v.r,d=sh?ev.d:v.d;return L("roundOf",Math.min(r+1,v.rounds),v.rounds)+" · 👑 "+(c.names[d]||"?")},
  okLabel:c=>c.v&&c.v.ph==="pick"?L("pickOk"):c.sel===1?L("drawOk"):c.sel===0?L("stayOk"):L("confirm"),
  waitLabel:c=>GM.wait(c),
  wait(c){const v=c.v;if(!v||c.i<0)return L("notYourTurn");if(v.open&&v.open[c.i])return L("pokWait");if(v.ph==="draw"&&c.i===v.d)return L("dealerWait");if(v.ph==="dealer")return L("waitDealer",c.names[v.d]||"?");return L("notYourTurn")},
  // โต๊ะ: ทุกคน (เจ้ามือก่อน) · ไพ่ที่ยังคว่ำแสดงเป็นหลังไพ่
  table(c){const v=c.v,N=v.N,ord=pdOrd(v.d,N);
    return `<ul class="pd-table">${ord.map(k=>{const op=v.open&&v.open[k],st=op?`🎉 ${esc(pdHN(v.ov[k]))}`:k===v.d?"":v.drew&&v.drew[k]?`🃏 ${esc(L("drewT"))}`:v.ph==="dealer"?`✋ ${esc(L("stayT"))}`:"";
      return `<li class="${k===v.d?"dl":""}${k===c.i?" me":""}${op?" pok":""}"><div class="nm"><b>${esc(c.names[k]||"?")}</b>${k===v.d?`<span class="chip pd-dch">👑 ${esc(L("dealer"))}</span>`:""}</div>${op?pdCards(v.open[k]):pdBacks(v.cnt?v.cnt[k]:2)}<small class="st">${st}</small><small class="sc">${pdSgn(v.sc[k])}</small></li>`}).join("")}</ul>`},
  mine(c){const v=c.v;if(c.i<0||!v.hand)return "";const me=c.i===v.d;
    return `<section class="card pd-mine${me?" dl":""}"><div class="between"><b>${me?"👑 "+esc(L("youDealer")):"🂠 "+esc(L("yourHand"))}</b><span class="chip pd-pt">${esc(pdHN(v.me))}</span></div>${pdCards(v.hand,{big:1,nw:1})}</section>`},
  render(c){const v=c.v;if(!v)return "";const ev=v.ev||{},nm=i=>c.names[i]||"?";
    // เจ้ามือประจำ: โหวตเลือกก่อนแจกไพ่ตาแรก
    if(c.ph==="reveal"&&ev.k==="pick")return `<div class="pd-big win"><b>👑 ${esc(L("pickDone",nm(ev.d)))}</b><span>${esc(ev.tie?L("pickTie"):L("pickVotes",ev.tally[ev.d]))}</span></div>`;
    if(v.ph==="pick"){const sel=c.locked?c.mine:c.sel,dis=!c.myTurn||c.locked;
      return `<p class="dd-ins">👑 ${esc(L("pickAsk"))}</p><div class="pd-ch pd-pick" id="pd-ch" role="radiogroup" aria-label="${esc(L("pickH"))}">${c.names.map((n,k)=>`<button type="button" role="radio" class="pd-b" data-k="${k}" aria-checked="${sel===k}"${dis?" disabled":""}><i aria-hidden="true">👑</i><b>${esc(n||"?")}</b>${k===c.i?`<small>${esc(L("pickMe"))}</small>`:""}</button>`).join("")}</div>`}
    // จอใหญ่ = โต๊ะไพ่ (ไม่ใช่ช่วงโหวตเจ้ามือ)
    if(c.screen)return GM.tv(c);
    if(c.ph==="reveal"&&ev.k==="show"){const d=ev.d,ord=pdOrd(d,ev.hands.length);
      const me=c.i>=0?ev.delta[c.i]:null,dly=k=>pdT(ord.indexOf(k));
      const top=me==null?"":`<div class="pd-big pd-late ${me>0?"win":me<0?"lose":"tie"}" style="--d:${dly(c.i)+900}ms"><b>${me>0?"🎉 "+esc(L("youWin")):me<0?"😵 "+esc(L("youLose")):"🤝 "+esc(L("youTie"))}</b><span>${esc(L("ptsN",pdSgn(me)))}</span>${ev.sip&&ev.sip[c.i]?`<small>🍺 ${esc(L("sipN",ev.sip[c.i]))}</small>`:""}</div>`;
      return `<p class="dd-ins">🃏 ${esc(ev.dpok?L("dealerPok",nm(d)):L("showH"))}</p>${top}<ol class="pd-res">${ord.map(k=>{const r=ev.res[k],e=ev.hv[k];
        const out=k===d?`<span class="pd-out dl">👑 ${esc(L("dealer"))}</span>`:`<span class="pd-out ${r.w>0?"win":r.w<0?"lose":"tie"}">${r.w>0?"✅ "+esc(L("win")):r.w<0?"❌ "+esc(L("lose")):"➖ "+esc(L("tie"))}${r.x>1?" ×"+r.x:""}</span>`;
        return `<li class="${k===c.i?"me":""}${k===d?" dl":""}" style="--d:${dly(k)}ms"><b class="nm">${esc(nm(k))}</b>${pdFlip(ev.hands[k],dly(k))}<span class="hn">${esc(pdHN(e))}</span>${out}<b class="dt">${pdSgn(ev.delta[k])}</b>${ev.sip&&ev.sip[k]?`<small class="sp">🍺 ${esc(L("sipN",ev.sip[k]))}</small>`:""}</li>`}).join("")}</ol>`}
    // ระหว่างตา (เดิน + เฉลยการจั่ว): โครงคงที่ (UX_PLAY 3) ไพ่ของเรา (โฟกัส สูงคงที่) → บรรทัดสถานะ → แถวปุ่ม [จั่ว][อยู่][ยืนยัน] → โต๊ะ
    // ไม่ใช่ตาเรา/ช่วงเฉลย = ปุ่มหาย แต่แถวยังจองที่ (ช่องแถบยืนยันของเปลือกโชว์ข้อความรอ)
    const flow=(st,acts,me)=>`${GM.mine(c)}<p class="pr-status${me?" me":""}" role="status">${st||"&nbsp;"}</p><div class="pr-acts pd-acts">${acts}<div id="pr-dock-slot"></div></div>${GM.table(c)}`;
    if(c.ph==="reveal"&&ev.k==="draw"){const n=ev.drew.filter(Boolean).length;
      return flow(`🃏 ${esc(L("drawDone",n))}${c.i>=0&&ev.auto&&ev.auto.includes(c.i)?` · ${esc(L("autoT"))}`:""}`,"")}
    if(c.ph==="reveal")return flow("","");
    if(c.myTurn){const sel=c.locked?c.mine:c.sel,dis=c.locked;
      return flow(esc(v.ph==="dealer"?L("askDealer",v.drew.filter(Boolean).length):L("askDraw")),`<div class="pd-ch" id="pd-ch" role="radiogroup" aria-label="${esc(L("askDraw"))}">${[1,0].map(k=>`<button type="button" role="radio" class="pd-b${k?" dr":" sy"}" data-k="${k}" aria-checked="${sel===k}" aria-label="${esc(L(k?"drawB":"stayB")+" · "+L(k?"drawS":"stayS"))}"${dis?" disabled":""}><i aria-hidden="true">${k?"🂠":"✋"}</i><b>${esc(L(k?"drawB":"stayB"))}</b></button>`).join("")}</div>`,true)}
    return flow(c.i>=0?esc(v.ph==="dealer"?L("tvDealer",nm(v.d)):L("tvDraw")):"","")},
  // จอใหญ่ = โต๊ะไพ่: เจ้ามือบนกลาง (ไพ่ใหญ่) · ลูกขานั่งรอบโต๊ะเป็นป้ายเล็ก + หลังไพ่ · กลางโต๊ะมีแค่บรรทัดเหตุการณ์ล่าสุด
  // เปิดไพ่: มือของแต่ละคนซูมมากลางจอ (สูงราวครึ่งจอ) ทีละคน แล้วเลื่อนกลับที่นั่ง · ลดการเคลื่อนไหว = ไม่ซูม แสดงเลย
  tv(c){const v=c.v,ev=v.ev||{},sh=c.ph==="reveal"&&ev.k==="show",N=sh?ev.hands.length:v.N,d=sh?ev.d:v.d,ord=pdOrd(d,N),pos=PD_SEAT[N-1]||PD_SEAT[8];
    const nm=k=>esc(c.names[k]||"?"),P=k=>k===d?[50,0]:pos[ord.indexOf(k)-1],T=k=>pdT(ord.indexOf(k));
    const res=k=>{const r=ev.res[k],w=k===d?Math.sign(ev.delta[k]):r.w;return `<b class="sc ${w>0?"win":w<0?"lose":"tie"} pd-late" style="--d:${T(k)+1700}ms">${w>0?"✅":w<0?"❌":"➖"} ${pdSgn(ev.delta[k])}${ev.sip&&ev.sip[k]?` · 🍺${ev.sip[k]}`:""}</b>`};
    const stat=k=>{const op=v.open&&v.open[k];if(op)return `🎉 ${esc(pdHN(v.ov[k]))}`;if(v.drew&&v.drew[k])return `🃏 ${esc(L("drewT"))}`;
      if(c.ph==="move"&&(v.ph==="draw"?k!==d:k===d))return `<i class="w">⏳ ${esc(L("thinkT"))}</i><i class="y">✓ ${esc(L("readyT"))}</i>`;return k!==d&&v.ph==="dealer"?`✋ ${esc(L("stayT"))}`:""};
    const seat=k=>{const [x,y]=P(k),dl=k===d,cls=`pd-st${dl?" dl":""}${!sh&&v.open&&v.open[k]?" pok":""}`,lab=`<b class="nm">${dl?"👑 ":""}${nm(k)}</b>`;
      if(sh)return `<li class="${cls}" style="--x:${x};--y:${y}">${lab}${res(k)}${pdFlip(ev.hands[k],T(k)+1650,60)}<span class="st pd-late" style="--d:${T(k)+1700}ms">${esc(pdHN(ev.hv[k]))}</span></li>`;
      return `<li class="${cls}" data-i="${k}" style="--x:${x};--y:${y}">${lab}<b class="sc">${pdSgn(v.sc[k])}</b>${v.open&&v.open[k]?pdCards(v.open[k]):pdBacks(v.cnt?v.cnt[k]:2)}<span class="st">${stat(k)}</span></li>`};
    const zm=k=>{const [x,y]=k===d?[50,14]:P(k),t=T(k),r=ev.res[k];
      return `<div class="pd-zm${k===d?" dl":""}" style="--x:${x};--y:${y};--d:${t}ms" aria-hidden="true"><b class="nm">${k===d?"👑 ":""}${nm(k)}</b>${pdFlip(ev.hands[k],t+150,140)}<span class="pd-late" style="--d:${t+850}ms"><b class="hn">${esc(pdHN(ev.hv[k]))}</b>${k===d?"":`<span class="pd-out ${r.w>0?"win":r.w<0?"lose":"tie"}">${r.w>0?"✅ "+esc(L("win")):r.w<0?"❌ "+esc(L("lose")):"➖ "+esc(L("tie"))} ${pdSgn(ev.delta[k])}</span>`}</span></div>`};
    const nmR=k=>c.names[k]||"?",line=sh?(ev.dpok?L("dealerPok",nmR(d)):L("showH")):c.ph==="reveal"&&ev.k==="draw"?L("drawDone",ev.drew.filter(Boolean).length):v.ph==="dealer"?L("tvDealer",nmR(d)):L("tvDraw");
    return `<div class="pd-tv${sh?" sh":""}"><div class="pd-felt" aria-hidden="true"></div><ul class="pd-seats" aria-label="${esc(L("seatsA"))}">${ord.map(seat).join("")}</ul><div class="pd-mid">${sh?"":`<span class="pd-deck" aria-hidden="true">${pdCard("back")}${pdCard("back")}${pdCard("back")}</span>`}<p class="pd-ev" aria-live="polite">${sh?"🃏 ":""}${esc(line)}</p></div>${sh?ord.map(zm).join(""):""}</div>`},
  // จอใหญ่: ป้ายที่นั่งขึ้น "เลือกแล้ว" เมื่อคนนั้นส่งคำตอบ (ไม่บอกว่าเลือกอะไร)
  update(c){if(!c.screen||c.ph!=="move")return;const m=new Set(c.st.moved||[]);document.querySelectorAll(".pd-st[data-i]").forEach(e=>e.classList.toggle("ok",m.has(+e.dataset.i)))},
  bind(c){const ch=document.getElementById("pd-ch");if(ch)ch.querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>{if(b.disabled)return;c.set(+b.dataset.k);ch.querySelectorAll("[data-k]").forEach(x=>x.setAttribute("aria-checked",String(x===b)));const ok=document.getElementById("dd-ok");if(ok)ok.textContent=GM.okLabel({sel:+b.dataset.k,v:c.v})})},
  fx(c){const ev=c.v&&c.v.ev||{};
    if(ev.k==="draw"){let n=0;(ev.drew||[]).forEach(x=>{if(x)c.stage(150+180*n++,()=>c.snd("cardDeal"))});if(!n)c.snd("knock");return}
    if(ev.k!=="show"){c.snd("click");return}
    // จังหวะเสียงพลิกไพ่ให้ตรงภาพ: จอใหญ่พลิกในกล่องซูม (เริ่ม +150 ห่าง 140) · มือถือ (ห่าง 260)
    const ord=pdOrd(ev.d,ev.hands.length),z=c.screen;c.snd("cardShuffle");
    ord.forEach((k,j)=>ev.hands[k].forEach((_,m)=>c.stage(pdT(j)+(z?150+m*140:m*260)+230,()=>c.snd("cardFlip"))));
    if(c.i>=0){const x=ev.delta[c.i];c.stage(pdT(ord.indexOf(c.i))+900,()=>c.snd(x>0?"chips":x<0?"no":"click"))}},

  endExtra(c){const v=c.v;if(!v||!v.sip)return "";const rows=v.sips.map((n,i)=>({i,n})).filter(x=>x.n>0).sort((a,b)=>b.n-a.n);
    return rows.length?`<section class="card pd-sips"><h3>🍺 ${esc(L("sipTot"))}</h3><ul>${rows.map(x=>`<li><b>${esc(c.names[x.i]||"?")}</b><span>${esc(L("sipN",x.n))}</span></li>`).join("")}</ul><small class="muted">${esc(L("drinkOk"))}</small></section>`:""},
  rulesArt(){return `<div class="ra pd-ra"><div><span class="pd-cs">${pdCard("9S")}${pdCard("KH")}</span><small>${esc(L("pokN",9))}</small></div><div><span class="pd-cs">${pdCard("4H")}${pdCard("4D")}</span><small>${esc(L("pokN",8))} · ${esc(L("dengN",2))}</small></div><div><span class="pd-cs">${pdCard("2C")}${pdCard("6C")}${pdCard("9C")}</span><small>${esc(L("ptN",7))} · ${esc(L("dengN",3))}</small></div></div>`},
  I:{th:{title:"ป๊อกเด้ง",tagline:"ป๊อกเด้งวงปาร์ตี้ ผลัดกันเป็นเจ้ามือ ดูไพ่บนมือถือตัวเอง เล่นเอาแต้ม ไม่มีเงินจริง เล่นได้ 2–9 คน",
      pitch:["📱 ทุกคนดูไพ่บนมือถือตัวเอง ไม่ต้องมีสำรับจริง","👑 ผลัดกันเป็นเจ้ามือ ทุกคนได้ลุ้นเท่ากัน","🍺 เปิดโหมดวงเหล้าได้ ใครแพ้จิบ"],
      how:["ทุกตาผลัดกันเป็นเจ้ามือ (เจ้ามือก็เป็นผู้เล่น) แจกคนละ 2 ใบ ไพ่ในมือเห็นแค่ตัวเอง","แต้ม = หลักหน่วยของผลรวม (A = 1 · 10 J Q K = 0) · 2 ใบได้ 8 หรือ 9 คือ ป๊อก เปิดทันทีและไม่จั่ว · เจ้ามือป๊อก เปิดไพ่ทั้งวงเลย","คนที่ไม่ป๊อกเลือกพร้อมกันว่าจะจั่วใบที่ 3 ไหม (40 วินาที) แล้วเจ้ามือดูว่าใครจั่วบ้างก่อนตัดสินใจ","เปิดไพ่เทียบกับเจ้ามือทีละคน: ป๊อก > ตอง > สเตรทฟลัช > เรียง > เซียน (J Q K 3 ใบ) > แต้ม · เรียงนับ A-2-3 ถึง Q-K-A","เด้ง (ตัวคูณ): 2 ใบดอกเดียวกันหรือคู่ = 2 เด้ง · 3 ใบดอกเดียวกัน = 3 เด้ง · เรียง/เซียน = 3 เด้ง · ตอง/สเตรทฟลัช = 5 เด้ง","โหมดวงเหล้า (ตัวเลือก): คนแพ้จิบตามจำนวนเด้ง ไม่เกิน 5 ครั้งต่อตา · ดื่มอย่างรับผิดชอบ น้ำเปล่าก็ได้"],
      scoreRule:"ชนะเจ้ามือได้แต้ม × เด้งของตัวเอง · แพ้เสียแต้ม × เด้งของเจ้ามือ · แต้มเท่ากันเสมอ ไม่เสีย · เป็นแต้ม ไม่มีเงินจริง",
      tips:["แต้ม 0–3 จั่วเลย · 6 ขึ้นไปอยู่ดีกว่า · 4–5 วัดดวง","เป็นเจ้ามือ ดูก่อนว่าลูกขาจั่วกี่คน ถ้ามีคนอยู่เยอะ ไพ่เขาอาจดี","ไพ่ดอกเดียวกันได้เด้ง ชนะทีได้แต้มคูณ","ไม่เลือกทันเวลา ระบบจั่วให้เมื่อแต้ม 3 ลงมา นอกนั้นอยู่"],
      lapsL:"จำนวนรอบ",lapsS:"1 รอบ = จำนวนตาเท่ากับจำนวนคนในวง (เจ้ามือวน: ทุกคนได้เป็นเจ้ามือคนละ 1 ตา) · ตาละราว 1–2 นาที",lapsN:n=>`${n} รอบ`,
      dmL:"เจ้ามือ",dm_rotate:"วนกันเป็น",dm_fixed:"เจ้ามือประจำ",dmS_rotate:"เปลี่ยนเจ้ามือทุกตา วนไปตามวง",dmS_fixed:"ก่อนตาแรกทุกคนโหวตเลือกเจ้ามือ คนที่ได้เสียงมากสุดเป็นเจ้ามือตลอดเกม",
      pickH:"เลือกเจ้ามือประจำ",pickAsk:"โหวตว่าใครจะเป็นเจ้ามือตลอดเกม (เลือกตัวเองได้)",pickMe:"คุณ",pickOk:"โหวตคนนี้",pickDone:n=>`${n} เป็นเจ้ามือประจำ`,pickVotes:n=>`ได้ ${n} เสียง`,pickTie:"โหวตเท่ากัน ระบบสุ่มจากคนที่เสมอ",sipL:"โหมดวงเหล้า",sipS:"คนแพ้จิบตามจำนวนเด้ง · ดื่มอย่างรับผิดชอบ น้ำเปล่าก็ได้",on:"เปิด",off:"ปิด",
      roundOf:(a,b)=>`ตา ${a}/${b}`,dealer:"เจ้ามือ",backA:"หลังไพ่",pokN:p=>`ป๊อก ${p}`,ptN:p=>`${p} แต้ม`,dengN:x=>`${x} เด้ง`,hn:{tong:"ตอง",sf:"สเตรทฟลัช",st:"เรียง",sian:"เซียน"},
      drewT:"จั่ว",stayT:"อยู่",thinkT:"กำลังคิด",readyT:"เลือกแล้ว",seatsA:"ผู้เล่นรอบโต๊ะ",youDealer:"คุณเป็นเจ้ามือ",yourHand:"ไพ่ของคุณ",askDraw:"จะจั่วใบที่ 3 ไหม?",askDealer:n=>`ลูกขาจั่ว ${n} คน · เจ้ามือจะจั่วไหม?`,
      drawB:"จั่ว",drawS:"ขอไพ่ใบที่ 3",stayB:"อยู่",stayS:"ไม่จั่ว ใช้ 2 ใบ",drawOk:"จั่วใบที่ 3",stayOk:"อยู่ ไม่จั่ว",
      pokWait:"ป๊อก! รอเปิดไพ่",dealerWait:"คุณเป็นเจ้ามือ รอลูกขาตัดสินใจก่อน",waitDealer:n=>`รอเจ้ามือ (${n}) ตัดสินใจ`,tvDraw:"ลูกขากำลังตัดสินใจว่าจะจั่วไหม",tvDealer:n=>`รอเจ้ามือ ${n} ตัดสินใจ`,
      drawDone:n=>`ลูกขาจั่ว ${n} คน · ถึงตาเจ้ามือ`,autoT:"หมดเวลา ระบบเลือกให้ (จั่วเมื่อแต้ม 3 ลงมา)",showH:"เปิดไพ่!",dealerPok:n=>`เจ้ามือ ${n} ป๊อก! เปิดไพ่ทั้งวง`,
      youWin:"คุณชนะ",youLose:"คุณแพ้",youTie:"เสมอ",ptsN:s=>`${s} แต้ม`,win:"ชนะ",lose:"แพ้",tie:"เสมอ",sipN:n=>`จิบ ${n} ครั้ง`,sipTot:"สรุปจิบทั้งเกม",drinkOk:"ดื่มอย่างรับผิดชอบ น้ำเปล่าก็ได้"},
    en:{title:"Pok Deng",tagline:"Thailand's favourite party card game: take turns as the dealer, check your cards on your own phone, play for points. 2–9 players.",
      pitch:["📱 Everyone sees their cards on their own phone, no deck needed","👑 The dealer rotates, so everyone gets a turn","🍺 Optional drinking mode: losers take sips"],
      how:["Each hand the dealer rotates (the dealer is a player too). Everyone gets 2 cards that only they can see","Points = last digit of the total (A = 1 · 10 J Q K = 0) · 8 or 9 with 2 cards is a Pok: shown at once, no drawing · if the dealer has Pok, everyone shows right away","Everyone without Pok decides at the same time whether to draw a 3rd card (40 seconds), then the dealer sees who drew and decides","Each player is compared with the dealer: Pok > three of a kind > straight flush > straight > three faces (J Q K) > points · straights run from A-2-3 up to Q-K-A","Deng (multiplier): 2 cards of one suit or a pair = 2 deng · 3 of one suit = 3 deng · straight / three faces = 3 deng · three of a kind / straight flush = 5 deng","Drinking mode (optional): losers sip once per deng, up to 5 per hand · drink responsibly, water is fine"],
      scoreRule:"Beat the dealer: win points × your deng · lose: pay points × the dealer's deng · equal points tie · points only, no real money",
      tips:["0–3 points: draw · 6 or more: stay · 4–5 is a gamble","As dealer, check how many drew: lots of players staying may mean strong hands","Matching suits give deng, so a win pays more","No choice in time? You draw on 3 or less, otherwise you stay"],
      lapsL:"Laps",lapsS:"1 lap = as many hands as players (rotating dealer: everyone deals once) · about 1–2 minutes a hand",lapsN:n=>`${n} lap${n>1?"s":""}`,
      dmL:"Dealer",dm_rotate:"Rotate",dm_fixed:"Fixed dealer",dmS_rotate:"The dealer changes every hand, around the circle",dmS_fixed:"Before the first hand everyone votes; the most-voted player deals the whole game",
      pickH:"Choose the dealer",pickAsk:"Vote for who deals the whole game (you can pick yourself)",pickMe:"You",pickOk:"Vote for this player",pickDone:n=>`${n} is the dealer`,pickVotes:n=>`${n} vote${n===1?"":"s"}`,pickTie:"Tied vote, picked at random among the tied players",sipL:"Drinking mode",sipS:"Losers sip once per deng · drink responsibly, water is fine",on:"On",off:"Off",
      roundOf:(a,b)=>`Hand ${a}/${b}`,dealer:"Dealer",backA:"card back",pokN:p=>`Pok ${p}`,ptN:p=>`${p} point${p===1?"":"s"}`,dengN:x=>`${x} deng`,hn:{tong:"Three of a kind",sf:"Straight flush",st:"Straight",sian:"Three faces"},
      drewT:"drew",stayT:"stayed",thinkT:"thinking",readyT:"ready",seatsA:"Players at the table",youDealer:"You're the dealer",yourHand:"Your cards",askDraw:"Draw a 3rd card?",askDealer:n=>`${n} player${n===1?"":"s"} drew · does the dealer draw?`,
      drawB:"Draw",drawS:"Take a 3rd card",stayB:"Stay",stayS:"Keep your 2 cards",drawOk:"Draw a 3rd card",stayOk:"Stay",
      pokWait:"Pok! Waiting for the showdown",dealerWait:"You're the dealer: wait for the players first",waitDealer:n=>`Waiting for the dealer (${n})`,tvDraw:"Players are deciding whether to draw",tvDealer:n=>`Waiting for the dealer, ${n}`,
      drawDone:n=>`${n} player${n===1?"":"s"} drew · dealer's turn`,autoT:"Time ran out: chosen for you (draw on 3 or less)",showH:"Showdown!",dealerPok:n=>`Dealer ${n} has Pok! Everyone shows`,
      youWin:"You win",youLose:"You lose",youTie:"Tie",ptsN:s=>`${s} pts`,win:"Win",lose:"Lose",tie:"Tie",sipN:n=>`${n} sip${n===1?"":"s"}`,sipTot:"Sips this game",drinkOk:"Drink responsibly, water is fine"}}};
