"""Calm piano + soft strings bed for film v3, synthesised in code (no samples, owned outright).

python scripts/music3.py <seconds> <out.wav> [bloom_at_seconds]
D major, 70 BPM, I–vi–IV–V with a gentle swell ("bloom") at the brand reveal and a resolved ending.
"""
import sys
import numpy as np
from scipy.io import wavfile
import scipy.signal as ss

SR = 48000
DUR = float(sys.argv[1]) if len(sys.argv) > 1 else 120.0
OUT = sys.argv[2] if len(sys.argv) > 2 else "public/music3.wav"
BLOOM = float(sys.argv[3]) if len(sys.argv) > 3 else 30.0
BPM = 70.0
BEAT = 60.0 / BPM
BAR = 4 * BEAT
rng = np.random.default_rng(7)

def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
N = int((DUR + 4) * SR)
L = np.zeros(N, np.float32); R = np.zeros(N, np.float32)

def add(sig, t, pan=0.0, g=1.0):
    i = int(t * SR)
    if i >= N: return
    n = min(len(sig), N - i)
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    L[i:i + n] += sig[:n] * g * l; R[i:i + n] += sig[:n] * g * r

def piano(m, vel=0.5, length=3.2):
    f = hz(m); t = np.arange(int(length * SR)) / SR
    s = np.zeros_like(t)
    for k, amp in [(1, 1.0), (2, 0.42), (3, 0.18), (4, 0.09), (5, 0.04)]:
        fk = f * k * (1 + 0.0004 * k * k)
        s += amp * np.sin(2 * np.pi * fk * t) * np.exp(-t * (1.1 + 0.9 * k) * (f / 400) ** 0.3)
    atk = np.clip(t / 0.006, 0, 1)
    rel = np.clip((length - t) / 0.4, 0, 1)
    return (s * atk * rel * vel * 0.22).astype(np.float32)

def pad(ms, length, vel=0.12):
    t = np.arange(int(length * SR)) / SR
    s = np.zeros_like(t)
    for m in ms:
        for det in (-0.06, 0.06):
            f = hz(m) * 2 ** (det / 12)
            ph = 2 * np.pi * f * t + 0.003 * np.sin(2 * np.pi * 5.2 * t)
            saw = 2 * ((ph / (2 * np.pi)) % 1.0) - 1
            s += saw
    b, a = ss.butter(2, 1100 / (SR / 2), "low")
    s = ss.lfilter(b, a, s)
    env = np.clip(t / 1.6, 0, 1) * np.clip((length - t) / 1.4, 0, 1)
    return (s * env * vel / len(ms)).astype(np.float32)

def bass(m, length):
    t = np.arange(int(length * SR)) / SR
    f = hz(m)
    s = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(4 * np.pi * f * t)
    env = np.clip(t / 0.04, 0, 1) * np.exp(-t * 0.7) * np.clip((length - t) / 0.3, 0, 1)
    return (s * env * 0.16).astype(np.float32)

# D – Bm – G – A ; occasional Em for colour
PROG = [("D", [50, 57, 62, 66, 69]), ("Bm", [47, 54, 59, 62, 66]), ("G", [43, 55, 59, 62, 67]), ("A", [45, 52, 57, 61, 64])]
ALT = [("D", [50, 57, 62, 66, 69]), ("Bm", [47, 54, 59, 62, 66]), ("Em", [40, 52, 55, 59, 64]), ("A", [45, 52, 57, 61, 64])]
bars = int(DUR / BAR) + 1
for b in range(bars):
    t0 = b * BAR
    name, notes = (ALT if (b // 4) % 3 == 2 else PROG)[b % 4]
    last = t0 + BAR > DUR - 0.5
    if last:
        name, notes = "D", [50, 57, 62, 66, 69]
    add(bass(notes[0] - 12, BAR + 0.5), t0, 0.0, 1.0)
    add(pad(notes[1:4], BAR + 1.6), t0, 0.0, 1.0)
    # broken chord: 8 eighth notes, gentle, upper voices
    pattern = [1, 2, 3, 4, 3, 2, 3, 4] if b % 2 == 0 else [1, 3, 2, 4, 2, 3, 4, 3]
    for k, idx in enumerate(pattern):
        if last and k > 0: break
        tt = t0 + k * BEAT / 2 + rng.normal(0, 0.006)
        vel = 0.42 + 0.12 * (k == 0) + rng.normal(0, 0.03)
        add(piano(notes[idx] + 12 * (idx == 4 and b % 4 == 3), vel, 3.4 if not last else 6.0), tt, -0.35 + 0.7 * (idx / 4))

mix = np.stack([L, R], 1)
# swell at the brand reveal + soft fades
t = np.arange(N) / SR
bloom = 1 + 0.6 * np.exp(-((t - BLOOM - 1.0) / 2.2) ** 2)
fade = np.clip(t / 2.5, 0, 1) * np.clip((DUR + 1.5 - t) / 3.0, 0, 1)
mix *= (bloom * fade)[:, None]
# reverb: decorrelated exponentially decaying noise, 2.6 s
irn = int(2.6 * SR); ti = np.arange(irn) / SR
irL = rng.normal(0, 1, irn) * np.exp(-ti * 2.6); irR = rng.normal(0, 1, irn) * np.exp(-ti * 2.6)
irL /= np.sqrt((irL ** 2).sum()); irR /= np.sqrt((irR ** 2).sum())
wetL = ss.fftconvolve(mix[:, 0], irL)[:N]; wetR = ss.fftconvolve(mix[:, 1], irR)[:N]
out = mix * 0.72 + np.stack([wetL, wetR], 1) * 0.55
b, a = ss.butter(2, 60 / (SR / 2), "high"); out = ss.lfilter(b, a, out, axis=0)
out = out[: int((DUR + 1.5) * SR)]
out /= np.abs(out).max() / 0.7
wavfile.write(OUT, SR, out.astype(np.float32))
print("music", OUT, round(len(out) / SR, 2), "s")
