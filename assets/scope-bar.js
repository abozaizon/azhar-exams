/* scope-bar.js — شريط النطاق الموحّد (الصف ← المادة) لصفحتي الاختبارات والمراجعة.
   يحفظ الاختيار ويطبّقه على الفلاتر الموجودة دون إعادة تحميل الصفحة. */
(function () {
  "use strict";
  if (window.__AZHAR_SCOPE_V1__) return;
  window.__AZHAR_SCOPE_V1__ = true;

  var KEY_SCOPE = "azhar_scope_v1";
  var KEY_GRADE = "azhar_selected_grade_v2";
  var KEY_LOCK = "azhar_locked_grade";
  var PAGE_LABEL = { exams: "الاختبارات", review: "المراجعة" };
  var subjectCache = {};

  /* ---------- دوال نقية (قابلة للاختبار) ---------- */
  function norm(s) {
    return String(s || "")
      .replace(/[\u064B-\u0652\u0640]/g, "")
      .replace(/[إأآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
      .replace(/\s+/g, " ").trim().toLowerCase();
  }
  function readScope(storage) {
    var grade = readLock(storage), subject = "";
    try {
      if (!grade) grade = storage.getItem(KEY_GRADE) || "";
      var raw = storage.getItem(KEY_SCOPE);
      if (raw) {
        var v = JSON.parse(raw);
        if (v && v.grade === grade && typeof v.subject === "string") subject = v.subject;
      }
    } catch (e) { /* تخزين معطّل: نستخدم القيم الافتراضية */ }
    return { grade: grade, subject: subject };
  }
  function activeGrade() {
    var L = window.AzharGradeLock;
    return L && typeof L.getGrade === "function" ? (L.getGrade() || "") : "";
  }
  function writeScope(storage, scope) {
    try {
      storage.setItem(KEY_SCOPE, JSON.stringify(scope));
      if (scope.grade) storage.setItem(KEY_GRADE, scope.grade);
    } catch (e) { /* تجاهل */ }
  }
  function readLock(storage) {
    try { return storage.getItem(KEY_LOCK) || ""; } catch (e) { return ""; }
  }
  function stripAl(s) {
    return norm(s)
      .replace(/[^\u0600-\u06FFa-z0-9\s]/g, " ")
      .replace(/(^|\s)(وال|بال|فال|كال|ال)(?=\S{2,})/g, "$1")
      .replace(/(^|\s)لل(?=\S{3,})/g, "$1")
      .replace(/\s+/g, " ").trim();
  }
  function subjectMatches(text, subject) {
    if (!subject) return true;
    var nt = norm(text), ns = norm(subject);
    if (!nt) return false;
    if (nt.indexOf(ns) !== -1 || ns.indexOf(nt) !== -1) return true;
    var st = stripAl(text), ss = stripAl(subject);
    if (ss && (st.indexOf(ss) !== -1 || ss.indexOf(st) !== -1)) return true;
    var tokens = ss.split(" ").filter(function (w) { return w.length >= 3; });
    return tokens.length > 0 && tokens.every(function (w) { return st.indexOf(w) !== -1; });
  }

  /* ---------- بيانات المواد ---------- */
  function loadSubjects(gradeKey) {
    if (!gradeKey || gradeKey === "all") return Promise.resolve([]);
    if (subjectCache[gradeKey]) return Promise.resolve(subjectCache[gradeKey]);
    var fromDb = function () {
      var db = window.AZHAR_RELATIONAL_DB;
      var list = (db && Array.isArray(db.subjects) ? db.subjects : [])
        .filter(function (s) { return s.gradeKey === gradeKey; })
        .map(function (s) { return s["اسم_المادة"] || s.name || ""; });
      return uniq(list);
    };
    if (typeof fetch !== "function") return Promise.resolve(fromDb());
    var url = new URL("database/grades/" + gradeKey + ".json", document.baseURI).href;
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error("grade file");
      return r.json();
    }).then(function (d) {
      var list = uniq((d.subjects || []).map(function (s) { return s["اسم_المادة"] || s.name || ""; }));
      subjectCache[gradeKey] = list;
      return list;
    }).catch(function () { return fromDb(); });
  }
  function uniq(list) {
    var seen = {}, out = [];
    list.forEach(function (x) { if (x && !seen[x]) { seen[x] = 1; out.push(x); } });
    return out;
  }

  /* ---------- واجهة الشريط ---------- */
  var els = {};
  var scope = { grade: "all", subject: "" };
  var mode = "";

  function gradeOptionsFrom(select) {
    if (!select) return [];
    return Array.prototype.map.call(select.options, function (o) {
      return { value: o.value, label: o.textContent.trim() };
    }).filter(function (o) { return o.value && o.value !== "all"; });
  }
  function labelOf(list, value) {
    for (var i = 0; i < list.length; i++) if (list[i].value === value) return list[i].label;
    return "";
  }
  function fire(el, type) {
    if (el) el.dispatchEvent(new Event(type, { bubbles: true }));
  }

  function buildBar(gradeOpts) {
    var bar = document.createElement("section");
    bar.id = "scopeBar";
    bar.className = "scope-bar";
    bar.setAttribute("aria-label", "نطاق العرض");
    var gradeOptsHtml = gradeOpts.map(function (o) {
      return '<option value="' + o.value + '">' + o.label + "</option>";
    }).join("");
    bar.innerHTML =
      '<div class="scope-card">' +
        '<div class="scope-card__head">' +
          '<span class="scope-pill">الصف المفعّل</span>' +
          '<strong class="scope-card__name" id="scopeGradeName"></strong>' +
        "</div>" +
        '<select id="scopeGrade" class="scope-gold" aria-label="تغيير الصف">' + gradeOptsHtml + "</select>" +
        '<p id="scopeLockNote" class="scope-note" hidden>الصف مُثبَّت على حسابك</p>' +
      "</div>" +
      '<div class="scope-card">' +
        '<div class="scope-card__head">' +
          '<span class="scope-pill">المادة المختارة</span>' +
          '<strong class="scope-card__name" id="scopeSubjectName"></strong>' +
        "</div>" +
        '<select id="scopeSubject" class="scope-gold" aria-label="تغيير المادة" disabled>' +
          '<option value="">اختر الصف أولاً</option></select>' +
      "</div>" +
      '<div class="scope-foot">' +
        '<nav class="scope-crumbs" aria-label="مسار الصفحة">' +
          '<a href="index.html">الرئيسية</a><span aria-hidden="true">›</span>' +
          '<span id="scopePage"></span><span aria-hidden="true">›</span>' +
          '<button type="button" id="scopeCrumbGrade"></button><span aria-hidden="true">›</span>' +
          '<button type="button" id="scopeCrumbSubject"></button>' +
        "</nav>" +
        '<button type="button" id="scopeReset" class="scope-reset">إعادة ضبط</button>' +
      "</div>";
    return bar;
  }

  function renderCrumbs() {
    if (!els.gradeOpts) return;
    var gradeLabel = labelOf(els.gradeOpts, scope.grade) || "—";
    var subjectLabel = scope.subject || "كل المواد";
    els.page.textContent = PAGE_LABEL[mode] || "";
    els.crumbGrade.textContent = "الصف: " + gradeLabel;
    els.crumbSubject.textContent = "المادة: " + subjectLabel;
    if (els.gradeName) els.gradeName.textContent = gradeLabel;
    if (els.subjectName) els.subjectName.textContent = subjectLabel;
  }

  function escAttr(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }
  function fillSubjects(list) {
    var sel = els.subject;
    var html = !scope.grade
      ? '<option value="">اختر الصف أولاً</option>'
      : '<option value="">كل المواد</option>' + list.map(function (n) {
          return '<option value="' + escAttr(n) + '">' + escAttr(n) + "</option>";
        }).join("");
    sel.innerHTML = html;
    sel.disabled = !scope.grade;
    sel.value = list.indexOf(scope.subject) !== -1 ? scope.subject : "";
    scope.subject = sel.value;
  }

  /* تطبيق النطاق على الفلاتر الموجودة في الصفحة */
  function applyToPage() {
    if (mode === "exams") {
      var g = document.getElementById("filterGrade");
      var st = document.getElementById("filterStage");
      if (st) st.value = "all";
      if (g && g.value !== scope.grade) {
        g.value = scope.grade;
        fire(g, "change");
      }
      forceTrackAll();
      applyExamScope();
    } else if (mode === "review") {
      var rg = document.getElementById("reviewGradeFilter");
      var rgTarget = scope.grade || "all";
        if (rg && rg.value !== rgTarget) { rg.value = rgTarget; fire(rg, "change"); }
      applyReviewScope();
    }
  }

  function applyReviewScope() {
    var mount = document.getElementById("reviewMount");
    if (!mount) return;
    var cards = Array.prototype.filter.call(mount.children, function (c) {
      return !!(c.querySelector("h2") || c.getAttribute("data-subject"));
    });
    var visible = 0;
    cards.forEach(function (card) {
      var h = card.querySelector("h2");
      var ds = card.getAttribute("data-subject") || "";
      var dg = card.getAttribute("data-grade") || "";
      var gradeOk = !scope.grade || scope.grade === "all" || !dg || dg === scope.grade;
      var ok = gradeOk && (ds ? subjectMatches(ds, scope.subject) : subjectMatches((h ? h.textContent : card.textContent), scope.subject));
      card.style.display = ok ? "" : "none";
      if (ok) visible++;
    });
    var empty = document.getElementById("scopeReviewEmpty");
    if (!empty) {
      empty = document.createElement("p");
      empty.id = "scopeReviewEmpty";
      empty.className = "scope-empty";
      empty.hidden = true;
      mount.parentNode.insertBefore(empty, mount.nextSibling);
    }
    var loaded = Array.isArray(window.EXAMS_DATA) ? window.EXAMS_DATA : [];
    var forGrade = loaded.filter(function (e) { return e && e.gradeKey === scope.grade; });
    var names = uniq(forGrade.map(function (e) { return e.subject || e.title || ""; }));
    var isLoading = mount.children.length === 0;
    if (isLoading) {
      empty.textContent = "جارٍ تحميل مراجعات هذا الصف... (عدد العناصر المحمّلة الآن: " + loaded.length + ")";
      empty.hidden = false;
    } else if (!forGrade.length && scope.grade && scope.grade !== "all") {
      empty.textContent = "لم تُحمَّل مراجعات هذا الصف بعد. أعد تحميل الصفحة. (عدد العناصر المحمّلة الآن: " + loaded.length + ")";
      empty.hidden = !(scope.subject && visible === 0 && cards.length > 0);
    } else {
      empty.textContent = "لا توجد مراجعات مطابقة لـ «" + (scope.subject || "المادة") + "». " +
        "المواد التي لها مراجعات في هذا الصف: " + (names.length ? names.join("، ") : "لا شيء") +
        ". (بطاقات: " + cards.length + " | محمّلة: " + loaded.length + ")";
      empty.hidden = !(scope.subject && visible === 0 && cards.length > 0);
    }
  }

  /* المسار لم يعد فلتراً مستقلاً: الصف والمادة يحددان النتائج.
     نُعيده إلى "الكل" ونزيل ?track= الذي قد يبقى في الرابط ويُفرغ النتائج. */
  function forceTrackAll() {
    var t = document.getElementById("filterTrack");
    if (t) {
      var hasAll = Array.prototype.some.call(t.options, function (o) { return o.value === "all"; });
      if (hasAll && t.value !== "all") { t.value = "all"; fire(t, "change"); }
    }
    try {
      var u = new URL(window.location.href);
      if (u.searchParams.has("track")) {
        u.searchParams.delete("track");
        window.history.replaceState({}, "", u.toString());
      }
    } catch (e) { /* تجاهل */ }
  }

  function applyExamScope() {
    var grid = document.getElementById("examsGrid");
    if (!grid) return;
    var visible = 0, total = 0;
    Array.prototype.forEach.call(grid.children, function (card) {
      var h = card.querySelector("h3");
      if (!h) return;
      total++;
      var ok = subjectMatches(h.textContent, scope.subject);
      card.style.display = ok ? "" : "none";
      if (ok) visible++;
    });
    var badge = document.getElementById("catalogSummaryBadge");
    if (badge && total) badge.textContent = visible + " نموذج متاح";
    var empty = document.getElementById("scopeExamEmpty");
    if (!empty) {
      empty = document.createElement("p");
      empty.id = "scopeExamEmpty";
      empty.className = "scope-empty";
      empty.hidden = true;
      grid.parentNode.insertBefore(empty, grid.nextSibling);
    }
    empty.textContent = "لا توجد نماذج مطابقة لهذه المادة أو البحث. جرّب كلمة أخرى أو اختر مادة أخرى.";
    empty.hidden = !(total > 0 && visible === 0);
  }

  function setScope(next, opts) {
    scope = next;
    writeScope(localStorage, scope);
    var L = window.AzharGradeLock;
    if (L && typeof L.setGrade === "function" && scope.grade && activeGrade() !== scope.grade) {
      L.setGrade(scope.grade);
    }
    renderCrumbs();
    var main = document.querySelector("main") || document.body;
    main.classList.add("scope-switching");
    setTimeout(function () {
      applyToPage();
      main.classList.remove("scope-switching");
    }, 120);
    if (opts && opts.reloadSubjects) reloadSubjects();
  }

  function reloadSubjects() {
    loadSubjects(scope.grade).then(function (list) {
      fillSubjects(list);
      renderCrumbs();
      applyToPage();
    });
  }

  function init() {
    mode = document.getElementById("filterGrade") ? "exams"
         : document.getElementById("reviewGradeFilter") ? "review" : "";
    if (!mode) return;

    var gradeSrc = mode === "exams" ? document.getElementById("filterGrade") : document.getElementById("reviewGradeFilter");
    var gradeOpts = gradeOptionsFrom(gradeSrc);
    var anchor = document.querySelector("main") || document.body;
    var bar = buildBar(gradeOpts);
    anchor.insertBefore(bar, anchor.firstChild);

    els.gradeOpts = gradeOpts;
    els.grade = document.getElementById("scopeGrade");
    els.subject = document.getElementById("scopeSubject");
    els.page = document.getElementById("scopePage");
    els.crumbGrade = document.getElementById("scopeCrumbGrade");
    els.crumbSubject = document.getElementById("scopeCrumbSubject");
    els.gradeName = document.getElementById("scopeGradeName");
    els.subjectName = document.getElementById("scopeSubjectName");

    /* إخفاء الأدوات المكررة في صفحة الاختبارات */
    if (mode === "exams") {
      ["filterGrade", "filterStage", "filterTrack", "resetFiltersBtn"].forEach(function (id) {
        var el = document.getElementById(id);
        if (el && el.parentElement) el.parentElement.classList.add("scope-hidden");
      });
      var es = document.getElementById("filterSearch");
      if (es) {
        es.placeholder = "ابحث عن درس أو موضوع أو سؤال...";
        var elab = document.querySelector('label[for="filterSearch"]');
        if (elab) elab.textContent = "بحث في الدروس والأسئلة";
      }
      forceTrackAll();
      var grid = document.getElementById("examsGrid");
      if (grid && window.MutationObserver) {
        new MutationObserver(applyExamScope).observe(grid, { childList: true });
      }
    } else {
      var rg = document.getElementById("reviewGradeFilter");
      if (rg && rg.parentElement) rg.parentElement.classList.add("scope-hidden");
      var rs = document.getElementById("reviewSearchInput");
      if (rs) rs.placeholder = "ابحث في دروس المادة المختارة وأسئلتها...";
      var mount = document.getElementById("reviewMount");
      if (mount && window.MutationObserver) {
        new MutationObserver(applyReviewScope).observe(mount, { childList: true });
      }
    }

    /* الحالة الأولية: المصدر الموحّد هو الصف المفعّل في النظام */
    var lock = readLock(localStorage);
    scope = readScope(localStorage);
    if (!scope.grade) scope.grade = activeGrade() || (gradeOpts[0] ? gradeOpts[0].value : "");
    els.grade.value = scope.grade;
    if (lock) {
      els.grade.disabled = true;
      document.getElementById("scopeLockNote").hidden = false;
    }

    els.grade.addEventListener("change", function () {
      if (lock) return;
      setScope({ grade: els.grade.value, subject: "" }, { reloadSubjects: true });
    });
    els.subject.addEventListener("change", function () {
      setScope({ grade: scope.grade, subject: els.subject.value });
    });
    document.getElementById("scopeReset").addEventListener("click", function () {
      var g = lock || activeGrade() || scope.grade;
      els.grade.value = g;
      setScope({ grade: g, subject: "" }, { reloadSubjects: true });
    });
    /* تغيّر الصف من مكان آخر في النظام ينعكس هنا فوراً */
    window.addEventListener("azhar:gradechange", function (e) {
      var k = e && e.detail && e.detail.gradeKey;
      if (!k || k === scope.grade) return;
      scope = { grade: k, subject: "" };
      els.grade.value = k;
      reloadSubjects();
    });
    els.crumbGrade.addEventListener("click", function () { els.grade.focus(); });
    els.crumbSubject.addEventListener("click", function () { if (!els.subject.disabled) els.subject.focus(); });

    /* بعد اكتمال تحميل قاعدة البيانات تُعاد المزامنة */
    document.addEventListener("azhar:dbloaded", function () { reloadSubjects(); });

    renderCrumbs();
    reloadSubjects();
  }

  window.AZHAR_SCOPE = {
    norm: norm, readScope: readScope, writeScope: writeScope,
    subjectMatches: subjectMatches, readLock: readLock, uniq: uniq
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
