// WHO LIED? · ตัวละครสาธารณะ 12 ตัว (ใช้ทั้งหน้าเกมและเซิร์ฟเวอร์) · อาชีพไม่มีพลังพิเศษ และไม่ผูกกับฝ่ายใด
// ภาพ: wl/art/ch/<id>.webp (ตัดจาก chars-1/2/3.png ด้วย wl/tools/wl_art.py) · ป้ายบนการ์ดเป็นภาษาอังกฤษ · jobTh = อาชีพภาษาไทยสำหรับเมนูไทย
const WL_CHARS = [
  { id: "CH01", name: "MIN", job: "Investigative Reporter", jobTh: "นักข่าวสายสืบสวน" }, { id: "CH02", name: "MAX", job: "App Developer", jobTh: "นักพัฒนาแอป" },
  { id: "CH03", name: "BELLE", job: "Event Planner", jobTh: "นักวางแผนจัดงาน" }, { id: "CH04", name: "JAY", job: "Mystery Writer", jobTh: "นักเขียนนิยายสืบสวน" },
  { id: "CH05", name: "ZOE", job: "Building Caretaker", jobTh: "ผู้ดูแลอาคาร" }, { id: "CH06", name: "KEN", job: "Records Clerk", jobTh: "เจ้าหน้าที่งานเอกสาร" },
  { id: "CH07", name: "RUBY", job: "Photographer", jobTh: "ช่างภาพ" }, { id: "CH08", name: "NEO", job: "Audio Editor", jobTh: "นักตัดต่อเสียง" },
  { id: "CH09", name: "MAYA", job: "Business Consultant", jobTh: "ที่ปรึกษาธุรกิจ" }, { id: "CH10", name: "TOBY", job: "Maintenance Technician", jobTh: "ช่างซ่อมบำรุง" },
  { id: "CH11", name: "SKY", job: "Spatial Designer", jobTh: "นักออกแบบพื้นที่" }, { id: "CH12", name: "LEO", job: "Watch Collector", jobTh: "นักสะสมนาฬิกา" },
];
if (typeof module === "object" && module.exports) module.exports = WL_CHARS;
