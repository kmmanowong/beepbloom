# Content changes · others (dd · wl · ww · pc · wh · mm) · 11 พ.ย. 2569

ขอบเขต: ข้อความ UI เท่านั้น (ปุ่ม สถานะ คำใบ้ ข้อความผิดพลาด แท็กไลน์) · ไม่แตะกติกา บทบาท/ความสามารถ คดี การ์ด รายการวงล้อ ตัวเลข/การคิดแต้ม key โครงสร้าง และ ${...}

หลักที่ใช้: host = "คนคุมห้อง" ทุกไฟล์ (เดิมปน คนสร้างห้อง/คนคุมเกม/เจ้าของห้อง) · "จอกลาง" → "จอใหญ่" · เกมปาร์ตี้ใช้ "แต้ม" แทน "คะแนน" (dd) · ตัด "!" ท้ายปุ่ม · error ใช้ "กดถี่เกินไป" แทน "ทำรายการ" · รหัสห้องผิดใช้ "ใส่รหัสห้อง 6 ตัว" ให้ตรงกันทุกเกม

หมายเหตุ: ww/wl `how[0..1]` เปลี่ยนเฉพาะคำเรียก host (เจ้าของห้อง → คนคุมห้อง) ความหมายกติกาเดิม · ข้อความโหมด 18+/ดื่มอย่างรับผิดชอบคงสาระครบ (wh adultOk แค่ระบุ "ทุกคน" ให้ตรงกับคำถามที่ถามว่าทุกคนในวงอายุ 18+)

## จำนวนที่แก้

| ไฟล์ | สตริง |
|---|---|
| dd/dd_i18n.js | 34 |
| wl/wl_i18n.js | 22 |
| ww/ww_i18n.js | 20 |
| pc/pc_i18n.js | 33 |
| pc/pc_i18n_minis.js | 8 |
| wh/wh_app.js | 5 |
| mm/mm_app.js | 5 |
| **รวม** | **127** |

(goG นับ 10 สตริงต่อภาษา)

## รายการ

| ไฟล์ | key | ก่อน | หลัง |
|---|---|---|---|
| dd/dd_i18n.js | th.tagline | สะสมคะแนน ลุ้นอันดับบนจอใหญ่" | สะสมแต้ม ลุ้นอันดับบนจอใหญ่" |
| dd/dd_i18n.js | th.pitch[1] | "🖥️ เปิดจอใหญ่ (โปรเจกเตอร์/ทีวี) โชว์คำถามและอันดับได้" | "🖥️ เปิดจอใหญ่ (โปรเจกเตอร์/ทีวี) ให้ทุกคนเห็นคำถามและอันดับ" |
| dd/dd_i18n.js | th.pitch[2] | เล่นครบทุกรอบ คะแนนรวมสูงสุดชนะ" | เล่นครบทุกรอบ แต้มรวมสูงสุดชนะ" |
| dd/dd_i18n.js | th.listenHost | listenHost:"ฟังคนคุมเกมอธิบาย / อ่านกติกา แล้วรอเริ่ม" | listenHost:"ฟังคนคุมห้องอธิบายหรืออ่านกติกา แล้วรอเริ่ม" |
| dd/dd_i18n.js | th.est | เต็ม ${n*100} คะแนน` | เต็ม ${n*100} แต้ม` |
| dd/dd_i18n.js | th.playTooS | playTooS:"คนสร้างห้องคุมเกมได้ และร่วมแข่งได้ด้วย" | playTooS:"คุณคุมห้องและร่วมแข่งไปด้วยได้" |
| dd/dd_i18n.js | th.tips[2] | "เลือกแล้วต้องกดยืนยัน ไม่ยืนยันทันเวลา = 0 คะแนน" | "เลือกแล้วอย่าลืมกดยืนยัน ไม่ยืนยันทันเวลา = 0 แต้ม" |
| dd/dd_i18n.js | th.tips[3] | "เผลอปิดหน้าก็เปิดลิงก์ห้องเดิมได้ คะแนนไม่หาย" | "เผลอปิดหน้า? เปิดลิงก์ห้องเดิมได้เลย แต้มไม่หาย" |
| dd/dd_i18n.js | th.waitHost | waitHost:"รอคนสร้างห้องกดเริ่มเกม…" | waitHost:"รอคนคุมห้องกดเริ่มเกม…" |
| dd/dd_i18n.js | th.kickT | kickT:"คะแนนของคนนี้จะถูกลบ เข้าห้องใหม่ได้อีกครั้ง" | kickT:"แต้มของคนนี้จะถูกลบ แต่เข้าห้องใหม่ได้อีกครั้ง" |
| dd/dd_i18n.js | th.hostTag | hostTag:"คุมเกม" | hostTag:"คุมห้อง" |
| dd/dd_i18n.js | th.endT | endT:"คะแนนที่ได้ถึงตอนนี้จะเป็นผลสุดท้าย" | endT:"แต้มที่ได้ถึงตอนนี้จะเป็นผลสุดท้าย" |
| dd/dd_i18n.js | th.total | total:"คะแนนรวม" | total:"แต้มรวม" |
| dd/dd_i18n.js | th.ptsU | ptsU:"คะแนน" | ptsU:"แต้ม" |
| dd/dd_i18n.js | th.scoreH | scoreH:"คะแนน" | scoreH:"การคิดแต้ม" |
| dd/dd_i18n.js | th.sScore | sScore:"คะแนน" | sScore:"แต้ม" |
| dd/dd_i18n.js | th.leaveT | คะแนนยังอยู่ครบ (รอบที่ไม่ได้ตอบได้ 0) | แต้มยังอยู่ครบ (รอบที่ไม่ได้ตอบได้ 0) |
| dd/dd_i18n.js | th.newRoomOk | newRoomOk:"สร้างห้องใหม่แล้ว ส่งรหัสให้ทุกคนอีกครั้ง" | newRoomOk:"สร้างห้องใหม่แล้ว ส่งรหัสใหม่ให้ทุกคนเลย" |
| dd/dd_i18n.js | th.spectate | spectate:"คุณเป็นคนคุมเกม (ไม่ได้ร่วมแข่ง)" | spectate:"คุณคุมห้องอยู่ (ไม่ได้ร่วมแข่ง)" |
| dd/dd_i18n.js | th.e.not_host | not_host:"เฉพาะคนสร้างห้องเท่านั้น" | not_host:"ทำได้เฉพาะคนคุมห้อง" |
| dd/dd_i18n.js | th.takenOk | takenOk:"นั่นคือฉัน — กลับเข้าห้อง" | takenOk:"ฉันเอง กลับเข้าห้อง" |
| dd/dd_i18n.js | th.youOut | youOut:"คุณตกรอบแล้ว — นั่งลุ้นต่อ" | youOut:"คุณตกรอบแล้ว นั่งลุ้นต่อได้เลย" |
| dd/dd_i18n.js | th.lateWatch | lateWatch:"เข้ามาหลังเริ่มด่าน — ชมอย่างเดียว" | lateWatch:"เข้ามาหลังเริ่มด่าน ดูอย่างเดียวก่อนนะ" |
| dd/dd_i18n.js | th.e.rate | rate:"ทำบ่อยเกินไป ลองใหม่อีกสักครู่" | rate:"กดถี่เกินไป รออีกสักครู่" |
| dd/dd_i18n.js | en.tagline | "An office party game: everyone plays at once on their own phone. Pick from 10 mini-games, one total score, live rankings on the big screen." | "An office party game where everyone plays at once on their own phone. Pick from 10 mini-games, rack up points and watch the live rankings on the big screen." |
| dd/dd_i18n.js | en.pitch[1] | "🖥️ Open a big screen (projector/TV) for questions and rankings" | "🖥️ Put a big screen up (projector/TV) so everyone sees questions and rankings" |
| dd/dd_i18n.js | en.listenHost | "Listen to the host / read the rules, then wait for the start" | "Listen to the host or read the rules, then wait for the start" |
| dd/dd_i18n.js | en.playTooS | "The room creator controls the game and can compete as well" | "You run the room and compete too" |
| dd/dd_i18n.js | en.tips[2] | "Choosing isn't enough: press Confirm. Not confirmed in time = 0" | "Pick, then press Confirm. Not confirmed in time = 0" |
| dd/dd_i18n.js | en.fewOk | fewOk:"Start" | fewOk:"Start anyway" |
| dd/dd_i18n.js | en.newRoomOk | "New room created: share the new code with everyone" | "New room ready: share the new code with everyone" |
| dd/dd_i18n.js | en.takenOk | "That's me — rejoin" | "That's me, rejoin" |
| dd/dd_i18n.js | en.youOut | "You're out — keep watching" | "You're out, keep watching" |
| dd/dd_i18n.js | en.lateWatch | "You joined after this started — watching only" | "You joined mid-game, watching for now" |
| wl/wl_i18n.js | th.createS | "คุณจะเป็นเจ้าของห้องและเล่นด้วย (ดูบทลับของคนอื่นไม่ได้)" | "คุณจะเป็นคนคุมห้องและเล่นด้วย (ดูบทลับของคนอื่นไม่ได้)" |
| wl/wl_i18n.js | th.needName | needName: "ใส่ชื่อเล่นก่อน" | needName: "ใส่ชื่อเล่นก่อนนะ" |
| wl/wl_i18n.js | th.joinBad | joinBad: "รหัสห้องต้องมี 6 ตัว" | joinBad: "ใส่รหัสห้อง 6 ตัว" |
| wl/wl_i18n.js | th.how[0] (คำเรียก host เท่านั้น) | "เจ้าของห้องสร้างห้อง เพื่อนสแกน QR หรือใส่รหัส" | "คนคุมห้องสร้างห้อง เพื่อนสแกน QR หรือใส่รหัส" |
| wl/wl_i18n.js | th.copied | copied: "คัดลอกแล้ว" | copied: "คัดลอกลิงก์แล้ว" |
| wl/wl_i18n.js | th.host | host: "เจ้าของห้อง" | host: "คนคุมห้อง" |
| wl/wl_i18n.js | th.waitHost | "รอเจ้าของห้องเริ่มคดี" | "รอคนคุมห้องเริ่มคดี" |
| wl/wl_i18n.js | th.kick | kick: "นำออก" | kick: "เอาออก" |
| wl/wl_i18n.js | th.tieDo | "คู่หลักฐานได้คะแนนเท่ากัน · เลือกหนึ่งคู่จากรายการนี้" | "คู่หลักฐานได้โหวตเท่ากัน · เลือก 1 คู่จากรายการนี้" |
| wl/wl_i18n.js | th.skip | "ข้ามช่วงนี้ (เจ้าของห้อง)" | "ข้ามช่วงนี้ (คนคุมห้อง)" |
| wl/wl_i18n.js | th.votesH | votesH: "คะแนนโหวต" | votesH: "ผลโหวต" |
| wl/wl_i18n.js | th.waitNext | "รอเจ้าของห้องพากลับห้อง" | "รอคนคุมห้องพากลับห้องรอ" |
| wl/wl_i18n.js | th.e.rate | rate: "ทำรายการถี่เกินไป รอสักครู่" | rate: "กดถี่เกินไป รอสักครู่" |
| wl/wl_i18n.js | th.e.not_host | not_host: "เฉพาะเจ้าของห้อง" | not_host: "ทำได้เฉพาะคนคุมห้อง" |
| wl/wl_i18n.js | th.playTooS | (เหมาะกับคนดำเนินงานหรือเปิดจอใหญ่) | (เหมาะกับคนดำเนินเกมหรือเปิดจอใหญ่) |
| wl/wl_i18n.js | th.gmS | "คุณเห็นเฉพาะข้อมูลสาธารณะเหมือนจอกลาง และใช้ปุ่มของเจ้าของห้องได้" | "คุณเห็นเฉพาะข้อมูลสาธารณะเหมือนจอใหญ่ และใช้ปุ่มของคนคุมห้องได้" |
| wl/wl_i18n.js | th.screenBtn | screenBtn: "เปิดจอกลาง" | screenBtn: "เปิดจอใหญ่" |
| wl/wl_i18n.js | th.screenS | "เปิดลิงก์นี้บนทีวีหรือโปรเจกเตอร์ แสดงเฉพาะข้อมูลที่ทุกคนเห็นได้" | "เปิดลิงก์นี้บนทีวีหรือโปรเจกเตอร์ จอนี้แสดงเฉพาะข้อมูลที่ทุกคนเห็นได้" |
| wl/wl_i18n.js | th.screenCopy | "คัดลอกลิงก์จอกลาง" | "คัดลอกลิงก์จอใหญ่" |
| wl/wl_i18n.js | th.scrNoVote | "ทุกคนลงคะแนนลับบนมือถือของตัวเอง" | "ทุกคนโหวตลับบนมือถือของตัวเอง" |
| wl/wl_i18n.js | en.createS | "You'll own the room and play too (you can't see anyone else's secrets)" | "You'll host the room and play too (you can't see anyone else's secrets)" |
| wl/wl_i18n.js | en.joinBad | "Room code has 6 characters" | "Enter the 6-character room code" |
| ww/ww_i18n.js | th.createS | "คุณจะเป็นเจ้าของห้อง จัดที่นั่ง เลือกชุดบท และกดเริ่มเกม" | "คุณจะเป็นคนคุมห้อง: จัดที่นั่ง เลือกชุดบท และกดเริ่มเกม" |
| ww/ww_i18n.js | th.needName | needName: "ใส่ชื่อเล่นก่อน" | needName: "ใส่ชื่อเล่นก่อนนะ" |
| ww/ww_i18n.js | th.joinBad | joinBad: "รหัสห้องต้องมี 6 ตัว" | joinBad: "ใส่รหัสห้อง 6 ตัว" |
| ww/ww_i18n.js | th.how[0] (คำเรียก host เท่านั้น) | "เจ้าของห้องสร้างห้อง เพื่อนสแกน QR | "คนคุมห้องสร้างห้อง เพื่อนสแกน QR |
| ww/ww_i18n.js | th.how[1] (คำเรียก host เท่านั้น) | "เจ้าของห้องจัดลำดับที่นั่ง | "คนคุมห้องจัดลำดับที่นั่ง |
| ww/ww_i18n.js | th.copied | copied: "คัดลอกแล้ว" | copied: "คัดลอกลิงก์แล้ว" |
| ww/ww_i18n.js | th.host | host: "เจ้าของห้อง" | host: "คนคุมห้อง" |
| ww/ww_i18n.js | th.kick | kick: "นำออก" | kick: "เอาออก" |
| ww/ww_i18n.js | th.setCustom | "ชุดที่เจ้าของห้องเลือก" | "ชุดที่คนคุมห้องเลือก" |
| ww/ww_i18n.js | th.waitHost | waitHost: "รอเจ้าของห้องเริ่มเกม" | waitHost: "รอคนคุมห้องเริ่มเกม" |
| ww/ww_i18n.js | th.screenBtn | screenBtn: "เปิดจอกลาง" | screenBtn: "เปิดจอใหญ่" |
| ww/ww_i18n.js | th.screenS | "เปิดลิงก์นี้บนทีวีหรือโปรเจกเตอร์ แสดงเฉพาะข้อมูลที่ทุกคนเห็นได้" | "เปิดลิงก์นี้บนทีวีหรือโปรเจกเตอร์ จอนี้แสดงเฉพาะข้อมูลที่ทุกคนเห็นได้" |
| ww/ww_i18n.js | th.scrWait | · รอเจ้าของห้องเริ่มเกม` | · รอคนคุมห้องเริ่มเกม` |
| ww/ww_i18n.js | th.gmS | "คุณเห็นเฉพาะข้อมูลสาธารณะเหมือนจอกลาง และใช้ปุ่มของเจ้าของห้องได้" | "คุณเห็นเฉพาะข้อมูลสาธารณะเหมือนจอใหญ่ และใช้ปุ่มของคนคุมห้องได้" |
| ww/ww_i18n.js | th.skip | skip: "ข้าม (เจ้าของห้อง)" | skip: "ข้าม (คนคุมห้อง)" |
| ww/ww_i18n.js | th.endDay | "จบวันนี้ (เจ้าของห้อง)" | "จบวันนี้ (คนคุมห้อง)" |
| ww/ww_i18n.js | th.waitNext | "รอเจ้าของห้องเริ่มตาใหม่" | "รอคนคุมห้องเริ่มตาใหม่" |
| ww/ww_i18n.js | th.e.rate | rate: "ทำรายการถี่เกินไป รอสักครู่" | rate: "กดถี่เกินไป รอสักครู่" |
| ww/ww_i18n.js | th.e.not_host | not_host: "เฉพาะเจ้าของห้อง" | not_host: "ทำได้เฉพาะคนคุมห้อง" |
| ww/ww_i18n.js | en.joinBad | "Room codes have 6 characters" | "Enter the 6-character room code" |
| pc/pc_i18n.js | th.go | go:"เริ่มเปิดไพ่!" | go:"เริ่มเปิดไพ่" |
| pc/pc_i18n.js | th.goG (10 ปุ่ม: ตัด "!" ตามกฎปุ่ม) | goG:{deck:"🃏 เริ่มเปิดไพ่!",king:"👑 เริ่มเกม King!",hilo:"🃏 เริ่มเปิดไพ่!",dice:"🎲 เริ่มทอยลูกเต๋า!",bomb:"💣 เริ่มเกม!",hot:"⏱️ เริ่มเกม!",act:"🃏 เริ่มเปิดไพ่สั่งทำ!",tod:"🤫 เริ่มจริงหรือกล้า!",chal:"🏆 เริ่มไพ่ท้าทาย!",nh:"🙋 เริ่มไพ่เคยไม่เคย!"} | goG:{deck:"🃏 เริ่มเปิดไพ่",king:"👑 เริ่มเกม King",hilo:"🃏 เริ่มเปิดไพ่",dice:"🎲 เริ่มทอยลูกเต๋า",bomb:"💣 เริ่มเกม",hot:"⏱️ เริ่มเกม",act:"🃏 เริ่มเปิดไพ่สั่งทำ",tod:"🤫 เริ่มจริงหรือกล้า",chal:"🏆 เริ่มไพ่ท้าทาย",nh:"🙋 เริ่มไพ่เคยไม่เคย"} |
| pc/pc_i18n.js | th.needP | needP:"ต้องมีอย่างน้อย 2 คน" | needP:"ต้องมีผู้เล่นอย่างน้อย 2 คน" |
| pc/pc_i18n.js | th.dupName | dupName:"มีชื่อซ้ำกัน" | dupName:"มีชื่อซ้ำกัน แก้ให้ไม่ซ้ำก่อนนะ" |
| pc/pc_i18n.js | th.kOpen | kOpen:"🃏 เปิดไพ่!" | kOpen:"🃏 เปิดไพ่" |
| pc/pc_i18n.js | th.pointBtn | pointBtn:"☝️ มีคนชี้!" | pointBtn:"☝️ มีคนชี้นิ้ว" |
| pc/pc_i18n.js | th.queenBtn | queenBtn:"🤐 มีคนคุยกับราชินี!" | queenBtn:"🤐 มีคนคุยกับราชินี" |
| pc/pc_i18n.js | th.again | again:"เล่นใหม่ชื่อเดิม" | again:"เล่นอีกรอบ (ชื่อเดิม)" |
| pc/pc_i18n.js | en.go | go:"Start flipping!" | go:"Start flipping" |
| pc/pc_i18n.js | en.goG (10 ปุ่ม: ตัด "!") | goG:{deck:"🃏 Start flipping!",king:"👑 Start King!",hilo:"🃏 Start flipping!",dice:"🎲 Start rolling!",bomb:"💣 Start!",hot:"⏱️ Start!",act:"🃏 Start Action Cards!",tod:"🤫 Start Truth or Dare!",chal:"🏆 Start Challenges!",nh:"🙋 Start Never Have I Ever!"} | goG:{deck:"🃏 Start flipping",king:"👑 Start King",hilo:"🃏 Start flipping",dice:"🎲 Start rolling",bomb:"💣 Start",hot:"⏱️ Start",act:"🃏 Start Action Cards",tod:"🤫 Start Truth or Dare",chal:"🏆 Start Challenges",nh:"🙋 Start Never Have I Ever"} |
| pc/pc_i18n.js | en.dupName | dupName:"Two players have the same name" | dupName:"Two players have the same name. Rename one first" |
| pc/pc_i18n.js | en.kOpen | kOpen:"🃏 Flip them!" | kOpen:"🃏 Flip them" |
| pc/pc_i18n.js | en.pointBtn | pointBtn:"☝️ Someone pointed!" | pointBtn:"☝️ Someone pointed" |
| pc/pc_i18n.js | en.queenBtn | queenBtn:"🤐 Someone talked to the Queen!" | queenBtn:"🤐 Someone talked to the Queen" |
| pc/pc_i18n.js | en.again | again:"Replay, same names" | again:"Play again (same names)" |
| pc/pc_i18n_minis.js | th.dRoll | dRoll:"🎲 ทอยเลย!" | dRoll:"🎲 ทอยเลย" |
| pc/pc_i18n_minis.js | th.hotStart | hotStart:"💣 เริ่มรอบ!" | hotStart:"💣 เริ่มรอบ" |
| pc/pc_i18n_minis.js | th.bGuess | bGuess:"💣 ทาย!" | bGuess:"💣 ทาย" |
| pc/pc_i18n_minis.js | th.kOpenS | kOpenS:"เปิดไพ่!" | kOpenS:"เปิดไพ่" |
| pc/pc_i18n_minis.js | en.dRoll | dRoll:"🎲 Roll!" | dRoll:"🎲 Roll" |
| pc/pc_i18n_minis.js | en.hotStart | hotStart:"💣 Start round!" | hotStart:"💣 Start round" |
| pc/pc_i18n_minis.js | en.bGuess | bGuess:"💣 Guess!" | bGuess:"💣 Guess" |
| pc/pc_i18n_minis.js | en.kOpenS | kOpenS:"Flip!" | kOpenS:"Flip" |
| wh/wh_app.js | I.th.spin | spin:"หมุนเลย!" | spin:"หมุนเลย" |
| wh/wh_app.js | I.th.need2 | need2:"ต้องมีอย่างน้อย 2 รายการ" | need2:"ใส่อย่างน้อย 2 รายการ" |
| wh/wh_app.js | I.th.adultOk | adultOk:"อายุ 18+ แล้ว" | adultOk:"ทุกคนอายุ 18+ แล้ว" |
| wh/wh_app.js | I.en.spin | spin:"Spin!" | spin:"Spin" |
| wh/wh_app.js | I.en.switchT | "Your typed list is kept, you can switch back · removed items come back" | "Your typed list is kept, so you can switch back · removed items return" |
| mm/mm_app.js | I.th.again2 | again2:"เล่นอีก (ฝึก)" | again2:"เล่นซ้ำ (รอบฝึก)" |
| mm/mm_app.js | I.th.quitOk | quitOk:"ออก" | quitOk:"ออกจากรอบ" |
| mm/mm_app.js | I.th.get | get:"กดปุ่มไหนก็ได้เพื่อเริ่ม" | get:"กดปุ่มไหนก็ได้ เริ่มเลย" |
| mm/mm_app.js | I.th.lost | "เพื่อนยังนำอยู่ ลองใหม่!" | "เพื่อนยังนำอยู่ ลองอีกรอบ!" |
| mm/mm_app.js | I.en.quitOk | quitOk:"Leave" | quitOk:"Leave round" |

## ทดสอบ

- `node --check` ผ่านทั้ง 7 ไฟล์
- `node ww/tools/ww_test.js` ผ่าน
- mm ไม่มีชุดทดสอบ
