// สร้างโปสเตอร์: ใส่ QR (จาก gl/qr_snip.js) ลง *.src.html แล้วเรนเดอร์เป็น PNG ด้วย Chrome headless
// รัน: node marketing/poster/make_poster.js [beepbloom|deskduel]   (ไม่ใส่ = ทำทุกชุด)
//   beepbloom → beepbloom-poster-a4.png (2480×3508) + beepbloom-poster-ig.png (2160×2700)
//   deskduel  → deskduel-poster-a4.png + deskduel-poster-ig.png
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const D = __dirname, ROOT = path.join(D, "..", "..");
const JOBS = {
  beepbloom: { src: "poster.src.html", url: "https://beepbloom.com/?ref=poster", out: "beepbloom-poster" },
  deskduel: { src: "deskduel.src.html", url: "https://beepbloom.com/games/desk-duel?ref=poster", out: "deskduel-poster" },
};
const qrMatrix = new Function(fs.readFileSync(path.join(ROOT, "gl", "qr_snip.js"), "utf8") + ";return qrMatrix;")();
function qrSvg(url) {
  const qr = qrMatrix(url), q = 2, sz = qr.length + q * 2;   // ขอบว่าง 2 ช่อง (กล่องขาวรอบ QR ช่วยเป็นขอบเพิ่ม)
  let d = ""; qr.forEach((row, y) => row.forEach((v, x) => { if (v) d += `M${x + q} ${y + q}h1v1h-1z`; }));
  return `<svg viewBox="0 0 ${sz} ${sz}" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges"><path d="${d}" fill="#140b2a"/></svg>`;
}
const CHROME = ["C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe"].find(p => fs.existsSync(p));
const want = process.argv[2] ? [process.argv[2]] : Object.keys(JOBS);
for (const k of want) {
  const J = JOBS[k]; if (!J) throw new Error("ไม่รู้จักชุด " + k);
  const src = fs.readFileSync(path.join(D, J.src), "utf8").replace("__QR__", qrSvg(J.url));
  for (const [fmt, w, h] of [["a4", 1240, 1754], ["ig", 1080, 1350]]) {
    const html = path.join(D, `_${k}-${fmt}.html`), out = `${J.out}-${fmt}.png`;
    fs.writeFileSync(html, src.replace("__FMT__", fmt));
    execFileSync(CHROME, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files", `--window-size=${w},${h}`, "--force-device-scale-factor=2",
      "--virtual-time-budget=4000", `--screenshot=${path.join(D, out)}`, "file:///" + html.replace(/\\/g, "/")], { stdio: "ignore" });
    fs.unlinkSync(html);
    console.log("สร้าง", out, "· QR →", J.url);
  }
}
