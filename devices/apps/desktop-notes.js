/*
  Edugame Devices: the computer's small apps. Notes (write and save text files), Photos (look at a picture),
  Settings (background and dark theme), and games that are only there to find and open.
  Notes: pc.open("notes", { path: "Documents/Price list" }); a new note is saved in Documents. Ctrl+S saves.
  pc.open("notes", { path, before: "..." }): the note as if it had just been changed from those words (Undo brings them
  back). With scenario.printers it has a Print button.
  Events: note.save {path}, note.type, and setting.change (from the computer).
*/
(function () {
  "use strict";
  var D = window.EdugameDevices;

  D.registerDesktopApp({
    id: "notes", name: "devices.app.notes", icon: "notes", color: "#3949ab", width: 480, height: 320,
    open: function (ctx, args) {
      var h = ctx.h, t = ctx.t, fs = ctx.fs;
      var path = null, saved = "", typed = false, asking = false;
      var area = h("textarea", { "class": "egd-notes-text", "data-target": "note-text", "aria-label": t("devices.notes.text"), spellcheck: "false" });
      var el = h("div", { "class": "egd-notes-app" }, [
        h("div", { "class": "egd-files-tools" }, [
          h("button", { type: "button", "class": "egd-tool egd-tool-text", "data-target": "notes-new", text: t("devices.notes.new"), onclick: function () { load(null); area.focus(); } }),
          h("button", { type: "button", "class": "egd-tool egd-tool-text", "data-target": "notes-save", text: t("devices.notes.save"), onclick: function () { save(); } }),
          ctx.print && ctx.print.on() ? h("button", { type: "button", "class": "egd-tool egd-tool-text", "data-target": "notes-print", text: t("devices.print.print"), onclick: function () { ctx.print.open(printable()); } }) : null
        ]),
        area
      ]);
      area.addEventListener("input", function () {
        if (!typed) { typed = true; ctx.emit("note.type"); }
        ctx.render();
      });
      area.addEventListener("keydown", function (e) {
        if ((e.ctrlKey || e.metaKey) && (e.key || "").toLowerCase() === "s") { e.preventDefault(); save(); }
      });

      // As it prints: a line of three dashes starts a new page.
      function printable() { return { name: name(), pages: area.value.split(/\n---\n/) }; }
      function dirty() { return area.value !== saved; }
      function name() { return path ? fs.base(path) : t("devices.notes.untitled"); }

      function load(p) {
        var n = p ? fs.get(p) : null;
        path = n && n.type === "text" ? p : null;
        saved = path ? n.text || "" : "";
        area.value = saved;
        typed = false;
        ctx.render();
      }

      /** Saves; a new note asks for a name, and goes in Documents. then() runs once it's saved. */
      function save(then) {
        if (path && fs.exists(path)) {
          fs.write(fs.parent(path), fs.base(path), area.value);
          saved = area.value;
          ctx.emit("note.save", { path: path });
          ctx.render();
          if (then) then();
          return;
        }
        ask("", null, then);
      }
      function ask(value, error, then) {
        asking = true;
        ctx.dialog({
          text: t("devices.notes.save_where"),
          field: { label: t("devices.notes.name"), value: value, target: "save-name", error: error ? t(error) : null },
          buttons: [
            { label: t("devices.pc.cancel"), target: "dialog:cancel", run: function () { asking = false; ctx.render(); } },
            { label: t("devices.notes.save"), target: "dialog:save", main: true, run: function (v) {
              asking = false;
              v = String(v || "").trim();
              var bad = fs.badName("Documents", v);
              var existing = fs.find("Documents", v);
              if (bad && !(bad === "devices.files.name_taken" && existing && fs.get(existing).type === "text")) { ask(v, bad, then); return; }
              if (!fs.exists("Documents")) fs.makePath("Documents");
              path = fs.write("Documents", v, area.value);
              saved = area.value;
              ctx.emit("note.save", { path: path });
              ctx.render();
              if (then) then();
            } }
          ]
        });
      }

      load(args && args.path);
      if (args && args.before !== undefined && ctx.keyboard) ctx.keyboard.before(area, args.before);
      if (args && args.caret !== undefined) area.setSelectionRange(args.caret, args.caret);
      return {
        el: el, printable: printable,
        show: function (a) { if (a && a.path && a.path !== path) load(a.path); },
        title: function () { return (dirty() ? "• " : "") + name() + " – " + t("devices.app.notes"); },
        redraw: function () { if (path && !fs.exists(path)) path = null; },
        // Closing with changes not saved asks first.
        close: function () {
          if (!dirty()) return true;
          ctx.dialog({ text: t("devices.notes.unsaved", { name: name() }), buttons: [
            { label: t("devices.pc.cancel"), target: "dialog:cancel" },
            { label: t("devices.notes.dont_save"), target: "dialog:dont-save", run: function () { saved = area.value; ctx.closeMe(); } },
            { label: t("devices.notes.save"), target: "dialog:save", main: true, run: function () { save(function () { ctx.closeMe(); }); } }] });
          return false;
        },
        state: function () { return { path: path, length: area.value.length, text: area.value, dirty: dirty(), asking: asking, from: area.selectionStart, to: area.selectionEnd }; }
      };
    }
  });

  // A made-up picture for each image file: sky, sun, hills, and a river, in colours from its name.
  function scene(name) {
    var n = 0;
    for (var i = 0; i < name.length; i++) n = (n * 31 + name.charCodeAt(i)) % 997;
    var skies = ["#8fd0ff", "#ffb36b", "#b9e6c9", "#d7c4ff"], hills = ["#2e8b57", "#6b8e23", "#3c7a4f", "#8a6d3b"];
    return '<svg viewBox="0 0 160 100" role="img" aria-hidden="true"><rect width="160" height="100" fill="' + skies[n % 4] + '"/>' +
      '<circle cx="' + (30 + n % 100) + '" cy="25" r="12" fill="#ffd23f"/>' +
      '<path d="M0 70 Q40 ' + (35 + n % 20) + ' 80 65 T160 60 V100 H0z" fill="' + hills[n % 4] + '"/>' +
      '<path d="M0 88 Q60 78 160 90 V100 H0z" fill="#2f86c9"/></svg>';
  }
  // A screenshot: the desktop with its windows, small.
  function shotOf(s) {
    return '<svg viewBox="0 0 160 100" role="img" aria-hidden="true"><rect width="160" height="100" fill="' + s.background + '"/>' + s.windows.map(function (w) {
      var x = w[0] * 160, y = w[1] * 92, ww = w[2] * 160, hh = w[3] * 92;
      return '<rect x="' + x + '" y="' + y + '" width="' + ww + '" height="' + hh + '" rx="1.5" fill="#fff" stroke="#333" stroke-width=".5"/><rect x="' + x + '" y="' + y + '" width="' + ww + '" height="6" rx="1.5" fill="#b9cdf0"/>' +
        '<path d="M' + (x + 5) + " " + (y + 14) + "h" + ww * 0.6 + "M" + (x + 5) + " " + (y + 20) + "h" + ww * 0.7 + '" stroke="#777" stroke-width="1.5"/>';
    }).join("") + '<rect y="92" width="160" height="8" fill="#15171a"/><rect x="3" y="93.5" width="5" height="5" rx="1" fill="#fff"/></svg>';
  }
  D.registerDesktopApp({
    id: "photos", name: "devices.app.photos", icon: "image", color: "#a1421f", width: 420, height: 320,
    open: function (ctx, args) {
      var h = ctx.h, t = ctx.t, path = null;
      var el = h("div", { "class": "egd-photos" });
      function draw() {
        el.innerHTML = "";
        if (!path || !ctx.fs.exists(path)) { el.appendChild(h("p", { "class": "egd-files-empty", text: t("devices.photos.none") })); return; }
        var n = ctx.fs.get(path);
        el.appendChild(h("div", { "class": "egd-photo", html: n.svg || (n.shot ? shotOf(n.shot) : (D.pictures && D.pictures[n.art]) || scene(ctx.fs.base(path))) }));
      }
      function show(a) { path = a && a.path ? a.path : path; draw(); }
      show(args);
      return { el: el, show: show, redraw: draw, printable: function () { return path ? { name: ctx.fs.base(path), pages: [""] } : null; },
        title: function () { return (path ? ctx.fs.base(path) + " – " : "") + t("devices.app.photos"); },
        state: function () { return { path: path }; } };
    }
  });

  var BACKGROUNDS = [["blue", "#1d4e74"], ["green", "#1f5b3a"], ["sunset", "#7a3b1d"]];
  D.registerDesktopApp({
    id: "settings", name: "devices.app.settings", icon: "settings", color: "#4a5568", width: 460, height: 470,
    open: function (ctx) {
      var h = ctx.h, t = ctx.t;
      var el = h("div", { "class": "egd-pc-settings" });
      function draw() {
        var s = ctx.settings();
        el.innerHTML = "";
        el.appendChild(h("h3", { text: t("devices.pc.background") }));
        var row = h("div", { "class": "egd-swatches", role: "radiogroup", "aria-label": t("devices.pc.background") });
        BACKGROUNDS.forEach(function (b) {
          var on = s.background === b[0];
          row.appendChild(h("button", { type: "button", role: "radio", "aria-checked": on ? "true" : "false", "class": "egd-swatch" + (on ? " egd-on" : ""),
            "data-target": "bg:" + b[0], onclick: function () { ctx.set("background", b[0]); } },
            [h("span", { "class": "egd-swatch-colour", style: "background:" + b[1] }), h("span", { text: t("devices.pc.bg_" + b[0]) })]));
        });
        el.appendChild(row);
        el.appendChild(h("h3", { text: t("devices.settings.display") }));
        el.appendChild(slider("brightness", "devices.settings.brightness", "sun", 0, 100, s));
        el.appendChild(choice("scale", "devices.pc.scale", [100, 125, 150], s, function (v) { return v + " %"; }));
        el.appendChild(toggle("nightLight", "devices.pc.nightLight", s));
        el.appendChild(h("button", { type: "button", "class": "egd-pc-toggle", role: "switch", "aria-checked": s.dark ? "true" : "false",
          "data-target": "toggle:dark", onclick: function () { ctx.set("dark", !ctx.settings().dark); } },
          [h("span", { text: t("devices.tile.dark") }), h("span", { "class": "egd-switch" + (s.dark ? " egd-on" : ""), "aria-hidden": "true" })]));
        el.appendChild(h("h3", { text: t("devices.settings.sound") }));
        el.appendChild(slider("volume", "devices.pc.volume", "volume", 0, 100, s));
        el.appendChild(toggle("mute", "devices.pc.mute", s));
        el.appendChild(h("h3", { text: t("devices.pc.power") }));
        el.appendChild(choice("screenOff", "devices.pc.screenOff", ["1m", "5m", "15m", "never"], s));
        el.appendChild(choice("sleep", "devices.pc.sleep", ["5m", "15m", "1h", "never"], s));
        el.appendChild(toggle("energySaver", "devices.pc.energySaver", s));
        el.appendChild(h("h3", { text: t("devices.settings.accessibility") }));
        el.appendChild(toggle("magnifier", "devices.pc.magnifier", s));
        el.appendChild(toggle("reader", "devices.pc.reader", s));
        el.appendChild(toggle("contrast", "devices.pc.contrast", s));
        el.appendChild(toggle("captions", "devices.pc.captions", s));
        el.appendChild(toggle("stickyKeys", "devices.pc.stickyKeys", s));
        // Camera and microphone (scenario.av: { mics: [{ id, name, hears }] }): which microphone programs hear, and the camera's switch.
        var av = ctx.scenario && ctx.scenario.av;
        if (av) {
          el.appendChild(h("h3", { text: t("devices.pc.av") }));
          el.appendChild(choice("mic", "devices.pc.mic", av.mics.map(function (m) { return m.id; }), { mic: s.mic || av.mics[0].id }, function (id) { return av.mics.filter(function (m) { return m.id === id; })[0].name; }));
          var heard = av.mics.filter(function (m) { return m.id === (s.mic || av.mics[0].id); })[0];
          el.appendChild(h("p", { "class": "egd-pc-hears" + (heard.hears ? " egd-on" : ""), role: "status" }, [h("span", { "class": "egd-pc-level", "aria-hidden": "true" }, [h("span")]), h("span", { text: t(heard.hears ? "devices.pc.mic_hears" : "devices.pc.mic_quiet") })]));
          el.appendChild(toggle("camera", "devices.pc.camera", s));
        }
        // Data usage (scenario.dataUsage: { used, apps: [[name, MB]] }) and Metered connection, which saves data.
        var d = ctx.scenario && ctx.scenario.dataUsage;
        if (d) {
          el.appendChild(h("h3", { text: t("devices.pc.network") }));
          el.appendChild(h("button", { type: "button", "class": "egd-pc-toggle", role: "switch", "aria-checked": s.metered ? "true" : "false",
            "data-target": "toggle:metered", onclick: function () { ctx.set("metered", !ctx.settings().metered); } },
            [h("span", { "class": "egd-pc-toggle-text" }, [h("span", { text: t("devices.pc.metered") }), h("small", { text: t("devices.pc.metered_about") })]),
             h("span", { "class": "egd-switch" + (s.metered ? " egd-on" : ""), "aria-hidden": "true" })]));
          el.appendChild(h("button", { type: "button", "class": "egd-pc-toggle egd-pc-about-btn", "aria-expanded": usage ? "true" : "false",
            "data-target": "settings:data", onclick: function () {
              usage = !usage;
              draw();
              var l = el.querySelector(".egd-pc-data-list");
              if (l && l.scrollIntoView) l.scrollIntoView({ block: "nearest" });
              if (usage) ctx.emit("settings.page", { page: "data" });
            } },
            [h("span", { text: t("devices.settings.data_usage") }), h("span", { "aria-hidden": "true", text: usage ? "▴" : "▾" })]));
          if (usage) {
            var list = h("dl", { "class": "egd-pc-about egd-pc-data-list" });
            list.appendChild(h("dt", { text: t("devices.pc.data_total") }));
            list.appendChild(h("dd", { "data-target": "data-used", text: D.size(d.used || 0, t) }));
            (d.apps || []).slice().sort(function (x, y) { return y[1] - x[1]; }).forEach(function (a) {
              list.appendChild(h("dt", { text: a[0] }));
              list.appendChild(h("dd", { "data-target": "data-app:" + a[0], text: D.size(a[1], t) }));
            });
            el.appendChild(list);
          }
        }
        // The programs installed here (scenario.installed), to uninstall.
        if (ctx.scenario && ctx.scenario.installed) {
          el.appendChild(h("button", { type: "button", "class": "egd-pc-toggle egd-pc-about-btn", "aria-expanded": programs ? "true" : "false", "data-target": "settings:apps",
            onclick: function () { programs = !programs; draw(); if (programs) ctx.emit("settings.page", { page: "apps" }); } },
            [h("span", { text: t("devices.pc.apps") }), h("span", { "aria-hidden": "true", text: programs ? "▴" : "▾" })]));
          if (programs) {
            var mine = ctx.programs.list();
            if (!mine.length) el.appendChild(h("p", { text: t("devices.pc.no_apps") }));
            mine.forEach(function (id) {
              var app = D.desktopApps[id], name = t(app.name);
              el.appendChild(h("div", { "class": "egd-pc-program" }, [h("span", { "class": "egd-pc-menu-icon", style: "background:" + app.color, html: ctx.icon(app.icon) }), h("span", { text: name }),
                h("button", { type: "button", "class": "egd-tool egd-tool-text", "data-target": "uninstall:" + id, "aria-label": t("devices.pc.uninstall") + ": " + name, text: t("devices.pc.uninstall"),
                  onclick: function () { ctx.dialog({ name: "uninstall", text: t("devices.pc.uninstall_ask", { name: name }), buttons: [{ label: t("devices.pc.cancel"), target: "dialog:cancel" },
                    { label: t("devices.pc.uninstall"), target: "dialog:uninstall", main: true, run: function () { ctx.programs.uninstall(id); } }] }); } })]));
            });
          }
        }
        // Updates (scenario.updates, apps/software.js): the system's, and drivers'.
        if (ctx.scenario && ctx.scenario.updates) {
          el.appendChild(h("button", { type: "button", "class": "egd-pc-toggle egd-pc-about-btn", "aria-expanded": updates ? "true" : "false",
            "data-target": "settings:updates", onclick: function () { updates = !updates; draw(); if (updates) ctx.emit("settings.page", { page: "updates" }); } },
            [h("span", { text: t("devices.settings.updates") }), h("span", { "aria-hidden": "true", text: updates ? "▴" : "▾" })]));
          if (updates) D.updates.page(ctx, { computer: true, redraw: draw, network: function () { return ctx.settings().metered ? "metered" : ctx.settings().wifi ? "wifi" : null; } })
            .forEach(function (x) { el.appendChild(x); });
        }
        // About this computer: its name, its system, and its memory and storage (scenario.about overrides them).
        el.appendChild(h("button", { type: "button", "class": "egd-pc-toggle egd-pc-about-btn", "aria-expanded": about ? "true" : "false",
          "data-target": "settings:about", onclick: function () { about = !about; if (about) ctx.emit("settings.page", { page: "about" }); draw(); } },
          [h("span", { text: t("devices.pc.about") }), h("span", { "aria-hidden": "true", text: about ? "▴" : "▾" })]));
        if (about) {
          var a = (ctx.scenario && ctx.scenario.about) || {};
          var rows = h("dl", { "class": "egd-pc-about" });
          [["devices.pc.computer_name", a.name || "Faya Desk"], ["devices.settings.system", updated() || a.system || "Faya OS 1 (Linux)"],
           ["devices.pc.memory", a.memory || "4 GB"], ["devices.pc.storage", a.storage || "256 GB"]].forEach(function (r) {
            rows.appendChild(h("dt", { text: t(r[0]) }));
            rows.appendChild(h("dd", { text: r[1] }));
          });
          el.appendChild(rows);
        }
      }
      // A switch, a slider (target slider:<key>), and a choice of a few (choice:<key>:<value>).
      function toggle(key, word, s) {
        var on = !!s[key];
        return h("button", { type: "button", "class": "egd-pc-toggle", role: "switch", "aria-checked": on ? "true" : "false", "data-target": "toggle:" + key,
          onclick: function () { ctx.set(key, !ctx.settings()[key]); } },
          [h("span", { "class": "egd-pc-toggle-text" }, [h("span", { text: t(word) }), h("small", { text: t(word + "_about") })]),
           h("span", { "class": "egd-switch" + (on ? " egd-on" : ""), "aria-hidden": "true" })]);
      }
      function slider(key, word, icon, min, max, s) {
        var input = h("input", { type: "range", min: String(min), max: String(max), step: "1", value: String(s[key]), "class": "egd-slider",
          "data-target": "slider:" + key, "aria-label": t(word) });
        input.addEventListener("change", function () { ctx.set(key, Number(input.value)); });
        return h("label", { "class": "egd-pc-slider-row" }, [h("span", { html: ctx.icon(icon) }), h("span", { text: t(word) }), input]);
      }
      function choice(key, word, values, s, show) {
        var box = h("div", { role: "radiogroup", "aria-label": t(word) }, [h("h4", { text: t(word) })]);
        var row = h("div", { "class": "egd-pc-choices" });
        values.forEach(function (v) {
          var on = s[key] === v;
          row.appendChild(h("button", { type: "button", role: "radio", "aria-checked": on ? "true" : "false", "class": "egd-pc-choice" + (on ? " egd-on" : ""),
            "data-target": "choice:" + key + ":" + v, text: show ? show(v) : t("devices.pc." + key + "_" + v), onclick: function () { ctx.set(key, v); } }));
        });
        box.appendChild(row);
        return box;
      }
      function updated() { var u = ctx.scenario && ctx.scenario.updates; return u && u.system && u.system.state === "installed" ? u.system.version + " (Linux)" : null; }
      var about = false, usage = false, updates = false, programs = false;
      draw();
      return { el: el, redraw: draw, show: function () { draw(); }, state: function () { return { apps: programs, updates: updates }; } };
    }
  });

  // Games, there to find in the app menu and open.
  function game(id, icon, color) {
    D.registerDesktopApp({
      id: id, name: "devices.app." + id, icon: icon, color: color, width: 380, height: 240,
      open: function (ctx) {
        var el = ctx.h("div", { "class": "egd-simple-body" }, [
          ctx.h("span", { "class": "egd-simple-icon", style: "color:" + color, html: ctx.icon(icon) }),
          ctx.h("p", { text: ctx.t("devices.phone.app_for_show") })]);
        return { el: el, state: function () { return {}; } };
      }
    });
  }
  game("plenty-heaps", "sprout", "#2e7d32");
  game("bobo-na-mi", "smile", "#b0306a");
})();
