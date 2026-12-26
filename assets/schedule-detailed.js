(function () {
  "use strict";

  const MOUNT_ID = "azharDetailedSchedules";
  const JSON_URL = "./database/azhar-schedules-2027.json";
  const TEMPLATE_URL = "./database/azhar-schedules-missing-grades-template-2027.json";
  const STORAGE_GRADE_KEY = "azhar_selected_grade_v2";
  const VALID_ORDER = ["prim4", "prim5", "prim6", "prep3", "sec1", "sec2_sci"];
  const PRIORITY_MISSING_KEYS = ["prim3", "prep1", "prep2", "sec2_art"];
  const WD_AR = ["الاحد", "الاثنين", "الثلاثاء", "الاربعاء", "الخميس", "الجمعه", "السبت"];

  const SHORT_LABELS = {
    prim4: "الرابع الابتدائي",
    prim5: "الخامس الابتدائي",
    prim6: "الشهادة الابتدائية",
    prep3: "الشهادة الإعدادية",
    sec1: "الأول الثانوي (بكالوريا)",
    sec2_sci: "الثاني الثانوي علمي",
    prim3: "الثالث الابتدائي",
    prep1: "الأول الإعدادي",
    prep2: "الثاني الإعدادي",
    sec2_art: "الثاني الثانوي أدبي"
  };

  const CURRICULUM_HIGHLIGHTS = {
    prim4: "القرآن وتجويده، الدراسات، التربية الإسلامية، العلوم، العربية، الرياضيات، تكنولوجيا المعلومات، الإنجليزية (+ المستوى الرفيع للنموذجي والخاص).",
    prim5: "مقررات الصف الخامس الابتدائي كاملةً دون كتاب «اكتشف» (+ اللغة الإنجليزية مستوى رفيع للنموذجي والخاص).",
    prim6: "الشهادة الابتدائية الأزهرية (+ اللغة الإنجليزية مستوى رفيع لطلاب المعاهد النموذجية والخاصة فقط).",
    prep3: "توحيد مادة الدراسات الاجتماعية (جغرافيا وتاريخ معاً) وفق خطة 2026/2027.",
    sec1: "نظام البكالوريا: العلوم المتكاملة، البرمجة والذكاء الاصطناعي، التاريخ المصري، الفلسفة والمنطق، الرياضيات، والشرعية والعربية.",
    sec2_sci: "إدراج مادة التاريخ ضمن مقررات القسم العلمي وإلغاء مادة الأحياء وفق خطة 2026/2027."
  };

  let DATA = null;
  const state = {
    activeTab: "overview",
    stageFilter: "all",
    searchQuery: "",
    hideModelOnly: false,
    importedGrades: {},
    importFeedback: null
  };

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function safeHref(url) {
    const raw = String(url || "").trim();
    if (!raw) return "";
    if (/^\.\/[^\s"'<>]+$/.test(raw)) return raw;
    if (/^\/(?!\/)[^\s"'<>]*$/.test(raw)) return raw;
    try {
      const u = new URL(raw);
      if (u.protocol === "https:" || u.protocol === "http:") return u.href;
    } catch (e) {}
    return "";
  }

  function normalizeAr(s) {
    return String(s || "")
      .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
      .replace(/[أإآٱ]/g, "ا")
      .replace(/ة/g, "ه")
      .replace(/ى/g, "ي")
      .trim()
      .toLowerCase();
  }

  function formatSessionsAr(n) {
    const x = Math.max(0, parseInt(n, 10) || 0);
    if (x === 0) return "لا توجد لجان";
    if (x === 1) return "لجنة واحدة";
    if (x === 2) return "لجنتان";
    const mod100 = x % 100;
    if (mod100 >= 3 && mod100 <= 10) return x + " لجان";
    return x + " لجنة";
  }

  function formatFlagsAr(n) {
    const x = Math.max(0, parseInt(n, 10) || 0);
    if (x === 0) return "لا توجد ملاحظات تحقق";
    if (x === 1) return "ملاحظة تحقق واحدة";
    if (x === 2) return "ملاحظتا تحقق";
    const mod100 = x % 100;
    if (mod100 >= 3 && mod100 <= 10) return x + " ملاحظات تحقق";
    return x + " ملاحظة تحقق";
  }

  function formatGradesAr(n) {
    const x = Math.max(0, parseInt(n, 10) || 0);
    if (x === 0) return "لا توجد صفوف";
    if (x === 1) return "صف واحد";
    if (x === 2) return "صفان";
    const mod100 = x % 100;
    if (mod100 >= 3 && mod100 <= 10) return x + " صفوف";
    return x + " صفاً";
  }

  function formatDaysAr(n) {
    const x = Math.abs(parseInt(n, 10) || 0);
    if (x === 0) return "اليوم";
    if (x === 1) return "يوم واحد";
    if (x === 2) return "يومان";
    const mod100 = x % 100;
    if (mod100 >= 3 && mod100 <= 10) return x + " أيام";
    return x + " يوماً";
  }

  function getMergedSchedules() {
    return Object.assign({}, (DATA && DATA.schedules) || {}, state.importedGrades);
  }

  function getActiveGradeKeys() {
    const all = getMergedSchedules();
    const out = [];
    VALID_ORDER.forEach(function (k) {
      if (all[k]) out.push(k);
    });
    Object.keys(all).forEach(function (k) {
      if (out.indexOf(k) === -1) out.push(k);
    });
    return out;
  }

  function getPendingKeys() {
    const merged = getMergedSchedules();
    return PRIORITY_MISSING_KEYS.filter(function (k) {
      return !merged[k] || !Array.isArray(merged[k].sessions) || merged[k].sessions.length === 0;
    });
  }

  function getTodayCairoISO() {
    try {
      return new Intl.DateTimeFormat("en-CA", {
        timeZone: (DATA && DATA.timezone) || "Africa/Cairo",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
      }).format(new Date());
    } catch (e) {
      return new Date().toISOString().slice(0, 10);
    }
  }

  function diffDaysISO(fromISO, toISO) {
    const a = fromISO.split("-").map(Number);
    const b = toISO.split("-").map(Number);
    return Math.round((Date.UTC(b[0], b[1] - 1, b[2]) - Date.UTC(a[0], a[1] - 1, a[2])) / 86400000);
  }

  function getCountdownBadge(periodStart, periodEnd) {
    if (!periodStart || !periodEnd) return "";
    const today = getTodayCairoISO();
    const toStart = diffDaysISO(today, periodStart);
    const toEnd = diffDaysISO(today, periodEnd);
    if (toStart > 0) {
      return '<span class="ads-badge ads-badge-ok">يبدأ بعد ' + esc(formatDaysAr(toStart)) + "</span>";
    }
    if (toEnd >= 0) {
      return '<span class="ads-badge ads-badge-live">جارية الآن (متبقٍ ' + esc(formatDaysAr(toEnd)) + ")</span>";
    }
    return '<span class="ads-badge ads-badge-muted">انتهت فترة الامتحانات</span>';
  }

  function auditScheduleObject(obj) {
    const res = { badDay: 0, badDur: 0, fridays: 0, holidays: 0, overlaps: 0, dups: 0, warnings: [] };
    const sessions = Array.isArray(obj && obj.sessions) ? obj.sessions : [];
    const seen = new Set();
    const byDate = {};

    sessions.forEach(function (row, idx) {
      const d = String(row.date || "");
      const sub = normalizeAr(row.subject || "");
      if (seen.has(d + "|" + sub)) {
        res.dups++;
        res.warnings.push("تكررت لجنة «" + (row.subject || "") + "» بتاريخ " + d);
      }
      seen.add(d + "|" + sub);

      if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) {
        res.badDay++;
        res.warnings.push("تاريخ غير صالح في الصف رقم " + (idx + 1) + ": " + d);
      } else {
        const parts = d.split("-").map(Number);
        const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
        if (dt.getUTCFullYear() !== parts[0] || dt.getUTCMonth() !== parts[1] - 1 || dt.getUTCDate() !== parts[2]) {
          res.badDay++;
          res.warnings.push("تاريخ غير حقيقي: " + d);
        } else {
          const wd = dt.getUTCDay();
          if (wd === 5) {
            res.fridays++;
            res.warnings.push("لجنة يوم جمعة: " + d);
          }
          if (d === "2027-01-07") {
            res.holidays++;
            res.warnings.push("لجنة في عطلة 7 يناير 2027");
          }
          if (row.day && normalizeAr(row.day) !== WD_AR[wd]) {
            res.badDay++;
            res.warnings.push("عدم تطابق اسم اليوم مع التاريخ " + d);
          }
        }
      }

      const st = String(row.startTime || "");
      const en = String(row.endTime || "");
      const dm = Number(row.durationMinutes);
      if (!/^\d{2}:\d{2}$/.test(st) || !/^\d{2}:\d{2}$/.test(en) || !Number.isFinite(dm)) {
        res.badDur++;
        res.warnings.push("توقيت أو زمن غير صالح في الصف رقم " + (idx + 1));
      } else {
        const sp = st.split(":").map(Number);
        const ep = en.split(":").map(Number);
        const sMin = sp[0] * 60 + sp[1];
        const eMin = ep[0] * 60 + ep[1];
        if (sMin + dm !== eMin) {
          res.badDur++;
          res.warnings.push("خطأ حساب الزمن (" + st + " + " + dm + "د ≠ " + en + ")");
        }
        if (!byDate[d]) byDate[d] = [];
        byDate[d].push([sMin, eMin]);
      }
    });

    Object.keys(byDate).forEach(function (d) {
      const slots = byDate[d].slice().sort(function (a, b) { return a[0] - b[0]; });
      for (let i = 1; i < slots.length; i++) {
        if (slots[i][0] < slots[i - 1][1]) {
          res.overlaps++;
          res.warnings.push("تداخل لجنتين في يوم " + d);
        }
      }
    });

    return res;
  }

  function renderHeaderStatsHtml() {
    const merged = getMergedSchedules();
    const activeKeys = getActiveGradeKeys();
    const totalSessions = activeKeys.reduce(function (acc, k) {
      return acc + (Array.isArray(merged[k].sessions) ? merged[k].sessions.length : 0);
    }, 0);
    const flaggedCount = activeKeys.reduce(function (acc, k) {
      return acc + (Array.isArray(merged[k].sessions) ? merged[k].sessions.filter(function (s) { return s.needsVerification; }).length : 0);
    }, 0);
    const excludedCount = (DATA.validation && DATA.validation.excludedCorruptedTablesCount) != null
      ? DATA.validation.excludedCorruptedTablesCount
      : (DATA.excludedTables || []).length;
    const pendingCount = getPendingKeys().length;

    return [
      '<div class="ads-stat"><strong>' + activeKeys.length + "</strong><span>جداول سليمة مدمجة</span></div>",
      '<div class="ads-stat"><strong>' + totalSessions + "</strong><span>" + esc(formatSessionsAr(totalSessions).replace(/^\d+\s*/, "")) + " مدققة</span></div>",
      '<div class="ads-stat"><strong>' + flaggedCount + "</strong><span>بنود تحتاج مراجعة</span></div>",
      '<div class="ads-stat"><strong>' + pendingCount + "</strong><span>صفوف قيد الاستكمال</span></div>",
      '<div class="ads-stat"><strong>' + excludedCount + "</strong><span>جداول تالفة مستبعدة</span></div>"
    ].join("");
  }

  function renderTabsHtml() {
    const merged = getMergedSchedules();
    const activeKeys = getActiveGradeKeys();
    const pendingKeys = getPendingKeys();
    const tabs = [{ id: "overview", label: "ملخص الجداول", isMissing: false, hasWarn: false }];

    activeKeys.forEach(function (k) {
      const s = merged[k];
      if (state.stageFilter !== "all" && s.stage !== state.stageFilter) return;
      const hasWarn = (Array.isArray(s.reviewFlags) && s.reviewFlags.length > 0) ||
        (Array.isArray(s.sessions) && s.sessions.some(function (r) { return r.needsVerification; }));
      tabs.push({
        id: k,
        label: SHORT_LABELS[k] || s.title || k,
        isMissing: false,
        hasWarn: hasWarn
      });
    });

    if (state.stageFilter === "all") {
      tabs.push({
        id: "missing",
        label: "قيد الاستكمال (" + pendingKeys.length + ")",
        isMissing: true,
        hasWarn: false
      });
    }

    return tabs.map(function (t) {
      const selected = state.activeTab === t.id;
      const cls = "ads-tab" + (t.isMissing ? " ads-tab-missing" : "");
      const warn = t.hasWarn ? ' <span title="يتضمن تنبيهات تحقق" aria-label="يتضمن تنبيهات تحقق">⚠️</span>' : "";
      return '<button type="button" role="tab" class="' + cls + '" data-ads-tab="' + esc(t.id) + '" aria-selected="' + (selected ? "true" : "false") + '">' + esc(t.label) + warn + "</button>";
    }).join("");
  }

  function renderOverviewHtml() {
    const merged = getMergedSchedules();
    const activeKeys = getActiveGradeKeys();
    const missingList = DATA.missingGrades || [];
    const totalFlags = activeKeys.reduce(function (acc, k) {
      return acc + (Array.isArray(merged[k].reviewFlags) ? merged[k].reviewFlags.length : 0);
    }, 0);

    const activeRows = activeKeys.map(function (k) {
      const s = merged[k];
      const count = Array.isArray(s.sessions) ? s.sessions.length : 0;
      const hasFlags = (Array.isArray(s.reviewFlags) && s.reviewFlags.length > 0) ||
        (Array.isArray(s.sessions) && s.sessions.some(function (r) { return r.needsVerification; }));
      const highlightText = CURRICULUM_HIGHLIGHTS[k] || s.track || "";
      const examHref = safeHref(s.examUrl);
      const catHref = safeHref(s.catalogUrl);

      return (
        "<tr>" +
          '<td data-label="الصف"><strong>' + esc(s.title) + "</strong>" +
            '<div class="ads-subject-badges">' +
              '<span class="ads-badge ads-badge-muted">' + esc(formatSessionsAr(count)) + "</span>" +
              (state.importedGrades[k] ? '<span class="ads-badge ads-badge-live">مستورد للمعاينة</span>' : "") +
              (hasFlags ? '<span class="ads-badge ads-badge-warn">يحتاج تحققاً</span>' : '<span class="ads-badge ads-badge-ok">مدقق</span>') +
            "</div>" +
          "</td>" +
          '<td data-label="فترة الامتحانات">' + esc(s.periodLabel || "غير محددة") + "<br>" + getCountdownBadge(s.periodStart, s.periodEnd) + "</td>" +
          '<td data-label="أبرز الضوابط">' + esc(highlightText) + "</td>" +
          '<td data-label="الإجراءات">' +
            '<div class="ads-actions">' +
              '<button type="button" class="ads-btn ads-btn-primary" data-ads-open="' + esc(k) + '">عرض الجدول الكامل</button>' +
              (examHref ? '<a class="ads-btn" href="' + esc(examHref) + '">' + (k === "prep3" ? "ملحق الدراسات 2027" : "نماذج الصف") + "</a>" : "") +
              (catHref ? '<a class="ads-btn" href="' + esc(catHref) + '">بنك الصف</a>' : "") +
            "</div>" +
          "</td>" +
        "</tr>"
      );
    }).join("");

    const pendingRows = getPendingKeys().map(function (k) {
      const info = missingList.find(function (m) { return m.gradeKey === k; }) || {
        gradeKey: k, label: SHORT_LABELS[k] || k, status: "قيد الاستكمال", note: "بانتظار الصورة الرسمية المعتمدة."
      };
      return (
        "<tr>" +
          '<td data-label="الصف"><strong>' + esc(info.label) + "</strong>" +
            '<div class="ads-subject-badges"><span class="ads-badge ads-badge-warn">' + esc(info.status) + "</span></div>" +
          "</td>" +
          '<td data-label="فترة الامتحانات"><span class="ads-badge ads-badge-muted">بانتظار المصدر الرسمي</span></td>' +
          '<td data-label="أبرز الضوابط">' + esc(info.note) + "</td>" +
          '<td data-label="الإجراءات">' +
            '<div class="ads-actions">' +
              '<button type="button" class="ads-btn" data-ads-open="missing">قالب الاستكمال</button>' +
              '<a class="ads-btn" href="./exams.html?grade=' + encodeURIComponent(k) + '">نماذج الصف</a>' +
            "</div>" +
          "</td>" +
        "</tr>"
      );
    }).join("");

    return (
      '<div class="ads-head">' +
        "<div>" +
          '<span class="ads-badge ads-badge-ok">الفترة الشاملة • ديسمبر 2026 — يناير 2027</span>' +
          "<h2>الجداول التفصيلية المدققة لجميع الصفوف المتاحة</h2>" +
          '<p class="ads-sub">اختر أي صف من التبويبات بالأعلى لاستعراض اللجان والتوقيتات والبحث الفوري.</p>' +
        "</div>" +
        '<div class="ads-actions ads-no-print">' +
          '<a class="ads-btn" href="./game.html">العب وافهم</a>' +
          '<button type="button" class="ads-btn" data-ads-print="1">طباعة الجدول</button>' +
        "</div>" +
      "</div>" +
      (totalFlags > 0
        ? '<div class="ads-alert ads-alert-warn"><h3>تنبيه مراجعة قبل النشر النهائي</h3><ul>' +
          "<li>توجد <strong>" + esc(formatFlagsAr(totalFlags)) + "</strong> موزعة على الجداول — تظهر داخل تبويب كل صف مع تظليل الصفوف المعنية.</li>" +
          "<li>هناك <strong>" + esc(formatGradesAr(getPendingKeys().length)) + "</strong> ما زالت بانتظار الاستكمال من المصدر الرسمي.</li>" +
          "</ul></div>"
        : "") +
      '<div class="ads-table-wrap"><table class="ads-table ads-responsive"><thead><tr>' +
        "<th>الصف الدراسي</th><th>فترة الامتحانات والحالة</th><th>أبرز الضوابط والتحديثات (2026/2027)</th><th>الجدول والتدريب</th>" +
      "</tr></thead><tbody>" + activeRows + pendingRows + "</tbody></table></div>"
    );
  }

  function renderGradeHtml(gradeKey) {
    const s = getMergedSchedules()[gradeKey];
    if (!s) return renderOverviewHtml();
    const sessions = Array.isArray(s.sessions) ? s.sessions : [];
    const notes = Array.isArray(s.notes) ? s.notes : [];
    const flags = Array.isArray(s.reviewFlags) ? s.reviewFlags : [];
    const qNorm = normalizeAr(state.searchQuery);

    const filtered = sessions.filter(function (row) {
      if (state.hideModelOnly && row.modelInstitutesOnly) return false;
      if (!qNorm) return true;
      const hay = normalizeAr((row.day || "") + " " + (row.dateDisplay || "") + " " + (row.date || "") + " " + (row.subject || "") + " " + (row.durationText || ""));
      return hay.indexOf(qNorm) !== -1;
    });

    let prevDate = "";
    const rowsHtml = filtered.map(function (row) {
      const isNewDay = prevDate && prevDate !== row.date;
      prevDate = row.date;
      const cls = [
        isNewDay ? "ads-row-newday" : "",
        row.needsVerification ? "ads-row-verify" : "",
        row.modelInstitutesOnly ? "ads-row-model" : ""
      ].filter(Boolean).join(" ");

      const badges = [];
      if (row.modelInstitutesOnly) badges.push('<span class="ads-badge ads-badge-model">نموذجي وخاص</span>');
      if (row.needsVerification) badges.push('<span class="ads-badge ads-badge-warn">يحتاج تحققاً</span>');

      return (
        '<tr class="' + cls + '">' +
          '<td data-label="اليوم"><strong>' + esc(row.day) + "</strong></td>" +
          '<td data-label="التاريخ">' + esc(row.dateDisplay || row.date) + "</td>" +
          '<td data-label="المادة">' + esc(row.subject) +
            (badges.length ? '<div class="ads-subject-badges">' + badges.join("") + "</div>" : "") +
            (row.needsVerification && row.verificationNote ? '<div class="ads-verify-note">⚠️ ' + esc(row.verificationNote) + "</div>" : "") +
          "</td>" +
          '<td data-label="من">' + esc(row.startDisplay || row.startTime) + "</td>" +
          '<td data-label="إلى">' + esc(row.endDisplay || row.endTime) + "</td>" +
          '<td data-label="زمن الإجابة">' + esc(row.durationText || (row.durationMinutes + " دقيقة")) + "</td>" +
        "</tr>"
      );
    }).join("");

    const examHref = safeHref(s.examUrl);
    const catHref = safeHref(s.catalogUrl);

    return (
      '<div class="ads-head">' +
        "<div>" +
          '<div class="ads-subject-badges" style="margin-bottom:0.35rem;">' +
            '<span class="ads-badge ads-badge-ok">' + esc(s.stage || "") + " • " + esc(s.track || "") + "</span>" +
            '<span class="ads-badge ads-badge-muted">' + esc(formatSessionsAr(sessions.length)) + "</span>" +
            (state.importedGrades[gradeKey] ? '<span class="ads-badge ads-badge-live">مستورد للمعاينة</span>' : "") +
            getCountdownBadge(s.periodStart, s.periodEnd) +
          "</div>" +
          "<h2>" + esc(s.title) + "</h2>" +
          '<p class="ads-sub">فترة الامتحانات: ' + esc(s.periodLabel || "غير محددة") + "</p>" +
        "</div>" +
        '<div class="ads-actions ads-no-print">' +
          (examHref ? '<a class="ads-btn ads-btn-primary" href="' + esc(examHref) + '">' + (gradeKey === "prep3" ? "ملحق الدراسات 2027" : "نماذج اختبارات الصف") + "</a>" : "") +
          (catHref ? '<a class="ads-btn" href="' + esc(catHref) + '">بنك أسئلة الصف</a>' : "") +
          '<button type="button" class="ads-btn" data-ads-print="1">طباعة</button>' +
        "</div>" +
      "</div>" +
      '<div class="ads-toolbar ads-no-print">' +
        '<input type="search" id="adsSearchInput" class="ads-search" placeholder="ابحث باسم المادة أو اليوم أو التاريخ..." value="' + esc(state.searchQuery) + '" />' +
        '<label class="ads-toggle"><input type="checkbox" id="adsHideModel" ' + (state.hideModelOnly ? "checked" : "") + " /> إخفاء لجان المستوى الرفيع</label>" +
      "</div>" +
      (filtered.length
        ? '<div class="ads-table-wrap"><table class="ads-table ads-responsive"><thead><tr>' +
          "<th>اليوم</th><th>التاريخ</th><th>المادة</th><th>من</th><th>إلى</th><th>زمن الإجابة</th>" +
          "</tr></thead><tbody>" + rowsHtml + "</tbody></table></div>"
        : '<div class="ads-empty">لا توجد لجان تطابق عبارة البحث أو الفلتر الحالي.</div>') +
      (notes.length
        ? '<div class="ads-alert ads-alert-ok"><h3>ملاحظات وضوابط الجدول</h3><ul>' +
          notes.map(function (n) { return "<li>" + esc(n) + "</li>"; }).join("") +
          "</ul></div>"
        : "") +
      (flags.length
        ? '<div class="ads-alert ads-alert-warn"><h3>تنبيهات تحقق من المصدر</h3><ul>' +
          flags.map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("") +
          "</ul></div>"
        : "")
    );
  }

  function renderMissingHtml() {
    const missingList = DATA.missingGrades || [];
    const cards = PRIORITY_MISSING_KEYS.map(function (k) {
      const info = missingList.find(function (m) { return m.gradeKey === k; }) || {
        gradeKey: k, label: SHORT_LABELS[k] || k, status: "قيد الاستكمال", note: ""
      };
      const done = state.importedGrades[k] && Array.isArray(state.importedGrades[k].sessions) && state.importedGrades[k].sessions.length > 0;
      return (
        '<div class="ads-missing-card">' +
          "<h4>" + esc(info.label) + "</h4>" +
          '<span class="ads-badge ' + (done ? "ads-badge-ok" : "ads-badge-warn") + '">' + esc(done ? "تم الاستيراد للمعاينة" : info.status) + "</span>" +
          "<p>" + esc(info.note) + "</p>" +
          '<div class="ads-actions">' +
            (done ? '<button type="button" class="ads-btn ads-btn-primary" data-ads-open="' + esc(k) + '">معاينة الجدول</button>' : "") +
            '<a class="ads-btn" href="./exams.html?grade=' + encodeURIComponent(k) + '">نماذج الصف</a>' +
          "</div>" +
        "</div>"
      );
    }).join("");

    const otherList = missingList.filter(function (m) {
      return PRIORITY_MISSING_KEYS.indexOf(m.gradeKey) === -1;
    });

    const fb = state.importFeedback;
    const fbHtml = fb
      ? '<div id="importFeedback" class="ads-alert ' + (fb.type === "err" ? "ads-alert-err" : fb.type === "warn" ? "ads-alert-warn" : "ads-alert-ok") + '" style="margin-top:0.65rem;">' + esc(fb.text) + "</div>"
      : '<div id="importFeedback" class="ads-hidden"></div>';

    const hasImported = Object.keys(state.importedGrades).length > 0;

    return (
      '<div class="ads-head">' +
        "<div>" +
          "<h2>الصفوف قيد الاستكمال وقالب JSON</h2>" +
          '<p class="ads-sub">لم تُنشر أي جداول تالفة حفاظاً على دقة المواعيد؛ استخدم القالب الرسمي لاستكمال الصفوف الأربعة المفقودة.</p>' +
        "</div>" +
        '<div class="ads-actions ads-no-print">' +
          '<a class="ads-btn ads-btn-gold" href="' + esc(TEMPLATE_URL) + '" download="azhar-schedules-missing-grades-template-2027.json">تحميل قالب الاستكمال (JSON)</a>' +
        "</div>" +
      "</div>" +
      '<div class="ads-missing-grid">' + cards + "</div>" +
      '<div class="ads-import-box ads-no-print">' +
        '<p style="margin:0 0 0.55rem;"><strong>استيراد قالب معبّأ للمعاينة والدمج:</strong> اختر ملف <code>azhar-schedules-missing-grades-template-2027.json</code> بعد تعبئته للتحقق منه محلياً ثم تصدير النسخة المدمجة.</p>' +
        '<div class="ads-actions">' +
          '<input type="file" id="adsImportInput" accept=".json,application/json" aria-label="استيراد قالب JSON" />' +
          '<button type="button" id="adsExportBtn" class="ads-btn ads-btn-primary ' + (hasImported ? "" : "ads-hidden") + '">تصدير الملف المدمج (azhar-schedules-2027.json)</button>' +
        "</div>" +
        fbHtml +
      "</div>" +
      (otherList.length
        ? '<div class="ads-alert"><h3>حالة بقية الصفوف</h3><ul>' +
          otherList.map(function (m) {
            return "<li><strong>" + esc(m.label) + " (" + esc(m.status) + "):</strong> " + esc(m.note) + "</li>";
          }).join("") +
          "</ul></div>"
        : "")
    );
  }

  function renderAuditHtml() {
    const val = DATA.validation || {};
    const excluded = DATA.excludedTables || [];
    const srcHref = safeHref(DATA.source);

    return (
      '<details class="ads-card ads-audit">' +
        "<summary>سجل التدقيق والجداول المستبعدة (" + esc(excluded.length) + " جداول تالفة ومكررة)</summary>" +
        '<p class="ads-sub" style="margin-top:0.5rem;">' +
          esc(val.notes || "") +
          (srcHref ? ' — <a href="' + esc(srcHref) + '" target="_blank" rel="noopener noreferrer">رابط المصدر المرجعي</a>' : "") +
        "</p>" +
        '<div class="ads-table-wrap" style="margin-top:0.65rem;"><table class="ads-table ads-responsive"><thead><tr>' +
          "<th>الجدول المستبعد</th><th>الصفوف</th><th>الحالة</th><th>سبب الاستبعاد</th>" +
        "</tr></thead><tbody>" +
        excluded.map(function (item) {
          return (
            "<tr>" +
              '<td data-label="الجدول"><strong>' + esc(item.title) + "</strong></td>" +
              '<td data-label="الصفوف">' + esc(item.rows) + "</td>" +
              '<td data-label="الحالة"><span class="ads-badge ads-badge-warn">' + esc(item.status) + "</span></td>" +
              '<td data-label="السبب">' + esc(item.reason) + "</td>" +
            "</tr>"
          );
        }).join("") +
        "</tbody></table></div>" +
      "</details>"
    );
  }

  function exportMergedJson() {
    const merged = getMergedSchedules();
    const mergedKeys = Object.keys(merged);
    const orderedKeys = [];
    VALID_ORDER.forEach(function (k) { if (merged[k]) orderedKeys.push(k); });
    mergedKeys.forEach(function (k) { if (orderedKeys.indexOf(k) === -1) orderedKeys.push(k); });

    let totalSessions = 0;
    let flaggedSessions = 0;
    let badDay = 0;
    let badDur = 0;
    let overlaps = 0;
    let holidayConflicts = 0;

    orderedKeys.forEach(function (k) {
      const g = merged[k];
      const sess = Array.isArray(g.sessions) ? g.sessions : [];
      totalSessions += sess.length;
      flaggedSessions += sess.filter(function (s) { return s.needsVerification; }).length;
      const a = auditScheduleObject(g);
      badDay += a.badDay;
      badDur += a.badDur;
      overlaps += a.overlaps;
      holidayConflicts += a.fridays + a.holidays;
    });

    const updatedWindows = orderedKeys.map(function (k) {
      const g = merged[k];
      return {
        gradeKey: k,
        stageGroup: g.title || k,
        period: g.periodLabel || "",
        periodStart: g.periodStart || "",
        periodEnd: g.periodEnd || ""
      };
    });

    const updatedMissing = (DATA.missingGrades || []).filter(function (m) {
      return !merged[m.gradeKey] || !Array.isArray(merged[m.gradeKey].sessions) || merged[m.gradeKey].sessions.length === 0;
    });

    const mergedPayload = Object.assign({}, DATA, {
      cleanedAt: new Date().toISOString().slice(0, 19) + "Z",
      validation: Object.assign({}, DATA.validation || {}, {
        validTablesCount: mergedKeys.length,
        totalSessionsCount: totalSessions,
        flaggedSessionsForVerification: flaggedSessions,
        weekdayDateMismatches: badDay,
        durationArithmeticErrors: badDur,
        overlappingSessions: overlaps,
        holidayConflicts: holidayConflicts
      }),
      examWindows: updatedWindows,
      schedules: merged,
      missingGrades: updatedMissing
    });

    const blob = new Blob([JSON.stringify(mergedPayload, null, 2) + "\n"], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "azhar-schedules-2027.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  function bindEvents(mount) {
    mount.querySelectorAll("[data-ads-tab]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        selectTab(btn.getAttribute("data-ads-tab"), true);
      });
      btn.addEventListener("keydown", function (e) {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        const all = Array.prototype.slice.call(mount.querySelectorAll("[data-ads-tab]"));
        const i = all.indexOf(btn);
        const step = e.key === "ArrowLeft" ? 1 : -1;
        const next = all[(i + step + all.length) % all.length];
        if (next) {
          next.focus();
          selectTab(next.getAttribute("data-ads-tab"), true);
        }
      });
    });

    mount.querySelectorAll("[data-ads-filter]").forEach(function (pill) {
      pill.addEventListener("click", function () {
        state.stageFilter = pill.getAttribute("data-ads-filter") || "all";
        const merged = getMergedSchedules();
        if (state.stageFilter !== "all" && state.activeTab !== "overview") {
          if (state.activeTab === "missing" || !merged[state.activeTab] || merged[state.activeTab].stage !== state.stageFilter) {
            state.activeTab = "overview";
          }
        }
        render(mount);
        var legacyMount = document.getElementById("scheduleMount");
        if (legacyMount) legacyMount.classList.add("ads-hidden");
      });
    });

    mount.querySelectorAll("[data-ads-open]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        selectTab(btn.getAttribute("data-ads-open"), true);
      });
    });

    mount.querySelectorAll("[data-ads-print]").forEach(function (btn) {
      btn.addEventListener("click", function () { window.print(); });
    });

    const searchInput = document.getElementById("adsSearchInput");
    if (searchInput) {
      searchInput.addEventListener("input", function (e) {
        const pos = e.target.selectionStart;
        state.searchQuery = e.target.value;
        render(mount);
        const again = document.getElementById("adsSearchInput");
        if (again) {
          again.focus();
          if (typeof pos === "number") again.setSelectionRange(pos, pos);
        }
      });
    }

    const hideToggle = document.getElementById("adsHideModel");
    if (hideToggle) {
      hideToggle.addEventListener("change", function (e) {
        state.hideModelOnly = Boolean(e.target.checked);
        render(mount);
      });
    }

    const exportBtn = document.getElementById("adsExportBtn");
    if (exportBtn) {
      exportBtn.addEventListener("click", exportMergedJson);
    }

    const fileInput = document.getElementById("adsImportInput");
    if (fileInput) {
      fileInput.addEventListener("change", function (e) {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        file.text().then(function (raw) {
          let parsed;
          try {
            parsed = JSON.parse(raw);
          } catch (err) {
            state.importFeedback = { type: "err", text: "تعذّر قراءة ملف JSON: تأكد من صحة التنسيق." };
            render(mount);
            return;
          }
          const src = parsed && parsed.schedules ? parsed.schedules : {};
          let addedCount = 0;
          const warns = [];
          Object.keys(src).forEach(function (k) {
            const item = src[k];
            if (!item || !Array.isArray(item.sessions) || item.sessions.length === 0) return;
            const check = auditScheduleObject(item);
            if (check.warnings.length) {
              warns.push(k + ": " + check.warnings[0]);
            }
            state.importedGrades[k] = Object.assign({}, item, {
              gradeKey: item.gradeKey || k,
              sessionsCount: item.sessions.length
            });
            addedCount++;
          });

          if (addedCount === 0) {
            state.importFeedback = { type: "warn", text: "لم يتم العثور على أي صف يحتوي على لجان داخل مصفوفة sessions." };
          } else if (warns.length) {
            state.importFeedback = {
              type: "warn",
              text: "تم استيراد " + formatGradesAr(addedCount) + " للمعاينة مع تنبيهات تحقق: " + warns.join(" | ")
            };
          } else {
            state.importFeedback = {
              type: "ok",
              text: "تم استيراد " + formatGradesAr(addedCount) + " بنجاح دون أخطاء تقويمية أو زمنية. يمكنك المعاينة من التبويبات أو التصدير الآن."
            };
          }
          render(mount);
        }).catch(function () {
          state.importFeedback = { type: "err", text: "تعذّر فتح الملف المختار." };
          render(mount);
        });
      });
    }
  }

  function selectTab(tabId, updateUrl) {
    const active = getActiveGradeKeys();
    const valid = tabId === "overview" || tabId === "missing" || active.indexOf(tabId) !== -1;
    state.activeTab = valid ? tabId : "overview";
    try { localStorage.setItem(STORAGE_GRADE_KEY, state.activeTab); } catch (e) {}
    if (updateUrl && window.history && window.history.replaceState) {
      try {
        const u = new URL(window.location.href);
        if (state.activeTab === "overview") u.searchParams.delete("grade");
        else u.searchParams.set("grade", state.activeTab);
        window.history.replaceState({}, "", u.toString());
      } catch (e) {}
    }
    const mount = document.getElementById(MOUNT_ID);
    if (mount) render(mount);
  }

  function render(mount) {
    const panelHtml = state.activeTab === "overview"
      ? renderOverviewHtml()
      : state.activeTab === "missing"
        ? renderMissingHtml()
        : renderGradeHtml(state.activeTab);

    const pills = [
      { id: "all", label: "الكل" },
      { id: "ابتدائي", label: "ابتدائي" },
      { id: "إعدادي", label: "إعدادي" },
      { id: "ثانوي", label: "ثانوي" }
    ].map(function (p) {
      return '<button type="button" class="ads-pill" data-ads-filter="' + esc(p.id) + '" aria-pressed="' + (state.stageFilter === p.id ? "true" : "false") + '">' + esc(p.label) + "</button>";
    }).join("");

    mount.innerHTML =
      '<div class="ads-card">' +
        '<div class="ads-stats">' + renderHeaderStatsHtml() + "</div>" +
        '<div class="ads-filters ads-no-print" aria-label="تصفية حسب المرحلة">' + pills + "</div>" +
        '<div class="ads-tabs ads-no-print" role="tablist" aria-label="جداول الصفوف">' + renderTabsHtml() + "</div>" +
        '<div role="tabpanel">' + panelHtml + "</div>" +
      "</div>" +
      renderAuditHtml();

    bindEvents(mount);
  }

  function detectInitialTab() {
    try {
      const urlGrade = new URLSearchParams(window.location.search).get("grade");
      if (urlGrade) return urlGrade;
      const saved = localStorage.getItem(STORAGE_GRADE_KEY);
      if (saved) return saved;
    } catch (e) {}
    return "overview";
  }

  function init() {
    const mount = document.getElementById(MOUNT_ID);
    if (!mount) return;
    mount.innerHTML = '<div class="ads-card"><div class="ads-empty">جارٍ تحميل جداول الامتحانات المدققة...</div></div>';
    fetch(JSON_URL)
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function (json) {
        DATA = json;
        const initial = detectInitialTab();
        const active = getActiveGradeKeys();
        state.activeTab = (initial === "overview" || initial === "missing" || active.indexOf(initial) !== -1) ? initial : "overview";
        render(mount);
      })
      .catch(function () {
        mount.innerHTML = '<div class="ads-card"><div class="ads-alert ads-alert-err">تعذّر تحميل ملف الجداول التفصيلية الآن. تأكد من الاتصال بالإنترنت أو تحديث الصفحة.</div></div>';
        var legacyFallback = document.getElementById("scheduleMount");
        if (legacyFallback) legacyFallback.classList.remove("ads-hidden");
      });

    window.addEventListener("azhar:gradechange", function (e) {
      const gKey = e && e.detail && e.detail.gradeKey;
      if (!DATA || !gKey) return;
      const merged = getMergedSchedules();
      if (getActiveGradeKeys().indexOf(gKey) !== -1) {
        if (state.stageFilter !== "all" && merged[gKey] && merged[gKey].stage !== state.stageFilter) {
          state.stageFilter = "all";
        }
        selectTab(gKey, false);
      } else if (PRIORITY_MISSING_KEYS.indexOf(gKey) !== -1) {
        state.stageFilter = "all";
        selectTab("missing", false);
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
