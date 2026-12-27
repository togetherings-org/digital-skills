/*
  Edugame Devices: the phone's storage, and Files, its file manager.

  scenario.storage = {
    internal: { total: MB, system: MB (the system and apps), files: { "DCIM": { "Camera": { "IMG_0412.jpg": { type, size } } } } },
    sd: { total: MB, files: { ... } }                      (leave it out for a phone with no SD card)
  }
  A file is { type: "image" | "video" | "audio" | "doc" | "apk", size: MB }; a folder is an object of them. Paths start
  with their storage: "internal/Download/Song.mp3", "sd/Music". The phone keeps one Storage for all its apps
  (ctx.storage): Files shows and changes it, and Settings > Storage shows how full it is, and ejects the SD card.

  Files: Categories (Downloads, Images, Videos, Audio, Documents, Apps), the storages with how full they are, and the
  Trash (or Bin: files there still take room until it's emptied). Folders open with a tap; the phone's Back button
  goes back. Touch and hold a file (or right-click it) to choose it, then tap others to choose them too; the bar at the
  bottom moves, copies, renames, or deletes them. Move and Copy ask where, a folder at a time ("Move here").
  Events: files.open {path | category | view}, file.select {path}, file.move {from, to}, file.copy {from, to},
  file.rename {from, to}, file.delete {path}, file.restore {path}, trash.empty {count, size}, sd.eject.
*/
(function () {
  "use strict";
  var D = window.EdugameDevices;
  var HOLD = 550;
  var KIND_ICON = { folder: "folder", image: "image", video: "video", audio: "audio", doc: "file", apk: "app_file" };
  var CATEGORIES = [["download", "download"], ["image", "image"], ["video", "video"], ["audio", "audio"], ["doc", "file"], ["apk", "app_file"]];

  function copy(x) { return JSON.parse(JSON.stringify(x)); }
  function isFolder(n) { return n && !n.type; }
  function parts(path) { return String(path || "").split("/").filter(function (p) { return p !== ""; }); }

  // ------------------------------------------------------------------ the storage

  D.PhoneStorage = function (spec, tell) {
    var s = this, watchers = [];
    function emit(type, detail) { tell(type, detail); watchers.slice().forEach(function (fn) { fn(type); }); }
    /** fn(type) after every change, whichever app made it. */
    s.watch = function (fn) { watchers.push(fn); };
    var roots = { internal: copy((spec && spec.internal) || { total: 16384, system: 9000, files: {} }) };
    if (spec && spec.sd) roots.sd = copy(spec.sd);
    var trash = [];
    roots.internal.files = roots.internal.files || {};
    if (roots.sd) roots.sd.files = roots.sd.files || {};

    function node(path) {
      var ps = parts(path), r = roots[ps[0]];
      if (!r) return null;
      var n = r.files;
      for (var i = 1; i < ps.length; i++) {
        if (!isFolder(n) || !Object.prototype.hasOwnProperty.call(n, ps[i])) return null;
        n = n[ps[i]];
      }
      return n;
    }
    function parent(path) { var ps = parts(path); ps.pop(); return ps.join("/"); }
    function base(path) { var ps = parts(path); return ps[ps.length - 1] || ""; }
    function join(a, b) { return a + "/" + b; }
    function size(n) {
      if (!n) return 0;
      if (!isFolder(n)) return n.size || 0;
      return Object.keys(n).reduce(function (t, k) { return t + size(n[k]); }, 0);
    }
    function free(folder, name) {
      var f = node(folder);
      if (!Object.prototype.hasOwnProperty.call(f, name)) return name;
      var dot = name.lastIndexOf("."), stem = dot > 0 ? name.slice(0, dot) : name, ext = dot > 0 ? name.slice(dot) : "";
      for (var i = 2; ; i++) if (!Object.prototype.hasOwnProperty.call(f, stem + " (" + i + ")" + ext)) return stem + " (" + i + ")" + ext;
    }

    // Installed apps take internal storage too: appsSize() gives their MB (devices/apps/installer.js sets it).
    s.appsSize = function () { return 0; };
    /** Makes sure a folder is there (and the ones above it), and gives its path. */
    s.folder = function (path) {
      var ps = parts(path), n = roots[ps[0]].files;
      ps.slice(1).forEach(function (p) { if (!isFolder(n[p])) n[p] = {}; n = n[p]; });
      return ps.join("/");
    };
    /** Saves a file into a folder (a received or downloaded one): { path }, or { bad: a word key } when there's no room. */
    s.add = function (folder, name, item) {
      if (!isFolder(node(folder))) return { bad: "devices.files.not_folder" };
      if ((item.size || 0) > s.usage(parts(folder)[0]).free) return { bad: "devices.files.no_room" };
      var dest = free(folder, name);
      node(folder)[dest] = copy(item);
      emit("file.add", { path: join(folder, dest), size: item.size || 0 });
      return { path: join(folder, dest) };
    };
    s.has = function (name) { return !!roots[name]; };
    s.get = node;
    s.parent = parent;
    s.base = base;
    s.isFolder = function (path) { return isFolder(node(path)); };
    s.size = function (path) { return size(node(path)); };
    /** How full a storage is, in MB: { total, used, free, system, trash, kinds: { image: MB ... } }. */
    s.usage = function (name) {
      var r = roots[name];
      if (!r) return null;
      var kinds = { image: 0, video: 0, audio: 0, doc: 0, apk: 0 };
      (function walk(n) {
        Object.keys(n).forEach(function (k) { if (isFolder(n[k])) walk(n[k]); else kinds[n[k].type] = (kinds[n[k].type] || 0) + (n[k].size || 0); });
      })(r.files);
      var inTrash = trash.filter(function (x) { return parts(x.from)[0] === name; }).reduce(function (t, x) { return t + size(x.item); }, 0);
      var appsMb = name === "internal" ? s.appsSize() : 0;
      var used = (r.system || 0) + appsMb + size(r.files) + inTrash;
      return { total: r.total, used: used, free: Math.max(0, r.total - used), system: r.system || 0, apps: appsMb, trash: inTrash, kinds: kinds };
    };
    /** What's in a folder: [{ name, path, type, size }], folders first. */
    s.list = function (path) {
      var f = node(path);
      if (!isFolder(f)) return [];
      return Object.keys(f).map(function (k) { return { name: k, path: join(path, k), type: f[k].type || "folder", size: size(f[k]) }; })
        .sort(function (a, b) {
          if ((a.type === "folder") !== (b.type === "folder")) return a.type === "folder" ? -1 : 1;
          return a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1;
        });
    };
    /** Every file of a kind, wherever it is. */
    s.ofType = function (type) {
      var out = [];
      Object.keys(roots).forEach(function (r) {
        (function walk(n, at) {
          Object.keys(n).forEach(function (k) {
            if (isFolder(n[k])) walk(n[k], join(at, k));
            else if (n[k].type === type) out.push({ name: k, path: join(at, k), type: type, size: n[k].size || 0 });
          });
        })(roots[r].files, r);
      });
      return out.sort(function (a, b) { return b.size - a.size; });
    };
    s.move = function (path, to) {
      var n = node(path), name = base(path);
      if (!n || !isFolder(node(to)) || parent(path) === to) return null;
      if (to === path || to.indexOf(path + "/") === 0) return "devices.files.into_itself";
      var r = parts(to)[0];
      if (parts(path)[0] !== r && size(n) > s.usage(r).free) return "devices.files.no_room";
      var dest = free(to, name);
      node(to)[dest] = n;
      delete node(parent(path))[name];
      emit("file.move", { from: path, to: join(to, dest) });
      return null;
    };
    s.copy = function (path, to) {
      var n = node(path);
      if (!n || !isFolder(node(to))) return null;
      if (to === path || to.indexOf(path + "/") === 0) return "devices.files.into_itself";
      if (size(n) > s.usage(parts(to)[0]).free) return "devices.files.no_room";
      var dest = free(to, base(path));
      node(to)[dest] = copy(n);
      emit("file.copy", { from: path, to: join(to, dest) });
      return null;
    };
    s.rename = function (path, name) {
      name = String(name).trim();
      var folder = parent(path), old = base(path), f = node(folder);
      if (!name || name === old) return name ? null : "devices.files.name_empty";
      if (/[\/\\:*?"<>|]/.test(name)) return "devices.files.name_chars";
      if (Object.prototype.hasOwnProperty.call(f, name)) return "devices.files.name_taken";
      var keep = {};
      Object.keys(f).forEach(function (k) { keep[k === old ? name : k] = f[k]; delete f[k]; });
      Object.keys(keep).forEach(function (k) { f[k] = keep[k]; });
      emit("file.rename", { from: path, to: join(folder, name), name: name });
      return null;
    };
    s.remove = function (path) {
      var n = node(path);
      if (!n) return;
      trash.push({ name: base(path), from: parent(path), item: n });
      delete node(parent(path))[base(path)];
      emit("file.delete", { path: path, size: size(n) });
    };
    s.trash = function () { return trash.map(function (x, i) { return { name: x.name, from: x.from, index: i, type: x.item.type || "folder", size: size(x.item) }; }); };
    s.restore = function (index) {
      var x = trash[index];
      if (!x) return;
      if (!node(x.from)) {                    // its folder is gone (or its SD card): back to the phone's own storage
        x.from = "internal";
      }
      var dest = free(x.from, x.name);
      node(x.from)[dest] = x.item;
      trash.splice(index, 1);
      emit("file.restore", { path: join(x.from, dest) });
    };
    s.emptyTrash = function () {
      var n = trash.length, mb = trash.reduce(function (t, x) { return t + size(x.item); }, 0);
      trash.splice(0, trash.length);
      emit("trash.empty", { count: n, size: mb });
    };
    s.eject = function () {
      if (!roots.sd) return;
      trash = trash.filter(function (x) { return parts(x.from)[0] !== "sd"; });
      delete roots.sd;
      emit("sd.eject", {});
    };
    /** For a lesson's state: how full each storage is, and every path. */
    s.summary = function () {
      var out = {};
      Object.keys(roots).forEach(function (r) {
        var u = s.usage(r), paths = [];
        (function walk(n, at) { Object.keys(n).forEach(function (k) { paths.push(join(at, k)); if (isFolder(n[k])) walk(n[k], join(at, k)); }); })(roots[r].files, r);
        out[r] = { total: u.total, used: u.used, free: u.free, paths: paths };
      });
      out.trash = trash.map(function (x) { return x.name; });
      return out;
    };
  };


  // A bar of how full a storage is.
  D.storageBar = function (h, t, u) {
    var pc = Math.min(100, Math.round(u.used / u.total * 100));
    return h("div", { "class": "egd-store-bar" + (pc >= 90 ? " egd-full" : ""), role: "img",
      "aria-label": t("devices.files.free_of", { free: D.size(u.free, t), total: D.size(u.total, t) }) },
      [h("span", { style: "width:" + pc + "%" })]);
  };

  // ------------------------------------------------------------------ Files

  D.registerApp({
    id: "files", name: "devices.app.files", icon: "folder", color: "#c98a2b",
    open: function (ctx, args) {
      var h = ctx.h, t = ctx.t, S = ctx.storage;
      // view: "home", "folder" (path), "category" (category), "trash", "pick" (moving or copying: pickPath)
      var view = "home", path = null, category = null, selected = [], picking = null, pickPath = null, renaming = null, opening = null;
      var history = [];
      var el = h("div", { "class": "egd-app egd-files-app" });

      function rootName(r) { return t(r === "sd" ? "devices.files.sd_card" : "devices.files.internal"); }
      function folderName(p) { var ps = parts(p); return ps.length === 1 ? rootName(ps[0]) : ps[ps.length - 1]; }
      function crumbs(p) {
        var ps = parts(p);
        return [rootName(ps[0])].concat(ps.slice(1)).join(" › ");
      }

      function goTo(v, extra, quiet) {
        history.push({ view: view, path: path, category: category });
        view = v; selected = []; renaming = null;
        if (v === "folder") path = extra;
        if (v === "category") category = extra;
        draw(); ctx.render();
        if (!quiet) ctx.emit("files.open", v === "folder" ? { path: extra } : v === "category" ? { category: extra } : { view: v });
      }

      // ------------------------------------------------------------ drawing

      function draw() {
        el.innerHTML = "";
        if (view === "folder" && !S.get(path)) { view = "home"; path = null; history = []; selected = []; }   // its SD card was ejected
        if (view === "pick") { drawPick(); return; }
        if (selected.length) el.appendChild(selectBar());
        else el.appendChild(h("div", { "class": "egd-bar" }, [h("h2", { tabindex: "-1", "data-focus": true,
          text: view === "home" ? t("devices.app.files") : view === "trash" ? t("devices.files.trash") :
                view === "category" ? t("devices.files.cat_" + category) : folderName(path) })]));
        var body = h("div", { "class": "egd-page egd-files-body" });
        if (view === "home") drawHome(body);
        else if (view === "trash") drawTrash(body);
        else {
          if (view === "folder") body.appendChild(h("p", { "class": "egd-files-crumbs", "data-target": "files-crumbs", text: crumbs(path) }));
          var items = view === "folder" ? S.list(path) : category === "download" ? S.list("internal/Download") : S.ofType(category);
          if (!items.length) body.appendChild(h("p", { "class": "egd-files-none", text: t("devices.files.folder_empty") }));
          var list = h("div", { "class": "egd-list", role: "list" });
          items.forEach(function (it) { list.appendChild(row(it)); });
          body.appendChild(list);
        }
        el.appendChild(body);
        if (selected.length) el.appendChild(actionBar());
        if (opening) el.appendChild(openSheet());
      }

      function drawHome(body) {
        body.appendChild(h("h3", { "class": "egd-files-head", text: t("devices.files.categories") }));
        var grid = h("div", { "class": "egd-files-cats" });
        CATEGORIES.forEach(function (c) {
          grid.appendChild(h("button", { type: "button", "class": "egd-files-cat", "data-target": "cat:" + c[0],
            onclick: function () { if (c[0] === "download") goTo("folder", "internal/Download"); else goTo("category", c[0]); } },
            [h("span", { html: ctx.icon(c[1]) }), h("span", { text: t("devices.files.cat_" + c[0]) })]));
        });
        body.appendChild(grid);
        body.appendChild(h("h3", { "class": "egd-files-head", text: t("devices.files.storage") }));
        ["internal", "sd"].forEach(function (r) {
          if (!S.has(r)) return;
          var u = S.usage(r);
          body.appendChild(h("button", { type: "button", "class": "egd-row egd-files-store", "data-target": "storage:" + r,
            onclick: function () { goTo("folder", r); } }, [
            h("span", { "class": "egd-row-icon", html: ctx.icon(r === "sd" ? "sd_card" : "phone_storage") }),
            h("span", { "class": "egd-row-text" }, [h("strong", { text: rootName(r) }),
              h("span", { text: t("devices.files.free_of", { free: D.size(u.free, t), total: D.size(u.total, t) }) }), D.storageBar(h, t, u)])
          ]));
        });
        var tr = S.trash();
        body.appendChild(h("button", { type: "button", "class": "egd-row egd-files-store", "data-target": "trash", onclick: function () { goTo("trash"); } }, [
          h("span", { "class": "egd-row-icon", html: ctx.icon("bin") }),
          h("span", { "class": "egd-row-text" }, [h("strong", { text: t("devices.files.trash") }),
            h("span", { text: tr.length ? t("devices.files.trash_has", { n: tr.length, size: D.size(tr.reduce(function (a, x) { return a + x.size; }, 0), t) }) : t("devices.files.trash_empty") })])
        ]));
      }

      function row(it) {
        var on = selected.indexOf(it.path) >= 0;
        var where = view === "category" && category !== "download" ? crumbs(S.parent(it.path)) + " · " : "";
        var sub = it.type === "folder" ? t("devices.files.items", { n: S.list(it.path).length }) : where + D.size(it.size, t);
        var kids = [h("span", { "class": "egd-row-icon egd-kind-" + it.type, html: ctx.icon(on ? "check" : KIND_ICON[it.type] || "file") })];
        if (renaming === it.path) {
          var input = h("input", { type: "text", "class": "egd-files-rename", "data-target": "rename", value: it.name, "aria-label": t("devices.files.rename_label"),
            autocomplete: "off", spellcheck: "false" });
          input.addEventListener("keydown", function (e) {
            if (e.key === "Enter") { e.preventDefault(); finishRename(it, input.value); }
            if (e.key === "Escape") { e.preventDefault(); renaming = null; draw(); ctx.render(); }
          });
          kids.push(h("span", { "class": "egd-row-text" }, [input]));
          kids.push(h("button", { type: "button", "class": "egd-text-btn", "data-target": "rename-ok", text: t("devices.pc.ok"), onclick: function () { finishRename(it, input.value); } }));
          setTimeout(function () { if (input.isConnected) { input.focus(); input.select(); } }, 0);
          return h("div", { "class": "egd-row egd-selected", role: "listitem" }, kids);
        }
        kids.push(h("span", { "class": "egd-row-text" }, [h("strong", { text: it.name }), h("span", { text: sub })]));
        var b = h("button", { type: "button", "class": "egd-row egd-files-item" + (on ? " egd-selected" : ""), role: "listitem",
          "data-target": "item:" + it.name, "aria-pressed": selected.length ? (on ? "true" : "false") : null }, kids);
        hold(b, function () { choose(it.path); }, function () {
          if (selected.length) { choose(it.path); return; }
          if (it.type === "folder") goTo("folder", it.path);
          // An install file opens the phone's installer (devices/apps/installer.js) when the scenario says what's in it.
          else if (it.type === "apk" && ctx.installer && S.get(it.path).app) ctx.installer.openPackage(S.get(it.path), "files", it.name);
          else openFile(it);
        });
        return b;
      }

      // Opening a file (scenario.openWith, apps/software.js): its default app opens it, or a sheet asks which.
      function openFile(it, ask) {
        var o = D.openers ? D.openers.forFile(ctx.scenario, it.name) : null;
        if (!o) { ctx.say(t("devices.files.opens_in_app", { name: it.name })); return; }
        if (o.program || !o.apps.length) {
          ctx.dialog(t(o.program ? (o.ext === "apk" ? "devices.files.install_blocked" : "devices.files.program_other") : "devices.files.no_app", { name: it.name }),
            [{ label: t("devices.pc.ok"), target: "dialog:ok" }]);
          ctx.emit("file.open", { path: it.path, "with": null, program: o.program });
          return;
        }
        if (o.use && !ask) { openIn(it, o.use); return; }
        opening = { path: it.path, name: it.name, ext: o.ext, apps: o.apps, app: null };
        selected = [];
        draw(); ctx.render();
        ctx.emit("openwith.open", { path: it.path });
      }
      function openIn(it, app) {
        opening = null; selected = [];
        draw();
        ctx.open(app, { path: it.path }, "files");
        ctx.emit("file.open", { path: it.path, "with": app });
      }
      function openSheet() {
        var o = opening;
        var list = h("div", { role: "radiogroup", "aria-label": t("devices.files.open_with") });
        o.apps.forEach(function (a) {
          list.appendChild(h("button", { type: "button", "class": "egd-row" + (o.app === a ? " egd-selected" : ""), role: "radio", "aria-checked": o.app === a ? "true" : "false",
            "data-target": "open-app:" + a, onclick: function () { o.app = a; draw(); ctx.render(); } },
            [h("span", { "class": "egd-row-icon", html: ctx.icon(D.apps[a].icon) }), h("span", { "class": "egd-row-text" }, [h("strong", { text: t(D.apps[a].name) })])]));
        });
        function go(always) {
          if (always) D.openers.setDefault(ctx, o.ext, o.app);
          openIn(o, o.app);
        }
        return h("div", { "class": "egd-sheet-wrap" }, [h("div", { "class": "egd-sheet", role: "dialog", "aria-label": t("devices.files.open_with") }, [
          h("h3", { tabindex: "-1", "data-focus": true, text: t("devices.files.open_name_with", { name: o.name }) }), list,
          h("div", { "class": "egd-sheet-buttons" }, [
            h("button", { type: "button", "class": "egd-upd-btn egd-upd-quiet", "data-target": "open-once", disabled: !o.app, text: t("devices.files.just_once"), onclick: function () { go(false); } }),
            h("button", { type: "button", "class": "egd-upd-btn", "data-target": "open-always", disabled: !o.app, text: t("devices.files.always"), onclick: function () { go(true); } })])])]);
      }

      // A tap, and a touch and hold (or a right-click).
      function hold(b, onHold, onTap) {
        var timer = null, held = false;
        b.addEventListener("pointerdown", function (e) {
          if (e.button !== 0) return;
          held = false;
          timer = setTimeout(function () { timer = null; held = true; onHold(); }, HOLD);
        });
        function cancel() { if (timer !== null) { clearTimeout(timer); timer = null; } }
        b.addEventListener("pointerup", cancel);
        b.addEventListener("pointerleave", cancel);
        b.addEventListener("pointercancel", cancel);
        b.addEventListener("contextmenu", function (e) { e.preventDefault(); cancel(); if (!held) { held = true; onHold(); } });
        b.addEventListener("click", function (e) { e.preventDefault(); if (held) { held = false; return; } onTap(); });
      }

      function choose(p) {
        var i = selected.indexOf(p);
        if (i >= 0) selected.splice(i, 1); else selected.push(p);
        draw(); ctx.render();
        if (i < 0) ctx.emit("file.select", { path: p });
      }

      function selectBar() {
        return h("div", { "class": "egd-bar egd-select-bar" }, [
          h("button", { type: "button", "class": "egd-icon-btn", "data-target": "select-cancel", "aria-label": t("devices.files.cancel_select"), html: ctx.icon("close"),
            onclick: function () { selected = []; draw(); ctx.render(); } }),
          h("h2", { tabindex: "-1", "data-focus": true, text: t("devices.files.selected", { n: selected.length }) })
        ]);
      }
      function actionBar() {
        function act(id, word, icon, fn, off) {
          return h("button", { type: "button", "class": "egd-files-act", "data-target": "act:" + id, disabled: !!off, onclick: fn },
            [h("span", { html: ctx.icon(icon) }), h("span", { text: t(word) })]);
        }
        return h("div", { "class": "egd-files-acts" }, [
          act("move", "devices.files.move", "arrow_forward", function () { startPick("move"); }),
          act("copy", "devices.files.copy", "file", function () { startPick("copy"); }),
          act("rename", "devices.files.rename", "notes", function () { renaming = selected[0]; selected = []; draw(); ctx.render(); }, selected.length !== 1),
          act("delete", "devices.files.delete", "bin", askDelete),
          ctx.scenario.openWith ? act("open-with", "devices.files.open_with", "apps", function () {
            openFile({ path: selected[0], name: S.base(selected[0]) }, true);
          }, selected.length !== 1 || S.isFolder(selected[0])) : null
        ]);
      }
      function finishRename(it, name) {
        var bad = S.rename(it.path, name);
        renaming = null;
        if (bad) ctx.dialog(t(bad, { name: String(name).trim() }), [{ label: t("devices.pc.ok"), target: "dialog:ok" }]);
        draw(); ctx.render();
      }
      function askDelete() {
        var n = selected.length;
        ctx.dialog(t("devices.files.delete_ask", { n: n }), [
          { label: t("devices.pc.cancel"), target: "dialog:cancel" },
          { label: t("devices.files.to_trash"), target: "dialog:ok", run: function () {
            selected.slice().forEach(function (p) { S.remove(p); });
            selected = []; draw(); ctx.render();
            ctx.say(t("devices.files.moved_to_trash", { n: n }));
          } }]);
      }

      // ------------------------------------------------------------ choosing where to move or copy

      function startPick(mode) { picking = mode; pickPath = null; history.push({ view: view, path: path, category: category, keep: true }); view = "pick"; draw(); ctx.render(); }
      function drawPick() {
        el.appendChild(h("div", { "class": "egd-bar" }, [
          h("button", { type: "button", "class": "egd-icon-btn", "data-target": "pick-cancel", "aria-label": t("devices.pc.cancel"), html: ctx.icon("close"),
            onclick: endPick }),
          h("h2", { tabindex: "-1", "data-focus": true, text: t(picking === "move" ? "devices.files.move_to" : "devices.files.copy_to") })]));
        var body = h("div", { "class": "egd-page egd-files-body" });
        var list = h("div", { "class": "egd-list", role: "list" });
        if (pickPath === null) {
          ["internal", "sd"].forEach(function (r) {
            if (!S.has(r)) return;
            var u = S.usage(r);
            list.appendChild(h("button", { type: "button", "class": "egd-row", "data-target": "pick:" + r, onclick: function () { pickPath = r; draw(); ctx.render(); } }, [
              h("span", { "class": "egd-row-icon", html: ctx.icon(r === "sd" ? "sd_card" : "phone_storage") }),
              h("span", { "class": "egd-row-text" }, [h("strong", { text: rootName(r) }), h("span", { text: t("devices.files.free_of", { free: D.size(u.free, t), total: D.size(u.total, t) }) })])]));
          });
        } else {
          body.appendChild(h("p", { "class": "egd-files-crumbs", text: crumbs(pickPath) }));
          S.list(pickPath).filter(function (it) { return it.type === "folder" && selected.indexOf(it.path) < 0; }).forEach(function (it) {
            list.appendChild(h("button", { type: "button", "class": "egd-row", "data-target": "pick:" + it.name, onclick: function () { pickPath = it.path; draw(); ctx.render(); } }, [
              h("span", { "class": "egd-row-icon", html: ctx.icon("folder") }), h("span", { "class": "egd-row-text" }, [h("strong", { text: it.name })])]));
          });
        }
        body.appendChild(list);
        el.appendChild(body);
        el.appendChild(h("div", { "class": "egd-files-acts" }, [
          h("button", { type: "button", "class": "egd-files-here", "data-target": "pick:here", disabled: pickPath === null,
            text: t(picking === "move" ? "devices.files.move_here" : "devices.files.copy_here"), onclick: finishPick })]));
      }
      function finishPick() {
        var to = pickPath, mode = picking, bad = null;
        selected.slice().forEach(function (p) { if (!bad) bad = mode === "move" ? S.move(p, to) : S.copy(p, to); });
        endPick();
        if (bad) ctx.dialog(t(bad), [{ label: t("devices.pc.ok"), target: "dialog:ok" }]);
        else ctx.say(t(mode === "move" ? "devices.files.moved" : "devices.files.copied", { n: 1 }));
      }
      function endPick() {
        var was = history.pop();
        view = was.view; path = was.path; category = was.category;
        picking = null; pickPath = null; selected = [];
        draw(); ctx.render();
      }

      // ------------------------------------------------------------ the Trash

      function drawTrash(body) {
        var items = S.trash();
        body.appendChild(h("p", { "class": "egd-files-note", text: t("devices.files.trash_note") }));
        if (!items.length) body.appendChild(h("p", { "class": "egd-files-none", text: t("devices.files.trash_empty") }));
        var list = h("div", { "class": "egd-list", role: "list" });
        items.forEach(function (it) {
          list.appendChild(h("div", { "class": "egd-row", role: "listitem" }, [
            h("span", { "class": "egd-row-icon egd-kind-" + it.type, html: ctx.icon(KIND_ICON[it.type] || "file") }),
            h("span", { "class": "egd-row-text" }, [h("strong", { text: it.name }), h("span", { text: D.size(it.size, t) })]),
            h("button", { type: "button", "class": "egd-text-btn", "data-target": "restore:" + it.name, text: t("devices.files.restore"),
              onclick: function () { S.restore(it.index); draw(); ctx.render(); } })]));
        });
        body.appendChild(list);
        if (items.length) body.appendChild(h("button", { type: "button", "class": "egd-files-here", "data-target": "trash-empty", text: t("devices.files.empty_trash"),
          onclick: function () {
            ctx.dialog(t("devices.files.empty_trash_ask"), [
              { label: t("devices.pc.cancel"), target: "dialog:cancel" },
              { label: t("devices.files.empty_trash"), target: "dialog:ok", run: function () { S.emptyTrash(); draw(); ctx.render(); } }]);
          } }));
      }

      function back() {
        if (opening) { opening = null; draw(); return true; }
        if (renaming) { renaming = null; draw(); return true; }
        if (view === "pick") { if (pickPath !== null) { pickPath = parts(pickPath).length > 1 ? S.parent(pickPath) : null; draw(); } else endPick(); return true; }
        if (selected.length) { selected = []; draw(); return true; }
        if (view === "folder" && parts(path).length > 1 && !(history.length && history[history.length - 1].view === "folder" &&
            history[history.length - 1].path === S.parent(path))) { path = S.parent(path); draw(); ctx.emit("files.open", { path: path, from: "back" }); return true; }
        if (!history.length) return false;
        var was = history.pop();
        view = was.view; path = was.path; category = was.category;
        draw();
        return true;
      }

      if (args && args.path) { view = "folder"; path = args.path; }
      S.watch(function () { draw(); });              // Settings can eject the SD card
      draw();
      return {
        el: el, back: back, redraw: draw,
        show: function (a) { if (a && a.path) goTo("folder", a.path, true); else draw(); },
        state: function () {
          return { view: view, path: path, category: category, selected: selected.slice(), picking: picking, pickPath: pickPath,
                   opening: opening ? { path: opening.path, app: opening.app } : null,
                   renaming: renaming, trash: S.trash().map(function (x) { return x.name; }),
                   items: view === "folder" ? S.list(path).map(function (i) { return i.name; }) : [] };
        }
      };
    }
  });
})();
