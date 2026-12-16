#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# أداة التحديث السريع لقاعدة بيانات منصة الأزهر (تعمل بأمر واحد مستقبلاً)
# الاستخدام: ./update-db.sh <ملف_القاعدة_الجديد.zip أو .js> [--no-push]
# ==============================================================================

INPUT_FILE="${1:-}"
NO_PUSH="${2:-}"

if [[ -z "$INPUT_FILE" || ! -f "$INPUT_FILE" ]]; then
  echo "الاستخدام: ./update-db.sh <azhar-relational-db-new.zip أو .js> [--no-push]" >&2
  exit 1
fi

python3 - "$INPUT_FILE" <<'PY'
import csv, hashlib, json, re, shutil, sys, zipfile
from datetime import datetime, timezone
from pathlib import Path

src = Path(sys.argv[1])
if src.suffix.lower() == ".zip":
    with zipfile.ZipFile(src, "r") as zf:
        entry = next((n for n in zf.namelist() if n.endswith("azhar-relational-db.js")), None)
        if not entry:
            raise SystemExit("❌ الأرشيف لا يحتوي على azhar-relational-db.js")
        raw_text = zf.read(entry).decode("utf-8")
else:
    raw_text = src.read_text(encoding="utf-8")

if "AZHAR_RELATIONAL_DB" not in raw_text:
    raise SystemExit("❌ الملف المحدد ليس قاعدة بيانات صالحة (لا يحتوي على AZHAR_RELATIONAL_DB).")

raw_text = re.sub(
    r"^\s*(?:const|let|var)\s+AZHAR_RELATIONAL_DB\s*=",
    "window.AZHAR_RELATIONAL_DB =",
    raw_text,
    count=1,
    flags=re.MULTILINE,
)

db_obj = None
m = re.search(r"AZHAR_RELATIONAL_DB\s*=\s*\{", raw_text)
if m:
    try:
        db_obj, _ = json.JSONDecoder().raw_decode(raw_text, raw_text.index("{", m.start()))
    except Exception:
        db_obj = None

q_list = db_obj.get("questions", []) if isinstance(db_obj, dict) else []
s_list = db_obj.get("subjects", []) if isinstance(db_obj, dict) else []
q_count = len(q_list) or len(re.findall(r'"(?:نص_السؤال|q)"\s*:', raw_text))
s_count = len(s_list) or len(re.findall(r'"(?:اسم_المادة|subject)"\s*:', raw_text))
db_hash = hashlib.sha256(raw_text.encode("utf-8")).hexdigest()[:12]
now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

Path("assets/azhar-relational-db.js").write_text(raw_text, encoding="utf-8")
shutil.rmtree("assets/bank", ignore_errors=True)

Path("database").mkdir(exist_ok=True)
manifest = {
    "version": db_hash,
    "updatedAt": now_iso,
    "sha256": db_hash,
    "subjectsCount": s_count,
    "questionsCount": q_count,
    "sourceFile": "assets/azhar-relational-db.js",
}
Path("database/db-manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")

if isinstance(db_obj, dict):
    Path("database/azhar_relational_db.json").write_text(json.dumps(db_obj, ensure_ascii=False, indent=2), encoding="utf-8")
    if q_list:
        fields = ["id", "المادة_id", "الدرس_id", "نص_السؤال", "نوع_السؤال", "مستوى_بلوم", "الصعوبة", "الدرجة", "الإجابة_النموذجية", "المصدر"]
        with Path("database/azhar_questions_bank_2027.csv").open("w", encoding="utf-8-sig", newline="") as cf:
            w = csv.DictWriter(cf, fieldnames=fields, extrasaction="ignore")
            w.writeheader()
            w.writerows(q_list)

for hp in Path(".").rglob("*.html"):
    ht = hp.read_text(encoding="utf-8")
    ht = re.sub(r'azhar-relational-db\.js\?v=[^"]*', f"azhar-relational-db.js?v={db_hash}", ht)
    hp.write_text(ht, encoding="utf-8")

sw = Path("sw.js")
if sw.exists():
    st = sw.read_text(encoding="utf-8")
    st = re.sub(r'const CACHE_NAME = "[^"]+";', f'const CACHE_NAME = "azhar-exams-pwa-db-{db_hash}";', st)
    st = re.sub(r'azhar-relational-db\.js\?v=[^"]*', f"azhar-relational-db.js?v={db_hash}", st)
    sw.write_text(st, encoding="utf-8")

idx = Path("index.html")
if idx.exists():
    it = idx.read_text(encoding="utf-8")
    it = re.sub(r"<strong>\d[\d,+]*</strong>(\s*<span>نموذجاً)", f"<strong>{s_count:,}</strong>\1", it)
    it = re.sub(r"<strong>\d[\d,+]*</strong>(\s*<span>سؤالاً)", f"<strong>{q_count:,}+</strong>\1", it)
    idx.write_text(it, encoding="utf-8")

print(f"✅ تم تحديث قاعدة البيانات بنجاح (الإصدار: {db_hash} | {s_count} مادة | {q_count:,} سؤال).")
PY

# حذف ملف التحديث المضغوط بعد دمجه للحفاظ على نظافة المستودع
rm -f -- "$INPUT_FILE"

if [[ "$NO_PUSH" != "--no-push" && -d ".git" ]]; then
  git add -A
  git commit -m "تحديث قاعدة بيانات الأسئلة تلقائياً ($(date '+%Y-%m-%d %H:%M'))" || true
  git push origin main
  echo "🚀 تم رفع التحديث وبدء النشر التلقائي على GitHub Pages."
fi

# تحديث شرائح الصفوف الخفيفة تلقائياً بعد أي تحديث مستقبلي للقاعدة
echo 'ℹ️ تذكير: أعد تشغيل مولد database/grades/ عند تحديث azhar_relational_db.json'
