/*
  Edugame Devices: downloading, in the made-up websites of both browsers (load it after devices/site.js).

  A page of scenario.browser.made can have downloads: { guide: { name: "guide.pdf", size: MB, type: "pdf" | "doc" | "audio" |
  "image" | "video" | "apk" | "program", stop: 0.5 (it loses the connection there, once), art } }.
  <button data-id="get:guide"> downloads it: a card under the address bar says how far it is, then the file is in the
  phone's Download folder or the computer's Downloads (under a free name: "guide (1).pdf").
  <button data-id="pic:tomatoes"> is a picture on the page (EdugameDevices.pictures): touch and hold it, or right-click it,
  for Save image. A tap does nothing, as on most pages. The page's downloads say what it saves (the same name).

  Events: download.start {id, name}, download.stop {id, name}, download.resume {id, name}, download.done {id, name, path},
  download.refused {id, name} (no room), picture.menu {id}. The made state's more.download: { id, name, status: "going" |
  "stopped" | "done" | "full" }, and more.sheet: whether the phone's picture menu is open.
  Targets: page:get:<id>, page:pic:<id>, download-resume, download-show (opens its folder), download-close, ctx:save-image.
*/
(function () {
  "use strict";
  var D = window.EdugameDevices, STEP_MS = 180, HOLD = 550;
  var ICONS = { pdf: "pdf", doc: "file", audio: "audio", image: "image", video: "video", apk: "app_file", program: "setup" };
  // What a file is on each device: the phone keeps kinds, and the computer a PDF with its pages.
  function item(spec, phone) {
    if (phone) return { type: spec.type === "pdf" ? "doc" : spec.type, size: spec.size };
    var x = { type: spec.type, size: spec.size };
    if (spec.type === "pdf") x.pages = spec.pages || [spec.name];
    if (spec.art) x.art = spec.art;
    return x;
  }

  /** Saves a downloaded file in the device's Downloads. A second one of the same name is "guide (1).pdf", as in real browsers.
      Gives { path }, or { bad } when there's no room. */
  D.saveDownload = function (api, spec) {
    var ctx = api.ctx, folder = api.phone ? ctx.storage.folder("internal/Download") : "Downloads", dot = spec.name.lastIndexOf("."), name = spec.name;
    function there(n) { return api.phone ? ctx.storage.get(folder + "/" + n) !== null && ctx.storage.get(folder + "/" + n) !== undefined : ctx.fs.exists(folder + "/" + n); }
    for (var i = 1; there(name); i++) name = spec.name.slice(0, dot) + " (" + i + ")" + spec.name.slice(dot);
    return api.phone ? ctx.storage.add(folder, name, item(spec, true)) : { path: ctx.fs.add(folder, name, item(spec, false)) };
  };

  function start(api, id, spec) {
    var ctx = api.ctx, h = api.h, t = api.t, m = api.mem("downloads"), run = { id: id, name: spec.name, at: 0, status: "going" };
    m.stopped = m.stopped || {};
    m.now = run;
    function button(target, words, fn) { return h("button", { type: "button", "class": "egd-dl-btn", "data-target": target, text: words, onclick: fn }); }
    function draw() {
      if (m.now !== run) return;
      api.told.download = { id: id, name: run.name, status: run.status };
      var kids = [h("span", { "class": "egd-dl-icon", html: ctx.icon(run.status === "stopped" || run.status === "full" ? "warning" : ICONS[spec.type] || "file") }),
        h("span", { "class": "egd-dl-text" }, [h("strong", { text: run.name }),
          h("span", { role: run.status === "going" ? null : "status", text: t("devices.download." + run.status, { done: D.size(Math.round(spec.size * run.at * 10) / 10, t), size: D.size(spec.size, t) }) }),
          run.status === "going" ? h("span", { "class": "egd-dl-bar", "aria-hidden": "true" }, [h("span", { style: "width:" + Math.round(run.at * 100) + "%" })]) : null])];
      if (run.status === "stopped") kids.push(button("download-resume", t("devices.download.resume"), function () { run.status = "going"; draw(); api.emit("download.resume", { id: id, name: spec.name }); tick(); }));
      if (run.status === "done") kids.push(button("download-show", t("devices.download.show"), function () {
        ctx.open("files", api.phone ? { path: "internal/Download" } : { place: "Downloads" }); }));
      if (run.status !== "going") kids.push(h("button", { type: "button", "class": "egd-sms-close", "data-target": "download-close", "aria-label": t("devices.pc.close"), html: ctx.icon("close"), onclick: function () { m.now = null; delete api.told.download; api.card("download", null); } }));
      api.card("download", h("div", { "class": "egd-dl", "data-target": "download" }, kids), true);
    }
    function finish() {
      var r = D.saveDownload(api, spec);
      if (r.bad) { run.status = "full"; draw(); ctx.say(t("devices.download.full")); api.emit("download.refused", { id: id, name: spec.name }); return; }
      run.status = "done"; run.name = r.path.split("/").pop();
      draw(); ctx.say(run.name + ": " + t("devices.download.done", { size: D.size(spec.size, t) }));
      api.emit("download.done", { id: id, name: run.name, path: r.path });
    }
    function tick() {
      setTimeout(function () {
        if (!api.live() || m.now !== run) return;
        run.at = Math.min(1, run.at + 0.25);
        if (spec.stop && !m.stopped[id] && run.at >= spec.stop) {
          m.stopped[id] = true; run.status = "stopped"; draw(); ctx.say(t("devices.download.stopped")); api.emit("download.stop", { id: id, name: spec.name });
          return;
        }
        if (run.at >= 1) { finish(); return; }
        draw(); tick();
      }, STEP_MS);
    }
    draw();
    api.emit("download.start", { id: id, name: spec.name });
    tick();
  }

  function specOf(p, id) { return (p.downloads || {})[id] || null; }
  D.siteButtons.get = function (api, b, id, p) {
    b.classList.add("egd-made-get");
    b.insertBefore(api.h("span", { html: api.ctx.icon("download"), "aria-hidden": "true" }), b.firstChild);
    b.addEventListener("click", function () { if (specOf(p, id)) start(api, id, specOf(p, id)); });
  };

  D.siteButtons.pic = function (api, b, id, p) {
    var h = api.h, t = api.t, timer = null, x0 = 0, y0 = 0;
    var words = b.textContent.trim();
    b.textContent = ""; b.setAttribute("aria-label", words); b.classList.add("egd-made-pic");
    b.appendChild(h("span", { html: (D.pictures || {})[id] || "" }));
    function save() { start(api, id, specOf(p, id)); }
    function cancel() { if (timer !== null) { clearTimeout(timer); timer = null; } }
    function menu(x, y) {
      cancel();
      api.emit("picture.menu", { id: id });
      if (!api.phone) { api.ctx.menu(x, y, "picture", [{ label: t("devices.download.save_image"), target: "ctx:save-image", run: save }]); return; }
      var over = b.closest(".egd-webapp");
      if (!over || api.told.sheet) return;
      function shut() { if (wrap.parentNode) wrap.parentNode.removeChild(wrap); api.told.sheet = false; api.onback = null; api.ctx.render(); }
      var wrap = h("div", { "class": "egd-menu-wrap egd-sheet-wrap" }, [
        h("button", { type: "button", "class": "egd-menu-scrim", tabindex: "-1", "aria-hidden": "true", onclick: shut }),
        h("div", { "class": "egd-sheet", role: "menu", "aria-label": words }, [h("p", { "class": "egd-sheet-title", text: words }),
          h("button", { type: "button", role: "menuitem", "class": "egd-menu-item", "data-target": "ctx:save-image", text: t("devices.download.save_image"), onclick: function () { shut(); save(); } })])]);
      api.told.sheet = true;
      api.onback = function () { shut(); return true; };
      over.appendChild(wrap);
      api.ctx.render();
    }
    b.addEventListener("pointerdown", function (e) { if (e.button !== 0 || e.pointerType === "mouse" && !api.phone) return; x0 = e.clientX; y0 = e.clientY; cancel(); timer = setTimeout(function () { timer = null; menu(x0, y0); }, HOLD); });
    b.addEventListener("pointermove", function (e) { if (Math.abs(e.clientX - x0) + Math.abs(e.clientY - y0) > 10) cancel(); });
    b.addEventListener("pointerup", cancel); b.addEventListener("pointercancel", cancel);
    b.addEventListener("contextmenu", function (e) { e.preventDefault(); e.stopPropagation(); menu(e.clientX, e.clientY); });
  };
})();
