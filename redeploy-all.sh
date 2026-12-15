#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(pwd)"
TARGET_BRANCH="main"
SOURCE_ZIP="${1:-}"

if [[ "$REPO_ROOT" == "/" || ( -n "${HOME:-}" && "$REPO_ROOT" == "${HOME:-}" ) ]]; then
  echo "[ERR] يُمنع تشغيل السكربت في الجذر أو مجلد المستخدم." >&2
  exit 1
fi

if [[ -z "$SOURCE_ZIP" ]]; then
  shopt -s nullglob
  ZIPS=("$REPO_ROOT"/azhar-exams*.zip)
  shopt -u nullglob
  [[ "${#ZIPS[@]}" -gt 0 ]] && SOURCE_ZIP="${ZIPS[0]}"
fi

if [[ -n "$SOURCE_ZIP" && -f "$SOURCE_ZIP" ]]; then
  STAGING="$(mktemp -d)"
  trap 'rm -rf -- "$STAGING"' EXIT
  python3 -c 'import sys, zipfile; zipfile.ZipFile(sys.argv[1]).extractall(sys.argv[2])' "$SOURCE_ZIP" "$STAGING"
  rm -rf -- "$STAGING/__MACOSX"
  shopt -s dotglob nullglob
  TOP=("$STAGING"/*)
  SRC="$STAGING"
  [[ "${#TOP[@]}" -eq 1 && -d "${TOP[0]}" ]] && SRC="${TOP[0]}"
  [[ -f "$SRC/index.html" ]] || { echo "[ERR] الحزمة لا تحتوي على index.html" >&2; exit 1; }

  for item in "$REPO_ROOT"/*; do
    base="$(basename "$item")"
    [[ "$base" == ".git" || "$base" == ".devcontainer" || "$item" == "$SOURCE_ZIP" ]] && continue
    rm -rf -- "$item"
  done
  cp -R "$SRC"/* "$REPO_ROOT"/
  shopt -u dotglob nullglob
  [[ "$(dirname "$SOURCE_ZIP")" == "$REPO_ROOT" ]] && rm -f -- "$SOURCE_ZIP"
fi

rm -rf -- "$REPO_ROOT/assets/bank" "$REPO_ROOT/azhar-exams-main" "$REPO_ROOT/__MACOSX"
touch "$REPO_ROOT/.nojekyll"

for req in "index.html" "exams.html" "assets/app.js" "assets/azhar-relational-db.js" "database/db-manifest.json"; do
  [[ -f "$REPO_ROOT/$req" ]] || { echo "[ERR] ملف أساسي مفقود: $req" >&2; exit 1; }
done

if [[ -d "$REPO_ROOT/.git" ]]; then
  git add -A
  if ! git diff --cached --quiet; then
    git commit -m "Deploy updated Azhar Exams Portal ($(date '+%Y-%m-%d %H:%M'))"
    git push -u origin "$TARGET_BRANCH"
    echo "[OK] تم النشر بنجاح على فرع $TARGET_BRANCH."
  else
    echo "[OK] المستودع محدّث بالفعل."
  fi
fi
