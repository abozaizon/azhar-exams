
let currentMode = 'practice';
let timerSeconds = 45 * 60;
let timerInterval = null;
let examSubmitted = false;

function initExam(questions, durationMinutes) {
  timerSeconds = (durationMinutes || 45) * 60;
  renderQuestions(questions);
  updateTimerDisplay();
}

function setExamMode(mode, questions) {
  currentMode = mode;
  examSubmitted = false;
  document.getElementById('btn-mode-practice').classList.toggle('active', mode === 'practice');
  document.getElementById('btn-mode-exam').classList.toggle('active', mode === 'exam');
  document.getElementById('result-panel').style.display = 'none';
  if (timerInterval) clearInterval(timerInterval);
  if (mode === 'exam') {
    timerSeconds = 45 * 60;
    timerInterval = setInterval(() => {
      if (timerSeconds > 0 && !examSubmitted) {
        timerSeconds--;
        updateTimerDisplay();
      } else if (timerSeconds === 0 && !examSubmitted) {
        submitExam(questions);
      }
    }, 1000);
  }
  updateTimerDisplay();
  renderQuestions(questions);
}

function updateTimerDisplay() {
  const el = document.getElementById('timer-display');
  if (!el) return;
  const m = Math.floor(timerSeconds / 60).toString().padStart(2, '0');
  const s = (timerSeconds % 60).toString().padStart(2, '0');
  el.textContent = currentMode === 'exam' ? `⏱️ الوقت المتبقي: ${m}:${s}` : '🟢 وضع التدريب الفوري (تصحيح مباشر)';
}

function renderQuestions(questions) {
  const container = document.getElementById('questions-container');
  container.innerHTML = '';
  questions.forEach((q, idx) => {
    const card = document.createElement('div');
    card.className = 'q-card';
    card.id = `q-card-${idx}`;

    let enBlock = q.en ? `<div class="q-en">${q.en}</div>` : '';
    let optsHtml = q.options.map((opt, oIdx) => `
      <label class="opt-label" id="opt-${idx}-${oIdx}">
        <input type="radio" name="q_${idx}" value="${oIdx}" onchange="handleSelect(${idx}, ${oIdx})">
        <span>${opt}</span>
      </label>
    `).join('');

    card.innerHTML = `
      <div class="q-header">
        <span class="q-num">السؤال ${idx + 1} من ${questions.length}</span>
        <span class="q-topic">${q.topic || 'منهج الأزهر 2026 — تحديث v3.1'}</span>
      </div>
      <div class="q-text">${q.q}</div>
      ${enBlock}
      <div class="options-list">${optsHtml}</div>
      <div class="explanation-box" id="exp-${idx}">
        <strong>💡 التوضيح والقاعدة:</strong> ${q.explanation}
      </div>
    `;
    container.appendChild(card);
  });
}

function handleSelect(qIdx, oIdx) {
  if (currentMode === 'practice') {
    const q = window.EXAM_QUESTIONS[qIdx];
    q.options.forEach((_, i) => {
      const lbl = document.getElementById(`opt-${qIdx}-${i}`);
      lbl.classList.remove('correct', 'wrong');
      if (i === q.answer) lbl.classList.add('correct');
      else if (i === oIdx && oIdx !== q.answer) lbl.classList.add('wrong');
    });
    document.getElementById(`exp-${qIdx}`).classList.add('visible');
  }
}

function submitExam(questions) {
  if (examSubmitted) return;
  examSubmitted = true;
  if (timerInterval) clearInterval(timerInterval);

  let score = 0;
  let unanswered = 0;
  questions.forEach((q, idx) => {
    const selected = document.querySelector(`input[name="q_${idx}"]:checked`);
    const chosen = selected ? parseInt(selected.value, 10) : -1;
    if (chosen === -1) unanswered++;
    if (chosen === q.answer) score++;

    q.options.forEach((_, i) => {
      const lbl = document.getElementById(`opt-${idx}-${i}`);
      lbl.classList.remove('correct', 'wrong');
      if (i === q.answer) lbl.classList.add('correct');
      else if (i === chosen && chosen !== q.answer) lbl.classList.add('wrong');
    });
    document.getElementById(`exp-${idx}`).classList.add('visible');
  });

  const total = questions.length;
  const pct = Math.round((score / total) * 100);
  let gradeText = pct >= 90 ? 'ممتاز مع مرتبة الشرف 🌟' :
                  pct >= 75 ? 'جيد جداً 👏' :
                  pct >= 60 ? 'جيد 👍' : 'يحتاج إلى مراجعة إضافية 📖';

  const studentName = (document.getElementById('student-name').value || '').trim() || 'طالب/ة الأزهر الشريف';
  const examTitle = document.title;
  const today = new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
  let historySaved = false;

  try {
    const history = JSON.parse(localStorage.getItem('azhar-exam-results-v1') || '[]');
    if (!Array.isArray(history)) throw new Error('سجل النتائج ليس قائمة صالحة');
    history.unshift({ title: examTitle, score, total, pct, date: new Date().toISOString() });
    localStorage.setItem('azhar-exam-results-v1', JSON.stringify(history.slice(0, 100)));
    historySaved = true;
  } catch (error) {
    console.error('تعذر حفظ نتيجة الامتحان على هذا الجهاز.', error);
  }

  const panel = document.getElementById('result-panel');
  panel.style.display = 'block';
  panel.innerHTML = `
    <h3>📊 نتيجة التقييم النهائي</h3>
    <p style="font-size:1.15rem; margin:0.5rem 0;">حصلت على <strong>${score}</strong> من <strong>${total}</strong> (${pct}%) — التقدير: <strong>${gradeText}</strong></p>
    <p class="${historySaved ? 'history-saved' : 'history-save-error'}">${historySaved ? 'تم حفظ النتيجة على هذا الجهاز فقط.' : 'تعذر حفظ النتيجة على هذا الجهاز؛ يمكنك متابعة عرضها وطباعتها.'}</p>
    ${unanswered > 0 ? `<p style="color:#dc2626; font-size:0.9rem;">تنبيه: يوجد ${unanswered} سؤال لم يتم اختيار إجابة له.</p>` : ''}
    <div class="certificate" id="printable-cert">
      <div style="color:#0f5132; font-weight:800; font-size:1.05rem;">الأزهر الشريف — بوابة الامتحانات التفاعلية 2026 (v3.1)</div>
      <h2>شهادة تقدير وتفوق</h2>
      <p>تُمنح هذه الشهادة للطالب / الطالبة:</p>
      <div class="cert-name">${studentName}</div>
      <p>لاجتياز اختبار: <strong>${examTitle}</strong></p>
      <p>بدرجة <strong>${score} / ${total} (${pct}%)</strong> — بتقدير عام: <strong>${gradeText}</strong></p>
      <p style="font-size:0.85rem; color:#64748b; margin-top:0.8rem;">تاريخ الإصدار: ${today} | منصة abozaizon.github.io/azhar-exams</p>
    </div>
    <div style="margin-top:1rem; display:flex; gap:0.7rem; justify-content:center; flex-wrap:wrap;" class="no-print">
      <button class="btn btn-primary" style="max-width:220px;" onclick="window.print()">🖨️ طباعة / حفظ الشهادة PDF</button>
      <button class="btn btn-outline" onclick="setExamMode('practice', window.EXAM_QUESTIONS)">🔄 إعادة الاختبار</button>
    </div>
  `;
  panel.scrollIntoView({ behavior: 'smooth' });
}
