import React from "react";
import { AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, random, spring, staticFile, useCurrentFrame } from "remotion";
import { loadFont as loadPlex } from "@remotion/google-fonts/IBMPlexSansArabic";
import { loadFont as loadNaskh } from "@remotion/google-fonts/NotoNaskhArabic";
import edit from "../edit.json";
import capJson from "../../public/cap2/manifest.json";
import data from "../data.json";
import statuses from "../statuses.json";

// v2 launch cut: dark, fast, beat-cut. All timing comes from src/edit.json (scripts/plan2.py).
const FPS = 30;
const { fontFamily: PLEX } = loadPlex("normal", { weights: ["400", "500", "600", "700"], subsets: ["arabic", "latin"] });
const { fontFamily: NASKH } = loadNaskh("normal", { weights: ["400", "600", "700"], subsets: ["arabic"] });

const K = {
  bg: "#0C0A09", cream: "#F1E8DF", muted: "rgba(241,232,223,.58)", faint: "rgba(241,232,223,.22)",
  maroon: "#5A2022", accent: "#D0646A", ins: "#F3DE8A", edi: "#B9A48C"
};

type Shot = { id: string; from: number; to: number };
const SHOTS = edit.shots as Shot[];
const CUES = edit.cues as Record<string, number>;
const WORDS = edit.words as { w: string; s: number; e: number }[];
const T0 = edit.beat.t0, PERIOD = edit.beat.period;
const fr = (s: number) => Math.round(s * FPS);
const shotOf = (id: string) => SHOTS.find((s) => s.id === id)!;
const durOf = (id: string) => fr(shotOf(id).to) - fr(shotOf(id).from);
/** frame of a cue (seconds) relative to the start of shot `id` */
const at = (id: string, cue: string, off = 0) => fr(CUES[cue] + off) - fr(shotOf(id).from);
const nrm = (x: string) => x.replace(/[ً-ْـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[^\p{L}\p{N}]/gu, "");
const wordAt = (needle: string, after = 0) => { const n = nrm(needle); const w = WORDS.find((x) => x.s >= after - 0.01 && nrm(x.w).includes(n)); return w ? w.s : after; };
const atSec = (id: string, sec: number) => fr(sec) - fr(shotOf(id).from);

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
const easeInOut = Easing.bezier(0.7, 0, 0.25, 1);
const lin = (f: number, a: number, b: number, v0 = 0, v1 = 1, e: (t: number) => number = easeOut) => interpolate(f, [a, b], [v0, v1], { ...clamp, easing: e });
const spr = (f: number, d = 15, s = 160, m = 1) => spring({ frame: f, fps: FPS, config: { damping: d, stiffness: s, mass: m } });

// ---------------------------------------------------------------- captures
type R = { x: number; y: number; w: number; h: number };
type CapInfo = { w: number; h: number; css: { w: number; h: number }; subs?: Record<string, R> };
const CAP = (capJson as unknown as { files: Record<string, CapInfo> }).files;
const full = (n: string, pad = 0): R => ({ x: -pad, y: -pad, w: CAP[n].css.w + 2 * pad, h: CAP[n].css.h + 2 * pad });
const sub = (n: string, k: string, px = 24, py = 24): R => { const s = CAP[n].subs![k]; return { x: s.x - px, y: s.y - py, w: s.w + 2 * px, h: s.h + 2 * py }; };
const around = (r: R, w: number, h: number): R => ({ x: r.x + r.w / 2 - w / 2, y: r.y + r.h / 2 - h / 2, w, h });
type Key = { f: number; r: R; e?: (t: number) => number };
function rectAt(keys: Key[], f: number): R {
  if (f <= keys[0].f) return keys[0].r;
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1], b = keys[i];
    if (f <= b.f) {
      const t = (b.e || easeInOut)(Math.min(1, Math.max(0, (f - a.f) / Math.max(1, b.f - a.f))));
      // zoom in log space so punch-ins feel even
      const lw = Math.log(a.r.w) + (Math.log(b.r.w) - Math.log(a.r.w)) * t, w = Math.exp(lw);
      const lh = Math.log(a.r.h) + (Math.log(b.r.h) - Math.log(a.r.h)) * t, h = Math.exp(lh);
      const cx = a.r.x + a.r.w / 2 + ((b.r.x + b.r.w / 2) - (a.r.x + a.r.w / 2)) * t;
      const cy = a.r.y + a.r.h / 2 + ((b.r.y + b.r.h / 2) - (a.r.y + a.r.h / 2)) * t;
      return { x: cx - w / 2, y: cy - h / 2, w, h };
    }
  }
  return keys[keys.length - 1].r;
}
type Mark = { r: R; kind: "strike" | "glow" | "ring" | "sweep"; start: number; color?: string };
const BOX: R = { x: 100, y: 130, w: 1720, h: 850 };

const Cam: React.FC<{ name: string; keys: Key[]; box?: R; marks?: Mark[]; radius?: number; float?: boolean; clip?: boolean }> = ({ name, keys, box = BOX, marks = [], radius = 18, float = true, clip = false }) => {
  const f = useCurrentFrame();
  const c = CAP[name];
  const r = rectAt(keys, f), r1 = rectAt(keys, f - 1);
  const sc = (q: R) => Math.min(box.w / q.w, box.h / q.h);
  const s = sc(r), s1 = sc(r1);
  const left = box.x + box.w / 2 - (r.x + r.w / 2) * s, top = box.y + box.h / 2 - (r.y + r.h / 2) * s;
  const left1 = box.x + box.w / 2 - (r1.x + r1.w / 2) * s1, top1 = box.y + box.h / 2 - (r1.y + r1.h / 2) * s1;
  const v = Math.hypot(left - left1, top - top1) + Math.abs(Math.log(s / s1)) * 900;
  const blur = Math.min(7, Math.max(0, v - 16) * 0.05);
  const drift = float ? Math.sin(f / 26) * 4 : 0;
  const inner = (
    <div style={{
      position: "absolute", left, top: top + drift, width: c.css.w * s, height: c.css.h * s, borderRadius: radius * Math.min(s, 2.2),
      overflow: "hidden", boxShadow: "0 60px 140px rgba(0,0,0,.65), 0 0 0 1px rgba(255,255,255,.07)", filter: blur > 0.5 ? `blur(${blur.toFixed(1)}px)` : undefined
    }}>
      <Img src={staticFile(`cap2/${name}.png`)} style={{ width: "100%", height: "100%", display: "block" }} />
      {marks.map((m, i) => {
        const p = lin(f, m.start, m.start + 9);
        const st: React.CSSProperties = { position: "absolute", left: `${(m.r.x / c.css.w) * 100}%`, top: `${(m.r.y / c.css.h) * 100}%`, width: `${(m.r.w / c.css.w) * 100}%`, height: `${(m.r.h / c.css.h) * 100}%` };
        if (f < m.start) return null;
        if (m.kind === "strike") return <div key={i} style={{ ...st, display: "flex", alignItems: "center", justifyContent: "flex-end" }}><div style={{ width: `${p * 100}%`, height: "14%", minHeight: 3, background: m.color || "#C8343B", borderRadius: 4, boxShadow: "0 0 12px rgba(200,52,59,.8)" }} /></div>;
        if (m.kind === "glow") { const pulse = 0.5 + 0.5 * Math.sin((f - m.start) / 4); return <div key={i} style={{ ...st, borderRadius: 6, boxShadow: `0 0 0 ${2 + 3 * p}px rgba(243,222,138,${0.9 * p}), 0 0 ${18 + 14 * pulse}px rgba(243,222,138,${0.8 * p})` }} />; }
        if (m.kind === "ring") { const k = ((f - m.start) % 24) / 24; return <div key={i} style={{ ...st, borderRadius: "50%", border: `3px solid ${m.color || K.accent}`, transform: `scale(${1 + k * 2.2})`, opacity: 1 - k }} />; }
        return <div key={i} style={{ ...st, overflow: "hidden" }}><div style={{ position: "absolute", top: 0, bottom: 0, width: "35%", right: `${-35 + p * 135}%`, background: "linear-gradient(90deg, transparent, rgba(255,255,255,.55), transparent)" }} /></div>;
      })}
    </div>
  );
  if (!clip) return inner;
  return (
    <div style={{ position: "absolute", left: box.x, top: box.y, width: box.w, height: box.h, overflow: "hidden", borderRadius: 26, boxShadow: "0 50px 120px rgba(0,0,0,.6)" }}>
      <div style={{ position: "absolute", left: -box.x, top: -box.y, width: 1920, height: 1080 }}>{inner}</div>
    </div>
  );
};

// ---------------------------------------------------------------- type
const Words: React.FC<{ text: string; start: number; size: number; color?: string; weight?: number; stagger?: number; font?: string; style?: React.CSSProperties; hl?: string[] }> =
  ({ text, start, size, color = K.cream, weight = 700, stagger = 3, font = PLEX, style, hl = [] }) => {
    const f = useCurrentFrame();
    return (
      <div style={{ display: "flex", flexDirection: "row", direction: "rtl", justifyContent: "center", flexWrap: "wrap", columnGap: size * 0.26, ...style }}>
        {text.split(" ").map((w, i) => {
          const p = spr(f - start - i * stagger, 17, 190);
          return (
            <span key={i} style={{ display: "inline-block", overflow: "hidden", padding: `${size * 0.1}px 0 ${size * 0.2}px` }}>
              <span style={{ display: "inline-block", transform: `translateY(${(1 - p) * 115}%)`, fontFamily: font, fontSize: size, fontWeight: weight, color: hl.includes(w) ? K.accent : color, lineHeight: 1.12 }}>{w}</span>
            </span>
          );
        })}
      </div>
    );
  };

const Chip: React.FC<{ text: string; start?: number }> = ({ text, start = 0 }) => {
  const f = useCurrentFrame();
  const p = spr(f - start, 16, 200);
  return (
    <div style={{ position: "absolute", top: 40, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: Math.min(1, p * 1.5), transform: `translateY(${(1 - p) * -30}px)` }}>
      <div style={{ direction: "rtl", fontFamily: PLEX, fontSize: 40, fontWeight: 700, color: K.cream, background: "linear-gradient(180deg,#6A2629,#4A1A1C)", border: "1px solid rgba(208,100,106,.55)", padding: "8px 34px 12px", borderRadius: 999, boxShadow: "0 10px 40px rgba(90,32,34,.6)" }}>{text}</div>
    </div>
  );
};

/** cut-in punch: every shot lands with a short zoom/blur settle */
const Cut: React.FC<{ children: React.ReactNode; amount?: number; from?: "zoom" | "left" | "right" | "up" }> = ({ children, amount = 1, from = "zoom" }) => {
  const f = useCurrentFrame();
  const p = lin(f, 0, 9);
  const dx = from === "left" ? (1 - p) * -260 : from === "right" ? (1 - p) * 260 : 0;
  const dy = from === "up" ? (1 - p) * 160 : 0;
  const scale = from === "zoom" ? 1 + (1 - p) * 0.08 * amount : 1;
  return <AbsoluteFill style={{ transform: `translate(${dx}px,${dy}px) scale(${scale})`, filter: p < 0.98 ? `blur(${((1 - p) * 10 * amount).toFixed(1)}px)` : undefined }}>{children}</AbsoluteFill>;
};

const Flash: React.FC<{ start?: number; len?: number; color?: string }> = ({ start = 0, len = 6, color = "#FFF4EA" }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [start, start + 1, start + len], [0, 0.95, 0], clamp);
  return o > 0 ? <AbsoluteFill style={{ background: color, opacity: o }} /> : null;
};

// ---------------------------------------------------------------- backdrop / grain
const Backdrop: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const post = t >= T0;
  const pulse = post ? Math.exp(-(((t - T0) / PERIOD) % 1) * 5) : 0;
  const x = 50 + 9 * Math.sin(t * 0.33), y = 46 + 7 * Math.cos(t * 0.27);
  const a = post ? 0.34 + 0.1 * pulse : 0.2;
  return (
    <AbsoluteFill style={{ background: K.bg }}>
      <AbsoluteFill style={{ background: `radial-gradient(58% 60% at ${x}% ${y}%, rgba(122,38,42,${a}) 0%, rgba(12,10,9,0) 72%)` }} />
      <AbsoluteFill style={{
        opacity: 0.55, backgroundImage: "linear-gradient(rgba(241,232,223,.035) 1px, transparent 1px), linear-gradient(90deg, rgba(241,232,223,.035) 1px, transparent 1px)",
        backgroundSize: "96px 96px", backgroundPosition: `${(t * 6) % 96}px ${(t * 3) % 96}px`, WebkitMaskImage: "radial-gradient(70% 70% at 50% 50%, #000 30%, transparent 100%)"
      }} />
    </AbsoluteFill>
  );
};
const Grain: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <AbsoluteFill style={{ background: "radial-gradient(80% 80% at 50% 50%, transparent 55%, rgba(0,0,0,.55) 100%)" }} />
      <svg width="1920" height="1080" style={{ position: "absolute", inset: 0, opacity: 0.09, mixBlendMode: "overlay" }}>
        <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={f % 16} stitchTiles="stitch" /><feColorMatrix type="saturate" values="0" /></filter>
        <rect width="100%" height="100%" filter="url(#grain)" />
      </svg>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- shots
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const id = "hook";
  const words = data.art53.t2010.split(" ").slice(0, 13);
  const stamp = at(id, "stamp", -0.04);
  const typed = Math.floor(lin(f, 2, stamp - 4, 0, words.length, (x) => x));
  const sp = spr(f - stamp, 11, 230);
  const shake = f >= stamp ? Math.exp(-(f - stamp) / 5) : 0;
  const sx = (random(`sx${f}`) - 0.5) * 34 * shake, sy = (random(`sy${f}`) - 0.5) * 34 * shake;
  const push = interpolate(f, [0, durOf(id)], [1.0, 1.12]);
  const dead = f >= stamp ? lin(f, stamp, stamp + 8) : 0;
  return (
    <AbsoluteFill style={{ direction: "rtl" }}>
      <AbsoluteFill style={{ transform: `translate(${sx}px,${sy}px) scale(${push}) rotate(${-1.2 + f * 0.012}deg)`, alignItems: "center", justifyContent: "center" }}>
        <div style={{ position: "relative", width: 1500 }}>
          <div style={{ fontFamily: PLEX, fontSize: 34, color: K.muted, marginBottom: 26, letterSpacing: 0 }}>مذكّرة قانونية — تقتبس المادة (53) من قانون العمل</div>
          <div style={{ fontFamily: NASKH, fontSize: 78, lineHeight: 1.75, color: dead ? `rgba(241,232,223,${1 - 0.55 * dead})` : K.cream, fontWeight: 600 }}>
            {words.slice(0, typed).join(" ")}<span style={{ color: K.accent, opacity: f % 20 < 10 ? 1 : 0 }}>|</span>
          </div>
          {f >= stamp && <div style={{ position: "absolute", right: -20, left: -20, top: "56%", height: 12, background: "#C8343B", transformOrigin: "right center", transform: `rotate(-3deg) scaleX(${lin(f, stamp + 2, stamp + 10)})`, boxShadow: "0 0 30px rgba(200,52,59,.8)", borderRadius: 6 }} />}
          {f >= stamp && (
            <div style={{ position: "absolute", left: 60, top: 150, transform: `rotate(-11deg) scale(${2.4 - 1.4 * sp})`, opacity: Math.min(1, sp * 2),
              border: `9px solid ${K.accent}`, color: K.accent, borderRadius: 18, padding: "6px 40px 16px", fontFamily: PLEX, fontSize: 132, fontWeight: 700, background: "rgba(12,10,9,.55)", boxShadow: "0 0 60px rgba(208,100,106,.45)" }}>
              غير ساري
            </div>
          )}
        </div>
      </AbsoluteFill>
      {f >= stamp && <AbsoluteFill style={{ background: "#7A1E22", opacity: interpolate(f, [stamp, stamp + 1, stamp + 7], [0, 0.32, 0], clamp) }} />}
    </AbsoluteFill>
  );
};

const Law: React.FC = () => {
  const id = "law";
  const wahdah = atSec(id, wordAt("وحده", CUES.law)) - 2;
  return (
    <Cut amount={1.4}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", direction: "rtl" }}>
        <Words text="قانون العمل رقم (8) لسنة 1996" start={0} size={46} weight={500} color={K.muted} stagger={1} />
        <Words text="قانونُ العمل" start={1} size={250} stagger={3} />
        <Words text="وحدَه" start={wahdah} size={120} color={K.accent} />
      </AbsoluteFill>
    </Cut>
  );
};

const Count: React.FC = () => {
  const f = useCurrentFrame();
  const id = "count";
  const ams = data.amendments as { title: string; year: number; date: string; void: boolean }[];
  const land = at(id, "n12", 0.05);
  const n = Math.min(12, 1 + Math.floor(f / 1.35));
  const bump = spr(f - land, 9, 240);
  const scale = f >= land ? 1 + 0.18 * (1 - bump) * Math.exp(-(f - land) / 6) + 0 : 1;
  const mu = at(id, "mu3", -0.05);
  const stripAt = mu + 8;
  const y0 = 1996, y1 = 2020;
  return (
    <Cut>
      <AbsoluteFill style={{ direction: "rtl", alignItems: "center" }}>
        {/* rolling ghost ticker of real amending laws */}
        <div style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0, overflow: "hidden", WebkitMaskImage: "linear-gradient(transparent 470px, #000 515px, #000 600px, transparent 640px)" }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: 515 - (n - 1) * 90, textAlign: "center" }}>
            {ams.map((m, i) => <div key={i} style={{ height: 90, fontFamily: PLEX, fontSize: 56, fontWeight: 600, color: i === n - 1 ? (n === 12 ? "rgba(208,100,106,.9)" : "rgba(241,232,223,.45)") : "rgba(241,232,223,.12)" }}>{m.title}</div>)}
          </div>
        </div>
        <div style={{ position: "absolute", top: 90, width: "100%", textAlign: "center", fontFamily: PLEX, fontWeight: 700, fontSize: 400, lineHeight: 1, color: K.cream, fontVariantNumeric: "tabular-nums",
          transform: `scale(${scale})`, textShadow: f >= land ? `0 0 ${60 * Math.exp(-(f - land) / 10) + 20}px rgba(208,100,106,.7)` : "none" }}>{n}</div>
        <div style={{ position: "absolute", top: 625, width: "100%" }}><Words text="قانونًا معدِّلًا" start={mu} size={92} /></div>
        {/* year strip */}
        <div style={{ position: "absolute", top: 860, left: 200, width: 1520, height: 2, background: "rgba(241,232,223,.22)", transformOrigin: "right", transform: `scaleX(${lin(f, stripAt, stripAt + 14)})` }} />
        {ams.map((m, i) => {
          const [yy, mm] = m.date.split("-").map(Number);
          const x = 1720 - ((yy + (mm - 1) / 12 - y0) / (y1 - y0)) * 1520;
          const p = spr(f - stripAt - 6 - i * 1.2, 12, 260);
          return <div key={i} style={{ position: "absolute", top: 851, left: x - 9, width: 18, height: 18, borderRadius: 9, transform: `scale(${p})`, background: i === ams.length - 1 ? K.accent : m.void ? "transparent" : K.cream, border: m.void ? `2px solid ${K.muted}` : "none", boxShadow: i === ams.length - 1 ? "0 0 24px rgba(208,100,106,.9)" : "none" }} />;
        })}
        {[1996, 2001, 2006, 2010, 2019].map((yy) => <div key={yy} style={{ position: "absolute", top: 884, left: 1720 - ((yy - y0) / (y1 - y0)) * 1520 - 50, width: 100, textAlign: "center", fontFamily: PLEX, fontSize: 30, color: K.muted, opacity: lin(f, stripAt + 8, stripAt + 16) }}>{yy}</div>)}
      </AbsoluteFill>
    </Cut>
  );
};

const Question: React.FC = () => {
  const f = useCurrentFrame();
  const id = "question";
  const t2010 = data.art53.t2010.split(" ").slice(0, 11).join(" ") + " …";
  const t2019 = data.art53.t2019.split(" ").slice(0, 11).join(" ") + " …";
  const sari = atSec(id, wordAt("الساري", CUES.q)) - 3;
  const card = (txt: string, label: string, i: number) => {
    const p = spr(f - 2 - i * 3, 14, 150);
    const wob = Math.sin((f + i * 20) / 9) * 2.5;
    const x = (i === 0 ? 300 : -300) * p, rot = (i === 0 ? 7 : -7) * p + wob;
    return (
      <div key={i} style={{ position: "absolute", left: 960 - 380 + x, top: 360, width: 760, padding: "34px 40px", background: "#F7EFE5", borderRadius: 18, transform: `rotate(${rot}deg)`, boxShadow: "0 40px 100px rgba(0,0,0,.6)", opacity: Math.min(1, p * 1.5) }}>
        <div style={{ display: "inline-block", fontFamily: PLEX, fontSize: 30, fontWeight: 700, color: "#F7EFE5", background: K.maroon, borderRadius: 999, padding: "2px 20px 6px", marginBottom: 14 }}>{label}</div>
        <div style={{ fontFamily: NASKH, fontSize: 40, lineHeight: 1.7, color: "#2B1F16" }}>{txt}</div>
      </div>
    );
  };
  return (
    <Cut from="right">
      <AbsoluteFill style={{ direction: "rtl" }}>
        <div style={{ position: "absolute", top: 70, width: "100%" }}><Words text="أيُّ نصٍّ هو الساري؟" start={0} size={120} stagger={sari > 6 ? 4 : 3} hl={["الساري؟"]} /></div>
        {card(t2010, "نص 2010", 0)}
        {card(t2019, "نص 2019", 1)}
        <div style={{ position: "absolute", top: 520, width: "100%", textAlign: "center", fontFamily: PLEX, fontWeight: 700, fontSize: 300, color: K.accent, opacity: lin(f, sari, sari + 6), transform: `scale(${0.6 + 0.4 * spr(f - sari, 10, 200)})`, textShadow: "0 0 60px rgba(208,100,106,.8)" }}>؟</div>
      </AbsoluteFill>
    </Cut>
  );
};

const Dark: React.FC = () => {
  const f = useCurrentFrame();
  const id = "dark";
  const h = at(id, "hadhi", -0.1);
  const w = lin(f, h, durOf(id), 0, 1100, (x) => x * x);
  return (
    <AbsoluteFill style={{ background: "#000", alignItems: "center", justifyContent: "center" }}>
      <div style={{ width: w, height: 3, background: K.cream, borderRadius: 2, boxShadow: `0 0 ${20 + w / 20}px rgba(241,232,223,.9), 0 0 ${60 + w / 8}px rgba(208,100,106,.6)`, opacity: f >= h ? 1 : 0 }} />
    </AbsoluteFill>
  );
};

const Logo: React.FC<{ start?: number; width?: number }> = ({ start = 0, width = 900 }) => {
  const f = useCurrentFrame();
  const p = spr(f - start, 12, 140);
  const t = (fr(shotOf("reveal").from) + f) / FPS;
  const pulse = t >= T0 ? Math.exp(-(((t - T0) / PERIOD) % 1) * 6) : 0;
  return (
    <div style={{ transform: `scale(${(1.35 - 0.35 * p) * (1 + 0.012 * pulse)})`, opacity: Math.min(1, p * 2), filter: `drop-shadow(0 0 ${30 + 30 * pulse}px rgba(208,100,106,.45))` }}>
      <Img src={staticFile("img/logo-full-light.png")} style={{ width, display: "block" }} />
    </div>
  );
};

const Reveal: React.FC = () => {
  const f = useCurrentFrame();
  const id = "reveal";
  const tag = at(id, "tagline", -0.08);
  const rays = f * 0.6;
  return (
    <AbsoluteFill style={{ direction: "rtl" }}>
      <AbsoluteFill style={{ background: `conic-gradient(from ${rays}deg at 50% 42%, rgba(208,100,106,.0), rgba(208,100,106,.16), rgba(208,100,106,0) 20%, rgba(241,232,223,.07) 35%, rgba(208,100,106,0) 50%, rgba(208,100,106,.14) 70%, rgba(208,100,106,0))`, opacity: lin(f, 0, 10) * 0.9, WebkitMaskImage: "radial-gradient(50% 55% at 50% 42%, #000, transparent)" }} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingBottom: 120 }}>
        <Logo />
      </AbsoluteFill>
      <div style={{ position: "absolute", top: 760, width: "100%" }}><Words text="لكلِّ مادّةٍ سيرة" start={tag} size={96} stagger={4} hl={["سيرة"]} /></div>
      <Flash len={7} />
    </AbsoluteFill>
  );
};

const Paste: React.FC = () => {
  const f = useCurrentFrame();
  const id = "paste";
  const n = "el-input";
  const pasteAt = at(id, "paste", 0.15);
  const kp = spr(f - pasteAt + 4, 12, 220);
  return (
    <Cut from="up">
      <Chip text="افحص نسختك" />
      <Cam name={n} keys={[{ f: 0, r: full(n, 12) }, { f: durOf(id), r: full(n, -10) }]} box={{ x: 110, y: 200, w: 1700, h: 760 }}
        marks={[{ r: { x: 20, y: 40, w: CAP[n].css.w - 40, h: CAP[n].css.h * 0.55 }, kind: "sweep", start: pasteAt }]} />
      <div style={{ position: "absolute", left: 150, top: 820, transform: `scale(${kp}) rotate(-4deg)`, opacity: Math.min(1, kp * 2), display: "flex", gap: 14, direction: "ltr" }}>
        {["Ctrl", "V"].map((k) => <div key={k} style={{ fontFamily: PLEX, fontSize: 48, fontWeight: 700, color: "#2B1F16", background: "#F1E8DF", borderRadius: 16, padding: "8px 26px 12px", boxShadow: "0 8px 0 #B9A48C, 0 20px 50px rgba(0,0,0,.5)" }}>{k}</div>)}
      </div>
    </Cut>
  );
};

const Verdict: React.FC = () => {
  const id = "verdict";
  const n = "el-verdict";
  const h = CAP[n].subs!.head;
  const title: R = { x: h.x + h.w - 420, y: h.y - 30, w: 440, h: h.h + 60 };
  return (
    <Cut amount={0.8}>
      <Cam name={n} keys={[{ f: 0, r: full(n, 20) }, { f: 4, r: full(n, 20) }, { f: 15, r: title, e: easeOut }, { f: durOf(id), r: around(title, title.w * 0.92, title.h * 0.92) }]}
        box={{ x: 60, y: 120, w: 1800, h: 840 }}
        marks={[{ r: { x: h.x + h.w - 22, y: h.y + h.h / 2 - 9, w: 18, h: 18 }, kind: "ring", start: 14 }]} />
    </Cut>
  );
};

const Law14: React.FC = () => {
  const f = useCurrentFrame();
  const id = "law14";
  const a = at(id, "amended", -0.06), l = at(id, "law14", -0.12), y = at(id, "y2019a", -0.08);
  const big = spr(f - l, 11, 210);
  const push = interpolate(f, [0, durOf(id)], [1, 1.07]);
  return (
    <Cut>
      <AbsoluteFill style={{ direction: "rtl", alignItems: "center", justifyContent: "center", transform: `scale(${push})` }}>
        <Words text="عُدِّلت المادة" start={a} size={70} weight={500} color={K.muted} />
        <div style={{ display: "flex", alignItems: "center", gap: 40, direction: "rtl" }}>
          <Words text="بالقانون رقم" start={l - 4} size={104} />
          <div style={{ fontFamily: PLEX, fontWeight: 700, fontSize: 300, lineHeight: 1, color: K.accent, transform: `scale(${0.4 + 0.6 * big})`, opacity: Math.min(1, big * 2), textShadow: "0 0 70px rgba(208,100,106,.65)" }}>14</div>
        </div>
        <Words text="لسنة 2019" start={y} size={130} />
        <div style={{ marginTop: 30, opacity: lin(f, y + 14, y + 22), transform: `translateY(${(1 - lin(f, y + 14, y + 22)) * 20}px)`, fontFamily: PLEX, fontSize: 40, color: K.cream, border: "1px solid rgba(241,232,223,.3)", borderRadius: 999, padding: "8px 30px 12px", background: "rgba(241,232,223,.06)" }}>
          الجريدة الرسمية · العدد 5573
        </div>
      </AbsoluteFill>
    </Cut>
  );
};

const LENS = "el-dcols";
const del50 = () => sub(LENS, "del50", 18, 16);
const ins500 = () => sub(LENS, "ins500", 18, 16);
const Lens: React.FC = () => {
  const id = "lens";
  const d = durOf(id);
  const mid = around(del50(), 520, 230);
  return (
    <Cut from="left">
      <Chip text="عدسة الفرق" />
      <Cam name={LENS} keys={[{ f: 0, r: full(LENS, 14) }, { f: Math.round(d * 0.45), r: full(LENS, 10) }, { f: d, r: mid }]} box={{ x: 70, y: 150, w: 1780, h: 830 }} />
    </Cut>
  );
};
const Fifty: React.FC = () => {
  const id = "fifty";
  const mid = around(del50(), 520, 230);
  return (
    <Cam name={LENS} keys={[{ f: 0, r: mid }, { f: 8, r: around(del50(), del50().w * 1.5, del50().h * 2.6), e: easeOut }, { f: durOf(id), r: around(del50(), del50().w * 1.4, del50().h * 2.4) }]}
      box={{ x: 70, y: 120, w: 1780, h: 840 }} marks={[{ r: CAP[LENS].subs!.del50, kind: "strike", start: 6 }]} />
  );
};
const Five: React.FC = () => {
  const f = useCurrentFrame();
  const id = "five";
  const dn = at(id, "dinar", 0.0);
  const target = around(ins500(), ins500().w * 1.45, ins500().h * 2.5);
  const p = spr(f - dn, 10, 220);
  return (
    <AbsoluteFill>
      <Cam name={LENS} keys={[{ f: 0, r: around(del50(), del50().w * 1.4, del50().h * 2.4) }, { f: 7, r: target, e: easeInOut }, { f: dn, r: target }, { f: durOf(id), r: around(ins500(), ins500().w * 2.4, ins500().h * 4) }]}
        box={{ x: 70, y: 120, w: 1780, h: 840 }} marks={[{ r: CAP[LENS].subs!.ins500, kind: "glow", start: 6 }]} />
      {f >= dn && (
        <div style={{ position: "absolute", left: 90, top: 120, transform: `rotate(-8deg) scale(${0.3 + 0.7 * p})`, opacity: Math.min(1, p * 2), width: 300, height: 300, borderRadius: 150, background: "radial-gradient(circle at 35% 30%, #E07A80, #7A2328)", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 30px 80px rgba(0,0,0,.6), 0 0 60px rgba(208,100,106,.6)", direction: "ltr" }}>
          <span style={{ fontFamily: PLEX, fontWeight: 700, fontSize: 130, color: K.cream }}>×10</span>
        </div>
      )}
    </AbsoluteFill>
  );
};

const Story: React.FC = () => {
  const id = "story";
  const n = "el-timeline";
  const c = CAP[n].css;
  return (
    <Cut from="up">
      <Chip text="سيرة المادة" />
      <Cam name={n} keys={[{ f: 0, r: { x: c.w * 0.35, y: -10, w: c.w * 0.68, h: c.h + 20 } }, { f: durOf(id), r: { x: -10, y: -10, w: c.w * 0.7, h: c.h + 20 } }]}
        box={{ x: 60, y: 170, w: 1800, h: 820 }} marks={[{ r: { x: 0, y: 0, w: c.w, h: c.h }, kind: "sweep", start: 6 }]} />
    </Cut>
  );
};

const Asof: React.FC = () => {
  const id = "asof";
  const n = "el-asof";
  const dt = at(id, "date", -0.35);
  const head = sub(n, "head", 30, 40);
  return (
    <Cut from="right">
      <Chip text="الساري بتاريخ" />
      <Cam name={n} keys={[{ f: 0, r: full(n, 16) }, { f: dt, r: full(n, 4) }, { f: dt + 10, r: around(head, head.w * 0.95, head.h * 2.4), e: easeOut }, { f: durOf(id), r: around(head, head.w * 0.9, head.h * 2.2) }]}
        box={{ x: 60, y: 160, w: 1800, h: 820 }} />
    </Cut>
  );
};

const Tline: React.FC = () => {
  const id = "tline";
  const n = "el-tline";
  const c = CAP[n].css;
  return (
    <Cut from="left">
      <Chip text="لوحة التحكم" />
      <Cam name={n} keys={[{ f: 0, r: full(n, 10) }, { f: 8, r: full(n, 10) }, { f: durOf(id), r: { x: -10, y: -10, w: c.w * 0.46, h: c.h + 20 } }]}
        box={{ x: 60, y: 170, w: 1800, h: 820 }} />
    </Cut>
  );
};

const N33: React.FC = () => {
  const f = useCurrentFrame();
  const n = Math.round(lin(f, 0, 16, 0, 33, (x) => x));
  const st = statuses.status as string;
  let mCount = 0;
  const cells = st.split("").map((k, i) => {
    const order = k === "m" ? ++mCount : 0;
    const on = k === "m" ? lin(f, order * 0.5, order * 0.5 + 4) : k === "e" ? lin(f, 22, 30) : 0;
    const col = i % 12, row = Math.floor(i / 12);
    const bg = k === "m" ? `rgba(208,100,106,${0.18 + 0.82 * on})` : k === "e" ? `rgba(185,164,140,${0.14 + 0.5 * on})` : "rgba(241,232,223,.09)";
    return <div key={i} style={{ position: "absolute", right: col * 62, top: row * 62, width: 52, height: 52, borderRadius: 10, background: bg, boxShadow: k === "m" && on > 0.5 ? "0 0 18px rgba(208,100,106,.55)" : "none", transform: `scale(${0.6 + 0.4 * lin(f, i * 0.06, i * 0.06 + 5)})` }} />;
  });
  const land = spr(f - 16, 10, 230);
  return (
    <Cut amount={1.2}>
      <AbsoluteFill style={{ direction: "rtl" }}>
        <div style={{ position: "absolute", right: 150, top: 170, width: 760, textAlign: "right" }}>
          <div style={{ fontFamily: PLEX, fontSize: 44, color: K.muted, fontWeight: 500 }}>تعديل 2019 وحده</div>
          <div style={{ fontFamily: PLEX, fontWeight: 700, fontSize: 380, lineHeight: 1.05, color: K.cream, fontVariantNumeric: "tabular-nums", transform: `scale(${f >= 16 ? 1 + 0.12 * (1 - land) : 1})`, transformOrigin: "right center", textShadow: "0 0 60px rgba(208,100,106,.6)" }}>{n}</div>
          <Words text="مادةً تغيّرت جوهريًا" start={6} size={78} style={{ justifyContent: "flex-start" }} />
          <div style={{ fontFamily: PLEX, fontSize: 34, color: K.muted, marginTop: 18, opacity: lin(f, 24, 32) }}>من أصل 142 مادة · مقارنة النص الموحّد 2010 بالنص الموحّد 2019</div>
        </div>
        <div style={{ position: "absolute", left: 150, top: 200, width: 12 * 62, height: 12 * 62 }}>{cells}</div>
        <div style={{ position: "absolute", left: 150, top: 960, width: 744, display: "flex", gap: 34, justifyContent: "flex-start", fontFamily: PLEX, fontSize: 30, color: K.muted, opacity: lin(f, 26, 34) }}>
          {[["جوهري 33", "rgba(208,100,106,1)"], ["تحريري 19", "rgba(185,164,140,.64)"], ["دون تغيير 90", "rgba(241,232,223,.18)"]].map(([t, c]) => (
            <span key={t} style={{ display: "flex", alignItems: "center", gap: 10 }}><span style={{ width: 22, height: 22, borderRadius: 5, background: c }} />{t}</span>
          ))}
        </div>
      </AbsoluteFill>
    </Cut>
  );
};

const Kpis: React.FC = () => {
  const id = "kpis";
  const n = "el-kpis";
  return (
    <Cut from="up">
      <Cam name={n} keys={[{ f: 0, r: { x: CAP[n].css.w * 0.40, y: -8, w: CAP[n].css.w * 0.61, h: CAP[n].css.h + 16 } }, { f: durOf(id), r: { x: CAP[n].css.w * 0.02, y: -8, w: CAP[n].css.w * 0.61, h: CAP[n].css.h + 16 } }]} box={{ x: 40, y: 250, w: 1840, h: 580 }} />
    </Cut>
  );
};

const TrustCard: React.FC<{ big: string; small: string; icon: React.ReactNode }> = ({ big, small, icon }) => {
  const f = useCurrentFrame();
  return (
    <Cut amount={0.6}>
      <AbsoluteFill style={{ direction: "rtl", alignItems: "center", justifyContent: "center", transform: `scale(${1 + f * 0.0012})` }}>
        <div style={{ opacity: lin(f, 0, 8), transform: `scale(${0.8 + 0.2 * spr(f, 14, 160)})`, marginBottom: 20 }}>{icon}</div>
        <Words text={big} start={2} size={150} stagger={4} />
        <div style={{ height: 12 }} />
        <Words text={small} start={8} size={54} weight={500} color={K.muted} stagger={2} />
      </AbsoluteFill>
    </Cut>
  );
};
const IconCheck = () => <div style={{ width: 130, height: 130, borderRadius: 65, border: `5px solid ${K.accent}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 76, color: K.accent, fontFamily: PLEX, fontWeight: 700, boxShadow: "0 0 40px rgba(208,100,106,.45)" }}>=</div>;
const IconNoAI = () => (
  <div style={{ position: "relative", width: 130, height: 130, borderRadius: 65, border: `5px solid ${K.accent}`, display: "flex", alignItems: "center", justifyContent: "center", direction: "ltr", boxShadow: "0 0 40px rgba(208,100,106,.45)" }}>
    <span style={{ fontFamily: PLEX, fontWeight: 700, fontSize: 56, color: K.cream }}>AI</span>
    <div style={{ position: "absolute", width: 150, height: 6, background: K.accent, transform: "rotate(-40deg)", borderRadius: 3 }} />
  </div>
);

const Source: React.FC = () => {
  const id = "source";
  const n = LENS;
  const c = CAP[n].css;
  const foot: R = { x: 6, y: c.h - 66, w: c.w * 0.5 - 8, h: 62 };
  return (
    <Cut from="up">
      <div style={{ position: "absolute", top: 150, width: "100%" }}><Words text="كل نص من مصدره" start={2} size={120} stagger={3} hl={["مصدره"]} /></div>
      <Cam name={n} keys={[{ f: 0, r: around(foot, foot.w * 1.15, foot.h * 1.6) }, { f: durOf(id), r: around(foot, foot.w * 1.02, foot.h * 1.4) }]}
        box={{ x: 80, y: 470, w: 1760, h: 380 }} clip marks={[{ r: foot, kind: "sweep", start: 10 }]} />
    </Cut>
  );
};

const Montage: React.FC = () => {
  const f = useCurrentFrame();
  const d = durOf("montage");
  const k = Math.min(3, Math.floor(f / (d / 4)));
  const items = [
    <Cam key="a" name="el-verdict" float={false} keys={[{ f: 0, r: (() => { const h = CAP["el-verdict"].subs!.head; return { x: h.x + h.w - 420, y: h.y - 30, w: 440, h: h.h + 60 }; })() }]} box={{ x: 0, y: 0, w: 1920, h: 1080 }} />,
    <Cam key="b" name={LENS} float={false} keys={[{ f: 0, r: around(ins500(), ins500().w * 1.6, ins500().h * 2.6) }]} box={{ x: 0, y: 0, w: 1920, h: 1080 }} />,
    <Cam key="c" name="el-asof" float={false} keys={[{ f: 0, r: around(sub("el-asof", "head", 30, 40), sub("el-asof", "head", 30, 40).w, sub("el-asof", "head", 30, 40).h * 2.2) }]} box={{ x: 0, y: 0, w: 1920, h: 1080 }} />,
    <Cam key="d" name="el-timeline" float={false} keys={[{ f: 0, r: { x: 0, y: 0, w: CAP["el-timeline"].css.w * 0.38, h: CAP["el-timeline"].css.h } }]} box={{ x: 0, y: 0, w: 1920, h: 1080 }} />
  ];
  return <AbsoluteFill style={{ transform: `scale(${1.04 - 0.04 * ((f % (d / 4)) / (d / 4))})` }}>{items[k]}</AbsoluteFill>;
};

const Close: React.FC = () => {
  const f = useCurrentFrame();
  const id = "close";
  const know = at(id, "know", -0.06);
  const credits = know + 44;
  const end = durOf(id);
  const fadeOut = 1 - lin(f, end - 14, end, 0, 1, (x) => x);
  return (
    <AbsoluteFill style={{ direction: "rtl", opacity: fadeOut }}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingBottom: 220 }}><Logo width={760} /></AbsoluteFill>
      <div style={{ position: "absolute", top: 640, width: "100%" }}><Words text="اعرف النصَّ الساري" start={know} size={104} stagger={4} hl={["الساري"]} /></div>
      <div style={{ position: "absolute", bottom: 90, width: "100%", textAlign: "center", opacity: lin(f, credits, credits + 12) }}>
        <div style={{ fontFamily: PLEX, fontSize: 40, fontWeight: 600, color: K.cream }}>فريق VCoders · هاكاثون التشريعات الذكية · مجلس الشباب الأردني</div>
        <div style={{ fontFamily: PLEX, fontSize: 26, color: K.muted, marginTop: 14 }}>أداة بحثية تجريبية وليست استشارة قانونية — راجع الجريدة الرسمية · الصوت في هذا الفيديو مولّد بالذكاء الاصطناعي</div>
      </div>
      <Flash len={7} />
    </AbsoluteFill>
  );
};

const SHOT_C: Record<string, React.FC> = {
  hook: Hook, law: Law, count: Count, question: Question, dark: Dark, reveal: Reveal, paste: Paste, verdict: Verdict, law14: Law14,
  lens: Lens, fifty: Fifty, five: Five, story: Story, asof: Asof, tline: Tline, n33: N33, kpis: Kpis,
  trust1: () => <TrustCard big="مقارنة حتمية" small="النتيجة نفسها في كل مرة" icon={<IconCheck />} />,
  trust2: () => <TrustCard big="بلا ذكاء اصطناعي" small="في تحديد ما تغيّر" icon={<IconNoAI />} />,
  source: Source, montage: Montage, close: Close
};

export const Film2: React.FC = () => (
  <AbsoluteFill style={{ background: K.bg }}>
    <Backdrop />
    {SHOTS.map((s) => {
      const C = SHOT_C[s.id];
      const from = fr(s.from), dur = fr(s.to) - fr(s.from);
      return <Sequence key={s.id} from={from} durationInFrames={dur} name={s.id}><C /></Sequence>;
    })}
    <Grain />
    <Audio src={staticFile("mix2.wav")} />
  </AbsoluteFill>
);
export const FRAMES2 = edit.frames;
