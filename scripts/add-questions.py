#!/usr/bin/env python3
import argparse, collections, csv, hashlib, json, pathlib, re, shutil, sys, tempfile
from datetime import datetime, timezone

ROOT = pathlib.Path(".")
DB_JSON = ROOT / "database" / "azhar_relational_db.json"
DB_JS = ROOT / "assets" / "azhar-relational-db.js"
DB_CSV = ROOT / "database" / "azhar_questions_bank_2027.csv"
MANIFEST = ROOT / "database" / "db-manifest.json"
GRADES_DIR = ROOT / "database" / "grades"
GRADES_IDX = GRADES_DIR / "grades-index.json"
SW_JS = ROOT / "sw.js"

Q_FIELDS = [
    "id", "المادة_id", "الدرس_id", "نص_السؤال", "نوع_السؤال",
    "مستوى_بلوم", "الصعوبة", "الدرجة", "الإجابة_النموذجية",
    "المصدر", "الاختيارات", "فهرس_الصحيح", "سبب_الإجابة"
]
VALID_TYPES = {"اختيار من متعدد", "صواب وخطأ", "أكمل", "توصيل", "ترتيب", "مقالي"}
VALID_BLOOM = {"تذكر", "فهم", "تطبيق", "تحليل", "تقويم"}
VALID_DIFF = {"متوسط", "جيد", "متميز"}

def norm_ar(s):
    t = re.sub(r"[\u064B-\u065F\u0670\u0640]", "", str(s or ""))
    t = t.translate(str.maketrans({"أ": "ا", "إ": "ا", "آ": "ا", "ى": "ي", "ة": "ه"}))
    t = re.sub(r"[^\w\s]", " ", t).lower()
    return re.sub(r"\s+", " ", t).strip()

def load_batch(path):
    if path.suffix.lower() == ".csv":
        with path.open("r", encoding="utf-8-sig", newline="") as f:
            rows = []
            for r in csv.DictReader(f):
                if isinstance(r.get("الاختيارات"), str):
                    r["الاختيارات"] = json.loads(r["الاختيارات"])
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

def update_index_node(node, grade_counts, total_q, new_sha, now_iso, is_root=False):
    if isinstance(node, dict):
        gk = str(node.get("gradeKey") or node.get("key") or node.get("id") or "")
        if gk in grade_counts:
            for k in ("questionsCount", "questionCount", "totalQuestions", "count", "qs"):
                if k in node and isinstance(node[k], int):
                    node[k] = grade_counts[gk]
        if is_root:
            for k in ("questionsCount", "totalQuestions"):
                if k in node and isinstance(node[k], int):
                    node[k] = total_q
            if "version" in node and isinstance(node["version"], str):
                node["version"] = new_sha
            if "sha256" in node and isinstance(node["sha256"], str):
                node["sha256"] = new_sha
            if "updatedAt" in node and isinstance(node["updatedAt"], str):
                node["updatedAt"] = now_iso
        for v in node.values():
            update_index_node(v, grade_counts, total_q, new_sha, now_iso, False)
    elif isinstance(node, list):
        for item in node:
            update_index_node(item, grade_counts, total_q, new_sha, now_iso, False)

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

    db = json.loads(DB_JSON.read_text(encoding="utf-8-sig"))
    subjects = {str(s["id"]): s for s in db.get("subjects", []) if s.get("id")}
    lessons = {str(l["id"]): l for l in db.get("lessons", []) if l.get("id")}
    existing_qs = db.get("questions", [])

    seen_by_sub = collections.defaultdict(set)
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
    to_add, errors, skipped_dup = [], [], 0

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
            if opts is None or opts == "" or opts == [] or (isinstance(opts, list) and not any(str(o).strip() for o in opts)):
                opts = []
            else:
                errors.append(f"#{i}: {qtype} must not have choices in الاختيارات")
                continue
            idx = None
        else:
            expected_len = 2 if qtype == "صواب وخطأ" else 4
            if not isinstance(opts, list) or len(opts) != expected_len or any(not str(o).strip() for o in opts):
                errors.append(f"#{i}: الاختيارات must have {expected_len} non-empty items")
                continue
            opts = [str(o).strip() for o in opts]
            if len({norm_ar(o) for o in opts}) != len(opts):
                errors.append(f"#{i}: duplicate choices in الاختيارات")
                continue
            if qtype == "صواب وخطأ" and opts != ["صواب", "خطأ"]:
                errors.append(f"#{i}: صواب وخطأ choices must be ['صواب', 'خطأ']")
                continue
            if isinstance(idx, bool) or not isinstance(idx, int) or not (0 <= idx < len(opts)):
                errors.append(f"#{i}: invalid فهرس_الصحيح '{idx}'")
                continue
            if norm_ar(model_ans) != norm_ar(opts[idx]):
                errors.append(f"#{i}: الإجابة_النموذجية does not match الاختيارات[{idx}]")
                continue

        nq = norm_ar(qtxt)
        if nq in seen_by_sub[sid]:
            skipped_dup += 1
            print(f"SKIP_DUP #{i} [{sid}]: {qtxt[:45]}")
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
    print(f"MODE={'DRY-RUN' if args.dry_run else 'APPLY'} | IN={len(raw_items)} | TO_ADD={len(to_add)} | SKIP_DUP={skipped_dup} | ERR={len(errors)}")
    print("DIFF:", dict(by_diff), "| TF:", dict(by_tf))
    print("BY_SUB:", dict(by_sub))
    for e in errors[:20]:
        print("ERR:", e)

    if errors:
        sys.exit(1)
    if args.dry_run or not to_add:
        return

    ts = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    backup_dir = pathlib.Path(tempfile.gettempdir()) / f"azhar_backup_{ts}"
    backup_dir.mkdir(parents=True, exist_ok=True)
    for fp in (MANIFEST, GRADES_IDX):
        if fp.is_file():
            shutil.copy2(fp, backup_dir / fp.name)

    old_q_count = len(existing_qs)
    db["questions"].extend(to_add)
    new_q_count = len(db["questions"])

    raw_json_txt = DB_JSON.read_text(encoding="utf-8-sig")
    json_pretty = "\n" in raw_json_txt[:200]
    DB_JSON.write_text(
        json.dumps(db, ensure_ascii=False, indent=2 if json_pretty else None,
                   separators=None if json_pretty else (",", ":")),
        encoding="utf-8"
    )

    by_grade = collections.defaultdict(list)
    for q in to_add:
        by_grade[str(subjects[q["المادة_id"]].get("gradeKey") or "")].append(q)

    updated_files = [str(DB_JSON)]
    for gk, g_qs in sorted(by_grade.items()):
        shard_path = GRADES_DIR / f"{gk}.json"
        if not shard_path.is_file():
            print(f"WARN: shard not found: {shard_path}")
            continue
        shutil.copy2(shard_path, backup_dir / shard_path.name)
        s_raw = shard_path.read_text(encoding="utf-8-sig")
        s_pretty = "\n" in s_raw[:200]
        s_obj = json.loads(s_raw)
        if isinstance(s_obj, dict) and isinstance(s_obj.get("questions"), list):
            if s_obj["questions"] and "المادة_id" not in s_obj["questions"][0]:
                print(f"WARN: unexpected keys in {shard_path}, skipped")
                continue
            s_ids = {str(x.get("id") or "") for x in s_obj["questions"]}
            for q in g_qs:
                if q["id"] not in s_ids:
                    s_obj["questions"].append(q)
                    s_ids.add(q["id"])
            for k in ("questionsCount", "questionCount", "totalQuestions"):
                if k in s_obj and isinstance(s_obj[k], int):
                    s_obj[k] = len(s_obj["questions"])
            if isinstance(s_obj.get("meta"), dict):
                for k in ("questionsCount", "questionCount", "totalQuestions"):
                    if k in s_obj["meta"] and isinstance(s_obj["meta"][k], int):
                        s_obj["meta"][k] = len(s_obj["questions"])
            shard_path.write_text(
                json.dumps(s_obj, ensure_ascii=False, indent=2 if s_pretty else None,
                           separators=None if s_pretty else (",", ":")),
                encoding="utf-8"
            )
            updated_files.append(str(shard_path))

    new_sha = ""
    if DB_JS.is_file():
        js_raw = DB_JS.read_text(encoding="utf-8-sig")
        m = re.search(r"AZHAR_RELATIONAL_DB\s*=\s*\{", js_raw)
        if not m:
            print("WARN: AZHAR_RELATIONAL_DB object not found in JS")
        else:
            start = js_raw.find("{", m.start())
            js_obj, end = json.JSONDecoder().raw_decode(js_raw, start)
            js_pretty = "\n" in js_raw[start:start + 200]
            j_ids = {str(x.get("id") or "") for x in js_obj.get("questions", [])}
            for q in to_add:
                if q["id"] not in j_ids:
                    js_obj["questions"].append(q)
                    j_ids.add(q["id"])
            dumped = json.dumps(js_obj, ensure_ascii=False, indent=2 if js_pretty else None,
                                separators=None if js_pretty else (",", ":"))
            DB_JS.write_text(js_raw[:start] + dumped + js_raw[end:], encoding="utf-8")
            new_sha = hashlib.sha256(DB_JS.read_bytes()).hexdigest()[:12]
            updated_files.append(str(DB_JS))
    if not new_sha:
        new_sha = hashlib.sha256(DB_JSON.read_bytes()).hexdigest()[:12]

    if DB_CSV.is_file():
        with DB_CSV.open("r", encoding="utf-8-sig", newline="") as f:
            header = next(csv.reader(f), Q_FIELDS[:10])
    else:
        header = Q_FIELDS[:10]
    with DB_CSV.open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=header, extrasaction="ignore")
        w.writeheader()
        w.writerows(db["questions"])
    updated_files.append(str(DB_CSV))

    grade_counts = collections.Counter(str(subjects[str(q["المادة_id"])].get("gradeKey") or "") for q in db["questions"] if str(q["المادة_id"]) in subjects)
    if GRADES_IDX.is_file():
        idx_raw = GRADES_IDX.read_text(encoding="utf-8-sig")
        idx_pretty = "\n" in idx_raw[:200]
        idx_obj = json.loads(idx_raw)
        update_index_node(idx_obj, grade_counts, new_q_count, new_sha, now_iso, True)
        GRADES_IDX.write_text(
            json.dumps(idx_obj, ensure_ascii=False, indent=2 if idx_pretty else None,
                       separators=None if idx_pretty else (",", ":")),
            encoding="utf-8"
        )
        updated_files.append(str(GRADES_IDX))

    man_obj = json.loads(MANIFEST.read_text(encoding="utf-8-sig")) if MANIFEST.is_file() else {}
    man_obj.update({
        "version": new_sha,
        "updatedAt": now_iso,
        "sha256": new_sha,
        "subjectsCount": len(subjects),
        "questionsCount": new_q_count,
    })
    MANIFEST.write_text(json.dumps(man_obj, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    updated_files.append(str(MANIFEST))

    new_cache = ""
    if SW_JS.is_file():
        sw_txt = SW_JS.read_text(encoding="utf-8-sig")
        def bump(match):
            val = match.group(1)
            vm = re.search(r"^(.*-v)(\d+)$", val)
            return f'const CACHE_NAME = "{vm.group(1)}{int(vm.group(2))+1}";' if vm else f'const CACHE_NAME = "{val}-db-{new_sha[:6]}";'
        sw_new = re.sub(r'const\s+CACHE_NAME\s*=\s*"([^"]+)"\s*;', bump, sw_txt, count=1)
        if sw_new != sw_txt:
            SW_JS.write_text(sw_new, encoding="utf-8")
            cm = re.search(r'const\s+CACHE_NAME\s*=\s*"([^"]+)"', sw_new)
            new_cache = cm.group(1) if cm else ""
            updated_files.append(str(SW_JS))

    if not args.keep:
        applied_dir = ROOT / "database" / "additions" / "applied"
        applied_dir.mkdir(parents=True, exist_ok=True)
        shutil.move(str(batch_path), str(applied_dir / f"{batch_path.stem}-{ts}{batch_path.suffix}"))

    print(f"DONE | OLD_Q={old_q_count} | ADDED={len(to_add)} | NEW_Q={new_q_count} | SHA={new_sha} | CACHE={new_cache}")
    print("BACKUP:", backup_dir)
    print("UPDATED:", ", ".join(updated_files))

if __name__ == "__main__":
    main()
