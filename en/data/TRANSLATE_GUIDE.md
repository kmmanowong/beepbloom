# Thai translation guide — English CEFR vocabulary (A1–C2)

Input: /home/claude/arcade/en/data/batch/bNN.tsv (header: id, level, word, pos, note, alt). `note` (if any) pins the intended sense; `alt` = other spellings (UK/US).
Output: /home/claude/arcade/en/data/th/bNN.tsv — one line per input row: `id<TAB>thai<TAB>example`, NO header, same order, every id exactly once.

Column 2 — thai: the Thai meaning for THIS part of speech (and the `note` sense if given).
- Short, dictionary-style, natural Thai that a Thai learner recognises. 1–3 senses separated by "; ", most common first. Max ~50 characters.
- Match the part of speech: verb → Thai verb ("วิ่ง"), noun → noun ("การวิ่ง" only if the noun is the action), adjective → adjective ("สวย; งดงาม"), adverb → "อย่าง…" / "…มาก" as natural.
- Function words (determiner, preposition, pronoun, modal, be-verb, conjunction, contraction like 'm, 're): give the Thai function in brackets, e.g. a → "(คำนำหน้านาม) หนึ่ง; อัน", 'm → "(ย่อจาก am) เป็น; อยู่; คือ", can → "สามารถ; …ได้".
- Thai only in this column: no English letters (except unavoidable abbreviations like DNA, CEO), no transliteration unless the Thai loanword is the normal word (e.g. "คอมพิวเตอร์", "ไอศกรีม" are fine).
- Never leave blank, never write "ไม่ทราบ".

Column 3 — example: ONE short natural English example sentence (4–12 words) that uses the word in exactly this part of speech/sense, at roughly the word's CEFR level or easier. Original sentences only (do not copy dictionary examples). No names of real celebrities/brands. Plain ASCII apostrophes/quotes.
- For contractions use them naturally ("I'm hungry.").

Style examples:
10004	(คำนำหน้านามเอกพจน์) หนึ่ง	She has a cat.
20431	ซื่อสัตย์	He is an honest man.
30612	ชักชวน; โน้มน้าว	She persuaded me to join the club.
60001	ละทิ้ง; สละ (ตำแหน่ง สิทธิ์)	The king abdicated the throne.

Write the file with a script or the Write tool, then verify: line count = input rows minus header, ids identical and in order, every line has 3 tab-separated fields with Thai in field 2 and English in field 3. Report only "done bNN <count>" plus up to 8 rows you were unsure about.
