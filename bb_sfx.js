// ===================== เสียงของจริง (สังเคราะห์ WebAudio · ไม่มีไฟล์เสียง) · ใช้ร่วม ROUND PAW PARTY + เกมปาร์ตี้ pr/ =====================
// แต่ละเสียงสร้างจาก "แรงกระทบ" (สัญญาณรบกวนผ่านฟิลเตอร์) + "การสั่นของวัตถุ" (คลื่นไซน์ที่ค่อย ๆ หาย) สุ่มค่าเล็กน้อยทุกครั้งให้ไม่ซ้ำ
// ไพ่: cardFlip เปิดไพ่ · cardDeal แจก/ไถลบนโต๊ะ · cardDraw จั่ว · cardPlace วางลงกอง · cardSlap ตบไพ่ลงโต๊ะ · cardShuffle สับไพ่ · cardSweep กวาดกอง · cardToss โยนทิ้ง (หมอบ)
// โต๊ะ: knock เคาะโต๊ะ · ชิป: chips / chipsPush / chipsAll · ลูกเต๋า: diceRoll (โยน-เด้ง-กลิ้ง-หยุด ~2.25 วิ) · diceLand
// บิงโก: cageSpin เครื่องหมุนกรงลวด + ลูกบอลกระทบกัน · ballDrop ลูกบอลไหลลงราง · daub วางเหรียญบนการ์ด · วงล้อ: wheelTick ลิ้นกระทบหมุด · wheelStop
// เรียกผ่าน Sound.play(ชื่อ) ของแต่ละเกม (เคารพปุ่มปิดเสียงของเกม) · ปลดล็อกเสียงด้วยการแตะครั้งแรก
const SFX=(()=>{let ctx=null,out=null,nb=null,G=1;   // G = ตัวคูณความดังของเสียงที่กำลังสร้าง (ปรับให้ทุกเสียงดังพอ ๆ กัน)
  function ac(){if(!ctx){try{ctx=new (window.AudioContext||window.webkitAudioContext)();const comp=ctx.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;out=ctx.createGain();out.gain.value=.95;out.connect(comp).connect(ctx.destination)}catch(e){return null}}
    if(ctx.state==="suspended")ctx.resume();return ctx}
  document.addEventListener("pointerdown",()=>{if(ctx&&ctx.state==="suspended")ctx.resume()},{capture:true});
  const R=(a,b)=>a+Math.random()*(b-a);
  function noise(){if(!nb){const n=ctx.sampleRate*2;nb=ctx.createBuffer(1,n,ctx.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1}return nb}
  // แรงกระทบ: สัญญาณรบกวนผ่านฟิลเตอร์ (f→f2 กวาดความถี่) เปิดเร็ว หายเร็ว
  function hit(t,o){const s=ctx.createBufferSource(),fl=ctx.createBiquadFilter(),g=ctx.createGain(),d=o.dur||.03;s.buffer=noise();fl.type=o.type||"bandpass";fl.frequency.setValueAtTime(o.f||2000,t);
    if(o.f2)fl.frequency.exponentialRampToValueAtTime(o.f2,t+d);fl.Q.value=o.q||1;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.min(.9,Math.max(.0002,(o.vol||.2)*G)),t+(o.att||.002));g.gain.exponentialRampToValueAtTime(.0001,t+d);
    s.connect(fl).connect(g).connect(out);s.start(t,Math.random()*1.5);s.stop(t+d+.03)}
  // การสั่นของวัตถุ: ไซน์ความถี่ f (ไหลไป f2) หายแบบเอ็กซ์โพเนนเชียล
  function ring(t,f,d,vol,f2,type){const o=ctx.createOscillator(),g=ctx.createGain();o.type=type||"sine";o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.min(.9,Math.max(.0002,vol*G)),t+.002);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(out);o.start(t);o.stop(t+d+.02)}
  const T=()=>ctx.currentTime+.01;
  // ---------- ไพ่ ----------
  function cardFlip(t){t=t||T();hit(t,{dur:R(.06,.08),f:R(1500,2000),f2:R(4800,6000),q:.9,vol:R(.16,.22),att:.004});hit(t+.055,{dur:.018,type:"highpass",f:3200,vol:R(.22,.3)});ring(t+.055,R(160,200),.045,.07,110)}
  function cardDeal(t){t=t||T();hit(t,{dur:R(.14,.18),f:R(800,1000),f2:R(2400,2900),q:.7,vol:.11,att:.02});hit(t+R(.14,.17),{dur:.025,type:"lowpass",f:900,vol:.22});ring(t+.15,140,.04,.05,100)}
  function cardDraw(t){t=t||T();hit(t,{dur:.11,f:2000,f2:3600,q:.8,vol:.12,att:.012});hit(t+.1,{dur:.02,type:"highpass",f:2600,vol:.1})}
  function cardPlace(t){t=t||T();hit(t,{dur:.05,f:1300,f2:3000,q:.8,vol:.13,att:.006});hit(t+.04,{dur:.03,type:"lowpass",f:700,vol:.3});ring(t+.04,R(140,170),.05,.09,100)}
  function cardSlap(t){t=t||T();hit(t,{dur:.035,type:"highpass",f:1100,vol:.42,att:.001});hit(t,{dur:.07,type:"lowpass",f:480,vol:.32,att:.001});ring(t,R(110,130),.1,.2,70)}
  function cardShuffle(t){t=t||T();const n=34;for(let k=0;k<n;k++){const tk=t+.9*Math.pow(k/n,.85)+R(0,.012);hit(tk,{dur:.008,f:R(3000,6200),q:2,vol:R(.05,.11),att:.001})}
    hit(t+.93,{dur:.26,f:2600,f2:900,q:.6,vol:.12,att:.03});hit(t+1.2,{dur:.03,type:"lowpass",f:600,vol:.18})}
  function cardSweep(t){t=t||T();hit(t,{dur:.35,f:700,f2:2400,q:.5,vol:.13,att:.08});for(let k=0;k<5;k++)hit(t+.05+k*.05,{dur:.01,f:R(2500,4500),q:2,vol:.05})}
  function cardToss(t){t=t||T();hit(t,{dur:.13,f:1100,f2:3000,q:.6,vol:.11,att:.02});hit(t+.13,{dur:.02,type:"lowpass",f:800,vol:.12})}
  // ---------- โต๊ะ / ชิปโป๊กเกอร์ ----------
  function knock(t){t=t||T();for(const j of [0,R(.11,.14)]){hit(t+j,{dur:.06,type:"lowpass",f:420,vol:.36,att:.001});ring(t+j,R(180,200),.08,.18,150)}}
  function chipClack(t,v){const p=[R(2600,2950),R(4100,4600),R(5800,6500)];p.forEach((f,i)=>ring(t,f,R(.04,.07),v*(.5-i*.12)));hit(t,{dur:.012,type:"highpass",f:4200,vol:v*1.6,att:.001})}
  function chips(t,n){t=t||T();n=n||3;let tk=t;for(let k=0;k<n;k++){chipClack(tk,R(.06,.1));tk+=R(.04,.08)}}
  function chipsPush(t){t=t||T();hit(t,{dur:.18,f:1500,f2:3500,q:.6,vol:.07,att:.03});chips(t+.12,5)}
  function chipsAll(t){t=t||T();hit(t,{dur:.35,f:1200,f2:3200,q:.5,vol:.1,att:.05});chips(t+.1,9);chips(t+.32,6)}
  // ---------- ลูกเต๋า: โยนจากมือ → เด้งโต๊ะ 3 ครั้ง (แรงลดลง) → กลิ้งเคาะเบา ๆ ถี่ขึ้น → หยุด · 2 ลูกเหลื่อมเวลากันเล็กน้อย ----------
  function dieHit(t,v){hit(t,{dur:.022,f:R(1900,3400),q:2.6,vol:v,att:.001});ring(t,R(950,1500),R(.02,.035),v*.45);hit(t,{dur:.045,type:"lowpass",f:R(300,420),vol:v*.7,att:.001})}
  function diceRoll(t,dur){t=t||T();dur=dur||2.25;hit(t,{dur:.18,f:900,f2:2200,q:.5,vol:.05,att:.04});
    for(let d=0;d<2;d++){const off=d?R(.03,.09):0,b=[.42,.86,1.2].map(x=>x*dur/2.25);b.forEach((x,k)=>dieHit(t+x+off+R(-.02,.02),[.34,.24,.16][k]));
      let tk=t+1.28*dur/2.25+off,gap=.075;const end=t+dur-.06;while(tk<end){dieHit(tk,R(.03,.07));tk+=gap*R(.7,1.3);gap*=.94}
      dieHit(t+dur+off*.5,.12);dieHit(t+dur+.06+off*.5,.05)}}
  function diceLand(t){t=t||T();dieHit(t,.16);dieHit(t+.05,.06)}
  // ---------- บิงโก ----------
  function cageSpin(t,dur){t=t||T();dur=dur||1.4;
    // ลวดกรงหมุน: เสียงทุ้มกระเพื่อมตามรอบหมุน (LFO ~3 รอบ/วิ) · ลูกบอลพลาสติกกระทบกันถี่ ๆ
    const s=ctx.createBufferSource(),fl=ctx.createBiquadFilter(),g=ctx.createGain(),lfo=ctx.createOscillator(),lg=ctx.createGain();s.buffer=noise();s.loop=true;fl.type="bandpass";fl.frequency.value=260;fl.Q.value=.8;
    const v=Math.min(.6,.09*G);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.15);g.gain.setValueAtTime(v,t+dur-.2);g.gain.exponentialRampToValueAtTime(.0001,t+dur);lfo.frequency.value=3.2;lg.gain.value=.04*G;lfo.connect(lg).connect(g.gain);
    s.connect(fl).connect(g).connect(out);s.start(t);s.stop(t+dur+.05);lfo.start(t);lfo.stop(t+dur+.05);
    const n=Math.round(dur*34);for(let k=0;k<n;k++){const tk=t+R(.05,dur-.05);hit(tk,{dur:.012,f:R(2200,5200),q:3,vol:R(.04,.1),att:.001});if(Math.random()<.5)ring(tk,R(1200,2600),.02,R(.015,.035))}}
  function ballDrop(t){t=t||T();hit(t,{dur:.26,f:500,f2:1300,q:1.2,vol:.07,att:.06});ring(t+.26,R(640,720),.14,.22,500);hit(t+.26,{dur:.014,type:"highpass",f:3000,vol:.16,att:.001});ring(t+.4,R(700,760),.08,.08,560);ring(t+.48,R(720,780),.05,.03)}
  function daub(t){t=t||T();ring(t,R(1600,1900),.03,.07);hit(t,{dur:.022,type:"lowpass",f:650,vol:.26,att:.001});ring(t,R(200,240),.06,.12,150)}
  // ---------- วงล้อ ----------
  function wheelTick(t){t=t||T();hit(t,{dur:.006,type:"highpass",f:3500,vol:.17,att:.001});ring(t,R(2100,2400),.016,.05)}
  function wheelStop(t){t=t||T();hit(t,{dur:.05,type:"lowpass",f:500,vol:.25,att:.001});ring(t,180,.12,.12,120)}
  // ---------- ประทัด (ประทัดป่วน) · fuse ชนวนไหม้ซ่า ๆ · boom ตูม + ประทัดแตกเปรี๊ยะต่อ · douse สาดน้ำดับ ----------
  function fuse(t,dur){t=t||T();dur=dur||.7;const n=Math.round(dur*60);for(let k=0;k<n;k++)hit(t+k*dur/n+R(0,.01),{dur:R(.01,.025),type:"highpass",f:R(4000,7500),vol:R(.03,.08),att:.001})}
  function boom(t){t=t||T();hit(t,{dur:.9,type:"lowpass",f:900,f2:60,vol:.7,att:.003});ring(t,70,.6,.5,32);hit(t,{dur:.08,type:"highpass",f:1800,vol:.5,att:.001});
    for(let k=0;k<14;k++){const tk=t+.12+k*R(.04,.09);hit(tk,{dur:.02,f:R(1500,4500),q:1.5,vol:R(.12,.3),att:.001});hit(tk,{dur:.04,type:"lowpass",f:500,vol:R(.06,.14),att:.001})}}
  function douse(t){t=t||T();hit(t,{dur:.5,f:1800,f2:500,q:.5,vol:.22,att:.03});hit(t+.05,{dur:.7,type:"highpass",f:3500,vol:.08,att:.08});for(let k=0;k<6;k++)ring(t+.1+k*R(.04,.08),R(500,900),.05,.04,R(300,500))}
  // heart หัวใจเต้นตุบตับ (ช่วงลุ้น) · whoosh ลมวูบ (หลบ/โยน) · stamp ตบโต๊ะดังปึก (ไม่!) · swipe ฉกไพ่ (ขโมย)
  function heart(t){t=t||T();for(const [j,v] of [[0,.5],[.16,.32]]){ring(t+j,58,.16,v,38);hit(t+j,{dur:.07,type:"lowpass",f:160,vol:v*.5,att:.004})}}
  function whoosh(t){t=t||T();hit(t,{dur:.32,f:500,f2:3800,q:.7,vol:.22,att:.09});hit(t+.12,{dur:.2,f:3200,f2:900,q:.6,vol:.1,att:.03})}
  function stamp(t){t=t||T();hit(t,{dur:.09,type:"lowpass",f:380,vol:.55,att:.001});ring(t,95,.22,.35,55);hit(t,{dur:.03,type:"highpass",f:1500,vol:.3,att:.001})}
  function swipe(t){t=t||T();hit(t,{dur:.14,f:2500,f2:6000,q:.8,vol:.16,att:.01});hit(t+.12,{dur:.03,type:"highpass",f:3000,vol:.2,att:.001})}
  // ---------- จำให้แม่น (MEMORY) · pad(ปุ่ม 0–3, วินาที) โน้ตของปุ่มสี (มี-ซอล-โด-มี) · memMatch เจอคู่ · memMiss ไม่ใช่คู่ · memWin จบกระดาน · memBad กดผิด ----------
  const PAD=[329.63,392,523.25,659.25];
  // เสียงเดียว (โมโน): ตอนโชว์ลำดับกับตอนผู้เล่นกดใช้ซองเสียงเดียวกัน (เข้า 6ms · ค้าง · จางท้าย) · กดใหม่ระหว่างโน้ตเดิม = เฟดโน้ตเดิมออก ~10ms ไม่ซ้อน ไม่ดังคลิก
  let PV=null;
  function pad(i,d,t){t=t||T();d=Math.max(.15,Math.min(.8,d||.35));const f=PAD[i|0]||PAD[0];
    if(PV){const g=PV.g.gain;try{if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(t);else{g.cancelScheduledValues(t);g.setValueAtTime(g.value,t)}g.setTargetAtTime(.0001,t,.004);PV.o.forEach(o=>o.stop(t+.05))}catch(e){}PV=null}
    const g=ctx.createGain(),v=Math.min(.9,G);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.006);g.gain.setValueAtTime(v,t+d*.55);g.gain.exponentialRampToValueAtTime(.0001,t+d);g.connect(out);
    const o=[["triangle",f,.22],["sine",f*2,.05]].map(([ty,fr,vol])=>{const x=ctx.createOscillator(),xg=ctx.createGain();x.type=ty;x.frequency.value=fr;xg.gain.value=vol;x.connect(xg).connect(g);x.start(t);x.stop(t+d+.03);return x});
    PV={g,o};o[0].onended=()=>{if(PV&&PV.g===g)PV=null};hit(t,{dur:.012,type:"highpass",f:2500,vol:.05,att:.001})}
  function memMatch(t){t=t||T();ring(t,880,.18,.16,null,"triangle");ring(t+.09,1318.5,.32,.16,null,"triangle");ring(t+.09,2637,.2,.03)}
  function memMiss(t){t=t||T();ring(t,330,.14,.12,262,"triangle");ring(t+.11,262,.2,.1,220,"triangle")}
  function memWin(t){t=t||T();[523.25,659.25,783.99,1046.5,1318.5].forEach((f,k)=>{ring(t+k*.085,f,.34,.13,null,"triangle");ring(t+k*.085,f*2,.18,.025)})}
  function memBad(t){t=t||T();ring(t,196,.42,.16,150,"sawtooth");ring(t,98,.42,.18,75);hit(t,{dur:.08,type:"lowpass",f:400,vol:.2,att:.002})}
  const fx={cardFlip,cardDeal,cardDraw,cardPlace,cardSlap,cardShuffle,cardSweep,cardToss,knock,chips,chipsPush,chipsAll,diceRoll,diceLand,cageSpin,ballDrop,daub,wheelTick,wheelStop,fuse,boom,douse,heart,whoosh,stamp,swipe,pad,memMatch,memMiss,memWin,memBad};
  // ความดังที่วัดจากการเรนเดอร์จริง → ยกเสียงที่เบาให้ใกล้ ๆ กัน (ยอด ~0.15–0.3)
  const BOOST={heart:2.2,whoosh:1.6,swipe:1.8,cardToss:6,wheelTick:5,wheelStop:6,diceLand:5,daub:3.5,cardPlace:3.5,cageSpin:3,cardDeal:2.2,cardSweep:2,chips:1.7,cardShuffle:1.6,cardDraw:1.4,cardSlap:1.5};
  return {has:k=>!!fx[k],play(k,...a){if(!fx[k]||!ac())return;G=BOOST[k]||1;try{fx[k](...a)}catch(e){}G=1},now:()=>ac()?ctx.currentTime:0}})();
