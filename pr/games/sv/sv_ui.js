// สลาฟ (SLAVE) · หน้าตาเกม = โมดูล GM ของเปลือก pr_shell.js
const SV_SU={C:"♣",D:"♦",H:"♥",S:"♠"},SV_TE={k:"👑",q:"👸",c:"🙂",v:"😓",s:"🧹"};
const svG=()=>GM._g||(GM._g=makeSVCore());
const svTxt=cd=>cd.slice(0,-1)+SV_SU[cd.slice(-1)];
const svTxts=cs=>(cs||[]).map(svTxt).join(" ");
const svImg=(cd,cls="")=>`<span class="sv-k${cls?" "+cls:""}"><img src="__PCCARDS__${cd}.webp?v=__PCV__" alt="${esc(svTxt(cd))}" width="100" height="140" decoding="async" draggable="false"></span>`;
const svTitle=t=>t?`${SV_TE[t]} ${esc(L("tt")[t])}`:"";
// ไพ่ที่เลือกอยู่ (ผูกกับเลขสเต็ป เพื่อไม่ค้างข้ามตา)
function svSel(c){const n=c.st.n;if(!GM._s||GM._s.n!==n)GM._s={n,a:[]};return GM._s}
// ตรวจไพ่ที่เลือก → {ok, why}
function svCheck(v,a){const G0=svG(),ids=a.map(G0.id);
  if(v.ph==="give")return a.length===v.need?{ok:1}:{why:L("pickN",v.need)};
  if(!a.length)return {why:v.lead?L("leadHint"):L("beatHint",v.top.length,svTxts(v.top))};
  if(!G0.isSet(ids))return {why:L("sameRank")};
  if(v.top&&ids.length!==v.top.length)return {why:L("needCnt",v.top.length)};
  if(v.top&&!G0.beats(ids,v.top.map(G0.id)))return {why:L("tooLow",svTxts(v.top))};
  return {ok:1,why:L("comboN")[ids.length-1]}}
function svCanBeat(v){const G0=svG();if(!v.hand||!v.top)return true;return G0.plays({hands:[v.hand.map(G0.id)],top:v.top.map(G0.id)},0).length>0}
const svRM=()=>!!(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches);
// สถานะที่นั่ง: หมดมือ · แลกไพ่ · ผ่าน · ตานี้ (ไอคอน + คำสั้น ไม่ใช้สีอย่างเดียว)
function svSt(c,i){const v=c.v,fin=v.out.indexOf(i),pr=v.pairs||[];
  if(fin>=0)return {cls:"done",h:`<em class="fin">🏁 #${fin+1}</em>`};
  if(v.ph==="give")return pr.some(p=>p[1]===i)?{cls:"turn",h:`<em class="tn">🔄 ${esc(L("swapH"))}</em>`}:{cls:"",h:""};
  if(v.passed[i])return {cls:"pass",h:`<em class="ps">🙅 ${esc(L("passT"))}</em>`};
  if(v.cur===i&&v.ph==="play")return {cls:"turn",h:`<em class="tn">▶ ${esc(L("turnT"))}</em>`};
  return {cls:"",h:""}}
// ข้อความเหตุการณ์ล่าสุดบรรทัดเดียว
function svLine(c){const v=c.v,ev=v.ev&&!v.ev.end&&v.ev.k==="play"?v.ev:{},nm=i=>c.names[i]||"?",a=[];
  if(ev.clear&&ev.p!=null)a.push("🧹 "+L("clearT",nm(v.cur)));else if(ev.pass)a.push("🙅 "+L("passedT",nm(ev.p)));
  if(ev.fin)a.push("🏁 "+L("finT",nm(ev.p),ev.fin));
  if(!a.length)a.push(v.ph==="give"?"🔄 "+L("waitSwap"):v.ph==="play"&&v.cur>=0&&(v.pile||[]).length?"▶ "+L("waitTurn",nm(v.cur)):"");
  return a.join(" · ")}
// กองกลาง: ชุดล่าสุดใหญ่สุด + ใครลง · ชุดก่อนหน้าเล็ก ๆ จาง ๆ · กองเพิ่งเคลียร์ (ช่วงเฉลย) โชว์ชุดสุดท้ายแล้วกวาดออก
function svMid(c,big){const v=c.v,ev=v.ev&&!v.ev.end?v.ev:{},nm=i=>esc(c.names[i]||"?"),pl=v.pile||[],top=pl[pl.length-1],old=pl.slice(0,-1).slice(-3),rv=c.ph==="reveal";
  const row=(x,cls,id)=>`<div class="sv-row${cls}"${id?` id="${id}"`:""} style="--n:${x.c.length}">${x.c.map(cd=>svImg(cd,rv&&!big&&!cls?"new":"")).join("")}</div>`;
  if(top){GM._lt={p:top.p,c:top.c,n:c.st.n};
    return `${old.length?`<div class="sv-old" aria-hidden="true">${old.map(x=>`<span class="sv-ol">${x.c.map(cd=>svImg(cd,"sm")).join("")}</span>`).join("")}</div>`:""}<div class="sv-top"><small class="who">${nm(top.p)} · ${esc(L("comboN")[top.c.length-1])}</small>${row(top,"","sv-row")}</div>`}
  const lt=ev.c?{p:ev.p,c:ev.c}:GM._lt&&c.st.n-GM._lt.n<=1?GM._lt:null;
  if(rv&&ev.clear&&lt)return `<div class="sv-top gone"><small class="who">🧹 ${nm(lt.p)}</small>${row(lt," sweep")}</div>`;
  return `<div class="sv-empty"><span aria-hidden="true">${v.ph==="give"?"🔄":"🃏"}</span><b>${esc(v.ph==="give"?L("swapT"):L("newPile",c.names[v.cur]||"?"))}</b></div>`}
// มือถือ: โต๊ะเล็กด้านบน
// โต๊ะสูงคงที่ (UX_PLAY R3): ช่วงแลกไพ่ = ข้อมูลแลกไพ่อยู่ในโต๊ะ (ไม่แทรกแผงใต้โต๊ะ) · บรรทัดข่าวจองที่เสมอ
function svPile(c,swap){const ln=svLine(c);return `<section class="sv-table" aria-live="polite">${swap||svMid(c,false)}<p class="sv-note">${ln?esc(ln):"&nbsp;"}</p></section>`}
// มือถือ/คอม: ที่นั่งเป็นแถบแถวเดียวสูงคงที่ (.pr-strip)
function svChips(c){const v=c.v;return `<ul class="sv-chips pr-strip" id="sv-strip">${c.names.map((n,i)=>{const s=svSt(c,i),t=v.titles&&v.titles[i];
  return `<li class="${i===c.i?"me ":""}${s.cls}"><b>${t?`<span aria-label="${esc(L("tt")[t])}">${SV_TE[t]}</span> `:""}${esc(n)}</b><span class="ln2"><span class="ct" aria-label="${esc(L("cardsN",v.cnt[i]))}">🂠${v.cnt[i]}</span> ${s.h}</span></li>`}).join("")}</ul>`}
// จอใหญ่: ที่นั่งรอบโต๊ะตามเข็มนาฬิกา บน → ขวา → ล่าง (ขวาไปซ้าย) → ซ้าย
function svRing(N){const sd=N>=4?1:0,t=Math.ceil((N-2*sd)/2),a=[...Array(N).keys()];return {t:a.slice(0,t),r:a.slice(t,t+sd),b:a.slice(t+sd,N-sd).reverse(),l:a.slice(N-sd)}}
function svSeat(c,i){const v=c.v,n=v.cnt[i],t=v.titles&&v.titles[i],s=svSt(c,i),bk=Math.min(n,5),lp=v.pile&&v.pile.length&&v.pile[v.pile.length-1].p===i;
  return `<li class="sv-seat ${s.cls}${lp?" lp":""}" data-p="${i}"><b class="nm">${esc(c.names[i]||"?")}</b><span class="sv-bk" aria-label="${esc(L("cardsN",n))}"><span class="sv-fan" aria-hidden="true" style="--b:${bk}">${Array.from({length:bk},(_,k)=>`<img src="__PCCARDS__back.webp?v=__PCV__" alt="" style="--k:${k}" decoding="async" draggable="false">`).join("")}</span><b class="ct">${n}</b></span>${t||s.h?`<span class="ln">${t?`<small class="tt">${svTitle(t)}</small>`:""}${s.h}</span>`:""}</li>`}
function svFelt(c){const v=c.v,R=svRing(v.N),S=(a,k)=>`<ul class="sv-ring ${k}">${a.map(i=>svSeat(c,i)).join("")}</ul>`,ln=svLine(c);
  return `<div class="sv-felt" id="sv-felt">${S(R.t,"t")}${S(R.l,"l")}<section class="sv-ctr" aria-live="polite">${svMid(c,true)}${ln?`<p class="sv-line">${esc(ln)}</p>`:""}</section>${S(R.r,"r")}${S(R.b,"b")}</div>`}
// เฉลยบนจอใหญ่: ชุดที่ลงพุ่งจากที่นั่งคนลง ขยายกลางจอ ~ครึ่งความสูงจอ แล้วลดลงวางกองกลาง (รวม ~1.9 วิ ใน revealMs 2.3 วิ)
function svZoom(c){const row=document.getElementById("sv-row"),f=document.getElementById("sv-felt"),ev=c.v.ev;if(!row||!f||svRM()||!row.animate)return;
  const r=row.getBoundingClientRect(),b=f.getBoundingClientRect();if(!r.height)return;const sc=Math.max(1,Math.min(innerHeight*.5/r.height,b.width*.92/r.width,b.height*.96/r.height));
  const cx=b.left+b.width/2-(r.left+r.width/2),cy=b.top+b.height/2-(r.top+r.height/2),big=`translate(${cx}px,${cy}px) scale(${sc})`,seat=f.querySelector(`[data-p="${ev.p}"]`);
  let from=`translate(${cx}px,${cy}px) scale(.3)`;if(seat){const q=seat.getBoundingClientRect();from=`translate(${q.left+q.width/2-(r.left+r.width/2)}px,${q.top+q.height/2-(r.top+r.height/2)}px) scale(${Math.min(.4,q.height/r.height)})`}
  row.animate([{transform:from,opacity:.2},{transform:big,opacity:1,offset:.2},{transform:big,offset:.72},{transform:"none"}],{duration:1900,easing:"cubic-bezier(.3,.7,.3,1)",fill:"backwards"});
  f.classList.remove("zm");void f.offsetWidth;f.classList.add("zm")}
// มือถือ: จัดไพ่ในมือให้ใหญ่เต็มความกว้าง (ซ้อนกัน 1–4 แถว ส่วนที่โผล่กว้าง ≥ 44px)
function svLay(h){const bs=[...h.querySelectorAll(".sv-c")],n=bs.length,W0=h.clientWidth,Wc=W0-10;if(!n||Wc<100)return;h.dataset.w=W0;
  // จอกว้าง (คอม/แท็บเล็ตนอน): มือเตี้ยลง ไพ่เล็กลง ให้ปุ่มลงไพ่กับไพ่ในมืออยู่ในจอเดียว (11 พ.ย. 2569)
  // ความสูงมือ: ไม่เกินพื้นที่ที่เหลือใต้แถวปุ่มในจอแรก (มือทั้งหมดอยู่ในจอ ไม่ต้องเลื่อน)
  const big=innerWidth>=900&&innerHeight>=560,room=innerHeight-(h.getBoundingClientRect().top+scrollY)-12,Hm=Math.max(140,Math.min(innerHeight*(big?.27:.38),room)),Wx=big?118:160,f=.4,ov=.58,lf=.16,C=[];
  for(let r=1;r<=4;r++){const per=Math.ceil(n/r);if(r>1&&Math.ceil(n/(r-1))===per)continue;let W=per>1?Wc/(1+(per-1)*f):Wc;if(per>1&&W*f<44)W=Wc-(per-1)*44;
    W=Math.min(W,Wx,Hm/(1.4*(1+(r-1)*ov+lf)));if(W>=40)C.push({r,W})}
  // แถวน้อยที่สุดที่ไพ่ใหญ่เกือบเท่าแบบดีที่สุด (ไม่ให้มือสูงเกินจอ)
  const mx=Math.max(0,...C.map(x=>x.W)),best=C.find(x=>x.W>=Math.min(mx*.75,80))||{r:4,W:40},{r,W}=best,H=W*1.4,base=Math.floor(n/r),ex=n%r,top=H*lf;let k=0;
  for(let y=0;y<r;y++){const m=base+(y<ex?1:0),S=m>1?Math.min(W*1.06,(Wc-W)/(m-1)):0,x0=5+(Wc-((m-1)*S+W))/2;
    for(let j=0;j<m;j++,k++){const rot=m>1?(j-(m-1)/2)*Math.min(2.4,14/m):0;bs[k].style.cssText=`left:${(x0+j*S).toFixed(1)}px;top:${(top+y*H*ov).toFixed(1)}px;width:${W.toFixed(1)}px;--r:${rot.toFixed(2)}deg`}}
  h.style.height=Math.ceil(top+(r-1)*H*ov+H+6)+"px";h.classList.add("lay")}
function svEnd(c){const e=c.v.ev.end,v=c.v,nm=i=>c.names[i]||"?";
  return `<p class="dd-ins">🏁 ${esc(L("roundEnd",e.r+1))}</p><ol class="sv-res">${e.out.map((p,k)=>`<li class="${p===c.i?"me":""} t-${e.tt[p]}"><span class="rk">${k+1}</span><b class="nm">${esc(nm(p))}</b><span class="tt">${svTitle(e.tt[p])}</span>${e.sip&&e.sip[p]?`<span class="sip">🍺 ${esc(L("sipN",e.sip[p]))}</span>`:""}<b class="p">+${e.pts[p]}</b></li>`).join("")}</ol>
    ${e.sip?`<p class="small muted sv-mid">${esc(L("sipNote"))}</p>`:""}${e.r+1<v.rounds?`<p class="small muted sv-mid">🔄 ${esc(L("nextSwap"))}</p>`:""}`}
// จอใหญ่: ไพ่เต็มจอ · อันดับด้านข้างโชว์เฉพาะตอนจบรอบ (แต้มเปลี่ยนแค่ตอนนั้น ไม่ให้กระพริบทุกตา)
const GM={key:"sv",solo:true,slug:"/games/slave-cards",icon:"👑",make:makeSVCore,optsDef:{rounds:3,sip:false},scrBoard:"reveal",cardFocus:true,hideBoard:c=>!(c.v&&c.v.ev&&c.v.ev.end),
  optsHTML(o){return `<div class="row2"><span>${esc(L("roundsL"))}</span><div class="dd-step"><button type="button" data-st="-1" aria-label="−">−</button><b id="o-rd">${o.rounds}</b><button type="button" data-st="1" aria-label="+">+</button></div></div><small class="muted">${esc(L("roundsS"))}</small>
    <label class="dd-sw"><input type="checkbox" id="o-sip"${o.sip?" checked":""}><span><b>🍺 ${esc(L("sipL"))}</b><small>${esc(L("sipS"))}</small></span></label>`},
  optsBind(el,o,save){el.querySelectorAll("[data-st]").forEach(b=>b.onclick=()=>{o.rounds=Math.max(1,Math.min(10,(o.rounds||3)+ +b.dataset.st));el.querySelector("#o-rd").textContent=o.rounds;save();Sound.play("click")});
    const s=el.querySelector("#o-sip");if(s)s.onchange=()=>{o.sip=s.checked;save();Sound.play("click")}},
  optsRead:o=>({rounds:o.rounds||3,sip:!!o.sip}),
  optsLine:(o,L)=>L("roundsN",o.rounds)+(o.sip?" · 🍺 "+L("sipL"):""),
  label(c){const v=c.v;if(!v)return "";const r=c.ph==="reveal"&&v.ev&&v.ev.end?v.ev.end.r:v.r;return L("roundOf",Math.min(r+1,v.rounds),v.rounds)+(v.ph==="give"&&!(v.ev&&v.ev.end)?" · "+L("swapH"):"")},
  okLabel:c=>c.v&&c.v.ph==="give"?L("giveBtn",c.v.need):L("playBtn"),
  waitLabel:c=>{const v=c.v;if(!v)return "";return v.ph==="give"?L("waitSwap"):v.out.includes(c.i)?L("youDone"):L("waitTurn",c.names[v.cur]||"?")},
  render(c){const v=c.v;if(!v)return "";const ev=v.ev||{};
    if(c.ph==="reveal"&&ev.end)return svEnd(c);
    if(c.i<0||!v.hand)return svFelt(c);
    const me=c.i,can=c.myTurn&&!c.locked,s=svSel(c);
    if(c.locked&&Array.isArray(c.mine))s.a=c.mine.map(svG().code);
    if(!can&&!c.locked)s.a=[];
    s.a=s.a.filter(cd=>v.hand.includes(cd));
    // ช่วงแลกไพ่: กล่องข้อมูลอยู่ในโต๊ะ · ไพ่ที่ได้คืนระหว่างเล่น = ดาว ★ บนไพ่ในมือ (.rc)
    let swap="";
    if(v.ph==="give"){const my=v.need>0;
      swap=my?`<div class="sv-swap"><b>🔄 ${esc(L(v.titles&&v.titles[me]==="k"?"youKing":"youQueen"))}</b><small>${esc(L("gotT"))} ${v.recv?v.recv.map(cd=>svImg(cd,"sm")).join(""):""}</small><small>${esc(L("giveT",v.need))}</small></div>`
        :`<div class="sv-swap"><small>${esc(L("waitSwap"))}</small></div>`;
      if(!my&&v.titles&&(v.titles[me]==="s"||v.titles[me]==="v"))swap=`<div class="sv-swap"><b>${svTitle(v.titles[me])}</b><small>${esc(L("gaveBest",v.titles[me]==="s"?2:1))}</small></div>`}
    const seats=svChips(c),pile=svPile(c,swap);
    const chk=svCheck(v,s.a),beat=v.ph!=="play"||v.lead||svCanBeat(v),fin=v.out.indexOf(me);
    // บรรทัดสถานะสูงคงที่: ตาเรา = คำแนะนำ · หมดมือ = อันดับ · อื่น ๆ = จำนวนไพ่ในมือ
    const st=can?`${esc(chk.why||"")}${!beat&&!s.a.length?" · "+esc(L("cantBeat")):""}`:fin>=0?`🏁 ${esc(L("youFin",fin+1))}`:esc(L("handH",v.hand.length));
    const hint=`<p class="pr-status sv-hint${can?" me":""}${can&&chk.ok?" ok":""}" id="sv-hint" role="status">${st}</p>`;
    // แถวปุ่มสูงคงที่: [ลงไพ่ (แถบยืนยันของเปลือก)] [ผ่าน] [ล้าง] · ไม่ใช่ตาเรา = ข้อความรอในช่องเดียวกัน
    const tiles=`<div class="pr-acts"><div id="pr-dock-slot"></div>${can?`${v.ph==="play"&&!v.lead?`<button type="button" class="btn ghost sv-pass${beat?"":" hot"}" id="sv-pass">🙅 ${esc(L("passBtn"))}</button>`:""}<button type="button" class="btn ghost sv-clr" id="sv-clr"${s.a.length?"":" disabled"}>↩️ ${esc(L("clrBtn"))}</button>`:""}</div>`;
    if(can)c.set(chk.ok?s.a.map(svG().id):null,true);
    const hand=`<div class="sv-hand${can?"":" off"}" id="sv-hand" role="group" aria-label="${esc(L("handH",v.hand.length))}">${v.hand.map(cd=>{const on=s.a.includes(cd);
      return `<button type="button" class="sv-c${v.recv&&v.recv.includes(cd)?" rc":""}" data-c="${cd}" aria-pressed="${on}" aria-label="${esc(svTxt(cd))}"${can?"":" disabled"}><img src="__PCCARDS__${cd}.webp?v=__PCV__" alt="" width="100" height="140" decoding="async" draggable="false"><i aria-hidden="true">✓</i></button>`}).join("")}</div>`;
    return `${seats}${pile}${hint}${tiles}${hand}`},
  bind(c){const h=document.getElementById("sv-hand"),v=c.v;if(GM._ro){GM._ro.disconnect();GM._ro=null}
    // ชิปที่นั่งเลื่อนแนวนอนบนมือถือ: เลื่อนให้เห็นคนที่ถึงตา
    const tc=document.querySelector(".sv-chips li.turn");if(tc&&tc.parentNode.scrollWidth>tc.parentNode.clientWidth)tc.parentNode.scrollLeft=Math.max(0,tc.offsetLeft-(tc.parentNode.clientWidth-tc.offsetWidth)/2);
    if(!h||!v||!v.hand)return;const s=svSel(c);
    svLay(h);if(window.ResizeObserver){GM._ro=new ResizeObserver(()=>{if(+h.dataset.w!==h.clientWidth)svLay(h)});GM._ro.observe(h)}
    const sync=()=>{h.querySelectorAll("[data-c]").forEach(b=>b.setAttribute("aria-pressed",String(s.a.includes(b.dataset.c))));const chk=svCheck(v,s.a),el=document.getElementById("sv-hint"),cl=document.getElementById("sv-clr");
      if(el&&c.myTurn&&!c.locked){el.textContent=chk.why||"";el.classList.toggle("ok",!!chk.ok)}if(cl)cl.disabled=!s.a.length;c.set(chk.ok?s.a.map(svG().id):null,true)};
    h.querySelectorAll("[data-c]").forEach(b=>b.onclick=()=>{if(b.disabled)return;const cd=b.dataset.c,k=s.a.indexOf(cd);
      if(k>=0)s.a.splice(k,1);
      else if(v.ph==="play"&&!s.a.length&&v.top&&v.top.length>1){   // ต่อคู่/ตอง: แตะใบเดียว เลือกแต้มเดียวกันให้ครบจำนวน
        const r=svG().id(cd)>>2,same=v.hand.filter(x=>x!==cd&&svG().id(x)>>2===r).slice(0,v.top.length-1);s.a=[cd].concat(same)}
      else if(v.ph==="play"&&s.a.length&&svG().id(s.a[0])>>2!==svG().id(cd)>>2)s.a=[cd];   // คนละแต้ม: เริ่มเลือกใหม่
      else s.a.push(cd);
      if(v.ph==="give"&&s.a.length>v.need)s.a.shift();
      Sound.play("pick");sync()});
    const p=document.getElementById("sv-pass");if(p)p.onclick=()=>{s.a=[];c.submit([])};
    const cl=document.getElementById("sv-clr");if(cl)cl.onclick=()=>{s.a=[];Sound.play("click");sync()};
    sync()},
  fx(c){const ev=c.v&&c.v.ev||{};
    if(ev.end){c.snd("cardSweep");c.stage(600,()=>c.snd("sting"));if(c.i>=0&&ev.end.out[0]===c.i)c.stage(1300,()=>c.snd("win"));return}
    if(ev.k==="give"){c.snd("cardDeal");c.stage(230,()=>c.snd("cardDeal"));return}
    if(ev.pass){c.snd("knock");if(ev.clear)c.stage(700,()=>c.snd("cardSweep"));return}
    if(ev.c){if(document.getElementById("sv-felt"))svZoom(c);c.snd("cardSlap");if(ev.clear)c.stage(750,()=>c.snd("cardSweep"));return}
    c.snd("click")},

  rulesArt(){const pr=(a,ar)=>`<span class="sv-rp">${ar?"<b>→</b>":""}${a.map(cd=>svImg(cd,"sm")).join("")}</span>`;return `<div class="ra sv-ra">${pr(["3C","3D"])}${pr(["9H","9S"],1)}${pr(["2C","2H"],1)}</div>`},
  I:{th:{title:"สลาฟ",tagline:"ไพ่สลาฟแบบที่คนไทยเล่นกัน ทิ้งไพ่หมดมือก่อนได้เป็นคิง หมดคนสุดท้ายกลายเป็นสลาฟ เล่นบนมือถือ 3–8 คน",
      pitch:["📱 ทุกคนใช้มือถือตัวเอง ไพ่ในมือเป็นความลับ","🖥️ จอใหญ่โชว์กองกลาง จำนวนไพ่ และฉายาของทุกคน","👑 เล่นหลายรอบ เป็นสลาฟเมื่อไร ต้องส่งไพ่ดีให้คิง"],
      how:["แจกไพ่หมดสำรับ · แต้มเล็กไปใหญ่ 3 4 5 … K A 2 · ดอกเล็กไปใหญ่ ♣ ดอกจิก < ♦ ข้าวหลามตัด < ♥ โพธิ์แดง < ♠ โพธิ์ดำ","รอบแรกคนที่มี 3♣ เปิดก่อน · เปิดกองลงได้ทั้งเดี่ยว คู่ ตอง หรือโฟร์ (แต้มเดียวกัน)","คนต่อไปต้องลงจำนวนเท่ากันและใหญ่กว่า (เทียบใบใหญ่สุดในชุด) หรือกดผ่าน · ผ่านแล้วรอกองใหม่","ทุกคนผ่านหมด คนลงล่าสุดเปิดกองใหม่ · หมดมือก่อนเป็นคิง ตามด้วยควีน ไพร่ รองสลาฟ หมดทีหลังสุดเป็นสลาฟ","รอบต่อไป สลาฟให้ไพ่ใหญ่สุด 2 ใบแก่คิง คิงคืนใบไหนก็ได้ 2 ใบ (4 คนขึ้นไป รองสลาฟให้ควีน 1 ใบ) แล้วสลาฟเปิดก่อน","หมดเวลา: ถ้าต้องเปิดกอง ระบบลงใบเล็กสุดให้ · ถ้าต่อกอง ระบบผ่านให้"],
      scoreRule:"ทุกรอบได้แต้มตามลำดับจบ: คิงได้ (จำนวนคน − 1) ไล่ลงทีละ 1 จนสลาฟได้ 0 · รวมทุกรอบ · โหมดวงเหล้า: สลาฟจิบ 2 รองสลาฟจิบ 1 (ดื่มอย่างรับผิดชอบ น้ำเปล่าก็ได้)",
      tips:["เก็บ 2 กับ A ไว้ตัดกองตอนท้าย อย่ารีบทิ้ง","เปิดกองด้วยไพ่เล็ก ๆ ที่เป็นคู่หรือตอง จะทิ้งไพ่ได้ทีละหลายใบ","ได้เป็นคิง คืนไพ่เล็กที่เป็นเศษให้สลาฟ","แตะไพ่ใบเดียวตอนต่อคู่/ตอง ระบบเลือกแต้มเดียวกันให้ครบ"],
      roundsL:"จำนวนรอบ",roundsS:"รอบละราว 5–8 นาที",roundsN:n=>`${n} รอบ`,roundOf:(a,b)=>`รอบ ${a}/${b}`,sipL:"โหมดวงเหล้า",sipS:"จบรอบ สลาฟจิบ 2 รองสลาฟจิบ 1 · ดื่มอย่างรับผิดชอบ น้ำเปล่าก็ได้",
      tt:{k:"คิง",q:"ควีน",c:"ไพร่",v:"รองสลาฟ",s:"สลาฟ"},comboN:["เดี่ยว","คู่","ตอง","โฟร์"],
      playBtn:"ลงไพ่",giveBtn:n=>`คืนไพ่ ${n} ใบ`,passBtn:"ผ่าน",clrBtn:"ล้าง",passT:"ผ่าน",turnT:"ตานี้",cardsN:n=>`${n} ใบ`,handH:n=>`ไพ่ในมือ (${n})`,
      leadHint:"เปิดกอง: เลือกเดี่ยว คู่ ตอง หรือโฟร์",beatHint:(n,t)=>`ต้องลง ${n} ใบ ใหญ่กว่า ${t}`,sameRank:"ต้องเป็นแต้มเดียวกัน",needCnt:n=>`ต้องลง ${n} ใบ`,tooLow:t=>`ยังไม่ใหญ่กว่า ${t}`,pickN:n=>`เลือกไพ่ ${n} ใบเพื่อคืน`,cantBeat:"ไม่มีไพ่สู้ได้ กดผ่าน",
      clearT:n=>`ทุกคนผ่าน · ${n} เปิดกองใหม่`,passedT:n=>`${n} ผ่าน`,finT:(n,k)=>`${n} หมดมือ อันดับ ${k}`,newPile:n=>`${n} เปิดกองใหม่`,swapT:"กำลังแลกไพ่",swapH:"แลกไพ่",
      youKing:"คุณเป็นคิง! สลาฟส่งไพ่ใหญ่สุดมาให้",youQueen:"คุณเป็นควีน! รองสลาฟส่งไพ่ใหญ่สุดมาให้",gotT:"ได้รับ:",giveT:n=>`เลือกไพ่ ${n} ใบในมือ (ใบไหนก็ได้) คืนให้`,gaveBest:n=>`คุณส่งไพ่ใหญ่สุด ${n} ใบให้แล้ว รอรับไพ่คืน`,gotBack:"แลกได้คืนมา:",
      waitSwap:"รอคิง/ควีนเลือกไพ่คืน",waitTurn:n=>`ตาของ ${n}`,youDone:"คุณหมดมือแล้ว รอคนอื่น",youFin:k=>`คุณหมดมือแล้ว อันดับ ${k}`,
      roundEnd:r=>`จบรอบ ${r} · ฉายาใหม่`,sipN:n=>`จิบ ${n}`,sipNote:"ดื่มอย่างรับผิดชอบ น้ำเปล่าก็ได้",nextSwap:"รอบหน้า สลาฟต้องส่งไพ่ใหญ่สุดให้คิง"},
    en:{title:"President",tagline:"The Thai way to play President (สลาฟ): empty your hand first to be President, last one out is the Scum. 3–8 players on their own phones.",
      pitch:["📱 Everyone uses their own phone, hands stay secret","🖥️ The big screen shows the pile, card counts and titles","👑 Several rounds: end up Scum and you hand your best cards to the President"],
      how:["The whole deck is dealt · ranks low to high 3 4 5 … K A 2 · suits low to high ♣ clubs < ♦ diamonds < ♥ hearts < ♠ spades","In round 1 the holder of 3♣ leads · a lead can be a single, pair, triple or four of a kind (same rank)","Next players must play the same number of cards and beat it (compare the highest card), or pass · once you pass you wait for the next pile","When everyone else passes, the last player to play leads a new pile · first out is President, then Vice-President, Citizens, Vice-Scum, and last out is Scum","Next round the Scum gives their 2 best cards to the President, who returns any 2 (with 4+ players the Vice-Scum gives 1 to the Vice-President); then the Scum leads","Out of time: on a lead your lowest card is played, otherwise you pass"],
      scoreRule:"Each round scores by finishing place: President gets (players − 1), down by 1 each place to 0 for the Scum · added up over all rounds · Drinking mode: Scum sips 2, Vice-Scum sips 1 (drink responsibly, water is fine)",
      tips:["Save your 2s and Aces to win piles late","Lead low pairs or triples to shed several cards at once","As President, hand your stray low cards back to the Scum","When following a pair or triple, tap one card and the same rank is picked for you"],
      roundsL:"Rounds",roundsS:"About 5–8 minutes per round",roundsN:n=>`${n} rounds`,roundOf:(a,b)=>`Round ${a}/${b}`,sipL:"Drinking mode",sipS:"End of round: Scum sips 2, Vice-Scum sips 1 · drink responsibly, water is fine",
      tt:{k:"President",q:"Vice-President",c:"Citizen",v:"Vice-Scum",s:"Scum"},comboN:["single","pair","triple","four of a kind"],
      playBtn:"Play",giveBtn:n=>`Give back ${n}`,passBtn:"Pass",clrBtn:"Clear",passT:"passed",turnT:"turn",cardsN:n=>`${n} cards`,handH:n=>`Your hand (${n})`,
      leadHint:"New pile: pick a single, pair, triple or four",beatHint:(n,t)=>`Play ${n} card${n>1?"s":""} higher than ${t}`,sameRank:"Cards must be the same rank",needCnt:n=>`Play exactly ${n}`,tooLow:t=>`Not higher than ${t}`,pickN:n=>`Pick ${n} card${n>1?"s":""} to give back`,cantBeat:"Nothing beats it, pass",
      clearT:n=>`Everyone passed · ${n} leads`,passedT:n=>`${n} passed`,finT:(n,k)=>`${n} is out, place ${k}`,newPile:n=>`${n} leads a new pile`,swapT:"Swapping cards",swapH:"swap",
      youKing:"You're the President! The Scum sent you their best cards",youQueen:"You're the Vice-President! The Vice-Scum sent you their best card",gotT:"You got:",giveT:n=>`Pick any ${n} card${n>1?"s":""} from your hand to give back`,gaveBest:n=>`Your best ${n} card${n>1?"s were":" was"} sent; waiting for cards back`,gotBack:"Swapped in:",
      waitSwap:"Waiting for the President/Vice-President to give cards back",waitTurn:n=>`${n}'s turn`,youDone:"You're out, waiting for the others",youFin:k=>`You're out in place ${k}`,
      roundEnd:r=>`Round ${r} over · new titles`,sipN:n=>`sip ×${n}`,sipNote:"Drink responsibly, water is fine",nextSwap:"Next round the Scum hands their best cards to the President"}}};
