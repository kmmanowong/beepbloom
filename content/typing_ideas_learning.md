# Typing Game Concepts: Learning Lens

Goal: players should finish with real touch typing (home row, correct fingers, accuracy first, then speed) and see proof that they improved. Shared base for all three ideas: static JSON lesson packs per layout (`th-kedmanee`, `en-qwerty`), a per-key stats model (accuracy, median latency, error-confusion pairs) stored locally and synced with Google login, and server checks on keystroke-timing logs (WPM ceiling, latency variance, sequence hash).

**Thai correctness rule (all concepts):** compare by keystroke sequence, not by rendered glyph. Each target is pre-tokenised into expected key presses (base + shift layer), so ่ / ้ / ิ / ั are judged on their own and order errors (vowel before tone mark) show up. Normalise Unicode (NFC) before comparing the final string.

---

## 1. Sprout Garden / สวนต้นกล้า

**Hook:** Every key is a seed. Type it cleanly and it grows. Weak keys wilt until you nurse them back.

- **Core loop:** 2–3 min lesson → drill → mini test → garden updates (each key is a plant whose health = rolling accuracy × speed).
- **Curriculum:** Classic incremental unlocks. TH: ฟ ห ก ด ่ า ส ว → ี เ / ้ ร น → top row → bottom row → shift layer (tone marks, ฯ, rare consonants) last. EN: asdf jkl; → e i r u → … Unlock a new key only at ≥95% accuracy on the current set. Adaptive drills: 60% current keys, 40% from the 3 weakest keys plus their confusion partners (e.g. ด/ก, ่/้).
- **What they type:** Key drills → pseudo-words → real words drawn only from unlocked keys (filtered from the Thai and English word lists) → short sentences.
- **Feedback:** On-screen keyboard with finger colour zones; the next key glows; after an error, a ghost hand shows the correct finger. End-of-lesson heatmap colours keys by error rate, and the garden view mirrors the heatmap.
- **Metrics:** Accuracy (gate), net WPM, consistency (stdev of inter-key latency), per-key mastery %.
- **Modes:** Path = garden plots as units with 1–3 stars (★ ≥90% acc, ★★ ≥95%, ★★★ ≥98% + target WPM). Daily = the same drill text for everyone, built from the most-missed keys across all players that day. Speed = 60 s on unlocked keys only. Duel = race the same text, with an accuracy multiplier on the score.
- **Mobile:** "Keyboard Map" mode: tap the right key and finger on a picture of the layout (learning position/finger knowledge), plus lesson preview and garden. Progress shows "Learn" stars only, and a "Play on computer for full stars" banner deep-links via QR.
- **Progression:** Garden fills in, sprout mascot outfits per row mastered, streaks.
- **Risks:** Feels slow and "school-like" in the early lessons. Thai shift-layer lessons are fiddly to author.
- **Effort:** **M** (mostly content and the keyboard component).

## 2. Word Lab / ห้องแล็บคำศัพท์

**Hook:** Learn English vocabulary and typing at the same time, by CEFR level.

- **Core loop:** See a Thai meaning or picture prompt → type the English word (or the Thai word for Thai mode) → reveal → spaced repetition.
- **Curriculum:** Two tracks, interleaved. Typing track: the key unlock state from Concept 1 decides which words can appear. Vocab track: ENGLISH QUIZ A1→C2 units. Short A1 words fit early key sets. Adaptive: words containing weak keys get boosted, and missed words go to the Word Book.
- **What they type:** Single words, then collocations, then example sentences from the existing vocab JSON (reused, so no Worker growth).
- **Feedback:** Letter-level colouring, finger hint on hesitation >1.5 s, and an end heatmap plus a "keys that cost you words" list.
- **Metrics:** Words/min, accuracy, recall rate, per-key accuracy.
- **Modes:** Path = CEFR units with stars. Daily = 20 shared words. Speed = 60 s word sprint. Duel = same word list, and first to type it correctly takes the point.
- **Mobile:** Fully playable with the soft keyboard as a *vocab/spelling* game, scored on a separate mobile leaderboard. No typing stars on phones.
- **Progression:** Shared Word Book and CEFR badges with ENGLISH QUIZ.
- **Risks:** Two goals compete, so typing technique may be under-taught. Recall pauses distort WPM, so use typing-only timing (from first keypress).
- **Effort:** **S–M** (high reuse).

## 3. Rhythm Rail / รางจังหวะ

**Hook:** Type on the beat. Steady rhythm beats frantic speed.

- **Core loop:** Characters scroll along a rail toward a hit line at a set BPM. Hit each on the beat. The BPM rises only when accuracy and evenness hold.
- **Curriculum:** Same key order as Concept 1, but tempo-gated (start at 20 WPM-equivalent). Weak keys and bigrams (e.g. ก่, ที่, "th", "ing") get extra beats in the pattern generator.
- **What they type:** Rhythmic key patterns → common bigrams/trigrams → frequent Thai and English words.
- **Feedback:** Synth tones per finger (pitched by hand/finger), early/late timing marks, finger-zone keyboard, and an error plus timing heatmap.
- **Metrics:** Accuracy, consistency (the core score), sustained BPM, WPM.
- **Modes:** Path = tempo stages. Daily = shared track seed. Speed = endless accelerate. Duel = same track, highest combo × accuracy wins.
- **Mobile:** Not offered, apart from a tap-rhythm warm-up demo.
- **Risks:** Latency and timing jitter across devices. Tempo pressure can push players back to hunt-and-peck. Rhythm games split audiences.
- **Effort:** **L** (timing engine, audio sync, tuning).

---

## Recommendation

**Ship Sprout Garden first.** It is the only concept that really teaches touch typing from zero, and it builds the shared base that the other two need: lesson JSON, the Thai keystroke tokeniser, the per-key stats model, the finger-zone keyboard and the heatmap. Launch with English QWERTY rows plus the Thai home row and top row, then add the Thai shift layer in a follow-up.

**Next, ship Word Lab** as a cheap retention add-on that reuses the CEFR data and the Word Book. Keep Rhythm Rail as a later "advanced" mode once the consistency metrics are proven.

**Watch these:** Thai combining-mark validation (unit-test the tokeniser against a Kedmanee map), and anti-cheat for scores that come from typed input.
