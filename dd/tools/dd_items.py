# ภาพของบนโต๊ะ (DESK DUEL) → dd/art/items/<ชื่อ>.webp  +  พื้นโต๊ะ dd/art/desk-wide.webp (จอใหญ่) · desk-wood.webp (มือถือ)
# ชุดปัจจุบัน (4 พ.ย. 2569): แผ่นรวมพื้นโปร่งใสจากผู้ใช้ 6 แผ่น แผ่นละ 10 ชิ้น (ตาราง 5×2) เก็บที่ dd/art/src/sheets/sheet<1–6>.webp
#   ตัดตามช่องตาราง (ชิ้นที่มีส่วนแยกกัน เช่น ฝาแฟลชไดรฟ์ ไม่หลุดเป็นคนละชิ้น) → ครอปชิดภาพ → ย่อด้านยาวสุด 200px
#   โต๊ะ: dd/art/src/desk-wide-src.webp (16:9 โต๊ะบนพื้นเทา) · dd/art/src/desk-wood-src.webp (ลายไม้)
# (ชุดก่อนหน้า set1–set3 แบบภาพเดี่ยวเก็บไว้ที่ dd/art/src/set1..3 · ไม่ใช้แล้ว)
# รัน: python dd/tools/dd_items.py
import os
import numpy as np
from PIL import Image
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(HERE, "..", "art")
OUT = os.path.join(D, "items"); os.makedirs(OUT, exist_ok=True)
SHEETS = {   # เรียงซ้าย→ขวา บน→ล่าง
    1: ["pen-holder", "ballpoint-pen", "highlighter", "marker", "pencil", "sharpener", "eraser", "ruler", "scissors", "stapler"],
    2: ["hard-drive", "usb-drive", "power-strip", "smartphone", "tablet", "speaker", "charger", "desk-lamp", "digital-clock", "shredder"],
    3: ["laptop", "monitor", "keyboard", "mouse", "webcam", "headphones", "desk-phone", "calculator", "printer", "scanner"],
    4: ["wall-clock", "whiteboard", "cork-board", "office-chair", "filing-cabinet", "cardboard-box", "id-badge", "leather-pouch", "backpack", "umbrella"],
    5: ["coffee-mug", "water-bottle", "succulent", "snake-plant", "tissue-box", "hand-sanitizer", "wastebasket", "letter-tray", "desk-organizer", "desk-calendar"],
    6: ["tape-dispenser", "paper-clips", "binder-clips", "push-pins", "sticky-notes", "notebook", "clipboard", "file-folder", "binder", "correction-tape"],
}
COLS, ROWS = 5, 2
n = 0
for s, names in SHEETS.items():
    im = Image.open(os.path.join(D, "src", "sheets", f"sheet{s}.webp")).convert("RGBA"); W, H = im.size
    for k, name in enumerate(names):
        c, r = k % COLS, k // COLS
        cell = im.crop((round(c * W / COLS), round(r * H / ROWS), round((c + 1) * W / COLS), round((r + 1) * H / ROWS)))
        # ตัดเศษของชิ้นข้าง ๆ ที่ล้นเข้ามาในช่อง: เก็บเฉพาะก้อนภาพที่ใหญ่ ≥ 4% ของก้อนใหญ่สุด (ชิ้นที่มีหลายส่วน เช่น ฝาแฟลชไดรฟ์ หมุดปัก ยังอยู่ครบ)
        a = np.array(cell.getchannel("A")); lab, nl = ndimage.label(a > 16)
        if not nl: raise SystemExit(f"แผ่น {s} ช่อง {k + 1} ({name}) ว่าง")
        sizes = ndimage.sum(np.ones_like(a), lab, range(1, nl + 1)); keep = [i + 1 for i, z in enumerate(sizes) if z >= 0.04 * sizes.max()]
        arr = np.array(cell); arr[~np.isin(lab, keep) & (a > 0)] = 0
        cell = Image.fromarray(arr, "RGBA"); bb = cell.getchannel("A").point(lambda v: 255 if v > 16 else 0).getbbox()
        it = cell.crop(bb); it.thumbnail((200, 200), Image.LANCZOS)
        it.save(os.path.join(OUT, name + ".webp"), "WEBP", quality=90, method=6); n += 1
print("ภาพของบนโต๊ะ", n, "ชิ้น →", OUT)
wide = Image.open(os.path.join(D, "src", "desk-wide-src.webp")).convert("RGB").resize((1376, 768), Image.LANCZOS)
wide.save(os.path.join(D, "desk-wide.webp"), "WEBP", quality=88, method=6)
wood = Image.open(os.path.join(D, "src", "desk-wood-src.webp")).convert("RGB"); wood.thumbnail((1024, 1024), Image.LANCZOS)
wood.save(os.path.join(D, "desk-wood.webp"), "WEBP", quality=85, method=6)
print("โต๊ะ: desk-wide", wide.size, "· desk-wood", wood.size)
