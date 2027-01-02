/*
  Edugame Devices: Faya Sheets, a made-up spreadsheet for the computer (like LibreOffice Calc, Excel, or Google
  Sheets, with fewer buttons). Columns A to H, rows 1 to 15.

  Click a cell to select it; type in the formula bar (or just start typing) and press Enter (down) or Tab (right).
  Drag over cells, or Shift+click, to select a range: the bar under the grid shows its Sum, Average, and Count. Click
  a column's letter or a row's number to select it all. Drag the small square at the corner of the selection (the
  fill handle) to copy a cell down or across: its formula's cells move with it (=B2*C2 becomes =B3*C3), unless they
  have $ ($B$2). Arrow keys move, Delete clears, Ctrl+Z undoes, Ctrl+C and Ctrl+V copy and paste, Ctrl+S saves.

  Formulas start with =: numbers, cells (B2), + - * / and brackets, and SUM, AVERAGE, MIN, MAX, COUNT of ranges
  (B2:B5) or cells, separated by , or ;. Errors: #NAME? (a function it doesn't know), #DIV/0!, #REF!, #ERROR!.

  Toolbar: File (New, Open, Save, Save as .ods or .xlsx, Export as PDF), Undo, Redo, Bold, Align (left, centre,
  right), the number format (General, Number with 2 decimals, Money, Percent), Sort A to Z and Z to A (the selected
  rows, by the selection's first column), and AutoSum (Σ: a SUM of the numbers above, or to the left).

  Files: a spreadsheet is { type: "doc", format: "ods" | "xlsx", cells: { A1: { raw, bold, align, fmt } } }. Export as
  PDF saves { type: "pdf", pages }, for the PDF reader; File › Print and Ctrl+P print it (printable()).
  pc.open("sheets", { path }) or { cells } for a new one with something in it.
  Events: sheet.select {cell, range}, sheet.change {cell, raw, value}, sheet.format {what, value, range},
  sheet.sort {range, dir}, sheet.fill {from, to}, sheet.copy {range, text}, sheet.paste {to}, sheet.undo, sheet.redo, sheet.save {path,
  format, name, as}, sheet.open {path}, sheet.new, sheet.menu {menu}.
  Targets: cell:<A1>, col:<A>, row:<1>, s-bar, s-name, s-fill, s-file, s-new, s-open, s-open:<path>, s-save,
  s-save-as, s-export, s-save-name, s-type:ods, s-type:xlsx, s-save-ok, s-save-cancel, s-open-close, s-undo, s-redo,
  s-bold, s-align:left|center|right, s-format, s-format:general|number|money|percent, s-sort-up, s-sort-down,
  s-autosum, s-stats, s-copy, s-paste (buttons for them, with scenario.copyButtons).
  What's copied here can be pasted in Faya Writer, and the other way round (ctx.state.officeClip).
  state(): { path, name, format, dirty, selected, range, menu, panel, saving, stats: { sum, average, count },
  cells: { A1: { raw, value, text, bold, align, fmt } } } (only cells with something in them or a format).
*/
(function () {
  "use strict";
  var D = window.EdugameDevices;
  var COLS = "ABCDEFGH".split(""), ROWS = 15;

  function ref(c, r) { return COLS[c] + (r + 1); }
  function parseRef(s) {
    var m = /^\$?([A-H])\$?(\d+)$/.exec(String(s).toUpperCase());
    if (!m) return null;
    var r = +m[2] - 1;
    return r >= 0 && r < ROWS ? { c: COLS.indexOf(m[1]), r: r } : null;
  }
  function rangeCells(a, b) {
    var p = parseRef(a), q = parseRef(b || a), out = [];
    if (!p || !q) return null;
    for (var r = Math.min(p.r, q.r); r <= Math.max(p.r, q.r); r++)
      for (var c = Math.min(p.c, q.c); c <= Math.max(p.c, q.c); c++) out.push(ref(c, r));
    return out;
  }
  function isNum(v) { return typeof v === "number" && isFinite(v); }
  // A number as typed: 12, 12.5, 12,5 (a comma for decimals, as many languages write it), -3, 1 200.
  function toNumber(s) {
    var x = String(s).trim().replace(/\s/g, "");
    if (/^-?\d+([.,]\d+)?$/.test(x)) return parseFloat(x.replace(",", "."));
    return null;
  }

  // ------------------------------------------------------------------ formulas

  function Formula(get) {
    var src, i;
    function err(code) { var e = new Error(code); e.code = code; throw e; }
    function ws() { while (src.charAt(i) === " ") i++; }
    function expr() {
      var v = term();
      for (;;) {
        ws();
        var ch = src.charAt(i);
        if (ch === "+" || ch === "-") { i++; var b = term(); v = ch === "+" ? num(v) + num(b) : num(v) - num(b); } else return v;
      }
    }
    function term() {
      var v = unary();
      for (;;) {
        ws();
        var ch = src.charAt(i);
        if (ch === "*" || ch === "/") {
          i++; var b = unary();
          if (ch === "/") { if (num(b) === 0) err("#DIV/0!"); v = num(v) / num(b); } else v = num(v) * num(b);
        } else return v;
      }
    }
    function unary() { ws(); if (src.charAt(i) === "-") { i++; return -num(unary()); } if (src.charAt(i) === "+") { i++; return unary(); } return atom(); }
    function num(v) {
      if (Array.isArray(v)) err("#ERROR!");
      if (v === "" || v === null || v === undefined) return 0;
      if (isNum(v)) return v;
      var n = toNumber(v);
      if (n === null) err("#ERROR!");
      return n;
    }
    function atom() {
      ws();
      var ch = src.charAt(i), m;
      if (ch === "(") { i++; var v = expr(); ws(); if (src.charAt(i) !== ")") err("#ERROR!"); i++; return v; }
      if ((m = /^\d+(\.\d+)?/.exec(src.slice(i)))) { i += m[0].length; return parseFloat(m[0]); }
      if ((m = /^\$?[A-Za-z]+\$?\d+(:\$?[A-Za-z]+\$?\d+)?/.exec(src.slice(i))) && !/^[A-Za-z]+\(/.test(src.slice(i))) {
        i += m[0].length;
        var parts = m[0].split(":");
        if (!parseRef(parts[0]) || (parts[1] && !parseRef(parts[1]))) err("#REF!");
        if (parts[1]) return rangeCells(parts[0], parts[1]).map(get);
        return get(parseRef(parts[0]) && ref(parseRef(parts[0]).c, parseRef(parts[0]).r));
      }
      if ((m = /^([A-Za-z]+)\(/.exec(src.slice(i)))) {
        i += m[0].length;
        var name = m[1].toUpperCase(), args = [];
        ws();
        if (src.charAt(i) !== ")") {
          for (;;) { args.push(expr()); ws(); var c = src.charAt(i); if (c === "," || c === ";") { i++; continue; } break; }
        }
        ws();
        if (src.charAt(i) !== ")") err("#ERROR!");
        i++;
        return call(name, args);
      }
      err(/^[A-Za-z]/.test(ch) ? "#NAME?" : "#ERROR!");
    }
    function flat(args) {
      var out = [];
      args.forEach(function (a) { (Array.isArray(a) ? a : [a]).forEach(function (x) { if (isNum(x)) out.push(x); else if (x !== "" && toNumber(x) !== null && !Array.isArray(a)) out.push(toNumber(x)); }); });
      return out;
    }
    function call(name, args) {
      var ns = flat(args);
      if (name === "SUM") return ns.reduce(function (a, b) { return a + b; }, 0);
      if (name === "AVERAGE") { if (!ns.length) err("#DIV/0!"); return ns.reduce(function (a, b) { return a + b; }, 0) / ns.length; }
      if (name === "MIN") return ns.length ? Math.min.apply(null, ns) : 0;
      if (name === "MAX") return ns.length ? Math.max.apply(null, ns) : 0;
      if (name === "COUNT") return ns.length;
      err("#NAME?");
    }
    return function (text) {
      src = String(text).replace(/^=/, ""); i = 0;
      try {
        var v = expr(); ws();
        if (i < src.length) err(/[A-Za-z]/.test(src.charAt(i)) ? "#NAME?" : "#ERROR!");
        if (Array.isArray(v)) err("#ERROR!");
        return v === "" ? 0 : v;
      } catch (e) { return { error: e.code || "#ERROR!" }; }
    };
  }

  // Moves a formula's cells by dc columns and dr rows (not those with $), as copying and filling do.
  function shift(raw, dc, dr) {
    if (String(raw).charAt(0) !== "=") return raw;
    return raw.replace(/(\$?)([A-Ha-h])(\$?)(\d+)(?![\d(A-Za-z])/g, function (all, d1, col, d2, row) {
      var c = COLS.indexOf(col.toUpperCase()) + (d1 ? 0 : dc), r = +row + (d2 ? 0 : dr);
      if (c < 0 || c >= COLS.length || r < 1) return "#REF!";
      return d1 + COLS[c] + d2 + r;
    });
  }

  D.registerDesktopApp({
    id: "sheets", name: "devices.app.sheets", icon: "w_table", color: "#1b7a3d", width: 660, height: 470, formats: ["ods", "xlsx"],
    open: function (ctx, args) {
      var h = ctx.h, t = ctx.t, fs = ctx.fs;
      var cells = {}, path = null, format = null, saved = "{}", sel = "A1", anchor = null, menu = null, panel = null, saveAs = null;
      var undo = [], redo = [], clip = null, dragging = null, filling = false, values = {};
      function w(k, v) { return t("devices.sheets." + k, v); }

      var bar = h("input", { type: "text", "class": "egd-pc-input egd-s-bar", "data-target": "s-bar", "aria-label": w("bar"), autocomplete: "off", spellcheck: "false" });
      var nameBox = h("span", { "class": "egd-s-name", "data-target": "s-name", "aria-live": "polite" });
      var tools = h("div", { "class": "egd-w-tools", role: "toolbar", "aria-label": w("tools") });
      var pop = h("div", { "class": "egd-w-pop", hidden: true });
      var gridBox = h("div", { "class": "egd-s-gridbox", tabindex: "0", role: "grid", "aria-label": w("grid") });
      var side = h("div", { "class": "egd-w-panel", hidden: true });
      var status = h("div", { "class": "egd-w-status", "data-target": "s-stats", "aria-live": "polite" });
      var el = h("div", { "class": "egd-writer egd-sheets" }, [tools, pop, h("div", { "class": "egd-s-barrow" }, [nameBox, h("span", { "class": "egd-s-fx", "aria-hidden": "true", text: "fx" }), bar]), gridBox, side, status]);

      // ---------------------------------------------------------------- values

      function raw(r) { return cells[r] && cells[r].raw !== undefined ? cells[r].raw : ""; }
      function compute() {
        values = {};
        var busy = {};
        function get(r) {
          if (!r) return "";
          if (values.hasOwnProperty(r)) return values[r] && values[r].error ? (function () { var e = new Error(values[r].error); e.code = values[r].error; throw e; })() : values[r];
          var x = raw(r);
          if (x === "") return "";
          if (x.charAt(0) !== "=") { var n = toNumber(x); return n === null ? x : n; }
          if (busy[r]) { var e2 = new Error("#REF!"); e2.code = "#REF!"; throw e2; }
          busy[r] = true;
          var v = Formula(get)(x);
          busy[r] = false;
          values[r] = v;
          if (v && v.error) { var e3 = new Error(v.error); e3.code = v.error; throw e3; }
          return v;
        }
        Object.keys(cells).forEach(function (r) { if (!values.hasOwnProperty(r)) { try { values[r] = get(r); } catch (e) { values[r] = { error: e.code || "#ERROR!" }; } } });
      }
      function value(r) { return values.hasOwnProperty(r) ? values[r] : ""; }
      function fixed(n, d) { return n.toFixed(d).replace(".", t("devices.size.point")); }
      function shown(r) {
        var v = value(r), f = cells[r] && cells[r].fmt;
        if (v && v.error) return v.error;
        if (!isNum(v)) return String(v);
        if (f === "number") return fixed(v, 2);
        if (f === "money") return w("money", { n: fixed(v, 2) });
        if (f === "percent") return w("percent", { n: fixed(v * 100, 0) });
        var s = Math.abs(v) >= 1e6 || Number.isInteger(v) ? Math.round(v * 1e9) / 1e9 : Math.round(v * 1e4) / 1e4;   // General: what fits a cell
        return String(s).replace(".", t("devices.size.point"));
      }

      // ---------------------------------------------------------------- drawing

      function selection() {
        return anchor && anchor !== sel ? rangeCells(anchor, sel) : [sel];
      }
      function rangeName() {
        if (!anchor || anchor === sel) return sel;
        var a = parseRef(anchor), b = parseRef(sel);
        return ref(Math.min(a.c, b.c), Math.min(a.r, b.r)) + ":" + ref(Math.max(a.c, b.c), Math.max(a.r, b.r));
      }
      function drawGrid() {
        compute();
        var picked = selection(), last = parseRef(rangeName().split(":").pop());
        var table = h("table", { "class": "egd-s-grid" });
        var head = h("tr", null, [h("th", { "class": "egd-s-corner" })]);
        COLS.forEach(function (c) { head.appendChild(h("th", { "class": "egd-s-col", "data-target": "col:" + c, text: c, onclick: function () { pickLine("col", c); } })); });
        table.appendChild(head);
        for (var r = 0; r < ROWS; r++) {
          var tr = h("tr");
          tr.appendChild(h("th", { "class": "egd-s-row", "data-target": "row:" + (r + 1), text: String(r + 1), onclick: (function (n) { return function () { pickLine("row", n); }; })(r + 1) }));
          for (var c = 0; c < COLS.length; c++) {
            var id = ref(c, r), v = value(id), cell = cells[id] || {};
            var td = h("td", { role: "gridcell", "data-target": "cell:" + id, "data-cell": id, "aria-label": id + " " + shown(id),
              "aria-selected": picked.indexOf(id) >= 0 ? "true" : "false",
              "class": "egd-s-cell" + (picked.indexOf(id) >= 0 ? " egd-s-in" : "") + (id === sel ? " egd-s-sel" : "") + (isNum(v) ? " egd-s-num" : "") +
                (v && v.error ? " egd-s-err" : "") + (cell.bold ? " egd-s-bold" : "") + (cell.align ? " egd-s-al-" + cell.align : "") });
            td.textContent = shown(id);
            if (last && c === last.c && r === last.r) td.appendChild(h("span", { "class": "egd-s-handle", "data-target": "s-fill", "aria-label": w("fill"), title: w("fill") }));
            tr.appendChild(td);
          }
          table.appendChild(tr);
        }
        gridBox.innerHTML = "";
        gridBox.appendChild(table);
        nameBox.textContent = rangeName();
        if (document.activeElement !== bar) bar.value = raw(sel);
        var st = stats();
        status.textContent = st.count > 1 || picked.length > 1 ? w("stats", { sum: fmtN(st.sum), average: st.count ? fmtN(st.average) : "–", count: st.count }) : w("ready");
      }
      function fmtN(n) { return String(Math.round(n * 100) / 100).replace(".", t("devices.size.point")); }
      function stats() {
        var ns = selection().map(value).filter(isNum);
        var sum = ns.reduce(function (a, b) { return a + b; }, 0);
        return { sum: sum, average: ns.length ? sum / ns.length : null, count: ns.length };
      }
      function draw() { drawTools(); drawGrid(); }

      // ---------------------------------------------------------------- the toolbar

      function btn(target, label, content, run, pressed) {
        var b = h("button", { type: "button", "class": "egd-w-btn" + (pressed ? " egd-on" : ""), "data-target": target, "aria-label": label, title: label,
          "aria-pressed": pressed === undefined ? null : pressed ? "true" : "false" });
        if (content.charAt(0) === "<") b.innerHTML = content; else b.textContent = content;
        b.addEventListener("mousedown", function (e) { e.preventDefault(); });
        b.addEventListener("click", function () { run(); });
        return b;
      }
      function sep() { return h("span", { "class": "egd-w-sep", "aria-hidden": "true" }); }
      function drawTools() {
        tools.innerHTML = "";
        var c = cells[sel] || {};
        tools.appendChild(btn("s-file", w("file"), w("file"), function () { toggle("file"); }));
        tools.appendChild(sep());
        tools.appendChild(btn("s-undo", w("undo"), D.icon("w_undo"), doUndo));
        tools.appendChild(btn("s-redo", w("redo"), D.icon("w_redo"), doRedo));
        if (ctx.scenario.copyButtons) {
          tools.appendChild(btn("s-copy", t("devices.office.copy"), t("devices.office.copy"), copy));
          tools.appendChild(btn("s-paste", t("devices.office.paste"), t("devices.office.paste"), paste));
        }
        tools.appendChild(sep());
        tools.appendChild(btn("s-bold", w("bold"), "<b>B</b>", function () { setAll("bold", !c.bold); }, !!c.bold));
        ["left", "center", "right"].forEach(function (a) { tools.appendChild(btn("s-align:" + a, w("align_" + a), D.icon("w_align_" + a), function () { setAll("align", a); }, c.align === a)); });
        tools.appendChild(btn("s-format", w("format"), w("fmt_" + (c.fmt || "general")), function () { toggle("format"); }));
        tools.appendChild(sep());
        tools.appendChild(btn("s-sort-up", w("sort_up"), "A→Z", function () { sort(1); }));
        tools.appendChild(btn("s-sort-down", w("sort_down"), "Z→A", function () { sort(-1); }));
        tools.appendChild(btn("s-autosum", w("autosum"), "Σ", autoSum));
      }
      function toggle(m) { menu = menu === m ? null : m; if (menu) ctx.emit("sheet.menu", { menu: menu }); drawPop(); ctx.render(); }
      function item(target, label, run, on) {
        var b = h("button", { type: "button", role: "menuitem", "class": "egd-w-item" + (on ? " egd-on" : ""), "data-target": target, text: label });
        b.addEventListener("mousedown", function (e) { e.preventDefault(); });
        b.addEventListener("click", function () { menu = null; drawPop(); run(); ctx.render(); });
        return b;
      }
      function drawPop() {
        pop.innerHTML = ""; pop.hidden = !menu;
        if (!menu) return;
        var list = h("div", { "class": "egd-w-menu", role: "menu" }), c = cells[sel] || {};
        if (menu === "file") {
          list.appendChild(item("s-new", w("new"), newSheet));
          list.appendChild(item("s-open", w("open"), function () { openPanel("open"); }));
          list.appendChild(item("s-save", w("save"), function () { save(false); }));
          list.appendChild(item("s-save-as", w("save_as"), function () { save(true); }));
          list.appendChild(item("s-export", w("export_pdf"), function () { startSave("pdf"); }));
          if (ctx.print) list.appendChild(item("s-print", t("devices.print.print"), function () { ctx.print.open(printable()); }));
        } else if (menu === "format") {
          ["general", "number", "money", "percent"].forEach(function (f) { list.appendChild(item("s-format:" + f, w("fmt_" + f), function () { setAll("fmt", f === "general" ? null : f); }, (c.fmt || "general") === f)); });
        }
        pop.appendChild(list);
        var a = tools.querySelector('[data-target="s-' + menu + '"]');
        if (a) pop.style.left = a.offsetLeft + "px";
      }

      // ---------------------------------------------------------------- changing cells

      function snapshot() { return JSON.stringify(cells); }
      function remember() { undo.push(snapshot()); if (undo.length > 50) undo.shift(); redo = []; }
      function doUndo() { if (!undo.length) return; redo.push(snapshot()); cells = JSON.parse(undo.pop()); ctx.emit("sheet.undo"); changed(); }
      function doRedo() { if (!redo.length) return; undo.push(snapshot()); cells = JSON.parse(redo.pop()); ctx.emit("sheet.redo"); changed(); }
      function put(r, text) {
        cells[r] = cells[r] || {};
        cells[r].raw = String(text);
        if (cells[r].raw === "" && !cells[r].bold && !cells[r].align && !cells[r].fmt) delete cells[r];
      }
      function setCell(r, text) {
        remember();
        put(r, text);
        compute();
        ctx.emit("sheet.change", { cell: r, raw: String(text), value: value(r) && value(r).error ? value(r).error : value(r) });
        changed();
      }
      function setAll(k, v) {
        remember();
        selection().forEach(function (r) { cells[r] = cells[r] || { raw: "" }; if (v) cells[r][k] = v; else delete cells[r][k]; });
        ctx.emit("sheet.format", { what: k, value: v, range: rangeName() });
        changed();
      }
      function changed() {
        draw();
        ctx.render();
      }
      function move(dc, dr, keep) {
        var p = parseRef(sel);
        var to = ref(Math.max(0, Math.min(COLS.length - 1, p.c + dc)), Math.max(0, Math.min(ROWS - 1, p.r + dr)));
        if (!keep) anchor = null; else if (!anchor) anchor = sel;
        pick(to, keep);
      }
      function pick(r, keep) {
        if (!keep) anchor = null;
        sel = r;
        ctx.emit("sheet.select", { cell: sel, range: rangeName() });
        changed();
      }
      function pickLine(kind, x) {
        if (kind === "col") { anchor = x + "1"; sel = x + ROWS; } else { anchor = "A" + x; sel = COLS[COLS.length - 1] + x; }
        ctx.emit("sheet.select", { cell: sel, range: rangeName() });
        changed();
      }

      // The formula bar: Enter puts it in the cell and goes down; Tab goes right; Escape puts back what was there.
      bar.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === "Tab") { e.preventDefault(); commit(); move(e.key === "Tab" ? 1 : 0, e.key === "Tab" ? 0 : 1); gridBox.focus(); }
        else if (e.key === "Escape") { e.preventDefault(); bar.value = raw(sel); gridBox.focus(); }
      });
      bar.addEventListener("blur", function () { if (bar.value !== raw(sel)) commit(); });
      function commit() { if (bar.value !== raw(sel)) setCell(sel, bar.value); }

      // The grid: click, Shift+click, and drag to select; the fill handle to fill; keys to move and type.
      gridBox.addEventListener("pointerdown", function (e) {
        var td = e.target.closest ? e.target.closest("[data-cell]") : null;
        if (e.target.classList && e.target.classList.contains("egd-s-handle")) { filling = true; dragging = null; e.preventDefault(); return; }
        if (!td) return;
        if (document.activeElement === bar) commit();
        var id = td.getAttribute("data-cell");
        if (e.shiftKey) { if (!anchor) anchor = sel; sel = id; }
        else { anchor = id; sel = id; }
        dragging = id;
        gridBox.focus();
        changed();
        e.preventDefault();
      });
      gridBox.addEventListener("pointermove", function (e) {
        if (!dragging && !filling) return;
        var under = document.elementFromPoint(e.clientX, e.clientY), td = under && under.closest ? under.closest("[data-cell]") : null;
        if (!td) return;
        if (filling) { gridBox.setAttribute("data-fill-to", td.getAttribute("data-cell")); return; }
        if (td.getAttribute("data-cell") !== sel) { sel = td.getAttribute("data-cell"); drawGrid(); }
      });
      window.addEventListener("pointerup", function (e) {
        if (filling) {
          filling = false;
          var under = document.elementFromPoint(e.clientX, e.clientY), td = under && under.closest ? under.closest("[data-cell]") : null;
          var to = td ? td.getAttribute("data-cell") : gridBox.getAttribute("data-fill-to");
          gridBox.removeAttribute("data-fill-to");
          if (to) fill(to);
          return;
        }
        if (!dragging) return;
        dragging = null;
        if (anchor === sel) anchor = null;
        ctx.emit("sheet.select", { cell: sel, range: rangeName() });
        changed();
      });
      gridBox.addEventListener("keydown", function (e) {
        var k = e.key, mod = e.ctrlKey || e.metaKey;
        var moves = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], Enter: [0, 1], Tab: [1, 0] };
        if (mod && k.toLowerCase() === "z") { e.preventDefault(); doUndo(); return; }
        if (mod && k.toLowerCase() === "y") { e.preventDefault(); doRedo(); return; }
        if (mod && k.toLowerCase() === "s") { e.preventDefault(); save(false); return; }
        if (mod && k.toLowerCase() === "b") { e.preventDefault(); setAll("bold", !(cells[sel] || {}).bold); return; }
        if (mod && k.toLowerCase() === "c") { e.preventDefault(); copy(); return; }
        if (mod && k.toLowerCase() === "v") { e.preventDefault(); paste(); return; }
        if (moves[k]) { e.preventDefault(); move(moves[k][0], moves[k][1], e.shiftKey && k.indexOf("Arrow") === 0); return; }
        if (k === "Delete" || k === "Backspace") {
          e.preventDefault(); remember();
          selection().forEach(function (r) { put(r, ""); });
          ctx.emit("sheet.change", { cell: sel, raw: "", value: "" });
          changed(); return;
        }
        if (k === "F2") { e.preventDefault(); bar.focus(); return; }
        if (k.length === 1 && !mod) { e.preventDefault(); bar.focus(); bar.value = k; }       // start typing: it goes in the bar
      });

      function fill(to) {
        var from = parseRef(sel), dest = parseRef(to);
        if (!from || !dest) return;
        remember();
        var src = selection();
        if (dest.c === from.c && dest.r > from.r || src.length > 1 && dest.r > from.r) {
          var top = parseRef(src[0]), bottom = parseRef(src[src.length - 1]);
          for (var r = bottom.r + 1; r <= dest.r; r++)
            for (var c = top.c; c <= bottom.c; c++) {
              copyCell(ref(c, top.r + ((r - bottom.r - 1) % (bottom.r - top.r + 1))), ref(c, r));   // the selected rows, again and again
            }
          anchor = ref(top.c, top.r); sel = ref(bottom.c, dest.r);
        } else if (dest.c > from.c) {
          var a = parseRef(src[0]), b = parseRef(src[src.length - 1]);
          for (var cc = b.c + 1; cc <= dest.c; cc++) for (var rr = a.r; rr <= b.r; rr++) copyCell(ref(b.c, rr), ref(cc, rr));
          anchor = ref(a.c, a.r); sel = ref(dest.c, b.r);
        } else return;
        compute();
        ctx.emit("sheet.fill", { from: rangeName().split(":")[0], to: to });
        changed();
      }
      function copyCell(from, to) {
        var a = parseRef(from), b = parseRef(to), c = cells[from];
        if (!c) { delete cells[to]; return; }
        cells[to] = JSON.parse(JSON.stringify(c));
        cells[to].raw = shift(c.raw || "", b.c - a.c, b.r - a.r);
      }
      function copy() {
        var s = selection(), p = parseRef(s[0]);
        clip = s.map(function (r) { var q = parseRef(r); return { dc: q.c - p.c, dr: q.r - p.r, from: r, cell: cells[r] ? JSON.parse(JSON.stringify(cells[r])) : null }; });
        var rows = {};
        s.forEach(function (r) { var q = parseRef(r).r; (rows[q] = rows[q] || []).push(shown(r)); });
        ctx.state.officeClip = { from: "sheets", text: Object.keys(rows).map(function (q) { return rows[q].join("\t"); }).join("\n") };
        ctx.emit("sheet.copy", { range: rangeName(), text: ctx.state.officeClip.text });
        ctx.say(w("copied"));
      }
      function paste() {
        var other = ctx.state.officeClip;
        if (other && other.from !== "sheets") { remember(); put(sel, other.text); ctx.emit("sheet.paste", { to: sel }); changed(); return; }
        if (!clip) return;
        remember();
        var p = parseRef(sel);
        clip.forEach(function (x) {
          var c = p.c + x.dc, r = p.r + x.dr;
          if (c >= COLS.length || r >= ROWS) return;
          var to = ref(c, r), f = parseRef(x.from);
          if (!x.cell) { delete cells[to]; return; }
          cells[to] = JSON.parse(JSON.stringify(x.cell));
          cells[to].raw = shift(x.cell.raw || "", c - f.c, r - f.r);
        });
        ctx.emit("sheet.paste", { to: sel });
        changed();
      }

      // Sort the selected rows by the selection's first column (numbers before words, as spreadsheets do).
      function sort(dir) {
        var s = selection(), a = parseRef(s[0]), b = parseRef(s[s.length - 1]);
        if (b.r === a.r) { ctx.say(w("sort_how")); return; }
        remember();
        compute();
        var rows = [];
        for (var r = a.r; r <= b.r; r++) {
          var row = [];
          for (var c = a.c; c <= b.c; c++) row.push(cells[ref(c, r)] ? JSON.parse(JSON.stringify(cells[ref(c, r)])) : null);
          rows.push({ key: value(ref(a.c, r)), row: row, from: r });
        }
        rows.sort(function (x, y) {
          var p = x.key, q = y.key;
          if (isNum(p) && isNum(q)) return (p - q) * dir;
          if (isNum(p) !== isNum(q)) return isNum(p) ? -1 : 1;
          return String(p).localeCompare(String(q)) * dir;
        });
        rows.forEach(function (x, i) {
          for (var c = a.c; c <= b.c; c++) {
            var to = ref(c, a.r + i), cell = x.row[c - a.c];
            if (cell) { cells[to] = cell; cells[to].raw = shift(cell.raw || "", 0, a.r + i - x.from); } else delete cells[to];
          }
        });
        ctx.emit("sheet.sort", { range: rangeName(), dir: dir > 0 ? "up" : "down" });
        changed();
      }
      // AutoSum: in the selected cell, the SUM of the numbers just above it (or, if none, to its left).
      function autoSum() {
        compute();
        var p = parseRef(sel), r = p.r - 1, c;
        while (r >= 0 && isNum(value(ref(p.c, r)))) r--;
        if (r < p.r - 1) { setCell(sel, "=SUM(" + ref(p.c, r + 1) + ":" + ref(p.c, p.r - 1) + ")"); return; }
        c = p.c - 1;
        while (c >= 0 && isNum(value(ref(c, p.r)))) c--;
        if (c < p.c - 1) { setCell(sel, "=SUM(" + ref(c + 1, p.r) + ":" + ref(p.c - 1, p.r) + ")"); return; }
        ctx.say(w("autosum_none"));
      }

      // ---------------------------------------------------------------- files (as Faya Writer does)

      function pbtn(target, label, run, main) { return h("button", { type: "button", "class": "egd-w-pbtn" + (main ? " egd-main" : ""), "data-target": target, text: label, onclick: run }); }
      function openPanel(p) { panel = p; menu = null; drawPop(); drawPanel(); ctx.render(); var f = side.querySelector("input"); if (f) f.focus(); }
      function closePanel() { panel = null; saveAs = null; drawPanel(); ctx.render(); }
      function drawPanel() {
        side.innerHTML = ""; side.hidden = !panel;
        if (!panel) return;
        if (panel === "open") {
          side.appendChild(h("h3", { text: w("open_title") }));
          var docs = fs.list("Documents").filter(function (it) { var n = fs.get(it.path); return n && n.type === "doc" && (n.format === "ods" || n.format === "xlsx"); });
          if (!docs.length) side.appendChild(h("p", { text: w("no_sheets") }));
          docs.forEach(function (it) { side.appendChild(pbtn("s-open:" + it.path, it.name, function () { load(it.path); closePanel(); })); });
          side.appendChild(pbtn("s-open-close", t("devices.pc.cancel"), closePanel));
          return;
        }
        var name = h("input", { type: "text", "class": "egd-pc-input", "data-target": "s-save-name", value: saveAs.name, "aria-label": w("file_name"), autocomplete: "off", spellcheck: "false" });
        name.addEventListener("input", function () { saveAs.name = name.value; });
        name.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); finishSave(); } });
        side.appendChild(h("h3", { text: saveAs.format === "pdf" ? w("export_pdf") : w("save_as") }));
        side.appendChild(h("label", { "class": "egd-pc-field" }, [h("span", { text: w("file_name") }), name]));
        side.appendChild(h("p", { "class": "egd-w-where", text: t("devices.writer.saves_in") }));
        if (saveAs.format !== "pdf") {
          var types = h("div", { "class": "egd-w-types", role: "radiogroup", "aria-label": w("file_type") });
          ["ods", "xlsx"].forEach(function (f) {
            types.appendChild(h("button", { type: "button", role: "radio", "aria-checked": saveAs.format === f ? "true" : "false", "class": "egd-w-type" + (saveAs.format === f ? " egd-on" : ""),
              "data-target": "s-type:" + f, text: w("type_" + f), onclick: function () { saveAs.format = f; drawPanel(); ctx.render(); } }));
          });
          side.appendChild(h("span", { "class": "egd-w-label", text: w("file_type") }));
          side.appendChild(types);
        }
        if (saveAs.error) side.appendChild(h("p", { "class": "egd-pc-error", text: t(saveAs.error) }));
        side.appendChild(h("div", { "class": "egd-w-prow" }, [pbtn("s-save-cancel", t("devices.pc.cancel"), closePanel), pbtn("s-save-ok", saveAs.format === "pdf" ? t("devices.writer.export") : w("save"), finishSave, true)]));
      }
      function stem(p) { return fs.base(p).replace(/\.(ods|xlsx|pdf)$/i, ""); }
      function name() { return path ? fs.base(path) : w("untitled"); }
      function dirty() { return snapshot() !== saved; }
      function load(p) {
        var n = p ? fs.get(p) : null;
        if (n && n.type === "doc" && (n.format === "ods" || n.format === "xlsx")) { path = p; format = n.format; cells = JSON.parse(JSON.stringify(n.cells || {})); ctx.emit("sheet.open", { path: p }); }
        else { path = null; format = null; cells = JSON.parse(JSON.stringify(args && args.cells || {})); }
        Object.keys(cells).forEach(function (r) { if (typeof cells[r] !== "object") cells[r] = { raw: String(cells[r]) }; });
        saved = snapshot(); undo = []; redo = []; sel = "A1"; anchor = null;
        changed();
      }
      function newSheet() { path = null; format = null; cells = {}; saved = "{}"; undo = []; redo = []; sel = "A1"; anchor = null; ctx.emit("sheet.new"); changed(); }
      function save(as) {
        if (!as && path && format && fs.exists(path)) { write(fs.parent(path), fs.base(path), format, false); return; }
        startSave(format || "ods");
      }
      function startSave(f) { saveAs = { name: path ? stem(path) : "", format: f, error: null }; openPanel("save"); }
      function finishSave() {
        var n = String(saveAs.name || "").trim(), full = n + "." + saveAs.format;
        var bad = n ? fs.badName("Documents", full) : "devices.files.name_empty";
        var existing = fs.find("Documents", full);
        if (bad && !(bad === "devices.files.name_taken" && existing)) { saveAs.error = bad; drawPanel(); ctx.render(); return; }
        if (!fs.exists("Documents")) fs.makePath("Documents");
        var f = saveAs.format;
        panel = null; saveAs = null; drawPanel();
        write("Documents", full, f, true);
      }
      // What printing and a PDF get: the filled rows, as they show, a row to a line.
      function rowsText() {
        compute();
        var last = -1, lastC = 0, lines = [];
        Object.keys(cells).forEach(function (r) { var q = parseRef(r); if (raw(r) !== "") { last = Math.max(last, q.r); lastC = Math.max(lastC, q.c); } });
        for (var r = 0; r <= last; r++) {
          var row = [];
          for (var c = 0; c <= lastC; c++) row.push(shown(ref(c, r)));
          lines.push(row.join("   ").replace(/\s+$/, ""));
        }
        return lines.join("\n");
      }
      function printable() { return { name: path ? fs.base(path) : name(), pages: [rowsText()] }; }
      function write(folder, fname, f, as) {
        var item = f === "pdf" ? { type: "pdf", pages: [rowsText()] } : { type: "doc", format: f, cells: JSON.parse(snapshot()), text: "" };
        var p = fs.put(folder, fname, item);             // a PDF opens in the PDF reader
        if (f !== "pdf") { path = p; format = f; saved = snapshot(); }
        ctx.say(t(f === "pdf" ? "devices.writer.exported" : "devices.writer.saved", { name: fname }));
        ctx.emit("sheet.save", { path: p, format: f, name: fname, as: as });
        changed();
      }

      load(args && args.path);
      return {
        el: el,
        show: function (a) { if (a && a.path && a.path !== path) load(a.path); },
        title: function () { return (dirty() ? "• " : "") + name() + " – " + t("devices.app.sheets"); },
        printable: printable,
        redraw: function () { draw(); drawPanel(); },
        close: function () {
          if (!dirty()) return true;
          ctx.dialog({ text: t("devices.notes.unsaved", { name: name() }), buttons: [
            { label: t("devices.pc.cancel"), target: "dialog:cancel" },
            { label: t("devices.notes.dont_save"), target: "dialog:dont-save", run: function () { saved = snapshot(); ctx.closeMe(); } },
            { label: w("save"), target: "dialog:save", main: true, run: function () { save(false); } }] });
          return false;
        },
        state: function () {
          compute();
          var out = {};
          Object.keys(cells).forEach(function (r) {
            var v = value(r);
            out[r] = { raw: raw(r), value: v && v.error ? v.error : v, text: shown(r), bold: !!cells[r].bold, align: cells[r].align || null, fmt: cells[r].fmt || null };
          });
          var st = stats();
          return { path: path, name: name(), format: format, dirty: dirty(), selected: sel, range: rangeName(), menu: menu, panel: panel,
                   saving: saveAs ? { name: saveAs.name, format: saveAs.format } : null, editing: document.activeElement === bar ? bar.value : null,
                   stats: { sum: st.sum, average: st.average, count: st.count }, cells: out };
        }
      };
    }
  });
})();
