# Thai translation guide for HSK vocab batches

Input: /home/claude/arcade/hsk/data/batch/bNN.tsv (header: id, level, word, pinyin, pos, note, english).
Output: /home/claude/arcade/hsk/data/th/bNN.tsv — one line per input row, `id<TAB>thai`, NO header, same order, every id exactly once.

Rules
- Translate from the CHINESE word (its real meaning as used in modern Mandarin). The English column comes from the PDF and is often terse, oddly capitalised or wrong; use it only as a hint. If English is wrong, follow the Chinese.
- Thai only: no Chinese characters, no English words (acronyms like DNA/GDP are OK), no pinyin.
- Short, dictionary-style, natural Thai a learner would recognise. 1–3 senses separated by "; " most common first. Keep under ~60 characters.
- Use parentheses for brief context: e.g. "(ลักษณนาม) ตัว; ใบ", "(คำช่วย) แสดงการกระทำเสร็จสิ้น", "หวี (ผม)".
- Measure words (量 / 量词): start with "(ลักษณนาม)" and give the Thai classifier sense, e.g. 本 → "(ลักษณนาม) เล่ม (หนังสือ)".
- Particles / function words: describe the function, e.g. 吧 → "คำช่วยท้ายประโยคแสดงการชักชวนหรือคาดคะเน".
- Chengyu / 4-character idioms: give the meaning in natural Thai (not a word-by-word gloss), optionally a Thai idiom equivalent.
- Proper nouns: Thai transliteration/common Thai name (e.g. 长城 → กำแพงเมืองจีน).
- Words that are near-synonyms of each other still need translations; distinguish nuance when easy (e.g. formal vs colloquial).
- Never write "ไม่ทราบ", "??", or leave blank. If unsure, give your best, most common meaning.

Style examples (already accepted):
10001	รัก; ชอบ
10005	คำช่วยท้ายประโยคแสดงการชักชวนหรือคาดคะเน
70103	รับประกัน (ซ่อมฟรี)
73808	หวี (ผม)
73911	โดยพลการ; แอบทำเอง
73914	คิดหน้าคิดหลัง; ครุ่นคิดไปมา

Write the output file with a script or the Write tool, then verify: line count equals input rows minus header, ids match input exactly, no line lacks Thai text. Report only "done bNN <count>" plus any rows you were unsure about (max 10).
