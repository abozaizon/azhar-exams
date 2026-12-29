(function () {
  "use strict";
  var params;
  try { params = new URLSearchParams(window.location.search); } catch (e) { return; }
  if (params.get("expected") !== "1") return;

  var gradeKey = params.get("grade") || "";
  var mode = params.get("mode") === "exam" ? "exam" : "training";

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }

  function injectStyles() {
    if (document.getElementById("expectedRunnerStyles")) return;
    var st = document.createElement("style");
    st.id = "expectedRunnerStyles";
    st.textContent = [
      ".exp-runner-banner{border:1px solid #d97706;border-right:5px solid #d97706;background:#fffbeb;color:#78350f;border-radius:14px;padding:0.85rem 1rem;margin:0 0 1rem;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0.75rem;line-height:1.65;}",
      "[data-theme='dark'] .exp-runner-banner{background:rgba(217,119,6,0.16);color:#fde68a;border-color:rgba(245,158,11,0.55);}",
      ".exp-runner-banner__meta{display:flex;flex-wrap:wrap;align-items:center;gap:0.45rem;margin-bottom:0.2rem;}",
      ".exp-runner-pill{display:inline-flex;align-items:center;gap:0.25rem;padding:0.2rem 0.65rem;border-radius:999px;font-size:0.78rem;font-weight:800;background:#d97706;color:#fff;}",
      ".exp-runner-pill.alt{background:var(--primary,#0f5132);color:#fff;}",
      ".exp-runner-banner p{margin:0;font-size:0.88rem;}",
      ".exp-runner-banner__back{white-space:nowrap;text-decoration:none;}"
    ].join("\n");
    document.head.appendChild(st);
  }

  function runtimeSpecText(bp) {
    var examId = params.get("exam") || params.get("id") || "";
    var ex = typeof window.AZHAR_FIND_EXAM === "function" ? window.AZHAR_FIND_EXAM(examId) : null;
    var spec = typeof window.getAzharOfficialSpec === "function"
      ? window.getAzharOfficialSpec(ex || { gradeKey: gradeKey })
      : null;
    if (!spec) return "";
    var bank = ex ? (ex.fullQuestions || ex.questions || []).length : 0;
    var count = bank ? Math.min(spec.officialCount, bank) : spec.officialCount;
    var duration = parseInt(params.get("duration") || "", 10) || (ex && ex.durationMin) || spec.durationMin;
    var balance = bp && bp.difficultyBalance ? " | " + bp.difficultyBalance : "";
    if (mode === "exam") {
      return "مواصفة هذا النموذج التدريبي: " + count + " سؤالاً | " + duration + " دقيقة | درجة لكل سؤال" + balance + ".";
    }
    return "وضع التدريب يعرض بنك المادة كاملاً" + (bank ? " (" + bank + " سؤالاً)" : "") +
      ". نموذج الامتحان بمؤقت: " + count + " سؤالاً | " + duration + " دقيقة" + balance + ".";
  }

  function mountBanner() {
    injectStyles();
    if (document.getElementById("expectedRunnerBanner")) return;
    var mount = document.getElementById("quizMount");
    if (!mount || !mount.parentElement) return;

    try {
      if (document.title && document.title.indexOf("امتحان متوقع") === -1) {
        document.title = "امتحان متوقع | " + document.title;
      }
    } catch (e) {}

    var backHref = "../predicted-exams.html" + (gradeKey ? "?grade=" + encodeURIComponent(gradeKey) : "");
    var isLowerPrim = gradeKey === "prim1" || gradeKey === "prim2";

    var box = document.createElement("aside");
    box.id = "expectedRunnerBanner";
    box.className = "exp-runner-banner no-print";
    box.setAttribute("role", "status");
    box.innerHTML =
      '<div style="flex:1;min-width:220px;">' +
        '<div class="exp-runner-banner__meta">' +
          '<span class="exp-runner-pill">امتحان متوقع 2026/2027</span>' +
          '<span class="exp-runner-pill alt">' + (mode === "exam" ? "وضع الامتحان الرسمي بمؤقت" : "تدريب") + '</span>' +
          '<span id="expRunnerStatus" class="exp-runner-pill" style="display:none;"></span>' +
        '</div>' +
        '<p id="expRunnerNote">' +
          (isLowerPrim
            ? "الصفان الأول والثاني الابتدائي: تقييم داخل المعهد. هذا النموذج تدريب اختياري لولي الأمر والمعلم."
            : "نموذج تدريب يحاكي مواصفات المعاهد الأزهرية 2026/2027، وليس اختباراً رسمياً.") +
        '</p>' +
      '</div>' +
      '<a class="btn btn-outline btn-sm exp-runner-banner__back" href="' + esc(backHref) + '">العودة للامتحانات المتوقعة</a>';

    mount.parentElement.insertBefore(box, mount);

    fetch("../database/expected-exams-2027.json")
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !Array.isArray(d.grades) || !gradeKey) return;
        var g = d.grades.find(function (x) { return x && x.key === gradeKey; });
        if (!g) return;
        var stEl = document.getElementById("expRunnerStatus");
        if (stEl && g.statusBadge) {
          stEl.textContent = g.statusBadge;
          stEl.style.display = "inline-flex";
        }
        var noteEl = document.getElementById("expRunnerNote");
        if (noteEl && g.blueprint) {
          return Promise.resolve(window.AZHAR_DB_READY).then(function () {
            var text = runtimeSpecText(g.blueprint);
            if (text) noteEl.textContent = text;
          });
        }
      })
      .catch(function () {});
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountBanner);
  } else {
    mountBanner();
  }
})();
