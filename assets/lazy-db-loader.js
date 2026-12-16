/* ==========================================================================
   محمّل شرائح قاعدة البيانات الكسول (Lazy Grade Chunk Loader v25)
   يحمّل شريحة الصف الدراسي المطلوب فقط (~600 KB) بدلاً من 10.18 MB دفعة واحدة
   ========================================================================== */
(function () {
  if (window.__AZHAR_LAZY_DB_V25__) return;
  window.__AZHAR_LAZY_DB_V25__ = true;

  const isSub = window.location.pathname.replace(/\\/g, "/").includes("/exams/");
  const BASE = isSub ? "../" : "./";

  const ALL_KEYS = [
    "prim1", "prim2", "prim3", "prim4", "prim5", "prim6",
    "prep1", "prep2", "prep3",
    "sec1", "sec2_sci", "sec2_art", "sec3_sci", "sec3_art", "general"
  ];

  const loadedChunks = new Set();
  const inflight = new Map();
  const seenGradeIds = new Set();
  const seenSubIds = new Set();
  const seenLessonIds = new Set();
  const seenQuestionIds = new Set();
  const seenExamIds = new Set();

  window.AZHAR_RELATIONAL_DB = window.AZHAR_RELATIONAL_DB || {
    grades: [],
    subjects: [],
    lessons: [],
    questions: [],
    exams: []
  };

  function inferGradeFromExamId(examId) {
    const s = String(examId || "").toLowerCase();
    if (!s) return "";
    if (/(?:^|[-_])(prim1|p1)(?:[-_]|$)/.test(s)) return "prim1";
    if (/(?:^|[-_])(prim2|p2)(?:[-_]|$)/.test(s)) return "prim2";
    if (/(?:^|[-_])(prim3|p3)(?:[-_]|$)/.test(s)) return "prim3";
    if (/(?:^|[-_])(prim4|p4)(?:[-_]|$)/.test(s)) return "prim4";
    if (/(?:^|[-_])(prim5|p5)(?:[-_]|$)/.test(s)) return "prim5";
    if (/(?:^|[-_])(prim6|p6)(?:[-_]|$)/.test(s)) return "prim6";
    if (/(?:^|[-_])(prep1|m1)(?:[-_]|$)/.test(s)) return "prep1";
    if (/(?:^|[-_])(prep2|m2)(?:[-_]|$)/.test(s)) return "prep2";
    if (/(?:^|[-_])(prep3|m3)(?:[-_]|$)/.test(s)) return "prep3";
    if (/(?:^|[-_])(sec1|s1)(?:[-_]|$)/.test(s)) return "sec1";
    if (/(?:sec2[-_]?art|s2[-_]?art)/.test(s)) return "sec2_art";
    if (/(?:sec2|s2)/.test(s)) return "sec2_sci";
    if (/(?:sec3[-_]?art|s3[-_]?art)/.test(s)) return "sec3_art";
    if (/(?:sec3|s3)/.test(s)) return "sec3_sci";
    return "";
  }

  function detectInitialGradeKey() {
    const params = new URLSearchParams(window.location.search);
    const qGrade = params.get("grade");
    if (qGrade && ALL_KEYS.includes(qGrade)) return qGrade;

    const fromExam = inferGradeFromExamId(params.get("exam") || params.get("id"));
    if (fromExam) return fromExam;

    try {
      const saved =
        localStorage.getItem("azhar_selected_grade_v2") ||
        localStorage.getItem("azhar_locked_grade") ||
        localStorage.getItem("azhar_selected_grade");
      if (saved && ALL_KEYS.includes(saved)) return saved;
    } catch (e) {}

    return "sec2_sci";
  }

  function convertChunkToExams(chunk, gradeKey) {
    const subMap = Object.fromEntries((chunk.subjects || []).map((s) => [s.id, s]));
    const lesMap = Object.fromEntries((chunk.lessons || []).map((l) => [l.id, l]));
    const grouped = {};

    (chunk.questions || []).forEach((q) => {
      const sid = q.المادة_id || q.subjectId;
      const sub = subMap[sid];
      const les = lesMap[q.الدرس_id || q.lessonId];
      if (!sub) return;
      if (!grouped[sub.id]) {
        grouped[sub.id] = {
          id: "rel-" + String(sub.id).toLowerCase(),
          title: `${sub.اسم_المادة} — ${sub.الصف} (${sub.المرحلة})`,
          grade: sub.الصف,
          gradeKey: gradeKey,
          stage: sub.المرحلة,
          track: sub.النوع,
          subject: sub.اسم_المادة,
          term: les ? les.الترم : "الترم الأول",
          durationMin: 30,
          description: `بنك أسئلة مصنف وفق بلوم ومستوى الصعوبة — ${sub.اسم_المادة} (${sub.الصف}).`,
          questions: []
        };
      }
      grouped[sub.id].questions.push({
        id: q.id,
        lesson: les ? les.عنوان_الدرس : "",
        q: q.نص_السؤال || q.q,
        type: q.نوع_السؤال || q.type || "اختيار من متعدد",
        questionType: q.نوع_السؤال || q.type || "اختيار من متعدد",
        bloom: q.مستوى_بلوم || "",
        difficulty: q.الصعوبة || "متوسط",
        points: q.الدرجة || 1,
        options: q.options || [q.الإجابة_النموذجية],
        answer: typeof q.correct === "number" ? q.correct : (typeof q.answer === "number" ? q.answer : 0),
        rationale: q.rationale || `${q.الإجابة_النموذجية || ""} — [المرجع: ${q.المصدر || "قطاع المعاهد الأزهرية"}]`
      });
    });

    return Object.values(grouped);
  }

  function mergeChunkIntoGlobalDB(chunk, gradeKey) {
    const db = window.AZHAR_RELATIONAL_DB;

    (chunk.grades || []).forEach((g) => {
      if (!seenGradeIds.has(g.id)) {
        seenGradeIds.add(g.id);
        db.grades.push(g);
      }
    });
    (chunk.subjects || []).forEach((s) => {
      if (!seenSubIds.has(s.id)) {
        seenSubIds.add(s.id);
        db.subjects.push(s);
      }
    });
    (chunk.lessons || []).forEach((l) => {
      if (!seenLessonIds.has(l.id)) {
        seenLessonIds.add(l.id);
        db.lessons.push(l);
      }
    });
    (chunk.questions || []).forEach((q) => {
      if (!seenQuestionIds.has(q.id)) {
        seenQuestionIds.add(q.id);
        db.questions.push(q);
      }
    });
    (chunk.exams || []).forEach((e) => {
      if (!seenExamIds.has(e.id)) {
        seenExamIds.add(e.id);
        db.exams.push(e);
      }
    });

    const newExams = convertChunkToExams(chunk, gradeKey);
    if (typeof window.AZHAR_REGISTER_BANK === "function") {
      window.AZHAR_REGISTER_BANK(newExams);
    } else {
      window.EXAMS_DATA = Array.isArray(window.EXAMS_DATA) ? window.EXAMS_DATA : [];
      const existingIds = new Set(window.EXAMS_DATA.map((x) => x && x.id));
      newExams.forEach((ex) => {
        if (!existingIds.has(ex.id)) {
          existingIds.add(ex.id);
          window.EXAMS_DATA.push(ex);
        }
      });
    }
  }

  function triggerUIRefresh(gradeKey) {
    window.dispatchEvent(new CustomEvent("azhar:dbloaded", { detail: { gradeKey } }));

    // تحديث فلاتر صفحة الاختبارات أو المراجعة إن وجدت
    ["filterGrade", "reviewGradeFilter"].forEach((id) => {
      const sel = document.getElementById(id);
      if (sel) sel.dispatchEvent(new Event("change", { bubbles: true }));
    });

    // إذا كانت صفحة المشغّل لم تعرض الأسئلة بعد بسبب وصول البيانات غير المتزامن، أعد تهيئتها
    const isRunner = /runner\.html/i.test(window.location.pathname);
    if (isRunner) {
      const hasRendered = document.querySelector(".option-btn, .q-item, #quizTitle");
      const notFoundText = (document.body.textContent || "").includes("لم يتم العثور");
      if ((!hasRendered || notFoundText) && !sessionStorage.getItem("azhar_runner_chunk_ready")) {
        sessionStorage.setItem("azhar_runner_chunk_ready", "1");
        window.location.reload();
        return;
      }
      sessionStorage.removeItem("azhar_runner_chunk_ready");
    }
  }

  async function loadGradeChunk(gradeKey) {
    const key = ALL_KEYS.includes(gradeKey) ? gradeKey : "sec2_sci";
    if (loadedChunks.has(key)) return true;
    if (inflight.has(key)) return inflight.get(key);

    const p = fetch(`${BASE}database/grades/${key}.json`)
      .then((res) => {
        if (!res.ok) throw new Error("Chunk HTTP " + res.status);
        return res.json();
      })
      .then((chunk) => {
        mergeChunkIntoGlobalDB(chunk, key);
        loadedChunks.add(key);
        inflight.delete(key);
        triggerUIRefresh(key);
        return true;
      })
      .catch(() => {
        inflight.delete(key);
        return false;
      });

    inflight.set(key, p);
    return p;
  }

  async function loadAllGrades() {
    await Promise.all(ALL_KEYS.map((k) => loadGradeChunk(k)));
  }

  async function loadIndexStats() {
    try {
      const res = await fetch(`${BASE}database/grades/grades-index.json`);
      if (!res.ok) return;
      const idx = await res.json();
      window.AZHAR_GRADES_INDEX = idx;
      const applyStats = () => {
        const mEl = document.getElementById("statModelsHome");
        const qEl = document.getElementById("statQuestionsHome");
        if (mEl && idx.totalSubjects) mEl.textContent = Number(idx.totalSubjects).toLocaleString("en-US");
        if (qEl && idx.totalQuestions) qEl.textContent = Number(idx.totalQuestions).toLocaleString("en-US") + "+";
        document.querySelectorAll(".stat-card").forEach((card) => {
          const valEl = card.querySelector(".stat-value");
          const lblEl = card.querySelector(".stat-label");
          if (!valEl || !lblEl) return;
          const lbl = lblEl.textContent || "";
          if (idx.totalSubjects && lbl.includes("نموذج")) valEl.textContent = Number(idx.totalSubjects).toLocaleString("en-US");
          if (idx.totalQuestions && lbl.includes("سؤال")) valEl.textContent = Number(idx.totalQuestions).toLocaleString("en-US");
        });
      };
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", applyStats);
      } else {
        applyStats();
      }
    } catch (e) {}
  }

  window.AzharLazyDB = {
    loadGradeChunk,
    loadAllGrades,
    loadedChunks
  };

  // بدء التحميل الفوري لشريحة الصف النشط + الشريحة العامة + الفهرس الخفيف
  const initialKey = detectInitialGradeKey();
  loadIndexStats();
  Promise.all([loadGradeChunk(initialKey), loadGradeChunk("general")]).then(() => {
    // في صفحة المشغّل، إذا كان رابط الاختبار لصف آخر غير المحفوظ، حمّل بقية الشرائح احتياطياً
    const params = new URLSearchParams(window.location.search);
    const examId = params.get("exam") || params.get("id");
    if (examId && Array.isArray(window.EXAMS_DATA)) {
      const exists = window.EXAMS_DATA.some((e) => e && String(e.id) === String(examId));
      if (!exists) loadAllGrades();
    }
  });

  // الاستماع لتغيير الصف من المستخدم في أي مكان بالمنصة
  window.addEventListener("azhar:gradechange", (e) => {
    const newKey = e && e.detail && e.detail.gradeKey;
    if (newKey) loadGradeChunk(newKey);
  });

  document.addEventListener("DOMContentLoaded", () => {
    ["filterGrade", "reviewGradeFilter", "heroGradeSelect"].forEach((id) => {
      const sel = document.getElementById(id);
      if (!sel) return;
      sel.addEventListener("change", () => {
        if (!sel.value) loadAllGrades();
        else loadGradeChunk(sel.value);
      });
    });
  });
})();
