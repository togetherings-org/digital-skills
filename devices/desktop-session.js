/*
  Edugame Devices: locking the pretend computer, signing out, other accounts, restarting, and shutting down. The app
  menu has their buttons when the scenario has power: true.
    scenario.users = [{ name: "Aminata", password: "..." }, { name: "Guest", guest: true, files: {...} }]
  The first is signed in, unless locked: true. A password left out isn't checked (any will do). A guest's files go
  when they sign out.
  Targets: power:lock, power:signout, power:restart, power:off, power:on, lock-password, lock-unlock, lock-user:<name>.
  Events: pc.lock, pc.unlock {user}, pc.wrong_password {caps}, pc.signout {user}, pc.signin {user, guest},
  pc.restart, pc.shutdown, pc.start. state().session is { locked, off, user, choosing }.
*/
(function () {
  "use strict";
  var D = window.EdugameDevices = window.EdugameDevices || {};
  var h = D.h;

  /** pc: { screen, t, emit, scenario(), caps(), enter(user) (starts a fresh desktop for them), leave(user), closeAll(), time() }. */
  D.pcSession = function (pc) {
    var t = pc.t, locked = false, off = false, user = null, out = false, wrong = false, typed = "";
    var cover = h("div", { "class": "egd-pc-lock", hidden: true });

    function users() { return pc.scenario().users || [{ name: t("devices.lock.user") }]; }
    function find(name) { return users().filter(function (u) { return u.name === name; })[0] || users()[0]; }

    function draw(focus) {
      cover.hidden = !locked && !off;
      cover.innerHTML = "";
      cover.className = "egd-pc-lock" + (off ? " egd-pc-off" : "");
      if (cover.hidden) return;
      if (off) {
        cover.appendChild(h("button", { type: "button", "class": "egd-pc-power-on", "data-target": "power:on", "aria-label": t("devices.lock.turn_on"), title: t("devices.lock.turn_on"),
          html: D.icon("power"), onclick: function () { off = false; if (users()[0].password || users().length > 1) { locked = true; out = true; } else { user = users()[0].name; pc.enter(find(user)); } draw(); pc.emit("pc.start"); } }));
        return;
      }
      var u = find(user);
      cover.appendChild(h("p", { "class": "egd-pc-lock-time", text: pc.time() }));
      var box = h("div", { "class": "egd-pc-lock-box" }, [h("span", { "class": "egd-pc-lock-face", html: D.icon("person") }), h("strong", { text: u.name })]);
      var input = null;
      if (u.password !== undefined) {
        input = h("input", { type: "password", "class": "egd-pc-input", "data-target": "lock-password", "aria-label": t("devices.lock.password"), placeholder: t("devices.lock.password"), autocomplete: "off" });
        input.value = typed;
        input.addEventListener("input", function () { typed = input.value; });
        input.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); enter(); } });
        box.appendChild(input);
        if (wrong) box.appendChild(h("p", { "class": "egd-pc-lock-wrong", role: "alert", text: t("devices.lock.wrong") }));
        if (pc.caps()) box.appendChild(h("p", { "class": "egd-pc-lock-caps", "data-target": "lock-caps", text: t("devices.lock.caps_on") }));
      }
      box.appendChild(h("button", { type: "button", "class": "egd-main", "data-target": "lock-unlock", text: t(out ? "devices.lock.sign_in" : "devices.lock.unlock"), onclick: enter }));
      cover.appendChild(box);
      if (users().length > 1) cover.appendChild(h("div", { "class": "egd-pc-lock-users", role: "group", "aria-label": t("devices.lock.users") }, users().map(function (x) {
        return h("button", { type: "button", "class": x.name === u.name ? "egd-on" : "", "aria-pressed": x.name === u.name ? "true" : "false", "data-target": "lock-user:" + x.name,
          onclick: function () { if (user !== x.name) { if (!out) { out = true; pc.leave(find(user)); } user = x.name; } wrong = false; typed = ""; draw(true); } },
          [h("span", { html: D.icon("person") }), h("span", { text: x.name })]);
      })));
      if (focus && input) input.focus();
    }
    function enter() {
      var u = find(user);
      if (u.password !== undefined && typed !== u.password) {
        wrong = true; typed = "";
        draw(true);
        pc.emit("pc.wrong_password", { user: u.name, caps: pc.caps() });
        return;
      }
      locked = false; wrong = false; typed = "";
      if (out) { out = false; pc.enter(u); draw(); pc.emit("pc.signin", { user: u.name, guest: !!u.guest }); }
      else { draw(); pc.emit("pc.unlock", { user: u.name }); }
    }

    return {
      el: cover,
      reset: function () { var sc = pc.scenario(); locked = !!sc.locked; off = false; out = false; wrong = false; typed = ""; user = users()[0].name; draw(); },
      redraw: function () { if (locked || off) draw(true); },
      blocked: function () { return locked || off; },
      state: function () { return { locked: locked, off: off, user: out ? null : user, choosing: locked ? user : null, typed: typed }; },
      act: function (what) {
        if (what === "lock") { locked = true; draw(true); pc.emit("pc.lock"); }
        if (what === "signout") { var u = find(user); locked = true; out = true; pc.leave(u); draw(); pc.emit("pc.signout", { user: u.name, guest: !!u.guest }); }
        if (what === "restart") { pc.enter(find(user)); pc.emit("pc.restart"); }
        if (what === "off") { off = true; pc.leave(find(user)); draw(); pc.emit("pc.shutdown"); }
      }
    };
  };
})();
