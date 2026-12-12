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
    display: { word: "devices.settings.display", icon: "moon", toggles: [["dark", "devices.tile.dark"]] },
    storage: { word: "devices.settings.storage", icon: "phone_storage" },
    data: { word: "devices.settings.data_usage", icon: "data", when: function (ctx) { return !!ctx.scenario.dataUsage; } },
    about: { word: "devices.settings.about", icon: "phone" }
  };

  D.registerApp({
    id: "settings", name: "devices.app.settings", icon: "settings", color: "#4a5568",
    open: function (ctx, args) {
      var h = ctx.h, t = ctx.t, page = null;
      var el = h("div", { "class": "egd-app egd-settings" });

      function bar(title, withBack) {
        return h("div", { "class": "egd-bar" }, [
          withBack ? h("button", { "class": "egd-icon-btn", type: "button", "data-target": "app-back", "aria-label": t("devices.nav.back"),
            html: ctx.icon("arrow_back"), onclick: function () { back(); ctx.render(); } }) : null,
          h("h2", { text: title, tabindex: "-1", "data-focus": true })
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
        if (page === "network" && nets && s.wifi && !s.airplane) wifiList(rows, nets, net.wifi);
        if (page === "storage" && ctx.storage) storagePage(rows);
        if (page === "data" && ctx.scenario.dataUsage) dataPage(rows, s);
        if (page === "about") {
          // Like most phones: Android underneath, with the phone maker's own look on top (Faya UI here).
          [["devices.settings.device_name", ctx.scenario.deviceName || "Faya A1"], ["devices.settings.android", ctx.scenario.android || "14"],
           ["devices.settings.maker_look", ctx.scenario.makerLook || "Faya UI 2"],
           ["devices.settings.network_name", ctx.scenario.network]].forEach(function (r) {
            rows.appendChild(h("div", { "class": "egd-row egd-info" }, [h("span", { "class": "egd-row-text" }, [h("strong", { text: t(r[0]) }), h("span", { text: r[1] })])]));
          });
        }
        el.appendChild(rows);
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
        if (page) ctx.emit("settings.page", { page: page });
        draw();
      }
      function back() { if (!page) return false; page = null; draw(); return true; }

      show(args);
      return { el: el, show: show, back: back, redraw: draw, state: function () { return { page: page }; } };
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
  simple("phone", "phone", "#1e7a46");
  simple("camera", "camera", "#3c4043");
  simple("gallery", "gallery", "#a1421f");
  simple("clock", "clock", "#3949ab");
  simple("store", "store", "#8a4b14");
  simple("plenty-heaps", "sprout", "#2e7d32");
  simple("bobo-na-mi", "smile", "#b0306a");
})();
