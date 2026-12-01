// One timeline, built from the real voice-over durations (src/vo.json) and
// word timings (src/cues.json, from faster-whisper on the trimmed VO).
import vo from "./vo.json";
import cuesJson from "./cues.json";
import { LINES } from "./script_v1";

export const FPS = 30;
type VoId = keyof typeof vo;

// lead = silence before the line starts in its scene, tail = after it ends.
const PLAN: { id: VoId; lead: number; tail: number }[] = [
  { id: "hook", lead: 1.1, tail: 1.0 },
  { id: "problem", lead: 0.4, tail: 1.0 },
  { id: "reveal", lead: 1.0, tail: 1.1 },
  { id: "check", lead: 0.6, tail: 0.8 },
  { id: "lens", lead: 0.5, tail: 0.8 },
  { id: "story", lead: 0.5, tail: 0.8 },
  { id: "dashboard", lead: 0.5, tail: 0.9 },
  { id: "trust", lead: 0.6, tail: 0.9 },
  { id: "close", lead: 0.9, tail: 4.2 }
];

export type Scene = { id: VoId; from: number; dur: number; voFrom: number; voDur: number; caption: string };
let t = 0;
export const SCENES: Scene[] = PLAN.map((p) => {
  const voDur = (vo as Record<string, number>)[p.id];
  const s: Scene = {
    id: p.id,
    from: Math.round(t * FPS),
    dur: Math.round((p.lead + voDur + p.tail) * FPS),
    voFrom: Math.round(p.lead * FPS),
    voDur: Math.round(voDur * FPS),
    caption: LINES.find((l) => l.id === p.id)?.caption ?? ""
  };
  t += p.lead + voDur + p.tail;
  return s;
});
export const TOTAL_FRAMES = Math.round(t * FPS);
export const scene = (id: VoId) => SCENES.find((s) => s.id === id)!;

// ---- word cues (seconds from the start of the line) ----
type Word = { w: string; s: number; e: number };
const CUES = cuesJson as Record<string, Word[]>;
const norm = (x: string) => x.replace(/[ً-ْـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[^\p{L}\p{N}]/gu, "");
/** Frame (relative to the scene start) where the first word matching any needle begins in that line. */
export function cue(id: VoId, needles: string[], fallbackSec: number, nth = 0): number {
  const sc = scene(id);
  const words = CUES[id] || [];
  const ns = needles.map(norm);
  const hits = words.filter((w) => ns.some((n) => norm(w.w).includes(n)));
  const sec = hits[nth] ? hits[nth].s : fallbackSec;
  return sc.voFrom + Math.round(sec * FPS);
}
