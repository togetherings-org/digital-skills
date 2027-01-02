/*
  Edugame Devices: a made-up library of pictures and music with their licences, for the browsers on the phone and on the
  computer (load it after devices/social.js: it shares its looks and its pictures). Nothing is ever really shared. A page of
  scenario.browser.made with app: "library" shows it.

  scenario.library = {
    name, host: "pictures.faya", items: [{ id, title, by, art (or music: true), licence: "cc0" | "by" | "by-sa" | "by-nc" | "by-nd" | null (none
      given: all rights reserved) }],
    view: "list" | "share", open: id (its page is open), credit: id (its credit is being made), mine: { title, art, by }
  }
  Two ticks narrow the list, as in real searches (only what you may sell, only what you may change). Each page says what its
  licence allows, in plain words. Using one asks for its credit: title, maker, where it's from, and licence. Share yours
  chooses a licence for the learner's own picture.

  Events: library.need {sell, change}, library.open {id}, library.use {id, licence}, library.part {part, on}, library.credit {id, parts: [..], ok: all four, and
  not "the internet"}, library.refused {why}, library.share {licence}.
  state() is { view, open, need: { sell, change }, parts: { title, by, source, licence, internet }, choice, shared }.
  Targets: library-list, library-share, library-need:sell, library-need:change, library-item:<id>, library-back, library-use, library-part:<part>,
  library-credit, library-choose:<licence or none>, library-publish.
*/
(function () {
  "use strict";
  var D = window.EdugameDevices, P = D.pictures = D.pictures || {};
  var NAMES = { cc0: "CC0", by: "CC BY", "by-sa": "CC BY-SA", "by-nc": "CC BY-NC", "by-nd": "CC BY-ND" };
  var PARTS = ["title", "by", "source", "licence", "internet"];
  D.siteApps.library = function (api, el) {
    var ctx = api.ctx, h = api.h, t = api.t, s = ctx.scenario.library = ctx.scenario.library || {}, m = api.mem("library");
    s.items = s.items || [];
    if (!m.view) { m.view = s.credit ? "credit" : s.open ? "item" : s.view || "list"; m.open = s.credit || s.open || null; m.need = { sell: false, change: false }; m.parts = {}; m.choice = null; m.shared = null; }
    el.innerHTML = "";
    var root = h("div", { "class": "egd-mail egd-shop egd-social" });
    el.appendChild(root);
    function item(id) { return s.items.filter(function (x) { return x.id === id; })[0]; }
    function button(target, words, icon, run, kind) { return h("button", { type: "button", "class": "egd-mail-btn" + (kind ? " egd-mail-" + kind : ""), "data-target": target, onclick: run }, [icon ? h("span", { html: ctx.icon(icon), "aria-hidden": "true" }) : null, h("span", { text: words })]); }
    function redraw(move) {
      var inside = root.contains(document.activeElement), at = inside && document.activeElement.getAttribute("data-target");
      draw(); ctx.render();
      var f = inside && ((!move && root.querySelector('[data-target="' + at + '"]')) || root.querySelector("[data-start]"));
      if (f) f.focus({ preventScroll: !move });
      if (move) { var sc = root.closest(".egd-page, .egd-web"); if (sc) sc.scrollTop = 0; }
    }
    function go(v, open) { m.view = v; m.open = open || null; m.error = null; m.parts = {}; redraw(true); }
    function title(words) { root.appendChild(h("h1", { text: words, tabindex: "-1", "data-start": "" })); }
    function picture(x) { return h("span", { "class": "egd-shop-pic" + (x.music ? " egd-library-music" : ""), html: x.music ? ctx.icon("audio") : P[x.art] || "" }); }
    function name(l) { return l ? NAMES[l] : t("devices.library.none"); }
    function fits(x) { return (!m.need.sell || (x.licence && x.licence !== "by-nc")) && (!m.need.change || (x.licence && x.licence !== "by-nd")); }
    function tick(type, target, words, on, run, group) {
      var i = h("input", { type: type, name: group || target, "data-target": target });
      i.checked = on;
      i.addEventListener("change", function () { run(i.checked); });
      return h("label", { "class": "egd-shop-tick" }, [i, h("span", { text: words })]);
    }
    function wrong() { if (m.error) root.appendChild(h("p", { "class": "egd-made-error", role: "alert" }, [h("span", { html: ctx.icon("warning") }), h("span", { text: m.error })])); }
    function bar() {
      if (!s.mine) return;
      root.appendChild(h("div", { "class": "egd-mail-folders", role: "group", "aria-label": s.name || "" }, [["library-list", "list", "devices.library.look"], ["library-share", "share", "devices.library.share"]].map(function (x) {
        return h("button", { type: "button", "data-target": x[0], "aria-current": m.view === x[1] ? "true" : null, text: t(x[2]), onclick: function () { go(x[1]); } });
      })));
    }
    function drawList() {
      title(s.name || ""); bar();
      root.appendChild(h("div", { role: "group", "aria-label": t("devices.library.only"), "class": "egd-shop-choose" }, [h("strong", { text: t("devices.library.only"), "aria-hidden": "true" })].concat(["sell", "change"].map(function (k) {
        return tick("checkbox", "library-need:" + k, t("devices.library.need_" + k), m.need[k], function (on) { m.need[k] = on; redraw(); api.emit("library.need", { sell: m.need.sell, change: m.need.change }); });
      }))));
      var list = s.items.filter(fits);
      if (!list.length) root.appendChild(h("p", { text: t("devices.social.nothing") }));
      root.appendChild(h("div", { "class": "egd-mail-list", role: "list" }, list.map(function (x) {
        return h("div", { role: "listitem" }, [h("button", { type: "button", "class": "egd-shop-item", "data-target": "library-item:" + x.id, onclick: function () { go("item", x.id); api.emit("library.open", { id: x.id }); } }, [
          picture(x), h("span", { "class": "egd-shop-words" }, [h("strong", { text: x.title }), h("span", { text: t("devices.library.by", { who: x.by }) }), h("span", { text: name(x.licence) })])])]);
      })));
    }
    function drawItem() {
      var x = item(m.open);
      root.appendChild(button("library-back", t("devices.browser.back"), "arrow_back", function () { go("list"); }, "quiet"));
      title(x.title);
      root.appendChild(h("div", { "class": "egd-shop-big" }, [picture(x)]));
      root.appendChild(h("p", { text: t("devices.library.by", { who: x.by }) }));
      root.appendChild(h("p", {}, [h("strong", { text: t("devices.library.licence", { name: name(x.licence) }) })]));
      root.appendChild(h("p", { text: t("devices.library.says_" + (x.licence || "none").replace("-", "_")) }));
      if (x.licence) root.appendChild(button("library-use", t("devices.library.use"), null, function () { go("credit", x.id); api.emit("library.use", { id: x.id, licence: x.licence }); }, "main"));
    }
    function words(part, x) { return { title: "“" + x.title + "”", by: x.by, source: (s.host || "") + "/" + x.id, licence: name(x.licence), internet: t("devices.library.internet") }[part]; }
    function drawCredit() {
      var x = item(m.open), line = PARTS.filter(function (p) { return m.parts[p]; }).map(function (p) { return words(p, x); }).join(", ");
      root.appendChild(button("library-back", t("devices.browser.back"), "arrow_back", function () { go("item", x.id); }, "quiet"));
      title(t("devices.library.credit_title"));
      root.appendChild(h("div", { "class": "egd-shop-big" }, [picture(x)]));
      root.appendChild(h("p", { "class": "egd-mail-note", role: "status", text: line || t("devices.library.no_credit") }));
      root.appendChild(h("div", { role: "group", "aria-label": t("devices.library.parts"), "class": "egd-shop-choose" }, [h("strong", { text: t("devices.library.parts"), "aria-hidden": "true" })].concat(PARTS.map(function (p) {
        return tick("checkbox", "library-part:" + p, p === "internet" ? words(p, x) : t("devices.library.part_" + p) + ": " + words(p, x), !!m.parts[p], function (on) { m.parts[p] = on; redraw(); api.emit("library.part", { part: p, on: on }); });
      }))));
      wrong();
      root.appendChild(button("library-credit", t("devices.library.put"), null, function () {
        var parts = PARTS.filter(function (p) { return m.parts[p]; });
        if (!parts.length) { m.error = t("devices.library.need_parts"); redraw(); api.emit("library.refused", { why: "parts" }); return; }
        m.error = null; m.line = line; m.view = "done"; redraw(true); api.emit("library.credit", { id: x.id, parts: parts, ok: parts.length === 4 && !m.parts.internet });
      }, "main"));
    }
    function drawDone() {
      var x = item(m.open);
      title(t("devices.library.your_page"));
      root.appendChild(h("div", { "class": "egd-shop-big" }, [picture(x)]));
      root.appendChild(h("p", { "class": "egd-mail-note", text: m.line }));
      root.appendChild(button("library-back", t("devices.library.again"), "pencil", function () { m.view = "credit"; redraw(true); }));
    }
    function drawShare() {
      title(s.name || ""); bar();
      var mine = s.mine;
      root.appendChild(h("div", { "class": "egd-shop-big" }, [picture(mine)]));
      root.appendChild(h("p", {}, [h("strong", { text: mine.title })]));
      if (m.shared) { root.appendChild(h("p", { role: "status", text: t("devices.library.shared", { name: m.shared === "none" ? t("devices.library.none") : NAMES[m.shared] }) })); return; }
      root.appendChild(h("div", { role: "radiogroup", "aria-label": t("devices.library.choose"), "class": "egd-shop-choose" }, [h("strong", { text: t("devices.library.choose"), "aria-hidden": "true" })].concat(["none", "by-nc", "by", "cc0"].map(function (l) {
        return tick("radio", "library-choose:" + l, (l === "none" ? t("devices.library.none") : NAMES[l]) + ": " + t("devices.library.give_" + l.replace("-", "_")), m.choice === l, function () { m.choice = l; m.error = null; ctx.render(); api.emit("form.change", { name: "licence" }); }, "library-choose");
      }))));
      wrong();
      root.appendChild(button("library-publish", t("devices.library.publish"), "upload", function () {
        if (!m.choice) { m.error = t("devices.library.need_choice"); redraw(); api.emit("library.refused", { why: "choice" }); return; }
        m.error = null; m.shared = m.choice; redraw(true); api.emit("library.share", { licence: m.choice });
      }, "main"));
    }
    function draw() { root.innerHTML = ""; ({ list: drawList, item: drawItem, credit: drawCredit, done: drawDone, share: drawShare })[m.view](); }
    draw();
    return {
      back: function () { if (m.view === "item" || m.view === "share") { go("list"); return true; } if (m.view === "credit") { go("item", m.open); return true; } if (m.view === "done") { m.view = "credit"; redraw(true); return true; } return false; },
      state: function () { var p = {}; PARTS.forEach(function (k) { p[k] = !!m.parts[k]; }); return { view: m.view, open: m.open, need: { sell: m.need.sell, change: m.need.change }, parts: p, choice: m.choice, shared: m.shared }; }
    };
  };
})();
