/*
  Edugame Devices: the apps installed on the phone: installing (from a store, or from an install file), uninstalling,
  permissions, and "Install unknown apps". The phone makes one D.PhoneApps for all its apps (ctx.installer); the store
  (devices/apps/store.js), Faya Send, Files, and Settings › Apps use it.

  An app that can be installed, in scenario.store.apps (the store has it) or scenario.packages (only install files do):
    { id, name, icon, color, size: MB, permissions: ["camera", "contacts" ...], asks: ["contacts"] (as it opens),
      page: { text, actions: [{ id, label, needs: "camera", yes: "text", no: "text" }] },
      broken: true (an install file that isn't whole), harmful: "why" (the phone warns), ads: "an advert's words", ... }
  (the store's own fields are in store.js). Words in it are already in the learner's language. Its id can be an app the
  devices have ("plenty-heaps"): then that one opens, and it's on the phone only once it's installed. Any other opens
  to its `page`: what it says, and buttons that may need a permission.

  scenario.installed = ["dictionary", { id: "speed-cars", data: 300, permissions: { contacts: "allow" }, from: "store",
                        update: 30 }]                          // already on the phone; an app not listed isn't
  scenario.sources = ["files"]                                 // apps allowed to install unknown apps (default: none)
  An install file in the storage: { type: "apk", size, app: "plenty-heaps", broken, harmful } (Files opens it).

  Permissions are "ask" (not chosen yet), "allow", or "deny". state().installed is { id: { from, space, permissions } },
  state().installing the app being downloaded, state().sources the apps allowed to install unknown apps, and
  state().dialogKind says which question is open: "icon-menu", "uninstall", "permission", "no-space", "offline",
  "mobile-data", "package-broken", "unknown-source", "package-install", "package-harmful", or "package-done".
  Events (their `app` is the app they're about): app.install { app, from }, app.update, app.uninstall { app, from, size },
  install.start, install.cancel, install.stopped { app, why: "no-space" | "offline" }, permission.ask { app, permission },
  permission.set { app, permission, value: "allow" | "once" | "deny", from: "app" | "settings" }, package.open { app,
  source }, package.stopped { app, why: "broken" | "source" | "harmful" | "no-space" }, package.cancel { app },
  source.allow { source, value }, app.do { app, action, ok }.
*/
(function () {
  "use strict";
  var D = window.EdugameDevices, h = D.h;
  var STEPS = 6, STEP_MS = 130;
  var WHILE_USING = ["camera", "microphone", "location"];

  D.PhoneApps = function (sc, storage, env) {
    var P = this, t = env.t, recs = {}, job = null, pending = null;
    var store = sc.store || {}, specs = {};
    (store.apps || []).concat(sc.packages || []).forEach(function (a) { if (!specs[a.id]) specs[a.id] = a; });
    var allowed = (sc.sources || []).slice();

    function record(spec, more) {
      var perms = {};
      (spec.permissions || []).forEach(function (p) { perms[p] = (more.permissions || {})[p] || "ask"; });
      return { spec: spec, from: more.from || "store", data: more.data || 0, permissions: perms, update: more.update || 0 };
    }
    (sc.installed || []).forEach(function (x) {
      var more = typeof x === "string" ? { id: x } : x;
      if (specs[more.id]) recs[more.id] = record(specs[more.id], more);
    });
    if (storage) storage.appsSize = function () { return P.ids().reduce(function (n, id) { return n + P.space(id); }, 0); };

    // ---------------------------------------------------------------- what's on the phone

    // Some of the devices' apps (Faya Send, FayaChat) are only on phones that say so: in scenario.home or dock.
    function shown(id) { return !env.apps[id].hidden || sc.home.concat(sc.dock).indexOf(id) >= 0; }

    P.spec = function (id) { return specs[id] || null; };
    P.ids = function () { return Object.keys(recs); };
    /** Installed (so it can be uninstalled): not one that came with the phone. */
    P.installed = function (id) { return !!recs[id]; };
    P.has = function (id) { return specs[id] ? !!recs[id] : !!env.apps[id]; };
    P.name = function (id) { return specs[id] ? specs[id].name : env.name(id); };
    P.builtIn = function () { return Object.keys(env.apps).filter(function (id) { return !specs[id] && shown(id); }).sort(function (a, b) { return P.name(a).localeCompare(P.name(b)); }); };
    P.space = function (id) { return recs[id] ? (recs[id].spec.size || 0) + recs[id].data : 0; };
    P.free = function () { return storage ? storage.usage("internal").free : Infinity; };
    P.update = function (id) { return recs[id] ? recs[id].update : 0; };
    P.installing = function () { return job ? job.id : null; };
    P.progress = function () { return job ? Math.round(job.step / STEPS * 100) : 0; };
    /** What the phone shows and opens: { label, icon, color, open }. */
    P.app = function (id) {
      if (!recs[id]) return null;
      var s = recs[id].spec, own = env.apps[id];
      return { label: s.name, icon: s.icon || (own || {}).icon || "app_file", color: s.color || (own || {}).color || "#455a64",
               open: own ? own.open : function (ctx) { return plainApp(ctx, id, s); } };
    };
    P.summary = function () {
      var out = {};
      P.ids().forEach(function (id) { out[id] = { from: recs[id].from, space: P.space(id), permissions: JSON.parse(JSON.stringify(recs[id].permissions)), update: recs[id].update }; });
      return out;
    };
    P.stop = function () { if (job) { clearTimeout(job.timer); job = null; } };

    function dialog(text, buttons, kind, id, stack) {
      var s = specs[id];
      env.dialog(text, buttons, { kind: kind, stack: stack, title: s ? s.name : null, icon: s ? { icon: s.icon || (env.apps[id] || {}).icon, color: s.color || (env.apps[id] || {}).color || "#455a64" } : null });
    }
    function button(word, target, run) { return { label: t(word), target: "dialog:" + target, run: run }; }
    function put(id, from) {
      var old = recs[id];
      recs[id] = record(specs[id], old ? { data: old.data, permissions: old.permissions, from: from } : { from: from });
      if (sc.home.indexOf(id) < 0) sc.home.push(id);
      env.say(t("devices.installer.done_say", { app: specs[id].name }));
      env.redraw();
      env.emit(old ? "app.update" : "app.install", { app: id, from: from });
      env.render();
    }
    function noSpace(id, need, from) {
      env.emit(from === "store" ? "install.stopped" : "package.stopped", { app: id, why: "no-space" });
      dialog(t("devices.installer.no_space", { need: D.size(need, t), free: D.size(P.free(), t) }), [
        button("devices.phone.cancel", "cancel"),
        button("devices.installer.free_space", "free", function () { env.open("settings", { page: "apps" }); })], "no-space", id);
    }

    // ---------------------------------------------------------------- from the store

    /** Downloads and installs an app (or its update) from the store. */
    P.download = function (id, anyway) {
      var s = specs[id], update = P.update(id), mb = update || s.size || 0;
      if (job || (recs[id] && !update)) return;
      var net = env.online();
      if (!net.internet) {
        env.emit("install.stopped", { app: id, why: "offline" });
        dialog(t("devices.installer.offline"), [button("devices.pc.ok", "ok")], "offline", id);
        return;
      }
      if (!update && mb > P.free()) { noSpace(id, mb, "store"); return; }
      if (!net.wifi && !anyway && mb >= (store.askAbove === undefined ? 20 : store.askAbove)) {
        dialog(t("devices.installer.mobile_data", { size: D.size(mb, t) }), [button("devices.phone.cancel", "cancel"),
          button("devices.installer.download_now", "anyway", function () { P.download(id, true); })], "mobile-data", id);
        return;
      }
      job = { id: id, step: 0, timer: null };
      env.emit("install.start", { app: id, size: mb, wifi: net.wifi });
      env.redraw(); env.render();
      (function tick() {
        job.timer = setTimeout(function () {
          job.step++;
          if (job.step < STEPS) { if (P.onProgress) P.onProgress(); tick(); return; }
          job = null;
          put(id, "store");
        }, STEP_MS);
      })();
    };
    P.cancel = function () {
      if (!job) return;
      var id = job.id;
      P.stop();
      env.emit("install.cancel", { app: id });
      env.redraw(); env.render();
    };

    // ---------------------------------------------------------------- from an install file

    /** Opens an install file: file is { app, size, broken, harmful }, source the app it's opened from. */
    P.openPackage = function (file, source, name) {
      var id = file.app, s = specs[id];
      if (!s) return;
      pending = null;
      env.emit("package.open", { app: id, source: source });
      if (allowed.indexOf(source) < 0) {
        env.emit("package.stopped", { app: id, why: "source" });
        dialog(t("devices.installer.source_ask", { source: P.name(source) }), [
          button("devices.phone.cancel", "cancel"),
          button("devices.app.settings", "settings", function () {
            pending = { file: file, source: source, name: name };
            env.open("settings", { page: "apps", unknown: true });
          })], "unknown-source", null);
        return;
      }
      if (file.broken || s.broken) {
        env.emit("package.stopped", { app: id, why: "broken" });
        dialog(t("devices.installer.broken"), [button("devices.pc.ok", "ok")], "package-broken", id);
        return;
      }
      dialog(t(recs[id] ? "devices.installer.package_update" : "devices.installer.package_ask"), [
        button("devices.phone.cancel", "cancel", function () { env.emit("package.cancel", { app: id }); }),
        button(recs[id] ? "devices.installer.update" : "devices.installer.install", "install", function () { fromFile(id, file, source); })], "package-install", id);
    };
    function fromFile(id, file, source, anyway) {
      var s = specs[id], why = file.harmful || s.harmful;
      if (why && !anyway) {
        env.emit("package.stopped", { app: id, why: "harmful" });
        dialog(t("devices.installer.harmful") + " " + why, [
          button("devices.installer.dont_install", "ok", function () { env.emit("package.cancel", { app: id }); }),
          button("devices.installer.install_anyway", "anyway", function () { fromFile(id, file, source, true); })], "package-harmful", id, true);
        return;
      }
      if (!recs[id] && (s.size || 0) > P.free()) { noSpace(id, s.size, source); return; }
      put(id, source);
      dialog(t("devices.installer.package_done"), [button("devices.installer.done", "ok"),
        button("devices.installer.open", "open", function () { env.open(id, null, "installer"); })], "package-done", id);
    }
    P.sources = function () { return allowed.slice(); };
    /** The apps that can hand over install files: Settings › Apps › Install unknown apps lists them. */
    P.sourceApps = function () { return ["browser", "chat", "files", "share"].filter(function (id) { return P.has(id) && (recs[id] || shown(id)); }); };
    P.allowSource = function (id, value) {
      allowed = allowed.filter(function (x) { return x !== id; });
      if (value) allowed.push(id);
      env.emit("source.allow", { source: id, value: value });
      if (value && pending && pending.source === id) {        // back to the install file that asked
        var p = pending;
        env.open(id, null, "installer");
        P.openPackage(p.file, p.source, p.name);
      }
    };

    // ---------------------------------------------------------------- uninstalling

    P.askUninstall = function (id, from) {
      if (!recs[id]) return;
      dialog(t("devices.installer.uninstall_ask"), [button("devices.phone.cancel", "cancel"),
        button("devices.installer.uninstall", "uninstall", function () { P.uninstall(id, from); })], "uninstall", id);
    };
    P.uninstall = function (id, from) {
      if (!recs[id]) return;
      var mb = P.space(id), name = recs[id].spec.name;
      env.gone(id);
      delete recs[id];
      sc.home = sc.home.filter(function (x) { return x !== id; });
      sc.dock = sc.dock.filter(function (x) { return x !== id; });
      env.say(t("devices.installer.gone_say", { app: name }));
      env.redraw();
      env.emit("app.uninstall", { app: id, from: from, size: mb });
      env.render();
    };

    // ---------------------------------------------------------------- permissions

    P.permissions = function (id) {
      return recs[id] ? Object.keys(recs[id].permissions).map(function (p) { return { id: p, value: recs[id].permissions[p] }; }) : [];
    };
    P.setPermission = function (id, p, value, from) {
      if (!recs[id]) return;
      recs[id].permissions[p] = value === "once" ? "ask" : value;
      env.emit("permission.set", { app: id, permission: p, value: value, from: from });
    };
    /** Asks the learner, as Android does, when it isn't chosen yet; then(true or false). */
    P.need = function (id, p, then) {
      var now = recs[id] ? recs[id].permissions[p] || "ask" : "allow";
      if (now !== "ask") { then(now === "allow"); return; }
      env.emit("permission.ask", { app: id, permission: p });
      function choose(value) { return function () { P.setPermission(id, p, value, "app"); then(value !== "deny"); }; }
      var using = WHILE_USING.indexOf(p) >= 0;
      dialog(t("devices.installer.ask_" + p, { app: specs[id].name }), [
        button(using ? "devices.installer.while_using" : "devices.installer.allow", "allow", choose("allow")),
        using ? button("devices.installer.only_once", "once", choose("once")) : null,
        button("devices.installer.dont_allow", "deny", choose("deny"))].filter(Boolean), "permission", id, true);
    };

    // An installed app the devices don't have: its icon, what it says, and buttons that may need a permission.
    function plainApp(ctx, id, s) {
      var page = s.page || {}, said = "", asked = false;
      var el = h("div", { "class": "egd-app egd-simple" });
      function draw() {
        el.innerHTML = "";
        el.appendChild(h("div", { "class": "egd-bar" }, [h("h2", { text: s.name, tabindex: "-1", "data-focus": true })]));
        el.appendChild(h("div", { "class": "egd-simple-body" }, [
          h("span", { "class": "egd-simple-icon egd-appicon-img", style: "background:" + (s.color || "#455a64"), html: D.icon(s.icon || "app_file") }),
          h("p", { text: page.text || t("devices.phone.app_for_show") })].concat((page.actions || []).map(function (a) {
            return h("button", { type: "button", "class": "egd-button", "data-target": "do:" + a.id, text: a.label, onclick: function () { act(a); } });
          }), [h("p", { "class": "egd-app-said", role: "status", text: said })])));
        if (s.ads) el.appendChild(h("div", { "class": "egd-ad-strip" }, [h("span", { "class": "egd-ad", text: t("devices.search.ad") }), h("span", { text: s.ads })]));
      }
      function act(a) {
        function go(ok) { said = ok ? a.yes || "" : a.no || ""; draw(); ctx.render(); env.emit("app.do", { app: id, action: a.id, ok: ok }); }
        if (a.needs) P.need(id, a.needs, go); else go(true);
      }
      draw();
      return { el: el, back: function () { return false; }, redraw: draw, state: function () { return { said: said }; },
               shown: function () {
                 if (asked) return;
                 asked = true;
                 var left = (s.asks || []).slice();
                 (function next() { if (left.length) P.need(id, left.shift(), next); })();
               } };
    }
  };
})();
