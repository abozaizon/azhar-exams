# -*- coding: utf-8 -*-
import json, glob, os
REV = {'QST-M2-QUR-087':'LES-M2-QUR-03','QST-M2-QUR-088':'LES-M2-QUR-03',
'QST-M3-QUR-088':'LES-M3-QUR-03','QST-M3-QUR-089':'LES-M3-QUR-03',
'QST-M3-QUR-090':'LES-M3-QUR-03','QST-M3-QUR-091':'LES-M3-QUR-03',
'QST-P2-QUR-017':'LES-P2-QUR-03','QST-P2-QUR-069':'LES-P2-QUR-03',
'QST-S2A-QUR-077':'LES-S2A-QUR-03','QST-S2A-QUR-078':'LES-S2A-QUR-03',
'QST-S2A-QUR-083':'LES-S2A-QUR-03'}
ARCH = set('''QST-M2-QUR-076 QST-M3-QUR-076 QST-M3-QUR-079 QST-M3-QUR-080 QST-P2-QUR-096
QST-S1-QUR-079 QST-S1-QUR-080 QST-S1-QUR-081 QST-S2A-QUR-074 QST-S2A-QUR-084
QST-S2A-QUR-085 QST-S2A-QUR-086 QST-S2A-QUR-087 QST-S2A-QUR-089 QST-S2A-QUR-090
QST-S2A-QUR-092 QST-S2A-QUR-093 QST-S2A-QUR-094 QST-S2A-QUR-095 QST-S2A-QUR-096'''.split())
archived = {}; moved = set()
def transform(o):
    if isinstance(o, list):
        out = []
        for v in o:
            if isinstance(v, dict) and v.get('id') in ARCH:
                archived[v['id']] = v; continue
            if isinstance(v, str) and v in ARCH:
                continue
            out.append(transform(v))
        return out
    if isinstance(o, dict):
        d = o
        if d.get('id') in REV:
            d = dict(d)
            if 'lesson_id' in d: d['lesson_id'] = REV[d['id']]
            if 'lessonId' in d: d['lessonId'] = REV[d['id']]
            moved.add(d['id'])
        return {k: transform(v) for k, v in d.items()}
    return o
for f in sorted(glob.glob('database/**/*.json', recursive=True)) + sorted(glob.glob('assets/*.js')):
    s = open(f, encoding='utf-8').read()
    js = f.endswith('.js')
    body = s[s.find('{'):s.rfind('}')+1] if js else s
    try:
        data = json.loads(body)
    except Exception:
        continue
    new = transform(data)
    out = json.dumps(new, ensure_ascii=False, separators=(',', ':'))
    if js:
        out = s[:s.find('{')] + out + s[s.rfind('}')+1:]
    open(f, 'w', encoding='utf-8').write(out)
os.makedirs('database/archive/term2-2027', exist_ok=True)
json.dump(list(archived.values()), open('database/archive/term2-2027/archived_questions.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
def walk(o):
    if isinstance(o, dict):
        if str(o.get('id','')).startswith('QST-'): yield o
        for v in o.values(): yield from walk(v)
    elif isinstance(o, list):
        for v in o: yield from walk(v)
total = len(list(walk(json.load(open('database/azhar_relational_db.json', encoding='utf-8')))))
print('نقل إلى المراجعة:', len(moved), '| أرشفة:', len(archived))
print('لم تُوجد (يجب قائمة فارغة):', sorted((set(REV) | ARCH) - set(archived) - moved))
print('تم. عدد الأسئلة الآن:', total)
