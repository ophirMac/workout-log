/**
 * מקבל אימון מהאפליקציה וממלא אותו בטבלה: משקל, חזרות בכל סט והערות מתאמן.
 * להדבקה בטבלה עצמה: Extensions ← Apps Script.
 * פריסה: Deploy ← New deployment ← Web app, Execute as: Me, Who has access: Anyone.
 */
function doGet() {
  return out({ ok: true, name: SpreadsheetApp.getActiveSpreadsheet().getName(), found: findRows().length });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    var body = JSON.parse(e.postData.contents);
    var rows = findRows(), updated = [], missing = [];
    (body.exercises || []).slice(0, 30).forEach(function (x) {
      var r = rows.filter(function (r) { return r.name === clean(x.name); })[0];
      if (!r) { missing.push(x.name); return; }
      if (r.kg) r.sheet.getRange(r.row, r.kg).setValue(safe(x.kg));
      r.sets.forEach(function (col, i) {
        if (col && i < (x.sets || []).length) r.sheet.getRange(r.row, col).setValue(safe((x.sets || [])[i]));
      });
      if (r.note) r.sheet.getRange(r.row, r.note).setValue(safe(x.note));
      updated.push(x.name);
    });
    SpreadsheetApp.flush();
    return out({ ok: true, updated: updated, missing: missing });
  } catch (err) {
    return out({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

/** מאתר כל שורת תרגיל לפי הכותרות שמעליה, כך שהזזת עמודות או שורות לא שוברת כלום. */
function findRows() {
  var res = [];
  SpreadsheetApp.getActiveSpreadsheet().getSheets().forEach(function (sheet) {
    var v = sheet.getDataRange().getDisplayValues(), h = null;
    v.forEach(function (line, i) {
      var c = line.map(clean), ex = c.indexOf('תרגיל'), kg = c.indexOf('משקל');
      if (ex > -1 && kg > -1) {
        h = { ex: ex, kg: kg + 1, note: c.indexOf('הערות מתאמן') + 1, sets: [1, 2, 3].map(function (n) {
          return c.findIndex(function (t) { return t.indexOf('בוצע') > -1 && t.slice(-1) === String(n); }) + 1;
        }) };
        return;
      }
      if (h && c[h.ex]) res.push({ sheet: sheet, row: i + 1, name: c[h.ex], kg: h.kg, note: h.note, sets: h.sets });
    });
  });
  return res;
}

function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }

/** מספרים נכנסים כמספר, וטקסט שנראה כמו נוסחה נשאר טקסט. */
function safe(v) {
  if (v == null || v === '') return '';
  if (/^\d+(\.\d+)?$/.test(String(v))) return Number(v);
  v = String(v).slice(0, 1000);
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}

function out(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
