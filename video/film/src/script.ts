// v2 (27 Nov 2026): one continuous voice-over take, fast launch-film pacing.
// Every claim is checked against data/labor-law.js:
//  - 12 amending laws in the register (since 1996)
//  - art. 53 minimum fine 50 -> 500 dinars, by Law 14/2019
//  - 33 articles changed substantively between the 2010 and 2019 consolidated
//    texts; Law 14/2019 is the only amending law between those snapshots.
export type Line = { id: string; text: string };

export const LINES: Line[] = [
  { id: "hook", text: "نصٌّ في مذكّرتِك… لم يَعُد ساريًا." },
  { id: "problem", text: "قانونُ العملِ وحدَه: اثنا عشرَ قانونًا معدِّلًا. فأيُّ نصٍّ هو الساري اليوم؟" },
  { id: "reveal", text: "هذه… سيرة. لكلِّ مادّةٍ سيرة." },
  { id: "check", text: "الصِقِ النصّ… نسختُك قديمة. عُدِّلت بالقانونِ رقم أربعةَ عشر لسنةِ ألفين وتسعةَ عشر." },
  { id: "lens", text: "عدسةُ الفرق: الحدُّ الأدنى للغرامة… من خمسين، إلى خمسِمئة دينار." },
  { id: "story", text: "سيرةُ كلِّ مادّة، والنصُّ الساري في أيِّ تاريخٍ تختاره." },
  { id: "dashboard", text: "تعديلُ ألفين وتسعةَ عشر وحدَه: ثلاثٌ وثلاثون مادّةً تغيّرت جوهريًّا." },
  { id: "trust", text: "مقارنةٌ حتميّة، بلا ذكاءٍ اصطناعيّ. وكلُّ نصٍّ… من مصدرِه." },
  { id: "close", text: "سيرة. اعرفِ النصَّ الساري." }
];

export const VOICE_STYLE =
  "Energetic, confident male narrator for a fast-paced tech startup launch film. " +
  "Modern Standard Arabic with a warm Jordanian accent. Quick pacing, punchy delivery, " +
  "short dramatic pauses only at the ellipses. Keep exactly the same voice, tone and energy from the first line to the last.";
