/*==SVG==*/
window.__SVG54="<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 320 230\" style=\"max-width:320px;width:100%;height:auto;display:block;margin:10px auto;background:#f8fafc;border:1px solid #d9e2ec;border-radius:10px\" dir=\"ltr\"><line x1=\"30\" y1=\"40\" x2=\"290\" y2=\"40\" stroke=\"#0f5c4c\" stroke-width=\"2.5\"/><line x1=\"30\" y1=\"200\" x2=\"290\" y2=\"200\" stroke=\"#0f5c4c\" stroke-width=\"2.5\"/><polyline points=\"208,35 215,40 208,45\" fill=\"none\" stroke=\"#0f5c4c\" stroke-width=\"2\"/><polyline points=\"216,35 223,40 216,45\" fill=\"none\" stroke=\"#0f5c4c\" stroke-width=\"2\"/><polyline points=\"208,195 215,200 208,205\" fill=\"none\" stroke=\"#0f5c4c\" stroke-width=\"2\"/><polyline points=\"216,195 223,200 216,205\" fill=\"none\" stroke=\"#0f5c4c\" stroke-width=\"2\"/><polyline points=\"70,40 149,134 70,200\" fill=\"none\" stroke=\"#1d4ed8\" stroke-width=\"2.5\"/><path d=\"M 96 40 A 26 26 0 0 1 86.7 59.9\" fill=\"none\" stroke=\"#dc2626\" stroke-width=\"1.8\"/><path d=\"M 96 200 A 26 26 0 0 0 89.9 183.3\" fill=\"none\" stroke=\"#dc2626\" stroke-width=\"1.8\"/><path d=\"M 136.1 118.7 A 20 20 0 0 0 133.7 146.8\" fill=\"none\" stroke=\"#0f5c4c\" stroke-width=\"1.8\"/><circle cx=\"70\" cy=\"40\" r=\"3.5\" fill=\"#0f5c4c\"/><circle cx=\"270\" cy=\"40\" r=\"3.5\" fill=\"#0f5c4c\"/><circle cx=\"70\" cy=\"200\" r=\"3.5\" fill=\"#0f5c4c\"/><circle cx=\"270\" cy=\"200\" r=\"3.5\" fill=\"#0f5c4c\"/><circle cx=\"149\" cy=\"134\" r=\"3.5\" fill=\"#1d4ed8\"/><text x=\"58\" y=\"30\" font-family=\"sans-serif\" font-size=\"14\" font-weight=\"700\" fill=\"#132238\">A</text><text x=\"265\" y=\"30\" font-family=\"sans-serif\" font-size=\"14\" font-weight=\"700\" fill=\"#132238\">B</text><text x=\"58\" y=\"220\" font-family=\"sans-serif\" font-size=\"14\" font-weight=\"700\" fill=\"#132238\">C</text><text x=\"265\" y=\"220\" font-family=\"sans-serif\" font-size=\"14\" font-weight=\"700\" fill=\"#132238\">D</text><text x=\"159\" y=\"139\" font-family=\"sans-serif\" font-size=\"14\" font-weight=\"700\" fill=\"#1d4ed8\">E</text><text x=\"103\" y=\"57\" font-family=\"sans-serif\" font-size=\"12\" font-weight=\"700\" fill=\"#dc2626\">50°</text><text x=\"103\" y=\"189\" font-family=\"sans-serif\" font-size=\"12\" font-weight=\"700\" fill=\"#dc2626\">40°</text><text x=\"115\" y=\"139\" font-family=\"sans-serif\" font-size=\"14\" font-weight=\"700\" fill=\"#0f5c4c\">?</text></svg>";
window.renderAzharQSvg=function(q){if(!q)return '';var w=function(s){return '<div class="azhar-q-svg" style="display:block;flex-basis:100%;margin:.65rem auto;text-align:center">'+s+'</div>';};if(typeof q.svg==='string'&&/^<svg/.test(q.svg.trim()))return w(q.svg);var t=String(q.q||q['نص_السؤال']||'');return(q.id==='QST-M1-MTH-054'||(t.indexOf('AB // CD')>-1&&t.indexOf('50°')>-1))?w(window.__SVG54):'';};
/*==/SVG==*/
/* === AZHAR_MATH_LTR_V33 === */
function decorateAzharHtml(html) {
  // أقواس المصحف ﴿﴾ تُعكس شكلها في خط Cairo، فتُعزل ويُرسم القوس بخط يملك الرسم العثماني.
  // الفراغ النقطي يُعزل باتجاه عربي حتى يبقى داخل القوسين وبالترتيب المقصود.
  let out = String(html == null ? "" : html);
  out = out.replace(/\.{3,}/g, '<span class="q-blank" dir="rtl">$&</span>');
  out = out.replace(/﴿([^﴿﴾]*)﴾/g, function (_, inner) {
    // الفراغ وقوس الإغلاق يبقيان وحدة واحدة حتى لا ينعكس ترتيبهما عند التفاف سطر الهاتف.
    var tail = '<span class="quran-bracket">﴾</span>';
    var body = inner;
    var endBlank = inner.match(/^(.*?)(<span class="q-blank" dir="rtl">\.{3,}<\/span>)\s*$/);
    if (endBlank) {
      body = endBlank[1];
      tail = '<span class="quran-tail">' + endBlank[2] + tail + '</span>';
    }
    return '<bdi dir="rtl" class="quran-quote"><span class="quran-bracket">﴿</span>' + body + tail + '</bdi>';
  });
  return out;
}
window.formatAzharMath = function (raw) {
  const s = String(raw == null ? "" : raw);
  const escFn = typeof window.escapeText === "function"
    ? window.escapeText
    : function (v) {
        return String(v == null ? "" : v)
          .replace(/&/g, "&amp;").replace(/</g, "&lt;")
          .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
      };
  if (!s) return "";
  const hasAr = /[\u0600-\u06FF]/.test(s);
  const hasMath = /[=+\-×÷*/^<>≤≥≠∈∉⊂⊄∪∩,()\[\]{}°²³√π]/.test(s);
  if (!hasAr) {
    const words = (s.match(/[A-Za-z]{3,}/g) || []).length;
    return decorateAzharHtml((hasMath && words <= 2)
      ? '<bdi dir="ltr" class="math-ltr">' + escFn(s) + '</bdi>'
      : escFn(s));
  }
  // LTR_RUN_V2: عزل المقاطع الرقمية/الرياضية مع موازنة الأقواس والفترات ومنع كسر الصيغ العربية
  {
    const LTR_RUN = /[0-9A-Za-z²³√πθ°+\-−–—×÷*\/^=<>≤≥≠∈∉⊂⊄∪∩⇌(),.\[\]{}%]+(?:\s+[0-9A-Za-z²³√πθ°+\-−–—×÷*\/^=<>≤≥≠∈∉⊂⊄∪∩⇌(),.\[\]{}%]+)*/g;
    const isArCh = (ch) => /[\u0600-\u06FF]/.test(ch || "");
    const trimBounds = (rawRun, startIdx) => {
      let l = 0, r = rawRun.length;
      const hasPrevAr = () => {
        const before = s.slice(0, startIdx + l).replace(/[\s)}\]]+$/, "");
        return before.length > 0 && isArCh(before[before.length - 1]);
      };
      const hasNextAr = () => {
        const after = s.slice(startIdx + r).replace(/^[\s({\[]+/, "");
        return after.length > 0 && isArCh(after[0]);
      };
      const badBrackets = (str) => {
        const stP = [], stB = [];
        const unOpen = new Set(), unClose = new Set();
        for (let i = 0; i < str.length; i++) {
          const c = str[i];
          if (c === "(" || c === "[") stP.push(i);
          else if (c === ")" || c === "]") {
            if (stP.length) stP.pop(); else unClose.add(i);
          } else if (c === "{") stB.push(i);
          else if (c === "}") {
            if (stB.length) stB.pop(); else unClose.add(i);
          }
        }
        stP.forEach((i) => unOpen.add(i));
        stB.forEach((i) => unOpen.add(i));
        return { unOpen, unClose };
      };
      for (let step = 0; step < 24 && l < r; step++) {
        const ol = l, or = r;
        while (l < r && /\s/.test(rawRun[l])) l++;
        while (r > l && /\s/.test(rawRun[r - 1])) r--;
        if (l >= r) break;
        const cur = rawRun.slice(l, r);
        const { unOpen, unClose } = badBrackets(cur);
        if (unClose.has(0)) { l++; continue; }
        if (unOpen.has(cur.length - 1)) { r--; continue; }
        // ترك علامات الترقيم المفردة خارج LTR مع إبقاء الفراغات (..........)
        if (/^[.,;:]/.test(cur) && !/^\.{2,}/.test(cur)) { l++; continue; }
        if (/[.,;:]$/.test(cur) && !/\.{2,}$/.test(cur)) { r--; continue; }
        // منع فصل عامل مثل (= أو × أو ⇌) عن نص عربي ملاصق أو داخل أقواس
        if (/^[+\-−×÷*\/^=<>≤≥≠∈∉⊂⊄∪∩⇌]/.test(cur) && hasPrevAr()) {
          if (!(cur[0] === "-" && /^-[0-9A-Za-z(\[]/.test(cur))) { l++; continue; }
        }
        if (/[+\-−×÷*\/^=<>≤≥≠∈∉⊂⊄∪∩⇌]$/.test(cur) && hasNextAr()) {
          r--; continue;
        }
        if (l === ol && r === or) break;
      }
      return [startIdx + l, startIdx + r];
    };
    let outL = "", lastL = 0, mL;
    while ((mL = LTR_RUN.exec(s)) !== null) {
      const [a, b] = trimBounds(mL[0], mL.index);
      if (a >= b) continue;
      const run = s.slice(a, b);
      if (!/[0-9A-Za-z]/.test(run)) continue;
      if (a < lastL) continue;
      outL += escFn(s.slice(lastL, a)) + '<bdi dir="ltr" class="math-ltr">' + escFn(run) + '</bdi>';
      lastL = b;
    }
    if (lastL > 0) return decorateAzharHtml(outL + escFn(s.slice(lastL)));
  }
  if (s.indexOf("`") !== -1) {
      return decorateAzharHtml(s.replace(/`([^`]+)`/g, function (_, code) {
        var hasAr = /[\u0600-\u06FF]/.test(code);
        return '<code class="inline-code" dir="' + (hasAr ? "auto" : "ltr") + '">' + escFn(code) + "</code>";
      }));
    }
    if (!hasMath && !/\b[A-Za-z]{1,2}\d*\b/.test(s)) return decorateAzharHtml(escFn(s));
  const re = /(\{\s*\([^({}\u0600-\u06FF]+\)(?:\s*,\s*\([^(){}\u0600-\u06FF]+\))*\s*\}|[\(\[][^\(\)\[\]{}\u0600-\u06FF]+,[^\(\)\[\]{}\u0600-\u06FF]+[\)\]]|\b(?:sin|cos|tan|cot|sec|csc|log|ln|lim)[²³]?\s*(?:\([^)\u0600-\u06FF]+\)|[A-Za-z0-9°θ]+)|[A-Za-z0-9²³√π\(\)\[\]{}]+(?:\s*[+\-×÷*/^=<>≤≥≠∈∉⊂⊄∪∩]\s*[A-Za-z0-9²³√π\(\)\[\]{}]+)+|\b[A-Za-z]{1,2}\d*[+\-*]?)/gi;
  let out = "", last = 0, m;
  while ((m = re.exec(s)) !== null) {
    out += escFn(s.slice(last, m.index));
    let tok = m[0], trail = "";
    while (tok.length > 1 && /[.,;:\s]$/.test(tok)) {
      trail = tok.slice(-1) + trail;
      tok = tok.slice(0, -1);
    }
    out += '<bdi dir="ltr" class="math-ltr">' + escFn(tok) + '</bdi>' + escFn(trail);
    last = m.index + m[0].length;
  }
  return decorateAzharHtml(out + escFn(s.slice(last)));
};

/* === AZHAR_DB_SYNC_GATE_V31 === */
(function () {
  if (window.__AZHAR_SYNC_GATE_V31__) return;
  window.__AZHAR_SYNC_GATE_V31__ = true;
  const origDocAdd = document.addEventListener.bind(document);
  function gateDomReady(type, listener, options) {
    if (type === "DOMContentLoaded") { return origDocAdd(type, listener, options); }
    return origDocAdd(type, listener, options);
  }
  document.addEventListener = gateDomReady;
})();


/* === AZHAR_OFFICIAL_SPEC_ENGINE_V23 === */
(function () {
  if (window.__AZHAR_SPEC_ENGINE_V23__) return;
  window.__AZHAR_SPEC_ENGINE_V23__ = true;

  window.getAzharOfficialSpec = function (ex) {
    const g = String((ex && ex.gradeKey) || "");
    const title = String((ex && (ex.title || ex.grade)) || "");
    const subj = String((ex && ex.subject) || "");
    const isHeavy = /رياضيات|فيزياء|كيمياء|أحياء|إنجليز|فرنس|تاريخ|جغرافيا|Math|Physics|Chemistry|Biology|English/i.test(subj);

    if (/^prim[1-3]$/.test(g) || /الأول الابتدائي|الثاني الابتدائي|الثالث الابتدائي/.test(title)) {
      return { officialCount: 15, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(g, subj, 60) : 60) };
    }
    if (/^prim[4-5]$/.test(g) || /الرابع الابتدائي|الخامس الابتدائي/.test(title)) {
      return { officialCount: 16, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(g, subj, 60) : 60) };
    }
    if (g === "prim6" || /السادس الابتدائي|الشهادة الابتدائية/.test(title)) {
      return { officialCount: 16, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(g, subj, 90) : 90) };
    }
    if (/^prep[1-2]$/.test(g) || /الأول الإعدادي|الثاني الإعدادي/.test(title)) {
      return { officialCount: 18, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(g, subj, 90) : 90) };
    }
    if (g === "prep3" || /الثالث الإعدادي|الشهادة الإعدادية/.test(title)) {
      return { officialCount: 20, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(g, subj, 120) : 120) };
    }
    if (/^sec[1-2]/.test(g) || /الأول الثانوي|الثاني الثانوي/.test(title)) {
      return { officialCount: 20, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(g, subj, isHeavy ? 120 : 90) : (isHeavy ? 120 : 90)) };
    }
    if (/^sec3/.test(g) || /الثالث الثانوي|الشهادة الثانوية/.test(title)) {
      return { officialCount: 20, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(g, subj, isHeavy ? 180 : 120) : (isHeavy ? 180 : 120)) };
    }
    return { officialCount: 18, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(g, subj, 90) : 90) };
  };

  window.buildBalancedAzharQuestions = function (questions, targetCount) {
    if (!Array.isArray(questions) || questions.length <= targetCount) {
      return Array.isArray(questions) ? questions.slice() : [];
    }
    const buckets = {
      "اختيار من متعدد": [],
      "صواب وخطأ": [],
      "أكمل": [],
      "توصيل": [],
      "ترتيب": [],
      "مقالي": []
    };
    questions.forEach((q) => {
      const rawT = String((q && (q.type || q["نوع_السؤال"])) || "اختيار من متعدد").trim();
      const t = (rawT === "mcq") ? "اختيار من متعدد"
              : (rawT === "true_false") ? "صواب وخطأ"
              : (rawT === "complete") ? "أكمل"
              : (rawT === "matching") ? "توصيل"
              : (rawT === "order") ? "ترتيب"
              : (rawT === "essay") ? "مقالي" : rawT;
      if (buckets[t]) buckets[t].push(q);
      else buckets["اختيار من متعدد"].push(q);
    });

    const plan = targetCount <= 15
      ? { "اختيار من متعدد": 4, "صواب وخطأ": 3, "أكمل": 3, "توصيل": 2, "مقالي": 3 }
      : targetCount === 16
      ? { "اختيار من متعدد": 6, "صواب وخطأ": 3, "أكمل": 3, "توصيل": 1, "مقالي": 3 }
      : targetCount <= 18
      ? { "اختيار من متعدد": 7, "صواب وخطأ": 4, "أكمل": 3, "توصيل": 2, "مقالي": 2 }
      : { "اختيار من متعدد": 8, "صواب وخطأ": 4, "أكمل": 3, "توصيل": 1, "مقالي": 4 };

    const picked = [];
    const seen = new Set();

    Object.keys(plan).forEach((k) => {
      const arr = buckets[k] || [];
      const limit = plan[k];
      for (let i = 0; i < arr.length && i < limit && picked.length < targetCount; i++) {
        const key = arr[i].id || arr[i].q;
        if (!seen.has(key)) {
          picked.push(arr[i]);
          seen.add(key);
        }
      }
    });

    for (let i = 0; i < questions.length && picked.length < targetCount; i++) {
      const key = questions[i].id || questions[i].q;
      if (!seen.has(key)) {
        picked.push(questions[i]);
        seen.add(key);
      }
    }
    return picked;
  };

  window.AZHAR_APPLY_SINGLE_SPEC = function (ex) {
    if (!ex || typeof ex !== "object" || !Array.isArray(ex.questions)) return ex;
    if (!Array.isArray(ex.fullQuestions) || ex.fullQuestions.length < ex.questions.length) {
      ex.fullQuestions = ex.questions.slice();
    }
    const spec = window.getAzharOfficialSpec(ex);
    ex.officialCount = Math.min(spec.officialCount, ex.fullQuestions.length);
    ex.durationMin = spec.durationMin;

    const params = new URLSearchParams(window.location.search);
    const isExamMode = params.get("mode") === "exam";
    ex.questions = isExamMode
      ? window.buildBalancedAzharQuestions(ex.fullQuestions, ex.officialCount)
      : ex.fullQuestions.slice();
    return ex;
  };

  window.AZHAR_NORMALIZE_EXAM_LIST = function (list) {
    if (!Array.isArray(list)) return list;
    for (let i = list.length - 1; i >= 0; i--) {
      const item = list[i];
      const len = Array.isArray(item && (item.fullQuestions || item.questions))
        ? (item.fullQuestions || item.questions).length
        : 0;
      if (len < 10) list.splice(i, 1);
    }
    list.forEach(window.AZHAR_APPLY_SINGLE_SPEC);

    // اعتراض push المستقبلي على نفس المصفوفة لضبط أي مادة تُضاف لاحقاً فوراً
    if (!list.__azharPushHooked) {
      const origPush = list.push;
      list.push = function () {
        for (let i = 0; i < arguments.length; i++) {
          window.AZHAR_APPLY_SINGLE_SPEC(arguments[i]);
        }
        return origPush.apply(this, arguments);
      };
      list.__azharPushHooked = true;
    }
    return list;
  };
})();

if (typeof EXAMS_DATA !== "undefined" && Array.isArray(EXAMS_DATA)) { window.AZHAR_NORMALIZE_EXAM_LIST(EXAMS_DATA); }

(function () {
  if (window.__AZHAR_SPEC_ENGINE_V22__) return;
  window.__AZHAR_SPEC_ENGINE_V22__ = true;

  window.getAzharOfficialSpec = function (ex) {
    const g = String((ex && ex.gradeKey) || "");
    const subj = String((ex && ex.subject) || "");
    const isHeavy = /رياضيات|فيزياء|كيمياء|أحياء|إنجليز|فرنس|تاريخ|جغرافيا|Math|Physics|Chemistry|Biology|English/i.test(subj);

    if (/^prim[1-3]$/.test(g)) return { officialCount: 15, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(g, subj, 60) : 60) };
    if (/^prim[4-5]$/.test(g)) return { officialCount: 16, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(g, subj, 60) : 60) };
    if (g === "prim6") return { officialCount: 16, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(g, subj, 90) : 90) };
    if (/^prep[1-2]$/.test(g)) return { officialCount: 18, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(g, subj, 90) : 90) };
    if (g === "prep3") return { officialCount: 20, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(g, subj, 120) : 120) };
    if (/^sec[1-2]/.test(g)) return { officialCount: 20, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(g, subj, isHeavy ? 120 : 90) : (isHeavy ? 120 : 90)) };
    if (/^sec3/.test(g)) return { officialCount: 20, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(g, subj, isHeavy ? 180 : 120) : (isHeavy ? 180 : 120)) };
    return { officialCount: 18, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(g, subj, 90) : 90) };
  };

  window.buildBalancedAzharQuestions = function (questions, targetCount) {
    if (!Array.isArray(questions) || questions.length <= targetCount) {
      return Array.isArray(questions) ? questions.slice() : [];
    }
    const buckets = {
      "اختيار من متعدد": [],
      "صواب وخطأ": [],
      "أكمل": [],
      "توصيل": [],
      "ترتيب": [],
      "مقالي": []
    };
    questions.forEach((q) => {
      const rawT = String((q && (q.type || q["نوع_السؤال"])) || "اختيار من متعدد").trim();
      const t = (rawT === "mcq") ? "اختيار من متعدد"
              : (rawT === "true_false") ? "صواب وخطأ"
              : (rawT === "complete") ? "أكمل"
              : (rawT === "matching") ? "توصيل"
              : (rawT === "order") ? "ترتيب"
              : (rawT === "essay") ? "مقالي" : rawT;
      if (buckets[t]) buckets[t].push(q);
      else buckets["اختيار من متعدد"].push(q);
    });

    const plan = targetCount <= 15
      ? { "اختيار من متعدد": 4, "صواب وخطأ": 3, "أكمل": 3, "توصيل": 2, "مقالي": 3 }
      : targetCount === 16
      ? { "اختيار من متعدد": 6, "صواب وخطأ": 3, "أكمل": 3, "توصيل": 1, "مقالي": 3 }
      : targetCount <= 18
      ? { "اختيار من متعدد": 7, "صواب وخطأ": 4, "أكمل": 3, "توصيل": 2, "مقالي": 2 }
      : { "اختيار من متعدد": 8, "صواب وخطأ": 4, "أكمل": 3, "توصيل": 1, "مقالي": 4 };

    const picked = [];
    const seen = new Set();

    Object.keys(plan).forEach((k) => {
      const arr = buckets[k] || [];
      const limit = plan[k];
      for (let i = 0; i < arr.length && i < limit && picked.length < targetCount; i++) {
        const key = arr[i].id || arr[i].q;
        if (!seen.has(key)) {
          picked.push(arr[i]);
          seen.add(key);
        }
      }
    });

    for (let i = 0; i < questions.length && picked.length < targetCount; i++) {
      const key = questions[i].id || questions[i].q;
      if (!seen.has(key)) {
        picked.push(questions[i]);
        seen.add(key);
      }
    }
    return picked;
  };

  window.AZHAR_NORMALIZE_EXAM_LIST = function (list) {
    if (!Array.isArray(list)) return list;
    const params = new URLSearchParams(window.location.search);
    const isExamMode = params.get("mode") === "exam";

    for (let i = list.length - 1; i >= 0; i--) {
      const item = list[i];
      const len = Array.isArray(item && (item.fullQuestions || item.questions))
        ? (item.fullQuestions || item.questions).length
        : 0;
      if (len < 10) list.splice(i, 1);
    }

    list.forEach((ex) => {
      if (!ex || !Array.isArray(ex.questions)) return;
      if (!Array.isArray(ex.fullQuestions) || ex.fullQuestions.length < ex.questions.length) {
        ex.fullQuestions = ex.questions.slice();
      }
      const spec = window.getAzharOfficialSpec(ex);
      ex.officialCount = Math.min(spec.officialCount, ex.fullQuestions.length);
      ex.durationMin = spec.durationMin;
      ex.questions = isExamMode
        ? window.buildBalancedAzharQuestions(ex.fullQuestions, ex.officialCount)
        : ex.fullQuestions.slice();
    });
    return list;
  };
})();

if (Array.isArray(window.EXAMS_DATA)) { window.AZHAR_NORMALIZE_EXAM_LIST(window.EXAMS_DATA); }

(function () {
  if (window.__AZHAR_SPEC_ENGINE_V21__) return;
  window.__AZHAR_SPEC_ENGINE_V21__ = true;

  window.getAzharOfficialSpec = function (ex) {
    const g = String((ex && ex.gradeKey) || "");
    const subj = String((ex && ex.subject) || "");
    const isHeavy = /رياضيات|فيزياء|كيمياء|أحياء|إنجليز|فرنس|تاريخ|جغرافيا|Math|Physics|Chemistry|Biology|English/i.test(subj);

    if (/^prim[1-3]$/.test(g)) return { officialCount: 15, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(g, subj, 60) : 60) };
    if (/^prim[4-5]$/.test(g)) return { officialCount: 16, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(g, subj, 60) : 60) };
    if (g === "prim6") return { officialCount: 16, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(g, subj, 90) : 90) };
    if (/^prep[1-2]$/.test(g)) return { officialCount: 18, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(g, subj, 90) : 90) };
    if (g === "prep3") return { officialCount: 20, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(g, subj, 120) : 120) };
    if (/^sec[1-2]/.test(g)) return { officialCount: 20, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(g, subj, isHeavy ? 120 : 90) : (isHeavy ? 120 : 90)) };
    if (/^sec3/.test(g)) return { officialCount: 20, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(g, subj, isHeavy ? 180 : 120) : (isHeavy ? 180 : 120)) };
    return { officialCount: 18, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(g, subj, 90) : 90) };
  };

  window.buildBalancedAzharQuestions = function (questions, targetCount) {
    if (!Array.isArray(questions) || questions.length <= targetCount) {
      return Array.isArray(questions) ? questions.slice() : [];
    }
    const buckets = {
      "اختيار من متعدد": [],
      "صواب وخطأ": [],
      "أكمل": [],
      "توصيل": [],
      "ترتيب": [],
      "مقالي": []
    };
    questions.forEach((q) => {
      const rawT = String((q && (q.type || q["نوع_السؤال"])) || "اختيار من متعدد").trim();
      const t = (rawT === "mcq") ? "اختيار من متعدد"
              : (rawT === "true_false") ? "صواب وخطأ"
              : (rawT === "complete") ? "أكمل"
              : (rawT === "matching") ? "توصيل"
              : (rawT === "order") ? "ترتيب"
              : (rawT === "essay") ? "مقالي" : rawT;
      if (buckets[t]) buckets[t].push(q);
      else buckets["اختيار من متعدد"].push(q);
    });

    const plan = targetCount <= 15
      ? { "اختيار من متعدد": 4, "صواب وخطأ": 3, "أكمل": 3, "توصيل": 2, "مقالي": 3 }
      : targetCount === 16
      ? { "اختيار من متعدد": 6, "صواب وخطأ": 3, "أكمل": 3, "توصيل": 1, "مقالي": 3 }
      : targetCount <= 18
      ? { "اختيار من متعدد": 7, "صواب وخطأ": 4, "أكمل": 3, "توصيل": 2, "مقالي": 2 }
      : { "اختيار من متعدد": 8, "صواب وخطأ": 4, "أكمل": 3, "توصيل": 1, "مقالي": 4 };

    const picked = [];
    const seen = new Set();

    Object.keys(plan).forEach((k) => {
      const arr = buckets[k] || [];
      const limit = plan[k];
      for (let i = 0; i < arr.length && i < limit && picked.length < targetCount; i++) {
        const key = arr[i].id || arr[i].q;
        if (!seen.has(key)) {
          picked.push(arr[i]);
          seen.add(key);
        }
      }
    });

    for (let i = 0; i < questions.length && picked.length < targetCount; i++) {
      const key = questions[i].id || questions[i].q;
      if (!seen.has(key)) {
        picked.push(questions[i]);
        seen.add(key);
      }
    }
    return picked;
  };

  window.AZHAR_NORMALIZE_EXAM_LIST = function (list) {
    if (!Array.isArray(list)) return list;
    const params = new URLSearchParams(window.location.search);
    const isExamMode = params.get("mode") === "exam";

    for (let i = list.length - 1; i >= 0; i--) {
      const item = list[i];
      const len = Array.isArray(item && (item.fullQuestions || item.questions))
        ? (item.fullQuestions || item.questions).length
        : 0;
      if (len < 10) list.splice(i, 1);
    }

    list.forEach((ex) => {
      if (!ex || !Array.isArray(ex.questions)) return;
      if (!Array.isArray(ex.fullQuestions) || ex.fullQuestions.length < ex.questions.length) {
        ex.fullQuestions = ex.questions.slice();
      }
      const spec = window.getAzharOfficialSpec(ex);
      ex.officialCount = Math.min(spec.officialCount, ex.fullQuestions.length);
      ex.durationMin = spec.durationMin;
      ex.questions = isExamMode
        ? window.buildBalancedAzharQuestions(ex.fullQuestions, ex.officialCount)
        : ex.fullQuestions.slice();
    });
    return list;
  };
})();


(function () {
  function getAzharSpecByMeta(ex) {
    const g = String((ex && ex.gradeKey) || "");
    const subj = String((ex && ex.subject) || "");
    const isHeavy = /رياضيات|فيزياء|كيمياء|أحياء|إنجليز|فرنس|تاريخ|جغرافيا|Math|Physics|Chemistry|Biology|English/i.test(subj);

    if (/^prim[1-3]$/.test(g)) return { officialCount: 15, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(g, subj, 60) : 60) };
    if (/^prim[4-5]$/.test(g)) return { officialCount: 16, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(g, subj, 60) : 60) };
    if (g === "prim6") return { officialCount: 16, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(g, subj, 90) : 90) };
    if (/^prep[1-2]$/.test(g)) return { officialCount: 18, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(g, subj, 90) : 90) };
    if (g === "prep3") return { officialCount: 20, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(g, subj, 120) : 120) };
    if (/^sec[1-2]/.test(g)) return { officialCount: 20, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(g, subj, isHeavy ? 120 : 90) : (isHeavy ? 120 : 90)) };
    if (/^sec3/.test(g)) return { officialCount: 20, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(g, subj, isHeavy ? 180 : 120) : (isHeavy ? 180 : 120)) };
    return { officialCount: 18, durationMin: (typeof window.azharOfficialDurationMin === "function" ? window.azharOfficialDurationMin(g, subj, 90) : 90) };
  }

  function pickBalancedQuestions(questions, targetCount) {
    if (!Array.isArray(questions) || questions.length <= targetCount) {
      return Array.isArray(questions) ? questions.slice() : [];
    }
    const buckets = {
      "اختيار من متعدد": [],
      "صواب وخطأ": [],
      "أكمل": [],
      "توصيل": [],
      "ترتيب": [],
      "مقالي": []
    };
    questions.forEach((q) => {
      const t = String((q && (q.type || q["نوع_السؤال"])) || "اختيار من متعدد").trim();
      if (buckets[t]) buckets[t].push(q);
      else buckets["اختيار من متعدد"].push(q);
    });

    const plan = targetCount <= 15
      ? { "اختيار من متعدد": 4, "صواب وخطأ": 3, "أكمل": 3, "توصيل": 2, "مقالي": 3 }
      : targetCount === 16
      ? { "اختيار من متعدد": 6, "صواب وخطأ": 3, "أكمل": 3, "توصيل": 1, "مقالي": 3 }
      : targetCount <= 18
      ? { "اختيار من متعدد": 7, "صواب وخطأ": 4, "أكمل": 3, "توصيل": 2, "مقالي": 2 }
      : { "اختيار من متعدد": 8, "صواب وخطأ": 4, "أكمل": 3, "توصيل": 1, "مقالي": 4 };

    const picked = [];
    const seen = new Set();

    Object.keys(plan).forEach((k) => {
      const arr = buckets[k] || [];
      const limit = plan[k];
      for (let i = 0; i < arr.length && i < limit && picked.length < targetCount; i++) {
        const key = arr[i].id || arr[i].q;
        if (!seen.has(key)) {
          picked.push(arr[i]);
          seen.add(key);
        }
      }
    });

    for (let i = 0; i < questions.length && picked.length < targetCount; i++) {
      const key = questions[i].id || questions[i].q;
      if (!seen.has(key)) {
        picked.push(questions[i]);
        seen.add(key);
      }
    }
    return picked;
  }

  window.AZHAR_NORMALIZE_EXAM_LIST = function (list) {
    if (!Array.isArray(list)) return list;
    const params = new URLSearchParams(window.location.search);
    const isRunner = /runner(?:\.html)?\/?$/i.test(window.location.pathname);
    const isExamMode = isRunner && params.get("mode") === "exam";

    // استبعاد أي نماذج تجريبية ناقصة أقل من 10 أسئلة
    for (let i = list.length - 1; i >= 0; i--) {
      const item = list[i];
      const len = Array.isArray(item && (item.fullQuestions || item.questions))
        ? (item.fullQuestions || item.questions).length
        : 0;
      if (len < 10) list.splice(i, 1);
    }

    list.forEach((ex) => {
      if (!ex || !Array.isArray(ex.questions)) return;
      if (!Array.isArray(ex.fullQuestions)) {
        ex.fullQuestions = ex.questions.slice();
      }
      const spec = getAzharSpecByMeta(ex);
      ex.officialCount = Math.min(spec.officialCount, ex.fullQuestions.length);
      ex.durationMin = spec.durationMin;
      ex.questions = isExamMode
        ? pickBalancedQuestions(ex.fullQuestions, ex.officialCount)
        : ex.fullQuestions.slice();
    });
        return list;
  };
})();

// Badge numbers (en-US) and certificate dates (en-GB) standardized to Western digits.
(function () {
  const isSub = window.location.pathname.replace(/\\/g, "/").includes("/exams/");
  const BASE = window.__AZHAR_BASE || (isSub ? "../" : "./");

  function getQueryParam(key) {
    try {
      return new URLSearchParams(window.location.search).get(key) || "";
    } catch (e) {
      return "";
    }
  }

  function esc(v) {
    return typeof window.escapeText === "function" ? window.escapeText(v) : String(v || "");
  }

  function norm(v) {
    return typeof window.normalizeArabic === "function" ? window.normalizeArabic(v) : String(v || "").toLowerCase();
  }

  function renderHeader() {
    const header = document.getElementById("siteHeader");
    if (!header) return;
    const page = document.body.getAttribute("data-page") || "";
    const navItems = [
      { key: "home", label: "الرئيسية", href: BASE + "index.html" },
      { key: "exams", label: "الاختبارات", href: BASE + "exams.html" },
      { key: "review", label: "المراجعة", href: BASE + "review.html" },
      { key: "mistakes", label: "الأخطاء الشائعة", href: BASE + "mistakes.html" },
      { key: "game", label: "العب وافهم", href: BASE + "game.html" },
      { key: "schedule", label: "الجدول", href: BASE + "schedule.html" },
      { key: "resources", label: "الخرائط والمختبرات", href: BASE + "resources.html" },
      { key: "suggest", label: "المقترحات", href: BASE + "index.html#suggestionsSection" }
    ];

    header.innerHTML = `
      <div class="header-inner">
        <a class="brand-box" href="${BASE}index.html">
          <span class="brand-emblem">🕌</span>
          <span>الاختبارات التفاعلية</span>
        </a>
        <nav class="nav-links" id="mainNavLinks" aria-label="التنقل الرئيسي">
          ${navItems.map((it) => `<a class="nav-link ${it.key === page ? "active" : ""}" href="${it.href}">${it.label}</a>`).join("")}
        </nav>
        <div class="header-tools">
          <button type="button" class="btn btn-ghost-light btn-sm" onclick="window.toggleAzharTheme && window.toggleAzharTheme()" title="تبديل الوضع الليلي">🌓</button>
          <button type="button" id="pwaInstallBtn" class="btn btn-gold btn-sm" style="display:none;" onclick="window.installAzharPwa && window.installAzharPwa()"><span class="pwa-lbl-full">📲 تثبيت التطبيق</span><span class="pwa-lbl-short">📲 تثبيت</span></button>
        </div>
      </div>
    `;
  }

  // رابط صفحة فيسبوك في مكان واحد حتى يسهل استبداله باسم مستخدم أقصر لاحقاً.
  const AZHAR_FACEBOOK_URL = "https://www.facebook.com/profile.php?id=61598346896922";
  const AZHAR_FACEBOOK_NAME = "منصة الاختبارات التفاعلية للأزهر";

  function facebookIcon() {
    return '<svg class="social-fb-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M22 12.07C22 6.48 17.52 2 11.93 2S1.86 6.48 1.86 12.07c0 5.02 3.66 9.18 8.44 9.93v-7.02H7.9v-2.91h2.4V9.84c0-2.37 1.4-3.68 3.55-3.68 1.03 0 2.11.18 2.11.18v2.32h-1.19c-1.17 0-1.54.73-1.54 1.48v1.78h2.62l-.42 2.91h-2.2V22c4.78-.75 8.44-4.91 8.44-9.93z"/></svg>';
  }

  function facebookFollowLink(className, label) {
    return `<a class="${className}" href="${AZHAR_FACEBOOK_URL}" target="_blank" rel="noopener noreferrer">${facebookIcon()}<span>${label}</span></a>`;
  }

  function renderSocialNews() {
    const mount = document.getElementById("socialNewsMount");
    if (!mount) return;
    mount.innerHTML = `
      <div class="social-news-card">
        <div class="social-news-copy">
          <p class="social-news-kicker">فيسبوك</p>
          <h2 class="section-title">التواصل الاجتماعي وأخبار المنصة</h2>
          <p class="social-news-lead">تابع صفحة المنصة على فيسبوك لمعرفة الجديد من الاختبارات والتحديثات أولاً بأول.</p>
        </div>
        <div class="social-news-action">
          <div class="social-news-identity">
            <span class="social-news-mark" aria-hidden="true">${facebookIcon()}</span>
            <div class="social-news-page">
              <strong>${AZHAR_FACEBOOK_NAME}</strong>
              <span>الصفحة الرسمية لمتابعة أخبار المنصة</span>
            </div>
          </div>
          ${facebookFollowLink("btn btn-gold social-follow-btn", "تابعنا على فيسبوك")}
        </div>
      </div>
    `;
  }

  function bindFacebookLinks() {
    document.querySelectorAll("a.azhar-facebook-link").forEach((link) => {
      link.href = AZHAR_FACEBOOK_URL;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
    });
  }

  function renderFooter() {
    const footer = document.getElementById("siteFooter");
    if (!footer) return;
    footer.innerHTML = `
      <div class="footer-inner">
        <div>
          <strong>الاختبارات التفاعلية — الأزهر الشريف — 2026 / 2027</strong>
          <div style="font-size:0.84rem; opacity:0.9;">مطابقة لمقررات قطاع المعاهد الأزهرية (ابتدائي • إعدادي • ثانوي • بكالوريا • لغات)</div>
        </div>
        <div class="footer-links">
          <a href="${BASE}exams.html">الاختبارات</a>
          <a href="${BASE}schedule.html">الجدول</a>
          <a href="${BASE}index.html#suggestionsSection">المقترحات</a>
          <a href="${BASE}privacy.html">الخصوصية</a>
        </div>
        <div class="footer-social">
          <div class="footer-social-copy">
            <span class="footer-social-mark" aria-hidden="true">${facebookIcon()}</span>
            <div>
              <strong>أخبار المنصة</strong>
              <span>تابع الجديد على فيسبوك</span>
            </div>
          </div>
          ${facebookFollowLink("social-follow-btn footer-follow-btn", "تابعنا على فيسبوك")}
        </div>
      </div>
    `;
  }

  const isSubjectType = (nt) => ["شرعية", "عربية", "علمية", "لغات"].some((t) => norm(t) === nt);

  function matchesQuery(ex, queryNorm) {
    if (!queryNorm) return true;
    return norm([ex.title, ex.subject, ex.grade, ex.track, ex.description].join(" ")).includes(queryNorm);
  }

  async function initExamsPage() {
    const grid = document.getElementById("examsGrid");
    if (!grid) return;

    const stageSel = document.getElementById("filterStage");
    const gradeSel = document.getElementById("filterGrade");
    const trackSel = document.getElementById("filterTrack");
    const searchInput = document.getElementById("filterSearch");
    const resetBtn = document.getElementById("resetFiltersBtn");
    const countEl = document.getElementById("filteredCount");
    const badgeEl = document.getElementById("catalogSummaryBadge");

    const qStage = getQueryParam("stage");
    const qGrade = getQueryParam("grade");
    const qTrack = getQueryParam("track");
    const qSubject = getQueryParam("subject");
    const qLesson = getQueryParam("lesson");
    const qQuery = getQueryParam("q");

    if (qStage && stageSel) stageSel.value = qStage;
    if (qGrade && gradeSel) gradeSel.value = qGrade;
    if (qTrack && trackSel) trackSel.value = qTrack;
    if ((qQuery || qSubject || qLesson) && searchInput) {
      searchInput.value = qQuery || qLesson || qSubject;
    }

    function applyFilters() {
      grid.dataset.catalogReady = "1";
      const stageVal = stageSel ? stageSel.value : "all";
      const gradeVal = gradeSel ? gradeSel.value : "all";
      const trackVal = trackSel ? trackSel.value : "all";
      const queryNorm = norm(searchInput ? searchInput.value : "");

      let all = Array.isArray(window.EXAMS_DATA) ? window.EXAMS_DATA : [];
      if (!all.length && window.AZHAR_RELATIONAL_DB && Array.isArray(window.AZHAR_RELATIONAL_DB.subjects) && window.AZHAR_RELATIONAL_DB.subjects.length) {
        all = window.AZHAR_RELATIONAL_DB.subjects.map((s) => ({
          id: "rel-" + String(s.id || "").toLowerCase(),
          title: (s["اسم_المادة"] || s.name || "مادة دراسية") + (s["الصف"] ? " — " + s["الصف"] : ""),
          subject: s["اسم_المادة"] || s.name || "",
          grade: s["الصف"] || "",
          gradeKey: s.gradeKey || "",
          stage: s["المرحلة"] || "",
          track: s["النوع"] || "عام",
          durationMin: 30,
          description: "بنك أسئلة أزهري معتمد",
          questions: (window.AZHAR_RELATIONAL_DB.questions || []).filter((q) => (q["المادة_id"] || q.subjectId) === s.id)
        }));
      }
      const filtered = all.filter((ex) => {
        if (stageVal && stageVal !== "all") {
          const ns = norm(stageVal);
          const hayS = norm([ex.stage, ex.gradeKey, ex.grade].join(" "));
          if (!hayS.includes(ns) && !(ns.includes("prep") && hayS.includes("اعدادي")) && !(ns.includes("sec") && hayS.includes("ثانوي")) && !(ns.includes("prim") && hayS.includes("ابتدائي"))) return false;
        }
        if (gradeVal && gradeVal !== "all") {
          const ng = norm(gradeVal);
          const hayG = norm([ex.gradeKey, ex.grade, ex.stage].join(" "));
          if (ex.gradeKey !== gradeVal && !hayG.includes(ng)) return false;
        }
        if (trackVal && trackVal !== "all") {
          const nt = norm(trackVal);
          if (ex.subjectType && isSubjectType(nt)) return norm(ex.subjectType) === nt && matchesQuery(ex, queryNorm);
          const hayT = norm([ex.track, ex.subject, ex.grade, ex.title, ex.stage].join(" "));
          const trackOk =
            hayT.includes(nt) ||
            (nt.includes("عربي") && (hayT.includes("عربي") || hayT.includes("شرع") || hayT.includes("نحو") || hayT.includes("بلاغ"))) ||
            (nt.includes("لغات") && (hayT.includes("لغات") || hayT.includes("انجليز") || hayT.includes("فرنس"))) ||
            (nt.includes("بكالوريا") && (hayT.includes("بكالوريا") || String(ex.gradeKey || "").startsWith("sec1")));
          if (!trackOk) return false;
        }
        return matchesQuery(ex, queryNorm);
      });

      const totalQuestions = filtered.reduce((acc, item) => acc + (Array.isArray(item.questions) ? item.questions.length : 0), 0);
      if (countEl) countEl.textContent = filtered.length.toLocaleString("en-US");
      if (badgeEl) {
        badgeEl.textContent = `${filtered.length.toLocaleString("en-US")} نموذج • ${totalQuestions.toLocaleString("en-US")} سؤال`;
      }

      if (!filtered.length) {
        grid.innerHTML = `<div class="card" style="grid-column:1/-1; text-align:center;">لا توجد اختبارات مطابقة لخيارات البحث الحالية. جرّب إعادة ضبط الفلاتر.</div>`;
        return;
      }

      grid.innerHTML = filtered.map((ex) => `
        <div class="card" style="display:flex; flex-direction:column; justify-content:space-between;">
          <div>
            <div style="display:flex; gap:0.4rem; flex-wrap:wrap; margin-bottom:0.45rem;">
              <span class="badge badge-grade">${esc(ex.stage || "")}</span>
              <span class="badge badge-track">${esc(ex.track || "")}</span>
            </div>
            <h3 style="font-size:1.06rem; font-weight:800; margin:0 0 0.45rem;">${esc(ex.title)}</h3>
            <p style="font-size:0.88rem; color:var(--text-muted); margin:0 0 0.85rem;">${esc(ex.description || "")}</p>
          </div>
          <div>
            <div style="font-size:0.82rem; color:var(--text-muted); margin-bottom:0.65rem;">
              عدد الأسئلة: <strong>${(ex.questions || []).length.toLocaleString("en-US")}</strong> • الزمن: <strong>${Number(ex.durationMin || 20).toLocaleString("en-US")} دقيقة</strong>
            </div>
            <div style="display:flex; gap:0.45rem; flex-wrap:wrap;">
              <a class="btn btn-primary btn-sm" href="${BASE}exams/runner.html?exam=${encodeURIComponent(ex.id)}&grade=${encodeURIComponent(ex.gradeKey || "")}&mode=training">تدريب</a>
              <a class="btn btn-outline btn-sm" href="${BASE}exams/runner.html?exam=${encodeURIComponent(ex.id)}&grade=${encodeURIComponent(ex.gradeKey || "")}&mode=exam">امتحان بمؤقت</a>
            </div>
          </div>
        </div>
      `).join("");
    }

    [stageSel, gradeSel, trackSel].forEach((el) => el && el.addEventListener("change", applyFilters));
    if (searchInput) searchInput.addEventListener("input", applyFilters);
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        if (stageSel) stageSel.value = "all";
        if (gradeSel) gradeSel.value = "all";
        if (trackSel) trackSel.value = "all";
        if (searchInput) searchInput.value = "";
        applyFilters();
      });
    }

    applyFilters();
  }

  async function initRunnerPage() {
    if (window.AZHAR_NORMALIZE_EXAM_LIST && Array.isArray(window.EXAMS_DATA)) { window.AZHAR_NORMALIZE_EXAM_LIST(window.EXAMS_DATA); }
    const mount = document.getElementById("quizMount");
    if (!mount) return;

    const examId = getQueryParam("exam") || getQueryParam("id");
    const gradeKey = getQueryParam("grade");
    const mode = getQueryParam("mode") || "training";

    if (gradeKey && typeof window.loadAzharBankScript === "function") {
      await window.loadAzharBankScript(gradeKey, BASE);
    }
    let all = Array.isArray(window.EXAMS_DATA) ? window.EXAMS_DATA : [];
    const __targetId = String(examId || "").toLowerCase();
    const __stripId = (v) => String(v || "").toLowerCase().replace(/^(?:db|exam|azhar)[-_]/, "");
    const __targetCore = __stripId(__targetId);
    let exam = (__targetId ? (all.find((e) => e && String(e.id || "").toLowerCase() === __targetId) || all.find((e) => e && String(e.subjectId || "").toLowerCase() === __targetId) || all.find((e) => e && (__stripId(e.id) === __targetCore || __stripId(e.subjectId) === __targetCore))) : null) || (gradeKey ? all.find((e) => e && e.gradeKey === gradeKey) : null) || all[0];
    if (exam && typeof window.AZHAR_APPLY_SINGLE_SPEC === "function") { window.AZHAR_APPLY_SINGLE_SPEC(exam); }
    // ضمان نهائي: في الاختبار الرسمي يُختار عدد عشوائي (حسب مواصفات الأزهر) من بنك المادة كاملاً،
    // وفي التدريب يُعرض البنك كاملاً. هذا يلغي أي اختلاف بين مسارات التطبيع السابقة.
    if (exam) {
      const bank = Array.isArray(exam.fullQuestions) && exam.fullQuestions.length ? exam.fullQuestions : (exam.questions || []);
      exam.fullQuestions = bank.slice();
      if (mode !== "exam") {
        exam.questions = bank.slice();
      } else {
        const spec = typeof window.getAzharOfficialSpec === "function"
          ? window.getAzharOfficialSpec(exam)
          : { officialCount: 20 };
        const count = Math.min(spec.officialCount, bank.length);
        exam.officialCount = count;
        exam.questions = typeof window.buildBalancedAzharQuestions === "function"
          ? window.buildBalancedAzharQuestions(bank, count)
          : bank.slice().sort(() => Math.random() - 0.5).slice(0, count);
      }
    }

    if (!exam) {
      mount.innerHTML = `<div class="card">لم يتم العثور على الاختبار المطلوب. <a href="${BASE}exams.html">العودة للاختبارات</a></div>`;
      return;
    }

    // حالة الإجابة: للموضوعي رقم الفهرس المختار، وللمقالي كائن { text, revealed, selfCorrect }
    const userAnswers = new Array(exam.questions.length).fill(null);
    let submitted = false;
    // مرحلة التقييم الذاتي بعد انتهاء الامتحان وقبل اعتماد النتيجة
    let selfGrading = false;
    let timerInterval = null;

    if (mode === "exam") {
      let totalSec = (parseInt(getQueryParam("duration") || String(exam.durationMin || 20), 10) || 20) * 60;
      const timerBar = document.createElement("div");
      timerBar.id = "examLiveTimer";
      timerBar.classList.add("azhar-runner-timer");
      timerBar.style.cssText = "position:sticky;top:52px;z-index:85;background:#0f5132;color:#fff;padding:0.42rem 0.78rem;border-radius:10px;margin-bottom:0.55rem;display:flex;flex-direction:column;gap:0.28rem;font-weight:800;font-size:0.88rem;box-shadow:0 3px 10px rgba(0,0,0,0.14);";
      timerBar.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;width:100%;gap:0.5rem;"><span>وضع الامتحان الرسمي</span><span id="azharTimerVal" dir="ltr" style="font-variant-numeric:tabular-nums;"></span></div><div class="runner-progress-track runner-progress-track--light"><div id="azharTimerProg" class="runner-progress-fill runner-progress-fill--gold" style="width:0%;"></div></div>`;
      mount.parentElement.insertBefore(timerBar, mount);
      const syncTimerProg = () => {
        const src = mount.querySelector(".runner-progress-fill");
        const dst = document.getElementById("azharTimerProg");
        if (src && dst) dst.style.width = src.style.width || "0%";
      };
      if (window.MutationObserver) {
        new MutationObserver(syncTimerProg).observe(mount, { childList: true });
      }
      const updateTimerUI = () => {
        const mm = String(Math.floor(Math.max(0, totalSec) / 60)).padStart(2, "0");
        const ss = String(Math.max(0, totalSec) % 60).padStart(2, "0");
        const clk = document.getElementById("azharTimerVal");
        if (clk) clk.textContent = `⏱ ${mm}:${ss}`;
        syncTimerProg();
      };
      updateTimerUI();
      timerInterval = setInterval(() => {
        if (submitted || selfGrading) {
          clearInterval(timerInterval);
          return;
        }
        totalSec--;
        updateTimerUI();
        if (totalSec <= 0) {
          clearInterval(timerInterval);
          endExam(true);
        }
      }, 1000);
    }

    function hasChoices(q) {
      return Array.isArray(q.options) && q.options.length > 0;
    }

    function hasTypedAnswer(ans) {
      return Boolean(ans && typeof ans.text === "string" && ans.text.trim());
    }

    function isQuestionAnswered(q, ans) {
      if (hasChoices(q)) return typeof ans === "number";
      return Boolean(ans && (hasTypedAnswer(ans) || ans.revealed || ans.selfCorrect !== null));
    }

    function selfCheckIndexes() {
      return exam.questions.reduce((acc, q, i) => {
        if (!hasChoices(q) && hasTypedAnswer(userAnswers[i])) acc.push(i);
        return acc;
      }, []);
    }

    function pendingSelfChecks() {
      return selfCheckIndexes().filter((i) => userAnswers[i].selfCorrect === null || userAnswers[i].selfCorrect === undefined);
    }

    function scrollToEl(el) {
      if (!el || !el.scrollIntoView) return;
      el.style.scrollMarginTop = "130px";
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    function finalizeResult() {
      selfGrading = false;
      submitted = true;
      const label = document.querySelector("#examLiveTimer span");
      if (label) label.textContent = "تم اعتماد نتيجة الامتحان";
      renderQuiz();
      scrollToEl(mount.querySelector(".certificate-box"));
    }

    function endExam(timedOut) {
      if (submitted || selfGrading) return;
      if (timerInterval) clearInterval(timerInterval);
      if (mode === "exam" && selfCheckIndexes().length) {
        selfGrading = true;
        const label = document.querySelector("#examLiveTimer span");
        if (label) label.textContent = timedOut ? "انتهى الوقت — مرحلة التقييم الذاتي" : "مرحلة التقييم الذاتي";
        renderQuiz();
        scrollToEl(document.getElementById("selfGradePanel"));
        return;
      }
      if (mode === "exam") {
        finalizeResult();
        return;
      }
      submitted = true;
      renderQuiz();
    }

    function updateProgress() {
      const total = exam.questions.length;
      const answered = exam.questions.filter((q, i) => isQuestionAnswered(q, userAnswers[i])).length;
      const pct = Math.round((answered / Math.max(1, total)) * 100);
      const label = mount.querySelector(".runner-progress-label strong");
      const track = mount.querySelector(".runner-progress-track");
      const fill = mount.querySelector(".runner-progress-fill");
      const timerFill = document.getElementById("azharTimerProg");
      if (label) label.textContent = answered.toLocaleString("en-US");
      if (track) track.setAttribute("aria-valuenow", String(pct));
      if (fill) fill.style.width = pct + "%";
      if (timerFill) timerFill.style.width = pct + "%";
    }

    function isQuestionCorrect(q, ans) {
      const hasOptions = Array.isArray(q.options) && q.options.length > 0;
      if (hasOptions) return ans === q.answer;
      return Boolean(ans && ans.selfCorrect === true);
    }

    function renderQuiz() {
      try {
        const answeredCount = exam.questions.filter((q, i) => isQuestionAnswered(q, userAnswers[i])).length;
        const score = exam.questions.reduce((acc, q, i) => acc + (isQuestionCorrect(q, userAnswers[i]) ? 1 : 0), 0);
        const certDate = new Date().toLocaleDateString("en-GB");
        const locked = submitted || selfGrading;
        const selfChecks = selfGrading ? selfCheckIndexes() : [];
        const pending = selfGrading ? pendingSelfChecks() : [];
        mount.dataset.runnerPhase = submitted ? "done" : (selfGrading ? "self-grade" : "answering");

        mount.innerHTML = `
          <div class="card runner-head-card">
            <div class="runner-head-top">
              <div class="runner-head-meta">
                <span class="badge badge-grade">${esc(exam.grade)}</span>
                <span class="badge badge-track">${mode === "exam" ? "وضع الامتحان الرسمي" : "تدريب التفاعلي"}</span>
              </div>
              <h1 class="runner-head-title">${esc(exam.title)}</h1>
            </div>
            <div class="runner-head-actions no-print">
              <a class="btn btn-outline btn-sm" href="${BASE}exams.html">جميع الاختبارات</a>
              <button type="button" id="shareExamBtn" class="btn btn-gold btn-sm"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg><span>مشاركة الاختبار</span></button>
            </div>
            <div class="runner-progress-wrap">
              <div class="runner-progress-label">تمت الإجابة عن <strong>${answeredCount.toLocaleString("en-US")}</strong> من أصل <strong>${exam.questions.length.toLocaleString("en-US")}</strong> سؤال</div>
              <div class="runner-progress-track" role="progressbar" aria-valuenow="${Math.round((answeredCount / Math.max(1, exam.questions.length)) * 100)}" aria-valuemin="0" aria-valuemax="100"><div class="runner-progress-fill" style="width:${Math.round((answeredCount / Math.max(1, exam.questions.length)) * 100)}%;"></div></div>
            </div>
          </div>

          ${selfGrading ? `
            <div class="card no-print" id="selfGradePanel" role="status" style="margin-bottom:1rem; border-inline-start:4px solid #d4af37;">
              <h2 style="font-size:1.1rem; font-weight:800; margin:0 0 0.4rem;">انتهى الامتحان — قيّم إجاباتك المكتوبة</h2>
              <p style="margin:0 0 0.5rem;">قارن إجابتك في كل سؤال بالإجابة النموذجية ثم اختر التقييم المناسب. ستصدر النتيجة والشهادة بعد إتمام التقييم.</p>
              <strong>تم تقييم ${(selfChecks.length - pending.length).toLocaleString("en-US")} من ${selfChecks.length.toLocaleString("en-US")}</strong>
            </div>
          ` : ""}

          ${exam.questions.map((q, qi) => {
            const hasOptions = Array.isArray(q.options) && q.options.length > 0;
            const picked = userAnswers[qi];
            if (selfGrading && !selfChecks.includes(qi)) return "";

            if (hasOptions) {
              const showResult = (mode === "training" && picked !== null) || submitted;
              const _hasTashkeel = /[\u064B-\u0652]/.test(String(q.q || ""));
              const _optLetters = ["أ", "ب", "ج", "د", "هـ", "و"];
              return `
                <div class="card q-card">
                  <div class="q-card-head">
                    <span class="q-num-pill">سؤال ${(qi + 1).toLocaleString("en-US")} / ${exam.questions.length.toLocaleString("en-US")}</span>
                    <button type="button" class="btn btn-outline btn-sm no-print q-speak-btn" data-speak="${qi}" title="قراءة صوتية" aria-label="قراءة السؤال صوتياً"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg><span>استماع</span></button>
                  </div>
                  <h3 class="question-text q-stem${_hasTashkeel ? " has-tashkeel" : ""}">${window.formatAzharMath ? window.formatAzharMath(q.q) : esc(q.q)}${window.renderAzharQSvg?window.renderAzharQSvg(q):""}</h3>
                  <div class="q-options-list">
                    ${(Array.isArray(q.options) ? q.options : []).map((opt, oi) => {
                      let cls = "option-btn";
                      if (showResult) {
                        if (oi === q.answer) cls += " correct";
                        else if (oi === picked && picked !== q.answer) cls += " wrong";
                      } else if (oi === picked) {
                        cls += " selected";
                      }
                      const _lbl = _optLetters[oi] || (oi + 1).toLocaleString("en-US");
                      const _optCls = /[\u064B-\u0652]/.test(String(opt || "")) ? "opt-body has-tashkeel" : "opt-body";
                      return `<button type="button" class="${cls}" data-q="${qi}" data-o="${oi}"><span class="opt-letter" aria-hidden="true">${_lbl}</span><span class="${_optCls}">${window.formatAzharMath ? window.formatAzharMath(opt) : esc(opt)}</span></button>`;
                    }).join("")}
                  </div>
                  ${showResult && q.rationale ? `<div class="rationale-box"><strong>التعليل العلمي:</strong> ${window.formatAzharMath ? window.formatAzharMath(q.rationale) : esc(q.rationale)}</div>` : ""}
                </div>
              `;
            }

            // عرض تفاعلي للأسئلة غير المصحَّحة آلياً (مقالي / توصيل / ترتيب)
            const normalizeTypeFn = (typeof normalizeQuestionType === 'function') ? normalizeQuestionType : ((typeof window.normalizeQuestionType === 'function') ? window.normalizeQuestionType : ((q) => String((q && (q.type || q['نوع_السؤال'])) || '').toLowerCase()));
          const qType = normalizeTypeFn(q);
            const typeLabel = qType === "matching" ? "توصيل (تحقق ذاتي)" : (qType === "ordering" ? "ترتيب (تحقق ذاتي)" : (qType === "complete" ? "أكمل (تحقق ذاتي)" : "سؤال مقالي"));
            const essayState = picked || { text: "", revealed: false, selfCorrect: null };
            const showModel = (mode === "training" && essayState.revealed) || locked;
            const canSelfGrade = selfGrading || !submitted;
            return `
              <div class="card" style="margin-bottom:1rem;">
                <div style="display:flex; justify-content:space-between; gap:0.5rem; align-items:flex-start; margin-bottom:0.75rem;">
                  <h3 style="font-size:1.05rem; font-weight:800; margin:0;">
                    <span style="color:var(--primary);">${(qi + 1).toLocaleString("en-US")}.</span>
                    <span class="badge badge-track" style="margin-inline-end:0.35rem;">${esc(typeLabel)}</span>
                    ${window.formatAzharMath ? window.formatAzharMath(q.q) : esc(q.q)}${window.renderAzharQSvg?window.renderAzharQSvg(q):""}
                  </h3>
                  <button type="button" class="btn btn-outline btn-sm no-print" data-speak="${qi}" title="قراءة صوتية">🔊</button>
                </div>
                <textarea class="form-control essay-answer-box" data-essay-input="${qi}" rows="3" placeholder="اكتب إجابتك هنا، ثم قارنها بالإجابة النموذجية." ${locked ? "readonly" : ""}>${esc(essayState.text)}</textarea>
                ${!submitted && mode === "training" && !essayState.revealed ? `
                  <div style="margin-top:0.6rem;">
                    <button type="button" class="btn btn-outline btn-sm" data-reveal-essay="${qi}">👁️ عرض الإجابة النموذجية للتقييم</button>
                  </div>
                ` : ""}
                ${showModel ? `
                  <div class="rationale-box">
                    <div style="color:#0f5132; font-weight:800; margin-bottom:0.35rem;">✅ الإجابة النموذجية: ${esc(q.modelAnswer || q.rationale || "")}</div>
                    ${q.rationale && q.rationale !== q.modelAnswer ? `<div><strong>التعليل العلمي:</strong> ${window.formatAzharMath ? window.formatAzharMath(q.rationale) : esc(q.rationale)}</div>` : ""}
                    ${submitted && mode === "exam" ? `
                      <div style="margin-top:0.5rem; font-weight:800;">${!hasTypedAnswer(essayState) ? "لم تُكتب إجابة لهذا السؤال." : (essayState.selfCorrect === true ? "✅ تقييمك: إجابة صحيحة" : "❌ تقييمك: تحتاج إلى مراجعة")}</div>
                    ` : ""}
                    ${canSelfGrade ? `
                      <div style="display:flex; gap:0.5rem; flex-wrap:wrap; margin-top:0.65rem;" class="no-print">
                        <button type="button" class="btn btn-sm ${essayState.selfCorrect === true ? "btn-primary" : "btn-outline"}" data-self-grade="${qi}" data-val="1">✅ إجابتي مطابقة (صحيحة)</button>
                        <button type="button" class="btn btn-sm ${essayState.selfCorrect === false ? "btn-gold" : "btn-outline"}" data-self-grade="${qi}" data-val="0">❌ أحتاج لمراجعة الإجابة</button>
                      </div>
                    ` : ""}
                  </div>
                ` : ""}
              </div>
            `;
          }).join("")}

          <div class="card no-print" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.75rem;">
            <button type="button" id="finishQuizBtn" class="btn btn-primary"${pending.length ? ' disabled style="opacity:0.6;cursor:not-allowed;"' : ""}>${selfGrading && pending.length ? `قيّم ${pending.length.toLocaleString("en-US")} إجابة متبقية لاعتماد النتيجة` : (mode === "exam" && !locked && exam.questions.some((q) => !hasChoices(q)) ? "إنهاء الامتحان وعرض النتيجة" : "اعتماد النتيجة وإصدار الشهادة")}</button>
            <button type="button" id="retryQuizBtn" class="btn btn-outline">إعادة المحاولة</button>
          </div>

          ${submitted ? `
            <div class="certificate-box" data-score="${score}" data-total="${exam.questions.length}">
              <div style="margin:0.65rem 0;" class="no-print">
                <input id="certStudentNameInput" type="text" placeholder="اكتب اسمك الثلاثي كما تريده في الشهادة." style="padding:0.45rem 0.75rem;border-radius:8px;border:1px solid #ccc;width:100%;max-width:340px;text-align:center;font-family:inherit;" />
              </div>
              <div id="certStudentNameDisplay" style="font-size:1.15rem;font-weight:900;color:#0f5132;margin-bottom:0.35rem;"></div>
              <div style="font-size:2.2rem;">🏆</div>
              <h2 style="margin:0.35rem 0; color:#0f5132;">شهادة اجتياز اختبار إلكتروني — الأزهر الشريف</h2>
              <p style="margin:0.35rem 0;"><strong>المادة / النموذج:</strong> ${esc(exam.title)}</p>
              <p style="font-size:1.25rem; font-weight:800; color:#0a3622;">
                النتيجة المحققة: ${score.toLocaleString("en-US")} / ${exam.questions.length.toLocaleString("en-US")}
                (${Math.round((score / Math.max(1, exam.questions.length)) * 100).toLocaleString("en-US")}%)
              </p>
              <p style="font-size:0.9rem; color:#52615a;">تاريخ الإصدار: ${certDate}</p>
              <button type="button" class="btn btn-primary btn-sm no-print" onclick="window.print()">🖨️ طباعة / حفظ الشهادة PDF</button>
            </div>
          ` : ""}
        `;

        mount.querySelectorAll(".option-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            if (submitted || selfGrading) return;
            const qi = Number(btn.getAttribute("data-q"));
            const oi = Number(btn.getAttribute("data-o"));
            userAnswers[qi] = oi;
            const isCorrect = oi === exam.questions[qi].answer;
            if (window.AzharSpacedReview) {
              window.AzharSpacedReview.recordResult(exam.questions[qi].id, isCorrect);
            }
            renderQuiz();
          });
        });

        mount.querySelectorAll("[data-essay-input]").forEach((ta) => {
          ta.addEventListener("input", () => {
            const qi = Number(ta.getAttribute("data-essay-input"));
            const prev = userAnswers[qi] || { text: "", revealed: false, selfCorrect: null };
            if (submitted || selfGrading) return;
            userAnswers[qi] = { ...prev, text: ta.value };
            updateProgress();
          });
        });

        mount.querySelectorAll("[data-reveal-essay]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const qi = Number(btn.getAttribute("data-reveal-essay"));
            const prev = userAnswers[qi] || { text: "", revealed: false, selfCorrect: null };
            userAnswers[qi] = { ...prev, revealed: true };
            renderQuiz();
          });
        });

        mount.querySelectorAll("[data-self-grade]").forEach((btn) => {
          btn.addEventListener("click", () => {
            if (submitted) return;
            const qi = Number(btn.getAttribute("data-self-grade"));
            const isCorrect = btn.getAttribute("data-val") === "1";
            const prev = userAnswers[qi] || { text: "", revealed: true, selfCorrect: null };
            userAnswers[qi] = { ...prev, revealed: true, selfCorrect: isCorrect };
            if (window.AzharSpacedReview) {
              window.AzharSpacedReview.recordResult(exam.questions[qi].id, isCorrect);
            }
            renderQuiz();
          });
        });

        mount.querySelectorAll("[data-speak]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const qi = Number(btn.getAttribute("data-speak"));
            if (window.speakQuestion) window.speakQuestion(exam.questions[qi].q);
          });
        });

        const certInput = document.getElementById("certStudentNameInput");
        const certDisplay = document.getElementById("certStudentNameDisplay");
        if (certInput && certDisplay) {
          certInput.addEventListener("input", () => {
            certDisplay.textContent = certInput.value.trim() ? "تُمنح هذه الشهادة للطالب/ة: " + certInput.value.trim() : "";
          });
        }

        const finishBtn = document.getElementById("finishQuizBtn");
        if (finishBtn) {
          finishBtn.addEventListener("click", () => {
            if (selfGrading) {
              if (!pendingSelfChecks().length) finalizeResult();
              return;
            }
            endExam(false);
          });
        }
        const retryBtn = document.getElementById("retryQuizBtn");
        if (retryBtn) {
          retryBtn.addEventListener("click", () => {
            window.__AZHAR_SKIP_BEFOREUNLOAD = true;
        window.onbeforeunload = null;
        window.location.reload();
          });
        }
        const shareBtn = document.getElementById("shareExamBtn");
        if (shareBtn) {
          shareBtn.addEventListener("click", () => {
            if (navigator.share) {
              navigator.share({ title: exam.title, url: window.location.href }).catch(() => {});
            } else if (navigator.clipboard) {
              navigator.clipboard.writeText(window.location.href).catch(() => {});
              shareBtn.textContent = "✅ تم نسخ الرابط";
            }
          });
        }
        } catch (err) {
          console.error("renderQuiz error:", err);
          mount.innerHTML = `<div class="card" style="border-color:#b91c1c;">تعذر عرض الأسئلة: ${esc(err && err.message ? err.message : String(err))}</div>`;
        }

    }

    renderQuiz();
  }

  async function initReviewPage() {
    const mount = document.getElementById("reviewMount");
    if (!mount) return;
    const gradeFilter = document.getElementById("reviewGradeFilter");
    const searchInput = document.getElementById("reviewSearchInput");
    const PAGE_SIZE = 5;

    const qGrade = getQueryParam("grade");
    if (qGrade && gradeFilter && Array.from(gradeFilter.options).some((o) => o.value === qGrade)) gradeFilter.value = qGrade;

    let page = 0;
    let lastKey = "";
    let renderTimer = null;
    const searchCache = new WeakMap();

    function ensureReviewData(targetGrade) {
      const lazy = window.AzharLazyDB;
      if (!lazy) return;
      const target = targetGrade || "all";
      const job = target === "all" ? lazy.loadAllGrades() : lazy.loadGradeChunk(target);
      Promise.resolve(job).then(scheduleRender).catch(() => {});
    }

    function searchText(ex) {
      const qs = Array.isArray(ex.questions) ? ex.questions : [];
      const hit = searchCache.get(ex);
      if (hit && hit.n === qs.length) return hit.text;
      const text = norm(ex.title + " " + qs.map((x) => x.q + " " + x.rationale + " " + (x.modelAnswer || "")).join(" "));
      searchCache.set(ex, { n: qs.length, text });
      return text;
    }

    function pager(pages, total) {
      if (pages <= 1) return "";
      return `
        <nav class="card review-pager no-print" aria-label="صفحات المراجعة" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.6rem; margin-bottom:1.1rem;">
          <button type="button" class="btn btn-outline btn-sm" data-review-page="${page - 1}"${page === 0 ? " disabled" : ""}>السابق</button>
          <span>صفحة ${(page + 1).toLocaleString("en-US")} من ${pages.toLocaleString("en-US")} • ${total.toLocaleString("en-US")} مادة</span>
          <button type="button" class="btn btn-outline btn-sm" data-review-page="${page + 1}"${page >= pages - 1 ? " disabled" : ""}>التالي</button>
        </nav>`;
    }

    function render() {
      clearTimeout(renderTimer);
      const gVal = (gradeFilter && gradeFilter.value) ? gradeFilter.value : "all";
      const qVal = norm(searchInput ? searchInput.value : "");
      const stageVal = mount.dataset.scopeStage || "all";
      const trackVal = mount.dataset.scopeTrack || "all";
      const key = [gVal, qVal, stageVal, trackVal].join("|");
      if (key !== lastKey) {
        page = 0;
        lastKey = key;
      }
      const all = Array.isArray(window.EXAMS_DATA) ? window.EXAMS_DATA : [];
      const filtered = all.filter((ex) => {
        if (gVal !== "all" && ex.gradeKey !== gVal) return false;
        if (gVal === "all" && stageVal !== "all" && !norm(ex.stage).includes(norm(stageVal))) return false;
        if (trackVal !== "all" && !norm(ex.subjectType || ex.track).includes(norm(trackVal))) return false;
        if (qVal && !searchText(ex).includes(qVal)) return false;
        return true;
      });

      const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
      page = Math.min(Math.max(0, page), pages - 1);
      const visible = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
      const nav = pager(pages, filtered.length);

      mount.innerHTML = visible.length ? nav + visible.map((ex) => `
        <div class="card" data-subject="${esc(ex.subject || "")}" data-grade="${esc(ex.gradeKey || "")}" style="margin-bottom:1.1rem;">
          <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.75rem;">
            <h2 style="font-size:1.12rem; font-weight:800; margin:0; color:var(--primary);">${esc(ex.title)}</h2>
            <span class="badge">${esc(ex.grade)}</span>
          </div>
          ${(Array.isArray(ex.questions) ? ex.questions : []).map((q, i) => {
            const correctText = (Array.isArray(q.options) && q.options.length > 0 && q.options[q.answer] !== undefined)
              ? q.options[q.answer]
              : (q.modelAnswer || "");
            return `
              <div style="padding:0.75rem 0; border-top:1px solid var(--border);">
                <div style="font-weight:700; margin-bottom:0.35rem;">${(i + 1).toLocaleString("en-US")}. ${window.formatAzharMath ? window.formatAzharMath(q.q) : esc(q.q)}${window.renderAzharQSvg?window.renderAzharQSvg(q):""}</div>
                <div style="color:#198754; font-weight:800; font-size:0.92rem;">✅ الإجابة الصحيحة: ${esc(correctText)}</div>
                <div style="color:var(--text-muted); font-size:0.88rem; margin-top:0.2rem;">💡 التعليل: ${window.formatAzharMath ? window.formatAzharMath(q.rationale) : esc(q.rationale)}</div>
              </div>
            `;
          }).join("")}
        </div>
      `).join("") + nav : `<div class="card">لا توجد نتائج مطابقة.</div>`;
    }

    function scheduleRender() {
      clearTimeout(renderTimer);
      renderTimer = setTimeout(render, 120);
    }

    mount.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-review-page]");
      if (!btn || btn.disabled) return;
      page = Number(btn.getAttribute("data-review-page")) || 0;
      render();
      mount.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    if (gradeFilter) {
      gradeFilter.addEventListener("change", () => {
        scheduleRender();
        ensureReviewData(gradeFilter.value);
      });
    }
    if (searchInput) searchInput.addEventListener("input", scheduleRender);
    window.addEventListener("azhar:dbloaded", scheduleRender);
    render();
    ensureReviewData(gradeFilter ? gradeFilter.value : "all");
  }

  function initMistakesPage() {
    const mount = document.getElementById("mistakesMount");
    if (!mount) return;
    const list = (window.EXTRA_DATA && window.EXTRA_DATA.commonMistakes) || [];
    mount.innerHTML = `
      <div class="grid-2">
        ${list.map((m) => `
          <div class="card">
            <span class="badge badge-track">${esc(m.subject)}</span>
            <p style="color:var(--danger); font-weight:700; margin:0.6rem 0 0.35rem;">❌ الخطأ الشائع: ${esc(m.mistake)}</p>
            <p style="color:var(--primary); font-weight:700; margin:0;">✅ التصحيح المعتمد: ${esc(m.correction)}</p>
          </div>
        `).join("")}
      </div>
    `;
  }

  function initGamePage() {
    const mount = document.getElementById("gameMount");
    if (!mount) return;
    const pairs = (window.EXTRA_DATA && window.EXTRA_DATA.matchingPairs) || [];
    let selectedLeft = null;
    const matched = new Set();
    const rightShuffled = pairs.map((p, i) => ({ idx: i, text: p.right })).sort(() => Math.random() - 0.5);

    function render() {
      mount.innerHTML = `
        <div class="card">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
            <h2 class="section-title" style="margin:0;">🎮 لعبة التوصيل والمطابقة التفاعلية</h2>
            <span class="badge">المطابق: ${matched.size.toLocaleString("en-US")} / ${pairs.length.toLocaleString("en-US")}</span>
          </div>
          <div class="grid-2">
            <div>
              <h3 style="font-size:1rem; margin-bottom:0.5rem;">المفهوم أو القاعدة</h3>
              ${pairs.map((p, i) => `
                <button type="button" class="option-btn ${matched.has(i) ? "correct" : (selectedLeft === i ? "selected" : "")}" data-left="${i}" ${matched.has(i) ? "disabled" : ""}>
                  ${esc(p.left)}
                </button>
              `).join("")}
            </div>
            <div>
              <h3 style="font-size:1rem; margin-bottom:0.5rem;">التعريف أو الحكم المطابق</h3>
              ${rightShuffled.map((r) => `
                <button type="button" class="option-btn ${matched.has(r.idx) ? "correct" : ""}" data-right="${r.idx}" ${matched.has(r.idx) ? "disabled" : ""}>
                  ${esc(r.text)}
                </button>
              `).join("")}
            </div>
          </div>
        </div>
      `;

      mount.querySelectorAll("[data-left]").forEach((btn) => {
        btn.addEventListener("click", () => {
          selectedLeft = Number(btn.getAttribute("data-left"));
          render();
        });
      });

      mount.querySelectorAll("[data-right]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const rightIdx = Number(btn.getAttribute("data-right"));
          if (selectedLeft !== null && selectedLeft === rightIdx) {
            matched.add(rightIdx);
            selectedLeft = null;
            render();
          }
        });
      });
    }
    render();
  }

  function initSchedulePage() {
    const mount = document.getElementById("scheduleMount");
    if (!mount || !window.AZHAR_SCHEDULE_PLAN) return;
    const plan = window.AZHAR_SCHEDULE_PLAN;
    mount.innerHTML = `
      <div class="card" style="margin-bottom:1.25rem;">
        <h1 class="section-title">${esc(plan.title)}</h1>
        <p class="section-subtitle">${esc(plan.subtitle)} — آخر تحديث: ${esc(plan.updatedAt)}</p>
        <h3 style="margin-top:1.1rem; color:var(--primary);">📅 الخريطة الزمنية المعتمدة</h3>
        <div class="grid-2">
          ${plan.timeline.map((t) => `
            <div style="padding:0.75rem; border:1px solid var(--border); border-radius:10px; background:var(--bg-soft);">
              <strong style="color:var(--primary);">${esc(t.date)}</strong>
              <div>${esc(t.label)}</div>
            </div>
          `).join("")}
        </div>
      </div>

      <div class="card" style="margin-bottom:1.25rem;">
        <h3 style="margin-top:0; color:var(--primary);">🗓️ فترات امتحانات الفصل الدراسي الأول</h3>
        <div class="grid-2">
          ${plan.examWindows.map((w) => `
            <div style="padding:0.75rem; border:1px solid var(--border); border-radius:10px;">
              <strong>${esc(w.stageGroup)}</strong>
              <div style="color:var(--primary); font-weight:700;">${esc(w.period)}</div>
            </div>
          `).join("")}
        </div>
      </div>

      <div class="card">
        <h3 style="margin-top:0; color:var(--primary);">📌 ضوابط المناهج 2026/2027</h3>
        <ul style="padding-right:1.2rem;">
          ${plan.curriculumNotes.map((n) => `<li style="margin-bottom:0.45rem;">${esc(n)}</li>`).join("")}
        </ul>
      </div>
    `;
  }

  function enhanceHeaderAndCountdown() {
    const header = document.getElementById("siteHeader");
    if (header && !document.getElementById("mobileNavToggle")) {
      const nav = header.querySelector(".nav-links, #mainNavLinks");
      const inner = header.querySelector(".header-inner") || header;
      if (nav) {
        nav.id = nav.id || "mainNavLinks";
        const btn = document.createElement("button");
        btn.type = "button";
        btn.id = "mobileNavToggle";
        btn.className = "mobile-nav-toggle";
        btn.setAttribute("aria-expanded", "false");
        btn.textContent = "☰ القائمة";
        btn.addEventListener("click", () => {
          const open = nav.classList.toggle("is-open");
          btn.setAttribute("aria-expanded", String(open));
        });
        inner.insertBefore(btn, nav);
      }
    }

    const schedMain = document.querySelector('[data-page="schedule"] main, body[data-page="schedule"] .container');
    if (schedMain && !document.getElementById("liveExamCountdownBar") && !document.getElementById("azharScheduleCountdown")) {
      const targetDate = new Date("2027-01-13T09:00:00+02:00").getTime();
      const box = document.createElement("div");
      box.id = "liveExamCountdownBar";
      box.className = "card";
      box.style.cssText = "margin-bottom:1rem;border-right:4px solid #d4af37;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0.75rem;";
      const tick = () => {
        const diff = Math.max(0, targetDate - Date.now());
        const d = Math.floor(diff / 86400000);
        const h = Math.floor((diff % 86400000) / 3600000);
        const m = Math.floor((diff % 3600000) / 60000);
        box.innerHTML =
          "<strong>⏳ العدّ التنازلي لامتحانات الشهادتين الفصل الدراسي الأول 2026 / 2027:</strong>" +
          '<span class="badge" dir="ltr">' + d + " يوم : " + h + " ساعة : " + m + " دقيقة</span>";
      };
      tick();
      setInterval(tick, 60000);
      schedMain.prepend(box);
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    renderHeader();
    renderSocialNews();
    bindFacebookLinks();
    renderFooter();
    enhanceHeaderAndCountdown();
    const page = document.body.getAttribute("data-page");
    if (page === "exams") Promise.resolve(window.AZHAR_DB_READY).then(() => { initExamsPage(); });
    if (page === "runner") Promise.resolve(window.AZHAR_DB_READY).then(() => { initRunnerPage(); });
    if (page === "review") Promise.resolve(window.AZHAR_DB_READY).then(() => { initReviewPage(); });
    if (page === "mistakes") Promise.resolve(window.AZHAR_DB_READY).then(() => { initMistakesPage(); });
    if (page === "game") Promise.resolve(window.AZHAR_DB_READY).then(() => { initGamePage(); });
    if (page === "schedule") Promise.resolve(window.AZHAR_DB_READY).then(() => { initSchedulePage(); });
  });
})();


/* === حقل اسم الطالب في الشهادة === */
(function () {
  document.addEventListener("DOMContentLoaded", () => {
    const observer = new MutationObserver(() => {
      const cert = document.querySelector(".certificate, .certificate-box, #certificateCard, [data-certificate]");
      if (!cert || cert.querySelector("#azharStudentNameInput")) return;
      const savedName = localStorage.getItem("azhar_student_name") || "";
      const box = document.createElement("div");
      box.style.cssText = "margin:0.75rem 0; padding:0.65rem; border:1px dashed #c9a227; border-radius:10px; background:rgba(201,162,39,0.08);";
      box.innerHTML = `
        <label for="azharStudentNameInput" style="display:block; font-weight:700; margin-bottom:0.3rem; font-size:0.9rem;">✍️ اسم الطالب/ة في الشهادة:</label>
        <input type="text" id="azharStudentNameInput" value="${savedName.replace(/"/g, "&quot;")}" placeholder="اكتب اسمك الثلاثي كما تريده في الشهادة." style="width:100%; max-width:340px; padding:0.45rem 0.7rem; border-radius:8px; border:1px solid #cbd5e1;" />
        <div id="azharCertPrintedName" style="margin-top:0.45rem; font-size:1.1rem; font-weight:900; color:#0f3d2e;">${savedName ? "الطالب/ة: " + savedName : ""}</div>
      `;
      cert.insertBefore(box, cert.firstChild);
      const inp = document.getElementById("azharStudentNameInput");
      const out = document.getElementById("azharCertPrintedName");
      inp.addEventListener("input", () => {
        const val = inp.value.trim();
        localStorage.setItem("azhar_student_name", val);
        out.textContent = val ? "الطالب/ة: " + val : "";
      });
    });
    observer.observe(document.body, { childList: true, subtree: true });
  });
})();

/* === AZHAR_CLEANUP_DUPLICATE_BAR_V23 === */
(function () {
  document.addEventListener("DOMContentLoaded", () => {
    const oldBar = document.getElementById("azharOfficialTimerBar");
    if (oldBar) oldBar.remove();
    if (typeof EXAMS_DATA !== "undefined" && typeof window.AZHAR_NORMALIZE_EXAM_LIST === "function") {
      window.AZHAR_NORMALIZE_EXAM_LIST(EXAMS_DATA);
    }
  });
})();


/* === AZHAR_UX_FOCUS_AND_SWITCHER_V27 === */
(function () {
  if (window.__AZHAR_UX_FOCUS_V27__) return;
  window.__AZHAR_UX_FOCUS_V27__ = true;

  function initExamFocusAndSafeGuard() {
    const isRunner = /runner(?:\.html)?\/?$/i.test(window.location.pathname) || document.body.dataset.page === "runner";
    if (!isRunner) return;

    const params = new URLSearchParams(window.location.search);
    const isOfficialExam = params.get("mode") === "exam";
    let examSubmitted = false;

    document.body.classList.add("exam-focus-active");

    // تفعيل التحذير عند الخروج فقط في الامتحان الرسمي وبعد أن يجيب الطالب على سؤال واحد على الأقل
    window.addEventListener("beforeunload", function (e) { if (window.__AZHAR_SKIP_BEFOREUNLOAD) return;
      if (!isOfficialExam || examSubmitted) return;
      const mount = document.getElementById("quizMount");
      const phase = mount && mount.dataset.runnerPhase;
      if (phase === "done") return;
      const hasAnswers = phase === "self-grade" ||
        document.querySelector(".option-btn.selected, .option-btn[aria-pressed='true'], input[type='radio']:checked") ||
        Array.from(document.querySelectorAll("[data-essay-input]")).some((ta) => ta.value.trim());
      if (!hasAnswers) return;
      e.preventDefault();
      e.returnValue = "";
    });

    const obs = new MutationObserver(() => {
      const cert = document.querySelector(".certificate, .certificate-box, #certificateCard, [data-certificate]");
      if (cert) {
        examSubmitted = true;
        document.body.classList.remove("exam-focus-active");
      }
    });
    obs.observe(document.body, { childList: true, subtree: true });
  }

  function initQuickGradeContextPill() {
    // عدم التكرار إذا كان شريط grade-lock.js ظاهراً بالفعل
    if ((document.body.textContent || "").includes("الصف المفعّل")) return;
    const lockedKey = localStorage.getItem("azhar_locked_grade") || localStorage.getItem("azhar_selected_grade");
    if (!lockedKey) return;
    const grades = Array.isArray(window.AZHAR_GRADES) ? window.AZHAR_GRADES : [];
    const found = grades.find((g) => g.key === lockedKey);
    if (!found) return;

    const main = document.querySelector("main") || document.body;
    if (document.getElementById("azharActiveGradePill")) return;

    const wrap = document.createElement("div");
    wrap.id = "azharActiveGradePill";
    wrap.style.cssText = "display:flex; justify-content:center; padding-inline:1rem;";
    wrap.innerHTML = `
      <div class="azhar-grade-context-pill">
        <span>🎓 الصف النشط: ${found.shortLabel}</span>
        <button type="button" id="azharUnlockGradeBtn">تغيير الصف ⇄</button>
      </div>
    `;
    main.insertBefore(wrap, main.firstChild);

    document.getElementById("azharUnlockGradeBtn").addEventListener("click", () => {
      localStorage.removeItem("azhar_locked_grade");
      localStorage.removeItem("azhar_selected_grade");
      localStorage.removeItem("azhar_selected_grade_v2");
      window.location.href = (window.__AZHAR_BASE || (window.location.pathname.includes("/exams/") ? "../" : "./")) + "index.html#gradeHubSection";
    });
  }

  function syncHeaderOffset() {
    const header = document.getElementById("siteHeader");
    const main = document.querySelector("main") || document.getElementById("quizMount");
    if (!header) return;
    const style = window.getComputedStyle(header);
    const h = Math.ceil(header.getBoundingClientRect().height);
    if (h > 0) {
      document.documentElement.style.setProperty("--azhar-header-h", (h + 12) + "px");
      if (style.position === "fixed" && main) {
        const curPad = parseFloat(window.getComputedStyle(main).paddingTop) || 0;
        if (curPad < h + 8) main.style.paddingTop = (h + 12) + "px";
      }
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    initExamFocusAndSafeGuard();
    setTimeout(initQuickGradeContextPill, 200);
    syncHeaderOffset();
    const header = document.getElementById("siteHeader");
    if (header && "ResizeObserver" in window) {
      new ResizeObserver(syncHeaderOffset).observe(header);
    }
    window.addEventListener("resize", syncHeaderOffset);
  });
})();


/* === AZHAR_DBLOADED_LISTENER_V28 === */
window.addEventListener("azhar:dbloaded", function () {
  ["filterGrade", "reviewGradeFilter", "filterSubject", "filterSearch"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.dispatchEvent(new Event("change", { bubbles: true }));
  });
});


/* === AZHAR_UNIFIED_MENU_TOGGLE_V32 === */
(function () {
  if (window.__AZHAR_MENU_TOGGLE_V32__) return;
  window.__AZHAR_MENU_TOGGLE_V32__ = true;

  document.addEventListener("click", function (e) {
    const btn = e.target && e.target.closest("#mobileNavToggle, .mobile-nav-toggle");
    const nav = document.getElementById("mainNavLinks") || document.querySelector("#siteHeader .nav-links");
    if (!nav) return;

    if (btn) {
      e.preventDefault();
      e.stopImmediatePropagation();
      const isOpen = !nav.classList.contains("is-open");
      nav.classList.toggle("is-open", isOpen);
      nav.classList.toggle("open", isOpen);
      btn.setAttribute("aria-expanded", String(isOpen));
      btn.textContent = isOpen ? "✕ إغلاق" : "☰ القائمة";
      return;
    }

    // إغلاق القائمة تلقائياً عند الضغط خارج الهيدر
    if (nav.classList.contains("is-open") && !e.target.closest("#siteHeader")) {
      nav.classList.remove("is-open", "open");
      const toggle = document.getElementById("mobileNavToggle");
      if (toggle) {
        toggle.setAttribute("aria-expanded", "false");
        toggle.textContent = "☰ القائمة";
      }
    }
  }, true);
})();
/* === AZHAR_V9_SAFETY_PATCH === */
(function () {
  if (window.__AZHAR_V9_SAFETY_PATCH__) return;
  window.__AZHAR_V9_SAFETY_PATCH__ = true;

  function normalizeQuestionType(q) {
    const t = String((q && (q.type || q["نوع_السؤال"])) || "").toLowerCase();
    if (t.includes("essay") || t.includes("مقالي")) return "essay";
    // الترتيب والتوصيل لا يُصحَّحان آلياً بالفهرس (تسلسل وليس خياراً واحداً)، فيُعرضان للتحقق الذاتي
    // الترتيب والتوصيل يُصنّفان بنوعيهما المستقلين (matching / ordering) ويُدار تصحيحهما خارج الفهرس الرقمي
    if (t.includes("true") || t.includes("صواب") || t.includes("صح")) return "true_false";
    if (t.includes("complete") || t.includes("اكمل") || t.includes("أكمل")) return "complete";
    if (t.includes("match") || t.includes("توصيل")) return "matching";
    if (t.includes("order") || t.includes("ترتيب")) return "ordering";
    const opts = q && (q.options || q["الاختيارات"]);
    return Array.isArray(opts) && opts.length >= 2 ? "mcq" : "essay";
  }
  window.normalizeQuestionType = normalizeQuestionType;

  function scoreQuestion(q, userValue) {
    const qType = normalizeQuestionType(q);
    if (qType === "essay" || qType === "matching" || qType === "ordering" || (qType === "complete" && !((Array.isArray(q && q.options) && q.options.length > 0) || (Array.isArray(q && q["الاختيارات"]) && q["الاختيارات"].length > 0)))) {
      return { graded: false, correct: null, needsSelfCheck: true };
    }
    const ans = q && (q.answer != null ? q.answer : q["فهرس_الصحيح"] != null ? q["فهرس_الصحيح"] : q["فهرس_الإجابة"]);
    if (ans == null || userValue == null || userValue === "") {
      return { graded: true, correct: false };
    }
    return { graded: true, correct: Number(userValue) === Number(ans) };
  }

  function resolveExamDuration(examSpec, fallbackMin) {
    const candidates = [
      examSpec && examSpec.durationMin,
      examSpec && examSpec["الزمن_دقيقة"],
      examSpec && examSpec.duration_minutes,
      examSpec && examSpec.durationMinutes,
      examSpec && examSpec["الزمن_بالدقائق"],
      examSpec && examSpec["المدة_بالدقائق"]
    ];
    for (const v of candidates) {
      const n = Number(v);
      if (Number.isFinite(n) && n > 0) return n;
    }
    const fb = Number(fallbackMin);
    return Number.isFinite(fb) && fb > 0 ? fb : 30;
  }

  function shuffleInPlace(arr, rng) {
    const r = rng || Math.random;
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function detectDifficultyScheme(questions) {
    const labels = new Set(questions.map((q) => String((q && (q.difficulty || q["مستوى_الصعوبة"])) || "").trim()));
    if (labels.has("سهل") || labels.has("صعب")) return "standard";
    if (labels.has("جيد") || labels.has("متميز")) return "azhar_tier";
    return "unknown";
  }

  function getBucket(q, scheme) {
    const s = String((q && (q.difficulty || q["مستوى_الصعوبة"])) || "").trim();
    if (scheme === "standard") return s === "سهل" ? "easy" : s === "صعب" ? "hard" : "medium";
    if (scheme === "azhar_tier") return s === "متوسط" ? "easy" : s === "متميز" ? "hard" : "medium";
    return "medium";
  }

  function selectWeightedQuestions(pool, totalCount) {
    if (!Array.isArray(pool) || pool.length <= totalCount) return Array.isArray(pool) ? shuffleInPlace(pool.slice()) : [];
    const scheme = detectDifficultyScheme(pool);
    const easyTarget = Math.round(totalCount * 0.60);
    const medTarget = Math.round(totalCount * 0.25);
    const targets = { easy: easyTarget, medium: medTarget, hard: totalCount - easyTarget - medTarget };
    const byBucket = { easy: [], medium: [], hard: [] };
    pool.forEach((q) => byBucket[getBucket(q, scheme)].push(q));

    const picked = [];
    const usedIds = new Set();
    ["easy", "medium", "hard"].forEach((b) => {
      const byLesson = new Map();
      shuffleInPlace(byBucket[b].slice()).forEach((q) => {
        const k = q.lessonId || q.lesson_id || q["الدرس_id"] || q["الدرس"] || "_all";
        if (!byLesson.has(k)) byLesson.set(k, []);
        byLesson.get(k).push(q);
      });
      const lessonKeys = shuffleInPlace(Array.from(byLesson.keys()));
      let round = 0, added = 0;
      while (added < targets[b] && lessonKeys.length > 0) {
        let progressed = false;
        for (const k of lessonKeys) {
          if (added >= targets[b]) break;
          const arr = byLesson.get(k);
          if (round < arr.length) {
            const item = arr[round];
            const id = item.id || item["المعرف"] || JSON.stringify(item).slice(0, 40);
            if (!usedIds.has(id)) {
              usedIds.add(id);
              picked.push(item);
              added++;
              progressed = true;
            }
          }
        }
        if (!progressed) break;
        round++;
      }
    });

    if (picked.length < totalCount) {
      for (const q of shuffleInPlace(pool.slice())) {
        if (picked.length >= totalCount) break;
        const id = q.id || q["المعرف"] || JSON.stringify(q).slice(0, 40);
        if (!usedIds.has(id)) { usedIds.add(id); picked.push(q); }
      }
    }
    return shuffleInPlace(picked);
  }

  function findSubmitButton() {
    return (
      document.querySelector("#submitExamBtn, button[data-action='submit']") ||
      Array.from(document.querySelectorAll("button")).find((b) =>
        /تسليم|إنهاء|تصحيح|اعتماد/.test(b.textContent || "")
      ) || null
    );
  }

  window.AzharV9 = {
    normalizeQuestionType,
    scoreQuestion,
    resolveExamDuration,
    selectWeightedQuestions,
    findSubmitButton
  };

  // مزامنة مدة الامتحان من قاعدة البيانات الأصلية إن وُجدت بدلاً من تجاهلها
  if (window.AzharDataLoader && typeof window.AzharDataLoader.collectAllExams === "function") {
    const prev = window.AzharDataLoader.collectAllExams;
    if (!prev.__azharV9Wrapped) {
      const wrapped = function () {
        const list = prev.apply(this, arguments);
        const dbExams = (window.AZHAR_RELATIONAL_DB && Array.isArray(window.AZHAR_RELATIONAL_DB.exams))
          ? window.AZHAR_RELATIONAL_DB.exams
          : [];
        if (Array.isArray(list) && dbExams.length) {
          const byId = new Map(dbExams.map((e) => [String(e.id || e.exam_id || ""), e]));
          list.forEach((ex) => {
            const orig = byId.get(String(ex && ex.id));
            if (orig) {
              ex.durationMin = resolveExamDuration(orig, ex.durationMin);
            }
          });
        }
        return list;
      };
      wrapped.__azharV9Wrapped = true;
      window.AzharDataLoader.collectAllExams = wrapped;
    }
  }
})();

/* === AZHAR_ESSAY_INPUT_V34 === */
(function () {
  function upgradeOpenEndedCards() {
    document.querySelectorAll(".question-card, .q-card, [data-question-index]").forEach((card) => {
      if (card.dataset.v34Enhanced === "1") return;
      const hasChoice = card.querySelector("input[type='radio'], input[type='checkbox'], .option-btn, button[data-option-index]");
      const hasInput = card.querySelector("textarea, input[type='text']");
      if (hasChoice || hasInput) return;

      const modelBox = card.querySelector(".model-answer, .answer-box, .rationale, div[style*='background']");
      if (!modelBox) return;
      const txt = (modelBox.textContent || "").trim();
      if (txt.length < 10) return;

      card.dataset.v34Enhanced = "1";
      modelBox.style.display = "none";

      const wrap = document.createElement("div");
      wrap.style.cssText = "margin-top:0.75rem;display:flex;flex-direction:column;gap:0.5rem;";
      wrap.innerHTML =
        '<textarea rows="3" placeholder="اكتب إجابتك هنا قبل عرض الإجابة النموذجية..." ' +
        'style="width:100%;padding:0.65rem;border:1px solid #cbd5e1;border-radius:10px;font-family:inherit;font-size:0.95rem;resize:vertical;"></textarea>' +
        '<button type="button" class="btn btn-outline btn-sm" style="align-self:flex-start;">👁️ عرض الإجابة النموذجية للتقييم الذاتي</button>';

      const btn = wrap.querySelector("button");
      btn.addEventListener("click", () => {
        const shown = modelBox.style.display !== "none";
        modelBox.style.display = shown ? "none" : "block";
        btn.textContent = shown ? "👁️ عرض الإجابة النموذجية للتقييم الذاتي" : "🙈 إخفاء الإجابة النموذجية";
      });
      modelBox.parentNode.insertBefore(wrap, modelBox);
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    upgradeOpenEndedCards();
    const obs = new MutationObserver(upgradeOpenEndedCards);
    obs.observe(document.body, { childList: true, subtree: true });
  });
})();

/*==AZHAR_V43_BIND==*/
(function () {
  if (typeof window !== "undefined" && typeof window.AZHAR_V43_NORMALIZE === "function") {
    window.buildBalancedAzharQuestions = window.AZHAR_V43_PICK_BALANCED;
    window.AZHAR_NORMALIZE_EXAM_LIST = window.AZHAR_V43_NORMALIZE;
    window.AZHAR_APPLY_SINGLE_SPEC = window.AZHAR_V43_APPLY_SINGLE;
    window.AZHAR_V41_NORMALIZE = window.AZHAR_V43_NORMALIZE;
    window.AZHAR_V41_PICK_BALANCED = window.AZHAR_V43_PICK_BALANCED;
    if (Array.isArray(window.EXAMS_DATA)) {
      window.AZHAR_V43_NORMALIZE(window.EXAMS_DATA);
    }
  }
})();
/*==/AZHAR_V43_BIND==*/


/* === AZHAR_HEADER_SAFE_BOOT === */
(function () {
  function buildFallbackHeader(mount) {
    mount.innerHTML = '<header class="site-header"><div class="container nav-inner"><a class="brand" href="./index.html"><span class="brand-badge">🕌</span><span>الاختبارات التفاعلية</span></a><nav class="nav-links" id="mainNavLinks" aria-label="التنقل الرئيسي"><a href="./index.html">الرئيسية</a><a href="./exams.html">الاختبارات</a><a href="./review.html">المراجعة</a><a href="./schedule.html">الجدول</a></nav></div></header>';
  }
  function ensureHeader() {
    var mount = document.getElementById("siteHeader");
    if (!mount) return;
    if (mount.children.length === 0) {
      if (typeof window.renderHeader === "function") {
        try { window.renderHeader(); } catch (e) { console.error("renderHeader guard:", e); }
      }
      if (mount.children.length === 0) {
        buildFallbackHeader(mount);
      }
    }
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { setTimeout(ensureHeader, 0); });
  } else {
    setTimeout(ensureHeader, 0);
  }
  window.addEventListener("load", ensureHeader, { once: true });
})();

/* AZHAR_EXAMS_GRADE_JSON_FALLBACK_V36 */
(function () {
  if (document.body && document.body.getAttribute('data-page') !== 'exams' && !document.getElementById('examsGrid')) return;
  function getGradeKey() {
    try {
      var p = new URLSearchParams(window.location.search).get('grade');
      if (p) return p;
      var sel = document.getElementById('filterGrade') || document.getElementById('gradeSelect');
      if (sel && sel.value) return sel.value;
      var lock = window.AzharGradeLock && typeof window.AzharGradeLock.getGrade === 'function' ? window.AzharGradeLock.getGrade() : '';
      return lock || localStorage.getItem('azhar_selected_grade_v2') || 'prim3';
    } catch (e) { return 'prim3'; }
  }
  function renderFromGradeJson(gKey, data) {
    var grid = document.getElementById('examsGrid');
    if (!grid) return;
    var rows = Array.isArray(data) ? data : (Array.isArray(data && data.exams) ? data.exams : []);
    /* عدد أسئلة كل مادة من ملف الصف المحمّل نفسه (يظهر على البطاقة بدل 0) */
    var qCountBy = {};
    if (data && Array.isArray(data.questions)) {
      data.questions.forEach(function (q) {
        var k = q && q['المادة_id'];
        if (k) qCountBy[k] = (qCountBy[k] || 0) + 1;
      });
    }
    if (!rows.length && data && Array.isArray(data.subjects)) {
      rows = data.subjects.map(function (s, i) {
        var sid = s.id || s.subject_id || ('sub-' + i);
        return {
          id: 'rel-' + sid,
          qCount: qCountBy[sid] || 0,
          gradeKey: gKey,
          grade: s['الصف'] || s.grade || gKey,
          subject: s['اسم_المادة'] || s.name || s.subject || 'مادة أزهرية',
          title: (s['اسم_المادة'] || s.name || 'اختبار') + ' — ' + (s['الصف'] || gKey),
          durationMin: 20,
          questions: Array.isArray(s.questions) ? s.questions : []
        };
      });
    }
    if (!rows.length) return;
    var badge = document.getElementById('catalogSummaryBadge');
    if (badge) badge.textContent = rows.length + ' نموذج متاح';
    grid.innerHTML = rows.slice(0, 60).map(function (ex) {
      var id = encodeURIComponent(ex.id || '');
      var gk = encodeURIComponent(ex.gradeKey || gKey);
      var qLen = Array.isArray(ex.questions) && ex.questions.length ? ex.questions.length : (ex.qCount || 0);
      return '<article class="exam-card"><div><span class="badge">' + (ex.grade || gKey) + '</span>' +
        '<h3>' + (ex.title || ex.subject || 'اختبار') + '</h3>' +
        '<p>' + (ex.subject || '') + (qLen ? ' • ' + qLen + ' سؤال' : '') + '</p></div>' +
        '<div style="display:flex;gap:.45rem;flex-wrap:wrap;">' +
        '<a class="btn btn-primary btn-sm" href="./exams/runner.html?exam=' + id + '&grade=' + gk + '&mode=training">تدريب</a>' +
        '<a class="btn btn-outline btn-sm" href="./exams/runner.html?exam=' + id + '&grade=' + gk + '&mode=exam">امتحان بمؤقت</a>' +
        '</div></article>';
    }).join('');
  }
  window.addEventListener('load', function () {
    setTimeout(function () {
      var grid = document.getElementById('examsGrid');
      if (!grid || grid.dataset.catalogReady || grid.querySelector('.exam-card, .gh-card')) return;
      var gKey = getGradeKey();
      fetch('./database/grades/' + encodeURIComponent(gKey) + '.json', { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (data) { if (data && !grid.dataset.catalogReady) renderFromGradeJson(gKey, data); })
        .catch(function () {});
    }, 1400);
  });
})();

/* AZHAR_EXAMS_REBIND_V36 */
window.addEventListener('azhar:dbloaded', function() {
  try {
    var grid = document.getElementById('examsGrid');
    if (grid && !grid.querySelector('.exam-card, .gh-card, .card') && typeof initExamsPage === 'function') {
      initExamsPage();
    }
  } catch (e) {}
});

/* AZHAR_EXAMS_FINAL_SYNC_V38 */
(function () {
  var done = false;
  function syncExamsCatalog() {
    var grid = document.getElementById('examsGrid');
    var badge = document.getElementById('catalogSummaryBadge');
    if (!grid) return;
    var hasCards = Boolean(grid.querySelector('.exam-card, .gh-card, .card'));
    var list = Array.isArray(window.EXAMS_DATA) ? window.EXAMS_DATA : [];
    if (!hasCards && list.length && typeof initExamsPage === 'function') {
      try { initExamsPage(); } catch (e) {}
    }
    if (badge && /جاري تحميل النماذج/.test(badge.textContent || '') && list.length) {
      var qTotal = list.reduce(function (acc, ex) { return acc + (Array.isArray(ex.questions) ? ex.questions.length : 0); }, 0);
      badge.textContent = list.length.toLocaleString('en-US') + ' نموذج • ' + qTotal.toLocaleString('en-US') + ' سؤال';
    }
    if (!grid.querySelector('.exam-card, .gh-card, .card') && window.AzharLazyDB && typeof window.AzharLazyDB.loadGradeChunk === 'function') {
      var p = new URLSearchParams(window.location.search).get('grade') || localStorage.getItem('azhar_selected_grade_v2') || 'prim3';
      window.AzharLazyDB.loadGradeChunk(p).then(function () {
        if (!done && typeof initExamsPage === 'function') { done = true; try { initExamsPage(); } catch (e) {} }
      }).catch(function () {});
    }
  }
  window.addEventListener('azhar:dbloaded', syncExamsCatalog);
  if (window.AZHAR_DB_READY && typeof window.AZHAR_DB_READY.then === 'function') {
    window.AZHAR_DB_READY.then(syncExamsCatalog).catch(function () {});
  }
  setTimeout(syncExamsCatalog, 900);
})();

/* === AZHAR_EXAM_FILTER_RESYNC_V53 === */
(function () {
  var ran = false;
  function resyncOnce() {
    if (ran) return;
    var grid = document.getElementById("examsGrid");
    if (!grid) return;
    if (grid.querySelector(".card, .exam-card, .gh-card")) {
      ran = true;
      return;
    }
    if (typeof window.initExamsPage === "function") {
      ran = true;
      try { window.initExamsPage(); } catch (e) {}
    }
  }
  window.addEventListener("azhar:dbloaded", function () { setTimeout(resyncOnce, 220); }, { once: true });
})();


/* === AZHAR_UI_QUICK_CHIPS_SYNC_V54 === */
(function () {
  if (window.__AZHAR_QUICK_CHIPS_V54__) return;
  window.__AZHAR_QUICK_CHIPS_V54__ = true;
  var LABELS = {
    prim1: "1 ابتدائي", prim2: "2 ابتدائي", prim3: "3 ابتدائي",
    prim4: "4 ابتدائي", prim5: "5 ابتدائي", prim6: "6 ابتدائي",
    prep1: "1 إعدادي", prep2: "2 إعدادي", prep3: "3 إعدادي",
    sec1: "1 ثانوي", sec2_sci: "2 ثانوي علمي", sec2_art: "2 ثانوي أدبي",
    sec3_sci: "3 ثانوي علمي", sec3_art: "3 ثانوي أدبي"
  };
  function getActiveKey() {
    try {
      if (window.AzharGradeLock && typeof window.AzharGradeLock.getGrade === "function") {
        var g = window.AzharGradeLock.getGrade();
        if (g) return g;
      }
      return localStorage.getItem("azhar_locked_grade") || localStorage.getItem("azhar_selected_grade_v2") || "";
    } catch (e) { return ""; }
  }
  function escChip(s) {
    return String(s || "").replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function updateChips(forcedKey) {
    var box = document.querySelector(".hero-quick-chips");
    if (!box) return;
    var key = forcedKey || getActiveKey();
    if (!key || !LABELS[key]) return;
    var lbl = LABELS[key];
    var qk = encodeURIComponent(key);
    var chips = [
      { href: "./exams.html?grade=" + qk, text: "اختبارات " + lbl },
      { href: "./review.html?grade=" + qk, text: "مراجعة " + lbl }
    ];
    if (key === "prep3") chips.push({ href: "./prep3-social-2027.html", text: "الدراسات الموحدة" });
    else if (key === "sec2_sci") chips.push({ href: "./exams.html?grade=sec2_sci&subject=" + encodeURIComponent("التاريخ"), text: "التاريخ المحدّث" });
    else if (key === "sec1") chips.push({ href: "./exams.html?grade=sec1", text: "العلوم المتكاملة" });
    chips.push({ href: "./mistakes.html?grade=" + qk, text: "الأخطاء الشائعة" });
    chips.push({ href: "./schedule.html?grade=" + qk, text: "جدول الامتحانات" });
    box.innerHTML = '<span class="chips-caption">وصول سريع:</span>' + chips.map(function (c) {
      return '<a class="quick-chip" href="' + c.href + '">' + escChip(c.text) + "</a>";
    }).join("");
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { setTimeout(function () { updateChips(); }, 80); });
  } else {
    setTimeout(function () { updateChips(); }, 80);
  }
  window.addEventListener("azhar:gradechange", function (e) {
    updateChips(e && e.detail && e.detail.gradeKey);
  });
})();
