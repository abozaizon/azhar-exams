(function () {
  window.renderStudyTools = function (mountId) {
    const el = document.getElementById(mountId);
    if (!el) return;
    el.innerHTML = `
      <div class="card">
        <h2 class="section-title">🧪 أدوات المذاكرة التفاعلية والمختبرات الافتراضية</h2>
        <div class="grid-cards">
          <div class="exam-card">
            <div>
              <span class="badge">التكرار المتباعد</span>
              <h3 style="margin:0.45rem 0;">المراجعة الشاملة والأخطاء</h3>
              <p style="color:var(--text-muted); font-size:0.9rem;">مراجعة الأسئلة بالتعليل العلمي وجدولة أخطائك تلقائياً قبل الامتحان.</p>
            </div>
            <a class="btn btn-primary" href="./review.html">بدء المراجعة الشاملة</a>
          </div>
          <div class="exam-card">
            <div>
              <span class="badge">العب وافهم</span>
              <h3 style="margin:0.45rem 0;">لعبة ربط المفاهيم</h3>
              <p style="color:var(--text-muted); font-size:0.9rem;">طابق المصطلحات الشرعية والعربية والعلمية بأحكامها وتعريفاتها.</p>
            </div>
            <a class="btn btn-primary" href="./game.html">ابدأ اللعبة التفاعلية</a>
          </div>
          <div class="exam-card">
            <div>
              <span class="badge">جداول 2026 / 2027</span>
              <h3 style="margin:0.45rem 0;">جدول الامتحانات والعدّ التنازلي</h3>
              <p style="color:var(--text-muted); font-size:0.9rem;">مواعيد امتحانات الفصل الدراسي الأول وتحديثات مناهج 2026/2027.</p>
            </div>
            <a class="btn btn-primary" href="./schedule.html">عرض الجدول والمواصفات</a>
          </div>
        </div>
      </div>
    `;
  };
})();
