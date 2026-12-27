/*
  Edugame Devices: programs to install on the pretend computer.
    scenario.installed = ["draw", "coupons"]            // on the computer already; Settings > Apps uninstalls them
    scenario.store = { programs: ["draw", "video"] }    // Faya Store, in the app menu
  An installer file in Files: { type: "setup", program: "video", maker: "Faya Apps" (left out: unknown), extras: ["coupons"] }.
  Opening it asks for permission (the admin prompt), then the installer's window goes a step at a time: Quick
  (which adds the extras, in small print) or Custom (with a tick for each).
  pc.open("installer", { program | name, maker, extras }) asks out of nowhere.
  Targets: store-item:<id>, store-install:<id>, store-open:<id>, admin:yes, admin:no, setup-next, setup-back, setup-quick,
  setup-custom, setup-extra:<id>, setup-finish, uninstall:<id>, settings:apps.
  Events: program.install {id, from, extras}, program.uninstall {id}, admin.ask / admin.yes / admin.no {name, known},
  setup.step {step}, setup.kind {kind}, setup.extra {id, on}.
*/
(function () {
  "use strict";
  var D = window.EdugameDevices;
  var h = D.h;

  // The programs: our own made-up ones, and two unwanted extras.
  var PROGRAMS = D.pcPrograms = {
    draw: { icon: "brush", color: "#7b3fa0", mb: 48 },
    video: { icon: "video", color: "#a03a3a", mb: 85 },
    tables: { icon: "calc_sheet", color: "#1e7a46", mb: 140 },
    coupons: { icon: "coupon", color: "#8a5a00", mb: 12, extra: true },
    boost: { icon: "rocket", color: "#b0306a", mb: 20, extra: true }
  };
  Object.keys(PROGRAMS).forEach(function (id) {
    var p = PROGRAMS[id];
    D.registerDesktopApp({ id: id, name: "devices.app." + id, icon: p.icon, color: p.color, width: 400, height: 260, installable: true,
      open: function (ctx) {
        return { el: h("div", { "class": "egd-simple-body" }, [h("span", { "class": "egd-simple-icon", style: "color:" + p.color, html: ctx.icon(p.icon) }),
          h("p", { text: ctx.t("devices.prog." + id) })]), state: function () { return {}; } };
      } });
  });

  D.registerDesktopApp({
    id: "store", name: "devices.app.store", icon: "store", color: "#1b6e8c", width: 520, height: 380, needs: "store",
    open: function (ctx) {
      var t = ctx.t, el = h("div", { "class": "egd-pc-store" });
      function draw() {
        el.innerHTML = "";
        el.appendChild(h("p", { "class": "egd-pc-store-about", text: t("devices.store.about") }));
        ((ctx.data && ctx.data.programs) || []).forEach(function (id) {
          var p = PROGRAMS[id], has = ctx.programs.has(id);
          if (!p) return;
          el.appendChild(h("div", { "class": "egd-pc-store-item", "data-target": "store-item:" + id }, [
            h("span", { "class": "egd-pc-menu-icon", style: "background:" + p.color, html: ctx.icon(p.icon) }),
            h("div", { "class": "egd-pc-store-words" }, [h("strong", { text: t("devices.app." + id) }), h("span", { text: t("devices.prog." + id) }),
              h("small", { text: t("devices.store.maker") + " · " + D.size(p.mb, t) })]),
            h("button", { type: "button", "class": "egd-tool egd-tool-text" + (has ? "" : " egd-pc-get"), "data-target": (has ? "store-open:" : "store-install:") + id,
              "aria-label": t(has ? "devices.pc.open" : "devices.store.install") + ": " + t("devices.app." + id), text: t(has ? "devices.pc.open" : "devices.store.install"),
              onclick: function () { if (has) ctx.open(id, null, "store"); else { ctx.programs.install(id, "store"); ctx.toast({ name: "installed", text: t("devices.setup.done", { name: t("devices.app." + id) }) }); } } })]));
        });
      }
      draw();
      return { el: el, redraw: draw, state: function () { return {}; } };
    }
  });

  D.registerDesktopApp({
    id: "installer", name: "devices.app.installer", icon: "setup", color: "#4a5568", width: 440, height: 330, menu: false,
    open: function (ctx, args) {
      var t = ctx.t, el = h("div", { "class": "egd-setup" }), x = null, step = 0, custom = false, extras = {};
      function name() { return x.program ? t("devices.app." + x.program) : x.name; }
      function load(a) {
        x = a || {}; step = 0; custom = false; extras = {};
        (x.extras || []).forEach(function (id) { extras[id] = true; });
        draw();
      }
      function to(n) { step = n; draw(); ctx.render(); ctx.emit("setup.step", { step: step }); }
      function draw() {
        el.innerHTML = "";
        var words = h("div", { "class": "egd-setup-words" }), buttons = h("div", { "class": "egd-pc-dialog-buttons" });
        function button(target, word, fn, main) { buttons.appendChild(h("button", { type: "button", "class": main ? "egd-main" : "", "data-target": target, text: t(word), onclick: fn })); }
        if (step === 0) {
          words.appendChild(h("h3", { text: t("devices.setup.welcome", { name: name() }) }));
          words.appendChild(h("p", { text: t("devices.setup.welcome_about") }));
          button("setup-next", "devices.setup.next", function () { to(1); }, true);
        } else if (step === 1) {
          words.appendChild(h("h3", { text: t("devices.setup.how") }));
          var group = h("div", { role: "radiogroup", "aria-label": t("devices.setup.how") });
          [["quick", false], ["custom", true]].forEach(function (k) {
            var on = custom === k[1];
            group.appendChild(h("button", { type: "button", role: "radio", "aria-checked": on ? "true" : "false", "class": "egd-print-radio" + (on ? " egd-on" : ""), "data-target": "setup-" + k[0],
              onclick: function () { custom = k[1]; draw(); ctx.emit("setup.kind", { kind: k[0] }); } }, [h("span", { text: t("devices.setup." + k[0]) })]));
          });
          words.appendChild(group);
          var ids = Object.keys(extras);
          if (ids.length && !custom) words.appendChild(h("p", { "class": "egd-setup-small", text: t("devices.setup.also", { names: ids.map(function (id) { return t("devices.app." + id); }).join(", ") }) }));
          if (custom) {
            words.appendChild(h("label", { "class": "egd-setup-tick" }, [h("input", { type: "checkbox", checked: true, disabled: true }), h("span", { text: name() })]));
            ids.forEach(function (id) {
              var box = h("input", { type: "checkbox", checked: extras[id], "data-target": "setup-extra:" + id });
              box.addEventListener("change", function () { extras[id] = box.checked; ctx.emit("setup.extra", { id: id, on: box.checked }); });
              words.appendChild(h("label", { "class": "egd-setup-tick" }, [box, h("span", { text: t("devices.app." + id) + " – " + t("devices.prog." + id) })]));
            });
          }
          button("setup-back", "devices.setup.back", function () { to(0); });
          button("setup-install", "devices.store.install", function () {
            step = 2; draw(); ctx.render();
            ctx.programs.install(x.program, "installer", ids.filter(function (id) { return extras[id]; }));
          }, true);
        } else {
          words.appendChild(h("h3", { text: t("devices.setup.done", { name: name() }) }));
          words.appendChild(h("p", { text: t("devices.setup.done_about") }));
          button("setup-finish", "devices.setup.finish", function () { ctx.closeMe(); }, true);
        }
        el.appendChild(words);
        el.appendChild(buttons);
      }
      load(args);
      return { el: el, show: load, title: function () { return t("devices.setup.title", { name: name() }); },
        state: function () { return { program: x.program || null, step: step, custom: custom, extras: Object.keys(extras).filter(function (k) { return extras[k]; }) }; } };
    }
  });
})();
