// ตึกสูงแข่งกัน (TOWER RACE) · หน้าตาเกม = โมดูล GM ของเปลือก pr_shell.js
const TW_E=["🔷","🌳","☀️","🔩"];
const twEl=(e,n)=>`<span class="tw-el e${e}" title="${esc(L("els")[e])}"><i aria-hidden="true">${TW_E[e]}</i>${n!=null?`<b>${n}</b>`:""}</span>`;
function twPile(P,k,o={}){return `<${o.btn?"button type=\"button\" role=\"radio\"":"div"} class="tw-pile e${P.el}${o.cls?" "+o.cls:""}" data-k="${k}"${o.btn?` aria-checked="${o.sel===k}"${o.dis?" disabled":""}`:""} aria-label="${esc(L("pileA","ABC"[k],P.f,L("els")[P.el]))}">
  <span class="k">${"ABC"[k]}</span><span class="fl" aria-hidden="true">${"▰".repeat(P.f)}</span><b>${P.f}</b><small>${esc(L("floorsU"))}</small>${twEl(P.el)}${o.extra||""}</${o.btn?"button":"div"}>`}
// เส้นขอบฟ้า: ตึกของทุกคน (ความสูงตามชั้น) · ไฮไลต์ตัวเอง
function twSky(v,c,lostMap){const mx=Math.max(6,...v.f),N=v.f.length,rows=v.f.map((f,i)=>({i,f})).sort((a,b)=>b.f-a.f||a.i-b.i).slice(0,c.screen?20:12);
  return `<div class="tw-sky${N>10?" many":""}" aria-label="${esc(L("skyA"))}">${rows.map(({i,f})=>`<div class="tw-bld${i===c.i?" me":""}${lostMap&&lostMap[i]?" shake":""}"><span class="h" style="--h:${(100*f/mx).toFixed(1)}%"><b>${f}</b></span><small>${esc(c.names[i]||"?")}</small><span class="els">${v.el[i].map((n,e)=>n?TW_E[e]:"").join("")}</span></div>`).join("")}</div>`}
const GM={key:"tw",slug:"/games/tower-race",icon:"🏗️",make:makeTWCore,optsDef:{rounds:8},
  optsHTML(o){return `<div class="row2"><span>${esc(L("roundsL"))}</span><div class="dd-step"><button type="button" data-st="-1" aria-label="−">−</button><b id="o-rd">${o.rounds}</b><button type="button" data-st="1" aria-label="+">+</button></div></div><small class="muted">${esc(L("roundsS"))}</small>`},
  optsBind(el,o,save){el.querySelectorAll("[data-st]").forEach(b=>b.onclick=()=>{o.rounds=Math.max(6,Math.min(10,(o.rounds||8)+ +b.dataset.st));el.querySelector("#o-rd").textContent=o.rounds;save();Sound.play("click")})},
  optsRead:o=>({rounds:o.rounds||8}),
  optsLine:(o,L)=>L("roundsN",o.rounds),
  label(c){const v=c.v;if(!v)return "";const r=c.ph==="reveal"&&v.ev&&v.ev.r!=null?v.ev.r:v.r;return L("roundOf",Math.min(r+1,v.rounds),v.rounds)},
  render(c){const v=c.v;if(!v)return "";const ev=v.ev||{},me=c.i>=0?v.det[c.i]:null;
    const myT=me?`<div class="tw-me"><div class="dd-rvn"><small>${esc(L("myTower"))}</small><b>${me.f}</b><small>${esc(L("floorsU"))}</small></div><div class="tw-els">${v.el[c.i].map((n,e)=>twEl(e,n)).join("")}</div><small class="muted">${esc(L("myScore",me.total,me.sets,me.maj))}</small></div>`:"";
    if(c.ph==="reveal"){const lost=Object.fromEntries((ev.lost||[]).map(x=>[x[0],x[1]]));
      const piles=`<div class="tw-piles rv">${ev.piles.map((P,k)=>twPile(P,k,{cls:c.i>=0&&ev.got[c.i]===k?"mine":"",extra:`<span class="who">${ev.pick[k].length?ev.pick[k].map(i=>`<i${i===c.i?' class="me"':""}>${esc(c.names[i]||"?")}</i>`).join(""):`<i class="none">${esc(L("nobody2"))}</i>`}</span><span class="each">${ev.pick[k].length?esc(L("eachGot",Math.max(1,P.f-(ev.pick[k].length-1))+(ev.pick[k].length===1?1:0))):""}</span>`})).join("")}</div>`;
      const q=ev.quake?`<div class="tw-quake on"><b>🌋 ${esc(L("quakeH"))}</b><small>${esc((ev.lost||[]).length?L("quakeLost",(ev.lost||[]).map(x=>c.names[x[0]]).join(", ")):L("quakeSafe"))}</small></div>`:"";
      const mine=c.i>=0?`<section class="card dd-mine ${ev.gain[c.i]>0?"good":"zero"}"><small>${esc(ev.got[c.i]<0?L("noPick"):L("youGot"))}</small><b class="pts">+${ev.gain[c.i]}</b>${lost[c.i]?`<small>🌋 −${lost[c.i]}</small>`:""}</section>`:"";
      return piles+q+mine+twSky(v,c,lost)}
    const sel=c.locked?c.mine:c.sel,dis=!c.myTurn||c.locked;
    const nq=v.q.filter(r=>r>=v.r)[0];
    const warn=v.quake?`<div class="tw-quake"><b>🌋 ${esc(L("quakeNow"))}</b><small>${esc(L("quakeT"))}</small></div>`:nq!=null?`<p class="tw-next small muted">🌋 ${esc(L("quakeAt",nq+1))}</p>`:"";
    return `${warn}<p class="dd-ins">${esc(L("pickQ"))}</p><p class="dd-hint small muted">${esc(L("pickHint"))}</p><div class="tw-piles" id="tw-ch" role="radiogroup" aria-label="${esc(L("pickQ"))}">${v.piles.map((P,k)=>twPile(P,k,{btn:c.ply,sel,dis})).join("")}</div>${myT}${c.screen?twSky(v,c):""}`},
  bind(c){const ch=document.getElementById("tw-ch");if(ch)ch.querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>{if(b.disabled)return;c.set(+b.dataset.k);ch.querySelectorAll("[data-k]").forEach(x=>x.setAttribute("aria-checked",String(x===b)))})},
  fx(c){const ev=c.v&&c.v.ev||{};c.snd(ev.quake?"no":"sting");if(c.i>=0)c.stage(700,()=>c.snd(ev.gain[c.i]>0?"ok":"no"))},
  endExtra(c){const v=c.v;if(!v||!v.det)return "";return twSky(v,c)},
  rulesArt(){return `<div class="ra tw-ra">${[{f:5,el:0},{f:3,el:3},{f:1,el:1}].map((P,k)=>twPile(P,k)).join("")}</div>`},
  I:{th:{title:"ตึกสูงแข่งกัน",tagline:"เกมปาร์ตี้แข่งสร้างตึก แอบเลือกกองวัสดุพร้อมกัน ชนกันต้องแบ่ง ระวังแผ่นดินไหว เล่นบนมือถือ 2–20 คน",
      pitch:["📱 ทุกคนใช้มือถือตัวเอง ไม่ต้องสมัคร","🖥️ จอใหญ่โชว์เส้นขอบฟ้าตึกทุกคน","⏱️ เกมละราว 4 นาที จบไว เล่นซ้ำได้เรื่อย ๆ"],
      how:["ทุกรอบมีวัสดุ 3 กอง แต่ละกองมีจำนวนชั้นและวัสดุ 1 ชนิด (กระจก สวน โซลาร์ เหล็ก)","ทุกคนแอบเลือก 1 กองพร้อมกัน","กองไหนคนเลือกเยอะ ได้ชั้นน้อยลงคนละ 1 ต่อคนที่เพิ่ม (อย่างน้อย 1) เลือกคนเดียวได้โบนัส +1","รอบแผ่นดินไหว (บอกล่วงหน้า) ตึกที่ไม่มีเหล็กเสีย 2 ชั้น"],
      scoreRule:"คะแนน = จำนวนชั้น + วัสดุครบ 4 ชนิดชุดละ 5 + มีวัสดุชนิดนั้นมากที่สุดชนิดละ 3",
      tips:["กองใหญ่ใคร ๆ ก็อยากได้ แต่ชนกันต้องแบ่งนะ","เก็บเหล็กไว้ก่อนรอบแผ่นดินไหว","สะสมวัสดุให้ครบ 4 ชนิดได้โบนัสเยอะ","เลือกไม่ทัน = รอบนั้นไม่ได้อะไรเลย"],
      roundsL:"จำนวนรอบ",roundsS:"รอบละราว 20 วินาที",roundsN:n=>`${n} รอบ`,roundOf:(a,b)=>`รอบ ${a}/${b}`,els:["กระจก","สวน","โซลาร์","เหล็ก"],floorsU:"ชั้น",
      pileA:(k,f,e)=>`กอง ${k}: ${f} ชั้น ${e}`,skyA:"ตึกของทุกคน",myTower:"ตึกของฉัน",myScore:(t,s,m)=>`แต้มตอนนี้ ${t} · ชุดครบ ${s} · มากสุด ${m} ชนิด`,
      pickQ:"เลือกกองวัสดุ",pickHint:"ชนกับคนอื่นต้องแบ่ง · เลือกคนเดียว +1 ชั้น",nobody2:"ไม่มีใครเลือก",eachGot:n=>`ได้คนละ ${n} ชั้น`,
      quakeH:"แผ่นดินไหว!",quakeNow:"รอบนี้แผ่นดินไหว!",quakeT:"หลังแจกวัสดุ ตึกที่ไม่มีเหล็กเสีย 2 ชั้น",quakeAt:r=>`แผ่นดินไหวครั้งต่อไป: รอบ ${r}`,quakeLost:n=>`เสียชั้น: ${n}`,quakeSafe:"ทุกตึกรอด!",
      noPick:"รอบนี้คุณไม่ได้เลือก",youGot:"รอบนี้คุณได้"},
    en:{title:"Tower Race",tagline:"A party building race: secretly pick a pile of materials at the same time, share when you clash, survive the earthquakes. 2–20 players on their phones.",
      pitch:["📱 Everyone uses their own phone, no sign-up","🖥️ The big screen shows everyone's skyline","⏱️ About 4 minutes a game, quick to replay"],
      how:["Each round there are 3 piles, each with some floors and one material (glass, garden, solar, steel)","Everyone secretly picks one pile at the same time","Crowded piles give 1 floor less per extra picker (minimum 1); picking alone earns +1","On earthquake rounds (announced ahead) towers without steel lose 2 floors"],
      scoreRule:"Score = floors + 5 per full set of all 4 materials + 3 for each material you have the most of",
      tips:["Everyone wants the big pile, but clashes split it","Grab steel before an earthquake","A full set of 4 materials is worth a lot","No pick in time = nothing that round"],
      roundsL:"Rounds",roundsS:"About 20 seconds per round",roundsN:n=>`${n} rounds`,roundOf:(a,b)=>`Round ${a}/${b}`,els:["glass","garden","solar","steel"],floorsU:"floors",
      pileA:(k,f,e)=>`Pile ${k}: ${f} floors, ${e}`,skyA:"Everyone's towers",myTower:"My tower",myScore:(t,s,m)=>`Score now ${t} · sets ${s} · most of ${m}`,
      pickQ:"Pick a pile",pickHint:"Clashes split the floors · alone earns +1",nobody2:"nobody",eachGot:n=>`${n} floors each`,
      quakeH:"Earthquake!",quakeNow:"Earthquake this round!",quakeT:"After the piles are handed out, towers without steel lose 2 floors",quakeAt:r=>`Next earthquake: round ${r}`,quakeLost:n=>`Lost floors: ${n}`,quakeSafe:"Every tower survived!",
      noPick:"You didn't pick this round",youGot:"This round you got"}}};
