/*
  Edugame Devices: the pretend computer's keyboard, for a scenario with keyboard: true (or { shown: false }, hidden
  until its taskbar button is pressed). It's drawn under the screen, so a learner sees where each key is, and it
  works for keys a web page never gets (Print Screen, the Windows key, Alt+Tab), on a touch screen, and on
  keyboards without them. Click a key to press it. Ctrl, Shift, Alt, and the Windows key stay down until the next
  key, so one finger can do Ctrl+C. The learner's own keyboard works too: its keys light up here.

  With the keyboard on, text boxes have their own Undo, Redo, and clipboard, shared by the whole pretend computer,
  and a right-click menu (Cut, Copy, Paste, Select all). Caps Lock is the pretend computer's own: scenario.caps: true
  starts with it on, whatever the learner's real one says.
  Targets: kb-button, key:<key> ("key:a", "key:Control", "key:Enter", "key: " for the space bar).
  Events: key.press {key, ctrl, shift, alt, meta, from: "screen" | "real"}, key.caps {on}, text.change {app, target,
  text}, text.select {all}, text.copy / text.cut / text.paste {text}, text.undo, text.redo.
  state().keys is { shown, ctrl, shift, alt, meta, caps }.
*/
(function () {
  "use strict";
  var D = window.EdugameDevices = window.EdugameDevices || {};
  var h = D.h;

  // A key: [code, what it types, with Shift, with Alt Gr] or [code, key name, width]. The learner's language says
  // which letters (devices.key.layout: qwerty or azerty).
  var LETTERS = {
    qwerty: [
      [["Backquote", "`", "~"], ["Digit1", "1", "!"], ["Digit2", "2", "@"], ["Digit3", "3", "#"], ["Digit4", "4", "$"], ["Digit5", "5", "%"], ["Digit6", "6", "^"],
       ["Digit7", "7", "&"], ["Digit8", "8", "*"], ["Digit9", "9", "("], ["Digit0", "0", ")"], ["Minus", "-", "_"], ["Equal", "=", "+"]],
      row("KeyQ KeyW KeyE KeyR KeyT KeyY KeyU KeyI KeyO KeyP", "qwertyuiop").concat([["BracketLeft", "[", "{"], ["BracketRight", "]", "}"], ["Backslash", "\\", "|"]]),
      row("KeyA KeyS KeyD KeyF KeyG KeyH KeyJ KeyK KeyL", "asdfghjkl").concat([["Semicolon", ";", ":"], ["Quote", "'", "\""]]),
      row("KeyZ KeyX KeyC KeyV KeyB KeyN KeyM", "zxcvbnm").concat([["Comma", ",", "<"], ["Period", ".", ">"], ["Slash", "/", "?"]])
    ],
    azerty: [
      [["Backquote", "²", "²"], ["Digit1", "&", "1"], ["Digit2", "é", "2", "~"], ["Digit3", "\"", "3", "#"], ["Digit4", "'", "4", "{"], ["Digit5", "(", "5", "["], ["Digit6", "-", "6", "|"],
       ["Digit7", "è", "7", "`"], ["Digit8", "_", "8", "\\"], ["Digit9", "ç", "9", "^"], ["Digit0", "à", "0", "@"], ["Minus", ")", "°", "]"], ["Equal", "=", "+", "}"]],
      row("KeyQ KeyW KeyE KeyR KeyT KeyY KeyU KeyI KeyO KeyP", "azertyuiop").concat([["BracketLeft", "^", "¨"], ["BracketRight", "$", "£"], ["Backslash", "*", "µ"]]),
      row("KeyA KeyS KeyD KeyF KeyG KeyH KeyJ KeyK KeyL", "qsdfghjkl").concat([["Semicolon", "m", "M"], ["Quote", "ù", "%"]]),
      [["IntlBackslash", "<", ">"]].concat(row("KeyZ KeyX KeyC KeyV KeyB KeyN", "wxcvbn"), [["KeyM", ",", "?"], ["Comma", ";", "."], ["Period", ":", "/"], ["Slash", "!", "§"]])
    ]
  };
  function row(codes, letters) { return codes.split(" ").map(function (c, i) { return [c, letters.charAt(i), letters.charAt(i).toUpperCase()]; }); }
  var MODS = { Control: "ctrl", Shift: "shift", Alt: "alt", Meta: "meta", AltGraph: "altgr" };
  var NAMED = { Escape: 1, PrintScreen: 1, Delete: 1, Backspace: 1, Tab: 1, CapsLock: 1, Enter: 1, Home: 1, End: 1, PageUp: 1, PageDown: 1,
    ArrowUp: "↑", ArrowDown: "↓", ArrowLeft: "←", ArrowRight: "→" };
  function isLetter(c) { return /^[a-z]$/i.test(c); }
  function isText(el) {
    if (!el || !el.tagName) return false;
    return el.tagName === "TEXTAREA" || (el.tagName === "INPUT" && /^(text|password|search|email|tel|)$/.test(el.getAttribute("type") || ""));
  }

  /**
    pc: { root, screen, t, emit(type, detail), scenario(), dialog() (the open dialog or menu), window() (the window in
    front), shortcut(e, real) (true when the computer itself uses the keys), menu(x, y, for, items) }.
  */
  /** The key that types a character: { key, shift }, for a layout ("qwerty" or "azerty"). */
  D.keyFor = function (ch, layout) {
    var found = null;
    (LETTERS[layout] || LETTERS.qwerty).forEach(function (r) { r.forEach(function (k) {
      if (!found && (k[1] === ch || k[2] === ch)) found = { key: k[1] === "\\" ? "Backslash" : k[1], shift: k[1] !== ch };
    }); });
    return found;
  };
  D.pcKeyboard = function (pc) {
    var t = pc.t, root = pc.root;
    var on = false, shown = false, mods = {}, caps = false, clip = "", lastFocus = null, usedMeta = false;
    var history = typeof WeakMap === "function" ? new WeakMap() : null;
    var el = h("div", { "class": "egd-pc-keyboard", role: "group", hidden: true });
    var byCode = {};
    // The keys never take the focus: the text box keeps it.
    el.addEventListener("pointerdown", function (e) { e.preventDefault(); e.stopPropagation(); });
    el.addEventListener("mousedown", function (e) { e.preventDefault(); });
    el.addEventListener("contextmenu", function (e) { e.preventDefault(); e.stopPropagation(); });

    function layout() { return LETTERS[t("devices.key.layout")] || LETTERS.qwerty; }

    // ---------------------------------------------------------------- drawing

    function render() {
      el.hidden = !on || !shown;
      if (el.hidden) return;
      el.innerHTML = "";
      el.setAttribute("aria-label", t("devices.key.name"));
      byCode = {};
      var L = layout();
      var f = ["F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9", "F10", "F11", "F12"].map(function (k) { return named(k, k, 1, k); });
      line([named("Escape", "Escape", 1.3)].concat(f, [named("PrintScreen", "PrintScreen", 1.3), named("Delete", "Delete", 1.3)]), "egd-key-small");
      line(L[0].map(typing).concat([named("Backspace", "Backspace", 1.8), named("Home", "Home", 1.2)]));
      line([named("Tab", "Tab", 1.5)].concat(L[1].map(typing), [named("PageUp", "PageUp", 1.2)]));
      line([named("CapsLock", "CapsLock", 1.9)].concat(L[2].map(typing), [named("Enter", "Enter", 1.9), named("PageDown", "PageDown", 1.2)]));
      line([named("ShiftLeft", "Shift", 1.9)].concat(L[3].map(typing), [named("ShiftRight", "Shift", 1.5, null, "ShiftRight"), named("ArrowUp", "ArrowUp", 1), named("End", "End", 1.2)]));
      line([named("ControlLeft", "Control", 1.4), named("MetaLeft", "Meta", 1.2), named("AltLeft", "Alt", 1.2), named("Space", " ", 5.6),
        L === LETTERS.azerty ? named("AltRight", "AltGraph", 1.3) : named("AltRight", "Alt", 1.3, null, "AltRight"),
        named("ControlRight", "Control", 1.3, null, "ControlRight"), named("ArrowLeft", "ArrowLeft", 1), named("ArrowDown", "ArrowDown", 1), named("ArrowRight", "ArrowRight", 1)]);
    }
    function line(keys, cls) { el.appendChild(h("div", { "class": "egd-key-row" + (cls ? " " + cls : "") }, keys)); }
    function button(code, target, label, name, wide, down, fn) {
      var b = h("button", { type: "button", tabindex: "-1", "class": "egd-key" + (down ? " egd-on" : ""), "data-target": "key:" + target, "aria-label": name,
        style: "flex-grow:" + wide, onclick: function (e) { e.stopPropagation(); fn(); } }, label);
      byCode[code] = b;
      return b;
    }
    function typing(k) {
      var up = (mods.shift ? 1 : 0) ^ (caps && isLetter(k[1]) ? 1 : 0);
      var letter = isLetter(k[1]);
      var kids = letter ? [h("span", { text: up ? k[2] : k[1] })] : [h("small", { text: k[2] }), h("span", { text: k[1] }), k[3] ? h("i", { text: k[3] }) : null];
      return button(k[0], k[1] === "\\" ? "Backslash" : k[1], kids, k[1], 1, false, function () { press(k[1] === "\\" ? "Backslash" : k[1]); });
    }
    function named(code, key, wide, text, target) {
      var word = text || (typeof NAMED[key] === "string" ? NAMED[key] : key === " " ? "" : t("devices.key." + key));
      var name = text || t("devices.key.say_" + (key === " " ? "Space" : key));
      var down = key === "CapsLock" ? caps : MODS[key] ? !!mods[MODS[key]] : false;
      var b = button(code, target || key, [key === "Meta" ? h("span", { html: D.icon("apps") }) : h("span", { text: word })], name, wide, down, function () { press(key); });
      b.classList.add("egd-key-word");
      if (MODS[key] || key === "CapsLock") b.setAttribute("aria-pressed", down ? "true" : "false");
      if (key === "CapsLock") b.appendChild(h("b", { "class": "egd-key-light" + (caps ? " egd-on" : ""), "aria-hidden": "true" }));
      return b;
    }
    function light(code, down) { if (byCode[code]) byCode[code].classList.toggle("egd-down", down); }

    // ---------------------------------------------------------------- pressing a key on the screen

    /** Where keys go: what has the focus on the computer, or the dialog's, or the front window's text box. */
    function target() {
      var d = pc.dialog(), a = document.activeElement;
      if (a && el.contains(a)) a = null;
      if (a && root.contains(a) && (!d || d.contains(a))) return a;
      if (lastFocus && root.contains(lastFocus) && lastFocus.offsetParent && (!d || d.contains(lastFocus))) return lastFocus;
      var box = d || pc.window();
      if (!box) return pc.screen;
      return box.querySelector("textarea, input[type=text], input[type=password]") || box.querySelector(".egd-main, [tabindex]") || box;
    }
    function find(key) {
      var out = null;
      layout().forEach(function (r) { r.forEach(function (k) { if (k[1] === key || (key === "Backslash" && k[1] === "\\")) out = k; }); });
      return out;
    }
    function press(key) {
      var m = MODS[key];
      if (m) {
        var was = !!mods[m], alone = m === "meta" && was && !usedMeta;
        mods[m] = !was;
        if (m === "meta") usedMeta = false;
        render();
        said(key, "screen");
        if (pc.held) pc.held(m, mods[m]);
        if (alone) pc.shortcut({ key: "Meta" }, false);        // the Windows key, pressed and let go
        return;
      }
      if (key === "CapsLock") { said(key, "screen"); setCaps(!caps); return; }
      var k = find(key), ch = key;
      if (k) {
        ch = mods.altgr && k[3] ? k[3] : (mods.shift ? 1 : 0) ^ (caps && isLetter(k[1]) ? 1 : 0) ? k[2] : k[1];
      }
      if (mods.meta) usedMeta = true;
      var at = target(), init = { key: ch, ctrlKey: !!mods.ctrl, shiftKey: !!mods.shift, altKey: !!mods.alt, metaKey: !!mods.meta, bubbles: true, cancelable: true };
      var e = new KeyboardEvent("keydown", init);
      if (at !== document.activeElement && at.focus && at !== pc.screen) at.focus();
      said(ch, "screen");                                      // told before it does anything, as a real key is
      if (!pc.shortcut(e, false) && !(isText(at) && textKeys(e, at))) {
        if (at.dispatchEvent(e)) usual(e, at);
      }
      // The held keys come up after the next one (Alt+Tab keeps Alt down until it's let go).
      var keep = mods.alt && key === "Tab" && pc.held;
      mods = keep ? { alt: true, shift: false } : {};
      render();
    }
    function setCaps(now) { caps = now; render(); pc.emit("key.caps", { on: caps }); }
    function said(key, from, m) {
      m = m || { ctrl: !!mods.ctrl, shift: !!mods.shift, alt: !!mods.alt, meta: !!mods.meta };
      pc.emit("key.press", { key: key, ctrl: m.ctrl, shift: m.shift, alt: m.alt, meta: m.meta, from: from });
    }

    // What a browser does by itself with a real key, done here for a key pressed on the screen.
    function usual(e, at) {
      var k = e.key, plain = !e.ctrlKey && !e.altKey && !e.metaKey;
      if (isText(at)) {
        var s = at.selectionStart, n = at.selectionEnd, v = at.value;
        if (k.length === 1 && plain) { put(at, k, s, n); return; }
        if (k === "Enter" && at.tagName === "TEXTAREA") { put(at, "\n", s, n); return; }
        if (k === "Backspace") { if (s !== n) put(at, "", s, n); else if (s > 0) put(at, "", s - 1, s); return; }
        if (k === "Delete") { if (s !== n) put(at, "", s, n); else if (s < v.length) put(at, "", s, s + 1); return; }
        var back = at.selectionDirection === "backward", head = back ? s : n, tail = back ? n : s, to = null;
        var start = v.lastIndexOf("\n", head - 1) + 1, end = v.indexOf("\n", head);
        if (end < 0) end = v.length;
        if (k === "ArrowLeft") to = !e.shiftKey && s !== n ? s : e.ctrlKey ? word(v, head, -1) : Math.max(0, head - 1);
        if (k === "ArrowRight") to = !e.shiftKey && s !== n ? n : e.ctrlKey ? word(v, head, 1) : Math.min(v.length, head + 1);
        if (k === "Home") to = e.ctrlKey ? 0 : start;
        if (k === "End") to = e.ctrlKey ? v.length : end;
        if (k === "ArrowUp" || k === "ArrowDown") {
          if (k === "ArrowUp") to = start === 0 ? 0 : Math.min(v.lastIndexOf("\n", start - 2) + 1 + head - start, start - 1);
          else { var next = v.indexOf("\n", end + 1); to = end === v.length ? v.length : Math.min(end + 1 + head - start, next < 0 ? v.length : next); }
        }
        if (to !== null) {
          if (e.shiftKey) at.setSelectionRange(Math.min(tail, to), Math.max(tail, to), to < tail ? "backward" : "forward");
          else at.setSelectionRange(to, to);
          if (e.shiftKey && tail !== to) pc.emit("text.select", { all: Math.min(tail, to) === 0 && Math.max(tail, to) === v.length });
          return;
        }
      } else if ((k === "Enter" || k === " ") && at.tagName === "BUTTON" && plain) { at.click(); return; }
      if (k === "Tab" && plain) { tab(at, e.shiftKey ? -1 : 1); return; }
      if (/^(PageUp|PageDown|Home|End|ArrowUp|ArrowDown)$/.test(k) && pc.window()) {
        var box = isText(at) ? at : pc.window().querySelector(".egd-web, .egd-files-main, .egd-pc-settings, .egd-pdf-pages");
        if (box) box.scrollTop = k === "Home" ? 0 : k === "End" ? box.scrollHeight : box.scrollTop + (/^Page/.test(k) ? box.clientHeight * 0.9 : 40) * (/Up$/.test(k) ? -1 : 1);
      }
    }
    function word(v, at, by) {
      var i = at;
      if (by < 0) { while (i > 0 && /\s/.test(v.charAt(i - 1))) i--; while (i > 0 && !/\s/.test(v.charAt(i - 1))) i--; }
      else { while (i < v.length && !/\s/.test(v.charAt(i))) i++; while (i < v.length && /\s/.test(v.charAt(i))) i++; }
      return i;
    }
    function tab(at, by) {
      var box = pc.dialog() || pc.window() || pc.screen;
      var all = Array.prototype.filter.call(box.querySelectorAll("button, input, textarea, [tabindex='0']"), function (x) { return x.offsetParent && !x.disabled && x.tabIndex >= 0; });
      if (!all.length) return;
      var i = all.indexOf(at);
      all[(i + by + all.length) % all.length].focus();
    }

    // ---------------------------------------------------------------- text: undo, and the computer's clipboard

    function changed(at) { var e = document.createEvent("Event"); e.initEvent("input", true, false); at.dispatchEvent(e); }
    function put(at, text, s, n) {
      at.value = at.value.slice(0, s) + text + at.value.slice(n);
      at.setSelectionRange(s + text.length, s + text.length);
      changed(at);
    }
    function now(at) { return { v: at.value, s: at.selectionStart, e: at.selectionEnd }; }
    function record(at) {
      if (!history) return { last: now(at), undo: [], redo: [] };
      var r = history.get(at);
      if (!r) { r = { last: now(at), undo: [], redo: [], typing: false }; history.set(at, r); }
      return r;
    }
    // Typing is undone a word at a time.
    function remember(at) {
      var r = record(at), n = now(at), grew = n.v.length - r.last.v.length;
      if (n.v === r.last.v) return;
      var typed = grew === 1 && !/\s/.test(n.v.charAt(n.s - 1));
      if (!(typed && r.typing)) r.undo.push(r.last);
      r.typing = typed;
      r.redo = [];
      r.last = n;
    }
    function step(at, from, to) {
      var r = record(at), x = r[from].pop();
      if (!x) return false;
      r[to].push(now(at));
      r.last = x; r.typing = false;
      at.value = x.v;
      at.setSelectionRange(x.s, x.e);
      changed(at);
      return true;
    }
    var DO = {
      a: function (at) { at.focus(); at.setSelectionRange(0, at.value.length); pc.emit("text.select", { all: true }); },
      c: function (at) { take(at, "text.copy"); },
      x: function (at) { if (take(at, "text.cut", true)) put(at, "", at.selectionStart, at.selectionEnd); },
      v: function (at) { if (clip) { var s = clip; put(at, s, at.selectionStart, at.selectionEnd); pc.emit("text.paste", { text: s }); } },
      z: function (at) { if (step(at, "undo", "redo")) pc.emit("text.undo", { text: at.value }); },
      y: function (at) { if (step(at, "redo", "undo")) pc.emit("text.redo", { text: at.value }); }
    };
    function take(at, type) {
      var text = at.value.slice(at.selectionStart, at.selectionEnd);
      if (!text || at.type === "password") return false;
      clip = text;
      pc.emit(type, { text: text });
      return true;
    }
    /** Ctrl+A, C, X, V, Z, and Y in a text box (Ctrl+Shift+Z is Redo too). True when it was one of them. */
    function textKeys(e, at) {
      var k = (e.key || "").toLowerCase();
      if (!(e.ctrlKey || (e.metaKey && e.isTrusted)) || e.altKey || !DO[k]) return false;
      if (e.preventDefault) e.preventDefault();
      if (e.shiftKey && k !== "z") return true;
      DO[e.shiftKey ? "y" : k](at);
      return true;
    }
    root.addEventListener("input", function (e) {
      if (!on || !isText(e.target)) return;
      remember(e.target);
      var w = e.target.closest("[data-win]");
      pc.emit("text.change", { app: w ? w.getAttribute("data-win") : null, target: e.target.getAttribute("data-target"), text: e.target.value });
    });
    root.addEventListener("focusin", function (e) {
      if (!on || el.contains(e.target)) return;
      lastFocus = e.target;
      if (!isText(e.target)) return;
      var r = record(e.target);
      if (r.last.v !== e.target.value) { r.last = now(e.target); r.undo = []; r.redo = []; }       // another text in the box
      // With the pretend keyboard in view, a touch screen's own stays away.
      if (shown && window.matchMedia && !window.matchMedia("(any-pointer: fine)").matches) e.target.setAttribute("inputmode", "none");
    });
    root.addEventListener("contextmenu", function (e) {
      if (!on || !isText(e.target)) return;
      e.preventDefault(); e.stopPropagation();
      var at = e.target, some = at.selectionStart !== at.selectionEnd;
      function item(word, key, off) { return { label: t("devices.key." + word), target: "ctx:text-" + word, disabled: off, run: function () { at.focus(); DO[key](at); } }; }
      pc.menu(e.clientX, e.clientY, "text", [item("undo", "z", !record(at).undo.length), "-", item("cut", "x", !some), item("copy", "c", !some), item("paste", "v", !clip), "-", item("select_all", "a", !at.value)]);
    }, true);

    // ---------------------------------------------------------------- the learner's own keyboard

    // While the computer is in view, its shortcuts work even before the learner has clicked on it (Ctrl+P must never
    // open the real browser's print window), unless they're typing somewhere else on the page.
    function realKey(e) {
      if (!on || !e.isTrusted || !root.offsetParent) return;
      var inside = root.contains(e.target), k = e.key || "";
      if (!inside && (isText(e.target) || (e.target.closest && e.target.closest("dialog, [role=dialog]")))) return;
      light(e.code, true);
      if (MODS[k]) { if (!e.repeat) said(k, "real", real(e)); return; }
      if (k === "CapsLock") { if (!e.repeat) { setCaps(!caps); said(k, "real", real(e)); } return; }
      var at = inside ? e.target : null;
      var combo = (e.ctrlKey || e.metaKey) && k.length === 1;
      said(k, "real", real(e));
      if (pc.shortcut(e, true)) { e.preventDefault(); e.stopPropagation(); return; }
      if (!at && combo && /^[acfpsvxyz0+=\-]$/i.test(k)) {
        e.preventDefault();
        at = target();
        if (at.focus && at !== pc.screen) at.focus();
        if (!(isText(at) && textKeys(e, at))) at.dispatchEvent(new KeyboardEvent("keydown", { key: k, ctrlKey: true, bubbles: true, cancelable: true }));
      } else if (at && isText(at)) {
        if (!textKeys(e, at) && isLetter(k) && !e.ctrlKey && !e.altKey && !e.metaKey) {
          var want = (e.shiftKey ? 1 : 0) ^ (caps ? 1 : 0) ? k.toUpperCase() : k.toLowerCase();
          if (want !== k) { e.preventDefault(); put(at, want, at.selectionStart, at.selectionEnd); }
        }
      }
    }
    function real(e) { return { ctrl: e.ctrlKey || e.metaKey, shift: e.shiftKey, alt: e.altKey, meta: false }; }
    var sawPrint = false;
    function realUp(e) {
      if (!on || !e.isTrusted) return;
      light(e.code, false);
      if (e.key === "PrintScreen") {                  // most systems only tell a page when this key comes up
        if (!sawPrint && root.offsetParent) { pc.shortcut(e, true); said("PrintScreen", "real", real(e)); }
        sawPrint = false;
      }
    }
    document.addEventListener("keydown", function (e) { if (e.key === "PrintScreen" && e.isTrusted) sawPrint = true; realKey(e); }, true);
    document.addEventListener("keyup", realUp, true);

    return {
      el: el, render: render, press: press,
      on: function () { return on; },
      shown: function () { return shown; },
      toggle: function () { shown = !shown; render(); },
      reset: function (sc) {
        on = !!sc.keyboard;
        shown = on && sc.keyboard.shown !== false;
        mods = {}; caps = !!sc.caps; clip = sc.clipboard || ""; lastFocus = null; usedMeta = false;
        render();
      },
      /** What a text box held before (Undo brings it back). */
      before: function (at, text) { record(at).undo.push({ v: text, s: text.length, e: text.length }); record(at).last = now(at); },
      state: function () { return { on: on, shown: shown, ctrl: !!mods.ctrl, shift: !!mods.shift, alt: !!mods.alt, altgr: !!mods.altgr, meta: !!mods.meta, caps: caps, clipboard: clip }; }
    };
  };
})();
