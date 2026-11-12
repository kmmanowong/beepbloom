// ===================== ROUND PAW PARTY · ไพ่ปาร์ตี้ 3 เกม (มือถือเครื่องเดียว ผลัดกันเปิด) =====================
// 🃏 ไพ่สั่งทำ (#/act) · 🤫 จริงหรือกล้า (#/tod) · 🏆 ไพ่ท้าทาย (#/chal) · 🙋 ไพ่เคยไม่เคย (#/nh)
// เนื้อหา: pc_decks_data.js (DECKS · DECK_CATS · DECK_LAB) · ภาพ: art/dk-<เกม>-back/front.webp · กรอบข้อความบนหน้าไพ่: pc_decks_meta.js (DECK_ART)
// ข้าม/ไม่สำเร็จ = โดนบทลงโทษตามที่ตั้งวง (จิบ · ภารกิจ · แต้มโทษ) · สถานะเก็บในเครื่อง (pcDeck) · ใช้ var เพราะ route() ตอนโหลดหน้าเรียกก่อนบรรทัดเหล่านี้
var DKS=null,DECK_GAMES=["act","tod","chal","nh"],DKT=0;
// ภาพไพ่ของเกมที่ยังไม่มีภาพเฉพาะ: ใช้ภาพของเกมอื่นแทน (มีภาพ dk-nh-back/front แล้วลบ nh ออก)
var DK_ART_ALIAS={};
function dkArt(g){return DK_ART_ALIAS[g]||g}
try{DKS=store.get("pcDeck",null)}catch(e){}
function saveDK(){if(DKS)store.set("pcDeck",DKS);else store.del("pcDeck")}
var DKI={th:{turn:n=>`ตาของ ${n}`,tap:"แตะไพ่เพื่อเปิด",open:"เปิดไพ่",truth:"🤫 จริง",dare:"🔥 กล้า",tT:"TRUTH · จริง",tD:"DARE · กล้า",pickTD:"เลือกเลย จะตอบความจริง หรือกล้าทำ? (แตะไพ่ = สุ่มให้)",tapTD:"แตะไพ่เพื่อสุ่มจริงหรือกล้า",
    done:"✓ ทำแล้ว",skip:"ข้าม",noDare:"ไม่กล้า",ok:"✓ สำเร็จ",fail:"✗ ไม่สำเร็จ",timer:s=>`⏱ เริ่มจับเวลา ${s} วิ`,left:s=>`เหลือ ${s} วิ`,timeUp:"หมดเวลา!",
    good:n=>`เยี่ยม! ${n} ผ่านไปได้`,star:n=>`🏆 ${n} ได้ดาว`,got:(n,p)=>`${n} ${p}`,next:"คนถัดไป ›",cards:n=>`เปิดไปแล้ว ${n} ใบ`,stars:"ดาว",
    nhHead:"ฉันไม่เคย…",nhRead:n=>`${n} อ่านไพ่ให้ทุกคนฟัง`,nhWho:"ใครเคยทำ? แตะชื่อให้ครบ (ต้องซื่อสัตย์นะ)",nhNone:"ไม่มีใครเคย",nhSum:n=>`สรุป · เคย ${n} คน ›`,
    nhGot:p=>`คนที่เคยทำ โดนคนละ ${p}`,nhNobody:n=>`ไม่มีใครเคยเลย! ${n} คนอ่านโดนแทน`,nhStory:n=>`🎤 ${n} เล่าเรื่องนี้ให้ฟังหน่อย!`,nhAll:"ทุกคนเคยหมด! 🍻"},
  en:{turn:n=>`${n}'s turn`,tap:"Tap the card to flip",open:"Flip a card",truth:"🤫 Truth",dare:"🔥 Dare",tT:"TRUTH",tD:"DARE",pickTD:"Your pick: tell the truth, or take the dare? (tap the card for a random one)",tapTD:"Tap the card for a random truth or dare",
    done:"✓ Done",skip:"Skip",noDare:"Chicken out",ok:"✓ Made it",fail:"✗ Failed",timer:s=>`⏱ Start ${s}s timer`,left:s=>`${s}s left`,timeUp:"Time's up!",
    good:n=>`Nice! ${n} pulled it off`,star:n=>`🏆 ${n} earns a star`,got:(n,p)=>`${n} ${p}`,next:"Next player ›",cards:n=>`${n} cards flipped`,stars:"stars",
    nhHead:"Never have I ever…",nhRead:n=>`${n} reads the card out loud`,nhWho:"Who has done it? Tap every name (be honest!)",nhNone:"Nobody has",nhSum:n=>`Done · ${n} ha${n===1?"s":"ve"} ›`,
    nhGot:p=>`Everyone who has: ${p} each`,nhNobody:n=>`Nobody has! ${n}, the reader, takes it instead`,nhStory:n=>`🎤 ${n}, tell us the story!`,nhAll:"Everyone has! 🍻"}};
// ---------- เสียงเฉพาะ 3 เกม: ไพ่สั่งทำ = ไฟฟ้า/ตราประทับ · จริงหรือกล้า = กลองรัว/ระฆัง/ไฟ/ไก่ · ไพ่ท้าทาย = เกมโชว์/แตร ----------
var DFX=(function(){let c=null,nb=null;const ac=()=>{if(!Sound.on)return null;try{c=c||new (window.AudioContext||window.webkitAudioContext)();if(c.state==="suspended")c.resume()}catch(e){return null}return c};
  function tone(f,d,type,vol,when,slide){const x=ac();if(!x)return;const t0=x.currentTime+(when||0),o=x.createOscillator(),g=x.createGain();o.type=type||"sine";o.frequency.setValueAtTime(f,t0);if(slide)o.frequency.exponentialRampToValueAtTime(slide,t0+d);
    g.gain.setValueAtTime(.0001,t0);g.gain.exponentialRampToValueAtTime(vol||.06,t0+.01);g.gain.exponentialRampToValueAtTime(.0001,t0+d);o.connect(g).connect(x.destination);o.start(t0);o.stop(t0+d+.03)}
  function noise(d,vol,when,type,from,to,q){const x=ac();if(!x)return;if(!nb){nb=x.createBuffer(1,x.sampleRate,x.sampleRate);const a=nb.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}
    const t0=x.currentTime+(when||0),s=x.createBufferSource(),fl=x.createBiquadFilter(),g=x.createGain();s.buffer=nb;fl.type=type||"bandpass";fl.Q.value=q||1;fl.frequency.setValueAtTime(from,t0);if(to)fl.frequency.exponentialRampToValueAtTime(to,t0+d);
    g.gain.setValueAtTime(.0001,t0);g.gain.exponentialRampToValueAtTime(vol,t0+d*.25);g.gain.exponentialRampToValueAtTime(.0001,t0+d);s.connect(fl).connect(g).connect(x.destination);s.start(t0,Math.random()*.4);s.stop(t0+d+.05)}
  return {
    // 🃏 ไพ่สั่งทำ: ช็อตไฟฟ้าซี๊ด + แตกประกาย · ตราประทับปั้ก · บัซเซอร์
    zap(){tone(90,.32,"sawtooth",.05,0,1400);tone(140,.28,"square",.025,.02,2200);for(let i=0;i<6;i++)noise(.04,.07,.04+i*.045,"highpass",5000,0,.6);noise(.35,.05,0,"bandpass",800,6000,2)},
    stamp(){tone(120,.16,"sine",.16,0,55);noise(.09,.14,0,"lowpass",900,0,.7);tone(1568,.18,"triangle",.04,.08);tone(2093,.22,"triangle",.035,.14)},
    buzz(){tone(110,.42,"square",.05);tone(116,.42,"sawtooth",.04)},
    // 🤫 จริงหรือกล้า: กลองรัวลุ้น · จริง = ระฆังใสลึกลับ · กล้า = ไฟลุกฟู่ว · ทำได้ = เชียร์ · ไม่กล้า = ไก่กุ๊ก ๆ
    roll(ms){const n=Math.round(ms/45);for(let i=0;i<n;i++)noise(.05,.05+.06*i/n,i*.045,"bandpass",180+120*i/n,0,.9);tone(70,.25,"sine",.12,ms/1000)},
    truth(){[880,1175,1568,1319].forEach((f,i)=>tone(f,.9,"sine",.045,i*.12));tone(440,1.2,"triangle",.025,0,330)},
    dare(){noise(.7,.16,0,"lowpass",300,3800,.8);noise(.5,.08,.15,"bandpass",1200,600,1.5);tone(82,.5,"sawtooth",.05,0,165);tone(55,.6,"sine",.12,.05)},
    cheer(){[523,659,784,1047].forEach((f,i)=>tone(f,.18,"triangle",.06,i*.07));noise(.6,.05,.1,"bandpass",2500,4000,.6)},
    chicken(){[0,.16,.3].forEach((w,i)=>{tone(i===2?820:640,.09,"square",.04,w,i===2?1100:900);tone(i===2?1640:1280,.05,"square",.02,w+.03)})},
    // 🏆 ไพ่ท้าทาย: หมุนวืด + ทาดา · ดาวกระจาย + แตรฉลอง · แตรเศร้าวาวา · หมดเวลาออด
    tada(){noise(.45,.08,0,"bandpass",600,3200,1.2);[392,523,659].forEach((f,i)=>tone(f,.14,"square",.035,.35+i*.07));tone(784,.5,"square",.04,.56);tone(1568,.5,"triangle",.03,.56)},
    fanfare(){[523,523,523,659,784].forEach((f,i)=>tone(f,i<3?.11:.3,"square",.04,i<3?i*.12:.36+(i-3)*.18));[1047,1319,1568,2093].forEach((f,i)=>tone(f,.25,"triangle",.025,.75+i*.06))},
    wah(){[392,370,349,294].forEach((f,i)=>tone(f,i<3?.32:.75,"sawtooth",.045,i*.34,i<3?f*.94:f*.8))},
    horn(){tone(220,.6,"square",.06);tone(277,.6,"square",.045)},
    // 🙋 เคยไม่เคย: หัวใจเต้นเร็วขึ้นเรื่อย ๆ ระหว่างลุ้น · เปิดไพ่ = ป๊อปวิ้ง · มีคนเคย = แตรขำ ๆ · ไม่มีใครเคย = เชียร์
    // 11 พ.ย. 2569: เดิมใช้ไซน์ 64–72 Hz ล้วน ลำโพงมือถือเล่นไม่ออก (เงียบ) → ตุบด้วยเสียงทุ้มที่มีฮาร์มอนิก + เสียงเคาะ + เสียงลมไต่ขึ้นตลอดช่วงลุ้น
    // ตุบ: ทุ้ม + ฮาร์มอนิกกลาง (ลำโพงโน้ตบุ๊ก/มือถือได้ยิน) + เคาะไม้ · ลมไต่ขึ้นเป็นท่อนสั้น ๆ ต่อกัน (บัฟเฟอร์ noise ยาวแค่ 1 วิ)
    beat(ms){const T=ms/1000;let w=0,g=.42;while(w<T-.12){const v=.6+.4*Math.min(1,w/T);
        noise(.08,.22*v,w,"lowpass",420,0,.8);tone(170,.14,"triangle",.11*v,w,95);tone(340,.09,"triangle",.06*v,w,190);tone(1250,.035,"triangle",.035*v,w);
        noise(.06,.14*v,w+.16,"lowpass",380,0,.8);tone(150,.1,"triangle",.08*v,w+.16,90);tone(300,.07,"triangle",.045*v,w+.16,170);w+=g;g=Math.max(.19,g*.86)}
      const n=Math.max(1,Math.round(T/.3));for(let i=0;i<n;i++)noise(.34,.03+.05*i/n,i*.3,"bandpass",500+2200*i/n,700+2200*(i+1)/n,1.4)},
    lift(){tone(330,.18,"triangle",.07,0,660);noise(.22,.09,0,"bandpass",900,2600,1.1)},
    pop(){tone(523,.12,"triangle",.05);tone(784,.14,"triangle",.05,.07);tone(1175,.32,"triangle",.045,.15);noise(.3,.05,.12,"highpass",4000,0,.7)}}})();
function DL(k,...a){const v=(DKI[UI]||DKI.th)[k];return typeof v==="function"?v(...a):v}
// หมวด: funny เป็นหมวดเฉพาะไพ่ปาร์ตี้ · หมวดอื่นใช้ป้ายเดียวกับธีมเดิม (เพื่อน โรงเรียน แฟน 18+ 18+ แตะตัว)
function deckCatLab(k){return k==="funny"&&typeof DECK_LAB!=="undefined"?(DECK_LAB[UI]||DECK_LAB.th).funny:TH(k)}
// หมวดของแต่ละเกม: เคยไม่เคยไม่มีหมวด "18+ แตะตัว" (ไม่ใช่เกมแตะตัว) → เลือกหมวดนั้นไว้ = ใช้ 18+
function deckCatsFor(g){const all=typeof DECK_CATS!=="undefined"?DECK_CATS:["funny"];if(g!=="nh")return all;const src=typeof DECKS!=="undefined"&&DECKS.nh&&(DECKS.nh[UI]||DECKS.nh.th);return all.filter(k=>src?!!src[k]:k!=="touch")}
function deckCat(g){const c=deckCatsFor(g||SET.game);if(c.includes(SET.dtheme))return SET.dtheme;return SET.dtheme==="touch"&&c.includes("adult")?"adult":"funny"}
function newDeck(g,names){return {g,names,mode:SET.mode,cat:deckCat(g),turn:0,hits:names.map(()=>0),wins:names.map(()=>0),used:{},card:null,res:null,n:0}}
function deckSrc(D,pile){const G=DECKS[D.g],lang=G[UI]||G.th,c=lang[D.cat]||lang.funny;return pile?c[pile]:c}
// สุ่มไพ่ไม่ซ้ำจนหมดกอง แล้วสับใหม่ · เก็บแค่ตำแหน่ง (สลับภาษาแล้วข้อความเปลี่ยนตาม)
function deckDraw(D,pile){D.fx="flip";const list=deckSrc(D,pile),key=pile||"x",used=D.used[key]||(D.used[key]=[]);if(used.length>=list.length)used.length=0;
  let i;do{i=C.rnd(list.length)}while(used.includes(i));used.push(i);
  const others=D.names.map((_,k)=>k).filter(k=>k!==D.turn);D.card={i,pile:pile||"",p:others.length?pickOne(others):-1};D.res=null;D.n++}
function deckItem(D){const c=D.card;if(!c)return {txt:"",sec:0};let it=deckSrc(D,c.pile)[c.i];if(it==null)it=deckSrc(D,c.pile)[0];let sec=0;if(Array.isArray(it)){sec=+it[1]||0;it=it[0]}
  return {txt:String(it).replace(/\{p\}/g,c.p>=0?D.names[c.p]:(UI==="th"?"คนข้าง ๆ":"the player next to you")),sec}}
function deckTitle(g){return L({act:"gAct",tod:"gTod",chal:"gChal",nh:"gNh"}[g])[0].replace(/^\S+\s/,"")}
function deckEnd(){clearInterval(DKT);DKS=null;saveDK();go("home")}
function renderDeck(g){if(!DKS||DKS.g!==g){SET.game=g;saveSet();go("setup");return}show(g);DECK_GAMES.forEach(x=>{if(x!==g)$("v-"+x).innerHTML=""});   // 3 เกมใช้ id ชุดเดียวกัน: ล้างหน้าเกมอื่นที่ซ่อนอยู่ กันปุ่มผูกผิดตัว
  const D=DKS,el=$("v-"+g),A=(typeof DECK_ART!=="undefined"&&DECK_ART[dkArt(g)])||{ar:.72,panel:{l:6,t:15,r:6,b:7}},P=A.panel,cl=deckCatLab(D.cat),it=deckItem(D);
  clearInterval(DKT);
  const chip=D.card?(g==="tod"?DL(D.card.pile==="t"?"tT":"tD"):g==="nh"?DL("nhHead"):`${cl.e} ${cl.t}`):"";
  const fx0=D.fx,fx=D.fx?` fx-${D.fx}`:"";D.fx=null;
  // ผลของไพ่ใบนี้ (ผ่าน/โดน · ภารกิจ · คนเล่าเรื่อง) วางเป็นแถบบนหน้าไพ่
  let rib="",live=it.txt,tray="",tap="",bar=[];
  if(D.res&&g==="nh"){const r=D.res,who=r.who||[];
    rib=`<div class="pc-pen dk-res${who.length?"":" ok"}">${who.length?`${D.mode==="sip"?miniCup("cup-spill"):""}<b>${esc(who.length===D.names.length?DL("nhAll")+" ":"")}${esc(DL("nhGot",penM(D,1)))}</b><span class="dk-wl">${who.map(i=>`<span>${esc(D.names[i])}</span>`).join("")}</span>`:`<b>${esc(DL("nhNobody",D.names[D.turn]))} · ${esc(penM(D,1))}</b>`}</div>`
      +`${r.dare?`<div class="pc-cat"><small>${esc(L("dareFor",who.length?who.map(i=>D.names[i]).join(", "):D.names[D.turn]))}</small><b>${esc(r.dare)}</b></div>`:""}${r.story>=0?`<p class="dk-story">${esc(DL("nhStory",D.names[r.story]))}</p>`:""}`;
    live=who.length?DL("nhGot",penM(D,1))+": "+who.map(i=>D.names[i]).join(", "):DL("nhNobody",D.names[D.turn]);tap=DL("next")}
  else if(D.res){const nm=D.names[D.turn],dare=D.res.dare;
    rib=`<div class="pc-pen dk-res${D.res.ok?" ok":""}">${D.res.ok?`<b>${esc(g==="chal"?DL("star",nm):DL("good",nm))}</b>`:`${D.mode==="sip"?miniCup("cup-spill"):""}<b>${esc(DL("got",nm,penM(D,1)))}</b>`}</div>${dare?`<div class="pc-cat"><small>${esc(L("dareFor",nm))}</small><b>${esc(dare)}</b></div>`:""}`;
    live=D.res.ok?(g==="chal"?DL("star",nm):DL("good",nm)):DL("got",nm,penM(D,1));tap=DL("next")}
  else if(!D.card){tap=g==="tod"?DL("tapTD"):DL("open");live="";
    if(g==="tod")tray=`<p class="fz-q">${esc(DL("pickTD"))}</p><div class="pc-row dk-td"><button class="btn dk-t" id="dk-t" type="button">${esc(DL("truth"))}</button><button class="btn dk-d" id="dk-d" type="button">${esc(DL("dare"))}</button></div>`}
  else if(g==="nh"){const sel=D.sel||[];tap=sel.length?DL("nhSum",sel.length):DL("nhNone");
    tray=`<p class="fz-q">${esc(DL("nhWho"))}</p><div class="dk-who" role="group" aria-label="${esc(DL("nhWho"))}">${D.names.map((n,i)=>`<button type="button" class="dk-wn${sel.includes(i)?" on":""}" data-w="${i}" aria-pressed="${sel.includes(i)}">${esc(n)}</button>`).join("")}</div>`
      +`<div class="pc-row"><button class="btn ghost" id="dk-none" type="button">${esc(DL("nhNone"))}</button><button class="btn" id="dk-sum2" type="button"${sel.length?"":" disabled"}>${esc(DL("nhSum",sel.length))}</button></div>`}
  else{tap=g==="chal"?DL("ok"):DL("done");
    // ข้าม/ไม่กล้า/ไม่สำเร็จ + จับเวลา ย้ายไปแถบไอคอน (แตะไพ่ = ทำแล้ว/สำเร็จ · ปุ่ม ✓ เดิมยังอยู่ในแถบ)
    bar=[{id:"dk-no",ic:"✗",t:g==="chal"?DL("fail"):g==="tod"?DL("noDare"):DL("skip"),pri:1,cls:"no"},it.sec?{id:"dk-tmr",ic:"⏱",t:DL("timer",it.sec),lab:it.sec+"s"}:null,{id:"dk-yes",ic:"✓",t:g==="chal"?DL("ok"):DL("done"),pri:1}]}
  const card=`<div class="dk-card g-${g}${D.card?" up"+(g==="tod"?" "+(D.card.pile==="t"?"pt":"pd"):""):""}${fx}${rib?" has-res":""}" id="dk-card" style="--ar:${A.ar}" role="button" tabindex="0" aria-label="${esc(noIc(tap))}">
      <span class="dk-glow" aria-hidden="true"></span><div class="dk-in"><img class="dk-f dk-back" src="${artSrc("dk-"+dkArt(g)+"-back")}" alt="" width="460" height="640" draggable="false">
      <div class="dk-f dk-front"><img src="${artSrc("dk-"+dkArt(g)+"-front")}" alt="" width="460" height="640" draggable="false">
        <div class="dk-panel" style="left:${P.l}%;top:${P.t}%;right:${P.r}%;bottom:${P.b}%">${D.card?`<span class="dk-chip${g==="tod"?" "+(D.card.pile==="t"?"t":"d"):""}">${esc(chip)}</span><p class="dk-txt${it.txt.length>70?" long":""}${it.txt.length>130?" xlong":""}">${esc(it.txt)}</p>${it.sec?`<output class="dk-tm" id="dk-tm">${esc(DL("left",it.sec))}</output>`:""}`:""}</div></div></div>
      <div class="fz-ov dk-ov">${rib?`<div class="fz-pl dk-rib">${rib}</div>`:""}${tap&&!(D.card&&!D.res&&g==="nh"&&!(D.sel||[]).length)?fzHint(tap):""}</div></div>`;
  const stars=g==="chal"&&D.wins.some(Boolean)?`<p class="small muted dk-stars">🏆 ${D.names.map((n,i)=>D.wins[i]?`${esc(n)} ${D.wins[i]}`:"").filter(Boolean).join(" · ")}</p>`:"";
  el.innerHTML=`<div class="fz fz-one dk-fz${tray?" tray-on":""}" style="--fz-ar:${A.ar}">${fzHead(g==="nh"?DL("nhRead",D.names[D.turn]):DL("turn",D.names[D.turn]),`${deckTitle(g)} · ${cl.e} ${cl.t} · ${DL("cards",D.n)}`)}<div class="fz-stage">${card}</div>
    <div class="fz-tray">${tray}</div>${miniBar("dk",bar)}<div class="fz-more">${miniPlayers(D,D.turn)}${stars}<p class="pc-care small">${ADULT_TH.includes(D.cat)?"🔞 "+esc(L("consent"))+" · ":""}🥤 ${esc(L("care"))}</p></div>${fzLive(live)}</div>`;
  // ซูมไพ่ขึ้นกลางจอตอนพลิกเปิด (ลูกเล่นพลิกของแต่ละเกมเล่นต่อในไพ่ที่ซูม)
  // ซูมหลังพลิกเสร็จ (เดิมซูมพร้อมเริ่มพลิก = เห็นหลังไพ่ลอยขึ้นกลางจอ) · เวลาพลิกตามแอนิเมชันของแต่ละเกมใน pc_css.css
  // ถอดคลาส fx-flip ก่อนโคลนไปซูม (เดิมโคลนติดคลาสไปด้วย = แอนิเมชันพลิกเล่นซ้ำในไพ่ที่ซูม ดูเหมือนเปิด 2 รอบ) · .up คงหน้าไพ่ไว้
  if(fx0==="flip"){const fm=g==="act"?850:g==="tod"?(D.card&&D.card.pile==="t"?1400:950):1300,cid=D.n;setTimeout(()=>{if(DKS===D&&D.n===cid&&!D.res&&VIEW===g){const cc=$("dk-card");if(cc)cc.classList.remove("fx-flip");fzFocus(cc,{ms:g==="nh"||g==="tod"?1500:1400})}},fm)}
  const flip=pile=>{if(DKS.busy)return;const go2=()=>{DKS.busy=false;deckDraw(D,pile);D.sel=[];saveDK();if(g==="nh"){Sound.play("cardFlip");setTimeout(()=>DFX.pop(),reducedMotion()?0:380)}else if(g==="act"){Sound.play("cardSlap");DFX.zap()}else if(g==="tod")(pile==="t"?DFX.truth:DFX.dare)();else DFX.tada();renderDeck(g)};
    const rm=matchMedia("(prefers-reduced-motion: reduce)").matches;
    if(g==="tod"&&!rm){DKS.busy=true;const c=$("dk-card");if(c)c.classList.add("fx-roll",pile==="t"?"pt":"pd");DFX.roll(1100);setTimeout(go2,1120)}
    // เคยไม่เคย: แตะไพ่แล้วไพ่ลอยขึ้น สั่นแรงขึ้นเรื่อย ๆ พร้อมเสียงหัวใจเต้น ราว 1.8 วิ ค่อยพลิกเปิด (ให้ทุกคนได้ลุ้น)
    // กดปุ๊บต้องมีเสียงทันที: เสียงหยิบไพ่ + วืดไพ่ลอยขึ้น แล้วค่อยหัวใจเต้น
    else if(g==="nh"&&!rm){DKS.busy=true;const c=$("dk-card");if(c)c.classList.add("fx-sus");const o2=$("dk-open");if(o2)o2.disabled=true;Sound.play("cardDraw");DFX.lift();DFX.beat(1800);setTimeout(go2,1800)}else go2()};
  // แตะไพ่เพื่อเปิด · จริงหรือกล้า: แตะไพ่ = สุ่มให้ว่าได้จริงหรือกล้า (กดปุ่มเพื่อเลือกเองได้เหมือนเดิม)
  // แตะไพ่ (หรือ Enter/Space) = ปุ่มหลักของตอนนั้น: เปิด · ทำแล้ว/สำเร็จ · สรุปคนที่เคย (ไม่มีใคร = ไม่มีใครเคย) · คนถัดไป
  const tapGo=()=>flip(g==="tod"?(C.rnd(2)?"t":"d"):"");
  fzTap($("dk-card"),()=>{if(DKS.busy)return;if(!D.card){tapGo();return}if(D.res){nextF();return}
    if(g==="nh"){const s=D.sel||[];if(s.length)nhDone(s);else{const w=el.querySelector("[data-w]");if(w)w.focus()}return}const y2=$("dk-yes");if(y2)y2.click()});
  const o=$("dk-open");if(o)o.onclick=()=>flip("");
  const t=$("dk-t");if(t)t.onclick=()=>flip("t");const d=$("dk-d");if(d)d.onclick=()=>flip("d");
  const y=$("dk-yes");if(y)y.onclick=()=>{if(g==="chal")D.wins[D.turn]++;D.res={ok:true};D.fx="ok";saveDK();(g==="act"?DFX.stamp:g==="tod"?DFX.cheer:DFX.fanfare)();renderDeck(g)};
  const n=$("dk-no");if(n)n.onclick=()=>{D.hits[D.turn]++;D.res={ok:false,dare:miniDare(D)};D.fx="no";saveDK();(g==="act"?DFX.buzz:g==="tod"?DFX.chicken:DFX.wah)();renderDeck(g)};
  // เคยไม่เคย: แตะชื่อคนที่เคย · สรุป: คนที่เคยโดนบทลงโทษคนละ 1 · ไม่มีใครเคย = คนอ่านโดนแทน · สุ่ม 1 คนที่เคยมาเล่าเรื่อง
  el.querySelectorAll("[data-w]").forEach(b=>b.onclick=()=>{const i=+b.dataset.w,s=D.sel||(D.sel=[]),k=s.indexOf(i);if(k>=0)s.splice(k,1);else s.push(i);saveDK();Sound.play("click");const on=s.includes(i);b.classList.toggle("on",on);b.setAttribute("aria-pressed",String(on));const sm=$("dk-sum2");if(sm){sm.disabled=!s.length;sm.textContent=DL("nhSum",s.length)}
    const ov=el.querySelector(".dk-ov"),cd=$("dk-card");if(ov)ov.innerHTML=s.length?fzHint(DL("nhSum",s.length)):"";if(cd)cd.setAttribute("aria-label",noIc(s.length?DL("nhSum",s.length):DL("nhNone")))});
  const nhDone=who=>{who=who.slice().sort((a,b)=>a-b);const lose=who.length?who:[D.turn];lose.forEach(i=>D.hits[i]++);D.res={who,story:who.length?pickOne(who):-1,dare:miniDare(D)};D.fx=who.length?"no":"ok";saveDK();(who.length?DFX.chicken:DFX.cheer)();renderDeck(g)};
  const nn=$("dk-none");if(nn)nn.onclick=()=>nhDone([]);const s2=$("dk-sum2");if(s2)s2.onclick=()=>nhDone(D.sel||[]);
  function nextF(){D.turn=(D.turn+1)%D.names.length;D.card=null;D.res=null;D.sel=[];saveDK();Sound.play("click");renderDeck(g)}
  const tm=$("dk-tmr");if(tm)tm.onclick=()=>{let s=it.sec;tm.disabled=true;const out=$("dk-tm");Sound.play("click");
    DKT=setInterval(()=>{s--;if(!out||!out.isConnected){clearInterval(DKT);return}out.textContent=s>0?DL("left",s):DL("timeUp");out.classList.toggle("hot",s<=5);if(s<=5&&s>0)Sound.play("tick");if(s<=0){clearInterval(DKT);DFX.horn();const cc=$("dk-card");if(cc){cc.classList.remove("fx-no");void cc.offsetWidth;cc.classList.add("fx-no")}}},1000)};
  $("dk-x").onclick=()=>miniExit(deckEnd);$("dk-sum").onclick=()=>miniSummary(D,deckEnd)}

