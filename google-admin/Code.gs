/*
 * Music City Glove Works admin API. Keep this in its OWN Apps Script project, and deploy it
 * with "Execute as: Me" and "Who has access: Anyone". The site's admin.html sends the password
 * with every request and it is checked here. Set it under Project Settings > Script properties
 * as ADMIN_PASSWORD (12 characters or more). Never put it in this file.
 */
const SHEET_ID = 'PASTE_SHEET_ID';
const FOLDER_ID = 'PASTE_VIDEO_FOLDER_ID';
const STATUSES = ['Requested', 'Scheduled', 'Glove dropped off', 'In progress', 'Ready', 'Picked up', 'Cancelled'];
const OFFICE_COLUMNS = ['Appointment', 'Price', 'Paid?', "Nate's notes"];
const VIDEO_COLUMNS = { before: 'Before video', after: 'After video' };

/* Run once from the editor to approve the permissions. */
function setup() {
  sheet().getName();
  DriveApp.getFolderById(FOLDER_ID).getName();
  UrlFetchApp.fetch('https://www.googleapis.com/discovery/v1/apis');
}

function doPost(e) {
  let result;
  try {
    const request = JSON.parse(e.postData.contents);
    checkPassword(request.password);
    const actions = { listOrders: listOrders, setStatus: setStatus, saveDetails: saveDetails, startUpload: startUpload,
      finishUpload: finishUpload, shareVideos: shareVideos };
    if (!Object.prototype.hasOwnProperty.call(actions, request.action)) throw new Error('Unknown action');
    result = { ok: true, data: actions[request.action].apply(null, request.args || []) };
  } catch (err) {
    result = { ok: false, error: err.message };
  }
  return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
}

/* One check at a time, with a pause after a wrong guess, so passwords can't be tried quickly. */
function checkPassword(given) {
  const real = PropertiesService.getScriptProperties().getProperty('ADMIN_PASSWORD') || '';
  if (real.length < 12) throw new Error('Set an ADMIN_PASSWORD of 12 characters or more in Script properties.');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (given !== real) {
      Utilities.sleep(2000);
      throw new Error('Wrong password');
    }
  } finally {
    lock.releaseLock();
  }
}

/* This script acts as the owner, so it only ever touches files inside the video folder. */
function videoFile(id) {
  const file = DriveApp.getFileById(id);
  const parents = file.getParents();
  while (parents.hasNext()) if (parents.next().getId() === FOLDER_ID) return file;
  throw new Error('That file is not in the video folder.');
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
  return { statuses: STATUSES, orders: readOrders().reverse() };
}

function setStatus(key, status) {
  if (STATUSES.indexOf(status) < 0) throw new Error('Unknown status');
  sheet().getRange(findOrder(key).row, column('Status')).setValue(status);
}

/* Saves Nate's own fields. Stored as plain text, so "12/29 5:30pm" or "$60" stay as typed. */
function saveDetails(key, changes) {
  const row = findOrder(key).row;
  OFFICE_COLUMNS.forEach(name => {
    if (!Object.prototype.hasOwnProperty.call(changes, name)) return;
    let value = String(changes[name]).trim().slice(0, 2000);
    if (/^[=+\-@]/.test(value)) value = "'" + value; // never let typed text run as a formula
    sheet().getRange(row, column(name)).setNumberFormat('@').setValue(value);
  });
}

/* Opens an upload slot in Drive, so the phone sends the video straight there (large files are fine). */
function startUpload(key, kind, file, origin) {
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
  if (!VIDEO_COLUMNS[kind]) throw new Error('Unknown video type');
  const url = videoFile(fileId).getUrl();
  const row = findOrder(key).row;
  sheet().getRange(row, column(VIDEO_COLUMNS[kind])).setValue(url);
  return url;
}

/* Makes this order's videos viewable by anyone who has the link. Only runs when Nate taps Share. */
function shareVideos(key) {
  const order = findOrder(key);
  const links = [];
  Object.keys(VIDEO_COLUMNS).forEach(kind => {
    const id = (String(order[VIDEO_COLUMNS[kind]] || '').match(/[-\w]{25,}/) || [])[0];
    if (!id) return;
    const file = videoFile(id);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    links.push((kind === 'before' ? 'Before: ' : 'After: ') + file.getUrl());
  });
  if (!links.length) throw new Error('Upload a video first.');
  return { phone: order.Phone, message: 'Your glove from Music City Glove Works:\n' + links.join('\n') };
}
