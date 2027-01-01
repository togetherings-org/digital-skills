/*
  Edugame Devices: made-up websites with forms that work, and a password manager, on the phone and on the computer.

  scenario.browser.made = { "https://class.faya/join": { title, html, values: { news: true }, files: { cv: [{ name, size }] },
                                                         forms: { join: { check: [rules], to, sms, account, set } } } }
  scenario.browser.kept: what earlier pages were sent, at first.
  The html is the page (devices/web.js shows it). {{name}} in it is what was sent from a field called name, on this page
  or an earlier one; fields keep what was sent too (never passwords). values: what fields hold at first (true: ticked).
  A button with data-id "join" sends its form: every rule in check is tried, and what's wrong is said under its field.
  A rule: { field, rule, value, say: the words }. rule: "need" (something in it, chosen, or ticked), "min" (that many
  characters), "is" (exactly that), "not" (none of these: a list, in small letters), "without" (has none of these in
  it), "match" (a regular expression, as text), or "size" (a file of that many MB at most).
  When all is right: set (values kept), sms { from, text } (a text message comes: on a computer, to the learner's phone),
  account { user: field, password: field } (for the password manager), then the page `to`.
  <button data-id="file:cv"> opens the page's list of files to choose from. <p title="Card for"> with radio buttons or
  tick boxes in it is a group with that name. Password fields get a Show button.

  More parts add to these pages (load them after this file): D.siteApps (a page with app: "mail" is an app of its own:
  devices/mail.js), D.siteButtons (buttons whose data-id starts with a name: "get:guide", devices/downloads.js),
  D.siteForms (what else a form does once it's right, and what a page's starts: { ... } does as it opens:
  devices/signin.js), and D.siteRules (more rules). Each gets the api that parts() makes.

  scenario.vault = { master, locked: true, items: [{ host, name, user, password }] }: the password manager, an app
  ("vault") on both devices. In the browser it offers a strong password for a field called new-password, and fills in
  user and password on the site they're saved for, and on no other.

  Events: form.sent {url, id, values, kept}, form.refused {url, id, fields}, form.change {url, name}, site.show {url, name,
  value, shown}, file.choose {url, name, file}, sms.arrive {from}, vault.unlock, vault.refused, vault.lock, vault.open
  {host}, vault.show {host}, vault.copy {host, what}, vault.suggest {host}, vault.fill {host}, vault.save {host, saved}.
  The browser's state().made: { fields: { name: what's in it now }, kept, suggested, sms, offer, choosing }.
  Targets: page:<name or data-id>, page:<name>:<value> (a radio button), page:show:<name>, file-pick:<n>, vault:suggest,
  vault:fill, save-password:yes, save-password:no, sms-close; in the app: vault-master, vault-unlock, vault-lock,
  vault-item:<host>, vault-back, vault-show, vault-copy.
*/
(function () {
  "use strict";
  var D = window.EdugameDevices;
  function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function host(url) { return String(url || "").split("/")[2] || ""; }
  function plain(url) { return String(url || "").split(/[?#]/)[0]; }
  function escapeHtml(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }

  /** A text message that just came, shown over an app. where: a line above it ("On your phone"), or null. */
  D.smsCard = function (ctx, sms, close) {
    var h = ctx.h;
    return h("div", { "class": "egd-sms", role: "status", "data-target": "sms" }, [
      h("span", { "class": "egd-sms-icon", html: ctx.icon("messages") }),
      h("div", { "class": "egd-sms-text" }, [sms.where ? h("span", { "class": "egd-sms-where", text: sms.where }) : null,
        h("strong", { text: sms.from }), h("span", { text: sms.text })]),
      close ? h("button", { type: "button", "class": "egd-sms-close", "data-target": "sms-close", "aria-label": ctx.t("devices.pc.close"), html: ctx.icon("close"), onclick: close }) : null]);
  };

  D.siteApps = D.siteApps || {}; D.siteButtons = D.siteButtons || {}; D.siteForms = D.siteForms || {}; D.siteRules = D.siteRules || {};

  // ------------------------------------------------------------------ the password manager's passwords

  var LETTERS = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  function strong() {
    var s = "";
    for (var i = 0; i < 16; i++) s += (i && i % 4 === 0 ? "-" : "") + LETTERS.charAt(Math.floor(Math.random() * LETTERS.length));
    return s;
  }
  function vaultItem(vault, at) { return vault ? (vault.items || []).filter(function (x) { return x.host === at; })[0] || null : null; }
  function vaultSave(vault, at, user, password) {
    var x = vaultItem(vault, at);
    if (!x) { x = { host: at, name: at }; (vault.items = vault.items || []).push(x); }
    if (user) x.user = user;
    x.password = password;
  }
  function usedOn(vault, x) { return vault.items.filter(function (y) { return y.password === x.password; }).length; }

  // ------------------------------------------------------------------ websites, for one browser window or app

  /** ctx: the browser's; go(url): opens a page in it; phone: whether it's the phone's own browser. Null without made pages. */
  D.site = function (ctx, go, phone) {
    var made = ctx.data && ctx.data.made;
    if (!made) return null;
    var h = ctx.h, t = ctx.t, vault = ctx.scenario.vault || null;
    var kept = JSON.parse(JSON.stringify(ctx.data.kept || {})), body = null, here = null, sms = null, offer = null, suggested = null, choosing = null, chosen = {}, drafts = {};      // drafts: what's typed but not sent, by page
    var bar = h("div", { "class": "egd-made-bar", hidden: true });
    function page(url) { return own(made, plain(url)) ? made[plain(url)] : null; }
    function emit(type, detail) { ctx.emit(type, detail); }
    // What the other parts are given: cards under the address bar (sticky ones stay when another page opens), a place to
    // keep things, and words for the state.
    var cards = {}, mem = {}, told = {}, app = null;
    var api = { ctx: ctx, h: h, t: t, phone: phone, go: go, emit: emit, told: told, kept: kept,
      here: function () { return here; }, page: function () { return page(here); }, body: function () { return body; },
      mem: function (k) { return (mem[k] = mem[k] || {}); },
      card: function (k, el, sticky) { if (el) cards[k] = { el: el, sticky: !!sticky }; else delete cards[k]; drawBar(); },
      live: function () { return !ctx.live || ctx.live(); } };
    function starts(what) { Object.keys(what || {}).forEach(function (k) { if (D.siteForms[k]) D.siteForms[k](api, what[k]); }); }

    function drawBar() {
      bar.innerHTML = "";
      Object.keys(cards).forEach(function (k) { bar.appendChild(cards[k].el); });
      if (sms) bar.appendChild(D.smsCard(ctx, { from: sms.from, text: sms.text, where: t(phone ? "devices.site.sms" : "devices.site.sms_phone") }, function () { sms = null; drawBar(); }));
      if (offer) bar.appendChild(h("div", { "class": "egd-made-offer", role: "group" }, [
        h("span", { text: t("devices.browser.save_password", { host: offer.host }) }),
        h("button", { type: "button", "data-target": "save-password:no", text: t("devices.browser.dont_save"), onclick: function () { answer(false); } }),
        h("button", { type: "button", "data-target": "save-password:yes", text: t("devices.notes.save"), onclick: function () { answer(true); } })]));
      bar.hidden = !sms && !offer && !Object.keys(cards).length;
    }
    function answer(saved) {
      var o = offer;
      offer = null; drawBar();
      if (saved) vaultSave(vault, o.host, o.user, o.password);
      emit("vault.save", { host: o.host, saved: saved });
    }

    function inputs(name) { return Array.prototype.filter.call(body ? body.querySelectorAll("input, select, textarea") : [], function (i) { return !name || i.name === name; }); }
    function values() {
      var v = {};
      inputs().forEach(function (i) {
        if (!i.name) return;
        if (i.type === "checkbox") v[i.name] = i.checked;
        else if (i.type === "radio") { if (i.checked) v[i.name] = i.value; else if (!own(v, i.name)) v[i.name] = ""; }
        else v[i.name] = i.value;
      });
      Object.keys((page(here) || {}).files || {}).forEach(function (k) { v[k] = chosen[k] ? chosen[k].name : ""; });
      return v;
    }
    function right(r, v) {
      var text = typeof v === "string" ? v.trim() : v, low = String(text).toLowerCase();
      switch (r.rule) {
        case "need": return text !== "" && text !== false && text !== undefined;
        case "min": return String(v).length >= r.value;
        case "is": return v === r.value || text === r.value;
        case "not": return r.value.indexOf(low) < 0;
        case "without": return !r.value.some(function (x) { return low.indexOf(x) >= 0; });
        case "match": return new RegExp(r.value).test(text);
        case "size": return !chosen[r.field] || chosen[r.field].size <= r.value;
      }
      return D.siteRules[r.rule] ? D.siteRules[r.rule](api, String(v || "").replace(/\s/g, ""), r.value) : true;
    }
    function spot(name) { return body.querySelector('[data-target="page:' + name + '"], [data-target^="page:' + name + ':"], [data-target="page:file:' + name + '"]'); }
    function send(id) {
      var p = page(here), f = p && p.forms && p.forms[id], v = values(), wrong = {}, url = here;
      if (!f) return;
      Array.prototype.forEach.call(body.querySelectorAll(".egd-made-error"), function (e) { e.parentNode.removeChild(e); });
      Array.prototype.forEach.call(body.querySelectorAll("[aria-invalid]"), function (e) { e.removeAttribute("aria-invalid"); e.removeAttribute("aria-describedby"); });
      (f.check || []).forEach(function (r) {
        if (own(wrong, r.field) || right(r, v[r.field])) return;
        wrong[r.field] = r.say;
        var at = spot(r.field), block = at && (at.closest("p, div[data-form]") || at.parentNode), eid = "egd-err-" + r.field;
        if (!block) return;
        block.appendChild(h("span", { "class": "egd-made-error", role: "alert", id: eid }, [h("span", { html: ctx.icon("warning") }), h("span", { text: r.say })]));
        at.setAttribute("aria-invalid", "true"); at.setAttribute("aria-describedby", eid);
      });
      var names = Object.keys(wrong);
      if (names.length) {
        var first = spot(names[0]);
        if (first) { first.focus(); if (first.scrollIntoView) first.scrollIntoView({ block: "nearest" }); }
        emit("form.refused", { url: url, id: id, fields: names });
        return;
      }
      Object.keys(v).forEach(function (k) { if (!/password|pin|code/.test(k)) kept[k] = v[k]; });
      Object.keys(f.set || {}).forEach(function (k) { kept[k] = f.set[k]; });
      sms = f.sms || null;
      delete drafts[plain(url)];
      var a = f.account;
      if (a && vault) {
        var user = v[a.user] || kept[a.user] || "", pw = v[a.password], at = host(url), had = vaultItem(vault, at);
        if (suggested && suggested === pw) vaultSave(vault, at, user, pw);
        else if (!had || had.password !== pw) offer = { host: at, user: user, password: pw };
      }
      suggested = null;
      drawBar();
      if (f.to) go(f.to);
      starts(f);
      emit("form.sent", { url: url, id: id, values: v, kept: JSON.parse(JSON.stringify(kept)) });
      if (sms) { ctx.say(sms.from + ": " + sms.text); emit("sms.arrive", { from: sms.from }); }
    }

    function fillIn(i, value) { i.value = value; }
    function chip(target, icon, strongText, text, run) {
      return h("button", { type: "button", "class": "egd-made-chip", "data-target": target, onclick: run }, [
        h("span", { html: ctx.icon(icon) }), h("span", {}, [h("strong", { text: strongText }), h("span", { text: text })])]);
    }
    function passwordField(i) {
      var name = i.name, label = i.closest("label") || i.parentNode;
      i.setAttribute("autocomplete", "off"); i.setAttribute("autocapitalize", "none"); i.setAttribute("spellcheck", "false");
      var row = h("span", { "class": "egd-made-password" });
      i.parentNode.insertBefore(row, i);
      row.appendChild(i);
      var eye = h("button", { type: "button", "data-target": "page:show:" + name, "aria-pressed": "false", text: t("devices.site.show"), onclick: function (e) {
        e.preventDefault(); reveal(i.type === "password"); emit("site.show", { url: here, name: name, value: i.value, shown: i.type === "text" }); } });
      function reveal(on) { i.type = on ? "text" : "password"; eye.textContent = t(on ? "devices.site.hide" : "devices.site.show"); eye.setAttribute("aria-pressed", on ? "true" : "false"); }
      row.appendChild(eye);
      if (!vault) return;
      var after = label.parentNode, at = host(here);
      if (name === "new-password") after.appendChild(chip("vault:suggest", "key", t("devices.vault.suggest"), t("devices.vault.suggest_about"), function () {
        suggested = strong(); fillIn(i, suggested); reveal(true); emit("vault.suggest", { host: at }); }));
      else if (name === "password") {
        var x = vaultItem(vault, at);
        if (x) after.appendChild(chip("vault:fill", "key", t("devices.vault.fill", { user: x.user }), t("devices.vault.fill_about", { host: at }), function () {
          var u = inputs("user")[0]; if (u) fillIn(u, x.user); fillIn(i, x.password); emit("vault.fill", { host: at }); }));
        else after.appendChild(h("span", { "class": "egd-made-none" }, [h("span", { html: ctx.icon("key") }), h("span", { text: t("devices.vault.none_here", { host: at }) })]));
      }
    }
    function fileField(b) {
      var name = b.getAttribute("data-id").slice(5), files = (page(here).files || {})[name] || [], block = b.parentNode;
      var said = h("span", { "class": "egd-made-file" }), list = h("span", { "class": "egd-made-files", role: "group", hidden: true });
      function show() { said.textContent = chosen[name] ? chosen[name].name + " (" + D.size(chosen[name].size, t) + ")" : t("devices.site.no_file"); }
      files.forEach(function (f, n) {
        list.appendChild(h("button", { type: "button", "data-target": "file-pick:" + n, onclick: function () {
          chosen[name] = f; choosing = null; list.hidden = true; show(); b.focus(); emit("file.choose", { url: here, name: name, file: f.name }); } },
          [h("span", { html: ctx.icon(f.icon || "file") }), h("span", { text: f.name }), h("span", { text: D.size(f.size, t) })]));
      });
      show();
      b.setAttribute("data-target", "page:file:" + name);
      b.addEventListener("click", function () { choosing = list.hidden ? name : null; list.hidden = !list.hidden; });
      block.appendChild(said); block.appendChild(list);
    }

    /** A page that just opened: its fields, buttons, and what they held before. */
    function bind(el, url) {
      var p = page(url), moved = plain(here) !== plain(url);
      here = url; choosing = null; suggested = null; app = null;
      if (moved) Object.keys(cards).forEach(function (k) { if (!cards[k].sticky) delete cards[k]; });
      drawBar();
      if (!p) { body = null; return; }
      body = el; chosen = {};
      el.classList.add("egd-made");
      if (p.app && D.siteApps[p.app]) { app = D.siteApps[p.app](api, el, p); return; }
      Array.prototype.forEach.call(el.querySelectorAll("p[title]"), function (g) {
        var title = g.getAttribute("title");
        g.removeAttribute("title");
        g.setAttribute("role", g.querySelector('[type="radio"]') ? "radiogroup" : "group"); g.setAttribute("aria-label", title);
        g.classList.add("egd-made-group");
        g.insertBefore(h("span", { "class": "egd-made-label", "aria-hidden": "true", text: title }), g.firstChild);
      });
      inputs().forEach(function (i) {
        var draft = drafts[plain(url)] || {}, v = own(draft, i.name) ? draft[i.name] : own(kept, i.name) ? kept[i.name] : p.values && own(p.values, i.name) ? p.values[i.name] : undefined, radio = i.type === "radio";
        i.setAttribute("data-target", "page:" + i.name + (radio ? ":" + i.value : ""));
        if (i.type !== "password") i.setAttribute("autocomplete", "off");
        if (v !== undefined) { if (radio) i.checked = i.value === v; else if (i.type === "checkbox") i.checked = !!v; else i.value = v; }
        i.addEventListener(radio || i.type === "checkbox" || i.tagName === "SELECT" ? "change" : "input", function () {
          if (i.type !== "password") (drafts[plain(url)] = drafts[plain(url)] || {})[i.name] = i.type === "checkbox" ? i.checked : i.value;
          emit("form.change", { url: url, name: i.name });
        });
        i.addEventListener("keydown", function (e) {
          var b = el.querySelector("button[data-send]");
          if (e.key === "Enter" && i.type !== "checkbox" && !radio && b) { e.preventDefault(); b.click(); }
        });
      });
      inputs().forEach(function (i) { if (i.type === "password") passwordField(i); });
      Array.prototype.forEach.call(el.querySelectorAll("button[data-id]"), function (b) {
        var id = b.getAttribute("data-id");
        if (id.indexOf("file:") === 0) { fileField(b); return; }
        var part = id.split(":");
        if (part.length > 1 && D.siteButtons[part[0]]) { b.setAttribute("data-target", "page:" + id); D.siteButtons[part[0]](api, b, part[1], p); return; }
        b.setAttribute("data-target", "page:" + id);
        b.setAttribute("data-send", "");
        b.addEventListener("click", function () { send(id); });
      });
      if (moved) starts(p.starts);
    }

    return {
      bar: bar, bind: bind,
      back: function () { return !!(api.onback && api.onback()) || !!(app && app.back && app.back()); },
      wrap: function (web) {
        var x = {};
        Object.keys(web || {}).forEach(function (k) { x[k] = web[k]; });
        x.has = function (url) { return !!page(url) || !!(web && web.has && web.has(url)); };
        x.load = function (url) {
          var p = page(url);
          return p ? Promise.resolve("<title>" + escapeHtml(p.title) + "</title>" + p.html.replace(/\{\{([\w-]+)\}\}/g, function (m, k) { return own(kept, k) ? escapeHtml(kept[k]) : ""; })) : web.load(url);
        };
        return x;
      },
      state: function () { return { fields: body ? values() : {}, kept: JSON.parse(JSON.stringify(kept)), suggested: !!suggested, sms: sms ? sms.text : null, offer: offer ? offer.host : null, choosing: choosing,
        more: JSON.parse(JSON.stringify(told)), codes: D.otpCodes ? D.otpCodes(ctx) : {}, app: app && app.state ? app.state() : null }; }
    };
  };

  // ------------------------------------------------------------------ Passwords, the app

  function app(ctx) {
    var h = ctx.h, t = ctx.t, vault = ctx.scenario.vault || { items: [] }, open = null, shown = false, error = false;
    var el = h("div", { "class": "egd-vault" });
    if (!vault.items) vault.items = [];
    function button(target, words, run, plainOne) { return h("button", { type: "button", "class": "egd-vault-btn" + (plainOne ? " egd-vault-quiet" : ""), "data-target": target, text: words, onclick: run }); }
    function redraw() { draw(); if (ctx.render) ctx.render(); }
    function unlock(input) {
      if (input.value !== vault.master) { error = true; redraw(); ctx.emit("vault.refused"); return; }
      error = false; vault.locked = false; redraw(); ctx.emit("vault.unlock");
    }
    function draw() {
      el.innerHTML = "";
      if (vault.locked) {
        var input = h("input", { type: "password", "data-target": "vault-master", autocomplete: "off", "aria-invalid": error ? "true" : null });
        input.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); unlock(input); } });
        input.addEventListener("input", function () { ctx.emit("form.change", { name: "vault-master" }); });
        el.appendChild(h("h2", { text: t("devices.vault.locked"), tabindex: "-1", "data-focus": true }));
        el.appendChild(h("label", { "class": "egd-vault-field" }, [h("span", { text: t("devices.vault.master") }), input]));
        if (error) el.appendChild(h("p", { "class": "egd-made-error", role: "alert" }, [h("span", { html: ctx.icon("warning") }), h("span", { text: t("devices.vault.wrong") })]));
        el.appendChild(button("vault-unlock", t("devices.vault.unlock"), function () { unlock(input); }));
        return;
      }
      var x = open && vaultItem(vault, open);
      if (x) {
        el.appendChild(button("vault-back", t("devices.vault.all"), function () { open = null; shown = false; redraw(); }, true));
        el.appendChild(h("h2", { text: x.name, tabindex: "-1", "data-focus": true }));
        el.appendChild(h("dl", {}, [h("dt", { text: t("devices.vault.site") }), h("dd", { text: x.host }), h("dt", { text: t("devices.vault.user") }), h("dd", { text: x.user }),
          h("dt", { text: t("devices.vault.password") }), h("dd", { "class": "egd-vault-secret", text: shown ? x.password : "••••••••••••" })]));
        if (usedOn(vault, x) > 1) el.appendChild(h("p", { "class": "egd-vault-warn" }, [h("span", { html: ctx.icon("warning") }), h("span", { text: t("devices.vault.reused", { n: usedOn(vault, x) }) })]));
        el.appendChild(h("div", { "class": "egd-vault-row" }, [
          button("vault-show", t(shown ? "devices.site.hide" : "devices.site.show"), function () { shown = !shown; redraw(); if (shown) ctx.emit("vault.show", { host: x.host }); }, true),
          button("vault-copy", t("devices.vault.copy"), function () { if (ctx.copy) ctx.copy(x.password); else ctx.say(t("devices.kb.copied")); ctx.emit("vault.copy", { host: x.host }); }, true)]));
        return;
      }
      el.appendChild(h("h2", { text: t("devices.app.vault"), tabindex: "-1", "data-focus": true }));
      var list = h("div", { "class": "egd-vault-list", role: "list" });
      vault.items.forEach(function (i) {
        list.appendChild(h("div", { role: "listitem" }, [h("button", { type: "button", "data-target": "vault-item:" + i.host, onclick: function () { open = i.host; shown = false; redraw(); ctx.emit("vault.open", { host: i.host }); } }, [
          h("strong", { text: i.name }), h("span", { text: i.user + " · " + i.host }),
          usedOn(vault, i) > 1 ? h("span", { "class": "egd-vault-warn" }, [h("span", { html: ctx.icon("warning") }), h("span", { text: t("devices.vault.reused", { n: usedOn(vault, i) }) })]) : null])]));
      });
      el.appendChild(list);
      el.appendChild(button("vault-lock", t("devices.vault.lock"), function () { vault.locked = true; open = null; redraw(); ctx.emit("vault.lock"); }, true));
    }
    draw();
    return { el: el, redraw: draw, show: draw, title: function () { return t("devices.app.vault"); },
      back: function () { if (!open) return false; open = null; shown = false; draw(); return true; },
      state: function () { var i = el.querySelector("input"); return { locked: !!vault.locked, open: open, typed: i ? i.value : "", hosts: vault.items.map(function (x) { return x.host; }) }; } };
  }
  D.registerApp({ id: "vault", name: "devices.app.vault", icon: "key", color: "#3b4a8c", extra: true, needs: "vault", open: function (ctx) {
    var a = app(ctx);
    a.el = ctx.h("div", { "class": "egd-app egd-simple" }, [a.el]);
    return a;
  } });
  D.registerDesktopApp({ id: "vault", name: "devices.app.vault", icon: "key", color: "#3b4a8c", extra: true, needs: "vault", width: 460, height: 380, open: app });
})();
