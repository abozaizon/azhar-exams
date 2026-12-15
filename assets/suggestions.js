(function () {
  const SHEET_ENDPOINT = "https://script.google.com/macros/s/AKfycbznzuNsliAjgYpBVna9eZRkbj-Z6vJbA_2J3O8t7pMM_sJf5fk74p1LsEaAhjXzfvOx-g/exec";
  const STORAGE_KEY = "azhar_platform_suggestions_v2";

  const SHEETS_APPROVED_SEED = [
    {
      id: "sug_sheet_approved_2026_12_14",
      name: "",
      grade: "الثاني الثانوي علمي",
      subject: "التاريخ",
      text: "توسيع بنك أسئلة التاريخ للصف الثاني الثانوي علمي حسب تحديث 2026",
      status: "معتمد",
      date: "2026-12-14"
    }
  ];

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
              متزامن مع سجل «مقترحات بوابة الأزهر» — تُعرض المقترحات المعتمدة فقط في القائمة العامة.
            </p>
          </div>
          <span class="badge">المعتمد المعروض: <strong id="suggestionsCount">1</strong></span>
        </div>

        <form id="portalSuggestionForm" style="display:grid; gap:0.75rem; margin-bottom:1.25rem;">
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:0.75rem;">
            <div>
              <label for="sugName" style="display:block; font-weight:700; margin-bottom:0.25rem;">الاسم (اختياري)</label>
              <input type="text" id="sugName" placeholder="مثال: طالب بالثاني الثانوي علمي" maxlength="80" />
            </div>
            <div>
              <label for="sugGrade" style="display:block; font-weight:700; margin-bottom:0.25rem;">المرحلة / الصف الدراسي</label>
              <select id="sugGrade">
                <option value="الأول الإعدادي">الأول الإعدادي</option>
                <option value="الثاني الإعدادي">الثاني الإعدادي</option>
                <option value="الثالث الإعدادي">الثالث الإعدادي</option>
                <option value="الأول الثانوي">الأول الثانوي</option>
                <option value="الثاني الثانوي علمي" selected>الثاني الثانوي علمي</option>
                <option value="الثاني الثانوي أدبي">الثاني الثانوي أدبي</option>
                <option value="الثالث الثانوي علمي">الثالث الثانوي علمي</option>
                <option value="الثالث الثانوي أدبي">الثالث الثانوي أدبي</option>
                <option value="اللغات والمستوى الرفيع">اللغات والمستوى الرفيع</option>
              </select>
            </div>
            <div>
              <label for="sugSubject" style="display:block; font-weight:700; margin-bottom:0.25rem;">المادة الدراسية</label>
              <input type="text" id="sugSubject" placeholder="مثال: التاريخ، الفقه، النحو..." maxlength="80" />
            </div>
          </div>
          <div>
            <label for="sugText" style="display:block; font-weight:700; margin-bottom:0.25rem;">نص المقترح *</label>
            <textarea id="sugText" rows="3" required maxlength="500" placeholder="اكتب مقترحك بوضوح لإضافته للمراجعة..."></textarea>
          </div>
          <div style="display:flex; align-items:center; gap:0.65rem; flex-wrap:wrap;">
            <button type="submit" class="btn btn-primary btn-sm">إرسال المقترح للمراجعة</button>
            <button type="button" class="btn btn-outline btn-sm" id="restoreApprovedBtn">تحديث المقترحات المعتمدة</button>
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
    const restoreBtn = document.getElementById("restoreApprovedBtn");
    const feedback = document.getElementById("sugFeedback");

    function renderApproved() {
      const all = loadAllLocal();
      const approved = all.filter((item) => item && item.status === "معتمد");
      if (countEl) countEl.textContent = String(approved.length);
      if (!listEl) return;

      if (!approved.length) {
        listEl.innerHTML = `<p style="color:var(--text-muted);">لا توجد مقترحات معتمدة معروضة حالياً.</p>`;
        return;
      }

      listEl.innerHTML = approved.map((item) => `
        <div style="padding:0.85rem 1rem; border:1px solid var(--border); border-radius:10px; background:var(--bg-soft);">
          <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:0.4rem; margin-bottom:0.3rem;">
            <strong>${esc(item.grade)}${item.subject ? " — " + esc(item.subject) : ""}</strong>
            <span class="badge">${esc(item.status)} • ${esc(item.date || "")}</span>
          </div>
          <p style="margin:0;">${item.name ? "<strong>" + esc(item.name) + ":</strong> " : ""}${esc(item.text)}</p>
        </div>
      `).join("");
    }

    function syncRemoteSuggestions() {
      if (!navigator.onLine) return;
      fetch(`${SHEET_ENDPOINT}?action=getSuggestions&t=${Date.now()}`)
        .then((res) => res.ok ? res.json() : null)
        .then((data) => {
          const rows = Array.isArray(data) ? data : (data && Array.isArray(data.suggestions) ? data.suggestions : null);
          if (!rows) return;
          const approvedRemote = rows
            .filter((r) => r && String(r.status || "").trim() === "معتمد" && (r.text || r.suggestion))
            .map((r, i) => ({
              id: r.id || "sug_remote_" + i,
              name: r.name || "",
              grade: r.grade || "عام",
              subject: r.subject || "",
              text: r.text || r.suggestion || "",
              status: "معتمد",
              date: r.date || ""
            }));
          if (approvedRemote.length) {
            saveAllLocal(approvedRemote);
            renderApproved();
          }
        })
        .catch(() => {});
    }

    renderApproved();
    syncRemoteSuggestions();

    if (restoreBtn) {
      restoreBtn.addEventListener("click", () => {
        saveAllLocal(SHEETS_APPROVED_SEED.slice());
        renderApproved();
        syncRemoteSuggestions();
        if (feedback) feedback.textContent = "تمت مزامنة المقترحات المعتمدة من الجدول.";
      });
    }

    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const name = (document.getElementById("sugName")?.value || "").trim();
        const grade = (document.getElementById("sugGrade")?.value || "").trim();
        const subject = (document.getElementById("sugSubject")?.value || "").trim();
        const text = (document.getElementById("sugText")?.value || "").trim();
        if (!text) return;

        const payload = {
          id: "sug_pending_" + Date.now(),
          name,
          grade,
          subject,
          text,
          status: "قيد المراجعة",
          date: new Date().toISOString().slice(0, 10)
        };

        const current = loadAllLocal();
        current.unshift(payload);
        saveAllLocal(current);

        if (navigator.onLine) {
          fetch(SHEET_ENDPOINT, {
            method: "POST",
            mode: "no-cors",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
          }).catch(() => {});
        }

        form.reset();
        if (feedback) {
          feedback.textContent = "تم استلام مقترحك وحفظه بحالة (قيد المراجعة) ولن يُعرض للعامة إلا بعد اعتماده.";
        }
        renderApproved();
      });
    }
  };
})();
