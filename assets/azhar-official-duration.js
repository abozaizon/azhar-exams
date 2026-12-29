/* Official first-term 2026/2027 answer times, in minutes.
   Source tables: database/azhar-schedules-2027.json, cross-checked against
   published قطاع المعاهد الأزهرية timetables. Grades without a published
   duration keep the previous platform value. */
(function () {
  if (typeof window.azharOfficialDurationMin === "function") return;

  function subjectText(subject) {
    return String(subject || "");
  }

  function isQuran(s) {
    return /قرآن|القران/.test(s);
  }

  function isPrimaryArabic(s) {
    return /اللغة العربية|لغة عربية/.test(s) && !/أجنب|إنجل|english|فرنس/i.test(s);
  }

  function isAdvanced(s) {
    return /مستوى رفيع|المستوى الرفيع|advanced/i.test(s);
  }

  function isMath(s) {
    return /رياض|math/i.test(s);
  }

  function isSecondForeign(s) {
    return /أجنبية الثانية|اللغة الأجنبية الثانية|french|فرنس/i.test(s);
  }

  function isFirstForeign(s) {
    if (isSecondForeign(s) || isAdvanced(s)) return false;
    return /أجنبية|اللغة الأجنبية|إنجل|english/i.test(s);
  }

  window.azharOfficialDurationMin = function (gradeKey, subject, fallback) {
    var g = String(gradeKey || "");
    var s = subjectText(subject);
    var fb = fallback;
    if (!s) return fb;

    if (g === "prim3") {
      if (isQuran(s) || isPrimaryArabic(s)) return 120;
      return 90;
    }
    if (g === "prim4" || g === "prim5" || g === "prim6") {
      if (isQuran(s)) return 120;
      if (isPrimaryArabic(s)) return 150;
      return 90;
    }
    if (g === "prep1" || g === "prep2" || g === "prep3") {
      if (isAdvanced(s)) return 90;
      if (isMath(s) || isFirstForeign(s)) return 120;
      return 90;
    }
    if (g === "sec1") {
      if (isSecondForeign(s)) return fb;
      if (isAdvanced(s) || isFirstForeign(s)) return 120;
      if (/أدب وفنون|الأدب وفنون الكتابة/.test(s)) return 120;
      if (/العلوم المتكاملة|علوم متكاملة|integrated sciences/i.test(s)) return 120;
      return 90;
    }
    if (g === "sec2_sci") {
      if (isAdvanced(s) || isFirstForeign(s)) return 120;
      if (/بحتة|تطبيقات الرياضيات|pure math|applied math/i.test(s) || isMath(s)) return 120;
      return 90;
    }
    if (g === "sec2_art") {
      if (isAdvanced(s)) return 120;
      if (isSecondForeign(s)) return 90;
      if (isFirstForeign(s)) return 120;
      return 90;
    }
    return fb;
  };
})();
