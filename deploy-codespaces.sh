#!/usr/bin/env bash
# نشر بوابة اختبارات الأزهر من GitHub Codespaces
#
# الاستخدام من داخل مجلد المستودع:
#   chmod +x deploy-codespaces.sh
#   ./deploy-codespaces.sh                    # فحص ثم نشر التغييرات
#   ./deploy-codespaces.sh --dry-run          # فحص وعرض التغييرات دون رفع
#   ./deploy-codespaces.sh -m "وصف التعديل"    # رسالة الالتزام
#
# ماذا يفعل:
#   1. يتحقق من الفرع (main) ومن وجود origin.
#   2. يفحص ملفات JavaScript وJSON والروابط الداخلية، ويوقف النشر عند أي خطأ.
#   3. يحدّث اسم كاش Service Worker حتى يحصل الزوار على النسخة الجديدة.
#   4. يلتزم بالتغييرات ويدفعها إلى origin/main.
#      GitHub Actions (pages.yml) ينشر الموقع تلقائياً بعد الدفع.
#
# لا يحذف أي ملف، ولا يلمس الـ hooks.

set -euo pipefail

BRANCH="${BRANCH:-main}"
MSG="نشر تحديثات بوابة الأزهر - $(date -u +%Y-%m-%d_%H:%M)"
DRY_RUN=0

die()  { echo "[خطأ] $*" >&2; exit 1; }
info() { echo "[..] $*"; }
ok()   { echo "[ok] $*"; }

while [[ $# -gt 0 ]]; do
  case "$1" in
    --dry-run) DRY_RUN=1; shift ;;
    -m) [[ $# -ge 2 ]] || die "الخيار -m يحتاج نصاً."; MSG="$2"; shift 2 ;;
    -h|--help) sed -n '2,13p' "$0"; exit 0 ;;
    *) die "خيار غير معروف: $1" ;;
  esac
done

command -v git >/dev/null 2>&1 || die "git غير متوفر."
command -v python3 >/dev/null 2>&1 || die "python3 غير متوفر (يلزم لفحص الملفات)."

ROOT="$(git rev-parse --show-toplevel 2>/dev/null)" || die "هذا المجلد ليس مستودع git."
cd "$ROOT"

[[ -f index.html ]] || die "لا يوجد index.html في جذر المستودع ($ROOT)."

CURRENT="$(git symbolic-ref --short -q HEAD || true)"
[[ "$CURRENT" == "$BRANCH" ]] || die "أنت على الفرع '${CURRENT:-غير معروف}'. انتقل إلى $BRANCH أولاً: git switch $BRANCH"

REMOTE_URL="$(git remote get-url origin 2>/dev/null)" || die "لا يوجد remote باسم origin. أضفه: git remote add origin <URL>"

# ---------- فحوص ما قبل النشر ----------
info "فحص ملفات JSON"
for j in exam-specs-2027.json manifest.webmanifest; do
  [[ -f "$j" ]] || die "الملف $j مفقود."
done
python3 -c '
import json, sys
for f in sys.argv[1:]:
    json.load(open(f, encoding="utf-8"))
' exam-specs-2027.json manifest.webmanifest || die "ملف JSON غير صالح."

if command -v node >/dev/null 2>&1; then
  info "فحص ملفات JavaScript"
  while IFS= read -r -d '' f; do
    node --check "$f" || die "خطأ في JavaScript داخل: $f"
  done < <(find . -path ./.git -prune -o -name '*.js' -print0)
else
  info "node غير متوفر: تخطّي فحص JavaScript"
fi

info "فحص تحميل البنوك"
grep -q "window.AZHAR_REGISTER_BANK" assets/app.js \
  || die "دالة AZHAR_REGISTER_BANK غير معرّفة في assets/app.js، والبنوك لن تُحمَّل."

info "فحص الروابط الداخلية في صفحات HTML"
python3 - <<'PY' || die "توجد روابط داخلية مكسورة (انظر أعلاه)."
import glob, os, re, sys
from html.parser import HTMLParser
from urllib.parse import unquote

class Refs(HTMLParser):
    def __init__(self):
        super().__init__()
        self.refs = []
    def handle_starttag(self, tag, attrs):
        d = dict(attrs)
        for k in ("href", "src"):
            if d.get(k):
                self.refs.append(d[k])
        if tag == "meta" and d.get("http-equiv", "").lower() == "refresh":
            m = re.search(r"url=(.+)", d.get("content", ""))
            if m:
                self.refs.append(m.group(1).strip())

bad = 0
for f in glob.glob("**/*.html", recursive=True):
    p = Refs()
    p.feed(open(f, encoding="utf-8").read())
    for r in p.refs:
        if r.startswith(("http", "//", "mailto:", "tel:", "data:", "#", "javascript:")):
            continue
        t = unquote(r.split("#")[0].split("?")[0])
        if not t:
            continue
        if not os.path.exists(os.path.normpath(os.path.join(os.path.dirname(f), t))):
            bad += 1
            print(f"  مكسور: {f} -> {r}")
sys.exit(1 if bad else 0)
PY
ok "اجتازت الفحوص"

# ---------- التغييرات ----------
if [[ -z "$(git status --porcelain)" ]]; then
  ok "لا توجد تغييرات جديدة للنشر."
  exit 0
fi

STAMP="$(date -u +%Y%m%d%H%M%S)"
if [[ "$DRY_RUN" -eq 0 ]]; then
  sed -i -E "s/(const CACHE_NAME = \"azhar-exams-pwa-)[^\"]*(\";)/\1${STAMP}\2/" sw.js
  grep -q "azhar-exams-pwa-${STAMP}" sw.js || die "تعذّر تحديث CACHE_NAME في sw.js."
  ok "CACHE_NAME = azhar-exams-pwa-${STAMP}"
else
  info "[dry-run] كان سيتم تحديث CACHE_NAME إلى azhar-exams-pwa-${STAMP}"
fi

git add -A
echo "التغييرات:"
git status --short

if [[ "$DRY_RUN" -eq 1 ]]; then
  ok "[dry-run] لم يتم الالتزام ولا الرفع. أزل --dry-run للنشر الفعلي."
  git reset -q
  exit 0
fi

if [[ -z "$(git config user.email || true)" ]]; then
  git config user.name "Codespaces"
  git config user.email "codespace@users.noreply.github.com"
  info "لم يُضبط بريد git، استُخدم بريد افتراضي لهذا المستودع فقط"
fi

git commit -q -m "$MSG"
ok "تم الالتزام: $(git log -1 --format='%h %s')"

if git ls-remote --exit-code --heads origin "$BRANCH" >/dev/null 2>&1; then
  info "مزامنة مع origin/$BRANCH"
  git fetch -q origin "$BRANCH"
  git rebase -q "origin/$BRANCH" \
    || die "تعارض عند المزامنة. حلّه ثم أعد التشغيل، أو تراجع بـ: git rebase --abort"
fi

git push -q origin "HEAD:$BRANCH" || die "فشل الدفع إلى origin/$BRANCH. تحقق من الصلاحيات."
ok "تم الدفع إلى origin/$BRANCH"

slug="${REMOTE_URL%.git}"
if [[ "$slug" == *github.com[:/]* ]]; then
  slug="${slug##*github.com[:/]}"
  owner="${slug%%/*}"
  repo="${slug#*/}"
  if [[ "$repo" == "$owner.github.io" ]]; then
    echo "الموقع: https://$owner.github.io/"
  else
    echo "الموقع: https://$owner.github.io/$repo/"
  fi
fi
echo "حالة النشر: تبويب Actions في مستودعك على GitHub."
echo "أول مرة فقط: Settings ← Pages ← Source = GitHub Actions."
