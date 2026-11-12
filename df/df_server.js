// ===================== Devil Fruit Lab (/api/df/*) =====================
// ใช้ตาราง sessions (kind='df') / rooms (data.game='df') เดิม + ตาราง df_daily / df_scores ของเกมนี้เอง
const DFRAW = __DFDATA__;   // สตริง JSON: แปลงตอนเรียกใช้ครั้งแรก
let DF = null, DFVER = null;
function dfBoot() { if (!DF) { const d = typeof DFRAW === "string" ? JSON.parse(DFRAW) : DFRAW; DFVER = d.ver; DF = makeDFCore(d); } return DF; }
const DF_DAILY_PER_IP = 3, DF_KEEP_DAYS = 15, DF_MODES = ["journey", "rush", "whoate", "power", "hardcore", "practice"];
let dfReady = false;
async function dfInit(db) {
  if (dfReady) return;
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS df_daily (day TEXT NOT NULL, pid TEXT NOT NULL, eid TEXT NOT NULL, iph TEXT NOT NULL, name TEXT NOT NULL, score INTEGER NOT NULL, ok INTEGER NOT NULL, n INTEGER NOT NULL DEFAULT 0, hints INTEGER NOT NULL DEFAULT 0, ms INTEGER NOT NULL, flag INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, uid TEXT, PRIMARY KEY (day, pid))"),
    db.prepare("CREATE TABLE IF NOT EXISTS df_scores (code TEXT NOT NULL, pid TEXT NOT NULL, eid TEXT NOT NULL, name TEXT NOT NULL, score INTEGER NOT NULL, ok INTEGER NOT NULL, n INTEGER NOT NULL, hints INTEGER NOT NULL, ms INTEGER NOT NULL, flag INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, PRIMARY KEY (code, pid))"),
  ]);
  dfReady = true;
}
async function dfLoad(db, sid) {
  if (!/^[a-f0-9]{32}$/.test(String(sid || ""))) return null;
  const s = await db.prepare("SELECT sid, kind, code, pid, name, data, rev, done, created FROM sessions WHERE sid = ?1 AND kind = 'df'").bind(sid).first();
  if (!s || Date.now() - s.created > SESS_TTL) return null;
  return s;
}
function dfHist(body) {
  const seen = typeof body.seen === "string" ? body.seen : "", slow = typeof body.slow === "string" ? body.slow : "";
  const wrongF = Array.isArray(body.wrongF) ? body.wrongF.filter(x => Number.isInteger(x) && x >= 0 && x < DF.FR.length).slice(0, 200) : [];
  if (body.ver !== DFVER) return { bits: null, hist: null };
  return { bits: { seen, slow, wrongF }, hist: { seen: DF.bitsToSet(seen), slow: DF.bitsToSet(slow), wrongF } };
}
const dfAhead = (tbl, key) => `SELECT COUNT(*) AS n FROM ${tbl} WHERE ${key} = ?1 AND (flag < ?2 OR (flag = ?2 AND (score > ?3 OR (score = ?3 AND ms < ?4) OR (score = ?3 AND ms = ?4 AND at < ?5))))`;
async function dfFinalize(db, s, st, now) {
  const fin = DF.final(st);
  if (st.mode === "daily" && st.official) {
    await db.prepare("INSERT OR IGNORE INTO df_daily (day, pid, eid, iph, name, score, ok, n, hints, ms, flag, at, uid) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13)")
      .bind(st.day, s.pid, hex(8), st.iph || "", s.name || "", fin.score, fin.ok, fin.n, fin.hints, fin.ms, fin.flag ? 1 : 0, now, st.uid || null).run();
    const me = await db.prepare("SELECT score, ms, at, flag FROM df_daily WHERE day = ?1 AND pid = ?2").bind(st.day, s.pid).first();
    const ahead = await db.prepare(dfAhead("df_daily", "day")).bind(st.day, me.flag, me.score, me.ms, me.at).first();
    const total = (await db.prepare("SELECT COUNT(*) AS n FROM df_daily WHERE day = ?1").bind(st.day).first()).n;
    fin.official = true; fin.rank = ahead.n + 1; fin.total = total;
    fin.better = total >= 10 ? Math.round(100 * (total - fin.rank) / total) : null;
  } else if (st.mode === "daily") fin.official = false;
  if (st.mode === "room") {
    await db.prepare("INSERT OR IGNORE INTO df_scores (code, pid, eid, name, score, ok, n, hints, ms, flag, at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)")
      .bind(s.code, s.pid, hex(8), s.name, fin.score, fin.ok, fin.n, fin.hints, fin.ms, fin.flag ? 1 : 0, now).run();
    const me = await db.prepare("SELECT score, ms, at, flag FROM df_scores WHERE code = ?1 AND pid = ?2").bind(s.code, s.pid).first();
    const ahead = await db.prepare(dfAhead("df_scores", "code")).bind(s.code, me.flag, me.score, me.ms, me.at).first();
    const total = (await db.prepare("SELECT COUNT(*) AS n FROM df_scores WHERE code = ?1").bind(s.code).first()).n;
    fin.rank = ahead.n + 1; fin.total = total;
  }
  await recordRun(db, st.uid, "df", st.mode, st.mode === "journey" ? st.cat + ":" + st.stage : st.mode === "room" ? s.code : null, fin.score, fin.ok, fin.n, fin.bestStreak, st.mode === "daily" && !!st.official, now);
  return fin;
}
const dfRoomPub = (r, players, top) => ({ code: r.code, host: r.host, cat: r.cat, n: r.qs.length, label: r.label || null, created: r.created, expires: r.expires, players, top, ver: r.ver });
const dfBadName = name => !name || badText(name);

async function dfApi(req, db, url, body, now, iph, acct, nick) {
  dfBoot();
  await dfInit(db);
  const p = url.pathname.replace(/\/+$/, "");
  if (p === "/api/df/daily" && req.method === "GET") {
    const day = dayKey(now), c = await db.prepare("SELECT COUNT(*) AS n FROM df_daily WHERE day = ?1").bind(day).first();
    return J({ day, n: DF.CFG.DAILY_N, players: c ? c.n : 0, ver: DFVER });
  }
  if (p === "/api/df/board" && req.method === "GET") {
    const type = url.searchParams.get("type") === "week" ? "week" : "today", pid = /^[a-f0-9]{24}$/.test(url.searchParams.get("pid") || "") ? url.searchParams.get("pid") : null;
    const lim = Math.max(3, Math.min(50, parseInt(url.searchParams.get("limit") || "50", 10) || 50));
    if (type === "today") {
      const day = dayKey(now);
      const rs = await db.prepare("SELECT pid, uid, name, score, ok, n, hints, flag FROM df_daily WHERE day = ?1 ORDER BY flag ASC, score DESC, ms ASC, at ASC LIMIT ?2").bind(day, lim).all();
      const total = (await db.prepare("SELECT COUNT(*) AS n FROM df_daily WHERE day = ?1").bind(day).first()).n;
      let me = null; const mine = pid && await db.prepare("SELECT score, ms, at, flag FROM df_daily WHERE day = ?1 AND pid = ?2").bind(day, pid).first();
      if (mine) { const a = await db.prepare(dfAhead("df_daily", "day")).bind(day, mine.flag, mine.score, mine.ms, mine.at).first(); me = { rank: a.n + 1, score: mine.score }; }
      return J({ type, day, total, me, list: (rs.results || []).map(r => ({ name: r.name, score: r.score, ok: r.ok, n: r.n, hints: r.hints, flag: !!r.flag, me: (!!pid && r.pid === pid) || (!!acct && r.uid === acct.uid) })) });
    }
    const [from, to] = weekRange(now);
    const rs = await db.prepare("SELECT pid, name, SUM(score) AS score, COUNT(*) AS days FROM df_daily WHERE day >= ?1 AND day <= ?2 AND flag = 0 GROUP BY pid ORDER BY score DESC LIMIT ?3").bind(from, to, lim).all();
    const total = (await db.prepare("SELECT COUNT(DISTINCT pid) AS n FROM df_daily WHERE day >= ?1 AND day <= ?2 AND flag = 0").bind(from, to).first()).n;
    let me = null; if (pid) { const m = await db.prepare("SELECT SUM(score) AS s FROM df_daily WHERE day >= ?1 AND day <= ?2 AND flag = 0 AND pid = ?3").bind(from, to, pid).first();
      if (m && m.s != null) { const a = await db.prepare("SELECT COUNT(*) AS n FROM (SELECT pid, SUM(score) AS s FROM df_daily WHERE day >= ?1 AND day <= ?2 AND flag = 0 GROUP BY pid) WHERE s > ?3").bind(from, to, m.s).first(); me = { rank: a.n + 1, score: m.s }; } }
    return J({ type, from, to, total, me, list: (rs.results || []).map(r => ({ name: r.name, score: r.score, days: r.days, me: !!pid && r.pid === pid })) });
  }
  if (p === "/api/df/start" && req.method === "POST") {
    const pid = String(body.pid || ""); if (!/^[a-f0-9]{24}$/.test(pid)) return E("bad");
    if (typeof body.ver === "string" && body.ver !== DFVER) return E("stale", 409);
    const mode = String(body.mode || ""), sp = Number.isInteger(body.sp) && body.sp >= 0 && body.sp <= 2 ? body.sp : 2, film = body.film !== false, hardcore = !!body.hardcore || mode === "hardcore";
    const cat = Number.isInteger(body.cat) && body.cat >= -1 && body.cat < DF.NC ? body.cat : -1;
    const name = nick ? nick.nickname : clean(body.name), uid = acct ? acct.uid : null;
    if (mode === "room") {
      if (await limited(db, iph, "dfrs", 60)) return E("rate", 429);
      const code = String(body.code || "").toUpperCase(), room = await getRoom(db, code, now, "df");
      if (!room) return E("not_found", 404);
      if (room.ver !== DFVER) return E("stale", 409);
      if (await db.prepare("SELECT 1 FROM df_scores WHERE code = ?1 AND pid = ?2").bind(code, pid).first()) return E("played", 409);
      if (dfBadName(name)) return E("name_bad");
      const open = await db.prepare("SELECT sid, data FROM sessions WHERE kind = 'df' AND code = ?1 AND pid = ?2 AND done = 0").bind(code, pid).first();
      if (open) { const st = JSON.parse(open.data); return J({ sid: open.sid, resume: true, mode: "room", n: st.qs.length, cat: st.cat, k: st.k, answered: st.answered, score: st.score }); }
      const taken = await db.prepare("SELECT 1 FROM df_scores WHERE code = ?1 AND pid != ?2 AND lower(name) = ?3 UNION SELECT 1 FROM sessions WHERE kind = 'df' AND code = ?1 AND pid != ?2 AND lower(name) = ?3 LIMIT 1").bind(code, pid, name.toLowerCase()).first();
      if (taken) return E("name_taken", 409);
      const cnt = await db.prepare("SELECT COUNT(DISTINCT pid) AS n FROM sessions WHERE kind = 'df' AND code = ?1").bind(code).first();
      if (cnt && cnt.n >= MAX_PLAYERS) return E("full", 409);
      const st = DF.newState({ mode: "room", qs: room.qs, cat: room.cat, seed: rnd32(), hardcore: false }); st.uid = uid;
      const sid = hex(16);
      await db.prepare("INSERT INTO sessions (sid, kind, code, pid, iph, name, data, created) VALUES (?1, 'df', ?2, ?3, ?4, ?5, ?6, ?7)").bind(sid, code, pid, iph, name, JSON.stringify(st), now).run();
      return J({ sid, mode: "room", n: st.qs.length, cat: st.cat }, 201);
    }
    if (await limited(db, iph, "dfs", 200)) return E("rate", 429);
    let st; const day = dayKey(now);
    if (mode === "daily") {
      if (dfBadName(name)) return E("name_bad");
      const open = await db.prepare("SELECT sid, data FROM sessions WHERE kind = 'df' AND code = ?1 AND pid = ?2 AND done = 0 ORDER BY created DESC LIMIT 1").bind("d" + day, pid).first();
      if (open) { const o = JSON.parse(open.data); return J({ sid: open.sid, resume: true, mode: "daily", day, n: o.qs.length, official: !!o.official, k: o.k, answered: o.answered, score: o.score }); }
      const played = await db.prepare("SELECT score FROM df_daily WHERE day = ?1 AND (pid = ?2 OR (uid IS NOT NULL AND uid = ?3))").bind(day, pid, uid || "-").first();
      const ipc = played ? null : await db.prepare("SELECT COUNT(*) AS n FROM df_daily WHERE day = ?1 AND iph = ?2").bind(day, iph).first();
      const official = !played && !(ipc && ipc.n >= DF_DAILY_PER_IP);
      st = DF.newState({ mode: "daily", qs: DF.dailySet(day, DFVER), day, sp: 0, film: false, seed: rnd32(), hardcore: false });
      st.official = official; st.iph = iph; st.uid = uid;
      if (Math.random() < 0.05) await db.prepare("DELETE FROM df_daily WHERE day < ?1").bind(dayKey(now - DF_KEEP_DAYS * 864e5)).run();
      const sid = hex(16);
      await db.prepare("INSERT INTO sessions (sid, kind, code, pid, iph, name, data, created) VALUES (?1, 'df', ?2, ?3, ?4, ?5, ?6, ?7)").bind(sid, "d" + day, pid, iph, name, JSON.stringify(st), now).run();
      return J({ sid, mode: "daily", day, n: st.qs.length, official, best: played ? played.score : null }, 201);
    }
    if (!DF_MODES.includes(mode)) return E("bad");
    const { bits, hist } = dfHist(body);
    if (mode === "journey") {
      const stage = body.stage;
      if (cat < 0 || !Number.isInteger(stage) || stage < 1 || stage > DF.stagesOf(cat)) return E("bad");
      const qs = DF.stageSet(cat, stage, rnd32(), sp, film, hist);
      if (qs.length < 3) return E("few");
      st = DF.newState({ mode, qs, cat, stage, sp, film, seed: rnd32(), hardcore });
    } else if (mode === "rush") {
      st = DF.newState({ mode, sp, film, cat, seed: rnd32(), histBits: bits, hardcore });
    } else {
      const ints = (a, max) => Array.isArray(a) ? [...new Set(a.filter(x => Number.isInteger(x) && x >= 0 && x < max))].slice(0, 12) : null;
      const qs = DF.modeSet(mode, { cat, sp, film, seed: rnd32(), hist, diffs: ints(body.diffs, 4), types: ints(body.types, DF.QT.length), typed: !!body.typed });
      if (qs.length < 3) return E("few");
      st = DF.newState({ mode, qs, cat, sp, film, seed: rnd32(), hardcore: hardcore || (mode === "practice" && !!body.typed) });
    }
    st.uid = uid;
    const sid = hex(16);
    if (Math.random() < 0.05) await db.prepare("DELETE FROM sessions WHERE kind = 'df' AND created < ?1 AND (code IS NULL OR code LIKE 'd%')").bind(now - SESS_TTL).run();
    await db.prepare("INSERT INTO sessions (sid, kind, code, pid, iph, name, data, created) VALUES (?1, 'df', NULL, ?2, ?3, ?4, ?5, ?6)").bind(sid, pid, iph, name || null, JSON.stringify(st), now).run();
    return J({ sid, mode: st.mode, n: st.mode === "rush" ? null : st.qs.length, cat: st.cat, stage: st.stage, lives: st.lives }, 201);
  }
  // ผลที่บันทึกแล้ว (กรณีคำตอบข้อสุดท้ายถึงเซิร์ฟเวอร์แต่เน็ตหลุดก่อนได้คำตอบกลับ) — อ่านอย่างเดียว ไม่บันทึกซ้ำ
  if (p === "/api/df/result" && req.method === "POST") {
    const s = await dfLoad(db, body.sid); if (!s) return E("no_session", 404);
    const st = JSON.parse(s.data);
    return s.done && st.fin ? J({ final: st.fin }) : J({ final: null, k: st.k, answered: st.answered });
  }
  const act = p.match(/^\/api\/df\/(next|hint|know|answer)$/);
  if (act && req.method === "POST") {
    const s = await dfLoad(db, body.sid); if (!s) return E("no_session", 404);
    if (s.done) return E("finished", 409);
    const st = JSON.parse(s.data); let r;
    if (act[1] === "next") {
      if (!st.answered) {   // ข้อที่ค้างไว้แล้วหมดเวลา (เช่นรีโหลด) = นับเป็นหมดเวลา
        if ((now - st.issued) / 1000 > DF.CFG.Q_LIMIT + DF.CFG.LATE) { const a = DF.answer(st, { why: "timeout" }, now); if (a.last) { const fin = await dfFinalize(db, s, st, now); if (!await saveSession(db, s.sid, st, s.rev, true)) return E("busy", 409); return J({ final: fin, timedOut: true }); } }
        else return J({ q: DF.out(st, now), resumed: true });
      }
      r = DF.next(st, now);
    } else if (act[1] === "hint") r = DF.hint(st, now);
    else if (act[1] === "know") r = DF.know(st, now);
    else r = DF.answer(st, { choice: Number.isInteger(body.choice) ? body.choice : null, text: typeof body.text === "string" ? body.text.slice(0, 80) : null, why: body.why === "away" ? "away" : body.why === "timeout" ? "timeout" : null }, now);
    if (r.err) return E(r.err, 409);
    let done = false;
    if (act[1] === "answer" && r.last) { r.final = await dfFinalize(db, s, st, now); st.fin = r.final; done = true; }
    if (!await saveSession(db, s.sid, st, s.rev, done)) return E("busy", 409);
    return J(r);
  }
  if (p === "/api/df/rooms" && req.method === "POST") {
    if (await limited(db, iph, "dfmk", 30)) return E("rate", 429);
    const pid = String(body.pid || ""); if (!/^[a-f0-9]{24}$/.test(pid)) return E("bad");
    const host = nick ? nick.nickname : clean(body.host); if (dfBadName(host)) return E("name_bad");
    let qs, cat = -1, hostFin = null; const label = cleanLabel(body.label) || null;
    if (body.sid) {   // ท้าเพื่อนจากรอบที่เพิ่งเล่นจบ: ใช้ชุดคำถามเดิม + คะแนนจริงจากเซิร์ฟเวอร์
      const s = await dfLoad(db, body.sid);
      if (!s || s.pid !== pid || !s.done) return E("no_session", 404);
      const st = JSON.parse(s.data); if (st.mode === "room") return E("bad");
      qs = st.res.map(r => r.q).slice(0, 12); cat = st.cat;
      if (qs.length < 3) return E("few");
      const res = st.res.slice(0, qs.length);
      hostFin = DF.final({ ...st, res, score: res.reduce((a, r) => a + r.pts, 0), mode: "challenge" });
    } else {
      cat = Number.isInteger(body.cat) && body.cat >= -1 && body.cat < DF.NC ? body.cat : -1;
      const sp = Number.isInteger(body.sp) && body.sp >= 0 && body.sp <= 2 ? body.sp : 2;
      qs = DF.pickSet({ count: DF.CFG.ROOM_N, cat, sp, film: body.film !== false, seed: rnd32(), diffPlan: [0, 0, 1, 1, 1, 2, 1, 2, 2, 3] }).map(v => v < 0 ? -1 - v : v);
      if (qs.length < 3) return E("few");
    }
    await db.batch([
      db.prepare("DELETE FROM df_scores WHERE code IN (SELECT code FROM rooms WHERE expires < ?1)").bind(now),
      db.prepare("DELETE FROM sessions WHERE code IN (SELECT code FROM rooms WHERE expires < ?1)").bind(now),
      db.prepare("DELETE FROM rooms WHERE expires < ?1").bind(now),
    ]);
    for (let k = 0; k < 8; k++) {
      const code = [...crypto.getRandomValues(new Uint8Array(6))].map(x => ALPH[x % ALPH.length]).join("");
      const room = { game: "df", code, cat, host, label, ver: DFVER, created: now, expires: now + ROOM_TTL, qs };
      const r = await db.prepare("INSERT OR IGNORE INTO rooms (code, data, created, expires) VALUES (?1, ?2, ?3, ?4)").bind(code, JSON.stringify(room), now, room.expires).run();
      if (r.meta && r.meta.changes === 1) {
        if (hostFin) await db.prepare("INSERT OR IGNORE INTO df_scores (code, pid, eid, name, score, ok, n, hints, ms, flag, at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)").bind(code, pid, hex(8), host, hostFin.score, hostFin.ok, hostFin.n, hostFin.hints, hostFin.ms, hostFin.flag ? 1 : 0, now).run();
        return J(dfRoomPub(room, hostFin ? 1 : 0, hostFin ? { name: host, score: hostFin.score, ok: hostFin.ok } : null), 201);
      }
    }
    return E("busy", 503);
  }
  const m = p.match(/^\/api\/df\/rooms\/([A-Za-z0-9]{6})(\/scores)?$/);
  if (m && req.method === "GET") {
    const code = m[1].toUpperCase(), room = await getRoom(db, code, now, "df");
    if (!room) { if (await limited(db, iph, "nf", 40)) return E("rate", 429); return E("not_found", 404); }
    if (!m[2]) {
      const c = await db.prepare("SELECT COUNT(*) AS n FROM df_scores WHERE code = ?1").bind(code).first();
      const top = await db.prepare("SELECT name, score, ok FROM df_scores WHERE code = ?1 ORDER BY flag ASC, score DESC, ms ASC LIMIT 1").bind(code).first();
      return J(dfRoomPub(room, c ? c.n : 0, top || null));
    }
    const pid = url.searchParams.get("pid") || "";
    const rs = await db.prepare("SELECT pid, name, score, ok, n, hints, ms, flag FROM df_scores WHERE code = ?1 ORDER BY flag ASC, score DESC, ms ASC, at ASC LIMIT 100").bind(code).all();
    return J({ code, n: room.qs.length, list: (rs.results || []).map(r => ({ name: r.name, score: r.score, ok: r.ok, n: r.n, hints: r.hints, avg: r.n ? Math.round(r.ms / r.n / 100) / 10 : null, flag: !!r.flag, me: r.pid === pid })) });
  }
  return E("not_found", 404);
}
