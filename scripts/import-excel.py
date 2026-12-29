#!/usr/bin/env python3
"""
استيراد أسئلة بصيغة Excel (.xls / .xlsx) أو CSV وتوليد قالب متوافق مع scripts/add-questions.py:
  python3 scripts/import-excel.py --make-template
  python3 scripts/import-excel.py database/additions/questions.xls --dry-run
  python3 scripts/import-excel.py database/additions/questions.xlsx --apply
"""
import ast
import csv
import datetime
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(".")
JSON_DB_PATH = ROOT / "database" / "azhar_relational_db.json"
JS_DB_PATH = ROOT / "assets" / "azhar-relational-db.js"
ADDITIONS_DIR = ROOT / "database" / "additions"
ADD_SCRIPT = ROOT / "scripts" / "add-questions.py"
DEFAULT_TEMPLATE = ADDITIONS_DIR / "questions_template.xlsx"

AR_DIACRITICS = re.compile(r"[\u064B-\u065F\u0670\u0640]")
AR_PUNCT = re.compile(r"[؟?!.،,:;؛\"'«»()\[\]{}]")
AR_DIGITS = str.maketrans("٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹", "01234567890123456789")
TEMPLATE_HEADERS = [
    "المادة_id", "الدرس_id", "نص_السؤال", "نوع_السؤال",
    "الاختيارات", "فهرس_الصحيح", "الإجابة_النموذجية", "سبب_الإجابة",
    "مستوى_بلوم", "الصعوبة", "الدرجة", "المصدر", "id"
]

def norm_ar_core(text):
    s = str(text or "").strip().lower()
    s = AR_DIACRITICS.sub("", s)
    s = re.sub(r"[أإآٱ]", "ا", s)
    return re.sub(r"\s+", " ", s.replace("ى", "ي").replace("ة", "ه"))

def norm_ar(text):
    return re.sub(r"\s+", " ", AR_PUNCT.sub(" ", norm_ar_core(text))).strip()

def option_key(text):
    return re.sub(r"\s+", " ", str(text if text is not None else "")).strip().casefold()

def is_english_subject(sub):
    sid = str(sub.get("id") or "")
    name = str(sub.get("اسم_المادة") or "")
    return bool(re.search(r"-EN$|-ENG(?:-AL)?$", sid)) or "معاهد اللغات" in name or "english" in name.lower()

def find_option(opts, value):
    exact = next((i for i, o in enumerate(opts) if option_key(o) == option_key(value)), None)
    if exact is not None:
        return exact
    return next((i for i, o in enumerate(opts) if norm_ar(o) == norm_ar(value)), None)

def to_ascii_digits(text):
    return str(text or "").translate(AR_DIGITS).strip()

def cell_to_str(val):
    if val is None:
        return ""
    if isinstance(val, bool):
        return "true" if val else "false"
    if isinstance(val, float):
        return str(int(val)) if val.is_integer() else str(val).strip()
    return str(val).strip()

def _preserve_order(vals, preferred):
    val_set = set(vals)
    ordered = [x for x in preferred if x in val_set]
    ordered.extend(sorted(val_set - set(ordered)))
    return ordered

def load_add_rules():
    """قراءة VALID_TYPES وVALID_BLOOM وVALID_DIFF مباشرة من scripts/add-questions.py."""
    rules = {
        "types": ["اختيار من متعدد", "صواب وخطأ", "أكمل", "توصيل", "ترتيب", "مقالي"],
        "bloom": ["تذكر", "فهم", "تطبيق", "تحليل", "تقويم"],
        "diff": ["متوسط", "جيد", "متميز"],
    }
    if not ADD_SCRIPT.is_file():
        return rules
    try:
        tree = ast.parse(ADD_SCRIPT.read_text(encoding="utf-8"))
    except Exception:
        return rules
    mapping = {"VALID_TYPES": "types", "VALID_BLOOM": "bloom", "VALID_DIFF": "diff"}
    for node in tree.body:
        if isinstance(node, ast.Assign):
            for target in node.targets:
                if isinstance(target, ast.Name) and target.id in mapping:
                    try:
                        val = ast.literal_eval(node.value)
                        if isinstance(val, (set, list, tuple)) and val:
                            rules[mapping[target.id]] = [str(x) for x in val]
                    except Exception:
                        pass
    rules["types"] = _preserve_order(
        rules["types"],
        ["اختيار من متعدد", "صواب وخطأ", "أكمل", "توصيل", "ترتيب", "مقالي", "مقالي قصير"]
    )
    rules["bloom"] = _preserve_order(
        rules["bloom"],
        ["تذكر", "فهم", "تطبيق", "تحليل", "تقويم"]
    )
    rules["diff"] = _preserve_order(
        rules["diff"],
        ["متوسط", "جيد", "متميز"]
    )
    return rules

def load_db():
    if JSON_DB_PATH.is_file():
        return json.loads(JSON_DB_PATH.read_text(encoding="utf-8-sig"))
    if JS_DB_PATH.is_file():
        raw = JS_DB_PATH.read_text(encoding="utf-8-sig")
        m = re.search(r"AZHAR_RELATIONAL_DB\s*=\s*\{", raw)
        if not m:
            raise SystemExit("تعذر العثور على AZHAR_RELATIONAL_DB داخل assets/azhar-relational-db.js")
        db, _ = json.JSONDecoder().raw_decode(raw, raw.find("{", m.start()))
        return db
    raise SystemExit("لم يُعثر على database/azhar_relational_db.json ولا assets/azhar-relational-db.js")

def normalize_type(raw_t, valid_types):
    t = str(raw_t or "اختيار من متعدد").strip()
    if t in valid_types:
        return t
    low = t.lower()
    candidates = []
    if low in ("mcq", "multiple_choice") or "اختيار" in t:
        candidates = ["اختيار من متعدد"]
    elif low in ("true_false", "tf") or "صواب" in t or "صح" in t:
        candidates = ["صواب وخطأ"]
    elif low in ("complete", "fill") or "أكمل" in t or "اكمل" in t:
        candidates = ["أكمل"]
    elif low in ("matching", "match") or "توصيل" in t or "مزاوجة" in t:
        candidates = ["توصيل"]
    elif low in ("order", "ordering", "sort") or "ترتيب" in t:
        candidates = ["ترتيب"]
    elif low in ("essay", "short_essay") or "مقالي" in t:
        candidates = ["مقالي", "مقالي قصير"]
    for c in candidates:
        if c in valid_types:
            return c
    return t

def get_val(row, *keys, default=""):
    for k in keys:
        if k in row and str(row[k]).strip() != "":
            return str(row[k]).strip()
    return default

def parse_options(row):
    raw = get_val(row, "الاختيارات", "options")
    if raw:
        if raw.startswith("["):
            try:
                arr = json.loads(raw)
                if isinstance(arr, list):
                    return [str(x).strip() if x is not None else "" for x in arr]
            except ValueError:
                pass
        return [p.strip() for p in raw.split("|")]
    cols = []
    for k in ("خيار_1", "خيار_2", "خيار_3", "خيار_4", "option1", "option2", "option3", "option4", "opt1", "opt2", "opt3", "opt4"):
        if k in row and str(row[k]).strip() != "":
            cols.append(str(row[k]).strip())
    return cols

def is_sec2_sci_biology(sub):
    g_raw = str(sub.get("gradeKey") or sub.get("الصف_id") or sub.get("الصف") or "")
    s_name = str(sub.get("اسم_المادة") or "")
    is_sec2 = ("sec2_sci" in g_raw.lower() or "GRD-S2-SCI" in g_raw.upper() or ("الثاني الثانوي" in g_raw and "علمي" in g_raw))
    return is_sec2 and ("أحياء" in s_name or "احياء" in s_name)

def read_csv_file(path: Path):
    with path.open("r", encoding="utf-8-sig", newline="") as f:
        return [{str(k).strip(): cell_to_str(v) for k, v in r.items() if k is not None} for r in csv.DictReader(f)]

def read_xlsx_file(path: Path):
    try:
        import openpyxl
    except ImportError:
        raise SystemExit("لقراءة .xlsx نفّذ: python3 -m pip install openpyxl")
    wb = openpyxl.load_workbook(str(path), data_only=True, read_only=True)
    ws = wb.active
    it = ws.iter_rows(values_only=True)
    head = next(it, None)
    if not head:
        wb.close()
        return []
    headers = [cell_to_str(h) for h in head]
    rows = []
    for vals in it:
        row, non_empty = {}, False
        for i, h in enumerate(headers):
            if not h:
                continue
            v = cell_to_str(vals[i] if i < len(vals) else None)
            if v != "":
                non_empty = True
            row[h] = v
        if non_empty:
            rows.append(row)
    wb.close()
    return rows

def read_xls_file(path: Path):
    try:
        import xlrd
    except ImportError:
        raise SystemExit("لقراءة .xls القديمة نفّذ: python3 -m pip install xlrd")
    wb = xlrd.open_workbook(str(path))
    ws = wb.sheet_by_index(0)
    if ws.nrows < 2:
        return []
    headers = [cell_to_str(ws.cell_value(0, c)) for c in range(ws.ncols)]
    rows = []
    for r in range(1, ws.nrows):
        row, non_empty = {}, False
        for c, h in enumerate(headers):
            if not h:
                continue
            v = cell_to_str(ws.cell_value(r, c))
            if v != "":
                non_empty = True
            row[h] = v
        if non_empty:
            rows.append(row)
    return rows

def load_rows(path: Path):
    if not path.is_file():
        raise SystemExit(f"الملف غير موجود: {path}")
    head = path.read_bytes()[:8]
    if head.startswith(b"PK\x03\x04"):
        return read_xlsx_file(path)
    if head.startswith(b"\xd0\xcf\x11\xe0"):
        return read_xls_file(path)
    ext = path.suffix.lower()
    if ext == ".csv":
        return read_csv_file(path)
    if ext in (".xlsx", ".xlsm"):
        return read_xlsx_file(path)
    if ext == ".xls":
        return read_xls_file(path)
    raise SystemExit("الصيغ المدعومة فقط: .xls / .xlsx / .csv")

def make_template(out_path: Path):
    try:
        import openpyxl
        from openpyxl.styles import Font, PatternFill, Alignment
        from openpyxl.worksheet.datavalidation import DataValidation
    except ImportError:
        raise SystemExit("لتوليد قالب XLSX نفّذ: python3 -m pip install openpyxl")

    rules = load_add_rules()
    db = load_db()
    subjects = [s for s in db.get("subjects", []) if not is_sec2_sci_biology(s)]
    lessons = db.get("lessons", [])
    sample_sub = subjects[0] if subjects else {"id": "SUB-P1-QUR"}
    sample_les = next((l for l in lessons if str(l.get("المادة_id") or l.get("subjectId") or "") == sample_sub.get("id")), {})

    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "الأسئلة"
    ws.views.sheetView[0].rightToLeft = True
    ws.append(TEMPLATE_HEADERS)

    hdr_fill = PatternFill("solid", fgColor="0F3D2E")
    hdr_font = Font(bold=True, color="FFFFFF")
    for c_idx in range(1, len(TEMPLATE_HEADERS) + 1):
        cell = ws.cell(row=1, column=c_idx)
        cell.fill = hdr_fill
        cell.font = hdr_font
        cell.alignment = Alignment(horizontal="center", vertical="center")
        ws.column_dimensions[openpyxl.utils.get_column_letter(c_idx)].width = 24 if c_idx in (3, 5, 7, 8, 12) else 17

    default_type = "اختيار من متعدد" if "اختيار من متعدد" in rules["types"] else rules["types"][0]
    default_bloom = "فهم" if "فهم" in rules["bloom"] else rules["bloom"][0]
    default_diff = "متوسط" if "متوسط" in rules["diff"] else rules["diff"][0]

    ws.append([
        sample_sub.get("id", "SUB-P1-QUR"),
        sample_les.get("id", ""),
        "مثال: اكتب نص السؤال هنا (احذف هذا الصف قبل الرفع)",
        default_type,
        "الخيار الأول|الخيار الثاني|الخيار الثالث|الخيار الرابع",
        0,
        "الخيار الأول",
        "اكتب سبب الإجابة أو الدليل هنا",
        default_bloom,
        default_diff,
        1,
        "قطاع المعاهد الأزهرية 2026/2027",
        ""
    ])
    ws.freeze_panes = "A2"

    for col_range, items, allow_blank in (
        ("D2:D500", rules["types"], False),
        ("I2:I500", rules["bloom"], True),
        ("J2:J500", rules["diff"], True),
    ):
        formula_inner = ",".join(items)
        if len(formula_inner) <= 250:
            dv = DataValidation(type="list", formula1=f'"{formula_inner}"', allow_blank=allow_blank)
            ws.add_data_validation(dv)
            dv.add(col_range)

    guide = wb.create_sheet("دليل_التعبئة")
    guide.views.sheetView[0].rightToLeft = True
    for gr in [
        ("الحقل", "التوضيح"),
        ("المادة_id", "إلزامي — انسخه من تبويب المواد_المتاحة (الأحياء محذوفة من الثاني الثانوي العلمي)."),
        ("الدرس_id", "انسخه من تبويب الدروس_المتاحة (يتحقق add-questions.py من مطابقته)."),
        ("نوع_السؤال", "القيم المعتمدة: " + " | ".join(rules["types"])),
        ("الاختيارات", "4 خيارات غير فارغة وغير مكررة مفصولة بـ | لجميع الأنواع، و«صواب|خطأ» (أو True|False لمواد الإنجليزية) لأسئلة صواب وخطأ. تُترك فارغة للمقالي ولأسئلة التقييم الذاتي."),
        ("فهرس_الصحيح", "عدد صحيح يبدأ من 0 (0 = أول خيار) أو نص مطابق تماماً لأحد الخيارات."),
        ("الإجابة_النموذجية", "يجب أن تطابق الاختيارات[فهرس_الصحيح] تماماً بعد التطبيع (أو تُترك فارغة لتُنسخ تلقائياً)."),
        ("سبب_الإجابة", "إلزامي في add-questions.py؛ يُنسخ نص الإجابة تلقائياً إذا تُرك فارغاً."),
        ("مستوى_بلوم", "القيم المعتمدة: " + " | ".join(rules["bloom"])),
        ("الصعوبة", "القيم المعتمدة: " + " | ".join(rules["diff"])),
        ("الدرجة", "رقم موجب أكبر من 0."),
        ("الأرقام", "يفضّل الأرقام الغربية (0-9) لـ فهرس_الصحيح والدرجة وتُحوَّل تلقائياً إن كُتبت عربية."),
        ("id", "اتركه فارغاً لتوليد المعرّف تلقائياً."),
    ]:
        guide.append(list(gr))
    guide.column_dimensions["A"].width = 20
    guide.column_dimensions["B"].width = 80

    sub_ws = wb.create_sheet("المواد_المتاحة")
    sub_ws.views.sheetView[0].rightToLeft = True
    sub_ws.append(["المادة_id", "اسم_المادة", "الصف", "المرحلة"])
    for s in subjects:
        sub_ws.append([s.get("id", ""), s.get("اسم_المادة", ""), s.get("الصف", ""), s.get("المرحلة", "")])
    for col, w in (("A", 20), ("B", 30), ("C", 28), ("D", 14)):
        sub_ws.column_dimensions[col].width = w

    les_ws = wb.create_sheet("الدروس_المتاحة")
    les_ws.views.sheetView[0].rightToLeft = True
    les_ws.append(["الدرس_id", "المادة_id", "عنوان_الدرس", "الترم"])
    for l in lessons:
        les_ws.append([l.get("id", ""), l.get("المادة_id") or l.get("subjectId") or "", l.get("عنوان_الدرس", ""), l.get("الترم", "")])
    for col, w in (("A", 22), ("B", 20), ("C", 45), ("D", 16)):
        les_ws.column_dimensions[col].width = w

    out_path.parent.mkdir(parents=True, exist_ok=True)
    wb.save(str(out_path))
    print(f"OK | تم إنشاء قالب Excel: {out_path} ({len(subjects)} مادة، {len(lessons)} درس)")
    print(f"OK | أنواع الأسئلة: {', '.join(rules['types'])}")
    print(f"OK | الصعوبة: {', '.join(rules['diff'])} | بلوم: {', '.join(rules['bloom'])}")

def main():
    args = sys.argv[1:]
    if not args or args[0] in ("-h", "--help"):
        print(__doc__.strip())
        return
    if args[0] == "--make-template":
        out = Path(args[1]) if len(args) > 1 and not args[1].startswith("--") else DEFAULT_TEMPLATE
        make_template(out)
        return

    dry_run = "--dry-run" in args
    apply_now = "--apply" in args
    files = [a for a in args if not a.startswith("--")]
    if not files:
        raise SystemExit("حدد مسار ملف .xls أو .xlsx أو .csv")

    rules = load_add_rules()
    valid_types = set(rules["types"])
    valid_bloom = set(rules["bloom"])
    valid_diff = set(rules["diff"])
    default_bloom = "فهم" if "فهم" in valid_bloom else rules["bloom"][0]
    default_diff = "متوسط" if "متوسط" in valid_diff else rules["diff"][0]

    src = Path(files[0])
    rows = load_rows(src)
    db = load_db()
    subject_map = {s.get("id"): s for s in db.get("subjects", []) if s.get("id")}
    lesson_map = {l.get("id"): l for l in db.get("lessons", []) if l.get("id")}
    existing_norm = {
        (str(q.get("المادة_id") or q.get("subjectId") or ""),
         norm_ar(q.get("نص_السؤال") or q.get("q") or ""))
        for q in db.get("questions", [])
    }

    batch, skipped, warnings, errors = [], [], [], []
    seen_local = set()

    for idx, row in enumerate(rows, start=2):
        sid = get_val(row, "المادة_id", "subjectId", "subject_id")
        lid = get_val(row, "الدرس_id", "lessonId", "lesson_id")
        qtext = get_val(row, "نص_السؤال", "q", "question", "السؤال")
        qtype = normalize_type(get_val(row, "نوع_السؤال", "type", default="اختيار من متعدد"), valid_types)
        bloom = get_val(row, "مستوى_بلوم", "bloom", default=default_bloom)
        diff = get_val(row, "الصعوبة", "difficulty", default=default_diff)
        model_ans = get_val(row, "الإجابة_النموذجية", "modelAnswer", "الإجابة", "answer_text")
        rationale = get_val(row, "سبب_الإجابة", "rationale", "التعليل")
        source = get_val(row, "المصدر", "source", "المرجع", default="قطاع المعاهد الأزهرية 2026/2027")
        qid = get_val(row, "id")
        raw_marks = to_ascii_digits(get_val(row, "الدرجة", "marks", default="1"))
        try:
            rm = float(raw_marks)
        except ValueError:
            errors.append(f"صف {idx}: الدرجة غير صالحة ({raw_marks})")
            continue
        if rm <= 0:
            errors.append(f"صف {idx}: الدرجة يجب أن تكون أكبر من 0 ({raw_marks})")
            continue
        marks = int(rm) if rm.is_integer() else rm

        if sid not in subject_map:
            errors.append(f"صف {idx}: المادة_id غير موجود ({sid})")
            continue
        if is_sec2_sci_biology(subject_map[sid]):
            errors.append(f"صف {idx}: مرفوض حسب ضوابط 2026/2027 (الأحياء محذوفة من الثاني الثانوي العلمي)")
            continue
        if lid:
            if lid not in lesson_map:
                errors.append(f"صف {idx}: الدرس_id غير موجود ({lid})")
                continue
            les_sid = str(lesson_map[lid].get("المادة_id") or lesson_map[lid].get("subjectId") or "").strip()
            if les_sid and les_sid != sid:
                errors.append(f"صف {idx}: الدرس_id '{lid}' يتبع المادة '{les_sid}' لا '{sid}'")
                continue
        else:
            warnings.append(f"صف {idx}: الدرس_id فارغ (تأكد أن add-questions.py يقبله فارغاً)")
        if not qtext:
            errors.append(f"صف {idx}: نص السؤال فارغ")
            continue
        if qtype not in valid_types:
            errors.append(f"صف {idx}: نوع_السؤال غير معتمد ({qtype}) — المتاح: {', '.join(rules['types'])}")
            continue
        if bloom not in valid_bloom:
            errors.append(f"صف {idx}: مستوى_بلوم غير معتمد ({bloom}) — المتاح: {', '.join(rules['bloom'])}")
            continue
        if diff not in valid_diff:
            errors.append(f"صف {idx}: الصعوبة غير معتمدة ({diff}) — المتاح: {', '.join(rules['diff'])}")
            continue

        dkey = (sid, norm_ar(qtext))
        if dkey in existing_norm or dkey in seen_local:
            skipped.append(f"صف {idx}: مكرر ({qtext[:38]})")
            continue

        opts = parse_options(row)
        if qtype in ("أكمل", "توصيل", "ترتيب") and not any(str(o).strip() for o in opts) and model_ans:
            opts = []
            ans_idx = 0
        elif "مقالي" in qtype:
            if any(str(o).strip() for o in opts):
                errors.append(f"صف {idx}: الأسئلة المقالية يجب أن تكون بدون اختيارات")
                continue
            if not model_ans:
                errors.append(f"صف {idx}: الإجابة_النموذجية إلزامية للسؤال المقالي")
                continue
            opts = []
            ans_idx = 0
        else:
            expected_len = 2 if qtype == "صواب وخطأ" else 4
            if qtype == "صواب وخطأ" and not opts:
                opts = ["صواب", "خطأ"]
            if len(opts) != expected_len or any(not str(o).strip() for o in opts):
                errors.append(f"صف {idx}: الاختيارات يجب أن تحتوي {expected_len} عناصر غير فارغة مفصولة بـ |")
                continue
            opts = [str(o).strip() for o in opts]
            if len({option_key(o) for o in opts}) != len(opts):
                errors.append(f"صف {idx}: توجد خيارات مكررة في الاختيارات")
                continue
            allowed_tf = [["صواب", "خطأ"]] + ([["True", "False"]] if is_english_subject(subject_map[sid]) else [])
            if qtype == "صواب وخطأ" and opts not in allowed_tf:
                errors.append(f"صف {idx}: اختيارات «صواب وخطأ» يجب أن تكون حرفياً: " + " أو ".join("|".join(a) for a in allowed_tf))
                continue

            raw_ans = get_val(row, "فهرس_الصحيح", "answer", "correct")
            ans_idx = None
            if raw_ans != "":
                try:
                    f_ans = float(to_ascii_digits(raw_ans))
                    ans_idx = int(f_ans) if f_ans.is_integer() else None
                except ValueError:
                    ans_idx = find_option(opts, raw_ans)
            elif model_ans:
                ans_idx = find_option(opts, model_ans)
            if not isinstance(ans_idx, int) or isinstance(ans_idx, bool) or not (0 <= ans_idx < len(opts)):
                errors.append(f"صف {idx}: فهرس_الصحيح غير صالح ({raw_ans}) لعدد خيارات {len(opts)}")
                continue

            if model_ans:
                if norm_ar_core(model_ans) != norm_ar_core(opts[ans_idx]):
                    errors.append(f"صف {idx}: الإجابة_النموذجية لا تطابق الاختيارات[{ans_idx}] ({model_ans} != {opts[ans_idx]})")
                    continue
            model_ans = opts[ans_idx]
        if not rationale:
            warnings.append(f"صف {idx}: سبب_الإجابة فارغ — سيُستخدم نص الإجابة النموذجية تلقائياً")
        if not get_val(row, "المصدر", "source", "المرجع"):
            warnings.append(f"صف {idx}: المصدر فارغ — سيُستخدم المصدر الافتراضي 2026/2027")
        obj = {
            "المادة_id": sid,
            "الدرس_id": lid,
            "نص_السؤال": qtext,
            "نوع_السؤال": qtype,
            "الاختيارات": opts,
            "فهرس_الصحيح": ans_idx,
            "مستوى_بلوم": bloom,
            "الصعوبة": diff,
            "الدرجة": marks,
            "الإجابة_النموذجية": model_ans,
            "سبب_الإجابة": rationale or model_ans,
            "المصدر": source,
        }
        if qid:
            obj["id"] = qid

        batch.append(obj)
        seen_local.add(dkey)

    print(f"=== فحص ملف Excel ({src.name}) ===")
    print(f"• إجمالي الصفوف المقروءة: {len(rows)} | جاهز: {len(batch)} | مكرر (تم تخطيه): {len(skipped)} | أخطاء: {len(errors)}")
    for w in warnings[:10]:
        print("  [WARN]", w)
    for s in skipped[:10]:
        print("  [SKIP]", s)
    for e in errors[:15]:
        print("  [ERR] ", e)
    if errors:
        raise SystemExit("أُوقفت العملية لتصحيح الأخطاء أعلاه (لم يُعدَّل أي ملف).")
    if not batch or dry_run:
        return

    ADDITIONS_DIR.mkdir(parents=True, exist_ok=True)
    ts = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    out_json = ADDITIONS_DIR / f"excel_batch_{ts}.json"
    out_json.write_text(json.dumps(batch, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"OK | تم تحويل الملف إلى دفعة JSON: {out_json}")

    if apply_now and ADD_SCRIPT.is_file():
        print("• جارٍ الدمج الآمن عبر scripts/add-questions.py ...")
        res = subprocess.run([sys.executable, str(ADD_SCRIPT), str(out_json)])
        if res.returncode != 0:
            raise SystemExit(f"توقّف scripts/add-questions.py برمز {res.returncode}")
    elif ADD_SCRIPT.is_file():
        print(f"للمعاينة ثم الدمج:\n  python3 scripts/add-questions.py {out_json} --dry-run\n  python3 scripts/add-questions.py {out_json}")
    else:
        print(f"ملاحظة: ملف {ADD_SCRIPT} غير موجود؛ حُفظت الدفعة الجاهزة في {out_json}")

if __name__ == "__main__":
    main()
