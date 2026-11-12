# ตรวจหลัง deploy (เว็บจริงหรือ stg): header ความปลอดภัย · CSP ทุกหน้า HTML · ไฟล์ระบบไม่หลุด · API ป้องกันครบ
#   รัน: powershell -File tools\smoke.ps1 https://stg.beepbloom.pages.dev
param([string]$Base = "https://beepbloom.com")
$fail = 0
function Check($ok, $msg) { if ($ok) { "  ✅ $msg" } else { "  ❌ $msg"; $script:fail++ } }
function Head($u) { (curl.exe -s -o NUL -D - $u) -join "`n" }
"ตรวจ $Base"
foreach ($p in "/", "/games/desk-duel", "/games/thai-know-it-all", "/admin", "/privacy") {
  $h = Head "$Base$p"
  Check ($h -match "(?im)^content-security-policy: default-src") "CSP $p"
}
$h = Head "$Base/"
Check ($h -match "(?im)^strict-transport-security:") "HSTS"
Check ($h -match "(?im)^x-frame-options: DENY") "X-Frame-Options"
Check ($h -match "(?im)^x-content-type-options: nosniff") "nosniff"
foreach ($p in "/_worker.js", "/wrangler.toml", "/build.py", "/.git/config", "/README-DEPLOY.txt") {
  $c = curl.exe -s -o NUL -w "%{http_code}" "$Base$p"; Check ($c -eq "404") "$p ไม่หลุด ($c)"
}
$a = curl.exe -s "$Base/api/admin/stats"; Check ($a -match '"auth"') "API แอดมินต้องล็อกอิน"
$o = curl.exe -s -X POST -H "content-type: application/json" -d "{}" "$Base/api/save/create"; Check ($o -match '"origin"') "POST จากเว็บอื่นถูกปฏิเสธ"
$hh = Head "$Base/admin"; Check ($hh -match "(?im)^x-robots-tag: noindex") "หน้าแอดมิน noindex"
$t = curl.exe -s "$Base/auth/ts"; Check ($t -match '"k"') "Turnstile config (/auth/ts)"
$hl = curl.exe -s "$Base/api/health"; Check ($hl -match '"ok":true') "API health"
# ตัวกรองชื่อทำงาน (ไม่เขียนห้องลงฐานข้อมูล: ชื่อหยาบถูกปฏิเสธก่อนสร้างห้อง) · กันพังแบบ error 500 ที่ health ไม่เห็น
$bf = New-TemporaryFile; [IO.File]::WriteAllText($bf, '{"pid":"000000000000000000000000","host":"f.u.c.k","f":{"cat":-1}}'); $nb = curl.exe -s -X POST -H "content-type: application/json" -H "origin: $Base" --data-binary "@$bf" "$Base/api/tk/rooms"; Remove-Item $bf; Check ($nb -match '"name_bad"') "ตัวกรองชื่อ ($nb)"
if ($fail) { "❌ ไม่ผ่าน $fail ข้อ"; exit 1 } else { "✅ ผ่านทั้งหมด" }
