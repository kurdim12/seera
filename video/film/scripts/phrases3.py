"""Split the v3 take at its pauses and transcribe each phrase on its own -> scripts/vo3_phrases.json"""
import json, re, subprocess, sys
import numpy as np
from faster_whisper import WhisperModel

SRC = "public/vo3/raw/take1.wav"
SR = 16000
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", SRC, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
a = np.frombuffer(raw, np.float32)
out = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", SRC, "-af", "silencedetect=noise=-40dB:d=0.15", "-f", "null", "-"], capture_output=True, text=True).stderr
st = [float(x) for x in re.findall(r"silence_start: ([0-9.]+)", out)]
en = [float(x) for x in re.findall(r"silence_end: ([0-9.]+)", out)]
sil = list(zip(st, en))
dur = len(a) / SR
# speech chunks = gaps between silences
chunks, prev = [], 0.0
for s0, s1 in sil:
    if s0 - prev > 0.05: chunks.append((prev, s0))
    prev = s1
if dur - prev > 0.05: chunks.append((prev, dur))
m = WhisperModel("large-v3", device="cpu", compute_type="int8", cpu_threads=8)
res = []
for c0, c1 in chunks:
    seg = a[int(max(0, c0 - 0.05) * SR):int(min(dur, c1 + 0.05) * SR)]
    pad = np.concatenate([np.zeros(int(0.3 * SR), np.float32), seg, np.zeros(int(0.3 * SR), np.float32)])
    segs, _ = m.transcribe(pad, language="ar", beam_size=5, vad_filter=False, condition_on_previous_text=False, without_timestamps=True)
    txt = " ".join(s.text.strip() for s in segs)
    res.append({"s": round(c0, 3), "e": round(c1, 3), "text": txt})
    print(f"{c0:7.2f}-{c1:7.2f}  {txt}", flush=True)
json.dump({"duration": dur, "silences": sil, "phrases": res}, open("scripts/vo3_phrases.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
