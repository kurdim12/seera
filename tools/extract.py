"""PDF -> articles JSON extractor for Jordanian legislation PDFs (PyMuPDF).

Usage:
  python tools/extract.py <pdf> <out.json> [<pdf2> <out2.json> ...] [--report report.json]

When several PDFs are given, split-word repair uses the COMBINED vocabulary of
all of them, so a fragment like "يخ ضع" in one version is repaired with the
clean spelling "يخضع" found in the other. Every repair is logged in the report
so a human can check it.

The extractor never rewrites wording. It only fixes what PDF text extraction
breaks: reading order, mirrored brackets, misplaced diacritics, split/glued
words, spacing around punctuation, page furniture.
"""
import sys, re, json, unicodedata
from collections import Counter
import pymupdf

AR = re.compile(r'[ء-ي]')
MARKS = 'ًٌٍَُِّْ'
MARK_RE = '[' + MARKS + ']'
TANWEEN = 'ًٌٍ'
SWAP = str.maketrans({'(': ')', ')': '('})
# Word-generated PDFs store "(أ) و(ب)" and "(ب)" as visual-order runs: "( ب)و ( أ)"
PAIRED_LETTERS = re.compile(r'^\s*\(\s*[ء-ي]\s*\)(\s*و\s*\(\s*[ء-ي]\s*\))?\s*$')
CHAPTER = re.compile(r'^الفصل\s+(الأول|الاول|الثاني|الثالث|الرابع|الخامس|السادس|السابع|الثامن|التاسع|العاشر|الحادي عشر|الثاني عشر|الثالث عشر|الرابع عشر)$')
FURNITURE = [re.compile(p) for p in (
    r'^منشورات قسطاس$', r'^www\.qistas\.com$', r'^خدمة العملاء', r'جميع حقوق النشر محفوظة')]
HISTORY_START = re.compile(r'^قانون رقم \d+ لسنة \d{4} \(')

LOG = {"joins": [], "shifts": [], "splits": [], "dropped_marks": 0, "headings": {}, "skipped_headers": []}


def span_text(t):
    """Logical-order text of one span, with brackets un-mirrored."""
    t = unicodedata.normalize('NFKC', t)
    if '(' not in t and ')' not in t:
        m = re.fullmatch(r'\s*-\s*(\d+)\s*', t)
        if m:
            return m.group(1) + '-'            # paragraph number "2-" stored visually as "-2" / "- 2"
        m = re.fullmatch(r'\s*%\s*(\d+)\s*', t)
        if m:
            return m.group(1) + '%'            # "125%" stored visually as "%125"
        return t
    if AR.search(t):
        if PAIRED_LETTERS.match(t):
            return t[::-1].translate(SWAP)
        return t.translate(SWAP)               # Arabic run: glyphs are mirrored
    if len(t.strip()) <= 1:
        return t.translate(SWAP)               # lone bracket in RTL flow
    # Latin/digit run (e.g. "(56)", "( 1996"): stored in visual LTR order.
    # Edge brackets belong to the surrounding RTL level: visual-right ones come
    # first in logical order, visual-left ones come last.
    left, core, right = re.match(r'^([\s()]*)(.*?)([\s()]*)$', t).groups()
    core = re.sub(r'^%\s*(\d+)$', r'\1%', core)          # "%150" -> "150%"
    return right[::-1].translate(SWAP) + core + left[::-1].translate(SWAP)


def out_of_order(chars):
    """True when an RTL run's characters jump back to the right by more than a
    glyph width, i.e. the PDF stored them out of reading order."""
    base = [c for c in chars if c["c"].strip() and c["c"] not in MARKS]
    for a, b in zip(base, base[1:]):
        if b["bbox"][0] > a["bbox"][2] + 4:
            return True
    return False


def is_mark_only(t):
    return bool(t.strip()) and all(c in MARKS or c.isspace() for c in t)


def lines_of(path):
    """Rows of text in reading order: [{'text', 'page', 'y0', 'y1', 'bold'}]."""
    doc = pymupdf.open(path)
    out = []
    for pno, p in enumerate(doc):
        spans = []
        for b in p.get_text("rawdict")["blocks"]:
            for l in b.get("lines", []):
                for s in l["spans"]:
                    # private-use glyphs (e.g. U+E825, a shadda form in the 1996 PDF) carry no text
                    chars = [c for c in s["chars"] if not ('' <= c["c"] <= '')]
                    text = "".join(c["c"] for c in chars)
                    if chars and not re.search(r'[A-Za-z0-9]', text) and out_of_order(chars):
                        # Word wrote this run's characters out of reading order (e.g. the
                        # line-start words stored at the end): rebuild RTL order from positions.
                        chars = sorted(chars, key=lambda c: -(c["bbox"][0] + c["bbox"][2]) / 2)
                        LOG["reordered_spans"] = LOG.get("reordered_spans", 0) + 1
                        text = "".join(c["c"] for c in chars)
                    if not text.strip():
                        continue
                    x0, y0, x1, y1 = s["bbox"]
                    bold = "Bold" in s["font"]
                    base = [c for c in chars if c["c"] not in MARKS and c["c"].strip()]
                    if base:
                        # A diacritic stored in this span but drawn far away belongs to
                        # another word (e.g. the damma of "يُصادق" inside the span "اوُ").
                        bx0 = min(c["bbox"][0] for c in base); bx1 = max(c["bbox"][2] for c in base)
                        far = [c for c in chars if c["c"] in MARKS
                               and not (bx0 - 2 <= (c["bbox"][0] + c["bbox"][2]) / 2 <= bx1 + 2)]
                        for c in far:
                            cx0, _, cx1, _ = c["bbox"]
                            spans.append({"yc": (y0 + y1) / 2, "x0": cx0, "x1": cx1, "y0": y0, "y1": y1,
                                          "t": c["c"], "bold": bold})
                        if far:
                            ids = {id(c) for c in far}
                            text = "".join(c["c"] for c in chars if id(c) not in ids)
                            x0, x1 = bx0, bx1
                    spans.append({"yc": (y0 + y1) / 2, "x0": x0, "x1": x1, "y0": y0, "y1": y1,
                                  "t": text, "bold": bold})
        spans.sort(key=lambda z: z["yc"])
        rows = []
        for s in spans:
            if rows and abs(rows[-1][0] - s["yc"]) <= 3.5:
                rows[-1][1].append(s)
            else:
                rows.append([s["yc"], [s]])
        for yc, items in rows:
            words = [s for s in items if not is_mark_only(s["t"])]
            marks = [s for s in items if is_mark_only(s["t"])]
            for s in words:
                s["txt"] = span_text(s["t"])
            # Stand-alone diacritics: a tanween always ends its word, so it is
            # attached to the word it sits on. Other marks (damma, fatha...) sit
            # somewhere inside a word we cannot pin down, so they are dropped.
            for m in marks:
                mx = (m["x0"] + m["x1"]) / 2
                host = [w for w in words if w["x0"] - 0.6 <= mx <= w["x1"] + 0.6]
                if host and m["t"].strip()[:1] in TANWEEN:
                    h = min(host, key=lambda w: w["x0"])   # leftmost = end of the word in RTL
                    h["txt"] = h["txt"].rstrip() + m["t"].strip()[:1] + (" " if h["txt"].endswith(" ") else "")
                else:
                    LOG["dropped_marks"] += 1
            words.sort(key=lambda z: -z["x1"])         # RTL: rightmost first
            txt = " ".join(w["txt"] for w in words)
            txt = re.sub(r'\s+', ' ', txt.replace('­', '')).strip()
            if not txt or any(f.search(txt) for f in FURNITURE):
                continue
            out.append({"text": txt, "page": pno + 1, "y0": min(w["y0"] for w in words),
                        "y1": max(w["y1"] for w in words), "bold": all(w["bold"] for w in words)})
    return out


HDR = re.compile(r'^المادة\s*[()\s]*(\d+)\s*[()\s]*(?:[-–:]\s*)?(.*)$')


def articles(lines):
    arts, cur, history = [], None, []
    in_history = skip_title = False
    for i, L in enumerate(lines):
        ln = re.sub(r'^\s*الما\s*[()]?\s*دة', 'المادة (', L["text"])   # 1996: "الما )دة 48"
        if in_history:
            history.append(ln)
            continue
        if cur and cur["no"] == "142" and HISTORY_START.match(ln):
            in_history = True
            history.append(ln)
            continue
        m = HDR.match(ln)
        if m and (m.group(2) == '' or len(ln) < 60 or re.match(r'^المادة\s*\(', ln)):
            no = int(m.group(1))
            prev = int(cur["no"]) if cur else 0
            if prev < no <= prev + 3:                   # article numbers only move forward
                cur = {"no": str(no), "page": L["page"], "lines": [], "heading": None, "_hdr": L}
                arts.append(cur)
                rest = m.group(2).strip()
                if rest and not re.fullmatch(r'[()\s.:-]*', rest):
                    cur["lines"].append(rest)
                continue
            LOG["skipped_headers"].append({"after": cur["no"] if cur else None, "line": ln})
        if not cur:
            continue
        if not cur["lines"] and re.fullmatch(r'[()\s.:\-–]+', ln):
            continue                                    # stray bracket after a broken header
        if CHAPTER.match(ln.strip()):
            skip_title = True                           # chapter heading + its title line are not article text
            LOG.setdefault("chapters", []).append({"after": cur["no"], "line": ln})
            continue
        if skip_title:
            skip_title = False
            if len(ln) < 60 and not re.search(r'[.:،؛]\s*$', ln) and not HDR.match(ln):
                LOG["chapters"][-1]["title"] = ln
                continue
        cur["lines"].append((ln, L))
    # A chapter title whose "الفصل ..." line is missing from the PDF text (art. 96
    # of the 2010 PDF: "نقابات العمال ونقابات اصحاب العمل") ends up as the last,
    # short, unpunctuated paragraph of the previous article. Move it out.
    for k, a in enumerate(arts[:-1]):
        ls = [x[0] if isinstance(x, tuple) else x for x in a["lines"]]
        if len(ls) >= 2:
            last, prev = ls[-1].strip(), ls[-2].strip()
            if (len(last) < 45 and not re.search(r'[.:؛،]\s*$', last) and re.search(r'[.:]\s*0?$', prev)
                    and not HDR.match(last) and not MARK.match(last)):
                a["lines"].pop()
                LOG.setdefault("chapters", []).append({"after": a["no"], "line": None, "title": last, "orphan": True})
    # Headings only exist in PDFs that use them consistently (Qistas); a stray
    # short first line in a PDF without headings stays part of the text.
    heads = {a["no"]: detect_heading(a, dry=True) for a in arts}
    use_headings = sum(1 for h in heads.values() if h) >= 0.3 * max(1, len(arts))
    for a in arts:
        a["heading"] = detect_heading(a) if use_headings and heads[a["no"]] else None
        a["text"] = clean([x[0] if isinstance(x, tuple) else x for x in a.pop("lines")])
        a.pop("_hdr")
        if a["heading"] is None:
            a.pop("heading")
    return arts, history


def detect_heading(a, dry=False):
    """Qistas consolidated PDFs put an editorial heading on the line right
    after "المادة (n)". It is not part of the legal text, so it is moved out."""
    ls = a["lines"]
    if not ls or not isinstance(ls[0], tuple):
        return None
    ln, L = ls[0]
    hdr = a["_hdr"]
    same_page = L["page"] == hdr["page"] and L["y0"] - hdr["y1"] <= 6
    next_page_top = L["page"] == hdr["page"] + 1 and L["y0"] < 45     # header at page bottom
    if not (same_page or next_page_top):
        return None
    if len(ln) > 70 or re.search(r'[.:،؛]\s*$', ln) or re.match(r'^([ء-يـ]{1,2}|\d+)\s*[-–]', ln):
        return None
    if len(ls) > 1 and len(ln) > 45:
        nxt = ls[1][1]
        if nxt["page"] == L["page"] and nxt["y0"] - L["y1"] < 6:   # body continues right below: not a heading
            return None
    if dry:
        return ln
    ls.pop(0)
    LOG["headings"][a["no"]] = ln
    return ln


MARK = re.compile(r'^([ء-يـ]{1,2}\s*[-–]|\d+\s*[-–.]|[-–•])')


def fix_line(ln):
    ln = re.sub(r'(^|\s)\?\s*(?=[ء-يـ]{1,2}\s*-)', r'\1', ln)   # stray "?" glyph before a marker
    # diacritics: collapse doubles, move a word-initial tanween to the previous word
    ln = re.sub('(' + MARK_RE + r')\1+', r'\1', ln)
    toks, res = ln.split(' '), []
    for t in toks:
        m = re.match('^(' + MARK_RE + '+)(.*)$', t)
        if m:
            mk, rest = m.groups()
            if res and AR.search(res[-1][-1:]):
                res[-1] += mk[:1]
            else:
                LOG["dropped_marks"] += 1
            if rest:
                res.append(rest)
            continue
        res.append(t)
    ln = ' '.join(res)
    ln = re.sub(r'\s+([.,:،؛!?%])', r'\1', ln)        # no space before punctuation
    ln = re.sub(r'%(?=[ء-ي])', '% ', ln)
    ln = re.sub(r'\(\s+', '(', ln)
    ln = re.sub(r'\s+\)', ')', ln)
    ln = re.sub(r'(?<=[^\s(\[])\(', ' (', ln)
    ln = re.sub(r'\)(?=[ء-ي\d(])', ') ', ln)
    ln = re.sub(r'^([ء-يـ]{1,2}|\d{1,2})\s*[-–]\s*', r'\1- ', ln)  # "أ - " -> "أ- "
    ln = re.sub('([،,])(' + MARK_RE + ')', r'\2\1', ln)          # "عاملا،ً" -> "عاملاً،"
    ln = re.sub(r'(?<=[.:]\s)([ء-يـ]{1,2})-(?=[ء-ي])', r'\1- ', ln)  # mid-line "ب-العمل"
    ln = re.sub(r'^([ء-يـ]{1,2})-(?=[ء-ي])', r'\1- ', ln)
    ln = re.sub(r'^([ء-يـ]{1,2})\s*\?\s*-', r'\1-', ln)        # "أ?-" glyph in marker
    # visual-order run split across spans: "أ،ب ()" -> "(أ،ب)"
    ln = re.sub(r'([ء-ي]،\s?[ء-ي])\s*\(\s*\)', r'(\1)', ln)
    ln = re.sub(r'(?<=[ء-ي\s])0$', '.', ln)   # 1996 PDF uses a "0" glyph as full stop
    ln = re.sub(r'\s0$', '.', ln)
    return re.sub(r'\s+', ' ', ln).strip()


def clean(lines):
    paras = []
    for ln in lines:
        ln = fix_line(ln)
        if not ln:
            continue
        if paras and re.fullmatch(r'[.,:،؛\-–\s]+', ln):
            paras[-1] += ln                             # a line holding only punctuation
        elif paras and not MARK.match(ln) and not re.search(r'[.:]\s*[-–]?$', paras[-1]):
            paras[-1] += ' ' + ln
        else:
            paras.append(ln)
    paras = [re.sub(r'\s+([.,:،؛])', r'\1', p) for p in paras]
    return "\n".join(paras).strip()


def one_word_spans(path):
    """True when the PDF stores one word per text span (e.g. wkhtmltopdf)."""
    doc = pymupdf.open(path)
    multi = total = 0
    for p in doc:
        for b in p.get_text("dict")["blocks"]:
            for l in b.get("lines", []):
                for s in l["spans"]:
                    t = s["text"].strip()
                    if AR.search(t):
                        total += 1
                        multi += ' ' in t
    return total > 0 and multi / total < 0.05


def strip_w(w):
    return re.sub(r'[^\w]', '', w)


LETTER_END = re.compile('[ء-ي' + MARKS + ']$')
LETTER_START = re.compile('^[ء-ي]')
PARA_REF = {"الفقرة", "للفقرة", "الفقرتين", "البند", "البندين", "المادة"}


def fix_splits(docs, word_spans):
    """docs: {name: [articles]} (same law, different versions).

    1. split  - a glued token ("خدماتهموفقا") is split only when the SAME
                article in another version has the two words apart.
    2. join   - a split word ("يخ ضع") is joined when one piece is a fragment
                (a single letter, or never a word in the other versions) and
                the joined form exists in the combined vocabulary. Skipped
                when the other version has the same two words apart.
    3. colon  - "الثلاثية الل: جنة" -> "الثلاثية: اللجنة" (misplaced colon).
    4. shift  - "منه ذه" -> "من هذه" (space one letter off).
    Joins/shifts/colons only run on PDFs whose spans hold several words: a PDF
    with one span per word cannot split words. Every repair is logged."""
    Vd, B = {}, {}
    for name, arts in docs.items():
        Vd[name] = Counter(strip_w(w) for a in arts for w in re.findall(r'\S+', a['text']))
        for a in arts:
            t = [strip_w(w) for w in a['text'].split()]
            B[(name, a["no"])] = set(zip(t, t[1:]))
    V = sum(Vd.values(), Counter())
    n = 0
    for name, arts in docs.items():
        if word_spans.get(name):
            continue
        others = [k for k in docs if k != name]
        Vo = sum((Vd[k] for k in others), Counter())
        frag = lambda p: len(p) == 1 or Vo[p] == 0
        for a in arts:
            apart = set().union(*(B.get((k, a["no"]), set()) for k in others))
            out = []
            for line in a['text'].split('\n'):
                toks = line.split(' ')
                res, i = [], 0
                while i < len(toks):
                    if i + 1 < len(toks) and not re.match(r'^[ء-يـ]{1,2}-$', toks[i]):
                        x, y = strip_w(toks[i]), strip_w(toks[i + 1])
                        j = x + y
                        ok = (x and y and (x, y) not in apart and (x, y) not in KEEP_APART
                              and V[j] >= 1 and (frag(x) or frag(y)))
                        # 3. misplaced colon inside a split word
                        if ok and toks[i].endswith(':') and LETTER_START.search(toks[i + 1]) and res and not re.search(r'\W$', res[-1]):
                            LOG["colons"] = LOG.get("colons", []) + [{"doc": name, "no": a["no"], "from": res[-1] + ' ' + toks[i] + ' ' + toks[i + 1], "to": res[-1] + ': ' + toks[i][:-1] + toks[i + 1]}]
                            res[-1] += ':'; res.append(toks[i][:-1] + toks[i + 1]); i += 2; n += 1
                            continue
                        boundary = LETTER_END.search(toks[i]) and LETTER_START.search(toks[i + 1])
                        after_ref = len(x) == 1 and res and strip_w(res[-1]) in PARA_REF
                        # a fragment between two words joins the side that gives the
                        # more frequent word: "من ه ذه" -> "من هذه", not "منه ذه"
                        z = strip_w(toks[i + 2]) if i + 2 < len(toks) else ''
                        right_better = bool(z) and frag(y) and V[y + z] > V[j] and LETTER_START.search(toks[i + 2] or ' ')
                        if ok and boundary and not after_ref and not right_better:
                            LOG["joins"].append({"doc": name, "no": a["no"], "from": toks[i] + ' ' + toks[i + 1], "to": toks[i] + toks[i + 1]})
                            res.append(toks[i] + toks[i + 1]); i += 2; n += 1
                            continue
                        # 4. space shifted by one or two letters
                        if (x and y and (frag(x) or frag(y)) and toks[i] == x and toks[i + 1] == y
                                and (x, y) not in apart and not (z and V[y + z] >= 1)):
                            done = False
                            for k in (1, 2):
                                for x2, y2 in ((x[:-k], x[-k:] + y), (x + y[:k], y[k:])):
                                    if len(x2) >= 2 and len(y2) >= 2 and V[x2] >= 3 and V[y2] >= 3:
                                        LOG["shifts"].append({"doc": name, "no": a["no"], "from": x + ' ' + y, "to": x2 + ' ' + y2})
                                        res += [x2, y2]; i += 2; n += 1; done = True
                                        break
                                if done:
                                    break
                            if done:
                                continue
                    res.append(toks[i]); i += 1
                out.append(' '.join(res))
            a['text'] = '\n'.join(out)
    return n + split_glued(docs)


# Real words that one publisher mis-spaces (Qistas prints "عضو ان" for the dual
# "عضوان" in art. 121): never split them to match the typo.
KEEP_GLUED = {"عضوان"}
# Two real words that one publisher glues (Qistas: "غيرعادي", art. 106): never join.
KEEP_APART = {("غير", "عادي")}


def split_glued(docs):
    """Second pass, after joins: split a glued token ("خدماتهموفقا") only when
    the SAME article in another version has the two words apart and both
    pieces are real words (seen at least twice across all versions)."""
    Vd, B = {}, {}
    for name, arts in docs.items():
        Vd[name] = Counter(strip_w(w) for a in arts for w in re.findall(r'\S+', a['text']))
        for a in arts:
            t = [strip_w(w) for w in a['text'].split()]
            B[(name, a["no"])] = set(zip(t, t[1:]))
    V = sum(Vd.values(), Counter())
    n = 0
    for name, arts in docs.items():
        others = [k for k in docs if k != name]
        Vo = sum((Vd[k] for k in others), Counter())
        for a in arts:
            apart = set().union(*(B.get((k, a["no"]), set()) for k in others))
            out = []
            for line in a['text'].split('\n'):
                toks = []
                for t in line.split(' '):
                    m = re.match(r'^(\W*)([\w' + MARKS + r']+)(\W*)$', t)
                    s = strip_w(t)
                    if m and Vo[s] == 0 and len(s) >= 5 and s not in KEEP_GLUED:
                        pre, core, post = m.groups()
                        cut = next((k for k in range(2, len(s) - 1)
                                    if (s[:k], s[k:]) in apart and V[s[:k]] >= 2 and V[s[k:]] >= 2), None)
                        if cut is not None:
                            seen = idx = 0
                            for idx, ch in enumerate(core):      # map the cut onto the text, keeping diacritics
                                if ch not in MARKS:
                                    seen += 1
                                if seen == cut:
                                    break
                            j = idx + 1
                            while j < len(core) and core[j] in MARKS:
                                j += 1
                            LOG["splits"].append({"doc": name, "no": a["no"], "from": t, "to": pre + core[:j] + ' ' + core[j:] + post})
                            toks += [pre + core[:j], core[j:] + post]; n += 1
                            continue
                    toks.append(t)
                out.append(' '.join(toks))
            a['text'] = '\n'.join(out)
    return n


if __name__ == "__main__":
    args = sys.argv[1:]
    report = None
    if "--report" in args:
        k = args.index("--report"); report = args[k + 1]; del args[k:k + 2]
    pairs = list(zip(args[0::2], args[1::2]))
    docs, hist, word_spans = {}, {}, {}
    for pdf, out in pairs:
        A, H = articles(lines_of(pdf))
        docs[pdf], hist[pdf] = A, H
        word_spans[pdf] = one_word_spans(pdf)
        print(pdf, len(A), "articles", "| headings:", sum(1 for a in A if a.get("heading")),
              "| one word per span:", word_spans[pdf])
    print("repairs:", fix_splits(docs, word_spans))
    for pdf, out in pairs:
        json.dump(docs[pdf], open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    if report:
        LOG["history"] = {k: "\n".join(v) for k, v in hist.items() if v}
        json.dump(LOG, open(report, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("dropped marks:", LOG["dropped_marks"], "| skipped headers:", len(LOG["skipped_headers"]))
