/*
  Edugame Devices: printing on the pretend computer, and PDFs. Ctrl+P (or an app's Print button) opens the print
  window for the front window, when its app can print (inst.printable() gives { name, pages: ["words of page 1", ...] }).
    scenario.printers = [{ id: "office", name: "Faya Print 200", place: "beside the door", problem: null | "paper" | "off" }]
    scenario.jobs = [{ name, printer, copies }]                 // already waiting
  "Save as PDF" is always the last printer: it saves the document in Documents as a PDF, which the PDF reader opens.
  A printer with a problem keeps its jobs waiting, on the taskbar's printer button, until it's fixed or they're
  cancelled. Files of type "pdf" ({ type: "pdf", pages: [...] }) open in the PDF reader.
  Targets: print-printer:<id> ("pdf" saves), print-copies, print-more, print-fewer, print-pages:all, print-pages:some,
  print-range, print-colour:<colour|bw>, print-sides, dialog:cancel, dialog:print, queue-button, job-cancel:<n>,
  printer-fix:<id>, pdf-print.
  Events: print.open {name}, print.set {key, value}, print.job {name, printer, copies, pages, colour, sides, sheets,
  waiting}, print.pdf {path}, print.cancel, queue.open, job.cancel {id}, printer.fix {printer}, print.done {count}.
  state().print is { open, printer, copies, range, colour, sides, sheets, queue, jobs }.
*/
(function () {
  "use strict";
  var D = window.EdugameDevices;
  var h = D.h;

  /** "1-2, 4" as page numbers, or null when it makes no sense for that many pages. */
  function pagesIn(text, total) {
    var out = [], ok = true;
    String(text).split(",").forEach(function (bit) {
      var m = bit.trim().match(/^(\d+)(?:\s*[-–]\s*(\d+))?$/);
      if (!m) { ok = false; return; }
      var a = +m[1], b = m[2] ? +m[2] : a;
      if (a < 1 || b > total || a > b) { ok = false; return; }
      for (var i = a; i <= b; i++) if (out.indexOf(i) < 0) out.push(i);
    });
    return ok && out.length ? out : null;
  }

  D.pcPrint = function (pc) {
    var t = pc.t, printers = [], jobs = [], nextId = 1, open = null, panel = false;

    function printer(id) { return printers.filter(function (p) { return p.id === id; })[0] || null; }
    function chosen() { return open.all ? open.doc.pages.map(function (p, i) { return i + 1; }) : pagesIn(open.range, open.doc.pages.length); }
    function sheets() { var n = (chosen() || []).length; return (open.sides ? Math.ceil(n / 2) : n) * open.copies; }

    function show(doc) {
      if (!doc) return;
      open = { doc: doc, printer: printers.length ? printers[0].id : "pdf", copies: 1, all: true, range: "", colour: "colour", sides: false };
      var body = h("div", { "class": "egd-print" });
      draw(body);
      dialog(body);
      pc.emit("print.open", { name: doc.name });
    }
    function dialog(body) {
      pc.dialog({ name: "print", icon: "printer", wide: true, text: t("devices.print.title", { name: open.doc.name }), body: body, buttons: [
        { label: t("devices.pc.cancel"), target: "dialog:cancel", run: function () { open = null; pc.emit("print.cancel"); } },
        { label: t("devices.print.print"), target: "dialog:print", main: true, run: function () { go(body); } }] });
      label(body);
    }
    function set(body, key, value) { open[key] = value; draw(body); label(body); pc.emit("print.set", { key: key, value: value }); }
    // The main button says what it does: Print, or Save.
    function label(body) {
      var d = body.closest && body.closest(".egd-pc-dialog"), b = d && d.querySelector(".egd-main");
      if (b) b.textContent = t(open.printer === "pdf" ? "devices.notes.save" : "devices.print.print");
    }

    // What will come out: the first page, as it will look, and how much paper it takes.
    function preview() {
      var pages = chosen(), first = pages ? open.doc.pages[pages[0] - 1] : "";
      return h("div", { "class": "egd-print-preview" }, [
        h("div", { "class": "egd-paper" + (open.colour === "bw" ? " egd-bw" : "") }, [pages && pages[0] === 1 ? h("strong", { text: open.doc.name }) : null, h("p", { text: first })]),
        h("p", { "data-target": "print-sheets", text: !pages ? "" : open.printer === "pdf" ? t("devices.print.pages", { n: pages.length }) : t("devices.print.sheets", { n: sheets() }) })]);
    }
    function draw(body) {
      var had = body.contains(document.activeElement) ? document.activeElement.getAttribute("data-target") : null;
      body.innerHTML = "";
      var pages = chosen(), pdf = open.printer === "pdf";
      body.appendChild(preview());
      function radio(target, on, words, fn, note) {
        return h("button", { type: "button", role: "radio", "aria-checked": on ? "true" : "false", "class": "egd-print-radio" + (on ? " egd-on" : ""), "data-target": target, onclick: fn },
          [h("span", { text: words }), note ? h("small", { text: note }) : null]);
      }
      var side = h("div", { "class": "egd-print-side" });
      side.appendChild(h("h4", { text: t("devices.print.printer") }));
      side.appendChild(h("div", { role: "radiogroup", "aria-label": t("devices.print.printer") }, printers.map(function (p) {
        return radio("print-printer:" + p.id, open.printer === p.id, p.name, function () { set(body, "printer", p.id); }, p.place);
      }).concat([radio("print-printer:pdf", pdf, t("devices.print.pdf"), function () { set(body, "printer", "pdf"); })])));
      side.appendChild(h("h4", { text: t("devices.print.which") }));
      var some = h("input", { type: "text", "class": "egd-pc-input", "data-target": "print-range", placeholder: "1-2", "aria-label": t("devices.print.which"), value: open.range, autocomplete: "off" });
      some.addEventListener("focus", function () { open.all = false; });
      some.addEventListener("input", function () { open.all = false; open.range = some.value; body.replaceChild(preview(), body.firstChild); });
      some.addEventListener("change", function () { set(body, "range", some.value); });
      side.appendChild(h("div", { "class": "egd-print-row", role: "radiogroup", "aria-label": t("devices.print.which") }, [
        radio("print-pages:all", open.all, t("devices.print.all"), function () { set(body, "all", true); }),
        radio("print-pages:some", !open.all, t("devices.print.some"), function () { set(body, "all", false); }), some]));
      if (!open.all && open.range && !pages) side.appendChild(h("p", { "class": "egd-pc-error", text: t("devices.print.bad_range", { n: open.doc.pages.length }) }));
      if (!pdf) {
        side.appendChild(h("h4", { text: t("devices.print.copies") }));
        side.appendChild(h("div", { "class": "egd-print-row" }, [
          h("button", { type: "button", "class": "egd-tool egd-tool-text", "data-target": "print-fewer", "aria-label": t("devices.print.fewer"), disabled: open.copies <= 1, text: "−", onclick: function () { set(body, "copies", open.copies - 1); } }),
          h("strong", { "data-target": "print-copies", text: String(open.copies) }),
          h("button", { type: "button", "class": "egd-tool egd-tool-text", "data-target": "print-more", "aria-label": t("devices.print.more"), text: "+", onclick: function () { set(body, "copies", Math.min(99, open.copies + 1)); } })]));
        side.appendChild(h("h4", { text: t("devices.print.colour") }));
        side.appendChild(h("div", { "class": "egd-print-row", role: "radiogroup", "aria-label": t("devices.print.colour") }, ["colour", "bw"].map(function (c) {
          return radio("print-colour:" + c, open.colour === c, t("devices.print.colour_" + c), function () { set(body, "colour", c); });
        })));
        side.appendChild(h("button", { type: "button", "class": "egd-pc-toggle", role: "switch", "aria-checked": open.sides ? "true" : "false", "data-target": "print-sides", onclick: function () { set(body, "sides", !open.sides); } },
          [h("span", { text: t("devices.print.sides") }), h("span", { "class": "egd-switch" + (open.sides ? " egd-on" : ""), "aria-hidden": "true" })]));
      }
      body.appendChild(side);
      if (had) { var same = body.querySelector('[data-target="' + had + '"]'); if (same) same.focus(); }
    }

    function go(body) {
      var pages = chosen();
      if (!pages) { draw(body); dialog(body); return; }           // the pages make no sense: it says so, and stays
      var x = open;
      open = null;
      if (x.printer === "pdf") {
        var path = pc.fs().add("Documents", x.doc.name.replace(/\.pdf$/, "") + ".pdf", { type: "pdf", pages: pages.map(function (n) { return x.doc.pages[n - 1]; }) });
        pc.toast({ name: "pdf", icon: "pdf", text: t("devices.print.pdf_saved", { name: pc.fs().base(path) }) });
        pc.emit("print.pdf", { path: path });
        return;
      }
      var p = printer(x.printer), n = (x.sides ? Math.ceil(pages.length / 2) : pages.length) * x.copies;
      var job = { id: nextId++, name: x.doc.name, printer: p.id, copies: x.copies };
      if (p.problem) { jobs.push(job); pc.toast({ name: "waiting", icon: "warning", text: t("devices.print.waiting", { name: p.name }) }); }
      else pc.toast({ name: "printed", icon: "printer", text: t("devices.print.printed", { n: n }) });
      pc.bar();
      pc.emit("print.job", { name: x.doc.name, printer: p.id, copies: x.copies, pages: pages, colour: x.colour, sides: x.sides, sheets: n, waiting: !!p.problem });
    }

    // The taskbar's printer button: what's waiting, why, and Cancel.
    function bar(into, closeOthers) {
      if (!jobs.length && !panel) return;
      into.appendChild(h("button", { type: "button", "class": "egd-pc-net egd-pc-queue" + (panel ? " egd-on" : ""), "data-target": "queue-button", "aria-expanded": panel ? "true" : "false",
        "aria-label": t("devices.print.queue", { n: jobs.length }), title: t("devices.print.queue", { n: jobs.length }), onclick: function (e) {
          e.stopPropagation(); var was = panel; closeOthers(); panel = !was; pc.bar(); if (panel) pc.emit("queue.open"); } },
        [h("span", { html: D.icon("printer") }), h("small", { text: String(jobs.length) })]));
      if (!panel) return;
      var box = h("div", { "class": "egd-pc-menu egd-pc-netpanel egd-pc-queue", role: "dialog", "aria-label": t("devices.print.queue", { n: jobs.length }) });
      if (!jobs.length) box.appendChild(h("p", { "class": "egd-files-empty", text: t("devices.print.queue_empty") }));
      printers.forEach(function (p) {
        var mine = jobs.filter(function (j) { return j.printer === p.id; });
        if (!mine.length) return;
        box.appendChild(h("p", { "class": "egd-pc-menu-title", text: p.name }));
        if (p.problem) {
          box.appendChild(h("p", { "class": "egd-pc-error", text: t("devices.print.problem_" + p.problem) }));
          box.appendChild(h("button", { type: "button", "class": "egd-tool egd-tool-text", "data-target": "printer-fix:" + p.id, text: t("devices.print.fix_" + p.problem), onclick: function () { fix(p); } }));
        }
        mine.forEach(function (j) {
          box.appendChild(h("div", { "class": "egd-pc-job" }, [h("span", { text: j.name + " × " + j.copies }),
            h("button", { type: "button", "class": "egd-tool egd-tool-text", "data-target": "job-cancel:" + j.id, "aria-label": t("devices.print.cancel_job", { name: j.name }), text: t("devices.pc.cancel"),
              onclick: function () { jobs = jobs.filter(function (y) { return y !== j; }); pc.bar(); pc.emit("job.cancel", { id: j.id, name: j.name }); } })]));
        });
      });
      box.addEventListener("click", function (e) { e.stopPropagation(); });
      into.appendChild(box);
    }
    function fix(p) {
      p.problem = null;
      var done = jobs.filter(function (j) { return j.printer === p.id; });
      jobs = jobs.filter(function (j) { return j.printer !== p.id; });
      pc.toast({ name: "printed", icon: "printer", text: t("devices.print.printed_jobs", { n: done.length }) });
      pc.bar();
      pc.emit("printer.fix", { printer: p.id });
      pc.emit("print.done", { count: done.length, names: done.map(function (j) { return j.name; }) });
    }

    return {
      open: show, bar: bar,
      on: function () { return !!pc.scenario().printers; },
      close: function () { var was = panel; panel = false; return was; },
      reset: function (sc) {
        printers = JSON.parse(JSON.stringify(sc.printers || [])); nextId = 1; open = null; panel = false;
        jobs = (sc.jobs || []).map(function (j) { return { id: nextId++, name: j.name, printer: j.printer, copies: j.copies || 1 }; });
      },
      state: function () {
        return { open: !!open, printer: open ? open.printer : null, copies: open ? open.copies : null, all: open ? open.all : null, range: open ? open.range : null, colour: open ? open.colour : null,
                 sides: open ? open.sides : null, sheets: open && chosen() ? sheets() : null, queue: panel, jobs: jobs.map(function (j) { return { id: j.id, name: j.name, printer: j.printer, copies: j.copies }; }),
                 problems: printers.filter(function (p) { return p.problem; }).map(function (p) { return p.id; }) };
      }
    };
  };

  D.registerDesktopApp({
    id: "pdf", name: "devices.app.pdf", icon: "pdf", color: "#b3261e", width: 460, height: 420, menu: false,
    open: function (ctx, args) {
      var t = ctx.t, path = null;
      var el = h("div", { "class": "egd-pdf" });
      function node() { var n = path && ctx.fs.get(path); return n && n.type === "pdf" ? n : null; }
      function draw() {
        var n = node();
        el.innerHTML = "";
        if (!n) { el.appendChild(h("p", { "class": "egd-files-empty", text: t("devices.pdf.none") })); return; }
        el.appendChild(h("div", { "class": "egd-files-tools" }, [h("span", { "class": "egd-pdf-count", text: t("devices.print.pages", { n: n.pages.length }) }),
          ctx.print && ctx.print.on() ? h("button", { type: "button", "class": "egd-tool egd-tool-text", "data-target": "pdf-print", text: t("devices.print.print"), onclick: function () { ctx.print.open(printable()); } }) : null]));
        el.appendChild(h("div", { "class": "egd-pdf-pages", tabindex: "0" }, n.pages.map(function (p, i) {
          return h("div", { "class": "egd-paper" }, [i === 0 ? h("strong", { text: ctx.fs.base(path) }) : null, h("p", { text: p })]);
        })));
      }
      function printable() { var n = node(); return n ? { name: ctx.fs.base(path), pages: n.pages } : null; }
      function show(a) { if (a && a.path) path = a.path; draw(); }
      show(args);
      return { el: el, show: show, redraw: draw, printable: printable,
        title: function () { return (path ? ctx.fs.base(path) + " – " : "") + t("devices.app.pdf"); }, state: function () { return { path: path }; } };
    }
  });
})();
