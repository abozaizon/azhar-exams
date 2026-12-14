(function () {
  const DB = window.AZHAR_DB;
  if (!DB) return;

  const SHEETS_URL = "https://script.google.com/macros/s/AKfycbznzuNsliAjgYpBVna9eZRkbj-Z6vJbA_2J3O8t7pMM_sJf5fk74p1LsEaAhjXzfvOx-g/exec";
  const STORAGE_KEY = 'azhar_portal_v5_state';
  let state = Object.assign(
    { solvedTotal: 0, correctTotal: 0, points: 0, darkMode: false, votedIds: [], selectedGrade: 'sec-2-sci' },
    JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')
  );

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    updateHeaderStats();
  }

  function updateHeaderStats() {
    document.getElementById('solvedCount').textContent = state.solvedTotal.toLocaleString('ar-EG');
    const acc = state.solvedTotal > 0 ? Math.round((state.correctTotal / state.solvedTotal) * 100) : 100;
    document.getElementById('accuracyRate').textContent = acc + '%';
    document.getElementById('studentPoints').textContent = state.points.toLocaleString('ar-EG');
  }

  if (state.darkMode) document.body.classList.add('dark-mode');
  document.getElementById('toggleThemeBtn')?.addEventListener('click', () => {
    state.darkMode = !state.darkMode;
    document.body.classList.toggle('dark-mode', state.darkMode);
    saveState();
  });

  // Navigation Tabs
  document.querySelectorAll('.nav-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.nav-tab').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.section-panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(btn.dataset.target)?.classList.add('active');
      if (btn.dataset.target === 'panel-labs') {
        drawAllLabs();
      }
    });
  });

  // Speech Synthesis
  window.speakText = function (text, lang = 'ar-SA', rate = 0.95) {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    u.rate = rate;
    window.speechSynthesis.speak(u);
  };

  function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  // Global Grade Selector Setup
  const ALL_QUESTIONS = [...DB.questions];
  const gradeSelect = document.getElementById('gradeSelect');
  const subjectSelect = document.getElementById('subjectSelect');
  const modeSelect = document.getElementById('modeSelect');

  const allOpt = document.createElement('option');
  allOpt.value = 'all';
  allOpt.textContent = '🌐 عرض جميع الصفوف والمراحل الأزهرية';
  gradeSelect.appendChild(allOpt);

  DB.grades.forEach(g => {
    const o = document.createElement('option');
    o.value = g.id;
    o.textContent = g.name;
    gradeSelect.appendChild(o);
  });

  const validGrades = ['all', ...DB.grades.map(g => g.id)];
  gradeSelect.value = validGrades.includes(state.selectedGrade) ? state.selectedGrade : 'sec-2-sci';

  function getGradeMeta(gId) {
    if (gId === 'all') return { id: 'all', short: 'جميع الصفوف', name: 'جميع الصفوف والمراحل الأزهرية' };
    return DB.grades.find(g => g.id === gId) || DB.grades[0];
  }

  function matchesGrade(itemGrades, gId) {
    if (gId === 'all') return true;
    if (!Array.isArray(itemGrades) || itemGrades.length === 0) return true;
    return itemGrades.includes(gId);
  }

  // 1. Exams & Direct Models
  function updateSubjectOptions() {
    const g = gradeSelect.value;
    const subjects = [...new Set(ALL_QUESTIONS.filter(q => g === 'all' || q.grade === g).map(q => q.subject))];
    subjectSelect.innerHTML = '<option value="all">جميع المواد المقررة</option>' +
      subjects.map(s => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('');

    const banner = document.getElementById('curriculumBanner');
    if (g === 'sec-2-sci') {
      banner.style.display = 'block';
      banner.innerHTML = '<strong>تنبيه تحديث منهج الأزهر 2026–2027 (الثاني الثانوي علمي):</strong> تم إدراج مادة <b>التاريخ</b> ضمن مقررات القسم العلمي ولا توجد مادة أحياء.';
    } else {
      banner.style.display = 'none';
    }

    const filteredModels = DB.directModels.filter(m => g === 'all' || m.grade === g);
    const modelsGrid = document.getElementById('directModelsGrid');
    modelsGrid.innerHTML = filteredModels.map(m => `
      <div class="model-link-card">
        <div>
          <span class="badge">${escapeHtml(m.period)}</span>
          <h4 style="margin:8px 0 4px;">${escapeHtml(m.title)}</h4>
          <small>${m.questionsCount} سؤالاً بأسباب الإجابات</small>
        </div>
        <button class="btn btn-primary btn-sm" data-model-grade="${escapeHtml(m.grade)}">بدء المراجعة المباشرة ←</button>
      </div>
    `).join('');

    modelsGrid.querySelectorAll('[data-model-grade]').forEach(btn => {
      btn.addEventListener('click', () => {
        gradeSelect.value = btn.getAttribute('data-model-grade');
        syncAllSectionsByGrade();
      });
    });
  }

  let timerInterval = null, currentExamQuestions = [], userAnswers = {};

  function updateExamProgress() {
    const total = currentExamQuestions.length;
    const answered = Object.keys(userAnswers).length;
    const pct = total > 0 ? Math.round((answered / total) * 100) : 0;
    const lbl = document.getElementById('progressLabel');
    const pctEl = document.getElementById('progressPercent');
    const fill = document.getElementById('progressFill');
    if (lbl) lbl.textContent = `التقدم في الجلسة: ${answered.toLocaleString('ar-EG')} من ${total.toLocaleString('ar-EG')}`;
    if (pctEl) pctEl.textContent = pct + '%';
    if (fill) fill.style.width = pct + '%';
  }

  function startExamSession() {
    clearInterval(timerInterval);
    const g = gradeSelect.value;
    const sub = subjectSelect.value;
    const mode = modeSelect.value;
    currentExamQuestions = ALL_QUESTIONS.filter(q => (g === 'all' || q.grade === g) && (sub === 'all' || q.subject === sub));
    if (!currentExamQuestions.length) currentExamQuestions = ALL_QUESTIONS;
    userAnswers = {};
    updateExamProgress();

    document.getElementById('examSummaryBox').style.display = 'none';
    const timerBox = document.getElementById('examTimerBox');
    if (mode === 'simulation') {
      let sec = currentExamQuestions.length * 90;
      timerBox.style.display = 'flex';
      document.getElementById('timerText').textContent = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
      timerInterval = setInterval(() => {
        sec--;
        document.getElementById('timerText').textContent = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
        if (sec <= 0) {
          clearInterval(timerInterval);
          gradeSimulationExam();
        }
      }, 1000);
    } else {
      timerBox.style.display = 'none';
    }

    const letters = ['أ', 'ب', 'ج', 'د'];
    const enLetters = ['A', 'B', 'C', 'D'];
    const workspace = document.getElementById('examWorkspace');
    workspace.innerHTML = currentExamQuestions.map((q, idx) => {
      const gMeta = getGradeMeta(q.grade);
      const badgeSet = q.ltr ? enLetters : letters;
      return `
        <div class="q-card ${q.ltr ? 'ltr-text' : ''}">
          <div class="q-header">
            <div>
              <span class="badge">سؤال ${idx + 1}/${currentExamQuestions.length}</span>
              <span class="badge badge-warn">${escapeHtml(q.subject)}</span>
              <span class="badge badge-info">${escapeHtml(gMeta.short)}</span>
            </div>
            <button class="btn btn-outline btn-sm" data-speak-q="${idx}">🔊 استمع</button>
          </div>
          <div class="q-text">${escapeHtml(q.question)}</div>
          <div class="options-list">
            ${q.options.map((opt, oi) => `
              <button class="option-btn" id="opt-${idx}-${oi}" data-q-idx="${idx}" data-o-idx="${oi}">
                <span class="option-main">
                  <span class="opt-letter">${badgeSet[oi] || (oi + 1)}</span>
                  <span>${escapeHtml(opt)}</span>
                </span>
                <span id="st-${idx}-${oi}"></span>
              </button>
            `).join('')}
          </div>
          <div class="rationale-box" id="rat-${idx}" style="display:none;">
            <strong>💡 سبب الإجابة:</strong> ${escapeHtml(q.rationale)}
          </div>
        </div>
      `;
    }).join('') + (mode === 'simulation' ? `<button class="btn btn-accent" id="submitSimBtn" style="width:100%;">تسليم الامتحان وعرض النتيجة</button>` : '');

    workspace.querySelectorAll('[data-speak-q]').forEach(btn => {
      btn.addEventListener('click', () => {
        const q = currentExamQuestions[Number(btn.getAttribute('data-speak-q'))];
        if (q) window.speakText(q.question, q.ltr ? 'en-US' : 'ar-SA');
      });
    });

    workspace.querySelectorAll('[data-q-idx]').forEach(btn => {
      btn.addEventListener('click', () => {
        selectOption(Number(btn.getAttribute('data-q-idx')), Number(btn.getAttribute('data-o-idx')));
      });
    });

    document.getElementById('submitSimBtn')?.addEventListener('click', gradeSimulationExam);
  }

  function selectOption(qi, oi) {
    const q = currentExamQuestions[qi];
    if (!q) return;
    if (modeSelect.value === 'training') {
      if (userAnswers[qi] !== undefined) return;
      userAnswers[qi] = oi;
      state.solvedTotal++;
      if (oi === q.answer) {
        state.correctTotal++;
        state.points += 10;
      }
      saveState();
      updateExamProgress();
      q.options.forEach((_, i) => {
        const b = document.getElementById(`opt-${qi}-${i}`);
        b.disabled = true;
        if (i === q.answer) {
          b.classList.add('correct');
          document.getElementById(`st-${qi}-${i}`).textContent = '✅ الصواب';
        } else if (i === oi) {
          b.classList.add('wrong');
          document.getElementById(`st-${qi}-${i}`).textContent = '❌ إجابتك';
        }
      });
      document.getElementById(`rat-${qi}`).style.display = 'block';
    } else {
      userAnswers[qi] = oi;
      updateExamProgress();
      q.options.forEach((_, i) => document.getElementById(`opt-${qi}-${i}`).classList.toggle('selected', i === oi));
    }
  }

  function gradeSimulationExam() {
    clearInterval(timerInterval);
    let score = 0;
    currentExamQuestions.forEach((q, qi) => {
      if (userAnswers[qi] === q.answer) score++;
      q.options.forEach((_, i) => {
        const b = document.getElementById(`opt-${qi}-${i}`);
        b.disabled = true;
        b.classList.remove('selected');
        if (i === q.answer) b.classList.add('correct');
        else if (i === userAnswers[qi]) b.classList.add('wrong');
      });
      document.getElementById(`rat-${qi}`).style.display = 'block';
    });
    const pct = Math.round((score / currentExamQuestions.length) * 100);
    const box = document.getElementById('examSummaryBox');
    box.style.display = 'block';
    box.innerHTML = `<h3 style="margin:0;">📊 النتيجة النهائية: ${score} من ${currentExamQuestions.length} (${pct}%)</h3>`;
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  subjectSelect.addEventListener('change', startExamSession);
  modeSelect.addEventListener('change', startExamSession);
  document.getElementById('startExamBtn').addEventListener('click', startExamSession);

  // 2. Mind Maps (Linked to Grade)
  function renderMindMaps() {
    const g = gradeSelect.value;
    const gMeta = getGradeMeta(g);
    const filtered = DB.mindMaps.filter(b => matchesGrade(b.grades, g));
    document.getElementById('mindMapGradeNote').textContent =
      `🌳 تعرض الخرائط الذهنية المقررة على: ${gMeta.name} (${filtered.length} فروع رئيسية)`;

    const container = document.getElementById('mindMapContainer');
    container.innerHTML = '<ul class="tree-root">' + filtered.map((b, bi) => `
      <li class="tree-node">
        <button class="tree-toggle" data-branch-idx="${bi}">
          <span>${b.icon} ${escapeHtml(b.branch)}</span>
          <span class="badge">▼</span>
        </button>
        <ul class="tree-children" id="br-${bi}">
          ${b.children.map(c => `
            <li class="tree-subcard">
              <strong>🌿 ${escapeHtml(c.title)}</strong>
              ${c.items.map(it => `<div class="tree-leaf">🔹 ${escapeHtml(it)}</div>`).join('')}
            </li>
          `).join('')}
        </ul>
      </li>
    `).join('') + '</ul>';

    container.querySelectorAll('[data-branch-idx]').forEach(btn => {
      btn.addEventListener('click', () => {
        const el = document.getElementById('br-' + btn.getAttribute('data-branch-idx'));
        if (el) el.style.display = el.style.display === 'none' ? 'block' : 'none';
      });
    });
  }

  document.getElementById('expandAllMapsBtn')?.addEventListener('click', () => {
    document.querySelectorAll('#mindMapContainer .tree-children').forEach(el => el.style.display = 'block');
  });
  document.getElementById('collapseAllMapsBtn')?.addEventListener('click', () => {
    document.querySelectorAll('#mindMapContainer .tree-children').forEach(el => el.style.display = 'none');
  });

  // 3. Virtual Labs (Linked to Grade + Multi-Lab)
  let showAllLabsOverride = false;

  function renderLabsVisibility() {
    const g = gradeSelect.value;
    const gMeta = getGradeMeta(g);
    const cards = document.querySelectorAll('#labsContainer .lab-card');
    let visibleCount = 0;

    cards.forEach(card => {
      const labGrades = (card.getAttribute('data-lab-grades') || '').split(',').map(s => s.trim());
      const isMatch = g === 'all' || showAllLabsOverride || labGrades.includes(g);
      card.style.display = isMatch ? 'block' : 'none';
      if (isMatch) visibleCount++;
    });

    const toggleBtn = document.getElementById('toggleAllLabsBtn');
    if (toggleBtn) {
      toggleBtn.style.display = g === 'all' ? 'none' : 'inline-flex';
      toggleBtn.textContent = showAllLabsOverride ? 'عرض مختبرات صفي فقط' : 'عرض جميع المختبرات (3)';
    }

    document.getElementById('labsGradeNote').textContent = showAllLabsOverride
      ? `🔬 يتم عرض جميع المختبرات الافتراضية المتاحة في البوابة (3 مختبرات تفاعلية)`
      : `🔬 المختبرات المرتبطة بـ (${gMeta.name}): ${visibleCount} مختبر تفاعلي`;

    drawAllLabs();
  }

  document.getElementById('toggleAllLabsBtn')?.addEventListener('click', () => {
    showAllLabsOverride = !showAllLabsOverride;
    renderLabsVisibility();
  });

  function drawSnell() {
    const c = document.getElementById('snellCanvas');
    if (!c) return;
    const ctx = c.getContext('2d'), w = c.width, h = c.height, cx = w / 2, cy = h / 2;
    const t1 = parseFloat(document.getElementById('incAngleSlider').value);
    const n1 = parseFloat(document.getElementById('n1Slider').value);
    const n2 = parseFloat(document.getElementById('n2Slider').value);

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, cy);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, cy, w, cy);

    ctx.strokeStyle = '#64748b';
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(0, cy);
    ctx.lineTo(w, cy);
    ctx.stroke();

    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(cx, 12);
    ctx.lineTo(cx, h - 12);
    ctx.stroke();
    ctx.setLineDash([]);

    const r1 = t1 * Math.PI / 180, len = 115;
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - len * Math.sin(r1), cy - len * Math.cos(r1));
    ctx.lineTo(cx, cy);
    ctx.stroke();

    const s2 = (n1 * Math.sin(r1)) / n2;
    if (s2 > 1) {
      ctx.strokeStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + len * Math.sin(r1), cy - len * Math.cos(r1));
      ctx.stroke();
      document.getElementById('snellReadout').textContent = `⚠️ انعكاس كلي داخلي! زاوية السقوط (${t1}°) أكبر من الزاوية الحرجة.`;
    } else {
      const r2 = Math.asin(s2);
      ctx.strokeStyle = '#10b981';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + len * Math.sin(r2), cy + len * Math.cos(r2));
      ctx.stroke();
      document.getElementById('snellReadout').textContent = `✅ زاوية السقوط θ₁=${t1}° (n₁=${n1}) ⇐ زاوية الانكسار θ₂=${(r2 * 180 / Math.PI).toFixed(1)}° (n₂=${n2})`;
    }
  }

  function drawOhm() {
    const c = document.getElementById('ohmCanvas');
    if (!c) return;
    const ctx = c.getContext('2d'), w = c.width, h = c.height;
    const V = parseFloat(document.getElementById('voltSlider').value);
    const R = parseFloat(document.getElementById('resSlider').value);
    const I = V / R;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    // Circuit loop
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.strokeRect(90, 45, w - 180, h - 90);

    // Battery box
    ctx.fillStyle = '#0d6e52';
    ctx.fillRect(55, 85, 70, 70);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px Cairo, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${V} V`, 90, 125);

    // Resistor box
    ctx.fillStyle = '#d97706';
    ctx.fillRect(w - 125, 85, 70, 70);
    ctx.fillStyle = '#fff';
    ctx.fillText(`${R} Ω`, w - 90, 125);

    // Ammeter badge
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(w / 2, 45, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#10b981';
    ctx.stroke();
    ctx.fillStyle = '#10b981';
    ctx.fillText(`${I.toFixed(2)}A`, w / 2, 50);

    document.getElementById('ohmReadout').textContent = `⚡ شدة التيار I = V ÷ R = ${V} ÷ ${R} = ${I.toFixed(2)} أمبير`;
  }

  function drawGeo() {
    const c = document.getElementById('geoCanvas');
    if (!c) return;
    const ctx = c.getContext('2d'), w = c.width, h = c.height, cx = w / 2, cy = h / 2;
    const lon = parseFloat(document.getElementById('lonSlider').value);

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    // Globe circle
    ctx.beginPath();
    ctx.arc(cx, cy, 92, 0, Math.PI * 2);
    ctx.fillStyle = '#1e3a5f';
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Greenwich meridian
    ctx.strokeStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 92);
    ctx.lineTo(cx, cy + 92);
    ctx.stroke();

    // Selected longitude line
    const offsetX = (lon / 180) * 85;
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx + offsetX, cy - 88);
    ctx.lineTo(cx + offsetX, cy + 88);
    ctx.stroke();

    const diffHours = lon / 15;
    const sign = diffHours >= 0 ? '+' : '';
    const dirLabel = lon > 0 ? `${lon}° شرق جرينتش` : (lon < 0 ? `${Math.abs(lon)}° غرب جرينتش` : 'خط جرينتش 0°');
    document.getElementById('geoReadout').textContent = `🌍 الموقع: ${dirLabel} ⇐ فرق التوقيت عن جرينتش: (${sign}${diffHours} ساعة)`;
  }

  function drawAllLabs() {
    drawSnell();
    drawOhm();
    drawGeo();
  }

  ['incAngleSlider', 'n1Slider', 'n2Slider'].forEach(id => document.getElementById(id)?.addEventListener('input', drawSnell));
  ['voltSlider', 'resSlider'].forEach(id => document.getElementById(id)?.addEventListener('input', drawOhm));
  document.getElementById('lonSlider')?.addEventListener('input', drawGeo);

  // 4. Audio Studio (Linked to Grade)
  function renderAudioPassages() {
    const g = gradeSelect.value;
    const gMeta = getGradeMeta(g);
    const filtered = DB.readingPassages.filter(p => matchesGrade(p.grades, g));
    document.getElementById('audioGradeNote').textContent =
      `🔊 فقرات المطالعة واللغات المخصصة لـ (${gMeta.name}): ${filtered.length} فقرات`;

    const container = document.getElementById('readingPassagesList');
    container.innerHTML = filtered.map((p, idx) => `
      <div class="card" style="background:var(--surface-alt);">
        <div class="q-header">
          <h4 style="margin:0;">${escapeHtml(p.title)}</h4>
          <button class="btn btn-primary btn-sm" data-read-idx="${idx}">🔊 استمع</button>
        </div>
        <p class="${p.lang !== 'ar-SA' ? 'ltr-text' : ''}" style="margin-bottom:0;">${escapeHtml(p.text)}</p>
      </div>
    `).join('');

    container.querySelectorAll('[data-read-idx]').forEach(btn => {
      btn.addEventListener('click', () => {
        const p = filtered[Number(btn.getAttribute('data-read-idx'))];
        if (p) window.speakText(p.text, p.lang);
      });
    });
  }

  document.getElementById('speakCustomBtn')?.addEventListener('click', () => {
    const t = document.getElementById('customTtsInput').value.trim();
    if (t) window.speakText(t, document.getElementById('customTtsLang').value);
  });

  // 5. Common Mistakes & Infographics (Linked to Grade)
  function renderMistakesAndInfographics() {
    const g = gradeSelect.value;
    const gMeta = getGradeMeta(g);
    const filteredMistakes = DB.commonMistakes.filter(m => matchesGrade(m.grades, g));
    const filteredInfos = DB.infographics.filter(i => matchesGrade(i.grades, g));

    document.getElementById('mistakesGradeNote').textContent =
      `💡 الأخطاء الشائعة والانفوجرافيك المخصصة لـ (${gMeta.name}): ${filteredMistakes.length} تنبيهات و ${filteredInfos.length} انفوجرافيك`;

    document.getElementById('commonMistakesGrid').innerHTML = filteredMistakes.map(m => `
      <div class="mistake-card">
        <div class="mistake-head">
          <span class="badge">${escapeHtml(m.subject)}</span>
          <span class="badge badge-info">${escapeHtml(m.gradeLabel || gMeta.short)}</span>
        </div>
        <div class="mistake-wrong">❌ خطأ: ${escapeHtml(m.wrong)}</div>
        <div class="mistake-right">✅ الصواب: ${escapeHtml(m.right)}</div>
        <div class="mistake-why">💡 ${escapeHtml(m.why)}</div>
      </div>
    `).join('');

    document.getElementById('infographicsGrid').innerHTML = filteredInfos.map(i => `
      <div class="infographic-card">
        <div class="q-header">
          <h4 style="margin:0;">${escapeHtml(i.title)}</h4>
          <span class="badge">${escapeHtml(i.gradeLabel || gMeta.short)}</span>
        </div>
        ${i.steps.map((s, idx) => `
          <div class="info-step">
            <span class="info-num">${idx + 1}</span>
            <span>${escapeHtml(s)}</span>
          </div>
        `).join('')}
      </div>
    `).join('');
  }

  // 6. Educational Games (Linked to Grade)
  let gIdx = 0, gScore = 0;

  function renderGames() {
    const g = gradeSelect.value;
    const gMeta = getGradeMeta(g);
    const speedList = DB.games.speedQuiz.filter(item => matchesGrade(item.grades, g));
    const spotList = DB.games.spotMistake.filter(item => matchesGrade(item.grades, g));

    document.getElementById('gamesGradeNote').textContent =
      `🎮 الألعاب التفاعلية المخصصة لـ (${gMeta.name}): ${speedList.length} أسئلة سرعة و ${spotList.length} تحديات صائد الأخطاء`;

    gIdx = 0;
    gScore = 0;

    function drawSpeedRound() {
      const box = document.getElementById('speedGameBox');
      if (!box) return;
      if (!speedList.length) {
        box.innerHTML = '<p>لا توجد أسئلة سرعة لهذا الصف حالياً.</p>';
        return;
      }
      if (gIdx >= speedList.length) {
        box.innerHTML = `
          <div class="rationale-box">
            <h4 style="margin-top:0;">🏆 نتيجتك في تحدي السرعة: ${gScore} من ${speedList.length}</h4>
            <button class="btn btn-primary btn-sm" id="restartSpeedBtn">🔄 إعادة التحدي</button>
          </div>
        `;
        document.getElementById('restartSpeedBtn')?.addEventListener('click', () => {
          gIdx = 0;
          gScore = 0;
          drawSpeedRound();
        });
        return;
      }
      const item = speedList[gIdx];
      box.innerHTML = `
        <div class="q-header"><span class="badge">سؤال ${gIdx + 1} من ${speedList.length}</span></div>
        <p><strong>${escapeHtml(item.q)}</strong></p>
        <div class="options-list">
          ${item.options.map((o, i) => `<button class="option-btn" data-sp-opt="${i}">${escapeHtml(o)}</button>`).join('')}
        </div>
      `;
      box.querySelectorAll('[data-sp-opt]').forEach(btn => {
        btn.addEventListener('click', () => {
          const chosen = Number(btn.getAttribute('data-sp-opt'));
          if (chosen === item.ans) {
            gScore++;
            state.points += 10;
            saveState();
          }
          gIdx++;
          drawSpeedRound();
        });
      });
    }

    drawSpeedRound();

    const spotBox = document.getElementById('spotGameBox');
    spotBox.innerHTML = spotList.map((s, idx) => `
      <div class="q-card">
        <p style="margin-top:0;"><strong>${escapeHtml(s.statement)}</strong></p>
        <div class="options-list">
          ${s.options.map((o, oi) => `<button class="option-btn" data-spot-q="${idx}" data-spot-o="${oi}">${escapeHtml(o)}</button>`).join('')}
        </div>
        <div class="rationale-box" id="sw-${idx}" style="display:none;">💡 ${escapeHtml(s.why)}</div>
      </div>
    `).join('');

    spotBox.querySelectorAll('[data-spot-q]').forEach(btn => {
      btn.addEventListener('click', () => {
        const qIdx = Number(btn.getAttribute('data-spot-q'));
        const oIdx = Number(btn.getAttribute('data-spot-o'));
        const item = spotList[qIdx];
        btn.classList.add(oIdx === item.ans ? 'correct' : 'wrong');
        const whyEl = document.getElementById(`sw-${qIdx}`);
        if (whyEl) whyEl.style.display = 'block';
      });
    });
  }

  // 7. Suggestions (Strict Pre-Moderation & XSS Protection + Sync with Grade)
  function isCleanSuggestion(text) {
    if (!text || text.length < 5 || text.length > 250) return false;
    if (/<[^>]*>/.test(text)) return false;
    if (/(https?:\/\/|www\.|bit\.ly|t\.me|wa\.me)/i.test(text)) return false;
    const blocked = /(كسم|شرموط|عرص|متناك|خول|قحب|زبي|نيك|fuck|shit|porn|sex|casino|bet365)/i;
    return !blocked.test(text);
  }

  let remoteSuggestions = [];

  async function loadRemoteSug() {
    try {
      const res = await fetch(SHEETS_URL, { redirect: 'follow' });
      const data = await res.json();
      if (Array.isArray(data)) {
        remoteSuggestions = data.filter(item => item && isCleanSuggestion(String(item.title || '')));
        renderSug();
      }
    } catch (e) {}
  }

  function renderSug() {
    const all = [...remoteSuggestions, ...DB.initialSuggestions];
    const listEl = document.getElementById("suggestionsList");
    if (!listEl) return;
    listEl.innerHTML = all.map(s => {
      const safeId = escapeHtml(s.id);
      const safeGrade = escapeHtml(s.grade);
      const safeStatus = escapeHtml(s.status);
      const safeTitle = escapeHtml(s.title);
      const v = state.votedIds.includes(s.id);
      const votes = Number(s.votes || 1) + (v ? 1 : 0);
      return `
        <div class="vote-item">
          <div>
            <span class="badge">${safeGrade}</span>
            <span class="badge badge-warn">${safeStatus}</span>
            <h4 style="margin:6px 0 0;">${safeTitle}</h4>
          </div>
          <button class="vote-btn ${v ? "voted" : ""}" data-vote-id="${safeId}">👍 ${votes}</button>
        </div>
      `;
    }).join("");

    listEl.querySelectorAll('[data-vote-id]').forEach(btn => {
      btn.addEventListener('click', () => window.tglVote(btn.getAttribute('data-vote-id')));
    });
  }

  window.tglVote = function (id) {
    const idx = state.votedIds.indexOf(id);
    if (idx >= 0) state.votedIds.splice(idx, 1);
    else state.votedIds.push(id);
    saveState();
    renderSug();
  };

  document.getElementById("addSuggestionForm")?.addEventListener("submit", async e => {
    e.preventDefault();
    const form = e.target;
    const inp = document.getElementById("sugTitleInput");
    const btn = form.querySelector("button[type=submit]");
    const rawTitle = inp.value.replace(/<[^>]*>/g, '').trim();
    const allowedGrades = [
      'المرحلة الابتدائية', 'الأول الإعدادي', 'الثاني الإعدادي',
      'الشهادة الإعدادية', 'الأول الثانوي', 'الثاني الثانوي علمي',
      'الثاني الثانوي أدبي', 'مسار اللغات'
    ];
    const gradeVal = document.getElementById("sugGradeInput").value;
    const grade = allowedGrades.includes(gradeVal) ? gradeVal : 'الثاني الثانوي علمي';

    let notice = document.getElementById("sugModerationNotice");
    if (!notice) {
      notice = document.createElement("div");
      notice.id = "sugModerationNotice";
      notice.className = "rationale-box";
      notice.style.marginTop = "12px";
      form.appendChild(notice);
    }

    const lastSent = Number(localStorage.getItem('azhar_last_sug_ts') || 0);
    if (Date.now() - lastSent < 60000) {
      notice.textContent = "⏳ يرجى الانتظار دقيقة واحدة قبل إرسال مقترح آخر.";
      return;
    }
    if (!isCleanSuggestion(rawTitle)) {
      notice.textContent = "⚠️ يرجى كتابة مقترح تعليمي واضح (من 5 إلى 250 حرفاً) بدون روابط أو رموز غير مناسبة.";
      return;
    }

    if (btn) {
      btn.disabled = true;
      btn.textContent = "⏳ جاري الإرسال للمراجعة...";
    }
    try {
      await fetch(SHEETS_URL, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ date: new Date().toLocaleString("ar-EG"), grade, title: rawTitle })
      });
      localStorage.setItem('azhar_last_sug_ts', String(Date.now()));
    } catch (err) {}

    inp.value = "";
    notice.textContent = "✅ تم استلام مقترحك بنجاح وإرساله للإدارة. لن يظهر في القائمة العامة إلا بعد مراجعته والموافقة عليه.";
    if (btn) {
      btn.disabled = false;
      btn.textContent = "إرسال المقترح للمراجعة";
    }
  });

  // Master Sync Function: Links EVERY section to the active grade
  function syncAllSectionsByGrade() {
    const g = gradeSelect.value;
    state.selectedGrade = g;
    saveState();

    const gMeta = getGradeMeta(g);
    const qCount = ALL_QUESTIONS.filter(q => g === 'all' || q.grade === g).length;
    const mmCount = DB.mindMaps.filter(b => matchesGrade(b.grades, g)).length;
    const audioCount = DB.readingPassages.filter(p => matchesGrade(p.grades, g)).length;
    const mistakeCount = DB.commonMistakes.filter(m => matchesGrade(m.grades, g)).length +
                         DB.infographics.filter(i => matchesGrade(i.grades, g)).length;
    const gameCount = DB.games.speedQuiz.filter(x => matchesGrade(x.grades, g)).length +
                      DB.games.spotMistake.filter(x => matchesGrade(x.grades, g)).length;

    let labCount = 0;
    document.querySelectorAll('#labsContainer .lab-card').forEach(card => {
      const labGrades = (card.getAttribute('data-lab-grades') || '').split(',').map(s => s.trim());
      if (g === 'all' || labGrades.includes(g)) labCount++;
    });

    // Update top tab badges
    document.getElementById('cnt-exams').textContent = qCount;
    document.getElementById('cnt-mindmaps').textContent = mmCount;
    document.getElementById('cnt-labs').textContent = labCount;
    document.getElementById('cnt-audio').textContent = audioCount;
    document.getElementById('cnt-mistakes').textContent = mistakeCount;
    document.getElementById('cnt-games').textContent = gameCount;

    // Update summary pills in global bar
    document.getElementById('gradeSummaryPills').innerHTML = `
      <span class="badge">📝 ${qCount} أسئلة</span>
      <span class="badge badge-info">🌳 ${mmCount} خرائط</span>
      <span class="badge badge-warn">💡 ${mistakeCount} قواعد وأخطاء</span>
    `;

    // Sync suggestion grade dropdown with selected grade
    const sugGradeSelect = document.getElementById('sugGradeInput');
    const gradeToSugMap = {
      'prim-3-6': 'المرحلة الابتدائية',
      'prep-1': 'الأول الإعدادي',
      'prep-2': 'الثاني الإعدادي',
      'prep-3': 'الشهادة الإعدادية',
      'sec-1': 'الأول الثانوي',
      'sec-2-sci': 'الثاني الثانوي علمي',
      'sec-2-lit': 'الثاني الثانوي أدبي',
      'lang-track': 'مسار اللغات'
    };
    if (sugGradeSelect && gradeToSugMap[g]) {
      sugGradeSelect.value = gradeToSugMap[g];
    }

    // Re-render ALL 7 sections
    updateSubjectOptions();
    startExamSession();
    renderMindMaps();
    renderLabsVisibility();
    renderAudioPassages();
    renderMistakesAndInfographics();
    renderGames();
  }

  gradeSelect.addEventListener('change', () => {
    showAllLabsOverride = false;
    syncAllSectionsByGrade();
  });

  // Initial Boot
  updateHeaderStats();
  syncAllSectionsByGrade();
  renderSug();
  loadRemoteSug();

  // Shared Visitor Counter (14,820+ baseline)
  async function syncVisitorsCounter() {
    const el = document.getElementById('visitorCount');
    if (!el) return;
    const cached = Math.max(14820, Number(localStorage.getItem('azhar_last_visitors') || 0));
    if (cached > 0) el.textContent = cached.toLocaleString('ar-EG');
    const isNewSession = !sessionStorage.getItem('azhar_v4_real_counted');
    try {
      const res = await fetch(`${SHEETS_URL}?action=visit&inc=${isNewSession ? '1' : '0'}`, { redirect: 'follow' });
      const data = await res.json();
      if (data && typeof data.visitors === 'number') {
        if (isNewSession) sessionStorage.setItem('azhar_v4_real_counted', '1');
        localStorage.setItem('azhar_last_visitors', String(data.visitors));
        el.textContent = data.visitors.toLocaleString('ar-EG');
        return;
      }
    } catch (e) {}
    let fallback = cached;
    if (isNewSession) {
      fallback += 1;
      sessionStorage.setItem('azhar_v4_real_counted', '1');
      localStorage.setItem('azhar_last_visitors', String(fallback));
    }
    el.textContent = (fallback || 14820).toLocaleString('ar-EG');
  }
  syncVisitorsCounter();
})();
