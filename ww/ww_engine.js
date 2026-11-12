// ===================== ใครคือหมาป่า (WHO'S THE WOLF?) · แกนเกม (ฝั่งเซิร์ฟเวอร์เท่านั้น) =====================
// สถานะห้อง st (เก็บทั้งก้อนใน ww_rooms.data · rev กันเขียนชน):
//   { code, lang, created, host:pid, players:[{pid,name,joined}] (ลำดับ = ที่นั่งจริงในวง), watch:[{pid,name,joined}], setup:null(แนะนำอัตโนมัติ)|{role:n}, opt:{day1}, g:null|เกม }
// เกม g: { N, seats:[{pid,name}], role:[id] (บทปัจจุบัน · ตัวก๊อปปี้/คนละเมอเปลี่ยนได้), orig:[id] (บทตอนแจก), alive:[bool], conv:{seat:1} (ผู้ต้องสาปที่กลายร่าง),
//   lovers, potion, guardLast, cubPend, need, ph, t0, end, paused, night, day, dayEnd,
//   na:{wp,guard,seer,cupid,witch,taps,u:{seat:{k,t}}} (การกระทำคืนนี้), vic, hq, shot, after, nom, votes, vr, news, notes, seer, info, log, win,
//   used:{seat:{k:1}} (พลังครั้งเดียว) · charm:{seat:1} (เครื่องราง) · bleed:{seat:คืนที่ตาย} (หนุ่มบึ้ก) · sick (คืนที่หมาป่ากินไม่ได้) · fans:{seat:1} · bit (เป้าแวมไพร์วันนี้)
//   hush/exile (คนที่โดนเวท/ถูกไล่ออกวันนี้) · exLast (ยายไล่คนเมื่อคืนก่อน) · dayNeed/dayKills (ตัวป่วน) · copy:{seat:เป้า} · copied:{seat:บทเดิม} · sw:{seat:บทจริง} (คนละเมอ)
//   bully:{seat:[เป้า]} · prince:{seat:1} (เปิดบทแล้ว) · pub:{seat:บท} (บทที่เปิดเผยต่อทุกคน) }
// ทุกการกระทำผ่าน act() ที่ตรวจ สมาชิก · เฟส · สิทธิ์ · ยังมีชีวิต · เวลา · ใช้ซ้ำ · ข้อมูลลับส่งผ่าน view() เฉพาะที่เจ้าของที่นั่งรู้ได้เท่านั้น
// ทุกอย่างกำหนดได้จาก rnd ที่ส่งเข้ามา (ทดสอบซ้ำได้) · ไม่มีการสุ่มในตัว
function makeWW() {
  const CFG = { MIN: 5, MAX: 20, ROLE: 20e3, N1: 30e3, N2: 15e3, DAWN: 12e3, SECOND: 30e3, DEF: 60e3, VOTE: 15e3, VRES: 6e3, LAST: 45e3, SHOOT: 15e3,
    DAY1: 300, DAYDEC: 30, DAYMIN: 120, DAYMAX: 600, OFF: 40e3, HOSTOFF: 60e3, ONLINE: 10e3, TAPS: 40, SWAKE: 3 };
  // คืนหนึ่งยาวเท่ากันเสมอ (N1 + N2) ไม่ว่าในเกมมีบทอะไร: ดูจากเวลา/ท่าทางไม่ออกว่าใครมีบท
  // t = ฝ่าย (V หมู่บ้าน · W หมาป่า · S ฝ่ายตัวเอง) · b = ค่าสมดุล (PLAN) · max = จำนวนสูงสุดต่อเกม
  const ROLES = {
    villager: { t: "V", b: 1, max: 20 }, werewolf: { t: "W", b: -6, max: 6 }, wolfcub: { t: "W", b: -8, max: 1 }, seer: { t: "V", b: 7, max: 1 },
    guardian: { t: "V", b: 3, max: 1 }, hunter: { t: "V", b: 3, max: 3 }, witch: { t: "V", b: 4, max: 1 }, halfwolf: { t: "V", b: -1, max: 2 },
    gloomy: { t: "S", b: -2, max: 1 }, cupid: { t: "V", b: -3, max: 1 }, cursed: { t: "V", b: -3, max: 1 },
    // รอบ 2: บทข้อมูลและพลังครั้งเดียว
    apprentice: { t: "V", b: 4, max: 1 }, aura: { t: "V", b: 3, max: 1 }, lantern: { t: "V", b: 2, max: 1 }, feverish: { t: "V", b: 3, max: 1 }, archer: { t: "V", b: 3, max: 1 },
    sleepless: { t: "V", b: 3, max: 1 }, club: { t: "V", b: 2, max: 3 }, grandma: { t: "V", b: 1, max: 1 }, peace: { t: "V", b: -1, max: 1 }, ghosthunter: { t: "V", b: 3, max: 1 },
    charm: { t: "V", b: 3, max: 1 }, prince: { t: "V", b: 3, max: 1 }, truth: { t: "V", b: 4, max: 1 }, hush: { t: "V", b: 1, max: 1 }, strongman: { t: "V", b: 3, max: 1 },
    rabble: { t: "V", b: -3, max: 1 }, hothead: { t: "V", b: 2, max: 1 },
    // รอบ 3: ฝ่ายตัวเองและบทเปลี่ยนฝ่าย
    swamp: { t: "S", b: 4, max: 1 }, fanclub: { t: "S", b: 1, max: 1 }, bully: { t: "S", b: 0, max: 1 }, lonewolf: { t: "S", b: -5, max: 1 }, vampire: { t: "S", b: -7, max: 1 },
    copycat: { t: "V", b: -2, max: 1 }, sleepwalker: { t: "V", b: -1, max: 1 } };
  const IDS = Object.keys(ROLES);
  const WOLF_IDS = ["werewolf", "wolfcub", "lonewolf"];
  const SW_SPECIAL = ["hunter", "prince", "strongman", "halfwolf"];   // คนละเมอ: บทพิเศษที่สุ่มได้ (ไม่ต้องตั้งค่าตอนคืนแรก)
  const THREAT = ["swamp", "vampire"];   // ฝ่ายตัวเองที่ฆ่าคนได้: ยังอยู่ = หมู่บ้านยังไม่ชนะ
  // พลังกลางคืนแบบ "ใช้" (act: use) · once = ครั้งเดียวต่อเกม · n1 = เฉพาะคืนแรก · self = เลือกตัวเองได้
  const USE = { aura: {}, ghost: { once: 1 }, arrow: { once: 1 }, charm: { once: 1, self: 1 }, truth: { once: 1 }, rabble: { once: 1, none: 1 }, exile: {}, hush: {},
    swamp: {}, recruit: {}, bite: {}, copy: { n1: 1 }, bully: { n1: 1, multi: 1 } };
  const USE_BY = { aura: "aura", ghosthunter: "ghost", archer: "arrow", charm: "charm", truth: "truth", rabble: "rabble", grandma: "exile", hush: "hush",
    swamp: "swamp", fanclub: "recruit", vampire: "bite", copycat: "copy", bully: "bully" };

  // ---------- ชุดบท: แนะนำตามจำนวนคน (ตาราง PLAN) · เจ้าของห้องปรับจำนวนเองได้ ----------
  function recommend(N) {
    const r = {}, add = (k, n = 1) => { if (n > 0) r[k] = (r[k] || 0) + n; };
    const w = N <= 6 ? 1 : N <= 10 ? 2 : N <= 14 ? 3 : N <= 18 ? 4 : 5;
    if (N >= 11) { add("wolfcub"); add("werewolf", w - 1); } else add("werewolf", w);
    add("seer"); add("guardian");
    if (N >= 7) { add("hunter"); add("witch"); }
    if (N >= 9) { add("halfwolf"); add("gloomy"); add("aura"); }
    // บทเสริมตามลำดับ (จำนวนคนขั้นต่ำ · จำนวนใบ) · ข้ามบทที่ทำให้สมดุลต่ำกว่า −3 · เหลือชาวบ้านธรรมดาไว้อย่างน้อย N/6 คน
    const keep = N >= 9 ? Math.max(1, Math.floor(N / 6)) : 0, cnt = () => Object.values(r).reduce((a, b) => a + b, 0);
    const bal = () => IDS.reduce((a, k) => a + (r[k] || 0) * ROLES[k].b, 0) + (N - cnt()) * ROLES.villager.b;
    for (const [k, mn, n] of [["cupid", 11, 1], ["apprentice", 11, 1], ["cursed", 12, 1], ["strongman", 12, 1], ["prince", 13, 1], ["hush", 13, 1], ["vampire", 14, 1],
      ["ghosthunter", 14, 1], ["club", 15, 2], ["rabble", 16, 1], ["sleepless", 16, 1], ["lantern", 17, 1], ["truth", 18, 1], ["grandma", 19, 1]]) {
      if (N < mn || cnt() + n > N - keep) continue;
      add(k, n); if (bal() < -3 && ROLES[k].b * n < 0) { r[k] -= n; if (!r[k]) delete r[k]; }
    }
    add("villager", N - cnt());
    return r;
  }
  const total = r => IDS.reduce((a, k) => a + (r[k] || 0), 0);
  const balance = r => IDS.reduce((a, k) => a + (r[k] || 0) * ROLES[k].b, 0);
  const wolvesIn = r => WOLF_IDS.reduce((a, k) => a + (r[k] || 0), 0);
  function normSetup(x) {
    if (!x || typeof x !== "object") return null; const r = {};
    for (const k of IDS) { const n = Number(x[k] || 0); if (!Number.isInteger(n) || n < 0 || n > ROLES[k].max) return null; if (n) r[k] = n; }
    for (const k in x) if (!ROLES[k]) return null;
    return r;
  }
  function setupErr(r, N) {
    if (!r) return "bad";
    if (total(r) !== N) return "role_count";
    const w = wolvesIn(r); if (!w) return "no_wolf";
    if (w * 2 >= N) return "many_wolves";   // หมาป่าต้องน้อยกว่าครึ่งตั้งแต่เริ่ม
    if ((r.club || 0) === 1) return "club_one";   // ชมรมลับต้องมีอย่างน้อย 2 คน
    return null;
  }
  const setupOf = st => st.setup || recommend(Math.max(CFG.MIN, Math.min(CFG.MAX, st.players.length)));
  const dayMs = g => 1000 * Math.max(Math.min(CFG.DAYMIN, g.day1), g.day1 - CFG.DAYDEC * (g.day - 1));

  // ---------- เริ่มเกม: สุ่มแจกบทตามที่นั่ง ----------
  function newGame(st, now, rnd) {
    const r = setupOf(st), roles = [];
    for (const k of IDS) for (let n = 0; n < (r[k] || 0); n++) roles.push(k);
    for (let k = roles.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [roles[k], roles[j]] = [roles[j], roles[k]]; }
    const N = st.players.length, sw = {};
    roles.forEach((x, i) => { if (x === "sleepwalker") { const o = ["werewolf", "villager", SW_SPECIAL[Math.floor(rnd() * SW_SPECIAL.length)]]; sw[i] = o[Math.floor(rnd() * o.length)]; } });
    return { N, seats: st.players.map(p => ({ pid: p.pid, name: p.name })), role: roles, orig: roles.slice(), alive: Array(N).fill(true), conv: {}, lovers: null, potion: true, guardLast: -1,
      cubPend: false, need: 1, ph: "role", t0: now, end: now + CFG.ROLE, paused: null, night: 0, day: 0, dayEnd: 0, na: null, vic: [], hq: [], shot: {}, after: null,
      nom: null, votes: {}, vr: null, out: -1, news: [], notes: {}, seer: {}, info: {}, log: [], win: null, setup: Object.assign({}, r), day1: st.opt.day1,
      used: {}, charm: {}, bleed: {}, sick: 0, fans: {}, bit: -1, hush: -1, exile: -1, exLast: -1, dayNeed: 1, dayKills: 0, rabNext: false,
      copy: {}, copied: {}, sw, bully: {}, prince: {}, pub: {} };
  }
  const has = (g, id) => g.role.includes(id);
  const seatsOf = (g, id) => g.role.map((r, i) => r === id ? i : -1).filter(i => i >= 0);
  const wolfSide = (g, i) => WOLF_IDS.includes(g.role[i]) || (g.role[i] === "cursed" && !!g.conv[i]);
  const realRole = (g, i) => g.role[i] === "sleepwalker" && g.sw && g.sw[i] ? g.sw[i] : g.role[i];   // คนละเมอที่ยังไม่รู้บท: ผู้หยั่งรู้เห็นตามบทจริง
  const seenWolf = (g, i) => wolfSide(g, i) || ["werewolf", "wolfcub", "lonewolf", "halfwolf"].includes(realRole(g, i));   // ลูกครึ่งหมาป่า = เห็นเป็นหมาป่า
  const plain = (g, i) => ["villager", "werewolf"].includes(realRole(g, i)) && !g.conv[i];   // ผู้อ่านออร่า: บทธรรมดา
  const aliveSeats = g => g.seats.map((_, i) => i).filter(i => g.alive[i]);
  const pack = g => aliveSeats(g).filter(i => wolfSide(g, i));
  const isLover = (g, i) => !!g.lovers && g.lovers.includes(i);
  const crossLovers = g => !!g.lovers && wolfSide(g, g.lovers[0]) !== wolfSide(g, g.lovers[1]);
  const curLog = g => g.log[g.log.length - 1];
  const note = (g, i, k, x) => { (g.notes[i] = g.notes[i] || []).push(Object.assign({ k, n: g.night, d: g.day }, x || {})); };
  const used = (g, i, k) => !!(g.used[i] && g.used[i][k]);
  const markUsed = (g, i, k) => { (g.used[i] = g.used[i] || {})[k] = 1; };
  // คนข้าง ๆ ที่ยังมีชีวิต (ซ้าย = ที่นั่งก่อนหน้า · ขวา = ที่นั่งถัดไป · วนรอบวง)
  function neighbours(g, i) {
    const out = [];
    for (const d of [-1, 1]) for (let k = 1; k < g.N; k++) { const j = ((i + d * k) % g.N + g.N) % g.N; if (j === i) break; if (g.alive[j]) { if (!out.includes(j)) out.push(j); break; } }
    return out;
  }
  const seerAlive = g => aliveSeats(g).some(i => g.role[i] === "seer");
  // บทที่ "ตื่น" คืนนี้ (คนนอนไม่หลับนับจากนี้): ถูกแอปเรียก แม้ใช้พลังครั้งเดียวไปแล้วก็ยังถูกเรียก
  function wakes(g, i) {
    const r = g.role[i];
    if (wolfSide(g, i)) return true;
    if (["seer", "apprentice", "aura", "guardian", "witch", "sleepless", "grandma", "hush", "charm", "archer", "truth", "swamp", "fanclub", "vampire", "cursed", "ghosthunter", "rabble"].includes(r)) return true;
    if (g.night === 1 && ["cupid", "club", "lantern", "bully", "copycat"].includes(r)) return true;
    return false;
  }

  function setPh(g, ph, base, ms) { g.ph = ph; g.t0 = base; g.end = base + ms; }
  // ตาย 1 คน: เครื่องรางกันได้ 1 ครั้ง (ยกเว้นตายตามคู่รัก) · บันทึก · นายพรานเข้าคิวยิง · ลูกหมาป่าตาย = คืนถัดไปฝูงกิน 2 คน · ตัวก๊อปปี้รับบท
  function kill(g, i, c, by) {
    if (!g.alive[i]) return false;
    const L = curLog(g);
    if (g.charm[i] && c !== "love") { delete g.charm[i]; if (L) (L.charmed = L.charmed || []).push(i); note(g, i, "charmed"); return false; }
    g.alive[i] = false; g.news.push({ k: "dead", i });
    if (L) L.dead.push(by != null ? { i, c, by } : { i, c });
    if (g.role[i] === "hunter") g.hq.push(i);
    if (g.role[i] === "wolfcub") g.cubPend = true;
    // ตัวก๊อปปี้: เป้าตาย → ได้บทของเป้าแทน (บทปัจจุบันของเป้า · คนละเมอใช้บทจริง)
    for (const c2 in g.copy) {
      const k = +c2; if (g.copy[k] !== i || g.copied[k] || !g.alive[k]) continue;
      let nr = realRole(g, i); if (nr === "copycat" || nr === "sleepwalker") nr = "villager";
      g.copied[k] = nr; g.role[k] = nr; if (g.role[i] === "cursed" && g.conv[i]) g.conv[k] = 1;
      note(g, k, "copy", { r: nr, t: i }); if (L) (L.copy = L.copy || []).push({ by: k, t: i, r: nr });
    }
    return true;
  }
  // คู่รัก: คนหนึ่งตาย อีกคนตายตาม (ตายเพราะใจสลาย ผู้คุ้มกันกันไม่ได้)
  function loversChain(g) { const L = g.lovers; if (!L) return; for (let k = 0; k < 2; k++) if (!g.alive[L[k]] && g.alive[L[1 - k]]) kill(g, L[1 - k], "love"); }
  const isFan = (g, i) => !!g.fans[i] || g.role[i] === "fanclub";   // หัวหน้านับเป็นสมาชิกด้วย
  function fanLeader(g) { const s = seatsOf(g, "fanclub").filter(i => g.alive[i]); return s.length ? s[0] : -1; }
  function winCheck(g) {
    const A = aliveSeats(g), W = A.filter(i => wolfSide(g, i)), L = g.lovers;
    if (L && A.length === 2 && g.alive[L[0]] && g.alive[L[1]] && crossLovers(g)) return "L";   // คู่รักต่างฝ่ายเหลือสองคนสุดท้าย
    if (!A.length) return "W";   // ตายพร้อมกันหมด: หมาป่าชนะ
    if (fanLeader(g) >= 0 && A.length > 1 && A.every(i => isFan(g, i))) return "F";   // ทุกคนที่รอดอยู่ในแฟนคลับ
    if (A.length === 1 && g.role[A[0]] === "swamp") return "SW";
    const lw = A.find(i => g.role[i] === "lonewolf");
    if (lw != null && (A.length === 1 || (A.length === 2 && !wolfSide(g, A.find(i => i !== lw))))) return "LW";
    const vp = A.filter(i => g.role[i] === "vampire");
    if (vp.length && vp.length >= A.length - vp.length) return "VP";
    if (!W.length) return A.some(i => THREAT.includes(g.role[i])) ? null : "V";
    if (W.length >= A.length - W.length) return "W";
    return null;
  }
  function winners(g, team) {
    const all = g.seats.map((_, i) => i), cross = crossLovers(g);
    let w;
    if (team === "L") w = g.lovers.slice();
    else if (team === "S") w = all.filter(i => g.role[i] === "gloomy" && g.out === i);
    else if (team === "F") w = all.filter(i => isFan(g, i));
    else if (team === "SW") w = all.filter(i => g.role[i] === "swamp" && g.alive[i]);
    else if (team === "LW") w = all.filter(i => g.role[i] === "lonewolf" && g.alive[i]);
    else if (team === "VP") w = all.filter(i => g.role[i] === "vampire");
    else if (team === "W") w = all.filter(i => wolfSide(g, i) && g.role[i] !== "lonewolf" && !(cross && isLover(g, i)));
    else w = all.filter(i => !wolfSide(g, i) && ROLES[g.role[i]].t === "V" && !(cross && isLover(g, i)));
    // นักเลง: ชนะร่วมถ้ายังรอดและเป้าทุกคนตาย
    for (const b in g.bully) { const k = +b, t = g.bully[k]; if (g.alive[k] && g.role[k] === "bully" && t.length && t.every(x => !g.alive[x]) && !w.includes(k)) w.push(k); }
    return w;
  }
  function finish(g, base, team) { g.win = { team, seats: winners(g, team) }; setPh(g, "end", base, 0); g.end = 0; }

  // ---------- กลางคืน: N1 (ทุกบท) → N2 (แม่มดเห็นเหยื่อ) → ตัดสินผล ----------
  function startNight(g, base) {
    g.night++;
    // คนละเมอรู้บทจริงคืนที่ 3
    if (g.night === CFG.SWAKE) for (const s in g.sw) { const i = +s; if (g.role[i] === "sleepwalker") { g.role[i] = g.sw[i]; note(g, i, "wake", { r: g.sw[i] }); } }
    const targets = aliveSeats(g).filter(i => !wolfSide(g, i)).length;
    g.need = g.sick === g.night ? 0 : Math.max(1, Math.min(g.cubPend ? 2 : 1, targets)); g.cubPend = false;
    g.na = { wp: {}, guard: -1, seer: {}, cupid: null, witch: null, taps: {}, u: {} }; g.vic = []; g.nom = null; g.vr = null; g.news = []; g.hq = []; g.shot = {};
    g.bit = -1; g.hush = -1; g.exile = -1; g.dayNeed = 1; g.dayKills = 0;
    g.log.push({ k: "n", n: g.night, need: g.need, dead: [] });
    setPh(g, "n1", base, CFG.N1);
  }
  function endN1(g, base) {
    const P = pack(g), L = curLog(g), key = i => (g.na.wp[i] || []).slice().sort((a, b) => a - b).join(",");
    const first = P.length ? g.na.wp[P[0]] || [] : [];
    const ok = g.need > 0 && P.length > 0 && first.length === g.need && P.every(i => key(i) === key(P[0]));
    g.vic = ok ? first.slice().sort((a, b) => a - b) : [];
    L.wolf = { by: P, t: g.vic.slice(), picks: P.map(i => (g.na.wp[i] || []).slice()) }; if (!g.need) L.wolf.sick = true;
    if (g.night === 1 && g.na.cupid) { g.lovers = g.na.cupid.slice(); L.cupid = { by: g.role.indexOf("cupid"), t: g.lovers.slice() }; }
    setPh(g, "n2", base, CFG.N2);
  }
  function resolveNight(g, base) {
    const na = g.na, L = curLog(g), gd = na.guard, w = na.witch, U = na.u;
    const heal = w && w.k === "heal" ? w.t : -1, poi = w && w.k === "poison" ? w.t : -1;
    const wolvesAtStart = pack(g).length;
    // 1) ป้องกัน (ผู้คุ้มกัน · ยาชุบ · เครื่องรางให้ไว้ใช้ภายหลัง)
    if (gd >= 0) L.guard = { by: g.role.indexOf("guardian"), t: gd };
    g.guardLast = gd;
    if (w) L.witch = { by: w.by, k: w.k, t: w.t };
    const seerBy = Object.keys(na.seer); if (seerBy.length) L.seer = seerBy.map(s => ({ by: +s, t: na.seer[s].t, w: na.seer[s].w }));
    L.saved = []; L.conv = []; L.u = [];
    for (const s in U) { const x = U[s]; L.u.push({ by: +s, k: x.k, t: x.t, r: x.r }); }
    for (const s in U) if (U[s].k === "charm") g.charm[U[s].t] = 1;
    const safe = i => i === gd || i === heal;
    // 2) หมาป่ากิน
    const dead = [];
    for (const v of g.vic) {
      if (!g.alive[v]) continue;
      if (safe(v)) { L.saved.push(v); continue; }
      if (g.role[v] === "cursed" && !g.conv[v]) { g.conv[v] = 1; L.conv.push(v); note(g, v, "conv"); continue; }
      if (g.role[v] === "vampire") { (L.immune = L.immune || []).push(v); continue; }   // หมาป่ากินแวมไพร์ไม่ตาย
      if (g.role[v] === "strongman" && g.bleed[v] == null) { g.bleed[v] = g.night + 1; note(g, v, "bleed"); (L.bleed = L.bleed || []).push(v); continue; }   // ตายคืนถัดไป
      if (g.role[v] === "feverish") { g.sick = g.night + 1; g.news.push({ k: "fever" }); L.fever = v; }
      dead.push([v, "wolf"]);
    }
    // 3) ฆ่าอื่น ๆ (ยาพิษ · ธนู · อสูร · ผู้ส่องความจริง · หนุ่มบึ้กครบกำหนด)
    const other = (i, c, by) => { if (!g.alive[i] || dead.some(d => d[0] === i)) return; if (safe(i)) { L.saved.push(i); return; } dead.push([i, c, by]); };
    if (poi >= 0) other(poi, "poison");
    for (const s in U) {
      const by = +s, x = U[s];
      if (x.k === "arrow") other(x.t, "arrow", by);
      if (x.k === "swamp" && (wolfSide(g, x.t) || !wolvesAtStart)) other(x.t, "swamp", by);
      if (x.k === "truth") { if (seenWolf(g, x.t)) other(x.t, "truth", by); else other(by, "truthself"); }
    }
    for (const s in g.bleed) { const i = +s; if (g.bleed[i] === g.night) other(i, "bleed"); }
    for (const [i, c, by] of dead) kill(g, i, c, by);
    // 4) คู่รักตายตาม
    loversChain(g);
    // 5) ผลข้อมูล + ผลของวันพรุ่งนี้ (คนนอนไม่หลับ · คุณยาย · นักเวท · ตัวป่วน · แฟนคลับ · แวมไพร์)
    for (const i of aliveSeats(g)) if (g.role[i] === "sleepless") { const nb = neighbours(g, i), y = nb.some(j => j !== i && wakes(g, j)); note(g, i, "sleep", { y }); (L.sleep = L.sleep || []).push({ by: i, y }); }
    for (const s in U) {
      const by = +s, x = U[s];
      if (x.k === "exile" && g.alive[x.t]) { g.exile = x.t; g.news.push({ k: "away", i: x.t }); }
      if (x.k === "hush" && g.alive[x.t]) { g.hush = x.t; g.news.push({ k: "silent", i: x.t }); }
      if (x.k === "rabble") { g.rabNext = true; g.news.push({ k: "two" }); }
      if (x.k === "recruit" && g.alive[by] && g.alive[x.t]) { g.fans[x.t] = 1; note(g, x.t, "fan", { by }); }
      if (x.k === "bite" && g.alive[by] && g.alive[x.t]) g.bit = x.t;
    }
    g.exLast = Object.values(U).find(x => x.k === "exile") ? Object.values(U).find(x => x.k === "exile").t : -1;
    // 6) เช็กชนะ (ถ้ามีนายพรานรอยิง ให้ยิงตอนเช้าก่อนแล้วค่อยเช็ก)
    if (!g.hq.length) { const t = winCheck(g); if (t) return finish(g, base, t); }
    setPh(g, "dawn", base, CFG.DAWN);
  }
  // หมดช่วงยิง: นายพรานที่ตายยิงพร้อมกัน → คนที่โดนยิงตาย (+ คู่รัก) → นายพรานที่โดนยิงต่อได้ยิงในช่วงถัดไป
  function afterShots(g, base, then) {
    const hs = g.hq.slice(), shots = hs.map(h => [h, g.shot[h]]).filter(([, t]) => Number.isInteger(t) && t >= 0 && g.alive[t]);
    g.hq = []; g.shot = {};
    for (const [h, t] of shots) g.news.push({ k: "shot", by: h, t });
    for (const [h, t] of shots) kill(g, t, "shot", h);
    loversChain(g);
    if (g.hq.length) { g.after = then; setPh(g, "shoot", base, CFG.SHOOT); return; }
    const t = winCheck(g); if (t) return finish(g, base, t);
    if (then === "day") startDay(g, base);
    else if (then === "talk") backToTalk(g, base);
    else if (g.dayKills < g.dayNeed && base < g.dayEnd) backToTalk(g, base);   // ตัวป่วน: วันนี้ต้องกำจัด 2 คน
    else startNight(g, base);
  }
  // ---------- กลางวัน: เสนอชื่อ → รับรอง → แก้ตัว → โหวตลับ → คำสุดท้าย ----------
  function startDay(g, base) {
    g.day++; g.dayEnd = base + dayMs(g); g.nom = null; g.vr = null; g.dayKills = 0; g.dayNeed = g.rabNext ? 2 : 1; g.rabNext = false;
    g.log.push({ k: "d", n: g.day, noms: [], dead: [] });
    setPh(g, "talk", base, g.dayEnd - base);
  }
  function backToTalk(g, base) {
    g.nom = null;
    if (base >= g.dayEnd) { startNight(g, base); return; }
    setPh(g, "talk", base, g.dayEnd - base);
  }
  // คนที่วันนี้ทำอะไรในการประชุมไม่ได้: โดนเวทเงียบ / ถูกยายไล่ออกนอกหมู่บ้าน
  const muted = (g, i) => i === g.hush || i === g.exile;
  const voters = g => aliveSeats(g).filter(i => !muted(g, i));
  function tally(g, base) {
    const el = voters(g), t = g.nom.t; let yes = 0, no = 0;
    for (const i of el) {
      let v = g.votes[i];
      if (g.role[i] === "hothead" && i !== t) v = true;   // คนใจร้อนกดกำจัดเสมอ
      if (g.role[i] === "peace") v = v == null ? null : false;   // ผู้รักสงบกำจัดใครไม่ได้
      if (v === true) yes++; else if (v === false) no++;
    }
    let out = yes * 2 > el.length ? t : -1;   // กำจัดได้เมื่อเสียงกำจัดเกินครึ่งของคนที่โหวตได้ (ไม่กด = ไม่กำจัด)
    g.vr = { t, by: g.nom.by, sec: g.nom.sec, yes, no, abs: el.length - yes - no, elig: el.length, out };
    const L = curLog(g); L.noms.push({ by: g.nom.by, t, sec: g.nom.sec, yes, no, abs: g.vr.abs, out });
    if (out >= 0) {
      // เจ้าชาย: ถูกโหวตครั้งแรกไม่ตาย เปิดบทให้ทุกคนเห็น แล้วเข้ากลางคืนทันที
      if (g.role[out] === "prince" && !g.prince[out]) { g.prince[out] = 1; g.pub[out] = "prince"; g.vr.royal = true; g.vr.out = -1; g.news.push({ k: "royal", i: out }); L.prince = out; setPh(g, "vres", base, CFG.VRES); return; }
      g.out = out;
      if (!kill(g, out, "vote")) { g.vr.saved = true; g.vr.out = -1; g.news.push({ k: "saved", i: out }); setPh(g, "vres", base, CFG.VRES); return; }
      g.dayKills++; loversChain(g);
      if (g.role[out] === "gloomy") return finish(g, base, "S");   // คนเบื่อโลกถูกโหวตออก: ชนะคนเดียว เกมจบทันที
    }
    setPh(g, "vres", base, CFG.VRES);
  }
  // เดินเฟสถัดไป ณ เวลา base (= เวลาจบเฟสเดิม ให้ทุกเครื่องเห็นเวลาเดียวกัน)
  function next(g, base) {
    switch (g.ph) {
      case "role": startNight(g, base); break;
      case "n1": endN1(g, base); break;
      case "n2": resolveNight(g, base); break;
      case "dawn": afterShots(g, base, "day"); break;
      case "shoot": afterShots(g, base, g.after || "day"); break;
      case "talk": startNight(g, base); break;
      case "second": { const L = curLog(g); L.noms.push({ by: g.nom.by, t: g.nom.t, sec: -1 }); backToTalk(g, base); break; }   // ไม่มีใครรับรองใน 15 วิ: ตกไป
      case "def": g.votes = {}; setPh(g, "vote", base, CFG.VOTE); break;
      case "vote": tally(g, base); break;
      case "vres": {
        if (g.vr.royal) { startNight(g, base); break; }
        if (g.vr.out < 0) { backToTalk(g, base); break; }
        if (!g.hq.length) { const t = winCheck(g); if (t) { finish(g, base, t); break; } }
        setPh(g, "last", base, CFG.LAST); break;
      }
      case "last": afterShots(g, base, "night"); break;
    }
  }
  // เดินเวลา: หยุดชั่วคราวเมื่อผู้เล่นที่ยังมีชีวิตหลุด · โอนเจ้าของห้องเมื่อหลุดนาน · ข้ามเฟสที่หมดเวลา · seen: Map pid → เวลาโพลล่าสุด
  function tick(st, now, seen) {
    let ch = false;
    const on = pid => (seen.get(pid) || 0) >= now - CFG.HOSTOFF;
    if (!on(st.host)) {
      const cand = st.players.filter(p => p.pid !== st.host && (seen.get(p.pid) || 0) >= now - CFG.ONLINE).sort((a, b) => a.joined - b.joined)[0];
      if (cand) { st.host = cand.pid; ch = true; }
    }
    const g = st.g;
    if (!g || g.ph === "end") return ch;
    if (!g.paused) {
      const off = g.seats.filter((s, i) => g.alive[i] && (seen.get(s.pid) || 0) < now - CFG.OFF);
      if (off.length) { g.paused = { at: Math.max(g.t0, Math.min(now, g.end || now)) }; return true; }
    }
    if (g.paused) return ch;
    for (let k = 0; k < 40 && g.ph !== "end" && g.end && now >= g.end; k++) { next(g, g.end); ch = true; }
    return ch;
  }
  const online = (seen, pid, now) => (seen.get(pid) || 0) >= now - CFG.ONLINE;
  const okSeat = (g, t) => Number.isInteger(t) && t >= 0 && t < g.N;
  // จำนวนเป้าของนักเลง = จำนวนหมาป่าตอนเริ่มเกม
  const bullyN = g => Math.max(1, wolvesIn(g.setup));
  // พลังที่ที่นั่ง i ใช้ได้ตอนนี้ (null = ไม่มี)
  function useKey(g, i) {
    const k = USE_BY[g.role[i]]; if (!k) return null;
    const u = USE[k];
    if (u.n1 && g.night !== 1) return null;
    if (u.once && used(g, i, k)) return null;
    if (k === "bully" && g.bully[i]) return null;
    if (k === "copy" && g.copy[i] != null) return null;
    return k;
  }

  // ---------- การกระทำ (คืน {err} หรือ {ok}) ----------
  const HOST_ACTS = ["kick", "seat", "roles", "opt", "start", "skip", "resume", "abort", "lobby"];
  const watcher = (st, pid) => (st.watch || []).find(x => x.pid === pid) || null;
  function act(st, pid, a, now, seen, rnd) {
    const pi = st.players.findIndex(p => p.pid === pid), w = watcher(st, pid);
    if (pi < 0 && !w) return { err: "no_player" };
    const isHost = st.host === pid, g = st.g, type = a && a.act;
    // ผู้คุมเกมที่ไม่ได้เล่น: ใช้ได้เฉพาะคำสั่งของเจ้าของห้อง · ไม่มีบท ไม่มีสิทธิ์โหวต
    if (w && (!isHost || !HOST_ACTS.includes(type))) return { err: isHost ? "no_player" : "not_host" };
    // ----- ล็อบบี้ -----
    if (!g) {
      if (type === "leave") { if (pi < 0) return { err: "bad" }; st.players.splice(pi, 1); if (isHost && st.players.length) st.host = st.players.slice().sort((x, y) => x.joined - y.joined)[0].pid; return { ok: 1 }; }
      if (!isHost) return { err: ["kick", "seat", "roles", "opt", "start"].includes(type) ? "not_host" : "closed" };
      if (type === "kick") { const t = Number(a.i); if (!Number.isInteger(t) || !st.players[t] || st.players[t].pid === pid) return { err: "bad" }; st.players.splice(t, 1); return { ok: 1 }; }
      if (type === "seat") {   // จัดที่นั่งให้ตรงกับวงจริง: ย้ายคนที่ i ไปที่ to
        const i = Number(a.i), to = Number(a.to), n = st.players.length;
        if (!Number.isInteger(i) || !Number.isInteger(to) || i < 0 || i >= n || to < 0 || to >= n) return { err: "bad" };
        const [p] = st.players.splice(i, 1); st.players.splice(to, 0, p); return { ok: 1 };
      }
      if (type === "roles") {
        if (a.auto) { st.setup = null; return { ok: 1 }; }
        const r = normSetup(a.r); if (!r) return { err: "bad" }; st.setup = r; return { ok: 1 };
      }
      if (type === "opt") {
        const d = Number(a.day1); if (!Number.isInteger(d) || d < CFG.DAYMIN || d > CFG.DAYMAX || d % 30) return { err: "bad" };
        st.opt.day1 = d; return { ok: 1 };
      }
      if (type === "start") {
        const N = st.players.length;
        if (N < CFG.MIN || N > CFG.MAX) return { err: "count" };
        const e = setupErr(setupOf(st), N); if (e) return { err: e };
        st.g = newGame(st, now, rnd); return { ok: 1 };
      }
      return { err: "closed" };
    }
    // ----- ในเกม -----
    const me = g.seats.findIndex(s => s.pid === pid);
    if (me < 0 && !w) return { err: "no_player" };
    if (type === "abort") { if (!isHost) return { err: "not_host" }; st.g = null; return { ok: 1 }; }   // เจ้าของห้องเลิกเกมกลางคันได้ (กลับล็อบบี้)
    if (type === "lobby") { if (!isHost) return { err: "not_host" }; if (g.ph !== "end") return { err: "closed" }; st.g = null; return { ok: 1 }; }   // เล่นอีกตาในห้องเดิม
    if (type === "resume") {
      if (!isHost) return { err: "not_host" };
      if (!g.paused) return { ok: 1 };
      if (g.seats.some((s, i) => g.alive[i] && !online(seen, s.pid, now))) return { err: "still_off" };
      const dt = now - g.paused.at; g.end += dt; g.t0 += dt; if (g.dayEnd) g.dayEnd += dt; g.paused = null; return { ok: 1 };
    }
    if (g.paused) return { err: "paused" };
    if (g.ph === "end") return { err: "closed" };
    if (g.end && now >= g.end) return { err: "closed" };   // หมดเวลาแล้ว (เซิร์ฟเวอร์ยังไม่ได้เดินเฟส)
    if (type === "skip") {   // เจ้าของห้องข้ามช่วงดูบท หรือจบช่วงคุยของวันนี้ (ไม่ข้ามกลางคืน การโหวต และช่วงยิงของนายพราน)
      if (!isHost) return { err: "not_host" };
      if (!["role", "talk"].includes(g.ph)) return { err: "closed" };
      if (g.ph === "talk") g.dayEnd = now;
      next(g, now); return { ok: 1 };
    }
    if (me < 0) return { err: "no_player" };
    // นายพรานที่ตายแล้วยิงได้ในช่วงเช้า / คำสุดท้าย / ช่วงยิงต่อ
    if (type === "shoot") {
      if (!["dawn", "last", "shoot"].includes(g.ph) || !g.hq.includes(me)) return { err: "no_right" };
      if (g.shot[me] != null) return { err: "used" };
      const t = Number(a.t);
      if (t === -1) { g.shot[me] = -1; return { ok: 1 }; }
      if (!okSeat(g, t) || t === me || !g.alive[t]) return { err: "bad" };
      g.shot[me] = t; return { ok: 1 };
    }
    if (!g.alive[me]) return { err: "dead" };
    const role = g.role[me];
    if (type === "tap") {   // ภารกิจหลอก (แตะดาว): ทุกจอมีอะไรทำทุกคืน
      if (g.ph !== "n1" && g.ph !== "n2") return { err: "closed" };
      g.na.taps[me] = Math.min(CFG.TAPS, (g.na.taps[me] || 0) + 1); return { ok: 1 };
    }
    if (type === "wolf") {
      if (g.ph !== "n1") return { err: "closed" };
      if (!wolfSide(g, me)) return { err: "no_right" };
      if (!g.need) return { err: "sick" };   // คืนหลังกินคนเป็นไข้: กินใครไม่ได้
      const t = Array.isArray(a.t) ? a.t.map(Number) : [];
      if (t.length > g.need || new Set(t).size !== t.length) return { err: "bad" };
      for (const x of t) if (!okSeat(g, x) || !g.alive[x] || wolfSide(g, x)) return { err: "bad" };   // เลือกหมาป่าด้วยกันไม่ได้
      g.na.wp[me] = t.sort((x, y) => x - y); return { ok: 1 };
    }
    if (type === "guard") {
      if (g.ph !== "n1") return { err: "closed" };
      if (role !== "guardian") return { err: "no_right" };
      if (g.na.guard >= 0) return { err: "used" };
      const t = Number(a.t);
      if (!okSeat(g, t) || !g.alive[t]) return { err: "bad" };
      if (t === me) return { err: "self" };
      if (t === g.guardLast) return { err: "same_guard" };
      g.na.guard = t; return { ok: 1 };
    }
    if (type === "seer") {   // ผู้หยั่งรู้ · ศิษย์ผู้หยั่งรู้ (เมื่อไม่มีผู้หยั่งรู้ที่ยังมีชีวิต)
      if (g.ph !== "n1") return { err: "closed" };
      if (role !== "seer" && !(role === "apprentice" && !seerAlive(g))) return { err: "no_right" };
      if (g.na.seer[me]) return { err: "used" };
      const t = Number(a.t);
      if (!okSeat(g, t) || !g.alive[t] || t === me) return { err: "bad" };
      const r = { n: g.night, t, w: seenWolf(g, t) };
      g.na.seer[me] = r; (g.seer[me] = g.seer[me] || []).push(r); return { ok: 1, w: r.w };
    }
    if (type === "cupid") {
      if (g.ph !== "n1" || g.night !== 1) return { err: "closed" };
      if (role !== "cupid") return { err: "no_right" };
      if (g.na.cupid) return { err: "used" };
      const t = Array.isArray(a.t) ? a.t.map(Number) : [];
      if (t.length !== 2 || t[0] === t[1] || !t.every(x => okSeat(g, x) && g.alive[x])) return { err: "bad" };   // รวมตัวเองได้
      if (t.some(x => g.role[x] === "fanclub")) return { err: "fan_pair" };   // สมาชิกแฟนคลับถูกจับคู่ไม่ได้
      g.na.cupid = t.sort((x, y) => x - y); return { ok: 1 };
    }
    if (type === "witch") {
      if (g.ph !== "n2") return { err: "closed" };
      if (role !== "witch") return { err: "no_right" };
      if (!g.potion) return { err: "used" };
      const t = Number(a.t), k = a.k;
      if (k === "heal") { if (!g.vic.includes(t)) return { err: "bad" }; }
      else if (k === "poison") { if (!okSeat(g, t) || !g.alive[t] || t === me) return { err: "bad" }; }
      else return { err: "bad" };
      g.potion = false; g.na.witch = { by: me, k, t }; return { ok: 1 };   // ยาขวดเดียว ใช้ครั้งเดียวทั้งเกม
    }
    if (type === "use") {   // พลังกลางคืนของบทรอบ 2–3 (ใช้ในช่วง N1 · คืนละครั้ง)
      if (g.ph !== "n1") return { err: "closed" };
      const k = useKey(g, me);
      if (!k || a.k !== k) return { err: k ? "bad" : USE_BY[role] ? "used" : "no_right" };
      if (g.na.u[me]) return { err: "used" };
      const u = USE[k];
      let t = -1;
      if (u.multi) {
        const n = bullyN(g), arr = Array.isArray(a.t) ? a.t.map(Number) : [];
        if (arr.length !== n || new Set(arr).size !== n || arr.some(x => !okSeat(g, x) || !g.alive[x] || x === me)) return { err: "bad" };
        g.bully[me] = arr.slice().sort((x, y) => x - y); t = g.bully[me].slice();
      } else if (!u.none) {
        t = Number(a.t);
        if (!okSeat(g, t) || !g.alive[t]) return { err: "bad" };
        if (t === me && !u.self) return { err: "self" };
        if (k === "exile" && t === g.exLast) return { err: "same_exile" };
        if (k === "recruit" && isFan(g, t)) return { err: "fan_already" };
        if (k === "bite" && g.role[t] === "vampire") return { err: "bad" };
      }
      const x = { k, t };
      if (k === "aura") x.r = plain(g, t) ? "plain" : "special";
      if (k === "ghost") x.r = [t].concat(neighbours(g, t)).some(j => seenWolf(g, j) || g.role[j] === "lonewolf");
      if (k === "copy") g.copy[me] = t;
      if (u.once) markUsed(g, me, k);
      g.na.u[me] = x;
      if (x.r != null) (g.info[me] = g.info[me] || []).push({ n: g.night, k, t, r: x.r });
      return { ok: 1, r: x.r };
    }
    // ----- กลางวัน: คนที่โดนเวทเงียบ / ถูกไล่ออกนอกหมู่บ้าน ทำอะไรในการประชุมไม่ได้ -----
    if (type === "nom") {
      if (g.ph !== "talk") return { err: "closed" };
      if (muted(g, me)) return { err: me === g.hush ? "hushed" : "exiled" };
      const t = Number(a.t);
      if (!okSeat(g, t) || !g.alive[t] || t === me) return { err: "bad" };
      if (t === g.exile) return { err: "nom_exiled" };
      // แวมไพร์กัดไว้: ถูกเสนอชื่อ = ตายทันที
      if (t === g.bit && seatsOf(g, "vampire").some(i => g.alive[i])) {
        g.bit = -1; const L = curLog(g); L.noms.push({ by: me, t, sec: -1, vamp: true });
        kill(g, t, "vamp"); g.news.push({ k: "vamp", i: t }); loversChain(g);
        if (g.hq.length) { g.after = "talk"; setPh(g, "shoot", now, CFG.SHOOT); return { ok: 1 }; }
        const wt = winCheck(g); if (wt) { finish(g, now, wt); return { ok: 1 }; }
        backToTalk(g, now); return { ok: 1 };   // หมดเวลาวันพอดี = เข้ากลางคืน
      }
      g.nom = { by: me, t, sec: -1 }; setPh(g, "second", now, CFG.SECOND); return { ok: 1 };
    }
    if (type === "second") {
      if (g.ph !== "second") return { err: "closed" };
      if (muted(g, me)) return { err: me === g.hush ? "hushed" : "exiled" };
      if (me === g.nom.by || me === g.nom.t) return { err: "no_right" };
      g.nom.sec = me; setPh(g, "def", now, CFG.DEF); return { ok: 1 };
    }
    if (type === "done") {   // คนถูกเสนอชื่อพูดแก้ตัวจบก่อนเวลา → เข้าโหวตทันที
      if (g.ph === "def" && g.nom && g.nom.t === me) { next(g, now); return { ok: 1 }; }
      return { err: "no_right" };
    }
    if (type === "vote") {
      if (g.ph !== "vote") return { err: "closed" };
      if (typeof a.y !== "boolean") return { err: "bad" };
      if (muted(g, me)) return { err: me === g.hush ? "hushed" : "exiled" };
      if (role === "peace" && a.y) return { err: "peace" };
      if (role === "hothead" && !a.y && me !== g.nom.t) return { err: "hothead" };
      g.votes[me] = a.y; return { ok: 1 };   // เปลี่ยนใจได้จนหมดเวลา
    }
    return { err: "bad" };
  }

  // ---------- มุมมองของผู้เล่นแต่ละคน: สาธารณะ + ส่วนตัว (เฉพาะที่ที่นั่งนั้นรู้ได้) ----------
  // ระหว่างเกมไม่ส่งบทของคนอื่นเลย (คนตายก็ไม่เปิดบท · ยกเว้นเจ้าชายที่เปิดบทแล้ว) · เปิดบททั้งหมดตอนจบ (end)
  function taskOf(g, i) {
    if (!g.alive[i]) return null;
    const r = g.role[i];
    if (g.ph === "n1") {
      if (wolfSide(g, i)) return g.need ? "wolf" : "wolfsick";
      if (r === "guardian") return g.na.guard >= 0 ? "stars" : "guard";
      if (r === "seer" || (r === "apprentice" && !seerAlive(g))) return g.na.seer[i] ? "stars" : "peek";
      if (r === "cupid" && g.night === 1) return g.na.cupid ? "stars" : "cupid";
      const k = useKey(g, i); if (k && !g.na.u[i]) return "use";
      return "stars";
    }
    if (g.ph === "n2") return r === "witch" && g.potion ? "witch" : "stars";
    return null;
  }
  function privView(g, i) {
    const r = g.role[i], p = { role: r, alive: g.alive[i] }, live = g.alive[i];
    if (g.conv[i]) p.conv = true;
    if (wolfSide(g, i)) {
      p.pack = g.seats.map((_, k) => k).filter(k => wolfSide(g, k)).map(k => {
        const o = { i: k, role: g.role[k], alive: g.alive[k] }; if (g.conv[k]) o.conv = true;
        if (live && g.ph === "n1" && g.alive[k]) o.pick = (g.na.wp[k] || []).slice();   // เห็นสด ๆ ว่าเพื่อนหมาป่ากำลังเลือกใคร
        return o;
      });
      if (g.ph === "n1") p.need = g.need;
    }
    if (g.lovers && isLover(g, i)) { const o = g.lovers[0] === i ? g.lovers[1] : g.lovers[0]; p.lover = { i: o, role: g.role[o], alive: g.alive[o] }; if (g.conv[o]) p.lover.conv = true; }
    if (r === "cupid" && g.lovers) p.pair = g.lovers.slice();
    if (g.seer[i]) p.peeks = g.seer[i].slice();
    if (r === "apprentice") p.promoted = !seerAlive(g);
    if (g.info[i]) p.info = g.info[i].slice();
    if (r === "guardian") { p.guardLast = g.guardLast; if (g.ph === "n1") p.guard = g.na.guard; }
    if (r === "witch") { p.potion = g.potion; if (g.ph === "n2" && live) { if (g.potion) p.vic = g.vic.slice(); if (g.na.witch) p.used = Object.assign({}, g.na.witch); } }
    if (r === "cupid" && g.ph === "n1" && g.na.cupid) p.cupid = g.na.cupid.slice();
    // รู้ที่นั่ง (ไม่ส่งชื่อบท): ผู้ถือตะเกียงรู้ว่าใครคือผู้หยั่งรู้ · ชมรมลับเห็นกันเอง · แฟนคลับเห็นสมาชิก
    if (r === "lantern" && g.night >= 1) p.seers = seatsOf(g, "seer").concat(seatsOf(g, "apprentice").filter(k => g.seer[k]));
    if (g.role[i] === "club" && g.night >= 1) p.club = seatsOf(g, "club");
    if (isFan(g, i)) { p.fans = g.seats.map((_, k) => k).filter(k => isFan(g, k)); p.lead = seatsOf(g, "fanclub"); }
    if (g.bully[i]) p.bully = g.bully[i].slice();
    if (r === "bully" && !g.bully[i]) p.bullyN = bullyN(g);
    if (g.copy[i] != null) p.copy = g.copy[i];
    if (g.copied[i]) p.copied = true;
    if (g.used[i]) p.used = Object.keys(g.used[i]);
    const k = useKey(g, i); if (k) p.use = k;
    if (g.na && g.na.u && g.na.u[i] && g.ph === "n1") p.did = Object.assign({}, g.na.u[i]);
    if (r === "grandma") p.exLast = g.exLast;
    if (["dawn", "last", "shoot"].includes(g.ph) && g.hq.includes(i)) { p.shoot = true; if (g.shot[i] != null) p.shot = g.shot[i]; }
    if (g.notes[i]) p.notes = g.notes[i].slice();
    const tk = taskOf(g, i); if (tk) { p.task = tk; p.taps = g.na.taps[i] || 0; }
    if (g.ph === "vote" && live) p.vote = g.votes[i] ?? null;
    return p;
  }
  function view(st, pid, lang, now, seen) {
    const g = st.g, meP = st.players.find(p => p.pid === pid) || null, meW = pid ? watcher(st, pid) : null, hostW = watcher(st, st.host);
    const out = { code: st.code, now, host: st.players.findIndex(p => p.pid === st.host), cfg: { min: CFG.MIN, max: CFG.MAX, dmin: CFG.DAYMIN, dmax: CFG.DAYMAX },
      gm: hostW ? { name: hostW.name, on: online(seen, hostW.pid, now) } : null, opt: Object.assign({}, st.opt) };
    if (meW) out.me = { i: -1, name: meW.name, host: st.host === pid, watcher: true };
    if (!g) {
      const N = st.players.length, r = setupOf(st);
      out.ph = "lobby"; out.auto = !st.setup; out.setup = r; out.bal = balance(r); out.rec = recommend(Math.max(CFG.MIN, Math.min(CFG.MAX, N)));
      out.serr = N >= CFG.MIN && N <= CFG.MAX ? setupErr(r, N) : "count";
      out.players = st.players.map(p => ({ name: p.name, on: online(seen, p.pid, now) }));
      if (meP) out.me = { i: st.players.indexOf(meP), name: meP.name, host: st.host === pid };
      return out;
    }
    const seat = g.seats.findIndex(s => s.pid === pid), end = g.ph === "end";
    Object.assign(out, { ph: g.ph, end: g.end, t0: g.t0, N: g.N, night: g.night, day: g.day, dayEnd: g.dayEnd, setup: Object.assign({}, g.setup), bal: balance(g.setup),
      paused: g.paused ? { at: g.paused.at, off: g.seats.map((s, i) => (g.alive[i] && !online(seen, s.pid, now) ? i : -1)).filter(i => i >= 0) } : null });
    out.players = g.seats.map((s, i) => ({ name: s.name, on: online(seen, s.pid, now), alive: g.alive[i] }));
    out.host = g.seats.findIndex(s => s.pid === st.host);
    out.news = g.news.slice();   // ใครตาย / ใครยิงใคร / ข่าวพิเศษ (ไม่บอกบท ไม่บอกสาเหตุ)
    if (Object.keys(g.pub).length) out.pub = Object.assign({}, g.pub);   // เจ้าชายที่เปิดบทแล้ว
    if (g.day && !nightPhase(g.ph)) { out.silent = g.hush; out.away = g.exile; out.dayNeed = g.dayNeed; out.dayKills = g.dayKills; }
    if (g.nom) out.nom = Object.assign({}, g.nom);
    if (g.ph === "vote") { out.sent = voters(g).filter(i => g.votes[i] != null).length; out.elig = voters(g).length; }
    if (g.vr && ["vres", "last", "shoot"].includes(g.ph)) out.vr = Object.assign({}, g.vr);
    if (g.ph === "last" && g.vr) out.lastI = g.vr.out;
    if (seat >= 0) out.me = { i: seat, name: g.seats[seat].name, host: st.host === pid, alive: g.alive[seat] };
    if (seat >= 0) out.priv = privView(g, seat);
    if (end) {
      if (g.vr) out.vr = Object.assign({}, g.vr);
      out.reveal = { roles: g.role.slice(), orig: g.orig.slice(), conv: Object.keys(g.conv).map(Number), lovers: g.lovers ? g.lovers.slice() : null, fans: g.seats.map((_, k) => k).filter(k => isFan(g, k)),
        win: Object.assign({}, g.win), log: JSON.parse(JSON.stringify(g.log)) };
    }
    return out;
  }
  const nightPhase = ph => ph === "n1" || ph === "n2" || ph === "role";
  return { CFG, ROLES, IDS, USE, recommend, balance, normSetup, setupErr, newGame, tick, act, view, winCheck, wolfSide, dayMs, neighbours, bullyN };
}
if (typeof module === "object" && module.exports) module.exports = makeWW;
