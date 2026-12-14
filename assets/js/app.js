// Azhar Exams Interactive Engine v2.0 (Error-Free + Simulation Timer + Shuffle + Audio)
(function () {
  const savedTheme = localStorage.getItem('azhar_theme');
  if (savedTheme === 'dark') document.body.classList.add('dark');

  window.toggleTheme = function () {
    document.body.classList.toggle('dark');
    localStorage.setItem('azhar_theme', document.body.classList.contains('dark') ? 'dark' : 'light');
  };

  window.speakText = function (text, lang) {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang || 'ar-SA';
    u.rate = 0.95;
    window.speechSynthesis.speak(u);
  };

  window.renderSubjectCards = function (containerId, filterFn) {
    const container = document.getElementById(containerId);
    if (!container || !window.AZHAR_DATA) return;
    const list = filterFn ? window.AZHAR_DATA.subjectsCatalog.filter(filterFn) : window.AZHAR_DATA.subjectsCatalog;

    if (!list.length) {
      container.innerHTML = '<div class="card"><p>لا توجد مواد مطابقة للتصفية الحالية. اختر "جميع المراحل" لعرض كل المواد.</p></div>';
      return;
    }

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
            ${s.lang === 'en' ? 'Interactive Exam (20 Qs)' : 'اختبار تفاعلي (20 سؤال)'}
          </a>
          <a class="btn btn-gold" href="exam.html?subject=${encodeURIComponent(s.id)}&mode=simulation">
            ${s.lang === 'en' ? 'Timed Simulation' : 'محاكاة بمؤقت'}
          </a>
          <a class="btn btn-outline" href="exam.html?subject=${encodeURIComponent(s.id)}&mode=bank">
            ${s.lang === 'en' ? 'Full 90-Q Bank' : 'بنك الـ 90 سؤال'}
          </a>
        </div>
      </article>
    `).join('');
  };

  let examTimer = null;

  window.initQuizEngine = function (opts = {}) {
    clearInterval(examTimer);
    const container = document.getElementById(opts.containerId || 'quiz-container');
    if (!container || !window.AZHAR_DATA || !Array.isArray(window.AZHAR_DATA.allQuestions)) {
      if (container) container.innerHTML = '<div class="card"><p>⚠️ تعذر تحميل بنك الأسئلة. يرجى تحديث الصفحة.</p></div>';
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const subjectId = opts.subjectId || params.get('subject') || 'sec2-sci-physics';
    const mode = opts.mode || params.get('mode') || 'exam';
    const doShuffle = Boolean(opts.shuffle);

    const subjMeta = window.AZHAR_DATA.subjectsCatalog.find(s => s.id === subjectId) || window.AZHAR_DATA.subjectsCatalog[0];
    let pool = window.AZHAR_DATA.allQuestions.filter(q => q.subjectId === subjMeta.id);

    if (doShuffle) {
      pool = [...pool].sort(() => Math.random() - 0.5);
    }
    if (mode === 'exam' || mode === 'simulation') {
      pool = pool.slice(0, 20);
    }

    const titleEl = document.getElementById('exam-title');
    const subEl = document.getElementById('exam-subtitle');
    if (titleEl) titleEl.textContent = `${subjMeta.subject} — ${subjMeta.gradeName}`;
    const modeLabel = mode === 'bank'
      ? 'بنك الأسئلة الكامل (90 سؤالاً مع التعليل)'
      : (mode === 'simulation' ? 'محاكاة امتحان الترم الرسمي (20 سؤالاً بمؤقت وتسليم نهائي)' : 'نموذج اختبار تفاعلي (20 سؤالاً بالتصحيح الفوري)');
    if (subEl) subEl.textContent = `${subjMeta.trackName} | ${modeLabel}`;

    let score = 0;
    let answered = 0;
    const chosenMap = {};
    const isEn = subjMeta.lang === 'en';

    function updateScoreBar(extraText = '') {
      const scoreEl = document.getElementById('score-display');
      if (scoreEl) {
        const baseTxt = isEn
          ? `Score: ${score} / ${pool.length} (Answered: ${answered}/${pool.length})`
          : `النتيجة: ${score} من ${pool.length} (تم حل ${answered} من ${pool.length})`;
        scoreEl.textContent = extraText ? `${baseTxt} | ${extraText}` : baseTxt;
      }
    }

    if (mode === 'simulation') {
      let secondsLeft = 90 * 60;
      const fmt = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
      updateScoreBar(`⏱️ المتبقي: ${fmt(secondsLeft)}`);
      examTimer = setInterval(() => {
        secondsLeft--;
        if (secondsLeft <= 0) {
          clearInterval(examTimer);
          window.gradeSimulationNow();
        } else {
          updateScoreBar(`⏱️ المتبقي: ${fmt(secondsLeft)}`);
        }
      }, 1000);
    } else {
      updateScoreBar();
    }

    const lettersAr = ['أ', 'ب', 'ج', 'د'];
    const lettersEn = ['A', 'B', 'C', 'D'];

    container.innerHTML = `<div id="final-result-banner" style="display:none; margin-bottom:1.25rem;"></div>` +
      pool.map((q, idx) => `
        <div class="quiz-box ${isEn ? 'ltr-block' : ''}" id="qbox-${idx}">
          <div class="q-meta">
            <span><strong>#${idx + 1}</strong> • ${q.unit}</span>
            <div style="display:flex; gap:0.4rem; align-items:center;">
              <button type="button" class="badge" style="cursor:pointer; border:none;" onclick="window.speakText(${JSON.stringify(q.question)}, '${isEn ? 'en-US' : 'ar-SA'}')">🔊 استمع</button>
              <span class="badge">${q.type}</span>
            </div>
          </div>
          <div class="q-text">${q.question}</div>
          <div class="options-list">
            ${q.options.map((opt, optIdx) => `
              <button type="button" class="option-btn" data-q="${idx}" data-opt="${optIdx}" onclick="window.handleAnswer(${idx}, ${optIdx}, ${q.answer})">
                <strong>(${(isEn ? lettersEn : lettersAr)[optIdx] || (optIdx + 1)})</strong> ${opt}
              </button>
            `).join('')}
          </div>
          <div class="rationale-box" id="rat-${idx}" style="display:none;">
            <strong>${isEn ? '💡 Answer Rationale:' : '💡 سبب الإجابة والشرح التفصيلي:'}</strong>
            <p style="margin-top:0.35rem;">${q.rationale}</p>
          </div>
        </div>
      `).join('') +
      (mode === 'simulation'
        ? `<div style="margin:1.5rem 0; text-align:center;"><button type="button" class="btn btn-gold" style="font-size:1.1rem; padding:0.9rem 2rem;" onclick="window.gradeSimulationNow()">📋 تسليم الامتحان وعرض النتيجة النهائية</button></div>`
        : '');

    window.handleAnswer = function (qIdx, chosenIdx, correctIdx) {
      const box = document.getElementById(`qbox-${qIdx}`);
      if (!box) return;

      if (mode === 'simulation') {
        if (box.dataset.locked === '1') return;
        if (chosenMap[qIdx] === undefined) answered++;
        chosenMap[qIdx] = chosenIdx;
        box.querySelectorAll('.option-btn').forEach((btn, i) => {
          btn.style.borderColor = (i === chosenIdx) ? 'var(--gold)' : 'var(--border)';
          btn.style.background = (i === chosenIdx) ? 'var(--gold-soft)' : 'var(--bg)';
        });
        return;
      }

      if (box.dataset.done === '1') return;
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

    window.gradeSimulationNow = function () {
      clearInterval(examTimer);
      score = 0;
      pool.forEach((q, idx) => {
        const box = document.getElementById(`qbox-${idx}`);
        if (!box) return;
        box.dataset.locked = '1';
        const chosenIdx = chosenMap[idx];
        if (chosenIdx === q.answer) score++;
        box.querySelectorAll('.option-btn').forEach((btn, i) => {
          btn.disabled = true;
          btn.style.borderColor = '';
          btn.style.background = '';
          if (i === q.answer) btn.classList.add('correct');
          if (chosenIdx !== undefined && i === chosenIdx && chosenIdx !== q.answer) btn.classList.add('wrong');
        });
        const rat = document.getElementById(`rat-${idx}`);
        if (rat) rat.style.display = 'block';
      });
      const pct = Math.round((score / pool.length) * 100);
      updateScoreBar(`النسبة: ${pct}%`);
      const banner = document.getElementById('final-result-banner');
      if (banner) {
        banner.style.display = 'block';
        banner.innerHTML = `
          <div class="card" style="border:2px solid var(--gold); background:var(--primary-soft);">
            <h3>🏆 النتيجة النهائية في محاكاة الامتحان: ${score} من ${pool.length} (${pct}%)</h3>
            <p>تم إظهار الإجابات الصحيحة والتعليلات التفصيلية أسفل كل سؤال للمراجعة.</p>
          </div>
        `;
        banner.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    };
  };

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

  window.initMiniGame = function (containerId) {
    const el = document.getElementById(containerId);
    if (!el || !window.AZHAR_DATA) return;
    const items = window.AZHAR_DATA.miniGames;
    let idx = 0, pts = 0;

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

      window.nextGameStep = function () { idx++; renderStep(); };
    }
    renderStep();
  };
})();
