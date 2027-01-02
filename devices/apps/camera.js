/*
  Edugame Devices: the phone's Camera: a pretend view, and a button that takes a photo. Each photo (scenario.camera.size
  MB, 4 by default) is saved in DCIM › Camera, in the phone's storage (devices/apps/files.js); with no room for one, it
  says so, as real phones do. Two quick presses of Power open it (scenario.buttons).
  It can read QR codes: scenario.camera.sees is what there is to point it at, [{ id, name, label: what's printed beside the code,
  qr: { address: "library.faya/books" } or { wifi: "a network's name" } }]. It shows what the code holds first, and a tap opens the
  address in Browser, or joins the Wi-Fi. The drawn codes are only drawings: a real phone can't read them.
  Events: camera.photo { path }, camera.full, qr.seen and qr.open { id, address, wifi }. state(): { photos, sees }. Targets: camera-shutter;
  see:<id>, see:view, and qr-open; the "camera-full" dialog's
  dialog:ok, and dialog:files, which opens the Files app.
*/
(function () {
  "use strict";
  var D = window.EdugameDevices;
  D.registerApp({
    id: "camera", name: "devices.app.camera", icon: "camera", color: "#3c4043",
    open: function (ctx) {
      var h = ctx.h, t = ctx.t, S = ctx.storage, photos = 0, said = "", next = 1201, sees = ctx.data.sees || [], at = null;
      var el = h("div", { "class": "egd-app egd-camera" });
      function draw() {
        el.innerHTML = "";
        el.appendChild(h("h2", { "class": "egd-sr", text: t("devices.app.camera"), tabindex: "-1", "data-focus": true }));
        if (sees.length) {
          var row = h("div", { "class": "egd-camera-sees", role: "group", "aria-label": t("devices.camera.point") }, [h("span", { text: t("devices.camera.point") })]);
          [null].concat(sees).forEach(function (x) {
            row.appendChild(h("button", { type: "button", "data-target": "see:" + (x ? x.id : "view"), "aria-pressed": at === x ? "true" : "false", text: x ? x.name : t("devices.camera.outside"), onclick: function () { point(x); } }));
          });
          el.appendChild(row);
        }
        el.appendChild(h("div", { "class": "egd-camera-view", role: "img", "aria-label": at ? t("devices.camera.code", { name: at.name, label: at.label }) : t("devices.camera.view"), html: at ? poster(at) : VIEW }));
        if (at) el.appendChild(h("button", { type: "button", "class": "egd-qr-open", "data-target": "qr-open", onclick: openCode }, [
          h("span", { html: ctx.icon(at.qr.wifi ? "wifi" : "browser") }), h("span", { text: at.qr.wifi ? t("devices.camera.join", { name: at.qr.wifi }) : at.qr.address })]));
        el.appendChild(h("p", { "class": "egd-camera-said", role: "status", text: said }));
        el.appendChild(h("div", { "class": "egd-camera-bar" }, [h("button", { type: "button", "data-target": "camera-shutter", "aria-label": t("devices.camera.take"), title: t("devices.camera.take"), html: ctx.icon("shutter"), onclick: take })]));
      }
      function code() { return { id: at.id, address: at.qr.address || null, wifi: at.qr.wifi || null }; }
      function point(x) { at = x; said = ""; draw(); if (at) ctx.emit("qr.seen", code()); ctx.render(); }
      function openCode() {
        var c = code();
        if (c.wifi) { ctx.network().join(c.wifi); said = t("devices.settings.connected", { name: c.wifi }); draw(); }
        ctx.emit("qr.open", c);
        if (c.address) ctx.open("browser", { url: c.address }, "camera");
        ctx.render();
      }
      function take() {
        var size = ctx.data.size || 4;
        if (S.usage("internal").free < size) {
          ctx.emit("camera.full");
          ctx.dialog(t("devices.camera.full"), [{ label: t("devices.pc.ok"), target: "dialog:ok" }, { label: t("devices.app.files"), target: "dialog:files", run: function () { ctx.open("files"); } }], { kind: "camera-full" });
          return;
        }
        var got = S.add(S.folder("internal/DCIM/Camera"), "IMG_" + next++ + ".jpg", { type: "image", size: size });
        photos++;
        said = t("devices.camera.taken");
        draw(); ctx.render();
        ctx.emit("camera.photo", { path: got.path });
      }
      draw();
      return { el: el, back: function () { return false; }, redraw: draw, state: function () { return { photos: photos, sees: at ? at.id : null }; } };
    }
  });
  // A notice with a code: three corner squares, and dots that follow its id (a drawing, not a code that works).
  function poster(x) {
    var dots = "", seed = 7, i, r, c;
    for (i = 0; i < x.id.length; i++) seed = (seed * 31 + x.id.charCodeAt(i)) % 99991;
    for (r = 0; r < 21; r++) for (c = 0; c < 21; c++) {
      if ((r < 8 && (c < 8 || c > 12)) || (r > 12 && c < 8)) continue;
      seed = (seed * 1103 + 12345) % 99991;
      if (seed % 2) dots += "M" + c + " " + r + "h1v1h-1z";
    }
    function corner(a, b) { return '<path fill-rule="evenodd" d="M' + a + " " + b + 'h7v7h-7zM' + (a + 1) + " " + (b + 1) + 'v5h5v-5z"/><path d="M' + (a + 2) + " " + (b + 2) + 'h3v3h-3z"/>'; }
    var label = String(x.label).replace(/&/g, "&amp;").replace(/</g, "&lt;");
    return '<svg viewBox="0 0 200 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="200" height="240" fill="#8d9b94"/><rect x="28" y="36" width="144" height="168" rx="4" fill="#ffffff"/>' +
      '<text x="100" y="62" text-anchor="middle" font-size="13" font-weight="700" fill="#1b1c1f">' + label + '</text><g transform="translate(44 76) scale(5.33)" fill="#111111">' + corner(0, 0) + corner(14, 0) + corner(0, 14) + '<path d="' + dots + '"/></g></svg>';
  }
  // What the camera sees: hills, a tree, and the sun (our own drawing).
  var VIEW = '<svg viewBox="0 0 200 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="200" height="240" fill="#9fd3ee"/><circle cx="155" cy="50" r="20" fill="#ffd54f"/>' +
    '<path d="M0 160c40-40 80-40 120-10s60 10 80-10v100H0z" fill="#5d9b4d"/><path d="M0 195c50-25 120-20 200 0v45H0z" fill="#3f7a3a"/><path d="M62 190v-50h8v50z" fill="#6d4c33"/>' +
    '<circle cx="66" cy="122" r="28" fill="#2f6b33"/><path d="M118 190v-28l20-16 20 16v28z" fill="#e8c998"/><path d="M112 164l26-22 26 22z" fill="#9c4a2f"/><path d="M133 190v-16h10v16z" fill="#6d4c33"/></svg>';
})();
