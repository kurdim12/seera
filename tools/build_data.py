"""Build data/labor-law.js (window.LAW_DATA) from the extracted PDFs.

Usage:  python tools/build_data.py

Inputs (all produced from the source PDFs, nothing typed by hand except titles
and the reviewed-summary file):
  data/extracted/articles-2010.json   <- labor-law-1996-original.pdf (WIPO JO016)
  data/extracted/articles-2019.json   <- labor-law-2019-consolidated.pdf (WIPO JO089)
  data/extracted/extract-report.json  <- Qistas legislative-history block (amendments)
  data/summaries-ar.json              <- plain-Arabic summaries (AI draft, to review)

Rules: article texts are copied verbatim from the extraction; nothing is marked
verified; an article absent from a snapshot simply has no key there.
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EX = ROOT / "data" / "extracted"

SNAPSHOTS = [
    {
        "id": "2010", "label": "النص الموحّد 2010", "year": 2010, "date": "2010-07-15",
        "file": "labor-law-1996-original.pdf",
        "source": {"name": "WIPO Lex · JO016", "url": "https://www.wipo.int/wipolex/ar/legislation/details/2609"},
        "note": ("يحمل الملف على ويبو عنوان «قانون العمل رقم 8 لسنة 1996»، لكن نصه يتضمن تعديلات القانون المؤقت "
                 "رقم 26 لسنة 2010 (تحققنا من المواد 2 و10 و12 مقابل نص ذلك القانون)، وأُنشئ الملف في 12-07-2011. "
                 "لذلك نعامله كنص موحّد ساري من 15-07-2010 حتى نفاذ تعديل 2019."),
    },
    {
        "id": "2019", "label": "النص الموحّد 2019", "year": 2019, "date": "2019-05-16",
        "file": "labor-law-2019-consolidated.pdf",
        "source": {"name": "WIPO Lex · JO089 (منشورات قسطاس)", "url": "https://www.wipo.int/wipolex/ar/legislation/details/20568"},
        "note": "النص الموحّد «في صيغته المعدلة حتى القانون رقم 14 لعام 2019» كما تصفه ويبو؛ مصدر الملف منشورات قسطاس.",
    },
]

# Amending laws that WIPO Lex lists for JO089 ("Is amended by (8 text(s))").
WIPO_LISTED = {(12, 1997), (12, 1998), (11, 1999), (11, 2004), (30, 2006), (12, 2007), (26, 2010), (14, 2019)}

# Short neutral topic titles. Qistas prints an editorial heading under most
# articles in the 2019 PDF; those are used unless overridden here. The rest
# were written from the article text. Titles are labels, not legal text.
TITLES = {
    "2": "التعاريف", "8": "التزامات صاحب العمل تجاه الوزارة", "10": "تنظيم سوق العمل ومكاتب التشغيل",
    "11": "حصر الوساطة في التشغيل", "12": "استخدام العمال غير الأردنيين", "13": "تشغيل العمال ذوي الإعاقة",
    "15": "تنظيم عقد العمل وإثباته", "21": "حالات انتهاء عقد العمل", "24": "عدم جواز الفصل بسبب الشكاوى والمطالبات",
    "25": "الفصل التعسفي والتعويض", "28": "الفصل دون إشعار", "31": "إنهاء العقود لأسباب اقتصادية أو فنية",
    "32": "مكافأة نهاية الخدمة", "39": "تنظيم عقد العمل الجماعي وإيداعه", "40": "مدة عقد العمل الجماعي",
    "42": "محتوى عقد العمل الجماعي", "44": "التفاوض الجماعي", "52": "الحد الأدنى للأجور",
    "53": "عقوبة دفع أجر يقل عن الحد الأدنى", "54": "سلطة الأجور ودعاوى الأجور",
    "57": "ساعات العمل الإضافية في حالات خاصة", "58": "المستثنون من أحكام ساعات العمل",
    "61": "الإجازة السنوية", "65": "الإجازة المرضية", "66": "إجازات خاصة مدفوعة الأجر",
    "72": "مكان رعاية أطفال العاملين", "73": "حظر تشغيل من لم يكمل السادسة عشرة",
    "98": "تأسيس النقابات", "99": "أهداف النقابة", "100": "النظام الداخلي للنقابات", "102": "تسجيل النقابات",
    "107": "تسهيلات ممثلي النقابات", "108": "حماية ممثلي النقابات", "109": "إنفاق أموال النقابات",
    "110": "الاتحاد العام لنقابات العمال", "113": "سجلات النقابات ودفاترها", "115": "لجان النقابة",
    "116": "مخالفات الهيئات الإدارية للنقابات", "118": "ميزانيات النقابات وتدقيقها",
    "119": "عقوبات النشاط النقابي المخالف", "137": "اختصاص محكمة الصلح بدعاوى العمل",
}


def parse_amendments(history):
    h = re.sub(r'\s+', ' ', history)
    h = re.sub(r'-(\d\d)-(\d\d) (\d{4})', r'\3-\1-\2', h)          # "-05-16 2019" split by a line break
    base = re.search(r'المنشور في العدد (\d+) على الصفحة (\d+) بتاريخ ([\d-]+) والساري بتاريخ ([\d-]+)', h)
    law = {"gazette": base.group(1), "gazettePage": base.group(2), "published": base.group(3), "inForce": base.group(4)}
    out = []
    pat = re.compile(r'المعدل ب (قانون (?:مؤقت )?معدل) رقم (\d+) لسنة (\d{4}) \( ?(.*?)\) ?المنشور في العدد (\d+) '
                     r'على الصفحة (\d+) بتاريخ ([\d-]+)(?: والساري بتاريخ ([\d-]+))?(?: \] (.*?) \[)?')
    for m in pat.finditer(h):
        kind, no, year, name, gaz, page, pub, eff, extra = m.groups()
        no, year = int(no), int(year)
        temp = "مؤقت" in kind
        wipo = (no, year) in WIPO_LISTED
        note = f"الجريدة الرسمية العدد {gaz}، ص {page}، نُشر {pub}" + (f"، ساري من {eff}" if eff else "")
        void = bool(extra and "بطلان" in extra)
        if void:
            note += "؛ " + extra.strip()
        if (no, year) == (12, 2007):
            note += "؛ تذكر ويبو تاريخ نفاذ 02-05-2007"
        note += "؛ المصدر: " + ("ويبو + سجل قسطاس" if wipo else "سجل قسطاس في ملف 2019 فقط (مصدر ثانوي)")
        out.append({
            "title": f"{'القانون المؤقت' if temp else 'القانون'} رقم {no} لسنة {year}",
            "number": no, "year": year, "temporary": temp, "gazette": gaz, "gazettePage": page,
            "published": pub, "date": eff or pub, "void": void, "wipo": wipo, "note": note,
        })
    return law, out


def main():
    a10 = json.loads((EX / "articles-2010.json").read_text(encoding="utf-8"))
    a19 = json.loads((EX / "articles-2019.json").read_text(encoding="utf-8"))
    report = json.loads((EX / "extract-report.json").read_text(encoding="utf-8"))
    sums = json.loads((ROOT / "data" / "summaries-ar.json").read_text(encoding="utf-8"))
    hist = next(v for k, v in report["history"].items() if "2019" in k)
    law_meta, amendments = parse_amendments(hist)
    assert len(amendments) == 12, f"expected 12 amending laws in the Qistas history, got {len(amendments)}"
    assert all(a["date"] for a in amendments)

    by = {"2010": {a["no"]: a for a in a10}, "2019": {a["no"]: a for a in a19}}
    nos = sorted(set(by["2010"]) | set(by["2019"]), key=int)
    articles, missing_titles = [], []
    for no in nos:
        versions = {}
        for sid, m in by.items():
            if no not in m:
                continue
            a = m[no]
            v = {"text": a["text"], "verified": False, "page": a["page"]}
            if re.fullmatch(r'\(?\s*(ملغا[ةه]|ملغى)\s*\)?\.?', a["text"].strip()):
                v["status"] = "repealed"
            versions[sid] = v
        h = by["2019"].get(no, {}).get("heading")
        title = TITLES.get(no) or h
        if not title:
            missing_titles.append(no)
        articles.append({"no": no, "title": title or "", "titleSource": "sari" if no in TITLES else "qistas",
                         "versions": versions})
    if missing_titles:
        sys.exit(f"articles without a title: {missing_titles}")

    # Chapters, from the chapter headings the extractor found in the 2010 PDF.
    # Chapter 1 has no heading in that PDF; a heading whose "الفصل ..." line is
    # missing (orphan) gets its ordinal from its position in the sequence.
    ORD = ["الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس", "السابع", "الثامن", "التاسع",
           "العاشر", "الحادي عشر", "الثاني عشر", "الثالث عشر", "الرابع عشر"]
    heads = sorted(report.get("chapters", []), key=lambda c: int(c["after"]))
    starts = [1] + [int(c["after"]) + 1 for c in heads]
    last_no = max(int(n) for n in nos)
    chapters = []
    for i, start in enumerate(starts):
        end = (starts[i + 1] - 1) if i + 1 < len(starts) else last_no
        h = heads[i - 1] if i > 0 else None
        chapters.append({
            "n": i + 1, "name": f"الفصل {ORD[i]}", "title": h.get("title") if h else None,
            "from": start, "to": end,
            "source": "لا يظهر عنوانه في ملف المصدر" if not h else ("عنوان من ملف المصدر؛ رقم الفصل مستنتج من الترتيب" if h.get("orphan") else "من ملف المصدر"),
        })

    summaries = {f"{k}|2010|2019": v for k, v in sums.items() if not k.startswith("_")}
    for k in summaries:
        assert k.split("|")[0] in by["2010"], k

    data = {
        "law": {"title": "قانون العمل رقم (8) لسنة 1996", "short": "قانون العمل", "number": 8, "year": 1996, **law_meta},
        "snapshots": SNAPSHOTS,
        "amendments": amendments,
        "articles": articles,
        "chapters": chapters,
        "summaries": summaries,
        "meta": {"built": "tools/build_data.py", "extractor": "tools/extract.py",
                 "verifiedCount": 0, "note": "لم تتم مراجعة أي نص يدويًا بعد؛ كل النصوص بانتظار التحقق من المصدر."},
    }
    js = ("// Generated by tools/build_data.py - do not edit by hand.\n"
          "// Article texts are extracted verbatim from the source PDFs; none is verified yet.\n"
          "window.LAW_DATA = " + json.dumps(data, ensure_ascii=False, indent=1) + ";\n")
    (ROOT / "data" / "labor-law.js").write_text(js, encoding="utf-8")
    print(f"articles {len(articles)} | amendments {len(amendments)} | summaries {len(summaries)} | "
          f"qistas titles {sum(1 for a in articles if a['titleSource'] == 'qistas')}")


if __name__ == "__main__":
    main()
