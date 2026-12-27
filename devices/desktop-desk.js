/*
  Edugame Devices: what's on the desk beside the pretend computer: a phone with its USB cable, and a USB drive.
    scenario.phone = { name: "Aminata's phone", files: { DCIM: { Camera: {...} } }, send: true (it has Faya Send) }
    scenario.usb = { name, files, loose: true }          // a USB drive that isn't pushed all the way in
  Plugged in, the phone only charges until File transfer is chosen on it; then Files shows it under Drives ("@phone").
  Faya Send (the computer's app "send", made up, like LocalSend) sends files both ways over the same Wi-Fi, once it's
  open on both, and the other side says yes.
  Targets: phone:plug, phone:unplug, phone:notice, phone:files, phone:charge, phone:send, phone:share, phone:accept,
  usb:push, send-file:<name>, dialog:accept.
  Events: phone.plug, phone.unplug, phone.usb {mode: "files" | "charge"}, phone.send {open}, usb.push, send.offer {name,
  to}, send.done {name, to: "phone" | "computer"}. state().desk is { plugged, mode, sheet, send, offer, usb }.
*/
(function () {
  "use strict";
  var D = window.EdugameDevices = window.EdugameDevices || {};
  var h = D.h;

  /** pc: { t, emit, scenario(), fs(), sendOpen() (Faya Send is open on the computer), dialog, toast, redraw() }. */
  D.pcDesk = function (pc) {
    var t = pc.t, x = {};
    var el = h("div", { "class": "egd-pc-desk", role: "group", hidden: true });
    el.addEventListener("pointerdown", function (e) { e.stopPropagation(); });

    function button(target, word, fn, cls) { return h("button", { type: "button", "class": cls || "egd-desk-btn", "data-target": target, text: t(word), onclick: fn }); }
    function phone() { return pc.scenario().phone; }
    function photos() { var c = phone().files && phone().files.DCIM && phone().files.DCIM.Camera; return Object.keys(c || {}); }

    function draw() {
      var ph = phone(), usb = pc.scenario().usb;
      el.hidden = !ph && !(usb && usb.loose);
      el.innerHTML = "";
      if (el.hidden) return;
      el.setAttribute("aria-label", t("devices.desk.name"));
      if (ph) {
        var face = h("div", { "class": "egd-desk-screen" }, [h("p", { "class": "egd-desk-time", text: pc.scenario().time })]);
        if (x.sheet) {
          face.appendChild(h("p", { text: t("devices.desk.use_for") }));
          face.appendChild(button("phone:charge", "devices.desk.charge", function () { mode("charge"); }, "egd-desk-choice" + (x.mode === "charge" ? " egd-on" : "")));
          face.appendChild(button("phone:files", "devices.desk.files", function () { mode("files"); }, "egd-desk-choice" + (x.mode === "files" ? " egd-on" : "")));
        } else if (x.offer) {
          face.appendChild(h("p", { text: t("devices.desk.offer", { name: x.offer }) }));
          face.appendChild(button("phone:accept", "devices.desk.accept", function () {
            var name = x.offer; x.offer = null; x.got = name; draw(); pc.emit("send.done", { name: name, to: "phone" }); }, "egd-desk-choice"));
        } else if (x.send) {
          face.appendChild(h("p", { "class": "egd-desk-app", text: t("devices.app.send") }));
          if (x.got) face.appendChild(h("p", { text: t("devices.desk.got", { name: x.got }) }));
          face.appendChild(h("p", { text: t(pc.sendOpen() ? "devices.desk.near" : "devices.desk.none_near", { name: "Faya Desk" }) }));
          if (pc.sendOpen()) photos().slice(0, 1).forEach(function (n) {
            face.appendChild(h("button", { type: "button", "class": "egd-desk-choice", "data-target": "phone:share", text: t("devices.desk.share", { name: n }), onclick: function () { share(n); } })); });
        } else {
          if (x.plugged) face.appendChild(button("phone:notice", x.mode === "files" ? "devices.desk.notice_files" : "devices.desk.notice", function () { x.sheet = true; draw(); pc.emit("phone.notice"); }, "egd-desk-note"));
          if (ph.send) face.appendChild(h("button", { type: "button", "class": "egd-desk-icon", "data-target": "phone:send", onclick: function () { x.send = true; draw(); pc.redraw(); pc.emit("phone.send", { open: true }); } },
            [h("span", { html: D.icon("send") }), h("span", { text: t("devices.app.send") })]));
        }
        el.appendChild(h("div", { "class": "egd-desk-phone" }, [face]));
        el.appendChild(h("p", { "class": "egd-desk-label", text: ph.name + (x.plugged ? " ⚡" : "") }));
        if (ph.cable !== false) el.appendChild(x.plugged ? button("phone:unplug", "devices.desk.unplug", unplug) : button("phone:plug", "devices.desk.plug", function () { x.plugged = true; x.mode = "charge"; draw(); pc.emit("phone.plug"); }));
      }
      if (usb && usb.loose) {
        el.appendChild(h("div", { "class": "egd-desk-usb" + (x.pushed ? " egd-in" : "") }, [h("span", { html: D.icon("usb") }), h("span", { text: usb.name })]));
        el.appendChild(h("p", { "class": "egd-desk-label", text: t(x.pushed ? "devices.desk.usb_in" : "devices.desk.usb_loose") }));
        if (!x.pushed) el.appendChild(button("usb:push", "devices.desk.usb_push", function () { x.pushed = true; draw(); pc.fs().plug("@usb", usb.name, usb.files || {}); pc.emit("usb.push"); }));
      }
    }
    function mode(m) {
      x.mode = m; x.sheet = false;
      draw();
      if (m === "files") pc.fs().plug("@phone", phone().name, phone().files || {}); else pc.fs().unplug("@phone");
      pc.emit("phone.usb", { mode: m });
    }
    function unplug() { x.plugged = false; x.sheet = false; x.mode = null; draw(); pc.fs().unplug("@phone"); pc.emit("phone.unplug"); }
    // From the phone: the computer asks first.
    function share(name) {
      pc.emit("send.offer", { name: name, to: "computer" });
      pc.dialog({ name: "send", icon: "send", text: t("devices.desk.from", { from: phone().name, name: name }), buttons: [
        { label: t("devices.pc.cancel"), target: "dialog:cancel" },
        { label: t("devices.desk.accept"), target: "dialog:accept", main: true, run: function () {
          pc.fs().add("Downloads", name, JSON.parse(JSON.stringify(phone().files.DCIM.Camera[name])));
          pc.toast({ name: "sent", icon: "download", text: t("devices.desk.saved", { name: name }) });
          pc.emit("send.done", { name: name, to: "computer" });
        } }] });
    }

    return {
      el: el, draw: draw,
      reset: function () { x = { plugged: false, mode: null, sheet: false, send: false, offer: null, got: null, pushed: false }; draw(); },
      ready: function () { return !!phone() && !!x.send; },
      offer: function (name) { x.offer = name; x.sheet = false; draw(); pc.emit("send.offer", { name: name, to: "phone" }); },
      state: function () { return { plugged: x.plugged, mode: x.mode, sheet: x.sheet, send: x.send, offer: x.offer, usb: x.pushed }; }
    };
  };

  D.registerDesktopApp = D.registerDesktopApp || function (app) { (D.desktopApps = D.desktopApps || {})[app.id] = app; };
  D.registerDesktopApp({
    id: "send", name: "devices.app.send", icon: "send", color: "#0f766e", width: 420, height: 330, needs: "phone",
    open: function (ctx) {
      var t = ctx.t, el = h("div", { "class": "egd-pc-store" });
      function draw() {
        el.innerHTML = "";
        var ready = ctx.desk && ctx.desk.ready();
        el.appendChild(h("p", { "class": "egd-pc-store-about", text: t("devices.send.about") }));
        el.appendChild(h("p", { "data-target": "send-near", text: ready ? t("devices.desk.near", { name: ctx.scenario.phone.name }) : t("devices.send.none") }));
        if (ready) ctx.fs.list("Documents").filter(function (f) { return f.type !== "folder"; }).forEach(function (f) {
          el.appendChild(h("div", { "class": "egd-pc-program" }, [h("span", { html: ctx.icon("file") }), h("span", { text: f.name }),
            h("button", { type: "button", "class": "egd-tool egd-tool-text", "data-target": "send-file:" + f.name, "aria-label": t("devices.send.send") + ": " + f.name, text: t("devices.send.send"), onclick: function () { ctx.desk.offer(f.name); } })]));
        });
      }
      draw();
      return { el: el, redraw: draw, state: function () { return {}; } };
    }
  });
})();
