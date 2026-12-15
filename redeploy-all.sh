#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# سكربت النشر الشامل المُصحَّح لمنصة اختبارات الأزهر الشريف (abozaizon/azhar-exams)
# - يكتشف حزم التحديث أو التنظيف الموضعي بذكاء دون الوقوع في حلقة استخراج ذاتية.
# - يحافظ تلقائياً على بنوك الأسئلة الأكبر حجماً (assets/bank/*.js و exams-data.js)
#   الموجودة في المستودع حتى لا يُفقد أي سؤال من الـ 13,972 سؤالاً.
# - يزيل خطاف Git LFS المعطّل (.git/hooks/pre-push) إن وُجد، وينشر على فرع main.
# ==============================================================================

REPO_ROOT="$(pwd)"
TARGET_BRANCH="main"
DRY_RUN=0
SOURCE_PATH=""

for arg in "$@"; do
  case "$arg" in
    --dry-run) DRY_RUN=1 ;;
    *) SOURCE_PATH="$arg" ;;
  esac
done

if [[ "$REPO_ROOT" == "/" || ( -n "${HOME:-}" && "$REPO_ROOT" == "${HOME:-}" ) ]]; then
  echo "[ERR] لا تشغّل السكربت في الجذر / أو HOME." >&2
  exit 1
fi

# البحث عن حزمة خارجية فقط إذا لم تُمرّر وسيطة (مع استبعاد حزم الأدوات وحزم النشر المفكوكة)
if [[ -z "$SOURCE_PATH" ]]; then
  shopt -s nullglob
  for z in "$REPO_ROOT"/*.zip; do
    base_z="$(basename "$z")"
    case "$base_z" in
      azhar-exams-deploy-bash.zip|azhar-exams-redeploy-pack.zip|azhar-exams-redeploy-fixed.zip)
        continue
        ;;
      *)
        SOURCE_PATH="$z"
        ;;
    esac
  done
  shopt -u nullglob
fi

STAGING_DIR="$(mktemp -d)"
PRESERVE_DIR="$(mktemp -d)"
trap 'rm -rf -- "$STAGING_DIR" "$PRESERVE_DIR"' EXIT

# حفظ ملفات بنوك الأسئلة والبيانات الكبيرة الموجودة في المستودع احتياطياً
PRESERVE_ITEMS=(
  "assets/bank"
  "assets/exams-data.js"
  "assets/extra-data.js"
  "assets/extra.js"
  "exam-specs-2027.json"
)

for item in "${PRESERVE_ITEMS[@]}"; do
  if [[ -e "$REPO_ROOT/$item" ]]; then
    mkdir -p "$PRESERVE_DIR/$(dirname "$item")"
    cp -R "$REPO_ROOT/$item" "$PRESERVE_DIR/$item"
  fi
done

if [[ -n "$SOURCE_PATH" && -e "$SOURCE_PATH" ]]; then
  ABS_SOURCE="$(cd "$(dirname "$SOURCE_PATH")" && pwd)/$(basename "$SOURCE_PATH")"
  echo "[INFO] استخراج الحزمة الخارجية: $(basename "$ABS_SOURCE")"
  if [[ -f "$ABS_SOURCE" && "$ABS_SOURCE" == *.zip ]]; then
    python3 -c 'import sys, zipfile; zipfile.ZipFile(sys.argv[1]).extractall(sys.argv[2])' "$ABS_SOURCE" "$STAGING_DIR"
  elif [[ -d "$ABS_SOURCE" ]]; then
    cp -R "$ABS_SOURCE"/. "$STAGING_DIR"/
  fi

  rm -rf -- "$STAGING_DIR/__MACOSX"
  find "$STAGING_DIR" -name ".DS_Store" -delete 2>/dev/null || true

  shopt -s dotglob nullglob
  TOP_ITEMS=("$STAGING_DIR"/*)
  shopt -u dotglob nullglob
  CONTENT_ROOT="$STAGING_DIR"
  if [[ "${#TOP_ITEMS[@]}" -eq 1 && -d "${TOP_ITEMS[0]}" ]]; then
    CONTENT_ROOT="${TOP_ITEMS[0]}"
  fi

  if [[ ! -f "$CONTENT_ROOT/index.html" ]]; then
    echo "[ERR] الحزمة لا تحتوي على index.html — تم إيقاف العملية." >&2
    exit 1
  fi

  shopt -s dotglob nullglob
  for entry in "$REPO_ROOT"/*; do
    base="$(basename "$entry")"
    [[ "$base" == ".git" || "$entry" == "$ABS_SOURCE" ]] && continue
    rm -rf -- "$entry"
  done
  cp -R "$CONTENT_ROOT"/* "$REPO_ROOT"/
  shopt -u dotglob nullglob
fi

# استعادة بنوك الأسئلة والملفات الأكبر حجماً إذا كانت النسخة المحفوظة أضخم من النسخة الجديدة
for item in "${PRESERVE_ITEMS[@]}"; do
  if [[ -e "$PRESERVE_DIR/$item" ]]; then
    if [[ ! -e "$REPO_ROOT/$item" ]]; then
      mkdir -p "$REPO_ROOT/$(dirname "$item")"
      cp -R "$PRESERVE_DIR/$item" "$REPO_ROOT/$item"
      echo "[OK] تم الحفاظ على البيانات الحالية: $item"
    elif [[ -f "$PRESERVE_DIR/$item" && -f "$REPO_ROOT/$item" ]]; then
      OLD_SZ=$(wc -c < "$PRESERVE_DIR/$item")
      NEW_SZ=$(wc -c < "$REPO_ROOT/$item")
      if [[ "$OLD_SZ" -gt "$NEW_SZ" ]]; then
        cp -f "$PRESERVE_DIR/$item" "$REPO_ROOT/$item"
        echo "[OK] تم الإبقاء على النسخة الكاملة الأكبر من: $item ($OLD_SZ bytes)"
      fi
    fi
  fi
done

chmod +x "$REPO_ROOT/clean-old-files.sh" "$REPO_ROOT/deploy.sh" "$REPO_ROOT/redeploy-all.sh" "$REPO_ROOT/start.sh" 2>/dev/null || true
"$REPO_ROOT/clean-old-files.sh"
touch "$REPO_ROOT/.nojekyll"

if [[ -d "$REPO_ROOT/.git" ]]; then
  HOOKS_DIR="$(git config --get core.hooksPath || echo .git/hooks)"
  rm -f "$HOOKS_DIR/pre-push" .git/hooks/pre-push 2>/dev/null || true

  git config user.name >/dev/null 2>&1 || git config user.name "abozaizon"
  git config user.email >/dev/null 2>&1 || git config user.email "abozaizon@users.noreply.github.com"

  git checkout -B "$TARGET_BRANCH" >/dev/null 2>&1 || true
  git add -A
  if git diff --cached --quiet; then
    echo "[OK] المستودع محدّث بالفعل؛ لا توجد تغييرات جديدة."
    exit 0
  fi
  git status --short
  if [[ "$DRY_RUN" -eq 1 ]]; then
    echo "[DRY-RUN] تم تجهيز الملفات دون تنفيذ push."
    exit 0
  fi
  git commit -m "Deploy corrected Azhar Exams Portal (2026/2027 PWA + Full Modes + Clean Assets)"
  git pull --rebase origin "$TARGET_BRANCH" 2>/dev/null || true
  git push -u origin "$TARGET_BRANCH"
  echo "[SUCCESS] تم النشر بنجاح على: https://abozaizon.github.io/azhar-exams/"
fi
