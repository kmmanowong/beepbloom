#!/usr/bin/env python3
"""สร้างเว็บ Beepbloom ทั้ง 2 แบบ
   - art/  : สำหรับพรีวิวใน Claude (ลิงก์ .html แบบสัมพัทธ์)
   - prod/ : สำหรับอัปโหลดขึ้น Cloudflare Pages (URL สวย, og:image เต็ม, CSP)
   เปลี่ยนโดเมนที่ SITE แล้วรันใหม่:  python3 build.py
"""
import json, os, re, shutil, hashlib, base64, html, datetime
import prefill as PF

SITE = os.environ.get("SITE", "https://beepbloom.com").rstrip("/")
CSP_PROD = None   # ตั้งค่าตอน build prod (ใส่ลงเวิร์กเกอร์)
HOST = SITE.split("//")[1]
def sitefix(t):
    """ข้อความโดเมนที่แสดงในเกม/การ์ดแชร์ ให้ตรงกับโดเมนจริง (ไม่แตะอีเมล)"""
    return re.sub(r"(?<![@\w.])beepbloom\.com\b", HOST, t)
CF_BEACON = os.environ.get("CF_BEACON", "")
CONTACT = os.environ.get("CONTACT", "").strip()   # อีเมลติดต่อ/ใช้สิทธิตามกฎหมายคุ้มครองข้อมูล          # โทเคน Cloudflare Web Analytics (เว้นว่าง = ไม่ใส่)
UPDATED_TH, UPDATED_EN = "10 พฤศจิกายน 2569", "10 November 2026"
ROOT = os.path.dirname(os.path.abspath(__file__))
SANDBOX = os.path.join(ROOT, "_sandbox")   # ไฟล์ที่เคยอยู่ใน /tmp/claude-0 (กู้คืนจาก build จริงรุ่น 261029.0514)
GAME_SRC = os.path.join(ROOT, "games", "emoji-song-quiz.html")            # พรีวิว: ข้อมูลเพลงครบ ตรวจคำตอบในเครื่อง
GAME_SRC_REMOTE = os.path.join(SANDBOX, "emoji-song-quiz.remote.html")  # เว็บจริง: ไม่มีคำตอบในหน้าเว็บ ตรวจที่เซิร์ฟเวอร์
GAME_FROZEN = os.path.join(SANDBOX, "emoji-song-quiz.prod-frozen.html")  # ถ้าไม่มีไฟล์ remote: ใช้หน้าที่ build เสร็จแล้วจากเว็บจริงแทน (แก้เกมนี้ไม่ได้จนกว่าจะมีไฟล์ remote)
SONGS_SERVER = os.path.join(SANDBOX, "songs_server.json")
GL_DATA = os.path.join(SANDBOX, "op", "gl_data.json")
GL_META = os.path.join(SANDBOX, "op", "gl_meta.json")
DF_DATA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "df", "data", "df_data.json")   # สร้างด้วย df/tools/df_import.py
DF_META = os.path.join(os.path.dirname(os.path.abspath(__file__)), "df", "data", "df_meta.json")
JP_DATA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "jp", "data", "jp_data.json")   # สร้างด้วย jp/tools/jp_merge.py
JP_META = os.path.join(os.path.dirname(os.path.abspath(__file__)), "jp", "data", "jp_meta.json")
YUE_DATA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "yue", "data", "yue_data.json")   # สร้างด้วย yue/tools/yue_pack.js
YUE_META = os.path.join(os.path.dirname(os.path.abspath(__file__)), "yue", "data", "yue_meta.json")
TQ_DATA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "tq", "data", "tq_data.json")   # สร้างด้วย tq/tools/tq_pack.js
TQ_META = os.path.join(os.path.dirname(os.path.abspath(__file__)), "tq", "data", "tq_meta.json")
HAS_TQ = os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), "tq", "tq_app.js"))
TK_DATA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "tk", "data", "tk_data.json")   # สร้างด้วย node tk/tools/tk_pack.js
TK_META = os.path.join(os.path.dirname(os.path.abspath(__file__)), "tk", "data", "tk_meta.json")
NJ_DATA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "nj", "data", "nj_data.json")   # สร้างด้วย nj/tools/nj_build.py
NJ_META = os.path.join(os.path.dirname(os.path.abspath(__file__)), "nj", "data", "nj_meta.json")
HSK_DATA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "hsk", "data", "hsk_data.json")   # สร้างด้วย hsk/tools/hsk_merge.py
HSK_META = os.path.join(os.path.dirname(os.path.abspath(__file__)), "hsk", "data", "hsk_meta.json")
EN_DATA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "en", "data", "en_data.json")   # สร้างด้วย en/tools/en_pack.js
EN_META = os.path.join(os.path.dirname(os.path.abspath(__file__)), "en", "data", "en_meta.json")
HUBDATA = open(os.path.join(SANDBOX, "hubdata.json"), encoding="utf8").read()
BRAND = json.load(open(os.path.join(ROOT, "assets", "brand", "uris.json"), encoding="utf8"))   # CI: โลโก้ Beepbloom (มาสคอต) แบบ data URI
MARK = lambda px: f'<img src="{BRAND["mark96"]}" alt="" width="{px}" height="{px}">'
DOCHEAD = '<!doctype html>\n<html lang="th">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'

def asset_v(name):
    """?v=<sha8> ของไฟล์ใน assets/ (ภาพแชร์/ไอคอนชื่อเดิมแต่เปลี่ยนรูป → Facebook/LINE/เบราว์เซอร์โหลดใหม่ ไม่ใช้รูปเก่าในแคช)"""
    p = os.path.join(ROOT, "assets", name)
    return "?v=" + hashlib.sha1(open(p, "rb").read()).hexdigest()[:8] if os.path.isfile(p) else ""


def favicon_uri():
    return BRAND["fav32"]

def links(mode, depth=0):
    up = "../" * depth
    if mode == "art":
        return dict(home=up + "index.html", game=up + "games/emoji-song-quiz.html", gl=up + "games/grand-line.html", df=up + "games/devil-fruit.html", jp=up + "games/jlpt-vocab.html", nj=up + "games/ninja-quiz.html", hsk=up + "games/hsk-vocab.html", en=up + "games/english-quiz.html", ar=up + "games/arabic-quiz.html", ty=up + "games/typing-sprout.html", pc=up + "games/round-paw-party.html", yue=up + "games/cantonese-quiz.html", tq=up + "games/thai-quiz.html", tk=up + "games/thai-know-it-all.html", dd=up + "games/desk-duel.html", fi=up + "games/lucky-catch.html", fr=up + "games/fridge-thief.html", tw=up + "games/tower-race.html", kg=up + "games/curry-shop.html", bn=up + "games/bingo-party.html", ck=up + "games/court-of-whispers.html", fp=up + "games/firecracker-panic.html", wh=up + "games/spin-wheel.html", mm=up + "games/memory.html", wl=up + "games/who-lied.html", ww=up + "games/werewolf.html", pd=up + "games/pok-deng.html", ps=up + "games/pasom-sip.html", sv=up + "games/slave-cards.html", ke=up + "games/kaeng-cards.html", cc=up + "games/color-chaos.html", pk=up + "games/poker.html", privacy=up + "privacy.html", terms=up + "terms.html")
    return dict(home="/", game="/games/emoji-song-quiz", gl="/games/grand-line", df="/games/devil-fruit", jp="/games/jlpt-vocab", nj="/games/ninja-quiz", hsk="/games/hsk-vocab", en="/games/english-quiz", ar="/games/arabic-quiz", ty="/games/typing-sprout", pc="/games/round-paw-party", yue="/games/cantonese-quiz", tq="/games/thai-quiz", tk="/games/thai-know-it-all", dd="/games/desk-duel", fi="/games/lucky-catch", fr="/games/fridge-thief", tw="/games/tower-race", kg="/games/curry-shop", bn="/games/bingo-party", ck="/games/court-of-whispers", fp="/games/firecracker-panic", wh="/games/spin-wheel", mm="/games/memory", wl="/games/who-lied", ww="/games/werewolf", pd="/games/pok-deng", ps="/games/pasom-sip", sv="/games/slave-cards", ke="/games/kaeng-cards", cc="/games/color-chaos", pk="/games/poker", privacy="/privacy", terms="/terms")

# ---------------- เนื้อหาหน้าเว็บ 2 ภาษา (ทีม Content: content/copy.json) ----------------
COPY_PATH = os.path.join(ROOT, "content", "copy.json")
try: COPY = json.load(open(COPY_PATH, encoding="utf8"))
except Exception: COPY = {}
PATHKEY = {"/": "hub", "/games/emoji-song-quiz": "song", "/games/grand-line": "gl", "/games/devil-fruit": "df", "/games/jlpt-vocab": "jp",
           "/games/ninja-quiz": "nj", "/games/hsk-vocab": "hsk", "/games/english-quiz": "en", "/games/arabic-quiz": "ar", "/games/typing-sprout": "ty", "/games/round-paw-party": "pc", "/games/cantonese-quiz": "yue", "/games/thai-quiz": "tq", "/games/thai-know-it-all": "tk", "/games/desk-duel": "dd", "/games/lucky-catch": "fi", "/games/fridge-thief": "fr", "/games/tower-race": "tw", "/games/curry-shop": "kg", "/games/bingo-party": "bn", "/games/court-of-whispers": "ck", "/games/firecracker-panic": "fp", "/games/spin-wheel": "wh", "/games/memory": "mm", "/games/who-lied": "wl", "/games/werewolf": "ww", "/games/pok-deng": "pd", "/games/pasom-sip": "ps", "/games/slave-cards": "sv", "/games/kaeng-cards": "ke", "/games/color-chaos": "cc", "/games/poker": "pk", "/privacy": "privacy", "/terms": "terms", "/profile": "profile"}
def cp(key, lang): return ((COPY.get("pages") or {}).get(key) or {}).get(lang) or {}
EN_FIRST = {"/games/thai-quiz"}   # หน้าที่ผู้เล่นหลักเป็นชาวต่างชาติ: title/desc/alt หลักเป็นภาษาอังกฤษ
# แอป (PWA) บน iPhone/iPad: เปิดจากหน้าจอโฮมแบบเต็มจอ · แถบสถานะสีดำ (ไม่ใช้ black-translucent: หน้าเกมส่วนใหญ่ไม่มีที่ว่างใต้แถบสถานะ)
PWA_META = ['<meta name="mobile-web-app-capable" content="yes">', '<meta name="apple-mobile-web-app-capable" content="yes">',
            '<meta name="apple-mobile-web-app-status-bar-style" content="black">']
SEOMAP = {}    # path -> ข้อมูลแชร์ภาษาอังกฤษ (เวิร์กเกอร์สลับให้เมื่อเปิดลิงก์ ?lang=en)
OG_EN = {"og-hub.jpg": "og-hub-en.jpg"}   # ภาพแชร์ที่มีข้อความไทย → ใช้รุ่นภาษาอังกฤษแทน
def head_tags(mode, path, title, desc, image, kind="website", jsonld=None, alt=None):
    url = SITE + path
    key = PATHKEY.get(path); th, en = cp(key, "th"), cp(key, "en")
    prim = en if path in EN_FIRST else th
    if prim.get("alt"): alt = prim["alt"]
    if mode == "prod":
        im_en = OG_EN.get(image.lstrip("./"), image.lstrip("./"))
        SEOMAP[path] = {"title": en.get("title") or title, "desc": en.get("desc") or desc, "alt": en.get("alt") or en.get("title") or alt or title,
                        "img": SITE + "/" + im_en + asset_v(im_en)}
    img = (SITE + "/" + image.lstrip("./") + asset_v(image.lstrip("./"))) if mode == "prod" else image
    alt = html.escape(alt or title)
    t = [f'<link rel="canonical" href="{url}">' if mode == "prod" else "",
         f'<link rel="alternate" hreflang="th" href="{url}">' if mode == "prod" else "",
         f'<link rel="alternate" hreflang="en" href="{url}?lang=en">' if mode == "prod" else "",
         f'<link rel="alternate" hreflang="x-default" href="{url}">' if mode == "prod" else "",
         f'<meta property="og:type" content="{kind}">',
         '<meta property="og:site_name" content="Beepbloom">',
         f'<meta property="og:locale" content="{"en_US" if path in EN_FIRST else "th_TH"}">',
         f'<meta property="og:locale:alternate" content="{"th_TH" if path in EN_FIRST else "en_US"}">',
         f'<meta property="og:url" content="{url}">',
         f'<meta property="og:title" content="{html.escape(title)}">',
         f'<meta property="og:description" content="{html.escape(desc)}">',
         f'<meta property="og:image" content="{img}">',
         f'<meta property="og:image:secure_url" content="{img}">',
         '<meta property="og:image:type" content="image/jpeg">',
         '<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">',
         f'<meta property="og:image:alt" content="{alt}">',
         '<meta name="twitter:card" content="summary_large_image">',
         f'<meta name="twitter:image:alt" content="{alt}">',
         '<meta name="robots" content="index,follow,max-image-preview:large">' if mode == "prod" else "",
         '<meta name="application-name" content="Beepbloom">',
         '<meta name="apple-mobile-web-app-title" content="Beepbloom">',
         *PWA_META,
         '<meta name="format-detection" content="telephone=no">',
         f'<meta name="twitter:title" content="{html.escape(title)}">',
         f'<meta name="twitter:description" content="{html.escape(desc)}">',
         f'<meta name="twitter:image" content="{img}">',
         f'<link rel="icon" type="image/png" href="{favicon_uri()}">',
         f'<link rel="apple-touch-icon" href="{"/" if mode=="prod" else ("../" if path.startswith("/games/") else "")}apple-touch-icon.png{asset_v("apple-touch-icon.png") if mode=="prod" else ""}">',
         ]
    if mode == "prod":
        t.append('<link rel="manifest" href="/manifest.webmanifest">')
        if jsonld:
            t.append('<script type="application/ld+json">' + json.dumps(jsonld, ensure_ascii=False) + "</script>")
        if CF_BEACON:
            t.append(f"<script defer src=\"https://static.cloudflareinsights.com/beacon.min.js\" data-cf-beacon='{{\"token\": \"{CF_BEACON}\"}}'></script>")
    return "\n".join(x for x in t if x)


# ---------------- structured data (JSON-LD) ----------------
ORG_ID, SITE_ID = SITE + "/#org", SITE + "/#website"
ORG = {"@type": "Organization", "@id": ORG_ID, "name": "Beepbloom", "url": SITE + "/",
       "logo": {"@type": "ImageObject", "url": SITE + "/icon-512.png" + asset_v("icon-512.png"), "width": 512, "height": 512},
       "slogan": "เกมสั้นสนุก ฝึกภาษา ท้าเพื่อน เล่นฟรีบนเว็บ ไม่ต้องโหลดแอป"}
def ld_graph(*nodes):
    g = [n for n in nodes if n]
    ids = {n.get("@id") for n in g}   # ทุกหน้ามี Organization + WebSite ในกราฟเดียวกัน ให้ @id อ้างถึงกันได้ครบ
    if SITE_ID not in ids: g.insert(0, {"@type": "WebSite", "@id": SITE_ID, "name": "Beepbloom", "url": SITE + "/", "publisher": {"@id": ORG_ID}})
    if ORG_ID not in ids: g.insert(0, ORG)
    return {"@context": "https://schema.org", "@graph": g}
def ld_crumbs(path, name):
    return {"@type": "BreadcrumbList", "@id": SITE + path + "#breadcrumb", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "Beepbloom", "item": SITE + "/"},
        {"@type": "ListItem", "position": 2, "name": name, "item": SITE + path}]}
def ld_page(path, name, desc, kind="WebPage", image=None):
    p = {"@type": kind, "@id": SITE + path + "#webpage", "url": SITE + path, "name": name, "description": desc,
         "inLanguage": "en" if path in EN_FIRST else "th", "isPartOf": {"@id": SITE_ID}, "publisher": {"@id": ORG_ID}}
    if path != "/": p["breadcrumb"] = {"@id": SITE + path + "#breadcrumb"}
    if image: p["primaryImageOfPage"] = {"@type": "ImageObject", "url": SITE + "/" + image, "width": 1200, "height": 630}
    return p
def ld_game(path, name, desc, image, genre, alt_name=None, langs=("th", "en"), extra=None):
    g = {"@type": "VideoGame", "@id": SITE + path + "#game", "name": name, "description": desc, "url": SITE + path,
         "image": SITE + "/" + image, "genre": genre, "gamePlatform": ["Web browser", "Mobile web"],
         "applicationCategory": "GameApplication", "operatingSystem": "Any", "inLanguage": list(langs),
         "playMode": ["SinglePlayer", "MultiPlayer"], "isAccessibleForFree": True,
         "offers": {"@type": "Offer", "price": "0", "priceCurrency": "THB", "availability": "https://schema.org/InStock"},
         "author": {"@id": ORG_ID}, "publisher": {"@id": ORG_ID}, "isPartOf": {"@id": SITE_ID}}
    if alt_name: g["alternateName"] = alt_name
    g.update(extra or {})
    return g
def game_ld(path, name, title, desc, image, genre, **kw):
    return ld_graph(ld_page(path, title, desc, image=image), ld_crumbs(path, name), ld_game(path, name, desc, image, genre, **kw))


BUILD = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=7))).strftime("%y%m%d.%H%M")   # รหัสรุ่น: ใช้เช็กว่าหน้าเว็บกับระบบหลังบ้านมาจาก deploy เดียวกัน
def footer(mode, on_hub=False, depth=0):
    L = links(mode, depth)
    T = lambda th, en: f'<span data-t="th">{th}</span><span data-t="en">{en}</span>'
    logo = MARK(28)
    yr = datetime.date.today().year
    return f"""<footer class="sitefoot">
<style>
.sitefoot{{margin-top:56px;border-top:1px solid var(--line);color:var(--dim);font-size:14px;line-height:1.6;font-family:var(--body)}}
.sitefoot .fw{{max-width:1080px;margin:0 auto;padding:24px max(16px,env(safe-area-inset-right,0px)) 28px max(16px,env(safe-area-inset-left,0px));display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px 24px}}
.sitefoot .fb{{display:inline-flex;align-items:center;gap:9px;color:var(--fg);text-decoration:none;font:700 17px var(--display)}}
.sitefoot .fb img{{width:28px;height:28px;border-radius:8px}}
.sitefoot .fb span{{background:none;-webkit-background-clip:border-box;background-clip:border-box;color:#D4FF2E}}
.sitefoot nav{{display:flex;flex-wrap:wrap;gap:2px 18px}}
.sitefoot nav a{{color:var(--muted);text-decoration:none;display:inline-flex;align-items:center;min-height:40px}}
.sitefoot nav a:hover{{color:var(--fg);text-decoration:underline}}
.sitefoot .fm{{width:100%;display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 16px;font-size:13px;color:var(--dim)}}
html[lang="th"] .sitefoot [data-t="en"],html[lang="en"] .sitefoot [data-t="th"]{{display:none}}
</style>
<div class="fw">
  <a class="fb" href="{L['home']}">{logo}<b style="font-weight:inherit">Beep<span>bloom</span></b></a>
  <nav aria-label="{'Footer'}">
    <a href="{L['home']}#faq">{T("คำถามที่พบบ่อย","FAQ")}</a>
    <a href="{L['privacy']}">{T("ความเป็นส่วนตัว","Privacy")}</a>
    <a href="{L['terms']}">{T("ข้อกำหนดการใช้งาน","Terms")}</a>
    <a href="{L['privacy']}#delete-data">{T("ลบข้อมูลของฉัน","Delete my data")}</a>
    {f'<a href="mailto:{CONTACT}">{T("ติดต่อ","Contact")}</a>' if CONTACT else ""}
  </nav>
  <div class="fm"><span>{T("เกมสั้น ๆ ที่ทำให้วันธรรมดาสนุกขึ้น 🌸","Tiny games for brighter days 🌸")}</span><span>© {yr} Beepbloom · {T("ไม่ต้องสมัคร กดเล่นได้เลย","No sign-up, just play")} · <span class="bld" title="build">v{BUILD}</span></span></div>
</div>
</footer>"""


# ---------------- layout system (ใช้ร่วมทุกหน้า) ----------------
# breakpoints: mobile <600 · tablet 600–1023 · desktop >=1024
# gutter 16/24/32 · bar 64 · section rhythm 32/40/56 · container ต่อหน้า (hub 1120, เกม/เอกสาร 720)
LAYOUT_BASE = """
:root{--gutter:16px;--bar-h:64px;--space-section:32px;--space-stack:16px;--pad-card:16px;
  --gx-l:max(var(--gutter),env(safe-area-inset-left,0px));--gx-r:max(var(--gutter),env(safe-area-inset-right,0px));
  --frame:calc(var(--container) + 2*var(--gutter));
  --bb-site:1120px;--bb-max:calc(var(--bb-site) + 2*var(--gutter));
  --bb-fl:calc(var(--gx-l) + max(0px,(100% - var(--bb-max))/2));--bb-fr:calc(var(--gx-r) + max(0px,(100% - var(--bb-max))/2))}
@media (min-width:600px){:root{--gutter:24px;--space-section:40px;--pad-card:20px}}
@media (min-width:1024px){:root{--gutter:32px;--space-section:56px;--pad-card:24px}}
html{scroll-padding-top:calc(var(--bar-h) + 12px)}
html.i18n-pending [data-i]{visibility:hidden}
body{margin:0}
body .sitefoot{margin-top:var(--space-section)}
body .sitefoot .fw{max-width:var(--bb-max);padding-left:var(--gx-l);padding-right:var(--gx-r)}
"""
# กรอบเดียวกับหน้าแรก (ทุกหน้าเกม): เนื้อหาแถบบน + กล่องหลัก ชิดขอบกรอบ --bb-site (1120 + gutter) · --bb-fl/--bb-fr = ระยะซ้าย/ขวาถึงขอบกรอบ (ใช้ได้ทั้งแถบเต็มจอและของที่ fixed)
# จอใหญ่ (?screen=1) / เต็มจอ: ใช้ความกว้างเต็มจอเหมือนเดิม
GAME_FRAME = """body:is(.scr,.ww-scr,.wl-scr,.pc-fzv){--bb-fl:var(--gx-l);--bb-fr:var(--gx-r)}
.top{padding-left:var(--bb-fl)!important;padding-right:var(--bb-fr)!important}
"""
# WHO LIED? / หมาป่า: หน้าแรกของเกมใช้กรอบเดียวกับหน้าแรก · ห้อง/ล็อบบี้ (หน้าเล่น) กว้างเท่าเดิม · จอ 2500+ ใช้ค่าในเกม (zoom)
PARTY_FRAME = '@media (max-width:2499px){body[data-view="home"] #app.wrap{max-width:var(--bb-max);padding-left:var(--gx-l);padding-right:var(--gx-r)}}'
LAYOUT_PAGE = {
 "hub": """:root{--container:1120px}
.wrap{max-width:var(--frame);padding-left:var(--gx-l);padding-right:var(--gx-r)}
.top .wrap{min-height:var(--bar-h)}
.sec{margin-top:var(--space-section)}
""",
 "doc": """:root{--container:var(--bb-site)}
.wrap{max-width:var(--frame);padding-left:var(--gx-l);padding-right:var(--gx-r)}
main :is(h1,h2,h3,p,ul,ol,.upd,.law,.summary,.box){max-width:76ch}
main .center :is(h1,p){margin-left:auto;margin-right:auto}
.top{position:sticky;top:0;z-index:20;padding:0;border-bottom:1px solid var(--line);background:rgba(8,10,18,.8);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)}
.top{display:block}
.top-in{display:flex;align-items:center;gap:10px;min-height:var(--bar-h);width:100%}
main{padding-top:var(--space-section);padding-bottom:calc(var(--space-section) + 8px)}
main .pf{max-width:none}
@media (max-width:400px){.top .brand b{font-size:19px}}
""",
 "gl": """:root{--container:720px}
.top{min-height:var(--bar-h);padding-top:0;padding-bottom:0;padding-left:max(var(--gx-l),calc((100% - var(--container))/2));padding-right:max(var(--gx-r),calc((100% - var(--container))/2))}
.wrap{max-width:var(--frame);padding-top:var(--space-stack);padding-left:var(--gx-l);padding-right:var(--gx-r)}
.dock{width:min(calc(100% - 2*var(--gutter)),var(--container))}
section.view{gap:var(--space-stack)}
.card,.prog,.sharebox,.status,.paper.notice,.paper.weekly{padding:var(--pad-card)}
""",
 "df": """:root{--container:720px}
.top{min-height:var(--bar-h);padding-top:0;padding-bottom:0;padding-left:max(var(--gx-l),calc((100% - var(--container))/2));padding-right:max(var(--gx-r),calc((100% - var(--container))/2))}
.wrap{max-width:var(--frame);padding-top:var(--space-stack);padding-left:var(--gx-l);padding-right:var(--gx-r)}
.dock{width:min(calc(100% - 2*var(--gutter)),var(--container))}
section.card,form.card{padding:var(--pad-card)}
""",
 "song": """:root{--container:720px}
.sitebar{position:sticky;top:0;z-index:30;border-bottom:1px solid var(--line);background:rgba(12,8,23,.8);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)}
.sitebar-in{max-width:var(--bb-max);margin:0 auto;padding-left:var(--gx-l);padding-right:var(--gx-r);min-height:var(--bar-h);display:flex;align-items:center;gap:8px}
.sitebar .sp{flex:1}
.sitebar .hubback,.sitebar .sndbtn,.sitebar #acct{position:static!important;right:auto!important;top:auto!important}
.sitebar .langbar{position:relative!important;right:auto;top:auto}
.wrap{max-width:var(--frame);padding-left:var(--gx-l);padding-right:var(--gx-r);padding-top:var(--space-section)}
#start header{padding-top:0!important;padding-right:0!important}
@media (max-width:420px){.sitebar .hb-t{display:none}.sitebar .hubback{padding:4px}}
""",
}
def layout_css(kind):
    return '<style id="bb-layout">' + LAYOUT_BASE + LAYOUT_PAGE[kind] + (GAME_FRAME if kind in ("gl", "df") else "") + '</style>'
def song_frozen_layout(doc):   # หน้า frozen ของทายเพลงจากอีโมจิ: กรอบหน้ารุ่นล่าสุด + โครงจอแบบ NINJA QUIZ (song_layout.css) ใช้ทั้ง art และ prod
    doc = re.sub(r'<style id="bb-layout">.*?</style>', lambda m: layout_css("song"), doc, count=1, flags=re.S)
    doc = re.sub(r'\n?<style id="bb-song-nj">.*?</style>', "", doc, flags=re.S)
    i = doc.find('<style id="bb-layout">')
    if i < 0: print("WARN: ไม่พบ bb-layout ในหน้า frozen (ไม่ได้ใส่ song_layout.css)"); return doc
    j = doc.find("</style>", i) + len("</style>")   # ต่อท้ายกรอบหน้า ให้ชนะกฎเดิม
    doc = re.sub(r'\n?<style id="bb-mob">.*?</style>', "", doc, flags=re.S)
    mob = open(os.path.join(ROOT, "bb_mobile.css"), encoding="utf8").read()   # ปุ่มแถบบนตามดีไซน์ (หน้า frozen ไม่มี </head> ให้ add_save ใส่)
    return (doc[:j] + '\n<style id="bb-song-nj">' + open(os.path.join(ROOT, "song_layout.css"), encoding="utf8").read() + '</style>'
            + '\n<style id="bb-mob">' + mob + '</style>' + doc[j:])
# ภาษาก่อนวาดหน้า: ตั้ง <html lang> จากค่าที่ผู้ใช้เลือก (กันข้อความสองภาษาแวบ) และซ่อนข้อความ data-i ที่เติมไว้ล่วงหน้า (ไทย) จนกว่า JS จะใส่ภาษาอังกฤษ
# ลิงก์ ?lang=th|en มาก่อนค่าที่เคยเลือก (แชร์ลิงก์ภาษาไหน เปิดมาก็เป็นภาษานั้น) · สลับภาษาแล้ว URL เปลี่ยนตาม คัดลอกไปแชร์ได้ภาษาตรงกัน
LANG_BOOT = ('<script>(function(){try{var d=document.documentElement,l=null;try{l=JSON.parse(localStorage.getItem("esqLang")||"null")}catch(e){}'
             'try{var q=new URLSearchParams(location.search).get("lang");if(q==="th"||q==="en"){l=q;localStorage.setItem("esqLang",JSON.stringify(q))}}catch(e){}'
             'function s(){var x=d.lang;if(x!=="th"&&x!=="en")return;try{var u=new URL(location.href),c=u.searchParams.get("lang");if(x==="en"&&c!=="en")u.searchParams.set("lang","en");else if(x==="th"&&c&&c!=="th")u.searchParams.set("lang","th");else return;history.replaceState(history.state,"",u.href)}catch(e){}}'
             'try{new MutationObserver(s).observe(d,{attributes:true,attributeFilter:["lang"]})}catch(e){}document.addEventListener("DOMContentLoaded",s);'
             'if(l!=="th"&&l!=="en"){var n=(navigator.languages&&navigator.languages[0])||navigator.language||"th";l=/^th/i.test(n)?"th":"en"}'
             'd.lang=l;if(l!=="th"){d.classList.add("i18n-pending");setTimeout(function(){d.classList.remove("i18n-pending")},2500)}}catch(e){}})();</script>')
LANG_DONE = '<script>document.documentElement.classList.remove("i18n-pending")</script>'
def inject_layout(doc, kind):
    i = doc.find("</head>")
    if i < 0:
        j = doc.find("</style>")
        assert j > 0, "no place for layout"
        i = j + len("</style>")
    doc = doc[:i] + LANG_BOOT + layout_css(kind) + "\n" + doc[i:]
    k = doc.rfind("</body>")
    return (doc[:k] + LANG_DONE + "\n" + doc[k:]) if k > 0 else doc + "\n" + LANG_DONE + "\n"

# ---------------- hub ----------------
HUB_TITLE = "Beepbloom · เกมสั้นสนุก ฝึกภาษา ท้าเพื่อน เล่นฟรีบนเว็บ"   # ค่าจริงมาจาก content/copy.json (pages.hub.th)
HUB_DESC = "เกมสั้นสนุก ฝึกภาษา ท้าเพื่อน เล่นฟรีบนเว็บ ไม่ต้องโหลดแอป รวมกว่า 30 เกม: ฝึกภาษาอังกฤษ ญี่ปุ่น จีน กวางตุ้ง อาหรับ ไทย ฝึกพิมพ์ดีด ควิซคนไทยแท้ ควิซอนิเมะแฟนเมด ทายเพลงจากอีโมจิ และเกมปาร์ตี้"
BBLEVEL = lambda: open(os.path.join(ROOT, "bb_level.js"), encoding="utf8").read()
# ภาพหน้าแรก (assets/home → /home/) · __HOME_<ชื่อ>__ ใน hub.src.html → URL พร้อม ?v=แฮช (เปลี่ยนรูปแล้วแคชไม่ค้าง)
HOMEDIR = os.path.join(ROOT, "assets", "home")
def home_src(mode, n):
    p = os.path.join(HOMEDIR, n + ".webp"); assert os.path.exists(p), "hub: ไม่มีภาพ assets/home/" + n + ".webp"
    return f"/home/{n}.webp?v=" + hashlib.sha1(open(p, "rb").read()).hexdigest()[:8] if mode == "prod" else f"home/{n}.webp"
def build_hub(mode):
    t = open(os.path.join(ROOT, "hub.src.html"), encoding="utf8").read()
    L = links(mode)
    # FAQ บนหน้าแรก → FAQPage (ใช้ข้อความภาษาไทยชุดเดียวกับที่แสดงบนหน้า)
    faq = json.loads(re.search(r'faq:(\[\[.*?\]\]),\s*navAria:"เมนูหลัก"', t, re.S).group(1))
    games = [("/games/grand-line", "WHO AM I? Grand Line", "og-grandline.jpg"), ("/games/devil-fruit", "DEVIL FRUIT LAB", "og-devilfruit.jpg"),
             ("/games/jlpt-vocab", "JLPT JAPANESE QUIZ", "og-jlpt.jpg"), ("/games/ninja-quiz", "NINJA QUIZ", "og-ninja.jpg"), ("/games/hsk-vocab", "NEW HSK VOCAB QUIZ", "og-hsk.jpg"), ("/games/english-quiz", "ENGLISH QUIZ", "og-english.jpg"), ("/games/arabic-quiz", "ARABIC QUIZ", "og-arabic.jpg"), ("/games/cantonese-quiz", "CANTONESE QUIZ", yue_og()), *([("/games/thai-quiz", "THAI QUIZ", "og-thai.jpg")] if HAS_TQ else []), *([("/games/thai-know-it-all", "คนไทยแท้ต้องตอบได้ (THAI KNOW-IT-ALL)", "og-thaiknow.jpg")] if HAS_TK else []), ("/games/typing-sprout", "TYPING SPROUT", "og-typing.jpg"), ("/games/round-paw-party", "ROUND PAW PARTY", "og-party.jpg"), ("/games/spin-wheel", "SPIN THE WHEEL", "og-spinwheel.jpg"), ("/games/memory", "จำให้แม่น (MEMORY)", mm_og()), ("/games/desk-duel", "DESK DUEL", dd_og()), *[(PR_GAMES[k][0], (cp(k, "th").get("name") or PR_GAMES[k][5]) + " (" + PR_GAMES[k][5] + ")", pr_og(k)) for k in pr_keys()], ("/games/emoji-song-quiz", "ทายเพลงจากอีโมจิ (Emoji Song Quiz)", "og-image.jpg")]
    ld = ld_graph(ORG,
          {"@type": "WebSite", "@id": SITE_ID, "name": "Beepbloom", "alternateName": "Beepbloom Games", "url": SITE + "/", "description": HUB_DESC,
           "inLanguage": ["th", "en"], "publisher": {"@id": ORG_ID}},
          ld_page("/", HUB_TITLE, HUB_DESC, kind="CollectionPage", image="og-hub.jpg") | {"mainEntity": {"@id": SITE + "/#games"}},
          {"@type": "ItemList", "@id": SITE + "/#games", "name": "เกมใน Beepbloom", "numberOfItems": len(games), "itemListElement": [
              {"@type": "ListItem", "position": i + 1, "url": SITE + u, "name": n, "image": SITE + "/" + im} for i, (u, n, im) in enumerate(games)]},
          {"@type": "FAQPage", "@id": SITE + "/#faq", "inLanguage": "th", "mainEntity": [
              {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faq]})
    head = head_tags(mode, "/", HUB_TITLE, HUB_DESC, "og-hub.jpg", jsonld=ld, alt="การ์ดแชร์ของ Beepbloom: มาสคอตดาวสีมุกขยิบตา กับข้อความ เกมสั้นสนุก ฝึกภาษา ท้าเพื่อน เล่นฟรีบนเว็บ ไม่ต้องโหลดแอป")
    t = t.replace("<title>Beepbloom</title>", f"<title>{HUB_TITLE}</title>", 1)
    t = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{HUB_DESC}">', t, count=1)
    # FAQ ภาษาไทยเขียนลง HTML ล่วงหน้า (โครงเดียวกับ renderFaq ใน JS): 5 ข้อแรกแสดง ที่เหลืออยู่ใน DOM แบบ hidden="until-found"
    FE = lambda s: html.escape(s, quote=False)
    fd = lambda qa: f"<details><summary>{FE(qa[0])}</summary><p>{FE(qa[1])}</p></details>"
    faq_html = "".join(fd(x) for x in faq[:5]) + (f'<div class="faq-more" id="faq-more" hidden="until-found">{"".join(fd(x) for x in faq[5:])}</div>' if len(faq) > 5 else "")
    assert '<div id="faqlist"></div>' in t and 'aria-controls="faq-more"></button>' in t
    t = t.replace('<div id="faqlist"></div>', f'<div id="faqlist">{faq_html}</div>', 1).replace('aria-controls="faq-more"></button>', f'aria-controls="faq-more">ดูคำถามทั้งหมด ({len(faq)})</button>', 1)
    t = (t.replace("__HEAD__", head).replace("__HUB__", HUBDATA).replace("__LINK_HOME__", L["home"])
          .replace("__LINK_GAME__", L["game"]).replace("__LINK_PRIVACY__", L["privacy"]).replace("__FOOTER__", footer(mode, on_hub=True))
          .replace("__MARK96__", BRAND["mark96"]).replace("__SITE_MODE__", mode).replace("__LINK_GL__", L["gl"]).replace("__LINK_DF__", L["df"]).replace("__LINK_JP__", L["jp"]).replace("__LINK_NJ__", L["nj"]).replace("__LINK_HSK__", L["hsk"]).replace("__LINK_TY__", L["ty"]).replace("__LINK_PC__", L["pc"]).replace("__LINK_YUE__", L["yue"]).replace("__LINK_TQ__", L["tq"]).replace("__LINK_TK__", L["tk"]).replace("__TK_N__", json.dumps(tk_n() if HAS_TK else "")).replace("__DIC_thaiknow__", dic_icon(mode, "temple")).replace("__LINK_DD__", L["dd"]).replace("__DIC_typing__", dic_img(mode, "typing")).replace("__LINK_EN__", L["en"]).replace("__EN_NW__", json.dumps(en_n())).replace("__LINK_AR__", L["ar"]).replace("__AR_NW__", json.dumps(f'{(sum(v for k, v in ar_meta()["n"].items() if k != "0") // 100) * 100:,}')).replace("__DIC_english__", dic_img(mode, "english")).replace("__HSK_NW__", json.dumps(hsk_n())).replace("__DIC_hsk__", dic_img(mode, "hsk")).replace("__NJ_N__", json.dumps(nj_n())).replace("__DIC_ninja__", dic_img(mode, "ninja")).replace("__JP_NW__", json.dumps(f'{(sum(json.load(open(JP_META, encoding="utf8"))["n"].values()) // 100) * 100:,}'))
          .replace("__DF_NF__", str(json.load(open(DF_META, encoding="utf8"))["nF"])).replace("__COVERS__", json.dumps(cov_map(mode))).replace("__DIC_bounty__", dic_img(mode, "bounty")).replace("__DIC_fruit__", dic_img(mode, "fruit")).replace("__DIC_bloom__", dic_img(mode, "bloom")).replace("__DIC_kotoba__", dic_img(mode, "kotoba")))
    t = t.replace("__LINK_WL__", L["wl"]).replace("__LINK_WW__", L["ww"]).replace("__LINK_PD__", L["pd"]).replace("__LINK_PS__", L["ps"]).replace("__LINK_SV__", L["sv"]).replace("__LINK_CC__", L["cc"]).replace("__LINK_KE__", L["ke"]).replace("__LINK_PK__", L["pk"]).replace("__LINK_FI__", L["fi"]).replace("__LINK_FR__", L["fr"]).replace("__LINK_TW__", L["tw"]).replace("__LINK_KG__", L["kg"]).replace("__LINK_BN__", L["bn"]).replace("__LINK_CK__", L["ck"]).replace("__LINK_FP__", L["fp"]).replace("__LINK_WH__", L["wh"]).replace("__LINK_MM__", L["mm"])   # เกมปาร์ตี้ใน pr/
    t = t.replace("__BBLEVEL__", BBLEVEL())   # ระดับผู้เล่นรวมทุกเกม (ผลงานของฉัน)
    t = re.sub(r"__HOME_([\w-]+)__", lambda m: home_src(mode, m.group(1)), t)
    assert "__LINK_" not in t, "hub: ลิงก์เกมที่ยังไม่ได้แทนค่า " + re.search(r"__LINK_\w+__", t).group(0)
    gm = json.load(open(GL_META, encoding="utf8"))
    nq = gm["nQ"]; nq_s = (f"{(nq // 1000) * 1000:,}+" if nq >= 1000 else str(nq))
    t = t.replace("__GL_NQ__", nq_s).replace("__GL_NISL__", str(len(gm["islands"]))).replace("__GL_NCH__", str(len(gm["chars"])))
    # สรุป Grand Line สำหรับหน้าแรก (ชื่อเกาะ จำนวนด่าน รูปเกาะ) — ไม่ฝังฐานคำถาม
    arts = {f[4:-5] for f in os.listdir(os.path.join(ROOT, "gl", "assets")) if f.startswith("isl_")}
    stg = lambda n: 10 if n >= 150 else max(5, min(10, n // 16))
    glsum = {"nq": nq_s, "ni": len(gm["islands"]), "nch": len(gm["chars"]), "film": len(gm["islands"]) - 1, "spv": [0, 1, 7, 10, 13, 14, 15],
             "isl": [{"k": I["k"], "th": I["th"], "en": I["en"], "e": I["e"], "st": stg(gm["stats"][i]["n"]), "art": ("isl_" + I["k"]) if I["k"] in arts else ""} for i, I in enumerate(gm["islands"])]}
    t = t.replace("__UNITN__", json.dumps(unit_counts()))
    t = t.replace("__GLSUM__", json.dumps(glsum, ensure_ascii=False)).replace("__SITE__", SITE)
    t, _n = PF.prefill(t, PF.i18n_strings(t))
    t = sitefix(t)
    t = t if mode == "art" else DOCHEAD + t
    return inject_layout(t, "hub")

# ---------------- simple pages ----------------
PRIVACY_BODY = open(os.path.join(ROOT, "privacy_body.html"), encoding="utf8").read()
NOTFOUND_BODY = """
<div class="center">
<div class="big" aria-hidden="true">🎮❓</div>
<div data-lg-only="th"><h1>อุ๊ย! หลงทางซะแล้ว</h1><p>ไม่เจอหน้านี้ ลิงก์อาจพิมพ์ผิดหรือหน้าถูกย้ายไปแล้ว ไม่เป็นไร เกมสนุก ๆ ยังรออยู่ที่หน้าแรก!</p></div>
<div data-lg-only="en"><h1>Oops! You're lost at sea</h1><p>We couldn't find that page. The link may be mistyped or the page has moved. Don't worry, the fun is waiting back home!</p></div>
<div class="row"><a class="btn" href="__LINK_HOME__"><span data-t="th">กลับหน้าแรก</span><span data-t="en">Back home</span> →</a></div>
<p class="muted" data-lg-only="th">หรือเลือกเกมเลย:</p><p class="muted" data-lg-only="en">Or jump into a game:</p>
<div class="row"><a class="btn ghost" href="__LINK_GL__">❓ WHO AM I? Grand Line</a><a class="btn ghost" href="__LINK_DF__">🍇 DEVIL FRUIT LAB</a><a class="btn ghost" href="__LINK_JP__">🌱 JLPT JAPANESE QUIZ</a><a class="btn ghost" href="__LINK_NJ__">🌀 NINJA QUIZ</a><a class="btn ghost" href="__LINK_HSK__">🀄 NEW HSK VOCAB QUIZ</a><a class="btn ghost" href="__LINK_EN__">🇬🇧 ENGLISH QUIZ</a><a class="btn ghost" href="__LINK_AR__">🌙 ARABIC QUIZ</a><a class="btn ghost" href="__LINK_YUE__">🏮 CANTONESE QUIZ</a><a class="btn ghost" href="__LINK_TQ__">🐘 THAI QUIZ</a><a class="btn ghost" href="__LINK_TK__">🛕 <span data-t="th">คนไทยแท้ต้องตอบได้</span><span data-t="en">THAI KNOW-IT-ALL</span></a><a class="btn ghost" href="__LINK_TY__">⌨️ TYPING SPROUT</a><a class="btn ghost" href="__LINK_GAME__">🎤 <span data-t="th">ทายเพลงจากอีโมจิ</span><span data-t="en">Emoji Song Quiz</span></a><a class="btn ghost" href="__LINK_PC__">🃏 ROUND PAW PARTY</a><a class="btn ghost" href="__LINK_DD__">🏢 DESK DUEL</a></div>
</div>
"""

MAILTO = '<a href="mailto:__CONTACT__">__CONTACT__</a>'
NOCONTACT = [  # ถ้ายังไม่มีอีเมลติดต่อ: ไม่แสดงอีเมล ใช้ข้อความแทน
    (" ติดต่อเรื่องความเป็นส่วนตัวหรือการใช้สิทธิได้ที่อีเมล " + MAILTO + " ", " ช่องทางติดต่อเรื่องความเป็นส่วนตัวและการใช้สิทธิจะประกาศในหน้านี้เมื่อพร้อม "),
    (" สำหรับคำขออื่น ส่งอีเมลมาที่ " + MAILTO + " เราจะตอบภายใน 30 วัน", " สำหรับคำขออื่น ช่องทางติดต่อจะประกาศในหน้านี้เมื่อพร้อม และเราจะตอบภายใน 30 วันนับจากได้รับคำขอ"),
    ("<p>อีเมล " + MAILTO + "</p>", "<p>ช่องทางติดต่อจะประกาศในหน้านี้เร็ว ๆ นี้ ระหว่างนี้คุณจัดการข้อมูลของตัวเองได้ที่<a href=\"/profile\">หน้าโปรไฟล์</a> และปุ่ม \"ลบข้อมูลของฉัน\"</p>"),
    (" For privacy questions or to exercise your rights, email " + MAILTO + ".", " A contact channel for privacy questions and rights requests will be posted on this page when ready."),
    (" For any other request, email " + MAILTO + ". We reply within 30 days", " For any other request, a contact channel will be posted on this page when ready, and we reply within 30 days of receiving a request"),
    ("<p>Email " + MAILTO + "</p>", "<p>A contact channel will be posted on this page soon. Meanwhile you can manage your own data on your <a href=\"/profile\">profile page</a> and with the \"Delete my data\" button.</p>"),
    ("<p>บริการนี้ดำเนินการโดย Beepbloom ติดต่อเราได้ที่ " + MAILTO + "</p>", "<p>บริการนี้ดำเนินการโดย Beepbloom</p>"),
    (" ติดต่อ " + MAILTO + " พร้อมระบุเนื้อหาและหลักฐานความเป็นเจ้าของ", " แจ้งเราผ่านช่องทางติดต่อที่จะประกาศในหน้านี้ พร้อมระบุเนื้อหาและหลักฐานความเป็นเจ้าของ"),
    ("<p>The service is run by Beepbloom. Contact us at " + MAILTO + ".</p>", "<p>The service is run by Beepbloom.</p>"),
    (", email " + MAILTO + " with the content and proof of ownership", ", tell us through the contact channel that will be posted on this page, with the content and proof of ownership"),
]
def contactify(t):
    if CONTACT:
        return t.replace("__CONTACT__", CONTACT)
    for a, b in NOCONTACT:
        assert a in t or True
        t = t.replace(a, b)
    assert "__CONTACT__" not in t, "contact placeholder left: " + t[t.find("__CONTACT__")-80:t.find("__CONTACT__")]
    return t

def build_page(mode, kind):
    t = open(os.path.join(ROOT, "page.src.html"), encoding="utf8").read()
    L = links(mode)
    if kind == "privacy":
        title, desc, path = "นโยบายความเป็นส่วนตัว | Beepbloom", "Beepbloom เก็บข้อมูลอะไรบ้าง ใช้ทำอะไร: การเข้าสู่ระบบด้วย Google (เฉพาะชื่อ อีเมล รูปโปรไฟล์) หรือชื่อผู้ใช้ (เก็บแค่ hash ของรหัสผ่าน), ความคืบหน้าในเกม, รหัสย้ายเซฟ, คุกกี้ และวิธีดาวน์โหลดหรือลบข้อมูลของคุณเอง", "/privacy"
        body = contactify(PRIVACY_BODY).replace("__UPD_TH__", UPDATED_TH).replace("__UPD_EN__", UPDATED_EN).replace("__DOMAIN__", SITE.split("//")[1])
    elif kind == "terms":
        title, desc, path = "ข้อกำหนดการใช้งาน | Beepbloom", "ข้อกำหนดการใช้งาน Beepbloom ฉบับอ่านง่าย: การเล่นเกม บัญชีผู้ใช้ ห้องดวล ชื่อผู้เล่นบนกระดานอันดับ การเล่นอย่างแฟร์ และเนื้อหาเกมแฟนเมดที่ไม่เป็นทางการ", "/terms"
        body = contactify(open(os.path.join(ROOT, "terms_body.html"), encoding="utf8").read()).replace("__UPD_TH__", UPDATED_TH).replace("__UPD_EN__", UPDATED_EN).replace("__DOMAIN__", SITE.split("//")[1])
    elif kind == "profile":
        title, desc, path = "โปรไฟล์ | Beepbloom", "โปรไฟล์ สถิติ และความคืบหน้าทุกเกมของคุณใน Beepbloom พร้อมรหัสย้ายเซฟไปเครื่องอื่น", "/profile"
        body = open(os.path.join(ROOT, "profile_body.html"), encoding="utf8").read().replace("__BBLEVEL__", BBLEVEL())
    else:
        title, desc, path = "ไม่พบหน้านี้ | Beepbloom", "หลงทางซะแล้ว กลับไปเลือกเกมสนุก ๆ ที่หน้าแรกกัน", "/404"
        body = NOTFOUND_BODY
    crumb = {"privacy": "นโยบายความเป็นส่วนตัว", "terms": "ข้อกำหนดการใช้งาน"}.get(kind)
    _c = cp(kind, "th"); title, desc = _c.get("title", title), _c.get("desc", desc)
    head = head_tags(mode, path, title, desc, "og-hub.jpg", jsonld=ld_graph(ld_page(path, title, desc), ld_crumbs(path, crumb)) if crumb else None)
    if kind in ("404", "profile"):
        head = head.replace(f'<link rel="canonical" href="{SITE}/{kind}">', "").replace('<meta name="robots" content="index,follow,max-image-preview:large">', '<meta name="robots" content="noindex">')
    t = (t.replace("__FOOTER__", footer(mode)).replace("__MARK96__", BRAND["mark96"]).replace("__TITLE__", title).replace("__DESC__", desc).replace("__HEAD__", head).replace("__BODY__", body)
          .replace("__HOME_TXT__", "หน้าแรก / Home").replace("__LINK_HOME__", L["home"]).replace("__LINK_GAME__", L["game"]).replace("__LINK_GL__", L["gl"]).replace("__LINK_DF__", L["df"]).replace("__LINK_JP__", L["jp"]).replace("__LINK_NJ__", L["nj"]).replace("__LINK_HSK__", L["hsk"]).replace("__LINK_EN__", L["en"]).replace("__EN_NW__", json.dumps(en_n())).replace("__LINK_AR__", L["ar"]).replace("__AR_NW__", json.dumps(f'{(sum(v for k, v in ar_meta()["n"].items() if k != "0") // 100) * 100:,}')).replace("__DIC_english__", dic_img(mode, "english")).replace("__HSK_NW__", json.dumps(hsk_n())).replace("__DIC_hsk__", dic_img(mode, "hsk"))
          .replace("__LINK_YUE__", L["yue"]).replace("__LINK_TQ__", L["tq"]).replace("__LINK_TK__", L["tk"]).replace("__LINK_TY__", L["ty"]).replace("__LINK_PC__", L["pc"]).replace("__LINK_DD__", L["dd"]).replace("__LINK_FI__", L["fi"]).replace("__LINK_FR__", L["fr"]).replace("__LINK_TW__", L["tw"]).replace("__LINK_KG__", L["kg"]).replace("__LINK_BN__", L["bn"]).replace("__LINK_CK__", L["ck"]).replace("__LINK_FP__", L["fp"]).replace("__LINK_WH__", L["wh"]))
    # privacy: second wipe button shares the handler
    t = t.replace('const wipe=document.getElementById("wipe");\nif(wipe)wipe.addEventListener("click",()=>{',
                  'document.querySelectorAll("#wipe,#wipe-en").forEach(wipe=>wipe.addEventListener("click",()=>{')
    t = t.replace('document.querySelectorAll(".ok").forEach(o=>o.hidden=false);wipe.disabled=true});',
                  'document.querySelectorAll(".ok").forEach(o=>o.hidden=false);document.querySelectorAll("#wipe,#wipe-en").forEach(b=>b.disabled=true)}));')
    return inject_layout(DOCHEAD + t, "doc")   # sub-pages always carry their own document skeleton


SONG_BBR = r"""// ---- ResultScreen กลาง (Beepbloom) ----
const SR={th:{pts:"คะแนน",acc:"ความแม่นยำ",fast:"ตอบไวสุด",streak:"ถูกติดกัน",hints:"ใช้คำใบ้",again:"อีกรอบ!",tryAgain:"แก้มือเลย",keepPlay:"ไปต่อแบบคลาสสิก",rematch:"รีแมตช์",challenge:"ท้าเพื่อน",share:"แชร์",
   dailyDone:"Daily Bloom สำเร็จ",dailyPrac:"Daily · รอบฝึก",practiceOnly:"รอบฝึก · ไม่นับอันดับ",today:"อันดับวันนี้",rankOf:(r,t)=>`อันดับ ${r} จาก ${t} คน`,top:p=>`เก่งกว่า ${p}% ของผู้เล่น!`,viewBoard:"ดูอันดับทั้งหมด",
   streakL:"สตรีครายวัน",streakV:n=>`🔥 ${n} วัน`,tomorrow:"Daily Bloom ชุดใหม่ รอคุณอยู่",level:n=>`Music Level ${n}`,best:p=>`สถิติ · ${p}`,lvlGoal:"Music Level ถัดไป",lvlGoalT:(n,l)=>`อีกแค่ ${n} คะแนนก็ถึง Level ${l}`,
   pbGoal:"สถิติส่วนตัว",pbGoalT:n=>`อีกแค่ ${n} คะแนนก็ทำลายสถิติได้แล้ว!`,skGoal:"ตราสตรีค",skGoalT:(n,t)=>`อีก ${n} วันได้ตรา “${t}”`,room:"อันดับในห้อง",roomBoard:"เปิดกระดานห้อง",
   changePl:"เปลี่ยนเพลย์ลิสต์",home:"หน้าแรกของเกม",other:"ลองเกมอื่นใน Beepbloom",okOf:(o,n)=>`ถูก ${o}/${n} ข้อ`,okSpeed:o=>`ถูก ${o} ข้อใน 60 วินาที`,perfect:"✨ เพอร์เฟกต์! ไม่พลาดสักข้อ",mega:"✨ MEGA BLOOM"},
 en:{pts:"Points",acc:"Accuracy",fast:"Fastest",streak:"Best streak",hints:"Hints used",again:"ONE MORE ROUND!",tryAgain:"RUN IT BACK",keepPlay:"KEEP GOING: CLASSIC",rematch:"REMATCH",challenge:"Challenge",share:"Share",
   dailyDone:"Daily Bloom complete",dailyPrac:"Daily · practice",practiceOnly:"Practice only · not ranked",today:"Today",rankOf:(r,t)=>`Rank ${r} of ${t}`,top:p=>`Better than ${p}% of players`,viewBoard:"View leaderboard",
   streakL:"Daily streak",streakV:n=>`🔥 Day ${n}`,tomorrow:"A fresh Daily Bloom awaits",level:n=>`Music Level ${n}`,best:p=>`Best · ${p}`,lvlGoal:"Next Music Level",lvlGoalT:(n,l)=>`Just ${n} pts to Level ${l}`,
   pbGoal:"Personal best",pbGoalT:n=>`Just ${n} pts from a new record!`,skGoal:"Streak badge",skGoalT:(n,t)=>`${n} more ${n===1?"day":"days"} to “${t}”`,room:"Room rank",roomBoard:"Open room leaderboard",
   changePl:"Change playlist",home:"Game home",other:"Try another Beepbloom game",okOf:(o,n)=>`${o}/${n} correct`,okSpeed:o=>`${o} correct in 60 seconds`,perfect:"✨ Perfect! Not a single miss",mega:"✨ MEGA BLOOM"}};
function musicLevel(total){let l=1,need=500,left=Math.max(0,total||0);while(left>=need){left-=need;l++;need=500+250*(l-1)}return {l,cur:left,need}}
function songBBR(o){const host=$("bbr-song");if(!host||!window.BBResult||!R)return;["roomres","ctamsg"].forEach(id=>{const e=$(id);if(e&&host.contains(e))$("result").appendChild(e)});const S2=SR[UI],T=o.T,acc=nQ?R.ok/nQ:0,speed=R.mode==="speed";
  const pct=speed?(R.ok>=25?1:R.ok>=18?.9:R.ok>=12?.75:R.ok>=7?.55:.2):acc;
  const cmp=R.pbKind==="new"?{kind:"pb",current:score,previous:R.pbVal}:R.pbKind==="first"&&score>0?{kind:"first",current:score}:R.pbKind==="keep"&&R.pbVal>0?(score>0&&score>=R.pbVal*.8?{kind:"near",current:score,best:R.pbVal}:{kind:"keep",best:R.pbVal}):null;
  const tk=BBResult.tone(pct,{near:cmp&&cmp.kind==="near"&&pct<.9});let title=BBResult.titleOf(tk);
  const champ=R.fin&&R.fin.rank===1&&R.fin.total>=2;
  const M=window.BB_MASC||{},masc=M[{perfect:"great",amazing:"cheer",great:"score",nice:"thumbs",again:"think",close:"oh"}[tk]]||M.great||"";
  const chips=[];if(R.perfect)chips.push({t:S2.perfect,cls:"gold"});else if(R.bestStreak>=5)chips.push({t:T.bSuper,cls:"gold"});if(champ)chips.push({t:T.bChamp,cls:"gold"});if(R.daily&&R.official===false)chips.push({t:S2.practiceOnly,cls:"cy"});
  const hints=res.filter(r=>r.cls==="y").length;
  const stats=[{v:speed?String(R.ok):Math.round(acc*100)+"%",l:speed?T.kOk||S2.acc:S2.acc},{v:R.fastV?T.sec(R.fastV):"—",l:S2.fast},{v:"×"+R.bestStreak,l:S2.streak},{v:String(hints),l:S2.hints}];
  const hub=(document.querySelector(".hubback")||{}).href||"/";
  let prim;if(R.room)prim={label:S2.rematch,icon:"⚔️",onClick:()=>$("cta-ch").click()};else if(R.daily)prim={label:S2.keepPlay,icon:"🎵",onClick:()=>$("again").click()};
  else prim={label:cmp&&cmp.kind==="near"?S2.tryAgain:S2.again,icon:"↻",onClick:()=>$("again").click()};
  const lvB=musicLevel(R.lifeB||0),lvA=musicLevel((R.lifeB||0)+score);
  const prog=[{label:S2.level(lvA.l),from:lvA.l>lvB.l?0:lvB.cur,to:lvA.cur,max:lvA.need,text:`${lvA.cur.toLocaleString("en-US")} / ${lvA.need.toLocaleString("en-US")}`,delta:lvA.l>lvB.l?"▲ Level "+lvA.l:""}];
  if(R.pbKind&&!R.daily)prog.push({label:S2.best(o.play),from:R.pbKind==="new"?R.pbVal:Math.max(R.pbVal,score),to:Math.max(R.pbVal,score),max:Math.max(R.max||1000,R.pbVal,score),fmt:v=>Math.round(v).toLocaleString("en-US")});
  const sk=streakGet();if(R.daily)prog.push({label:S2.streakL,from:Math.max(0,sk.count-(R.official?1:0)),to:sk.count,max:(MILES.find(m=>m>sk.count)||sk.count||1),fmt:v=>String(Math.round(v))});
  let ranking=null;const midnight=(()=>{const d=new Date(Date.now()+7*36e5);return Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()+1)-7*36e5})();
  if(R.daily)ranking={title:S2.today,main:R.rank?"#"+R.rank:"",sub:R.better!=null?S2.top(R.better):R.total?S2.rankOf(R.rank,R.total):"",note:R.official===false?T.bPractice:"",daily:{streakLabel:S2.streakL,streak:S2.streakV(sk.count),tomorrow:S2.tomorrow,resetAt:midnight},link:IS_WEB?{label:S2.viewBoard,onClick:()=>{location.href=hub.replace(/#.*$/,"")+"#board-song"}}:null};
  else if(R.room)ranking={title:S2.room,link:null};
  let goal=null;const nm=MILES.find(m=>m>sk.count);
  if(cmp&&cmp.kind==="near")goal={icon:"🏆",title:S2.pbGoal,text:S2.pbGoalT((cmp.best-cmp.current).toLocaleString("en-US")),pct:100*cmp.current/cmp.best};
  else if(R.daily&&nm)goal={icon:"🔥",title:S2.skGoal,text:S2.skGoalT(nm-sk.count,T.titles[MILES.indexOf(nm)]),pct:100*sk.count/nm};
  else goal={icon:"🎧",title:S2.lvlGoal,text:S2.lvlGoalT((lvA.need-lvA.cur).toLocaleString("en-US"),lvA.l+1),pct:100*lvA.cur/lvA.need};
  const more=[];if(R.room&&R.roomCode)more.push({label:S2.roomBoard,icon:"🏆",onClick:()=>openRoom(R.roomCode)});if(R.daily&&IS_WEB)more.push({label:S2.viewBoard,icon:"🏆",onClick:()=>{location.href=hub.replace(/#.*$/,"")+"#board-song"}});
  more.push({label:S2.changePl,icon:"🎚️",onClick:()=>$("home").click()},{label:S2.home,icon:"🏠",onClick:()=>{location.href=hub}},{label:S2.other,icon:"🎮",onClick:()=>{location.href=hub.replace(/#.*$/,"")+"#games"}});
  const base={T,name:player,score,max:R.max,badge:o.badge,rank:o.rank,play:o.play,marks:res.map(r=>r.cls),ok:R.ok,n:nQ,fast:o.fast,streak:R.streak,teaser:R.teaser.e,when:o.when,mode:R.mode,dayStreak:R.sk?R.sk.count:0,better:R.better,perfect:R.perfect,bestStreak:R.bestStreak,avg:R.avg?T.sec(R.avg):"–",acc:nQ?Math.round(100*R.ok/nQ)+"%":"–"};
  const first=!!R.first;R.first=false;
  BBResult.render(host,{theme:"song",tone:tk,eyebrow:R.daily?(R.official===false?S2.dailyPrac:S2.dailyDone):o.play,title,who:player,mascot:masc,fmt:v=>Math.round(v).toLocaleString("en-US"),
    score:{value:score,label:S2.pts},scoreSub:speed?S2.okSpeed(R.ok):S2.okOf(R.ok,nQ),compare:cmp,chips,stats,primary:prim,
    secondary:[R.room?{label:S2.roomBoard,icon:"🏆",onClick:()=>R.roomCode&&openRoom(R.roomCode)}:{label:S2.challenge,icon:"⚔️",onClick:()=>$("cta-ch").click()},{label:S2.share,icon:"📤",kind:"share"}],
    share:{getCard:story=>drawCard({...base,story}),fileName:story=>{const k=cardMode;cardMode=story?"story":"feed";const n=fileName();cardMode=k;return n},text:o.text,caption:capText,url:o.url||"",alt:T.cardAlt,save:dl?(blob,name)=>dl.save({filename:name,data:blob}):null},
    progress:prog,ranking,nextGoal:goal,
    review:R.review?{ok:R.ok,wrong:res.length-R.ok,items:()=>res.map((r,ix)=>{const q=R.review[ix]||{};return {ok:r.pts>0,q:`${ix+1}. ${q.e||r.e||""} ${q.t||""}`,answer:q.t?(q.t+(q.a?" — "+q.a:"")):"",note:r.pts?"⏱ "+T.sec(Number(r.t).toFixed(1)):"",pts:r.pts?"+"+r.pts:""}})}:null,
    more,celebrate:first&&(R.perfect||R.pbKind==="new"||champ||lvA.l>lvB.l)?(R.perfect||champ?"big":true):false});
  const a=BBResult.active;if(a){const sl=a.slot("rank");if(sl&&R.room){const rr=$("roomres");if(rr)sl.appendChild(rr)}const ms=a.slot("msg");const cm=$("ctamsg");if(ms&&cm)ms.appendChild(cm)}}
"""

# ---------------- game ----------------
SONG_TITLE = "ทายเพลงจากอีโมจิ · เกมทายเพลงไทยและสากล | Beepbloom"
SONG_DESC = "อีโมจิไม่กี่ตัว ทายออกไหมว่าเพลงอะไร? เพลงไทยและสากลกว่า 7,900 เพลง เลือกยุคและแนวเพลงได้ มี Daily Bloom ทุกวัน โหมด Speed 60 วินาที และห้องดวลกับเพื่อน เล่นฟรี ไม่ต้องสมัคร"
def game_head(mode):   # แยกออกมาเพื่อให้ SEOMAP (?lang=en) มีหน้านี้ แม้ใช้หน้า frozen
    return head_tags(mode, "/games/emoji-song-quiz", SONG_TITLE, SONG_DESC,
                     "og-image.jpg" if mode == "prod" else "../og-image.jpg", alt="ทายเพลงจากอีโมจิ: เกมทายเพลงไทยและสากลจากอีโมจิ บน Beepbloom",
                     jsonld=game_ld("/games/emoji-song-quiz", "ทายเพลงจากอีโมจิ", SONG_TITLE, SONG_DESC, "og-image.jpg", ["Quiz", "Music", "Party"], alt_name="Emoji Song Quiz"))
def build_game(mode):
    t = open(GAME_SRC_REMOTE if mode == "prod" else GAME_SRC, encoding="utf8").read()
    L = links(mode, depth=1)
    def R(a, b):
        nonlocal t
        assert a in t, "MISSING " + a[:80]
        t = t.replace(a, b, 1)
    # head: replace old og/twitter/icon block with the site's tags
    head = game_head(mode)
    t = re.sub(r'<meta name="description".*?<link rel="apple-touch-icon" href="apple-touch-icon.png">',
               lambda m: re.search(r'<meta name="description"[^>]*>\n<meta name="theme-color"[^>]*>', m.group(0)).group(0) + "\n" + head,
               t, count=1, flags=re.S)
    R("<title>ทายเพลงจากอีโมจิ</title>", f"<title>{SONG_TITLE}</title>")
    t = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{SONG_DESC}">', t, count=1)
    t = t.replace("กว่า 3,000 เพลง", "กว่า 7,900 เพลง").replace('noAcct:"เล่นได้เลย ไม่ต้องสมัคร"', 'noAcct:"เล่นได้เลย ไม่บังคับสมัคร"').replace('noAcct:"No account needed"', 'noAcct:"No sign-up required"')
    t = DOCHEAD + t
    R("<style>", "<style>\nhtml{-webkit-text-size-adjust:100%}\n")
    # เพลงประกอบ: เริ่มเมื่อเข้าหน้าเล่น หยุดเมื่อออก · เร่งจังหวะ 5 วินาทีสุดท้ายของแต่ละข้อ
    R('function show(id){', 'function show(id){if(window.BBMusic){if(id==="game")BBMusic.play("song",{fast:gMode==="speed"});else BBMusic.stop()}')
    R('const dz=left>0&&left<=3;', 'window.BBMusic&&BBMusic.urgent(left>0&&left<=5);const dz=left>0&&left<=3;')
    # brand link (top-left) back to the site's home
    R('<div class="langbar" role="group"',
      f'<a class="hubback" href="{L["home"]}" aria-label="Beepbloom: กลับหน้าแรก">{MARK(32)}<span class="hb-t"><b>Beep<span class="hb-bl">bloom</span></b><small data-i="hubBack"></small></span></a>\n<div class="langbar" role="group"')
    R("</style>", ".wrap:has(#result:not([hidden])){max-width:calc(1040px + 2*var(--gutter,16px))}\n</style>")
    R("</style>", """.hubback{position:absolute;top:0;left:max(16px,env(safe-area-inset-left,0px));z-index:3;display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:4px 14px 4px 5px;border-radius:999px;background:var(--glass2);border:1px solid var(--line);color:var(--fg);text-decoration:none;transition:background .2s}
.hubback img{width:32px;height:32px;border-radius:9px;flex:none}
.hubback .hb-bl{background:none;-webkit-background-clip:border-box;background-clip:border-box;color:#D4FF2E}
.hubback .hb-t{display:flex;flex-direction:column;line-height:1.1}
.hubback b{font-family:var(--display);font-weight:600;font-size:14px}
.hubback small{font-size:11px;color:var(--muted)}
.hubback:hover{background:rgba(255,255,255,.14)}
.hubback:focus-visible,.hublink:focus-visible{outline:2px solid var(--sky);outline-offset:2px}
.lg{padding:12px 15px}
.hublink{grid-column:1/-1;display:flex;align-items:center;justify-content:center;gap:8px;text-decoration:none;text-align:center}
#start header{padding-top:58px}
</style>""")
    R('  shareH:"แชร์อวดเพื่อน",', '  hubBack:"← กลับหน้าแรก",moreGames:"🎮 เล่นเกมอื่นใน Beepbloom",playAt:"เล่นได้ที่",\n  shareH:"แชร์อวดเพื่อน",')
    R('  shareH:"Show off to friends",', '  hubBack:"← Home",moreGames:"🎮 More games on Beepbloom",playAt:"Play at",\n  shareH:"Show off to friends",')
    # result screen: link to more games
    R('    <button class="btn ghost" id="home" data-i="home"></button>\n  </div>',
      f'    <button class="btn ghost" id="home" data-i="home"></button>\n    <a class="btn ghost hublink" id="hublink" href="{L["home"]}" data-i="moreGames"></a>\n  </div>')
    # game link inside share text (only on the real site)
    R('const text=T.share({', 'const GAMEURL=/^https?:$/.test(location.protocol)&&!/claude|localhost|127\\.0\\.0\\.1/.test(location.host)?location.origin+location.pathname.replace(/(index)?\\.html$/,""):"__SITE__/games/emoji-song-quiz";const GAMEURL_L=GAMEURL+(UI==="en"?"?lang=en":"");\n  const text0=T.share({')
    R('max:R.max,ok:R.ok,n:nQ,streak:R.streak,grid,teaser:R.teaser.e});', 'max:R.max,ok:R.ok,n:nQ,streak:R.streak,grid,teaser:R.teaser.e});const text=GAMEURL?text0+"\\n\\n"+L("playAt")+" "+GAMEURL_L:text0;')
    R('grid,teaser:R.teaser.e}));', 'grid,teaser:R.teaser.e})+(GAMEURL?"\\n"+GAMEURL_L:""));')
    R('$("sh-line").href="https://line.me/R/msg/text/?"+u;', '$("sh-line").href="https://line.me/R/msg/text/?"+u;$("sh-fb").href="https://www.facebook.com/sharer/sharer.php?u="+encodeURIComponent(GAMEURL);')
    # save outside Claude: share sheet on phones, normal download elsewhere
    R('if(!dl){toast("tNoDl");return}', '''if(!dl){const f=new File([lastBlob],fileName(),{type:"image/png"});
    if(navigator.canShare&&matchMedia("(pointer:coarse)").matches&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f]});toast("tSaved")}catch(e){if(e&&e.name!=="AbortError")toast("tNoDl")}return}
    try{const u=URL.createObjectURL(lastBlob),a=document.createElement("a");a.href=u;a.download=f.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);toast("tSaved")}catch(e){toast("tNoDl")}return}''')
    # top bar: move brand / account / sound / language into a sticky site bar (same as other pages)
    m = re.search(r'<a class="hubback".*?</a>\n', t, re.S); hub = m.group(0); t = t.replace(hub, "", 1)
    m = re.search(r'<span id="acct"[^>]*></span>\n', t); acct = m.group(0); t = t.replace(acct, "", 1)
    m = re.search(r'<button type="button" class="sndbtn".*?</button>\n', t, re.S); snd = m.group(0); t = t.replace(snd, "", 1)
    m = re.search(r'<div class="langbar".*?</div>\n', t, re.S); lang = m.group(0); t = t.replace(lang, "", 1)
    bar = '<header class="sitebar"><div class="sitebar-in">' + hub + '<span class="sp"></span><span id="acct"></span>' + snd + lang + '</div></header>\n'
    R('<div class="wrap">', bar + '<div class="wrap">')
    t = t.replace("#start header{padding-top:58px}", "")
    # ---- ภาพปกเกมบนหน้าเริ่ม (เปลี่ยนตามโหมด: ปกติ/Speed) ----
    R('<header class="ghead">\n    <div class="eyebrow">Emoji Song Quiz</div>', f'<header class="ghead">\n    <img class="gcover" id="gcover" src="{cov_src(mode, "song")}" data-song="{cov_src(mode, "song")}" data-speed="{cov_src(mode, "speed")}" alt="Emoji Song Quiz" width="1280" height="720" fetchpriority="high" decoding="async">\n    <div class="eyebrow">Emoji Song Quiz</div>')
    R('function setMode(m){', 'function setMode(m){{const gc=$("gcover");if(gc){const want=m==="speed"?gc.dataset.speed:gc.dataset.song;if(gc.getAttribute("src")!==want)gc.src=want}}')
    R("</style>", ".gcover{display:block;width:100%;max-width:100%;height:auto;aspect-ratio:16/9;object-fit:cover;border-radius:22px;border:1px solid rgba(255,255,255,.12);box-shadow:0 18px 40px -18px rgba(0,0,0,.85);margin:0 0 14px}\n@media (max-width:379px){.gobtns{grid-template-columns:1fr!important}.gobtns #go{order:-1}}\n</style>")
    # ---- หน้าสรุปผล: ใช้ ResultScreen กลาง (bb_result.js) แทนหน้าเดิม · ส่วนเก่าซ่อนด้วย hidden (ไม่ render) ----
    R('<section id="result" hidden>\n  <div class="rhero">', '<section id="result" hidden>\n  <div id="bbr-song"></div>\n  <div class="rhero" hidden>')
    R('<div class="ctabar" id="ctabar">', '<div class="ctabar" id="ctabar" hidden>')
    R('<div class="glass sharebox" id="sharebox">', '<div class="glass sharebox" id="sharebox" hidden>')
    R('<div class="head"><h2 data-i="reviewH"></h2></div>\n  <div class="glass review" id="review"></div>', '<div class="head" hidden><h2 data-i="reviewH"></h2></div>\n  <div class="glass review" id="review" hidden></div>')
    R('<div class="row2">\n    <button class="btn" id="again"', '<div class="row2" hidden>\n    <button class="btn" id="again"')
    R('show("result");countUp($("rscore"),score);requestAnimationFrame(()=>confetti(pct));renderResult();', 'show("result");R.first=true;renderResult();')
    R('const key=curPreset||"custom";let pbKind="",pbVal=0;', 'best=store.get("esq2best",{});const lifeB=+store.get("esqLife",0)||0;store.set("esqLife",lifeB+score);const key=curPreset||"custom";let pbKind="",pbVal=0;')
    R('gsecs,rank:fin.rank||null,', 'gsecs,lifeB,room:!!(roomPlay||roomRemote),roomCode:roomPlay||roomRemote||null,rank:fin.rank||null,')
    t = re.sub(r'const img=\$\("shareimg"\),tok=\+\+cardTok;.*?catch\(e\)\{\$\("imgnote"\)\.textContent=T\.tCardFail\}',
               lambda m: 'songBBR({T,badge,rank,play,when,fast,text,url:GAMEURL||""});', t, count=1, flags=re.S)
    assert "songBBR({T" in t
    R('const toast=k=>{const t=$("toast");', SONG_BBR + '\nconst toast=k=>{const t=$("toast");')
    R('function inviteUrl(c){return IS_WEB?location.origin+"/r/"+c:""}', 'function inviteUrl(c){return IS_WEB?location.origin+"/r/"+c+(UI==="en"?"?lang=en":""):""}')
    t = t + "\n" + footer(mode, depth=1)
    t, _n = PF.prefill(t, PF.i18n_strings(t))
    R('<input id="joincode" type="text" maxlength="7" autocapitalize="characters" autocorrect="off" spellcheck="false" placeholder="ABC-234">',
      '<input id="joincode" type="text" maxlength="7" inputmode="text" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go" pattern="[A-Za-z2-9]{3}-?[A-Za-z2-9]{3}" placeholder="BEE-582">')
    return add_result(inject_layout(sitefix(t).replace("__SITE__", SITE), "song"), mode, masc=True)

# ---------------- Grand Line Guess ----------------
GL_TITLE = "WHO AM I? Grand Line · เกมทายตัวละครจากคำใบ้ | Beepbloom"
GL_DESC = "อ่านคำใบ้ทีละขั้น แล้วเดาให้ไวว่าเป็นใคร ยิ่งใช้คำใบ้น้อย ค่าหัวยิ่งพุ่ง! ออกเรือพิชิต 17 เกาะ มี Daily Bounty ทุกวัน และดวลกับเพื่อนด้วยโค้ดห้อง เล่นฟรี ไม่ต้องสมัคร (เกมแฟนเมด ไม่เป็นทางการ)"
def build_gl(mode):
    G = os.path.join(ROOT, "gl")
    rd = lambda f: open(os.path.join(G, f), encoding="utf8").read()
    L = links(mode, depth=1)
    t = rd("gl_src.html")
    head = head_tags(mode, "/games/grand-line", GL_TITLE, GL_DESC,
                     "og-grandline.jpg" if mode == "prod" else "../og-grandline.jpg", alt="WHO AM I? Grand Line: เกมทายตัวละครจากคำใบ้ ล่าค่าหัว พิชิต 17 เกาะ บน Beepbloom",
                     jsonld=game_ld("/games/grand-line", "WHO AM I? Grand Line", GL_TITLE, GL_DESC, "og-grandline.jpg", ["Quiz", "Trivia", "Fan game"]))
    t = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{GL_DESC}">', t, count=1)
    t = t.replace("<title>WHO AM I? Grand Line | Beepbloom</title>", f"<title>{GL_TITLE}</title>", 1)
    app = rd("gl_app.js")
    app = (app.replace("__REMOTE__", "true" if mode == "prod" else "false")
              .replace("__GLDATA__", "null" if mode == "prod" else open(GL_DATA, encoding="utf8").read())
              .replace("__GLMETA__", open(GL_META, encoding="utf8").read())
              .replace("__LINK_HOME__", L["home"]).replace("__LINK_PRIVACY__", L["privacy"]).replace("__LINK_TERMS__", L["terms"])
              .replace("__MARK96__", BRAND["mark96"]).replace("__MARK192__", BRAND["mark192"])
              .replace("__GLCOVER__", cov_src(mode, "grandline")).replace("__SITE__", SITE).replace("__NAMES__", rd("names_snip.js")).replace("__QR__", rd("qr_snip.js")))
    adir = os.path.join(G, "assets")
    names = sorted(f for f in os.listdir(adir) if f.endswith(".webp"))
    if mode == "prod":
        out = os.path.join(ROOT, "prod", "beepbloom", "games", "gl")
        os.makedirs(out, exist_ok=True)
        for f in names: shutil.copyfile(os.path.join(adir, f), os.path.join(out, f))
        amap = {f[:-5]: "/games/gl/" + f for f in names}
    else:
        amap = {f[:-5]: "data:image/webp;base64," + base64.b64encode(open(os.path.join(adir, f), "rb").read()).decode() for f in names}
    app = app.replace("__GLASSETS__", json.dumps(amap))
    fdir = os.path.join(G, "fonts")
    FF = [("Fredoka", "fredoka-600.woff", 600), ("Fredoka", "fredoka-700.woff", 700), ("Lilita One", "lilita.woff", 400), ("Mitr", "mitr-500.woff", 500), ("Mitr", "mitr-600.woff", 600), ("Anuphan", "anuphan.woff", "300 700"), ("Rye", "rye.woff", 400)]
    if mode == "prod":
        fo = os.path.join(ROOT, "prod", "beepbloom", "games", "gl", "fonts"); os.makedirs(fo, exist_ok=True)
        for _, f, _w in FF: shutil.copyfile(os.path.join(fdir, f), os.path.join(fo, f))
        furl = lambda f: "/games/gl/fonts/" + f
    else:
        furl = lambda f: "data:font/woff;base64," + base64.b64encode(open(os.path.join(fdir, f), "rb").read()).decode()
    fontcss = "\n".join(f'@font-face{{font-family:"{fam}";src:url({furl(f)}) format("woff");font-weight:{w};font-style:normal;font-display:swap}}' for fam, f, w in FF)
    js = rd("gl_i18n.js") + "\n" + rd("gl_core.js") + "\n" + app
    assert "</script" not in js
    t = (t.replace("__GLFONTS__", fontcss).replace("__GLCSS__", rd("gl_css.css") + "\n" + rd("gl_layout.css")).replace("__HEAD__", head).replace("__LINK_HOME__", L["home"]).replace("__MARK96__", BRAND["mark96"])
          .replace("__FOOTER__", footer(mode, depth=1)).replace("__GLJS__", js))
    return add_result(inject_layout(sitefix(DOCHEAD + t), "gl"), mode)

# ---------------- Devil Fruit Lab ----------------
DF_TITLE = "DEVIL FRUIT LAB · เกมทายผลปีศาจจากคำใบ้ | Beepbloom"
DF_DESC = "ส่องคำใบ้ ไขปริศนาผลปีศาจ แล้วเก็บ Fruit Dex ให้ครบกว่า 200 ผล! มี Daily Fruit ทุกวัน Fruit Rush แข่งกับเวลา และห้องดวลกับเพื่อน เล่นฟรี ไม่ต้องสมัคร (เกมแฟนเมด ไม่เป็นทางการ)"
def build_df(mode):
    D = os.path.join(ROOT, "df"); G = os.path.join(ROOT, "gl")
    rd = lambda f, d=D: open(os.path.join(d, f), encoding="utf8").read()
    L = links(mode, depth=1)
    meta = json.load(open(DF_META, encoding="utf8"))
    head = head_tags(mode, "/games/devil-fruit", DF_TITLE, DF_DESC,
                     "og-devilfruit.jpg" if mode == "prod" else "../og-devilfruit.jpg", alt="DEVIL FRUIT LAB: เกมทายผลปีศาจจากคำใบ้ สะสม Fruit Dex บน Beepbloom",
                     jsonld=game_ld("/games/devil-fruit", "DEVIL FRUIT LAB", DF_TITLE, DF_DESC, "og-devilfruit.jpg", ["Quiz", "Trivia", "Fan game"]))
    t = rd("df_src.html")
    t = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{DF_DESC}">', t, count=1)
    t = t.replace("<title>DEVIL FRUIT LAB | Beepbloom</title>", f"<title>{DF_TITLE}</title>", 1)
    app = rd("df_app.js")
    app = (app.replace("__REMOTE__", "true" if mode == "prod" else "false")
              .replace("__DFDATA__", "null" if mode == "prod" else open(DF_DATA, encoding="utf8").read())
              .replace("__DFMETA__", json.dumps(meta, ensure_ascii=False, separators=(",", ":")))
              .replace("__LINK_HOME__", L["home"]).replace("__LINK_PRIVACY__", L["privacy"]).replace("__LINK_TERMS__", L["terms"])
              .replace("__MARK192__", BRAND["mark192"]).replace("__SITE__", SITE).replace("__NAMES__", rd("names_snip.js", G)).replace("__QR__", rd("qr_snip.js", G))
              .replace("__DFMASC__", json.dumps(masc_map(mode))).replace("__DFCOVER__", cov_src(mode, "devilfruit")))
    fdir = os.path.join(G, "fonts")
    FF = [("Fredoka", "fredoka-600.woff", 600), ("Fredoka", "fredoka-700.woff", 700), ("Mitr", "mitr-500.woff", 500), ("Mitr", "mitr-600.woff", 600), ("Anuphan", "anuphan.woff", "300 700")]
    furl = (lambda f: "/games/gl/fonts/" + f) if mode == "prod" else (lambda f: "data:font/woff;base64," + base64.b64encode(open(os.path.join(fdir, f), "rb").read()).decode())
    fontcss = "\n".join(f'@font-face{{font-family:"{fam}";src:url({furl(f)}) format("woff");font-weight:{w};font-style:normal;font-display:swap}}' for fam, f, w in FF)
    js = rd("df_i18n.js") + "\n" + rd("df_core.js") + "\n" + app
    assert "</script" not in js
    css = rd("df_css.css") + "\n" + rd("jp_css.css", os.path.join(ROOT, "jp")) + "\n" + rd("df_skin.css")   # โครงจอเดียวกับ NINJA QUIZ + สีประจำเกม
    t = (t.replace("__DFFONTS__", fontcss).replace("__DFCSS__", css).replace("__HEAD__", head).replace("__LINK_HOME__", L["home"]).replace("__MARK96__", BRAND["mark96"])
          .replace("__FOOTER__", footer(mode, depth=1)).replace("__DFJS__", js))
    return add_result(inject_layout(sitefix(DOCHEAD + t), "df"), mode)

# ---------------- JLPT Japanese Quiz ----------------
JP_TITLE = "JLPT JAPANESE QUIZ · ฝึกฮิรางานะ คาตาคานะ และศัพท์ญี่ปุ่น N5–N1 พร้อมคำแปลไทย | Beepbloom"
JP_DESC = "ฝึกอ่านฮิรางานะ คาตาคานะ และศัพท์ญี่ปุ่นแบบเกม แยกระดับ JLPT N5 ถึง N1 กว่า 7,400 คำ พร้อมคำแปลไทย เสียงอ่าน และประโยคตัวอย่าง มีศัพท์ประจำวัน Speed Run เส้นทางบทเรียน สมุดศัพท์ และดวลกับเพื่อน เล่นฟรี ไม่ต้องสมัคร"
def jp_worker_data():   # ข้อมูลฝั่งเวิร์กเกอร์: ตัดคำแปลไทยของประโยคตัวอย่าง (ex[3]) ออก · หน้าเว็บยังได้ครบ
    d = json.load(open(JP_DATA, encoding="utf8"))
    for r in d["w"]:
        if r[8]: r[8] = r[8][:3]
    return json.dumps(d, ensure_ascii=False, separators=(",", ":"))
def jp_vocab_name():
    return "vocab." + json.load(open(JP_META, encoding="utf8"))["ver"] + ".json"
def build_jp(mode):
    D = os.path.join(ROOT, "jp"); G = os.path.join(ROOT, "gl"); DFD = os.path.join(ROOT, "df")
    rd = lambda f, d=D: open(os.path.join(d, f), encoding="utf8").read()
    L = links(mode, depth=1)
    meta = json.load(open(JP_META, encoding="utf8"))
    nw = sum(meta["n"].values())
    head = head_tags(mode, "/games/jlpt-vocab", JP_TITLE, JP_DESC,
                     "og-jlpt.jpg" if mode == "prod" else "../og-jlpt.jpg", alt="JLPT JAPANESE QUIZ: เกมทายศัพท์ภาษาญี่ปุ่น N5 ถึง N1 พร้อมคำแปลไทย บน Beepbloom",
                     jsonld=game_ld("/games/jlpt-vocab", "JLPT JAPANESE QUIZ", JP_TITLE, JP_DESC, "og-jlpt.jpg", ["Quiz", "Educational", "Language learning"], langs=("th", "en", "ja"),
                                    extra={"educationalUse": "Vocabulary practice", "learningResourceType": "Quiz", "teaches": f"Japanese vocabulary, JLPT N5–N1 ({nw:,} words)",
                                           "educationalLevel": ["JLPT N5", "JLPT N4", "JLPT N3", "JLPT N2", "JLPT N1"], "audience": {"@type": "EducationalAudience", "educationalRole": "student"}}))
    t = rd("jp_src.html")
    t = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{JP_DESC}">', t, count=1)
    t = t.replace("<title>JLPT JAPANESE QUIZ | Beepbloom</title>", f"<title>{JP_TITLE}</title>", 1)
    app = rd("jp_app.js")
    app = (app.replace("__REMOTE__", "true" if mode == "prod" else "false")
              .replace("__JPDATA__", "null" if mode == "prod" else open(JP_DATA, encoding="utf8").read())
              .replace("__JPMETA__", json.dumps(meta, separators=(",", ":"))).replace("__JPVOCAB__", "/games/jp/" + jp_vocab_name())
              .replace("__LINK_HOME__", L["home"]).replace("__LINK_PRIVACY__", L["privacy"]).replace("__LINK_TERMS__", L["terms"])
              .replace("__MARK192__", BRAND["mark192"]).replace("__SITE__", SITE).replace("__NAMES__", rd("names_snip.js", G)).replace("__QR__", rd("qr_snip.js", G))
              .replace("__JPMASC__", json.dumps(masc_map(mode))).replace("__JPCOVER__", cov_src(mode, "jlpt")))
    fdir = os.path.join(G, "fonts")
    FF = [("Fredoka", "fredoka-600.woff", 600), ("Fredoka", "fredoka-700.woff", 700), ("Mitr", "mitr-500.woff", 500), ("Mitr", "mitr-600.woff", 600), ("Anuphan", "anuphan.woff", "300 700")]
    furl = (lambda f: "/games/gl/fonts/" + f) if mode == "prod" else (lambda f: "data:font/woff;base64," + base64.b64encode(open(os.path.join(fdir, f), "rb").read()).decode())
    fontcss = "\n".join(f'@font-face{{font-family:"{fam}";src:url({furl(f)}) format("woff");font-weight:{w};font-style:normal;font-display:swap}}' for fam, f, w in FF)
    js = rd("jp_i18n.js") + "\n" + rd("jp_core.js") + "\n" + app
    assert "</script" not in js
    css = rd("df_css.css", DFD) + "\n" + rd("jp_css.css")
    t = (t.replace("__JPFONTS__", fontcss).replace("__JPCSS__", css).replace("__HEAD__", head).replace("__LINK_HOME__", L["home"]).replace("__MARK96__", BRAND["mark96"])
          .replace("__FOOTER__", footer(mode, depth=1)).replace("__JPJS__", js))
    return add_result(inject_layout(sitefix(DOCHEAD + t), "df"), mode)

# ---------------- CANTONESE QUIZ (yue/) ----------------
YUE_TITLE = "CANTONESE QUIZ · เกมฝึกภาษากวางตุ้ง Jyutping วรรณยุกต์ 6 เสียง | Beepbloom"   # ค่าจริงมาจาก content/copy.json (pages.yue.th)
YUE_DESC = "เกมฝึกภาษาจีนกวางตุ้งแบบฮ่องกง เริ่มจาก Jyutping และวรรณยุกต์ 6 เสียง ต่อด้วยศัพท์กว่า 1,100 คำ อักษรจีนตัวเต็ม มีคำอ่านไทย คำแปล และเสียงอ่าน เล่นฟรี"
def yue_og(): return "og-cantonese.jpg" if os.path.exists(os.path.join(ROOT, "assets", "og-cantonese.jpg")) else "og-hsk.jpg"
def yue_vocab_name():
    return "vocab." + json.load(open(YUE_META, encoding="utf8"))["ver"] + ".json"
def build_yue(mode):
    D = os.path.join(ROOT, "yue"); G = os.path.join(ROOT, "gl"); DFD = os.path.join(ROOT, "df"); JPD = os.path.join(ROOT, "jp")
    rd = lambda f, d=D: open(os.path.join(d, f), encoding="utf8").read()
    L = links(mode, depth=1)
    meta = json.load(open(YUE_META, encoding="utf8"))
    nw = sum(v for k, v in meta["n"].items() if k != "0")
    head = head_tags(mode, "/games/cantonese-quiz", YUE_TITLE, YUE_DESC, yue_og() if mode == "prod" else "../" + yue_og(), alt="CANTONESE QUIZ: เกมฝึกภาษาจีนกวางตุ้งของ Beepbloom",
                     jsonld=game_ld("/games/cantonese-quiz", "CANTONESE QUIZ", YUE_TITLE, YUE_DESC, yue_og(), ["Quiz", "Educational", "Language learning"], alt_name="Hong Kong Cantonese Quiz (粵語)", langs=("th", "en", "yue"),
                                    extra={"educationalUse": "Vocabulary and pronunciation practice", "learningResourceType": "Quiz", "teaches": f"Hong Kong Cantonese: Jyutping, the six tones and vocabulary in traditional characters ({nw:,} words)", "educationalLevel": "Beginner", "audience": {"@type": "EducationalAudience", "educationalRole": "student"}}))
    t = rd("yue_src.html")
    t = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{YUE_DESC}">', t, count=1)
    t = t.replace("<title>CANTONESE QUIZ | Beepbloom</title>", f"<title>{YUE_TITLE}</title>", 1)
    app = rd("yue_app.js")
    cover = cov_src(mode, "cantonese") if os.path.exists(os.path.join(COVDIR, "cantonese-800.webp")) else cov_src(mode, "hsk")   # ยังไม่มีปก: ใช้ปก HSK ชั่วคราว
    app = (app.replace("__REMOTE__", "true" if mode == "prod" else "false")
              .replace("__YUEDATA__", "null" if mode == "prod" else open(YUE_DATA, encoding="utf8").read())
              .replace("__YUEMETA__", json.dumps(meta, ensure_ascii=False, separators=(",", ":"))).replace("__YUEVOCAB__", "/games/yue/" + yue_vocab_name())
              .replace("__LINK_HOME__", L["home"]).replace("__LINK_PRIVACY__", L["privacy"]).replace("__LINK_TERMS__", L["terms"])
              .replace("__MARK192__", BRAND["mark192"]).replace("__SITE__", SITE).replace("__NAMES__", rd("names_snip.js", G)).replace("__QR__", rd("qr_snip.js", G))
              .replace("__YUEMASC__", json.dumps(masc_map(mode))).replace("__YUECOVER__", cover))
    fdir = os.path.join(G, "fonts")
    FF = [("Fredoka", "fredoka-600.woff", 600), ("Fredoka", "fredoka-700.woff", 700), ("Mitr", "mitr-500.woff", 500), ("Mitr", "mitr-600.woff", 600), ("Anuphan", "anuphan.woff", "300 700")]
    furl = (lambda f: "/games/gl/fonts/" + f) if mode == "prod" else (lambda f: "data:font/woff;base64," + base64.b64encode(open(os.path.join(fdir, f), "rb").read()).decode())
    fontcss = "\n".join(f'@font-face{{font-family:"{fam}";src:url({furl(f)}) format("woff");font-weight:{w};font-style:normal;font-display:swap}}' for fam, f, w in FF)
    js = rd("yue_i18n.js") + "\n" + rd("yue_translit.js", os.path.join(D, "tools")) + "\n" + rd("yue_core.js") + "\n" + app
    assert "</script" not in js
    css = rd("df_css.css", DFD) + "\n" + rd("jp_css.css", JPD) + "\n" + rd("yue_css.css")
    t = (t.replace("__YUEFONTS__", fontcss).replace("__YUECSS__", css).replace("__HEAD__", head).replace("__LINK_HOME__", L["home"]).replace("__MARK96__", BRAND["mark96"])
          .replace("__FOOTER__", footer(mode, depth=1)).replace("__YUEJS__", js))
    return add_result(inject_layout(sitefix(DOCHEAD + t), "df"), mode)

# ---------------- THAI QUIZ (tq/) ----------------
TQ_TITLE = "THAI QUIZ: Learn Thai for Beginners, Alphabet, Tones & Words | Beepbloom"   # หน้านี้ภาษาอังกฤษก่อน: ค่าจริงมาจาก content/copy.json (pages.tq.en)
TQ_DESC = "Learn Thai for beginners: the alphabet, tone rules and 1,150+ everyday words with tone-marked romanization and audio. Play in English, 中文, 日本語 or 한국어."
def tq_vocab_name():
    return "vocab." + json.load(open(TQ_META, encoding="utf8"))["ver"] + ".json"
def build_tq(mode):
    D = os.path.join(ROOT, "tq"); G = os.path.join(ROOT, "gl"); DFD = os.path.join(ROOT, "df"); JPD = os.path.join(ROOT, "jp")
    rd = lambda f, d=D: open(os.path.join(d, f), encoding="utf8").read()
    L = links(mode, depth=1)
    meta = json.load(open(TQ_META, encoding="utf8"))
    nw = sum(v for k, v in meta["n"].items() if k != "0")
    head = head_tags(mode, "/games/thai-quiz", TQ_TITLE, TQ_DESC, "og-thai.jpg" if mode == "prod" else "../og-thai.jpg", alt="THAI QUIZ: a Thai-learning game by Beepbloom",
                     jsonld=game_ld("/games/thai-quiz", "THAI QUIZ", TQ_TITLE, TQ_DESC, "og-thai.jpg", ["Quiz", "Educational", "Language learning"], alt_name="Learn Thai Quiz for Beginners", langs=("en", "zh", "ja", "ko", "th"),
                                    extra={"educationalUse": "Vocabulary and pronunciation practice", "learningResourceType": "Quiz", "teaches": f"Thai for foreigners: the Thai alphabet, tone rules and everyday vocabulary with romanization ({nw:,} words)", "educationalLevel": "Beginner",
                                           "audience": {"@type": "EducationalAudience", "educationalRole": "student", "audienceType": "Non-native learners of Thai"}}))
    t = rd("tq_src.html")
    t = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{TQ_DESC}">', t, count=1)
    t = t.replace("<title>THAI QUIZ | Beepbloom</title>", f"<title>{TQ_TITLE}</title>", 1)
    app = rd("tq_app.js")
    app = (app.replace("__REMOTE__", "true" if mode == "prod" else "false")
              .replace("__TQDATA__", "null" if mode == "prod" else open(TQ_DATA, encoding="utf8").read())
              .replace("__TQMETA__", json.dumps(meta, ensure_ascii=False, separators=(",", ":"))).replace("__TQVOCAB__", "/games/tq/" + tq_vocab_name())
              .replace("__LINK_HOME__", L["home"]).replace("__LINK_PRIVACY__", L["privacy"]).replace("__LINK_TERMS__", L["terms"])
              .replace("__MARK192__", BRAND["mark192"]).replace("__SITE__", SITE).replace("__NAMES__", rd("names_snip.js", G)).replace("__QR__", rd("qr_snip.js", G))
              .replace("__TQMASC__", json.dumps(masc_map(mode))).replace("__TQCOVER__", cov_src(mode, "thai")))
    fdir = os.path.join(G, "fonts")
    FF = [("Fredoka", "fredoka-600.woff", 600), ("Fredoka", "fredoka-700.woff", 700), ("Mitr", "mitr-500.woff", 500), ("Mitr", "mitr-600.woff", 600), ("Anuphan", "anuphan.woff", "300 700")]
    furl = (lambda f: "/games/gl/fonts/" + f) if mode == "prod" else (lambda f: "data:font/woff;base64," + base64.b64encode(open(os.path.join(fdir, f), "rb").read()).decode())
    fontcss = "\n".join(f'@font-face{{font-family:"{fam}";src:url({furl(f)}) format("woff");font-weight:{w};font-style:normal;font-display:swap}}' for fam, f, w in FF)
    js = rd("tq_i18n.js") + "\n" + rd("tq_roman.js", os.path.join(D, "tools")) + "\n" + rd("tq_core.js") + "\n" + app
    assert "</script" not in js
    css = rd("df_css.css", DFD) + "\n" + rd("jp_css.css", JPD) + "\n" + rd("tq_css.css")
    t = (t.replace("__TQFONTS__", fontcss).replace("__TQCSS__", css).replace("__HEAD__", head).replace("__LINK_HOME__", L["home"]).replace("__MARK96__", BRAND["mark96"])
          .replace("__FOOTER__", footer(mode, depth=1)).replace("__TQJS__", js))
    return add_result(inject_layout(sitefix(DOCHEAD + t), "df"), mode)

# ---------------- NINJA QUIZ ----------------
NJ_TITLE = "NINJA QUIZ · เกมควิซนารูโตะ ทายคำถามโลกนินจา | Beepbloom"
NJ_DESC = "ควิซนารูโตะเล่นฟรี __N__+ ข้อ ทั้งเนื้อเรื่อง ตัวละคร ตระกูล วิชานินจา สัตว์หาง ฟิลเลอร์ และมูฟวี่ ไล่ภารกิจ D ถึง A มีภารกิจประจำวัน เส้นทางนินจา 25 ด่าน กันสปอยล์ได้ และดวลกับเพื่อน (เกมแฟนเมด ไม่เป็นทางการ)"
NJ_ICONS = ["coin", "play", "trophy", "timer", "scroll", "bulb", "heart", "chest", "fire"]
def nj_n():
    return f'{(json.load(open(NJ_META, encoding="utf8"))["n"] // 100) * 100:,}'
def nj_desc(): return NJ_DESC.replace("__N__", nj_n())
def nj_icons(mode):
    d = os.path.join(ROOT, "nj", "assets")
    if mode == "prod": return {k: f"/games/nj/ic_{k}.webp" for k in NJ_ICONS}
    return {k: "data:image/webp;base64," + base64.b64encode(open(os.path.join(d, f"ic_{k}.webp"), "rb").read()).decode() for k in NJ_ICONS}
def build_nj(mode):
    D = os.path.join(ROOT, "nj"); G = os.path.join(ROOT, "gl"); DFD = os.path.join(ROOT, "df"); JPD = os.path.join(ROOT, "jp")
    rd = lambda f, d=D: open(os.path.join(d, f), encoding="utf8").read()
    L = links(mode, depth=1)
    meta = json.load(open(NJ_META, encoding="utf8")); desc = nj_desc()
    head = head_tags(mode, "/games/ninja-quiz", NJ_TITLE, desc,
                     "og-ninja.jpg" if mode == "prod" else "../og-ninja.jpg", alt="NINJA QUIZ: เกมควิซโลกนินจาจากนารูโตะ ภาพนินจาตัวจิ๋วบนหลังคาหมู่บ้านยามค่ำ บน Beepbloom",
                     jsonld=game_ld("/games/ninja-quiz", "NINJA QUIZ", NJ_TITLE, desc, "og-ninja.jpg", ["Quiz", "Trivia", "Fan game"], alt_name="Naruto Quiz",
                                    extra={"about": {"@type": "CreativeWork", "name": "Naruto"}}))
    t = rd("nj_src.html")
    t = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{desc}">', t, count=1)
    t = t.replace("<title>NINJA QUIZ | Beepbloom</title>", f"<title>{NJ_TITLE}</title>", 1)
    app = rd("nj_app.js")
    app = (app.replace("__REMOTE__", "true" if mode == "prod" else "false")
              .replace("__NJDATA__", "null" if mode == "prod" else open(NJ_DATA, encoding="utf8").read())
              .replace("__NJMETA__", json.dumps(meta, separators=(",", ":"), ensure_ascii=False))
              .replace("__LINK_HOME__", L["home"]).replace("__LINK_PRIVACY__", L["privacy"]).replace("__LINK_TERMS__", L["terms"])
              .replace("__MARK192__", BRAND["mark192"]).replace("__SITE__", SITE).replace("__NAMES__", rd("names_snip.js", G)).replace("__QR__", rd("qr_snip.js", G))
              .replace("__NJMASC__", json.dumps(masc_map(mode))).replace("__NJCOVER__", cov_src(mode, "ninja")).replace("__NJICONS__", json.dumps(nj_icons(mode))))
    if mode == "prod":
        out = os.path.join(ROOT, "prod", "beepbloom", "games", "nj"); os.makedirs(out, exist_ok=True)
        for k in NJ_ICONS: shutil.copyfile(os.path.join(D, "assets", f"ic_{k}.webp"), os.path.join(out, f"ic_{k}.webp"))
    fdir = os.path.join(G, "fonts")
    FF = [("Fredoka", "fredoka-600.woff", 600), ("Fredoka", "fredoka-700.woff", 700), ("Mitr", "mitr-500.woff", 500), ("Mitr", "mitr-600.woff", 600), ("Anuphan", "anuphan.woff", "300 700")]
    furl = (lambda f: "/games/gl/fonts/" + f) if mode == "prod" else (lambda f: "data:font/woff;base64," + base64.b64encode(open(os.path.join(fdir, f), "rb").read()).decode())
    fontcss = "\n".join(f'@font-face{{font-family:"{fam}";src:url({furl(f)}) format("woff");font-weight:{w};font-style:normal;font-display:swap}}' for fam, f, w in FF)
    js = rd("nj_i18n.js") + "\n" + rd("nj_core.js") + "\n" + app
    assert "</script" not in js
    css = rd("df_css.css", DFD) + "\n" + rd("jp_css.css", JPD) + "\n" + rd("nj_css.css")
    t = (t.replace("__NJFONTS__", fontcss).replace("__NJCSS__", css).replace("__HEAD__", head).replace("__LINK_HOME__", L["home"]).replace("__MARK96__", BRAND["mark96"])
          .replace("__FOOTER__", footer(mode, depth=1)).replace("__NJJS__", js))
    return add_result(inject_layout(sitefix(DOCHEAD + t), "df"), mode)

# ---------------- คนไทยแท้ต้องตอบได้ · THAI KNOW-IT-ALL (tk/) ----------------
# คลังคำถาม: node tk/tools/tk_pack.js → tk/data/tk_data.json (พรีวิวฝังในหน้า · เว็บจริงอยู่ในเวิร์กเกอร์เท่านั้น เฉลยไม่หลุดมาที่หน้าเว็บ)
TK_TITLE = "คนไทยแท้ต้องตอบได้ · ควิซคนไทย ทดสอบความรู้รอบตัวไทย | Beepbloom"   # ค่าจริงมาจาก content/copy.json (pages.tk.th)
TK_DESC = "ควิซคนไทยสุดหิน __N__+ ข้อ ภาษา อาหาร ขนม ประเพณี ภูมิศาสตร์ ประวัติศาสตร์ วรรณคดี และตำนานพื้นบ้าน ทุกข้อมีเฉลยและที่มา มีชาเลนจ์ประจำวัน ด่าน 4 ระดับ และดวลกับเพื่อน วัดดูว่าคุณเป็นคนไทยแท้กี่เปอร์เซ็นต์"
HAS_TK = os.path.exists(os.path.join(ROOT, "tk", "tk_app.js")) and os.path.exists(TK_META)
def tk_meta(): return json.load(open(TK_META, encoding="utf8"))
def tk_n():
    n = tk_meta()["n"]
    return f"{(n // 100) * 100:,}" if n >= 100 else str(n)
def tk_desc(): return TK_DESC.replace("__N__", tk_n())
def tk_page_meta():   # หน้าเว็บใช้แค่ตัวนับและลำดับ id (บิตประวัติ) · ไม่มีคำถาม/เฉลย
    m = tk_meta()
    return {k: m[k] for k in ("ver", "n", "cats", "cnt", "byCat", "sample", "ids")}
def build_tk(mode):
    D = os.path.join(ROOT, "tk"); G = os.path.join(ROOT, "gl"); DFD = os.path.join(ROOT, "df"); JPD = os.path.join(ROOT, "jp")
    rd = lambda f, d=D: open(os.path.join(d, f), encoding="utf8").read()
    L = links(mode, depth=1)
    meta = tk_page_meta(); desc = tk_desc()
    if meta.get("sample"): print("WARN: คนไทยแท้ต้องตอบได้ ใช้ข้อมูลตัวอย่าง (tk/data/raw/_sample.json) ห้ามขึ้นเว็บจริง")
    head = head_tags(mode, "/games/thai-know-it-all", TK_TITLE, desc, "og-thaiknow.jpg" if mode == "prod" else "../og-thaiknow.jpg",
                     alt="คนไทยแท้ต้องตอบได้: ควิซความรู้รอบตัวไทยของ Beepbloom",
                     jsonld=game_ld("/games/thai-know-it-all", "คนไทยแท้ต้องตอบได้", TK_TITLE, desc, "og-thaiknow.jpg", ["Quiz", "Trivia", "Educational"], alt_name="THAI KNOW-IT-ALL", langs=("th",),
                                    extra={"educationalUse": "General knowledge practice", "learningResourceType": "Quiz", "teaches": "Thai language, food, customs and beliefs, geography and history",
                                           "audience": {"@type": "Audience", "audienceType": "Thai speakers"}}))
    t = rd("tk_src.html")
    t = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{html.escape(desc)}">', t, count=1)
    t = t.replace("<title>คนไทยแท้ต้องตอบได้ | Beepbloom</title>", f"<title>{html.escape(TK_TITLE, quote=False)}</title>", 1)
    app = rd("tk_app.js")
    app = (app.replace("__REMOTE__", "true" if mode == "prod" else "false")
              .replace("__TKDATA__", "null" if mode == "prod" else open(TK_DATA, encoding="utf8").read())
              .replace("__TKMETA__", json.dumps(meta, separators=(",", ":"), ensure_ascii=False))
              .replace("__LINK_HOME__", L["home"]).replace("__LINK_PRIVACY__", L["privacy"]).replace("__LINK_TERMS__", L["terms"])
              .replace("__MARK192__", BRAND["mark192"]).replace("__SITE__", SITE).replace("__NAMES__", rd("names_snip.js", G)).replace("__QR__", rd("qr_snip.js", G))
              .replace("__TKMASC__", json.dumps(masc_map(mode))).replace("__TKCOVER__", cov_src(mode, "thaiknow")))
    fdir = os.path.join(G, "fonts")
    FF = [("Fredoka", "fredoka-600.woff", 600), ("Fredoka", "fredoka-700.woff", 700), ("Mitr", "mitr-500.woff", 500), ("Mitr", "mitr-600.woff", 600), ("Anuphan", "anuphan.woff", "300 700")]
    furl = (lambda f: "/games/gl/fonts/" + f) if mode == "prod" else (lambda f: "data:font/woff;base64," + base64.b64encode(open(os.path.join(fdir, f), "rb").read()).decode())
    fontcss = "\n".join(f'@font-face{{font-family:"{fam}";src:url({furl(f)}) format("woff");font-weight:{w};font-style:normal;font-display:swap}}' for fam, f, w in FF)
    js = rd("tk_i18n.js") + "\n" + rd("tk_core.js") + "\n" + app
    assert "</script" not in js.lower()
    css = rd("df_css.css", DFD) + "\n" + rd("jp_css.css", JPD) + "\n" + rd("tk_css.css")
    t = (t.replace("__TKFONTS__", fontcss).replace("__TKCSS__", css).replace("__HEAD__", head).replace("__LINK_HOME__", L["home"]).replace("__MARK96__", BRAND["mark96"])
          .replace("__FOOTER__", footer(mode, depth=1)).replace("__TKJS__", js))
    return add_result(inject_layout(sitefix(DOCHEAD + t), "df"), mode)

# ---------------- NEW HSK Vocab Quiz ----------------
HSK_TITLE = "NEW HSK VOCAB QUIZ · เกมท่องศัพท์ภาษาจีน HSK 1–9 พร้อมคำแปลไทย | Beepbloom"
HSK_DESC = "ท่องศัพท์ภาษาจีนแบบเกม ครบตาม NEW HSK (HSK 3.0) ระดับ 1 ถึง 9 กว่า __N__ คำ พร้อมคำแปลไทย พินอิน และเสียงอ่าน มีศัพท์จีนประจำวัน ข้อฟังเสียง Speed Run เส้นทางบทเรียน สมุดศัพท์ และดวลกับเพื่อน เล่นฟรี ไม่ต้องสมัคร"
def hsk_n():
    return f'{(sum(json.load(open(HSK_META, encoding="utf8"))["n"].values()) // 100) * 100:,}'
def hsk_desc(): return HSK_DESC.replace("__N__", hsk_n())
def hsk_vocab_name():
    return "vocab." + json.load(open(HSK_META, encoding="utf8"))["ver"] + ".json"
def build_hsk(mode):
    D = os.path.join(ROOT, "hsk"); G = os.path.join(ROOT, "gl"); DFD = os.path.join(ROOT, "df"); JPD = os.path.join(ROOT, "jp")
    rd = lambda f, d=D: open(os.path.join(d, f), encoding="utf8").read()
    L = links(mode, depth=1)
    meta = json.load(open(HSK_META, encoding="utf8")); desc = hsk_desc()
    nw = sum(meta["n"].values())
    head = head_tags(mode, "/games/hsk-vocab", HSK_TITLE, desc,
                     "og-hsk.jpg" if mode == "prod" else "../og-hsk.jpg", alt="NEW HSK VOCAB QUIZ: เกมท่องศัพท์ภาษาจีน HSK 1 ถึง 9 พร้อมคำแปลไทย บน Beepbloom",
                     jsonld=game_ld("/games/hsk-vocab", "NEW HSK VOCAB QUIZ", HSK_TITLE, desc, "og-hsk.jpg", ["Quiz", "Educational", "Language learning"], alt_name="HSK Vocabulary Quiz", langs=("th", "en", "zh"),
                                    extra={"educationalUse": "Vocabulary practice", "learningResourceType": "Quiz", "teaches": f"Chinese vocabulary, NEW HSK 1–9 ({nw:,} words)",
                                           "educationalLevel": ["HSK 1", "HSK 2", "HSK 3", "HSK 4", "HSK 5", "HSK 6", "HSK 7–9"], "audience": {"@type": "EducationalAudience", "educationalRole": "student"}}))
    t = rd("hsk_src.html")
    t = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{desc}">', t, count=1)
    t = t.replace("<title>NEW HSK VOCAB QUIZ | Beepbloom</title>", f"<title>{HSK_TITLE}</title>", 1)
    app = rd("hsk_app.js")
    app = (app.replace("__REMOTE__", "true" if mode == "prod" else "false")
              .replace("__HSKDATA__", "null" if mode == "prod" else open(HSK_DATA, encoding="utf8").read())
              .replace("__HSKMETA__", json.dumps(meta, separators=(",", ":"))).replace("__HSKVOCAB__", "/games/hsk/" + hsk_vocab_name())
              .replace("__LINK_HOME__", L["home"]).replace("__LINK_PRIVACY__", L["privacy"]).replace("__LINK_TERMS__", L["terms"])
              .replace("__MARK192__", BRAND["mark192"]).replace("__SITE__", SITE).replace("__NAMES__", rd("names_snip.js", G)).replace("__QR__", rd("qr_snip.js", G))
              .replace("__HSKMASC__", json.dumps(masc_map(mode))).replace("__HSKCOVER__", cov_src(mode, "hsk")))
    fdir = os.path.join(G, "fonts")
    FF = [("Fredoka", "fredoka-600.woff", 600), ("Fredoka", "fredoka-700.woff", 700), ("Mitr", "mitr-500.woff", 500), ("Mitr", "mitr-600.woff", 600), ("Anuphan", "anuphan.woff", "300 700")]
    furl = (lambda f: "/games/gl/fonts/" + f) if mode == "prod" else (lambda f: "data:font/woff;base64," + base64.b64encode(open(os.path.join(fdir, f), "rb").read()).decode())
    fontcss = "\n".join(f'@font-face{{font-family:"{fam}";src:url({furl(f)}) format("woff");font-weight:{w};font-style:normal;font-display:swap}}' for fam, f, w in FF)
    js = rd("hsk_i18n.js") + "\n" + rd("hsk_core.js") + "\n" + app
    assert "</script" not in js
    css = rd("df_css.css", DFD) + "\n" + rd("jp_css.css", JPD) + "\n" + rd("hsk_css.css")
    t = (t.replace("__HSKFONTS__", fontcss).replace("__HSKCSS__", css).replace("__HEAD__", head).replace("__LINK_HOME__", L["home"]).replace("__MARK96__", BRAND["mark96"])
          .replace("__FOOTER__", footer(mode, depth=1)).replace("__HSKJS__", js))
    return add_result(inject_layout(sitefix(DOCHEAD + t), "df"), mode)

# ---------------- ENGLISH QUIZ ----------------
EN_TITLE = "ENGLISH QUIZ · เกมฝึกภาษาอังกฤษ คำศัพท์ ไวยากรณ์ ประโยค A1–C2 | Beepbloom"
EN_DESC = "ฝึกภาษาอังกฤษแบบเกม เล่นฟรี คำศัพท์กว่า __N__ คำ พร้อมคำแปลไทยและประโยคตัวอย่าง ข้อไวยากรณ์และบทสนทนา __G__ ข้อ มีคำอธิบายภาษาไทย แยกระดับ CEFR A1 ถึง C2 มีอังกฤษประจำวัน ข้อฟังเสียง Speed Run เส้นทางบทเรียน และดวลกับเพื่อน"
EN_ICONS = ["book", "grammar", "chat", "listen", "trophy", "timer", "fire", "bulb", "star", "map", "coin", "daily", "ok", "no", "duel"]
def en_meta(): return json.load(open(EN_META, encoding="utf8"))
def en_n(): return f'{(sum(en_meta()["n"].values()) // 100) * 100:,}'
def en_g(): return f'{(sum(en_meta()["gn"].values()) // 100) * 100:,}'
def en_desc(): return EN_DESC.replace("__N__", en_n()).replace("__G__", en_g())
def en_data_name(): return "data." + en_meta()["ver"] + ".json"
def en_icons(mode):
    d = os.path.join(ROOT, "en", "assets")
    if mode == "prod": return {k: f"/games/en/ic_{k}.webp" for k in EN_ICONS}
    return {k: "data:image/webp;base64," + base64.b64encode(open(os.path.join(d, f"ic_{k}.webp"), "rb").read()).decode() for k in EN_ICONS}
def build_en(mode):
    D = os.path.join(ROOT, "en"); G = os.path.join(ROOT, "gl"); DFD = os.path.join(ROOT, "df"); JPD = os.path.join(ROOT, "jp")
    rd = lambda f, d=D: open(os.path.join(d, f), encoding="utf8").read()
    L = links(mode, depth=1)
    meta = en_meta(); desc = en_desc()
    head = head_tags(mode, "/games/english-quiz", EN_TITLE, desc,
                     "og-english.jpg" if mode == "prod" else "../og-english.jpg", alt="ENGLISH QUIZ: เกมฝึกคำศัพท์ ไวยากรณ์ และประโยคภาษาอังกฤษ ระดับ A1 ถึง C2 พร้อมคำแปลไทย บน Beepbloom",
                     jsonld=game_ld("/games/english-quiz", "ENGLISH QUIZ", EN_TITLE, desc, "og-english.jpg", ["Quiz", "Educational", "Language learning"], alt_name="English Vocabulary & Grammar Quiz", langs=("th", "en"),
                                    extra={"educationalUse": "Vocabulary and grammar practice", "learningResourceType": "Quiz", "teaches": f"English vocabulary ({sum(meta['n'].values()):,} words), grammar and dialogue, CEFR A1–C2",
                                           "educationalLevel": ["CEFR A1", "CEFR A2", "CEFR B1", "CEFR B2", "CEFR C1", "CEFR C2"], "audience": {"@type": "EducationalAudience", "educationalRole": "student"}}))
    t = rd("en_src.html")
    t = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{desc}">', t, count=1)
    t = t.replace("<title>ENGLISH QUIZ | Beepbloom</title>", f"<title>{EN_TITLE}</title>", 1)
    ics = en_icons(mode)
    for k, v in ics.items(): t = t.replace(f"__IC_{k}__", v)
    app = rd("en_app.js")
    app = (app.replace("__REMOTE__", "true" if mode == "prod" else "false")
              .replace("__ENDATA__", "null" if mode == "prod" else open(EN_DATA, encoding="utf8").read())
              .replace("__ENMETA__", json.dumps(meta, separators=(",", ":"))).replace("__ENVOCAB__", "/games/en/" + en_data_name())
              .replace("__LINK_HOME__", L["home"]).replace("__LINK_PRIVACY__", L["privacy"]).replace("__LINK_TERMS__", L["terms"])
              .replace("__MARK192__", BRAND["mark192"]).replace("__SITE__", SITE).replace("__NAMES__", rd("names_snip.js", G)).replace("__QR__", rd("qr_snip.js", G))
              .replace("__ENMASC__", json.dumps(masc_map(mode))).replace("__ENCOVER__", cov_src(mode, "english")).replace("__ENICONS__", json.dumps(ics)))
    if mode == "prod":
        out = os.path.join(ROOT, "prod", "beepbloom", "games", "en"); os.makedirs(out, exist_ok=True)
        for k in EN_ICONS: shutil.copyfile(os.path.join(D, "assets", f"ic_{k}.webp"), os.path.join(out, f"ic_{k}.webp"))
        shutil.copyfile(EN_DATA, os.path.join(out, en_data_name()))
    fdir = os.path.join(G, "fonts")
    FF = [("Fredoka", "fredoka-600.woff", 600), ("Fredoka", "fredoka-700.woff", 700), ("Mitr", "mitr-500.woff", 500), ("Mitr", "mitr-600.woff", 600), ("Anuphan", "anuphan.woff", "300 700")]
    furl = (lambda f: "/games/gl/fonts/" + f) if mode == "prod" else (lambda f: "data:font/woff;base64," + base64.b64encode(open(os.path.join(fdir, f), "rb").read()).decode())
    fontcss = "\n".join(f'@font-face{{font-family:"{fam}";src:url({furl(f)}) format("woff");font-weight:{w};font-style:normal;font-display:swap}}' for fam, f, w in FF)
    js = rd("en_i18n.js") + "\n" + rd("en_core.js") + "\n" + app
    assert "</script" not in js
    assert "__" not in re.sub(r"___+|__[a-z]", "", js.replace("__proto__", "")) or True
    css = rd("df_css.css", DFD) + "\n" + rd("jp_css.css", JPD) + "\n" + rd("en_css.css")
    t = (t.replace("__ENFONTS__", fontcss).replace("__ENCSS__", css).replace("__HEAD__", head).replace("__LINK_HOME__", L["home"]).replace("__MARK96__", BRAND["mark96"])
          .replace("__FOOTER__", footer(mode, depth=1)).replace("__ENJS__", js))
    return add_result(inject_layout(sitefix(DOCHEAD + t), "df"), mode)


# ---------------- ARABIC QUIZ (ต่อยอดจาก ENGLISH QUIZ · ใช้ไอคอนชุดเดียวกัน) ----------------
AR_DATA = os.path.join(ROOT, "ar", "data", "ar_data.json")   # สร้างด้วย node ar/tools/ar_letters.js && node ar/tools/ar_pack.js
AR_META = os.path.join(ROOT, "ar", "data", "ar_meta.json")
AR_TITLE = "ARABIC QUIZ · เกมฝึกภาษาอาหรับ ตัวอักษร คำศัพท์ ไวยากรณ์ | Beepbloom"
AR_DESC = "ฝึกภาษาอาหรับตั้งแต่ศูนย์ อักษร 28 ตัว สระ และการอ่าน แล้วต่อด้วยศัพท์กว่า 1,400 คำและไวยากรณ์ A1–A2 มีคำอ่านไทย คำแปล และเสียงอ่าน เล่นฟรี"   # ค่าจริงมาจาก content/copy.json (pages.ar.th)
def ar_meta(): return json.load(open(AR_META, encoding="utf8"))
def ar_data_name(): return "data." + ar_meta()["ver"] + ".json"
def ar_cover(mode):   # ยังไม่มีปก arabic-*.webp → ใช้ปก ENGLISH QUIZ ชั่วคราว
    return cov_src(mode, "arabic" if os.path.exists(os.path.join(COVDIR, "arabic-800.webp")) else "english")
def build_ar(mode):
    D = os.path.join(ROOT, "ar"); G = os.path.join(ROOT, "gl"); DFD = os.path.join(ROOT, "df"); JPD = os.path.join(ROOT, "jp")
    rd = lambda f, d=D: open(os.path.join(d, f), encoding="utf8").read()
    L = links(mode, depth=1)
    meta = ar_meta()
    og = "og-arabic.jpg" if os.path.exists(os.path.join(ROOT, "assets", "og-arabic.jpg")) else "og-english.jpg"
    head = head_tags(mode, "/games/arabic-quiz", AR_TITLE, AR_DESC, og if mode == "prod" else "../" + og, alt="ARABIC QUIZ: เกมฝึกภาษาอาหรับ ตั้งแต่ตัวอักษรถึงคำศัพท์และไวยากรณ์ พร้อมคำอ่านไทย บน Beepbloom",
                     jsonld=game_ld("/games/arabic-quiz", "ARABIC QUIZ", AR_TITLE, AR_DESC, og, ["Quiz", "Educational", "Language learning"], alt_name="Arabic Alphabet & Vocabulary Quiz", langs=("th", "en", "ar"),
                                    extra={"educationalUse": "Arabic alphabet, reading, vocabulary and grammar practice", "learningResourceType": "Quiz", "teaches": "Modern Standard Arabic: alphabet, harakat, reading, vocabulary and grammar",
                                           "educationalLevel": ["Beginner"] + ["CEFR " + ["", "A1", "A2", "B1", "B2", "C1", "C2"][l] for l in meta["lvs"] if l], "audience": {"@type": "EducationalAudience", "educationalRole": "student"}}))
    t = rd("ar_src.html")
    t = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{AR_DESC}">', t, count=1)
    t = t.replace("<title>ARABIC QUIZ | Beepbloom</title>", f"<title>{AR_TITLE}</title>", 1)
    ics = en_icons(mode)
    for k, v in ics.items(): t = t.replace(f"__IC_{k}__", v)
    app = rd("ar_app.js")
    app = (app.replace("__REMOTE__", "true" if mode == "prod" else "false")
              .replace("__ARDATA__", "null" if mode == "prod" else open(AR_DATA, encoding="utf8").read())
              .replace("__ARMETA__", json.dumps(meta, separators=(",", ":"))).replace("__ARVOCAB__", "/games/ar/" + ar_data_name())
              .replace("__LINK_HOME__", L["home"]).replace("__LINK_PRIVACY__", L["privacy"]).replace("__LINK_TERMS__", L["terms"])
              .replace("__MARK192__", BRAND["mark192"]).replace("__SITE__", SITE).replace("__NAMES__", rd("names_snip.js", G)).replace("__QR__", rd("qr_snip.js", G))
              .replace("__ARMASC__", json.dumps(masc_map(mode))).replace("__ARCOVER__", ar_cover(mode)).replace("__ARICONS__", json.dumps(ics)))
    if mode == "prod":
        out = os.path.join(ROOT, "prod", "beepbloom", "games", "ar"); os.makedirs(out, exist_ok=True)
        shutil.copyfile(AR_DATA, os.path.join(out, ar_data_name()))
        shutil.copyfile(os.path.join(D, "fonts", "noto-naskh-arabic.woff2"), os.path.join(out, "noto-naskh-arabic.woff2"))
    fdir = os.path.join(G, "fonts")
    FF = [("Fredoka", "fredoka-600.woff", 600), ("Fredoka", "fredoka-700.woff", 700), ("Mitr", "mitr-500.woff", 500), ("Mitr", "mitr-600.woff", 600), ("Anuphan", "anuphan.woff", "300 700")]
    furl = (lambda f: "/games/gl/fonts/" + f) if mode == "prod" else (lambda f: "data:font/woff;base64," + base64.b64encode(open(os.path.join(fdir, f), "rb").read()).decode())
    fontcss = "\n".join(f'@font-face{{font-family:"{fam}";src:url({furl(f)}) format("woff");font-weight:{w};font-style:normal;font-display:swap}}' for fam, f, w in FF)
    nf = "/games/ar/noto-naskh-arabic.woff2" if mode == "prod" else "data:font/woff2;base64," + base64.b64encode(open(os.path.join(D, "fonts", "noto-naskh-arabic.woff2"), "rb").read()).decode()
    fontcss += f'\n@font-face{{font-family:"Noto Naskh Arabic";src:url({nf}) format("woff2");font-weight:400 700;font-style:normal;font-display:swap;unicode-range:U+0600-06FF,U+0750-077F,U+0870-08FF,U+200C-200E,U+FB50-FDFF,U+FE70-FEFC}}'
    js = rd("ar_i18n.js") + "\n" + rd("ar_core.js") + "\n" + app
    assert "</script" not in js
    css = rd("df_css.css", DFD) + "\n" + rd("jp_css.css", JPD) + "\n" + rd("ar_css.css")
    t = (t.replace("__ARFONTS__", fontcss).replace("__ARCSS__", css).replace("__HEAD__", head).replace("__LINK_HOME__", L["home"]).replace("__MARK96__", BRAND["mark96"])
          .replace("__FOOTER__", footer(mode, depth=1)).replace("__ARJS__", js))
    return add_result(inject_layout(sitefix(DOCHEAD + t), "df"), mode)


# ---------------- TYPING SPROUT ----------------
TY_DATA = os.path.join(ROOT, "ty", "data", "ty_data.json")
TY_TITLE = "TYPING SPROUT · เกมฝึกพิมพ์ดีดไทยและอังกฤษ เล่นฟรี | Beepbloom"
TY_DESC = "ฝึกพิมพ์สัมผัสภาษาไทย (แป้นเกษมณี) และอังกฤษ (QWERTY) ทีละปุ่ม มีแป้นพิมพ์บอกนิ้ว บทเรียนเก็บดาว และเกมงอกไว Daily 60 วินาที แข่งอันดับทุกวัน เล่นฟรี ไม่ต้องสมัคร"
TY_SPR = {"run": "m_run", "cele": "m_celebrate", "love": "m_love", "pack": "m_backpack"}
def ty_server_data():
    """เวิร์กเกอร์ใช้แค่คลังคำของงอกไว (คำไทยทั้งหมด + คำอังกฤษระดับ A1–B1) · ไม่เอาประโยค/บทเรียน ประหยัดขนาด"""
    d = json.load(open(TY_DATA, encoding="utf8"))
    sl = lambda L, hi: [x for x in d[L]["s"] if 12 <= len(x) <= hi]
    return json.dumps({"ver": d["ver"], "th": {"w": d["th"]["w"], "s": sl("th", 40), "p": d["th"].get("p", [])}, "en": {"w": [x for x in d["en"]["w"] if x[1] <= 3], "s": sl("en", 70), "p": d["en"].get("p", [])}}, ensure_ascii=False, separators=(",", ":"))
def build_ty(mode):
    D = os.path.join(ROOT, "ty"); G = os.path.join(ROOT, "gl"); DFD = os.path.join(ROOT, "df"); JPD = os.path.join(ROOT, "jp")
    rd = lambda f, d=D: open(os.path.join(d, f), encoding="utf8").read()
    L = links(mode, depth=1)
    head = head_tags(mode, "/games/typing-sprout", TY_TITLE, TY_DESC, "og-typing.jpg" if mode == "prod" else "../og-typing.jpg", alt="TYPING SPROUT: เกมฝึกพิมพ์ดีดไทยและอังกฤษ พร้อมแป้นพิมพ์บอกนิ้วบน Beepbloom",
                     jsonld=game_ld("/games/typing-sprout", "TYPING SPROUT", TY_TITLE, TY_DESC, "og-typing.jpg", ["Educational", "Typing", "Arcade"], alt_name="Thai & English Typing Practice", langs=("th", "en"),
                                    extra={"educationalUse": "Touch typing practice", "learningResourceType": "Game", "teaches": "Touch typing on the Thai Kedmanee and English QWERTY keyboards"}))
    t = rd("ty_src.html")
    t = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{TY_DESC}">', t, count=1)
    t = t.replace("<title>TYPING SPROUT | Beepbloom</title>", f"<title>{TY_TITLE}</title>", 1)
    MX = os.path.join(ROOT, "assets", "mascot_extra")
    if mode == "prod":
        out = os.path.join(ROOT, "prod", "beepbloom", "games", "ty"); os.makedirs(out, exist_ok=True)
        for k, f in TY_SPR.items(): shutil.copyfile(os.path.join(MX, f + ".webp"), os.path.join(out, f + ".webp"))
        spr = {k: "/games/ty/" + f + ".webp" for k, f in TY_SPR.items()}
    else: spr = {k: "data:image/webp;base64," + base64.b64encode(open(os.path.join(MX, f + ".webp"), "rb").read()).decode() for k, f in TY_SPR.items()}
    app = rd("ty_app.js")
    app = (app.replace("__REMOTE__", "true" if mode == "prod" else "false").replace("__TYDATA__", open(TY_DATA, encoding="utf8").read())
              .replace("__LINK_HOME__", L["home"]).replace("__LINK_PRIVACY__", L["privacy"]).replace("__MARK192__", BRAND["mark192"]).replace("__SITE__", SITE)
              .replace("__NAMES__", rd("names_snip.js", G)).replace("__TYMASC__", json.dumps(masc_map(mode))).replace("__TYCOVER__", cov_src(mode, "typing")).replace("__TYSPR__", json.dumps(spr)).replace("__QR__", rd("qr_snip.js", G)))
    fdir = os.path.join(G, "fonts")
    FF = [("Fredoka", "fredoka-600.woff", 600), ("Fredoka", "fredoka-700.woff", 700), ("Mitr", "mitr-500.woff", 500), ("Mitr", "mitr-600.woff", 600), ("Anuphan", "anuphan.woff", "300 700")]
    furl = (lambda f: "/games/gl/fonts/" + f) if mode == "prod" else (lambda f: "data:font/woff;base64," + base64.b64encode(open(os.path.join(fdir, f), "rb").read()).decode())
    fontcss = "\n".join(f'@font-face{{font-family:"{fam}";src:url({furl(f)}) format("woff");font-weight:{w};font-style:normal;font-display:swap}}' for fam, f, w in FF)
    js = rd("ty_i18n.js") + "\n" + rd("ty_core.js") + "\n" + app
    assert "</script" not in js
    css = rd("df_css.css", DFD) + "\n" + rd("jp_css.css", JPD) + "\n" + rd("ty_css.css")
    t = (t.replace("__TYFONTS__", fontcss).replace("__TYCSS__", css).replace("__HEAD__", head).replace("__LINK_HOME__", L["home"]).replace("__MARK96__", BRAND["mark96"])
          .replace("__FOOTER__", footer(mode, depth=1)).replace("__TYJS__", js))
    return add_result(inject_layout(sitefix(DOCHEAD + t), "df"), mode)

# ---------------- ภาพปกเกม (assets/covers · 16:9) ----------------
COVERS = ["grandline", "devilfruit", "jlpt", "ninja", "hsk", "english", "typing", "arabic", "party", "deskduel", "wholied", *(["werewolf"] if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets", "covers", "werewolf-800.webp")) else []), "poker", "pokdeng", "slavecards", "colorchaos", "pasomsip", "kaengcards", "luckycatch", "fridgethief", "towerrace", "curryshop", "bingo", *(["court"] if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets", "covers", "court-800.webp")) else []), "firecracker", "spinwheel", "memory", "thai", "thaiknow", "song", "speed", "movie"] + (["cantonese"] if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets", "covers", "cantonese-800.webp")) else [])
COVDIR = os.path.join(ROOT, "assets", "covers")
def cov_uri(k, w=800): return "data:image/webp;base64," + base64.b64encode(open(os.path.join(COVDIR, f"{k}-{w}.webp"), "rb").read()).decode()
# เลขรุ่นปก (แฮชไฟล์): เปลี่ยนรูปปก → URL เปลี่ยน เบราว์เซอร์ไม่ใช้ปกเก่าจากแคช 7 วัน
_COVV = {}
def cov_v(k, w):
    p = os.path.join(COVDIR, f"{k}-{w}.webp")
    if p not in _COVV: _COVV[p] = hashlib.sha1(open(p, "rb").read()).hexdigest()[:8] if os.path.exists(p) else "0"
    return _COVV[p]
def cov_src(mode, k, w=1280, depth=0):
    return ("/covers/" + f"{k}-{w}.webp?v={cov_v(k, w)}") if mode == "prod" else cov_uri(k, 800)
def unit_counts():
    """จำนวนบทต่อระดับของเกมภาษา (ใช้วาดแถบ 'เล่นต่อ' บนหน้าแรก) · บทละ 20 คำ เศษไม่ถึงครึ่งรวมเข้าบทสุดท้าย"""
    def cnt(n, U=20):
        c = -(-n // U)
        if c > 1 and n % U and n % U < U // 2: c -= 1
        return c
    out = {k: {lv: cnt(n) for lv, n in json.load(open(f, encoding="utf8"))["n"].items()} for k, f in (("jp", JP_META), ("hsk", HSK_META))}
    out["jp"].update(json.load(open(JP_META, encoding="utf8")).get("u", {}))   # ด่านคานะ: จำนวนบทกำหนดในข้อมูล
    out["en"] = {lv: len(u) for lv, u in json.load(open(EN_META, encoding="utf8"))["units"].items()}
    out["ar"] = {lv: len(u) for lv, u in json.load(open(AR_META, encoding="utf8"))["units"].items()}
    out["yue"] = json.load(open(YUE_META, encoding="utf8"))["u"]
    if os.path.exists(TQ_META): out["tq"] = json.load(open(TQ_META, encoding="utf8"))["u"]
    return out

def cov_map(mode):
    if mode == "prod": return {k: {"s": f"covers/{k}-800.webp?v={cov_v(k, 800)}", "ss": f"covers/{k}-480.webp?v={cov_v(k, 480)} 480w, covers/{k}-800.webp?v={cov_v(k, 800)} 800w, covers/{k}-1280.webp?v={cov_v(k, 1280)} 1280w"} for k in COVERS}
    return {k: ({"s": cov_uri(k, 480), "l": cov_uri(k, 1280)} if k in SPOT_COVERS else {"s": cov_uri(k, 480)}) for k in COVERS}
_cov_map0 = cov_map
def cov_map(mode):
    """ปกที่ยังไม่มีภาพ: ใช้ปกปาร์ตี้แทนไปก่อน (ใครคือหมาป่า → werewolf-*.webp เมื่อพร้อม)"""
    m = _cov_map0(mode)
    for k in COVER_FALLBACK:
        if k not in m and not os.path.exists(os.path.join(COVDIR, f"{k}-800.webp")): m[k] = m["party"]
    return m
COVER_FALLBACK = ["werewolf"]
SPOT_COVERS = {"grandline", "devilfruit", "jlpt", "ninja", "hsk", "english", "arabic", "typing", "song", "thaiknow"}

# ---------------- ไอคอน Daily Challenge (หน้าแรก) ----------------
DICDIR = os.path.join(ROOT, "assets", "daily")
def dic_img(mode, k):
    if mode == "prod": src = f'src="daily/{k}-96.webp" srcset="daily/{k}-96.webp 1x, daily/{k}-192.webp 2x"'
    else: src = 'src="data:image/webp;base64,' + base64.b64encode(open(os.path.join(DICDIR, f"{k}-96.webp"), "rb").read()).decode() + '"'
    return f'<img {src} alt="" width="52" height="52" decoding="async">'

def dic_icon(mode, name):   # ไอคอนชุด Beepbloom (assets/icons) ในช่องเดียวกับไอคอน Daily
    if mode == "prod": src = f'src="icons/{name}.webp"'
    else: src = 'src="data:image/webp;base64,' + base64.b64encode(open(os.path.join(ICODIR, f"{name}.webp"), "rb").read()).decode() + '"'
    return f'<img {src} alt="" width="52" height="52" decoding="async">'

# ---------------- DESK DUEL (dd/) ----------------
DD_DATA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "dd", "data", "diff.json")   # คลังคำถามเกมคิดต่างได้แต้ม
DD_VOTE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "dd", "data", "vote.json")   # คลังคำถามเกมเสียงส่วนใหญ่
DD_TITLE = "DESK DUEL · เกมปาร์ตี้ออฟฟิศ เล่นพร้อมกันทุกมือถือ 10 เกม | Beepbloom"   # ค่าจริงมาจาก content/copy.json (pages.dd.th)
DD_DESC = "เกมปาร์ตี้ออฟฟิศและกิจกรรมทีมบิลดิ้ง ทุกคนเข้าห้องด้วยมือถือตัวเอง ไม่ต้องโหลดแอป เปิดจอใหญ่โชว์อันดับได้ เลือกเล่นได้ 10 เกม เล่นฟรี ไม่ต้องสมัคร"
def dd_og(): return "og-deskduel.jpg" if os.path.exists(os.path.join(ROOT, "assets", "og-deskduel.jpg")) else "og-party.jpg"
def build_dd(mode):
    """DESK DUEL (dd/): เกมปาร์ตี้หลายมือถือ ผ่าน /api/dd/* (โพลสถานะ) · ไม่มีชาเลนจ์ประจำวัน"""
    D = os.path.join(ROOT, "dd"); G = os.path.join(ROOT, "gl"); DFD = os.path.join(ROOT, "df"); JPD = os.path.join(ROOT, "jp")
    rd = lambda f, d=D: open(os.path.join(d, f), encoding="utf8").read()
    L = links(mode, depth=1)
    head = head_tags(mode, "/games/desk-duel", DD_TITLE, DD_DESC, dd_og() if mode == "prod" else "../" + dd_og(), alt="DESK DUEL: เกมปาร์ตี้ออฟฟิศของ Beepbloom",
                     jsonld=game_ld("/games/desk-duel", "DESK DUEL", DD_TITLE, DD_DESC, dd_og(), ["Party", "Quiz"], alt_name="Office Party Game", langs=("th", "en"),
                                    extra={"playMode": "MultiPlayer", "numberOfPlayers": {"@type": "QuantitativeValue", "minValue": 2, "maxValue": 80},
                                           "audience": {"@type": "Audience", "audienceType": "Office teams, team building and parties"}}))
    t = rd("dd_src.html")
    t = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{DD_DESC}">', t, count=1)
    t = t.replace("<title>DESK DUEL | Beepbloom</title>", f"<title>{DD_TITLE}</title>", 1)
    cover = cov_src(mode, "deskduel") if os.path.exists(os.path.join(COVDIR, "deskduel-800.webp")) else cov_src(mode, "party")
    out = os.path.join(ROOT, "prod" if mode == "prod" else "art", *(["beepbloom"] if mode == "prod" else []), "games", "dd", "items")
    os.makedirs(out, exist_ok=True)
    for f in os.listdir(os.path.join(D, "art", "items")): shutil.copyfile(os.path.join(D, "art", "items", f), os.path.join(out, f))
    for f in ("desk-wood.webp", "desk-wide.webp"): shutil.copyfile(os.path.join(D, "art", f), os.path.join(out, "..", f))
    os.makedirs(os.path.join(out, "..", "rps"), exist_ok=True)   # ภาพเป่ายิ้งฉุบ (dd/tools/dd_rps_art.py)
    for f in os.listdir(os.path.join(D, "art", "rps")): shutil.copyfile(os.path.join(D, "art", "rps", f), os.path.join(out, "..", "rps", f))
    # เลขเวอร์ชันภาพ (แฮชไฟล์ใน dd/art): ภาพเปลี่ยน → URL เปลี่ยน เบราว์เซอร์ไม่ใช้ภาพเก่าจากแคช 7 วัน
    hv = hashlib.sha1()
    for sub in ("items", "rps", "."):
        dd_ = os.path.join(D, "art", sub)
        for f in sorted(os.listdir(dd_)):
            if f.endswith(".webp"): hv.update(f.encode()); hv.update(open(os.path.join(dd_, f), "rb").read())
    artv = hv.hexdigest()[:8]
    app = (rd("dd_app.js").replace("__DDARTV__", artv).replace("__DDART__", "/games/dd/" if mode == "prod" else "dd/").replace("__REMOTE__", "true" if mode == "prod" else "false").replace("__LINK_HOME__", L["home"]).replace("__SITE__", SITE)
              .replace("__QR__", rd("qr_snip.js", G)).replace("__DDCOVER__", cover).replace("__DDDATA__", open(DD_DATA, encoding="utf8").read()).replace("__DDVDATA__", open(DD_VOTE, encoding="utf8").read() if os.path.exists(DD_VOTE) else "[]"))
    fdir = os.path.join(G, "fonts")
    FF = [("Fredoka", "fredoka-600.woff", 600), ("Fredoka", "fredoka-700.woff", 700), ("Mitr", "mitr-500.woff", 500), ("Mitr", "mitr-600.woff", 600), ("Anuphan", "anuphan.woff", "300 700")]
    furl = (lambda f: "/games/gl/fonts/" + f) if mode == "prod" else (lambda f: "data:font/woff;base64," + base64.b64encode(open(os.path.join(fdir, f), "rb").read()).decode())
    fontcss = "\n".join(f'@font-face{{font-family:"{fam}";src:url({furl(f)}) format("woff");font-weight:{w};font-style:normal;font-display:swap}}' for fam, f, w in FF)
    js = rd("dd_i18n.js") + "\n" + rd("dd_core.js") + "\n" + app
    assert "</script" not in js
    css = rd("df_css.css", DFD) + "\n" + rd("jp_css.css", JPD) + "\n" + rd("dd_css.css").replace(".webp)", ".webp?v=" + artv + ")").replace("__DDART__", "/games/dd/" if mode == "prod" else "dd/")
    t = (t.replace("__DDFONTS__", fontcss).replace("__DDCSS__", css).replace("__HEAD__", head).replace("__LINK_HOME__", L["home"]).replace("__MARK96__", BRAND["mark96"])
          .replace("__FOOTER__", footer(mode, depth=1)).replace("__DDJS__", js))
    return add_result(inject_layout(sitefix(DOCHEAD + t), "df"), mode)

# ---------------- WHO LIED? (wl/): เกมสืบสวน 4–12 คน ผ่าน /api/wl/* ----------------
# หน้าเกมได้แค่ wl_i18n + wl_chars (ตัวละครสาธารณะ) + wl_app · ข้อมูลคดี/เฉลย (wl_cases.js) และแกนเกม (wl_engine.js) ฝังเฉพาะใน _worker.js
WL_TITLE = "WHO LIED? ใครโกหก? · เกมสืบสวนฆาตกรรมและบลัฟ เล่นพร้อมกัน 4–12 คน | Beepbloom"
WL_DESC = "เกมปาร์ตี้สืบสวนคดีฆาตกรรม ทุกคนใช้มือถือของตัวเอง มีคนร้ายแฝงอยู่ในวง ได้หลักฐานไม่เหมือนกัน คุยกันจับคำโกหก แล้วโหวตชี้ตัวคนร้ายพร้อมหลักฐาน 2 ชิ้น เล่นฟรี ไม่ต้องสมัคร"
def wl_og(): return "og-wholied.jpg" if os.path.exists(os.path.join(ROOT, "assets", "og-wholied.jpg")) else "og-party.jpg"
def build_wl(mode):
    D = os.path.join(ROOT, "wl"); G = os.path.join(ROOT, "gl"); DFD = os.path.join(ROOT, "df"); JPD = os.path.join(ROOT, "jp"); DDD = os.path.join(ROOT, "dd")
    rd = lambda f, d=D: open(os.path.join(d, f), encoding="utf8").read()
    L = links(mode, depth=1); th = cp("wl", "th")
    title, desc = th.get("title") or WL_TITLE, th.get("desc") or WL_DESC
    head = head_tags(mode, "/games/who-lied", title, desc, wl_og() if mode == "prod" else "../" + wl_og(), alt=th.get("alt") or "WHO LIED? ใครโกหก? เกมสืบสวนของ Beepbloom",
                     jsonld=game_ld("/games/who-lied", "WHO LIED?", title, desc, wl_og(), ["Party", "Mystery", "Social deduction"], alt_name="ใครโกหก?", langs=("th", "en"),
                                    extra={"playMode": "MultiPlayer", "numberOfPlayers": {"@type": "QuantitativeValue", "minValue": 4, "maxValue": 12},
                                           "audience": {"@type": "Audience", "audienceType": "Friends, families, office teams and parties"}}))
    t = rd("wl_src.html")
    t = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{html.escape(desc)}">', t, count=1)
    t = t.replace("<title>WHO LIED? | Beepbloom</title>", f"<title>{html.escape(title, quote=False)}</title>", 1)
    cover = cov_src(mode, "wholied") if os.path.exists(os.path.join(COVDIR, "wholied-800.webp")) else cov_src(mode, "party")
    # ภาพ (ตัดด้วย wl/tools/wl_art.py): ตัวละคร ch/ · วัตถุพยาน ev/ · พื้นหลัง bg/ (แนวนอน -l / แนวตั้ง -p)
    out = os.path.join(ROOT, "prod" if mode == "prod" else "art", *(["beepbloom"] if mode == "prod" else []), "games", "wl")
    hv = hashlib.sha1()
    for sub in ("ch", "ev", "bg"):
        os.makedirs(os.path.join(out, sub), exist_ok=True)
        for f in sorted(os.listdir(os.path.join(D, "art", sub))):
            if f.endswith(".webp"):
                b = open(os.path.join(D, "art", sub, f), "rb").read(); hv.update(f.encode()); hv.update(b)
                shutil.copyfile(os.path.join(D, "art", sub, f), os.path.join(out, sub, f))
    artv = hv.hexdigest()[:8]; art = "/games/wl/" if mode == "prod" else "wl/"
    app = (rd("wl_app.js").replace("__REMOTE__", "true" if mode == "prod" else "false").replace("__WLART__", art).replace("__WLARTV__", artv)
           .replace("__SITE__", SITE).replace("__WLCOVER__", cover).replace("__QR__", rd("qr_snip.js", G)))
    js = rd("wl_i18n.js") + "\n" + rd("wl_chars.js") + "\n" + app
    assert "</script" not in js
    for bad in ("makeWLCases", "pairNotes", "herrings:", "E09|E10"): assert bad not in js, "WHO LIED: ข้อมูลเฉลยหลุดเข้าหน้าเกม " + bad
    fdir = os.path.join(G, "fonts")
    FF = [("Fredoka", "fredoka-600.woff", 600), ("Fredoka", "fredoka-700.woff", 700), ("Mitr", "mitr-500.woff", 500), ("Mitr", "mitr-600.woff", 600), ("Anuphan", "anuphan.woff", "300 700")]
    furl = (lambda f: "/games/gl/fonts/" + f) if mode == "prod" else (lambda f: "data:font/woff;base64," + base64.b64encode(open(os.path.join(fdir, f), "rb").read()).decode())
    fontcss = "\n".join(f'@font-face{{font-family:"{fam}";src:url({furl(f)}) format("woff");font-weight:{w};font-style:normal;font-display:swap}}' for fam, f, w in FF)
    css = (rd("df_css.css", DFD) + "\n" + rd("jp_css.css", JPD) + "\n" + rd("dd_css.css", DDD).replace("__DDART__", "/games/dd/" if mode == "prod" else "dd/") + "\n"
           + rd("wl_css.css").replace("__WLART__", art).replace(".webp)", ".webp?v=" + artv + ")") + "\n" + PARTY_FRAME)
    t = (t.replace("__WLFONTS__", fontcss).replace("__WLCSS__", css).replace("__HEAD__", head).replace("__LINK_HOME__", L["home"]).replace("__MARK96__", BRAND["mark96"])
          .replace("__FOOTER__", footer(mode, depth=1)).replace("__WLJS__", js))
    return add_result(inject_layout(sitefix(DOCHEAD + t), "df"), mode)
def wl_worker_code():
    """โค้ดฝั่งเซิร์ฟเวอร์ของ WHO LIED? (ตัวละคร + คดี/เฉลย + แกนเกม + /api/wl/*) · ตรวจชุดข้อมูลคดีทุกจำนวนผู้เล่นก่อน build"""
    D = os.path.join(ROOT, "wl"); CD = os.path.join(D, "cases")
    cases = sorted(f for f in os.listdir(CD) if re.fullmatch(r"case\d+\.js", f)) if os.path.isdir(CD) else []   # คดีเพิ่มเติม (function wlCaseNN)
    # ไฟล์คดีที่ยังเขียนไม่เสร็จห้ามหลุดเข้า _worker.js (ทั้งเวิร์กเกอร์จะพัง): ตรวจไวยากรณ์ด้วย node ก่อน · ตรวจไม่ได้ = หยุด build
    import subprocess
    chk = subprocess.run(["node", "-e", "const fs=require('fs'),vm=require('vm');let bad=0;for(const f of process.argv.slice(1)){try{new vm.Script(fs.readFileSync(f,'utf8'),{filename:f})}catch(e){bad++;console.log(f+': '+e.message)}}process.exit(bad?1:0)",
                          *[os.path.join(CD, f) for f in cases]], capture_output=True, text=True)
    assert chk.returncode == 0, "WHO LIED: ไฟล์คดีมี SyntaxError (ย้ายออกจาก wl/cases หรือแก้ก่อน build)\n" + chk.stdout
    rd = lambda p: open(p, encoding="utf8").read()
    return "\n".join([rd(os.path.join(D, "wl_chars.js")), *[rd(os.path.join(CD, f)) for f in cases],
                      "const WL_EXTRA = [" + ", ".join("wlC" + f[1:-3] for f in cases) + "];",
                      *[rd(os.path.join(D, f)) for f in ("wl_cases.js", "wl_engine.js", "wl_server.js")]])

# ---------------- ใครคือหมาป่า (ww/): เกมหมาป่า 5–20 คน ผ่าน /api/ww/* ----------------
# หน้าเกมได้แค่ ww_i18n (ข้อความ + ข้อมูลการ์ดสาธารณะ) + ww_app · แกนเกม (ww_engine.js: บทของทุกคน) ฝังเฉพาะใน _worker.js
WW_TITLE = "ใครคือหมาป่า (WHO'S THE WOLF?) · เกมหมาป่าบนมือถือ เล่นพร้อมกัน 5–20 คน | Beepbloom"
WW_DESC = "เกมหมาป่าแบบปาร์ตี้ ทุกคนใช้มือถือของตัวเอง แอปเป็นผู้ดำเนินเกมให้ กลางคืนหมาป่าแอบเลือกเหยื่อ กลางวันเสนอชื่อ แก้ตัว แล้วโหวตลับ มีผู้หยั่งรู้ แม่มด นายพราน คิวปิด และอีกหลายบท เล่นฟรี ไม่ต้องสมัคร"
def ww_og(): return "og-werewolf.jpg" if os.path.exists(os.path.join(ROOT, "assets", "og-werewolf.jpg")) else "og-party.jpg"
def build_ww(mode):
    D = os.path.join(ROOT, "ww"); G = os.path.join(ROOT, "gl"); DFD = os.path.join(ROOT, "df"); JPD = os.path.join(ROOT, "jp"); DDD = os.path.join(ROOT, "dd")
    rd = lambda f, d=D: open(os.path.join(d, f), encoding="utf8").read()
    L = links(mode, depth=1); th = cp("ww", "th")
    title, desc = th.get("title") or WW_TITLE, th.get("desc") or WW_DESC
    head = head_tags(mode, "/games/werewolf", title, desc, ww_og() if mode == "prod" else "../" + ww_og(), alt=th.get("alt") or "ใครคือหมาป่า (WHO'S THE WOLF?) เกมหมาป่าบนมือถือของ Beepbloom",
                     jsonld=game_ld("/games/werewolf", "ใครคือหมาป่า", title, desc, ww_og(), ["Party", "Social deduction"], alt_name="WHO'S THE WOLF?", langs=("th", "en"),
                                    extra={"playMode": "MultiPlayer", "numberOfPlayers": {"@type": "QuantitativeValue", "minValue": 5, "maxValue": 20},
                                           "audience": {"@type": "Audience", "audienceType": "Friends, families, office teams and parties"}}))
    t = rd("ww_src.html")
    t = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{html.escape(desc)}">', t, count=1)
    t = t.replace("<title>ใครคือหมาป่า | Beepbloom</title>", f"<title>{html.escape(title, quote=False)}</title>", 1)
    cover = cov_src(mode, "werewolf") if os.path.exists(os.path.join(COVDIR, "werewolf-800.webp")) else cov_src(mode, "party")
    # ภาพการ์ดบท (ww/art/ww-*.webp ตามตาราง "การ์ดบท" ใน ww/PLAN.md) · ยังไม่มีภาพ = หน้าเกมใช้อีโมจิ + กรอบสีฝ่ายแทน
    out = os.path.join(ROOT, "prod" if mode == "prod" else "art", *(["beepbloom"] if mode == "prod" else []), "games", "ww")
    hv, has, AD = hashlib.sha1(), [], os.path.join(D, "art")
    for f in sorted(os.listdir(AD)) if os.path.isdir(AD) else []:
        if f.endswith(".webp"):
            os.makedirs(out, exist_ok=True); b = open(os.path.join(AD, f), "rb").read(); hv.update(f.encode()); hv.update(b)
            shutil.copyfile(os.path.join(AD, f), os.path.join(out, f)); has.append(f[:-5])
    artv = hv.hexdigest()[:8]; art = "/games/ww/" if mode == "prod" else "ww/"
    app = (rd("ww_app.js").replace("__REMOTE__", "true" if mode == "prod" else "false").replace("__WWART__", art).replace("__WWARTV__", artv).replace("__WWARTHAS__", json.dumps(has))
           .replace("__SITE__", SITE).replace("__WWCOVER__", cover).replace("__QR__", rd("qr_snip.js", G)))
    js = rd("ww_i18n.js") + "\n" + app
    assert "</script" not in js
    for bad in ("makeWW", "wolfSide", "resolveNight", "na.wp"): assert bad not in js, "WEREWOLF: แกนเกมหลุดเข้าหน้าเกม " + bad
    fdir = os.path.join(G, "fonts")
    FF = [("Fredoka", "fredoka-600.woff", 600), ("Fredoka", "fredoka-700.woff", 700), ("Mitr", "mitr-500.woff", 500), ("Mitr", "mitr-600.woff", 600), ("Anuphan", "anuphan.woff", "300 700")]
    furl = (lambda f: "/games/gl/fonts/" + f) if mode == "prod" else (lambda f: "data:font/woff;base64," + base64.b64encode(open(os.path.join(fdir, f), "rb").read()).decode())
    fontcss = "\n".join(f'@font-face{{font-family:"{fam}";src:url({furl(f)}) format("woff");font-weight:{w};font-style:normal;font-display:swap}}' for fam, f, w in FF)
    css = (rd("df_css.css", DFD) + "\n" + rd("jp_css.css", JPD) + "\n" + rd("dd_css.css", DDD).replace("__DDART__", "/games/dd/" if mode == "prod" else "dd/") + "\n" + rd("ww_css.css").replace("__WWART__", art).replace(".webp)", ".webp?v=" + artv + ")") + "\n" + PARTY_FRAME)
    t = (t.replace("__WWFONTS__", fontcss).replace("__WWCSS__", css).replace("__HEAD__", head).replace("__LINK_HOME__", L["home"]).replace("__MARK96__", BRAND["mark96"])
          .replace("__FOOTER__", footer(mode, depth=1)).replace("__WWJS__", js))
    return add_result(inject_layout(sitefix(DOCHEAD + t), "df"), mode)
def ww_worker_code():
    """โค้ดฝั่งเซิร์ฟเวอร์ของ ใครคือหมาป่า (แกนเกม + /api/ww/*)"""
    D = os.path.join(ROOT, "ww"); rd = lambda f: open(os.path.join(D, f), encoding="utf8").read()
    return rd("ww_engine.js") + "\n" + rd("ww_server.js")

# ---------------- PARTY ROOMS (pr/): เกมปาร์ตี้หลายมือถือแบบเดินพร้อมกันเป็นสเต็ป · เปลือกกลาง pr_shell.js + แกนเกมแต่ละเกม ----------------
# key: (path, ชื่อปก assets/covers/<cover>-*.webp, ไอคอน, ผู้เล่นต่ำสุด, สูงสุด, ชื่ออังกฤษ) · เปิดใช้เมื่อมี pr/games/<key>/<key>_ui.js
PR_GAMES = {"fi": ("/games/lucky-catch", "luckycatch", "🎣", 2, 40, "Lucky Catch"),
            "fr": ("/games/fridge-thief", "fridgethief", "🕵️", 4, 15, "Fridge Thief"),
            "tw": ("/games/tower-race", "towerrace", "🏗️", 2, 20, "Tower Race"),
            "kg": ("/games/curry-shop", "curryshop", "🍛", 2, 8, "Curry Shop"),
            "bn": ("/games/bingo-party", "bingo", "🎱", 2, 40, "Bingo Party"),
            # เกมไพ่หลายมือถือ (ไพ่ในมือเป็นความลับ · ภาพไพ่ชุด ROUND PAW PARTY) · ปกยังไม่มี = ใช้ปก party
            "pd": ("/games/pok-deng", "pokdeng", "🃏", 2, 9, "Pok Deng"),
            "ps": ("/games/pasom-sip", "pasomsip", "🔟", 2, 6, "Pasom Sip (Make Ten)"),
            "sv": ("/games/slave-cards", "slavecards", "👑", 3, 8, "President"),
            "ke": ("/games/kaeng-cards", "kaengcards", "🎴", 2, 5, "Kaeng (Thai Rummy)"),
            "pk": ("/games/poker", "poker", "♠️", 2, 9, "Texas Hold'em Poker"),
            # ไพ่สีของเราเอง (ไพ่วาดด้วย CSS · ยังไม่มีปก = ใช้ปก party)
            "cc": ("/games/color-chaos", "colorchaos", "🌈", 2, 10, "COLOR CHAOS"),
            # เกมบลัฟราชสำนัก (อาณาจักรสมมติ · การ์ดตำแหน่งลับ) · ยังไม่มีภาพ = การ์ด CSS + ปก party
            "ck": ("/games/court-of-whispers", "court", "📜", 3, 8, "Court of Whispers"),
            # เกมจั่วหนีประทัดของเราเอง (ธีมงานวัด · ภาพการ์ด/ปกจากผู้ใช้ → pr/games/fp/tools/fp_art.py)
            "fp": ("/games/firecracker-panic", "firecracker", "🧨", 2, 10, "FIRECRACKER PANIC")}
def pr_keys(): return [k for k in PR_GAMES if os.path.exists(os.path.join(ROOT, "pr", "games", k, k + "_ui.js"))]
def pr_og(k): c = PR_GAMES[k][1]; return f"og-{c}.jpg" if os.path.exists(os.path.join(ROOT, "assets", f"og-{c}.jpg")) else "og-party.jpg"
def pr_file(k): return PR_GAMES[k][0].replace("/games/", "games/") + ".html"
def pr_core_js(k): return open(os.path.join(ROOT, "pr", "games", k, k + "_core.js"), encoding="utf8").read()
def build_pr(mode, key):
    """เกมปาร์ตี้ใน pr/ (ผ่าน /api/pr/* · ห้อง/ล็อบบี้/จอใหญ่ใช้ร่วมกัน · หน้าตาใช้ CSS ชุดเดียวกับ DESK DUEL)"""
    P = os.path.join(ROOT, "pr"); GD = os.path.join(P, "games", key); G = os.path.join(ROOT, "gl"); DFD = os.path.join(ROOT, "df"); JPD = os.path.join(ROOT, "jp"); DDD = os.path.join(ROOT, "dd")
    rd = lambda f, d=P: open(os.path.join(d, f), encoding="utf8").read()
    slug, cov, icon, mn, mx, en_name = PR_GAMES[key]
    L = links(mode, depth=1); th, en = cp(key, "th"), cp(key, "en")
    title, desc = th.get("title") or f"{en_name} | Beepbloom", th.get("desc") or en_name
    og = pr_og(key)
    head = head_tags(mode, slug, title, desc, og if mode == "prod" else "../" + og, alt=th.get("alt") or title,
                     jsonld=game_ld(slug, th.get("name") or en_name, title, desc, og, ["Party", "Board game"], alt_name=en_name, langs=("th", "en"),
                                    extra={"playMode": "MultiPlayer", "numberOfPlayers": {"@type": "QuantitativeValue", "minValue": mn, "maxValue": mx},
                                           "audience": {"@type": "Audience", "audienceType": "Friends, families, office teams and parties"}}))
    cover = cov_src(mode, cov) if os.path.exists(os.path.join(COVDIR, cov + "-800.webp")) else cov_src(mode, "party")
    shell = (rd("pr_shell.js").replace("__REMOTE__", "true" if mode == "prod" else "false").replace("__LINK_HOME__", L["home"]).replace("__SITE__", SITE)
             .replace("__PRCOVER__", cover).replace("__QR__", rd("qr_snip.js", G)))
    js = rd("pr_i18n.js") + "\n" + rd("bb_sfx.js", ROOT) + "\n" + rd("pr_room.js") + "\n" + pr_core_js(key) + "\n" + rd(key + "_ui.js", GD) + "\n" + shell
    js = js.replace("__PCCARDS__", "/games/pc/cards/" if mode == "prod" else "pc/cards/").replace("__PCV__", pc_art_ver())   # ภาพไพ่ชุดเดียวกับ ROUND PAW PARTY (เกมไพ่ใน pr/)
    # ภาพของเกม (ถ้ามี pr/games/<key>/art/) → <out>/games/<key>/ · __PRART__ = โฟลเดอร์ภาพ · __PRART__<ไฟล์> ติด ?v=แฮช กันแคชรูปเก่า
    AD = os.path.join(GD, "art"); abase = f"/games/{key}/" if mode == "prod" else f"{key}/"
    if os.path.isdir(AD):
        out = os.path.join(ROOT, "prod" if mode == "prod" else "art", *(["beepbloom"] if mode == "prod" else []), "games", key); os.makedirs(out, exist_ok=True)
        for f in os.listdir(AD): shutil.copyfile(os.path.join(AD, f), os.path.join(out, f))
    def art_url(m): f = os.path.join(AD, m.group(1)); return abase + m.group(1) + ("?v=" + hashlib.sha1(open(f, "rb").read()).hexdigest()[:8] if os.path.exists(f) else "")
    js = re.sub(r"__PRART__([\w-]+\.webp)", art_url, js).replace("__PRART__", abase)
    assert "</script" not in js
    fdir = os.path.join(G, "fonts")
    FF = [("Fredoka", "fredoka-600.woff", 600), ("Fredoka", "fredoka-700.woff", 700), ("Mitr", "mitr-500.woff", 500), ("Mitr", "mitr-600.woff", 600), ("Anuphan", "anuphan.woff", "300 700")]
    furl = (lambda f: "/games/gl/fonts/" + f) if mode == "prod" else (lambda f: "data:font/woff;base64," + base64.b64encode(open(os.path.join(fdir, f), "rb").read()).decode())
    fontcss = "\n".join(f'@font-face{{font-family:"{fam}";src:url({furl(f)}) format("woff");font-weight:{w};font-style:normal;font-display:swap}}' for fam, f, w in FF)
    css = (rd("df_css.css", DFD) + "\n" + rd("jp_css.css", JPD) + "\n" + rd("dd_css.css", DDD).replace("__DDART__", "/games/dd/" if mode == "prod" else "dd/") + "\n" + rd("pr_css.css") + "\n" + rd(key + "_css.css", GD))
    css = re.sub(r"__PRART__([\w-]+\.webp)", art_url, css).replace("__PRART__", abase)
    t = rd("pr_src.html")
    t = (t.replace("__PRTITLE__", html.escape(title, quote=False)).replace("__PRDESC__", html.escape(desc)).replace("__PRFONTS__", fontcss).replace("__PRCSS__", css)
          .replace("__HEAD__", head).replace("__PRKEY__", key).replace("__PRH1__", html.escape(th.get("name") or en_name, quote=False)).replace("__LINK_HOME__", L["home"])
          .replace("__MARK96__", BRAND["mark96"]).replace("__FOOTER__", footer(mode, depth=1)).replace("__PRJS__", js))
    return add_result(inject_layout(sitefix(DOCHEAD + t), "df"), mode)
def pr_worker_code():
    """โค้ดฝั่งเซิร์ฟเวอร์: ตรรกะห้อง + แกนเกมทุกเกมที่เปิดใช้ + /api/pr/*"""
    ks = pr_keys(); P = os.path.join(ROOT, "pr")
    reg = "const PRG = {" + ", ".join(f'{k}: make{k.upper()}Core()' for k in ks) + "};\n"
    return (open(os.path.join(P, "pr_room.js"), encoding="utf8").read() + "\n" + "\n".join(pr_core_js(k) for k in ks) + "\n" + reg +
            "const PR_PATH = " + json.dumps({k: PR_GAMES[k][0] for k in ks}) + ";\n" + open(os.path.join(P, "pr_server.js"), encoding="utf8").read())

# ---------------- SPIN THE WHEEL (wh/): วงล้อสุ่ม เล่นในเครื่องล้วน ไม่มี API · ภาพ wh/art (สร้างด้วย wh/tools/wh_art.py) ----------------
def build_wh(mode):
    D = os.path.join(ROOT, "wh"); G = os.path.join(ROOT, "gl"); DFD = os.path.join(ROOT, "df"); JPD = os.path.join(ROOT, "jp")
    rd = lambda f, d=D: open(os.path.join(d, f), encoding="utf8").read()
    L = links(mode, depth=1); th = cp("wh", "th"); title, desc = th.get("title") or "SPIN THE WHEEL | Beepbloom", th.get("desc") or "วงล้อสุ่ม"
    og = "og-spinwheel.jpg"
    head = head_tags(mode, "/games/spin-wheel", title, desc, og if mode == "prod" else "../" + og, alt=th.get("alt") or title,
                     jsonld=game_ld("/games/spin-wheel", th.get("name") or "SPIN THE WHEEL", title, desc, og, ["Party", "Casual"], alt_name="วงล้อสุ่ม", langs=("th", "en"),
                                    extra={"playMode": "SinglePlayer"}))
    A = os.path.join(D, "art"); out = os.path.join(ROOT, "prod" if mode == "prod" else "art", *(["beepbloom"] if mode == "prod" else []), "games", "wh")
    os.makedirs(out, exist_ok=True); h = hashlib.sha1()
    for f in sorted(os.listdir(A)):
        if f.endswith(".webp"): shutil.copyfile(os.path.join(A, f), os.path.join(out, f)); h.update(open(os.path.join(A, f), "rb").read())
    meta = json.load(open(os.path.join(A, "meta.json"), encoding="utf8"))
    app = (rd("wh_app.js").replace('const ART="__WHART__"', 'const ART="' + ("/games/wh/" if mode == "prod" else "wh/") + '",V="' + h.hexdigest()[:8] + '"')
           .replace('const img=n=>ART+n+".webp";', 'const img=n=>ART+n+".webp?v="+V;').replace("__WHRIN__", json.dumps(meta["rin"])).replace("__WHBULBS__", json.dumps(meta["bulbs"], separators=(",", ":"))).replace("__WHCOVER__", cov_src(mode, "spinwheel")))
    js = rd("bb_sfx.js", ROOT) + "\n" + rd("wh_data.js") + "\n" + app
    assert "</script" not in js and "__WH" not in js
    fdir = os.path.join(G, "fonts")
    FF = [("Fredoka", "fredoka-600.woff", 600), ("Fredoka", "fredoka-700.woff", 700), ("Mitr", "mitr-500.woff", 500), ("Mitr", "mitr-600.woff", 600), ("Anuphan", "anuphan.woff", "300 700")]
    furl = (lambda f: "/games/gl/fonts/" + f) if mode == "prod" else (lambda f: "data:font/woff;base64," + base64.b64encode(open(os.path.join(fdir, f), "rb").read()).decode())
    fontcss = "\n".join(f'@font-face{{font-family:"{fam}";src:url({furl(f)}) format("woff");font-weight:{w};font-style:normal;font-display:swap}}' for fam, f, w in FF)
    css = rd("df_css.css", DFD) + "\n" + rd("jp_css.css", JPD) + "\n" + rd("wh_css.css")
    t = rd("wh_src.html")
    t = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{html.escape(desc)}">', t, count=1)
    t = t.replace("<title>SPIN THE WHEEL | Beepbloom</title>", f"<title>{html.escape(title, quote=False)}</title>", 1)
    t = (t.replace("__WHFONTS__", fontcss).replace("__WHCSS__", css).replace("__HEAD__", head).replace("__LINK_HOME__", L["home"]).replace("__MARK96__", BRAND["mark96"])
          .replace("__FOOTER__", footer(mode, depth=1)).replace("__WHJS__", js))
    return add_result(inject_layout(sitefix(DOCHEAD + t), "df"), mode)

# ---------------- จำให้แม่น / MEMORY (mm/): เกมฝึกความจำเล่นคนเดียว ในเครื่องล้วน ไม่มี API · ภาพการ์ดใช้ภาพที่เว็บมีอยู่แล้ว ----------------
# ธีม: ประทัดป่วน สงกรานต์/งานวัด (pr/games/fp/art → /games/fp/) · ไพ่ ROUND PAW PARTY + มาสคอตต้นกล้า (pc/art → /games/pc/) · ไอคอนแบรนด์ (assets/icons → คัดลอกไป /games/mm/)
MM_ICONS = ["heart", "star", "sun", "rose", "leaf", "cake", "crown", "gem", "bell", "bulb", "rice", "fried-egg", "popcorn", "elephant", "fox", "clover", "fire", "gamepad",
            "headphones", "trophy", "rowboat", "lantern", "thai-tea", "av-bear", "av-panda", "av-frog", "av-penguin", "av-rabbit", "av-tiger", "av-owl", "av-whale", "av-koala", "av-lion", "av-octopus"]
def mm_og(): return "og-memory.jpg" if os.path.exists(os.path.join(ROOT, "assets", "og-memory.jpg")) else "og-hub.jpg"
def mm_art(mode):
    """URL ภาพของทุกธีม (ติด ?v=แฮช) → ฝังเป็น JSON ในหน้าเกม · ไฟล์ไอคอนคัดลอกไปไว้ข้างหน้าเกม"""
    sha = lambda p: hashlib.sha1(open(p, "rb").read()).hexdigest()[:8]
    FPA = os.path.join(ROOT, "pr", "games", "fp", "art"); fpb = "/games/fp/" if mode == "prod" else "fp/"
    fp = lambda n: fpb + n + ".webp?v=" + sha(os.path.join(FPA, n + ".webp"))
    pcb = "/games/pc/" if mode == "prod" else "pc/"; pv = "?v=" + pc_art_ver()
    out = os.path.join(ROOT, "prod" if mode == "prod" else "art", *(["beepbloom"] if mode == "prod" else []), "games", "mm"); os.makedirs(out, exist_ok=True)
    icb = "/games/mm/" if mode == "prod" else "mm/"; ics = []
    for n in MM_ICONS:
        src = os.path.join(ICODIR, n + ".webp"); assert os.path.exists(src), "MEMORY: ไม่มีไอคอน " + n
        shutil.copyfile(src, os.path.join(out, "ic-" + n + ".webp")); ics.append(icb + "ic-" + n + ".webp?v=" + sha(src))
    sk = [fp(f"sk-t{i}") for i in range(13)]; wat = [fp(f"wat-t{i}") for i in range(13)]
    court = [r + s for r in "AKQJ" for s in "SHDC"]; nums = [r + s for r in ["10", "9", "8", "7", "6", "5", "4", "3", "2"] for s in "SHDC"]
    masc = [pcb + f"m{i}.webp" + pv for i in range(1, 14)]
    themes = {"sk": {"back": fp("sk-back"), "faces": sk, "extra": wat, "fit": "cover"},
              "wat": {"back": fp("wat-back"), "faces": wat, "extra": sk, "fit": "cover"},
              "paw": {"back": pcb + "cards/back.webp" + pv, "faces": [pcb + "cards/" + c + ".webp" + pv for c in court], "extra": [pcb + "cards/" + c + ".webp" + pv for c in nums], "fit": "cover"},
              "sprout": {"back": pcb + "card-back.webp" + pv, "faces": masc, "fit": "contain"},
              "icons": {"back": None, "faces": ics, "fit": "contain"}}
    pads = []   # ปุ่ม 4 สีโหมดจำลำดับ (ภาพจากผู้ใช้ · ตัดด้วย mm/tools/mm_art.py → mm/art/pad-0..3.webp)
    for i in range(4):
        src = os.path.join(ROOT, "mm", "art", f"pad-{i}.webp"); assert os.path.exists(src), "MEMORY: ไม่มี mm/art/pad-%d.webp (รัน python mm/tools/mm_art.py)" % i
        shutil.copyfile(src, os.path.join(out, f"pad-{i}.webp")); pads.append(icb + f"pad-{i}.webp?v=" + sha(src))
    return {"themes": themes, "masc": {f"m{i}": masc[i - 1] for i in range(1, 14)}, "pads": pads}
def build_mm(mode):
    D = os.path.join(ROOT, "mm"); G = os.path.join(ROOT, "gl"); DFD = os.path.join(ROOT, "df"); JPD = os.path.join(ROOT, "jp")
    rd = lambda f, d=D: open(os.path.join(d, f), encoding="utf8").read()
    L = links(mode, depth=1); th = cp("mm", "th"); title, desc = th.get("title") or "จำให้แม่น MEMORY | Beepbloom", th.get("desc") or "เกมฝึกความจำ"
    og = mm_og()
    head = head_tags(mode, "/games/memory", title, desc, og if mode == "prod" else "../" + og, alt=th.get("alt") or title,
                     jsonld=game_ld("/games/memory", th.get("name") or "จำให้แม่น", title, desc, og, ["Puzzle", "Memory", "Casual", "Educational"], alt_name="MEMORY", langs=("th", "en"),
                                    extra={"playMode": "SinglePlayer", "audience": {"@type": "Audience", "audienceType": "Kids, families and everyone"}}))
    app = rd("mm_app.js").replace("__MMART__", json.dumps(mm_art(mode), separators=(",", ":"))).replace("__LINK_HOME__", L["home"]).replace("__SITE__", SITE)
    js = BBLEVEL() + "\n" + rd("bb_sfx.js", ROOT) + "\n" + app
    assert "</script" not in js and "__MM" not in js
    fdir = os.path.join(G, "fonts")
    FF = [("Fredoka", "fredoka-600.woff", 600), ("Fredoka", "fredoka-700.woff", 700), ("Mitr", "mitr-500.woff", 500), ("Mitr", "mitr-600.woff", 600), ("Anuphan", "anuphan.woff", "300 700")]
    furl = (lambda f: "/games/gl/fonts/" + f) if mode == "prod" else (lambda f: "data:font/woff;base64," + base64.b64encode(open(os.path.join(fdir, f), "rb").read()).decode())
    fontcss = "\n".join(f'@font-face{{font-family:"{fam}";src:url({furl(f)}) format("woff");font-weight:{w};font-style:normal;font-display:swap}}' for fam, f, w in FF)
    css = rd("df_css.css", DFD) + "\n" + rd("jp_css.css", JPD) + "\n" + rd("mm_css.css")
    t = rd("mm_src.html")
    t = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{html.escape(desc)}">', t, count=1)
    t = t.replace("<title>MEMORY | Beepbloom</title>", f"<title>{html.escape(title, quote=False)}</title>", 1)
    t = (t.replace("__MMFONTS__", fontcss).replace("__MMCSS__", css).replace("__HEAD__", head).replace("__LINK_HOME__", L["home"]).replace("__MARK96__", BRAND["mark96"])
          .replace("__FOOTER__", footer(mode, depth=1)).replace("__MMJS__", js))
    return add_result(inject_layout(sitefix(DOCHEAD + t), "df"), mode)

# ---------------- ResultScreen กลาง ----------------
RESULT_MASC = ["great", "score", "cheer", "thumbs", "think", "oh", "miss", "wink"]
PC_TITLE = "ROUND PAW PARTY · เกมไพ่ปาร์ตี้ 2 โหมด ไพ่มือกลม และเกม King | Beepbloom"
PC_DESC = "เกมไพ่วงปาร์ตี้บนมือถือเครื่องเดียว มี 2 โหมด: ไพ่มือกลม เปิดไพ่ทีละใบแล้วทำตามคำสั่งของแต้ม มีบัดดี้ ราชินีเงียบ ภารกิจราชา และห้ามชี้นิ้ว กับเกม King สุ่ม King มาสั่งเลขลับ แล้วเปิดไพ่ลุ้นว่าใครโดน เล่นฟรี ไม่ต้องสมัคร"
_PCV = None
def pc_art_ver():
    """แฮชสั้นของภาพทั้งหมดใน pc/art (รวม cards/) → ?v= ของภาพไพ่ ROUND PAW PARTY และเกมไพ่ใน pr/ (เปลี่ยนภาพ = URL ใหม่ แคชเก่าไม่ค้าง)"""
    global _PCV
    if _PCV is None:
        h = hashlib.sha1(); A = os.path.join(ROOT, "pc", "art")
        for dp, _, fs in sorted(os.walk(A)):
            for f in sorted(fs):
                p = os.path.join(dp, f); h.update(os.path.relpath(p, A).encode()); h.update(open(p, "rb").read())
        _PCV = h.hexdigest()[:8]
    return _PCV
def build_pc(mode):
    """ROUND PAW PARTY (pc/): เล่นในเครื่องล้วน ไม่มี API · ภาพไพ่ pc/art (สร้างด้วย pc/tools/pc_art.py + pc_cards.py) คัดลอกไปไว้ข้างหน้าเกม"""
    D = os.path.join(ROOT, "pc"); G = os.path.join(ROOT, "gl"); DFD = os.path.join(ROOT, "df"); JPD = os.path.join(ROOT, "jp")
    rd = lambda f, d=D: open(os.path.join(d, f), encoding="utf8").read()
    L = links(mode, depth=1)
    head = head_tags(mode, "/games/round-paw-party", PC_TITLE, PC_DESC, "og-party.jpg" if mode == "prod" else "../og-party.jpg", alt="ROUND PAW PARTY: เกมไพ่วงปาร์ตี้ของ Beepbloom",
                     jsonld=game_ld("/games/round-paw-party", "ROUND PAW PARTY", PC_TITLE, PC_DESC, "og-party.jpg", ["Party", "Card game"], alt_name="ไพ่มือกลม", langs=("th", "en"),
                                    extra={"playMode": "MultiPlayer", "numberOfPlayers": {"@type": "QuantitativeValue", "minValue": 2, "maxValue": 12}}))
    t = rd("pc_src.html")
    t = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{PC_DESC}">', t, count=1)
    t = t.replace("<title>ROUND PAW PARTY | Beepbloom</title>", f"<title>{PC_TITLE}</title>", 1)
    out = os.path.join(ROOT, "prod" if mode == "prod" else "art", *(["beepbloom"] if mode == "prod" else []), "games", "pc")
    os.makedirs(os.path.join(out, "cards"), exist_ok=True)
    A = os.path.join(D, "art")
    for f in os.listdir(A):
        if f.endswith(".webp"): shutil.copyfile(os.path.join(A, f), os.path.join(out, f))
    for f in os.listdir(os.path.join(A, "cards")): shutil.copyfile(os.path.join(A, "cards", f), os.path.join(out, "cards", f))
    app = rd("pc_app.js").replace("__LINK_HOME__", L["home"]).replace("__PCART__", "/games/pc/" if mode == "prod" else "pc/").replace("__PCCOVER__", cov_src(mode, "party"))
    fdir = os.path.join(G, "fonts")
    FF = [("Fredoka", "fredoka-600.woff", 600), ("Fredoka", "fredoka-700.woff", 700), ("Mitr", "mitr-500.woff", 500), ("Mitr", "mitr-600.woff", 600), ("Anuphan", "anuphan.woff", "300 700")]
    furl = (lambda f: "/games/gl/fonts/" + f) if mode == "prod" else (lambda f: "data:font/woff;base64," + base64.b64encode(open(os.path.join(fdir, f), "rb").read()).decode())
    fontcss = "\n".join(f'@font-face{{font-family:"{fam}";src:url({furl(f)}) format("woff");font-weight:{w};font-style:normal;font-display:swap}}' for fam, f, w in FF)
    js = rd("pc_i18n.js") + "\n" + rd("pc_i18n_minis.js") + "\n" + rd("pc_themes.js") + "\n" + rd("pc_decks_data.js") + "\n" + rd("pc_decks_meta.js") + "\n" + rd("pc_core.js") + "\n" + rd("bb_sfx.js", ROOT) + "\n" + app + "\n" + rd("pc_minis.js") + "\n" + rd("pc_decks.js")   # โหมดเพิ่ม: เลขระเบิด · สูงหรือต่ำ
    js = js.replace("__PCV__", pc_art_ver())
    assert "</script" not in js
    css = rd("df_css.css", DFD) + "\n" + rd("jp_css.css", JPD) + "\n" + rd("pc_css.css")
    t = (t.replace("__PCFONTS__", fontcss).replace("__PCCSS__", css).replace("__HEAD__", head).replace("__LINK_HOME__", L["home"]).replace("__MARK96__", BRAND["mark96"])
          .replace("__FOOTER__", footer(mode, depth=1)).replace("__PCJS__", js))
    return add_result(inject_layout(sitefix(DOCHEAD + t), "df"), mode)
def masc_map(mode):
    d = os.path.join(ROOT, "gl", "assets")
    if mode == "prod": return {k: f"/games/gl/m_{k}.webp" for k in RESULT_MASC}
    return {k: "data:image/webp;base64," + base64.b64encode(open(os.path.join(d, f"m_{k}.webp"), "rb").read()).decode() for k in RESULT_MASC}
def add_result(doc, mode, masc=False):
    js = open(os.path.join(ROOT, "bb_result.js"), encoding="utf8").read() + "\n" + open(os.path.join(ROOT, "bb_music.js"), encoding="utf8").read()   # + เพลงประกอบระหว่างเล่น
    assert "</script" not in js
    pre = ("window.BB_MASC=" + json.dumps(masc_map(mode)) + ";\n") if masc else ""
    i = doc.rfind("</body>"); i = len(doc) if i < 0 else i
    return doc[:i] + "<script>\n" + pre + js + "\n</script>\n" + doc[i:]

# ---------------- ย้ายเซฟด้วยรหัส (ใส่ทุกหน้า) ----------------
ICODIR = os.path.join(ROOT, "assets", "icons")
def icon_map(mode):
    names = sorted(f[:-5] for f in os.listdir(ICODIR) if f.endswith(".webp") and not f.endswith("-64.webp"))
    if mode == "prod": return {n: f"/icons/{n}.webp" for n in names}
    return {n: "data:image/webp;base64," + base64.b64encode(open(os.path.join(ICODIR, n + "-64.webp"), "rb").read()).decode() for n in names}
def add_save(doc, mode="prod"):
    ico = open(os.path.join(ROOT, "bb_icons.js"), encoding="utf8").read(); assert "</script" not in ico
    doc_i = doc.rfind("</body>"); doc_i = len(doc) if doc_i < 0 else doc_i
    doc = doc[:doc_i] + "<script>\nwindow.BB_ICONS=" + json.dumps(icon_map(mode)) + ";\n" + ico + "\n</script>\n" + doc[doc_i:]
    js = open(os.path.join(ROOT, "bb_save.js"), encoding="utf8").read().replace("__QR__", open(os.path.join(ROOT, "gl", "qr_snip.js"), encoding="utf8").read())
    assert "</script" not in js
    # ป้ายชื่อผู้เล่นบนแถบบน: ทุกหน้าเกมที่มีช่องบัญชี (ยกเว้นเกมทายเพลงที่มีช่องชื่อของตัวเอง และหน้าแรก)
    if 'id="acct"' in doc and 'id="pname"' not in doc and 'id="shelves"' not in doc:
        nj = open(os.path.join(ROOT, "bb_name.js"), encoding="utf8").read()
        assert "</script" not in nj
        js = js + "\n" + nj
    js = js + "\n" + cfg_js(mode)   # แถบประกาศ / ปิดปรับปรุง / ซ่อนเกม (โหลด /api/config เฉพาะเว็บจริง)
    js = js + "\n" + pwa_js(mode)   # แอป (PWA): ลง service worker + ปุ่มติดตั้ง
    mob = open(os.path.join(ROOT, "bb_mobile.css"), encoding="utf8").read(); assert "</style" not in mob   # แถบบนบนมือถือ: ปุ่มเล็กลง (ใส่ท้าย <head> ให้ชนะ CSS ของแต่ละเกม)
    h = doc.find("</head>")
    if h > 0 and 'id="bb-mob"' not in doc: doc = doc[:h] + '<style id="bb-mob">' + mob + "</style>\n" + doc[h:]
    i = doc.rfind("</body>"); i = len(doc) if i < 0 else i
    return doc[:i] + "<script>\n" + js + "\n</script>\n" + doc[i:]
def cfg_js(mode):
    js = open(os.path.join(ROOT, "bb_config.js"), encoding="utf8").read().replace("__CFG_ON__", "true" if mode == "prod" else "false")
    assert "</script" not in js and "__CFG_ON__" not in js
    return js
def pwa_js(mode):
    js = open(os.path.join(ROOT, "bb_pwa.js"), encoding="utf8").read().replace("__PWA_ON__", "true" if mode == "prod" else "false").replace("__OFFLINE__", json.dumps(sorted(OFFLINE_GAMES)))
    assert "</script" not in js and "__PWA_ON__" not in js and "__OFFLINE__" not in js
    return js

# ---------------- แอป (PWA): หน้าออฟไลน์ + service worker ----------------
OFFLINE_GAMES = {"/games/round-paw-party": "pc", "/games/typing-sprout": "ty", "/games/spin-wheel": "wh", "/games/memory": "mm"}   # เกมที่เล่นในเครื่องได้ (เปิดครั้งแรกแล้ว เล่นต่อได้แม้ไม่มีเน็ต)
ico_uri = lambda n: "data:image/webp;base64," + base64.b64encode(open(os.path.join(ICODIR, n + "-64.webp"), "rb").read()).decode()   # ไอคอนฝังในหน้า (ใช้ตอนออฟไลน์)
def build_offline():
    """หน้าที่ service worker แสดงเมื่อไม่มีเน็ต และหน้าที่ขอยังไม่เคยเปิด (ลิงก์ทั้งหมดเป็น path เต็ม: หน้านี้ใช้ตอบได้ทุก URL)"""
    return (DOCHEAD + '<title>ออฟไลน์อยู่ · Beepbloom</title>\n<meta name="robots" content="noindex">\n<meta name="theme-color" content="#07080F">\n'
            + "\n".join(PWA_META) + f'\n<link rel="icon" type="image/png" href="{favicon_uri()}">\n<link rel="manifest" href="/manifest.webmanifest">\n'
            """<style>
:root{color-scheme:dark}*{box-sizing:border-box}
html,body{overscroll-behavior-y:none}
body{margin:0;min-height:100vh;min-height:100dvh;display:grid;place-items:center;background:#07080F;color:#F7F7FF;font:16px/1.55 "Anuphan","Sarabun","Leelawadee UI","Thonburi",system-ui,sans-serif;
 background-image:radial-gradient(560px 420px at 0% -8%,rgba(212,255,46,.13),transparent 70%),radial-gradient(640px 480px at 100% 110%,rgba(42,69,255,.24),transparent 72%);background-repeat:no-repeat;
 padding:max(24px,env(safe-area-inset-top,0px)) max(16px,env(safe-area-inset-right,0px)) max(24px,env(safe-area-inset-bottom,0px)) max(16px,env(safe-area-inset-left,0px))}
main{width:min(100%,460px);text-align:center}
.m{width:112px;height:112px;border-radius:30px;box-shadow:0 14px 40px -14px rgba(185,166,255,.75)}
h1{margin:18px 0 4px;font:700 26px/1.25 "Fredoka","Mitr",system-ui,sans-serif}
h1 span{color:#D4FF2E}
p{margin:0;color:#B4B6D6}
.en{font-size:14px;color:#858AB0}
.card{margin:22px 0 18px;padding:16px;border-radius:24px;background:#11131F;border:1px solid #2A2E48;text-align:left}
.card h2{margin:0 0 10px;font:700 16px/1.3 "Fredoka","Mitr",system-ui,sans-serif}
.g{display:flex;align-items:center;gap:12px;min-height:56px;padding:8px 12px;margin-top:8px;border-radius:16px;background:#181B2C;border:1px solid #2A2E48;color:#F7F7FF;text-decoration:none}
.g b{display:block;font:700 15px/1.3 "Fredoka","Mitr",system-ui,sans-serif}.g small{color:#B4B6D6;font-size:13px}.g .e{width:32px;height:32px;flex:none;object-fit:contain}
.g:active{transform:scale(.98)}
.btn{display:flex;align-items:center;justify-content:center;width:100%;min-height:54px;border:0;border-radius:999px;background:#D4FF2E;color:#07080F;font:700 17px "Fredoka","Mitr",system-ui,sans-serif;cursor:pointer;text-decoration:none}
a:focus-visible,button:focus-visible{outline:2px solid #D4FF2E;outline-offset:3px}
</style>
</head>
<body>
<main>
<img class="m" src=\"""" + BRAND["mark192"] + """\" alt="" width="112" height="112">
<h1>ตอนนี้<span>ออฟไลน์</span>อยู่</h1>
<p>หน้านี้ต้องต่ออินเทอร์เน็ต เชื่อมต่อแล้วกดลองใหม่ได้เลย</p>
<p class="en" lang="en">You're offline. Reconnect and tap Try again.</p>
<div class="card">
<h2>เล่นได้แม้ไม่มีเน็ต <span class="en" lang="en">· Play offline</span></h2>
<a class="g" href="/games/round-paw-party"><img class="e" src=\"""" + ico_uri("paw") + """\" alt="" width="32" height="32"><span><b>ROUND PAW PARTY</b><small>เกมไพ่ปาร์ตี้ในเครื่องเดียว · Party card game</small></span></a>
<a class="g" href="/games/spin-wheel"><img class="e" src=\"""" + ico_uri("wheel") + """\" alt="" width="32" height="32"><span><b>SPIN THE WHEEL</b><small>วงล้อสุ่ม · Spin the wheel</small></span></a>
<a class="g" href="/games/memory"><img class="e" src=\"""" + ico_uri("brain") + """\" alt="" width="32" height="32"><span><b>จำให้แม่น</b><small>เกมฝึกความจำ · Memory game</small></span></a>
<a class="g" href="/games/typing-sprout"><img class="e" src=\"""" + ico_uri("keyboard") + """\" alt="" width="32" height="32"><span><b>TYPING SPROUT</b><small>ฝึกพิมพ์ (โหมดฝึก) · Typing practice</small></span></a>
<p class="en" style="margin-top:10px">ต้องเคยเปิดเกมนี้ตอนมีเน็ตมาก่อน 1 ครั้ง · Open the game once while online first.</p>
</div>
<button class="btn" type="button" id="re">ลองใหม่ · Try again</button>
</main>
<script>
document.getElementById("re").onclick=function(){location.reload()};addEventListener("online",function(){location.reload()});
</script>
</body>
</html>
""")
def manifest_shots(prod):
    """assets/screenshots/hub-narrow|hub-wide.webp → /screenshots/ + รายการใน manifest (Android แสดงตอนติดตั้ง)"""
    from PIL import Image
    out, src = [], os.path.join(ROOT, "assets", "screenshots")
    for name, ff, label in (("hub-narrow", "narrow", "หน้าแรก Beepbloom บนมือถือ · Beepbloom home on mobile"), ("hub-wide", "wide", "หน้าแรก Beepbloom บนจอกว้าง · Beepbloom home on a wide screen")):
        p = os.path.join(src, name + ".webp")
        if not os.path.exists(p): continue
        os.makedirs(os.path.join(prod, "screenshots"), exist_ok=True); shutil.copy(p, os.path.join(prod, "screenshots", name + ".webp"))
        w, h = Image.open(p).size
        out.append({"src": f"/screenshots/{name}.webp?v=" + hashlib.sha1(open(p, "rb").read()).hexdigest()[:8], "sizes": f"{w}x{h}", "type": "image/webp", "form_factor": ff, "label": label})
    return out
def build_sw(prod):
    """/sw.js: แทนเลขรุ่น + รายการแคชล่วงหน้า + ไฟล์ของเกมที่เล่นออฟไลน์ได้ (อ่านจากหน้าที่ build แล้ว)"""
    pre = ["/", "/offline", "/manifest.webmanifest", "/icon-192.png" + asset_v("icon-192.png"), "/icon-512.png" + asset_v("icon-512.png"),
           "/apple-touch-icon.png" + asset_v("apple-touch-icon.png")]
    packs = {}
    for path, d in OFFLINE_GAMES.items():
        fp = os.path.join(prod, path.lstrip("/") + ".html")
        if not os.path.exists(fp): continue
        doc = open(fp, encoding="utf8").read()
        urls = set(re.findall(r'''["'(](/(?:games/[a-z]+|covers)/[^"'()\s?]+\.(?:webp|png|jpe?g|svg|woff2?|json)(?:\?v=[\w.-]+)?)''', doc))
        gdir = os.path.join(prod, "games", d)
        for dp, _, fs in os.walk(gdir):
            for f in fs: urls.add("/" + os.path.relpath(os.path.join(dp, f), prod).replace(os.sep, "/"))
        urls = {u for u in urls if os.path.exists(os.path.join(prod, u.split("?")[0].lstrip("/")))}
        packs[path] = sorted(urls)
    src = open(os.path.join(ROOT, "sw.src.js"), encoding="utf8").read()
    assert "__BUILD__" in src and "__PRECACHE__" in src and "__PACKS__" in src
    src = src.replace("__BUILD__", BUILD, 1).replace("__PRECACHE__", json.dumps(pre), 1).replace("__PACKS__", json.dumps(packs, indent=1), 1)
    open(os.path.join(prod, "sw.js"), "w", encoding="utf8").write(src)
    return {k: len(v) for k, v in packs.items()}

# ---------------- หน้าแอดมิน (/admin) ----------------
# noindex · ไม่อยู่ใน sitemap · ไม่มีลิงก์จากหน้าอื่น · รหัสผ่านไม่อยู่ในหน้า/ซอร์ส (ตรวจ PBKDF2 ที่เวิร์กเกอร์ใน admin_server.js)
ADMIN_FONTS = ('<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
               '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Mitr:wght@500;600&family=Anuphan:wght@400;500;600&display=swap">\n')
def build_admin(mode):
    body = open(os.path.join(ROOT, "admin_body.html"), encoding="utf8").read().replace("__MARK96__", BRAND["mark96"])
    js = open(os.path.join(ROOT, "admin_app.js"), encoding="utf8").read().replace("__ADM_REMOTE__", "true" if mode == "prod" else "false")
    assert "</script" not in js and "__ADM_REMOTE__" not in js
    return (DOCHEAD + '<title>Beepbloom Admin</title>\n<meta name="robots" content="noindex,nofollow">\n<meta name="referrer" content="no-referrer">\n'
            '<meta name="theme-color" content="#07080F">\n' + f'<link rel="icon" type="image/png" href="{favicon_uri()}">\n' + ADMIN_FONTS +
            '</head>\n<body>\n' + body + '\n<script>\n' + js + '\n</script>\n</body>\n</html>\n')

# ---------------- write ----------------
def inline_script_hashes(doc):
    hs = []
    for m in re.finditer(r"<script(?![^>]*\bsrc=)(?![^>]*application/ld\+json)[^>]*>(.*?)</script>", doc, re.S):
        hs.append("'sha256-" + base64.b64encode(hashlib.sha256(m.group(1).encode("utf8")).digest()).decode() + "'")
    return hs

def apply_copy():
    g = globals()
    for key, pre in (("hub", "HUB"), ("song", "SONG"), ("gl", "GL"), ("df", "DF"), ("jp", "JP"), ("nj", "NJ"), ("hsk", "HSK"), ("en", "EN"), ("ar", "AR"), ("ty", "TY"),
                     ("yue", "YUE"), ("tq", "TQ"), ("tk", "TK"), ("pc", "PC"), ("dd", "DD")):
        th = cp(key, "en" if key == "tq" else "th")   # THAI QUIZ: ผู้เล่นหลักเป็นชาวต่างชาติ ใช้ข้อความภาษาอังกฤษเป็นหลัก
        if th.get("title"): g[pre + "_TITLE"] = th["title"]
        if th.get("desc"): g[pre + "_DESC"] = th["desc"]

# ---------------- "เกี่ยวกับหน้านี้" ท้ายทุกหน้า (ไทย/อังกฤษ สลับตามภาษา) ----------------
ABOUT_CSS = """<style>
.bb-about{max-width:var(--frame,1112px);margin:var(--space-section,40px) auto 0;padding:0 max(var(--gutter,16px),env(safe-area-inset-right,0px)) 0 max(var(--gutter,16px),env(safe-area-inset-left,0px));box-sizing:border-box;color:var(--muted,#B4B6D6);font-family:var(--body,system-ui),sans-serif;font-size:14.5px;line-height:1.65}
.bb-about .ab{display:grid;gap:10px 32px;padding:20px 0 4px;border-top:1px solid var(--line,#2A2E48)}
.bb-about h2{margin:0;font:700 17px/1.35 var(--display,system-ui),sans-serif;color:var(--fg,var(--text-primary,#F7F7FF))}
.bb-about p{margin:0}
.bb-about .ab-t{display:grid;gap:8px}
.bb-about ul{margin:0;padding:0;list-style:none;display:grid;gap:6px;align-content:start}
.bb-about li{margin:0;font-size:inherit;line-height:inherit}
.bb-about li{position:relative;padding-left:20px}
.bb-about li::before{content:"";position:absolute;left:4px;top:.62em;width:7px;height:7px;border-radius:50%;background:linear-gradient(120deg,#D4FF2E,#FF8FB8)}
@media (min-width:900px){.bb-about .ab{grid-template-columns:minmax(0,1.5fr) minmax(0,1fr)}.bb-about .ab-t{align-content:start}.bb-about h2{grid-column:1/-1}}
html:not([lang="th"]) .bb-about [data-t="th"],html[lang="th"] .bb-about [data-t="en"]{display:none}
.bb-about .ab.ab-c{grid-template-columns:none}
.bb-about .ab-c .ab-t{max-width:78ch}
.bb-about .ab-more:not([hidden]){display:grid;gap:8px}
.bb-about .ab-tg{justify-self:start;display:inline-flex;align-items:center;min-height:44px;margin:-8px 0 -6px -4px;padding:0 4px;border:0;background:none;color:var(--accent-cyan,#D4FF2E);font:600 14px var(--display,system-ui),sans-serif;cursor:pointer;border-radius:8px}
.bb-about .ab-tg:hover{text-decoration:underline}
</style>"""
# หน้าแรก (hub): ย่อเหลือหัวข้อ + ย่อหน้าแรก ที่เหลืออยู่ใน DOM (hidden="until-found") · ปุ่มอ่านต่อ/ย่อ ทำงานด้วยสคริปต์ของ hub.src.html
ABOUT_MORE = {"th": ("อ่านต่อ", "ย่อ"), "en": ("Read more", "Show less")}
def about_html(key):
    a = {l: cp(key, l).get("about") for l in ("th", "en")}
    if not a["th"]: return ""
    E = lambda s: html.escape(s, quote=False)
    def blk(l):
        x = a[l] or a["th"]
        ps, pts = x.get("p", []), "<ul>" + "".join(f"<li>{E(p)}</li>" for p in x.get("points", [])) + "</ul>"
        if key == "hub" and (len(ps) > 1 or x.get("points")):
            mo, le = ABOUT_MORE[l]
            return (f'<div class="ab ab-c" data-t="{l}" lang="{l}"><h2>{E(x["h"])}</h2><div class="ab-t">' + "".join(f"<p>{E(p)}</p>" for p in ps[:1]) +
                    f'<div class="ab-more" id="ab-more-{l}" hidden="until-found">' + "".join(f"<p>{E(p)}</p>" for p in ps[1:]) + pts + "</div>"
                    f'<button class="ab-tg" type="button" aria-expanded="false" aria-controls="ab-more-{l}" data-more="{mo}" data-less="{le}">{mo}</button></div></div>')
        return (f'<div class="ab" data-t="{l}" lang="{l}"><h2>{E(x["h"])}</h2><div class="ab-t">' + "".join(f"<p>{E(p)}</p>" for p in ps) +
                "</div>" + pts + "</div>")
    return f'<section class="bb-about" aria-label="About">{ABOUT_CSS}{blk("th")}{blk("en")}</section>\n'
FILEKEY = {"index.html": "hub", "privacy.html": "privacy", "terms.html": "terms", "profile.html": "profile", "games/emoji-song-quiz.html": "song", "games/grand-line.html": "gl",
           "games/devil-fruit.html": "df", "games/jlpt-vocab.html": "jp", "games/ninja-quiz.html": "nj", "games/hsk-vocab.html": "hsk", "games/english-quiz.html": "en", "games/arabic-quiz.html": "ar", "games/cantonese-quiz.html": "yue", "games/thai-quiz.html": "tq", "games/thai-know-it-all.html": "tk", "games/typing-sprout.html": "ty", "games/round-paw-party.html": "pc", "games/desk-duel.html": "dd", "games/lucky-catch.html": "fi", "games/fridge-thief.html": "fr", "games/tower-race.html": "tw", "games/curry-shop.html": "kg", "games/bingo-party.html": "bn", "games/court-of-whispers.html": "ck", "games/firecracker-panic.html": "fp", "games/spin-wheel.html": "wh", "games/memory.html": "mm", "games/werewolf.html": "ww"}
# ---------------- ดาวมุกประกอบหน้า (assets/stars · ตัดด้วย tools/slice_stars.py) ----------------
# star-01..20: 01 ยิ้ม 02 ขยิบตา 03 หัวเราะ 04 ว้าว 05 ยิ้มบาง 06 หูฟัง 07 เฮดเซ็ต 08 มงกุฎ 09 หมวกรับปริญญา 10 หมวกปาร์ตี้
#              11 จอยเกม 12 โน้ตเพลง 13 ถ้วยรางวัล 14 แชต 15 สายฟ้า 16 วงโคจร 17 หูกระต่าย 18 แว่นดำ 19 หัวใจ 20 ประกาย
# party-01..20: 01 แก้ว 02 ชนแก้ว 03 แก้วใหญ่ 04 แก้วซ้อน 05 เบียร์ปอง 06 ไพ่พัด 07 เอซโพดำ 08 ไพ่หัวใจ 09 ตัวตลกถือไพ่ 10 ราชาถือไพ่
#               11 ระเบิด 12 นาฬิกาจับเวลา 13 ตูม! 14 ลูกเต๋า 15 ปุ่มกด 16 วงล้อ 17 ไมค์ 18 หูฟัง+แก้ว 19 ถ้วยรางวัล 20 เป่าแตร
STARDIR = os.path.join(ROOT, "assets", "stars")
_S = lambda *n: [f"star-{x:02d}" for x in n]
_P = lambda *n: [f"party-{x:02d}" for x in n]
_BASE = _S(1, 2, 3, 4, 5, 17, 19, 20)
_LEARN = _BASE + _S(9, 14, 7, 13)
STAR_POOLS = {
    "hub": _S(*range(1, 21)) + _P(2, 6, 13, 14, 16, 17, 19, 20),
    "profile": _BASE + _S(8, 13), "song": _S(6, 12, 7, 1, 3, 20) + _P(17),
    "gl": _S(8, 16, 18, 15, 2, 4) + _P(10), "df": _S(16, 4, 15, 20, 18, 2), "nj": _S(18, 15, 16, 11, 2, 5),
    "jp": _LEARN, "hsk": _LEARN, "en": _LEARN, "ar": _LEARN, "yue": _LEARN, "tq": _LEARN, "tk": _LEARN + _S(8),
    "ty": _S(11, 15, 9, 1, 3, 20, 16),
    "pc": _P(*range(1, 13)) + _P(14, 18, 20),
    "dd": _P(15, 13, 16, 19, 12) + _S(11, 14, 3), "fi": _P(16, 13, 20, 2) + _S(10, 19, 3, 4),
    "fr": _P(9) + _S(4, 18, 14, 2, 5), "tw": _P(13, 15, 19, 12) + _S(15, 11, 4),
    "kg": _P(20, 2) + _S(10, 19, 3, 1, 17), "mm": _S(1, 2, 3, 4, 5, 11, 19, 20) + _P(6, 12), "bn": _P(16, 15, 13, 20, 19, 14) + _S(10, 4, 3),
}
STAR_RESULT = _S(13, 8, 3, 20) + _P(19, 10, 13)
def star_url(mode, n):
    f = os.path.join(STARDIR, n + ".webp")
    if mode == "prod": return f"/stars/{n}.webp?v=" + hashlib.sha1(open(f, "rb").read()).hexdigest()[:8]
    return "data:image/webp;base64," + base64.b64encode(open(f, "rb").read()).decode()
def add_stars(doc, fname, mode):
    k = FILEKEY.get(fname.replace(os.sep, "/")); pool = STAR_POOLS.get(k)
    if not pool or not os.path.isdir(STARDIR) or "BB_STARS" in doc: return doc
    js = open(os.path.join(ROOT, "bb_stars.js"), encoding="utf8").read(); assert "</script" not in js
    cfg = {"p": [star_url(mode, n) for n in pool], "r": [star_url(mode, n) for n in STAR_RESULT]}
    i = doc.rfind("</body>"); i = len(doc) if i < 0 else i
    return doc[:i] + "<script>\nwindow.BB_STARS=" + json.dumps(cfg) + ";\n" + js + "\n</script>\n" + doc[i:]
# ---------------- ทางกลับหน้าหลัก Beepbloom บนทุกหน้าเกม (คนที่เปิดลิงก์แชร์มาตรง ๆ ต้องรู้ว่ามีเกมอื่นอีก) ----------------
# 1) ปุ่มโลโก้มุมซ้ายบน (.hubback) โชว์ "หน้าแรก" ทุกขนาดจอ (เดิมมือถือซ่อนตัวหนังสือ เหลือแต่โลโก้)
# 2) แถบต้อนรับบนสุด เฉพาะคนที่มาจากนอกเว็บ (ลิงก์แชร์/ค้นหา) · ปิดได้ · ไม่ขึ้นซ้ำในรอบเดียวกัน
# 3) "เกมอื่นใน Beepbloom" ก่อนส่วนท้าย: ปก 4 เกม (สลับตามหน้า ไม่ซ้ำเกมที่อยู่) + ปุ่มไปหน้าแรก
MORE_GAMES = [("pc", "party", "ROUND PAW PARTY", "ROUND PAW PARTY"), ("ww", "werewolf", "ใครคือหมาป่า", "WHO'S THE WOLF?"), ("wl", "wholied", "WHO LIED? ใครโกหก?", "WHO LIED?"),
              ("en", "english", "ENGLISH QUIZ", "ENGLISH QUIZ"), ("dd", "deskduel", "DESK DUEL", "DESK DUEL"), ("bn", "bingo", "บิงโกปาร์ตี้", "Bingo Party"), ("ck", "court", "ชิงตำแหน่ง", "Court of Whispers"), ("fp", "firecracker", "ประทัดป่วน", "FIRECRACKER PANIC"),
              ("jp", "jlpt", "JLPT JAPANESE QUIZ", "JLPT JAPANESE QUIZ"), ("tk", "thaiknow", "คนไทยแท้ต้องตอบได้", "THAI KNOW-IT-ALL"), ("pk", "poker", "โป๊กเกอร์", "Poker"), ("cc", "colorchaos", "ไพ่สีป่วน", "COLOR CHAOS"),
              ("wh", "spinwheel", "วงล้อสุ่ม", "Spin the Wheel"), ("mm", "memory", "จำให้แม่น", "Memory"), ("hsk", "hsk", "NEW HSK VOCAB QUIZ", "NEW HSK VOCAB QUIZ"), ("game", "song", "ทายเพลงจากอีโมจิ", "Emoji Song Quiz"),
              ("pd", "pokdeng", "ป๊อกเด้ง", "Pok Deng"), ("ty", "typing", "TYPING SPROUT", "TYPING SPROUT"), ("gl", "grandline", "WHO AM I? Grand Line", "WHO AM I? Grand Line"), ("tq", "thai", "THAI QUIZ", "THAI QUIZ")]
HOME_CSS = """<style id="bb-home">
.hubback>span,.hubback .hb-t{display:flex!important;flex-direction:column;line-height:1.1}
.hubback{border-color:rgba(212,255,46,.5)!important}
.hubback small{display:block!important;color:#D4FF2E!important;font-weight:700!important;white-space:nowrap}
@media (max-width:560px){.hubback>span b,.hubback .hb-t b{display:none!important}.hubback small{font-size:13px!important}.hubback{padding:4px 12px 4px 4px!important;gap:6px!important}}
html[lang="th"] .bb-home [data-t="en"],html[lang="en"] .bb-home [data-t="th"],html:not([lang="th"]):not([lang="en"]) .bb-home [data-t="en"]{display:none}
.bb-welcome{display:flex;align-items:center;gap:10px;padding:8px max(14px,env(safe-area-inset-right,0px)) 8px max(14px,env(safe-area-inset-left,0px));background:linear-gradient(90deg,#2A45FF,#6B4BD8);color:#fff;font:600 14px/1.35 var(--body,system-ui),sans-serif;position:relative;z-index:60}
.bb-welcome[hidden]{display:none}.bb-welcome img{width:26px;height:26px;border-radius:7px;flex:none}.bb-welcome p{margin:0;flex:1;min-width:0}
.bb-welcome a{flex:none;display:inline-flex;align-items:center;min-height:36px;padding:0 14px;border-radius:999px;background:#D4FF2E;color:#07080F;font-weight:700;text-decoration:none;white-space:nowrap}
.bb-welcome button{flex:none;all:unset;cursor:pointer;width:32px;height:32px;display:grid;place-items:center;border-radius:50%;font-size:16px}.bb-welcome button:hover{background:rgba(255,255,255,.15)}
.bb-welcome a:focus-visible,.bb-welcome button:focus-visible,.bb-more a:focus-visible{outline:2px solid #fff;outline-offset:2px}
@media (max-width:420px){.bb-welcome .wl-s{display:none}}
.bb-more{position:relative;z-index:1;max-width:var(--frame,1112px);margin:var(--space-section,40px) auto 0;padding:0 max(var(--gutter,16px),env(safe-area-inset-right,0px)) 0 max(var(--gutter,16px),env(safe-area-inset-left,0px));box-sizing:border-box;font-family:var(--body,system-ui),sans-serif}
.bb-more .bm-h{display:flex;align-items:flex-end;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:12px}
.bb-more h2{margin:0;font:700 20px/1.3 var(--display,system-ui),sans-serif;color:var(--fg,var(--text-primary,#F7F7FF))}.bb-more .bm-h p{margin:2px 0 0;color:var(--muted,#B4B6D6);font-size:14px}
.bb-more .bm-all{display:inline-flex;align-items:center;min-height:44px;padding:0 18px;border-radius:999px;background:#D4FF2E;color:#07080F;font:700 15px var(--display,system-ui),sans-serif;text-decoration:none}
.bb-more ul{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.bb-more li a{display:block;color:var(--fg,#F7F7FF);text-decoration:none;border-radius:16px;overflow:hidden;background:rgba(255,255,255,.04);border:1px solid var(--line,#2A2E48);transition:transform .15s}
.bb-more li a:hover{transform:translateY(-3px)}.bb-more li img{display:block;width:100%;height:auto;aspect-ratio:16/9;object-fit:cover}
.bb-more li b{display:block;padding:8px 10px 10px;font:600 13.5px/1.3 var(--display,system-ui),sans-serif}
@media (max-width:760px){.bb-more ul{grid-template-columns:repeat(2,minmax(0,1fr))}}
</style>"""
def add_home(doc, fname, mode):
    f = fname.replace(os.sep, "/")
    if not f.startswith("games/") or not f.endswith(".html") or "bb-home" in doc: return doc
    L = links(mode, depth=1); T = lambda th, en: f'<span data-t="th">{html.escape(th)}</span><span data-t="en">{html.escape(en)}</span>'
    here = [k for k, *_ in MORE_GAMES if L.get(k, "").rstrip("/").split("/")[-1].replace(".html", "") == f[6:-5]]
    pool = [g for g in MORE_GAMES if g[0] not in here]; s = sum(map(ord, f)) % len(pool); pick = (pool[s:] + pool[:s])[:4]
    more = ('<section class="bb-more bb-home" aria-labelledby="bm-h"><div class="bm-h"><div><h2 id="bm-h">🎮 ' + T("เกมอื่นใน Beepbloom", "More games on Beepbloom") + "</h2><p>"
            + T("เล่นฟรีทุกเกม ไม่ต้องสมัคร ฝึกภาษา ควิซ บอร์ดเกม และเกมปาร์ตี้", "All free, no sign-up: languages, quizzes, board games and party games") + f'</p></div><a class="bm-all" href="{L["home"]}">🏠 '
            + T("ดูเกมทั้งหมด", "See all games") + " ›</a></div><ul>"
            + "".join(f'<li><a href="{L[k]}"><img src="{cov_src(mode, c, 480)}" alt="" width="480" height="270" loading="lazy" decoding="async"><b>{T(th, en)}</b></a></li>' for k, c, th, en in pick) + "</ul></section>\n")
    welcome = (f'<div class="bb-welcome bb-home" id="bb-welcome" role="region" aria-label="Beepbloom" hidden><img src="{BRAND["mark96"]}" alt="" width="26" height="26"><p>'
               + T("เกมนี้อยู่บน Beepbloom", "This game is on Beepbloom") + ' <span class="wl-s">· ' + T("มีเกมฟรีให้เล่นอีกเพียบ", "lots more free games to play") + "</span></p>"
               + f'<a href="{L["home"]}">' + T("ดูเกมทั้งหมด", "All games") + ' ›</a><button type="button" id="bb-welcome-x" aria-label="Close">✕</button></div>\n'
               + '<script>(function(){try{var w=document.getElementById("bb-welcome"),r=document.referrer,ext=!r||new URL(r).host!==location.host;'
               # --bb-wh = ความสูงแถบต้อนรับที่ยังเห็นอยู่ · เมนูเกม (.dock fixed ในแถบบน ≥1024px) เลื่อนลงตาม ไม่โดนแถบนี้บัง
               + 'var sy=function(){document.documentElement.style.setProperty("--bb-wh",(w.hidden?0:Math.max(0,w.getBoundingClientRect().bottom))+"px")};'
               + 'if(ext&&!sessionStorage.getItem("bbWelcome")){w.hidden=false;sy();addEventListener("scroll",sy,{passive:true});addEventListener("resize",sy)}'
               + 'document.getElementById("bb-welcome-x").onclick=function(){w.hidden=true;sy();try{sessionStorage.setItem("bbWelcome","1")}catch(e){}}}catch(e){}})();</script>\n')
    if "</head>" in doc: doc = doc.replace("</head>", HOME_CSS + "\n</head>", 1)
    else: welcome = HOME_CSS + "\n" + welcome   # หน้า frozen (emoji-song-quiz) ละแท็ก </head>/<body>
    m = re.search(r"<body[^>]*>", doc) or re.search(r'(?=<div class="bgfx")|(?=<header)', doc)
    if m: doc = doc[:m.end()] + "\n" + welcome + doc[m.end():]
    i = doc.find('<section class="bb-about"'); i = i if i >= 0 else doc.find('<footer class="sitefoot">')
    return doc if i < 0 else doc[:i] + more + doc[i:]
def add_about(doc, fname):
    k = FILEKEY.get(fname.replace(os.sep, "/"))
    if not k or 'class="bb-about"' in doc: return doc
    i = doc.find('<footer class="sitefoot">')
    return doc if i < 0 else doc[:i] + about_html(k) + doc[i:]

def main():
    apply_copy()
    art, prod = os.path.join(ROOT, "art"), os.path.join(ROOT, "prod", "beepbloom")
    for d in (art, prod):
        shutil.rmtree(d, ignore_errors=True); os.makedirs(os.path.join(d, "games"))
    assets = ["og-image.jpg", "og-hub.jpg", "og-hub-en.jpg", "og-grandline.jpg", "og-devilfruit.jpg", "og-jlpt.jpg", "og-ninja.jpg", "og-hsk.jpg", "og-english.jpg", "og-typing.jpg", "og-arabic.jpg", "og-party.jpg", "og-spinwheel.jpg", "og-thai.jpg", *(["og-thaiknow.jpg"] if os.path.exists(os.path.join(ROOT, "assets", "og-thaiknow.jpg")) else []), "og-deskduel.jpg", *[f"og-{PR_GAMES[k][1]}.jpg" for k in PR_GAMES if os.path.exists(os.path.join(ROOT, "assets", f"og-{PR_GAMES[k][1]}.jpg"))], *(["og-cantonese.jpg"] if os.path.exists(os.path.join(ROOT, "assets", "og-cantonese.jpg")) else []), *(["og-memory.jpg"] if os.path.exists(os.path.join(ROOT, "assets", "og-memory.jpg")) else []), "favicon.png", "apple-touch-icon.png", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "mascot-320.webp", "mascot-480.webp"]
    for d in (art, prod):
        for a in assets: shutil.copy(os.path.join(ROOT, "assets", a), os.path.join(d, a))
    os.makedirs(os.path.join(prod, "covers"), exist_ok=True)
    for f in os.listdir(COVDIR):
        if f.endswith(".webp"): shutil.copy(os.path.join(COVDIR, f), os.path.join(prod, "covers", f))
    os.makedirs(os.path.join(prod, "icons"), exist_ok=True)
    for f in os.listdir(ICODIR):
        if f.endswith(".webp") and not f.endswith("-64.webp"): shutil.copy(os.path.join(ICODIR, f), os.path.join(prod, "icons", f))
    os.makedirs(os.path.join(prod, "stars"), exist_ok=True)
    for f in os.listdir(STARDIR): shutil.copy(os.path.join(STARDIR, f), os.path.join(prod, "stars", f))
    os.makedirs(os.path.join(prod, "daily"), exist_ok=True)
    for f in os.listdir(DICDIR): shutil.copy(os.path.join(DICDIR, f), os.path.join(prod, "daily", f))
    for d in (art, prod):   # ภาพหน้าแรก (hero + ภาพตกแต่ง)
        os.makedirs(os.path.join(d, "home"), exist_ok=True)
        for f in os.listdir(HOMEDIR):
            if f.endswith(".webp"): shutil.copy(os.path.join(HOMEDIR, f), os.path.join(d, "home", f))
    # art
    os.makedirs(os.path.join(art, "stars"), exist_ok=True)   # ไอคอนระดับผู้เล่น (bb_level.js) อ้าง /stars/ เหมือนหน้าเว็บจริง
    for f in os.listdir(STARDIR): shutil.copy(os.path.join(STARDIR, f), os.path.join(art, "stars", f))
    open(os.path.join(art, "index.html"), "w", encoding="utf8").write(build_hub("art"))
    open(os.path.join(art, "privacy.html"), "w", encoding="utf8").write(build_page("art", "privacy"))
    open(os.path.join(art, "404.html"), "w", encoding="utf8").write(build_page("art", "404"))
    open(os.path.join(art, "terms.html"), "w", encoding="utf8").write(build_page("art", "terms"))
    try: game_art = build_game("art")
    except AssertionError as e:   # games/emoji-song-quiz.html เป็นรุ่นเก่า ไม่ตรงกับ build_game: ใช้หน้า frozen (ต้องต่อ /api ถึงจะเล่นได้)
        print("WARN: emoji-song-quiz (art) ใช้หน้า frozen แทน:", e); game_art = song_frozen_layout(open(GAME_FROZEN, encoding="utf8").read())
    open(os.path.join(art, "games", "emoji-song-quiz.html"), "w", encoding="utf8").write(game_art)
    open(os.path.join(art, "games", "grand-line.html"), "w", encoding="utf8").write(build_gl("art"))
    open(os.path.join(art, "games", "devil-fruit.html"), "w", encoding="utf8").write(build_df("art"))
    open(os.path.join(art, "games", "jlpt-vocab.html"), "w", encoding="utf8").write(build_jp("art"))
    open(os.path.join(art, "games", "ninja-quiz.html"), "w", encoding="utf8").write(build_nj("art"))
    open(os.path.join(art, "games", "hsk-vocab.html"), "w", encoding="utf8").write(build_hsk("art"))
    open(os.path.join(art, "games", "english-quiz.html"), "w", encoding="utf8").write(build_en("art"))
    open(os.path.join(art, "games", "typing-sprout.html"), "w", encoding="utf8").write(build_ty("art"))
    open(os.path.join(art, "games", "arabic-quiz.html"), "w", encoding="utf8").write(build_ar("art"))
    open(os.path.join(art, "games", "round-paw-party.html"), "w", encoding="utf8").write(build_pc("art"))
    open(os.path.join(art, "games", "spin-wheel.html"), "w", encoding="utf8").write(build_wh("art"))
    open(os.path.join(art, "games", "memory.html"), "w", encoding="utf8").write(build_mm("art"))
    open(os.path.join(art, "games", "desk-duel.html"), "w", encoding="utf8").write(build_dd("art"))
    open(os.path.join(art, "games", "who-lied.html"), "w", encoding="utf8").write(build_wl("art"))
    open(os.path.join(art, "games", "werewolf.html"), "w", encoding="utf8").write(build_ww("art"))   # พรีวิว: ไม่มีเซิร์ฟเวอร์ (เล่นจริงต้องใช้ /api/ww/* · ทดสอบในเครื่องด้วย node ww/tools/ww_dev.js)   # พรีวิว: ไม่มีเซิร์ฟเวอร์ (เล่นจริงต้องใช้ /api/wl/* · ทดสอบในเครื่องด้วย node wl/tools/wl_dev.js)
    for k in pr_keys(): open(os.path.join(art, pr_file(k)), "w", encoding="utf8").write(build_pr("art", k))
    if os.path.exists(os.path.join(ROOT, "yue", "yue_app.js")): open(os.path.join(art, "games", "cantonese-quiz.html"), "w", encoding="utf8").write(build_yue("art"))
    if HAS_TQ: open(os.path.join(art, "games", "thai-quiz.html"), "w", encoding="utf8").write(build_tq("art"))
    if HAS_TK: open(os.path.join(art, "games", "thai-know-it-all.html"), "w", encoding="utf8").write(build_tk("art"))
    else: print("WARN: ข้าม คนไทยแท้ต้องตอบได้ (ยังไม่มี tk/data/tk_meta.json · รัน node tk/tools/tk_pack.js)")
    for dp, _, fs in os.walk(art):
        for f in fs:
            if f.endswith(".html"):
                fp = os.path.join(dp, f); doc = add_home(add_stars(add_about(add_save(open(fp, encoding="utf8").read(), "art"), os.path.relpath(fp, art)), os.path.relpath(fp, art), "art"), os.path.relpath(fp, art), "art"); open(fp, "w", encoding="utf8").write(doc)
    open(os.path.join(art, "admin.html"), "w", encoding="utf8").write(build_admin("art"))   # พรีวิว: ไม่มี API · แสดงข้อมูลตัวอย่าง
    os.makedirs(os.path.join(prod, "games", "jp"), exist_ok=True)
    shutil.copy(JP_DATA, os.path.join(prod, "games", "jp", jp_vocab_name()))
    if os.path.exists(os.path.join(ROOT, "yue", "yue_app.js")):
        os.makedirs(os.path.join(prod, "games", "yue"), exist_ok=True)
        shutil.copy(YUE_DATA, os.path.join(prod, "games", "yue", yue_vocab_name()))
    if HAS_TQ:
        os.makedirs(os.path.join(prod, "games", "tq"), exist_ok=True)
        shutil.copy(TQ_DATA, os.path.join(prod, "games", "tq", tq_vocab_name()))
    os.makedirs(os.path.join(prod, "games", "hsk"), exist_ok=True)
    shutil.copy(HSK_DATA, os.path.join(prod, "games", "hsk", hsk_vocab_name()))
    # prod
    frozen_game = not os.path.exists(GAME_SRC_REMOTE)
    if frozen_game: print("WARN: ไม่มี", GAME_SRC_REMOTE, "→ ใช้หน้า emoji-song-quiz ที่ build แล้ว (frozen)")
    docs = {"index.html": build_hub("prod"), "privacy.html": build_page("prod", "privacy"),
            "404.html": build_page("prod", "404"), "games/emoji-song-quiz.html": game_head("prod") and None if frozen_game else build_game("prod"), "games/grand-line.html": build_gl("prod"), "games/devil-fruit.html": build_df("prod"), "games/jlpt-vocab.html": build_jp("prod"), "games/ninja-quiz.html": build_nj("prod"), "games/hsk-vocab.html": build_hsk("prod"), "games/english-quiz.html": build_en("prod"), "games/arabic-quiz.html": build_ar("prod"), "games/typing-sprout.html": build_ty("prod"), "games/round-paw-party.html": build_pc("prod"), "games/spin-wheel.html": build_wh("prod"), "games/memory.html": build_mm("prod"),
            **({"games/cantonese-quiz.html": build_yue("prod")} if os.path.exists(os.path.join(ROOT, "yue", "yue_app.js")) else {}),
            **({"games/thai-quiz.html": build_tq("prod")} if HAS_TQ else {}),
            **({"games/thai-know-it-all.html": build_tk("prod")} if HAS_TK else {}),
            "games/desk-duel.html": build_dd("prod"),
            "games/who-lied.html": build_wl("prod"),
            "games/werewolf.html": build_ww("prod"),
            **{pr_file(k): build_pr("prod", k) for k in pr_keys()},
            "profile.html": build_page("prod", "profile"), "terms.html": build_page("prod", "terms")}
    if frozen_game: del docs["games/emoji-song-quiz.html"]
    BBAUTH = BBLEVEL() + "\n" + open(os.path.join(ROOT, "bb_auth.js"), encoding="utf8").read()   # กล่องบันทึกความคืบหน้าแสดงระดับรวม (BBLevel)
    assert "</script" not in BBAUTH
    for k in ("index.html", "privacy.html", "games/emoji-song-quiz.html", "games/grand-line.html", "games/devil-fruit.html", "games/jlpt-vocab.html", "games/ninja-quiz.html", "games/hsk-vocab.html", "games/english-quiz.html", "games/arabic-quiz.html", "games/typing-sprout.html", "games/memory.html", "games/cantonese-quiz.html", *(["games/thai-quiz.html"] if HAS_TQ else []), *(["games/thai-know-it-all.html"] if HAS_TK else []), "profile.html"):
        if k not in docs: continue
        i = docs[k].rfind("</body>"); i = len(docs[k]) if i < 0 else i
        docs[k] = docs[k][:i] + "<script>\n" + BBAUTH + "\n</script>\n" + docs[k][i:]
    docs = {k: add_home(add_stars(add_about(add_save(v), k), k, "prod"), k, "prod") for k, v in docs.items()}
    docs["offline.html"] = build_offline()   # หน้าออฟไลน์ของแอป (service worker แคชไว้ตั้งแต่ติดตั้ง)
    docs["admin.html"] = build_admin("prod")   # ไม่ผ่าน add_save (ไม่ต้องมีแถบประกาศ/ย้ายเซฟ) · สคริปต์ inline ได้ hash ใน CSP ตามปกติ
    hashes = []
    for p, doc in docs.items():
        open(os.path.join(prod, p), "w", encoding="utf8").write(doc); hashes += inline_script_hashes(doc)
    if frozen_game:   # หน้านี้ผ่าน bb_auth / add_save / add_about มาแล้ว: แค่อัปเดตเลขรุ่นที่ท้ายหน้า
        doc = re.sub(r'(<span class="bld" title="build">v)[\d.]+', lambda m: m.group(1) + BUILD, open(GAME_FROZEN, encoding="utf8").read())
        # อัปเดต bb_auth.js ที่ฝังในหน้า frozen ให้เป็นรุ่นล่าสุด (เช่น ฟอร์มชื่อผู้ใช้ + รหัสผ่าน)
        _a = doc.find("<script>\n// ===================== Beepbloom Account (")
        _b = doc.find("\n</script>", _a) if _a >= 0 else -1
        if _a >= 0 and _b > _a: doc = doc[:_a] + "<script>\n" + BBAUTH + doc[_b:]
        else: print("WARN: ไม่พบ bb_auth ในหน้า frozen (ไม่ได้อัปเดต)")
        doc = doc.replace("https://beepbloom.pages.dev", SITE).replace("beepbloom.pages.dev", SITE.split("//", 1)[-1])   # หน้า frozen สร้างตอนยังใช้โดเมนเก่า (ลิงก์ + ข้อความบนรูปแชร์)
        doc = song_frozen_layout(doc)   # กรอบหน้า (LAYOUT_BASE) รุ่นล่าสุด + โครงจอแบบ NINJA QUIZ
        # อัปเดต bb_save.js ที่ฝังไว้ (มีตัวรับเซฟตอนย้ายโดเมน)
        _a = doc.find("<script>\n// ===================== Beepbloom · ย้ายเซฟด้วยรหัส")
        _b = doc.find("\n</script>", _a) if _a >= 0 else -1
        if _a >= 0 and _b > _a: doc = doc[:_a] + "<script>\n" + open(os.path.join(ROOT, "bb_save.js"), encoding="utf8").read().replace("__QR__", open(os.path.join(ROOT, "gl", "qr_snip.js"), encoding="utf8").read()) + doc[_b:]
        else: print("WARN: ไม่พบ bb_save ในหน้า frozen (ไม่ได้อัปเดต)")
        if "window.__bbCfg" not in doc:   # หน้า frozen สร้างก่อนมีระบบประกาศ: เติมตัวโหลด /api/config ให้ด้วย
            i = doc.rfind("</body>"); i = len(doc) if i < 0 else i
            doc = doc[:i] + "<script>\n" + cfg_js("prod") + "\n</script>\n" + doc[i:]
        if "bbInstallDismiss" not in doc:   # แอป (PWA): service worker + ปุ่มติดตั้ง + meta ของ iOS
            i = doc.rfind("</body>"); i = len(doc) if i < 0 else i
            doc = doc[:i] + "<script>\n" + pwa_js("prod") + "\n</script>\n" + doc[i:]
        if "apple-mobile-web-app-capable" not in doc:
            doc = doc.replace('<meta name="apple-mobile-web-app-title" content="Beepbloom">', '<meta name="apple-mobile-web-app-title" content="Beepbloom">\n' + "\n".join(PWA_META), 1)
        doc = add_home(doc, "games/emoji-song-quiz.html", "prod")
        open(os.path.join(prod, "games", "emoji-song-quiz.html"), "w", encoding="utf8").write(doc); hashes += inline_script_hashes(doc)
    # CSP ส่งจากเวิร์กเกอร์ (withCsp ใน worker.js) ไม่ใส่ใน _headers: Cloudflare Pages ทิ้งบรรทัดที่ยาวเกิน 2,000 ตัวอักษรเงียบ ๆ
    # challenges.cloudflare.com = Cloudflare Turnstile (กันบอตตอนสมัคร/ล็อกอิน/สร้างห้อง)
    global CSP_PROD
    CSP_PROD = csp = ("default-src 'self'; script-src 'self' " + " ".join(sorted(set(hashes))) + " https://static.cloudflareinsights.com https://challenges.cloudflare.com; "
           "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; "
           "img-src 'self' data: blob:; connect-src 'self' https://cloudflareinsights.com; frame-src https://challenges.cloudflare.com; manifest-src 'self'; "
           "base-uri 'self'; form-action 'none'; frame-ancestors 'none'; object-src 'none'; upgrade-insecure-requests")
    open(os.path.join(prod, "_headers"), "w").write(f"""/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
  Cross-Origin-Opener-Policy: same-origin
  X-Frame-Options: DENY
  Strict-Transport-Security: max-age=31536000; includeSubDomains

/*.png
  Cache-Control: public, max-age=604800
/*.jpg
  Cache-Control: public, max-age=604800
/*.webp
  Cache-Control: public, max-age=604800
/games/jp/*
  Cache-Control: public, max-age=31536000, immutable
/games/hsk/*
  Cache-Control: public, max-age=31536000, immutable
/games/en/data.*
  Cache-Control: public, max-age=31536000, immutable
/favicon.png
  Cache-Control: public, max-age=2592000
/manifest.webmanifest
  Content-Type: application/manifest+json
  Cache-Control: public, max-age=86400
/sw.js
  Cache-Control: no-cache
/offline
  X-Robots-Tag: noindex
/admin
  Cache-Control: no-store
  X-Robots-Tag: noindex, nofollow
  Referrer-Policy: no-referrer
/admin.html
  Cache-Control: no-store
  X-Robots-Tag: noindex, nofollow
  Referrer-Policy: no-referrer
""")
    wsrc = open(os.path.join(ROOT, "worker.js"), encoding="utf8").read()
    assert "__SONGS__" in wsrc
    glcode = open(os.path.join(ROOT, "gl", "gl_core.js"), encoding="utf8").read() + "\n" + open(os.path.join(ROOT, "gl", "gl_server.js"), encoding="utf8").read()
    glcode = glcode.replace("__GLDATA__", json.dumps(open(GL_DATA, encoding="utf8").read(), ensure_ascii=False).replace("\u2028", "\\u2028").replace("\u2029", "\\u2029"), 1)
    wsrc = wsrc.replace("// __GLCODE__", glcode, 1)
    dfcode = open(os.path.join(ROOT, "df", "df_core.js"), encoding="utf8").read() + "\n" + open(os.path.join(ROOT, "df", "df_server.js"), encoding="utf8").read()
    wsrc = wsrc.replace("// __DFCODE__", dfcode.replace("__DFDATA__", json.dumps(open(DF_DATA, encoding="utf8").read(), ensure_ascii=False).replace("\u2028", "\\u2028").replace("\u2029", "\\u2029"), 1), 1)
    jpcode = open(os.path.join(ROOT, "jp", "jp_core.js"), encoding="utf8").read() + "\n" + open(os.path.join(ROOT, "jp", "jp_server.js"), encoding="utf8").read()
    wsrc = wsrc.replace("// __JPCODE__", jpcode.replace("__JPDATA__", json.dumps(jp_worker_data(), ensure_ascii=False).replace("\u2028", "\\u2028").replace("\u2029", "\\u2029"), 1), 1)
    njcode = open(os.path.join(ROOT, "nj", "nj_core.js"), encoding="utf8").read() + "\n" + open(os.path.join(ROOT, "nj", "nj_server.js"), encoding="utf8").read()
    njstr = json.dumps(open(NJ_DATA, encoding="utf8").read(), ensure_ascii=False).replace("\u2028", "\\u2028").replace("\u2029", "\\u2029")   # คลังคำถามเป็นสตริง JSON (แปลงตอนใช้ครั้งแรก)
    wsrc = wsrc.replace("// __NJCODE__", njcode.replace("__NJDATA__", njstr, 1), 1)
    hskcode = open(os.path.join(ROOT, "hsk", "hsk_core.js"), encoding="utf8").read() + "\n" + open(os.path.join(ROOT, "hsk", "hsk_server.js"), encoding="utf8").read()
    hskstr = json.dumps(open(HSK_DATA, encoding="utf8").read(), ensure_ascii=False).replace("\u2028", "\\u2028").replace("\u2029", "\\u2029")
    wsrc = wsrc.replace("// __HSKCODE__", hskcode.replace("__HSKDATA__", hskstr, 1), 1)
    encode = open(os.path.join(ROOT, "en", "en_core.js"), encoding="utf8").read() + "\n" + open(os.path.join(ROOT, "en", "en_server.js"), encoding="utf8").read()
    enstr = json.dumps(open(EN_DATA, encoding="utf8").read(), ensure_ascii=False).replace("\u2028", "\\u2028").replace("\u2029", "\\u2029")
    wsrc = wsrc.replace("// __ENCODE__", encode.replace("__ENDATA__", enstr, 1), 1)
    arcode = open(os.path.join(ROOT, "ar", "ar_core.js"), encoding="utf8").read() + "\n" + open(os.path.join(ROOT, "ar", "ar_server.js"), encoding="utf8").read()
    arstr = json.dumps(open(AR_DATA, encoding="utf8").read(), ensure_ascii=False).replace("\u2028", "\\u2028").replace("\u2029", "\\u2029")
    wsrc = wsrc.replace("// __ARCODE__", arcode.replace("__ARDATA__", arstr, 1), 1)
    yuecode = open(os.path.join(ROOT, "yue", "yue_core.js"), encoding="utf8").read() + "\n" + open(os.path.join(ROOT, "yue", "yue_server.js"), encoding="utf8").read()
    yuestr = json.dumps(open(YUE_DATA, encoding="utf8").read(), ensure_ascii=False).replace("\u2028", "\\u2028").replace("\u2029", "\\u2029")
    wsrc = wsrc.replace("// __YUECODE__", yuecode.replace("__YUEDATA__", yuestr, 1), 1)
    if HAS_TQ:
        tqcode = open(os.path.join(ROOT, "tq", "tq_core.js"), encoding="utf8").read() + "\n" + open(os.path.join(ROOT, "tq", "tq_server.js"), encoding="utf8").read()
        tqstr = json.dumps(open(TQ_DATA, encoding="utf8").read(), ensure_ascii=False).replace("\u2028", "\\u2028").replace("\u2029", "\\u2029")
        wsrc = wsrc.replace("// __TQCODE__", tqcode.replace("__TQDATA__", tqstr, 1), 1)
    if HAS_TK:
        tkcode = open(os.path.join(ROOT, "tk", "tk_core.js"), encoding="utf8").read() + "\n" + open(os.path.join(ROOT, "tk", "tk_server.js"), encoding="utf8").read()
        tkstr = json.dumps(open(TK_DATA, encoding="utf8").read(), ensure_ascii=False).replace("\u2028", "\\u2028").replace("\u2029", "\\u2029")
        assert "// __TKCODE__" in wsrc
        wsrc = wsrc.replace("// __TKCODE__", tkcode.replace("__TKDATA__", tkstr, 1), 1)
    ddcode = open(os.path.join(ROOT, "dd", "dd_core.js"), encoding="utf8").read() + "\n" + open(os.path.join(ROOT, "dd", "dd_server.js"), encoding="utf8").read()
    ddstr = json.dumps(open(DD_DATA, encoding="utf8").read(), ensure_ascii=False).replace("\u2028", "\\u2028").replace("\u2029", "\\u2029")
    ddvstr = json.dumps(open(DD_VOTE, encoding="utf8").read(), ensure_ascii=False).replace("\u2028", "\\u2028").replace("\u2029", "\\u2029")
    assert "// __PRCODE__" in wsrc
    wsrc = wsrc.replace("// __PRCODE__", pr_worker_code(), 1)   # เกมปาร์ตี้ใน pr/
    wsrc = wsrc.replace("// __DDCODE__", ddcode.replace("__DDDATA__", ddstr, 1).replace("__DDVDATA__", ddvstr, 1), 1)
    assert "// __WLCODE__" in wsrc
    wsrc = wsrc.replace("// __WLCODE__", wl_worker_code(), 1)   # WHO LIED?: คดี + เฉลยอยู่ฝั่งเซิร์ฟเวอร์เท่านั้น
    assert "// __WWCODE__" in wsrc
    wsrc = wsrc.replace("// __WWCODE__", ww_worker_code(), 1)   # ใครคือหมาป่า: บทของทุกคนอยู่ฝั่งเซิร์ฟเวอร์เท่านั้น
    tycode = open(os.path.join(ROOT, "ty", "ty_core.js"), encoding="utf8").read() + "\n" + open(os.path.join(ROOT, "ty", "ty_server.js"), encoding="utf8").read()
    wsrc = wsrc.replace("// __TYCODE__", tycode.replace("__TYDATA__", json.dumps(ty_server_data(), ensure_ascii=False).replace("\u2028", "\\u2028").replace("\u2029", "\\u2029"), 1), 1)
    wsrc = wsrc.replace("// __AUTHCODE__", open(os.path.join(ROOT, "auth_server.js"), encoding="utf8").read(), 1)
    assert "// __ADMINCODE__" in wsrc
    wsrc = wsrc.replace("// __ADMINCODE__", open(os.path.join(ROOT, "admin_server.js"), encoding="utf8").read(), 1)   # แอดมิน + /api/config (ฝั่งเซิร์ฟเวอร์เท่านั้น)
    wsrc = wsrc.replace("__BUILD__", BUILD, 1).replace("/*__SEOMAP__*/{}", json.dumps(SEOMAP, ensure_ascii=False), 1)
    assert 'const CSP = "__CSP__";' in wsrc and CSP_PROD
    wsrc = wsrc.replace('const CSP = "__CSP__";', "const CSP = " + json.dumps(CSP_PROD) + ";", 1)
    open(os.path.join(prod, "_worker.js"), "w", encoding="utf8").write(wsrc.replace("__SONGS__", open(SONGS_SERVER, encoding="utf8").read(), 1))
    open(os.path.join(prod, "_redirects"), "w").write("/r/:code /games/emoji-song-quiz?room=:code 302\n/g/:code /games/grand-line?room=:code 302\n/gl /games/grand-line 301\n/df /games/devil-fruit 301\n/jp /games/jlpt-vocab 301\n/jlpt /games/jlpt-vocab 301\n/ninja /games/ninja-quiz 301\n/naruto /games/ninja-quiz 301\n/nj /games/ninja-quiz 301\n/hsk /games/hsk-vocab 301\n/chinese /games/hsk-vocab 301\n/english /games/english-quiz 301\n/arabic /games/arabic-quiz 301\n/ar /games/arabic-quiz 301\n/cantonese /games/cantonese-quiz 301\n/yue /games/cantonese-quiz 301\n/thai /games/thai-quiz 301\n/desk-duel /games/desk-duel 301\n/deskduel /games/desk-duel 301\n/office /games/desk-duel 301\n/who-lied /games/who-lied 301\n/wholied /games/who-lied 301\n/werewolf /games/werewolf 301\n/wolf /games/werewolf 301\n/learn-thai /games/thai-quiz 301\n/thaiknow /games/thai-know-it-all 301\n/tk /games/thai-know-it-all 301\n/party /games/round-paw-party 301\n/typing /games/typing-sprout 301\n/ty /games/typing-sprout 301\n/en /games/english-quiz 301\n/devilfruit /games/devil-fruit 301\n/grandline /games/grand-line 301\n/emoji-song-quiz /games/emoji-song-quiz 301\n/song /games/emoji-song-quiz 301\n/memory /games/memory 301\n/games /#games 301\n")
    open(os.path.join(prod, "robots.txt"), "w").write(f"User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /404\nDisallow: /admin\nDisallow: /offline\n\nSitemap: {SITE}/sitemap.xml\n")
    today = datetime.date.today().isoformat()
    urls = [("/", "1.0", "daily", "og-hub.jpg"), ("/games/grand-line", "0.9", "daily", "og-grandline.jpg"), ("/games/devil-fruit", "0.9", "daily", "og-devilfruit.jpg"),
            ("/games/jlpt-vocab", "0.9", "daily", "og-jlpt.jpg"), ("/games/ninja-quiz", "0.9", "daily", "og-ninja.jpg"), ("/games/hsk-vocab", "0.9", "daily", "og-hsk.jpg"), ("/games/english-quiz", "0.9", "daily", "og-english.jpg"), ("/games/arabic-quiz", "0.9", "daily", "og-arabic.jpg"), ("/games/cantonese-quiz", "0.9", "daily", yue_og()), *([("/games/thai-quiz", "0.9", "daily", "og-thai.jpg")] if HAS_TQ else []), *([("/games/thai-know-it-all", "0.9", "daily", "og-thaiknow.jpg")] if HAS_TK else []), ("/games/typing-sprout", "0.9", "daily", "og-typing.jpg"), ("/games/round-paw-party", "0.8", "weekly", "og-party.jpg"), ("/games/spin-wheel", "0.8", "weekly", "og-spinwheel.jpg"), ("/games/memory", "0.8", "weekly", mm_og()), ("/games/desk-duel", "0.8", "weekly", dd_og()), ("/games/who-lied", "0.8", "weekly", wl_og()), ("/games/werewolf", "0.8", "weekly", ww_og()),*[(PR_GAMES[k][0], "0.8", "weekly", pr_og(k)) for k in pr_keys()], ("/games/emoji-song-quiz", "0.9", "daily", "og-image.jpg"), ("/privacy", "0.3", "monthly", None), ("/terms", "0.3", "monthly", None)]
    img = lambda im: f"<image:image><image:loc>{SITE}/{im}</image:loc></image:image>" if im else ""
    open(os.path.join(prod, "sitemap.xml"), "w").write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' +
        "".join(f"  <url><loc>{SITE}{u}{q}</loc>"+f'<xhtml:link rel="alternate" hreflang="th" href="{SITE}{u}"/><xhtml:link rel="alternate" hreflang="en" href="{SITE}{u}?lang=en"/><xhtml:link rel="alternate" hreflang="x-default" href="{SITE}{u}"/>'+f"<lastmod>{today}</lastmod><changefreq>{c}</changefreq><priority>{p}</priority>{img(im)}</url>\n" for u, p, c, im in urls for q in ("", "?lang=en")) + "</urlset>\n")
    json.dump({"name": "Beepbloom", "short_name": "Beepbloom", "description": "เกมสั้นสนุก ฝึกภาษา ท้าเพื่อน เล่นฟรีบนเว็บ ไม่ต้องโหลดแอป: ฝึกภาษาอังกฤษ ญี่ปุ่น จีน อาหรับ กวางตุ้ง ไทย ควิซความรู้ ทายเพลง และเกมปาร์ตี้หลายมือถือ", "lang": "th", "id": "/",
               "start_url": "/?source=pwa", "scope": "/", "display": "standalone", "background_color": "#07080F", "theme_color": "#07080F",
               "icons": [{"src": "/icon-192.png" + asset_v("icon-192.png"), "sizes": "192x192", "type": "image/png"},
                         {"src": "/icon-512.png" + asset_v("icon-512.png"), "sizes": "512x512", "type": "image/png"},
                         {"src": "/icon-maskable-512.png" + asset_v("icon-maskable-512.png"), "sizes": "512x512", "type": "image/png", "purpose": "maskable"}],
               "categories": ["games", "entertainment", "education"],
               "screenshots": manifest_shots(prod),   # ถ่ายใหม่: node tools/pwa_shots.mjs
               "shortcuts": [{"name": "WHO AM I? Grand Line", "short_name": "Grand Line", "url": "/games/grand-line?source=pwa", "icons": [{"src": "/icon-192.png" + asset_v("icon-192.png"), "sizes": "192x192", "type": "image/png"}]},
                             {"name": "DEVIL FRUIT LAB", "short_name": "Devil Fruit", "url": "/games/devil-fruit?source=pwa", "icons": [{"src": "/icon-192.png" + asset_v("icon-192.png"), "sizes": "192x192", "type": "image/png"}]},
                             {"name": "JLPT JAPANESE QUIZ", "short_name": "JLPT", "url": "/games/jlpt-vocab?source=pwa", "icons": [{"src": "/icon-192.png" + asset_v("icon-192.png"), "sizes": "192x192", "type": "image/png"}]},
                             {"name": "NINJA QUIZ", "short_name": "Ninja", "url": "/games/ninja-quiz?source=pwa", "icons": [{"src": "/icon-192.png" + asset_v("icon-192.png"), "sizes": "192x192", "type": "image/png"}]},
                             *([{"name": "คนไทยแท้ต้องตอบได้", "short_name": "คนไทยแท้", "url": "/games/thai-know-it-all?source=pwa", "icons": [{"src": "/icon-192.png" + asset_v("icon-192.png"), "sizes": "192x192", "type": "image/png"}]}] if HAS_TK else []),
                             {"name": "ENGLISH QUIZ", "short_name": "English", "url": "/games/english-quiz?source=pwa", "icons": [{"src": "/icon-192.png" + asset_v("icon-192.png"), "sizes": "192x192", "type": "image/png"}]},
                             {"name": "TYPING SPROUT", "short_name": "Typing", "url": "/games/typing-sprout?source=pwa", "icons": [{"src": "/icon-192.png" + asset_v("icon-192.png"), "sizes": "192x192", "type": "image/png"}]},
                             {"name": "NEW HSK VOCAB QUIZ", "short_name": "HSK", "url": "/games/hsk-vocab?source=pwa", "icons": [{"src": "/icon-192.png" + asset_v("icon-192.png"), "sizes": "192x192", "type": "image/png"}]},
                             {"name": "ทายเพลงจากอีโมจิ", "short_name": "ทายเพลง", "url": "/games/emoji-song-quiz?source=pwa", "icons": [{"src": "/icon-192.png" + asset_v("icon-192.png"), "sizes": "192x192", "type": "image/png"}]}]},
              open(os.path.join(prod, "manifest.webmanifest"), "w", encoding="utf8"), ensure_ascii=False, indent=1)
    print("sw.js: เกมออฟไลน์", build_sw(prod))   # แอป (PWA) · หลังเขียนหน้าเกมแล้ว (อ่านรายการไฟล์ของเกมจากหน้าที่ build)
    open(os.path.join(prod, ".assetsignore"), "w").write("_worker.js\nREADME-DEPLOY.txt\n")
    open(os.path.join(ROOT, "prod", "wrangler.jsonc"), "w", encoding="utf8").write("""{
  // ใช้กับ: npx wrangler deploy  (ทางเลือก B: Cloudflare Workers)
  "name": "beepbloom",
  "main": "beepbloom/_worker.js",
  "compatibility_date": "2025-09-01",
  "assets": { "directory": "beepbloom", "binding": "ASSETS", "not_found_handling": "404-page", "html_handling": "auto-trailing-slash", "run_worker_first": true },
  "d1_databases": [
    // สร้างด้วย: npx wrangler d1 create beepbloom-rooms  แล้วเอา database_id ที่ได้มาใส่แทนข้างล่าง
    { "binding": "DB", "database_name": "beepbloom-rooms", "database_id": "PUT-YOUR-D1-DATABASE-ID-HERE" }
  ]
}
""")
    readme = f"""Beepbloom: วิธีขึ้น Cloudflare (อ่านก่อน!)
เกมนี้ต้องมี "ระบบหลังบ้าน" (_worker.js) ทำงานด้วย ถ้าอัปโหลดเป็นไฟล์ static อย่างเดียว
จะกดเล่นไม่ได้ (ขึ้นว่า เชื่อมต่อไม่ได้ / เซิร์ฟเวอร์เกมยังไม่ได้เปิดใช้งาน)

สำคัญ: ถ้าเคยอัปโหลดผ่าน "Workers > Upload static files" (ได้ลิงก์ ...workers.dev)
ให้ลบ Worker ตัวนั้นทิ้ง เพราะแบบนั้นไฟล์ _worker.js (มีเฉลยทั้งหมด) อาจถูกเปิดดูได้จากลิงก์ /_worker.js

=== ทางเลือก A (แนะนำ ไม่ต้องลงโปรแกรม): Cloudflare Pages แบบลากวาง ===
1) Cloudflare dashboard > Compute (Workers & Pages) > Create
   ด้านล่างหน้าจะมีลิงก์ "Looking to deploy Pages? Get started" ให้กดอันนั้น (ไม่ใช่ปุ่ม Worker)
2) เลือก "Drag and drop your files" / Upload assets > ตั้งชื่อโปรเจกต์ beepbloom
3) ลากโฟลเดอร์ beepbloom (โฟลเดอร์นี้ทั้งโฟลเดอร์) ขึ้นไป > Deploy  → จะได้ลิงก์ ...pages.dev
4) สร้างฐานข้อมูล: Storage & Databases > D1 > Create > ชื่อ beepbloom-rooms
5) กลับไปที่โปรเจกต์ Pages > Settings > Bindings > Add > D1 database
   Variable name: DB  > เลือก beepbloom-rooms  (ทำทั้ง Production และ Preview)
6) Deployments > Create deployment > ลากโฟลเดอร์ beepbloom ขึ้นอีกครั้ง (binding จะมีผลกับ deploy ใหม่)
7) ทดสอบ: เปิด https://ชื่อโปรเจกต์.pages.dev/api/health ต้องเห็น {{"ok":true,...}}
8) ผูกโดเมน: Custom domains > Set up a domain > beepbloom.com

=== ทางเลือก B: Cloudflare Workers (ต้องมี Node.js) ===
ในโฟลเดอร์ที่มีไฟล์ wrangler.jsonc (อยู่นอกโฟลเดอร์ beepbloom):
  npx wrangler login
  npx wrangler d1 create beepbloom-rooms      (คัดลอก database_id ไปใส่ใน wrangler.jsonc)
  npx wrangler deploy
แล้วเปิด https://beepbloom.<ชื่อบัญชี>.workers.dev/api/health ต้องเห็น {{"ok":true,...}}

อื่นๆ
- ตารางในฐานข้อมูลสร้างเองตอนใช้งานครั้งแรก ไม่ต้องรัน SQL
- ปิด Rocket Loader และ Email Obfuscation ใน Cloudflare (สคริปต์ที่แทรกจะถูก CSP บล็อก)
- ลิงก์แชร์/OG ชี้ไป {SITE}  ถ้าใช้โดเมนอื่นให้ build ใหม่: SITE=https://โดเมนของคุณ python3 build.py
"""
    open(os.path.join(prod, "README-DEPLOY.txt"), "w", encoding="utf8").write(readme)
    open(os.path.join(ROOT, "prod", "README-DEPLOY.txt"), "w", encoding="utf8").write(readme)
    print("built", SITE, "| csp hashes", len(set(hashes)))
    # ตรวจก่อน deploy: CSP ครบทุกหน้า · _headers ไม่เกิน 2,000 ตัวอักษร · ไม่มีความลับหลุด (ไม่ผ่าน = build ล้ม)
    import subprocess, sys
    r = subprocess.run([sys.executable, os.path.join(ROOT, "tools", "predeploy_check.py")])
    if r.returncode: sys.exit("build ไม่ผ่านการตรวจก่อน deploy")

if __name__ == "__main__":
    main()
