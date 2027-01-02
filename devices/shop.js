/*
  Edugame Devices: a made-up online shop, for the browsers on the phone and on the computer (load it after devices/site.js and
  mail.js: it shares Faya Mail's looks). Nothing is ever really bought. A page of scenario.browser.made with app: "shop" shows it.

  scenario.shop = {
    name, items: [{ id, name, price, delivery, seller, stars, ratings, facts, about, art, person: true (someone selling their own
      thing: Message the seller, in place of a basket) }],
    basket: { id: how many }, extra: { name, price, on: true (ticked already) }, address, phone (both filled in already),
    orders: [{ id, number, item, total, status }], view: "list" | "basket" | "checkout" | "orders",
    pay: { pin, asks: (an amount that isn't the total, to notice) }
  }
  Products with their price, delivery, seller, and ratings; a basket; an extra to untick; delivery or collecting; paying with cash
  or mobile money (Faya Money asks on the phone, with the amount and the shop's name, and wants the PIN there); orders, and
  returning one. Money is the kola (devices.shop.money). art: EdugameDevices.pictures; lamp, kettle, bag, and radio are here.

  Events: shop.view {view}, shop.open {id}, shop.add {id}, shop.qty {id, n}, shop.extra {on}, shop.checkout {basket, extra, total},
  shop.refused {why}, shop.ask {amount}, shop.pin (a wrong PIN), shop.paid {amount, total}, shop.nopay {amount, total}, shop.order {pay,
  deliver, basket, extra, total, number}, shop.return {id, why}, shop.message {id}.
  state() is { view, open, basket, extra, deliver, pay, total, ask: the amount asked for, or null, pin: what's typed, order, why }.
  Targets: shop-home, shop-basket, shop-orders, shop-item:<id>, shop-back, shop-add, shop-message, shop-more:<id>, shop-less:<id>,
  shop-remove:<id>, shop-extra, shop-checkout, shop-deliver:home, shop-deliver:collect, shop-pay:cash, shop-pay:mobile, shop-place,
  shop-pin, shop-pay-ok, shop-pay-no, shop-order:<id>, shop-why:broken, shop-why:mind, shop-return.
*/
(function () {
  "use strict";
  var D = window.EdugameDevices, P = D.pictures = D.pictures || {};
  function svg(inside) { return '<svg viewBox="0 0 160 120" aria-hidden="true"><rect width="160" height="120" fill="#e9eef3"/>' + inside + "</svg>"; }
  P.lamp = svg('<ellipse cx="80" cy="108" rx="40" ry="5" fill="#c3ccd6"/><rect x="56" y="88" width="48" height="18" rx="5" fill="#f2b705"/><path d="M62 88V46h36v42z" fill="#fff6cf" stroke="#3a4654" stroke-width="3"/><rect x="56" y="34" width="48" height="13" rx="4" fill="#26323e"/>' +
    '<path d="M62 34C62 8 98 8 98 34" fill="none" stroke="#3a4654" stroke-width="4"/><path d="M80 56v20M72 62l16 8M88 62l-16 8" stroke="#f2b705" stroke-width="3"/>');
  P.kettle = svg('<ellipse cx="78" cy="106" rx="44" ry="5" fill="#c3ccd6"/><path d="M48 50h56l10 52H40z" fill="#b93b32"/><path d="M106 62l22-14v10l-18 26z" fill="#b93b32"/><path d="M52 50C40 14 112 14 100 50" fill="none" stroke="#3a4654" stroke-width="6"/><rect x="50" y="44" width="52" height="8" rx="3" fill="#7c241e"/>');
  P.bag = svg('<ellipse cx="80" cy="108" rx="40" ry="5" fill="#c3ccd6"/><path d="M48 44h64l8 62H40z" fill="#2f6b4f"/><path d="M62 52V34a18 18 0 0 1 36 0v18" fill="none" stroke="#1c4432" stroke-width="5"/><path d="M52 74h56v22H52z" fill="#3f8a67"/>');
  P.radio = svg('<ellipse cx="80" cy="104" rx="50" ry="5" fill="#c3ccd6"/><rect x="34" y="44" width="92" height="58" rx="7" fill="#35507a"/><circle cx="62" cy="73" r="19" fill="#22344f"/><circle cx="62" cy="73" r="8" fill="#4b6c9d"/><rect x="90" y="56" width="28" height="12" fill="#dfe8c6"/><circle cx="97" cy="84" r="6" fill="#dfe6ee"/><circle cx="113" cy="84" r="6" fill="#dfe6ee"/><path d="M116 44L134 14" stroke="#3a4654" stroke-width="3"/>');

  D.siteApps.shop = function (api, el) {
    var ctx = api.ctx, h = api.h, t = api.t, shop = ctx.scenario.shop = ctx.scenario.shop || {}, m = api.mem("shop");
    shop.items = shop.items || []; shop.orders = shop.orders || []; shop.basket = shop.basket || {};
    if (!m.view) { m.view = shop.view || "list"; m.open = null; m.extra = !!(shop.extra && shop.extra.on); m.deliver = "home"; m.pay = null; m.why = null; m.n = 4127; m.fields = { name: "Aminata", address: shop.address || "", phone: shop.phone || "" }; }
    el.innerHTML = "";
    var root = h("div", { "class": "egd-mail egd-shop" });
    el.appendChild(root);

    function money(n) { return t("devices.shop.money", { n: n }).replace(/ /g, "\u00a0"); }      // never broken over two lines
    function item(id) { return shop.items.filter(function (x) { return x.id === id; })[0] || null; }
    function order(id) { return shop.orders.filter(function (x) { return x.id === id; })[0] || null; }
    function ids() { return Object.keys(shop.basket).filter(function (k) { return shop.basket[k] > 0; }); }
    function count() { return ids().reduce(function (n, k) { return n + shop.basket[k]; }, 0); }
    function goods() { return ids().reduce(function (n, k) { return n + shop.basket[k] * item(k).price; }, 0); }
    function delivery() { return m.deliver === "collect" ? 0 : ids().reduce(function (n, k) { return n + item(k).delivery; }, 0); }
    function extra() { return shop.extra && m.extra ? shop.extra.price : 0; }
    function total() { return goods() + delivery() + extra(); }
    function basket() { var b = {}; ids().forEach(function (k) { b[k] = shop.basket[k]; }); return b; }
    function button(target, words, icon, run, kind) {
      return h("button", { type: "button", "class": "egd-mail-btn" + (kind ? " egd-mail-" + kind : ""), "data-target": target, onclick: run }, [icon ? h("span", { html: ctx.icon(icon), "aria-hidden": "true" }) : null, h("span", { text: words })]);
    }
    function redraw(move) {
      var inside = root.contains(document.activeElement);
      draw(); ctx.render();
      var f = move && inside && root.querySelector("[data-start]");
      if (f) f.focus();
      if (move) { var sc = root.closest(".egd-page, .egd-web"); if (sc) sc.scrollTop = 0; }
    }
    function view(v, open) { m.view = v; m.open = open || null; m.error = null; redraw(true); api.emit("shop.view", { view: v }); }
    function title(words) { root.appendChild(h("h1", { text: words, tabindex: "-1", "data-start": "" })); }
    function back(words, v) { root.appendChild(button("shop-back", words, "arrow_back", function () { view(v); }, "quiet")); }
    function stars(x) { return t("devices.shop.rated", { stars: x.stars, n: x.ratings }); }
    function picture(x) { return h("span", { "class": "egd-shop-pic", html: P[x.art] || "" }); }

    function bar() {
      root.appendChild(h("div", { "class": "egd-mail-folders", role: "group", "aria-label": shop.name || t("devices.shop.shop") }, [["shop-home", "list", "devices.shop.shop"], ["shop-basket", "basket", "devices.shop.basket"], ["shop-orders", "orders", "devices.shop.orders"]].map(function (x) {
        return h("button", { type: "button", "data-target": x[0], "aria-current": m.view === x[1] ? "true" : null, text: t(x[2]) + (x[1] === "basket" && count() ? " (" + count() + ")" : ""), onclick: function () { view(x[1]); } });
      })));
    }
    function drawList() {
      title(shop.name || t("devices.shop.shop")); bar();
      var list = h("div", { "class": "egd-mail-list", role: "list" });
      shop.items.forEach(function (x) {
        list.appendChild(h("div", { role: "listitem" }, [h("button", { type: "button", "class": "egd-shop-item", "data-target": "shop-item:" + x.id, onclick: function () { view("item", x.id); api.emit("shop.open", { id: x.id }); } }, [
          picture(x), h("span", { "class": "egd-shop-words" }, [h("strong", { text: x.name }), h("span", { "class": "egd-shop-price", text: money(x.price) }),
            x.person ? null : h("span", { text: x.delivery ? t("devices.shop.plus_delivery", { price: money(x.delivery) }) : t("devices.shop.free_delivery") }),
            h("span", { text: x.stars ? stars(x) : t("devices.shop.sold_by", { who: x.seller }) })])])]));
      });
      root.appendChild(list);
    }
    function drawItem() {
      var x = item(m.open);
      back(t("devices.shop.shop"), "list");
      title(x.name);
      root.appendChild(h("div", { "class": "egd-shop-big" }, [picture(x)]));
      root.appendChild(h("p", { "class": "egd-shop-price", text: money(x.price) }));
      if (!x.person) root.appendChild(h("p", { text: x.delivery ? t("devices.shop.plus_delivery", { price: money(x.delivery) }) : t("devices.shop.free_delivery") }));
      root.appendChild(h("p", { text: t("devices.shop.sold_by", { who: x.seller }) + (x.stars ? " · " + stars(x) : "") }));
      if (x.about) root.appendChild(h("p", { text: x.about }));
      if (x.facts) root.appendChild(h("ul", {}, x.facts.map(function (f) { return h("li", { text: f }); })));
      if (x.person) root.appendChild(button("shop-message", t("devices.shop.message"), "chat", function () { m.note = t("devices.shop.messaged", { who: x.seller }); redraw(); ctx.say(m.note); api.emit("shop.message", { id: x.id }); }, "main"));
      else root.appendChild(button("shop-add", t("devices.shop.add"), "plus", function () { shop.basket[x.id] = (shop.basket[x.id] || 0) + 1; view("basket"); api.emit("shop.add", { id: x.id }); }, "main"));
      if (m.note) { root.appendChild(h("p", { "class": "egd-mail-note", role: "status", text: m.note })); m.note = null; }
    }
    function sums(all) {
      var rows = [[t("devices.shop.goods"), goods()]];
      if (shop.extra && m.extra) rows.push([shop.extra.name, extra()]);
      rows.push([t("devices.shop.delivery"), delivery()]);
      var dl = h("dl", { "class": "egd-shop-sums" });
      rows.concat([[t("devices.shop.total"), total()]]).forEach(function (r, n) { dl.appendChild(h("div", { "class": n === rows.length ? "egd-shop-total" : null }, [h("dt", { text: r[0] }), h("dd", { text: money(r[1]) })])); });
      root.appendChild(dl);
    }
    function small(target, label, icon, run) { return h("button", { type: "button", "class": "egd-mail-small egd-shop-step", "data-target": target, "aria-label": label, html: ctx.icon(icon), onclick: run }); }
    function qty(id, n) { shop.basket[id] = Math.max(0, n); redraw(); api.emit("shop.qty", { id: id, n: shop.basket[id] }); }
    function drawBasket() {
      title(t("devices.shop.basket")); bar();
      if (!count()) { root.appendChild(h("p", { text: t("devices.shop.empty") })); return; }
      ids().forEach(function (id) {
        var x = item(id), n = shop.basket[id];
        root.appendChild(h("div", { "class": "egd-mail-file" }, [h("span", { "class": "egd-mail-fname" }, [h("strong", { text: x.name }), h("span", { text: " " + money(x.price) })]),
          n > 1 ? small("shop-less:" + id, t("devices.shop.less") + ": " + x.name, "minimise", function () { qty(id, n - 1); }) : small("shop-remove:" + id, t("devices.mail.remove") + ": " + x.name, "delete", function () { qty(id, 0); }),
          h("span", { "class": "egd-shop-n", "aria-label": t("devices.shop.how_many", { n: n }), text: String(n) }),
          small("shop-more:" + id, t("devices.shop.one_more") + ": " + x.name, "plus", function () { qty(id, n + 1); })]));
      });
      if (shop.extra) {
        var tick = h("input", { type: "checkbox", "data-target": "shop-extra", name: "extra" });
        tick.checked = m.extra;
        tick.addEventListener("change", function () { m.extra = tick.checked; redraw(); api.emit("shop.extra", { on: m.extra }); });
        root.appendChild(h("label", { "class": "egd-shop-tick" }, [tick, h("span", { text: t("devices.shop.extra", { name: shop.extra.name, price: money(shop.extra.price) }) })]));
      }
      sums();
      root.appendChild(button("shop-checkout", t("devices.shop.checkout"), null, function () { var e = { basket: basket(), extra: m.extra, total: total() }; view("checkout"); api.emit("shop.checkout", e); }, "main"));
    }
    function choose(key, legend, list) {
      var box = h("div", { role: "radiogroup", "aria-label": legend, "class": "egd-shop-choose" }, [h("strong", { text: legend, "aria-hidden": "true" })]);
      list.forEach(function (c) {
        var r = h("input", { type: "radio", name: "shop-" + key, value: c[0], "data-target": "shop-" + key + ":" + c[0] });
        r.checked = m[key] === c[0];
        r.addEventListener("change", function () { m[key] = c[0]; m.error = null; redraw(); api.emit("form.change", { name: key }); });
        box.appendChild(h("label", { "class": "egd-shop-tick" }, [r, h("span", { text: c[1] })]));
      });
      root.appendChild(box);
    }
    function drawCheckout() {
      back(t("devices.shop.basket"), "basket");
      title(t("devices.shop.checkout"));
      choose("deliver", t("devices.shop.how_deliver"), [["home", t("devices.shop.to_home")], ["collect", t("devices.shop.collect")]]);
      [["name", "devices.shop.name"], ["address", "devices.shop.address"], ["phone", "devices.shop.phone"]].forEach(function (f) {
        if (f[0] === "address" && m.deliver === "collect") return;
        var i = h("input", { type: "text", name: "shop-" + f[0], "data-target": "shop-" + f[0], autocomplete: "off" });
        i.value = m.fields[f[0]];
        i.addEventListener("input", function () { m.fields[f[0]] = i.value; api.emit("form.change", { name: f[0] }); });
        root.appendChild(h("div", { "class": "egd-mail-field" }, [h("label", {}, [h("span", { text: t(f[1]) }), i])]));
      });
      choose("pay", t("devices.shop.how_pay"), [["cash", t("devices.shop.cash")], ["mobile", t("devices.shop.mobile")]]);
      sums();
      if (m.error) root.appendChild(h("p", { "class": "egd-made-error", role: "alert" }, [h("span", { html: ctx.icon("warning") }), h("span", { text: m.error })]));
      root.appendChild(button("shop-place", t("devices.shop.place"), null, place, "main"));
    }
    function place() {
      var missing = ["name", "phone"].concat(m.deliver === "home" ? ["address"] : []).some(function (k) { return !m.fields[k].trim(); });
      if (!m.pay || missing) { m.error = t(m.pay ? "devices.shop.need_fields" : "devices.shop.need_pay"); redraw(); api.emit("shop.refused", { why: m.pay ? "fields" : "pay" }); return; }
      if (m.pay === "mobile") { ask(null); return; }
      done();
    }
    function done() {
      var e = { pay: m.pay, deliver: m.deliver, basket: basket(), extra: m.extra, total: total(), number: "FM-" + (++m.n) }, id = "new-" + m.n;
      shop.orders.unshift({ id: id, number: e.number, item: ids()[0], total: e.total, status: t(m.pay === "cash" ? "devices.shop.status_cash" : "devices.shop.status_paid") });
      shop.basket = {}; m.pay = null;
      view("done", id);
      ctx.say(t("devices.shop.thanks", { number: e.number }));
      api.emit("shop.order", e);
    }
    // Faya Money's question, on the phone: who wants how much. The PIN is typed there, never in the shop.
    function ask(wrong) {
      var amount = shop.pay && shop.pay.asks || total(), all = total(), again = m.asking !== undefined && m.asking !== null;
      m.asking = amount;
      var pin = h("input", { type: "password", inputmode: "numeric", "data-target": "shop-pin", autocomplete: "off", "aria-invalid": wrong ? "true" : null });
      pin.addEventListener("input", function () { m.pin = pin.value; api.emit("form.change", { name: "pin" }); });
      pin.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); ok(); } });
      function close() { m.asking = null; m.pin = ""; api.card("shop-ask", null); }
      function ok() {
        if (pin.value !== (shop.pay && shop.pay.pin)) { m.pin = ""; ask(t("devices.shop.wrong_pin")); api.emit("shop.pin"); return; }
        close(); api.emit("shop.paid", { amount: amount, total: all }); done();
      }
      function vbtn(target, words, run, quiet) { return h("button", { type: "button", "class": "egd-vault-btn" + (quiet ? " egd-vault-quiet" : ""), "data-target": target, text: words, onclick: run }); }
      m.pin = "";
      api.card("shop-ask", h("div", { "class": "egd-sms egd-ask", role: "group", "aria-label": "Faya Money" }, [h("span", { "class": "egd-sms-icon", html: ctx.icon("wallet") }),
        h("div", { "class": "egd-sms-text" }, [h("span", { "class": "egd-sms-where", text: t(api.phone ? "devices.signin.notification" : "devices.signin.on_phone") }), h("strong", { text: "Faya Money" }),
          h("span", { role: "status", text: t("devices.shop.pay_ask", { price: money(amount), who: shop.name || "" }) }),
          h("label", { "class": "egd-shop-pin" }, [h("span", { text: t("devices.shop.pin") }), pin]), wrong ? h("span", { "class": "egd-made-error", role: "alert", text: wrong }) : null,
          h("div", { "class": "egd-ask-row" }, [vbtn("shop-pay-ok", t("devices.shop.pay_ok"), ok), vbtn("shop-pay-no", t("devices.signin.cancel"), function () { close(); ctx.render(); api.emit("shop.nopay", { amount: amount, total: all }); }, true)])])]), true);
      ctx.render();
      if (!again) api.emit("shop.ask", { amount: amount });
    }
    function drawDone() {
      var o = order(m.open);
      title(t("devices.shop.thanks_title"));
      root.appendChild(h("p", {}, [h("strong", { text: t("devices.shop.number", { number: o.number }) })]));
      root.appendChild(h("p", { text: o.status })); root.appendChild(h("p", { text: t("devices.shop.keep") }));
      root.appendChild(button("shop-orders", t("devices.shop.orders"), null, function () { view("orders"); }));
    }
    function drawOrders() {
      title(t("devices.shop.orders")); bar();
      if (!shop.orders.length) root.appendChild(h("p", { text: t("devices.shop.no_orders") }));
      var list = h("div", { "class": "egd-mail-list", role: "list" });
      shop.orders.forEach(function (o) {
        list.appendChild(h("div", { role: "listitem" }, [h("button", { type: "button", "data-target": "shop-order:" + o.id, onclick: function () { m.why = null; view("order", o.id); } }, [
          h("strong", { text: item(o.item).name }), h("span", { "class": "egd-mail-subject", text: o.number + " · " + money(o.total) }), h("span", { "class": "egd-mail-subject", text: o.status })])]));
      });
      root.appendChild(list);
    }
    function drawOrder() {
      var o = order(m.open);
      back(t("devices.shop.orders"), "orders");
      title(item(o.item).name);
      root.appendChild(h("p", { text: o.number + " · " + money(o.total) })); root.appendChild(h("p", { text: o.status }));
      if (!o.arrived || o.returned) return;
      root.appendChild(h("p", { text: t("devices.shop.return_by") }));
      choose("why", t("devices.shop.why"), [["broken", t("devices.shop.why_broken")], ["mind", t("devices.shop.why_mind")]]);
      if (m.error) root.appendChild(h("p", { "class": "egd-made-error", role: "alert" }, [h("span", { html: ctx.icon("warning") }), h("span", { text: m.error })]));
      root.appendChild(button("shop-return", t("devices.shop.return"), null, function () {
        if (!m.why) { m.error = t("devices.shop.need_why"); redraw(); return; }
        o.returned = true; o.status = t("devices.shop.status_return"); redraw(true); ctx.say(o.status); api.emit("shop.return", { id: o.id, why: m.why });
      }, "main"));
    }
    function draw() { root.innerHTML = ""; ({ list: drawList, item: drawItem, basket: drawBasket, checkout: drawCheckout, done: drawDone, orders: drawOrders, order: drawOrder })[m.view](); }
    draw();
    return {
      back: function () { var up = { item: "list", basket: "list", checkout: "basket", done: "orders", orders: "list", order: "orders" }[m.view]; if (!up) return false; view(up); return true; },
      state: function () { return { view: m.view, open: m.open, basket: basket(), extra: m.extra, deliver: m.deliver, pay: m.pay, total: total(), ask: m.asking || null, pin: m.pin || "", why: m.why }; }
    };
  };
})();
