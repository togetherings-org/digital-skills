/*
  Edugame Devices: Files, the computer's file manager, and the Bin.
  Places on the left (Home, Documents, Pictures, Downloads, Bin), and Drives (the USB drive, with its Eject button,
  while one is plugged in); Back and Up; folders open with a double-click. The path at the top is the folder's
  address (/home/aminata/Documents): click it (or press Ctrl+L) to type one. Right-click menus, keys (F2, Delete,
  Ctrl+X, Ctrl+C, Ctrl+V), and dragging onto a folder, a drive, or the Bin (onto another drive copies, as computers do).
  Open it somewhere with pc.open("files", { place: "Documents" }) ("" is Home, "@bin" the Bin, "@usb" the USB drive).
  Events (from the pretend files): folder.create, file.rename, file.move, file.copy, file.delete, file.restore,
  bin.delete, bin.empty, drive.eject; and files.open {place, from}, files.select {path}, files.cut / files.copy {path}.
*/
(function () {
  "use strict";
  var D = window.EdugameDevices;
  var BIN = "@bin";
  var PLACES = [["", "home_folder", "devices.files.home"], ["Documents", "file", "devices.files.documents"],
    ["Pictures", "image", "devices.files.pictures"], ["Downloads", "download", "devices.files.downloads"], [BIN, "bin", "devices.app.bin"]];
  var TYPE_ICON = { folder: "folder", text: "file", image: "image", doc: "file", pdf: "pdf", setup: "setup", audio: "audio", video: "video", program: "app_file" };
  // A spreadsheet or a presentation has its program's own picture.
  function iconFor(it) {
    var ext = (/\.([a-z]+)$/i.exec(it.name || "") || [])[1], apps = D.desktopApps || {};
    var app = it.type === "doc" && ext && Object.keys(apps).filter(function (id) { return (apps[id].formats || []).indexOf(ext.toLowerCase()) >= 0; })[0];
    return app ? apps[app].icon : TYPE_ICON[it.type] || "file";
  }

  D.registerDesktopApp({ id: "bin", name: "devices.app.bin", icon: "bin", color: "#5f6368", menu: false, opens: { app: "files", args: { place: BIN } } });

  D.registerDesktopApp({
    id: "files", name: "devices.app.files", icon: "folder", color: "#c98a2b", width: 600, height: 380,
    open: function (ctx, args) {
      var h = ctx.h, t = ctx.t, fs = ctx.fs;
      var place = "", history = [], selected = null, renaming = null, clip = null, typing = false;
      var el = h("div", { "class": "egd-files", tabindex: "-1" });
      var side = h("nav", { "class": "egd-files-side" });
      var tools = h("div", { "class": "egd-files-tools" });
      var main = h("div", { "class": "egd-files-main", role: "list", "data-drop": "", "data-target": "files-main" });
      el.appendChild(tools);
      el.appendChild(h("div", { "class": "egd-files-split" }, [side, main]));

      function placeName(p) {
        for (var i = 0; i < PLACES.length; i++) if (PLACES[i][0] === p) return t(PLACES[i][2]);
        if (p === "@usb" && fs.usb()) return fs.usb().name;
        if (p === "@phone" && fs.phone()) return fs.phone().name;
        return fs.base(p);
      }
      // Paths in the learner's language: Home's own folders have their names in it, as on a real computer.
      function shownPath(p) {
        var text = fs.pathText(p), home = "/home/" + fs.user + "/";
        PLACES.forEach(function (pl) {
          if (pl[0] && pl[0].charAt(0) !== "@" && (text + "/").indexOf(home + pl[0] + "/") === 0) text = home + t(pl[2]) + text.slice(home.length + pl[0].length);
        });
        return text;
      }
      function typedPath(text) {
        var p = String(text).trim().replace(/\\/g, "/");
        var homes = ["/home/" + fs.user + "/", "~/"];
        PLACES.forEach(function (pl) {
          if (!pl[0] || pl[0].charAt(0) === "@") return;
          var name = t(pl[2]).toLowerCase();
          homes.forEach(function (hm) {
            var low = p.toLowerCase();
            if (low.indexOf(hm + name) === 0 && (low.length === (hm + name).length || low.charAt((hm + name).length) === "/"))
              p = p.slice(0, hm.length) + pl[0] + p.slice(hm.length + name.length);
          });
        });
        var at = fs.fromText(p);
        return at === null ? fs.fromText(text) : at;
      }
      function pathText() { return place === BIN ? t("devices.app.bin") : shownPath(place); }
      function onUsb() { return fs.driveOf(place) === "usb"; }

      function go(p, quiet, from) {
        if (p === place) return;
        if (p !== BIN && !fs.isFolder(p) && p !== "") return;
        history.push(place);
        place = p; selected = null; renaming = null; typing = false;
        draw();
        if (!quiet) ctx.emit("files.open", { place: p, from: from || "click" });
        ctx.render();
      }
      function back() {
        if (!history.length) return;
        place = history.pop(); selected = null; renaming = null;
        if (place !== BIN && place !== "" && !fs.isFolder(place)) place = "";
        draw(); ctx.render();
        ctx.emit("files.open", { place: place, from: "back" });
      }
      function up() { if (place !== "" && place !== BIN && !topOfDrive()) go(fs.parent(place)); }
      function topOfDrive() { return place === "@usb" || place === "@phone"; }
      // Typing a path: Enter goes there, Escape stops.
      function typePath() {
        if (place === BIN) return;
        typing = true; draw(); ctx.render();
      }
      function eject() {
        if (onUsb()) { history = []; place = ""; }
        fs.eject();
        ctx.dialog({ text: t("devices.files.ejected"), buttons: [{ label: t("devices.pc.ok"), target: "dialog:ok", main: true }] });
      }

      function problem(key, name) {
        ctx.dialog({ text: t(key, { name: name }), buttons: [{ label: t("devices.pc.ok"), target: "dialog:ok", main: true }] });
      }

      // ------------------------------------------------------------ drawing

      function draw() {
        if (place !== "" && place !== BIN && !fs.isFolder(place)) { place = ""; history = []; selected = null; }       // its drive has gone
        var had = el.contains(document.activeElement);       // keys keep working in Files after it redraws
        tools.innerHTML = "";
        tools.appendChild(h("button", { type: "button", "class": "egd-tool", "data-target": "files-back", "aria-label": t("devices.files.back"),
          disabled: !history.length, html: ctx.icon("arrow_back"), onclick: back }));
        tools.appendChild(h("button", { type: "button", "class": "egd-tool", "data-target": "files-up", "aria-label": t("devices.files.up"),
          disabled: place === "" || place === BIN || topOfDrive(), html: ctx.icon("up"), onclick: up }));
        if (typing) {
          var field = h("input", { type: "text", "class": "egd-files-path egd-files-path-field", "data-target": "files-path", value: pathText(),
            "aria-label": t("devices.files.path_label"), autocomplete: "off", spellcheck: "false" });
          var stop = false;
          field.addEventListener("keydown", function (e) {
            e.stopPropagation();
            if (e.key === "Enter") {
              e.preventDefault();
              var to = typedPath(field.value);
              if (to === null) { stop = true; typing = false; draw(); ctx.render(); problem("devices.files.no_path", field.value.trim()); return; }
              stop = true;
              if (to === place) { typing = false; draw(); ctx.render(); ctx.emit("files.open", { place: to, from: "path" }); }
              else go(to, false, "path");
            }
            if (e.key === "Escape") { e.preventDefault(); stop = true; typing = false; draw(); ctx.render(); }
          });
          field.addEventListener("blur", function () { setTimeout(function () { if (!stop && typing) { typing = false; draw(); ctx.render(); } }, 0); });
          tools.appendChild(field);
        } else {
          tools.appendChild(h("button", { type: "button", "class": "egd-files-path", "data-target": "files-path", text: pathText(),
            title: t("devices.files.path_label"), "aria-label": t("devices.files.path_label") + ": " + pathText(), disabled: place === BIN, onclick: typePath }));
        }
        if (place === BIN) {
          tools.appendChild(h("button", { type: "button", "class": "egd-tool egd-tool-text", "data-target": "files-empty-bin",
            disabled: !fs.bin().length, text: t("devices.files.empty_bin"), onclick: askEmpty }));
        } else {
          tools.appendChild(h("button", { type: "button", "class": "egd-tool egd-tool-text", "data-target": "files-new-folder",
            text: t("devices.files.new_folder_button"), onclick: newFolder }));
        }

        side.innerHTML = "";
        side.setAttribute("aria-label", t("devices.files.places"));
        PLACES.forEach(function (p) {
          side.appendChild(h("button", { type: "button", "class": "egd-place" + (place === p[0] ? " egd-on" : ""), "data-target": "place:" + (p[0] || "Home"),
            "data-drop": p[0], "aria-current": place === p[0] ? "true" : null, onclick: function () { go(p[0]); } },
            [h("span", { html: ctx.icon(p[1]) }), h("span", { text: t(p[2]) })]));
        });
        var usb = fs.usb();
        var phone = fs.phone();
        if (usb || phone) side.appendChild(h("p", { "class": "egd-files-side-head", text: t("devices.files.drives") }));
        if (phone) side.appendChild(h("button", { type: "button", "class": "egd-place" + (place === "@phone" ? " egd-on" : ""), "data-target": "place:phone", "data-drop": "@phone",
          "aria-current": place === "@phone" ? "true" : null, onclick: function () { go("@phone"); } }, [h("span", { html: ctx.icon("phone_storage") }), h("span", { text: phone.name })]));
        if (usb) {
          side.appendChild(h("div", { "class": "egd-place-row" }, [
            h("button", { type: "button", "class": "egd-place" + (onUsb() && place === "@usb" ? " egd-on" : ""), "data-target": "place:usb", "data-drop": "@usb",
              "aria-current": place === "@usb" ? "true" : null, onclick: function () { go("@usb"); } },
              [h("span", { html: ctx.icon("usb") }), h("span", { text: usb.name })]),
            h("button", { type: "button", "class": "egd-tool egd-eject", "data-target": "eject:usb", "aria-label": t("devices.files.eject", { name: usb.name }),
              title: t("devices.files.eject", { name: usb.name }), html: ctx.icon("eject"), onclick: eject })
          ]));
        }

        main.innerHTML = "";
        main.setAttribute("aria-label", pathText());
        main.setAttribute("data-drop", place === BIN ? BIN : place);
        var items = place === BIN ? fs.bin().map(function (b) { return { name: b.name, type: b.type, bin: b.index, from: b.from }; }) : fs.list(place);
        if (!items.length) main.appendChild(h("p", { "class": "egd-files-empty", text: t(place === BIN ? "devices.files.bin_empty" : "devices.files.folder_empty") }));
        items.forEach(function (it) { main.appendChild(item(it)); });
        var input = main.querySelector(".egd-files-rename");
        var pathField = tools.querySelector(".egd-files-path-field");
        if (pathField && el.isConnected) { pathField.focus(); pathField.select(); }
        else if (input && el.isConnected) { input.focus(); input.select(); }       // renaming comes after a tap or a key
        else if (had && !el.contains(document.activeElement)) {
          var same = selected !== null && main.querySelector('[data-key="' + String(selected).replace(/"/g, '\\"') + '"]');
          (same || el).focus();
        }
      }

      function item(it) {
        var key = it.bin !== undefined ? "bin:" + it.bin : it.path;
        var kids = [h("span", { "class": "egd-files-icon egd-type-" + it.type, html: ctx.icon(iconFor(it)) })];
        if (renaming === key) {
          var input = h("input", { type: "text", "class": "egd-files-rename", "data-target": "rename", value: it.name,
            "aria-label": t("devices.files.rename_label"), autocomplete: "off", spellcheck: "false" });
          var done = false;
          var finish = function (keep) {
            if (done) return;
            done = true;
            renaming = null;
            if (keep) {
              var bad = fs.rename(it.path, input.value);
              if (bad) { draw(); ctx.render(); problem(bad, input.value.trim()); return; }   // the old name stays
              if (input.value.trim() === it.name) { draw(); ctx.render(); }
            } else { draw(); ctx.render(); }
            focusItem(fs.join(place, input.value.trim()));
          };
          input.addEventListener("keydown", function (e) {
            e.stopPropagation();
            if (e.key === "Enter") { e.preventDefault(); finish(true); }
            if (e.key === "Escape") { e.preventDefault(); finish(false); }
          });
          input.addEventListener("blur", function () { setTimeout(function () { finish(true); }, 0); });
          input.addEventListener("click", function (e) { e.stopPropagation(); });
          input.addEventListener("dblclick", function (e) { e.stopPropagation(); });
          kids.push(input);
          return h("div", { "class": "egd-files-item egd-selected", role: "listitem" }, kids);
        }
        // Home's own folders show their names in the learner's language.
        kids.push(h("span", { "class": "egd-files-name", text: place === "" && it.bin === undefined ? placeName(it.path) : shownName(it) }));
        if (it.bin !== undefined) kids.push(h("span", { "class": "egd-files-from", text: t("devices.files.was_in", { place: placeName(it.from) }) }));
        var b = h("button", { type: "button", "class": "egd-files-item" + (selected === key ? " egd-selected" : "") + (clip && clip.mode === "cut" && clip.path === it.path ? " egd-cut" : ""),
          role: "listitem", "data-target": (it.bin !== undefined ? "bin-item:" : "item:") + it.name, "data-key": key,
          "data-drop": it.type === "folder" && it.bin === undefined ? it.path : null, "aria-pressed": selected === key ? "true" : "false" }, kids);
        ctx.bindItem(b, {
          select: function () { select(key); },
          open: function () { if (it.bin === undefined) openItem(it); },
          menu: function (x, y) { select(key); itemMenu(it, x, y); }
        });
        if (it.bin === undefined) drag(b, it);
        return b;
      }

      function select(key) {
        selected = key;
        Array.prototype.forEach.call(main.querySelectorAll("[data-key]"), function (b) {
          var on = b.getAttribute("data-key") === key;
          b.classList.toggle("egd-selected", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
        });
        ctx.emit("files.select", { path: key });
      }
      function focusItem(path) {
        setTimeout(function () {
          var b = main.querySelector('[data-key="' + String(path).replace(/"/g, '\\"') + '"]');
          if (b) { selected = path; b.classList.add("egd-selected"); b.focus(); }
        }, 0);
      }

      // ------------------------------------------------------------ what you can do

      // Files' extensions can be hidden, as some computers do (Settings' showExt; the folder's right-click menu).
      function shownName(it) { return it.type !== "folder" && ctx.settings().showExt === false && D.withoutExtension ? D.withoutExtension(it.name) : it.name; }
      function openItem(it) {
        if (it.type === "folder") { go(it.path); return; }
        var o = D.openers ? D.openers.forFile(ctx.scenario, it.name) : null;       // scenario.openWith (apps/software.js)
        if (o && (o.program || !o.apps.length)) {
          problem(o.program ? "devices.files.program_other" : "devices.files.no_program", it.name);
          ctx.emit("file.open", { path: it.path, "with": null, program: o.program });
          return;
        }
        if (o) { openIn(it, o.use || o.apps[0]); return; }
        if (it.type === "text") { ctx.open("notes", { path: it.path }, "files"); return; }
        if (it.type === "image") { ctx.open("photos", { path: it.path }, "files"); return; }
        var needs = fs.get(it.path).needs;          // { type: "doc", needs: "tables" }: only that program opens it
        if (needs && ctx.programs.has(needs)) { ctx.open(needs, { path: it.path }, "files"); return; }
        if (it.type === "pdf") { ctx.open("pdf", { path: it.path }, "files"); return; }
        if (it.type === "setup") {              // an installer asks for permission first (apps/desktop-programs.js)
          var x = fs.get(it.path);
          ctx.admin({ name: it.name, maker: x.maker || null, yes: function () { ctx.open("installer", { program: x.program, name: it.name, extras: x.extras }, "files"); } });
          return;
        }
        var n = fs.get(it.path);           // a document with a format opens in the app for it (Faya Writer, Faya Sheets)
        var app = it.type === "doc" && n && n.format ? Object.keys(D.desktopApps || {}).filter(function (id) { return (D.desktopApps[id].formats || []).indexOf(n.format) >= 0; })[0] : null;
        if (app) { ctx.open(app, { path: it.path }, "files"); return; }
        problem("devices.files.no_program", it.name);
      }
      function openIn(it, app) {
        ctx.open(app, { path: it.path }, "files");
        ctx.emit("file.open", { path: it.path, "with": app });
      }
      // Open with: the apps that can open this kind of file, and a box to always use the one chosen.
      function openWith(it) {
        var o = D.openers.forFile(ctx.scenario, it.name), always = false, app = o.use || o.apps[0];
        if (o.program || !o.apps.length) { openItem(it); return; }
        var box = h("div", { "class": "egd-openwith" });
        function drawBox() {
          box.innerHTML = "";
          var list = h("div", { "class": "egd-openwith", role: "radiogroup", "aria-label": t("devices.files.open_with") });
          o.apps.forEach(function (a) {
            list.appendChild(h("button", { type: "button", role: "radio", "aria-checked": app === a ? "true" : "false", "data-target": "open-app:" + a,
              onclick: function () { app = a; drawBox(); box.querySelector('[data-target="open-app:' + a + '"]').focus(); } },
              [h("span", { html: ctx.icon(D.desktopApps[a].icon) }), h("span", { text: t(D.desktopApps[a].name) })]));
          });
          box.appendChild(list);
          box.appendChild(h("button", { type: "button", role: "checkbox", "aria-checked": always ? "true" : "false", "data-target": "open-always",
            onclick: function () { always = !always; drawBox(); box.querySelector('[data-target="open-always"]').focus(); } },
            [h("span", { "class": "egd-openwith-box", html: always ? ctx.icon("check") : "" }), h("span", { text: t("devices.files.always_ext", { ext: "." + o.ext }) })]));
          choice = { path: it.path, app: app, always: always };
          ctx.render();
        }
        drawBox();
        ctx.dialog({ text: t("devices.files.open_name_with", { name: it.name }), body: box, buttons: [
          { label: t("devices.pc.cancel"), target: "dialog:cancel", run: function () { choice = null; } },
          { label: t("devices.pc.open"), target: "dialog:open", main: true, run: function () {
            choice = null;
            if (always) D.openers.setDefault(ctx, o.ext, app);
            openIn(it, app);
          } }] });
        ctx.emit("openwith.open", { path: it.path });
      }
      var choice = null;
      function newFolder() {
        if (place === BIN) return;
        var path = fs.newFolder(place, t("devices.files.new_folder"));
        renaming = path; selected = path;
        draw(); ctx.render();
      }
      function rename(it) { renaming = it.path; selected = it.path; draw(); ctx.render(); }
      function toBin(it) { fs.remove(it.path); selected = null; ctx.say(t("devices.files.moved_to_bin", { name: it.name })); }
      function cut(it, mode) {
        clip = { mode: mode, path: it.path };
        ctx.emit(mode === "cut" ? "files.cut" : "files.copy", { path: it.path });
        draw(); ctx.render();
      }
      function paste() {
        if (!clip || place === BIN) return;
        if (!fs.exists(clip.path)) { clip = null; return; }
        var bad = clip.mode === "cut" ? fs.move(clip.path, place) : fs.copy(clip.path, place);
        if (bad) { problem(bad, fs.base(clip.path)); return; }
        if (clip.mode === "cut") clip = null;
        draw(); ctx.render();
      }
      function askEmpty() {
        ctx.dialog({ text: t("devices.files.empty_ask"), buttons: [
          { label: t("devices.pc.cancel"), target: "dialog:cancel" },
          { label: t("devices.files.empty_bin"), target: "dialog:empty", main: true, run: function () { fs.emptyBin(); } }] });
      }

      function itemMenu(it, x, y) {
        if (it.bin !== undefined) {
          ctx.menu(x, y, "bin-item", [
            { label: t("devices.files.restore"), target: "ctx:restore", run: function () { fs.restore(it.bin); } },
            { label: t("devices.files.delete_forever"), target: "ctx:delete-forever", run: function () {
              ctx.dialog({ text: t("devices.files.forever_ask", { name: it.name }), buttons: [
                { label: t("devices.pc.cancel"), target: "dialog:cancel" },
                { label: t("devices.files.delete_forever"), target: "dialog:delete", main: true, run: function () { fs.forget(it.bin); } }] });
            } }]);
          return;
        }
        ctx.menu(x, y, "item", [
          { label: t("devices.pc.open"), target: "ctx:open", run: function () { openItem(it); } }
        ].concat(ctx.scenario.openWith && it.type !== "folder" ? [{ label: t("devices.files.open_with"), target: "ctx:open-with", run: function () { openWith(it); } }] : []).concat([
          "-",
          { label: t("devices.files.cut"), target: "ctx:cut", run: function () { cut(it, "cut"); } },
          { label: t("devices.files.copy"), target: "ctx:copy", run: function () { cut(it, "copy"); } },
          { label: t("devices.files.rename"), target: "ctx:rename", run: function () { rename(it); } },
          "-",
          { label: t("devices.files.to_bin"), target: "ctx:to-bin", run: function () { toBin(it); } }
        ]));
      }
      ctx.bindItem(main, {
        menu: function (x, y, e) {
          if (e && e.target && e.target.closest && e.target.closest(".egd-files-item")) return;
          if (place === BIN) return;
          ctx.menu(x, y, "folder", [
            { label: t("devices.files.new_folder_button"), target: "ctx:new-folder", run: newFolder },
            { label: t("devices.files.paste"), target: "ctx:paste", disabled: !clip, run: paste }
          ].concat(ctx.scenario.openWith ? ["-", { label: t(ctx.settings().showExt === false ? "devices.files.show_ext" : "devices.files.hide_ext"), target: "ctx:extensions",
            run: function () { ctx.set("showExt", ctx.settings().showExt === false); } }] : []));
        }
      });
      main.addEventListener("click", function (e) { if (e.target === main && selected !== null) select(null); });

      // Keys, as on most computers.
      el.addEventListener("keydown", function (e) {
        if (e.target.tagName === "INPUT") return;
        var it = currentItem();
        var ctrl = e.ctrlKey || e.metaKey, k = (e.key || "").toLowerCase();
        if (e.key === "F2" && it && it.bin === undefined) { e.preventDefault(); rename(it); }
        else if (e.key === "Delete" && it && it.bin === undefined) { e.preventDefault(); toBin(it); }
        else if (ctrl && k === "x" && it && it.bin === undefined) { e.preventDefault(); cut(it, "cut"); }
        else if (ctrl && k === "c" && it && it.bin === undefined) { e.preventDefault(); cut(it, "copy"); }
        else if (ctrl && k === "v") { e.preventDefault(); paste(); }
        else if (e.key === "Backspace" || (e.altKey && e.key === "ArrowLeft")) { e.preventDefault(); back(); }
        else if (e.altKey && e.key === "ArrowUp") { e.preventDefault(); up(); }
        else if (ctrl && k === "l") { e.preventDefault(); typePath(); }
      });
      function currentItem() {
        if (selected === null) return null;
        if (String(selected).indexOf("bin:") === 0) { var i = +String(selected).slice(4); return { bin: i }; }
        if (!fs.exists(selected)) return null;
        var n = fs.get(selected);
        return { name: fs.base(selected), path: selected, type: n.type || "folder" };
      }

      // ------------------------------------------------------------ dragging onto a folder, or the Bin

      // The pointer may leave the item before it moves far enough to start, so the window follows it.
      function drag(b, it) {
        b.addEventListener("pointerdown", function (e) {
          if (e.button !== 0 || e.pointerType === "touch") return;
          var x0 = e.clientX, y0 = e.clientY, ghost = null, over = null;
          function move(ev) {
            if (!ghost) {
              if (Math.abs(ev.clientX - x0) + Math.abs(ev.clientY - y0) < 8) return;
              ghost = h("div", { "class": "egd-files-ghost" }, [h("span", { html: ctx.icon(iconFor(it)) }), h("span", { text: it.name })]);
              document.body.appendChild(ghost);
            }
            ev.preventDefault();
            ghost.style.left = ev.clientX + 8 + "px";
            ghost.style.top = ev.clientY + 8 + "px";
            var under = document.elementFromPoint(ev.clientX, ev.clientY);
            var drop = under && under.closest ? under.closest("[data-drop]") : null;
            if (drop && (!el.contains(drop) || drop.getAttribute("data-drop") === it.path)) drop = null;
            if (over && over !== drop) over.classList.remove("egd-drop-over");
            over = drop;
            if (over) over.classList.add("egd-drop-over");
          }
          function up(ev) {
            window.removeEventListener("pointermove", move, true);
            window.removeEventListener("pointerup", up, true);
            window.removeEventListener("pointercancel", up, true);
            if (!ghost) return;
            ghost.parentNode.removeChild(ghost);
            if (over) over.classList.remove("egd-drop-over");
            var stop = function (e2) { e2.stopPropagation(); e2.preventDefault(); };
            window.addEventListener("click", stop, true);          // the drop isn't a click
            setTimeout(function () { window.removeEventListener("click", stop, true); }, 0);
            if (!over || ev.type === "pointercancel") return;
            var to = over.getAttribute("data-drop");
            if (to === BIN) { toBin(it); return; }
            if (to === fs.parent(it.path)) return;
            // Onto another drive, a computer copies: the first stays where it was.
            var bad = fs.driveOf(to) !== fs.driveOf(it.path) ? fs.copy(it.path, to) : fs.move(it.path, to);
            if (bad) problem(bad, it.name);
          }
          window.addEventListener("pointermove", move, true);
          window.addEventListener("pointerup", up, true);
          window.addEventListener("pointercancel", up, true);
        });
      }

      function show(a) { if (a && a.place !== undefined) go(a.place, false); }
      if (args && args.place !== undefined) place = args.place;
      draw();
      return {
        el: el, show: show, redraw: draw,
        title: function () { return place === BIN ? t("devices.app.bin") : placeName(place) || t("devices.files.home"); },
        state: function () {
          return { place: place, path: place === BIN ? null : shownPath(place), typing: typing, usb: !!fs.usb(),
                   selected: selected, renaming: renaming, clipboard: clip ? clip.mode : null, opening: choice,
                   items: place === BIN ? fs.bin().map(function (b) { return b.name; }) : fs.list(place).map(function (i) { return i.name; }) };
        }
      };
    }
  });
})();
