// Engine Lab pod kickoff picks: Google Apps Script backend, one script for every pod.
// Paste this into the Sheet's Extensions > Apps Script, then Deploy > New deployment > Web app
// (Execute as: Me, Who has access: Anyone). The web app URL goes into kickoffs/config.js.

/** @OnlyCurrentDoc Limits the script to this one Sheet when Google asks for permission. */

const SHEET_NAME = 'Picks';
const HEADERS = ['Updated', 'Pod', 'Name', 'Picks', 'Voter ID'];

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    const first = ss.getSheets()[0];
    sh = first.getLastRow() === 0 ? first.setName(SHEET_NAME) : ss.insertSheet(SHEET_NAME);
  }
  if (sh.getLastRow() === 0) {
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
  }
  return sh;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function podKey_(v) {
  return String(v || '').toLowerCase().replace(/[^a-z]/g, '').slice(0, 20);
}

// A leading = + - or @ would make the Sheet treat a name as a formula.
function cleanName_(v) {
  return String(v || '').replace(/\s+/g, ' ').trim().replace(/^[=+\-@\s]+/, '').slice(0, 60);
}

function rows_(sh) {
  const last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, 5).getValues().map((r, i) => ({
    row: i + 2,
    pod: String(r[1]),
    name: String(r[2]),
    picks: String(r[3]).split(',').map(s => s.trim()).filter(Boolean),
    id: String(r[4]),
  }));
}

function doGet(e) {
  const pod = podKey_(e && e.parameter && e.parameter.pod);
  if (!pod) return json_({ ok: false, error: 'missing pod' });
  const responses = rows_(sheet_()).filter(r => r.pod === pod).map(r => ({ name: r.name, picks: r.picks, id: r.id }));
  return json_({ ok: true, responses: responses });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const body = JSON.parse((e.postData && e.postData.contents) || '{}');
    const pod = podKey_(body.pod);
    const id = String(body.id || '').replace(/[^a-z0-9]/gi, '').slice(0, 64);
    const name = cleanName_(body.name);
    const picks = (Array.isArray(body.picks) ? body.picks : [])
      .map(p => String(p).replace(/[^a-z0-9-]/gi, '').slice(0, 30))
      .filter(Boolean)
      .slice(0, 20);
    if (!pod || !id || !name) return json_({ ok: false, error: 'missing pod, id or name' });

    const sh = sheet_();
    const mine = rows_(sh).filter(r => r.pod === pod);
    // Same browser first. Then the same full name, so a second device updates the row.
    const hit = mine.find(r => r.id === id) || mine.find(r => r.name.toLowerCase() === name.toLowerCase());
    const values = [new Date(), pod, name, picks.join(', '), id];
    if (!picks.length) {
      if (hit) sh.deleteRow(hit.row); // unticking everything removes the person
    } else if (hit) {
      sh.getRange(hit.row, 1, 1, 5).setValues([values]);
    } else {
      sh.appendRow(values);
    }
    return json_({ ok: true });
  } finally {
    lock.releaseLock();
  }
}
