#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
fix_01_answer_positions.py
==========================
الإصلاح 1: الإجابة الصحيحة كانت في الموضع الأول (فهرس 0) في نحو 95% من أسئلة الاختيار،
فكان الطالب في وضع التدريب يصيب بالتخمين الأول.

ما يفعله:
  - يعيد ترتيب خيارات كل سؤال اختيار بترتيب ثابت يعتمد على معرّف السؤال،
    فتكون النتيجة نفسها في كل تشغيل.
  - يحدّث "فهرس_الصحيح" ليشير إلى موضع نص الإجابة الصحيحة الجديد، ولا يغيّر النص.
  - يتجاوز الأسئلة غير الآمنة للترتيب (يُطبع سببها) ويتركها كما هي للإصلاح اللاحق:
      * فهرس الإجابة لا يطابق الإجابة النموذجية (مثل QST-M2-QUR-057)
      * الخيارات ليست قائمة (حقل نصي بدل المصفوفة)
      * أحد الخيارات يشير إلى موضعه (مثل "الإجابتان الأولى والثانية")
  - يحدّث ملف assets/azhar-relational-db.js وكل شرائح database/grades/*.json.
  - يستدعي update-db.sh الموجود في المشروع لتحديث JSON والـCSV والمانيفست
    وإصدار الكاش في sw.js حتى يحصل المستخدمون على البيانات الجديدة.

الاستخدام من جذر المستودع:
  python3 fix_01_answer_positions.py            # معاينة فقط، لا يكتب أي ملف
  python3 fix_01_answer_positions.py --apply    # ينفّذ التعديل بعد نسخة احتياطية

الاستعادة عند الحاجة: فك ضغط ملف النسخة الاحتياطية في جذر المستودع فوق الملفات.
"""

import hashlib
import json
import random
import re
import subprocess
import sys
import tempfile
import zipfile
from collections import Counter
from datetime import datetime
from pathlib import Path

ROOT = Path.cwd()
JS_PATH = ROOT / "assets" / "azhar-relational-db.js"
GRADES_DIR = ROOT / "database" / "grades"
UPDATE_SCRIPT = ROOT / "update-db.sh"
MARKER = ROOT / "database" / "fix01-applied.txt"
SKIP_CHUNKS = {"grades-index.json", "general.json"}

# عبارات تشير إلى مواضع الخيارات أو إلى خيارات أخرى (يُمنع خلط هذه الأسئلة)
POSITIONAL = re.compile(
    r"(الإجابتان|الإجابتين|الإجابة (?:الأولى|الثانية|الثالثة|الرابعة|الخامسة)"
    r"|الخيار (?:الأول|الثاني|الثالث|الرابع)|الاختيار (?:الأول|الثاني|الثالث|الرابع)"
    r"|كل ما سبق|جميع ما سبق|جميع الإجابات|كل الإجابات|مما سبق|لا شيء مما"
    r"|\bالسابقتان\b|\bأعلاه\b|\bأدناه\b"
    r"|\b(?:all|none|both|neither|either)\s+(?:of\s+)?(?:the\s+)?(?:above|below)\b"
    r"|\b(?:first|second|third|fourth|last)\s+(?:two\s+)?(?:option|choice|answer)s?\b"
    r"|\b(?:option|choice)\s+[a-d]\b)",
    re.IGNORECASE,
)


def norm(s):
    s = re.sub(r"[\u064B-\u0652\u0640\u0670]", "", s or "")
    s = s.replace("أ", "ا").replace("إ", "ا").replace("آ", "ا").replace("ى", "ي").replace("ة", "ه")
    s = re.sub(r"[^\w\s]", " ", s)
    return re.sub(r"\s+", " ", s).strip().lower()


def tokens(s):
    return set(w for w in norm(s).split() if len(w) > 1)


def same_text(a, b):
    """تطابق نصي: تساوٍ تام، أو بداية بحدّ كلمة (مثل 'خطأ' و'خطأ؛ لأن ...')."""
    na, nb = norm(a), norm(b)
    if not na or not nb:
        return False
    if na == nb:
        return True
    shorter, longer = (na, nb) if len(na) <= len(nb) else (nb, na)
    # البداية بحدّ كلمة تُعتبر تطابقًا فقط إذا كان النص القصير 3 أحرف فأكثر (تجنّب الأرقام مثل 2 و42)
    return len(shorter) >= 3 and longer.startswith(shorter + " ")


def index_conflicts(opts, fhr, ans):
    """
    True فقط عندما تطابق الإجابة النموذجية خيارًا آخر بينما لا تطابق الخيار
    المشار إليه بالفهرس، أي أن الفهرس نفسه مشكوك فيه ويُعالج في الإصلاح 2.
    لا نعتمد التشابه الكلمي هنا لأنه يخطئ كثيرًا مع الصياغات المختلفة.
    """
    if same_text(ans, opts[fhr]):
        return False
    return any(same_text(ans, o) for j, o in enumerate(opts) if j != fhr)


def load_js_object(raw):
    m = re.search(r"AZHAR_RELATIONAL_DB\s*=\s*\{", raw)
    if not m:
        raise SystemExit("❌ لم يُعثر على AZHAR_RELATIONAL_DB في assets/azhar-relational-db.js")
    start = raw.index("{", m.start())
    obj, end = json.JSONDecoder().raw_decode(raw, start)
    return obj, start, end


def plan_changes(questions):
    changes = {}
    skipped = Counter()
    for q in questions:
        opts = q.get("الاختيارات")
        if isinstance(opts, str):
            skipped["الخيارات نص وليست قائمة"] += 1
            continue
        if not isinstance(opts, list) or len(opts) < 2:
            skipped["ليست أسئلة اختيار (بلا خيارات)"] += 1
            continue
        fhr = q.get("فهرس_الصحيح")
        if not isinstance(fhr, int) or not (0 <= fhr < len(opts)):
            skipped["فهرس خارج النطاق"] += 1
            continue
        if index_conflicts(opts, fhr, q.get("الإجابة_النموذجية")):
            skipped["الفهرس يتعارض مع الإجابة النموذجية (يُعالج في الإصلاح 2)"] += 1
            continue
        if any(POSITIONAL.search(o or "") for o in opts):
            skipped["خيار يشير إلى موضعه"] += 1
            continue
        seed = int(hashlib.sha256(("fix01|" + q["id"]).encode("utf-8")).hexdigest()[:16], 16)
        perm = list(range(len(opts)))
        random.Random(seed).shuffle(perm)
        changes[q["id"]] = ([opts[i] for i in perm], perm.index(fhr))
    return changes, skipped


def distribution(questions):
    c = Counter()
    for q in questions:
        opts = q.get("الاختيارات")
        if isinstance(opts, list) and len(opts) >= 2 and isinstance(q.get("فهرس_الصحيح"), int):
            c[q["فهرس_الصحيح"]] += 1
    total = sum(c.values()) or 1
    return {k: round(v / total * 100, 1) for k, v in sorted(c.items())}, total


def backup_repo():
    dest = ROOT.parent / f"backup-before-fix01-{datetime.now():%Y%m%d-%H%M}.zip"
    with zipfile.ZipFile(dest, "w", zipfile.ZIP_DEFLATED) as zf:
        for p in ROOT.rglob("*"):
            if p.is_file() and ".git" not in p.relative_to(ROOT).parts:
                zf.write(p, p.relative_to(ROOT))
    return dest


def main():
    apply_mode = "--apply" in sys.argv
    if not JS_PATH.exists() or not UPDATE_SCRIPT.exists():
        raise SystemExit("❌ شغّل السكربت من جذر المستودع (يجب وجود assets/ و update-db.sh).")
    if apply_mode and MARKER.exists():
        raise SystemExit("⛔ الإصلاح 1 طُبّق مسبقًا (يوجد database/fix01-applied.txt). لن يُكرَّر.")

    raw = JS_PATH.read_text(encoding="utf-8")
    db, start, end = load_js_object(raw)
    questions = db["questions"]
    n_questions = len(questions)
    print(f"📦 تم تحميل {n_questions:,} سؤالًا.")

    before, total_before = distribution(questions)
    print(f"📊 توزيع مواضع الإجابة قبل الإصلاح: {before}  (من {total_before:,} سؤال اختيار)")

    orig = {q["id"]: (list(q["الاختيارات"]), q["فهرس_الصحيح"]) for q in questions
            if isinstance(q.get("الاختيارات"), list) and len(q["الاختيارات"]) >= 2}

    changes, skipped = plan_changes(questions)
    print(f"🔀 سيُعاد ترتيب {len(changes):,} سؤالًا.")
    print("⏭️  تُركت دون تعديل:")
    for reason, n in skipped.most_common():
        print(f"    - {reason}: {n}")

    for q in questions:
        if q["id"] in changes:
            q["الاختيارات"], q["فهرس_الصحيح"] = changes[q["id"]]
    after, _ = distribution(questions)
    print(f"📊 توزيع المواضع بعد الإصلاح (معاينة): {after}")

    if not apply_mode:
        print("\nℹ️  هذه معاينة فقط ولم يُكتب أي ملف. لتطبيق التعديل شغّل:")
        print("    python3 fix_01_answer_positions.py --apply")
        return

    # ---- التطبيق ----
    backup = backup_repo()
    print(f"💾 نسخة احتياطية: {backup}")

    new_raw = raw[:start] + json.dumps(db, ensure_ascii=False, indent=2) + raw[end:]
    tmp_js = Path(tempfile.gettempdir()) / "azhar-fix01-relational-db.js"
    tmp_js.write_text(new_raw, encoding="utf-8")

    print("🔧 تحديث قاعدة البيانات عبر update-db.sh (بدون رفع) ...")
    subprocess.run(["bash", str(UPDATE_SCRIPT), str(tmp_js), "--no-push"], check=True)

    print("🔧 تحديث شرائح الصفوف database/grades/*.json ...")
    chunk_updates = 0
    for cp in sorted(GRADES_DIR.glob("*.json")):
        if cp.name in SKIP_CHUNKS:
            continue
        chunk = json.loads(cp.read_text(encoding="utf-8"))
        touched = 0
        for q in chunk.get("questions", []):
            if q.get("id") in changes:
                q["الاختيارات"], q["فهرس_الصحيح"] = changes[q["id"]]
                touched += 1
        if touched:
            cp.write_text(json.dumps(chunk, ensure_ascii=False, indent=2), encoding="utf-8")
            chunk_updates += touched
    print(f"    عُدّل {chunk_updates:,} سؤالًا في الشرائح.")

    # ---- التحقق من النتيجة ----
    print("🔎 التحقق ...")
    new_db, _, _ = load_js_object(JS_PATH.read_text(encoding="utf-8"))
    new_map = {q["id"]: q for q in new_db["questions"]}
    assert len(new_db["questions"]) == n_questions, "عدد الأسئلة تغيّر"
    bad = 0
    for qid, (old_opts, old_fhr) in orig.items():
        q = new_map[qid]
        new_opts, new_fhr = q["الاختيارات"], q["فهرس_الصحيح"]
        if Counter(new_opts) != Counter(old_opts):
            bad += 1
        elif old_opts[old_fhr] != new_opts[new_fhr]:
            bad += 1
    assert bad == 0, f"{bad} سؤالًا فقد نص إجابته أو خياراته"
    for cp in GRADES_DIR.glob("*.json"):
        if cp.name in SKIP_CHUNKS:
            continue
        for q in json.loads(cp.read_text(encoding="utf-8")).get("questions", []):
            g = new_map[q["id"]]
            assert q.get("الاختيارات") == g.get("الاختيارات") and q.get("فهرس_الصحيح") == g.get("فهرس_الصحيح"), q["id"]
    import shutil as _sh
    if _sh.which("node"):
        subprocess.run(["node", "--check", str(JS_PATH)], check=True)
        print("    ✅ صياغة ملف الـ JS سليمة (node --check).")
    after_real, _ = distribution(new_db["questions"])
    print(f"    ✅ نص الإجابة الصحيحة محفوظ في كل الأسئلة المعدّلة.")
    print(f"    ✅ الشرائح مطابقة لقاعدة البيانات الموحدة.")
    print(f"    📊 توزيع المواضع الآن: {after_real}")

    MARKER.write_text(
        json.dumps({"fix": "01-answer-positions", "appliedAt": datetime.now().isoformat(timespec="seconds"),
                    "questionsReordered": len(changes), "backup": backup.name}, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    print("\n✅ تم تطبيق الإصلاح 1.")
    print("الخطوة التالية (من التيرمنال):")
    print('    git add -A && git commit -m "إصلاح 1: توزيع مواضع الإجابات الصحيحة" && git push origin main')


if __name__ == "__main__":
    main()
