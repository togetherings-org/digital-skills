/*
  Edugame Devices: Faya Translate, a made-up translator, on both devices (after everyday.js). It knows only the scenario's sentences,
  and says so for any other.

  scenario.translate = { from: "en", to: "fr", langs: [{ id, size: MB }] (names: devices.lang.<id>), saved: ["en"] (on the device), offline: true,
    phrases: [{ from, to, text, out }], text: already typed, tab: "text" | "speak" | "camera" | "langs", hears: what the microphone hears,
    sign: { from, text: "line\nline", out: "line\nline" } }.
  Events: translate.done {from, to, text, out: or null}, translate.swap, translate.lang {side, id}, translate.heard {text}, translate.camera,
  translate.save {id}, translate.delete {id}, translate.listen {text}.
  Targets: translate-tab:<text|speak|camera|langs>, tr-from:<id>, tr-to:<id>, tr-from, tr-to (open the choice), tr-swap, tr-text, tr-go, tr-listen, tr-clear,
  tr-mic, tr-shutter, tr-save:<id>, tr-delete:<id>.
  state(): { tab, from, to, picking: null | "from" | "to", text, out, saved, offline, listening, seen }.
*/
(function () {
  "use strict";
  var D = window.EdugameDevices;
  function bare(x) { return D.plain(x).replace(/[’‘]/g, "'").replace(/[.,!?;:«»"¿¡]/g, " ").replace(/\s+/g, " ").trim(); }
  D.everyday({ id: "translate", icon: "translate", color: "#6a2c91", width: 470, height: 460, make: function (ui, ctx) {
    var h = ctx.h, t = ctx.t, s = ctx.scenario.translate || {}, tab = s.tab || "text", from = s.from, to = s.to, text = s.text || "", out = null, error = null, picking = null, listening = false, seen = false, saved = (s.saved || []).slice(), timer = null;
    function name(id) { return t("devices.lang." + id); }
    function has(a, b) { return !s.offline || (saved.indexOf(a) >= 0 && saved.indexOf(b) >= 0); }
    function go() {
      if (!text.trim()) return;
      if (!has(from, to)) { error = t("devices.tr.needs_net", { name: name(saved.indexOf(to) < 0 ? to : from) }); out = null; ui.redraw(); ctx.emit("translate.refused"); return; }
      var hit = (s.phrases || []).filter(function (p) { return p.from === from && p.to === to && bare(p.text) === bare(text); })[0];
      out = hit ? hit.out : null; error = hit ? null : t("devices.tr.cant");
      ui.redraw(); ctx.say(out || error); ctx.emit("translate.done", { from: from, to: to, text: text, out: out });
    }
    function swap() { var x = from, was = out; from = to; to = x; if (was) text = was; out = null; error = null; ui.redraw(); ctx.emit("translate.swap", { from: from, to: to }); }
    function side(k, id) {
      return h("button", { type: "button", "class": "egd-ev-btn", "data-target": "tr-" + k, "aria-expanded": String(picking === k), "aria-label": t("devices.tr." + k) + ": " + name(id), onclick: function () { picking = picking === k ? null : k; ui.redraw(); ctx.emit("translate.pick"); } }, [h("span", { text: name(id) }), h("span", { "aria-hidden": "true", text: "▾" })]);
    }
    function pair() {
      ui.add(h("div", { "class": "egd-tr-pair" }, [side("from", from), ui.btn("tr-swap", "", swap, { icon: "swap", label: t("devices.tr.swap") }), side("to", to)]));
      if (picking) ui.add(ui.choose("tr-" + picking, t("devices.tr." + picking), s.langs.map(function (l) { return [l.id, name(l.id)]; }), picking === "from" ? from : to, function (id) {
        var k = picking, other = k === "from" ? to : from;
        if (id === other) { if (k === "from") to = from; else from = to; }
        if (k === "from") from = id; else to = id;
        picking = null; out = null; error = null; ui.redraw(); ctx.emit("translate.lang", { side: k, id: id });
      }));
    }
    function drawText() {
      pair();
      ui.add([ui.box("tr-text", name(from), text, function (v) { text = v; if (out || error) { out = null; error = null; ui.redraw(); } }, go, { rows: "2" }), ui.row([ui.btn("tr-go", t("devices.tr.go"), go, { main: true }), ui.btn("tr-clear", t("devices.tr.clear"), function () { text = ""; out = null; error = null; ui.redraw(); ctx.emit("translate.clear"); })]), ui.error(error)]);
      if (out) ui.add(h("div", { "class": "egd-tr-out", role: "status" }, [h("span", { "class": "egd-ev-quiet", text: name(to) }), h("p", { lang: to, text: out }), ui.btn("tr-listen", t("devices.tr.listen"), function () { ctx.emit("translate.listen", { text: out }); ctx.say(t("devices.tr.playing")); }, { icon: "volume" })]));
    }
    function drawSpeak() {
      pair();
      ui.add([ui.text(t("devices.tr.speak_about"), "egd-ev-quiet"), h("button", { type: "button", "class": "egd-tr-mic" + (listening ? " egd-on" : ""), "data-target": "tr-mic", "aria-label": t("devices.tr.mic"), onclick: function () {
        if (listening) return;
        listening = true; ui.redraw(); ctx.say(t("devices.tr.listening"));
        timer = setTimeout(function () { if (ctx.live && !ctx.live()) return; listening = false; text = s.hears || ""; out = null; error = null; tab = "text"; ui.redraw(); ctx.emit("translate.heard", { text: text }); }, 900);
      } }, [ui.icon("mic")]), ui.text(t(listening ? "devices.tr.listening" : "devices.tr.tap_mic"), "egd-tr-says")]);
    }
    function drawCamera() {
      var x = s.sign;
      if (!x) { ui.add(ui.text(t("devices.tr.no_sign"), "egd-ev-quiet")); return; }
      ui.add([ui.text(t("devices.tr.point"), "egd-ev-quiet"), h("div", { "class": "egd-tr-view" + (seen ? " egd-on" : ""), "data-target": "tr-sign" }, [h("div", { "class": "egd-tr-sign", lang: seen ? to : x.from }, (seen ? x.out : x.text).split("\n").map(function (l) { return h("p", { text: l }); })), h("span", { "class": "egd-tr-pole", "aria-hidden": "true" })]),
        ui.error(error), ui.btn("tr-shutter", t(seen ? "devices.tr.as_written" : "devices.tr.go"), function () {
          if (!seen && !has(x.from, x.from === from ? to : from)) { error = t("devices.tr.needs_net", { name: name(x.from) }); ui.redraw(); return; }
          seen = !seen; ui.redraw(); if (seen) ctx.say(x.out.replace(/\n/g, " ")); ctx.emit("translate.camera", { on: seen }); }, { main: true, icon: "camera" })]);
    }
    function drawLangs() {
      ui.add([ui.title(t("devices.tr.langs")), ui.text(t("devices.tr.langs_about"), "egd-ev-quiet"), ui.error(error)]);
      (s.langs || []).forEach(function (l) {
        var on = saved.indexOf(l.id) >= 0;
        ui.add(h("div", { "class": "egd-protect-item" }, [h("div", {}, [h("strong", { text: name(l.id) }), h("span", { text: on ? t("devices.tr.on_device") : D.size(l.size, t) })]),
          on ? ui.btn("tr-delete:" + l.id, t("devices.cal.delete"), function () { saved.splice(saved.indexOf(l.id), 1); ui.redraw(); ctx.emit("translate.delete", { id: l.id }); }, { label: t("devices.cal.delete") + ": " + name(l.id) }) :
            ui.btn("tr-save:" + l.id, t("devices.tr.download"), function () { if (s.offline) { error = t("devices.maps.needs_net"); ui.redraw(); return; } saved.push(l.id); ui.redraw(); ctx.emit("translate.save", { id: l.id }); }, { icon: "download", label: t("devices.tr.download") + ": " + name(l.id) })]));
      });
    }
    return {
      draw: function () {
        ui.add(h("h2", { "class": "egd-ev-hidden", tabindex: "-1", "data-focus": tab !== "langs" ? true : null, text: t("devices.app.translate") }));
        ui.add(ui.tabs([["text", t("devices.tr.text"), "pencil"], ["speak", t("devices.tr.speak"), "mic"], ["camera", t("devices.app.camera"), "camera"], ["langs", t("devices.tr.langs"), "download"]], tab, function (x) { if (x === tab) return; clearTimeout(timer); listening = false; tab = x; picking = null; error = null; ui.redraw(); ctx.emit("translate.tab", { tab: x }); }));
        if (s.offline) ui.add(ui.note("wifi_off", t("devices.maps.offline")));
        if (tab === "speak") drawSpeak(); else if (tab === "camera") drawCamera(); else if (tab === "langs") drawLangs(); else drawText();
      },
      close: function () { clearTimeout(timer); },
      state: function () { return { tab: tab, from: from, to: to, picking: picking, text: text, out: out, saved: saved.slice(), offline: !!s.offline, listening: listening, seen: seen }; }
    };
  } });
})();
