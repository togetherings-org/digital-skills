/*
  Edugame Devices: Sensors, an app that tries the phone's own parts, as phones' test menus and sensor apps do: light, motion,
  compass, near, location, and vibration. Nothing uses the real device's sensors: buttons stand for what you'd do with the
  phone (cover it, turn it, hold it to your ear). It's only there when a scenario puts "sensors" in `home`.
  Location shows that GPS works without the internet: with none, its map is empty, and the dot is still there.
  Events: part.open { part }, part.cover { on }, part.turn { side, follows }, part.compass { heading }, part.near { on },
  part.vibrate. state(): { part, covered, side, heading, near, map }. Targets: part:light, part:motion, part:compass, part:near,
  part:location, part:vibration, part-cover, part-turn, part-left, part-right, part-near, part-vibrate, app-back.
*/
(function () {
  "use strict";
  var D = window.EdugameDevices;
  var PARTS = [["light", "sun"], ["motion", "rotate"], ["compass", "compass"], ["near", "phone"], ["location", "place"], ["vibration", "vibrate"]];
  var NAMES = ["n", "ne", "e", "se", "s", "sw", "w", "nw"];

  D.registerApp({
    id: "sensors", name: "devices.app.sensors", icon: "sensors", color: "#00695c", hidden: true,
    open: function (ctx, args) {
      var h = ctx.h, t = ctx.t, part = args && args.part || null, covered = false, side = false, heading = 315, near = false, shaking = false;
      var el = h("div", { "class": "egd-app egd-sensors" });
      function w(k, v) { return t("devices.sensors." + k, v); }
      function change(fn, type, detail) { return function () { fn(); draw(); ctx.emit(type, detail()); ctx.render(); }; }
      function button(target, word, run, on) {
        return h("button", { type: "button", "class": "egd-button", "data-target": target, "aria-pressed": on === undefined ? null : on ? "true" : "false", text: w(word), onclick: run });
      }
      function buttons(list) { return h("div", { "class": "egd-sensor-buttons" }, list); }
      function said(text) { return h("p", { "class": "egd-sensor-said", role: "status", text: text }); }
      function picture(svg, more) { return h("div", { "class": "egd-sensor-pic" + (more || ""), "aria-hidden": "true", html: svg }); }
      function phone(inside, turn) { return '<svg viewBox="0 0 120 120"><g transform="rotate(' + turn + ' 60 60)"><rect x="33" y="10" width="54" height="100" rx="8" fill="#263238"/><rect x="37" y="18" width="46" height="82" rx="2" fill="#e3f2fd"/>' + inside + "</g></svg>"; }

      var PAGES = {
        light: function () {
          var n = covered ? 3 : 320;
          return [picture(phone('<rect x="37" y="18" width="46" height="82" rx="2" fill="#000000" opacity="' + (covered ? 0.6 : 0) + '"/>' + (covered ? '<path d="M22 4h76v22H22z" fill="#8d5a3b"/>' : '<circle cx="60" cy="14" r="2" fill="#ffd54f"/>'), 0)),
            said(w("light_now", { n: n }) + " " + w(covered ? "light_dark" : "light_bright")),
            buttons([button("part-cover", covered ? "uncover" : "cover", change(function () { covered = !covered; }, "part.cover", function () { return { on: covered }; }))])];
        },
        motion: function () {
          var follows = ctx.settings().autoRotate !== false, words = '<g transform="rotate(' + (side && follows ? -90 : 0) + ' 60 59)"><path d="M48 46h24M48 54h24M48 62h18" stroke="#0d47a1" stroke-width="3" stroke-linecap="round"/><circle cx="60" cy="76" r="6" fill="#0d47a1"/></g>';
          return [picture(phone(words, side ? 90 : 0)), said(w(!side ? "motion_up" : follows ? "motion_follows" : "motion_stays")),
            buttons([button("part-turn", side ? "turn_up" : "turn_side", change(function () { side = !side; }, "part.turn", function () { return { side: side, follows: follows }; }))])];
        },
        compass: function () {
          function turn(by) { return change(function () { heading = (heading + by + 360) % 360; }, "part.compass", function () { return { heading: heading }; }); }
          return [picture('<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" fill="#ffffff" stroke="#263238" stroke-width="4"/><path d="M60 2v12" stroke="#263238" stroke-width="5"/><g transform="rotate(' + -heading + ' 60 60)">' +
              [["n", 0], ["e", 90], ["s", 180], ["w", 270]].map(function (x) { return '<text x="60" y="26" transform="rotate(' + x[1] + ' 60 60)" text-anchor="middle" font-size="13" font-weight="700" fill="#263238">' + w("short_" + x[0]) + "</text>"; }).join("") +
              '<path d="M60 32l8 28H52z" fill="#c62828"/><path d="M60 88l8-28H52z" fill="#90a4ae"/></g></svg>'),
            said(w("facing", { way: w(NAMES[heading / 45]) })),
            buttons([button("part-left", "left", turn(-45)), button("part-right", "right", turn(45))])];
        },
        near: function () {
          return [picture(phone(near ? '<rect x="37" y="18" width="46" height="82" rx="2" fill="#000000"/>' : '<circle cx="60" cy="52" r="10" fill="#1b5e20"/><circle cx="60" cy="86" r="6" fill="#c62828"/>', near ? 20 : 0)), said(w(near ? "near_yes" : "near_no")),
            buttons([button("part-near", near ? "ear_away" : "ear", change(function () { near = !near; }, "part.near", function () { return { on: near }; }))])];
        },
        location: function () {
          var map = ctx.online().internet;
          return [picture('<svg viewBox="0 0 160 110"><rect width="160" height="110" fill="' + (map ? "#dcedc8" : "#eceff1") + '"/>' +
              (map ? '<path d="M0 78h160M52 0v110M0 30l160 18" stroke="#ffffff" stroke-width="8"/><path d="M110 110c0-30 20-30 50-50v50z" fill="#90caf9"/><rect x="64" y="52" width="24" height="16" fill="#bcaaa4"/><rect x="20" y="46" width="20" height="20" fill="#bcaaa4"/>'
                : '<path d="M0 37h160M0 74h160M53 0v110M106 0v110" stroke="#cfd8dc"/>') + '<circle cx="80" cy="60" r="14" fill="#1a56db" opacity=".25"/><circle cx="80" cy="60" r="6" fill="#1a56db" stroke="#ffffff" stroke-width="2"/></svg>', " egd-wide"),
            said(w("here") + " " + w(map ? "map_yes" : "map_no"))];
        },
        vibration: function () {
          return [picture(phone('<circle cx="60" cy="58" r="10" fill="#00695c"/>', 0), shaking ? " egd-shaking" : ""), said(w(shaking ? "buzz" : "vibration_about")),
            buttons([button("part-vibrate", "vibrate", change(function () { shaking = true; }, "part.vibrate", function () { return {}; }))])];
        }
      };

      function draw() {
        el.innerHTML = "";
        el.appendChild(h("div", { "class": "egd-bar" }, [
          part ? h("button", { "class": "egd-icon-btn", type: "button", "data-target": "app-back", "aria-label": t("devices.nav.back"), html: ctx.icon("arrow_back"), onclick: function () { back(); ctx.render(); } }) : null,
          h("h2", { text: part ? w(part) : t("devices.app.sensors"), tabindex: "-1", "data-focus": true, "data-target": "app-title" })]));
        if (part) { el.appendChild(h("div", { "class": "egd-sensor" }, PAGES[part]())); return; }
        var list = h("div", { "class": "egd-list", role: "list" });
        PARTS.forEach(function (p) {
          list.appendChild(h("div", { role: "listitem" }, [h("button", { "class": "egd-row", type: "button", "data-target": "part:" + p[0], onclick: function () { part = p[0]; shaking = false; draw(); ctx.emit("part.open", { part: part }); ctx.render(); } }, [
            h("span", { "class": "egd-row-icon", html: ctx.icon(p[1]) }),
            h("span", { "class": "egd-row-text" }, [h("strong", { text: w(p[0]) }), h("span", { text: w(p[0] + "_for") })]),
            h("span", { "class": "egd-row-go", html: ctx.icon("chevron") })])]));
        });
        el.appendChild(list);
      }
      function back() { if (!part) return false; part = null; draw(); return true; }
      draw();
      return { el: el, back: back, redraw: draw, show: function (a) { part = a && a.part || part; draw(); },
        state: function () { return { part: part, covered: covered, side: side, heading: heading, near: near, map: ctx.online().internet }; } };
    }
  });
})();
