// سجل الاختبارات الموحد — يتغذى تلقائياً من assets/azhar-relational-db.js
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
      ? ex.questions.map((q, idx) => ({
          id: q.id || `${ex.id}-q${idx + 1}`,
          type: q.type || q["نوع_السؤال"] || "mcq",
          q: q.q || q["نص_السؤال"] || "",
          options: q.options || q["الاختيارات"] || [],
          answer: q.answer !== undefined ? q.answer : (q.correct !== undefined ? q.correct : (q["فهرس_الصحيح"] ?? 0)),
          acceptedAnswers: q.acceptedAnswers || [],
          modelAnswer: q.modelAnswer || q["الإجابة_النموذجية"] || "",
          pairs: q.pairs || [],
          bloom: q.bloom || q["مستوى_بلوم"] || "",
          difficulty: q.difficulty || q["الصعوبة"] || "",
          marks: q.marks || q["الدرجة"] || 1,
          rationale: q.rationale || q["سبب_الإجابة"] || ""
        }))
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
