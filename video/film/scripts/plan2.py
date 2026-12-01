"""Seera film v2 — single source of truth for timing + the full audio mix.

Inputs : public/vo2/raw/take1.wav (one continuous Gemini TTS take), src/words.json (faster-whisper words)
Outputs: public/vo2/vo.wav (gaps inserted, -16 LUFS), public/mix2.wav (music+sfx+vo, mastered),
         src/edit.json (cues, shots, beat grid) read by src/v2/*.tsx
"""
import json, re, subprocess, os
import numpy as np
from scipy.io import wavfile
import scipy.signal as ss

SR = 48000
FPS = 30
VO_START = 0.40            # film time where the take starts
TAKE = "public/vo2/raw/take1.wav"
MUSIC = "public/music/tech-house-vibes-alejandro-magana.mp3"
BPM = 123.046875
PERIOD = 60.0 / BPM
DROP_GUESS = 15.84         # track time where the full groove enters
GAPS = [(8.80, 0.30), (35.98, 0.30), (41.50, 0.45)]   # (raw time inside an existing pause, extra seconds)

def load(path, ch):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", str(ch), "-ar", str(SR), "-"],
                         capture_output=True, check=True).stdout
    a = np.frombuffer(raw, dtype=np.float32).copy()
    return a.reshape(-1, ch) if ch > 1 else a

def silences(path):
    out = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", "silencedetect=noise=-40dB:d=0.12",
                          "-f", "null", "-"], capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r"silence_start: ([0-9.]+)", out)]
    en = [float(x) for x in re.findall(r"silence_end: ([0-9.]+)", out)]
    return list(zip(st, en))

def norm(x):
    x = re.sub(r"[ً-ْـ]", "", x)
    x = re.sub(r"[أإآ]", "ا", x).replace("ى", "ي").replace("ة", "ه")
    return re.sub(r"[^\w]", "", x)

# ---------------------------------------------------------------- words -> film time
words = json.load(open("src/words.json", encoding="utf-8"))
sil = silences(TAKE)
for w in words:   # whisper starts are early across pauses: move onset to the end of a pause inside the word
    for s0, s1 in sil:
        if s0 < w["s"] + 0.9 and s1 > w["s"] and s1 < w["e"] - 0.08:
            w["s"] = max(w["s"], s1)
raw2vo = lambda t: t + sum(d for p, d in GAPS if t >= p)
for w in words:
    w["fs"] = round(raw2vo(w["s"]) + VO_START, 3)
    w["fe"] = round(raw2vo(w["e"]) + VO_START, 3)

cursor = [0]
def cue(*needles, start=False):
    """Next word (in order) matching any needle -> film onset seconds."""
    ns = [norm(n) for n in needles]
    for i in range(cursor[0], len(words)):
        if any(n in norm(words[i]["w"]) for n in ns):
            cursor[0] = i + 1
            return words[i]["fs"], words[i]["fe"]
    raise SystemExit(f"cue not found: {needles}")

C = {}
C["nass"], _ = cue("نص")
C["stamp"], _ = cue("ساري")
C["law"], _ = cue("قانون")
C["n12"], _ = cue("12", "اثن", "عشر")
C["mu3"], _ = cue("قانون")
C["q"], _ = cue("فاي", "اي")
C["today"], C["q_end"] = cue("اليوم")
C["hadhi"], _ = cue("هذه", "هذا")
C["reveal"], _ = cue("سيره")
C["tagline"], _ = cue("لكل")
C["paste"], _ = cue("الصق", "السق", "صق")
C["oldv"], _ = cue("نسخت")
C["amended"], _ = cue("عدلت")
C["law14"], _ = cue("14", "اربع")
C["y2019a"], _ = cue("2019", "الفين")
C["lens"], _ = cue("عدسه")
C["minfine"], _ = cue("الحد")
C["fifty"], _ = cue("50", "خمسين")
C["five"], _ = cue("500", "خمسم")
C["dinar"], _ = cue("دينار")
C["story"], _ = cue("سيره")
C["current"], _ = cue("والنص", "النص")
C["date"], _ = cue("تاريخ")
C["dash"], _ = cue("تعديل")
C["y2019b"], _ = cue("2019", "الفين")
C["n33"], _ = cue("33", "ثلاث")
C["changed"], _ = cue("تغيرت")
C["trust"], _ = cue("مقارنه")
C["noai"], _ = cue("بلا")
C["src"], _ = cue("وكل")
C["srcw"], _ = cue("مصدر")
C["close"], _ = cue("سيره")
C["know"], _ = cue("اعرف")
C["vo_end"] = words[-1]["fe"]
C = {k: round(v, 3) for k, v in C.items()}

# ---------------------------------------------------------------- beat grid (film time)
music = load(MUSIC, 2)
mono = music.mean(1)
b, a = ss.butter(4, 150 / (SR / 2), "low")
lowb = ss.filtfilt(b, a, mono[int(14.8 * SR):int(16.8 * SR)])
env = np.convolve(np.abs(lowb), np.ones(240) / 240, "same")
d_env = np.diff(env)
win0 = int((DROP_GUESS - 0.25 - 14.8) * SR); win1 = int((DROP_GUESS + 0.25 - 14.8) * SR)
DROP = 14.8 + (win0 + int(np.argmax(d_env[win0:win1]))) / SR   # steepest kick attack near the guess
T0 = C["reveal"]                                              # film time of the drop
track_off = DROP - T0                                         # track_time = film_time + track_off
def snap(t, lead=0.07, tol=0.2):
    """Cut time for a cue: a few frames before the word, pulled onto the beat when one is close."""
    target = t - lead
    if target < T0 - 0.01:
        return round(target, 3)
    k = round((target - T0) / PERIOD)
    bt = T0 + k * PERIOD
    return round(bt if abs(bt - target) <= tol else target, 3)

END = round(C["vo_end"] + 3.4, 3)
STOP = round(C["q_end"] + 0.06, 3)                          # music cuts out after «اليوم؟»

# ---------------------------------------------------------------- shot list
S = []
def shot(id_, a_, b_, **kw):
    S.append({"id": id_, "from": round(a_, 3), "to": round(b_, 3), **kw})
shot("hook", 0.0, C["law"] - 0.06)
shot("law", C["law"] - 0.06, C["n12"] - 0.55)
shot("count", C["n12"] - 0.55, C["q"] - 0.06)
shot("question", C["q"] - 0.06, STOP)
shot("dark", STOP, T0)
shot("reveal", T0, snap(C["paste"]))
shot("paste", snap(C["paste"]), snap(C["oldv"]))
shot("verdict", snap(C["oldv"]), snap(C["amended"]))
shot("law14", snap(C["amended"]), snap(C["lens"]))
shot("lens", snap(C["lens"]), snap(C["fifty"]))
shot("fifty", snap(C["fifty"]), snap(C["five"]))
shot("five", snap(C["five"]), snap(C["story"]))
shot("story", snap(C["story"]), snap(C["current"]))
shot("asof", snap(C["current"]), snap(C["dash"]))
shot("tline", snap(C["dash"]), snap(C["n33"]))
shot("n33", snap(C["n33"]), snap(C["changed"]) + 2 * PERIOD)
shot("kpis", snap(C["changed"]) + 2 * PERIOD, snap(C["trust"]))
shot("trust1", snap(C["trust"]), snap(C["noai"]))
shot("trust2", snap(C["noai"]), snap(C["src"]))
shot("source", snap(C["src"]), snap(C["close"]) - 2 * PERIOD)
shot("montage", snap(C["close"]) - 2 * PERIOD, snap(C["close"]))
shot("close", snap(C["close"]), END)

# ---------------------------------------------------------------- VO track
take = load(TAKE, 1)
last = int((words[-1]["e"] + 0.35) * SR)
take = take[:last]
parts, prev = [], 0
for p, d in GAPS:
    i = int(p * SR)
    parts += [take[prev:i], np.zeros(int(d * SR), np.float32)]
    prev = i
parts.append(take[prev:])
vo = np.concatenate(parts)
os.makedirs("public/vo2", exist_ok=True)
wavfile.write("public/vo2/vo_raw.wav", SR, vo.astype(np.float32))
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", "public/vo2/vo_raw.wav", "-af",
                "highpass=f=70,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120:makeup=2,loudnorm=I=-16:TP=-2:LRA=7",
                "-ar", str(SR), "-ac", "1", "public/vo2/vo.wav"], check=True)
vo = load("public/vo2/vo.wav", 1)

N = int(END * SR) + SR
def place(buf, sig, t, gain=1.0):
    i = int(round(t * SR))
    if i >= len(buf): return
    if i < 0: sig, i = sig[-i:], 0
    n = min(len(sig), len(buf) - i)
    buf[i:i + n] += sig[:n] * gain

voL = np.zeros(N, np.float32); place(voL, vo, VO_START)

# ---------------------------------------------------------------- music bed
mus = np.zeros((N, 2), np.float32)
idx = (np.arange(N) / SR + track_off)
valid = (idx >= 0) & (idx * SR < len(music) - 1)
src = np.zeros((N, 2), np.float32)
src[valid] = music[(idx[valid] * SR).astype(int)]
t = np.arange(N) / SR
# pre-drop: low-passed groove opening up 350 Hz -> 2.2 kHz, then a hard stop before «هذه…»
pre = t < STOP
def lp(x, fc):
    bb, aa = ss.butter(2, fc / (SR / 2), "low")
    return ss.lfilter(bb, aa, x, axis=0)
lo, hi = lp(src, 350), lp(src, 2200)
w = np.clip(t / max(STOP, 1e-3), 0, 1)[:, None] ** 1.6
mus[pre] = (lo * (1 - w) + hi * w)[pre] * 1.15
post = t >= T0
mus[post] = src[post]
# tiny fades at stop / drop edges
for edge, sgn in [(STOP, -1), (T0, +1)]:
    i = int(edge * SR); L = int(0.03 * SR)
    ramp = np.linspace(0, 1, L, dtype=np.float32)[:, None]
    if sgn < 0: mus[i - L:i] *= ramp[::-1]
    else: mus[i:i + L] *= ramp
# ducking under the voice
ve = np.abs(voL)
ve = ss.lfilter([1 - np.exp(-1 / (0.025 * SR))], [1, -np.exp(-1 / (0.025 * SR))], ve)   # fast attack-ish smoothing
ve = ss.lfilter([1 - np.exp(-1 / (0.22 * SR))], [1, -np.exp(-1 / (0.22 * SR))], ve)    # release
duck = np.clip((20 * np.log10(ve + 1e-6) + 42) / 14, 0, 1)                               # 0 below -42 dB, 1 above -28 dB
base = np.where(t < STOP, 0.62, 0.50).astype(np.float32)
gain = base * (1 - 0.55 * duck)
# outro: let the music breathe after the last word, then a 2 s fade
fade_out = np.clip((END - 0.15 - t) / 2.0, 0, 1)
fade_in = np.clip(t / 0.25, 0, 1)
mus *= (gain * fade_out * fade_in)[:, None]

# ---------------------------------------------------------------- sfx
def sfx(name):
    return load(f"public/sfx/{name}.wav", 1)
SFX = {k: sfx(k) for k in ["hit", "whoosh", "tick", "riser", "swell", "shimmer", "chime"]}
fx = np.zeros(N, np.float32)
events = []
def ev(name, at, g):
    events.append({"t": round(at, 3), "sfx": name, "gain": g}); place(fx, SFX[name], at, g)
ev("hit", 0.02, 0.35)
ev("hit", C["stamp"] - 0.02, 0.75)
roll0 = C["n12"] - 0.55
for k in range(12):
    ev("tick", roll0 + k * 0.045, 0.30)
ev("hit", C["n12"] + 0.05, 0.45)
ev("whoosh", C["q"] - 0.16, 0.45)
ev("riser", T0 - len(SFX["riser"]) / SR, 0.55)
ev("hit", T0, 0.95)
ev("shimmer", T0 + 0.02, 0.45)
for sid in ["paste", "lens", "story", "tline", "trust1", "close"]:
    s_ = next(x for x in S if x["id"] == sid)
    ev("whoosh", s_["from"] - 0.14, 0.38)
ev("chime", C["oldv"], 0.32)
ev("hit", next(x for x in S if x["id"] == "five")["from"], 0.6)
ev("hit", next(x for x in S if x["id"] == "n33")["from"], 0.6)
ev("swell", next(x for x in S if x["id"] == "n33")["from"] + 0.05, 0.25)
for k in range(2):
    ev("tick", next(x for x in S if x["id"] == "montage")["from"] + k * PERIOD, 0.35)
ev("hit", next(x for x in S if x["id"] == "close")["from"], 0.85)
ev("shimmer", next(x for x in S if x["id"] == "close")["from"] + 0.03, 0.4)

mix = mus + (voL + fx)[:, None]
mix = mix[: int(END * SR)]
wavfile.write("public/mix2_raw.wav", SR, mix.astype(np.float32))
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", "public/mix2_raw.wav", "-af",
                "loudnorm=I=-14:TP=-1.2:LRA=9,alimiter=limit=0.89:level=false", "-ar", str(SR), "public/mix2.wav"], check=True)
os.remove("public/mix2_raw.wav"); os.remove("public/vo2/vo_raw.wav")

edit = {"fps": FPS, "end": END, "frames": int(round(END * FPS)), "voStart": VO_START,
        "beat": {"t0": T0, "period": PERIOD, "drop": round(DROP, 3), "trackOff": round(track_off, 3)},
        "stop": STOP, "cues": C, "shots": S, "sfx": events,
        "words": [{"w": w["w"], "s": w["fs"], "e": w["fe"]} for w in words]}
json.dump(edit, open("src/edit.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("END", END, "drop(track)", round(DROP, 3), "T0", T0)
for s_ in S:
    print(f"{s_['id']:9s} {s_['from']:6.2f} -> {s_['to']:6.2f}  ({s_['to'] - s_['from']:.2f})")
