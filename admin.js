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
    uploading++;
    try {
      note.textContent = 'Starting…';
      const url = await run('startUpload', o.key, kind, { name: file.name, type: file.type, size: file.size }, location.origin);
      const id = await put(url, file, pct => note.textContent = 'Uploading ' + pct + '%. Keep this page open.');
      o[column] = await run('finishUpload', o.key, kind, id);
      note.replaceChildren('Saved. ', link(o[column]));
      renderList();
    } catch (e) {
      note.textContent = e.message;
    }
    uploading--;
    input.disabled = false;
    input.value = '';
  };
  return el('div', { className: 'video' }, el('label', {}, label, input), note);
}

const $ = id => document.getElementById(id);
const CLOSED = ["Picked up", "Cancelled"];
const views = new Map(); // one detail view per order, so an upload keeps its progress when you switch
let orders = [], statuses = [], filter = "Active", selected = null, uploading = 0;

const matches = (o, f) => f === "All" || (f === "Active" ? !CLOSED.includes(o.Status) : o.Status === f);
const badge = status => {
  const b = el("span", { className: "badge", textContent: status });
  b.dataset.s = status;
  return b;
};

function renderList() {
  $("filters").replaceChildren(...["Active", ...statuses, "All"].map(f => {
    const b = el("button", { type: "button", textContent: f, onclick: () => { filter = f; renderList(); } },
      el("b", { textContent: orders.filter(o => matches(o, f)).length }));
    b.setAttribute("aria-pressed", f === filter);
    return b;
  }));

  const q = $("search").value.trim().toLowerCase();
  const digits = q.replace(/\D/g, "");
  const shown = orders.filter(o => matches(o, filter) && (!q ||
    [o.Name, o.Phone, o.Glove].join(" ").toLowerCase().includes(q) ||
    (digits.length > 2 && /^[\d\s().+-]+$/.test(q) && o.Phone.replace(/\D/g, "").includes(digits))));
  if ($("sort").value === "old") shown.reverse();

  $("rows").replaceChildren(...shown.map(o => {
    const row = el("button", { type: "button", className: "row", onclick: () => open(o) },
      el("span", {}, el("strong", { textContent: o.Name }), el("small", { textContent: o.Phone + " · " + o.Submitted })),
      el("span", { className: "what" }, o.Services || "", el("small", { textContent: [o.Sport, o.Position].filter(Boolean).join(" · ") })),
      el("small", { className: "vids", textContent: [o["Before video"] && "Before ✓", o["After video"] && "After ✓"].filter(Boolean).join(" ") }),
      badge(o.Status));
    if (o.key === selected) row.setAttribute("aria-current", "true");
    return row;
  }));
  if (!shown.length) $("rows").append(el("div", { className: "empty", textContent: orders.length ? "No orders match." : "No orders yet." }));
}

function detail(o) {
  const phone = o.Phone.replace(/[^\d+]/g, "");
  const status = el("select", {}, ...statuses.map(s => el("option", { textContent: s, selected: s === o.Status })));
  const saved = el("p");
  status.onchange = async () => {
    saved.textContent = "Saving…";
    try {
      await run("setStatus", o.key, status.value);
      o.Status = status.value;
      saved.textContent = "Saved to the sheet";
      renderList();
    } catch (e) {
      status.value = o.Status;
      saved.textContent = "Not saved: " + e.message;
    }
  };

  const inputs = {
    "Appointment": el("input", { placeholder: "e.g. Tue 12/29, 5:30pm" }),
    "Price": el("input", { placeholder: "e.g. $60", inputMode: "decimal" }),
    "Paid?": el("select", {}, ...[...new Set(["", "No", "Deposit", "Yes", o["Paid?"] || ""])]
      .map(v => el("option", { value: v, textContent: v || "Not set" }))),
    "Nate's notes": el("textarea", { rows: 3 })
  };
  Object.entries(inputs).forEach(([name, input]) => input.value = o[name] || "");
  const officeNote = el("p", { role: "status" });
  const save = el("button", { type: "submit", className: "btn", textContent: "Save details" });
  const officeForm = el("form", { className: "office" },
    ...Object.entries(inputs).map(([name, input]) => el("label", {}, name, input)), save, officeNote);
  officeForm.onsubmit = async e => {
    e.preventDefault();
    // Only send what was edited, so untouched sheet values are never rewritten.
    const changes = Object.fromEntries(Object.entries(inputs)
      .filter(([name, input]) => input.value !== (o[name] || "")).map(([name, input]) => [name, input.value]));
    if (!Object.keys(changes).length) return officeNote.textContent = "Nothing to save.";
    save.disabled = true;
    officeNote.textContent = "Saving…";
    try {
      await run("saveDetails", o.key, changes);
      Object.assign(o, changes);
      officeNote.textContent = "Saved to the sheet";
    } catch (err) {
      officeNote.textContent = "Not saved: " + (err.message === "Unknown action"
        ? "the admin script needs to be updated." : err.message);
    }
    save.disabled = false;
  };

  const facts = (keys) => el("dl", {}, ...keys.filter(k => o[k]).flatMap(k => [el("dt", { textContent: k }), el("dd", { textContent: o[k] })]));

  const out = el("div");
  const share = el("button", { type: "button", className: "btn", textContent: "Share videos with client" });
  share.onclick = async () => {
    if (!confirm("Anyone who has the link will be able to watch these videos. Continue?")) return;
    try {
      const r = await run("shareVideos", o.key);
      out.replaceChildren(el("textarea", { value: r.message, rows: 4, readOnly: true }),
        el("a", { className: "btn", textContent: "Text client",
          href: "sms:" + phone + "?&body=" + encodeURIComponent(r.message) }));
    } catch (e) {
      out.textContent = e.message;
    }
  };

  return el("div", {},
    el("h2", { textContent: o.Name }),
    el("div", { className: "actions" },
      el("a", { className: "btn line", href: "tel:" + phone, textContent: "Call " + o.Phone }),
      el("a", { className: "btn line", href: "sms:" + phone, textContent: "Text" })),
    el("h3", { textContent: "Status" }), status, saved,
    el("h3", { textContent: "Glove" }),
    facts(["Services", "Sport", "Position", "Glove", "Pocket", "Hinge", "Shape", "Good times", "Customer notes"]),
    el("h3", { textContent: "Appointment & payment" }), officeForm,
    el("h3", { textContent: "Videos" }),
    uploader(o, "before", "Before video", "Before video"),
    uploader(o, "after", "After video", "After video"),
    share, out);
}

function open(o) {
  selected = o.key;
  if (!views.has(o.key)) views.set(o.key, detail(o));
  $("order").replaceChildren(views.get(o.key));
  $("detail").hidden = false;
  $("detail").scrollTop = 0;
  renderList();
}

function close() {
  selected = null;
  $("detail").hidden = true;
  renderList();
}

function showLogin(message) {
  $("board").hidden = $("signed").hidden = $("loading").hidden = true;
  $("login").hidden = false;
  $("login-error").textContent = message;
}

async function load() {
  $("login").hidden = true;
  $("loading").hidden = false;
  try {
    const r = await run("listOrders");
    localStorage.setItem(KEY, password);
    orders = r.orders;
    statuses = r.statuses;
    views.clear();
    $("loading").hidden = true;
    $("board").hidden = $("signed").hidden = false;
    const current = orders.find(o => o.key === selected);
    if (current) open(current); else close();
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
$("signout").addEventListener("click", () => {
  localStorage.removeItem(KEY);
  password = "";
  orders = [];
  views.clear();
  $("order").replaceChildren();
  $("rows").replaceChildren();
  close();
  showLogin("");
});
$("refresh").addEventListener("click", () => {
  if (uploading) return alert("Wait for the upload to finish first.");
  load();
});
$("back").addEventListener("click", close);
$("search").addEventListener("input", renderList);
$("sort").addEventListener("change", renderList);
addEventListener("beforeunload", e => { if (uploading) e.preventDefault(); });
if (password) load(); else showLogin("");
