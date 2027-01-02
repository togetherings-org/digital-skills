/*
  Edugame Devices: a calculator, on both devices (after everyday.js). Two kinds, as on real devices:
  - basic: works from left to right, as it's pressed (2 + 3 × 4 = 20).
  - scientific: takes the whole line, × and ÷ first, with brackets, squares, and roots (2 + 3 × 4 = 14).
  Both take a % after + or − as a part of the number before it (250 − 20 % = 200).

  scenario.calculator = { mode: "basic" | "scientific", pressed: "48+256" (keys pressed already) }.
  Keys: 0-9 . + - * / % = C (clear all) < (delete one), and in scientific ( ) s (square) r (square root). Real keyboards work too.
  Events: calc.key {key}, calc.result {keys, value, mode}, calc.mode {mode}.
  Targets: calc:<key>, calc-mode:<basic|scientific>. state(): { mode, pressed: the keys since it was cleared, shown, value, done }.
*/
(function () {
  "use strict";
  var D = window.EdugameDevices, LOOK = { "*": "×", "/": "÷", "-": "−", s: "²", r: "√", "%": " %" };
  function tidy(v) { return Math.abs(v) < 1e-12 ? 0 : +v.toPrecision(10); }
  function two(a, op, b) { return op === "+" ? a + b : op === "-" ? a - b : op === "*" ? a * b : b === 0 ? NaN : a / b; }

  // The basic kind: what it shows after these keys.
  D.sumBasic = function (keys) {
    var acc = null, op = null, cur = "", last = 0;
    keys.split("").forEach(function (k) {
      if (/[\d.]/.test(k)) { if (k !== "." || cur.indexOf(".") < 0) cur += k; last = parseFloat(cur) || 0; return; }
      if (k === "%") { var v = (cur === "" ? last : parseFloat(cur) || 0) / 100; last = op === "+" || op === "-" ? acc * v : v; cur = String(last); return; }
      if (cur !== "" || acc === null) { acc = op && acc !== null ? two(acc, op, last) : last; last = acc; }
      cur = ""; op = k === "=" ? null : k;
    });
    return tidy(last);
  };
  // The scientific kind: the whole line, or NaN when it can't be worked out.
  D.sumScientific = function (line) {
    var at = 0;
    function peek() { return line.charAt(at); }
    function sum() {
      var v = term(), x, op;
      while (/[+-]/.test(peek()) && peek()) { op = line.charAt(at++); x = term(); v = { v: two(v.v, op, x.pct ? v.v * x.v : x.v) }; }
      return v;
    }
    function term() {
      var v = part(), op;
      while (peek() && /[*\/(r]/.test(peek())) { op = /[(r]/.test(peek()) ? "*" : line.charAt(at++); v = { v: two(v.v, op, part().v) }; }
      return v;
    }
    function part() {
      if (peek() === "-") { at++; return { v: -part().v }; }
      if (peek() === "r") { at++; return { v: Math.sqrt(part().v) }; }
      var v, m, pct = false;
      if (peek() === "(") { at++; v = sum().v; if (peek() === ")") at++; }
      else { m = /^(\d+\.?\d*|\.\d+)/.exec(line.slice(at)); if (!m) { at = line.length + 1; return { v: NaN }; } at += m[0].length; v = parseFloat(m[0]); }
      while (peek() === "s" || peek() === "%") { if (line.charAt(at++) === "s") v = v * v; else { v = v / 100; pct = true; } }
      return { v: v, pct: pct };
    }
    var r = sum();
    return at === line.length ? tidy(r.v) : NaN;
  };

  D.everyday({ id: "calculator", icon: "calculator", color: "#3949ab", width: 330, height: 440, make: function (ui, ctx) {
    var h = ctx.h, t = ctx.t, s = ctx.scenario.calculator || {}, mode = s.mode || "basic", pressed = s.pressed || "", done = false, value = null, typed = false;
    function show(x) { return String(x).replace(/\./g, t("devices.calc.point")); }
    function line() { return pressed.split("").map(function (k) { return /[+\-*\/]/.test(k) ? " " + (LOOK[k] || k) + " " : k === "." ? t("devices.calc.point") : LOOK[k] || k; }).join("") + (done ? " =" : ""); }
    function shown() {
      if (done) return isFinite(value) ? show(value).replace("-", "−") : t("devices.calc.error");
      if (mode === "scientific") return pressed ? "" : "0";
      var m = /[\d.]+$/.exec(pressed);
      return m ? show(m[0]) : pressed ? show(D.sumBasic(pressed)).replace("-", "−") : "0";
    }
    function press(k) {
      if (k === "C") { pressed = ""; done = false; value = null; }
      else if (k === "<") { if (done) { done = false; value = null; } else pressed = pressed.slice(0, -1); }
      else if (k === "=") {
        if (!pressed || done) return;
        value = mode === "basic" ? D.sumBasic(pressed + "=") : D.sumScientific(pressed); done = true;
      } else {
        if (done) { pressed = /[+\-*\/%s]/.test(k) && isFinite(value) ? String(value) : ""; done = false; value = null; }   // carry on with the answer
        if (mode === "basic" && !pressed && /[+*\/%]/.test(k)) pressed = "0";
        if (/[+*\/-]/.test(k) && /[+*\/-]$/.test(pressed)) pressed = pressed.slice(0, -1);
        if (pressed.length < 40) pressed += k;
      }
      ui.redraw();
      if (done) ctx.say(shown());
      if (k === "=") ctx.emit("calc.result", { keys: pressed, value: value, mode: mode }); else ctx.emit("calc.key", { key: k });
    }
    function key(k, cls) { return h("button", { type: "button", "class": "egd-calc-key" + (cls ? " egd-calc-" + cls : ""), "data-target": "calc:" + k, "aria-label": /[\d]/.test(k) ? null : t("devices.calc.k_" + ({ "+": "plus", "-": "minus", "*": "times", "/": "divided", "%": "percent", "=": "equals", ".": "point", "(": "open", ")": "close", "<": "delete", C: "clear", s: "square", r: "root" })[k]), text: k === "<" ? "⌫" : k === "C" ? "AC" : k === "." ? t("devices.calc.point") : k === "s" ? "x²" : (LOOK[k] || k).trim(), onclick: function () { press(k); } }); }
    ui.el.addEventListener("keydown", function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "Tab") { typed = false; return; }
      var k = { Enter: "=", Backspace: "<", Delete: "C", ",": ".", x: "*", "×": "*", "÷": "/" }[e.key] || e.key;
      if (k.length !== 1 || (mode === "basic" ? "0123456789.+-*/%=C<" : "0123456789.+-*/%=C<()").indexOf(k) < 0) return;
      if (e.key === "Enter" && !typed && document.activeElement && document.activeElement.nodeName === "BUTTON") return;     // Enter on a button reached with Tab presses it
      e.preventDefault(); typed = true; press(k);
    });
    return {
      draw: function () {
        ui.add([h("h2", { "class": "egd-ev-hidden", tabindex: "-1", "data-focus": true, text: t("devices.app.calculator") }),
          ui.choose("calc-mode", t("devices.calc.kind"), [["basic", t("devices.calc.basic")], ["scientific", t("devices.calc.scientific")]], mode, function (m) { if (m === mode) return; mode = m; pressed = ""; done = false; value = null; ui.redraw(); ctx.emit("calc.mode", { mode: m }); }),
          h("div", { "class": "egd-calc-screen" }, [h("div", { "class": "egd-calc-line", text: line() || "\u00a0" }), h("output", { "class": "egd-calc-shown", text: shown() || "\u00a0" })]),
          h("div", { "class": "egd-calc-keys" + (mode === "scientific" ? " egd-calc-more" : "") }, (mode === "scientific" ? ["(", ")", "s", "r"] : []).map(function (k) { return key(k, "op"); }).concat(
            [key("C", "op"), key("<", "op"), key("%", "op"), key("/", "op"), key("7"), key("8"), key("9"), key("*", "op"), key("4"), key("5"), key("6"), key("-", "op"), key("1"), key("2"), key("3"), key("+", "op"), key("0", "wide"), key("."), key("=", "equals")]))]);
      },
      state: function () { return { mode: mode, pressed: pressed, shown: shown(), value: value, done: done }; }
    };
  } });
})();
