const fs=require("fs"),path=require("path");
// 11 พ.ย. 2569: en_i18n.js ถูกแก้มือโดยทีมคอนเทนต์ (ดู content/changes/quiz-a.md) · รันสคริปต์นี้จะเขียนทับ → ต้องใส่ --force และย้ายการแก้เข้า en_i18n_overrides.js ก่อน
if(!process.argv.includes("--force")){console.error("en_i18n.js แก้มือแล้ว · ย้ายการแก้ใน content/changes/quiz-a.md เข้า en_i18n_overrides.js ก่อน แล้วรันด้วย --force");process.exit(1)}
const src=fs.readFileSync(path.join(__dirname,"../../hsk/hsk_i18n.js"),"utf8");
const I18N=new Function(src+";return I18N")();
const O=require("./en_i18n_overrides.js");
const DROP=["furiH","furiS","furiO","tagN"];
const ser=v=>typeof v==="function"?v.toString():Array.isArray(v)?"["+v.map(ser).join(",")+"]":v&&typeof v==="object"?"{"+Object.entries(v).map(([k,x])=>JSON.stringify(k)+":"+ser(x)).join(",")+"}":JSON.stringify(v);
let out="// ENGLISH QUIZ · ข้อความสองภาษา (ไทย / อังกฤษ) — สร้างจาก tools/en_i18n_build.js\nconst LNn=l=>[\"\",\"A1\",\"A2\",\"B1\",\"B2\",\"C1\",\"C2\"][l];\nconst I18N={";
for(const lang of ["th","en"]){const b={...I18N[lang]};for(const k of DROP)delete b[k];for(const [k,v] of Object.entries(O[lang])){if(k==="achs")b.achs={...b.achs,...v};else b[k]=v}
  out+=lang+":{"+Object.entries(b).map(([k,v])=>JSON.stringify(k)+":"+ser(v)).join(",\n")+"},\n"}
out+="};\n";
// ตรวจคำที่ยังค้างจาก HSK
const left=out.match(/HSK|ภาษาจีน|จีน|Chinese|hanzi|Hanzi|พินอิน|pinyin|汉|你/g);
fs.writeFileSync(path.join(__dirname,"../en_i18n.js"),out);console.log("written",out.length,"leftovers",left);
