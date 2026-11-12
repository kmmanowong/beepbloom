# Prompt สร้างไอคอนที่ยังไม่มีรูป (รอบ 10 พ.ย. 2569)

รายการมาจาก `MISSING_ICONS.md` (รอบ 10 พ.ย.) ตัดตัวที่ใช้รูปเดิมได้ออกแล้ว (#40 #43 #44 #45 #48 #49 #50)
แบ่งเป็น 3 แผ่น แผ่นละ 16 ไอคอน (ตาราง 4×4) แบบเดียวกับแผ่นที่เคยส่งมา ทำเสร็จแล้ววางไฟล์ไว้ที่ `assets/icons/_src/`
แล้วบอก Claude ให้ตัดแผ่นและผูกกับอีโมจิ (`tools/slice_icons.py`) ชื่อไฟล์เรียงตามลำดับในแต่ละแผ่น ซ้าย→ขวา บน→ล่าง

---

## สไตล์กลาง (ใส่นำหน้าทุก prompt)

```
Cute glossy 3D cartoon game icon, Beepbloom style: soft rounded shapes, thick dark navy outline,
smooth soft shading with a bright specular highlight, gentle drop shadow. Palette: purple #a97bff,
sky blue #86e3ff, sunny yellow #ffd23f, pink #ff86cf, lime #D4FF2E accents. Centered, fills the frame
with ~4px margin, readable at 24px. No text, no letters, no numbers (unless stated), no background
scene. Transparent background (true alpha, not a checkerboard).
```

## Prompt แบบแผ่นรวม (ใช้สร้างทีละแผ่น)

```
[สไตล์กลาง] + An icon sheet on a transparent background: a neat 4×4 grid of 16 separate icons,
evenly spaced with clear empty gaps between them (icons must not touch or overlap),
all in exactly the same style and lighting. Row by row, left to right: <ใส่รายการ 16 ชิ้นจากแผ่นด้านล่าง>
```

---

## แผ่น 1 · ใช้หลายหน้า + ปุ่มพื้นฐาน

| # | ไฟล์ | แทน | Prompt (ต่อท้ายสไตล์กลาง) |
|---|---|---|---|
| 1 | `clock-recent` | 🕘 | a round purple wall clock with a white face, hands pointing to 9 o'clock, a small circular arrow curving around its rim (meaning "recent") |
| 2 | `megaphone` | 📣 | a yellow and purple megaphone with a wide bell, three short sound lines bursting from the mouth |
| 3 | `flag-uk` | 🇬🇧 | a small waving Union Jack flag with rounded corners on a short pole |
| 4 | `beer` | 🍺 | a chunky glass beer mug with a handle, amber beer and white foam spilling over the rim |
| 5 | `card-back` | 🂠 | a single face-down playing card, purple and sky-blue back pattern with a small pearly star in the middle, a tiny upward arrow beside it (draw a card) |
| 6 | `hand-stop` | ✋ | an open raised palm facing forward, light skin tone, two small calm lines beside it (meaning "stay / stop") |
| 7 | `lose-dizzy` | 😵 | a round yellow face with spiral X-shaped dizzy eyes and the tongue slightly out, funny not sad |
| 8 | `maintenance` | 🛠️ | a silver wrench and an orange-handled screwdriver crossed in an X, a small gear behind them |
| 9 | `wheel` | 🎡 | a colorful prize wheel with purple, blue, lime and white segments, a pointer on top and a small star hub in the center, on a little stand |
| 10 | `paw` | 🐾 | a round cute paw print, pink and purple, four toe pads and one big pad |
| 11 | `close` | ✕ | a round dark purple button with a thick white X in the middle (a "close" button, not a red "wrong" mark) |
| 12 | `star-empty` | ☆ | an empty star outline, translucent grey-lavender, same shape as a gold rating star but not filled |
| 13 | `live-dot` | ● | a glowing lime-green dot with two soft pulsing rings around it (meaning "live now") |
| 14 | `add-home` | ⊞ | a rounded-square app icon tile with a bold plus sign, purple and blue gradient |
| 15 | `backspace` | ⌫ | a purple left-pointing tag-shaped key with a small white X inside (backspace key) |
| 16 | `external` | ↗ | a rounded square with a diagonal arrow shooting out of its top-right corner (open in new tab) |

## แผ่น 2 · WHO LIED? + โป๊กเกอร์ + แกงไพ่ + สลาฟ

| # | ไฟล์ | แทน | Prompt (ต่อท้ายสไตล์กลาง) |
|---|---|---|---|
| 17 | `case-file` | 🗂️ | a brown detective case folder with an index tab, papers peeking out and a silver paper clip |
| 18 | `pin` | 📌 | a shiny red push pin stuck into a small yellow sticky note |
| 19 | `tv-screen` | 📺 | a cute cartoon TV with two antennas and a glowing sky-blue screen |
| 20 | `place-pin` | 📍 | a red teardrop-shaped map location pin with a white dot in the center |
| 21 | `scales` | ⚖️ | golden balance scales with two pans perfectly level |
| 22 | `pin-accuse` | 🧷 | a silver safety pin fastened through a small blank name tag |
| 23 | `doc-record` | 📄 | a single document sheet with a folded top-right corner and sky-blue text lines (no readable text) |
| 24 | `spade-chip` | ♠️ | a glossy black spade suit symbol resting on a red and white poker chip |
| 25 | `fold-flag` | 🏳️ | a small white flag waving on a short wooden stick (giving up / fold) |
| 26 | `bust` | 💀 | a cute friendly cartoon skull (not scary, ivory white, purple outline) next to a cracked poker chip |
| 27 | `raise` | ⬆️ | a stack of three poker chips with a green arrow pointing up above it |
| 28 | `blinds-up` | ⏫ | a double upward arrow in orange stacked over two poker chips |
| 29 | `calc` | 🧮 | a wooden abacus with purple and yellow round beads |
| 30 | `my-hand` | 🖐️ | a hand holding three playing cards fanned out (card backs or blank faces, no symbols needed) |
| 31 | `hands-up` | 🙌 | two raised hands celebrating with small sparkles around them |
| 32 | `broom` | 🧹 | a Thai coconut-rib broom with a little puff of dust (sweeping the pile clear) |

## แผ่น 3 · สลาฟ + ผสมสิบ + บิงโก + ปาร์ตี้ + ปุ่มเสริม

| # | ไฟล์ | แทน | Prompt (ต่อท้ายสไตล์กลาง) |
|---|---|---|---|
| 33 | `pass-no` | 🙅 | two forearms crossed in a big X shape (meaning "pass / no") |
| 34 | `queen` | 👸 | a small pink-and-gold tiara crown with gems (different from the king's crown) |
| 35 | `commoner` | 🙂 | a round pale-yellow face with a calm, simple smile (plain and neutral) |
| 36 | `vice-slave` | 😓 | a round yellow face with a sweat drop and an awkward nervous smile |
| 37 | `ten-cards` | 🔟 | two overlapping playing cards whose pips add up to ten; the number 10 may appear (exception) |
| 38 | `bingo-ball` | 🎱 | a glossy purple bingo ball with a white circle in the middle; a number may appear (exception) |
| 39 | `empty-jar` | 🫙 | an empty glass jar with the lid off, a few tiny sparkles inside (all numbers drawn) |
| 40 | `no-one` | 😶 | a round yellow face with big shiny eyes and no mouth |
| 41 | `point-right` | 👉 | a hand with the index finger pointing to the right, light skin tone |
| 42 | `lips-18` | 🫦 | cute pink cartoon lips biting the lower lip shyly, playful and tasteful, not explicit |
| 43 | `scissors` | ✂️ | an open pair of scissors with purple handles and silver blades |
| 44 | `plus` | + | a round lime-green raised button with a thick white plus sign |
| 45 | `minus` | − | a round lime-green raised button with a thick white minus sign (same as plus) |
| 46 | `ability` | ✦ | a glowing purple four-pointed sparkle star |
| 47 | `tie` | ➖ | a round grey-blue coin with a thick equals sign on it (a draw / tie) |
| 48 | `clue-person` | 🧑 | two simple faceless cartoon head-and-shoulder silhouettes side by side, one purple and one pink (optional) |

---

### เทคนิค
- ถ้าโปรแกรมสร้างภาพทำ 16 ชิ้นไม่ไหว ให้แบ่งทำแผ่นละ 8 ชิ้น (ตาราง 4×2) ตามลำดับเดิม
- ถ้าพื้นหลังออกมาเป็นลายตาราง (checkerboard) ให้เพิ่ม "solid transparent alpha background, PNG" หรือทำพื้นเขียวล้วน (#00FF00) แล้วให้ Claude ตัดพื้นออก
- ไอคอนหน้าคน (#7 #35 #36 #40) ให้เข้าชุดกับ `smiley.webp` เดิม
