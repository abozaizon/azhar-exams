(function () {
  const STORAGE_KEY = "azhar_platform_suggestions_v3";
  const URL_STORAGE_KEY = "azhar_apps_script_url_v1";
  const DEFAULT_APPS_SCRIPT_URL = window.AZHAR_APPS_SCRIPT_URL || "https://script.google.com/macros/s/AKfycbznzuNsliAjgYpBVna9eZRkbj-Z6vJbA_2J3O8t7pMM_sJf5fk74p1LsEaAhjXzfvOx-g/exec";

  // المقترحات المعتمدة افتراضياً من جدول «مقترحات بوابة الأزهر» (A: التاريخ | B: المرحلة الدراسية | C: نص المقترح | D: الحالة)
  const SHEETS_APPROVED_SEED = [
    {
      id: "sug_sheet_approved_2026_12_14",
      date: "2026-12-14",
      grade: "الثاني الثانوي علمي",
      text: "توسيع بنك أسئلة التاريخ للصف الثاني الثانوي علمي حسب تحديث 2026",
      status: "معتمد"
    }
  ];

  function getScriptUrl() {
    try {
      const saved = localStorage.getItem(URL_STORAGE_KEY);
      if (saved && saved.startsWith("https://script.google.com/")) return saved.trim();
    } catch (e) {}
    return DEFAULT_APPS_SCRIPT_URL;
  }

  function esc(str) {
    if (typeof window.escapeText === "function") return window.escapeText(str);
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function loadAllLocal() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw !== null) {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : SHEETS_APPROVED_SEED.slice();
      }
      saveAllLocal(SHEETS_APPROVED_SEED);
      return SHEETS_APPROVED_SEED.slice();
    } catch (e) {
      return SHEETS_APPROVED_SEED.slice();
    }
  }

  function saveAllLocal(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (e) {}
  }

  window.suggestMarkup = function () {
    return `
      <div class="card" id="suggest">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.75rem;">
          <div>
            <h2 class="section-title" style="margin:0;">💡 صندوق المقترحات وتطوير البوابة</h2>
            <p style="color:var(--text-muted); font-size:0.9rem; margin-top:0.2rem;">
              متزامن مباشرة مع جدول «مقترحات بوابة الأزهر» (التاريخ • المرحلة الدراسية • نص المقترح • الحالة) — تُعرض المقترحات المعتمدة فقط.
            </p>
            <p style="font-size:0.9rem; margin-top:0.35rem;">
              صفحة المنصة على فيسبوك: <a href="https://www.facebook.com/profile.php?id=61598346896922" target="_blank" rel="noopener noreferrer">منصة الاختبارات التفاعلية للأزهر</a>
            </p>
          </div>
          <span class="badge">المعتمد المعروض: <strong id="suggestionsCount">1</strong></span>
        </div>

        <form id="portalSuggestionForm" style="display:grid; gap:0.75rem; margin-bottom:1.25rem;">
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:0.75rem;">
            <div>
              <label for="sugGrade" style="display:block; font-weight:700; margin-bottom:0.25rem;">المرحلة الدراسية *</label>
              <select id="sugGrade" required>
                <option value="الابتدائية">الابتدائية (الصفوف 1–6)</option>
                <option value="الأول الابتدائي">الأول الابتدائي</option>
                <option value="الثاني الابتدائي">الثاني الابتدائي</option>
                <option value="الثالث الابتدائي">الثالث الابتدائي</option>
                <option value="الرابع الابتدائي">الرابع الابتدائي</option>
                <option value="الخامس الابتدائي">الخامس الابتدائي</option>
                <option value="السادس الابتدائي">السادس الابتدائي</option>
                <option value="الأول الإعدادي">الأول الإعدادي</option>
                <option value="الثاني الإعدادي">الثاني الإعدادي</option>
                <option value="الثالث الإعدادي">الثالث الإعدادي</option>
                <option value="المرحلة الثانوية">المرحلة الثانوية</option>
                <option value="الأول الثانوي">الأول الثانوي (بكالوريا / عام)</option>
                <option value="الثاني الثانوي علمي" selected>الثاني الثانوي علمي</option>
                <option value="الثاني الثانوي أدبي">الثاني الثانوي أدبي</option>
                <option value="الثالث الثانوي علمي">الثالث الثانوي علمي</option>
                <option value="الثالث الثانوي أدبي">الثالث الثانوي أدبي</option>
                <option value="اللغات والمستوى الرفيع">اللغات والمستوى الرفيع</option>
              </select>
            </div>
            <div>
              <label for="sugSubject" style="display:block; font-weight:700; margin-bottom:0.25rem;">المادة الدراسية (اختياري)</label>
              <input type="text" id="sugSubject" placeholder="مثال: القرآن، التاريخ، الفقه، النحو..." maxlength="80" />
            </div>
          </div>
          <div>
            <label for="sugText" style="display:block; font-weight:700; margin-bottom:0.25rem;">نص المقترح *</label>
            <textarea id="sugText" rows="3" required maxlength="500" placeholder="اكتب مقترحك بوضوح لإضافته إلى جدول المراجعة..."></textarea>
          </div>
          <div style="display:flex; align-items:center; gap:0.65rem; flex-wrap:wrap;">
            <button type="submit" id="sugSubmitBtn" class="btn btn-primary btn-sm">إرسال المقترح للمراجعة</button>
            <button type="button" class="btn btn-outline btn-sm" id="restoreApprovedBtn">تحديث من الجدول</button>
            <span id="sugFeedback" style="font-weight:700; color:var(--primary); font-size:0.9rem;"></span>
          </div>
        </form>

        <div>
          <h3 style="font-size:1.05rem; font-weight:800; margin-bottom:0.65rem; color:var(--primary);">✅ المقترحات المعتمدة</h3>
          <div id="approvedSuggestionsList" style="display:grid; gap:0.65rem;"></div>
        </div>
      </div>
    `;
  };

  window.initSuggestions = function () {
    const listEl = document.getElementById("approvedSuggestionsList");
    const countEl = document.getElementById("suggestionsCount");
    const form = document.getElementById("portalSuggestionForm");
    const submitBtn = document.getElementById("sugSubmitBtn");
    const restoreBtn = document.getElementById("restoreApprovedBtn");
    const feedback = document.getElementById("sugFeedback");

    function renderApproved() {
      const all = loadAllLocal();
      const approved = all.filter((item) => item && String(item.status).trim() === "معتمد");
      if (countEl) countEl.textContent = approved.length.toLocaleString("en-US");
      if (!listEl) return;

      if (!approved.length) {
        listEl.innerHTML = `<p style="color:var(--text-muted);">لا توجد مقترحات معتمدة معروضة حالياً.</p>`;
        return;
      }

      listEl.innerHTML = approved.map((item) => `
        <div style="padding:0.85rem 1rem; border:1px solid var(--border); border-radius:10px; background:var(--bg-soft);">
          <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:0.4rem; margin-bottom:0.3rem;">
            <strong>${esc(item.grade)}</strong>
            <span class="badge">${esc(item.status)} • ${esc(item.date || "")}</span>
          </div>
          <p style="margin:0;">${esc(item.text)}</p>
        </div>
      `).join("");
    }

    async function syncFromSheet() {
      const scriptUrl = getScriptUrl();
      if (!scriptUrl) {
        renderApproved();
        return;
      }
      try {
        const res = await fetch(scriptUrl + (scriptUrl.includes("?") ? "&" : "?") + "action=getAll&t=" + Date.now(), { method: "GET" });
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data.suggestions)) {
          const normalized = data.suggestions.map((row, idx) => ({
            id: "sheet_row_" + idx,
            date: row["التاريخ"] || row.date || "",
            grade: row["المرحلة الدراسية"] || row.grade || "",
            text: row["نص المقترح"] || row.text || "",
            status: row["الحالة"] || row.status || "قيد المراجعة"
          }));
          saveAllLocal(normalized);
          renderApproved();
        }
      } catch (e) {
        renderApproved();
      }
    }

    renderApproved();
    syncFromSheet();

    if (restoreBtn) {
      restoreBtn.addEventListener("click", async () => {
        if (feedback) feedback.textContent = "جاري المزامنة مع جدول «مقترحات بوابة الأزهر»...";
        await syncFromSheet();
        if (feedback) feedback.textContent = "تمت مزامنة المقترحات المعتمدة.";
      });
    }

    if (form) {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const grade = (document.getElementById("sugGrade")?.value || "").trim();
        const subject = (document.getElementById("sugSubject")?.value || "").trim();
        const rawText = (document.getElementById("sugText")?.value || "").trim();
        if (!rawText) return;

        const text = subject ? `[${subject}] ${rawText}` : rawText;
        const dateStr = new Date().toISOString().slice(0, 10);
        const status = "قيد المراجعة";

        const pendingId = "sug_pending_" + Date.now();
        const current = loadAllLocal();
        current.unshift({
          id: pendingId,
          date: dateStr,
          grade,
          text,
          status
        });
        saveAllLocal(current);

        let shouldReset = true;
        const scriptUrl = getScriptUrl();
        if (scriptUrl) {
          if (submitBtn) submitBtn.disabled = true;
          if (feedback) feedback.textContent = "جارٍ حفظ المقترح...";
          try {
            const res = await fetch(scriptUrl, {
              method: "POST",
              headers: { "Content-Type": "text/plain;charset=utf-8" },
              body: JSON.stringify({
                action: "addSuggestion",
                "التاريخ": dateStr,
                "المرحلة الدراسية": grade,
                "نص المقترح": text,
                date: dateStr,
                grade: grade,
                text: text
              })
            });
            if (!res.ok) throw new Error("HTTP " + res.status);
            const data = await res.json();
            if (!data || data.ok !== true) {
              const reason = data && data.error === "busy"
                ? "الخادم مشغول حالياً، حاول بعد لحظات."
                : "رفض الخادم الطلب (" + String((data && data.error) || "unknown") + ").";
              saveAllLocal(loadAllLocal().filter((item) => item && item.id !== pendingId));
              shouldReset = false;
              if (feedback) feedback.textContent = "تعذر الحفظ في Google Sheets: " + reason;
            } else if (feedback) {
              feedback.textContent = "تم حفظ مقترحك وتأكيده في جدول «مقترحات بوابة الأزهر» بحالة (" + String(data.status || status) + ").";
            }
          } catch (err) {
            shouldReset = false;
            if (feedback) {
              feedback.textContent = "تم حفظ المقترح على جهازك، ولم نتمكن من إرساله الآن. حاول مرة أخرى عند تحسن الاتصال.";
            }
          } finally {
            if (submitBtn) submitBtn.disabled = false;
          }
        }

        if (shouldReset) form.reset();
        renderApproved();
      });
    }
  };
})();
