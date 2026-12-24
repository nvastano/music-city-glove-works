(() => {
  const S = window.SITE;
  const $ = id => document.getElementById(id);
  const el = (tag, props = {}, ...kids) => {
    const n = Object.assign(document.createElement(tag), props);
    n.append(...kids);
    return n;
  };

  S.services.forEach(s => {
    $("service-cards").append(el("article", { className: "card" }, el("h3", {}, s.name), el("p", {}, s.blurb)));
    $("service-checks").append(el("label", { className: "check" },
      el("input", { type: "checkbox", name: "service", value: s.name }), s.name));
  });

  [...S.positions, "Youth / other"].forEach(p => $("position").append(el("option", {}, p)));

  const breakin = $("breakin-fields");
  S.breakin.forEach((q, i) => {
    const select = el("select", { name: `breakin${i}`, required: true },
      el("option", { value: "" }, "Choose one"),
      ...q.options.map(o => el("option", {}, o)),
      el("option", {}, "Not sure, help me choose"));
    breakin.append(el("label", {}, q.label, select));
  });
  const box = document.querySelector('input[name=service][value="Break-in & forming"]');
  const toggle = () => { breakin.hidden = breakin.disabled = !box.checked; };
  box.addEventListener("change", toggle);
  $("book-breakin").addEventListener("click", () => { box.checked = true; toggle(); });

  S.videos.forEach(v => {
    const media = v.file
      ? el("video", { src: v.file, controls: true, playsInline: true, preload: "metadata" })
      : el("a", { className: "play", href: v.url, target: "_blank", rel: "noopener" },
          el("span", { className: "tri" }), el("span", {}, "Watch on Facebook"));
    $("videos").append(el("article", { className: "video" }, media, el("h3", {}, v.title)));
  });

  const head = el("tr", {}, el("th", {}, "Position"), ...S.services.map(s => el("th", {}, s.name)));
  const rows = S.positions.map(p => el("tr", {}, el("th", { scope: "row" }, p),
    ...S.services.map(s => {
      const td = el("td", {}, (S.prices[s.id] || {})[p] || "Quote");
      td.dataset.label = s.name;
      return td;
    })));
  $("prices").append(el("thead", {}, head), el("tbody", {}, ...rows));

  const form = $("signup");
  if (S.adminUrl) {
    $("admin-link").href = S.adminUrl;
    $("admin-link").hidden = false;
  }

  if (S.endpoint) {
    $("book-lede").textContent = "Send your request and Nate will contact you to set a time. Your details are saved so he can follow up.";
    $("submit").textContent = "Send my request";
  }

  // True only when the sheet confirms it saved the row.
  const save = async (f, services) => {
    const data = new URLSearchParams();
    ["name", "phone", "sport", "position", "glove", "when", "notes", "website"]
      .forEach(k => data.set(k, f.get(k) || ""));
    data.set("services", services.join(", "));
    S.breakin.forEach((q, i) => data.set(q.short.toLowerCase(), f.get(`breakin${i}`) || ""));
    try {
      const res = await fetch(S.endpoint, { method: "POST", body: data, signal: AbortSignal.timeout(20000) });
      return (await res.json()).ok === true;
    } catch {
      return false;
    }
  };

  form.addEventListener("submit", async e => {
    e.preventDefault();
    const f = new FormData(form);
    const services = f.getAll("service");
    $("error").hidden = services.length > 0;
    if (!services.length) return;
    const lines = [
      "Hi Nate, I'd like to book an appointment.",
      `Name: ${f.get("name")}`,
      `Phone: ${f.get("phone")}`,
      `Glove: ${f.get("sport")}, ${f.get("position")}`,
      f.get("glove") && `Brand/model: ${f.get("glove")}`,
      `Service: ${services.join(", ")}`,
      ...S.breakin.map((q, i) => f.get(`breakin${i}`) && `${q.short}: ${f.get(`breakin${i}`)}`),
      f.get("when") && `Good times: ${f.get("when")}`,
      f.get("notes") && `Notes: ${f.get("notes")}`
    ].filter(Boolean).join("\n");
    $("message").textContent = lines;
    $("send").href = `sms:${S.sms}?&body=${encodeURIComponent(lines)}`;
    $("copy").textContent = "Copy message";
    if (S.endpoint) {
      $("result").hidden = true;
      $("submit").disabled = true;
      $("submit").textContent = "Sending…";
      const saved = await save(f, services);
      $("submit").disabled = false;
      $("submit").textContent = "Send my request";
      $("result-title").textContent = saved ? "Request sent" : "Your request didn't go through";
      $("result-text").textContent = saved
        ? `Nate has your details and will be in touch. To reach him now, text ${S.phone}.`
        : `Please text this message to Nate at ${S.phone} instead.`;
      $("message").hidden = $("copy").hidden = $("send").hidden = saved;
      if (saved) form.reset(), toggle();
    }
    $("result").hidden = false;
    $("result").scrollIntoView({ behavior: "smooth", block: "nearest" });
  });

  $("copy").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText($("message").textContent);
      $("copy").textContent = "Copied";
    } catch {
      getSelection().selectAllChildren($("message"));
      $("copy").textContent = "Selected: now copy it";
    }
  });
})();
