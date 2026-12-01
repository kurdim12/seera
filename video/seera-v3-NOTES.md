# سيرة v3 — production notes

| File | Length | Contents |
|---|---|---|
| `video/seera-v3.mp4` | 1:54.8 | Scenes 1–9, script v3 |
| `video/seera-v3-60s.mp4` | 0:59.9 | Scenes 1, 3, 4, 5, 9 |

Both files: H.264, 1920×1080, 30 fps, audio at about −14 LUFS.

## Done as written
- **Voice-over:** one single take of the full voice-over section, same voice as before (Gemini TTS «Arlo»), Modern Standard Arabic, calm.
  - The take was transcribed back and matches the script word for word.
  - Pace: the take ran at 2.07 words/s while speaking; it was sped up 5 % (pitch kept), giving about 2.2 words/s.
  - Pauses: 0.5 s after each phrase that contains a number, and exactly 1.0 s before «هذه سيرة».
- **Screen recordings:** each scene was recorded from the app itself.
  - Chromium at 110 % zoom, recorded at 4K so the zooms stay sharp; no browser toolbars.
  - The cursor moves slowly, and every click lands on its word.
  - Scene 4 pastes the real 2010 text of Article 53 into «افحص نسختك».
- **Edit:**
  - Cuts land on the key words.
  - Slow 110 % zooms on «خمسين/مائتي», «نسختك قديمة», «خمسمائة/الف», «33/19» and the as-of result.
  - On-screen text and burned-in subtitles use IBM Plex Sans Arabic and brand colours only.
  - The subtitles are the exact script text.
- **Sound:**
  - Music sits 18 dB under the voice.
  - One soft stamp sound in scene 1 and one soft click on the verdict in scene 4; no other effects.

## Where the video differs from the script, and why
1. **Length.** Your message said a maximum of 1:30, but the script as written is 171 words at 2.2 words/s plus the pauses you specified, which comes to 1:55. That is within the script's own 2:00 limit but over 1:30.
   - A 1:30 cut is only possible by dropping scenes. For example, without scenes 7 and 8 it is about 1:31.
2. **Scene 6 «غير مؤكد».** For a date before 2010, the app shows «قبل أقدم نسخة متوفرة … فلا يمكننا عرض النص الساري يومها بثقة», not «غير مؤكد».
   - The «غير مؤكد» verdict exists in the code, but it can never appear with the current two-version data.
   - The voice-over is kept as written and the screen shows the real message.
   - To make them match, either change that line of the voice-over or rename that verdict in the app.
3. **Scene 2 timeline.** The «عن سيرة» page lists the amending laws as a table, not a timeline.
   - I used the dashboard's «مسار تعديلات القانون» timeline, which shows the same 12 laws.
   - Its dots pop in one by one through an animation added only during recording; the app is unchanged.
4. **Scene 7 map and indicators.**
   - The map normally appears all at once. The cells colour in one by one through a recording-only animation.
   - The overview's own number cards show «52 مادة معدّلة», which is not in PLATFORM-BRIEF.md, so 33 / 19 / 90 are shown from the dashboard's indicator row instead.
5. **Scenes 3–4 landing page.** It is framed on its left half (headline and the «افحص نسختك» button). This keeps the «52» number band and the coat-of-arms/Gazette image out of shot.
   - Scene 3 opens with the brand logo and «لكل مادة سيرة» as a graphic, then the landing page.
6. **Scene 5.** In the law text the highlighted amounts are words («خمسمائة دينار», «الف»), not the digits 500/1000. The zoom lands on those words.
7. **Scene 8 order.** The picture follows the voice:
   - «كيف تعمل المقارنة» plays under «المقارنة حتمية…»
   - then the source line plays under «كل نص مربوط بمصدره…»
   - The script listed the source line first.
8. **Music.** The script asks for calm piano or strings, and the project only had house tracks. A soft piano-and-strings bed was synthesised in code (`scripts/music3.py`), so no download and no licence question.
   - It rises about 6 dB only where nobody is speaking (logo, end card).
9. **End card.** Adds one small line that is not in the script: «أداة بحثية وليست استشارة قانونية · الصوت في هذا الفيديو مولّد بالذكاء الاصطناعي». It can be removed.
10. **Where it was recorded.** The app has no deployed URL, so the recordings were made from the same app files served locally.
11. **Date box format.** In scene 6 the browser's native date box shows month-first, «06/01/2015», because it follows this PC's Windows region (US). The app's own text shows «01-06-2015». Recording on a PC set to a day-first region would show 01/06/2015.

## "ممنوع في الفيديو" check
- **«قارنّا نص 1996»:** not said. The comparison is described as 2010 ← 2019.
- **Alerts / other laws:** shown only with their «قريبًا» tag (scene 9, laws page).
- **«رسمية» / «موثّقة»:** never used to describe the texts.
- **Numbers:** only figures from PLATFORM-BRIEF.md (12, 142, 33, 19, 90, 50–200 → 500–1000, 14/2019, 5573). «52» is kept out of shot.

## Rebuild
1. `python scripts/phrases3.py` — transcribe the take phrase by phrase.
2. `python scripts/plan3.py` — timing, subtitles and both mixes.
3. `REC_DPR=2.2 python scripts/rec3.py` — screen recordings. The app must be served on 127.0.0.1:8765.
4. Render:
   - `npx remotion render src/index.ts SeeraV3 out/seera-v3.mp4`
   - `npx remotion render src/index.ts SeeraV3Short out/seera-v3-60s.mp4`
