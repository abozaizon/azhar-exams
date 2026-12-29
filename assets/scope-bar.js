/* scope-bar.js — اختيار الصف والمادة (المرحلة -> الصف -> الشعبة/المسار -> المادة) */
(function () {
  "use strict";
  if (window.__AZHAR_SCOPE_BAR_V55__) return;
  window.__AZHAR_SCOPE_BAR_V55__ = true;

  var PAGE_LABEL = {
    exams: "الاختبارات",
    review: "المراجعة",
    mistakes: "الأخطاء الشائعة",
    schedule: "الجدول",
    resources: "المختبرات",
    game: "العب وافهم"
  };

  var GRADES_META = [
    { value: "prim1", stage: "ابتدائي", label: "الصف الأول الابتدائي الأزهري", short: "الأول الابتدائي" },
    { value: "prim2", stage: "ابتدائي", label: "الصف الثاني الابتدائي الأزهري", short: "الثاني الابتدائي" },
    { value: "prim3", stage: "ابتدائي", label: "الصف الثالث الابتدائي الأزهري", short: "الثالث الابتدائي" },
    { value: "prim4", stage: "ابتدائي", label: "الصف الرابع الابتدائي الأزهري", short: "الرابع الابتدائي" },
    { value: "prim5", stage: "ابتدائي", label: "الصف الخامس الابتدائي الأزهري", short: "الخامس الابتدائي" },
    { value: "prim6", stage: "ابتدائي", label: "الصف السادس الابتدائي الأزهري", short: "السادس الابتدائي" },
    { value: "prep1", stage: "إعدادي", label: "الصف الأول الإعدادي الأزهري", short: "الأول الإعدادي" },
    { value: "prep2", stage: "إعدادي", label: "الصف الثاني الإعدادي الأزهري", short: "الثاني الإعدادي" },
    { value: "prep3", stage: "إعدادي", label: "الشهادة الإعدادية الأزهرية", short: "الثالث الإعدادي" },
    { value: "sec1", stage: "ثانوي", label: "الصف الأول الثانوي (بكالوريا / عام)", short: "الأول الثانوي" },
    { value: "sec2_sci", stage: "ثانوي", label: "الصف الثاني الثانوي — علمي", short: "الثاني الثانوي علمي" },
    { value: "sec2_art", stage: "ثانوي", label: "الصف الثاني الثانوي — أدبي", short: "الثاني الثانوي أدبي" },
    { value: "sec3_sci", stage: "ثانوي", label: "الشهادة الثانوية — علمي", short: "الثالث الثانوي علمي" },
    { value: "sec3_art", stage: "ثانوي", label: "الشهادة الثانوية — أدبي", short: "الثالث الثانوي أدبي" }
  ];

  var STAGES = [
    { value: "all", label: "جميع المراحل" },
    { value: "ابتدائي", label: "المرحلة الابتدائية" },
    { value: "إعدادي", label: "المرحلة الإعدادية" },
    { value: "ثانوي", label: "المرحلة الثانوية" }
  ];

  var TRACKS = [
    { value: "all", label: "كل المسارات" },
    { value: "شرعية", label: "العلوم الشرعية" },
    { value: "عربية", label: "اللغة العربية" },
    { value: "علمية", label: "علمية وثقافية" },
    { value: "لغات", label: "اللغات والمستوى الرفيع" }
  ];

  var mode = (document.body && document.body.getAttribute("data-page")) || "";
  if (mode !== "exams" && mode !== "review") return;

  function norm(s) {
    return String(s || "")
      .replace(/[\u064B-\u0652\u0670]/g, "")
      .replace(/[أإآ]/g, "ا")
      .replace(/ة/g, "ه")
      .replace(/ى/g, "ي")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }

  function esc(s) {
    return String(s || "").replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }

  function getGradeMeta(val) {
    for (var i = 0; i < GRADES_META.length; i++) {
      if (GRADES_META[i].value === val) return GRADES_META[i];
    }
    return null;
  }

  function getActiveGradeFromStorage() {
    try {
      var u = new URLSearchParams(window.location.search);
      var ug = u.get("grade");
      if (ug && getGradeMeta(ug)) return ug;
      if (window.AzharGradeLock && typeof window.AzharGradeLock.getGrade === "function") {
        var lg = window.AzharGradeLock.getGrade();
        if (lg && getGradeMeta(lg)) return lg;
      }
      var s1 = localStorage.getItem("azhar_locked_grade") || localStorage.getItem("azhar_selected_grade_v2") || localStorage.getItem("azhar_selected_grade");
      if (s1 && getGradeMeta(s1)) return s1;
    } catch (e) {}
    return "all";
  }

  function fire(el, type) {
    if (el) el.dispatchEvent(new Event(type, { bubbles: true }));
  }

  function syncUnderlyingSelect(id, value) {
    var el = document.getElementById(id);
    if (!el) return;
    if (value === "" || value === "all") {
      el.value = el.querySelector('option[value="all"]') ? "all" : "";
    } else {
      var match = Array.prototype.find.call(el.options, function (o) {
        return o.value === value || norm(o.value) === norm(value);
      }) || Array.prototype.find.call(el.options, function (o) {
        return norm(o.textContent).indexOf(norm(value)) !== -1;
      });
      if (match) el.value = match.value;
      else el.value = value;
    }
    fire(el, "change");
  }

  function collectSubjectsFor(stage, grade, track) {
    var out = [];
    var seen = {};
    var nTrack = track && track !== "all" ? norm(track) : "";
    var list = [];

    if (Array.isArray(window.EXAMS_DATA) && window.EXAMS_DATA.length) {
      list = window.EXAMS_DATA;
    } else if (window.AZHAR_RELATIONAL_DB && Array.isArray(window.AZHAR_RELATIONAL_DB.subjects)) {
      list = window.AZHAR_RELATIONAL_DB.subjects;
    }

    list.forEach(function (item) {
      var gKey = item.gradeKey || item.grade_key || item["الصف_id"] || "";
      var st = item.stage || item["المرحلة"] || "";
      var tr = item.subjectType || item["النوع"] || item.track || "";
      var sub = item.subject || item["اسم_المادة"] || item.title || "";
      if (!sub) return;
      if (grade && grade !== "all" && gKey && gKey !== grade) return;
      if (stage && stage !== "all" && st && norm(st).indexOf(norm(stage)) === -1) {
        var gm = getGradeMeta(gKey);
        if (!gm || gm.stage !== stage) return;
      }
      if (nTrack && tr && norm(tr).indexOf(nTrack) === -1 && norm(item.track || "").indexOf(nTrack) === -1) return;
      var clean = String(sub).split("—")[0].trim();
      if (clean && !seen[clean]) {
        seen[clean] = true;
        out.push(clean);
      }
    });
    return out;
  }

  var state = {
    stage: "all",
    grade: getActiveGradeFromStorage(),
    track: "all",
    subject: ""
  };

  if (state.grade !== "all") {
    var gm0 = getGradeMeta(state.grade);
    if (gm0) state.stage = gm0.stage;
  }

  try {
    var qp = new URLSearchParams(window.location.search);
    if (qp.get("stage")) state.stage = qp.get("stage");
    if (qp.get("track")) state.track = qp.get("track");
    if (qp.get("subject")) state.subject = qp.get("subject");
  } catch (e) {}

  var els = {};

  function buildBar() {
    var main = document.querySelector("main");
    if (!main || document.getElementById("scopeBar")) return;

    var bar = document.createElement("section");
    bar.id = "scopeBar";
    bar.className = "scope-bar";
    bar.setAttribute("aria-label", "اختيار الصف والمادة");

    bar.innerHTML =
      '<div class="scope-head-row">' +
        '<span class="scope-title">اختر الصف والمادة</span>' +
        '<button type="button" id="scopeReset" class="scope-reset">↺ إعادة ضبط</button>' +
      '</div>' +
      '<div class="scope-grid">' +
        '<div class="scope-field">' +
          '<label class="scope-label" for="scopeStage">المرحلة الدراسية</label>' +
          '<select id="scopeStage" class="scope-select" aria-label="المرحلة الدراسية"></select>' +
        '</div>' +
        '<div class="scope-field">' +
          '<label class="scope-label" for="scopeGrade">الصف الدراسي</label>' +
          '<select id="scopeGrade" class="scope-select" aria-label="الصف الدراسي"></select>' +
        '</div>' +
        '<div class="scope-field">' +
          '<label class="scope-label" for="scopeTrack">الشعبة / المسار</label>' +
          '<select id="scopeTrack" class="scope-select" aria-label="الشعبة أو المسار"></select>' +
        '</div>' +
        '<div class="scope-field">' +
          '<label class="scope-label" for="scopeSubject">المادة</label>' +
          '<select id="scopeSubject" class="scope-select" aria-label="المادة"></select>' +
        '</div>' +
      '</div>' +
      '<div class="scope-foot">' +
        '<nav class="scope-crumbs" aria-label="مسار التصفية">' +
          '<a href="index.html">الرئيسية</a><span aria-hidden="true">›</span>' +
          '<span id="scopePage">' + esc(PAGE_LABEL[mode] || "") + '</span><span aria-hidden="true">›</span>' +
          '<button type="button" id="scopeCrumbStage"></button><span aria-hidden="true">›</span>' +
          '<button type="button" id="scopeCrumbGrade"></button><span aria-hidden="true">›</span>' +
          '<button type="button" id="scopeCrumbSubject"></button>' +
        '</nav>' +
      '</div>' +
      '<div id="scopeActiveChips" class="scope-active-chips" aria-label="الفلاتر النشطة"></div>';

    var heading = main.querySelector(".section-header");
    if (heading && heading.parentNode === main) {
      main.insertBefore(bar, heading.nextSibling);
    } else {
      main.insertBefore(bar, main.firstChild);
    }

    els.bar = bar;
    els.stage = bar.querySelector("#scopeStage");
    els.grade = bar.querySelector("#scopeGrade");
    els.track = bar.querySelector("#scopeTrack");
    els.subject = bar.querySelector("#scopeSubject");
    els.reset = bar.querySelector("#scopeReset");
    els.crumbStage = bar.querySelector("#scopeCrumbStage");
    els.crumbGrade = bar.querySelector("#scopeCrumbGrade");
    els.crumbSubject = bar.querySelector("#scopeCrumbSubject");
    els.chips = bar.querySelector("#scopeActiveChips");

    // إخفاء القوائم المكررة الأصلية مع إبقائها تعمل في الخلفية
    ["filterStage", "filterGrade", "filterTrack", "reviewGradeFilter", "resetFiltersBtn"].forEach(function (id) {
      var node = document.getElementById(id);
      if (node) {
        var grp = node.closest(".filter-group") || node.parentElement;
        if (grp && grp.classList && grp.classList.contains("filter-group")) {
          grp.classList.add("scope-hidden");
        } else if (id === "resetFiltersBtn") {
          node.classList.add("scope-hidden");
        }
      }
    });

    populateStages();
    populateGrades();
    populateTracks();
    populateSubjects();
    renderCrumbsAndChips();
    bindEvents();
  }

  function populateStages() {
    els.stage.innerHTML = STAGES.map(function (s) {
      return '<option value="' + esc(s.value) + '">' + esc(s.label) + '</option>';
    }).join("");
    els.stage.value = state.stage || "all";
  }

  function populateGrades() {
    var filtered = GRADES_META.slice();
    var html = '<option value="all">جميع الصفوف</option>' + filtered.map(function (g) {
      return '<option value="' + esc(g.value) + '">' + esc(g.label) + '</option>';
    }).join("");
    els.grade.innerHTML = html;
    var stillValid = filtered.some(function (g) { return g.value === state.grade; });
    els.grade.value = stillValid ? state.grade : "all";
    if (!stillValid) state.grade = "all";
  }

  function populateTracks() {
    els.track.innerHTML = TRACKS.map(function (t) {
      return '<option value="' + esc(t.value) + '">' + esc(t.label) + '</option>';
    }).join("");
    els.track.value = state.track || "all";
  }

  function populateSubjects() {
    var subs = collectSubjectsFor(state.stage, state.grade, state.track);
    var html = '<option value="">كل المواد' + (subs.length ? ' (' + subs.length + ')' : '') + '</option>' + subs.map(function (s) {
      return '<option value="' + esc(s) + '">' + esc(s) + '</option>';
    }).join("");
    els.subject.innerHTML = html;
    if (state.subject && subs.some(function (s) { return norm(s) === norm(state.subject); })) {
      var exact = subs.find(function (s) { return norm(s) === norm(state.subject); });
      els.subject.value = exact;
      state.subject = exact;
    } else {
      els.subject.value = "";
    }
  }

  function renderCrumbsAndChips() {
    var stLabel = state.stage === "all" ? "كل المراحل" : ("المرحلة " + state.stage + (state.stage.endsWith("ي") ? "ة" : ""));
    var gm = getGradeMeta(state.grade);
    var grLabel = gm ? gm.short : "كل الصفوف";
    var trObj = TRACKS.find(function (t) { return t.value === state.track; });
    var trLabel = trObj ? trObj.label : "كل المسارات";
    var subLabel = state.subject || "كل المواد";

    els.crumbStage.textContent = stLabel;
    els.crumbGrade.textContent = grLabel;
    els.crumbSubject.textContent = subLabel;

    var chips = [];
    if (state.stage !== "all") chips.push({ key: "stage", label: stLabel });
    if (state.grade !== "all") chips.push({ key: "grade", label: grLabel });
    if (state.track !== "all") chips.push({ key: "track", label: trLabel });
    if (state.subject) chips.push({ key: "subject", label: subLabel });

    els.chips.innerHTML = chips.map(function (c) {
      return '<button type="button" class="scope-chip" data-clear="' + c.key + '">' + esc(c.label) + ' <span aria-hidden="true">×</span></button>';
    }).join("");
    els.chips.hidden = chips.length === 0;
  }

  function applyCascade(changedLevel) {
    if (changedLevel === "stage") {
      populateGrades();
      state.subject = "";
      populateSubjects();
    } else if (changedLevel === "grade") {
      var gm = getGradeMeta(state.grade);
      if (gm && gm.stage !== state.stage) {
        state.stage = gm.stage;
        els.stage.value = state.stage;
      } else if (!gm) {
        state.stage = "all";
        els.stage.value = "all";
      }
      state.subject = "";
      populateSubjects();
    } else if (changedLevel === "track") {
      populateSubjects();
    }

    renderCrumbsAndChips();

    // مزامنة القوائم المخفية في exams.html / review.html
    var gEl = document.getElementById(mode === "exams" ? "filterGrade" : "reviewGradeFilter");
    if (gEl && changedLevel !== "boot") {
      if (state.grade === "all") gEl.dataset.scopeAll = "1";
      else delete gEl.dataset.scopeAll;
    }
    if (mode === "exams") {
      syncUnderlyingSelect("filterStage", state.stage);
      syncUnderlyingSelect("filterGrade", state.grade);
      syncUnderlyingSelect("filterTrack", state.track);
      var sIn = document.getElementById("filterSearch");
      if (sIn) {
        sIn.value = state.subject || "";
        fire(sIn, "input");
      }
    } else if (mode === "review") {
      var rMount = document.getElementById("reviewMount");
      if (rMount) {
        rMount.dataset.scopeStage = state.stage || "all";
        rMount.dataset.scopeTrack = state.track || "all";
      }
      syncUnderlyingSelect("reviewGradeFilter", state.grade);
      var rIn = document.getElementById("reviewSearchInput");
      if (rIn) {
        rIn.value = state.subject || "";
        fire(rIn, "input");
      }
    }

    // تحديث localStorage في حال تغيير الصف
    if (changedLevel === "grade" && state.grade !== "all") {
      try {
        if (window.AzharGradeLock && typeof window.AzharGradeLock.setGrade === "function") {
          window.AzharGradeLock.setGrade(state.grade, { silent: true });
        } else {
          localStorage.setItem("azhar_locked_grade", state.grade);
          localStorage.setItem("azhar_selected_grade_v2", state.grade);
        }
      } catch (e) {}
    }
  }

  function bindEvents() {
    els.stage.addEventListener("change", function () {
      state.stage = els.stage.value || "all";
      applyCascade("stage");
    });
    els.grade.addEventListener("change", function () {
      state.grade = els.grade.value || "all";
      applyCascade("grade");
    });
    els.track.addEventListener("change", function () {
      state.track = els.track.value || "all";
      applyCascade("track");
    });
    els.subject.addEventListener("change", function () {
      state.subject = els.subject.value || "";
      applyCascade("subject");
    });
    els.reset.addEventListener("click", function () {
      state.stage = "all";
      state.grade = "all";
      state.track = "all";
      state.subject = "";
      els.stage.value = "all";
      populateGrades();
      els.track.value = "all";
      populateSubjects();
      applyCascade("reset");
    });
    els.chips.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-clear]");
      if (!btn) return;
      var k = btn.getAttribute("data-clear");
      if (k === "stage") { state.stage = "all"; els.stage.value = "all"; applyCascade("stage"); }
      if (k === "grade") { state.grade = "all"; els.grade.value = "all"; applyCascade("grade"); }
      if (k === "track") { state.track = "all"; els.track.value = "all"; applyCascade("track"); }
      if (k === "subject") { state.subject = ""; els.subject.value = ""; applyCascade("subject"); }
    });
    els.crumbStage.addEventListener("click", function () { els.stage.focus(); });
    els.crumbGrade.addEventListener("click", function () { els.grade.focus(); });
    els.crumbSubject.addEventListener("click", function () { els.subject.focus(); });
  }

  function boot() {
    buildBar();
    applyCascade("boot");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { setTimeout(boot, 50); });
  } else {
    setTimeout(boot, 50);
  }

  window.addEventListener("azhar:gradechange", function (e) {
    var key = e && e.detail && e.detail.gradeKey;
    var gm = key && getGradeMeta(key);
    if (!els.grade || !gm || key === state.grade) return;
    state.grade = key;
    state.stage = gm.stage;
    state.subject = "";
    els.stage.value = state.stage;
    els.grade.value = key;
    populateSubjects();
    renderCrumbsAndChips();
    var rMount = document.getElementById("reviewMount");
    if (rMount) rMount.dataset.scopeStage = state.stage;
    var sEl = document.getElementById("filterStage");
    if (sEl) syncUnderlyingSelect("filterStage", state.stage);
  });

  window.addEventListener("azhar:dbloaded", function () {
    if (!els.subject) return;
    populateSubjects();
    renderCrumbsAndChips();
  });
})();
