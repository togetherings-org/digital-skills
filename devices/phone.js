/*
  Edugame Devices: a pretend Android phone for lessons.

    var phone = EdugameDevices.phone(element, { t: words, scenario: {...}, web: pages });   // web: devices/web.js
    phone.on(function (event, state) { ... });    // every tap that does something
    phone.highlight(function (state) { return "nav:home"; });   // "show me": a ring round what to tap
    phone.reset(scenario);                         // start again

  Nothing here knows about the lessons: they give it a scenario (what's on the phone) and listen to its events.
  Apps plug in with EdugameDevices.registerApp (see apps/). Plain JavaScript for old phones: no libraries.
  Words come from opts.t(key, vars), keys like "devices.phone.pin_enter" (devices/README.md lists them).
*/
(function () {
  "use strict";
  var D = window.EdugameDevices = window.EdugameDevices || {};
  var APPS = D.apps = D.apps || {};

  /** An app: { id, name (word key), icon, color, open(ctx, args) -> { el, back(), show(args), state() } }. */
  D.registerApp = function (app) { APPS[app.id] = app; };

  var h = D.h;

  /** A tap, and a touch and hold (or a right-click), on one element: D.hold(el, onHold, onTap). Enter is a tap. */
  D.hold = function (el, onHold, onTap) {
    var timer = null, held = false, x0 = 0, y0 = 0;
    function cancel() { if (timer !== null) { clearTimeout(timer); timer = null; } }
    el.addEventListener("pointerdown", function (e) {
      if (e.button) return;
      held = false; x0 = e.clientX; y0 = e.clientY;
      cancel();
      timer = setTimeout(function () { timer = null; held = true; onHold(); }, 550);
    });
    el.addEventListener("pointermove", function (e) { if (Math.abs(e.clientX - x0) + Math.abs(e.clientY - y0) > 12) cancel(); });
    ["pointerup", "pointerleave", "pointercancel"].forEach(function (n) { el.addEventListener(n, cancel); });
    el.addEventListener("contextmenu", function (e) { e.preventDefault(); cancel(); if (!held) { held = true; onHold(); } });
    if (onTap) el.addEventListener("click", function (e) { if (held) { held = false; e.preventDefault(); return; } onTap(e); });
  };

  function copy(v) { return v === undefined ? v : JSON.parse(JSON.stringify(v)); }

  var DEFAULTS = {
    pin: "1234",
    locked: true,
    time: "09:41",
    date: "",
    battery: 78,
    network: "Faya Mobile",
    wifiName: "Faya Home",
    settings: { wifi: false, data: true, airplane: false, torch: false, dark: false, hotspot: false, saver: false,
                // Phone settings: sound, display, battery, and accessibility
                ring: 6, media: 7, alarm: 8, mode: "sound", dnd: false, brightness: 70, font: "default", timeout: "1m",
                batterySaver: false, talkback: false, magnify: false, captions: false, mono: false, hold: "medium", autoRotate: true, fingerprint: false, doublePower: "camera" },
    dock: ["phone", "messages", "browser", "camera"],
    home: ["clock", "gallery", "settings", "store", "pay", "plenty-heaps", "bobo-na-mi"],
    notifications: []
  };
  var TILES = [
    { key: "wifi", icon: "wifi", word: "devices.tile.wifi" },
    { key: "data", icon: "data", word: "devices.tile.data" },
    { key: "airplane", icon: "airplane", word: "devices.tile.airplane" },
    { key: "torch", icon: "torch", word: "devices.tile.torch" },
    { key: "dark", icon: "moon", word: "devices.tile.dark" }
  ];
  // Tiles that can be added to the quick settings (Edit): scenario.tiles lists the ones there at first.
  var MORE_TILES = [
    { key: "hotspot", icon: "hotspot", word: "devices.settings.hotspot" },
    { key: "batterySaver", icon: "battery_saver", word: "devices.settings.batterySaver" },
    { key: "dnd", icon: "dnd", word: "devices.settings.dnd" },
    { key: "autoRotate", icon: "rotate", word: "devices.settings.autoRotate" }
  ];
  var BOOT_MS = 1400;

  D.phone = function (container, opts) {
    opts = opts || {};
    var t = opts.t || function (k) { return k; };
    var listeners = [], hint = null;
    var sc, st, apps, notes;

    var root = h("div", { "class": "egd-phone", role: "group" });
    var screen = h("div", { "class": "egd-screen" });
    var status = h("button", { "class": "egd-status", type: "button", "data-target": "status-bar" });
    var main = h("div", { "class": "egd-main" });
    var shade = h("div", { "class": "egd-shade", hidden: true });
    var nav = h("div", { "class": "egd-nav", role: "toolbar" });
    var live = h("div", { "class": "egd-live", "aria-live": "polite" });
    var dialog = null, dialogKind = null, storage = null, pm = null;      // pm: the installed apps (devices/apps/installer.js)
    screen.appendChild(status);
    screen.appendChild(main);
    screen.appendChild(shade);
    var kb = D.phoneKeyboard ? D.phoneKeyboard(function (k, v) { return t(k, v); }, function (type, detail) { emit(type, detail); }) : null;
    if (kb) screen.appendChild(kb.el);      // the on-screen keyboard, under the app, when a text box has the focus
    screen.appendChild(nav);
    root.appendChild(screen);
    var side = h("div", { "class": "egd-edge", hidden: true });       // the buttons on the phone's side (scenario.buttons)
    root.appendChild(side);
    root.appendChild(live);
    container.appendChild(root);

    // ------------------------------------------------------------------ events

    function emit(type, detail) {
      if (type === "permission.set" && sc.using) renderStatus();       // an app that may not use the microphone stops
      var e = detail || {};
      e.type = type;
      var s = state();
      listeners.slice().forEach(function (fn) { fn(e, s); });
    }
    function say(text) { live.textContent = ""; setTimeout(function () { live.textContent = text; }, 30); }

    function state() {
      var inst = st.emergency || st.app && apps[st.app];
      return {
        locked: st.locked, pinPad: st.pinPad, pinEntered: st.entered.length, view: st.view, app: st.app, shade: st.shade,
        recents: st.recents.slice(), settings: copy(st.settings), dialog: !!dialog, dialogKind: dialog ? dialogKind : null, emergency: !!st.emergency,
        keyboard: kb ? kb.state() : null, clipboard: st.clipboard, zoomed: !!st.zoom,
        talkback: st.settings.talkback ? { focus: tbSel && root.contains(tbSel) ? tbSel.getAttribute("data-target") : null } : null,
        network: sc.networks ? { wifi: wifiNow() ? st.wifiName : null, internet: connection().internet } : null,
        storage: storage ? storage.summary() : null, tiles: st.tiles.slice(), editingTiles: !!st.editTiles,
        split: st.split ? { top: st.split.top, bottom: st.split.bottom } : null, splitPick: st.splitPick || null, frozen: st.frozen.slice(),
        installed: pm ? pm.summary() : null, installing: pm ? pm.installing() : null, sources: pm ? pm.sources() : null,
        openWith: D.openers ? D.openers.summary(sc) : null, updates: D.updates ? D.updates.summary(sc) : null,   // apps/software.js
        appState: inst && inst.state ? inst.state() : null
      };
    }

    // ------------------------------------------------------------------ the parts

    // An app that's on the phone: one of the devices' own, or one that was installed (devices/apps/installer.js).
    function appOf(id) {
      if (pm && !pm.has(id)) return null;
      return (pm && pm.app(id)) || APPS[id] || null;
    }
    function appName(id) { var a = appOf(id) || APPS[id]; return !a ? id : a.label || t(a.name); }

    function appIcon(id, label, target, onclick) {
      var a = appOf(id) || {};
      var b = h("button", { "class": "egd-appicon", type: "button", "data-target": target || "app:" + id, onclick: pm ? null : onclick },
        [h("span", { "class": "egd-appicon-img", style: "background:" + (a.color || "#555"), html: D.icon(a.icon) }),
         label === false ? null : h("span", { "class": "egd-appicon-name", text: appName(id) })]);
      if (pm) D.hold(b, function () { iconMenu(id); }, onclick);
      return b;
    }
    // Touch and hold an app's icon: App info, and Uninstall for an app that was installed.
    function iconMenu(id) {
      emit("icon.menu", { app: id });
      var items = [{ label: t("devices.installer.app_info"), target: "icon:info", run: function () { openApp("settings", { page: "apps", app: id }, "icon"); } }];
      if (pm.installed(id)) items.push({ label: t("devices.installer.uninstall"), target: "icon:uninstall", run: function () { pm.askUninstall(id, "icon"); } });
      showDialog("", items, { title: appName(id), icon: appOf(id), kind: "icon-menu", stack: true });
    }

    // Apps that are using the camera, the microphone, or the location right now (scenario.using: [{ app, permission }]), while
    // they're allowed to: a green sign at the top, as on newer phones, and which app it is in the notification panel.
    function using() {
      return (sc.using || []).filter(function (u) { return pm && pm.permissions(u.app).some(function (x) { return x.id === u.permission && x.value === "allow"; }); });
    }
    var USING = { camera: "camera", microphone: "mic", location: "place" };
    function renderStatus() {
      var s = st.settings, onWall = st.view === "lock" || st.view === "home" || st.view === "drawer" || st.view === "recents";
      status.className = "egd-status" + (onWall ? " egd-on-wall" : "");
      status.setAttribute("aria-label", t("devices.phone.status_bar") + ". " + statusWords());
      status.setAttribute("aria-expanded", st.shade ? "true" : "false");
      var icons = [], net = connection(), wifi = wifiNow();
      using().forEach(function (u) { icons.push('<span class="egd-using">' + D.icon(USING[u.permission]) + "</span>"); });
      if (s.mode === "vibrate") icons.push(D.icon("vibrate"));
      if (s.mode === "silent") icons.push(D.icon("mute"));
      if (s.dnd) icons.push(D.icon("dnd"));
      if (s.talkback) icons.push(D.icon("accessibility"));
      if (s.airplane) icons.push(D.icon("airplane"));
      else {
        if (s.hotspot) icons.push(D.icon("hotspot"));
        if (s.wifi) icons.push(D.icon(net && wifi && !wifi.internet ? "wifi_alert" : "wifi"));
        icons.push(D.icon("signal"));
        if (s.data && !(wifi && wifi.internet) && !(s.wifi && !sc.networks)) icons.push('<span class="egd-4g">' + (sc.gen || "4G") + "</span>");
      }
      status.innerHTML = '<span class="egd-time">' + sc.time + "</span>" +
        '<span class="egd-status-icons">' + icons.join("") + '<span class="egd-battery">' + D.icon(s.batterySaver ? "battery_saver" : "battery") +
        "<span>" + sc.battery + "%</span></span></span>";
    }
    function statusWords() {
      var s = st.settings, out = [sc.time];
      using().forEach(function (u) { out.push(t("devices.phone.in_use", { part: t("devices.installer.perm_" + u.permission) })); });
      if (s.airplane) out.push(t("devices.tile.airplane"));
      else {
        var w = wifiNow();
        out.push(w && !w.internet ? t("devices.settings.no_internet", { name: w.name }) : t(s.wifi ? "devices.phone.wifi_on" : "devices.phone.wifi_off"));
        if (s.hotspot) out.push(t("devices.settings.hotspot"));
        if (s.data && !s.wifi) out.push(t("devices.tile.data") + " " + (sc.gen || "4G"));
      }
      out.push(t("devices.phone.battery", { n: sc.battery }));
      return out.join(", ");
    }

    function renderNav() {
      nav.innerHTML = "";
      nav.setAttribute("aria-label", t("devices.phone.nav"));
      [["back", "devices.nav.back"], ["home", "devices.nav.home"], ["recent", "devices.nav.recent"]].forEach(function (b) {
        nav.appendChild(h("button", { "class": "egd-navbtn", type: "button", "data-target": "nav:" + b[0],
          "aria-label": t(b[1]), html: D.icon(b[0]), onclick: function () { press(b[0]); } }));
      });
    }

    function renderShade() {
      shade.hidden = !st.shade;
      if (!st.shade) { shade.innerHTML = ""; return; }
      shade.innerHTML = "";
      var tiles = h("div", { "class": "egd-tiles" });
      if (st.editTiles) { shade.appendChild(tileEditor()); return; }
      TILES.concat(MORE_TILES).filter(function (x) { return st.tiles.indexOf(x.key) >= 0; }).sort(function (a, b) { return st.tiles.indexOf(a.key) - st.tiles.indexOf(b.key); }).forEach(function (tile) {
        var on = !!st.settings[tile.key];
        tiles.appendChild(h("button", { "class": "egd-tile" + (on ? " egd-on" : ""), type: "button", "data-target": "tile:" + tile.key,
          role: "switch", "aria-checked": on ? "true" : "false",
          onclick: function () { set(tile.key, !st.settings[tile.key], "tile"); } },
          [h("span", { "class": "egd-tile-icon", html: D.icon(tile.icon) }), h("span", { text: t(tile.word) })]));
      });
      var list = h("div", { "class": "egd-notes", role: "list", "aria-label": t("devices.phone.notifications") });
      using().forEach(function (u) {
        list.appendChild(h("div", { role: "listitem" }, [h("button", { "class": "egd-note", type: "button", "data-target": "using:" + u.app, onclick: function () {
          st.shade = false; emit("using.open", { app: u.app, permission: u.permission }); openApp("settings", { page: "apps", app: u.app }, "notification");
        } }, [h("span", { "class": "egd-note-icon egd-using-note", html: D.icon(USING[u.permission]) }),
          h("span", { "class": "egd-note-text" }, [h("strong", { text: t("devices.phone.using_" + u.permission) }), h("span", { text: pm.name(u.app) })])])]));
      });
      if (!notes.length && !using().length) list.appendChild(h("p", { "class": "egd-empty", text: t("devices.phone.no_notifications") }));
      notes.forEach(function (n) {
        list.appendChild(h("div", { role: "listitem" }, [h("button", { "class": "egd-note", type: "button", "data-target": "note:" + n.id,
          onclick: function () { tapNote(n); } },
          [h("span", { "class": "egd-note-icon", style: "background:" + ((appOf(n.app) || {}).color || "#555"), html: D.icon((appOf(n.app) || {}).icon) }),
           h("span", { "class": "egd-note-text" }, [h("strong", { text: n.title }), h("span", { text: n.text })])])]));
      });
      var panel = h("div", { "class": "egd-shade-panel", role: "dialog", "aria-label": t("devices.phone.shade") }, [tiles,
        h("div", { "class": "egd-shade-tools" }, [
          h("button", { type: "button", "class": "egd-icon-btn", "data-target": "tiles-edit", "aria-label": t("devices.phone.edit_tiles"), title: t("devices.phone.edit_tiles"), html: D.icon("pencil"),
            onclick: function () { st.editTiles = true; emit("tiles.edit"); render(); } }),
          h("button", { type: "button", "class": "egd-icon-btn", "data-target": "power-menu", "aria-label": t("devices.phone.power_menu"), title: t("devices.phone.power_menu"), html: D.icon("off"), onclick: powerMenu })]), list,
        h("button", { "class": "egd-shade-close", type: "button", "data-target": "shade-close", "aria-label": t("devices.phone.close_shade"),
          html: D.icon("up"), onclick: function () { closeShade(); } })]);
      shade.appendChild(panel);
      shade.appendChild(h("button", { "class": "egd-scrim", type: "button", tabindex: "-1", "aria-hidden": "true", onclick: function () { closeShade(); } }));
      swipe(panel, { up: closeShade });
    }

    // Editing the quick settings: the tiles there now (tap one to take it out), and the others (tap one to add it).
    function tileEditor() {
      function part(word, list, add) {
        var grid = h("div", { "class": "egd-tiles" });
        list.forEach(function (x) {
          grid.appendChild(h("button", { type: "button", "class": "egd-tile", "data-target": (add ? "tile-add:" : "tile-remove:") + x.key, "aria-label": t(add ? "devices.phone.add_tile" : "devices.phone.remove_tile", { name: t(x.word) }), onclick: function () {
            st.tiles = add ? st.tiles.concat(x.key) : st.tiles.filter(function (k) { return k !== x.key; });
            emit("tiles.change", { key: x.key, added: add });
            render();
          } }, [h("span", { "class": "egd-tile-icon", html: D.icon(x.icon) }), h("span", { text: t(x.word) }), h("strong", { "class": "egd-tile-sign", "aria-hidden": "true", text: add ? "+" : "−" })]));
        });
        return h("div", {}, [h("h3", { "class": "egd-list-head", text: t(word) }), grid]);
      }
      var all = TILES.concat(MORE_TILES);
      return h("div", { "class": "egd-shade-panel egd-tile-editor", role: "dialog", "aria-label": t("devices.phone.edit_tiles") }, [
        part("devices.phone.tiles_now", st.tiles.map(function (k) { return all.filter(function (x) { return x.key === k; })[0]; }).filter(Boolean), false),
        part("devices.phone.tiles_more", all.filter(function (x) { return st.tiles.indexOf(x.key) < 0; }), true),
        h("div", { "class": "egd-app-buttons" }, [h("button", { type: "button", "class": "egd-button", "data-target": "tiles-done", text: t("devices.installer.done"), onclick: function () { st.editTiles = false; emit("tiles.done"); render(); } })])]);
    }

    // ---------------------------------------------------------------- the views

    function renderMain() {
      var inside = root.contains(document.activeElement) && document.activeElement !== document.body;
      main.innerHTML = "";
      main.className = "egd-main egd-view-" + st.view;
      if (st.view === "lock") main.appendChild(st.emergency ? st.emergency.el : st.pinPad ? pinView() : lockView());
      else if (st.view === "home") main.appendChild(homeView());
      else if (st.view === "drawer") main.appendChild(drawerView());
      else if (st.view === "recents") main.appendChild(recentsView());
      else if (st.view === "split") main.appendChild(splitView());
      else if (st.view === "boot") main.appendChild(h("div", { "class": "egd-boot", role: "status" }, [h("strong", { text: "Faya OS" }), h("span", { text: t("devices.phone.starting") })]));
      else if (st.view === "app") main.appendChild(st.frozen.indexOf(st.app) >= 0 ? frozenView() : apps[st.app].el);
      if (dialog) main.appendChild(dialog);
      if (inside) {
        var first = main.querySelector("[data-focus]") || main.querySelector("button, input");
        if (first) first.focus();
      }
    }

    function render() {
      root.setAttribute("aria-label", t("devices.phone.name"));
      if (st.settings.dark) root.setAttribute("data-dark", ""); else root.removeAttribute("data-dark");
      // Display settings reach the whole phone: text size, and brightness.
      root.setAttribute("data-font", st.settings.font || "default");
      screen.style.filter = (st.settings.bedtime ? "grayscale(1) " : "") + (st.settings.brightness >= 100 ? "" : "brightness(" + (0.45 + 0.55 * st.settings.brightness / 100).toFixed(2) + ")");
      renderStatus();
      renderNav();
      renderSide();
      renderShade();
      renderMain();
      glow();
    }

    // Two apps at once: the first on top. The bar between them closes one: the other gets the whole screen.
    function splitView() {
      function half(id, where) { return h("div", { "class": "egd-half", "data-target": "split:" + where, role: "group", "aria-label": appName(id) }, [apps[id].el]); }
      return h("div", { "class": "egd-split" }, [half(st.split.top, "top"),
        h("div", { "class": "egd-split-bar" }, ["top", "bottom"].map(function (where) {
          return h("button", { type: "button", "data-target": "split-close:" + where, text: t("devices.phone.close_app", { app: appName(st.split[where]) }), onclick: function () { closeSplit(where); } });
        })), half(st.split.bottom, "bottom")]);
    }
    function closeSplit(which) {
      var keep = st.split[which === "top" ? "bottom" : "top"], gone = st.split[which];
      st.split = null;
      openApp(keep, null, "split");
      emit("split.close", { app: gone, kept: keep });
    }
    // An app that stopped working (scenario.frozen): it doesn't answer, and after a tap the phone offers to close it.
    function frozenView() {
      var id = st.app;
      return h("div", { "class": "egd-frozen" }, [apps[id].el, h("button", { type: "button", "class": "egd-frozen-over", "data-target": "frozen", "aria-label": appName(id), onclick: function () {
        emit("app.frozen", { app: id });
        showDialog(t("devices.phone.not_responding", { app: appName(id) }), [{ label: t("devices.phone.wait"), target: "dialog:wait" },
          { label: t("devices.phone.close_frozen"), target: "dialog:close", run: function () { closeApp(id); } }], { kind: "frozen" });
      } })]);
    }

    // ---------------------------------------------------------------- the side buttons, and the power menu

    // scenario.buttons: Volume up, Volume down, and Power on the phone's side. Power: a press locks the phone, two quick
    // presses open the camera or the flashlight (Settings › Gestures), and holding it opens the power menu.
    var presses = 0, pressTimer = null, volumeTimer = null, bootTimer = null;
    function renderSide() {
      var on = !!sc.buttons;
      side.hidden = !on;
      root.classList.toggle("egd-with-edge", on);
      if (!on || side.firstChild) { relabelSide(); return; }
      [["volume-up", "volume", function () { volume(1); }], ["volume-down", "volume_down", function () { volume(-1); }]].forEach(function (b) {
        side.appendChild(h("button", { type: "button", "data-target": b[0], html: D.icon(b[1]), onclick: b[2] }));
      });
      var power = h("button", { type: "button", "class": "egd-power", "data-target": "power", html: D.icon("off") });
      D.hold(power, function () { presses = 0; powerMenu(); }, function () {
        presses++;
        clearTimeout(pressTimer);
        if (presses >= 2) { presses = 0; doublePower(); return; }
        pressTimer = setTimeout(function () { presses = 0; lock(); }, 450);
      });
      side.appendChild(power);
      relabelSide();
    }
    function relabelSide() {
      Array.prototype.forEach.call(side.children, function (b) { var k = b.getAttribute("data-target").replace("-", "_"); b.setAttribute("aria-label", t("devices.phone." + k)); b.title = t("devices.phone." + k); });
    }
    function volume(by) {
      if (st.view === "boot") return;
      var v = Math.max(0, Math.min(10, st.settings.media + by));
      emit("volume.press", { up: by > 0 });
      set("media", v, "button");
      var bar = screen.querySelector(".egd-volume") || screen.appendChild(h("div", { "class": "egd-volume", "aria-hidden": "true" }));
      bar.innerHTML = D.icon(v ? "volume" : "mute") + '<span class="egd-store-bar"><span style="width:' + v * 10 + '%"></span></span>';
      say(t("devices.settings.media") + ": " + v);
      clearTimeout(volumeTimer);
      volumeTimer = setTimeout(function () { if (bar.parentNode) bar.parentNode.removeChild(bar); }, 1500);
    }
    function lock() {
      if (st.view === "boot" || st.locked) return;
      if (kb) kb.detach();
      dialog = null; st.shade = false; st.split = null; st.splitPick = null;
      st.locked = true; st.view = "lock"; st.pinPad = false; st.entered = "";
      emit("lock");
      render();
    }
    function doublePower() {
      if (st.view === "boot") return;
      var what = st.settings.doublePower;
      emit("power.double", { opens: what });
      if (what === "torch") set("torch", !st.settings.torch, "button");
      if (what === "camera") {                       // the camera opens even over a locked phone; here it unlocks it too
        st.locked = false; st.pinPad = false;
        openApp("camera", null, "button");
      }
    }
    function powerMenu() {
      if (st.view === "boot") return;
      st.shade = false;
      render();
      emit("power.menu");
      showDialog("", (sc.screenshots ? [{ label: t("devices.phone.screenshot"), target: "power:screenshot", run: screenshot }] : []).concat([{ label: t("devices.phone.restart"), target: "power:restart", run: restart }, { label: t("devices.phone.power_off"), target: "power:off", run: function () { emit("phone.off"); restart(); } },
        { label: t("devices.phone.cancel"), target: "dialog:cancel" }]), { title: t("devices.phone.power"), kind: "power", stack: true });
    }
    // A picture of what's on the screen (scenario.screenshots puts it in the power menu, as on many phones); in the
    // phone's files, when it has some. screenshot { view, in: the app on the screen, name }.
    var shots = 0;
    function screenshot() {
      var name = "Screenshot_" + String(sc.time || "09:41").replace(":", "") + (shots++ ? "_" + shots : "") + ".png";
      if (storage && storage.isFolder("internal/Pictures/Screenshots")) storage.add("internal/Pictures/Screenshots", name, { type: "image", size: 0.9 });
      say(t("devices.phone.screenshot_saved"));
      var saved = h("div", { "class": "egd-toast egd-shot", "aria-hidden": "true", text: t("devices.phone.screenshot_saved") });
      screen.appendChild(saved);
      setTimeout(function () { if (saved.parentNode) saved.parentNode.removeChild(saved); }, 2000);
      emit("screenshot", { view: st.view, "in": st.view === "app" ? st.app : null, name: name });
    }
    // Restarting closes every app, and a frozen one works again. (Power off does the same here: it starts again by itself.)
    function restart() {
      if (kb) kb.detach();
      apps = {}; st.recents = []; st.frozen = []; st.app = null; st.split = null; st.splitPick = null; st.shade = false;
      st.locked = true; st.pinPad = false; st.entered = ""; st.view = "boot"; st.restarted = true;
      emit("phone.restart");
      render();
      bootTimer = setTimeout(function () { st.view = "lock"; emit("phone.started"); render(); }, BOOT_MS);
    }

    function lockView() {
      var v = h("div", { "class": "egd-lock" }, [
        h("div", { "class": "egd-lock-time", text: sc.time }),
        h("div", { "class": "egd-lock-date", text: sc.date }),
        notes.length ? h("p", { "class": "egd-lock-notes", text: t("devices.phone.lock_notes", { n: notes.length }) }) : null,
        h("div", { "class": "egd-lock-bottom" }, [
          st.settings.fingerprint && !st.restarted ? h("button", { "class": "egd-finger", type: "button", "data-target": "lock-finger", "aria-label": t("devices.phone.finger_unlock"), html: D.icon("fingerprint"),
            onclick: function () { unlock("fingerprint"); } }) : null,
          st.settings.fingerprint && st.restarted ? h("p", { "class": "egd-lock-notes", text: t("devices.phone.pin_first") }) : null,
          h("button", { "class": "egd-unlock", type: "button", "data-target": "lock", "data-focus": true, onclick: showPin },
            [h("span", { html: D.icon("lock") }), h("span", { text: t("devices.phone.swipe_unlock") })]),
          APPS.phone ? h("button", { "class": "egd-lock-emergency", type: "button", "data-target": "lock-emergency", onclick: openEmergency },
            [h("span", { html: D.icon("emergency") }), h("span", { text: t("devices.phone.emergency_call") })]) : null
        ])
      ]);
      swipe(v, { up: showPin, down: openShade });
      return v;
    }

    function pinView() {
      var dots = h("div", { "class": "egd-pin-dots", "aria-hidden": "true" });
      for (var i = 0; i < sc.pin.length; i++) dots.appendChild(h("span", { "class": i < st.entered.length ? "egd-full" : "" }));
      var pad = h("div", { "class": "egd-pin-pad" });
      ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"].forEach(function (k) {
        if (k === "") { pad.appendChild(h("span")); return; }
        if (k === "del") {
          pad.appendChild(h("button", { "class": "egd-key egd-key-del", type: "button", "data-target": "pin:del", "aria-label": t("devices.phone.pin_delete"),
            html: D.icon("backspace"), onclick: function () { st.entered = st.entered.slice(0, -1); renderMain(); glow(); } }));
          return;
        }
        pad.appendChild(h("button", { "class": "egd-key", type: "button", "data-target": "pin:" + k, text: k, onclick: function () { pinKey(k); } }));
      });
      var v = h("div", { "class": "egd-pin" }, [
        h("span", { "class": "egd-pin-lock", html: D.icon("lock") }),
        h("p", { "class": "egd-pin-say", "data-focus": true, tabindex: "-1", text: st.pinWrong ? t("devices.phone.pin_wrong") : t("devices.phone.pin_enter") }),
        dots,
        h("p", { "class": "egd-sr", text: t("devices.phone.pin_count", { n: st.entered.length, total: sc.pin.length }) }),
        pad
      ]);
      v.addEventListener("keydown", function (e) {
        if (/^[0-9]$/.test(e.key)) { e.preventDefault(); pinKey(e.key); }
        else if (e.key === "Backspace") { e.preventDefault(); st.entered = st.entered.slice(0, -1); renderMain(); }
      });
      return v;
    }

    function homeView() {
      var grid = h("div", { "class": "egd-grid" });
      sc.home.forEach(function (id) { if (appOf(id)) grid.appendChild(appIcon(id, null, null, function () { openApp(id); })); });
      var dock = h("div", { "class": "egd-dock" });
      sc.dock.forEach(function (id) { if (appOf(id)) dock.appendChild(appIcon(id, false, null, function () { openApp(id); })); });
      Array.prototype.forEach.call(dock.querySelectorAll("button"), function (b) { b.setAttribute("aria-label", appName(b.getAttribute("data-target").slice(4))); });
      var v = h("div", { "class": "egd-home" }, [grid,
        h("button", { "class": "egd-all-apps", type: "button", "data-target": "all-apps", "aria-label": t("devices.phone.all_apps"),
          html: D.icon("up"), onclick: openDrawer }),
        dock]);
      swipe(v, { up: openDrawer, down: openShade });
      return v;
    }

    function drawerView() {
      var ids = Object.keys(APPS).concat(pm ? pm.ids().filter(function (id) { return !APPS[id]; }) : [])
        .filter(function (id) { return appOf(id) && (!D.hasExtra || D.hasExtra(appOf(id), sc)) && (!sc.only || sc.only.indexOf(id) >= 0 || (pm && pm.installed(id))) && !(appOf(id).hidden && sc.home.concat(sc.dock).indexOf(id) < 0); });
      ids.sort(function (a, b) { return appName(a).localeCompare(appName(b)); });
      var grid = h("div", { "class": "egd-grid" });
      ids.forEach(function (id) { grid.appendChild(appIcon(id, null, null, function () { openApp(id); })); });
      var v = h("div", { "class": "egd-drawer" }, [h("h2", { "class": "egd-drawer-title", text: st.splitPick ? t("devices.phone.split_choose") : t("devices.phone.all_apps"), tabindex: "-1", "data-focus": true }), grid]);
      swipe(v, { down: function () { if (v.scrollTop <= 0) goHome(); } });
      return v;
    }

    function recentsView() {
      var v = h("div", { "class": "egd-recents" });
      v.appendChild(h("h2", { "class": "egd-sr", text: t("devices.nav.recent"), tabindex: "-1", "data-focus": true }));
      if (!st.recents.length) {
        v.appendChild(h("p", { "class": "egd-recents-empty", text: t("devices.phone.no_recents") }));
        return v;
      }
      var row = h("div", { "class": "egd-cards" });
      st.recents.forEach(function (id) {
        var a = appOf(id);
        row.appendChild(h("div", { "class": "egd-card" }, [
          h("div", { "class": "egd-card-top" }, [
            h("button", { type: "button", "class": "egd-card-icon egd-card-menu", style: "background:" + a.color, html: D.icon(a.icon), "data-target": "card-menu:" + id,
              "aria-label": t("devices.phone.card_menu", { app: appName(id) }), onclick: function () { cardMenu(id); } }),
            h("span", { "class": "egd-card-name", text: appName(id) }),
            h("button", { "class": "egd-card-close", type: "button", "data-target": "close:" + id,
              "aria-label": t("devices.phone.close_app", { app: appName(id) }), html: D.icon("close"), onclick: function () { closeApp(id); } })
          ]),
          h("button", { "class": "egd-card-body", type: "button", "data-target": "card:" + id,
            "aria-label": t("devices.phone.switch_to", { app: appName(id) }), onclick: function () { openApp(id, null, "recents"); } },
            [h("span", { "class": "egd-card-big", style: "color:" + a.color, html: D.icon(a.icon) })])
        ]));
      });
      v.appendChild(row);
      v.appendChild(h("button", { "class": "egd-clear", type: "button", "data-target": "clear-all", text: t("devices.phone.clear_all"),
        onclick: function () { st.recents.slice().forEach(function (id) { closeApp(id, true); }); emit("recents.clear"); render(); } }));
      return v;
    }

    // An app's icon at the top of its card: App info, and Split screen (then the other app is chosen).
    function cardMenu(id) {
      emit("card.menu", { app: id });
      var items = [{ label: t("devices.phone.split"), target: "card:split", run: function () { st.splitPick = id; st.view = "drawer"; emit("split.start", { app: id }); render(); } }];
      if (pm) items.unshift({ label: t("devices.installer.app_info"), target: "card:info", run: function () { openApp("settings", { page: "apps", app: id }, "recents"); } });
      showDialog("", items, { title: appName(id), icon: appOf(id), kind: "card-menu", stack: true });
    }

    // ---------------------------------------------------------------- actions

    // The locked phone's Emergency call: the Phone app's emergency dialer, over the lock screen, with no PIN.
    function openEmergency() {
      if (!APPS.phone || st.view !== "lock") return;
      st.pinPad = false;
      st.emergency = APPS.phone.open(context("phone"), { emergency: true });
      emit("emergency.open");
      render();
    }

    function showPin() {
      if (st.view !== "lock" || st.pinPad) return;
      st.pinPad = true; st.entered = ""; st.pinWrong = false;
      emit("lock.swipe");
      render();
    }
    function pinKey(k) {
      if (st.entered.length >= sc.pin.length) return;
      st.entered += k;
      st.pinWrong = false;
      if (st.entered.length < sc.pin.length) { renderMain(); glow(); return; }
      if (st.entered === sc.pin) unlock();
      else {
        st.entered = ""; st.pinWrong = true;
        say(t("devices.phone.pin_wrong"));
        emit("pin.wrong");
        renderMain(); glow();
      }
    }
    function unlock(by) {
      st.restarted = false;                          // after a restart, the PIN comes first: then fingerprints work again
      st.locked = false; st.pinPad = false; st.entered = "";
      st.view = "home";
      emit("unlock", { by: by || "pin" });
      var go = st.afterUnlock;
      st.afterUnlock = null;
      if (go) { openNote(go); return; }
      render();
    }

    function goHome() {
      if (st.locked) return;
      st.view = "home"; st.shade = false; st.app = null; st.split = null; st.splitPick = null;
      render();
    }
    function openDrawer() {
      if (st.locked) return;
      st.view = "drawer"; st.splitPick = null;
      emit("drawer.open");
      render();
    }

    function openApp(id, args, from) {
      var a = appOf(id);
      if (!a) return;
      st.shade = false;
      if (kb) kb.detach();
      if (!apps[id]) apps[id] = a.open(context(id), args);
      else if (args && apps[id].show) apps[id].show(args);
      st.recents = [id].concat(st.recents.filter(function (r) { return r !== id; }));
      var top = st.splitPick;
      st.splitPick = null; st.split = null;
      if (top && top !== id && apps[top]) {
        st.split = { top: top, bottom: id };
        st.view = "split"; st.app = id;
        emit("split.open", { top: top, bottom: id });
        render();
        return;
      }
      st.view = "app"; st.app = id;
      emit("app.open", { app: id, from: from || "home" });
      render();
      if (apps[id] && apps[id].shown) apps[id].shown();       // it's on the screen now: it may ask for a permission
    }
    function closeApp(id, quiet) {
      delete apps[id];
      st.frozen = st.frozen.filter(function (r) { return r !== id; });
      if (st.split && (st.split.top === id || st.split.bottom === id)) { st.split = null; if (st.view === "split") st.view = "home"; }
      st.recents = st.recents.filter(function (r) { return r !== id; });
      if (st.app === id) { st.app = null; if (st.view === "app") st.view = "home"; }
      if (!quiet) { emit("app.close", { app: id }); render(); }
    }

    function press(button) {
      if (st.view === "boot") return;
      if (button !== "back") st.splitPick = null;
      if (dialog) { closeDialog(); return; }
      if (kb && kb.open()) {                    // Back first hides the keyboard; Home and Recent apps hide it too
        kb.detach();
        if (button === "back") { emit("nav.back", { keyboard: true }); glow(); return; }
      }
      if (button === "back") {
        if (st.shade && st.editTiles) { st.editTiles = false; emit("nav.back"); render(); return; }
        if (st.shade) { closeShade(); emit("nav.back"); return; }
        if (st.view === "split") { if (apps[st.app].back && apps[st.app].back()) render(); else goHome(); emit("nav.back"); return; }
        if (st.splitPick) { st.splitPick = null; st.view = "recents"; emit("nav.back"); render(); return; }
        if (st.view === "lock" && st.emergency) {
          if (!(st.emergency.back && st.emergency.back())) st.emergency = null;
          emit("nav.back"); render(); return;
        }
        if (st.view === "lock") { if (st.pinPad) { st.pinPad = false; st.afterUnlock = null; render(); } emit("nav.back"); return; }
        if (st.view === "app" && st.frozen.indexOf(st.app) < 0 && apps[st.app].back && apps[st.app].back()) { emit("nav.back", { app: st.app }); render(); return; }
        if (st.view === "recents" && st.app && apps[st.app]) { st.view = "app"; emit("nav.back"); render(); return; }
        st.view = "home"; st.app = null;
        emit("nav.back");
        render();
        return;
      }
      if (st.locked) { emit("nav." + button, { ignored: true }); return; }
      st.shade = false;
      if (button === "home") { st.view = "home"; st.app = null; st.split = null; emit("nav.home"); render(); return; }
      if (button === "recent") {
        if (st.view === "recents") {           // pressed twice: back to the app before
          if (st.recents[0]) { openApp(st.recents[0], null, "recents"); return; }
          st.view = "home";
        } else { st.view = "recents"; st.split = null; }
        emit("nav.recent");
        render();
      }
    }

    function openShade() {
      if (st.shade) return;
      if (st.view === "boot") return;
      st.shade = true; st.editTiles = false;
      emit("shade.open");
      render();
      var first = shade.querySelector(".egd-tile");
      if (first && root.contains(document.activeElement)) first.focus();
    }
    function closeShade() {
      if (!st.shade) return;
      st.shade = false;
      emit("shade.close");
      render();
      if (root.contains(document.activeElement) || document.activeElement === document.body) status.focus();
    }

    function tapNote(n) {
      emit("notification.tap", { id: n.id, app: n.app });
      if (st.locked) {          // a phone asks for the PIN first, then opens it
        st.shade = false; st.afterUnlock = n;
        st.view = "lock"; st.pinPad = true; st.entered = ""; st.pinWrong = false;
        render();
        return;
      }
      openNote(n);
    }
    // ---------------------------------------------------------------- networks (scenario.networks; D.net)

    function wifiNow() {
      if (!sc.networks || !st.settings.wifi || st.settings.airplane) return null;
      return sc.networks.filter(function (n) { return n.name === st.wifiName; })[0] || null;
    }
    /** What the phone is connected to: { wifi, internet }, or null when the scenario has no networks (all pages open). */
    function connection() {
      if (!sc.networks) return null;
      var w = wifiNow(), s = st.settings;
      return { wifi: w, internet: !!(w && w.internet) || (s.data && !s.airplane && sc.signal !== false) };
    }
    // null, or why a page can't open. scenario.dataFirst: as on many phones, when the Wi-Fi has no internet and mobile
    // data is on, everything goes by mobile data, so a server on that Wi-Fi (box.lan) can't be reached.
    function reach(url) {
      var c = connection();
      if (c && c.wifi && !c.wifi.internet && c.internet && sc.dataFirst) c = { wifi: { name: c.wifi.name, internet: false }, internet: true };
      return D.net.reach(url, c);
    }
    /** Whether apps can use the internet, and whether it's Wi-Fi (or mobile data, which costs): { internet, wifi }. */
    function online() {
      var c = connection(), s = st.settings;
      if (c) return { internet: c.internet, wifi: !!(c.wifi && c.wifi.internet) };
      return { internet: (s.wifi || s.data) && !s.airplane, wifi: s.wifi && !s.airplane };
    }
    function joinWifi(name) {
      var n = (sc.networks || []).filter(function (x) { return x.name === name; })[0];
      if (!n) return;
      if (!st.settings.wifi) { st.settings.wifi = true; st.settings.hotspot = false; st.settings.airplane = false; }
      st.wifiName = name;
      say(t(n.internet ? "devices.settings.connected" : "devices.settings.no_internet", { name: name }));
      Object.keys(apps).forEach(function (id) { if (apps[id].redraw) apps[id].redraw(); });
      emit("wifi.connect", { name: name, internet: !!n.internet });
      render();
    }

    function openNote(n) {
      notes = notes.filter(function (x) { return x !== n; });
      st.shade = false;
      openApp(n.app, n.open || null, "notification");
    }

    /** Changes a setting, as the phone and its apps do: set("wifi", true). */
    function set(key, value, from) {
      if (st.settings[key] === value) return;
      st.settings[key] = value;
      if (key === "airplane" && value) { st.settings.wifi = false; st.settings.data = false; st.settings.hotspot = false; }
      if (key === "hotspot" && value) st.settings.wifi = false;            // a phone shares its mobile data, not Wi-Fi
      if (key === "wifi" && value) st.settings.hotspot = false;
      if ((key === "wifi" || key === "data") && value && st.settings.airplane) st.settings.airplane = false;
      if (typeof value === "boolean" && key !== "doublePower") say(t(TILES.filter(function (x) { return x.key === key; })[0] ? "devices.tile." + key : "devices.settings." + key) + ": " + t(value ? "devices.phone.on" : "devices.phone.off"));
      if (key === "talkback") { tbSel = null; say(t(value ? "devices.settings.talkback_on_say" : "devices.settings.talkback_off_say")); }
      if (key === "magnify" && !value) zoomAt(null);
      Object.keys(apps).forEach(function (id) { if (apps[id].redraw) apps[id].redraw(); });
      emit("setting.change", { key: key, value: value, from: from || "settings" });
      render();
    }

    // A dialog inside the phone (Android's confirm boxes): showDialog(text, [{label, target, run}]). more: { title,
    // icon: an app, kind: what it's about (state().dialogKind), stack: the buttons under each other }.
    function showDialog(text, buttons, more) {
      more = more || {};
      if (kb) kb.detach();
      dialogKind = more.kind || null;
      dialog = h("div", { "class": "egd-dialog-wrap" }, [h("div", { "class": "egd-dialog", role: "alertdialog", "aria-label": more.title ? more.title + ". " + text : text }, [
        more.title ? h("div", { "class": "egd-dialog-title" }, [
          more.icon ? h("span", { "class": "egd-card-icon", style: "background:" + more.icon.color, html: D.icon(more.icon.icon) }) : null,
          h("h3", { text: more.title, tabindex: "-1", "data-focus": text ? null : true })]) : null,
        text ? h("p", { text: text, tabindex: "-1", "data-focus": true }) : null,
        h("div", { "class": "egd-dialog-buttons" + (more.stack ? " egd-stack" : "") }, buttons.map(function (b) {
          return h("button", { type: "button", "data-target": b.target, text: b.label, onclick: function () { closeDialog(); if (b.run) b.run(); } });
        }))
      ])]);
      renderMain(); glow();
    }
    function closeDialog() { dialog = null; renderMain(); glow(); }

    // Swipes: a drag of 40px or more, up or down. Taps still work everywhere, so no one needs to swipe.
    // A swipe starts on the element and may end anywhere (so the window listens for its end); the click a browser
    // may send after a swipe is dropped: a swipe isn't a tap.
    function swipe(el, ways) {
      el.addEventListener("pointerdown", function (e) {
        var y0 = e.clientY, x0 = e.clientX;
        function up(ev) {
          done();
          var dy = ev.clientY - y0, dx = ev.clientX - x0;
          if (Math.abs(dy) < 40 || Math.abs(dy) < Math.abs(dx)) return;
          dropClick();
          if (dy < 0 && ways.up) ways.up();
          if (dy > 0 && ways.down) ways.down();
        }
        function done() {
          window.removeEventListener("pointerup", up, true);
          window.removeEventListener("pointercancel", done, true);
        }
        window.addEventListener("pointerup", up, true);
        window.addEventListener("pointercancel", done, true);
      });
    }
    function dropClick() {
      var until = Date.now() + 400;
      window.addEventListener("click", function once(ev) {
        window.removeEventListener("click", once, true);
        if (Date.now() < until) { ev.stopPropagation(); ev.preventDefault(); }
      }, true);
    }
    swipe(status, { down: openShade });
    status.addEventListener("click", function () { if (st.shade) closeShade(); else openShade(); });

    // ---------------------------------------------------------------- the "show me" ring

    // ---------------------------------------------------------------- TalkBack and magnification
    // TalkBack: a tap picks something and reads it out (shown at the top, as words); a double tap uses what's picked.
    // Magnification: three taps in a row zoom in there, three more zoom out.
    var tbSel = null, tbLast = 0, passing = false, taps = [], tbSay = h("div", { "class": "egd-tb-say", "aria-hidden": "true", hidden: true });
    screen.appendChild(tbSay);
    function speakable(el) {
      var x = el.getAttribute("aria-label") || el.textContent || "";
      var role = el.getAttribute("role") === "switch" ? ", " + t(el.getAttribute("aria-checked") === "true" ? "devices.phone.on" : "devices.phone.off") : "";
      return x.replace(/\s+/g, " ").trim() + role;
    }
    root.addEventListener("click", function (e) {
      if (passing) return;
      var now = Date.now();
      if (st.settings.magnify && !st.settings.talkback) {
        taps = taps.filter(function (x) { return now - x < 600; });
        taps.push(now);
        if (taps.length >= 3) { taps = []; zoomAt(st.zoom ? null : e); emit("magnify.zoom", { on: !!st.zoom }); }
      }
      if (!st.settings.talkback) return;
      var el = e.target.closest ? e.target.closest("button, [role=switch], [role=textbox], input, a, [data-target]") : null;
      e.preventDefault();
      e.stopPropagation();
      if (tbSel && now - tbLast < 450 && (!el || el === tbSel || root.contains(tbSel))) {
        var use = tbSel;
        passing = true;
        try { use.click(); } finally { passing = false; }
        tbLast = 0;
        emit("talkback.activate", { target: use.getAttribute("data-target") });
        drawTb();
        return;
      }
      tbLast = now;
      if (el && el !== tbSel) { tbSel = el; emit("talkback.focus", { target: el.getAttribute("data-target"), text: speakable(el) }); }
      drawTb();
    }, true);
    function drawTb() {
      Array.prototype.forEach.call(root.querySelectorAll(".egd-tb-focus"), function (x) { x.classList.remove("egd-tb-focus"); });
      tbSay.hidden = !st.settings.talkback || !tbSel;
      if (tbSel && st.settings.talkback && root.contains(tbSel)) { tbSel.classList.add("egd-tb-focus"); tbSay.textContent = "TalkBack: " + speakable(tbSel); }
    }
    function zoomAt(e) {
      if (!e) { st.zoom = null; main.style.transform = ""; return; }
      var r = main.getBoundingClientRect();
      st.zoom = { x: e.clientX - r.left, y: e.clientY - r.top };
      main.style.transformOrigin = st.zoom.x + "px " + st.zoom.y + "px";
      main.style.transform = "scale(2)";
    }

    function glow() {
      Array.prototype.forEach.call(root.querySelectorAll(".egd-glow"), function (el) { el.classList.remove("egd-glow"); });
      if (!hint) return;
      var target = typeof hint === "function" ? hint(state()) : hint;
      if (target && typeof target === "object") target = target.target;      // { target, action }: what to do with it
      if (!target) return;
      var el = root.querySelector('[data-target="' + String(target).replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"]');
      if (el) {
        el.classList.add("egd-glow");
        if (el.scrollIntoView && !isVisible(el)) el.scrollIntoView({ block: "nearest" });
      }
    }
    function isVisible(el) {
      var r = el.getBoundingClientRect(), m = main.getBoundingClientRect();
      return r.top >= m.top && r.bottom <= m.bottom;
    }

    // ---------------------------------------------------------------- apps' view of the phone

    function context(id) {
      var mine = sc;
      return {
        live: function () { return sc === mine; },      // false once the phone starts again (a new scenario): stop timers
        t: t, h: h, icon: D.icon,
        data: sc[id] || {},            // the scenario's data for this app: scenario.messages, scenario.browser ...
        settings: function () { return copy(st.settings); },
        set: set,
        emit: function (type, detail) { detail = detail || {}; detail.app = id; emit(type, detail); },
        render: function () { if (st.app === id || (st.view === "split" && st.split.top === id) || (id === "phone" && st.emergency)) { renderMain(); glow(); } },
        open: openApp,
        dialog: showDialog,
        say: say,
        scenario: sc,
        storage: storage,
        installer: pm,                 // the installed apps, installing, uninstalling, and permissions (devices/apps/installer.js)
        // A text box that types with the on-screen keyboard (devices/keyboard.js), and the phone's clipboard.
        textBox: function (o) {
          o.t = t;
          o.clipboard = { get: function () { return st.clipboard; }, set: function (v) { st.clipboard = v; emit("clipboard", { text: v, app: id }); } };
          var userFocus = o.onFocus;
          o.onFocus = function (b) { if (kb) kb.attach(b); if (userFocus) userFocus(b); glow(); };
          var b = D.textBox(o);
          b.on(function (type, detail) { detail.app = id; emit(type, detail); if (kb) kb.refresh(); glow(); });
          return b;
        },
        hideKeyboard: function () { if (kb && kb.open()) kb.detach(); },
        copy: function (text) { st.clipboard = text; emit("text.copy", { text: text, app: id }); say(t("devices.kb.copied")); },
        network: function () { return { connection: connection(), wifi: st.wifiName, networks: sc.networks || null, join: joinWifi }; },
        online: online,
        reach: reach,   // null, or why a page can't open              // the phone's files and how full it is (devices/apps/files.js)
        web: opts.web || null          // the pages the Browser can show (devices/web.js)
      };
    }

    // ---------------------------------------------------------------- the API

    function reset(scenario) {
      sc = copy(scenario || {});
      Object.keys(DEFAULTS).forEach(function (k) { if (sc[k] === undefined) sc[k] = copy(DEFAULTS[k]); });
      Object.keys(DEFAULTS.settings).forEach(function (k) { if (sc.settings[k] === undefined) sc.settings[k] = DEFAULTS.settings[k]; });
      sc.pin = String(sc.pin);
      st = { locked: !!sc.locked, pinPad: false, entered: "", pinWrong: false, view: sc.locked ? "lock" : "home",
             app: null, shade: false, recents: [], settings: copy(sc.settings), afterUnlock: null, wifiName: sc.wifiName,
             clipboard: sc.clipboard || null, zoom: null, emergency: null,
             tiles: (sc.tiles || TILES.map(function (x) { return x.key; })).slice(), editTiles: false, split: null, splitPick: null, frozen: (sc.frozen || []).slice() };
      clearTimeout(pressTimer); clearTimeout(bootTimer); clearTimeout(volumeTimer); presses = 0;
      var oldBar = screen.querySelector(".egd-volume");
      if (oldBar) screen.removeChild(oldBar);
      main.style.transform = ""; tbSel = null; if (tbSay) tbSay.hidden = true;
      if (kb) kb.detach();
      apps = {};
      storage = D.PhoneStorage ? new D.PhoneStorage(sc.storage, function (type, detail) { emit(type, detail); }) : null;
      notes = copy(sc.notifications);
      dialog = null;
      if (pm) pm.stop();
      pm = D.PhoneApps ? new D.PhoneApps(sc, storage, { t: t, emit: emit, say: say, dialog: showDialog, open: openApp, name: appName, online: online,
        apps: APPS, render: render,
        redraw: function () { Object.keys(apps).forEach(function (id) { if (apps[id].redraw) apps[id].redraw(); }); },
        gone: function (id) { closeApp(id, true); if (st.view === "app" && !st.app) st.view = "home"; } }) : null;
      (sc.recents || []).slice().reverse().forEach(function (id) { if (appOf(id)) { apps[id] = appOf(id).open(context(id)); st.recents.unshift(id); } });
      if (sc.open && !st.locked) { openApp(sc.open.app, sc.open.args, "setup"); return api; }
      render();
      return api;
    }

    var api = {
      el: root,
      on: function (fn) { listeners.push(fn); return api; },
      off: function (fn) { listeners = listeners.filter(function (f) { return f !== fn; }); return api; },
      state: state,
      reset: reset,
      highlight: function (target) { hint = target || null; glow(); return api; },
      refresh: function () { Object.keys(apps).forEach(function (id) { if (apps[id].redraw) apps[id].redraw(); }); render(); return api; },     // after the language changes
      open: function (id, args) { openApp(id, args, "setup"); return api; },
      press: press,
      set: set,
      destroy: function () { listeners = []; if (root.parentNode) root.parentNode.removeChild(root); }
    };
    reset(opts.scenario);
    return api;
  };
})();
