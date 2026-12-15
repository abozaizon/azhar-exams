// Western digits enforced across all visitor and review counters (en-US).
(function () {
  // مرجع الزيارات الحقيقية المسجل في جدول «مقترحات بوابة الأزهر» (الخليتان F1 / G1)
  const SHEET_BASELINE_VISITS = 14820;
  const VISITOR_STORAGE_KEY = "azhar_platform_visitor_stats_v3";
  const URL_STORAGE_KEY = "azhar_apps_script_url_v1";
  const DEFAULT_APPS_SCRIPT_URL = window.AZHAR_APPS_SCRIPT_URL || "https://script.google.com/macros/s/AKfycbznzuNsliAjgYpBVna9eZRkbj-Z6vJbA_2J3O8t7pMM_sJf5fk74p1LsEaAhjXzfvOx-g/exec";

  function getScriptUrl() {
    try {
      const saved = localStorage.getItem(URL_STORAGE_KEY);
      if (saved && saved.startsWith("https://script.google.com/")) return saved.trim();
    } catch (e) {}
    return DEFAULT_APPS_SCRIPT_URL;
  }

  function getTodayKey() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  }

  function setStatText(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }

  function renderAllCounts(stats) {
    const total = Math.max(SHEET_BASELINE_VISITS, Number(stats.totalVisits || SHEET_BASELINE_VISITS));
    const formattedAr = total.toLocaleString("en-US") + "+"; // Western digits (en-US)
    const formattedEn = total.toLocaleString("en-US");

    setStatText("statVisitors", formattedAr);
    setStatText("statVisitorsHome", formattedAr);
    setStatText("totalVisitsCount", formattedEn);
    setStatText("todayVisitsCount", String(stats.todayVisits || 1));
    setStatText("lastVisitTime", stats.lastVisit || "الآن");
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

    stats.lastVisit = new Date().toLocaleString("en-US", { // Western digits (en-US)
      dateStyle: "medium",
      timeStyle: "short"
    });

    try {
      localStorage.setItem(VISITOR_STORAGE_KEY, JSON.stringify(stats));
    } catch (e) {}

    return { stats, isNewVisit: !counted };
  }

  document.addEventListener("DOMContentLoaded", async () => {
    const { stats, isNewVisit } = recordAndGetStats();
    renderAllCounts(stats);

    if (window.AzharSpacedReview) {
      const due = window.AzharSpacedReview.dueCount();
      setStatText("statDueReview", due.toLocaleString("en-US")); // Western digits (en-US)
    }

    const scriptUrl = getScriptUrl();
    if (scriptUrl) {
      try {
        const action = isNewVisit ? "visit" : "getAll";
        const res = await fetch(scriptUrl + (scriptUrl.includes("?") ? "&" : "?") + "action=" + action, {
          method: "GET",
          cache: "no-store"
        });
        if (res.ok) {
          const data = await res.json();
          const remoteVisits = Number(data.visitors || data.totalVisits || 0);
          if (remoteVisits >= SHEET_BASELINE_VISITS) {
            stats.totalVisits = remoteVisits;
            try { localStorage.setItem(VISITOR_STORAGE_KEY, JSON.stringify(stats)); } catch (e) {}
            renderAllCounts(stats);
          }
        }
      } catch (e) {}
    }
  });
})();
