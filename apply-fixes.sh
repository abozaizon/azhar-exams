#!/usr/bin/env bash
# تطبيق ملفات الإصلاح من azhar-fixed-files.zip ثم نشر المستودع.
#
# ضع الحزمة وهذا الملف في جذر المستودع، ثم من الطرفية:
#   bash apply-fixes.sh --dry-run    # يطبّق ويفحص دون رفع
#   bash apply-fixes.sh              # يطبّق وينشر
#
# أي خيار آخر (مثل -m "رسالة") يُمرَّر إلى deploy-codespaces.sh.

set -euo pipefail

ZIP="${ZIP_FILE:-azhar-fixed-files.zip}"
die() { echo "[خطأ] $*" >&2; exit 1; }

ROOT="$(git rev-parse --show-toplevel 2>/dev/null)" || die "هذا المجلد ليس مستودع git."
cd "$ROOT"

[[ -f deploy-codespaces.sh ]] || die "deploy-codespaces.sh غير موجود في جذر المستودع."
[[ -f "$ZIP" ]] || die "الملف $ZIP غير موجود في جذر المستودع. ارفعه أولاً."

echo "[..] فحص $ZIP"
python3 - "$ZIP" <<'PY' || die "الحزمة ناقصة أو تحتوي مساراً غير آمن."
import sys, zipfile
names = zipfile.ZipFile(sys.argv[1]).namelist()
for n in names:
    if n.startswith("/") or ".." in n.split("/"):
        sys.exit(1)
needed = {"index.html", "sw.js", "assets/app.js", "assets/bank/prep1.js"}
if not needed <= set(names):
    sys.exit(1)
print(f"[ok] {len(names)} ملفاً صالحاً")
PY

echo "[..] تطبيق الملفات على المستودع"
python3 -c '
import sys, zipfile
z = zipfile.ZipFile(sys.argv[1])
for n in z.namelist():
    if not n.endswith("/"):
        z.extract(n, ".")
' "$ZIP"
echo "[ok] تم تطبيق الملفات"

echo "[..] تشغيل النشر"
bash deploy-codespaces.sh "$@"

echo "[ok] انتهى. الملف $ZIP ما زال في المستودع؛ احذفه من GitHub (Delete file) عند الانتهاء."
