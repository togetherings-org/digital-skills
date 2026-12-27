/*
  Edugame Devices: the phone's Camera: a pretend view, and a button that takes a photo. Each photo (scenario.camera.size
  MB, 4 by default) is saved in DCIM › Camera, in the phone's storage (devices/apps/files.js); with no room for one, it
  says so, as real phones do. Two quick presses of Power open it (scenario.buttons).
  Events: camera.photo { path }, camera.full. state(): { photos }. Targets: camera-shutter; the "camera-full" dialog's
  dialog:ok, and dialog:files, which opens the Files app.
*/
(function () {
  "use strict";
  var D = window.EdugameDevices;
  D.registerApp({
    id: "camera", name: "devices.app.camera", icon: "camera", color: "#3c4043",
    open: function (ctx) {
      var h = ctx.h, t = ctx.t, S = ctx.storage, photos = 0, said = "", next = 1201;
      var el = h("div", { "class": "egd-app egd-camera" });
      function draw() {
        el.innerHTML = "";
        el.appendChild(h("h2", { "class": "egd-sr", text: t("devices.app.camera"), tabindex: "-1", "data-focus": true }));
        el.appendChild(h("div", { "class": "egd-camera-view", role: "img", "aria-label": t("devices.camera.view"), html: VIEW }));
        el.appendChild(h("p", { "class": "egd-camera-said", role: "status", text: said }));
        el.appendChild(h("div", { "class": "egd-camera-bar" }, [h("button", { type: "button", "data-target": "camera-shutter", "aria-label": t("devices.camera.take"), title: t("devices.camera.take"), html: ctx.icon("shutter"), onclick: take })]));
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
      return { el: el, back: function () { return false; }, redraw: draw, state: function () { return { photos: photos }; } };
    }
  });
  // What the camera sees: hills, a tree, and the sun (our own drawing).
  var VIEW = '<svg viewBox="0 0 200 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="200" height="240" fill="#9fd3ee"/><circle cx="155" cy="50" r="20" fill="#ffd54f"/>' +
    '<path d="M0 160c40-40 80-40 120-10s60 10 80-10v100H0z" fill="#5d9b4d"/><path d="M0 195c50-25 120-20 200 0v45H0z" fill="#3f7a3a"/><path d="M62 190v-50h8v50z" fill="#6d4c33"/>' +
    '<circle cx="66" cy="122" r="28" fill="#2f6b33"/><path d="M118 190v-28l20-16 20 16v28z" fill="#e8c998"/><path d="M112 164l26-22 26 22z" fill="#9c4a2f"/><path d="M133 190v-16h10v16z" fill="#6d4c33"/></svg>';
})();
