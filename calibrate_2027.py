#!/usr/bin/env python3
"""
معايرة بوابة اختبارات الأزهر الشريف (azhar-exams) لتتوافق مع مواصفات الترم الأول 1448هـ / 2026-2027م
- يحافظ على بنك الأسئلة الشامل (90+ سؤالاً) كاملاً دون حذف.
- يضيف شريط التبديل الفوري بين:
  1) امتحان محاكاة الترم الرسمي 2026/2027 (20 سؤالاً مضبوطاً بمؤقت 90 أو 120 دقيقة حسب الجدول الرسمي)
  2) بنك المراجعة الشاملة (90+ سؤالاً)
- يربط صفحة النماذج الاسترشادية ونماذج الأضواء 2026/2027 (prep3-social-2027.html) بالبوابة الرئيسية.
"""
import json
import re
from pathlib import Path

ROOT = Path(".")
MARKER = "<!-- AZHAR_2027_TERM_CALIBRATION -->"

INJECTED_WIDGET = """
<!-- AZHAR_2027_TERM_CALIBRATION -->
<div id="azhar2027Bar" style="background:linear-gradient(90deg,#0b3d26,#146c43);color:#fff;padding:10px 14px;border-radius:10px;margin:10px auto;max-width:960px;font-family:'Cairo',Tahoma,sans-serif;direction:rtl;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;box-shadow:0 3px 10px rgba(0,0,0,0.12);">
  <div style="font-size:0.9rem;font-weight:700;">
    📅 مواصفة الأزهر 1448هـ / 2026–2027م:
    <span id="azhar2027Meta" style="background:rgba(255,255,255,0.18);padding:2px 8px;border-radius:6px;margin-right:4px;">امتحان الترم المضبوط (20 سؤالاً – 90 دقيقة)</span>
  </div>
  <div style="display:flex;gap:6px;flex-wrap:wrap;">
    <button type="button" onclick="window.setAzhar2027Mode && window.setAzhar2027Mode('term')" style="background:#fef3c7;color:#92400e;border:none;border-radius:7px;padding:5px 11px;font-weight:800;cursor:pointer;font-family:inherit;">🎯 امتحان الترم (20 سؤالاً)</button>
    <button type="button" onclick="window.setAzhar2027Mode && window.setAzhar2027Mode('bank')" style="background:rgba(255,255,255,0.2);color:#fff;border:1px solid rgba(255,255,255,0.5);border-radius:7px;padding:5px 11px;font-weight:700;cursor:pointer;font-family:inherit;">📚 البنك الشامل (90+ سؤالاً)</button>
    <a href="prep3-social-2027.html" style="background:#fff;color:#0f5132;text-decoration:none;border-radius:7px;padding:5px 11px;font-weight:800;font-size:0.86rem;">🗺️ نماذج دراسات 3ع 2027</a>
  </div>
</div>
<script>
(function(){
  const titleText = document.title + " " + (document.body ? document.body.innerText.slice(0, 600) : "");
  const is120 = /رياضيات|بحتة|تطبيقات|أجنبية|إنجليزي|انجليزي|English|فرنسي|ألماني/i.test(titleText);
  const isQuran = /قرآن|القرآن/i.test(titleText);
  const isArt = /تربية فنية|الفنية/i.test(titleText);
  const qLimit = isArt ? 12 : (isQuran ? 14 : (/أجنبية|إنجليزي|English/i.test(titleText) ? 26 : 20));
  const mins = isArt ? 60 : (is120 ? 120 : 90);
  const metaEl = document.getElementById("azhar2027Meta");
  if (metaEl) metaEl.textContent = `امتحان الترم المضبوط (${qLimit} سؤالاً – ${mins} دقيقة)`;

  window.setAzhar2027Mode = function(mode) {
    const selectors = [".question-card", ".question", ".q-card", ".quiz-item", "[data-question]"];
    let cards = [];
    for (const sel of selectors) {
      const found = Array.from(document.querySelectorAll(sel));
      if (found.length >= 25) { cards = found; break; }
    }
    if (cards.length > qLimit) {
      cards.forEach((el, idx) => {
        el.style.display = (mode === "term" && idx >= qLimit) ? "none" : "";
      });
    }
    if (metaEl) {
      metaEl.textContent = mode === "term"
        ? `وضع امتحان الترم (${Math.min(qLimit, cards.length || qLimit)} سؤالاً – ${mins} دقيقة)`
        : `وضع البنك الشامل (${cards.length || "90+"} سؤالاً مفتوحاً)`;
    }
  };
})();
</script>
"""

INDEX_BANNER = """
<!-- AZHAR_2027_INDEX_BANNER -->
<div style="background:linear-gradient(135deg,#0f5132,#198754);color:#fff;padding:14px 18px;border-radius:12px;margin:14px auto;max-width:960px;font-family:'Cairo',Tahoma,sans-serif;direction:rtl;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;box-shadow:0 4px 12px rgba(0,0,0,0.12);">
  <div>
    <div style="font-weight:800;font-size:1.05rem;">🆕 تحديث الجداول الرسمية والنماذج الاسترشادية 1448هـ / 2026–2027م</div>
    <div style="font-size:0.88rem;opacity:0.95;">تم ضبط عدد أسئلة امتحانات الترم (18–21 مفردة / 90–120 دقيقة) + إضافة 6 نماذج تفاعلية بالخرائط لدراسات الشهادة الإعدادية 2027.</div>
  </div>
  <a href="prep3-social-2027.html" style="background:#fef3c7;color:#92400e;text-decoration:none;padding:8px 14px;border-radius:8px;font-weight:800;font-size:0.92rem;">افتح نماذج دراسات 3ع (2026/2027) ←</a>
</div>
"""

updated = 0
for html_file in sorted(ROOT.rglob("*.html")):
    if html_file.name == "prep3-social-2027.html":
        continue
    content = html_file.read_text(encoding="utf-8", errors="ignore")
    if html_file.name.lower() == "index.html":
        if "AZHAR_2027_INDEX_BANNER" not in content and "<body" in content:
            content = re.sub(r"(<body[^>]*>)", r"\1\n" + INDEX_BANNER, content, count=1, flags=re.IGNORECASE)
            html_file.write_text(content, encoding="utf-8")
            updated += 1
    else:
        if MARKER not in content and "<body" in content:
            content = re.sub(r"(<body[^>]*>)", r"\1\n" + INJECTED_WIDGET, content, count=1, flags=re.IGNORECASE)
            html_file.write_text(content, encoding="utf-8")
            updated += 1

Path(".nojekyll").touch()
print(f"Calibrated {updated} HTML pages to 2026/2027 Al-Azhar term specifications.")
