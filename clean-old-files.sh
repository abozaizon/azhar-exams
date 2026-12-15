#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(pwd)"
if [[ "$REPO_ROOT" == "/" || ( -n "${HOME:-}" && "$REPO_ROOT" == "${HOME:-}" ) ]]; then
  echo "[ERR] يُمنع تشغيل السكربت في المسار الجذري أو مجلد المستخدم الرئيسي." >&2
  exit 1
fi

LEGACY_FILES=(
  "curriculum-db.js" "physics.html" "chemistry.html" "math.html"
  "applied-math.html" "history.html" "sharia.html" "arabic.html"
  "english.html" "languages.html" "old-index.html" "index.old.html"
  "index_old.html" "index.bak.html"
  ".github/workflows/deploy.yml" ".github/workflows/jekyll-gh-pages.yml" ".github/workflows/static.yml"
  "Thumbs.db" ".DS_Store"
)

LEGACY_DIRS=(
  "azhar-exams-platform" "azhar-exams-main" "azhar-exams-pkg"
  "azhar_exams_build" "redeploy_build" "redeploy_fixed_build"
  "work" "work_inspect" "review_10" "__MACOSX"
  "dist" "build" "tmp" "temp" "backup" "old"
)

for f in "${LEGACY_FILES[@]}"; do
  [[ -e "$REPO_ROOT/$f" || -L "$REPO_ROOT/$f" ]] && rm -rf -- "$REPO_ROOT/$f"
done

for d in "${LEGACY_DIRS[@]}"; do
  [[ -d "$REPO_ROOT/$d" ]] && rm -rf -- "$REPO_ROOT/$d"
done

shopt -s nullglob
for junk in "$REPO_ROOT"/*.zip "$REPO_ROOT"/*.bak "$REPO_ROOT"/*.tmp "$REPO_ROOT"/*~ "$REPO_ROOT"/review_* "$REPO_ROOT"/work_*; do
  rm -rf -- "$junk"
done
shopt -u nullglob

echo "[OK] تم تنظيف الملفات القديمة والمؤقتة بنجاح."
