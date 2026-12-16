(function () {
  const GRADES = [
    { key: "prim1", stage: "prim", label: "الأول الابتدائي", track: "ابتدائي", note: "القرآن الكريم والتربية الإسلامية واللغة العربية والرياضيات (2027)" },
    { key: "prim2", stage: "prim", label: "الثاني الابتدائي", track: "ابتدائي", note: "القرآن الكريم واللغة العربية والرياضيات واللغة الإنجليزية (2027)" },
    { key: "prim3", stage: "prim", label: "الثالث الابتدائي", track: "ابتدائي", note: "القرآن الكريم والعربية والرياضيات والإنجليزية (دون كتاب اكتشف)" },
    { key: "prim4", stage: "prim", label: "الرابع الابتدائي", track: "ابتدائي", note: "العلوم الشرعية والعربية والعلوم والرياضيات والدراسات واللغات" },
    { key: "prim5", stage: "prim", label: "الخامس الابتدائي", track: "ابتدائي", note: "العلوم الشرعية والعربية والعلوم والرياضيات والدراسات واللغات" },
    { key: "prim6", stage: "prim", label: "السادس الابتدائي", track: "ابتدائي", note: "العلوم الشرعية والعربية والعلوم والرياضيات والدراسات واللغات" },
    { key: "prep1", stage: "prep", label: "الأول الإعدادي", track: "إعدادي", note: "العلوم الشرعية والعربية (النحو) والدراسات والثقافية واللغات" },
    { key: "prep2", stage: "prep", label: "الثاني الإعدادي", track: "إعدادي", note: "العلوم الشرعية والعربية (النحو والصرف) والدراسات واللغات" },
    { key: "prep3", stage: "prep", label: "الثالث الإعدادي", track: "إعدادي", note: "الشهادة الإعدادية الأزهرية + الدراسات الاجتماعية الموحدة 2027" },
    { key: "sec1", stage: "sec", label: "الأول الثانوي", track: "ثانوي", note: "العلوم المتكاملة والشرعية والعربية والرياضيات (نظام 2027)" },
    { key: "sec2_sci", stage: "sec", label: "الثاني الثانوي علمي", track: "علمي", note: "يشمل التاريخ المحدّث 2026/2027 (دون كتاب الأحياء) واللغات" },
    { key: "sec2_art", stage: "sec", label: "الثاني الثانوي أدبي", track: "أدبي", note: "المواد الشرعية والعربية والتاريخ والفلسفة والمنطق واللغات" },
    { key: "sec3_sci", stage: "sec", label: "الثالث الثانوي علمي", track: "علمي", note: "الشهادة الثانوية الأزهرية — القسم العلمي ومعاهد اللغات" },
    { key: "sec3_art", stage: "sec", label: "الثالث الثانوي أدبي", track: "أدبي", note: "الشهادة الثانوية الأزهرية — القسم الأدبي" }
  ];

  window.GradesCatalog = GRADES;

  function norm(s) {
    if (typeof window.normalizeArabic === "function") return window.normalizeArabic(s);
    return String(s || "").trim().toLowerCase();
  }

  document.addEventListener("DOMContentLoaded", () => {
    const mount = document.getElementById("gradeHubMount");
    if (!mount) return;

    let activeStage = "all";
    let query = "";

    function render() {
      const nq = norm(query);
      const filtered = GRADES.filter((g) => {
        const matchStage = activeStage === "all" || g.stage === activeStage;
        const matchQuery = !nq || norm(g.label + " " + g.track + " " + g.note).includes(nq);
        return matchStage && matchQuery;
      });

      const tabs = [
        { id: "all", label: "الكل (14)" },
        { id: "prim", label: "الابتدائية (6)" },
        { id: "prep", label: "الإعدادية (3)" },
        { id: "sec", label: "الثانوية (5)" }
      ];

      mount.innerHTML = `
        <div class="card">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.65rem; margin-bottom:0.85rem;">
            <div>
              <h2 class="section-title" style="margin:0;">📚 اختر صفك الدراسي للدخول المباشر لبنك الأسئلة</h2>
              <p class="section-sub">تصفية فورية لجميع مراحل المعاهد الأزهرية ومعاهد اللغات (2026 / 2027)</p>
            </div>
            <input type="search" id="ghQuickSearch" value="${query.replace(/"/g, "&quot;")}"
              placeholder="ابحث عن صف أو شعبة (مثال: 2 ثانوي علمي)..."
              style="min-height:42px; min-width:230px; flex:1; max-width:320px; border-radius:10px; border:1px solid var(--border); padding:0.45rem 0.8rem; font-family:inherit;" />
          </div>

          <div class="grade-tabs" role="tablist" aria-label="تصفية حسب المرحلة الدراسية">
            ${tabs.map((t) => `
              <button type="button" class="grade-tab-btn${activeStage === t.id ? " active" : ""}" data-stage="${t.id}">
                ${t.label}
              </button>
            `).join("")}
          </div>

          <div class="subject-grid">
            ${filtered.map((g) => `
              <article class="subject-card">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:0.4rem;">
                  <span class="badge">${g.track}</span>
                  <span style="font-size:0.78rem; color:var(--text-muted); font-weight:700;">محدّث 2027</span>
                </div>
                <h3 style="font-size:1.05rem; font-weight:800;">${g.label}</h3>
                <p style="font-size:0.86rem; color:var(--text-muted); flex:1;">${g.note}</p>
                <div style="display:grid; grid-template-columns:1fr auto; gap:0.45rem; margin-top:0.25rem;">
                  <a class="btn btn-primary btn-sm" href="./exams.html?grade=${encodeURIComponent(g.key)}">فتح الاختبارات</a>
                  <a class="btn btn-outline btn-sm" href="./review.html?grade=${encodeURIComponent(g.key)}">المراجعة</a>
                </div>
              </article>
            `).join("")}
          </div>
        </div>
      `;

      mount.querySelectorAll("[data-stage]").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeStage = btn.getAttribute("data-stage");
          render();
        });
      });

      const searchEl = document.getElementById("ghQuickSearch");
      if (searchEl) {
        searchEl.addEventListener("input", () => {
          query = searchEl.value;
          const pos = searchEl.selectionStart;
          render();
          const nextInput = document.getElementById("ghQuickSearch");
          if (nextInput) {
            nextInput.focus();
            try { nextInput.setSelectionRange(pos, pos); } catch (e) {}
          }
        });
      }
    }

    render();
  });
})();
