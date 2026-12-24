/* Music City Glove Works: saves appointment requests into this Google Sheet. */
const SHEET = 'Orders';
const STATUSES = ['Requested', 'Scheduled', 'Glove dropped off', 'In progress', 'Ready', 'Picked up', 'Cancelled'];
/* [column header, form field]. A null field is for Nate to fill in. */
const COLUMNS = [
  ['Submitted', null], ['Status', null], ['Name', 'name'], ['Phone', 'phone'], ['Sport', 'sport'],
  ['Position', 'position'], ['Glove', 'glove'], ['Services', 'services'], ['Pocket', 'pocket'],
  ['Hinge', 'hinge'], ['Shape', 'shape'], ['Good times', 'when'], ['Customer notes', 'notes'],
  ['Appointment', null], ['Price', null], ['Paid?', null], ["Nate's notes", null]
];

/* Run this once from the editor. Safe to run again. */
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(SHEET) || ss.insertSheet(SHEET);
  sh.getRange(1, 1, 1, COLUMNS.length).setValues([COLUMNS.map(c => c[0])])
    .setFontWeight('bold').setBackground('#011a30').setFontColor('#faebc8');
  sh.setFrozenRows(1);
  sh.setFrozenColumns(3);
  const rule = SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).build();
  sh.getRange(2, 2, sh.getMaxRows() - 1, 1).setDataValidation(rule);
}

/* Stops typed text from being run as a spreadsheet formula. */
function clean(value) {
  const s = String(value || '').trim().slice(0, 1000);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function reply(ok) {
  return ContentService.createTextOutput(JSON.stringify({ ok: ok }))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  const p = (e && e.parameter) || {};
  if (p.website) return reply(true); // hidden field that only spam bots fill in
  if (!clean(p.name) || !clean(p.phone) || !clean(p.services)) return reply(false);

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET);
    if (!sh) return reply(false);
    sh.appendRow(COLUMNS.map(([header, field]) =>
      header === 'Submitted' ? new Date() : header === 'Status' ? STATUSES[0] : field ? clean(p[field]) : ''));
  } finally {
    lock.releaseLock();
  }

  try { // the row is already saved, so a failed email must not fail the request
    MailApp.sendEmail(Session.getEffectiveUser().getEmail(), 'New glove request',
      COLUMNS.filter(c => c[1] && p[c[1]]).map(c => c[0] + ': ' + p[c[1]]).join('\n') +
      '\n\n' + SpreadsheetApp.getActiveSpreadsheet().getUrl());
  } catch (err) {
    console.error(err);
  }
  return reply(true);
}
