/*
  Edugame Devices: Faya Send, sending apps and files straight from phone to phone, with no internet (like the apps
  many people use for it, and like the open-source LocalSend). What's received goes in Download; an app comes as an
  install file, and its Install button opens the phone's installer (devices/apps/installer.js), which asks first.

  scenario.share = {
    phones: [{ id: "ama", name: "Ama's phone" }],                    // near enough to send to
    incoming: { from: "ama", name: "plenty-heaps.apk", file: { type: "apk", size: 92, app: "plenty-heaps" } },   // or a list
    received: [{ name, file }],                                       // already here
    files: ["internal/Download/Song.mp3"]                            // what can be sent, besides the installed apps
  }
  Events: share.open { view }, share.accept { name, path, from }, share.refuse { name, from }, share.send { to, app or
  path }. state() is { view: "home" | "receive" | "send" | "phones", offer, received: [{ name, path }], sending }.
  Targets: share-receive, share-send, share-accept, share-refuse, share-install:<n>, share-pick:<app id or file name>,
  share-phone:<id>, share-state.
*/
(function () {
  "use strict";
  var D = window.EdugameDevices;

  D.registerApp({
    id: "share", name: "devices.share.name", icon: "share", color: "#00695c", hidden: true,
    open: function (ctx, args) {
      var h = ctx.h, t = ctx.t, P = ctx.installer, S = ctx.storage, data = ctx.data;
      var view = "home", received = (data.received || []).slice(), sending = null, said = "";
      var offers = [].concat(data.incoming || []);
      var el = h("div", { "class": "egd-app egd-share" });

      function phone(id) { return (data.phones || []).filter(function (x) { return x.id === id; })[0] || { id: id, name: id }; }
      function go(v) { view = v; draw(); ctx.render(); ctx.emit("share.open", { view: v }); }
      function big(target, icon, word, run) {
        return h("button", { type: "button", "class": "egd-share-big", "data-target": target, onclick: run }, [h("span", { html: ctx.icon(icon) }), h("span", { text: t(word) })]);
      }
      function button(target, word, run, quiet) { return h("button", { type: "button", "class": "egd-button" + (quiet ? " egd-plain" : ""), "data-target": target, text: t(word), onclick: run }); }

      function draw() {
        el.innerHTML = "";
        el.appendChild(h("div", { "class": "egd-bar" }, [
          view === "home" ? null : h("button", { type: "button", "class": "egd-icon-btn", "data-target": "app-back", "aria-label": t("devices.nav.back"), html: ctx.icon("arrow_back"), onclick: function () { back(); ctx.render(); } }),
          h("h2", { tabindex: "-1", "data-focus": true, text: t(view === "home" ? "devices.share.name" : view === "receive" ? "devices.share.receive" : view === "send" ? "devices.share.choose" : "devices.share.to") })]));
        var body = h("div", { "class": "egd-page" });
        if (view === "home") {
          body.appendChild(h("p", { "class": "egd-list-about", text: t("devices.share.about") }));
          body.appendChild(h("div", { "class": "egd-share-two" }, [big("share-send", "send", "devices.share.send", function () { go("send"); }), big("share-receive", "download", "devices.share.receive", function () { go("receive"); })]));
        }
        if (view === "receive") drawReceive(body);
        if (view === "send") drawSend(body);
        if (view === "phones") (data.phones || []).forEach(function (p) {
          body.appendChild(h("button", { type: "button", "class": "egd-row", "data-target": "share-phone:" + p.id, onclick: function () { send(p); } }, [
            h("span", { "class": "egd-row-icon", html: ctx.icon("phone_storage") }), h("span", { "class": "egd-row-text" }, [h("strong", { text: p.name }), h("span", { text: t("devices.share.near") })])]));
        });
        body.appendChild(h("p", { "class": "egd-app-said", "data-target": "share-state", role: "status", text: said }));
        el.appendChild(body);
      }
      function drawReceive(body) {
        var o = offers[0];
        if (o) body.appendChild(h("div", { "class": "egd-share-offer" }, [
          h("p", { text: t("devices.share.offer", { name: phone(o.from).name }) }),
          h("p", {}, [h("strong", { text: o.name }), " · " + D.size(o.file.size || 0, t)]),
          h("div", { "class": "egd-app-buttons" }, [button("share-refuse", "devices.share.refuse", refuse, true), button("share-accept", "devices.share.accept", accept)])]));
        else if (!received.length) body.appendChild(h("p", { "class": "egd-empty", text: t("devices.share.waiting") }));
        received.forEach(function (r, n) {
          body.appendChild(h("div", { "class": "egd-row egd-info" }, [h("span", { "class": "egd-row-icon", html: ctx.icon(r.file.type === "apk" ? "app_file" : r.file.type === "doc" ? "file" : r.file.type) }),
            h("span", { "class": "egd-row-text" }, [h("strong", { text: r.name }), h("span", { text: t("devices.share.in_download") })]),
            r.file.app ? h("button", { type: "button", "class": "egd-text-btn", "data-target": "share-install:" + n, text: t("devices.installer.install"), onclick: function () { P.openPackage(r.file, "share", r.name); } }) : null]));
        });
      }
      function accept() {
        var o = offers[0], got = S.add("internal/Download", o.name, o.file);
        if (got.bad) { ctx.dialog(t(got.bad), [{ label: t("devices.pc.ok"), target: "dialog:ok" }]); return; }
        offers.shift();
        received.unshift({ name: o.name, path: got.path, file: o.file });
        said = t("devices.share.got", { name: o.name });
        draw(); ctx.render();
        ctx.emit("share.accept", { name: o.name, path: got.path, from: o.from });
      }
      function refuse() {
        var o = offers.shift();
        said = t("devices.share.refused");
        draw(); ctx.render();
        ctx.emit("share.refuse", { name: o.name, from: o.from });
      }
      function drawSend(body) {
        P.ids().forEach(function (id) {
          var a = P.app(id);
          body.appendChild(item(id, P.name(id), P.spec(id).size, h("span", { "class": "egd-card-icon", style: "background:" + a.color, html: ctx.icon(a.icon) }), { app: id }));
        });
        (data.files || []).forEach(function (path) {
          if (S.get(path)) body.appendChild(item(S.base(path), S.base(path), S.size(path), h("span", { "class": "egd-row-icon", html: ctx.icon("file") }), { path: path }));
        });
      }
      function item(target, name, size, icon, what) {
        return h("button", { type: "button", "class": "egd-row", "data-target": "share-pick:" + target, onclick: function () { sending = what; what.name = name; go("phones"); } },
          [icon, h("span", { "class": "egd-row-text" }, [h("strong", { text: name }), h("span", { text: D.size(size || 0, t) })])]);
      }
      function send(p) {
        var what = sending;
        sending = null; view = "home";
        said = t("devices.share.sent", { what: what.name, name: p.name });
        draw(); ctx.render(); ctx.say(said);
        ctx.emit("share.send", { to: p.id, id: what.app || null, path: what.path || null });
      }
      function back() {
        if (view === "home") return false;
        view = view === "phones" ? "send" : "home";
        draw();
        return true;
      }
      if (args && args.view) view = args.view;
      draw();
      return { el: el, back: back, redraw: draw, show: function (a) { if (a && a.view) view = a.view; draw(); }, state: function () {
        return { view: view, offer: offers[0] ? offers[0].name : null, received: received.map(function (r) { return { name: r.name, path: r.path }; }), sending: sending ? sending.app || sending.path : null };
      } };
    }
  });
})();
