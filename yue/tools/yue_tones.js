// ด่านเสียง (lv 0) ของ CANTONESE QUIZ: ชุด 6 วรรณยุกต์ · พยัญชนะต้น · สระ/ตัวสะกด · เสียงกัก/พยางค์ไม่มีสระ
// แต่งเอง (ตัวอักษรและคำอ่านทั่วไป ไม่มีลิขสิทธิ์) → yue/data/tones.json
// แถว: [บท, อักษร, jyutping, ไทย, อังกฤษ, กลุ่ม] · กลุ่ม = รหัสชุด (ใช้หาตัวหลอก: ชุดเสียงเดียวกันต่างวรรณยุกต์)
const fs = require("fs"), path = require("path"), T = require("./yue_translit.js");
const SETS = [   // ชุดคลาสสิก: พยางค์เดียวกัน 6 เสียง
  ["si", "詩史試時市事", ["กลอน; บทกวี", "ประวัติศาสตร์", "ลอง", "เวลา; ตอน", "ตลาด; เมือง", "เรื่อง; ธุระ"], ["poem", "history", "try", "time", "market; city", "matter; thing"]],
  ["fu", "夫苦富扶婦父", ["สามี; ชาย", "ขม; ลำบาก", "รวย", "ประคอง; พยุง", "ผู้หญิง; สตรี", "พ่อ (ภาษาเขียน)"], ["husband; man", "bitter", "rich", "support; hold up", "woman", "father (formal)"]],
  ["ji", "衣椅意兒耳二", ["เสื้อผ้า", "เก้าอี้", "ความหมาย; ความคิด", "เด็ก; ลูก", "หู", "สอง"], ["clothes", "chair", "meaning; idea", "child", "ear", "two"]],
  ["jau", "優柚幼油有又", ["ดีเยี่ยม", "ส้มโอ", "เล็ก; ยังเด็ก", "น้ำมัน", "มี", "อีก; และ"], ["excellent", "pomelo", "young; small", "oil", "have", "again; also"]],
  ["fan", "分粉訓焚憤份", ["แบ่ง; นาที; คะแนน", "แป้ง; ผง; เส้นก๋วยเตี๋ยว", "อบรม; สอน", "เผา", "โกรธเคือง", "ส่วน; ชุด"], ["divide; minute; mark", "powder; rice noodles", "train; teach", "burn", "indignant", "portion; share"]],
  ["se", "些寫瀉蛇社射", ["บ้าง; นิดหน่อย", "เขียน", "ท้องเสีย; เท", "งู", "สังคม", "ยิง"], ["some; a little", "write", "diarrhoea; pour", "snake", "society", "shoot"]],
  ["wai", "威委畏圍偉胃", ["อำนาจ; สง่า", "มอบหมาย", "เกรงกลัว", "ล้อม", "ยิ่งใหญ่", "กระเพาะอาหาร"], ["power; mighty", "entrust", "fear", "surround", "great", "stomach"]],
  ["jan", "因隱印人引刃", ["เพราะ; สาเหตุ", "ซ่อน; แฝง", "พิมพ์; ตราประทับ", "คน", "ดึงดูด; นำ", "คมมีด; ใบมีด"], ["because; cause", "hidden", "print; stamp", "person", "lead; attract", "blade"]],
];
// พยัญชนะต้น / สระ / เสียงกัก: [อักษร, jyutping, ไทย, อังกฤษ]
const INI_A = [["爸", "baa1", "พ่อ", "dad"], ["怕", "paa3", "กลัว", "afraid"], ["媽", "maa1", "แม่", "mum"], ["花", "faa1", "ดอกไม้", "flower"], ["打", "daa2", "ตี; ทำ", "hit; do"],
  ["他", "taa1", "เขา (ภาษาเขียน)", "he (written)"], ["拿", "naa4", "หยิบ; ถือ", "take; hold"], ["啦", "laa1", "คำลงท้ายชักชวน", "(particle: suggestion)"], ["家", "gaa1", "บ้าน; ครอบครัว", "home; family"]];
const INI_B = [["卡", "kaa1", "บัตร; การ์ด", "card"], ["牙", "ngaa4", "ฟัน", "tooth"], ["蝦", "haa1", "กุ้ง", "shrimp"], ["瓜", "gwaa1", "แตง; ฟัก", "melon"], ["誇", "kwaa1", "โอ้อวด; เกินจริง", "boast; exaggerate"],
  ["蛙", "waa1", "กบ", "frog"], ["揸", "zaa1", "ถือ; ขับ (รถ)", "hold; drive"], ["茶", "caa4", "ชา", "tea"], ["沙", "saa1", "ทราย", "sand"], ["也", "jaa5", "ด้วย; ก็ (ภาษาเขียน)", "also (written)"]];
const FIN_A = [["三", "saam1", "สาม", "three"], ["山", "saan1", "ภูเขา", "mountain"], ["生", "saang1", "เกิด; ดิบ", "be born; raw"], ["雞", "gai1", "ไก่", "chicken"], ["狗", "gau2", "หมา", "dog"],
  ["心", "sam1", "หัวใจ; ใจ", "heart; mind"], ["新", "san1", "ใหม่", "new"], ["燈", "dang1", "โคมไฟ; ไฟ", "lamp; light"], ["車", "ce1", "รถ", "vehicle; car"], ["四", "sei3", "สี่", "four"], ["鏡", "geng3", "กระจก", "mirror"]];
const FIN_B = [["知", "zi1", "รู้", "know"], ["少", "siu2", "น้อย", "few; little"], ["點", "dim2", "จุด; ยังไง", "dot; how"], ["天", "tin1", "ฟ้า; วัน", "sky; day"], ["星", "sing1", "ดาว", "star"],
  ["多", "do1", "มาก", "many; much"], ["開", "hoi1", "เปิด", "open"], ["好", "hou2", "ดี; มาก", "good; very"], ["安", "on1", "สงบ; ปลอดภัย", "peace; safe"], ["港", "gong2", "ท่าเรือ; ฮ่องกง", "harbour; Hong Kong"]];
const FIN_C = [["姑", "gu1", "ป้า; อา (พี่น้องผู้หญิงของพ่อ)", "father's sister"], ["杯", "bui1", "แก้ว; ถ้วย", "cup"], ["碗", "wun2", "ชาม", "bowl"], ["東", "dung1", "ตะวันออก", "east"], ["靴", "hoe1", "รองเท้าบูต", "boot"],
  ["香", "hoeng1", "หอม", "fragrant"], ["腳", "goek3", "เท้า; ขา", "foot; leg"], ["水", "seoi2", "น้ำ", "water"], ["春", "ceon1", "ฤดูใบไม้ผลิ", "spring"], ["出", "ceot1", "ออก", "go out"],
  ["書", "syu1", "หนังสือ", "book"], ["完", "jyun4", "จบ; เสร็จ", "finish"], ["雪", "syut3", "หิมะ", "snow"]];
const CHK = [["一", "jat1", "หนึ่ง", "one"], ["八", "baat3", "แปด", "eight"], ["六", "luk6", "หก", "six"], ["色", "sik1", "สี", "colour"], ["錫", "sek3", "ดีบุก; หอมแก้ม", "tin; kiss"],
  ["食", "sik6", "กิน", "eat"], ["唔", "m4", "ไม่", "not"], ["五", "ng5", "ห้า", "five"], ["吳", "ng4", "แซ่อึ้ง/โง้ว (นามสกุล)", "Ng (surname)"]];
const rows = [], add = (u, list, g) => list.forEach(([w, jp, th, en]) => rows.push([u, w, jp, th, en, g]));
const setRows = (u, k) => { const [syl, chars, th, en] = SETS[k]; [...chars].forEach((c, i) => rows.push([u, c, syl + (i + 1), th[i], en[i], "set:" + syl])); };
setRows(1, 0); setRows(2, 1); setRows(2, 2); setRows(3, 3); setRows(3, 4); setRows(4, 5); setRows(4, 6); setRows(4, 7);
add(5, INI_A, "ini"); add(6, INI_B, "ini"); add(7, FIN_A, "fin"); add(8, FIN_B, "fin"); add(9, FIN_C, "fin"); add(10, CHK, "chk");
for (const r of rows) if (!T.isValid(r[2])) throw new Error("Jyutping ผิด " + r.join(" "));
const seen = new Set(); for (const r of rows) { const k = r[1] + r[2]; if (seen.has(k)) throw new Error("ซ้ำ " + k); seen.add(k); }
fs.writeFileSync(path.join(__dirname, "..", "data", "tones.json"), JSON.stringify(rows));
const by = {}; rows.forEach(r => by[r[0]] = (by[r[0]] || 0) + 1);
console.log("tone-stage items", rows.length, "units", JSON.stringify(by));
