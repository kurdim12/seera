"""Blind-transcribe each VO line (no script given to the model) for a word check."""
import json
from faster_whisper import WhisperModel
IDS = ['hook','problem','reveal','check','lens','story','dashboard','trust','close']
try:
    m = WhisperModel("large-v3", device="cuda", compute_type="float16")
    dev = "cuda"
except Exception as e:
    m = WhisperModel("large-v3", device="cpu", compute_type="int8"); dev = "cpu"
res = {}
for i in IDS:
    segs, info = m.transcribe(f"public/vo/raw/{i}.wav", language="ar", beam_size=5, vad_filter=False)
    res[i] = " ".join(s.text.strip() for s in segs)
    print(i, "|", res[i], flush=True)
json.dump({"device": dev, "text": res}, open("scripts/vo_transcript.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
