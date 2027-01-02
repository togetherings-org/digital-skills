/*
  Edugame Devices: a pretend computer (a desktop or a laptop) for lessons.

    var pc = EdugameDevices.desktop(element, { t: words, scenario: {...}, web: {...} });   // web: devices/web.js
    pc.on(function (event, state) { ... });       // everything that happens
    pc.highlight(function (state) { return "menu-button"; });     // "Show me": a ring round what to use
    pc.reset(scenario);

  It looks like computers in general, not one maker's: desktop icons, a taskbar along the bottom with the app menu
  at its left, and windows with minimise, maximise, and close at the top right. It works with a mouse, a touchpad
  (any way of clicking), a keyboard, and touch (double tap opens, touch and hold is a right-click). Files and
  folders are pretend ones, kept in the scenario. Apps plug in with EdugameDevices.registerDesktopApp (see
  apps/desktop-*.js). Its keyboard is desktop-keyboard.js, locking and signing out desktop-session.js, and printing
  apps/desktop-print.js. Plain JavaScript for old computers: no libraries. Words come from opts.t, keys "devices.*".
*/
(function () {
  "use strict";
  var D = window.EdugameDevices = window.EdugameDevices || {};
  var h = D.h;
  var APPS = D.desktopApps = D.desktopApps || {};
  D.registerDesktopApp = function (app) { APPS[app.id] = app; };

  function copy(v) { return v === undefined ? v : JSON.parse(JSON.stringify(v)); }
  var HOLD = 550;

  var DEFAULTS = {
    time: "10:30",
    icons: ["files", "notes", "settings", "bin"],
    settings: { background: "blue", dark: false, wifi: true, metered: false,
                // Computer settings: display, sound, power, and accessibility
                brightness: 80, scale: 100, nightLight: false, volume: 60, mute: false, screenOff: "5m", sleep: "15m",
                energySaver: false, magnifier: false, reader: false, contrast: false, captions: false, stickyKeys: false, camera: true,
                showExt: true },                          // Files shows files' extensions
    files: { Documents: {}, Pictures: {}, Downloads: {} },
    bin: []
  };
  var BACKGROUNDS = { blue: "#1d4e74", green: "#1f5b3a", sunset: "#7a3b1d" };

  /**
    Taps, double-clicks, and right-clicks on one thing, whatever does them: a mouse, a touchpad, a keyboard (Enter
    opens, the menu key or Shift+F10 is a right-click), or a finger (double tap opens, touch and hold is a
    right-click). Shared with the apps: EdugameDevices.bindItem(el, { select, open, menu }).
  */
  function bindItem(el, on) {
    var hold = null, held = false, lastTap = 0;
    el.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "touch" || !on.menu) return;
      held = false;
      hold = setTimeout(function () { hold = null; held = true; on.menu(e.clientX, e.clientY, e); }, HOLD);
    });
    function cancel() { if (hold !== null) { clearTimeout(hold); hold = null; } }
    el.addEventListener("pointerup", cancel);
    el.addEventListener("pointercancel", cancel);
    el.addEventListener("pointermove", function (e) { if (e.pointerType === "touch") cancel(); });
    el.addEventListener("click", function (e) {
      e.stopPropagation();
      if (held) { held = false; return; }
      if (on.select) on.select(e);
      if (e.pointerType === "touch" || el.getAttribute("data-touched")) {
        var now = Date.now();
        if (now - lastTap < 450 && on.open) { lastTap = 0; on.open(e); return; }
        lastTap = now;
      }
    });
    el.addEventListener("pointerdown", function (e) { if (e.pointerType === "touch") el.setAttribute("data-touched", "1"); });
    el.addEventListener("dblclick", function (e) { e.stopPropagation(); e.preventDefault(); if (on.open && !el.getAttribute("data-touched")) on.open(e); });
    el.addEventListener("contextmenu", function (e) {
      e.preventDefault(); e.stopPropagation();
      cancel();
      if (held) return;            // a touch screen sends this after touch and hold too
      if (on.menu) on.menu(e.clientX, e.clientY, e);
    });
    el.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && on.open) { e.preventDefault(); on.open(e); }
      else if ((e.key === "ContextMenu" || (e.shiftKey && e.key === "F10")) && on.menu) {
        e.preventDefault();
        var r = el.getBoundingClientRect();
        on.menu(r.left + r.width / 2, r.top + r.height / 2);
      }
    });
  }
  D.bindItem = bindItem;

  // ------------------------------------------------------------------ the pretend files

  /** Files and folders: { "Documents": { "Price list": { type: "text", text: "..." }, "Shop": {} } }. */
  // The files: the Home folder at "" (on the computer's own disk), and a USB drive at "@usb" when one is plugged in
  // (scenario.usb = { name, files }). Paths are written as on Faya OS (like Linux): /home/<user>/Documents, and
  // /media/<user>/<drive name>/... for the USB drive.
  function FileSystem(tree, bin, emit, usb, user) {
    var fs = this;
    var USB = "@usb", names = {};                 // drives: "@usb", and a phone's files at "@phone" (fs.plug)
    if (usb && !usb.loose) tree[USB] = usb.files || {};
    function isFolder(n) { return n && !n.type; }
    function parts(path) { return String(path || "").split("/").filter(function (p) { return p !== ""; }); }
    function node(path) {
      var n = tree;
      var ps = parts(path);
      for (var i = 0; i < ps.length; i++) {
        if (!isFolder(n) || !Object.prototype.hasOwnProperty.call(n, ps[i])) return null;
        n = n[ps[i]];
      }
      return n;
    }
    function parent(path) { var ps = parts(path); ps.pop(); return ps.join("/"); }
    function base(path) { var ps = parts(path); return ps[ps.length - 1] || ""; }
    function join(folder, name) { return folder ? folder + "/" + name : name; }
    function clash(folder, name, except) {
      var f = node(folder);
      return Object.keys(f).some(function (k) { return k.toLowerCase() === name.toLowerCase() && k !== except; });
    }
    function free(folder, name) {
      if (!clash(folder, name)) return name;
      for (var i = 2; ; i++) if (!clash(folder, name + " " + i)) return name + " " + i;
    }
    fs.get = node;
    fs.isFolder = function (path) { return isFolder(node(path)); };
    fs.exists = function (path) { return node(path) !== null; };
    fs.parent = parent;
    fs.base = base;
    fs.join = join;
    fs.find = function (folder, name) {          // the real name of an item, matched without capitals
      var f = node(folder);
      if (!isFolder(f)) return null;
      var k = Object.keys(f).filter(function (x) { return x.toLowerCase() === String(name).toLowerCase(); })[0];
      return k === undefined ? null : join(folder, k);
    };
    /** What's in a folder: [{ name, path, type }] (type "folder", "text", "image" or "doc"), folders first. */
    fs.list = function (path) {
      var f = node(path);
      if (!isFolder(f)) return [];
      return Object.keys(f).filter(function (k) { return k.charAt(0) !== "@"; }).map(function (k) { return { name: k, path: join(path, k), type: f[k].type || "folder" }; })
        .sort(function (a, b) {
          if ((a.type === "folder") !== (b.type === "folder")) return a.type === "folder" ? -1 : 1;
          return a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1;
        });
    };
    /** A good name, or the word key saying what's wrong with it. */
    fs.badName = function (folder, name, except) {
      name = String(name).trim();
      if (!name) return "devices.files.name_empty";
      if (/[\/\\:*?"<>|]/.test(name)) return "devices.files.name_chars";
      if (clash(folder, name, except)) return "devices.files.name_taken";
      return null;
    };
    fs.newFolder = function (folder, name) {
      var n = free(folder, name);
      node(folder)[n] = {};
      emit("folder.create", { path: join(folder, n) });
      return join(folder, n);
    };
    /** Puts something in a folder (a screenshot, a PDF), under a free name. Returns its path. */
    fs.add = function (folder, name, item) {
      if (!isFolder(node(folder))) fs.makePath(folder);
      var n = free(folder, name);
      node(folder)[n] = item;
      emit("file.save", { path: join(folder, n), created: true });
      return join(folder, n);
    };
    fs.write = function (folder, name, text) {
      var f = node(folder), existing = fs.find(folder, name);
      var n = existing ? base(existing) : name.trim();
      f[n] = { type: "text", text: text };
      emit("file.save", { path: join(folder, n), created: !existing });
      return join(folder, n);
    };
    /** Saves any file (a document: { type: "doc", format, html, text }), replacing one of the same name. */
    fs.put = function (folder, name, item) {
      var f = node(folder), existing = fs.find(folder, name);
      var n = existing ? base(existing) : String(name).trim();
      f[n] = item;
      emit("file.save", { path: join(folder, n), created: !existing });
      return join(folder, n);
    };
    fs.rename = function (path, name) {
      name = String(name).trim();
      var folder = parent(path), old = base(path);
      if (name === old) return null;
      var bad = fs.badName(folder, name, old);
      if (bad) return bad;
      var f = node(folder);
      var keep = {};
      Object.keys(f).forEach(function (k) { keep[k === old ? name : k] = f[k]; delete f[k]; });
      Object.keys(keep).forEach(function (k) { f[k] = keep[k]; });
      emit("file.rename", { from: path, to: join(folder, name), name: name });
      return null;
    };
    fs.move = function (path, to) {
      var name = base(path);
      if (parent(path) === to) return null;
      if (to === path || to.indexOf(path + "/") === 0) return "devices.files.into_itself";
      if (!isFolder(node(to))) return "devices.files.not_folder";
      if (clash(to, name)) return "devices.files.name_taken";
      node(to)[name] = node(path);
      delete node(parent(path))[name];
      emit("file.move", { from: path, to: join(to, name) });
      return null;
    };
    fs.copy = function (path, to) {
      var name = free(to, fs.base(path));
      if (to === path || to.indexOf(path + "/") === 0) return "devices.files.into_itself";
      node(to)[name] = copy(node(path));
      emit("file.copy", { from: path, to: join(to, name) });
      return null;
    };
    fs.remove = function (path) {
      var n = node(path);
      bin.push({ name: base(path), from: parent(path), item: n });
      delete node(parent(path))[base(path)];
      emit("file.delete", { path: path });
    };
    fs.bin = function () { return bin.map(function (b, i) { return { name: b.name, from: b.from, index: i, type: b.item.type || "folder" }; }); };
    fs.restore = function (index) {
      var b = bin[index];
      if (!b) return null;
      if (!node(b.from)) fs.makePath(b.from);
      var name = free(b.from, b.name);
      node(b.from)[name] = b.item;
      bin.splice(index, 1);
      emit("file.restore", { path: join(b.from, name) });
      return null;
    };
    fs.forget = function (index) { var b = bin.splice(index, 1)[0]; if (b) emit("bin.delete", { name: b.name }); };
    fs.emptyBin = function () { var n = bin.length; bin.splice(0, bin.length); emit("bin.empty", { count: n }); };
    fs.makePath = function (path) {
      var n = tree;
      parts(path).forEach(function (p) { if (!isFolder(n[p])) n[p] = {}; n = n[p]; });
    };
    fs.tree = function () { return copy(tree); };

    // Drives: the computer's own disk (Home is on it), and the USB drive while it's plugged in.
    fs.usb = function () { return tree[USB] ? { name: usb.name, path: USB } : null; };
    fs.driveOf = function (path) { var p = String(path).split("/")[0]; return p === USB ? "usb" : p === "@phone" ? "phone" : "disk"; };
    /** A drive plugged in (or a phone, showing its files), and taken out. */
    fs.plug = function (id, name, files) { tree[id] = files; names[id] = name; emit("drive.add", { drive: id.slice(1), name: name }); };
    fs.unplug = function (id) { if (tree[id]) { delete tree[id]; emit("drive.remove", { drive: id.slice(1) }); } };
    fs.phone = function () { return tree["@phone"] ? { name: names["@phone"], path: "@phone" } : null; };
    fs.eject = function () {
      if (!tree[USB]) return;
      delete tree[USB];
      emit("drive.eject", { drive: "usb", name: usb.name });
    };
    fs.user = user;
    // A path as the computer writes it, and back.
    fs.pathText = function (path) {
      var ps = parts(path);
      if (ps[0] === "@phone") return "/media/" + user + "/" + names["@phone"] + (ps.length > 1 ? "/" + ps.slice(1).join("/") : "");
      if (ps[0] === USB) return "/media/" + user + "/" + usb.name + (ps.length > 1 ? "/" + ps.slice(1).join("/") : "");
      return "/home/" + user + (ps.length ? "/" + ps.join("/") : "");
    };
    fs.fromText = function (text) {
      var p = String(text).trim().replace(/\\/g, "/").replace(/\/+$/, ""), rest = null;
      var home = "/home/" + user, media = "/media/" + user + "/" + (usb ? usb.name : "");
      if (p === "~" || p.toLowerCase() === home) rest = "";
      else if (p.indexOf("~/") === 0) rest = p.slice(2);
      else if (p.toLowerCase().indexOf(home.toLowerCase() + "/") === 0) rest = p.slice(home.length + 1);
      else if (tree[USB] && p.toLowerCase() === media.toLowerCase()) rest = USB;
      else if (tree[USB] && p.toLowerCase().indexOf(media.toLowerCase() + "/") === 0) rest = USB + "/" + p.slice(media.length + 1);
      else if (p.charAt(0) !== "/" && !/^[a-z]:/i.test(p)) rest = p;
      if (rest === null) return null;
      var at = "", ok = true;
      parts(rest).forEach(function (name, i) {
        if (!ok) return;
        if (i === 0 && name === USB) { at = USB; return; }
        var found = fs.find(at, name);
        if (found === null) ok = false; else at = found;
      });
      return ok && (at === "" || fs.isFolder(at)) ? at : null;
    };
  }

  // ------------------------------------------------------------------ the desktop

  D.desktop = function (container, opts) {
    opts = opts || {};
    var t = opts.t || function (k) { return k; };
    var listeners = [], hint = null;
    var sc, st, fs, wins, menuEl, dialogEl;

    var root = h("div", { "class": "egd-pc", role: "group" });
    var screen = h("div", { "class": "egd-pc-screen" });       // all but the keyboard
    var coverEl = null;
    var area = h("div", { "class": "egd-pc-area", "data-target": "desktop" });
    // The screen reader's words, shown at the bottom (a real one says them out loud), and the magnifier's centre.
    var readerBar = h("div", { "class": "egd-pc-reader", "aria-hidden": "true", hidden: true });
    function readOut(el) {
      if (!st || !st.settings.reader || !el || !el.closest) return;
      var x = el.closest("button, input, [role], [data-target]");
      if (!x || !root.contains(x)) return;
      var words = (x.getAttribute("aria-label") || x.getAttribute("title") || x.textContent || "").replace(/\s+/g, " ").trim();
      if (!words) return;
      readerBar.textContent = t("devices.pc.reader_says", { text: words });
      emit("reader.say", { target: x.getAttribute("data-target"), text: words });
    }
    var icons = h("div", { "class": "egd-pc-icons", role: "list" });
    var layer = h("div", { "class": "egd-pc-windows" });
    var bar = h("div", { "class": "egd-pc-taskbar", role: "toolbar" });
    var live = h("div", { "class": "egd-sr", "aria-live": "polite" });
    area.appendChild(icons);
    area.appendChild(layer);
    screen.appendChild(area);
    screen.appendChild(readerBar);
    screen.appendChild(bar);
    var desk = D.pcDesk ? D.pcDesk({ t: t, emit: function (a, b) { emit(a, b); }, scenario: function () { return sc; }, fs: function () { return fs; }, sendOpen: function () { return !!win("send"); },
      dialog: function (d) { showDialog(d); }, toast: function (x) { toast(x); }, redraw: function () { redrawAll(); } }) : null;
    root.appendChild(h("div", { "class": "egd-pc-mid" }, [screen, desk ? desk.el : null]));
    root.addEventListener("focusin", function (e) { readOut(e.target); });
    root.addEventListener("pointerover", function (e) { if (e.pointerType === "mouse") readOut(e.target); });
    root.addEventListener("click", function (e) { readOut(e.target); });
    // The magnifier follows the pointer.
    root.addEventListener("pointermove", function (e) {
      if (!st || !st.settings.magnifier) return;
      var r = root.getBoundingClientRect();
      area.style.transformOrigin = (e.clientX - r.left) + "px " + (e.clientY - r.top) + "px";
    });
    root.appendChild(live);
    container.appendChild(root);

    // The keyboard (scenario.keyboard), locking and accounts (scenario.power, users), and printing (scenario.printers).
    var toastEl = null;
    var kb = D.pcKeyboard ? D.pcKeyboard({ root: root, screen: screen, t: t, emit: function (a, b) { if (a === "key.caps" && session) session.redraw(); emit(a, b); }, held: function (m, down) { if (m === "alt" && !down) pickSwitch(); }, menu: function (x, y, f, i) { showMenu(x, y, f, i); },
      dialog: function () { return session && session.blocked() ? session.el : dialogEl || menuEl || (st.menu ? bar.querySelector(".egd-pc-menu") : null); },
      window: function () { var f = focused(); return f ? f.el : null; }, shortcut: function (e, real) { return shortcut(e, real); } }) : null;
    if (kb) root.appendChild(kb.el);
    var session = D.pcSession ? D.pcSession({ screen: screen, t: t, emit: function (a, b) { emit(a, b); }, scenario: function () { return sc; }, time: function () { return sc.time; },
      caps: function () { return !!kb && kb.state().caps; }, enter: function (u) { enter(u); }, leave: function (u) { leave(u); } }) : null;
    if (session) screen.appendChild(session.el);
    var print = D.pcPrint ? D.pcPrint({ t: t, emit: function (a, b) { emit(a, b); }, scenario: function () { return sc; }, fs: function () { return fs; }, toast: function (x) { toast(x); },
      dialog: function (d) { showDialog(d); }, bar: function () { renderBar(); glow(); } }) : null;

    function emit(type, detail) {
      var e = detail || {};
      e.type = type;
      var s = state();
      listeners.slice().forEach(function (fn) { fn(e, s); });
      glow();
    }
    function say(text) { live.textContent = ""; setTimeout(function () { live.textContent = text; }, 30); }

    function here(w) { return (w.desk || 0) === st.desk; }            // on the desktop in view (scenario.desktops)
    function focused() { return wins.filter(function (w) { return w.id === st.focus && !w.min && here(w); })[0] || null; }
    function win(id) { return wins.filter(function (w) { return w.id === id; })[0] || null; }

    function state() {
      var f = focused();
      return {
        menu: !!st.menu, contextMenu: menuEl ? menuEl.getAttribute("data-for") : null, dialog: !!dialogEl,
        selected: st.selected, focus: f ? f.id : null, settings: copy(st.settings),
        windows: wins.map(function (w) { return { app: w.id, min: w.min, max: w.max, x: w.x, y: w.y, w: w.w, h: w.h, snap: w.snap || null, desk: w.desk || 0, frozen: st.frozen.indexOf(w.id) >= 0 }; }),
        desk: desk ? desk.state() : null, desktops: { at: st.desk, count: st.desks, open: !!st.deskPanel }, switcher: st.switcher, bare: !!st.bare,
        apps: wins.reduce(function (o, w) { o[w.id] = w.inst.state ? w.inst.state() : {}; return o; }, {}),
        files: fs.tree(), bin: fs.bin(), usb: !!fs.usb(), networkPanel: !!st.net, soundPanel: !!st.sound,
        keys: kb ? kb.state() : null, session: session ? session.state() : null, print: print ? print.state() : null,
        dialogName: dialogEl ? dialogEl.getAttribute("data-dialog") : null, toast: toastEl ? toastEl.getAttribute("data-toast") : null,
        programs: st.programs.slice(), icons: desktopIcons(), sites: { signedIn: Object.keys(st.sites).filter(function (k) { return st.sites[k]; }), saved: st.saved.slice() },
        openWith: D.openers ? D.openers.summary(sc) : null, updates: D.updates ? D.updates.summary(sc) : null,   // apps/software.js
        network: sc.networks ? { wifi: wifiNow() ? st.wifiName : null, internet: connection().internet } : null
      };
    }

    // ---------------------------------------------------------------- drawing

    function appName(id) { return APPS[id] ? t(APPS[id].name) : id; }

    function render() {
      root.setAttribute("aria-label", t("devices.pc.name"));
      if (st.settings.dark) root.setAttribute("data-dark", ""); else root.removeAttribute("data-dark");
      // Display and accessibility settings reach the whole computer.
      var x = st.settings;
      ["contrast", "magnifier", "nightLight"].forEach(function (k) { if (x[k]) root.setAttribute("data-" + k.toLowerCase(), ""); else root.removeAttribute("data-" + k.toLowerCase()); });
      root.style.setProperty("--pc-zoom", String((x.scale || 100) / 100));
      area.style.filter = x.brightness >= 100 ? "" : "brightness(" + (0.45 + 0.55 * x.brightness / 100).toFixed(2) + ")";
      if (!x.magnifier) area.style.transformOrigin = "";
      readerBar.hidden = !x.reader;
      area.style.backgroundColor = BACKGROUNDS[st.settings.background] || BACKGROUNDS.blue;
      renderIcons();
      renderWindows();
      renderBar();
      glow();
    }

    function desktopIcons() { return sc.icons.concat(st.shortcuts.filter(function (id) { return sc.icons.indexOf(id) < 0; })); }
    function renderIcons() {
      icons.innerHTML = "";
      icons.setAttribute("aria-label", t("devices.pc.desktop"));
      desktopIcons().forEach(function (id) {
        if (!APPS[id]) return;
        var b = h("button", { type: "button", "class": "egd-pc-icon" + (st.selected === id ? " egd-selected" : ""), role: "listitem",
          "data-target": "icon:" + id, "aria-pressed": st.selected === id ? "true" : "false" },
          [h("span", { "class": "egd-pc-icon-img", style: "background:" + APPS[id].color, html: D.icon(APPS[id].icon) }),
           h("span", { "class": "egd-pc-icon-name", text: appName(id) })]);
        bindItem(b, {
          select: function () { st.selected = id; markIcons(); emit("icon.select", { app: id }); },
          open: function () { openApp(id, null, "desktop"); },
          menu: function (x, y) {
            st.selected = id; markIcons();
            var items = [{ label: t("devices.pc.open"), target: "ctx:open", run: function () { openApp(id, null, "desktop"); } }];
            // An installed program's icon is only a shortcut: deleting it leaves the program.
            if (st.shortcuts.indexOf(id) >= 0) items.push({ label: t("devices.pc.delete_shortcut"), target: "ctx:delete-shortcut", run: function () {
              st.shortcuts = st.shortcuts.filter(function (x2) { return x2 !== id; }); renderIcons(); emit("icon.remove", { app: id }); } });
            showMenu(x, y, "icon:" + id, items);
          }
        });
        icons.appendChild(b);
      });
    }

    // Selection changes in place: a double-click's second click must land on the same button.
    function markIcons() {
      Array.prototype.forEach.call(icons.children, function (b) {
        var on = b.getAttribute("data-target") === "icon:" + st.selected;
        b.classList.toggle("egd-selected", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
    }

    function renderWindows() {
      var aw = area.clientWidth, ah = area.clientHeight;
      wins.forEach(function (w) {
        if (!w.el) makeWindow(w);
        if (w.unsized && aw > 0) { fit(w, aw, ah); w.unsized = false; }
        var el = w.el;
        el.hidden = w.min || !here(w);
        el.className = "egd-pc-win" + (w.max ? " egd-max" : "") + (w.snap ? " egd-snap-" + w.snap : "") + (w.id === st.focus ? " egd-focused" : "") + (isFrozen(w) ? " egd-frozen" : "");
        el.style.zIndex = String(w.z);
        if (!w.max) {
          el.style.left = w.x + "px"; el.style.top = w.y + "px";
          el.style.width = w.w + "px"; el.style.height = w.h + "px";
        }
        el.querySelector(".egd-pc-title-text").textContent = isFrozen(w) ? appName(w.id) + " " + t("devices.pc.frozen") : w.inst.title ? w.inst.title() : appName(w.id);
        var mx = el.querySelector("[data-role=max]");
        mx.innerHTML = D.icon(w.max ? "restore" : "maximise");
        mx.setAttribute("aria-label", t(w.max ? "devices.pc.restore" : "devices.pc.maximise"));
        mx.setAttribute("data-target", "win:" + w.id + ":" + (w.max ? "restore" : "max"));
        el.querySelector("[data-role=min]").setAttribute("aria-label", t("devices.pc.minimise"));
        el.querySelector("[data-role=close]").setAttribute("aria-label", t("devices.pc.close"));
        el.setAttribute("aria-label", appName(w.id));
      });
    }

    function makeWindow(w) {
      var title = h("div", { "class": "egd-pc-title", "data-target": "win:" + w.id + ":title" }, [
        h("span", { "class": "egd-pc-title-icon", style: "color:" + APPS[w.id].color, html: D.icon(APPS[w.id].icon) }),
        h("span", { "class": "egd-pc-title-text" }),
        h("button", { type: "button", "class": "egd-pc-wbtn", "data-role": "min", "data-target": "win:" + w.id + ":min", html: D.icon("minimise"),
          onclick: function (e) { e.stopPropagation(); minimise(w.id, "button"); } }),
        h("button", { type: "button", "class": "egd-pc-wbtn", "data-role": "max", html: D.icon("maximise"),
          onclick: function (e) { e.stopPropagation(); toggleMax(w.id, "button"); } }),
        h("button", { type: "button", "class": "egd-pc-wbtn egd-pc-close", "data-role": "close", "data-target": "win:" + w.id + ":close", html: D.icon("close"),
          onclick: function (e) { e.stopPropagation(); closeApp(w.id); } })
      ]);
      var body = h("div", { "class": "egd-pc-body" }, [w.inst.el]);
      w.el = h("section", { "class": "egd-pc-win", role: "dialog", "data-win": w.id }, [title, body]);
      if (isFrozen(w)) body.appendChild(h("div", { "class": "egd-pc-ice", "data-target": "win:" + w.id + ":frozen" }));       // nothing inside answers
      title.addEventListener("contextmenu", function (e) { if (sc.desktops) { e.preventDefault(); e.stopPropagation(); windowMenu(w, e.clientX, e.clientY); } });
      w.el.addEventListener("pointerdown", function () { if (st.focus !== w.id) focus(w.id, "click"); }, true);
      title.addEventListener("dblclick", function (e) { if (!e.target.closest("button")) toggleMax(w.id, "title"); });
      dragTitle(w, title);
      ["n", "s", "e", "w", "ne", "nw", "se", "sw"].forEach(function (dir) {
        var grip = h("div", { "class": "egd-pc-rs egd-pc-rs-" + dir, "data-target": "win:" + w.id + ":resize-" + dir, "aria-hidden": "true" });
        dragEdge(w, grip, dir);
        w.el.appendChild(grip);
      });
      layer.appendChild(w.el);
    }

    // Moving a window by its title bar. The title bar always stays on the desktop, so it can be found again.
    function dragTitle(w, title) {
      title.addEventListener("pointerdown", function (e) {
        if (e.button !== 0 || e.target.closest("button") || w.max) return;
        var x0 = e.clientX, y0 = e.clientY, left = w.x, top = w.y, moved = false, edge = null;
        try { title.setPointerCapture(e.pointerId); } catch (err) { /* gone */ }
        function move(ev) {
          var dx = ev.clientX - x0, dy = ev.clientY - y0;
          if (!moved && Math.abs(dx) + Math.abs(dy) < 4) return;
          var a = area.getBoundingClientRect();
          if (!moved && w.snap) {                    // out of its half: its own size again, under the pointer
            w.snap = null; left = Math.round(x0 - a.left - w.w / 2); top = Math.max(0, Math.round(y0 - a.top - 16));
            renderWindows();
          }
          moved = true;
          if (sc.snap) { edge = edgeAt(ev.clientX - a.left, ev.clientY - a.top, a.width); showEdge(edge); }
          w.x = Math.round(Math.min(Math.max(left + dx, 80 - w.w), a.width - 80));
          w.y = Math.round(Math.min(Math.max(top + dy, 0), a.height - 32));
          w.el.style.left = w.x + "px";
          w.el.style.top = w.y + "px";
        }
        function up() {
          title.removeEventListener("pointermove", move);
          title.removeEventListener("pointerup", up);
          title.removeEventListener("pointercancel", up);
          showEdge(null);
          if (moved && edge) { w.x = left; w.y = top; snap(w, edge, "drag"); return; }
          if (moved) emit("window.move", { app: w.id, dx: w.x - left, dy: w.y - top });
        }
        title.addEventListener("pointermove", move);
        title.addEventListener("pointerup", up);
        title.addEventListener("pointercancel", up);
      });
    }

    // Resizing a window by an edge or a corner (not while it's maximized). It stays big enough to use, and on the
    // desktop.
    var MIN_W = 220, MIN_H = 140;
    function dragEdge(w, grip, dir) {
      grip.addEventListener("pointerdown", function (e) {
        if (e.button !== 0 || w.max || w.snap) return;
        e.preventDefault();
        e.stopPropagation();
        if (st.focus !== w.id) focus(w.id, "click");
        var x0 = e.clientX, y0 = e.clientY, start = { x: w.x, y: w.y, w: w.w, h: w.h }, moved = false;
        try { grip.setPointerCapture(e.pointerId); } catch (err) { /* gone */ }
        function move(ev) {
          var dx = ev.clientX - x0, dy = ev.clientY - y0;
          if (!moved && Math.abs(dx) + Math.abs(dy) < 3) return;
          moved = true;
          var a = area.getBoundingClientRect();
          if (dir.indexOf("e") >= 0) w.w = Math.round(Math.min(Math.max(start.w + dx, MIN_W), a.width - start.x));
          if (dir.indexOf("s") >= 0) w.h = Math.round(Math.min(Math.max(start.h + dy, MIN_H), a.height - start.y));
          if (dir.indexOf("w") >= 0) {
            var nw = Math.min(Math.max(start.w - dx, MIN_W), start.x + start.w);
            w.x = start.x + start.w - nw; w.w = Math.round(nw);
          }
          if (dir.indexOf("n") >= 0) {
            var nh = Math.min(Math.max(start.h - dy, MIN_H), start.y + start.h);
            w.y = start.y + start.h - nh; w.h = Math.round(nh);
          }
          w.el.style.left = w.x + "px"; w.el.style.top = w.y + "px";
          w.el.style.width = w.w + "px"; w.el.style.height = w.h + "px";
        }
        function up() {
          grip.removeEventListener("pointermove", move);
          grip.removeEventListener("pointerup", up);
          grip.removeEventListener("pointercancel", up);
          if (moved) emit("window.resize", { app: w.id, w: w.w, h: w.h, dw: w.w - start.w, dh: w.h - start.h, edge: dir });
        }
        grip.addEventListener("pointermove", move);
        grip.addEventListener("pointerup", up);
        grip.addEventListener("pointercancel", up);
      });
    }

    function renderBar() {
      bar.innerHTML = "";
      bar.setAttribute("aria-label", t("devices.pc.taskbar"));
      var start = h("button", { type: "button", "class": "egd-pc-start" + (st.menu ? " egd-on" : ""), "data-target": "menu-button",
        "aria-label": t("devices.pc.app_menu"), "aria-expanded": st.menu ? "true" : "false", html: D.icon("apps"),
        onclick: function (e) { e.stopPropagation(); if (st.menu) closeAppMenu(); else openAppMenu(); } });
      bar.appendChild(start);
      var tasks = h("div", { "class": "egd-pc-tasks" });
      wins.filter(here).forEach(function (w) {
        var on = w.id === st.focus && !w.min;
        tasks.appendChild(h("button", { type: "button", "class": "egd-pc-task" + (on ? " egd-on" : "") + (w.min ? " egd-min" : ""),
          "data-target": "task:" + w.id, "aria-pressed": on ? "true" : "false", onclick: function (e) { e.stopPropagation(); taskClick(w.id); } },
          [h("span", { "class": "egd-pc-task-icon", style: "color:" + APPS[w.id].color, html: D.icon(APPS[w.id].icon) }),
           h("span", { "class": "egd-pc-task-name", text: appName(w.id) })]));
      });
      bar.appendChild(tasks);
      if (sc.desktops) desktopsButton();
      if (print) print.bar(bar, function () { closeMenus(true); });
      if (kb && kb.on()) bar.appendChild(h("button", { type: "button", "class": "egd-pc-net" + (kb.shown() ? " egd-on" : ""), "data-target": "kb-button", "aria-pressed": kb.shown() ? "true" : "false",
        "aria-label": t("devices.key.button"), title: t("devices.key.button"), html: D.icon("keyboard"),
        onclick: function (e) { e.stopPropagation(); closeMenus(true); kb.toggle(); renderBar(); keepIn(); glow(); emit("keyboard.toggle", { shown: kb.shown() }); } }));
      if (sc.networks) bar.appendChild(netButton());
      bar.appendChild(soundButton());
      bar.appendChild(h("span", { "class": "egd-pc-clock", text: sc.time }));
      if (st.net) bar.appendChild(netPanel());
      if (st.sound) bar.appendChild(soundPanel());
      if (st.menu) {
        var list = appMenu();
        bar.appendChild(list);
        if (root.contains(document.activeElement) || document.activeElement === document.body) { var f = list.querySelector("button"); if (f) f.focus(); }
      }
    }

    // ---------------------------------------------------------------- networks (scenario.networks; D.net)

    function wifiNow() {
      if (!sc.networks || !st.settings.wifi) return null;
      return sc.networks.filter(function (n) { return n.name === st.wifiName; })[0] || null;
    }
    /** What the computer is connected to: { wifi, internet }, or null when the scenario has no networks. */
    function connection() {
      if (!sc.networks) return null;
      var w = wifiNow();
      return { wifi: w, internet: !!(w && w.internet) || !!sc.ethernet };
    }
    function netButton() {
      var w = wifiNow();
      var words = !st.settings.wifi ? t("devices.pc.wifi_off") : !w ? t("devices.settings.wifi_choose") :
        w.internet ? t("devices.settings.connected", { name: w.name }) : t("devices.settings.no_internet", { name: w.name });
      return h("button", { type: "button", "class": "egd-pc-net" + (st.net ? " egd-on" : ""), "data-target": "net-button",
        "aria-label": t("devices.pc.network") + ": " + words, title: words, "aria-expanded": st.net ? "true" : "false",
        html: D.icon(!st.settings.wifi || !w ? "wifi_off" : w.internet ? "wifi" : "wifi_alert"),
        onclick: function (e) { e.stopPropagation(); var was = st.net; closeMenus(true); st.net = !was; renderBar(); glow(); if (st.net) emit("network.open"); } });
    }
    function netPanel() {
      var on = st.settings.wifi;
      var panel = h("div", { "class": "egd-pc-menu egd-pc-netpanel", role: "dialog", "aria-label": t("devices.pc.network") }, [
        h("button", { type: "button", "class": "egd-pc-toggle", role: "switch", "aria-checked": on ? "true" : "false", "data-target": "net-wifi",
          onclick: function () { set("wifi", !st.settings.wifi); } },
          [h("span", { text: t("devices.tile.wifi") }), h("span", { "class": "egd-switch" + (on ? " egd-on" : ""), "aria-hidden": "true" })])]);
      if (on) sc.networks.forEach(function (n) {
        var here = n.name === st.wifiName;
        panel.appendChild(h("button", { type: "button", "class": "egd-pc-menu-app egd-pc-net-row" + (here ? " egd-on" : ""), "data-target": "net:" + n.name,
          "aria-current": here ? "true" : null, onclick: function () { if (!here) joinWifi(n.name); } },
          [h("span", { "class": "egd-pc-net-icon", html: D.icon(here && !n.internet ? "wifi_alert" : "wifi") }),
           h("span", { "class": "egd-pc-net-text" }, [h("strong", { text: n.name }),
             h("span", { text: here ? t(n.internet ? "devices.settings.wifi_connected" : "devices.settings.wifi_no_internet") : t("devices.pc.wifi_click") })])]));
      });
      panel.addEventListener("click", function (e) { e.stopPropagation(); });
      panel.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
      panel.addEventListener("keydown", function (e) { if (e.key === "Escape") { st.net = false; renderBar(); bar.querySelector(".egd-pc-net").focus(); } });
      return panel;
    }
    // The taskbar's sound button: the volume, and mute.
    function soundButton() {
      var x = st.settings, words = x.mute ? t("devices.pc.muted") : t("devices.pc.volume_at", { n: x.volume });
      return h("button", { type: "button", "class": "egd-pc-net" + (st.sound ? " egd-on" : ""), "data-target": "sound-button",
        "aria-label": t("devices.pc.sound") + ": " + words, title: words, "aria-expanded": st.sound ? "true" : "false",
        html: D.icon(x.mute || !x.volume ? "mute" : "volume"),
        onclick: function (e) { e.stopPropagation(); var was = st.sound; closeMenus(true); st.sound = !was; renderBar(); glow(); if (st.sound) emit("sound.open"); } });
    }
    function soundPanel() {
      var x = st.settings;
      var slider = h("input", { type: "range", min: "0", max: "100", step: "1", value: String(x.volume), "class": "egd-slider", "data-target": "slider:volume",
        "aria-label": t("devices.pc.volume") });
      slider.addEventListener("change", function () { set("volume", Number(slider.value)); });
      var panel = h("div", { "class": "egd-pc-menu egd-pc-netpanel egd-pc-soundpanel", role: "dialog", "aria-label": t("devices.pc.sound") }, [
        h("label", { "class": "egd-pc-slider-row" }, [h("span", { html: D.icon("volume") }), h("span", { "class": "egd-sr", text: t("devices.pc.volume") }), slider]),
        h("button", { type: "button", "class": "egd-pc-toggle", role: "switch", "aria-checked": x.mute ? "true" : "false", "data-target": "toggle:mute",
          onclick: function () { set("mute", !st.settings.mute); } },
          [h("span", { text: t("devices.pc.mute") }), h("span", { "class": "egd-switch" + (x.mute ? " egd-on" : ""), "aria-hidden": "true" })])]);
      panel.addEventListener("click", function (e) { e.stopPropagation(); });
      panel.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
      return panel;
    }

    function joinWifi(name) {
      var n = (sc.networks || []).filter(function (x) { return x.name === name; })[0];
      if (!n) return;
      st.settings.wifi = true;
      st.wifiName = name;
      say(t(n.internet ? "devices.settings.connected" : "devices.settings.no_internet", { name: name }));
      wins.forEach(function (w) { if (w.inst.redraw) w.inst.redraw(); });
      render();
      emit("wifi.connect", { name: name, internet: !!n.internet });
    }

    function appMenu() {
      var ids = Object.keys(APPS).filter(function (id) {
        var a = APPS[id];
        if (a.installable) return st.programs.indexOf(id) >= 0;
        return a.menu !== false && (!a.needs || sc[a.needs]) && (!sc.only || sc.only.indexOf(id) >= 0) && (!D.hasExtra || D.hasExtra(a, sc));
      });
      ids.sort(function (a, b) { return appName(a).localeCompare(appName(b)); });
      var list = h("div", { "class": "egd-pc-menu", role: "menu", "aria-label": t("devices.pc.app_menu") },
        [h("p", { "class": "egd-pc-menu-title", text: t("devices.pc.all_apps") })]);
      ids.forEach(function (id) {
        list.appendChild(h("button", { type: "button", role: "menuitem", "class": "egd-pc-menu-app", "data-target": "menu-app:" + id,
          onclick: function (e) { e.stopPropagation(); closeAppMenu(true); openApp(id, null, "menu"); } },
          [h("span", { "class": "egd-pc-menu-icon", style: "background:" + APPS[id].color, html: D.icon(APPS[id].icon) }),
           h("span", { text: appName(id) })]));
      });
      if (sc.power && session) {
        var row = h("div", { "class": "egd-pc-power", role: "group", "aria-label": t("devices.pc.power") });
        [["lock", "lock"], ["signout", "sign_out"], ["restart", "reload"], ["off", "power"]].forEach(function (p) {
          row.appendChild(h("button", { type: "button", "data-target": "power:" + p[0], onclick: function (e) { e.stopPropagation(); closeAppMenu(true); session.act(p[0]); } },
            [h("span", { html: D.icon(p[1]) }), h("span", { text: t("devices.lock." + p[0]) })]));
        });
        list.appendChild(row);
      }
      list.addEventListener("click", function (e) { e.stopPropagation(); });
      list.addEventListener("keydown", function (e) { if (e.key === "Escape") { closeAppMenu(); bar.querySelector(".egd-pc-start").focus(); } });
      return list;
    }

    // ---------------------------------------------------------------- windows and apps

    function context(id) {
      var mine = sc;
      return {
        live: function () { return sc === mine; },      // false once the computer starts again (a new scenario): stop timers
        t: t, h: h, icon: D.icon, bindItem: bindItem, fs: fs, web: opts.web || null,
        data: sc[id] || {},
        settings: function () { return copy(st.settings); },
        set: set,
        emit: function (type, detail) { detail = detail || {}; detail.app = id; emit(type, detail); },
        render: function () { renderWindows(); renderBar(); glow(); },
        open: openApp,
        menu: showMenu,
        dialog: showDialog,
        say: say,
        scenario: sc, state: st,
        toast: toast, admin: askAdmin, print: print, keyboard: kb, desk: desk,
        programs: { list: function () { return st.programs.slice(); }, has: function (p) { return st.programs.indexOf(p) >= 0; }, install: install, uninstall: uninstall },
        reach: function (url) { return D.net.reach(url, connection()); },   // null, or why a page can't open
        cover: cover,
        closeMe: function () { closeApp(id); }
      };
    }

    /** Something of an app's over the whole screen, taskbar and all (a slideshow); null takes it away. */
    function cover(inside) {
      if (coverEl) screen.removeChild(coverEl);
      coverEl = inside ? h("div", { "class": "egd-pc-cover" }, [inside]) : null;
      Array.prototype.forEach.call(screen.children, function (x) { if (inside) x.setAttribute("inert", ""); else x.removeAttribute("inert"); });
      if (coverEl) screen.appendChild(coverEl);
    }

    function openApp(id, args, from) {
      if (!APPS[id]) return;
      if (APPS[id].opens) { openApp(APPS[id].opens.app, APPS[id].opens.args, from); return; }   // the Bin opens Files
      closeMenus();
      var w = win(id);
      if (w) {
        w.min = false; w.desk = st.desk;
        if (args && w.inst.show) w.inst.show(args);
      } else {
        w = { id: id, min: false, max: false, z: 0, el: null, n: wins.length, desk: st.desk };
        if (area.clientWidth > 0) fit(w, area.clientWidth, area.clientHeight); else w.unsized = true;
        w.inst = APPS[id].open(context(id), args);
        wins.push(w);
      }
      w.z = ++st.z;
      st.focus = id;
      st.selected = null; st.bare = null;
      if (id === "send" && desk) desk.draw();
      render();
      emit("app.open", { app: id, from: from || "setup" });
    }
    // A new window's size and place: as big as the app likes, if there's room, a little below and right of the last.
    function fit(w, aw, ah) {
      w.w = Math.min(APPS[w.id].width || 560, Math.max(260, aw - 40));
      w.h = Math.min(APPS[w.id].height || 360, Math.max(200, ah - 30));
      w.x = Math.max(0, Math.min(40 + w.n * 36 + (sc.icons.length ? 90 : 0), aw - w.w));
      w.y = Math.max(0, Math.min(20 + w.n * 30, ah - w.h));
    }

    function focus(id, from) {
      var w = win(id);
      if (!w) return;
      if (!here(w)) st.desk = w.desk || 0;
      w.min = false;
      w.z = ++st.z;
      st.focus = id;
      renderWindows(); renderBar(); glow();
      emit("window.focus", { app: id, from: from });
    }
    function topWindow() {
      var open = wins.filter(function (w) { return !w.min && here(w); }).sort(function (a, b) { return b.z - a.z; });
      return open[0] ? open[0].id : null;
    }
    function minimise(id, from) {
      var w = win(id);
      if (!w) return;
      w.min = true;
      if (st.focus === id) st.focus = topWindow();
      renderWindows(); renderBar();
      emit("window.min", { app: id, from: from });
    }
    function toggleMax(id, from) {
      var w = win(id);
      if (!w) return;
      w.max = !w.max; w.snap = null;
      focus(id, "max");
      emit(w.max ? "window.max" : "window.restore", { app: id, from: from });
    }
    function closeApp(id) {
      var w = win(id);
      if (!w) return;
      if (isFrozen(w)) { askForce(w); return; }
      if (w.inst.close && w.inst.close() === false) return;      // the app asked first (unsaved work)
      if (w.el && w.el.parentNode) w.el.parentNode.removeChild(w.el);
      wins = wins.filter(function (x) { return x !== w; });
      if (st.focus === id) st.focus = topWindow();
      renderWindows(); renderBar();
      if (id === "send" && desk) desk.draw();
      emit("window.close", { app: id });
    }
    function taskClick(id) {
      var w = win(id);
      if (!w) return;
      if (!w.min && st.focus === id) minimise(id, "taskbar");
      else focus(id, "taskbar");
    }

    // ---------------------------------------------------------------- programs, the admin prompt, and messages

    /** Puts programs on the computer: in the app menu, and on the desktop. from says how ("store" or "installer"). */
    function install(id, from, extras) {
      [id].concat(extras || []).forEach(function (p) {
        if (st.programs.indexOf(p) < 0) st.programs.push(p);
        if (APPS[p] && st.shortcuts.indexOf(p) < 0) st.shortcuts.push(p);
      });
      renderIcons(); redrawAll(); renderBar();
      emit("program.install", { id: id, from: from, extras: extras || [] });
    }
    function uninstall(id) {
      if (win(id)) { win(id).inst.close = null; closeApp(id); }
      st.programs = st.programs.filter(function (p) { return p !== id; });
      st.shortcuts = st.shortcuts.filter(function (p) { return p !== id; });
      renderIcons(); redrawAll(); renderBar();
      emit("program.uninstall", { id: id });
    }
    function redrawAll() { wins.forEach(function (w) { if (w.inst.redraw) w.inst.redraw(); }); renderWindows(); }

    /** "Do you want to let this program change the computer?": { name, maker (null: unknown), yes(), no() }. */
    function askAdmin(p) {
      var detail = { name: p.name, known: !!p.maker };
      showDialog({ name: "admin", "class": "egd-pc-admin", icon: "shield", text: t("devices.admin.ask"),
        lines: [[t("devices.admin.program"), p.name], [t("devices.admin.maker"), p.maker || t("devices.admin.unknown")]], warn: p.maker ? null : t("devices.admin.careful"),
        buttons: [{ label: t("devices.admin.no"), target: "admin:no", run: function () { emit("admin.no", detail); if (p.no) p.no(); } },
                  { label: t("devices.admin.yes"), target: "admin:yes", run: function () { emit("admin.yes", detail); if (p.yes) p.yes(); } }] });
      emit("admin.ask", detail);
    }

    /** A message at the bottom right, until it's closed or another comes: { name, icon, text, action: { label, target, run } }. */
    function toast(x) {
      closeToast();
      if (!x) return;
      toastEl = h("div", { "class": "egd-pc-toast", role: "status", "data-toast": x.name }, [
        h("span", { "class": "egd-pc-toast-icon", html: D.icon(x.icon || "check") }), h("span", { "class": "egd-pc-toast-text", text: x.text }),
        x.action ? h("button", { type: "button", "class": "egd-pc-toast-act", "data-target": x.action.target, text: x.action.label, onclick: function () { closeToast(); x.action.run(); } }) : null,
        h("button", { type: "button", "class": "egd-pc-toast-close", "data-target": "toast:close", "aria-label": t("devices.pc.close"), html: D.icon("close"), onclick: function () { closeToast(); emit("toast.close", { name: x.name }); } })]);
      area.appendChild(toastEl);
    }
    function closeToast() { if (toastEl && toastEl.parentNode) toastEl.parentNode.removeChild(toastEl); toastEl = null; }

    // ---------------------------------------------------------------- windows: frozen, side by side, and more desktops

    // scenario.frozen: apps that don't respond. Closing one asks: wait, or close it anyway (what wasn't saved is lost).
    function isFrozen(w) { return st.frozen.indexOf(w.id) >= 0; }
    function askForce(w) {
      showDialog({ name: "frozen", icon: "warning", text: t("devices.pc.frozen_ask", { name: appName(w.id) }), buttons: [
        { label: t("devices.pc.wait"), target: "dialog:wait", run: function () { emit("app.wait", { app: w.id }); } },
        { label: t("devices.pc.force"), target: "dialog:force", main: true, run: function () {
          st.frozen = st.frozen.filter(function (x) { return x !== w.id; });
          w.inst.close = null;
          emit("app.force", { app: w.id });
          closeApp(w.id);
        } }] });
    }

    // scenario.snap: a window dragged to the left or right edge fills that half; to the top, the whole screen. The
    // Windows key and an arrow do the same.
    function edgeAt(x, y, width) { return x <= 12 ? "left" : x >= width - 12 ? "right" : y <= 4 ? "top" : null; }
    var edgeEl = h("div", { "class": "egd-pc-edge", hidden: true, "aria-hidden": "true" });
    function showEdge(edge) { edgeEl.hidden = !edge; edgeEl.className = "egd-pc-edge egd-snap-" + edge; if (!edgeEl.parentNode) layer.appendChild(edgeEl); }
    function snap(w, side, from) {
      w.max = side === "top"; w.snap = side === "top" || side === "none" ? null : side;
      focus(w.id, "snap");
      emit(side === "top" ? "window.max" : side === "none" ? "window.unsnap" : "window.snap", { app: w.id, side: side, from: from });
    }

    // scenario.desktops: more than one desktop, each with its own windows. The taskbar's button shows them.
    function desktopsButton() {
      var words = t("devices.pc.desktops_at", { n: st.desk + 1, total: st.desks });
      bar.appendChild(h("button", { type: "button", "class": "egd-pc-net" + (st.deskPanel ? " egd-on" : ""), "data-target": "desktops", "aria-expanded": st.deskPanel ? "true" : "false", "aria-label": words, title: words, html: D.icon("desktops"),
        onclick: function (e) { e.stopPropagation(); var was = st.deskPanel; closeMenus(true); st.deskPanel = !was; renderBar(); glow(); if (st.deskPanel) emit("desktops.open"); } }));
      if (!st.deskPanel) return;
      var box = h("div", { "class": "egd-pc-menu egd-pc-netpanel egd-pc-desktops", role: "dialog", "aria-label": t("devices.pc.desktops") });
      for (var i = 0; i < st.desks; i++) (function (n) {
        box.appendChild(h("button", { type: "button", "class": "egd-pc-menu-app" + (n === st.desk ? " egd-on" : ""), "aria-current": n === st.desk ? "true" : null, "data-target": "desktop:" + (n + 1), onclick: function () { closeMenus(true); goDesktop(n, "panel"); } },
          [h("span", { html: D.icon("desktop") }), h("span", { "class": "egd-pc-net-text" }, [h("strong", { text: t("devices.pc.desktop_n", { n: n + 1 }) }),
            h("span", { text: wins.filter(function (w) { return (w.desk || 0) === n; }).map(function (w) { return appName(w.id); }).join(", ") || t("devices.pc.desktop_empty") })])]));
      })(i);
      if (st.desks < 4) box.appendChild(h("button", { type: "button", "class": "egd-pc-menu-app", "data-target": "desktop-new", onclick: function () { closeMenus(true); newDesktop(); } }, [h("span", { html: D.icon("plus") }), h("span", { text: t("devices.pc.desktop_new") })]));
      box.addEventListener("click", function (e) { e.stopPropagation(); });
      bar.appendChild(box);
    }
    function newDesktop() { st.desks++; st.desk = st.desks - 1; st.focus = topWindow(); render(); emit("desktop.new", { n: st.desk + 1 }); }
    function goDesktop(n, from) {
      if (n < 0 || n >= st.desks || n === st.desk) return;
      st.desk = n; st.focus = topWindow();
      render();
      emit("desktop.switch", { n: n + 1, from: from });
    }
    function windowMenu(w, x, y) {
      var items = [];
      for (var i = 0; i < st.desks; i++) if (i !== (w.desk || 0)) (function (n) {
        items.push({ label: t("devices.pc.move_to", { n: n + 1 }), target: "ctx:move-to:" + (n + 1), run: function () {
          w.desk = n; if (st.focus === w.id) st.focus = topWindow(); renderWindows(); renderBar(); emit("window.desktop", { app: w.id, n: n + 1 }); } });
      })(i);
      items.push({ label: t("devices.pc.close"), target: "ctx:close", run: function () { closeApp(w.id); } });
      showMenu(x, y, "window", items);
    }

    // The Windows key and D: everything out of the way, and back.
    function showDesktop() {
      if (st.bare) {
        st.bare.forEach(function (id) { var w = win(id); if (w) w.min = false; });
        st.bare = null; st.focus = topWindow();
      } else {
        st.bare = wins.filter(function (w) { return !w.min && here(w); }).map(function (w) { return w.id; });
        wins.forEach(function (w) { if (here(w)) w.min = true; });
        st.focus = null;
      }
      renderWindows(); renderBar(); glow();
      emit("desktop.show", { on: !!st.bare });
    }

    // Alt+Tab: the open windows, newest first; Tab moves on, and letting go of Alt picks.
    var switchEl = null;
    function nextSwitch(back) {
      var ids = wins.filter(here).sort(function (a, b) { return b.z - a.z; }).map(function (w) { return w.id; });
      if (!ids.length) return;
      var i = st.switcher ? ids.indexOf(st.switcher) : 0;
      st.switcher = ids[(i + (back ? -1 : 1) + ids.length) % ids.length];
      if (switchEl && switchEl.parentNode) switchEl.parentNode.removeChild(switchEl);
      switchEl = h("div", { "class": "egd-pc-switch", role: "status" }, ids.map(function (id) {
        return h("div", { "class": id === st.switcher ? "egd-on" : "" }, [h("span", { "class": "egd-pc-menu-icon", style: "background:" + APPS[id].color, html: D.icon(APPS[id].icon) }), h("span", { text: appName(id) })]);
      }));
      screen.appendChild(switchEl);
      emit("switch.move", { app: st.switcher });
    }
    function pickSwitch(cancel) {
      if (!st || !st.switcher) return;
      var id = st.switcher;
      st.switcher = null;
      if (switchEl && switchEl.parentNode) switchEl.parentNode.removeChild(switchEl);
      if (!cancel) focus(id, "alt-tab");
    }

    // ---------------------------------------------------------------- the computer's own keys, and accounts

    /** Keys the computer uses itself (true when it did). real: the learner's own keyboard, whose Windows key and Alt+Tab
        belong to the real computer. The front window's app can have its own (inst.keys(e)). */
    function shortcut(e, real) {
      var k = e.key, low = k.length === 1 ? k.toLowerCase() : k, meta = !real && e.metaKey, ctrl = e.ctrlKey || (real && e.metaKey);
      if (session && session.blocked()) return ctrl && low === "p";
      if (k === "PrintScreen" || (meta && e.shiftKey && low === "s")) { screenshot(); return true; }
      if (k === "Meta" && !real) { if (st.menu) closeAppMenu(); else openAppMenu(); return true; }
      if (meta && low === "l" && session) { closeMenus(true); session.act("lock"); return true; }
      var w = focused();
      if (!real && e.altKey && k === "Tab") { nextSwitch(e.shiftKey); return true; }
      if (st.switcher && k === "Escape") { pickSwitch(true); return true; }
      if (meta && low === "d") { showDesktop(); return true; }
      if (meta && e.ctrlKey && sc.desktops && /^Arrow(Left|Right)$/.test(k)) { goDesktop(st.desk + (k === "ArrowLeft" ? -1 : 1), "keys"); return true; }
      if (meta && sc.snap && w && /^Arrow/.test(k)) {
        if (k === "ArrowDown" && !w.max && !w.snap) minimise(w.id, "keys");
        else snap(w, k === "ArrowLeft" ? "left" : k === "ArrowRight" ? "right" : k === "ArrowUp" ? "top" : "none", "keys");
        return true;
      }
      if (!real && e.altKey && k === "F4") { if (w && !dialogEl) closeApp(w.id); return true; }
      if (ctrl && low === "p") { if (!dialogEl && print && w && w.inst.printable) print.open(w.inst.printable()); return true; }
      if (!dialogEl && w && !isFrozen(w) && w.inst.keys && w.inst.keys(e, ctrl, low)) return true;
      return false;
    }
    function screenshot() {
      if (session && session.blocked()) return;
      var n = 1, folder = "Pictures/" + t("devices.pc.screenshots"), have = fs.isFolder(folder) ? fs.list(folder).length : 0;
      n += have;
      area.classList.remove("egd-flash");
      void area.offsetWidth;                                  // starts the flash again
      area.classList.add("egd-flash");
      closeMenus(true);
      var path = fs.add(folder, t("devices.pc.screenshot_name", { n: n }), { type: "image",
        shot: { background: BACKGROUNDS[st.settings.background] || BACKGROUNDS.blue, windows: wins.filter(function (w) { return !w.min; }).map(function (w) { return [w.x / Math.max(1, area.clientWidth), w.y / Math.max(1, area.clientHeight), w.w / Math.max(1, area.clientWidth), w.h / Math.max(1, area.clientHeight)]; }) } });
      toast({ name: "screenshot", icon: "image", text: t("devices.pc.screenshot_saved"), action: { label: t("devices.pc.open"), target: "toast:open", run: function () { openApp("photos", { path: path }, "toast"); } } });
      emit("screenshot", { path: path });
    }
    // Leaving an account closes its windows; a guest's files go. Entering one starts a fresh desktop with its files.
    function shutWindows() {
      cover(null);
      wins.forEach(function (w) { if (w.el && w.el.parentNode) w.el.parentNode.removeChild(w.el); });
      wins = []; st.focus = null; st.selected = null; st.frozen = []; st.bare = null; pickSwitch(true);
      closeMenus(true); closeDialog(); closeToast();
    }
    function leave(u) {
      shutWindows();
      st.homes[u.name] = u.guest ? null : fs;
      st.sites = {};
      render();
    }
    function enter(u) {
      shutWindows();
      if (u.name !== st.user) {
        st.user = u.name;
        fs = st.homes[u.name] || newFiles(u.files || { Documents: {}, Pictures: {}, Downloads: {} }, u.name.toLowerCase());
        st.sites = {};
      } else if (u.guest) fs = newFiles(u.files || { Documents: {}, Pictures: {}, Downloads: {} }, u.name.toLowerCase());
      render();
    }
    function newFiles(tree, user) { return new FileSystem(copy(tree), [], filesChanged, null, user); }
    function filesChanged(type, detail) {
      wins.forEach(function (w) { if (w.inst.redraw) w.inst.redraw(); });
      renderWindows();
      emit(type, detail);
    }
    // When the keyboard comes or goes, windows stay where they can be reached.
    function keepIn() {
      var aw = area.clientWidth, ah = area.clientHeight;
      if (!aw || !ah) return;
      wins.forEach(function (w) {
        if (w.unsized) return;
        w.h = Math.min(w.h, Math.max(140, ah - 8)); w.y = Math.max(0, Math.min(w.y, ah - w.h));
        w.x = Math.max(80 - w.w, Math.min(w.x, aw - 80));
      });
      renderWindows();
    }

    function openAppMenu() { closeMenus(); st.menu = true; renderBar(); glow(); emit("menu.open"); }
    function closeAppMenu(quiet) { if (!st.menu) return; st.menu = false; renderBar(); glow(); if (!quiet) emit("menu.close"); }

    /** Settings: set("background", "green"), set("dark", true). */
    function set(key, value) {
      if (st.settings[key] === value) return;
      st.settings[key] = value;
      wins.forEach(function (w) { if (w.inst.redraw) w.inst.redraw(); });
      render();
      emit("setting.change", { key: key, value: value });
    }

    // ---------------------------------------------------------------- right-click menus and dialogs

    /** A right-click menu at (x, y): items [{ label, target, run, disabled }]. "for" says what it's for. */
    function showMenu(x, y, forWhat, items) {
      closeMenus(true);
      menuEl = h("div", { "class": "egd-pc-ctx", role: "menu", "data-for": forWhat });
      items.forEach(function (it) {
        if (it === "-") { menuEl.appendChild(h("hr")); return; }
        menuEl.appendChild(h("button", { type: "button", role: "menuitem", "data-target": it.target, disabled: !!it.disabled, text: it.label,
          onclick: function (e) { e.stopPropagation(); closeMenus(true); it.run(); } }));
      });
      menuEl.addEventListener("keydown", function (e) {
        var bs = Array.prototype.slice.call(menuEl.querySelectorAll("button:not([disabled])")), i = bs.indexOf(document.activeElement);
        if (e.key === "ArrowDown") { e.preventDefault(); bs[(i + 1) % bs.length].focus(); }
        if (e.key === "ArrowUp") { e.preventDefault(); bs[(i - 1 + bs.length) % bs.length].focus(); }
        if (e.key === "Escape") { e.preventDefault(); closeMenus(); }
      });
      menuEl.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
      menuEl.addEventListener("click", function (e) { e.stopPropagation(); });
      screen.appendChild(menuEl);
      var r = screen.getBoundingClientRect();
      var left = Math.min(x - r.left, r.width - menuEl.offsetWidth - 4), top = Math.min(y - r.top, r.height - menuEl.offsetHeight - 4);
      menuEl.style.left = Math.max(2, left) + "px";
      menuEl.style.top = Math.max(2, top) + "px";
      emit("menu.context", { for: forWhat });
      var first = menuEl.querySelector("button:not([disabled])");
      if (first && root.contains(document.activeElement)) first.focus();
    }
    function closeMenus(quiet) {
      var had = !!menuEl;
      if (menuEl && menuEl.parentNode) menuEl.parentNode.removeChild(menuEl);
      menuEl = null;
      if (st && st.menu) closeAppMenu(true);
      if (st && st.net) { st.net = false; renderBar(); }
      if (st && st.sound) { st.sound = false; renderBar(); }
      if (st && st.deskPanel) { st.deskPanel = false; renderBar(); }
      if (st && print && print.close()) renderBar();
      if (had && !quiet) glow();
    }

    /**
      A dialog over the desktop: { text, field: { label, value, target }, buttons: [{ label, target, run(value), main }] }.
      Also name (state().dialogName), icon, lines: [[label, words]], warn, body (an element of your own), wide, and class.
      Enter presses the main button; Escape the first.
    */
    function showDialog(d) {
      closeDialog();
      var input = null;
      var kids = [d.icon ? h("p", { "class": "egd-pc-dialog-text egd-pc-dialog-head", tabindex: "-1" }, [h("span", { html: D.icon(d.icon) }), h("span", { text: d.text })]) :
        h("p", { "class": "egd-pc-dialog-text", text: d.text, tabindex: "-1" })];
      if (d.lines) kids.push(h("dl", { "class": "egd-pc-about" }, d.lines.reduce(function (o, l) { return o.concat([h("dt", { text: l[0] }), h("dd", { text: l[1] })]); }, [])));
      if (d.warn) kids.push(h("p", { "class": "egd-pc-error", text: d.warn }));
      if (d.body) kids.push(h("div", { "class": "egd-pc-dialog-body" }, [d.body]));
      if (d.field) {
        input = h("input", { type: "text", "class": "egd-pc-input", "data-target": d.field.target, value: d.field.value || "",
          "aria-label": d.field.label, autocomplete: "off", spellcheck: "false" });
        kids.push(h("label", { "class": "egd-pc-field" }, [h("span", { text: d.field.label }), input]));
        if (d.field.error) kids.push(h("p", { "class": "egd-pc-error", text: d.field.error }));
      }
      var row = h("div", { "class": "egd-pc-dialog-buttons" });
      d.buttons.forEach(function (b) {
        row.appendChild(h("button", { type: "button", "class": b.main ? "egd-main" : "", "data-target": b.target, text: b.label,
          onclick: function () { var v = input ? input.value : null; closeDialog(); if (b.run) b.run(v); } }));
      });
      kids.push(row);
      dialogEl = h("div", { "class": "egd-pc-dialog-wrap" + (d["class"] ? " " + d["class"] : ""), "data-dialog": d.name || null },
        [h("div", { "class": "egd-pc-dialog" + (d.wide ? " egd-wide" : ""), role: "dialog", "aria-label": d.text }, kids)]);
      dialogEl.addEventListener("keydown", function (e) {
        if (e.key === "Enter" && !(e.target.closest && e.target.closest(".egd-pc-dialog-body button, .egd-pc-dialog-buttons button:not(.egd-main)"))) { var m = dialogEl.querySelector(".egd-main"); if (m) { e.preventDefault(); m.click(); } }
        if (e.key === "Escape") { var c = dialogEl.querySelector(".egd-pc-dialog-buttons button"); if (c) { e.preventDefault(); c.click(); } }
      });
      screen.appendChild(dialogEl);
      glow();
      emit("dialog.open");
      var f = input || dialogEl.querySelector(".egd-main");        // a dialog comes after a tap or a key
      if (f) { f.focus(); if (input) input.select(); }
    }
    function closeDialog() { if (dialogEl && dialogEl.parentNode) dialogEl.parentNode.removeChild(dialogEl); dialogEl = null; }

    // A click on the desktop itself: nothing chosen, menus closed. A right-click: the desktop's own menu.
    area.addEventListener("click", function (e) {
      if (e.target === area || e.target === icons || e.target === layer) {
        closeMenus();
        if (st.selected) { st.selected = null; markIcons(); }
      }
    });
    bindItem(area, {
      menu: function (x, y, e) {
        if (e && e.target && e.target.closest && e.target.closest(".egd-pc-win, .egd-pc-taskbar, .egd-pc-icon")) return;
        showMenu(x, y, "desktop", [
          { label: t("devices.pc.change_background"), target: "ctx:background", run: function () { openApp("settings", { page: "background" }, "desktop-menu"); } },
          { label: t("devices.pc.open_files"), target: "ctx:files", run: function () { openApp("files", null, "desktop-menu"); } }
        ]);
      }
    });
    root.addEventListener("pointerdown", function (e) {
      if (menuEl && !menuEl.contains(e.target) && !(kb && kb.el.contains(e.target))) closeMenus();
      if (kb && kb.el.contains(e.target)) return;
      if (print && !e.target.closest(".egd-pc-queue") && print.close()) { renderBar(); glow(); }
      if (st.menu && !e.target.closest(".egd-pc-menu") && !e.target.closest(".egd-pc-start")) closeAppMenu();
      if ((st.net || st.sound) && !e.target.closest(".egd-pc-netpanel") && !e.target.closest(".egd-pc-net")) { st.net = false; st.sound = false; renderBar(); glow(); }
    });
    root.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && (menuEl || st.menu)) { var app = st.menu; closeMenus(); if (app) emit("menu.close"); }
    });

    // ---------------------------------------------------------------- "Show me"

    function glow() {
      Array.prototype.forEach.call(root.querySelectorAll(".egd-glow"), function (el) { el.classList.remove("egd-glow"); });
      if (!hint) return;
      var target = typeof hint === "function" ? hint(state()) : hint;
      if (target && typeof target === "object") target = target.target;
      if (!target) return;
      var el = root.querySelector('[data-target="' + String(target).replace(/"/g, '\\"') + '"]');
      if (el) {
        el.classList.add("egd-glow");
        if (el.scrollIntoView) el.scrollIntoView({ block: "nearest" });
      }
    }

    // ---------------------------------------------------------------- the API

    function reset(scenario) {
      cover(null);
      if (wins) wins.forEach(function (w) { if (w.el && w.el.parentNode) w.el.parentNode.removeChild(w.el); });
      closeMenus(true);
      closeDialog();
      closeToast();
      sc = copy(scenario || {});
      Object.keys(DEFAULTS).forEach(function (k) { if (sc[k] === undefined) sc[k] = copy(DEFAULTS[k]); });
      st = { focus: null, z: 0, menu: false, selected: null, settings: copy(sc.settings), net: false, wifiName: sc.wifiName,
             programs: (sc.installed || []).slice(), shortcuts: (sc.installed || []).filter(function (p) { return APPS[p] && sc.icons.indexOf(p) < 0 && sc.shortcuts !== false; }),
             frozen: (sc.frozen || []).slice(), desk: 0, desks: sc.desktops > 1 ? sc.desktops : 1, deskPanel: false, switcher: null, bare: null,
             sites: {}, saved: [], homes: {}, user: sc.users && sc.users[0] ? sc.users[0].name : null };
      ((sc.browser && sc.browser.signedIn) || []).forEach(function (x) { st.sites[x] = true; });
      if (kb) kb.reset(sc);
      if (desk) desk.reset();
      if (print) print.reset(sc);
      Object.keys(DEFAULTS.settings).forEach(function (k) { if (st.settings[k] === undefined) st.settings[k] = DEFAULTS.settings[k]; });
      wins = [];
      // After any change to the files, every app shows them again, then the change is told.
      fs = new FileSystem(copy(sc.files), copy(sc.bin), filesChanged, sc.usb ? copy(sc.usb) : null, sc.user || "aminata");
      render();
      (sc.open || []).forEach(function (o) {
        openApp(o.app, o.args, "setup");
        if (o.min) minimise(o.app, "setup");
        if (o.max) { win(o.app).max = true; render(); }
      });
      if (session) session.reset();
      ["left", "right", "top"].forEach(function (s) {                 // where a window can be dragged to (for a lesson's hints)
        var old = area.querySelector(".egd-pc-edge-" + s);
        if (old) area.removeChild(old);
        if (sc.snap) area.appendChild(h("div", { "class": "egd-pc-edge-" + s, "data-target": "edge:" + s, "aria-hidden": "true" }));
      });
      if (sc.ask) askAdmin(sc.ask);                 // a program asking for permission as the scenario starts
      return api;
    }

    var api = {
      el: root,
      on: function (fn) { listeners.push(fn); return api; },
      off: function (fn) { listeners = listeners.filter(function (f) { return f !== fn; }); return api; },
      state: state,
      reset: reset,
      highlight: function (target) { hint = target || null; glow(); return api; },
      refresh: function () { wins.forEach(function (w) { if (w.inst.redraw) w.inst.redraw(); }); if (kb) kb.render(); if (desk) desk.draw(); if (session) session.redraw(); render(); return api; },
      open: function (id, args) { openApp(id, args, "setup"); return api; },
      set: set,
      fs: function () { return fs; },
      destroy: function () { listeners = []; if (root.parentNode) root.parentNode.removeChild(root); }
    };
    reset(opts.scenario);
    return api;
  };
})();
