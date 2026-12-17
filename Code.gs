/**
 * Google Apps Script — Backend محصّن لجدول «مقترحات بوابة الأزهر» (Sheet1)
 * الأعمدة: A التاريخ | B المرحلة الدراسية | C نص المقترح | D الحالة | F عنوان العداد | G إجمالي الزيارات
 */
const SHEET_NAME = "Sheet1";
const VISIT_CELL = "G1";
const MAX_TEXT_LEN = 500;
const MAX_GRADE_LEN = 80;
const GLOBAL_MAX_POSTS_PER_MIN = 20;
const DUP_WINDOW_SECONDS = 300;
const ALLOWED_STATUS_ON_CREATE = "قيد المراجعة";

const ALLOWED_GRADES = [
  "الابتدائية", "الأول الإعدادي", "الثاني الإعدادي", "الثالث الإعدادي",
  "المرحلة الثانوية", "الأول الثانوي", "الثاني الثانوي علمي", "الثاني الثانوي أدبي",
  "الثالث الثانوي علمي", "الثالث الثانوي أدبي", "اللغات والمستوى الرفيع"
];

function jsonOut(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function getTargetSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName(SHEET_NAME) || ss.getSheets()[0];
}

function parseArabicDigitsToNumber(val) {
  const s = String(val == null ? "" : val)
    .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d))
    .replace(/[^\d]/g, "");
  return s ? Number(s) : null;
}

function sanitizeCellText(str, maxLen) {
  let clean = String(str == null ? "" : str)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, " ")
    .trim()
    .slice(0, maxLen);
  if (/^[=+\-@\t\r]/.test(clean)) clean = "'" + clean;
  return clean;
}

function getNextSuggestionRow(sheet) {
  const maxRows = sheet.getLastRow();
  if (maxRows < 2) return 2;
  const colsAD = sheet.getRange(2, 1, maxRows - 1, 4).getValues();
  for (let i = colsAD.length - 1; i >= 0; i--) {
    if (colsAD[i].some((c) => String(c || "").trim() !== "")) return i + 3;
  }
  return 2;
}

function doGet(e) {
  const action = String((e && e.parameter && e.parameter.action) || "getAll").trim();
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return jsonOut({ ok: false, error: "busy" });

  try {
    const sheet = getTargetSheet();
    let visits = parseArabicDigitsToNumber(sheet.getRange(VISIT_CELL).getValue());
    if (visits === null) return jsonOut({ ok: false, error: "visit_cell_invalid" });

    if (action === "visit") {
      visits += 1;
      sheet.getRange(VISIT_CELL).setValue(visits);
      SpreadsheetApp.flush();
    }

    const lastRow = sheet.getLastRow();
    const suggestions = [];
    if (lastRow >= 2) {
      const rows = sheet.getRange(2, 1, lastRow - 1, 4).getValues();
      rows.forEach((r) => {
        const status = String(r[3] || "").trim();
        if (r[2] && status === "معتمد") {
          suggestions.push({
            "التاريخ": r[0] instanceof Date
              ? Utilities.formatDate(r[0], "Africa/Cairo", "yyyy-MM-dd")
              : String(r[0] || ""),
            "المرحلة الدراسية": String(r[1] || ""),
            "نص المقترح": String(r[2] || ""),
            "الحالة": status
          });
        }
      });
    }
    return jsonOut({ ok: true, visitors: visits, suggestions: suggestions });
  } finally {
    lock.releaseLock();
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return jsonOut({ ok: false, error: "busy" });

  try {
    const rawBody = (e && e.postData && e.postData.contents) ? String(e.postData.contents) : "";
    if (!rawBody || rawBody.length > 4096) return jsonOut({ ok: false, error: "invalid_payload_size" });

    let body;
    try { body = JSON.parse(rawBody); } catch (err) { return jsonOut({ ok: false, error: "invalid_json" }); }
    if (String(body.action || "addSuggestion") !== "addSuggestion") {
      return jsonOut({ ok: false, error: "unsupported_action" });
    }

    const rawGrade = String(body["المرحلة الدراسية"] || body.grade || "").trim();
    const grade = ALLOWED_GRADES.indexOf(rawGrade) !== -1
      ? rawGrade
      : sanitizeCellText(rawGrade || "غير محدد", MAX_GRADE_LEN);

    const text = sanitizeCellText(body["نص المقترح"] || body.text || "", MAX_TEXT_LEN);
    if (text.replace(/^'/, "").length < 5) return jsonOut({ ok: false, error: "text_too_short" });

    const cache = CacheService.getScriptCache();
    const minuteBucket = "rate_min_" + Math.floor(Date.now() / 60000);
    const currentCount = Number(cache.get(minuteBucket) || "0");
    if (currentCount >= GLOBAL_MAX_POSTS_PER_MIN) return jsonOut({ ok: false, error: "rate_limited" });

    const digestBytes = Utilities.computeDigest(
      Utilities.DigestAlgorithm.SHA_256,
      (grade + "|" + text).toLowerCase(),
      Utilities.Charset.UTF_8
    );
    const hashKey = "dup_" + Utilities.base64EncodeWebSafe(digestBytes).slice(0, 32);
    if (cache.get(hashKey)) return jsonOut({ ok: false, error: "duplicate_submission" });

    const serverDate = Utilities.formatDate(new Date(), "Africa/Cairo", "yyyy-MM-dd");
    const sheet = getTargetSheet();
    const targetRow = getNextSuggestionRow(sheet);
    sheet.getRange(targetRow, 1, 1, 4).setValues([[serverDate, grade, text, ALLOWED_STATUS_ON_CREATE]]);
    SpreadsheetApp.flush();

    cache.put(minuteBucket, String(currentCount + 1), 70);
    cache.put(hashKey, "1", DUP_WINDOW_SECONDS);

    return jsonOut({ ok: true, status: ALLOWED_STATUS_ON_CREATE, date: serverDate });
  } finally {
    lock.releaseLock();
  }
}
