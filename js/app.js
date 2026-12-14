(function () {
  const DB = window.AZHAR_DB;
  if (!DB) return;
  const SHEETS_URL = "https://script.google.com/macros/s/AKfycbznzuNsliAjgYpBVna9eZRkbj-Z6vJbA_2J3O8t7pMM_sJf5fk74p1LsEaAhjXzfvOx-g/exec";
  const STORAGE_KEY = 'azhar_portal_v4_state';
  let state = Object.assign({ solvedTotal: 0, correctTotal: 0, points: 0, darkMode: false, votedIds: [], customSuggestions: [] }, JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'));
  
  function saveState() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); updateHeaderStats();
 }
  function updateHeaderStats() {
    
    document.getElementById('solvedCount').textContent = state.solvedTotal.toLocaleString('ar-EG');
    const acc = state.solvedTotal > 0 ? Math.round((state.correctTotal / state.solvedTotal) * 100) : 100;
    document.getElementById('accuracyRate').textContent = acc + '%';
    document.getElementById('studentPoints').textContent = state.points.toLocaleString('ar-EG');
  }
  if (state.darkMode) document.body.classList.add('dark-mode');
  document.getElementById('toggleThemeBtn')?.addEventListener('click', () => { state.darkMode = !state.darkMode; document.body.classList.toggle('dark-mode', state.darkMode); saveState(); });
  document.querySelectorAll('.nav-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.nav-tab').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.section-panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(btn.dataset.target)?.classList.add('active');
    });
  });
  window.speakText = function (text, lang = 'ar-SA', rate = 0.95) {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text); u.lang = lang; u.rate = rate;
    window.speechSynthesis.speak(u);
  };
  const ALL_QUESTIONS = [...DB.questions];
  const gradeSelect = document.getElementById('gradeSelect');
  const subjectSelect = document.getElementById('subjectSelect');
  const periodSelect = document.getElementById('periodSelect');
  const modeSelect = document.getElementById('modeSelect');
  DB.grades.forEach(g => { const o = document.createElement('option'); o.value = g.id; o.textContent = g.name; gradeSelect.appendChild(o); });
  gradeSelect.value = 'sec-2-sci';
  function updateSubjectOptions() {
    const g = gradeSelect.value;
    const subjects = [...new Set(ALL_QUESTIONS.filter(q => g === 'all' || q.grade === g).map(q => q.subject))];
    subjectSelect.innerHTML = '<option value="all">جميع المواد المقررة</option>' + subjects.map(s => `<option value="${s}">${s}</option>`).join('');
    const banner = document.getElementById('curriculumBanner');
    if (g === 'sec-2-sci') { banner.style.display = 'block'; banner.innerHTML = '<strong>تنبيه تحديث منهج الأزهر 2026–2027 (الثاني الثانوي علمي):</strong> تم إدراج مادة <b>التاريخ</b> ضمن مقررات القسم العلمي ولا توجد مادة أحياء.'; }
    else { banner.style.display = 'none'; }
    const filtered = DB.directModels.filter(m => g === 'all' || m.grade === g);
    document.getElementById('directModelsGrid').innerHTML = filtered.map(m => `<div class="model-link-card"><div><span class="badge">${m.period}</span><h4 style="margin:8px 0 4px;">${m.title}</h4><small>${m.questionsCount} سؤالاً بأسباب الإجابات</small></div><button class="btn btn-primary btn-sm" onclick="window.launchDirectModel('${m.grade}')">بدء المراجعة المباشرة ←</button></div>`).join('');
  }
  window.launchDirectModel = function (g) { gradeSelect.value = g; updateSubjectOptions(); startExamSession(); };
  let timerInterval = null, currentExamQuestions = [], userAnswers = {};
  function startExamSession() {
    clearInterval(timerInterval);
    const g = gradeSelect.value, sub = subjectSelect.value, mode = modeSelect.value;
    currentExamQuestions = ALL_QUESTIONS.filter(q => (g === 'all' || q.grade === g) && (sub === 'all' || q.subject === sub));
    if (!currentExamQuestions.length) currentExamQuestions = ALL_QUESTIONS;
    userAnswers = {};
    document.getElementById('examSummaryBox').style.display = 'none';
    const timerBox = document.getElementById('examTimerBox');
    if (mode === 'simulation') {
      let sec = currentExamQuestions.length * 90;
      timerBox.style.display = 'flex';
      timerInterval = setInterval(() => {
        sec--;
        document.getElementById('timerText').textContent = `${String(Math.floor(sec/60)).padStart(2,'0')}:${String(sec%60).padStart(2,'0')}`;
        if (sec <= 0) { clearInterval(timerInterval); gradeSimulationExam(); }
      }, 1000);
    } else { timerBox.style.display = 'none'; }
    document.getElementById('examWorkspace').innerHTML = currentExamQuestions.map((q, idx) => `
      <div class="q-card ${q.ltr ? 'ltr-text' : ''}">
        <div class="q-header"><div><span class="badge">سؤال ${idx+1}/${currentExamQuestions.length}</span> <span class="badge badge-warn">${q.subject}</span></div>
        <button class="btn btn-outline btn-sm" onclick="window.speakText('${q.question.replace(/'/g,"")}', '${q.ltr?'en-US':'ar-SA'}')">🔊 استمع</button></div>
        <div class="q-text">${q.question}</div>
        <div class="options-list">${q.options.map((opt, oi) => `<button class="option-btn" id="opt-${idx}-${oi}" onclick="window.selectOption(${idx},${oi})"><span>${opt}</span><span id="st-${idx}-${oi}"></span></button>`).join('')}</div>
        <div class="rationale-box" id="rat-${idx}" style="display:none;"><strong>💡 سبب الإجابة:</strong> ${q.rationale}</div>
      </div>
    `).join('') + (mode === 'simulation' ? `<button class="btn btn-accent" style="width:100%;" onclick="window.gradeSimulationExam()">تسليم الامتحان وعرض النتيجة</button>` : '');
  }
  window.selectOption = function (qi, oi) {
    const q = currentExamQuestions[qi];
    if (modeSelect.value === 'training') {
      if (userAnswers[qi] !== undefined) return;
      userAnswers[qi] = oi;
      state.solvedTotal++; if (oi === q.answer) { state.correctTotal++; state.points += 10; } saveState();
      q.options.forEach((_, i) => {
        const b = document.getElementById(`opt-${qi}-${i}`); b.disabled = true;
        if (i === q.answer) { b.classList.add('correct'); document.getElementById(`st-${qi}-${i}`).textContent = '✅ الصواب'; }
        else if (i === oi) { b.classList.add('wrong'); document.getElementById(`st-${qi}-${i}`).textContent = '❌ إجابتك'; }
      });
      document.getElementById(`rat-${qi}`).style.display = 'block';
    } else {
      userAnswers[qi] = oi;
      q.options.forEach((_, i) => document.getElementById(`opt-${qi}-${i}`).classList.toggle('selected', i === oi));
    }
  };
  window.gradeSimulationExam = function () {
    clearInterval(timerInterval);
    let score = 0;
    currentExamQuestions.forEach((q, qi) => {
      if (userAnswers[qi] === q.answer) score++;
      q.options.forEach((_, i) => {
        const b = document.getElementById(`opt-${qi}-${i}`); b.disabled = true; b.classList.remove('selected');
        if (i === q.answer) b.classList.add('correct');
        else if (i === userAnswers[qi]) b.classList.add('wrong');
      });
      document.getElementById(`rat-${qi}`).style.display = 'block';
    });
    const box = document.getElementById('examSummaryBox'); box.style.display = 'block';
    box.innerHTML = `<h3 style="margin-top:0;">📊 النتيجة: ${score} من ${currentExamQuestions.length} (${Math.round((score/currentExamQuestions.length)*100)}%)</h3>`;
  };
  gradeSelect.addEventListener('change', () => { updateSubjectOptions(); startExamSession(); });
  subjectSelect.addEventListener('change', startExamSession);
  modeSelect.addEventListener('change', startExamSession);
  document.getElementById('startExamBtn').addEventListener('click', startExamSession);

  // Mind Maps
  document.getElementById('mindMapContainer').innerHTML = '<ul class="tree-root">' + DB.mindMaps.map((b, bi) => `
    <li class="tree-node"><button class="tree-toggle" onclick="const e=document.getElementById('br-${bi}');e.style.display=e.style.display==='none'?'block':'none'">${b.icon} ${b.branch}</button>
    <ul class="tree-children" id="br-${bi}">${b.children.map(c => `<li class="tree-node"><strong>🌿 ${c.title}</strong>${c.items.map(it => `<div class="tree-leaf">🔹 ${it}</div>`).join('')}</li>`).join('')}</ul></li>
  `).join('') + '</ul>';

  // Virtual Labs (Snell's Law)
  function drawSnell() {
    const c = document.getElementById('snellCanvas'); if (!c) return;
    const ctx = c.getContext('2d'), w = c.width, h = c.height, cx = w/2, cy = h/2;
    const t1 = parseFloat(document.getElementById('incAngleSlider').value), n1 = parseFloat(document.getElementById('n1Slider').value), n2 = parseFloat(document.getElementById('n2Slider').value);
    ctx.clearRect(0,0,w,h); ctx.fillStyle='#0f172a'; ctx.fillRect(0,0,w,cy); ctx.fillStyle='#1e293b'; ctx.fillRect(0,cy,w,cy);
    ctx.strokeStyle='#64748b'; ctx.beginPath(); ctx.moveTo(0,cy); ctx.lineTo(w,cy); ctx.stroke();
    const r1 = t1*Math.PI/180, len = 130;
    ctx.strokeStyle='#38bdf8'; ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(cx-len*Math.sin(r1), cy-len*Math.cos(r1)); ctx.lineTo(cx,cy); ctx.stroke();
    const s2 = (n1*Math.sin(r1))/n2;
    if (s2 > 1) {
      ctx.strokeStyle='#f59e0b'; ctx.beginPath(); ctx.moveTo(cx,cy); ctx.lineTo(cx+len*Math.sin(r1), cy-len*Math.cos(r1)); ctx.stroke();
      document.getElementById('snellReadout').textContent = `⚠️ انعكاس كلي داخلي! زاوية السقوط (${t1}°) أكبر من الزاوية الحرجة.`;
    } else {
      const r2 = Math.asin(s2);
      ctx.strokeStyle='#10b981'; ctx.beginPath(); ctx.moveTo(cx,cy); ctx.lineTo(cx+len*Math.sin(r2), cy+len*Math.cos(r2)); ctx.stroke();
      document.getElementById('snellReadout').textContent = `✅ زاوية السقوط θ₁=${t1}° ⇐ زاوية الانكسار θ₂=${(r2*180/Math.PI).toFixed(1)}°`;
    }
  }
  ['incAngleSlider','n1Slider','n2Slider'].forEach(id => document.getElementById(id)?.addEventListener('input', drawSnell));
  drawSnell();

  // Audio Studio
  document.getElementById('readingPassagesList').innerHTML = DB.readingPassages.map(p => `<div class="card" style="background:var(--surface-alt);"><div class="q-header"><h4 style="margin:0;">${p.title}</h4><button class="btn btn-primary btn-sm" onclick="window.speakText('${p.text.replace(/'/g,"")}', '${p.lang}')">🔊 استمع</button></div><p class="${p.lang!=='ar-SA'?'ltr-text':''}">${p.text}</p></div>`).join('');
  document.getElementById('speakCustomBtn')?.addEventListener('click', () => { const t = document.getElementById('customTtsInput').value.trim(); if (t) window.speakText(t, document.getElementById('customTtsLang').value); });

  // Mistakes & Infographics
  document.getElementById('commonMistakesGrid').innerHTML = DB.commonMistakes.map(m => `<div class="mistake-card"><div class="mistake-wrong">❌ خطأ (${m.subject}): ${m.wrong}</div><div class="mistake-right">✅ الصواب: ${m.right}</div><div class="mistake-why">${m.why}</div></div>`).join('');
  document.getElementById('infographicsGrid').innerHTML = DB.infographics.map(i => `<div class="infographic-card"><h4 style="margin-top:0;">${i.title}</h4>${i.steps.map((s,idx)=>`<div class="info-step"><span class="info-num">${idx+1}</span><span>${s}</span></div>`).join('')}</div>`).join('');

  // Games
  let gIdx = 0, gScore = 0;
  function renderSpeed() {
    const box = document.getElementById('speedGameBox'), list = DB.games.speedQuiz;
    if (gIdx >= list.length) { box.innerHTML = `<div class="rationale-box"><h4>🏆 نتيجتك: ${gScore}/${list.length}</h4><button class="btn btn-primary btn-sm" onclick="gIdx=0;gScore=0;(${renderSpeed})()">إعادة</button></div>`; return; }
    const item = list[gIdx];
    box.innerHTML = `<p><strong>${item.q}</strong></p><div class="options-list">${item.options.map((o,i)=>`<button class="option-btn" onclick="window.ansSp(${i})">${o}</button>`).join('')}</div>`;
  }
  window.ansSp = function(i) { if (i === DB.games.speedQuiz[gIdx].ans) { gScore++; state.points+=10; saveState(); } gIdx++; renderSpeed(); };
  renderSpeed();
  document.getElementById('spotGameBox').innerHTML = DB.games.spotMistake.map((s, idx) => `<div class="q-card"><p><strong>${s.statement}</strong></p><div class="options-list">${s.options.map((o,oi)=>`<button class="option-btn" onclick="this.classList.add(${oi===s.ans}?'correct':'wrong');document.getElementById('sw-${idx}').style.display='block'">${o}</button>`).join('')}</div><div class="rationale-box" id="sw-${idx}" style="display:none;">💡 ${s.why}</div></div>`).join('');

  // Suggestions (Strict Pre-Moderation & XSS Protection)
  function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }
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
    // Only approved suggestions from Google Sheets + curated initialSuggestions are rendered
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
      return `<div class="vote-item"><div><span class="badge">${safeGrade}</span> <span class="badge badge-warn">${safeStatus}</span><h4 style="margin:6px 0 0;">${safeTitle}</h4></div><button class="vote-btn ${v ? "voted" : ""}" data-vote-id="${safeId}">👍 ${votes}</button></div>`;
    }).join("");
    listEl.querySelectorAll('[data-vote-id]').forEach(btn => {
      btn.addEventListener('click', () => window.tglVote(btn.getAttribute('data-vote-id')));
    });
  }
  window.tglVote = function(id) {
    const idx = state.votedIds.indexOf(id);
    if (idx >= 0) state.votedIds.splice(idx, 1); else state.votedIds.push(id);
    saveState(); renderSug();
  };
  document.getElementById("addSuggestionForm")?.addEventListener("submit", async e => {
    e.preventDefault();
    const form = e.target;
    const inp = document.getElementById("sugTitleInput");
    const btn = form.querySelector("button[type=submit]");
    const rawTitle = inp.value.replace(/<[^>]*>/g, '').trim();
    const allowedGrades = ['الابتدائية', 'الإعدادية', 'الثانوية'];
    const gradeVal = document.getElementById("sugGradeInput").value;
    const grade = allowedGrades.includes(gradeVal) ? gradeVal : 'الثانوية';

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

    if (btn) { btn.disabled = true; btn.textContent = "⏳ جاري الإرسال للمراجعة..."; }
    try {
      await fetch(SHEETS_URL, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ date: new Date().toLocaleString("ar-EG"), grade, title: rawTitle })
      });
      localStorage.setItem('azhar_last_sug_ts', String(Date.now()));
    } catch (err) {}

    // Never render unapproved suggestions in the public list
    state.customSuggestions = [];
    saveState();
    inp.value = "";
    notice.textContent = "✅ تم استلام مقترحك بنجاح وإرساله للإدارة. لن يظهر في القائمة العامة إلا بعد مراجعته والموافقة عليه.";
    if (btn) {
      btn.disabled = false;
      btn.textContent = "إرسال المقترح";
    }
  });

  updateHeaderStats(); updateSubjectOptions(); startExamSession(); renderSug(); loadRemoteSug();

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
