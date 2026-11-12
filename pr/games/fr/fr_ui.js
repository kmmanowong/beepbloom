// ใครแอบกินขนมในตู้เย็น (FRIDGE THIEF) · หน้าตาเกม = โมดูล GM ของเปลือก pr_shell.js
const FR_CI=["🍡","🍉","🧋","🍢","🍛","🍰"];
const frCat=k=>{const C=(GM._g||(GM._g=makeFRCore())).CATS[k];return UI==="th"?C[0]:C[1]};
const frW=w=>w?(UI==="th"?w.th:w.en):"";
const frWk=k=>{const B=(GM._g||(GM._g=makeFRCore())).BANK[k];return UI==="th"?B[1]:B[2]};
function frClues(v,c,o={}){const cl=o.clues||v.clues||[];return `<ol class="fr-clues">${cl.map((x,i)=>`<li class="${i===c.i?"me":""}${o.thief===i?" thief":""}${o.accused===i?" acc":""}"><b>${esc(c.names[i]||"?")}</b><span>${x?esc(x):`<i class="muted">${esc(L("noClue"))}</i>`}</span>${o.tally?`<em>${o.tally[i]?"🗳️×"+o.tally[i]:""}</em>`:""}</li>`).join("")}</ol>`}
const GM={key:"fr",slug:"/games/fridge-thief",icon:"🕵️",make:makeFRCore,optsDef:{rounds:5},
  optsHTML(o){return `<div class="row2"><span>${esc(L("roundsL"))}</span><div class="dd-step"><button type="button" data-st="-1" aria-label="−">−</button><b id="o-rd">${o.rounds}</b><button type="button" data-st="1" aria-label="+">+</button></div></div><small class="muted">${esc(L("roundsS"))}</small>`},
  optsBind(el,o,save){el.querySelectorAll("[data-st]").forEach(b=>b.onclick=()=>{o.rounds=Math.max(3,Math.min(8,(o.rounds||5)+ +b.dataset.st));el.querySelector("#o-rd").textContent=o.rounds;save();Sound.play("click")})},
  optsRead:o=>({rounds:o.rounds||5}),
  optsLine:(o,L)=>L("roundsN",o.rounds),
  label(c){const v=c.v;if(!v)return "";const r=c.ph==="reveal"&&v.ev&&v.ev.r!=null?v.ev.r:v.r,ph=c.ph==="move"?v.ph:"";return L("roundOf",Math.min(r+1,v.rounds),v.rounds)+(ph?" · "+L("phN")[ph]:"")},
  okLabel:c=>c.v&&c.v.ph==="clue"?L("sendClue"):L("confirm"),
  confirm:c=>!(c.v&&c.v.ph==="guess"&&false),
  render(c){const v=c.v;if(!v)return "";const ev=v.ev||{},nm=i=>c.names[i]||"?";
    if(c.ph==="reveal"){
      if(ev.k==="clue")return `<p class="dd-ins">📝 ${esc(L("cluesIn"))}</p>${frClues(v,c,{clues:ev.clues})}`;
      if(ev.k==="vote"){const res=ev.caught?`<div class="fr-res ok"><b>🚨 ${esc(L("caughtH",nm(ev.thief)))}</b><small>${esc(L("caughtT"))}</small></div>`
          :`<div class="fr-res bad"><b>🏃 ${esc(L("escH",nm(ev.thief)))}</b><small>${esc(ev.accused>=0?L("wrongAcc",nm(ev.accused)):L("tieAcc"))} · ${esc(L("wasW",frWk(ev.w)))}</small></div>`;
        return `<p class="dd-ins">🗳️ ${esc(L("votesIn"))}</p>${res}${frClues(v,c,{clues:ev.clues,tally:ev.tally,thief:ev.esc?ev.thief:ev.caught?ev.thief:-1,accused:ev.accused})}`}
      if(ev.k==="guess")return `<div class="fr-res ${ev.right?"bad":"ok"}"><b>${ev.right?"😋 "+esc(L("rightH",nm(ev.thief))):"🎉 "+esc(L("wrongH",nm(ev.thief)))}</b><small>${esc(L("wasW",frWk(ev.w)))}${ev.pick>=0&&!ev.right?" · "+esc(L("guessed",frWk(ev.pick))):""}</small></div>
        <div class="fr-opts rv">${ev.opts.map(k=>`<span class="fr-opt${k===ev.w?" ok":""}${k===ev.pick&&k!==ev.w?" no":""}">${esc(frWk(k))}</span>`).join("")}</div>`;
      return ""}
    const role=c.i>=0?(v.thief?`<div class="fr-role thief"><span aria-hidden="true">🕵️</span><div><b>${esc(L("youThief"))}</b><small>${esc(L("thiefT",frCat(v.cat)))}</small></div></div>`
      :`<div class="fr-role"><span aria-hidden="true">${FR_CI[v.cat]}</span><div><small>${esc(L("snackIs"))}</small><b>${esc(frW(v.w))}</b><small>${esc(frCat(v.cat))} · ${esc(L("innoT"))}</small></div></div>`)
      :`<div class="fr-role tv"><span aria-hidden="true">🧊</span><div><small>${esc(L("catIs"))}</small><b>${FR_CI[v.cat]} ${esc(frCat(v.cat))}</b><small>${esc(L("tvT"))}</small></div></div>`;
    if(v.ph==="clue"){const inp=c.myTurn&&!c.locked?`<label class="small muted" for="fr-in">${esc(L("clueL"))}</label><input class="dd-in fr-in" id="fr-in" maxlength="20" autocomplete="off" placeholder="${esc(L("cluePh"))}" value="${esc(c.sel||"")}" enterkeyhint="send"><p class="small muted">${esc(L("clueRule"))}</p>`:c.locked?`<p class="fr-mine">📝 ${esc(String(c.mine))}</p>`:"";
      return role+inp+(c.screen?`<div class="card dd-secret"><span aria-hidden="true">📝</span><b>${esc(L("tvClue"))}</b></div>`:"")}
    if(v.ph==="vote"){const sel=c.locked?c.mine:c.sel,dis=!c.myTurn||c.locked;
      return `${role}<p class="dd-ins">${esc(L("voteQ"))}</p><p class="dd-hint small muted">${esc(L("voteHint"))}</p>${frClues(v,c)}
        ${c.ply?`<div class="fr-vote" id="fr-ch" role="radiogroup" aria-label="${esc(L("voteQ"))}">${c.names.map((n,i)=>i===c.i?"":`<button type="button" role="radio" class="fr-vb" data-k="${i}" aria-checked="${sel===i}"${dis?" disabled":""}>👉 ${esc(n)}</button>`).join("")}</div>`:""}`}
    // guess
    const me=c.i>=0&&c.i===v.accused,sel=c.locked?c.mine:c.sel;
    return `<div class="fr-res ok"><b>🚨 ${esc(L("caughtH",nm(v.accused)))}</b><small>${esc(me?L("guessYou"):L("guessWait",nm(v.accused)))}</small></div>
      <div class="fr-opts" id="fr-ch" role="radiogroup">${v.opts.map((w,k)=>me?`<button type="button" role="radio" class="fr-opt" data-k="${k}" aria-checked="${sel===k}"${!c.myTurn||c.locked?" disabled":""}>${esc(frW(w))}</button>`:`<span class="fr-opt">${esc(frW(w))}</span>`).join("")}</div>`},
  bind(c){const inp=document.getElementById("fr-in");if(inp){inp.oninput=()=>c.set(inp.value.trim()?inp.value.trim().slice(0,20):null,true);inp.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();if(c.sel)c.submit(c.sel)}};if(matchMedia("(pointer:fine)").matches)setTimeout(()=>inp.focus({preventScroll:true}),60)}
    const ch=document.getElementById("fr-ch");if(ch)ch.querySelectorAll("button[data-k]").forEach(b=>b.onclick=()=>{if(b.disabled)return;c.set(+b.dataset.k);ch.querySelectorAll("button[data-k]").forEach(x=>x.setAttribute("aria-checked",String(x===b)))})},
  fx(c){const ev=c.v&&c.v.ev||{};c.snd(ev.k==="clue"?"click":ev.caught||ev.k==="guess"&&!ev.right?"sting":"no")},
  rulesArt(){const cp=()=>window.BB_ICONS&&BB_ICONS["clue-person"]?`<img src="${BB_ICONS["clue-person"]}" alt="" aria-hidden="true" style="width:1.3em;height:1.3em;vertical-align:-.3em">`:"🧑";return `<div class="ra fr-ra"><span class="fr-opt">${cp()} "${esc(L("exClue1"))}"</span><span class="fr-opt">${cp()} "${esc(L("exClue2"))}"</span><span class="fr-opt thief">🕵️ "${esc(L("exClue3"))}"</span></div>`},
  I:{th:{title:"ใครแอบกินขนมในตู้เย็น",tagline:"เกมปาร์ตี้จับผิด มีคนแอบกินขนมในตู้เย็นออฟฟิศ! ทุกคนให้คำใบ้ 1 คำ แล้วช่วยกันโหวตหาตัวการ เล่นบนมือถือ 4–15 คน",
      pitch:["📱 ทุกคนใช้มือถือตัวเอง บทบาทเป็นความลับ","🗣️ สนุกสุดตอนนั่งด้วยกัน ได้คุย ได้เถียงกันเต็มที่","🖥️ จอใหญ่โชว์คำใบ้และผลโหวต"],
      how:["ทุกรอบมี 1 คนเป็นคนแอบกิน รู้แค่หมวดขนม คนอื่นรู้ชื่อขนม","ทุกคนพิมพ์คำใบ้ 1 คำเกี่ยวกับขนม (ห้ามพิมพ์ชื่อขนม) คนแอบกินต้องเนียน","เห็นคำใบ้ทุกคนแล้วคุยกัน แล้วโหวตว่าใครคือคนแอบกิน","ถ้าจับได้ คนแอบกินมีโอกาสสุดท้าย: เดาชื่อขนมให้ถูกจาก 6 ตัวเลือก"],
      scoreRule:"โหวตถูก +1 · จับได้และเดาผิด คนบริสุทธิ์คนละ +2 · จับได้แต่เดาถูก คนแอบกิน +3 · คนแอบกินหนีรอด +4",
      tips:["คำใบ้ชัดเกินไป คนแอบกินจะเดาชื่อขนมออก","คำใบ้กว้างเกินไป คนอื่นจะสงสัยว่าคุณคือคนแอบกิน","ถ้าเป็นคนแอบกิน ฟังคำใบ้คนอื่นก่อน แล้วตามน้ำไป","เหมาะเล่น 5–10 คน นั่งห้องเดียวกัน"],
      roundsL:"จำนวนรอบ",roundsS:"รอบละราว 3 นาที (รวมเวลาคุยกัน)",roundsN:n=>`${n} รอบ`,roundOf:(a,b)=>`รอบ ${a}/${b}`,phN:{clue:"ให้คำใบ้",vote:"โหวต",guess:"เดาขนม"},
      youThief:"คุณคือคนแอบกิน!",thiefT:c=>`คุณรู้แค่ว่าเป็น "${c}" · ให้คำใบ้แบบเนียน ๆ`,snackIs:"ของกินที่หายไปคือ",innoT:"ห้ามบอกชื่อตรง ๆ",catIs:"หมวด",tvT:"มีคนแอบกินอยู่ในห้องนี้…",
      clueL:"คำใบ้ 1 คำ",cluePh:"เช่น หวาน, สีเขียว",clueRule:"ห้ามมีชื่อขนม · ไม่เกิน 20 ตัวอักษร",sendClue:"ส่งคำใบ้",tvClue:"ทุกคนกำลังคิดคำใบ้",noClue:"(ไม่ได้ส่ง)",
      voteQ:"ใครคือคนแอบกิน?",voteHint:"อ่านคำใบ้ คุยกันก่อน แล้วค่อยโหวต",cluesIn:"คำใบ้มาครบแล้ว!",votesIn:"ผลโหวต",
      caughtH:n=>`จับได้! ${n} คือคนแอบกิน`,caughtT:"แต่ยังมีโอกาสรอด ถ้าเดาชื่อขนมถูก",escH:n=>`${n} คือคนแอบกิน และหนีรอดไปได้!`,wrongAcc:n=>`จับผิดตัว! (${n})`,tieAcc:"โหวตเสมอกัน",wasW:w=>`ขนมคือ ${w}`,
      guessYou:"เดาชื่อขนมให้ถูก แล้วรอดไปเลย!",guessWait:n=>`รอ ${n} เดาชื่อขนม`,rightH:n=>`${n} เดาถูก! ได้กินฟรี`,wrongH:n=>`${n} เดาผิด! คนบริสุทธิ์ชนะ`,guessed:w=>`เดาว่า ${w}`,
      exClue1:"ใบเตย",exClue2:"หลายชั้น",exClue3:"อร่อยดี"},
    en:{title:"Fridge Thief",tagline:"A party deduction game: someone ate the snack in the office fridge! Everyone gives a one-word clue, then vote to catch the thief. 4–15 players on their phones.",
      pitch:["📱 Everyone uses their own phone, roles stay secret","🗣️ Best when you're in one room arguing it out","🖥️ The big screen shows every clue and the vote"],
      how:["Each round one player is the thief and only knows the snack's category; everyone else knows the snack","Everyone types a one-word clue about it (never the snack's name); the thief has to blend in","See all the clues, talk it over, then vote for the thief","If the thief is caught, they get one last chance: guess the snack from 6 options"],
      scoreRule:"Right vote +1 · thief caught and guesses wrong: every innocent +2 · caught but guesses right: thief +3 · thief escapes: thief +4",
      tips:["Too obvious a clue and the thief can guess the snack","Too vague a clue and people will suspect you","As the thief, hear the others' clues first and play along","Best with 5–10 players in the same room"],
      roundsL:"Rounds",roundsS:"About 3 minutes per round, including discussion",roundsN:n=>`${n} rounds`,roundOf:(a,b)=>`Round ${a}/${b}`,phN:{clue:"clues",vote:"vote",guess:"guess"},
      youThief:"You're the thief!",thiefT:c=>`You only know it's "${c}" · give a clue that blends in`,snackIs:"The missing treat is",innoT:"Don't say its name",catIs:"Category",tvT:"There's a thief in this room…",
      clueL:"One-word clue",cluePh:"e.g. sweet, green",clueRule:"No snack name · up to 20 characters",sendClue:"Send clue",tvClue:"Everyone is thinking of a clue",noClue:"(none)",
      voteQ:"Who's the thief?",voteHint:"Read the clues and talk first, then vote",cluesIn:"All clues are in!",votesIn:"The vote",
      caughtH:n=>`Caught! ${n} is the thief`,caughtT:"But they can still escape by guessing the snack",escH:n=>`${n} was the thief and got away!`,wrongAcc:n=>`Wrong person accused! (${n})`,tieAcc:"The vote was tied",wasW:w=>`The snack was ${w}`,
      guessYou:"Guess the snack to escape!",guessWait:n=>`Waiting for ${n} to guess the snack`,rightH:n=>`${n} guessed right! Free snack`,wrongH:n=>`${n} guessed wrong! The innocents win`,guessed:w=>`guessed ${w}`,
      exClue1:"pandan",exClue2:"layers",exClue3:"tasty"}}};
