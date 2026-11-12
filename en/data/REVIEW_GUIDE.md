# Review guide — English CEFR vocab: Thai meaning + example sentence

You review work written by someone else. For each assigned batch NN:
- Source: /home/claude/arcade/en/data/batch/bNN.tsv (id, level, word, pos, note, alt)
- Translation: /home/claude/arcade/en/data/th/bNN.tsv (id<TAB>thai<TAB>example)
- Rules the translator followed: /home/claude/arcade/en/data/TRANSLATE_GUIDE.md

Check EVERY row. Flag only real problems:
1. Thai meaning wrong for this part of speech / note sense, most common sense missing or a rare sense first, unnatural or misspelled Thai, stray Latin letters inside Thai words.
2. Example sentence ungrammatical, unnatural, uses the word in a different part of speech or sense, too hard for the level, or contains anything offensive.
3. Source-data problems (the CEFR list itself has errors): misspelled headwords (e.g. "porten" for portent, "chauffer" for chauffeur), part-of-speech tags that are not real English usage (e.g. "exaggerate" as noun, "latter" as adverb), slurs/offensive words, or entries too obscure/odd to make a fair quiz question.

Output: /home/claude/arcade/en/data/review/bNN.tsv, no header, one line per flagged row:
`id<TAB>action<TAB>thai<TAB>example<TAB>reason`
- action = FIX → give the corrected thai and corrected example (copy the unchanged one if only one is wrong)
- action = SPELL:<correct headword> → source headword misspelled; give thai+example for the correct word
- action = EXCLUDE → entry should not be used in the game (wrong POS, slur, nonsense); thai/example may be empty
If nothing to flag, write an empty file. Do NOT edit th/ or batch/ files.
Report per batch: "reviewed bNN: X FIX, Y SPELL, Z EXCLUDE" plus the 5 most serious problems.
