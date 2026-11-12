// ===================== ROUND PAW PARTY · โหมดเพิ่ม (มือถือเครื่องเดียววางกลางวง) =====================
// 💣 เลขระเบิด (#/bomb) · 🃏 สูงหรือต่ำ (#/hilo) · ใช้รายชื่อ/บทลงโทษ (จิบ · ภารกิจ · แต้มโทษ)/ธีมภารกิจ จากหน้าตั้งวงเดียวกัน
// สถานะเก็บในเครื่อง (pcBomb · pcHilo) รีโหลดแล้วเล่นต่อได้ · ใช้ var เพราะ route() ตอนโหลดหน้าเรียกก่อนบรรทัดเหล่านี้ทำงาน
var BM=null,HL=null;
try{BM=store.get("pcBomb",null);HL=store.get("pcHilo",null)}catch(e){}
const saveBM=()=>{if(BM)store.set("pcBomb",BM);else store.del("pcBomb")},saveHL=()=>{if(HL)store.set("pcHilo",HL);else store.del("pcHilo")};
const penM=(S,n=1)=>L("P")[S.mode](n);
const miniDare=S=>S.mode==="dare"?pickOne(TH(S.theme).dares):"";
// แถวรายชื่อ + จำนวนครั้งที่โดน (ตาปัจจุบันไฮไลต์)
const miniPlayers=(S,cur)=>`<ol class="pc-players mini">${S.names.map((n,i)=>`<li class="${i===cur?"cur":""}"><span>${esc(n)}</span>${S.hits[i]?`<b>${S.hits[i]}</b>`:""}</li>`).join("")}</ol>`;
// แถบไอคอนของโหมดเพิ่ม: ✕ จบ · (ปุ่มเฉพาะโหมด) · 🏆 สรุป · ⛶ โหมดโชว์ (id เดิม <id>-x / <id>-sum)
const miniBar=(id,mid)=>fzBar([{id:id+"-x",ic:"←",t:L("exit"),lab:L("backPc"),cls:"fz-back"},...(mid||[]),{id:id+"-sum",ic:"🏆",t:L("sumH")}]);
const miniCup=k=>{const u=window.BB_ICONS&&window.BB_ICONS[k];return u?`<img class="pc-cup" src="${u}" alt="" width="96" height="96" draggable="false">`:""};
function miniSummary(S,onEnd){const rows=S.names.map((n,i)=>({n,h:S.hits[i]||0})).sort((a,b)=>b.h-a.h);
  const ov=overlay(`<h2>🏆 ${esc(L("sumH"))}</h2><ol class="pc-sum">${rows.map(r=>`<li><b>${esc(r.n)}</b><span>${esc(L("hitsN",r.h))}</span></li>`).join("")}</ol><div class="pc-row"><button class="btn ghost" id="ms-c" type="button">${esc(L("keepPlay"))}</button><button class="btn" id="ms-e" type="button">${esc(L("endMini"))}</button></div>`,{label:L("sumH")});
  $("ms-c").onclick=ov.close;$("ms-e").onclick=()=>{ov.close();onEnd()}}
async function miniExit(onEnd){const ok=window.BBResult&&BBResult.confirm?await BBResult.confirm({title:L("exit")+"?",text:L("exitAsk"),ok:L("exitOk"),icon:"🎉"}):confirm(L("exitAsk"));if(ok)onEnd()}
// ทุกโหมดใหม่: เริ่มจากหน้าตั้งวง (pc_app.js เรียก startMini ตอนกดเริ่ม)
function startMini(game,names){track(game+"_start",{n:names.length,mode:SET.mode});
  if(DECK_GAMES.includes(game)){DKS=newDeck(game,names);saveDK();go(game);return}
  if(game==="bomb"){BM=newBomb(names);saveBM();go("bomb")}else if(game==="hilo"){HL=newHilo(names);saveHL();go("hilo")}
  else if(game==="dice"){DC=newDice(names);saveDC();go("dice")}else{HT=newHot(names);saveHT();go("hot")}}
// ===================== 💣 เลขระเบิด =====================
const BOMB_MAX=[50,100,300];
function newBomb(names){const max=BOMB_MAX.includes(SET.bombMax)?SET.bombMax:100;return {names,mode:SET.mode,theme:SET.theme,max,lo:0,hi:max+1,secret:1+C.rnd(max),turn:0,hits:names.map(()=>0),round:1,last:null,boom:null,inp:""}}
function bombNewRound(){const B=BM,start=B.boom?(B.boom.p+1)%B.names.length:B.turn;Object.assign(B,{lo:0,hi:B.max+1,secret:1+C.rnd(B.max),turn:start,last:null,boom:null,inp:"",round:B.round+1})}
// โฟกัสการ์ด: การ์ดระเบิดใหญ่ (ช่วงเลข + เลขที่กด) · แตะการ์ด = ทาย / รอบใหม่ · แป้นตัวเลขข้างการ์ด · พิมพ์เลขจากคีย์บอร์ดได้
var BM_FX=false,BM_KEYS=false;
function renderBomb(){if(!BM){SET.game="bomb";saveSet();go("setup");return}show("bomb");const B=BM,el=$("v-bomb"),sub=noIc(L("gBomb")[0])+" · "+L("kRound",B.round);
  if(B.boom){const p=B.boom.p,d=B.boom.dare;
    el.innerHTML=`<div class="fz fz-pv bm-fz" style="--fz-ar:.8">${fzHead(L("bBoom",B.names[p]),sub)}<div class="fz-stage"><div class="fz-panel pc-bomb boom" id="bm-card" role="button" tabindex="0" aria-label="${esc(noIc(L("bNext")))}"><div class="bm-ex" aria-hidden="true">💥</div><p class="bm-was">${esc(L("bWas",B.secret))}</p>
      <div class="pc-pen">${B.mode==="sip"?miniCup("cup-spill"):""}<b>${esc(B.names[p])} ${esc(penM(B,1))}</b></div>${d?`<div class="pc-cat"><small>${esc(L("dareFor",B.names[p]))}</small><b>${esc(d)}</b></div>`:""}${fzHint(L("bNext"))}</div></div>
      ${miniBar("bm")}<div class="fz-more">${miniPlayers(B,-1)}<p class="pc-care small">🥤 ${esc(L("care"))}</p></div>${fzLive(L("bBoom",B.names[p])+" · "+L("bWas",B.secret))}</div>`;
    fzTap($("bm-card"),()=>{bombNewRound();saveBM();Sound.play("click");renderBomb()});
    if(BM_FX){BM_FX=false;fzFocus($("bm-card"))}}
  else{const a=B.lo+1,b=B.hi-1,left=b-a+1,fresh=B.lo===0&&B.hi===B.max+1;
    el.innerHTML=`<div class="fz fz-pv bm-fz tray-on" style="--fz-ar:.8">${fzHead(L("bTurn",B.names[B.turn]),sub)}<div class="fz-stage"><div class="fz-panel pc-bomb${left<=5?" hot":""}" id="bm-card" role="button" tabindex="0" aria-label="${esc(noIc(L("bGuess")))}">
      <div class="bm-range"><b>${a}</b><span class="bm-bar"><i style="left:${(100*(a-1)/B.max).toFixed(1)}%;right:${(100*(B.max-b)/B.max).toFixed(1)}%"></i></span><b>${b}</b></div>
      <p class="bm-msg">${B.last?esc(B.last.dir>0?L("bUp",B.last.g):L("bDown",B.last.g)):esc(L("bHint",a,b))}${left<=5?` <em>${esc(L("bLeft",left))}</em>`:""}</p>
      <output class="bm-inp" id="bm-inp" aria-live="polite">${esc(B.inp||"–")}</output>${fzHint(L("bGuess"))}</div></div>
      <div class="fz-tray">${fresh?`<div class="bm-rng" role="radiogroup" aria-label="${esc(L("rangeL"))}"><small>${esc(L("rangeL"))}</small>${BOMB_MAX.map(m=>`<button type="button" role="radio" class="pc-tchip" data-mx="${m}" aria-checked="${B.max===m}">1–${m}</button>`).join("")}</div>`:""}<div class="bm-pad" role="group">${["1","2","3","4","5","6","7","8","9","⌫","0","OK"].map(k=>`<button type="button" class="bm-k${k==="OK"?" ok":k==="⌫"?" del":""}" data-k="${k}"${k==="⌫"?` aria-label="⌫"`:""}>${k==="OK"?esc(L("bGuess")):k}</button>`).join("")}</div></div>
      ${miniBar("bm")}<div class="fz-more">${miniPlayers(B,B.turn)}<p class="pc-care small">🥤 ${esc(L("care"))}</p></div></div>`;
    fzTap($("bm-card"),()=>{const ok=el.querySelector('[data-k="OK"]');if(ok)ok.click()});
    el.querySelectorAll("[data-mx]").forEach(x=>x.onclick=()=>{const m=+x.dataset.mx;SET.bombMax=m;saveSet();Object.assign(B,{max:m,lo:0,hi:m+1,secret:1+C.rnd(m),inp:""});saveBM();Sound.play("click");renderBomb()});
    el.querySelectorAll("[data-k]").forEach(x=>x.onclick=()=>{const k=x.dataset.k;
      if(k==="⌫"){B.inp=B.inp.slice(0,-1)}
      else if(k==="OK"){const g=parseInt(B.inp,10);if(!(g>B.lo&&g<B.hi)){toast(L("bBad",a,b));Sound.play("hit");return}
        if(g===B.secret){B.hits[B.turn]++;B.boom={p:B.turn,dare:miniDare(B)};B.inp="";saveBM();Sound.play("revKing");track("bomb_boom",{left});BM_FX=true;renderBomb();return}
        if(g<B.secret){B.lo=g;B.last={g,dir:1}}else{B.hi=g;B.last={g,dir:-1}}
        B.turn=(B.turn+1)%B.names.length;B.inp="";saveBM();Sound.play(B.hi-B.lo-1<=5?"charge":"flip");renderBomb();return}
      else if(B.inp.length<3){B.inp=(B.inp+k).replace(/^0+/,"")}
      Sound.play("tick");const o=$("bm-inp");if(o)o.textContent=B.inp||"–";saveBM()})}
  $("bm-x").onclick=()=>miniExit(()=>{BM=null;saveBM();go("home")});
  if(!BM_KEYS){BM_KEYS=true;document.addEventListener("keydown",e=>{if(VIEW!=="bomb"||!BM||BM.boom||document.body.classList.contains("modal")||e.ctrlKey||e.metaKey||e.altKey)return;const t=e.target;if(t&&(t.tagName==="INPUT"||t.tagName==="TEXTAREA"))return;
    const k=/^[0-9]$/.test(e.key)?e.key:e.key==="Backspace"?"⌫":e.key==="Enter"&&!(t&&t.closest&&t.closest("button,[role=button]"))?"OK":"";if(!k)return;const b=$("v-bomb").querySelector(`[data-k="${k}"]`);if(b){e.preventDefault();b.click()}})}
  $("bm-sum").onclick=()=>miniSummary(B,()=>{BM=null;saveBM();go("home")})}
// ===================== 🃏 สูงหรือต่ำ =====================
const HL_RANK=["A","2","3","4","5","6","7","8","9","10","J","Q","K"],hlVal=c=>HL_RANK.indexOf(c.slice(0,-1))+1,HL_PASS=3,HL_CAP=5;
function hlDeck(){const d=[];for(const r of HL_RANK)for(const s of "SHDC")d.push(r+s);for(let k=d.length-1;k>0;k--){const j=C.rnd(k+1);[d[k],d[j]]=[d[j],d[k]]}return d}
function newHilo(names){const deck=hlDeck(),cur=deck.shift();return {names,mode:SET.mode,theme:SET.theme,deck,cur,prev:null,pile:1,streak:0,turn:0,hits:names.map(()=>0),res:null}}
function hlOdds(H){const v=hlVal(H.cur);let u=0,d=0,e=0;for(const c of H.deck){const x=hlVal(c);if(x>v)u++;else if(x<v)d++;else e++}return [u,d,e]}
function hlGuess(dir){const H=HL;if(!H.deck.length){H.deck=hlDeck().filter(c=>c!==H.cur);toast(L("hShuffle"))}
  const nx=H.deck.shift(),a=hlVal(H.cur),b=hlVal(nx),ok=dir>0?b>a:b<a,p=H.turn;H.prev=H.cur;H.cur=nx;
  if(ok){H.pile++;H.streak++;H.res={ok:true,p};Sound.play(b>=11?"revFace":"revNum")}
  else{const n=Math.min(HL_CAP,H.pile);H.hits[p]+=n;H.res={ok:false,p,n,tie:a===b,dare:miniDare(H)};H.pile=1;H.streak=0;H.turn=(p+1)%H.names.length;Sound.play("hit")}
  saveHL();HL_FX=true;renderHilo()}
var HL_FX=false,HL_KEYS=false;
function renderHilo(){if(!HL){SET.game="hilo";saveSet();go("setup");return}show("hilo");const H=HL,el=$("v-hilo"),r=H.res,[u,d,e]=hlOdds(H),canPass=H.streak>=HL_PASS;
  // ผลทายวางบนไพ่ · ครึ่งบนของไพ่ = สูงกว่า · ครึ่งล่าง = ต่ำกว่า (ปุ่มจริงทับไพ่ · ลูกศรขึ้น/ลงบนคีย์บอร์ดก็ได้)
  const msg=!r?`<span class="fz-hint">${esc(L("hTapUD"))}</span>`:r.ok?`<div class="fz-pl hl-ok"><b class="fz-pt">✅ ${esc(L("hRight"))}</b></div>`:`<div class="fz-pl hl-bad"><b class="fz-pt">${r.tie?"🟰 "+esc(L("hTie"))+" ":"❌ "}${esc(L("hWrong",H.names[r.p]))}</b>
    <span class="pc-pen">${H.mode==="sip"?miniCup(r.n>=3?"cup-trio":"cup-tilt"):""}<b>${esc(H.names[r.p])} ${esc(penM(H,r.n))}</b></span>${r.dare?`<span class="fz-big"><small>${esc(L("dareFor",H.names[r.p]))}</small>${esc(r.dare)}</span>`:""}</div>`;
  const live=!r?"":r.ok?L("hRight"):L("hWrong",H.names[r.p])+" · "+penM(H,r.n);
  el.innerHTML=`<div class="fz fz-one hl-fz">${fzHead(L("bTurn",H.names[H.turn]),noIc(L("gHilo")[0])+" · "+L("hOdds",u,d,e))}<div class="fz-stage"><div class="fz-cw hl-cw" id="hl-cw">
    <img class="hl-cur${r?" new":""}" src="${cardSrc(H.cur)}" alt="${esc(H.cur)}" width="400" height="560">${H.prev?`<img class="hl-prev" src="${cardSrc(H.prev)}" alt="${esc(H.prev)}" width="120" height="168">`:""}
    <span class="hl-pile" aria-label="${esc(L("hPile",H.pile))}"><span class="hl-stack" aria-hidden="true">${Array.from({length:Math.min(H.pile,5)},(_,i)=>`<img src="${cardSrc("back")}" alt="" width="40" height="56" style="--k:${i}">`).join("")}</span><b>${H.pile}</b></span>
    <button class="hl-half up" id="hl-up" type="button" aria-label="${esc(noIc(L("hHigher")))}"><span>${icoLbl(L("hHigher"),"arrow-up")}</span></button><button class="hl-half dn" id="hl-dn" type="button" aria-label="${esc(noIc(L("hLower")))}"><span>${icoLbl(L("hLower"),"arrow-down")}</span></button>
    <div class="fz-ov">${msg}</div></div></div>
    ${miniBar("hl",[{id:"hl-pass",ic:"⏭",t:L("hPass"),tip:canPass?L("hPassS",H.streak):L("hPassNeed",HL_PASS-H.streak),lab:noIc(L("hPass"))+(canPass?"":" · "+(HL_PASS-H.streak)),pri:canPass,dis:!canPass}])}
    <div class="fz-more">${miniPlayers(H,H.turn)}<p class="pc-care small">🥤 ${esc(L("care"))}</p></div>${fzLive(live)}</div>`;
  $("hl-up").onclick=()=>{if(!FZZ)hlGuess(1)};$("hl-dn").onclick=()=>{if(!FZZ)hlGuess(-1)};
  if(HL_FX){HL_FX=false;fzFocus($("hl-cw"),{ms:1300})}
  if(!HL_KEYS){HL_KEYS=true;document.addEventListener("keydown",e=>{if(VIEW!=="hilo"||!HL||document.body.classList.contains("modal")||FZZ)return;if(e.key==="ArrowUp"||e.key==="ArrowDown"){e.preventDefault();hlGuess(e.key==="ArrowUp"?1:-1)}})}
  $("hl-pass").onclick=()=>{if(!canPass)return;H.turn=(H.turn+1)%H.names.length;H.streak=0;H.res=null;saveHL();toast(L("hPassed",H.names[H.turn]));Sound.play("whoosh");renderHilo()};
  $("hl-x").onclick=()=>miniExit(()=>{HL=null;saveHL();go("home")});
  $("hl-sum").onclick=()=>miniSummary(H,()=>{HL=null;saveHL();go("home")})}

// ===================== 🎲 ลูกเต๋าวงเหล้า =====================
var DC=null;try{DC=store.get("pcDice",null)}catch(e){}
var DC_LAND=false;
// ป้ายปุ่มที่ขึ้นต้นด้วยสัญลักษณ์ (▲ ▼) → ไอคอนจากชุด Beepbloom ถ้ามี (▲▼ ใช้ที่อื่นด้วย จึงไม่ใส่ใน map กลาง)
function icoLbl(s,name){const u=window.BB_ICONS&&BB_ICONS[name];return u?`<img class="bbi" src="${u}" alt="" aria-hidden="true" draggable="false">${esc(s.replace(/^\S+\s/,""))}`:esc(s)}
const saveDC=()=>{if(DC)store.set("pcDice",DC);else store.del("pcDice")};
// กติกาตามแต้ม: self · self2 · left · right · all · pick1 · pick2 · loser · dare
const DICE_ACT={snake:"self2",box:"pick2",dbl:"pick1",3:"left",4:"right",5:"self",6:"dare",7:"all",8:"loser",9:"pick1",10:"loser",11:"pick2"};
const diceKey=(a,b)=>a===b?(a===1?"snake":a===6?"box":"dbl"):String(a+b);
// ลูกเต๋า 3D: dice-faces.webp (หน้า 1–6) · dice-roll.webp (24 เฟรมกลิ้ง) · สร้างด้วย pc/tools/pc_dice.py
try{document.documentElement.style.setProperty("--pc-dice-f",`url("${ART}dice-faces.webp?v=${PCV}")`);document.documentElement.style.setProperty("--pc-dice-r",`url("${ART}dice-roll.webp?v=${PCV}")`)}catch(e){}
const DICE_FR=24,diceFace=n=>`background-position-x:${(n-1)*20}%`;
const dieHTML=(n,cls)=>`<span class="pc-dw${cls?" "+cls:""}"><span class="pc-die" role="img" aria-label="${n}" style="${diceFace(n)}"></span></span>`;
let diceLoaded=false;const diceWarm=()=>{if(diceLoaded)return;diceLoaded=true;try{const i=new Image();i.src=ART+"dice-roll.webp?v="+PCV}catch(e){}};
function newDice(names){return {names,mode:SET.mode,theme:SET.theme,turn:0,hits:names.map(()=>0),roll:null,sel:[],round:1}}
function diceApply(D,who,n){who.forEach(i=>{D.hits[i]+=n});D.done={who,n}}
function renderDice(){if(!DC){SET.game="dice";saveSet();go("setup");return}show("dice");diceWarm();const D=DC,el=$("v-dice"),N=D.names.length,r=D.roll;
  const table=`<details class="card pc-dtab"><summary>${esc(L("dTable"))}</summary><ul>${Object.entries(L("dR")).map(([k,[t,d]])=>`<li><b>${k==="snake"?"1+1":k==="box"?"6+6":k==="dbl"?"🎲🎲 เบิ้ล":k}</b><span>${esc(t)} · ${esc(d)}</span></li>`).join("")}</ul></details>`;
  // โฟกัสลูกเต๋า: ลูกเต๋าใหญ่บนโต๊ะ (ขนาดตามโต๊ะ) · กติกาตัวเล็กใต้ลูกเต๋า · แตะโต๊ะ = ทอย / ต่อไป · ตารางกติกาอยู่ในปุ่ม 📋
  let body,tray="",tap="",live="";
  if(!r){body=`<div class="pc-dice" aria-hidden="true">${dieHTML(5,"idle l")}${dieHTML(2,"idle r")}</div>`;tap=L("dRoll")}
  else{const k=diceKey(r[0],r[1]),act=DICE_ACT[k],[t,d]=L("dR")[k],p=D.turn,L1=(p-1+N)%N,R1=(p+1)%N;
    body=`<div class="pc-dice rolled${DC_LAND?" land":""}" id="dc-dice">${dieHTML(r[0])}${dieHTML(r[1])}<b class="pc-dsum">${r[0]+r[1]}</b></div><div class="pc-rh dice"><div><b>${esc(t)}</b><p>${esc(d)}</p></div></div>`;live=(r[0]+r[1])+" · "+t+" · "+d;
    if(D.done){const w=D.done.who;body+=`<div class="pc-pen">${D.mode==="sip"?miniCup(w.length>2?"cup-cheers":w.length>1?"cup-trio":"cup-tilt"):""}<b>${w.length?esc(w.map(i=>D.names[i]).join(" · "))+" "+esc(penM(D,D.done.n)):"👍"}</b></div>`;tap=L("dNext")}
    else if(act==="pick1"||act==="pick2"||act==="loser"){const need=act==="pick2"?Math.min(2,N-1):1,ex=act==="loser"?-1:p;
      tray=`<p class="fz-q">${esc(act==="loser"?L("dLoserQ"):L("dPickN",need))}</p><div class="pc-pick">${D.names.map((n,i)=>i===ex?"":`<button type="button" class="pc-pch" data-p="${i}" aria-pressed="${D.sel.includes(i)}">${esc(n)}</button>`).join("")}</div><button class="btn block" id="dc-ok" type="button"${D.sel.length===need?"":" disabled"}>${esc(L("dOk"))}</button>`;if(D.sel.length===need)tap=L("dOk")}
    else if(act==="dare"){body+=`<div class="pc-cat"><small>${esc(L("dareFor",D.names[p]))}</small><b>${esc(D.dare||"")}</b></div>`;tray=`<div class="pc-row"><button class="btn" id="dc-dok" type="button">${esc(L("dDareOk"))}</button><button class="btn ghost" id="dc-dno" type="button">${esc(L("dDareNo"))}</button></div>`;tap=L("dDareOk")}
    if(!D.done&&["self","self2","left","right","all"].includes(act)){const who=act==="all"?D.names.map((_,i)=>i):[act==="left"?L1:act==="right"?R1:p];diceApply(D,who,act==="self2"?2:1);saveDC();return renderDice()}}
  const land=DC_LAND;DC_LAND=false;
  el.innerHTML=`<div class="fz fz-pv dc-fz${tray?" tray-on":""}" style="--fz-ar:1">${fzHead(L("dTurn",D.names[D.turn]),noIc(L("gDice")[0])+" · "+L("kRound",D.round))}<div class="fz-stage"><div class="fz-panel pc-dicebox${r?" rolled":""}" id="dc-card" role="button" tabindex="0" aria-label="${esc(noIc(tap||L("dRoll")))}">${body}${tap?fzHint(tap):""}</div></div>
    <div class="fz-tray">${tray}</div>${miniBar("dc",[{id:"dc-tab",ic:"📋",t:L("dTable")}])}<div class="fz-more">${miniPlayers(D,D.turn)}<p class="pc-care small">🥤 ${esc(L("care"))}</p></div>${fzLive(live)}</div>`;
  $("dc-tab").onclick=()=>{const ov=overlay(`<h2>📋 ${esc(L("dTable"))}</h2>${table.replace("<details","<div").replace("</details>","</div>").replace(/<summary>.*?<\/summary>/,"")}<button class="btn ghost block" type="button" data-c>${esc(L("close"))}</button>`,{label:L("dTable")});ov.el.querySelector("[data-c]").onclick=()=>ov.close()};
  if(land){const dd=$("dc-dice");if(dd)setTimeout(()=>{if(VIEW==="dice"&&dd.isConnected)fzFocus(dd,{ms:1300,max:2,fix:".pc-dw,.pc-dsum"})},420)}
  // แตะโต๊ะ: ยังไม่ทอย = ทอย · เสร็จแล้ว = ต่อไป · เลือกครบ = ยืนยัน · ภารกิจ = ทำแล้ว
  fzTap($("dc-card"),()=>{const b=$(!r?"dc-roll":D.done?"dc-next":"dc-ok")||$("dc-dok");if(b&&!b.disabled)b.click();else{const f=el.querySelector(".fz-tray button");if(f)f.focus()}});
  // ปุ่มทอย/ต่อไป (ซ่อน · ใช้ผ่านการแตะโต๊ะ) คงฟังก์ชันเดิมไว้
  if(!r)el.querySelector(".fz").insertAdjacentHTML("beforeend",`<button class="sr-only" id="dc-roll" type="button" tabindex="-1">${esc(L("dRoll"))}</button>`);
  else if(D.done)el.querySelector(".fz").insertAdjacentHTML("beforeend",`<button class="sr-only" id="dc-next" type="button" tabindex="-1">${esc(L("dNext"))}</button>`);
  const rb=$("dc-roll");if(rb)rb.onclick=()=>{if(rb.disabled)return;rb.disabled=true;Sound.play("diceRoll");
    const a=1+C.rnd(6),b=1+C.rnd(6),k=diceKey(a,b),dice=[...el.querySelectorAll(".pc-die")],wraps=dice.map(x=>x.parentNode);
    const fin=()=>{if(DC!==D)return;D.roll=[a,b];D.sel=[];D.done=null;D.dare=DICE_ACT[k]==="dare"?pickOne(TH(D.theme).dares):"";saveDC();if(a===b)Sound.play("revAce");track("dice_roll",{k});DC_LAND=true;if(VIEW==="dice")renderDice()};
    if(reducedMotion())return fin();
    // กลิ้ง: โยนเข้ามาจากสองข้าง (CSS pcthrow: เด้งพื้น 2 ครั้ง + เงา) · ภาพเฟรมกลิ้ง 24 เฟรมเดินเร็วแล้วค่อย ๆ ช้าลง · ลูกที่ 2 กลิ้งย้อนทาง
    //   แตะพื้นครั้งสุดท้าย → เปลี่ยนเป็นหน้าเต๋าผลจริง + ยุบตัวรับแรงกระแทก (pcland2)
    const frame=(x,f)=>{x.style.backgroundPositionX=(((f%DICE_FR)+DICE_FR)%DICE_FR)/(DICE_FR-1)*100+"%"};
    const fr=[C.rnd(DICE_FR),C.rnd(DICE_FR)];
    dice.forEach((x,i)=>{x.classList.add("rolling");frame(x,fr[i]);x.setAttribute("aria-label","…")});
    wraps.forEach(w=>{w.classList.remove("idle","land");void w.offsetWidth;w.classList.add("throw")});
    let t=0,gap=30,n=0;const step=()=>{if(DC!==D||VIEW!=="dice")return;t+=gap;   // ~2.25 วิ ให้ตรงกับ CSS pcthrow (2.3 วิ)
      if(t>=2250){dice.forEach((x,i)=>{x.classList.remove("rolling");x.style.cssText=diceFace(i?b:a);x.setAttribute("aria-label",String(i?b:a))});
        wraps.forEach(w=>{w.classList.remove("throw");void w.offsetWidth;w.classList.add("land")});setTimeout(fin,520);return}
      fr[0]+=1;fr[1]-=1;dice.forEach((x,i)=>frame(x,fr[i]));n++;gap=Math.min(120,gap*1.035);setTimeout(step,gap)};step()};
  el.querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>{const i=+b.dataset.p,k=diceKey(r[0],r[1]),act=DICE_ACT[k],need=act==="pick2"?Math.min(2,N-1):1;
    if(D.sel.includes(i))D.sel=D.sel.filter(x=>x!==i);else{D.sel.push(i);if(D.sel.length>need)D.sel.shift()}saveDC();Sound.play("click");renderDice()});
  const ok=$("dc-ok");if(ok)ok.onclick=()=>{diceApply(D,D.sel.slice(),1);saveDC();Sound.play("hit");renderDice()};
  const dok=$("dc-dok");if(dok)dok.onclick=()=>{diceApply(D,[],0);saveDC();Sound.play("pop");renderDice()};
  const dno=$("dc-dno");if(dno)dno.onclick=()=>{diceApply(D,[D.turn],2);saveDC();Sound.play("hit");renderDice()};
  const nx=$("dc-next");if(nx)nx.onclick=()=>{D.turn=(D.turn+1)%N;if(D.turn===0)D.round++;D.roll=null;D.done=null;D.sel=[];saveDC();Sound.play("click");renderDice()};
  $("dc-x").onclick=()=>miniExit(()=>{DC=null;saveDC();go("home")});
  $("dc-sum").onclick=()=>miniSummary(D,()=>{DC=null;saveDC();go("home")})}
// ===================== ⏱️ ระเบิดเวลาส่งต่อ =====================
var HT=null,HT_TIMER=0;try{HT=store.get("pcHot",null)}catch(e){}
const saveHT=()=>{if(HT)store.set("pcHot",HT);else store.del("pcHot")};
const HOT_MIN=15000,HOT_MAX=40000;
function newHot(names){return {names,mode:SET.mode,theme:SET.theme,holder:0,run:false,t0:0,dl:0,cat:"",hits:names.map(()=>0),boom:null,round:1,passes:0}}
function hotBoom(){const H=HT;if(!H||!H.run)return;H.run=false;H.hits[H.holder]++;H.boom={p:H.holder,dare:miniDare(H)};saveHT();Sound.play("revKing");try{navigator.vibrate&&navigator.vibrate([200,80,300])}catch(e){}track("hot_boom",{passes:H.passes});HT_FX=true;if(VIEW==="hot")renderHot()}
var HT_FX=false;
function hotLoop(){clearInterval(HT_TIMER);let lastTick=0;HT_TIMER=setInterval(()=>{if(VIEW!=="hot"||!HT||!HT.run){clearInterval(HT_TIMER);return}const now=Date.now();if(now>=HT.dl){clearInterval(HT_TIMER);hotBoom();return}
  const f=(now-HT.t0)/(HT.dl-HT.t0),gap=Math.max(160,900-760*f);if(now-lastTick>=gap){lastTick=now;Sound.play("tick");const b=$("ht-bomb");if(b){b.classList.remove("beat");void b.offsetWidth;b.classList.add("beat")}}},60)}
function renderHot(){if(!HT){SET.game="hot";saveSet();go("setup");return}show("hot");const H=HT,el=$("v-hot"),N=H.names.length;
  if(H.run&&Date.now()>=H.dl){hotBoom();return}
  // โฟกัสการ์ด: หมวด + ระเบิด + คนถืออยู่ ตัวใหญ่บนการ์ด · แตะการ์ด = เริ่ม / ส่งต่อ / รอบใหม่
  let body,tap,who;
  if(H.boom){const p=H.boom.p;who=L("hotBoom",H.names[p]);tap=L("hotNext");body=`<div class="bm-ex" aria-hidden="true">💥</div><p class="ht-cl"><small>${esc(L("hotCat"))}</small> ${esc(H.cat)}</p>
    <div class="pc-pen">${H.mode==="sip"?miniCup("cup-spill"):""}<b>${esc(H.names[p])} ${esc(penM(H,1))}</b></div>${H.boom.dare?`<div class="pc-cat"><small>${esc(L("dareFor",H.names[p]))}</small><b>${esc(H.boom.dare)}</b></div>`:""}`}
  else if(!H.run){who=L("hotHolder")+": "+H.names[H.holder];tap=L("hotStart");body=`<div class="ht-bomb idle" aria-hidden="true">💣</div><p class="ht-rule">${esc(L("hotRule"))}</p>`}
  else{who=L("hotHolder")+": "+H.names[H.holder];tap=L("hotPass",H.names[(H.holder+1)%N]);body=`<div class="pc-cat ht-cat"><small>${esc(L("hotCat"))}</small><b>${esc(H.cat)}</b></div><div class="ht-bomb" id="ht-bomb" aria-hidden="true">💣</div><p class="ht-holder"><small>${esc(L("hotHolder"))}</small><b>${esc(H.names[H.holder])}</b></p>`}
  el.innerHTML=`<div class="fz fz-pv ht-fz" style="--fz-ar:.8">${fzHead(who,noIc(L("gHot")[0])+" · "+L("kRound",H.round),{w:"ht-who"})}<div class="fz-stage"><div class="fz-panel pc-hot${H.run?" live":""}${H.boom?" boom":""}" id="ht-card" role="button" tabindex="0" aria-label="${esc(noIc(tap))}">${body}<span class="fz-hint ht-tap" id="ht-tap">👆 ${esc(noIc(tap))}</span></div></div>
    ${miniBar("ht")}<div class="fz-more">${miniPlayers(H,H.holder)}<p class="pc-care small">🥤 ${esc(L("care"))}</p></div>${fzLive(H.boom?who:H.run?H.cat:"")}</div>`;
  const card=$("ht-card");
  const goF=()=>{const now=Date.now();Object.assign(H,{run:true,t0:now,dl:now+HOT_MIN+C.rnd(HOT_MAX-HOT_MIN),cat:pickOne(TH(H.theme).cats),passes:0});saveHT();Sound.play("charge");renderHot()};
  // ส่งต่อ: อัปเดตเฉพาะชื่อ (ไม่วาดใหม่ทั้งหน้า กันจังหวะระเบิดสะดุด)
  const passF=()=>{if(!H.run)return;H.holder=(H.holder+1)%N;H.passes++;saveHT();Sound.play("whoosh");const hb=el.querySelector(".ht-holder b");if(hb)hb.textContent=H.names[H.holder];const nx=L("hotPass",H.names[(H.holder+1)%N]);$("ht-tap").textContent="👆 "+noIc(nx);card.setAttribute("aria-label",noIc(nx));$("ht-who").textContent=L("hotHolder")+": "+H.names[H.holder];el.querySelectorAll(".pc-players.mini li").forEach((li,i)=>li.classList.toggle("cur",i===H.holder));card.classList.remove("passed");void card.offsetWidth;card.classList.add("passed")};
  const newF=()=>{H.boom=null;H.round++;saveHT();Sound.play("click");renderHot()};
  fzTap(card,()=>(H.boom?newF:H.run?passF:goF)());
  if(H.boom&&HT_FX){HT_FX=false;fzFocus(card)}
  if(H.run)hotLoop();
  $("ht-x").onclick=()=>miniExit(()=>{clearInterval(HT_TIMER);HT=null;saveHT();go("home")});
  $("ht-sum").onclick=()=>miniSummary(H,()=>{clearInterval(HT_TIMER);HT=null;saveHT();go("home")})}
