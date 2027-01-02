/*
  Edugame Devices: Settings, and the apps that are only there to be found and opened.
  Settings pages: Network and internet (Wi-Fi, mobile data, airplane mode), Display (dark theme), About phone (the
  device's name, its Android version, and the maker's look: scenario.deviceName, android, makerLook).
  Events: settings.page {page}, setting.change {key, value} (from the phone).
  Notifications: scenario.notifyApps = [{ id, name, icon, color, on, about }]: which apps may notify. notify.set { id,
  value, on: [ids still on] }. Target notify:<id>.
  Screen time: scenario.wellbeing = { apps: [{ id, name, icon, color, minutes, timer }] }: today's minutes, a daily timer
  for each app (timer.set { id, minutes }, 0 for none), and bedtime mode (the setting "bedtime"). Targets time-app:<id>,
  timer:<id>:<0|15|30|60>, toggle:bedtime. state() has timers: { id: minutes }, timing (the app whose timer is open), and
  notify: [ids that may notify].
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
    notifications: { word: "devices.settings.notifications", icon: "bell", when: function (ctx) { return !!ctx.scenario.notifyApps; } },
    wellbeing: { word: "devices.settings.wellbeing", icon: "clock", when: function (ctx) { return !!ctx.scenario.wellbeing; } },
    battery: { word: "devices.settings.battery", icon: "battery", rows: [["battery"], ["toggle", "batterySaver", "devices.settings.batterySaver"]] },
    accessibility: { word: "devices.settings.accessibility", icon: "accessibility", rows: [
      ["toggle", "talkback", "devices.settings.talkback"], ["toggle", "magnify", "devices.settings.magnify"],
      ["toggle", "captions", "devices.settings.captions"], ["toggle", "mono", "devices.settings.mono"],
      ["choice", "hold", "devices.settings.hold", ["short", "medium", "long"]], ["choice", "font", "devices.settings.font", ["small", "default", "large", "largest"]],
      ["toggle", "dark", "devices.tile.dark"]] },
    storage: { word: "devices.settings.storage", icon: "phone_storage" },
    data: { word: "devices.settings.data_usage", icon: "data", when: function (ctx) { return !!ctx.scenario.dataUsage; } },
    gestures: { word: "devices.settings.gestures", icon: "touch", when: function (ctx) { return !!ctx.scenario.buttons; }, rows: [
      ["choice", "doublePower", "devices.settings.doublePower", ["camera", "torch", "off"]]] },
    apps: { word: "devices.settings.apps", icon: "apps", when: function (ctx) { return !!ctx.installer; } },
    privacy: { word: "devices.settings.privacy", icon: "privacy", when: function (ctx) { return !!ctx.installer && !!ctx.scenario.privacy; } },
    security: { word: "devices.settings.security", icon: "fingerprint", when: function (ctx) { return !!ctx.scenario.security; } },
    emergency: { word: "devices.settings.emergency", icon: "emergency" },
    defaults: { word: "devices.settings.defaults", icon: "apps", when: function (ctx) { return !!ctx.scenario.openWith; } },
    update: { word: "devices.settings.update", icon: "download", when: function (ctx) { return !!ctx.scenario.updates; } },
    about: { word: "devices.settings.about", icon: "phone" }
  };

  var KINDS = { camera: "camera", microphone: "mic", location: "place", contacts: "person", sms: "messages", phone: "phone", files: "folder", notifications: "bell" }, TOUCHES = 4;

  D.registerApp({
    id: "settings", name: "devices.app.settings", icon: "settings", color: "#4a5568",
    open: function (ctx, args) {
      var h = ctx.h, t = ctx.t, page = null, picking = false, timing = null;
      var kind = null, touches = -1;                // Privacy: one permission's apps; Security: touches of the sensor so far
      var appId = null, unknown = false;           // Apps: one app's page, or "Install unknown apps"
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
        el.appendChild(bar(appId ? ctx.installer.name(appId) : unknown ? t("devices.installer.unknown") : kind ? t("devices.installer.perm_" + kind) : t(p.word), true));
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
        if (page === "apps" && ctx.installer) { if (appId) onePage(rows); else if (unknown) unknownPage(rows); else appsPage(rows); }
        if (page === "privacy") privacyPage(rows);
        if (page === "security") securityPage(rows, s);
        if (page === "emergency") emergencyPage(rows);
        if (page === "notifications") notifyPage(rows);
        if (page === "wellbeing") timePage(rows, s);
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
      function appIcon(a) { return h("span", { "class": "egd-card-icon", style: "background:" + (a.color || "#455a64"), html: ctx.icon(a.icon || "apps") }); }
      // Notifications: a switch for each app.
      function notifyPage(rows) {
        var list = ctx.scenario.notifyApps;
        rows.appendChild(h("p", { "class": "egd-list-about", text: t("devices.settings.notifications_note") }));
        list.forEach(function (a) {
          var r = switchRow("notify:" + a.id, a.name, a.about || "", !!a.on, function () {
            a.on = !a.on; draw(); ctx.render();
            ctx.emit("notify.set", { id: a.id, value: a.on, on: list.filter(function (x) { return x.on; }).map(function (x) { return x.id; }) });
          });
          r.insertBefore(appIcon(a), r.firstChild);
          rows.appendChild(r);
        });
      }
      // Screen time: today's minutes for each app, its daily timer, and bedtime mode.
      function spell(n) { return n < 60 ? t("devices.settings.minutes", { n: n }) : n % 60 === 0 ? t("devices.settings.hours_only", { h: n / 60 }) : t("devices.settings.hours", { h: Math.floor(n / 60), n: n % 60 }); }
      function timePage(rows, s) {
        var list = ctx.scenario.wellbeing.apps, total = list.reduce(function (n, a) { return n + a.minutes; }, 0);
        rows.appendChild(h("div", { "class": "egd-row egd-info", "data-target": "time-total" }, [h("span", { "class": "egd-row-text" }, [h("strong", { text: spell(total) }), h("span", { text: t("devices.settings.today") })])]));
        list.slice().sort(function (a, b) { return b.minutes - a.minutes; }).forEach(function (a) {
          var open = timing === a.id;
          rows.appendChild(h("button", { "class": "egd-row", type: "button", "data-target": "time-app:" + a.id, "aria-expanded": open ? "true" : "false", onclick: function () { timing = open ? null : a.id; draw(); ctx.render(); } }, [
            appIcon(a), h("span", { "class": "egd-row-text" }, [h("strong", { text: a.name }), h("span", { text: spell(a.minutes) + (a.timer ? " · " + t("devices.settings.timer_is", { time: spell(a.timer) }) : "") }),
              h("span", { "class": "egd-store-bar", "aria-hidden": "true" }, [h("span", { style: "width:" + Math.round(a.minutes / total * 100) + "%" })])])]));
          if (!open) return;
          var group = h("div", { "class": "egd-row egd-choice-row", role: "radiogroup", "aria-label": t("devices.settings.timer") + ": " + a.name }, [h("strong", { text: t("devices.settings.timer") })]), opts = h("div", { "class": "egd-choices" });
          [0, 15, 30, 60].forEach(function (n) {
            var on = (a.timer || 0) === n;
            opts.appendChild(h("button", { type: "button", role: "radio", "aria-checked": on ? "true" : "false", "class": "egd-choice" + (on ? " egd-on" : ""), "data-target": "timer:" + a.id + ":" + n,
              text: n ? spell(n) : t("devices.settings.timer_none"), onclick: function () { a.timer = n; draw(); ctx.render(); ctx.emit("timer.set", { id: a.id, minutes: n }); } }));
          });
          group.appendChild(opts);
          rows.appendChild(group);
        });
        rows.appendChild(switchRow("toggle:bedtime", t("devices.settings.bedtime"), t("devices.settings.bedtime_about"), !!s.bedtime, function () { ctx.set("bedtime", !ctx.settings().bedtime); }));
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

      // Apps: the installed ones, biggest first, then the ones that came with the phone; and Install unknown apps.
      function appRow(id, sub) {
        var a = ctx.installer.app(id) || D.apps[id];
        return h("button", { "class": "egd-row", type: "button", "data-target": "settings-app:" + id, onclick: function () { show({ page: "apps", app: id }); ctx.render(); } }, [
          h("span", { "class": "egd-card-icon", style: "background:" + a.color, html: ctx.icon(a.icon) }),
          h("span", { "class": "egd-row-text" }, [h("strong", { text: ctx.installer.name(id) }), h("span", { text: sub })]),
          h("span", { "class": "egd-row-go", html: ctx.icon("chevron") })]);
      }
      function appsPage(rows) {
        var P = ctx.installer, mine = P.ids().sort(function (a, b) { return P.space(b) - P.space(a); });
        if (mine.length) rows.appendChild(h("h3", { "class": "egd-list-head", text: t("devices.installer.installed") }));
        mine.forEach(function (id) { rows.appendChild(appRow(id, D.size(P.space(id), t))); });
        rows.appendChild(h("h3", { "class": "egd-list-head", text: t("devices.installer.special") }));
        rows.appendChild(h("button", { "class": "egd-row", type: "button", "data-target": "unknown-apps", onclick: function () { show({ page: "apps", unknown: true }); ctx.render(); } }, [
          h("span", { "class": "egd-row-icon", html: ctx.icon("app_file") }),
          h("span", { "class": "egd-row-text" }, [h("strong", { text: t("devices.installer.unknown") }), h("span", { text: t("devices.installer.unknown_about") })]),
          h("span", { "class": "egd-row-go", html: ctx.icon("chevron") })]));
        rows.appendChild(h("h3", { "class": "egd-list-head", text: t("devices.installer.built_in") }));
        P.builtIn().forEach(function (id) { rows.appendChild(appRow(id, t("devices.installer.came_with"))); });
      }
      function switchRow(target, name, sub, on, fn) {
        return h("button", { "class": "egd-row egd-toggle-row", type: "button", role: "switch", "aria-checked": on ? "true" : "false", "data-target": target, onclick: fn }, [
          h("span", { "class": "egd-row-text" }, [h("strong", { text: name }), h("span", { text: sub })]),
          h("span", { "class": "egd-switch" + (on ? " egd-on" : ""), "aria-hidden": "true" })]);
      }
      function onePage(rows) {
        var P = ctx.installer, id = appId;
        if (!P.has(id)) { appId = null; appsPage(rows); return; }          // it was uninstalled
        var mine = P.installed(id), perms = P.permissions(id);
        rows.appendChild(h("div", { "class": "egd-app-buttons" }, [
          h("button", { type: "button", "class": "egd-button", "data-target": "app-open", text: t("devices.installer.open"), onclick: function () { ctx.open(id, null, "settings"); } }),
          mine ? h("button", { type: "button", "class": "egd-button egd-plain", "data-target": "app-uninstall", text: t("devices.installer.uninstall"), onclick: function () { P.askUninstall(id, "settings"); } }) : null]));
        if (!mine) rows.appendChild(h("p", { "class": "egd-list-about", text: t("devices.installer.came_with_about") }));
        else rows.appendChild(h("div", { "class": "egd-row egd-info", "data-target": "app-space" }, [h("span", { "class": "egd-row-text" }, [
          h("strong", { text: t("devices.installer.space") }), h("span", { text: D.size(P.space(id), t) })])]));
        if (!mine) return;
        rows.appendChild(h("h3", { "class": "egd-list-head", text: t("devices.installer.permissions") }));
        if (!perms.length) rows.appendChild(h("p", { "class": "egd-list-about", text: t("devices.installer.no_permissions") }));
        perms.forEach(function (x) {
          rows.appendChild(switchRow("perm:" + x.id, t("devices.installer.perm_" + x.id), t("devices.installer.is_" + x.value), x.value === "allow",
            function () { P.setPermission(id, x.id, x.value === "allow" ? "deny" : "allow", "settings"); draw(); ctx.render(); }));
        });
      }
      function unknownPage(rows) {
        var P = ctx.installer, on = P.sources();
        rows.appendChild(h("p", { "class": "egd-list-about", text: t("devices.installer.unknown_note") }));
        P.sourceApps().forEach(function (id) {
          var yes = on.indexOf(id) >= 0;
          rows.appendChild(switchRow("source:" + id, P.name(id), t(yes ? "devices.installer.is_allow" : "devices.installer.is_deny"), yes, function () {
            P.allowSource(id, !yes); draw(); ctx.render();
          }));
        });
      }

      // Privacy (scenario.privacy): each permission, and the installed apps that ask for it, with a switch for each.
      function privacyPage(rows) {
        var P = ctx.installer, byKind = {};
        P.ids().forEach(function (id) { P.permissions(id).forEach(function (x) { (byKind[x.id] = byKind[x.id] || []).push({ app: id, value: x.value }); }); });
        rows.appendChild(h("p", { "class": "egd-list-about", text: kind ? t("devices.settings.privacy_kind") : t("devices.settings.privacy_note") }));
        if (!kind) {
          Object.keys(byKind).forEach(function (k) {
            var yes = byKind[k].filter(function (x) { return x.value === "allow"; }).length;
            rows.appendChild(h("button", { "class": "egd-row", type: "button", "data-target": "perm-kind:" + k, onclick: function () { kind = k; draw(); ctx.emit("permission.list", { permission: k }); ctx.render(); } }, [
              h("span", { "class": "egd-row-icon", html: ctx.icon(KINDS[k] || "apps") }),
              h("span", { "class": "egd-row-text" }, [h("strong", { text: t("devices.installer.perm_" + k) }), h("span", { text: t("devices.settings.privacy_count", { n: yes, total: byKind[k].length }) })]),
              h("span", { "class": "egd-row-go", html: ctx.icon("chevron") })]));
          });
          return;
        }
        (byKind[kind] || []).forEach(function (x) {
          var r = switchRow("perm-app:" + x.app, P.name(x.app), t("devices.installer.is_" + x.value), x.value === "allow",
            function () { P.setPermission(x.app, kind, x.value === "allow" ? "deny" : "allow", "settings"); draw(); ctx.render(); });
          r.insertBefore(appIcon(P.app(x.app)), r.firstChild);
          rows.appendChild(r);
        });
      }
      // Security (scenario.security): the screen lock, and adding a fingerprint, a few touches at a time.
      function securityPage(rows, s) {
        function info(a, b) { return h("div", { "class": "egd-row egd-info" }, [h("span", { "class": "egd-row-text" }, [h("strong", { text: t(a) }), h("span", { text: t(b) })])]); }
        if (touches >= 0) {
          rows.appendChild(h("p", { "class": "egd-list-about", role: "status", text: t("devices.settings.finger_how", { n: touches, total: TOUCHES }) }));
          rows.appendChild(h("button", { type: "button", "class": "egd-finger", "data-target": "finger-touch", "aria-label": t("devices.settings.finger_touch"), html: ctx.icon("fingerprint"), onclick: function () {
            touches++;
            if (touches < TOUCHES) { ctx.emit("finger.touch", { n: touches }); draw(); ctx.render(); return; }
            touches = -1; ctx.set("fingerprint", true); draw(); ctx.render();
          } }));
          return;
        }
        rows.appendChild(info("devices.settings.screen_lock", "devices.settings.screen_lock_pin"));
        rows.appendChild(info("devices.settings.fingerprint", s.fingerprint ? "devices.settings.finger_on" : "devices.settings.finger_off"));
        rows.appendChild(h("div", { "class": "egd-app-buttons" }, [s.fingerprint
          ? h("button", { type: "button", "class": "egd-button egd-plain", "data-target": "finger-remove", text: t("devices.settings.finger_remove"), onclick: function () { ctx.set("fingerprint", false); } })
          : h("button", { type: "button", "class": "egd-button", "data-target": "finger-add", text: t("devices.settings.finger_add"), onclick: function () { touches = 0; draw(); ctx.render(); } })]));
        rows.appendChild(h("p", { "class": "egd-list-about", text: t("devices.settings.finger_note") }));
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
          if (r === "internal") kinds.unshift([u.apps ? "system_only" : "system", u.system], ["apps", u.apps]);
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
        picking = false; timing = null; kind = page === "privacy" && a.kind || null; touches = -1;
        appId = page === "apps" && a.app && ctx.installer && ctx.installer.has(a.app) ? a.app : null;
        unknown = page === "apps" && !!a.unknown;
        if (page) ctx.emit("settings.page", { page: page, id: appId, unknown: unknown });
        draw();
      }
      function back() { if (picking) { picking = false; draw(); return true; }
        if (kind) { kind = null; draw(); return true; }
        if (touches >= 0) { touches = -1; draw(); return true; }
        if (appId || unknown) { appId = null; unknown = false; draw(); return true; }
        if (!page) return false; page = null; draw(); return true; }

      show(args);
      return { el: el, show: show, back: back, redraw: draw, state: function () { return { page: page, picking: picking, app: appId, unknown: unknown, timing: timing, kind: kind, touches: touches,
        timers: ((ctx.scenario.wellbeing || {}).apps || []).reduce(function (m, a) { m[a.id] = a.timer || 0; return m; }, {}),
        notify: (ctx.scenario.notifyApps || []).filter(function (a) { return a.on; }).map(function (a) { return a.id; }) }; } };
    }
  });

  // Apps that open to a plain page (Faya Store is in devices/apps/store.js): they're there to find, open, switch to, and close.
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
  simple("gallery", "gallery", "#a1421f");
  simple("clock", "clock", "#3949ab");
  simple("plenty-heaps", "sprout", "#2e7d32");
  simple("bobo-na-mi", "smile", "#b0306a");
})();
