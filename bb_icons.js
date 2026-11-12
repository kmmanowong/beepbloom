// ===================== Beepbloom icon set: แทนอีโมจิที่ใช้เป็นไอคอน UI ด้วยภาพไอคอนชุดเดียวกัน =====================
// แทนเฉพาะจุดที่เป็นไอคอนของหน้าตา (เมนู ปุ่ม ชิป หัวข้อ) ไม่แตะเนื้อหาเกม เช่น โจทย์อีโมจิ ชื่อผู้เล่น หรือคอลเลกชัน
(function(){
  var SRC=window.BB_ICONS;if(!SRC||!document.createTreeWalker)return;
  // ไอคอนที่ CSS ใช้เป็นพื้นหลัง (content: ใส่ภาพจาก JS ไม่ได้): --bbi-lock, --bbi-star
  ["lock","star"].forEach(function(n){if(SRC[n])document.documentElement.style.setProperty("--bbi-"+n,'url("'+SRC[n]+'")')});
  var M={"💣":"bomb","🟰":"equals","👍":"thumbs-up","👫":"theme-friends","🏫":"theme-school","💕":"theme-couple","⏭":"skip","ℹ":"info","🐘":"elephant","🍿":"popcorn","🎣":"fishing-rod","🐟":"fish-small","🐠":"fish-tilapia","🦐":"shrimp","🐋":"catfish-giant","⛈":"storm","👢":"old-boot","🐊":"crocodile","🚣":"rowboat","🧺":"fish-basket","🦀":"av-crab","🔢":"number-tiles","⏹":"stop-button","🧊":"fridge","🍡":"thai-sweets","🍉":"fruit","🍢":"street-snack","🍰":"cake","🚨":"siren","🏃":"run-away","😋":"yummy","🍛":"curry-plate","🍚":"rice","🟢":"curry-green","🟤":"curry-massaman","🟠":"curry-sour","🔴":"curry-panang","🍳":"fried-egg","🌶":"chili-dip","🥬":"veggies","🧋":"thai-tea","🏪":"shop-front","🧾":"receipt","🏗":"crane","🌋":"earthquake","🔷":"mat-glass","🌳":"mat-garden","🔩":"mat-steel","🔊":"sound","🔉":"sound","🔇":"mute","⚙":"gear","🏠":"home","🏆":"trophy","🗺":"map","📖":"book","📚":"book","📜":"scroll","🎯":"target","⚡":"bolt",
    "🌱":"sprout","⚔":"swords","🔁":"retry","🔄":"retry","📅":"calendar","📆":"calendar","🗓":"calendar","🏁":"flag","⌨":"keyboard","🔒":"lock","🔓":"unlock","🔥":"fire","⭐":"star","🌟":"star",
    "🪙":"coin","🏅":"medal","🎖":"medal","👑":"crown","✅":"check","❌":"cross","💡":"bulb","⏱":"timer","⏳":"timer","⏰":"timer","🎤":"mic","🎙":"mic","🎧":"headphones",
    "🎵":"note","🎶":"note","🎬":"clapper","🎞":"clapper","🔔":"bell","👥":"friends","🎁":"chest","🤖":"mascot","❓":"question","🔍":"search","🔎":"search",
    "▶":"play","⏸":"pause","📈":"chart","📊":"chart","❤":"heart","💖":"heart",
    "📝":"memo","✏":"memo","📤":"share","🔗":"link","💾":"savemove","🔑":"key","📥":"import","📋":"clipboard","👤":"person","🎲":"dice","🎮":"gamepad","🚩":"report",
    "☀":"sun","🥇":"gold","🥈":"silver","🥉":"bronze","⚠":"warning","🎉":"party","✨":"party","🌀":"ninja","🍇":"fruit","🀄":"mahjong","🌸":"bloom","🛡":"spoiler","🧪":"flask","🧬":"dna",
    "💯":"perfect","📗":"greenbook","🏯":"castle","🎌":"flags","🎓":"gradcap","🅰":"grade-a","🧠":"brain","💥":"boom","💗":"heart2","🔬":"microscope","👁":"eye","💮":"blossom",
    "💰":"moneybag","💎":"gem","🃏":"card","🎴":"cards","🌊":"wave","🗡":"dagger","⛵":"sailboat","🚢":"ship","⛰":"mountain","⚓":"anchor","🌹":"rose","↩":"undo","💬":"chat","🔤":"letters","🗣":"speak","✍":"write","📡":"signal","☁":"cloud","🤔":"think","🚪":"door","⬇":"download","☠":"skull","🧭":"compass","🕵":"detective","🏝":"island","🌐":"globe","🎨":"palette","🏴":"pirateflag","🧩":"puzzle","🦊":"fox","💔":"heartbreak","🌿":"leaf","🥀":"wilted","😀":"smiley","😄":"smiley",
    "🙋":"raise-hand","👋":"wave-hand","🖥":"big-screen","🙈":"no-peek","👀":"eyes","🗄":"empty-cabinet","🦄":"dd-think","🍬":"dd-candy","🧐":"dd-memory","✊":"rps",
    "🗳":"dd-vote","🧧":"dd-bid","🦾":"dd-survive","🤫":"secret","📱":"phone-play","⏩":"fast-forward","📏":"avg-line","💪":"muscle",
    "👂":"listen","🔈":"sound-initial","📐":"tone-rules","🛕":"temple","🤝":"buddy","🥤":"sip","🎭":"dare","☝":"point","🤐":"zip-mouth","🍀":"clover","🔞":"age-18","😭":"so-close",
    "👆":"tap","🏙":"hk-city","🏢":"office","🏮":"lantern","🌙":"crescent",
    // รอบ 10 พ.ย. 2569 (_src/icons-sheet-2026-11-10-a/b/c · สัญลักษณ์วาดเองผูกกับภาพเดิม)
    "🕘":"clock-recent","📣":"megaphone","🇬🇧":"flag-uk","🍺":"beer","🂠":"card-back","✋":"hand-stop","😵":"lose-dizzy","🛠":"maintenance","🎡":"wheel","🐾":"paw","✕":"close-x","✖":"close-x","☆":"star-empty","★":"star","●":"live-dot","⌫":"backspace","↗":"external","🗂":"case-file","📌":"pin","📺":"tv-screen","📍":"place-pin","⚖":"scales","🧷":"pin-accuse","📄":"doc-record","🏳":"fold-flag","💀":"bust","⬆":"raise","⏫":"blinds-up","🧮":"calc","🖐":"my-hand","🙌":"hands-up","🧹":"broom","🙅":"pass-no","👸":"queen","🙂":"commoner","😓":"vice-slave","🔟":"ten-cards","🎱":"bingo-ball","🫙":"empty-jar","😶":"no-one","👉":"point-right","🫦":"lips-18","✂":"scissors","✦":"ability","➖":"tie","↻":"retry","↺":"undo","↶":"undo","ⓘ":"info","✓":"check","✔":"check","✗":"cross","▲":"arrow-up","↑":"arrow-up",
    // ใครคือหมาป่า (10 พ.ย. 2569 · ชุดไอคอนเกมหมาป่า)
    "👻":"ghost","🐺":"wolf","🔮":"crystal-ball","🔨":"gavel","🌅":"sun-rise","💞":"lovers","🦇":"bat","🧿":"charm"};
  // อวาตาร์ผู้เล่น: ใช้เฉพาะในช่องอวาตาร์ (.av .avs [data-av]) เพราะอีโมจิสัตว์ในที่อื่นเป็นเนื้อหาเกม
  var AV={"🐙":"av-octopus","🦊":"av-fox","🐼":"av-panda","🐯":"av-tiger","🦁":"av-lion","🐸":"av-frog","🐧":"av-penguin","🦉":"av-owl","🐳":"av-whale","🦈":"av-shark","🐢":"av-turtle","🦜":"av-parrot","🐻":"av-bear","🐨":"av-koala","🐰":"av-rabbit","🦀":"av-crab"},MA={};for(var k0 in M)MA[k0]=M[k0];for(var k1 in AV)MA[k1]=AV[k1];
  // ตัวอักษรบนป้ายคอร์ส (ไทย/อังกฤษ/ญี่ปุ่น/จีน)
  var TILE={"ก":"key-th","Aa":"key-en","あ":"key-ja","汉":"key-zh","漢":"key-kanji"};
  var SKIP=".emoji,#emo,.opts:not([data-bbi]),.em,.fe,div.big,.q,.qtext,.emo,.puzzle,.lb .nm,.rows .nm,#pname,.bbn,[data-noicon],input,textarea,select,option,script,style,svg,canvas";
  // จุดที่อีโมจิทั้งก้อนเป็นไอคอน
  var WHOLE="[data-bbi-all],.rk,.ship,.e,.di,.mi,.ic,.iconbtn,button.say,.lk,.n,.ni,.gh,.chip,.why,small,b,h3,h2,.btn,button,a.btn,span[aria-hidden=true],.kbnote,.eyebrow,label,.tg";
  var VS=/️/g,LEAD=/^(\s*)(\uD83C[\uDDE6-\uDDFF]\uD83C[\uDDE6-\uDDFF]|[ℹ←-⯿⌀-⏿☀-➿]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|\uD83E[\uDD00-\uDFFF])️?((?:\u200D(?:[←-⯿⌀-⏿☀-➿]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|\uD83E[\uDD00-\uDFFF])️?)*)/;
  function img(name,big){var i=document.createElement("img");i.src=SRC[name];i.alt="";i.setAttribute("aria-hidden","true");i.draggable=false;i.className="bbi"+(big?" bbi-big":"");i.decoding="async";return i}
  var ANRE=null;try{ANRE=new RegExp("(\\p{Extended_Pictographic}(?:\\uFE0F|\\u200D\\p{Extended_Pictographic}\\uFE0F?)*)","gu")}catch(e){}   // เบราว์เซอร์เก่าที่ไม่รองรับ \p{}: ข้ามโหมดแทนทุกตำแหน่ง
  function doText(n){
    var el=n.parentElement;if(!el)return;var isAv=!!el.closest(".av,.avs,[data-av]");if(!isAv&&(el.closest(SKIP)||!el.closest(WHOLE)))return;var MM=isAv?MA:M;
    var t=n.nodeValue;if(!t)return;var tt=t.trim();
    if(TILE[tt]&&el.matches(".tg,.ic,.mi,.lv-ic,[aria-hidden=true]")&&el.childNodes.length===1){el.textContent="";el.appendChild(img(TILE[tt],1));el.classList.add("bbi-host");return}
    // หน้าที่ติด data-bbi-all: แทนอีโมจิที่มีไอคอนทุกตำแหน่งในข้อความ (ไม่ใช่แค่ตัวนำหน้า)
    if(ANRE&&el.closest("[data-bbi-all]")){ANRE.lastIndex=0;var AN=ANRE,parts=t.split(AN),hit=false;
      for(var j=1;j<parts.length;j+=2)if(MM[parts[j].replace(VS,"")]||MM[parts[j].replace(/[\uFE0F\u200D]/g,"")])hit=true;
      if(hit){var solo=parts.filter(function(x,j){return j%2?true:x.trim()}).length===1&&el.childNodes.length===1,fr=document.createDocumentFragment();
        for(var j=0;j<parts.length;j++){if(!parts[j])continue;var nm=j%2?(MM[parts[j].replace(VS,"")]||MM[parts[j].replace(/[\uFE0F\u200D]/g,"")]):null;fr.appendChild(nm?img(nm,solo):document.createTextNode(parts[j]))}
        el.replaceChild(fr,n);if(solo)el.classList.add("bbi-host");return}}
    // อีโมจินำหน้าที่ติดกัน (เช่น 🌿🌿🥀) แทนทุกตัว · อีโมจิต่อด้วย ZWJ (🏴‍☠️) นับเป็นตัวเดียว
    var m=LEAD.exec(t);if(!m)return;var lead=m[1],rest=t,names=[];
    while(m){var name=MM[(m[2]+m[3]).replace(VS,"")]||MM[m[2].replace(VS,"")];if(!name)break;names.push(name);rest=rest.slice(m[0].length);m=/^\S/.test(rest)?LEAD.exec(rest):null}
    if(!names.length)return;var whole=!rest.trim(),big=whole&&names.length===1&&el.childNodes.length===1;
    var frag=document.createDocumentFragment();if(lead)frag.appendChild(document.createTextNode(lead));for(var k=0;k<names.length;k++)frag.appendChild(img(names[k],big));
    if(rest)frag.appendChild(document.createTextNode(rest));
    el.replaceChild(frag,n);if(whole)el.classList.add("bbi-host")}
  function scan(root){if(!root)return;if(root.nodeType===3){doText(root);return}if(root.nodeType!==1||root.closest&&root.closest(SKIP))return;
    var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),a=[],n;while(n=w.nextNode())a.push(n);for(var i=0;i<a.length;i++)doText(a[i])}
  var st=document.createElement("style");
  // ตัวเลือกเจาะจง (html body img.bbi) กันกฎรูปของเกม เช่น ".wl-vc img{width:100%}" ขยายไอคอนในการ์ดจนเต็ม
  st.textContent="html body img.bbi{width:1.2em;height:1.2em;max-width:none;min-width:0;aspect-ratio:auto;flex:none;margin:0;padding:0;border:0;border-radius:0;box-shadow:none;vertical-align:-.25em;object-fit:contain;display:inline-block;pointer-events:none;-webkit-user-drag:none;user-select:none}"+
    "html body .bbi-host>img.bbi-big{width:1.35em;height:1.35em;vertical-align:middle}html body .iconbtn img.bbi,html body .di img.bbi{width:1.35em;height:1.35em}";
  (document.head||document.documentElement).appendChild(st);
  var q=[],pend=false;function flush(){pend=false;var a=q;q=[];for(var i=0;i<a.length;i++)if(a[i].isConnected)scan(a[i])}
  function start(){scan(document.body);new MutationObserver(function(ms){for(var i=0;i<ms.length;i++){var r=ms[i];if(r.type==="characterData")q.push(r.target);else for(var j=0;j<r.addedNodes.length;j++)q.push(r.addedNodes[j])}
    if(!pend&&q.length){pend=true;(window.requestAnimationFrame||setTimeout)(flush)}}).observe(document.body,{childList:true,subtree:true,characterData:true})}
  if(document.body)start();else document.addEventListener("DOMContentLoaded",start);
})();
