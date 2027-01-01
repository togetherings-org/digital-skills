/*
  Edugame Devices: software things that the phone and the computer share.

  Opening files by their extension (scenario.openWith):
    openWith: { mp3: { apps: ["music", "player"], use: "music" }, pdf: { apps: ["reader"] } }
  Each extension has the apps that can open it, and the one that does by itself (use: its default app; leave it out,
  and the phone asks). With openWith, both Files apps open files this way, and have "Open with", where an app can be
  used once or always. An extension that isn't there has no app to open it. Without openWith, Files works as before.
  Events: file.open {path, with (the app, or null), program}, openwith.open {path}, default.set {ext, with}.

  Updates (scenario.updates), in Settings on both:
    updates: { system: { version, size (MB), ready: true (already downloaded) }, drivers: [{ id, name, about, size, sound: true }],
               checked: true (it has looked already), ended: true (this device gets no more updates) }
  Events: update.check, update.download {id, network: "wifi", "data", "metered", or null}, update.install {id}, update.restart.

  Three small apps to open files with (Faya Reader on the phone, Faya Music, and Faya Player), there only when a scenario's openWith
  names them; and Notice, a pop-up window on the computer (scenario.notice = { title, text, button }): notice.press.
*/
(function () {
  "use strict";
  var D = window.EdugameDevices;
  // Files that are programs: opening one runs it, or installs it.
  var PROGRAMS = ["apk", "exe", "msi", "deb", "dmg"];

  /** A name's extension, in small letters, without its dot: "photo.jpg.exe" gives "exe". */
  D.extension = function (name) {
    var m = String(name).match(/[^.]\.([a-z0-9]{1,5})$/i);
    return m ? m[1].toLowerCase() : "";
  };
  D.withoutExtension = function (name) { return D.extension(name) ? name.slice(0, name.lastIndexOf(".")) : name; };

  D.openers = {
    /** What opens this file: { ext, apps, use, program }, or null when the scenario doesn't say (no openWith). */
    forFile: function (scenario, name) {
      if (!scenario.openWith) return null;
      var ext = D.extension(name), o = scenario.openWith[ext] || {};
      return { ext: ext, apps: o.apps || [], use: o.use || null, program: PROGRAMS.indexOf(ext) >= 0 };
    },
    setDefault: function (ctx, ext, app) {
      ctx.scenario.openWith[ext].use = app;
      ctx.emit("default.set", { ext: ext, "with": app });
    },
    /** For a lesson's state: { mp3: "player" ... }. */
    summary: function (scenario) {
      if (!scenario.openWith) return null;
      return Object.keys(scenario.openWith).reduce(function (o, k) { o[k] = scenario.openWith[k].use || null; return o; }, {});
    }
  };
  // Apps marked extra are on a device only when its scenario's openWith names them.
  D.hasExtra = function (app, scenario) {
    if (!app.extra) return true;
    if (app.needs) return !!scenario[app.needs];           // the password manager (devices/site.js)
    return Object.keys(scenario.openWith || {}).some(function (k) { return (scenario.openWith[k].apps || []).indexOf(app.id) >= 0; });
  };

  // ------------------------------------------------------------------ Updates: one page for both devices

  D.updates = {
    summary: function (scenario) {
      var u = scenario.updates;
      if (!u) return null;
      return { checked: !!u.checked, system: u.system ? u.system.state || (u.system.ready ? "ready" : "found") : null,
               drivers: (u.drivers || []).reduce(function (o, d) { o[d.id] = d.done ? "installed" : "found"; return o; }, {}) };
    },
    /** Is there a sound driver still to install? */
    noSound: function (scenario) {
      return !!(scenario.updates && (scenario.updates.drivers || []).some(function (d) { return d.sound && !d.done; }));
    },
    /** The page's parts. o: { computer: true on the computer, network() -> "wifi", "data", "metered", or null, redraw() }. */
    page: function (ctx, o) {
      var h = ctx.h, t = ctx.t, u = ctx.scenario.updates, s = u.system, out = [];
      function p(text, strong) { return h("p", { "class": strong ? "egd-upd-strong" : "", text: text }); }
      function button(target, word, run, quiet) {
        return h("button", { type: "button", "class": "egd-upd-btn" + (quiet ? " egd-upd-quiet" : ""), "data-target": target, text: t(word), onclick: run });
      }
      // The page is drawn again first, so whoever hears of the change sees the new page.
      function change(type, detail) { o.redraw(); if (ctx.render) ctx.render(); ctx.emit(type, detail || {}); }
      if (u.ended) return [h("div", { "class": "egd-upd" }, [p(t("devices.updates.ended"), true), p(t("devices.updates.ended_about"))])];
      if (!u.checked) {
        return [h("div", { "class": "egd-upd" }, [p(t("devices.updates.not_checked"), true),
          button("update-check", "devices.updates.check", function () {
            u.checked = true;
            ctx.say(t("devices.updates.checked"));
            change("update.check");
          })])];
      }
      if (s && s.state !== "installed") {
        var ready = s.ready || s.state === "ready", net = o.network();
        out.push(h("div", { "class": "egd-upd" }, [p(t("devices.updates.found", { version: s.version }), true),
          p(t("devices.updates.what", { size: D.size(s.size, t) })),
          ready ? p(t("devices.updates.ready")) : null,
          !ready && net === "data" ? h("p", { "class": "egd-upd-warn", text: t("devices.updates.on_data") }) : null,
          !ready && net === "metered" ? h("p", { "class": "egd-upd-warn", text: t("devices.updates.on_metered") }) : null,
          !ready && net === null ? h("p", { "class": "egd-upd-warn", text: t("devices.updates.offline") }) : null,
          ready ? button("update-restart", "devices.updates.restart", function () {
            s.state = "installed";
            ctx.say(t("devices.updates.done", { version: s.version }));
            change("update.restart");
          }) : net === null ? null : button("update-download", net === "data" || net === "metered" ? "devices.updates.download_anyway" : "devices.updates.download", function () {
            s.state = "ready";
            ctx.say(t("devices.updates.ready"));
            change("update.download", { id: "system", network: net });
          }, net === "data" || net === "metered")]));
      } else {
        out.push(h("div", { "class": "egd-upd" }, [p(t(s ? "devices.updates.done" : "devices.updates.none", { version: s ? s.version : "" }), true)]));
      }
      if ((u.drivers || []).length) {
        out.push(h("h4", { "class": "egd-upd-head", text: t("devices.updates.drivers") }));
        u.drivers.forEach(function (d) {
          out.push(h("div", { "class": "egd-upd" }, [p(d.name, true), p(d.done ? t("devices.updates.driver_done") : d.about + " (" + D.size(d.size, t) + ")"),
            d.done ? null : button("update-install:" + d.id, "devices.updates.install", function () {
              d.done = true;
              ctx.say(t("devices.updates.driver_done"));
              change("update.install", { id: d.id });
            })]));
        });
      }
      return out;
    }
  };

  // ------------------------------------------------------------------ apps to open files with

  function fileName(path) { return String(path || "").split("/").pop(); }
  function lines(h, text) { return h("pre", { "class": "egd-view-text", tabindex: "0", text: text }); }
  // A page with a title and grey lines, for a document whose words don't matter.
  var PAGE = '<svg viewBox="0 0 60 80" aria-hidden="true"><rect x="1" y="1" width="58" height="78" fill="#fff" stroke="#8e929b"/>' +
    '<path stroke="#1b1c1f" stroke-width="3" d="M8 12h30"/><path stroke="#8e929b" stroke-width="2" d="M8 22h44M8 28h44M8 34h38M8 44h44M8 50h44M8 56h30M8 66h20"/></svg>';

  // on: "phone" for an app only the phone has (the computer has a PDF reader of its own, apps/desktop-print.js).
  function viewer(id, icon, color, body, on) {
    function make(ctx, args, get) {
      var h = ctx.h, path = null, playing = false;
      var el = h("div", { "class": "egd-view" });
      function draw() {
        el.innerHTML = "";
        var file = path ? get(path) : null;
        if (!file) { el.appendChild(h("p", { "class": "egd-view-note", text: ctx.t("devices.view.none") })); return; }
        el.appendChild(h("p", { "class": "egd-view-name", tabindex: "-1", "data-focus": true, text: fileName(path) }));
        body(ctx, file, el, color, playing, function () { playing = !playing; draw(); if (ctx.render) ctx.render(); });
      }
      function show(a) { if (a && a.path) { path = a.path; playing = true; } draw(); }
      show(args);
      return { el: el, show: show, redraw: draw, state: function () { return { path: path }; },
               title: function () { return (path ? fileName(path) + " – " : "") + ctx.t("devices.app." + id); } };
    }
    if (D.registerApp) D.registerApp({ id: id, name: "devices.app." + id, icon: icon, color: color, extra: true, open: function (ctx, args) {
      var v = make(ctx, args, function (p) { return ctx.storage.get(p); });
      v.el = ctx.h("div", { "class": "egd-app egd-simple" }, [
        ctx.h("div", { "class": "egd-bar" }, [ctx.h("h2", { text: ctx.t("devices.app." + id) })]), v.el]);
      v.back = function () { return false; };
      return v;
    } });
    if (D.registerDesktopApp && on !== "phone") D.registerDesktopApp({ id: id, name: "devices.app." + id, icon: icon, color: color, extra: true, width: 400, height: 300,
      open: function (ctx, args) { return make(ctx, args, function (p) { return ctx.fs.get(p); }); } });
  }
  viewer("reader", "file", "#b3261e", function (ctx, file, el) {
    el.appendChild(file.text ? lines(ctx.h, file.text) : ctx.h("div", { "class": "egd-view-page", html: PAGE }));
  }, "phone");
  function playerBody(ctx, file, el, color, playing, toggle) {
    var h = ctx.h, t = ctx.t;
    el.appendChild(h("span", { "class": "egd-simple-icon", style: "color:" + color, html: ctx.icon(D.extension(file.name || "") === "mp4" ? "video" : "audio") }));
    if (D.updates.noSound(ctx.scenario)) el.appendChild(h("p", { "class": "egd-upd-warn", text: t("devices.view.no_sound") }));
    else el.appendChild(h("p", { "class": "egd-view-note", text: t(playing ? "devices.view.playing" : "devices.view.paused") }));
    el.appendChild(h("button", { type: "button", "class": "egd-upd-btn", "data-target": "play", text: t(playing ? "devices.view.pause" : "devices.view.play"), onclick: toggle }));
  }
  viewer("music", "audio", "#a1421f", playerBody);
  viewer("player", "video", "#3949ab", playerBody);

  // ------------------------------------------------------------------ Notice: a pop-up window on the computer

  if (D.registerDesktopApp) D.registerDesktopApp({
    id: "notice", name: "devices.app.notice", icon: "warning", color: "#b3261e", menu: false, width: 380, height: 260,
    open: function (ctx) {
      var h = ctx.h, n = ctx.scenario.notice || {};
      return {
        el: h("div", { "class": "egd-view egd-notice" }, [
          h("span", { "class": "egd-simple-icon", html: ctx.icon("warning") }),
          h("p", { "class": "egd-view-name", text: n.title }), h("p", { text: n.text }),
          h("button", { type: "button", "class": "egd-upd-btn", "data-target": "notice-button", text: n.button, onclick: function () { ctx.emit("notice.press"); } })]),
        title: function () { return n.title || ""; }, state: function () { return {}; }
      };
    }
  });
})();
