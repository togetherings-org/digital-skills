/*
  Edugame Devices: Faya Store, the pretend phone's app store: searching, an app's page (who made it, its rating, size,
  downloads, permissions, and reviews), Install, Update, Open, Uninstall, and My apps. Installing itself, permissions,
  and what can stop it are in devices/apps/installer.js (load it too).

  scenario.store = {
    apps: [{ id, name, icon, color, size, permissions, page ...          // installer.js
             maker: "Faya Software", about: "...", category: "Books", words: "words that find it too",
             rating: 4.6, ratings: 12000, downloads: 1000000,             // shown as "1M+"
             reviews: [{ name, stars, text }], ads: "an advert's words", buys: true (sells things inside),
             openSource: true, price: "KL 20" (it can't be bought here), hidden: true (found by searching only) }],
    sponsored: [{ app: "bright-light", words: "flashlight torch" }],       // marked Ad, above the results
    askAbove: 20                         // on mobile data, it asks before downloading more than this (MB)
  }
  phone.open("store", { app: "dictionary" }), { search: "words" }, or { view: "mine" }.
  Events: store.search { words, found: [ids] }, store.open { id }, store.mine; and installer.js's. state() is { view:
  "home" | "results" | "app" | "mine", id, query, typed, results, status: "none" | "installing" | "installed" |
  "update" }. Targets: store-search, store-go, store-app:<id>, store-tab:<home|mine>, app-back, store-state (always on
  an app's page), store-install, store-cancel, store-open, store-update, store-uninstall.
*/
(function () {
  "use strict";
  var D = window.EdugameDevices;

  function plain(s) {
    s = String(s || "").toLowerCase();
    return s.normalize ? s.normalize("NFD").replace(/[\u0300-\u036f]/g, "") : s;
  }

  D.registerApp({
    id: "store", name: "devices.app.store", icon: "store", color: "#8a4b14",
    open: function (ctx, args) {
      var h = ctx.h, t = ctx.t, P = ctx.installer, list = ctx.data.apps || [];
      var view = "home", id = null, query = "", results = [], history = [], box = null, stateLine = null, bar = null;
      var el = h("div", { "class": "egd-app egd-store" });

      function find(x) { return list.filter(function (a) { return a.id === x; })[0] || null; }
      function status(x) { return P.installing() === x ? "installing" : P.update(x) ? "update" : P.installed(x) ? "installed" : "none"; }
      function num(x) { return String(x).replace(".", t("devices.size.point")); }
      function many(n) {
        return n >= 1e6 ? t("devices.appstore.million", { n: num(Math.floor(n / 1e5) / 10) }) : n >= 1000 ? t("devices.appstore.thousand", { n: Math.floor(n / 1000) }) : String(n);
      }
      function goTo(v, x) {
        history.push({ view: view, id: id, query: query, results: results });
        view = v; id = v === "app" ? x : null;
        if (box) ctx.hideKeyboard();
        draw(); ctx.render();
        if (v === "app") ctx.emit("store.open", { id: x });
        if (v === "mine") ctx.emit("store.mine");
      }

      // Every word typed has to start a word in the app's name, maker, category, words, or what it's about; names first.
      function search(words) {
        var ws = plain(words).split(/[^a-z0-9]+/).filter(Boolean);
        if (!ws.length) return;
        function has(text) { var tw = plain(text).split(/[^a-z0-9]+/); return ws.every(function (w) { return tw.some(function (x) { return x.indexOf(w) === 0; }); }); }
        var found = list.filter(function (a) { return has([a.name, a.maker, a.category, a.words, a.about].join(" ")); });
        found.sort(function (a, b) { return (has(b.name) ? 1 : 0) - (has(a.name) ? 1 : 0); });
        var ads = (ctx.data.sponsored || []).filter(function (s) { var sw = plain(s.words).split(/\s+/); return find(s.app) && ws.some(function (w) { return sw.indexOf(w) >= 0; }); });
        query = String(words).trim();
        if (view !== "results") history.push({ view: view, id: id, query: "", results: [] });
        view = "results"; id = null;
        results = ads.map(function (s) { return { id: s.app, ad: true }; }).concat(found.map(function (a) { return { id: a.id }; }));
        ctx.hideKeyboard();
        draw(); ctx.render();
        ctx.emit("store.search", { words: query, found: results.map(function (r) { return r.id; }) });
      }

      // ------------------------------------------------------------ drawing

      function icon(a, big) {
        var own = D.apps[a.id] || {};
        return h("span", { "class": "egd-store-icon" + (big ? " egd-big" : ""), style: "background:" + (a.color || own.color || "#455a64"), html: ctx.icon(a.icon || own.icon || "app_file") });
      }
      function draw() {
        el.innerHTML = ""; stateLine = null; bar = null;
        if (view === "app") drawApp();
        else {
          if (view === "mine") el.appendChild(h("div", { "class": "egd-bar" }, [h("h2", { text: t("devices.appstore.mine"), tabindex: "-1", "data-focus": true })]));
          else el.appendChild(searchBar());
          var body = h("div", { "class": "egd-page egd-store-list", role: "list" });
          if (view === "home") drawHome(body); else if (view === "results") drawResults(body); else drawMine(body);
          el.appendChild(body);
        }
        el.appendChild(h("div", { "class": "egd-dial-tabs" }, [["home", "devices.appstore.apps", "apps"], ["mine", "devices.appstore.mine", "phone_storage"]].map(function (x) {
          var on = x[0] === (view === "mine" ? "mine" : "home");
          return h("button", { type: "button", "class": "egd-dial-tab" + (on ? " egd-on" : ""), "data-target": "store-tab:" + x[0], "aria-current": on ? "page" : null,
            onclick: function () { if (x[0] === "mine") { if (view !== "mine") goTo("mine"); } else { history = []; view = "home"; id = null; query = ""; if (box) box.set(""); draw(); ctx.render(); } } },
            [h("span", { html: ctx.icon(x[2]) }), h("span", { text: t(x[1]) })]);
        })));
      }
      function searchBar() {
        if (!box) box = ctx.textBox({ target: "store-search", label: t("devices.appstore.search"), placeholder: t("devices.appstore.search"), value: query, enter: "search", onEnter: function () { search(box.text()); } });
        return h("div", { "class": "egd-store-search" }, [
          view === "results" ? h("button", { type: "button", "class": "egd-icon-btn", "data-target": "app-back", "aria-label": t("devices.nav.back"), html: ctx.icon("arrow_back"), onclick: function () { back(); ctx.render(); } }) : null,
          box.el, h("button", { type: "button", "class": "egd-icon-btn", "data-target": "store-go", "aria-label": t("devices.search.button"), html: ctx.icon("w_find"), onclick: function () { search(box.text()); } })]);
      }
      function row(a, ad) {
        var s = status(a.id);
        return h("div", { role: "listitem" }, [h("button", { type: "button", "class": "egd-row egd-store-row", "data-target": "store-app:" + a.id, onclick: function () { goTo("app", a.id); } }, [
          icon(a), h("span", { "class": "egd-row-text" }, [
            h("strong", {}, [ad ? h("span", { "class": "egd-ad", text: t("devices.search.ad") }) : null, a.name]),
            h("span", { text: a.maker || "" }),
            h("span", { text: [a.rating ? num(a.rating) + " ★" : null, D.size(a.size || 0, t), s === "none" ? null : t("devices.appstore.is_" + s)].filter(Boolean).join(" · ") })])])]);
      }
      function drawHome(body) {
        if (!list.length) { body.appendChild(h("p", { "class": "egd-empty", text: t("devices.phone.app_for_show") })); return; }
        body.appendChild(h("h3", { "class": "egd-list-head", text: t("devices.appstore.for_you") }));
        list.forEach(function (a) { if (!a.hidden) body.appendChild(row(a)); });
      }
      function drawResults(body) {
        if (!results.length) body.appendChild(h("p", { "class": "egd-empty", text: t("devices.appstore.none", { q: query }) }));
        results.forEach(function (r) { body.appendChild(row(find(r.id), r.ad)); });
      }
      function drawMine(body) {
        var mine = P.ids().filter(find), updates = mine.filter(function (x) { return P.update(x); });
        if (updates.length) {
          body.appendChild(h("h3", { "class": "egd-list-head", text: t("devices.appstore.updates") }));
          updates.forEach(function (x) { body.appendChild(row(find(x))); });
        }
        body.appendChild(h("h3", { "class": "egd-list-head", text: t("devices.installer.installed") }));
        mine.filter(function (x) { return !P.update(x); }).forEach(function (x) { body.appendChild(row(find(x))); });
        if (!mine.length) body.appendChild(h("p", { "class": "egd-empty", text: t("devices.appstore.no_apps") }));
      }
      function stateText() {
        var s = status(id), a = find(id);
        if (s === "installing") return t("devices.appstore.downloading", { n: P.progress() });
        if (s === "update") return t("devices.appstore.update_size", { size: D.size(P.update(id), t) });
        return t("devices.appstore.is_" + s) + (s === "none" && a.price ? " · " + a.price : "");
      }
      function drawApp() {
        var a = find(id), s = status(id);
        el.appendChild(h("div", { "class": "egd-bar" }, [h("button", { type: "button", "class": "egd-icon-btn", "data-target": "app-back", "aria-label": t("devices.nav.back"), html: ctx.icon("arrow_back"),
          onclick: function () { back(); ctx.render(); } }), h("h2", { text: t("devices.app.store") })]));
        stateLine = h("p", { "class": "egd-store-state", "data-target": "store-state", role: "status", text: stateText() });
        var body = h("div", { "class": "egd-page egd-store-page-app" }, [
          h("div", { "class": "egd-store-top" }, [icon(a, true), h("div", {}, [h("h3", { text: a.name, tabindex: "-1", "data-focus": true }),
            h("p", { "class": "egd-store-maker", "data-target": "store-maker", text: a.maker || "" }),
            a.ads || a.buys ? h("p", { "class": "egd-store-small", text: [a.ads ? t("devices.appstore.has_ads") : null, a.buys ? t("devices.appstore.has_buys") : null].filter(Boolean).join(" · ") }) : null,
            a.openSource ? h("p", { "class": "egd-store-small", text: t("devices.appstore.open_source") }) : null])]),
          h("dl", { "class": "egd-store-facts" }, [[t("devices.appstore.rating"), a.rating ? num(a.rating) + " ★" : "-"], [t("devices.appstore.ratings"), many(a.ratings || 0)], [t("devices.appstore.downloads"), many(a.downloads || 0) + "+"], [t("devices.appstore.size"), D.size(a.size || 0, t)]]
            .map(function (f) { return h("div", {}, [h("dt", { text: f[0] }), h("dd", { text: f[1] })]); })),
          stateLine]);
        if (s === "installing") {
          bar = h("span", { style: "width:" + P.progress() + "%" });
          body.appendChild(h("div", { "class": "egd-store-bar", "aria-hidden": "true" }, [bar]));
        }
        function b(target, word, run, quiet) { return h("button", { type: "button", "class": "egd-button" + (quiet ? " egd-plain" : ""), "data-target": target, text: t(word), onclick: run }); }
        body.appendChild(h("div", { "class": "egd-app-buttons" }, s === "installing" ? [b("store-cancel", "devices.phone.cancel", P.cancel, true)] :
          s === "none" ? [b("store-install", "devices.installer.install", function () { if (a.price) ctx.say(a.price); else P.download(a.id); })] :
          [b("store-uninstall", "devices.installer.uninstall", function () { P.askUninstall(a.id, "store"); }, true),
           s === "update" ? b("store-update", "devices.installer.update", function () { P.download(a.id); }) : b("store-open", "devices.installer.open", function () { ctx.open(a.id, null, "store"); })]));
        function part(word, kids) { if (kids.length) { body.appendChild(h("h4", { text: t(word) })); kids.forEach(function (k) { body.appendChild(k); }); } }
        part("devices.appstore.about", a.about ? [h("p", { text: a.about })] : []);
        part("devices.appstore.can_ask", [(a.permissions || []).length ? h("ul", { "class": "egd-store-perms", "data-target": "store-permissions" }, a.permissions.map(function (p) { return h("li", { text: t("devices.installer.perm_" + p) }); })) :
          h("p", { "data-target": "store-permissions", text: t("devices.installer.no_permissions") })]);
        part("devices.appstore.reviews", (a.reviews || []).map(function (r) {
          return h("div", { "class": "egd-store-review" }, [h("p", {}, [h("strong", { text: r.name }), " ", h("span", { text: t("devices.appstore.stars", { n: r.stars }) })]), h("p", { text: r.text })]);
        }));
        el.appendChild(body);
      }

      function back() {
        var was = history.pop();
        if (!was) { if (view === "home") return false; was = { view: "home", id: null, query: "", results: [] }; }
        view = was.view; id = was.id; query = was.query; results = was.results;
        if (box) box.set(query);
        draw();
        return true;
      }
      function show(a) {
        if (a && a.app && find(a.app)) { if (view !== "app" || id !== a.app) goTo("app", a.app); }
        else if (a && a.search) search(a.search);
        else if (a && a.view === "mine") goTo("mine");
        else draw();
      }
      P.onProgress = function () {
        if (stateLine && P.installing() === id) { stateLine.textContent = stateText(); if (bar) bar.style.width = P.progress() + "%"; }
      };
      show(args);
      history = args ? [] : history;
      return { el: el, back: back, show: show, redraw: draw, state: function () {
        return { view: view, id: id, query: query, typed: box ? box.text() : "", results: results.map(function (r) { return r.id; }), status: id ? status(id) : null };
      } };
    }
  });
})();
