# เกมไพ่หลายมือถือใน Party Rooms (pr/) · วิธีเขียนเกมใหม่

อ่านก่อน: `pr/PLAN.md` · `pr/pr_room.js` (สัญญาของแกนเกม G) · `pr/pr_server.js` · `pr/pr_shell.js` (เปลือกหน้า: ห้อง/QR/จอใหญ่ ?screen=1/คนคุม) · ตัวอย่างที่มีไพ่ในมือเป็นความลับ: `pr/games/kg/` (kg_core.js, kg_ui.js, kg_css.css) · ตัวอย่างผลัดตาทีละคน + บทลับ: `pr/games/fr/`

## ไฟล์ที่ต้องเขียน (เฉพาะโฟลเดอร์ของเกมตัวเอง ห้ามแก้ไฟล์อื่น)
- `pr/games/<key>/<key>_core.js` → `function make<KEY>Core()` คืน { key, min, max, CFG, opts, init, step, valid, resolve, view, scores, revealMs, bot } ตาม pr_room.js · ลงท้าย `if (typeof module === "object" && module.exports) module.exports = make<KEY>Core;`
- `pr/games/<key>/<key>_ui.js` → `const GM = {...}` แบบ kg_ui.js (key, slug, icon, make, optsDef, optsHTML/optsBind/optsRead/optsLine, label, okLabel, render(c), bind(c), fx(c), rulesArt, I:{th,en})
- `pr/games/<key>/<key>_css.css` (ขึ้นต้น selector ด้วย .<key>- )
- `pr/games/<key>/<key>_sim.js` → จำลองเกมทั้งเกมด้วยบอทผ่าน PR (pr_room.js) หลายจำนวนผู้เล่น หลาย seed: ตรวจว่าจบเกมได้เสมอ, valid/bot สอดคล้อง, view(i) ไม่มีไพ่ในมือคนอื่น, view(-1) (จอใหญ่) ไม่มีไพ่ในมือใคร · รัน: node pr/games/<key>/<key>_sim.js
- ผู้ประสานงานจะเพิ่มทะเบียนใน build.py, content/copy.json และหน้า hub เอง (บอก slug, ชื่อ, min/max, ไอคอนในรายงาน)

## กติกาการทำ
- ไม่มีเงินจริง · คะแนนเป็นแต้ม + ตัวเลือก "โทษวงเหล้า" (opts.sip = true/false, ค่าเริ่ม false): เมื่อเปิด จบแต่ละตา/รอบให้แสดงว่าใครต้อง "จิบ/ดื่ม" กี่ครั้งตามผล (เขียนข้อความ ‘ดื่มอย่างรับผิดชอบ น้ำเปล่าก็ได้’ ในกติกา) · เมื่อปิด แสดงแค่แต้ม
- เซิร์ฟเวอร์เป็นคนสับ/แจกไพ่ (สับจาก seed ใน G.init / G.resolve) · ไพ่ในมือส่งให้เจ้าของผ่าน view(gs,i) เท่านั้น · จอใหญ่ (i = −1) เห็นเฉพาะไพ่บนโต๊ะ/ไพ่ที่เปิดแล้ว
- ไพ่ใช้รหัสแบบ ROUND PAW PARTY: แต้ม A 2–10 J Q K + ดอก H D C S เช่น "AS", "10H", "KC" · หลังไพ่ "back" · ภาพ: `"__PCCARDS__" + code + ".webp?v=20261109"` (build แทน __PCCARDS__ ให้) · ภาพสัดส่วน 5:7
- รองรับมือถือแนวตั้งเป็นหลัก ไพ่ในมือเรียงซ้อนกันอ่านได้ แตะเลือกได้ (ปุ่มใหญ่พอ) · ไม่ใช้สีอย่างเดียวบอกสถานะ · จอใหญ่จัดวางเหมือนโต๊ะ
- ข้อความ 2 ภาษา th/en ครบใน GM.I (หน้าแรก: title, tagline, pitch 3 ข้อ, how 4–6 ข้อ, scoreRule, tips 3–4 ข้อ)
- เขียนกติกาตามแบบที่คนไทยเล่นกันทั่วไป · ถ้ากติกามีหลายสำนัก เลือกแบบที่นิยมที่สุดแล้วระบุใน how · ค้นเว็บเพื่อตรวจกติกาได้
- ผลัดตาทีละคน: step() คืน {k, ms, who:[i]} · พร้อมกัน: who = ทุกคน · มีเวลาต่อตา (ms) และ bot()/การเดินอัตโนมัติเมื่อหมดเวลา (เลือกการเดินที่ปลอดภัย) เพื่อไม่ให้เกมค้าง
- โค้ดแนวเดียวกับ kg (บรรทัดยาวกระชับ คอมเมนต์ภาษาไทยสั้น ๆ)

## ส่งงาน
- `node pr/games/<key>/<key>_sim.js` ผ่าน · รายงาน: key, ชื่อไทย/อังกฤษ, slug แนะนำ, min/max ผู้เล่น, ไอคอน, กติกาที่เลือก, ตัวเลือก (opts), ข้อจำกัด
