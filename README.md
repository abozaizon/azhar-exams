# بوابة اختبارات الأزهر الشريف التفاعلية (2026 / 2027)

حزمة شاملة ومحدّثة لقطاع المعاهد الأزهرية، جاهزة للنشر المباشر على **GitHub Pages** (`https://abozaizon.github.io/azhar-exams/`).

## أبرز الإضافات والتحسينات في هذه الحزمة
1. **إضافة المرحلة الابتدائية الأزهرية كاملة (الصفوف 1–6 ابتدائي):**
   - بيانات الصفوف في `database/grades/prim1.json` إلى `database/grades/prim6.json`، وتُحمَّل عند الطلب عبر `assets/lazy-db-loader.js`، مع مراعاة إلغاء كتب «اكتشف» للصفوف 1–3 ابتدائي في خطة 2026/2027.
2. **قاعدة الأسئلة العلائقية الموحدة (5 جداول مترابطة):**
   - متوفرة بصيغ: `assets/azhar-relational-db.js`، `database/azhar_relational_db.json`، `database/schema.sql`، و`database/azhar_questions_bank_2027.csv`.
   - الجداول الخمسة: **الصفوف (`grades`)**، **المواد (`subjects`)**، **الدروس/الوحدات (`lessons`)**، **الأسئلة (`questions`)**، **الاختبارات/النماذج (`exams`)**.
3. **التوافق المنهجي الكامل 2026/2027:**
   - **الإعدادي:** التمييز بين «النحو» في الأول الإعدادي و«النحو والصرف» في الثاني الإعدادي، وتوحيد «الدراسات الاجتماعية» وإضافة «الثقافة الإسلامية» في الشهادة الإعدادية.
   - **الثانوي:** دعم نظام البكالوريا والعلوم المتكاملة والذكاء الاصطناعي في الأول الثانوي، وإدراج التاريخ المصري وإلغاء كتاب الأحياء في الثاني الثانوي العلمي، ودعم معاهد اللغات والمستوى الرفيع.
4. **توحيد الأرقام الغربية (Western Digits `0–9`):**
   - جميع العدادات والإحصاءات وشهادات الاجتياز تستخدم `en-US` و `en-GB`.
5. **العمل دون إنترنت (PWA + Service Worker) والمزامنة الحية مع Google Sheets:**
   - تخزين كافة الصفحات والأصول وبنوك الصفوف الـ 14 محلياً، مع إبقاء المزامنة الحية مع جدول «مقترحات بوابة الأزهر».

## حالة البيانات والتوثيق
<!-- AUTO_DOCS_START -->
- **آخر مزامنة (UTC):** `2026-12-30T12:23:10Z`
- **بصمة قاعدة البيانات:** `777f9220a999`
- **بصمة الكاش / النسخة:** `azhar-exams-pwa-2027-qur-f43f44560dc5-db-4c4aa2-tidy-db-821c19-ux1-ux2-ux3-ux4-ux5-db-6193a6-ux6-db-29f73c-contact1-ux7-seo1-pred1-db-db56ba-db-82806d-db-6a46a1-db-47296f-db-bf4636-db-42e20b-db-c337cf-db-d9e5d2-db-51ff85-db-80d6f9-db-8b7bfd-map1-db-27b460-db-1b39b5-db-ae1517-db-c7381c-db-ba1e21-db-dda04b-db-a449f6-qb2-fb1-social2-db-c782e8-db-777f92`
- **مصدر البيانات الموحّد:** `database/db-manifest.json` و `database/grades/grades-index.json`
- **الإحصاءات الحالية:** 192 مادة | 497 درس | 12543 سؤال | 291 سؤالاً معلّقاً
- **المرجع التفصيلي:** [docs/PLATFORM_DOCUMENTATION.md](docs/PLATFORM_DOCUMENTATION.md)
<!-- AUTO_DOCS_END -->

## أدلة إضافية
- [تشغيل المشروع على Termux](docs/TERMUX.md)

## تحديث قاعدة الأسئلة
```bash
python3 scripts/add-questions.py batch.json --dry-run   # معاينة إضافة أسئلة
python3 scripts/add-questions.py batch.json             # تطبيق مع نسخة احتياطية
python3 scripts/sync-db.py --dry-run                    # معاينة مزامنة الملفات المشتقة
python3 scripts/sync-db.py --bump-sw                    # مزامنة JS وCSV وشرائح الصفوف والبيان
python3 scripts/sync-db.py --check                      # التحقق من تطابق كل الملفات
```
