/* ==========================================================================
   محرك منصة اختبارات الأزهر التفاعلية - يعمل محلياً وعبر GitHub Pages
   ========================================================================== */
(function () {
  function getBasePrefix() {
    // إذا كنا داخل مجلد /exams/ نعود مستوى واحداً للخلف للوصول إلى الجذر
    const path = window.location.pathname.replace(/\\/g, "/");
    return path.includes("/exams/") ? "../" : "./";
  }

  const BASE = getBasePrefix();

  function renderHeader(activeKey) {
    const headerEl = document.getElementById("siteHeader");
    if (!headerEl) return;

    const navItems = [
      { key: "home", label: "الرئيسية", href: BASE + "index.html" },
      { key: "exams", label: "بنك الاختبارات", href: BASE + "exams.html" },
      { key: "schedule", label: "جدول الامتحانات", href: BASE + "schedule.html" },
      { key: "resources", label: "المراجع والألعاب", href: BASE + "resources.html" },
      { key: "mistakes", label: "أخطاء شائعة", href: BASE + "mistakes.html" },
      { key: "game", label: "العب وافهم", href: BASE + "game.html" },
      { key: "review", label: "مراجعة شاملة", href: BASE + "review.html" },
      { key: "suggest", label: "💡 المقترحات", href: BASE + "resources.html#suggest" }
    ];

    const linksHtml = navItems
      .map((item) => {
        const isActive = item.key === activeKey ? "active" : "";
        return `<a class="nav-btn ${isActive}" href="${item.href}">${item.label}</a>`;
      })
      .join("");

    headerEl.innerHTML = `
      <div class="header-inner">
        <a class="brand-box" href="${BASE}index.html">
          <div class="brand-logo">أز</div>
          <div>
            <span class="brand-title">منصة اختبارات الأزهر التفاعلية</span>
            <span class="brand-sub">إعدادي • ثانوي (علمي وأدبي) • لغات</span>
          </div>
        </a>
        <nav class="nav-links" aria-label="التنقل الرئيسي">
          ${linksHtml}
          <a class="nav-btn primary-pill" href="${BASE}exams.html">اختر اختبارك للتدريب</a>
        </nav>
      </div>
    `;
  }

  function renderFooter() {
    const footerEl = document.getElementById("siteFooter");
    if (!footerEl) return;
    footerEl.innerHTML = `
      <div>
        <strong>منصة اختبارات الأزهر الشريف التفاعلية</strong> — تدريب ذاتي فوري مع تعليل الإجابات وروابط مباشرة للمراجعة.
      </div>
    `;
  }

  function getExamById(id) {
    if (typeof EXAMS_DATA === "undefined") return null;
    return EXAMS_DATA.find((e) => e.id === id) || EXAMS_DATA[0] || null;
  }

  function getQueryParam(name) {
    const params = new URLSearchParams(window.location.search);
    return params.get(name) || "";
  }

  function buildExamCard(exam) {
    const qCount = exam.qCount || (exam.questions ? exam.questions.length : 0);
    const examUrl = `${BASE}exams/runner.html?exam=${encodeURIComponent(exam.id)}&mode=exam`;
    const trainUrl = `${BASE}exams/runner.html?exam=${encodeURIComponent(exam.id)}&mode=training`;

    return `
      <article class="exam-card">
        <div>
          <div class="badges-row">
            <span class="badge badge-grade">${exam.grade}</span>
            <span class="badge badge-track">${exam.track}</span>
            <span class="badge badge-count">${qCount} أسئلة</span>
          </div>
          <h3 class="exam-title">${exam.title}</h3>
          <p class="exam-desc">${exam.description}</p>
        </div>
        <div>
          <div class="exam-meta">
            <span>المادة: <strong>${exam.subject}</strong></span>
            <span>المدة: <strong>${exam.durationMin} دقيقة</strong></span>
          </div>
          <div class="exam-card-actions" style="margin-top: 0.75rem;">
            <a class="btn btn-primary btn-sm" href="${examUrl}">ابدأ الاختبار</a>
            <a class="btn btn-outline btn-sm" href="${trainUrl}">تدريب بشرح فوري</a>
          </div>
        </div>
      </article>
    `;
  }

  // تهيئة صفحة الاختبارات (exams.html)
  function initExamsPage() {
    const listEl = document.getElementById("examsGrid");
    if (!listEl || typeof EXAMS_DATA === "undefined") return;

    const stageSelect = document.getElementById("filterStage");
    const trackSelect = document.getElementById("filterTrack");
    const searchInput = document.getElementById("filterSearch");
    const resetBtn = document.getElementById("resetFiltersBtn");

    const GRADE_SLUG_MAP = {
      prep1: { stage: "إعدادي", gradeHint: "الأول الإعدادي" },
      prep2: { stage: "إعدادي", gradeHint: "الثاني الإعدادي" },
      prep3: { stage: "إعدادي", gradeHint: "الثالث الإعدادي" },
      sec1: { stage: "ثانوي", gradeHint: "الأول الثانوي" },
      sec2_sci: { stage: "ثانوي", track: "علمي", gradeHint: "الثاني الثانوي" },
      sec2_art: { stage: "ثانوي", track: "أدبي", gradeHint: "الثاني الثانوي" },
      sec3_sci: { stage: "ثانوي", track: "علمي", gradeHint: "الثالث الثانوي" },
      sec3_art: { stage: "ثانوي", track: "أدبي", gradeHint: "الثالث الثانوي" }
    };

    const qGrade = getQueryParam("grade");
    const qTrack = getQueryParam("track");
    const qQuery = getQueryParam("q");
    const qSubject = getQueryParam("subject");
    const qLesson = getQueryParam("lesson");
    const slugMeta = GRADE_SLUG_MAP[qGrade] || null;
    let activeGradeHint = slugMeta ? slugMeta.gradeHint : "";

    if (qGrade && stageSelect) {
      const targetStage = slugMeta ? slugMeta.stage : qGrade;
      for (const opt of stageSelect.options) {
        if (targetStage.includes(opt.value) && opt.value !== "all") {
          stageSelect.value = opt.value;
          break;
        }
      }
    }
    const effectiveTrack = qTrack || (slugMeta && slugMeta.track) || "";
    if (effectiveTrack && trackSelect) {
      for (const opt of trackSelect.options) {
        if (opt.value !== "all" && effectiveTrack.includes(opt.value)) {
          trackSelect.value = opt.value;
          break;
        }
      }
    }
    if ((qQuery || qSubject || qLesson) && searchInput) {
      searchInput.value = qQuery || qLesson || qSubject;
    }

    const norm = window.normalizeArabic || ((s) => String(s || "").trim().toLowerCase());

    function applyFilters() {
      const stageVal = stageSelect ? stageSelect.value : "all";
      const trackVal = trackSelect ? trackSelect.value : "all";
      const searchVal = searchInput ? norm(searchInput.value) : "";

      const filtered = EXAMS_DATA.filter((ex) => {
        const matchStage =
          stageVal === "all" ||
          ex.stage === stageVal ||
          ex.grade.includes(stageVal);
        const matchGradeHint =
          !activeGradeHint ||
          norm(ex.grade).includes(norm(activeGradeHint)) ||
          norm(ex.title).includes(norm(activeGradeHint));
        const matchTrack =
          trackVal === "all" ||
          ex.track.includes(trackVal) ||
          ex.subject.includes(trackVal);
        const hay = norm(`${ex.title} ${ex.grade} ${ex.track} ${ex.subject} ${ex.description}`);
        const matchSearch = !searchVal || hay.includes(searchVal);
        return matchStage && matchGradeHint && matchTrack && matchSearch;
      });

      const countEl = document.getElementById("filteredCount");
      if (countEl) countEl.textContent = filtered.length;

      if (!filtered.length) {
        listEl.innerHTML = `
          <div class="empty-state" style="grid-column: 1 / -1;">
            <p style="font-weight:700; margin-bottom:0.5rem;">لا توجد اختبارات مطابقة للتصفية الحالية.</p>
            <button type="button" class="btn btn-outline btn-sm" id="emptyResetBtn">إعادة ضبط الفلاتر</button>
          </div>
        `;
        const emptyReset = document.getElementById("emptyResetBtn");
        if (emptyReset) emptyReset.addEventListener("click", resetFilters);
        return;
      }

      listEl.innerHTML = filtered.map(buildExamCard).join("");
    }

    function resetFilters() {
      activeGradeHint = "";
      if (stageSelect) stageSelect.value = "all";
      if (trackSelect) trackSelect.value = "all";
      if (searchInput) searchInput.value = "";
      applyFilters();
    }

    if (stageSelect) stageSelect.addEventListener("change", applyFilters);
    if (trackSelect) trackSelect.addEventListener("change", applyFilters);
    if (searchInput) searchInput.addEventListener("input", applyFilters);
    if (resetBtn) resetBtn.addEventListener("click", resetFilters);

    applyFilters();
  }

  // تهيئة مشغل الاختبار التفاعلي (exams/runner.html)
  function initRunnerPage() {
    const mountEl = document.getElementById("quizMount");
    if (!mountEl || typeof EXAMS_DATA === "undefined") return;

    const examId = getQueryParam("exam") || getQueryParam("id");
    const initialMode = getQueryParam("mode") === "training" ? "training" : "exam";
    const stub = getExamById(examId);
    if (stub && !stub.questions && stub.bankFile) {
      mountEl.innerHTML = `<div class="empty-state">جارٍ تحميل بنك أسئلة المادة...</div>`;
      const sc = document.createElement("script");
      sc.src = BASE + stub.bankFile;
      sc.onload = () => {
        const full = getExamById(examId);
        if (full && full.questions) initRunnerPage();
        else mountEl.innerHTML = `<div class="empty-state">تعذر تحميل الاختبار المطلوب.</div>`;
      };
      sc.onerror = () => { mountEl.innerHTML = `<div class="empty-state">تعذر تحميل بنك الأسئلة، تحقق من الاتصال.</div>`; };
      document.body.appendChild(sc);
      return;
    }
    const exam = getExamById(examId);

    if (!exam) {
      mountEl.innerHTML = `<div class="empty-state">تعذر العثور على الاختبار المطلوب.</div>`;
      return;
    }

    let mode = initialMode;
    let currentIndex = 0;
    const userAnswers = new Array(exam.questions.length).fill(null);
    let submitted = false;

    // مؤقت الاختبار: يعمل في وضع الاختبار فقط، ويسلم الإجابات تلقائياً عند انتهاء الوقت
    const totalSec = (exam.durationMin || 0) * 60;
    let remainingSec = totalSec;
    let timerId = null;
    function fmtTime(s) {
      const m = Math.floor(s / 60);
      const r = s % 60;
      return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
    }
    function stopTimer() {
      if (timerId) { clearInterval(timerId); timerId = null; }
    }
    function startTimer() {
      if (!totalSec || timerId || submitted) return;
      timerId = setInterval(() => {
        remainingSec--;
        const el = document.getElementById("quizTimer");
        if (el) el.textContent = fmtTime(Math.max(remainingSec, 0));
        if (remainingSec <= 0) {
          stopTimer();
          submitted = true;
          alert("انتهى الوقت المحدد، وتم تسليم إجاباتك تلقائياً.");
          render();
        }
      }, 1000);
    }

    function render() {
      const q = exam.questions[currentIndex];
      const total = exam.questions.length;
      const answeredCount = userAnswers.filter((a) => a !== null).length;
      const pct = Math.round(((currentIndex + 1) / total) * 100);
      const selectedAns = userAnswers[currentIndex];

      // في وضع التدريب يظهر التصحيح فور اختيار إجابة؛ وفي وضع الاختبار يظهر بعد التسليم
      const showImmediate = mode === "training" && selectedAns !== null;
      const showFinal = submitted;

      const optionsHtml = q.options
        .map((opt, idx) => {
          let cls = "option-btn";
          if (selectedAns === idx) cls += " selected";
          if (showImmediate || showFinal) {
            if (idx === q.answer) cls += " correct";
            else if (selectedAns === idx && idx !== q.answer) cls += " wrong";
          }
          return `
            <button type="button" class="${cls}" data-opt-idx="${idx}">
              <span>${opt}</span>
              <span>${idx === selectedAns ? "●" : "○"}</span>
            </button>
          `;
        })
        .join("");

      let feedbackHtml = "";
      if (showImmediate || showFinal) {
        const isRight = selectedAns === q.answer;
        const fbCls = isRight ? "feedback-box show is-correct" : "feedback-box show is-wrong";
        const fbHead = isRight
          ? "إجابة صحيحة — أحسنت!"
          : selectedAns === null
          ? "لم يتم اختيار إجابة لهذا السؤال بعد"
          : `إجابة غير صحيحة — الصواب هو: ${q.options[q.answer]}`;
        feedbackHtml = `
          <div class="${fbCls}">
            <div class="feedback-title">${fbHead}</div>
            <div><strong>سبب الإجابة:</strong> ${q.rationale}</div>
          </div>
        `;
      }

      const paletteHtml = exam.questions
        .map((_, idx) => {
          let dotCls = "q-dot";
          if (idx === currentIndex) dotCls += " current";
          else if (userAnswers[idx] !== null) dotCls += " answered";
          return `<button type="button" class="${dotCls}" data-jump-idx="${idx}">${idx + 1}</button>`;
        })
        .join("");

      let resultSummaryHtml = "";
      if (submitted) {
        let correctCount = 0;
        exam.questions.forEach((item, i) => {
          if (userAnswers[i] === item.answer) correctCount++;
        });
        const scorePct = Math.round((correctCount / total) * 100);
        resultSummaryHtml = `
          <div class="card" style="margin-top: 1.25rem; border-color: var(--primary);">
            <h3 style="color: var(--primary); font-weight: 800; margin-bottom: 0.4rem;">نتيجة الاختبار النهائية</h3>
            <p style="font-size: 1.05rem; margin-bottom: 0.65rem;">
              درجتك: <strong>${correctCount} من ${total}</strong> (${scorePct}%)
            </p>
            <p style="font-size: 0.9rem; color: var(--text-muted); margin-bottom: 0.85rem;">
              يمكنك التنقل بين الأسئلة للاطلاع على أسباب الإجابات التفصيلية، أو إعادة المحاولة.
            </p>
            <div style="display:flex; gap:0.6rem; flex-wrap:wrap;">
              <button type="button" class="btn btn-primary btn-sm" id="retryQuizBtn">إعادة الاختبار</button>
              <a class="btn btn-outline btn-sm" href="${BASE}exams.html">العودة لقائمة الاختبارات</a>
            </div>
          </div>
        `;
      }

      mountEl.innerHTML = `
        <div class="quiz-shell">
          <div class="quiz-topbar">
            <div class="quiz-topbar-row">
              <div>
                <div class="badges-row" style="margin-bottom:0.25rem;">
                  <span class="badge badge-grade">${exam.grade}</span>
                  <span class="badge badge-track">${exam.track}</span>
                </div>
                <h1 style="font-size:1.25rem; font-weight:800; color:var(--primary);">${exam.title}</h1>
              </div>
              <div style="display:flex; gap:0.45rem; flex-wrap:wrap;">
                <button type="button" class="btn btn-sm ${mode === "training" ? "btn-primary" : "btn-outline"}" id="modeTrainBtn">وضع التدريب</button>
                <button type="button" class="btn btn-sm ${mode === "exam" ? "btn-primary" : "btn-outline"}" id="modeExamBtn">وضع الاختبار</button>
              </div>
            </div>
            <div class="quiz-topbar-row" style="font-size:0.86rem; color:var(--text-muted); margin-bottom:0.45rem;">
              <span>السؤال ${currentIndex + 1} من ${total}</span>
              <span>تمت إجابة ${answeredCount} من ${total}</span>
              ${mode === "exam" && !submitted ? `<span>المتبقي: <strong id="quizTimer">${fmtTime(Math.max(remainingSec, 0))}</strong></span>` : ""}
            </div>
            <div class="progress-track">
              <div class="progress-fill" style="width:${pct}%;"></div>
            </div>
            <div class="q-palette">${paletteHtml}</div>
          </div>

          <div class="question-box">
            <div class="question-num">السؤال (${currentIndex + 1})</div>
            <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:0.5rem;"><div class="question-text" style="flex:1;">${q.q}</div><button type="button" class="btn btn-outline btn-sm" id="speakQBtn" title="استماع للسؤال">🔊 استماع</button></div>
            <div class="options-list">${optionsHtml}</div>
            ${feedbackHtml}
          </div>

          <div class="quiz-nav-row">
            <button type="button" class="btn btn-outline" id="prevQBtn" ${currentIndex === 0 ? "disabled" : ""}>السؤال السابق</button>
            <div style="display:flex; gap:0.6rem; flex-wrap:wrap;">
              ${
                currentIndex < total - 1
                  ? `<button type="button" class="btn btn-primary" id="nextQBtn">السؤال التالي</button>`
                  : `<button type="button" class="btn btn-gold" id="submitQuizBtn">اعتماد وتسليم الإجابات</button>`
              }
              ${
                currentIndex < total - 1
                  ? `<button type="button" class="btn btn-outline" id="submitEarlyBtn">إنهاء وعرض النتيجة</button>`
                  : ""
              }
            </div>
          </div>

          ${resultSummaryHtml}
        </div>
      `;

      // ربط الأحداث
      mountEl.querySelectorAll("[data-opt-idx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.getAttribute("data-opt-idx"));
          const firstAnswer = userAnswers[currentIndex] === null;
          userAnswers[currentIndex] = idx;
          const isCorrectAns = idx === exam.questions[currentIndex].answer;
          if (window.AzharSpacedReview) {
            window.AzharSpacedReview.recordResult(`${exam.id}_q${currentIndex}`, isCorrectAns);
          }
          if (mode === "training" && firstAnswer && window.AzharStats) {
            window.AzharStats.recordAnswer(isCorrectAns);
          }
          render();
        });
      });

      mountEl.querySelectorAll("[data-jump-idx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          currentIndex = Number(btn.getAttribute("data-jump-idx"));
          render();
        });
      });

      const prevBtn = document.getElementById("prevQBtn");
      const nextBtn = document.getElementById("nextQBtn");
      const submitBtn = document.getElementById("submitQuizBtn");
      const submitEarlyBtn = document.getElementById("submitEarlyBtn");
      const modeTrainBtn = document.getElementById("modeTrainBtn");
      const modeExamBtn = document.getElementById("modeExamBtn");
      const retryBtn = document.getElementById("retryQuizBtn");
      const speakQBtn = document.getElementById("speakQBtn");
      if (speakQBtn && window.speakAzharText) {
        speakQBtn.addEventListener("click", () => window.speakAzharText(q.q));
      }

      if (prevBtn) prevBtn.addEventListener("click", () => {
        if (currentIndex > 0) { currentIndex--; render(); }
      });
      if (nextBtn) nextBtn.addEventListener("click", () => {
        if (currentIndex < total - 1) { currentIndex++; render(); }
      });
      if (submitBtn) submitBtn.addEventListener("click", () => {
        stopTimer();
        submitted = true;
        render();
      });
      if (submitEarlyBtn) submitEarlyBtn.addEventListener("click", () => {
        stopTimer();
        submitted = true;
        render();
      });
      if (modeTrainBtn) modeTrainBtn.addEventListener("click", () => {
        mode = "training";
        stopTimer();
        render();
      });
      if (modeExamBtn) modeExamBtn.addEventListener("click", () => {
        mode = "exam";
        startTimer();
        render();
      });
      if (retryBtn) retryBtn.addEventListener("click", () => {
        for (let i = 0; i < userAnswers.length; i++) userAnswers[i] = null;
        stopTimer();
        remainingSec = totalSec;
        submitted = false;
        currentIndex = 0;
        render();
        if (mode === "exam") startTimer();
      });
    }

    if (mode === "exam") startTimer();
    render();
  }

  // تهيئة صفحة الأخطاء الشائعة (mistakes.html)
  function initMistakesPage() {
    const el = document.getElementById("mistakesList");
    if (!el || typeof COMMON_MISTAKES === "undefined") return;
    el.innerHTML = COMMON_MISTAKES.map(
      (item) => `
        <article class="mistake-card">
          <span class="badge badge-grade" style="margin-bottom:0.5rem;">${item.subject}</span>
          <h3 style="font-size:1.05rem; font-weight:800; color:var(--danger); margin-bottom:0.45rem;">الخطأ الشائع: ${item.mistake}</h3>
          <p style="font-size:0.94rem; color:var(--text-main);"><strong>التصحيح والقاعدة:</strong> ${item.fix}</p>
        </article>
      `
    ).join("");
  }

  // تهيئة لعبة التوصيل التفاعلية (game.html)
  function initGamePage() {
    const mountEl = document.getElementById("gameMount");
    if (!mountEl || typeof GAME_PAIRS === "undefined") return;

    let selectedLeft = null;
    const matchedIds = new Set();
    let score = 0;
    let attempts = 0;
    let flashWrongLeft = null;
    let flashWrongRight = null;

    // ترتيب ثابت للمفاهيم وترتيب عشوائي خفيف للتعريفات مرة واحدة عند التحميل
    const rightItems = GAME_PAIRS.map((p, idx) => ({ id: idx, text: p.right }));
    for (let i = rightItems.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = rightItems[i];
      rightItems[i] = rightItems[j];
      rightItems[j] = tmp;
    }

    function renderGame() {
      const leftHtml = GAME_PAIRS.map((pair, idx) => {
        let cls = "match-item";
        if (matchedIds.has(idx)) cls += " matched";
        else if (selectedLeft === idx) cls += " active-pick";
        if (flashWrongLeft === idx) cls += " error-flash";
        return `<button type="button" class="${cls}" data-left="${idx}" ${matchedIds.has(idx) ? "disabled" : ""}>${pair.left}</button>`;
      }).join("");

      const rightHtml = rightItems.map((item) => {
        let cls = "match-item";
        if (matchedIds.has(item.id)) cls += " matched";
        if (flashWrongRight === item.id) cls += " error-flash";
        return `<button type="button" class="${cls}" data-right="${item.id}" ${matchedIds.has(item.id) ? "disabled" : ""}>${item.text}</button>`;
      }).join("");

      const allDone = matchedIds.size === GAME_PAIRS.length;

      mountEl.innerHTML = `
        <div class="game-box">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.75rem; margin-bottom:1rem;">
            <div>
              <h2 style="font-size:1.2rem; font-weight:800; color:var(--primary);">لعبة ربط المفاهيم الأزهرية</h2>
              <p style="font-size:0.9rem; color:var(--text-muted);">اختر المفهوم من العمود الأيمن ثم صلّه بالقاعدة أو التعريف الصحيح في العمود الأيسر.</p>
            </div>
            <div style="display:flex; gap:0.75rem; align-items:center; flex-wrap:wrap;">
              <span class="badge badge-grade">المطابق: ${matchedIds.size} / ${GAME_PAIRS.length}</span>
              <span class="badge badge-track">المحاولات: ${attempts}</span>
              <button type="button" class="btn btn-outline btn-sm" id="resetGameBtn">إعادة اللعب</button>
            </div>
          </div>

          <div class="match-grid">
            <div class="match-col">
              <strong style="color:var(--primary); font-size:0.9rem;">المفاهيم والموضوعات</strong>
              ${leftHtml}
            </div>
            <div class="match-col">
              <strong style="color:var(--primary); font-size:0.9rem;">القاعدة أو التعريف الصحيح</strong>
              ${rightHtml}
            </div>
          </div>

          ${
            allDone
              ? `<div class="feedback-box show is-correct" style="margin-top:1.25rem;">
                   <div class="feedback-title">ممتاز! أكملت جميع المطابقات بنجاح.</div>
                   <div>عدد المحاولات الكلي: ${attempts} — يمكنك إعادة اللعب لتقليل عدد المحاولات.</div>
                 </div>`
              : ""
          }
        </div>
      `;

      mountEl.querySelectorAll("[data-left]").forEach((btn) => {
        btn.addEventListener("click", () => {
          selectedLeft = Number(btn.getAttribute("data-left"));
          flashWrongLeft = null;
          flashWrongRight = null;
          renderGame();
        });
      });

      mountEl.querySelectorAll("[data-right]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (selectedLeft === null) return;
          const rightId = Number(btn.getAttribute("data-right"));
          attempts++;
          if (selectedLeft === rightId) {
            matchedIds.add(selectedLeft);
            score++;
            selectedLeft = null;
            flashWrongLeft = null;
            flashWrongRight = null;
            renderGame();
          } else {
            flashWrongLeft = selectedLeft;
            flashWrongRight = rightId;
            renderGame();
            setTimeout(() => {
              flashWrongLeft = null;
              flashWrongRight = null;
              selectedLeft = null;
              renderGame();
            }, 550);
          }
        });
      });

      const resetGameBtn = document.getElementById("resetGameBtn");
      if (resetGameBtn) {
        resetGameBtn.addEventListener("click", () => {
          selectedLeft = null;
          matchedIds.clear();
          score = 0;
          attempts = 0;
          flashWrongLeft = null;
          flashWrongRight = null;
          renderGame();
        });
      }
    }

    renderGame();
  }

  // تهيئة صفحة المراجعة الشاملة (review.html)
  function initReviewPage() {
    const mountEl = document.getElementById("reviewMount");
    if (!mountEl || typeof EXAMS_DATA === "undefined") return;

    const qGrade = getQueryParam("grade");
    const qSubject = getQueryParam("subject");
    const qLesson = getQueryParam("lesson");
    const validBanks = ["prep1", "prep2", "prep3", "sec1", "sec2_sci", "sec2_art", "sec3_sci", "sec3_art"];

    if (validBanks.includes(qGrade) && !window["__azhar_bank_loaded_" + qGrade]) {
      window["__azhar_bank_loaded_" + qGrade] = true;
      mountEl.innerHTML = `<div class="empty-state">جارٍ تحميل أسئلة وتعليلات الصف المطلوب...</div>`;
      const sc = document.createElement("script");
      sc.src = `${BASE}assets/bank/${qGrade}.js`;
      sc.onload = () => initReviewPage();
      sc.onerror = () => initReviewPage();
      document.body.appendChild(sc);
      return;
    }

    const norm = window.normalizeArabic || ((s) => String(s || "").trim().toLowerCase());
    const subFilter = norm(qLesson || qSubject);

    let loadedExams = EXAMS_DATA.filter((ex) => ex.questions && ex.questions.length);
    if (subFilter) {
      const matched = loadedExams.filter((ex) =>
        norm(`${ex.title} ${ex.subject} ${ex.grade}`).includes(subFilter)
      );
      if (matched.length) loadedExams = matched;
    }

    const cardsHtml = loadedExams.map((ex) => {
      const itemsHtml = ex.questions
        .map(
          (q, idx) => `
            <li style="margin-bottom:0.85rem; padding-bottom:0.75rem; border-bottom:1px dashed var(--border);">
              <div style="font-weight:700; margin-bottom:0.25rem;">${idx + 1}. ${q.q}</div>
              <div style="color:var(--success); font-weight:700; font-size:0.92rem;">الإجابة الصحيحة: ${q.options[q.answer]}</div>
              <div style="color:var(--text-muted); font-size:0.88rem;">التعليل: ${q.rationale}</div>
            </li>
          `
        )
        .join("");

      return `
        <section class="card" style="margin-bottom:1.25rem;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.85rem;">
            <div>
              <span class="badge badge-grade">${ex.grade}</span>
              <span class="badge badge-track">${ex.track}</span>
              <h2 style="font-size:1.15rem; font-weight:800; color:var(--primary); margin-top:0.35rem;">${ex.title}</h2>
            </div>
            <a class="btn btn-primary btn-sm" href="${BASE}exams/runner.html?exam=${encodeURIComponent(ex.id)}&mode=training">تدريب تفاعلي</a>
          </div>
          <ul style="list-style:none;">${itemsHtml}</ul>
        </section>
      `;
    }).join("");

    mountEl.innerHTML = cardsHtml;
  }

  // تشغيل تلقائي حسب الصفحة
  document.addEventListener("DOMContentLoaded", () => {
    const pageKey = document.body.getAttribute("data-page") || "home";
    renderHeader(pageKey);
    renderFooter();

    if (pageKey === "exams") initExamsPage();
    if (pageKey === "runner") initRunnerPage();
    if (pageKey === "mistakes") initMistakesPage();
    if (pageKey === "game") initGamePage();
    if (pageKey === "review") initReviewPage();
  });
})();
