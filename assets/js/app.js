// Azhar Exams Interactive Engine
(function () {
  // Theme persistence
  const savedTheme = localStorage.getItem('azhar_theme');
  if (savedTheme === 'dark') document.body.classList.add('dark');

  window.toggleTheme = function () {
    document.body.classList.toggle('dark');
    localStorage.setItem('azhar_theme', document.body.classList.contains('dark') ? 'dark' : 'light');
  };

  // Render Subject Cards on Home or Track Pages
  window.renderSubjectCards = function (containerId, filterFn) {
    const container = document.getElementById(containerId);
    if (!container || !window.AZHAR_DATA) return;
    const list = filterFn ? window.AZHAR_DATA.subjectsCatalog.filter(filterFn) : window.AZHAR_DATA.subjectsCatalog;

    container.innerHTML = list.map(s => `
      <article class="card ${s.lang === 'en' ? 'ltr-block' : ''}">
        <div>
          <div class="card-header">
            <span class="badge">${s.gradeName}</span>
            <span class="badge gold">${s.trackName}</span>
          </div>
          <h3 style="margin: 0.65rem 0 0.4rem; font-size: 1.15rem;">${s.subject}</h3>
          <p style="color: var(--muted); font-size: 0.92rem;">${s.summary}</p>
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:0.5rem; margin-top:0.5rem;">
          <a class="btn btn-primary" href="exam.html?subject=${encodeURIComponent(s.id)}&mode=exam">
            ${s.lang === 'en' ? 'Start Interactive Exam (20 Qs)' : 'ابدأ الاختبار التفاعلي (20 سؤال)'}
          </a>
          <a class="btn btn-outline" href="exam.html?subject=${encodeURIComponent(s.id)}&mode=bank">
            ${s.lang === 'en' ? 'Full 90-Question Bank' : 'بنك الـ 90 سؤال بالأسباب'}
          </a>
        </div>
      </article>
    `).join('');
  };

  // Render Quiz Engine on exam.html or embedded sections
  window.initQuizEngine = function (opts = {}) {
    const container = document.getElementById(opts.containerId || 'quiz-container');
    if (!container || !window.AZHAR_DATA) return;

    const params = new URLSearchParams(window.location.search);
    const subjectId = opts.subjectId || params.get('subject') || 'sec2-sci-physics';
    const mode = opts.mode || params.get('mode') || 'exam';

    const subjMeta = window.AZHAR_DATA.subjectsCatalog.find(s => s.id === subjectId) || window.AZHAR_DATA.subjectsCatalog[0];
    let pool = window.AZHAR_DATA.allQuestions.filter(q => q.subjectId === subjMeta.id);
    if (mode === 'exam') {
      pool = pool.slice(0, 20);
    }

    const titleEl = document.getElementById('exam-title');
    const subEl = document.getElementById('exam-subtitle');
    if (titleEl) titleEl.textContent = `${subjMeta.subject} — ${subjMeta.gradeName}`;
    if (subEl) subEl.textContent = `${subjMeta.trackName} | ${mode === 'bank' ? 'بنك الأسئلة الكامل (90 سؤالاً مع أسباب الإجابات)' : 'نموذج اختبار تفاعلي (20 سؤالاً مع التصحيح الفوري)'}`;

    let score = 0;
    let answered = 0;
    const isEn = subjMeta.lang === 'en';

    function updateScoreBar() {
      const scoreEl = document.getElementById('score-display');
      if (scoreEl) {
        scoreEl.textContent = isEn
          ? `Score: ${score} / ${pool.length} (Answered: ${answered}/${pool.length})`
          : `النتيجة: ${score} من ${pool.length} (تمت الإجابة على ${answered} من ${pool.length})`;
      }
    }

    updateScoreBar();

    container.innerHTML = pool.map((q, idx) => `
      <div class="quiz-box ${isEn ? 'ltr-block' : ''}" id="qbox-${idx}">
        <div class="q-meta">
          <span><strong>#${idx + 1}</strong> • ${q.unit}</span>
          <span class="badge">${q.type}</span>
        </div>
        <div class="q-text">${q.question}</div>
        <div class="options-list">
          ${q.options.map((opt, optIdx) => `
            <button class="option-btn" data-q="${idx}" data-opt="${optIdx}" onclick="window.handleAnswer(${idx}, ${optIdx}, ${q.answer})">
              ${opt}
            </button>
          `).join('')}
        </div>
        <div class="rationale-box" id="rat-${idx}" style="display:none;">
          <strong>${isEn ? '💡 Answer Rationale:' : '💡 سبب الإجابة والشرح التفصيلي:'}</strong>
          <p style="margin-top:0.35rem;">${q.rationale}</p>
        </div>
      </div>
    `).join('');

    window.handleAnswer = function (qIdx, chosenIdx, correctIdx) {
      const box = document.getElementById(`qbox-${qIdx}`);
      if (!box || box.dataset.done === '1') return;
      box.dataset.done = '1';
      answered++;

      const buttons = box.querySelectorAll('.option-btn');
      buttons.forEach((btn, i) => {
        btn.disabled = true;
        if (i === correctIdx) btn.classList.add('correct');
        if (i === chosenIdx && chosenIdx !== correctIdx) btn.classList.add('wrong');
      });

      if (chosenIdx === correctIdx) score++;
      updateScoreBar();

      const rat = document.getElementById(`rat-${qIdx}`);
      if (rat) rat.style.display = 'block';
    };
  };

  // Render Common Mistakes
  window.renderMistakes = function (containerId) {
    const el = document.getElementById(containerId);
    if (!el || !window.AZHAR_DATA) return;
    el.innerHTML = window.AZHAR_DATA.commonMistakes.map(m => `
      <div class="card">
        <div>
          <span class="badge danger">${m.subject}</span>
          <h3 style="margin:0.55rem 0 0.75rem; font-size:1.08rem;">${m.title}</h3>
        </div>
        <div class="mistake-compare">
          <div class="wrong-box">
            <strong>❌ الخطأ الشائع:</strong>
            <p style="font-size:0.9rem; margin-top:0.25rem;">${m.wrong}</p>
          </div>
          <div class="right-box">
            <strong>✅ الصواب والتعليل:</strong>
            <p style="font-size:0.9rem; margin-top:0.25rem;">${m.right}</p>
          </div>
        </div>
      </div>
    `).join('');
  };

  // Render Mind Maps
  window.renderMindMaps = function (containerId) {
    const el = document.getElementById(containerId);
    if (!el || !window.AZHAR_DATA) return;
    el.innerHTML = window.AZHAR_DATA.mindMaps.map(mm => `
      <div class="card">
        <div>
          <span class="badge gold">${mm.badge}</span>
          <h3 style="margin:0.55rem 0 0.75rem; font-size:1.1rem;">${mm.title}</h3>
          ${mm.branches.map(b => `<div class="mindmap-node"><p style="font-size:0.93rem;">${b}</p></div>`).join('')}
        </div>
      </div>
    `).join('');
  };

  // Render 1448 AH / 2026-2027 Schedule
  window.renderSchedule = function (tbodyId) {
    const tbody = document.getElementById(tbodyId);
    if (!tbody || !window.AZHAR_DATA) return;
    tbody.innerHTML = window.AZHAR_DATA.examSchedule.map(row => `
      <tr>
        <td><strong>${row.date}</strong></td>
        <td><span class="badge">${row.grade}</span></td>
        <td>${row.subjects}</td>
        <td>${row.time}</td>
      </tr>
    `).join('');
  };

  // Mini-Game: Quick True/False Challenge
  window.initMiniGame = function (containerId) {
    const el = document.getElementById(containerId);
    if (!el || !window.AZHAR_DATA) return;
    const items = window.AZHAR_DATA.miniGames;
    let idx = 0;
    let pts = 0;

    function renderStep() {
      if (idx >= items.length) {
        el.innerHTML = `
          <div class="card" style="text-align:center;">
            <h3>🏆 أحسنت! أنهيت جولة (العب وافهم)</h3>
            <p style="font-size:1.15rem; font-weight:800; color:var(--primary-light);">نتيجتك: ${pts} من ${items.length}</p>
            <button class="btn btn-primary" onclick="window.initMiniGame('${containerId}')">إعادة اللعبة</button>
          </div>
        `;
        return;
      }
      const item = items[idx];
      el.innerHTML = `
        <div class="card">
          <div class="card-header">
            <span class="badge gold">سؤال سريع ${idx + 1} / ${items.length}</span>
            <span class="badge">النقاط: ${pts}</span>
          </div>
          <p style="font-size:1.1rem; font-weight:700; margin:0.75rem 0;">${item.statement}</p>
          <div style="display:flex; gap:0.75rem; flex-wrap:wrap;" id="game-btns">
            <button class="btn btn-primary" onclick="window.answerGame(true)">✔️ عبارة صحيحة</button>
            <button class="btn btn-outline" style="border-color:var(--danger); color:var(--danger);" onclick="window.answerGame(false)">✖️ عبارة خاطئة</button>
          </div>
          <div id="game-feedback" style="display:none; margin-top:0.75rem;" class="rationale-box"></div>
        </div>
      `;

      window.answerGame = function (choice) {
        const fb = document.getElementById('game-feedback');
        const btns = document.getElementById('game-btns');
        if (!fb || fb.style.display === 'block') return;
        if (btns) btns.style.pointerEvents = 'none';
        const ok = choice === item.isTrue;
        if (ok) pts++;
        fb.style.display = 'block';
        fb.innerHTML = `
          <strong>${ok ? '🎉 إجابة صحيحة!' : '⚠️ إجابة غير دقيقة!'}</strong>
          <p style="margin:0.35rem 0 0.75rem;">${item.explanation}</p>
          <button class="btn btn-gold" onclick="window.nextGameStep()">السؤال التالي ⬅️</button>
        `;
      };

      window.nextGameStep = function () {
        idx++;
        renderStep();
      };
    }

    renderStep();
  };
})();
