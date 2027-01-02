/*
  Edugame Devices: Faya AI, a made-up chatbot, an app ("assistant") on both devices (load it after both devices' apps, and devices/site.css
  and meet.js for its looks). It isn't an AI: a game writes its few answers, and it says so when it has none. Nothing typed
  into it leaves the page.

  scenario.assistant = { topics: [{ id, match: ["regular expressions, as text", "that must all be in the message"], after: id (only
    right after that topic), text }], asks: ["messages to tap, in place of typing them"], log: [{ me: true, text } or { text }],
    last: id (the topic of the last answer in log), draft: "a message that's typed but not sent", improve: true (chats are kept to
    improve it: an option in its settings) }
  The first topic that fits answers.

  Events: ai.send {text, topic: id or null}, ai.new, ai.settings {open}, ai.improve {on}.
  state() is { draft, last, sent: how many, settings: open?, improve }.
  Targets: ai-text, ai-send, ai-ask:<n>, ai-new, ai-settings, ai-improve, ai-last (the newest answer).
*/
(function () {
  "use strict";
  var D = window.EdugameDevices;
  function app(ctx) {
    var h = ctx.h, t = ctx.t, s = ctx.scenario.assistant = ctx.scenario.assistant || {}, log = (s.log || []).slice(), last = s.last || null, draft = s.draft || "", sent = 0, settings = false, improve = s.improve !== false;
    var el = h("div", { "class": "egd-vault egd-mail egd-meet egd-ai" });
    function redraw(newest) {
      var inside = el.contains(document.activeElement), at = inside && document.activeElement.getAttribute("data-target");
      draw(); if (ctx.render) ctx.render();
      var f = inside && (el.querySelector('[data-target="' + at + '"]') || el.querySelector("[data-focus]"));
      if (f) f.focus({ preventScroll: true });
      var a = newest && el.querySelector('[data-target="ai-last"]');
      if (a && el.scrollHeight > el.clientHeight) el.scrollTop += a.getBoundingClientRect().top - el.getBoundingClientRect().top - 40;
    }
    function answer(text) {
      var low = text.toLowerCase();
      return (s.topics || []).filter(function (x) { return (!x.after || x.after === last) && x.match.every(function (r) { return new RegExp(r, "i").test(low); }); })[0] || null;
    }
    function send(text) {
      text = text.trim();
      if (!text) return;
      var x = answer(text), says = x ? x.text : t("devices.ai.cant");
      log.push({ me: true, text: text }, { text: says });
      last = x ? x.id : null; draft = ""; sent++;
      ctx.say(t("devices.app.assistant") + ": " + says); redraw(true); ctx.emit("ai.send", { text: text, topic: last });
    }
    function small(target, words, icon, run, pressed) { return h("button", { type: "button", "class": "egd-vault-btn egd-vault-quiet", "data-target": target, "aria-pressed": pressed === undefined ? null : String(pressed), text: words, onclick: run }); }
    function draw() {
      el.innerHTML = "";
      el.appendChild(h("h2", { text: t("devices.app.assistant"), tabindex: "-1", "data-focus": true }));
      el.appendChild(h("div", { "class": "egd-ai-top" }, [
        small("ai-new", t("devices.ai.new"), "plus", function () { log = []; last = null; draft = ""; redraw(); ctx.emit("ai.new"); }),
        small("ai-settings", t("devices.app.settings"), "settings", function () { settings = !settings; redraw(); ctx.emit("ai.settings", { open: settings }); }, settings)]));
      if (settings) {
        var tick = h("input", { type: "checkbox", "data-target": "ai-improve" });
        tick.checked = improve;
        tick.addEventListener("change", function () { improve = tick.checked; redraw(); ctx.emit("ai.improve", { on: improve }); });
        el.appendChild(h("div", { "class": "egd-meet-chat" }, [h("label", { "class": "egd-shop-tick" }, [tick, h("span", {}, [h("strong", { text: t("devices.ai.improve") }), h("br"), h("span", { text: t("devices.ai.improve_about") })])])]));
      }
      el.appendChild(h("div", { "class": "egd-ai-log", role: "log", "aria-label": t("devices.meet.chat") }, log.map(function (x, n) {
        return h("div", { "class": "egd-ai-says" + (x.me ? " egd-ai-me" : ""), "data-target": n === log.length - 1 && !x.me ? "ai-last" : null }, [h("strong", { text: x.me ? t("devices.chat.you") : t("devices.app.assistant") })].concat(x.text.split("\n").map(function (p) { return h("p", { text: p }); })));
      })));
      if ((s.asks || []).length) el.appendChild(h("div", { "class": "egd-made-files", role: "group", "aria-label": t("devices.ai.try") }, [h("strong", { text: t("devices.ai.try"), "aria-hidden": "true" })].concat(s.asks.map(function (q, n) {
        return h("button", { type: "button", "data-target": "ai-ask:" + n, onclick: function () { send(q); } }, [h("span", { html: ctx.icon("chat"), "aria-hidden": "true" }), h("span", { text: q })]);
      }))));
      var i = h("textarea", { rows: draft.length > 60 ? "6" : "2", "data-target": "ai-text", autocomplete: "off", "aria-label": t("devices.ai.type"), placeholder: t("devices.ai.type") });
      i.value = draft;
      i.addEventListener("input", function () { draft = i.value; ctx.emit("form.change", { name: "ai-text" }); });
      i.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(draft); } });
      el.appendChild(h("div", { "class": "egd-meet-write" }, [i, h("button", { type: "button", "class": "egd-vault-btn", "data-target": "ai-send", text: t("devices.mail.send"), onclick: function () { send(draft); } })]));
      el.appendChild(h("p", { "class": "egd-ai-warn", text: t("devices.ai.mistakes") }));
    }
    draw();
    return { el: el, redraw: draw, title: function () { return t("devices.app.assistant"); },
      state: function () { return { draft: draft, last: last, sent: sent, settings: settings, improve: improve }; } };
  }
  D.registerApp({ id: "assistant", name: "devices.app.assistant", icon: "sparkle", color: "#5b3fa0", extra: true, needs: "assistant", open: function (ctx) {
    var a = app(ctx); a.el = ctx.h("div", { "class": "egd-app egd-simple" }, [a.el]); return a; } });
  D.registerDesktopApp({ id: "assistant", name: "devices.app.assistant", icon: "sparkle", color: "#5b3fa0", extra: true, needs: "assistant", width: 540, height: 440, open: app });
})();
