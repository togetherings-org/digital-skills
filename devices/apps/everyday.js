/*
  Edugame Devices: what the everyday apps share (calculator.js, calendar.js, clock.js, weather.js, maps.js, translate.js;
  load them after this file and after both devices' apps). Each is one app on the phone and on the computer, with the same
  scenario, events, targets, and state. Their looks are in devices/everyday.css, on top of devices/site.css.

  EdugameDevices.everyday({ id, icon, color, width, height, needs, always, make(ui, ctx) }) registers one. It's on a device when its
  scenario has `needs` (the id, unless given); always: true keeps it on every phone (the clock). make returns { draw(), state(),
  close(), back() }; draw fills ui.el again. ui has the buttons and boxes below, and ui.redraw(newPage): the focus stays on the
  same button, or goes to the heading on a new page.
*/
(function () {
  "use strict";
  var D = window.EdugameDevices;
  D.plain = function (x) { x = String(x || "").toLowerCase().trim(); return x.normalize ? x.normalize("NFD").replace(/[\u0300-\u036f]/g, "") : x; };
  D.everyday = function (def) {
    function open(ctx) {
      var h = ctx.h, t = ctx.t, it, el = h("div", { "class": "egd-vault egd-ev egd-ev-" + def.id });
      var ui = {
        el: el,
        redraw: function (page) {
          var was = document.activeElement, inside = el.contains(was), at = inside && was.getAttribute("data-target"), caret = at && was.selectionStart, top = el.scrollTop;
          el.innerHTML = ""; it.draw();
          el.scrollTop = page ? 0 : top;
          if (ctx.render) ctx.render();
          var f = inside && ((!page && at && el.querySelector('[data-target="' + at.replace(/"/g, '\\"') + '"]')) || el.querySelector("[data-focus]"));
          if (f) { f.focus({ preventScroll: !page }); if (typeof caret === "number" && f.setSelectionRange) f.setSelectionRange(caret, caret); }
        },
        add: function (kids) { [].concat(kids).forEach(function (k) { if (k) el.appendChild(k); }); },
        icon: function (name) { return h("span", { "class": "egd-ev-icon", "aria-hidden": "true", html: ctx.icon(name) }); },
        title: function (text) { return h("h2", { tabindex: "-1", "data-focus": true, text: text }); },
        text: function (words, cls) { return h("p", { "class": cls || null, text: words }); },
        // o: { main, icon, pressed, label }
        btn: function (target, words, run, o) {
          o = o || {};
          return h("button", { type: "button", "class": "egd-ev-btn" + (o.main ? " egd-ev-main" : ""), "data-target": target, "aria-label": o.label || null, "aria-pressed": o.pressed === undefined ? null : String(!!o.pressed), onclick: run }, [o.icon ? ui.icon(o.icon) : null, words ? h("span", { text: words }) : null]);
        },
        row: function (kids, label) { return h("div", { "class": "egd-ev-row", role: label ? "group" : null, "aria-label": label || null }, kids); },
        // One of several: list is [[id, words]].
        choose: function (prefix, label, list, now, run) {
          return h("div", { "class": "egd-ev-choose", role: "group", "aria-label": label }, [h("strong", { "aria-hidden": "true", text: label }), h("div", { "class": "egd-ev-row" }, list.map(function (x) {
            return h("button", { type: "button", "class": "egd-ev-chip", "data-target": prefix + ":" + x[0], "aria-pressed": String(x[0] === now), text: x[1], onclick: function () { run(x[0]); } });
          }))]);
        },
        box: function (target, label, value, change, enter, o) {
          var i = h((o && o.rows) ? "textarea" : "input", { type: (o && o.rows) ? null : "text", rows: (o && o.rows) || null, "data-target": target, autocomplete: "off", spellcheck: "false", placeholder: (o && o.hint) || null });
          i.value = value;
          i.addEventListener("input", function () { change(i.value); ctx.emit("form.change", { name: target }); });
          i.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey && enter) { e.preventDefault(); enter(); } });
          return h("label", { "class": "egd-vault-field egd-ev-field" }, [h("span", { text: label }), i]);
        },
        tabs: function (list, now, run) {
          return h("div", { "class": "egd-ev-tabs", role: "group", "aria-label": t("devices.app." + def.id) }, list.map(function (x) {
            return h("button", { type: "button", "data-target": def.id + "-tab:" + x[0], "aria-current": x[0] === now ? "page" : null, onclick: function () { run(x[0]); } }, [ui.icon(x[2]), h("span", { text: x[1] })]);
          }));
        },
        error: function (words) { return words ? h("p", { "class": "egd-made-error", role: "alert" }, [h("span", { html: ctx.icon("warning") }), h("span", { text: words })]) : null; },
        note: function (icon, words) { return h("p", { "class": "egd-ev-note" }, [ui.icon(icon), h("span", { text: words })]); }
      };
      it = def.make(ui, ctx);
      it.draw();
      return { el: el, redraw: function () { ui.redraw(); }, title: function () { return t("devices.app." + def.id); }, close: it.close, back: it.back || function () { return false; }, state: it.state };
    }
    var needs = def.needs || def.id, name = "devices.app." + def.id;
    D.registerApp({ id: def.id, name: name, icon: def.icon, color: def.color, extra: !def.always, needs: needs, open: function (ctx) {
      var a = open(ctx); a.el = ctx.h("div", { "class": "egd-app egd-simple" }, [a.el]); return a; } });
    D.registerDesktopApp({ id: def.id, name: name, icon: def.icon, color: def.color, extra: true, needs: needs, width: def.width || 440, height: def.height || 460, open: open });
  };
  // "5:30", "05:30", "5h30", "5.30", or "5" as [hours, minutes], or null.
  D.timeOf = function (x) {
    var m = /^\s*(\d{1,2})(?:\s*[:h.]\s*(\d{2})?)?\s*$/i.exec(x || "");
    return m && +m[1] < 24 && +(m[2] || 0) < 60 ? [+m[1], +(m[2] || 0)] : null;
  };
  D.timeWords = function (a) { return (a[0] < 10 ? "0" : "") + a[0] + ":" + (a[1] < 10 ? "0" : "") + a[1]; };
})();
