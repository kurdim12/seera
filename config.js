// Product name, copy and navigation. The logo itself is assets/logo.png / logo-full.png.
window.APP_CONFIG = {
  name: "سيرة",
  nameLatin: "Seera",
  tagline: "لكل مادة سيرة",
  team: "VCoders",
  disclaimer:
    "أداة بحثية تجريبية وليست استشارة قانونية. يُرجى دائمًا الرجوع إلى النص المنشور في الجريدة الرسمية.",
  // Feature names used across the UI and the slides.
  features: {
    overview: "خريطة التعديلات",
    timeline: "سيرة المادة",
    diff: "عدسة الفرق",
    check: "افحص نسختك",
    asOf: "الساري بتاريخ",
    summary: "بالعربي البسيط",
    sources: "من المصدر"
  },
  // Header navigation (order = right to left).
  nav: [
    { view: "laws", label: "التشريعات", icon: "book" },
    { view: "overview", label: "التعديلات", icon: "layers", also: ["article", "diff"] },
    { view: "saved", label: "المحفوظات", icon: "bookmark" },
    { view: "sources", label: "عن سيرة", icon: "info" }
  ],
  pages: {
    dashboard: { title: "لوحة التحكم", sub: "مرجعك العملي لمتابعة تعديلات التشريعات الأردنية مادةً مادة، وتحليل الفروق بين النسخ، والبحث في تاريخ النصوص." },
    laws: { title: "التشريعات", sub: "استكشف القوانين الأردنية وتعديلاتها، مع وصول سريع إلى المواد والمعلومات المرتبطة." },
    overview: { title: "خريطة التعديلات", sub: "تقارن بين نسختين من القانون مادةً مادة، وتُبرز المواد التي عُدّلت." },
    diff: { title: "عدسة الفرق", sub: "مقارنة تفصيلية بين نسختين من المادة، للاطلاع على الاختلافات النصية بدقة وفهم أثر التعديل." },
    saved: { title: "المحفوظات", sub: "المواد التي حفظتها وآخر ما تصفحته. تُحفظ في هذا المتصفح فقط، دون حساب أو تسجيل دخول." },
    sources: { title: "عن سيرة", sub: "كل نص في سيرة مأخوذ من نسخة منشورة من التشريع، ومربوط بملفه ورقم صفحته. هنا المصادر، وطريقة المقارنة، وحدود التجربة." }
  },
  // Editorial facts about the law (labels, not legal text).
  law: {
    label: "قانون العمل الأردني",
    category: "العمل",
    // grounded in Article 3 of the law
    description: "ينظّم علاقات العمل بين العمال وأصحاب العمل، ويستثني من أحكامه الموظفين العامين وموظفي البلديات (المادة 3)."
  },
  // WIPO Lex pages of the amending laws ("number|year" -> URL), as listed by WIPO for JO089.
  amendingLawLinks: {
    "14|2019": "https://www.wipo.int/wipolex/ar/legislation/details/20758",
    "26|2010": "https://www.wipo.int/wipolex/ar/legislation/details/10061",
    "12|2007": "https://www.wipo.int/wipolex/ar/legislation/details/10060",
    "30|2006": "https://www.wipo.int/wipolex/ar/legislation/details/10055",
    "11|2004": "https://www.wipo.int/wipolex/ar/legislation/details/10053",
    "11|1999": "https://www.wipo.int/wipolex/ar/legislation/details/10052",
    "12|1998": "https://www.wipo.int/wipolex/ar/legislation/details/10051",
    "12|1997": "https://www.wipo.int/wipolex/ar/legislation/details/10049"
  },
  // Check-your-copy screen copy.
  home: {
    title: "هل نصّك ما زال ساريًا؟",
    lead: "الصق نص مادة من مذكرة أو ملف قديم، وسنخبرك من أي نسخة جاء، وهل عُدّل بعد ذلك، وبأي قانون."
  },
  // Landing page copy.
  landing: {
    kicker: "منصة لتتبّع تعديلات القوانين الأردنية",
    headline: "لكل مادة",          // + the product name, in maroon
    sub: "اعرف كيف تغيّر القانون، ومتى تغيّر، وما هو النص النافذ اليوم.",
    searchPlaceholder: "ابحث عن قانون، مادة، أو تعديل…",
    exampleArticle: "66",
    cta: "افحص نسختك",
    features: [
      { icon: "track", title: "تتبّع التعديلات", text: "اعرف ماذا تغيّر، ومتى، وبأي قانون.", go: "overview" },
      { icon: "compare", title: "مقارنة النصوص", text: "عرض الفرق بين أي نسختين من النص.", go: "diff" },
      { icon: "layers", title: "النص النافذ", text: "الوصول إلى النص المعمول به في تاريخ تختاره.", go: "asof" },
      { icon: "bell", title: "تنبيهات التعديلات", text: "تابع أي تعديل جديد في القوانين التي تهمك.", soon: true }
    ]
  },
  // Example article used by demo buttons and quick links.
  demoArticle: "53",
  featuredArticle: "66",
  // Amendments-map grid: cells per row.
  gridCols: { desktop: 18, mobile: 10 }
};
