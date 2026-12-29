/* === AZHAR_GLOBAL_GRADE_LOCK_V31 === */
(function () {
  if (window.__AZHAR_GRADE_LOCK_V31__) return;
  window.__AZHAR_GRADE_LOCK_V31__ = true;

  const STORAGE_KEY = "azhar_selected_grade_v2";
  const isSub = window.location.pathname.replace(/\\/g, "/").includes("/exams/");
  const BASE = window.__AZHAR_BASE || (isSub ? "../" : "./");

  const GRADES = [
    { key: "prim1", stage: "ابتدائي", labKey: "prim-3-6", title: "الأول الابتدائي الأزهري", aliases: ["الأول الابتدائي", "اول ابتدائي", "أول ابتدائي", "prim1"], note: "القرآن الكريم والتربية الإسلامية واللغة العربية والرياضيات (بدون اكتشف)" },
    { key: "prim2", stage: "ابتدائي", labKey: "prim-3-6", title: "الثاني الابتدائي الأزهري", aliases: ["الثاني الابتدائي", "ثاني ابتدائي", "prim2"], note: "القرآن الكريم والتربية الإسلامية واللغة العربية والرياضيات والإنجليزية" },
    { key: "prim3", stage: "ابتدائي", labKey: "prim-3-6", title: "الثالث الابتدائي الأزهري", aliases: ["الثالث الابتدائي", "ثالث ابتدائي", "prim3"], note: "القرآن الكريم وتجويده والتربية الإسلامية واللغة العربية والرياضيات والإنجليزية" },
    { key: "prim4", stage: "ابتدائي", labKey: "prim-3-6", title: "الرابع الابتدائي الأزهري", aliases: ["الرابع الابتدائي", "رابع ابتدائي", "prim4"], note: "العلوم الشرعية والعربية والعلوم والرياضيات والدراسات واللغات" },
    { key: "prim5", stage: "ابتدائي", labKey: "prim-3-6", title: "الخامس الابتدائي الأزهري", aliases: ["الخامس الابتدائي", "خامس ابتدائي", "prim5"], note: "العلوم الشرعية والعربية والعلوم والرياضيات والدراسات وتكنولوجيا المعلومات" },
    { key: "prim6", stage: "ابتدائي", labKey: "prim-3-6", title: "السادس الابتدائي الأزهري", aliases: ["السادس الابتدائي", "سادس ابتدائي", "الشهادة الابتدائية", "prim6"], note: "العلوم الشرعية والعربية والعلوم والرياضيات والدراسات (الشهادة الابتدائية)" },
    { key: "prep1", stage: "إعدادي", labKey: "prep-1", title: "الأول الإعدادي الأزهري", aliases: ["الأول الإعدادي", "اول اعدادي", "أول إعدادي", "prep1"], note: "العلوم الشرعية والعربية (النحو) والدراسات والثقافة الإسلامية واللغات" },
    { key: "prep2", stage: "إعدادي", labKey: "prep-2", title: "الثاني الإعدادي الأزهري", aliases: ["الثاني الإعدادي", "ثاني اعدادي", "ثاني إعدادي", "prep2"], note: "العلوم الشرعية والعربية (النحو والصرف) والدراسات واللغات" },
    { key: "prep3", stage: "إعدادي", labKey: "prep-3", title: "الثالث الإعدادي (الشهادة الإعدادية)", aliases: ["الثالث الإعدادي", "ثالث اعدادي", "الشهادة الإعدادية", "prep3"], note: "الشهادة الإعدادية الأزهرية + الدراسات الاجتماعية الموحدة 2027" },
    { key: "sec1", stage: "ثانوي", labKey: "sec-1", title: "الأول الثانوي الأزهري", aliases: ["الأول الثانوي", "اول ثانوي", "أول ثانوي", "sec1"], note: "العلوم المتكاملة والشرعية والعربية والرياضيات والبرمجة (2027)" },
    { key: "sec2_sci", stage: "ثانوي", labKey: "sec-2-sci", title: "الثاني الثانوي (علمي)", aliases: ["الثاني الثانوي (علمي)", "الثاني الثانوي علمي", "2 ثانوي علمي", "sec2_sci"], note: "يشمل مقرر التاريخ الحديث • بدون كتاب الأحياء (تحديث 2026/2027)" },
    { key: "sec2_art", stage: "ثانوي", labKey: "sec-2-lit", title: "الثاني الثانوي (أدبي)", aliases: ["الثاني الثانوي (أدبي)", "الثاني الثانوي أدبي", "2 ثانوي أدبي", "sec2_art"], note: "المواد الشرعية والعربية والتاريخ والجغرافيا والفلسفة واللغات" },
    { key: "sec3_sci", stage: "ثانوي", labKey: "sec-2-sci", title: "الثالث الثانوي (علمي)", aliases: ["الثالث الثانوي (علمي)", "الثالث الثانوي علمي", "3 ثانوي علمي", "الشهادة الثانوية علمي", "sec3_sci"], note: "الشهادة الثانوية الأزهرية — القسم العلمي ومعاهد اللغات" },
    { key: "sec3_art", stage: "ثانوي", labKey: "sec-2-lit", title: "الثالث الثانوي (أدبي)", aliases: ["الثالث الثانوي (أدبي)", "الثالث الثانوي أدبي", "3 ثانوي أدبي", "الشهادة الثانوية أدبي", "sec3_art"], note: "الشهادة الثانوية الأزهرية — القسم الأدبي" }
  ];

  const GRADE_BY_KEY = Object.fromEntries(GRADES.map((g) => [g.key, g]));
  let isChangingGrade = false;
  let isSyncingSelect = false;

  function normAr(s) {
    return String(s || "")
      .replace(/[\u064B-\u065F\u0670]/g, "")
      .replace(/[أإآٱ]/g, "ا")
      .replace(/ة/g, "ه")
      .replace(/ى/g, "ي")
      .trim()
      .toLowerCase();
  }

  function resolveKey(raw) {
    if (!raw) return "";
    const s = String(raw).trim();
    if (GRADE_BY_KEY[s]) return s;
    const n = normAr(s);
    for (const g of GRADES) {
      if (g.key === n || g.aliases.some((a) => n.includes(normAr(a)))) return g.key;
    }
    return "";
  }

  function getSavedGrade() {
    try {
      const urlGrade = resolveKey(new URLSearchParams(window.location.search).get("grade"));
      if (urlGrade) {
        localStorage.setItem(STORAGE_KEY, urlGrade);
        return urlGrade;
      }
      const saved = resolveKey(localStorage.getItem(STORAGE_KEY));
      if (saved) return saved;
    } catch (e) {}
    return "";
  }

  function getActiveGrade() {
    const saved = getSavedGrade();
    if (saved) return saved;
    const heroSel = document.getElementById("heroGradeSelect") || document.querySelector(".jump-card select, aside select");
    const fallback = resolveKey(heroSel && heroSel.value) || "sec2_sci";
    try { localStorage.setItem(STORAGE_KEY, fallback); } catch (e) {}
    return fallback;
  }

  function restoreSelectOptions(sel) {
    if (!sel) return;
    Array.from(sel.options).forEach((opt) => {
      opt.hidden = false;
      opt.disabled = false;
    });
  }

  function syncSelectValue(sel, targetValue) {
    if (!sel || !targetValue) return;
    const hasOpt = Array.from(sel.options).some((o) => o.value === targetValue);
    if (!hasOpt || sel.value === targetValue) return;
    isSyncingSelect = true;
    sel.value = targetValue;
    sel.dispatchEvent(new Event("change", { bubbles: true }));
    isSyncingSelect = false;
  }

  function hideRedundantField(sel) {
    if (!sel) return;
    restoreSelectOptions(sel);
    const label = sel.id ? document.querySelector('label[for="' + sel.id + '"]') : null;
    if (label) label.style.display = "none";
    sel.style.display = "none";
    const wrap = sel.closest(".filter-group, .form-group, .field") || sel.parentElement;
    if (wrap && wrap !== document.body && wrap.tagName !== "MAIN") {
      const others = Array.from(wrap.querySelectorAll("select, input, textarea")).filter((el) => el !== sel);
      if (others.length === 0) {
        wrap.style.display = "none";
        wrap.setAttribute("data-hidden-duplicate-grade", "1");
      }
    }
  }

  function renderGradePickerGrid(activeKey, dataAttr) {
    const stages = ["ابتدائي", "إعدادي", "ثانوي"];
    return stages.map((st) => `
      <div style="margin-bottom:0.8rem;">
        <div style="font-weight:800; font-size:0.88rem; color:var(--primary); margin-bottom:0.4rem;">المرحلة ${st}</div>
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:0.45rem;">
          ${GRADES.filter((g) => g.stage === st).map((g) => `
            <button type="button" class="btn ${g.key === activeKey ? "btn-primary" : "btn-outline"} btn-sm" ${dataAttr}="${g.key}" style="justify-content:flex-start; text-align:right; padding:0.55rem 0.75rem;">
              ${g.key === activeKey ? "✅ " : ""}${g.title}
            </button>
          `).join("")}
        </div>
      </div>
    `).join("");
  }

  function updateAllInternalLinks(gradeKey) {
    if (!gradeKey) return;
    const targetPages = ["index.html", "exams.html", "review.html", "schedule.html", "resources.html", "mistakes.html", "game.html"];
    document.querySelectorAll("a[href]").forEach((a) => {
      const href = a.getAttribute("href");
      if (!href || href.startsWith("#") || href.startsWith("http") || href.startsWith("mailto:")) return;
      if (href.includes('subject=') || href.includes('lesson=')) return;
      const [pathPart, hashPart] = href.split("#");
      if (!targetPages.some((p) => pathPart.endsWith(p))) return;
      try {
        const u = new URL(href, window.location.href);
        u.searchParams.set("grade", gradeKey);
        const rel = pathPart.split("?")[0] + "?" + u.searchParams.toString() + (hashPart ? "#" + hashPart : "");
        a.setAttribute("href", rel);
      } catch (e) {}
    });
  }

  function filterQuickTopStrip(gradeKey) {
    const meta = GRADE_BY_KEY[gradeKey];
    if (!meta) return;
    const activeNorm = normAr(meta.title);
    document.querySelectorAll(".quick-links a, .quick-links button, .gh-topbar a, [class*='quick']:not(.hero-quick-chips):not(.quick-chip) a, [class*='quick']:not(.hero-quick-chips):not(.quick-chip) button").forEach((el) => {
      if (el.closest && (el.closest("#azharGradeQuickSubjectsBar") || el.closest(".hero-quick-chips") || el.classList.contains("quick-chip"))) return;
      const txt = normAr(el.textContent);
      if (!txt) return;
      const mentionsOther = GRADES.some((g) => g.key !== gradeKey && g.aliases.some((a) => txt.includes(normAr(a))));
      const mentionsMine = meta.aliases.some((a) => txt.includes(normAr(a))) || txt.includes(activeNorm);
      el.style.display = (mentionsOther && !mentionsMine) ? "none" : "";
    });
  }

  function renderHomeLockedHub(gradeKey) {
    const mount = document.getElementById("gradeHubMount");
    const expandBar = document.getElementById("ghExpandBar");
    if (!mount) return;
    if (expandBar) expandBar.hidden = true;

    const meta = GRADE_BY_KEY[gradeKey] || GRADES[0];

    if (isChangingGrade) {
      mount.innerHTML = `
        <div class="card" style="border:2px solid var(--primary);">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.6rem; margin-bottom:0.85rem;">
            <div>
              <h2 class="section-title" style="margin:0;">🔄 اختر صفك الدراسي الجديد</h2>
              <p class="section-sub" style="margin:0.2rem 0 0;">بمجرد اختيار الصف تتحدث جميع المواد والمسارات والصفحات تلقائياً</p>
            </div>
            <button type="button" id="azharCancelChangeGradeBtn" class="btn btn-outline btn-sm">إبقاء (${meta.title})</button>
          </div>
          ${renderGradePickerGrid(gradeKey, "data-pick-grade")}
        </div>
      `;
      mount.querySelectorAll("[data-pick-grade]").forEach((btn) => {
        btn.addEventListener("click", () => window.AzharGradeLock.setGrade(btn.getAttribute("data-pick-grade")));
      });
      const cancelBtn = document.getElementById("azharCancelChangeGradeBtn");
      if (cancelBtn) cancelBtn.addEventListener("click", () => {
      isChangingGrade = false; renderHomeLockedHub(gradeKey); });
      return;
    }

    const allExams = Array.isArray(window.EXAMS_DATA) ? window.EXAMS_DATA : [];
    const gradeExams = allExams.filter((ex) => ex && (ex.gradeKey === gradeKey || normAr(ex.grade).includes(normAr(meta.title))));

    mount.innerHTML = `
      <div class="card" style="border-right:5px solid var(--primary);">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.75rem; margin-bottom:0.85rem;">
          <div>
            <span class="badge badge-grade">الصف المفعّل • المرحلة ${meta.stage}</span>
            <h2 class="section-title" style="margin:0.35rem 0 0.2rem;">🎓 ${meta.title}</h2>
            <p class="section-sub" style="margin:0;">${meta.note}</p>
          </div>
          <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
            <a class="btn btn-primary btn-sm" href="${BASE}exams.html?grade=${encodeURIComponent(gradeKey)}">بنك اختبارات الصف</a>
            <a class="btn btn-outline btn-sm" href="${BASE}review.html?grade=${encodeURIComponent(gradeKey)}">المراجعة</a>
            <button type="button" id="azharChangeGradeHomeBtn" class="btn btn-gold btn-sm">🔄 تغيير الصف</button>
          </div>
        </div>
        ${gradeExams.length ? `
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(230px, 1fr)); gap:0.65rem; margin-top:0.75rem;">
            ${gradeExams.map((ex) => `
              <div style="padding:0.75rem 0.9rem; border:1px solid var(--border); border-radius:11px; background:var(--bg-soft); display:flex; flex-direction:column; justify-content:space-between; gap:0.5rem;">
                <strong style="font-size:0.95rem; color:var(--text);">${ex.subject || ex.title}</strong>
                <div style="display:flex; gap:0.4rem; flex-wrap:wrap;">
                  <a class="btn btn-primary btn-sm" href="${BASE}exams/runner.html?exam=${encodeURIComponent(ex.id)}&grade=${encodeURIComponent(gradeKey)}&mode=training">تدريب</a>
                  <a class="btn btn-outline btn-sm" href="${BASE}exams/runner.html?exam=${encodeURIComponent(ex.id)}&grade=${encodeURIComponent(gradeKey)}&mode=exam">اختبار</a>
                </div>
              </div>
            `).join("")}
          </div>
        ` : ""}
      </div>
    `;

    const changeBtn = document.getElementById("azharChangeGradeHomeBtn");
    if (changeBtn) changeBtn.addEventListener("click", () => {
      isChangingGrade = true; renderHomeLockedHub(gradeKey); });
  }

  function removeStaleAppUnlockBanner(mainContainer) {
    const oldUnlock = document.getElementById("azharUnlockGradeBtn");
    if (!oldUnlock) return;
    let node = oldUnlock.parentElement;
    while (node && node.parentElement && node.parentElement !== mainContainer && node.parentElement !== document.body) {
      node = node.parentElement;
    }
    if (node && node.id !== "azharGlobalActiveGradeBanner" && node !== mainContainer) {
      node.remove();
    }
  }

  function renderGlobalActiveGradeBanner(gradeKey) {
    const page = document.body.getAttribute("data-page") || "";
    const isHome = page === "home" || page === "notfound" || window.location.pathname.endsWith("/") || window.location.pathname.endsWith("index.html");
    if (isHome) return;

    const mainContainer = document.querySelector("main.container, main, .container");
    if (!mainContainer) return;

    removeStaleAppUnlockBanner(mainContainer);

    const meta = GRADE_BY_KEY[gradeKey] || GRADES[0];
    let banner = document.getElementById("azharGlobalActiveGradeBanner");
    if (!banner) {
      banner = document.createElement("div");
      banner.id = "azharGlobalActiveGradeBanner";
      banner.className = "card no-print";
      banner.style.cssText = "margin-bottom:1rem; padding:0.75rem 1rem; border-right:5px solid var(--primary); background:var(--bg-card);";
      mainContainer.insertBefore(banner, mainContainer.firstChild);
    }

    banner.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.6rem;">
        <div style="display:flex; align-items:center; gap:0.5rem; flex-wrap:wrap;">
          <span class="badge badge-grade">الصف المفعّل</span>
          <strong style="font-size:1rem; color:var(--primary);">${meta.title}</strong>
        </div>
        <div style="display:flex; align-items:center; gap:0.5rem; flex-wrap:wrap;">
          <button type="button" id="azharToggleGlobalSwitchBtn" class="btn btn-gold btn-sm">🔄 تغيير الصف</button>
        </div>
      </div>
      <div id="azharGlobalSwitchDrawer" style="${isChangingGrade ? "display:block;" : "display:none;"} margin-top:0.8rem; padding-top:0.8rem; border-top:1px solid var(--border);">
        ${renderGradePickerGrid(gradeKey, "data-global-pick")}
      </div>
    `;

    const toggleBtn = document.getElementById("azharToggleGlobalSwitchBtn");
    const drawer = document.getElementById("azharGlobalSwitchDrawer");
    if (toggleBtn && drawer) {
      toggleBtn.addEventListener("click", () => {
      isChangingGrade = !isChangingGrade;
        drawer.style.display = isChangingGrade ? "block" : "none";
      });
    }
    banner.querySelectorAll("[data-global-pick]").forEach((btn) => {
      btn.addEventListener("click", () => window.AzharGradeLock.setGrade(btn.getAttribute("data-global-pick")));
    });
  }

  function applyPageFilters(gradeKey) {
    const meta = GRADE_BY_KEY[gradeKey];
    if (!meta) return;

    // 1. Home quick grade selector
    const heroSel = document.getElementById("heroGradeSelect") || document.querySelector(".jump-card select, aside select");
    if (heroSel) {
      restoreSelectOptions(heroSel);
      syncSelectValue(heroSel, gradeKey);
      const hintEl = document.getElementById("heroGradeHint");
      if (hintEl) hintEl.textContent = meta.note;
    }

    // 2. exams.html: hide redundant locked #filterGrade & #filterStage (single switcher in top banner!)
    //    while keeping #filterGrade options unlocked and synced internally for app.js filtering.
    const filterGrade = document.getElementById("filterGrade");
    const filterStage = document.getElementById("filterStage");
    if (filterGrade) {
      hideRedundantField(filterGrade);
      if (!filterGrade.dataset.scopeAll) syncSelectValue(filterGrade, gradeKey);
      if (filterGrade.dataset.azharResetGuard !== "1") {
        filterGrade.dataset.azharResetGuard = "1";
        filterGrade.addEventListener("change", () => {
          if (isSyncingSelect) return;
          const active = getActiveGrade();
          if (!filterGrade.value) {
            syncSelectValue(filterGrade, active);
          } else {
            const k = resolveKey(filterGrade.value);
            if (k && k !== active) window.AzharGradeLock.setGrade(k);
          }
        });
      }
      if (filterStage) hideRedundantField(filterStage);
    }

    // 3. review.html: keep #reviewGradeFilter fully interactive and wired to global grade axis
    const reviewFilter = document.getElementById("reviewGradeFilter");
    if (reviewFilter) {
      restoreSelectOptions(reviewFilter);
      if (!reviewFilter.dataset.scopeAll) syncSelectValue(reviewFilter, gradeKey);
      if (reviewFilter.dataset.azharAxisBound !== "1") {
        reviewFilter.dataset.azharAxisBound = "1";
        reviewFilter.addEventListener("change", () => {
          if (isSyncingSelect) return;
          const k = resolveKey(reviewFilter.value);
          if (k && k !== getActiveGrade()) window.AzharGradeLock.setGrade(k);
        });
      }
    }

    // 4. resources.html: keep #gradeSelect options unlocked and synced
    const labGradeSel = document.getElementById("gradeSelect");
    if (labGradeSel && meta.labKey) {
      restoreSelectOptions(labGradeSel);
      syncSelectValue(labGradeSel, meta.labKey);
    }

    // 5. Filter cards/tables in schedule.html, mistakes.html, resources.html
    const activeAliases = meta.aliases.map(normAr);
    document.querySelectorAll("#scheduleMount .card, #scheduleMount tr, #mistakesMount .card, #resMount .card").forEach((node) => {
      const txt = normAr(node.textContent);
      if (!txt) return;
      const matchesActive = activeAliases.some((a) => txt.includes(a));
      const matchesOther = GRADES.some((g) => g.key !== gradeKey && g.aliases.some((a) => txt.includes(normAr(a))));
      node.style.display = (matchesOther && !matchesActive) ? "none" : "";
    });
  }

  function syncEverything() {
    const gradeKey = getActiveGrade();
    updateAllInternalLinks(gradeKey);
    filterQuickTopStrip(gradeKey);
    renderHomeLockedHub(gradeKey);
    renderGlobalActiveGradeBanner(gradeKey);
    applyPageFilters(gradeKey);
  }

  window.AzharGradeLock = {
    getGrade: getActiveGrade,
    getMeta: function (k) { return GRADE_BY_KEY[k || getActiveGrade()] || GRADES[0]; },
    setGrade: function (newKey) {
      const resolved = resolveKey(newKey);
      if (!resolved) return;
      isChangingGrade = false;
      ["filterGrade", "reviewGradeFilter"].forEach((id) => {
        const el = document.getElementById(id);
        if (el) delete el.dataset.scopeAll;
      });
      try {
        localStorage.removeItem("azhar_locked_grade");
        localStorage.removeItem("azhar_selected_grade");
        localStorage.setItem(STORAGE_KEY, resolved);
      } catch (e) {}
      try {
        const u = new URL(window.location.href);
        u.searchParams.set("grade", resolved);
        window.history.replaceState({}, "", u.toString());
      } catch (e) {}
      syncEverything();
      window.dispatchEvent(new CustomEvent("azhar:gradechange", { detail: { gradeKey: resolved } }));
    }
  };

  document.addEventListener("DOMContentLoaded", () => {
    const heroSel = document.getElementById("heroGradeSelect") || document.querySelector(".jump-card select, aside select");
    if (heroSel) {
      heroSel.addEventListener("change", () => {
        if (!isSyncingSelect && heroSel.value) window.AzharGradeLock.setGrade(heroSel.value);
      });
    }

    const goExamsBtn = document.getElementById("heroGoExamsBtn");
    if (goExamsBtn) {
      goExamsBtn.addEventListener("click", (e) => {
      e.preventDefault();
        window.location.href = BASE + "exams.html?grade=" + encodeURIComponent(getActiveGrade());
      });
    }

    const goReviewBtn = document.getElementById("heroGoReviewBtn");
    if (goReviewBtn) {
      goReviewBtn.addEventListener("click", (e) => {
      e.preventDefault();
        window.location.href = BASE + "review.html?grade=" + encodeURIComponent(getActiveGrade());
      });
    }

    // Keep active grade intact if user hits "إعادة ضبط" on exams.html
    document.addEventListener("click", (e) => {
      const btn = e.target && e.target.closest ? e.target.closest("button") : null;
      if (!btn) return;
      const txt = (btn.textContent || "").trim();
      if (btn.id === "scopeReset") return;
      if (txt.includes("إعادة ضبط") || btn.type === "reset") {
        setTimeout(() => {
          const fg = document.getElementById("filterGrade");
          if (fg) syncSelectValue(fg, getActiveGrade());
          window.dispatchEvent(new CustomEvent("azhar:gradechange", { detail: { gradeKey: getActiveGrade() } }));
        }, 0);
      }
    });

    syncEverything();
    setTimeout(syncEverything, 180);
    setTimeout(syncEverything, 700);
  });
})();

/*==AZHAR_RUNNER_GRADE_FIX_V42==*/
(function () {
  if (typeof window === "undefined") return;
  var pathNorm = (window.location.pathname || "").replace(/\\/g, "/");
  if (!/runner(?:\.html)?\/?$/i.test(pathNorm)) return;

  var BASE = window.__AZHAR_BASE || (pathNorm.indexOf("/exams/") !== -1 ? "../" : "./");

  function findCurrentExam() {
    var sp = new URLSearchParams(window.location.search || "");
    var rawId = sp.get("exam") || sp.get("id") || "";
    if (!rawId || !Array.isArray(window.EXAMS_DATA)) return null;
    var clean = rawId.replace(/^EXM-/i, "");
    for (var i = 0; i < window.EXAMS_DATA.length; i++) {
      var ex = window.EXAMS_DATA[i];
      if (!ex) continue;
      if (ex.id === rawId || ex.id === clean || String(ex.id || "").replace(/^EXM-/i, "") === clean) return ex;
    }
    return null;
  }

  function showExamGradeNotice() {
    var banner = document.getElementById("azharGlobalActiveGradeBanner");
    if (!banner || !window.AzharGradeLock) return;
    var ex = findCurrentExam();
    var activeKey = window.AzharGradeLock.getGrade();
    var note = document.getElementById("azharRunnerGradeMismatchNote");
    if (ex && ex.gradeKey && ex.gradeKey !== activeKey) {
      var exMeta = window.AzharGradeLock.getMeta(ex.gradeKey);
      var activeMeta = window.AzharGradeLock.getMeta(activeKey);
      if (!note) {
        note = document.createElement("div");
        note.id = "azharRunnerGradeMismatchNote";
        note.style.cssText = "margin-top:0.55rem; padding:0.5rem 0.7rem; border-radius:8px; background:rgba(245,158,11,0.14); border:1px solid rgba(245,158,11,0.5); font-size:0.84rem; font-weight:700; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.45rem;";
        banner.appendChild(note);
      }
      note.innerHTML = "";
      var span = document.createElement("span");
      span.textContent = "الامتحان المفتوح يتبع «" + (exMeta && exMeta.title ? exMeta.title : ex.gradeKey) + "» بينما الصف المفعّل هو «" + (activeMeta && activeMeta.title ? activeMeta.title : activeKey) + "».";
      var link = document.createElement("a");
      link.href = BASE + "exams.html?grade=" + encodeURIComponent(activeKey) + "&v=42";
      link.className = "btn btn-primary btn-sm";
      link.textContent = "فتح اختبارات " + (activeMeta && activeMeta.title ? activeMeta.title : "الصف المفعّل");
      link.addEventListener("click", function () {
        window.__AZHAR_SKIP_BEFOREUNLOAD = true;
        window.onbeforeunload = null;
      });
      note.appendChild(span);
      note.appendChild(link);
    } else if (note) {
      note.remove();
    }
  }

  if (window.AzharGradeLock && typeof window.AzharGradeLock.setGrade === "function" && !window.AzharGradeLock.__runnerV42) {
    var origSet = window.AzharGradeLock.setGrade;
    window.AzharGradeLock.setGrade = function (newKey) {
      var targetMeta = window.AzharGradeLock.getMeta(newKey);
      var ex = findCurrentExam();
      var currentExamKey = ex && ex.gradeKey ? ex.gradeKey : "";
      if (currentExamKey && newKey === currentExamKey) {
        var drawer = document.getElementById("azharGlobalSwitchDrawer");
        if (drawer) drawer.style.display = "none";
        var res = origSet.apply(this, arguments);
        setTimeout(showExamGradeNotice, 50);
        return res;
      }
      var label = targetMeta && targetMeta.title ? targetMeta.title : newKey;
      var ok = window.confirm("سيتم الخروج من الامتحان الحالي والانتقال إلى اختبارات «" + label + "». هل تريد المتابعة؟");
      if (!ok) return;
      origSet.apply(this, arguments);
      window.__AZHAR_SKIP_BEFOREUNLOAD = true;
      window.onbeforeunload = null;
      window.location.href = BASE + "exams.html?grade=" + encodeURIComponent(window.AzharGradeLock.getGrade()) + "&v=42";
    };
    window.AzharGradeLock.__runnerV42 = true;
  }

  document.addEventListener("DOMContentLoaded", function () {
    setTimeout(showExamGradeNotice, 250);
    setTimeout(showExamGradeNotice, 900);
  });
  window.addEventListener("azhar:dbloaded", function () {
    setTimeout(showExamGradeNotice, 100);
  });
})();
/*==/AZHAR_RUNNER_GRADE_FIX_V42==*/
