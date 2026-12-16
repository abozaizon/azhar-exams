/* ==========================================================================
   محمّل شرائح قاعدة البيانات الكسول (Lazy Grade Chunk Loader v28)
   ========================================================================== */
(function () {
  if (window.__AZHAR_LAZY_DB_V28__) return;
  window.__AZHAR_LAZY_DB_V28__ = true;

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

  window.AZHAR_RELATIONAL_DB = window.AZHAR_RELATIONAL_DB || {
    grades: [], subjects: [], lessons: [], questions: [], exams: []
  };

  function resolveGradeAlias(raw) {
    const s = String(raw || "").trim();
    if (!s) return "";
    const low = s.toLowerCase();
    if (ALL_KEYS.includes(low)) return low;
    const up = s.toUpperCase();
    const byId = {
      "GRD-P1": "prim1", "GRD-P2": "prim2", "GRD-P3": "prim3",
      "GRD-P4": "prim4", "GRD-P5": "prim5", "GRD-P6": "prim6",
      "GRD-M1": "prep1", "GRD-M2": "prep2", "GRD-M3": "prep3",
      "GRD-S1": "sec1", "GRD-S1-BAC": "sec1",
      "GRD-S2-SCI": "sec2_sci", "GRD-S2-BAC": "sec2_sci", "GRD-S2-ART": "sec2_art",
      "GRD-S3-SCI": "sec3_sci", "GRD-S3-BAC": "sec3_sci", "GRD-S3-ART": "sec3_art"
    };
    if (byId[up]) return byId[up];
    if (s.includes("الأول الابتدائي")) return "prim1";
    if (s.includes("الثاني الابتدائي")) return "prim2";
    if (s.includes("الثالث الابتدائي")) return "prim3";
    if (s.includes("الرابع الابتدائي")) return "prim4";
    if (s.includes("الخامس الابتدائي")) return "prim5";
    if (s.includes("السادس الابتدائي")) return "prim6";
    if (s.includes("الأول الإعدادي")) return "prep1";
    if (s.includes("الثاني الإعدادي")) return "prep2";
    if (s.includes("الثالث الإعدادي") || s.includes("الشهادة الإعدادية")) return "prep3";
    if (s.includes("الأول الثانوي")) return "sec1";
    if (s.includes("الثاني الثانوي") && s.includes("أدبي")) return "sec2_art";
    if (s.includes("الثاني الثانوي")) return "sec2_sci";
    if (s.includes("الثالث الثانوي") && s.includes("أدبي")) return "sec3_art";
    if (s.includes("الثالث الثانوي")) return "sec3_sci";
    return "";
  }

  function detectSavedGradeKey() {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = resolveGradeAlias(params.get("grade"));
    if (fromUrl) return fromUrl;

    try {
      // فحص المفاتيح المعروفة أولاً ثم مسح كافة مفاتيح localStorage الخاصة بالبوابة
      const priorityKeys = [
        "azhar_grade_lock", "azhar_locked_grade", "azharLockedGrade",
        "azhar_selected_grade_v2", "azhar_selected_grade", "azhar_active_grade"
      ];
      for (const k of priorityKeys) {
        const hit = resolveGradeAlias(localStorage.getItem(k));
        if (hit) return hit;
      }
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || "";
        if (/azhar|grade|lock/i.test(k)) {
          const val = localStorage.getItem(k) || "";
          const hit = resolveGradeAlias(val);
          if (hit) return hit;
          try {
            const parsed = JSON.parse(val);
            if (parsed && typeof parsed === "object") {
              const nested = resolveGradeAlias(parsed.key || parsed.gradeKey || parsed.grade || parsed.id);
              if (nested) return nested;
            }
          } catch (_) {}
        }
      }
    } catch (e) {}

    return "prep1";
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
        const eid = "rel-" + String(sub.id).toLowerCase();
        grouped[sub.id] = {
          id: eid,
          subjectId: sub.id,
          gradeId: sub.الصف_id || "",
          title: `${sub.اسم_المادة} — ${sub.الصف} (${sub.المرحلة})`,
          grade: sub.الصف,
          gradeKey: gradeKey,
          stage: sub.المرحلة,
          track: sub.النوع || "عام",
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
    const key = resolveGradeAlias(gradeKey) || (ALL_KEYS.includes(gradeKey) ? gradeKey : "prep1");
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
    let targetKey = detectSavedGradeKey();

    try {
      const res = await fetch(`${BASE}database/grades/grades-index.json`);
      if (res.ok) {
        const idx = await res.json();
        window.AZHAR_GRADES_INDEX = idx;
        applyIndexStats(idx);
        if (examParam && idx.examToGrade && idx.examToGrade[examParam]) {
          targetKey = idx.examToGrade[examParam];
        }
      }
    } catch (e) {}

    await Promise.all([loadGradeChunk(targetKey), loadGradeChunk("general")]);

    if (examParam && Array.isArray(window.EXAMS_DATA)) {
      const found = window.EXAMS_DATA.some(
        (e) => e && (String(e.id).toLowerCase() === examParam || String(e.id).toLowerCase() === "rel-" + examParam)
      );
      if (!found) await loadAllGrades();
    }
  }

  const safetyTimeout = new Promise((r) => setTimeout(r, 4000));
  window.AZHAR_DB_READY = Promise.race([bootstrapLazyDB(), safetyTimeout]);

  window.AzharLazyDB = {
    loadGradeChunk,
    loadAllGrades,
    loadedChunks,
    ready: window.AZHAR_DB_READY
  };

  // في صفحات الكتالوج والمراجعة، بعد عرض الصف النشط فوراً، حمّل بقية الشرائح في الخلفية لعمل الفلاتر الشاملة
  window.AZHAR_DB_READY.then(() => {
    const p = window.location.pathname;
    if (/exams\.html|review\.html/i.test(p)) {
      setTimeout(() => {
        loadAllGrades().then(() => {
          const fg = document.getElementById("filterGrade") || document.getElementById("reviewGradeFilter");
          if (fg) fg.dispatchEvent(new Event("change", { bubbles: true }));
        });
      }, 300);
    }
  });

  window.addEventListener("azhar:gradechange", (e) => {
    const newKey = e && e.detail && e.detail.gradeKey;
    if (newKey) loadGradeChunk(newKey);
  });
})();
