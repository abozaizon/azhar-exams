/* ==========================================================================
   مستكشف الصفوف الدراسية الموحد (14 صفاً ومساراً) — الأزهر الشريف 2026/2027
   ========================================================================== */
(function () {
  window.normalizeArabic = window.normalizeArabic || function (str) {
    return String(str || "")
      .replace(/[\u064B-\u065F\u0670]/g, "")
      .replace(/[أإآٱ]/g, "ا")
      .replace(/ة/g, "ه")
      .replace(/ى/g, "ي")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  };

  const ALL_GRADES = [
    {
      key: "prim1",
      stage: "primary",
      stageLabel: "المرحلة الابتدائية",
      shortLabel: "أولى ابتدائي",
      title: "الصف الأول الابتدائي الأزهري (2026/2027)",
      note: "خطة 2026/2027: القرآن الكريم، التربية الإسلامية، اللغة العربية، الرياضيات، الإنجليزية (تم إلغاء كتاب اكتشف).",
      subjects: ["القرآن الكريم", "التربية الإسلامية", "اللغة العربية", "الرياضيات", "اللغة الإنجليزية"]
    },
    {
      key: "prim2",
      stage: "primary",
      stageLabel: "المرحلة الابتدائية",
      shortLabel: "ثانية ابتدائي",
      title: "الصف الثاني الابتدائي الأزهري (2026/2027)",
      note: "خطة 2026/2027: القرآن الكريم، التربية الإسلامية، اللغة العربية، الرياضيات، الإنجليزية (تم إلغاء كتاب اكتشف).",
      subjects: ["القرآن الكريم", "التربية الإسلامية", "اللغة العربية", "الرياضيات", "اللغة الإنجليزية"]
    },
    {
      key: "prim3",
      stage: "primary",
      stageLabel: "المرحلة الابتدائية",
      shortLabel: "ثالثة ابتدائي",
      title: "الصف الثالث الابتدائي الأزهري (2026/2027)",
      note: "خطة 2026/2027: القرآن الكريم وتجويده، التربية الإسلامية، اللغة العربية، الرياضيات، الإنجليزية (تم إلغاء كتاب اكتشف).",
      subjects: ["القرآن الكريم وتجويده", "التربية الإسلامية", "اللغة العربية", "الرياضيات", "اللغة الإنجليزية"]
    },
    {
      key: "prim4",
      stage: "primary",
      stageLabel: "المرحلة الابتدائية",
      shortLabel: "رابعة ابتدائي",
      title: "الصف الرابع الابتدائي الأزهري (2026/2027)",
      note: "المقررات المعتمدة للمرحلة الابتدائية العليا 2026/2027.",
      subjects: ["القرآن الكريم وتجويده", "التربية الإسلامية", "اللغة العربية", "الرياضيات", "العلوم", "الدراسات الاجتماعية", "اللغة الإنجليزية", "تكنولوجيا المعلومات"]
    },
    {
      key: "prim5",
      stage: "primary",
      stageLabel: "المرحلة الابتدائية",
      shortLabel: "خامسة ابتدائي",
      title: "الصف الخامس الابتدائي الأزهري (2026/2027)",
      note: "المقررات المعتمدة للمرحلة الابتدائية العليا 2026/2027.",
      subjects: ["القرآن الكريم وتجويده", "التربية الإسلامية", "اللغة العربية", "الرياضيات", "العلوم", "الدراسات الاجتماعية", "اللغة الإنجليزية", "تكنولوجيا المعلومات"]
    },
    {
      key: "prim6",
      stage: "primary",
      stageLabel: "المرحلة الابتدائية",
      shortLabel: "سادسة ابتدائي",
      title: "الشهادة الابتدائية الأزهرية — الصف السادس (2026/2027)",
      note: "المقررات المعتمدة للشهادة الابتدائية الأزهرية 2026/2027.",
      subjects: ["القرآن الكريم وتجويده", "التربية الإسلامية", "اللغة العربية", "الرياضيات", "العلوم", "الدراسات الاجتماعية", "اللغة الإنجليزية", "تكنولوجيا المعلومات"]
    },
    {
      key: "prep1",
      stage: "prep",
      stageLabel: "المرحلة الإعدادية",
      shortLabel: "أولى إعدادي",
      title: "الصف الأول الإعدادي الأزهري (2026/2027)",
      note: "يشمل الفقه (حنفي/شافعي)، أصول الدين، النحو، المطالعة والنصوص، العلوم، الرياضيات، الدراسات، واللغات.",
      subjects: ["القرآن الكريم", "الفقه", "أصول الدين", "النحو", "المطالعة والنصوص", "العلوم", "الرياضيات", "الدراسات الاجتماعية", "اللغة الإنجليزية"]
    },
    {
      key: "prep2",
      stage: "prep",
      stageLabel: "المرحلة الإعدادية",
      shortLabel: "ثانية إعدادي",
      title: "الصف الثاني الإعدادي الأزهري (2026/2027)",
      note: "يشمل النحو والصرف، الفقه، أصول الدين، العلوم، الرياضيات، الدراسات الاجتماعية، واللغات.",
      subjects: ["القرآن الكريم", "الفقه", "أصول الدين", "النحو والصرف", "المطالعة والنصوص", "العلوم", "الرياضيات", "الدراسات الاجتماعية", "اللغة الإنجليزية"]
    },
    {
      key: "prep3",
      stage: "prep",
      stageLabel: "المرحلة الإعدادية",
      shortLabel: "ثالثة إعدادي",
      title: "الشهادة الإعدادية الأزهرية — الصف الثالث (2026/2027)",
      note: "توحيد الدراسات الاجتماعية (جغرافيا وتاريخ) وإدراج الثقافة الإسلامية وفق مواصفات 2026/2027.",
      subjects: ["القرآن الكريم", "الفقه", "أصول الدين", "النحو والصرف", "الثقافة الإسلامية", "الدراسات الاجتماعية الموحدة", "العلوم", "الرياضيات", "اللغة الإنجليزية"]
    },
    {
      key: "sec1",
      stage: "sec",
      stageLabel: "المرحلة الثانوية",
      shortLabel: "أولى ثانوي",
      title: "الصف الأول الثانوي الأزهري — عام وبكالوريا (2026/2027)",
      note: "يدعم العلوم المتكاملة، البرمجة والذكاء الاصطناعي، والعلوم الشرعية والعربية والمسار المزدوج.",
      subjects: ["القرآن الكريم", "الفقه", "التفسير والحديث", "التوحيد", "النحو والصرف", "البلاغة والأدب", "العلوم المتكاملة", "الرياضيات", "البرمجة والذكاء الاصطناعي", "اللغة الإنجليزية"]
    },
    {
      key: "sec2_sci",
      stage: "sec",
      stageLabel: "المرحلة الثانوية",
      shortLabel: "ثانية ثانوي علمي",
      title: "الصف الثاني الثانوي الأزهري — القسم العلمي (2026/2027)",
      note: "تحديث 2026/2027: إدراج التاريخ المصري وإلغاء مادة الأحياء نهائياً من القسم العلمي.",
      subjects: ["القرآن الكريم", "الفقه", "التفسير والحديث", "التوحيد", "النحو والصرف", "البلاغة", "الرياضيات البحتة", "الفيزياء", "الكيمياء", "التاريخ", "اللغة الإنجليزية"]
    },
    {
      key: "sec2_art",
      stage: "sec",
      stageLabel: "المرحلة الثانوية",
      shortLabel: "ثانية ثانوي أدبي",
      title: "الصف الثاني الثانوي الأزهري — القسم الأدبي (2026/2027)",
      note: "المقررات الشرعية والعربية والأدبية (التاريخ، الجغرافيا، علم النفس، المنطق) لعام 2026/2027.",
      subjects: ["القرآن الكريم", "الفقه", "التفسير والحديث", "التوحيد", "النحو والصرف", "البلاغة والعروض", "التاريخ", "الجغرافيا", "علم النفس", "اللغة الإنجليزية"]
    },
    {
      key: "sec3_sci",
      stage: "sec",
      stageLabel: "المرحلة الثانوية",
      shortLabel: "ثالثة ثانوي علمي",
      title: "الشهادة الثانوية الأزهرية — القسم العلمي (2026/2027)",
      note: "بنك الشهادة الثانوية الأزهرية علمي (العلوم الشرعية والعربية، الفيزياء، الكيمياء، الأحياء، الرياضيات البحتة والتطبيقية، واللغات).",
      subjects: ["القرآن الكريم", "الفقه", "التفسير", "الحديث", "التوحيد", "النحو", "الصرف", "البلاغة", "الأدب والنصوص", "الفيزياء", "الكيمياء", "الأحياء", "الرياضيات", "اللغة الإنجليزية"]
    },
    {
      key: "sec3_art",
      stage: "sec",
      stageLabel: "المرحلة الثانوية",
      shortLabel: "ثالثة ثانوي أدبي",
      title: "الشهادة الثانوية الأزهرية — القسم الأدبي (2026/2027)",
      note: "بنك الشهادة الثانوية الأزهرية أدبي (العلوم الشرعية والعربية، التاريخ، الجغرافيا، الفلسفة والمنطق، واللغات).",
      subjects: ["القرآن الكريم", "الفقه", "التفسير", "الحديث", "التوحيد", "النحو", "الصرف", "البلاغة", "الأدب والنصوص", "التاريخ", "الجغرافيا", "الفلسفة والمنطق", "اللغة الإنجليزية"]
    }
  ];

  window.AZHAR_GRADES = ALL_GRADES;

  function renderGradeHub() {
    const mount = document.getElementById("gradeHubMount");
    if (!mount) return;

    let activeStage = "all";
    let searchTerm = "";

    const stages = [
      { id: "all", label: "الكل (14)" },
      { id: "primary", label: "الابتدائية (6)" },
      { id: "prep", label: "الإعدادية (3)" },
      { id: "sec", label: "الثانوية (5)" }
    ];

    function paint() {
      const q = window.normalizeArabic(searchTerm);
      const filtered = ALL_GRADES.filter((g) => {
        const matchStage = activeStage === "all" || g.stage === activeStage;
        if (!matchStage) return false;
        if (!q) return true;
        const hay = window.normalizeArabic(g.title + " " + g.shortLabel + " " + g.note + " " + g.subjects.join(" "));
        return hay.includes(q);
      });

      const pillsHtml = stages.map((st) => {
        const isActive = activeStage === st.id;
        return `<button type="button" data-stage="${st.id}" class="btn btn-sm ${isActive ? "btn-primary" : "btn-outline"}" style="border-radius:999px; font-weight:700; min-height:40px; padding:0.45rem 0.95rem;">${st.label}</button>`;
      }).join("");

      const cardsHtml = filtered.length ? filtered.map((g) => `
        <article class="card" style="display:flex; flex-direction:column; justify-content:space-between; gap:0.75rem; border:1px solid var(--border); border-radius:14px; padding:1rem; background:var(--card-bg, #fff);">
          <div>
            <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; flex-wrap:wrap; margin-bottom:0.45rem;">
              <span class="badge" style="font-size:0.78rem;">${g.stageLabel}</span>
              <span style="font-size:0.8rem; color:var(--text-muted); font-weight:700;">${g.subjects.length} مقررات</span>
            </div>
            <h3 style="font-size:1.05rem; font-weight:800; margin:0 0 0.35rem 0; color:var(--primary);">${g.title}</h3>
            <p style="font-size:0.86rem; color:var(--text-muted); margin:0 0 0.6rem 0; line-height:1.55;">${g.note}</p>
            <div style="display:flex; flex-wrap:wrap; gap:0.35rem;">
              ${g.subjects.slice(0, 6).map((s) => `<span style="font-size:0.76rem; padding:0.2rem 0.55rem; border-radius:999px; background:var(--bg-soft, #f3f6f4); border:1px solid var(--border, #dce5df);">${s}</span>`).join("")}
              ${g.subjects.length > 6 ? `<span style="font-size:0.76rem; padding:0.2rem 0.55rem; color:var(--text-muted);">+${g.subjects.length - 6}</span>` : ""}
            </div>
          </div>
          <div style="display:flex; gap:0.5rem; flex-wrap:wrap; margin-top:0.35rem;">
            <a href="./exams.html?grade=${g.key}" class="btn btn-primary btn-sm" style="flex:1; text-align:center;">ابدأ الاختبارات</a>
            <a href="./review.html?grade=${g.key}" class="btn btn-outline btn-sm" style="flex:1; text-align:center;">مراجعة سريعة</a>
          </div>
        </article>
      `).join("") : `<div class="card" style="grid-column:1/-1; text-align:center; padding:1.5rem;"><p style="margin:0; color:var(--text-muted);">لا توجد صفوف أو مواد مطابقة لعبارة البحث.</p></div>`;

      mount.innerHTML = `
        <div style="display:flex; flex-direction:column; gap:0.85rem;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.65rem;">
            <div style="display:flex; gap:0.45rem; flex-wrap:wrap; overflow-x:auto; padding-bottom:0.2rem;">
              ${pillsHtml}
            </div>
            <input type="search" id="gradeHubSearchInput" value="${searchTerm.replace(/"/g, "&quot;")}" placeholder="ابحث بالصف أو المادة (مثال: ثالثة ابتدائي، تجويد، نحو)..." style="min-width:240px; flex:1; max-width:360px; padding:0.5rem 0.85rem; border-radius:10px; border:1px solid var(--border, #cfd8d3);" />
          </div>
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(275px, 1fr)); gap:0.9rem;">
            ${cardsHtml}
          </div>
        </div>
      `;

      mount.querySelectorAll("[data-stage]").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeStage = btn.getAttribute("data-stage") || "all";
          paint();
        });
      });

      const inp = document.getElementById("gradeHubSearchInput");
      if (inp) {
        inp.addEventListener("input", (e) => {
          searchTerm = e.target.value || "";
          const pos = inp.selectionStart || searchTerm.length;
          paint();
          const nextInp = document.getElementById("gradeHubSearchInput");
          if (nextInp) {
            nextInp.focus();
            try { nextInp.setSelectionRange(pos, pos); } catch (err) {}
          }
        });
      }
    }

    paint();
  }

  function syncQuickSelectors() {
    const primOpts = ALL_GRADES.filter((g) => g.stage === "primary")
      .map((g) => `<option value="${g.key}">${g.title.replace(" (2026/2027)", "")}</option>`)
      .join("");
    document.querySelectorAll("select").forEach((sel) => {
      if (sel.querySelector('option[value="prep1"]') && !sel.querySelector('option[value="prim1"]')) {
        const prep1Opt = sel.querySelector('option[value="prep1"]');
        prep1Opt.insertAdjacentHTML("beforebegin", primOpts);
      }
    });
  }

  function boot() {
    renderGradeHub();
    syncQuickSelectors();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
