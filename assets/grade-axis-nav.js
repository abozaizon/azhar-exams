/* === AZHAR_GRADE_AXIS_NAVIGATION_V29 === */
(function () {
  if (window.__AZHAR_GRADE_AXIS_V29__) return;
  window.__AZHAR_GRADE_AXIS_V29__ = true;

  const GRADE_META = {
    prim1: { stage: "المرحلة الابتدائية", label: "الصف الأول الابتدائي الأزهري", tracks: ["عام"] },
    prim2: { stage: "المرحلة الابتدائية", label: "الصف الثاني الابتدائي الأزهري", tracks: ["عام", "لغات"] },
    prim3: { stage: "المرحلة الابتدائية", label: "الصف الثالث الابتدائي الأزهري", tracks: ["عام", "لغات"] },
    prim4: { stage: "المرحلة الابتدائية", label: "الصف الرابع الابتدائي الأزهري", tracks: ["عام", "لغات"] },
    prim5: { stage: "المرحلة الابتدائية", label: "الصف الخامس الابتدائي الأزهري", tracks: ["عام", "لغات"] },
    prim6: { stage: "المرحلة الابتدائية", label: "الشهادة الابتدائية الأزهرية", tracks: ["عام", "لغات"] },
    prep1: { stage: "المرحلة الإعدادية", label: "الصف الأول الإعدادي الأزهري", tracks: ["عام", "لغات"] },
    prep2: { stage: "المرحلة الإعدادية", label: "الصف الثاني الإعدادي الأزهري", tracks: ["عام", "لغات"] },
    prep3: { stage: "المرحلة الإعدادية", label: "الشهادة الإعدادية الأزهرية", tracks: ["عام", "لغات"] },
    sec1: { stage: "المرحلة الثانوية", label: "الصف الأول الثانوي الأزهري", tracks: ["عام", "لغات"] },
    sec2_sci: { stage: "المرحلة الثانوية", label: "الثاني الثانوي (علمي)", tracks: ["علمي", "لغات"] },
    sec2_art: { stage: "المرحلة الثانوية", label: "الثاني الثانوي (أدبي)", tracks: ["أدبي", "لغات"] },
    sec3_sci: { stage: "المرحلة الثانوية", label: "الثالث الثانوي (علمي)", tracks: ["علمي", "لغات"] },
    sec3_art: { stage: "المرحلة الثانوية", label: "الثالث الثانوي (أدبي)", tracks: ["أدبي", "لغات"] }
  };

  function norm(s) {
    return String(s || "")
      .replace(/[\u064B-\u065F\u0670]/g, "")
      .replace(/[أإآٱ]/g, "ا")
      .replace(/ة/g, "ه")
      .replace(/ى/g, "ي")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }

  function detectGradeKey() {
    if (window.AzharGradeLock && typeof window.AzharGradeLock.getGrade === "function") {
      const k = window.AzharGradeLock.getGrade();
      if (GRADE_META[k]) return k;
    }
    const gSel = document.getElementById("filterGrade") || document.getElementById("reviewGradeFilter") || document.getElementById("heroGradeSelect");
    if (gSel && GRADE_META[gSel.value]) return gSel.value;
    const pGrade = new URLSearchParams(window.location.search).get("grade");
    if (pGrade && GRADE_META[pGrade]) return pGrade;
    return "prep1";
  }

  function findTrackSelect() {
    const byId = document.getElementById("filterTrack") || document.getElementById("trackSelect") || document.getElementById("branchSelect");
    if (byId) return byId;
    const selects = Array.from(document.querySelectorAll("select")).filter((s) => !/^scope/.test(s.id) && !s.classList.contains("scope-gold"));
    return selects.find((s) => {
      const txt = norm(s.textContent);
      return txt.includes("بكالوريا") || txt.includes("شعبه") || txt.includes("مسار") || txt.includes("لغات");
    }) || null;
  }

  function syncTrackOptions(gradeKey) {
    const trackSel = findTrackSelect();
    if (!trackSel) return;
    const meta = GRADE_META[gradeKey] || GRADE_META.prep1;
    const allowed = new Set(meta.tracks);
    const currentVal = trackSel.value;

    trackSel.innerHTML = "";
    const allOpt = document.createElement("option");
    allOpt.value = "";
    allOpt.textContent = "جميع المسارات المتاحة لـ " + meta.label;
    trackSel.appendChild(allOpt);

    allowed.forEach((tr) => {
      const opt = document.createElement("option");
      opt.value = tr;
      if (tr === "عام") opt.textContent = "المسار الأزهري العام";
      else if (tr === "لغات") opt.textContent = "مسار اللغات (English)";
      else if (tr === "علمي") opt.textContent = "القسم العلمي";
      else if (tr === "أدبي") opt.textContent = "القسم الأدبي";
      else opt.textContent = tr;
      trackSel.appendChild(opt);
    });

    if (currentVal && allowed.has(currentVal)) {
      trackSel.value = currentVal;
    } else {
      trackSel.value = "";
    }
  }

  function renderGradeQuickSubjects(gradeKey) {
    const meta = GRADE_META[gradeKey] || GRADE_META.prep1;
    const searchInput = document.getElementById("filterSearch") || document.querySelector("input[type='search'], input[placeholder*='مادة'], input[placeholder*='درس']");
    const anchor = (searchInput && (searchInput.closest(".card, .filter-card, form, div") || searchInput.parentElement)) || document.querySelector("main .card, main");
    if (!anchor) return;

    let bar = document.getElementById("azharGradeQuickSubjectsBar");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "azharGradeQuickSubjectsBar";
      bar.style.cssText = "margin-top:0.85rem; padding-top:0.75rem; border-top:1px dashed var(--border, #dce5df);";
      anchor.appendChild(bar);
    }

    const dbSubjects = (window.AZHAR_RELATIONAL_DB && Array.isArray(window.AZHAR_RELATIONAL_DB.subjects))
      ? window.AZHAR_RELATIONAL_DB.subjects
      : [];
    const gradeNorm = norm(meta.label).replace(/الازهري/g, "").trim();

    const matchedSubs = dbSubjects
      .filter((s) => norm(s.الصف || s.grade || "").includes(gradeNorm) || norm(s.الصف_id || "").includes(gradeKey.replace("prim", "p").replace("prep", "m").replace("sec", "s")))
      .map((s) => s.اسم_المادة || s.subject || s.name)
      .filter(Boolean);

    const uniqueSubs = Array.from(new Set(matchedSubs)).slice(0, 10);
    const chips = uniqueSubs.length
      ? uniqueSubs
      : (meta.stage === "المرحلة الابتدائية"
          ? ["القرآن الكريم", "التربية الإسلامية", "اللغة العربية", "الرياضيات", "اللغة الإنجليزية"]
          : meta.stage === "المرحلة الإعدادية"
          ? ["القرآن الكريم", "الفقه", "أصول الدين", "النحو والصرف", "الرياضيات", "الدراسات الاجتماعية"]
          : ["القرآن الكريم", "التفسير", "الحديث", "الفقه", "النحو", "الصرف", "البلاغة", "الأدب"]);

    const activeTerm = norm(searchInput ? searchInput.value : "");
    bar.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.4rem; margin-bottom:0.5rem;">
        <span style="font-size:0.84rem; font-weight:800; color:var(--primary, #0f5132);">⚡ وصول سريع لمواد ${meta.label}:</span>
        ${activeTerm ? `<button type="button" id="azharClearQuickSubBtn" class="btn btn-outline btn-sm" style="padding:0.2rem 0.55rem; font-size:0.76rem;">إظهار كل مواد الصف</button>` : ""}
      </div>
      <div style="display:flex; flex-wrap:wrap; gap:0.4rem;">
        ${chips.map((sub) => {
          const isSel = activeTerm && norm(sub).includes(activeTerm);
          return `<button type="button" class="btn ${isSel ? "btn-primary" : "btn-outline"} btn-sm" data-quick-sub="${sub.replace(/"/g, "&quot;")}" style="padding:0.32rem 0.7rem; font-size:0.8rem; border-radius:999px;">${sub}</button>`;
        }).join("")}
      </div>
    `;

        bar.querySelectorAll("[data-quick-sub]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const val = btn.getAttribute("data-quick-sub") || "";
        const isExamsPage = /exams\.html$/i.test(window.location.pathname) || !!document.getElementById("examsCatalogList") || !!document.getElementById("filterSearch");
        const live = isExamsPage ? document.getElementById("filterSearch") : null;
        if (live && live.getClientRects().length > 0) {
          live.value = live.value === val ? "" : val;
          live.dispatchEvent(new Event("input", { bubbles: true }));
          live.dispatchEvent(new Event("change", { bubbles: true }));
          renderGradeQuickSubjects(gradeKey);
          try { live.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (e) {}
        } else {
          const base = window.location.pathname.indexOf("/exams/") !== -1 ? "../" : "./";
          window.location.href = base + "exams.html?grade=" + encodeURIComponent(gradeKey) + "&subject=" + encodeURIComponent(val);
        }
      });
    });

    const clearBtn = document.getElementById("azharClearQuickSubBtn");
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        if (searchInput) {
          searchInput.value = "";
          searchInput.dispatchEvent(new Event("input", { bubbles: true }));
          searchInput.dispatchEvent(new Event("change", { bubbles: true }));
        }
        renderGradeQuickSubjects(gradeKey);
      });
    }
  }

  function enhanceEmptyStateWithGradeSwitch(gradeKey) {
    const meta = GRADE_META[gradeKey] || GRADE_META.prep1;
    const boxes = Array.from(document.querySelectorAll(".card, div"));
    boxes.forEach((box) => {
      if (box.id === "azharGradeQuickSubjectsBar" || box.id === "azharGlobalActiveGradeBanner") return;
      const txt = norm(box.textContent);
      if ((txt.includes("لا توجد اختبارات") || txt.includes("لم يتم العثور")) && txt.length < 220 && !box.querySelector("[data-azhar-switch-now]")) {
        const wrap = document.createElement("div");
        wrap.style.cssText = "margin-top:0.75rem; display:flex; gap:0.5rem; justify-content:center; flex-wrap:wrap;";
        wrap.innerHTML = `<button type="button" class="btn btn-gold btn-sm" data-azhar-switch-now="1">🔄 تغيير الصف الدراسي (الحالي: ${meta.label})</button>`;
        box.appendChild(wrap);
        wrap.querySelector("[data-azhar-switch-now]").addEventListener("click", () => {
          const switchBtn = document.getElementById("azharToggleGlobalSwitchBtn") || document.getElementById("azharChangeGradeHomeBtn");
          if (switchBtn) {
            switchBtn.click();
          } else if (window.AzharGradeLock) {
            window.AzharGradeLock.setGrade(gradeKey === "prep1" ? "sec2_sci" : "prep1");
          }
        });
      }
    });
  }

  function applyGradeAxis() {
    const gradeKey = detectGradeKey();
    syncTrackOptions(gradeKey);
    renderGradeQuickSubjects(gradeKey);
    enhanceEmptyStateWithGradeSwitch(gradeKey);
  }

  document.addEventListener("DOMContentLoaded", () => {
    applyGradeAxis();
    setTimeout(applyGradeAxis, 250);
    setTimeout(applyGradeAxis, 900);
  });

  window.addEventListener("azhar:gradechange", applyGradeAxis);
  window.addEventListener("azhar:dbloaded", applyGradeAxis);
})();
