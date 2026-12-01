"""Word timings of the trimmed VO lines (public/vo/*.wav) -> src/cues.json."""
import json
from faster_whisper import WhisperModel
IDS = ['hook','problem','reveal','check','lens','story','dashboard','trust','close']
m = WhisperModel("large-v3", device="cpu", compute_type="int8", cpu_threads=8)  # CUDA lacks cublas here
out = {}
for i in IDS:
    segs, _ = m.transcribe(f"public/vo/{i}.wav", language="ar", beam_size=5, word_timestamps=True)
    out[i] = [{"w": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3)} for s in segs for w in (s.words or [])]
    print(i, " ".join(f"{w['w']}@{w['s']}" for w in out[i]), flush=True)
json.dump(out, open("src/cues.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
json.dump({k: " ".join(w["w"] for w in v) for k, v in out.items()}, open("scripts/vo_transcript.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
