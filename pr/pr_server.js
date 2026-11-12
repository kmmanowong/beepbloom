// ===================== PARTY ROOMS (/api/pr/*) =====================
// เกมปาร์ตี้หลายมือถือแบบ "เดินพร้อมกันเป็นสเต็ป" (ตกปลาเสี่ยงดวง · ใครแอบกินขนมในตู้เย็น · ตึกสูงแข่งกัน · ร้านข้าวแกงเปิดใหม่)
// ตรรกะห้อง = PR (pr_room.js ใช้ร่วมกับ mock ในหน้าเกม) · แกนเกม = PRG[key] · ตาราง (init หลัก): pr_rooms · pr_players · pr_moves
// การเดินเก็บแยกแถว (INSERT OR IGNORE = ล็อก) · resolve ครั้งเดียวต่อสเต็ปด้วย rev (ใครโพลมาเจอก่อนเป็นคนทำ)
const PR_TTL = 12 * 36e5;
const prCode = c => (CODE_RE.test(String(c || "").toUpperCase()) ? String(c).toUpperCase() : null);
const prPid = p => (/^[a-f0-9]{24}$/.test(String(p || "")) ? String(p) : null);
async function prRoom(db, code, now) {
  const row = await db.prepare("SELECT data, rev FROM pr_rooms WHERE code = ?1 AND expires > ?2").bind(code, now).first();
  if (!row) return null;
  const st = JSON.parse(row.data); st.rev = row.rev; return st;
}
async function prSave(db, st) {
  const { rev, ...data } = st;
  const r = await db.prepare("UPDATE pr_rooms SET data = ?1, rev = rev + 1 WHERE code = ?2 AND rev = ?3").bind(JSON.stringify(data), st.code, rev).run();
  if (r.meta && r.meta.changes === 1) { st.rev = rev + 1; return true; }
  return false;
}
async function prMoves(db, st) {
  const rs = (await db.prepare("SELECT pid, m FROM pr_moves WHERE code = ?1 AND step = ?2").bind(st.code, st.n).all()).results || [];
  const mv = Array((st.order || []).length);
  for (const x of rs) { const i = st.order.indexOf(x.pid); if (i >= 0) { try { mv[i] = JSON.parse(x.m); } catch (e) { } } }
  return mv;
}
// เดินหน้าห้องตามเวลา: ถึงกำหนด resolve → ทำ (ลองซ้ำเมื่อชนกับคนอื่น) · คืนสถานะล่าสุด
async function prTick(db, st, G, now) {
  for (let k = 0; k < 4 && st; k++) {
    const mv = st.order ? await prMoves(db, st) : [], ph0 = PR.phase(st, G, now, 0);
    if (ph0.ph !== "move") return { st, mv };
    const moved = ph0.sp.who.filter(i => mv[i] !== undefined).length, ph = PR.phase(st, G, now, moved);
    if (!ph.due) return { st, mv };
    PR.resolve(st, G, mv, now);
    if (await prSave(db, st)) continue;
    st = await prRoom(db, st.code, now);   // มีคนอื่น resolve ไปแล้ว: โหลดใหม่
  }
  return { st, mv: st && st.order ? await prMoves(db, st) : [] };
}
async function prNames(db, code, st) {
  const rs = (await db.prepare("SELECT pid, name FROM pr_players WHERE code = ?1 ORDER BY joined ASC").bind(code).all()).results || [];
  const m = new Map(rs.map(x => [x.pid, x.name]));
  return { all: rs, order: st.order ? st.order.map(p => m.get(p) || "?") : [] };
}
async function prApi(req, db, url, body, now, iph) {
  const p = url.pathname.replace(/\/+$/, "");
  if (p === "/api/pr/rooms" && req.method === "POST") {
    const G = PRG[body.game]; if (!G) return E("bad");
    if (await limited(db, iph, "prmk", 60)) return E("rate", 429);
    const o = G.opts(body.o && typeof body.o === "object" ? body.o : {}), lang = body.lang === "en" ? "en" : "th", key = hex(16);
    if (Math.random() < 0.1) await db.batch([
      db.prepare("DELETE FROM pr_moves WHERE code IN (SELECT code FROM pr_rooms WHERE expires < ?1)").bind(now),
      db.prepare("DELETE FROM pr_players WHERE code IN (SELECT code FROM pr_rooms WHERE expires < ?1)").bind(now),
      db.prepare("DELETE FROM pr_rooms WHERE expires < ?1").bind(now),
    ]);
    for (let i = 0; i < 8; i++) {
      const code = [...crypto.getRandomValues(new Uint8Array(6))].map(x => ALPH[x % ALPH.length]).join("");
      const st = { code, game: body.game, hk: await sha256hex(key), lang, o, seed: rnd32(), order: null, created: now };
      const r = await db.prepare("INSERT OR IGNORE INTO pr_rooms (code, game, data, rev, created, expires) VALUES (?1, ?2, ?3, 0, ?4, ?5)").bind(code, body.game, JSON.stringify(st), now, now + PR_TTL).run();
      if (r.meta && r.meta.changes === 1) return J({ code, hostKey: key, o, lang }, 201);
    }
    return E("busy", 503);
  }
  body = body || {};   // GET ไม่มี body
  const code = prCode(body.code || url.searchParams.get("code")); if (!code) return E("bad");
  let st = await prRoom(db, code, now); if (!st) return E("not_found", 404);
  const G = PRG[st.game]; if (!G) return E("not_found", 404);
  if (p === "/api/pr/join" && req.method === "POST") {
    const pid = prPid(body.pid), name = clean(body.name, 16);
    if (pid) { const me = await db.prepare("SELECT name FROM pr_players WHERE code = ?1 AND pid = ?2").bind(code, pid).first(); if (me) return J({ pid, name: me.name, back: true }); }
    if (!name || badText(name)) return E("name_bad");
    const same = await db.prepare("SELECT pid FROM pr_players WHERE code = ?1 AND lower(name) = ?2").bind(code, name.toLowerCase()).first();
    if (same) return body.reclaim === true ? J({ pid: same.pid, name, back: true }) : E("name_taken", 409);
    if (await limited(db, iph, "prjoin", 600)) return E("rate", 429);
    const c = await db.prepare("SELECT COUNT(*) AS n FROM pr_players WHERE code = ?1").bind(code).first();
    if (c && c.n >= G.max + 20) return E("full", 409);   // เกินจำนวนผู้เล่นได้เล็กน้อย (คนที่เกินเป็นผู้ชม)
    const np = hex(12);
    await db.prepare("INSERT INTO pr_players (code, pid, name, joined) VALUES (?1, ?2, ?3, ?4)").bind(code, np, name, now).run();
    await evCount(db, "join:pr_" + st.game);   // สถิติแอดมิน: ผู้เล่นเข้าห้องแยกตามเกม (join:pr = รวมทุกเกม)
    return J({ pid: np, name }, 201);
  }
  if (p === "/api/pr/state" && req.method === "GET") {
    const pid = prPid(url.searchParams.get("pid"));
    const t = await prTick(db, st, G, now); st = t.st; if (!st) return E("not_found", 404);
    const mv = t.mv, ph0 = PR.phase(st, G, now, 0), moved = ph0.sp ? ph0.sp.who.filter(i => mv[i] !== undefined) : [];
    const ph = PR.phase(st, G, now, moved.length), nm = await prNames(db, code, st), i = pid && st.order ? st.order.indexOf(pid) : -1;
    const out = { code, game: st.game, lang: st.lang, o: st.o, ph: ph.ph, end: ph.end, hold: !!ph.hold, g: st.g || 0, now, n: st.n || 0, players: st.order ? st.order.length : nm.all.length, pl: nm.order, moved, who: ph.sp ? ph.sp.who : [], k: ph.sp ? ph.sp.k : null,
      view: st.order ? G.view(st.gs, i, st.ev, ph.ph) : null, board: st.order ? PR.board(st, G, nm.order) : null };
    if (pid) { const me = nm.all.find(x => x.pid === pid); out.me = me ? { name: me.name, i, m: i >= 0 && mv[i] !== undefined ? mv[i] : null } : null; }
    if (ph.ph === "lobby") out.names = nm.all.slice(0, 100).map(x => x.name);
    return J(out);
  }
  if (p === "/api/pr/move" && req.method === "POST") {
    const pid = prPid(body.pid); if (!pid) return E("bad");
    const t = await prTick(db, st, G, now); st = t.st; if (!st) return E("not_found", 404);
    const ph = PR.phase(st, G, now, 0);
    if (ph.ph !== "move" || body.n !== st.n) return E("closed", 409);
    const i = st.order.indexOf(pid); if (i < 0 || !ph.sp.who.includes(i)) return E("not_you", 409);
    let m = body.m;
    if (typeof m === "string") { m = clean(m, 24); if (badText(m)) return E("bad_word"); }
    if (!PR.shape(m) || !G.valid(st.gs, i, m)) return E("bad");
    const r = await db.prepare("INSERT OR IGNORE INTO pr_moves (code, step, pid, m, at) VALUES (?1, ?2, ?3, ?4, ?5)").bind(code, st.n, pid, JSON.stringify(m), now).run();
    if (!(r.meta && r.meta.changes === 1)) return E("locked", 409);
    await prTick(db, st, G, now);   // คนสุดท้ายส่งแล้ว: resolve ทันที
    return J({ ok: true });
  }
  if (p === "/api/pr/host" && req.method === "POST") {
    for (let tries = 0; tries < 3; tries++) {
      if (tries) { st = await prRoom(db, code, now); if (!st) return E("not_found", 404); }
      if (typeof body.key !== "string" || body.key.length !== 32 || (await sha256hex(body.key)) !== st.hk) return E("not_host", 403);
      const act = body.act;
      let evN = 0;
      if (act === "start") {
        if (st.order) return J({ ok: true });
        const ps = ((await db.prepare("SELECT pid FROM pr_players WHERE code = ?1 ORDER BY joined ASC LIMIT ?2").bind(code, G.max).all()).results || []).map(x => x.pid);
        if (ps.length < G.min) return E("few", 409);
        PR.start(st, G, ps, now); evN = ps.length;
      } else if (act === "skip") {
        const ph = PR.phase(st, G, now, 0); if (ph.ph !== "move") return J({ ok: true });
        st.skip = st.n;
      } else if (act === "next") { if (!PR.next(st, now)) return J({ ok: true }); }   // จบตา/จบรอบ: คนคุมกดเล่นตาต่อไป
      else if (act === "again") {   // เล่นอีกรอบในห้องเดิม: ผู้เล่นที่อยู่ในห้องตอนนี้ (สูงสุด G.max) · ล้างการเดินของเกมก่อน
        if (!st.order) return J({ ok: true });
        const ps = ((await db.prepare("SELECT pid FROM pr_players WHERE code = ?1 ORDER BY joined ASC LIMIT ?2").bind(code, G.max).all()).results || []).map(x => x.pid);
        if (ps.length < G.min) return E("few", 409);
        await db.prepare("DELETE FROM pr_moves WHERE code = ?1").bind(code).run();
        PR.again(st, G, ps, rnd32(), now); evN = ps.length;
      } else if (act === "end") st.over = true;
      else if (act === "kick") {
        if (st.order) return J({ ok: false });   // เริ่มเกมแล้วนำออกไม่ได้ (ลำดับผู้เล่นตายตัว)
        const pl = await db.prepare("SELECT pid FROM pr_players WHERE code = ?1 AND name = ?2").bind(code, clean(body.name, 16)).first();
        if (pl) await db.prepare("DELETE FROM pr_players WHERE code = ?1 AND pid = ?2").bind(code, pl.pid).run();
        return J({ ok: !!pl });
      } else return E("bad");
      if (await prSave(db, st)) {
        if (evN) await Promise.all([evCount(db, "play:pr_" + st.game), evAdd(db, "prpl:" + st.game, evN)]);   // สถิติแอดมิน: เกมที่เริ่มเล่นจริง + ผู้เล่น
        if (act === "skip") await prTick(db, st, G, now); return J({ ok: true }); }
    }
    return E("busy", 409);
  }
  return E("not_found", 404);
}
