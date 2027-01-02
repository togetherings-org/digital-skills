/*
  Edugame Devices: Faya Meet, made-up video calls, an app ("meet") on both devices (load it after both devices' apps, and
  devices/site.css and shop.js for its looks). It never uses the real microphone or camera: the people are drawings, and what they
  say is in words.

  scenario.meet = { code, title, me: { name, look }, people: [{ name, look (0 to 5), cam: false }], mic: true, cam: true (how they start),
    inside: true (in the call already), says: { who, text } (what someone says now), thanks: "what they say once you've talked", weak: true (the
    picture breaks up until the camera is off), windows: [{ id, name, icon }] (what can be shared), sharing: id, chat: [{ from, text }] }

  Events: meet.code (a wrong code), meet.join {mic, cam}, meet.in, meet.mic {on, talked}, meet.cam {on}, meet.audio {on} (Audio only), meet.pick,
  meet.share {id}, meet.stop, meet.hand {up}, meet.chat {text}, meet.leave {sharing}.
  state() is { view: "start" | "waiting" | "call" | "left", typed, mic, cam, audio, talked, sharing, picking, hand, chatting, text }.
  Targets: meet-code, meet-mic, meet-cam, meet-join, meet-audio, meet-share, meet-window:<id>, meet-stop, meet-hand, meet-chat, meet-text,
  meet-send, meet-leave, meet-again, and meet-says (what someone says).
*/
(function () {
  "use strict";
  var D = window.EdugameDevices, WAIT_MS = 700, TALK_MS = 900;
  // People, as simple drawings: skin, hair, clothes, and what's behind them.
  var LOOKS = [["#6b4226", "#1d1411", "#c98a1b", "#cfe0d2"], ["#8a5a36", "#241713", "#2f6b8f", "#e6dccb"], ["#57351f", "#120d0b", "#8c3b4a", "#d5dbe6"], ["#7a4b2c", "#3b3b3b", "#3f7a4d", "#eadfd0"], ["#9a6a45", "#2a1a14", "#6a4a8c", "#dbe7ea"], ["#4d2f1c", "#0f0b0a", "#b5552b", "#e2e6d3"]];
  function face(n) {
    var c = LOOKS[(n || 0) % LOOKS.length];
    return '<svg viewBox="0 0 160 110" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="160" height="110" fill="' + c[3] + '"/><path d="M34 110c2-26 22-34 46-34s44 8 46 34z" fill="' + c[2] + '"/><path d="M70 66h20v16c-6 6-14 6-20 0z" fill="' + c[0] + '"/>' +
      '<ellipse cx="80" cy="46" rx="21" ry="25" fill="' + c[0] + '"/><path d="M58 44C56 12 104 12 102 44c-4-12-12-15-22-15s-18 3-22 15z" fill="' + c[1] + '"/><circle cx="72" cy="47" r="2.200" fill="#111"/><circle cx="88" cy="47" r="2.200" fill="#111"/><path d="M72 58c5 4 11 4 16 0" fill="none" stroke="#111" stroke-width="2" stroke-linecap="round"/></svg>';
  }
  function app(ctx) {
    var h = ctx.h, t = ctx.t, s = ctx.scenario.meet = ctx.scenario.meet || {}, me = s.me || { name: t("devices.mail.me"), look: 0 };
    var view = s.inside ? "call" : "start", mic = s.mic !== false, cam = s.cam !== false, audio = false, talked = false, sharing = s.sharing || null, picking = false, hand = false, chatting = false;
    var typed = "", text = "", error = null, says = s.says || null, chat = (s.chat || []).slice(), timer = null;
    var el = h("div", { "class": "egd-vault egd-mail egd-meet" });
    function live() { return !ctx.live || ctx.live(); }
    function redraw(move) {
      var inside = el.contains(document.activeElement), at = inside && document.activeElement.getAttribute("data-target");
      draw(); if (ctx.render) ctx.render();
      var f = inside && ((at && !move && el.querySelector('[data-target="' + at + '"]')) || el.querySelector("[data-focus]"));
      if (f) f.focus();
    }
    function later(ms, run) { clearTimeout(timer); timer = setTimeout(function () { timer = null; if (live()) run(); }, ms); }
    function tool(target, icon, words, run, o) {
      return h("button", { type: "button", "class": "egd-meet-tool" + (o && o.off ? " egd-meet-off" : "") + (o && o.leave ? " egd-meet-leave" : ""), "data-target": target, "aria-pressed": o && o.pressed !== undefined ? String(o.pressed) : null, onclick: run }, [h("span", { html: ctx.icon(icon), "aria-hidden": "true" }), h("span", { text: words })]);
    }
    function micTool() {
      return tool("meet-mic", mic ? "mic" : "mic_off", t(mic ? "devices.meet.mute" : "devices.meet.unmute"), function () {
        mic = !mic;
        if (mic && view === "call" && s.thanks && !talked) later(TALK_MS, function () { talked = true; says = { who: s.says ? s.says.who : "", text: s.thanks }; ctx.say(says.who + ": " + says.text); redraw(); ctx.emit("meet.heard"); });
        else if (!mic) clearTimeout(timer);
        redraw(); ctx.emit("meet.mic", { on: mic, talked: talked });
      }, { off: !mic });
    }
    function camTool() { return tool("meet-cam", cam ? "video" : "video_off", t(cam ? "devices.meet.cam_off" : "devices.meet.cam_on"), function () { cam = !cam; if (cam) audio = false; redraw(); ctx.emit("meet.cam", { on: cam }); }, { off: !cam }); }
    function tile(p, mine) {
      var on = mine ? cam && !audio : p.cam !== false && !audio, blur = on && s.weak && cam;
      return h("div", { "class": "egd-meet-tile" + (blur ? " egd-meet-weak" : "") + (mine && hand ? " egd-meet-hand" : ""), role: "img", "aria-label": p.name + (on ? "" : " (" + t("devices.meet.no_picture") + ")") + (mine && !mic ? " (" + t("devices.meet.muted") + ")" : "") }, [
        on ? h("span", { "class": "egd-meet-face", html: face(p.look) }) : h("span", { "class": "egd-meet-letter", "aria-hidden": "true", text: p.name.charAt(0) }),
        h("span", { "class": "egd-meet-name", "aria-hidden": "true" }, [mine && !mic ? h("span", { html: ctx.icon("mic_off") }) : null, mine && hand ? h("span", { html: ctx.icon("hand") }) : null, h("span", { text: mine ? t("devices.meet.you", { name: p.name }) : p.name })])]);
    }
    function drawStart() {
      el.appendChild(h("h2", { text: t("devices.app.meet"), tabindex: "-1", "data-focus": true }));
      el.appendChild(h("div", { "class": "egd-meet-me" }, [tile(me, true)]));
      el.appendChild(h("div", { "class": "egd-meet-bar egd-meet-two" }, [micTool(), camTool()]));
      var i = h("input", { type: "text", "data-target": "meet-code", autocomplete: "off", autocapitalize: "none", spellcheck: "false", "aria-invalid": error ? "true" : null });
      i.value = typed;
      i.addEventListener("input", function () { typed = i.value; ctx.emit("form.change", { name: "meet-code" }); });
      i.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); join(); } });
      el.appendChild(h("label", { "class": "egd-vault-field" }, [h("span", { text: t("devices.meet.code") }), i]));
      if (error) el.appendChild(h("p", { "class": "egd-made-error", role: "alert" }, [h("span", { html: ctx.icon("warning") }), h("span", { text: error })]));
      el.appendChild(h("button", { type: "button", "class": "egd-vault-btn", "data-target": "meet-join", text: t("devices.meet.join"), onclick: join }));
    }
    function join() {
      if (typed.trim().toLowerCase().replace(/\s+/g, "-") !== s.code) { error = t("devices.meet.wrong_code"); redraw(); ctx.emit("meet.code"); return; }
      error = null; view = "waiting"; redraw(true); ctx.say(t("devices.meet.waiting")); ctx.emit("meet.join", { mic: mic, cam: cam });
      later(WAIT_MS, function () { view = "call"; redraw(true); ctx.emit("meet.in"); });
    }
    function drawCall() {
      el.appendChild(h("h2", { text: s.title || t("devices.app.meet"), tabindex: "-1", "data-focus": true }));
      var used = audio ? 30 : cam ? 800 : 450;
      el.appendChild(h("p", { "class": "egd-mail-me egd-meet-data", text: t("devices.meet.data", { size: D.size(used, t) }) }));
      if (s.weak && cam) el.appendChild(h("p", { "class": "egd-mail-warn", role: "status" }, [h("span", { html: ctx.icon("wifi_alert") }), h("span", { text: t("devices.meet.weak") })]));
      if (sharing) {
        var w = (s.windows || []).filter(function (x) { return x.id === sharing; })[0];
        el.appendChild(h("div", { "class": "egd-meet-sharing", role: "status" }, [h("span", { html: ctx.icon("present"), "aria-hidden": "true" }), h("span", { text: t("devices.meet.sharing", { what: w ? w.name : "" }) }),
          h("button", { type: "button", "class": "egd-vault-btn", "data-target": "meet-stop", text: t("devices.meet.stop"), onclick: function () { sharing = null; redraw(); ctx.emit("meet.stop"); } })]));
      }
      el.appendChild(h("div", { "class": "egd-meet-tiles" }, (s.people || []).map(function (p) { return tile(p, false); }).concat([tile(me, true)])));
      if (says) el.appendChild(h("p", { "class": "egd-meet-says", role: "status", "data-target": "meet-says" }, [h("strong", { text: says.who + ": " }), h("span", { text: says.text })]));
      if (picking) el.appendChild(h("div", { "class": "egd-made-files", role: "group", "aria-label": t("devices.meet.what_share") }, [h("strong", { text: t("devices.meet.what_share"), "aria-hidden": "true" })].concat((s.windows || []).map(function (x) {
        return h("button", { type: "button", "data-target": "meet-window:" + x.id, onclick: function () { sharing = x.id; picking = false; redraw(); ctx.emit("meet.share", { id: x.id }); } }, [h("span", { html: ctx.icon(x.icon || "desktop") }), h("span", { text: x.name })]);
      }))));
      if (chatting) {
        var log = h("div", { "class": "egd-meet-chat", role: "group", "aria-label": t("devices.meet.chat") }, chat.map(function (c) { return h("p", {}, [h("strong", { text: c.from + ": " }), h("span", { text: c.text })]); }));
        var i = h("input", { type: "text", "data-target": "meet-text", autocomplete: "off", "aria-label": t("devices.meet.type") });
        i.value = text;
        i.addEventListener("input", function () { text = i.value; ctx.emit("form.change", { name: "meet-text" }); });
        i.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); send(); } });
        log.appendChild(h("div", { "class": "egd-meet-write" }, [i, h("button", { type: "button", "class": "egd-vault-btn", "data-target": "meet-send", text: t("devices.mail.send"), onclick: send })]));
        el.appendChild(log);
      }
      el.appendChild(h("div", { "class": "egd-meet-bar", role: "group", "aria-label": t("devices.meet.tools") }, [micTool(), camTool(),
        tool("meet-share", "present", t("devices.meet.share"), function () { picking = !picking; redraw(); ctx.emit("meet.pick"); }, { pressed: picking }),
        tool("meet-hand", "hand", t("devices.meet.hand"), function () { hand = !hand; redraw(); ctx.emit("meet.hand", { up: hand }); }, { pressed: hand }),
        tool("meet-chat", "chat", t("devices.meet.chat"), function () { chatting = !chatting; redraw(); }, { pressed: chatting }),
        tool("meet-audio", "volume", t("devices.meet.audio"), function () { audio = !audio; if (audio) cam = false; redraw(); ctx.emit("meet.audio", { on: audio }); }, { pressed: audio }),
        tool("meet-leave", "call_end", t("devices.meet.leave"), function () { var was = sharing; clearTimeout(timer); sharing = null; view = "left"; redraw(true); ctx.emit("meet.leave", { sharing: was }); }, { leave: true })]));
    }
    function send() { var x = text.trim(); if (!x) return; chat.push({ from: me.name, text: x }); text = ""; redraw(); ctx.emit("meet.chat", { text: x }); }
    function draw() {
      el.innerHTML = "";
      if (view === "start") drawStart();
      else if (view === "call") drawCall();
      else {
        el.appendChild(h("h2", { text: t(view === "waiting" ? "devices.meet.waiting" : "devices.meet.left"), tabindex: "-1", "data-focus": true }));
        if (view === "waiting") el.appendChild(h("p", { text: t("devices.meet.waiting_about") }));
        else el.appendChild(h("button", { type: "button", "class": "egd-vault-btn", "data-target": "meet-again", text: t("devices.meet.again"), onclick: function () { view = s.inside ? "call" : "start"; redraw(true); } }));
      }
    }
    draw();
    return { el: el, redraw: draw, title: function () { return t("devices.app.meet"); }, close: function () { clearTimeout(timer); },
      state: function () { return { view: view, typed: typed, mic: mic, cam: cam, audio: audio, talked: talked, sharing: sharing, picking: picking, hand: hand, chatting: chatting, text: text }; } };
  }
  D.registerApp({ id: "meet", name: "devices.app.meet", icon: "video", color: "#0b6e5f", extra: true, needs: "meet", open: function (ctx) {
    var a = app(ctx); a.el = ctx.h("div", { "class": "egd-app egd-simple" }, [a.el]); return a; } });
  D.registerDesktopApp({ id: "meet", name: "devices.app.meet", icon: "video", color: "#0b6e5f", extra: true, needs: "meet", width: 560, height: 440, open: app });
})();
