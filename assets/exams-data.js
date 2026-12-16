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

if (typeof EXAMS_DATA !== 'undefined') { window.EXAMS_DATA = EXAMS_DATA; }
