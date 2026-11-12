// ---- 1) ชาเลนจ์วันนี้: Spotlight (หมุนวันละเกม) + ภารกิจ 3 เกม + ชาเลนจ์ที่ปักหมุด ----
let live={gl:0,song:0,df:0,jp:0,nj:0,hsk:0,en:0};
const DK=["gl","df","jp","en","hsk","nj","song"],ROT=["en","gl","jp","df","song","hsk","nj"];
const DN={gl:"Daily Bounty",df:"Daily Fruit",jp:"Daily Kotoba",en:"Daily English",hsk:"Daily Hanzi",nj:"Daily Mission",song:"Daily Bloom"};
const DG={gl:"grandline",df:"devilfruit",jp:"jlpt",en:"english",hsk:"hsk",nj:"ninja",song:"song"};
const ENL=["","A1","A2","B1","B2","C1","C2"],PROGK={gl:"glProg",df:"dfProg",jp:"jpProg",en:"enProg",hsk:"hskProg",nj:"njProg",song:"esq2best"};
const has=k=>{try{return localStorage.getItem(k)!=null}catch(e){return false}};
// ปักหมุด: ค่าที่ผู้เล่นเลือกเอง (bbPins) ถ้ายังไม่เคยเลือก → เกมที่เคยเล่นก่อน แล้วเติมตามลำดับแนะนำ
function getPins(){const p=store.get("bbPins",null);if(Array.isArray(p)){const v=[...new Set(p)].filter(k=>DK.includes(k)).slice(0,3);if(v.length)return v}
  const played=ROT.filter(k=>has(PROGK[k])||(k==="song"&&has("esqDaily")));return [...new Set([...played,...ROT])].slice(0,3)}
let dOpen=false,DI={};
function dailyInfo(){const g=glState(),s=songState(),f=dfState(),j=jpState(),nj=njState(),hk=hskState(),eq=enState(),T=I18N[UI],n=k=>live[k]?fmt(live[k]):0,sc=d=>T.doneS(fmt(d.s));
  return {g,s,I:{
   gl:{done:!!g.daily,badge:g.daily?T.doneB(fmtB(g.daily.b)):"",href:GLGAME+"#/daily",sub:T.glSub(islName(g.dIsl),n("gl")),tag:""},
   df:{done:!!f.daily,badge:f.daily?sc(f.daily):"",href:DFGAME+"#/daily",sub:T.dfSub(n("df")),tag:""},
   jp:{done:!!j.daily,badge:j.daily?sc(j.daily):"",href:JPGAME+"?lv="+j.lv+"#/daily",sub:T.jpSub(j.lv,n("jp")),tag:"N"+j.lv},
   en:{done:!!eq.daily,badge:eq.daily?sc(eq.daily):"",href:ENGAME+"?lv="+eq.lv+"#/daily",sub:T.enSub(eq.lv,n("en")),tag:ENL[eq.lv]},
   hsk:{done:!!hk.daily,badge:hk.daily?sc(hk.daily):"",href:HSKGAME+"?lv="+hk.lv+"#/daily",sub:T.hskSub(hk.lv,n("hsk")),tag:"HSK "+(hk.lv===7?"7–9":hk.lv)},
   nj:{done:!!nj.daily,badge:nj.daily?sc(nj.daily):"",href:NJGAME+"#/daily",sub:T.njSub(n("nj")),tag:""},
   song:{done:s.played,badge:s.played?(s.score!=null?T.doneS(fmt(s.score)):"✓"):"",href:GAME+"?mode=daily",sub:T.songSub(n("song")),tag:""}}}}
function renderToday(){const T=I18N[UI],day=dayKeyTH(),{g,s,I}=dailyInfo();DI=I;
  try{$("t-date").textContent=new Intl.DateTimeFormat(L("locale"),{day:"numeric",month:"short",timeZone:"UTC"}).format(new Date(day+"T00:00:00Z")).toUpperCase()}catch(e){$("t-date").textContent=day}
  // แถวชาเลนจ์: ที่ปักหมุดขึ้นก่อน ที่เหลือซ่อนไว้จนกด "ดูชาเลนจ์อีก"
  const pins=getPins(),ul=$("dlist"),order=[...pins,...DK.filter(k=>!pins.includes(k))];
  order.forEach((k,i)=>{const li=ul.querySelector(`li[data-k="${k}"]`);if(ul.children[i]!==li)ul.insertBefore(li,ul.children[i]);li.hidden=!dOpen&&i>=pins.length;
    const x=I[k],st=$(k+"-st");$(k+"-sub").textContent=x.sub;$("row-"+k).href=x.href;st.textContent=x.done?x.badge:T.notYet;st.classList.toggle("done",x.done)});
  const mb=$("d-more");mb.textContent=dOpen?T.less:T.more(DK.length-pins.length);mb.setAttribute("aria-expanded",String(dOpen));
  // Spotlight: เกมเด่นประจำวัน → ถ้าเล่นแล้ว ไปเกมที่ปักหมุดที่ยังไม่เล่น → เกมอื่นที่ยังไม่เล่น
  const feat=ROT[dayIndex(day)%ROT.length],nd=DK.filter(k=>I[k].done).length,allDone=nd===DK.length;
  const sk=!I[feat].done?feat:(pins.find(k=>!I[k].done)||ROT.find(k=>!I[k].done)||feat),x=I[sk],c=COV[DG[sk]],im=$("spot-img");
  if(c&&im.dataset.k!==sk){im.dataset.k=sk;if(c.ss){im.srcset=c.ss;im.sizes="(min-width:1160px) 700px, (min-width:900px) 62vw, 100vw"}else im.removeAttribute("srcset");im.src=c.s}
  $("spot-art").href=x.href;
  const chip=$("spot-chip");chip.textContent=(x.done?"✓ ":"")+DN[sk].toUpperCase()+(x.tag?" · "+x.tag:"");chip.classList.toggle("done",x.done);
  $("spot-t").textContent=T.spT[sk];$("spot-s").textContent=x.done?T.spDone(x.badge.replace(/^✓\s*/,"")):x.sub+" · "+T.same;
  const cta=$("cta-main");cta.href=x.href;$("cta-main-t").textContent=allDone?T.ctaPractice:T.ctaPlay;cta.classList.toggle("ghost",allDone);cta.classList.toggle("yel",!allDone);
  $("sticky-a").href=x.href;$("sticky-t").textContent=nd?T.ctaNext(DN[sk]):T.ctaToday;STICKY_OK=!allDone;
  // ภารกิจวันนี้: เล่นชาเลนจ์ประจำวันครบ 3 เกม
  const m=Math.min(nd,3);$("mis-n").textContent=`${m} / 3`;$("mis-p").textContent=m>=3?(allDone?T.allDone:T.misDone):T.misP(3-m);
  $("mission").classList.toggle("full",m>=3);document.querySelectorAll("#mission .segs i").forEach((e,i)=>e.classList.toggle("on",i<m));
  $("t-streak").innerHTML=g.voy?T.streak(g.voy):esc(T.streak0);
  const ms=new Date(day+"T00:00:00Z").getTime()-7*36e5+864e5-Date.now(),h=Math.floor(ms/36e5),mm=Math.floor(ms%36e5/6e4);
  $("t-next").textContent=T.next(UI==="th"?`${h} ชม. ${mm} นาที`:`${h}h ${mm}m`);
  $("top-st").hidden=!g.voy;$("top-st-n").textContent=UI==="th"?`${g.voy} วัน`:`${g.voy}-day streak`;
  return {g,s}}
$("d-more").onclick=()=>{dOpen=!dOpen;renderToday()};
// ---- 2) เล่นต่อจากครั้งก่อน: Journey ของ Grand Line + บทเรียนภาษาที่ทำค้างไว้ ----
function renderCont(g){const T=I18N[UI],out=[],gt=id=>(GAMES.find(x=>x.id===id)||{})[UI].t;
  if(g.journeyStarted){const I=GL.isl[g.cur];out.push({href:GLGAME+"#/island/"+g.cur,gid:"grandline",t:gt("grandline"),s:I[UI]+" · "+T.contS(g.nx,g.S,g.curPct),p:g.curPct})}
  for(const [k,gid,href,lab] of [["en","english",ENGAME,l=>ENL[l]],["jp","jlpt",JPGAME,l=>"N"+l],["hsk","hsk",HSKGAME,l=>"HSK "+(+l===7?"7–9":l)]]){
    const P=store.get(PROGK[k],null);if(!P||!P.units||typeof P.units!=="object")continue;
    const lv=(P.set&&P.set.lv)||+Object.keys(P.units)[0]||0,u=P.units[lv]||{},done=Object.values(u).filter(v=>v>0).length,N=(UNITN[k]||{})[lv]||0;if(!done)continue;
    out.push({href:href+"?lv="+lv+"#/path",gid,t:gt(gid),s:lab(lv)+" · "+T.contU(done,N||done),p:N?Math.min(100,Math.round(100*done/N)):0})}
  const sec=$("cont-sec");sec.hidden=!out.length;
  $("conts").innerHTML=out.map(o=>{const c=COV[o.gid];return `<a class="card cont" href="${esc(o.href)}"><span class="art" aria-hidden="true">${c?`<img src="${c.s}" alt="" width="112" height="63" loading="lazy" decoding="async">`:""}</span><span style="min-width:0"><b>${esc(o.t)}</b><small>${esc(o.s)}</small><span class="bar" aria-hidden="true"><i style="width:${o.p}%"></i></span></span></a>`}).join("")}
