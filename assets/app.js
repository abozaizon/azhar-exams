// Western digits enforced for exam counts (en-US) and certificate dates (en-GB).
(function () {
  const isSubPage = window.location.pathname.replace(/\\/g, "/").includes("/exams/");
  const BASE = isSubPage ? "../" : "./";

  function getQueryParam(name) {
    try {
      return new URLSearchParams(window.location.search).get(name) || "";
    } catch (e) {
      return "";
    }
  }

  function esc(str) {
    if (typeof window.escapeText === "function") return window.escapeText(str);
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function norm(str) {
    if (typeof window.normalizeArabic === "function") return window.normalizeArabic(str);
    return String(str || "").trim().toLowerCase();
  }

  const GRADE_MAP = {
    "prep1": "الأول الإعدادي",
    "prep2": "الثاني الإعدادي",
    "prep3": "الثالث الإعدادي",
    "sec1": "الأول الثانوي",
    "sec2_sci": "الثاني الثانوي علمي",
    "sec2_art": "الثاني الثانوي أدبي",
    "sec3_sci": "الثالث الثانوي علمي",
    "sec3_art": "الثالث الثانوي أدبي"
  };

  function resolveGradeKey(raw) {
    if (!raw) return "";
    if (GRADE_MAP[raw]) return raw;
    const n = norm(raw);
    for (const [k, label] of Object.entries(GRADE_MAP)) {
      if (norm(label).includes(n) || n.includes(norm(label))) return k;
    }
    if (n.includes("اعدادي")) return "prep3";
    return "";
  }

  // شريط التنقل الموحد (يدعم #siteHeader و #siteHeaderMount)
  function mountHeader() {
    const host = document.getElementById("siteHeader") || document.getElementById("siteHeaderMount");
    if (!host) return;
    const navItems = [
      { key: "home", label: "الرئيسية", href: BASE + "index.html" },
      { key: "exams", label: "بنك الاختبارات", href: BASE + "exams.html" },
      { key: "schedule", label: "جدول الامتحانات", href: BASE + "schedule.html" },
      { key: "review", label: "مراجعة شاملة", href: BASE + "review.html" },
      { key: "mistakes", label: "أخطاء شائعة", href: BASE + "mistakes.html" },
      { key: "game", label: "العب وافهم", href: BASE + "game.html" },
      { key: "resources", label: "المراجع والمختبرات", href: BASE + "resources.html" },
      { key: "suggest", label: "💡 المقترحات", href: BASE + "resources.html#suggest" }
    ];
    const path = window.location.pathname;
    const currentGrade = resolveGradeKey(getQueryParam("grade"));

    host.innerHTML = `
      <header class="site-header">
        <div class="container header-inner">
          <a class="brand" href="${BASE}index.html">
            <span class="brand-logo">أز</span>
            <span>بوابة اختبارات الأزهر</span>
            <span class="brand-badge">2026 / 2027</span>
          </a>

          <button type="button" class="mobile-nav-toggle" id="mobileNavToggle" aria-expanded="false" aria-label="فتح القائمة">
            ☰ القائمة
          </button>

          <nav class="main-nav" id="mainNavLinks" aria-label="التنقل الرئيسي">
            ${navItems.map((item) => {
              const filePart = item.href.split("#")[0].replace(BASE, "");
              const active = path.endsWith(filePart) ? " active" : "";
              return `<a class="nav-link${active}" href="${item.href}">${item.label}</a>`;
            }).join("")}
            <select id="headerGradeSelect" class="header-grade-select" aria-label="انتقال سريع للصف">
              <option value="">اختر الصف...</option>
              ${Object.entries(GRADE_MAP).map(([k, label]) =>
                `<option value="${k}"${currentGrade === k ? " selected" : ""}>${label}</option>`
              ).join("")}
            </select>
          </nav>
        </div>
      </header>
    `;

    const toggleBtn = document.getElementById("mobileNavToggle");
    const navEl = document.getElementById("mainNavLinks");
    if (toggleBtn && navEl) {
      toggleBtn.addEventListener("click", () => {
        const open = navEl.classList.toggle("is-open");
        toggleBtn.setAttribute("aria-expanded", String(open));
      });
    }

    const gradeJump = document.getElementById("headerGradeSelect");
    if (gradeJump) {
      gradeJump.addEventListener("change", () => {
        if (gradeJump.value) {
          window.location.href = `${BASE}exams.html?grade=${encodeURIComponent(gradeJump.value)}`;
        }
      });
    }
  }

  function mountFooter() {
    const host = document.getElementById("siteFooter") || document.getElementById("siteFooterMount");
    if (!host) return;
    host.innerHTML = `
      <div class="container" style="margin-bottom:1rem;">
        <div class="visitor-bar">
          <div class="visitor-metrics">
            <span class="visitor-pill">إجمالي الزيارات (مرتبط بـ Google Sheets): <strong id="totalVisitsCount">14,820</strong></span>
            <span class="visitor-pill">زيارات اليوم: <strong id="todayVisitsCount">1</strong></span>
            <span style="color:var(--text-muted); font-size:0.84rem;">آخر زيارة: <strong id="lastVisitTime">الآن</strong></span>
          </div>
          <a class="btn btn-outline btn-sm" href="${BASE}index.html#suggestionsSection">💡 إرسال مقترح</a>
        </div>
      </div>
      <footer class="site-footer">
        <div class="container">
          <p style="font-weight:700; margin-bottom:0.35rem;">بوابة اختبارات الأزهر الشريف التفاعلية — جميع المراحل الإعدادية والثانوية واللغات</p>
          <p style="opacity:0.85; font-size:0.84rem;">تعمل بتقنية PWA دون إنترنت بعد الزيارة الأولى • محدّثة وفق ضوابط العام الدراسي 2026 / 2027</p>
        </div>
      </footer>
    `;
  }

  // دالة التسجيل التي تستدعيها ملفات assets/bank/*.js (كانت غير معرّفة فتتعطل كل البنوك).
  // كل ملف يُسجَّل تحت مفتاح الصف المأخوذ من اسمه، مثل prep1 أو sec2_sci.
  window.AZHAR_BANKS = window.AZHAR_BANKS || {};
  window.AZHAR_REGISTER_BANK = function (items) {
    let gradeKey = "";
    const current = document.currentScript;
    if (current && current.src) {
      gradeKey = current.src.split("/").pop().replace(/\.js.*$/, "");
    }
    if (!GRADE_MAP[gradeKey] && Array.isArray(items) && items[0] && items[0].bankFile) {
      gradeKey = String(items[0].bankFile).split("/").pop().replace(/\.js$/, "");
    }
    if (!GRADE_MAP[gradeKey] || !Array.isArray(items)) {
      console.warn("AZHAR_REGISTER_BANK: صف غير معروف", gradeKey);
      return;
    }
    window.AZHAR_BANKS[gradeKey] = (window.AZHAR_BANKS[gradeKey] || []).concat(items);
  };

  // التحميل الديناميكي لملف بنك الصف المطلوب
  const loadedBanks = new Set();
  function loadBankScript(gradeKey) {
    return new Promise((resolve) => {
      if (!gradeKey || !GRADE_MAP[gradeKey] || loadedBanks.has(gradeKey)) {
        resolve();
        return;
      }
      const script = document.createElement("script");
      script.src = `${BASE}assets/bank/${gradeKey}.js`;
      script.onload = () => {
        loadedBanks.add(gradeKey);
        resolve();
      };
      script.onerror = () => {
        loadedBanks.add(gradeKey);
        resolve();
      };
      document.head.appendChild(script);
    });
  }

  // جمع كافة الاختبارات من EXAMS_DATA (lexically or on window) و AZHAR_BANKS و BANK_*
  function collectAllExams() {
    const list = [];
    const seen = new Set();
    const pushExam = (ex, fallbackGradeKey) => {
      if (!ex || typeof ex !== "object") return;
      const id = String(ex.id || ex.examId || ex.slug || `${fallbackGradeKey}-${list.length}`);
      if (seen.has(id)) return;
      seen.add(id);
      const gKey = ex.gradeKey || fallbackGradeKey || resolveGradeKey(ex.grade || "");
      const gradeLabel = ex.grade || GRADE_MAP[gKey] || "عام";
      // تحديث 2026/2027: استبعاد الأحياء للصف الثاني الثانوي علمي
      if (gKey === "sec2_sci" && norm(ex.subject || ex.title || "").includes("احياء")) {
        return;
      }
      list.push({
        ...ex,
        id,
        gradeKey: gKey,
        grade: gradeLabel,
        subject: ex.subject || ex.category || "مادة دراسية",
        title: ex.title || ex.name || "نموذج تدريبي",
        durationMin: Number(ex.durationMin) || 20,
        questions: Array.isArray(ex.questions) ? ex.questions : []
      });
    };

    if (typeof EXAMS_DATA !== "undefined" && Array.isArray(EXAMS_DATA)) {
      EXAMS_DATA.forEach((ex) => pushExam(ex, ""));
    }
    if (Array.isArray(window.EXAMS_DATA)) {
      window.EXAMS_DATA.forEach((ex) => pushExam(ex, ""));
    }
    if (window.AZHAR_BANKS && typeof window.AZHAR_BANKS === "object") {
      Object.entries(window.AZHAR_BANKS).forEach(([gKey, items]) => {
        if (Array.isArray(items)) items.forEach((ex) => pushExam(ex, gKey));
      });
    }
    Object.keys(GRADE_MAP).forEach((gKey) => {
      const globalKey = "BANK_" + gKey.toUpperCase();
      if (Array.isArray(window[globalKey])) {
        window[globalKey].forEach((ex) => pushExam(ex, gKey));
      }
    });
    return list;
  }

  window.AzharDataLoader = {
    GRADE_MAP,
    resolveGradeKey,
    loadBankScript,
    collectAllExams
  };

  // صفحة بنك الاختبارات (exams.html)
  async function initExamsCatalogPage() {
    const listMount = document.getElementById("examsCatalogMount");
    if (!listMount) return;

    const gradeSelect = document.getElementById("filterGrade");
    const subjectInput = document.getElementById("filterSubject");
    const searchInput = document.getElementById("filterSearch");
    const countBadge = document.getElementById("catalogCountBadge");

    const qGradeRaw = getQueryParam("grade");
    const qTrack = getQueryParam("track");
    const qQuery = getQueryParam("q");
    const qSubject = getQueryParam("subject");
    const qLesson = getQueryParam("lesson");

    const resolvedGrade = resolveGradeKey(qGradeRaw);
    if (gradeSelect && resolvedGrade) gradeSelect.value = resolvedGrade;
    if (subjectInput && qSubject) subjectInput.value = qSubject;
    if ((qQuery || qLesson) && searchInput) {
      searchInput.value = qQuery || qLesson;
    }

    async function refresh() {
      const activeGrade = gradeSelect ? gradeSelect.value : resolvedGrade;
      listMount.innerHTML = `<div class="card" style="text-align:center;">⏳ جاري تحميل نماذج الأسئلة...</div>`;
      if (activeGrade) {
        await loadBankScript(activeGrade);
      } else {
        await Promise.all(Object.keys(GRADE_MAP).map(loadBankScript));
      }

      const all = collectAllExams();
      const gFilter = activeGrade;
      const sFilter = norm(subjectInput ? subjectInput.value : "");
      const qFilter = norm(searchInput ? searchInput.value : "");
      const tFilter = norm(qTrack);

      const filtered = all.filter((ex) => {
        if (gFilter && ex.gradeKey !== gFilter && norm(ex.grade) !== norm(GRADE_MAP[gFilter] || gFilter)) return false;
        if (tFilter && !norm(ex.grade + " " + (ex.track || "") + " " + ex.subject).includes(tFilter)) return false;
        if (sFilter && !norm(ex.subject + " " + ex.title).includes(sFilter)) return false;
        if (qFilter && !norm(ex.title + " " + ex.subject + " " + ex.grade).includes(qFilter)) return false;
        return true;
      });

      if (countBadge) {
        const totalQ = filtered.reduce((acc, item) => acc + item.questions.length, 0);
        countBadge.textContent = `${filtered.length.toLocaleString("en-US")} نموذج • ${totalQ.toLocaleString("en-US")} سؤال`; // Western digits (en-US)
      }

      if (!filtered.length) {
        listMount.innerHTML = `<div class="card"><p>لم يتم العثور على نماذج مطابقة لخيارات البحث الحالية.</p></div>`;
        return;
      }

      listMount.innerHTML = filtered.slice(0, 200).map((ex) => `
        <article class="exam-card">
          <div>
            <div style="display:flex; justify-content:space-between; gap:0.4rem; flex-wrap:wrap; margin-bottom:0.45rem;">
              <span class="badge">${esc(ex.grade)}</span>
              <span style="font-size:0.82rem; color:var(--text-muted); font-weight:700;">${ex.questions.length} سؤال • ${ex.durationMin} د</span>
            </div>
            <h3 style="font-size:1.05rem; font-weight:800; margin-bottom:0.25rem;">${esc(ex.title)}</h3>
            <p style="font-size:0.88rem; color:var(--text-muted);">${esc(ex.subject)}</p>
          </div>
          <div style="display:flex; gap:0.45rem; flex-wrap:wrap;">
            <a class="btn btn-primary btn-sm" style="flex:1;" href="${BASE}exams/runner.html?exam=${encodeURIComponent(ex.id)}&grade=${encodeURIComponent(ex.gradeKey || "")}&mode=training">تدريب بالتعليل</a>
            <a class="btn btn-outline btn-sm" href="${BASE}exams/runner.html?exam=${encodeURIComponent(ex.id)}&grade=${encodeURIComponent(ex.gradeKey || "")}&mode=exam">⏱️ اختبار بمؤقت</a>
          </div>
        </article>
      `).join("");
    }

    if (gradeSelect) gradeSelect.addEventListener("change", refresh);
    if (subjectInput) subjectInput.addEventListener("input", refresh);
    if (searchInput) searchInput.addEventListener("input", refresh);

    await refresh();
  }

  // مشغّل الاختبار التفاعلي (exams/runner.html) بوضعيه: التدريب الفوري بالتعليل + الاختبار الرسمي بمؤقت + شهادة تقدير
  async function initExamRunnerPage() {
    const runnerMount = document.getElementById("examRunnerMount");
    if (!runnerMount) return;

    const examId = getQueryParam("exam") || getQueryParam("id");
    const gradeHint = resolveGradeKey(getQueryParam("grade"));
    const mode = getQueryParam("mode") === "exam" ? "exam" : "training";

    if (gradeHint) {
      await loadBankScript(gradeHint);
    } else {
      await Promise.all(Object.keys(GRADE_MAP).map(loadBankScript));
    }

    const all = collectAllExams();
    const exam = all.find((x) => x.id === examId) || all[0];

    if (!exam || !exam.questions.length) {
      runnerMount.innerHTML = `
        <div class="card">
          <h2>تعذر العثور على أسئلة هذا النموذج</h2>
          <p style="margin:0.65rem 0;">اختر نموذجاً آخر من قائمة الاختبارات المتاحة.</p>
          <a class="btn btn-primary" href="${BASE}exams.html">العودة إلى بنك الاختبارات</a>
        </div>
      `;
      return;
    }

    let idx = 0;
    const answers = new Array(exam.questions.length).fill(null);
    let remainingSec = (exam.durationMin || 20) * 60;
    let timerInterval = null;
    let submitted = false;

    function formatTime(sec) {
      const m = Math.floor(sec / 60);
      const s = sec % 60;
      return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    }

    function finishExam(autoSubmitted) {
      if (submitted) return;
      submitted = true;
      if (timerInterval) clearInterval(timerInterval);

      let score = 0;
      const wrongQuestions = [];

      exam.questions.forEach((q, qIdx) => {
        const opts = Array.isArray(q.options) ? q.options : (Array.isArray(q.choices) ? q.choices : []);
        const ansIdx = typeof q.answer === "number" ? q.answer : (typeof q.correct === "number" ? q.correct : 0);
        const chosen = answers[qIdx];
        const isCorrect = chosen === ansIdx;
        if (isCorrect) {
          score += 1;
        } else {
          wrongQuestions.push({
            examTitle: exam.title,
            subject: exam.subject,
            q: q.q || q.question || q.text || "",
            correctAnswer: opts[ansIdx] || "",
            rationale: q.rationale || q.explanation || ""
          });
        }
        if (window.AzharSpacedReview && chosen !== null) {
          window.AzharSpacedReview.recordResult(`${exam.id}-q${qIdx}`, isCorrect);
        }
      });

      try {
        const prevMistakes = JSON.parse(localStorage.getItem("azhar_saved_mistakes_v1") || "[]");
        localStorage.setItem("azhar_saved_mistakes_v1", JSON.stringify([...wrongQuestions, ...prevMistakes].slice(0, 150)));
      } catch (e) {}

      const pct = Math.round((score / exam.questions.length) * 100);
      const gradeWord = pct >= 85 ? "ممتاز مع مرتبة الشرف" : pct >= 75 ? "جيد جداً" : pct >= 60 ? "جيد" : "يحتاج لمزيد من المراجعة";

      runnerMount.innerHTML = `
        <div class="card" style="text-align:center;">
          ${autoSubmitted ? `<p style="color:var(--danger); font-weight:700; margin-bottom:0.5rem;">⏱️ انتهى وقت الاختبار وتم تسليم إجاباتك تلقائياً.</p>` : ""}
          <h2 style="color:var(--primary); font-size:1.55rem; margin-bottom:0.45rem;">🎉 نتيجة الاختبار التفاعلي</h2>
          <p style="font-size:1.25rem; font-weight:800; margin-bottom:0.35rem;">الدرجة: ${score} من ${exam.questions.length} (${pct}%)</p>
          <p style="color:var(--primary); font-weight:700; margin-bottom:0.85rem;">التقدير: ${gradeWord}</p>

          <div style="border:3px double var(--accent); border-radius:16px; padding:1.35rem; margin:1rem auto; max-width:640px; background:var(--bg-soft);">
            <p style="font-size:0.85rem; color:var(--text-muted);">بوابة اختبارات الأزهر الشريف التفاعلية (2026 / 2027)</p>
            <h3 style="color:var(--primary); font-size:1.25rem; margin:0.35rem 0;">🏅 شهادة اجتياز وتفوق</h3>
            <p>تشهد البوابة باجتياز اختبار: <strong>${esc(exam.title)}</strong></p>
            <p style="margin-top:0.3rem;">بنسبة نجاح <strong>${pct}%</strong> • بتاريخ ${new Date().toLocaleDateString("en-GB")}</p> // Western digits (en-GB)
          </div>

          <div style="display:flex; gap:0.65rem; justify-content:center; flex-wrap:wrap;" class="no-print">
            <button type="button" class="btn btn-gold" onclick="window.print()">🖨️ طباعة / حفظ الشهادة PDF</button>
            <button type="button" class="btn btn-primary" onclick="window.location.reload()">إعادة الاختبار</button>
            <a class="btn btn-outline" href="${BASE}review.html">مراجعة الأخطاء</a>
            <a class="btn btn-outline" href="${BASE}exams.html">اختيار نموذج آخر</a>
          </div>
        </div>
      `;
    }

    if (mode === "exam") {
      timerInterval = setInterval(() => {
        remainingSec -= 1;
        const tEl = document.getElementById("examTimerBadge");
        if (tEl) tEl.textContent = "⏱️ المتبقي: " + formatTime(Math.max(0, remainingSec));
        if (remainingSec <= 0) {
          finishExam(true);
        }
      }, 1000);
    }

    function renderQuestion() {
      const q = exam.questions[idx];
      const opts = Array.isArray(q.options) ? q.options : (Array.isArray(q.choices) ? q.choices : []);
      const ansIdx = typeof q.answer === "number" ? q.answer : (typeof q.correct === "number" ? q.correct : 0);
      const qText = q.q || q.question || q.text || "";
      const chosen = answers[idx];
      const isAnswered = chosen !== null;

      runnerMount.innerHTML = `
        <div class="card">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.85rem;">
            <div>
              <span class="badge">${esc(exam.grade)} — ${esc(exam.subject)}</span>
              <span class="badge">${mode === "exam" ? "وضع الاختبار الرسمي" : "وضع التدريب بالتعليل"}</span>
              <h2 style="font-size:1.15rem; font-weight:800; margin-top:0.35rem;">${esc(exam.title)}</h2>
            </div>
            <div style="display:flex; gap:0.45rem; align-items:center; flex-wrap:wrap;">
              ${mode === "exam" ? `<span class="badge" id="examTimerBadge" style="background:#fef3f2; color:#912018;">⏱️ المتبقي: ${formatTime(remainingSec)}</span>` : ""}
              <button type="button" class="btn btn-outline btn-sm" id="ttsBtn">🔊 استماع</button>
              <span class="badge">السؤال ${idx + 1} من ${exam.questions.length}</span>
            </div>
          </div>

          <p style="font-size:1.12rem; font-weight:700; margin:1rem 0;">${esc(qText)}</p>

          <div id="optionsWrap">
            ${opts.map((opt, i) => {
              let cls = "option-btn";
              if (isAnswered) {
                if (mode === "training") {
                  if (i === ansIdx) cls += " correct";
                  else if (i === chosen) cls += " wrong";
                } else if (i === chosen) {
                  cls += " selected";
                }
              }
              const dis = (mode === "training" && isAnswered) ? " disabled" : "";
              return `<button type="button" class="${cls}" data-idx="${i}"${dis}>${esc(opt)}</button>`;
            }).join("")}
          </div>

          ${(mode === "training" && isAnswered) ? `
            <div class="rationale-box">
              <strong>${chosen === ansIdx ? "✅ إجابة صحيحة!" : "❌ إجابة غير صحيحة."}</strong>
              ${(q.rationale || q.explanation) ? `<p style="margin-top:0.35rem;"><strong>التعليل:</strong> ${esc(q.rationale || q.explanation)}</p>` : ""}
            </div>
          ` : ""}

          <div style="margin-top:1rem; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem;">
            <div style="display:flex; gap:0.45rem;">
              <button type="button" class="btn btn-outline btn-sm" id="prevQBtn"${idx === 0 ? " disabled" : ""}>➡ السابق</button>
              ${idx + 1 < exam.questions.length
                ? `<button type="button" class="btn btn-primary btn-sm" id="nextQBtn">التالي ⬅</button>`
                : `<button type="button" class="btn btn-gold btn-sm" id="finishExamBtn">إنهاء وعرض النتيجة 🏆</button>`}
            </div>
            <span style="font-size:0.85rem; color:var(--text-muted);">تمت الإجابة عن ${answers.filter((a) => a !== null).length} من ${exam.questions.length}</span>
          </div>
        </div>
      `;

      const ttsBtn = document.getElementById("ttsBtn");
      if (ttsBtn) {
        ttsBtn.addEventListener("click", () => {
          if (typeof window.speakQuestion === "function") window.speakQuestion(qText);
        });
      }

      runnerMount.querySelectorAll(".option-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          answers[idx] = parseInt(btn.getAttribute("data-idx"), 10);
          renderQuestion();
        });
      });

      const prevBtn = document.getElementById("prevQBtn");
      if (prevBtn) prevBtn.addEventListener("click", () => { if (idx > 0) { idx -= 1; renderQuestion(); } });

      const nextBtn = document.getElementById("nextQBtn");
      if (nextBtn) nextBtn.addEventListener("click", () => { if (idx + 1 < exam.questions.length) { idx += 1; renderQuestion(); } });

      const finBtn = document.getElementById("finishExamBtn");
      if (finBtn) finBtn.addEventListener("click", () => finishExam(false));
    }

    renderQuestion();
  }

  document.addEventListener("DOMContentLoaded", () => {
    mountHeader();
    mountFooter();
    initExamsCatalogPage();
    initExamRunnerPage();
  });
})();
