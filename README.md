# بوابة اختبارات الأزهر الشريف التفاعلية (الإصدار المحدّث الخالي من الأخطاء 2026 / 2027)

بوابة اختبارات إلكترونية شاملة لجميع صفوف المعاهد الأزهرية ومعاهد اللغات تعمل بتقنية **PWA (Offline-First)** وتضم **153 نموذجاً ومادة دراسية** بإجمالي **13,842 سؤالاً تفاعلياً بالتعليل العلمي**.

## النشر السريع داخل GitHub Codespaces (`/workspaces/azhar-exams`)
1. ارفع ملف `azhar-exams-main.zip` إلى مجلد `/workspaces/azhar-exams`.
2. نفّذ الأمر التالي في الطرفية:
```bash
unzip -o azhar-exams-main.zip && chmod +x deploy.sh clean-old-files.sh start.sh unzip-and-deploy.sh && ./deploy.sh
```
