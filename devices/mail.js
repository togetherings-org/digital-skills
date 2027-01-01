/*
  Edugame Devices: Faya Mail, webmail for the browsers on the phone and on the computer (load it after devices/site.js and downloads.js).
  Nothing is ever really sent. A page of scenario.browser.made with app: "mail" shows it: "https://mail.faya/".

  scenario.mail = {
    me: { name, address }, contacts: [{ name, address }], limit: 25 (MB, for attachments),
    files: [{ name, size, icon }] (this device's files, to attach),
    messages: [{ id, folder: "inbox" | "sent" | "drafts" | "spam" | "trash", from: { name, address }, to: [addresses],
                 cc: [addresses], subject, text, time, unread, files: [{ name, size, icon, type }],
                 link: { text, url } }]
  }
  Folders, reading, Reply, Reply all, Forward, Delete, Report spam, Not spam, and writing: To, Cc, and Bcc (names fill in from
  contacts), a subject (it asks when there's none), and files. Leaving an email half-written keeps it in Drafts.

  Events: mail.open {id, folder}, mail.folder {folder}, mail.write {kind: "new" | "reply" | "replyall" | "forward" | "draft", of},
  mail.attach {name}, mail.toobig {name}, mail.refused {why: "to" | "address" | "subject"}, mail.send {kind, of, to, cc, bcc,
  subject, text, files}, mail.draft {id}, mail.delete {id}, mail.spam {id}, mail.notspam {id}, mail.link {id, url},
  mail.save {id, name} (an attachment, saved on the device).
  state() is { view: "list" | "message" | "write", folder, open, ids: [the folder's], write: { kind, of, to, cc, bcc, more, subject, text,
  files, picking, asking } }.
  Targets: mail-write, mail-folder:<folder>, mail-item:<id>, mail-back, mail-reply, mail-replyall, mail-forward, mail-delete,
  mail-spam, mail-notspam, mail-link, mail-save:<n>; in an email being written: mail-to, mail-cc, mail-bcc, mail-more (shows Cc and
  Bcc), mail-pick:<address>, mail-subject, mail-text, mail-attach, mail-file:<n>, mail-unfile:<n>, mail-send, mail-anyway, mail-fix.
*/
(function () {
  "use strict";
  var D = window.EdugameDevices, FOLDERS = ["inbox", "sent", "drafts", "spam", "trash"];
  function addresses(text) { return String(text || "").split(/[,;\s]+/).filter(Boolean); }
  function low(s) { return String(s || "").toLowerCase(); }

  D.siteApps.mail = function (api, el) {
    var ctx = api.ctx, h = api.h, t = api.t, box = ctx.scenario.mail = ctx.scenario.mail || {}, m = api.mem("mail");
    box.messages = box.messages || []; box.contacts = box.contacts || []; box.me = box.me || { name: "", address: "" };
    m.view = m.view || "list"; m.folder = m.folder || "inbox"; m.n = m.n || 0;
    el.innerHTML = "";
    var root = h("div", { "class": "egd-mail" });
    el.appendChild(root);

    function find(id) { return box.messages.filter(function (x) { return x.id === id; })[0] || null; }
    function inFolder(f) { return box.messages.filter(function (x) { return (x.folder || "inbox") === f; }); }
    function nameOf(a) {
      if (low(a) === low(box.me.address)) return t("devices.mail.me");
      var c = box.contacts.filter(function (x) { return low(x.address) === low(a); })[0];
      return c ? c.name : a;
    }
    function button(target, words, icon, run, kind) {
      return h("button", { type: "button", "class": "egd-mail-btn" + (kind ? " egd-mail-" + kind : ""), "data-target": target, onclick: run }, [icon ? h("span", { html: ctx.icon(icon), "aria-hidden": "true" }) : null, h("span", { text: words })]);
    }
    function redraw(move) {
      var inside = root.contains(document.activeElement);
      draw();
      ctx.render();
      var f = move && inside && root.querySelector("[data-start]");
      if (f) f.focus();
      if (move) { var sc = root.closest(".egd-page, .egd-web"); if (sc) sc.scrollTop = 0; }
    }

    // ------------------------------------------------------------ lists and messages

    function folders() {
      var nav = h("div", { "class": "egd-mail-folders", role: "group", "aria-label": t("devices.mail.folders") });
      FOLDERS.forEach(function (f) {
        var n = f === "inbox" ? inFolder(f).filter(function (x) { return x.unread; }).length : f === "drafts" ? inFolder(f).length : 0;
        nav.appendChild(h("button", { type: "button", "data-target": "mail-folder:" + f, "aria-current": m.folder === f ? "true" : null, text: t("devices.mail." + f) + (n ? " (" + n + ")" : ""),
          onclick: function () { leave(); m.view = "list"; m.folder = f; redraw(true); api.emit("mail.folder", { folder: f }); } }));
      });
      return nav;
    }
    function drawList() {
      root.appendChild(h("h1", { text: "Faya Mail", tabindex: "-1", "data-start": "" }));
      root.appendChild(h("p", { "class": "egd-mail-me", text: box.me.address }));
      root.appendChild(button("mail-write", t("devices.mail.write"), "pencil", function () { begin("new"); }, "main"));
      root.appendChild(folders());
      if (m.folder === "spam") root.appendChild(h("p", { "class": "egd-mail-note", text: t("devices.mail.spam_about") }));
      var list = h("div", { "class": "egd-mail-list", role: "list" }), all = inFolder(m.folder);
      all.forEach(function (x) {
        var who = m.folder === "sent" || m.folder === "drafts" ? t("devices.mail.to_who", { who: (x.to || []).map(nameOf).join(", ") }) : x.from.name;
        list.appendChild(h("div", { role: "listitem" }, [h("button", { type: "button", "class": x.unread ? "egd-mail-unread" : null, "data-target": "mail-item:" + x.id, onclick: function () { open(x); } }, [
          h("span", { "class": "egd-mail-row" }, [x.unread ? h("span", { "class": "egd-mail-dot", role: "img", "aria-label": t("devices.mail.unread") }) : null, h("strong", { text: who }), h("span", { "class": "egd-mail-time", text: x.time || "" })]),
          h("span", { "class": "egd-mail-subject", text: x.subject || t("devices.mail.no_subject") }),
          (x.files || []).length ? h("span", { "class": "egd-mail-has" }, [h("span", { html: ctx.icon("attach") }), h("span", { text: x.files[0].name })]) : null])]));
      });
      if (!all.length) list = h("p", { text: t("devices.mail.empty") });
      root.appendChild(list);
    }
    function open(x) {
      if (x.folder === "drafts") {
        box.messages.splice(box.messages.indexOf(x), 1);
        m.write = x.write; m.view = "write"; redraw(true); api.emit("mail.write", { kind: "draft", of: x.id });
        return;
      }
      x.unread = false; m.view = "message"; m.open = x.id;
      redraw(true); api.emit("mail.open", { id: x.id, folder: x.folder || "inbox" });
    }
    function toFolder(x, f, type) { x.was = x.folder || "inbox"; x.folder = f; m.view = "list"; m.open = null; redraw(true); api.emit(type, { id: x.id }); }
    function line(word, list) { return h("p", { "class": "egd-mail-line" }, [h("span", { text: word + " " }), h("span", { text: list.map(function (a) { var n = nameOf(a); return n === a ? a : n + " <" + a + ">"; }).join(", ") })]); }
    function fileRow(f, target, label, icon, run) {
      return h("div", { "class": "egd-mail-file" }, [h("span", { html: ctx.icon(f.icon || "file"), "aria-hidden": "true" }), h("span", { "class": "egd-mail-fname", text: f.name + " (" + D.size(f.size, t) + ")" }),
        h("button", { type: "button", "class": "egd-mail-small", "data-target": target, "aria-label": label + ": " + f.name, onclick: run }, [icon ? h("span", { html: ctx.icon(icon) }) : h("span", { text: label })])]);
    }
    function drawMessage() {
      var x = find(m.open), f = x.folder || "inbox", many = (x.to || []).concat(x.cc || []).filter(function (a) { return low(a) !== low(box.me.address); }).length > 0;
      root.appendChild(button("mail-back", t("devices.mail." + f), "arrow_back", function () { m.view = "list"; redraw(true); }, "quiet"));
      root.appendChild(h("h1", { text: x.subject || t("devices.mail.no_subject"), tabindex: "-1", "data-start": "" }));
      if (f === "spam") root.appendChild(h("p", { "class": "egd-mail-warn" }, [h("span", { html: ctx.icon("warning") }), h("span", { text: t("devices.mail.in_spam") })]));
      root.appendChild(h("p", { "class": "egd-mail-line" }, [h("span", { text: t("devices.mail.from") + " " }), h("strong", { text: x.from.name }), h("span", { "class": "egd-mail-address", text: " <" + x.from.address + ">" })]));
      root.appendChild(line(t("devices.mail.to"), x.to || [box.me.address]));
      if ((x.cc || []).length) root.appendChild(line(t("devices.mail.cc"), x.cc));
      var body = h("div", { "class": "egd-mail-body" });
      String(x.text || "").split("\n").forEach(function (p) { body.appendChild(h("p", { text: p })); });
      if (x.link) body.appendChild(h("button", { type: "button", "class": "egd-mail-link", "data-target": "mail-link", text: x.link.text, onclick: function () { api.emit("mail.link", { id: x.id, url: x.link.url }); } }));
      if (x.quote) body.appendChild(quoted(x.quote));
      root.appendChild(body);
      (x.files || []).forEach(function (fl, n) {
        root.appendChild(fileRow(fl, "mail-save:" + n, t("devices.mail.save"), "download", function () {
          D.saveDownload(api, { name: fl.name, size: fl.size, type: fl.type || "doc" });
          ctx.say(t("devices.mail.saved", { name: fl.name })); m.note = t("devices.mail.saved", { name: fl.name }); redraw(); api.emit("mail.save", { id: x.id, name: fl.name }); }));
      });
      if (m.note) { root.appendChild(h("p", { "class": "egd-mail-note", role: "status", text: m.note })); m.note = null; }
      var row = h("div", { "class": "egd-mail-actions" });
      if (f !== "sent") row.appendChild(button("mail-reply", t("devices.mail.reply"), "w_undo", function () { begin("reply", x); }));
      if (f !== "sent" && many) row.appendChild(button("mail-replyall", t("devices.mail.replyall"), "group", function () { begin("replyall", x); }));
      row.appendChild(button("mail-forward", t("devices.mail.forward"), "forward", function () { begin("forward", x); }));
      if (f === "inbox") row.appendChild(button("mail-spam", t("devices.mail.report"), "warning", function () { toFolder(x, "spam", "mail.spam"); }));
      if (f === "spam") row.appendChild(button("mail-notspam", t("devices.mail.notspam"), "check", function () { toFolder(x, "inbox", "mail.notspam"); }));
      if (f !== "trash") row.appendChild(button("mail-delete", t("devices.mail.delete"), "delete", function () { toFolder(x, "trash", "mail.delete"); }));
      root.appendChild(row);
    }
    function quoted(q) { return h("blockquote", { "class": "egd-mail-quote" }, [h("p", { text: t("devices.mail.wrote", { who: q.name }) }), h("p", { text: q.text })]); }

    // ------------------------------------------------------------ writing

    function begin(kind, x) {
      var w = { kind: kind, of: x ? x.id : null, to: "", cc: "", bcc: "", more: false, subject: "", text: "", files: [], picking: false, asking: false, error: null };
      if (x) {
        var base = x.subject || "", re = t(kind === "forward" ? "devices.mail.fwd" : "devices.mail.re");
        w.subject = base.indexOf(re) === 0 ? base : re + " " + base;
        w.quote = { name: x.from.name, text: x.text };
        function others(list) { return (list || []).filter(function (a) { return low(a) !== low(box.me.address) && low(a) !== low(x.from.address); }); }
        if (kind !== "forward") w.to = x.from.address;
        if (kind === "replyall") { w.to = [x.from.address].concat(others(x.to)).join(", "); w.cc = others(x.cc).join(", "); w.more = !!w.cc; }
        if (kind === "forward") w.files = (x.files || []).slice();
      }
      m.write = w; m.view = "write";
      redraw(true);
      api.emit("mail.write", { kind: kind, of: w.of });
    }
    // Leaving an email that has something in it keeps it in Drafts.
    function leave() {
      var w = m.write;
      if (m.view !== "write" || !w) return false;
      m.write = null;
      if (w.kind === "new" && !(w.to || w.cc || w.bcc || w.subject || w.text || w.files.length)) return false;
      var id = "draft-" + (++m.n);
      w.picking = w.asking = false; w.error = null;
      box.messages.unshift({ id: id, folder: "drafts", from: box.me, to: addresses(w.to), subject: w.subject, text: w.text, write: w, time: "" });
      api.emit("mail.draft", { id: id });
      return true;
    }
    function drawWrite() {
      var w = m.write;
      root.appendChild(button("mail-back", t("devices.mail.close"), "arrow_back", function () { var kept = leave(); m.view = "list"; if (kept) { m.folder = "drafts"; ctx.say(t("devices.mail.draft_kept")); } redraw(true); }, "quiet"));
      root.appendChild(h("h1", { text: t(w.kind === "new" ? "devices.mail.new" : "devices.mail." + w.kind), tabindex: "-1", "data-start": "" }));
      function text(key, word, tall) {
        var bad = w.error && w.error.at === key;
        var i = h(tall ? "textarea" : "input", { type: tall ? null : "text", rows: tall ? "5" : null, name: "mail-" + key, "data-target": "mail-" + key, autocomplete: "off", autocapitalize: tall || key === "subject" ? null : "none", spellcheck: "false", "aria-invalid": bad ? "true" : null });
        i.value = w[key];
        // What was wrong goes as soon as it's being put right.
        function mending() {
          if (!w.error || w.error.at !== key) return;
          w.error = null; i.removeAttribute("aria-invalid");
          var e = i.closest(".egd-mail-field").querySelector(".egd-made-error");
          if (e) e.parentNode.removeChild(e);
        }
        var names = tall || key === "subject" ? null : h("div", { "class": "egd-mail-names" });
        function suggest() {
          names.innerHTML = "";
          var bits = i.value.split(/[,;]\s*/), last = low(bits[bits.length - 1]).trim();
          if (!last || last.indexOf("@") >= 0) return;
          box.contacts.filter(function (c) { return low(c.name).indexOf(last) >= 0 || low(c.address).indexOf(last) === 0; }).slice(0, 3).forEach(function (c) {
            names.appendChild(h("button", { type: "button", "data-target": "mail-pick:" + c.address, onclick: function () {
              bits[bits.length - 1] = c.address; i.value = w[key] = bits.join(", "); names.innerHTML = ""; i.focus(); api.emit("form.change", { name: key }); } }, [h("strong", { text: c.name }), h("span", { text: " " + c.address })]));
          });
        }
        i.addEventListener("input", function () { w[key] = i.value; mending(); if (names) suggest(); api.emit("form.change", { name: key }); });
        root.appendChild(h("div", { "class": "egd-mail-field" }, [h("label", {}, [h("span", { text: word }), i]), names,
          bad ? h("span", { "class": "egd-made-error", role: "alert" }, [h("span", { html: ctx.icon("warning") }), h("span", { text: w.error.say })]) : null]));
      }
      text("to", t("devices.mail.to"));
      if (w.more) { text("cc", t("devices.mail.cc_about")); text("bcc", t("devices.mail.bcc_about")); }
      else root.appendChild(button("mail-more", t("devices.mail.more"), "plus", function () { w.more = true; redraw(); api.emit("mail.more"); }, "quiet"));
      text("subject", t("devices.mail.subject"));
      text("text", t("devices.mail.text"), true);
      if (w.quote) root.appendChild(quoted(w.quote));
      w.files.forEach(function (f, n) { root.appendChild(fileRow(f, "mail-unfile:" + n, t("devices.mail.remove"), "close", function () { w.files.splice(n, 1); redraw(); api.emit("mail.unattach", { name: f.name }); })); });
      root.appendChild(button("mail-attach", t("devices.mail.attach"), "attach", function () { w.picking = !w.picking; w.toobig = null; redraw(); }));
      if (w.toobig) root.appendChild(h("p", { "class": "egd-made-error", role: "alert" }, [h("span", { html: ctx.icon("warning") }), h("span", { text: t("devices.mail.toobig", { name: w.toobig, max: D.size(box.limit || 25, t) }) })]));
      if (w.picking) {
        var files = h("div", { "class": "egd-made-files", role: "group", "aria-label": t("devices.mail.attach") });
        (box.files || []).forEach(function (f, n) {
          files.appendChild(h("button", { type: "button", "data-target": "mail-file:" + n, onclick: function () {
            w.picking = false;
            if (f.size > (box.limit || 25)) { w.toobig = f.name; redraw(); api.emit("mail.toobig", { name: f.name }); return; }
            w.files.push(f); redraw(); api.emit("mail.attach", { name: f.name });
          } }, [h("span", { html: ctx.icon(f.icon || "file") }), h("span", { text: f.name }), h("span", { text: D.size(f.size, t) })]));
        });
        root.appendChild(files);
      }
      if (w.asking) root.appendChild(h("div", { "class": "egd-mail-ask", role: "alert" }, [h("p", { text: t("devices.mail.ask_subject") }),
        button("mail-fix", t("devices.mail.add_subject"), null, function () { w.asking = false; redraw(); var i = root.querySelector('[data-target="mail-subject"]'); if (i) i.focus(); }),
        button("mail-anyway", t("devices.mail.anyway"), null, function () { send(true); })]));
      else root.appendChild(button("mail-send", t("devices.mail.send"), "send", function () { send(false); }, "main"));
    }
    function send(anyway) {
      var w = m.write, out = { to: addresses(w.to), cc: addresses(w.cc), bcc: addresses(w.bcc) }, bad = null;
      ["to", "cc", "bcc"].forEach(function (k) { out[k].forEach(function (a) { if (!bad && !/^[^@\s]+@[^@\s.]+(\.[^@\s.]+)+$/.test(a)) bad = { at: k, say: t("devices.mail.bad_address", { address: a }) }; }); });
      var nobody = !out.to.length && !out.cc.length && !out.bcc.length;
      w.error = nobody ? { at: "to", say: t("devices.mail.need_to") } : bad;
      if (w.error) { if (w.error.at !== "to") w.more = true; redraw(); api.emit("mail.refused", { why: nobody ? "to" : "address" }); return; }
      if (!w.subject.trim() && !anyway) { w.asking = true; redraw(); api.emit("mail.refused", { why: "subject" }); return; }
      var id = "sent-" + (++m.n);
      box.messages.unshift({ id: id, folder: "sent", from: box.me, to: out.to, cc: out.cc, subject: w.subject.trim(), text: w.text, quote: w.quote, files: w.files, time: t("devices.mail.now") });
      m.write = null; m.view = "list"; m.folder = "sent";
      redraw(true);
      ctx.say(t("devices.mail.is_sent"));
      api.emit("mail.send", { kind: w.kind, of: w.of, to: out.to, cc: out.cc, bcc: out.bcc, subject: w.subject.trim(), text: w.text, files: w.files.map(function (f) { return f.name; }) });
    }

    function draw() {
      root.innerHTML = "";
      if (m.view === "message" && !find(m.open)) m.view = "list";
      if (m.view === "write" && !m.write) m.view = "list";
      if (m.view === "message") drawMessage(); else if (m.view === "write") drawWrite(); else drawList();
    }
    draw();
    return {
      back: function () { if (m.view === "list") return false; if (m.view === "write" && leave()) m.folder = "drafts"; m.view = "list"; redraw(); return true; },
      state: function () {
        var w = m.write;
        return { view: m.view, folder: m.folder, open: m.open || null, ids: inFolder(m.folder).map(function (x) { return x.id; }),
          write: m.view === "write" && w ? { kind: w.kind, of: w.of, to: w.to, cc: w.cc, bcc: w.bcc, more: w.more, subject: w.subject, text: w.text, files: w.files.map(function (f) { return f.name; }), picking: w.picking, asking: w.asking } : null };
      }
    };
  };
})();
