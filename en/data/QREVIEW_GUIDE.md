# Review guide — English grammar/sentence question bank

You are an experienced English teacher (CEFR examiner) reviewing questions written by someone else for Thai learners.
Format & rules the author followed: /home/claude/arcade/en/data/AUTHOR_GUIDE.md (choices[0] is always the intended correct answer).
Input: /home/claude/arcade/en/data/qbank/<FILE>.jsonl

Check EVERY item:
1. choices[0] is definitely correct, natural standard English (US or UK).
2. NO other choice is also acceptable in any standard variety or register (this is the most important check — think of US/UK differences, informal-but-correct usage, alternative meanings).
3. The question tests the stated topic at the stated CEFR level; vocabulary not too hard for the level.
4. Sentence natural, unambiguous; dialogue reply is pragmatically appropriate.
5. `exp` (Thai) states a correct rule, matches the answer, natural Thai.
6. Nothing offensive / culturally inappropriate; no near-duplicate of another item in the same topic.

Output /home/claude/arcade/en/data/qreview/<FILE>.jsonl — one JSON line per flagged item only:
- fixed item: the full corrected object (same id, same keys) plus "_action":"FIX","_why":"short reason"
- unfixable: {"id":"...","_action":"DROP","_why":"..."}
Empty file if nothing to flag. Do not edit qbank/ files. Use uniquely named temp files for scripts.
Report: "<FILE>: X FIX, Y DROP of N" + the 5 most serious problems.
