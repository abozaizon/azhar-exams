/* === AZHAR_CERTIFICATE_UPGRADE_V33 === */
(function () {
  if (window.__AZHAR_CERT_UPGRADE_V33__) return;
  window.__AZHAR_CERT_UPGRADE_V33__ = true;

  if (document.body.getAttribute("data-page") !== "runner") return;

  const STORE_LAST = "azhar_last_certificate_v1";
  const STORE_NAME = "azhar_cert_student_name";
  const isSub = window.location.pathname.replace(/\\/g, "/").includes("/exams/");
  const BASE = window.__AZHAR_BASE || (isSub ? "../" : "./");

  function toWestern(s) {
    return String(s || "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getAppreciation(pct) {
    if (pct >= 90) return { title: "شهادة اجتياز وتقدير", label: "ممتاز" };
    if (pct >= 80) return { title: "شهادة اجتياز وتقدير", label: "جيد جداً" };
    if (pct >= 65) return { title: "شهادة اجتياز وتقدير", label: "جيد" };
    if (pct >= 50) return { title: "شهادة اجتياز وتقدير", label: "مقبول" };
    return { title: "إفادة إتمام تدريب", label: "يحتاج مراجعة" };
  }

  function buildCertUrl(data) {
    const qs = new URLSearchParams();
    if (data.name) qs.set("name", data.name);
    qs.set("exam", data.exam);
    if (data.grade) qs.set("grade", data.grade);
    qs.set("mode", data.mode);
    qs.set("score", String(data.score));
    qs.set("total", String(data.total));
    qs.set("date", data.date);
    qs.set("ret", data.ret);
    return BASE + "certificate.html?" + qs.toString();
  }

  function cleanupPrintClasses() {
    document.body.classList.remove("print-cert-only", "print-exam-only");
    const portal = document.getElementById("azharCertPrintPortal");
    if (portal) portal.innerHTML = "";
  }

  window.addEventListener("afterprint", cleanupPrintClasses);

  function printCertOnly(cardNode) {
    let portal = document.getElementById("azharCertPrintPortal");
    if (!portal) {
      portal = document.createElement("div");
      portal.id = "azharCertPrintPortal";
      document.body.appendChild(portal);
    }
    portal.innerHTML = "";
    portal.appendChild(cardNode.cloneNode(true));
    document.body.classList.remove("print-exam-only");
    document.body.classList.add("print-cert-only");
    window.print();
    if (window.__azPrintFn) window.removeEventListener("afterprint", window.__azPrintFn); window.__azPrintFn = () => { clearTimeout(window.__azPrintT); cleanupPrintClasses(); }; window.addEventListener("afterprint", window.__azPrintFn, { once: true }); clearTimeout(window.__azPrintT); window.__azPrintT = setTimeout(window.__azPrintFn, 30000);
  }

  function printExamOnly() {
    document.body.classList.remove("print-cert-only");
    document.body.classList.add("print-exam-only");
    window.print();
    if (window.__azPrintFn) window.removeEventListener("afterprint", window.__azPrintFn); window.__azPrintFn = () => { clearTimeout(window.__azPrintT); cleanupPrintClasses(); }; window.addEventListener("afterprint", window.__azPrintFn, { once: true }); clearTimeout(window.__azPrintT); window.__azPrintT = setTimeout(window.__azPrintFn, 30000);
  }

  function parseCertData(box) {
    const rawTxt = toWestern(box.innerText || box.textContent || "");
    const scoreMatch = rawTxt.match(/(\d+)\s*\/\s*(\d+)/);
    const attrScore = parseInt(box.getAttribute("data-score"), 10);
    const attrTotal = parseInt(box.getAttribute("data-total"), 10);
    const hasAttrs = Number.isFinite(attrScore) && Number.isFinite(attrTotal);
    const score = hasAttrs ? attrScore : (scoreMatch ? parseInt(scoreMatch[1], 10) : 0);
    const total = hasAttrs ? attrTotal : (scoreMatch ? parseInt(scoreMatch[2], 10) : 0);

    const dateMatch = rawTxt.match(/(\d{1,2}\/\d{1,2}\/\d{4})/);
    const date = dateMatch ? dateMatch[1] : new Date().toLocaleDateString("en-GB");

    const mount = document.getElementById("quizMount") || document;
    const h1 = mount.querySelector("h1");
    const exam = (h1 ? h1.textContent : "").trim() || "اختبار إلكتروني — بوابة الأزهر";

    const gradeBadge = mount.querySelector(".badge-grade");
    const grade = gradeBadge ? gradeBadge.textContent.trim() : "";

    const modeBadge = mount.querySelector(".badge-track");
    const mode = modeBadge && modeBadge.textContent.includes("تدريب")
      ? "التدريب التفاعلي"
      : "الاختبار الإلكتروني";

    let origInput =
      box.querySelector("#certStudentName, input[type='text'], input:not([type])") ||
      (box.previousElementSibling && box.previousElementSibling.querySelector
        ? box.previousElementSibling.querySelector("#certStudentName, input[type='text'], input:not([type])")
        : null);

    let savedName = "";
    try { savedName = localStorage.getItem(STORE_NAME) || ""; } catch (e) {}

    const name = ((origInput && origInput.value) || savedName || "").trim();
    const ret = isSub
      ? "exams/runner.html" + window.location.search
      : "./exams.html";

    return { data: { name, exam, grade, mode, score, total, date, ret }, origInput };
  }

  function ensureExamPrintButton() {
    const mount = document.getElementById("quizMount");
    if (!mount || document.getElementById("azharPrintExamOnlyBtn")) return;
    const actionArea = mount.querySelector(".no-print");
    if (!actionArea) return;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = "azharPrintExamOnlyBtn";
    btn.className = "btn btn-outline btn-sm no-print";
    btn.textContent = "🖨️ طباعة الأسئلة فقط";
    btn.addEventListener("click", printExamOnly);
    actionArea.appendChild(btn);
  }

  function enhanceCertBox(box) {
    if (!box || box.dataset.azharCertUpgraded === "1") return;
    box.dataset.azharCertUpgraded = "1";

    const { data, origInput } = parseCertData(box);
    const pct = data.total > 0 ? Math.round((data.score / data.total) * 100) : 0;
    const app = getAppreciation(pct);

    try { localStorage.setItem(STORE_LAST, JSON.stringify(data)); } catch (e) {}

    // إخفاء العناصر القديمة المكررة داخل certificate-box دون تدمير الحقل الأصلي
    Array.from(box.children).forEach((ch) => {
      if (!ch.classList.contains("azhar-cert-v33")) {
        ch.classList.add("azhar-legacy-cert-hidden", "no-print");
      }
    });

    if (origInput && !box.contains(origInput)) {
      const wrap = origInput.closest("div, label, p") || origInput;
      wrap.classList.add("azhar-legacy-cert-hidden", "no-print");
    }

    const wrapper = document.createElement("div");
    wrapper.className = "azhar-cert-v33";
    wrapper.innerHTML = `
      <div class="azhar-cert-toolbar no-print">
        <div class="azhar-cert-field">
          <label for="azharCertNameInput">اسم الطالب / الطالبة في الشهادة:</label>
          <input type="text" id="azharCertNameInput" value="${esc(data.name)}" placeholder="اكتب الاسم الكامل هنا..." autocomplete="name" />
        </div>
        <div class="azhar-cert-actions">
          <a class="btn btn-primary btn-sm" id="azharOpenCertBtn" href="${esc(buildCertUrl(data))}">🎓 فتح الشهادة المنفصلة / PDF (صفحة واحدة)</a>
          <button type="button" class="btn btn-gold btn-sm" id="azharQuickPrintCertBtn">🖨️ طباعة الشهادة فقط</button>
          <button type="button" class="btn btn-outline btn-sm" id="azharQuickPrintExamBtn">📄 طباعة الأسئلة فقط</button>
        </div>
      </div>

      <div class="azhar-cert-card" id="azharCertCardPreview">
        <div class="azhar-cert-kicker">الأزهر الشريف • بوابة الاختبارات التفاعلية</div>
        <h2 class="azhar-cert-heading">${esc(app.title)}</h2>
        <p class="azhar-cert-sub">تشهد البوابة بأن:</p>
        <div class="azhar-cert-student" id="azharCertStudentLive">${esc(data.name || "طالب / طالبة الأزهر الشريف")}</div>
        <p class="azhar-cert-exam">قد أتمَّ ${esc(data.mode)} في: <strong>${esc(data.exam)}</strong></p>
        <div class="azhar-cert-metrics">
          <div class="azhar-cert-metric">
            <span>النتيجة</span>
            <strong><bdi dir="ltr">${data.score} / ${data.total}</bdi></strong>
          </div>
          <div class="azhar-cert-metric">
            <span>النسبة</span>
            <strong><bdi dir="ltr">${pct}%</bdi></strong>
          </div>
          <div class="azhar-cert-metric accent">
            <span>التقدير</span>
            <strong>${esc(app.label)}</strong>
          </div>
        </div>
        <div class="azhar-cert-date">تاريخ الإصدار: <bdi dir="ltr">${esc(data.date)}</bdi></div>
      </div>
    `;

    box.appendChild(wrapper);

    const nameIn = wrapper.querySelector("#azharCertNameInput");
    const liveName = wrapper.querySelector("#azharCertStudentLive");
    const openLink = wrapper.querySelector("#azharOpenCertBtn");
    const quickCertBtn = wrapper.querySelector("#azharQuickPrintCertBtn");
    const quickExamBtn = wrapper.querySelector("#azharQuickPrintExamBtn");
    const cardPreview = wrapper.querySelector("#azharCertCardPreview");

    nameIn.addEventListener("input", () => {
      data.name = nameIn.value.trim();
      liveName.textContent = data.name || "طالب / طالبة الأزهر الشريف";
      openLink.setAttribute("href", buildCertUrl(data));
      if (origInput) origInput.value = data.name;
      try {
        localStorage.setItem(STORE_LAST, JSON.stringify(data));
        if (data.name) localStorage.setItem(STORE_NAME, data.name);
      } catch (e) {}
    });

    quickCertBtn.addEventListener("click", () => printCertOnly(cardPreview));
    quickExamBtn.addEventListener("click", printExamOnly);
  }

  function scan() {
    ensureExamPrintButton();
    document.querySelectorAll(".certificate-box").forEach(enhanceCertBox);
  }

  function start() {
    scan();
    const mount = document.getElementById("quizMount") || document.body;
    const obs = new MutationObserver(() => {
      scan();
    });
    obs.observe(mount, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
