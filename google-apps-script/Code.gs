const SHEET_NAME = "Sheet1";

function doGet(e) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_NAME) || ss.getSheets()[0];
  const action = (e && e.parameter && e.parameter.action) || "getAll";

  let visits = Number(String(sheet.getRange("G1").getValue()).replace(/[^\d]/g, "")) || 14820;
  if (action === "visit") {
    visits += 1;
    sheet.getRange("G1").setValue(visits);
  }

  const lastRow = sheet.getLastRow();
  const suggestions = [];
  if (lastRow >= 2) {
    const rows = sheet.getRange(2, 1, lastRow - 1, 4).getValues();
    rows.forEach((r) => {
      if (r[2]) {
        suggestions.push({
          "التاريخ": r[0] instanceof Date ? Utilities.formatDate(r[0], "Africa/Cairo", "yyyy-MM-dd") : String(r[0] || ""),
          "المرحلة الدراسية": String(r[1] || ""),
          "نص المقترح": String(r[2] || ""),
          "الحالة": String(r[3] || "قيد المراجعة")
        });
      }
    });
  }

  return ContentService
    .createTextOutput(JSON.stringify({ ok: true, visitors: visits, suggestions: suggestions }))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_NAME) || ss.getSheets()[0];

  let body = {};
  try {
    body = JSON.parse((e && e.postData && e.postData.contents) || "{}");
  } catch (err) {
    body = (e && e.parameter) || {};
  }

  const dateVal = body["التاريخ"] || body.date || Utilities.formatDate(new Date(), "Africa/Cairo", "yyyy-MM-dd");
  const gradeVal = String(body["المرحلة الدراسية"] || body.grade || "غير محدد").trim();
  const textVal = String(body["نص المقترح"] || body.text || "").trim();
  const statusVal = String(body["الحالة"] || body.status || "قيد المراجعة").trim();

  if (!textVal) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: "نص المقترح فارغ" }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  const colCValues = sheet.getRange("C:C").getValues();
  let targetRow = 2;
  for (let i = colCValues.length - 1; i >= 1; i--) {
    if (String(colCValues[i][0]).trim() !== "") {
      targetRow = i + 2;
      break;
    }
  }

  sheet.getRange(targetRow, 1, 1, 4).setValues([[dateVal, gradeVal, textVal, statusVal]]);

  return ContentService
    .createTextOutput(JSON.stringify({ ok: true, row: targetRow }))
    .setMimeType(ContentService.MimeType.JSON);
}
