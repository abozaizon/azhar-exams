#!/usr/bin/env bash
set -uo pipefail

REPO_ROOT="$(pwd)"
BRANCH="main"

if [[ "$REPO_ROOT" == "/" || ( -n "${HOME:-}" && "$REPO_ROOT" == "${HOME:-}" ) ]]; then
  echo "[خطأ] لا تشغّل السكربت في المسار الجذري أو مجلد المستخدم الرئيسي."
  exit 0
fi

echo "=== 1. البحث عن حزمة ZIP للتحديث (إن وُجدت) ==="
ZIP_PATH="${1:-}"
if [[ -z "$ZIP_PATH" ]]; then
  shopt -s nullglob
  ZIPS=("$REPO_ROOT"/*.zip)
  shopt -u nullglob
  for z in "${ZIPS[@]}"; do
    if [[ "$(basename "$z")" != "azhar-exams-deploy-bash.zip" ]]; then
      ZIP_PATH="$z"
      break
    fi
  done
fi

if [[ -n "$ZIP_PATH" && -f "$ZIP_PATH" ]]; then
  echo "[INFO] تم العثور على الحزمة: $(basename "$ZIP_PATH") — جاري الاستبدال الكامل..."
  STAGING="$(mktemp -d)"
  if command -v unzip >/dev/null 2>&1; then
    unzip -q "$ZIP_PATH" -d "$STAGING"
  else
    python3 -c 'import sys, zipfile; zipfile.ZipFile(sys.argv[1]).extractall(sys.argv[2])' "$ZIP_PATH" "$STAGING"
  fi
  rm -rf -- "$STAGING/__MACOSX"
  find "$STAGING" -name ".DS_Store" -delete 2>/dev/null || true

  shopt -s dotglob nullglob
  TOP=("$STAGING"/*)
  shopt -u dotglob nullglob
  SRC="$STAGING"
  [[ "${#TOP[@]}" -eq 1 && -d "${TOP[0]}" ]] && SRC="${TOP[0]}"

  if [[ -f "$SRC/index.html" ]]; then
    shopt -s dotglob nullglob
    for item in "$REPO_ROOT"/*; do
      b="$(basename "$item")"
      [[ "$b" == ".git" || "$b" == ".devcontainer" || "$item" == "$ZIP_PATH" ]] && continue
      rm -rf -- "$item"
    done
    cp -R "$SRC"/* "$REPO_ROOT"/
    shopt -u dotglob nullglob
    [[ "$(dirname "$ZIP_PATH")" == "$REPO_ROOT" ]] && rm -f -- "$ZIP_PATH"
    echo "[OK] تم استبدال جميع الملفات القديمة بالنسخة الجديدة."
  fi
  rm -rf -- "$STAGING"
else
  echo "[INFO] لا يوجد ملف ZIP مرفوع — جاري تنظيف الملفات القديمة في مجلد Codespaces الحالي مباشرة."
fi

echo "=== 2. حذف جميع الملفات القديمة والمؤقتة ==="
LEGACY_ITEMS=(
  "exam.html" "games-and-mistakes.html" "languages-track.html"
  "preparatory.html" "second-secondary-literary.html" "second-secondary-science.html"
  "curriculum-db.js" "physics.html" "chemistry.html" "math.html"
  "applied-math.html" "history.html" "sharia.html" "arabic.html"
  "english.html" "languages.html" "old-index.html" "index.old.html"
  "azhar-exams-platform" "azhar-exams-main" "__MACOSX" ".DS_Store" "Thumbs.db"
  ".github/workflows/deploy.yml" ".github/workflows/static.yml"
)

for old in "${LEGACY_ITEMS[@]}"; do
  if [[ -e "$REPO_ROOT/$old" || -L "$REPO_ROOT/$old" ]]; then
    rm -rf -- "$REPO_ROOT/$old"
    echo "  - تم حذف: $old"
  fi
done

shopt -s nullglob
for junk in "$REPO_ROOT"/*.zip "$REPO_ROOT"/*.bak "$REPO_ROOT"/*.tmp; do
  rm -rf -- "$junk"
  echo "  - تم حذف المؤقت: $(basename "$junk")"
done
shopt -u nullglob

echo "=== 3. تأكيد إعدادات GitHub Pages ==="
touch "$REPO_ROOT/.nojekyll"
mkdir -p "$REPO_ROOT/.github/workflows"
cat > "$REPO_ROOT/.github/workflows/pages.yml" <<'YAML'
name: Deploy Azhar Exams Portal to GitHub Pages
on:
  push:
    branches: [ main ]
  workflow_dispatch:
permissions:
  contents: read
  pages: write
  id-token: write
concurrency:
  group: "pages"
  cancel-in-progress: false
jobs:
  deploy:
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v3
        with:
          path: "."
      - uses: actions/deploy-pages@v4
YAML

echo "=== 4. رفع التعديلات إلى فرع $BRANCH ==="
git config user.name >/dev/null 2>&1 || git config user.name "abozaizon"
git config user.email >/dev/null 2>&1 || git config user.email "abozaizon@users.noreply.github.com"

git add -A
if git diff --cached --quiet; then
  echo "[OK] المستودع نظيف ومحدّث بالفعل — لا توجد تغييرات جديدة."
else
  git status --short
  git commit -m "Clean deploy: purge legacy files ($(date '+%Y-%m-%d %H:%M:%S'))"
  git pull --rebase origin "$BRANCH" 2>/dev/null || true
  if git push -u origin "$BRANCH"; then
    echo "[SUCCESS] تم النشر بنجاح على: https://abozaizon.github.io/azhar-exams/"
  else
    echo "[تنبيه] تعذر الدفع التلقائي — نفّذ: git pull --rebase origin main && git push -u origin main"
  fi
fi
