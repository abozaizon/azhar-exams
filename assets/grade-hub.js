(function () {
  const GRADES = [
    { key: "prim1", stage: "ابتدائي", title: "الصف الأول الابتدائي", note: "قرآن • عربية • رياضيات (بدون اكتشف)" },
    { key: "prim2", stage: "ابتدائي", title: "الصف الثاني الابتدائي", note: "تربية إسلامية • عربية • رياضيات" },
    { key: "prim3", stage: "ابتدائي", title: "الصف الثالث الابتدائي", note: "قرآن وتجويد • عربية • رياضيات • إنجليزية" },
    { key: "prim4", stage: "ابتدائي", title: "الصف الرابع الابتدائي", note: "علوم • دراسات اجتماعية • لغات" },
    { key: "prim5", stage: "ابتدائي", title: "الصف الخامس الابتدائي", note: "تكنولوجيا المعلومات • علوم • شرعي" },
    { key: "prim6", stage: "ابتدائي", title: "الصف السادس الابتدائي", note: "تجويد • رياضيات • شهادة ابتدائية" },
    { key: "prep1", stage: "إعدادي", title: "الصف الأول الإعدادي", note: "فقه حنفي • نحو • أصول دين" },
    { key: "prep2", stage: "إعدادي", title: "الصف الثاني الإعدادي", note: "نحو وصرف • أصول دين • فقه" },
    { key: "prep3", stage: "إعدادي", title: "الشهادة الإعدادية الأزهرية", note: "دراسات موحدة • ثقافة إسلامية • رياضيات" },
    { key: "sec1", stage: "ثانوي", title: "الأول الثانوي (بكالوريا / عام)", note: "علوم متكاملة • برمجة وذكاء اصطناعي" },
    { key: "sec2_sci", stage: "ثانوي", title: "الثاني الثانوي — القسم العلمي", note: "فيزياء • تاريخ مصري (بدون أحياء 2027)" },
    { key: "sec2_art", stage: "ثانوي", title: "الثاني الثانوي — القسم الأدبي", note: "تفسير • جغرافيا GIS • تاريخ" },
    { key: "sec3_sci", stage: "ثانوي", title: "الشهادة الثانوية — القسم العلمي", note: "كيمياء • فيزياء • لغات ومستوى رفيع" },
    { key: "sec3_art", stage: "ثانوي", title: "الشهادة الثانوية — القسم الأدبي", note: "بلاغة • علوم شرعية وعربية" }
  ];

  window.AZHAR_GRADES = GRADES;

  window.loadAzharBankScript = function (gradeKey, basePrefix) {
    return new Promise((resolve) => {
      if (!gradeKey || gradeKey === "all") return resolve();
      window.AZHAR_BANKS = window.AZHAR_BANKS || {};
      if (window.AZHAR_BANKS[gradeKey]) return resolve();
      const s = document.createElement("script");
      s.src = (basePrefix || "./") + "assets/bank/" + encodeURIComponent(gradeKey) + ".js";
      s.onload = () => resolve();
      s.onerror = () => resolve();
      document.head.appendChild(s);
    });
  };

  window.loadAllAzharBanks = function (basePrefix) {
    return Promise.all(GRADES.map((g) => window.loadAzharBankScript(g.key, basePrefix)));
  };

  document.addEventListener("DOMContentLoaded", () => {
    const mount = document.getElementById("gradeHubMount");
    if (!mount) return;
    let activeStage = "الكل";
    const stages = ["الكل", "ابتدائي", "إعدادي", "ثانوي"];

    function render() {
      const visible = activeStage === "الكل" ? GRADES : GRADES.filter((g) => g.stage === activeStage);
      mount.innerHTML = `
        <div class="grade-hub-panel">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.75rem;">
            <div>
              <h2 class="section-title" style="margin:0;">🧭 بوابة الصفوف الدراسية (14 صفاً ومساراً)</h2>
              <p class="section-subtitle">اختر المرحلة أو الصف للانتقال المباشر إلى بنك الأسئلة المعتمد لعام 2026/2027</p>
            </div>
            <a class="btn btn-primary btn-sm" href="./exams.html">عرض كافة الاختبارات</a>
          </div>
          <div class="stage-tabs">
            ${stages.map((st) => `<button type="button" class="stage-tab ${st === activeStage ? "active" : ""}" data-stage="${st}">${st === "الكل" ? "جميع المراحل (14)" : "المرحلة " + st}</button>`).join("")}
          </div>
          <div class="grade-pills">
            ${visible.map((g) => `
              <a class="grade-pill" href="./exams.html?grade=${encodeURIComponent(g.key)}">
                <span>${g.title}</span>
                <small>${g.note}</small>
              </a>
            `).join("")}
          </div>
        </div>
      `;
      mount.querySelectorAll(".stage-tab").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeStage = btn.getAttribute("data-stage");
          render();
        });
      });
    }
    render();
  });
})();
