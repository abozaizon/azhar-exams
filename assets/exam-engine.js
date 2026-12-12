let currentMode = 'practice';
let timerSeconds = 45 * 60;
let examDurationSeconds = 45 * 60;
let timerInterval = null;
let examSubmitted = false;
let showArTrans = true;
let essayEvaluations = {};

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function toggleArTranslations(btn) {
  showArTrans = !showArTrans;
  document.querySelectorAll('.q-ar-trans').forEach(el => {
    el.classList.toggle('hidden-trans', !showArTrans);
  });
  if (btn) {
    btn.textContent = showArTrans ? '👁️ إخفاء الترجمة العربية المساعدة' : '🌐 إظهار الترجمة العربية المساعدة';
  }
}

function initExam(questions, durationMinutes) {
  const duration = Number(durationMinutes);
  examDurationSeconds = Number.isFinite(duration) && duration > 0
    ? Math.ceil(duration * 60)
    : 45 * 60;
  timerSeconds = examDurationSeconds;
  shuffleQuestionOptions(questions);
  configureQuestionFormats(questions);
  renderQuestions(questions);
  updateTimerDisplay();
}

function configureQuestionFormats(questions) {
  const formats = ['choice', 'true-false', 'fill', 'essay'];
  const path = window.location.pathname;
  const offset = [...path].reduce((sum, char) => sum + char.charCodeAt(0), 0) % formats.length;

  questions.forEach((question, index) => {
    if (question.sourceType) {
      const sourceFormats = { mcq: 'choice', tf: 'true-false', term: 'fill', essay: 'essay' };
      question.type = sourceFormats[question.sourceType];
      if (!question.type) throw new Error(`نوع سؤال غير مدعوم: ${question.sourceType}`);
      question.explanation = question.reason;
      question.reference = question.ref;
      if (question.type === 'true-false') question.statement = question.q;
      if (question.type === 'fill' || question.type === 'essay') {
        question.expectedAnswer = question.modelAnswer;
      }
      return;
    }

    const correctAnswer = question.options[question.answer];
    question.type = formats[(index + offset) % formats.length];

    if (question.type === 'true-false') {
      const isTrue = Math.floor((index + offset) / formats.length) % 2 === 0;
      const statementAnswer = isTrue
        ? correctAnswer
        : question.options.find((_, optionIndex) => optionIndex !== question.answer);
      question.statement = `إجابة السؤال «${question.q}» هي «${statementAnswer}».`;
      question.options = ['صواب', 'خطأ'];
      question.answer = isTrue ? 0 : 1;
    } else if (question.type === 'fill' || question.type === 'essay') {
      question.expectedAnswer = correctAnswer;
    }
  });
}

function shuffleQuestionOptions(questions) {
  const answerableQuestions = questions.filter(question =>
    Array.isArray(question.options) && question.options.length > 1 && Number.isInteger(question.answer)
  );
  if (answerableQuestions.length === 0) return;

  const minOptionCount = Math.min(...answerableQuestions.map(question => question.options.length));
  const positionOffset = Math.floor(Math.random() * minOptionCount);

  answerableQuestions.forEach((question, index) => {
    const correctOption = question.options[question.answer];
    const options = question.options.filter((_, optionIndex) => optionIndex !== question.answer);
    for (let i = options.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [options[i], options[j]] = [options[j], options[i]];
    }

    question.answer = (index + positionOffset) % question.options.length;
    options.splice(question.answer, 0, correctOption);
    question.options = options;
  });
}

function setExamMode(mode, questions) {
  currentMode = mode;
  examSubmitted = false;
  essayEvaluations = {};
  document.getElementById('btn-mode-practice').classList.toggle('active', mode === 'practice');
  document.getElementById('btn-mode-exam').classList.toggle('active', mode === 'exam');
  document.getElementById('result-panel').style.display = 'none';
  if (timerInterval) clearInterval(timerInterval);
  if (mode === 'exam') {
    timerSeconds = examDurationSeconds;
    timerInterval = setInterval(() => {
      if (timerSeconds > 0 && !examSubmitted) {
        timerSeconds--;
        updateTimerDisplay();
        if (timerSeconds === 0) submitExam(questions);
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
    const renderText = value => q.sourceType ? escapeHtml(value) : value;

    const isLtr = Boolean(q.ltr);
    const qTextClass = isLtr ? 'q-en-primary' : 'q-text';
    const optClass = isLtr ? 'opt-label opt-ltr' : 'opt-label';
    const enBlock = q.en ? `<div class="q-en">${renderText(q.en)}</div>` : '';
    const arTransBlock = q.ar_trans ? `<div class="q-ar-trans ${showArTrans ? '' : 'hidden-trans'}"><strong>ترجمة الفهم:</strong> ${renderText(q.ar_trans)}</div>` : '';
    const typeLabels = {
      choice: 'اختيار من متعدد',
      'true-false': 'صواب أو خطأ',
      fill: 'أكمل / إجابة قصيرة',
      essay: 'سؤال مقالي'
    };
    const questionText = renderText(q.type === 'true-false' ? q.statement : q.q);
    const explanationText = renderText(q.explanation);
    const expectedAnswer = renderText(q.expectedAnswer);
    const explanation = q.type === 'essay'
      ? `<strong>💡 معيار الإجابة:</strong> ${explanationText}<p><strong>إجابة مقترحة:</strong> ${expectedAnswer}</p>`
      : q.type === 'fill'
        ? `<strong>💡 الإجابة الصحيحة:</strong> ${expectedAnswer}<p>${explanationText}</p>`
        : `<strong>💡 ${q.type === 'true-false' ? 'الإجابة الصحيحة' : 'التوضيح والقاعدة'}:</strong> ${q.type === 'true-false' ? renderText(q.options[q.answer]) : explanationText}`;

    let responseHtml = '';
    if (q.type === 'choice' || q.type === 'true-false') {
      const optsHtml = q.options.map((opt, oIdx) => `
        <label class="${optClass}" id="opt-${idx}-${oIdx}">
          <input type="radio" name="q_${idx}" value="${oIdx}" onchange="handleSelect(${idx}, ${oIdx})">
          <span>${renderText(opt)}</span>
        </label>
      `).join('');
      responseHtml = `<div class="options-list">${optsHtml}</div>`;
    } else if (q.type === 'fill') {
      responseHtml = `
        <div class="short-answer">
          <label for="answer-${idx}">اكتب إجابتك باختصار:</label>
          <div class="short-answer-controls">
            <input id="answer-${idx}" class="answer-input" type="text" autocomplete="off">
            ${currentMode === 'practice' ? `<button type="button" class="btn btn-outline" onclick="checkShortAnswer(${idx})">تحقق</button>` : ''}
          </div>
        </div>
      `;
    } else {
      const evaluationDisplay = currentMode === 'exam' ? 'flex' : 'none';
      responseHtml = `
        <div class="essay-answer">
          <label for="essay-${idx}">اكتب إجابتك:</label>
          <textarea id="essay-${idx}" class="essay-input" rows="4"></textarea>
          ${currentMode === 'practice' ? `
            <button type="button" class="btn btn-outline" onclick="revealEssayAnswer(${idx})">عرض الإجابة المقترحة</button>
          ` : ''}
          <div class="self-eval" id="self-eval-${idx}" style="display:${evaluationDisplay}">
            <span>قيّم إجابتك:</span>
            <button type="button" class="eval-btn" onclick="evaluateEssay(${idx}, true)">إجابتي كاملة</button>
            <button type="button" class="eval-btn" onclick="evaluateEssay(${idx}, false)">إجابتي تحتاج مراجعة</button>
          </div>
          <div class="model-answer" id="model-answer-${idx}" hidden>
            <strong>إجابة مقترحة:</strong> ${expectedAnswer}
          </div>
        </div>
      `;
    }

    card.innerHTML = `
      <div class="q-header">
        <span class="q-num">السؤال ${idx + 1} من ${questions.length}</span>
        <span class="q-topic">${renderText(q.topic || 'منهج الأزهر 2026')}</span>
      </div>
      <span class="q-type">${typeLabels[q.type]}</span>
      <div class="${qTextClass}">${questionText}</div>
      ${enBlock}
      ${arTransBlock}
      ${responseHtml}
      <div class="explanation-box" id="exp-${idx}">
        ${explanation}
        ${q.reference ? `<p class="q-reference"><strong>مرجع السؤال:</strong> ${renderText(q.reference)}</p>` : ''}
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

function normalizeAnswer(value) {
  return String(value)
    .normalize('NFKC')
    .toLocaleLowerCase('ar')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/[\s.,،؛:!?؟]+/g, '');
}

function checkShortAnswer(qIdx) {
  if (currentMode !== 'practice') return;
  const question = window.EXAM_QUESTIONS[qIdx];
  const input = document.getElementById(`answer-${qIdx}`);
  const answeredCorrectly = normalizeAnswer(input.value) === normalizeAnswer(question.expectedAnswer);
  const card = document.getElementById(`q-card-${qIdx}`);
  card.classList.toggle('answered-correct', answeredCorrectly);
  card.classList.toggle('answered-wrong', !answeredCorrectly && input.value.trim() !== '');
  document.getElementById(`exp-${qIdx}`).classList.add('visible');
}

function revealEssayAnswer(qIdx) {
  document.getElementById(`model-answer-${qIdx}`).hidden = false;
  document.getElementById(`self-eval-${qIdx}`).style.display = 'flex';
}

function evaluateEssay(qIdx, isCorrect) {
  if (!document.getElementById(`essay-${qIdx}`).value.trim()) return;
  essayEvaluations[qIdx] = isCorrect;
  const buttons = document.querySelectorAll(`#self-eval-${qIdx} .eval-btn`);
  buttons.forEach((button, index) => {
    button.classList.toggle('active', index === (isCorrect ? 0 : 1));
  });
}

function submitExam(questions) {
  if (examSubmitted) return;
  examSubmitted = true;
  if (timerInterval) clearInterval(timerInterval);

  let score = 0;
  let unanswered = 0;
  let ungraded = 0;
  questions.forEach((q, idx) => {
    const card = document.getElementById(`q-card-${idx}`);
    let answered = false;
    let correct = false;

    if (q.type === 'choice' || q.type === 'true-false') {
      const selected = document.querySelector(`input[name="q_${idx}"]:checked`);
      const chosen = selected ? parseInt(selected.value, 10) : -1;
      answered = chosen !== -1;
      correct = chosen === q.answer;
      q.options.forEach((_, optionIndex) => {
        const label = document.getElementById(`opt-${idx}-${optionIndex}`);
        label.classList.remove('correct', 'wrong');
        if (optionIndex === q.answer) label.classList.add('correct');
        else if (optionIndex === chosen) label.classList.add('wrong');
      });
    } else if (q.type === 'fill') {
      const value = document.getElementById(`answer-${idx}`).value;
      answered = value.trim() !== '';
      correct = answered && normalizeAnswer(value) === normalizeAnswer(q.expectedAnswer);
    } else {
      const value = document.getElementById(`essay-${idx}`).value;
      answered = value.trim() !== '';
      if (answered && essayEvaluations[idx] === undefined) ungraded++;
      correct = answered && essayEvaluations[idx] === true;
      document.getElementById(`model-answer-${idx}`).hidden = false;
    }

    if (!answered) unanswered++;
    if (correct) score++;
    card.querySelectorAll('input, textarea, button').forEach(control => {
      control.disabled = true;
    });
    card.classList.toggle('answered-correct', answered && correct);
    card.classList.toggle('answered-wrong', answered && !correct);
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
    ${ungraded > 0 ? `<p style="color:#92400e; font-size:0.9rem;">لم تُقيّم إجابتك ذاتياً في ${ungraded} سؤال مقالي؛ احتُسبت هذه الإجابات بصفر.</p>` : ''}
    <div class="certificate" id="printable-cert">
      <div style="color:#0f5132; font-weight:800; font-size:1.05rem;">الأزهر الشريف — بوابة الامتحانات التفاعلية 2026</div>
      <h2>شهادة تقدير وتفوق</h2>
      <p>تُمنح هذه الشهادة للطالب / الطالبة:</p>
      <div class="cert-name">${escapeHtml(studentName)}</div>
      <p>لاجتياز اختبار: <strong>${escapeHtml(examTitle)}</strong></p>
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
