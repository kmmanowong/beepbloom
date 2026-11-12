// ===================== NINJA QUIZ (/api/nj/*) =====================
// ใช้ตาราง sessions (kind='nj') / rooms (data.game='nj') เดิม + ตาราง nj_daily / nj_scores ของเกมนี้เอง (สร้างใน init หลัก)
// คลังคำถามฝังเป็นสตริง JSON แล้วแปลงตอนเรียกใช้ครั้งแรก (ไม่เพิ่มเวลาเริ่มเวิร์กเกอร์ของเกมอื่น)
const NJRAW = __NJDATA__;
let NJ = null, NJVER = null;
const NJ_DAILY_PER_IP = 3, NJ_KEEP_DAYS = 15, NJ_MODES = ["path", "practice", "rush", "survive", "review"];
function njInit() { if (!NJ) { const d = JSON.parse(NJRAW); NJVER = d.ver; NJ = makeNJCore(d); } return NJ; }
async function njLoad(db, sid) {
  if (!/^[a-f0-9]{32}$/.test(String(sid || ""))) return null;
  const s = await db.prepare("SELECT sid, kind, code, pid, name, data, rev, done, created FROM sessions WHERE sid = ?1 AND kind = 'nj'").bind(sid).first();
  if (!s || Date.now() - s.created > SESS_TTL) return null;
  return s;
}
function njHist(body) {
  if (body.ver !== NJVER) return { bits: null, hist: null };
  const seen = typeof body.seen === "string" ? body.seen : "", wrong = typeof body.wrong === "string" ? body.wrong : "";
  return { bits: { seen, wrong }, hist: { seen: NJ.bitsToSet(seen), wrong: NJ.bitsToSet(wrong) } };
}
const njAhead = (tbl, where) => `SELECT COUNT(*) AS n FROM ${tbl} WHERE ${where} AND (flag < ?3 OR (flag = ?3 AND (score > ?4 OR (score = ?4 AND ms < ?5) OR (score = ?4 AND ms = ?5 AND at < ?6))))`;
const njLabel = st => st.mode + (st.mode === "path" ? ":" + st.arc : st.f && st.f.cat >= 0 ? ":" + NJ.CATS[st.f.cat] : "");
async function njFinalize(db, s, st, now) {
  const fin = NJ.final(st);
  if (st.mode === "daily" && st.official) {
    await db.prepare("INSERT OR IGNORE INTO nj_daily (day, pid, eid, iph, name, score, ok, n, hints, ms, flag, at, uid) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13)")
      .bind(st.day, s.pid, hex(8), st.iph || "", s.name || "", fin.score, fin.ok, fin.n, fin.hints, fin.ms, fin.flag ? 1 : 0, now, st.uid || null).run();
    const me = await db.prepare("SELECT score, ms, at, flag FROM nj_daily WHERE day = ?1 AND pid = ?2").bind(st.day, s.pid).first();
    const ahead = await db.prepare(njAhead("nj_daily", "day = ?1 AND ?2 = ?2")).bind(st.day, 0, me.flag, me.score, me.ms, me.at).first();
    const total = (await db.prepare("SELECT COUNT(*) AS n FROM nj_daily WHERE day = ?1").bind(st.day).first()).n;
    fin.official = true; fin.rank = ahead.n + 1; fin.total = total;
    fin.better = total >= 10 ? Math.round(100 * (total - fin.rank) / total) : null;
  } else if (st.mode === "daily") fin.official = false;
  if (st.mode === "room") {
    await db.prepare("INSERT OR IGNORE INTO nj_scores (code, pid, eid, name, score, ok, n, hints, ms, flag, at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)")
      .bind(s.code, s.pid, hex(8), s.name, fin.score, fin.ok, fin.n, fin.hints, fin.ms, fin.flag ? 1 : 0, now).run();
    const me = await db.prepare("SELECT score, ms, at, flag FROM nj_scores WHERE code = ?1 AND pid = ?2").bind(s.code, s.pid).first();
    const ahead = await db.prepare(njAhead("nj_scores", "code = ?1 AND ?2 = ?2")).bind(s.code, 0, me.flag, me.score, me.ms, me.at).first();
    const total = (await db.prepare("SELECT COUNT(*) AS n FROM nj_scores WHERE code = ?1").bind(s.code).first()).n;
    fin.rank = ahead.n + 1; fin.total = total;
  }
  await recordRun(db, st.uid, "nj", st.mode, st.mode === "room" ? "room:" + s.code : njLabel(st), fin.score, fin.ok, fin.n, fin.bestStreak, st.mode === "daily" && !!st.official, now);
  return fin;
}
const njRoomPub = (r, players, top) => ({ code: r.code, host: r.host, n: r.qs.length, f: r.f, label: r.label || null, created: r.created, expires: r.expires, players, top, ver: r.ver });
const njBadName = name => !name || badText(name);
function njF(body) {   // ตัวกรองจากผู้เล่น (ค่าที่ไม่ถูกต้องถูกแทนด้วยค่าเริ่มต้นในแกนเกม)
  const f = body && typeof body.f === "object" && body.f ? body.f : {};
  return NJ.normF({ cp: f.cp, md: f.md, cat: f.cat, d: f.d });
}

async function njApi(req, db, url, body, now, iph, acct, nick) {
  njInit();
  const p = url.pathname.replace(/\/+$/, "");
  if (p === "/api/nj/daily" && req.method === "GET") {
    const day = dayKey(now), r = await db.prepare("SELECT COUNT(*) AS n FROM nj_daily WHERE day = ?1").bind(day).first();
    return J({ day, n: NJ.CFG.N, players: r ? r.n : 0, ver: NJVER });
  }
  if (p === "/api/nj/board" && req.method === "GET") {
    const type = url.searchParams.get("type") === "week" ? "week" : "today";
    const pid = /^[a-f0-9]{24}$/.test(url.searchParams.get("pid") || "") ? url.searchParams.get("pid") : null;
    const lim = Math.max(3, Math.min(50, parseInt(url.searchParams.get("limit") || "50", 10) || 50));
    if (type === "today") {
      const day = dayKey(now);
      const rs = await db.prepare("SELECT pid, uid, name, score, ok, n, hints, flag FROM nj_daily WHERE day = ?1 ORDER BY flag ASC, score DESC, ms ASC, at ASC LIMIT ?2").bind(day, lim).all();
      const total = (await db.prepare("SELECT COUNT(*) AS n FROM nj_daily WHERE day = ?1").bind(day).first()).n;
      let me = null; const mine = pid && await db.prepare("SELECT score, ms, at, flag FROM nj_daily WHERE day = ?1 AND pid = ?2").bind(day, pid).first();
      if (mine) { const a = await db.prepare(njAhead("nj_daily", "day = ?1 AND ?2 = ?2")).bind(day, 0, mine.flag, mine.score, mine.ms, mine.at).first(); me = { rank: a.n + 1, score: mine.score }; }
      return J({ type, day, total, me, list: (rs.results || []).map(r => ({ name: r.name, score: r.score, ok: r.ok, n: r.n, hints: r.hints, flag: !!r.flag, me: (!!pid && r.pid === pid) || (!!acct && r.uid === acct.uid) })) });
    }
    const [from, to] = weekRange(now);
    const rs = await db.prepare("SELECT pid, name, SUM(score) AS score, COUNT(*) AS days FROM nj_daily WHERE day >= ?1 AND day <= ?2 AND flag = 0 GROUP BY pid ORDER BY score DESC LIMIT ?3").bind(from, to, lim).all();
    const total = (await db.prepare("SELECT COUNT(DISTINCT pid) AS n FROM nj_daily WHERE day >= ?1 AND day <= ?2 AND flag = 0").bind(from, to).first()).n;
    let me = null; if (pid) { const m = await db.prepare("SELECT SUM(score) AS s FROM nj_daily WHERE day >= ?1 AND day <= ?2 AND flag = 0 AND pid = ?3").bind(from, to, pid).first();
      if (m && m.s != null) { const a = await db.prepare("SELECT COUNT(*) AS n FROM (SELECT pid, SUM(score) AS s FROM nj_daily WHERE day >= ?1 AND day <= ?2 AND flag = 0 GROUP BY pid) WHERE s > ?3").bind(from, to, m.s).first(); me = { rank: a.n + 1, score: m.s }; } }
    return J({ type, from, to, total, me, list: (rs.results || []).map(r => ({ name: r.name, score: r.score, days: r.days, me: !!pid && r.pid === pid })) });
  }
  if (p === "/api/nj/start" && req.method === "POST") {
    const pid = String(body.pid || ""); if (!/^[a-f0-9]{24}$/.test(pid)) return E("bad");
    if (typeof body.ver === "string" && body.ver !== NJVER) return E("stale", 409);
    const mode = String(body.mode || "");
    const name = nick ? nick.nickname : clean(body.name), uid = acct ? acct.uid : null;
    if (mode === "room") {
      if (await limited(db, iph, "njrs", 60)) return E("rate", 429);
      const code = String(body.code || "").toUpperCase(), room = await getRoom(db, code, now, "nj");
      if (!room) return E("not_found", 404);
      if (room.ver !== NJVER) return E("stale", 409);
      if (await db.prepare("SELECT 1 FROM nj_scores WHERE code = ?1 AND pid = ?2").bind(code, pid).first()) return E("played", 409);
      if (njBadName(name)) return E("name_bad");
      const open = await db.prepare("SELECT sid, data FROM sessions WHERE kind = 'nj' AND code = ?1 AND pid = ?2 AND done = 0").bind(code, pid).first();
      if (open) { const st = JSON.parse(open.data); return J({ sid: open.sid, resume: true, mode: "room", n: st.qs.length, k: st.k, answered: st.answered, score: st.score }); }
      const taken = await db.prepare("SELECT 1 FROM nj_scores WHERE code = ?1 AND pid != ?2 AND lower(name) = ?3 UNION SELECT 1 FROM sessions WHERE kind = 'nj' AND code = ?1 AND pid != ?2 AND lower(name) = ?3 LIMIT 1").bind(code, pid, name.toLowerCase()).first();
      if (taken) return E("name_taken", 409);
      const cnt = await db.prepare("SELECT COUNT(DISTINCT pid) AS n FROM sessions WHERE kind = 'nj' AND code = ?1").bind(code).first();
      if (cnt && cnt.n >= MAX_PLAYERS) return E("full", 409);
      const st = NJ.newState({ mode: "room", qs: room.qs, f: room.f, seed: rnd32() }); st.uid = uid;
      const sid = hex(16);
      await db.prepare("INSERT INTO sessions (sid, kind, code, pid, iph, name, data, created) VALUES (?1, 'nj', ?2, ?3, ?4, ?5, ?6, ?7)").bind(sid, code, pid, iph, name, JSON.stringify(st), now).run();
      return J({ sid, mode: "room", n: st.qs.length }, 201);
    }
    if (await limited(db, iph, "njs", 240)) return E("rate", 429);
    let st; const day = dayKey(now);
    if (mode === "daily") {
      if (njBadName(name)) return E("name_bad");
      const open = await db.prepare("SELECT sid, data FROM sessions WHERE kind = 'nj' AND code = ?1 AND pid = ?2 AND done = 0 ORDER BY created DESC LIMIT 1").bind("d" + day, pid).first();
      if (open) { const o = JSON.parse(open.data); return J({ sid: open.sid, resume: true, mode: "daily", day, n: o.qs.length, official: !!o.official, k: o.k, answered: o.answered, score: o.score }); }
      const played = await db.prepare("SELECT score FROM nj_daily WHERE day = ?1 AND (pid = ?2 OR (uid IS NOT NULL AND uid = ?3))").bind(day, pid, uid || "-").first();
      const ipc = played ? null : await db.prepare("SELECT COUNT(*) AS n FROM nj_daily WHERE day = ?1 AND iph = ?2").bind(day, iph).first();
      const official = !played && !(ipc && ipc.n >= NJ_DAILY_PER_IP);
      st = NJ.newState({ mode: "daily", qs: NJ.dailySet(day, NJVER), day, f: { cp: 6, md: [0] }, seed: rnd32() });
      st.official = official; st.iph = iph; st.uid = uid;
      if (Math.random() < 0.05) await db.prepare("DELETE FROM nj_daily WHERE day < ?1").bind(dayKey(now - NJ_KEEP_DAYS * 864e5)).run();
      const sid = hex(16);
      await db.prepare("INSERT INTO sessions (sid, kind, code, pid, iph, name, data, created) VALUES (?1, 'nj', ?2, ?3, ?4, ?5, ?6, ?7)").bind(sid, "d" + day, pid, iph, name, JSON.stringify(st), now).run();
      return J({ sid, mode: "daily", day, n: st.qs.length, official, best: played ? played.score : null }, 201);
    }
    if (!NJ_MODES.includes(mode)) return E("bad");
    const { bits, hist } = njHist(body), f = njF(body);
    if (mode === "path") {
      const arc = body.arc;
      if (!Number.isInteger(arc) || arc < 0 || arc >= NJ.NARC) return E("bad");
      const qs = NJ.arcSet(arc, rnd32(), hist);
      if (qs.length < 3) return E("few");
      st = NJ.newState({ mode, qs, arc, f, seed: rnd32() });
    } else if (mode === "rush" || mode === "survive") {
      if (NJ.countOf({ ...f, short: mode === "rush" }) < 20) return E("few");
      st = NJ.newState({ mode, f, seed: rnd32(), histBits: bits });
    } else if (mode === "review") {
      const ids = Array.isArray(body.ids) ? body.ids.filter(x => Number.isInteger(x) && x >= 0 && x < 1e5).slice(0, 60) : [];
      const qs = NJ.reviewSet(ids, rnd32());
      if (qs.length < 3) return E("few");
      st = NJ.newState({ mode, qs, f, seed: rnd32() });
    } else {
      const qs = NJ.pickSmart({ pool: NJ.poolOf(f), seed: rnd32(), hist });
      if (qs.length < 5) return E("few");
      st = NJ.newState({ mode, qs, f, seed: rnd32() });
    }
    st.uid = uid;
    const sid = hex(16);
    if (Math.random() < 0.05) await db.prepare("DELETE FROM sessions WHERE kind = 'nj' AND created < ?1 AND (code IS NULL OR code LIKE 'd%')").bind(now - SESS_TTL).run();
    await db.prepare("INSERT INTO sessions (sid, kind, code, pid, iph, name, data, created) VALUES (?1, 'nj', NULL, ?2, ?3, ?4, ?5, ?6)").bind(sid, pid, iph, name || null, JSON.stringify(st), now).run();
    return J({ sid, mode: st.mode, n: st.mode === "rush" || st.mode === "survive" ? null : st.qs.length, arc: st.arc, lives: st.lives }, 201);
  }
  // ผลที่บันทึกแล้ว (คำตอบข้อสุดท้ายถึงเซิร์ฟเวอร์แต่เน็ตหลุดก่อนได้คำตอบกลับ) — อ่านอย่างเดียว ไม่บันทึกซ้ำ
  if (p === "/api/nj/result" && req.method === "POST") {
    const s = await njLoad(db, body.sid); if (!s) return E("no_session", 404);
    const st = JSON.parse(s.data);
    return s.done && st.fin ? J({ final: st.fin }) : J({ final: null, k: st.k, answered: st.answered });
  }
  const act = p.match(/^\/api\/nj\/(next|hint|answer)$/);
  if (act && req.method === "POST") {
    const s = await njLoad(db, body.sid); if (!s) return E("no_session", 404);
    if (s.done) return E("finished", 409);
    const st = JSON.parse(s.data); let r;
    if (act[1] === "next") {
      if (!st.answered) {   // ข้อที่ค้างไว้ (เช่นรีโหลด): ถ้าหมดเวลาแล้วนับเป็นหมดเวลา ไม่งั้นส่งข้อเดิมกลับไป
        const q = st.qs[st.k], lim = NJ.limitOfQ(NJ.Q[q.i]);
        const over = st.mode === "rush" ? now > st.deadline + NJ.CFG.LATE * 1000 : (now - st.issued) / 1000 > lim + NJ.CFG.LATE;
        if (over) { const a = NJ.answer(st, { why: "timeout" }, now); if (a.last) { const fin = await njFinalize(db, s, st, now); st.fin = fin; if (!await saveSession(db, s.sid, st, s.rev, true)) return E("busy", 409); return J({ final: fin, timedOut: true }); } }
        else return J({ q: NJ.out(st, now), resumed: true });
      }
      r = NJ.next(st, now);
      if (r.err === "finished" && (st.mode === "rush" || st.mode === "survive") && st.res.length) { const fin = await njFinalize(db, s, st, now); st.fin = fin; if (!await saveSession(db, s.sid, st, s.rev, true)) return E("busy", 409); return J({ final: fin }); }
    } else if (act[1] === "hint") r = NJ.hint(st, now);
    else r = NJ.answer(st, { choice: Number.isInteger(body.choice) ? body.choice : null, why: body.why === "away" ? "away" : body.why === "timeout" ? "timeout" : null }, now);
    if (r.err) return E(r.err, 409);
    let done = false;
    if (act[1] === "answer" && r.last) { r.final = await njFinalize(db, s, st, now); st.fin = r.final; done = true; }
    if (!await saveSession(db, s.sid, st, s.rev, done)) return E("busy", 409);
    return J(r);
  }
  if (p === "/api/nj/rooms" && req.method === "POST") {
    if (await limited(db, iph, "njmk", 30)) return E("rate", 429);
    const pid = String(body.pid || ""); if (!/^[a-f0-9]{24}$/.test(pid)) return E("bad");
    const host = nick ? nick.nickname : clean(body.host); if (njBadName(host)) return E("name_bad");
    let qs, f = njF(body), hostFin = null; const label = cleanLabel(body.label) || null;
    if (body.sid) {   // ท้าเพื่อนจากรอบที่เพิ่งเล่นจบ: ใช้ชุดคำถามเดิม + คะแนนจริงจากเซิร์ฟเวอร์
      const s = await njLoad(db, body.sid);
      if (!s || s.pid !== pid || !s.done) return E("no_session", 404);
      const st = JSON.parse(s.data); if (st.mode === "room") return E("bad");
      const n = Math.min(12, st.res.length);
      qs = st.qs.slice(0, n); f = st.f;
      if (qs.length < 3) return E("few");
      const res = st.res.slice(0, n);
      hostFin = NJ.final({ ...st, res, score: res.reduce((a, r) => a + r.pts, 0), mode: "challenge" });
    } else {
      qs = NJ.pickSmart({ pool: NJ.poolOf(f), seed: rnd32(), plan: NJ.CFG.DAILY_D });
      if (qs.length < 5) return E("few");
    }
    await db.batch([
      db.prepare("DELETE FROM nj_scores WHERE code IN (SELECT code FROM rooms WHERE expires < ?1)").bind(now),
      db.prepare("DELETE FROM sessions WHERE code IN (SELECT code FROM rooms WHERE expires < ?1)").bind(now),
      db.prepare("DELETE FROM rooms WHERE expires < ?1").bind(now),
    ]);
    for (let k = 0; k < 8; k++) {
      const code = [...crypto.getRandomValues(new Uint8Array(6))].map(x => ALPH[x % ALPH.length]).join("");
      const room = { game: "nj", code, f, host, label, ver: NJVER, created: now, expires: now + ROOM_TTL, qs };
      const r = await db.prepare("INSERT OR IGNORE INTO rooms (code, data, created, expires) VALUES (?1, ?2, ?3, ?4)").bind(code, JSON.stringify(room), now, room.expires).run();
      if (r.meta && r.meta.changes === 1) {
        if (hostFin) await db.prepare("INSERT OR IGNORE INTO nj_scores (code, pid, eid, name, score, ok, n, hints, ms, flag, at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)").bind(code, pid, hex(8), host, hostFin.score, hostFin.ok, hostFin.n, hostFin.hints, hostFin.ms, hostFin.flag ? 1 : 0, now).run();
        return J(njRoomPub(room, hostFin ? 1 : 0, hostFin ? { name: host, score: hostFin.score, ok: hostFin.ok } : null), 201);
      }
    }
    return E("busy", 503);
  }
  const m = p.match(/^\/api\/nj\/rooms\/([A-Za-z0-9]{6})(\/scores)?$/);
  if (m && req.method === "GET") {
    const code = m[1].toUpperCase(), room = await getRoom(db, code, now, "nj");
    if (!room) { if (await limited(db, iph, "nf", 40)) return E("rate", 429); return E("not_found", 404); }
    if (!m[2]) {
      const c = await db.prepare("SELECT COUNT(*) AS n FROM nj_scores WHERE code = ?1").bind(code).first();
      const top = await db.prepare("SELECT name, score, ok FROM nj_scores WHERE code = ?1 ORDER BY flag ASC, score DESC, ms ASC LIMIT 1").bind(code).first();
      return J(njRoomPub(room, c ? c.n : 0, top || null));
    }
    const pid = url.searchParams.get("pid") || "";
    const rs = await db.prepare("SELECT pid, name, score, ok, n, hints, ms, flag FROM nj_scores WHERE code = ?1 ORDER BY flag ASC, score DESC, ms ASC, at ASC LIMIT 100").bind(code).all();
    return J({ code, n: room.qs.length, list: (rs.results || []).map(r => ({ name: r.name, score: r.score, ok: r.ok, n: r.n, hints: r.hints, avg: r.n ? Math.round(r.ms / r.n / 100) / 10 : null, flag: !!r.flag, me: r.pid === pid })) });
  }
  return E("not_found", 404);
}
