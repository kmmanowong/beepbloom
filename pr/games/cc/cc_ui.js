// ไพ่สีป่วน (COLOR CHAOS) · หน้าตาเกม = โมดูล GM ของเปลือก pr_shell.js · ไพ่ใช้ภาพ (สี + รูปทรงบนกรอบ บอกสีได้แม้ตาบอดสี)
const CC_SH=["★","●","▲","■"];
const ccG=()=>GM._g||(GM._g=makeCCCore());
const ccLab=id=>{const g=ccG(),v=g.val(id);return v<=g.NUM?String(v):v===g.SKIP?"⦸":v===g.REV?"⇄":v===g.D2?"+2":v===g.WILD?"✦":"+4"};
const ccName=id=>{const g=ccG(),c=g.col(id),v=g.val(id);return (c<4?L("cols")[c]+" ":"")+(v<=g.NUM?String(v):L("kinds")[v-g.SKIP])};
// ภาพไพ่ (pr/games/cc/art · ทำด้วย tools/cc_art.py): กรอบสี 4 แบบ + เลขด้วย CSS · ไพ่พิเศษ = ภาพกลางกรอบ · สายรุ้ง/สายรุ้ง +4 เต็มใบ · กรอบแต่ละสีมีรูปทรงกำกับ (★ ● ▲ ■)
const CC_ACT={10:"__PRART__act-skip.webp",11:"__PRART__act-rev.webp",12:"__PRART__act-d2.webp"};
const ccCard=(id,cls="",col)=>{const g=ccG(),c=g.col(id),v=g.val(id),k=c<4?"k"+c:"kw"+(v===g.W4?" x4":"")+(col!=null&&col>=0?" w"+col:"");
  const inner=c<4?(v<=g.NUM?`<b aria-hidden="true">${v}</b>`:`<img src="${CC_ACT[v]}" alt="" width="360" height="340" draggable="false">${v===g.D2?`<i class="bd" aria-hidden="true">+2</i>`:""}`):v===g.W4?`<b aria-hidden="true">+4</b>`:"";
  return `<span class="cc-k ${k}${cls?" "+cls:""}" data-noicon role="img" aria-label="${esc(ccName(id))}">${inner}</span>`};
const ccChip=c=>`<span class="cc-chip k${c}" data-noicon><i aria-hidden="true">${CC_SH[c]}</i>${esc(L("cols")[c])}</span>`;
// ไพ่ที่เลือก + สีที่เลือก (ผูกกับเลขสเต็ป)
function ccSel(c){const n=c.st.n;if(!GM._s||GM._s.n!==n)GM._s={n,id:-1,col:-1};return GM._s}
function ccMove(s){const g=ccG();if(s.id<0)return null;return g.wild(s.id)?(s.col>=0?[s.id,s.col]:null):[s.id]}
function ccOkIds(v){const g=ccG();if(!v.hand)return [];if(v.ph==="drawn")return v.drawn>=0&&g.playable(v,v.drawn)?[v.drawn]:[];return v.hand.filter(id=>g.playable(v,id))}
function ccTable(c){const v=c.v,ev=v.ev&&!v.ev.end?v.ev:{},nm=i=>c.names[i]||"?";let note="";
  if(ev.hit)note=`💥 ${esc(L("hitT",nm(ev.hit.p),ev.hit.n))}`;else if(ev.take)note=`📥 ${esc(L("tookT",nm(ev.p),ev.take))}`;
  else if(ev.skip!=null)note=`⦸ ${esc(L("skipT",nm(ev.skip)))}`;else if(ev.rev)note=`⇄ ${esc(L("revT"))}`;
  else if(ev.pend)note=`🔥 ${esc(L("pendT",ev.pend))}`;else if(ev.c!=null&&ccG().wild(ev.c))note=`🌈 ${esc(L("pickedT",nm(ev.p)))} ${ccChip(ev.col)}`;
  else if(ev.drew)note=`🂠 ${esc(L("drewT",nm(ev.p)))}`;else if(ev.keep)note=`✋ ${esc(L("keptT",nm(ev.p)))}`;
  if(ev.one)note+=`${note?" · ":""}⚠️ ${esc(L("oneT",nm(ev.p)))}`;
  return `<section class="cc-table" aria-live="polite"><div class="cc-pile"><span class="cc-deck" aria-label="${esc(L("deckA",v.deck))}"><span class="cc-k back" data-noicon aria-hidden="true"></span><small>${v.deck}</small></span>
    <span class="cc-top${ev.c!=null?" new":""}">${ccCard(v.top,"big",v.col)}</span><span class="cc-st"><small>${esc(L("nowCol"))}</small>${ccChip(v.col)}<small class="cc-dir" data-noicon aria-label="${esc(L(v.dir>0?"dirCw":"dirCcw"))}">${v.dir>0?"↻":"↺"} ${esc(L(v.dir>0?"dirCw":"dirCcw"))}</small>${v.pend?`<b class="cc-pend">+${v.pend}</b>`:""}</span></div>
    <p class="cc-note">${note||"&nbsp;"}</p></section>`}
// ผู้เล่นในมือถือ/คอม: แถบแถวเดียวสูงคงที่ (.pr-strip) · จอใหญ่: การ์ดที่นั่งแบบเดิม
function ccSeats(c,strip){const v=c.v;
  if(strip)return `<ol class="cc-seats pr-strip" id="cc-strip">${c.names.map((n,i)=>{const turn=v.cur===i;return `<li class="${i===c.i?"me ":""}${turn?"turn":""}"><b>${turn?"▶ ":""}${esc(n)}</b><span class="ct${v.cnt[i]===1?" one":""}" aria-label="${esc(L("cardsN",v.cnt[i]))}">🂠 ${v.cnt[i]}${v.cnt[i]===1?" ⚠️":""}</span></li>`}).join("")}</ol>`;
  return `<ol class="cc-seats">${c.names.map((n,i)=>{const turn=v.cur===i;return `<li class="${i===c.i?"me ":""}${turn?"turn":""}"><b>${esc(n)}</b><span class="ct" aria-label="${esc(L("cardsN",v.cnt[i]))}">🂠 ${v.cnt[i]}</span>${v.cnt[i]===1?`<em class="one">⚠️ ${esc(L("oneB"))}</em>`:turn?`<em class="tn">▶ ${esc(L("turnT"))}</em>`:""}</li>`}).join("")}</ol>`}
function ccEnd(c){const e=c.v.ev.end,v=c.v,nm=i=>c.names[i]||"?",ord=[...e.left.keys()].sort((a,b)=>(a===e.w?-1:b===e.w?1:e.left[a]-e.left[b]));
  return `<p class="dd-ins">🏁 ${esc(L("roundEnd",e.r+1,nm(e.w)))}${c.v.ev.cap?" · "+esc(L("capT")):""}</p><ol class="cc-res">${ord.map(p=>`<li class="${p===c.i?"me ":""}${p===e.w?"w":""}"><b class="nm">${p===e.w?"🏆 ":""}${esc(nm(p))}</b><span class="lf">${p===e.w?esc(L("outT")):esc(L("leftN",e.left[p]))}</span>${e.sip&&e.sip[p]?`<span class="sip">🍺 ${esc(L("sipN",e.sip[p]))}</span>`:""}<b class="p">${e.pts[p]?"+"+e.pts[p]:""}</b></li>`).join("")}</ol>
    ${e.sip?`<p class="small muted cc-mid">${esc(L("sipNote"))}</p>`:""}`}
const GM={key:"cc",hideBoard:c=>c.ph==="reveal"&&!(c.v&&c.v.ev&&c.v.ev.end),   // แต้มเปลี่ยนเฉพาะจบรอบ: ไม่ต้องโชว์อันดับทุกครั้งที่ลงไพ่
solo:true,slug:"/games/color-chaos",icon:"🌈",make:makeCCCore,optsDef:{rounds:3,stack:false,sip:false},
  optsHTML(o){return `<div class="row2"><span>${esc(L("roundsL"))}</span><div class="dd-step"><button type="button" data-st="-1" aria-label="−">−</button><b id="o-rd">${o.rounds}</b><button type="button" data-st="1" aria-label="+">+</button></div></div><small class="muted">${esc(L("roundsS"))}</small>
    <label class="dd-sw"><input type="checkbox" id="o-stk"${o.stack?" checked":""}><span><b>🔥 ${esc(L("stackL"))}</b><small>${esc(L("stackS"))}</small></span></label>
    <label class="dd-sw"><input type="checkbox" id="o-sip"${o.sip?" checked":""}><span><b>🍺 ${esc(L("sipL"))}</b><small>${esc(L("sipS"))}</small></span></label>`},
  optsBind(el,o,save){el.querySelectorAll("[data-st]").forEach(b=>b.onclick=()=>{o.rounds=Math.max(1,Math.min(10,(o.rounds||3)+ +b.dataset.st));el.querySelector("#o-rd").textContent=o.rounds;save();Sound.play("click")});
    [["o-stk","stack"],["o-sip","sip"]].forEach(([id,k])=>{const s=el.querySelector("#"+id);if(s)s.onchange=()=>{o[k]=s.checked;save();Sound.play("click")}})},
  optsRead:o=>({rounds:o.rounds||3,stack:!!o.stack,sip:!!o.sip}),
  optsLine:(o,L)=>L("roundsN",o.rounds)+(o.stack?" · 🔥 "+L("stackL"):"")+(o.sip?" · 🍺 "+L("sipL"):""),
  label(c){const v=c.v;if(!v)return "";const r=c.ph==="reveal"&&v.ev&&v.ev.end?v.ev.end.r:v.r;return L("roundOf",Math.min(r+1,v.rounds),v.rounds)},
  okLabel:c=>{const s=GM._s;return s&&s.id>=0&&ccG().wild(s.id)&&s.col<0?L("pickColFirst"):L("playBtn")},
  waitLabel:c=>{const v=c.v;return v&&v.cur>=0?L("waitTurn",c.names[v.cur]||"?"):""},
  render(c){const v=c.v;if(!v)return "";const ev=v.ev||{};
    if(c.ph==="reveal"&&ev.end)return ccEnd(c);
    const table=ccTable(c),seats=ccSeats(c);
    if(c.i<0||!v.hand)return `<div class="cc-scr">${table}${seats}</div>`;
    const can=c.myTurn&&!c.locked,s=ccSel(c),ok=ccOkIds(v),g=ccG();
    if(c.locked&&Array.isArray(c.mine)&&c.mine[0]>=0){s.id=c.mine[0];s.col=c.mine[1]!=null?c.mine[1]:-1}
    if(!can&&!c.locked){s.id=-1;s.col=-1}
    if(s.id>=0&&!v.hand.includes(s.id))s.id=-1;
    if(can)c.set(ccMove(s),true);
    // โครงคงที่ทุกตา (UX_PLAY 3): แถบผู้เล่น → กองกลาง → บรรทัดสถานะ → แถวปุ่ม (ช่องแถบยืนยัน) → มือ · ตัวเลือกสี = แผงลอยเหนือแถวปุ่ม
    let hint=c.locked?"":L("handH",v.hand.length),acts=`<div id="pr-dock-slot"></div>`,pick="";
    if(can){
      if(v.ph==="drawn")hint=L("drawnHint");else if(v.pend)hint=ok.length?L("stackHint",v.pend):L("mustTake",v.pend);else hint=ok.length?L("pickHint"):L("noCard");
      pick=s.id>=0&&g.wild(s.id)?ccColsHTML(s):"";
      acts+=v.ph==="drawn"?`<button type="button" class="btn ghost" id="cc-keep">✋ ${esc(L("keepBtn"))}</button>`
        :`<button type="button" class="btn ${ok.length?"ghost":""} cc-draw" id="cc-draw">${v.pend?"📥 "+esc(L("takeBtn",v.pend)):"🂠 "+esc(L("drawBtn"))}</button>`}
    const hand=`<div class="cc-hand${can?"":" off"}" id="cc-hand" role="group" aria-label="${esc(L("handH",v.hand.length))}">${v.hand.map(id=>{const pl=can&&ok.includes(id),on=s.id===id;
      return `<button type="button" class="cc-c${pl?" pl":""}${v.drawn===id?" nw":""}" data-id="${id}" aria-pressed="${on}"${pl?"":" disabled"}>${ccCard(id)}</button>`}).join("")}</div>`;
    return `${ccSeats(c,true)}${table}<p class="pr-status cc-hint${can?" me":""}" role="status">${esc(hint)}</p><div class="pr-acts" id="cc-acts">${acts}${pick}</div>${hand}`},
  bind(c){{const sp=document.getElementById("cc-strip"),t=sp&&sp.querySelector(".turn");if(t)sp.scrollLeft=Math.max(0,t.offsetLeft-sp.clientWidth/2+t.offsetWidth/2)}
    const h=document.getElementById("cc-hand"),v=c.v;if(!h||!v||!v.hand)return;const s=ccSel(c),g=ccG();
    const redraw=()=>{const x=document.querySelector(".cc-cols");h.querySelectorAll("[data-id]").forEach(b=>b.setAttribute("aria-pressed",String(+b.dataset.id===s.id)));
      if(x)x.querySelectorAll("[data-col]").forEach(b=>b.setAttribute("aria-pressed",String(+b.dataset.col===s.col)));c.set(ccMove(s),true);const ok=document.getElementById("dd-ok");if(ok)ok.textContent=GM.okLabel(c)};
    h.querySelectorAll("[data-id]").forEach(b=>b.onclick=()=>{if(b.disabled)return;const id=+b.dataset.id;s.id=s.id===id?-1:id;if(s.id<0||!g.wild(s.id))s.col=-1;
      const w=s.id>=0&&g.wild(s.id),x=document.querySelector(".cc-cols");if(w&&!x)ccColsInline(c,s,redraw);else if(!w&&x)x.remove();
      Sound.play("pick");redraw()});
    document.querySelectorAll(".cc-cols [data-col]").forEach(b=>b.onclick=()=>{s.col=+b.dataset.col;Sound.play("click");redraw()});
    const d=document.getElementById("cc-draw");if(d)d.onclick=()=>{s.id=-1;c.submit([-1])};
    const k=document.getElementById("cc-keep");if(k)k.onclick=()=>{s.id=-1;c.submit([-2])};
    redraw()},
  fx(c){const ev=c.v&&c.v.ev||{};
    if(ev.end){c.snd("cardSweep");c.stage(600,()=>c.snd("sting"));if(c.i>=0&&ev.end.w===c.i)c.stage(1300,()=>c.snd("win"));return}
    if(ev.hit||ev.take){c.snd("cardDeal");c.stage(200,()=>c.snd("cardDeal"));return}
    if(ev.c!=null){c.snd("cardSlap");if(ev.one)c.stage(500,()=>c.snd("sting"));return}
    if(ev.drew){c.snd("cardDeal");return}
    c.snd("click")},
  rulesArt(){const g=ccG(),f=(c,v)=>g.DECK.findIndex(x=>x[0]===c&&x[1]===v);return `<div class="ra cc-ra">${ccCard(f(0,7),"sm")}<b>→</b>${ccCard(f(0,3),"sm")}<b>→</b>${ccCard(f(2,3),"sm")}<b>→</b>${ccCard(f(4,g.WILD),"sm",1)}</div>`},
  I:{th:{title:"ไพ่สีป่วน",tagline:"เกมไพ่สีของ Beepbloom ลงไพ่ให้สีหรือเลขตรงกัน ป่วนเพื่อนด้วยไพ่ข้าม กลับทิศ +2 และไพ่สายรุ้ง ใครหมดมือก่อนชนะ เล่นบนมือถือ 2–10 คน",
      pitch:["📱 ทุกคนใช้มือถือตัวเอง ไพ่ในมือเป็นความลับ","🌈 ไพ่สายรุ้งเปลี่ยนสีได้ · +2 +4 ป่วนคนถัดไป","🖥️ จอใหญ่โชว์ใบบนกอง สีตอนนี้ และจำนวนไพ่ที่เหลือของทุกคน"],
      how:["แจกคนละ 7 ใบ เปิดไพ่เลขหนึ่งใบเป็นกองกลาง","ตาของคุณ ลงไพ่ที่สีตรงกับสีตอนนี้ หรือเลข/สัญลักษณ์ตรงกับใบบนกอง · ไพ่สายรุ้งลงได้ทุกเมื่อแล้วเลือกสีใหม่","ไม่มีไพ่ลง กดจั่ว 1 ใบ ถ้าใบที่จั่วลงได้ จะลงทันทีหรือเก็บไว้ก็ได้","⦸ ข้าม: คนถัดไปไม่ได้เล่น · ⇄ กลับทิศ (เล่น 2 คน = ข้าม) · +2: คนถัดไปจั่ว 2 และไม่ได้เล่น · สายรุ้ง +4: เลือกสี แล้วคนถัดไปจั่ว 4 และไม่ได้เล่น","ตัวเลือกซ้อน +2/+4: โดน +2 จะซ้อน +2 หรือ +4 ต่อก็ได้ (โดน +4 ซ้อนได้แค่ +4) คนที่ซ้อนไม่ได้ต้องรับทั้งหมด","ทิ้งไพ่หมดมือก่อนชนะรอบ · หมดเวลา ระบบจั่วให้"],
      scoreRule:"ผู้ชนะรอบได้แต้มเท่าจำนวนไพ่ที่เหลือในมือคนอื่นรวมกัน · รวมทุกรอบ · โหมดวงเหล้า: คนที่เหลือไพ่มากสุดจิบ 2 (ดื่มอย่างรับผิดชอบ น้ำเปล่าก็ได้)",
      tips:["เก็บไพ่สายรุ้งไว้ตอนท้าย ใช้เปลี่ยนเป็นสีที่คุณมีเยอะ","เห็นใครเหลือ 1 ใบ ใช้ +2 หรือข้ามใส่เขา","แต้มนับจากจำนวนใบที่เหลือ ไม่ใช่เลขบนไพ่ ไม่ต้องรีบทิ้งเลขใหญ่","ทุกใบมีรูปทรงกำกับสี ★ ● ▲ ■ ดูง่ายแม้แยกสีลำบาก"],
      roundsL:"จำนวนรอบ",roundsS:"รอบละราว 3–6 นาที",roundsN:n=>`${n} รอบ`,roundOf:(a,b)=>`รอบ ${a}/${b}`,stackL:"ซ้อน +2/+4",stackS:"โดน +2/+4 ซ้อนต่อให้คนถัดไปได้ ซ้อนไม่ได้รับทั้งหมด",sipL:"โหมดวงเหล้า",sipS:"จบรอบ คนเหลือไพ่มากสุดจิบ 2 · ดื่มอย่างรับผิดชอบ น้ำเปล่าก็ได้",
      cols:["เขียว","ฟ้า","ม่วง","ส้ม"],kinds:["ข้าม","กลับทิศ","+2","สายรุ้ง","สายรุ้ง +4"],
      playBtn:"ลงไพ่",pickColFirst:"เลือกสีก่อน",drawBtn:"จั่ว 1 ใบ",takeBtn:n=>`รับ +${n}`,keepBtn:"เก็บไว้ ไม่ลง",turnT:"ตานี้",oneB:"เหลือใบเดียว!",cardsN:n=>`${n} ใบ`,handH:n=>`ไพ่ในมือ (${n})`,deckA:n=>`กองจั่วเหลือ ${n} ใบ`,
      nowCol:"สีตอนนี้",dirCw:"ตามเข็ม",dirCcw:"ทวนเข็ม",pickCol:"เลือกสีใหม่:",
      pickHint:"แตะไพ่ที่สว่างเพื่อเลือก แล้วกดลงไพ่",noCard:"ไม่มีไพ่ลงได้ กดจั่ว 1 ใบ",drawnHint:"ใบที่จั่วมาลงได้! ลงเลยหรือเก็บไว้",stackHint:n=>`โดน +${n}! ซ้อนต่อ หรือกดรับ`,mustTake:n=>`โดน +${n} ไม่มีไพ่ซ้อน กดรับเลย`,
      hitT:(n,k)=>`${n} โดนจั่ว ${k} ใบ ข้ามตา`,tookT:(n,k)=>`${n} รับ ${k} ใบ`,skipT:n=>`${n} โดนข้าม`,revT:"กลับทิศแล้ว",pendT:n=>`ซ้อนแล้ว! รวม +${n}`,pickedT:n=>`${n} เปลี่ยนเป็น`,drewT:n=>`${n} จั่ว 1 ใบ`,keptT:n=>`${n} เก็บไพ่ไว้`,oneT:n=>`${n} เหลือใบเดียว!`,
      waitTurn:n=>`ตาของ ${n}`,roundEnd:(r,n)=>`จบรอบ ${r} · ${n} หมดมือก่อน!`,capT:"เล่นนานเกินกำหนด คนไพ่น้อยสุดชนะ",outT:"หมดมือ",leftN:n=>`เหลือ ${n} ใบ`,sipN:n=>`จิบ ${n}`,sipNote:"ดื่มอย่างรับผิดชอบ น้ำเปล่าก็ได้"},
    en:{title:"COLOR CHAOS",tagline:"Beepbloom's own color card game: match the color or number, mess with friends using Skip, Reverse, +2 and Rainbow cards, and empty your hand first. 2–10 players on their own phones.",
      pitch:["📱 Everyone uses their own phone, hands stay secret","🌈 Rainbow cards change the color · +2 and +4 hit the next player","🖥️ The big screen shows the top card, the current color and everyone's card count"],
      how:["Everyone gets 7 cards; one number card starts the pile","On your turn, play a card matching the current color, or the number/symbol on the top card · Rainbow cards can be played any time and you pick the new color","Can't play? Draw 1 card. If it fits you may play it right away or keep it","⦸ Skip: next player misses a turn · ⇄ Reverse (with 2 players it acts as Skip) · +2: next player draws 2 and misses a turn · Rainbow +4: pick a color, next player draws 4 and misses a turn","Stacking option: hit by +2 you may stack a +2 or +4 (on a +4 only a +4); whoever can't stack takes them all","First to empty their hand wins the round · out of time: you draw automatically"],
      scoreRule:"The round winner scores 1 point for every card left in other players' hands · added up over all rounds · Drinking mode: whoever holds the most cards sips 2 (drink responsibly, water is fine)",
      tips:["Save Rainbow cards for the end and switch to the color you hold most","Someone down to 1 card? Hit them with +2 or Skip","Every card has a shape for its color ★ ● ▲ ■, easy to read even if colors are hard to tell apart","Points count cards left, not numbers, so no need to rush out big numbers"],
      roundsL:"Rounds",roundsS:"About 3–6 minutes per round",roundsN:n=>`${n} rounds`,roundOf:(a,b)=>`Round ${a}/${b}`,stackL:"Stack +2/+4",stackS:"Pass a +2/+4 on by stacking; if you can't, take them all",sipL:"Drinking mode",sipS:"End of round: most cards left sips 2 · drink responsibly, water is fine",
      cols:["Lime","Sky","Grape","Peach"],kinds:["Skip","Reverse","+2","Rainbow","Rainbow +4"],
      playBtn:"Play card",pickColFirst:"Pick a color first",drawBtn:"Draw 1",takeBtn:n=>`Take +${n}`,keepBtn:"Keep it",turnT:"turn",oneB:"Last card!",cardsN:n=>`${n} cards`,handH:n=>`Your hand (${n})`,deckA:n=>`${n} cards left to draw`,
      nowCol:"Current color",dirCw:"clockwise",dirCcw:"counter-clockwise",pickCol:"Pick a new color:",
      pickHint:"Tap a bright card, then press Play card",noCard:"Nothing fits, draw 1",drawnHint:"The card you drew fits! Play it or keep it",stackHint:n=>`Hit with +${n}! Stack one or take them`,mustTake:n=>`Hit with +${n} and nothing to stack: take them`,
      hitT:(n,k)=>`${n} draws ${k} and misses a turn`,tookT:(n,k)=>`${n} took ${k}`,skipT:n=>`${n} is skipped`,revT:"Direction reversed",pendT:n=>`Stacked! +${n} total`,pickedT:n=>`${n} switched to`,drewT:n=>`${n} drew 1`,keptT:n=>`${n} kept the card`,oneT:n=>`${n} is on their last card!`,
      waitTurn:n=>`${n}'s turn`,roundEnd:(r,n)=>`Round ${r} over · ${n} went out first!`,capT:"Round ran too long: fewest cards wins",outT:"out",leftN:n=>`${n} left`,sipN:n=>`sip ×${n}`,sipNote:"Drink responsibly, water is fine"}}};
// สายรุ้ง: ตัวเลือกสี = แผงลอยเหนือแถวปุ่ม (.pr-pop) โผล่ทันทีที่แตะไพ่ ไม่ดันมือไพ่
const ccColsHTML=s=>`<div class="cc-cols pr-pop" role="group" aria-label="${esc(L("pickCol"))}"><b>${esc(L("pickCol"))}</b>${[0,1,2,3].map(k=>`<button type="button" class="cc-cb k${k}" data-noicon data-col="${k}" aria-pressed="${s.col===k}"><i aria-hidden="true">${CC_SH[k]}</i>${esc(L("cols")[k])}</button>`).join("")}</div>`;
function ccColsInline(c,s,redraw){const a=document.getElementById("cc-acts");if(!a)return;a.insertAdjacentHTML("beforeend",ccColsHTML(s));const d=a.querySelector(".cc-cols");
  d.querySelectorAll("[data-col]").forEach(b=>b.onclick=()=>{s.col=+b.dataset.col;Sound.play("click");redraw()});d.querySelector("button").focus({preventScroll:true})}
