// ===================== WHO LIED? (/api/wl/*) =====================
// เกมสืบสวน 4–12 คน · ข้อมูลคดีและเฉลยอยู่ฝั่งนี้เท่านั้น (wl_cases.js ไม่ถูกรวมเข้าหน้าเกม) · หน้าเกมได้แค่มุมมองของตัวเองจาก WL.view
// ตาราง (สร้างใน init หลัก): wl_rooms (สถานะทั้งก้อน + rev กันเขียนชน) · wl_seen (เวลาโพลล่าสุดต่อผู้เล่น: ใช้หยุดเกมเมื่อมีคนหลุด/โอนเจ้าของห้อง)
// ตัวตนผู้เล่น = pid ลับ 24 ตัว (เก็บในเครื่อง) · ห้ามคืนตัวตนด้วยชื่อซ้ำ เพราะจะเห็นบทลับของคนอื่นได้
let WL = null;
const WL_TTL = 12 * 36e5;
const wlCode = c => (CODE_RE.test(String(c || "").toUpperCase()) ? String(c).toUpperCase() : null);
const wlPid = p => (/^[a-f0-9]{24}$/.test(String(p || "")) ? String(p) : null);
const wlRnd = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
async function wlRoom(db, code, now) {
  const row = await db.prepare("SELECT data, rev FROM wl_rooms WHERE code = ?1 AND expires > ?2").bind(code, now).first();
  if (!row) return null;
  const st = JSON.parse(row.data); st.rev = row.rev; return st;
}
async function wlSave(db, st, now) {
  const { rev, ...data } = st;
  const r = await db.prepare("UPDATE wl_rooms SET data = ?1, rev = rev + 1, expires = ?4 WHERE code = ?2 AND rev = ?3").bind(JSON.stringify(data), st.code, rev, now + WL_TTL).run();
  if (r.meta && r.meta.changes === 1) { st.rev = rev + 1; return true; }
  return false;
}
async function wlSeen(db, code, pid, now) {
  if (pid) await db.prepare("INSERT INTO wl_seen (code, pid, seen) VALUES (?1, ?2, ?3) ON CONFLICT(code, pid) DO UPDATE SET seen = ?3 WHERE seen < ?3 - 3000").bind(code, pid, now).run();
  const rs = (await db.prepare("SELECT pid, seen FROM wl_seen WHERE code = ?1").bind(code).all()).results || [];
  const m = new Map(rs.map(x => [x.pid, x.seen]));
  if (pid) m.set(pid, now);
  return m;
}
async function wlApi(req, db, url, body, now, iph) {
  if (!WL) WL = makeWL(makeWLCases(), WL_CHARS);
  const p = url.pathname.replace(/\/+$/, "");
  if (p === "/api/wl/rooms" && req.method === "POST") {
    const name = clean(body.name, 16); if (!name || badText(name)) return E("name_bad");
    if (await limited(db, iph, "wlmk", 60)) return E("rate", 429);
    if (Math.random() < 0.1) await db.batch([
      db.prepare("DELETE FROM wl_seen WHERE code IN (SELECT code FROM wl_rooms WHERE expires < ?1)").bind(now),
      db.prepare("DELETE FROM wl_rooms WHERE expires < ?1").bind(now),
    ]);
    const pid = hex(12), lang = body.lang === "en" ? "en" : "th", play = body.play !== false;   // play:false = เจ้าของห้องคุมเกมอย่างเดียว ไม่รับบท
    for (let i = 0; i < 8; i++) {
      const code = [...crypto.getRandomValues(new Uint8Array(6))].map(x => ALPH[x % ALPH.length]).join("");
      const me = { pid, name, ch: null, ready: false, joined: now };
      const st = { code, lang, created: now, host: pid, players: play ? [me] : [], watch: play ? [] : [{ pid, name, joined: now }], caseId: "case01", played: [], g: null };
      const r = await db.prepare("INSERT OR IGNORE INTO wl_rooms (code, data, rev, created, expires) VALUES (?1, ?2, 0, ?3, ?4)").bind(code, JSON.stringify(st), now, now + WL_TTL).run();
      if (r.meta && r.meta.changes === 1) { await wlSeen(db, code, pid, now); return J({ code, pid, name }, 201); }
    }
    return E("busy", 503);
  }
  if (p === "/api/wl/join" && req.method === "POST") {
    const code = wlCode(body.code); if (!code) return E("bad");
    const pid0 = wlPid(body.pid), name = clean(body.name, 16);
    for (let tries = 0; tries < 5; tries++) {
      const st = await wlRoom(db, code, now); if (!st) return E("not_found", 404);
      const me = pid0 && (st.players.find(x => x.pid === pid0) || (st.watch || []).find(x => x.pid === pid0));
      if (me) { await wlSeen(db, code, me.pid, now); return J({ pid: me.pid, name: me.name, back: true }); }
      if (st.g) return E("started", 409);   // เริ่มคดีแล้ว: ล็อกรายชื่อ
      if (!name || badText(name)) return E("name_bad");
      if ([...st.players, ...(st.watch || [])].some(x => x.name.toLowerCase() === name.toLowerCase())) return E("name_taken", 409);
      if (st.players.length >= WL.CFG.MAX) return E("full", 409);
      if (!tries && await limited(db, iph, "wljoin", 600)) return E("rate", 429);
      const np = hex(12);
      st.players.push({ pid: np, name, ch: null, ready: false, joined: now });
      if (await wlSave(db, st, now)) { await wlSeen(db, code, np, now); return J({ pid: np, name }, 201); }
    }
    return E("busy", 409);
  }
  if (p === "/api/wl/state" && req.method === "GET") {
    const code = wlCode(url.searchParams.get("code")); if (!code) return E("bad");
    const pid = wlPid(url.searchParams.get("pid")), lang = url.searchParams.get("lang");
    let st = await wlRoom(db, code, now); if (!st) return E("not_found", 404);
    const member = !!pid && (st.players.some(x => x.pid === pid) || (st.watch || []).some(x => x.pid === pid));
    const screen = !member && url.searchParams.get("screen") === "1";   // จอกลาง: เห็นเฉพาะข้อมูลสาธารณะ (เหมือนที่ทุกคนในห้องเห็น) · ไม่นับเป็นผู้เล่นออนไลน์
    if (!member && !screen) return J({ code, ph: st.g ? "locked" : "lobby", count: st.players.length, max: WL.CFG.MAX, now });   // คนนอกห้อง: แค่พอให้ตัดสินใจเข้าห้อง
    const seen = await wlSeen(db, code, member ? pid : null, now);
    for (let k = 0; k < 3 && WL.tick(st, now, seen); k++) {
      if (await wlSave(db, st, now)) break;
      st = await wlRoom(db, code, now); if (!st) return E("not_found", 404);
    }
    const v = WL.view(st, member ? pid : null, lang, now, seen); if (screen) v.screen = true;
    return J(v);
  }
  if (p === "/api/wl/act" && req.method === "POST") {
    const code = wlCode(body.code), pid = wlPid(body.pid); if (!code || !pid) return E("bad");
    for (let tries = 0; tries < 6; tries++) {
      const st = await wlRoom(db, code, now); if (!st) return E("not_found", 404);
      if (!st.players.some(x => x.pid === pid) && !(st.watch || []).some(x => x.pid === pid)) return E("no_player", 404);
      const seen = await wlSeen(db, code, pid, now);
      const moved = WL.tick(st, now, seen);
      const wasG = !!st.g, r = WL.act(st, pid, body, now, seen, wlRnd);
      if (r.err) { if (moved) await wlSave(db, st, now); return E(r.err, 409); }
      if (await wlSave(db, st, now)) {
        if (!wasG && st.g) { try { await Promise.all([evCount(db, "play:wl"), evAdd(db, "wlpl", st.g.N)]); } catch (e) { } }
        return J({ ok: true });
      }
    }
    return E("busy", 409);
  }
  return E("not_found", 404);
}
