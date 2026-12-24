const KEY = "gloveAdminPassword";
let password = localStorage.getItem(KEY) || "";

// text/plain keeps this a "simple" request, which Apps Script can answer across sites.
async function run(action, ...args) {
  let result;
  try {
    const res = await fetch(window.SITE.adminUrl, { method: "POST", credentials: "omit",
      headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ password, action, args }) });
    result = await res.json();
  } catch {
    throw new Error("Could not reach the admin service. Check your connection.");
  }
  if (!result.ok) throw new Error(result.error);
  return result.data;
}
const el = (tag, props = {}, ...kids) => {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids);
  return n;
};

function put(url, file, progress) {
  return new Promise((ok, fail) => {
    const x = new XMLHttpRequest();
    x.open('PUT', url);
    x.upload.onprogress = e => progress(Math.round(100 * e.loaded / e.total));
    x.onload = () => x.status < 300 ? ok(JSON.parse(x.responseText).id) : fail(new Error('Upload failed (' + x.status + ')'));
    x.onerror = () => fail(new Error('Upload failed. Check your connection and try again.'));
    x.send(file);
  });
}

function uploader(o, kind, label, column) {
  const input = el('input', { type: 'file', accept: 'video/*' });
  const note = el('p');
  const link = url => el('a', { href: url, textContent: 'Watch ' + kind + ' video' });
  if (o[column]) note.append(link(o[column]));
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    input.disabled = true;
    try {
      note.textContent = 'Starting…';
      const url = await run('startUpload', o.key, kind, { name: file.name, type: file.type, size: file.size }, location.origin);
      const id = await put(url, file, pct => note.textContent = 'Uploading ' + pct + '%. Keep this page open.');
      o[column] = await run('finishUpload', o.key, kind, id);
      note.replaceChildren('Saved. ', link(o[column]));
    } catch (e) {
      note.textContent = e.message;
    }
    input.disabled = false;
    input.value = '';
  };
  return el('div', {}, el('label', {}, label, input), note);
}

function card(o, statuses) {
  const status = el('select', {}, ...statuses.map(s => el('option', { textContent: s, selected: s === o.Status })));
  const saved = el('p');
  status.onchange = async () => {
    saved.textContent = 'Saving…';
    try { await run('setStatus', o.key, status.value); saved.textContent = 'Saved'; }
    catch (e) { saved.textContent = 'Not saved: ' + e.message; }
  };
  const details = ['Phone', 'Sport', 'Position', 'Glove', 'Services', 'Pocket', 'Hinge', 'Shape', 'Good times', 'Customer notes']
    .filter(k => o[k]).map(k => k + ': ' + o[k]).join('\n');
  const out = el('div');
  const share = el('button', { textContent: 'Share videos with client' });
  share.onclick = async () => {
    if (!confirm('Anyone who has the link will be able to watch these videos. Continue?')) return;
    try {
      const r = await run('shareVideos', o.key);
      const text = el('textarea', { value: r.message, rows: 4, readOnly: true });
      const sms = el('a', { className: 'btn', textContent: 'Text client',
        href: 'sms:' + r.phone.replace(/[^\d+]/g, '') + '?&body=' + encodeURIComponent(r.message) });
      out.replaceChildren(text, sms);
    } catch (e) {
      out.textContent = e.message;
    }
  };
  return el('details', {},
    el('summary', { textContent: o.Name + ' · ' + o.Status + ' · ' + o.Submitted }),
    el('p', { textContent: details }),
    el('label', {}, 'Status', status), saved,
    uploader(o, 'before', 'Before video', 'Before video'),
    uploader(o, 'after', 'After video', 'After video'),
    share, out);
}

const $ = id => document.getElementById(id);

function showLogin(message) {
  $("list").replaceChildren();
  $("signout").hidden = true;
  $("login").hidden = false;
  $("login-error").textContent = message;
}

async function load() {
  $("login").hidden = true;
  $("list").textContent = "Loading…";
  try {
    const r = await run("listOrders");
    localStorage.setItem(KEY, password);
    $("signout").hidden = false;
    $("list").replaceChildren(...(r.orders.length ? r.orders.map(o => card(o, r.statuses)) : ["No orders yet."]));
  } catch (e) {
    if (e.message === "Wrong password") localStorage.removeItem(KEY);
    showLogin(e.message);
  }
}

$("login").addEventListener("submit", e => {
  e.preventDefault();
  password = $("password").value;
  $("password").value = "";
  load();
});
$("signout").addEventListener("click", e => {
  e.preventDefault();
  localStorage.removeItem(KEY);
  password = "";
  showLogin("");
});
if (password) load(); else showLogin("");
