"""Blind-transcribe the single VO take with word timings -> src/words3.json."""
import json, sys
from faster_whisper import WhisperModel

SRC = sys.argv[1] if len(sys.argv) > 1 else "public/vo3/raw/take1.wav"
m = WhisperModel("large-v3", device="cpu", compute_type="int8", cpu_threads=8)
segs, info = m.transcribe(SRC, language="ar", word_timestamps=True, beam_size=5, vad_filter=False)
words, text = [], []
for s in segs:
    text.append(s.text.strip())
    for w in s.words:
        words.append({"w": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3)})
json.dump(words, open("src/words3.json", "w", encoding="utf-8"), ensure_ascii=False, indent=0)
open("scripts/vo3_transcript.txt", "w", encoding="utf-8").write(" ".join(text))
print("words", len(words), "last", words[-1] if words else None)
