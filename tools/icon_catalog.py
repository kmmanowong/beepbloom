"""แคตตาล็อกไอคอน Beepbloom (ใช้ส่งงานออกแบบใหม่) → assets/icons/_catalog/
- icons-<กลุ่ม>.png : แผ่นรวมไอคอน + ชื่อไฟล์ใต้รูป
- icon-list.csv     : ชื่อไฟล์, กลุ่ม, อีโมจิที่ไอคอนนี้ใช้แทน (จาก bb_icons.js)
รัน: python tools/icon_catalog.py"""
import os, re, csv, json
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
IC = os.path.join(ROOT, "assets", "icons"); OUT = os.path.join(IC, "_catalog"); os.makedirs(OUT, exist_ok=True)
src = open(os.path.join(ROOT, "bb_icons.js"), encoding="utf8").read()
emo = {}
for var in ("M", "AV"):
    m = re.search(r"var " + var + r"=\{([\s\S]*?)\}[;,]", src)
    for e, n in re.findall(r'"([^"]+)":"([a-z0-9-]+)"', m.group(1) if m else ""):
        emo.setdefault(n, []).append(e)
names = sorted(f[:-5] for f in os.listdir(IC) if f.endswith(".webp") and not f.endswith("-64.webp"))

# ไอคอนหลัก: ใช้ทั้งเว็บ (เมนู ปุ่ม สถานะ รางวัล บัญชี) · ที่เหลือ = ไอคอนเฉพาะเกม/เนื้อหา
CORE = """home gamepad trophy chart calendar timer star fire coin medal gold silver bronze crown check cross question info warning
bell gear search share link download import savemove key lock unlock person friends mascot sound mute play pause retry undo skip
fast-forward stop-button left right arrow-up arrow-down equals heart heart2 chat memo write clipboard report flag party idea bulb
globe phone-play big-screen signal door eye eyes no-peek secret spoiler target bolt perfect grade-a gradcap book letters speak
listen mic headphones note clapper palette think thumbs-up raise-hand wave-hand tap point smiley so-close sprout bloom""".split()
def group(n):
    if n.startswith("av-"): return "avatar"
    if n.startswith("num-"): return "number"
    if n.startswith("cup"): return "cup"
    if n.startswith("key-"): return "course-tile"
    return "core" if n in CORE else "game"
TITLE = {"core": "Core UI icons (site-wide)", "game": "Game & content icons", "avatar": "Player avatars", "number": "Number tiles 1-20", "cup": "Party cups (ROUND PAW PARTY)", "course-tile": "Course letter tiles"}
groups = {}
for n in names: groups.setdefault(group(n), []).append(n)
order = ["core", "game", "avatar", "number", "cup", "course-tile"]
if "num-1" in groups.get("number", []):
    groups["number"].sort(key=lambda s: int(s.split("-")[1]))

try: font = ImageFont.truetype("C:/Windows/Fonts/segoeui.ttf", 13); fh = ImageFont.truetype("C:/Windows/Fonts/segoeuib.ttf", 22)
except Exception: font = fh = ImageFont.load_default()
CELL, COLS, PAD = 132, 10, 24
for g in order:
    L = groups.get(g, [])
    if not L: continue
    rows = (len(L) + COLS - 1) // COLS
    sheet = Image.new("RGB", (PAD * 2 + COLS * CELL, PAD * 2 + 44 + rows * CELL), (17, 19, 31))
    d = ImageDraw.Draw(sheet); d.text((PAD, PAD), f"{TITLE[g]} · {len(L)}", fill=(212, 255, 46), font=fh)
    for i, n in enumerate(L):
        x, y = PAD + (i % COLS) * CELL, PAD + 44 + (i // COLS) * CELL
        d.rounded_rectangle((x + 4, y + 4, x + CELL - 4, y + CELL - 4), 14, fill=(24, 27, 44))
        im = Image.open(os.path.join(IC, n + ".webp")).convert("RGBA"); im.thumbnail((84, 84))
        sheet.paste(im, (x + (CELL - im.width) // 2, y + 10 + (84 - im.height) // 2), im)
        t = n if len(n) <= 18 else n[:17] + "…"; tw = d.textlength(t, font=font)
        d.text((x + (CELL - tw) / 2, y + CELL - 30), t, fill=(222, 224, 240), font=font)
    p = os.path.join(OUT, f"icons-{g}.png"); sheet.save(p, optimize=True); print(p, len(L))
with open(os.path.join(OUT, "icon-list.csv"), "w", encoding="utf-8-sig", newline="") as f:
    w = csv.writer(f); w.writerow(["file", "group", "replaces emoji", "spec"])
    for g in order:
        for n in groups.get(g, []): w.writerow([n + ".webp", g, " ".join(emo.get(n, [])), "96x96 + 64x64 webp, transparent"])
print("total", len(names), {g: len(groups.get(g, [])) for g in order})
