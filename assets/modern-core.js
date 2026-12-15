/* ==========================================================================
   Modern Core Module: Arabic Search Normalizer, Spaced Repetition, PWA & UX
   ========================================================================== */
(function () {
  // 1) تطبيع النصوص العربية لتسهيل البحث الفوري وتجاوز اختلافات الهمزات والتشكيل
  window.normalizeArabic = function (text) {
    return String(text || "")
      .replace(/[\u064B-\u065F\u0670]/g, "")
      .replace(/[أإآٱ]/g, "ا")
      .replace(/ة/g, "ه")
      .replace(/ى/g, "ي")
      .trim()
      .toLowerCase();
  };

  // 2) نظام التكرار المتباعد (Spaced Repetition) لجدولة الأسئلة الصعبة تلقائياً
  const SR_KEY = "azhar_spaced_repetition_v1";
  window.AzharSpacedReview = {
    load() {
      try {
        return JSON.parse(localStorage.getItem(SR_KEY) || "{}");
      } catch (e) {
        return {};
      }
    },
    save(data) {
      try {
        localStorage.setItem(SR_KEY, JSON.stringify(data));
      } catch (e) {}
    },
    recordResult(questionId, isCorrect) {
      if (!questionId) return;
      const db = this.load();
      const now = Date.now();
      const prev = db[questionId] || { intervalDays: 0, streak: 0 };
      if (isCorrect) {
        const nextStreak = prev.streak + 1;
        const nextDays = nextStreak === 1 ? 1 : nextStreak === 2 ? 3 : 7;
        db[questionId] = {
          streak: nextStreak,
          intervalDays: nextDays,
          nextReviewAt: now + nextDays * 86400000
        };
      } else {
        db[questionId] = {
          streak: 0,
          intervalDays: 0,
          nextReviewAt: now
        };
      }
      this.save(db);
    },
    dueCount() {
      const db = this.load();
      const now = Date.now();
      return Object.values(db).filter((item) => item && item.nextReviewAt <= now).length;
    }
  };

  // 3) النطق الصوتي الذكي للأسئلة (Web Speech API)
  window.speakAzharText = function (text) {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const clean = String(text || "").replace(/<[^>]*>/g, " ").trim();
    if (!clean) return;
    const utter = new SpeechSynthesisUtterance(clean);
    const isEnglish = /^[A-Za-z0-9\s.,?!'"()\-:;]+$/.test(clean.slice(0, 40));
    utter.lang = isEnglish ? "en-US" : "ar-SA";
    utter.rate = 0.96;
    window.speechSynthesis.speak(utter);
  };

  // 4) إدارة المظهر الليلي (Dark Mode) والمشاركة وتثبيت التطبيق (PWA)
  const THEME_KEY = "azhar_theme_pref";
  let deferredInstallPrompt = null;

  function applyTheme(theme) {
    if (theme === "dark") {
      document.documentElement.setAttribute("data-theme", "dark");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch (e) {}
  }

  const savedTheme = (() => {
    try {
      return localStorage.getItem(THEME_KEY);
    } catch (e) {
      return null;
    }
  })();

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
    // تسجيل Service Worker للعمل دون إنترنت
    if ("serviceWorker" in navigator) {
      const isSubPage = window.location.pathname.replace(/\\/g, "/").includes("/exams/");
      const swPath = isSubPage ? "../sw.js" : "./sw.js";
      navigator.serviceWorker.register(swPath).catch(() => {});
    }

    // تحديث عداد المراجعة المستحقة إن وجد
    const dueEl = document.getElementById("statDueReview");
    if (dueEl && window.AzharSpacedReview) {
      dueEl.textContent = window.AzharSpacedReview.dueCount().toLocaleString("ar-EG");
    }

    // شريط الأدوات العائم الحديث
    const fab = document.createElement("div");
    fab.className = "modern-fab-bar";
    fab.innerHTML = `
      <button type="button" class="modern-fab-btn" id="themeToggleBtn" aria-label="تبديل المظهر">🌓 المظهر</button>
      <button type="button" class="modern-fab-btn" id="sharePortalBtn" aria-label="مشاركة المنصة">📤 مشاركة</button>
      <button type="button" class="modern-fab-btn" id="pwaInstallBtn" style="display:none;" aria-label="تثبيت التطبيق">📲 تثبيت التطبيق</button>
    `;
    document.body.appendChild(fab);

    const themeBtn = document.getElementById("themeToggleBtn");
    if (themeBtn) {
      themeBtn.addEventListener("click", () => {
        const isDark = document.documentElement.getAttribute("data-theme") === "dark";
        applyTheme(isDark ? "light" : "dark");
      });
    }

    const shareBtn = document.getElementById("sharePortalBtn");
    if (shareBtn) {
      shareBtn.addEventListener("click", async () => {
        const shareData = {
          title: document.title || "بوابة اختبارات الأزهر الشريف",
          text: "تدرب على 165 نموذجًا ومادة بإجمالي 13,972 سؤالًا تفاعليًا بالتعليل لجميع صفوف المعاهد الأزهرية واللغات:",
          url: window.location.href
        };
        if (navigator.share) {
          try { await navigator.share(shareData); } catch (e) {}
        } else if (navigator.clipboard) {
          try {
            await navigator.clipboard.writeText(window.location.href);
            shareBtn.textContent = "✅ تم نسخ الرابط";
            setTimeout(() => { shareBtn.textContent = "📤 مشاركة"; }, 2200);
          } catch (e) {}
        }
      });
    }

    const installBtn = document.getElementById("pwaInstallBtn");
    if (installBtn) {
      installBtn.addEventListener("click", async () => {
        if (!deferredInstallPrompt) return;
        deferredInstallPrompt.prompt();
        await deferredInstallPrompt.userChoice;
        deferredInstallPrompt = null;
        installBtn.style.display = "none";
      });
    }
  });
})();
