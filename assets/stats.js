(function () {
  const SHEET_BASELINE_VISITS = 0; // G1 in Google Sheets is the sole source of truth
  const VISITOR_STORAGE_KEY = "azhar_platform_visitor_stats_v4";
  const DEFAULT_APPS_SCRIPT_URL =
    "https://script.google.com/macros/s/AKfycbznzuNsliAjgYpBVna9eZRkbj-Z6vJbA_2J3O8t7pMM_sJf5fk74p1LsEaAhjXzfvOx-g/exec";

  function getTodayKey() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  }

  function setStatText(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }

  function renderAllCounts(stats) {
    const total = Number(stats.totalVisits || 0);
    const formattedPlus = total > 0 ? total.toLocaleString("en-US") : "—";
    const formattedExact = total.toLocaleString("en-US");

    setStatText("statVisitors", formattedPlus);
    setStatText("statVisitorsHome", formattedPlus);
    setStatText("totalVisitsCount", formattedExact);
    setStatText("todayVisitsCount", String(stats.todayVisits || 1));
    setStatText("lastVisitTime", stats.lastVisit || "الآن");
  }

  function recordLocalStats(isNewSession) {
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

    if (isNewSession) {
      stats.totalVisits = Math.max(SHEET_BASELINE_VISITS, Number(stats.totalVisits || 0)) + 1;
      stats.todayVisits = Number(stats.todayVisits || 0) + 1;
    }
    stats.lastVisit = new Date().toLocaleString("en-US", {
      dateStyle: "medium",
      timeStyle: "short"
    });

    try {
      localStorage.setItem(VISITOR_STORAGE_KEY, JSON.stringify(stats));
    } catch (e) {}

    return stats;
  }

  document.addEventListener("DOMContentLoaded", async () => {
    const SESSION_VISIT_KEY = "azhar_platform_session_counted_v1";
    let isNewSession = false;
    try {
      isNewSession = sessionStorage.getItem(SESSION_VISIT_KEY) !== "1";
    } catch (e) {
      isNewSession = false;
    }
    const stats = recordLocalStats(isNewSession);
    renderAllCounts(stats);
    setTimeout(() => renderAllCounts(stats), 200);

    if (window.AzharSpacedReview) {
      const due = window.AzharSpacedReview.dueCount();
      setStatText("statDueReview", due.toLocaleString("en-US"));
    }

    // احتساب زيارة واحدة لكل جلسة (action=visit) وقراءة فقط في بقية الصفحات (action=getAll)
    const apiAction = isNewSession ? "visit" : "getAll";
    const visitUrl = `${DEFAULT_APPS_SCRIPT_URL}?action=${apiAction}&_t=${Date.now()}`;
    try {
      const res = await fetch(visitUrl, { method: "GET", redirect: "follow" });
      if (res.ok) {
        const data = await res.json();
        const remoteVisits = Number(data.visitors || data.totalVisits || 0);
        if (Number.isFinite(remoteVisits) && remoteVisits > 0) {
          if (isNewSession) {
            try { sessionStorage.setItem(SESSION_VISIT_KEY, "1"); } catch (e) {}
          }
          stats.totalVisits = remoteVisits;
          try {
            localStorage.setItem(VISITOR_STORAGE_KEY, JSON.stringify(stats));
          } catch (e) {}
          renderAllCounts(stats);
        }
      }
    } catch (e) {
      // تم إلغاء إعادة الإرسال بصيغة no-cors لتفادي مضاعفة عدّاد الزيارات G1
    }
  });
})();


/* === مزامنة عدادات الصفحة الرئيسية بالأرقام الغربية من db-manifest.json === */
(function () {
  document.addEventListener("DOMContentLoaded", async () => {
    try {
      const base = window.__AZHAR_BASE || (window.location.pathname.replace(/\\/g, "/").includes("/exams/") ? "../" : "./");
      const res = await fetch(base + "database/db-manifest.json", { cache: "no-store" });
      if (!res.ok) return;
      const mf = await res.json();
      const sCount = Number(mf.subjectsCount || 0);
      const qCount = Number(mf.questionsCount || 0);
      if (sCount > 0) {
        document.querySelectorAll("[data-stat-subjects], #statSubjectsHome").forEach((el) => {
          el.textContent = sCount.toLocaleString("en-US");
        });
      }
      if (qCount > 0) {
        document.querySelectorAll("[data-stat-questions], #statQuestionsHome").forEach((el) => {
          el.textContent = qCount.toLocaleString("en-US") + "+";
        });
      }
    } catch (e) {}
  });
})();
