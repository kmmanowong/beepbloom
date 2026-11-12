# Content changes · party-a (pr shell · fp · cc · ck · sv · pd · pk) · 11 พ.ย. 2569

ขอบเขต: PRI.th/en + GM.I.th/en (tagline, pitch, tips, สถานะ, คำใบ้, ข้อความรอ, ตัวเลือก) · ไม่แตะ title, how, scoreRule, ชื่อ/ผลการ์ด บทบาท ตำแหน่ง แอ็กชัน พระราชโองการ ฉายา (tt) ตัวเลข/เงื่อนไข key และ ${...}

หลักที่ใช้: host = "คนคุมห้อง" ใน pr_i18n.js (เดิมปน คนสร้างห้อง/คนคุมเกม/เจ้าของห้อง) · "จอกลาง" → "จอใหญ่" (ck) · "คะแนน" → "แต้ม"/"โหวต" · ck tagline ระบุ "ราชสำนักสมมติ" / "imaginary royal court"

**แก้ความถูกต้อง 1 จุด**: cc `th.tips[2]` เดิมบอกให้รีบลงเลขใหญ่เพราะ "จะเสียแต้มน้อยลง" ซึ่งขัดกับ scoreRule/cc_core (แต้มนับจำนวนใบ ไม่ใช่เลข) → เปลี่ยนให้ตรงกับกติกาจริงและตรงกับฝั่ง en

## จำนวนที่แก้

| ไฟล์ | สตริง |
|---|---|
| pr/pr_i18n.js | 17 |
| pr/games/fp/fp_ui.js | 12 |
| pr/games/cc/cc_ui.js | 8 |
| pr/games/ck/ck_ui.js | 10 |
| pr/games/sv/sv_ui.js | 4 |
| pr/games/pd/pd_ui.js | 5 |
| pr/games/pk/pk_ui.js | 5 |
| **รวม** | **61** |

## รายการ

| ไฟล์ | key | ก่อน | หลัง |
|---|---|---|---|
| pr/pr_i18n.js | th.playTooS | คนสร้างห้องคุมเกมได้ และร่วมเล่นได้ด้วย | คุมห้องไปด้วย ร่วมเล่นไปด้วยได้ |
| pr/pr_i18n.js | th.mock | พรีวิวในเครื่อง: มีบอท 5 ตัวเล่นด้วยให้ลองได้ทันที | พรีวิวในเครื่อง: มีบอท 5 ตัวเล่นด้วย ลองได้ทันที |
| pr/pr_i18n.js | th.soloS | ไม่ต้องรอเพื่อน เล่นได้ทันที เล่นในเครื่องนี้ (ไม่ใช้เน็ตระหว่างเล่น) | ไม่ต้องรอเพื่อน เริ่มได้ทันที เล่นในเครื่องนี้ ไม่ใช้เน็ตระหว่างเล่น |
| pr/pr_i18n.js | th.gone | ห้องนี้ปิดไปแล้ว หรือหมดอายุ | ห้องนี้ปิดหรือหมดอายุแล้ว |
| pr/pr_i18n.js | th.hostTag | คนคุมเกม | คนคุมห้อง |
| pr/pr_i18n.js | th.leaveT | กลับเข้ามาเล่นต่อได้จากหน้าเกม คะแนนไม่หาย | กลับมาเล่นต่อได้จากหน้าเกม แต้มไม่หาย |
| pr/pr_i18n.js | th.waitHost | รอคนคุมเกมกดเริ่ม… | รอคนคุมห้องกดเริ่ม… |
| pr/pr_i18n.js | th.notYourTurn | รอบนี้ไม่ใช่ตาคุณ นั่งลุ้นก่อน | ยังไม่ถึงตาคุณ นั่งลุ้นไปก่อน |
| pr/pr_i18n.js | th.againWait | รอเจ้าของห้องกดเล่นอีกรอบ อยู่ในห้องนี้ต่อได้เลย | รอคนคุมห้องกดเล่นอีกรอบ อยู่ในห้องนี้รอได้เลย |
| pr/pr_i18n.js | th.holdWait | ⏸ รอเจ้าของห้องกดเล่นตาต่อไป | ⏸ รอคนคุมห้องกดเล่นตาต่อไป |
| pr/pr_i18n.js | th.e.not_host | เฉพาะคนคุมเกม | เฉพาะคนคุมห้อง |
| pr/pr_i18n.js | th.e.busy | ระบบยุ่ง ลองใหม่ | ระบบยุ่งอยู่ ลองใหม่อีกสักครู่ |
| pr/pr_i18n.js | en.leaveT | You can rejoin from the game page, your score is safe | You can rejoin from the game page. Your points are safe |
| pr/pr_i18n.js | en.notYourTurn | Not your turn this step, sit tight | Not your turn yet, sit tight |
| pr/pr_i18n.js | en.againWait | Waiting for the host to start another game, stay in this room | Waiting for the host to start another game. Stay right here |
| pr/pr_i18n.js | en.e.net | Can't connect. Please try again. | Can't connect, try again |
| pr/pr_i18n.js | en.e.busy | Server busy, try again | Server busy, try again in a moment |
| pr/games/fp/fp_ui.js | th.tagline | เกมจั่วหนีประทัดของ Beepbloom ในกองมีประทัดซ่อนอยู่ จั่วเจอแล้วไม่มีถังน้ำ ตูม! ออกจากรอบ ใช้การ์ดหลบ โยนให้เพื่อน แอบส่อง และขโมยการ์ด เอาตัวรอดเป็นคนสุดท้าย เล่นบนมือถือ 2–10 คน | เกมไพ่จั่วหนีประทัดของ Beepbloom ในกองมีประทัดซ่อนอยู่ จั่วเจอโดยไม่มีถังน้ำ ตูม! ออกจากรอบทันที หลบ โยนตาให้เพื่อน แอบส่อง ขโมยการ์ด แล้วรอดให้ถึงคนสุดท้าย เล่นบนมือถือ 2–10 คน |
| pr/games/fp/fp_ui.js | th.pitch[] | 🧨 ลุ้นทุกครั้งที่จั่ว ใครจะโดนประทัดก่อน | 🧨 จั่วทีไรใจเต้นทุกที ใครจะโดนประทัดก่อน |
| pr/games/fp/fp_ui.js | th.pitch[] | 🖥️ จอใหญ่โชว์กองจั่ว ประทัดที่เหลือ และใครรอดบ้าง | 🖥️ จอใหญ่โชว์กองจั่ว ประทัดที่เหลือ และใครยังรอดอยู่ |
| pr/games/fp/fp_ui.js | th.tips[] | เก็บถังน้ำไว้ให้ดี มีใบเดียวคือชีวิตเดียว | ถังน้ำ 1 ใบ = รอดได้ 1 ครั้ง เก็บไว้ให้ดี |
| pr/games/fp/fp_ui.js | th.tips[] | ดับประทัดแล้ววางไว้บนสุด คนถัดไปโดนแน่ ถ้าเขาไม่มีถังน้ำ | ดับประทัดแล้ววางไว้บนสุด คนถัดไปโดนแน่ ถ้าไม่มีถังน้ำ |
| pr/games/fp/fp_ui.js | th.hintTurn | แตะการ์ดที่สว่างเพื่อลง หรือกดจั่วไพ่เพื่อจบตา | แตะการ์ดที่สว่างเพื่อลง หรือกดจั่วไพ่จบตา |
| pr/games/fp/fp_ui.js | th.hintNoNone | คุณไม่มีการ์ดไม่! · ระบบปล่อยผ่านให้ | ไม่มีการ์ด “ไม่!” ในมือ · ระบบปล่อยผ่านให้ |
| pr/games/fp/fp_ui.js | th.hintGive | ${n} ขอการ์ด เลือก 1 ใบให้เขา | ${n} ขอหน่อย! เลือกการ์ด 1 ใบให้เขา |
| pr/games/fp/fp_ui.js | th.youOut | คุณโดนประทัดแล้ว ดูเพื่อนลุ้นต่อได้เลย | คุณโดนประทัดแล้ว นั่งเชียร์เพื่อนต่อได้เลย |
| pr/games/fp/fp_ui.js | th.waitNo | รอดูว่าใครจะบอก ไม่! | รอดูว่าใครจะกด “ไม่!” |
| pr/games/fp/fp_ui.js | en.hintNoNone | You have no No Way! · letting it go for you | No “No Way!” in your hand · letting it go for you |
| pr/games/fp/fp_ui.js | en.tips[] | Guard your Water Bucket, it's your only extra life | One Water Bucket = one extra life. Guard it |
| pr/games/cc/cc_ui.js | th.tagline | เกมไพ่สีของ Beepbloom ลงไพ่ให้สีหรือเลขตรงกัน ใช้ไพ่ข้าม กลับทิศ +2 และไพ่สายรุ้งป่วนเพื่อน ทิ้งหมดมือก่อนชนะ เล่นบนมือถือ 2–10 คน | เกมไพ่สีของ Beepbloom ลงไพ่ให้สีหรือเลขตรงกัน ป่วนเพื่อนด้วยไพ่ข้าม กลับทิศ +2 และไพ่สายรุ้ง ใครหมดมือก่อนชนะ เล่นบนมือถือ 2–10 คน |
| pr/games/cc/cc_ui.js | th.pitch[] | 🖥️ จอใหญ่โชว์ใบบนกอง สีตอนนี้ และไพ่ที่เหลือของทุกคน | 🖥️ จอใหญ่โชว์ใบบนกอง สีตอนนี้ และจำนวนไพ่ที่เหลือของทุกคน |
| pr/games/cc/cc_ui.js | th.tips[] | ลงไพ่เลขใหญ่ก่อน ถ้าแพ้รอบจะเสียแต้มให้ผู้ชนะน้อยลง | แต้มนับจากจำนวนใบที่เหลือ ไม่ใช่เลขบนไพ่ ไม่ต้องรีบทิ้งเลขใหญ่ |
| pr/games/cc/cc_ui.js | en.tips[] | Dump big numbers early only if you like; points count cards, not values | Points count cards left, not numbers, so no need to rush out big numbers |
| pr/games/cc/cc_ui.js | th.mustTake | โดน +${n} ซ้อนไม่ได้ กดรับ | โดน +${n} ไม่มีไพ่ซ้อน กดรับเลย |
| pr/games/cc/cc_ui.js | th.capT | เล่นนานเกิน ไพ่น้อยสุดชนะ | เล่นนานเกินกำหนด คนไพ่น้อยสุดชนะ |
| pr/games/cc/cc_ui.js | en.mustTake | Hit with +${n}, nothing to stack, take them | Hit with +${n} and nothing to stack: take them |
| pr/games/cc/cc_ui.js | en.capT | Ran long, fewest cards wins | Round ran too long: fewest cards wins |
| pr/games/ck/ck_ui.js | th.tagline | เกมบลัฟราชสำนักโบราณ อ้างตำแหน่งลับ ชิงเบี้ย แฉคู่แข่ง จับโกหกให้ได้ ขุนนางคนสุดท้ายที่เหลือได้เป็นอัครมหาเสนาบดี เล่นได้ 3–8 คน | เกมบลัฟในราชสำนักสมมติ อ้างตำแหน่งลับ ชิงเบี้ย แฉคู่แข่ง จับคนโกหกให้ได้ ขุนนางคนสุดท้ายที่รอดได้เป็นอัครมหาเสนาบดี เล่นบนมือถือ 3–8 คน |
| pr/games/ck/ck_ui.js | th.pitch[] | 🎭 อ้างตำแหน่งอะไรก็ได้ ไม่ต้องถือการ์ดจริง แต่ถ้าโดนจับได้ เสียอิทธิพล | 🎭 อ้างตำแหน่งอะไรก็ได้ ถึงไม่มีการ์ดจริงก็ตาม แต่โดนจับได้เมื่อไร เสียอิทธิพล |
| pr/games/ck/ck_ui.js | th.pitch[] | 📱 การ์ดลับอยู่บนมือถือตัวเอง จอกลางโชว์ทั้งราชสำนัก | 📱 การ์ดลับอยู่บนมือถือตัวเอง จอใหญ่โชว์ทั้งราชสำนัก |
| pr/games/ck/ck_ui.js | th.tips[] | มีอิทธิพลเหลือใบเดียว อย่าคัดค้านมั่ว เสียทีเดียวออกเลย | อิทธิพลเหลือใบเดียว อย่าคัดค้านมั่ว พลาดครั้งเดียวถูกปลดทันที |
| pr/games/ck/ck_ui.js | th.tips[] | เบี้ยใกล้ 7 คนอื่นจะเริ่มเล็งคุณ ใช้ก่อนโดนยึด | เบี้ยใกล้ 7 เมื่อไร คนอื่นจะเริ่มเล็งคุณ รีบใช้ก่อนโดนยึด |
| pr/games/ck/ck_ui.js | th.dcS | สุ่มเหตุการณ์ทุกรอบ ทำให้แต่ละเกมไม่เหมือนกัน | สุ่มเหตุการณ์ทุกรอบ เล่นกี่เกมก็ไม่ซ้ำ |
| pr/games/ck/ck_ui.js | th.youOut | คุณถูกปลดแล้ว ดูเกมต่อได้ | คุณถูกปลดแล้ว นั่งดูเกมต่อได้เลย |
| pr/games/ck/ck_ui.js | en.tagline | A bluffing game set in an ancient royal court: claim secret offices, grab cowries, expose rivals and catch the liars. The last noble standing becomes Chief Minister. 3–8 players. | A bluffing game set in an imaginary royal court: claim secret offices, grab cowries, expose rivals and catch the liars. The last noble standing becomes Chief Minister. 3–8 players on their own phones. |
| pr/games/ck/ck_ui.js | en.tips[] | Close to 7 cowries makes you a target, spend before someone takes them | Nearing 7 cowries makes you a target: spend them before someone seizes them |
| pr/games/ck/ck_ui.js | en.youOut | You're dismissed: keep watching | You're dismissed. Stick around and watch |
| pr/games/sv/sv_ui.js | th.tagline | ไพ่สลาฟแบบที่คนไทยเล่นกัน ทิ้งไพ่ให้หมดมือก่อนเป็นคิง หมดทีหลังสุดเป็นสลาฟ เล่นบนมือถือ 3–8 คน | ไพ่สลาฟแบบที่คนไทยเล่นกัน ทิ้งไพ่หมดมือก่อนได้เป็นคิง หมดคนสุดท้ายกลายเป็นสลาฟ เล่นบนมือถือ 3–8 คน |
| pr/games/sv/sv_ui.js | th.pitch[] | 👑 หลายรอบ แพ้แล้วต้องส่งไพ่ดีให้คิง | 👑 เล่นหลายรอบ เป็นสลาฟเมื่อไร ต้องส่งไพ่ดีให้คิง |
| pr/games/sv/sv_ui.js | th.tips[] | คิงคืนไพ่เล็กที่เป็นเศษให้สลาฟ | ได้เป็นคิง คืนไพ่เล็กที่เป็นเศษให้สลาฟ |
| pr/games/sv/sv_ui.js | en.pitch[] | 👑 Several rounds: lose and you hand your best cards to the President | 👑 Several rounds: end up Scum and you hand your best cards to the President |
| pr/games/pd/pd_ui.js | th.tagline | ป๊อกเด้งวงปาร์ตี้ ผลัดกันเป็นเจ้ามือ ไพ่ในมือดูบนมือถือตัวเอง ใช้แต้มแทนเงิน เล่นได้ 2–9 คน | ป๊อกเด้งวงปาร์ตี้ ผลัดกันเป็นเจ้ามือ ดูไพ่บนมือถือตัวเอง เล่นเอาแต้ม ไม่มีเงินจริง เล่นได้ 2–9 คน |
| pr/games/pd/pd_ui.js | th.pitch[] | 🍺 มีโหมดวงเหล้าให้เปิดเล่น คนแพ้จิบ | 🍺 เปิดโหมดวงเหล้าได้ ใครแพ้จิบ |
| pr/games/pd/pd_ui.js | th.tips[] | แต้ม 0–3 จั่วเถอะ 6 ขึ้นไปอยู่ดีกว่า 4–5 วัดดวง | แต้ม 0–3 จั่วเลย · 6 ขึ้นไปอยู่ดีกว่า · 4–5 วัดดวง |
| pr/games/pd/pd_ui.js | th.pickTie | คะแนนเท่ากัน ระบบสุ่มจากคนที่เสมอ | โหวตเท่ากัน ระบบสุ่มจากคนที่เสมอ |
| pr/games/pd/pd_ui.js | en.tips[] | 0–3 points: draw. 6 or more: stay. 4–5 is a gamble | 0–3 points: draw · 6 or more: stay · 4–5 is a gamble |
| pr/games/pk/pk_ui.js | th.tagline | เท็กซัสโฮลเด็มแบบโนลิมิต ดูไพ่ในมือบนมือถือตัวเอง ใช้ชิปเป็นแต้ม ไม่มีเงินจริง เล่นได้ 2–9 คน | โป๊กเกอร์เท็กซัสโฮลเด็มแบบโนลิมิต ดูไพ่ในมือบนมือถือตัวเอง ชิปเป็นแต้ม ไม่มีเงินจริง เล่นได้ 2–9 คน |
| pr/games/pk/pk_ui.js | th.tips[] | ใช้ปุ่มลัด ½ กอง หรือ เต็มกอง แล้วเลื่อนแถบปรับเพิ่มได้ | กดปุ่มลัด ½ กอง หรือ เต็มกอง แล้วเลื่อนแถบปรับละเอียดได้ |
| pr/games/pk/pk_ui.js | th.upS | เพิ่มบลายด์ทุกกี่มือ (ช่วยให้เกมจบไว) | บลายด์ขึ้นทุกกี่มือ ช่วยให้เกมจบไวขึ้น |
| pr/games/pk/pk_ui.js | th.noShow | ทุกคนหมอบ ไม่ต้องเปิดไพ่ | คนอื่นหมอบหมด ไม่ต้องเปิดไพ่ |
| pr/games/pk/pk_ui.js | en.youFolded | You folded, wait for the next hand | You folded, waiting for the next hand |

## ทดสอบ

- `node --check` ผ่านทั้ง 7 ไฟล์
- `node pr/games/<key>/<key>_sim.js` ผ่าน (OK) ทั้ง fp cc ck sv pd pk
