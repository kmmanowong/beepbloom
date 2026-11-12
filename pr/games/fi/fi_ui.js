// ตกปลาเสี่ยงดวง (LUCKY CATCH) · หน้าตาเกม = โมดูล GM ของเปลือก pr_shell.js
const FI_E=["🐟","🐠","🦐","🦀","🐋"],FI_H=["⛈️","👢","🐊"];
const fiCard=(c,cls)=>`<span class="fi-card ${c.h!=null?"hz":"fs"}${cls?" "+cls:""}"><i aria-hidden="true">${c.h!=null?FI_H[c.h]:FI_E[c.f]}</i><b>${c.h!=null?"⚠️":"+"+c.v}</b></span>`;
const GM={key:"fi",slug:"/games/lucky-catch",icon:"🎣",make:makeFICore,optsDef:{trips:5},
  optsHTML(o){return `<div class="row2"><span>${esc(L("tripsL"))}</span><div class="dd-step"><button type="button" data-st="-1" aria-label="−">−</button><b id="o-tr">${o.trips}</b><button type="button" data-st="1" aria-label="+">+</button></div></div><small class="muted">${esc(L("tripsS"))}</small>`},
  optsBind(el,o,save){el.querySelectorAll("[data-st]").forEach(b=>b.onclick=()=>{o.trips=Math.max(3,Math.min(8,(o.trips||5)+ +b.dataset.st));el.querySelector("#o-tr").textContent=o.trips;save();Sound.play("click")})},
  optsRead:o=>({trips:o.trips||5}),
  optsLine:(o,L)=>L("tripsN",o.trips),
  label(c){const v=c.v;if(!v)return "";const ev=v.ev||{},t=c.ph==="reveal"&&ev.end&&ev.trip!=null?ev.trip:v.t;return L("tripOf",Math.min(t+1,v.trips),v.trips)},
  confirm:()=>false,   // ปุ่มสองปุ่ม กดแล้วส่งทันที
  waitLabel:c=>c.v&&c.v.me&&!c.v.me.on?L("youHomeT"):L("notYourTurn"),
  render(c){const v=c.v;if(!v)return "";const ev=v.ev||{},nm=i=>c.names[i]||"?";
    if(c.ph==="reveal"){const cards=ev.drawn||[],last=cards.length-1,home=ev.home||[];
      const myGain=c.i>=0&&ev.gain&&ev.gain[c.i]!=null?ev.gain[c.i]:null,lost=c.i>=0&&ev.lost&&ev.lost.includes(c.i);
      const msg=ev.end==="sink"?[`🌊 ${L("sinkH")}`,L("sinkT",(ev.lost||[]).length)]:ev.end==="home"?[`🏠 ${L("allHome")}`,L("tripEnd")]:ev.end==="empty"?[`🧺 ${L("emptyH")}`,L("tripEnd")]:ev.res==="warn"?[`⚠️ ${L("hzWarn")}`,L("hzWarnT")]:[`${FI_E[ev.card?ev.card.f:0]} ${L("fishH",ev.card?ev.card.v:0)}`,L("haulNow",ev.haul)];
      return `<div class="fi-sea${ev.end==="sink"?" sink":""}"><div class="fi-row" id="fi-row">${cards.map((x,k)=>fiCard(x,k===last&&ev.card?"new":"")).join("")}</div></div>
        <div class="fi-msg ${ev.end==="sink"?"bad":ev.res==="warn"?"warn":"ok"}" id="fi-msg"><b>${esc(msg[0])}</b><small>${esc(msg[1])}</small></div>
        ${home.length?`<p class="fi-home">🏠 ${esc(L("homeH"))}: ${home.map(i=>`<span${i===c.i?' class="me"':""}>${esc(nm(i))}</span>`).join("")}${ev.solo?` <em>${esc(L("soloB"))}</em>`:""} <b>+${ev.haul0}${ev.solo?"+5":""}</b></p>`:""}
        ${myGain!=null?`<section class="card dd-mine good"><small>${esc(L("youBanked"))}</small><b class="pts">+${myGain}</b></section>`:lost?`<section class="card dd-mine zero"><small>${esc(L("youLost"))}</small><b class="pts">0</b></section>`:""}`}
    const on=v.aboard.map((a,i)=>a?i:-1).filter(i=>i>=0),me=v.me;
    const hz=`<div class="fi-hz">${FI_H.map((e,h)=>`<span class="${v.hz[h]?"seen":""}">${e}<small>${v.hz[h]?esc(L("hzOnce")):esc(L("hzNone"))}</small></span>`).join("")}</div>`;
    let act="";
    if(c.myTurn&&!c.locked)act=`<div class="fi-act"><button type="button" class="btn xl fi-stay" data-m="1">🎣 ${esc(L("stay"))}</button><button type="button" class="btn xl ghost fi-go" data-m="0">🏠 ${esc(L("goHome",v.haul))}</button></div>`;
    else if(c.myTurn&&c.locked)act=`<p class="fi-pick">${c.mine===1?"🎣 "+esc(L("stay")):"🏠 "+esc(L("goHome",v.haul))}</p>`;
    else if(me&&!me.on)act=`<div class="card dd-secret"><span aria-hidden="true">🏠</span><b>${esc(L("youHomeT"))}</b></div>`;
    return `<div class="fi-top"><div class="dd-rvn"><small>${esc(L("haulL"))}</small><b>${v.haul}</b><small>${esc(L("aboardL",on.length))}</small></div>${me?`<div class="fi-bank"><small>${esc(L("bankL"))}</small><b>${fmt(me.bank)}</b></div>`:""}</div>
      <div class="fi-sea"><div class="fi-row">${v.drawn.map(x=>fiCard(x)).join("")}</div></div>${hz}
      ${c.screen?`<p class="fi-on">🚣 ${on.map(i=>esc(nm(i))).join(" · ")||"—"}</p>`:""}${act}`},
  bind(c){document.querySelectorAll(".fi-act [data-m]").forEach(b=>b.onclick=()=>{document.querySelectorAll(".fi-act [data-m]").forEach(x=>x.disabled=true);c.submit(+b.dataset.m)})},
  fx(c){const ev=c.v&&c.v.ev||{};c.snd(ev.end==="sink"?"no":ev.res==="warn"?"tock":ev.card?"splash":"click");if(c.i>=0&&ev.gain&&ev.gain[c.i]!=null)c.stage(600,()=>c.snd("ok"))},
  rulesArt(){return `<div class="ra ra-f">${[["🐟","+6"],["🐠","+12"],["⛈️","⚠️"],["🦐","+18"],["⛈️","💥"]].map(([e,b],i)=>`<span class="${i===4?"sink":i===2?"hz":""}"><i>${e}</i><b>${b}</b></span>`).join("")}</div>`},
  I:{th:{title:"ตกปลาเสี่ยงดวง",tagline:"เกมปาร์ตี้วัดดวง ทุกคนลงเรือลำเดียวกัน จะตกปลาต่อ หรือรีบกลับฝั่งก่อนเรือล่ม? เล่นพร้อมกันบนมือถือ 2–40 คน",
      pitch:["📱 ทุกคนใช้มือถือตัวเอง ไม่ต้องสมัคร","🖥️ เปิดจอใหญ่ลุ้นไปด้วยกันทั้งห้อง","⏱️ เกมละราว 5 นาที กติกาเข้าใจใน 10 วินาที"],
      how:["ทุกทริปทุกคนออกเรือด้วยกัน จอใหญ่จับของขึ้นมาทีละชิ้น","ปลาเพิ่มของในเรือให้ทุกคนที่ยังอยู่ ส่วนพายุ รองเท้าเก่า จระเข้ เป็นอุปสรรค","ทุกตาเลือกพร้อมกัน: ตกต่อ หรือกลับฝั่งเก็บของในเรือเข้ากระเป๋า","อุปสรรคชนิดเดิมโผล่ครั้งที่ 2 เรือล่ม คนที่ยังอยู่ในเรือเสียของทริปนั้น"],
      scoreRule:"แต้ม = ของที่เก็บเข้ากระเป๋าทุกทริปรวมกัน · กลับฝั่งคนเดียวได้ +5",
      tips:["ยิ่งอยู่ในเรือนาน ยิ่งได้ปลาตัวใหญ่ แต่เสี่ยงเรือล่ม","ดูแถบอุปสรรคไว้ ชนิดไหนโผล่มาแล้ว 1 ครั้ง ระวังให้ดี","เลือกไม่ทัน = กลับฝั่งอัตโนมัติ","เผลอปิดหน้าไป เปิดลิงก์ห้องเดิมได้เลย แต้มไม่หาย"],
      tripsL:"จำนวนทริป",tripsS:"ทริปละราว 1 นาที",tripsN:n=>`${n} ทริป`,tripOf:(a,b)=>`ทริป ${a}/${b}`,haulL:"ของในเรือ",aboardL:n=>`ยังอยู่ในเรือ ${n} คน`,bankL:"ในกระเป๋า",
      stay:"ตกต่อ",goHome:h=>`กลับฝั่ง (+${h})`,youHomeT:"คุณกลับฝั่งแล้ว รอลุ้นทริปหน้า",hzOnce:"โผล่แล้ว!",hzNone:"ยังไม่โผล่",
      sinkH:"เรือล่ม!",sinkT:n=>`${n} คนที่ยังอยู่ในเรือเสียของทริปนี้`,allHome:"ทุกคนกลับฝั่งแล้ว",emptyH:"ตกจนหมดบ่อ!",tripEnd:"จบทริปนี้",hzWarn:"อุปสรรค!",hzWarnT:"ถ้าโผล่อีกครั้ง เรือล่ม!",
      fishH:v=>`ได้ปลา +${v}`,haulNow:h=>`ของในเรือตอนนี้ ${h}`,homeH:"กลับฝั่ง",soloB:"กลับคนเดียว +5",youBanked:"คุณเก็บเข้ากระเป๋า",youLost:"เรือล่ม คุณเสียของทริปนี้"},
    en:{title:"Lucky Catch",tagline:"A push-your-luck party game: everyone's in the same boat. Keep fishing, or head home before it sinks? 2–40 players on their own phones.",
      pitch:["📱 Everyone uses their own phone, no sign-up","🖥️ Put it on the big screen and cheer together","⏱️ About 5 minutes a game, rules in 10 seconds"],
      how:["Each trip everyone sets out together and the big screen reels in one catch at a time","Fish add to the boat's haul for everyone still aboard; storms, old boots and crocodiles are hazards","Every turn, choose at the same time: keep fishing, or head home and bank the haul","A hazard of the same kind showing up twice sinks the boat: anyone still aboard loses that trip's haul"],
      scoreRule:"Score = everything you banked across all trips · heading home alone earns +5",
      tips:["Stay longer for the big fish, but risk the boat sinking","Watch the hazard bar: a hazard seen once is your warning","No choice in time = you head home automatically","Closed the page by accident? Reopen the room link, your points are safe"],
      tripsL:"Trips",tripsS:"About 1 minute per trip",tripsN:n=>`${n} trips`,tripOf:(a,b)=>`Trip ${a}/${b}`,haulL:"In the boat",aboardL:n=>`${n} still aboard`,bankL:"Banked",
      stay:"Keep fishing",goHome:h=>`Head home (+${h})`,youHomeT:"You're home safe. Next trip soon",hzOnce:"seen!",hzNone:"not yet",
      sinkH:"The boat sank!",sinkT:n=>`${n} still aboard lost this trip's haul`,allHome:"Everyone headed home",emptyH:"Fished the pond dry!",tripEnd:"Trip over",hzWarn:"Hazard!",hzWarnT:"One more of these and the boat sinks!",
      fishH:v=>`Caught +${v}`,haulNow:h=>`The boat now holds ${h}`,homeH:"Headed home",soloB:"alone +5",youBanked:"You banked",youLost:"The boat sank, you lost this trip"}}};
