# lit.json fact-check notes (reviewer fcL1)

Status: verification done for all 90; patches applied via scratchpad script fcL1_patch.py.

## Key sources fetched
- vajirayana พระอภัยมณี TOC + ตอน 1, 9, 10, 13, 14 (ผีเสื้อตาย กลายเป็นหิน), 24 (ม้านิลมังกร หางนาค, ชีเปลือย), 25 (การะเวก), 26 (อุศเรนอกแตกตาย), 33 (ย่องตอด ตาเดียว สะกดทัพ)
- vajirayana ขุนช้างขุนแผน ฉบับหอสมุดแห่งชาติ: TOC (ภรรยาขุนแผน, ศรีมาลา, พลายงามอาสา), ตอน 11 (พิมเปลี่ยนชื่อวันทองเพราะป่วย, สายทองพี่เลี้ยง), 24 (ลูกผู้ชายลายมือนั้นคือยศ = นางวันทองสอนพลายงาม; ทองประศรีเลี้ยงหลาน), 33 (ขุนแผน = "พระกาญจน์บุรี" ไม่ใช่ "พระยา"), ตำนานเสภา (ครูแจ้ง ดังในรัชกาลที่ 4, เรื่องจริงในกรุงเก่า, กรับ, สุนทรภู่แต่งตอนกำเนิดพลายงาม)
- vajirayana ประวัติสุนทรภู่ (โคบุตร, เมืองแกลง ~2350, พระบาท, พระไชยสุริยา, นิราศสุพรรณ, เมืองเพชร "ดีพอ ๆ กับภูเขาทอง" not "รอง", 49→94 เล่ม)
- Thai PBS 341272: quote #7 "อันอ้อยตาลหวานลิ้นแล้วสิ้นทราก แต่ลมปากหวานหูไม่รู้หาย" = เพลงยาวถวายโอวาท. lit-077 quote does not contain สิ้นซาก (note was about 075 only).
- th.wiki สุนทรภู่: เมืองแกลง 2349 (vajirayana ~2350) → exp says ราว 2349–2350; สุภาษิตสอนหญิง dispute (ภู่ จุลละภมร, เสนอโดยเทพ สุนทรศารทูล)
- trueplookpanya สามัคคีเภท (2nd source for 054/055); en.wiki Macchanu (035); silpa-mag ?p=101352 (039; page 403 to fetch, content confirmed via search snippet)

## Decisions
- DROP 033 (ลพบุรีของหนุมาน): only th.wiki; no 2nd source found; also near geo.json Lopburi-monkey item.
- DROP 037 (กล่องดวงใจฝากโคบุตร): only th.wiki; no 2nd source found.
- 005 010 012 020 021 023 026 → 2nd source found (vajirayana) → kept, conf high.
- 035 → en.wiki 2nd (weak) → medium. 039 → silpa-mag → high.
- 013/021/053/060/065/067/072/073/080: removed royal references (ทรง/ทูล/ตามเสด็จ/วังหน้า/ถวายเจ้านาย, กรมพระยาดำรงฯ).
- 014: premise order was wrong (rescue from ผีเสื้อยักษ์ happened after the adoption) → rewritten.
- 020: rank in text is พระกาญจนบุรี; th.wiki says later พระยา → question now asks the city name only.
- 026: wiki says ร.3, ตำนานเสภา says ร.4 → removed reign from question.
- 042 hint2/exp ระเด่น-ระตู claim unsupported → replaced. 043 exp corrected per wiki. 055 hint 2 unsupported → replaced. 065 "รองภูเขาทอง" → "เทียบได้กับ". 005 exp statue claim removed. 015 ราชาธิราช claim removed.
- Single-Wikipedia-page items without a 2nd source downgraded to conf medium.
