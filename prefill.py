"""Build-time i18n prefill: ใส่ข้อความภาษาเริ่มต้น (ไทย) ลงในองค์ประกอบ data-i ของ HTML ล่วงหน้า
เพื่อให้หัวข้อ/ปุ่มไม่ว่างก่อน JS ทำงาน (SEO, no-JS, screen reader ระหว่างโหลด). JS เดิมยังเขียนทับตามภาษาที่เลือกเหมือนเดิม"""
import re, json, subprocess, html as H

def _skip_str(s, i):
    q = s[i]; i += 1
    while i < len(s):
        if s[i] == "\\": i += 2; continue
        if s[i] == q: return i + 1
        i += 1
    raise ValueError("unterminated string")

def _skip_tpl(s, i):
    i += 1
    while i < len(s):
        c = s[i]
        if c == "\\": i += 2; continue
        if c == "`": return i + 1
        if s.startswith("${", i): i = _match(s, i + 1) + 1; continue
        i += 1
    raise ValueError("unterminated template")

def _match(s, i):
    """s[i] == '{' → index of matching '}'"""
    depth = 0
    while i < len(s):
        c = s[i]
        if c in "\"'": i = _skip_str(s, i); continue
        if c == "`": i = _skip_tpl(s, i); continue
        if s.startswith("//", i) and (i == 0 or s[i-1] in " \n\t,;{("): i = s.index("\n", i); continue
        if c == "{": depth += 1
        elif c == "}":
            depth -= 1
            if depth == 0: return i
        i += 1
    raise ValueError("unbalanced")

def i18n_strings(src, var="I18N", lang="th"):
    m = re.search(r"\b(?:const|let|var)\s+" + var + r"\s*=\s*\{", src)
    if not m: return {}
    start = m.end() - 1
    end = _match(src, start)
    obj = src[start:end + 1]
    js = "const " + var + "=" + obj + ";const o={};for(const [k,v] of Object.entries(" + var + "." + lang + "||{}))if(typeof v==='string')o[k]=v;process.stdout.write(JSON.stringify(o))"
    out = subprocess.run(["node", "-e", js], capture_output=True, text=True, timeout=60)
    if out.returncode != 0: raise RuntimeError(out.stderr[:400])
    return json.loads(out.stdout)

def prefill(doc, strings):
    """เติมข้อความลงใน <tag data-i="key" ...></tag> ที่ยังว่าง (ไม่แตะแท็กที่มีเนื้อหาแล้ว)"""
    n = 0
    def rep(m):
        nonlocal n
        tag, attrs, key = m.group(1), m.group(2), m.group(3)
        v = strings.get(key)
        if v is None: return m.group(0)
        n += 1
        body = v if "data-html" in attrs else H.escape(v, quote=False)
        return f"<{tag}{attrs}>{body}</{tag}>"
    out = re.sub(r'<([a-z0-9]+)(\s[^<>]*?\bdata-i="([^"]+)"[^<>]*)></\1>', rep, doc)
    return out, n
