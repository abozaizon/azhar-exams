/* ==========================================================================
   محمّل شرائح قاعدة البيانات الكسول (Lazy Grade Chunk Loader v30)
   ========================================================================== */
(function () {
  if (window.__AZHAR_LAZY_DB_V30__) return;
  window.__AZHAR_LAZY_DB_V30__ = true;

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

  function stripExamPrefix(id) {
    return String(id || "").trim().toLowerCase().replace(/^(?:rel-|b-)/, "");
  }

  window.AZHAR_FIND_EXAM = function (examId) {
    const list = Array.isArray(window.EXAMS_DATA) ? window.EXAMS_DATA : [];
    if (!list.length) return null;
    const raw = String(examId || "").trim().toLowerCase();
    const core = stripExamPrefix(raw);
    if (!raw) return list[0] || null;

    return (
      list.find((e) => e && String(e.id).toLowerCase() === raw) ||
      list.find((e) => e && stripExamPrefix(e.id) === core) ||
      list.find((e) => e && String(e.subjectId || "").toLowerCase() === core) ||
      null
    );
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
    const subById = Object.fromEntries((chunk.subjects || []).map((s) => [s.id, s]));
    const lesById = Object.fromEntries((chunk.lessons || []).map((l) => [l.id, l]));
    const grouped = {};

    (chunk.questions || []).forEach((q) => {
      const sid = q["المادة_id"] || q.subjectId;
      const sub = subById[sid];
      if (!sub) return;
      const les = lesById[q["الدرس_id"] || q.lessonId] || {};
      const key = sub.id;
      if (!grouped[key]) {
        const gKey = sub.gradeKey || gradeKey || "prep1";
        grouped[key] = {
          id: "rel-" + sub.id,
          subjectId: sub.id,
          gradeKey: gKey,
          title: (sub["اسم_المادة"] || sub.name || "") + " — " + (sub["الصف"] || sub.grade || ""),
          grade: sub["الصف"] || sub.grade || "",
          stage: sub["المرحلة"] || sub.stage || "",
          track: (sub["النوع"] || "") === "لغات"
            ? "لغات / مستوى رفيع"
            : (gKey.includes("sci") ? "علمي" : gKey.includes("art") ? "أدبي" : "عربي أزهري"),
          subject: sub["اسم_المادة"] || sub.name || "",
          term: les["الترم"] || "الترم الأول",
          durationMin: 20,
          description: "بنك الأسئلة العلائقي الموثق لعام 2026/2027 — مصنف حسب مستويات بلوم والصعوبة (60/25/15).",
          questions: []
        };
      }
      grouped[key].questions.push({
        id: q.id,
        type: q["نوع_السؤال"] || q.type || "mcq",
        q: q["نص_السؤال"] || q.q || "",
        options: Array.isArray(q["الاختيارات"]) ? q["الاختيارات"] : (Array.isArray(q.options) ? q.options : []),
        answer: q["فهرس_الصحيح"] !== undefined ? q["فهرس_الصحيح"] : (q.answer ?? 0),
        modelAnswer: q["الإجابة_النموذجية"] || q.modelAnswer || "",
        marks: q["الدرجة"] || q.marks || 1,
        bloom: q["مستوى_بلوم"] || q.bloom || "",
        difficulty: q["الصعوبة"] || q.difficulty || "",
        rationale: (q["سبب_الإجابة"] || q.rationale || "") +
          (q["نوع_السؤال"] ? " [" + q["نوع_السؤال"] + " • " + (q["مستوى_بلوم"] || "") + " • " + (q["الصعوبة"] || "") + " • " + (q["المصدر"] || "") + "]" : "")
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
      const existingIds = new Set(window.EXAMS_DATA.map((x) => x && stripExamPrefix(x.id)));
      newExams.forEach((ex) => {
        if (!existingIds.has(stripExamPrefix(ex.id))) {
          existingIds.add(stripExamPrefix(ex.id));
          window.EXAMS_DATA.push(ex);
        }
      });
    }
  }

  function fetchWithTimeout(url, ms) {
    if (typeof AbortController === "undefined") return fetch(url);
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, ms || 12000);
    return fetch(url, { signal: ctrl.signal }).then(
      function (res) { clearTimeout(timer); return res; },
      function (err) { clearTimeout(timer); throw err; }
    );
  }

  async function loadGradeChunk(gradeKey) {
    const key = resolveGradeAlias(gradeKey) || (ALL_KEYS.includes(gradeKey) ? gradeKey : "prep1");
    if (loadedChunks.has(key)) return true;
    if (inflight.has(key)) return inflight.get(key);

    const p = fetchWithTimeout(`${BASE}database/grades/${key}.json`)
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

  async function bootstrapLazyDB() {
    const params = new URLSearchParams(window.location.search);
    const examParam = String(params.get("exam") || params.get("id") || "").trim().toLowerCase();
    let targetKey = detectSavedGradeKey();

    try {
      const res = await fetchWithTimeout(`${BASE}database/grades/grades-index.json`, 5000);
      if (res.ok) {
        const idx = await res.json();
        window.AZHAR_GRADES_INDEX = idx;
        if (examParam && idx.examToGrade) {
          const matchedGrade = idx.examToGrade[examParam] || idx.examToGrade[stripExamPrefix(examParam)];
          if (matchedGrade) targetKey = matchedGrade;
        }
      }
    } catch (e) {}

    await Promise.all([loadGradeChunk(targetKey), loadGradeChunk("general")]);

    if (examParam && !window.AZHAR_FIND_EXAM(examParam)) {
      await loadAllGrades();
    }
  }

  const safetyTimeout = new Promise((r) => setTimeout(r, 5000));
  const bootP = bootstrapLazyDB().finally(function () {
    window.__AZHAR_DB_BOOT_DONE__ = true;
    window.dispatchEvent(new CustomEvent("azhar:bootstrapdone"));
  });
  window.AZHAR_DB_READY = Promise.race([bootP, safetyTimeout]);

  window.AzharLazyDB = {
    loadGradeChunk,
    loadAllGrades,
    loadedChunks,
    ready: window.AZHAR_DB_READY
  };

  window.AZHAR_DB_READY.then(() => {
    const p = window.location.pathname;
    if (/exams\.html|review\.html/i.test(p)) {
      setTimeout(loadAllGrades, 250);
    }
  });

  window.addEventListener("azhar:gradechange", (e) => {
    const newKey = e && e.detail && e.detail.gradeKey;
    if (newKey) loadGradeChunk(newKey);
  });
})();


/* === AZHAR_OFFICIAL_BLUEPRINT_2027 (مواصفات الورقة الامتحانية الرسمية في mode=exam) === */
(function () {
  if (window.__AZHAR_BLUEPRINT_2027__) return;
  window.__AZHAR_BLUEPRINT_2027__ = true;

  const STAGE_SPECS = {
    prim1: { count: 15, durationMin: 45 },
    prim2: { count: 15, durationMin: 45 },
    prim3: { count: 15, durationMin: 60 },
    prim4: { count: 16, durationMin: 60 },
    prim5: { count: 16, durationMin: 60 },
    prim6: { count: 16, durationMin: 90 },
    prep1: { count: 18, durationMin: 90 },
    prep2: { count: 18, durationMin: 90 },
    prep3: { count: 20, durationMin: 120 },
    sec1:  { count: 20, durationMin: 90 },
    sec2_sci: { count: 20, durationMin: 120 },
    sec2_art: { count: 20, durationMin: 120 },
    sec3_sci: { count: 20, durationMin: 150 },
    sec3_art: { count: 20, durationMin: 150 }
  };

  function shuffleOptionsSafely(q) {
    if (!Array.isArray(q.options) || q.options.length < 2 || typeof q.answer !== "number") return q;
    const tagged = q.options.map((txt, idx) => ({ txt, ok: idx === q.answer }));
    for (let i = tagged.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [tagged[i], tagged[j]] = [tagged[j], tagged[i]];
    }
    return Object.assign({}, q, {
      options: tagged.map((x) => x.txt),
      answer: Math.max(0, tagged.findIndex((x) => x.ok))
    });
  }

  function applyOfficialBlueprintIfExamMode() {
    const isRunner = /runner\.html/i.test(window.location.pathname);
    const params = new URLSearchParams(window.location.search);
    if (!isRunner || params.get("mode") !== "exam") return;

    const examParam = params.get("exam") || params.get("id") || "";
    const exam = window.AZHAR_FIND_EXAM ? window.AZHAR_FIND_EXAM(examParam) : null;
    if (!exam || !Array.isArray(exam.questions) || exam.__blueprintApplied) return;

    const spec = STAGE_SPECS[exam.gradeKey] || { count: 20, durationMin: 90 };
    const dbExams = (window.AZHAR_RELATIONAL_DB && Array.isArray(window.AZHAR_RELATIONAL_DB.exams))
      ? window.AZHAR_RELATIONAL_DB.exams
      : [];
    const matchedDbSpec = dbExams.find((row) =>
      row && ((row["الصف"] && exam.grade && exam.grade.includes(row["الصف"])) || (row["المرحلة"] && exam.stage && exam.stage.includes(row["المرحلة"])))
    );

    const targetCount = Number((matchedDbSpec && matchedDbSpec["عدد_الأسئلة"]) || spec.count);
    const targetMins = Number((matchedDbSpec && matchedDbSpec["الزمن_بالدقائق"]) || spec.durationMin);

    if (exam.questions.length > targetCount) {
      // سحب عينة متوازنة من كامل وحدات المنهج مع الحفاظ على التوزيع النسبي
      const step = exam.questions.length / targetCount;
      const picked = [];
      for (let i = 0; i < targetCount; i++) {
        const idx = Math.min(exam.questions.length - 1, Math.floor(i * step));
        picked.push(shuffleOptionsSafely(exam.questions[idx]));
      }
      exam.questions = picked;
    } else {
      exam.questions = exam.questions.map(shuffleOptionsSafely);
    }

    exam.durationMin = targetMins;
    exam.__blueprintApplied = true;
  }

  if (window.AZHAR_DB_READY && typeof window.AZHAR_DB_READY.then === "function") {
    window.AZHAR_DB_READY.then(applyOfficialBlueprintIfExamMode);
  }
  window.addEventListener("azhar:dbloaded", applyOfficialBlueprintIfExamMode);
})();
