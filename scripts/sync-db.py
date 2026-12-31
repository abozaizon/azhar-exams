#!/usr/bin/env python3
"""Regenerate every derived database file from database/azhar_relational_db.json.

Usage:
  python3 scripts/sync-db.py --dry-run          # show what would change
  python3 scripts/sync-db.py                    # apply (backs up first)
  python3 scripts/sync-db.py --check            # exit 1 if anything is out of sync
  python3 scripts/sync-db.py --hold QST-X-001 --reason "..." [--dry-run]
  python3 scripts/sync-db.py --restore QST-X-001 [--dry-run]

Derived files: assets/azhar-relational-db.js, database/azhar_questions_bank_2027.csv,
database/grades/*.json, database/grades/grades-index.json, database/db-manifest.json.
The run is idempotent: when nothing differs, no file is written.
"""
import argparse
import collections
import csv
import hashlib
import io
import json
import pathlib
import re
import shutil
import sys
import tempfile
from datetime import datetime, timezone

ROOT = pathlib.Path(__file__).resolve().parent.parent
DB_JSON = "database/azhar_relational_db.json"
DB_JS = "assets/azhar-relational-db.js"
DB_CSV = "database/azhar_questions_bank_2027.csv"
MANIFEST = "database/db-manifest.json"
GRADES_DIR = "database/grades"
GRADES_IDX = "database/grades/grades-index.json"
HELD = "database/held-questions.json"
SW_JS = "sw.js"

Q_FIELDS = [
    "id", "المادة_id", "الدرس_id", "نص_السؤال", "نوع_السؤال",
    "مستوى_بلوم", "الصعوبة", "الدرجة", "الإجابة_النموذجية",
    "المصدر", "الاختيارات", "فهرس_الصحيح", "سبب_الإجابة", "svg",
]
# Questions that stay held until the official syllabus document arrives.
PROTECTED_HELD = {"QST-P3-QUR-114", "QST-M1-FQH-MLK-081", "QST-M1-FQH-MLK-078"}
TITLE_COUNT_RE = re.compile(r"(\d[\d,]*)(\s*مادة\s*/\s*)(\d[\d,]*)(\s*سؤال)")


def compact(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(",", ":"))


def read_json(rel, root=ROOT):
    return json.loads((root / rel).read_text(encoding="utf-8-sig"))


def now_iso():
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def update_meta_title(db):
    meta = db.get("meta")
    if not isinstance(meta, dict) or not isinstance(meta.get("title"), str):
        return
    n_sub, n_q = len(db.get("subjects", [])), len(db.get("questions", []))
    meta["title"] = TITLE_COUNT_RE.sub(
        lambda m: f"{n_sub:,}{m.group(2)}{n_q:,}{m.group(4)}", meta["title"], count=1
    )


def validate_db(db, held=None):
    errors = []
    subjects = {s.get("id"): s for s in db.get("subjects", [])}
    seen = set()
    for q in db.get("questions", []):
        qid = q.get("id")
        if not qid:
            errors.append("question without id")
            continue
        if qid in seen:
            errors.append(f"duplicate id {qid}")
        seen.add(qid)
        if q.get("المادة_id") not in subjects:
            errors.append(f"{qid}: unknown subject {q.get('المادة_id')}")
        opts = q.get("الاختيارات")
        idx = q.get("فهرس_الصحيح")
        if not isinstance(opts, list):
            errors.append(f"{qid}: الاختيارات must be a list")
        elif not isinstance(idx, int) or isinstance(idx, bool):
            errors.append(f"{qid}: فهرس_الصحيح must be an int")
        elif opts and not 0 <= idx < len(opts):
            errors.append(f"{qid}: فهرس_الصحيح out of range")
        elif not opts and idx != 0:
            errors.append(f"{qid}: optionless question must use فهرس_الصحيح 0")
    for h in held or []:
        if h.get("id") in seen:
            errors.append(f"{h.get('id')}: present in both the database and held questions")
    return errors


def build_outputs(db, root=ROOT, held=None, stamp=None):
    """Return ({rel_path: bytes}, sha) for the full set of database files."""
    update_meta_title(db)
    body = compact(db)
    js_bytes = f"window.AZHAR_RELATIONAL_DB = {body};".encode("utf-8")
    sha = hashlib.sha256(js_bytes).hexdigest()[:12]

    out = {DB_JSON: body.encode("utf-8"), DB_JS: js_bytes}

    buf = io.StringIO()
    writer = csv.DictWriter(buf, fieldnames=Q_FIELDS, extrasaction="ignore")
    writer.writeheader()
    writer.writerows(db["questions"])
    out[DB_CSV] = buf.getvalue().encode("utf-8-sig")

    subjects_by_grade = collections.defaultdict(list)
    grade_of = {}
    for s in db["subjects"]:
        subjects_by_grade[s["gradeKey"]].append(s)
        grade_of[s["id"]] = s["gradeKey"]
    lessons_by_grade = collections.defaultdict(list)
    for l in db["lessons"]:
        lessons_by_grade[grade_of.get(l.get("المادة_id"))].append(l)
    questions_by_grade = collections.defaultdict(list)
    for q in db["questions"]:
        questions_by_grade[grade_of.get(q.get("المادة_id"))].append(q)

    index = []
    general = f"{GRADES_DIR}/general.json"
    if (root / general).is_file():
        g = read_json(general, root)
        index.append({"gradeKey": "general", "file": general, "questionsCount": len(g.get("questions", []))})
    for gk in sorted(subjects_by_grade):
        rel = f"{GRADES_DIR}/{gk}.json"
        shard = {
            "gradeKey": gk,
            "subjects": subjects_by_grade[gk],
            "lessons": lessons_by_grade[gk],
            "questions": questions_by_grade[gk],
        }
        out[rel] = compact(shard).encode("utf-8")
        index.append({"gradeKey": gk, "file": rel, "questionsCount": len(questions_by_grade[gk])})
    out[GRADES_IDX] = compact(index).encode("utf-8")

    old = read_json(MANIFEST, root) if (root / MANIFEST).is_file() else {}
    manifest = dict(old)
    manifest.update({
        "version": sha,
        "updatedAt": old.get("updatedAt") if old.get("sha256") == sha and old.get("updatedAt") else (stamp or now_iso()),
        "sha256": sha,
        "subjectsCount": len(db["subjects"]),
        "questionsCount": len(db["questions"]),
        "sourceFile": DB_JS,
        "sizeBytes": len(js_bytes),
        "lessonsCount": len(db["lessons"]),
    })
    out[MANIFEST] = (json.dumps(manifest, ensure_ascii=False, indent=2) + "\n").encode("utf-8")

    if held is not None:
        out[HELD] = (json.dumps(held, ensure_ascii=False, indent=2) + "\n").encode("utf-8")
    return out, sha


def changed_files(outputs, root=ROOT):
    return [rel for rel, data in outputs.items()
            if not (root / rel).is_file() or (root / rel).read_bytes() != data]


def backup_files(rels, root=ROOT, label="azhar_backup"):
    ts = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S%fZ")
    backup_dir = pathlib.Path(tempfile.gettempdir()) / f"{label}_{ts}"
    backup_dir.mkdir(parents=True)
    for rel in rels:
        src = root / rel
        if src.is_file():
            dst = backup_dir / rel
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src, dst)
    return backup_dir


def write_outputs(outputs, root=ROOT, expect=None):
    """Back up and atomically write changed files. `expect` maps rel -> bytes seen at read time."""
    for rel, before in (expect or {}).items():
        if (root / rel).read_bytes() != before:
            raise SystemExit(f"ERR: {rel} changed on disk since it was read; aborting")
    todo = changed_files(outputs, root)
    if not todo:
        return [], None
    backup_dir = backup_files(todo, root)
    for rel in todo:
        path = root / rel
        tmp = path.with_name(path.name + ".tmp")
        tmp.write_bytes(outputs[rel])
        tmp.replace(path)
    left = changed_files(outputs, root)
    if left:
        raise SystemExit(f"ERR: post-write check failed for {left}; backup at {backup_dir}")
    return todo, backup_dir


def bumped_sw(sha, root=ROOT):
    text = (root / SW_JS).read_text(encoding="utf-8")
    m = re.search(r'const\s+CACHE_NAME\s*=\s*"([^"]+)"\s*;', text)
    if not m or m.group(1).endswith(f"-db-{sha[:6]}"):
        return text.encode("utf-8")
    base = re.sub(r"(?:-db-[0-9a-f]{6})+$", "", m.group(1))
    new = f'const CACHE_NAME = "{base}-db-{sha[:6]}";'
    return (text[:m.start()] + new + text[m.end():]).encode("utf-8")


def hold_question(db, held, qid, reason):
    if any(h.get("id") == qid for h in held):
        return False
    for i, q in enumerate(db["questions"]):
        if q.get("id") == qid:
            held.append({"id": qid, "reason": reason, "held_at": now_iso(), "question": q})
            del db["questions"][i]
            return True
    raise SystemExit(f"ERR: {qid} not found in the database")


def restore_question(db, held, qid):
    if qid in PROTECTED_HELD:
        raise SystemExit(f"ERR: {qid} is protected and must stay held")
    for i, h in enumerate(held):
        if h.get("id") == qid:
            q = dict(h["question"])
            if not q.get("الاختيارات"):
                q["الاختيارات"] = []
                q["فهرس_الصحيح"] = 0
            db["questions"].append(q)
            del held[i]
            return True
    if any(q.get("id") == qid for q in db["questions"]):
        return False
    raise SystemExit(f"ERR: {qid} not found in held questions")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--check", action="store_true", help="exit 1 when files are out of sync")
    ap.add_argument("--bump-sw", action="store_true", help="append -db-XXXXXX to sw.js CACHE_NAME")
    ap.add_argument("--hold", metavar="ID")
    ap.add_argument("--reason", default="")
    ap.add_argument("--restore", metavar="ID")
    args = ap.parse_args()

    expect = {rel: (ROOT / rel).read_bytes() for rel in (DB_JSON, HELD) if (ROOT / rel).is_file()}
    db = json.loads(expect[DB_JSON].decode("utf-8-sig"))
    held = json.loads(expect[HELD].decode("utf-8-sig")) if HELD in expect else []
    held_changed = False
    if args.hold:
        if not args.reason.strip():
            raise SystemExit("ERR: --hold needs --reason")
        held_changed = hold_question(db, held, args.hold, args.reason.strip())
    if args.restore:
        held_changed = restore_question(db, held, args.restore) or held_changed

    errors = validate_db(db, held)
    if errors:
        for e in errors[:20]:
            print("ERR:", e)
        sys.exit(1)

    outputs, sha = build_outputs(db, held=held if held_changed else None)
    if args.bump_sw and (ROOT / SW_JS).is_file():
        outputs[SW_JS] = bumped_sw(sha)
    todo = changed_files(outputs)
    mode = "CHECK" if args.check else "DRY-RUN" if args.dry_run else "APPLY"
    print(f"MODE={mode} | Q={len(db['questions'])} | HELD={len(held)} | SHA={sha} | CHANGED={len(todo)}")
    for rel in todo:
        print("  ~", rel)
    if args.check:
        sys.exit(1 if todo else 0)
    if args.dry_run:
        return
    written, backup_dir = write_outputs(outputs, expect=expect)
    if written:
        print("BACKUP:", backup_dir)


if __name__ == "__main__":
    main()
