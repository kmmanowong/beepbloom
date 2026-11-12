# Party B · changelog (11 พ.ย. 2569)

ไฟล์: bn, fi, fr, ke, kg, ps, tw `_ui.js` · แก้ทั้งหมด **76** สตริง (75 แถว · แถว fi th.hzOnce รวม hzOnce+hzNone) · bn 27 · fi 13 · fr 9 · ke 5 · kg 9 · ps 7 · tw 6

ไม่แตะ: title, how, scoreRule, ชื่อการ์ด/วัสดุ/เมนู (kg cards, tw els, ke spN, bn chipN), ข้อความดื่มอย่างรับผิดชอบ, ตัวเลข/เงื่อนไขทั้งหมด · node --check ผ่านทุกไฟล์ · ke_sim / ps_sim ผ่าน

| ไฟล์ | key | ก่อน | หลัง |
|---|---|---|---|
| bn_ui.js | th.tagline | บิงโกวงใหญ่บนมือถือ จอใหญ่หมุนเครื่องออกลูกบอล ทุกคนมีการ์ดของตัวเอง 1–5 ใบ ครบแถวก่อนได้ BINGO! เล่นพร้อมกัน 2–40 คน | บิงโกวงใหญ่บนมือถือ จอใหญ่หมุนเครื่องออกลูก ทุกคนถือการ์ดคนละ 1–5 ใบ ใครครบแถวก่อนคว้า BINGO! เล่นพร้อมกัน 2–40 คน |
| bn_ui.js | th.pitch[2] | 🃏 เล่นได้คนละ 1–5 ใบ ทุกคนเท่ากันหรือเลือกเอง | 🃏 คนละ 1–5 ใบ จะให้เท่ากันหรือเลือกเองก็ได้ |
| bn_ui.js | th.tips[0] | แตะช่องที่เรืองแสงใบไหนก็ได้ หรือปุ่มวางเหรียญ = วางให้ทุกใบที่มีเลขนี้ | แตะช่องที่เรืองแสงใบไหนก็ได้ หรือกดปุ่มวางเหรียญ ระบบวางให้ทุกใบที่มีเลขนี้ |
| bn_ui.js | th.tips[1] | อันดับจะเฉลยตอนจบรอบ ระหว่างเล่นไม่มีใครรู้ว่าใครใกล้ BINGO | อันดับเฉลยตอนจบรอบ ระหว่างเล่นไม่มีใครรู้ว่าใครเกือบ BINGO แล้ว |
| bn_ui.js | th.tips[3] | เผลอปิดหน้าก็เปิดลิงก์ห้องเดิมได้ คะแนนไม่หาย | เผลอปิดหน้าไป เปิดลิงก์ห้องเดิมได้เลย แต้มไม่หาย |
| bn_ui.js | th.pickS | ยิ่งหลายใบ ยิ่งลุ้น BINGO ได้ง่าย · เลือกได้ 1–5 ใบ (ไม่เลือกทันเวลา = ค่าตั้งต้น) | ยิ่งหลายใบ ยิ่งมีลุ้น BINGO · เลือกได้ 1–5 ใบ (เลือกไม่ทัน = ใช้ค่าตั้งต้น) |
| bn_ui.js | th.pickScr | ผู้เล่นกำลังเลือกจำนวนการ์ดบนมือถือของตัวเอง | ทุกคนกำลังเลือกจำนวนการ์ดบนมือถือ |
| bn_ui.js | th.noNum | ไม่มีเลขนี้ในการ์ด รอลูกต่อไป | การ์ดคุณไม่มีเลขนี้ รอลุ้นลูกหน้า |
| bn_ui.js | th.autoTip | ไม่ทันก็ไม่เป็นไร ระบบวางให้เมื่อหมดเวลา | กดไม่ทันไม่เป็นไร หมดเวลาระบบวางให้เอง |
| bn_ui.js | th.stamped | ประทับแล้ว! | วางเหรียญแล้ว! |
| bn_ui.js | th.ptsL | ptsL:"คะแนน" | ptsL:"แต้ม" |
| bn_ui.js | th.youBingo | คุณ BINGO! | คุณได้ BINGO! |
| bn_ui.js | th.newCards | แจกการ์ดใหม่แล้ว รอเจ้าของห้องกดเล่นรอบต่อไป | แจกการ์ดใหม่แล้ว รอคนคุมห้องเริ่มรอบต่อไป |
| bn_ui.js | th.noneS | เดี๋ยวหมุนลูกต่อไปให้ | กำลังหมุนลูกต่อไป |
| bn_ui.js | th.dryH | ลูกบอลหมดเครื่อง ไม่มีใคร BINGO | ลูกหมดเครื่อง รอบนี้ไม่มีใคร BINGO |
| bn_ui.js | en.tagline | everyone plays 1–5 cards of their own, finish a line first for BINGO! | everyone plays 1–5 cards, and the first to finish a line gets BINGO! |
| bn_ui.js | en.pitch[2] | 🃏 1–5 cards each, same for everyone or your own pick | 🃏 1–5 cards each: same for all, or everyone picks |
| bn_ui.js | en.tips[0] | Tap any glowing square or the chip button = placed on every card with that number | Tap any glowing square or the chip button to mark every card with that number |
| bn_ui.js | en.tips[1] | Rankings are revealed at the end of each round, so nobody knows who's close to BINGO | Rankings stay hidden until the round ends, so nobody knows who's close to BINGO |
| bn_ui.js | en.tips[3] | Closed the page? Open the room link again, your score is safe | Closed the page by accident? Reopen the room link, your points are safe |
| bn_ui.js | en.pickS | More cards, more chances at BINGO | More cards, more shots at BINGO |
| bn_ui.js | en.noNum | Not on your cards, wait for the next ball | Not on your cards. Next ball coming up |
| bn_ui.js | en.autoTip | Too slow? It's placed for you when time runs out | Too slow? No worries, it's placed for you when time's up |
| bn_ui.js | en.stamped | stamped:"Stamped!" | stamped:"Chip placed!" |
| bn_ui.js | en.ptsL | ptsL:"Score" | ptsL:"Points" |
| bn_ui.js | en.newCards | New cards are dealt, waiting for the host to start the next round | New cards dealt. Waiting for the host to start the next round |
| bn_ui.js | en.noneS | Spinning the next ball shortly | Spinning the next ball… |
| fi_ui.js | th.tagline | เกมปาร์ตี้เสี่ยงดวง ทุกคนอยู่ในเรือลำเดียวกัน จะตกต่อหรือรีบกลับฝั่งก่อนเรือล่ม เล่นพร้อมกันบนมือถือ 2–40 คน | เกมปาร์ตี้วัดดวง ทุกคนลงเรือลำเดียวกัน จะตกปลาต่อ หรือรีบกลับฝั่งก่อนเรือล่ม? เล่นพร้อมกันบนมือถือ 2–40 คน |
| fi_ui.js | th.tips[0] | ใครกลับฝั่งช้า ได้ปลาตัวใหญ่ แต่เสี่ยงเรือล่ม | ยิ่งอยู่ในเรือนาน ยิ่งได้ปลาตัวใหญ่ แต่เสี่ยงเรือล่ม |
| fi_ui.js | th.tips[1] | ดูแถบอุปสรรค: ชนิดที่โผล่มาแล้ว 1 ครั้งคือสัญญาณอันตราย | ดูแถบอุปสรรคไว้ ชนิดไหนโผล่มาแล้ว 1 ครั้ง ระวังให้ดี |
| fi_ui.js | th.tips[2] | ไม่เลือกทันเวลา = กลับฝั่งอัตโนมัติ | เลือกไม่ทัน = กลับฝั่งอัตโนมัติ |
| fi_ui.js | th.tips[3] | เผลอปิดหน้าก็เปิดลิงก์ห้องเดิมได้ คะแนนไม่หาย | เผลอปิดหน้าไป เปิดลิงก์ห้องเดิมได้เลย แต้มไม่หาย |
| fi_ui.js | th.youHomeT | คุณกลับฝั่งแล้ว รอทริปหน้า | คุณกลับฝั่งแล้ว รอลุ้นทริปหน้า |
| fi_ui.js | th.hzOnce | hzOnce:"เจอแล้ว!",hzNone:"ยังไม่เจอ" | hzOnce:"โผล่แล้ว!",hzNone:"ยังไม่โผล่" |
| fi_ui.js | th.hzWarnT | ชนิดนี้โผล่อีกครั้ง = เรือล่ม | ถ้าโผล่อีกครั้ง เรือล่ม! |
| fi_ui.js | en.tagline | everyone shares one boat. Keep fishing or head home before it sinks. | everyone's in the same boat. Keep fishing, or head home before it sinks? |
| fi_ui.js | en.tips[3] | Closed the page? Open the room link again, your score is safe | Closed the page by accident? Reopen the room link, your points are safe |
| fi_ui.js | en.youHomeT | You're home, wait for the next trip | You're home safe. Next trip soon |
| fi_ui.js | en.hzWarnT | Same kind again = the boat sinks | One more of these and the boat sinks! |
| fr_ui.js | th.tagline | แล้วโหวตหาตัวคนกิน เล่นบนมือถือ 4–15 คน | แล้วช่วยกันโหวตหาตัวการ เล่นบนมือถือ 4–15 คน |
| fr_ui.js | th.pitch[1] | 🗣️ สนุกสุดตอนนั่งด้วยกัน คุยกัน เถียงกัน | 🗣️ สนุกสุดตอนนั่งด้วยกัน ได้คุย ได้เถียงกันเต็มที่ |
| fr_ui.js | th.tips[2] | คนแอบกินลองฟังคำใบ้คนอื่นก่อนแล้วตามน้ำ | ถ้าเป็นคนแอบกิน ฟังคำใบ้คนอื่นก่อน แล้วตามน้ำไป |
| fr_ui.js | th.wrongAcc | ห้องนี้จับผิดคน (${n}) | จับผิดตัว! (${n}) |
| fr_ui.js | th.guessYou | เดาชื่อขนมให้ถูกเพื่อเอาตัวรอด! | เดาชื่อขนมให้ถูก แล้วรอดไปเลย! |
| fr_ui.js | en.tagline | then you vote out the thief. | then vote to catch the thief. |
| fr_ui.js | en.tips[2] | As the thief, read the others' clues and go along | As the thief, hear the others' clues first and play along |
| fr_ui.js | en.wrongAcc | The room accused the wrong person (${n}) | Wrong person accused! (${n}) |
| fr_ui.js | en.rightH | guessed right! A free snack | guessed right! Free snack |
| ke_ui.js | th.tagline | ไพ่แคงวงเพื่อน เล่นบนมือถือ 2–5 คน จั่ว ทิ้ง ไหล ให้แต้มในมือน้อยที่สุด แล้วตะโกน “แคง!” ให้ถูกจังหวะ | ไพ่แคงวงเพื่อนบนมือถือ 2–5 คน จั่ว ทิ้ง ไหล ทำแต้มในมือให้น้อยที่สุด แล้วขาน “แคง!” ให้ถูกจังหวะ |
| ke_ui.js | th.pitch[2] | 🍺 มีโหมดวงเหล้า (เลือกได้) ใครแพ้จิบ | 🍺 มีโหมดวงเหล้าให้เลือก ใครแพ้จิบ |
| ke_ui.js | th.callSure | แตะอีกครั้งเพื่อแคง | แตะอีกทีเพื่อแคง |
| ke_ui.js | en.autoMv | time ran out, auto move | time's up, auto-played |
| ke_ui.js | en.roundEnd | Round ${r} over · hands up | Round ${r} over · show your hands |
| kg_ui.js | th.tagline | เกมการ์ดปาร์ตี้ เลือกเก็บเมนูทีละใบแล้วส่งต่อ | เกมการ์ดปาร์ตี้ เก็บเมนูทีละใบแล้วส่งต่อ |
| kg_ui.js | th.pitch[2] | 🧠 เกมละราว 10 นาที มีกลยุทธ์ให้คิด | 🧠 เกมละราว 10 นาที ได้วางแผนแย่งเมนู |
| kg_ui.js | th.tips[0] | ดูออเดอร์ก่อนเลือก การ์ดที่ครบชุดได้แต้มเยอะ | ดูออเดอร์ก่อนเลือก เก็บให้ครบชุดได้แต้มเยอะ |
| kg_ui.js | th.tips[2] | จำว่าคนถัดไปกำลังรออะไรอยู่ แล้วแย่งมาก่อน | สังเกตว่าคนถัดไปรอเมนูอะไร แล้วตัดหน้าเก็บไว้ก่อน |
| kg_ui.js | th.tips[3] | ไม่เลือกทันเวลา ระบบเลือกใบที่ดีที่สุดให้ | เลือกไม่ทัน ระบบเลือกใบที่ดีที่สุดให้ |
| kg_ui.js | th.allPicked | ทุกคนเลือกแล้ว | ทุกคนเลือกครบแล้ว |
| kg_ui.js | en.pitch[2] | 🧠 About 10 minutes a game, with real strategy | 🧠 About 10 minutes a game, with real strategy to plan |
| kg_ui.js | en.tips[2] | Remember what the next player wants and grab it first | Notice what the next player is after and grab it first |
| kg_ui.js | en.autoPick | Time ran out, the best card was picked for you | Time's up, the best card was picked for you |
| ps_ui.js | th.tagline | ไพ่ผสมสิบแบบที่คนไทยเล่นกัน จั่ว ทิ้ง จับคู่ให้ได้ 10 ครบ 3 คู่แล้วน็อก เล่นบนมือถือ 2–6 คน | ไพ่ผสมสิบแบบวงไทย จั่ว ทิ้ง จับคู่ให้ได้ 10 ครบ 3 คู่แล้วน็อก! เล่นบนมือถือ 2–6 คน |
| ps_ui.js | th.pitch[2] | ⚡ ตาละไม่กี่นาที เล่นต่อกันหลายตาได้สนุก | ⚡ ตาละไม่กี่นาที เล่นต่อหลายตาเพลิน ๆ |
| ps_ui.js | th.drawOk | drawOk:"ตกลง" | drawOk:"จั่วเลย" |
| ps_ui.js | th.pairHint | เก็บแล้วได้คู่เพิ่ม | เก็บใบนี้ได้คู่เพิ่ม |
| ps_ui.js | en.drawOk | drawOk:"OK" | drawOk:"Draw" |
| ps_ui.js | en.autoT | time ran out, auto move | time's up, auto-played |
| ps_ui.js | en.pairHint | Takes you a pair closer | Take it for one more pair |
| tw_ui.js | th.pitch[2] | ⏱️ เกมละราว 4 นาที" | ⏱️ เกมละราว 4 นาที จบไว เล่นซ้ำได้เรื่อย ๆ" |
| tw_ui.js | th.tips[0] | กองใหญ่ใครก็อยาก อย่าลืมว่าชนกันต้องแบ่ง | กองใหญ่ใคร ๆ ก็อยากได้ แต่ชนกันต้องแบ่งนะ |
| tw_ui.js | th.tips[3] | ไม่เลือกทันเวลา = ไม่ได้อะไรในรอบนั้น | เลือกไม่ทัน = รอบนั้นไม่ได้อะไรเลย |
| tw_ui.js | th.myScore | คะแนนตอนนี้ ${t} | แต้มตอนนี้ ${t} |
| tw_ui.js | en.pitch[2] | ⏱️ About 4 minutes a game" | ⏱️ About 4 minutes a game, quick to replay" |
| tw_ui.js | en.tips[0] | Everyone wants the big pile, and clashes split it | Everyone wants the big pile, but clashes split it |
