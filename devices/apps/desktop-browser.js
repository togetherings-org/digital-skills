/*
  Edugame Devices: the computer's web browser. Tabs, Back, Forward, Reload, Home, and the address bar; pages come
  from the game (opts.web, see devices/web.js), and links open in the same tab, or in a new one with a middle click,
  Ctrl+click, or the link's right-click menu. A page the computer doesn't have says so.
  scenario.browser = { home: "http://box.lan/home", insecure: ["box.lan"], start: url }
  scenario.browser.sites = { "https://mail.faya": { title, user, password, in: html, out: html } }: made-up websites with
  accounts. A form's button with data-id "sign-in" signs in when its fields (name="user", name="password") are right,
  then the browser offers to save the password; data-id "sign-out" signs out. browser.signedIn = ["mail.faya"] starts
  signed in. Private windows (the menu's New private window) have their own signing in, forgotten when they close.
  Their events: site.signin {host, private}, site.signout {host}, site.refused {host}, password.save {host, saved};
  targets browser-menu, ctx:private, page:<data-id or name>, save-password:yes, save-password:no.
  Shortcuts, with the pretend keyboard: Ctrl+T, W, Shift+T (reopen), F, L, R, +, -, and 0. Their events: page.find {text,
  count, at}, tab.reopen {url}, page.zoom {zoom}; targets find-text, find-next, find-close, ctx:find.
  Events: page.open {url, tab, found, from: "link" | "address" | "back" | "forward" | "reload" | "home" | "new-tab" |
  "setup"}, link.tap {url, newTab}, tab.new {tab, from}, tab.switch {tab}, tab.close {tab}, page.button {url, id, filled}.
*/
(function () {
  "use strict";
  var D = window.EdugameDevices;
  var W = D.web;

  function browser(id, priv) { D.registerDesktopApp({
    id: id, name: priv ? "devices.app.browser_private" : "devices.app.browser", icon: priv ? "private" : "browser", color: priv ? "#5b3f8c" : "#1e7a46", width: 780, height: 470,
    menu: priv ? false : undefined,
    open: function (ctx, args) {
      var h = ctx.h, t = ctx.t, web = D.search && ctx.web ? D.search.wrap(ctx.web, ctx) : ctx.web || {};
      var data = (priv ? ctx.scenario.browser : ctx.data) || {}, mine = {}, offer = null, sites = data.sites || {};
      if (data.sites) web = withSites(web);
      var made = D.site ? D.site(ctx, function (url) { go(url, "link"); }, false) : null;      // websites with forms (devices/site.js)
      if (made) web = made.wrap(web);
      var insecure = data.insecure || [];
      var tabs = [], active = 0, shownPage = null, hover = null;

      var strip = h("div", { "class": "egd-tabs", role: "tablist" });
      var bar = h("div", { "class": "egd-browser-bar" });
      var view = h("div", { "class": "egd-web", tabindex: "-1" });
      var status = h("div", { "class": "egd-web-status", "aria-hidden": "true" });
      var offerBar = h("div", { "class": "egd-web-offer", role: "group", hidden: true });
      var el = h("div", { "class": "egd-pc-browser" + (priv ? " egd-private" : "") }, [strip, bar, offerBar, made && made.bar, view, status]);

      // Made-up websites with accounts: which page they show depends on who's signed in.
      function site(url) { var o = String(url || "").match(/^[a-z]+:\/\/[^\/?#]+/i); return o && Object.prototype.hasOwnProperty.call(sites, o[0]) ? sites[o[0]] : null; }
      function host(url) { return String(url || "").split("/")[2]; }
      function signed() { return priv ? mine : ctx.state.sites; }
      function withSites(w) {
        var x = {};
        Object.keys(w).forEach(function (k) { x[k] = w[k]; });
        x.has = function (url) { return !!site(url) || !!(w.has && w.has(url)); };
        x.load = function (url) {
          var s = site(url);
          return s ? Promise.resolve("<title>" + s.title + "</title>" + (signed()[host(url)] ? s["in"] : s.out)) : w.load(url);
        };
        return x;
      }
      function field(form, name) { return form.querySelector('[name="' + name + '"]'); }
      function siteButton(id, form, url) {
        var s = site(url), at = host(url);
        if (!s) return;
        if (id === "sign-out") { signed()[at] = false; showOffer(null); show(active, "signout"); ctx.emit("site.signout", { host: at, "private": !!priv }); return; }
        if (id !== "sign-in") return;
        var u = field(form, "user"), p = field(form, "password");
        if ((u && s.user && u.value.trim().toLowerCase() !== s.user.toLowerCase()) || (p && s.password && p.value !== s.password)) {
          var said = form.querySelector(".egd-pc-error") || form.appendChild(h("p", { "class": "egd-pc-error", role: "alert" }));
          said.textContent = t("devices.browser.wrong_password");
          if (p) p.value = "";
          ctx.emit("site.refused", { host: at });
          return;
        }
        signed()[at] = true;
        show(active, "signin");
        if (!priv && ctx.state.saved.indexOf(at) < 0) showOffer(at);
        ctx.emit("site.signin", { host: at, "private": !!priv });
      }
      // "Save password?", under the address bar, until it's answered.
      function showOffer(at) {
        offer = at;
        offerBar.hidden = !at;
        offerBar.innerHTML = "";
        if (!at) return;
        function answer(saved) { showOffer(null); if (saved) ctx.state.saved.push(at); ctx.render(); ctx.emit("password.save", { host: at, saved: saved }); }
        offerBar.appendChild(h("span", { text: t("devices.browser.save_password", { host: at }) }));
        offerBar.appendChild(h("button", { type: "button", "class": "egd-tool egd-tool-text", "data-target": "save-password:no", text: t("devices.browser.dont_save"), onclick: function () { answer(false); } }));
        offerBar.appendChild(h("button", { type: "button", "class": "egd-tool egd-tool-text", "data-target": "save-password:yes", text: t("devices.notes.save"), onclick: function () { answer(true); } }));
      }
      function printable() {
        var tb = tab();
        return tb.url && shownPage ? { name: tb.title, pages: [shownPage.body.textContent.replace(/\s+/g, " ").trim().slice(0, 420)] } : null;
      }
      // Find on the page (Ctrl+F): marks every place the words are, and moves from one to the next.
      var findBar = h("div", { "class": "egd-web-offer egd-web-find", role: "search", hidden: true }), found = null, closed = [], zoom = 100;
      el.insertBefore(findBar, view);
      function unmark() {
        Array.prototype.forEach.call(view.querySelectorAll("mark.egd-found"), function (m) { var p = m.parentNode; p.replaceChild(document.createTextNode(m.textContent), m); p.normalize(); });
      }
      function find(text, move) {
        var marks = [];
        if (!move || !found || found.text !== text) {
          unmark();
          found = { text: text, count: 0, at: 0 };
          var low = text.toLowerCase(), walk = document.createTreeWalker(view, NodeFilter.SHOW_TEXT, null, false), nodes = [];
          while (walk.nextNode()) nodes.push(walk.currentNode);
          if (low) nodes.forEach(function (n) {
            for (var i; (i = n.nodeValue.toLowerCase().indexOf(low)) >= 0;) {
              var hit = n.splitText(i); n = hit.splitText(low.length);
              var m = h("mark", { "class": "egd-found" }); hit.parentNode.replaceChild(m, hit); m.appendChild(hit);
            }
          });
        } else found.at = (found.at + 1) % Math.max(1, found.count);
        marks = view.querySelectorAll("mark.egd-found");
        found.count = marks.length;
        Array.prototype.forEach.call(marks, function (m, i) { m.classList.toggle("egd-here", i === found.at); });
        if (marks[found.at]) view.scrollTop += marks[found.at].getBoundingClientRect().top - view.getBoundingClientRect().top - view.clientHeight / 3;
        findBar.querySelector(".egd-find-count").textContent = !text ? "" : found.count ? t("devices.browser.find_at", { n: found.at + 1, total: found.count }) : t("devices.browser.find_none");
        ctx.emit("page.find", { text: text, count: found.count, at: found.at + 1 });
      }
      function openFind() {
        if (findBar.hidden) {
          findBar.hidden = false; findBar.innerHTML = "";
          var input = h("input", { type: "text", "class": "egd-pc-input", "data-target": "find-text", "aria-label": t("devices.browser.find"), placeholder: t("devices.browser.find"), autocomplete: "off" });
          input.addEventListener("input", function () { find(input.value); });
          input.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); find(input.value, true); } if (e.key === "Escape") { e.preventDefault(); closeFind(); } });
          [input, h("span", { "class": "egd-find-count", role: "status" }),
           h("button", { type: "button", "class": "egd-tool egd-tool-text", "data-target": "find-next", text: t("devices.setup.next"), onclick: function () { find(input.value, true); } }),
           h("button", { type: "button", "class": "egd-tool", "data-target": "find-close", "aria-label": t("devices.pc.close"), html: ctx.icon("close"), onclick: closeFind })].forEach(function (x) { findBar.appendChild(x); });
          ctx.emit("page.find_open");
        }
        findBar.querySelector("input").focus();
      }
      function closeFind() { unmark(); found = null; findBar.hidden = true; findBar.innerHTML = ""; }
      function zoomTo(z) { zoom = Math.min(200, Math.max(50, z)); view.style.zoom = zoom / 100; ctx.toast({ name: "zoom", icon: "text_size", text: t("devices.browser.zoom", { n: zoom }) }); ctx.emit("page.zoom", { zoom: zoom }); }
      function reopen() { if (closed.length) { var url = closed.pop(); newTab(url, "reopen"); ctx.emit("tab.reopen", { url: url }); } }
      // The browser's shortcuts, on the pretend keyboard (a real browser keeps some of these for itself).
      function shortcuts(e, ctrl, k) {
        if (k === "F5") { if (tab().url) show(active, "reload"); return true; }
        if (!ctrl || e.altKey) return false;
        if (e.shiftKey && k === "t") reopen();
        else if (e.shiftKey && k === "n") ctx.open("browser-private", null, "browser");
        else if (k === "t") newTab(null, "keys");
        else if (k === "w") closeTab(active);
        else if (k === "f") openFind();
        else if (k === "l") el.querySelector(".egd-addr-field").focus();
        else if (k === "r") { if (tab().url) show(active, "reload"); }
        else if (k === "+" || k === "=") zoomTo(zoom + 25);
        else if (k === "-") zoomTo(zoom - 25);
        else if (k === "0" || k === "à") zoomTo(100);
        else return false;
        return true;
      }
      function openMenu(e) {
        e.stopPropagation();
        var r = e.currentTarget.getBoundingClientRect(), items = [
          { label: t("devices.browser.new_tab"), target: "ctx:tab", run: function () { newTab(null, "menu"); } },
          { label: t("devices.browser.new_private"), target: "ctx:private", run: function () { ctx.open("browser-private", null, "browser"); } }, "-",
          { label: t("devices.browser.find"), target: "ctx:find", run: openFind }];
        if (ctx.print && ctx.print.on()) items.push("-", { label: t("devices.print.print"), target: "ctx:print", run: function () { ctx.print.open(printable()); } });
        ctx.menu(r.left, r.bottom, "browser", items);
      }

      function tab() { return tabs[active]; }
      function newTab(url, from, background) {
        tabs.push({ history: [], index: -1, title: t("devices.browser.new_tab"), url: null });
        var n = tabs.length - 1;
        ctx.emit("tab.new", { tab: n, from: from });
        if (!background) active = n;
        if (url) go(url, from, n); else draw();
        return n;
      }

      /** Opens an address in a tab: from says how ("link", "address", ...). */
      function go(url, from, n) {
        n = n === undefined ? active : n;
        var tb = tabs[n];
        if (from === "address" && D.search && D.search.isQuery(url)) url = D.search.url(url);     // words: search for them
        url = W.normal(url, tb.url, insecure);
        if (!url) return;
        tb.history = tb.history.slice(0, tb.index + 1);
        tb.history.push(url);
        tb.index = tb.history.length - 1;
        show(n, from);
      }
      function show(n, from) {
        var tb = tabs[n], url = tb.history[tb.index];
        tb.url = url;
        var why = ctx.reach ? ctx.reach(url) : null;      // not connected, or no internet (scenario.networks)
        var found = !why && !!(web.has && web.has(url));
        tb.title = W.shown(url);
        draw();
        var page = url;
        if (!found) {
          if (n === active) { if (why) drawOffline(url, why); else drawMissing(url); }
          ctx.render();
          ctx.emit("page.open", { url: url, tab: n, found: false, from: from, offline: why || undefined });
          return;
        }
        web.load(url).then(function (html) {
          var p = W.render(html, url, { asset: web.asset, insecure: insecure, rebase: web.rebase ? web.rebase(url) : null });
          tb.title = p.title;
          tb.links = p.links.filter(function (l) { return web.has(l); });     // the links that lead to a page here
          if (n === active && tb.url === page) { shownPage = p; drawPage(p, url); }
          drawStrip();
          ctx.render();
          ctx.emit("page.open", { url: url, tab: n, found: true, from: from, title: p.title });
        });
      }

      // ------------------------------------------------------------ drawing

      function draw() { drawStrip(); drawBar(); if (!tab().url) drawNewTab(); }

      function drawStrip() {
        strip.innerHTML = "";
        strip.setAttribute("aria-label", t("devices.browser.tabs"));
        tabs.forEach(function (tb, i) {
          var on = i === active;
          var b = h("div", { "class": "egd-tab" + (on ? " egd-on" : ""), role: "presentation" }, [
            h("button", { type: "button", role: "tab", "aria-selected": on ? "true" : "false", "class": "egd-tab-title", "data-target": "tab:" + i,
              title: tb.title, text: tb.title, onclick: function () { switchTo(i); } }),
            h("button", { type: "button", "class": "egd-tab-close", "data-target": "tab-close:" + i, "aria-label": t("devices.browser.close_tab", { title: tb.title }),
              html: ctx.icon("close"), onclick: function () { closeTab(i); } })
          ]);
          b.addEventListener("auxclick", function (e) { if (e.button === 1) { e.preventDefault(); closeTab(i); } });
          b.addEventListener("mousedown", function (e) { if (e.button === 1) e.preventDefault(); });
          strip.appendChild(b);
        });
        strip.appendChild(h("button", { type: "button", "class": "egd-tab-new", "data-target": "tab-new", "aria-label": t("devices.browser.new_tab"),
          text: "+", onclick: function () { newTab(null, "button"); } }));
      }

      function drawBar() {
        var tb = tab();
        bar.innerHTML = "";
        function tool(target, icon, label, enabled, fn) {
          return h("button", { type: "button", "class": "egd-tool", "data-target": target, "aria-label": t(label), title: t(label),
            disabled: !enabled, html: ctx.icon(icon), onclick: fn });
        }
        bar.appendChild(tool("browser-back", "arrow_back", "devices.browser.back", tb.index > 0, back));
        bar.appendChild(tool("browser-forward", "arrow_forward", "devices.browser.forward", tb.index < tb.history.length - 1, forward));
        bar.appendChild(tool("browser-reload", "reload", "devices.browser.reload", !!tb.url, function () { if (tb.url) show(active, "reload"); }));
        bar.appendChild(tool("browser-home", "home_folder", "devices.browser.home", !!data.home, function () { if (data.home) go(data.home, "home"); }));
        var secure = tb.url && /^https:/.test(tb.url);
        var sign = tb.url ? h("span", { "class": "egd-addr-sign" + (secure ? "" : " egd-warn"), title: t(secure ? "devices.browser.secure" : "devices.browser.not_secure"),
          html: ctx.icon(secure ? "lock" : "warning") }) : null;
        var label = tb.url && !secure ? h("span", { "class": "egd-addr-label", text: t("devices.browser.not_secure") }) : null;
        var input = h("input", { type: "text", "class": "egd-addr-field", "data-target": "address", value: tb.url ? W.shown(tb.url) : "",
          placeholder: t("devices.browser.search"), "aria-label": t("devices.browser.address"), autocomplete: "off", spellcheck: "false" });
        input.addEventListener("focus", function () { input.select(); });
        input.addEventListener("keydown", function (e) {
          if (e.key === "Enter") { e.preventDefault(); if (input.value.trim()) go(input.value, "address"); }
          if (e.key === "Escape") { input.value = tb.url ? W.shown(tb.url) : ""; input.blur(); }
        });
        bar.appendChild(h("div", { "class": "egd-addr-box" }, [sign, label, input]));
        if (priv) bar.appendChild(h("span", { "class": "egd-private-mark", text: t("devices.browser.private") }));
        bar.appendChild(tool("browser-menu", "more", "devices.browser.menu", true, openMenu));
      }

      function drawPage(p, url) {
        if (found) closeFind();
        view.innerHTML = "";
        view.appendChild(p.body);
        wire(p.body, url);
        view.scrollTop = 0;
        var frag = url.split("#")[1];
        if (frag) scrollTo(frag);
      }
      function drawOffline(url, why) {
        view.innerHTML = "";
        view.appendChild(h("div", { "class": "egd-web-missing", "data-target": "offline" }, [
          h("span", { "class": "egd-web-missing-icon", html: ctx.icon(why === "no-internet" ? "wifi_alert" : "wifi_off") }),
          h("h1", { text: t(why === "not-here" ? "devices.browser.cant_reach_title" : "devices.browser.no_internet_title") }),
          h("p", { text: t("devices.browser.why_" + why.replace("-", "_"), { host: D.net.host(url) }) })
        ]));
        shownPage = null;
      }
      function drawMissing(url) {
        view.innerHTML = "";
        view.appendChild(h("div", { "class": "egd-web-missing" }, [
          h("span", { "class": "egd-web-missing-icon", html: ctx.icon("wifi_off") }),
          h("h1", { text: t("devices.browser.missing_title") }),
          h("p", { text: t("devices.browser.missing", { url: W.shown(url) }) }),
          h("p", { text: t("devices.browser.missing_why") })
        ]));
        shownPage = null;
      }
      function drawNewTab() {
        view.innerHTML = "";
        var kids = [h("h1", { "class": "egd-web-newtab-title", text: t(priv ? "devices.browser.private_title" : "devices.browser.new_tab") })];
        if (priv) kids.push(h("p", { text: t("devices.browser.private_about") }));
        (data.shortcuts || []).forEach(function (s) {
          kids.push(h("button", { type: "button", "class": "egd-web-shortcut", "data-target": "shortcut:" + s.url, onclick: function () { go(s.url, "shortcut"); } },
            [h("strong", { text: s.title }), h("span", { text: W.shown(W.normal(s.url, null, insecure)) })]));
        });
        view.appendChild(h("div", { "class": "egd-web-newtab" }, kids));
      }

      // Links follow the browser's rules: a click opens here, a middle click or Ctrl+click opens a new tab, and the
      // right-click menu offers both. The address shows at the bottom while the pointer is on a link.
      function wire(body, url) {
        Array.prototype.forEach.call(body.querySelectorAll("[data-href]"), function (a) {
          var to = a.getAttribute("data-href");
          function open(e, inNew) {
            if (to.split("#")[0] === url.split("#")[0] && to.indexOf("#") >= 0) { scrollTo(to.split("#")[1]); return; }
            ctx.emit("link.tap", { url: to.split("#")[0], newTab: !!inNew });
            if (inNew) { newTab(to, "link", true); ctx.say(t("devices.browser.opened_in_tab")); }
            else go(to, "link");
          }
          a.addEventListener("click", function (e) { e.preventDefault(); open(e, e.ctrlKey || e.metaKey); });
          a.addEventListener("mousedown", function (e) { if (e.button === 1) e.preventDefault(); });
          a.addEventListener("auxclick", function (e) { if (e.button === 1) { e.preventDefault(); open(e, true); } });
          a.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); open(e, e.ctrlKey || e.metaKey); } });
          a.addEventListener("contextmenu", function (e) {
            e.preventDefault(); e.stopPropagation();
            if (e.ctrlKey) { open(e, true); return; }            // Ctrl+click on a Mac
            ctx.menu(e.clientX, e.clientY, "link", [
              { label: t("devices.browser.open_link"), target: "ctx:open-link", run: function () { open(e, false); } },
              { label: t("devices.browser.open_link_tab"), target: "ctx:new-tab", run: function () { open(e, true); } }
            ]);
          });
          a.addEventListener("pointerenter", function () { hover = to; status.textContent = W.shown(to); status.hidden = false; });
          a.addEventListener("pointerleave", function () { if (hover === to) { status.hidden = true; } });
          a.addEventListener("focus", function () { status.textContent = W.shown(to); status.hidden = false; });
          a.addEventListener("blur", function () { status.hidden = true; });
        });
        if (site(url)) {
          Array.prototype.forEach.call(body.querySelectorAll("button, input"), function (x) {
            x.setAttribute("data-target", "page:" + (x.getAttribute("data-id") || x.getAttribute("name")));
            if (x.tagName === "INPUT") x.setAttribute("autocomplete", "off");
          });
          var pw = body.querySelector('[name="password"]');
          if (pw && pw.closest("[data-form]")) pw.closest("[data-form]").classList.add("egd-column");
          if (pw && ctx.state.saved.indexOf(host(url)) >= 0 && !priv) pw.value = site(url).password;       // saved: anyone here can sign in
          Array.prototype.forEach.call(body.querySelectorAll("[data-form] input"), function (i) {
            i.addEventListener("keydown", function (e) { var go1 = i.closest("[data-form]").querySelector("button"); if (e.key === "Enter" && go1) { e.preventDefault(); go1.click(); } });
          });
        }
        if (D.search) D.search.bind(body, function (to) { go(to, "search"); });
        if (made) made.bind(body, url);
        Array.prototype.forEach.call(body.querySelectorAll("button"), function (b) {
          b.addEventListener("click", function () {
            var form = b.closest("[data-form]") || body;
            var filled = Array.prototype.filter.call(form.querySelectorAll("input, textarea"), function (i) { return i.value !== ""; })
              .map(function (i) { return i.getAttribute("name") || i.getAttribute("data-id") || ""; });
            ctx.emit("page.button", { url: url, id: b.getAttribute("data-id") || b.textContent.trim(), filled: filled });
            siteButton(b.getAttribute("data-id"), form, url);
          });
        });
      }
      status.hidden = true;

      function scrollTo(id) {
        var target = view.querySelector("#" + (window.CSS && CSS.escape ? CSS.escape("w-" + id) : "w-" + id));
        if (target && target.scrollIntoView) target.scrollIntoView({ block: "start" });
      }

      // ------------------------------------------------------------ moving around

      function back() { if (made && made.back()) return; var tb = tab(); if (tb.index > 0) { tb.index--; show(active, "back"); } }
      function forward() { var tb = tab(); if (tb.index < tb.history.length - 1) { tb.index++; show(active, "forward"); } }
      function switchTo(i) {
        if (i === active) return;
        active = i;
        var tb = tab();
        draw();
        if (tb.url) show(active, "switch");
        ctx.emit("tab.switch", { tab: i });
        ctx.render();
      }
      function closeTab(i) {
        if (tabs[i] && tabs[i].url) closed.push(tabs[i].url);
        tabs.splice(i, 1);
        if (!tabs.length) { tabs.push({ history: [], index: -1, title: "", url: null }); ctx.emit("tab.close", { tab: i }); ctx.closeMe(); return; }
        if (active >= tabs.length || i < active) active = Math.max(0, active - 1);
        ctx.emit("tab.close", { tab: i });                    // the last tab closes the window, as browsers do
        draw();
        if (tab().url) show(active, "switch");
        ctx.render();
      }

      el.addEventListener("keydown", function (e) {
        if (e.altKey && e.key === "ArrowLeft") { e.preventDefault(); back(); }
        if (e.altKey && e.key === "ArrowRight") { e.preventDefault(); forward(); }
      });

      // args.tabs: the tabs open at first; args.closed: tabs closed a moment ago (Ctrl+Shift+T brings them back).
      if (args && args.closed) closed = args.closed.slice();
      if (args && args.tabs) args.tabs.forEach(function (u) { newTab(u, "setup"); });
      else newTab(args && args.url || (priv ? null : data.start || data.home) || null, "setup");
      return {
        el: el, printable: printable, keys: shortcuts,
        show: function (a) { if (a && a.url) go(a.url, "setup"); },
        title: function () { return tab().title + " – " + t(priv ? "devices.app.browser_private" : "devices.app.browser"); },
        redraw: function () { draw(); if (tab().url) show(active, "switch"); },
        state: function () {
          var tb = tab();
          return { tabs: tabs.map(function (x) { return { url: x.url, title: x.title }; }), active: active, url: tb.url,
                   canBack: tb.index > 0, canForward: tb.index < tb.history.length - 1, links: (tb.links || []).slice(0, 60), offer: offer, made: made ? made.state() : null, "private": !!priv, find: found ? { text: found.text, count: found.count } : null, finding: !findBar.hidden, zoom: zoom, closed: closed.length,
                   filled: Array.prototype.filter.call(view.querySelectorAll("[data-form] input"), function (i) { return i.value !== ""; }).map(function (i) { return i.name; }) };
        }
      };
    }
  }); }
  browser("browser", false);
  browser("browser-private", true);
})();
