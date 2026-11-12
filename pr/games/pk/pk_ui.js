// โป๊กเกอร์ (TEXAS HOLD'EM) · หน้าตาเกม = โมดูล GM ของเปลือก pr_shell.js
const PK_SU={C:"♣",D:"♦",H:"♥",S:"♠"};
const pkG=()=>GM._g||(GM._g=makePKCore());
const pkTxt=cd=>cd==="back"?L("backA"):cd.slice(0,-1)+PK_SU[cd.slice(-1)];
const pkCard=(cd,cls="")=>`<span class="pk-c${cls?" "+cls:""}"><img src="__PCCARDS__${cd}.webp?v=__PCV__" alt="${esc(pkTxt(cd))}" width="100" height="140" decoding="async" draggable="false"></span>`;
// ชื่อมือ: ไทยแสดงคู่ภาษาอังกฤษด้วย (ฟลัช · Flush)
const PK_HN_EN=["High card","One pair","Two pair","Three of a kind","Straight","Flush","Full house","Four of a kind","Straight flush","Royal flush"];
const pkHN=cat=>{const t=L("hn")[cat];return t===PK_HN_EN[cat]?t:`${t} · ${PK_HN_EN[cat]}`};
const pkSgn=n=>n>0?"+"+fmt(n):n<0?"−"+fmt(-n):"0";
const pkAct=(a,to)=>a==="f"?L("aF"):a==="k"?L("aK"):a==="c"?L("aC",fmt(to)):a==="b"?L("aB",fmt(to)):a==="r"?L("aR",fmt(to)):a==="a"?L("aA",fmt(to)):"";
// สถานะแถบเดิมพันของตานี้ (ผูกกับเลขสเต็ป)
function pkSel(c){const n=c.st.n,o=c.v.opt;if(!GM._s||GM._s.n!==n)GM._s={n,to:o&&o.canRaise?o.minTo:0};return GM._s}
function pkBoard(cards,big){const b=cards||[];return `<div class="pk-board${big?" big":""}" role="group" aria-label="${esc(L("boardA",b.length))}">${[0,1,2,3,4].map(k=>b[k]?pkCard(b[k],"bd"):`<span class="pk-c slot" aria-hidden="true"></span>`).join("")}</div>`}
function pkPots(v){const ps=v.pots||[],cur=v.bet?v.bet.reduce((s,x)=>s+x,0):0;
  const rows=ps.map((p,k)=>`<span class="pk-pot${k?" side":""}">${k?esc(L("sideN",k)):esc(L("mainP"))} <b>${fmt(p.amt)}</b></span>`).join("");
  return `<div class="pk-pots">${rows||`<span class="pk-pot">${esc(L("mainP"))} <b>0</b></span>`}${cur?`<span class="pk-pot bets">${esc(L("betsIn"))} <b>${fmt(cur)}</b></span>`:""}</div>`}
function pkNote(c){const v=c.v,ev=v.ev||{},nm=i=>c.names[i]||"?";if(ev.end||ev.intro||ev.p==null||ev.p<0)return "";
  const st=ev.st?` · ${esc(L("streetN")[ev.st])}`:"";return `<p class="pk-note" aria-live="polite">${ev.auto?"⏰ ":""}<b>${esc(nm(ev.p))}</b> ${esc(pkAct(ev.a,ev.to))}${st}</p>`}
function pkSeats(c){const v=c.v;
  return `<ol class="pk-seats">${c.names.map((n,i)=>{const out=!v.inH||!v.inH[i],fd=v.fold&&v.fold[i],turn=v.cur===i&&!out,ai=!out&&!fd&&v.chips[i]===0,la=v.last&&v.last[i];
    const tag=out?`<em class="out">💀 ${esc(L("bustT"))}</em>`:fd?`<em class="fd">🏳️ ${esc(L("aF"))}</em>`:ai?`<em class="ai">🔥 ${esc(L("allinT"))}</em>`:turn?`<em class="tn">▶ ${esc(L("turnT"))}</em>`:la?`<em>${esc(pkAct(la,v.bet[i]))}</em>`:"";
    const bd=[i===v.btn?`<i class="pk-bd d" title="${esc(L("btnA"))}">D</i>`:"",i===v.sbI?`<i class="pk-bd">SB</i>`:"",i===v.bbI?`<i class="pk-bd">BB</i>`:""].join("");
    const cards=!out&&!fd?`<span class="pk-bk" aria-hidden="true">${pkCard("back","xs")}${pkCard("back","xs")}</span>`:"";
    return `<li class="${i===c.i?"me ":""}${turn?"turn ":""}${fd?"fold ":""}${out?"out ":""}${ai?"ai":""}"><div class="nm"><b>${esc(n)}</b>${bd}</div><span class="cp">🪙 ${fmt(v.chips[i])}</span>${cards}${v.bet&&v.bet[i]?`<span class="bt">${esc(L("betT"))} ${fmt(v.bet[i])}</span>`:""}${tag}</li>`}).join("")}</ol>`}
// ไพ่ของเรา: สูงคงที่ (ไม่มีไพ่ = ช่องว่าง 2 ใบ) · ชื่อมือเป็นป้ายลอยมุมขวาบน ไม่ดันเลย์เอาต์ (UX_PLAY)
function pkMine(c){const v=c.v;if(c.i<0)return "";
  if(!v.hole)return `<section class="pk-mine fd"><div class="pk-hole"><span class="pk-c big slot" aria-hidden="true"></span><span class="pk-c big slot" aria-hidden="true"></span></div></section>`;
  const b=v.board&&v.board.length>=3?pkG().best(v.hole.concat(v.board)):null,fd=v.fold&&v.fold[c.i];
  return `<section class="pk-mine${fd?" fd":""}" aria-label="${esc(L("yourHand"))}">${b?`<span class="chip pk-hn">${esc(pkHN(b.cat))}</span>`:""}<div class="pk-hole">${v.hole.map(cd=>pkCard(cd,"big"+(b&&b.best.includes(cd)?" hi":""))).join("")}</div></section>`}
// ผู้เล่น: แถบแถวเดียวสูงคงที่ (.pr-strip)
function pkStrip(c){const v=c.v;
  return `<ol class="pk-seats pr-strip" id="pk-strip">${c.names.map((n,i)=>{const out=!v.inH||!v.inH[i],fd=v.fold&&v.fold[i],turn=v.cur===i&&!out,ai=!out&&!fd&&v.chips[i]===0,la=v.last&&v.last[i];
    const tag=out?`💀`:fd?`🏳️`:ai?`🔥`:v.bet&&v.bet[i]?`· ${fmt(v.bet[i])}`:la?`· ${esc(pkAct(la,v.bet[i]))}`:"";
    const bd=i===v.btn?" Ⓓ":i===v.sbI?" SB":i===v.bbI?" BB":"";
    return `<li class="${i===c.i?"me ":""}${turn?"turn ":""}${fd?"fold ":""}${out?"out ":""}${ai?"ai":""}"><b>${turn?"▶ ":""}${esc(n)}<small>${bd}</small></b><span class="cp">🪙 ${fmt(v.chips[i])} ${tag}</span></li>`}).join("")}</ol>`}
// สถานะ + แถวปุ่ม + แถบเรส: จองที่เสมอ (ไม่ใช่ตาเรา = ปุ่มหาย ช่องแถบเรสซ่อนแต่ไม่ถอด)
function pkPlay(c){const v=c.v,o=v.opt,on=!!(o&&c.myTurn&&!c.locked),fd=v.fold&&v.fold[c.i];let st;
  if(on)st=esc(o.check?L("askCheck"):L("askCall",fmt(o.toCall)));else if(!v.hole)st="👀 "+esc(L(v.chips[c.i]>0?"waitNext":"bustYou"));else if(fd)st="🏳️ "+esc(L("youFolded"));else st="🂠 "+esc(L("yourHand"));
  const p=on?pkActs(c):{row:"",raise:""};
  return `<p class="pr-status${on?" me":""}" role="status">${st}</p><div class="pr-acts pk-acts${on?" on":""}"><div id="pr-dock-slot"></div>${p.row}</div>${p.raise||`<div class="pk-raise pr-hid" aria-hidden="true"></div>`}`}
// ปุ่มเดิมพัน: หมอบ / เช็ก-คอล / แถบเรส + ปุ่มลัด (ขั้นต่ำ · ½ กอง · เต็มกอง · ออลอิน)
// คืน {row: ปุ่มในแถวปุ่ม, raise: แถบเรส (ถ้าเรสได้)}
function pkActs(c){const v=c.v,o=v.opt;if(!o||!c.myTurn||c.locked)return {row:"",raise:""};const s=pkSel(c),bb=v.bl[1];
  // ปุ่ม: หมอบ · เช็ก/คอล · เบต/เรส (ยอดตามแถบเรส)
  if(o.canRaise)s.to=Math.max(o.minTo,Math.min(o.maxTo,s.to||o.minTo));
  const ca=o.callTo===o.mx,g=o.canRaise?pkGo(v,s.to):null;
  const row=`${o.toCall>0?pkTile("f","🏳️",L("aF")):""}${o.check?pkTile("k","✋",L("aK")):pkTile("c",ca?"🔥":"✅",ca?L("tAll"):L("tCall"),fmt(o.toCall),ca?L("aA",fmt(o.callTo)):L("callN",fmt(o.toCall)))}${g?pkTile("r",g[0],g[1],g[2],g[3],"",'pk-go'):""}`;
  if(!o.canRaise)return {row,raise:""};
  const pt=f=>Math.max(o.minTo,Math.min(o.maxTo,Math.round(o.cb+f*(o.pot+o.toCall)))),pre=[["min",o.minTo],["half",pt(.5)],["pot",pt(1)],["all",o.maxTo]];
  return {row,raise:`<div class="pk-raise"><div class="pk-pre" role="group" aria-label="${esc(L("sizeA"))}">${pre.map(([k,x])=>`<button type="button" data-p="${x}" aria-pressed="${s.to===x}"><b>${esc(L("p_"+k))}</b><small>${fmt(x)}</small></button>`).join("")}</div>
    <div class="pk-sl"><button type="button" class="pk-st" data-d="-1" aria-label="−${bb}">−</button><input type="range" id="pk-rg" min="${o.minTo}" max="${o.maxTo}" step="1" value="${s.to}" aria-label="${esc(L("sizeA"))}"><button type="button" class="pk-st" data-d="1" aria-label="+${bb}">+</button></div></div>`}}
// ปุ่มเรส: [ไอคอน, ป้ายสั้น, ยอด, aria]
function pkGo(v,to){const o=v.opt;return to>=o.maxTo?["🔥",L("tAll"),fmt(to),L("aA",fmt(to))]:o.cb>0?["⬆️",L("tRaise"),fmt(to),L("raiseTo",fmt(to))]:["🪙",L("tBet"),fmt(to),L("betN",fmt(to))]}
const pkTile=(a,ic,lab,amt,aria,cls="",id="")=>`<button type="button" class="pk-tl ${a}${cls?" "+cls:""}"${id?` id="${id}"`:""} data-a="${a}" aria-label="${esc(aria||lab)}"><i aria-hidden="true">${ic}</i><b>${esc(lab)}</b>${amt!=null?`<small>${esc(amt)}</small>`:""}</button>`;
function pkTable(c){const v=c.v;if(!v.board)return "";
  // โต๊ะสูงคงที่: ไพ่กลาง 5 ช่อง · กอง (บรรทัดเดียว) · ขา/บลายด์ · ข่าวล่าสุด (จองบรรทัดเสมอ)
  return `<section class="pk-felt">${pkBoard(v.board)}${pkPots(v)}<small class="pk-st2">${esc(L("streetN")[v.street||0])} · ${esc(L("blN",fmt(v.bl[0]),fmt(v.bl[1])))}${v.nextBl?" · ⏫ "+esc(L("upNext")):""}</small>${pkNote(c)||`<p class="pk-note">&nbsp;</p>`}</section>`}
// ===== จอใหญ่: โต๊ะวงรี · ไพ่กลาง+กองใหญ่ตรงกลาง · ที่นั่งเป็นป้ายเล็กรอบโต๊ะ (ที่นั่ง 0 ล่างกลาง วนตามเข็ม)
const pkAng=(i,N)=>Math.PI/2+i*2*Math.PI/N;
// ที่นั่งไม่ล้นขอบ: clamp ด้วยครึ่งความกว้าง/สูงป้าย (--sw/--sh ใน CSS)
const pkAt=(i,N,f)=>{const a=pkAng(i,N),x=(50+43*f*Math.cos(a)).toFixed(2),y=(50+40*f*Math.sin(a)).toFixed(2);return f<1?`left:${x}%;top:${y}%`:`left:clamp(calc(var(--sw)/2 + 2px),${x}%,calc(100% - var(--sw)/2 - 2px));top:clamp(calc(var(--sh)/2 + 2px),${y}%,calc(100% - var(--sh)/2 - 2px))`};
const pkRedu=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
// ที่นั่งบนจอใหญ่ · o = {cards html, tag html, cls, bet, won}
function pkSeatS(c,i,o){const v=c.v,N=c.names.length,bd=[i===o.btn?`<i class="pk-bd d" title="${esc(L("btnA"))}">D</i>`:"",i===o.sb?`<i class="pk-bd">SB</i>`:"",i===o.bb?`<i class="pk-bd">BB</i>`:""].join("");
  return `<li class="pk-seat ${o.cls||""}" style="${pkAt(i,N,1)}" data-s="${i}"><span class="cs">${o.cards||""}</span><span class="nf"><b class="nm"><span>${esc(c.names[i]||"?")}</span>${bd}</b><span class="cp">🪙 ${fmt(v.chips[i])}${o.won?` <b class="wn">+${fmt(o.won)}</b>`:""}</span></span>${o.tag?`<em>${o.tag}</em>`:""}</li>${o.bet?`<span class="pk-bp" style="${pkAt(i,N,.6)}">🪙 ${fmt(o.bet)}</span>`:""}`}
const pkBacks=()=>`<span class="pk-bk" aria-hidden="true">${pkCard("back","xs")}${pkCard("back","xs")}</span>`;
function pkTbl(c){const v=c.v,ev=v.ev||{},N=c.names.length;
  const seats=c.names.map((n,i)=>{const out=!v.inH||!v.inH[i],fd=v.fold&&v.fold[i],turn=v.cur===i&&!out,ai=!out&&!fd&&v.chips[i]===0,la=v.last&&v.last[i],act=ev.p===i&&ev.a;
    const tag=out?`💀 ${esc(L("bustT"))}`:fd?`🏳️ ${esc(L("aF"))}`:ai?`🔥 ${esc(L("allinT"))}`:turn?`▶ ${esc(L("turnT"))}`:la?esc(pkAct(la,v.bet[i])):"";
    return pkSeatS(c,i,{cards:!out&&!fd?pkBacks():"",tag,cls:`${turn?"turn ":""}${fd?"fold ":""}${out?"out ":""}${ai?"ai ":""}${act?"act":""}`,bet:v.bet&&v.bet[i],btn:v.btn,sb:v.sbI,bb:v.bbI})}).join("");
  const tot=(v.pots||[]).reduce((s,p)=>s+p.amt,0)+(v.bet?v.bet.reduce((s,x)=>s+x,0):0),side=(v.pots||[]).length>1?`<small class="sd">${(v.pots||[]).map((p,k)=>esc(k?L("sideN",k):L("mainP"))+" "+fmt(p.amt)).join(" · ")}</small>`:"";
  return `<div class="pk-tb" role="group" aria-label="${esc(L("tableA"))}"><ol class="pk-ring">${seats}</ol><div class="pk-mid2"><small class="pk-str">${esc(L("streetN")[v.street||0])}${v.nextBl?" · ⏫ "+esc(L("upNext")):""}</small>${pkBoard(v.board,1)}<p class="pk-pt"><span>${esc(L("mainP"))}</span> <b>🪙 ${fmt(tot)}</b></p>${side}${pkNote(c)||`<p class="pk-note"> </p>`}</div></div>`}
// จอใหญ่ตอนจบมือ: ไพ่ที่เปิดอยู่ในที่นั่ง (ซูมเข้ากลางทีละคนใน fx) · ผู้ชนะเรืองแสงเมื่อซูมครบ
function pkEndS(c){const e=c.v.ev.end,v=c.v,N=c.names.length,nm=i=>c.names[i]||"?",sd={};(e.sd||[]).forEach(x=>sd[x.i]=x);
  const now=!c.live||pkRedu();
  const seats=c.names.map((n,i)=>{const x=sd[i],w=e.won[i]>0,bu=e.bust.includes(i),gone=!x&&!w&&!bu&&e.con[i]===0&&v.chips[i]===0;
    const cards=x?`<span class="pk-two">${pkBacks()}<span class="pk-fh${now?"":" hid"}">${x.hole.map(cd=>pkCard(cd,x.best.includes(cd)?"hi":"")).join("")}</span></span>`:"";
    const tag=bu?`💀 ${esc(L("bustT"))}`:x?esc(L("hn")[x.cat]):gone?`💀 ${esc(L("bustT"))}`:w?"":`🏳️ ${esc(L("aF"))}`;
    const sp=e.sip&&e.sip[i]?` · 🍺 ${e.sip[i]}`:"";
    return pkSeatS(c,i,{cards,tag:tag+sp,cls:`${w?"won ":""}${!x&&!w?"fold ":""}${x?"sd":""}`,won:w?e.won[i]:0,btn:e.btn})}).join("");
  const tot=e.pots.reduce((s,p)=>s+p.amt,0),ws=c.names.map((_,i)=>i).filter(i=>e.won[i]>0);
  const res=e.sd?`🏆 ${ws.map(i=>`<b>${esc(nm(i))}</b> +${fmt(e.won[i])}`).join(" · ")}`:`🏆 ${esc(L("uncont",nm(e.win),fmt(e.won[e.win])))}`;
  const fin=v.ph==="done"?`<p class="pk-note">🏁 ${esc(L("gameOver"))}</p>`:e.sip?`<p class="pk-note sm">${esc(L("drinkOk"))}</p>`:"";
  return `<div class="pk-tb end${now?" done":""}" role="group" aria-label="${esc(L("tableA"))}"><ol class="pk-ring">${seats}</ol><div class="pk-mid2"><small class="pk-str">${esc(e.sd?L("showH"):L("noShow"))}</small>${pkBoard(e.board,1)}<p class="pk-pt"><span>${esc(L("mainP"))}</span> <b>🪙 ${fmt(tot)}</b></p><p class="pk-note pk-res" aria-live="polite">${res}</p>${fin}</div></div>`}
// ซูมไพ่ที่เปิดของคนหนึ่งเข้ากลางจอ (สูงราวครึ่งจอ) แล้วเลื่อนกลับที่นั่ง · dur มิลลิวินาที
function pkZoom(x,c,dur){const tb=document.querySelector(".pk-tb"),fh=tb&&tb.querySelector(`[data-s="${x.i}"] .pk-fh`);if(!fh)return;
  const z=document.createElement("div");z.className="pk-zm";z.setAttribute("aria-hidden","true");
  z.innerHTML=`${x.hole.map(cd=>pkCard(cd,x.best.includes(cd)?"hi":"")).join("")}<p><b>${esc(c.names[x.i]||"?")}</b> · ${esc(pkHN(x.cat))}</p>`;tb.appendChild(z);
  const r=fh.getBoundingClientRect(),zr=z.getBoundingClientRect(),dx=r.left+r.width/2-(zr.left+zr.width/2),dy=r.top+r.height/2-(zr.top+zr.height/2),s=Math.max(.05,r.height/zr.height);
  const T0="translate(-50%,-50%)",TS=`${T0} translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) scale(${s.toFixed(4)})`,sh0="0 0 0 200vmax rgba(0,0,0,0)",sh1="0 0 0 200vmax rgba(0,0,0,.5)";
  const ea="cubic-bezier(.3,.7,.3,1)",an=z.animate([{transform:TS,boxShadow:sh0,easing:ea},{transform:T0,boxShadow:sh1,offset:.28},{transform:T0,boxShadow:sh1,offset:.72,easing:ea},{transform:TS,boxShadow:sh0}],{duration:dur,fill:"both"});
  c.snd("cardFlip");an.onfinish=()=>{fh.classList.remove("hid");z.remove()}}
function pkEnd(c){const e=c.v.ev.end,v=c.v,nm=i=>c.names[i]||"?";
  const me=c.i>=0&&e.con[c.i]!==undefined&&(e.con[c.i]>0||e.won[c.i]>0)?e.delta[c.i]:null;
  const top=me==null?"":`<div class="pk-big ${me>0?"win":me<0?"lose":"tie"}"><b>${me>0?"🎉 "+esc(L("youWin")):me<0?"😵 "+esc(L("youLose")):"🤝 "+esc(L("youEven"))}</b><span>${esc(L("chipsN",pkSgn(me)))}</span>${e.sip&&e.sip[c.i]?`<small>🍺 ${esc(L("sipN",e.sip[c.i]))}</small>`:""}</div>`;
  const pots=e.pots.map((p,k)=>`<li><span>${k?esc(L("sideN",k)):esc(L("mainP"))} <b>${fmt(p.amt)}</b></span><span>→ ${p.win.map(i=>esc(nm(i))).join(", ")}${p.win.length>1?" · "+esc(L("splitT")):""}</span></li>`).join("");
  let body;
  if(e.sd){const ord=e.sd.slice().sort((a,b)=>e.won[b.i]-e.won[a.i]||b.cat-a.cat);
    body=`<p class="dd-ins">🃏 ${esc(L("showH"))}</p>${pkBoard(e.board,c.i<0)}<ol class="pk-sd">${ord.map((x,k)=>{const w=e.won[x.i]>0;
      return `<li class="${w?"win ":""}${x.i===c.i?"me":""}" style="animation-delay:${k*.25}s"><b class="nm">${w?"🏆 ":""}${esc(nm(x.i))}</b><span class="pk-hole sm">${x.hole.map(cd=>pkCard(cd,x.best.includes(cd)?"hi":"dim")).join("")}</span><span class="hn">${esc(pkHN(x.cat))}</span><span class="b5">${x.best.map(pkTxt).join(" ")}</span><b class="dt">${w?"+"+fmt(e.won[x.i]):pkSgn(e.delta[x.i])}</b>${e.sip&&e.sip[x.i]?`<small class="sp">🍺 ${esc(L("sipN",e.sip[x.i]))}</small>`:""}</li>`}).join("")}</ol>`}
  else body=`<p class="dd-ins">🏆 ${esc(L("uncont",nm(e.win),fmt(e.won[e.win])))}</p><p class="small muted pk-mid">${esc(L("noShow"))}</p>`;
  const bust=e.bust.length?`<p class="pk-mid pk-bust">💀 ${esc(L("bustN",e.bust.map(nm).join(", ")))}${e.sip?" · 🍺 "+esc(L("sipN",2)):""}</p>`:"";
  const fin=v.ph==="done"?`<p class="dd-ins">🏁 ${esc(L("gameOver"))}</p>`:"";
  return `${top}${body}${e.pots.length?`<ul class="pk-potres">${pots}</ul>`:""}${bust}${e.sip?`<p class="small muted pk-mid">${esc(L("drinkOk"))}</p>`:""}${fin}`}
const GM={key:"pk",slug:"/games/poker",icon:"♠️",img:"spade-chip",make:makePKCore,optsDef:{stack:1000,blinds:20,hands:15,up:0,sip:false},
  _seg(id,cur,list,lab){return `<div class="pk-seg" role="radiogroup" data-o="${id}">${list.map(x=>`<button type="button" role="radio" data-v="${x}" aria-checked="${cur===x}">${esc(lab(x))}</button>`).join("")}</div>`},
  optsHTML(o){const C=makePKCore().CFG,row=(k,list,lab,sub)=>`<div class="row2"><span>${esc(L(k+"L"))}</span>${GM._seg(k,o[k],list,lab)}</div>${sub?`<small class="muted">${esc(sub)}</small>`:""}`;
    return row("stack",C.stack,x=>fmt(x))+row("blinds",C.bb,x=>`${x/2}/${x}`)+row("hands",C.hands,x=>String(x),L("handsS"))+row("up",C.up,x=>x?L("everyN",x):L("off"),L("upS"))+row("sip",[false,true],x=>L(x?"on":"off"),L("sipS"))},
  optsBind(el,o,save){el.querySelectorAll(".pk-seg").forEach(g=>g.querySelectorAll("[data-v]").forEach(b=>b.onclick=()=>{const k=g.dataset.o,raw=b.dataset.v;o[k]=k==="sip"?raw==="true":+raw;g.querySelectorAll("[data-v]").forEach(x=>x.setAttribute("aria-checked",String(x===b)));save();Sound.play("click")}))},
  optsRead:o=>({stack:o.stack||1000,blinds:o.blinds||20,hands:o.hands||15,up:o.up||0,sip:!!o.sip}),
  optsLine:(o,L)=>[L("stackN",o.stack),L("blN",o.blinds/2,o.blinds),L("handsN",o.hands),o.up?L("upN",o.up):"",o.sip?"🍺 "+L("sipL"):""].filter(Boolean).join(" · "),
  label(c){const v=c.v;if(!v)return "";const e=c.ph==="reveal"&&v.ev&&v.ev.end,h=e?v.ev.end.h:v.h;return L("handOf",Math.min(h+1,v.hands),v.hands)+(v.bl&&!e?" · "+L("blN",fmt(v.bl[0]),fmt(v.bl[1])):"")},
  confirm:()=>false,
  waitLabel:c=>{const v=c.v;if(!v||v.cur==null||v.cur<0)return "";return v.hole?L("waitTurn",c.names[v.cur]||"?"):L("watching")},
  // จอใหญ่เน้นไพ่: อันดับข้างจอโชว์เฉพาะตอนจบมือ (ช่วงเฉลยหลังแต่ละการเดินไม่ต้องโชว์)
  scrBoard:"reveal",cardFocus:true,
  hideBoard:c=>!!c.screen&&!(c.v&&c.v.ev&&c.v.ev.end),
  render(c){const v=c.v;if(!v)return "";const ev=v.ev||{};
    if(c.ph==="reveal"&&ev.end)return c.screen?`<div class="pk-scr">${pkEndS(c)}</div>`:pkEnd(c);
    if(!v.board)return "";
    if(c.screen)return `<div class="pk-scr">${pkTbl(c)}</div>`;
    if(c.i<0)return `<div class="pk-ph">${pkStrip(c)}${pkTable(c)}</div>`;
    return `<div class="pk-ph">${pkStrip(c)}${pkTable(c)}${pkMine(c)}${pkPlay(c)}</div>`},
  bind(c){const v=c.v;{const sp=document.getElementById("pk-strip"),t=sp&&sp.querySelector(".turn");if(t)sp.scrollLeft=Math.max(0,t.offsetLeft-sp.clientWidth/2+t.offsetWidth/2)}
    if(!v||!v.opt||!c.myTurn||c.locked)return;const o=v.opt,s=pkSel(c),rg=document.getElementById("pk-rg"),go=document.getElementById("pk-go");
    const sync=()=>{if(rg)rg.value=s.to;if(go){const g=pkGo(v,s.to);go.querySelector("i").textContent=g[0];go.querySelector("b").textContent=g[1];go.querySelector("small").textContent=g[2];go.setAttribute("aria-label",g[3])}document.querySelectorAll(".pk-pre [data-p]").forEach(b=>b.setAttribute("aria-pressed",String(+b.dataset.p===s.to)))};
    const set=x=>{s.to=Math.max(o.minTo,Math.min(o.maxTo,Math.round(x)));sync()};
    document.querySelectorAll(".pk-acts [data-a]").forEach(b=>b.onclick=()=>{const a=b.dataset.a;c.submit(a==="f"?-1:a==="k"?o.bet:a==="c"?o.callTo:s.to)});
    document.querySelectorAll(".pk-pre [data-p]").forEach(b=>b.onclick=()=>{set(+b.dataset.p);Sound.play("pick")});
    document.querySelectorAll(".pk-st[data-d]").forEach(b=>b.onclick=()=>{set(s.to+ +b.dataset.d*v.bl[1]);Sound.play("pick")});
    if(rg)rg.oninput=()=>set(+rg.value);
    if(go)sync()},
  fx(c){const ev=c.v&&c.v.ev||{},a=ev.a;
    if(a)c.snd(a==="f"?"cardToss":a==="k"?"knock":a==="c"?"chips":a==="a"?"chipsAll":"chipsPush");
    if(!ev.end){if(ev.st)c.flip(".pk-board .pk-c.bd",{last:ev.st===1?3:1,at:a?450:120,gap:240});return}
    let t=a?400:150;const e=ev.end;
    // จอใหญ่: เปิดไพ่กลางที่เพิ่งแจก (รันเอาต์) → ซูมมือที่โชว์ดาวน์ทีละคน (เริ่มคนแรกทางซ้ายปุ่ม) → ผู้ชนะเรืองแสง
    if(c.screen){const tb=document.querySelector(".pk-tb");if(!tb)return;const nb=e.board.length-[0,3,4,5][ev.street||0];
      if(!c.live||pkRedu()){tb.classList.add("done");return}
      if(nb>0){c.flip(".pk-tb .pk-board .pk-c.bd",{last:nb,at:t,gap:320});t+=nb*320+450}
      if(e.sd){const N=c.names.length,ord=e.sd.slice().sort((x,y)=>(x.i-e.btn-1+2*N)%N-(y.i-e.btn-1+2*N)%N),Z=ord.length>6?1150:1300;
        ord.forEach((x,k)=>c.stage(t+k*Z,()=>pkZoom(x,c,Z-60)));t+=ord.length*Z}
      c.stage(t,()=>{tb.classList.add("done");c.snd("chipsAll")});return}
    if(e.sd){const n=document.querySelectorAll(".pk-sd .pk-hole .pk-c").length;c.flip(".pk-sd .pk-hole .pk-c",{at:t,gap:170});t+=n*170+300}
    c.stage(t,()=>c.snd("chipsAll"));if(c.i>=0&&e.won[c.i]>0)c.stage(t+700,()=>c.snd("win"))},

  endExtra(c){const v=c.v;if(!v||!v.sip)return "";const rows=v.sips.map((n,i)=>({i,n})).filter(x=>x.n>0).sort((a,b)=>b.n-a.n);
    return rows.length?`<section class="card pk-sips"><h3>🍺 ${esc(L("sipTot"))}</h3><ul>${rows.map(x=>`<li><b>${esc(c.names[x.i]||"?")}</b><span>${esc(L("sipN",x.n))}</span></li>`).join("")}</ul><small class="muted">${esc(L("drinkOk"))}</small></section>`:""},
  rulesArt(){const r=[["AS KS QS JS 10S",9],["9H 9D 9C 4S 4H",6],["2D 7D 9D JD KD",5],["6C 5H 4D 3S 2C",4]];
    return `<div class="ra pk-ra">${r.map(([h,k])=>`<div><span class="pk-hole sm">${h.split(" ").map(cd=>pkCard(cd)).join("")}</span><small>${esc(pkHN(k))}</small></div>`).join("")}</div>`},
  I:{th:{title:"โป๊กเกอร์",tagline:"โป๊กเกอร์เท็กซัสโฮลเด็มแบบโนลิมิต ดูไพ่ในมือบนมือถือตัวเอง ชิปเป็นแต้ม ไม่มีเงินจริง เล่นได้ 2–9 คน",
      pitch:["📱 ไพ่ 2 ใบในมือเห็นแค่ตัวเอง ไม่ต้องมีสำรับหรือชิปจริง","🖥️ จอใหญ่โชว์ไพ่กลาง กอง และชิปของทุกคนเหมือนโต๊ะจริง","🧮 ระบบคิดไซด์พ็อต แบ่งกอง และเรสขั้นต่ำให้เอง"],
      how:["ทุกคนเริ่มด้วยชิปเท่ากัน ปุ่มดีลเลอร์ (D) หมุนทุกมือ · ซ้ายปุ่มลงสมอลบลายด์ ถัดไปลงบิ๊กบลายด์ · เล่น 2 คน ปุ่มลงสมอลบลายด์และพูดก่อนตอนพรีฟล็อป","แจกคนละ 2 ใบ (เห็นแค่ตัวเอง) แล้วเดิมพัน 4 รอบ: พรีฟล็อป → ฟล็อป (เปิดกลาง 3 ใบ) → เทิร์น (ใบที่ 4) → ริเวอร์ (ใบที่ 5)","ถึงตาเลือก หมอบ · เช็ก · คอล · เบต · เรส · ออลอิน · โนลิมิต ลงได้ถึงชิปทั้งหมด · เรสขั้นต่ำ = ขนาดการเรสครั้งล่าสุด (อย่างน้อย 1 บิ๊กบลายด์)","คนออลอินชิปน้อยกว่า ชนะได้แค่ส่วนที่ตัวเองสู้ไหว ที่เกินแยกเป็นไซด์พ็อต · ออลอินไม่ครบเรสเต็ม ไม่เปิดให้คนที่พูดไปแล้วเรสซ้ำ","โชว์ดาวน์: ใช้ 5 ใบที่ดีที่สุดจาก 7 ใบ · รอยัลฟลัช > สเตรทฟลัช > โฟร์การ์ด > ฟูลเฮาส์ > ฟลัช > สเตรท > ตอง > ทูแพร์ > วันแพร์ > ไพ่สูง · เท่ากันแบ่งกอง ชิปเศษให้คนแรกทางซ้ายปุ่ม · มือที่หมอบไม่ต้องเปิด","ถึงตาแล้วไม่เลือกใน 90 วินาที ระบบเช็กให้ถ้าได้ ไม่งั้นหมอบ · ชิปหมดดูต่อจนจบเกม"],
      scoreRule:"แต้ม = ชิปที่เหลือตอนจบ (ครบจำนวนมือ หรือเหลือคนมีชิปคนเดียว) · เป็นแต้ม ไม่มีเงินจริง · โหมดวงเหล้า: โชว์ดาวน์แล้วแพ้จิบ 1 ชิปหมดจิบ 2 (ดื่มอย่างรับผิดชอบ น้ำเปล่าก็ได้)",
      tips:["ไพ่คู่ใหญ่ หรือ A กับไพ่ใหญ่ เล่นแรงได้ ไพ่เล็กไม่เข้ากันหมอบไว้ก่อน","นั่งหลังปุ่ม (พูดทีหลัง) ได้เปรียบ เพราะเห็นคนอื่นก่อน","กดปุ่มลัด ½ กอง หรือ เต็มกอง แล้วเลื่อนแถบปรับละเอียดได้","ไพ่ที่ไฮไลต์บนมือคือใบที่ใช้อยู่ในมือที่ดีที่สุดตอนนี้"],
      stackL:"ชิปเริ่มต้น",blindsL:"บลายด์",handsL:"จำนวนมือ",handsS:"มือละราว 1–2 นาที",upL:"เพิ่มบลายด์",upS:"บลายด์ขึ้นทุกกี่มือ ช่วยให้เกมจบไวขึ้น",sipL:"โหมดวงเหล้า",sipS:"โชว์ดาวน์แล้วแพ้จิบ 1 · ชิปหมดจิบ 2 · ดื่มอย่างรับผิดชอบ น้ำเปล่าก็ได้",
      on:"เปิด",off:"ปิด",upN:n=>`บลายด์ขึ้นทุก ${n} มือ`,everyN:n=>`ทุก ${n} มือ`,stackN:n=>`ชิป ${n}`,handsN:n=>`${n} มือ`,blN:(a,b)=>`บลายด์ ${a}/${b}`,handOf:(a,b)=>`มือ ${a}/${b}`,upNext:"มือหน้าบลายด์ขึ้น",
      hn:["ไพ่สูง","วันแพร์","ทูแพร์","ตอง","สเตรท","ฟลัช","ฟูลเฮาส์","โฟร์การ์ด","สเตรทฟลัช","รอยัลฟลัช"],streetN:["พรีฟล็อป","ฟล็อป","เทิร์น","ริเวอร์"],
      aF:"หมอบ",aK:"เช็ก",aC:x=>`คอล ${x}`,aB:x=>`เบต ${x}`,aR:x=>`เรสเป็น ${x}`,aA:x=>`ออลอิน ${x}`,callN:x=>`คอล ${x}`,betN:x=>`เบต ${x}`,raiseTo:x=>`เรสเป็น ${x}`,
      p_min:"ขั้นต่ำ",p_half:"½ กอง",p_pot:"เต็มกอง",p_all:"ออลอิน",sizeA:"ขนาดเดิมพัน",askCheck:"ตาคุณ · เช็กได้ หรือจะเบต?",askCall:x=>`ตาคุณ · ต้องคอล ${x}`,
      backA:"หลังไพ่",boardA:n=>`ไพ่กลาง ${n} ใบ`,mainP:"กองกลาง",sideN:k=>`ไซด์พ็อต ${k}`,betsIn:"เดิมพันรอบนี้",betT:"ลง",btnA:"ปุ่มดีลเลอร์",bustT:"ชิปหมด",allinT:"ออลอิน",turnT:"ตานี้",
      yourHand:"ไพ่ของคุณ",youFolded:"คุณหมอบแล้ว รอมือหน้า",waitNext:"รอมือหน้า",bustYou:"ชิปหมดแล้ว ดูต่อได้จนจบเกม",waitTurn:n=>`ตาของ ${n}`,watching:"ดูเกมอยู่",
      showH:"โชว์ดาวน์!",uncont:(n,x)=>`${n} ชนะกอง ${x}`,noShow:"คนอื่นหมอบหมด ไม่ต้องเปิดไพ่",splitT:"แบ่งกอง",bustN:n=>`${n} ชิปหมด`,gameOver:"จบเกม!",
      youWin:"คุณได้ชิป",youLose:"คุณเสียชิป",youEven:"เท่าทุน",chipsN:s=>`${s} ชิป`,sipN:n=>`จิบ ${n} ครั้ง`,sipTot:"สรุปจิบทั้งเกม",drinkOk:"ดื่มอย่างรับผิดชอบ น้ำเปล่าก็ได้",
      tCall:"คอล",tBet:"เบต",tRaise:"เรส",tAll:"ออลอิน",tableA:"โต๊ะโป๊กเกอร์"},
    en:{title:"Poker",tagline:"No-Limit Texas Hold'em with your hole cards on your own phone. Chips are points, never money. 2–9 players.",
      pitch:["📱 Your 2 hole cards are only on your phone, no deck or chips needed","🖥️ The big screen shows the board, pots and everyone's stack like a real table","🧮 Side pots, split pots and minimum raises are handled for you"],
      how:["Everyone starts with the same stack. The dealer button (D) moves every hand · left of the button posts the small blind, next the big blind · heads-up, the button posts the small blind and acts first preflop","Each player gets 2 private cards, then 4 betting rounds: preflop → flop (3 shared cards) → turn (4th) → river (5th)","On your turn: fold · check · call · bet · raise · all-in · no limit, up to your whole stack · a raise must be at least the last raise size (minimum 1 big blind)","A short all-in can only win what it covered; the rest goes into side pots · an all-in that isn't a full raise doesn't reopen raising for players who already acted","Showdown: best 5 of 7 cards · Royal flush > Straight flush > Four of a kind > Full house > Flush > Straight > Three of a kind > Two pair > One pair > High card · ties split, odd chip to the first seat left of the button · folded hands are never shown","No action in 90 seconds: you check if you can, otherwise fold · busted players watch until the end"],
      scoreRule:"Score = chips left at the end (after the set number of hands, or when one player has everything) · points only, no real money · Drinking mode: lose at showdown sip 1, bust sip 2 (drink responsibly, water is fine)",
      tips:["Big pairs and big aces can play strong; fold small unconnected cards","Acting late (after the button) is an edge: you see everyone else first","Tap ½ pot or pot, then fine-tune with the slider","Highlighted hole cards are part of your current best hand"],
      stackL:"Starting chips",blindsL:"Blinds",handsL:"Hands",handsS:"About 1–2 minutes a hand",upL:"Blinds up",upS:"Raise the blinds every few hands (games finish faster)",sipL:"Drinking mode",sipS:"Lose at showdown sip 1 · bust sip 2 · drink responsibly, water is fine",
      on:"On",off:"Off",upN:n=>`blinds up every ${n}`,everyN:n=>`every ${n}`,stackN:n=>`${n} chips`,handsN:n=>`${n} hands`,blN:(a,b)=>`blinds ${a}/${b}`,handOf:(a,b)=>`Hand ${a}/${b}`,upNext:"blinds go up next hand",
      hn:PK_HN_EN,streetN:["Preflop","Flop","Turn","River"],
      aF:"Fold",aK:"Check",aC:x=>`calls ${x}`,aB:x=>`bets ${x}`,aR:x=>`raises to ${x}`,aA:x=>`all-in ${x}`,callN:x=>`Call ${x}`,betN:x=>`Bet ${x}`,raiseTo:x=>`Raise to ${x}`,
      p_min:"Min",p_half:"½ pot",p_pot:"Pot",p_all:"All-in",sizeA:"Bet size",askCheck:"Your turn · check or bet?",askCall:x=>`Your turn · ${x} to call`,
      backA:"card back",boardA:n=>`${n} board cards`,mainP:"Pot",sideN:k=>`Side pot ${k}`,betsIn:"Bets this round",betT:"bet",btnA:"Dealer button",bustT:"busted",allinT:"all-in",turnT:"to act",
      yourHand:"Your cards",youFolded:"You folded, waiting for the next hand",waitNext:"Waiting for the next hand",bustYou:"You're out of chips, watch until the end",waitTurn:n=>`${n} to act`,watching:"Watching",
      showH:"Showdown!",uncont:(n,x)=>`${n} wins the pot of ${x}`,noShow:"Everyone else folded, no cards shown",splitT:"split",bustN:n=>`${n} busted`,gameOver:"Game over!",
      youWin:"You won chips",youLose:"You lost chips",youEven:"Broke even",chipsN:s=>`${s} chips`,sipN:n=>`${n} sip${n===1?"":"s"}`,sipTot:"Sips this game",drinkOk:"Drink responsibly, water is fine",
      tCall:"Call",tBet:"Bet",tRaise:"Raise",tAll:"All-in",tableA:"Poker table"}}};
