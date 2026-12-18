#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
install_loading_screen.py
=========================
تثبيت شاشة التحميل التي تظهر أثناء تحميل بيانات الأسئلة عند التأخر.

ما يفعله:
  - يُنشئ assets/loading-screen.js
  - يعدّل assets/lazy-db-loader.js ليُطلق الحدث azhar:bootstrapdone عند اكتمال التحميل الأولي
    ويضيف مهلة شبكة (15 ثانية) على طلبات الشرائح، فلا ينتظر التحميل إلى ما لا نهاية
  - يُدرج سطر <script> للشاشة قبل محمّل البيانات في كل صفحة تحمّله
  - يحدّث sw.js: اسم كاش جديد، وإضافة الملف إلى CORE_ASSETS

الاستخدام من جذر المستودع:
  python3 install_loading_screen.py            # معاينة فقط، لا يكتب أي ملف
  python3 install_loading_screen.py --apply    # ينفّذ التثبيت بعد نسخة احتياطية

يمكن تشغيله أكثر من مرة؛ الأجزاء المثبتة مسبقًا تُتخطّى.
الاستعادة عند الحاجة: فك ضغط النسخة الاحتياطية في جذر المستودع فوق الملفات.
"""

import re
import sys
import zipfile
from datetime import datetime
from pathlib import Path

ROOT = Path.cwd()
JS_PATH = ROOT / "assets" / "loading-screen.js"
LOADER_PATH = ROOT / "assets" / "lazy-db-loader.js"
SW_PATH = ROOT / "sw.js"
NEW_CACHE = "azhar-exams-pwa-2027-loading-screen-v2"

JS_SOURCE = r'''/* ==========================================================================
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
'''

LOADER_OLD = "  window.AZHAR_DB_READY = Promise.race([bootstrapLazyDB(), safetyTimeout]);"
LOADER_NEW = (
    "  const bootP = bootstrapLazyDB().finally(function () {\n"
    "    window.__AZHAR_DB_BOOT_DONE__ = true;\n"
    "    window.dispatchEvent(new CustomEvent(\"azhar:bootstrapdone\"));\n"
    "  });\n"
    "  window.AZHAR_DB_READY = Promise.race([bootP, safetyTimeout]);"
)
LOADER_MARK = "azhar:bootstrapdone"
CHUNK_FETCH_OLD = "    const p = fetch(`${BASE}database/grades/${key}.json`)"
CHUNK_FETCH_NEW = "    const p = fetchWithTimeout(`${BASE}database/grades/${key}.json`)"
INDEX_FETCH_OLD = "      const res = await fetch(`${BASE}database/grades/grades-index.json`);"
INDEX_FETCH_NEW = "      const res = await fetchWithTimeout(`${BASE}database/grades/grades-index.json`, 5000);"
LOADER_FN_OLD = "  async function loadGradeChunk(gradeKey) {"
TIMEOUT_MARK = "function fetchWithTimeout("
INDEX_CALL_V1 = "fetchWithTimeout(`${BASE}database/grades/grades-index.json`)"
INDEX_CALL_V2 = "fetchWithTimeout(`${BASE}database/grades/grades-index.json`, 5000)"
TIMEOUT_V2_MARK = "ms || 12000"
TIMEOUT_HELPER = "\n".join([
    "  function fetchWithTimeout(url, ms) {",
    '    if (typeof AbortController === "undefined") return fetch(url);',
    "    var ctrl = new AbortController();",
    "    var timer = setTimeout(function () { ctrl.abort(); }, ms || 12000);",
    "    return fetch(url, { signal: ctrl.signal }).then(",
    "      function (res) { clearTimeout(timer); return res; },",
    "      function (err) { clearTimeout(timer); throw err; }",
    "    );",
    "  }",
    "",
    "",
])
TAG_RE = re.compile(r'<script[^>]*src="([^"]*?)assets/lazy-db-loader\.js"')
SW_CACHE_RE = re.compile(r'const CACHE_NAME = "[^"]+";')
SW_CORE_OPEN = "const CORE_ASSETS = [\n"


def replace_once(text, old, new, label):
    if text.count(old) != 1:
        raise SystemExit(f"❌ موضع {label} في lazy-db-loader.js تغيّر؛ لن أعدّله تلقائيًا.")
    return text.replace(old, new, 1)


def backup_repo():
    dest = ROOT.parent / f"backup-before-loading-screen-{datetime.now():%Y%m%d-%H%M}.zip"
    with zipfile.ZipFile(dest, "w", zipfile.ZIP_DEFLATED) as zf:
        for p in ROOT.rglob("*"):
            if p.is_file() and ".git" not in p.relative_to(ROOT).parts:
                zf.write(p, p.relative_to(ROOT))
    return dest


def plan():
    """يرجع قائمة بالتغييرات المطلوبة (مسار، النص الجديد، وصف)."""
    changes = []

    if not JS_PATH.exists() or JS_PATH.read_text(encoding="utf-8") != JS_SOURCE:
        changes.append((JS_PATH, JS_SOURCE, "إنشاء/تحديث assets/loading-screen.js"))

    if LOADER_PATH.exists():
        loader = LOADER_PATH.read_text(encoding="utf-8")
        new_loader = loader
        if LOADER_MARK not in new_loader:
            new_loader = replace_once(new_loader, LOADER_OLD, LOADER_NEW, "سطر AZHAR_DB_READY")
        if TIMEOUT_MARK not in new_loader:
            new_loader = replace_once(new_loader, CHUNK_FETCH_OLD, CHUNK_FETCH_NEW, "تحميل الشرائح")
            new_loader = replace_once(new_loader, INDEX_FETCH_OLD, INDEX_FETCH_NEW, "تحميل الفهرس")
            new_loader = replace_once(new_loader, LOADER_FN_OLD, TIMEOUT_HELPER + LOADER_FN_OLD, "موضع الدالة")
        elif TIMEOUT_V2_MARK not in new_loader:
            new_loader = replace_once(new_loader, "ms || 15000", "ms || 12000", "مهلة الشبكة")
            new_loader = replace_once(new_loader, INDEX_CALL_V1, INDEX_CALL_V2, "تحميل الفهرس")
        if new_loader != loader:
            changes.append((LOADER_PATH, new_loader,
                            "ربط الحدث azhar:bootstrapdone ومهلة الشبكة على التحميل"))
    else:
        raise SystemExit("❌ لم يُعثر على assets/lazy-db-loader.js. شغّل السكربت من جذر المستودع.")

    for hp in sorted(ROOT.rglob("*.html")):
        if ".git" in hp.relative_to(ROOT).parts:
            continue
        text = hp.read_text(encoding="utf-8")
        if "assets/loading-screen.js" in text:
            continue
        m = TAG_RE.search(text)
        if not m:
            continue
        prefix = m.group(1)
        line_start = text.rfind("\n", 0, m.start()) + 1
        tag = f'<script src="{prefix}assets/loading-screen.js"></script>\n'
        changes.append((hp, text[:line_start] + tag + text[line_start:], "إدراج سطر شاشة التحميل"))

    if SW_PATH.exists():
        sw = SW_PATH.read_text(encoding="utf-8")
        new_sw = sw
        if SW_CACHE_RE.search(sw) and NEW_CACHE not in sw:
            new_sw = SW_CACHE_RE.sub(f'const CACHE_NAME = "{NEW_CACHE}";', new_sw, count=1)
        if SW_CORE_OPEN in new_sw and '"./assets/loading-screen.js"' not in new_sw:
            new_sw = new_sw.replace(SW_CORE_OPEN, SW_CORE_OPEN + '  "./assets/loading-screen.js",\n', 1)
        if new_sw != sw:
            changes.append((SW_PATH, new_sw, "تحديث اسم الكاش وإضافة الملف إلى CORE_ASSETS"))

    return changes


def main():
    apply_mode = "--apply" in sys.argv
    changes = plan()

    if not changes:
        print("✅ شاشة التحميل مثبّتة مسبقًا، لا يوجد ما يُعدَّل.")
        return

    print(f"🔎 التغييرات المطلوبة ({len(changes)} ملفًا):")
    for path, _, desc in changes:
        print(f"    - {path.relative_to(ROOT)}: {desc}")

    if not apply_mode:
        print("\nℹ️  معاينة فقط ولم يُكتب أي ملف. لتطبيق التثبيت شغّل:")
        print("    python3 install_loading_screen.py --apply")
        return

    backup = backup_repo()
    print(f"\n💾 نسخة احتياطية: {backup}")
    for path, content, _ in changes:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(content, encoding="utf-8")
    print("✅ تم التثبيت.")
    print("الخطوة التالية (من التيرمنال):")
    print('    git add -A && git commit -m "شاشة التحميل أثناء تحميل بيانات الأسئلة" && git push origin main')


if __name__ == "__main__":
    main()
