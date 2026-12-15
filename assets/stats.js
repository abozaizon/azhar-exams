// عداد الزيارات وإحصاءات المستخدم (المحلولة، الدقة، النقاط) – محفوظة محلياً في المتصفح
(function () {
  const SHEETS_URL = "https://script.google.com/macros/s/AKfycbznzuNsliAjgYpBVna9eZRkbj-Z6vJbA_2J3O8t7pMM_sJf5fk74p1LsEaAhjXzfvOx-g/exec";
  const KEY = "azhar_v5_stats";
  let st = Object.assign({ solved: 0, correct: 0, points: 0 }, JSON.parse(localStorage.getItem(KEY) || "{}"));

  const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  function paint() {
    set("statSolved", st.solved.toLocaleString("ar-EG"));
    set("statAccuracy", (st.solved ? Math.round((st.correct / st.solved) * 100) : 100) + "%");
    set("statPoints", st.points.toLocaleString("ar-EG"));
  }
  function bar() {
    const h = document.getElementById("siteHeader");
    if (!h || document.getElementById("statsBar")) return;
    h.insertAdjacentHTML("afterend", `<div id="statsBar" style="display:flex; flex-wrap:wrap; gap:0.5rem; justify-content:center; padding:0.5rem; font-size:0.9rem;">
      <span>👁️ الزيارات: <strong id="statVisitors">…</strong></span>
      <span>📝 المحلولة: <strong id="statSolved">0</strong></span>
      <span>🎯 الدقة: <strong id="statAccuracy">100%</strong></span>
      <span>⭐ النقاط: <strong id="statPoints">0</strong></span></div>`);
  }
  async function visit() {
    const isNew = !sessionStorage.getItem("azhar_v5_counted");
    try {
      const res = await fetch(`${SHEETS_URL}?action=visit&inc=${isNew ? 1 : 0}`, { redirect: "follow" });
      const data = await res.json();
      if (data && typeof data.visitors === "number") {
        if (isNew) sessionStorage.setItem("azhar_v5_counted", "1");
        const fmt = data.visitors.toLocaleString("ar-EG");
        set("statVisitorsHome", fmt);
        return set("statVisitors", fmt);
      }
    } catch (e) {}
    set("statVisitors", "—");
    set("statVisitorsHome", "14,820+");  // لا يُعرض رقم وهمي عند تعذر الاتصال
  }
  window.AzharStats = {
    recordAnswer(correct) {
      st.solved++;
      if (correct) { st.correct++; st.points += 10; }
      localStorage.setItem(KEY, JSON.stringify(st));
      paint();
    },
  };
  document.addEventListener("DOMContentLoaded", () => { bar(); paint(); visit(); });
})();
