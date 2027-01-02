/*
  Edugame Devices: Phone (calls, contacts, and codes like *555#).

  scenario.phone = {
    sims: [{ carrier: "Faya Mobile", number: "077 555 0100", codes: { "*555#": node, "*555*{n}#": node } }],
    imei: ["35 291207 412836 4", "35 291207 412836 2"],   // one for each SIM slot (*#06#)
    contacts: [{ id: "mum", name: "Mum", number: "077 555 0142" }],
    calls: [{ number: "077 555 0142", type: "in" | "out" | "missed", time: "08:10" }],   // Recents, newest first
    noAnswer: ["077 555 0199"],              // numbers that ring and don't answer (the rest answer)
    forwarding: null,                        // a number calls are forwarded to (*#21# checks, ##002# cancels)
    emergency: ["112"],                      // numbers the phone treats as emergency numbers (112 and 911 always)
    emergencyContacts: ["mum"]               // contact ids shown in Emergency information, on the locked phone too
  }
  With no sims, there's one SIM: { carrier: scenario.network }. With two, the phone asks which SIM to call or send a
  code with (targets sim:1, sim:2), as dual-SIM phones do.

  Codes: a number that starts with * or # and ends with # is a code. The phone itself answers the standard ones (the
  same on every GSM network): *#06# (the IMEI), *#21# (is call forwarding on?), **21*number# or *21*number# (forward
  calls), ##21# and ##002# (cancel forwarding), **04*old*new*new# (change the SIM's PIN: simPin, "1234" at first). The rest belong to the SIM's carrier: sims[n].codes, each a menu:
    node = { id, text, reply: { "1": node, "2": node }, any: node }
  text may use {1}, {2} ... for what was answered so far (a pattern's digits first: "*555*{n}#"), and {name2} for the
  name the carrier has for the number in answer 2 (sims[n].names: { "5550193": "Ama B." }), as confirm screens show. A node with neither
  reply nor any ends the session (OK). An unknown code: "Connection problem or invalid MMI code", as Android says.

  Open it with phone.open("phone", args): { view: "keypad" | "recents" | "contacts" }, { call: { number, name } },
  { incoming: { number, name } } (it rings: Answer or Decline), { emergency: true } (the locked phone's emergency
  dialer: only emergency numbers and emergency contacts).
  Events: dial.key {key}, call.start {number, name, sim, emergency}, call.answer {number}, call.end {number, talked},
  call.decline {number}, ussd.start {code, sim}, ussd.node {code, id, sim}, ussd.reply {code, text}, ussd.end {code,
  id}, mmi {code, kind: imei | forwarding-check | forwarding-on | forwarding-off | pin-change, ok}, contact.open {id}, contact.add
  {name, number}, sim.choose {sim}, emergency.info.
  Targets: tab:keypad, tab:recents, tab:contacts, dial:0 ... dial:9, dial:*, dial:#, dial-delete, dial-call,
  recent:<n>, recent-add:<n>, contact:<id>, contact-new, contact-call, contact-message, contact-name, contact-number,
  contact-save, call-answer, call-decline, call-mute, call-speaker, call-end, ussd-reply, ussd-send, ussd-cancel,
  ussd-ok, sim:1, sim:2, sim-cancel, emergency-info, emergency-contact:<id>.
*/
(function () {
  "use strict";
  var D = window.EdugameDevices;
  var EMERGENCY = ["112", "911"];          // in every GSM phone's software

  function digits(n) { return String(n || "").replace(/[^0-9*#+]/g, ""); }
  function isCode(n) { return /^[*#][0-9*#]*#$/.test(n) && n.length > 2; }

  D.registerApp({
    id: "phone", name: "devices.app.phone", icon: "phone", color: "#1e7a46",
    open: function (ctx, args) {
      var h = ctx.h, t = ctx.t;
      var data = ctx.scenario.phone = ctx.scenario.phone || {};       // shared: Messages and Settings read contacts
      data.contacts = data.contacts || [];
      data.calls = data.calls || [];
      data.emergencyContacts = data.emergencyContacts || [];
      var sims = data.sims && data.sims.length ? data.sims : [{ carrier: ctx.scenario.network || "Faya Mobile" }];
      var el = h("div", { "class": "egd-app egd-dialer" });
      var tab = "keypad", typed = "", contact = null, adding = null, call = null, ussd = null, choose = null;
      var emergency = false, info = false, nameBox = null, numberBox = null, replyBox = null, timer = null;

      function word(k, v) { return t("devices.call." + k, v); }
      function find(number) {
        var d = digits(number);
        return data.contacts.filter(function (c) { return digits(c.number) === d; })[0] || null;
      }
      function byId(id) { return data.contacts.filter(function (c) { return c.id === id; })[0] || null; }
      function nameOf(number) { var c = find(number); return c ? c.name : number; }
      function isEmergency(n) { return EMERGENCY.concat(data.emergency || []).indexOf(digits(n)) >= 0; }
      function simLabel(i) { return word("sim_n", { n: i + 1, carrier: sims[i].carrier }); }

      // ---------------------------------------------------------------- drawing

      function draw() {
        el.innerHTML = "";
        el.className = "egd-app egd-dialer" + (emergency ? " egd-emergency" : "");
        if (call) el.appendChild(callView());
        else if (emergency) el.appendChild(info ? infoView() : keypadView());
        else if (adding) el.appendChild(addView());
        else if (contact) el.appendChild(contactView());
        else {
          el.appendChild(tab === "keypad" ? keypadView() : tab === "recents" ? recentsView() : contactsView());
          el.appendChild(tabs());
        }
        if (choose) el.appendChild(chooseView());
        if (ussd) el.appendChild(ussdView());
      }

      function bar(title, back) {
        return h("div", { "class": "egd-bar" }, [
          back ? h("button", { "class": "egd-icon-btn", type: "button", "data-target": "app-back", "aria-label": t("devices.nav.back"),
            html: ctx.icon("arrow_back"), onclick: function () { goBack(); ctx.render(); } }) : null,
          h("h2", { text: title, tabindex: "-1", "data-focus": true })
        ]);
      }

      function tabs() {
        var row = h("div", { "class": "egd-dial-tabs", role: "tablist" });
        [["keypad", "dialpad"], ["recents", "clock"], ["contacts", "person"]].forEach(function (x) {
          row.appendChild(h("button", { type: "button", role: "tab", "aria-selected": tab === x[0] ? "true" : "false",
            "class": "egd-dial-tab" + (tab === x[0] ? " egd-on" : ""), "data-target": "tab:" + x[0],
            onclick: function () { tab = x[0]; draw(); ctx.render(); } },
            [h("span", { html: ctx.icon(x[1]) }), h("span", { text: word("tab_" + x[0]) })]));
        });
        return row;
      }

      function keypadView() {
        var v = h("div", { "class": "egd-dial" });
        if (emergency) {
          v.appendChild(h("div", { "class": "egd-dial-emergency" }, [
            h("h2", { text: word("emergency_call"), tabindex: "-1", "data-focus": true }),
            h("p", { text: word("emergency_only") })]));
        }
        var known = typed && !isCode(typed) ? find(typed) : null;
        v.appendChild(h("div", { "class": "egd-dial-number", role: "status", "aria-live": "polite", "aria-label": word("number") + ": " + (typed || word("none")) }, [
          h("span", { "class": "egd-dial-typed", "data-target": "dial-number", text: typed || " " }),
          known ? h("span", { "class": "egd-dial-known", text: known.name }) : null]));
        var pad = h("div", { "class": "egd-dial-pad" });
        var letters = { "2": "ABC", "3": "DEF", "4": "GHI", "5": "JKL", "6": "MNO", "7": "PQRS", "8": "TUV", "9": "WXYZ", "0": "+" };
        "123456789*0#".split("").forEach(function (k) {
          pad.appendChild(h("button", { type: "button", "class": "egd-dial-key", "data-target": "dial:" + k,
            "aria-label": k === "*" ? word("star") : k === "#" ? word("hash") : k,
            onclick: function () { key(k); } }, [h("span", { text: k }), h("small", { "aria-hidden": "true", text: letters[k] || "" })]));
        });
        v.appendChild(pad);
        var row = h("div", { "class": "egd-dial-actions" }, [
          emergency ? h("button", { type: "button", "class": "egd-dial-side", "data-target": "emergency-info", text: word("emergency_info"),
            onclick: function () { info = true; ctx.emit("emergency.info"); draw(); ctx.render(); } }) : h("span"),
          h("button", { type: "button", "class": "egd-call-btn", "data-target": "dial-call", "aria-label": word("call"), html: ctx.icon("phone"),
            onclick: function () { if (typed) dial(typed); } }),
          h("button", { type: "button", "class": "egd-icon-btn egd-dial-del", "data-target": "dial-delete", "aria-label": word("delete"),
            html: ctx.icon("backspace"), onclick: function () { typed = typed.slice(0, -1); ctx.emit("dial.key", { key: "delete" }); draw(); ctx.render(); } })
        ]);
        v.appendChild(row);
        v.addEventListener("keydown", function (e) {
          if (/^[0-9*#]$/.test(e.key)) { e.preventDefault(); key(e.key); }
          else if (e.key === "Backspace") { e.preventDefault(); typed = typed.slice(0, -1); draw(); ctx.render(); }
          else if (e.key === "Enter" && typed) { e.preventDefault(); dial(typed); }
        });
        return v;
      }

      function recentsView() {
        var v = h("div", { "class": "egd-dial-page" }, [bar(word("tab_recents"))]);
        var list = h("div", { "class": "egd-list", role: "list" });
        if (!data.calls.length) list.appendChild(h("p", { "class": "egd-empty", text: word("no_calls") }));
        data.calls.forEach(function (c, n) {
          var known = find(c.number);
          var icon = c.type === "missed" ? "call_missed" : c.type === "out" ? "call_out" : "call_in";
          list.appendChild(h("div", { role: "listitem", "class": "egd-recent" }, [
            h("button", { type: "button", "class": "egd-row" + (c.type === "missed" ? " egd-missed" : ""), "data-target": "recent:" + n,
              "aria-label": word("call_back", { name: known ? known.name : c.number }) + ", " + word("type_" + c.type) + ", " + (c.time || ""),
              onclick: function () { dial(c.number); } }, [
              h("span", { "class": "egd-row-icon", html: ctx.icon(icon) }),
              h("span", { "class": "egd-row-text" }, [h("strong", { text: known ? known.name : c.number }),
                h("span", { text: word("type_" + c.type) + (c.time ? " · " + c.time : "") + (c.sim !== undefined && sims.length > 1 ? " · SIM " + (c.sim + 1) : "") })]),
              h("span", { "class": "egd-row-go", html: ctx.icon("phone") })]),
            known ? null : h("button", { type: "button", "class": "egd-icon-btn", "data-target": "recent-add:" + n, "aria-label": word("add_contact"),
              html: ctx.icon("person_add"), onclick: function () { startAdd(c.number); } })
          ]));
        });
        v.appendChild(list);
        return v;
      }

      function contactsView() {
        var v = h("div", { "class": "egd-dial-page" }, [h("div", { "class": "egd-bar" }, [
          h("h2", { text: word("tab_contacts"), tabindex: "-1", "data-focus": true }),
          h("button", { "class": "egd-icon-btn", type: "button", "data-target": "contact-new", "aria-label": word("add_contact"),
            html: ctx.icon("person_add"), onclick: function () { startAdd(""); } })])]);
        var list = h("div", { "class": "egd-list", role: "list" });
        if (!data.contacts.length) list.appendChild(h("p", { "class": "egd-empty", text: word("no_contacts") }));
        data.contacts.slice().sort(function (a, b) { return a.name.localeCompare(b.name); }).forEach(function (c) {
          list.appendChild(h("div", { role: "listitem" }, [h("button", { type: "button", "class": "egd-row", "data-target": "contact:" + c.id,
            onclick: function () { contact = c.id; ctx.emit("contact.open", { id: c.id }); draw(); ctx.render(); } }, [
            h("span", { "class": "egd-avatar", "aria-hidden": "true", text: c.name.charAt(0).toUpperCase() }),
            h("span", { "class": "egd-row-text" }, [h("strong", { text: c.name }), h("span", { text: c.number })])])]));
        });
        v.appendChild(list);
        return v;
      }

      function contactView() {
        var c = byId(contact);
        return h("div", { "class": "egd-dial-page" }, [bar(c.name, true), h("div", { "class": "egd-contact" }, [
          h("span", { "class": "egd-avatar egd-big", "aria-hidden": "true", text: c.name.charAt(0).toUpperCase() }),
          h("p", { "class": "egd-contact-number", text: c.number }),
          h("div", { "class": "egd-contact-actions" }, [
            h("button", { type: "button", "data-target": "contact-call", onclick: function () { dial(c.number); } },
              [h("span", { html: ctx.icon("phone") }), h("span", { text: word("call") })]),
            h("button", { type: "button", "data-target": "contact-message",
              onclick: function () { ctx.open("messages", { contact: { name: c.name, number: c.number } }); } },
              [h("span", { html: ctx.icon("messages") }), h("span", { text: word("message") })])
          ])])]);
      }

      function addView() {
        if (!nameBox) {
          nameBox = ctx.textBox({ target: "contact-name", label: word("name"), placeholder: word("name"), value: "" });
          numberBox = ctx.textBox({ target: "contact-number", label: word("number"), placeholder: word("number"), value: adding.number, numeric: true });
        }
        return h("div", { "class": "egd-dial-page" }, [bar(word("add_contact"), true), h("div", { "class": "egd-add" }, [
          h("label", { text: word("name") }), nameBox.el,
          h("label", { text: word("number") }), numberBox.el,
          h("button", { type: "button", "class": "egd-button", "data-target": "contact-save", text: word("save"), onclick: save })])]);
      }

      function callView() {
        var c = call;
        var status = c.ringing ? word("incoming") : c.state === "calling" ? word(c.emergency ? "calling_emergency" : "calling") :
          c.state === "noanswer" ? word("no_answer") : word("connected");
        var v = h("div", { "class": "egd-call" + (c.emergency ? " egd-emergency" : "") }, [
          h("p", { "class": "egd-call-status", role: "status", "aria-live": "polite", text: status }),
          h("span", { "class": "egd-avatar egd-big", "aria-hidden": "true", html: c.emergency ? ctx.icon("emergency") : ctx.icon("person") }),
          h("h2", { "class": "egd-call-name", tabindex: "-1", "data-focus": true, text: c.emergency ? word("emergency_services") : c.name }),
          c.name !== c.number && !c.emergency ? h("p", { "class": "egd-call-number", text: c.number }) : null,
          sims.length > 1 && c.sim !== undefined ? h("p", { "class": "egd-call-sim", text: simLabel(c.sim) }) : null,
          c.emergency ? h("p", { "class": "egd-call-note", text: word("emergency_pretend") }) : null
        ]);
        if (c.ringing) {
          v.appendChild(h("div", { "class": "egd-call-ring" }, [
            h("button", { type: "button", "class": "egd-call-btn egd-decline", "data-target": "call-decline", "aria-label": word("decline"),
              html: ctx.icon("call_end"), onclick: decline }),
            h("button", { type: "button", "class": "egd-call-btn", "data-target": "call-answer", "aria-label": word("answer"),
              html: ctx.icon("phone"), onclick: answer })]));
          return v;
        }
        v.appendChild(h("div", { "class": "egd-call-tools" }, [
          h("button", { type: "button", "data-target": "call-mute", "aria-pressed": c.muted ? "true" : "false", "class": c.muted ? "egd-on" : "",
            onclick: function () { c.muted = !c.muted; draw(); ctx.render(); } }, [h("span", { html: ctx.icon("mic_off") }), h("span", { text: word("mute") })]),
          h("button", { type: "button", "data-target": "call-speaker", "aria-pressed": c.speaker ? "true" : "false", "class": c.speaker ? "egd-on" : "",
            onclick: function () { c.speaker = !c.speaker; draw(); ctx.render(); } }, [h("span", { html: ctx.icon("volume") }), h("span", { text: word("speaker") })])
        ]));
        v.appendChild(h("button", { type: "button", "class": "egd-call-btn egd-decline", "data-target": "call-end", "aria-label": word("end"),
          html: ctx.icon("call_end"), onclick: endCall }));
        return v;
      }

      function infoView() {
        var list = h("div", { "class": "egd-list", role: "list" });
        var ids = data.emergencyContacts.filter(byId);
        if (!ids.length) list.appendChild(h("p", { "class": "egd-empty", text: word("no_emergency_contacts") }));
        ids.forEach(function (id) {
          var c = byId(id);
          list.appendChild(h("div", { role: "listitem" }, [h("button", { type: "button", "class": "egd-row", "data-target": "emergency-contact:" + id,
            onclick: function () { startCall(c.number, c.name, 0, false); } }, [
            h("span", { "class": "egd-avatar", "aria-hidden": "true", text: c.name.charAt(0).toUpperCase() }),
            h("span", { "class": "egd-row-text" }, [h("strong", { text: c.name }), h("span", { text: c.number })]),
            h("span", { "class": "egd-row-go", html: ctx.icon("phone") })])]));
        });
        return h("div", { "class": "egd-dial-page" }, [bar(word("emergency_info"), true), h("p", { "class": "egd-info-about", text: word("emergency_info_about") }), list]);
      }

      function chooseView() {
        return h("div", { "class": "egd-dialog-wrap" }, [h("div", { "class": "egd-dialog", role: "dialog", "aria-label": word("choose_sim") }, [
          h("p", { text: word("choose_sim"), tabindex: "-1", "data-focus": true }),
          h("div", { "class": "egd-sim-list" }, sims.map(function (s, i) {
            return h("button", { type: "button", "class": "egd-row", "data-target": "sim:" + (i + 1), onclick: function () { var go = choose; choose = null; ctx.emit("sim.choose", { sim: i }); go(i); } },
              [h("span", { "class": "egd-row-icon", html: ctx.icon("sim") }), h("span", { "class": "egd-row-text" }, [h("strong", { text: "SIM " + (i + 1) }), h("span", { text: s.carrier })])]);
          })),
          h("div", { "class": "egd-dialog-buttons" }, [h("button", { type: "button", "data-target": "sim-cancel", text: t("devices.phone.cancel"),
            onclick: function () { choose = null; draw(); ctx.render(); } })])
        ])]);
      }

      function ussdView() {
        var u = ussd, more = u.node && (u.node.reply || u.node.any);
        if (more && !replyBox) replyBox = ctx.textBox({ target: "ussd-reply", label: word("reply"), placeholder: "", value: "", numeric: true,
          enter: "send", onEnter: function () { sendReply(); } });
        var text = u.text;
        var kids = [h("p", { "class": "egd-ussd-text", tabindex: "-1", "data-focus": true, "data-target": "ussd-text", text: text })];
        if (more) kids.push(replyBox.el);
        kids.push(h("div", { "class": "egd-dialog-buttons" }, more ? [
          h("button", { type: "button", "data-target": "ussd-cancel", text: t("devices.phone.cancel"), onclick: function () { endUssd(true); } }),
          h("button", { type: "button", "data-target": "ussd-send", text: word("send"), onclick: sendReply })
        ] : [h("button", { type: "button", "data-target": "ussd-ok", text: word("ok"), onclick: function () { endUssd(false); } })]));
        return h("div", { "class": "egd-dialog-wrap" }, [h("div", { "class": "egd-dialog egd-ussd", role: "dialog", "aria-label": word("code_reply") }, kids)]);
      }

      // ---------------------------------------------------------------- doing

      function key(k) {
        typed += k;
        ctx.emit("dial.key", { key: k });
        if (typed === "*#06#" && !emergency) { var c = typed; typed = ""; mmi(c, 0); return; }   // phones show it at once
        draw(); ctx.render();
      }

      // Call a number or send a code: on a dual-SIM phone, ask which SIM first.
      function dial(number) {
        var n = digits(number);
        if (emergency) {
          if (isEmergency(n)) startCall(n, n, 0, true);
          else { ctx.say(word("emergency_only")); typed = ""; draw(); ctx.render(); }
          return;
        }
        if (isEmergency(n)) { startCall(n, n, 0, true); return; }
        var go = function (sim) { if (isCode(n)) runCode(n, sim); else startCall(number, nameOf(number), sim, false); };
        if (isCode(n) && mmiKind(n)) { typed = ""; mmi(n, 0); return; }
        if (sims.length > 1) { choose = go; draw(); ctx.render(); return; }
        go(0);
      }

      function startCall(number, name, sim, isEmerg) {
        typed = "";
        call = { number: number, name: name, sim: sim, emergency: isEmerg, state: "calling", muted: false, speaker: false };
        ctx.emit("call.start", { number: number, name: name, sim: sim, emergency: isEmerg });
        draw(); ctx.render();
        clearTimeout(timer);
        var noAnswer = (data.noAnswer || []).map(digits).indexOf(digits(number)) >= 0;
        timer = setTimeout(function () {
          if (!call || call.state !== "calling") return;
          call.state = noAnswer ? "noanswer" : "talking";
          if (!noAnswer) ctx.emit("call.answer", { number: number, by: "them" });
          draw(); ctx.render();
        }, 900);
      }
      function endCall() {
        if (!call) return;
        var c = call;
        clearTimeout(timer);
        call = null;
        if (!c.emergency) data.calls.unshift({ number: c.number, type: c.incoming ? "in" : "out", time: ctx.scenario.time, sim: c.sim });
        ctx.emit("call.end", { number: c.number, talked: c.state === "talking", emergency: c.emergency });
        ctx.say(word("ended"));
        draw(); ctx.render();
      }
      function answer() {
        if (!call) return;
        call.ringing = false; call.state = "talking";
        ctx.emit("call.answer", { number: call.number, by: "you" });
        draw(); ctx.render();
      }
      function decline() {
        if (!call) return;
        var c = call;
        call = null;
        data.calls.unshift({ number: c.number, type: "missed", time: ctx.scenario.time });
        ctx.emit("call.decline", { number: c.number });
        draw(); ctx.render();
      }

      function startAdd(number) { adding = { number: number || "" }; nameBox = null; numberBox = null; draw(); ctx.render(); }
      function save() {
        var name = nameBox.text().trim(), number = numberBox.text().trim();
        if (!name || !number) { ctx.say(word("fill_both")); return; }
        var c = { id: "c" + (data.contacts.length + 1) + "-" + digits(number), name: name, number: number };
        data.contacts.push(c);
        adding = null; nameBox = null; numberBox = null;
        if (ctx.hideKeyboard) ctx.hideKeyboard();
        contact = c.id; tab = "contacts";
        ctx.emit("contact.add", { name: name, number: number, id: c.id });
        ctx.say(word("saved"));
        draw(); ctx.render();
      }

      // The phone's own codes (the same on every GSM network).
      function mmiKind(n) {
        if (n === "*#06#") return "imei";
        if (n === "*#21#") return "forwarding-check";
        if (/^\*\*?21\*[0-9+]+#$/.test(n)) return "forwarding-on";
        if (/^\*\*04\*[0-9]+\*[0-9]+\*[0-9]+#$/.test(n)) return "pin-change";
        if (n === "##21#" || n === "##002#" || n === "#21#") return "forwarding-off";
        return null;
      }
      function mmi(n, sim) {
        var kind = mmiKind(n), text, ok = true;
        if (kind === "imei") {
          var imei = data.imei || ["35 291207 412836 4"];
          text = word("imei_title") + "\n" + imei.slice(0, sims.length > 1 ? 2 : 1).map(function (x, i) { return (imei.length > 1 && sims.length > 1 ? "IMEI " + (i + 1) + ": " : "IMEI: ") + x; }).join("\n");
        } else if (kind === "forwarding-check") {
          text = word("forwarding_title") + "\n" + (data.forwarding ? word("forwarding_to", { number: data.forwarding }) : word("forwarding_off"));
        } else if (kind === "forwarding-on") {
          data.forwarding = n.replace(/^\*\*?21\*/, "").replace(/#$/, "");
          text = word("forwarding_title") + "\n" + word("forwarding_set");
        } else if (kind === "pin-change") {
          var p = n.slice(5, -1).split("*");
          ok = p[0] === (data.simPin || "1234") && p[1] === p[2] && p[1].length >= 4 && p[1].length <= 8;
          if (ok) data.simPin = p[1];
          text = word("pin_title") + "\n" + word(ok ? "pin_changed" : "pin_wrong");
        } else {
          data.forwarding = null;
          text = word("forwarding_title") + "\n" + word("forwarding_erased");
        }
        ussd = { code: n, sim: sim, node: null, text: text, answers: [] };
        ctx.emit("mmi", { code: n, kind: kind, forwarding: data.forwarding || null, ok: ok });
        draw(); ctx.render();
      }

      // The carrier's codes: a menu, one reply at a time.
      function runCode(n, sim) {
        typed = "";
        var codes = sims[sim].codes || {}, node = null, answers = [];
        Object.keys(codes).some(function (k) {
          if (k.indexOf("{n}") < 0) { if (k === n) { node = codes[k]; return true; } return false; }
          var re = new RegExp("^" + k.replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace("{n}", "([0-9]+)") + "$");
          var m = n.match(re);
          if (m) { node = codes[k]; answers.push(m[1]); return true; }
          return false;
        });
        ctx.emit("ussd.start", { code: n, sim: sim });
        if (!node) {
          ussd = { code: n, sim: sim, node: null, text: word("invalid_code"), answers: [] };
          ctx.emit("ussd.end", { code: n, id: null, invalid: true, sim: sim });
          draw(); ctx.render();
          return;
        }
        ussd = { code: n, sim: sim, answers: answers };
        showNode(node);
      }
      // {2}: the second answer; {name2}: the name the carrier has for the number in the second answer (sims[n].names).
      function fill(text, answers) {
        var names = sims[ussd.sim].names || {};
        return String(text || "").replace(/\{(name)?(\d+)\}/g, function (m, isName, i) {
          var a = answers[+i - 1];
          if (a === undefined) return m;
          return isName ? names[digits(a)] || word("no_name") : a;
        });
      }
      function showNode(node) {
        ussd.node = node;
        if (!(node.reply || node.any) && ctx.hideKeyboard) ctx.hideKeyboard();
        ussd.text = fill(node.text, ussd.answers);
        replyBox = null;
        ctx.emit("ussd.node", { code: ussd.code, id: node.id || null, sim: ussd.sim, answers: ussd.answers.slice() });
        draw(); ctx.render();
        if (node.reply || node.any) setTimeout(function () { if (replyBox && ussd && ussd.node === node) replyBox.focus(); }, 0);
      }
      function sendReply() {
        if (!ussd || !ussd.node || !replyBox) return;
        var text = replyBox.text().trim(), node = ussd.node;
        if (!text) return;
        var next = node.reply && node.reply[text] || node.any;
        ctx.emit("ussd.reply", { code: ussd.code, text: text, id: node.id || null });
        ussd.answers.push(text);
        if (!next) { ussd.node = null; ussd.text = word("invalid_reply"); replyBox = null; ctx.emit("ussd.end", { code: ussd.code, id: null, invalid: true }); draw(); ctx.render(); return; }
        showNode(next);
      }
      function endUssd(cancelled) {
        var u = ussd;
        ussd = null; replyBox = null;
        if (ctx.hideKeyboard) ctx.hideKeyboard();
        if (u && u.node && !cancelled) ctx.emit("ussd.end", { code: u.code, id: u.node.id || null });
        if (cancelled) ctx.emit("ussd.end", { code: u.code, id: null, cancelled: true });
        draw(); ctx.render();
      }

      function goBack() {
        if (ussd) { endUssd(true); return true; }
        if (choose) { choose = null; draw(); return true; }
        if (call) return true;                       // a call ends with End, not Back
        if (info) { info = false; draw(); return true; }
        if (adding) { adding = null; nameBox = null; numberBox = null; if (ctx.hideKeyboard) ctx.hideKeyboard(); draw(); return true; }
        if (contact) { contact = null; draw(); return true; }
        return false;
      }

      function show(a) {
        a = a || {};
        if (a.emergency) { emergency = true; info = false; typed = ""; }
        if (a.view) { tab = a.view; contact = null; adding = null; }
        if (a.call) { draw(); dial(a.call.number); return; }
        if (a.incoming) {
          call = { number: a.incoming.number, name: a.incoming.name || nameOf(a.incoming.number), ringing: true, incoming: true, state: "ringing" };
          ctx.emit("call.ring", { number: call.number });
        }
        draw();
      }

      show(args);
      return {
        el: el, show: show, back: goBack, redraw: draw,
        state: function () {
          return {
            tab: tab, typed: typed, contact: contact, adding: !!adding, emergency: emergency, info: info,
            call: call ? { number: call.number, name: call.name, state: call.ringing ? "ringing" : call.state, emergency: call.emergency, muted: call.muted, speaker: call.speaker } : null,
            ussd: ussd ? { code: ussd.code, id: ussd.node ? ussd.node.id || null : null, text: ussd.text, waiting: !!(ussd.node && (ussd.node.reply || ussd.node.any)) } : null,
            choosing: !!choose, sims: sims.length, forwarding: data.forwarding || null,
            contacts: data.contacts.map(function (c) { return { id: c.id, name: c.name, number: c.number }; }),
            calls: data.calls.slice(), emergencyContacts: data.emergencyContacts.slice()
          };
        }
      };
    }
  });
})();
