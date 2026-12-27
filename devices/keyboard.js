/*
  Edugame Devices: the phone's on-screen keyboard, and the text boxes it types into.

  A text box here is not an <input>: on a real phone, an <input> would bring up that phone's own keyboard over the
  pretend one. It's a box of characters with a cursor, which takes taps (put the cursor there), touch and hold (select
  the word, and the Cut, Copy, Paste, and Select all menu), and a real keyboard's keys too (on a computer).

    var box = EdugameDevices.textBox({ t, target: "reply", label, placeholder, value, enter: "send" | "newline",
                                       onChange(text), onEnter(text), onFocus(box), hold(box, x, y), clipboard: { get, set } });
    box.el, box.text(), box.set(text), box.focus(), box.state()

  The keyboard (EdugameDevices.phoneKeyboard(t, emit)) types into whichever box has the focus: letters, Shift (tap
  for one capital, tap twice to keep capitals on), ?123 and =\< for numbers and symbols, touch and hold for accents
  (é è ê ë ...) and the top row's numbers, a row of suggestions, and autocorrect (tap the word you typed, in the row,
  to put it back; Backspace right after does the same). Sliding a finger along the space bar moves the cursor.
  A box made with numeric: true gets a number pad instead (0 to 9, * and #, Delete, and Enter).
  Words come from opts.t: devices.kb.words (common words, for suggestions) and devices.kb.fixes ("teh:the ...").

  Events: kb.key {key}, kb.shift {mode}, kb.page {page}, kb.accent {char}, kb.suggestion {word}, kb.autocorrect
  {from, to}, kb.undo {from, to}, kb.cursor {at}, text.input {target, text}, text.select {target, text}, text.copy
  {text}, text.cut {text}, text.paste {text}. Targets: key:<letter>, key:shift, key:backspace, key:space, key:enter,
  key:sym, key:sym2, key:abc, key:<symbol>, accent:<char>, suggestion:<n>, edit:cut, edit:copy, edit:paste,
  edit:select-all, and the box's own target.
*/
(function () {
  "use strict";
  var D = window.EdugameDevices = window.EdugameDevices || {};
  var h = D.h;
  var HOLD = 450;

  var ROWS = {
    abc: ["qwertyuiop", "asdfghjkl", ["shift"].concat("zxcvbnm".split("")).concat(["backspace"]), ["sym", ",", "space", ".", "enter"]],
    sym: ["1234567890", "@#%_&-+()/", ["sym2"].concat("*\"':;!?".split("")).concat(["backspace"]), ["abc", ",", "space", ".", "enter"]],
    sym2: ["~`|•√π÷×¶∆", "£€¥^°={}\\", ["sym"].concat("%©®™✓[]".split("")).concat(["backspace"]), ["abc", "<", "space", ">", "enter"]],
    num: ["123", "456", "789", "*0#", ["backspace", "enter"]]          // a box for numbers (o.numeric): a number pad
  };
  var MORE = {
    q: "1", w: "2", e: "3éèêëē", r: "4", t: "5", y: "6ÿ", u: "7ùûüú", i: "8îïíì", o: "9ôöóòœ", p: "0",
    a: "àâäáæã", c: "ç", n: "ñ", s: "ß", ".": ",?!:;'\"-", ",": "!?"
  };

  function plain(s) { return String(s).toLowerCase().normalize ? String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "") : String(s).toLowerCase(); }

  // -------------------------------------------------------------------- a text box

  D.textBox = function (o) {
    var t = o.t, text = String(o.value || ""), caret = text.length, sel = null, focused = false, menu = false;
    var box = {};
    var el = h("div", { "class": "egd-textbox", role: "textbox", tabindex: "0", "data-target": o.target, "aria-label": o.label || "",
      "aria-multiline": o.enter === "newline" ? "true" : "false" });

    function draw() {
      el.innerHTML = "";
      el.classList.toggle("egd-focused", focused);
      if (!text && !focused) el.appendChild(h("span", { "class": "egd-textbox-hint", text: o.placeholder || "" }));
      for (var i = 0; i <= text.length; i++) {
        if (focused && !sel && i === caret) el.appendChild(h("span", { "class": "egd-caret", "aria-hidden": "true" }));
        if (i === text.length) break;
        var on = sel && i >= sel[0] && i < sel[1];
        var c = text.charAt(i);
        el.appendChild(h("span", { "class": "egd-ch" + (on ? " egd-sel" : ""), "data-i": i, "data-target": o.target + ":char:" + i, text: c === " " ? " " : c === "\n" ? "" : c }));
        if (c === "\n") el.appendChild(h("br"));
      }
      if (!text && focused && o.placeholder) el.appendChild(h("span", { "class": "egd-textbox-hint", text: o.placeholder }));
      el.appendChild(h("span", { "class": "egd-textbox-end", "data-target": o.target + ":end", "aria-hidden": "true" }));   // tap here: the end
      if (menu) el.appendChild(editMenu());
      el.setAttribute("aria-valuetext", text);
    }
    function changed() {
      draw();
      if (o.onChange) o.onChange(text, box);
    }
    function wordAt(i) {
      var a = i, b = i;
      while (a > 0 && /\S/.test(text.charAt(a - 1))) a--;
      while (b < text.length && /\S/.test(text.charAt(b))) b++;
      return [a, b];
    }
    function editMenu() {
      var items = [];
      if (sel) items.push(["cut", "devices.kb.cut"], ["copy", "devices.kb.copy"]);
      if (o.clipboard && o.clipboard.get()) items.push(["paste", "devices.kb.paste"]);
      if (text && !(sel && sel[0] === 0 && sel[1] === text.length)) items.push(["select-all", "devices.kb.select_all"]);
      var m = h("div", { "class": "egd-edit-menu", role: "menu" });
      items.forEach(function (it) {
        m.appendChild(h("button", { type: "button", role: "menuitem", "data-target": "edit:" + it[0], text: t(it[1]),
          onpointerdown: function (e) { e.stopPropagation(); },
          onclick: function (e) { e.stopPropagation(); box.edit(it[0]); } }));
      });
      return m;
    }
    // Where in the text a tap fell: before or after the character under it.
    function indexAt(e) {
      var ch = e.target && e.target.closest ? e.target.closest(".egd-ch") : null;
      if (!ch) return text.length;
      var i = Number(ch.getAttribute("data-i")), r = ch.getBoundingClientRect();
      return e.clientX > r.left + r.width / 2 ? i + 1 : i;
    }

    var holdTimer = null, held = false;
    el.addEventListener("pointerdown", function (e) {
      if (e.target.closest(".egd-edit-menu")) return;
      held = false;
      var at = indexAt(e);
      holdTimer = setTimeout(function () {
        holdTimer = null; held = true;
        if (!focused) box.focus();
        if (text && at < text.length || (text && at === text.length && /\S/.test(text.charAt(at - 1)))) {
          var w = wordAt(at === text.length ? at - 1 : at);
          if (w[1] > w[0]) { sel = w; caret = w[1]; }
        }
        menu = true;
        draw();
        if (sel) emit("text.select", { target: o.target, text: text.slice(sel[0], sel[1]) });
      }, HOLD);
    });
    function cancel() { if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; } }
    el.addEventListener("pointerup", cancel);
    el.addEventListener("pointerleave", cancel);
    el.addEventListener("pointercancel", cancel);
    el.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    el.addEventListener("click", function (e) {
      if (e.target.closest(".egd-edit-menu")) return;
      if (held) { held = false; return; }
      var at = indexAt(e);
      var wasMenu = menu;
      sel = null; menu = false;
      // A tap on the cursor itself shows Paste, as phones do.
      if (focused && at === caret && !wasMenu && o.clipboard && o.clipboard.get()) menu = true;
      caret = at;
      if (!focused) box.focus(); else draw();
      emit("kb.cursor", { at: caret, from: "tap" });
    });
    // A real keyboard works too (on a computer).
    el.addEventListener("keydown", function (e) {
      if (e.ctrlKey || e.metaKey) {
        var k = e.key.toLowerCase();
        if (k === "c" || k === "x" || k === "v" || k === "a") { e.preventDefault(); box.edit({ c: "copy", x: "cut", v: "paste", a: "select-all" }[k]); }
        return;
      }
      if (e.key === "Backspace") { e.preventDefault(); box.backspace(); }
      else if (e.key === "Enter") { e.preventDefault(); box.enter(); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); box.move(-1); }
      else if (e.key === "ArrowRight") { e.preventDefault(); box.move(1); }
      else if (e.key.length === 1) { e.preventDefault(); box.type(e.key, "keys"); }
    });
    el.addEventListener("focus", function () { if (!focused) box.focus(); });

    var emit = function () {};
    box.el = el;
    box.target = o.target;
    box.numeric = !!o.numeric;
    box.on = function (fn) { emit = fn; return box; };
    box.text = function () { return text; };
    box.set = function (v) { text = String(v); caret = text.length; sel = null; menu = false; changed(); };
    box.caret = function () { return caret; };
    box.focus = function () {
      focused = true;
      draw();
      if (o.onFocus) o.onFocus(box);
    };
    box.blur = function () { focused = false; sel = null; menu = false; draw(); };
    box.focused = function () { return focused; };
    box.type = function (s, how) {
      if (sel) { text = text.slice(0, sel[0]) + s + text.slice(sel[1]); caret = sel[0] + s.length; sel = null; }
      else { text = text.slice(0, caret) + s + text.slice(caret); caret += s.length; }
      menu = false;
      changed();
      emit("text.input", { target: o.target, text: text, typed: s, how: how || "keyboard" });
    };
    box.backspace = function () {
      if (sel) { text = text.slice(0, sel[0]) + text.slice(sel[1]); caret = sel[0]; sel = null; }
      else if (caret > 0) { text = text.slice(0, caret - 1) + text.slice(caret); caret--; }
      menu = false;
      changed();
      emit("text.input", { target: o.target, text: text, typed: "", how: "backspace" });
    };
    box.replace = function (a, b, s) {
      text = text.slice(0, a) + s + text.slice(b);
      caret = a + s.length; sel = null; menu = false;
      changed();
      emit("text.input", { target: o.target, text: text, typed: s, how: "replace" });
    };
    box.move = function (d) { sel = null; menu = false; caret = Math.max(0, Math.min(text.length, caret + d)); draw(); };
    box.moveTo = function (i) { sel = null; menu = false; caret = Math.max(0, Math.min(text.length, i)); draw(); };
    box.enter = function () {
      if (o.enter === "newline") { box.type("\n"); return; }
      if (o.onEnter) o.onEnter(text, box);
    };
    // The word just before the cursor, and where it starts.
    box.wordBefore = function () {
      var a = caret;
      while (a > 0 && /[^\s.,!?;:]/.test(text.charAt(a - 1))) a--;
      return { start: a, word: text.slice(a, caret) };
    };
    box.edit = function (what) {
      var cb = o.clipboard;
      if (what === "select-all") {
        sel = text ? [0, text.length] : null; menu = !!text; draw();
        if (sel) emit("text.select", { target: o.target, text: text, all: true });
        return;
      }
      if ((what === "copy" || what === "cut") && sel) {
        var s = text.slice(sel[0], sel[1]);
        if (cb) cb.set(s);
        if (what === "cut") { text = text.slice(0, sel[0]) + text.slice(sel[1]); caret = sel[0]; }
        else caret = sel[1];
        sel = null; menu = false;
        changed();
        emit("text." + what, { target: o.target, text: s });
        return;
      }
      if (what === "paste" && cb && cb.get()) {
        var p = cb.get();
        menu = false;
        box.type(p, "paste");
        emit("text.paste", { target: o.target, text: p });
      }
    };
    box.state = function () {
      return { target: o.target, text: text, caret: caret, selection: sel ? text.slice(sel[0], sel[1]) : null, menu: menu, focused: focused };
    };
    draw();
    return box;
  };

  // -------------------------------------------------------------------- the keyboard

  D.phoneKeyboard = function (t, emit) {
    var el = h("div", { "class": "egd-kb", role: "group", hidden: true });
    var box = null, page = "abc", shift = "off", lastShift = 0, popup = null, last = null;   // last: the last autocorrection
    var words = null, fixes = null;

    function lists() {
      if (words) return;
      words = String(t("devices.kb.words")).split(/\s+/).filter(Boolean);
      fixes = {};
      String(t("devices.kb.fixes")).split(/\s+/).forEach(function (p) { var x = p.split(":"); if (x.length === 2) fixes[x[0]] = x[1]; });
    }
    function startOfSentence() {
      if (!box) return false;
      var before = box.text().slice(0, box.caret()).replace(/\s+$/, "");
      return !before || /[.!?]$/.test(before);
    }
    function upper() { return shift !== "off"; }

    function suggestions() {
      lists();
      var w = box ? box.wordBefore().word : "";
      if (last && box && box.caret() === last.end) return [{ word: last.from, undo: true }];
      if (!w) return [];
      var low = plain(w), out = [];
      if (fixes[low]) out.push({ word: fixes[low] });
      words.forEach(function (x) { if (out.length < 3 && plain(x).indexOf(low) === 0 && plain(x) !== low && !out.some(function (o) { return o.word === x; })) out.push({ word: x }); });
      var caps = w.charAt(0) !== w.charAt(0).toLowerCase();
      out = out.map(function (o) { return o.undo ? o : { word: caps ? o.word.charAt(0).toUpperCase() + o.word.slice(1) : o.word }; });
      if (out.length < 3) out.unshift({ word: w, typed: true });
      return out.slice(0, 3);
    }

    function draw() {
      el.innerHTML = "";
      if (!box) { el.hidden = true; return; }
      el.hidden = false;
      el.setAttribute("aria-label", t("devices.kb.name"));
      var bar = h("div", { "class": "egd-kb-suggest", role: "group", "aria-label": t("devices.kb.suggestions") });
      if (page !== "num") suggestions().forEach(function (s, n) {
        bar.appendChild(h("button", { type: "button", "class": "egd-kb-word" + (s.typed || s.undo ? " egd-typed" : ""), "data-target": "suggestion:" + n,
          "data-word": s.word, text: s.typed || s.undo ? "“" + s.word + "”" : s.word, onclick: function () { pickWord(s); } }));
      });
      el.appendChild(bar);
      ROWS[page].forEach(function (row, r) {
        var line = h("div", { "class": "egd-kb-row egd-kb-row-" + r + (page === "num" ? " egd-kb-num" : "") });
        (typeof row === "string" ? row.split("") : row).forEach(function (k) { line.appendChild(key(k)); });
        el.appendChild(line);
      });
      if (popup) el.appendChild(popup);
    }
    function label(k) {
      if (k.length === 1) return /[a-z]/.test(k) && upper() ? k.toUpperCase() : k;
      return { shift: "", backspace: "", space: t("devices.kb.space"), enter: "", sym: "?123", sym2: page === "sym2" ? "?123" : "=\\<", abc: "ABC" }[k];
    }
    function key(k) {
      var special = k.length > 1;
      var name = special ? t("devices.kb.key_" + k) : label(k);
      var b = h("button", { type: "button", "class": "egd-kb-key" + (special ? " egd-kb-" + k : "") + (k === "shift" && shift !== "off" ? " egd-on" : "") +
        (k === "shift" && shift === "lock" ? " egd-lock" : ""), "data-target": "key:" + (k === "sym2" && page === "sym2" ? "sym" : k),
        "aria-label": k === "shift" ? t("devices.kb.key_shift_" + shift) : name, "aria-pressed": k === "shift" ? (shift !== "off" ? "true" : "false") : null });
      if (k === "shift") b.innerHTML = D.icon(shift === "lock" ? "shift_lock" : "shift");
      else if (k === "backspace") b.innerHTML = D.icon("backspace");
      else if (k === "enter") b.innerHTML = D.icon("enter");
      else b.appendChild(h("span", { text: label(k) }));
      if (!special && MORE[k] && page === "abc") b.appendChild(h("small", { "class": "egd-kb-more", "aria-hidden": "true", text: MORE[k].charAt(0) }));
      press(b, k);
      return b;
    }

    // A tap types; touch and hold shows more (accents, numbers); the space bar slides the cursor.
    function press(b, k) {
      var timer = null, held = false, startX = null, moved = 0;
      b.addEventListener("pointerdown", function (e) {
        e.preventDefault();
        held = false; startX = e.clientX; moved = 0;
        if (k === "space" && b.setPointerCapture) try { b.setPointerCapture(e.pointerId); } catch (err) { /* old */ }
        if (MORE[k] && page === "abc" || MORE[k] && (k === "." || k === ",")) {
          timer = setTimeout(function () { timer = null; held = true; showMore(k, b); }, HOLD);
        }
      });
      b.addEventListener("pointermove", function (e) {
        if (k !== "space" || startX === null || !box) return;
        var steps = ((e.clientX - startX) / 14) | 0;
        if (steps !== moved) {
          box.move(steps - moved); moved = steps;
          emit("kb.cursor", { at: box.caret(), from: "space" });
        }
      });
      function end() { if (timer) { clearTimeout(timer); timer = null; } startX = null; }
      b.addEventListener("pointerup", end);
      b.addEventListener("pointercancel", end);
      b.addEventListener("pointerleave", function () { if (timer) { clearTimeout(timer); timer = null; } });
      b.addEventListener("contextmenu", function (e) { e.preventDefault(); });
      b.addEventListener("click", function () {
        if (held) { held = false; return; }
        if (k === "space" && moved) { moved = 0; return; }
        tap(k);
      });
    }
    function showMore(k, b) {
      var opts = MORE[k].split("");
      popup = h("div", { "class": "egd-kb-popup", role: "group", "aria-label": t("devices.kb.more") });
      opts.forEach(function (c) {
        var shown = upper() && c.toUpperCase() !== c && c !== "ß" ? c.toUpperCase() : c;
        popup.appendChild(h("button", { type: "button", "class": "egd-kb-key", "data-target": "accent:" + c, text: shown,
          onclick: function () { popup = null; typeChar(shown); emit("kb.accent", { char: shown, from: k }); } }));
      });
      popup.appendChild(h("button", { type: "button", "class": "egd-kb-key egd-kb-close", "data-target": "accent:close", "aria-label": t("devices.kb.close"),
        html: D.icon("close"), onclick: function () { popup = null; draw(); } }));
      draw();
      emit("kb.more", { key: k });
    }

    function typeChar(c) {
      if (!box) return;
      // Autocorrect: a space or a full stop after a word it knows is wrong.
      if (/[\s.,!?]/.test(c) && page !== "num") {
        lists();
        var w = box.wordBefore();
        var fix = fixes[plain(w.word)];
        if (fix && w.word) {
          var to = w.word.charAt(0) !== w.word.charAt(0).toLowerCase() ? fix.charAt(0).toUpperCase() + fix.slice(1) : fix;
          box.replace(w.start, w.start + w.word.length, to);
          box.type(c);
          last = { from: w.word, to: to, start: w.start, end: box.caret() };
          emit("kb.autocorrect", { from: w.word, to: to });
          after();
          return;
        }
      }
      last = null;
      box.type(c);
      after();
    }
    function after() {
      if (shift === "once") shift = "off";
      if (shift === "off" && page === "abc" && startOfSentence()) shift = "once";
      draw();
    }

    function tap(k) {
      popup = null;
      if (!box) return;
      if (k === "shift") {
        var now = Date.now();
        shift = shift === "lock" ? "off" : shift === "once" && now - lastShift < 450 ? "lock" : shift === "once" ? "off" : "once";
        lastShift = now;
        draw();
        emit("kb.shift", { mode: shift });
        return;
      }
      if (k === "backspace") {
        if (last && box.caret() === last.end) { undoFix(); return; }
        last = null;
        box.backspace();
        if (page === "abc") shift = startOfSentence() && box.text() ? "once" : shift === "lock" ? "lock" : box.text() ? "off" : "once";
        draw();
        emit("kb.key", { key: "backspace" });
        return;
      }
      if (k === "sym" || k === "sym2" || k === "abc") {
        page = k === "sym2" && page === "sym2" ? "sym" : k;
        draw();
        emit("kb.page", { page: page });
        return;
      }
      if (k === "enter") { last = null; box.enter(); draw(); emit("kb.key", { key: "enter" }); return; }
      var c = k === "space" ? " " : /[a-z]/.test(k) && upper() ? k.toUpperCase() : k;
      emit("kb.key", { key: k });
      typeChar(c);
      if (k === "space" && page !== "abc" && page !== "sym2") { page = "abc"; draw(); }
    }
    function undoFix() {
      var l = last;
      last = null;
      box.replace(l.start, l.end, l.from + box.text().charAt(l.end - 1));
      emit("kb.undo", { from: l.to, to: l.from });
      draw();
    }
    function pickWord(s) {
      if (!box) return;
      if (s.undo) { var l = last; last = null; box.replace(l.start, l.end, l.from + " "); emit("kb.undo", { from: l.to, to: l.from }); after(); return; }
      var w = box.wordBefore();
      box.replace(w.start, w.start + w.word.length, s.word + " ");
      last = null;
      emit("kb.suggestion", { word: s.word });
      after();
    }

    var kb = {
      el: el,
      attach: function (b) {
        box = b; page = b.numeric ? "num" : "abc"; popup = null; last = null;
        shift = !b.numeric && startOfSentence() ? "once" : "off";
        draw();
        emit("kb.show", { target: b.target });
      },
      detach: function () {
        if (!box) return false;
        var b = box;
        box = null; popup = null;
        b.blur();
        draw();
        emit("kb.hide", { target: b.target });
        return true;
      },
      open: function () { return !!box; },
      refresh: draw,
      state: function () {
        return box ? { open: true, page: page, shift: shift, popup: !!popup, suggestions: suggestions().map(function (s) { return s.word; }), box: box.state() } :
          { open: false };
      }
    };
    return kb;
  };
})();
