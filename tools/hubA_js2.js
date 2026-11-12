// ---- 4) เกม: ชั้นวางตามหมวด + คลังเกมทั้งหมด ----
let cat="all",libOpen=false;
const SHELVES=[{id:"learn",e:"📚",ids:["english","jlpt","hsk"]},{id:"anime",e:"⚔️",ids:["grandline","devilfruit","ninja"]},{id:"music",e:"🎵",ids:["song","speed"]}];
const GD={grandline:"gl",devilfruit:"df",jlpt:"jp",english:"en",hsk:"hsk",ninja:"nj",song:"song"};
// ภาพปกเกม (16:9) · ไม่มีปกค่อยใช้อีโมจิ
const covImg=g=>{const c=COV[g.id];return c?`<img class="cov" src="${c.s}"${c.ss?` srcset="${c.ss}" sizes="(min-width:900px) 380px, (min-width:600px) 44vw, 74vw"`:""} alt="" width="800" height="450" loading="lazy" decoding="async">`:""};
function card(g,h="h3"){const t=g[UI],on=g.status==="live",tag=on?"a":"div",d=on&&GD[g.id]?DI[GD[g.id]]:null;
  const chip=d?`<span class="dchip${d.done?" done":""}">${esc(L(d.done?"dDone":"dWait"))}</span>`:`<span class="badge ${on?"on":"soon"}">${esc(L(on?"live":"soon"))}</span>`;
  return `<${tag} class="cart ${on?"on":"off"}"${on?` href="${esc(g.href)}" aria-label="${esc(L("playA")(t.t))}"`:""}><div class="art ${g.cls}${COV[g.id]?" hascov":""}" aria-hidden="true">${COV[g.id]?covImg(g):segs(g.em).join("")}</div>
    <div class="body"><${h}>${esc(t.t)}</${h}><p>${esc(t.d)}</p><div class="meta"><span>${esc(L("mins")(g.mins))}</span>${chip}</div></div></${tag}>`}
function renderGames(){const S=L("shelves");
  $("shelves").innerHTML=SHELVES.map(s=>`<div><div class="shelf-h"><div><h3><span class="e" aria-hidden="true">${s.e}</span>${esc(S[s.id][0])}</h3><p>${esc(S[s.id][1])}</p></div></div><div class="shelf">${s.ids.map(id=>GAMES.find(g=>g.id===id)).filter(Boolean).map(g=>card(g,"h4")).join("")}</div></div>`).join("");
  const tg=$("lib-tg");tg.setAttribute("aria-expanded",String(libOpen));tg.querySelector("span").textContent=L(libOpen?"hideGames":"allGames");$("lib").hidden=!libOpen;
  if(!libOpen)return;const list=GAMES.filter(g=>cat==="all"||g.cats.includes(cat));
  $("carts").innerHTML=list.length?list.map(g=>card(g)).join(""):`<p class="bstate">${esc(L("none"))}</p>`;
  $("filters").innerHTML=Object.keys(CATS).filter(k=>k==="all"||GAMES.some(g=>g.cats.includes(k))).map(k=>`<button type="button" data-cat="${k}" aria-pressed="${k===cat}">${esc(CATS[k][UI])}</button>`).join("")}
$("lib-tg").onclick=()=>{libOpen=!libOpen;renderGames();if(libOpen)$("lib").scrollIntoView({block:"nearest",behavior:"smooth"})};
$("filters").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;cat=b.dataset.cat;renderGames()});
