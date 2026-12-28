/**
 * 75 Soft — End-of-Day Google Sheets Sync Receiver (Apps Script Web App)
 *
 * Setup (takes ~2 minutes):
 * 1. Create a new Google Sheet.
 * 2. Open Extensions -> Apps Script, replace Code.gs with this file.
 * 3. (Optional) Set SHARED_SECRET below to match the secret in 75 Soft Settings.
 * 4. Click Deploy -> New deployment -> Web app:
 *      - Execute as: Me
 *      - Who has access: Anyone
 * 5. Copy the Web App URL (https://script.google.com/macros/s/.../exec)
 *    and paste it into 75 Soft -> Settings -> Google Sheets Sync.
 */

var SHEET_NAME = "75 Soft Log";
var SHARED_SECRET = ""; // Optional: match the secret saved in Settings

var HEADERS = [
  "Date",
  "Day",
  "Week",
  "Member ID",
  "Name",
  "Workout",
  "Workout Type",
  "No Alcohol",
  "Pages Read",
  "Book",
  "Water (L)",
  "Mindful Eating",
  "Cheat Meal",
  "Week Cheats",
  "Day Complete",
  "Note",
  "Synced At"
];

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function getOrCreateSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    var headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
    headerRange.setFontWeight("bold");
    headerRange.setBackground("#eef2f7");
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function yesNo(val) {
  return val ? "Yes" : "No";
}

function doPost(e) {
  try {
    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : "{}";
    var payload = JSON.parse(raw);

    if (SHARED_SECRET && payload.secret !== SHARED_SECRET) {
      return jsonResponse({ ok: false, error: "Invalid shared secret" });
    }

    var rows = Array.isArray(payload.rows) ? payload.rows : [];
    if (rows.length === 0) {
      return jsonResponse({ ok: true, updated: 0, inserted: 0 });
    }

    var sheet = getOrCreateSheet();
    var lastRow = sheet.getLastRow();
    var indexByKey = {};

    if (lastRow > 1) {
      // Columns: B = Day (index 1), D = Member ID (index 3)
      var existing = sheet.getRange(2, 1, lastRow - 1, 4).getValues();
      for (var i = 0; i < existing.length; i++) {
        var key = String(existing[i][1]) + ":" + String(existing[i][3]);
        indexByKey[key] = i + 2;
      }
    }

    var updated = 0;
    var inserted = 0;

    for (var j = 0; j < rows.length; j++) {
      var r = rows[j];
      var rowValues = [
        r.date || "",
        Number(r.day) || 0,
        Number(r.week) || 0,
        String(r.memberId || ""),
        String(r.memberName || ""),
        yesNo(r.workout),
        String(r.workoutType || ""),
        yesNo(r.noAlcohol),
        Number(r.pagesRead) || 0,
        String(r.currentBook || ""),
        Number(r.waterLiters) || 0,
        yesNo(r.mindfulEating),
        yesNo(r.cheatMealUsed),
        Number(r.weeklyCheatsUsed) || 0,
        yesNo(r.dayComplete),
        String(r.note || ""),
        r.syncedAt || new Date().toISOString()
      ];

      var rowKey = String(rowValues[1]) + ":" + String(rowValues[3]);
      if (indexByKey[rowKey]) {
        sheet.getRange(indexByKey[rowKey], 1, 1, HEADERS.length).setValues([rowValues]);
        updated++;
      } else {
        sheet.appendRow(rowValues);
        indexByKey[rowKey] = sheet.getLastRow();
        inserted++;
      }
    }

    return jsonResponse({ ok: true, updated: updated, inserted: inserted });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function doGet() {
  return jsonResponse({ ok: true, service: "75 Soft Google Sheets Sync" });
}
