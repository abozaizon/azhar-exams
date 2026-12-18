/* ==========================================================================
   شاشة التحميل الأولي لبنك الأسئلة (Loading Screen v2)
   المراحل:
   1) بطاقة وسط الشاشة عند التأخر (بعد 0.4 ثانية)
   2) بعد 4 ثوانٍ: رسالة بطء + "إعادة المحاولة" + "متابعة بدون انتظار"
   3) بعد 7 ثوانٍ: تتحول إلى شريط سفلي لا يحجب الصفحة، فيمكن التصفح
   4) عند الفشل: رسالة خطأ مع "إعادة المحاولة" و"إخفاء"
   5) إذا لم يكتمل التحميل بعد 20 ثانية: تُنهى المرحلة وتظهر الحالة المناسبة
   تختفي الشاشة تلقائيًا عند اكتمال التحميل.
   يعتمد على الحدث azhar:bootstrapdone الذي يُطلقه lazy-db-loader.js.
   ضبط المهل قبل تحميل هذا الملف:
     window.AZHAR_LOADING_CONFIG = { showDelay: 400, slowAfter: 4000, softAfter: 7000, hardStopAfter: 20000 };
   ========================================================================== */
(function () {
  if (window.__AZHAR_LOADING_SCREEN__) return;
  window.__AZHAR_LOADING_SCREEN__ = true;

  var cfg = Object.assign(
    { showDelay: 400, slowAfter: 4000, softAfter: 7000, hardStopAfter: 20000 },
    window.AZHAR_LOADING_CONFIG || {}
  );
  var startedAt = Date.now();
  var overlay = null;
  var clock = null;
  var timers = [];
  var done = false;
  var mode = "card";      // card | soft | error | softerr
  var slowShown = false;

  var TITLE_LOADING = "جارٍ تحميل بنك الأسئلة";
  var MSG_LOADING = "نُحضّر بيانات المادة، لحظات قليلة…";
  var TITLE_SOFT = "ما زال التحميل مستمرًا";
  var TITLE_ERROR = "تعذّر تحميل البيانات";
  var MSG_ERROR = "تحقّق من اتصالك بالإنترنت، ثم أعد المحاولة.";

  var STYLE = [
    ".azh-ls{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:20px;",
    "background:var(--bg,#f6f8f7);color:var(--text,#1b2420);font-family:inherit;direction:rtl;transition:opacity .3s ease}",
    ".azh-ls--out{opacity:0;pointer-events:none}",
    ".azh-ls [hidden]{display:none!important}",
    ".azh-ls__card{max-width:380px;width:100%;padding:28px 24px;text-align:center;background:var(--bg-card,#fff);border:1px solid var(--border,#d5e0da);border-radius:var(--radius,14px);box-shadow:var(--shadow,0 6px 20px rgba(15,81,50,.08))}",
    ".azh-ls__spin{width:46px;height:46px;margin:0 auto 16px;border-radius:50%;border:4px solid var(--primary-soft,#d1e7dd);border-top-color:var(--primary,#0f5132);animation:azh-ls-spin .9s linear infinite}",
    "@keyframes azh-ls-spin{to{transform:rotate(360deg)}}",
    ".azh-ls__title{margin:0 0 6px;font-size:1.1rem;font-weight:800;color:var(--primary,#0f5132)}",
    ".azh-ls__msg{margin:0;font-size:.92rem;line-height:1.7;color:var(--text-muted,#52615a)}",
    ".azh-ls__slow{margin:10px 0 0;font-size:.9rem;line-height:1.7;color:var(--text,#1b2420)}",
    ".azh-ls__time{margin:8px 0 0;font-size:.8rem;color:var(--text-muted,#52615a)}",
    ".azh-ls__actions{margin-top:16px;display:flex;gap:10px;justify-content:center;flex-wrap:wrap}",
    ".azh-ls__btn{min-height:42px;padding:.5rem 1.1rem;border-radius:999px;border:1px solid var(--primary,#0f5132);background:var(--primary,#0f5132);color:#fff;font:inherit;font-weight:700;cursor:pointer}",
    ".azh-ls__btn--ghost{background:transparent;color:var(--primary,#0f5132)}",
    ".azh-ls__btn:focus-visible{outline:3px solid var(--gold,#d4af37);outline-offset:2px}",
    ".azh-ls--err .azh-ls__spin{display:none}",
    ".azh-ls--err .azh-ls__title{color:var(--danger,#b02a37)}",
    /* الشريط السفلي: لا يحجب الصفحة */
    ".azh-ls--soft{align-items:flex-end;justify-content:center;padding:0 10px calc(10px + env(safe-area-inset-bottom,0px));background:transparent;pointer-events:none}",
    ".azh-ls--soft .azh-ls__card{pointer-events:auto;display:flex;flex-wrap:wrap;align-items:center;gap:10px 12px;max-width:520px;width:100%;padding:10px 14px;text-align:start;border-radius:18px}",
    ".azh-ls--soft .azh-ls__spin{width:22px;height:22px;margin:0;border-width:3px;flex:0 0 auto}",
    ".azh-ls__txt{flex:1 1 170px;min-width:0}",
    ".azh-ls--soft .azh-ls__title{margin:0;font-size:.92rem}",
    ".azh-ls--soft .azh-ls__msg,.azh-ls--soft .azh-ls__slow{display:none}",
    ".azh-ls--soft .azh-ls__time{margin:2px 0 0;font-size:.75rem}",
    ".azh-ls--soft .azh-ls__actions{margin:0 0 0 auto;gap:6px;flex-wrap:nowrap;flex:0 0 auto}",
    ".azh-ls--soft .azh-ls__btn{min-height:36px;padding:.35rem .75rem;font-size:.82rem}",
    ".azh-ls--softerr .azh-ls__spin{display:none}",
    ".azh-ls--softerr .azh-ls__title{color:var(--danger,#b02a37)}",
    "@media (prefers-reduced-motion:reduce){.azh-ls__spin{animation-duration:2.4s}}"
  ].join("\n");

  function q(sel) {
    return overlay ? overlay.querySelector(sel) : null;
  }

  function injectStyle() {
    if (document.getElementById("azh-ls-style")) return;
    var st = document.createElement("style");
    st.id = "azh-ls-style";
    st.textContent = STYLE;
    (document.head || document.documentElement).appendChild(st);
  }

  function whenBodyReady(fn) {
    if (document.body) fn();
    else document.addEventListener("DOMContentLoaded", fn, { once: true });
  }

  function secWord(n) {
    if (n === 1) return "ثانية واحدة";
    if (n === 2) return "ثانيتان";
    if (n >= 3 && n <= 10) return n + " ثوانٍ";
    return n + " ثانية";
  }

  function updateClock() {
    var el = q(".azh-ls__time");
    if (!el) return;
    var sec = Math.floor((Date.now() - startedAt) / 1000);
    el.textContent = sec < 1 ? "بدأ التحميل للتو" : "بدأ منذ " + secWord(sec);
  }

  function applyState() {
    if (!overlay) return;
    var soft = mode === "soft" || mode === "softerr";
    var errorish = mode === "error" || mode === "softerr";
    var card = mode === "card";

    overlay.classList.toggle("azh-ls--soft", soft);
    overlay.classList.toggle("azh-ls--softerr", mode === "softerr");
    overlay.classList.toggle("azh-ls--err", errorish);

    q(".azh-ls__title").textContent = errorish ? TITLE_ERROR : (soft ? TITLE_SOFT : TITLE_LOADING);
    q(".azh-ls__msg").textContent = errorish ? MSG_ERROR : MSG_LOADING;
    q(".azh-ls__slow").hidden = !(card && slowShown);
    q("[data-act='skip']").hidden = !(card && slowShown);
    q("[data-act='retry']").hidden = !((card && slowShown) || errorish || soft);
    q("[data-act='close']").hidden = !(soft || errorish);
    q(".azh-ls__time").hidden = mode === "error" || mode === "softerr";
  }

  function cancelTimers() {
    timers.forEach(function (t) { clearTimeout(t); });
    timers = [];
  }

  function mount() {
    if (overlay) return;
    injectStyle();
    overlay = document.createElement("div");
    overlay.className = "azh-ls";
    overlay.setAttribute("dir", "rtl");
    overlay.setAttribute("lang", "ar");
    overlay.innerHTML =
      '<div class="azh-ls__card">' +
        '<div class="azh-ls__spin" aria-hidden="true"></div>' +
        '<div class="azh-ls__txt">' +
          '<h2 class="azh-ls__title" role="status"></h2>' +
          '<p class="azh-ls__msg"></p>' +
          '<p class="azh-ls__slow" hidden>الاتصال أبطأ من المعتاد، ما زلنا نحمّل البيانات.</p>' +
          '<p class="azh-ls__time"></p>' +
        '</div>' +
        '<div class="azh-ls__actions">' +
          '<button type="button" class="azh-ls__btn" data-act="retry" hidden>إعادة المحاولة</button>' +
          '<button type="button" class="azh-ls__btn azh-ls__btn--ghost" data-act="skip" hidden>متابعة بدون انتظار</button>' +
          '<button type="button" class="azh-ls__btn azh-ls__btn--ghost" data-act="close" hidden>إخفاء</button>' +
        '</div>' +
      '</div>';
    overlay.addEventListener("click", function (e) {
      var act = e.target && e.target.getAttribute && e.target.getAttribute("data-act");
      if (act === "retry") location.reload();
      if (act === "skip") enterSoft();
      if (act === "close") dismiss();
    });
    document.body.appendChild(overlay);
    applyState();
    updateClock();
    clearInterval(clock);
    clock = setInterval(updateClock, 1000);
  }

  function show() {
    if (done || overlay) return;
    whenBodyReady(function () {
      if (!done) mount();
    });
  }

  function hide() {
    clearInterval(clock);
    clock = null;
    if (!overlay) return;
    var el = overlay;
    overlay = null;
    el.classList.add("azh-ls--out");
    setTimeout(function () { el.remove(); }, 320);
  }

  function dismiss() {
    done = true;
    cancelTimers();
    hide();
  }

  function enterSlow() {
    if (done) return;
    slowShown = true;
    applyState();
  }

  function enterSoft() {
    if (done) return;
    if (mode === "card") mode = "soft";
    applyState();
  }

  function showError() {
    whenBodyReady(function () {
      mount();
      mode = (mode === "soft") ? "softerr" : "error";
      applyState();
      clearInterval(clock);
      clock = null;
      if (mode === "error") {
        var btn = q("[data-act='retry']");
        if (btn) btn.focus();
      }
    });
  }

  function hasRows() {
    var s = window.AzharLazyDB && window.AzharLazyDB.loadedChunks;
    if (!s) return false;
    return Array.from(s).some(function (k) { return k !== "general"; });
  }

  function finish() {
    if (done) return;
    done = true;
    cancelTimers();
    if (hasRows()) hide();
    else showError();
  }

  window.addEventListener("azhar:bootstrapdone", finish);

  if (window.__AZHAR_DB_BOOT_DONE__) {
    finish();
  } else {
    timers.push(setTimeout(show, cfg.showDelay));
    timers.push(setTimeout(enterSlow, cfg.slowAfter));
    timers.push(setTimeout(enterSoft, cfg.softAfter));
    timers.push(setTimeout(finish, cfg.hardStopAfter));
  }
})();
