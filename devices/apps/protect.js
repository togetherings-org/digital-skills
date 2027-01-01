/*
  Edugame Devices: Security, the phone's and the computer's own check for harmful apps and files (an app, "protect", on
  both; load it after both devices' apps, and devices/site.css for its looks).

  scenario.protect = { last: "when it last looked, in words", threats: [{ id, name, about: "what it does", app | program | path }] }
  Each threat is a thing that's really on the device: an installed app (the phone's installer), a program (the
  computer's), or a file (path; "@usb/name" on a USB drive). Uninstalled or deleted any other way, it isn't found.
  Events: protect.start, protect.scan { found: [ids] }, protect.remove { id, left }. state() is { status: "idle" |
  "scanning" | "done", found: [ids] }. Targets: protect-scan, protect-state, protect-remove:<id>.
*/
(function () {
  "use strict";
  var D = window.EdugameDevices, SCAN_MS = 700;

  function app(ctx) {
    var h = ctx.h, t = ctx.t, spec = ctx.scenario.protect || {}, status = "idle", found = [], timer = null;
    var files = ctx.storage || ctx.fs, el = h("div", { "class": "egd-vault egd-protect" });
    function there(x) {
      if (x.app) return ctx.installer.installed(x.app);
      if (x.program) return ctx.programs.has(x.program);
      return !!files && (files.exists ? files.exists(x.path) : files.get(x.path) !== null);
    }
    function look() { return (spec.threats || []).filter(there); }
    function redraw() { draw(); if (ctx.render) ctx.render(); }
    function scan() {
      if (status === "scanning") return;
      status = "scanning"; found = [];
      redraw(); ctx.emit("protect.start");
      timer = setTimeout(function () {
        timer = null; status = "done"; found = look();
        redraw();
        ctx.say(found.length ? t("devices.protect.found", { n: found.length }) : t("devices.protect.clean"));
        ctx.emit("protect.scan", { found: found.map(function (x) { return x.id; }) });
      }, SCAN_MS);
    }
    function remove(x) {
      if (x.app) ctx.installer.uninstall(x.app, "protect");
      else if (x.program) ctx.programs.uninstall(x.program);
      else files.remove(x.path);
      found = look();
      redraw(); ctx.emit("protect.remove", { id: x.id, left: found.length });
    }
    function draw() {
      el.innerHTML = "";
      var words = status === "scanning" ? t("devices.protect.scanning") : status === "idle" ? spec.last || t("devices.protect.never")
        : found.length ? t("devices.protect.found", { n: found.length }) : t("devices.protect.clean");
      el.appendChild(h("h2", { text: t("devices.app.protect"), tabindex: "-1", "data-focus": true }));
      el.appendChild(h("p", { "class": "egd-protect-state" + (status === "done" ? found.length ? " egd-vault-warn" : " egd-protect-ok" : ""), "data-target": "protect-state" }, [
        h("span", { html: ctx.icon(status === "done" && found.length ? "warning" : "shield") }), h("span", { text: words })]));
      if (status === "done") {
        var list = h("div", { "class": "egd-protect-list", role: "list" });
        found.forEach(function (x) {
          list.appendChild(h("div", { role: "listitem", "class": "egd-protect-item" }, [
            h("div", {}, [h("strong", { text: x.name }), h("span", { text: x.about })]),
            h("button", { type: "button", "class": "egd-vault-btn", "data-target": "protect-remove:" + x.id, "aria-label": t("devices.protect.remove") + ": " + x.name, text: t("devices.protect.remove"), onclick: function () { remove(x); } })]));
        });
        if (found.length) el.appendChild(list);
      }
      el.appendChild(h("button", { type: "button", "class": "egd-vault-btn" + (found.length ? " egd-vault-quiet" : ""), "data-target": "protect-scan", "aria-disabled": status === "scanning" ? "true" : null,
        text: t(status === "done" ? "devices.protect.again" : "devices.protect.scan"), onclick: scan }));
    }
    draw();
    return { el: el, redraw: draw, title: function () { return t("devices.app.protect"); }, close: function () { clearTimeout(timer); },
      show: function () { if (status === "done") found = look(); draw(); },
      state: function () { return { status: status, found: found.map(function (x) { return x.id; }) }; } };
  }

  D.registerApp({ id: "protect", name: "devices.app.protect", icon: "shield", color: "#1b6e4a", extra: true, needs: "protect", open: function (ctx) {
    var a = app(ctx);
    a.el = ctx.h("div", { "class": "egd-app egd-simple" }, [a.el]);
    return a;
  } });
  D.registerDesktopApp({ id: "protect", name: "devices.app.protect", icon: "shield", color: "#1b6e4a", extra: true, needs: "protect", width: 460, height: 380, open: app });
})();
