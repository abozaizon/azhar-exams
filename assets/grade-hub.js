(function () {
  var GRADES = [
    { id: "prep1", name: "\u0627\u0644\u0635\u0641 \u0627\u0644\u0623\u0648\u0644 \u0627\u0644\u0625\u0639\u062f\u0627\u062f\u064a", stage: "prep" },
    { id: "prep2", name: "\u0627\u0644\u0635\u0641 \u0627\u0644\u062b\u0627\u0646\u064a \u0627\u0644\u0625\u0639\u062f\u0627\u062f\u064a", stage: "prep" },
    { id: "prep3", name: "\u0627\u0644\u0635\u0641 \u0627\u0644\u062b\u0627\u0644\u062b \u0627\u0644\u0625\u0639\u062f\u0627\u062f\u064a", stage: "prep" },
    { id: "sec1", name: "\u0627\u0644\u0635\u0641 \u0627\u0644\u0623\u0648\u0644 \u0627\u0644\u062b\u0627\u0646\u0648\u064a", stage: "sec" },
    { id: "sec2_sci", name: "\u0627\u0644\u062b\u0627\u0646\u064a \u0627\u0644\u062b\u0627\u0646\u0648\u064a \u2014 \u0639\u0644\u0645\u064a", stage: "sec" },
    { id: "sec2_art", name: "\u0627\u0644\u062b\u0627\u0646\u064a \u0627\u0644\u062b\u0627\u0646\u0648\u064a \u2014 \u0623\u062f\u0628\u064a", stage: "sec" },
    { id: "sec3_sci", name: "\u0627\u0644\u062b\u0627\u0644\u062b \u0627\u0644\u062b\u0627\u0646\u0648\u064a \u2014 \u0639\u0644\u0645\u064a", stage: "sec" },
    { id: "sec3_art", name: "\u0627\u0644\u062b\u0627\u0644\u062b \u0627\u0644\u062b\u0627\u0646\u0648\u064a \u2014 \u0623\u062f\u0628\u064a", stage: "sec" }
  ];

  var STORAGE_KEY = "azhar_selected_grade_v2";
  var params = new URLSearchParams(window.location.search);
  var isRunner = window.location.pathname.indexOf("/exams/") !== -1;
  var base = isRunner ? "../" : "";

  function normalizeGrade(raw) {
    if (!raw) return "";
    var s = String(raw).toLowerCase().trim();
    if (s === "prep1" || s.indexOf("1prep") !== -1 || s.indexOf("\u0627\u0644\u0623\u0648\u0644 \u0627\u0644\u0625\u0639\u062f\u0627\u062f\u064a") !== -1) return "prep1";
    if (s === "prep2" || s.indexOf("2prep") !== -1 || s.indexOf("\u0627\u0644\u062b\u0627\u0646\u064a \u0627\u0644\u0625\u0639\u062f\u0627\u062f\u064a") !== -1) return "prep2";
    if (s === "prep3" || s.indexOf("3prep") !== -1 || s.indexOf("\u0627\u0644\u062b\u0627\u0644\u062b \u0627\u0644\u0625\u0639\u062f\u0627\u062f\u064a") !== -1) return "prep3";
    if (s === "sec1" || s.indexOf("1sec") !== -1 || s.indexOf("\u0627\u0644\u0623\u0648\u0644 \u0627\u0644\u062b\u0627\u0646\u0648\u064a") !== -1) return "sec1";
    if (s === "sec2_sci" || s === "sec2-sci" || (s.indexOf("sec2") !== -1 && s.indexOf("sci") !== -1)) return "sec2_sci";
    if (s === "sec2_art" || s === "sec2-art" || (s.indexOf("sec2") !== -1 && (s.indexOf("art") !== -1 || s.indexOf("lit") !== -1))) return "sec2_art";
    if (s === "sec3_sci" || s === "sec3-sci" || (s.indexOf("sec3") !== -1 && s.indexOf("sci") !== -1)) return "sec3_sci";
    if (s === "sec3_art" || s === "sec3-art" || (s.indexOf("sec3") !== -1 && (s.indexOf("art") !== -1 || s.indexOf("lit") !== -1))) return "sec3_art";
    return "";
  }

  function getActiveGrade() {
    var fromUrl = normalizeGrade(params.get("grade") || params.get("g"));
    if (fromUrl) {
      try { localStorage.setItem(STORAGE_KEY, fromUrl); } catch (e) {}
      return fromUrl;
    }
    try {
      var saved = normalizeGrade(localStorage.getItem(STORAGE_KEY));
      if (saved) return saved;
    } catch (e) {}
    return "prep1";
  }

  function setActiveGrade(gid, reloadUrl) {
    var norm = normalizeGrade(gid) || "prep1";
    try { localStorage.setItem(STORAGE_KEY, norm); } catch (e) {}
    if (reloadUrl) {
      var u = new URL(window.location.href);
      u.searchParams.set("grade", norm);
      u.searchParams.delete("lesson");
      window.location.href = u.toString();
    }
  }

  function detectTrack(subj, obj) {
    var text = (subj + " " + JSON.stringify(obj || {})).toLowerCase();
    if (text.indexOf("lang") !== -1 || text.indexOf("\u0644\u063a\u0627\u062a") !== -1 || /\b(science|math|mathematics|physics|chemistry|biology)\b/i.test(subj)) {
      return "lang";
    }
    return "ar";
  }

  function harvestCatalog() {
    var catalog = {};
    GRADES.forEach(function (g) { catalog[g.id] = {}; });

    function ensureSubject(gid, subjName, trackHint) {
      if (!catalog[gid]) return null;
      var clean = String(subjName || "\u0645\u0648\u0627\u062f \u0639\u0627\u0645\u0629").trim();
      if (!catalog[gid][clean]) {
        catalog[gid][clean] = {
          name: clean,
          track: trackHint || detectTrack(clean, null),
          lessons: [],
          exams: [],
          reviews: [],
          labs: []
        };
      }
      return catalog[gid][clean];
    }

    function addUnique(arr, item, keyFn) {
      var k = keyFn(item);
      for (var i = 0; i < arr.length; i++) {
        if (keyFn(arr[i]) === k) return;
      }
      arr.push(item);
    }

    function ingestItem(item, fallbackGrade, sourceType) {
      if (!item || typeof item !== "object") return;
      var gid = normalizeGrade(item.grade || item.gradeId || item.level || item.class || fallbackGrade);
      if (!gid || !catalog[gid]) return;
      var subj = item.subject || item.subjectName || item.material || item.course || item.category || "\u0645\u0648\u0627\u062f \u0627\u0644\u0635\u0641";
      var track = item.track === "lang" || item.isLang ? "lang" : detectTrack(subj, item);
      var bucket = ensureSubject(gid, subj, track);
      var title = item.lesson || item.unit || item.title || item.name || item.topic || "";

      if (sourceType === "exam" || item.questions || item.examId || item.qCount) {
        addUnique(bucket.exams, {
          id: item.id || item.examId || "",
          title: title || subj,
          qCount: item.qCount || (Array.isArray(item.questions) ? item.questions.length : 0)
        }, function (x) { return (x.id || "") + "|" + x.title; });
      }
      if (sourceType === "review" || item.mindmap || item.infographic || item.summary || item.cards || item.flashcards) {
        addUnique(bucket.reviews, {
          id: item.id || "",
          title: title || subj
        }, function (x) { return x.title; });
      }
      if (sourceType === "lab" || item.simUrl || item.labId || item.simulation) {
        addUnique(bucket.labs, {
          id: item.id || "",
          title: title || subj
        }, function (x) { return x.title; });
      }
      if (title) {
        addUnique(bucket.lessons, {
          title: String(title).trim(),
          examId: item.id || item.examId || "",
          hasReview: Boolean(sourceType === "review" || item.mindmap || item.infographic || item.summary),
          hasLab: Boolean(sourceType === "lab" || item.simUrl || item.simulation)
        }, function (x) { return x.title; });
      }
    }

    var keys = Object.keys(window);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (/^(webkit|moz|ms|on|HTML|SVG|CSS|DOM|Window|Document|Element|Node|Event)/i.test(k)) continue;
      var val;
      try { val = window[k]; } catch (e) { continue; }
      if (!val || typeof val !== "object") continue;

      var srcType = /extra|review|mind|info/i.test(k) ? "review" : (/lab|sim/i.test(k) ? "lab" : (/exam|bank|quiz|test/i.test(k) ? "exam" : "auto"));
      if (Array.isArray(val) && val.length > 0 && val.length < 5000) {
        for (var j = 0; j < val.length; j++) {
          ingestItem(val[j], "", srcType);
        }
      } else if (!Array.isArray(val)) {
        var subKeys = Object.keys(val);
        for (var s = 0; s < subKeys.length; s++) {
          var sk = subKeys[s];
          var gMatch = normalizeGrade(sk);
          if (gMatch) {
            var gNode = val[sk];
            if (Array.isArray(gNode)) {
              gNode.forEach(function (it) { ingestItem(it, gMatch, srcType); });
            } else if (gNode && typeof gNode === "object") {
              Object.keys(gNode).forEach(function (subKey) {
                var subVal = gNode[subKey];
                if (Array.isArray(subVal)) {
                  subVal.forEach(function (it) {
                    if (typeof it === "string") {
                      ingestItem({ subject: subKey, lesson: it }, gMatch, srcType);
                    } else {
                      var copy = Object.assign({ subject: subKey }, it);
                      ingestItem(copy, gMatch, srcType);
                    }
                  });
                } else if (subVal && typeof subVal === "object") {
                  ingestItem(Object.assign({ subject: subKey }, subVal), gMatch, srcType);
                }
              });
            }
          }
        }
      }
    }

    if (catalog.prep3) {
      var soc = ensureSubject("prep3", "\u0627\u0644\u062f\u0631\u0627\u0633\u0627\u062a \u0627\u0644\u0627\u062c\u062a\u0645\u0627\u0639\u064a\u0629 (2027)", "ar");
      addUnique(soc.lessons, {
        title: "\u0627\u0644\u0645\u0648\u0633\u0648\u0639\u0629 \u0627\u0644\u062a\u0641\u0627\u0639\u0644\u064a\u0629 \u0627\u0644\u0634\u0627\u0645\u0644\u0629 \u0644\u0644\u062f\u0631\u0627\u0633\u0627\u062a 2027",
        customUrl: "prep3-social-2027.html",
        hasReview: true
      }, function (x) { return x.title; });
    }

    return catalog;
  }

  function renderTopBar(activeGrade) {
    if (document.getElementById("gh-topbar")) return;
    var bar = document.createElement("div");
    bar.id = "gh-topbar";
    bar.className = "gh-topbar";

    var optionsHtml = GRADES.map(function (g) {
      return '<option value="' + g.id + '"' + (g.id === activeGrade ? " selected" : "") + ">" + g.name + "</option>";
    }).join("");

    var path = window.location.pathname;
    var navItems = [
      { href: base + "index.html?grade=" + activeGrade, label: "\u062f\u0631\u0648\u0633 \u0627\u0644\u0635\u0641", active: path.endsWith("/") || path.endsWith("index.html") },
      { href: base + "exams.html?grade=" + activeGrade, label: "\u0627\u0644\u0627\u062e\u062a\u0628\u0627\u0631\u0627\u062a", active: path.indexOf("exams.html") !== -1 },
      { href: base + "review.html?grade=" + activeGrade, label: "\u0627\u0644\u0634\u0631\u0648\u062d\u0627\u062a \u0648\u0627\u0644\u062e\u0631\u0627\u0626\u0637", active: path.indexOf("review.html") !== -1 },
      { href: base + "mistakes.html?grade=" + activeGrade, label: "\u0627\u0644\u0623\u062e\u0637\u0627\u0621 \u0627\u0644\u0634\u0627\u0626\u0639\u0629", active: path.indexOf("mistakes.html") !== -1 },
      { href: base + "game.html?grade=" + activeGrade, label: "\u0627\u0644\u0639\u0628 \u0648\u0627\u0641\u0647\u0645", active: path.indexOf("game.html") !== -1 },
      { href: base + "resources.html?grade=" + activeGrade, label: "\u0627\u0644\u0645\u0639\u0627\u0645\u0644 \u0648\u0627\u0644\u0645\u0635\u0627\u062f\u0631", active: path.indexOf("resources.html") !== -1 },
      { href: base + "schedule.html?grade=" + activeGrade, label: "\u062c\u062f\u0648\u0644 \u0627\u0644\u0627\u0645\u062a\u062d\u0627\u0646\u0627\u062a", active: path.indexOf("schedule.html") !== -1 }
    ];

    var pillsHtml = navItems.map(function (item) {
      return '<a class="gh-pill' + (item.active ? " active" : "") + '" href="' + item.href + '">' + item.label + "</a>";
    }).join("");

    bar.innerHTML =
      '<div class="gh-topbar-inner">' +
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
          '<a class="gh-brand-link" href="' + base + 'index.html?grade=' + activeGrade + '">\u0645\u0646\u0635\u0629 \u0627\u0644\u0623\u0632\u0647\u0631 \u0627\u0644\u062a\u0639\u0644\u064a\u0645\u064a\u0629</a>' +
          '<select id="gh-grade-switcher" class="gh-grade-select" aria-label="\u0627\u062e\u062a\u0631 \u0627\u0644\u0635\u0641 \u0627\u0644\u062f\u0631\u0627\u0633\u064a">' + optionsHtml + "</select>" +
        "</div>" +
        '<nav class="gh-nav-pills">' + pillsHtml + "</nav>" +
      "</div>";

    document.body.insertBefore(bar, document.body.firstChild);
    var sel = document.getElementById("gh-grade-switcher");
    if (sel) {
      sel.addEventListener("change", function () {
        setActiveGrade(sel.value, true);
      });
    }
  }

  function renderHomeHub(activeGrade, catalog) {
    var isHome = window.location.pathname.endsWith("/") || window.location.pathname.endsWith("index.html");
    if (!isHome) return;

    var root = document.getElementById("gh-portal-root");
    if (!root) {
      root = document.createElement("section");
      root.id = "gh-portal-root";
      var topbar = document.getElementById("gh-topbar");
      if (topbar && topbar.nextSibling) {
        document.body.insertBefore(root, topbar.nextSibling);
      } else {
        document.body.appendChild(root);
      }
    }

    var activeTrack = params.get("track") || "all";
    var searchTerm = "";

    function draw() {
      var gradeObj = GRADES.filter(function (g) { return g.id === activeGrade; })[0] || GRADES[0];
      var subjectsMap = catalog[activeGrade] || {};
      var subjectNames = Object.keys(subjectsMap);

      var prepBtns = GRADES.filter(function (g) { return g.stage === "prep"; }).map(function (g) {
        var count = Object.keys(catalog[g.id] || {}).length;
        return '<button type="button" class="gh-grade-btn' + (g.id === activeGrade ? " active" : "") + '" data-gid="' + g.id + '">' +
          '<span class="gh-g-title">' + g.name + "</span>" +
          '<span class="gh-g-meta">' + (count > 0 ? count + " \u0645\u0648\u0627\u062f \u0645\u0631\u062a\u0628\u0637\u0629" : "\u0627\u0641\u062a\u062d \u062f\u0631\u0648\u0633 \u0648\u0627\u062e\u062a\u0628\u0627\u0631\u0627\u062a \u0627\u0644\u0635\u0641") + "</span>" +
        "</button>";
      }).join("");

      var secBtns = GRADES.filter(function (g) { return g.stage === "sec"; }).map(function (g) {
        var count = Object.keys(catalog[g.id] || {}).length;
        return '<button type="button" class="gh-grade-btn' + (g.id === activeGrade ? " active" : "") + '" data-gid="' + g.id + '">' +
          '<span class="gh-g-title">' + g.name + "</span>" +
          '<span class="gh-g-meta">' + (count > 0 ? count + " \u0645\u0648\u0627\u062f \u0645\u0631\u062a\u0628\u0637\u0629" : "\u0627\u0641\u062a\u062d \u062f\u0631\u0648\u0633 \u0648\u0627\u062e\u062a\u0628\u0627\u0631\u0627\u062a \u0627\u0644\u0635\u0641") + "</span>" +
        "</button>";
      }).join("");

      var filteredSubjects = subjectNames.filter(function (sname) {
        var sObj = subjectsMap[sname];
        if (activeTrack !== "all" && sObj.track !== activeTrack) return false;
        if (searchTerm) {
          var q = searchTerm.toLowerCase();
          var inSubj = sname.toLowerCase().indexOf(q) !== -1;
          var inLessons = sObj.lessons.some(function (l) { return l.title.toLowerCase().indexOf(q) !== -1; });
          return inSubj || inLessons;
        }
        return true;
      });

      var cardsHtml = "";
      if (filteredSubjects.length === 0) {
        cardsHtml =
          '<div class="gh-subj-card" style="grid-column:1/-1;text-align:center;padding:24px;">' +
            '<p style="margin:0 0 12px;font-weight:700;color:#374151;">\u062c\u0645\u064a\u0639 \u0623\u062f\u0648\u0627\u062a ' + gradeObj.name + ' \u062c\u0627\u0647\u0632\u0629 \u0645\u0646 \u0627\u0644\u0631\u0648\u0627\u0628\u0637 \u0627\u0644\u0645\u0628\u0627\u0634\u0631\u0629 \u0623\u0639\u0644\u0627\u0647.</p>' +
            '<div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;">' +
              '<a class="gh-tool-chip" href="exams.html?grade=' + activeGrade + '">\u0641\u062a\u062d \u0628\u0646\u0643 \u0623\u0633\u0626\u0644\u0629 ' + gradeObj.name + "</a>" +
              '<a class="gh-tool-chip" href="review.html?grade=' + activeGrade + '">\u0627\u0644\u0634\u0631\u0648\u062d\u0627\u062a \u0648\u0627\u0644\u062e\u0631\u0627\u0626\u0637 \u0627\u0644\u0630\u0647\u0646\u064a\u0629</a>' +
            "</div>" +
          "</div>";
      } else {
        cardsHtml = filteredSubjects.map(function (sname) {
          var sObj = subjectsMap[sname];
          var encSubj = encodeURIComponent(sname);
          var trackBadge = sObj.track === "lang"
            ? '<span class="gh-badge lang">Languages</span>'
            : '<span class="gh-badge">\u0639\u0631\u0628\u064a</span>';

          var lessonsHtml = sObj.lessons.map(function (les) {
            var encLes = encodeURIComponent(les.title);
            var examHref = les.customUrl ? les.customUrl : (les.examId ? ("exams/runner.html?id=" + encodeURIComponent(les.examId) + "&grade=" + activeGrade) : ("exams.html?grade=" + activeGrade + "&subject=" + encSubj + "&lesson=" + encLes));
            var revHref = les.customUrl ? les.customUrl : ("review.html?grade=" + activeGrade + "&subject=" + encSubj + "&lesson=" + encLes);
            return '<li class="gh-lesson-item">' +
              '<div class="gh-lesson-title">' + les.title + "</div>" +
              '<div class="gh-lesson-actions">' +
                '<a class="gh-mini-link" href="' + examHref + '">\u0627\u062e\u062a\u0628\u0627\u0631 \u0627\u0644\u062f\u0631\u0633</a>' +
                '<a class="gh-mini-link rev" href="' + revHref + '">\u0627\u0644\u0634\u0631\u062d \u0648\u0627\u0644\u062e\u0631\u064a\u0637\u0629</a>' +
                (les.hasLab ? '<a class="gh-mini-link lab" href="resources.html?grade=' + activeGrade + "&subject=" + encSubj + '&tab=labs">\u0627\u0644\u0645\u0639\u0645\u0644</a>' : "") +
              "</div>" +
            "</li>";
          }).join("");

          if (!lessonsHtml) {
            lessonsHtml = '<li class="gh-lesson-item"><div class="gh-lesson-title">\u0628\u0646\u0643 \u0627\u0644\u0623\u0633\u0626\u0644\u0629 \u0648\u0627\u0644\u0645\u0631\u0627\u062c\u0639\u0629 \u0627\u0644\u0634\u0627\u0645\u0644\u0629 \u0644\u0644\u0645\u0627\u062f\u0629</div></li>';
          }

          return '<article class="gh-subj-card">' +
            '<div class="gh-subj-head">' +
              '<h3 class="gh-subj-name">' + sname + "</h3>" +
              trackBadge +
            "</div>" +
            '<ul class="gh-lessons-list">' + lessonsHtml + "</ul>" +
            '<div class="gh-subj-footer">' +
              '<a class="gh-mini-link" href="exams.html?grade=' + activeGrade + "&subject=" + encSubj + '">\u0643\u0644 \u0627\u062e\u062a\u0628\u0627\u0631\u0627\u062a \u0627\u0644\u0645\u0627\u062f\u0629</a>' +
              '<a class="gh-mini-link rev" href="review.html?grade=' + activeGrade + "&subject=" + encSubj + '">\u0627\u0644\u0645\u0631\u0627\u062c\u0639\u0629 \u0648\u0627\u0644\u0625\u0646\u0641\u0648\u062c\u0631\u0627\u0641\u064a\u0643</a>' +
              '<a class="gh-mini-link lab" href="mistakes.html?grade=' + activeGrade + "&subject=" + encSubj + '">\u0627\u0644\u0623\u062e\u0637\u0627\u0621 \u0627\u0644\u0634\u0627\u0626\u0639\u0629</a>' +
            "</div>" +
          "</article>";
        }).join("");
      }

      root.innerHTML =
        '<div class="gh-hero-box">' +
          '<h1 class="gh-hero-title">\u0627\u062e\u062a\u0631 \u0635\u0641\u0643 \u0627\u0644\u062f\u0631\u0627\u0633\u064a \u0644\u0639\u0631\u0636 \u062c\u0645\u064a\u0639 \u062f\u0631\u0648\u0633\u0647 \u0648\u0627\u062e\u062a\u0628\u0627\u0631\u0627\u062a\u0647</h1>' +
          '<p class="gh-hero-sub">\u0643\u0644 \u0635\u0641 \u062f\u0631\u0627\u0633\u064a \u064a\u062c\u0645\u0639 \u0645\u0648\u0627\u062f\u0647 \u0648\u062f\u0631\u0648\u0633\u0647 \u0648\u0628\u0646\u0648\u0643 \u0627\u0644\u0623\u0633\u0626\u0644\u0629 \u0648\u0627\u0644\u062e\u0631\u0627\u0626\u0637 \u0627\u0644\u0630\u0647\u0646\u064a\u0629 \u0648\u0627\u0644\u0645\u0639\u0627\u0645\u0644 \u0648\u0627\u0644\u0623\u0644\u0639\u0627\u0628 \u0641\u064a \u0645\u0643\u0627\u0646 \u0648\u0627\u062d\u062f.</p>' +
          '<div class="gh-stage-label">\u0627\u0644\u0645\u0631\u062d\u0644\u0629 \u0627\u0644\u0625\u0639\u062f\u0627\u062f\u064a\u0629 \u0627\u0644\u0623\u0632\u0647\u0631\u064a\u0629</div>' +
          '<div class="gh-grades-grid">' + prepBtns + "</div>" +
          '<div class="gh-stage-label">\u0627\u0644\u0645\u0631\u062d\u0644\u0629 \u0627\u0644\u062b\u0627\u0646\u0648\u064a\u0629 \u0627\u0644\u0623\u0632\u0647\u0631\u064a\u0629</div>' +
          '<div class="gh-grades-grid">' + secBtns + "</div>" +
        "</div>" +
        '<div class="gh-workspace">' +
          '<div class="gh-ws-header">' +
            '<h2 class="gh-ws-title">\u0645\u0648\u0627\u062f \u0648\u062f\u0631\u0648\u0633: ' + gradeObj.name + "</h2>" +
            '<div class="gh-controls-row">' +
              '<button type="button" class="gh-track-btn' + (activeTrack === "all" ? " active" : "") + '" data-track="all">\u062c\u0645\u064a\u0639 \u0627\u0644\u0645\u0648\u0627\u062f</button>' +
              '<button type="button" class="gh-track-btn' + (activeTrack === "ar" ? " active" : "") + '" data-track="ar">\u0627\u0644\u0642\u0633\u0645 \u0627\u0644\u0639\u0631\u0628\u064a</button>' +
              '<button type="button" class="gh-track-btn' + (activeTrack === "lang" ? " active" : "") + '" data-track="lang">\u0642\u0633\u0645 \u0627\u0644\u0644\u063a\u0627\u062a</button>' +
              '<input type="search" id="gh-lesson-search" class="gh-search-input" value="' + searchTerm.replace(/"/g, "&quot;") + '" placeholder="\u0627\u0628\u062d\u062b \u0639\u0646 \u062f\u0631\u0633 \u0623\u0648 \u0645\u0627\u062f\u0629 \u062f\u0627\u062e\u0644 \u0627\u0644\u0635\u0641...">' +
            "</div>" +
          "</div>" +
          '<div class="gh-quick-grade-tools">' +
            '<a class="gh-tool-chip" href="exams.html?grade=' + activeGrade + '">\u0628\u0646\u0648\u0643 \u0627\u0644\u0623\u0633\u0626\u0644\u0629 \u0648\u0627\u0644\u0627\u062e\u062a\u0628\u0627\u0631\u0627\u062a</a>' +
            '<a class="gh-tool-chip" href="review.html?grade=' + activeGrade + '">\u0627\u0644\u0634\u0631\u0648\u062d\u0627\u062a \u0648\u0627\u0644\u062e\u0631\u0627\u0626\u0637 \u0627\u0644\u0630\u0647\u0646\u064a\u0629</a>' +
            '<a class="gh-tool-chip" href="resources.html?grade=' + activeGrade + '&tab=labs">\u0627\u0644\u0645\u0639\u0627\u0645\u0644 \u0627\u0644\u0627\u0641\u062a\u0631\u0627\u0636\u064a\u0629</a>' +
            '<a class="gh-tool-chip" href="mistakes.html?grade=' + activeGrade + '">\u0627\u0644\u0623\u062e\u0637\u0627\u0621 \u0627\u0644\u0634\u0627\u0626\u0639\u0629</a>' +
            '<a class="gh-tool-chip" href="game.html?grade=' + activeGrade + '">\u0627\u0644\u0639\u0628 \u0648\u0627\u0641\u0647\u0645</a>' +
            '<a class="gh-tool-chip" href="schedule.html?grade=' + activeGrade + '">\u062c\u062f\u0648\u0644 \u0648\u0645\u0648\u0627\u0635\u0641\u0627\u062a \u0627\u0644\u0627\u0645\u062a\u062d\u0627\u0646</a>' +
          "</div>" +
          '<div class="gh-subjects-grid">' + cardsHtml + "</div>" +
        "</div>";

      root.querySelectorAll(".gh-grade-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          activeGrade = btn.getAttribute("data-gid");
          setActiveGrade(activeGrade, false);
          var topSel = document.getElementById("gh-grade-switcher");
          if (topSel) topSel.value = activeGrade;
          var u = new URL(window.location.href);
          u.searchParams.set("grade", activeGrade);
          window.history.replaceState({}, "", u.toString());
          draw();
        });
      });

      root.querySelectorAll(".gh-track-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          activeTrack = btn.getAttribute("data-track");
          draw();
        });
      });

      var sInput = document.getElementById("gh-lesson-search");
      if (sInput) {
        sInput.addEventListener("input", function () {
          searchTerm = sInput.value;
          var pos = sInput.selectionStart;
          draw();
          var nextInput = document.getElementById("gh-lesson-search");
          if (nextInput) {
            nextInput.focus();
            try { nextInput.setSelectionRange(pos, pos); } catch (e) {}
          }
        });
      }
    }

    draw();
  }

  function syncNativeFilters(activeGrade) {
    var subjParam = params.get("subject") || "";
    var lessonParam = params.get("lesson") || "";

    var selects = document.querySelectorAll("select:not(#gh-grade-switcher)");
    selects.forEach(function (sel) {
      for (var i = 0; i < sel.options.length; i++) {
        var opt = sel.options[i];
        if (normalizeGrade(opt.value) === activeGrade || normalizeGrade(opt.textContent) === activeGrade) {
          if (sel.value !== opt.value) {
            sel.value = opt.value;
            sel.dispatchEvent(new Event("change", { bubbles: true }));
          }
          break;
        }
      }
    });

    var filterBtns = document.querySelectorAll("[data-grade], [data-filter]");
    filterBtns.forEach(function (b) {
      var dg = normalizeGrade(b.getAttribute("data-grade") || b.getAttribute("data-filter"));
      if (dg === activeGrade) {
        b.click();
      }
    });

    if (subjParam || lessonParam) {
      var inputs = document.querySelectorAll('input[type="search"]:not(#gh-lesson-search), input[type="text"]');
      inputs.forEach(function (inp) {
        if (!inp.value && (inp.placeholder || "").length > 0) {
          inp.value = lessonParam || subjParam;
          inp.dispatchEvent(new Event("input", { bubbles: true }));
        }
      });
    }
  }

  function init() {
    var activeGrade = getActiveGrade();
    renderTopBar(activeGrade);
    var catalog = harvestCatalog();
    renderHomeHub(activeGrade, catalog);
    setTimeout(function () { syncNativeFilters(activeGrade); }, 120);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
