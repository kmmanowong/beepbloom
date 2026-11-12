// ===================== TYPING SPROUT (/api/ty/*) =====================
// งอกไว: เซิร์ฟเวอร์สร้างลำดับเมล็ดจาก seed → ผู้เล่นส่ง "บันทึกการกด" (ระยะห่าง ms + ตัวอักษร) → เซิร์ฟเวอร์เล่นซ้ำคิดคะแนนเอง
// ใช้ตาราง sessions (kind='ty') เดิม + ตาราง ty_daily (สร้างใน init หลัก)
const TYRAW = __TYDATA__;
let TY = null, TYVER = null;
function tyInit() { if (!TY) { const d = typeof TYRAW === "string" ? JSON.parse(TYRAW) : TYRAW; TYVER = d.ver; TY = makeTYCore(d); } return TY; }
const TY_DAILY_PER_IP = 3, TY_KEEP_DAYS = 15;
const tyLang = v => (v === "en" ? "en" : v === "th" ? "th" : null);
const tyBadName = name => !name || badText(name);
async function tyLoad(db, sid) {
  if (!/^[a-f0-9]{32}$/.test(String(sid || ""))) return null;
  const s = await db.prepare("SELECT sid, kind, code, pid, name, data, rev, done, created FROM sessions WHERE sid = ?1 AND kind = 'ty'").bind(sid).first();
  if (!s || Date.now() - s.created > SESS_TTL) return null;
  return s;
}
const tyAhead = "SELECT COUNT(*) AS n FROM ty_daily WHERE day = ?1 AND lang = ?2 AND (flag < ?3 OR (flag = ?3 AND (score > ?4 OR (score = ?4 AND wpm > ?5) OR (score = ?4 AND wpm = ?5 AND at < ?6))))";
async function tyApi(req, db, url, body, now, iph, acct, nick) {
  tyInit();
  const p = url.pathname.replace(/\/+$/, "");
  if (p === "/api/ty/daily" && req.method === "GET") {
    const day = dayKey(now), rs = await db.prepare("SELECT lang, COUNT(*) AS n FROM ty_daily WHERE day = ?1 GROUP BY lang").bind(day).all();
    const players = { th: 0, en: 0 }; for (const r of rs.results || []) players[r.lang] = r.n;
    return J({ day, players, ver: TYVER });
  }
  if (p === "/api/ty/board" && req.method === "GET") {
    const type = url.searchParams.get("type") === "week" ? "week" : "today", lang = tyLang(url.searchParams.get("lang")) || "th";
    if (url.searchParams.get("game") === "proverb") {   // อันดับต่อสุภาษิตวันนี้
      const day = dayKey(now), pid = /^[a-f0-9]{24}$/.test(url.searchParams.get("pid") || "") ? url.searchParams.get("pid") : null;
      const rs = await db.prepare("SELECT pid, uid, name, score, ok, n, flag FROM ty_pdaily WHERE day = ?1 AND lang = ?2 ORDER BY flag ASC, score DESC, ms ASC, at ASC LIMIT 50").bind(day, lang).all();
      const total = (await db.prepare("SELECT COUNT(*) AS n FROM ty_pdaily WHERE day = ?1 AND lang = ?2").bind(day, lang).first()).n;
      return J({ type: "today", game: "proverb", day, lang, total, list: (rs.results || []).map(r => ({ name: r.name, score: r.score, ok: r.ok, n: r.n, flag: !!r.flag, me: (!!pid && r.pid === pid) || (!!acct && r.uid === acct.uid) })) });
    }
    const pid = /^[a-f0-9]{24}$/.test(url.searchParams.get("pid") || "") ? url.searchParams.get("pid") : null;
    const lim = Math.max(3, Math.min(50, parseInt(url.searchParams.get("limit") || "50", 10) || 50));
    if (type === "today") {
      const day = dayKey(now);
      const rs = await db.prepare("SELECT pid, uid, name, score, wpm, acc, cleared, flag FROM ty_daily WHERE day = ?1 AND lang = ?2 ORDER BY flag ASC, score DESC, wpm DESC, at ASC LIMIT ?3").bind(day, lang, lim).all();
      const total = (await db.prepare("SELECT COUNT(*) AS n FROM ty_daily WHERE day = ?1 AND lang = ?2").bind(day, lang).first()).n;
      let me = null; const mine = pid && await db.prepare("SELECT score, wpm, at, flag FROM ty_daily WHERE day = ?1 AND lang = ?2 AND pid = ?3").bind(day, lang, pid).first();
      if (mine) { const a = await db.prepare(tyAhead).bind(day, lang, mine.flag, mine.score, mine.wpm, mine.at).first(); me = { rank: a.n + 1, score: mine.score }; }
      return J({ type, day, lang, total, me, list: (rs.results || []).map(r => ({ name: r.name, score: r.score, wpm: r.wpm, acc: r.acc, cleared: r.cleared, flag: !!r.flag, me: (!!pid && r.pid === pid) || (!!acct && r.uid === acct.uid) })) });
    }
    const [from, to] = weekRange(now);
    const rs = await db.prepare("SELECT pid, name, SUM(score) AS score, MAX(wpm) AS wpm, COUNT(*) AS days FROM ty_daily WHERE day >= ?1 AND day <= ?2 AND lang = ?3 AND flag = 0 GROUP BY pid ORDER BY score DESC LIMIT ?4").bind(from, to, lang, lim).all();
    const total = (await db.prepare("SELECT COUNT(DISTINCT pid) AS n FROM ty_daily WHERE day >= ?1 AND day <= ?2 AND lang = ?3 AND flag = 0").bind(from, to, lang).first()).n;
    let me = null; if (pid) { const m = await db.prepare("SELECT SUM(score) AS s FROM ty_daily WHERE day >= ?1 AND day <= ?2 AND lang = ?3 AND flag = 0 AND pid = ?4").bind(from, to, lang, pid).first();
      if (m && m.s != null) { const a = await db.prepare("SELECT COUNT(*) AS n FROM (SELECT pid, SUM(score) AS s FROM ty_daily WHERE day >= ?1 AND day <= ?2 AND lang = ?3 AND flag = 0 GROUP BY pid) WHERE s > ?4").bind(from, to, lang, m.s).first(); me = { rank: a.n + 1, score: m.s }; } }
    return J({ type, lang, from, to, total, me, list: (rs.results || []).map(r => ({ name: r.name, score: r.score, wpm: r.wpm, days: r.days, me: !!pid && r.pid === pid })) });
  }
  if (p === "/api/ty/start" && req.method === "POST") {
    const pid = String(body.pid || ""); if (!/^[a-f0-9]{24}$/.test(pid)) return E("bad");
    if (typeof body.ver === "string" && body.ver !== TYVER) return E("stale", 409);
    const mode = body.mode === "daily" ? "daily" : body.mode === "speed" ? "speed" : null, lang = tyLang(body.lang);
    if (!mode || !lang) return E("bad");
    if (await limited(db, iph, "tys", 240)) return E("rate", 429);
    const name = nick ? nick.nickname : clean(body.name), uid = acct ? acct.uid : null, day = dayKey(now);
    let st, code = null;
    if (mode === "daily") {
      if (tyBadName(name)) return E("name_bad");
      code = "d" + day + ":" + lang;
      const played = await db.prepare("SELECT score FROM ty_daily WHERE day = ?1 AND lang = ?2 AND (pid = ?3 OR (uid IS NOT NULL AND uid = ?4))").bind(day, lang, pid, uid || "-").first();
      const ipc = played ? null : await db.prepare("SELECT COUNT(*) AS n FROM ty_daily WHERE day = ?1 AND lang = ?2 AND iph = ?3").bind(day, lang, iph).first();
      st = { mode, lang, day, seed: TY.dailySeed(day, lang), official: !played && !(ipc && ipc.n >= TY_DAILY_PER_IP), iph, uid, best: played ? played.score : null };
      if (Math.random() < 0.05) await db.prepare("DELETE FROM ty_daily WHERE day < ?1").bind(dayKey(now - TY_KEEP_DAYS * 864e5)).run();
    } else st = { mode, lang, day, seed: rnd32(), official: false, uid };
    const sid = hex(16);
    if (Math.random() < 0.05) await db.prepare("DELETE FROM sessions WHERE kind = 'ty' AND created < ?1").bind(now - SESS_TTL).run();
    await db.prepare("INSERT INTO sessions (sid, kind, code, pid, iph, name, data, created) VALUES (?1, 'ty', ?2, ?3, ?4, ?5, ?6, ?7)").bind(sid, code, pid, iph, name || null, JSON.stringify(st), now).run();
    return J({ sid, mode, lang, day, official: !!st.official, best: st.best || null, drops: TY.schedule(st.seed, lang, mode), ver: TYVER }, 201);
  }
  if (p === "/api/ty/finish" && req.method === "POST") {
    const s = await tyLoad(db, body.sid); if (!s) return E("no_session", 404);
    const st = JSON.parse(s.data);
    if (s.done) return st.fin ? J({ final: st.fin }) : E("finished", 409);
    const log = Array.isArray(body.log) ? body.log : [];
    const fin = TY.replay(TY.schedule(st.seed, st.lang, st.mode), st.mode, log, now - s.created);
    const logT = log.reduce((a, e) => a + (Array.isArray(e) ? Math.max(0, Math.min(60000, +e[0] || 0)) : 0), 0);
    if (logT > now - s.created + 3000) fin.flag = true;   // บันทึกยาวกว่าเวลาที่ผ่านไปจริง = ปลอม
    if (st.mode === "daily" && st.official) {
      await db.prepare("INSERT OR IGNORE INTO ty_daily (day, lang, pid, eid, iph, name, score, cleared, wpm, acc, combo, ms, flag, at, uid) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15)")
        .bind(st.day, st.lang, s.pid, hex(8), st.iph || "", s.name || "", fin.score, fin.cleared, fin.wpm, fin.acc, fin.maxCombo, fin.ms, fin.flag ? 1 : 0, now, st.uid || null).run();
      const me = await db.prepare("SELECT score, wpm, at, flag FROM ty_daily WHERE day = ?1 AND lang = ?2 AND pid = ?3").bind(st.day, st.lang, s.pid).first();
      const ahead = await db.prepare(tyAhead).bind(st.day, st.lang, me.flag, me.score, me.wpm, me.at).first();
      const total = (await db.prepare("SELECT COUNT(*) AS n FROM ty_daily WHERE day = ?1 AND lang = ?2").bind(st.day, st.lang).first()).n;
      fin.official = true; fin.rank = ahead.n + 1; fin.total = total; fin.better = total >= 10 ? Math.round(100 * (total - fin.rank) / total) : null;
    } else if (st.mode === "daily") fin.official = false;
    await recordRun(db, st.uid, "ty", st.mode, "TYPING " + st.lang.toUpperCase(), fin.score, fin.cleared, fin.cleared + fin.missed, fin.maxCombo, st.mode === "daily" && !!st.official, now);
    st.fin = fin;
    if (!await saveSession(db, s.sid, st, s.rev, true)) return E("busy", 409);
    return J({ final: fin });
  }
  // ---------- ต่อสุภาษิต / Idiom Fill ----------
  if (p === "/api/ty/pstart" && req.method === "POST") {
    const pid = String(body.pid || ""); if (!/^[a-f0-9]{24}$/.test(pid)) return E("bad");
    if (typeof body.ver === "string" && body.ver !== TYVER) return E("stale", 409);
    const mode = body.mode === "daily" ? "daily" : "practice", lang = tyLang(body.lang); if (!lang) return E("bad");
    if (!TY.PROV[lang].length) return E("few");
    if (await limited(db, iph, "typs", 240)) return E("rate", 429);
    const name = nick ? nick.nickname : clean(body.name), uid = acct ? acct.uid : null, day = dayKey(now);
    let official = false, best = null;
    if (mode === "daily") {
      if (tyBadName(name)) return E("name_bad");
      const played = await db.prepare("SELECT score FROM ty_pdaily WHERE day = ?1 AND lang = ?2 AND (pid = ?3 OR (uid IS NOT NULL AND uid = ?4))").bind(day, lang, pid, uid || "-").first();
      const ipc = played ? null : await db.prepare("SELECT COUNT(*) AS n FROM ty_pdaily WHERE day = ?1 AND lang = ?2 AND iph = ?3").bind(day, lang, iph).first();
      official = !played && !(ipc && ipc.n >= TY_DAILY_PER_IP); best = played ? played.score : null;
      if (Math.random() < 0.05) await db.prepare("DELETE FROM ty_pdaily WHERE day < ?1").bind(dayKey(now - TY_KEEP_DAYS * 864e5)).run();
    }
    const items = TY.proverbSet(lang, mode === "daily" ? (TY.dailySeed(day, lang) ^ 0x5bd1e995) >>> 0 : rnd32(), TY.PCFG.N);
    const st = { kind: "p", mode, lang, day, items, k: 0, issued: now, hint: 0, res: [], official, iph, uid };
    const sid = hex(16);
    await db.prepare("INSERT INTO sessions (sid, kind, code, pid, iph, name, data, created) VALUES (?1, 'ty', ?2, ?3, ?4, ?5, ?6, ?7)").bind(sid, mode === "daily" ? "p" + day + ":" + lang : null, pid, iph, name || null, JSON.stringify(st), now).run();
    return J({ sid, mode, lang, day, official, best, n: items.length, prompts: items.map(i => TY.proverb(lang, i).a), limit: TY.PCFG.LIMIT }, 201);
  }
  if ((p === "/api/ty/panswer" || p === "/api/ty/phint") && req.method === "POST") {
    const s = await tyLoad(db, body.sid); if (!s) return E("no_session", 404);
    const st = JSON.parse(s.data); if (st.kind !== "p") return E("bad");
    if (s.done) return st.fin ? J({ final: st.fin }) : E("finished", 409);
    const it = TY.proverb(st.lang, st.items[st.k]);
    if (p === "/api/ty/phint") {
      if (st.hint >= 1) return E("no_more", 409);
      st.hint = 1; if (!await saveSession(db, s.sid, st, s.rev, false)) return E("busy", 409);
      return J({ hint: TY.firstGrapheme(it.b) });
    }
    if (Number.isInteger(body.k) && body.k !== st.k) return E("order", 409);
    const secs = (now - st.issued) / 1000, late = secs > TY.PCFG.LIMIT + 4;
    const ok = !body.skip && !late && TY.checkProverb(st.lang, it.i, String(body.text || "").slice(0, 200));
    const pts = TY.proverbPts(ok, secs, st.hint);
    st.res.push({ ok, pts, s: Math.round(secs * 10) / 10, h: st.hint }); st.k++; st.hint = 0; st.issued = now;
    const r = { ok, pts, answer: it.b, full: it.a + it.b, meaning: it.m, k: st.k, score: st.res.reduce((a, x) => a + x.pts, 0), late };
    let done = false;
    if (st.k >= st.items.length) {
      const fin = { score: r.score, ok: st.res.filter(x => x.ok).length, n: st.res.length, ms: Math.round(st.res.reduce((a, x) => a + x.s, 0) * 1000), hints: st.res.reduce((a, x) => a + x.h, 0) };
      fin.flag = st.res.filter(x => x.ok && x.s < 1.2).length >= 4;   // ตอบถูกเร็วผิดปกติหลายข้อ
      if (st.mode === "daily" && st.official) {
        await db.prepare("INSERT OR IGNORE INTO ty_pdaily (day, lang, pid, eid, iph, name, score, ok, n, ms, flag, at, uid) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13)")
          .bind(st.day, st.lang, s.pid, hex(8), st.iph || "", s.name || "", fin.score, fin.ok, fin.n, fin.ms, fin.flag ? 1 : 0, now, st.uid || null).run();
        const me = await db.prepare("SELECT score, ms, at, flag FROM ty_pdaily WHERE day = ?1 AND lang = ?2 AND pid = ?3").bind(st.day, st.lang, s.pid).first();
        const ahead = await db.prepare("SELECT COUNT(*) AS n FROM ty_pdaily WHERE day = ?1 AND lang = ?2 AND (flag < ?3 OR (flag = ?3 AND (score > ?4 OR (score = ?4 AND ms < ?5) OR (score = ?4 AND ms = ?5 AND at < ?6))))").bind(st.day, st.lang, me.flag, me.score, me.ms, me.at).first();
        const total = (await db.prepare("SELECT COUNT(*) AS n FROM ty_pdaily WHERE day = ?1 AND lang = ?2").bind(st.day, st.lang).first()).n;
        fin.official = true; fin.rank = ahead.n + 1; fin.total = total;
      } else if (st.mode === "daily") fin.official = false;
      await recordRun(db, st.uid, "ty", "proverb", "PROVERB " + st.lang.toUpperCase(), fin.score, fin.ok, fin.n, 0, st.mode === "daily" && !!st.official, now);
      st.fin = fin; r.final = fin; done = true;
    }
    if (!await saveSession(db, s.sid, st, s.rev, done)) return E("busy", 409);
    return J(r);
  }
  // ---------- แข่งพิมพ์กับเพื่อน (ห้อง + เงา) ----------
  if (p === "/api/ty/rooms" && req.method === "POST") {
    if (await limited(db, iph, "tymk", 30)) return E("rate", 429);
    const pid = String(body.pid || ""); if (!/^[a-f0-9]{24}$/.test(pid)) return E("bad");
    const host = nick ? nick.nickname : clean(body.host); if (tyBadName(host)) return E("name_bad");
    const lang = tyLang(body.lang); if (!lang) return E("bad");
    const text = TY.passage(lang, rnd32()); if (TY.chars(text).length < 20) return E("few");
    await db.batch([
      db.prepare("DELETE FROM ty_rscores WHERE code IN (SELECT code FROM rooms WHERE expires < ?1)").bind(now),
      db.prepare("DELETE FROM sessions WHERE code IN (SELECT code FROM rooms WHERE expires < ?1)").bind(now),
      db.prepare("DELETE FROM rooms WHERE expires < ?1").bind(now),
    ]);
    for (let k = 0; k < 8; k++) {
      const code = [...crypto.getRandomValues(new Uint8Array(6))].map(x => ALPH[x % ALPH.length]).join("");
      const room = { game: "ty", code, lang, text, host, created: now, expires: now + ROOM_TTL };
      const r = await db.prepare("INSERT OR IGNORE INTO rooms (code, data, created, expires) VALUES (?1, ?2, ?3, ?4)").bind(code, JSON.stringify(room), now, room.expires).run();
      if (r.meta && r.meta.changes === 1) return J({ code, lang, host, created: now, expires: room.expires, n: TY.chars(text).length }, 201);
    }
    return E("busy", 503);
  }
  if (p === "/api/ty/room" && req.method === "GET") {
    const code = String(url.searchParams.get("code") || "").toUpperCase(), room = await getRoom(db, code, now, "ty");
    if (!room) return E("not_found", 404);
    const pid = /^[a-f0-9]{24}$/.test(url.searchParams.get("pid") || "") ? url.searchParams.get("pid") : null;
    const rs = await db.prepare("SELECT pid, name, wpm, acc, ms, done, flag, tm FROM ty_rscores WHERE code = ?1 ORDER BY flag ASC, done DESC, ms ASC, at ASC LIMIT 50").bind(code).all();
    const list = (rs.results || []).map((x, i) => ({ name: x.name, wpm: x.wpm, acc: x.acc, ms: x.ms, done: !!x.done, flag: !!x.flag, me: !!pid && x.pid === pid, tm: (i < 5 && !x.flag) || (!!pid && x.pid === pid) ? x.tm : null }));
    return J({ code, lang: room.lang, host: room.host, text: room.text, created: room.created, expires: room.expires, played: list.some(x => x.me), list });
  }
  if (p === "/api/ty/rstart" && req.method === "POST") {
    const pid = String(body.pid || ""); if (!/^[a-f0-9]{24}$/.test(pid)) return E("bad");
    if (await limited(db, iph, "tyrs", 60)) return E("rate", 429);
    const code = String(body.code || "").toUpperCase(), room = await getRoom(db, code, now, "ty"); if (!room) return E("not_found", 404);
    if (await db.prepare("SELECT 1 FROM ty_rscores WHERE code = ?1 AND pid = ?2").bind(code, pid).first()) return E("played", 409);
    const name = nick ? nick.nickname : clean(body.name); if (tyBadName(name)) return E("name_bad");
    const cnt = await db.prepare("SELECT COUNT(*) AS n FROM ty_rscores WHERE code = ?1").bind(code).first(); if (cnt && cnt.n >= MAX_PLAYERS) return E("full", 409);
    const st = { kind: "r", code, lang: room.lang, text: room.text, uid: acct ? acct.uid : null };
    const sid = hex(16);
    await db.prepare("INSERT INTO sessions (sid, kind, code, pid, iph, name, data, created) VALUES (?1, 'ty', ?2, ?3, ?4, ?5, ?6, ?7)").bind(sid, code, pid, iph, name, JSON.stringify(st), now).run();
    return J({ sid, code, text: room.text, lang: room.lang }, 201);
  }
  if (p === "/api/ty/rfinish" && req.method === "POST") {
    const s = await tyLoad(db, body.sid); if (!s) return E("no_session", 404);
    const st = JSON.parse(s.data); if (st.kind !== "r") return E("bad");
    if (s.done) return st.fin ? J({ final: st.fin }) : E("finished", 409);
    const log = Array.isArray(body.log) ? body.log : [];
    const fin = TY.race(st.text, log), logT = log.reduce((a, e) => a + (Array.isArray(e) ? Math.max(0, Math.min(60000, +e[0] || 0)) : 0), 0);
    if (logT > now - s.created + 3000) fin.flag = true;
    const tm = JSON.stringify(fin.times.map((x, i) => i ? x - fin.times[i - 1] : x));
    await db.prepare("INSERT OR IGNORE INTO ty_rscores (code, pid, eid, name, wpm, acc, ms, done, flag, tm, at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)")
      .bind(st.code, s.pid, hex(8), s.name || "", fin.wpm, fin.acc, fin.ms, fin.done ? 1 : 0, fin.flag ? 1 : 0, tm, now).run();
    const me = await db.prepare("SELECT ms, done, flag, at FROM ty_rscores WHERE code = ?1 AND pid = ?2").bind(st.code, s.pid).first();
    const ahead = await db.prepare("SELECT COUNT(*) AS n FROM ty_rscores WHERE code = ?1 AND (flag < ?3 OR (flag = ?3 AND (done > ?2 OR (done = ?2 AND (ms < ?4 OR (ms = ?4 AND at < ?5))))))").bind(st.code, me.done, me.flag, me.ms, me.at).first();
    const total = (await db.prepare("SELECT COUNT(*) AS n FROM ty_rscores WHERE code = ?1").bind(st.code).first()).n;
    delete fin.times; fin.rank = ahead.n + 1; fin.total = total;
    await recordRun(db, st.uid, "ty", "race", "RACE " + st.code, Math.round(fin.wpm), fin.done ? 1 : 0, 1, 0, false, now);
    st.fin = fin;
    if (!await saveSession(db, s.sid, st, s.rev, true)) return E("busy", 409);
    return J({ final: fin });
  }
  return E("not_found", 404);
}
