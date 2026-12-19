#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
fix_google_search.py
إصلاح ظهور بوابة امتحانات الأزهر في نتائج بحث Google.

ما الذي يصلحه:
  1. صفحات التحويل القديمة (exam, games-and-mistakes, languages-track, preparatory,
     second-secondary-literary, second-secondary-science) كانت قابلة للفهرسة بعنوان
     «جاري التحويل...» وكانت مدرجة في خريطة الموقع.
     -> تصبح noindex، ويشير canonical إلى الصفحة الهدف، وتُحذف من sitemap.
  2. صفحات لا يجب أن تظهر في البحث (404، الشهادة، صفحة تشغيل الاختبار) -> noindex.
  3. وصف الميتا: صفحات كثيرة تحمل وصفاً عاماً مكرراً «نماذج امتحانات ومراجعات الأزهر الشريف - <اسم الصفحة>»
     -> وصف حقيقي ومختلف لكل صفحة.
  4. روابط الصور في og:image و twitter:image كانت نسبية -> تصبح مطلقة (معاينة الروابط تعمل).
  5. صفحة privacy بلا og:image -> تُضاف.
  6. sitemap.xml يُعاد بناؤه بالصفحات القابلة للفهرسة فقط.
  7. حذف SearchAction من JSON-LD (أوقفت Google ميزة مربع البحث داخل نتائج الموقع).
  8. تغيير اسم كاش الـ Service Worker حتى يصل المحتوى المُحدّث للزوار.
  9. README.md: تصحيح مسار بيانات الصفوف الابتدائية (كان يذكر ملفات assets/bank غير موجودة).
  10. .gitignore: حذف الأسطر المكررة.

الاستخدام من جذر المستودع:
  python3 fix_google_search.py            # معاينة فقط، لا يكتب أي ملف
  python3 fix_google_search.py --apply    # يكتب التغييرات بعد نسخة احتياطية خارج المستودع، ثم يفحص النتيجة
  python3 fix_google_search.py --check    # يفحص الحالة الحالية فقط

السكربت idempotent: تشغيله مرتين لا يغيّر شيئاً في المرة الثانية.
"""

import datetime
import glob
import json
import os
import re
import shutil
import sys
import xml.etree.ElementTree as ET
from urllib.parse import quote

ROOT = os.path.dirname(os.path.abspath(__file__))
SITE = "https://abozaizon.github.io/azhar-exams/"
TODAY = "2026-12-19"
CACHE_NAME_NEW = "azhar-exams-seo-fix-20261219"
OG_DEFAULT_PATH = "assets/og-banner-v2.png"
VERIFICATION_FILE = "googlee4bbc8d8f67ec611.html"  # ملف التحقق من Search Console: لا يُمس ولا يدخل sitemap

APPLY = "--apply" in sys.argv
CHECK_ONLY = "--check" in sys.argv

# ---------------------------------------------------------------------------
# تصنيف الصفحات
# ---------------------------------------------------------------------------
STUB_PAGES = [
    "exam.html",
    "games-and-mistakes.html",
    "languages-track.html",
    "preparatory.html",
    "second-secondary-literary.html",
    "second-secondary-science.html",
]

NOINDEX_PAGES = {
    "404.html": "الصفحة المطلوبة غير موجودة في بوابة امتحانات الأزهر الشريف.",
    "certificate.html": "إنشاء شهادة اجتياز الاختبار الإلكتروني في بوابة امتحانات الأزهر الشريف.",
    "exams/runner.html": "تشغيل الاختبار التفاعلي في بوابة امتحانات الأزهر الشريف.",
}

# الصفحات القابلة للفهرسة (بالترتيب، وهي نفسها ما يدخل sitemap).
# None = يحتفظ بوصفه الحالي لأنه صحيح.
INDEXABLE_DESCRIPTIONS = {
    "index.html": None,
    "exams.html": "بنك الاختبارات التفاعلية للمعاهد الأزهرية 2026/2027: اختر الصف والمادة، وأجب مع تصحيح فوري وتعليل لكل إجابة.",
    "game.html": "العب وافهم: ألعاب تعليمية تفاعلية تساعد على فهم مواد المعاهد الأزهرية 2026/2027.",
    "mistakes.html": "الأخطاء الشائعة في امتحانات المعاهد الأزهرية 2026/2027 وطريقة تجنبها، مع أمثلة مشروحة.",
    "resources.html": "الخرائط الذهنية والمختبرات الافتراضية ومقترحات الطلاب في بوابة امتحانات الأزهر الشريف 2027.",
    "review.html": "المراجعة الشاملة والتعليلات لمواد المعاهد الأزهرية 2026/2027، مع شرح الإجابة الصحيحة في كل سؤال.",
    "schedule.html": "خطة الدراسة وجداول الامتحانات الأزهرية 2026/2027 لجميع المراحل.",
    "prep3-social-2027.html": "الدراسات الاجتماعية الموحدة للشهادة الإعدادية الأزهرية 2027: نماذج اختبارات تفاعلية مع التعليل.",
    "privacy.html": "سياسة الخصوصية لبوابة امتحانات الأزهر الشريف التفاعلية: البيانات التي نجمعها وكيف نستخدمها.",
}
INDEXABLE_FILES = list(INDEXABLE_DESCRIPTIONS.keys())

STUB_DESCRIPTION = "صفحة تحويل تلقائي إلى قسم محدَّث في بوابة امتحانات الأزهر الشريف."
STUB_TITLE = "تحويل تلقائي — بوابة امتحانات الأزهر الشريف"
PLACEHOLDER_RE = re.compile(r"نماذج امتحانات ومراجعات الأزهر الشريف - ")

# أنماط الوسوم
DESC_RE = r'<meta\s+name="description"\s+content="[^"]*"\s*/?>'
CANON_RE = r'<link\s+rel="canonical"\s+href="[^"]*"\s*/?>'
ROBOTS_RE = r'<meta\s+name="robots"\s+content="[^"]*"\s*/?>'
OGURL_RE = r'<meta\s+property="og:url"\s+content="[^"]*"\s*/?>'
OGIMG_RE = r'<meta\s+property="og:image"\s+content="[^"]*"\s*/?>'
TITLE_RE = r"<title>[^<]*</title>"
RELIMG_RE = re.compile(r'(<meta\s+(?:property|name)="(?:og|twitter):image"\s+content=")(?:\.\.?/)?assets/([^"]+)"')
JSONLD_RE = re.compile(r'(<script type="application/ld\+json">)(.*?)(</script>)', re.S)
SW_CACHE_RE = re.compile(r'const CACHE_NAME = "[^"]*";')

README_BANK_OLD = "   - ملفات بنوك مستقلة: `assets/bank/prim1.js` إلى `assets/bank/prim6.js` مع مراعاة إلغاء كتب «اكتشف» للصفوف 1–3 ابتدائي في خطة 2026/2027."
README_BANK_NEW = "   - بيانات الصفوف في `database/grades/prim1.json` إلى `database/grades/prim6.json`، وتُحمَّل عند الطلب عبر `assets/lazy-db-loader.js`، مع مراعاة إلغاء كتب «اكتشف» للصفوف 1–3 ابتدائي في خطة 2026/2027."


def page_url(rel):
    return SITE if rel == "index.html" else SITE + rel


def read(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8", newline="") as f:
        return f.read()


def upsert(html, pattern, tag):
    """يستبدل أول وسم يطابق النمط، أو يضيفه قبل </head> إن لم يوجد. يعيد (html, تغيّر؟)."""
    m = re.search(pattern, html, re.I)
    if m:
        if m.group(0) == tag:
            return html, False
        return html[: m.start()] + tag + html[m.end():], True
    if "</head>" not in html:
        raise SystemExit("لا يوجد </head> في أحد الملفات، أوقف السكربت دون كتابة أي شيء.")
    return html.replace("</head>", tag + "\n</head>", 1), True


def set_tag(html, labels, pattern, tag, label):
    html, changed = upsert(html, pattern, tag)
    if changed:
        labels.append(label)
    return html


def transform(rel, html, labels):
    if rel in STUB_PAGES:
        m = re.search(r'window\.location\.replace\("([^"]+)"\)', html)
        if not m:
            raise SystemExit(f"لم أجد هدف التحويل في {rel}")
        target = m.group(1)
        path, _, query = target.lstrip("./").partition("?")
        canon = SITE + path + ("?" + quote(query, safe="=&") if query else "")

        html, c = upsert(html, TITLE_RE, f"<title>{STUB_TITLE}</title>")
        if c:
            labels.append("عنوان صفحة التحويل")
        html = set_tag(html, labels, DESC_RE, f'<meta name="description" content="{STUB_DESCRIPTION}" />', "وصف صفحة التحويل")
        html = set_tag(html, labels, ROBOTS_RE, '<meta name="robots" content="noindex, follow" />', "noindex على صفحة التحويل")
        html = set_tag(html, labels, CANON_RE, f'<link rel="canonical" href="{canon}" />', "canonical يشير إلى الهدف")
        html = set_tag(html, labels, OGURL_RE, f'<meta property="og:url" content="{canon}" />', "og:url لصفحة التحويل")

    elif rel in NOINDEX_PAGES:
        html = set_tag(html, labels, DESC_RE, f'<meta name="description" content="{NOINDEX_PAGES[rel]}" />', "وصف الصفحة غير المفهرسة")
        html = set_tag(html, labels, ROBOTS_RE, '<meta name="robots" content="noindex, follow" />', "noindex")

    elif rel in INDEXABLE_DESCRIPTIONS:
        desc = INDEXABLE_DESCRIPTIONS[rel]
        if desc:
            html = set_tag(html, labels, DESC_RE, f'<meta name="description" content="{desc}" />', "وصف حقيقي للصفحة")
        html = set_tag(html, labels, CANON_RE, f'<link rel="canonical" href="{page_url(rel)}" />', "canonical للصفحة")
        html = set_tag(html, labels, OGURL_RE, f'<meta property="og:url" content="{page_url(rel)}" />', "og:url للصفحة")
        if not re.search(OGIMG_RE, html, re.I) and not re.search(r'<meta\s+property="og:image"', html, re.I):
            html = set_tag(html, labels, r"(?!)", f'<meta property="og:image" content="{SITE}{OG_DEFAULT_PATH}" />', "إضافة og:image")

    else:
        return html  # ملف لا نعالجه

    # روابط الصور النسبية -> مطلقة
    new_html, n = RELIMG_RE.subn(lambda m: f'{m.group(1)}{SITE}assets/{m.group(2)}"', html)
    if n and new_html != html:
        labels.append("روابط الصور في og/twitter من نسبية إلى مطلقة")
    html = new_html

    # JSON-LD: حذف SearchAction
    def fix_jsonld(m):
        data = json.loads(m.group(2))
        removed = False
        nodes = data.get("@graph", [data]) if isinstance(data, dict) else data
        for node in nodes:
            pa = node.get("potentialAction") if isinstance(node, dict) else None
            if isinstance(pa, dict) and pa.get("@type") == "SearchAction":
                del node["potentialAction"]
                removed = True
        if not removed:
            return m.group(0)
        labels.append("حذف SearchAction من JSON-LD")
        return m.group(1) + "\n" + json.dumps(data, ensure_ascii=False, indent=2) + "\n" + m.group(3)

    html = JSONLD_RE.sub(fix_jsonld, html)
    return html


def all_handled_files():
    files = STUB_PAGES + list(NOINDEX_PAGES.keys()) + INDEXABLE_FILES
    return [f for f in files if os.path.exists(os.path.join(ROOT, f))]


def build_sitemap():
    lines = ['<?xml version="1.0" encoding="UTF-8"?>',
             '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for rel in INDEXABLE_FILES:
        lines.append(f"  <url><loc>{page_url(rel)}</loc><lastmod>{TODAY}</lastmod></url>")
    lines.append("</urlset>")
    return "\n".join(lines) + "\n"


def build_plan():
    plan = {}  # rel -> (new_text, labels)
    for rel in all_handled_files():
        orig = read(rel)
        labels = []
        new = transform(rel, orig, labels)
        if new != orig:
            plan[rel] = (new, labels)

    sm_orig = read("sitemap.xml")
    sm_new = build_sitemap()
    if sm_new != sm_orig:
        plan["sitemap.xml"] = (sm_new, ["إعادة بناء sitemap بالصفحات القابلة للفهرسة فقط"])

    sw_orig = read("sw.js")
    sw_new = SW_CACHE_RE.sub(f'const CACHE_NAME = "{CACHE_NAME_NEW}";', sw_orig, count=1)
    if sw_new != sw_orig:
        plan["sw.js"] = (sw_new, ["تغيير اسم الكاش ليصل المحتوى المُحدّث"])

    # README: مسار بيانات الصفوف الابتدائية الفعلي (الملفات الموجودة في database/grades)
    if os.path.exists(os.path.join(ROOT, "README.md")):
        rd_orig = read("README.md")
        if README_BANK_OLD in rd_orig:
            plan["README.md"] = (
                rd_orig.replace(README_BANK_OLD, README_BANK_NEW, 1),
                ["README: مسار بيانات الصفوف الابتدائية الفعلي"],
            )

    # .gitignore: حذف الأسطر المكررة (يُبقي أول ظهور لكل سطر، ويحذف الفراغات الزائدة في النهاية)
    if os.path.exists(os.path.join(ROOT, ".gitignore")):
        gi_orig = read(".gitignore")
        seen, out = set(), []
        for line in gi_orig.split("\n"):
            if line.strip():
                if line in seen:
                    continue
                seen.add(line)
            out.append(line)
        while out and out[-1] == "":
            out.pop()
        gi_new = "\n".join(out) + "\n"
        if gi_new != gi_orig:
            plan[".gitignore"] = (gi_new, ["حذف الأسطر المكررة من .gitignore"])
    return plan


def preview(plan):
    if not plan:
        print("لا توجد تغييرات مطلوبة: الملفات مُصلحة مسبقاً.")
        return
    for rel, (_, labels) in plan.items():
        print(f"\n{rel}")
        for lb in labels:
            print(f"   - {lb}")
    print(f"\nعدد الملفات التي ستتغير: {len(plan)}")


def apply_plan(plan):
    stamp = datetime.datetime.now().strftime("%Y%m%d-%H%M%S")
    backup_dir = os.path.join(os.path.dirname(ROOT), f"_backup_google_search_{stamp}")
    for rel, (new, _) in plan.items():
        src = os.path.join(ROOT, rel)
        dst = os.path.join(backup_dir, rel)
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        shutil.copy2(src, dst)
    for rel, (new, _) in plan.items():
        with open(os.path.join(ROOT, rel), "w", encoding="utf-8", newline="") as f:
            f.write(new)
    print(f"تم التطبيق على {len(plan)} ملف. النسخة الاحتياطية: {backup_dir}")


# ---------------------------------------------------------------------------
# الفحص
# ---------------------------------------------------------------------------
def verify():
    problems = []

    # 1) sitemap
    ns = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}
    locs = [e.text.strip() for e in ET.parse(os.path.join(ROOT, "sitemap.xml")).findall(".//s:loc", ns)]
    expected = [page_url(r) for r in INDEXABLE_FILES]
    if sorted(locs) != sorted(expected):
        problems.append("sitemap.xml لا يطابق قائمة الصفحات القابلة للفهرسة")
    for loc in locs:
        rel = "index.html" if loc == SITE else loc[len(SITE):]
        if not os.path.exists(os.path.join(ROOT, rel)):
            problems.append(f"sitemap يشير إلى ملف غير موجود: {loc}")
        elif rel not in INDEXABLE_DESCRIPTIONS:
            problems.append(f"sitemap يحوي صفحة لا يجب فهرستها: {loc}")

    # 2) الصفحات القابلة للفهرسة
    seen_desc = {}
    for rel in INDEXABLE_FILES:
        html = read(rel)
        descs = re.findall(r'<meta\s+name="description"\s+content="([^"]*)"', html)
        if len(descs) != 1:
            problems.append(f"{rel}: عدد أوصاف الميتا = {len(descs)}")
        else:
            if PLACEHOLDER_RE.search(descs[0]):
                problems.append(f"{rel}: ما زال الوصف العام المكرر")
            if descs[0] in seen_desc:
                problems.append(f"{rel}: وصف مكرر مع {seen_desc[descs[0]]}")
            seen_desc[descs[0]] = rel
        canon = re.findall(r'<link\s+rel="canonical"\s+href="([^"]*)"', html)
        if canon != [page_url(rel)]:
            problems.append(f"{rel}: canonical غير صحيح {canon}")
        if re.search(r'noindex', ' '.join(re.findall(ROBOTS_RE, html, re.I)), re.I):
            problems.append(f"{rel}: noindex على صفحة يجب فهرستها")
        if re.search(r"<title>جاري التحويل", html):
            problems.append(f"{rel}: عنوان «جاري التحويل»")

    # 3) صفحات التحويل وغير المفهرسة
    for rel in STUB_PAGES + list(NOINDEX_PAGES.keys()):
        html = read(rel)
        robots = re.findall(ROBOTS_RE, html, re.I)
        if not robots or "noindex" not in robots[0]:
            problems.append(f"{rel}: يجب أن يحمل noindex")
        if rel in STUB_PAGES:
            canon = re.findall(r'<link\s+rel="canonical"\s+href="([^"]*)"', html)
            if not canon or not canon[0].startswith(SITE) or canon[0] == page_url(rel):
                problems.append(f"{rel}: canonical يجب أن يشير إلى صفحة الهدف")

    # 4) README و .gitignore
    readme_path = os.path.join(ROOT, "README.md")
    if os.path.exists(readme_path) and "assets/bank/prim1.js" in read("README.md"):
        problems.append("README.md: ما زال يشير إلى assets/bank غير الموجودة")
    gi_path = os.path.join(ROOT, ".gitignore")
    if os.path.exists(gi_path):
        gi_lines = [l for l in read(".gitignore").split("\n") if l.strip()]
        if len(gi_lines) != len(set(gi_lines)):
            problems.append(".gitignore: أسطر مكررة")

    # 5) صور مطلقة + JSON-LD + الملفات كلها
    for path in sorted(glob.glob(os.path.join(ROOT, "*.html")) + glob.glob(os.path.join(ROOT, "exams", "*.html"))):
        rel = os.path.relpath(path, ROOT)
        if rel == VERIFICATION_FILE:
            continue
        html = open(path, encoding="utf-8").read()
        if re.search(r'(?:og|twitter):image"\s+content="\.\.?/', html):
            problems.append(f"{rel}: صورة og نسبية")
        for block in JSONLD_RE.findall(html):
            try:
                data = json.loads(block[1])
            except ValueError:
                problems.append(f"{rel}: JSON-LD غير صالح")
                continue
            if "SearchAction" in json.dumps(data):
                problems.append(f"{rel}: ما زال SearchAction في JSON-LD")

    if problems:
        print("\nنتيجة الفحص: يوجد مشاكل:")
        for p in problems:
            print("  ✗", p)
        return 1
    print("\nنتيجة الفحص: ✓ كل شيء سليم")
    print(f"  - {len(INDEXABLE_FILES)} صفحة قابلة للفهرسة، كل منها بوصف فريد وcanonical صحيح")
    print(f"  - {len(STUB_PAGES) + len(NOINDEX_PAGES)} صفحة مستبعدة من البحث (noindex)")
    return 0


def managed_files():
    """كل الملفات التي قد يعدّلها هذا الإصلاح (تستخدمها الطرفية للتحقق من التعديلات غير المتوقعة)."""
    return sorted(set(all_handled_files()) | {"sitemap.xml", "sw.js", "README.md", ".gitignore"})


def main():
    if "--list" in sys.argv:
        print("\n".join(managed_files()))
        return

    if CHECK_ONLY:
        sys.exit(verify())

    plan = build_plan()
    preview(plan)
    if not APPLY:
        if plan:
            print("\nهذه معاينة فقط ولم يُكتب أي ملف. للتطبيق شغّل:  python3 fix_google_search.py --apply")
        sys.exit(0)

    if plan:
        apply_plan(plan)
    rc = verify()
    sys.exit(rc)


if __name__ == "__main__":
    main()
