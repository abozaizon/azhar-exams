#!/usr/bin/env python3
import argparse, ast, collections, csv, importlib.util, json, pathlib, re, shutil, sys, unicodedata
from datetime import datetime, timezone

_spec = importlib.util.spec_from_file_location("sync_db", pathlib.Path(__file__).resolve().with_name("sync-db.py"))
sync_db = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(sync_db)

ROOT = sync_db.ROOT
DB_JSON = ROOT / sync_db.DB_JSON
HELD_JSON = ROOT / sync_db.HELD
Q_FIELDS = sync_db.Q_FIELDS

VALID_TYPES = {"اختيار من متعدد", "صواب وخطأ", "أكمل", "توصيل", "ترتيب", "مقالي"}
VALID_BLOOM = {"تذكر", "فهم", "تطبيق", "تحليل", "تقويم"}
VALID_DIFF = {"متوسط", "جيد", "متميز"}
# Types that may be stored without options and are self-graded by the student.
SELF_CHECK_TYPES = {"أكمل", "توصيل", "ترتيب"}

def norm_ar(s):
    t = re.sub(r"[\u064B-\u065F\u0670\u0640]", "", str(s or ""))
    t = t.translate(str.maketrans({"أ": "ا", "إ": "ا", "آ": "ا", "ى": "ي", "ة": "ه"}))
    t = re.sub(r"[^\w\s]", " ", t).lower()
    return re.sub(r"\s+", " ", t).strip()

def option_key(s):
    """Strict key for choices: keeps signs, punctuation and diacritics ('-3' != '3')."""
    t = unicodedata.normalize("NFC", str(s if s is not None else ""))
    t = re.sub(r"[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]", "", t)
    return re.sub(r"\s+", " ", t).strip().casefold()

def is_english_subject(sub):
    sid = str(sub.get("id") or "")
    name = str(sub.get("اسم_المادة") or "")
    return bool(re.search(r"-EN$|-ENG(?:-AL)?$", sid)) or "معاهد اللغات" in name or "english" in name.lower()

def parse_options(value):
    if isinstance(value, list):
        return value
    text = str(value or "").strip()
    if not text:
        return []
    try:
        parsed = json.loads(text)
    except json.JSONDecodeError:
        try:
            parsed = ast.literal_eval(text)
        except (ValueError, SyntaxError):
            raise SystemExit(f"ERR: cannot parse الاختيارات: {text[:80]}")
    if not isinstance(parsed, (list, tuple)):
        raise SystemExit(f"ERR: الاختيارات must be a list: {text[:80]}")
    return list(parsed)

def load_batch(path):
    if path.suffix.lower() == ".csv":
        with path.open("r", encoding="utf-8-sig", newline="") as f:
            rows = []
            for r in csv.DictReader(f):
                if isinstance(r.get("الاختيارات"), str):
                    r["الاختيارات"] = parse_options(r["الاختيارات"])
                if r.get("فهرس_الصحيح") not in (None, ""):
                    r["فهرس_الصحيح"] = int(r["فهرس_الصحيح"])
                if r.get("الدرجة") not in (None, ""):
                    r["الدرجة"] = int(float(r["الدرجة"]))
                rows.append(r)
            return rows
    data = json.loads(path.read_text(encoding="utf-8-sig"))
    if isinstance(data, list):
        return data
    if isinstance(data, dict) and isinstance(data.get("questions"), list):
        return data["questions"]
    if isinstance(data, dict):
        return [data]
    raise SystemExit("ERR: Unsupported batch format")

def no_options(opts):
    return opts is None or opts == "" or (isinstance(opts, list) and not any(str(o).strip() for o in opts))

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("batch")
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--keep", action="store_true")
    args = ap.parse_args()

    batch_path = pathlib.Path(args.batch)
    if not batch_path.is_file():
        print(f"ERR: Batch not found: {batch_path}")
        sys.exit(1)
    if not DB_JSON.is_file():
        print(f"ERR: Missing {DB_JSON}")
        sys.exit(1)

    db_before = DB_JSON.read_bytes()
    db = json.loads(db_before.decode("utf-8-sig"))
    held = json.loads(HELD_JSON.read_text(encoding="utf-8-sig")) if HELD_JSON.is_file() else []
    subjects = {str(s["id"]): s for s in db.get("subjects", []) if s.get("id")}
    lessons = {str(l["id"]): l for l in db.get("lessons", []) if l.get("id")}
    existing_qs = db.get("questions", [])

    seen_by_sub = collections.defaultdict(set)
    held_by_sub = collections.defaultdict(set)
    used_ids = set()
    id_meta = {}
    for q in existing_qs:
        sid = str(q.get("المادة_id") or "")
        qid = str(q.get("id") or "")
        used_ids.add(qid)
        seen_by_sub[sid].add(norm_ar(q.get("نص_السؤال")))
        m = re.match(r"^(.*?)(\d+)$", qid)
        if m:
            pref, num_s = m.group(1), m.group(2)
            num = int(num_s)
            if sid not in id_meta or num > id_meta[sid][1]:
                id_meta[sid] = [pref, num, max(len(num_s), 3)]

    # Held questions keep their IDs reserved and their text is not re-added.
    for h in held:
        hq = h.get("question") if isinstance(h.get("question"), dict) else {}
        sid = str(hq.get("المادة_id") or "")
        for qid in {str(h.get("id") or ""), str(hq.get("id") or "")} - {""}:
            used_ids.add(qid)
            m = re.match(r"^(.*?)(\d+)$", qid)
            if m and sid in id_meta and m.group(1) == id_meta[sid][0]:
                id_meta[sid][1] = max(id_meta[sid][1], int(m.group(2)))
        if hq.get("نص_السؤال"):
            held_by_sub[sid].add(norm_ar(hq.get("نص_السؤال")))

    def next_id(sid):
        if sid not in id_meta:
            id_meta[sid] = [f"QST-{sid.removeprefix('SUB-')}-", 0, 3]
        pref, num, width = id_meta[sid]
        while True:
            num += 1
            cand = f"{pref}{num:0{width}d}"
            if cand not in used_ids:
                id_meta[sid][1] = num
                used_ids.add(cand)
                return cand

    raw_items = load_batch(batch_path)
    to_add, errors, skipped_dup, skipped_held = [], [], 0, 0

    for i, item in enumerate(raw_items, 1):
        sid = str(item.get("المادة_id") or "").strip()
        lid = str(item.get("الدرس_id") or "").strip()
        qtxt = str(item.get("نص_السؤال") or "").strip()
        qtype = str(item.get("نوع_السؤال") or "").strip()
        bloom = str(item.get("مستوى_بلوم") or "").strip()
        diff = str(item.get("الصعوبة") or "").strip()
        pts = item.get("الدرجة")
        model_ans = str(item.get("الإجابة_النموذجية") or "").strip()
        src = str(item.get("المصدر") or "").strip()
        opts = item.get("الاختيارات")
        idx = item.get("فهرس_الصحيح")
        rat = str(item.get("سبب_الإجابة") or "").strip()

        if sid not in subjects:
            errors.append(f"#{i}: unknown المادة_id '{sid}'")
            continue
        sub = subjects[sid]
        gk = str(sub.get("gradeKey") or "")
        if gk == "sec2_sci" and any(k in str(sub.get("اسم_المادة") or "").lower() for k in ("أحياء", "احياء", "biology")):
            errors.append(f"#{i}: 2026/2027 violation (Biology in sec2_sci)")
            continue
        if lid not in lessons or str(lessons[lid].get("المادة_id") or "") != sid:
            errors.append(f"#{i}: invalid الدرس_id '{lid}' for '{sid}'")
            continue
        if not qtxt or not model_ans or not src or not rat:
            errors.append(f"#{i}: missing required text field")
            continue
        if qtype not in VALID_TYPES:
            errors.append(f"#{i}: invalid نوع_السؤال '{qtype}'")
            continue
        if bloom not in VALID_BLOOM:
            errors.append(f"#{i}: invalid مستوى_بلوم '{bloom}'")
            continue
        if diff not in VALID_DIFF:
            errors.append(f"#{i}: invalid الصعوبة '{diff}'")
            continue
        if isinstance(pts, bool) or not isinstance(pts, (int, float)) or pts <= 0:
            errors.append(f"#{i}: invalid الدرجة '{pts}'")
            continue
        if "مقالي" in qtype:
            if not no_options(opts):
                errors.append(f"#{i}: {qtype} must not have choices in الاختيارات")
                continue
            opts, idx = [], 0
        elif qtype in SELF_CHECK_TYPES and no_options(opts):
            opts, idx = [], 0
        else:
            expected_len = 2 if qtype == "صواب وخطأ" else 4
            if not isinstance(opts, list) or len(opts) != expected_len or any(not str(o).strip() for o in opts):
                errors.append(f"#{i}: الاختيارات must have {expected_len} non-empty items")
                continue
            opts = [str(o).strip() for o in opts]
            if len({option_key(o) for o in opts}) != len(opts):
                errors.append(f"#{i}: duplicate choices in الاختيارات")
                continue
            if qtype == "صواب وخطأ":
                allowed = [["صواب", "خطأ"]] + ([["True", "False"]] if is_english_subject(sub) else [])
                if opts not in allowed:
                    errors.append(f"#{i}: صواب وخطأ choices must be {' or '.join(map(str, allowed))}")
                    continue
            if isinstance(idx, bool) or not isinstance(idx, int) or not (0 <= idx < len(opts)):
                errors.append(f"#{i}: invalid فهرس_الصحيح '{idx}'")
                continue
            if option_key(model_ans) != option_key(opts[idx]):
                errors.append(f"#{i}: الإجابة_النموذجية does not match الاختيارات[{idx}]")
                continue

        nq = norm_ar(qtxt)
        if nq in seen_by_sub[sid]:
            skipped_dup += 1
            print(f"SKIP_DUP #{i} [{sid}]: {qtxt[:45]}")
            continue
        if nq in held_by_sub[sid]:
            skipped_held += 1
            print(f"SKIP_HELD #{i} [{sid}]: {qtxt[:45]}")
            continue
        seen_by_sub[sid].add(nq)

        qid = str(item.get("id") or "").strip()
        if not qid or qid in used_ids:
            qid = next_id(sid)
        else:
            used_ids.add(qid)

        to_add.append({
            "id": qid,
            "المادة_id": sid,
            "الدرس_id": lid,
            "نص_السؤال": qtxt,
            "نوع_السؤال": qtype,
            "مستوى_بلوم": bloom,
            "الصعوبة": diff,
            "الدرجة": int(pts) if float(pts).is_integer() else pts,
            "الإجابة_النموذجية": model_ans,
            "المصدر": src,
            "الاختيارات": opts,
            "فهرس_الصحيح": idx,
            "سبب_الإجابة": rat,
        })

    by_sub = collections.Counter(q["المادة_id"] for q in to_add)
    by_diff = collections.Counter(q["الصعوبة"] for q in to_add)
    by_tf = collections.Counter(q["الإجابة_النموذجية"] for q in to_add if q["نوع_السؤال"] == "صواب وخطأ")
    print(f"MODE={'DRY-RUN' if args.dry_run else 'APPLY'} | IN={len(raw_items)} | TO_ADD={len(to_add)} | SKIP_DUP={skipped_dup} | SKIP_HELD={skipped_held} | ERR={len(errors)}")
    print("DIFF:", dict(by_diff), "| TF:", dict(by_tf))
    print("BY_SUB:", dict(by_sub))
    for e in errors[:20]:
        print("ERR:", e)

    if errors:
        sys.exit(1)
    if args.dry_run or not to_add:
        return

    old_q_count = len(existing_qs)
    db["questions"].extend(to_add)
    new_q_count = len(db["questions"])
    problems = sync_db.validate_db(db, held)
    if problems:
        for e in problems[:20]:
            print("ERR:", e)
        sys.exit(1)

    outputs, new_sha = sync_db.build_outputs(db)
    if (ROOT / sync_db.SW_JS).is_file():
        outputs[sync_db.SW_JS] = sync_db.bumped_sw(new_sha)
    updated_files, backup_dir = sync_db.write_outputs(outputs, expect={sync_db.DB_JSON: db_before})

    cm = re.search(rb'const\s+CACHE_NAME\s*=\s*"([^"]+)"', outputs.get(sync_db.SW_JS, b""))
    new_cache = cm.group(1).decode() if cm else ""

    if not args.keep:
        ts = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
        applied_dir = ROOT / "database" / "additions" / "applied"
        applied_dir.mkdir(parents=True, exist_ok=True)
        shutil.move(str(batch_path), str(applied_dir / f"{batch_path.stem}-{ts}{batch_path.suffix}"))

    print(f"DONE | OLD_Q={old_q_count} | ADDED={len(to_add)} | NEW_Q={new_q_count} | SHA={new_sha} | CACHE={new_cache}")
    print("BACKUP:", backup_dir)
    print("UPDATED:", ", ".join(updated_files))

if __name__ == "__main__":
    main()
