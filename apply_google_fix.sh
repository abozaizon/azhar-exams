#!/usr/bin/env bash
# apply_google_fix.sh
# تطبيق إصلاح ظهور بوابة امتحانات الأزهر في بحث Google عبر الطرفية.
#
# الاستخدام من جذر المستودع (حيث يوجد index.html):
#   ./apply_google_fix.sh                  معاينة، ثم تأكيد قبل الكتابة
#   ./apply_google_fix.sh -y               تطبيق بدون تأكيد
#   ./apply_google_fix.sh -y --commit      تطبيق + commit للملفات المتغيرة فقط
#   ./apply_google_fix.sh -y --push        تطبيق + commit + push إلى الفرع الحالي
set -euo pipefail

ASSUME_YES=0
DO_COMMIT=0
DO_PUSH=0
for arg in "$@"; do
  case "$arg" in
    -y|--yes) ASSUME_YES=1 ;;
    --commit) DO_COMMIT=1 ;;
    --push)   DO_COMMIT=1; DO_PUSH=1 ;;
    -h|--help) sed -n '2,8p' "$0"; exit 0 ;;
    *) echo "✗ خيار غير معروف: $arg"; exit 2 ;;
  esac
done

cd "$(dirname "$0")"

# ---- 0) فحوص أولية ----
for tool in python3 node; do
  command -v "$tool" >/dev/null 2>&1 || { echo "✗ الأداة $tool غير مثبتة"; exit 1; }
done
[ -f fix_google_search.py ] || { echo "✗ fix_google_search.py غير موجود بجانب هذا السكربت"; exit 1; }
[ -f index.html ] || { echo "✗ شغّل السكربت من جذر مشروع البوابة (حيث يوجد index.html)"; exit 1; }

IS_GIT=0
if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  IS_GIT=1
fi

if [ "$DO_COMMIT" = 1 ]; then
  [ "$IS_GIT" = 1 ] || { echo "✗ --commit يحتاج مستودع git"; exit 1; }
  # مسموح بتعديلات تنتجها هذه الإصلاحة نفسها (مثلاً من تشغيل سابق بدون commit)،
  # ومرفوض أي تعديل على ملف لا يديره الإصلاح.
  foreign="$(git diff --name-only | grep -vxF -f <(python3 fix_google_search.py --list) || true)"
  if [ -n "$foreign" ]; then
    echo "✗ توجد تعديلات غير محفوظة على ملفات لا يعدّلها هذا الإصلاح:"
    echo "$foreign"
    echo "احفظها أولاً (commit أو stash) ثم أعد التشغيل."
    exit 1
  fi
fi

# ---- 1) معاينة ----
echo "== 1) معاينة =="
python3 fix_google_search.py
echo

if [ "$ASSUME_YES" = 0 ]; then
  read -r -p "هل تريد المتابعة بتطبيق الإصلاح؟ [y/N] " answer
  case "$answer" in
    y|Y|yes|YES) ;;
    *) echo "أُلغي التطبيق. لم يُكتب أي ملف."; exit 0 ;;
  esac
fi

# ---- 2) تطبيق (مع نسخة احتياطية خارج المستودع) ----
echo "== 2) تطبيق =="
python3 fix_google_search.py --apply
BACKUP="$(ls -dt ../_backup_google_search_* 2>/dev/null | head -n 1 || true)"

# ---- 3) فحص النتيجة ----
echo "== 3) فحص الصفحات =="
if ! python3 fix_google_search.py --check; then
  echo "✗ الفحص فشل. للاسترجاع من النسخة الاحتياطية، شغّل من جذر المستودع:"
  [ -n "$BACKUP" ] && echo "    cp -a \"$BACKUP\"/. ./"
  exit 1
fi

# ---- 4) صياغة JavaScript ----
echo "== 4) فحص صياغة JavaScript =="
for f in assets/*.js sw.js; do
  node --check "$f"
done
echo "✓ ملفات JavaScript وsw.js سليمة"

# ---- 5) الملفات المتغيرة ----
if [ "$IS_GIT" = 1 ]; then
  echo "== 5) الملفات المتغيرة =="
  git status --short
fi

# ---- 6) commit (للملفات المتغيرة فقط) ----
if [ "$DO_COMMIT" = 1 ]; then
  echo "== 6) commit =="
  if [ -z "$(git diff --name-only)" ]; then
    echo "لا توجد تغييرات تتبعها git، لا حاجة إلى commit."
  else
    git diff --name-only -z | xargs -0 git add --
    git add -- fix_google_search.py apply_google_fix.sh 2>/dev/null || true
    git commit -m "SEO: noindex redirect stubs, unique descriptions, absolute og:image, rebuilt sitemap"
  fi
fi

# ---- 7) push ----
if [ "$DO_PUSH" = 1 ]; then
  echo "== 7) push =="
  BRANCH="$(git rev-parse --abbrev-ref HEAD)"
  git push origin "$BRANCH"
  echo "✓ تم الدفع إلى الفرع $BRANCH. إذا كان main، فسيبدأ النشر تلقائياً عبر GitHub Actions."
fi

echo
echo "✓ انتهى. الخطوة التالية بعد النشر: في Search Console اطلب الفهرسة للصفحة الرئيسية و exams.html، وأعد إرسال sitemap.xml."
