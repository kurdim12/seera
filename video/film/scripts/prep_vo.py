"""Trim leading/trailing silence of each VO line, loudness-normalise, write
public/vo/<id>.wav (48 kHz mono) and src/vo.json with exact durations."""
import json, subprocess, wave, shutil, os
import numpy as np
IDS = ['hook','problem','reveal','check','lens','story','dashboard','trust','close']
out = {}
for i in IDS:
    raw = f'public/vo/raw/{i}.wav'
    if not os.path.exists(raw):
        shutil.move(f'public/vo/{i}.wav', raw)
    w = wave.open(raw); sr = w.getframerate()
    x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
    env = np.convolve(np.abs(x), np.ones(int(sr*0.02))/int(sr*0.02), mode='same')
    thr = max(0.004, env.max() * 0.03)
    idx = np.where(env > thr)[0]
    a = max(0, idx[0] - int(sr*0.06)); b = min(len(x), idx[-1] + int(sr*0.12))
    ss, dur = a / sr, (b - a) / sr
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-ss', f'{ss:.3f}', '-t', f'{dur:.3f}', '-i', raw,
                    '-af', 'highpass=f=70,loudnorm=I=-16:TP=-1.5:LRA=7,aresample=48000', '-ac', '1', f'public/vo/{i}.wav'], check=True)
    w2 = wave.open(f'public/vo/{i}.wav'); d2 = w2.getnframes() / w2.getframerate()
    out[i] = round(d2, 3)
    print(f'{i:10s} raw {len(x)/sr:5.2f}s  trimmed {d2:5.2f}s  (cut {ss:.2f}s head)')
json.dump(out, open('src/vo.json', 'w'), indent=1)
print('total', round(sum(out.values()), 2))
