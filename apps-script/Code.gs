/**
 * Monafasa waitlist -> Google Sheet
 *
 * SETUP (about 5 minutes, one time):
 *  1. Create a Google Sheet (name it e.g. "Monafasa Waitlist").
 *  2. In the sheet: Extensions -> Apps Script. Delete the sample code and paste this whole file. Save.
 *  3. Pick the function "setup" in the toolbar and press Run. Accept the permission prompt.
 *     (This creates the "Waitlist" tab with its headers.)
 *  4. Deploy -> New deployment -> type "Web app":
 *        Execute as:      Me
 *        Who has access:  Anyone
 *     Press Deploy and copy the "Web app URL" (it ends in /exec).
 *  5. Paste that URL into WAITLIST_ENDPOINT in js/script.js.
 *  6. Changed this file later? Deploy -> Manage deployments -> edit -> Version: New version -> Deploy.
 *     (The URL stays the same.)
 *
 * Opening the /exec URL in a browser should show {"ok":true,"service":"monafasa-waitlist"}.
 *
 * Each row: Timestamp | Type (email / whatsapp) | Contact | Language (ar / en).
 * Duplicates (same email or number) are not added twice.
 */

// Leave empty when this script was created from inside the sheet (Extensions -> Apps Script).
// Only fill it (the long id in the sheet's URL) if the script lives on its own.
var SPREADSHEET_ID = '';

var SHEET_NAME = 'Waitlist';
var HEADERS = ['Timestamp', 'Type', 'Contact', 'Language'];
var CONTACT_COLUMN = 3; // column C

// Same rules as js/script.js (the server never trusts the browser)
var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
var PHONE_RE = /^\+?\d{8,15}$/;

function setup() {
  getSheet_();
}

// Health check: open the web app URL in a browser
function doGet() {
  return json_({ ok: true, service: 'monafasa-waitlist' });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  var locked = false;
  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var contact = parseContact_(body.contact);
    if (!contact) return json_({ ok: false, error: 'invalid_contact' });
    var lang = body.lang === 'en' ? 'en' : 'ar';

    // One signup at a time, so two quick submissions can't both slip past the duplicate check
    lock.waitLock(10000);
    locked = true;

    var sheet = getSheet_();
    var lastRow = sheet.getLastRow();
    if (lastRow > 1) {
      var existing = sheet.getRange(2, CONTACT_COLUMN, lastRow - 1, 1).getValues();
      for (var i = 0; i < existing.length; i++) {
        if (String(existing[i][0]).toLowerCase() === contact.value) {
          return json_({ ok: true, duplicate: true });
        }
      }
    }

    sheet.appendRow([new Date(), contact.type, contact.value, lang]);
    return json_({ ok: true });
  } catch (err) {
    console.error(err); // visible under "Executions" in the Apps Script editor
    return json_({ ok: false, error: 'server_error' });
  } finally {
    if (locked) lock.releaseLock();
  }
}

// -> { type: 'email' | 'whatsapp', value } or null
function parseContact_(raw) {
  if (typeof raw !== 'string' || raw.length > 254) return null;
  var v = raw.trim();
  if (EMAIL_RE.test(v)) return { type: 'email', value: v.toLowerCase() };
  var phone = v.replace(/[\s\-().]/g, '');
  if (PHONE_RE.test(phone)) return { type: 'whatsapp', value: phone };
  return null;
}

function getSheet_() {
  var ss = SPREADSHEET_ID ? SpreadsheetApp.openById(SPREADSHEET_ID) : SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
    sheet.setFrozenRows(1);
    // Contact column = plain text, so "+2010..." keeps its "+" and nothing typed in is ever treated as a formula
    sheet.getRange(1, CONTACT_COLUMN, sheet.getMaxRows(), 1).setNumberFormat('@');
    sheet.getRange(2, 1, sheet.getMaxRows() - 1, 1).setNumberFormat('yyyy-mm-dd hh:mm:ss');
    sheet.setColumnWidth(1, 160);
    sheet.setColumnWidth(CONTACT_COLUMN, 260);
  }
  return sheet;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
