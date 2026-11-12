# Beepbloom Typing Game: Arcade Concepts

Lens: juice first. Rounds are 30-90 s, every keystroke gives feedback, and the result screen ends on a "one more" button. All three concepts share one typing core:
- **Grapheme-level matching.** Use `Intl.Segmenter`. Normalize ำ/ํา and tone/vowel order before comparing. Score by clusters, not code points, so ที่ counts as one unit with its marks.
- **TH/EN toggle.** Kedmanee layout hints for Thai.
- **Static word packs.** JSON files under `/packs/{lang}/{tier}.json`, tagged by level and length, with no word lists in the worker.
- **Server validation.** The client sends a seed plus a compact keystroke log of deltas. The worker replays it, recomputes the score, and rejects the run on impossible intervals (<25 ms sustained), zero variance, or paste bursts.

---

## 1. Sprout Rush (งอกไว)
**Hook:** Seeds carrying words fall toward the soil. Type them and they burst into sprouts before they land.

**Core loop**
1. Seeds drop in 3 lanes, each carrying a word.
2. Type a word's first letter to lock onto that seed, then finish the word.
3. A finished seed pops into a sprout with particles, a synth "bloop" and screen shake on combos.
4. A missed seed wilts. Three wilts end the run.
5. Speed and word length ramp up. Every 10-combo triggers **Bloom Fever**: double points and a pitch-rising arpeggio.

**Types:** Single words, short to long. Thai tiers move from 1-syllable to tone-mark-heavy words.

**Scoring:** Clusters × speed multiplier × combo. A wrong key breaks the combo but doesn't kill the run. The result screen shows WPM, accuracy, max combo and a sprout garden.

**Modes:** Daily uses a fixed seed and spawn script. Speed is 60 s endless. Path is a 10-unit Journey of themed packs (fruit, animals, Thai provinces) with 3 stars. Duel is a split screen in which your combos drop "weed" seeds on your opponent.

**Mobile:** Portrait layout with a playfield in the top 45% and lanes compressed to 2. Short-word "Pocket" tiers. Mobile and keyboard leaderboards are separate, detected from input timing patterns plus a user flag.

**Progression:** Garden collection (each word typed unlocks a sprout variant in the Word Book), streak flowers and cosmetic seed skins.

**Why different:** Monkeytype is a calm text box and TypingClub is lessons. Here the pressure is spatial and readable at a glance, and Fever gives an arcade high.

**Risks:** Lock-on with Thai leading vowels (เ แ โ ใ ไ typed first), so we match on the first typed character, not the first consonant. Visual clutter on small screens.

**Effort:** M

---

## 2. Beep Runner (บี๊ปวิ่ง)
**Hook:** An auto-running turnip. Every obstacle is a word, and typing it is your jump.

**Core loop**
1. The turnip runs right while obstacles approach, each labelled with a word.
2. Type the word before it reaches you to vault, slide or smash it, depending on the obstacle type.
3. Coins sit in short bonus words between obstacles.
4. A typo stumbles you and costs speed. Hitting an obstacle costs 1 of 3 leaves.
5. Biomes change every 30 s and the music layers in.

**Types:** Words, then 2-3 word phrases for "long jumps" over gaps.

**Scoring:** Distance + coins + perfect-streak bonus (no backspace). Shown as WPM-equivalent and accuracy.

**Modes:** Daily is a fixed course with ghost replay of the top player. Speed is a 60 s sprint for distance. Path is a world map of courses, each focused on a key row or tone-mark set. Duel is two lanes racing the same course, with live opponent progress.

**Mobile:** The horizontal runner fits neatly above the keyboard in a thin strip. Slower base speed on touch.

**Progression:** Distance milestones unlock turnip outfits and new biomes (rice field, Bangkok night market). Stars on Path.

**Why different:** Typing becomes movement. Momentum and near-misses produce the "one more run" feel. Ghost replays make the Daily social.

**Risks:** Fixed timing feels unfair to beginners, so it needs an adaptive speed floor. More art and animation states than the other concepts. Ghost data adds payload, so the stored keystroke log should double as the ghost.

**Effort:** M-L

---

## 3. Turnip Tug (ชักเย่อหัวผักกาด)
**Hook:** A 45-second tug-of-war where every correct word yanks the rope.

**Core loop**
1. Two turnips grip a rope over a mud pit, and both players get the same word queue.
2. Each correct word pulls the rope. Faster words pull harder, and a clean streak triggers a **Power Yank**.
3. A typo makes your turnip slip for 0.5 s.
4. The game ends when one side is pulled into the mud, or at the timer, decided by rope position.
5. Solo play is against bots ("Grandpa Radish" and others) at tuned WPM.

**Types:** Words, then short sentences/proverbs (สำนวนไทย) in later tiers.

**Scoring:** Rope position, WPM, accuracy and Power Yank count. ELO-lite rating in Duel.

**Modes:** Duel is the core: live via Room code/QR, or async against the opponent's recorded run. Daily is the Bot Gauntlet (3 bots, same for everyone). Speed is 60 s solo pulling a weight for max distance. Path is a bot ladder with stars.

**Mobile:** The rope UI is tiny and fits above the keyboard. Async duels avoid any need for both players to have keyboards.

**Progression:** Bot ladder, rating badges, rope/turnip skins, and a win streak shown on the share card ("ดึงชนะ 7 ตาติด!").

**Why different:** Head-to-head is legible to non-typists watching. It plugs straight into existing Rooms, and kids/classrooms can play it on one projector.

**Risks:** Live sync over Rooms needs low-latency messaging. Async ghosts are cheaper. Matchmaking imbalance, which bots and handicap pull strength can soften.

**Effort:** S-M (reuses Rooms; minimal art)

---

## Recommendation
**Ship Sprout Rush first, as the real version of "Thai Speed Typing", with Turnip Tug's async duel added in v1.1.**

Sprout Rush maps cleanly onto every existing pattern (Daily, 60 s Speed, Path stars, Word Book garden). It gives the strongest juice per line of code, and it reads well on both phone and desktop. Building it forces us to get the shared core right first: Thai grapheme matching, static word packs and keystroke-log validation. Turnip Tug then reuses that core plus Rooms almost for free, and adds the social hook. Beep Runner is the most fun-per-minute idea but costs the most art. It should wait until retention data shows typing is worth that investment.
