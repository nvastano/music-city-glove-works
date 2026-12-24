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
  form.addEventListener("submit", e => {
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
      f.get("when") && `Good times: ${f.get("when")}`,
      f.get("notes") && `Notes: ${f.get("notes")}`
    ].filter(Boolean).join("\n");
    $("message").textContent = lines;
    $("send").href = `sms:${S.sms}?&body=${encodeURIComponent(lines)}`;
    $("copy").textContent = "Copy message";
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
