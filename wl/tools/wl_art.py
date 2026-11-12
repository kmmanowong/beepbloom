"""WHO LIED? · ตัดภาพจาก wl/art/src → wl/art/{ch,ev,bg}/*.webp + ปก (assets/covers/wholied-*.webp, assets/og-wholied.jpg)
รัน (จากโฟลเดอร์ source/arcade): python wl/tools/wl_art.py
- chars-1/2/3.png: การ์ด 4 ใบ/ไฟล์ แบบ 2×2 พื้นโปร่งใส → ตัดแต่ละช่องตามกรอบ alpha จริง
- evidence-1.png: 5×4 = 20 ชิ้น · evidence-2.png: 16 ชิ้น (แถวสุดท้ายมีช่องแรกช่องเดียว) → ตัดตามกรอบ alpha ในแต่ละช่อง แล้ววางกลางผืนสี่เหลี่ยมจัตุรัสโปร่งใส
- bg-*.png: พื้นหลัง 6 ช่วง → 1280×720 และ 640×360 (ภาพ 16:9 อยู่แล้ว)
ลำดับชิ้นในแผ่นต้องตรงกับ EV ข้างล่าง (ชื่อเดียวกับ asset ใน wl_cases.js)"""
import os, subprocess, sys
from PIL import Image
W = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
SRC = os.path.join(W, "art", "src")
CH = ["CH01", "CH02", "CH03", "CH04", "CH05", "CH06", "CH07", "CH08", "CH09", "CH10", "CH11", "CH12"]
EV = ["wallet", "key", "receipt", "cloth", "phone", "badge", "watch", "boot", "vial", "usb",
      "envelope", "cctv", "gloves", "padlock", "camera", "pencil", "denim", "floorplan", "keyfob", "hairbag",
      "headphones", "button", "umbrella", "glass", "rope", "scissors", "notebook", "ring", "matches", "mug",
      "earbud", "recorder", "sticky", "flashlight", "perfume", "footprint"]
BG = {"bg-1-lobby": "lobby", "bg-2-briefing": "briefing", "bg-3-discussion": "discussion", "bg-4-evidence": "evidence", "bg-5-reveal": "reveal", "bg-6-vote": "vote"}

def bbox(im):
    a = im.split()[-1].point(lambda v: 255 if v > 24 else 0)
    return a.getbbox()

def blobs(im, f=4):
    """หาวัตถุแต่ละชิ้นจาก alpha (แผ่นที่ 2 วางไม่ตรงตารางเป๊ะ): ย่อ f เท่า → ขยายขอบ → หากลุ่มพิกเซลติดกัน → เรียงแถวบนลงล่าง ซ้ายไปขวา"""
    from PIL import ImageFilter
    w, h = im.size; sw, sh = w // f, h // f
    m = im.split()[-1].resize((sw, sh), Image.BOX).point(lambda v: 255 if v > 30 else 0).filter(ImageFilter.MaxFilter(7))
    px = m.load(); seen = bytearray(sw * sh); out = []
    for y in range(sh):
        for x in range(sw):
            if seen[y * sw + x] or not px[x, y]: continue
            st = [(x, y)]; seen[y * sw + x] = 1; x0 = x1 = x; y0 = y1 = y; n = 0
            while st:
                cx, cy = st.pop(); n += 1
                x0, x1, y0, y1 = min(x0, cx), max(x1, cx), min(y0, cy), max(y1, cy)
                for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                    if 0 <= nx < sw and 0 <= ny < sh and not seen[ny * sw + nx] and px[nx, ny]:
                        seen[ny * sw + nx] = 1; st.append((nx, ny))
            if n > 300: out.append(((x0 - 1) * f, (y0 - 1) * f, (x1 + 2) * f, (y1 + 2) * f))
    out = [tuple(max(0, v) if i < 2 else min((w, h)[i - 2], v) for i, v in enumerate(b)) for b in out]
    out = [(b[0] + bb[0], b[1] + bb[1], b[0] + bb[2], b[1] + bb[3]) for b in out for bb in [bbox(im.crop(b))]]
    out.sort(key=lambda b: (b[1] + b[3]) / 2); rows = []
    for b in out:
        if rows and abs((b[1] + b[3]) / 2 - (rows[-1][0][1] + rows[-1][0][3]) / 2) < h / 9: rows[-1].append(b)
        else: rows.append([b])
    return [b for r in rows for b in sorted(r, key=lambda b: b[0])]

def main():
    for d in ("ch", "ev", "bg"): os.makedirs(os.path.join(W, "art", d), exist_ok=True)
    k = 0
    for sheet in ("chars-1", "chars-2", "chars-3"):
        im = Image.open(os.path.join(SRC, sheet + ".png")).convert("RGBA"); w, h = im.size
        for r in range(2):
            for c in range(2):
                cell = im.crop((c * w // 2, r * h // 2, (c + 1) * w // 2, (r + 1) * h // 2))
                b = bbox(cell); card = cell.crop(b)
                card = card.resize((round(card.width * 640 / card.height), 640), Image.LANCZOS)
                card.save(os.path.join(W, "art", "ch", CH[k] + ".webp"), "WEBP", quality=84, method=6)
                print(CH[k], b, card.size); k += 1
    k = 0
    for sheet, n in (("evidence-1", 20), ("evidence-2", 16)):
        im = Image.open(os.path.join(SRC, sheet + ".png")).convert("RGBA")
        boxes = blobs(im)
        assert len(boxes) == n, (sheet, len(boxes))
        for b in boxes:
            obj = im.crop(b); s = max(obj.size) + 16
            sq = Image.new("RGBA", (s, s), (0, 0, 0, 0)); sq.alpha_composite(obj, ((s - obj.width) // 2, (s - obj.height) // 2))
            sq.resize((256, 256), Image.LANCZOS).save(os.path.join(W, "art", "ev", EV[k] + ".webp"), "WEBP", quality=86, method=6)
            print(EV[k], b); k += 1
    # พื้นหลัง: แนวนอน (-l) และแนวตั้ง (-p) ต่อฉาก · ขนาดเต็มเท่าต้นฉบับ + ขนาดเล็กสำหรับมือถือ (-s) · CSS เลือกตามสัดส่วนจอจริง
    for d in os.listdir(os.path.join(W, "art", "bg")): os.remove(os.path.join(W, "art", "bg", d))
    for f, n in {**BG, "bg-0-plain": "plain"}.items():
        for src, o, small in ((f + ".png", "l", (960, 540)), ("bgp-" + n + ".png", "p", (540, 960))):
            im = Image.open(os.path.join(SRC, src)).convert("RGB")
            im.save(os.path.join(W, "art", "bg", f"{n}-{o}.webp"), "WEBP", quality=76, method=6)
            im.resize(small, Image.LANCZOS).save(os.path.join(W, "art", "bg", f"{n}-{o}-s.webp"), "WEBP", quality=72, method=6)
    os.makedirs(os.path.join(W, "cover"), exist_ok=True)
    Image.open(os.path.join(SRC, "cover.png")).convert("RGB").save(os.path.join(W, "cover", "wl-cover-src.webp"), "WEBP", quality=90)
    subprocess.run([sys.executable, os.path.join(W, "..", "tools", "make_cover.py"), "wl/cover/wl-cover-src.webp", "wholied", "wholied"], check=True)

if __name__ == "__main__": main()
