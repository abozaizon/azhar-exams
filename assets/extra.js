// صفحة المراجع: الخرائط الذهنية، الإنفوجرافيك، المطالعة، الألعاب، الأسئلة المفتوحة، المواصفات الرسمية
(function () {
  if (document.body.getAttribute("data-page") !== "resources") return;
  if (typeof EXTRA_DATA === "undefined") return;
  const X = EXTRA_DATA;
  const esc = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const tabsEl = document.getElementById("resTabs");
  const mount = document.getElementById("resMount");

  const TABS = [
    ["maps", "الخرائط الذهنية"], ["info", "الإنفوجرافيك"], ["read", "المطالعة"],
    ["speed", "سباق الأسئلة"], ["spot", "اكتشف الخطأ"], ["open", "أسئلة مفتوحة"], ["specs", "المواصفات الرسمية"], ["labs", "المختبرات"], ["suggest", "المقترحات"]
  ];

  const views = {
    maps: () => X.mindMaps.map((m) => `
      <article class="card" style="margin-bottom:1rem;">
        <span class="badge badge-track">${esc(m.badge || "")}</span>
        <h3 style="color:var(--primary); font-weight:800; margin:0.4rem 0;">${m.icon || ""} ${esc(m.branch)}</h3>
        ${m.children.map((c) => `<h4 style="margin-top:0.6rem;">${esc(c.title)}</h4><ul>${c.items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>`).join("")}
      </article>`).join(""),

    info: () => X.infographics.map((f) => `
      <article class="card" style="margin-bottom:1rem;">
        <span class="badge badge-grade">${esc(f.gradeLabel)}</span>
        <h3 style="color:var(--primary); font-weight:800; margin:0.4rem 0 0.6rem;">${esc(f.title)}</h3>
        <ol>${f.steps.map((s) => `<li style="margin-bottom:0.3rem;">${esc(s)}</li>`).join("")}</ol>
      </article>`).join(""),

    read: () => X.readingPassages.map((p, i) => `
      <article class="card" style="margin-bottom:1rem;">
        <h3 style="color:var(--primary); font-weight:800;">${esc(p.title)}</h3>
        <p style="line-height:2; margin:0.6rem 0;">${esc(p.text)}</p>
        <button type="button" class="btn btn-sm btn-outline" data-speak="${i}">🔊 استماع</button>
      </article>`).join(""),

    open: () => X.openQuestions.map((q, i) => `
      <details class="card" style="margin-bottom:0.6rem;">
        <summary style="font-weight:700; cursor:pointer;">${i + 1}. ${esc(q.prompt)}</summary>
        <p style="margin-top:0.6rem;"><strong>الإجابة:</strong> ${esc(q.answer)}</p>
        <p style="color:var(--text-muted);"><strong>التعليل:</strong> ${esc(q.rationale)}</p>
        <p style="font-size:0.85rem; color:var(--text-muted);">${esc(q.model)} – ${esc(q.unit)}</p>
      </details>`).join(""),

    specs: () => `
      <p style="color:var(--text-muted); margin-bottom:0.8rem;">${esc(X.specsMeta.authority)} – ${esc(X.specsMeta.academic_year)} – ${esc(X.specsMeta.term)}</p>
      ${X.specs.map((g) => `
        <article class="card" style="margin-bottom:1rem;">
          <h3 style="color:var(--primary); font-weight:800;">${esc(g.name)}</h3>
          <p style="font-size:0.9rem;">الفترة: ${esc(g.date_range)} – ${esc(g.grading_split)}</p>
          <div class="sched-table-wrap"><table class="sched-table">
            <thead><tr><th>المادة</th><th>التاريخ</th><th>الوقت</th><th>المدة</th><th>أسئلة الترم</th><th>موضوعي / مقالي</th></tr></thead>
            <tbody>${g.papers.map((p) => `<tr><td>${esc(p.subject)}</td><td>${esc(p.date)}</td><td>${esc(p.time)}</td><td>${p.duration_min} د</td><td>${p.term_questions}</td><td>${p.obj_pct}% / ${p.essay_pct}%</td></tr>`).join("")}</tbody>
          </table></div>
          <p style="font-size:0.85rem; color:var(--text-muted);">${esc(g.oral_note || "")}</p>
        </article>`).join("")}`,

    labs: () => X.labsHtml,
    suggest: () => suggestMarkup(),
    speed: () => quiz(X.speedQuiz, "speed"),
    spot: () => quiz(X.spotMistakes.map((s) => ({ q: s.statement, options: s.options, answer: s.ans, rationale: s.why })), "spot"),
  };

  // اختبارات قصيرة: سؤال واحد في كل مرة مع تعليل فوري وعداد للنتيجة
  function quiz(items, key) {
    return `<div id="${key}Box"></div>`;
  }
  function runQuiz(items, box) {
    let idx = 0, score = 0;
    const draw = () => {
      if (idx >= items.length) {
        box.innerHTML = `<div class="card"><h3 style="color:var(--primary); font-weight:800;">النتيجة: ${score} من ${items.length}</h3>
          <button type="button" class="btn btn-primary btn-sm" id="qRestart">إعادة</button></div>`;
        box.querySelector("#qRestart").onclick = () => { idx = 0; score = 0; draw(); };
        return;
      }
      const it = items[idx];
      box.innerHTML = `<div class="card">
        <p style="color:var(--text-muted);">السؤال ${idx + 1} من ${items.length}</p>
        <h3 style="font-weight:700; margin:0.4rem 0 0.8rem;">${esc(it.q)}</h3>
        <div style="display:grid; gap:0.5rem;">${it.options.map((o, i) => `<button type="button" class="btn btn-outline" data-o="${i}">${esc(o)}</button>`).join("")}</div>
        <div id="qFb" style="margin-top:0.8rem;"></div></div>`;
      box.querySelectorAll("[data-o]").forEach((b) => b.onclick = () => {
        const chosen = Number(b.getAttribute("data-o"));
        const ok = chosen === it.answer;
        if (ok) score++;
        box.querySelectorAll("[data-o]").forEach((x) => x.disabled = true);
        box.querySelector("#qFb").innerHTML = `<p style="font-weight:700; color:${ok ? "var(--success)" : "var(--danger, #b91c1c)"};">${ok ? "إجابة صحيحة" : "إجابة غير صحيحة – الصواب: " + esc(it.options[it.answer])}</p>
          <p style="color:var(--text-muted);">${esc(it.rationale || "")}</p>
          <button type="button" class="btn btn-primary btn-sm" id="qNext">التالي</button>`;
        box.querySelector("#qNext").onclick = () => { idx++; draw(); };
      });
    };
    draw();
  }

  function show(key) {
    tabsEl.querySelectorAll("button").forEach((b) => b.classList.toggle("btn-primary", b.dataset.tab === key));
    tabsEl.querySelectorAll("button").forEach((b) => b.classList.toggle("btn-outline", b.dataset.tab !== key));
    mount.innerHTML = views[key]();
    if (key === "labs" && typeof initLabs === "function") initLabs();
    if (key === "suggest" && typeof initSuggestions === "function") initSuggestions();
    if (key === "speed") runQuiz(X.speedQuiz.map((s) => ({ q: s.q, options: s.options, answer: s.ans, rationale: "" })), document.getElementById("speedBox"));
    if (key === "spot") runQuiz(X.spotMistakes.map((s) => ({ q: s.statement, options: s.options, answer: s.ans, rationale: s.why })), document.getElementById("spotBox"));
    mount.querySelectorAll("[data-speak]").forEach((b) => b.onclick = () => speak(X.readingPassages[Number(b.dataset.speak)]));
    history.replaceState(null, "", "#" + key);
  }

  function speak(p) {
    if (!("speechSynthesis" in window)) return alert("المتصفح لا يدعم القراءة الصوتية.");
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(p.text);
    u.lang = p.lang || "ar-SA";
    speechSynthesis.speak(u);
  }

  tabsEl.innerHTML = TABS.map(([k, l]) => `<button type="button" class="btn btn-sm btn-outline" data-tab="${k}">${l}</button>`).join("");
  tabsEl.querySelectorAll("button").forEach((b) => b.onclick = () => show(b.dataset.tab));
  const start = (location.hash || "#maps").slice(1);
  show(TABS.some(([k]) => k === start) ? start : "maps");
})();
