"""ใครคือหมาป่า · ตัดภาพจากโฟลเดอร์ต้นฉบับ → ww/art/*.webp (การ์ดบท · ปกไพ่ 7 แบบ · ฉาก) + ปกเกม + ไอคอนชุดใหม่
ต้นฉบับ: F:\\Download\\Warewolf (ชื่อไฟล์ภาษาไทยตามตาราง SRC ด้านล่าง) · การ์ดเป็นภาพโปร่งใสมุมมนอยู่แล้ว: ครอปขอบใส แล้วย่อเป็น 500×700
รัน: python ww/tools/ww_art.py "F:\\Download\\Warewolf" """
import os, sys, subprocess
from PIL import Image

SRC = sys.argv[1]; HERE = os.path.dirname(os.path.abspath(__file__)); WW = os.path.join(HERE, ".."); ROOT = os.path.join(WW, "..")
OUT = os.path.join(WW, "art"); os.makedirs(OUT, exist_ok=True)
CARDS = {   # ไฟล์ปลายทาง (ww-<บท>) ← ชื่อไฟล์ต้นฉบับ (ไม่รวม .png)
 "ww-villager": "ชาวบ้านหมวกฟางเหลียวมองพร้อมโคมไฟ-2", "ww-seer": "ผู้หยั่งรู้กับลูกแก้วเงาหมาป่า-1", "ww-apprentice": "เด็กฝึกเวทส่องลูกแก้วใต้แสงจันทร์-3",
 "ww-aura": "นักอ่านออร่าใต้แสงจันทร์-5", "ww-lantern": "ยามเฝ้าหมู่บ้านใต้แสงโคม-6", "ww-guardian": "ผู้พิทักษ์โล่แสงจันทร์-4", "ww-cupid": "นักธนูปีกน้อยกับหัวใจเรืองแสง-11",
 "ww-feverish": "ชาวบ้านเป็นไข้ใต้แสงจันทร์-8", "ww-hunter": "นักล่าหมวกขนนกใต้แสงจันทร์-16", "ww-archer": "นักธนูแสงจันทร์บนดาดฟ้า-7", "ww-sleepless": "ชาวบ้านตาค้างกอดหมอนแอบมองหน้าต่าง-24",
 "ww-club": "สองเพื่อนฮู้ดกับสัญญาณลับ-12", "ww-grandma": "คุณยายจอมซ่ากับไม้กวาด-28", "ww-peace": "ชาวบ้านแสงจันทร์กับนกพิราบ-21", "ww-ghosthunter": "นักล่าผีจิ๋วกับผีน้อยใต้แสงจันทร์-10",
 "ww-charm": "ช่างฝีมือกับเครื่องรางเรืองแสง-14", "ww-prince": "เจ้าชายน้อยแห่งหมู่บ้านแสงจันทร์-9", "ww-truth": "โคมสัจจะกับเงาหมาป่า-13", "ww-hush": "จอมเวทปิดปากร่ายคาถาซิป-17",
 "ww-strongman": "ชาวบ้านกล้ามโตกับโล่รอยเขี้ยว-15", "ww-rabble": "ชาวบ้านจอมซนกับโทรโข่งประกายไฟ-23", "ww-hothead": "ชาวบ้านหน้าแดงยกมือโหวตใต้แสงจันทร์-20", "ww-witch": "แม่มดน้อยกับโพชั่นสองสี-19",
 "ww-werewolf": "มนุษย์หมาป่าน้อยใต้แสงจันทร์-27", "ww-wolfcub": "ลูกหมาป่าขาวแห่งคืนจันทร์เต็มดวง", "ww-halfwolf": "ชาวบ้านหูหมาป่าใต้แสงจันทร์-18", "ww-swamp": "เจ้าหนองน้ำตาโตล่าเงาหมาป่า-25",
 "ww-fanclub": "ผู้นำแฟนคลับใต้แสงจันทร์-22", "ww-bully": "เจ้าเกเรริมรั้วใต้แสงจันทร์-32", "ww-lonewolf": "หมาป่าเดียวดายมองฝูงไกล-34", "ww-gloomy": "ชาวบ้านหม่นใต้เมฆฝนจิ๋ว-26",
 "ww-vampire": "แวมไพร์จิ๋วใต้จันทร์แดง-29", "ww-cursed": "ชาวบ้านกับเงาหมาป่า-33", "ww-copycat": "นักแปลงโฉมกับกระจกจันทรา-30", "ww-sleepwalker": "นักเดินละเมอในหมู่บ้านแสงจันทร์-31",
}
BACKS = ["ไพ่หลังหมาป่าคู่กับจันทร์เสี้ยว-3", "ไพ่หลังหมู่บ้านลอยฟ้าหลังประตูจันทร์-2", "ไพ่หลังลายลับหมาป่าปาร์ตี้สีสดใส-3", "ไพ่หลังคืนแยกขั้ว หมาป่าสองทิศ-4",
         "ไพ่หลังหมาป่าคู่ในเพชรเรขาคณิต-2", "ไพ่หลังการ์ดเกมหมาป่าคู่ในลายเรขาคณิต-5", "ไพ่หลังการ์ดหมาป่าคู่กลับด้าน-4"]   # ปกไพ่ 1–7 (ลำดับในตัวเลือก)
SCENES = {"ww-night-l": "จัตุรัสหมู่บ้านใต้จันทร์เต็มดวง-8", "ww-night-p": "หมู่บ้านเงียบใต้แสงจันทร์-1", "ww-day-l": "จัตุรัสหมู่บ้านแสงอุ่น-7", "ww-day-p": "จัตุรัสหมู่บ้านใต้แสงอรุณ-6",
          "ww-win-village": "ฉลองรุ่งอรุณในหมู่บ้านมนุษย์หมาป่า-4", "ww-win-wolf": "ฝูงมนุษย์หมาป่าหอนใต้จันทร์-9", "ww-win-solo": "มงกุฎทองกลางเวทีว่าง-3"}
COVER = "หมู่บ้านมนุษย์หมาป่าใต้จันทร์เต็มดวง-2"
ICONS = "ชุดไอคอนเกมผีหมาป่ากุ๊กกิ๊กสิบชิ้น"   # 5×2: ผี หมาป่า ลูกแก้ว ยา โล่จันทร์ / ค้อนตัดสิน รุ่งอรุณ คู่รัก ค้างคาว เครื่องราง
ICON_NAMES = "ghost,wolf,crystal-ball,potion,shield-moon,gavel,sun-rise,lovers,bat,charm"

def card(src, dst, size=(500, 700)):
    im = Image.open(os.path.join(SRC, src + ".png")).convert("RGBA"); bb = im.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox(); im = im.crop(bb)
    im = im.resize(size, Image.LANCZOS); im.save(os.path.join(OUT, dst + ".webp"), "WEBP", quality=86, method=6); return im.size
def scene(src, dst, long=1280):
    im = Image.open(os.path.join(SRC, src + ".png")).convert("RGB"); k = long / max(im.size); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    im.save(os.path.join(OUT, dst + ".webp"), "WEBP", quality=80, method=6); return im.size
for dst, src in CARDS.items(): print(dst, card(src, dst))
for i, src in enumerate(BACKS, 1): print("ww-back-%d" % i, card(src, "ww-back-%d" % i))
for dst, src in SCENES.items(): print(dst, scene(src, dst))
# ปกเกม: ใช้ปก "WHO'S THE WOLF?" (ww/art/_src/cover-whos-the-wolf.webp · 10 พ.ย. 2569) ถ้ามี ไม่งั้นใช้ภาพหมู่บ้านจากต้นฉบับ
_cv = os.path.join(WW, "art", "_src", "cover-whos-the-wolf.webp")
subprocess.run([sys.executable, os.path.join(ROOT, "tools", "make_cover.py"), _cv if os.path.exists(_cv) else os.path.join(SRC, COVER + ".png"), "werewolf", "werewolf"], check=True)
subprocess.run([sys.executable, os.path.join(ROOT, "tools", "slice_grid_icons.py"), os.path.join(SRC, ICONS + ".png"), "5x2", ICON_NAMES], check=True)
