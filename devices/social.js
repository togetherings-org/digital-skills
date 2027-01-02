/*
  Edugame Devices: a made-up social network, for the browsers on the phone and on the computer (load it after devices/site.js,
  mail.js, and shop.js, whose looks it shares). Nothing is ever really posted. A page of scenario.browser.made with
  app: "social" shows it.

  scenario.social = {
    name, topics: { football: "its name" }, likes: { football: 2 } (how much the learner seems to like each topic, at first),
    pages: [{ id, name, about, followers, posts, since, link, person: true (not a page to follow for news, a friend) }],
    follows: [page ids], posts: [{ id, by: page id, topic, text, art, ago: "2 hours ago", age: 2, hearts,
      paid: "ad" | "partner" (an advert, or a post someone was paid to write) }],
    found: { text, pages: [ids] } (a search that's been done), view: "foryou" | "following" | "find" | "mine",
    mine: { page: id, photos: [{ art, name }], comment: { who, text } (what someone writes under what the learner posts) }
  }
  For you puts the topics the learner likes first (a like, or Not interested, changes them, and New posts sorts them again), with
  the paid posts high up. Following has only what they follow, newest first. art: EdugameDevices.pictures; goat, boat, drum, and
  ball are here.

  Events: social.view {view}, social.like {id, topic, on}, social.hide {id, topic, paid}, social.why {id}, social.refresh {top: the first
  post's topic}, social.page {id}, social.follow {id, on}, social.refused {why}, social.post {text, art}, social.reply {text}.
  state() is { view, page, why, liked: [ids], follows: [ids], order: [ids as they're shown], text, art, posted, reply, replied }.
  Targets: social-foryou, social-following, social-find, social-mine, social-refresh, social-like:<id>, social-hide:<id>, social-why:<id>,
  social-by:<post id>, social-page:<page id> (in what was found), social-follow, social-back, social-text, social-photo:<art or none>,
  social-post, social-reply, social-send.
*/
(function () {
  "use strict";
  var D = window.EdugameDevices, P = D.pictures = D.pictures || {};
  function svg(sky, inside) { return '<svg viewBox="0 0 160 120" aria-hidden="true"><rect width="160" height="120" fill="' + sky + '"/>' + inside + "</svg>"; }
  P.goat = svg("#cfe6f2", '<path d="M0 88q80-22 160 0v32H0z" fill="#6f9a4c"/><path d="M58 84v22M68 86v20M96 86v20M106 82v24" stroke="#5c4331" stroke-width="5"/><ellipse cx="82" cy="72" rx="33" ry="18" fill="#a97950"/><ellipse cx="82" cy="72" rx="32" ry="17" fill="#8d6444"/>' +
    '<path d="M104 66l12-26 12 6-8 30z" fill="#8d6444"/><path d="M114 38l20 6 4 12-20 2z" fill="#a97950"/><path d="M116 40c-2-12-10-16-16-16M122 40c2-10-2-16-8-20" fill="none" stroke="#3d2f25" stroke-width="3"/><circle cx="125" cy="47" r="2" fill="#16110d"/><path d="M130 58v9" stroke="#3d2f25" stroke-width="3"/><path d="M51 64l-9-8" stroke="#8d6444" stroke-width="5"/>');
  P.boat = svg("#f6d9a8", '<circle cx="122" cy="34" r="13" fill="#f0a63a"/><rect y="74" width="160" height="46" fill="#3c7ea0"/><path d="M28 72h104l-18 22H44z" fill="#8c3b2a"/><path d="M36 78h88" stroke="#f2d16b" stroke-width="4"/><path d="M76 72V22" stroke="#4a3323" stroke-width="4"/><path d="M80 26l34 38H80z" fill="#fbf6ea"/><path d="M10 102q12-7 24 0t24 0 24 0 24 0 24 0 24 0" fill="none" stroke="#a5cfe2" stroke-width="3"/>');
  P.drum = svg("#efe3d0", '<ellipse cx="80" cy="108" rx="36" ry="5" fill="#c9b899"/><path d="M50 34h60l-16 40 8 32H58l8-32z" fill="#7b4526"/><ellipse cx="80" cy="34" rx="30" ry="9" fill="#f3ead8" stroke="#4a2816" stroke-width="3"/><path d="M52 38l14 34M70 43l2 29M90 43l-2 29M108 38L94 72" stroke="#e7c46a" stroke-width="2"/>');
  P.ball = svg("#bfe0ef", '<rect y="76" width="160" height="44" fill="#5d9a4a"/><path d="M34 76V28h92v48" fill="none" stroke="#fff" stroke-width="5"/><circle cx="84" cy="88" r="17" fill="#fff" stroke="#26323e" stroke-width="2"/><path d="M84 79l9 7-4 10H79l-4-10z" fill="#26323e"/>');

  D.siteApps.social = function (api, el) {
    var ctx = api.ctx, h = api.h, t = api.t, s = ctx.scenario.social = ctx.scenario.social || {}, m = api.mem("social");
    s.posts = s.posts || []; s.pages = s.pages || []; s.topics = s.topics || {};
    if (!m.view) {
      m.view = s.view || "foryou"; m.page = null; m.why = null; m.liked = []; m.hidden = []; m.follows = (s.follows || []).slice(); m.score = {}; m.text = ""; m.art = "none"; m.posted = null; m.reply = ""; m.replied = null;
      Object.keys(s.likes || {}).forEach(function (k) { m.score[k] = s.likes[k]; });
      m.order = sorted();
    }
    el.innerHTML = "";
    var root = h("div", { "class": "egd-mail egd-shop egd-social" });
    el.appendChild(root);

    function page(id) { return s.pages.filter(function (p) { return p.id === id; })[0] || { id: id, name: id }; }
    function post(id) { return s.posts.filter(function (p) { return p.id === id; })[0]; }
    function number(n) { return String(n).replace(/\B(?=(\d{3})+$)/g, t("devices.size.point") === "." ? "," : "\u00a0"); }
    // For you: what the learner seems to like first, and an advert in second place, as real feeds do.
    function sorted() {
      var all = s.posts.filter(function (p) { return m.hidden.indexOf(p.id) < 0; });
      var paid = all.filter(function (p) { return p.paid === "ad"; }), rest = all.filter(function (p) { return p.paid !== "ad"; });
      rest = rest.map(function (p, n) { return { p: p, n: n, w: m.score[p.topic] || 0 }; }).sort(function (a, b) { return b.w - a.w || a.n - b.n; }).map(function (x) { return x.p; });
      paid.forEach(function (p, n) { rest.splice(1 + n * 3, 0, p); });
      return rest.map(function (p) { return p.id; });
    }
    function newest() { return s.posts.filter(function (p) { return p.paid !== "ad" && m.follows.indexOf(p.by) >= 0 && m.hidden.indexOf(p.id) < 0; }).sort(function (a, b) { return a.age - b.age; }).map(function (p) { return p.id; }); }
    function shown() { return m.view === "foryou" ? m.order : m.view === "following" ? newest() : []; }
    function button(target, words, icon, run, kind, o) {
      return h("button", { type: "button", "class": "egd-mail-btn" + (kind ? " egd-mail-" + kind : ""), "data-target": target, "aria-pressed": o && o.pressed !== undefined ? String(o.pressed) : null, "aria-label": o && o.label || null, onclick: run }, [icon ? h("span", { html: ctx.icon(icon), "aria-hidden": "true" }) : null, h("span", { text: words })]);
    }
    function redraw(move) {
      var inside = root.contains(document.activeElement), at = inside && document.activeElement.getAttribute("data-target");
      draw(); ctx.render();
      var f = inside && ((!move && root.querySelector('[data-target="' + at + '"]')) || root.querySelector("[data-start]"));
      if (f) f.focus({ preventScroll: !move });
      if (move) { var sc = root.closest(".egd-page, .egd-web"); if (sc) sc.scrollTop = 0; }
    }
    function note(words) { m.note = words; ctx.say(words); }
    function view(v) { m.view = v; m.page = null; m.why = null; m.note = null; m.error = null; redraw(true); api.emit("social.view", { view: v }); }
    function openPage(id) { m.back = m.view; m.view = "page"; m.page = id; m.note = null; redraw(true); api.emit("social.page", { id: id }); }
    function title(words) { root.appendChild(h("h1", { text: words, tabindex: "-1", "data-start": "" })); }
    function saysNote() { if (m.note) root.appendChild(h("p", { "class": "egd-mail-note", role: "status", text: m.note })); }
    function picture(art) { return h("span", { "class": "egd-shop-pic", html: P[art] || "" }); }

    function bar() {
      var tabs = [["social-foryou", "foryou", "devices.social.foryou"], ["social-following", "following", "devices.social.following"]];
      if (s.found) tabs.push(["social-find", "find", "devices.social.find"]);
      if (s.mine) tabs.push(["social-mine", "mine", "devices.social.mine"]);
      root.appendChild(h("div", { "class": "egd-mail-folders", role: "group", "aria-label": s.name || "" }, tabs.map(function (x) {
        return h("button", { type: "button", "data-target": x[0], "aria-current": m.view === x[1] ? "true" : null, text: t(x[2]), onclick: function () { view(x[1]); } });
      })));
    }
    function why(p) {
      if (p.paid) return t(p.paid === "ad" ? "devices.social.why_ad" : "devices.social.why_partner", { who: page(p.by).name });
      if (m.view === "following") return t("devices.social.why_follow", { who: page(p.by).name });
      if ((m.score[p.topic] || 0) > 0) return t("devices.social.why_topic", { topic: s.topics[p.topic] || p.topic });
      return m.follows.indexOf(p.by) >= 0 ? t("devices.social.why_follow", { who: page(p.by).name }) : t("devices.social.why_many");
    }
    function card(p) {
      var by = page(p.by), on = m.liked.indexOf(p.id) >= 0;
      var box = h("div", { "class": "egd-social-post", role: "listitem", "data-post": p.id }, [
        h("button", { type: "button", "class": "egd-mail-link egd-social-by", "data-target": "social-by:" + p.id, text: by.name, onclick: function () { openPage(p.by); } }),
        h("span", { "class": "egd-social-when" + (p.paid ? " egd-social-paid" : ""), text: p.paid ? t(p.paid === "ad" ? "devices.social.sponsored" : "devices.social.partner") : p.ago || "" }),
        h("p", { text: p.text }), p.art ? picture(p.art) : null]);
      box.appendChild(h("div", { "class": "egd-social-row" }, [
        button("social-like:" + p.id, t("devices.social.like") + " (" + number((p.hearts || 0) + (on ? 1 : 0)) + ")", "heart", function () {
          if (on) m.liked.splice(m.liked.indexOf(p.id), 1); else m.liked.push(p.id);
          m.score[p.topic] = (m.score[p.topic] || 0) + (on ? -3 : 3);
          redraw(); api.emit("social.like", { id: p.id, topic: p.topic, on: !on });
        }, on ? "main" : null, { pressed: on }),
        button("social-hide:" + p.id, t("devices.social.hide"), "close", function () {
          m.hidden.push(p.id); m.order = m.order.filter(function (x) { return x !== p.id; }); m.score[p.topic] = (m.score[p.topic] || 0) - 3;
          note(t(p.paid === "ad" ? "devices.social.hidden_ad" : "devices.social.hidden", { topic: s.topics[p.topic] || p.topic })); redraw(true); api.emit("social.hide", { id: p.id, topic: p.topic, paid: p.paid || null });
        }),
        button("social-why:" + p.id, t("devices.social.why"), null, function () { m.why = m.why === p.id ? null : p.id; redraw(); api.emit("social.why", { id: p.id }); }, "quiet", { pressed: m.why === p.id })]));
      if (m.why === p.id) box.appendChild(h("p", { "class": "egd-mail-note", role: "status", text: why(p) }));
      return box;
    }
    function drawFeed() {
      title(s.name || ""); bar(); saysNote();
      if (m.view === "foryou") root.appendChild(button("social-refresh", t("devices.social.refresh"), "reload", function () { m.order = sorted(); m.note = null; m.why = null; redraw(true); api.emit("social.refresh", { top: m.order.length ? post(m.order[0]).topic : null }); }));
      var ids = shown();
      if (!ids.length) root.appendChild(h("p", { text: t("devices.social.nothing") }));
      root.appendChild(h("div", { role: "list" }, ids.map(function (id) { return card(post(id)); })));
    }
    function drawFind() {
      title(s.name || ""); bar();
      root.appendChild(h("p", { text: t("devices.social.found", { what: s.found.text }) }));
      root.appendChild(h("div", { "class": "egd-mail-list", role: "list" }, s.found.pages.map(function (id) {
        var p = page(id);
        return h("div", { role: "listitem" }, [h("button", { type: "button", "data-target": "social-page:" + id, onclick: function () { openPage(id); } }, [h("strong", { text: p.name }), h("span", { "class": "egd-mail-subject", text: t("devices.social.followers", { n: number(p.followers) }) })])]);
      })));
    }
    function drawPage() {
      var p = page(m.page), on = m.follows.indexOf(p.id) >= 0, rows = [];
      root.appendChild(button("social-back", t("devices.browser.back"), "arrow_back", function () { view(m.back || "foryou"); }, "quiet"));
      title(p.name);
      if (p.followers !== undefined) rows.push(t("devices.social.followers", { n: number(p.followers) }));
      if (p.posts !== undefined) rows.push(t("devices.social.posts", { n: number(p.posts) }));
      if (p.since) rows.push(t("devices.social.since", { when: p.since }));
      if (p.about) root.appendChild(h("p", { text: p.about }));
      if (p.link) rows.push(t("devices.social.link", { link: p.link }));
      root.appendChild(h("ul", {}, rows.map(function (r) { return h("li", { text: r }); })));
      root.appendChild(button("social-follow", t(on ? "devices.social.unfollow" : "devices.social.follow"), on ? "close" : "plus", function () {
        if (on) m.follows.splice(m.follows.indexOf(p.id), 1); else m.follows.push(p.id);
        note(t(on ? "devices.social.unfollowed" : "devices.social.followed", { who: p.name })); redraw(); api.emit("social.follow", { id: p.id, on: !on });
      }, on ? null : "main"));
      saysNote();
    }
    function area(target, label, key) {
      var i = h("textarea", { rows: "3", "data-target": target, autocomplete: "off" });
      i.value = m[key];
      i.addEventListener("input", function () { m[key] = i.value; api.emit("form.change", { name: key }); });
      return h("div", { "class": "egd-mail-field" }, [h("label", {}, [h("span", { text: label }), i])]);
    }
    function wrong() { if (m.error) root.appendChild(h("p", { "class": "egd-made-error", role: "alert" }, [h("span", { html: ctx.icon("warning") }), h("span", { text: m.error })])); }
    function drawMine() {
      var mine = s.mine, p = page(mine.page);
      title(p.name); bar();
      if (!m.posted) {
        root.appendChild(area("social-text", t("devices.social.write"), "text"));
        var box = h("div", { role: "radiogroup", "aria-label": t("devices.social.photo"), "class": "egd-shop-choose egd-social-photos" }, [h("strong", { text: t("devices.social.photo"), "aria-hidden": "true" })]);
        [{ art: "none", name: t("devices.social.no_photo") }].concat(mine.photos || []).forEach(function (f) {
          var r = h("input", { type: "radio", name: "social-photo", value: f.art, "data-target": "social-photo:" + f.art });
          r.checked = m.art === f.art;
          r.addEventListener("change", function () { m.art = f.art; api.emit("form.change", { name: "photo" }); ctx.render(); });
          box.appendChild(h("label", { "class": "egd-shop-tick" }, [r, f.art === "none" ? null : picture(f.art), h("span", { text: f.name })]));
        });
        root.appendChild(box); wrong();
        root.appendChild(button("social-post", t("devices.social.post"), "send", function () {
          var words = m.text.trim();
          if (!words) { m.error = t("devices.social.need_text"); redraw(); api.emit("social.refused", { why: "text" }); return; }
          m.error = null; m.posted = { text: words, art: m.art }; redraw(true); api.emit("social.post", { text: words, art: m.art });
        }, "main"));
        return;
      }
      root.appendChild(h("div", { "class": "egd-social-post" }, [h("strong", { text: p.name }), h("p", { text: m.posted.text }), m.posted.art !== "none" ? picture(m.posted.art) : null]));
      if (!mine.comment) return;
      root.appendChild(h("h2", { text: t("devices.social.comments") }));
      root.appendChild(h("p", {}, [h("strong", { text: mine.comment.who + ": " }), h("span", { text: mine.comment.text })]));
      if (m.replied) { root.appendChild(h("p", { role: "status" }, [h("strong", { text: p.name + ": " }), h("span", { text: m.replied })])); return; }
      root.appendChild(area("social-reply", t("devices.social.reply"), "reply"));
      root.appendChild(button("social-send", t("devices.mail.send"), "send", function () { var x = m.reply.trim(); if (!x) return; m.replied = x; redraw(); api.emit("social.reply", { text: x }); }, "main"));
    }
    function draw() { root.innerHTML = ""; ({ foryou: drawFeed, following: drawFeed, find: drawFind, page: drawPage, mine: drawMine })[m.view](); }
    draw();
    return {
      back: function () { if (m.view !== "page") return false; view(m.back || "foryou"); return true; },
      state: function () { return { view: m.view, page: m.page, why: m.why, liked: m.liked.slice(), follows: m.follows.slice(), order: shown(), text: m.text, art: m.art, posted: m.posted, reply: m.reply, replied: m.replied }; }
    };
  };
})();
