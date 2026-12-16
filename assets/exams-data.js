// سجل الاختبارات الموحد — يتغذى تلقائياً من assets/azhar-relational-db.js مع تطبيع الحقول الشاذة
window.EXAMS_DATA = window.EXAMS_DATA || [];

window.AZHAR_REGISTER_BANK = function (list) {
  if (!Array.isArray(list)) return;
  list.forEach((ex) => {
    if (!ex || !ex.id) return;
    const gKey = String(ex.gradeKey || "");
    const subjName = String(ex.subject || "").trim();
    // ضابط 2026/2027: استبعاد الأحياء للصف الثاني الثانوي العلمي
    if (gKey === "sec2_sci" && subjName.includes("أحياء")) return;

    const normalizedQs = Array.isArray(ex.questions)
      ? ex.questions.map((q, idx) => {
          let rawOpts = q.options !== undefined ? q.options : q["الاختيارات"];
          let rawRat = q.rationale !== undefined ? q.rationale : q["سبب_الإجابة"];
          let rawType = q.type || q["نوع_السؤال"] || "mcq";
          const modelAns = q.modelAnswer || q["الإجابة_النموذجية"] || "";

          // إصلاح الحالات التي ورد فيها الاختيارات كنص ومصفوفة الاختيارات داخل سبب_الإجابة
          if (typeof rawOpts === "string" && Array.isArray(rawRat)) {
            if (rawOpts.trim() === "اختيار من متعدد") {
              rawType = "اختيار من متعدد";
            }
            rawOpts = rawRat;
            rawRat = modelAns;
          }

          const optionsArr = Array.isArray(rawOpts) ? rawOpts.filter((o) => o != null && String(o).trim() !== "") : [];
          const rationaleStr = Array.isArray(rawRat) ? rawRat.join(" | ") : String(rawRat || modelAns || "");

          let ansIdx = q.answer !== undefined ? q.answer : (q.correct !== undefined ? q.correct : q["فهرس_الصحيح"]);
          if (optionsArr.length > 0) {
            ansIdx = Number(ansIdx);
            if (!Number.isInteger(ansIdx) || ansIdx < 0 || ansIdx >= optionsArr.length) {
              ansIdx = 0;
            }
          } else {
            ansIdx = null;
          }

          return {
            id: q.id || `${ex.id}-q${idx + 1}`,
            type: rawType,
            q: q.q || q["نص_السؤال"] || "",
            options: optionsArr,
            answer: ansIdx,
            acceptedAnswers: q.acceptedAnswers || [],
            modelAnswer: modelAns,
            pairs: q.pairs || [],
            bloom: q.bloom || q["مستوى_بلوم"] || "",
            difficulty: q.difficulty || q["الصعوبة"] || "",
            marks: q.marks || q["الدرجة"] || 1,
            rationale: rationaleStr
          };
        })
      : [];

    const existingIdx = window.EXAMS_DATA.findIndex(
      (e) =>
        e.id === ex.id ||
        (e.gradeKey && e.gradeKey === gKey && e.subject && subjName && e.subject.trim() === subjName)
    );

    if (existingIdx >= 0) {
      const target = window.EXAMS_DATA[existingIdx];
      const seen = new Set(target.questions.map((item) => String(item.q || "").trim()));
      normalizedQs.forEach((nq) => {
        const key = String(nq.q || "").trim();
        if (key && !seen.has(key)) {
          target.questions.push(nq);
          seen.add(key);
        }
      });
    } else {
      ex.questions = normalizedQs;
      window.EXAMS_DATA.push(ex);
    }
  });
};


/* === نماذج المرحلة الابتدائية الأزهرية المعتمدة 2026/2027 (prim1 – prim6) === */
(function () {
  const list = typeof EXAMS_DATA !== "undefined" ? EXAMS_DATA : (window.EXAMS_DATA = window.EXAMS_DATA || []);
  window.EXAMS_DATA = list;

  const AZHAR_PRIMARY_2027_SEED = [
    {
      id: "prim1-quran-islamic-2027",
      title: "القرآن الكريم والتربية الإسلامية — الصف الأول الابتدائي الأزهري",
      grade: "الصف الأول الابتدائي الأزهري",
      gradeKey: "prim1",
      stage: "ابتدائي",
      track: "عربي أزهري",
      subject: "القرآن الكريم والتربية الإسلامية",
      term: "الفصل الدراسي الأول",
      durationMin: 15,
      description: "مقرر 2026/2027 للصف الأول الابتدائي الأزهري (تم إلغاء كتاب اكتشف).",
      questions: [
        { q: "أكمل قوله تعالى من سورة الفاتحة: ﴿الْحَمْدُ لِلَّهِ رَبِّ ...﴾", options: ["الْعَالَمِينَ", "النَّاسِ", "الْفَلَقِ", "الْعَرْشِ"], answer: 0, rationale: "الآية الثانية من سورة الفاتحة: ﴿الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ﴾." },
        { q: "أول أركان الإسلام الخمسة هو:", options: ["شهادة أن لا إله إلا الله وأن محمداً رسول الله", "صوم رمضان", "حج البيت", "إيتاء الزكاة"], answer: 0, rationale: "بُني الإسلام على خمس أولها الشهادتان." }
      ]
    },
    {
      id: "prim2-arabic-math-2027",
      title: "اللغة العربية والرياضيات — الصف الثاني الابتدائي الأزهري",
      grade: "الصف الثاني الابتدائي الأزهري",
      gradeKey: "prim2",
      stage: "ابتدائي",
      track: "عربي أزهري",
      subject: "اللغة العربية",
      term: "الفصل الدراسي الأول",
      durationMin: 15,
      description: "تدريبات تفاعلية للصف الثاني الابتدائي الأزهري وفق خطة 2026/2027.",
      questions: [
        { q: "ضمير المتكلم المناسب للمفرد هو:", options: ["أنا", "نحن", "هم", "أنتما"], answer: 0, rationale: "نستخدم (أنا) للمفرد المتكلم مذكراً كان أو مؤنثاً." },
        { q: "القيمة المكانية للرقم 5 في العدد 352 هي:", options: ["عشرات (50)", "آحاد (5)", "مئات (500)", "ألوف (5000)"], answer: 0, rationale: "الرقم 5 يقع في خانة العشرات وقيمته 50." }
      ]
    },
    {
      id: "prim3-quran-t1-2027",
      title: "القرآن الكريم وتجويده — الصف الثالث الابتدائي الأزهري",
      grade: "الصف الثالث الابتدائي الأزهري",
      gradeKey: "prim3",
      stage: "ابتدائي",
      track: "عربي أزهري",
      subject: "القرآن الكريم وتجويده",
      term: "الفصل الدراسي الأول",
      durationMin: 20,
      description: "مقرر الحفظ والتجويد للصف الثالث الابتدائي الأزهري 2026/2027.",
      questions: [
        { q: "أكمل قوله تعالى من سورة ق: ﴿وَالنَّخْلَ بَاسِقَاتٍ لَّهَا طَلْعٌ ...﴾", options: ["نَّضِيدٌ", "كَرِيمٌ", "مَّكِينٌ", "شَدِيدٌ"], answer: 0, rationale: "الآية العاشرة من سورة ق: ﴿وَالنَّخْلَ بَاسِقَاتٍ لَّهَا طَلْعٌ نَّضِيدٌ﴾." },
        { q: "حكم النون الساكنة والتنوين إذا جاء بعدهما أحد حروف (ء - هـ - ع - ح - غ - خ) هو:", options: ["الإظهار الحلقي", "الإدغام بغنة", "الإقلاب", "الإخفاء الحقيقي"], answer: 0, rationale: "حروف الحلق الستة تُظهر النون الساكنة والتنوين إظهاراً حلقياً." },
        { q: "ما حكم النون الساكنة في قوله تعالى: ﴿مِنْ خَوْفٍ﴾؟", options: ["إظهار حلقي", "إدغام بغير غنة", "إقلاب", "إخفاء حقيقي"], answer: 0, rationale: "وقع بعد النون الساكنة حرف الخاء وهو من حروف الإظهار الحلقي." }
      ]
    },
    {
      id: "prim4-science-ict-2027",
      title: "العلوم وتكنولوجيا المعلومات — الصف الرابع الابتدائي الأزهري",
      grade: "الصف الرابع الابتدائي الأزهري",
      gradeKey: "prim4",
      stage: "ابتدائي",
      track: "عربي أزهري",
      subject: "العلوم",
      term: "الفصل الدراسي الأول",
      durationMin: 20,
      description: "مقررات المرحلة الابتدائية العليا للصف الرابع الابتدائي الأزهري 2026/2027.",
      questions: [
        { q: "العضو المسؤول عن ضخ الدم إلى جميع أجزاء الجسم هو:", options: ["القلب", "الرئتان", "المعدة", "الكبد"], answer: 0, rationale: "القلب هو العضو العضلي الذي يضخ الدم في الجهاز الدوري." },
        { q: "وحدة الإدخال التي تُستخدم لكتابة النصوص والأرقام على الحاسوب هي:", options: ["لوحة المفاتيح (Keyboard)", "الشاشة", "الطابعة", "السماعات"], answer: 0, rationale: "لوحة المفاتيح من وحدات الإدخال الأساسية." }
      ]
    },
    {
      id: "prim5-social-arabic-2027",
      title: "الدراسات الاجتماعية واللغة العربية — الصف الخامس الابتدائي الأزهري",
      grade: "الصف الخامس الابتدائي الأزهري",
      gradeKey: "prim5",
      stage: "ابتدائي",
      track: "عربي أزهري",
      subject: "الدراسات الاجتماعية",
      term: "الفصل الدراسي الأول",
      durationMin: 20,
      description: "تدريبات الصف الخامس الابتدائي الأزهري لعام 2026/2027.",
      questions: [
        { q: "يمر مدار السرطان في جنوب مصر عند:", options: ["بحيرة ناصر", "البحر المتوسط", "دلتا النيل", "واحة سيوة"], answer: 0, rationale: "يمر مدار السرطان عند دائرة عرض 23.5 شمالاً في جنوب مصر." },
        { q: "إعراب كلمة (المجتهدون) في جملة (نجح المجتهدون):", options: ["فاعل مرفوع وعلامة رفعه الواو", "مفعول به منصوب", "مبتدأ مرفوع بالضمة", "اسم مجرور"], answer: 0, rationale: "جمع المذكر السالم يُرفع وعلامة رفعه الواو." }
      ]
    },
    {
      id: "prim6-sharia-arabic-2027",
      title: "الشهادة الابتدائية الأزهرية — مراجعة القرآن والتجويد والنحو",
      grade: "الشهادة الابتدائية الأزهرية — الصف السادس",
      gradeKey: "prim6",
      stage: "ابتدائي",
      track: "عربي أزهري",
      subject: "القرآن الكريم وتجويده",
      term: "الفصل الدراسي الأول",
      durationMin: 25,
      description: "نماذج الشهادة الابتدائية الأزهرية (الصف السادس) 2026/2027.",
      questions: [
        { q: "حروف الإدغام الستة مجموعة في كلمة:", options: ["يرملون", "قطب جد", "خص ضغط قظ", "فحثه شخص سكت"], answer: 0, rationale: "تُجمع حروف الإدغام الستة في كلمة (يرملون): ي، ر، م، ل، و، ن." },
        { q: "كان وأخواتها أفعال ناسخة تدخل على الجملة الاسمية فـ:", options: ["ترفع المبتدأ وتنصب الخبر", "تنصب المبتدأ وترفع الخبر", "ترفع المبتدأ والخبر", "تنصب المبتدأ والخبر"], answer: 0, rationale: "الأفعال الناسخة ترفع المبتدأ ويُسمى اسمها وتنصب الخبر ويُسمى خبرها." }
      ]
    }
  ];

  const existingIds = new Set(list.map((e) => e && e.id));
  AZHAR_PRIMARY_2027_SEED.forEach((item) => {
    if (!existingIds.has(item.id)) {
      list.push(item);
    }
  });
})();
