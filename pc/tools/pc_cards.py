"""วาดไพ่ทั้งสำรับ (52 ใบ + หลังไพ่) จากภาพใน pc/art (รัน pc_art.py ก่อน)
→ pc/art/cards/<แต้ม><ดอก>.webp เช่น AH, 10S, KC · back.webp · และแผ่นรวม pc/art/deck-sheet.png
แต้ม A 2–10 J Q K · ดอก H ♥ D ♦ C ♣ S ♠ · ขอบไพ่ม่วงเข้ม · ตัวเลขฟอนต์ Fredoka
รัน: python pc/tools/pc_cards.py"""
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
ART, OUT = os.path.join(ROOT, "pc", "art"), os.path.join(ROOT, "pc", "art", "cards")
os.makedirs(OUT, exist_ok=True)
S = 2                                   # วาดใหญ่ 2 เท่าแล้วย่อ ให้ขอบเนียน
W, H, R = 400 * S, 560 * S, 34 * S      # ขนาดไพ่จริง 400×560 (5:7)
FRAME, CREAM, LINE = (38, 20, 66), (255, 250, 240), (226, 214, 242)   # ขอบม่วงเข้ม · พื้นครีม · เส้นในจาง ๆ
BORDER = 16 * S
INK = {"H": (214, 54, 95), "D": (214, 54, 95), "C": (38, 20, 66), "S": (38, 20, 66)}
TINT = {"H": (255, 228, 236), "D": (255, 240, 214), "C": (238, 230, 255), "S": (226, 232, 255)}
RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"]
FACE = {"J": "jack", "Q": "queen", "K": "king"}
FONT = ImageFont.truetype(os.path.join(ROOT, "gl", "fonts", "fredoka-700.woff"), 54 * S)
RIM = (92, 62, 140)   # เส้นขอบนอกบาง ๆ ให้ขอบเข้มยังเห็นบนพื้นมืด
SUIT = {k: Image.open(os.path.join(ART, f"suit-{k.lower()}.webp")).convert("RGBA") for k in "HDCS"}

def fit(im, h):   # ย่อให้สูง h (คงสัดส่วน)
    return im.resize((max(1, round(im.width * h / im.height)), h), Image.LANCZOS)

def blank():
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, W - 1, H - 1), R, fill=FRAME, outline=RIM, width=3 * S)
    d.rounded_rectangle((BORDER, BORDER, W - 1 - BORDER, H - 1 - BORDER), R - BORDER // 2, fill=CREAM)
    d.rounded_rectangle((BORDER + 7 * S, BORDER + 7 * S, W - 1 - BORDER - 7 * S, H - 1 - BORDER - 7 * S), R - BORDER, outline=LINE, width=2 * S)
    return im

def index(rank, suit):   # มุมไพ่: แต้ม + ดอกเล็ก (มุมล่างขวาหมุนกลับหัว)
    t = Image.new("RGBA", (80 * S, 120 * S), (0, 0, 0, 0)); d = ImageDraw.Draw(t)
    d.text((40 * S, 2 * S), rank, font=FONT, fill=INK[suit], anchor="mt")
    s = fit(SUIT[suit], 34 * S); t.alpha_composite(s, ((80 * S - s.width) // 2, 64 * S))
    return t

def corners(im, rank, suit):
    t = index(rank, suit); x, y = BORDER + 6 * S, BORDER + 10 * S
    im.alpha_composite(t, (x - (6 * S if rank == "10" else 0), y))
    im.alpha_composite(t.rotate(180), (W - x - t.width + (6 * S if rank == "10" else 0), H - y - t.height))

# ตำแหน่งดอกไพ่ 2–10 (สัดส่วนของพื้นที่กลางไพ่) แบบไพ่มาตรฐาน · ไม่กลับหัวดอก (ใบไม้ต้นอ่อนอยู่ด้านบนเสมอ)
L, M, Rr = 0.34, 0.5, 0.66   # คอลัมน์ดอกเว้นที่ให้มุมไพ่
PIPS = {2: [(M, 0), (M, 1)], 3: [(M, 0), (M, .5), (M, 1)], 4: [(L, 0), (Rr, 0), (L, 1), (Rr, 1)],
        5: [(L, 0), (Rr, 0), (M, .5), (L, 1), (Rr, 1)], 6: [(L, 0), (Rr, 0), (L, .5), (Rr, .5), (L, 1), (Rr, 1)],
        7: [(L, 0), (Rr, 0), (M, .25), (L, .5), (Rr, .5), (L, 1), (Rr, 1)],
        8: [(L, 0), (Rr, 0), (M, .25), (L, .5), (Rr, .5), (M, .75), (L, 1), (Rr, 1)],
        9: [(L, 0), (Rr, 0), (L, 1 / 3), (Rr, 1 / 3), (M, .5), (L, 2 / 3), (Rr, 2 / 3), (L, 1), (Rr, 1)],
        10: [(L, 0), (Rr, 0), (M, 1 / 6), (L, 1 / 3), (Rr, 1 / 3), (L, 2 / 3), (Rr, 2 / 3), (M, 5 / 6), (L, 1), (Rr, 1)]}

def pips(im, n, suit):
    y0, y1 = 0.17, 0.83; ph = (80 if n <= 6 else 70 if n <= 8 else 60) * S; s = fit(SUIT[suit], ph)
    for (fx, fy) in PIPS[n]:
        cx, cy = round(W * fx), round(H * (y0 + (y1 - y0) * fy))
        im.alpha_composite(s, (cx - s.width // 2, cy - s.height // 2))

def glow(im, col, rad):   # แสงนุ่มหลังภาพกลางไพ่
    m = Image.new("L", (W, H), 0); ImageDraw.Draw(m).ellipse((W // 2 - rad, H // 2 - rad, W // 2 + rad, H // 2 + rad), fill=230)
    m = m.filter(ImageFilter.GaussianBlur(rad // 3)); a = im.getchannel("A"); im.paste(Image.new("RGBA", (W, H), col + (255,)), (0, 0), m); im.putalpha(a)   # สีล้วนผสมด้วยมาสก์เบลอ (ไม่หมองเทา)

def ace(im, suit):
    glow(im, TINT[suit], 150 * S); s = fit(SUIT[suit], 230 * S); im.alpha_composite(s, ((W - s.width) // 2, (H - s.height) // 2))

def face(im, rank, suit):
    d = ImageDraw.Draw(im); x0, y0, x1, y1 = 74 * S, 78 * S, W - 74 * S, H - 78 * S
    d.rounded_rectangle((x0, y0, x1, y1), 26 * S, fill=TINT[suit], outline=INK[suit] + (90,), width=3 * S)
    c = Image.open(os.path.join(ART, FACE[rank] + ".webp")).convert("RGBA")
    k = min((x1 - x0 - 12 * S) / c.width, (y1 - y0 - 62 * S) / c.height); c = c.resize((round(c.width * k), round(c.height * k)), Image.LANCZOS)
    im.alpha_composite(c, ((W - c.width) // 2, y0 + 10 * S))
    s = fit(SUIT[suit], 44 * S); im.alpha_composite(s, ((W - s.width) // 2, y1 - s.height - 12 * S))

def card(rank, suit):
    im = blank()
    if rank == "A": ace(im, suit)
    elif rank in FACE: face(im, rank, suit)
    else: pips(im, int(rank), suit)
    corners(im, rank, suit); return im.resize((W // S, H // S), Image.LANCZOS)

def back():   # หลังไพ่: ลายตรงกลางจากภาพ Figma (ส่วนในกรอบ) ใส่ในขอบม่วงเข้มแบบเดียวกับหน้าไพ่
    src = Image.open(os.path.join(ART, "card-back.webp")).convert("RGBA"); sw, sh = src.size
    inner = src.crop((round(sw * .135), round(sh * .1), round(sw * .865), round(sh * .9)))
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im); d.rounded_rectangle((0, 0, W - 1, H - 1), R, fill=FRAME, outline=RIM, width=3 * S)
    b = BORDER + 4 * S; pw, ph = W - 2 * b, H - 2 * b; inner = inner.resize((pw, ph), Image.LANCZOS)
    m = Image.new("L", (pw, ph), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, pw - 1, ph - 1), R - b // 2, fill=255)
    im.paste(inner, (b, b), m)
    d.rounded_rectangle((b, b, W - 1 - b, H - 1 - b), R - b // 2, outline=(255, 210, 63), width=4 * S)
    return im.resize((W // S, H // S), Image.LANCZOS)

cards = {}
for s in "HDCS":
    for r in RANKS:
        cards[r + s] = c = card(r, s); c.save(os.path.join(OUT, f"{r}{s}.webp"), "WEBP", quality=86, method=6)
bk = back(); bk.save(os.path.join(OUT, "back.webp"), "WEBP", quality=86, method=6)
tot = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
print("cards", len(cards), "+ back · total", tot, "bytes")

# แผ่นรวมทั้งสำรับ (13 คอลัมน์ × 4 แถว + หลังไพ่)
tw, th, g = 120, 168, 10
sheet = Image.new("RGB", (13 * (tw + g) + g, 5 * (th + g) + g), (236, 232, 246))
for j, s in enumerate("HDCS"):
    for i, r in enumerate(RANKS):
        sheet.paste(t := cards[r + s].resize((tw, th), Image.LANCZOS), (g + i * (tw + g), g + j * (th + g)), t)
t = bk.resize((tw, th), Image.LANCZOS); sheet.paste(t, (g, g + 4 * (th + g)), t)
sheet.save(os.path.join(ART, "deck-sheet.png")); print("sheet ok")
