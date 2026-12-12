const EXAMS = window.AZHAR_EXAMS;
const OFFICIAL_LINKS = window.AZHAR_OFFICIAL_LINKS;
const SINGLE_EXAM_ID = window.SINGLE_EXAM_ID || null;
const IS_SUBPAGE = window.IS_SUBPAGE === true;

const HOME_PAGE_TITLE = document.title;
const HOME_PAGE_DESCRIPTION = document.querySelector('meta[name="description"]')?.content || '';
let currentFilter = 'all';
let activeExam = null;
let timerInterval = null;
let secondsLeft = 0;
let showTrans = false;
let practiceMode = true;

function init() {
  const savedName = localStorage.getItem('azhar_student_name') || '';
  const savedInst = localStorage.getItem('azhar_institute_name') || '';
  document.getElementById('studentName').value = savedName;
  document.getElementById('instituteName').value = savedInst;
  document.getElementById('studentName').addEventListener('input', e => localStorage.setItem('azhar_student_name', e.target.value));
  document.getElementById('instituteName').addEventListener('input', e => localStorage.setItem('azhar_institute_name', e.target.value));
  document.getElementById('practiceModeToggle').addEventListener('change', e => setPracticeMode(e.target.checked));

  renderOfficialLinks();

  if (SINGLE_EXAM_ID) {
    const found = EXAMS.find(e => e.id === SINGLE_EXAM_ID);
    if (found) {
      openExam(found.id);
      return;
    }
  }
  const hashId = window.location.hash.replace('#', '');
  if (hashId) {
    const found = EXAMS.find(e => e.id === hashId);
    if (found) {
      openExam(found.id);
      return;
    }
  }
  renderCards();
}

function setFilter(filter, btn) {
  currentFilter = filter;
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  renderCards();
}

function renderCards() {
  const grid = document.getElementById('cardsGrid');
  const linksSec = document.getElementById('linksSection');
  if (currentFilter === 'links') {
    grid.style.display = 'none';
    linksSec.style.display = 'block';
    return;
  }
  grid.style.display = 'grid';
  linksSec.style.display = 'none';

  const q = (document.getElementById('searchInput').value || '').trim().toLowerCase();
  const filtered = EXAMS.filter(ex => {
    let matchTab = true;
    if (currentFilter === 'prep1') matchTab = ex.grade === 'prep1';
    else if (currentFilter === 'sec2_sci') matchTab = ex.grade === 'sec2' && (ex.track === 'sec2_sci' || ex.track === 'sec2_shared' || ex.track === 'sec2_both');
    else if (currentFilter === 'sec2_literary') matchTab = ex.grade === 'sec2' && (ex.track === 'sec2_literary' || ex.track === 'sec2_shared' || ex.track === 'sec2_both');

    const matchSearch = !q || ex.title.toLowerCase().includes(q) || ex.subtitle.toLowerCase().includes(q) || ex.track_label.toLowerCase().includes(q);
    return matchTab && matchSearch;
  });

  grid.innerHTML = filtered.map(ex => {
    const isHist26 = ex.id === 'sec2_history';
    const pageUrl = IS_SUBPAGE ? `${ex.id}.html` : `exams/${ex.id}.html`;
    return `
      <div class="card">
        <div>
          <span class="card-tag ${isHist26 ? 'new26' : ''}">${ex.icon} ${ex.track_label}</span>
          <h3>${ex.title}</h3>
          <p class="card-sub">${ex.subtitle}</p>
        </div>
        <div>
          <div class="card-meta">
            <span>📝 ${ex.questions.length} سؤالاً شاملاً</span>
            <span>⏱ ${ex.duration} دقيقة</span>
            <span>🏆 ${ex.questions.length * 2} درجة</span>
          </div>
          <div class="card-actions">
            <button class="btn btn-primary" onclick="openExam('${ex.id}')">ابدأ الامتحان التفاعلي</button>
            <a class="btn btn-outline" href="${pageUrl}" title="فتح في صفحة مستقلة">↗</a>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function renderOfficialLinks() {
  const tbody = document.getElementById('linksTableBody');
  tbody.innerHTML = OFFICIAL_LINKS.map(row => `
    <tr>
      <td><strong>${row.grade}</strong></td>
      <td>${row.stage}</td>
      <td>${row.oct_nov ? `<a href="${row.oct_nov}" target="_blank" rel="noopener" class="btn btn-outline">🔗 فتح نماذج أكتوبر ونوفمبر</a>` : '<span style="color:#9ca3af;">—</span>'}</td>
      <td>${row.term1 ? `<a href="${row.term1}" target="_blank" rel="noopener" class="btn btn-primary" style="padding:6px 12px;font-size:0.84rem;">📥 فتح نماذج الفصل الدراسي الأول</a>` : '—'}</td>
    </tr>
  `).join('');
}

function openExam(id) {
  activeExam = EXAMS.find(e => e.id === id);
  if (!activeExam) return;
  showTrans = false;
  updatePageMetadata(activeExam);

  document.getElementById('catalogView').style.display = 'none';
  document.getElementById('examView').style.display = 'block';
  document.getElementById('resultPanel').style.display = 'none';
  document.getElementById('glossaryBox').style.display = 'none';

  document.getElementById('activeTrackBadge').textContent = `${activeExam.icon} ${activeExam.track_label}`;
  document.getElementById('activeExamTitle').textContent = activeExam.title;
  document.getElementById('activeExamSub').textContent = activeExam.subtitle;

  const hasTranslations = activeExam.questions.some(q => q.q_ar);
  document.getElementById('toggleTransBtn').style.display = hasTranslations ? 'inline-flex' : 'none';

  // Glossary
  const gGrid = document.getElementById('glossaryGrid');
  gGrid.innerHTML = (activeExam.glossary || []).map(g => `
    <div class="glossary-item"><strong>${g.term}:</strong> ${g.def}</div>
  `).join('');

  // Special Interactive Widgets (Africa Map / Geometry SVG / Speech Audio)
  const special = document.getElementById('specialWidgetContainer');
  special.innerHTML = '';
  if (activeExam.has_africa_map) {
    special.innerHTML = `
      <div class="special-widget">
        <h3 style="color:var(--emerald);margin-bottom:8px;">🗺️ خريطة قارة إفريقيا التفاعلية (اضغط على الأرقام للمراجعة)</h3>
        <div style="display:flex;flex-wrap:wrap;gap:18px;align-items:center;">
          <svg viewBox="0 0 320 320" width="260" height="260" style="background:#e0f2fe;border-radius:14px;border:1px solid #bae6fd;">
            <path d="M95,45 L175,42 L215,65 L230,115 L265,135 L235,195 L195,275 L165,280 L145,215 L125,165 L65,155 L50,110 L70,65 Z" fill="#fef3c7" stroke="#d97706" stroke-width="2.5"/>
            <circle cx="145" cy="28" r="13" fill="#065f46" style="cursor:pointer" onclick="alert('رقم (1): البحر المتوسط شمال قارة إفريقيا')"/>
            <text x="145" y="33" text-anchor="middle" fill="#fff" font-weight="bold" font-size="13">1</text>
            <circle cx="88" cy="64" r="13" fill="#b45309" style="cursor:pointer" onclick="alert('رقم (2): جبال أطلس في شمال غرب إفريقيا')"/>
            <text x="88" y="69" text-anchor="middle" fill="#fff" font-weight="bold" font-size="13">2</text>
            <circle cx="226" cy="92" r="13" fill="#065f46" style="cursor:pointer" onclick="alert('رقم (3): البحر الأحمر في الشمال الشرقي')"/>
            <text x="226" y="97" text-anchor="middle" fill="#fff" font-weight="bold" font-size="13">3</text>
            <circle cx="222" cy="136" r="13" fill="#b45309" style="cursor:pointer" onclick="alert('رقم (4): هضبة إثيوبيا (الحبشة) — المنبع الموسمي لنهر النيل')"/>
            <text x="222" y="141" text-anchor="middle" fill="#fff" font-weight="bold" font-size="13">4</text>
          </svg>
          <div style="font-size:0.92rem;line-height:1.9;">
            <div><strong>(1)</strong> مسطح مائي يحد القارة شمالاً.</div>
            <div><strong>(2)</strong> سلاسل جبلية في أقصى الشمال الغربي.</div>
            <div><strong>(3)</strong> بحر يفصل إفريقيا عن شبه الجزيرة العربية شرقاً.</div>
            <div><strong>(4)</strong> هضبة تمثل المنبع الموسمي الرئيسي لنهر النيل.</div>
          </div>
        </div>
      </div>
    `;
  } else if (activeExam.has_geometry_svg) {
    special.innerHTML = `
      <div class="special-widget">
        <h3 style="color:var(--emerald);margin-bottom:8px;">📐 وسائل هندسية توضيحية (Parallel Lines & Angles)</h3>
        <svg viewBox="0 0 360 140" width="320" height="125" style="background:#f8fafc;border-radius:12px;border:1px solid #cbd5e1;">
          <line x1="30" y1="35" x2="330" y2="35" stroke="#065f46" stroke-width="3"/>
          <line x1="30" y1="105" x2="330" y2="105" stroke="#065f46" stroke-width="3"/>
          <line x1="110" y1="10" x2="250" y2="130" stroke="#d97706" stroke-width="3"/>
          <text x="38" y="28" fill="#065f46" font-weight="bold" font-size="13">L₁</text>
          <text x="38" y="98" fill="#065f46" font-weight="bold" font-size="13">L₂ (L₁ // L₂)</text>
          <text x="155" y="54" fill="#1e293b" font-weight="bold" font-size="13">∠1 = 65°</text>
          <text x="182" y="96" fill="#b45309" font-weight="bold" font-size="13">∠2 (Alternate)</text>
        </svg>
      </div>
    `;
  } else if (activeExam.has_speech && activeExam.speech_texts) {
    special.innerHTML = `
      <div class="special-widget">
        <h3 style="color:var(--emerald);margin-bottom:10px;">🔊 استمع إلى النصوص المقررة مضبوطة بالشكل قبل الإجابة:</h3>
        ${activeExam.speech_texts.map((st, idx) => `
          <div style="background:#f8fafc;padding:12px;border-radius:12px;border:1px solid #e2e8f0;margin-bottom:10px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
              <strong>${st.title}</strong>
              <button class="btn btn-gold" style="padding:5px 12px;font-size:0.84rem;" onclick="speakArabic(${idx})">🔊 استمع للنص</button>
            </div>
            <p style="font-family:'Amiri',serif;font-size:1.15rem;color:#064e3b;">${st.text}</p>
          </div>
        `).join('')}
      </div>
    `;
  }

  renderQuestions();
  startTimer(activeExam.duration * 60);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function speakArabic(idx) {
  if (!('speechSynthesis' in window)) {
    alert('المتصفح الحالي لا يدعم النطق الصوتي التلقائي.');
    return;
  }
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(activeExam.speech_texts[idx].text);
  utter.lang = 'ar-SA';
  utter.rate = 0.9;
  window.speechSynthesis.speak(utter);
}

function updatePageMetadata(exam) {
  document.title = `${exam.title} — بوابة امتحانات الأزهر الشريف 2026/2027`;
  let description = document.querySelector('meta[name="description"]');
  if (!description) {
    description = document.createElement('meta');
    description.name = 'description';
    document.head.appendChild(description);
  }
  description.content = `امتحان تفاعلي في ${exam.title}. ${exam.subtitle} تدريب فوري وشرح للإجابات.`;
}

function restoreHomeMetadata() {
  document.title = HOME_PAGE_TITLE;
  const description = document.querySelector('meta[name="description"]');
  if (description) description.content = HOME_PAGE_DESCRIPTION;
}

function renderQuestions() {
  const container = document.getElementById('questionsContainer');
  container.innerHTML = activeExam.questions.map((item, idx) => `
    <div class="q-card" id="qcard_${idx}">
      <span class="q-num">السؤال ${idx + 1} من ${activeExam.questions.length} (درجتان)</span>
      ${item.unit ? `<div class="q-unit">${item.unit}</div>` : ''}
      <div class="q-text">${item.q}</div>
      ${item.q_ar ? `<div class="q-ar-trans ${showTrans ? 'show' : ''}" id="qtrans_${idx}">🌐 الترجمة التوضيحية: ${item.q_ar}</div>` : ''}
      <div class="opts">
        ${item.opts.map((opt, oIdx) => `
          <label class="opt-label">
            <input type="radio" name="q_${idx}" value="${oIdx}" onchange="handleOptionSelect(${idx})" />
            <span>${opt}</span>
          </label>
        `).join('')}
      </div>
      <div class="exp-box" id="qexp_${idx}"></div>
    </div>
  `).join('');
  updateProgress();
}

function explanationMarkup(item, selectedIsCorrect) {
  const answerStatus = selectedIsCorrect === null
    ? ''
    : `<div><strong>${selectedIsCorrect ? '✅ إجابة صحيحة!' : `❌ إجابة غير صحيحة — الصواب: ${item.opts[item.ans]}`}</strong></div>`;
  const whyWrong = item.why_wrong
    ? `<div class="why-wrong"><strong>⚠️ لماذا نستبعد باقي الاختيارات؟</strong> ${item.why_wrong}</div>`
    : '';
  return `${answerStatus}<div><strong>💡 سبب صحة الإجابة:</strong> ${item.exp}</div>${whyWrong}`;
}

function handleOptionSelect(qIdx) {
  updateProgress();
  const item = activeExam.questions[qIdx];
  const card = document.getElementById(`qcard_${qIdx}`);
  const exp = document.getElementById(`qexp_${qIdx}`);
  card.classList.remove('correct', 'wrong');
  if (!practiceMode) {
    exp.classList.remove('show');
    return;
  }

  const selected = document.querySelector(`input[name="q_${qIdx}"]:checked`);
  const isCorrect = selected && Number(selected.value) === item.ans;
  card.classList.add(isCorrect ? 'correct' : 'wrong');
  exp.innerHTML = explanationMarkup(item, isCorrect);
  exp.classList.add('show');
}

function setPracticeMode(enabled) {
  practiceMode = enabled;
  if (practiceMode || !activeExam) return;
  activeExam.questions.forEach((_, idx) => {
    document.getElementById(`qcard_${idx}`).classList.remove('correct', 'wrong');
    document.getElementById(`qexp_${idx}`).classList.remove('show');
  });
}

function updateProgress() {
  if (!activeExam) return;
  let answered = 0;
  activeExam.questions.forEach((_, idx) => {
    if (document.querySelector(`input[name="q_${idx}"]:checked`)) answered++;
  });
  document.getElementById('progressBadge').textContent = `${answered} / ${activeExam.questions.length} مجاب`;
}

function toggleGlossary() {
  const box = document.getElementById('glossaryBox');
  box.style.display = box.style.display === 'block' ? 'none' : 'block';
}

function toggleTranslations() {
  showTrans = !showTrans;
  document.querySelectorAll('.q-ar-trans').forEach(el => el.classList.toggle('show', showTrans));
}

function startTimer(totalSecs) {
  clearInterval(timerInterval);
  secondsLeft = totalSecs;
  updateTimerUI();
  timerInterval = setInterval(() => {
    secondsLeft--;
    updateTimerUI();
    if (secondsLeft <= 0) {
      clearInterval(timerInterval);
      submitExam();
    }
  }, 1000);
}

function updateTimerUI() {
  const m = Math.floor(Math.max(0, secondsLeft) / 60);
  const s = Math.max(0, secondsLeft) % 60;
  document.getElementById('timerDisplay').textContent = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
}

function submitExam() {
  if (!activeExam) return;
  clearInterval(timerInterval);
  let correctCount = 0;
  activeExam.questions.forEach((item, idx) => {
    const card = document.getElementById(`qcard_${idx}`);
    const exp = document.getElementById(`qexp_${idx}`);
    const chosen = document.querySelector(`input[name="q_${idx}"]:checked`);
    const isCorrect = chosen && Number(chosen.value) === item.ans;
    card.classList.remove('correct', 'wrong');
    exp.innerHTML = explanationMarkup(item, isCorrect);
    exp.classList.add('show');
    if (isCorrect) {
      correctCount++;
      card.classList.add('correct');
    } else {
      card.classList.add('wrong');
    }
  });

  const totalMarks = activeExam.questions.length * 2;
  const studentMarks = correctCount * 2;
  const pct = Math.round((correctCount / activeExam.questions.length) * 100);
  let gradeLabel = 'مقبول — واصل المراجعة';
  if (pct >= 90) gradeLabel = 'ممتاز مع مرتبة الشرف 🌟';
  else if (pct >= 80) gradeLabel = 'جيد جداً 👏';
  else if (pct >= 65) gradeLabel = 'جيد 👍';

  const sName = (document.getElementById('studentName').value || 'طالب / طالبة الأزهر الشريف').trim();
  const iName = (document.getElementById('instituteName').value || 'قطاع المعاهد الأزهرية').trim();

  document.getElementById('scoreVal').textContent = `${studentMarks}/${totalMarks}`;
  document.getElementById('percentVal').textContent = `${pct}%`;
  document.getElementById('certStudent').textContent = `الطالب/ة: ${sName} — (${iName})`;
  document.getElementById('certExamName').textContent = `المادة: ${activeExam.title}`;
  document.getElementById('certGradeText').textContent = `التقدير العام: ${gradeLabel}`;

  const panel = document.getElementById('resultPanel');
  panel.style.display = 'block';
  panel.scrollIntoView({ behavior: 'smooth' });
}

function resetCurrentExam() {
  if (!activeExam) return;
  openExam(activeExam.id);
}

function exitExam() {
  clearInterval(timerInterval);
  if (IS_SUBPAGE) {
    window.location.href = '../index.html';
    return;
  }
  activeExam = null;
  document.getElementById('examView').style.display = 'none';
  document.getElementById('catalogView').style.display = 'block';
  restoreHomeMetadata();
  renderCards();
}

function copyCurrentLink() {
  if (!activeExam) return;
  const url = IS_SUBPAGE ? window.location.href : `${window.location.origin}${window.location.pathname.replace('index.html','')}exams/${activeExam.id}.html`;
  navigator.clipboard?.writeText(url);
  alert('تم نسخ رابط الامتحان المباشر:\n' + url);
}

init();
