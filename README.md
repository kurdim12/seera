# سيرة · Seera — «لكل مادة سيرة»

**هاكاثون التشريعات الذكية · مجلس الشباب الأردني · فريق VCoders**
**التحدي 14: صعوبة تتبّع تعديلات القوانين الأردنية**

---

## بالعربية

### ما هي «سيرة»؟
أداة ويب تقارن نسخ التشريع الأردني مادةً مادة، وتبيّن ما عُدّل أو أضيف أو أُلغي، وتاريخ نفاذ كل تعديل والقانون الذي جاء به، مع خط زمني لكل مادة. التجربة الأولى على **قانون العمل رقم (8) لسنة 1996**.

| الميزة | ماذا تفعل |
|---|---|
| **خريطة التعديلات** | أعداد المواد المعدّلة والمضافة والملغاة بين نسختين، وجدول المواد المتغيّرة، والقانون المعدِّل وتاريخ نفاذه |
| **سيرة المادة** | خط زمني للمادة: بدء نفاذ القانون، ثم كل نسخة، وبأي قانون تغيّرت |
| **عدسة الفرق** | مقارنة كلمة بكلمة: المضاف بالأخضر والمحذوف بالأحمر، في نص واحد أو جنبًا إلى جنب |
| **الساري بتاريخ** | اختر تاريخًا لترى النص الذي كان ساريًا يومها ومصدره، أو «غير مؤكد» عندما لا تكفي البيانات |
| **افحص نسختك** | الصق نصًا (مادة كاملة أو مقتطفًا) من مذكرة: من أي نسخة جاء؟ هل ما زال ساريًا؟ زر «جرّب مثالًا» للعرض |
| **بالعربي البسيط** | ملخص مبسّط لأثر التعديل في 14 مادة مهمة، موسوم دائمًا «ملخص بالذكاء الاصطناعي · يُراجع» |
| **من المصدر** | كل نص مربوط بملفه ورقم صفحته، وسجل القوانين المعدِّلة، والمنهجية، وحالة التحقق |

### كيف أفتحها؟
- **النموذج:** انقر مرتين على `index.html`. لا يحتاج خادمًا ولا إنترنت (الخطوط من Google Fonts إن وُجد اتصال، وإلا خط النظام). الشاشة الأولى صفحة تعريفية (بحث، أمثلة، أرقام التجربة)، ومنها إلى «افحص نسختك» وبقية الأقسام.
- **Replit:** الملف `.replit` جاهز لنشر ثابت (`deploymentTarget = "static"`, `publicDir = "."`)؛ كل المسارات نسبية ولا يلزم أي بناء.
- **الصفحات:** الصفحة التعريفية، لوحة التحكم، التشريعات، خريطة التعديلات، سيرة المادة، عدسة الفرق، افحص نسختك، المحفوظات، عن سيرة. روابط مباشرة: `#dashboard`، `#laws`، `#overview`، `#article/66`، `#diff/66`، `#check`، `#saved`، `#sources`.
- **المحفوظات وسجل التصفح** تُحفظ في متصفح المستخدم فقط (localStorage)، دون حسابات أو خادم.
- **الهوية:** الشعار في `assets/logo.png` و`assets/logo-full.png` والأيقونة في `assets/icon.png`، وكل الألوان والخطوط في `brand.css`.
- **رسوم الصفحة التعريفية** رسوم أصلية مضمّنة (SVG) بألوان الهوية: نسخ المادة الواحدة بسنواتها، وفرق حقيقي (خمسين ← خمسمائة)، وخط زمني. لا تستخدم شعار المملكة ولا ترويسة الجريدة الرسمية حتى لا توحي الأداة بصفة رسمية.
- **الشرائح:** `slides/index.html` (الأسهم ← → أو المسافة للتنقل، و`#3` في الرابط للقفز إلى شريحة).
- **نص الفيديو:** `video/script.md`.
- روابط مباشرة: `index.html#check`، `index.html#article/53`، `index.html#overview`، `index.html#sources`.

### مصادر البيانات
| النسخة في الأداة | الملف | المصدر | ساري من |
|---|---|---|---|
| النص الموحّد 2010 | `labor-law-1996-original.pdf` | WIPO Lex JO016 — https://www.wipo.int/wipolex/ar/legislation/details/2609 | 15-07-2010 |
| النص الموحّد 2019 | `labor-law-2019-consolidated.pdf` | WIPO Lex JO089 (منشورات قسطاس) — https://www.wipo.int/wipolex/ar/legislation/details/20568 | 16-05-2019 |

**ملاحظة مهمة عن ملف «1996»:** تصف ويبو الملف JO016 بأنه «قانون العمل رقم 8 لسنة 1996»، لكن نصه يتضمن تعديلات **القانون المؤقت رقم 26 لسنة 2010** (تحققنا من المواد 2 و10 و12 مقابل نص ذلك القانون المنشور في الجريدة الرسمية العدد 5042، ص 4478، بتاريخ 15-07-2010)، وتاريخ إنشاء الملف 12-07-2011. لذلك تعامله الأداة بصدق على أنه **النص الموحّد الساري من 15-07-2010 حتى 16-05-2019**، وليس النص الأصلي لعام 1996. والنتيجة المفيدة: القانون المعدِّل الوحيد بين النسختين هو **القانون رقم 14 لسنة 2019**، فكل تغيير تعرضه الأداة يُنسب إليه مع تاريخ نفاذه.

**سجل القوانين المعدِّلة** (12 قانونًا مع العدد والصفحة وتاريخي النشر والنفاذ) مأخوذ من الملحق التشريعي في آخر ملف 2019 (قسطاس)، مع الإشارة إلى ما تدرجه ويبو (8 قوانين). القوانين التي لا تدرجها ويبو موسومة «مصدر ثانوي»: المؤقت 56/2001، المؤقت 51/2002، المؤقت 60/2002 (أُعلن بطلانه)، و48/2008.

### المنهجية
1. **الاستخراج** (`tools/extract.py`): قراءة ملفات PDF بـ PyMuPDF على مستوى الحرف، وترتيب الكلمات من اليمين إلى اليسار، وفك انعكاس الأقواس حسب نوع المقطع، وتوحيد أشكال العرض العربية (NFKC)، واكتشاف رؤوس المواد، وفصل عناوين قسطاس التحريرية وعناوين الفصول عن نص المادة، وإصلاح الكلمات المجزأة والملتصقة **بدليل من النسخة الأخرى للمادة نفسها**. كل إصلاح مسجّل في `data/extracted/extract-report.json`.
2. **البناء** (`tools/build_data.py`): يطابق المواد برقمها، وينتج `data/labor-law.js`. المادة الغائبة عن نسخة لا مفتاح لها، ونص «ملغاة» = حالة ملغاة. لا يُوسَم أي نص «مُتحقَّق منه».
3. **المقارنة** (`engine.js`): حتمية بلا ذكاء اصطناعي — مقارنة كلمات (LCS) بعد توحيد التشكيل والهمزات والتاء المربوطة والألف المقصورة وعلامات الترقيم.
4. **«فرق تحريري»**: قاعدة ثابتة تصنّف التغيير تحريريًا فقط إذا كانت كل الفروق مسافات أو ترقيمًا أو اختلافًا بحرف أو حرفين في الكلمة نفسها، دون أرقام ودون كلمات مثل «لا/غير/أو».
5. **الساري بتاريخ**: يعتمد على تاريخ نفاذ كل نسخة وكل قانون معدِّل؛ إذا وقع قانون معدِّل بين النسخة والتاريخ المختار وتغيّرت المادة، تقول الأداة «غير مؤكد» ولا تخمّن.
6. **بالعربي البسيط**: ملخصات لـ 14 مادة في `data/summaries-ar.json`، كل منها يعيد صياغة ما يظهر في فرق المادة فقط، وتظهر بوسم «يُراجع».

### النتائج (النص الموحّد 2010 ← 2019)
- 142 مادة في كل نسخة.
- **33** مادة معدّلة جوهريًا · **19** بفروق تحريرية فقط · **0** مضافة · **0** ملغاة · **90** دون تغيير.

### حدود التجربة
- نسختان فقط؛ النص الأصلي لعام 1996 والنسخ الوسيطة (1997–2008) غير متوفرة بعد.
- النصوص مستخرجة آليًا من PDF، ولم يُراجَع أي نص يدويًا بعد (0 من 284).
- إصلاح لاحق: عنوان الفصل الحادي عشر («نقابات العمال ونقابات أصحاب العمل») كان ملتصقًا بنهاية المادة 96 في نص 2010 فظهرت المادة معدّلة خطأً؛ أُصلح الاستخراج فأصبحت «دون تغيير».
- عيوب معروفة: كلمة مجزأة متبقية في نص 2010 (المادة 100 «ويو دعه»)؛ 47 حركة تشكيل لم يمكن تحديد موضعها فحُذفت (لا تؤثر في المقارنة)؛ أخطاء طباعية في مصدر قسطاس نفسه، مثل كلمات ملتصقة («عشرينعاملا» و«التقاريرالطبية» في المادة 65، و«غيرعادي» في المادة 106)، وقوس زائد في المادة 77، و«تجديد الهً» في المادة 15.
- عناوين المواد تحريرية (101 من عناوين قسطاس، 41 صاغها الفريق) وليست جزءًا من النص القانوني.
- الأداة بحثية وليست استشارة قانونية؛ المرجع هو الجريدة الرسمية.

### إعادة توليد البيانات
```
python tools/extract.py labor-law-1996-original.pdf data/extracted/articles-2010.json labor-law-2019-consolidated.pdf data/extracted/articles-2019.json --report data/extracted/extract-report.json
python tools/build_data.py
```
(يتطلب Python 3 و `pip install pymupdf`.)

### الملفات
```
index.html, app.js, app.css     واجهة الأداة
engine.js                       محرك المقارنة الحتمي
brand.css                       كل الألوان والخطوط (تُستبدل بالهوية النهائية)
config.js                       الاسم والشعار وأسماء الميزات والتنبيه
data/labor-law.js               البيانات المولّدة (window.LAW_DATA)
data/summaries-ar.json          ملخصات «بالعربي البسيط» (تُراجع)
data/extracted/                 مخرجات الاستخراج وتقرير الإصلاحات
tools/extract.py, build_data.py أدوات الاستخراج والبناء
slides/index.html               العرض (8 شرائح)
video/script.md                 نص فيديو العرض
```

---

## English

### What it is
**Seera** ("biography": *every article has a biography*) compares versions of a Jordanian law article by article. It shows what was modified, added or repealed, which amending law did it and when it took effect, and a timeline per article. The pilot covers the **Labour Law No. 8 of 1996**.

Features: **Amendments map** (overview), **Article biography** (timeline), **Diff lens** (word-level diff, inline or side by side), **In force on date** (as-of date picker), **Check your copy** (paste a full article or an excerpt), **Plain Arabic** (AI summaries flagged "to be reviewed"), **From the source** (sources, methodology, verification status).

### How to open
Double-click `index.html`. It needs no server, no build and no internet (fonts fall back offline), and it opens on a landing page (search, examples, pilot numbers) that links into every view. The slides are in `slides/index.html` (arrow keys), and the video script is in `video/script.md`.

**Replit:** `.replit` is configured for a static deployment (`deploymentTarget = "static"`, `publicDir = "."`). All paths are relative and there is no build step. The brand logo is in `assets/logo.png`, and all colors and fonts are in `brand.css`.

### Data sources
- WIPO Lex JO016: https://www.wipo.int/wipolex/ar/legislation/details/2609 (`labor-law-1996-original.pdf`)
- WIPO Lex JO089 (Qistas publication): https://www.wipo.int/wipolex/ar/legislation/details/20568 (`labor-law-2019-consolidated.pdf`)

**Provenance finding:** WIPO titles JO016 "Law No. 8 of 1996", but its text already contains the amendments made by **Temporary Law No. 26 of 2010**. We checked Articles 2, 10 and 12 against that law's text (Official Gazette No. 5042, p. 4478, 15 Jul 2010), and the PDF was created on 12 Jul 2011. Seera therefore labels it honestly as the **consolidated text in force from 15 Jul 2010**. Only one amending law falls between the two snapshots, **Law No. 14 of 2019** (in force 16 May 2019), so every detected change is attributed to it with its effective date. The register of 12 amending laws comes from the legislative-history appendix of the 2019 PDF. Laws that WIPO does not list are flagged as a secondary source.

### Method
- PDF extraction runs at character level with PyMuPDF. It handles RTL ordering, mirrored brackets per span type, NFKC normalisation, header detection, removal of editorial headings and chapter titles, and split/glued-word repair backed by evidence from the other version. Every repair is logged in `data/extracted/extract-report.json`.
- The comparison is deterministic (word-level LCS after Arabic normalisation), with no AI. A fixed rule labels "editorial" differences (spacing, punctuation, 1–2 letter spelling variants, no digits or negations).
- "In force on date" uses snapshot and amendment effective dates. It answers "uncertain" instead of guessing.
- AI is used only for the 14 plain-Arabic summaries. Each restates only that article's diff and is flagged for review.

### Results (2010 → 2019 consolidated text)
There are 142 articles in each version: **33** substantively modified, **19** editorial-only, **0** added, **0** repealed and **90** unchanged.

### Limitations
- The pilot has only two snapshots. The original 1996 text and the intermediate versions are not included yet.
- All texts were extracted automatically from PDFs, and none has been verified by hand yet (0 of 284).
- Known residual defects are listed in the Arabic section above.
- Article titles are editorial and are not legal text.
- This is a research tool, not legal advice. Always refer to the Official Gazette.

### Team
**VCoders** — Smart Legislation Hackathon, Jordanian Youth Council.
