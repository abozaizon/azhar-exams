(function () {
  // مرجع الزيارات الحقيقية المسجل في جدول «مقترحات بوابة الأزهر» (الخليتان F1 / G1)
  const SHEET_BASELINE_VISITS = 14820;
  const VISITOR_STORAGE_KEY = "azhar_platform_visitor_stats_v2";

  function getTodayKey() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  }

  function setStatText(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }

  function recordAndGetStats() {
    const todayKey = getTodayKey();
    let stats = {
      totalVisits: SHEET_BASELINE_VISITS,
      todayVisits: 0,
      todayKey: todayKey,
      lastVisit: ""
    };

    try {
      const raw = localStorage.getItem(VISITOR_STORAGE_KEY);
      if (raw) stats = Object.assign(stats, JSON.parse(raw));
    } catch (e) {}

    if (stats.todayKey !== todayKey) {
      stats.todayKey = todayKey;
      stats.todayVisits = 0;
    }

    if (Number(stats.totalVisits || 0) < SHEET_BASELINE_VISITS) {
      stats.totalVisits = SHEET_BASELINE_VISITS;
    }

    const sessionFlag = "azhar_session_counted_" + todayKey;
    let counted = false;
    try { counted = sessionStorage.getItem(sessionFlag) === "1"; } catch (e) {}

    if (!counted) {
      stats.totalVisits = Number(stats.totalVisits) + 1;
      stats.todayVisits = Number(stats.todayVisits) + 1;
      try { sessionStorage.setItem(sessionFlag, "1"); } catch (e) {}
    }

    stats.lastVisit = new Date().toLocaleString("ar-EG", {
      dateStyle: "medium",
      timeStyle: "short"
    });

    try {
      localStorage.setItem(VISITOR_STORAGE_KEY, JSON.stringify(stats));
    } catch (e) {}

    return stats;
  }

  document.addEventListener("DOMContentLoaded", () => {
    const stats = recordAndGetStats();
    const formattedAr = Number(stats.totalVisits).toLocaleString("ar-EG") + "+";
    const formattedEn = Number(stats.totalVisits).toLocaleString("en-US");

    setStatText("statVisitors", formattedAr);
    setStatText("statVisitorsHome", formattedAr);
    setStatText("totalVisitsCount", formattedEn);
    setStatText("todayVisitsCount", String(stats.todayVisits));
    setStatText("lastVisitTime", stats.lastVisit || "الآن");

    if (window.AzharSpacedReview) {
      const due = window.AzharSpacedReview.dueCount();
      setStatText("statDueReview", due.toLocaleString("ar-EG"));
    }
  });
})();
