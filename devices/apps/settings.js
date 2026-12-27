/*
  Edugame Devices: Settings, and the apps that are only there to be found and opened.
  Settings pages: Network and internet (Wi-Fi, mobile data, airplane mode), Display (dark theme), About phone (the
  device's name, its Android version, and the maker's look: scenario.deviceName, android, makerLook).
  Events: settings.page {page}, setting.change {key, value} (from the phone).
*/
(function () {
  "use strict";
  var D = window.EdugameDevices;

  var PAGES = {
    network: { word: "devices.settings.network", icon: "wifi", toggles: [["wifi", "devices.tile.wifi"], ["data", "devices.tile.data"], ["airplane", "devices.tile.airplane"]] },
    sound: { word: "devices.settings.sound", icon: "volume", rows: [
      ["choice", "mode", "devices.settings.mode", ["sound", "vibrate", "silent"]],
      ["slider", "ring", "devices.settings.ring", 0, 10], ["slider", "media", "devices.settings.media", 0, 10], ["slider", "alarm", "devices.settings.alarm", 0, 10],
      ["toggle", "dnd", "devices.settings.dnd"]] },
    display: { word: "devices.settings.display", icon: "sun", toggles: [["dark", "devices.tile.dark"]], rows: [
      ["slider", "brightness", "devices.settings.brightness", 0, 100],
      ["choice", "font", "devices.settings.font", ["small", "default", "large", "largest"]],
      ["choice", "timeout", "devices.settings.timeout", ["15s", "30s", "1m", "2m", "5m", "10m"]]] },
    battery: { word: "devices.settings.battery", icon: "battery", rows: [["battery"], ["toggle", "batterySaver", "devices.settings.batterySaver"]] },
    accessibility: { word: "devices.settings.accessibility", icon: "accessibility", rows: [
      ["toggle", "talkback", "devices.settings.talkback"], ["toggle", "magnify", "devices.settings.magnify"],
      ["toggle", "captions", "devices.settings.captions"], ["choice", "font", "devices.settings.font", ["small", "default", "large", "largest"]],
      ["toggle", "dark", "devices.tile.dark"]] },
    storage: { word: "devices.settings.storage", icon: "phone_storage" },
    data: { word: "devices.settings.data_usage", icon: "data", when: function (ctx) { return !!ctx.scenario.dataUsage; } },
    emergency: { word: "devices.settings.emergency", icon: "emergency" },
    defaults: { word: "devices.settings.defaults", icon: "apps", when: function (ctx) { return !!ctx.scenario.openWith; } },
    update: { word: "devices.settings.update", icon: "download", when: function (ctx) { return !!ctx.scenario.updates; } },
    about: { word: "devices.settings.about", icon: "phone" }
  };

  D.registerApp({
    id: "settings", name: "devices.app.settings", icon: "settings", color: "#4a5568",
    open: function (ctx, args) {
      var h = ctx.h, t = ctx.t, page = null, picking = false;
      var el = h("div", { "class": "egd-app egd-settings" });

      function bar(title, withBack) {
        return h("div", { "class": "egd-bar" }, [
          withBack ? h("button", { "class": "egd-icon-btn", type: "button", "data-target": "app-back", "aria-label": t("devices.nav.back"),
            html: ctx.icon("arrow_back"), onclick: function () { back(); ctx.render(); } }) : null,
          h("h2", { text: title, tabindex: "-1", "data-focus": true, "data-target": "app-title" })
        ]);
      }

      function draw() {
        el.innerHTML = "";
        var s = ctx.settings();
        if (!page) {
          el.appendChild(bar(t("devices.app.settings"), false));
          var list = h("div", { "class": "egd-list", role: "list" });
          Object.keys(PAGES).forEach(function (id) {
            if (PAGES[id].when && !PAGES[id].when(ctx)) return;
            list.appendChild(h("div", { role: "listitem" }, [h("button", { "class": "egd-row", type: "button", "data-target": "settings:" + id,
              onclick: function () { show({ page: id }); ctx.render(); } }, [
              h("span", { "class": "egd-row-icon", html: ctx.icon(PAGES[id].icon) }),
              h("span", { "class": "egd-row-text" }, [h("strong", { text: t(PAGES[id].word) }), h("span", { text: t(PAGES[id].word + "_about") })]),
              h("span", { "class": "egd-row-go", html: ctx.icon("chevron") })
            ])]));
          });
          el.appendChild(list);
          return;
        }
        var p = PAGES[page];
        el.appendChild(bar(t(p.word), true));
        var rows = h("div", { "class": "egd-list" });
        var net = ctx.network ? ctx.network() : null, nets = net && net.networks;
        var toggles = (p.toggles || []).concat(page === "network" && nets ? [["hotspot", "devices.settings.hotspot"]] : []);
        var joined = net && nets ? nets.filter(function (n) { return n.name === net.wifi; })[0] : null;
        toggles.forEach(function (tg) {
          var key = tg[0], on = !!s[key];
          var sub = key === "wifi" && on && nets && !joined ? t("devices.settings.wifi_choose") :
                    key === "wifi" && on && joined && !joined.internet ? t("devices.settings.wifi_no_internet") :
                    key === "wifi" && on ? t("devices.settings.connected", { name: joined ? joined.name : ctx.scenario.wifiName }) :
                    key === "hotspot" && on ? t("devices.settings.hotspot_on", { name: ctx.scenario.hotspotName || ctx.scenario.deviceName || "Faya A1" }) :
                    key === "hotspot" ? t("devices.settings.hotspot_about") :
                    key === "data" && on ? ctx.scenario.network : t(on ? "devices.phone.on" : "devices.phone.off");
          rows.appendChild(h("button", { "class": "egd-row egd-toggle-row", type: "button", role: "switch", "aria-checked": on ? "true" : "false",
            "data-target": "toggle:" + key, onclick: function () { ctx.set(key, !ctx.settings()[key]); } }, [
            h("span", { "class": "egd-row-text" }, [h("strong", { text: t(tg[1]) }), h("span", { text: sub })]),
            h("span", { "class": "egd-switch" + (on ? " egd-on" : ""), "aria-hidden": "true" })
          ]));
        });
        (p.rows || []).forEach(function (r) { rows.appendChild(row(r, s)); });
        if (page === "network" && nets && s.wifi && !s.airplane) wifiList(rows, nets, net.wifi);
        if (page === "storage" && ctx.storage) storagePage(rows);
        if (page === "data" && ctx.scenario.dataUsage) dataPage(rows, s);
        if (page === "emergency") emergencyPage(rows);
        if (page === "defaults") defaultsPage(rows);
        if (page === "update") D.updates.page(ctx, { redraw: draw, network: updateNetwork }).forEach(function (x) { rows.appendChild(x); });
        if (page === "about") {
          // Like most phones: Android underneath, with the phone maker's own look on top (Faya UI here).
          [["devices.settings.device_name", ctx.scenario.deviceName || "Faya A1"], ["devices.settings.android", updated() || ctx.scenario.android || "14"],
           ["devices.settings.maker_look", ctx.scenario.makerLook || "Faya UI 2"],
           ["devices.settings.network_name", ctx.scenario.network]].concat(simRows()).forEach(function (r) {
            rows.appendChild(h("div", { "class": "egd-row egd-info" }, [h("span", { "class": "egd-row-text" }, [h("strong", { text: t(r[0]) }), h("span", { text: r[1] })])]));
          });
        }
        el.appendChild(rows);
      }

      // System update (scenario.updates, apps/software.js): the version once it's installed, and what a download would use.
      function updated() { var u = ctx.scenario.updates; return u && u.system && u.system.state === "installed" ? u.system.version.replace(/^Android /, "") : null; }
      function updateNetwork() {
        var s = ctx.settings(), c = ctx.network().connection;
        if (c ? c.wifi && c.wifi.internet : s.wifi) return "wifi";
        return (c ? c.internet : s.data) ? "data" : null;
      }
      // Default apps (scenario.openWith): for each kind of file, the app that opens it, or ask every time.
      function defaultsPage(rows) {
        var map = ctx.scenario.openWith;
        rows.appendChild(h("p", { "class": "egd-list-about", text: t("devices.settings.defaults_note") }));
        Object.keys(map).forEach(function (ext) {
          if (!(map[ext].apps || []).length) return;
          var group = h("div", { "class": "egd-row egd-choice-row", role: "radiogroup", "aria-label": "." + ext }, [h("strong", { text: "." + ext })]);
          var opts = h("div", { "class": "egd-choices" });
          map[ext].apps.concat([null]).forEach(function (a) {
            var on = (map[ext].use || null) === a;
            opts.appendChild(h("button", { type: "button", role: "radio", "aria-checked": on ? "true" : "false", "class": "egd-choice" + (on ? " egd-on" : ""),
              "data-target": "default:" + ext + ":" + (a || "ask"), text: a ? t(D.apps[a].name) : t("devices.settings.ask_every_time"),
              onclick: function () { map[ext].use = a; draw(); ctx.render(); ctx.emit("default.set", { ext: ext, "with": a }); } }));
          });
          group.appendChild(opts);
          rows.appendChild(group);
        });
      }

      // About phone: each SIM's phone number, as the SIM knows it (often "Unknown": then the carrier's code tells you).
      function simRows() {
        var sims = (ctx.scenario.phone || {}).sims || [];
        return sims.map(function (x, i) {
          return [sims.length > 1 ? t("devices.settings.phone_number_n", { n: i + 1 }) : t("devices.settings.phone_number"), x.known === false || !x.number ? t("devices.settings.unknown") : x.number];
        });
      }

      // Safety and emergency: emergency contacts, which the locked phone's Emergency call shows (Emergency information).
      function emergencyPage(rows) {
        var ph = ctx.scenario.phone = ctx.scenario.phone || {};
        ph.contacts = ph.contacts || []; ph.emergencyContacts = ph.emergencyContacts || [];
        function byId(id) { return ph.contacts.filter(function (c) { return c.id === id; })[0]; }
        rows.appendChild(h("p", { "class": "egd-list-about", text: t("devices.settings.emergency_contacts_about") }));
        if (picking) {
          rows.appendChild(h("h3", { "class": "egd-list-head", text: t("devices.settings.emergency_pick") }));
          ph.contacts.filter(function (c) { return ph.emergencyContacts.indexOf(c.id) < 0; }).forEach(function (c) {
            rows.appendChild(h("button", { "class": "egd-row", type: "button", "data-target": "emergency-pick:" + c.id, onclick: function () {
              ph.emergencyContacts.push(c.id); picking = false; ctx.emit("emergency.contact", { id: c.id, name: c.name }); ctx.say(t("devices.settings.emergency_added", { name: c.name })); draw(); ctx.render();
            } }, [h("span", { "class": "egd-avatar", "aria-hidden": "true", text: c.name.charAt(0).toUpperCase() }),
              h("span", { "class": "egd-row-text" }, [h("strong", { text: c.name }), h("span", { text: c.number })])]));
          });
          return;
        }
        rows.appendChild(h("h3", { "class": "egd-list-head", text: t("devices.settings.emergency_contacts") }));
        var ids = ph.emergencyContacts.filter(byId);
        if (!ids.length) rows.appendChild(h("p", { "class": "egd-empty", text: t("devices.settings.emergency_none") }));
        ids.forEach(function (id) {
          var c = byId(id);
          rows.appendChild(h("div", { "class": "egd-row egd-info" }, [h("span", { "class": "egd-avatar", "aria-hidden": "true", text: c.name.charAt(0).toUpperCase() }),
            h("span", { "class": "egd-row-text" }, [h("strong", { text: c.name }), h("span", { text: c.number })])]));
        });
        rows.appendChild(h("button", { "class": "egd-row", type: "button", "data-target": "emergency-add", onclick: function () { picking = true; draw(); ctx.render(); } },
          [h("span", { "class": "egd-row-icon", html: ctx.icon("person_add") }), h("span", { "class": "egd-row-text" }, [h("strong", { text: t("devices.settings.emergency_add") })])]));
      }

      // How full each storage is, by kind of file (as phones show it), and the SD card's Eject button.
      function storagePage(rows) {
        var S = ctx.storage;
        ["internal", "sd"].forEach(function (r) {
          if (!S.has(r)) return;
          var u = S.usage(r);
          var box = h("div", { "class": "egd-row egd-info egd-store-page", "data-target": "storage:" + r }, [
            h("span", { "class": "egd-row-text" }, [
              h("strong", { text: t(r === "sd" ? "devices.files.sd_card" : "devices.files.internal") }),
              h("span", { text: t("devices.files.used_of", { used: D.size(u.used, t), total: D.size(u.total, t) }) }),
              D.storageBar(h, t, u),
              h("span", { "class": "egd-store-free", text: t("devices.files.free", { free: D.size(u.free, t) }) })
            ])]);
          rows.appendChild(box);
          var kinds = [["video", u.kinds.video], ["image", u.kinds.image], ["audio", u.kinds.audio], ["doc", u.kinds.doc], ["apk", u.kinds.apk],
                       ["trash", u.trash]];
          if (r === "internal") kinds.unshift(["system", u.system]);
          kinds.forEach(function (k) {
            if (!(k[1] > 0)) return;
            rows.appendChild(h("div", { "class": "egd-row egd-info egd-store-kind", "data-target": "storage-kind:" + r + ":" + k[0] }, [
              h("span", { "class": "egd-row-text" }, [h("strong", { text: t(k[0] === "trash" ? "devices.files.trash" : "devices.files.kind_" + k[0]) }),
                h("span", { text: D.size(k[1], t) })])]));
          });
          if (r === "sd") rows.appendChild(h("button", { "class": "egd-row", type: "button", "data-target": "sd-eject",
            onclick: function () {
              S.eject(); draw(); ctx.render();
              ctx.dialog(t("devices.files.sd_ejected"), [{ label: t("devices.pc.ok"), target: "dialog:ok" }]);
            } }, [h("span", { "class": "egd-row-icon", html: ctx.icon("eject") }),
              h("span", { "class": "egd-row-text" }, [h("strong", { text: t("devices.files.sd_eject") })])]));
        });
      }

      // A setting's row: a switch, a slider (target slider:<key>), or a choice of a few (choice:<key>:<value>).
      function row(r, s) {
        var kind = r[0], key = r[1];
        if (kind === "battery") {
          var b = ctx.scenario.battery;
          return h("div", { "class": "egd-row egd-info egd-store-page", "data-target": "battery-level" }, [h("span", { "class": "egd-row-text" }, [
            h("strong", { text: b + "%" }), h("span", { text: t("devices.settings.battery_left", { n: Math.round(b * (s.batterySaver ? 0.3 : 0.2)) }) }),
            D.storageBar(h, t, { used: b, total: 100, free: 100 - b })])]);
        }
        if (kind === "toggle") {
          var on = !!s[key];
          return h("button", { "class": "egd-row egd-toggle-row", type: "button", role: "switch", "aria-checked": on ? "true" : "false",
            "data-target": "toggle:" + key, onclick: function () { ctx.set(key, !ctx.settings()[key]); } }, [
            h("span", { "class": "egd-row-text" }, [h("strong", { text: t(r[2]) }), h("span", { text: t(r[2] + "_about") })]),
            h("span", { "class": "egd-switch" + (on ? " egd-on" : ""), "aria-hidden": "true" })]);
        }
        if (kind === "slider") {
          var input = h("input", { type: "range", min: String(r[3]), max: String(r[4]), step: "1", value: String(s[key]), "data-target": "slider:" + key,
            "aria-label": t(r[2]), "class": "egd-slider" });
          input.addEventListener("change", function () { ctx.set(key, Number(input.value)); });
          return h("div", { "class": "egd-row egd-slider-row" }, [h("span", { "class": "egd-row-icon", html: ctx.icon(key === "brightness" ? "sun" : Number(s[key]) === 0 ? "mute" : "volume") }),
            h("label", { "class": "egd-row-text" }, [h("strong", { text: t(r[2]) }), input])]);
        }
        // a choice
        var group = h("div", { "class": "egd-row egd-choice-row", role: "radiogroup", "aria-label": t(r[2]) }, [h("strong", { text: t(r[2]) })]);
        var opts = h("div", { "class": "egd-choices" });
        r[3].forEach(function (v) {
          var on = s[key] === v;
          opts.appendChild(h("button", { type: "button", role: "radio", "aria-checked": on ? "true" : "false", "class": "egd-choice" + (on ? " egd-on" : ""),
            "data-target": "choice:" + key + ":" + v, text: t("devices.settings." + key + "_" + v), onclick: function () { ctx.set(key, v); } }));
        });
        group.appendChild(opts);
        return group;
      }

      // The Wi-Fi networks in reach: the one it's on (and whether it has the internet), and the others, to tap and join.
      function wifiList(rows, nets, on) {
        rows.appendChild(h("h3", { "class": "egd-list-head", text: t("devices.settings.wifi_networks") }));
        nets.forEach(function (n) {
          var here = n.name === on;
          rows.appendChild(h("button", { "class": "egd-row" + (here ? " egd-selected" : ""), type: "button", "data-target": "wifi:" + n.name,
            "aria-current": here ? "true" : null, onclick: function () { if (!here) ctx.network().join(n.name); } }, [
            h("span", { "class": "egd-row-icon", html: ctx.icon(here && !n.internet ? "wifi_alert" : "wifi") }),
            h("span", { "class": "egd-row-text" }, [h("strong", { text: n.name }),
              h("span", { text: here ? t(n.internet ? "devices.settings.wifi_connected" : "devices.settings.wifi_no_internet") : t("devices.settings.wifi_tap") })])
          ]));
        });
      }
      // Mobile data used this month, of the bundle, by app; and Data saver.
      function dataPage(rows, s) {
        var d = ctx.scenario.dataUsage, used = d.used || 0;
        var u = { used: used, total: d.bundle || used, free: Math.max(0, (d.bundle || used) - used) };
        rows.appendChild(h("div", { "class": "egd-row egd-info egd-store-page", "data-target": "data-used" }, [h("span", { "class": "egd-row-text" }, [
          h("strong", { text: t("devices.settings.data_used", { used: D.size(used, t) }) }),
          d.bundle ? h("span", { text: t("devices.settings.data_left", { left: D.size(u.free, t), bundle: D.size(d.bundle, t) }) }) : null,
          d.bundle ? D.storageBar(h, t, u) : null])]));
        rows.appendChild(h("button", { "class": "egd-row egd-toggle-row", type: "button", role: "switch", "aria-checked": s.saver ? "true" : "false",
          "data-target": "toggle:saver", onclick: function () { ctx.set("saver", !ctx.settings().saver); } }, [
          h("span", { "class": "egd-row-text" }, [h("strong", { text: t("devices.settings.saver") }), h("span", { text: t("devices.settings.saver_about") })]),
          h("span", { "class": "egd-switch" + (s.saver ? " egd-on" : ""), "aria-hidden": "true" })]));
        rows.appendChild(h("h3", { "class": "egd-list-head", text: t("devices.settings.data_by_app") }));
        (d.apps || []).slice().sort(function (a, b) { return b[1] - a[1]; }).forEach(function (a) {
          var name = /^[a-z-]+$/.test(a[0]) && D.apps[a[0]] ? t(D.apps[a[0]].name) : a[0];
          rows.appendChild(h("div", { "class": "egd-row egd-info egd-store-kind", "data-target": "data-app:" + a[0] }, [
            h("span", { "class": "egd-row-text" }, [h("strong", { text: name }), h("span", { text: D.size(a[1], t) })])]));
        });
      }

      function show(a) {
        page = a && PAGES[a.page] ? a.page : null;
        picking = false;
        if (page) ctx.emit("settings.page", { page: page });
        draw();
      }
      function back() { if (picking) { picking = false; draw(); return true; } if (!page) return false; page = null; draw(); return true; }

      show(args);
      return { el: el, show: show, back: back, redraw: draw, state: function () { return { page: page, picking: picking }; } };
    }
  });

  // Apps that open to a plain page: they're there to find, open, switch to, and close.
  function simple(id, icon, color) {
    D.registerApp({
      id: id, name: "devices.app." + id, icon: icon, color: color,
      open: function (ctx) {
        var h = ctx.h, t = ctx.t;
        var el = h("div", { "class": "egd-app egd-simple" }, [
          h("div", { "class": "egd-bar" }, [h("h2", { text: t("devices.app." + id), tabindex: "-1", "data-focus": true })]),
          h("div", { "class": "egd-simple-body" }, [
            h("span", { "class": "egd-simple-icon", style: "color:" + color, html: ctx.icon(icon) }),
            h("p", { text: t("devices.phone.app_for_show") })
          ])
        ]);
        return { el: el, back: function () { return false; }, state: function () { return {}; } };
      }
    });
  }
  simple("camera", "camera", "#3c4043");
  simple("gallery", "gallery", "#a1421f");
  simple("clock", "clock", "#3949ab");
  simple("store", "store", "#8a4b14");
  simple("plenty-heaps", "sprout", "#2e7d32");
  simple("bobo-na-mi", "smile", "#b0306a");
})();
