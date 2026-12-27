/*
  Edugame Devices: Messages (text messages).
  scenario.messages = { threads: [{ id, name, unread, messages: [{ me, text, time, link: { label, url } }] }] }
  Events: message.open {thread}, message.send {thread, text}, message.delete {thread}, link.tap {url, thread}.
  Open it at a conversation with phone.open("messages", { thread: "id" }).
  With scenario.keyboard: true, the reply box types with the pretend on-screen keyboard (devices/keyboard.js), and
  touch and hold on a message copies it (its target is copy:<n>, n counting from 0; the menu's button copy-it).
  A draft (scenario.messages.draft: { thread: text }) starts in the reply box.
  A thread can have a number ({ id, name, number }); with the Phone app (devices/apps/dialer.js), a thread whose
  number or name is a contact's has a Call button (thread-call), and phone.open("messages", { contact: { name,
  number } }) opens that person's thread (a new one if there's none).
*/
(function () {
  "use strict";
  var D = window.EdugameDevices;

  D.registerApp({
    id: "messages", name: "devices.app.messages", icon: "messages", color: "#0b57d0",
    open: function (ctx, args) {
      var h = ctx.h, t = ctx.t;
      var threads = JSON.parse(JSON.stringify(ctx.data.threads || []));
      var open = null, drafts = JSON.parse(JSON.stringify(ctx.data.draft || {})), holding = null, box = null;
      var el = h("div", { "class": "egd-app egd-messages" });

      function contacts() { return (ctx.scenario.phone || {}).contacts || []; }
      function plainNumber(n) { return String(n || "").replace(/[^0-9+]/g, ""); }
      function numberOf(th) {
        if (th.number) return th.number;
        var c = contacts().filter(function (x) { return x.name === th.name; })[0];
        return c ? c.number : null;
      }
      function find(id) { return threads.filter(function (x) { return x.id === id; })[0] || null; }
      function last(th) { return th.messages.length ? th.messages[th.messages.length - 1] : null; }
      function initial(name) { var c = String(name).trim().charAt(0); return !c || /[0-9+*#]/.test(c) ? "#" : c.toUpperCase(); }

      function draw() {
        el.innerHTML = "";
        if (open) drawThread(); else drawList();
      }

      function drawList() {
        el.appendChild(h("div", { "class": "egd-bar" }, [h("h2", { text: t("devices.app.messages"), tabindex: "-1", "data-focus": true })]));
        var list = h("div", { "class": "egd-list", role: "list" });
        if (!threads.length) list.appendChild(h("p", { "class": "egd-empty", text: t("devices.messages.none") }));
        threads.forEach(function (th) {
          var m = last(th);
          list.appendChild(h("div", { role: "listitem" }, [h("button", { "class": "egd-row" + (th.unread ? " egd-unread" : ""), type: "button",
            "data-target": "thread:" + th.id, onclick: function () { show({ thread: th.id }); ctx.render(); } }, [
            h("span", { "class": "egd-avatar", "aria-hidden": "true", text: initial(th.name) }),
            h("span", { "class": "egd-row-text" }, [
              h("strong", { text: th.name }),
              h("span", { text: m ? m.text : "" })
            ]),
            h("span", { "class": "egd-row-time" }, [m ? m.time || "" : "", th.unread ? h("span", { "class": "egd-sr", text: ", " + t("devices.messages.unread") }) : null])
          ])]));
        });
        el.appendChild(list);
      }

      function drawThread() {
        var th = find(open);
        el.appendChild(h("div", { "class": "egd-bar" }, [
          h("button", { "class": "egd-icon-btn", type: "button", "data-target": "app-back", "aria-label": t("devices.nav.back"),
            html: ctx.icon("arrow_back"), onclick: function () { back(); ctx.render(); } }),
          h("h2", { text: th.name, tabindex: "-1", "data-focus": true }),
          numberOf(th) && D.apps.phone ? h("button", { "class": "egd-icon-btn", type: "button", "data-target": "thread-call", "aria-label": t("devices.call.call_name", { name: th.name }),
            html: ctx.icon("phone"), onclick: function () { ctx.emit("thread.call", { thread: th.id }); ctx.open("phone", { call: { number: numberOf(th), name: th.name } }); } }) : null,
          h("button", { "class": "egd-icon-btn", type: "button", "data-target": "thread-delete", "aria-label": t("devices.messages.delete"),
            html: ctx.icon("delete"), onclick: askDelete })
        ]));
        var list = h("div", { "class": "egd-bubbles", role: "list" });
        th.messages.forEach(function (m, n) {
          var kids = [h("span", { "class": "egd-sr", text: (m.me ? t("devices.messages.you") : th.name) + ": " }), h("span", { text: m.text })];
          if (m.link) {
            kids.push(h("button", { "class": "egd-link", type: "button", "data-target": "msg-link", text: m.link.label || m.link.url,
              onclick: function () {
                ctx.emit("link.tap", { url: m.link.url, thread: th.id });
                ctx.open("browser", { url: m.link.url });
              } }));
          }
          if (m.time) kids.push(h("span", { "class": "egd-bubble-time", text: m.time }));
          var bubble = h("div", { "class": "egd-bubble" + (m.me ? " egd-me" : "") + (holding === n ? " egd-held" : ""), role: "listitem", "data-target": "copy:" + n }, kids);
          if (ctx.scenario.keyboard) holdToCopy(bubble, n, m.text);
          if (holding === n) bubble.appendChild(h("div", { "class": "egd-edit-menu" }, [h("button", { type: "button", "data-target": "copy-it", text: t("devices.kb.copy"),
            onclick: function (e) { e.stopPropagation(); holding = null; ctx.copy(m.text); draw(); ctx.render(); } })]));
          list.appendChild(bubble);
        });
        el.appendChild(list);
        var input;
        if (ctx.scenario.keyboard) {
          // The pretend keyboard's box, kept while the thread is open (so the cursor and the keyboard stay).
          if (!box || box.thread !== th.id) {
            box = ctx.textBox({ target: "reply", label: t("devices.messages.reply"), placeholder: t("devices.messages.reply"),
              value: drafts[th.id] || "", enter: "send", onEnter: function () { send(); }, onChange: function (v) { drafts[th.id] = v; } });
            box.thread = th.id;
          }
          input = box.el;
          input.classList.add("egd-reply-input");
        } else {
          input = h("input", { "class": "egd-reply-input", type: "text", "data-target": "reply", "aria-label": t("devices.messages.reply"),
            placeholder: t("devices.messages.reply"), autocomplete: "off" });
          input.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); send(); } });
        }
        function send() {
          var text = (box && ctx.scenario.keyboard ? box.text() : input.value).trim();
          if (!text) return;
          th.messages.push({ me: true, text: text, time: ctx.scenario.time });
          drafts[th.id] = "";
          if (box) box.set("");
          ctx.emit("message.send", { thread: th.id, text: text });
          draw();
          ctx.render();
          var again = el.querySelector(".egd-reply-input");
          if (again && !ctx.scenario.keyboard) again.focus();
        }
        el.appendChild(h("div", { "class": "egd-reply" }, [input,
          h("button", { "class": "egd-icon-btn egd-send", type: "button", "data-target": "send", "aria-label": t("devices.messages.send"),
            html: ctx.icon("send"), onclick: send })]));
        setTimeout(function () { list.scrollTop = list.scrollHeight; }, 0);
      }

      // Touch and hold a message: Copy.
      function holdToCopy(bubble, n) {
        var timer = null;
        bubble.addEventListener("pointerdown", function (e) {
          if (e.target.closest("button")) return;
          timer = setTimeout(function () { timer = null; holding = n; draw(); ctx.render(); ctx.emit("message.hold", { n: n }); }, 450);
        });
        function cancel() { if (timer) { clearTimeout(timer); timer = null; } }
        bubble.addEventListener("pointerup", cancel);
        bubble.addEventListener("pointerleave", cancel);
        bubble.addEventListener("contextmenu", function (e) { e.preventDefault(); });
      }

      function askDelete() {
        var id = open;
        ctx.dialog(t("devices.messages.delete_ask"), [
          { label: t("devices.phone.cancel"), target: "dialog:cancel" },
          { label: t("devices.messages.delete_yes"), target: "dialog:delete", run: function () {
            threads = threads.filter(function (x) { return x.id !== id; });
            open = null;
            ctx.say(t("devices.messages.deleted"));
            ctx.emit("message.delete", { thread: id });
            draw(); ctx.render();
          } }
        ]);
      }

      function show(a) {
        if (a && a.contact) {               // from the Phone app's contact page: their thread, or a new one
          var c = a.contact, th = threads.filter(function (x) { return (x.number && plainNumber(x.number) === plainNumber(c.number)) || x.name === c.name; })[0];
          if (!th) { th = { id: "n" + plainNumber(c.number), name: c.name, number: c.number, messages: [] }; threads.unshift(th); }
          a = { thread: th.id };
        }
        if (a && a.thread && find(a.thread)) {
          open = a.thread;
          find(open).unread = false;
          ctx.emit("message.open", { thread: open });
        } else open = null;
        draw();
      }
      function back() {
        if (holding !== null) { holding = null; draw(); return true; }
        if (!open) return false;
        open = null; box = null;
        draw();
        return true;
      }

      show(args);
      return {
        el: el, show: show, back: back, redraw: draw,
        state: function () {
          var th = open && find(open);
          return { thread: open, threads: threads.map(function (x) { return x.id; }), holding: holding,
                   sent: th ? th.messages.filter(function (m) { return m.me; }).map(function (m) { return m.text; }) : [],
                   draft: box ? box.text() : null };
        }
      };
    }
  });
})();
