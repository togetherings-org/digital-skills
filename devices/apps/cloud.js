/*
  Edugame Devices: Faya Cloud, made-up cloud storage, an app ("cloud") on both devices (load it after both devices' apps, and
  devices/site.css and shop.js for its looks). Nothing really leaves the device.

  scenario.cloud = { files: [{ name, size (MB), icon, people: [{ name, edit }], link: "off" | "view" | "edit" }], trash: [the same],
    mine: [{ name, size, icon }] (this device's files, to upload), people: [names], used, total (GB),
    backup: { on, wifi, last: "in words" }, kept: { n, when: "in words" } (a backup from another device, to restore) }
  Files: uploading, sharing with people (to look, or to change) or by link, and deleting. Backup: on or off, only on Wi-Fi (on a
  computer, not on metered connections), now, and restoring. Trash: putting a file back.

  Events: cloud.tab {tab}, cloud.open {name}, cloud.upload {name}, cloud.share {name, who, edit}, cloud.unshare {name, who}, cloud.link {name,
  mode}, cloud.delete {name}, cloud.undelete {name}, backup.set {on, wifi}, backup.now, backup.restore {n}.
  state() is { tab: "files" | "backup" | "trash", open, picking, who, can: "view" | "edit", files: [names], trash: [names], backup: { on, wifi },
  restored }. Targets: cloud-tab:<tab>, cloud-upload, cloud-pick:<n>, cloud-file:<name>, cloud-back, cloud-who:<n>, cloud-can:view,
  cloud-can:edit, cloud-share, cloud-unshare:<n>, cloud-link:off, cloud-link:view, cloud-link:edit, cloud-delete, cloud-undelete:<name>, backup-on,
  backup-wifi, backup-now, backup-restore.
*/
(function () {
  "use strict";
  var D = window.EdugameDevices;
  function app(ctx) {
    var h = ctx.h, t = ctx.t, c = ctx.scenario.cloud = ctx.scenario.cloud || {}, phone = !!ctx.storage;
    var tab = "files", open = null, picking = false, who = null, can = null, note = null, restored = false;
    c.files = c.files || []; c.trash = c.trash || []; c.people = c.people || []; c.backup = c.backup || { on: false, wifi: false };
    var el = h("div", { "class": "egd-vault egd-mail egd-cloud" });
    function find(list, n) { return list.filter(function (x) { return x.name === n; })[0] || null; }
    function redraw(move) {
      var inside = el.contains(document.activeElement);
      draw(); if (ctx.render) ctx.render();
      var f = move && inside && el.querySelector("[data-focus]");
      if (f) f.focus();
      if (move) el.scrollTop = 0;
    }
    function tell(words) { note = words; ctx.say(words); }
    function button(target, words, icon, run, kind) {
      return h("button", { type: "button", "class": "egd-mail-btn" + (kind ? " egd-mail-" + kind : ""), "data-target": target, onclick: run }, [icon ? h("span", { html: ctx.icon(icon), "aria-hidden": "true" }) : null, h("span", { text: words })]);
    }
    function title(words) { el.appendChild(h("h2", { text: words, tabindex: "-1", "data-focus": true })); }
    function radios(key, legend, list, now, pick) {
      var box = h("div", { role: "radiogroup", "aria-label": legend, "class": "egd-shop-choose" }, [h("strong", { text: legend, "aria-hidden": "true" })]);
      list.forEach(function (x) {
        var r = h("input", { type: "radio", name: "cloud-" + key, "data-target": "cloud-" + key + ":" + x[0] });
        r.checked = now === x[0];
        r.addEventListener("change", function () { pick(x[0]); });
        box.appendChild(h("label", { "class": "egd-shop-tick" }, [r, h("span", { text: x[1] })]));
      });
      el.appendChild(box);
    }
    function tick(target, words, on, run) {
      var i = h("input", { type: "checkbox", "data-target": target });
      i.checked = !!on;
      i.addEventListener("change", function () { run(i.checked); });
      el.appendChild(h("label", { "class": "egd-shop-tick" }, [i, h("span", { text: words })]));
    }
    function said() { if (note) { el.appendChild(h("p", { "class": "egd-mail-note", role: "status", text: note })); note = null; } }
    function shares(f) {
      var p = (f.people || []).length, l = f.link && f.link !== "off";
      return l ? t("devices.cloud.by_link") : p ? t("devices.cloud.with_people", { who: f.people.map(function (x) { return x.name; }).join(", ") }) : t("devices.cloud.only_you");
    }
    function drawFiles() {
      el.appendChild(h("p", { "class": "egd-mail-me", text: t("devices.cloud.used", { used: c.used || 1, total: c.total || 5 }) }));
      el.appendChild(button("cloud-upload", t("devices.cloud.upload"), "upload", function () { picking = !picking; redraw(); }, "main"));
      if (picking) el.appendChild(h("div", { "class": "egd-made-files", role: "group", "aria-label": t("devices.cloud.upload") }, (c.mine || []).map(function (f, n) {
        return h("button", { type: "button", "data-target": "cloud-pick:" + n, onclick: function () {
          picking = false; if (!find(c.files, f.name)) c.files.unshift({ name: f.name, size: f.size, icon: f.icon }); tell(t("devices.cloud.uploaded", { name: f.name })); redraw(); ctx.emit("cloud.upload", { name: f.name }); } },
          [h("span", { html: ctx.icon(f.icon || "file") }), h("span", { text: f.name }), h("span", { text: D.size(f.size, t) })]);
      })));
      said();
      var list = h("div", { "class": "egd-mail-list", role: "list" });
      c.files.forEach(function (f) {
        list.appendChild(h("div", { role: "listitem" }, [h("button", { type: "button", "data-target": "cloud-file:" + f.name, onclick: function () { open = f.name; who = can = null; redraw(true); ctx.emit("cloud.open", { name: f.name }); } }, [
          h("span", { "class": "egd-mail-row egd-cloud-name" }, [h("span", { html: ctx.icon(f.icon || "file"), "aria-hidden": "true" }), h("strong", { text: f.name }), h("span", { "class": "egd-mail-time", text: D.size(f.size, t) })]),
          h("span", { "class": "egd-mail-subject egd-mail-time", text: shares(f) })])]));
      });
      el.appendChild(c.files.length ? list : h("p", { text: t("devices.mail.empty") }));
    }
    function drawFile() {
      var f = find(c.files, open);
      f.people = f.people || []; f.link = f.link || "off";
      el.appendChild(button("cloud-back", t("devices.cloud.files"), "arrow_back", function () { open = null; redraw(true); }, "quiet"));
      title(f.name);
      said();
      f.people.forEach(function (p, n) {
        el.appendChild(h("div", { "class": "egd-mail-file" }, [h("span", { html: ctx.icon("person"), "aria-hidden": "true" }), h("span", { "class": "egd-mail-fname", text: p.name + ": " + t(p.edit ? "devices.cloud.can_edit" : "devices.cloud.can_view") }),
          h("button", { type: "button", "class": "egd-mail-small", "data-target": "cloud-unshare:" + n, "aria-label": t("devices.mail.remove") + ": " + p.name, html: ctx.icon("close"), onclick: function () { f.people.splice(n, 1); redraw(); ctx.emit("cloud.unshare", { name: f.name, who: p.name }); } })]));
      });
      radios("who", t("devices.cloud.share_with"), c.people.map(function (p, n) { return [String(n), p]; }), who, function (x) { who = x; redraw(); });
      radios("can", t("devices.cloud.they_can"), [["view", t("devices.cloud.can_view")], ["edit", t("devices.cloud.can_edit")]], can, function (x) { can = x; redraw(); });
      el.appendChild(button("cloud-share", t("devices.cloud.share"), "person_add", function () {
        if (who === null || can === null) { tell(t("devices.cloud.need_who")); redraw(); return; }
        var name = c.people[who], edit = can === "edit";
        f.people = f.people.filter(function (p) { return p.name !== name; }); f.people.push({ name: name, edit: edit });
        who = can = null; tell(t("devices.cloud.shared", { who: name })); redraw(); ctx.emit("cloud.share", { name: f.name, who: name, edit: edit }); }, "main"));
      radios("link", t("devices.cloud.link"), [["off", t("devices.cloud.link_off")], ["view", t("devices.cloud.link_view")], ["edit", t("devices.cloud.link_edit")]], f.link, function (x) { f.link = x; redraw(); ctx.emit("cloud.link", { name: f.name, mode: x }); });
      el.appendChild(button("cloud-delete", t("devices.mail.delete"), "delete", function () {
        c.files.splice(c.files.indexOf(f), 1); c.trash.unshift(f); open = null; tell(t("devices.cloud.deleted", { name: f.name })); redraw(true); ctx.emit("cloud.delete", { name: f.name }); }));
    }
    function drawBackup() {
      var b = c.backup, set = function () { redraw(); ctx.emit("backup.set", { on: !!b.on, wifi: !!b.wifi }); };
      if (c.kept && !restored) {
        el.appendChild(h("p", { text: t(phone ? "devices.cloud.kept" : "devices.cloud.kept_pc", { n: c.kept.n, when: c.kept.when }) }));
        el.appendChild(button("backup-restore", t("devices.cloud.restore"), "download", function () { restored = true; tell(t("devices.cloud.restored", { n: c.kept.n })); redraw(); ctx.emit("backup.restore", { n: c.kept.n }); }, "main"));
      }
      tick("backup-on", t(phone ? "devices.cloud.back_up" : "devices.cloud.back_up_pc"), b.on, function (x) { b.on = x; set(); });
      tick("backup-wifi", t(phone ? "devices.cloud.wifi_only" : "devices.cloud.wifi_only_pc"), b.wifi, function (x) { b.wifi = x; set(); });
      el.appendChild(h("p", { "class": "egd-mail-me", text: t("devices.cloud.last", { when: b.last || t("devices.cloud.never") }) }));
      if (b.on) el.appendChild(button("backup-now", t("devices.cloud.now"), "upload", function () { b.last = t("devices.mail.now"); tell(t("devices.cloud.backed_up")); redraw(); ctx.emit("backup.now"); }));
      said();
    }
    function drawTrash() {
      el.appendChild(h("p", { "class": "egd-mail-note", text: t("devices.cloud.trash_about") }));
      said();
      c.trash.forEach(function (f) {
        el.appendChild(h("div", { "class": "egd-mail-file" }, [h("span", { html: ctx.icon(f.icon || "file"), "aria-hidden": "true" }), h("span", { "class": "egd-mail-fname", text: f.name }),
          h("button", { type: "button", "class": "egd-mail-btn", "data-target": "cloud-undelete:" + f.name, "aria-label": t("devices.cloud.put_back") + ": " + f.name, text: t("devices.cloud.put_back"), onclick: function () {
            c.trash.splice(c.trash.indexOf(f), 1); c.files.unshift(f); tell(t("devices.cloud.is_back", { name: f.name })); redraw(); ctx.emit("cloud.undelete", { name: f.name }); } })]));
      });
      if (!c.trash.length) el.appendChild(h("p", { text: t("devices.mail.empty") }));
    }
    function draw() {
      el.innerHTML = "";
      if (open && find(c.files, open)) { drawFile(); return; }
      open = null;
      title(t("devices.app.cloud"));
      el.appendChild(h("div", { "class": "egd-mail-folders", role: "group", "aria-label": t("devices.app.cloud") }, ["files", "backup", "trash"].map(function (x) {
        return h("button", { type: "button", "data-target": "cloud-tab:" + x, "aria-current": tab === x ? "true" : null, text: t(x === "trash" ? "devices.mail.trash" : "devices.cloud." + x), onclick: function () { tab = x; picking = false; redraw(); ctx.emit("cloud.tab", { tab: x }); } });
      })));
      (tab === "files" ? drawFiles : tab === "backup" ? drawBackup : drawTrash)();
    }
    if (c.tab) tab = c.tab;
    draw();
    return { el: el, redraw: draw, show: draw, title: function () { return t("devices.app.cloud"); },
      back: function () { if (!open) return false; open = null; redraw(); return true; },
      state: function () { return { tab: tab, open: open, picking: picking, who: who, can: can, files: c.files.map(function (f) { return f.name; }), trash: c.trash.map(function (f) { return f.name; }), backup: { on: !!c.backup.on, wifi: !!c.backup.wifi }, restored: restored }; } };
  }
  D.registerApp({ id: "cloud", name: "devices.app.cloud", icon: "cloud", color: "#2a62a8", extra: true, needs: "cloud", open: function (ctx) {
    var a = app(ctx); a.el = ctx.h("div", { "class": "egd-app egd-simple" }, [a.el]); return a; } });
  D.registerDesktopApp({ id: "cloud", name: "devices.app.cloud", icon: "cloud", color: "#2a62a8", extra: true, needs: "cloud", width: 480, height: 420, open: app });
})();
