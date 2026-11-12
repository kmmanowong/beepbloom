"""ไพ่สีป่วน (COLOR CHAOS) · ภาพจากผู้ใช้ (pr/games/cc/art-src) → pr/games/cc/art/*.webp + ปก assets/covers/colorchaos-*.webp + og
รัน: python pr/games/cc/tools/cc_art.py
- การ์ด (กรอบสี 4 ใบ · หลังไพ่ · สายรุ้ง · สายรุ้ง +4): ตัดขอบโปร่งใส → 400×560 (5:7) · เลข/+4 ใส่ด้วย CSS ทีหลัง
- ภาพไพ่พิเศษ (ข้าม · กลับทิศ · +2): ลบเงาจาง ๆ รอบภาพ → ตัดชิด → กว้าง/สูงไม่เกิน 360
- ปก: ใส่ชื่อเกมฝั่งซ้ายด้วย Chrome headless (ฟอนต์เว็บ Mitr/Fredoka · PIL วางสระ/วรรณยุกต์ไทยไม่ถูก) แล้วส่งต่อ tools/make_cover.py"""
import os, subprocess, sys, tempfile, pathlib
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); GD = os.path.dirname(HERE); ROOT = os.path.abspath(os.path.join(GD, "..", "..", ".."))
SRC, OUT = os.path.join(GD, "art-src"), os.path.join(GD, "art"); os.makedirs(OUT, exist_ok=True)
def bbox(im, th):
    a = im.getchannel("A").point(lambda v: 255 if v > th else 0); return a.getbbox()
def card(src, dst):
    im = Image.open(os.path.join(SRC, src)).convert("RGBA")
    im.putalpha(im.getchannel("A").point(lambda v: 0 if v < 12 else v))
    im = im.crop(bbox(im, 40)).resize((400, 560), Image.LANCZOS)
    im.save(os.path.join(OUT, dst), "WEBP", quality=86, method=6); print(dst, os.path.getsize(os.path.join(OUT, dst)))
def act(src, dst):
    im = Image.open(os.path.join(SRC, src)).convert("RGBA")
    im.putalpha(im.getchannel("A").point(lambda v: 0 if v < 40 else v))   # เงาจาง ๆ ของพื้นขาวรอบภาพ
    im = im.crop(bbox(im, 40)); im.thumbnail((360, 360), Image.LANCZOS)
    im.save(os.path.join(OUT, dst), "WEBP", quality=88, method=6); print(dst, im.size, os.path.getsize(os.path.join(OUT, dst)))
for i, n in enumerate(("lime", "sky", "grape", "peach")): card(f"frame-{n}.webp", f"frame-{i}.webp")
for n in ("back", "wild", "wild4"): card(n + ".webp", n + ".webp")
for n in ("skip", "rev", "d2"): act(f"act-{n}.webp", f"act-{n}.webp")

# ---- ปก: ถ้ามี art-src/cover-final.webp (ผู้ใช้ทำชื่อเกมมาในภาพแล้ว) ใช้ตรง ๆ · ไม่งั้นใส่ชื่อเกมบน cover.webp ----
FINAL = os.path.join(SRC, "cover-final.webp")
if os.path.exists(FINAL):
    subprocess.run([sys.executable, os.path.join(ROOT, "tools", "make_cover.py"), os.path.relpath(FINAL, ROOT), "colorchaos", "colorchaos"], check=True); sys.exit(0)
CHROME = next(p for p in (r"C:\Program Files\Google\Chrome\Application\chrome.exe", r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe") if os.path.exists(p))
F = lambda f: pathlib.Path(ROOT, "gl", "fonts", f).as_uri()
bg = Image.open(os.path.join(SRC, "cover.webp")).convert("RGB"); W, H = bg.size
page = f"""<!doctype html><meta charset="utf-8"><style>
@font-face{{font-family:Mitr;src:url({F("mitr-600.woff")})}}@font-face{{font-family:Fredoka;src:url({F("fredoka-700.woff")})}}
html,body{{margin:0;width:{W}px;height:{H}px;overflow:hidden;background:#05071f url({pathlib.Path(SRC, "cover.webp").as_uri()}) center/cover}}
.t{{position:absolute;left:{round(W*.055)}px;top:50%;transform:translateY(-52%);display:flex;flex-direction:column;align-items:flex-start;gap:{round(H*.018)}px}}
.b{{font:700 {round(H*.04)}px Fredoka;letter-spacing:.14em;color:#07080F;background:#D4FF2E;padding:.2em .7em .15em;border-radius:999px}}
.th{{font:600 {round(H*.15)}px/1.25 Mitr;color:#fff;-webkit-text-stroke:{round(H*.012)}px #1b1f5c;paint-order:stroke fill;text-shadow:0 {round(H*.012)}px 0 #1b1f5c,0 0 {round(H*.05)}px rgba(139,92,246,.7)}}
.en{{font:700 {round(H*.095)}px/1 Fredoka;letter-spacing:.02em;-webkit-text-stroke:{round(H*.009)}px #10133d;paint-order:stroke fill;text-shadow:0 {round(H*.01)}px 0 #10133d}}
.en i{{font-style:normal}}.a{{color:#C6F432}}.c{{color:#2E9BFF}}.d{{color:#A77BFF}}.e{{color:#FF7A4D}}
</style><div class="t"><span class="b">BEEPBLOOM</span><span class="th">ไพ่สีป่วน</span>
<span class="en">{"".join(f'<i class="{"acde"[k % 4]}">{ch}</i>' if ch != " " else " " for k, ch in enumerate("COLOR CHAOS"))}</span></div>"""
tmp = tempfile.mkdtemp(); hp = os.path.join(tmp, "cover.html"); png = os.path.join(tmp, "cover.png")
open(hp, "w", encoding="utf8").write(page)
subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files", f"--window-size={W},{H}", "--virtual-time-budget=3000", f"--screenshot={png}", pathlib.Path(hp).as_uri()], check=True, capture_output=True)
cov = os.path.join(GD, "cover", "colorchaos-cover-src.webp"); os.makedirs(os.path.dirname(cov), exist_ok=True)
Image.open(png).convert("RGB").crop((0, 0, W, H)).save(cov, "WEBP", quality=92, method=6); print("cover src", cov)
subprocess.run([sys.executable, os.path.join(ROOT, "tools", "make_cover.py"), os.path.relpath(cov, ROOT), "colorchaos", "colorchaos"], check=True)
