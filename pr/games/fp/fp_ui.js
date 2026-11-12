// ประทัดป่วน (FIRECRACKER PANIC) · หน้าตาเกม = โมดูล GM ของเปลือก pr_shell.js · การ์ดวาดด้วย CSS + อีโมจิ (ยังไม่มีภาพ)
const FP_EM=["🧨","🪣","✋","👀","🏃","🎯","🌀","🙏","🍢","🍿","🍭","🍗","🍦"];
const fpG=()=>GM._g||(GM._g=makeFPCore());
const fpNm=i=>(GM._c&&GM._c.names[i])||"?";
const fpTN=t=>L("cn")[t],fpTD=t=>L("cd")[Math.min(t,8)];
// ภาพการ์ด 2 ธีม (pr/games/fp/art · ทำด้วย tools/fp_art.py): sk สงกรานต์ (ค่าเริ่มต้น) · wat งานวัด · คนสร้างห้องเลือก (opts.theme)
// เขียนชื่อไฟล์เต็มให้ build ติด ?v=แฮช · ชื่อการ์ดวางทับแถบล่างด้วย CSS
const FP_ART={sk:["__PRART__sk-t0.webp","__PRART__sk-t1.webp","__PRART__sk-t2.webp","__PRART__sk-t3.webp","__PRART__sk-t4.webp","__PRART__sk-t5.webp","__PRART__sk-t6.webp","__PRART__sk-t7.webp","__PRART__sk-t8.webp","__PRART__sk-t9.webp","__PRART__sk-t10.webp","__PRART__sk-t11.webp","__PRART__sk-t12.webp","__PRART__sk-back.webp"],
  wat:["__PRART__wat-t0.webp","__PRART__wat-t1.webp","__PRART__wat-t2.webp","__PRART__wat-t3.webp","__PRART__wat-t4.webp","__PRART__wat-t5.webp","__PRART__wat-t6.webp","__PRART__wat-t7.webp","__PRART__wat-t8.webp","__PRART__wat-t9.webp","__PRART__wat-t10.webp","__PRART__wat-t11.webp","__PRART__wat-t12.webp","__PRART__wat-back.webp"]};
const fpTh=()=>{const t=GM._c&&GM._c.v&&GM._c.v.theme;return FP_ART[t]?t:"sk"};
const fpImg=(src)=>`<img src="${src}" alt="" width="400" height="560" draggable="false">`;
const fpCard=(id,cls="",th)=>{const g=fpG(),t=g.ty(id);return `<span class="fp-k art t${t}${g.food(id)?" fd":""}${cls?" "+cls:""}" role="img" aria-label="${esc(fpTN(t))}">${fpImg(FP_ART[th||fpTh()][t])}<b aria-hidden="true">${esc(fpTN(t))}</b></span>`};
const fpBack=(cls="",th)=>`<span class="fp-k art back${cls?" "+cls:""}" aria-hidden="true">${fpImg(FP_ART[th||fpTh()][13])}</span>`;
const fpChip=(id)=>{const t=fpG().ty(id);return `<span class="fp-chip t${t}"><i aria-hidden="true">${FP_EM[t]}</i>${esc(fpTN(t))}</span>`};
// สิ่งที่เลือก (ผูกกับเลขสเต็ป)
function fpSel(c){const n=c.st.n+"."+(c.st.g||0);if(!GM._s||GM._s.n!==n)GM._s={n,ids:[],tg:-1,pos:-1,rand:false};return GM._s}
const fpTargets=(v,i)=>v.alive.map((a,j)=>a&&j!==i&&v.cnt[j]>0?j:-1).filter(j=>j>=0);
// ลงได้ไหมในตาตัวเอง
function fpCan(v,i,id){const g=fpG(),t=g.ty(id),tg=fpTargets(v,i).length>0;
  if([g.PEEK,g.SKIP,g.ATK,g.SHUF].includes(t))return true;if(t===g.FAV)return tg;
  if(g.food(id))return tg&&v.hand.filter(x=>g.ty(x)===t).length>=2;return false}
const fpNeedTg=s=>{const g=fpG();return s.ids.length===2||(s.ids.length===1&&g.ty(s.ids[0])===g.FAV)};
function fpMove(v,s){const g=fpG();
  if(v.ph==="give")return s.ids.length===1?[s.ids[0]]:null;
  if(v.ph==="hide")return s.pos>=0?[s.pos]:null;
  if(v.ph!=="turn"||!s.ids.length)return null;
  if(s.ids.length===2)return g.food(s.ids[0])&&s.tg>=0?[s.ids[0],s.ids[1],s.tg]:null;
  if(g.ty(s.ids[0])===g.FAV)return s.tg>=0?[s.ids[0],s.tg]:null;
  return g.food(s.ids[0])?null:[s.ids[0]]}
// ข่าวบนโต๊ะ (ข้อมูลสาธารณะใน ev) + ข่าวลับของฉัน (pv)
function fpNote(c){const v=c.v,ev=v.ev||{},g=fpG(),nm=fpNm;let a="";
  if(ev.boom)a=ev.boom.out?`💥 ${esc(L("boomOut",nm(ev.boom.p)))}${ev.boom.sip?` · 🍺 ${esc(L("sipN",ev.boom.sip))}`:""}`:`💦 ${esc(L("boomSave",nm(ev.boom.p)))}`;
  else if(ev.play){const p=ev.play;a=`🃏 ${esc(L("played",nm(p.p)))} ${p.ids.map(fpChip).join(" ")}${p.tgt>=0?` ${esc(L("onT",nm(p.tgt)))}`:""}`}
  else if(ev.nope)a=`✋ ${esc(L("nopeT",nm(ev.nope.q)))} <em class="fp-st ${ev.nope.chain%2?"x":"ok"}">${esc(L(ev.nope.chain%2?"stOff":"stOn"))}</em>`;
  else if(ev.cancel)a=`🚫 ${esc(L("cancelT",nm(ev.cancel.p)))}`;
  else if(ev.did!=null){const d=ev.did,p=nm(ev.p),to=ev.to>=0?nm(ev.to):"";
    a=d===g.PEEK?`👀 ${esc(L("didPeek",p))}`:d===g.SKIP?`🏃 ${esc(L("didSkip",p))}`:d===g.ATK?`🎯 ${esc(L("didAtk",p,to))}`:d===g.SHUF?`🌀 ${esc(L("didShuf",p))}`:
      ev.none?`🤷 ${esc(L("didNone",to))}`:d===g.FAV?`🙏 ${esc(L("didFav",p,to))}`:`🥷 ${esc(L("didSteal",p,to))}`}
  else if(ev.gave)a=`🎁 ${esc(L("gaveT",nm(ev.gave.from),nm(ev.gave.to)))}`;
  else if(ev.hid)a=`🤫 ${esc(L("hidT",nm(ev.hid.p)))}`;
  else if(ev.drew)a=`🂠 ${esc(L("drewT",nm(ev.p)))}`;
  if(ev.auto&&a)a+=` <small class="muted">(${esc(L("autoT"))})</small>`;
  // การ์ดที่รอ "ไม่!": สรุปในบรรทัดข่าวของโต๊ะ (ตัวการ์ดวางบนกองทิ้ง) แทนแผงที่แทรกใต้โต๊ะ
  const p=v.ph==="no"?v.pend:null;if(p){const off=p.chain%2===1;a=`🃏 ${esc(L("pendT",nm(p.p)))} ${fpChip(p.ids[0])}${p.tgt>=0?` ${esc(L("onT",nm(p.tgt)))}`:""} <em class="fp-st ${off?"x":"ok"}">${esc(L(off?"stOff":"stOn"))}</em>`}
  const pv=v.pv;let b="";
  if(pv){if(pv.drew!=null)b=`${esc(L("youDrew"))} ${fpChip(pv.drew)}`;else if(pv.got!=null)b=`${esc(L("youGot",nm(pv.from)))} ${fpChip(pv.got)}`;
    else if(pv.lost!=null)b=`${esc(L("youLost",nm(pv.to)))} ${fpChip(pv.lost)}`;else if(pv.gave!=null)b=`${esc(L("youGave",nm(pv.to)))} ${fpChip(pv.gave)}`;
    else if(pv.pos!=null)b=`🤫 ${esc(L("youHid",pv.pos+1,pv.len))}`}
  // ช่องข่าวสูงคงที่ 2 บรรทัด (ข่าวโต๊ะ + ข่าวลับของฉัน) ไม่ว่าจะมีข่าวหรือไม่ (UX_PLAY R4)
  return `<div class="fp-notes"><p class="fp-note">${a||"&nbsp;"}</p><p class="fp-note me">${b?`🔒 ${b}`:"&nbsp;"}</p></div>`}
// แอนิเมชันตามแอ็กชันล่าสุด (เฉพาะช่วงเฉลย): กองจั่ว = สับ/แอบส่อง/จั่ว/วางคืน · กองทิ้ง = ท่าลงการ์ดตามชนิด · ที่นั่ง = คนทำ/คนโดน
function fpFx(c){const v=c.v,ev=v.ev||{},g=fpG(),r={deck:"",disc:"",act:-1,hit:-1};if(c.ph!=="reveal")return r;
  if(ev.did===g.SHUF)r.deck="shuf";else if(ev.did===g.PEEK)r.deck="peek";else if(ev.drew)r.deck="draw";else if(ev.hid)r.deck="hide";
  if(ev.play){const t=g.ty(ev.play.ids[0]);r.disc=t===g.SKIP?"skip":t===g.ATK?"atk":g.food(ev.play.ids[0])?"pair":"pop";r.act=ev.play.p;if(ev.play.tgt>=0)r.hit=ev.play.tgt}
  else if(ev.nope){r.disc="stamp";r.act=ev.nope.q}else if(ev.cancel)r.disc="cancel";
  else if(ev.did!=null){r.act=ev.p;if(ev.to>=0&&!ev.none)r.hit=ev.to;if(ev.did===g.SKIP)r.disc="skip"}
  else if(ev.gave){r.act=ev.gave.from;r.hit=ev.gave.to}
  return r}
function fpTable(c){const v=c.v,top=v.disc.length?v.disc[v.disc.length-1]:-1,ev=v.ev||{},f=fpFx(c);
  // สับกอง: ไพ่ 2 ฝั่งแยกออกแล้วรูดกลับ 3 รอบ · แอบส่อง: 3 ใบบนยกขึ้นแล้ววางคืน · จั่ว: ใบบนไถลออก · วางคืน: ใบหนึ่งเสียบกลับเข้ากอง
  const extra=f.deck==="shuf"?`<span class="fp-rif" aria-hidden="true">${fpBack("big l")}${fpBack("big r")}</span>`:f.deck==="peek"?`<span class="fp-pk3" aria-hidden="true">${fpBack("big")}${fpBack("big")}${fpBack("big")}</span>`:f.deck==="draw"||f.deck==="hide"?`<span class="fp-mv ${f.deck}" aria-hidden="true">${fpBack("big")}</span>`:"";
  // กองกลางสูงคงที่ (UX_PLAY R3): การ์ดที่รอ "ไม่!" วางทับกองทิ้ง · 3 ใบที่แอบส่อง (เห็นคนเดียว) อยู่ข้างกองจั่วในโต๊ะ
  const p=v.ph==="no"?v.pend:null,off=p&&p.chain%2===1;
  const disc=p?`<span class="fp-disc pend${off?" off":""}"><span class="fp-pc">${p.ids.map((id,k)=>fpCard(id,"big"+(k?" p2":""))).join("")}${p.chain?`<span class="fp-nopes" aria-label="${esc(L("nopesA",p.chain))}">${"✋".repeat(Math.min(p.chain,6))}</span>`:""}</span><small>${esc(L("discH"))}</small></span>`
    :`<span class="fp-disc${f.disc?" fx-"+f.disc:""}">${top>=0?fpCard(top,"big"):`<span class="fp-k empty big" aria-hidden="true"></span>`}<small>${esc(L("discH"))}</small></span>`;
  const peek=c.i>=0&&v.peek&&v.peek.length?`<span class="fp-pkv"><span class="fp-pr">${v.peek.map((id,k)=>`<span class="fp-pk"><small>${k+1}</small>${fpCard(id,"sm")}</span>`).join("")}</span><small>👀 ${esc(L("peekH"))}</small></span>`:"";
  return `<section class="fp-table th-${fpTh()}${ev.boom&&c.ph==="reveal"?" shake"+(ev.boom.out?" big":""):""}" aria-live="polite"><div class="fp-pile">
    <span class="fp-deck${f.deck?" fx-"+f.deck:""}"><span class="fp-dk">${fpBack("big")}${extra}</span><small>${esc(L("deckN",v.deck))}</small><b class="fp-bn" aria-label="${esc(L("bombsA",v.bombs))}">🧨 × ${v.bombs}</b></span>
    ${disc}${peek}</div>${fpNote(c)}</section>`}
// เจอประทัด: การ์ดคว่ำซูมกลางจอ → พลิก → ชนวนลุก การ์ดสั่นแรงขึ้น หัวใจเต้น → ตูม! (แฟลช คลื่นกระแทก เศษกระเด็น) หรือ ถังน้ำสาดดับ (คลื่นน้ำ หยดน้ำ ไอน้ำ)
function fpBang(c){const ev=c.v.ev,b=ev.boom,th=fpTh(),out=!!b.out,A=FP_ART[th];
  const ring=(n,r0,r1,cls)=>Array.from({length:n},(_,k)=>{const a=(k*360/n+(k%3)*9)*Math.PI/180,r=r0+(k*37)%(r1-r0);return `<i class="${cls}" style="--x:${Math.round(Math.cos(a)*r)}px;--y:${Math.round(Math.sin(a)*r)}px;--r:${(k*67)%360}deg;--d:${(k%5)*40}ms"></i>`}).join("");
  const sparks=Array.from({length:12},(_,k)=>`<i style="--a:${k*30}deg;--d:${(k%4)*110}ms"></i>`).join("");
  return `<div class="fp-bang ${out?"out":"save"}" aria-hidden="true"><div class="fp-bv"></div>
    <div class="fp-bc"><div class="fp-flip"><span class="fp-face bk">${fpImg(A[13])}</span><span class="fp-face fr">${fpImg(A[0])}<span class="fp-fuse">${sparks}</span></span></div>${out?"":`<div class="fp-buck">${fpImg(A[1])}</div>`}</div>
    ${out?`<div class="fp-flash"></div><div class="fp-wave1"></div><div class="fp-wave1 w2"></div><div class="fp-deb">${ring(22,160,420,"")}</div>`
      :`<div class="fp-splash"></div><div class="fp-drops">${ring(18,120,330,"")}</div><div class="fp-steam"><i></i><i></i><i></i><i></i></div>`}
    <div class="fp-bt"><b>${esc(L(out?"bang":"phew"))}</b><small>${esc(L(out?"boomOut":"boomSave",fpNm(b.p)))}</small></div></div>`}
// ผู้เล่นในจอมือถือ/คอม: แถบแถวเดียวบนสุด (.pr-strip สูงคงที่) · จอใหญ่: การ์ดที่นั่งแบบเดิม
function fpSeats(c,strip){const v=c.v,f=fpFx(c);
  if(strip)return `<ol class="fp-seats pr-strip" id="fp-strip">${c.names.map((n,i)=>{const dead=!v.alive[i],turn=v.cur===i&&!dead;
    return `<li class="${i===c.i?"me ":""}${turn?"turn ":""}${dead?"dead":""}${i===f.act?" fx-act":""}${i===f.hit?" fx-hit":""}"><b>${turn?"▶ ":""}${esc(n)}</b>${dead?`<em class="ot">💥 ${esc(L("outB"))}</em>`:`<span class="ct" aria-label="${esc(L("cardsN",v.cnt[i]))}">🂠 ${v.cnt[i]}${turn&&v.t>1?` · ×${v.t}`:""}</span>`}</li>`}).join("")}</ol>`;
  return `<ol class="fp-seats">${c.names.map((n,i)=>{const dead=!v.alive[i],turn=v.cur===i&&!dead;
    return `<li class="${i===c.i?"me ":""}${turn?"turn ":""}${dead?"dead":""}${i===f.act?" fx-act":""}${i===f.hit?" fx-hit":""}"><b>${esc(n)}</b>${dead?`<em class="ot">💥 ${esc(L("outB"))}</em>`:`<span class="ct" aria-label="${esc(L("cardsN",v.cnt[i]))}">🂠 ${v.cnt[i]}</span>`}${turn?`<em class="tn">▶ ${esc(L("turnT"))}${v.t>1?` ×${v.t}`:""}</em>`:""}</li>`}).join("")}</ol>`}
function fpEnd(c){const e=c.v.ev.end,nm=fpNm,ord=[e.w].concat(e.out.slice().reverse());
  return `<p class="dd-ins">🏁 ${esc(L("roundEnd",e.r+1,nm(e.w)))}</p><ol class="fp-res">${ord.map((p,k)=>`<li class="${p===c.i?"me ":""}${p===e.w?"w":""}"><span class="rk">${k+1}</span><b class="nm">${p===e.w?"🏆 ":"💥 "}${esc(nm(p))}</b>${e.sip&&e.sip[p]?`<span class="sip">🍺 ${esc(L("sipN",e.sip[p]))}</span>`:""}<b class="p">+${e.pts[p]}</b></li>`).join("")}</ol>
    ${e.sip?`<p class="small muted fp-mid">${esc(L("sipNote"))}</p>`:""}`}
// ส่วนที่ผู้เล่นกด (วาดใหม่เฉพาะส่วนนี้เมื่อเลือกการ์ด)
// โครงคงที่ทุกตา (UX_PLAY 3): บรรทัดสถานะ (สูงคงที่) → แถวปุ่ม (สูงคงที่ · ช่องแถบยืนยันของเปลือก) → มือ
// ตัวเลือกชั่วคราว (เลือกเพื่อน / ที่วางประทัด) = แผงลอย .pr-pop เหนือแถวปุ่ม ไม่ดันมือไพ่
function fpPlay(c){const v=c.v,g=fpG(),s=fpSel(c),can=c.myTurn&&!c.locked,ph=v.ph;let st="",me=false,acts=`<div id="pr-dock-slot"></div>`,pop="",ax="",sel=()=>false,ok=()=>false;
  if(!v.alive[c.i])st=`💥 ${esc(L("youOut"))}`;
  else if(can&&ph==="turn"){ok=id=>fpCan(v,c.i,id);sel=id=>s.ids.includes(id);me=true;
    st=esc(v.t>1?L("hintAtk",v.t):L("hintTurn"));
    if(s.ids.length===1&&g.food(s.ids[0]))st=esc(L("hintPair"));else if(s.ids.length===1)st=`${fpChip(s.ids[0])} ${esc(fpTD(g.ty(s.ids[0])))}`;
    if(fpNeedTg(s))pop=`<div class="pr-pop fp-tgs" role="group" aria-label="${esc(L("pickTg"))}"><b>${esc(L(s.ids.length===2?"pickSteal":"pickFav"))}</b>${fpTargets(v,c.i).map(j=>`<button type="button" class="fp-tg" data-tg="${j}" aria-pressed="${s.tg===j}">${esc(fpNm(j))} <small>🂠 ${v.cnt[j]}</small></button>`).join("")}</div>`;
    acts+=`<button type="button" class="btn ${s.ids.length?"ghost ":""}fp-draw" id="fp-draw">🂠 ${esc(L("drawBtn"))}</button>`}
  else if(can&&ph==="no"){const n=v.hand.find(id=>g.ty(id)===g.NOPE);me=true;st=esc(n!=null?L("hintNo"):L("hintNoNone"));ax=" no";
    acts+=`${n!=null?`<button type="button" class="btn fp-nope" id="fp-nope" data-id="${n}">✋ ${esc(L("nopeBtn"))}</button>`:""}<button type="button" class="btn ${n!=null?"ghost":""}" id="fp-pass">👌 ${esc(L("passBtn"))}</button>`}
  else if(can&&ph==="give"){ok=()=>true;sel=id=>s.ids.includes(id);me=true;st=esc(L("hintGive",fpNm(v.pend.p)))}
  else if(can&&ph==="hide"){const n=v.deck,opts=[[0,L("posTop")],[1,L("posN",2)],[2,L("posN",3)],[Math.floor(n/2),L("posMid")],[n,L("posBot")]].filter((x,k,a)=>x[0]<=n&&a.findIndex(y=>y[0]===x[0])===k);
    me=true;st=esc(L("hintHide",n));
    pop=`<div class="pr-pop fp-pos" role="group" aria-label="${esc(L("hintHide",n))}">${opts.map(([p,t])=>`<button type="button" class="fp-tg" data-pos="${p}" aria-pressed="${!s.rand&&s.pos===p}">${esc(t)}</button>`).join("")}<button type="button" class="fp-tg" data-pos="r" aria-pressed="${s.rand}">🎲 ${esc(L("posRand"))}</button></div>`}
  else st=esc(c.locked?L("sent"):L("handH",v.hand.length));
  const hand=`<div class="fp-hand${can&&(ph==="turn"||ph==="give")?"":" off"}" id="fp-hand" role="group" aria-label="${esc(L("handH",v.hand.length))}">${v.hand.map(id=>{const pl=ok(id),on=sel(id),mt=can&&ph==="turn"&&s.ids.length===1&&g.food(s.ids[0])&&!on&&g.ty(id)===g.ty(s.ids[0]);
    return `<button type="button" class="fp-c${pl?" pl":""}${mt?" mt":""}" data-id="${id}" aria-pressed="${on}"${pl?"":" disabled"}>${fpCard(id)}</button>`}).join("")}</div>`;
  return `<p class="pr-status${me?" me":""}" role="status">${st}</p><div class="pr-acts${ax}">${acts}${pop}</div>${hand}`}
function fpRefresh(c){const el=document.getElementById("fp-play");if(!el)return;const dk=document.querySelector(".dd-dock.in-slot");el.innerHTML=fpPlay(c);
  const slot=el.querySelector("#pr-dock-slot");if(slot&&dk)slot.replaceWith(dk);fpBindPlay(c)}
function fpBindPlay(c){const v=c.v,g=fpG(),s=fpSel(c);
  const sync=()=>{c.set(fpMove(v,s),true);const ok=document.getElementById("dd-ok");if(ok)ok.textContent=GM.okLabel(c)};
  document.querySelectorAll("#fp-hand [data-id]").forEach(b=>b.onclick=()=>{if(b.disabled)return;const id=+b.dataset.id;
    if(v.ph==="give")s.ids=s.ids[0]===id?[]:[id];
    else if(g.food(id)){if(s.ids.includes(id))s.ids=s.ids.filter(x=>x!==id);else if(s.ids.length===1&&g.food(s.ids[0])&&g.ty(s.ids[0])===g.ty(id))s.ids=[s.ids[0],id];else s.ids=[id]}
    else s.ids=s.ids.length===1&&s.ids[0]===id?[]:[id];
    if(!fpNeedTg(s))s.tg=-1;Sound.play("pick");fpRefresh(c);sync()});
  document.querySelectorAll("[data-tg]").forEach(b=>b.onclick=()=>{s.tg=+b.dataset.tg;Sound.play("click");document.querySelectorAll("[data-tg]").forEach(x=>x.setAttribute("aria-pressed",String(+x.dataset.tg===s.tg)));sync()});
  document.querySelectorAll("[data-pos]").forEach(b=>b.onclick=()=>{const r=b.dataset.pos==="r";s.rand=r;s.pos=r?Math.floor(Math.random()*(v.deck+1)):+b.dataset.pos;Sound.play("click");
    document.querySelectorAll("[data-pos]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));sync()});
  const d=document.getElementById("fp-draw");if(d)d.onclick=()=>{s.ids=[];c.submit([-1])};
  const n=document.getElementById("fp-nope");if(n)n.onclick=()=>c.submit([+n.dataset.id]);
  const p=document.getElementById("fp-pass");if(p)p.onclick=()=>c.submit([-1]);
  sync()}
const GM={key:"fp",solo:true,slug:"/games/firecracker-panic",icon:"🧨",make:makeFPCore,optsDef:{rounds:3,sip:false,theme:"sk"},cardFocus:true,scrBoard:"reveal",
  hideBoard:c=>!(c.v&&c.v.ev&&c.v.ev.end),   // แต้มเปลี่ยนเฉพาะตอนจบรอบ: ระหว่างรอบไม่ต้องโชว์อันดับ
  optsHTML(o){const g=fpG(),th=FP_ART[o.theme]?o.theme:"sk",f=t=>g.DECK.findIndex(x=>x[0]===t);
    return `<div class="fp-thp"><span>${esc(L("themeL"))}</span><div class="fp-ths" role="radiogroup" aria-label="${esc(L("themeL"))}">${g.THEMES.map(k=>`<button type="button" class="fp-thb" role="radio" data-th="${k}" aria-checked="${k===th}"><span class="fp-thc">${fpBack("sm",k)}${fpCard(f(g.BOMB),"sm",k)}${fpCard(f(g.DEF),"sm",k)}</span><b>${esc(L("themes")[k])}</b></button>`).join("")}</div></div>
    <div class="row2"><span>${esc(L("roundsL"))}</span><div class="dd-step"><button type="button" data-st="-1" aria-label="−">−</button><b id="o-rd">${o.rounds}</b><button type="button" data-st="1" aria-label="+">+</button></div></div><small class="muted">${esc(L("roundsS"))}</small>
    <label class="dd-sw"><input type="checkbox" id="o-sip"${o.sip?" checked":""}><span><b>🍺 ${esc(L("sipL"))}</b><small>${esc(L("sipS"))}</small></span></label>`},
  optsBind(el,o,save){el.querySelectorAll("[data-st]").forEach(b=>b.onclick=()=>{o.rounds=Math.max(1,Math.min(5,(o.rounds||3)+ +b.dataset.st));el.querySelector("#o-rd").textContent=o.rounds;save();Sound.play("click")});
    const s=el.querySelector("#o-sip");if(s)s.onchange=()=>{o.sip=s.checked;save();Sound.play("click")};
    el.querySelectorAll("[data-th]").forEach(b=>b.onclick=()=>{o.theme=b.dataset.th;el.querySelectorAll("[data-th]").forEach(x=>x.setAttribute("aria-checked",String(x===b)));save();Sound.play("click")})},
  optsRead:o=>({rounds:o.rounds||3,sip:!!o.sip,theme:FP_ART[o.theme]?o.theme:"sk"}),
  optsLine:(o,L)=>"🎴 "+L("themes")[FP_ART[o.theme]?o.theme:"sk"]+" · "+L("roundsN",o.rounds)+(o.sip?" · 🍺 "+L("sipL"):""),
  label(c){const v=c.v;if(!v)return "";const r=c.ph==="reveal"&&v.ev&&v.ev.end?v.ev.end.r:v.r;return L("roundOf",Math.min(r+1,v.rounds),v.rounds)},
  okLabel:c=>{const v=c.v;if(!v)return L("confirm");if(v.ph==="give")return L("giveBtn");if(v.ph==="hide")return L("hideBtn");const s=GM._s;return s&&fpNeedTg(s)&&s.tg<0?L("pickTgFirst"):L("playBtn")},
  confirm:c=>!(c.v&&c.v.ph==="no"),
  waitLabel:c=>{const v=c.v;if(!v)return "";if(v.ph==="no")return L("waitNo");if(v.ph==="give"&&v.pend)return L("waitGive",fpNm(v.pend.tgt));if(v.ph==="hide")return L("waitHide",fpNm(v.cur));return v.cur>=0?L("waitTurn",fpNm(v.cur)):""},
  render(c){GM._c=c;const v=c.v;if(!v)return "";const ev=v.ev||{};
    if(c.ph==="reveal"&&ev.end)return fpEnd(c);
    const bang=c.ph==="reveal"&&ev.boom?fpBang(c):"";
    if(c.i<0||!v.hand)return `<div class="fp-scr">${bang+fpTable(c)+fpSeats(c)}</div>`;
    // ผู้เล่น: แถบผู้เล่น → กองกลาง (โฟกัส) → สถานะ → ปุ่ม → มือ · ลำดับเดียวกันทุกตาทุกเฟส
    return `${bang}${fpSeats(c,true)}${fpTable(c)}<div id="fp-play">${fpPlay(c)}</div>`},
  bind(c){GM._c=c;const v=c.v;{const sp=document.getElementById("fp-strip"),t=sp&&sp.querySelector(".turn");if(t)sp.scrollLeft=Math.max(0,t.offsetLeft-sp.clientWidth/2+t.offsetWidth/2)}
    if(!v||!v.hand||c.i<0)return;fpBindPlay(c);
    // ไม่มี ไม่! ในมือ: ปล่อยผ่านเองหลังหน่วงสุ่ม (คนอื่นเดาไม่ได้ทันทีว่าใครไม่มี)
    if(c.myTurn&&!c.locked&&v.ph==="no"&&!v.hand.some(id=>fpG().ty(id)===fpG().NOPE)){const n=c.st.n;c.stage(900+Math.random()*1600,()=>{if(c.st.n===n&&GM._c&&GM._c.st.n===n)c.submit([-1])})}},
  fx(c){const ev=c.v&&c.v.ev||{},g=fpG();
    if(ev.end){c.snd("cardSweep");c.stage(600,()=>c.snd("sting"));if(c.i>=0&&ev.end.w===c.i)c.stage(1300,()=>c.snd("win"));return}
    // เจอประทัด: จังหวะเสียงตรงกับแอนิเมชันใน fp_css (พลิก 650 · ชนวน 900 · หัวใจเต้นถี่ขึ้น · ตูม 2500 / สาดน้ำ 2000)
    if(ev.boom){const out=ev.boom.out;c.snd("cardDraw");c.stage(650,()=>c.snd("cardFlip"));c.stage(900,()=>c.snd("fuse",undefined,out?1.6:1.1));
      (out?[1000,1450,1820,2120,2350]:[1000,1420,1750]).forEach(t=>c.stage(t,()=>c.snd("heart")));
      if(out)c.stage(2500,()=>c.snd("boom"));else{c.stage(1900,()=>c.snd("whoosh"));c.stage(2000,()=>c.snd("douse"));c.stage(2600,()=>c.snd("ok"))}return}
    if(ev.nope){c.snd("stamp");c.stage(180,()=>c.snd("no"));return}
    if(ev.cancel){c.snd("no");return}
    if(ev.play){const t=g.ty(ev.play.ids[0]);c.snd(t===g.SKIP||t===g.ATK?"whoosh":"cardSlap");if(t!==g.SKIP&&t!==g.ATK)return;c.stage(120,()=>c.snd("cardSlap"));return}
    if(ev.did===g.SHUF){c.snd("cardShuffle");return}
    if(ev.did===g.PEEK){[0,140,280].forEach(t=>c.stage(t,()=>c.snd("cardFlip")));return}
    if(ev.did===g.SKIP){c.snd("whoosh");return}
    if(ev.did===g.ATK){c.snd("whoosh");c.stage(250,()=>c.snd("cardToss"));return}
    if(ev.did===g.F0&&!ev.none){c.snd("swipe");c.stage(200,()=>c.snd("cardDeal"));return}
    if(ev.did!=null||ev.gave){c.snd("cardDeal");return}
    if(ev.hid){c.snd("cardPlace");c.stage(300,()=>c.snd("knock"));return}
    if(ev.drew){c.snd("cardDraw");return}
    c.snd("click")},
  rulesArt(){const g=fpG(),f=t=>g.DECK.findIndex(x=>x[0]===t);return `<div class="ra fp-ra">${fpBack("sm")}<b>→</b>${fpCard(f(g.BOMB),"sm")}<b>→</b>${fpCard(f(g.DEF),"sm")}<b>or</b><span class="fp-boomic" aria-hidden="true">💥</span></div>`},
  I:{th:{title:"ประทัดป่วน",tagline:"เกมไพ่จั่วหนีประทัดของ Beepbloom ในกองมีประทัดซ่อนอยู่ จั่วเจอโดยไม่มีถังน้ำ ตูม! ออกจากรอบทันที หลบ โยนตาให้เพื่อน แอบส่อง ขโมยการ์ด แล้วรอดให้ถึงคนสุดท้าย เล่นบนมือถือ 2–10 คน",
      pitch:["📱 ทุกคนใช้มือถือตัวเอง การ์ดในมือเป็นความลับ","🧨 จั่วทีไรใจเต้นทุกที ใครจะโดนประทัดก่อน","✋ ใครลงอะไร กด “ไม่!” ยกเลิกได้ทันที · 🖥️ จอใหญ่โชว์กองจั่ว ประทัดที่เหลือ และใครยังรอดอยู่"],
      how:["แจกคนละ 7 ใบ + ถังน้ำ 1 ใบ · ในกองจั่วมีประทัดน้อยกว่าจำนวนคน 1 ลูก","ตาของคุณ ลงการ์ดกี่ใบก็ได้ (หรือไม่ลงเลย) แล้วกด “จั่วไพ่” 1 ใบเพื่อจบตา","จั่วเจอ 🧨 ประทัด: มีถังน้ำ 🪣 = ดับได้ แล้วแอบเลือกว่าจะวางประทัดคืนตรงไหนของกอง · ไม่มี = ตูม! ออกจากรอบ","🏃 หลบ = จบตาไม่ต้องจั่ว · 🎯 โยนให้ = จบตาไม่ต้องจั่ว คนถัดไปเล่น 2 ตา · 👀 แอบส่อง 3 ใบบน · 🌀 สับกอง · 🙏 ขอหน่อย = เพื่อนเลือกการ์ดให้คุณ 1 ใบ","ของกิน (🍢🍿🍭🍗🍦) ลงคู่ที่เหมือนกัน ขโมยการ์ดสุ่มจากเพื่อน 1 ใบ","ทุกครั้งที่มีคนลงการ์ด ทุกคนกด ✋ “ไม่!” ยกเลิกได้ (ไม่! ซ้อน ไม่! ได้) · คนรอดคนสุดท้ายชนะรอบ · หมดเวลา ระบบจั่วให้"],
      scoreRule:"ทุกรอบได้แต้มเท่าจำนวนคนที่ออกก่อนคุณ ผู้ชนะได้ (จำนวนคน − 1) · รวมทุกรอบ · โหมดวงเหล้า: โดนประทัดจิบ 2 (ดื่มอย่างรับผิดชอบ น้ำเปล่าก็ได้)",
      tips:["ถังน้ำ 1 ใบ = รอดได้ 1 ครั้ง เก็บไว้ให้ดี","แอบส่องแล้วเจอประทัดอยู่บน? หลบ โยนให้ หรือสับกองทิ้ง","ดับประทัดแล้ววางไว้บนสุด คนถัดไปโดนแน่ ถ้าไม่มีถังน้ำ","เก็บ ✋ ไม่! ไว้กันคนขโมยการ์ดหรือโยนตาใส่คุณ"],
      themeL:"ธีมการ์ด",themes:{sk:"สงกรานต์",wat:"งานวัด"},
      roundsL:"จำนวนรอบ",roundsS:"รอบละราว 5–10 นาที",roundsN:n=>`${n} รอบ`,roundOf:(a,b)=>`รอบ ${a}/${b}`,sipL:"โหมดวงเหล้า",sipS:"โดนประทัดจิบ 2 · ดื่มอย่างรับผิดชอบ น้ำเปล่าก็ได้",
      cn:["ประทัด","ถังน้ำ","ไม่!","แอบส่อง","หลบ","โยนให้","สับกอง","ขอหน่อย","ลูกชิ้นปิ้ง","ข้าวโพดคั่ว","สายไหม","ไก่ย่าง","ไอติมกะทิ"],
      cd:["จั่วเจอแล้วไม่มีถังน้ำ = ตูม! ออกจากรอบ","ใช้อัตโนมัติเมื่อจั่วเจอประทัด แล้วแอบวางประทัดคืนกอง","ยกเลิกการ์ดที่เพิ่งลง ใช้ตอนไหนก็ได้ ซ้อนกันได้","ดู 3 ใบบนกองแบบลับ ๆ","จบตาโดยไม่ต้องจั่ว","จบตาโดยไม่ต้องจั่ว คนถัดไปต้องเล่น 2 ตา","สับกองจั่วใหม่","เลือกเพื่อน 1 คน เขาต้องเลือกการ์ดให้คุณ 1 ใบ","ลงคู่ที่เหมือนกัน ขโมยการ์ดสุ่มจากเพื่อน 1 ใบ"],
      playBtn:"ลงการ์ด",pickTgFirst:"เลือกเพื่อนก่อน",drawBtn:"จั่วไพ่ จบตา",giveBtn:"ให้ใบนี้",hideBtn:"วางประทัดตรงนี้",nopeBtn:"ไม่!",passBtn:"ปล่อยผ่าน",
      turnT:"ตานี้",outB:"ออกแล้ว",cardsN:n=>`${n} ใบ`,handH:n=>`การ์ดในมือ (${n})`,deckN:n=>`กองจั่ว ${n}`,bombsA:n=>`ประทัดในกอง ${n} ลูก`,discH:"กองทิ้ง",nopesA:n=>`โดนไม่! ${n} ครั้ง`,
      hintTurn:"แตะการ์ดที่สว่างเพื่อลง หรือกดจั่วไพ่จบตา",hintAtk:n=>`โดนโยนให้! ต้องเล่นอีก ${n} ตา`,hintPair:"แตะของกินแบบเดียวกันอีกใบให้ครบคู่",pickTg:"เลือกเพื่อน",pickFav:"ขอการ์ดจากใคร?",pickSteal:"ขโมยจากใคร?",
      hintNo:"จะบอก “ไม่!” ยกเลิกการ์ดนี้ไหม?",hintNoNone:"ไม่มีการ์ด “ไม่!” ในมือ · ระบบปล่อยผ่านให้",hintGive:n=>`${n} ขอหน่อย! เลือกการ์ด 1 ใบให้เขา`,hintHide:n=>`ดับประทัดแล้ว! แอบเลือกที่วางประทัดคืนกอง (กองมี ${n} ใบ)`,
      posTop:"บนสุด",posN:n=>`ใบที่ ${n}`,posMid:"กลางกอง",posBot:"ล่างสุด",posRand:"สุ่ม",sent:"ส่งแล้ว รอเพื่อน…",youOut:"คุณโดนประทัดแล้ว นั่งเชียร์เพื่อนต่อได้เลย",peekH:"3 ใบบนกอง (เห็นคนเดียว)",
      played:n=>`${n} ลง`,onT:n=>`ใส่ ${n}`,nopeT:n=>`${n} บอก ไม่!`,stOn:"การ์ดจะทำงาน",stOff:"การ์ดจะโดนยกเลิก",cancelT:n=>`การ์ดของ ${n} โดนยกเลิก`,pendT:n=>`${n} ลง`,
      didPeek:n=>`${n} แอบส่อง 3 ใบบน`,didSkip:n=>`${n} หลบ ไม่ต้องจั่ว`,didAtk:(n,t)=>`${n} โยนให้ ${t} เล่น 2 ตา`,didShuf:n=>`${n} สับกองแล้ว`,didFav:(n,t)=>`${n} ขอการ์ดจาก ${t}`,didSteal:(n,t)=>`${n} ขโมยการ์ดจาก ${t}`,didNone:t=>`${t} ไม่มีการ์ดเหลือ`,
      gaveT:(a,b)=>`${a} ให้การ์ด ${b} 1 ใบ`,hidT:n=>`${n} แอบวางประทัดคืนกองแล้ว`,drewT:n=>`${n} จั่ว 1 ใบ`,autoT:"หมดเวลา",
      boomOut:n=>`ตูม! ${n} โดนประทัด ออกจากรอบ`,boomSave:n=>`${n} จั่วเจอประทัด! ใช้ถังน้ำดับทัน`,bang:"ตูม!",phew:"รอดหวุดหวิด!",
      youDrew:"คุณจั่วได้",youGot:n=>`ได้จาก ${n}:`,youLost:n=>`${n} ได้การ์ดคุณไป:`,youGave:n=>`คุณให้ ${n}:`,youHid:(p,n)=>`คุณวางประทัดไว้ใบที่ ${p} จากบน (กองมี ${n} ใบ)`,
      waitTurn:n=>`ตาของ ${n}`,waitNo:"รอดูว่าใครจะกด “ไม่!”",waitGive:n=>`รอ ${n} เลือกการ์ดให้`,waitHide:n=>`${n} กำลังแอบวางประทัดคืนกอง`,
      roundEnd:(r,n)=>`จบรอบ ${r} · ${n} รอดคนสุดท้าย!`,sipN:n=>`จิบ ${n}`,sipNote:"ดื่มอย่างรับผิดชอบ น้ำเปล่าก็ได้"},
    en:{title:"FIRECRACKER PANIC",tagline:"Beepbloom's draw-and-dodge card game. Firecrackers hide in the deck; draw one without a Water Bucket and BANG, you're out. Dodge, pass turns, peek and steal to be the last one standing. 2–10 players on their own phones.",
      pitch:["📱 Everyone uses their own phone, hands stay secret","🧨 Every draw is a gamble: who gets the firecracker?","✋ Anyone can shout “No Way!” to cancel a card · 🖥️ The big screen shows the deck, firecrackers left and who's still in"],
      how:["Everyone gets 7 cards + 1 Water Bucket · the deck holds one firecracker fewer than the number of players","On your turn, play as many cards as you like (or none), then press “Draw” to end your turn","Drew a 🧨 Firecracker? With a 🪣 Water Bucket you put it out and secretly choose where it goes back in the deck · without one: BANG, you're out","🏃 Dodge = end your turn without drawing · 🎯 Pass It On = end your turn without drawing, the next player takes 2 turns · 👀 Peek at the top 3 · 🌀 Shuffle · 🙏 Pretty Please = a friend picks a card to give you","Snacks (🍢🍿🍭🍗🍦): play a matching pair to steal a random card from a friend","Whenever someone plays a card, anyone can press ✋ “No Way!” to cancel it (No Way! can cancel No Way!) · last one standing wins the round · out of time: you draw automatically"],
      scoreRule:"Each round you score 1 point for every player who went out before you; the winner scores (players − 1) · added up over all rounds · Drinking mode: blow up, sip 2 (drink responsibly, water is fine)",
      tips:["One Water Bucket = one extra life. Guard it","Peeked and saw a firecracker on top? Dodge, pass it on or shuffle","After putting one out, hide it on top: the next player is toast unless they have a bucket","Keep a ✋ No Way! to stop people stealing from you or passing turns your way"],
      themeL:"Card theme",themes:{sk:"Songkran",wat:"Temple Fair"},
      roundsL:"Rounds",roundsS:"About 5–10 minutes per round",roundsN:n=>`${n} rounds`,roundOf:(a,b)=>`Round ${a}/${b}`,sipL:"Drinking mode",sipS:"Blow up, sip 2 · drink responsibly, water is fine",
      cn:["Firecracker","Water Bucket","No Way!","Sneak Peek","Dodge","Pass It On","Shuffle","Pretty Please","Meatball Skewer","Popcorn","Cotton Candy","Grilled Chicken","Coconut Ice Cream"],
      cd:["Draw it without a Water Bucket and BANG, you're out","Used automatically when you draw a firecracker; then hide it back in the deck","Cancel the card just played; any time, can be stacked","Secretly look at the top 3 cards","End your turn without drawing","End your turn without drawing; the next player takes 2 turns","Shuffle the deck","Pick a friend; they choose a card to give you","Play a matching pair to steal a random card from a friend"],
      playBtn:"Play card",pickTgFirst:"Pick a player first",drawBtn:"Draw & end turn",giveBtn:"Give this one",hideBtn:"Hide it here",nopeBtn:"No Way!",passBtn:"Let it go",
      turnT:"turn",outB:"out",cardsN:n=>`${n} cards`,handH:n=>`Your hand (${n})`,deckN:n=>`Deck ${n}`,bombsA:n=>`${n} firecrackers in the deck`,discH:"Discard",nopesA:n=>`No Way! ×${n}`,
      hintTurn:"Tap a bright card to play it, or draw to end your turn",hintAtk:n=>`Passed to you! ${n} turns to go`,hintPair:"Tap a matching snack to make a pair",pickTg:"Pick a player",pickFav:"Ask whom?",pickSteal:"Steal from whom?",
      hintNo:"Shout “No Way!” to cancel this card?",hintNoNone:"No “No Way!” in your hand · letting it go for you",hintGive:n=>`${n} says pretty please: pick a card to give`,hintHide:n=>`Phew, it's out! Secretly choose where the firecracker goes (${n} cards in the deck)`,
      posTop:"Top",posN:n=>`${n}${n===2?"nd":"rd"} card`,posMid:"Middle",posBot:"Bottom",posRand:"Random",sent:"Sent, waiting for others…",youOut:"You blew up. Stick around and watch the rest!",peekH:"Top 3 cards (only you see this)",
      played:n=>`${n} played`,onT:n=>`on ${n}`,nopeT:n=>`${n} says No Way!`,stOn:"card will work",stOff:"card will be cancelled",cancelT:n=>`${n}'s card was cancelled`,pendT:n=>`${n} played`,
      didPeek:n=>`${n} peeked at the top 3`,didSkip:n=>`${n} dodged, no draw`,didAtk:(n,t)=>`${n} passed it on: ${t} takes 2 turns`,didShuf:n=>`${n} shuffled the deck`,didFav:(n,t)=>`${n} asks ${t} for a card`,didSteal:(n,t)=>`${n} stole a card from ${t}`,didNone:t=>`${t} has no cards left`,
      gaveT:(a,b)=>`${a} gave ${b} a card`,hidT:n=>`${n} hid the firecracker back in the deck`,drewT:n=>`${n} drew a card`,autoT:"time's up",
      boomOut:n=>`BANG! ${n} drew a firecracker and is out`,boomSave:n=>`${n} drew a firecracker! Water Bucket to the rescue`,bang:"BANG!",phew:"Phew!",
      youDrew:"You drew",youGot:n=>`From ${n}:`,youLost:n=>`${n} took your`,youGave:n=>`You gave ${n}:`,youHid:(p,n)=>`You hid it at card ${p} from the top (${n} in the deck)`,
      waitTurn:n=>`${n}'s turn`,waitNo:"Waiting to see if anyone says No Way!",waitGive:n=>`Waiting for ${n} to pick a card`,waitHide:n=>`${n} is hiding the firecracker`,
      roundEnd:(r,n)=>`Round ${r} over · ${n} is the last one standing!`,sipN:n=>`sip ×${n}`,sipNote:"Drink responsibly, water is fine"}}};
