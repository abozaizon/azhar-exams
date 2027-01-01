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
      return { officialCount: 15, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(g, subj, 60) : 60) };
    }
    if (/^prim[4-5]$/.test(g) || /الرابع الابتدائي|الخامس الابتدائي/.test(title)) {
      return { officialCount: 16, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(g, subj, 60) : 60) };
    }
    if (g === "prim6" || /السادس الابتدائي|الشهادة الابتدائية/.test(title)) {
      return { officialCount: 16, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(g, subj, 90) : 90) };
    }
    if (/^prep[1-2]$/.test(g) || /الأول الإعدادي|الثاني الإعدادي/.test(title)) {
      return { officialCount: 18, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(g, subj, 90) : 90) };
    }
    if (g === "prep3" || /الثالث الإعدادي|الشهادة الإعدادية/.test(title)) {
      return { officialCount: 20, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(g, subj, 120) : 120) };
    }
    if (/^sec[1-2]/.test(g) || /الأول الثانوي|الثاني الثانوي/.test(title)) {
      return { officialCount: 20, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(g, subj, isHeavy ? 120 : 90) : (isHeavy ? 120 : 90)) };
    }
    if (/^sec3/.test(g) || /الثالث الثانوي|الشهادة الثانوية/.test(title)) {
      return { officialCount: 20, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(g, subj, isHeavy ? 180 : 120) : (isHeavy ? 180 : 120)) };
    }
    return { officialCount: 18, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(g, subj, 90) : 90) };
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
    if (window.AZHAR_EXAM_SCOPE) { ex = window.AZHAR_EXAM_SCOPE.apply(ex, gKey, subjName) || ex; }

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
            lessonId: q.lessonId || q.lesson_id || q["الدرس_id"] || "",
            lesson: q.lesson || q["الدرس"] || "",
            source: q.source || q["المصدر"] || "",
            difficulty: q.difficulty || q["الصعوبة"] || "",
            marks: q.marks || q["الدرجة"] || 1,
            rationale: rationaleStr,
            svg: q.svg || q["svg"] || ""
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
      if (!Array.isArray(target.fullQuestions) || target.fullQuestions.length < target.questions.length) {
        target.fullQuestions = target.questions.slice();
      }
      const seen = new Set(target.fullQuestions.map((item) => String(item.q || "").trim()));
      let addedAny = false;
      normalizedQs.forEach((nq) => {
        const key = String(nq.q || "").trim();
        if (key && !seen.has(key)) {
          target.fullQuestions.push(nq);
          target.questions.push(nq);
          seen.add(key);
          addedAny = true;
        }
      });
      if (addedAny) target.__pickedKey = "";
    } else {
      ex.questions = normalizedQs;
      ex.fullQuestions = normalizedQs.slice();
      ex.__pickedKey = "";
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

/*==AZHAR_ENGINE_V43==*/
(function () {
  var g = typeof window !== "undefined" ? window : globalThis;
  var HIST_PREFIX = "azhar_seen_qs_v43::";
  var committedThisRun = {};

  function newRunId() {
    return Date.now() + "-" + Math.random().toString(36).slice(2);
  }
  g.__AZHAR_PAGE_RUN_ID = g.__AZHAR_PAGE_RUN_ID || newRunId();

  function cleanId(raw) {
    return String(raw || "").trim().replace(/^(?:EXM|REL|B)-/i, "").toLowerCase();
  }

  function qKey(q) {
    if (!q || typeof q !== "object") return "";
    return String(q.id || (String(q.q || q["نص_السؤال"] || "").slice(0, 72))).trim();
  }

  function shuffle(arr) {
    var a = Array.isArray(arr) ? arr.slice() : [];
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  function shuffleOpts(q) {
    if (!q || typeof q !== "object") return q;
    var c = Object.assign({}, q);
    if (!Array.isArray(c.options) || c.options.length < 3) return c;
    var rawT = String(c.type || c["نوع_السؤال"] || "").trim();
    if (/صواب|خطأ|true_false/i.test(rawT)) return c;
    var ans = Number(c.answer);
    if (!Number.isInteger(ans) || ans < 0 || ans >= c.options.length) return c;
    var posRe = /(جميع|كل|لا\s*شيء|كلاهما|كلتاهما|مما\s*سبق|أ\s*و\s*ب|ب\s*و\s*ج|all\s+of\s+the\s+above|none\s+of\s+the\s+above|both\s+a)/i;
    for (var k = 0; k < c.options.length; k++) {
      if (posRe.test(String(c.options[k] || ""))) return c;
    }
    var pairs = c.options.map(function (text, idx) { return { text: text, ok: idx === ans }; });
    pairs = shuffle(pairs);
    c.options = pairs.map(function (p) { return p.text; });
    c.answer = pairs.findIndex(function (p) { return p.ok; });
    return c;
  }

  function getSpec(ex) {
    var gr = String((ex && ex.gradeKey) || "");
    var subj = String((ex && ex.subject) || "");
    var isHeavy = /رياضيات|فيزياء|كيمياء|أحياء|إنجليز|فرنس|تاريخ|جغرافيا|Math|Physics|Chemistry|Biology|English/i.test(subj);
    if (/^prim[1-3]$/.test(gr)) return { officialCount: 15, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(gr, subj, 60) : 60) };
    if (/^prim[4-5]$/.test(gr)) return { officialCount: 16, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(gr, subj, 60) : 60) };
    if (gr === "prim6") return { officialCount: 16, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(gr, subj, 90) : 90) };
    if (/^prep[1-2]$/.test(gr)) return { officialCount: 18, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(gr, subj, 90) : 90) };
    if (gr === "prep3") return { officialCount: 20, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(gr, subj, 120) : 120) };
    if (/^sec[1-2]/.test(gr)) return { officialCount: 20, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(gr, subj, isHeavy ? 120 : 90) : (isHeavy ? 120 : 90)) };
    if (/^sec3/.test(gr)) return { officialCount: 20, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(gr, subj, isHeavy ? 180 : 120) : (isHeavy ? 180 : 120)) };
    return { officialCount: 18, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(gr, subj, 90) : 90) };
  }

  function lessonKey(q) {
    var lid = String((q && (q.lessonId || q.lesson_id || q["الدرس_id"])) || "").trim();
    if (lid) return "id:" + lid;
    var lt = String((q && (q.lesson || q["الدرس"])) || "").trim();
    if (lt) return "name:" + lt;
    return "__none__";
  }

  function readHistory(examId) {
    var empty = { seen: [], lastIds: [], lastFirstLesson: "" };
    if (!examId) return empty;
    try {
      if (typeof g.localStorage === "undefined" || !g.localStorage) return empty;
      var raw = g.localStorage.getItem(HIST_PREFIX + cleanId(examId));
      if (!raw) return empty;
      var p = JSON.parse(raw);
      return {
        seen: Array.isArray(p.seen) ? p.seen : [],
        lastIds: Array.isArray(p.lastIds) ? p.lastIds : [],
        lastFirstLesson: String(p.lastFirstLesson || "")
      };
    } catch (_) { return empty; }
  }

  function writeHistory(examId, totalQuestions, pickedIds, firstLesson) {
    if (!examId || !Array.isArray(pickedIds) || !pickedIds.length) return;
    try {
      if (typeof g.localStorage === "undefined" || !g.localStorage) return;
      var key = HIST_PREFIX + cleanId(examId);
      var prev = readHistory(examId);
      var validMap = {};
      (totalQuestions || []).forEach(function (q) { validMap[qKey(q)] = true; });
      var totalUnique = Object.keys(validMap).length;
      var nextMap = {};
      prev.seen.forEach(function (id) { if (!totalUnique || validMap[id]) nextMap[id] = true; });
      pickedIds.forEach(function (id) { if (id) nextMap[id] = true; });
      var nextSeen = Object.keys(nextMap);
      if (totalUnique > 0 && nextSeen.length >= totalUnique) {
        nextSeen = pickedIds.slice();
      }
      g.localStorage.setItem(key, JSON.stringify({
        seen: nextSeen,
        lastIds: pickedIds.slice(),
        lastFirstLesson: String(firstLesson || "")
      }));
    } catch (_) {}
  }

  function shuffleLessonKeys(keys, avoidFirst) {
    var ks = shuffle(keys);
    if (ks.length > 1 && avoidFirst && ks[0] === avoidFirst) {
      var idx = 1 + Math.floor(Math.random() * (ks.length - 1));
      var tmp = ks[0]; ks[0] = ks[idx]; ks[idx] = tmp;
    }
    return ks;
  }

  function pickBalancedWithMeta(questions, targetCount, examId) {
    if (!Array.isArray(questions) || questions.length === 0) {
      return { questions: [], pickedIds: [], firstLesson: "" };
    }
    var hist = readHistory(examId);
    var seenSet = {};
    var lastSet = {};
    hist.seen.forEach(function (id) { seenSet[id] = true; });
    hist.lastIds.forEach(function (id) { lastSet[id] = true; });

    var byLessonAll = {};
    questions.forEach(function (q) {
      var lk = lessonKey(q);
      if (!byLessonAll[lk]) byLessonAll[lk] = [];
      byLessonAll[lk].push(q);
    });
    var keys = shuffleLessonKeys(Object.keys(byLessonAll), hist.lastFirstLesson);

    if (questions.length <= targetCount) {
      var allOut = [];
      keys.forEach(function (lk) {
        allOut = allOut.concat(shuffle(byLessonAll[lk]).map(shuffleOpts));
      });
      return {
        questions: allOut,
        pickedIds: allOut.map(qKey),
        firstLesson: keys[0] || ""
      };
    }

    var useAzharScale = questions.some(function (q) {
      return /جيد|متميز/.test(String((q && (q.difficulty || q["الصعوبة"])) || ""));
    });
    function tierOf(q) {
      var d = String((q && (q.difficulty || q["الصعوبة"])) || "");
      if (useAzharScale) {
        if (/متميز|صعب|hard/i.test(d)) return 2;
        if (/جيد/i.test(d)) return 1;
        return 0;
      }
      if (/صعب|متميز|hard/i.test(d)) return 2;
      if (/متوسط|جيد|medium/i.test(d)) return 1;
      return 0;
    }

    // Group by lesson -> tier -> [lastUsed, seenNotLast, unseen] so .pop() pulls unseen first
    var buckets = {};
    keys.forEach(function (lk) {
      var tRaw = [[], [], []];
      byLessonAll[lk].forEach(function (q) { tRaw[tierOf(q)].push(q); });
      buckets[lk] = tRaw.map(function (arr) {
        var u = [], s = [], l = [];
        arr.forEach(function (q) {
          var id = qKey(q);
          if (!seenSet[id]) u.push(q);
          else if (!lastSet[id]) s.push(q);
          else l.push(q);
        });
        return shuffle(l).concat(shuffle(s), shuffle(u));
      });
    });

    function prioOf(arr) {
      if (!arr.length) return -1;
      var id = qKey(arr[arr.length - 1]);
      if (!seenSet[id]) return 2;
      if (!lastSet[id]) return 1;
      return 0;
    }

    var q2 = Math.round(targetCount * 0.15);
    var q0 = Math.round(targetCount * 0.60);
    var q1 = Math.max(0, targetCount - q0 - q2);
    var quotas = [q0, q1, q2];
    var got = [0, 0, 0];
    var pickedByLesson = {};
    var pickedCount = 0;

    // 3 strict priority passes: 2=unseen, 1=seenNotLast, 0=lastUsed
    for (var minPrio = 2; minPrio >= 0 && pickedCount < targetCount; minPrio--) {
      while (pickedCount < targetCount) {
        var progressed = false;
        for (var i = 0; i < keys.length && pickedCount < targetCount; i++) {
          var lk = keys[i];
          var b = buckets[lk];
          var cand = [0, 1, 2].filter(function (t) { return prioOf(b[t]) === minPrio; });
          if (!cand.length) continue;
          cand.sort(function (a, c) {
            return (quotas[c] - got[c]) - (quotas[a] - got[a]);
          });
          var ch = cand[0];
          if (!pickedByLesson[lk]) pickedByLesson[lk] = [];
          pickedByLesson[lk].push(b[ch].pop());
          got[ch]++;
          pickedCount++;
          progressed = true;
        }
        if (!progressed) break;
      }
    }

    var usedKeys = keys.filter(function (lk) { return pickedByLesson[lk] && pickedByLesson[lk].length > 0; });
    if (usedKeys.length > 1 && hist.lastFirstLesson && usedKeys[0] === hist.lastFirstLesson) {
      var swIdx = 1 + Math.floor(Math.random() * (usedKeys.length - 1));
      var tmpK = usedKeys[0]; usedKeys[0] = usedKeys[swIdx]; usedKeys[swIdx] = tmpK;
    }
    var ordered = [];
    usedKeys.forEach(function (lk) {
      ordered = ordered.concat(shuffle(pickedByLesson[lk]).map(shuffleOpts));
    });

    return {
      questions: ordered,
      pickedIds: ordered.map(qKey),
      firstLesson: usedKeys[0] || ""
    };
  }

  function pickBalanced(questions, targetCount, examId) {
    return pickBalancedWithMeta(questions, targetCount, examId).questions;
  }

  function orderTopicsAndShuffleAll(questions, examId) {
    if (!Array.isArray(questions) || questions.length === 0) return [];
    var hist = readHistory(examId);
    var groups = {};
    questions.forEach(function (q) {
      var lk = lessonKey(q);
      if (!groups[lk]) groups[lk] = [];
      groups[lk].push(q);
    });
    var keys = shuffleLessonKeys(Object.keys(groups), hist.lastFirstLesson);
    var out = [];
    keys.forEach(function (lk) {
      out = out.concat(shuffle(groups[lk]).map(shuffleOpts));
    });
    return out;
  }

  function normalizeOne(ex, commitHistory) {
    if (!ex || !Array.isArray(ex.questions)) return ex;
    var loc = g.location || { pathname: "", search: "" };
    var params = new URLSearchParams(loc.search || "");
    var isRunner = /runner(?:\.html)?\/?$/i.test(loc.pathname || "");
    var mode = params.get("mode") || "training";
    var runId = String(g.__AZHAR_PAGE_RUN_ID || "0");
    var targetId = cleanId(params.get("exam") || params.get("id") || "");

    if (!Array.isArray(ex.fullQuestions) || ex.fullQuestions.length < ex.questions.length) {
      ex.fullQuestions = ex.questions.slice();
    }
    var spec = getSpec(ex);
    ex.officialCount = Math.min(spec.officialCount, ex.fullQuestions.length);
    ex.durationMin = spec.durationMin;

    var key = runId + "|" + mode + "|" + ex.fullQuestions.length + "|" + (isRunner ? "R" : "C");
    if (ex.__pickedKey !== key || ex.questions.length === 0) {
      if (isRunner && mode === "exam") {
        var res = pickBalancedWithMeta(ex.fullQuestions, ex.officialCount, ex.id);
        ex.questions = res.questions;
        ex.__pickedMeta = { pickedIds: res.pickedIds, firstLesson: res.firstLesson };
      } else if (isRunner) {
        ex.questions = orderTopicsAndShuffleAll(ex.fullQuestions, ex.id);
        ex.__pickedMeta = null;
      } else {
        ex.questions = ex.fullQuestions.slice();
        ex.__pickedMeta = null;
      }
      ex.__pickedKey = key;
    }

    if (commitHistory && isRunner && mode === "exam" && ex.__pickedMeta) {
      var cid = cleanId(ex.id);
      var isTarget = !targetId || targetId === cid;
      if (isTarget && !committedThisRun[cid]) {
        writeHistory(ex.id, ex.fullQuestions, ex.__pickedMeta.pickedIds, ex.__pickedMeta.firstLesson);
        committedThisRun[cid] = true;
      }
    }
    return ex;
  }

  function normalizeList(list) {
    if (!Array.isArray(list)) return list;
    for (var i = list.length - 1; i >= 0; i--) {
      var item = list[i];
      var src = item && (item.fullQuestions || item.questions);
      if (!Array.isArray(src) || src.length < 10) list.splice(i, 1);
    }
    list.forEach(function (ex) { normalizeOne(ex, false); });
    return list;
  }

  function applySingle(ex) {
    return normalizeOne(ex, true);
  }

  function resetRun() {
    g.__AZHAR_PAGE_RUN_ID = newRunId();
    committedThisRun = {};
  }

  g.AZHAR_V43_SHUFFLE = shuffle;
  g.AZHAR_V43_SHUFFLE_OPTS = shuffleOpts;
  g.AZHAR_V43_PICK_BALANCED = pickBalanced;
  g.AZHAR_V43_NORMALIZE = normalizeList;
  g.AZHAR_V43_APPLY_SINGLE = applySingle;
  g.AZHAR_V43_NEW_RUN = resetRun;
  // Backward-compatible aliases for lazy-db-loader.js and app.js
  g.AZHAR_V41_SHUFFLE = shuffle;
  g.AZHAR_V41_SHUFFLE_OPTS = shuffleOpts;
  g.AZHAR_V41_PICK_BALANCED = pickBalanced;
  g.AZHAR_V41_NORMALIZE = normalizeList;
  g.buildBalancedAzharQuestions = pickBalanced;
  g.AZHAR_NORMALIZE_EXAM_LIST = normalizeList;
  g.AZHAR_APPLY_SINGLE_SPEC = applySingle;
})();
/*==/AZHAR_ENGINE_V43==*/

/* ux-exam-scope-v2 */
(function () {
  if (window.__AZHAR_EXAM_SCOPE_V2__) return;
  window.__AZHAR_EXAM_SCOPE_V2__ = true;
  var TAGS = {};
  function put(prefix, paper, nums) {
    nums.split(" ").forEach(function (n) { if (n) TAGS["QST-" + prefix + "-" + n] = paper; });
  }
  put("S2A-NHW", "صرف", "066 067");
  put("S2A-NHW", "صرف نحو", "003 035 058");
  put("S2A-NHW", "نحو", "001 002 004 005 006 007 008 009 010 015 016 017 018 019 020 021 022 027 028 029 030 031 037 038 039 042 044 045 046 047 048 052 053 055 056 057 061 062 063 064 065 068 069 070 071");
  put("S2A-PSY", "منطق", "010 011 012 013 014 015 020 021 023 027 028 029 031 035 039 040 043 044 049 053 057 059 065 066");
  put("S2A-PSY", "نفس", "001 002 003 004 005 006 007 008 009 016 017 018 019 022 024 025 026 030 032 033 034 036 037 038 041 042 045 046 047 048 050 052 054 055 056 058 060 061 062 063 064 067 068 069 070");
  put("S2S-NHW", "صرف", "015 021 022 028 029 031 036 038 043 045 046 050 055 059 060 068 069 070");
  put("S2S-NHW", "صرف نحو", "005 017 018 032 033");
  put("S2S-NHW", "نحو", "001 002 003 004 006 007 008 009 010 011 012 013 016 019 023 024 025 026 030 035 037 040 041 042 044 047 048 051 052 053 056 057 058 061 062 063 064 065 066 067");
  put("S2S-ADB", "أدب", "001 002 003 004 005 006 007 008 009 010 011 012 015 016 017 018 019 020 024 027 035 037 038 039 042 044 046 047 052 053 056 061 062 063 064 065 066 068 069 070 071 072 101 102 103 104 105 106 107 108 109 110 111 112 113 114 115 116 117 118 119 120 121 122 123 124 125 126 127 128 130 131 132 133 134 135 136 137 138 139 140 141 142 143 144 145");
  var PLAN = {
    "2027-01-02": [
      { g: "sec2_sci", s: "النحو والصرف", p: "صرف" },
      { g: "sec2_art", s: "علم النفس والمنطق القديم", p: "نفس" }
    ],
    "2027-01-03": [
      { g: "sec2_art", s: "النحو والصرف", p: "صرف" }
    ],
    "2027-01-06": [
      { g: "sec2_art", s: "النحو والصرف", p: "نحو" },
      { g: "sec2_sci", s: "الأدب والنصوص والمطالعة", p: "أدب" }
    ],
    "2027-01-09": [
      { g: "sec2_sci", s: "النحو والصرف", p: "نحو" }
    ],
    "2027-01-10": [
      { g: "sec2_sci", s: "الأدب والنصوص والمطالعة", p: "مطالعة" }
    ],
    "2027-01-11": [
      { g: "sec2_art", s: "علم النفس والمنطق القديم", p: "منطق" }
    ]
  };
  var report = [];
  function qsParam(name) {
    try {
      var m = String(location.search || "").match(new RegExp("[?&]" + name + "=([^&]+)"));
      return m ? decodeURIComponent(m[1]) : null;
    } catch (e) { return null; }
  }
  function off() {
    if (qsParam("scope_off") === "1") return true;
    try { return !!(window.localStorage && localStorage.getItem("azhar_scope_off") === "1"); } catch (e) { return false; }
  }
  function localDate() {
    var ov = qsParam("scope_date");
    try { if (!ov && window.localStorage) ov = localStorage.getItem("azhar_scope_date"); } catch (e) {}
    if (ov && /^\d{4}-\d{2}-\d{2}$/.test(ov)) return ov;
    var d = new Date(), m = String(d.getMonth() + 1), day = String(d.getDate());
    if (m.length < 2) m = "0" + m;
    if (day.length < 2) day = "0" + day;
    return d.getFullYear() + "-" + m + "-" + day;
  }
  function has(qid, paper) {
    var t = TAGS[String(qid || "")];
    return !!t && (" " + t + " ").indexOf(" " + paper + " ") >= 0;
  }
  function hitFor(g, s) {
    var entries = PLAN[localDate()] || [];
    for (var i = 0; i < entries.length; i++) { if (entries[i].g === g && entries[i].s === s) return entries[i]; }
    return null;
  }
  function needFor(g, s) {
    try {
      if (typeof window.getAzharOfficialSpec === "function") {
        var sp = window.getAzharOfficialSpec({ gradeKey: g, subject: s });
        if (sp && sp.officialCount) return sp.officialCount;
      }
    } catch (e) {}
    return 20;
  }
  function label(p) {
    return p === "صرف" ? "ورقة الصرف" : (p === "نحو" ? "ورقة النحو" : (p === "نفس" ? "ورقة علم النفس" : (p === "منطق" ? "ورقة المنطق" : p)));
  }
  function apply(ex, g, s) {
    try {
      if (!ex || !Array.isArray(ex.questions) || off()) return ex;
      var hit = hitFor(g, s); if (!hit) return ex;
      var keep = ex.questions.filter(function (q) { return has(q && q.id, hit.p); });
      if (keep.length < needFor(g, s)) return ex;
      var note = label(hit.p) + " · لجنة " + localDate();
      var out = {};
      for (var k in ex) { if (Object.prototype.hasOwnProperty.call(ex, k)) out[k] = ex[k]; }
      out.questions = keep;
      if (Array.isArray(ex.fullQuestions)) out.fullQuestions = ex.fullQuestions.filter(function (q) { return has(q && q.id, hit.p); });
      var desc = String(ex.description || "");
      out.description = desc.indexOf(note) === 0 ? desc : (note + " — " + desc);
      return out;
    } catch (e) { return ex; }
  }
  function prune() {
    try {
      var list = window.EXAMS_DATA;
      if (!Array.isArray(list) || off()) return;
      for (var i = list.length - 1; i >= 0; i--) {
        var ex = list[i];
        if (!ex || !Array.isArray(ex.questions) || ex.questions.length === 0) continue;
        var g = String(ex.gradeKey || ""), s = String(ex.subject || "").trim();
        var hit = hitFor(g, s); if (!hit) continue;
        var keep = ex.questions.filter(function (q) { return has(q && q.id, hit.p); });
        var need = needFor(g, s);
        if (keep.length < need) {
          report.push({ id: ex.id, grade: g, paper: hit.p, kept: keep.length, need: need, held: true, date: localDate() });
          list.splice(i, 1);
        }
      }
    } catch (e) {}
  }
  function sweep() {
    var list = window.EXAMS_DATA; if (!Array.isArray(list)) return;
    for (var i = 0; i < list.length; i++) {
      var ex = list[i]; if (!ex) continue;
      var r = apply(ex, String(ex.gradeKey || ""), String(ex.subject || "").trim());
      if (r !== ex) list[i] = r;
    }
    prune();
  }
  function hookPush() {
    var list = window.EXAMS_DATA;
    if (!Array.isArray(list) || list.__azharScopePushHooked) return;
    var op = list.push;
    list.push = function () { var r = op.apply(this, arguments); setTimeout(prune, 0); return r; };
    list.__azharScopePushHooked = true;
  }
  window.AZHAR_EXAM_SCOPE = { tags: TAGS, plan: PLAN, report: report, apply: apply, prune: prune, sweep: sweep };
  function start() { hookPush(); sweep(); }
  if (window.AZHAR_DB_READY && typeof window.AZHAR_DB_READY.then === "function") {
    window.AZHAR_DB_READY.then(function () { setTimeout(start, 0); }).catch(function () {});
  } else { setTimeout(start, 0); }
})();
