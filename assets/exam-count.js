/* exam-count.js — عدد أسئلة المادة من قاعدة البيانات (يحلّ محل "0 سؤال" في البطاقات) */
(function () {
  "use strict";
  var cache = null;
  function build() {
    var db = window.AZHAR_RELATIONAL_DB;
    if (!db || !Array.isArray(db.subjects) || !Array.isArray(db.questions)) return null;
    var subjId = {};
    db.subjects.forEach(function (s) {
      subjId[(s.gradeKey || "") + "|" + (s["اسم_المادة"] || "")] = s.id;
    });
    var perSubject = {};
    db.questions.forEach(function (q) {
      var id = q["المادة_id"];
      perSubject[id] = (perSubject[id] || 0) + 1;
    });
    var out = {};
    Object.keys(subjId).forEach(function (k) { out[k] = perSubject[subjId[k]] || 0; });
    return out;
  }
  window.relQCount = function (ex) {
    if (!cache) cache = build();
    if (!cache || !ex) return 0;
    return cache[(ex.gradeKey || "") + "|" + (ex.subject || "")] || 0;
  };
})();
