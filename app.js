(function () {
  const C = window.APP_CONFIG, D = window.LAW_DATA, E = window.Engine;
  const F = C.features, P = C.pages;
  const snaps = D.snapshots;
  const today = new Date().toISOString().slice(0, 10);
  const S = {
    from: snaps[0].id,
    to: snaps[snaps.length - 1].id,
    sel: null,
    q: "",
    view: "home",
    mode: "inline",
    diffMode: "side",
    asOf: today,
    mapFilter: null,
    mapChapter: null,
    lawCat: "all",
    lawYear: "all",
    lawView: "list"
  };

  const $ = (s) => document.querySelector(s);
  const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const snap = (id) => snaps.find((s) => s.id === id);
  const snapIdx = (id) => snaps.findIndex((s) => s.id === id);
  const fmtDate = (iso) => (iso ? iso.split("-").reverse().join("-") : "");
  const dt = (iso) => `<span class="nowrap">${fmtDate(iso)}</span>`;   // keep dd-mm-yyyy on one line
  const art = (no) => D.articles.find((a) => String(a.no) === String(no));
  const STATUS_AR = {
    modified: "معدّلة", editorial: "فرق تحريري", added: "مضافة", repealed: "ملغاة",
    same: "دون تغيير", absent: "غير موجودة", original: "أقدم نص متوفر"
  };
  const dot = (st) => `<span class="dot d-${st}" aria-hidden="true"></span>`;
  const badge = (st) => `<span class="tag t-${st}">${dot(st)}<span class="tag-l">${STATUS_AR[st]}</span></span>`;
  const artLabel = (a) => `المادة ${esc(a.no)}`;
  const artParen = (a) => `المادة (${esc(a.no)})`;
  const lawName = () => `${esc(C.law.label)} رقم (${esc(D.law.number)}) لسنة ${esc(D.law.year)}`;

  // ---------- Icons ----------
  const ICONS = {
    book: '<path d="M2 5.5A1.5 1.5 0 0 1 3.5 4H9a3 3 0 0 1 3 3v13a2.5 2.5 0 0 0-2.5-2.5h-6A1.5 1.5 0 0 1 2 16z"/><path d="M22 5.5A1.5 1.5 0 0 0 20.5 4H15a3 3 0 0 0-3 3v13a2.5 2.5 0 0 1 2.5-2.5h6a1.5 1.5 0 0 0 1.5-1.5z"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5 9-5z"/><path d="m3 13 9 5 9-5"/><path d="m3 17.5 9 5 9-5" opacity=".55"/>',
    bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
    bookmarkFill: '<path d="M6 3h12v18l-6-4-6 4z" fill="currentColor"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><circle cx="12" cy="7.5" r=".6" fill="currentColor"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1" fill="currentColor"/><circle cx="3.5" cy="12" r="1" fill="currentColor"/><circle cx="3.5" cy="18" r="1" fill="currentColor"/>',
    track: '<circle cx="5" cy="12" r="3"/><circle cx="19" cy="12" r="3"/><path d="M8 12h8"/>',
    tree: '<circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="19" r="2.5"/><circle cx="19" cy="19" r="2.5"/><path d="M12 7.5V12m0 0-6 4.6M12 12l6 4.6"/>',
    compare: '<rect x="3" y="3" width="12" height="12" rx="2"/><rect x="9" y="9" width="12" height="12" rx="2"/>',
    doc: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/>',
    docCheck: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="m9 15 2 2 4-4"/>',
    docPlus: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M12 12v6M9 15h6"/>',
    docMinus: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 15h6"/>',
    pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    arrow: '<path d="M19 12H5"/><path d="m11 18-6-6 6-6"/>',
    chevron: '<path d="m15 18-6-6 6-6"/>',
    chevDown: '<path d="m6 9 6 6 6-6"/>',
    swap: '<path d="M7 7h13l-3-3M17 17H4l3 3"/>',
    print: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v7H6z"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.1 0l3-3a5 5 0 0 0-7.1-7.1l-1 1"/><path d="M14 11a5 5 0 0 0-7.1 0l-3 3a5 5 0 0 0 7.1 7.1l1-1"/>',
    external: '<path d="M14 4h6v6"/><path d="M20 4 10 14"/><path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    home: '<path d="m3 11 9-7 9 7"/><path d="M5 10v10h14V10"/>',
    check: '<path d="m5 12 5 5 9-10"/>',
    sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10.3 20a2 2 0 0 0 3.4 0"/>',
    plain: '<path d="M4 5h16v11H8l-4 4z"/><path d="M8 9h8M8 12h5"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'
  };
  const icon = (k, size = 22, sw = 1.7) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[k]}</svg>`;
  const swash = `<svg class="swash" viewBox="0 0 120 22" aria-hidden="true"><path d="M4 16 C 30 4, 70 2, 116 9 C 84 8, 46 10, 10 19 Z" fill="currentColor"/></svg>`;
  const pageHead = (title, sub, extra = "") => `<header class="ph"><div class="ph-row"><h1 class="ph-t">${title}</h1>${extra}</div>${swash}${sub ? `<p class="ph-s">${sub}</p>` : ""}</header>`;

  // ---------- Browser storage (per-viewer conveniences; never required) ----------
  const store = {
    get(k, d) { try { const v = JSON.parse(localStorage.getItem("seera:" + k)); return v ?? d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem("seera:" + k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
  };
  const isSaved = (no) => store.get("saved", []).some((x) => String(x.no) === String(no));
  function toggleSaved(no) {
    let list = store.get("saved", []);
    if (isSaved(no)) list = list.filter((x) => String(x.no) !== String(no));
    else list.unshift({ no: String(no), t: Date.now() });
    store.set("saved", list.slice(0, 50));
    return isSaved(no);
  }
  function remember(view, no) {
    const list = store.get("recent", []).filter((x) => !(x.view === view && String(x.no || "") === String(no || "")));
    list.unshift({ view, no: no ? String(no) : null, t: Date.now() });
    store.set("recent", list.slice(0, 12));
  }
  function when(t) {
    const d = new Date(t), now = new Date();
    const hm = d.toLocaleTimeString("ar-JO-u-nu-latn", { hour: "2-digit", minute: "2-digit" });
    if (d.toDateString() === now.toDateString()) return `اليوم، ${hm}`;
    const y = new Date(now); y.setDate(now.getDate() - 1);
    if (d.toDateString() === y.toDateString()) return `أمس، ${hm}`;
    return fmtDate(d.toISOString().slice(0, 10));
  }
  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.hidden = false;
    clearTimeout(toast._t); toast._t = setTimeout(() => { t.hidden = true; }, 2200);
  }

  // ---------- Diff rendering (paragraph-aware; the engine stays untouched) ----------
  const PARA = "¶";
  const withPara = (t) => (t || "").replace(/\n+/g, ` ${PARA} `);
  const diffCache = new Map();
  function ops(a, b) {
    const k = a + "\u0000" + b;
    if (!diffCache.has(k)) diffCache.set(k, E.diffWords(withPara(a), withPara(b)));
    return diffCache.get(k);
  }
  // side: "inline" (both), "old" (deletions only), "new" (insertions only)
  function renderOps(list, side) {
    return list.map((o) => {
      if (side === "old" && o.type === "ins") return "";
      if (side === "new" && o.type === "del") return "";
      const keepBreaks = o.type === "eq" || (o.type === "ins" && side !== "old") || (o.type === "del" && side === "old");
      const html = esc(o.text).split(PARA).map((s) => s.trim()).join(keepBreaks ? "\n" : " ");
      if (!html.replace(/\s/g, "")) return keepBreaks && o.text.includes(PARA) ? "\n" : "";
      if (o.type === "ins" && side !== "old") return `<ins>${html}</ins>`;
      if (o.type === "del" && side !== "new") return `<del>${html}</del>`;
      return html;
    }).filter(Boolean).join(" ").replace(/ *\n */g, "\n").replace(/\n{2,}/g, "\n").trim();
  }
  const diffHtml = (a, b) => renderOps(ops(a, b), "inline");
  const sideHtml = (a, b) => [renderOps(ops(a, b), "old"), renderOps(ops(a, b), "new")];
  function wordDelta(a, b) {
    const count = (type) => ops(a, b).filter((o) => o.type === type)
      .flatMap((o) => o.text.split(/\s+/)).filter((w) => w !== PARA && E.normalizeToken(w)).length;
    return { ins: count("ins"), del: count("del") };
  }
  // Change segments: runs of non-equal ops. Pure insert / pure delete / replace.
  function segments(a, b) {
    const seg = { add: 0, del: 0, mod: 0 };
    let cur = null;
    const close = () => {
      if (!cur) return;
      const i = cur.ins.join(" ").split(/\s+/).some((w) => w !== PARA && E.normalizeToken(w));
      const d = cur.del.join(" ").split(/\s+/).some((w) => w !== PARA && E.normalizeToken(w));
      if (i && d) seg.mod++; else if (i) seg.add++; else if (d) seg.del++;
      cur = null;
    };
    for (const o of ops(a, b)) {
      if (o.type === "eq") { close(); continue; }
      if (!cur) cur = { ins: [], del: [] };
      cur[o.type].push(o.text);
    }
    close();
    return seg;
  }
  const legend = `<div class="legend" aria-hidden="true"><span class="lg lg-ins">مضاف</span><span class="lg lg-del">محذوف</span></div>`;

  // ---------- Status, attribution, sources (logic unchanged) ----------
  function statusBetween(a, from, to) {
    const st = E.articleStatus(a, from, to);
    if (st === "modified" && E.changeKind(a.versions[from].text, a.versions[to].text) === "editorial") return "editorial";
    return st;
  }
  const statusOf = (a) => statusBetween(a, S.from, S.to);
  function counts() {
    const c = { modified: 0, editorial: 0, added: 0, repealed: 0, same: 0 };
    for (const a of D.articles) { const st = statusOf(a); if (st in c) c[st]++; }
    return c;
  }

  function amendmentsBetween(fromDate, toDate) {
    const lo = fromDate < toDate ? fromDate : toDate, hi = fromDate < toDate ? toDate : fromDate;
    return (D.amendments || []).filter((m) => !m.void && m.date > lo && m.date <= hi);
  }
  const amLine = (m) => `${esc(m.title)} <span class="muted">(ساري من ${dt(m.date)} · الجريدة الرسمية العدد ${esc(m.gazette)})</span>`;
  function attribution(f, t) {
    const list = amendmentsBetween(f.date, t.date);
    if (!list.length) return "";
    if (list.length === 1) return `بموجب ${amLine(list[0])}`;
    return `بموجب واحد أو أكثر من ${list.length} قوانين معدِّلة صدرت بين النسختين`;
  }
  const amLink = (m) => C.amendingLawLinks && C.amendingLawLinks[`${m.number}|${m.year}`];

  function pdfLink(s, v) {
    if (!s || !s.file || !v || !v.page) return "";
    return ` · <a href="${esc(s.file)}#page=${v.page}" target="_blank" rel="noopener">الصفحة ${v.page} من ملف PDF</a>`;
  }
  function srcLine(s, v) {
    if (!s) return "";
    const link = s.source && s.source.url
      ? ` · <a href="${esc(s.source.url)}" target="_blank" rel="noopener">${esc(s.source.name)}</a>` : "";
    return `<div class="src">${F.sources}: ${esc(s.label)} (ساري من ${dt(s.date)})${link}${pdfLink(s, v)}</div>`;
  }
  function verifyBadge(v) {
    if (!v) return "";
    return v.verified
      ? `<span class="tag">${icon("check", 14, 2)}مُتحقَّق منه</span>`
      : `<span class="tag t-unverified">بانتظار التحقق من المصدر</span>`;
  }
  const aiTag = `<span class="tag t-ai">${F.summary} · يُراجع</span>`;
  const plainCard = (text, note) => `<div class="plain-card"><div class="card-head"><h3 class="h3">${F.summary}</h3><span class="tag t-ai">ملخص بالذكاء الاصطناعي · يُراجع</span></div><p>${esc(text)}</p>${note ? `<p class="note">${note}</p>` : ""}</div>`;
  const summaryOf = (a, from = S.from, to = S.to) => D.summaries && D.summaries[`${a.no}|${from}|${to}`];
  const headline = (txt) => { const s = txt.split(/(?<=[.؛])\s/)[0]; return s.replace(/[.؛]$/, ""); };
  // What kind of change, in words, computed from the diff.
  function changeTag(a) {
    const st = statusOf(a);
    if (st === "editorial") return "تعديل صياغة";
    if (st !== "modified") return STATUS_AR[st];
    const s = segments(a.versions[S.from].text, a.versions[S.to].text);
    if (s.add && !s.del && !s.mod) return "إضافة أحكام";
    if (s.del && !s.add && !s.mod) return "حذف أحكام";
    return "تعديل أحكام";
  }

  // One verdict card: status dot + headline, one sentence, then sections.
  function verdict(tone, title, detail, sections = "", foot = "") {
    return `<div class="verdict v-${tone}"><div class="v-head"><span class="v-dot" aria-hidden="true"></span><h2 class="v-title">${title}</h2></div>
      ${detail ? `<p class="v-detail">${detail}</p>` : ""}${sections}${foot ? `<div class="v-foot">${foot}</div>` : ""}</div>`;
  }
  const diffSection = (a, b, s, v) => `<div class="v-section"><div class="card-head"><h3 class="h3">${F.diff}</h3>${legend}</div><div class="law-text">${diffHtml(a, b)}</div>${srcLine(s, v)}</div>`;
  const openLink = (a) => `<a class="link-arrow" href="#article/${esc(a.no)}" data-open="${esc(a.no)}">افتح ${F.timeline}: ${artLabel(a)} ←</a>`;

  // ---------- Search (shared by every search bar) ----------
  const tokCache = new Map();
  function articleTokens(a) {
    if (!tokCache.has(a.no)) {
      const hay = [a.title, ...Object.values(a.versions).map((v) => v.text)].join(" ");
      tokCache.set(a.no, E.tokenize(hay).map(E.normalizeToken).filter(Boolean));
    }
    return tokCache.get(a.no);
  }
  // Every query word must appear (title or any version); "الأبوة" also finds "أبوة".
  function searchArticles(q) {
    const words = E.tokenize(q).map(E.normalizeToken).filter(Boolean)
      .map((w) => [w, w.length > 4 && w.startsWith("ال") ? w.slice(2) : null].filter(Boolean));
    if (!words.length) return [];
    const items = D.articles.filter((a) => {
      if (statusOf(a) === "absent") return false;
      if (String(a.no) === q.trim()) return true;
      const toks = articleTokens(a);
      return words.every((alts) => toks.some((t) => alts.some((x) => t.includes(x))));
    });
    const inTitle = (a) => { const tt = E.tokenize(a.title || "").map(E.normalizeToken); return words.filter((alts) => tt.some((t) => alts.some((x) => t.includes(x)))).length; };
    const score = new Map(items.map((a) => [a.no, inTitle(a)]));
    items.sort((x, y) => score.get(y.no) - score.get(x.no));
    return items;
  }
  const searchBar = (id, placeholder) => `<form class="sbar" role="search" data-search="${id}">
      <span class="sbar-i">${icon("search", 20)}</span>
      <input type="search" id="${id}" placeholder="${esc(placeholder)}" aria-label="${esc(placeholder)}" autocomplete="off" />
      <button class="btn" type="submit">${icon("search", 18, 2)}<span>بحث</span></button>
    </form><p class="search-note" id="${id}-note" hidden></p>`;
  // An article number opens it; a pasted paragraph is checked; the law's name or
  // an amendment year opens the map; words search the articles.
  function smartSearch(raw, target = "article", noteId) {
    const q = raw.trim();
    const note = noteId ? document.getElementById(noteId) : null;
    if (!q) return;
    S.q = "";
    const num = q.match(/^(?:ال)?(?:مادة|م)?\s*[(\[]?\s*(\d{1,3})\s*[)\]]?$/);
    if (num && art(num[1])) return go(target, num[1]);
    if (E.tokenize(q).length >= 12) { go("check"); $("#copyIn").value = q; $("#copyGo").click(); return; }
    const yr = q.match(/(19|20)\d{2}/);
    if (yr && (/تعديل|تعديلات|قانون/.test(q) || q.replace(/\D/g, "") === yr[0])) {
      S.mapFilter = String(snap(S.to).year) === yr[0] ? "modified" : null; S.mapChapter = null; return go("overview");
    }
    const lawWords = new Set(E.tokenize(`${D.law.title} ${C.law.label}`).map(E.normalizeToken));
    const qWords = E.tokenize(q).map(E.normalizeToken).filter(Boolean);
    if (qWords.length && qWords.every((w) => lawWords.has(w))) { S.mapFilter = null; S.mapChapter = null; return go("overview"); }
    const hits = searchArticles(q);
    if (!hits.length) {
      if (note) { note.textContent = `لا توجد مادة تحتوي «${q}». جرّب كلمة أخرى أو رقم مادة.`; note.hidden = false; }
      return;
    }
    S.q = q;
    go(target, hits[0].no);
  }
  function bindSearch(scope, target) {
    scope.querySelectorAll("form[data-search]").forEach((f) => {
      const id = f.dataset.search, inp = document.getElementById(id);
      f.onsubmit = (e) => { e.preventDefault(); smartSearch(inp.value, target, `${id}-note`); };
      inp.oninput = () => { const n = document.getElementById(`${id}-note`); if (n) n.hidden = true; };
      attachTypeahead(f, inp, target);
    });
  }
  // Live suggestions under a search box (ARIA combobox): ↑/↓ to move, Enter to open, Esc to close.
  function attachTypeahead(form, input, target) {
    const list = document.createElement("ul");
    list.className = "sugg"; list.id = `${input.id}-sugg`; list.setAttribute("role", "listbox"); list.hidden = true;
    form.appendChild(list);
    input.setAttribute("role", "combobox"); input.setAttribute("aria-autocomplete", "list");
    input.setAttribute("aria-controls", list.id); input.setAttribute("aria-expanded", "false");
    let items = [], idx = -1;
    const close = () => { list.hidden = true; idx = -1; input.setAttribute("aria-expanded", "false"); input.removeAttribute("aria-activedescendant"); };
    const paint = () => list.querySelectorAll("li[data-no]").forEach((li, i) => {
      li.classList.toggle("on", i === idx); li.setAttribute("aria-selected", i === idx);
      if (i === idx) { input.setAttribute("aria-activedescendant", li.id); li.scrollIntoView({ block: "nearest" }); }
    });
    const open = (no) => { close(); S.q = ""; go(target, no); };
    input.addEventListener("input", () => {
      const q = input.value.trim();
      if (!q || E.tokenize(q).length >= 12) { close(); return; }
      const num = q.match(/^\D*?(\d{1,3})\D*$/);
      const res = num && art(num[1]) ? [art(num[1])] : [];
      items = res.concat(searchArticles(q).filter((a) => !res.includes(a))).slice(0, 7);
      list.innerHTML = items.length
        ? items.map((a, i) => { const st = statusOf(a); return `<li id="${list.id}-${i}" role="option" aria-selected="false" data-no="${esc(a.no)}">${dot(st)}<strong>${artParen(a)}</strong><span>${esc(a.title || "")}</span><small>${STATUS_AR[st]}</small></li>`; }).join("")
          + `<li class="sugg-foot" aria-hidden="true">↑ ↓ للتنقل · Enter للفتح · Esc للإغلاق</li>`
        : `<li class="sugg-foot">لا توجد مادة مطابقة. جرّب رقم مادة أو كلمة أخرى.</li>`;
      list.hidden = false; idx = -1; input.setAttribute("aria-expanded", "true");
    });
    input.addEventListener("keydown", (e) => {
      if (list.hidden) return;
      if (e.key === "ArrowDown") { e.preventDefault(); idx = Math.min(items.length - 1, idx + 1); paint(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); idx = Math.max(-1, idx - 1); paint(); }
      else if (e.key === "Enter" && idx >= 0) { e.preventDefault(); open(items[idx].no); }
      else if (e.key === "Escape") { e.preventDefault(); close(); }
    });
    list.addEventListener("mousedown", (e) => { const li = e.target.closest("li[data-no]"); if (li) { e.preventDefault(); open(li.dataset.no); } });
    input.addEventListener("blur", () => setTimeout(close, 150));
  }
  // Results strip shown on the article / diff page after a word search.
  function resultsStrip(target) {
    if (!S.q) return "";
    const hits = searchArticles(S.q);
    if (hits.length < 2) return "";
    return `<div class="results"><span class="muted">نتائج «${esc(S.q)}» (${hits.length}):</span>
      ${hits.slice(0, 12).map((a) => `<button class="res${String(a.no) === S.sel ? " on" : ""}" data-go="${target}:${esc(a.no)}" title="${esc(a.title || "")}">${dot(statusOf(a))}${esc(a.no)}</button>`).join("")}
      <button class="chip-clear" data-clear-q>إخفاء</button></div>`;
  }

  // ---------- Header / navigation ----------
  function initHeader() {
    $("#disclaimer").textContent = C.disclaimer;
    $("#nav").innerHTML = C.nav.map((n) => `<button class="nav-link" data-view="${n.view}">${icon(n.icon, 21, 1.6)}<span>${esc(n.label)}</span></button>`).join("");
    document.querySelectorAll(".nav-link[data-view]").forEach((t) => (t.onclick = () => go(t.dataset.view)));
    $("#dashBtn").innerHTML = `${icon("grid", 19, 1.7)}<span>${P.dashboard.title}</span>`;
    $("#dashBtn").onclick = () => go("dashboard");
    $("#hdrCta").innerHTML = `${icon("docCheck", 18, 2)}<span>${esc(C.landing.cta)}</span>`;
    $("#hdrCta").onclick = () => go("check");
    window.addEventListener("hashchange", fromHash);
    // delegated navigation: data-open (article), data-go ("view" or "view:no"), data-clear-q
    document.addEventListener("click", (e) => {
      const o = e.target.closest("[data-open]");
      if (o) { e.preventDefault(); go("article", o.dataset.open); return; }
      const g = e.target.closest("[data-go]");
      if (g) { e.preventDefault(); const [v, n] = g.dataset.go.split(":"); go(v, n || null); return; }
      if (e.target.closest("[data-clear-q]")) { S.q = ""; render(); return; }
      const ch = e.target.closest("[data-chgo]");
      if (ch) { S.mapChapter = Number(ch.dataset.chgo); S.mapFilter = null; go("overview"); return; }
      const mf = e.target.closest("[data-mfgo]");
      if (mf) { S.mapFilter = mf.dataset.mfgo; S.mapChapter = null; go("overview"); }
    });
    window.addEventListener("scroll", hideTip, { passive: true });
    // tooltips for any element with data-tip (charts, cells, KPIs)
    const tipOn = (e) => { const el = e.target.closest && e.target.closest("[data-tip]"); if (el) showTip(el, el.dataset.tip); };
    const tipOff = (e) => { const el = e.target.closest && e.target.closest("[data-tip]"); if (el) hideTip(); };
    document.addEventListener("mouseover", tipOn); document.addEventListener("mouseout", tipOff);
    document.addEventListener("focusin", tipOn); document.addEventListener("focusout", tipOff);
    // "/" focuses the search box of the current page
    document.addEventListener("keydown", (e) => {
      if (e.key !== "/" || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) return;
      const s = document.querySelector(".view.active input[type=search]");
      if (s) { e.preventDefault(); s.focus(); s.scrollIntoView({ block: "center" }); }
    });
  }

  const TITLES = () => ({ home: `${C.name} | ${C.tagline}`, dashboard: P.dashboard.title, laws: P.laws.title, overview: P.overview.title,
    article: S.sel ? `سيرة المادة (${S.sel})` : F.timeline, diff: S.sel ? `${F.diff} · المادة (${S.sel})` : F.diff, check: F.check, saved: P.saved.title, sources: P.sources.title });
  function go(view, artNo, opts = {}) {
    S.view = view;
    document.body.dataset.view = view;
    if (artNo != null) S.sel = String(artNo);
    if ((view === "article" || view === "diff") && !art(S.sel)) S.sel = String(C.featuredArticle);
    document.querySelectorAll(".nav-link[data-view]").forEach((t) => {
      const n = C.nav.find((x) => x.view === t.dataset.view);
      const on = t.dataset.view === view || (n && n.also && n.also.includes(view));
      t.classList.toggle("active", !!on);
      if (on) t.setAttribute("aria-current", "page"); else t.removeAttribute("aria-current");
    });
    $("#dashBtn").classList.toggle("active", view === "dashboard");
    document.querySelectorAll(".view").forEach((v) => v.classList.toggle("active", v.id === `view-${view}`));
    const hash = (view === "article" || view === "diff") && S.sel ? `#${view}/${S.sel}` : `#${view}`;
    if (location.hash !== hash) history.replaceState(null, "", hash);
    const t = TITLES()[view];
    document.title = view === "home" ? t : `${t} · ${C.name}`;
    if (view === "article" || view === "diff") remember(view, S.sel);
    else if (view === "overview") remember("overview", null);
    hideTip();
    render();
    if (!opts.keepScroll) window.scrollTo(0, 0);
  }

  function fromHash() {
    const m = location.hash.match(/^#(home|dashboard|laws|overview|article|diff|check|saved|sources)(?:\/(\w+))?/);
    if (!m) return false;
    if (m[2] && !art(m[2])) return false;
    go(m[1], m[2] || null);
    return true;
  }

  // ---------- Tooltip (map grid) ----------
  function showTip(el, text) {
    const tip = $("#tip"), r = el.getBoundingClientRect();
    tip.textContent = text; tip.hidden = false;
    const w = tip.offsetWidth, h = tip.offsetHeight;
    let x = r.left + r.width / 2 - w / 2;
    x = Math.max(8, Math.min(x, window.innerWidth - w - 8));
    let y = r.top - h - 8; if (y < 8) y = r.bottom + 8;
    tip.style.left = `${x}px`; tip.style.top = `${y}px`;
  }
  function hideTip() { const t = $("#tip"); if (t) t.hidden = true; }

  // ---------- Version pills (map + diff) ----------
  function versionPills(swap) {
    const opt = (sel) => snaps.map((s) => `<option value="${esc(s.id)}"${s.id === sel ? " selected" : ""}>نسخة ${esc(s.year)}</option>`).join("");
    return `<div class="vpills">
      <label class="vpill"><span class="sr">من النسخة</span><select data-ver="from">${opt(S.from)}</select></label>
      ${swap ? `<button class="vswap" data-swap aria-label="تبديل النسختين">${icon("swap", 18, 1.8)}</button>` : `<span class="vsep" aria-hidden="true">${icon("arrow", 16, 1.8)}</span>`}
      <label class="vpill on"><span class="sr">إلى النسخة</span><select data-ver="to">${opt(S.to)}</select></label>
    </div>`;
  }
  function bindVersions(scope) {
    scope.querySelectorAll("select[data-ver]").forEach((s) => (s.onchange = () => { S[s.dataset.ver] = s.value; render(); }));
    const sw = scope.querySelector("[data-swap]");
    if (sw) sw.onclick = () => { [S.from, S.to] = [S.to, S.from]; render(); };
  }
  const lawBar = (right) => `<div class="lawbar card">
      <div class="lawbar-id"><span class="sq">${icon("book", 22, 1.7)}</span><h2>${lawName()}</h2></div>
      ${right}</div>`;
  function statsRow(compact) {
    const c = counts();
    return `<div class="stats-row${compact ? " compact" : ""}">
      <div class="sr-i"><span class="sr-ic">${icon("doc", 26, 1.4)}</span><div><b>${D.articles.length}</b><span>مادة تمت مقارنتها</span></div></div>
      <div class="sr-i hot"><div><b>${c.modified}</b><span>تغيّرت جوهريًا</span></div></div>
      <div class="sr-i"><div><b>${c.editorial}</b><span>فروق تحريرية فقط</span></div></div>
      <div class="sr-i"><div><b>${c.same}</b><span>مادة لم تتغيّر</span></div></div>
      ${c.added ? `<div class="sr-i"><div><b>${c.added}</b><span>مادة مضافة</span></div></div>` : ""}
      ${c.repealed ? `<div class="sr-i"><div><b>${c.repealed}</b><span>مادة ملغاة</span></div></div>` : ""}
    </div>`;
  }

  // =====================================================================
  // Landing (#home)
  // =====================================================================
  function goTarget(t) {
    const demo = String(C.demoArticle);
    if (t === "overview") { S.mapFilter = null; S.mapChapter = null; go("overview"); }
    else if (t === "overview-modified") { S.mapFilter = "modified"; S.mapChapter = null; go("overview"); }
    else if (t === "diff") go("diff", String(C.featuredArticle));
    else if (t === "asof") { go("article", demo); const c = $(".asof"); if (c) c.scrollIntoView({ block: "start" }); }
    else if (t === "demo") { go("check"); const b = $("#demoBtn"); if (b) b.click(); }
    else if (t && t.startsWith("article:")) go("article", t.split(":")[1]);
  }

  // Original illustrations (inline SVG, brand tokens only): versions of one article, a real diff, a timeline.
  function heroArt(f, t) {
    const line = (x, y, w, o = 1) => `<rect x="${x}" y="${y}" width="${w}" height="8" rx="4" fill="var(--line)" opacity="${o}"/>`;
    // a version of the article: a card with a folder tab carrying its year (tabs staggered so every year stays visible)
    const card = (x, y, r, tabX, label, hot, body) => `<g transform="translate(${x} ${y}) rotate(${r})">
        <rect x="${tabX}" y="-28" width="74" height="40" rx="9" fill="${hot ? "var(--maroon)" : "var(--maroon-tint)"}" stroke="var(--line)" stroke-width="1.2"/>
        <text x="${tabX + 37}" y="-8" text-anchor="middle" font-size="15" font-weight="700" fill="${hot ? "var(--on-maroon)" : "var(--maroon)"}">${label}</text>
        <rect width="270" height="290" rx="14" fill="var(--surface)" stroke="var(--line)" stroke-width="1.5"/>
        ${body}</g>`;
    const back = [40, 66, 92, 118, 144, 170].map((y, i) => line(26 + (i % 2) * 36, y, 218 - (i % 2) * 36, 0.75)).join("");
    const front = `
        <text x="246" y="46" text-anchor="end" font-size="17" font-weight="700" fill="var(--ink)">المادة (53)</text>
        ${line(26, 66, 220)}
        <rect x="104" y="86" width="142" height="28" rx="6" fill="var(--del-bg)"/>
        <text x="175" y="105" text-anchor="middle" font-size="15" fill="var(--del-ink)" class="law">خمسين ديناراً</text>
        <line x1="114" y1="100" x2="236" y2="100" stroke="var(--del-ink)" stroke-width="1.6"/>
        <rect x="26" y="124" width="158" height="30" rx="6" fill="var(--ins-bg)"/>
        <text x="105" y="145" text-anchor="middle" font-size="16" font-weight="600" fill="var(--ins-ink)" class="law">خمسمائة دينار</text>
        ${line(26, 170, 220)}${line(62, 192, 184)}
        <rect x="26" y="212" width="220" height="28" rx="6" fill="var(--ins-bg)" opacity=".75"/>
        ${line(96, 256, 150, 0.7)}`;
    const years = [1996, 2001, 2006, 2010, 2019];
    const tx = (y) => 610 - ((y - 1996) / (2019 - 1996)) * 470;
    return `<svg viewBox="0 0 720 440" preserveAspectRatio="xMidYMid meet" role="presentation">
      <circle cx="430" cy="190" r="200" fill="var(--maroon-tint)" opacity=".55"/>
      ${card(330, 46, 5, 186, "1996", false, back)}
      ${card(298, 58, 1, 104, esc(String(f.year)), false, back)}
      ${card(262, 72, -4, 22, esc(String(t.year)), true, front)}
      <line x1="${tx(2019)}" y1="398" x2="${tx(1996)}" y2="398" stroke="var(--line)" stroke-width="2"/>
      ${years.map((y) => `<circle cx="${tx(y)}" cy="398" r="${y === t.year ? 8 : 5}" fill="${y === t.year ? "var(--maroon)" : "var(--surface)"}" stroke="var(--maroon)" stroke-width="2"/>
        <text x="${tx(y)}" y="426" text-anchor="middle" font-size="13" fill="var(--muted)">${y}</text>`).join("")}
    </svg>`;
  }
  function bandArt() {
    return `<svg viewBox="0 0 220 230" preserveAspectRatio="xMidYMid slice" role="presentation">
      <rect width="220" height="230" fill="var(--tint)"/>
      <g transform="translate(46 30) rotate(-6)">
        <rect width="140" height="176" rx="10" fill="var(--surface)" stroke="var(--line)" stroke-width="1.5"/>
        ${[30, 52, 74, 118, 140].map((y, i) => `<rect x="18" y="${y}" width="${104 - (i % 2) * 26}" height="7" rx="3.5" fill="var(--line)"/>`).join("")}
        <rect x="18" y="92" width="104" height="14" rx="4" fill="var(--ins-bg)"/>
      </g>
      <circle cx="132" cy="112" r="40" fill="none" stroke="var(--maroon)" stroke-width="7"/>
      <line x1="160" y1="142" x2="196" y2="180" stroke="var(--maroon)" stroke-width="11" stroke-linecap="round"/>
    </svg>`;
  }
  function bandDeco() {
    return `<svg class="band-col" viewBox="0 0 160 220" role="presentation" aria-hidden="true">
      ${[0, 1, 2].map((i) => `<rect x="${20 + i * 18}" y="${30 + i * 22}" width="110" height="150" rx="10" fill="none" stroke="var(--on-maroon)" stroke-opacity="${0.16 + i * 0.1}" stroke-width="2"/>`).join("")}
      <path d="M50 140 h70 M50 158 h50" stroke="var(--on-maroon)" stroke-opacity=".35" stroke-width="5" stroke-linecap="round"/>
    </svg>`;
  }

  function renderHome() {
    const L = C.landing;
    const c = counts();
    const f = snap(S.from), t = snap(S.to);
    const ex = art(L.exampleArticle);
    const chips = [
      { l: C.law.label, go: "overview", on: true },
      ex && { l: `المادة (${ex.no})`, go: `article:${ex.no}`, title: ex.title },
      { l: `تعديلات ${t.year}`, go: "overview-modified" }
    ].filter(Boolean);
    $("#view-home").innerHTML = `
      <section class="l-hero">
        <div class="hero-art" aria-hidden="true">${heroArt(f, t)}</div>
        <div class="hero-copy">
          <p class="hero-kicker"><span>${esc(L.kicker)}</span><i class="rule"></i></p>
          <h1 class="hero-h">${esc(L.headline)} <em>${esc(C.name)}.</em></h1>
          <p class="hero-sub">${esc(L.sub)}</p>
          <form class="hero-search" role="search" id="heroForm">
            <input id="heroQ" type="search" placeholder="${esc(L.searchPlaceholder)}" aria-label="${esc(L.searchPlaceholder)}" autocomplete="off" />
            <button type="submit" aria-label="بحث">${icon("search", 22, 2.2)}</button>
          </form>
          <p class="hero-note" id="heroNote" hidden></p>
          <div class="hero-eg"><span>أمثلة شائعة:</span>
            ${chips.map((x) => `<button class="eg${x.on ? " on" : ""}" data-target="${esc(x.go)}"${x.title ? ` title="${esc(x.title)}"` : ""}>${esc(x.l)}</button>`).join("")}
          </div>
        </div>
      </section>

      <section class="feats" aria-label="ماذا تقدّم سيرة">
        ${L.features.map((x) => x.soon
          ? `<div class="feat soon">${icon(x.icon, 40, 1.5)}<h2>${esc(x.title)}</h2><p>${esc(x.text)}</p><span class="tag">قريبًا</span></div>`
          : `<button class="feat" data-target="${esc(x.go)}">${icon(x.icon, 40, 1.5)}<h2>${esc(x.title)}</h2><p>${esc(x.text)}</p></button>`).join("")}
      </section>

      <section class="band" aria-label="التجربة الأولية">
        <div class="band-in">
          <div class="band-art" aria-hidden="true">${bandArt()}</div>
          <div class="band-stats">
            <div class="bs"><b>${c.modified}</b><span>تغيّرت جوهريًا</span><small>من أصل ${D.articles.length} مادة</small></div>
            <div class="bs"><b>${c.editorial}</b><span>فروق تحريرية فقط</span></div>
            <div class="bs"><b>${c.same}</b><span>مادة لم تتغيّر</span></div>
          </div>
          <div class="band-cta">
            ${bandDeco()}
            <div class="band-copy">
              <p class="bc-k">التجربة الأولية</p>
              <h2 class="bc-h">${esc(C.law.label)}</h2>
              <p class="bc-s">القانون رقم (${esc(D.law.number)}) لسنة ${esc(D.law.year)} · ${esc(f.label)} ← ${esc(t.label)}</p>
              <button class="btn light" data-target="demo">استعرض مثالًا تفاعليًا ${icon("arrow", 18, 2)}</button>
            </div>
          </div>
        </div>
      </section>`;
    $("#heroForm").onsubmit = (e) => { e.preventDefault(); smartSearch($("#heroQ").value, "article", "heroNote"); };
    $("#heroQ").oninput = () => { $("#heroNote").hidden = true; };
    attachTypeahead($("#heroForm"), $("#heroQ"), "article");
    document.querySelectorAll("#view-home [data-target]").forEach((b) => (b.onclick = () => goTarget(b.dataset.target)));
  }

  // =====================================================================
  // لوحة التحكم (#dashboard)
  // =====================================================================
  function amendRows(n) {
    const list = [...(D.amendments || [])].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, n);
    const last = snaps[snaps.length - 1], first = snaps[0];
    const c = counts();
    return list.map((m) => {
      const detail = m.void ? "أُعلن بطلانه"
        : m.date > first.date && m.date <= last.date ? `بين النسختين: ${c.modified} مادة بتغيير جوهري`
        : m.date <= first.date ? `مدمج في ${esc(first.label)}` : "";
      return `<li><button class="row" data-go="sources">
        <span class="row-dot"></span>
        <span class="row-main"><strong>${esc(m.title)}</strong><small>ساري من ${dt(m.date)} · الجريدة الرسمية العدد ${esc(m.gazette)}</small>${detail ? `<small>${detail}</small>` : ""}</span>
        ${icon("chevron", 16, 2)}</button></li>`;
    }).join("");
  }
  function savedRows(n) {
    const list = store.get("saved", []).filter((x) => art(x.no)).slice(0, n);
    if (!list.length) return `<li class="empty">لم تحفظ شيئًا بعد. استخدم زر «حفظ» في صفحة أي مادة.</li>`;
    return list.map((x) => { const a = art(x.no); return `<li><button class="row" data-go="article:${esc(a.no)}">
        <span class="row-ic">${icon("bookmarkFill", 18, 1.6)}</span>
        <span class="row-main"><strong>${artParen(a)} — ${esc(a.title || "")}</strong><small>${F.timeline} · ${badge(statusOf(a))}</small></span>${icon("chevron", 16, 2)}</button></li>`; }).join("");
  }
  function recentRows(n) {
    const list = store.get("recent", []).filter((x) => !x.no || art(x.no)).slice(0, n);
    if (!list.length) return `<li class="empty">لا يوجد سجل تصفّح بعد. ستظهر هنا آخر المواد التي فتحتها.</li>`;
    return list.map((x) => {
      const a = x.no ? art(x.no) : null;
      const label = x.view === "overview" ? `${P.overview.title} — ${esc(C.law.label)}` : `${artParen(a)} — ${esc(a.title || "")}`;
      const sub = x.view === "diff" ? F.diff : x.view === "overview" ? `مقارنة ${esc(snap(S.from).year)} ↔ ${esc(snap(S.to).year)}` : F.timeline;
      const target = x.view === "overview" ? "overview" : `${x.view}:${a.no}`;
      return `<li><button class="row" data-go="${target}">
        <span class="row-ic">${icon(x.view === "diff" ? "compare" : "doc", 18, 1.6)}</span>
        <span class="row-main"><strong>${label}</strong><small>${sub} · آخر اطلاع: ${when(x.t)}</small></span>${icon("chevron", 16, 2)}</button></li>`;
    }).join("");
  }
  // ---------- Dashboard analytics (all computed from the data) ----------
  const pct = (n, d) => (d ? Math.round((n / d) * 100) : 0);
  function dashData() {
    const st = {}, size = {};
    let ins = 0, del = 0;
    for (const a of D.articles) {
      const s = statusOf(a); st[a.no] = s;
      if (s === "modified") {
        const d = wordDelta(a.versions[S.from].text, a.versions[S.to].text);
        size[a.no] = d; ins += d.ins; del += d.del;
      }
    }
    const c = counts();
    const chapters = (D.chapters || []).map((h) => {
      const arts = D.articles.filter((a) => +a.no >= h.from && +a.no <= h.to);
      return { ...h, total: arts.length, mod: arts.filter((a) => st[a.no] === "modified").length, edi: arts.filter((a) => st[a.no] === "editorial").length };
    });
    const top = Object.entries(size).map(([no, d]) => ({ a: art(no), ...d, n: d.ins + d.del }))
      .sort((x, y) => y.n - x.n).slice(0, 8);
    return { st, c, ins, del, chapters, top };
  }
  const chapterLabel = (h) => `${h.name}${h.title ? ` · ${h.title}` : ""}`;

  function renderDashboard() {
    const f = snap(S.from), t = snap(S.to);
    const demo = String(C.featuredArticle);
    const { c, ins, del, chapters, top } = dashData();
    const N = D.articles.length;
    const changed = c.modified + c.editorial;
    const amends = D.amendments || [];
    const between = amendmentsBetween(f.date, t.date);
    const vers = D.articles.flatMap((a) => Object.values(a.versions));
    const verified = vers.filter((v) => v.verified).length;
    const sums = D.articles.filter((a) => summaryOf(a)).length;

    // KPI row
    const kpis = `<div class="kpis">
      <button class="kpi hero" data-mfgo="modified" data-tip="افتح الخريطة على المواد المعدّلة جوهريًا">
        <span class="kpi-l">تغيّرت جوهريًا</span><b>${c.modified}</b>
        <span class="meter" aria-hidden="true"><i style="width:${pct(c.modified, N)}%"></i></span>
        <span class="kpi-s">${pct(c.modified, N)}% من ${N} مادة · ${esc(f.year)} ← ${esc(t.year)}</span></button>
      <button class="kpi" data-mfgo="editorial" data-tip="فروق إملائية أو في المسافات فقط"><span class="kpi-l">فروق تحريرية فقط</span><b>${c.editorial}</b><span class="kpi-s">${pct(c.editorial, N)}% من المواد</span></button>
      <button class="kpi" data-mfgo="same"><span class="kpi-l">دون تغيير</span><b>${c.same}</b><span class="kpi-s">${pct(c.same, N)}% من المواد</span></button>
      <div class="kpi"><span class="kpi-l">حجم التعديل الجوهري</span><b class="kpi-pair"><span dir="ltr">+${ins}</span><span class="minus" dir="ltr">−${del}</span></b><span class="kpi-s">كلمة أُضيفت / حُذفت في ${c.modified} مادة</span></div>
      <button class="kpi" data-go="sources"><span class="kpi-l">قوانين معدِّلة مسجّلة</span><b>${amends.length}</b><span class="kpi-s">${between.length === 1 ? `واحد بين النسختين: ${esc(between[0].title)}` : `${between.length} بين النسختين`}</span></button>
    </div>`;

    // status split (tall segmented bar)
    const parts = [["modified", "تغيّر جوهري", c.modified], ["editorial", "فرق تحريري", c.editorial], ["same", "دون تغيير", c.same], ["added", "مضافة", c.added], ["repealed", "ملغاة", c.repealed]].filter((p) => p[2] > 0);
    const split = `<section class="card dcard">
      <header class="panel-h">${icon("layers", 22, 1.6)}<div><h2>حالة المواد</h2><p>كيف توزّعت مواد القانون الـ${N} بين النسختين. انقر جزءًا لفتحه في الخريطة.</p></div></header>
      <div class="segbar" role="img" aria-label="${parts.map((p) => `${p[1]} ${p[2]}`).join("، ")}">
        ${parts.map((p) => `<button class="seg-p s-${p[0]}" style="flex:${p[2]}" data-mfgo="${p[0]}" data-tip="${p[1]}: ${p[2]} مادة (${pct(p[2], N)}%)"><b>${p[2]}</b><span>${pct(p[2], N)}%</span></button>`).join("")}
      </div>
      <div class="seg-legend">${parts.map((p) => `<span><i class="sw2 s-${p[0]}"></i>${p[1]}</span>`).join("")}</div>
    </section>`;

    // trust card (meters)
    const trust = `<section class="card dcard">
      <header class="panel-h">${icon("docCheck", 22, 1.6)}<div><h2>الثقة بالبيانات</h2><p>ما الذي تحقّقنا منه، وما الذي ما زال يُراجع.</p></div></header>
      <ul class="meters">
        <li><span class="m-l">مقارنة حتمية بلا ذكاء اصطناعي</span><span class="meter"><i style="width:100%"></i></span><b>${N} / ${N}</b></li>
        <li><span class="m-l">نصوص مراجَعة يدويًا مقابل المصدر</span><span class="meter"><i style="width:${pct(verified, vers.length)}%"></i></span><b>${verified} / ${vers.length}</b></li>
        <li><span class="m-l">مواد معدّلة لها ملخص «${F.summary}» (يُراجع)</span><span class="meter"><i style="width:${pct(sums, c.modified)}%"></i></span><b>${sums} / ${c.modified}</b></li>
      </ul>
      <p class="muted small" style="margin:10px 0 0">لا يُعرض أي نص على أنه «مُتحقَّق منه» قبل مراجعته. المصدر لكل نص: ملفه ورقم صفحته.</p>
    </section>`;

    // changes by chapter (meter list, natural order)
    const maxTotal = Math.max(...chapters.map((h) => h.total), 1);
    const byChapter = chapters.length ? `<section class="card dcard">
      <header class="panel-h">${icon("book", 22, 1.6)}<div><h2>التغييرات حسب الفصل</h2><p>عدد المواد المعدّلة في كل فصل من فصول القانون، مقارنة بعدد مواده. انقر فصلًا لعرضه في الخريطة.</p></div></header>
      <ul class="chap">${chapters.map((h) => `<li><button class="chap-r" data-chgo="${h.n}" data-tip="${esc(chapterLabel(h))} (المواد ${h.from}–${h.to}): ${h.mod} جوهري، ${h.edi} تحريري، من ${h.total}">
          <span class="chap-n"><strong>${esc(h.name)}</strong><small>${esc(h.title || `المواد ${h.from}–${h.to}`)}</small></span>
          <span class="chap-bar"><span class="chap-track" style="width:${pct(h.total, maxTotal)}%"><i class="s-modified" style="width:${pct(h.mod, h.total)}%"></i><i class="s-editorial" style="width:${pct(h.edi, h.total)}%"></i></span></span>
          <span class="chap-f"><b>${h.mod + h.edi}</b> من ${h.total}</span></button></li>`).join("")}</ul>
      <div class="seg-legend"><span><i class="sw2 s-modified"></i>تغيّر جوهري</span><span><i class="sw2 s-editorial"></i>فرق تحريري</span><span><i class="sw2 s-track"></i>مواد الفصل</span></div>
    </section>` : "";

    // largest amendments (ranked bars, one hue)
    const maxN = Math.max(...top.map((x) => x.n), 1);
    const biggest = `<section class="card dcard">
      <header class="panel-h">${icon("star", 22, 1.6)}<div><h2>أكبر التعديلات</h2><p>المواد الأكثر تغيّرًا بعدد الكلمات المضافة والمحذوفة.</p></div></header>
      <ol class="rank">${top.map((x) => `<li><button class="rank-r" data-go="article:${esc(x.a.no)}" data-tip="${artLabel(x.a)} · ${esc(x.a.title || "")}: +${x.ins} / −${x.del} كلمة">
          <span class="rank-n"><strong>${artParen(x.a)}</strong><small>${esc(x.a.title || "")}</small></span>
          <span class="rank-bar"><i style="width:${pct(x.n, maxN)}%"></i></span>
          <span class="rank-f">${x.n}</span></button></li>`).join("")}</ol>
      <p class="muted small" style="margin:8px 0 0">الرقم = الكلمات المضافة + المحذوفة في المادة.</p>
    </section>`;

    // amendment timeline (1996 -> latest)
    const y0 = +D.law.inForce.slice(0, 4), y1 = Math.max(+t.year, ...amends.map((m) => +m.date.slice(0, 4))) + 1;
    const pos = (iso) => { const [y, m, d] = iso.split("-").map(Number); return ((y + (m - 1) / 12 + (d - 1) / 365 - y0) / (y1 - y0)) * 100; };
    const ticks = []; for (let y = y0; y <= y1; y += (y1 - y0 > 16 ? 4 : 2)) ticks.push(y);
    const marks = [{ date: D.law.inForce, title: `${D.law.title} (بدء النفاذ)`, gazette: D.law.gazette, base: true }, ...amends]
      .sort((a, b) => (a.date < b.date ? -1 : 1));
    // label lanes: above / below the axis; a label that would collide in both lanes is dropped (the tooltip still names it)
    const lastIn = { up: -99, lo: -99 }, GAP = 7;
    for (const m of marks) {
      const p = pos(m.date), must = m.base || between.includes(m);
      m.lane = p - lastIn.up >= GAP ? "up" : p - lastIn.lo >= GAP ? "lo" : must ? "up" : "none";
      if (m.lane !== "none") lastIn[m.lane] = p;
    }
    const timeline = `<section class="card dcard">
      <header class="panel-h">${icon("clock", 22, 1.6)}<div><h2>مسار تعديلات القانون</h2><p>${amends.length} قانونًا معدِّلًا منذ بدء النفاذ في ${dt(D.law.inForce)}. المظلّل هو الفترة التي تغطيها المقارنة الحالية.</p></div></header>
      <div class="tline" role="img" aria-label="خط زمني لتعديلات القانون من ${y0} إلى ${y1 - 1}">
        <div class="tl-window" style="inset-inline-start:${pos(f.date)}%;width:${Math.max(0.5, pos(t.date) - pos(f.date))}%"><span>${esc(f.year)} ← ${esc(t.year)}</span></div>
        <div class="tl-axis"></div>
        ${marks.map((m) => `<button class="tl-m${m.base ? " base" : ""}${m.void ? " void" : ""}${between.includes(m) ? " hot" : ""} lane-${m.lane}" style="inset-inline-start:${pos(m.date)}%" data-go="sources" data-tip="${esc(m.title)} · ساري من ${fmtDate(m.date)} · الجريدة الرسمية العدد ${esc(m.gazette)}${m.void ? " · أُعلن بطلانه" : ""}" aria-label="${esc(m.title)}، ساري من ${fmtDate(m.date)}"><i></i>${m.lane !== "none" ? `<span dir="ltr">${esc(m.base ? D.law.year : `${m.number}/${m.year}`)}</span>` : ""}</button>`).join("")}
        ${snaps.map((s) => `<span class="tl-snap" style="inset-inline-start:${pos(s.date)}%" title="${esc(s.label)}">${esc(s.label)}</span>`).join("")}
        <div class="tl-ticks">${ticks.map((y) => `<span style="inset-inline-start:${pos(`${y}-01-01`)}%">${y}</span>`).join("")}</div>
      </div>
      <div class="seg-legend"><span><i class="sw2 dotk"></i>قانون معدِّل</span><span><i class="sw2 dotk hot"></i>بين النسختين المقارنتين</span><span><i class="sw2 dotk void"></i>أُعلن بطلانه</span></div>
    </section>`;

    const quick = [
      { k: "tree", t: F.overview, go: "overview" }, { k: "doc", t: F.timeline, go: `article:${demo}` },
      { k: "compare", t: F.diff, go: `diff:${demo}` }, { k: "docCheck", t: F.check, go: "check" },
      { k: "book", t: P.laws.title, go: "laws" }, { k: "external", t: F.sources, go: "sources" }
    ];
    const featured = D.articles.filter((a) => summaryOf(a)).slice(0, 3);

    $("#view-dashboard").innerHTML = `
      ${pageHead(P.dashboard.title, `${lawName()} · مقارنة بين النص الموحّد <span class="ypill">${esc(f.year)}</span> والنص الموحّد <span class="ypill">${esc(t.year)}</span>`, `<div class="quick-pills">${quick.map((q) => `<button class="qp" data-go="${q.go}">${icon(q.k, 17, 1.7)}${q.t}</button>`).join("")}</div>`)}
      ${searchBar("dashQ", "ابحث عن مادة برقمها أو بكلمة من نصها… (اضغط / للبحث من أي مكان)")}
      ${kpis}
      <div class="dgrid">
        <div class="d7">${split}</div>
        <div class="d5">${trust}</div>
        <div class="d7">${byChapter}</div>
        <div class="d5">${biggest}</div>
        <div class="d12">${timeline}</div>
      </div>
      <div class="panels">
        <section class="panel"><header class="panel-h">${icon("plain", 22, 1.7)}<div><h2>${F.summary}</h2><p>أثر التعديل في أهم المواد، بلغة بسيطة (يُراجع).</p></div></header>
          <ul class="rows">${featured.map((a) => `<li><button class="row" data-go="article:${esc(a.no)}"><span class="row-ic">${icon("doc", 18, 1.6)}</span><span class="row-main"><strong>${artParen(a)} — ${esc(a.title || "")}</strong><small>${esc(headline(summaryOf(a)).slice(0, 110))}${headline(summaryOf(a)).length > 110 ? "…" : ""}</small></span>${icon("chevron", 16, 2)}</button></li>`).join("")}</ul>
          <button class="more" data-go="overview">كل المواد المعدّلة ${icon("chevron", 14, 2)}</button></section>
        <section class="panel"><header class="panel-h">${icon("bookmark", 22, 1.7)}<div><h2>${P.saved.title}</h2><p>المواد التي حفظتها للرجوع إليها لاحقًا.</p></div></header>
          <ul class="rows">${savedRows(3)}</ul><button class="more" data-go="saved">عرض جميع المحفوظات ${icon("chevron", 14, 2)}</button></section>
        <section class="panel"><header class="panel-h">${icon("clock", 22, 1.7)}<div><h2>تابع من حيث توقفت</h2><p>آخر المواد والصفحات التي اطّلعت عليها.</p></div></header>
          <ul class="rows">${recentRows(3)}</ul><button class="more" data-go="saved">عرض سجل التصفح ${icon("chevron", 14, 2)}</button></section>
      </div>`;
    bindSearch($("#view-dashboard"), "article");
  }

  // =====================================================================
  // التشريعات (#laws)
  // =====================================================================
  function renderLaws() {
    const last = [...(D.amendments || [])].filter((m) => !m.void).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
    const laws = [{ id: "labor", title: lawName(), desc: C.law.description, cat: C.law.category, year: D.law.year,
      last: last ? last.year : "", lastFull: last, n: D.articles.length }];
    const shown = laws.filter((l) => (S.lawCat === "all" || l.cat === S.lawCat) && (S.lawYear === "all" || String(l.year) === S.lawYear));
    const cats = [...new Set(laws.map((l) => l.cat))];
    const years = [...new Set(laws.map((l) => String(l.year)))];
    const card = (l) => `<article class="lawrow">
        <div class="lr-main"><span class="lr-ic">${icon("doc", 26, 1.5)}</span>
          <div><h3>${l.title}</h3><p>${esc(l.desc)}</p></div></div>
        <div class="lr-stat"><span>آخر تعديل</span><b>${esc(l.last)}</b><small>${l.lastFull ? dt(l.lastFull.date) : ""}</small></div>
        <div class="lr-stat"><span>عدد المواد</span><b>${l.n}</b><small>مادة</small></div>
        <div class="lr-act">
          <button class="btn secondary sm" data-go="overview">${icon("tree", 18, 1.6)}${F.overview}</button>
          <button class="btn secondary sm" data-go="article:1">${icon("book", 18, 1.6)}سيرة المواد</button>
        </div></article>`;
    $("#view-laws").innerHTML = `
      ${pageHead(P.laws.title, P.laws.sub)}
      ${searchBar("lawsQ", "ابحث عن قانون أو مادة أو رقم مادة…")}
      <div class="filters">
        <span class="f-k">تصفية النتائج:</span>
        <label class="fsel">${icon("folder", 18, 1.6)}<select id="lawCat" aria-label="التصنيف"><option value="all">جميع التصنيفات</option>${cats.map((c) => `<option${S.lawCat === c ? " selected" : ""}>${esc(c)}</option>`).join("")}</select></label>
        <label class="fsel">${icon("clock", 18, 1.6)}<select id="lawYear" aria-label="سنة الإصدار"><option value="all">جميع السنوات</option>${years.map((y) => `<option${S.lawYear === y ? " selected" : ""}>${esc(y)}</option>`).join("")}</select></label>
        ${S.lawCat !== "all" || S.lawYear !== "all" ? `<button class="chip-clear" id="lawClear">مسح التصفية</button>` : ""}
      </div>
      <div class="laws-grid">
        <div class="laws-main">
          <div class="list-head"><h2>جميع التشريعات (${shown.length})</h2>
            <div class="seg" role="group" aria-label="طريقة العرض">
              <button data-lv="list" class="${S.lawView === "list" ? "on" : ""}" aria-pressed="${S.lawView === "list"}" aria-label="قائمة">${icon("list", 18, 1.8)}</button>
              <button data-lv="grid" class="${S.lawView === "grid" ? "on" : ""}" aria-pressed="${S.lawView === "grid"}" aria-label="شبكة">${icon("grid", 18, 1.6)}</button>
            </div></div>
          <div class="lawlist ${S.lawView}">${shown.length ? shown.map(card).join("") : `<p class="muted">لا توجد تشريعات مطابقة للتصفية.</p>`}
            <article class="lawrow soon"><div class="lr-main"><span class="lr-ic">${icon("docPlus", 26, 1.5)}</span>
              <div><h3>تشريعات أخرى <span class="tag">قريبًا</span></h3><p>التجربة الأولية تغطي قانون العمل. الخطوة التالية: إضافة تشريعات أخرى مع كل نسخها المعدّلة.</p></div></div></article>
          </div>
        </div>
        <aside class="laws-side">
          <section class="panel"><header class="panel-h">${icon("folder", 22, 1.7)}<div><h2>التصنيفات</h2><p>وصول سريع إلى التشريعات حسب موضوعها.</p></div></header>
            <ul class="rows">${cats.map((c) => `<li><button class="row" data-cat="${esc(c)}"><span class="row-ic">${icon("folder", 18, 1.6)}</span><span class="row-main"><strong>${esc(c)}</strong><small>(${laws.filter((l) => l.cat === c).length}) تشريع</small></span>${icon("chevron", 16, 2)}</button></li>`).join("")}
              <li class="empty">تصنيفات أخرى تُضاف مع التشريعات القادمة.</li></ul></section>
          <section class="panel"><header class="panel-h">${icon("bolt", 22, 1.7)}<div><h2>آخر التعديلات المسجّلة</h2><p>أحدث القوانين المعدِّلة وتاريخ نفاذها.</p></div></header>
            <ul class="rows">${amendRows(3)}</ul><button class="more" data-go="sources">عرض السجل الكامل ${icon("chevron", 14, 2)}</button></section>
        </aside>
      </div>`;
    bindSearch($("#view-laws"), "article");
    $("#lawCat").onchange = (e) => { S.lawCat = e.target.value; renderLaws(); };
    $("#lawYear").onchange = (e) => { S.lawYear = e.target.value; renderLaws(); };
    const lc = $("#lawClear"); if (lc) lc.onclick = () => { S.lawCat = "all"; S.lawYear = "all"; renderLaws(); };
    document.querySelectorAll("#view-laws [data-lv]").forEach((b) => (b.onclick = () => { S.lawView = b.dataset.lv; renderLaws(); }));
    document.querySelectorAll("#view-laws [data-cat]").forEach((b) => (b.onclick = () => { S.lawCat = b.dataset.cat; renderLaws(); }));
  }

  // =====================================================================
  // خريطة التعديلات (#overview)
  // =====================================================================
  function renderOverview() {
    const changed = [];
    const all = D.articles.map((a) => {
      const st = statusOf(a);
      if (st !== "same" && st !== "absent") changed.push({ a, st });
      return { a, st };
    });
    const order = { modified: 0, added: 1, repealed: 2, editorial: 3 };
    changed.sort((x, y) => order[x.st] - order[y.st] || Number(x.a.no) - Number(y.a.no));
    const f = snap(S.from), t = snap(S.to);
    const backwards = snapIdx(S.from) > snapIdx(S.to);
    const amends = amendmentsBetween(f.date, t.date);
    const lawLine = S.from === S.to ? "اختر نسختين مختلفتين للمقارنة."
      : backwards ? "المقارنة معكوسة: النسخة الأولى أحدث من الثانية."
      : amends.length === 1 ? `كل التغييرات بين النسختين نفذت ${attribution(f, t)}`
      : amends.length > 1 ? `صدرت بين النسختين ${amends.length} قوانين معدِّلة؛ لا يمكن نسبة كل تغيير إلى قانون بعينه دون نسخ وسيطة.` : "";

    const chap = (D.chapters || []).find((h) => h.n === S.mapChapter) || null;
    const filtering = !!(S.mapFilter || chap);
    const cells = all.map(({ a, st }, i) => {
      const label = `${artLabel(a)} · ${a.title || ""} · ${STATUS_AR[st]}`;
      const match = (!S.mapFilter || S.mapFilter === st) && (!chap || (+a.no >= chap.from && +a.no <= chap.to));
      return `<button class="cell c-${st}${match ? " match" : ""}" data-no="${esc(a.no)}" data-tip="${esc(label)}" aria-label="${esc(label)}" tabindex="${i === 0 ? 0 : -1}">${esc(a.no)}</button>`;
    }).join("");
    const legendKeys = ["modified", "editorial", "same", "added", "repealed"].filter((k) => k !== "added" && k !== "repealed" || all.some((x) => x.st === k));
    const legendMap = legendKeys.map((k) => `<button class="lgk${S.mapFilter === k ? " on" : ""}" data-mf="${k}" aria-pressed="${S.mapFilter === k}"><span class="sw c-${k}"></span>${k === "modified" ? "مادة معدّلة جوهريًا" : k === "editorial" ? "فرق تحريري" : k === "same" ? "مادة لم تتغيّر" : STATUS_AR[k]}</button>`).join("");

    // biggest real changes first; articles with a plain-language summary preferred
    const top = changed.filter((x) => x.st === "modified")
      .map((x) => ({ ...x, size: (({ ins, del }) => ins + del)(wordDelta(x.a.versions[S.from].text, x.a.versions[S.to].text)), sum: !!summaryOf(x.a) }))
      .sort((x, y) => (y.sum - x.sum) || (y.size - x.size)).slice(0, 4);

    const rows = changed.map(({ a, st }) => {
      let delta = "";
      if (st === "modified" || st === "editorial") {
        const d = wordDelta(a.versions[S.from].text, a.versions[S.to].text);
        delta = `<span class="muted nowrap"><span dir="ltr">+${d.ins} / −${d.del}</span> كلمة</span>`;
      }
      return `<tr class="click" data-no="${esc(a.no)}" tabindex="0"><td class="nowrap"><strong>${artLabel(a)}</strong></td><td>${esc(a.title || "")}</td><td>${badge(st)}</td><td>${delta}</td></tr>`;
    }).join("");

    $("#view-overview").innerHTML = `
      ${pageHead(P.overview.title, P.overview.sub)}
      ${lawBar(versionPills(false))}
      ${lawLine ? `<p class="attrib-line">${icon("info", 18, 1.7)}<span>${lawLine}</span></p>` : ""}
      <div class="card stats-card">${statsRow(false)}</div>
      <div class="map-grid">
        <section class="card map-card">
          <header class="panel-h">${icon("grid", 22, 1.6)}<div><h2>خريطة المواد (1 – ${D.articles.length})</h2><p>عرض بصري لحالة كل مادة بين نسختي ${esc(f.year)} و${esc(t.year)}. انقر مربعًا لفتح سيرة المادة.</p></div></header>
          ${(D.chapters || []).length ? `<label class="fsel chap-sel">${icon("book", 17, 1.6)}<select id="mapChapter" aria-label="تصفية حسب الفصل"><option value="">كل الفصول</option>${D.chapters.map((h) => `<option value="${h.n}"${S.mapChapter === h.n ? " selected" : ""}>${esc(chapterLabel(h))} (${h.from}–${h.to})</option>`).join("")}</select></label>` : ""}
          <div class="grid${filtering ? " filtering" : ""}" id="grid" style="--cols-d:${C.gridCols.desktop};--cols-m:${C.gridCols.mobile}" aria-label="خريطة المواد">${cells}</div>
          <div class="map-legend"><span class="f-k">مفتاح الخريطة:</span>${legendMap}${filtering ? `<button class="chip-clear" id="mfClear">إظهار الكل</button>` : ""}</div>
        </section>
        <section class="card top-card">
          <header class="panel-h">${icon("star", 22, 1.6)}<div><h2>أبرز المواد المعدّلة</h2><p>أكبر التغييرات بين النسختين، بحسب المقارنة.</p></div></header>
          <ul class="rows">${top.map(({ a }) => `<li><button class="row" data-go="article:${esc(a.no)}">
              <span class="row-ic">${icon("doc", 20, 1.5)}</span>
              <span class="row-main"><strong>${artParen(a)}</strong><small>${esc(a.title || "")}</small></span>
              <span class="ctag">معدّلة (${changeTag(a)})</span>${icon("chevron", 16, 2)}</button></li>`).join("")}</ul>
          <button class="more" id="showAll">عرض كل التغييرات (${counts().modified} جوهرية · ${counts().editorial} تحريرية) ${icon("chevron", 14, 2)}</button>
        </section>
      </div>
      <section class="card quick">
        <header class="panel-h">${icon("bolt", 22, 1.6)}<div><h2>تنقّل سريع</h2><p>الوصول إلى تفاصيل المادة، والاطلاع على تاريخها ومقارنة نصوصها.</p></div></header>
        <button class="qlink" data-go="article:${esc(C.featuredArticle)}">${icon("clock", 28, 1.5)}<span><strong>تاريخ المادة</strong><small>تسلسل التعديلات التي طرأت على المادة عبر النسخ.</small></span>${icon("chevron", 16, 2)}</button>
        <button class="qlink" data-go="diff:${esc(C.featuredArticle)}">${icon("compare", 28, 1.5)}<span><strong>مقارنة نصوص مادة</strong><small>نص المادة في نسختي ${esc(f.year)} و${esc(t.year)} جنبًا إلى جنب.</small></span>${icon("chevron", 16, 2)}</button>
      </section>
      <details class="all" id="allChanged"><summary>كل المواد المتغيّرة (${changed.length})</summary>
        <div class="table-wrap">${changed.length ? `<table><thead><tr><th>المادة</th><th>الموضوع</th><th>الحالة</th><th>حجم التغيير</th></tr></thead><tbody>${rows}</tbody></table>`
          : `<p class="muted">لا توجد تغييرات بين النسختين المختارتين.</p>`}</div>
        <p class="muted small" style="padding:0 22px 16px;margin:0">«فرق تحريري»: الاختلاف إملائي أو في المسافات وعلامات الترقيم فقط (قاعدة ثابتة، انظر «${P.sources.title}»)، وغالبًا سببه اختلاف طباعة الناشرين لا تعديل تشريعي.</p>
      </details>`;

    bindVersions($("#view-overview"));
    document.querySelectorAll("#view-overview [data-mf]").forEach((c) => (c.onclick = () => { S.mapFilter = S.mapFilter === c.dataset.mf ? null : c.dataset.mf; renderOverview(); }));
    const clr = $("#mfClear"); if (clr) clr.onclick = () => { S.mapFilter = null; S.mapChapter = null; renderOverview(); };
    const ms = $("#mapChapter"); if (ms) ms.onchange = () => { S.mapChapter = ms.value ? Number(ms.value) : null; renderOverview(); };
    $("#showAll").onclick = () => { const d = $("#allChanged"); d.open = true; d.scrollIntoView({ behavior: "smooth", block: "start" }); };
    document.querySelectorAll("#view-overview tr.click").forEach((tr) => {
      tr.onclick = () => go("article", tr.dataset.no);
      tr.onkeydown = (e) => { if (e.key === "Enter") go("article", tr.dataset.no); };
    });
    const grid = $("#grid"), cellsEl = [...grid.querySelectorAll(".cell")];
    const colsNow = () => getComputedStyle(grid).gridTemplateColumns.split(" ").length;
    cellsEl.forEach((c, i) => {
      c.onclick = () => go("article", c.dataset.no);
      c.onmouseenter = () => showTip(c, c.dataset.tip);
      c.onmouseleave = hideTip;
      c.onfocus = () => showTip(c, c.dataset.tip);
      c.onblur = hideTip;
      c.onkeydown = (e) => {
        const step = { ArrowLeft: 1, ArrowRight: -1, ArrowDown: colsNow(), ArrowUp: -colsNow(), Home: -i, End: cellsEl.length - 1 - i }[e.key];
        if (step === undefined) return;
        e.preventDefault();
        const n = cellsEl[Math.max(0, Math.min(cellsEl.length - 1, i + step))];
        c.tabIndex = -1; n.tabIndex = 0; n.focus();
      };
    });
  }

  // =====================================================================
  // سيرة المادة (#article/N)
  // =====================================================================
  function crumbs(items) {
    return `<nav class="crumbs" aria-label="مسار التنقل">${icon("home", 16, 1.8)}${items.map((x, i) => i === items.length - 1
      ? `<span aria-current="page">${x.l}</span>` : `<button ${x.chgo ? `data-chgo="${x.chgo}"` : `data-go="${x.go}"`}>${x.l}</button>${icon("chevron", 13, 2)}`).join("")}</nav>`;
  }
  const chapterOf = (a) => (D.chapters || []).find((h) => +a.no >= h.from && +a.no <= h.to) || null;
  function artNav(a, target) {
    const i = D.articles.indexOf(a);
    return `<div class="art-nav">
      <button class="btn secondary sm" data-step="-1" ${i <= 0 ? "disabled" : ""} aria-label="المادة السابقة">→ السابقة</button>
      <label class="jump"><span class="sr">انتقال إلى مادة</span><input id="${target}Jump" inputmode="numeric" placeholder="رقم" aria-label="انتقال إلى مادة برقمها" /></label>
      <button class="btn secondary sm" data-step="1" ${i >= D.articles.length - 1 ? "disabled" : ""} aria-label="المادة التالية">التالية ←</button></div>`;
  }
  function bindArtNav(scope, a, target) {
    const i = D.articles.indexOf(a);
    scope.querySelectorAll("[data-step]").forEach((b) => (b.onclick = () => go(target, D.articles[i + Number(b.dataset.step)].no, { keepScroll: true })));
    scope.querySelectorAll(`#${target}Jump`).forEach((inp) => (inp.onkeydown = (e) => {
      if (e.key !== "Enter") return;
      const n = inp.value.trim().replace(/\D/g, "");
      if (art(n)) go(target, n); else { inp.value = ""; toast(`لا توجد مادة برقم ${n || "—"}`); }
    }));
  }

  function renderArticle() {
    const el = $("#view-article");
    const a = art(S.sel) || art(C.featuredArticle);
    S.sel = String(a.no);
    const st = statusOf(a);
    const f = snap(S.from), t = snap(S.to);
    const va = E.versionAt(a, S.from), vb = E.versionAt(a, S.to);
    const changedSt = st === "modified" || st === "editorial";
    const latest = snaps[snaps.length - 1], first = snaps[0];
    const vLatest = E.versionAt(a, latest.id);
    const hist = E.history(a, snaps);
    const ai = summaryOf(a);
    const saved = isSaved(a.no);
    const amendsBetween = amendmentsBetween(f.date, t.date);
    const am = amendsBetween.length === 1 ? amendsBetween[0] : null;

    // horizontal timeline: law in force -> each snapshot -> latest text
    const LAB = { original: "أقدم نص متوفر", modified: "تعديل جوهري", editorial: "فرق تحريري", same: "دون تغيير", added: "أُضيفت", repealed: "أُلغيت", absent: "غير موجودة" };
    const nodes = [{ y: D.law.inForce.slice(0, 4), t: "النص الأول", d: `صدور القانون رقم (${D.law.number}) لسنة ${D.law.year} · النص الأصلي غير متوفر`, cls: "hollow", target: "pv-1996" }];
    hist.forEach((h, k) => {
      let ch = h.change;
      if (ch === "modified" && E.changeKind(hist[k - 1].version.text, h.version.text) === "editorial") ch = "editorial";
      const d = k === 0 ? `النص الموحّد الساري من ${fmtDate(h.snapshot.date)}`
        : ch === "modified" ? (ai ? headline(ai) : (({ ins, del }) => `أُضيفت ${ins} كلمة وحُذفت ${del}`)(wordDelta(hist[k - 1].version.text, h.version.text)))
        : ch === "editorial" ? "فروق إملائية أو في المسافات فقط" : ch === "same" ? "لم يتغيّر نص المادة" : LAB[ch];
      nodes.push({ y: h.snapshot.year, t: LAB[ch], d, cls: ch === "modified" || ch === "added" || ch === "repealed" ? "changed" : ch === "editorial" ? "editorial" : "", target: k === hist.length - 1 ? "latestText" : `pv-${h.snapshot.id}` });
    });
    const timeline = `<section class="card tl-card">
      <header class="panel-h">${icon("clock", 22, 1.7)}<div><h2>المسار الزمني ${artParen(a).replace("المادة", "للمادة")}</h2></div></header>
      <ol class="htl">${nodes.map((n) => `<li class="hn ${n.cls}"><button data-scroll="${n.target}"><span class="hn-y">${esc(n.y)}</span><span class="hn-dot"></span><strong>${esc(n.t)}</strong><small>${esc(n.d)}</small></button></li>`).join("")}
        <li class="hn now"><button data-scroll="latestText"><span class="hn-y pill">أحدث نص متوفر</span><span class="hn-dot">${icon("check", 14, 3)}</span><strong>النسخة الحالية</strong><small>${am && changedSt ? `معدّلة بموجب ${esc(am.title)}` : `كما في ${esc(latest.label)}`}</small></button></li></ol>
    </section>`;

    // latest text with the last change highlighted
    const prevForLatest = hist.length > 1 ? hist[hist.length - 2].version : null;
    const latestHtml = vLatest
      ? (prevForLatest && !E.sameText(prevForLatest.text, vLatest.text) ? renderOps(ops(prevForLatest.text, vLatest.text), "new") : esc(vLatest.text))
      : "";
    const amUrl = am && amLink(am);
    const latestCard = `<section class="card now-card" id="latestText">
      <div class="card-head"><div class="panel-h" style="margin:0">${icon("doc", 22, 1.7)}<div><h2>أحدث نص متوفر</h2><p>${artParen(a)} من ${lawName()} (${esc(latest.label)})</p></div></div>
        <span class="tag t-now">${icon("check", 14, 2.2)}الأحدث في بيانات التجربة</span></div>
      ${vLatest ? `<div class="law-text">${latestHtml}</div>` : `<p class="muted">المادة غير موجودة في ${esc(latest.label)}.</p>`}
      <div class="now-foot">
        ${vLatest && vLatest.page ? `<a class="btn secondary sm" href="${esc(latest.file)}#page=${vLatest.page}" target="_blank" rel="noopener">${icon("external", 16, 1.8)}عرض في النص الموحّد (ص ${vLatest.page})</a>` : ""}
        ${amUrl ? `<a class="btn secondary sm" href="${esc(amUrl)}" target="_blank" rel="noopener">${icon("external", 16, 1.8)}نص ${esc(am.title)} (ويبو)</a>` : ""}
        ${verifyBadge(vLatest)}
      </div>
      ${prevForLatest && vLatest && !E.sameText(prevForLatest.text, vLatest.text) ? `<p class="muted small" style="margin:10px 0 0">المظلّل أُضيف في ${esc(latest.label)}. لا تغطي بيانات التجربة أي تعديل بعد ${fmtDate(latest.date)}.</p>` : `<p class="muted small" style="margin:10px 0 0">لا تغطي بيانات التجربة أي تعديل بعد ${fmtDate(latest.date)}.</p>`}
    </section>`;

    // previous versions
    const prevCards = [
      `<article class="pv" id="pv-1996"><header>${icon("doc", 20, 1.6)}<div><h3>النص الأول (${esc(D.law.year)})</h3><p>${lawName()}</p></div></header>
        <p class="muted">النص الأصلي لعام ${esc(D.law.year)} غير متوفر في هذه التجربة.</p>
        <p class="src">الجريدة الرسمية العدد ${esc(D.law.gazette)}، ص ${esc(D.law.gazettePage)}، ${dt(D.law.published)} · ساري من ${dt(D.law.inForce)}</p></article>`,
      ...hist.slice(0, -1).map((h) => `<article class="pv" id="pv-${esc(h.snapshot.id)}"><header>${icon("doc", 20, 1.6)}<div><h3>${esc(h.snapshot.label)}</h3><p>ساري من ${dt(h.snapshot.date)}</p></div></header>
        ${h.version ? `<div class="law-text sm">${esc(h.version.text)}</div>` : `<p class="muted">لم تكن المادة موجودة.</p>`}
        ${srcLine(h.snapshot, h.version)}</article>`)
    ];

    // right panel: the article's story in short
    const story = [
      `<li class="sn"><span class="sn-y">${esc(D.law.year)}</span><div><strong>النص الأول</strong><p>صدور ${lawName()}، وبدء نفاذه في ${dt(D.law.inForce)}.</p><small>${icon("doc", 14, 1.6)}الجريدة الرسمية — العدد ${esc(D.law.gazette)}</small></div></li>`,
      `<li class="sn"><span class="sn-y">${esc(first.year)}</span><div><strong>${esc(first.label)}</strong><p>أقدم نص متوفر للمادة، ويتضمن التعديلات حتى ${esc((D.amendments || []).filter((m) => m.date <= first.date && !m.void).slice(-1)[0]?.title || "")}.</p></div></li>`,
      changedSt && t.id === latest.id ? `<li class="sn hot"><span class="sn-y">${esc(t.year)}</span><div><strong>${st === "editorial" ? "فرق تحريري" : "تعديل"}</strong>
        <p>${ai ? esc(ai) : st === "editorial" ? "فروق إملائية أو في المسافات فقط بين النسختين." : (({ ins, del }) => `أُضيفت ${ins} كلمة وحُذفت ${del} كلمة.`)(wordDelta(va.text, vb.text))}</p>
        ${ai ? aiTag : ""}${am ? `<small>${icon("doc", 14, 1.6)}الجريدة الرسمية — العدد ${esc(am.gazette)} · ساري من ${dt(am.date)}</small>` : ""}</div></li>`
        : `<li class="sn"><span class="sn-y">${esc(t.year)}</span><div><strong>${esc(t.label)}</strong><p>${st === "same" ? "لم يتغيّر نص المادة." : STATUS_AR[st]}</p></div></li>`,
      `<li class="sn now"><span class="sn-y pill">الأحدث</span><div><strong>أحدث نص متوفر</strong><p>النص كما في ${esc(latest.label)}.</p></div></li>`
    ];
    const related = [
      vLatest && vLatest.page && `<a class="rel" href="${esc(latest.file)}#page=${vLatest.page}" target="_blank" rel="noopener">${icon("external", 16, 1.8)}<span>${esc(latest.label)} — الصفحة ${vLatest.page}</span></a>`,
      E.versionAt(a, first.id)?.page && `<a class="rel" href="${esc(first.file)}#page=${E.versionAt(a, first.id).page}" target="_blank" rel="noopener">${icon("external", 16, 1.8)}<span>${esc(first.label)} — الصفحة ${E.versionAt(a, first.id).page}</span></a>`,
      amUrl && `<a class="rel" href="${esc(amUrl)}" target="_blank" rel="noopener">${icon("external", 16, 1.8)}<span>${esc(am.title)} (ويبو)</span></a>`
    ].filter(Boolean);

    el.innerHTML = `
      ${crumbs([{ l: "الرئيسية", go: "home" }, { l: P.laws.title, go: "laws" }, { l: lawName(), go: "overview" },
        ...(chapterOf(a) ? [{ l: esc(chapterLabel(chapterOf(a))), chgo: chapterOf(a).n }] : []), { l: `سيرة ${artParen(a)}` }])}
      <div class="ph ph-art">
        <div class="ph-row"><h1 class="ph-t">سيرة ${artParen(a)}</h1>
          <div class="ph-act">
            <button class="btn secondary sm" id="printBtn">${icon("print", 18, 1.7)}طباعة</button>
            <button class="btn secondary sm" id="shareBtn">${icon("link", 18, 1.7)}مشاركة رابط</button>
            <button class="btn sm${saved ? " saved" : ""}" id="saveBtn" aria-pressed="${saved}">${icon(saved ? "bookmarkFill" : "bookmark", 18, 1.7)}${saved ? "محفوظة" : "حفظ"}</button>
          </div></div>
        ${swash}
        <p class="ph-s"><strong>${lawName()}</strong>${a.title ? ` · ${esc(a.title)}` : ""} · ${badge(st)}<span class="muted"> تتبّع تطوّر نص المادة عبر نسخ القانون وتعديلاته.</span></p>
      </div>
      ${resultsStrip("article")}
      <div class="art-grid">
        <aside class="art-side">
          <section class="card story"><header class="panel-h">${icon("doc", 22, 1.7)}<div><h2>ملخص سيرة ${artParen(a)}</h2></div></header>
            <ol class="story-list">${story.join("")}</ol></section>
          ${related.length ? `<section class="card"><header class="panel-h">${icon("link", 20, 1.7)}<div><h2>المصادر ذات الصلة</h2></div></header><div class="rels">${related.join("")}</div></section>` : ""}
          <button class="qlink" data-go="diff:${esc(a.no)}">${icon("compare", 26, 1.5)}<span><strong>${F.diff}</strong><small>قارن نصي المادة جنبًا إلى جنب.</small></span>${icon("chevron", 16, 2)}</button>
        </aside>
        <div class="art-main">
          ${timeline}
          ${latestCard}
          <section class="card prev-card"><header class="panel-h">${icon("layers", 22, 1.7)}<div><h2>النسخ السابقة للمادة</h2></div></header>
            <div class="pv-grid">${prevCards.join("")}</div></section>
          ${renderAsOfCard(a)}
          <details class="all"><summary>${F.timeline}: كل النسخ بالتفصيل</summary><div class="tl" style="padding:0 22px 16px">${renderTimeline(a)}</div></details>
          <div class="art-bottom">${artNav(a, "article")}</div>
        </div>
      </div>`;

    bindArtNav(el, a, "article");
    $("#printBtn").onclick = () => window.print();
    $("#shareBtn").onclick = async () => {
      const url = location.href;
      try { await navigator.clipboard.writeText(url); toast("نُسخ رابط المادة"); }
      catch (e) { window.prompt("انسخ الرابط:", url); }
    };
    $("#saveBtn").onclick = () => { const s = toggleSaved(a.no); toast(s ? `حُفظت ${artParen(a)}` : `أُزيلت ${artParen(a)} من المحفوظات`); renderArticle(); };
    el.querySelectorAll("[data-scroll]").forEach((b) => (b.onclick = () => { const x = document.getElementById(b.dataset.scroll); if (x) x.scrollIntoView({ behavior: "smooth", block: "start" }); }));
    const inp = $("#asOfDate");
    inp.onchange = () => { S.asOf = inp.value || today; $("#asOfOut").innerHTML = asOfResult(a); };
    el.querySelectorAll("[data-asof]").forEach((b) => (b.onclick = () => {
      S.asOf = b.dataset.asof; inp.value = S.asOf; $("#asOfOut").innerHTML = asOfResult(a);
    }));
  }

  // ---------- الساري بتاريخ ----------
  function renderAsOfCard(a) {
    const last = snaps[snaps.length - 1];
    const quick = [
      { d: "2000-01-01", l: "2000" },
      { d: "2015-06-01", l: "2015" },
      { d: last.date, l: fmtDate(last.date) },
      { d: today, l: "اليوم" }
    ];
    return `<div class="card asof">
      <header class="panel-h">${icon("clock", 22, 1.7)}<div><h2>${F.asOf}</h2><p>اختر تاريخًا لترى نص المادة الذي كان ساريًا يومها، استنادًا إلى تواريخ نفاذ النسخ والقوانين المعدِّلة.</p></div></header>
      <div class="ctrl">
        <label class="muted small" for="asOfDate">التاريخ</label>
        <input type="date" id="asOfDate" value="${esc(S.asOf)}" min="1990-01-01" max="2100-12-31" />
        ${quick.map((q) => `<button class="q-chip" data-asof="${q.d}">${q.l}</button>`).join("")}
      </div>
      <div id="asOfOut" aria-live="polite">${asOfResult(a)}</div>
    </div>`;
  }

  function asOfResult(a) {
    const iso = S.asOf;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return `<p class="muted">أدخل تاريخًا صحيحًا.</p>`;
    const r = E.inForceOn(a, D, iso);
    const last = snaps[snaps.length - 1];
    const textBlock = (s, v) => v
      ? (E.isRepealed(v) ? `<p class="muted">المادة ملغاة في هذه النسخة.</p>` : `<div class="law-text boxed" style="margin-top:12px">${esc(v.text)}</div>${srcLine(s, v)}`)
      : `<p class="muted">المادة غير موجودة في ${esc(s.label)}.</p>`;
    if (r.kind === "before-law")
      return verdict("none", "لم يكن القانون نافذًا بعد", `بدأ نفاذ ${esc(D.law.title)} في ${fmtDate(r.lawStart)} (نُشر في الجريدة الرسمية العدد ${esc(D.law.gazette)} بتاريخ ${fmtDate(D.law.published)}).`);
    if (r.kind === "before-data")
      return verdict("none", "قبل أقدم نسخة متوفرة", `كان القانون نافذًا في ${fmtDate(iso)}، لكن أقدم نص لدينا هو ${esc(r.first.label)} (ساري من ${fmtDate(r.first.date)}). صدرت قبل هذا التاريخ ${r.between.length} قوانين معدِّلة، فلا يمكننا عرض النص الساري يومها بثقة.`);
    const after = r.snap.id === last.id && iso > last.date
      ? `<p class="muted small" style="margin:10px 0 0">آخر نسخة في بيانات التجربة سارية من ${fmtDate(last.date)}. لا تغطي البيانات أي تعديل لاحق لهذا التاريخ إن وُجد؛ راجع الجريدة الرسمية.</p>` : "";
    if (r.kind === "certain")
      return verdict("ok", `النص الساري في ${fmtDate(iso)}: ${esc(r.snap.label)}`, `لم يصدر، بحسب سجل التعديلات المتوفر، أي قانون معدِّل بين ${fmtDate(r.snap.date)} وهذا التاريخ.`, after + textBlock(r.snap, r.version));
    const list = `<ul class="am-list">${r.between.map((m) => `<li>${amLine(m)}</li>`).join("")}</ul>`;
    if (r.kind === "likely")
      return verdict("warn", `على الأرجح: ${esc(r.snap.label)}`, `صدرت بين ${fmtDate(r.snap.date)} و${fmtDate(iso)} قوانين معدِّلة، لكن نص هذه المادة متطابق في ${esc(r.snap.label)} و${esc(r.next.label)}، فالأرجح أنه لم يتغيّر.`, list + textBlock(r.snap, r.version));
    return verdict("old", "غير مؤكد", `تغيّر نص هذه المادة بين ${esc(r.snap.label)} و${r.next ? esc(r.next.label) : "النسخة التالية"}، وصدرت قبل ${fmtDate(iso)} قوانين معدِّلة لا نملك نسخها الوسيطة، فلا يمكن الجزم بالنص الساري يومها. آخر نص مؤكد قبل ذلك:`, list + textBlock(r.snap, r.version));
  }

  // ---------- detailed timeline (collapsible on the article page) ----------
  function renderTimeline(a) {
    const first = snaps[0];
    const before = (D.amendments || []).filter((m) => m.date <= first.date);
    const lawStart = D.law.inForce;
    let html = `<div class="tl-item hollow" id="tl-0"><div class="card">
      <div class="tl-head"><span class="tl-when">${fmtDate(lawStart)}</span><span class="tag">${dot("original")}بدء نفاذ القانون</span></div>
      <p class="muted" style="margin:0">صدر ${esc(D.law.title)} في الجريدة الرسمية العدد ${esc(D.law.gazette)} بتاريخ ${fmtDate(D.law.published)}. النص الأصلي لعام 1996 غير متوفر في هذه النسخة التجريبية.</p>
      ${before.length ? `<details class="inline" style="margin-top:10px"><summary>${before.length} قوانين معدِّلة نفذت قبل ${esc(first.label)} وهي مدمجة في نصها</summary><ul class="am-list">${before.map((m) => `<li>${amLine(m)}${m.void ? ` <span class="tag">أُعلن بطلانه</span>` : ""}</li>`).join("")}</ul></details>` : ""}
    </div></div>`;
    const hist = E.history(a, snaps);
    html += hist.map((h, i) => {
      let change = h.change;
      const prev = hist[i - 1];
      if (change === "modified" && E.changeKind(prev.version.text, h.version.text) === "editorial") change = "editorial";
      const collapsed = change === "same" || change === "absent";
      let body = "";
      if (change === "modified" || change === "editorial") body = `<div class="law-text">${diffHtml(prev.version.text, h.version.text)}</div>`;
      else if (change === "original" || change === "added") body = `<div class="law-text">${esc(h.version.text)}</div>`;
      else if (change === "repealed") body = `<p class="muted">أُلغيت المادة.</p>`;
      else if (change === "same") body = `<p class="muted" style="margin:0">لم يتغيّر النص في هذه النسخة.</p>`;
      else body = `<p class="muted">لم تكن المادة موجودة.</p>`;
      const by = i > 0 && change !== "same" && change !== "absent" ? attribution(prev.snapshot, h.snapshot) : "";
      const cls = collapsed ? "collapsed" : change === "modified" || change === "added" || change === "repealed" ? "changed" : "";
      return `<div class="tl-item ${cls}" id="tl-${i + 1}"><div class="card">
        <div class="tl-head"><span class="tl-when">${fmtDate(h.snapshot.date)}</span><span>${esc(h.snapshot.label)}</span>${badge(change)}${verifyBadge(h.version)}</div>
        ${by ? `<p class="by">${change === "editorial" ? "فرق تحريري ظهر في هذه النسخة؛ آخر قانون معدِّل قبلها:" : "تغيّرت"} ${by}</p>` : ""}
        ${body}${srcLine(h.snapshot, h.version)}</div></div>`;
    }).join("");
    return html;
  }

  // =====================================================================
  // عدسة الفرق (#diff/N)
  // =====================================================================
  function renderDiff() {
    const el = $("#view-diff");
    const a = art(S.sel) || art(C.featuredArticle);
    S.sel = String(a.no);
    const st = statusOf(a);
    const f = snap(S.from), t = snap(S.to);
    const va = E.versionAt(a, S.from), vb = E.versionAt(a, S.to);
    const both = va && vb && !E.isRepealed(va) && !E.isRepealed(vb);
    const ai = summaryOf(a);
    const seg = both ? segments(va.text, vb.text) : { add: 0, del: 0, mod: 0 };
    const d = both ? wordDelta(va.text, vb.text) : { ins: 0, del: 0 };
    const banner = !both ? `المادة ${!va ? `غير موجودة في ${esc(f.label)}` : `غير موجودة في ${esc(t.label)}`}.`
      : st === "same" ? "لا يوجد أي فرق في نص المادة بين النسختين."
      : st === "editorial" ? "الفروق إملائية أو في المسافات وعلامات الترقيم فقط (فرق تحريري)."
      : ai ? esc(headline(ai)) : `أُضيفت ${d.ins} كلمة وحُذفت ${d.del} كلمة.`;
    const col = (s, v, side) => `<article class="dcol${side === "new" ? " new" : ""}">
        <header><span>${icon("doc", 18, 1.6)}${esc(C.law.label)} (${esc(s.label)})</span><span class="ypill${side === "new" ? " on" : ""}">نسخة ${esc(s.year)}</span></header>
        <h3>${artParen(a)}</h3>
        <div class="law-text">${v ? (both ? renderOps(ops(va.text, vb.text), side) : esc(v.text)) : `<span class="muted">غير موجودة</span>`}</div>
        ${srcLine(s, v)}</article>`;
    el.innerHTML = `
      ${pageHead(P.diff.title, P.diff.sub)}
      ${searchBar("diffQ", "ابحث عن مادة برقمها أو بكلمة من نصها…")}
      ${resultsStrip("diff")}
      <div class="diff-grid">
        <div class="diff-main">
          <div class="lawbar card"><div class="lawbar-id"><span class="sq">${icon("book", 22, 1.7)}</span><h2>${artParen(a)} — ${esc(C.law.label)}</h2></div>${versionPills(true)}</div>
          <p class="dbanner${st === "modified" ? " hot" : ""}">${icon("info", 20, 1.7)}<span>${banner}</span>${ai && st === "modified" ? aiTag : ""}</p>
          ${S.diffMode === "side" || !both ? `<div class="dcols">${col(f, va, "old")}${col(t, vb, "new")}</div>`
            : `<article class="dcol single"><header><span>${icon("doc", 18, 1.6)}${esc(C.law.label)}: ${esc(f.label)} ← ${esc(t.label)}</span></header><h3>${artParen(a)}</h3><div class="law-text">${diffHtml(va.text, vb.text)}</div>${srcLine(t, vb)}</article>`}
          <div class="dlegend"><span class="f-k">دليل الألوان في المقارنة:</span><span class="lg lg-ins">نص مضاف</span><span class="lg lg-del">نص محذوف</span></div>
        </div>
        <aside class="diff-side card">
          <header class="panel-h">${icon("layers", 22, 1.7)}<div><h2>ملخص الفروق</h2></div></header>
          <ul class="dstats">
            <li><span>${icon("docPlus", 20, 1.6)}إضافات</span><b>${seg.add}</b></li>
            <li><span>${icon("docMinus", 20, 1.6)}حذوفات</span><b>${seg.del}</b></li>
            <li><span>${icon("pen", 20, 1.6)}تعديلات</span><b>${seg.mod}</b></li>
          </ul>
          <p class="muted small" style="margin:6px 0 0">عدد مواضع التغيير في النص: إضافة دون حذف، أو حذف دون إضافة، أو استبدال.</p>
          <header class="panel-h" style="margin-top:18px">${icon("sliders", 22, 1.7)}<div><h2>أدوات المقارنة</h2><p>وضع المقارنة</p></div></header>
          <div class="modes" role="group" aria-label="وضع المقارنة">
            <button data-dm="side" class="${S.diffMode === "side" ? "on" : ""}" aria-pressed="${S.diffMode === "side"}">${icon("book", 22, 1.6)}<span>مقارنة جانبية</span></button>
            <button data-dm="inline" class="${S.diffMode === "inline" ? "on" : ""}" aria-pressed="${S.diffMode === "inline"}">${icon("list", 22, 1.6)}<span>مقارنة مدمجة</span></button>
          </div>
          <button class="qlink" data-go="article:${esc(a.no)}">${icon("book", 22, 1.5)}<span><strong>${F.timeline}</strong></span>${icon("chevron", 16, 2)}</button>
          ${vb && vb.page ? `<a class="qlink" href="${esc(t.file)}#page=${vb.page}" target="_blank" rel="noopener">${icon("external", 22, 1.5)}<span><strong>المصدر الرسمي</strong><small>${esc(t.label)} — ص ${vb.page}</small></span>${icon("chevron", 16, 2)}</a>` : ""}
          <div style="margin-top:14px">${artNav(a, "diff")}</div>
        </aside>
      </div>`;
    bindSearch(el, "diff");
    bindVersions(el);
    bindArtNav(el, a, "diff");
    el.querySelectorAll("[data-dm]").forEach((b) => (b.onclick = () => { S.diffMode = b.dataset.dm; renderDiff(); }));
  }

  // =====================================================================
  // افحص نسختك (#check)
  // =====================================================================
  // A memo often quotes only part of an article. Similarity punishes short
  // excerpts, so for those we also measure containment: the share of the
  // pasted words found, in order, inside a version (derived from the engine's
  // own LCS similarity: L = sim * (n + m) / 2). Deterministic, no AI.
  const nTok = (t) => E.tokenize(t).filter((w) => E.normalizeToken(w)).length;
  function containment(text, vtext) {
    const n = nTok(text), m = nTok(vtext);
    return n ? Math.min(1, (E.similarity(text, vtext) * (n + m)) / (2 * n)) : 0;
  }
  function matchExcerpt(text, artNo) {
    if (nTok(text) < 4) return null;
    let best = null;
    for (const a of D.articles) {
      if (artNo && String(a.no) !== String(artNo)) continue;
      const per = snaps.map((s) => { const v = E.versionAt(a, s.id); return v && !E.isRepealed(v) ? containment(text, v.text) : 0; });
      const top = Math.max(...per);
      if (!best || top > best.top) best = { article: a, per, top };
    }
    return best && best.top >= 0.85 ? best : null;
  }
  function excerptVerdict(x) {
    const latest = snaps[snaps.length - 1];
    const pct = Math.round(x.top * 100);
    const inLatest = x.per[x.per.length - 1] >= 0.85;
    const lastWith = snaps[x.per.map((p) => p >= 0.85).lastIndexOf(true)];
    const t = x.article.title ? ` (${esc(x.article.title)})` : "";
    if (inLatest)
      return verdict("ok", "المقتطف ما زال ساريًا", `النص الملصق جزء من ${artLabel(x.article)}${t}، ويرد كما هو في ${esc(latest.label)} (تطابق ${pct}% من كلماته). تأكد من بقية المادة في ${F.timeline}.`, "", openLink(x.article));
    const cur = E.versionAt(x.article, latest.id);
    const by = attribution(lastWith, latest);
    return verdict("old", "المقتطف من نسخة قديمة",
      `النص الملصق جزء من ${artLabel(x.article)}${t} كما وردت في <strong>${esc(lastWith.label)}</strong> (تطابق ${pct}% من كلماته)، ولم يعد يرد بهذه الصيغة في ${esc(latest.label)}${by ? `؛ عُدّلت ${by}` : ""}.`,
      diffSection(E.versionAt(x.article, lastWith.id).text, cur.text, latest, cur), openLink(x.article));
  }

  function renderCheck(result, input, artNo) {
    const el = $("#view-check");
    let out = "";
    const latest = snaps[snaps.length - 1];
    const excerpt = result && result.score < 0.5 ? matchExcerpt(input, artNo) : null;
    if (result === null) {
      out = verdict("none", "لم نجد تطابقًا", "لم نعثر على مادة مطابقة في قاعدة البيانات.");
    } else if (excerpt) {
      out = excerptVerdict(excerpt);
      result = { article: excerpt.article, score: 1 };
    } else if (result) {
      const r = result, pct = Math.round(r.score * 100);
      const tt = r.article.title ? ` (${esc(r.article.title)})` : "";
      if (r.score < 0.2) {
        out = verdict("none", "لم نجد تطابقًا", `النص الملصق لا يشبه أي مادة من ${esc(D.law.short || D.law.title)} في قاعدة البيانات.`);
      } else if (r.score < 0.5) {
        out = verdict("none", `تطابق ضعيف (${pct}%)`, `أقرب نص هو ${artLabel(r.article)}، لكن التشابه غير كافٍ للحكم. جرّب لصق المادة كاملة.`, "", openLink(r.article));
      } else if (r.repealedNow) {
        out = verdict("gone", "المادة ملغاة", `نصك يطابق ${artLabel(r.article)} كما وردت في ${esc(r.matchedSnapshot.label)} (تطابق ${pct}%)، وهي ملغاة في ${esc(r.latestSnap.label)}.`, "", openLink(r.article));
      } else if (r.upToDate) {
        out = verdict("ok", "نسختك محدّثة", `نصك يطابق ${artLabel(r.article)}${tt} في ${esc(r.latestSnap.label)}، الساري من ${fmtDate(r.latestSnap.date)} (تطابق ${pct}%).`,
          `<p class="muted small" style="margin:10px 0 0">«محدّثة» تعني مطابقة لأحدث نسخة في بيانات التجربة؛ لا تغطي البيانات أي تعديل بعد ${fmtDate(latest.date)}.</p>`, openLink(r.article));
      } else {
        const old = E.versionAt(r.article, r.matchedSnapshot.id);
        const editorial = E.changeKind(old.text, r.current.text) === "editorial";
        const by = attribution(r.matchedSnapshot, r.latestSnap);
        const ai = D.summaries && D.summaries[`${r.article.no}|${r.matchedSnapshot.id}|${r.latestSnap.id}`];
        const sections = diffSection(old.text, r.current.text, r.latestSnap, r.current)
          + (ai && !editorial ? `<div class="v-section">${plainCard(ai)}</div>` : "");
        out = editorial
          ? verdict("edit", "نسختك محدّثة في المضمون", `نصك يطابق ${artLabel(r.article)} كما وردت في ${esc(r.matchedSnapshot.label)} (تطابق ${pct}%). الفروق مع ${esc(r.latestSnap.label)} تحريرية فقط (إملاء أو مسافات).`, sections, openLink(r.article))
          : verdict("old", "نسختك قديمة", `نصك يطابق ${artLabel(r.article)}${tt} كما وردت في <strong>${esc(r.matchedSnapshot.label)}</strong> (تطابق ${pct}%). عُدّلت المادة بعد ذلك${by ? ` ${by}` : ""}.`, sections, openLink(r.article));
      }
    }
    if (result && result.score < 0.2 && !excerpt) {
      out = verdict("none", "لم نجد تطابقًا", `النص الملصق لا يشبه أي مادة من ${esc(D.law.short || D.law.title)} في قاعدة البيانات، ولا يرد كمقتطف من إحدى موادها.`);
    }
    const demo = art(C.demoArticle);
    el.innerHTML = `
      <div class="home">
        ${pageHead(esc(C.home.title), esc(C.home.lead))}
        <div class="card paste">
          <label for="copyIn" class="sec-label">نص المادة</label>
          <textarea id="copyIn" placeholder="الصق نص المادة هنا…">${esc(input || "")}</textarea>
          <div class="paste-bar">
            <button class="btn" id="copyGo">افحص النص</button>
            ${demo ? `<button class="btn secondary" id="demoBtn" title="يملأ نصًا قديمًا لـ${artLabel(demo)} كما ورد في ${esc(snaps[0].label)}">جرّب مثالًا</button>` : ""}
            <span class="spacer"></span>
            <label class="art-no">رقم المادة (اختياري) <input id="copyNo" inputmode="numeric" value="${esc(artNo || "")}" /></label>
            <button class="btn quiet sm" id="clearBtn">مسح</button>
          </div>
        </div>
        <p class="muted small">${esc(D.law.title)} · أحدث نسخة: ${esc(latest.label)} (ساري من ${dt(latest.date)})</p>
        <div id="checkOut" aria-live="polite">${out}</div>
      </div>`;
    const run = () => {
      const txt = $("#copyIn").value, no = $("#copyNo").value.trim();
      if (!txt.trim()) { $("#copyIn").focus(); return; }
      renderCheck(E.matchCopy(txt, D, no || null), txt, no);
      const o = $("#checkOut .verdict"); if (o && o.scrollIntoView) o.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    $("#copyGo").onclick = run;
    $("#copyIn").onkeydown = (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) run(); };
    if (demo) $("#demoBtn").onclick = () => {
      $("#copyIn").value = demo.versions[snaps[0].id].text;
      $("#copyNo").value = "";
      run();
    };
    $("#clearBtn").onclick = () => { renderCheck(undefined, "", ""); $("#copyIn").focus(); };
  }

  // =====================================================================
  // المحفوظات (#saved)
  // =====================================================================
  function renderSaved() {
    const saved = store.get("saved", []).filter((x) => art(x.no));
    const recent = store.get("recent", []).filter((x) => !x.no || art(x.no));
    $("#view-saved").innerHTML = `
      ${pageHead(P.saved.title, P.saved.sub)}
      <div class="panels two">
        <section class="panel"><header class="panel-h">${icon("bookmark", 22, 1.7)}<div><h2>المواد المحفوظة (${saved.length})</h2><p>احفظ أي مادة من زر «حفظ» في صفحتها.</p></div></header>
          <ul class="rows">${saved.length ? saved.map((x) => { const a = art(x.no); return `<li class="row-wrap"><button class="row" data-go="article:${esc(a.no)}">
              <span class="row-ic">${icon("bookmarkFill", 18, 1.6)}</span>
              <span class="row-main"><strong>${artParen(a)} — ${esc(a.title || "")}</strong><small>${badge(statusOf(a))} · حُفظت ${when(x.t)}</small></span>${icon("chevron", 16, 2)}</button>
              <button class="icon-btn" data-unsave="${esc(a.no)}" aria-label="إزالة ${artParen(a)} من المحفوظات">${icon("trash", 18, 1.7)}</button></li>`; }).join("")
            : `<li class="empty">لم تحفظ شيئًا بعد. افتح أي مادة واضغط «حفظ».</li>`}</ul></section>
        <section class="panel"><header class="panel-h">${icon("clock", 22, 1.7)}<div><h2>تابع من حيث توقفت</h2><p>آخر ما تصفحته في سيرة.</p></div></header>
          <ul class="rows">${recentRows(12)}</ul>
          ${recent.length ? `<button class="more" id="clearRecent">مسح سجل التصفح ${icon("trash", 14, 1.8)}</button>` : ""}</section>
      </div>`;
    document.querySelectorAll("[data-unsave]").forEach((b) => (b.onclick = (e) => { e.stopPropagation(); toggleSaved(b.dataset.unsave); renderSaved(); }));
    const cr = $("#clearRecent"); if (cr) cr.onclick = () => { store.set("recent", []); renderSaved(); };
  }

  // =====================================================================
  // عن سيرة / من المصدر (#sources)
  // =====================================================================
  function renderSources() {
    const vers = D.articles.flatMap((a) => Object.values(a.versions));
    const ver = vers.filter((v) => v.verified).length;
    const qTitles = D.articles.filter((a) => a.titleSource === "qistas").length;
    $("#view-sources").innerHTML = `
      ${pageHead(P.sources.title, P.sources.sub)}
      <h2 class="h2">${F.sources}: النسخ المعتمدة</h2>
      <div class="snap-cards">
        ${snaps.map((s) => `<div class="card snap-card">
          <h3 class="h3">${esc(s.label)}</h3>
          <dl>
            <dt>ساري من</dt><dd>${fmtDate(s.date)}</dd>
            <dt>المصدر</dt><dd>${s.source.url ? `<a href="${esc(s.source.url)}" target="_blank" rel="noopener">${esc(s.source.name)}</a>` : esc(s.source.name)}</dd>
            <dt>الملف</dt><dd><a href="${esc(s.file)}" target="_blank" rel="noopener">${esc(s.file)}</a></dd>
          </dl>
          <p class="callout" style="margin:0">${esc(s.note || "")}</p>
        </div>`).join("")}
      </div>

      <h2 class="h2">سجل القوانين المعدِّلة</h2>
      <p class="muted small" style="margin:-6px 0 12px">مصدر السجل: الملحق التشريعي في آخر ملف 2019 (منشورات قسطاس)، مع الإشارة إلى ما تدرجه ويبو. القانون الأصلي: الجريدة الرسمية العدد ${esc(D.law.gazette)}، ص ${esc(D.law.gazettePage)}، نُشر ${fmtDate(D.law.published)}، وساري من ${fmtDate(D.law.inForce)}.</p>
      <div class="card" style="padding:6px 10px"><div class="table-wrap"><table><thead><tr><th>القانون</th><th>ساري من</th><th>الجريدة الرسمية</th><th>المصدر</th></tr></thead><tbody>
        ${(D.amendments || []).map((m) => `<tr><td>${amLink(m) ? `<a href="${esc(amLink(m))}" target="_blank" rel="noopener">${esc(m.title)}</a>` : esc(m.title)}${m.void ? ` <span class="tag">أُعلن بطلانه</span>` : ""}</td><td class="nowrap">${fmtDate(m.date)}</td><td class="nowrap">العدد ${esc(m.gazette)} · ص ${esc(m.gazettePage)}</td><td class="muted small">${m.wipo ? "ويبو + قسطاس" : "قسطاس فقط (مصدر ثانوي)"}</td></tr>`).join("")}
      </tbody></table></div></div>

      <h2 class="h2">كيف تعمل المقارنة؟</h2>
      <div class="prose">
        <p>المقارنة بين النصوص <strong>حتمية ولا تعتمد على الذكاء الاصطناعي</strong>: تُقارن الكلمات بعد توحيد التشكيل والهمزات والتاء المربوطة والألف المقصورة وعلامات الترقيم، فتعطي النتيجة نفسها في كل مرة.</p>
        <p><strong>«فرق تحريري»</strong> قاعدة ثابتة أيضًا: يُصنَّف التغيير تحريريًا فقط إذا كانت كل الفروق مسافات أو علامات ترقيم أو اختلافًا بحرف أو حرفين في الكلمة نفسها، دون أي رقم ودون كلمات مثل «لا» و«غير» و«أو».</p>
        <p><strong>${F.summary}</strong>: يُستخدم الذكاء الاصطناعي فقط لصياغة ملخص مبسّط لأثر التعديل في مواد مختارة، مبني على الفرق المعروض وحده، ويظهر دائمًا بعلامة «يُراجع».</p>
        <p><strong>نسبة التغيير إلى قانون</strong>: عندما يقع قانون معدِّل واحد فقط بين تاريخي نسختين، تُنسب كل تغييرات المادة إليه مع تاريخ نفاذه.</p>
        <p><strong>${P.saved.title}</strong>: تُحفظ في متصفحك فقط، ولا يُرسل أي شيء إلى خادم.</p>
      </div>

      <h2 class="h2">حدود التجربة</h2>
      <div class="prose"><ul>
        <li>نسختان فقط: النص الموحّد الساري من ${fmtDate(snaps[0].date)}، والنص الموحّد الساري من ${fmtDate(snaps[snaps.length - 1].date)}. النص الأصلي لعام 1996 والنسخ الوسيطة غير متوفرة بعد.</li>
        <li>النصوص مستخرجة آليًا من ملفات PDF مع إصلاح أخطاء الاستخراج (ترتيب الكلمات، الأقواس، الكلمات المجزأة)، وكل إصلاح مسجّل في data/extracted/extract-report.json.</li>
        <li>عناوين المواد تحريرية وليست جزءًا من النص القانوني: ${qTitles} عنوانًا من عناوين قسطاس، والباقي صاغه الفريق من نص المادة.</li>
      </ul></div>

      <h2 class="h2">حالة التحقق</h2>
      <div class="card"><div class="stat-line">
        <div><b>${ver}</b><span class="muted">نصًا تمت مراجعته يدويًا</span></div>
        <div><b>${vers.length}</b><span class="muted">نصًا في المجموع (${D.articles.length} مادة × ${snaps.length} نسخة)</span></div>
      </div></div>`;
  }

  function render() {
    const v = S.view;
    if (v === "home") renderHome();
    if (v === "dashboard") renderDashboard();
    if (v === "laws") renderLaws();
    if (v === "overview") renderOverview();
    if (v === "article") renderArticle();
    if (v === "diff") renderDiff();
    if (v === "check" && !$("#copyIn")) renderCheck();
    if (v === "saved") renderSaved();
    if (v === "sources") renderSources();
  }

  initHeader();
  document.body.dataset.view = S.view;
  if (!fromHash()) go("home");
})();
