# lit2 fact-check notes (fcL2) — folk + spirit -> lit2.json (lit-091..lit-146)
Inputs: scratchpad lit2/done/{folk,folk.alt,spirit,spirit.alt}.json. Build script: scratchpad fcL2/build.py
Status: DONE. 56 kept (folk 38 = lit-091..128, spirit 18 = lit-129..146). tk_pack: 0 errors, no warnings for lit2.

Drops (100 candidates -> 56):
- Rules/boundary: folk 120/121 (พระร่วง), 118/119 (ผาแดง), 124/125 (นางผมหอม), folk 117 + alt 111 (เซียงเมี่ยง), spirit 173 (ภาคไหน)
- Already in lit.json: lit-029 พวงมาลัย (F099, A094), lit-030 ชาดก (A124), lit-028 เจ้าเงาะ (A093)
- Already in culture: culture-036 แม่ย่านาง (alt S174), culture-111 แม่ซื้อ (S179 แม่วี)
- Weak/conflicting sources: F115 หม้อครอบหัว (laonitan only), F116 เณรน้อย (en.wiki says a reincarnated young man beats him; versions differ), alt S180 ผาม (not in source), alt S170 นางตานีชุดเขียว (wiki only, vague), alt S178 ปั้นเหน่ง (versions differ)
- Duplicates (kept the better-sourced one): ปลาบู่/โพธิ์/มะเขือ/นกแขกเต้า, ตะเภาทอง, นนทบุรี, พันธุรัต, ตีคลี, ผอบ, ตา, ว่าว, สุเมรุ, พิกุลทอง, กระหัง, เปรต, มหาบุศย์, มะนาว, ชุ่ม, ผีมดผีเม็ง, นายมาก
- Answer gives away another item / too many per tale: F091 เอื้อย (other questions name her), alt 097 พระรถเสน, alt 100 พิจิตร, alt 113 วิมาลา, alt 120 อาจารย์คง, F113 เรือเหาะ, alt 168 ต้นตาล

Fixes: removed unsupported exp claims (วัดบางไกรใน, หน้าม้าถูกเผา, ยักษ์พาลราช, มุจลินทร์ parentage, ฝันร้าย/จำศีล), RID wording มือเท่าใบตาล,
spelling ท้าวสัณนุราช, rewrote ฤๅษีแปลงสาร options to match m-culture, removed "ส่งเสด็จ", removed region framing from ผีมดผีเม็ง/ผีโพง,
hints reordered where hint 1 gave the answer away (ตานี, พิกุลทอง, พราย), removed a hint that revealed culture-097 (ตะเคียนทำเรือ).
Answer positions balanced 14/14/14/14.
