// ===================== Beepbloom · ResultScreen กลาง (ใช้ร่วมทุกเกม) =====================
// เกมแต่ละเกมส่ง config มา → render หน้าสรุปผลแบบเดียวกัน:
// CELEBRATE → MAIN RESULT → PERSONAL COMPARISON → PROGRESS → NEXT GOAL → NEXT ACTION → OPTIONAL DETAILS
// ไม่มี logic เกม/คะแนนในไฟล์นี้ · การ์ดแชร์และเฉลยสร้างเมื่อผู้เล่นขอเท่านั้น (lazy)
(function () {
  "use strict";
  if (window.BBResult) return;
  const doc = document;
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarse = () => matchMedia("(pointer:coarse)").matches;
  const lang = () => (doc.documentElement.lang === "en" ? "en" : "th");
  const S = {
    th: { cfmH: "จบเกมนี้เลยไหม?", cfmS: "ถ้าออกตอนนี้ รอบนี้จะไม่ถูกบันทึก", cfmOk: "จบเกม", cfmNo: "เล่นต่อ", share: "แชร์", challenge: "ท้าเพื่อน", more: "เพิ่มเติม", moreH: "ตัวเลือกเพิ่มเติม", close: "ปิด", review: "ทบทวนคำตอบ", viewAns: "ดูเฉลย", hideAns: "ซ่อนเฉลย",
      correctN: n => `ถูก ${n}`, wrongN: n => `ผิด ${n}`, ok: "✓ ถูก", no: "✕ ผิด", yours: "คุณตอบ", answer: "คำตอบ",
      saved: "✓ บันทึกผลในเครื่องนี้แล้ว", syncing: "☁ กำลังซิงก์…", synced: "☁ ซิงก์กับบัญชีแล้ว", syncFail: "บันทึกในเครื่องแล้ว · ซิงก์ยังไม่สำเร็จ", retry: "ลองใหม่", signIn: "เข้าสู่ระบบ เก็บผลงานไว้เล่นได้ทุกเครื่อง",
      thisRun: "รอบนี้", prev: "สถิติเดิม", best: "สถิติสูงสุด", newBest: "สถิติใหม่!", soClose: "เกือบแล้ว!", away: n => `อีกแค่ ${n} เท่านั้น!`, firstRun: "รอบแรกของโหมดนี้ ตั้งสถิติแรกแล้ว!",
      progress: "ความคืบหน้า", ranking: "อันดับ", nextGoal: "ภารกิจถัดไป", rewards: "รางวัลรอบนี้", tomorrow: "ชาเลนจ์พรุ่งนี้", availIn: "มาใหม่ใน",
      shareH: "แชร์ผลงานไปอวด", post: "โพสต์ 4:5", story: "สตอรี่ 9:16", saveImg: "บันทึกรูป", copyLink: "คัดลอกลิงก์", copyCap: "คัดลอกข้อความ", making: "กำลังสร้างรูป…",
      copied: "คัดลอกแล้ว", saved2: "บันทึกรูปแล้ว", saveFail: "บันทึกไม่ได้ ลองกดค้างที่รูป", copyFail: "คัดลอกไม่ได้", cardFail: "สร้างรูปไม่ได้ในเบราว์เซอร์นี้ ใช้คัดลอกข้อความแทนได้", postTo: "โพสต์ไปที่",
      titles: { perfect: "เพอร์เฟกต์!", amazing: "สุดยอดไปเลย!", great: "เยี่ยมมาก!", nice: "ทำได้ดีเลย!", again: "รอบหน้าเอาใหม่!", close: "เกือบแล้วเชียว!" } },
    en: { cfmH: "End this game?", cfmS: "If you leave now, this round won't be saved.", cfmOk: "End game", cfmNo: "Keep playing", share: "Share", challenge: "Challenge", more: "More", moreH: "More options", close: "Close", review: "Review answers", viewAns: "View answers", hideAns: "Hide answers",
      correctN: n => `${n} correct`, wrongN: n => `${n} wrong`, ok: "✓ Correct", no: "✕ Incorrect", yours: "Your answer", answer: "Answer",
      saved: "✓ Result saved on this device", syncing: "☁ Syncing…", synced: "☁ Synced to your account", syncFail: "Saved on this device · sync failed", retry: "Retry", signIn: "Sign in to keep your progress on any device",
      thisRun: "This run", prev: "Previous", best: "Best", newBest: "NEW BEST!", soClose: "SO CLOSE!", away: n => `Only ${n} away!`, firstRun: "First run in this mode. Record set!",
      progress: "Progress", ranking: "Ranking", nextGoal: "Next mission", rewards: "Rewards", tomorrow: "Tomorrow", availIn: "Drops in",
      shareH: "Show off your result", post: "Post 4:5", story: "Story 9:16", saveImg: "Save image", copyLink: "Copy link", copyCap: "Copy caption", making: "Creating image…",
      copied: "Copied", saved2: "Image saved", saveFail: "Couldn't save — long-press the image", copyFail: "Couldn't copy", cardFail: "This browser can't create the image — copy the text instead", postTo: "Post to",
      titles: { perfect: "PERFECT!", amazing: "AMAZING!", great: "GREAT RUN!", nice: "NICE ONE!", again: "YOU GOT THIS!", close: "SO CLOSE!" } },
  };
  const T = () => S[lang()];
  // ข้อความตามผลงาน (ไม่ใช้คำที่ทำให้รู้สึกแย่)
  function tone(pct, o = {}) {
    if (o.near) return "close";
    if (pct >= 1) return "perfect"; if (pct >= 0.9) return "amazing"; if (pct >= 0.7) return "great"; if (pct >= 0.5) return "nice"; return "again";
  }
  const titleOf = k => T().titles[k] || k;

  // ---------------- CSS (ฉีดครั้งเดียว · ธีมต่อเกมผ่านตัวแปร) ----------------
  const CSS = `
.bbr,.bbr-ovl{--bbr-bg:#12152a;--bbr-bg2:#1a1d38;--bbr-line:#2b2f55;--bbr-fg:#f6f3ff;--bbr-mut:#b9b3d9;--bbr-dim:#8c86b3;--bbr-acc:#ffd23f;--bbr-cy:#86e3ff;--bbr-ok:#3ee0a1;--bbr-no:#ff7a95;
  --bbr-grad:linear-gradient(120deg,#86e3ff 0%,#a97bff 48%,#ff86cf 100%);--bbr-glow:0 14px 40px -14px rgba(169,123,255,.75);--bbr-r:24px;--bbr-disp:"Fredoka","Mitr","Leelawadee UI",system-ui,sans-serif;--bbr-body:"Anuphan","Sarabun","Leelawadee UI",system-ui,sans-serif}
.bbr-ovl{font-family:var(--bbr-body)}   /* แผ่นล่าง/กล่องยืนยันอยู่นอก .bbr จึงต้องได้ตัวแปรสีด้วย */
.bbr{display:flex;flex-direction:column;gap:20px;width:100%;color:var(--bbr-fg);font-family:var(--bbr-body);text-align:left;min-width:0}
.bbr.t-df{--bbr-grad:linear-gradient(120deg,#86e3ff 0%,#a97bff 48%,#ff5fa2 100%)}
.bbr.t-jp{--bbr-grad:linear-gradient(120deg,#5fd3c4 0%,#8f7bff 50%,#d77bd0 100%)}
.bbr.t-en{--bbr-grad:linear-gradient(120deg,#8fe3ef 0%,#8f7bff 50%,#d77bd0 100%)}
.bbr.t-hsk{--bbr-grad:linear-gradient(120deg,#ffd166 0%,#f08a3c 45%,#e5484d 100%)}
.bbr.t-ty{--bbr-grad:linear-gradient(120deg,#9ff0b5 0%,#5fd3c4 45%,#86e3ff 100%)}
.bbr.t-nj{--bbr-grad:linear-gradient(120deg,#ffc56b 0%,#ff9a3c 45%,#c86bd8 100%)}
@media (min-width:1024px){.bbr [data-act="review"]{width:auto;min-width:240px;align-self:center;margin-left:auto;margin-right:auto;padding-left:32px;padding-right:32px}}
.bbr *{box-sizing:border-box}
.bbr h1,.bbr h2,.bbr h3{margin:0;font-family:var(--bbr-disp);font-weight:700;letter-spacing:0;overflow-wrap:anywhere}
html[lang="th"] .bbr h1,html[lang="th"] .bbr h2,html[lang="th"] .bbr h3{font-weight:600}
.bbr p{margin:0}
.bbr-card{background:var(--bbr-bg);border:1px solid var(--bbr-line);border-radius:var(--bbr-r);padding:18px;box-shadow:0 12px 32px -16px rgba(0,0,0,.8);min-width:0}
.bbr-card>h2{font-size:15px;letter-spacing:.08em;text-transform:uppercase;color:var(--bbr-cy);margin-bottom:12px}
html[lang="th"] .bbr-card>h2{letter-spacing:.02em;text-transform:none;font-size:16px}
/* hero */
.bbr-hero{position:relative;overflow:hidden;display:grid;grid-template-columns:1fr;gap:14px;padding:18px 16px;border-radius:28px;border:1px solid rgba(169,123,255,.55);
  background:radial-gradient(420px 260px at 50% 0%,rgba(169,123,255,.3),transparent 70%),radial-gradient(320px 220px at 100% 100%,rgba(255,134,207,.16),transparent 70%),var(--bbr-bg);box-shadow:var(--bbr-glow)}
.bbr-main{display:flex;flex-direction:column;align-items:center;text-align:center;gap:4px;min-width:0}
.bbr-mascot{width:104px;height:96px;margin-bottom:2px}
.bbr-mascot img{width:100%;height:100%;object-fit:contain;object-position:50% 100%;filter:drop-shadow(0 10px 16px rgba(0,0,0,.45))}
.bbr-eyebrow{font-family:var(--bbr-disp);font-weight:600;font-size:12.5px;letter-spacing:.1em;text-transform:uppercase;color:var(--bbr-cy);max-width:100%;overflow-wrap:anywhere}
html[lang="th"] .bbr-eyebrow{letter-spacing:.03em}
.bbr-title{font-size:clamp(26px,7.4vw,40px);line-height:1.05;background:var(--bbr-grad);-webkit-background-clip:text;background-clip:text;color:transparent;padding:2px 0}
.bbr-who{font-family:var(--bbr-disp);font-weight:600;color:var(--bbr-mut);font-size:15px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bbr-score{display:flex;flex-direction:column;align-items:center;line-height:1;margin-top:4px;max-width:100%}
.bbr-score .v{font-family:var(--bbr-disp);font-weight:700;font-size:clamp(40px,12vw,68px);color:var(--bbr-acc);font-variant-numeric:tabular-nums;letter-spacing:-.01em;max-width:100%;overflow-wrap:anywhere;text-shadow:0 6px 24px rgba(255,210,63,.25)}
.bbr-score .l{font-family:var(--bbr-disp);font-weight:700;font-size:13px;letter-spacing:.18em;color:var(--bbr-mut);margin-top:6px;text-transform:uppercase}
html[lang="th"] .bbr-score .l{letter-spacing:.03em;font-size:14px}
.bbr-sub{color:var(--bbr-mut);font-size:14.5px}
.bbr-chips{display:flex;flex-wrap:wrap;justify-content:center;gap:6px}
.bbr-chip{display:inline-flex;align-items:center;gap:6px;border-radius:999px;padding:5px 12px;font-size:13px;font-weight:600;background:var(--bbr-bg2);border:1px solid var(--bbr-line);color:var(--bbr-mut)}
.bbr-chip.gold{background:rgba(255,210,63,.14);border-color:rgba(255,210,63,.55);color:var(--bbr-acc)}
.bbr-chip.cy{background:rgba(134,227,255,.1);border-color:rgba(134,227,255,.45);color:var(--bbr-cy)}
/* personal comparison */
.bbr-cmp{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:10px;width:100%;max-width:420px;margin-top:6px;padding:12px 14px;border-radius:18px;background:rgba(255,255,255,.04);border:1px solid var(--bbr-line)}
.bbr-cmp.pb{border-color:rgba(255,210,63,.6);background:linear-gradient(120deg,rgba(255,210,63,.14),rgba(255,134,207,.1))}
.bbr-cmp.near{border-color:rgba(134,227,255,.55);background:rgba(134,227,255,.08)}
.bbr-cmp .hd{grid-column:1/-1;font-family:var(--bbr-disp);font-weight:700;font-size:16px;color:var(--bbr-acc);text-align:center}
.bbr-cmp.near .hd{color:var(--bbr-cy)}
.bbr-cmp .c{display:flex;flex-direction:column;align-items:center;min-width:0}
.bbr-cmp .c small{font-size:11.5px;color:var(--bbr-dim);text-transform:uppercase;letter-spacing:.06em}
.bbr-cmp .c b{font-family:var(--bbr-disp);font-size:18px;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.bbr-cmp .d{font-family:var(--bbr-disp);font-weight:700;font-size:15px;color:var(--bbr-ok);white-space:nowrap}
.bbr-cmp.near .d{color:var(--bbr-cy)}
.bbr-cmp .ft{grid-column:1/-1;text-align:center;font-size:13px;color:var(--bbr-mut)}
/* stats */
.bbr-side{display:flex;flex-direction:column;gap:14px;min-width:0}
.bbr-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.bbr-stat{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;padding:8px 6px;border-radius:16px;background:var(--bbr-bg2);border:1px solid var(--bbr-line);min-width:0;min-height:60px;text-align:center}
.bbr-stat b{font-family:var(--bbr-disp);font-weight:700;font-size:21px;font-variant-numeric:tabular-nums;white-space:nowrap}
.bbr-stat small{font-size:12px;color:var(--bbr-mut);line-height:1.2}
/* actions */
.bbr-actions{display:flex;flex-direction:column;gap:10px}
.bbr-btn{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:54px;padding:10px 18px;border-radius:999px;font-family:var(--bbr-disp);font-weight:700;font-size:16px;line-height:1.2;text-align:center;color:var(--bbr-fg);background:var(--bbr-bg2);box-shadow:inset 0 0 0 1.5px var(--bbr-line);transition:transform .15s,background .2s,box-shadow .2s;-webkit-tap-highlight-color:transparent}
.bbr-btn:hover{background:#232750}
.bbr-btn:active{transform:scale(.98)}
.bbr-btn:focus-visible{outline:2px solid var(--bbr-cy);outline-offset:3px}
.bbr-btn[aria-busy="true"]{opacity:.7;cursor:progress}
.bbr-btn .e{font-family:"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif;font-size:18px}
.bbr-btn.primary{width:100%;min-height:58px;font-size:19px;color:#1b0b35;background:var(--bbr-grad);background-size:200% 100%;box-shadow:0 5px 0 #5b33b8,var(--bbr-glow);letter-spacing:.02em}
.bbr-btn.primary:hover{background-position:100% 50%}
.bbr-btn.primary:active{transform:translateY(3px) scale(.99);box-shadow:0 2px 0 #5b33b8}
.bbr-btn.primary.ready{animation:bbrReady 1.6s ease-out 1}
@keyframes bbrReady{0%{box-shadow:0 5px 0 #5b33b8,0 0 0 0 rgba(169,123,255,.7)}70%{box-shadow:0 5px 0 #5b33b8,0 0 0 14px rgba(169,123,255,0)}100%{box-shadow:0 5px 0 #5b33b8,var(--bbr-glow)}}
.bbr-row2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.bbr-row2 .bbr-btn{min-height:52px;font-size:15px;padding:8px 10px}
.bbr-link{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 6px;font-family:var(--bbr-disp);font-weight:600;font-size:14.5px;color:var(--bbr-cy)}
.bbr-link:focus-visible{outline:2px solid var(--bbr-cy);outline-offset:2px;border-radius:8px}
.bbr-sync{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:4px 10px;min-height:24px;font-size:13px;color:var(--bbr-mut);text-align:center}
.bbr-sync.err{color:#ffc27a}
.bbr-sync .bbr-link{min-height:44px;font-size:13px}
/* sections */
.bbr-grid{display:grid;grid-template-columns:1fr;gap:16px}
.bbr-grid>:only-child{grid-column:1/-1}
.bbr-prog{display:flex;flex-direction:column;gap:14px}
.bbr-pl{display:flex;flex-direction:column;gap:6px}
.bbr-pl .ln{display:flex;justify-content:space-between;align-items:baseline;gap:10px;font-size:14px;color:var(--bbr-mut)}
.bbr-pl .ln span{min-width:0}
.bbr-pl .ln b{font-family:var(--bbr-disp);color:var(--bbr-fg);white-space:nowrap;font-variant-numeric:tabular-nums}
.bbr-pl .ln b em{font-style:normal;color:var(--bbr-ok);margin-left:6px;font-size:13px}
.bbr-bar{height:10px;border-radius:999px;background:var(--bbr-bg2);overflow:hidden;position:relative}
.bbr-bar i{position:absolute;left:0;top:0;bottom:0;border-radius:inherit;background:var(--bbr-grad);transition:width .9s cubic-bezier(.22,1,.36,1)}
.bbr-bar i.was{background:rgba(255,255,255,.18);transition:none}
.bbr-rank{display:flex;flex-direction:column;gap:10px}
.bbr-rank .big{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}
.bbr-rank .big b{font-family:var(--bbr-disp);font-size:34px;color:var(--bbr-acc);font-variant-numeric:tabular-nums}
.bbr-rank .big span{font-family:var(--bbr-disp);font-weight:600;color:var(--bbr-cy)}
.bbr-rank .note{font-size:13.5px;color:var(--bbr-mut)}
.bbr-daily{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.bbr-daily>div{padding:10px 12px;border-radius:16px;background:var(--bbr-bg2);border:1px solid var(--bbr-line);min-width:0}
.bbr-daily small{display:block;font-size:11.5px;color:var(--bbr-dim);text-transform:uppercase;letter-spacing:.05em}
.bbr-daily b{font-family:var(--bbr-disp);font-size:16px;overflow-wrap:anywhere}
.bbr-daily .cd{font-variant-numeric:tabular-nums;color:var(--bbr-cy)}
.bbr-goal{display:flex;flex-direction:row;align-items:center;gap:14px;border-color:rgba(255,210,63,.45);background:linear-gradient(120deg,rgba(255,210,63,.1),rgba(18,21,42,0) 60%),var(--bbr-bg)}
.bbr-goal .ic{width:48px;height:48px;flex:none;border-radius:16px;display:grid;place-items:center;font-size:24px;background:rgba(255,210,63,.16);font-family:"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif}
.bbr-goal .tt{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}
.bbr-goal .tt small{font-family:var(--bbr-disp);font-weight:700;font-size:12px;letter-spacing:.1em;color:var(--bbr-acc);text-transform:uppercase}
.bbr-goal .tt b{font-family:var(--bbr-disp);font-size:17px;line-height:1.25}
.bbr-goal .bbr-bar{height:8px;margin-top:4px}
.bbr-rew{display:flex;flex-direction:column;gap:12px}
.bbr-rev{display:flex;flex-direction:column;gap:12px}
.bbr-rev .sum{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.bbr-rev .sum .cnt{display:flex;gap:8px;flex-wrap:wrap}
.bbr-rev ol{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}
.bbr-rev li{display:grid;grid-template-columns:auto 1fr auto;gap:10px;align-items:start;padding:10px 12px;border-radius:14px;background:rgba(255,255,255,.03);border:1px solid var(--bbr-line)}
.bbr-rev li .mk{font-weight:700;font-size:12.5px;white-space:nowrap;padding:2px 8px;border-radius:999px}
.bbr-rev li.ok .mk{color:#06301a;background:var(--bbr-ok)}.bbr-rev li.no .mk{color:#3a0716;background:var(--bbr-no)}
.bbr-rev li .q{min-width:0;display:flex;flex-direction:column;gap:2px;overflow-wrap:anywhere}
.bbr-rev li .q b{font-family:var(--bbr-disp);font-size:15px}
.bbr-rev li .q small{color:var(--bbr-mut);font-size:12.5px}
.bbr-rev li .pt{font-family:var(--bbr-disp);font-weight:700;color:var(--bbr-acc);white-space:nowrap}
.bbr-foot{display:flex;justify-content:center;gap:4px 16px;flex-wrap:wrap}
.bbr-home{align-self:center}
/* sticky CTA (มือถือ · เมื่อปุ่มหลักเลื่อนพ้นจอ) */
:has(>.bbr){transform:none!important;animation:none!important;filter:none!important}
.bbr-sticky{position:fixed;left:0;right:0;bottom:0;z-index:60;padding:10px max(16px,env(safe-area-inset-right,0px)) calc(10px + env(safe-area-inset-bottom,0px)) max(16px,env(safe-area-inset-left,0px));
  background:linear-gradient(180deg,rgba(8,10,18,0),rgba(8,10,18,.92) 35%);transform:translateY(110%);visibility:hidden;transition:transform .25s ease,visibility 0s .25s;pointer-events:none}
.bbr-sticky.on{transform:none;visibility:visible;transition:transform .25s ease;pointer-events:auto}
.bbr-sticky .bbr-btn{max-width:560px;margin:0 auto;display:flex}
/* animation timeline (~1.2s) */
.bbr .an{animation:bbrIn .45s cubic-bezier(.22,1,.36,1) both;animation-delay:var(--d,0ms)}
@keyframes bbrIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.bbr .bbr-mascot.an{animation-name:bbrPop}
@keyframes bbrPop{0%{opacity:0;transform:scale(.6) rotate(-6deg)}70%{opacity:1;transform:scale(1.06)}100%{transform:none}}
/* sheet */
.bbr-ovl{position:fixed;inset:0;z-index:100;display:grid;place-items:center;padding:16px;background:rgba(4,5,12,.74);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
.bbr-sheet{position:relative;width:min(100%,480px);max-height:calc(100dvh - 32px);overflow:auto;overscroll-behavior:contain;padding:20px;border-radius:28px;display:flex;flex-direction:column;gap:14px;color:var(--bbr-fg);
  background:linear-gradient(180deg,var(--bbr-bg2),var(--bbr-bg));border:1px solid var(--bbr-line);box-shadow:0 30px 70px -20px rgba(0,0,0,.95)}
.bbr-sheet .hd{display:flex;align-items:center;justify-content:space-between;gap:10px}
.bbr-sheet .hd h2{font-size:20px}
.bbr-x{all:unset;cursor:pointer;width:44px;height:44px;display:grid;place-items:center;border-radius:999px;background:var(--bbr-bg2);border:1px solid var(--bbr-line);font-size:18px}
.bbr-x:focus-visible{outline:2px solid var(--bbr-cy)}
.bbr-shot{position:relative;margin:0 auto;width:100%;max-width:260px;aspect-ratio:4/5;border-radius:16px;overflow:hidden;background:#0D1020;border:1px solid var(--bbr-line)}
.bbr-shot.story{aspect-ratio:9/16;max-width:200px}
.bbr-shot img{width:100%;height:100%;object-fit:cover;display:block}
.bbr-shot .wait{position:absolute;inset:0;display:grid;place-items:center;font-size:13px;color:var(--bbr-mut);text-align:center;padding:12px}
.bbr-seg{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:4px;border-radius:999px;background:var(--bbr-bg2);border:1px solid var(--bbr-line)}
.bbr-seg button{all:unset;cursor:pointer;min-height:44px;border-radius:999px;display:grid;place-items:center;font-family:var(--bbr-disp);font-weight:600;font-size:14px;color:var(--bbr-mut)}
.bbr-seg button[aria-pressed="true"]{background:var(--bbr-fg);color:#080A12}
.bbr-seg button:focus-visible{outline:2px solid var(--bbr-cy)}
.bbr-list{display:flex;flex-direction:column;gap:8px}
.bbr-cfm{text-align:center;align-items:stretch}.bbr-cfm .ic{font-size:40px;line-height:1}.bbr-cfm h2{margin:0;font-size:21px}.bbr-cfm p{margin:0;color:var(--bbr-mut);font-size:15px;line-height:1.5}
.bbr-cfm .bbr-row2 .bbr-btn.danger{background:#e2556b;color:#fff;border-color:transparent}.bbr-cfm .bbr-row2 .bbr-btn.danger:hover{background:#ee6a7e}
.bbr-list .bbr-btn{width:100%;justify-content:flex-start;padding-left:18px}
.bbr-post{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.bbr-post a{display:grid;place-items:center;min-height:48px;border-radius:14px;color:#fff;text-decoration:none;font-family:var(--bbr-disp);font-weight:600;font-size:14px}
.bbr-post a:focus-visible{outline:2px solid var(--bbr-cy);outline-offset:2px}
.bbr-post .x{background:#0b0b0d;box-shadow:inset 0 0 0 1px rgba(255,255,255,.18)}.bbr-post .fb{background:#1877F2}.bbr-post .ln{background:#06C755}
.bbr-msg{min-height:20px;font-size:13px;color:var(--bbr-acc);text-align:center}
@media (max-width:600px){.bbr-ovl{align-items:end;padding:0}.bbr-sheet{width:100%;border-radius:28px 28px 0 0;padding:18px 16px calc(18px + env(safe-area-inset-bottom,0px));max-height:90dvh}}
/* GL: โปสเตอร์ WANTED เป็นฮีโร่ */
.bbr.t-gl .bbr-hero{background:radial-gradient(420px 260px at 50% 0%,rgba(255,210,63,.18),transparent 70%),var(--bbr-bg);border-color:rgba(255,210,63,.4)}
.bbr-poster{width:min(100%,230px);padding:10px 12px 12px;border-radius:12px;color:#3B2A14;background:radial-gradient(120% 90% at 50% 40%,#FBEFCF 0%,#F4E1B5 58%,#E6CB91 100%);border:2px solid #C9A063;box-shadow:inset 0 0 0 3px rgba(255,248,226,.45),inset 0 0 28px rgba(150,100,40,.28),0 18px 34px -16px rgba(0,0,0,.9);display:flex;flex-direction:column;align-items:center;gap:6px;transform:rotate(-1deg)}
.bbr-poster .tag{font-family:"Rye","Mitr",serif;font-size:clamp(28px,8vw,40px);line-height:1;color:#3B2A14;letter-spacing:.02em}
.bbr-poster .ph{position:relative;width:72%;aspect-ratio:1.25;border:3px solid #3B2A14;background:radial-gradient(circle at 50% 35%,#F8E8C6,#E1C38C);overflow:hidden}
.bbr-poster .ph img{position:absolute;left:3%;right:3%;top:4%;bottom:2%;width:94%;height:94%;object-fit:contain;object-position:50% 100%}
.bbr-poster .nm{font-family:"Rye","Mitr",serif;font-size:18px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bbr-poster .tl{font-family:"Mitr",sans-serif;font-weight:600;font-size:13px;color:#B71C1C}
.bbr.t-gl .bbr-score .v{font-size:clamp(32px,9.5vw,56px)}
@media (min-width:600px){.bbr-poster{width:min(100%,280px)}.bbr-poster .tag{font-size:44px}.bbr-mascot{width:124px;height:116px}}
/* responsive */
@media (min-width:600px){.bbr{gap:24px}.bbr-stats{grid-template-columns:repeat(4,minmax(0,1fr))}.bbr-grid{grid-template-columns:1fr 1fr}.bbr-hero{padding:26px}.bbr-actions{max-width:520px;margin:0 auto;width:100%}}
@media (min-width:900px){.bbr-hero{grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:center;gap:28px;padding:32px}.bbr-side{gap:18px}.bbr-stats{grid-template-columns:repeat(2,minmax(0,1fr))}.bbr-actions{max-width:none}.bbr-sticky{display:none}}
@media (prefers-reduced-motion:reduce){.bbr .an,.bbr-btn.primary.ready{animation:none!important}.bbr-bar i{transition:none}}
`;
  function ensureCSS() { if (doc.getElementById("bbr-css")) return; const st = doc.createElement("style"); st.id = "bbr-css"; st.textContent = CSS; doc.head.appendChild(st); }

  // ---------------- sheet: focus trap · Esc · คืนโฟกัส · พื้นหลัง inert ----------------
  function sheet(html, o = {}) {
    ensureCSS();
    const prev = doc.activeElement, host = doc.createElement("div");
    host.className = "bbr-ovl"; host.setAttribute("role", "dialog"); host.setAttribute("aria-modal", "true"); if (o.label) host.setAttribute("aria-label", o.label);
    host.innerHTML = `<div class="bbr-sheet">${html}</div>`;
    const sibs = [...doc.body.children].filter(e => e !== host && !e.inert);
    doc.body.appendChild(host); sibs.forEach(e => { e.inert = true; }); doc.documentElement.style.overflow = "hidden";
    const el = host.firstElementChild;
    const keys = e => {
      if (e.key === "Escape") { e.preventDefault(); close(); return; }
      if (e.key === "Tab") { const f = [...el.querySelectorAll("button:not([disabled]),a[href],input,select,[tabindex]:not([tabindex='-1'])")].filter(x => x.offsetParent !== null); if (!f.length) return;
        const a = f[0], z = f[f.length - 1]; if (e.shiftKey && doc.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && doc.activeElement === z) { e.preventDefault(); a.focus(); } }
    };
    doc.addEventListener("keydown", keys, true);
    host.addEventListener("click", e => { if (e.target === host) close(); });
    let closed = false;
    function close() { if (closed) return; closed = true; doc.removeEventListener("keydown", keys, true); sibs.forEach(e => { e.inert = false; }); host.remove(); doc.documentElement.style.overflow = "";
      try { prev && prev.focus && prev.focus({ preventScroll: true }); } catch (e) { } o.onClose && o.onClose(); }
    setTimeout(() => { const f = el.querySelector("[autofocus]") || el.querySelector("button,a[href]"); f && f.focus({ preventScroll: true }); }, 30);
    el.querySelectorAll("[data-close]").forEach(b => b.onclick = close);
    return { el, close };
  }

  // ---------------- confirm: กล่องยืนยันกลาง (เช่นกด ✕ ระหว่างเล่น) → Promise<true|false> ----------------
  // o = { title, text, ok, cancel, icon } · ไม่ส่งมาใช้ข้อความ "จบเกมนี้เลยไหม?" · Esc / แตะพื้นหลัง = ยกเลิก · ปุ่มที่โฟกัสก่อนคือ "เล่นต่อ"
  let cfmOpen = null;
  function confirmBox(o = {}) {
    const L = T(); if (cfmOpen) return cfmOpen;
    const had = doc.body.classList.contains("modal"); doc.body.classList.add("modal");   // เกมหยุดรับปุ่มลัด 1–4 / Enter ระหว่างถาม
    return cfmOpen = new Promise(res => { let v = false;
      const s = sheet(`<div class="bbr-cfm" style="display:flex;flex-direction:column;gap:12px"><span class="ic" aria-hidden="true">${esc(o.icon || "🚪")}</span><h2 id="bbr-cfm-h">${esc(o.title || L.cfmH)}</h2><p>${esc(o.text || L.cfmS)}</p>
        <div class="bbr-row2"><button class="bbr-btn" type="button" data-v="0" autofocus>${esc(o.cancel || L.cfmNo)}</button><button class="bbr-btn danger" type="button" data-v="1">${esc(o.ok || L.cfmOk)}</button></div></div>`,
        { label: o.title || L.cfmH, onClose: () => { cfmOpen = null; if (!had) doc.body.classList.remove("modal"); res(v); } });
      s.el.querySelectorAll("[data-v]").forEach(b => b.onclick = () => { v = b.dataset.v === "1"; s.close(); }); });
  }

  // ---------------- share: Web Share API ก่อน · ไม่ได้ค่อยเปิดแผ่นล่าง ----------------
  function makeShare(sh) {
    const cache = {};
    const card = story => cache[story ? "s" : "f"] || (cache[story ? "s" : "f"] = Promise.resolve().then(() => sh.getCard(story)).then(b => { if (!b) throw new Error("card"); return b; }).catch(e => { delete cache[story ? "s" : "f"]; throw e; }));
    async function save(blob, story) {
      const name = sh.fileName ? sh.fileName(story) : "beepbloom.png", f = new File([blob], name, { type: "image/png" });
      if (sh.save) { try { await sh.save(blob, name); return T().saved2; } catch (e) { } }
      if (coarse() && navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); return ""; } catch (e) { if (e && e.name === "AbortError") return ""; } }
      try { const u = URL.createObjectURL(blob), a = doc.createElement("a"); a.href = u; a.download = name; doc.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); return T().saved2; } catch (e) { return T().saveFail; }
    }
    const copy = async t => { try { await navigator.clipboard.writeText(t); return T().copied; } catch (e) { return T().copyFail; } };
    function openSheet() {
      const L = T(); let story = false;
      const s = sheet(`<div class="hd"><h2>${esc(L.shareH)}</h2><button class="bbr-x" type="button" data-close aria-label="${esc(L.close)}">✕</button></div>
        <div class="bbr-seg" role="group" aria-label="${esc(L.shareH)}"><button type="button" data-sz="f" aria-pressed="true">${esc(L.post)}</button><button type="button" data-sz="s" aria-pressed="false">${esc(L.story)}</button></div>
        <div class="bbr-shot"><img alt="${esc(sh.alt || L.shareH)}" hidden><span class="wait" role="status">${esc(L.making)}</span></div>
        <div class="bbr-list"><button class="bbr-btn primary" type="button" data-a="save">⬇ ${esc(L.saveImg)}</button><button class="bbr-btn" type="button" data-a="link">🔗 ${esc(L.copyLink)}</button><button class="bbr-btn" type="button" data-a="cap">📝 ${esc(L.copyCap)}</button></div>
        <p class="bbr-msg" role="status" aria-live="polite"></p>
        ${sh.url ? `<p style="font-size:12.5px;color:var(--bbr-dim);margin:0">${esc(L.postTo)}</p><div class="bbr-post"><a class="x" target="_blank" rel="noopener" href="https://twitter.com/intent/tweet?text=${encodeURIComponent(sh.short || sh.text)}&url=${encodeURIComponent(sh.url)}">𝕏</a><a class="fb" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(sh.url)}">Facebook</a><a class="ln" target="_blank" rel="noopener" href="https://line.me/R/msg/text/?${encodeURIComponent(sh.text)}">LINE</a></div>` : ""}`, { label: L.shareH });
      const el = s.el, img = el.querySelector(".bbr-shot img"), wait = el.querySelector(".wait"), msg = el.querySelector(".bbr-msg"), shot = el.querySelector(".bbr-shot");
      let blob = null, tok = 0;
      const draw = async () => { const k = ++tok; blob = null; img.hidden = true; wait.hidden = false; wait.textContent = L.making; shot.classList.toggle("story", story);
        try { const b = await card(story); if (k !== tok) return; blob = b; if (img._u) URL.revokeObjectURL(img._u); img._u = URL.createObjectURL(b); img.src = img._u; img.hidden = false; wait.hidden = true; }
        catch (e) { if (k === tok) wait.textContent = L.cardFail; } };
      el.querySelectorAll("[data-sz]").forEach(b => b.onclick = () => { story = b.dataset.sz === "s"; el.querySelectorAll("[data-sz]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); draw(); });
      el.querySelector('[data-a="save"]').onclick = async () => { if (!blob) { msg.textContent = L.making; return; } msg.textContent = await save(blob, story); };
      el.querySelector('[data-a="link"]').onclick = async () => { msg.textContent = await copy(sh.url || location.href); };
      el.querySelector('[data-a="cap"]').onclick = async () => { msg.textContent = await copy(sh.caption || sh.text); };
      draw(); sh.onOpen && sh.onOpen();
    }
    async function share(btn) {
      if (coarse() && navigator.share) {
        if (navigator.canShare) {
          btn && btn.setAttribute("aria-busy", "true");
          try { const b = await card(false), f = new File([b], sh.fileName ? sh.fileName(false) : "beepbloom.png", { type: "image/png" });
            if (navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], text: sh.caption || sh.text }); sh.onShared && sh.onShared("native"); return; } }
          catch (e) { if (e && e.name === "AbortError") return; }
          finally { btn && btn.removeAttribute("aria-busy"); }
        }
        try { await navigator.share({ text: sh.text, url: sh.url }); sh.onShared && sh.onShared("native-text"); return; } catch (e) { if (e && e.name === "AbortError") return; }
      }
      openSheet();
    }
    return { share, openSheet, card };
  }

  // ---------------- countUp ----------------
  function countUp(el, to, fmt, delay = 300, ms = 900) {
    if (!el) return; const f = fmt || (n => Math.round(n).toLocaleString("en-US"));
    if (reduced()) { el.textContent = f(to); return; }
    el.textContent = f(0); let done = false;
    setTimeout(() => { const t0 = performance.now(); const st = t => { if (done) return; const p = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - p, 3); el.textContent = f(to * e); if (p < 1) requestAnimationFrame(st); else done = true; }; requestAnimationFrame(st); }, delay);
    setTimeout(() => { done = true; el.textContent = f(to); }, delay + ms + 150);
  }
  function confetti(n = 70) {
    if (reduced()) return; const c = doc.createElement("div"); c.setAttribute("aria-hidden", "true");
    c.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:70;overflow:hidden";
    const cols = ["#86e3ff", "#a97bff", "#ff86cf", "#ffd23f", "#3ee0a1"];
    for (let i = 0; i < n; i++) { const s = doc.createElement("i"); s.style.cssText = `position:absolute;top:-14px;left:${Math.random() * 100}%;width:8px;height:14px;border-radius:2px;background:${cols[i % 5]}`;
      s.animate([{ transform: "translateY(0) rotate(0)" }, { transform: `translateY(${innerHeight + 40}px) rotate(${540 + Math.random() * 360}deg)` }], { duration: 1500 + Math.random() * 1200, delay: Math.random() * 500, easing: "linear", fill: "forwards" }); c.appendChild(s); }
    doc.body.appendChild(c); setTimeout(() => c.remove(), 3400);
  }
  const fmtCd = ms => { ms = Math.max(0, ms); const s = Math.floor(ms / 1000), p = n => String(n).padStart(2, "0"); return `${p(Math.floor(s / 3600))}:${p(Math.floor(s % 3600 / 60))}:${p(s % 60)}`; };

  // ---------------- sync status (ผลถูกบันทึกในเครื่องเสมอ · มีบัญชี = ซิงก์ต่อ) ----------------
  function bindSync(el) {
    if (!el) return;
    const L = T(), A = window.BBAuth;
    const draw = st => {
      if (!el.isConnected) return false;
      el.classList.toggle("err", st === "error");
      if (st === "syncing") el.innerHTML = `<span>${esc(L.saved)}</span><span>${esc(L.syncing)}</span>`;
      else if (st === "synced") el.innerHTML = `<span>${esc(L.saved)}</span><span>${esc(L.synced)}</span>`;
      else if (st === "error") { el.innerHTML = `<span>${esc(L.syncFail)}</span><button class="bbr-link" type="button">↻ ${esc(L.retry)}</button>`; el.querySelector("button").onclick = () => { draw("syncing"); try { A.syncGuestProgress({ indicate: true }); } catch (e) { draw("error"); } }; }
      else if (st === "guest" && A && A.enabled !== false) { el.innerHTML = `<span>${esc(L.saved)}</span><button class="bbr-link" type="button">${esc(L.signIn)}</button>`; el.querySelector("button").onclick = () => { try { A.promptSave("result", true); } catch (e) { } }; }
      else el.innerHTML = `<span>${esc(L.saved)}</span>`;
      return true;
    };
    const st = !A ? "local" : A.state === "authenticated" ? "syncing" : A.state === "guest" ? "guest" : "local";
    draw(st); let last = st;
    if (st === "syncing") setTimeout(() => { if (last === "syncing") draw(A.syncState === "error" ? "error" : "synced"); }, 12000);
    const on = e => { const s = e.detail && e.detail.state; if (s) last = s; if (s && !draw(s)) window.removeEventListener("beepbloom:syncstate", on); };
    window.addEventListener("beepbloom:syncstate", on);
  }

  // ---------------- render ----------------
  let active = null;
  function render(host, c) {
    ensureCSS(); if (active) active.destroy();
    const L = T(), fmt = c.fmt || (n => Math.round(n).toLocaleString("en-US"));
    const st = (c.stats || []).slice(0, 4), d = (n, k) => `style="--d:${n}ms"`;
    const cmp = c.compare;
    let cmpHTML = "";
    if (cmp && cmp.kind === "pb") cmpHTML = `<div class="bbr-cmp pb an" ${d(900)} role="note"><span class="hd">★ ${esc(cmp.title || L.newBest)}</span><span class="c"><small>${esc(L.thisRun)}</small><b>${esc(fmt(cmp.current))}</b></span><span class="d">▲ +${esc(fmt(cmp.current - cmp.previous))}</span><span class="c"><small>${esc(L.prev)}</small><b>${esc(fmt(cmp.previous))}</b></span></div>`;
    else if (cmp && cmp.kind === "near") cmpHTML = `<div class="bbr-cmp near an" ${d(900)} role="note"><span class="hd">${esc(L.soClose)}</span><span class="c"><small>${esc(L.thisRun)}</small><b>${esc(fmt(cmp.current))}</b></span><span class="d">${esc(L.away(fmt(cmp.best - cmp.current)))}</span><span class="c"><small>${esc(L.best)}</small><b>${esc(fmt(cmp.best))}</b></span></div>`;
    else if (cmp && cmp.kind === "first") cmpHTML = `<div class="bbr-chips an" ${d(900)}><span class="bbr-chip gold">★ ${esc(cmp.title || L.firstRun)}</span></div>`;
    else if (cmp && cmp.kind === "keep") cmpHTML = `<p class="bbr-sub an" ${d(900)}>${esc(L.best)}: <b>${esc(fmt(cmp.best))}</b></p>`;
    const visual = c.poster ? `<div class="bbr-poster bbr-mascot-wrap an" ${d(150)}><span class="tag" lang="en">WANTED</span><span class="ph">${c.poster.photo ? `<img src="${esc(c.poster.photo)}" alt="">` : ""}</span><span class="nm">${esc(c.poster.name || "")}</span>${c.poster.title ? `<span class="tl">${esc(c.poster.title)}</span>` : ""}</div>`
      : c.mascot ? `<div class="bbr-mascot an" ${d(150)}><img src="${esc(c.mascot)}" alt=""></div>` : "";
    const prim = c.primary || { label: "PLAY AGAIN" };
    const sec = (c.secondary || []).slice(0, 2);
    const prog = (c.progress || []).filter(Boolean);
    const progHTML = prog.length ? `<section class="bbr-card bbr-prog an" ${d(700)} aria-label="${esc(L.progress)}"><h2>${esc(c.progressTitle || L.progress)}</h2>${prog.map((p, i) => {
      const max = p.max || 100, a = Math.max(0, Math.min(100, 100 * (p.from ?? 0) / max)), b = Math.max(0, Math.min(100, 100 * p.to / max));
      return `<div class="bbr-pl"><div class="ln"><span>${esc(p.label)}</span><b>${esc(p.text || ((p.fmt || fmt)(p.from) + " → " + (p.fmt || fmt)(p.to)))}${p.delta ? `<em>${esc(p.delta)}</em>` : ""}</b></div>${p.bar === false ? "" : `<div class="bbr-bar" role="progressbar" aria-label="${esc(p.label)}" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${Math.round(p.to)}" aria-valuetext="${esc(p.text || (p.fmt || fmt)(p.to))}"><i class="was" style="width:${a}%"></i><i data-to="${b}" style="width:${a}%"></i></div>`}${p.note ? `<small style="color:var(--bbr-mut);font-size:12.5px">${esc(p.note)}</small>` : ""}</div>`; }).join("")}</section>` : "";
    const R = c.ranking;
    const rankHTML = R ? `<section class="bbr-card bbr-rank an" ${d(900)} aria-label="${esc(R.title || L.ranking)}"><h2>${esc(R.title || L.ranking)}</h2>
      ${R.main ? `<div class="big"><b>${esc(R.main)}</b>${R.sub ? `<span>${esc(R.sub)}</span>` : ""}</div>` : ""}${R.note ? `<p class="note">${esc(R.note)}</p>` : ""}
      ${R.daily ? `<div class="bbr-daily">${R.daily.streak ? `<div><small>${esc(R.daily.streakLabel || "")}</small><b>${esc(R.daily.streak)}</b></div>` : ""}<div><small>${esc(L.tomorrow)}</small><b>${esc(R.daily.tomorrow || "—")}</b></div><div style="grid-column:1/-1"><small>${esc(L.availIn)}</small><b class="cd" data-cd="${+R.daily.resetAt || 0}">${fmtCd((+R.daily.resetAt || 0) - Date.now())}</b></div></div>` : ""}
      <div data-slot="rank"></div>${R.link ? `<div><button class="bbr-link" type="button" data-act="rank">${esc(R.link.label)} →</button></div>` : ""}</section>` : "";
    const G = c.nextGoal;
    const goalHTML = G ? `<section class="bbr-card bbr-goal an" ${d(1000)}><span class="ic" aria-hidden="true">${esc(G.icon || "🎯")}</span><div class="tt"><small>${esc(G.title || L.nextGoal)}</small><b>${esc(G.text)}</b>${G.pct != null ? `<div class="bbr-bar" role="progressbar" aria-label="${esc(G.title || L.nextGoal)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(G.pct)}"><i style="width:${Math.max(2, Math.min(100, G.pct))}%"></i></div>` : ""}</div></section>` : "";
    const rew = c.rewards && c.rewards.html ? `<section class="bbr-card bbr-rew an" ${d(1100)}><h2>${esc(c.rewards.title || L.rewards)}</h2>${c.rewards.html}</section>` : "";
    const rv = c.review;
    const revHTML = rv ? `<section class="bbr-card bbr-rev" aria-label="${esc(L.review)}"><div class="sum"><h2 style="margin:0">${esc(L.review)}</h2><div class="cnt"><span class="bbr-chip" style="color:var(--bbr-ok)">✓ ${esc(L.correctN(rv.ok))}</span><span class="bbr-chip" style="color:var(--bbr-no)">✕ ${esc(L.wrongN(rv.wrong))}</span></div></div>
      <button class="bbr-btn" type="button" data-act="review" aria-expanded="false" aria-controls="bbr-revlist">${esc(L.viewAns)}</button><ol id="bbr-revlist" hidden></ol></section>` : "";
    // ปุ่มกลับหน้าแรกของเกม (รายการ 🏠 หรือ home:true ใน more) แสดงตลอด ไม่ซ่อนในเมนู ⋯
    const all = (c.more || []).filter(Boolean), home = all.find(m => m.home || m.icon === "🏠") || null, more = all.filter(m => m !== home);
    const homeBtn = home ? `<button class="bbr-link bbr-home" type="button" data-act="home"><span aria-hidden="true">🏠</span> ${esc(home.label)}</button>` : "";
    host.innerHTML = `<div class="bbr t-${esc(c.theme || "df")}" data-tone="${esc(c.tone || "")}">
      <section class="bbr-hero an" ${d(0)} aria-labelledby="bbr-h1">
        <div class="bbr-main">${visual}${c.eyebrow ? `<p class="bbr-eyebrow an" ${d(150)}>${esc(c.eyebrow)}</p>` : ""}<h1 class="bbr-title an" id="bbr-h1" ${d(200)}>${esc(c.title)}</h1>
          ${c.who && !c.poster ? `<p class="bbr-who">${esc(c.who)}</p>` : ""}
          <div class="bbr-score an" ${d(300)} role="img" aria-label="${esc((c.score.label || "") + " " + fmt(c.score.value))}"><span class="v" aria-hidden="true">${esc(fmt(reduced() ? c.score.value : 0))}</span><span class="l" aria-hidden="true">${esc(c.score.label || "")}</span></div>
          ${c.scoreSub ? `<p class="bbr-sub an" ${d(400)}>${esc(c.scoreSub)}</p>` : ""}${cmpHTML}
          ${(c.chips || []).length ? `<div class="bbr-chips an" ${d(950)}>${c.chips.map(x => `<span class="bbr-chip ${esc(x.cls || "")}">${esc(x.t)}</span>`).join("")}</div>` : ""}</div>
        <div class="bbr-side">${st.length ? `<div class="bbr-stats an" ${d(500)}>${st.map(s => `<div class="bbr-stat"><b>${esc(s.v)}</b><small>${esc(s.l)}</small></div>`).join("")}</div>` : ""}
          <div class="bbr-actions an" ${d(200)}><button class="bbr-btn primary" type="button" data-act="primary">${prim.icon ? `<span class="e" aria-hidden="true">${esc(prim.icon)}</span>` : ""}<span>${esc(prim.label)}</span></button>
            ${sec.length ? `<div class="bbr-row2">${sec.map((s, i) => `<button class="bbr-btn" type="button" data-act="sec${i}">${s.icon ? `<span class="e" aria-hidden="true">${esc(s.icon)}</span>` : ""}<span>${esc(s.label)}</span></button>`).join("")}</div>` : ""}
            ${homeBtn}<div data-slot="msg"></div><p class="bbr-sync" role="status" aria-live="polite"></p></div></div></section>
      ${progHTML || rankHTML ? `<div class="bbr-grid">${progHTML}${rankHTML}</div>` : ""}${goalHTML}${rew}<div data-slot="extra"></div>${revHTML}
      ${more.length || home ? `<div class="bbr-foot">${homeBtn}${more.slice(0, 1).map(m => `<button class="bbr-link" type="button" data-more="0">${esc(m.label)} →</button>`).join("")}${more.length > 1 ? `<button class="bbr-link" type="button" data-act="more" aria-haspopup="dialog">⋯ ${esc(L.more)}</button>` : ""}</div>` : ""}
      <div class="bbr-sticky" aria-hidden="true"><button class="bbr-btn primary" type="button" data-act="primary2" tabindex="-1"><span>${esc(prim.label)}</span></button></div></div>`;
    const root = host.firstElementChild, q = s => root.querySelector(s);
    const shareApi = c.share ? makeShare(c.share) : null;
    const run = (fn, btn) => { if (!fn) return; if (btn && btn.getAttribute("aria-busy") === "true") return; try { const r = fn(btn); if (r && r.then && btn) { btn.setAttribute("aria-busy", "true"); r.finally(() => btn.removeAttribute("aria-busy")); } } catch (e) { console.error(e); } };
    // ปุ่มหลักกดซ้ำเร็ว ๆ ไม่เริ่มเกมซ้อน
    let primLock = false; const goPrim = btn => { if (primLock) return; primLock = true; setTimeout(() => { primLock = false; }, 1200); run(prim.onClick, btn); };
    q('[data-act="primary"]').onclick = e => goPrim(e.currentTarget); q('[data-act="primary2"]').onclick = e => goPrim(e.currentTarget);
    sec.forEach((s, i) => { q(`[data-act="sec${i}"]`).onclick = e => run(s.kind === "share" ? (b => shareApi && shareApi.share(b)) : s.onClick, e.currentTarget); });
    const rl = q('[data-act="rank"]'); if (rl) rl.onclick = () => run(R.link.onClick);
    root.querySelectorAll('[data-act="home"]').forEach(b => { b.onclick = () => run(home.onClick); });
    const m0 = q('[data-more="0"]'); if (m0) m0.onclick = () => run(more[0].onClick);
    const mb = q('[data-act="more"]');
    if (mb) mb.onclick = () => { const s = sheet(`<div class="hd"><h2>${esc(L.moreH)}</h2><button class="bbr-x" type="button" data-close aria-label="${esc(L.close)}">✕</button></div><div class="bbr-list">${more.map((m, i) => `<button class="bbr-btn" type="button" data-i="${i}">${m.icon ? `<span class="e" aria-hidden="true">${esc(m.icon)}</span>` : ""}<span>${esc(m.label)}</span></button>`).join("")}</div>`, { label: L.moreH });
      s.el.querySelectorAll("[data-i]").forEach(b => b.onclick = () => { s.close(); run(more[+b.dataset.i].onClick); }); };
    // เฉลย: สร้างเมื่อเปิดครั้งแรกเท่านั้น
    const rb = q('[data-act="review"]');
    if (rb) rb.onclick = () => { const ol = q("#bbr-revlist"), open = ol.hidden;
      if (open && !ol.dataset.done) { ol.innerHTML = (rv.items() || []).map(it => `<li class="${it.ok ? "ok" : "no"}"><span class="mk">${esc(it.ok ? L.ok : L.no)}</span><span class="q"><b>${esc(it.q)}</b>${it.yours != null && !it.ok ? `<small>${esc(L.yours)}: ${esc(it.yours || "—")}</small>` : ""}${it.answer ? `<small>${esc(L.answer)}: ${esc(it.answer)}</small>` : ""}${it.note ? `<small>💡 ${esc(it.note)}</small>` : ""}</span><span class="pt">${esc(it.pts || "")}</span></li>`).join(""); ol.dataset.done = "1"; }
      ol.hidden = !open; rb.setAttribute("aria-expanded", String(open)); rb.textContent = open ? L.hideAns : L.viewAns; };
    // นับเลข / แถบ progress / confetti / ปุ่มพร้อม
    countUp(q(".bbr-score .v"), c.score.value, fmt, 300, 900);
    setTimeout(() => root.querySelectorAll(".bbr-bar i[data-to]").forEach(i => { i.style.width = i.dataset.to + "%"; }), reduced() ? 0 : 750);
    setTimeout(() => { const b = q('[data-act="primary"]'); b && b.classList.add("ready"); }, 1200);
    if (c.celebrate) setTimeout(() => confetti(c.celebrate === "big" ? 110 : 60), 350);
    if (c.sound) setTimeout(() => { try { c.sound(); } catch (e) { } }, 250);
    bindSync(q(".bbr-sync"));
    // นับถอยหลัง Daily
    const cd = q(".cd[data-cd]"); let tick = null;
    if (cd) tick = setInterval(() => { if (!cd.isConnected) { clearInterval(tick); return; } cd.textContent = fmtCd(+cd.dataset.cd - Date.now()); }, 1000);
    // sticky CTA: แสดงเมื่อปุ่มหลักเลื่อนพ้นจอ · ซ่อนเมื่อเห็นปุ่มจริง
    const sticky = q(".bbr-sticky"), pb = q('[data-act="primary"]'); let io = null;
    if ("IntersectionObserver" in window) { io = new IntersectionObserver(es => { const e = es[0], on = (!e.isIntersecting || e.intersectionRatio < 0.9) && root.offsetParent !== null;
      sticky.classList.toggle("on", on); sticky.setAttribute("aria-hidden", String(!on)); sticky.querySelector("button").tabIndex = on ? 0 : -1; }, { threshold: [0, 0.9, 1] }); io.observe(pb); }
    active = { root, share: shareApi, slot: n => q(`[data-slot="${n}"]`), destroy() { io && io.disconnect(); tick && clearInterval(tick); if (active === this) active = null; } };
    return active;
  }
  window.BBResult = { render, tone, titleOf, makeShare, sheet, confirm: confirmBox, confetti, fmtCd, get active() { return active; }, strings: S };
})();
