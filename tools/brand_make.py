"""สร้างไฟล์แบรนด์ Beepbloom ทั้งชุดจากภาพต้นฉบับ (ชุด 6 พ.ย. 2569: มาสคอตดาวสีมุก · พื้นดำ เขียวมะนาว น้ำเงิน ม่วงลาเวนเดอร์)
ต้นฉบับ (assets/brand): star-src.webp (ไอคอนสี่เหลี่ยม) · star-cut.png (ดาวตัดพื้น จาก tools/brand_star.py)
                      og-src-th.webp (ปกแชร์ภาษาไทย) · og-src-en.webp (ปกแชร์ LANGUAGES · QUIZZES · GAMES)
ผลลัพธ์: assets/brand/uris.json (โลโก้ฝังในหน้า) · mark-512/1024.png · assets/favicon.png · apple-touch-icon.png · icon-192/512.png ·
        icon-maskable-512.png · mascot-320/480.webp · og-hub.jpg · og-hub-en.jpg · og-image.jpg
ชุดเก่าสำรองไว้ที่ assets/brand/old-2026-11-06/
รัน: python tools/brand_star.py && python tools/brand_make.py"""
import os, io, json, base64
from PIL import Image

A = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets"); B = os.path.join(A, "brand")
BG = (7, 8, 15)   # --bg-primary #07080F
star = Image.open(os.path.join(B, "star-cut.png")).convert("RGBA")
tile = Image.open(os.path.join(B, "star-src.webp")).convert("RGB")


def fit(img, size, pad=0.0, bg=None):
    """วางภาพกลางสี่เหลี่ยม size×size (เว้นขอบ pad สัดส่วน)"""
    s = int(size * (1 - 2 * pad)); im = img.copy(); im.thumbnail((s, s), Image.LANCZOS)
    c = Image.new("RGBA", (size, size), bg + (255,) if bg else (0, 0, 0, 0))
    c.alpha_composite(im, ((size - im.width) // 2, (size - im.height) // 2)); return c


def uri(img, fmt):
    b = io.BytesIO(); img.save(b, fmt, **({"quality": 90, "method": 6} if fmt == "WEBP" else {"optimize": True}))
    return f"data:image/{fmt.lower()};base64," + base64.b64encode(b.getvalue()).decode()


def cover(img, w, h):
    """ย่อให้เต็มกรอบ w×h แล้วตัดส่วนเกินตรงกลาง"""
    k = max(w / img.width, h / img.height); im = img.resize((round(img.width * k), round(img.height * k)), Image.LANCZOS)
    x, y = (im.width - w) // 2, (im.height - h) // 2; return im.crop((x, y, x + w, y + h))


# โลโก้ในหน้าเว็บ (ดาวตัดพื้น) · favicon
uris = {"mark96": uri(fit(star, 96, .02), "WEBP"), "mark192": uri(fit(star, 192, .02), "WEBP"), "logo320": uri(fit(star, 320, .02), "WEBP"),
        "fav32": uri(fit(star, 32), "PNG"), "fav64": uri(fit(star, 64), "PNG")}
json.dump(uris, open(os.path.join(B, "uris.json"), "w", encoding="utf8"))
fit(star, 512, .03).save(os.path.join(B, "mark-512.png"), optimize=True); fit(star, 1024, .03).save(os.path.join(B, "mark-1024.png"), optimize=True)
fit(star, 64).save(os.path.join(A, "favicon.png"), optimize=True)
# ไอคอนแอป (iOS/Android ไม่รองรับพื้นโปร่ง): ใช้ภาพสี่เหลี่ยมที่มีพื้นหลังแบรนด์
for name, s in (("apple-touch-icon.png", 180), ("icon-192.png", 192), ("icon-512.png", 512)):
    tile.resize((s, s), Image.LANCZOS).save(os.path.join(A, name), optimize=True)
# maskable: Android ตัดเป็นวงกลม/รูปทรงต่าง ๆ → ดาวต้องอยู่ในวงปลอดภัย 80% กลางภาพ
fit(star, 512, .2, BG).convert("RGB").save(os.path.join(A, "icon-maskable-512.png"), optimize=True)
for s in (320, 480):
    fit(star, s, .02).save(os.path.join(A, f"mascot-{s}.webp"), "WEBP", quality=88, method=6)
# ภาพแชร์หน้าแรก 1200×630
cover(Image.open(os.path.join(B, "og-src-th.webp")).convert("RGB"), 1200, 630).save(os.path.join(A, "og-hub.jpg"), quality=88, optimize=True, progressive=True)
cover(Image.open(os.path.join(B, "og-src-en.webp")).convert("RGB"), 1200, 630).save(os.path.join(A, "og-hub-en.jpg"), quality=88, optimize=True, progressive=True)
cover(Image.open(os.path.join(B, "og-src-th.webp")).convert("RGB"), 1200, 630).save(os.path.join(A, "og-image.jpg"), quality=88, optimize=True, progressive=True)
print("brand ok:", {k: len(v) for k, v in uris.items()})
