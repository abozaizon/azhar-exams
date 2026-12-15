(function () {
  const SHEET_ENDPOINT = "https://script.google.com/macros/s/AKfycbznzuNsliAjgYpBVna9eZRkbj-Z6vJbA_2J3O8t7pMM_sJf5fk74p1LsEaAhjXzfvOx-g/exec";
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

  function renderVisitorNumbers(totalVisits, todayVisits, lastVisit) {
    const safeTotal = Math.max(SHEET_BASELINE_VISITS, Number(totalVisits) || SHEET_BASELINE_VISITS);
    const formattedAr = safeTotal.toLocaleString("ar-EG") + "+";
    const formattedEn = safeTotal.toLocaleString("en-US");

    setStatText("statVisitors", formattedAr);
    setStatText("statVisitorsHome", formattedAr);
    setStatText("totalVisitsCount", formattedEn);
    setStatText("todayVisitsCount", String(Math.max(1, Number(todayVisits) || 1)));
    setStatText("lastVisitTime", lastVisit || "الآن");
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

  function syncRemoteStats(localStats) {
    if (!navigator.onLine) return;
    const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 5000) : null;
    fetch(`${SHEET_ENDPOINT}?action=visit&t=${Date.now()}`, {
      method: "GET",
      signal: ctrl ? ctrl.signal : undefined
    })
      .then((res) => res.ok ? res.json() : null)
      .then((data) => {
        if (!data || typeof data !== "object") return;
        const remoteTotal = Number(data.totalVisits || data.visits || data.count || 0);
        if (remoteTotal >= SHEET_BASELINE_VISITS) {
          localStats.totalVisits = Math.max(localStats.totalVisits, remoteTotal);
          try { localStorage.setItem(VISITOR_STORAGE_KEY, JSON.stringify(localStats)); } catch (e) {}
          renderVisitorNumbers(localStats.totalVisits, localStats.todayVisits, localStats.lastVisit);
        }
      })
      .catch(() => {})
      .finally(() => { if (timer) clearTimeout(timer); });
  }

  document.addEventListener("DOMContentLoaded", () => {
    const stats = recordAndGetStats();
    renderVisitorNumbers(stats.totalVisits, stats.todayVisits, stats.lastVisit);
    syncRemoteStats(stats);

    if (window.AzharSpacedReview) {
      const due = window.AzharSpacedReview.dueCount();
      setStatText("statDueReview", due.toLocaleString("ar-EG"));
    }

    try {
      const prog = JSON.parse(localStorage.getItem("azhar_user_progress_v1") || '{"solved":0,"correct":0}');
      const solved = Number(prog.solved || 0);
      const correct = Number(prog.correct || 0);
      const acc = solved > 0 ? Math.round((correct / solved) * 100) + "%" : "0%";
      setStatText("userSolvedPill", String(solved));
      setStatText("userAccuracyPill", acc);
    } catch (e) {}
  });
})();
