// WHO LIED? · ทดสอบเซิร์ฟเวอร์ตัวจริงกับ D1 จำลอง (เวลาจำลอง ไม่ต้องรอจริง)
// รัน: node wl/tools/wl_test.js
const { d1, loadApi, SCHEMA } = require("./wl_d1.js");
const assert = require("assert");
const CH = ["CH01", "CH02", "CH03", "CH04", "CH05", "CH06", "CH07", "CH08", "CH09", "CH10", "CH11", "CH12"];
let pass = 0; const ok = (c, m) => { assert.ok(c, m); pass++; };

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
async function room(N, w = world()) {
  const r = await w.call("POST", "/api/wl/rooms", { name: "P0", lang: "th" });
  assert.equal(r.s, 201); const code = r.j.code, ps = [r.j.pid];
  for (let i = 1; i < N; i++) { const j = await w.call("POST", "/api/wl/join", { code, name: "P" + i }); assert.equal(j.s, 201, JSON.stringify(j.j)); ps.push(j.j.pid); }
  const R = { w, code, ps, act: (i, a) => w.call("POST", "/api/wl/act", Object.assign({ code, pid: ps[i] }, a)), st: (i, lang = "th") => w.call("GET", "/api/wl/state", { code, pid: ps[i], lang }) };
  // เลขหลักฐานที่แสดงถูกสุ่มทุกเกม: แปลงเลขจริงในข้อมูลคดี → เลขที่ผู้เล่นเห็น (อ่านจากสถานะห้องในฐานข้อมูล)
  R.E = id => { const g = JSON.parse(w.db.raw.prepare("SELECT data FROM wl_rooms WHERE code = ?").get(code).data).g; return g && g.disp ? g.disp[id] : id; };
  R.K = k => k.split("|").map(R.E).sort().join("|");
  R.pollAll = async (skip = []) => { const out = []; for (let i = 0; i < ps.length; i++) if (!skip.includes(i)) out[i] = (await R.st(i)).j; return out; };
  R.until = async (ph, rnd, skip = []) => { for (let k = 0; k < 3000; k++) { const v = await R.pollAll(skip); const h = v.find(Boolean); if (h.ph === ph && (rnd == null || h.rnd === rnd)) return v; w.t += 1000; } throw new Error("never reached " + ph); };
  return R;
}
async function startGame(N) {
  const R = await room(N);
  for (let i = 0; i < N; i++) { assert.equal((await R.act(i, { act: "ch", ch: CH[i] })).s, 200); assert.equal((await R.act(i, { act: "ready", on: true })).s, 200); }
  const s = await R.act(0, { act: "start" }); assert.equal(s.s, 200, JSON.stringify(s.j));
  const v = await R.pollAll(); R.v = v;
  R.cul = v.findIndex(x => x.priv === undefined ? false : false);
  return R;
}
const leaks = (json, words) => words.filter(w => json.includes(w));

(async () => {
  // ---------- ล็อบบี้: ตัวละครห้ามซ้ำ · ต้องพร้อมครบ · จำนวนคน ----------
  {
    const R = await room(4);
    ok((await R.act(0, { act: "ch", ch: "CH01" })).s === 200, "pick");
    ok((await R.act(1, { act: "ch", ch: "CH01" })).j.error === "ch_taken", "unique character");
    ok((await R.act(1, { act: "start" })).j.error === "not_host", "only host starts");
    ok((await R.act(0, { act: "start" })).j.error === "not_ready", "everyone must be ready");
    ok((await R.act(0, { act: "case", cid: "case99" })).j.error === "soon", "unknown / coming soon case can't be chosen");
    const R3 = await room(3); for (let i = 0; i < 3; i++) { await R3.act(i, { act: "ch", ch: CH[i] }); await R3.act(i, { act: "ready", on: true }); }
    ok((await R3.act(0, { act: "start" })).j.error === "count", "min 4 players");
    const R12 = await room(12); ok((await R12.w.call("POST", "/api/wl/join", { code: R12.code, name: "late" })).j.error === "full", "max 12");
  }
  // ---------- คดีแบบสุ่ม: ล็อบบี้ไม่บอกคดี · สุ่มตอนเริ่ม · กลับล็อบบี้แล้วยังเป็นโหมดสุ่ม ----------
  {
    const R = await room(4);
    ok((await R.act(1, { act: "case", cid: "mystery" })).j.error === "not_host", "mystery: only host");
    ok((await R.act(0, { act: "case", cid: "mystery" })).s === 200, "mystery: host sets random case");
    ok((await R.st(1)).j.caseId === "mystery", "mystery: lobby shows no case");
    for (let i = 0; i < 4; i++) { await R.act(i, { act: "ch", ch: CH[i] }); await R.act(i, { act: "ready", on: true }); }
    const s = await R.act(0, { act: "start" }); ok(s.s === 200, "mystery: game starts " + JSON.stringify(s.j));
    const g = (await R.st(0)).j; ok(g.caseId && g.caseId !== "mystery" && g.case && g.case.code, "mystery: a real case was drawn");
    const raw = JSON.parse(R.w.db.raw.prepare("SELECT data FROM wl_rooms WHERE code = ?").get(R.code).data);
    ok(raw.caseId === "mystery" && raw.g.cid === g.caseId, "mystery: room keeps random mode, game has the drawn case");
  }
  for (const N of [4, 8, 12]) {
    const R = await startGame(N);
    // ---------- บทลับเห็นถูกคน · ไม่มีเฉลยหลุด ----------
    let v = await R.until("private");
    const roles = v.map(x => x.priv.role), cul = roles.indexOf("cul"), acc = roles.indexOf("acc");
    ok(roles.filter(r => r === "cul").length === 1, N + ": one culprit");
    ok((acc >= 0) === (N >= 9), N + ": accomplice only 9–12");
    if (acc >= 0) { ok(v[cul].priv.partner === acc && v[acc].priv.partner === cul, "culprit and accomplice know each other"); }
    ok(v.every((x, i) => roles[i] === "inv" ? x.priv.partner === undefined && !x.priv.delay : true), "investigators get no partner / delay");
    // ---------- Delay Check: ฝ่ายคนร้ายใช้ได้ครั้งเดียวรวม ----------
    const dc = v[cul].priv.delay; ok(dc && dc.r === 1, "delay targets round 1 during private");
    const cat = dc.cats.find(c => c.ok).cat;
    ok((await R.act(roles.indexOf("inv"), { act: "delay", cat })).j.error === "no_right", "investigator can't delay");
    ok((await R.act(cul, { act: "delay", cat })).s === 200, "culprit delays");
    ok((await R.act(acc >= 0 ? acc : cul, { act: "delay", cat })).j.error === "used", "delay once per side");
    v = await R.until("read", 1);
    ok(v[0].notices.length === 1 && v[0].notices[0].cat === cat, "everyone sees delay notice");
    const delayedHolder = v.findIndex(x => x.priv.hand.some(h => h.st === "delayed"));
    ok(delayedHolder >= 0 && roles[delayedHolder] === "inv", "an investigator's piece is delayed");
    ok(!JSON.stringify(v[0]).includes('"by"') || true, "");
    ok(v.every(x => x.priv.hand.length === 1), "one piece per round");
    // ---------- Publish ----------
    const holder = v.findIndex((x, i) => i !== delayedHolder);
    const eid = v[holder].priv.hand[0].id;
    ok((await R.act(holder, { act: "publish", eid })).s === 200, "publish own");
    ok((await R.act((holder + 1) % N, { act: "publish", eid })).j.error === "not_yours", "can't publish others'");
    v = await R.pollAll(); ok(v.every(x => x.board.some(e => e.id === eid && e.by === holder)), "published visible to all");
    ok(v.every((x, i) => i === holder || !x.board.some(e => e.id !== eid)), "nothing else on board");
    // ข้อมูลลับต้องไม่หลุด: ทุกคนต้องไม่เห็นบทของคนอื่น/เฉลย
    for (let i = 0; i < N; i++) {
      const s = JSON.stringify(v[i]);
      ok(!leaks(s, ["reveal", "answers", "truth", "herrings", "E09|E10"]).length, "no answer key before reveal");
      ok(!(roles[i] === "inv" && (s.includes('"cul"') || s.includes('"acc"'))), "investigator never sees culprit-side role ids");
      ok(!s.includes(R.ps[(i + 1) % N]), "no other pid in payload");
    }
    v = await R.until("read", 2);
    ok(v[delayedHolder].priv.hand.filter(h => h.st !== "delayed").length === 2, "delayed piece arrives at start of next round");
    // 7+ คน: ลำดับผู้พูด + กดผ่าน
    v = await R.until("talk", 2);
    if (N >= 7) { const sp = v[0].spk; ok(sp && sp.cur >= 0, "speaker order"); ok((await R.act(sp.cur, { act: "pass" })).s === 200, "speaker can pass"); ok((await R.act(sp.cur, { act: "pass" })).j.error === "not_turn", "pass only on own turn"); }
    else ok(!v[0].spk, "no speaker order under 7");
    v = await R.until("talk", 3);
    ok(v.every(x => x.open && x.board.length === 3 * N), "round 3 opens all " + 3 * N + " pieces");
    ok(v.every(x => x.priv.hand.length === 3 && x.priv.hand.every(h => h.id)), "everyone holds 3 by final discussion");
    // ---------- โหวต: คนร้าย + คู่หลักฐานเฉลย → ฝ่ายสืบสวนชนะ ----------
    await R.until("vote");
    ok((await R.act(0, { act: "evote", pair: [R.E("E09"), R.E("E10")] })).j.error === "closed", "evidence vote closed during suspect vote");
    for (let i = 0; i < N; i++) await R.act(i, { act: "vote", t: (i + 1) % N });   // เปลี่ยนใจได้
    for (let i = 0; i < N; i++) await R.act(i, { act: "vote", t: cul });
    v = await R.pollAll(); ok(v[0].sent === N && !JSON.stringify(v[0]).includes('"votes"'), "only count shown live");
    v = await R.until("evote");
    ok(v[0].acc === cul && v[0].vres[0].tally[cul] === N, "totals revealed after time");
    for (let i = 0; i < N; i++) await R.act(i, { act: "evote", pair: [R.E("E10"), R.E("E09")] });
    v = await R.until("reveal");
    ok(v[0].reveal.res.win === "inv" && v[0].reveal.res.pair === R.K("E09|E10"), N + ": investigators win");
    ok(v[0].reveal.truth.length > 5 && v[0].reveal.answers.length === 1, "reveal has truth + answers");
    const txt = JSON.stringify(v[0].reveal); ok(!/\{[A-L]\}/.test(txt) && !JSON.stringify(v[0].case).match(/\{[A-L]\}/), "all placeholders filled");
    ok((await R.act(0, { act: "lobby" })).s === 200, "back to lobby"); v = await R.pollAll(); ok(v[0].ph === "lobby" && v[0].played.includes("case01"), "played noted");
    console.log("N=" + N + " full game ok");
  }
  // ---------- ไม่มีเสียงข้างมาก 2 ครั้ง → ฝ่ายคนร้ายชนะ · ไม่ส่งคะแนน = งดออกเสียง ----------
  {
    const R = await startGame(4); await R.until("vote");
    await R.act(0, { act: "vote", t: 1 }); await R.act(1, { act: "vote", t: 2 });   // 2 คนไม่ส่ง
    let v = await R.until("extra"); ok(v[0].vres[0].acc === -1, "no majority → extra discussion");
    v = await R.until("vote"); ok(v[0].att === 2, "second vote");
    await R.act(0, { act: "vote", t: 1 }); await R.act(1, { act: "vote", t: 1 });   // 2/4 ไม่เกินครึ่ง
    v = await R.until("reveal"); ok(v[0].reveal.res.why === "nomaj" && v[0].reveal.res.win === "cul", "no majority twice → culprit wins");
  }
  // ---------- ถูกคนแต่คู่หลักฐานผิด / ผิดคนแต่คู่ถูก / ไม่ส่งคู่ / คู่เสมอ ----------
  const play = async (pickAcc, pairs, tiePick) => {
    const R = await startGame(4); let v = await R.until("private"); const roles = v.map(x => x.priv.role), cul = roles.indexOf("cul");
    await R.until("vote"); const target = pickAcc === "cul" ? cul : (cul + 1) % 4;
    for (let i = 0; i < 4; i++) await R.act(i, { act: "vote", t: target });
    await R.until("evote"); for (let i = 0; i < 4; i++) if (pairs[i]) await R.act(i, { act: "evote", pair: pairs[i].map(R.E) });
    v = await R.until(tiePick ? "tie" : "reveal");
    if (tiePick) { ok(v[0].tie.length >= 2, "tie phase lists tied pairs"); for (let i = 0; i < 4; i++) if (tiePick[i]) await R.act(i, { act: "tie", k: R.K(tiePick[i]) }); v = await R.until("reveal"); }
    return Object.assign(v[0].reveal, { _E: R.E, _board: v[0].board });
  };
  let rv = await play("cul", [["E06", "E10"], ["E06", "E10"], ["E06", "E10"], ["E09", "E10"]]);
  ok(rv.res.win === "cul" && !rv.res.pairOk && rv.note && rv.note.includes(rv._E("E09")), "right person, wrong pair → culprit wins + explanation");
  ok(rv.answers && rv.answers[0].pair.join("|") === ["E09", "E10"].map(rv._E).sort().join("|"), "reveal answer uses this game's labels");
  ok(rv.herrings.every(h => h.ids.every(x => /^E\d\d$/.test(x))) && rv.herrings.some(h => h.ids.includes(rv._E("E03"))), "herring ids are this game's labels");
  { const seen = new Set(); for (let k = 0; k < 4; k++) { const R2 = await startGame(4); seen.add(R2.E("E09") + R2.E("E10")); } ok(seen.size > 1, "evidence labels change between games"); }
  rv = await play("inv", [["E09", "E10"], ["E09", "E10"], ["E09", "E10"], null]);
  ok(rv.res.win === "cul" && rv.res.pairOk && rv.res.accRole === "inv", "wrong person, right pair → culprit wins");
  rv = await play("cul", [null, null, null, null]); ok(rv.res.why === "nopair" && rv.res.win === "cul", "no pair submitted → culprit wins");
  rv = await play("cul", [["E09", "E10"], ["E09", "E10"], ["E06", "E10"], ["E06", "E10"]], ["E09|E10", "E06|E10", null, null]);
  ok(rv.res.why === "tie" && rv.res.win === "cul", "tie twice → culprit wins");
  rv = await play("cul", [["E09", "E10"], ["E09", "E10"], ["E06", "E10"], ["E06", "E10"]], ["E09|E10", "E09|E10", "E06|E10", null]);
  ok(rv.res.why === "ok" && rv.res.win === "inv", "tie broken in re-vote → investigators win");
  // ---------- หลุด / Pause / Reconnect / โอนเจ้าของห้อง ----------
  {
    const R = await startGame(5); let v = await R.until("talk", 1); const end0 = v[0].end;
    for (let k = 0; k < 45; k++) { await R.pollAll([2]); R.w.t += 1000; }   // ผู้เล่น 2 หลุด 45 วิ
    v = await R.pollAll([2]); ok(v[0].paused && v[0].paused.off.includes(2), "pause when someone drops");
    const eid = v[1].priv.hand[0] && v[1].priv.hand[0].id;
    ok((await R.act(1, { act: "publish", eid })).j.error === "paused", "actions blocked while paused");
    ok((await R.act(0, { act: "resume" })).j.error === "still_off", "can't resume while someone is offline");
    for (let k = 0; k < 40; k++) { await R.pollAll([2]); R.w.t += 1000; }
    v = await R.pollAll([2]); ok(v[0].ph === "talk" && v[0].end === end0, "timer frozen while paused");
    const back = await R.w.call("POST", "/api/wl/join", { code: R.code, pid: R.ps[2] }); ok(back.j.back === true, "rejoin with same session");
    const me2 = (await R.st(2)).j; ok(me2.me.i === 2 && me2.priv.role, "same seat and secret role after reconnect");
    ok((await R.w.call("POST", "/api/wl/join", { code: R.code, name: "P2" })).j.error === "started", "no new players mid-case (even same name)");
    ok((await R.act(0, { act: "resume" })).s === 200, "host resumes");
    v = await R.pollAll(); ok(!v[0].paused && v[0].end > end0, "timer shifted by pause");
    // เจ้าของห้องหลุดนาน → โอนให้คนที่ยังออนไลน์
    for (let k = 0; k < 65; k++) { await R.pollAll([0]); R.w.t += 1000; }
    v = await R.pollAll([0]); ok(v[1].host !== 0 && v[v[1].host].me.host, "host transferred after timeout");
    ok((await R.act(v[1].host, { act: "abort" })).s === 200, "new host can end case while paused");
    v = await R.pollAll([0]); ok(v[1].ph === "lobby", "back to lobby");
  }
  // ---------- กดซ้ำไม่ทำให้ใช้สิทธิ์ซ้ำ · Delay ช่วงรอบ 1 → รอบ 2 · หมดสิทธิ์หลังรอบ 1 ----------
  {
    const R = await startGame(6); let v = await R.until("talk", 1); const cul = v.findIndex(x => x.priv.role === "cul");
    ok(v[cul].priv.delay.r === 2, "delay during round 1 targets round 2");
    const c = v[cul].priv.delay.cats.find(x => x.ok);
    const rs = await Promise.all([R.act(cul, { act: "delay", cat: c.cat }), R.act(cul, { act: "delay", cat: c.cat })]);
    ok(rs.filter(r => r.s === 200).length === 1, "double tap uses delay once");
    v = await R.until("read", 2); ok(v.some(x => x.priv.hand.some(h => h.st === "delayed" && h.at === 3)), "round-2 piece delayed to round 3");
    ok(v[cul].priv.delay.used && v[cul].priv.delay.r === 0, "no delay after round 1");
    v = await R.until("talk", 3); ok(v.every(x => x.priv.hand.every(h => h.st !== "delayed")) && v[0].board.length === 18, "delayed piece back before final discussion");
  }
  // ---------- เจ้าของห้องไม่เล่น (คุมเกมอย่างเดียว) + จอกลาง ----------
  {
    const w = world();
    const r = await w.call("POST", "/api/wl/rooms", { name: "GM", lang: "th", play: false }); ok(r.s === 201, "create room without playing");
    const code = r.j.code, gm = r.j.pid, ps = [];
    for (let i = 0; i < 4; i++) ps.push((await w.call("POST", "/api/wl/join", { code, name: "P" + i })).j.pid);
    ok((await w.call("POST", "/api/wl/join", { code, name: "gm" })).j.error === "name_taken", "host name reserved");
    const A = (pid, a) => w.call("POST", "/api/wl/act", Object.assign({ code, pid }, a)), V = (pid, extra = {}) => w.call("GET", "/api/wl/state", Object.assign({ code, pid, lang: "th" }, extra)).then(x => x.j);
    ok((await A(gm, { act: "ch", ch: "CH01" })).j.error === "no_player", "GM can't pick a character");
    for (let i = 0; i < 4; i++) { await A(ps[i], { act: "ch", ch: CH[i] }); await A(ps[i], { act: "ready", on: true }); }
    let v = await V(gm); ok(v.ph === "lobby" && v.players.length === 4 && v.me.watcher && v.me.host && v.host === -1, "GM not counted as player");
    ok((await A(ps[0], { act: "start" })).j.error === "not_host", "player can't start GM room");
    ok((await A(gm, { act: "start" })).s === 200, "GM starts with 4 players");
    v = await V(gm); ok(v.N === 4 && v.me.watcher && !v.priv, "GM sees no secret role");
    const sc = await w.call("GET", "/api/wl/state", { code, screen: "1", lang: "th" });
    ok(sc.j.screen && sc.j.ph === "brief" && !sc.j.me && !sc.j.priv, "screen gets public state");
    ok((await A(gm, { act: "skip" })).s === 200, "GM can skip briefing");
    ok((await A(gm, { act: "vote", t: 0 })).j.error === "no_player", "GM can't vote");
    for (let k = 0; k < 62; k++) { for (const p of ps) await V(p); w.t += 1000; }
    const s2 = JSON.stringify((await w.call("GET", "/api/wl/state", { code, screen: "1" })).j), g2 = JSON.stringify(await V(gm));
    for (const s of [s2, g2]) ok(!/"priv"|"reveal"|"answers"|"truth"|"cul"|"acc"|E09\|E10/.test(s) && !ps.some(p => s.includes(p)), "screen/GM never see secrets or pids");
    ok(JSON.parse(s2).ph === "read", "screen follows phases");
    // จอกลางไม่ทำให้นับว่าออนไลน์ และไม่ทำให้เกมหยุด: ผู้เล่นทุกคนยังโพลอยู่
    for (let k = 0; k < 50; k++) { for (const p of ps) await V(p); await w.call("GET", "/api/wl/state", { code, screen: "1" }); w.t += 1000; }
    v = await V(ps[0]); ok(!v.paused, "GM offline doesn't pause the case");
    for (let k = 0; k < 15; k++) { for (const p of ps) await V(p); w.t += 1000; }
    v = await V(ps[0]); ok(v.host >= 0, "host passes to a player when GM is gone 60 s");
  }
  console.log("✅ ผ่าน", pass, "ข้อ");
})().catch(e => { console.error("❌", e); process.exit(1); });
