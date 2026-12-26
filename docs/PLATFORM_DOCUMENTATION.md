# توثيق منصة اختبارات الأزهر الشريف التفاعلية (2026/2027)

- **آخر تحديث (UTC):** 2026-12-25T21:33:07Z
- **بصمة النسخة / الكاش:** `azhar-exams-pwa-db-7a3ca5c09147`
- **مصدر البيانات الوحيد:** `database/db-manifest.json` و `database/azhar_relational_db.json`
- **عدد المواد:** 192
- **عدد الدروس:** 497
- **عدد الأسئلة:** 12450

## الضوابط المعمارية والتشغيلية
- **التخزين المؤقت (PWA):** تحديث `CACHE_NAME` في `sw.js` مع كل تعديل، دون إضافة `?v=` إلى مسارات HTML أو المسارات الأساسية داخل `sw.js`.
- **الأرشيف:** ملفات الأرشيف موجودة في `database/archive/term2-2027/` (وهي: `archive_manifest.json`, `archived_lessons_term2.json`, `archived_questions.json`, `archived_questions_term2.json`, `quran_t2_residue_15_20261225.json`) وفي `database/archive/` (وهي: `quran_mismatch_candidates.json`, `quran_removed_term1.json`).
- **التكامل السحابي:** جدول «مقترحات بوابة الأزهر» يحافظ على الأعمدة `A:D` للمقترحات والخلية `G1` لعداد الزيارات، مع تعقيم المدخلات ضد XSS.
- **تغليف أندرويد (TWA):** جاهزية `privacy.html` و `.nojekyll` و `.well-known/assetlinks.json`.
