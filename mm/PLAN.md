# จำให้แม่น (MEMORY) · /games/memory · key `mm`

เกมฝึกความจำเล่นคนเดียว เด็กเล่นได้ เล่นในเครื่องล้วน (ไม่มี API) · เล่นออฟไลน์ได้ (อยู่ใน `OFFLINE_GAMES`)

## สถานะ (2026-11-11)
- ✅ เล่นได้ครบ 2 โหมดในพรีวิว (มือถือ 375×812 · iPad 768×1024 · คอม 1440×900) · `python tools/build_locked.py` ผ่าน · `node tools/check_scripts.js` ผ่าน
- ⏳ ยังไม่ deploy ขึ้น prod (ผู้ใช้สั่งเอง)
- ✅ ปกจริงจากผู้ใช้ `mm/art-src/user-2026-11-11/cover.webp` → `python tools/make_cover.py mm/art-src/user-2026-11-11/cover.webp memory memory` (memory-480/800/1280.webp + og-memory.jpg) · อยู่ใน `COVERS`/`MORE_GAMES` · `mm/tools/mm_cover.py` เลิกใช้ (เขียนแค่ mm/cover/legacy-composite.png ไม่ทับปกจริง)
- ✅ ปุ่ม 4 สีโหมดจำลำดับใช้ภาพจากผู้ใช้ `buttons-4.webp` → `python mm/tools/mm_art.py` ตัดเป็น `mm/art/pad-0..3.webp` (0 เขียวมะนาว★1 · 1 น้ำเงิน●2 · 2 ลาเวนเดอร์▲3 · 3 ชมพู◆4 ตรงกับตรรกะเดิม) · build คัดลอกไป /games/mm/ + ?v= · สถานะติด/กด/ผิด/ชี้ปุ่มที่ถูก ทำด้วย CSS filter/scale · เพดาน 400px
- ✅ ซิงก์บัญชี: `/api/sync` เกม `mm` (`mergeMM` ใน auth_server.js · bb_auth.js ส่ง/รับ `mmProg` · หน้าเกมมี bb_auth) · `mmProg` อยู่ใน SAVE_KEYS ของ worker + bb_save (ย้ายเซฟด้วยรหัส)
- ✅ ทางลัด `/memory` (worker SHORT + _redirects) · ชื่อเกมในหน้าแอดมิน (admin_app.js)

## ไฟล์
- `mm_src.html` เปลือกหน้า · `mm_app.js` ตรรกะทั้งหมด · `mm_css.css` หน้าตา (ต่อจาก df_css + jp_css แบบเดียวกับ SPIN THE WHEEL)
- `build.py`: `build_mm()` + `mm_art()` (URL ภาพทุกธีมติด `?v=แฮช` → ฝังเป็น JSON `__MMART__`) · `MM_ICONS` รายชื่อไอคอนธีมไอคอน (คัดลอกไป `/games/mm/ic-*.webp`)
- ลงทะเบียนใน: `links()` · `PATHKEY` · `FILEKEY` · `STAR_POOLS` · hub ItemList · sitemap · `_redirects` (`/memory`) · `OFFLINE_GAMES` + หน้าออฟไลน์ · `content/copy.json` (`pages.mm` th/en) · `hub.src.html` (`MMGAME`, การ์ดเกม id `memory`, ชั้น `quiz`)
- ไฟล์ร่วมที่แก้แบบต่อท้าย: `bb_sfx.js` (เสียงใหม่ `pad` `memMatch` `memMiss` `memWin` `memBad`) · `bb_level.js` (`PROG.mm = "mmProg"`) · `bb_save.js` (`mmProg` ใน KEYS ย้ายเซฟ)

## โหมด
1. **จับคู่การ์ด**: 3×4 (6 คู่) · 4×4 (8) · 4×5 (10) · 6×6 (18) · เปิดทีละ 2 ใบ · ไม่ตรงคว่ำกลับใน 1 วิ (แตะใบถัดไปได้เลยไม่ต้องรอ) · จับเวลาเริ่มที่การ์ดใบแรก หยุดเมื่อแท็บถูกซ่อน
   - ครั้งที่เปิด = จำนวนคู่ที่เปิด (2 ใบ = 1 ครั้ง) · ดาว: ≤1.5×คู่ = 3 · ≤2.2×คู่ = 2 · นอกนั้น 1
   - คะแนน = 1000×ตัวคูณระดับ×(คู่/ครั้ง) + โบนัสเวลา (คู่×5 − วินาที)×10×ตัวคูณ · ตัวคูณ 1 / 1.5 / 2 / 3.5
   - การ์ดขนาดตามจอ (`layoutGrid`): เต็มความกว้างแต่ไม่เกินความสูงจอ · เพดาน 124/112/92px (iPad/คอมไม่ใหญ่เว่อร์) · จอกว้างวางแถวยาวแนวนอน (4×3, 5×4)
2. **จำลำดับ**: ปุ่ม 4 สี (เขียวมะนาว/น้ำเงิน/ลาเวนเดอร์/ชมพู) มีรูปทรง ★●▲◆ ช่วยคนตาบอดสี · โน้ต มี-ซอล-โด-มี · ลำดับเพิ่มทีละ 1 (seed เดิม) · ไฟเร็วขึ้นเรื่อย ๆ · กดผิด = จบ พร้อมกะพริบปุ่มที่ถูก · แป้น 1–4 / Q W A S
   - เสียง/ไฟตอนโชว์ลำดับกับตอนผู้เล่นกดยาวเท่ากัน (`noteMs(n)` = 380→240ms ตามความยาวลำดับ) · เสียง `pad` เป็นโมโน: กดใหม่ระหว่างโน้ตเดิม = เฟดโน้ตเดิมออก ~10ms ไม่ซ้อน/ไม่คลิก · ไฟติดได้ทีละปุ่ม

## ธีมการ์ด (ภาพที่เว็บมีอยู่แล้ว)
| key | ภาพ | หลังการ์ด | ภาพสูงสุด |
|---|---|---|---|
| sk | ประทัดป่วน สงกรานต์ `sk-t0..12` (ยืม `wat-*` เมื่อไม่พอ) | `sk-back` | 26 |
| wat | ประทัดป่วน งานวัด `wat-t0..12` (ยืม `sk-*`) | `wat-back` | 26 |
| paw | ไพ่ ROUND PAW PARTY: A K Q J ก่อน แล้วไพ่เลข | `pc/cards/back` | 52 |
| sprout | มาสคอตต้นกล้า `pc/art/m1..13` | `pc/art/card-back` | 13 → เล่น 6×6 ไม่ได้ (ปุ่มจาง) |
| icons | ไอคอนแบรนด์ 34 แบบ (`MM_ICONS`) | ดาวเขียวมะนาว CSS | 34 |

## ระบบที่ต่อแล้ว
- สถิติในเครื่อง `mmProg`: `best[ระดับ]={s,t,m,st}` · `seq` ยาวสุด · `runs` · `pairs` · `daily` · ธีม/ระดับล่าสุด
- **ชาเลนจ์รายวัน** (เวลาไทย, `BBLevel.dayKey`): จับคู่ 4×4 seed `d<วันที่>` ธีมหมุนตามวัน · จำลำดับ seed `s<วันที่>` · รอบแรกของวันเท่านั้นที่บันทึก (`daily["YYYY-MM-DD"]`, `daily["YYYY-MM-DD:seq"]`) · สตรีคนับวันติดกัน
- **BBLevel**: นับเป็นเกมที่เคยเล่น (+50) และ daily (+30/วัน) · หน้าผลแสดงแถบ Beepbloom Level ก่อน/หลัง
- **BBResult**: หน้าผลกลาง (ธีม `t-mm`) · มาสคอตต้นกล้าตามผลงาน · เทียบสถิติ · เป้าหมายถัดไป · การ์ดแชร์ PNG 4:5 / 9:16 (วาดด้วย canvas)
- **ท้าเพื่อน**: ลิงก์ `?c=m.<ระดับ>.<ธีม>.<seed>.<วินาที>.<ครั้ง>` / `?c=s.<seed>.<ความยาว>` → เพื่อนได้กระดาน/ลำดับเดียวกัน + การ์ด "เพื่อนท้าคุณ!" · ผลบอกชนะ/แพ้
- `beepbloom:progress` event (ให้ระบบบัญชีซิงก์ถ้ามี) · `/api/ev` นับเหตุการณ์ `mm:*` เฉพาะเว็บจริง
- prefers-reduced-motion: ไม่มีพลิก/เด้ง/สั่น · ไฟจำลำดับยังกะพริบ (เป็นตัวเกม) แต่ไม่ย่อขยาย

## งานต่อ (ยังไม่ทำ)
- ทดสอบ prefers-reduced-motion บนเครื่องจริง (พรีวิวจำลองไม่ได้ · โค้ด/CSS รองรับแล้ว)
- ทดสอบซิงก์บัญชีบน stg หลัง deploy (พรีวิวไม่มี API)
- อาจย้ายไปชั้น "เกมเล่นคนเดียว" บนหน้าแรก ถ้าเซสชันหลักสร้างชั้นนี้
- offline pack ใหญ่ ~3.4 MB (ภาพไพ่ pc + ประทัด fp ทั้งชุด) · ถ้าต้องการเบาลง ให้กรอง URL ใน `build_sw` เฉพาะเกมนี้

## Prompt ภาพปก (16:9, 1280×720) · ให้สไตล์เดียวกับปกเกมอื่นของ Beepbloom
> Cute 3D game cover illustration, 16:9. Dark near-black background (#07080F) with soft lime (#D4FF2E) and electric blue (#2A45FF) glows and lavender (#B9A6FF) sparkles. Center: the pearl-white Beepbloom star mascot (glossy, pastel iridescent, big happy eyes, winking) holding up two matching playing cards that glow, with a lightbulb sparkle above its head. Around it, a neat grid of face-down cards floating at an angle, a few flipped open showing simple matching pictures (a heart, a sun, a fox). Lower right: four rounded glowing buttons in lime, blue, lavender and pink lighting up in sequence with little music notes. Big bold rounded title text at the top: "จำให้แม่น" and smaller "MEMORY" below it in lime. Playful, kid-friendly, clean, high contrast, soft studio lighting, no other logos, no real brand names.

ภาพแชร์ (og-memory.jpg 1200×630): ใช้องค์ประกอบเดียวกัน วางชื่อเกมซ้าย มาสคอต+การ์ดขวา เว้นขอบ 60px
