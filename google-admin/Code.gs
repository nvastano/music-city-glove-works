/*
 * Music City Glove Works admin. Keep this in its OWN Apps Script project, and deploy it
 * with "Execute as: User accessing the web app". Google's sharing on the sheet and the
 * video folder then decides who can get in.
 */
const SHEET_ID = 'PASTE_SHEET_ID';
const FOLDER_ID = 'PASTE_VIDEO_FOLDER_ID';
const STATUSES = ['Requested', 'Scheduled', 'Glove dropped off', 'In progress', 'Ready', 'Picked up', 'Cancelled'];
const VIDEO_COLUMNS = { before: 'Before video', after: 'After video' };

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Admin')
    .setTitle('Glove Works Admin')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/* Refuses to run if someone deploys this as "Execute as: Me". */
function guard() {
  const visitor = Session.getActiveUser().getEmail();
  if (!visitor || visitor !== Session.getEffectiveUser().getEmail()) throw new Error('Not allowed');
}

function sheet() {
  return SpreadsheetApp.openById(SHEET_ID).getSheetByName('Orders');
}

/* Rows move when the sheet is sorted, so orders are found by time and phone, not row number. */
function orderKey(submitted, phone) {
  return (submitted instanceof Date ? submitted.getTime() : submitted) + '|' + phone;
}

function readOrders() {
  const values = sheet().getDataRange().getValues();
  const head = values.shift();
  return values.map((cells, i) => {
    const o = { row: i + 2 };
    head.forEach((h, c) => { o[h] = cells[c] instanceof Date ? cells[c].toLocaleDateString('en-US') : String(cells[c]); });
    o.key = orderKey(cells[head.indexOf('Submitted')], cells[head.indexOf('Phone')]);
    return o;
  }).filter(o => o.Name);
}

function findOrder(key) {
  const order = readOrders().find(o => o.key === key);
  if (!order) throw new Error('That order is no longer in the sheet. Reload the page.');
  return order;
}

/* Column number for a header, adding the column if the sheet doesn't have it yet. */
function column(name) {
  const sh = sheet();
  const last = sh.getLastColumn();
  const at = sh.getRange(1, 1, 1, last).getValues()[0].indexOf(name);
  if (at >= 0) return at + 1;
  if (sh.getMaxColumns() === last) sh.insertColumnAfter(last);
  sh.getRange(1, last + 1).setValue(name).setFontWeight('bold').setBackground('#011a30').setFontColor('#faebc8');
  return last + 1;
}

function listOrders() {
  guard();
  return { statuses: STATUSES, orders: readOrders().reverse() };
}

function setStatus(key, status) {
  guard();
  if (STATUSES.indexOf(status) < 0) throw new Error('Unknown status');
  sheet().getRange(findOrder(key).row, column('Status')).setValue(status);
}

/* Opens an upload slot in Drive, so the phone sends the video straight there (large files are fine). */
function startUpload(key, kind, file, origin) {
  guard();
  if (!VIDEO_COLUMNS[kind] || !/^video\//.test(file.type)) throw new Error('Please choose a video.');
  const order = findOrder(key);
  const extension = (String(file.name).match(/\.\w+$/) || [''])[0];
  const res = UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable', {
    method: 'post',
    contentType: 'application/json',
    headers: {
      Authorization: 'Bearer ' + ScriptApp.getOAuthToken(),
      'X-Upload-Content-Type': file.type,
      'X-Upload-Content-Length': String(file.size),
      Origin: origin
    },
    payload: JSON.stringify({ name: order.Name + ' - ' + kind + extension, parents: [FOLDER_ID] })
  });
  const headers = res.getHeaders();
  return headers.Location || headers.location;
}

function finishUpload(key, kind, fileId) {
  guard();
  if (!VIDEO_COLUMNS[kind]) throw new Error('Unknown video type');
  const url = DriveApp.getFileById(fileId).getUrl();
  const row = findOrder(key).row;
  sheet().getRange(row, column(VIDEO_COLUMNS[kind])).setValue(url);
  return url;
}

/* Makes this order's videos viewable by anyone who has the link. Only runs when Nate taps Share. */
function shareVideos(key) {
  guard();
  const order = findOrder(key);
  const links = [];
  Object.keys(VIDEO_COLUMNS).forEach(kind => {
    const id = (String(order[VIDEO_COLUMNS[kind]] || '').match(/[-\w]{25,}/) || [])[0];
    if (!id) return;
    const file = DriveApp.getFileById(id);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    links.push((kind === 'before' ? 'Before: ' : 'After: ') + file.getUrl());
  });
  if (!links.length) throw new Error('Upload a video first.');
  return { phone: order.Phone, message: 'Your glove from Music City Glove Works:\n' + links.join('\n') };
}
