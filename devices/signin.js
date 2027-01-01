/*
  Edugame Devices: other ways to prove it's you, for the made-up websites (load it after devices/site.js): approving a
  sign-in on the phone, passkeys, and Authenticator, the phone's app that makes codes.

  A form of scenario.browser.made, once it's right, or a page as it opens (starts: { ... }), can have:
  approve: { site, number, choices: [12, 47, 83], to, no }   a question on the phone: is it you? Tap the number that the
                                                  page shows. The right one opens `to`; "No" opens `no`.
  passkey: { site, user, to }                     the phone's or computer's own question: use your screen lock
  <button data-id="otp:class"> adds an account to Authenticator and opens it (on the phone), as a link or a QR code does.
  The rule { field: "code", rule: "totp", value: "class" } takes a code that Authenticator has shown for that account. Codes
  change every 30 seconds, but an older one still works here: nobody is hurried.

  scenario.authenticator = { accounts: [{ id, name, user }], waiting: { class: { name, user } } } (waiting: what "otp:class" adds).
  Events: approve.ask {site}, approve.yes {site}, approve.wrong {site, number}, approve.no {site}, passkey.ask {site},
  passkey.use {site}, passkey.cancel {site}, otp.add {id}. The made state's more: { approve: the number, or null, passkey:
  true while it asks }, and codes: each account's latest shown code. Authenticator's state() is { accounts: [ids], codes }.
  Targets: approve:<number>, approve:no, passkey:ok, passkey:no, page:otp:<id>, otp:<id> (copies the code).
*/
(function () {
  "use strict";
  var D = window.EdugameDevices, EVERY = 30;
  function card(api, icon, where, title, text, buttons) {
    var h = api.h;
    return h("div", { "class": "egd-sms egd-ask", role: "group", "aria-label": title }, [h("span", { "class": "egd-sms-icon", html: api.ctx.icon(icon) }),
      h("div", { "class": "egd-sms-text" }, [h("span", { "class": "egd-sms-where", text: where }), h("strong", { text: title }), h("span", { role: "status", text: text }), h("div", { "class": "egd-ask-row" }, buttons)])]);
  }
  function button(api, target, words, run, quiet) { return api.h("button", { type: "button", "class": "egd-vault-btn" + (quiet ? " egd-vault-quiet" : ""), "data-target": target, text: words, onclick: run }); }

  D.siteForms.approve = function (api, a) {
    var t = api.t;
    function close() { api.told.approve = null; api.card("approve", null); }
    function draw(text) {
      var row = (a.choices || [a.number]).map(function (n) { return button(api, "approve:" + n, String(n), function () {
        if (n !== a.number) { draw(t("devices.signin.wrong_number")); api.emit("approve.wrong", { site: a.site, number: n }); return; }
        close(); if (a.to) api.go(a.to); api.emit("approve.yes", { site: a.site });
      }, true); });
      row.push(button(api, "approve:no", t("devices.signin.not_me"), function () { close(); if (a.no) api.go(a.no); api.emit("approve.no", { site: a.site }); }, true));
      api.card("approve", card(api, "shield", t(api.phone ? "devices.signin.notification" : "devices.signin.on_phone"), t("devices.signin.is_it_you", { site: a.site }), text, row), true);
    }
    api.told.approve = a.number;
    draw(t("devices.signin.tap_number"));
    api.emit("approve.ask", { site: a.site });
  };

  D.siteForms.passkey = function (api, a) {
    var t = api.t;
    function close() { api.told.passkey = false; api.card("passkey", null); }
    api.told.passkey = true;
    api.card("passkey", card(api, "touch", t("devices.signin.passkey"), t("devices.signin.passkey_ask", { site: a.site, user: a.user }), t("devices.signin.passkey_how"), [
      button(api, "passkey:ok", t("devices.signin.passkey_ok"), function () { close(); if (a.to) api.go(a.to); api.emit("passkey.use", { site: a.site }); }),
      button(api, "passkey:no", t("devices.signin.cancel"), function () { close(); api.emit("passkey.cancel", { site: a.site }); }, true)]), true);
    api.emit("passkey.ask", { site: a.site });
  };

  // ------------------------------------------------------------------ Authenticator

  function book(ctx) { var a = ctx.scenario.authenticator = ctx.scenario.authenticator || {}; a.accounts = a.accounts || []; a.shown = a.shown || {}; return a; }
  function turn() { return Math.floor(Date.now() / 1000 / EVERY); }
  function left() { return EVERY - Math.floor(Date.now() / 1000) % EVERY; }
  // Six digits from the account and the time, as real ones are (without the secret key: nothing here is secret).
  function codeFor(id, n) {
    var x = (n * 7919 + 104729) % 2147483647;
    for (var i = 0; i < id.length; i++) x = (x * 31 + id.charCodeAt(i)) % 2147483647;
    return String(100000 + (x * 48271) % 900000);
  }
  D.siteRules.totp = function (api, value, id) { return (book(api.ctx).shown[id] || []).indexOf(value) >= 0; };
  D.siteButtons.otp = function (api, b, id) {
    var a = book(api.ctx);
    b.classList.add("egd-made-get");
    b.insertBefore(api.h("span", { html: api.ctx.icon("key"), "aria-hidden": "true" }), b.firstChild);
    b.addEventListener("click", function () {
      var w = (a.waiting || {})[id];
      if (w && !a.accounts.some(function (x) { return x.id === id; })) { a.accounts.push({ id: id, name: w.name, user: w.user }); api.emit("otp.add", { id: id }); }
      api.ctx.open("authenticator", {});
    });
  };

  D.registerApp({ id: "authenticator", name: "devices.app.authenticator", icon: "shield", color: "#35507a", extra: true, needs: "authenticator", open: function (ctx) {
    var h = ctx.h, t = ctx.t, a = book(ctx), timer = null, drawn = null;
    var box = h("div", { "class": "egd-vault" }), el = h("div", { "class": "egd-app egd-simple" }, [box]), count = h("p", { "class": "egd-otp-left" });
    function code(x) { return codeFor(x.id, turn()); }
    function draw() {
      drawn = turn();
      box.innerHTML = "";
      box.appendChild(h("h2", { text: t("devices.app.authenticator"), tabindex: "-1", "data-focus": true }));
      if (!a.accounts.length) { box.appendChild(h("p", { text: t("devices.signin.otp_none") })); return; }
      var list = h("div", { "class": "egd-vault-list", role: "list" });
      a.accounts.forEach(function (x) {
        var c = code(x), shown = a.shown[x.id] = a.shown[x.id] || [];
        if (shown.indexOf(c) < 0) shown.push(c);
        list.appendChild(h("div", { role: "listitem" }, [h("button", { type: "button", "data-target": "otp:" + x.id, onclick: function () { ctx.copy(c); } }, [
          h("strong", { text: x.name }), h("span", { text: x.user }), h("span", { "class": "egd-otp-code", text: c.slice(0, 3) + " " + c.slice(3) })])]));
      });
      box.appendChild(list);
      box.appendChild(count);
      say();
    }
    function say() { count.textContent = t("devices.signin.otp_left", { n: left() }); }
    // The seconds count down while the app is on the screen.
    function run() {
      if (timer) clearInterval(timer);
      timer = setInterval(function () {
        if (!ctx.live() || !el.isConnected) { clearInterval(timer); timer = null; return; }
        if (turn() !== drawn) { draw(); ctx.render(); } else say();
      }, 1000);
    }
    draw();
    return { el: el, redraw: draw, show: function () { draw(); run(); }, shown: run, state: function () {
      var c = {}; a.accounts.forEach(function (x) { c[x.id] = a.shown[x.id][a.shown[x.id].length - 1]; });
      return { accounts: a.accounts.map(function (x) { return x.id; }), codes: c }; } };
  } });
  D.otpCodes = function (ctx) { var a = ctx.scenario.authenticator, c = {}; if (!a || !a.shown) return c; Object.keys(a.shown).forEach(function (k) { c[k] = a.shown[k][a.shown[k].length - 1]; }); return c; };
})();
