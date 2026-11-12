# Beepbloom Typing Games: Social / Competitive / Content Concepts

Shared constraints for all three: original or public-domain text only (สุภาษิต, everyday phrases, Beepbloom vocab lists, original mascot lines). Thai (Kedmanee) and EN tracks. Paste is blocked (`beforeinput`/`paste` cancel). The client sends a compact keystroke log (char + delta ms); the Worker re-scores it and rejects sub-human intervals or impossibly even timing. Content ships as small static JSON packs, loaded lazily so the Worker bundle does not grow.

---

## 1. Sprout Race / แข่งพิมพ์ต้นกล้า

**Hook:** Race your friends' ghost sprouts across the same sentence, even when they played hours ago.

- **Core loop:** Type a 3-5 line passage. Your sprout runs a track while ghost sprouts replay other players' recorded keystroke timelines. Finish, see your placing, then rematch or share.
- **Content:** Thai proverbs with a one-line meaning shown at the end, and short original "mascot diary" lines. EN: public-domain aphorisms.
- **Scoring / anti-cheat:** Net WPM (TH: characters/5, counting graphemes so combining vowels and tone marks are handled correctly) x accuracy². The server stores the keystroke log and that log *is* the ghost, so a forged log would have to look plausible when replayed. A ghost is published only after it passes validation.
- **Social:** Ghosts work without websockets, because they are just replayed logs. Rooms show the top 5 ghosts on the track. The share card shows a race-finish photo strip with your rank among friends.
- **Modes:** Daily = one shared passage, race against yesterday's top 3 plus friends. Speed = 60 s of passages chained back to back. Path = 30 passages, beat a "rival sprout" ghost for 3 stars. Duel = room code, everyone races the same passage, live board via polling.
- **Mobile:** The track is pinned above the on-screen keyboard (visualViewport API). Text is large and shows one line at a time. Mobile and desktop have separate leaderboard tabs so it stays fair.
- **Retention:** A "your friend beat your ghost" badge on return, a streak flame on your sprout, and cosmetic sprout hats for streaks.
- **Risks:** Ghost logs inflate D1 storage (fix: cap to the top N per set and compress deltas). Thai grapheme counting edge cases.
- **Effort:** **M**

---

## 2. Proverb Fill / ต่อสุภาษิต

**Hook:** We show the first half of a proverb and you type the rest. It is part speed and part knowledge.

- **Core loop:** You see a half proverb such as "น้ำขึ้น..." and type the ending ("ให้รีบตัก"). Correct and fast answers chain into a combo. A miss reveals the answer plus its meaning, so you learn as you play.
- **Content:** About 400 สุภาษิต/คำพังเพย (public domain), tagged by difficulty. The EN track uses idioms or Beepbloom vocabulary (word to definition-cue).
- **Scoring / anti-cheat:** Base points + time bonus + combo multiplier. Answers are matched against a normalized key (whitespace and allowed variants). Answers are validated on the server and are not shipped in plain text in daily sets (send a hash and reveal it after submit).
- **Social:** A "Can you finish these?" share card shows 3 blurred proverb starts plus your score, which works well as a chat challenge. Rooms compare who knew the most.
- **Modes:** Daily = 10 proverbs, same for everyone. Speed = 60 s of endless proverbs. Path = chapters by theme (animals, water, family) with stars. Duel = same 10, room leaderboard.
- **Mobile:** Answers are short, so this is the best fit for phone keyboards. An optional hint button shows the first character at a point cost.
- **Retention:** A personal "proverb collection" grid fills as you get answers right (a collect-them-all goal). Friends can see each other's completion %.
- **Risks:** Variant spellings cause false negatives (needs a curated alias list). Searching answers online during the Daily (mitigated by the time bonus).
- **Effort:** **S**

---

## 3. Beat Lines / พิมพ์ตามจังหวะ

**Hook:** Original lyric-style lines scroll to a synthesized beat, and you type on rhythm for combos.

- **Core loop:** A procedurally synthesized beat plays (WebAudio, no assets). Short original lines (in a song-lyric or anime-catchphrase *style*, written in-house) appear on beat. Typing each word within its beat window gives Perfect, Good or Miss. Each "track" is about 90 s.
- **Content:** Written in-house "lines packs" (e.g. "Sprout Idol", "Rainy Bangkok", "Shonen Hype"), each 20-30 lines plus BPM and seed. Community submissions could come later, with moderation.
- **Scoring / anti-cheat:** Timing judgments are recomputed on the server from the log against the known beat grid. Sustained perfect timing with no variance gets flagged.
- **Social:** The share card is a combo graph shaped like a waveform with your grade (S/A/B). Rooms = "same track, who gets the S".
- **Modes:** Daily = featured track. Speed = BPM rises every 15 s until you fail. Path = pack-by-pack progression. Duel = room track with a polled board.
- **Mobile:** Audio latency and keyboard lag on phones make tight windows unfair. Use wider windows on mobile, a calibration step, and a separate leaderboard.
- **Retention:** A weekly new pack (live-ops cadence), pack completion badges, and seasonal themes (Songkran, Loy Krathong).
- **Risks:** Highest content cost (original writing every week). Audio sync across devices. Lines that sound too close to real songs (needs an editorial review rule).
- **Effort:** **L**

---

## Recommendation

**Ship Proverb Fill first (S).** It reuses the Daily, Speed, Path and Rooms systems as they are, needs only a single static JSON proverb pack, plays well on phones, and has strong Thai cultural appeal with a shareable "can you finish these?" card. Collect keystroke logs from day one, because that data and validation pipeline becomes the ghost engine for **Sprout Race (M)**, which is the second launch and the main social hook. Keep **Beat Lines (L)** as a later seasonal live-ops play once there is a content-writing cadence and a mobile latency budget.
