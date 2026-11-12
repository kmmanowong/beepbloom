// ===================== Grand Line Guess (/api/gl/*) =====================
// ใช้ตาราง sessions / rooms / scores เดิม (kind='gl', rooms.data.game='gl') + ตาราง gl_daily
const GLRAW = __GLDATA__;   // สตริง JSON: แปลงตอนเรียกใช้ครั้งแรก (ลดเวลาเริ่มต้นของ worker)
let GL = null, GLVER = null;
function glBoot() { if (!GL) { const d = typeof GLRAW === "string" ? JSON.parse(GLRAW) : GLRAW; GLVER = d.ver; GL = makeGLCore(d); } return GL; }
const GL_DAILY_PER_IP = 3, GL_KEEP_DAYS = 15;
const glPub = (o) => o;   // จุดเดียวที่ปรับรูปข้อมูลขาออก
async function glLoad(db, sid) {
  if (!/^[a-f0-9]{32}$/.test(String(sid || ""))) return null;
  const s = await db.prepare("SELECT sid, kind, code, pid, name, data, rev, done, created FROM sessions WHERE sid = ?1 AND kind = 'gl'").bind(sid).first();
  if (!s || Date.now() - s.created > SESS_TTL) return null;
  return s;
}
function glHist(body) {
  const seen = typeof body.seen === "string" ? body.seen : "", slow = typeof body.slow === "string" ? body.slow : "";
  const wrongCh = Array.isArray(body.wrongCh) ? body.wrongCh.filter(x => Number.isInteger(x) && x >= 0 && x < GL.CH.length).slice(0, 200) : [];
  if (body.ver !== GLVER) return { bits: null, hist: null };
  return { bits: { seen, slow, wrongCh }, hist: { seen: GL.bitsToSet(seen), slow: GL.bitsToSet(slow), wrongCh } };
}
async function glFinalize(db, s, st, now) {
  const fin = GL.final(st);
  if (st.mode === "daily" && st.official) {
    await db.prepare("INSERT OR IGNORE INTO gl_daily (day, pid, eid, iph, name, score, ok, ms, flag, at, uid) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)")
      .bind(st.day, s.pid, hex(8), st.iph || "", s.name || "", fin.bounty, fin.ok, fin.ms, fin.flag ? 1 : 0, now, st.uid || null).run();
    const me = await db.prepare("SELECT score, ms, at, flag FROM gl_daily WHERE day = ?1 AND pid = ?2").bind(st.day, s.pid).first();
    const ahead = await db.prepare("SELECT COUNT(*) AS n FROM gl_daily WHERE day = ?1 AND (flag < ?2 OR (flag = ?2 AND (score > ?3 OR (score = ?3 AND ms < ?4) OR (score = ?3 AND ms = ?4 AND at < ?5))))").bind(st.day, me.flag, me.score, me.ms, me.at).first();
    const total = (await db.prepare("SELECT COUNT(*) AS n FROM gl_daily WHERE day = ?1").bind(st.day).first()).n;
    fin.official = true; fin.rank = ahead.n + 1; fin.total = total;
    fin.better = total >= 10 ? Math.round(100 * (total - fin.rank) / total) : null;   // เปอร์เซ็นไทล์เฉพาะเมื่อมีคนเล่นพอ
  } else if (st.mode === "daily") fin.official = false;
  if (st.mode === "room") {
    await db.prepare("INSERT OR IGNORE INTO scores (code, pid, eid, name, score, ok, ms, flag, at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)").bind(s.code, s.pid, hex(8), s.name, fin.bounty, fin.ok, fin.ms, fin.flag ? 1 : 0, now).run();
    const me = await db.prepare("SELECT score, ms, at, flag FROM scores WHERE code = ?1 AND pid = ?2").bind(s.code, s.pid).first();
    Object.assign(fin, await rankOf(db, s.code, me));
  }
  await recordRun(db, st.uid, "gl", st.mode, st.mode === "journey" ? st.isl + ":" + st.stage : st.mode === "room" ? s.code : st.isl != null ? String(st.isl) : null, fin.bounty, fin.ok, fin.n || fin.ok, fin.bestStreak, st.mode === "daily" && !!st.official, now);
  return fin;
}
async function glRoom(db, code, now) { const r = await getRoom(db, code, now, "gl"); return r; }
const glRoomPub = (r, players, top) => ({ code: r.code, host: r.host, isl: r.isl, n: r.qs.length, label: r.label || null, created: r.created, expires: r.expires, players, top, ver: r.ver });

async function glApi(req, db, url, body, now, iph, acct, nick) {
  glBoot();
  const p = url.pathname.replace(/\/+$/, "");
  if (p === "/api/gl/daily" && req.method === "GET") {
    const day = dayKey(now), c = await db.prepare("SELECT COUNT(*) AS n FROM gl_daily WHERE day = ?1").bind(day).first();
    const tmr = dayKey(now + 864e5);
    return J({ day, isl: GL.dailyIsland(day), n: GL.CFG.DAILY_N, players: c ? c.n : 0, tomorrow: GL.dailyIsland(tmr), week: GL.weeklyIsland(day), ver: GLVER });
  }
  if (p === "/api/gl/board" && req.method === "GET") {
    const type = url.searchParams.get("type") === "week" ? "week" : "today", pid = /^[a-f0-9]{24}$/.test(url.searchParams.get("pid") || "") ? url.searchParams.get("pid") : null;
    if (type === "today") {
      const day = dayKey(now);
      const rs = await db.prepare("SELECT pid, uid, name, score, ok, flag FROM gl_daily WHERE day = ?1 ORDER BY flag ASC, score DESC, ms ASC, at ASC LIMIT 50").bind(day).all();
      const total = (await db.prepare("SELECT COUNT(*) AS n FROM gl_daily WHERE day = ?1").bind(day).first()).n;
      let me = null; const mine = pid && await db.prepare("SELECT score, ms, at, flag FROM gl_daily WHERE day = ?1 AND pid = ?2").bind(day, pid).first();
      if (mine) { const a = await db.prepare("SELECT COUNT(*) AS n FROM gl_daily WHERE day = ?1 AND (flag < ?2 OR (flag = ?2 AND (score > ?3 OR (score = ?3 AND ms < ?4) OR (score = ?3 AND ms = ?4 AND at < ?5))))").bind(day, mine.flag, mine.score, mine.ms, mine.at).first(); me = { rank: a.n + 1, score: mine.score }; }
      return J({ type, day, total, me, list: (rs.results || []).map(r => ({ name: r.name, score: r.score, ok: r.ok, flag: !!r.flag, me: (!!pid && r.pid === pid) || (!!acct && r.uid === acct.uid) })) });
    }
    const [from, to] = weekRange(now);
    const rs = await db.prepare("SELECT pid, name, SUM(score) AS score, COUNT(*) AS days FROM gl_daily WHERE day >= ?1 AND day <= ?2 AND flag = 0 GROUP BY pid ORDER BY score DESC LIMIT 50").bind(from, to).all();
    const total = (await db.prepare("SELECT COUNT(DISTINCT pid) AS n FROM gl_daily WHERE day >= ?1 AND day <= ?2 AND flag = 0").bind(from, to).first()).n;
    let me = null; if (pid) { const m = await db.prepare("SELECT SUM(score) AS s FROM gl_daily WHERE day >= ?1 AND day <= ?2 AND flag = 0 AND pid = ?3").bind(from, to, pid).first();
      if (m && m.s != null) { const a = await db.prepare("SELECT COUNT(*) AS n FROM (SELECT pid, SUM(score) AS s FROM gl_daily WHERE day >= ?1 AND day <= ?2 AND flag = 0 GROUP BY pid) WHERE s > ?3").bind(from, to, m.s).first(); me = { rank: a.n + 1, score: m.s }; } }
    return J({ type, from, to, total, me, list: (rs.results || []).map(r => ({ name: r.name, score: r.score, days: r.days, me: !!pid && r.pid === pid })) });
  }
  if (p === "/api/gl/start" && req.method === "POST") {
    const pid = String(body.pid || ""); if (!/^[a-f0-9]{24}$/.test(pid)) return E("bad");
    if (typeof body.ver === "string" && body.ver !== GLVER) return E("stale", 409);
    const mode = String(body.mode || ""), sp = Number.isInteger(body.sp) && body.sp >= 0 && body.sp < GL.NI ? body.sp : GL.NI - 1, film = body.film !== false, hardcore = !!body.hardcore;
    const name = nick ? nick.nickname : clean(body.name), uid = acct ? acct.uid : null;
    if (mode === "room") {
      if (await limited(db, iph, "glrs", 60)) return E("rate", 429);
      const code = String(body.code || "").toUpperCase(), room = await glRoom(db, code, now);
      if (!room) return E("not_found", 404);
      if (room.ver !== GLVER) return E("stale", 409);
      if (await db.prepare("SELECT 1 FROM scores WHERE code = ?1 AND pid = ?2").bind(code, pid).first()) return E("played", 409);
      if (!name || badText(name)) return E("name_bad");
      const open = await db.prepare("SELECT sid, data FROM sessions WHERE kind = 'gl' AND code = ?1 AND pid = ?2 AND done = 0").bind(code, pid).first();
      if (open) { const st = JSON.parse(open.data); return J({ sid: open.sid, resume: true, mode: "room", n: st.qs.length, isl: st.isl, k: st.k, answered: st.answered, bounty: st.bounty }); }
      const taken = await db.prepare("SELECT 1 FROM scores WHERE code = ?1 AND pid != ?2 AND lower(name) = ?3 UNION SELECT 1 FROM sessions WHERE code = ?1 AND pid != ?2 AND lower(name) = ?3 LIMIT 1").bind(code, pid, name.toLowerCase()).first();
      if (taken) return E("name_taken", 409);
      const cnt = await db.prepare("SELECT COUNT(DISTINCT pid) AS n FROM sessions WHERE code = ?1").bind(code).first();
      if (cnt && cnt.n >= MAX_PLAYERS) return E("full", 409);
      const st = GL.newState({ mode: "room", qs: room.qs, isl: room.isl, seed: rnd32(), hardcore }); st.uid = uid;
      const sid = hex(16);
      await db.prepare("INSERT INTO sessions (sid, kind, code, pid, iph, name, data, created) VALUES (?1, 'gl', ?2, ?3, ?4, ?5, ?6, ?7)").bind(sid, code, pid, iph, name, JSON.stringify(st), now).run();
      return J({ sid, mode: "room", n: st.qs.length, isl: st.isl }, 201);
    }
    if (await limited(db, iph, "gls", 200)) return E("rate", 429);
    let st;
    const day = dayKey(now);
    if (mode === "daily") {
      if (!name || badText(name)) return E("name_bad");
      const open = await db.prepare("SELECT sid, data FROM sessions WHERE kind = 'gl' AND code = ?1 AND pid = ?2 AND done = 0 ORDER BY created DESC LIMIT 1").bind("d" + day, pid).first();
      if (open) { const o = JSON.parse(open.data); return J({ sid: open.sid, resume: true, mode: "daily", day, n: o.qs.length, isl: o.isl, official: !!o.official, k: o.k, answered: o.answered, bounty: o.bounty }); }
      const played = await db.prepare("SELECT score FROM gl_daily WHERE day = ?1 AND (pid = ?2 OR (uid IS NOT NULL AND uid = ?3))").bind(day, pid, uid || "-").first();
      const ipc = played ? null : await db.prepare("SELECT COUNT(*) AS n FROM gl_daily WHERE day = ?1 AND iph = ?2").bind(day, iph).first();
      const official = !played && !(ipc && ipc.n >= GL_DAILY_PER_IP);
      st = GL.newState({ mode: "daily", qs: GL.dailySet(day, GLVER), isl: GL.dailyIsland(day), day, seed: rnd32(), hardcore });
      st.official = official; st.iph = iph; st.uid = uid;
      if (Math.random() < 0.05) await db.prepare("DELETE FROM gl_daily WHERE day < ?1").bind(dayKey(now - GL_KEEP_DAYS * 864e5)).run();
      const sid = hex(16);
      await db.prepare("INSERT INTO sessions (sid, kind, code, pid, iph, name, data, created) VALUES (?1, 'gl', ?2, ?3, ?4, ?5, ?6, ?7)").bind(sid, "d" + day, pid, iph, name, JSON.stringify(st), now).run();
      return J({ sid, mode: "daily", day, n: st.qs.length, isl: st.isl, official, best: played ? played.score : null }, 201);
    }
    const { bits, hist } = glHist(body);
    if (mode === "journey") {
      const isl = body.isl, stage = body.stage;
      if (!Number.isInteger(isl) || isl < 0 || isl >= GL.NI || !Number.isInteger(stage) || stage < 1 || stage > GL.stagesOf(isl)) return E("bad");
      const kind = GL.stageKind(isl, stage), qs = GL.stageSet(isl, stage, rnd32(), sp, hist);
      if (qs.length < 3) return E("few");
      st = GL.newState({ mode: "journey", kind, qs, isl, stage, sp, seed: rnd32(), hardcore });
    } else if (mode === "weekly") {
      const stage = body.stage; if (!Number.isInteger(stage) || stage < 1 || stage > 5) return E("bad");
      const isl = GL.weeklyIsland(day), wk = GL.weekIndex(day);
      const qs = GL.pickSet({ count: GL.CFG.STAGE_N, isl, seed: GL.hashStr("gl-week|" + wk + "|" + stage + "|" + GLVER), diffs: [[0], [0, 1], [1], [1, 2], [2, 3, 1]][stage - 1] });
      st = GL.newState({ mode: "weekly", kind: stage === 5 ? "boss" : null, qs, isl, stage, seed: rnd32(), hardcore });
    } else if (mode === "rush") {
      st = GL.newState({ mode: "rush", sp, film, seed: rnd32(), histBits: bits, hardcore });
    } else return E("bad");
    st.uid = uid;
    const sid = hex(16);
    if (Math.random() < 0.05) await db.prepare("DELETE FROM sessions WHERE kind = 'gl' AND created < ?1 AND (code IS NULL OR code LIKE 'd%')").bind(now - SESS_TTL).run();
    await db.prepare("INSERT INTO sessions (sid, kind, code, pid, iph, name, data, created) VALUES (?1, 'gl', NULL, ?2, ?3, ?4, ?5, ?6)").bind(sid, pid, iph, name || null, JSON.stringify(st), now).run();
    return J({ sid, mode: st.mode, kind: st.kind, n: st.mode === "rush" ? null : st.qs.length, isl: st.isl, stage: st.stage, lives: st.lives }, 201);
  }
  // ผลที่บันทึกแล้ว (กรณีคำตอบข้อสุดท้ายถึงเซิร์ฟเวอร์แต่เน็ตหลุดก่อนได้คำตอบกลับ) — อ่านอย่างเดียว ไม่บันทึกซ้ำ
  if (p === "/api/gl/result" && req.method === "POST") {
    const s = await glLoad(db, body.sid); if (!s) return E("no_session", 404);
    const st = JSON.parse(s.data);
    return s.done && st.fin ? J({ final: st.fin }) : J({ final: null, k: st.k, answered: st.answered });
  }
  const act = p.match(/^\/api\/gl\/(next|hint|know|answer)$/);
  if (act && req.method === "POST") {
    const s = await glLoad(db, body.sid); if (!s) return E("no_session", 404);
    if (s.done) return E("finished", 409);
    const st = JSON.parse(s.data); let r;
    if (act[1] === "next") {
      // ข้อที่ยังไม่ตอบแล้วหมดเวลา (เช่นรีโหลด) = นับเป็นหมดเวลา
      if (!st.answered) { if ((now - st.issued) / 1000 > (st.kind === "speed" ? GL.CFG.SPEEDROUND_LIMIT : GL.CFG.Q_LIMIT) + GL.CFG.LATE) { const a = GL.answer(st, { why: "timeout" }, now); if (a.last) { const fin = await glFinalize(db, s, st, now); if (!await saveSession(db, s.sid, st, s.rev, true)) return E("busy", 409); return J({ final: fin, timedOut: true }); } } else return J({ q: GL.out(st, now), resumed: true }); }
      r = GL.next(st, now);
    } else if (act[1] === "hint") r = GL.hint(st, now);
    else if (act[1] === "know") r = GL.know(st, now);
    else r = GL.answer(st, { choice: Number.isInteger(body.choice) ? body.choice : null, char: Number.isInteger(body.char) ? body.char : null, why: body.why === "away" ? "away" : body.why === "timeout" ? "timeout" : null }, now);
    if (r.err) return E(r.err, 409);
    let done = false;
    if (act[1] === "answer" && r.last) { r.final = await glFinalize(db, s, st, now); st.fin = r.final; done = true; }
    if (!await saveSession(db, s.sid, st, s.rev, done)) return E("busy", 409);
    return J(r);
  }
  if (p === "/api/gl/rooms" && req.method === "POST") {
    if (await limited(db, iph, "glmk", 30)) return E("rate", 429);
    const pid = String(body.pid || ""); if (!/^[a-f0-9]{24}$/.test(pid)) return E("bad");
    const host = nick ? nick.nickname : clean(body.host); if (!host || badText(host)) return E("name_bad");
    let qs, isl, hostFin = null, label = cleanLabel(body.label) || null;
    if (body.sid) {   // ท้าเพื่อนจากรอบที่เพิ่งเล่นจบ: ใช้ชุดคำถามเดิม + คะแนนจริงจากเซิร์ฟเวอร์
      const s = await glLoad(db, body.sid);
      if (!s || s.pid !== pid || !s.done) return E("no_session", 404);
      const st = JSON.parse(s.data); if (st.mode === "room") return E("bad");
      qs = st.res.map(r => r.q).slice(0, 12); isl = st.isl;
      if (qs.length < 3) return E("few");
      const sub = { ...st, res: st.res.slice(0, qs.length), bounty: st.res.slice(0, qs.length).reduce((a, r) => a + r.pts, 0), mode: "challenge" };
      hostFin = GL.final(sub);
    } else {
      isl = Number.isInteger(body.isl) && body.isl >= -1 && body.isl < GL.NI ? body.isl : -1;
      const sp = Number.isInteger(body.sp) && body.sp >= 0 && body.sp < GL.NI ? body.sp : GL.NI - 1;
      qs = GL.pickSet({ count: GL.CFG.ROOM_N, isl, sp, seed: rnd32(), diffPlan: [0, 0, 1, 1, 1, 2, 1, 2, 2, 1] }).map(v => v < 0 ? -1 - v : v);
      if (qs.length < 3) return E("few");
    }
    await db.batch([
      db.prepare("DELETE FROM scores WHERE code IN (SELECT code FROM rooms WHERE expires < ?1)").bind(now),
      db.prepare("DELETE FROM sessions WHERE code IN (SELECT code FROM rooms WHERE expires < ?1)").bind(now),
      db.prepare("DELETE FROM rooms WHERE expires < ?1").bind(now),
    ]);
    for (let k = 0; k < 8; k++) {
      const code = [...crypto.getRandomValues(new Uint8Array(6))].map(x => ALPH[x % ALPH.length]).join("");
      const room = { game: "gl", code, isl, host, label, ver: GLVER, created: now, expires: now + ROOM_TTL, qs };
      const r = await db.prepare("INSERT OR IGNORE INTO rooms (code, data, created, expires) VALUES (?1, ?2, ?3, ?4)").bind(code, JSON.stringify(room), now, room.expires).run();
      if (r.meta && r.meta.changes === 1) {
        if (hostFin) await db.prepare("INSERT OR IGNORE INTO scores (code, pid, eid, name, score, ok, ms, flag, at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)").bind(code, pid, hex(8), host, hostFin.bounty, hostFin.ok, hostFin.ms, hostFin.flag ? 1 : 0, now).run();
        return J({ ...glRoomPub(room, hostFin ? 1 : 0, hostFin ? { name: host, score: hostFin.bounty, ok: hostFin.ok } : null) }, 201);
      }
    }
    return E("busy", 503);
  }
  const m = p.match(/^\/api\/gl\/rooms\/([A-Za-z0-9]{6})(\/scores)?$/);
  if (m && req.method === "GET") {
    const code = m[1].toUpperCase(), room = await glRoom(db, code, now);
    if (!room) { if (await limited(db, iph, "nf", 40)) return E("rate", 429); return E("not_found", 404); }
    if (!m[2]) {
      const c = await db.prepare("SELECT COUNT(*) AS n FROM scores WHERE code = ?1").bind(code).first();
      const top = await db.prepare("SELECT name, score, ok FROM scores WHERE code = ?1 ORDER BY flag ASC, score DESC, ms ASC LIMIT 1").bind(code).first();
      return J(glRoomPub(room, c ? c.n : 0, top || null));
    }
    const pid = url.searchParams.get("pid") || "";
    const rs = await db.prepare("SELECT pid, name, score, ok, ms, flag FROM scores WHERE code = ?1 ORDER BY flag ASC, score DESC, ms ASC, at ASC LIMIT 100").bind(code).all();
    return J({ code, n: room.qs.length, list: (rs.results || []).map(r => ({ name: r.name, score: r.score, ok: r.ok, flag: !!r.flag, me: r.pid === pid })) });
  }
  return E("not_found", 404);
}
