# بوابة اختبارات الأزهر الشريف التفاعلية (الإصدار المصحَّح 2026 / 2027)

بوابة اختبارات إلكترونية شاملة لطلاب المعاهد الأزهرية ومعاهد اللغات تعمل بتقنية **PWA (Offline-First)**.

## النشر السريع داخل GitHub Codespaces (`/workspaces/azhar-exams`)
1. ارفع ملف `azhar-exams-redeploy-fixed.zip` إلى مجلد `/workspaces/azhar-exams`.
2. نفّذ الأمر التالي في الطرفية:
```bash
unzip -o azhar-exams-redeploy-fixed.zip && chmod +x deploy.sh clean-old-files.sh start.sh && ./deploy.sh
```
