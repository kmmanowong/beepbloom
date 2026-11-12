# สำรองฐานข้อมูล D1 (beepbloom-rooms) ของเว็บจริงเป็นไฟล์ .sql
#   ที่เก็บ: F:\Beepbloom\backups (นอกโฟลเดอร์ที่ deploy · ไฟล์มีข้อมูลผู้ใช้ ห้ามแชร์/อัปโหลด) · เก็บล่าสุด 12 ไฟล์
#   รัน: powershell -File tools\backup_d1.ps1
#   หมายเหตุ: ระหว่าง export ฐานข้อมูลอาจตอบช้าลงไม่กี่วินาที (ไฟล์ตอนนี้ ~2 MB)
#
# กู้คืน (ถ้าข้อมูลเสียหาย):
#   1) ย้อนเวลา (Time Travel, ย้อนได้ 30 วัน ไม่ต้องมีไฟล์สำรอง):
#        npx wrangler d1 time-travel info beepbloom-rooms
#        npx wrangler d1 time-travel restore beepbloom-rooms --timestamp=2026-11-06T10:00:00+07:00
#   2) จากไฟล์สำรอง (ทับข้อมูลปัจจุบัน ใช้เมื่อย้อนเวลาไม่ได้):
#        npx wrangler d1 execute beepbloom-rooms --remote --file=F:\Beepbloom\backups\<ไฟล์>.sql
param([string]$Out = "F:\Beepbloom\backups", [int]$Keep = 12)
$ErrorActionPreference = "Stop"
New-Item -ItemType Directory -Force $Out | Out-Null
$f = Join-Path $Out ("d1-beepbloom-rooms-" + (Get-Date -Format "yyyyMMdd-HHmm") + ".sql")
Push-Location $env:TEMP   # รันนอกโฟลเดอร์โปรเจกต์: F:\Beepbloom\wrangler.jsonc เป็นแม่แบบ (database_id ยังไม่ใส่) wrangler จะหยิบไปใช้ผิด
try { npx wrangler d1 export beepbloom-rooms --remote --output $f } finally { Pop-Location }
if (-not (Test-Path $f) -or (Get-Item $f).Length -lt 1000) { throw "export ไม่สำเร็จ: $f" }
"สำรองแล้ว: $f ($([math]::Round((Get-Item $f).Length / 1KB)) KB)"
Get-ChildItem $Out -Filter "d1-beepbloom-rooms-*.sql" | Sort-Object Name -Descending | Select-Object -Skip $Keep | Remove-Item -Confirm:$false
