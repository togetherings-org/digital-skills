/*
  Edugame Devices: FayaChat, a chat app like the ones most people use instead of text messages: chats and groups over
  the internet, with ticks (waiting, sent, delivered, read), voice notes, photos, forwarding, muting, leaving a group,
  and blocking. It types with the pretend on-screen keyboard (devices/keyboard.js), and copies to the phone's
  clipboard, as Messages does. It's on the phone when it's in the scenario's home or dock (or installed).

  scenario.chat = {
    chats: [{ id, name, messages: [{ me, from, text, time, status, forwarded: true | "many", voice: 12 (seconds),
                                     photo: "what's in it", link: { label, url }, file: { name, size, app ... } }],
              unread: 2, off: true (their phone is off: messages stay "sent"), stranger: true (not in the contacts),
              group: true, members: ["Ama", "Musa"], addedBy: "555 0188", muted: false }],
    contacts: [{ id, name }],                    // to start a chat or a group with (default: the people in chats)
    photos: [{ id, label, size }]                // what the paper clip offers
  }
  scenario.chat.account = { number, twoStep: false, devices: [{ id, name, when }], stolen: true, sms: { from, text }, code }:
  the account's page (the menu at the top): two-step verification, with a PIN of 6 digits, and the linked devices. stolen:
  someone else is using the account; the app asks for the phone's number, and the code that comes in a text message.
  Events: account.twostep { value }, account.unlink { id }, account.code, account.refused { text }, account.back.
  Targets: chat-menu, account-twostep, pin-box, pin-save, account-device:<id>, account-send, code-box, code-go.
  state().account: { twoStep, devices: [ids], sent }.
  Without the internet a message waits (a clock), and goes by itself once the phone is connected.
  Events: chat.open { chat }, chat.send { chat, text, status }, chat.voice { chat, seconds }, chat.photo { chat, photo },
  chat.delivered { chat, text }, chat.select { chat, n }, chat.forward { from, to: [ids], text, many }, chat.delete
  { chat, n }, chat.play { chat, n }, chat.info { chat }, chat.mute { chat, value }, chat.leave { chat }, chat.block
  { chat, report }, group.create { name, members }.
  state(): { view: "list" | "chat" | "info" | "attach" | "forward" | "new" | "members" | "name", chat, selected,
  recording, to, members, last: the open chat's last message, chats: [ids], blocked: [ids] }.
  Targets: chat:<id>, chat-new, chat-box, chat-send, chat-mic, voice-send, voice-cancel, chat-attach, attach:<id>,
  chat-title, chat-msg:<n>, msg-forward, msg-copy, msg-delete, msg-cancel, forward-to:<id>, forward-send, chat-mute,
  chat-leave, chat-block, chat-report, new-group, member:<id>, members-next, group-name, group-create, voice:<n>,
  chat-link:<n>, chat-file:<n>, app-back.
*/
(function () {
  "use strict";
  var D = window.EdugameDevices;
  var TICKS = { waiting: "clock", sent: "check", delivered: "checks", read: "checks" };

  D.registerApp({
    id: "chat", name: "devices.app.chat", icon: "chat", color: "#5b3a9b", hidden: true,
    open: function (ctx, args) {
      var h = ctx.h, t = ctx.t, data = ctx.data;
      var chats = JSON.parse(JSON.stringify(data.chats || []));
      var view = "list", open = null, selected = null, forwarding = null, to = [], members = [], blocked = [];
      var boxes = {}, nameBox = null, recording = null, made = 0, list = null;
      var account = data.account ? JSON.parse(JSON.stringify(data.account)) : null, pinBox = null, codeBox = null, wrong = null, sent = false;
      if (account && account.stolen) view = "register";
      var el = h("div", { "class": "egd-app egd-messages egd-chat" });

      function find(id) { return chats.filter(function (c) { return c.id === id; })[0] || null; }
      function contacts() { return data.contacts || chats.filter(function (c) { return !c.group && !c.stranger; }); }
      function online() { return ctx.online().internet; }
      function initial(name) { var c = String(name).trim().charAt(0); return /[0-9+]/.test(c) || !c ? "#" : c.toUpperCase(); }
      function avatar(c) { return h("span", { "class": "egd-avatar", "aria-hidden": "true", html: c.group ? ctx.icon("group") : null, text: c.group ? null : initial(c.name) }); }
      function clock(n) { return Math.floor(n / 60) + ":" + ("0" + n % 60).slice(-2); }
      function what(m) {
        return m.text || (m.voice ? t("devices.chat.voice") + " " + clock(m.voice) : m.photo ? t("devices.chat.photo") + ": " + m.photo : m.file ? m.file.name : "");
      }
      function iconButton(target, icon, label, run) {
        return h("button", { type: "button", "class": "egd-icon-btn", "data-target": target, "aria-label": label, title: label, html: ctx.icon(icon), onclick: run });
      }
      function backButton() { return iconButton("app-back", "arrow_back", t("devices.nav.back"), function () { back(); ctx.render(); }); }
      function title(text) { return h("h2", { text: text, tabindex: "-1", "data-focus": true }); }
      function redraw() { draw(); ctx.render(); }
      function go(v) { view = v; ctx.hideKeyboard(); redraw(); }

      // ------------------------------------------------------------ sending

      function push(c, m) {
        m.me = true;
        m.time = ctx.scenario.time;
        m.status = !online() ? "waiting" : c.off ? "sent" : "delivered";
        c.messages.push(m);
        chats = [c].concat(chats.filter(function (x) { return x !== c; }));
        return m;
      }
      // Back on the internet: what was waiting goes.
      function flush() {
        if (!online()) return;
        chats.forEach(function (c) {
          c.messages.forEach(function (m) {
            if (m.status !== "waiting") return;
            m.status = c.off ? "sent" : "delivered";
            ctx.emit("chat.delivered", { chat: c.id, text: m.text || "" });
          });
        });
      }
      function sendText() {
        var c = find(open), text = boxes[open].text().trim();
        if (!text) return;
        boxes[open].set("");
        var m = push(c, { text: text });
        redraw();
        ctx.emit("chat.send", { chat: c.id, text: text, status: m.status });
      }
      function sendVoice(seconds) {
        var c = find(open);
        recording = null;
        push(c, { voice: Math.max(1, Math.round(seconds)) });
        redraw();
        ctx.emit("chat.voice", { chat: c.id, seconds: Math.max(1, Math.round(seconds)) });
      }

      // ------------------------------------------------------------ drawing

      function draw() {
        el.innerHTML = ""; list = null;
        if (open && !find(open)) { open = null; view = "list"; }
        ({ list: drawList, chat: drawChat, info: drawInfo, attach: drawAttach, forward: drawForward, "new": drawNew, members: drawMembers, name: drawName, account: drawAccount, twostep: drawTwoStep, register: drawRegister })[view]();
      }

      function drawList() {
        el.appendChild(h("div", { "class": "egd-bar" }, [title(t("devices.app.chat")), iconButton("chat-new", "plus", t("devices.chat.new"), function () { go("new"); }),
          account ? iconButton("chat-menu", "settings", t("devices.chat.account"), function () { go("account"); }) : null]));
        if (!online()) el.appendChild(h("p", { "class": "egd-chat-offline", text: t("devices.chat.offline") }));
        var rows = h("div", { "class": "egd-list", role: "list" });
        if (!chats.length) rows.appendChild(h("p", { "class": "egd-empty", text: t("devices.chat.none") }));
        chats.forEach(function (c) {
          var m = c.messages[c.messages.length - 1];
          rows.appendChild(h("div", { role: "listitem" }, [h("button", { type: "button", "class": "egd-row" + (c.unread ? " egd-unread" : ""), "data-target": "chat:" + c.id, onclick: function () { show({ chat: c.id }); ctx.render(); } }, [
            avatar(c), h("span", { "class": "egd-row-text" }, [h("strong", { text: c.name }), h("span", { text: m ? (m.me ? t("devices.chat.you") + ": " : m.from ? m.from + ": " : "") + what(m) : "" })]),
            h("span", { "class": "egd-row-time" }, [m ? m.time || "" : "", c.muted ? h("span", { "class": "egd-chat-muted", role: "img", "aria-label": t("devices.chat.muted"), html: ctx.icon("mute") }) : null,
              c.unread ? h("span", { "class": "egd-chat-count" }, [String(c.unread), h("span", { "class": "egd-sr", text: " " + t("devices.messages.unread") })]) : null])])]));
        });
        el.appendChild(rows);
      }

      function drawChat() {
        var c = find(open);
        if (selected !== null) el.appendChild(h("div", { "class": "egd-bar egd-select-bar" }, [
          iconButton("msg-cancel", "close", t("devices.files.cancel_select"), function () { selected = null; redraw(); }), h("h2", { text: "1", "aria-label": t("devices.files.selected", { n: 1 }), tabindex: "-1", "data-focus": true }),
          iconButton("msg-copy", "file", t("devices.kb.copy"), function () { ctx.copy(what(c.messages[selected])); selected = null; redraw(); }),
          iconButton("msg-delete", "delete", t("devices.messages.delete_yes"), askDelete),
          iconButton("msg-forward", "forward", t("devices.chat.forward"), function () { forwarding = c.messages[selected]; to = []; go("forward"); })]));
        else el.appendChild(h("div", { "class": "egd-bar" }, [backButton(),
          h("button", { type: "button", "class": "egd-chat-title", "data-target": "chat-title", onclick: function () { go("info"); ctx.emit("chat.info", { chat: c.id }); } }, [avatar(c),
            h("span", { "class": "egd-row-text" }, [title(c.name), c.group ? h("span", { text: [t("devices.chat.you")].concat(c.members || []).join(", ") }) : null])])]));
        list = h("div", { "class": "egd-bubbles", role: "list" });
        list.appendChild(h("p", { "class": "egd-chat-note", text: t("devices.chat.encrypted") }));
        if (c.addedBy) list.appendChild(h("p", { "class": "egd-chat-note", text: t("devices.chat.added", { name: c.addedBy }) }));
        c.messages.forEach(function (m, n) { list.appendChild(bubble(c, m, n)); });
        if (c.stranger && blocked.indexOf(c.id) < 0) list.appendChild(h("div", { "class": "egd-chat-stranger" }, [h("p", { text: t("devices.chat.stranger") }),
          h("div", { "class": "egd-app-buttons" }, blockButtons(c))]));
        el.appendChild(list);
        setTimeout(function () { if (list) list.scrollTop = list.scrollHeight; }, 0);
        if (blocked.indexOf(c.id) >= 0) { el.appendChild(h("p", { "class": "egd-chat-offline", text: t("devices.chat.blocked", { name: c.name }) })); return; }
        el.appendChild(recording === "locked" ? recordBar() : writeBar(c));
      }
      function blockButtons(c) {
        return [["chat-block", "devices.chat.block", false], ["chat-report", "devices.chat.report", true]].map(function (x) {
          return h("button", { type: "button", "class": "egd-button egd-plain", "data-target": x[0], text: t(x[1]), onclick: function () { askBlock(c, x[2]); } });
        });
      }
      function bubble(c, m, n) {
        var last = m.me && !c.messages.slice(n + 1).some(function (x) { return x.me; });
        var kids = [h("span", { "class": "egd-sr", text: (m.me ? t("devices.messages.you") : m.from || c.name) + ": " })];
        if (c.group && !m.me && m.from) kids.push(h("strong", { "class": "egd-chat-from", "aria-hidden": "true", text: m.from }));
        if (m.forwarded) kids.push(h("span", { "class": "egd-chat-forwarded" }, [h("span", { html: ctx.icon("forward") }), t(m.forwarded === "many" ? "devices.chat.forwarded_many" : "devices.chat.forwarded")]));
        if (m.photo) kids.push(h("span", { "class": "egd-chat-photo", role: "img", "aria-label": t("devices.chat.photo") + ": " + m.photo }, [h("span", { html: ctx.icon("image") }), h("span", { text: m.photo })]));
        if (m.voice) kids.push(h("button", { type: "button", "class": "egd-chat-voice", "data-target": "voice:" + n, "aria-label": t("devices.chat.play", { time: clock(m.voice) }), onclick: function () { ctx.say(t("devices.chat.playing")); ctx.emit("chat.play", { chat: c.id, n: n }); } },
          [h("span", { html: ctx.icon("play") }), h("span", { "class": "egd-chat-wave", "aria-hidden": "true" }), h("span", { text: clock(m.voice) })]));
        if (m.file) kids.push(h("button", { type: "button", "class": "egd-chat-voice", "data-target": "chat-file:" + n, onclick: function () { if (m.file.app && ctx.installer) ctx.installer.openPackage(m.file, "chat", m.file.name); } },
          [h("span", { html: ctx.icon(m.file.app ? "app_file" : "file") }), h("span", { text: m.file.name + " · " + D.size(m.file.size || 0, t) })]));
        if (m.text) kids.push(h("span", { text: m.text }));
        if (m.link) kids.push(h("button", { type: "button", "class": "egd-link", "data-target": "chat-link:" + n, text: m.link.label || m.link.url, onclick: function () {
          ctx.emit("link.tap", { url: m.link.url, chat: c.id }); ctx.open("browser", { url: m.link.url }); } }));
        kids.push(h("span", { "class": "egd-bubble-time" }, [m.time || "", m.me && m.status ? h("span", { "class": "egd-chat-ticks" + (m.status === "read" ? " egd-read" : ""), role: "img", "aria-label": t("devices.chat.is_" + m.status), html: ctx.icon(TICKS[m.status]) }) : null,
          last && m.status ? h("span", { "aria-hidden": "true", text: t("devices.chat.is_" + m.status) }) : null]));
        var b = h("div", { "class": "egd-bubble" + (m.me ? " egd-me" : "") + (selected === n ? " egd-held" : ""), role: "listitem", tabindex: "0", "data-target": "chat-msg:" + n }, kids);
        function pick() { selected = n; ctx.hideKeyboard(); redraw(); ctx.emit("chat.select", { chat: c.id, n: n }); }
        D.hold(b, pick);
        b.addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target === b) { e.preventDefault(); pick(); } });
        return b;
      }

      // The box to write in; the microphone beside it turns into Send once there's something to send.
      function writeBar(c) {
        if (!boxes[c.id]) boxes[c.id] = ctx.textBox({ target: "chat-box", label: t("devices.chat.message"), placeholder: t("devices.chat.message"), enter: "send", onEnter: sendText, onChange: function () { boxes[c.id].swap(); } });      // swap: the buttons drawn last
        var box = boxes[c.id];
        box.el.classList.add("egd-reply-input");
        var send = iconButton("chat-send", "send", t("devices.messages.send"), sendText);
        var mic = micButton();
        send.classList.add("egd-send"); mic.classList.add("egd-send");
        function swap() { var any = !!box.text().trim(); send.hidden = !any; mic.hidden = any; }
        box.swap = swap;
        swap();
        return h("div", { "class": "egd-reply" }, [iconButton("chat-attach", "attach", t("devices.chat.attach"), function () { go("attach"); }), box.el, send, mic]);
      }
      // Hold it to record, and let go to send. A tap (or Enter) records until Send or Cancel is tapped.
      function micButton() {
        var started = null, held = false;
        var b = iconButton("chat-mic", "mic", t("devices.chat.record"), function () {
          if (held) { held = false; return; }
          recording = "locked"; ctx.hideKeyboard(); redraw();
        });
        b.addEventListener("pointerdown", function (e) { if (e.button) return; held = false; started = Date.now(); b.classList.add("egd-recording"); recording = "held"; });
        b.addEventListener("pointerup", function () {
          b.classList.remove("egd-recording");
          var ms = started === null ? 0 : Date.now() - started;
          started = null; recording = null;
          if (ms >= 500) { held = true; sendVoice(ms / 1000); }
        });
        ["pointerleave", "pointercancel"].forEach(function (n) { b.addEventListener(n, function () { b.classList.remove("egd-recording"); if (started !== null) { started = null; recording = null; } }); });
        b.addEventListener("contextmenu", function (e) { e.preventDefault(); });
        return b;
      }
      function recordBar() {
        var from = Date.now();
        return h("div", { "class": "egd-reply" }, [iconButton("voice-cancel", "delete", t("devices.phone.cancel"), function () { recording = null; redraw(); }),
          h("span", { "class": "egd-chat-recording", role: "status" }, [h("span", { html: ctx.icon("mic") }), t("devices.chat.recording")]),
          (function () { var b = iconButton("voice-send", "send", t("devices.messages.send"), function () { sendVoice((Date.now() - from) / 1000); }); b.classList.add("egd-send"); return b; })()]);
      }

      function pickRow(c, target, on, run) {
        return h("button", { type: "button", "class": "egd-row" + (on ? " egd-selected" : ""), "data-target": target, "aria-pressed": on ? "true" : "false", onclick: run }, [avatar(c),
          h("span", { "class": "egd-row-text" }, [h("strong", { text: c.name })]), on ? h("span", { "class": "egd-row-icon", html: ctx.icon("check") }) : null]);
      }
      function toggle(arr, id) { var i = arr.indexOf(id); if (i >= 0) arr.splice(i, 1); else arr.push(id); }
      function bigButton(target, word, run, off) { return h("div", { "class": "egd-app-buttons" }, [h("button", { type: "button", "class": "egd-button", "data-target": target, text: t(word), disabled: off, onclick: run })]); }

      function drawAttach() {
        el.appendChild(h("div", { "class": "egd-bar" }, [backButton(), title(t("devices.chat.attach"))]));
        var rows = h("div", { "class": "egd-list" });
        (data.photos || []).forEach(function (p) {
          rows.appendChild(h("button", { type: "button", "class": "egd-row", "data-target": "attach:" + p.id, onclick: function () {
            var c = find(open); push(c, { photo: p.label }); view = "chat"; redraw(); ctx.emit("chat.photo", { chat: c.id, photo: p.id });
          } }, [h("span", { "class": "egd-row-icon egd-kind-image", html: ctx.icon("image") }), h("span", { "class": "egd-row-text" }, [h("strong", { text: p.label }), h("span", { text: D.size(p.size || 0, t) })])]));
        });
        if (!(data.photos || []).length) rows.appendChild(h("p", { "class": "egd-empty", text: t("devices.chat.no_photos") }));
        el.appendChild(rows);
      }
      function drawForward() {
        el.appendChild(h("div", { "class": "egd-bar" }, [backButton(), title(t("devices.chat.forward_to"))]));
        var rows = h("div", { "class": "egd-list" }), many = forwarding.forwarded === "many";
        if (many) rows.appendChild(h("p", { "class": "egd-list-about", text: t("devices.chat.one_at_a_time") }));
        chats.forEach(function (c) {
          if (c.id === open || c.stranger) return;
          rows.appendChild(pickRow(c, "forward-to:" + c.id, to.indexOf(c.id) >= 0, function () {
            if (many && to.indexOf(c.id) < 0) to = [];
            toggle(to, c.id); redraw(); }));
        });
        el.appendChild(rows);
        el.appendChild(bigButton("forward-send", "devices.messages.send", function () {
          var m = forwarding, from = open, sent = to.slice();
          sent.forEach(function (id) { push(find(id), { text: m.text, voice: m.voice, photo: m.photo, file: m.file, forwarded: many ? "many" : true }); });
          selected = null; forwarding = null; to = []; view = "chat";
          if (sent.length === 1) open = sent[0];
          redraw();
          ctx.emit("chat.forward", { from: from, to: sent, text: m.text || "", many: many });
        }, !to.length));
      }
      function drawInfo() {
        var c = find(open);
        el.appendChild(h("div", { "class": "egd-bar" }, [backButton(), title(c.name)]));
        var rows = h("div", { "class": "egd-list" });
        rows.appendChild(h("button", { type: "button", "class": "egd-row egd-toggle-row", role: "switch", "aria-checked": c.muted ? "true" : "false", "data-target": "chat-mute", onclick: function () {
          c.muted = !c.muted; redraw(); ctx.emit("chat.mute", { chat: c.id, value: c.muted }); } }, [h("span", { "class": "egd-row-text" }, [h("strong", { text: t("devices.chat.mute") }), h("span", { text: t("devices.chat.mute_about") })]),
          h("span", { "class": "egd-switch" + (c.muted ? " egd-on" : ""), "aria-hidden": "true" })]));
        if (c.group) {
          rows.appendChild(h("h3", { "class": "egd-list-head", text: t("devices.chat.members", { n: (c.members || []).length + 1 }) }));
          [t("devices.chat.you")].concat(c.members || []).forEach(function (m) { rows.appendChild(h("div", { "class": "egd-row egd-info" }, [avatar({ name: m }), h("span", { "class": "egd-row-text" }, [h("strong", { text: m })])])); });
          rows.appendChild(h("button", { type: "button", "class": "egd-row egd-chat-danger", "data-target": "chat-leave", onclick: function () {
            ctx.dialog(t("devices.chat.leave_ask", { name: c.name }), [{ label: t("devices.phone.cancel"), target: "dialog:cancel" }, { label: t("devices.chat.leave"), target: "dialog:leave", run: function () {
              chats = chats.filter(function (x) { return x !== c; }); open = null; view = "list"; redraw(); ctx.emit("chat.leave", { chat: c.id }); } }], { kind: "leave" });
          } }, [h("span", { "class": "egd-row-icon", html: ctx.icon("leave") }), h("strong", { text: t("devices.chat.leave_group") })]));
        } else rows.appendChild(h("div", { "class": "egd-app-buttons" }, blockButtons(c)));
        el.appendChild(rows);
      }
      function askBlock(c, report) {
        ctx.dialog(t(report ? "devices.chat.report_ask" : "devices.chat.block_ask", { name: c.name }), [{ label: t("devices.phone.cancel"), target: "dialog:cancel" },
          { label: t(report ? "devices.chat.report" : "devices.chat.block"), target: "dialog:block", run: function () {
            blocked.push(c.id);
            if (report) { chats = chats.filter(function (x) { return x !== c; }); open = null; view = "list"; } else view = "chat";
            redraw(); ctx.emit("chat.block", { chat: c.id, report: report });
          } }], { kind: "block" });
      }
      function askDelete() {
        var c = find(open), n = selected;
        ctx.dialog(t("devices.chat.delete_ask"), [{ label: t("devices.phone.cancel"), target: "dialog:cancel" }, { label: t("devices.messages.delete_yes"), target: "dialog:delete", run: function () {
          c.messages.splice(n, 1); selected = null; redraw(); ctx.emit("chat.delete", { chat: c.id, n: n }); } }], { kind: "delete" });
      }

      // ------------------------------------------------------------ the account

      function wrongLine() { return wrong ? h("p", { "class": "egd-made-error", role: "alert" }, [h("span", { html: ctx.icon("warning") }), h("span", { text: wrong })]) : null; }
      function drawAccount() {
        el.appendChild(h("div", { "class": "egd-bar" }, [backButton(), title(t("devices.chat.account"))]));
        var rows = h("div", { "class": "egd-list" });
        rows.appendChild(h("button", { type: "button", "class": "egd-row egd-toggle-row", role: "switch", "aria-checked": account.twoStep ? "true" : "false", "data-target": "account-twostep", onclick: function () {
          if (account.twoStep) { account.twoStep = false; redraw(); ctx.emit("account.twostep", { value: false }); } else { pinBox = null; wrong = null; go("twostep"); } } }, [
          h("span", { "class": "egd-row-text" }, [h("strong", { text: t("devices.chat.twostep") }), h("span", { text: t("devices.chat.twostep_about") })]),
          h("span", { "class": "egd-switch" + (account.twoStep ? " egd-on" : ""), "aria-hidden": "true" })]));
        rows.appendChild(h("h3", { "class": "egd-list-head", text: t("devices.chat.linked") }));
        if (!(account.devices || []).length) rows.appendChild(h("p", { "class": "egd-list-about", text: t("devices.chat.linked_none") }));
        (account.devices || []).forEach(function (d) {
          rows.appendChild(h("button", { type: "button", "class": "egd-row", "data-target": "account-device:" + d.id, onclick: function () {
            ctx.dialog(t("devices.chat.unlink_ask", { name: d.name }), [{ label: t("devices.phone.cancel"), target: "dialog:cancel" }, { label: t("devices.chat.unlink"), target: "dialog:unlink", run: function () {
              account.devices = account.devices.filter(function (x) { return x !== d; }); redraw(); ctx.emit("account.unlink", { id: d.id }); } }], { kind: "unlink" });
          } }, [h("span", { "class": "egd-row-icon", html: ctx.icon("desktop") }), h("span", { "class": "egd-row-text" }, [h("strong", { text: d.name }), h("span", { text: d.when })])]));
        });
        el.appendChild(rows);
      }
      function savePin() {
        if (!/^\d{6}$/.test(pinBox.text())) { wrong = t("devices.chat.pin_wrong"); redraw(); return; }
        wrong = null; account.twoStep = true; go("account"); ctx.emit("account.twostep", { value: true });
      }
      function drawTwoStep() {
        if (!pinBox) pinBox = ctx.textBox({ target: "pin-box", label: t("devices.chat.pin"), placeholder: t("devices.chat.pin"), numeric: true, enter: "done", onEnter: savePin });
        el.appendChild(h("div", { "class": "egd-bar" }, [backButton(), title(t("devices.chat.twostep"))]));
        el.appendChild(h("div", { "class": "egd-add egd-chat-account" }, [h("p", { text: t("devices.chat.pin_about") }), pinBox.el, wrongLine(), bigButton("pin-save", "devices.chat.pin_save", savePin)]));
      }
      function checkCode() {
        if (codeBox.text() !== String(account.code)) { wrong = t("devices.chat.code_wrong"); redraw(); ctx.emit("account.refused", { text: codeBox.text() }); return; }
        wrong = null; account.stolen = false; account.devices = []; sent = false; go("list"); ctx.emit("account.back");
      }
      function drawRegister() {
        if (!codeBox) codeBox = ctx.textBox({ target: "code-box", label: t("devices.chat.code"), placeholder: t("devices.chat.code"), numeric: true, enter: "done", onEnter: checkCode });
        el.appendChild(h("div", { "class": "egd-bar" }, [title(t("devices.app.chat"))]));
        if (sent) el.appendChild(D.smsCard(ctx, { from: account.sms.from, text: account.sms.text, where: t("devices.site.sms") }));
        el.appendChild(h("div", { "class": "egd-add egd-chat-account" }, sent ? [h("p", { text: t("devices.chat.code_about", { number: account.number }) }), codeBox.el, wrongLine(), bigButton("code-go", "devices.chat.next", checkCode)] :
          [h("p", { text: t("devices.chat.stolen") }), h("p", { text: t("devices.chat.stolen_about", { number: account.number }) }),
           bigButton("account-send", "devices.chat.send_code", function () { sent = true; redraw(); ctx.say(account.sms.from + ": " + account.sms.text); ctx.emit("account.code"); })]));
      }

      // ------------------------------------------------------------ a new chat, and a new group

      function drawNew() {
        el.appendChild(h("div", { "class": "egd-bar" }, [backButton(), title(t("devices.chat.new"))]));
        var rows = h("div", { "class": "egd-list" }, [h("button", { type: "button", "class": "egd-row", "data-target": "new-group", onclick: function () { members = []; go("members"); } }, [
          h("span", { "class": "egd-row-icon", html: ctx.icon("group") }), h("span", { "class": "egd-row-text" }, [h("strong", { text: t("devices.chat.new_group") })])])]);
        contacts().forEach(function (c) { rows.appendChild(pickRow(c, "contact:" + c.id, false, function () {
          if (!find(c.id)) chats.unshift({ id: c.id, name: c.name, messages: [] });
          show({ chat: c.id }); ctx.render(); })); });
        el.appendChild(rows);
      }
      function drawMembers() {
        el.appendChild(h("div", { "class": "egd-bar" }, [backButton(), title(t("devices.chat.choose_members"))]));
        var rows = h("div", { "class": "egd-list" });
        contacts().forEach(function (c) { rows.appendChild(pickRow(c, "member:" + c.id, members.indexOf(c.id) >= 0, function () { toggle(members, c.id); redraw(); })); });
        el.appendChild(rows);
        el.appendChild(bigButton("members-next", "devices.chat.next", function () { nameBox = null; view = "name"; redraw(); }, !members.length));
      }
      function drawName() {
        if (!nameBox) nameBox = ctx.textBox({ target: "group-name", label: t("devices.chat.group_name"), placeholder: t("devices.chat.group_name"), enter: "done", onEnter: create });
        el.appendChild(h("div", { "class": "egd-bar" }, [backButton(), title(t("devices.chat.new_group"))]));
        el.appendChild(h("div", { "class": "egd-add" }, [nameBox.el, bigButton("group-create", "devices.chat.create", create)]));
      }
      function create() {
        var name = nameBox.text().trim();
        if (!name) return;
        var c = { id: "group-" + (++made), name: name, group: true, messages: [], members: contacts().filter(function (x) { return members.indexOf(x.id) >= 0; }).map(function (x) { return x.name; }) };
        chats.unshift(c);
        open = c.id; view = "chat"; ctx.hideKeyboard(); redraw();
        ctx.emit("group.create", { name: name, members: members.slice() });
      }

      // ------------------------------------------------------------

      function back() {
        if (recording === "locked") { recording = null; draw(); return true; }
        if (view === "chat" && selected !== null) { selected = null; draw(); return true; }
        if (view === "list" || view === "register") return false;
        view = { chat: "list", info: "chat", attach: "chat", forward: "chat", "new": "list", members: "new", name: "members", account: "list", twostep: "account" }[view];
        if (view === "list") open = null;
        draw();
        return true;
      }
      function show(a) {
        if (a && a.chat && find(a.chat)) {
          open = a.chat; view = "chat"; selected = null; recording = null;
          find(open).unread = 0;
          draw();
          ctx.emit("chat.open", { chat: open });
        } else draw();
      }
      show(args);
      return { el: el, back: back, show: show, redraw: function () { flush(); draw(); }, state: function () {
        var c = open ? find(open) : null, m = c && c.messages[c.messages.length - 1];
        return { view: view, chat: open, selected: selected, recording: recording, to: to.slice(), members: members.slice(), blocked: blocked.slice(),
                 account: account ? { twoStep: !!account.twoStep, devices: (account.devices || []).map(function (x) { return x.id; }), sent: sent } : null,
                 last: m ? { me: !!m.me, text: m.text || "", status: m.status || null } : null, chats: chats.map(function (x) { return x.id; }) };
      } };
    }
  });
})();
