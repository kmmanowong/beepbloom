// ===================== Beepbloom Account (Google Sign-In · optional) =====================
// AuthProvider กลางของทุกหน้า: state = loading | off | guest | authenticated | error
// ไม่เก็บความลับใน localStorage — สถานะล็อกอินอยู่ใน cookie HttpOnly ฝั่งเซิร์ฟเวอร์เท่านั้น
(function () {
  "use strict";
  if (window.BBAuth) return;
  const LS = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }, raw(k) { try { return localStorage.getItem(k); } catch (e) { return null; } } };
  const lang = () => (LS.get("esqLang", null) || document.documentElement.lang || "th") === "en" ? "en" : "th";
  const T = {
    th: { save: "บันทึก", guest: "ผู้เล่นทั่วไป (Guest)", guestS: "ความคืบหน้าเก็บไว้ในเครื่องนี้เท่านั้น", google: "ดำเนินการต่อด้วย Google", later: "ไว้ทีหลัง",
      why: "Beepbloom ใช้บัญชี Google สำหรับเข้าสู่ระบบและบันทึกความคืบหน้าของเกมเท่านั้น ไม่เข้าถึงอีเมล รายชื่อติดต่อ หรือไฟล์ของคุณ", agree: ["เมื่อดำเนินการต่อ ถือว่าคุณยอมรับ", "ข้อกำหนดการใช้งาน", "และ", "นโยบายความเป็นส่วนตัว"],
      saveH: "อย่าให้ผลงานหายนะ!", saveS: "ที่สะสมมาทั้งหมดเก็บไว้ได้ เข้าสู่ระบบแล้วเล่นต่อได้ทุกเครื่อง",
      perks: ["เล่นต่อได้ทุกเครื่อง ทั้งมือถือและคอม", "ความคืบหน้าทุกเกมไม่หาย แม้ล้างเบราว์เซอร์", "สตรีคและระดับรวมเดินต่อไม่สะดุด", "ย้อนดูประวัติการเล่นได้"],
      lvl: "ระดับ", streak: "วันติดกัน", dailies: "ชาเลนจ์ที่เล่น", games: "เกมที่ลองแล้ว", cloudGames: "เกมที่มีความคืบหน้า",
      connecting: "กำลังเชื่อมต่อกับ Google…", loading: "กำลังโหลดความคืบหน้า Beepbloom ของคุณ…",
      migH: "เก็บผลงานนี้ไว้เลยไหม?", migS: "เราจะผูกความคืบหน้าในเครื่องนี้เข้ากับบัญชีของคุณ", migGo: "บันทึกและเล่นต่อ",
      syncH: "ซิงก์ความคืบหน้า", syncS: "พบความคืบหน้าในเครื่องนี้ และในบัญชีของคุณ เราจะรวมให้โดยไม่นับซ้ำ", cloud: "ในบัญชี", device: "เครื่องนี้", merge: "รวมความคืบหน้า",
      doneH: "เก็บผลงานเรียบร้อย!", doneS: "ยินดีต้อนรับสู่ Beepbloom ความคืบหน้าของคุณพร้อมไปกับทุกเครื่องแล้ว", cont: "ลุยต่อเลย",
      failH: "เข้าสู่ระบบไม่สำเร็จ", failS: "ยังเล่นต่อแบบ Guest ได้ตามปกติ ความคืบหน้ายังอยู่ในเครื่องนี้", retry: "ลองอีกครั้ง", asGuest: "เล่นต่อแบบ Guest",
      off: "ระบบบัญชียังไม่เปิดใช้งาน เล่นแบบ Guest ได้ตามปกติ", rate: "ลองเข้าสู่ระบบถี่เกินไป รอสักครู่แล้วลองใหม่",
      profile: "โปรไฟล์ของฉัน", signOut: "ออกจากระบบ", signedOut: "ออกจากระบบแล้ว ความคืบหน้าในเครื่องยังอยู่", saved: "✓ บันทึกแล้ว", synced: "☁ ซิงก์แล้ว",
      offline: "บันทึกไว้ในเครื่องแล้ว จะซิงก์เมื่อออนไลน์", close: "ปิด",
      or: "หรือ", localH: "เข้าสู่ระบบ / สมัครสมาชิก", tabIn: "เข้าสู่ระบบ", tabUp: "สมัครสมาชิก", user: "ชื่อผู้ใช้", userHint: "a-z 0-9 _ . ยาว 3–20 ตัว (ไม่สนตัวพิมพ์เล็ก/ใหญ่)",
      pw: "รหัสผ่าน", pwHint: "8–72 ตัว มีตัวอักษรและตัวเลขอย่างน้อยอย่างละ 1 ตัว", pw2: "ยืนยันรหัสผ่าน", nick: "ชื่อเล่นที่แสดงในเกม (ไม่บังคับ)", show: "แสดง", hide: "ซ่อน",
      remember: "หลังสมัครจะได้รหัสกู้คืน 8 ชุด เก็บไว้ใช้ตอนลืมรหัสผ่าน (บัญชีนี้ไม่มีอีเมล)",
      forgot: "ลืมรหัสผ่าน?", rcTitle: "ตั้งรหัสผ่านใหม่ด้วยรหัสกู้คืน", rcCode: "รหัสกู้คืน (XXXXX-XXXXX)", rcNew: "รหัสผ่านใหม่", rcNew2: "ยืนยันรหัสผ่านใหม่", rcGo: "ตั้งรหัสผ่านใหม่และเข้าสู่ระบบ", rcBack: "← กลับไปเข้าสู่ระบบ",
      rcHint: "ใช้รหัสกู้คืน 1 ชุดที่ได้ตอนสมัคร แต่ละชุดใช้ได้ครั้งเดียว", e_code: "รหัสกู้คืนมี 10 ตัว เช่น ABCDE-FGH23", e_rc: "ชื่อผู้ใช้หรือรหัสกู้คืนไม่ถูกต้อง (หรือรหัสนี้ถูกใช้ไปแล้ว)",
      rcDone: "ตั้งรหัสผ่านใหม่แล้ว", rcLeft: "เหลือรหัสกู้คืน {n} ชุด", rcLowH: "รหัสกู้คืนใกล้หมดแล้ว", rcLowS: "เหลือรหัสกู้คืน {n} ชุด สร้างชุดใหม่ที่หน้าโปรไฟล์ไว้ก่อน เผื่อลืมรหัสผ่านอีก", rcLowGo: "ไปสร้างรหัสกู้คืนใหม่",
      codesH: "บันทึกรหัสกู้คืน", saveCodesS: "เก็บรหัสเหล่านี้ไว้ในที่ปลอดภัย ถ้าลืมรหัสผ่าน ใช้ชื่อผู้ใช้กับรหัสกู้คืน 1 ชุดเพื่อตั้งรหัสผ่านใหม่ แต่ละชุดใช้ได้ครั้งเดียว และจะแสดงแค่ครั้งนี้เท่านั้น",
      copy: "คัดลอก", copied: "คัดลอกแล้ว", dl: "ดาวน์โหลด .txt", kept: "ฉันเก็บรหัสไว้แล้ว", done: "เสร็จ", copyFail: "คัดลอกไม่ได้ ลองดาวน์โหลดแทน", goIn: "เข้าสู่ระบบ", goUp: "สมัครและบันทึกความคืบหน้า", checking: "กำลังตรวจสอบ…",
      whyLocal: "บัญชีชื่อผู้ใช้ไม่ต้องใช้อีเมล เราเก็บชื่อผู้ใช้และค่า hash ทางเดียวของรหัสผ่าน (ไม่เก็บรหัสผ่านตัวจริง)", whyGoogle: "Beepbloom ใช้บัญชี Google สำหรับเข้าสู่ระบบและบันทึกความคืบหน้าของเกมเท่านั้น",
      e_user: "ชื่อผู้ใช้ต้องยาว 3–20 ตัว ใช้ได้เฉพาะ a-z 0-9 _ . (ห้ามขึ้นต้น/ลงท้ายด้วยจุด)", e_userBad: "ใช้ชื่อผู้ใช้นี้ไม่ได้ ลองชื่ออื่น", e_taken: "ชื่อผู้ใช้นี้มีคนใช้แล้ว ลองชื่ออื่น",
      e_pw: "รหัสผ่านต้องยาว 8–72 ตัว มีทั้งตัวอักษรและตัวเลข", e_pwUser: "รหัสผ่านต้องไม่เหมือนชื่อผู้ใช้", e_pw2: "รหัสผ่านทั้งสองช่องไม่ตรงกัน", e_req: "กรอกช่องนี้ก่อน", e_bot: "ยืนยันว่าไม่ใช่บอทก่อน (กล่องด้านบนปุ่ม)",
      e_login: "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง", e_rate: "ลองหลายครั้งเกินไป รอประมาณ 15 นาทีแล้วลองใหม่", e_net: "เชื่อมต่อไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่", e_any: "ทำรายการไม่สำเร็จ ลองใหม่อีกครั้ง" },
    en: { save: "Save", guest: "Guest", guestS: "Progress is saved on this device only", google: "Continue with Google", later: "Maybe later",
      why: "Beepbloom uses your Google Account only to sign you in and save your game progress. It can't read your email, contacts or files.", agree: ["By continuing you agree to the", "Terms of use", "and", "Privacy policy"],
      saveH: "Don't lose your progress!", saveS: "You've earned all this. Sign in and pick up on any device.",
      perks: ["Pick up on any phone or computer", "Progress in every game stays safe, even if you clear your browser", "Your streak and overall level keep going", "Look back at your game history"],
      lvl: "Level", streak: "Day streak", dailies: "Dailies played", games: "Games tried", cloudGames: "Games with progress",
      connecting: "Connecting to Google…", loading: "Loading your Beepbloom progress…",
      migH: "Keep this progress?", migS: "We'll connect the progress on this device to your account.", migGo: "Save & continue",
      syncH: "Sync progress", syncS: "We found progress on this device and in your account. We'll merge them without double counting.", cloud: "Cloud", device: "This device", merge: "Merge progress",
      doneH: "Progress saved!", doneS: "Welcome to Beepbloom. Your progress now travels with you.", cont: "Let's play",
      failH: "We couldn't sign you in", failS: "You can keep playing as a Guest. Your progress is still on this device.", retry: "Try again", asGuest: "Continue as Guest",
      off: "Accounts aren't switched on yet. You can keep playing as a Guest.", rate: "Too many sign-in attempts. Wait a moment and try again.",
      profile: "My profile", signOut: "Sign out", signedOut: "Signed out. Progress on this device is kept.", saved: "✓ Saved", synced: "☁ Synced",
      offline: "Saved on this device. We'll sync when you're online.", close: "Close",
      or: "or", localH: "Sign in / Sign up", tabIn: "Sign in", tabUp: "Sign up", user: "Username", userHint: "a-z 0-9 _ . · 3–20 characters (not case-sensitive)",
      pw: "Password", pwHint: "8–72 characters with at least one letter and one number", pw2: "Confirm password", nick: "Nickname shown in games (optional)", show: "Show", hide: "Hide",
      remember: "After signing up you'll get 8 recovery codes. Keep them for when you forget your password (this account has no email).",
      forgot: "Forgot password?", rcTitle: "Set a new password with a recovery code", rcCode: "Recovery code (XXXXX-XXXXX)", rcNew: "New password", rcNew2: "Confirm new password", rcGo: "Set new password and sign in", rcBack: "← Back to sign in",
      rcHint: "Use one of the recovery codes you got when you signed up. Each code works once.", e_code: "Recovery codes have 10 characters, like ABCDE-FGH23", e_rc: "Wrong username or recovery code (or the code was already used)",
      rcDone: "New password set", rcLeft: "{n} recovery codes left", rcLowH: "You're running out of recovery codes", rcLowS: "You have {n} recovery codes left. Create a new set on your profile page in case you forget your password again.", rcLowGo: "Create new recovery codes",
      codesH: "Save your recovery codes", saveCodesS: "Keep these codes somewhere safe. If you forget your password, use your username and one code to set a new password. Each code works once, and they are only shown this one time.",
      copy: "Copy", copied: "Copied", dl: "Download .txt", kept: "I've saved my codes", done: "Done", copyFail: "Couldn't copy. Try downloading instead.", goIn: "Sign in", goUp: "Sign up and save progress", checking: "Checking…",
      whyLocal: "Username accounts don't need an email. We store your username and a one-way hash of your password (never the password itself).", whyGoogle: "Beepbloom uses your Google Account only to sign you in and save your game progress.",
      e_user: "Usernames are 3–20 characters: a-z 0-9 _ . (no dot at the start or end)", e_userBad: "That username can't be used. Try another.", e_taken: "That username is taken. Try another.",
      e_pw: "Passwords are 8–72 characters with both letters and numbers", e_pwUser: "Your password can't be the same as your username", e_pw2: "The passwords don't match", e_req: "Fill this in first", e_bot: "Please confirm you're not a bot (the box above the button)",
      e_login: "Wrong username or password", e_rate: "Too many attempts. Wait about 15 minutes and try again.", e_net: "Couldn't connect. Check your internet and try again.", e_any: "Something went wrong. Try again." },
  };
  const L = k => T[lang()][k];
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const track = (name, props = {}) => { try { window.dispatchEvent(new CustomEvent("beepbloom:analytics", { detail: { game: "account", name, ...props, t: Date.now() } })); } catch (e) { } };
  const pid = () => { let p = LS.get("esqPid", ""); if (!/^[a-f0-9]{24}$/.test(p)) { p = [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, "0")).join(""); LS.set("esqPid", p); } return p; };
  const G_LOGO = '<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
  const MASCOT = k => "/stars/" + ({ voyage: "star-19", great: "party-19", think: "star-14", miss: "party-12" }[k] || "star-01") + ".webp";   // ดาว Beepbloom (assets/stars)
  // ---------- styles (scoped bbx-) ----------
  const css = `.bbx-chip{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;gap:6px;height:36px;padding:0 12px 0 4px;border-radius:999px;background:#11131F;border:1px solid #2A2E48;color:#F7F7FF;font:600 13px Fredoka,Mitr,Anuphan,system-ui,sans-serif;max-width:150px}
.bbx-chip:hover{background:#181B2C}
.bbx-chip .av{width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(120deg,#D4FF2E,#B9A6FF 48%,#FF8FB8);font-size:18px;flex:none}
.bbx-chip .nm{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
@media (max-width:430px){.bbx-chip{padding:0 4px;max-width:36px;height:36px;justify-content:center}.bbx-chip .nm{display:none}}
.bbx-chip.guest .av{background:none;border:0;width:22px;height:22px;font-size:16px}   /* 12 พ.ย. 2569: ไอคอนแผ่นดิสก์ไม่มีวงล้อมซ้อนในปุ่ม (เดิมวงกลมสองชั้น) · ปุ่มสูง 36 ตามดีไซน์แถบบน */
.bbx-chip.guest{padding-left:9px}@media (max-width:430px){.bbx-chip.guest{padding:0}}
.bbx-chip:focus-visible,.bbx-btn:focus-visible,.bbx-g:focus-visible{outline:2px solid #D4FF2E;outline-offset:3px}
.bbx-ovl{position:fixed;inset:0;z-index:200;display:flex;align-items:flex-end;justify-content:center;background:rgba(4,5,12,.72);backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px);animation:bbxin .2s ease}
@media (min-width:700px){.bbx-ovl{align-items:center}}
.bbx-sheet{width:min(100%,440px);max-height:calc(100dvh - 24px);overflow:auto;padding:20px 20px calc(20px + env(safe-area-inset-bottom,0px));border-radius:28px 28px 0 0;background:linear-gradient(180deg,#181B2C,#11131F);border:1px solid #2A2E48;border-bottom:0;color:#F7F7FF;font:15px/1.5 Anuphan,system-ui,sans-serif;display:flex;flex-direction:column;gap:12px;box-shadow:0 -20px 60px -20px rgba(0,0,0,.95),0 0 0 1px rgba(185,166,255,.15)}
@media (min-width:700px){.bbx-sheet{border-radius:28px;border-bottom:1px solid #2A2E48}}
.bbx-sheet h2{margin:0;font:700 22px/1.25 Fredoka,Mitr,system-ui,sans-serif}
.bbx-sheet p{margin:0;color:#B4B6D6}
.bbx-sheet .grab{width:44px;height:5px;border-radius:9px;background:rgba(255,255,255,.25);align-self:center;margin:-8px 0 2px}
.bbx-top{display:flex;align-items:center;gap:12px}
.bbx-top img{width:80px;height:76px;background:none;border:0;border-radius:0;padding:0;box-shadow:none;filter:drop-shadow(0 10px 16px rgba(0,0,0,.45)) drop-shadow(0 0 18px rgba(185,166,255,.25));object-fit:contain;object-position:50% 100%;box-sizing:border-box;flex:none}
.bbx-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.bbx-stats div{padding:10px 6px;border-radius:16px;background:#0B0D1A;border:1px solid #2A2E48;text-align:center}
.bbx-stats b{display:block;font:700 19px Fredoka,Mitr,sans-serif;color:#ffd23f}
.bbx-stats small{font-size:11.5px;color:#858AB0}
.bbx-perks{margin:0;padding:0;list-style:none;display:grid;gap:4px;font-size:14px}
.bbx-perks li::before{content:"✓ ";color:#D4FF2E;font-weight:700}
.bbx-g{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:12px;min-height:52px;padding:0 18px;border-radius:999px;background:#fff;color:#1F1F1F;border:1px solid #747775;font:500 16px Roboto,Anuphan,system-ui,sans-serif;box-shadow:0 10px 26px -14px rgba(0,0,0,.9)}
.bbx-g:active{transform:translateY(2px)}
.bbx-btn{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;min-height:48px;padding:0 20px;border-radius:999px;font:600 15px Fredoka,Mitr,system-ui,sans-serif;color:#F7F7FF;background:#181B2C;border:0;box-shadow:inset 0 0 0 1.5px #2A2E48;text-align:center}
.bbx-btn.red{background:linear-gradient(120deg,#D4FF2E,#B9A6FF 48%,#FF8FB8);color:#1b0b35;font-weight:700;box-shadow:0 5px 0 #5b33b8,0 14px 40px -14px rgba(185,166,255,.75)}
.bbx-btn.link{background:none;border:0;box-shadow:none;color:#D4FF2E;min-height:44px}
.bbx-note{font-size:12px;color:#858AB0;line-height:1.45}
.bbx-cmp{display:grid;grid-template-columns:1fr 1fr;gap:8px}.bbx-cmp div{padding:10px;border-radius:16px;background:#0B0D1A;border:1px solid #2A2E48;text-align:center}.bbx-cmp b{display:block;font:700 22px Fredoka,Mitr,sans-serif;color:#ffd23f}
.bbx-load{position:fixed;inset:0;z-index:210;display:grid;place-items:center;background:rgba(8,10,18,.88);color:#F7F7FF;font:600 16px Fredoka,Mitr,system-ui,sans-serif;text-align:center}
.bbx-load img{width:120px;height:112px;background:none;border:0;border-radius:0;padding:0;box-shadow:none;filter:drop-shadow(0 10px 16px rgba(0,0,0,.45)) drop-shadow(0 0 18px rgba(185,166,255,.25));object-fit:contain;object-position:50% 100%;box-sizing:border-box;display:block;margin:0 auto 12px}
@media (prefers-reduced-motion:no-preference){.bbx-load img{animation:bbxbob 1.2s ease-in-out infinite}}
@keyframes bbxbob{50%{transform:translateY(-8px)}}@keyframes bbxin{from{opacity:0}to{opacity:1}}
.bbx-or{display:flex;align-items:center;gap:10px;color:#858AB0;font-size:13px}.bbx-or::before,.bbx-or::after{content:"";flex:1;height:1px;background:#2A2E48}
.bbx-loc [hidden]{display:none!important}
.bbx-loc{display:flex;flex-direction:column;gap:8px;padding:14px;border-radius:20px;background:#0B0D1A;border:1px solid #2A2E48}
.bbx-loc h3{margin:0;font:700 16px Fredoka,Mitr,system-ui,sans-serif}
.bbx-tabs{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:4px;border-radius:999px;background:#11131F;border:1px solid #2A2E48}
.bbx-tabs button{all:unset;box-sizing:border-box;cursor:pointer;min-height:40px;border-radius:999px;text-align:center;font:600 14px Fredoka,Mitr,system-ui,sans-serif;color:#B4B6D6}
.bbx-tabs button[aria-selected="true"]{background:#2A2E48;color:#F7F7FF}
.bbx-loc label{display:block;font-size:13px;font-weight:600;color:#B4B6D6;margin-top:2px}
.bbx-in{box-sizing:border-box;width:100%;min-height:46px;font:500 16px Anuphan,system-ui,sans-serif;color:#F7F7FF;background:#11131F;border:1.5px solid #2A2E48;border-radius:14px;padding:9px 12px;outline:0}
.bbx-in:focus{border-color:#B9A6FF;box-shadow:0 0 0 3px rgba(185,166,255,.25)}.bbx-in[aria-invalid="true"]{border-color:#ff5e8a}
.bbx-pw{display:flex;gap:6px}.bbx-pw .bbx-in{flex:1;min-width:0}
.bbx-pw button{all:unset;box-sizing:border-box;cursor:pointer;min-width:64px;min-height:46px;padding:0 10px;border-radius:14px;text-align:center;font:600 13px Fredoka,Mitr,system-ui,sans-serif;color:#D4FF2E;background:#11131F;border:1.5px solid #2A2E48}
.bbx-hint{font-size:12px;color:#858AB0;margin:0}.bbx-err{font-size:12.5px;color:#ffb3c4;margin:0;min-height:0}.bbx-err:empty{display:none}
.bbx-warn{font-size:12.5px;color:#ffd23f;margin:0}
.bbx-loc .bbx-btn{margin-top:4px}.bbx-btn[disabled]{opacity:.6;cursor:progress}
.bbx-codes{margin:0;padding:12px;list-style:none;display:grid;grid-template-columns:1fr 1fr;gap:6px 12px;border-radius:16px;background:#0B0D1A;border:1px dashed #B9A6FF;counter-reset:rc}
.bbx-codes li{font:600 15px/1.6 ui-monospace,SFMono-Regular,Consolas,monospace;letter-spacing:.06em;color:#F7F7FF;white-space:nowrap}
.bbx-codes li::before{counter-increment:rc;content:counter(rc) ". ";color:#858AB0;font-weight:400}
@media (max-width:360px){.bbx-codes{grid-template-columns:1fr}}
.bbx-row{display:flex;gap:8px}.bbx-row .bbx-btn{flex:1}
.bbx-chk{display:flex;align-items:center;gap:10px;font-weight:600;cursor:pointer;min-height:44px}.bbx-chk input{width:22px;height:22px;accent-color:#B9A6FF;flex:none}
.bbx-tabs button:focus-visible,.bbx-pw button:focus-visible{outline:2px solid #D4FF2E;outline-offset:2px}
.bbx-toast{position:fixed;left:50%;bottom:calc(110px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:220;background:#181B2C;color:#F7F7FF;border:1px solid #2A2E48;font:600 14px Fredoka,Mitr,system-ui,sans-serif;padding:10px 16px;border-radius:14px;box-shadow:0 14px 30px -12px rgba(0,0,0,.7);max-width:min(92vw,420px);text-align:center}`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  // โค้ดห้องรูปแบบเดียวกันทั้งเว็บ: ตัวพิมพ์ใหญ่ 6 ตัว แสดงเป็น XXX-XXX ขณะพิมพ์/วาง (ทุกเกม)
  document.addEventListener("input", e => {
    const el = e.target; if (!el || !el.matches || !el.matches("#joincode,#rm-code")) return;
    const atEnd = el.selectionStart === el.value.length;
    const raw = el.value.toUpperCase().replace(/[^A-Z2-9]/g, "").slice(0, 6);
    const v = raw.length > 3 ? raw.slice(0, 3) + "-" + raw.slice(3) : raw;
    if (v !== el.value) { el.value = v; if (atEnd) try { el.setSelectionRange(v.length, v.length); } catch (x) { } }
  }, true);
  // ---------- state ----------
  const A = { state: "loading", user: null, enabled: false, listeners: new Set(), syncing: false };
  const emit = () => { A.listeners.forEach(f => { try { f(A); } catch (e) { } }); renderChips(); };
  async function api(path, opt = {}) {
    // timeout: เครือข่ายค้างต้องไม่ทำให้หน้าค้างตลอด (เช่น /profile)
    const ac = typeof AbortController === "function" ? new AbortController() : null, ms = opt.timeout || 10000;
    const tm = ac ? setTimeout(() => ac.abort(), ms) : 0;
    let r;
    try { r = await fetch(path, { credentials: "same-origin", cache: "no-store", ...opt, signal: ac ? ac.signal : undefined, headers: { ...(opt.body ? { "content-type": "application/json" } : {}), ...(opt.headers || {}) } }); }
    catch (e) { throw { code: e && e.name === "AbortError" ? "timeout" : "net", status: 0 }; }
    finally { if (tm) clearTimeout(tm); }
    let j = null; try { j = await r.json(); } catch (e) { }
    if (!r.ok) throw { code: (j && j.error) || "net", status: r.status };
    return j;
  }
  async function refreshUser() {
    if (A.state === "error") { A.state = "loading"; emit(); }
    try { const j = await api("/api/me", { timeout: 8000 }); A.enabled = !!j.authEnabled; A.google = j.google !== undefined ? !!j.google : !!j.authEnabled; A.local = !!j.local; A.user = j.authenticated ? j : null; A.state = j.authenticated ? "authenticated" : j.authEnabled ? "guest" : "off"; }
    catch (e) { A.state = "error"; }
    emit(); return A;
  }
  function toast(t, ms = 2400) { const el = document.createElement("div"); el.className = "bbx-toast"; el.setAttribute("role", "status"); el.textContent = t; document.body.appendChild(el); setTimeout(() => el.remove(), ms); }
  function loading(text) { const el = document.createElement("div"); el.className = "bbx-load"; el.setAttribute("role", "status"); el.innerHTML = `<div><img src="${MASCOT("voyage")}" alt="">${esc(text)}</div>`; document.body.appendChild(el); return () => el.remove(); }
  function sheet(html, onClose, opts = {}) {   // opts.lock: ปิดด้วยการแตะพื้นหลัง/Esc ไม่ได้ (ต้องกดปุ่มในแผ่นเอง)
    const o = document.createElement("div"); o.className = "bbx-ovl"; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true");
    o.innerHTML = `<div class="bbx-sheet">${opts.lock ? "" : '<span class="grab" aria-hidden="true"></span>'}${html}</div>`; document.body.appendChild(o);
    const close = () => { o.remove(); document.removeEventListener("keydown", key); onClose && onClose(); };
    const key = e => { if (e.key === "Escape" && !opts.lock) close(); }; document.addEventListener("keydown", key);
    o.addEventListener("click", e => { if (e.target === o && !opts.lock) close(); });
    setTimeout(() => { const f = o.querySelector("button"); f && f.focus(); }, 30);
    return { el: o, close };
  }
  // ---------- local progress summary ----------
  function localSummary() {
    const B = window.BBLevel; if (!B) return { has: false, lvl: 1, idx: 0, streak: 0, dailies: 0, games: 0 };
    return B.summary();
  }
  const statsHTML = s => `<div class="bbx-stats"><div><b>⭐ ${s.lvl}</b><small>${esc(L("lvl"))}</small></div><div><b>🔥 ${s.streak}</b><small>${esc(L("streak"))}</small></div><div><b>${s.games}</b><small>${esc(L("games"))}</small></div></div>`;
  const googleBtn = id => `<button class="bbx-g" type="button" id="${id}">${G_LOGO}<span>${esc(L("google"))}</span></button>`;
  // ---------- actions ----------
  function signInWithGoogle(from) {
    track("google_login_started", { from: from || "menu" });
    LS.set("bbAuthFrom", { at: Date.now(), from: from || "menu" });
    loading(L("connecting"));
    const u = new URL(location.href); u.searchParams.delete("auth");
    location.href = "/auth/google?next=" + encodeURIComponent(u.pathname + u.search + u.hash);
  }
  async function signOut() {
    try { await api("/auth/logout", { method: "POST", body: "{}" }); } catch (e) { }
    track("logout"); LS.set("bbSync", null); await refreshUser(); toast(L("signedOut"));
  }
  // ---------- sync (merge without double counting; server keeps per-device baseline) ----------
  async function syncGame(game) {
    const body = { pid: pid(), game };
    if (game === "gl") {
      const P = LS.get("glProg", null); if (!P && !A.user.cloud.includes("gl")) return null;
      body.local = P || {}; body.mem = LS.get("glMem", {}); body.wantMem = true;
      body.charIds = window.BB_GL_CHARIDS || LS.get("bbGlCharIds", null) || undefined;
      body.nickname = LS.get("esqName", "") || undefined;
    } else if (game === "df") {
      const P = LS.get("dfProg", null); if (!P && !A.user.cloud.includes("df")) return null;
      body.local = P || {}; body.mem = LS.get("dfMem", {}); body.wantMem = true; body.nickname = LS.get("esqName", "") || undefined;
    } else if (game === "jp") {
      const P = LS.get("jpProg", null); if (!P && !A.user.cloud.includes("jp")) return null;
      body.local = P || {}; body.mem = LS.get("jpMem", {}); body.wantMem = true; body.nickname = LS.get("esqName", "") || undefined;
    } else if (game === "en") {
      const P = LS.get("enProg", null); if (!P && !A.user.cloud.includes("en")) return null;
      body.local = P || {}; body.mem = LS.get("enMem", {}); body.wantMem = true; body.nickname = LS.get("esqName", "") || undefined;
    } else if (game === "yue" || game === "tq") {
      const P = LS.get(game + "Prog", null); if (!P && !A.user.cloud.includes(game)) return null;
      body.local = P || {}; body.mem = LS.get(game + "Mem", {}); body.wantMem = true; body.nickname = LS.get("esqName", "") || undefined;
    } else if (game === "ar") {
      const P = LS.get("arProg", null); if (!P && !A.user.cloud.includes("ar")) return null;
      body.local = P || {}; body.mem = LS.get("arMem", {}); body.wantMem = true; body.nickname = LS.get("esqName", "") || undefined;
    } else if (game === "ty") {
      const P = LS.get("tyProg", null); if (!P && !A.user.cloud.includes("ty")) return null;
      body.local = P || {}; body.nickname = LS.get("esqName", "") || undefined;
    } else if (game === "mm") {
      const P = LS.get("mmProg", null); if (!P && !A.user.cloud.includes("mm")) return null;
      body.local = P || {}; body.nickname = LS.get("esqName", "") || undefined;
    } else if (game === "hsk") {
      const P = LS.get("hskProg", null); if (!P && !A.user.cloud.includes("hsk")) return null;
      body.local = P || {}; body.mem = LS.get("hskMem", {}); body.wantMem = true; body.nickname = LS.get("esqName", "") || undefined;
    } else if (game === "nj") {
      const P = LS.get("njProg", null); if (!P && !A.user.cloud.includes("nj")) return null;
      body.local = P || {}; body.mem = LS.get("njMem", {}); body.wantMem = true; body.nickname = LS.get("esqName", "") || undefined;
    } else if (game === "tk") {
      const P = LS.get("tkProg", null); if (!P && !A.user.cloud.includes("tk")) return null;
      body.local = P || {}; body.mem = LS.get("tkMem", {}); body.wantMem = true; body.nickname = LS.get("esqName", "") || undefined;
    } else {
      const local = { best: LS.get("esq2best", {}), streak: LS.get("esqStreak", {}), daily: LS.get("esqDaily", {}), seen: LS.get("esqSeen", "") };
      if (!Object.keys(local.best).length && !Object.keys(local.daily).length && !local.seen && !A.user.cloud.includes("song")) return null;
      body.local = local; body.nickname = LS.get("esqName", "") || undefined;
    }
    const j = await api("/api/sync", { method: "POST", body: JSON.stringify(body) });
    if (game === "gl") { const P = LS.get("glProg", {}) || {}; LS.set("glProg", { ...P, ...j.data, set: P.set ? { ...j.data.set, ...P.set } : j.data.set }); if (j.mem) LS.set("glMem", j.mem); }
    else if (game === "df") { const P = LS.get("dfProg", {}) || {}; LS.set("dfProg", { ...P, ...j.data, set: P.set ? { ...j.data.set, ...P.set } : j.data.set }); if (j.mem) LS.set("dfMem", j.mem); }
    else if (game === "jp") { const P = LS.get("jpProg", {}) || {}; LS.set("jpProg", { ...P, ...j.data, set: P.set ? { ...j.data.set, ...P.set } : j.data.set }); if (j.mem) LS.set("jpMem", j.mem); }
    else if (game === "en") { const P = LS.get("enProg", {}) || {}; LS.set("enProg", { ...P, ...j.data, set: P.set ? { ...j.data.set, ...P.set } : j.data.set }); if (j.mem) LS.set("enMem", j.mem); }
    else if (game === "ar") { const P = LS.get("arProg", {}) || {}; LS.set("arProg", { ...P, ...j.data, set: P.set ? { ...j.data.set, ...P.set } : j.data.set }); if (j.mem) LS.set("arMem", j.mem); }
    else if (game === "yue" || game === "tq") { const P = LS.get(game + "Prog", {}) || {}; LS.set(game + "Prog", { ...P, ...j.data, set: P.set ? { ...j.data.set, ...P.set } : j.data.set }); if (j.mem) LS.set(game + "Mem", j.mem); }
    else if (game === "ty") { const P = LS.get("tyProg", {}) || {}; LS.set("tyProg", { ...P, ...j.data, set: P.set ? { ...j.data.set, ...P.set } : j.data.set }); }
    else if (game === "mm") { const P = LS.get("mmProg", {}) || {}; LS.set("mmProg", { ...P, ...j.data }); }
    else if (game === "hsk") { const P = LS.get("hskProg", {}) || {}; LS.set("hskProg", { ...P, ...j.data, set: P.set ? { ...j.data.set, ...P.set } : j.data.set }); if (j.mem) LS.set("hskMem", j.mem); }
    else if (game === "nj") { const P = LS.get("njProg", {}) || {}; LS.set("njProg", { ...P, ...j.data, set: P.set ? { ...j.data.set, ...P.set } : j.data.set }); if (j.mem) LS.set("njMem", j.mem); }
    else if (game === "tk") { const P = LS.get("tkProg", {}) || {}; LS.set("tkProg", { ...P, ...j.data, set: P.set ? { ...j.data.set, ...P.set } : j.data.set }); if (j.mem) LS.set("tkMem", j.mem); }
    else { LS.set("esq2best", j.data.best || {}); LS.set("esqStreak", j.data.streak || {}); LS.set("esqDaily", j.data.daily || {}); if (typeof j.data.seen === "string") LS.set("esqSeen", j.data.seen); }
    if (j.nickname) LS.set("esqName", j.nickname);
    return j;
  }
  // สถานะซิงก์ให้หน้าสรุปผลแสดง (บันทึกในเครื่อง → กำลังซิงก์ → ซิงก์แล้ว / ลองใหม่)
  function syncState(st) { A.syncState = st; try { window.dispatchEvent(new CustomEvent("beepbloom:syncstate", { detail: { state: st } })); } catch (e) { } }
  async function syncGuestProgress(opts = {}) {
    if (A.state !== "authenticated" || A.syncing) return null;
    A.syncing = true; let res = {}; syncState("syncing");
    try {
      for (const g of ["gl", "song", "df", "jp", "nj", "hsk", "en", "ar", "yue", "tq", "tk", "ty", "mm"]) { const j = await syncGame(g); if (j) res[g] = j; }
      LS.set("bbSync", { at: Date.now(), pending: false });
      try { const pf = { lang: lang(), sound: LS.get("esqSound", true) !== false }; await api("/api/profile", { method: "POST", body: JSON.stringify({ prefs: pf }) }); } catch (e) { }
      track("sync_success"); window.dispatchEvent(new CustomEvent("beepbloom:synced", { detail: res }));
      syncState("synced"); if (opts.indicate && !document.querySelector(".bbr")) toast(L("synced"));
      await refreshUser();
      return res;
    } catch (e) {
      LS.set("bbSync", { at: Date.now(), pending: true }); track("sync_failed", { code: e && e.code });
      syncState("error"); if (opts.indicate !== false && !document.querySelector(".bbr")) toast(L("offline"), 3200);
      return null;
    } finally { A.syncing = false; }
  }
  // ---------- UI: chip + menus ----------
  const chips = new Set();
  function renderChips() {
    chips.forEach(el => {
      if (!el.isConnected) { chips.delete(el); return; }
      if (A.state === "off" || A.state === "error" || A.state === "loading") { el.innerHTML = ""; return; }
      if (A.state === "authenticated") { const u = A.user.user; el.innerHTML = `<button class="bbx-chip" type="button" aria-label="${esc(u.nickname)}"><span class="av" aria-hidden="true">${esc(u.avatar)}</span><span class="nm">${esc(u.nickname)}</span></button>`; }
      else el.innerHTML = `<button class="bbx-chip guest" type="button" aria-label="${esc(L("saveH"))}"><span class="av" aria-hidden="true">💾</span><span class="nm">${esc(L("save"))}</span></button>`;
      el.querySelector("button").onclick = openMenu;
    });
  }
  function mountChip(el) { if (!el) return; chips.add(el); renderChips(); }
  function openMenu() {
    if (A.state === "authenticated") {
      const u = A.user.user, s = localSummary();
      const sh = sheet(`<div class="bbx-top"><span style="width:64px;height:64px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(180deg,#F6C344,#E59A2F);font-size:36px;flex:none">${esc(u.avatar)}</span><div><h2>${esc(u.nickname)}</h2><p>${esc(L("synced"))}</p></div></div>${statsHTML(s)}
        <a class="bbx-btn red" href="/profile">${esc(L("profile"))}</a><button class="bbx-btn" type="button" id="bbx-out">${esc(L("signOut"))}</button><button class="bbx-btn link" type="button" id="bbx-x">${esc(L("close"))}</button>`);
      sh.el.querySelector("#bbx-out").onclick = () => { sh.close(); signOut(); }; sh.el.querySelector("#bbx-x").onclick = sh.close;
    } else promptSave("menu", true);
  }
  function promptSave(trigger, force) {
    if (A.state !== "guest") return false;
    const s = localSummary();
    if (!force) {
      const pr = LS.get("bbPrompt", {}) || {}; const today = new Date().toISOString().slice(0, 10);
      if (!s.has || pr.day === today || (pr.seen || []).includes(trigger) || (pr.n || 0) >= 6) return false;
      LS.set("bbPrompt", { day: today, seen: [...(pr.seen || []), trigger].slice(-10), n: (pr.n || 0) + 1 });
    }
    track("login_prompt_shown", { trigger });
    const sh = sheet(`<div class="bbx-top"><img src="${MASCOT("voyage")}" alt=""><div><h2>${esc(force ? L("guest") : L("saveH"))}</h2><p>${esc(force ? L("guestS") : L("saveS"))}</p></div></div>
      ${s.has ? statsHTML(s) : ""}<ul class="bbx-perks">${L("perks").map(x => `<li>${esc(x)}</li>`).join("")}</ul>${A.google ? googleBtn("bbx-go") : ""}${A.google && A.local ? `<div class="bbx-or" role="separator">${esc(L("or"))}</div>` : ""}${A.local ? localFormHTML() : ""}
      <button class="bbx-btn link" type="button" id="bbx-later">${esc(L("later"))}</button>${window.BBSave ? `<button class="bbx-btn link" type="button" id="bbx-code">💾 ${esc(lang() === "th" ? "หรือย้ายเซฟด้วยรหัส (ไม่ต้องสมัคร)" : "Or move your save with a code (no sign-up)")}</button>` : ""}<p class="bbx-note">${A.google ? esc(L("whyGoogle")) + " " : ""}${A.local ? esc(L("whyLocal")) + " " : ""}${esc(L("agree")[0])} <a href="/terms" style="color:#A7D8FF">${esc(L("agree")[1])}</a> ${esc(L("agree")[2])} <a href="/privacy" style="color:#A7D8FF">${esc(L("agree")[3])}</a></p>`);
    const gb = sh.el.querySelector("#bbx-go"); if (gb) gb.onclick = () => signInWithGoogle(trigger);
    if (A.local) wireLocalForm(sh, trigger);
    sh.el.querySelector("#bbx-later").onclick = sh.close;
    const bc = sh.el.querySelector("#bbx-code"); if (bc) bc.onclick = () => { sh.close(); window.BBSave.open(); };
    return true;
  }
  // ---------- บัญชีชื่อผู้ใช้ + รหัสผ่าน ----------
  const USER_RE = /^[a-z0-9_.]{3,20}$/;
  const userOkC = u => USER_RE.test(u) && !/^\.|\.$|\.\./.test(u);
  const pwOkC = p => p.length >= 8 && p.length <= 72 && /\p{L}/u.test(p) && /\d/.test(p);
  function localFormHTML() {
    const pwField = (id, ac, label, hint) => `<label for="${id}" id="${id}-l">${esc(label)}</label><div class="bbx-pw"><input class="bbx-in" id="${id}" type="password" autocomplete="${ac}" maxlength="72" spellcheck="false" aria-describedby="${id}-e${hint ? " " + id + "-h" : ""}"><button type="button" data-eye="${id}" aria-pressed="false" aria-label="${esc(L("show") + " " + label)}">${esc(L("show"))}</button></div>${hint ? `<p class="bbx-hint" id="${id}-h">${esc(hint)}</p>` : ""}<p class="bbx-err" id="${id}-e" aria-live="polite"></p>`;
    return `<form class="bbx-loc" id="bbl" novalidate><h3 id="bbl-h">${esc(L("localH"))}</h3>
      <div class="bbx-tabs" role="tablist" id="bbl-tabs"><button type="button" role="tab" id="bbl-tin" aria-selected="true">${esc(L("tabIn"))}</button><button type="button" role="tab" id="bbl-tup" aria-selected="false">${esc(L("tabUp"))}</button></div>
      <label for="bbl-u">${esc(L("user"))}</label><input class="bbx-in" id="bbl-u" type="text" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="20" aria-describedby="bbl-u-e bbl-u-h"><p class="bbx-hint" id="bbl-u-h" hidden>${esc(L("userHint"))}</p><p class="bbx-err" id="bbl-u-e" aria-live="polite"></p>
      <div id="bbl-rcw" hidden><p class="bbx-hint">${esc(L("rcHint"))}</p><label for="bbl-c">${esc(L("rcCode"))}</label><input class="bbx-in" id="bbl-c" type="text" autocomplete="one-time-code" autocapitalize="characters" autocorrect="off" spellcheck="false" maxlength="13" aria-describedby="bbl-c-e" style="font-family:ui-monospace,Consolas,monospace;letter-spacing:.08em"><p class="bbx-err" id="bbl-c-e" aria-live="polite"></p></div>
      ${pwField("bbl-p", "current-password", L("pw"), L("pwHint"))}
      <div id="bbl-p2w" hidden>${pwField("bbl-p2", "new-password", L("pw2"), "")}</div>
      <div id="bbl-up" hidden>
        <label for="bbl-n">${esc(L("nick"))}</label><input class="bbx-in" id="bbl-n" type="text" maxlength="20" autocomplete="nickname" aria-describedby="bbl-n-e"><p class="bbx-err" id="bbl-n-e" aria-live="polite"></p>
        <p class="bbx-warn">⚠️ ${esc(L("remember"))}</p></div>
      <p class="bbx-err" id="bbl-e" role="alert"></p>
      <button class="bbx-btn red" type="submit" id="bbl-go">${esc(L("goIn"))}</button>
      <button class="bbx-btn link" type="button" id="bbl-fg">${esc(L("forgot"))}</button><button class="bbx-btn link" type="button" id="bbl-bk" hidden>${esc(L("rcBack"))}</button></form>`;
  }
  function wireLocalForm(sh, trigger) {
    const f = sh.el.querySelector("#bbl"); if (!f) return;
    const q = s => f.querySelector(s), u = q("#bbl-u"), p = q("#bbl-p"), p2 = q("#bbl-p2"), n = q("#bbl-n"), c = q("#bbl-c"), go = q("#bbl-go"), TS = tsWidget(go);
    let mode = "in";   // in = เข้าสู่ระบบ · up = สมัคร · rc = ลืมรหัสผ่าน (ใช้รหัสกู้คืน)
    const goLabel = () => L(mode === "up" ? "goUp" : mode === "rc" ? "rcGo" : "goIn");
    const setErr = (el, t) => { const e = q("#" + el.id + "-e"); if (e) e.textContent = t || ""; el.setAttribute("aria-invalid", t ? "true" : "false"); };
    const clearAll = () => { [u, p, p2, n, c].forEach(x => setErr(x, "")); q("#bbl-e").textContent = ""; };
    const setMode = m => {
      mode = m; clearAll();
      q("#bbl-tin").setAttribute("aria-selected", String(m === "in")); q("#bbl-tup").setAttribute("aria-selected", String(m === "up"));
      q("#bbl-tabs").hidden = m === "rc"; q("#bbl-h").textContent = L(m === "rc" ? "rcTitle" : "localH");
      q("#bbl-up").hidden = m !== "up"; q("#bbl-p2w").hidden = m === "in"; q("#bbl-rcw").hidden = m !== "rc";
      q("#bbl-u-h").hidden = m !== "up"; q("#bbl-p-h").hidden = m === "in";
      q("#bbl-fg").hidden = m !== "in"; q("#bbl-bk").hidden = m !== "rc";
      q("#bbl-p-l").textContent = L(m === "rc" ? "rcNew" : "pw"); q("#bbl-p2-l").textContent = L(m === "rc" ? "rcNew2" : "pw2");
      p.setAttribute("autocomplete", m === "in" ? "current-password" : "new-password");
      go.textContent = goLabel();
      if (m === "up" && !n.value) { const nm = LS.get("esqName", ""); if (nm) n.placeholder = nm; }
    };
    setMode("in");
    q("#bbl-tin").onclick = () => setMode("in"); q("#bbl-tup").onclick = () => setMode("up");
    q("#bbl-fg").onclick = () => { setMode("rc"); (u.value ? c : u).focus(); }; q("#bbl-bk").onclick = () => { setMode("in"); u.focus(); };
    c.addEventListener("input", () => { const raw = c.value.toUpperCase().replace(/[^0-9A-Z]/g, "").slice(0, 10), v = raw.length > 5 ? raw.slice(0, 5) + "-" + raw.slice(5) : raw; if (v !== c.value) c.value = v; setErr(c, ""); });
    f.querySelectorAll("[data-eye]").forEach(b => b.onclick = () => {
      const show = b.getAttribute("aria-pressed") !== "true";
      f.querySelectorAll("[data-eye]").forEach(x => { const inp = q("#" + x.dataset.eye); if (inp) inp.type = show ? "text" : "password"; x.setAttribute("aria-pressed", String(show)); x.textContent = L(show ? "hide" : "show"); });
    });
    u.addEventListener("input", () => { const v = u.value.toLowerCase().replace(/\s/g, ""); if (v !== u.value) u.value = v; setErr(u, ""); });
    [p, p2, n].forEach(x => x.addEventListener("input", () => setErr(x, "")));
    u.addEventListener("blur", () => { if (mode === "up" && u.value && !userOkC(u.value)) setErr(u, L("e_user")); });
    p.addEventListener("blur", () => { if (mode !== "in" && p.value && !pwOkC(p.value)) setErr(p, L("e_pw")); });
    p2.addEventListener("blur", () => { if (mode !== "in" && p2.value && p2.value !== p.value) setErr(p2, L("e_pw2")); });
    let busy = false;
    f.addEventListener("submit", async e => {
      e.preventDefault(); if (busy) return; clearAll();
      const user = u.value.trim().toLowerCase(), pw = p.value, code = c.value.toUpperCase().replace(/[^0-9A-Z]/g, ""), m = mode;
      let bad = null;
      if (!user) { setErr(u, L("e_req")); bad = bad || u; }
      else if (m === "up" && !userOkC(user)) { setErr(u, L("e_user")); bad = bad || u; }
      if (m === "rc" && code.length !== 10) { setErr(c, code ? L("e_code") : L("e_req")); bad = bad || c; }
      if (!pw) { setErr(p, L("e_req")); bad = bad || p; }
      else if (m !== "in" && !pwOkC(pw)) { setErr(p, L("e_pw")); bad = bad || p; }
      else if (m !== "in" && pw.toLowerCase() === user) { setErr(p, L("e_pwUser")); bad = bad || p; }
      if (m !== "in" && pw && p2.value !== pw) { setErr(p2, L("e_pw2")); bad = bad || p2; }
      if (bad) { bad.focus(); return; }
      const ts = TS.token(); if (ts === "") { q("#bbl-e").textContent = L("e_bot"); return; }
      busy = true; go.disabled = true; go.textContent = L("checking"); f.setAttribute("aria-busy", "true");
      const ev = m === "up" ? "local_signup" : m === "rc" ? "local_recover" : "local_login";
      track(ev + "_started", { from: trigger || "menu" });
      try {
        const body = m === "up" ? { username: user, password: pw, nickname: n.value.trim() || undefined } : m === "rc" ? { username: user, code, next: pw } : { username: user, password: pw };
        if (ts) body.ts = ts;
        const j = await api(m === "up" ? "/auth/local/signup" : m === "rc" ? "/auth/local/recover" : "/auth/local/login", { method: "POST", body: JSON.stringify(body) });
        p.value = ""; p2.value = ""; c.value = "";
        sh.close();
        await refreshUser();
        if (m === "up" && j && Array.isArray(j.recoveryCodes)) await showRecoveryCodes(j.recoveryCodes, user);   // ต้องกดยืนยันว่าเก็บแล้วก่อน
        if (m === "rc") {
          toast(L("rcDone") + " · " + L("rcLeft").replace("{n}", j.left), 4200);
          if (j.left <= 2) await lowCodes(j.left);
        }
        if (A.state === "authenticated") afterRedirect(j && j.created ? "new" : "ok", "local");
        return;
      } catch (x) {
        const k = x && x.code;
        if (k === "username_taken") { setErr(u, L("e_taken")); u.focus(); }
        else if (k === "username_bad") { setErr(u, L("e_userBad")); u.focus(); }
        else if (k === "password_weak") { setErr(p, L("e_pw")); p.focus(); }
        else if (k === "bad_login") { q("#bbl-e").textContent = L("e_login"); p.value = ""; p.focus(); }
        else if (k === "bad_recover") { q("#bbl-e").textContent = L("e_rc"); c.focus(); }
        else if (k === "bot") q("#bbl-e").textContent = L("e_bot");
        else q("#bbl-e").textContent = L(k === "rate" ? "e_rate" : k === "off" ? "off" : k === "net" || k === "timeout" ? "e_net" : "e_any");
        track(ev + "_failed", { code: k });
      } finally { busy = false; TS.reset(); if (f.isConnected) { go.disabled = false; go.textContent = goLabel(); f.removeAttribute("aria-busy"); } }
    });
  }
  // แผ่นบันทึกรหัสกู้คืน: ปิดได้ทางเดียวคือติ๊ก "ฉันเก็บรหัสไว้แล้ว" แล้วกด "เสร็จ" · รหัสอยู่แค่ในหน้านี้ ไม่เก็บลงเครื่อง
  // Cloudflare Turnstile: เซิร์ฟเวอร์เปิดไว้ (/auth/ts ให้ site key) → แสดงกล่องยืนยันเหนือปุ่ม · ปิดอยู่ = ฟอร์มเหมือนเดิม
  let TSKEY;   // undefined = ยังไม่ได้ถาม · null = ปิด
  function tsScript() {
    return new Promise((ok, no) => {
      if (window.turnstile) return ok();
      let s = document.getElementById("bb-ts-js");
      if (!s) { s = document.createElement("script"); s.id = "bb-ts-js"; s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"; s.async = true; document.head.appendChild(s); }
      s.addEventListener("load", () => ok()); s.addEventListener("error", no);
    });
  }
  function tsWidget(before) {
    const st = { on: false, id: null }, box = document.createElement("div");
    box.className = "bbx-ts"; box.style.cssText = "display:flex;justify-content:center"; before.parentNode.insertBefore(box, before);
    (async () => {
      try {
        if (TSKEY === undefined) { const r = await fetch("/auth/ts", { cache: "no-store" }); TSKEY = (await r.json()).k || null; }
        if (!TSKEY || !box.isConnected) return;
        st.on = true; await tsScript(); if (!box.isConnected) return;
        st.id = window.turnstile.render(box, { sitekey: TSKEY, language: lang(), theme: "dark", size: "flexible" });
      } catch (e) { }
    })();
    return {
      token() { if (!st.on) return null; try { return st.id != null ? window.turnstile.getResponse(st.id) || "" : ""; } catch (e) { return ""; } },
      reset() { try { if (st.id != null) window.turnstile.reset(st.id); } catch (e) { } },
    };
  }
  function showRecoveryCodes(codes, username) {
    return new Promise(resolve => {
      const text = (lang() === "th" ? "รหัสกู้คืน Beepbloom" : "Beepbloom recovery codes") + " · @" + username + "\n" + new Date().toISOString().slice(0, 10) + "\n\n" + codes.map((x, i) => (i + 1) + ". " + x).join("\n") + "\n\n" + L("saveCodesS") + "\n";
      const sh = sheet(`<div class="bbx-top"><img src="${MASCOT("think")}" alt=""><div><h2>${esc(L("codesH"))}</h2><p>@${esc(username)}</p></div></div><p>${esc(L("saveCodesS"))}</p>
        <ol class="bbx-codes" aria-label="${esc(L("codesH"))}">${codes.map(x => `<li>${esc(x)}</li>`).join("")}</ol>
        <div class="bbx-row"><button class="bbx-btn" type="button" id="rc-copy">📋 ${esc(L("copy"))}</button><button class="bbx-btn" type="button" id="rc-dl">⬇️ ${esc(L("dl"))}</button></div>
        <label class="bbx-chk"><input type="checkbox" id="rc-ok"> ${esc(L("kept"))}</label>
        <button class="bbx-btn red" type="button" id="rc-done" disabled>${esc(L("done"))}</button>`, () => resolve(), { lock: true });
      const $ = s => sh.el.querySelector(s), ok = $("#rc-ok"), done = $("#rc-done");
      ok.onchange = () => { done.disabled = !ok.checked; };
      done.onclick = () => { if (ok.checked) sh.close(); };
      $("#rc-copy").onclick = async () => { try { await navigator.clipboard.writeText(text); $("#rc-copy").textContent = "✓ " + L("copied"); } catch (e) { toast(L("copyFail")); } };
      $("#rc-dl").onclick = () => {
        const a = document.createElement("a"), href = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
        a.href = href; a.download = "beepbloom-recovery-" + username + ".txt"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(href), 4000);
      };
      setTimeout(() => $("#rc-copy").focus(), 40);
    });
  }
  function lowCodes(n) {
    return new Promise(resolve => {
      const sh = sheet(`<div class="bbx-top"><img src="${MASCOT("think")}" alt=""><div><h2>${esc(L("rcLowH"))}</h2><p>${esc(L("rcLowS").replace("{n}", n))}</p></div></div><a class="bbx-btn red" href="/profile#recovery">${esc(L("rcLowGo"))}</a><button class="bbx-btn link" type="button" id="rl-x">${esc(L("later"))}</button>`, () => resolve());
      sh.el.querySelector("#rl-x").onclick = sh.close;
    });
  }
  // ---------- returning from Google ----------
  async function afterRedirect(kind, method) {
    if (kind === "cancel") return;
    if (kind === "fail" || kind === "rate") {
      track("google_login_failed", { kind });
      const sh = sheet(`<div class="bbx-top"><img src="${MASCOT("miss")}" alt=""><div><h2>${esc(L("failH"))}</h2><p>${esc(kind === "rate" ? L("rate") : L("failS"))}</p></div></div><button class="bbx-btn red" type="button" id="bbx-retry">${esc(L("retry"))}</button><button class="bbx-btn" type="button" id="bbx-guest">${esc(L("asGuest"))}</button>`);
      sh.el.querySelector("#bbx-retry").onclick = () => signInWithGoogle("retry"); sh.el.querySelector("#bbx-guest").onclick = sh.close; return;
    }
    if (kind === "off") { toast(L("off"), 3200); return; }
    if (kind !== "new" && kind !== "ok") return;
    track((method || "google") + "_login_success", { kind });
    if (A.state !== "authenticated") return;
    const s = localSummary(), hasCloud = (A.user.cloud || []).length > 0;
    const run = async () => {
      const stop = loading(L("loading")); const res = await syncGuestProgress({ indicate: false }); stop();
      if (!res) return;
      if (s.has) track("guest_progress_migrated");
      const m = localSummary();
      const sh = sheet(`<div class="bbx-top"><img src="${MASCOT("great")}" alt=""><div><h2>🌸 ${esc(L("doneH"))}</h2><p>${esc(L("doneS"))}</p></div></div>${statsHTML(m)}<button class="bbx-btn red" type="button" id="bbx-c">${esc(L("cont"))}</button>`);
      sh.el.querySelector("#bbx-c").onclick = sh.close;
    };
    if (!s.has) { await run(); return; }
    // มีความคืบหน้าในเครื่อง: ถามก่อนผูก (ถ้าบัญชีมีของเดิม แสดงเทียบให้เห็น)
    const sh = sheet(hasCloud
      ? `<div class="bbx-top"><img src="${MASCOT("think")}" alt=""><div><h2>${esc(L("syncH"))}</h2><p>${esc(L("syncS"))}</p></div></div><div class="bbx-cmp"><div><small>${esc(L("device"))}</small><b>${s.games}</b><small>${esc(L("cloudGames"))} · ${s.dailies} ${esc(L("dailies"))}</small></div><div><small>${esc(L("cloud"))}</small><b>${(A.user.cloudSummary || {}).games || (A.user.cloud || []).length}</b><small>${esc(L("cloudGames"))} · ${(A.user.cloudSummary || {}).dailies || 0} ${esc(L("dailies"))}</small></div></div><button class="bbx-btn red" type="button" id="bbx-m">${esc(L("merge"))}</button>`
      : `<div class="bbx-top"><img src="${MASCOT("voyage")}" alt=""><div><h2>${esc(L("migH"))}</h2><p>${esc(L("migS"))}</p></div></div>${statsHTML(s)}<button class="bbx-btn red" type="button" id="bbx-m">${esc(L("migGo"))}</button>`);
    sh.el.querySelector("#bbx-m").onclick = () => { sh.close(); run(); };
  }
  // ---------- game hooks ----------
  window.addEventListener("beepbloom:progress", e => {
    const d = e.detail || {};
    if (A.state === "authenticated") { syncGuestProgress({ indicate: !!d.finished }); return; }
    if (A.state !== "guest") return;
    const s = localSummary();
    const trig = d.achievement ? "achievement" : d.daily ? "daily" : s.lvl >= 3 ? "level" : d.finished ? "first_game" : null;
    if (trig) setTimeout(() => promptSave(trig), d.delay || 2600);
  });
  window.addEventListener("online", () => { const p = LS.get("bbSync", null); if (p && p.pending && A.state === "authenticated") syncGuestProgress({ indicate: true }); });
  window.BBAuth = { get state() { return A.state; }, get syncState() { return A.syncState || null; }, get enabled() { return A.enabled; }, get methods() { return { google: !!A.google, local: !!A.local }; }, get user() { return A.user; }, subscribe(f) { A.listeners.add(f); return () => A.listeners.delete(f); },
    signInWithGoogle, signOut, refreshUser, showRecoveryCodes, syncGuestProgress, mountChip, openMenu, promptSave, api };
  // ---------- boot ----------
  (async () => {
    const u = new URL(location.href), kind = u.searchParams.get("auth");
    if (kind) { u.searchParams.delete("auth"); history.replaceState(history.state, "", u.pathname + u.search + u.hash); }
    const slot = document.getElementById("acct"); if (slot) mountChip(slot);
    await refreshUser();
    if (kind) afterRedirect(kind);
    else if (A.state === "authenticated") { const p = LS.get("bbSync", null); if (!p || p.pending || Date.now() - p.at > 10 * 60e3) syncGuestProgress({ indicate: false }); }
  })();
})();
