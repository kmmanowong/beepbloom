import json,re,collections
rows=json.load(open("/tmp/nj_rows.json"))
TH=re.compile(r'[฀-๿]')
issues=collections.defaultdict(list)
def norm(s): return re.sub(r'\s+',' ',str(s or '')).strip()
qcount=collections.Counter(norm(r["Question_EN"]) for r in rows)
for r in rows:
    qid=r["Question_ID"];cc=r["Correct_Choice"]
    ch={L:{"en":norm(r[f"Choice_{L}_EN"]),"th":norm(r[f"Choice_{L}_TH"])} for L in "ABCD"}
    if cc not in "ABCD" or not cc: issues["badcc"].append(qid);continue
    if ch[cc]["en"]!=norm(r["Correct_Answer_EN"]): issues["cc_en_mismatch"].append(qid)
    if ch[cc]["th"]!=norm(r["Correct_Answer_TH"]): issues["cc_th_mismatch"].append(qid)
    for lg in ("en","th"):
        vals=[ch[L][lg] for L in "ABCD"]
        if len(set(v.lower() for v in vals))<4: issues["dup_choice_"+lg].append((qid,vals))
        for v in vals:
            if len(v)<=2 or v.lower() in ("a","b","c","d","ซี","บี","เอ","ดี","none","n/a"): issues["tiny_choice_"+lg].append((qid,v))
    for L in "ABCD":
        if TH.search(ch[L]["en"]): issues["thai_in_en"].append((qid,L))
        if not TH.search(ch[L]["th"]) and not re.match(r'^[\w\s\-\.\'’:&/()0-9]+$',ch[L]["th"]): pass
    for lg,qk in (("en","Question_EN"),("th","Question_TH")):
        q=norm(r[qk]);a=ch[cc][lg]
        if len(a)>=4 and a.lower() in q.lower() and r["Question_Type"] not in ("ODD_ONE_OUT",): issues["leak_q_"+lg].append((qid,r["Question_Type"],a))
        for h in (1,2,3):
            hv=norm(r[f"Hint_{h}_{lg.upper()}"])
            if len(a)>=4 and a.lower() in hv.lower(): issues["leak_hint_"+lg].append((qid,h,a))
        # distractor appears in question (could be ok)
    if qcount[norm(r["Question_EN"])]>1: issues["dup_question"].append(qid)
    for k in ("Question_TH","Explanation_TH","Hint_1_TH"):
        if not TH.search(str(r[k] or "")): issues["no_thai_"+k].append(qid)
    for k in ("Question_EN","Explanation_EN"):
        if TH.search(str(r[k] or "")): issues["thai_in_"+k].append(qid)
    if not norm(r["Explanation_EN"]) or not norm(r["Explanation_TH"]): issues["no_expl"].append(qid)
for k,v in issues.items(): print(k,len(v),v[:6])
json.dump(issues,open("/tmp/nj_issues.json","w"),ensure_ascii=False)
