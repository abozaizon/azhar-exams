(function () {
  const GRADES = [
    { key: "prep1", label: "الأول الإعدادي", track: "إعدادي", note: "العلوم الشرعية والعربية والثقافية واللغات" },
    { key: "prep2", label: "الثاني الإعدادي", track: "إعدادي", note: "العلوم الشرعية والعربية والثقافية واللغات" },
    { key: "prep3", label: "الثالث الإعدادي", track: "إعدادي", note: "الشهادة الإعدادية الأزهرية + الدراسات الموحدة 2027" },
    { key: "sec1", label: "الأول الثانوي", track: "ثانوي", note: "العلوم المتكاملة والشرعية والعربية (نظام 2027)" },
    { key: "sec2_sci", label: "الثاني الثانوي علمي", track: "علمي", note: "يشمل التاريخ المحدّث 2026/2027 (دون الأحياء)" },
    { key: "sec2_art", label: "الثاني الثانوي أدبي", track: "أدبي", note: "المواد الشرعية والعربية والفلسفة والمنطق واللغات" },
    { key: "sec3_sci", label: "الثالث الثانوي علمي", track: "علمي", note: "الشهادة الثانوية الأزهرية — القسم العلمي واللغات" },
    { key: "sec3_art", label: "الثالث الثانوي أدبي", track: "أدبي", note: "الشهادة الثانوية الأزهرية — القسم الأدبي" }
  ];

  window.GradesCatalog = GRADES;

  document.addEventListener("DOMContentLoaded", () => {
    const mount = document.getElementById("gradeHubMount");
    if (!mount) return;

    mount.innerHTML = `
      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.85rem;">
          <h2 class="section-title" style="margin:0;">📚 اختر صفك الدراسي للدخول المباشر لبنك الأسئلة</h2>
          <a class="btn btn-outline btn-sm" href="./exams.html">عرض كل الصفوف والمواد</a>
        </div>
        <div class="subject-grid">
          ${GRADES.map((g) => `
            <div class="subject-card">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <span class="badge">${g.track}</span>
                <span style="font-size:0.82rem; color:var(--text-muted); font-weight:700;">محدّث 2027</span>
              </div>
              <h3 style="font-size:1.08rem; font-weight:800;">${g.label}</h3>
              <p style="font-size:0.88rem; color:var(--text-muted); flex:1;">${g.note}</p>
              <a class="btn btn-primary btn-sm" href="./exams.html?grade=${encodeURIComponent(g.key)}">فتح نماذج الصف</a>
            </div>
          `).join("")}
        </div>
      </div>
    `;
  });
})();
