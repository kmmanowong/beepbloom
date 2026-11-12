// ===================== ใครคือหมาป่า · WEREWOLF (/api/ww/*) =====================
// เกมหมาป่า 5–20 คน · แอปเป็นผู้ดำเนินเกม · บทของทุกคนอยู่ฝั่งนี้เท่านั้น · หน้าเกมได้แค่มุมมองของตัวเองจาก WW.view
// ตาราง (สร้างใน init หลัก): ww_rooms (สถานะทั้งก้อน + rev กันเขียนชน) · ww_seen (เวลาโพลล่าสุดต่อผู้เล่น: ใช้หยุดเกมเมื่อมีคนหลุด/โอนเจ้าของห้อง)
// ตัวตนผู้เล่น = pid ลับ 24 ตัว (เก็บในเครื่อง) · ห้ามคืนตัวตนด้วยชื่อซ้ำ เพราะจะเห็นบทลับของคนอื่นได้
let WW = null;
const WW_TTL = 12 * 36e5;
const wwCode = c => (CODE_RE.test(String(c || "").toUpperCase()) ? String(c).toUpperCase() : null);
const wwPid = p => (/^[a-f0-9]{24}$/.test(String(p || "")) ? String(p) : null);
const wwRnd = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
async function wwRoom(db, code, now) {
  const row = await db.prepare("SELECT data, rev FROM ww_rooms WHERE code = ?1 AND expires > ?2").bind(code, now).first();
  if (!row) return null;
  const st = JSON.parse(row.data); st.rev = row.rev; return st;
}
async function wwSave(db, st, now) {
  const { rev, ...data } = st;
  const r = await db.prepare("UPDATE ww_rooms SET data = ?1, rev = rev + 1, expires = ?4 WHERE code = ?2 AND rev = ?3").bind(JSON.stringify(data), st.code, rev, now + WW_TTL).run();
  if (r.meta && r.meta.changes === 1) { st.rev = rev + 1; return true; }
  return false;
}
async function wwSeen(db, code, pid, now) {
  if (pid) await db.prepare("INSERT INTO ww_seen (code, pid, seen) VALUES (?1, ?2, ?3) ON CONFLICT(code, pid) DO UPDATE SET seen = ?3 WHERE seen < ?3 - 3000").bind(code, pid, now).run();
  const rs = (await db.prepare("SELECT pid, seen FROM ww_seen WHERE code = ?1").bind(code).all()).results || [];
  const m = new Map(rs.map(x => [x.pid, x.seen]));
  if (pid) m.set(pid, now);
  return m;
}
async function wwApi(req, db, url, body, now, iph) {
  if (!WW) WW = makeWW();
  const p = url.pathname.replace(/\/+$/, "");
  if (p === "/api/ww/rooms" && req.method === "POST") {
    const name = clean(body.name, 16); if (!name || badText(name)) return E("name_bad");
    if (await limited(db, iph, "wwmk", 60)) return E("rate", 429);
    if (Math.random() < 0.1) await db.batch([
      db.prepare("DELETE FROM ww_seen WHERE code IN (SELECT code FROM ww_rooms WHERE expires < ?1)").bind(now),
      db.prepare("DELETE FROM ww_rooms WHERE expires < ?1").bind(now),
    ]);
    const pid = hex(12), lang = body.lang === "en" ? "en" : "th", play = body.play !== false;   // play:false = เจ้าของห้องคุมเกมอย่างเดียว ไม่รับบท
    for (let i = 0; i < 8; i++) {
      const code = [...crypto.getRandomValues(new Uint8Array(6))].map(x => ALPH[x % ALPH.length]).join("");
      const me = { pid, name, joined: now };
      const st = { code, lang, created: now, host: pid, players: play ? [me] : [], watch: play ? [] : [{ pid, name, joined: now }], setup: null, opt: { day1: WW.CFG.DAY1 }, g: null };
      const r = await db.prepare("INSERT OR IGNORE INTO ww_rooms (code, data, rev, created, expires) VALUES (?1, ?2, 0, ?3, ?4)").bind(code, JSON.stringify(st), now, now + WW_TTL).run();
      if (r.meta && r.meta.changes === 1) { await wwSeen(db, code, pid, now); return J({ code, pid, name }, 201); }
    }
    return E("busy", 503);
  }
  if (p === "/api/ww/join" && req.method === "POST") {
    const code = wwCode(body.code); if (!code) return E("bad");
    const pid0 = wwPid(body.pid), name = clean(body.name, 16);
    for (let tries = 0; tries < 5; tries++) {
      const st = await wwRoom(db, code, now); if (!st) return E("not_found", 404);
      const me = pid0 && (st.players.find(x => x.pid === pid0) || (st.watch || []).find(x => x.pid === pid0));
      if (me) { await wwSeen(db, code, me.pid, now); return J({ pid: me.pid, name: me.name, back: true }); }
      if (st.g) return E("started", 409);   // เริ่มเกมแล้ว: ล็อกรายชื่อ
      if (!name || badText(name)) return E("name_bad");
      if ([...st.players, ...(st.watch || [])].some(x => x.name.toLowerCase() === name.toLowerCase())) return E("name_taken", 409);
      if (st.players.length >= WW.CFG.MAX) return E("full", 409);
      if (!tries && await limited(db, iph, "wwjoin", 600)) return E("rate", 429);
      const np = hex(12);
      st.players.push({ pid: np, name, joined: now });
      if (await wwSave(db, st, now)) { await wwSeen(db, code, np, now); return J({ pid: np, name }, 201); }
    }
    return E("busy", 409);
  }
  if (p === "/api/ww/state" && req.method === "GET") {
    const code = wwCode(url.searchParams.get("code")); if (!code) return E("bad");
    const pid = wwPid(url.searchParams.get("pid")), lang = url.searchParams.get("lang");
    let st = await wwRoom(db, code, now); if (!st) return E("not_found", 404);
    const member = !!pid && (st.players.some(x => x.pid === pid) || (st.watch || []).some(x => x.pid === pid));
    const screen = !member && url.searchParams.get("screen") === "1";   // จอกลาง: เห็นเฉพาะข้อมูลสาธารณะ · ไม่นับเป็นผู้เล่นออนไลน์
    if (!member && !screen) return J({ code, ph: st.g ? "locked" : "lobby", count: st.players.length, max: WW.CFG.MAX, now });   // คนนอกห้อง: แค่พอให้ตัดสินใจเข้าห้อง
    const seen = await wwSeen(db, code, member ? pid : null, now);
    for (let k = 0; k < 3 && WW.tick(st, now, seen); k++) {
      if (await wwSave(db, st, now)) break;
      st = await wwRoom(db, code, now); if (!st) return E("not_found", 404);
    }
    const v = WW.view(st, member ? pid : null, lang, now, seen); if (screen) v.screen = true;
    return J(v);
  }
  if (p === "/api/ww/act" && req.method === "POST") {
    const code = wwCode(body.code), pid = wwPid(body.pid); if (!code || !pid) return E("bad");
    for (let tries = 0; tries < 6; tries++) {
      const st = await wwRoom(db, code, now); if (!st) return E("not_found", 404);
      if (!st.players.some(x => x.pid === pid) && !(st.watch || []).some(x => x.pid === pid)) return E("no_player", 404);
      const seen = await wwSeen(db, code, pid, now);
      const moved = WW.tick(st, now, seen);
      const wasG = !!st.g, r = WW.act(st, pid, body, now, seen, wwRnd);
      if (r.err) { if (moved) await wwSave(db, st, now); return E(r.err, 409); }
      if (await wwSave(db, st, now)) {
        if (!wasG && st.g) { try { await Promise.all([evCount(db, "play:ww"), evAdd(db, "wwpl", st.g.N)]); } catch (e) { } }
        return J({ ok: true });
      }
    }
    return E("busy", 409);
  }
  return E("not_found", 404);
}
