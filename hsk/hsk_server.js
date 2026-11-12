// ===================== NEW HSK Vocab Quiz (/api/hsk/*) =====================
// ใช้ตาราง sessions (kind='hsk') / rooms (data.game='hsk') เดิม + ตาราง hsk_daily / hsk_scores ของเกมนี้เอง (สร้างใน init หลัก)
const HSKRAW = __HSKDATA__;   // คลังคำเป็นสตริง JSON แปลงตอนเรียกใช้ครั้งแรก (ไม่เพิ่มเวลาเริ่มเวิร์กเกอร์ของเกมอื่น)
let HSK = null, HSKVER = null;
function hskInit() { if (!HSK) { const d = JSON.parse(HSKRAW); HSKVER = d.ver; HSK = makeHSKCore(d); } return HSK; }
const HSK_DAILY_PER_IP = 3, HSK_KEEP_DAYS = 15, HSK_MODES = ["unit", "classic", "speed", "review"];
async function hskLoad(db, sid) {
  if (!/^[a-f0-9]{32}$/.test(String(sid || ""))) return null;
  const s = await db.prepare("SELECT sid, kind, code, pid, name, data, rev, done, created FROM sessions WHERE sid = ?1 AND kind = 'hsk'").bind(sid).first();
  if (!s || Date.now() - s.created > SESS_TTL) return null;
  return s;
}
const hskLv = v => (Number.isInteger(v) && v >= 1 && v <= 7 ? v : null);
const hskTypes = a => Array.isArray(a) ? [...new Set(a.filter(t => HSK.TYPES.includes(t)))] : null;
function hskHist(body) {
  if (body.ver !== HSKVER) return { bits: null, hist: null };
  const seen = typeof body.seen === "string" ? body.seen : "", wrong = typeof body.wrong === "string" ? body.wrong : "";
  return { bits: { seen, wrong }, hist: { seen: HSK.bitsToSet(seen), wrong: HSK.bitsToSet(wrong) } };
}
const hskAhead = (tbl, where) => `SELECT COUNT(*) AS n FROM ${tbl} WHERE ${where} AND (flag < ?3 OR (flag = ?3 AND (score > ?4 OR (score = ?4 AND ms < ?5) OR (score = ?4 AND ms = ?5 AND at < ?6))))`;
async function hskFinalize(db, s, st, now) {
  const fin = HSK.final(st);
  if (st.mode === "daily" && st.official) {
    await db.prepare("INSERT OR IGNORE INTO hsk_daily (day, lv, pid, eid, iph, name, score, ok, n, hints, ms, flag, at, uid) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14)")
      .bind(st.day, st.lv, s.pid, hex(8), st.iph || "", s.name || "", fin.score, fin.ok, fin.n, fin.hints, fin.ms, fin.flag ? 1 : 0, now, st.uid || null).run();
    const me = await db.prepare("SELECT score, ms, at, flag FROM hsk_daily WHERE day = ?1 AND lv = ?2 AND pid = ?3").bind(st.day, st.lv, s.pid).first();
    const ahead = await db.prepare(hskAhead("hsk_daily", "day = ?1 AND lv = ?2")).bind(st.day, st.lv, me.flag, me.score, me.ms, me.at).first();
    const total = (await db.prepare("SELECT COUNT(*) AS n FROM hsk_daily WHERE day = ?1 AND lv = ?2").bind(st.day, st.lv).first()).n;
    fin.official = true; fin.rank = ahead.n + 1; fin.total = total;
    fin.better = total >= 10 ? Math.round(100 * (total - fin.rank) / total) : null;
  } else if (st.mode === "daily") fin.official = false;
  if (st.mode === "room") {
    await db.prepare("INSERT OR IGNORE INTO hsk_scores (code, pid, eid, name, score, ok, n, hints, ms, flag, at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)")
      .bind(s.code, s.pid, hex(8), s.name, fin.score, fin.ok, fin.n, fin.hints, fin.ms, fin.flag ? 1 : 0, now).run();
    const me = await db.prepare("SELECT score, ms, at, flag FROM hsk_scores WHERE code = ?1 AND pid = ?2").bind(s.code, s.pid).first();
    const ahead = await db.prepare(hskAhead("hsk_scores", "code = ?1 AND ?2 = ?2")).bind(s.code, 0, me.flag, me.score, me.ms, me.at).first();
    const total = (await db.prepare("SELECT COUNT(*) AS n FROM hsk_scores WHERE code = ?1").bind(s.code).first()).n;
    fin.rank = ahead.n + 1; fin.total = total;
  }
  await recordRun(db, st.uid, "hsk", st.mode, "HSK" + (st.lv === 7 ? "7-9" : st.lv) + (st.mode === "unit" ? ":" + st.unit : st.mode === "room" ? ":" + s.code : ""), fin.score, fin.ok, fin.n, fin.bestStreak, st.mode === "daily" && !!st.official, now);
  return fin;
}
const hskRoomPub = (r, players, top) => ({ code: r.code, host: r.host, lv: r.lv, n: r.qs.length, label: r.label || null, created: r.created, expires: r.expires, players, top, ver: r.ver });
const hskBadName = name => !name || badText(name);

async function hskApi(req, db, url, body, now, iph, acct, nick) {
  hskInit();
  const p = url.pathname.replace(/\/+$/, "");
  if (p === "/api/hsk/daily" && req.method === "GET") {
    const day = dayKey(now), rs = await db.prepare("SELECT lv, COUNT(*) AS n FROM hsk_daily WHERE day = ?1 GROUP BY lv").bind(day).all();
    const players = {}; for (const r of rs.results || []) players[r.lv] = r.n;
    return J({ day, n: HSK.CFG.N, players, ver: HSKVER });
  }
  if (p === "/api/hsk/board" && req.method === "GET") {
    const type = url.searchParams.get("type") === "week" ? "week" : "today", lv = hskLv(parseInt(url.searchParams.get("lv") || "1", 10)) || 1;
    const pid = /^[a-f0-9]{24}$/.test(url.searchParams.get("pid") || "") ? url.searchParams.get("pid") : null;
    const lim = Math.max(3, Math.min(50, parseInt(url.searchParams.get("limit") || "50", 10) || 50));
    if (type === "today") {
      const day = dayKey(now);
      const rs = await db.prepare("SELECT pid, uid, name, score, ok, n, hints, flag FROM hsk_daily WHERE day = ?1 AND lv = ?2 ORDER BY flag ASC, score DESC, ms ASC, at ASC LIMIT ?3").bind(day, lv, lim).all();
      const total = (await db.prepare("SELECT COUNT(*) AS n FROM hsk_daily WHERE day = ?1 AND lv = ?2").bind(day, lv).first()).n;
      let me = null; const mine = pid && await db.prepare("SELECT score, ms, at, flag FROM hsk_daily WHERE day = ?1 AND lv = ?2 AND pid = ?3").bind(day, lv, pid).first();
      if (mine) { const a = await db.prepare(hskAhead("hsk_daily", "day = ?1 AND lv = ?2")).bind(day, lv, mine.flag, mine.score, mine.ms, mine.at).first(); me = { rank: a.n + 1, score: mine.score }; }
      return J({ type, day, lv, total, me, list: (rs.results || []).map(r => ({ name: r.name, score: r.score, ok: r.ok, n: r.n, hints: r.hints, flag: !!r.flag, me: (!!pid && r.pid === pid) || (!!acct && r.uid === acct.uid) })) });
    }
    const [from, to] = weekRange(now);
    const rs = await db.prepare("SELECT pid, name, SUM(score) AS score, COUNT(*) AS days FROM hsk_daily WHERE day >= ?1 AND day <= ?2 AND lv = ?3 AND flag = 0 GROUP BY pid ORDER BY score DESC LIMIT ?4").bind(from, to, lv, lim).all();
    const total = (await db.prepare("SELECT COUNT(DISTINCT pid) AS n FROM hsk_daily WHERE day >= ?1 AND day <= ?2 AND lv = ?3 AND flag = 0").bind(from, to, lv).first()).n;
    let me = null; if (pid) { const m = await db.prepare("SELECT SUM(score) AS s FROM hsk_daily WHERE day >= ?1 AND day <= ?2 AND lv = ?3 AND flag = 0 AND pid = ?4").bind(from, to, lv, pid).first();
      if (m && m.s != null) { const a = await db.prepare("SELECT COUNT(*) AS n FROM (SELECT pid, SUM(score) AS s FROM hsk_daily WHERE day >= ?1 AND day <= ?2 AND lv = ?3 AND flag = 0 GROUP BY pid) WHERE s > ?4").bind(from, to, lv, m.s).first(); me = { rank: a.n + 1, score: m.s }; } }
    return J({ type, lv, from, to, total, me, list: (rs.results || []).map(r => ({ name: r.name, score: r.score, days: r.days, me: !!pid && r.pid === pid })) });
  }
  if (p === "/api/hsk/start" && req.method === "POST") {
    const pid = String(body.pid || ""); if (!/^[a-f0-9]{24}$/.test(pid)) return E("bad");
    if (typeof body.ver === "string" && body.ver !== HSKVER) return E("stale", 409);
    const mode = String(body.mode || ""), lv = hskLv(body.lv) || 1, types = hskTypes(body.types);
    const name = nick ? nick.nickname : clean(body.name), uid = acct ? acct.uid : null;
    if (mode === "room") {
      if (await limited(db, iph, "hskrs", 60)) return E("rate", 429);
      const code = String(body.code || "").toUpperCase(), room = await getRoom(db, code, now, "hsk");
      if (!room) return E("not_found", 404);
      if (room.ver !== HSKVER) return E("stale", 409);
      if (await db.prepare("SELECT 1 FROM hsk_scores WHERE code = ?1 AND pid = ?2").bind(code, pid).first()) return E("played", 409);
      if (hskBadName(name)) return E("name_bad");
      const open = await db.prepare("SELECT sid, data FROM sessions WHERE kind = 'hsk' AND code = ?1 AND pid = ?2 AND done = 0").bind(code, pid).first();
      if (open) { const st = JSON.parse(open.data); return J({ sid: open.sid, resume: true, mode: "room", n: st.qs.length, lv: st.lv, k: st.k, answered: st.answered, score: st.score }); }
      const taken = await db.prepare("SELECT 1 FROM hsk_scores WHERE code = ?1 AND pid != ?2 AND lower(name) = ?3 UNION SELECT 1 FROM sessions WHERE kind = 'hsk' AND code = ?1 AND pid != ?2 AND lower(name) = ?3 LIMIT 1").bind(code, pid, name.toLowerCase()).first();
      if (taken) return E("name_taken", 409);
      const cnt = await db.prepare("SELECT COUNT(DISTINCT pid) AS n FROM sessions WHERE kind = 'hsk' AND code = ?1").bind(code).first();
      if (cnt && cnt.n >= MAX_PLAYERS) return E("full", 409);
      const st = HSK.newState({ mode: "room", qs: room.qs, lv: room.lv, seed: rnd32() }); st.uid = uid;
      const sid = hex(16);
      await db.prepare("INSERT INTO sessions (sid, kind, code, pid, iph, name, data, created) VALUES (?1, 'hsk', ?2, ?3, ?4, ?5, ?6, ?7)").bind(sid, code, pid, iph, name, JSON.stringify(st), now).run();
      return J({ sid, mode: "room", n: st.qs.length, lv: st.lv }, 201);
    }
    if (await limited(db, iph, "hsks", 240)) return E("rate", 429);
    let st; const day = dayKey(now);
    if (mode === "daily") {
      if (hskBadName(name)) return E("name_bad");
      const open = await db.prepare("SELECT sid, data FROM sessions WHERE kind = 'hsk' AND code = ?1 AND pid = ?2 AND done = 0 ORDER BY created DESC LIMIT 1").bind("d" + day + ":" + lv, pid).first();
      if (open) { const o = JSON.parse(open.data); return J({ sid: open.sid, resume: true, mode: "daily", day, lv, n: o.qs.length, official: !!o.official, k: o.k, answered: o.answered, score: o.score }); }
      const played = await db.prepare("SELECT score FROM hsk_daily WHERE day = ?1 AND lv = ?2 AND (pid = ?3 OR (uid IS NOT NULL AND uid = ?4))").bind(day, lv, pid, uid || "-").first();
      const ipc = played ? null : await db.prepare("SELECT COUNT(*) AS n FROM hsk_daily WHERE day = ?1 AND lv = ?2 AND iph = ?3").bind(day, lv, iph).first();
      const official = !played && !(ipc && ipc.n >= HSK_DAILY_PER_IP);
      st = HSK.newState({ mode: "daily", qs: HSK.dailySet(day, lv, HSKVER), day, lv, seed: rnd32() });
      st.official = official; st.iph = iph; st.uid = uid;
      if (Math.random() < 0.05) await db.prepare("DELETE FROM hsk_daily WHERE day < ?1").bind(dayKey(now - HSK_KEEP_DAYS * 864e5)).run();
      const sid = hex(16);
      await db.prepare("INSERT INTO sessions (sid, kind, code, pid, iph, name, data, created) VALUES (?1, 'hsk', ?2, ?3, ?4, ?5, ?6, ?7)").bind(sid, "d" + day + ":" + lv, pid, iph, name, JSON.stringify(st), now).run();
      return J({ sid, mode: "daily", day, lv, n: st.qs.length, official, best: played ? played.score : null }, 201);
    }
    if (!HSK_MODES.includes(mode)) return E("bad");
    const { bits, hist } = hskHist(body);
    if (mode === "unit") {
      const unit = body.unit;
      if (!Number.isInteger(unit) || unit < 1 || unit > HSK.unitsOf(lv).length) return E("bad");
      const qs = HSK.unitSet(lv, unit, rnd32(), hist, types && types.length ? types : null);
      if (qs.length < 3) return E("few");
      st = HSK.newState({ mode, qs, lv, unit, seed: rnd32() });
    } else if (mode === "speed") {
      st = HSK.newState({ mode, lv, types: types && types.length ? types : null, seed: rnd32(), histBits: bits });
    } else if (mode === "review") {
      const ids = Array.isArray(body.ids) ? body.ids.filter(x => Number.isInteger(x) && x >= 0 && x < 1e5).slice(0, 60) : [];
      const qs = HSK.reviewSet(ids, rnd32(), types && types.length ? types : null);
      if (qs.length < 3) return E("few");
      st = HSK.newState({ mode, qs, lv, seed: rnd32() });
    } else {
      const qs = HSK.pickSet({ lv, seed: rnd32(), types: types && types.length ? types : null, hist });
      if (qs.length < 3) return E("few");
      st = HSK.newState({ mode, qs, lv, types, seed: rnd32() });
    }
    st.uid = uid;
    const sid = hex(16);
    if (Math.random() < 0.05) await db.prepare("DELETE FROM sessions WHERE kind = 'hsk' AND created < ?1 AND (code IS NULL OR code LIKE 'd%')").bind(now - SESS_TTL).run();
    await db.prepare("INSERT INTO sessions (sid, kind, code, pid, iph, name, data, created) VALUES (?1, 'hsk', NULL, ?2, ?3, ?4, ?5, ?6)").bind(sid, pid, iph, name || null, JSON.stringify(st), now).run();
    return J({ sid, mode: st.mode, n: st.mode === "speed" ? null : st.qs.length, lv: st.lv, unit: st.unit }, 201);
  }
  // ผลที่บันทึกแล้ว (คำตอบข้อสุดท้ายถึงเซิร์ฟเวอร์แต่เน็ตหลุดก่อนได้คำตอบกลับ) — อ่านอย่างเดียว ไม่บันทึกซ้ำ
  if (p === "/api/hsk/result" && req.method === "POST") {
    const s = await hskLoad(db, body.sid); if (!s) return E("no_session", 404);
    const st = JSON.parse(s.data);
    return s.done && st.fin ? J({ final: st.fin }) : J({ final: null, k: st.k, answered: st.answered });
  }
  const act = p.match(/^\/api\/hsk\/(next|hint|answer)$/);
  if (act && req.method === "POST") {
    const s = await hskLoad(db, body.sid); if (!s) return E("no_session", 404);
    if (s.done) return E("finished", 409);
    const st = JSON.parse(s.data); let r;
    if (act[1] === "next") {
      if (!st.answered) {   // ข้อที่ค้างไว้ (เช่นรีโหลด): ถ้าหมดเวลาแล้วนับเป็นหมดเวลา ไม่งั้นส่งข้อเดิมกลับไป
        const q = st.qs[st.k], lim = q && q.t === "s" ? HSK.CFG.S_LIMIT : HSK.CFG.Q_LIMIT;
        const over = st.mode === "speed" ? now > st.deadline + HSK.CFG.LATE * 1000 : (now - st.issued) / 1000 > lim + HSK.CFG.LATE;
        if (over) { const a = HSK.answer(st, { why: "timeout" }, now); if (a.last) { const fin = await hskFinalize(db, s, st, now); st.fin = fin; if (!await saveSession(db, s.sid, st, s.rev, true)) return E("busy", 409); return J({ final: fin, timedOut: true }); } }
        else return J({ q: HSK.out(st, now), resumed: true });
      }
      r = HSK.next(st, now);
      if (r.err === "finished" && st.mode === "speed" && st.res.length) { const fin = await hskFinalize(db, s, st, now); st.fin = fin; if (!await saveSession(db, s.sid, st, s.rev, true)) return E("busy", 409); return J({ final: fin }); }
    } else if (act[1] === "hint") r = HSK.hint(st, now);
    else r = HSK.answer(st, { choice: Number.isInteger(body.choice) ? body.choice : null, why: body.why === "away" ? "away" : body.why === "timeout" ? "timeout" : null }, now);
    if (r.err) return E(r.err, 409);
    let done = false;
    if (act[1] === "answer" && r.last) { r.final = await hskFinalize(db, s, st, now); st.fin = r.final; done = true; }
    if (!await saveSession(db, s.sid, st, s.rev, done)) return E("busy", 409);
    return J(r);
  }
  if (p === "/api/hsk/rooms" && req.method === "POST") {
    if (await limited(db, iph, "hskmk", 30)) return E("rate", 429);
    const pid = String(body.pid || ""); if (!/^[a-f0-9]{24}$/.test(pid)) return E("bad");
    const host = nick ? nick.nickname : clean(body.host); if (hskBadName(host)) return E("name_bad");
    let qs, lv = hskLv(body.lv) || 1, hostFin = null; const label = cleanLabel(body.label) || null;
    if (body.sid) {   // ท้าเพื่อนจากรอบที่เพิ่งเล่นจบ: ใช้ชุดคำถามเดิม + คะแนนจริงจากเซิร์ฟเวอร์
      const s = await hskLoad(db, body.sid);
      if (!s || s.pid !== pid || !s.done) return E("no_session", 404);
      const st = JSON.parse(s.data); if (st.mode === "room") return E("bad");
      const n = Math.min(12, st.res.length);
      qs = st.qs.slice(0, n).map(q => q.t === "l" ? { ...q, t: "w" } : q); lv = st.lv;   // ห้องดวล: ข้อฟังเสียงเปลี่ยนเป็นเลือกคำ (กันอ่านคำตอบจากข้อมูลที่ส่งไปให้เครื่องอ่าน)
      if (qs.length < 3) return E("few");
      const res = st.res.slice(0, n);
      hostFin = HSK.final({ ...st, res, score: res.reduce((a, r) => a + r.pts, 0), mode: "challenge" });
    } else {
      const types = (hskTypes(body.types) || []).filter(t => t !== "l");
      qs = HSK.pickSet({ lv, seed: rnd32(), types: types && types.length ? types : null, plan: types && types.length ? null : HSK.CFG.DAILY_TYPES });
      if (qs.length < 3) return E("few");
    }
    await db.batch([
      db.prepare("DELETE FROM hsk_scores WHERE code IN (SELECT code FROM rooms WHERE expires < ?1)").bind(now),
      db.prepare("DELETE FROM sessions WHERE code IN (SELECT code FROM rooms WHERE expires < ?1)").bind(now),
      db.prepare("DELETE FROM rooms WHERE expires < ?1").bind(now),
    ]);
    for (let k = 0; k < 8; k++) {
      const code = [...crypto.getRandomValues(new Uint8Array(6))].map(x => ALPH[x % ALPH.length]).join("");
      const room = { game: "hsk", code, lv, host, label, ver: HSKVER, created: now, expires: now + ROOM_TTL, qs };
      const r = await db.prepare("INSERT OR IGNORE INTO rooms (code, data, created, expires) VALUES (?1, ?2, ?3, ?4)").bind(code, JSON.stringify(room), now, room.expires).run();
      if (r.meta && r.meta.changes === 1) {
        if (hostFin) await db.prepare("INSERT OR IGNORE INTO hsk_scores (code, pid, eid, name, score, ok, n, hints, ms, flag, at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)").bind(code, pid, hex(8), host, hostFin.score, hostFin.ok, hostFin.n, hostFin.hints, hostFin.ms, hostFin.flag ? 1 : 0, now).run();
        return J(hskRoomPub(room, hostFin ? 1 : 0, hostFin ? { name: host, score: hostFin.score, ok: hostFin.ok } : null), 201);
      }
    }
    return E("busy", 503);
  }
  const m = p.match(/^\/api\/hsk\/rooms\/([A-Za-z0-9]{6})(\/scores)?$/);
  if (m && req.method === "GET") {
    const code = m[1].toUpperCase(), room = await getRoom(db, code, now, "hsk");
    if (!room) { if (await limited(db, iph, "nf", 40)) return E("rate", 429); return E("not_found", 404); }
    if (!m[2]) {
      const c = await db.prepare("SELECT COUNT(*) AS n FROM hsk_scores WHERE code = ?1").bind(code).first();
      const top = await db.prepare("SELECT name, score, ok FROM hsk_scores WHERE code = ?1 ORDER BY flag ASC, score DESC, ms ASC LIMIT 1").bind(code).first();
      return J(hskRoomPub(room, c ? c.n : 0, top || null));
    }
    const pid = url.searchParams.get("pid") || "";
    const rs = await db.prepare("SELECT pid, name, score, ok, n, hints, ms, flag FROM hsk_scores WHERE code = ?1 ORDER BY flag ASC, score DESC, ms ASC, at ASC LIMIT 100").bind(code).all();
    return J({ code, n: room.qs.length, list: (rs.results || []).map(r => ({ name: r.name, score: r.score, ok: r.ok, n: r.n, hints: r.hints, avg: r.n ? Math.round(r.ms / r.n / 100) / 10 : null, flag: !!r.flag, me: r.pid === pid })) });
  }
  return E("not_found", 404);
}
