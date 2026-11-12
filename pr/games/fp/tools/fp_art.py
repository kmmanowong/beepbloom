"""ประทัดป่วน (FIRECRACKER PANIC) · ภาพจากผู้ใช้ (pr/games/fp/art-src/<ธีม>) → pr/games/fp/art/<ธีม>-*.webp + ปก assets/covers/firecracker-*.webp + og
ธีมการ์ด: sk = สงกรานต์ (ค่าเริ่มต้น · ปกหลักของเกม) · wat = งานวัด
รัน: python pr/games/fp/tools/fp_art.py   (นำเข้าภาพใหม่: python pr/games/fp/tools/fp_art.py <ธีม> "<โฟลเดอร์ png>")
- การ์ด t0..t12 + หลังการ์ด: ภาพเต็มใบ 756×1056 → 400×560 (5:7) · ชื่อการ์ดใส่ด้วย CSS ทับแถบล่าง
- ปก: ชื่อเกมอยู่ในภาพแล้ว (art-src/sk/cover.webp) → tools/make_cover.py"""
import os, subprocess, sys, glob
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); GD = os.path.dirname(HERE); ROOT = os.path.abspath(os.path.join(GD, "..", "..", ".."))
SRC, OUT = os.path.join(GD, "art-src"), os.path.join(GD, "art"); os.makedirs(OUT, exist_ok=True)
NAMES = ["firecracker", "bucket", "noway", "peek", "dodge", "passiton", "shuffle", "please", "meatball", "popcorn", "cottoncandy", "chicken", "icecream"]
THEMES = ["sk", "wat"]
# นำเข้า: png จากโฟลเดอร์ที่ผู้ใช้ส่งมา → art-src/<ธีม>/*.webp (คุณภาพสูง เก็บเป็นต้นฉบับ) · png อื่นที่ไม่ใช่การ์ด = ปกของธีมนั้น
if len(sys.argv) > 2:
    th, D = sys.argv[1], sys.argv[2]; assert th in THEMES, th
    S = os.path.join(SRC, th); os.makedirs(S, exist_ok=True)
    for f in [f"t{i}-{n}.png" for i, n in enumerate(NAMES)] + ["back.png"]:
        Image.open(os.path.join(D, f)).convert("RGB").save(os.path.join(S, f[:-4] + ".webp"), "WEBP", quality=95, method=6)
    cov = [f for f in glob.glob(os.path.join(D, "*.png")) if not os.path.basename(f).startswith(("t", "back"))]
    if cov: Image.open(cov[0]).convert("RGB").save(os.path.join(S, "cover.webp"), "WEBP", quality=95, method=6)
def card(th, src, dst):
    im = Image.open(os.path.join(SRC, th, src)).convert("RGB").resize((400, 560), Image.LANCZOS)
    im.save(os.path.join(OUT, dst), "WEBP", quality=84, method=6); print(dst, os.path.getsize(os.path.join(OUT, dst)))
for th in THEMES:
    for i, n in enumerate(NAMES): card(th, f"t{i}-{n}.webp", f"{th}-t{i}.webp")
    card(th, "back.webp", f"{th}-back.webp")
subprocess.run([sys.executable, os.path.join(ROOT, "tools", "make_cover.py"), os.path.relpath(os.path.join(SRC, "sk", "cover.webp"), ROOT), "firecracker", "firecracker"], check=True)
