import React from "react";
import { AbsoluteFill, Audio, Easing, Img, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { loadFont as loadPlex } from "@remotion/google-fonts/IBMPlexSansArabic";
import { loadFont as loadNaskh } from "@remotion/google-fonts/NotoNaskhArabic";
import edit from "../edit3.json";
import r2 from "../../public/rec3/s2.json";
import r3 from "../../public/rec3/s3.json";
import r4 from "../../public/rec3/s4.json";
import r5 from "../../public/rec3/s5.json";
import r5p from "../../public/rec3/s5p.json";
import r6 from "../../public/rec3/s6.json";
import r7 from "../../public/rec3/s7.json";
import r7k from "../../public/rec3/s7k.json";
import r8b from "../../public/rec3/s8b.json";
import r8 from "../../public/rec3/s8.json";
import r9 from "../../public/rec3/s9.json";

// Film v3 — video/script-v3.md, scene by scene. Timing: src/edit3.json (scripts/plan3.py).
// Screen recordings: public/rec3/*.mp4 (scripts/rec3.py), 4K captures of the app at 110 % zoom.
const FPS = 30;
const { fontFamily: PLEX } = loadPlex("normal", { weights: ["400", "500", "600", "700"], subsets: ["arabic", "latin"] });
const { fontFamily: NASKH } = loadNaskh("normal", { weights: ["400", "600"], subsets: ["arabic"] });

// brand.css tokens only
const B = { ink: "#2B1F16", maroon: "#5A2022", cream: "#F1E8DF", surface: "#FBF6EF", line: "#DDD0BE", night: "#1E1D1C", muted: "#6F6052", ins: "#F3DE8A" };

type Scene = { id: string; from: number; to: number; vo: number[] };
const SCENES = edit.scenes as Scene[];
const CUE = edit.cues as Record<string, number>;
const SUBS = edit.subs as { s: number; e: number; text: string }[];
const PRE = 1.0;
const sc = (id: string) => SCENES.find((s) => s.id === id)!;
const fr = (s: number) => Math.round(s * FPS);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.45, 0, 0.25, 1);
const lin = (f: number, a: number, b: number, v0 = 0, v1 = 1) => interpolate(f, [a, b], [v0, v1], { ...clamp, easing: ease });

type Rect = { x: number; y: number; w: number; h: number };
type RecJ = { rects: Record<string, Rect & { t: number }>; events: { t: number; e: string }[] };
const REC: Record<string, RecJ> = { s2: r2, s3: r3, s4: r4, s5: r5, s5p: r5p, s6: r6, s7: r7, s7k: r7k, s8b: r8b, s8: r8, s9: r9 } as unknown as Record<string, RecJ>;
const R = (rec: string, k: string): Rect => REC[rec].rects[k];
const union = (...rs: Rect[]): Rect => {
  const x0 = Math.min(...rs.map((r) => r.x)), y0 = Math.min(...rs.map((r) => r.y));
  const x1 = Math.max(...rs.map((r) => r.x + r.w)), y1 = Math.max(...rs.map((r) => r.y + r.h));
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
};

// ---------------------------------------------------------------- camera over a 1920x1080 recording
type Cam = { t: number; cx: number; cy: number; z: number };
/** frame a rect (with padding) — z capped so text stays crisp from the 4K source */
const fit = (r: Rect, pad = 40, zmax = 2.4, zmin = 1): { cx: number; cy: number; z: number } => {
  const z = Math.max(zmin, Math.min(zmax, 1920 / (r.w + 2 * pad), 1080 / (r.h + 2 * pad)));
  return { cx: r.x + r.w / 2, cy: r.y + r.h / 2, z };
};
const at = (t: number, c: { cx: number; cy: number; z: number }, dz = 1): Cam => ({ t, cx: c.cx, cy: c.cy, z: c.z * dz });
function camAt(keys: Cam[], t: number) {
  let k = keys[0];
  if (t > keys[0].t) {
    k = keys[keys.length - 1];
    for (let i = 1; i < keys.length; i++) {
      const a = keys[i - 1], b = keys[i];
      if (t <= b.t) {
        const u = ease(Math.min(1, Math.max(0, (t - a.t) / Math.max(0.001, b.t - a.t))));
        const z = Math.exp(Math.log(a.z) + (Math.log(b.z) - Math.log(a.z)) * u);
        k = { t, cx: a.cx + (b.cx - a.cx) * u, cy: a.cy + (b.cy - a.cy) * u, z };
        break;
      }
    }
  }
  const hw = 960 / k.z, hh = 540 / k.z;
  return { cx: Math.min(1920 - hw, Math.max(hw, k.cx)), cy: Math.min(1080 - hh, Math.max(hh, k.cy)), z: k.z };
}
/** a screen recording, shown from `trim` seconds into the file, framed by camera keys (local seconds) */
const Shot: React.FC<{ rec: string; trim: number; keys: Cam[] }> = ({ rec, trim, keys }) => {
  const f = useCurrentFrame();
  const c = camAt(keys, f / FPS);
  return (
    <AbsoluteFill style={{ background: B.cream, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transformOrigin: "0 0", transform: `translate(${960 - c.cx * c.z}px, ${540 - c.cy * c.z}px) scale(${c.z})` }}>
        <OffthreadVideo src={staticFile(`rec3/${rec}.mp4`)} trimBefore={Math.max(0, Math.round(trim * FPS))} muted style={{ width: 1920, height: 1080 }} />
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- on-screen text + subtitles
/** on-screen text: one line, ink on cream, top right (RTL start) */
const Label: React.FC<{ text: string; from: number; to?: number }> = ({ text, from, to = 1e9 }) => {
  const f = useCurrentFrame();
  const a = fr(from), b = fr(to);
  if (f < a || f > b + 8) return null;
  const o = Math.min(lin(f, a, a + 8), 1 - lin(f, b, b + 8));
  return (
    <div style={{ position: "absolute", top: 54, right: 64, opacity: o, transform: `translateY(${(1 - lin(f, a, a + 10)) * -12}px)`, direction: "rtl" }}>
      <div style={{ fontFamily: PLEX, fontWeight: 700, fontSize: 46, color: B.ink, background: B.cream, padding: "10px 30px 16px", borderRadius: 14, borderRight: `8px solid ${B.maroon}`, boxShadow: "0 10px 30px rgba(43,31,22,.22)", whiteSpace: "nowrap" }}>{text}</div>
    </div>
  );
};
/** burned-in subtitles: exact script text, cream on maroon, one line */
const Subtitles: React.FC<{ sceneFrom: number; sceneTo: number }> = ({ sceneFrom, sceneTo }) => {
  const f = useCurrentFrame();
  const t = sceneFrom + f / FPS;
  const cur = SUBS.find((s) => t >= s.s && t <= s.e && s.s < sceneTo && s.e > sceneFrom);
  if (!cur) return null;
  const a = fr(Math.max(cur.s, sceneFrom) - sceneFrom), b = fr(Math.min(cur.e, sceneTo) - sceneFrom);
  const o = Math.min(lin(f, a, a + 4), 1 - lin(f, b - 4, b));
  const size = cur.text.length > 46 ? 34 : 38;
  return (
    <div style={{ position: "absolute", bottom: 46, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: o, direction: "rtl" }}>
      <div style={{ fontFamily: PLEX, fontWeight: 500, fontSize: size, lineHeight: 1.45, color: B.cream, background: "rgba(90,32,34,.94)", padding: "8px 28px 12px", borderRadius: 12, whiteSpace: "nowrap", maxWidth: 1800 }}>{cur.text}</div>
    </div>
  );
};

// ---------------------------------------------------------------- scenes (t = seconds from scene start)
const rel = (id: string, cue: string) => CUE[cue] - sc(id).from;
const len = (id: string) => sc(id).to - sc(id).from;

const Scene1: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS;
  const line = "…بغرامة لا تقل عن خمسين ديناراً ولا تزيد على مائتي دينار…";
  const shown = Math.floor(interpolate(t, [0.9, 3.4], [0, line.length], clamp));
  const st = rel("s1", "stamp");
  const sp = interpolate(t, [st, st + 0.35], [0, 1], { ...clamp, easing: Easing.bezier(0.2, 0.9, 0.3, 1.15) });
  const paper = lin(f, fr(0.35), fr(0.9));
  const zoom = interpolate(t, [3.6, 6.6], [1, 1.1], { ...clamp, easing: ease });  // slow 110 % on the amounts
  const hl = lin(f, fr(rel("s1", "stamp") - 4.4), fr(rel("s1", "stamp") - 3.8));
  const before = "…بغرامة لا تقل عن ", n1 = "خمسين ديناراً", mid = " ولا تزيد على ", n2 = "مائتي دينار", after = "…";
  const parts = [before, n1, mid, n2, after];
  let left = shown;
  const vis = parts.map((p) => { const s = p.slice(0, Math.max(0, left)); left -= p.length; return s; });
  const mark = (s: string) => <span style={{ background: `linear-gradient(transparent 58%, rgba(243,222,138,${0.95 * hl}) 58%)`, borderRadius: 4 }}>{s}</span>;
  return (
    <AbsoluteFill style={{ background: B.night, alignItems: "center", justifyContent: "center", direction: "rtl" }}>
      <div style={{ transform: `scale(${zoom})`, opacity: paper }}>
        <div style={{ position: "relative", width: 1380, padding: "64px 80px 76px", background: B.surface, borderRadius: 10, transform: `rotate(-1deg) translateY(${(1 - paper) * 30}px)`, boxShadow: "0 40px 90px rgba(0,0,0,.55)" }}>
          <div style={{ fontFamily: NASKH, fontSize: 60, lineHeight: 1.9, color: B.ink, fontWeight: 600, opacity: 1 - 0.35 * sp }}>
            {vis[0]}{mark(vis[1])}{vis[2]}{mark(vis[3])}{vis[4]}
            <span style={{ color: B.maroon, opacity: t < 3.6 && f % 20 < 10 ? 1 : 0 }}>|</span>
          </div>
          {t >= st && (
            <div style={{ position: "absolute", left: 70, bottom: -30, transform: `rotate(-7deg) scale(${1.25 - 0.25 * sp})`, opacity: sp,
              border: `6px solid ${B.maroon}`, color: B.maroon, background: "rgba(251,246,239,.92)", borderRadius: 14, padding: "4px 34px 12px", fontFamily: PLEX, fontWeight: 700, fontSize: 70 }}>
              لم يعد ساريًا
            </div>
          )}
        </div>
      </div>
      <Label text="المادة 53 · قانون العمل" from={0.9} />
    </AbsoluteFill>
  );
};

const Scene2: React.FC = () => {
  const card = R("s2", "card"), tl = R("s2", "tline");
  const c0 = fit(card, 50, 2.2);
  const n12 = rel("s2", "n12");
  return (
    <AbsoluteFill>
      <Shot rec="s2" trim={PRE} keys={[at(0, c0), at(n12, c0), at(n12 + 3, fit(tl, 30, 2.4), 1.0),
        at(len("s2"), { ...fit(tl, 30, 2.4), cx: fit(tl, 30, 2.4).cx - 70 }, 1.07)]} />
      <Label text="12 قانونًا معدِّلًا" from={n12 + 0.4} />
    </AbsoluteFill>
  );
};

const Scene3: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS;
  const h = rel("s3", "hadhi"), tg = rel("s3", "tagline");
  const swap = tg + 1.55;                                  // landing page after the tagline line
  const lp = interpolate(t, [h - 0.1, h + 0.7], [0, 1], { ...clamp, easing: ease });
  const tp = interpolate(t, [tg - 0.1, tg + 0.6], [0, 1], { ...clamp, easing: ease });
  const h1 = R("s3", "h1"), cta = R("s3", "cta");
  const land = fit(union(h1, cta), 60, 1.7, 1.5);
  return (
    <AbsoluteFill style={{ background: B.cream, direction: "rtl" }}>
      {t < swap + 0.4 && (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: 1 - lin(f, fr(swap), fr(swap + 0.4)) }}>
          <div style={{ opacity: lp, transform: `scale(${0.94 + 0.06 * lp})` }}><Img src={staticFile("img/logo-full-clean.png")} style={{ width: 640, display: "block" }} /></div>
          <div style={{ marginTop: 30, fontFamily: PLEX, fontWeight: 700, fontSize: 70, color: B.ink, opacity: tp, transform: `translateY(${(1 - tp) * 14}px)` }}>لكل مادة سيرة</div>
        </AbsoluteFill>
      )}
      {t >= swap && (
        <Sequence from={fr(swap)} layout="none">
          <AbsoluteFill style={{ opacity: lin(f, fr(swap), fr(swap + 0.4)) }}>
            <Shot rec="s3" trim={PRE + swap} keys={[at(0, land), at(len("s3") - swap, land, 1.06)]} />
          </AbsoluteFill>
        </Sequence>
      )}
    </AbsoluteFill>
  );
};

const Scene4: React.FC = () => {
  const ev = Object.fromEntries(REC.s4.events.map((e) => [e.e, e.t - PRE]));
  const land = fit(union(R("s4", "h1"), R("s4", "cta")), 60, 1.7, 1.5);
  const input = fit(union(R("s4", "input"), R("s4", "go")), 70, 1.9);
  const vhead = R("s4", "vhead"), verdict = R("s4", "verdict"), vdiff = R("s4", "vdiff");
  const headArea = { x: verdict.x, y: vhead.y - 20, w: verdict.w, h: 210 };
  const ov = rel("s4", "oldv"), l14 = rel("s4", "law14");
  const keys: Cam[] = [
    at(0, land), at(ev.click_check_nav, land),
    at(ev.click_check_nav + 0.9, input), at(ov - 0.2, input),
    at(ov + 0.7, fit(headArea, 30, 2.2)), at(l14 - 0.3, fit(headArea, 30, 2.2), 1.1),   // slow 110 % on «نسختك قديمة» / «14 لسنة 2019»
    at(len("s4") - 0.2, fit(vdiff, 30, 2.0))                                            // then down to the diff lens
  ];
  return (
    <AbsoluteFill>
      <Shot rec="s4" trim={PRE} keys={keys} />
      <Label text="نسختك قديمة" from={ov} />
    </AbsoluteFill>
  );
};

const Scene5: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS;
  const dc = R("s5", "dcols"), i500 = R("s5", "ins500"), i1000 = R("s5", "ins1000"), iEq = R("s5", "insEq");
  const all = fit(dc, 40, 1.6);
  const near = (r: Rect, w = 820, h = 460) => fit({ x: r.x + r.w / 2 - w / 2, y: r.y + r.h / 2 - h / 2, w, h }, 0, 2.4);
  const n500 = rel("s5", "n500"), n1000 = rel("s5", "n1000"), eq = rel("s5", "equal"), pl = rel("s5", "plain"), rv = rel("s5", "review");
  const keys: Cam[] = [at(0, all), at(n500 - 1.4, all), at(n500 - 0.2, near(i500)), at(n500 + 0.6, near(i500), 1.1), at(n1000 + 0.2, near(i1000), 1.1),
    at(eq - 0.4, near(union(iEq, i1000), 900, 480)), at(pl, near(iEq, 900, 480), 1.1)];
  const plain = R("s5p", "plain"), tag = R("s5p", "tag");
  return (
    <AbsoluteFill>
      {t < pl && <Shot rec="s5" trim={PRE} keys={keys} />}
      {t >= pl && (
        <Sequence from={fr(pl)} layout="none">
          <Shot rec="s5p" trim={PRE} keys={[at(0, fit(plain, 50, 1.9)), at(rv - pl - 0.3, fit(plain, 50, 1.9)), at(rv - pl + 2.5, fit({ x: tag.x - 300, y: tag.y - 120, w: tag.w + 600, h: tag.h + 260 }, 0, 2.4), 1.0)]} />
        </Sequence>
      )}
      <Label text="50–200 ← 500–1000 دينار" from={n500 - 0.2} to={pl - 0.2} />
    </AbsoluteFill>
  );
};

const Scene6: React.FC = () => {
  const tl = R("s6", "tl"), asof = R("s6", "asof"), o15 = R("s6", "out2015"), o00 = R("s6", "out2000"), v00 = R("s6", "v2000");
  const pk = rel("s6", "pick"), ifn = rel("s6", "ifnot"), un = rel("s6", "uncertain");
  const keys: Cam[] = [at(0, fit(tl, 50, 1.9)), at(pk - 1.6, fit(tl, 50, 1.9), 1.06), at(pk - 0.45, fit(asof, 40, 1.9)),
    at(pk + 1.0, fit(union(asof, o15), 30, 1.9)), at(ifn + 0.4, fit(union(asof, o00), 30, 1.9)),
    at(un + 0.2, fit({ x: v00.x - 20, y: v00.y - 30, w: o00.w, h: 200 }, 20, 2.3)), at(len("s6"), fit({ x: v00.x - 20, y: v00.y - 30, w: o00.w, h: 200 }, 20, 2.3), 1.1)];
  return (
    <AbsoluteFill>
      <Shot rec="s6" trim={PRE} keys={keys} />
      <Label text="الساري بتاريخ" from={pk} />
    </AbsoluteFill>
  );
};

const Scene7: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS;
  const map = R("s7", "map"), grid = R("s7", "grid");
  const n33 = rel("s7", "n33"), n19 = rel("s7", "n19"), n142 = rel("s7", "n142");
  const k33 = R("s7k", "k33"), k19 = R("s7k", "k19"), k90 = R("s7k", "k90");
  const row = fit(union(k33, k19, k90), 50, 2.2);
  const label = t >= n19 ? "142 مادة · 33 جوهري · 19 تحريري" : t >= n33 ? "142 مادة · 33 جوهري" : "142 مادة";
  return (
    <AbsoluteFill>
      {t < n33 && <Shot rec="s7" trim={PRE} keys={[at(0, fit(map, 40, 1.9)), at(n33, fit(grid, 30, 2.1), 1.1)]} />}
      {t >= n33 && (
        <Sequence from={fr(n33)} layout="none">
          <Shot rec="s7k" trim={PRE} keys={[at(0, fit(k33, 120, 2.4)), at(n19 - n33 - 0.5, fit(k33, 120, 2.4), 1.1), at(n19 - n33 + 0.3, fit(union(k33, k19), 80, 2.4)), at(len("s7") - n33, row)]} />
        </Sequence>
      )}
      <Label text={label} from={n142} />
    </AbsoluteFill>
  );
};

const Scene8: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS;
  const how = R("s8b", "how");
  const howArea = fit({ x: how.x + how.w - 1100, y: how.y - 120, w: 1100, h: 600 }, 30, 1.9);
  const src = rel("s8", "source"), pg = rel("s8", "pagen");
  const s = R("s8", "src");
  const srcFit = fit(s, 60, 2.4);
  return (
    <AbsoluteFill>
      {t < src && <Shot rec="s8b" trim={PRE} keys={[at(0, howArea), at(src, howArea, 1.08)]} />}
      {t >= src && (
        <Sequence from={fr(src)} layout="none">
          <Shot rec="s8" trim={PRE} keys={[at(0, srcFit), at(pg - src, srcFit, 1.05), at(len("s8") - src, srcFit, 1.1)]} />
        </Sequence>
      )}
      <Label text={t >= src ? "كل نص بمصدره" : "مقارنة حتمية"} from={0.5} />
    </AbsoluteFill>
  );
};

const Scene9: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS;
  const fin = rel("s9", "final"), tag = rel("s9", "final_tag");
  const area = fit(union(R("s9", "labor"), R("s9", "soon"), R("s9", "list")), 60, 1.9);
  const lp = interpolate(t, [fin - 0.05, fin + 0.7], [0, 1], { ...clamp, easing: ease });
  const team = tag + 1.0;
  const out = 1 - lin(f, fr(len("s9") - 0.5), fr(len("s9")));
  return (
    <AbsoluteFill style={{ background: B.cream }}>
      {t < fin + 0.4 && <Shot rec="s9" trim={PRE} keys={[at(0, area), at(fin, area, 1.08)]} />}
      {t >= fin - 0.05 && (
        <AbsoluteFill style={{ background: B.cream, opacity: lp * out, alignItems: "center", justifyContent: "center", direction: "rtl" }}>
          <Img src={staticFile("img/logo-full-clean.png")} style={{ width: 600, transform: `scale(${0.95 + 0.05 * lp})` }} />
          <div style={{ marginTop: 34, height: 70, fontFamily: PLEX, fontWeight: 700, fontSize: 58, color: B.ink }}>
            {t < team ? "سيرة · لكل مادة سيرة" : "فريق VCoders · هاكاثون التشريعات الذكية"}
          </div>
          <div style={{ position: "absolute", bottom: 150, fontFamily: PLEX, fontSize: 24, color: B.muted }}>أداة بحثية وليست استشارة قانونية · الصوت في هذا الفيديو مولّد بالذكاء الاصطناعي</div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

const SCENE_C: Record<string, React.FC> = { s1: Scene1, s2: Scene2, s3: Scene3, s4: Scene4, s5: Scene5, s6: Scene6, s7: Scene7, s8: Scene8, s9: Scene9 };

export const Film3: React.FC<{ cut: "full" | "short" }> = ({ cut }) => {
  const windows: { id: string; from: number; to: number }[] = cut === "full"
    ? SCENES.map((s) => ({ id: s.id, from: s.from, to: s.to }))
    : edit.short.scenes.map((id, i) => ({ id, from: edit.short.windows[i][0], to: edit.short.windows[i][1] }));
  let acc = 0;
  return (
    <AbsoluteFill style={{ background: B.night }}>
      {windows.map((w) => {
        const C = SCENE_C[w.id];
        const d = fr(w.to) - fr(w.from);
        const start = acc; acc += d;
        return (
          <Sequence key={w.id} from={start} durationInFrames={d} name={w.id}>
            <C />
            <Subtitles sceneFrom={w.from} sceneTo={w.to} />
          </Sequence>
        );
      })}
      <Audio src={staticFile(cut === "full" ? "mix3_full.wav" : "mix3_short.wav")} />
    </AbsoluteFill>
  );
};
export const FRAMES3 = { full: edit.full.frames, short: edit.short.frames };
