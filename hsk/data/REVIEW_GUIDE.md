# Thai translation review guide (HSK vocab)

You are reviewing translations written by someone else. For each assigned batch NN:
- Source: /home/claude/arcade/hsk/data/batch/bNN.tsv (id, level, word, pinyin, pos, note, english — English from the PDF, may be terse or wrong)
- Translation: /home/claude/arcade/hsk/data/th/bNN.tsv (id<TAB>thai)
- Rules the translator followed: /home/claude/arcade/hsk/data/TRANSLATE_GUIDE.md

Check EVERY row against the Chinese word (not just the English). Flag a row only if it is actually a problem:
- wrong meaning, or the most common meaning missing / a rare sense listed first
- mistranslated because the PDF English was misleading (e.g. capitalised fragments, wrong part of speech)
- measure word not marked "(ลักษณนาม)" or wrong classifier sense; particle function described wrongly
- chengyu translated word-by-word instead of its real meaning
- awkward/unnatural Thai, typo, wrong Thai spelling, English/Chinese text left in
- too long (>70 chars) or vague to the point a learner can't tell it apart from a different word

Do NOT rewrite rows that are already fine; style differences are not errors.

Output: /home/claude/arcade/hsk/data/review/bNN.tsv with lines `id<TAB>corrected thai<TAB>short reason (Thai or English)`, no header. If no corrections, write an empty file. Do NOT edit th/ files.
Report: "reviewed bNN: X corrections" per batch, plus the 5 most serious errors you found.

Note: source-word typos from the PDF (口 shown as 又, 撒 as 撤, 机动 as 激动) have already been fixed in hsk_words.json; the batch files may still show the old characters. Translations of those ids are handled separately — don't flag them. If you notice any OTHER row where the Chinese characters clearly don't match the pinyin/English (a different word was extracted), list it in your report as "SOURCE?: id word pinyin → probable word".
