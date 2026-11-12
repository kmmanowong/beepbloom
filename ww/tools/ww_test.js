// ใครคือหมาป่า · ทดสอบเซิร์ฟเวอร์ตัวจริงกับ D1 จำลอง (เวลาจำลอง ไม่ต้องรอจริง)
// รัน: node ww/tools/ww_test.js
// ครอบคลุม: ล็อบบี้/จัดที่นั่ง/ชุดบท · ทุกกลไกบทรอบ 1 · ระบบเสนอชื่อ-รับรอง-แก้ตัว-โหวต · เงื่อนไขชนะ · เกมเต็ม 5/8/12/16/20 คนด้วยบอต · ข้อมูลลับไม่หลุด
const { d1, loadApi, SCHEMA } = require("./ww_d1.js");
const makeWW = require("../ww_engine.js");
const assert = require("assert");
const WW = makeWW(), IDS = WW.IDS, CFG = WW.CFG;
let pass = 0, scans = 0; const ok = (c, m) => { assert.ok(c, m); pass++; };
const counts = roles => roles.reduce((o, r) => { o[r] = (o[r] || 0) + 1; return o; }, {});
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

function world() {
  const db = d1(); for (const s of SCHEMA) db.raw.exec(s);
  const api = loadApi(); let t = 1_800_000_000_000;
  const call = async (method, p, body) => {
    const url = new URL("https://x" + p);
    if (method === "GET") for (const k in body) url.searchParams.set(k, body[k]);
    const res = await api({ method }, db, url, method === "POST" ? body : null, t, "ip");
    return { s: res.status, j: await res.json() };
  };
  return { db, call, get t() { return t; }, set t(v) { t = v; } };
}
// ---------- ตรวจข้อมูลลับในมุมมองของผู้เล่นแต่ละคน ----------
// ระหว่างเกม: JSON ของแต่ละคนต้องไม่มีรหัสบทของคนอื่น (ยกเว้นที่รู้ได้: เพื่อนหมาป่าเห็นกัน · คู่รักเห็นกัน) · ไม่มี pid ของคนอื่น · ไม่มีเฉลย
const wolfSide = (g, k) => ["werewolf", "wolfcub", "lonewolf"].includes(g.role[k]) || (g.role[k] === "cursed" && !!g.conv[k]);
function leakCheck(v, i, g, pids) {
  if (!g || !v || v.ph === "lobby" || v.ph === "end" || v.ph === "locked") return;
  const allow = new Set();
  if (i >= 0) {
    allow.add(g.role[i]);
    if (wolfSide(g, i)) g.role.forEach((r, k) => { if (wolfSide(g, k)) allow.add(r); });
    if (g.lovers && g.lovers.includes(i)) allow.add(g.role[g.lovers[0] === i ? g.lovers[1] : g.lovers[0]]);
  }
  if (v.pub) Object.values(v.pub).forEach(r => allow.add(r));   // เจ้าชายที่เปิดบทแล้ว: ทุกคนรู้
  const c = Object.assign({}, v); delete c.setup;   // ชุดบททั้งเกมเป็นข้อมูลสาธารณะ (ทุกคนรู้ว่ามีบทอะไรบ้าง แต่ไม่รู้ว่าใครเป็นอะไร)
  const s = JSON.stringify(c);
  for (const id of IDS) if (!allow.has(id)) assert.ok(!s.includes('"' + id + '"'), `leak: seat ${i} (${i >= 0 ? g.role[i] : "screen"}) sees role "${id}" in ${s.slice(0, 400)}`);
  assert.ok(!/"reveal"|"roles"|"log"|"wp"|"na"/.test(s), "leak: secret keys in view of " + i);
  pids.forEach((p, k) => { if (k !== i) assert.ok(!s.includes(p), "leak: other pid in view of " + i); });
  scans++;
}
async function room(N, o = {}) {
  const w = o.w || world();
  const r = await w.call("POST", "/api/ww/rooms", { name: "P0", lang: "th" });
  assert.equal(r.s, 201); const code = r.j.code, ps = [r.j.pid];
  for (let i = 1; i < N; i++) { const j = await w.call("POST", "/api/ww/join", { code, name: "P" + i }); assert.equal(j.s, 201, JSON.stringify(j.j)); ps.push(j.j.pid); }
  const R = { w, code, ps, act: (i, a) => w.call("POST", "/api/ww/act", Object.assign({ code, pid: ps[i] }, a)), st: (i, lang = "th") => w.call("GET", "/api/ww/state", { code, pid: ps[i], lang }) };
  R.raw = () => JSON.parse(w.db.raw.prepare("SELECT data FROM ww_rooms WHERE code = ?").get(code).data);
  R.g = () => R.raw().g;
  R.force = fn => { const st = R.raw(); fn(st); w.db.raw.prepare("UPDATE ww_rooms SET data = ?, rev = rev + 1 WHERE code = ?").run(JSON.stringify(st), code); };
  // ที่นั่งในเกม → pid (ลำดับที่นั่งอาจถูกจัดใหม่ในล็อบบี้)
  R.seatPid = () => { const g = R.g(); return g ? g.seats.map(s => s.pid) : ps; };
  R.A = (seat, a) => w.call("POST", "/api/ww/act", Object.assign({ code, pid: R.seatPid()[seat] }, a));
  R.V = async seat => (await w.call("GET", "/api/ww/state", { code, pid: R.seatPid()[seat], lang: "th" })).j;
  R.pollAll = async () => { const sp = R.seatPid(), out = []; for (let i = 0; i < sp.length; i++) { out[i] = (await w.call("GET", "/api/ww/state", { code, pid: sp[i], lang: "th" })).j; leakCheck(out[i], i, R.g(), sp); } return out; };
  R.go = async (ph, max = 3000) => { for (let k = 0; k < max; k++) { const v = await R.pollAll(); const g = R.g(); if (!g || g.ph === ph || (ph !== "end" && g.ph === "end")) return v; w.t += 1000; } throw new Error("never reached " + ph + " (at " + R.g().ph + ")"); };
  R.secs = async n => { for (let k = 0; k < n; k++) { await R.pollAll(); w.t += 1000; } await R.pollAll(); };
  return R;
}
// เริ่มเกมแล้วกำหนดบทเอง (ที่นั่ง k = roles[k]) · ข้ามช่วงดูบทเข้าคืนแรก
async function game(roles, o = {}) {
  const R = await room(roles.length, o);
  const s = await R.act(0, { act: "start" }); assert.equal(s.s, 200, JSON.stringify(s.j));
  R.force(st => { st.g.role = roles.slice(); st.g.setup = counts(roles); });
  if (o.stay !== true) { ok((await R.A(0, { act: "skip" })).s === 200, "host skips role peek"); await R.pollAll(); }
  return R;
}
const E = r => r.j.error;
const pub = v => { const c = Object.assign({}, v); delete c.setup; return JSON.stringify(c); };
const R6x = R => R.w.call("POST", "/api/ww/join", { code: R.code, name: "p3" });
const dayVote = async (R, by, t, sec, yes) => {   // เสนอชื่อ → รับรอง → แก้ตัวจบ → โหวต (yes = รายชื่อที่กดกำจัด อื่น ๆ กดไม่กำจัด)
  ok((await R.A(by, { act: "nom", t })).s === 200, "nominate");
  ok((await R.A(sec, { act: "second" })).s === 200, "second");
  ok((await R.A(t, { act: "done" })).s === 200, "nominee ends defense");
  const g = R.g(); ok(g.ph === "vote", "vote phase");
  for (let i = 0; i < g.N; i++) if (g.alive[i] && i !== g.hush && i !== g.exile) ok((await R.A(i, { act: "vote", y: g.role[i] === "hothead" && i !== t ? true : g.role[i] === "peace" ? false : yes.includes(i) })).s === 200, "vote");
  return R.go("vres");
};

(async () => {
  // ================= ล็อบบี้ · จัดที่นั่ง · ชุดบท · เวลากลางวัน =================
  {
    for (let N = 5; N <= 20; N++) { const r = WW.recommend(N); ok(Object.values(r).reduce((a, b) => a + b, 0) === N && !WW.setupErr(r, N), "recommended set fits " + N); }
    ok(WW.recommend(5).werewolf === 1 && WW.recommend(8).werewolf === 2 && WW.recommend(12).wolfcub === 1 && WW.recommend(12).werewolf === 2 && WW.recommend(20).werewolf === 4, "wolf counts follow PLAN table");
    const dm = d => WW.dayMs({ day1: 300, day: d }) / 1000;
    ok(dm(1) === 300 && dm(2) === 270 && dm(7) === 120 && dm(9) === 120, "day timer: 5 min, −30 s per day, min 2 min");
    ok(WW.dayMs({ day1: 120, day: 3 }) === 120e3, "short day stays at host minimum");
    const R4 = await room(4);
    ok(E(await R4.act(0, { act: "start" })) === "count", "min 5 players");
    const R = await room(20);
    ok(E(await R.w.call("POST", "/api/ww/join", { code: R.code, name: "late" })) === "full", "max 20 players");
    ok(E(await R6x(R)) === "name_taken", "names are unique (case-insensitive)");
    const R6 = await room(6);
    ok(E(await R6.act(1, { act: "start" })) === "not_host", "only host starts");
    ok(E(await R6.act(1, { act: "roles", r: { werewolf: 1, villager: 5 } })) === "not_host", "only host edits roles");
    ok(E(await R6.act(1, { act: "seat", i: 0, to: 1 })) === "not_host", "only host moves seats");
    let v = (await R6.st(1)).j; ok(v.auto && v.setup.werewolf === 1 && v.setup.seer === 1 && v.setup.guardian === 1 && v.setup.villager === 3 && !v.serr, "auto set for 6");
    ok(E(await R6.act(0, { act: "roles", r: { werewolf: 7 } })) === "bad", "role max");
    ok(E(await R6.act(0, { act: "roles", r: { fakerole: 1 } })) === "bad", "unknown role");
    ok((await R6.act(0, { act: "roles", r: { werewolf: 1, villager: 4 } })).s === 200, "custom set"); v = (await R6.st(0)).j; ok(!v.auto && v.serr === "role_count", "custom set must match player count");
    ok(E(await R6.act(0, { act: "start" })) === "role_count", "can't start with wrong total");
    await R6.act(0, { act: "roles", r: { villager: 6 } }); ok(E(await R6.act(0, { act: "start" })) === "no_wolf", "needs a wolf");
    await R6.act(0, { act: "roles", r: { werewolf: 3, villager: 3 } }); ok(E(await R6.act(0, { act: "start" })) === "many_wolves", "wolves must be under half");
    ok((await R6.act(0, { act: "roles", auto: true })).s === 200 && (await R6.st(0)).j.auto, "back to recommended");
    ok(E(await R6.act(0, { act: "opt", day1: 100 })) === "bad" && E(await R6.act(0, { act: "opt", day1: 245 })) === "bad", "day timer bounds");
    ok((await R6.act(0, { act: "opt", day1: 180 })).s === 200, "host sets day timer");
    ok((await R6.act(0, { act: "seat", i: 3, to: 0 })).s === 200, "move seat"); v = (await R6.st(0)).j;
    ok(v.players[0].name === "P3" && v.players[1].name === "P0" && v.me.i === 1, "seat order follows host");
    ok((await R6.act(0, { act: "start" })).s === 200, "start 6");
    const g = R6.g(); ok(g.seats[0].name === "P3" && g.role.length === 6 && counts(g.role).werewolf === 1, "game seats keep table order");
    ok(E(await R6.w.call("POST", "/api/ww/join", { code: R6.code, name: "new" })) === "started", "no joining mid-game");
    const back = await R6.w.call("POST", "/api/ww/join", { code: R6.code, pid: R6.ps[2] }); ok(back.j.back, "rejoin with same pid");
    v = (await R6.st(2)).j; ok(v.ph === "role" && v.priv && v.priv.role === g.role[g.seats.findIndex(s => s.pid === R6.ps[2])], "own secret role on rejoin");
    ok((await R6.act(0, { act: "skip" })).s === 200, "skip role peek (host now in seat 1)");
    await R6.go("talk"); const g2 = R6.g(); ok(g2.end - g2.t0 === 180e3 || g2.ph !== "talk", "day 1 uses host timer");
  }
  // ================= ผู้คุ้มกัน · ผู้หยั่งรู้ · ลูกครึ่งหมาป่า · หมาป่าเลือกหมาป่าไม่ได้ =================
  {
    const R = await game(["werewolf", "seer", "guardian", "halfwolf", "villager", "villager"]);
    ok(R.g().ph === "n1", "night 1");
    ok(E(await R.A(2, { act: "guard", t: 2 })) === "self", "guardian can't guard self");
    ok((await R.A(2, { act: "guard", t: 4 })).s === 200, "guardian guards 4");
    ok(E(await R.A(2, { act: "guard", t: 5 })) === "used", "guard once per night");
    ok(E(await R.A(0, { act: "wolf", t: [0] })) === "bad", "wolf can't pick a wolf");
    ok((await R.A(0, { act: "wolf", t: [4] })).s === 200, "wolf picks 4");
    ok((await R.A(1, { act: "seer", t: 3 })).s === 200, "seer peeks 3");
    ok(E(await R.A(1, { act: "seer", t: 4 })) === "used", "seer once per night");
    ok(E(await R.A(4, { act: "seer", t: 1 })) === "no_right", "only seer peeks");
    let v = await R.V(1); ok(v.priv.peeks[0].t === 3 && v.priv.peeks[0].w === true, "half-wolf shows as wolf to seer");
    v = await R.V(5); ok(v.priv.task === "stars" && (await R.A(5, { act: "tap" })).s === 200, "villager gets decoy task");
    v = await R.V(2); ok(v.priv.task === "stars", "guardian gets decoy after acting");
    await R.go("n2"); let g = R.g(); ok(g.end - g.t0 === CFG.N2 && g.vic.join() === "4", "wolves' victim decided");
    await R.go("dawn"); g = R.g(); ok(g.alive.every(Boolean), "guarded victim survives");
    v = await R.V(4); ok(!v.news.length, "no deaths announced");
    await R.go("talk"); ok((await R.A(0, { act: "skip" })).s === 200, "host ends day"); await R.pollAll();
    ok(R.g().ph === "n1" && R.g().night === 2, "night 2");
    ok(E(await R.A(2, { act: "guard", t: 4 })) === "same_guard", "guardian can't guard same person 2 nights in a row");
    v = await R.V(2); ok(v.priv.guardLast === 4, "guardian sees last guarded");
    ok((await R.A(2, { act: "guard", t: 5 })).s === 200, "guard someone else");
    await R.A(0, { act: "wolf", t: [5] });
    ok((await R.A(1, { act: "seer", t: 0 })).s === 200, "seer peeks wolf");
    v = await R.V(1); ok(v.priv.peeks[1].w === true && v.priv.peeks.length === 2, "seer sees results history");
    await R.go("dawn"); ok(R.g().alive[5], "guard saves again");
    await R.go("talk"); await R.A(0, { act: "skip" }); await R.pollAll();
    ok((await R.A(2, { act: "guard", t: 4 })).s === 200, "guard 4 again after a gap");
    ok((await R.A(1, { act: "seer", t: 4 })).s === 200, "seer peeks villager");
    await R.A(0, { act: "wolf", t: [3] });
    v = await R.V(1); ok(v.priv.peeks[2].w === false, "villager shows not-wolf");
    v = await R.go("dawn"); g = R.g(); ok(!g.alive[3] && v[0].news.some(n => n.k === "dead" && n.i === 3), "unguarded victim dies, announced");
    ok(!pub(v[4]).includes('"halfwolf"') && Object.keys(v[4].players[3]).join() === "name,on,alive", "dead player's role not revealed");
  }
  // ================= แม่มด: ยาขวดเดียว · เห็นเหยื่อจนกว่าจะใช้ · ชุบ / พิษ · ผู้คุ้มกันกันยาพิษ =================
  {
    const R = await game(["werewolf", "werewolf", "witch", "guardian", "villager", "villager", "villager"]);
    await R.A(0, { act: "wolf", t: [4] }); await R.A(1, { act: "wolf", t: [4] });
    let v = await R.V(0); ok(v.priv.pack.length === 2 && v.priv.pack.find(p => p.i === 1).pick.join() === "4", "wolves see packmates' live picks");
    ok(E(await R.A(2, { act: "witch", k: "heal", t: 4 })) === "closed", "witch acts after wolves");
    v = await R.go("n2"); ok(v[2].priv.task === "witch" && v[2].priv.vic.join() === "4", "witch sees the victim");
    ok(!v[3].priv.vic && !JSON.stringify(v[3]).includes('"vic"'), "others don't see the victim");
    ok(E(await R.A(2, { act: "witch", k: "heal", t: 5 })) === "bad", "heal only the victim");
    ok((await R.A(2, { act: "witch", k: "heal", t: 4 })).s === 200, "witch heals");
    ok(E(await R.A(2, { act: "witch", k: "poison", t: 0 })) === "used", "one potion only");
    await R.go("dawn"); ok(R.g().alive[4], "healed victim lives");
    await R.go("talk"); await R.A(0, { act: "skip" }); await R.pollAll();
    await R.A(0, { act: "wolf", t: [5] }); await R.A(1, { act: "wolf", t: [5] });
    v = await R.go("n2"); ok(v[2].priv.task === "stars" && !v[2].priv.vic && v[2].priv.potion === false, "after use: no victim info, decoy task");
    ok(E(await R.A(2, { act: "witch", k: "poison", t: 0 })) === "used", "still used next night");
    await R.go("dawn"); ok(!R.g().alive[5], "next victim dies");
    // พิษ: ฆ่าได้ · ผู้คุ้มกันกันได้ · ฝูงเลือกไม่ตรงกัน = ไม่มีเหยื่อ
    const P = await game(["werewolf", "werewolf", "witch", "guardian", "villager", "villager", "villager"]);
    await P.A(0, { act: "wolf", t: [4] }); await P.A(1, { act: "wolf", t: [5] });
    await P.A(3, { act: "guard", t: 6 });
    v = await P.go("n2"); ok(P.g().vic.length === 0 && v[2].priv.vic.length === 0, "split pack = no victim");
    ok(E(await P.A(2, { act: "witch", k: "heal", t: 4 })) === "bad", "nothing to heal");
    ok(E(await P.A(2, { act: "witch", k: "poison", t: 2 })) === "bad", "witch can't poison self");
    ok((await P.A(2, { act: "witch", k: "poison", t: 6 })).s === 200, "poison");
    await P.go("dawn"); ok(P.g().alive.every(Boolean), "guardian blocks poison, split pack kills nobody");
    const Q = await game(["werewolf", "witch", "villager", "villager", "villager", "villager"]);
    await Q.go("n2"); ok((await Q.A(1, { act: "witch", k: "poison", t: 0 })).s === 200, "poison the wolf");
    const v2 = await Q.go("end"); ok(Q.g().ph === "end" && Q.g().win.team === "V" && v2[1].reveal.win.team === "V", "poisoned last wolf → village wins");
  }
  // ================= ลูกหมาป่า: ถูกกำจัด → คืนถัดไปฝูงกิน 2 คน (ต้องตรงกันทั้งสอง) =================
  {
    const R = await game(["wolfcub", "werewolf", "villager", "villager", "villager", "villager", "villager", "villager"]);
    let v = await R.V(1); ok(v.priv.need === 1 && v.priv.pack.some(p => p.role === "wolfcub"), "pack knows the cub");
    ok(E(await R.A(1, { act: "wolf", t: [2, 3] })) === "bad", "only one victim normally");
    await R.A(0, { act: "wolf", t: [2] }); await R.A(1, { act: "wolf", t: [2] });
    await R.go("talk"); ok(!R.g().alive[2], "night 1 kill");
    v = await dayVote(R, 3, 0, 4, [1, 3, 4, 5, 6, 7]); ok(v[3].vr.out === 0 && !R.g().alive[0], "cub voted out");
    await R.go("n1"); v = await R.V(1); ok(v.priv.need === 2, "pack picks 2 after cub died");
    ok((await R.A(1, { act: "wolf", t: [3] })).s === 200, "partial pick allowed while choosing");
    ok(E(await R.A(1, { act: "wolf", t: [3, 4, 5] })) === "bad", "max 2");
    ok((await R.A(1, { act: "wolf", t: [4, 3] })).s === 200, "two picks");
    v = await R.go("dawn"); ok(!R.g().alive[3] && !R.g().alive[4] && v[5].news.filter(n => n.k === "dead").length === 2, "double kill");
    await R.go("talk"); await R.A(0, { act: "skip" }); await R.pollAll();
    v = await R.V(1); ok(v.priv.need === 1, "back to one victim");
    // ลูกหมาป่าตายกลางคืน (ยาพิษ) ก็นับ · ฝูงเลือกไม่ครบ 2 = ไม่ได้กิน
    const C = await game(["wolfcub", "werewolf", "witch", "villager", "villager", "villager", "villager", "villager"]);
    await C.go("n2"); await C.A(2, { act: "witch", k: "poison", t: 0 });
    await C.go("talk"); ok(!C.g().alive[0], "cub poisoned"); await C.A(0, { act: "skip" }); await C.pollAll();
    v = await C.V(1); ok(v.priv.need === 2, "double kill after cub dies at night");
    await C.A(1, { act: "wolf", t: [3] });
    await C.go("dawn"); ok(C.g().alive.filter(Boolean).length === 7, "incomplete double pick = no kill");
  }
  // ================= ผู้ต้องสาป: หมาป่ากิน = กลายเป็นหมาป่า (แจ้งเจ้าตัว) แล้วตื่นกับฝูง =================
  {
    const R = await game(["werewolf", "werewolf", "cursed", "seer", "villager", "villager", "villager"]);
    await R.A(3, { act: "seer", t: 2 }); let v = await R.V(3); ok(v.priv.peeks[0].w === false, "seer sees cursed as not-wolf before");
    await R.A(0, { act: "wolf", t: [2] }); await R.A(1, { act: "wolf", t: [2] });
    v = await R.V(2); ok(v.priv.task === "stars" && !v.priv.pack, "cursed sleeps with decoy before");
    v = await R.go("dawn"); const g = R.g(); ok(g.alive[2] && g.conv[2], "cursed converts instead of dying");
    ok(!v[0].news.length, "nobody died");
    ok(v[2].priv.conv && v[2].priv.notes.some(n => n.k === "conv") && v[2].priv.pack.length === 3, "cursed is told and sees the pack");
    ok(v[0].priv.pack.some(p => p.i === 2 && p.conv), "pack sees new member");
    await R.go("talk"); await R.A(0, { act: "skip" }); await R.pollAll();
    v = await R.V(2); ok(v.priv.task === "wolf" && v.priv.pack.length === 3, "converted cursed wakes with the pack");
    ok(E(await R.A(0, { act: "wolf", t: [2] })) === "bad", "pack can't pick converted cursed");
    await R.A(3, { act: "seer", t: 2 }); v = await R.V(3); ok(v.priv.peeks[1].w === true, "seer sees converted cursed as wolf");
    await R.A(0, { act: "wolf", t: [4] }); await R.A(1, { act: "wolf", t: [4] });
    await R.go("dawn"); ok(R.g().alive[4], "pack must include converted cursed for unanimity");
    await R.go("talk"); await R.A(0, { act: "skip" }); await R.pollAll();
    for (const i of [0, 1, 2]) await R.A(i, { act: "wolf", t: [4] });
    await R.go("dawn"); ok(!R.g().alive[4], "3-wolf pack kills");
  }
  // ================= นายพราน: ตายกลางคืน → ยิงตอนเช้า · ถูกโหวต → ยิงช่วงคำสุดท้าย =================
  {
    const R = await game(["werewolf", "werewolf", "hunter", "hunter", "villager", "villager", "villager", "villager"]);
    await R.A(0, { act: "wolf", t: [2] }); await R.A(1, { act: "wolf", t: [2] });
    let v = await R.go("dawn"); ok(!R.g().alive[2] && v[2].priv.shoot === true, "dead hunter may shoot at dawn");
    ok(!v[3].priv.shoot && E(await R.A(3, { act: "shoot", t: 0 })) === "no_right", "living hunter can't shoot");
    ok(E(await R.A(2, { act: "shoot", t: 2 })) === "bad", "hunter can't shoot self");
    ok((await R.A(2, { act: "shoot", t: 0 })).s === 200, "hunter shoots");
    ok(E(await R.A(2, { act: "shoot", t: 1 })) === "used", "one shot");
    ok(E(await R.A(2, { act: "vote", y: true })) === "dead" && E(await R.A(2, { act: "tap" })) === "dead", "dead can't act otherwise");
    v = await R.go("talk"); ok(!R.g().alive[0] && v[4].news.some(n => n.k === "shot" && n.by === 2 && n.t === 0), "shot victim dies, announced");
    ok(!pub(v[4]).includes('"hunter"'), "shooting doesn't print the role id");
    v = await dayVote(R, 4, 3, 5, [1, 4, 5, 6, 7]); ok(v[4].vr.out === 3, "hunter voted out");
    v = await R.go("last"); ok(v[3].priv.shoot && v[4].lastI === 3, "voted hunter shoots during last words");
    await R.A(3, { act: "shoot", t: 1 });
    v = await R.go("end"); ok(R.g().win.team === "V" && v[0].reveal.win.seats.includes(2) && !v[0].reveal.win.seats.includes(0), "hunter shot last wolf → village wins");
    ok(v[0].reveal.roles.length === 8 && v[0].reveal.log.some(e => e.k === "n" && e.dead.some(d => d.c === "shot")), "end reveals roles + timeline with shots");
    // นายพรานยิงนายพราน: ยิงต่อเป็นทอด
    const H = await game(["werewolf", "werewolf", "hunter", "hunter", "villager", "villager", "villager", "villager"]);
    await H.A(0, { act: "wolf", t: [2] }); await H.A(1, { act: "wolf", t: [2] });
    await H.go("dawn"); await H.A(2, { act: "shoot", t: 3 });
    v = await H.go("shoot"); ok(H.g().ph === "shoot" && v[3].priv.shoot, "shot hunter gets a chain shot");
    await H.A(3, { act: "shoot", t: 0 }); await H.go("talk"); ok(!H.g().alive[0] && !H.g().alive[3], "chain shot resolves");
  }
  // ================= คิวปิด · คู่รัก: เห็นบทกัน · ตายตามกัน · คู่ต่างฝ่ายชนะเมื่อเหลือ 2 คน =================
  {
    const R = await game(["werewolf", "werewolf", "cupid", "seer", "villager", "villager", "villager"]);
    ok(E(await R.A(2, { act: "cupid", t: [3, 3] })) === "bad", "two different lovers");
    ok((await R.A(2, { act: "cupid", t: [3, 4] })).s === 200, "cupid links 3 + 4");
    ok(E(await R.A(2, { act: "cupid", t: [5, 6] })) === "used", "cupid once");
    await R.A(0, { act: "wolf", t: [3] }); await R.A(1, { act: "wolf", t: [3] });
    let v = await R.go("n2");
    ok(v[3].priv.lover.i === 4 && v[3].priv.lover.role === "villager" && v[4].priv.lover.role === "seer", "lovers see each other's roles");
    ok(v[2].priv.pair.join() === "3,4" && !v[2].priv.lover, "cupid knows the pair, not roles");
    ok(!v[5].priv.lover && !v[5].priv.pair, "others don't know lovers");
    v = await R.go("dawn"); ok(!R.g().alive[3] && !R.g().alive[4], "lover dies with partner");
    ok(v[0].news.filter(n => n.k === "dead").length === 2, "both deaths announced");
    await R.go("talk"); await R.A(0, { act: "skip" }); await R.pollAll();
    ok(R.g().night === 2 && E(await R.A(2, { act: "cupid", t: [5, 6] })) === "closed", "cupid only on night 1");
    // คู่รักต่างฝ่าย (หมาป่า + ชาวบ้าน) เหลือสองคนสุดท้าย = ชนะ (มาก่อนเงื่อนไขหมาป่า)
    const L = await game(["werewolf", "cupid", "villager", "villager", "villager"]);
    await L.A(1, { act: "cupid", t: [0, 2] }); await L.A(0, { act: "wolf", t: [3] });
    v = await L.go("n2"); ok(v[0].priv.lover.role === "villager" && v[2].priv.lover.role === "werewolf", "cross-team lovers see roles");
    await L.go("talk"); ok(!L.g().alive[3], "night kill");
    await dayVote(L, 2, 4, 0, [0, 1, 2]); await L.go("n1"); ok(!L.g().alive[4], "day elimination");
    ok(E(await L.A(0, { act: "wolf", t: [0] })) === "bad", "wolf can't pick self");
    await L.A(0, { act: "wolf", t: [1] });
    v = await L.go("end"); ok(L.g().win.team === "L" && v[0].reveal.win.seats.join() === "0,2", "cross-team lovers win as last two");
    ok(v[0].reveal.lovers.join() === "0,2" && v[0].reveal.log[0].cupid.t.join() === "0,2", "timeline shows lovers");
  }
  // ================= คนเบื่อโลก: ถูกโหวตออก = ชนะคนเดียว · ตายกลางคืนไม่นับ =================
  {
    const R = await game(["werewolf", "gloomy", "villager", "villager", "villager", "villager"]);
    await R.go("talk");
    const v = await dayVote(R, 2, 1, 3, [0, 2, 3, 4]);
    ok(R.g().ph === "end" && R.g().win.team === "S" && R.g().win.seats.join() === "1", "gloomy wins alone when voted out");
    ok(v[2].reveal && v[2].reveal.win.team === "S", "end screen shows gloomy win");
    const N = await game(["werewolf", "gloomy", "villager", "villager", "villager", "villager", "villager"]);
    await N.A(0, { act: "wolf", t: [1] }); await N.go("talk");
    ok(!N.g().alive[1] && N.g().ph === "talk", "gloomy killed at night: game goes on");
  }
  // ================= กลางวัน: รับรองหมดเวลา · เสียงไม่เกินครึ่ง/เสมอ · คนตายทำอะไรไม่ได้ =================
  {
    const R = await game(["werewolf", "villager", "villager", "villager", "villager", "villager"]);
    await R.A(0, { act: "wolf", t: [5] }); await R.go("talk");
    ok(E(await R.A(1, { act: "nom", t: 1 })) === "bad" && E(await R.A(1, { act: "nom", t: 5 })) === "bad", "can't nominate self or the dead");
    ok(E(await R.A(5, { act: "nom", t: 1 })) === "dead", "dead can't nominate");
    ok(E(await R.A(1, { act: "second" })) === "closed", "nothing to second");
    ok((await R.A(1, { act: "nom", t: 2 })).s === 200, "nominate 2");
    let v = await R.V(3); ok(v.ph === "second" && v.nom.by === 1 && v.nom.t === 2 && v.end - v.t0 === CFG.SECOND, "everyone sees nomination, 15 s to second");
    ok(E(await R.A(1, { act: "second" })) === "no_right" && E(await R.A(2, { act: "second" })) === "no_right", "nominator/nominee can't second");
    ok(E(await R.A(5, { act: "second" })) === "dead", "dead can't second");
    ok(E(await R.A(3, { act: "nom", t: 4 })) === "closed", "one nomination at a time");
    v = await R.go("talk"); ok(R.g().alive[2] && R.g().log[1].noms[0].sec === -1, "no second in 15 s → nomination lapses");
    ok((await R.A(1, { act: "nom", t: 2 })).s === 200 && (await R.A(3, { act: "second" })).s === 200, "nominate + second");
    v = await R.V(2); ok(v.ph === "def" && v.end - v.t0 === CFG.DEF, "20 s defense");
    ok(E(await R.A(1, { act: "done" })) === "no_right", "only nominee ends defense");
    v = await R.go("vote"); ok(v[0].elig === 5 && v[0].sent === 0, "vote opens after defense");
    ok(E(await R.A(5, { act: "vote", y: true })) === "dead", "dead can't vote");
    await R.A(1, { act: "vote", y: false }); await R.A(1, { act: "vote", y: true });   // เปลี่ยนใจได้
    await R.A(3, { act: "vote", y: true }); await R.A(2, { act: "vote", y: false }); await R.A(4, { act: "vote", y: false });
    v = await R.pollAll(); ok(v[0].sent === 4 && !JSON.stringify(v[0]).includes('"votes"'), "only vote count shown live");
    ok(v[1].priv.vote === true && v[0].priv.vote === null, "own vote visible to self");
    v = await R.go("vres"); ok(v[0].vr.yes === 2 && v[0].vr.no === 2 && v[0].vr.abs === 1 && v[0].vr.out === -1, "2–2 tie with 1 abstain: not eliminated");
    await R.go("talk"); ok(R.g().alive[2], "back to discussion after no majority");
    v = await dayVote(R, 1, 2, 3, [1, 3]); ok(v[0].vr.out === -1, "2 of 5 is not a majority");
    await R.go("talk");
    v = await dayVote(R, 1, 2, 3, [0, 1, 3]); ok(v[0].vr.out === 2 && v[0].vr.yes === 3, "3 of 5 eliminates");
    await R.go("last"); ok(E(await R.A(1, { act: "nom", t: 3 })) === "closed", "one elimination per day");
    await R.go("n1"); ok(R.g().night === 2, "last words → night");
    // หมดเวลากลางวันระหว่างแก้ตัว: โหวตคนนั้นก่อนจบวัน
    await R.A(0, { act: "wolf", t: [4] }); await R.go("talk");
    R.force(st => { st.g.dayEnd = R.w.t + 5000; st.g.end = st.g.dayEnd; });
    await R.A(1, { act: "nom", t: 3 }); await R.A(0, { act: "second" });
    v = await R.go("vote"); ok(R.g().ph === "vote" && R.w.t > R.g().dayEnd, "trial continues past day clock");
    await R.go("vres"); v = await R.go("n1"); ok(R.g().ph === "n1" && R.g().night === 3, "day ends after the trial");
  }
  // ================= คืนยาวเท่ากันเสมอ · ทุกจอมีภารกิจ · จอกลางเห็นเฉพาะข้อมูลสาธารณะ =================
  {
    const R = await game(["werewolf", "seer", "villager", "villager", "villager", "villager"]);
    const g = R.g(); ok(g.end - g.t0 === CFG.N1, "night step 1 = 30 s");
    const v = await R.pollAll(); ok(v.every(x => x.priv.task), "every phone has a night task");
    ok(v.filter(x => x.priv.task === "stars").length === 4, "no-role players get the decoy");
    const sc = (await R.w.call("GET", "/api/ww/state", { code: R.code, screen: "1" })).j; leakCheck(sc, -1, R.g(), R.seatPid());
    ok(sc.screen && !sc.priv && !sc.me && sc.ph === "n1", "screen gets public state");
    const R2 = await game(["werewolf", "werewolf", "witch", "cupid", "guardian", "seer", "hunter", "villager", "villager"]);
    const g2 = R2.g(); ok(g2.end - g2.t0 === CFG.N1, "same length with many roles");
    await R2.go("n2"); ok(R2.g().end - R2.g().t0 === CFG.N2, "night step 2 = 15 s");
  }
  // ================= ผู้คุมเกมไม่เล่น + จอกลาง · หยุดเมื่อหลุด · เล่นอีกตา =================
  {
    const w = world();
    const r = await w.call("POST", "/api/ww/rooms", { name: "GM", lang: "th", play: false }); ok(r.s === 201, "create room without playing");
    const code = r.j.code, gm = r.j.pid, ps = [];
    for (let i = 0; i < 5; i++) ps.push((await w.call("POST", "/api/ww/join", { code, name: "P" + i })).j.pid);
    const A = (pid, a) => w.call("POST", "/api/ww/act", Object.assign({ code, pid }, a)), V = pid => w.call("GET", "/api/ww/state", { code, pid, lang: "th" }).then(x => x.j);
    let v = await V(gm); ok(v.me.watcher && v.me.host && v.players.length === 5 && v.host === -1, "GM not counted as player");
    ok((await A(gm, { act: "seat", i: 4, to: 0 })).s === 200, "GM arranges seats");
    ok((await A(gm, { act: "start" })).s === 200, "GM starts");
    v = await V(gm); ok(!v.priv && v.me.watcher, "GM sees no role");
    const raw = () => JSON.parse(w.db.raw.prepare("SELECT data FROM ww_rooms WHERE code = ?").get(code).data).g;
    leakCheck(v, -1, raw(), raw().seats.map(s => s.pid));
    ok(E(await A(gm, { act: "vote", y: true })) === "no_player", "GM can't play");
    ok((await A(gm, { act: "skip" })).s === 200, "GM skips role peek");
    for (let k = 0; k < 45; k++) { for (const p of ps.slice(1)) await V(p); w.t += 1000; }
    v = await V(ps[1]); ok(v.paused && v.paused.off.length === 1, "pause when a living player drops");
    ok(E(await A(ps[1], { act: "tap" })) === "paused", "actions blocked while paused");
    ok(E(await A(gm, { act: "resume" })) === "still_off", "can't resume while offline");
    await V(ps[0]); ok((await A(gm, { act: "resume" })).s === 200, "resume after reconnect");
    ok((await A(gm, { act: "abort" })).s === 200 && (await V(gm)).ph === "lobby", "GM can end the game");
  }
  // ================= รอบ 2: บทข้อมูล (ผู้อ่านออร่า · นักล่าผี · ศิษย์ · ผู้ถือตะเกียง · ชมรมลับ · คนนอนไม่หลับ) =================
  {
    const R = await game(["werewolf", "aura", "ghosthunter", "apprentice", "seer", "lantern", "club", "club", "sleepless", "villager"]);
    let v = await R.V(1); ok(v.priv.task === "use" && v.priv.use === "aura", "aura gets a task");
    let r = await R.A(1, { act: "use", k: "aura", t: 0 }); const lastInfo = async s => (await R.V(s)).priv.info.slice(-1)[0].r; ok(r.s === 200 && await lastInfo(1) === "plain", "aura: werewolf is a plain role");
    ok(E(await R.A(1, { act: "use", k: "aura", t: 4 })) === "used", "aura once per night");
    r = await R.A(2, { act: "use", k: "ghost", t: 1 }); ok(await lastInfo(2) === true, "ghost hunter: wolf next to target");
    ok(E(await R.A(3, { act: "seer", t: 0 })) === "no_right", "apprentice can't peek while the seer lives");
    v = await R.V(3); ok(v.priv.task === "stars" && v.priv.promoted === false, "apprentice waits");
    v = await R.V(5); ok(v.priv.seers.join() === "4", "lantern knows the seer");
    v = await R.V(6); ok(v.priv.club.join() === "6,7", "club members see each other");
    ok(!pub(await R.V(9)).includes('"club"'), "others don't see the club");
    await R.A(0, { act: "wolf", t: [4] });
    v = await R.go("dawn"); ok(!R.g().alive[4], "seer eaten");
    ok(v[8].priv.notes.some(n => n.k === "sleep" && n.y === true), "sleepless: a neighbour woke (club on night 1)");
    ok(E(await R.A(2, { act: "use", k: "ghost", t: 3 })) === "closed", "no powers by day");
    await R.go("talk"); await R.A(0, { act: "skip" }); await R.pollAll();
    v = await R.V(3); ok(v.priv.task === "peek" && v.priv.promoted, "apprentice takes over");
    ok((await R.A(3, { act: "seer", t: 0 })).s === 200 && (await R.V(3)).priv.peeks[0].w === true, "apprentice peeks");
    v = await R.V(2); ok(v.priv.task === "stars" && E(await R.A(2, { act: "use", k: "ghost", t: 3 })) === "used", "ghost hunter once per game");
    r = await R.A(1, { act: "use", k: "aura", t: 3 }); ok(await lastInfo(1) === "special", "aura: apprentice is special");
  }
  // ================= รอบ 2: พลังฆ่า (ธนู · ผู้ส่องความจริง · อสูร) · เครื่องราง · ภัยฝ่ายตัวเองกันหมู่บ้านชนะ =================
  {
    const R = await game(["werewolf", "werewolf", "archer", "truth", "charm", "swamp", "villager", "villager", "villager"]);
    await R.A(0, { act: "wolf", t: [6] }); await R.A(1, { act: "wolf", t: [6] });
    ok((await R.A(2, { act: "use", k: "arrow", t: 7 })).s === 200, "archer shoots");
    ok((await R.A(3, { act: "use", k: "truth", t: 0 })).s === 200, "truth lantern on a wolf");
    ok((await R.A(4, { act: "use", k: "charm", t: 8 })).s === 200, "charm maker gives a charm");
    ok(E(await R.A(5, { act: "use", k: "swamp", t: 5 })) === "self", "swamp beast can't pick self");
    ok((await R.A(5, { act: "use", k: "swamp", t: 1 })).s === 200, "swamp beast hunts a wolf");
    let v = await R.go("dawn"); const g = R.g();
    ok(!g.alive[6] && !g.alive[7] && !g.alive[0] && !g.alive[1] && g.alive[3] && g.alive[8], "wolf kill + arrow + truth + swamp all land");
    ok(g.ph === "dawn", "no village win while the swamp beast lives");
    await R.go("talk");
    ok(E(await R.A(8, { act: "use", k: "arrow", t: 2 })) === "closed", "nothing at day");
    await dayVote(R, 2, 8, 3, [2, 3, 4, 5]); v = R.g(); ok(v.alive[8] && v.vr.saved, "charm saves from the vote");
    v = (await R.pollAll())[2]; ok(v.news.some(n => n.k === "saved" && n.i === 8), "everyone sees the miracle");
    await R.go("talk"); await dayVote(R, 2, 5, 3, [2, 3, 4, 8]);
    v = await R.go("end"); ok(R.g().win.team === "V", "village wins once the swamp beast is gone");
    // ผู้ส่องความจริงเลือกผิด = ตายเอง · อสูรฆ่าใครก็ได้เมื่อหมาป่าหมด
    const T = await game(["werewolf", "truth", "villager", "villager", "villager", "villager"]);
    await T.A(1, { act: "use", k: "truth", t: 2 }); await T.go("dawn"); ok(!T.g().alive[1] && T.g().alive[2], "truth lantern dies when wrong");
    ok(T.g().log[0].dead.some(d => d.i === 1 && d.c === "truthself"), "timeline: truthself");
  }
  // ================= รอบ 2: คนเป็นไข้ · หนุ่มบึ้ก =================
  {
    const R = await game(["werewolf", "werewolf", "feverish", "strongman", "villager", "villager", "villager"]);
    await R.A(0, { act: "wolf", t: [2] }); await R.A(1, { act: "wolf", t: [2] });
    let v = await R.go("dawn"); ok(!R.g().alive[2] && v[4].news.some(n => n.k === "fever"), "feverish eaten: announced");
    await R.go("talk"); await R.A(0, { act: "skip" }); await R.pollAll();
    v = await R.V(0); ok(R.g().need === 0 && v.priv.task === "wolfsick" && E(await R.A(0, { act: "wolf", t: [3] })) === "sick", "wolves can't eat the next night");
    await R.go("talk"); await R.A(0, { act: "skip" }); await R.pollAll();
    await R.A(0, { act: "wolf", t: [3] }); await R.A(1, { act: "wolf", t: [3] });
    v = await R.go("dawn"); ok(R.g().alive[3] && !v[0].news.some(n => n.k === "dead") && v[3].priv.notes.some(n => n.k === "bleed"), "strongman survives the bite (only he knows)");
    await R.go("talk"); await R.A(0, { act: "skip" }); await R.pollAll();
    await R.go("dawn"); ok(!R.g().alive[3], "strongman dies the next night");
  }
  // ================= รอบ 2: คุณยาย · นักเวทเงียบ · ผู้รักสงบ · คนใจร้อน · ตัวป่วน · เจ้าชาย =================
  {
    const R = await game(["werewolf", "werewolf", "grandma", "hush", "peace", "hothead", "rabble", "prince", "villager", "villager", "villager"]);
    ok(E(await R.A(2, { act: "use", k: "exile", t: 2 })) === "self", "grandma can't send herself");
    ok((await R.A(2, { act: "use", k: "exile", t: 8 })).s === 200, "grandma sends 8 away");
    ok((await R.A(3, { act: "use", k: "hush", t: 9 })).s === 200, "hush mage silences 9");
    ok((await R.A(6, { act: "use", k: "rabble" })).s === 200, "rabble-rouser stirs");
    let v = await R.go("talk");
    ok(v[0].away === 8 && v[0].silent === 9 && v[0].dayNeed === 2 && v[0].news.some(n => n.k === "two"), "day effects are public");
    ok(E(await R.A(8, { act: "nom", t: 0 })) === "exiled" && E(await R.A(9, { act: "nom", t: 0 })) === "hushed", "away/silenced can't nominate");
    ok(E(await R.A(0, { act: "nom", t: 8 })) === "nom_exiled", "can't nominate someone away");
    ok((await R.A(0, { act: "nom", t: 10 })).s === 200, "nominate 10");
    ok(E(await R.A(9, { act: "second" })) === "hushed", "silenced can't second");
    await R.A(1, { act: "second" }); await R.A(10, { act: "done" });
    ok(E(await R.A(4, { act: "vote", y: true })) === "peace" && E(await R.A(5, { act: "vote", y: false })) === "hothead" && E(await R.A(9, { act: "vote", y: true })) === "hushed", "peace / hothead / silenced votes");
    v = await R.V(0); ok(v.elig === 9, "away + silenced don't count");
    for (const i of [0, 1, 2, 3, 6]) await R.A(i, { act: "vote", y: true });   // 5 + คนใจร้อน (นับอัตโนมัติ) = 6 > 9/2
    await R.go("vres"); ok(R.g().vr.yes === 6 && !R.g().alive[10], "hothead auto-yes counts");
    await R.go("talk"); ok(R.g().day === 1, "rabble day: back to talk after the first elimination");
    await dayVote(R, 0, 7, 1, [0, 1, 2, 3, 5, 6]);
    const g = R.g(); ok(g.alive[7] && g.vr.royal, "prince survives the vote");
    v = await R.pollAll(); ok(v[3].pub && v[3].pub[7] === "prince", "prince revealed to all");
    await R.go("n1"); ok(R.g().night === 2, "prince reveal ends the day");
    ok(E(await R.A(2, { act: "use", k: "exile", t: 8 })) === "same_exile", "grandma can't repeat");
    ok(E(await R.A(6, { act: "use", k: "rabble" })) === "used", "rabble once");
  }
  // ================= รอบ 3: แวมไพร์ · แฟนคลับ · หมาป่าเดียวดาย · นักเลง · ตัวก๊อปปี้ · คนละเมอ =================
  {
    const R = await game(["werewolf", "vampire", "seer", "villager", "villager", "villager", "villager"]);
    await R.A(0, { act: "wolf", t: [1] });
    ok(E(await R.A(1, { act: "use", k: "bite", t: 1 })) === "self", "vampire can't bite self");
    ok((await R.A(1, { act: "use", k: "bite", t: 3 })).s === 200, "vampire bites 3");
    ok((await R.A(2, { act: "seer", t: 1 })).s === 200 && (await R.V(2)).priv.peeks[0].w === false, "seer: vampire is not a wolf");
    await R.go("talk"); ok(R.g().alive[1], "wolves can't kill the vampire");
    ok((await R.A(4, { act: "nom", t: 3 })).s === 200 && !R.g().alive[3] && R.g().ph === "talk", "bitten + nominated = dies at once");
    let v = await R.V(4); ok(v.news.some(n => n.k === "vamp" && n.i === 3), "vampire death announced");
  }
  {
    const R = await game(["werewolf", "fanclub", "villager", "villager", "villager"]);
    ok((await R.A(1, { act: "use", k: "recruit", t: 2 })).s === 200, "recruit 2");
    await R.A(0, { act: "wolf", t: [3] });
    let v = await R.go("dawn"); ok(v[2].priv.notes.some(n => n.k === "fan") && v[2].priv.fans.join() === "1,2", "new fan is told");
    await R.go("talk"); await R.A(0, { act: "skip" }); await R.pollAll();
    ok(E(await R.A(1, { act: "use", k: "recruit", t: 2 })) === "fan_already", "no double recruit");
    R.force(st => { st.g.fans[0] = 1; });
    await R.A(1, { act: "use", k: "recruit", t: 4 }); await R.A(0, { act: "wolf", t: [] });
    await R.go("end"); ok(R.g().win.team === "F" && R.g().win.seats.join() === "0,1,2,4", "fan club wins when everyone left is a fan");
  }
  {
    const R = await game(["werewolf", "lonewolf", "villager", "villager", "villager", "villager"]);
    let v = await R.V(0); ok(v.priv.pack.some(p => p.i === 1), "lone wolf hunts with the pack");
    R.force(st => { st.g.alive[0] = false; st.g.alive[4] = false; st.g.alive[5] = false; });
    await R.A(1, { act: "wolf", t: [2] });
    await R.go("end"); ok(R.g().win.team === "LW" && R.g().win.seats.join() === "1", "lone wolf wins with one other left");
  }
  {
    const R = await game(["werewolf", "bully", "seer", "villager", "villager", "villager"]);
    let v = await R.V(1); ok(v.priv.task === "use" && v.priv.bullyN === 1, "bully picks as many targets as wolves");
    ok(E(await R.A(1, { act: "use", k: "bully", t: [0, 2] })) === "bad", "wrong target count");
    ok((await R.A(1, { act: "use", k: "bully", t: [0] })).s === 200, "bully picks the wolf");
    await R.go("talk"); await dayVote(R, 2, 0, 3, [1, 2, 3, 4, 5]);
    await R.go("end"); const g = R.g(); ok(g.win.team === "V" && g.win.seats.includes(1), "bully wins alongside when targets die");
  }
  {
    const R = await game(["werewolf", "copycat", "seer", "villager", "villager", "villager"]);
    ok((await R.A(1, { act: "use", k: "copy", t: 2 })).s === 200, "copycat picks the seer");
    await R.A(0, { act: "wolf", t: [2] });
    let v = await R.go("dawn"); const g = R.g(); ok(g.role[1] === "seer" && v[1].priv.role === "seer" && v[1].priv.notes.some(n => n.k === "copy" && n.r === "seer"), "copycat becomes the seer");
    await R.go("talk"); await R.A(0, { act: "skip" }); await R.pollAll();
    ok((await R.A(1, { act: "seer", t: 0 })).s === 200, "copied seer peeks");
  }
  {
    const R = await game(["werewolf", "sleepwalker", "seer", "villager", "villager", "villager", "villager"]);
    R.force(st => { st.g.sw = { 1: "werewolf" }; });
    let v = await R.V(1); ok(v.priv.role === "sleepwalker" && !pub(v).includes('"werewolf"'), "sleepwalker doesn't know");
    ok((await R.A(2, { act: "seer", t: 1 })).s === 200 && (await R.V(2)).priv.peeks[0].w === true, "seer sees the real role");
    for (let n = 0; n < 2; n++) { await R.go("talk"); await R.A(0, { act: "skip" }); await R.pollAll(); }
    ok(R.g().night === 3 && R.g().role[1] === "werewolf", "sleepwalker wakes on night 3");
    v = await R.V(0); ok(v.priv.pack.some(p => p.i === 1), "joins the pack");
  }
  // ================= ชุดบทเอง: บททั้งหมด เล่นจนจบด้วยบอต =================
  // ================= เกมเต็มด้วยบอต 5 / 8 / 12 / 16 / 20 คน (ชุดบทแนะนำ) =================
  const ALL1 = { werewolf: 2, wolfcub: 1, seer: 1, apprentice: 1, aura: 1, lantern: 1, guardian: 1, witch: 1, archer: 1, sleepless: 1, grandma: 1, hush: 1, charm: 1, truth: 1, rabble: 1, prince: 1, hothead: 1, peace: 1, feverish: 1 };
  const ALL2 = { werewolf: 2, lonewolf: 1, vampire: 1, swamp: 1, fanclub: 1, bully: 1, copycat: 1, sleepwalker: 1, club: 2, cursed: 1, cupid: 1, strongman: 1, ghosthunter: 1, hunter: 2, gloomy: 1, halfwolf: 1, villager: 1 };
  const ALL3 = { werewolf: 3, vampire: 1, swamp: 1, fanclub: 1, copycat: 1, sleepwalker: 1, seer: 1, witch: 1, guardian: 1, prince: 1, hush: 1, grandma: 1, charm: 1 };
  for (const [N, seed, set] of [[5, 11], [8, 22], [12, 33], [16, 44], [20, 55], [12, 66], [16, 77], [9, 88], [20, 101, ALL1], [20, 202, ALL2], [15, 303, ALL3], [20, 404, ALL2], [20, 505, ALL1], [15, 606, ALL3]]) {
    const R = await room(N), rnd = rng(seed), pick = a => a[Math.floor(rnd() * a.length)];
    if (set) ok((await R.act(0, { act: "roles", r: set })).s === 200, N + ": custom set");
    ok((await R.act(0, { act: "start" })).s === 200, N + ": start");
    const g0 = R.g(); ok(g0.role.slice().sort().join() === Object.entries(set || WW.recommend(N)).flatMap(([k, n]) => Array(n).fill(k)).sort().join(), N + ": roles dealt from the set");
    const done = new Set(), seen = { n1: 0, n2: 0, dawn: 0, vote: 0, shoot: 0, lovers: 0, conv: 0, out: 0 };
    let steps = 0;
    while (steps++ < 30000) {
      const st = R.raw(), g = st.g; if (!g || g.ph === "end") break;
      const key = g.ph + ":" + g.night + ":" + g.day + ":" + g.t0, first = !done.has(key); done.add(key);
      const al = g.alive.map((a, i) => a ? i : -1).filter(i => i >= 0), ws = k => wolfSide(g, k), dead = g.alive.findIndex(a => !a);
      if (first) {
        if (g.ph === "role") await R.A(g.seats.findIndex(s => s.pid === st.host), { act: "skip" });
        if (g.ph === "n1") {
          seen.n1++; ok(g.end - g.t0 === CFG.N1, N + ": fixed night step 1");
          const tg = al.filter(i => !ws(i)), wolves = al.filter(ws), split = rnd() < 0.15;
          const choice = []; while (choice.length < g.need && choice.length < tg.length) { const x = pick(tg); if (!choice.includes(x)) choice.push(x); }
          if (g.need) for (const wv of wolves) ok((await R.A(wv, { act: "wolf", t: split && wv === wolves[0] ? [] : choice })).s === 200, N + ": wolf pick");
          if (wolves.length > 1) { const pv = await R.V(wolves[1]); ok(pv.priv.pack.find(p => p.i === wolves[0]).pick.length >= 0, N + ": live pack picks"); }
          for (const i of al) {
            const r = g.role[i];
            if (r === "guardian") { const c = al.filter(x => x !== i && x !== g.guardLast); if (c.length) ok((await R.A(i, { act: "guard", t: pick(c) })).s === 200, N + ": guard"); }
            else if (r === "seer" || (r === "apprentice" && !al.some(x => g.role[x] === "seer"))) ok((await R.A(i, { act: "seer", t: pick(al.filter(x => x !== i)) })).s === 200, N + ": seer");
            else if (r === "cupid" && g.night === 1) { const cp = al.filter(x => g.role[x] !== "fanclub"), a = pick(cp), b = pick(cp.filter(x => x !== a)); ok((await R.A(i, { act: "cupid", t: [a, b] })).s === 200, N + ": cupid"); }
            else if (!ws(i)) {
              const pv = (await R.V(i)).priv;
              const cand = al.filter(x => x !== i && !(pv.use === "recruit" && (pv.fans || []).includes(x)) && !(pv.use === "exile" && x === pv.exLast));
              if (pv.task === "use" && rnd() < 0.85 && (cand.length || ["charm", "rabble"].includes(pv.use)) && (pv.use !== "bully" || cand.length >= pv.bullyN)) {   // พลังรอบ 2–3: ลองเป้าสุ่มจนกว่าจะผ่าน
                let res = null;
                for (let tr = 0; tr < 12 && (!res || res.s !== 200); tr++) {
                  const others = al.filter(x => x !== i && !(pv.use === "recruit" && (pv.fans || []).includes(x)) && !(pv.use === "exile" && x === pv.exLast)), t = pv.use === "bully" ? others.slice().sort(() => rnd() - 0.5).slice(0, pv.bullyN) : pv.use === "rabble" ? undefined : pick(pv.use === "charm" ? al : others);
                  res = await R.A(i, { act: "use", k: pv.use, t });
                }
                ok(res.s === 200, N + ": use " + pv.use + " " + JSON.stringify(res.j));
                seen.use = (seen.use || 0) + 1;
              } else ok((await R.A(i, { act: "tap" })).s === 200, N + ": decoy tap");
            }
          }
          if (dead >= 0) ok(E(await R.A(dead, { act: "tap" })) === "dead" && E(await R.A(dead, { act: "wolf", t: [al[0]] })) === "dead", N + ": dead can't act at night");
          for (const wv of wolves) if (!g.need) ok(E(await R.A(wv, { act: "wolf", t: [] })) === "sick", N + ": sick night");
        }
        if (g.ph === "n2") {
          seen.n2++; ok(g.end - g.t0 === CFG.N2, N + ": fixed night step 2");
          if (g.lovers) seen.lovers++;
          for (const i of al) {
            if (g.role[i] === "witch" && g.potion && rnd() < 0.4) {
              const k = g.vic.length && rnd() < 0.6 ? "heal" : "poison", t = k === "heal" ? g.vic[0] : pick(al.filter(x => x !== i));
              ok((await R.A(i, { act: "witch", k, t })).s === 200, N + ": witch");
            } else ok((await R.A(i, { act: "tap" })).s === 200, N + ": decoy tap 2");
          }
        }
        if (["dawn", "last", "shoot"].includes(g.ph)) {
          if (g.ph === "dawn") seen.dawn++; if (g.ph === "shoot") seen.shoot++;
          for (const h of g.hq) { const c = g.alive.map((a, i) => a ? i : -1).filter(i => i >= 0 && i !== h); ok((await R.A(h, { act: "shoot", t: rnd() < 0.85 && c.length ? pick(c) : -1 })).s === 200, N + ": hunter shot"); }
        }
        if (g.ph === "talk" && al.filter(x => x !== g.hush && x !== g.exile).length > 1) {
          const free = al.filter(x => x !== g.hush && x !== g.exile), by = pick(free), t = pick(al.filter(x => x !== by && x !== g.exile));
          if (rnd() < 0.08) await R.A(g.seats.findIndex(s => s.pid === st.host) >= 0 ? g.seats.findIndex(s => s.pid === st.host) : 0, { act: "skip" });
          else { const rr = await R.A(by, { act: "nom", t }); ok(rr.s === 200 || (rr.j.error === "closed" && R.g().ph !== "talk"), N + ": nominate " + JSON.stringify(rr.j) + " ph=" + R.g().ph + " by=" + g.role[by] + " t=" + g.role[t]); }
        }
        if (g.ph === "second" && rnd() < 0.8) { const c = al.filter(x => x !== g.nom.by && x !== g.nom.t && x !== g.hush && x !== g.exile); if (c.length) ok((await R.A(pick(c), { act: "second" })).s === 200, N + ": second"); }
        if (g.ph === "def" && rnd() < 0.7) ok((await R.A(g.nom.t, { act: "done" })).s === 200, N + ": defense done");
        if (g.ph === "vote") {
          seen.vote++;
          for (const i of al) {
            if (i === g.hush || i === g.exile) { ok(E(await R.A(i, { act: "vote", y: false })) === (i === g.hush ? "hushed" : "exiled"), N + ": muted can't vote"); continue; }
            let y = i !== g.nom.t && rnd() < (ws(g.nom.t) ? 0.75 : 0.55);
            if (g.role[i] === "peace") y = false; if (g.role[i] === "hothead" && i !== g.nom.t) y = true;
            if (rnd() < 0.9) ok((await R.A(i, { act: "vote", y })).s === 200, N + ": vote");
          }
          if (dead >= 0) ok(E(await R.A(dead, { act: "vote", y: true })) === "dead" && E(await R.A(dead, { act: "nom", t: al[0] })) === "dead", N + ": dead can't vote");
        }
        if (g.ph === "vres" && g.vr.out >= 0) seen.out++;
      }
      // บางคนโพลทุกวินาที (เหมือนจอที่เปิดอยู่) · ทุกคนโพลทุก 4 วิ (ตรวจข้อมูลลับทุกจอ)
      if (steps % 4 === 0 || first) await R.pollAll(); else await R.st(0);
      R.w.t += 1000;
    }
    const g = R.g(); ok(g.ph === "end", N + ": game ends (" + steps + " steps)");
    const v = await R.pollAll(), rv = v[0].reveal, A = g.alive.map((a, i) => a ? i : -1).filter(i => i >= 0), W = A.filter(i => wolfSide(g, i));
    const t = g.win.team;
    ok(["V", "W", "S", "L", "F", "SW", "LW", "VP"].includes(t) && rv.win.team === t && rv.roles.join() === g.role.join(), N + ": end reveals all roles + winner");
    if (t === "F") ok(A.every(i => g.fans[i] || g.role[i] === "fanclub"), N + ": fan win means all alive are fans");
    if (t === "SW") ok(A.length === 1 && g.role[A[0]] === "swamp", N + ": swamp beast alone");
    if (t === "LW") ok(A.some(i => g.role[i] === "lonewolf") && A.length <= 2, N + ": lone wolf last");
    if (t === "VP") { const vp = A.filter(i => g.role[i] === "vampire").length; ok(vp && vp >= A.length - vp, N + ": vampire parity"); }
    if (t === "V") ok(!W.length && !A.some(i => ["swamp", "vampire"].includes(g.role[i])), N + ": village win means no wolves or killers alive");
    if (t === "W") ok(W.length >= A.length - W.length, N + ": wolf win means parity");
    if (t === "L") ok(A.length === 2 && A.join() === g.lovers.join(), N + ": lovers win as last two");
    if (t === "S") ok(g.role[g.win.seats[0]] === "gloomy" && g.log[g.log.length - 1].noms.some(x => x.out === g.win.seats[0]), N + ": gloomy voted out");
    ok(rv.log.filter(e => e.k === "n").length === g.night && rv.log.every(e => e.k !== "n" || e.wolf), N + ": timeline has every night with wolf picks");
    ok(v.every(x => x.reveal && x.ph === "end"), N + ": everyone sees the end screen");
    // เล่นอีกตาในห้องเดิม
    const host = g.seats.findIndex(s => s.pid === R.raw().host);
    ok((await R.A(host, { act: "lobby" })).s === 200, N + ": play again → lobby");
    const lv = await R.pollAll(); ok(lv[0].ph === "lobby" && lv[0].players.length === N, N + ": same room, same players");
    ok((await R.A(host, { act: "start" })).s === 200 && R.g().ph === "role", N + ": new game starts");
    console.log(`N=${N} seed=${seed}: ${t} wins after ${g.night} nights / ${g.day} days · ` + JSON.stringify(seen));
  }
  console.log("✅ ผ่าน", pass, "ข้อ · ตรวจข้อมูลลับในมุมมองผู้เล่น", scans, "ครั้ง");
})().catch(e => { console.error("❌", e); process.exit(1); });
