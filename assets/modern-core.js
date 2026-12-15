(function () {
  window.normalizeArabic = function (text) {
    return String(text || "")
      .replace(/[\u064B-\u065F\u0670]/g, "")
      .replace(/[أإآٱ]/g, "ا")
      .replace(/ة/g, "ه")
      .replace(/ى/g, "ي")
      .trim()
      .toLowerCase();
  };

  window.escapeText = function (value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  };

  window.speakQuestion = function (text) {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const clean = String(text || "").replace(/<[^>]*>/g, " ").trim();
    if (!clean) return;
    const utter = new SpeechSynthesisUtterance(clean);
    const hasArabic = /[\u0600-\u06FF]/.test(clean);
    utter.lang = hasArabic ? "ar-EG" : "en-US";
    utter.rate = 0.96;
    window.speechSynthesis.speak(utter);
  };

  const SR_KEY = "azhar_spaced_repetition_v1";
  window.AzharSpacedReview = {
    load() {
      try { return JSON.parse(localStorage.getItem(SR_KEY) || "{}"); } catch (e) { return {}; }
    },
    save(data) {
      try { localStorage.setItem(SR_KEY, JSON.stringify(data)); } catch (e) {}
    },
    recordResult(questionId, isCorrect) {
      if (!questionId) return;
      const db = this.load();
      const now = Date.now();
      const prev = db[questionId] || { intervalDays: 0, streak: 0 };
      if (isCorrect) {
        const nextStreak = prev.streak + 1;
        const nextDays = nextStreak === 1 ? 1 : nextStreak === 2 ? 3 : 7;
        db[questionId] = { streak: nextStreak, intervalDays: nextDays, nextReviewAt: now + nextDays * 86400000 };
      } else {
        db[questionId] = { streak: 0, intervalDays: 0, nextReviewAt: now };
      }
      this.save(db);
    },
    dueCount() {
      const db = this.load();
      const now = Date.now();
      return Object.values(db).filter((item) => item && item.nextReviewAt <= now).length;
    }
  };

  const THEME_KEY = "azhar_theme_pref";
  let deferredInstallPrompt = null;

  function applyTheme(theme) {
    if (theme === "dark") {
      document.documentElement.setAttribute("data-theme", "dark");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
    try { localStorage.setItem(THEME_KEY, theme); } catch (e) {}
  }

  window.toggleAzharTheme = function () {
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    applyTheme(isDark ? "light" : "dark");
  };

  window.installAzharPwa = async function () {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
  };

  const savedTheme = (() => { try { return localStorage.getItem(THEME_KEY); } catch (e) { return null; } })();
  if (savedTheme) {
    applyTheme(savedTheme);
  } else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
    applyTheme("dark");
  }

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    const installBtn = document.getElementById("pwaInstallBtn");
    if (installBtn) installBtn.style.display = "inline-flex";
  });

  document.addEventListener("DOMContentLoaded", () => {
    if ("serviceWorker" in navigator) {
      const isSubPage = window.location.pathname.replace(/\\/g, "/").includes("/exams/");
      const swPath = isSubPage ? "../sw.js" : "./sw.js";
      navigator.serviceWorker.register(swPath).catch(() => {});
    }
  });
})();

// تحديث عدادات النماذج والأسئلة تلقائياً في بطاقات .stat-card ووسوم strong
(function syncDynamicDbCounters() {
  function applyCounts(subjCount, quesCount) {
    if (!subjCount && !quesCount) return;
    document.querySelectorAll(".stat-card").forEach((card) => {
      const valEl = card.querySelector(".stat-value");
      const lblEl = card.querySelector(".stat-label");
      if (!valEl || !lblEl) return;
      const label = lblEl.textContent || "";
      if (subjCount && label.includes("نموذج")) {
        valEl.textContent = Number(subjCount).toLocaleString("en-US");
      }
      if (quesCount && label.includes("سؤال")) {
        valEl.textContent = Number(quesCount).toLocaleString("en-US");
      }
    });
    document.querySelectorAll("strong").forEach((el) => {
      const label = el.nextElementSibling ? el.nextElementSibling.textContent : "";
      if (subjCount && label.includes("نموذج")) el.textContent = Number(subjCount).toLocaleString("en-US");
      if (quesCount && label.includes("سؤال")) el.textContent = Number(quesCount).toLocaleString("en-US") + "+";
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    const db = window.AZHAR_RELATIONAL_DB;
    if (db && Array.isArray(db.questions) && db.questions.length) {
      const sLen = Array.isArray(db.subjects) && db.subjects.length ? db.subjects.length : (Array.isArray(window.EXAMS_DATA) ? window.EXAMS_DATA.length : 0);
      applyCounts(sLen, db.questions.length);
    } else if (Array.isArray(window.EXAMS_DATA) && window.EXAMS_DATA.length) {
      const totalQ = window.EXAMS_DATA.reduce((acc, ex) => acc + (Array.isArray(ex.questions) ? ex.questions.length : 0), 0);
      applyCounts(window.EXAMS_DATA.length, totalQ);
    }
    fetch("./database/db-manifest.json", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((m) => m && applyCounts(m.subjectsCount, m.questionsCount))
      .catch(() => {});
  });
})();
