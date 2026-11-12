# Authoring guide — English grammar & sentence questions (Thai learners)

Read first:
- /home/claude/arcade/en/data/grammar_syllabus.json — topics per CEFR level: [topic_id, Thai description, reference]
- /home/claude/arcade/en/data/pilot_questions.json — 24 accepted examples showing exact format and tone

Write ORIGINAL questions (never copy from textbooks, exam papers or websites). Output JSON Lines (one JSON object per line) to
/home/claude/arcade/en/data/qbank/<LEVEL>_<PART>.jsonl  (e.g. A1_1.jsonl) — you only handle the topics assigned to you

Per topic of your level write exactly 24 items:
- 14 × kind "g" — gap-fill: `q` is an English sentence with exactly one "___" gap; 4 choices that each fit grammatically EXCEPT the tested point.
- 6 × kind "e" — `q` = "เลือกประโยคที่ถูกต้อง" (or a Thai instruction like "เลือกประโยคที่หมายถึง '...'"); 4 full English sentences, exactly one correct.
- 4 × kind "d" — mini dialogue: `q` = "A: ...\nB: ___" (or with ___ inside B's line); choices are B's replies; exactly one natural & correct reply.

Object fields (exact keys):
{"id":"<LEVEL>-<topic_id>-<nn>","lv":"<LEVEL>","topic":"<topic_id>","kind":"g|e|d","q":"...","choices":["CORRECT","wrong1","wrong2","wrong3"],"exp":"Thai explanation"}
- choices[0] is ALWAYS the correct answer (the game shuffles). 4 choices, all different, similar length/shape.
- Exactly ONE defensible answer. Distractors must be clearly wrong for a teacher (avoid answers that are acceptable in some dialect/register). No "both A and B", no "all of the above".
- Distractors should reflect typical Thai-learner errors (missing -s, wrong tense, he/she confusion, adjective vs adverb, article errors, word order, false friends).
- Vocabulary in sentences: at or below the level (A1 = very simple everyday words). Sentence length: A1–A2 ≤ 12 words, B1–B2 ≤ 18, C1–C2 ≤ 25.
- Natural, modern, neutral content (school, work, family, travel, food, hobbies, technology). No real celebrities/brands, no politics/religion, nothing violent or sexual. Vary names (Anna, Ken, Mai, Tom, Lisa, Nok, Sam ...) and topics; avoid repeating the same sentence pattern.
- `exp`: 1–2 short Thai sentences: rule + why the answer fits (English words may appear inside the Thai, like the pilot). Max ~140 characters.
- Use plain ASCII apostrophes/quotes in English text. "\n" only inside dialogue `q`.

When done: validate your file with a script — every line parses, keys exact, 4 unique choices, g-items contain exactly one "___", ids unique, count = 24 × number of topics. Then re-read every item yourself once as a strict English teacher and fix any item with two possible answers or an unnatural sentence.
Report only: "<LEVEL>: N items, T topics" and any topics you found hard.
