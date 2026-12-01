# سيرة — launch film: credits & licences

## Current cut: v2 (27 Nov 2026)

Final file: `video/seera-launch-film-v2.mp4` (1920×1080, 30 fps, ~48.6 s, H.264 + AAC, mix mastered to about −14 LUFS).

How to rebuild:
1. `python scripts/plan2.py` turns the voice take into the timing (`src/edit.json`) and the full audio mix (`public/mix2.wav`).
2. `npx remotion render src/index.ts Seera2 out/seera-film-v2.mp4 --codec=h264 --crf=18` renders the picture with that mix.

What changed from v1, which was rejected as slow, dull and with a voice that changed between lines:
- **Voice:** one continuous voice-over take instead of nine separate ones, so the voice stays the same throughout.
- **Pacing:** about 22 shots in 48 s, cut on the music's beat (123 BPM).
- **Music:** a low-passed build that cuts out before the reveal, with the drop landing on «سيرة».
- **Look:** dark background, with real app captures at 3× and punch-in zooms on the details that matter.

The old v1 composition is still in the project as `Seera` (`src/Film.tsx`), with its output at `video/seera-launch-film.mp4`.

## What is in the film

| Element | Source | Licence / status |
|---|---|---|
| App screens | Real captures of the Seera prototype (`public/cap2/`, captured from the local build at 3×) | Team's own work |
| Article 53 text, 50 → 500 dinars, Law 14/2019, gazette issue 5573 | Verbatim from `data/labor-law.js` (extracted consolidated texts and amendment register) | Public legal text, shown as extracted |
| 12 amending laws, 33 / 19 / 90, 142-article grid | Computed from `data/labor-law.js` with `engine.js` (`src/statuses.json` uses real article order) | — |
| Voice-over (Arabic, male narrator "Arlo") | Google AI Studio, Gemini 3.8 Flash TTS, one take | **AI-generated voice**, disclosed on the end card |
| Music | "Tech House Vibes" by Alejandro Magaña, Mixkit (`public/music/tech-house-vibes-alejandro-magana.mp3`) | Mixkit Stock Music Free Licence: commercial use allowed, no attribution required |
| Sound effects | Synthesised in code for an earlier project (`public/sfx/`) | Owned outright |
| Fonts | IBM Plex Sans Arabic, Noto Naskh Arabic (Google Fonts) | SIL Open Font Licence |
| Video engine | Remotion | Free for individuals and teams of up to 3; larger companies need a company licence |

## Accuracy checks

- **Voice-over vs script:** the take was transcribed blind with faster-whisper (large-v3) and matches `src/script.ts` word for word. Word timings drive every cut (`scripts/cues2.py` → `src/words.json`).
- **Claims:** every claim in the narration is checked against the data; see the header of `src/script.ts`.
- **End card:** keeps the disclaimer (research prototype, not legal advice; refer to the Official Gazette).
