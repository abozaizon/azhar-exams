/* ==========================================================================
   محمّل شرائح قاعدة البيانات الكسول (Lazy Grade Chunk Loader v27)
   ========================================================================== */
(function () {
  if (window.__AZHAR_LAZY_DB_V27__) return;
  window.__AZHAR_LAZY_DB_V27__ = true;

  const isSub = window.location.pathname.replace(/\\/g, "/").includes("/exams/");
  const BASE = isSub ? "../" : "./";

  const ALL_KEYS = [
    "prim1", "prim2", "prim3", "prim4", "prim5", "prim6",
    "prep1", "prep2", "prep3",
    "sec1", "sec2_sci", "sec2_art", "sec3_sci", "sec3_art", "general"
  ];

  const loadedChunks = new Set();
  const inflight = new Map();
  const seenIds = { grades: new Set(), subjects: new Set(), lessons: new Set(), questions: new Set(), exams: new Set() };
  let useLowercaseId = true;

  window.AZHAR_RELATIONAL_DB = window.AZHAR_RELATIONAL_DB || {
    grades: [], subjects: [], lessons: [], questions: [], exams: []
  };

  function getSavedGradeKey() {
    const params = new URLSearchParams(window.location.search);
    const qGrade = params.get("grade");
    if (qGrade && ALL_KEYS.includes(qGrade)) return qGrade;
    try {
      const saved =
        localStorage.getItem("azhar_locked_grade") ||
        localStorage.getItem("azhar_selected_grade_v2") ||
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
        const eid = "rel-" + (useLowercaseId ? String(sub.id).toLowerCase() : String(sub.id));
        grouped[sub.id] = {
          id: eid,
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
        options: Array.isArray(q.options) ? q.options : (Array.isArray(q.الاختيارات) ? q.الاختيارات : [q.الإجابة_النموذجية || ""]),
        answer: typeof q.correct === "number" ? q.correct : (typeof q.answer === "number" ? q.answer : (typeof q.فهرس_الصحيح === "number" ? q.فهرس_الصحيح : 0)),
        rationale: q.rationale || q.سبب_الإجابة || `${q.الإجابة_النموذجية || ""} — [المرجع: ${q.المصدر || "قطاع المعاهد الأزهرية"}]`
      });
    });

    return Object.values(grouped);
  }

  function mergeChunkIntoGlobalDB(chunk, gradeKey) {
    const db = window.AZHAR_RELATIONAL_DB;
    ["grades", "subjects", "lessons", "questions", "exams"].forEach((tbl) => {
      (chunk[tbl] || []).forEach((row) => {
        const rid = row && row.id;
        if (!rid || !seenIds[tbl].has(rid)) {
          if (rid) seenIds[tbl].add(rid);
          db[tbl].push(row);
        }
      });
    });

    const newExams = convertChunkToExams(chunk, gradeKey);
    if (typeof window.AZHAR_REGISTER_BANK === "function") {
      window.AZHAR_REGISTER_BANK(newExams);
    } else {
      window.EXAMS_DATA = Array.isArray(window.EXAMS_DATA) ? window.EXAMS_DATA : [];
      const existingIds = new Set(window.EXAMS_DATA.map((x) => x && String(x.id).toLowerCase()));
      newExams.forEach((ex) => {
        if (!existingIds.has(String(ex.id).toLowerCase())) {
          existingIds.add(String(ex.id).toLowerCase());
          window.EXAMS_DATA.push(ex);
        }
      });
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
        window.dispatchEvent(new CustomEvent("azhar:dbloaded", { detail: { gradeKey: key } }));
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

  function applyIndexStats(idx) {
    if (!idx) return;
    const apply = () => {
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
      document.addEventListener("DOMContentLoaded", apply);
    } else {
      apply();
    }
  }

  async function bootstrapLazyDB() {
    const params = new URLSearchParams(window.location.search);
    const examParam = String(params.get("exam") || params.get("id") || "").trim().toLowerCase();
    let targetKey = getSavedGradeKey();

    try {
      const res = await fetch(`${BASE}database/grades/grades-index.json`);
      if (res.ok) {
        const idx = await res.json();
        window.AZHAR_GRADES_INDEX = idx;
        if (typeof idx.useLowercaseId === "boolean") useLowercaseId = idx.useLowercaseId;
        applyIndexStats(idx);
        if (examParam && idx.examToGrade && idx.examToGrade[examParam]) {
          targetKey = idx.examToGrade[examParam];
        }
      }
    } catch (e) {}

    await Promise.all([loadGradeChunk(targetKey), loadGradeChunk("general")]);

    // إذا كان رابط الامتحان لا يزال غير موجود في الشريحة المحمّلة، حمّل بقية الشرائح فوراً قبل عرض الصفحة
    if (examParam && Array.isArray(window.EXAMS_DATA)) {
      const found = window.EXAMS_DATA.some(
        (e) => e && (String(e.id).toLowerCase() === examParam || String(e.id).toLowerCase() === "rel-" + examParam)
      );
      if (!found) {
        await loadAllGrades();
      }
    }
  }

  // وعد ينتظره app.js قبل بناء الكتالوج أو مشغّل الامتحان (بحد أقصى 4 ثوانٍ)
  const safetyTimeout = new Promise((r) => setTimeout(r, 4000));
  window.AZHAR_DB_READY = Promise.race([bootstrapLazyDB(), safetyTimeout]);

  window.AzharLazyDB = {
    loadGradeChunk,
    loadAllGrades,
    loadedChunks,
    ready: window.AZHAR_DB_READY
  };

  window.addEventListener("azhar:gradechange", (e) => {
    const newKey = e && e.detail && e.detail.gradeKey;
    if (newKey) loadGradeChunk(newKey);
  });

  document.addEventListener("DOMContentLoaded", () => {
    ["filterGrade", "reviewGradeFilter", "heroGradeSelect"].forEach((id) => {
      const sel = document.getElementById(id);
      if (!sel) return;
      sel.addEventListener("change", () => {
        if (!sel.value) {
          loadAllGrades().then(() => sel.dispatchEvent(new Event("azhar:refresh", { bubbles: true })));
        } else {
          loadGradeChunk(sel.value).then(() => sel.dispatchEvent(new Event("azhar:refresh", { bubbles: true })));
        }
      });
    });
  });
})();
