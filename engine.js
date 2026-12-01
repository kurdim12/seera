// Deterministic comparison engine. No AI here: every result is reproducible
// from the stored texts, which is what makes the diff trustworthy.
(function (root) {
  const TASHKEEL = /[ً-ٰٟۖ-ۭ]/g;
  const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";

  function normalizeToken(t) {
    return t
      .replace(TASHKEEL, "")
      .replace(/ـ/g, "")
      .replace(/[إأآٱ]/g, "ا")
      .replace(/ى/g, "ي")
      .replace(/ة/g, "ه")
      .replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)))
      .replace(/[^\p{L}\p{N}]/gu, "")
      .toLowerCase();
  }

  function tokenize(text) {
    return (text || "").split(/\s+/).filter(Boolean);
  }

  function normTokens(text) {
    return tokenize(text).map(normalizeToken).filter(Boolean);
  }

  function sameText(a, b) {
    return normTokens(a).join(" ") === normTokens(b).join(" ");
  }

  // Word-level LCS diff. Comparison ignores diacritics and punctuation;
  // output keeps the original wording.
  function diffWords(a, b) {
    const A = tokenize(a), B = tokenize(b);
    const nA = A.map(normalizeToken), nB = B.map(normalizeToken);
    const n = A.length, m = B.length;
    const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
    for (let i = n - 1; i >= 0; i--)
      for (let j = m - 1; j >= 0; j--)
        dp[i][j] = nA[i] === nB[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    const ops = [];
    const push = (type, w) => {
      const last = ops[ops.length - 1];
      if (last && last.type === type) last.words.push(w);
      else ops.push({ type, words: [w] });
    };
    let i = 0, j = 0;
    while (i < n && j < m) {
      if (nA[i] === nB[j]) { push("eq", B[j]); i++; j++; }
      else if (dp[i + 1][j] >= dp[i][j + 1]) { push("del", A[i]); i++; }
      else { push("ins", B[j]); j++; }
    }
    while (i < n) push("del", A[i++]);
    while (j < m) push("ins", B[j++]);
    return ops.map((o) => ({ type: o.type, text: o.words.join(" ") }));
  }

  // 0..1 similarity based on LCS of normalized tokens.
  function similarity(a, b) {
    const A = normTokens(a), B = normTokens(b);
    if (!A.length || !B.length) return 0;
    const n = A.length, m = B.length;
    let prev = new Uint16Array(m + 1), cur = new Uint16Array(m + 1);
    for (let i = 1; i <= n; i++) {
      for (let j = 1; j <= m; j++)
        cur[j] = A[i - 1] === B[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1]);
      [prev, cur] = [cur, prev];
    }
    return (2 * prev[m]) / (n + m);
  }

  function diceQuick(a, b) {
    const A = new Set(normTokens(a)), B = new Set(normTokens(b));
    if (!A.size || !B.size) return 0;
    let inter = 0;
    A.forEach((t) => B.has(t) && inter++);
    return (2 * inter) / (A.size + B.size);
  }

  // Version of an article as it stood in a given snapshot (null = did not exist).
  function versionAt(article, snapId) {
    return article.versions[snapId] || null;
  }

  function isRepealed(v) {
    return !!v && v.status === "repealed";
  }

  // Status of one article between two snapshots.
  function articleStatus(article, fromId, toId) {
    const a = versionAt(article, fromId), b = versionAt(article, toId);
    const aLive = a && !isRepealed(a), bLive = b && !isRepealed(b);
    if (!aLive && !bLive) return "absent";
    if (!aLive && bLive) return "added";
    if (aLive && !bLive) return "repealed";
    return sameText(a.text, b.text) ? "same" : "modified";
  }

  // Ordered history of an article across all snapshots, collapsing unchanged runs.
  function history(article, snapshots) {
    const out = [];
    let prev = null;
    for (const s of snapshots) {
      const v = versionAt(article, s.id);
      let change;
      if (!prev) change = v ? (isRepealed(v) ? "repealed" : "original") : "absent";
      else if (!v || isRepealed(v)) change = prev.v && !isRepealed(prev.v) ? "repealed" : "absent";
      else if (!prev.v || isRepealed(prev.v)) change = "added";
      else change = sameText(prev.v.text, v.text) ? "same" : "modified";
      out.push({ snapshot: s, version: v, change });
      prev = { v };
    }
    return out;
  }

  // Find which article/version a pasted text corresponds to.
  function matchCopy(text, law, articleNo) {
    const cands = [];
    for (const art of law.articles) {
      if (articleNo && String(art.no) !== String(articleNo)) continue;
      for (const s of law.snapshots) {
        const v = versionAt(art, s.id);
        if (!v || isRepealed(v)) continue;
        cands.push({ art, snap: s, v, quick: diceQuick(text, v.text) });
      }
    }
    cands.sort((x, y) => y.quick - x.quick);
    const top = cands.slice(0, 12).map((c) => ({ ...c, score: similarity(text, c.v.text) }));
    top.sort((x, y) => y.score - x.score || law.snapshots.indexOf(y.snap) - law.snapshots.indexOf(x.snap));
    if (!top.length) return null;
    const best = top[0];
    // If identical text exists in several snapshots, report the latest one it matches.
    const sameText_ = top.filter((c) => c.art === best.art && Math.abs(c.score - best.score) < 1e-9);
    const latestMatch = sameText_.sort(
      (x, y) => law.snapshots.indexOf(y.snap) - law.snapshots.indexOf(x.snap)
    )[0];
    const latestSnap = law.snapshots[law.snapshots.length - 1];
    const current = versionAt(best.art, latestSnap.id);
    return {
      article: best.art,
      matchedSnapshot: latestMatch.snap,
      score: best.score,
      current,
      latestSnap,
      upToDate: !!current && !isRepealed(current) && sameText(latestMatch.v.text, current.text),
      repealedNow: isRepealed(current) || !current
    };
  }

  // Levenshtein distance between two short normalized words.
  function editDistance(a, b) {
    const m = b.length;
    let prev = Array.from({ length: m + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      for (let j = 1; j <= m; j++)
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[m];
  }

  // Words whose insertion or removal can change the legal meaning. A change
  // touching one of these is never treated as editorial.
  const MEANINGFUL = new Set(["لا", "غير", "الا", "ليس", "عدم", "او", "ولا", "الي", "حتي", "دون", "بدون"]);
  const SAFE_FILLERS = new Set(["و", "في"]);

  // Deterministic classification of a modified article:
  //  "editorial"   - every difference is spacing, punctuation, or a 1-2 letter
  //                  spelling variant of the same word (no digits, no negation);
  //                  typical of two publishers typesetting the same text.
  //  "substantive" - anything else.
  function changeKind(a, b) {
    const ops = diffWords(a, b);
    const segs = [];
    let cur = null;
    for (const o of ops) {
      if (o.type === "eq") { cur = null; continue; }
      if (!cur) { cur = { del: [], ins: [] }; segs.push(cur); }
      cur[o.type].push(o.text);
    }
    for (const s of segs) {
      const d = normTokens(s.del.join(" ")), i = normTokens(s.ins.join(" "));
      if (!d.length && !i.length) continue;                       // punctuation only
      if (d.join("") === i.join("")) continue;                    // spacing only
      const words = d.concat(i);
      if (words.some((w) => /\d/.test(w) || MEANINGFUL.has(w))) return "substantive";
      if (!d.length || !i.length) {                               // pure insertion / deletion
        if (words.every((w) => SAFE_FILLERS.has(w))) continue;
        return "substantive";
      }
      if (d.length !== i.length || d.length > 2) return "substantive";
      for (let k = 0; k < d.length; k++) {
        if (Math.min(d[k].length, i[k].length) < 3 || editDistance(d[k], i[k]) > 2) return "substantive";
      }
    }
    return "editorial";
  }

  function summarizeDiff(ops) {
    const ins = ops.filter((o) => o.type === "ins").map((o) => o.text);
    const del = ops.filter((o) => o.type === "del").map((o) => o.text);
    return { insertedWords: ins.join(" ").split(/\s+/).filter(Boolean).length,
             deletedWords: del.join(" ").split(/\s+/).filter(Boolean).length,
             ins, del };
  }

  // Which snapshot was in force on a given ISO date (YYYY-MM-DD)?
  // Snapshots carry the date from which their text applies; amendments carry
  // their effective date. Returns a verdict object, never guesses:
  //   before-law  - the law was not yet in force
  //   before-data - in force, but earlier than our first snapshot
  //   certain     - no known amendment took effect between snapshot and date
  //   likely      - amendments took effect in between, but this article reads
  //                 the same in the next snapshot
  //   uncertain   - amendments took effect in between and the article changed
  function inForceOn(article, law, isoDate) {
    const snaps = law.snapshots, ams = law.amendments || [];
    const lawStart = law.law && law.law.inForce;
    if (lawStart && isoDate < lawStart) return { kind: "before-law", lawStart };
    let idx = -1;
    snaps.forEach((s, k) => { if (s.date <= isoDate) idx = k; });
    if (idx < 0) {
      const between = ams.filter((m) => m.date && m.date <= isoDate && !m.void);
      return { kind: "before-data", first: snaps[0], between };
    }
    const snap = snaps[idx], next = snaps[idx + 1] || null;
    const version = versionAt(article, snap.id);
    const between = ams.filter((m) => m.date && m.date > snap.date && m.date <= isoDate && !m.void);
    if (!between.length) return { kind: "certain", snap, version, next };
    const nv = next ? versionAt(article, next.id) : null;
    if (version && nv && sameText(version.text, nv.text))
      return { kind: "likely", snap, version, next, between };
    return { kind: "uncertain", snap, version, next, between };
  }

  const Engine = { normalizeToken, tokenize, sameText, diffWords, similarity, versionAt,
                   isRepealed, articleStatus, history, matchCopy, summarizeDiff,
                   changeKind, inForceOn };
  if (typeof module !== "undefined") module.exports = Engine;
  else root.Engine = Engine;
})(typeof window !== "undefined" ? window : globalThis);
