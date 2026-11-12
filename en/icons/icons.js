// ไอคอนในเกม ENGLISH QUIZ: SVG ล้วน พื้นหลังโปร่งใส · โทนเดียวกับปก (ม่วง ขาวนวล ยอดอ่อนเขียว)
const O = "#2a1e55";   // เส้นขอบ
const defs = `
<linearGradient id="pu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a99bff"/><stop offset="1" stop-color="#6b55e6"/></linearGradient>
<linearGradient id="pu2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a76f5"/><stop offset="1" stop-color="#4d3bb8"/></linearGradient>
<linearGradient id="li" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e3dcff"/></linearGradient>
<linearGradient id="gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a8f0b0"/><stop offset="1" stop-color="#4fbf6a"/></linearGradient>
<linearGradient id="go" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe49a"/><stop offset="1" stop-color="#f0a92e"/></linearGradient>
<linearGradient id="bl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fe3ff"/><stop offset="1" stop-color="#4a9be0"/></linearGradient>
<linearGradient id="re" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb08a"/><stop offset="1" stop-color="#f0533f"/></linearGradient>
<linearGradient id="pk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc2e0"/><stop offset="1" stop-color="#e46aa8"/></linearGradient>`;
const sprout = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 C-2 -8 -2 -12 0 -16" stroke="${O}" stroke-width="4" fill="none" stroke-linecap="round"/>
<path d="M0 -14 C-6 -26 -24 -26 -26 -16 C-24 -6 -8 -6 0 -14Z" fill="url(#gr)" stroke="${O}" stroke-width="4" stroke-linejoin="round"/>
<path d="M0 -14 C6 -28 26 -28 28 -17 C26 -6 8 -6 0 -14Z" fill="url(#gr)" stroke="${O}" stroke-width="4" stroke-linejoin="round"/>
<path d="M-18 -18 C-14 -21 -10 -21 -7 -19" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/></g>`;
const shine = (d) => `<path d="${d}" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".55"/>`;
const T = (x, y, s, t, fill = O, w = 800, f = "Fredoka") => `<text x="${x}" y="${y}" font-family="${f}, Arial Rounded MT Bold, sans-serif" font-weight="${w}" font-size="${s}" fill="${fill}" text-anchor="middle">${t}</text>`;
const I = {
// สมุดศัพท์
book: `<path d="M14 40 L64 48 L114 40 L114 104 L64 112 L14 104Z" fill="url(#pu2)" stroke="${O}" stroke-width="5" stroke-linejoin="round"/>
<path d="M20 34 Q42 30 64 42 L64 104 Q42 94 20 98Z" fill="url(#li)" stroke="${O}" stroke-width="5" stroke-linejoin="round"/>
<path d="M108 34 Q86 30 64 42 L64 104 Q86 94 108 98Z" fill="url(#li)" stroke="${O}" stroke-width="5" stroke-linejoin="round"/>
<path d="M30 52 Q42 50 54 56 M30 64 Q42 62 54 68 M74 56 Q86 50 98 52 M74 68 Q86 62 98 64" stroke="#b9acf5" stroke-width="4" fill="none" stroke-linecap="round"/>
${T(42, 92, 22, "A", "#6b55e6")}${T(86, 92, 22, "Z", "#6b55e6")}${sprout(64, 40, .7)}`,
// ไวยากรณ์ (ป้าย Aa + ดินสอ)
grammar: `<rect x="12" y="22" width="78" height="78" rx="18" fill="url(#pu)" stroke="${O}" stroke-width="5"/>
${shine("M24 36 Q26 30 34 30")}${T(51, 78, 44, "Aa", "#fff")}
<g transform="rotate(40 92 76)"><rect x="82" y="34" width="22" height="66" rx="5" fill="url(#go)" stroke="${O}" stroke-width="5"/>
<rect x="82" y="34" width="22" height="12" rx="4" fill="url(#pk)" stroke="${O}" stroke-width="5"/>
<path d="M82 100 L93 118 L104 100Z" fill="#ffe7c2" stroke="${O}" stroke-width="5" stroke-linejoin="round"/><path d="M89 112 L93 118 L97 112Z" fill="${O}"/></g>`,
// บทสนทนา/ประโยค
chat: `<path d="M10 26 Q10 14 22 14 L82 14 Q94 14 94 26 L94 62 Q94 74 82 74 L42 74 L24 90 L28 74 L22 74 Q10 74 10 62Z" fill="url(#li)" stroke="${O}" stroke-width="5" stroke-linejoin="round"/>
<circle cx="34" cy="44" r="6" fill="#8a76f5"/><circle cx="52" cy="44" r="6" fill="#8a76f5"/><circle cx="70" cy="44" r="6" fill="#8a76f5"/>
<path d="M118 60 Q118 50 108 50 L64 50 Q54 50 54 60 L54 92 Q54 102 64 102 L94 102 L110 116 L106 102 L108 102 Q118 102 118 92Z" fill="url(#bl)" stroke="${O}" stroke-width="5" stroke-linejoin="round"/>
${T(86, 86, 26, "Hi!", "#fff")}`,
// ฟังเสียง
listen: `<path d="M22 72 Q22 22 64 22 Q106 22 106 72" fill="none" stroke="${O}" stroke-width="14" stroke-linecap="round"/>
<path d="M22 72 Q22 22 64 22 Q106 22 106 72" fill="none" stroke="url(#pu)" stroke-width="7" stroke-linecap="round"/>
<rect x="12" y="62" width="28" height="44" rx="12" fill="url(#pu)" stroke="${O}" stroke-width="5"/>
<rect x="88" y="62" width="28" height="44" rx="12" fill="url(#pu)" stroke="${O}" stroke-width="5"/>
${shine("M20 72 Q20 68 24 67")}${shine("M96 72 Q96 68 100 67")}
<path d="M54 60 L54 92 M64 52 L64 100 M74 64 L74 88" stroke="url(#gr)" stroke-width="7" stroke-linecap="round"/>
<path d="M54 60 L54 92 M64 52 L64 100 M74 64 L74 88" stroke="${O}" stroke-width="2" stroke-linecap="round" opacity=".25"/>`,
// ถ้วยรางวัล
trophy: `<path d="M36 22 L92 22 L92 52 Q92 78 64 82 Q36 78 36 52Z" fill="url(#go)" stroke="${O}" stroke-width="5" stroke-linejoin="round"/>
<path d="M36 30 Q16 30 18 48 Q20 62 38 64 M92 30 Q112 30 110 48 Q108 62 90 64" fill="none" stroke="${O}" stroke-width="5" stroke-linecap="round"/>
<rect x="56" y="80" width="16" height="16" fill="url(#go)" stroke="${O}" stroke-width="5"/>
<rect x="38" y="94" width="52" height="20" rx="6" fill="url(#pu2)" stroke="${O}" stroke-width="5"/>
${shine("M46 32 L46 50")}${sprout(64, 58, .75)}`,
// เวลา
timer: `<rect x="56" y="8" width="16" height="14" rx="4" fill="url(#pu)" stroke="${O}" stroke-width="5"/>
<circle cx="64" cy="70" r="46" fill="url(#pu)" stroke="${O}" stroke-width="5"/><circle cx="64" cy="70" r="35" fill="url(#li)" stroke="${O}" stroke-width="4"/>
<path d="M64 70 L64 46 M64 70 L80 80" stroke="${O}" stroke-width="6" stroke-linecap="round"/><circle cx="64" cy="70" r="6" fill="#f0533f" stroke="${O}" stroke-width="3"/>
<path d="M64 38 L64 42 M96 70 L92 70 M64 102 L64 98 M32 70 L36 70" stroke="#8a76f5" stroke-width="4" stroke-linecap="round"/>${shine("M30 50 Q36 36 50 30")}`,
// ไฟ (สตรีค)
fire: `<path d="M64 10 C72 34 98 42 98 76 C98 100 82 118 64 118 C46 118 30 100 30 78 C30 60 42 52 46 40 C52 52 58 54 60 48 C62 36 60 22 64 10Z" fill="url(#re)" stroke="${O}" stroke-width="5" stroke-linejoin="round"/>
<path d="M64 60 C70 74 82 80 82 94 C82 106 74 112 64 112 C54 112 46 106 46 95 C46 84 56 80 64 60Z" fill="url(#go)"/>
${shine("M42 74 Q42 62 50 56")}`,
// ตัวช่วย (หลอดไฟ)
bulb: `<circle cx="64" cy="52" r="38" fill="url(#go)" stroke="${O}" stroke-width="5"/>
<path d="M46 78 L46 92 L82 92 L82 78" fill="url(#go)" stroke="${O}" stroke-width="5" stroke-linejoin="round"/>
<rect x="44" y="90" width="40" height="12" rx="5" fill="url(#pu)" stroke="${O}" stroke-width="5"/><rect x="48" y="100" width="32" height="12" rx="5" fill="url(#pu2)" stroke="${O}" stroke-width="5"/>
${shine("M40 44 Q42 30 56 24")}${sprout(64, 74, .85)}
<path d="M14 20 L22 26 M114 20 L106 26 M64 2 L64 8" stroke="#ffd166" stroke-width="5" stroke-linecap="round"/>`,
// ดาว
star: `<path d="M64 8 L80 42 L118 46 L90 72 L98 110 L64 92 L30 110 L38 72 L10 46 L48 42Z" fill="url(#go)" stroke="${O}" stroke-width="5" stroke-linejoin="round"/>
${shine("M50 48 L58 32")}<circle cx="52" cy="66" r="4" fill="${O}"/><circle cx="76" cy="66" r="4" fill="${O}"/><path d="M56 78 Q64 86 72 78" stroke="${O}" stroke-width="4" fill="none" stroke-linecap="round"/>`,
// เส้นทางบทเรียน
map: `<path d="M10 28 L44 16 L84 28 L118 16 L118 100 L84 112 L44 100 L10 112Z" fill="url(#li)" stroke="${O}" stroke-width="5" stroke-linejoin="round"/>
<path d="M44 16 L44 100 M84 28 L84 112" stroke="#c9bdfb" stroke-width="4"/>
<path d="M26 92 Q40 60 60 74 Q80 88 92 52" stroke="#8a76f5" stroke-width="5" fill="none" stroke-dasharray="7 7" stroke-linecap="round"/>
<path d="M98 22 C84 22 82 40 98 58 C114 40 112 22 98 22Z" fill="url(#re)" stroke="${O}" stroke-width="5" stroke-linejoin="round"/><circle cx="98" cy="35" r="6" fill="#fff" stroke="${O}" stroke-width="3"/>
<circle cx="26" cy="92" r="7" fill="url(#gr)" stroke="${O}" stroke-width="4"/>`,
// เหรียญแต้ม
coin: `<ellipse cx="64" cy="70" rx="48" ry="46" fill="#d98f1f" stroke="${O}" stroke-width="5"/>
<ellipse cx="64" cy="64" rx="48" ry="46" fill="url(#go)" stroke="${O}" stroke-width="5"/><ellipse cx="64" cy="64" rx="34" ry="32" fill="none" stroke="#e39a2a" stroke-width="5"/>
${shine("M30 50 Q36 32 54 26")}${sprout(64, 82, .95)}`,
// ศัพท์ประจำวัน (ปฏิทิน)
daily: `<rect x="14" y="22" width="100" height="94" rx="16" fill="url(#li)" stroke="${O}" stroke-width="5"/>
<path d="M14 54 L14 38 Q14 22 30 22 L98 22 Q114 22 114 38 L114 54Z" fill="url(#pu)" stroke="${O}" stroke-width="5" stroke-linejoin="round"/>
<rect x="34" y="10" width="12" height="24" rx="6" fill="url(#pu2)" stroke="${O}" stroke-width="4"/><rect x="82" y="10" width="12" height="24" rx="6" fill="url(#pu2)" stroke="${O}" stroke-width="4"/>
${T(64, 102, 40, "ABC", "#6b55e6")}`,
// ถูก / ผิด
ok: `<circle cx="64" cy="64" r="50" fill="url(#gr)" stroke="${O}" stroke-width="5"/>${shine("M30 48 Q36 30 54 22")}
<path d="M40 66 L58 84 L90 46" stroke="${O}" stroke-width="16" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M40 66 L58 84 L90 46" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
no: `<circle cx="64" cy="64" r="50" fill="url(#re)" stroke="${O}" stroke-width="5"/>${shine("M30 48 Q36 30 54 22")}
<path d="M46 46 L82 82 M82 46 L46 82" stroke="${O}" stroke-width="16" stroke-linecap="round"/><path d="M46 46 L82 82 M82 46 L46 82" stroke="#fff" stroke-width="8" stroke-linecap="round"/>`,
// ดวลกับเพื่อน
duel: `<path d="M8 30 Q8 18 20 18 L66 18 Q78 18 78 30 L78 56 Q78 68 66 68 L34 68 L20 82 L22 68 L20 68 Q8 68 8 56Z" fill="url(#bl)" stroke="${O}" stroke-width="5" stroke-linejoin="round"/>
<path d="M120 62 Q120 50 108 50 L62 50 Q50 50 50 62 L50 88 Q50 100 62 100 L94 100 L108 114 L106 100 L108 100 Q120 100 120 88Z" fill="url(#pk)" stroke="${O}" stroke-width="5" stroke-linejoin="round"/>
${T(43, 54, 26, "VS", "#fff")}<path d="M74 76 L80 82 L98 64" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
};
module.exports = { I, defs };
