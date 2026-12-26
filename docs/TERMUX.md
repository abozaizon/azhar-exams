# تشغيل المشروع على Termux (أندرويد)

## 1) التثبيت لأول مرة
```bash
pkg update && pkg upgrade -y
pkg install -y git nodejs python
termux-setup-storage   # اختياري: للوصول إلى مجلد Downloads
```

## 2) فحص سلامة الكود قبل أي نشر
```bash
cd ~/azhar-exams-main
node --check assets/app.js
for f in $(find . -name '*.js' -not -path './.git/*'); do node --check "$f" || echo "FAIL: $f"; done
python3 -c "import json; json.load(open('database/db-manifest.json')); print('manifest OK')"
bash -n deploy.sh && bash -n redeploy-all.sh && bash -n update-db.sh && echo "shell scripts OK"
```

## 3) تشغيل الموقع محلياً
```bash
bash start.sh          # يشغّل http.server على المنفذ 8000
```
ثم افتح المتصفح على `http://localhost:8000`.

## 4) النشر
- شغّل السكربتات بـ `bash` مباشرةً (مثل `bash deploy.sh`) لتجنب مشاكل المسار `/usr/bin/env` في Termux.
- تأكد أن المستودع مرتبط بـ GitHub (`git remote -v`) وأن بيانات الدخول (token) مضبوطة قبل تشغيل `deploy.sh`.
- `deploy.sh` و `redeploy-all.sh` يحذفان محتويات المجلد ما عدا `.git` و `.devcontainer`، لذا شغّلهما من مجلد المشروع فقط بعد عمل نسخة احتياطية.

## 5) Google Apps Script
انسخ محتوى `Code.gs` (أو `google-apps-script/Code.gs`، وهما متطابقان الآن) إلى محرر Apps Script، ثم **Deploy → Manage deployments → Edit → New version** للحفاظ على عنوان الـ `/exec` الحالي.
