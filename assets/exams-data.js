/* === AZHAR_OFFICIAL_SPEC_ENGINE_V23 === */
(function () {
  if (window.__AZHAR_SPEC_ENGINE_V23__) return;
  window.__AZHAR_SPEC_ENGINE_V23__ = true;

  window.getAzharOfficialSpec = function (ex) {
    const g = String((ex && ex.gradeKey) || "");
    const title = String((ex && (ex.title || ex.grade)) || "");
    const subj = String((ex && ex.subject) || "");
    const isHeavy = /رياضيات|فيزياء|كيمياء|أحياء|إنجليز|فرنس|تاريخ|جغرافيا|Math|Physics|Chemistry|Biology|English/i.test(subj);

    if (/^prim[1-3]$/.test(g) || /الأول الابتدائي|الثاني الابتدائي|الثالث الابتدائي/.test(title)) {
      return { officialCount: 15, durationMin: 60 };
    }
    if (/^prim[4-5]$/.test(g) || /الرابع الابتدائي|الخامس الابتدائي/.test(title)) {
      return { officialCount: 16, durationMin: 60 };
    }
    if (g === "prim6" || /السادس الابتدائي|الشهادة الابتدائية/.test(title)) {
      return { officialCount: 16, durationMin: 90 };
    }
    if (/^prep[1-2]$/.test(g) || /الأول الإعدادي|الثاني الإعدادي/.test(title)) {
      return { officialCount: 18, durationMin: 90 };
    }
    if (g === "prep3" || /الثالث الإعدادي|الشهادة الإعدادية/.test(title)) {
      return { officialCount: 20, durationMin: 120 };
    }
    if (/^sec[1-2]/.test(g) || /الأول الثانوي|الثاني الثانوي/.test(title)) {
      return { officialCount: 20, durationMin: isHeavy ? 120 : 90 };
    }
    if (/^sec3/.test(g) || /الثالث الثانوي|الشهادة الثانوية/.test(title)) {
      return { officialCount: 20, durationMin: isHeavy ? 180 : 120 };
    }
    return { officialCount: 18, durationMin: 90 };
  };

  window.buildBalancedAzharQuestions = function (questions, targetCount) {
    if (!Array.isArray(questions) || questions.length <= targetCount) {
      return Array.isArray(questions) ? questions.slice() : [];
    }
    const buckets = {
      "اختيار من متعدد": [],
      "صواب وخطأ": [],
      "أكمل": [],
      "توصيل": [],
      "ترتيب": [],
      "مقالي": []
    };
    questions.forEach((q) => {
      const rawT = String((q && (q.type || q["نوع_السؤال"])) || "اختيار من متعدد").trim();
      const t = (rawT === "mcq") ? "اختيار من متعدد"
              : (rawT === "true_false") ? "صواب وخطأ"
              : (rawT === "complete") ? "أكمل"
              : (rawT === "matching") ? "توصيل"
              : (rawT === "order") ? "ترتيب"
              : (rawT === "essay") ? "مقالي" : rawT;
      if (buckets[t]) buckets[t].push(q);
      else buckets["اختيار من متعدد"].push(q);
    });

    const plan = targetCount <= 15
      ? { "اختيار من متعدد": 4, "صواب وخطأ": 3, "أكمل": 3, "توصيل": 2, "مقالي": 3 }
      : targetCount === 16
      ? { "اختيار من متعدد": 6, "صواب وخطأ": 3, "أكمل": 3, "توصيل": 1, "مقالي": 3 }
      : targetCount <= 18
      ? { "اختيار من متعدد": 7, "صواب وخطأ": 4, "أكمل": 3, "توصيل": 2, "مقالي": 2 }
      : { "اختيار من متعدد": 8, "صواب وخطأ": 4, "أكمل": 3, "توصيل": 1, "مقالي": 4 };

    const picked = [];
    const seen = new Set();

    Object.keys(plan).forEach((k) => {
      const arr = buckets[k] || [];
      const limit = plan[k];
      for (let i = 0; i < arr.length && i < limit && picked.length < targetCount; i++) {
        const key = arr[i].id || arr[i].q;
        if (!seen.has(key)) {
          picked.push(arr[i]);
          seen.add(key);
        }
      }
    });

    for (let i = 0; i < questions.length && picked.length < targetCount; i++) {
      const key = questions[i].id || questions[i].q;
      if (!seen.has(key)) {
        picked.push(questions[i]);
        seen.add(key);
      }
    }
    return picked;
  };

  window.AZHAR_APPLY_SINGLE_SPEC = function (ex) {
    if (!ex || typeof ex !== "object" || !Array.isArray(ex.questions)) return ex;
    if (!Array.isArray(ex.fullQuestions) || ex.fullQuestions.length < ex.questions.length) {
      ex.fullQuestions = ex.questions.slice();
    }
    const spec = window.getAzharOfficialSpec(ex);
    ex.officialCount = Math.min(spec.officialCount, ex.fullQuestions.length);
    ex.durationMin = spec.durationMin;

    const params = new URLSearchParams(window.location.search);
    const isExamMode = params.get("mode") === "exam";
    ex.questions = isExamMode
      ? window.buildBalancedAzharQuestions(ex.fullQuestions, ex.officialCount)
      : ex.fullQuestions.slice();
    return ex;
  };

  window.AZHAR_NORMALIZE_EXAM_LIST = function (list) {
    if (!Array.isArray(list)) return list;
    for (let i = list.length - 1; i >= 0; i--) {
      const item = list[i];
      const len = Array.isArray(item && (item.fullQuestions || item.questions))
        ? (item.fullQuestions || item.questions).length
        : 0;
      if (len < 10) list.splice(i, 1);
    }
    list.forEach(window.AZHAR_APPLY_SINGLE_SPEC);

    // اعتراض push المستقبلي على نفس المصفوفة لضبط أي مادة تُضاف لاحقاً فوراً
    if (!list.__azharPushHooked) {
      const origPush = list.push;
      list.push = function () {
        for (let i = 0; i < arguments.length; i++) {
          window.AZHAR_APPLY_SINGLE_SPEC(arguments[i]);
        }
        return origPush.apply(this, arguments);
      };
      list.__azharPushHooked = true;
    }
    return list;
  };
})();

(function () {
  if (window.__AZHAR_SPEC_ENGINE_V22__) return;
  window.__AZHAR_SPEC_ENGINE_V22__ = true;

  window.getAzharOfficialSpec = function (ex) {
    const g = String((ex && ex.gradeKey) || "");
    const subj = String((ex && ex.subject) || "");
    const isHeavy = /رياضيات|فيزياء|كيمياء|أحياء|إنجليز|فرنس|تاريخ|جغرافيا|Math|Physics|Chemistry|Biology|English/i.test(subj);

    if (/^prim[1-3]$/.test(g)) return { officialCount: 15, durationMin: 60 };
    if (/^prim[4-5]$/.test(g)) return { officialCount: 16, durationMin: 60 };
    if (g === "prim6") return { officialCount: 16, durationMin: 90 };
    if (/^prep[1-2]$/.test(g)) return { officialCount: 18, durationMin: 90 };
    if (g === "prep3") return { officialCount: 20, durationMin: 120 };
    if (/^sec[1-2]/.test(g)) return { officialCount: 20, durationMin: isHeavy ? 120 : 90 };
    if (/^sec3/.test(g)) return { officialCount: 20, durationMin: isHeavy ? 180 : 120 };
    return { officialCount: 18, durationMin: 90 };
  };

  window.buildBalancedAzharQuestions = function (questions, targetCount) {
    if (!Array.isArray(questions) || questions.length <= targetCount) {
      return Array.isArray(questions) ? questions.slice() : [];
    }
    const buckets = {
      "اختيار من متعدد": [],
      "صواب وخطأ": [],
      "أكمل": [],
      "توصيل": [],
      "ترتيب": [],
      "مقالي": []
    };
    questions.forEach((q) => {
      const rawT = String((q && (q.type || q["نوع_السؤال"])) || "اختيار من متعدد").trim();
      const t = (rawT === "mcq") ? "اختيار من متعدد"
              : (rawT === "true_false") ? "صواب وخطأ"
              : (rawT === "complete") ? "أكمل"
              : (rawT === "matching") ? "توصيل"
              : (rawT === "order") ? "ترتيب"
              : (rawT === "essay") ? "مقالي" : rawT;
      if (buckets[t]) buckets[t].push(q);
      else buckets["اختيار من متعدد"].push(q);
    });

    const plan = targetCount <= 15
      ? { "اختيار من متعدد": 4, "صواب وخطأ": 3, "أكمل": 3, "توصيل": 2, "مقالي": 3 }
      : targetCount === 16
      ? { "اختيار من متعدد": 6, "صواب وخطأ": 3, "أكمل": 3, "توصيل": 1, "مقالي": 3 }
      : targetCount <= 18
      ? { "اختيار من متعدد": 7, "صواب وخطأ": 4, "أكمل": 3, "توصيل": 2, "مقالي": 2 }
      : { "اختيار من متعدد": 8, "صواب وخطأ": 4, "أكمل": 3, "توصيل": 1, "مقالي": 4 };

    const picked = [];
    const seen = new Set();

    Object.keys(plan).forEach((k) => {
      const arr = buckets[k] || [];
      const limit = plan[k];
      for (let i = 0; i < arr.length && i < limit && picked.length < targetCount; i++) {
        const key = arr[i].id || arr[i].q;
        if (!seen.has(key)) {
          picked.push(arr[i]);
          seen.add(key);
        }
      }
    });

    for (let i = 0; i < questions.length && picked.length < targetCount; i++) {
      const key = questions[i].id || questions[i].q;
      if (!seen.has(key)) {
        picked.push(questions[i]);
        seen.add(key);
      }
    }
    return picked;
  };

  window.AZHAR_NORMALIZE_EXAM_LIST = function (list) {
    if (!Array.isArray(list)) return list;
    const params = new URLSearchParams(window.location.search);
    const isExamMode = params.get("mode") === "exam";

    for (let i = list.length - 1; i >= 0; i--) {
      const item = list[i];
      const len = Array.isArray(item && (item.fullQuestions || item.questions))
        ? (item.fullQuestions || item.questions).length
        : 0;
      if (len < 10) list.splice(i, 1);
    }

    list.forEach((ex) => {
      if (!ex || !Array.isArray(ex.questions)) return;
      if (!Array.isArray(ex.fullQuestions) || ex.fullQuestions.length < ex.questions.length) {
        ex.fullQuestions = ex.questions.slice();
      }
      const spec = window.getAzharOfficialSpec(ex);
      ex.officialCount = Math.min(spec.officialCount, ex.fullQuestions.length);
      ex.durationMin = spec.durationMin;
      ex.questions = isExamMode
        ? window.buildBalancedAzharQuestions(ex.fullQuestions, ex.officialCount)
        : ex.fullQuestions.slice();
    });
    return list;
  };
})();

(function () {
  if (window.__AZHAR_SPEC_ENGINE_V21__) return;
  window.__AZHAR_SPEC_ENGINE_V21__ = true;

  window.getAzharOfficialSpec = function (ex) {
    const g = String((ex && ex.gradeKey) || "");
    const subj = String((ex && ex.subject) || "");
    const isHeavy = /رياضيات|فيزياء|كيمياء|أحياء|إنجليز|فرنس|تاريخ|جغرافيا|Math|Physics|Chemistry|Biology|English/i.test(subj);

    if (/^prim[1-3]$/.test(g)) return { officialCount: 15, durationMin: 60 };
    if (/^prim[4-5]$/.test(g)) return { officialCount: 16, durationMin: 60 };
    if (g === "prim6") return { officialCount: 16, durationMin: 90 };
    if (/^prep[1-2]$/.test(g)) return { officialCount: 18, durationMin: 90 };
    if (g === "prep3") return { officialCount: 20, durationMin: 120 };
    if (/^sec[1-2]/.test(g)) return { officialCount: 20, durationMin: isHeavy ? 120 : 90 };
    if (/^sec3/.test(g)) return { officialCount: 20, durationMin: isHeavy ? 180 : 120 };
    return { officialCount: 18, durationMin: 90 };
  };

  window.buildBalancedAzharQuestions = function (questions, targetCount) {
    if (!Array.isArray(questions) || questions.length <= targetCount) {
      return Array.isArray(questions) ? questions.slice() : [];
    }
    const buckets = {
      "اختيار من متعدد": [],
      "صواب وخطأ": [],
      "أكمل": [],
      "توصيل": [],
      "ترتيب": [],
      "مقالي": []
    };
    questions.forEach((q) => {
      const rawT = String((q && (q.type || q["نوع_السؤال"])) || "اختيار من متعدد").trim();
      const t = (rawT === "mcq") ? "اختيار من متعدد"
              : (rawT === "true_false") ? "صواب وخطأ"
              : (rawT === "complete") ? "أكمل"
              : (rawT === "matching") ? "توصيل"
              : (rawT === "order") ? "ترتيب"
              : (rawT === "essay") ? "مقالي" : rawT;
      if (buckets[t]) buckets[t].push(q);
      else buckets["اختيار من متعدد"].push(q);
    });

    const plan = targetCount <= 15
      ? { "اختيار من متعدد": 4, "صواب وخطأ": 3, "أكمل": 3, "توصيل": 2, "مقالي": 3 }
      : targetCount === 16
      ? { "اختيار من متعدد": 6, "صواب وخطأ": 3, "أكمل": 3, "توصيل": 1, "مقالي": 3 }
      : targetCount <= 18
      ? { "اختيار من متعدد": 7, "صواب وخطأ": 4, "أكمل": 3, "توصيل": 2, "مقالي": 2 }
      : { "اختيار من متعدد": 8, "صواب وخطأ": 4, "أكمل": 3, "توصيل": 1, "مقالي": 4 };

    const picked = [];
    const seen = new Set();

    Object.keys(plan).forEach((k) => {
      const arr = buckets[k] || [];
      const limit = plan[k];
      for (let i = 0; i < arr.length && i < limit && picked.length < targetCount; i++) {
        const key = arr[i].id || arr[i].q;
        if (!seen.has(key)) {
          picked.push(arr[i]);
          seen.add(key);
        }
      }
    });

    for (let i = 0; i < questions.length && picked.length < targetCount; i++) {
      const key = questions[i].id || questions[i].q;
      if (!seen.has(key)) {
        picked.push(questions[i]);
        seen.add(key);
      }
    }
    return picked;
  };

  window.AZHAR_NORMALIZE_EXAM_LIST = function (list) {
    if (!Array.isArray(list)) return list;
    const params = new URLSearchParams(window.location.search);
    const isExamMode = params.get("mode") === "exam";

    for (let i = list.length - 1; i >= 0; i--) {
      const item = list[i];
      const len = Array.isArray(item && (item.fullQuestions || item.questions))
        ? (item.fullQuestions || item.questions).length
        : 0;
      if (len < 10) list.splice(i, 1);
    }

    list.forEach((ex) => {
      if (!ex || !Array.isArray(ex.questions)) return;
      if (!Array.isArray(ex.fullQuestions) || ex.fullQuestions.length < ex.questions.length) {
        ex.fullQuestions = ex.questions.slice();
      }
      const spec = window.getAzharOfficialSpec(ex);
      ex.officialCount = Math.min(spec.officialCount, ex.fullQuestions.length);
      ex.durationMin = spec.durationMin;
      ex.questions = isExamMode
        ? window.buildBalancedAzharQuestions(ex.fullQuestions, ex.officialCount)
        : ex.fullQuestions.slice();
    });
    return list;
  };
})();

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

(function () {
  if (typeof EXAMS_DATA !== "undefined" && Array.isArray(EXAMS_DATA)) {
    window.EXAMS_DATA = EXAMS_DATA;
    window.AZHAR_NORMALIZE_EXAM_LIST(EXAMS_DATA);
  }
  if (typeof window.AZHAR_REGISTER_BANK === "function" && !window.AZHAR_REGISTER_BANK.__wrappedV23) {
    const _origReg = window.AZHAR_REGISTER_BANK;
    window.AZHAR_REGISTER_BANK = function () {
      const res = _origReg.apply(this, arguments);
      if (typeof EXAMS_DATA !== "undefined") window.AZHAR_NORMALIZE_EXAM_LIST(EXAMS_DATA);
      return res;
    };
    window.AZHAR_REGISTER_BANK.__wrappedV23 = true;
  }
})();

/*==BAL_MATH_V40==*/
(function(){
  if (typeof window === "undefined") return;
  window.AZHAR_BALANCE_MATH_ALL = function(questions, targetCount) {
    if (!Array.isArray(questions) || questions.length <= targetCount) return questions;
    var groups = {}, order = [];
    questions.forEach(function(q){
      var lid = String((q && (q.lessonId || q.lesson_id || q["الدرس_id"])) || "__none__");
      if (!groups[lid]) { groups[lid] = []; order.push(lid); }
      groups[lid].push(q);
    });
    if (order.length <= 1) return questions.slice(0, targetCount);
    var per = Math.floor(targetCount / order.length);
    var rem = targetCount % order.length;
    var picked = [];
    order.forEach(function(k, idx){
      var arr = groups[k];
      var take = Math.min(arr.length, per + (idx < rem ? 1 : 0));
      var step = arr.length / Math.max(1, take);
      for (var i = 0; i < take; i++) {
        picked.push(arr[Math.min(arr.length - 1, Math.floor(i * step))]);
      }
    });
    return picked.slice(0, targetCount);
  };
  var origReg = window.AZHAR_REGISTER_BANK;
  if (typeof origReg === "function" && !origReg.__balMathV40) {
    var wrapped = function() {
      var res = origReg.apply(this, arguments);
      var isExam = /runner\.html/i.test(location.pathname) && new URLSearchParams(location.search).get("mode") === "exam";
      if (isExam && Array.isArray(window.EXAMS_DATA)) {
        window.EXAMS_DATA.forEach(function(ex){
          if (!ex || ex.__balMathApplied || !Array.isArray(ex.questions)) return;
          var isMath = /MTH|MATH|AMH|PMH/i.test(String(ex.id || "")) || /رياضيات|math/i.test(String(ex.subject || ""));
          if (!isMath) return;
          var g = String(ex.gradeKey || "");
          var target = /^prim[1-3]$/.test(g) ? 15 : (/^prim[4-6]$/.test(g) ? 16 : (/^prep[1-2]$/.test(g) ? 18 : 20));
          if (ex.questions.length > target) {
            ex.questions = window.AZHAR_BALANCE_MATH_ALL(ex.questions, target);
            ex.__balMathApplied = true;
          }
        });
      }
      return res;
    };
    wrapped.__balMathV40 = true;
    window.AZHAR_REGISTER_BANK = wrapped;
  }
})();
/*==/BAL_MATH_V40==*/
