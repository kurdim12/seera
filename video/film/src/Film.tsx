import React from "react";
import {
  AbsoluteFill, Audio, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Easing
} from "remotion";
import { loadFont as loadPlex } from "@remotion/google-fonts/IBMPlexSansArabic";
import { loadFont as loadNaskh } from "@remotion/google-fonts/NotoNaskhArabic";
import { SCENES, TOTAL_FRAMES, FPS, cue, scene } from "./timeline";
import data from "./data.json";
import manifest from "../public/capture/manifest.json";

const { fontFamily: PLEX } = loadPlex("normal", { weights: ["400", "500", "600", "700"], subsets: ["arabic", "latin"] });
const { fontFamily: NASKH } = loadNaskh("normal", { weights: ["400", "600"], subsets: ["arabic"] });

// Brand (brand.css)
const C = {
  ink: "#2B1F16", maroon: "#5A2022", cream: "#F1E8DF", surface: "#FBF6EF", line: "#DDD0BE",
  night: "#1E1D1C", muted: "#6F6052", faint: "#8A7B6C", tint: "#F5ECE1", maroonTint: "#EFE2DA",
  editorial: "#B9A48C", same: "#E3D7C8", ins: "#F3DE8A", delBg: "#E8DDD0"
};
type Box = { x: number; y: number; width: number; height: number; in: string };
const FILES = (manifest as unknown as { files: Record<string, { box?: Box; width: number; height: number }> }).files;
const box = (f: string) => FILES[f].box as Box;
const cap = (f: string) => staticFile(`capture/${f}`);

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.22, 1, 0.36, 1);
const fade = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], { ...clamp, easing: ease });

// ---------------------------------------------------------------- primitives
const Bg: React.FC<{ color: string; children?: React.ReactNode }> = ({ color, children }) => (
  <AbsoluteFill style={{ background: color, direction: "rtl", fontFamily: PLEX }}>{children}</AbsoluteFill>
);

const Chip: React.FC<{ text: string; start?: number; dark?: boolean }> = ({ text, start = 0, dark }) => {
  const f = useCurrentFrame();
  const p = fade(f, start, start + 14);
  return (
    <div style={{
      position: "absolute", top: 34, left: "50%", transform: `translate(-50%, ${(1 - p) * -16}px)`, opacity: p,
      background: dark ? "rgba(251,246,239,.08)" : C.maroon, color: dark ? C.cream : C.surface, border: dark ? `1px solid rgba(251,246,239,.25)` : "none",
      padding: "10px 28px", borderRadius: 999, fontSize: 30, fontWeight: 600, letterSpacing: 0, whiteSpace: "nowrap"
    }}>{text}</div>
  );
};

/** App screenshot in a rounded window. */
const WIN = { x: 230, y: 118, w: 1460 };
const Window: React.FC<{ src: string; start?: number; dimFrom?: number; exitAt?: number }> = ({ src, start = 0, dimFrom, exitAt }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: f - start, fps, config: { damping: 20, stiffness: 90 } });
  const out = exitAt != null ? fade(f, exitAt, exitAt + 10) : 0;
  const dim = dimFrom != null ? fade(f, dimFrom, dimFrom + 14) : 0;
  const h = WIN.w * 1000 / 1600;
  return (
    <div style={{
      position: "absolute", left: WIN.x, top: WIN.y, width: WIN.w, height: h, borderRadius: 22, overflow: "hidden",
      boxShadow: "0 40px 90px rgba(43,31,22,.28), 0 0 0 1px rgba(43,31,22,.08)",
      opacity: p * (1 - out),
      transform: `perspective(2200px) translateY(${(1 - p) * 120}px) rotateX(${(1 - p) * 14}deg) scale(${1 - dim * 0.04})`,
      filter: `blur(${dim * 3}px) brightness(${1 - dim * 0.28})`
    }}>
      <Img src={cap(src)} style={{ width: "100%", height: "100%", display: "block" }} />
    </div>
  );
};

/** Lift an element out of the window to a large, centred card. */
const PopOut: React.FC<{ el: string; start: number; targetW: number; cy?: number; cx?: number; exitAt?: number }> = ({ el, start, targetW, cy = 600, cx = 960, exitAt }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const b = box(el);
  const k = WIN.w / 1600;
  const x0 = WIN.x + b.x * k, y0 = WIN.y + b.y * k, w0 = b.width * k;
  const w1 = targetW, h1 = (w1 * b.height) / b.width, x1 = cx - w1 / 2, y1 = cy - h1 / 2;
  const p = spring({ frame: f - start, fps, config: { damping: 19, stiffness: 110 } });
  const out = exitAt != null ? fade(f, exitAt, exitAt + 10) : 0;
  if (f < start) return null;
  const x = x0 + (x1 - x0) * p, y = y0 + (y1 - y0) * p, w = w0 + (w1 - w0) * p;
  return (
    <div style={{
      position: "absolute", left: x, top: y, width: w, height: (w * b.height) / b.width, borderRadius: 18 * (0.6 + p * 0.4), overflow: "hidden",
      boxShadow: `0 ${30 * p}px ${80 * p}px rgba(43,31,22,${0.35 * p}), 0 0 0 1px rgba(43,31,22,.10)`, opacity: 1 - out
    }}>
      <Img src={cap(el)} style={{ width: "100%", height: "100%", display: "block" }} />
    </div>
  );
};

const Caption: React.FC<{ text: string; from: number; dur: number; dark?: boolean }> = ({ text, from, dur, dark }) => {
  const f = useCurrentFrame();
  const o = Math.min(fade(f, from, from + 8), 1 - fade(f, from + dur - 4, from + dur + 6));
  if (o <= 0) return null;
  return (
    <div style={{ position: "absolute", bottom: 40, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: o, direction: "rtl", fontFamily: PLEX }}>
      <div style={{
        maxWidth: 1500, padding: "12px 30px", borderRadius: 16, fontSize: 32, fontWeight: 500, lineHeight: 1.5, textAlign: "center",
        background: dark ? "rgba(30,29,28,.72)" : "rgba(251,246,239,.92)", color: dark ? C.cream : C.ink,
        border: dark ? "1px solid rgba(251,246,239,.14)" : `1px solid ${C.line}`
      }}>{text}</div>
    </div>
  );
};

const Swash: React.FC<{ w?: number; color?: string; progress?: number }> = ({ w = 160, color = C.maroon, progress = 1 }) => (
  <svg width={w} height={w * 0.18} viewBox="0 0 120 22" style={{ display: "block", clipPath: `inset(0 0 0 ${(1 - progress) * 100}%)` }}>
    <path d="M4 16 C 30 4, 70 2, 116 9 C 84 8, 46 10, 10 19 Z" fill={color} />
  </svg>
);

// ---------------------------------------------------------------- scenes
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const sc = scene("hook");
  const text = data.art53.t2010.split(" ").slice(0, 28).join(" ") + " …";
  const typeStart = 8, typeEnd = sc.voFrom + Math.round(sc.voDur * 0.62);
  const shown = Math.floor(interpolate(f, [typeStart, typeEnd], [0, text.length], clamp));
  const stampAt = cue("hook", ["ساري"], 5.2) - 4;
  const sp = spring({ frame: f - stampAt, fps: FPS, config: { damping: 11, stiffness: 160 } });
  const push = interpolate(f, [0, sc.dur], [1, 1.06]);
  return (
    <Bg color={C.night}>
      <AbsoluteFill style={{ transform: `scale(${push})`, alignItems: "center", justifyContent: "center" }}>
        <div style={{ position: "relative", width: 1180, padding: "54px 64px 60px", background: C.surface, borderRadius: 10, transform: "rotate(-1.6deg)",
          boxShadow: "0 50px 120px rgba(0,0,0,.55)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", color: C.muted, fontSize: 26, borderBottom: `1px solid ${C.line}`, paddingBottom: 18, marginBottom: 26 }}>
            <span style={{ fontWeight: 600, color: C.ink }}>مذكّرة قانونية</span><span>مقتبس من: قانون العمل · المادة (53)</span>
          </div>
          <div style={{ fontFamily: NASKH, fontSize: 40, lineHeight: 1.95, color: C.ink, minHeight: 320 }}>
            {text.slice(0, shown)}<span style={{ opacity: f % 30 < 15 ? 1 : 0, color: C.maroon }}>|</span>
          </div>
          {f >= stampAt && (
            <div style={{ position: "absolute", left: 70, bottom: 70, transform: `rotate(-9deg) scale(${2.2 - 1.2 * sp})`, opacity: Math.min(1, sp * 1.4),
              border: `6px solid ${C.maroon}`, color: C.maroon, borderRadius: 14, padding: "10px 30px", fontSize: 54, fontWeight: 700, background: "rgba(251,246,239,.6)" }}>
              نصّ غير ساري
            </div>
          )}
        </div>
      </AbsoluteFill>
    </Bg>
  );
};

const Problem: React.FC = () => {
  const f = useCurrentFrame();
  const sc = scene("problem");
  const ams = data.amendments as { title: string; number: number; year: number; date: string; void: boolean }[];
  const y0 = 1996, y1 = 2020;
  const xOf = (iso: string) => { const [y, m] = iso.split("-").map(Number); return 1640 - ((y + (m - 1) / 12 - y0) / (y1 - y0)) * 1360; };
  const startDots = cue("problem", ["اثن", "12", "عشر"], 2.6) - 6;
  const per = 6;
  const count = Math.max(0, Math.min(ams.length, Math.floor((f - startDots) / per) + 1));
  const qAt = cue("problem", ["فكيف", "كيف"], 8.0);
  const side: ("up" | "down" | null)[] = [];
  { let lu = -1e9, ld = -1e9;
    ams.forEach((m, i) => {
      const x = xOf(m.date), pref = i % 2 ? "down" : "up", other = pref === "up" ? "down" : "up";
      const ok = (sd: string) => Math.abs(x - (sd === "up" ? lu : ld)) >= 70;
      const sd = ok(pref) ? pref : ok(other) ? other : null;
      if (sd === "up") lu = x; if (sd === "down") ld = x;
      side.push(sd as "up" | "down" | null);
    }); }
  const q = spring({ frame: f - qAt, fps: FPS, config: { damping: 16, stiffness: 120 } });
  return (
    <Bg color={C.night}>
      <div style={{ position: "absolute", top: 150, width: "100%", textAlign: "center", color: C.cream }}>
        <div style={{ fontSize: 230, fontWeight: 700, lineHeight: 1, color: count ? C.cream : "rgba(241,232,223,.25)" }}>{count}</div>
        <div style={{ fontSize: 44, fontWeight: 500, marginTop: 10, opacity: .85 }}>قانونًا معدِّلًا لقانون العمل منذ {data.law.year}</div>
      </div>
      <div style={{ position: "absolute", top: 640, left: 260, width: 1400, height: 2, background: "rgba(241,232,223,.25)" }} />
      {ams.map((m, i) => {
        if (i >= count) return null;
        const p = spring({ frame: f - (startDots + i * per), fps: FPS, config: { damping: 12, stiffness: 200 } });
        const x = xOf(m.date);
        return (
          <div key={i} style={{ position: "absolute", left: x - 11, top: 630, width: 22, height: 22, borderRadius: 11, transform: `scale(${p})`,
            background: m.void ? "transparent" : i === ams.length - 1 ? C.maroon : C.cream, border: m.void ? `3px solid ${C.faint}` : `3px solid ${C.night}`,
            boxShadow: i === ams.length - 1 ? `0 0 0 6px rgba(90,32,34,.45)` : "none" }}>
            {side[i] && <div style={{ position: "absolute", top: side[i] === "down" ? 34 : -48, left: "50%", transform: "translateX(-50%)", color: "rgba(241,232,223,.78)", fontSize: 25, whiteSpace: "nowrap", direction: "ltr" }}>{m.year}</div>}
          </div>
        );
      })}
      <div style={{ position: "absolute", top: 760, width: "100%", textAlign: "center", opacity: q, transform: `translateY(${(1 - q) * 30}px)` }}>
        <span style={{ fontSize: 72, fontWeight: 700, color: C.cream }}>فأيُّ نصٍّ <span style={{ color: "#E7B9A9" }}>بين يديك؟</span></span>
      </div>
    </Bg>
  );
};

const Reveal: React.FC = () => {
  const f = useCurrentFrame();
  const sc = scene("reveal");
  const at = cue("reveal", ["سيره"], 0.96) - 10;
  const p = spring({ frame: f - at, fps: FPS, config: { damping: 15, stiffness: 90 } });
  const tag = fade(f, cue("reveal", ["لكل"], 2.6), cue("reveal", ["لكل"], 2.6) + 16);
  const wipe = interpolate(f, [at - 6, at + 18], [0, 1], { ...clamp, easing: ease });
  return (
    <Bg color={C.cream}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <div style={{ transform: `scale(${0.86 + 0.14 * p})`, clipPath: `inset(0 0 0 ${(1 - wipe) * 100}%)` }}>
          <Img src={staticFile("img/logo-full-clean.png")} style={{ width: 760, display: "block" }} />
        </div>
        <div style={{ marginTop: 34, fontSize: 64, fontWeight: 700, color: C.ink, opacity: tag, transform: `translateY(${(1 - tag) * 24}px)` }}>
          لكلِّ مادّةٍ <span style={{ color: C.maroon }}>سيرة</span>
        </div>
      </AbsoluteFill>
    </Bg>
  );
};

const Check: React.FC = () => {
  const f = useCurrentFrame();
  const sc = scene("check");
  const verdictAt = cue("check", ["قديمه", "قديمة"], 4.6) - 8;
  const lawAt = cue("check", ["بموجب", "القانون"], 6.4);
  const lawP = spring({ frame: f - lawAt, fps: FPS, config: { damping: 16, stiffness: 120 } });
  return (
    <Bg color={C.cream}>
      <Chip text="افحص نسختك" />
      <Sequence from={0} durationInFrames={verdictAt - 4} layout="none"><Window src="check-typed.png" start={2} /></Sequence>
      <Sequence from={verdictAt - 12} layout="none"><Window src="check-verdict.png" start={0} dimFrom={10} /></Sequence>
      <Sequence from={verdictAt} layout="none"><PopOut el="el-verdict.png" start={0} targetW={900} cy={520} /></Sequence>
      {f > lawAt && (
        <div style={{ position: "absolute", top: 868, left: "50%", transform: `translate(-50%, ${(1 - lawP) * 30}px)`, opacity: lawP,
          background: C.maroon, color: C.surface, padding: "14px 34px", borderRadius: 14, fontSize: 36, fontWeight: 600, whiteSpace: "nowrap" }}>
          عُدّلت بموجب القانون رقم 14 لسنة 2019
        </div>
      )}
    </Bg>
  );
};

const Lens: React.FC = () => {
  const f = useCurrentFrame();
  const fiftyAt = cue("lens", ["خمسين", "50"], 5.0) - 4;
  const fiveAt = cue("lens", ["خمسمائ", "خمسمئ", "500"], 7.6, 0) - 2;
  const eqAt = cue("lens", ["التمييز", "تمييز"], 11.0) - 6;
  const numP = spring({ frame: f - fiftyAt, fps: FPS, config: { damping: 16, stiffness: 120 } });
  const fiveP = spring({ frame: f - fiveAt, fps: FPS, config: { damping: 10, stiffness: 170 } });
  const strike = interpolate(f, [fiveAt - 4, fiveAt + 8], [0, 1], clamp);
  const eqP = spring({ frame: f - eqAt, fps: FPS, config: { damping: 16, stiffness: 120 } });
  const showNums = f >= fiftyAt && f < eqAt + 4;
  return (
    <Bg color={C.cream}>
      <Chip text="عدسة الفرق" />
      <Window src="diff-53.png" start={2} dimFrom={22} />
      <PopOut el="el-dcols.png" start={22} targetW={1720} cy={520} exitAt={fiftyAt} />
      {showNums && (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", background: `rgba(241,232,223,${0.96 * numP})` }}>
          <div style={{ fontSize: 40, color: C.muted, fontWeight: 500, opacity: numP, marginBottom: 16 }}>الحدّ الأدنى للغرامة · المادة (53)</div>
          <div style={{ display: "flex", alignItems: "center", gap: 70, direction: "rtl" }}>
            <div style={{ position: "relative", fontSize: 190, fontWeight: 700, color: C.faint, opacity: numP }}>
              50<div style={{ position: "absolute", top: "52%", right: 0, height: 12, width: `${strike * 100}%`, background: C.maroon, borderRadius: 6 }} />
            </div>
            <div style={{ fontSize: 90, color: C.maroon, opacity: fiveP }}>←</div>
            <div style={{ fontSize: 230, fontWeight: 700, color: C.ink, background: C.ins, borderRadius: 24, padding: "0 30px", transform: `scale(${0.6 + 0.4 * fiveP})`, opacity: fiveP }}>500</div>
          </div>
          <div style={{ fontSize: 46, color: C.ink, fontWeight: 600, marginTop: 14, opacity: fiveP }}>دينار · بموجب القانون رقم 14 لسنة 2019</div>
        </AbsoluteFill>
      )}
      {f >= eqAt && (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", background: C.cream }}>
          <div style={{ transform: `scale(${0.9 + 0.1 * eqP})`, opacity: eqP, textAlign: "center" }}>
            <div style={{ display: "inline-block", fontSize: 40, color: C.maroon, background: C.maroonTint, borderRadius: 999, padding: "8px 26px", fontWeight: 600 }}>مضاف في 2019</div>
            <div style={{ fontFamily: NASKH, fontSize: 70, lineHeight: 1.7, marginTop: 28, color: C.ink }}>
              <span style={{ background: C.ins, borderRadius: 12, padding: "0 18px" }}>أو عن أي تمييز بالأجر بين الجنسين</span><br />
              <span style={{ background: C.ins, borderRadius: 12, padding: "0 18px" }}>للعمل ذي القيمة المتساوية</span>
            </div>
          </div>
        </AbsoluteFill>
      )}
    </Bg>
  );
};

const Story: React.FC = () => {
  const f = useCurrentFrame();
  const asofAt = cue("story", ["الساري", "تختار"], 4.6) - 6;
  return (
    <Bg color={C.cream}>
      <Chip text="سيرة المادة" />
      <Sequence from={0} durationInFrames={asofAt + 2} layout="none">
        <Window src="article-53.png" start={2} dimFrom={18} />
        <PopOut el="el-timeline.png" start={18} targetW={1640} cy={540} />
      </Sequence>
      <Sequence from={asofAt - 6} layout="none">
        <Window src="asof-2015.png" start={0} dimFrom={6} />
        <PopOut el="el-asof.png" start={6} targetW={1180} cy={560} />
        <div style={{ position: "absolute", top: 900, left: "50%", transform: "translateX(-50%)", fontSize: 34, fontWeight: 600, color: C.surface,
          background: C.maroon, borderRadius: 14, padding: "10px 28px", opacity: fade(f - (asofAt - 6), 14, 26), whiteSpace: "nowrap" }}>الساري بتاريخ</div>
      </Sequence>
    </Bg>
  );
};

const Dashboard: React.FC = () => {
  const f = useCurrentFrame();
  const sc = scene("dashboard");
  const nAt = cue("dashboard", ["ثلاث", "33"], 3.8) - 8;
  const kpiAt = nAt + 70;
  const whereAt = cue("dashboard", ["تركز", "تركّز", "واين", "وأين"], 9.6) - 8;
  const n = Math.round(interpolate(f, [nAt, nAt + 34], [0, data.counts.modified], { ...clamp, easing: ease }));
  const nP = spring({ frame: f - nAt, fps: FPS, config: { damping: 16, stiffness: 110 } });
  return (
    <Bg color={C.cream}>
      <Chip text="لوحة التحكم" />
      <Sequence from={0} durationInFrames={whereAt} layout="none">
        <Window src="dashboard.png" start={2} dimFrom={nAt - 6} />
        {f >= nAt && f < kpiAt && (
          <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", background: `rgba(241,232,223,${0.94 * nP})` }}>
            <div style={{ fontSize: 280, fontWeight: 700, color: C.maroon, lineHeight: 1, transform: `scale(${0.85 + 0.15 * nP})` }}>{n}</div>
            <div style={{ fontSize: 52, fontWeight: 600, color: C.ink, marginTop: 10 }}>مادة تغيّرت جوهريًا</div>
            <div style={{ fontSize: 36, color: C.muted, marginTop: 8 }}>بين النص الموحّد 2010 والنص الموحّد 2019 · من أصل {data.total} مادة</div>
          </AbsoluteFill>
        )}
        <PopOut el="el-kpis.png" start={kpiAt} targetW={1720} cy={560} />
      </Sequence>
      <Sequence from={whereAt - 8} layout="none">
        <Window src="dashboard-charts.png" start={0} dimFrom={10} />
        <PopOut el="el-tline.png" start={10} targetW={1700} cy={560} />
      </Sequence>
    </Bg>
  );
};

const Trust: React.FC = () => {
  const f = useCurrentFrame();
  const sc = scene("trust");
  const items = [
    { t: "مقارنة حتمية", d: "النتيجة نفسها في كل مرة — بلا ذكاء اصطناعي في تحديد ما تغيّر" },
    { t: "من المصدر", d: "كل نص مربوط بملفه، ورقم صفحته، وتاريخ نفاذه" },
    { t: "بالعربي البسيط · يُراجع", d: "الذكاء الاصطناعي للملخصات فقط، وكل ملخص موسوم «يُراجع»" }
  ];
  const at = [sc.voFrom, cue("trust", ["مربوط", "وكل"], 3.8) - 4, cue("trust", ["ورقم"], 6.6) + 2];
  return (
    <Bg color={C.night}>
      <Chip text="ثقة قبل السرعة" dark />
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 30, flexDirection: "column" }}>
        {items.map((it, i) => {
          const p = spring({ frame: f - at[i], fps: FPS, config: { damping: 18, stiffness: 120 } });
          return (
            <div key={i} style={{ width: 1300, display: "flex", alignItems: "center", gap: 34, padding: "30px 40px", borderRadius: 22,
              background: "rgba(251,246,239,.06)", border: "1px solid rgba(251,246,239,.14)", opacity: p, transform: `translateX(${(1 - p) * -60}px)` }}>
              <div style={{ width: 66, height: 66, borderRadius: 33, background: C.maroon, color: C.surface, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 40, fontWeight: 700, flexShrink: 0 }}>✓</div>
              <div>
                <div style={{ fontSize: 50, fontWeight: 700, color: C.cream }}>{it.t}</div>
                <div style={{ fontSize: 34, color: "rgba(241,232,223,.75)", marginTop: 4 }}>{it.d}</div>
              </div>
            </div>
          );
        })}
      </AbsoluteFill>
    </Bg>
  );
};

const Close: React.FC = () => {
  const f = useCurrentFrame();
  const sc = scene("close");
  const p = spring({ frame: f - 4, fps: FPS, config: { damping: 16, stiffness: 80 } });
  const tag = fade(f, sc.voFrom + 18, sc.voFrom + 36);
  const foot = fade(f, sc.voFrom + sc.voDur, sc.voFrom + sc.voDur + 20);
  const sw = interpolate(f, [sc.voFrom + 10, sc.voFrom + 40], [0, 1], { ...clamp, easing: ease });
  return (
    <Bg color={C.cream}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <Img src={staticFile("img/logo-full-clean.png")} style={{ width: 640, transform: `scale(${0.9 + 0.1 * p})`, opacity: p }} />
        <div style={{ marginTop: 30, fontSize: 58, fontWeight: 700, color: C.ink, opacity: tag }}>اعرف النصّ الساري، وتاريخ كلّ تعديل</div>
        <div style={{ marginTop: 10, opacity: tag }}><Swash w={220} progress={sw} /></div>
      </AbsoluteFill>
      <div style={{ position: "absolute", bottom: 70, width: "100%", textAlign: "center", opacity: foot }}>
        <div style={{ fontSize: 34, fontWeight: 600, color: C.ink }}>فريق VCoders · هاكاثون التشريعات الذكية · مجلس الشباب الأردني</div>
        <div style={{ fontSize: 22, color: C.muted, marginTop: 10 }}>أداة بحثية تجريبية وليست استشارة قانونية · الصوت في هذا الفيديو مولّد بالذكاء الاصطناعي</div>
      </div>
    </Bg>
  );
};

const COMPONENTS: Record<string, React.FC> = { hook: Hook, problem: Problem, reveal: Reveal, check: Check, lens: Lens, story: Story, dashboard: Dashboard, trust: Trust, close: Close };
const DARK = new Set(["hook", "problem", "trust"]);
const NO_CAPTION = new Set(["reveal", "close"]);

// ---------------------------------------------------------------- audio
const XF = 8; // cross-fade frames between scenes
function musicVolume(f: number) {
  let duck = 0;
  for (const s of SCENES) {
    const a = s.from + s.voFrom, b = a + s.voDur;
    duck = Math.max(duck, interpolate(f, [a - 8, a, b, b + 12], [0, 1, 1, 0], clamp));
  }
  const fadeIn = interpolate(f, [0, 20], [0, 1], clamp);
  const fadeOut = interpolate(f, [TOTAL_FRAMES - 75, TOTAL_FRAMES - 2], [1, 0], clamp);
  return (0.42 - 0.3 * duck) * fadeIn * fadeOut;
}
type Sfx = { at: number; file: string; vol: number };
function sfxList(): Sfx[] {
  const L: Sfx[] = [];
  const S = (id: Parameters<typeof scene>[0]) => scene(id).from;
  L.push({ at: S("hook") + cue("hook", ["ساري"], 5.2) - 4, file: "hit.wav", vol: 0.55 });
  const pr = scene("problem");
  const dots = cue("problem", ["اثن", "12", "عشر"], 2.6) - 6;
  for (let i = 0; i < data.amendments.length; i++) L.push({ at: pr.from + dots + i * 6, file: "tick.wav", vol: 0.22 });
  L.push({ at: S("reveal") - 22, file: "riser.wav", vol: 0.35 });
  L.push({ at: S("reveal") + cue("reveal", ["سيره"], 0.96) + 4, file: "hit.wav", vol: 0.5 });
  for (const id of ["check", "lens", "story", "dashboard"] as const) L.push({ at: S(id), file: "whoosh.wav", vol: 0.4 });
  L.push({ at: S("check") + cue("check", ["قديمه", "قديمة"], 4.6) - 6, file: "chime.wav", vol: 0.35 });
  L.push({ at: S("lens") + cue("lens", ["خمسمائ", "خمسمئ", "500"], 7.6) - 2, file: "hit.wav", vol: 0.45 });
  L.push({ at: S("dashboard") + cue("dashboard", ["ثلاث", "33"], 3.8) - 8, file: "swell.wav", vol: 0.3 });
  L.push({ at: S("close") + 2, file: "shimmer.wav", vol: 0.35 });
  return L;
}

export const Film: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: C.night }}>
      {SCENES.map((s, i) => {
        const Comp = COMPONENTS[s.id];
        const inO = i === 0 ? 1 : interpolate(f, [s.from, s.from + XF], [0, 1], clamp);
        return (
          <Sequence key={s.id} from={s.from} durationInFrames={s.dur + (i < SCENES.length - 1 ? XF : 0)}>
            <AbsoluteFill style={{ opacity: inO }}>
              <Comp />
              {!NO_CAPTION.has(s.id) && <Caption text={s.caption} from={s.voFrom} dur={s.voDur} dark={DARK.has(s.id)} />}
            </AbsoluteFill>
          </Sequence>
        );
      })}
      <Audio src={staticFile("music/cat-walk-arulo.mp3")} volume={(fr) => musicVolume(fr)} />
      {SCENES.map((s) => (
        <Sequence key={`vo-${s.id}`} from={s.from + s.voFrom} durationInFrames={s.voDur + 6}>
          <Audio src={staticFile(`vo/${s.id}.wav`)} volume={1} />
        </Sequence>
      ))}
      {sfxList().map((x, i) => (
        <Sequence key={`sfx-${i}`} from={Math.max(0, x.at)} durationInFrames={FPS * 4}>
          <Audio src={staticFile(`sfx/${x.file}`)} volume={x.vol} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
