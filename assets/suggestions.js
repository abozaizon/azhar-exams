// قسم المقترحات: يعرض المقترحات المعتمدة ويرسل مقترحات جديدة للمراجعة عبر خدمة Google Apps Script
const SUG_URL = "https://script.google.com/macros/s/AKfycbznzuNsliAjgYpBVna9eZRkbj-Z6vJbA_2J3O8t7pMM_sJf5fk74p1LsEaAhjXzfvOx-g/exec";
const SUG_KEY = "azhar_v6_suggestions";
let sugRemote = [];
let sugLocal = Object.assign({ voted: [], lastSent: 0 }, JSON.parse(localStorage.getItem(SUG_KEY) || "{}"));

function sugEsc(s) {
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function isCleanSuggestion(text) {
  if (!text || text.length < 5 || text.length > 250) return false;
  if (/<[^>]*>/.test(text)) return false;
  if (/(https?:\/\/|www\.|bit\.ly|t\.me|wa\.me)/i.test(text)) return false;
  const blocked = /(كسم|شرموط|عرص|متناك|خول|قحب|زبي|نيك|fuck|shit|porn|sex|casino|bet365)/i;
  return !blocked.test(text);
}
function sugAll() {
  const remote = sugRemote.map((s) => ({ ...s, id: String(s.id || s.title) }));
  return [...remote, ...((EXTRA_DATA && EXTRA_DATA.initialSuggestions) || []).map((s) => ({ ...s, id: String(s.id) }))];
}

function suggestMarkup() {
  const opts = ((EXTRA_DATA && EXTRA_DATA.grades) || []).map((g) => `<option value="${sugEsc(g.short)}">${sugEsc(g.short)}</option>`).join("");
  return `
    <section class="card" style="margin-bottom:1rem;">
      <h2 style="font-size:1.15rem; font-weight:800; color:var(--primary);">💡 قسم المقترحات</h2>
      <p style="color:var(--text-muted); font-size:0.92rem;">اقترح موضوعًا أو مادة تريد أن تُضاف إلى البوابة. تُراجع المقترحات قبل نشرها، ولا يظهر مقترحك في القائمة إلا بعد الموافقة عليه.</p>
      <form id="sugForm" class="sug-form">
        <label for="sugTitleInput">نص المقترح (من 5 إلى 250 حرفًا):</label>
        <textarea id="sugTitleInput" class="form-control" rows="3" maxlength="250"></textarea>
        <label for="sugGradeInput">الصف المقصود:</label>
        <select id="sugGradeInput" class="form-control">${opts}</select>
        <button type="submit" class="btn btn-primary">إرسال المقترح للمراجعة</button>
        <div id="sugNotice" style="font-size:0.92rem;"></div>
      </form>
    </section>
    <section class="card">
      <h2 style="font-size:1.15rem; font-weight:800; color:var(--primary);">المقترحات المعتمدة</h2>
      <div id="sugList"></div>
    </section>`;
}

function renderSugList() {
  const el = document.getElementById("sugList");
  if (!el) return;
  const list = sugAll();
  el.innerHTML = list.length ? list.map((s) => {
    const voted = sugLocal.voted.includes(s.id);
    const votes = Number(s.votes || 1) + (voted ? 1 : 0);
    return `<div class="vote-item">
      <div>
        <span class="badge badge-grade">${sugEsc(s.grade)}</span>
        ${s.status ? `<span class="badge badge-warn">${sugEsc(s.status)}</span>` : ""}
        <h4 style="margin:6px 0 0;">${sugEsc(s.title)}</h4>
      </div>
      <button type="button" class="btn btn-sm ${voted ? "btn-primary" : "btn-outline"}" data-vote="${sugEsc(s.id)}">👍 ${votes}</button>
    </div>`;
  }).join("") : "<p>لا توجد مقترحات بعد.</p>";
  el.querySelectorAll("[data-vote]").forEach((b) => b.addEventListener("click", () => toggleVote(b.getAttribute("data-vote"))));
}

function toggleVote(id) {
  const i = sugLocal.voted.indexOf(id);
  if (i >= 0) sugLocal.voted.splice(i, 1); else sugLocal.voted.push(id);
  localStorage.setItem(SUG_KEY, JSON.stringify(sugLocal));
  renderSugList();
}

async function loadRemoteSug() {
  try {
    const res = await fetch(SUG_URL, { redirect: "follow" });
    const data = await res.json();
    if (Array.isArray(data)) {
      sugRemote = data.filter((x) => x && isCleanSuggestion(String(x.title || "")));
      renderSugList();
    }
  } catch (e) { /* تبقى المقترحات المحلية ظاهرة */ }
}

async function submitSug(e) {
  e.preventDefault();
  const inp = document.getElementById("sugTitleInput");
  const btn = e.target.querySelector("button[type=submit]");
  const notice = document.getElementById("sugNotice");
  const title = inp.value.replace(/<[^>]*>/g, "").trim();
  const grade = document.getElementById("sugGradeInput").value;
  if (Date.now() - sugLocal.lastSent < 60000) { notice.textContent = "⏳ يرجى الانتظار دقيقة واحدة قبل إرسال مقترح آخر."; return; }
  if (!isCleanSuggestion(title)) { notice.textContent = "⚠️ يرجى كتابة مقترح تعليمي واضح (من 5 إلى 250 حرفًا) بدون روابط أو رموز غير مناسبة."; return; }
  btn.disabled = true; btn.textContent = "⏳ جاري الإرسال...";
  try {
    // no-cors: لا يمكن قراءة الرد، لذلك لا يُعرض تأكيد إلا بعد انتهاء الطلب دون خطأ شبكي
    await fetch(SUG_URL, {
      method: "POST", mode: "no-cors",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ date: new Date().toLocaleString("ar-EG"), grade, title }),
    });
    sugLocal.lastSent = Date.now();
    localStorage.setItem(SUG_KEY, JSON.stringify(sugLocal));
    inp.value = "";
    notice.textContent = "✅ تم استلام مقترحك وإرساله للمراجعة. لن يظهر في القائمة إلا بعد الموافقة عليه.";
  } catch (err) {
    notice.textContent = "تعذر الإرسال الآن، حاول لاحقًا.";
  } finally {
    btn.disabled = false; btn.textContent = "إرسال المقترح للمراجعة";
  }
}

function initSuggestions() {
  renderSugList();
  document.getElementById("sugForm")?.addEventListener("submit", submitSug);
  loadRemoteSug();
}
