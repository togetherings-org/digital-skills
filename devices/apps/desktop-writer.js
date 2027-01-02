/*
  Edugame Devices: Faya Writer, a made-up word processor for the computer (like LibreOffice Writer, Word, or Google
  Docs, with fewer buttons). The page is a real editable page (contenteditable): type, select with the mouse or the
  keys, Ctrl+B / Ctrl+I / Ctrl+U / Ctrl+Z work as they do everywhere.

  Toolbar: File (New, Open, Save, Save as, Export as PDF), Undo, Redo, the paragraph style (Title, Heading, Normal
  text), the text size (10 to 36 points), Bold, Italic, Underline, the text colour, Align (left, centre, right),
  bulleted and numbered lists, Spelling, and Find and replace. Under the page: how many words.

  Files: a document is { type: "doc", format: "odt" | "docx", html, text } in the computer's files (saved in Documents,
  its name ending .odt or .docx). Files opens it here. Export as PDF saves { type: "pdf", pages }, which the PDF reader
  opens (apps/desktop-print.js); File › Print and Ctrl+P print it there too (printable()). An old { format: "pdf" }
  document still opens here, to read, not to change. pc.open("writer", { path: "Documents/Letter.docx" }), or { html } for a new document with text in it.
  scenario.writer = { fixes: { "recieve": "receive" } }: the words Spelling doesn't know, and what it suggests.

  Events: writer.change (after typing or formatting), writer.format {what, value}, writer.undo, writer.redo,
  writer.save {path, format, name, as}, writer.open {path}, writer.new, writer.spell {from, to} (or {ignore}),
  writer.replace {find, with, count}, writer.paste {text}, writer.menu {menu}.
  Targets: w-page, w-file, w-new, w-open, w-open:<path>, w-save, w-save-as, w-export, w-save-name, w-type:odt,
  w-type:docx, w-save-ok, w-save-cancel, w-undo, w-redo, w-style, w-style:title|heading|normal, w-size-down,
  w-size-up, w-size, w-size:<n>, w-bold, w-italic, w-underline, w-color, w-color:<name>, w-align:left|center|right,
  w-bullets, w-numbers, w-spelling, w-spell-change, w-spell-ignore, w-spell-close, w-find, w-find-text,
  w-replace-text, w-replace-all, w-find-close, w-words, w-copy, w-paste (buttons for them, with scenario.copyButtons).
  state(): { path, name, format, dirty, readOnly, menu, panel, words, selection, paragraphs: [{ style: "title" |
  "heading" | "normal", list: null | "bullets" | "numbers", align, text, bold, italic, underline, size, color,
  marks: { bold, italic, underline } }], find: { find, replace } } (marks: the paragraph's bold, italic, or underlined
  letters; find: what's typed in Find and replace, while it's open)
  (bold, italic, and underline are true when all the paragraph's letters are; size and colour when they're all the
  same, else null).
*/
(function () {
  "use strict";
  var D = window.EdugameDevices;
  var SIZES = [10, 11, 12, 14, 16, 18, 20, 24, 28, 36];
  var STYLE_PT = { title: 24, heading: 16, normal: 12 };
  var COLORS = { black: "#1b1c1f", red: "#c62828", blue: "#1a56db", green: "#1b7a3d" };
  var TAGS = { title: "h1", heading: "h2", normal: "p" };

  function rgbHex(c) {
    var m = String(c).match(/\d+/g);
    if (!m) return null;
    return "#" + m.slice(0, 3).map(function (x) { return ("0" + (+x).toString(16)).slice(-2); }).join("");
  }
  function colorName(c) {
    var hex = rgbHex(c);
    return Object.keys(COLORS).filter(function (k) { return COLORS[k] === hex; })[0] || hex;
  }
  function words(text) { var m = String(text).trim().match(/\S+/g); return m ? m.length : 0; }

  D.registerDesktopApp({
    id: "writer", name: "devices.app.writer", icon: "file", color: "#1a56db", width: 640, height: 470, formats: ["odt", "docx"],
    open: function (ctx, args) {
      var h = ctx.h, t = ctx.t, fs = ctx.fs;
      var path = null, format = null, saved = "", readOnly = false, menu = null, panel = null, ignored = [], saveAs = null, lastSel = "";
      var data = ctx.data || {};
      function w(k, v) { return t("devices.writer." + k, v); }

      var page = h("div", { "class": "egd-w-page", contenteditable: "true", role: "textbox", "aria-multiline": "true", "data-target": "w-page",
        "aria-label": w("page"), spellcheck: "false" });
      var tools = h("div", { "class": "egd-w-tools", role: "toolbar", "aria-label": w("tools") });
      var pop = h("div", { "class": "egd-w-pop", hidden: true });
      var side = h("div", { "class": "egd-w-panel", hidden: true });
      var status = h("div", { "class": "egd-w-status", "data-target": "w-words", "aria-live": "polite" });
      var el = h("div", { "class": "egd-writer" }, [tools, pop, h("div", { "class": "egd-w-desk" }, [page]), side, status]);

      // ---------------------------------------------------------------- the toolbar

      function btn(target, label, content, run, pressed) {
        var b = h("button", { type: "button", "class": "egd-w-btn" + (pressed ? " egd-on" : ""), "data-target": target, "aria-label": label, title: label,
          "aria-pressed": pressed === undefined ? null : pressed ? "true" : "false" });
        if (content.charAt(0) === "<") b.innerHTML = content; else b.textContent = content;
        // Keep the selection in the page: a button takes the click, not the focus.
        b.addEventListener("mousedown", function (e) { e.preventDefault(); });
        b.addEventListener("click", function () { run(); });
        return b;
      }
      function sep() { return h("span", { "class": "egd-w-sep", "aria-hidden": "true" }); }
      function drawTools() {
        tools.innerHTML = "";
        var f = here();
        tools.appendChild(btn("w-file", w("file"), w("file"), function () { toggle("file"); }));
        tools.appendChild(sep());
        tools.appendChild(btn("w-undo", w("undo"), D.icon("w_undo"), function () { exec("undo"); ctx.emit("writer.undo"); changed(); }));
        tools.appendChild(btn("w-redo", w("redo"), D.icon("w_redo"), function () { exec("redo"); ctx.emit("writer.redo"); changed(); }));
        if (ctx.scenario.copyButtons) {
          tools.appendChild(btn("w-copy", t("devices.office.copy"), t("devices.office.copy"), copy));
          tools.appendChild(btn("w-paste", t("devices.office.paste"), t("devices.office.paste"), paste));
        }
        tools.appendChild(sep());
        tools.appendChild(btn("w-style", w("style"), w("style_" + f.style), function () { toggle("style"); }));
        tools.appendChild(btn("w-size-down", w("size_down"), "A−", function () { stepSize(-1); }));
        tools.appendChild(btn("w-size", w("size"), String(f.size), function () { toggle("size"); }));
        tools.appendChild(btn("w-size-up", w("size_up"), "A+", function () { stepSize(1); }));
        tools.appendChild(sep());
        tools.appendChild(btn("w-bold", w("bold"), "<b>B</b>", function () { format1("bold"); }, f.bold));
        tools.appendChild(btn("w-italic", w("italic"), "<i>I</i>", function () { format1("italic"); }, f.italic));
        tools.appendChild(btn("w-underline", w("underline"), "<u>U</u>", function () { format1("underline"); }, f.underline));
        tools.appendChild(btn("w-color", w("color"), '<span class="egd-w-a" style="border-color:' + (COLORS[f.color] || f.color || COLORS.black) + '">A</span>', function () { toggle("color"); }));
        tools.appendChild(sep());
        ["left", "center", "right"].forEach(function (a) {
          tools.appendChild(btn("w-align:" + a, w("align_" + a), D.icon("w_align_" + a), function () { align(a); }, f.align === a));
        });
        tools.appendChild(btn("w-bullets", w("bullets"), D.icon("w_bullets"), function () { list("bullets"); }, f.list === "bullets"));
        tools.appendChild(btn("w-numbers", w("numbers"), D.icon("w_numbers"), function () { list("numbers"); }, f.list === "numbers"));
        tools.appendChild(sep());
        tools.appendChild(btn("w-spelling", w("spelling"), D.icon("w_spelling"), function () { openPanel("spelling"); }, panel === "spelling"));
        tools.appendChild(btn("w-find", w("find"), D.icon("w_find"), function () { openPanel("find"); }, panel === "find"));
        Array.prototype.forEach.call(tools.querySelectorAll("button"), function (b) { if (readOnly && b.getAttribute("data-target") !== "w-file") b.disabled = true; });
      }

      function toggle(m) { menu = menu === m ? null : m; if (menu) ctx.emit("writer.menu", { menu: menu }); drawPop(); ctx.render(); }
      function item(target, label, run, on) {
        var b = h("button", { type: "button", role: "menuitem", "class": "egd-w-item" + (on ? " egd-on" : ""), "data-target": target, text: label });
        b.addEventListener("mousedown", function (e) { e.preventDefault(); });
        b.addEventListener("click", function () { menu = null; drawPop(); run(); ctx.render(); });
        return b;
      }
      function drawPop() {
        pop.innerHTML = "";
        pop.hidden = !menu;
        if (!menu) return;
        var f = here(), list2 = h("div", { "class": "egd-w-menu egd-w-menu-" + menu, role: "menu" });
        if (menu === "file") {
          list2.appendChild(item("w-new", w("new"), newDoc));
          list2.appendChild(item("w-open", w("open"), function () { openPanel("open"); }));
          list2.appendChild(item("w-save", w("save"), function () { save(false); }));
          list2.appendChild(item("w-save-as", w("save_as"), function () { save(true); }));
          list2.appendChild(item("w-export", w("export_pdf"), function () { startSave("pdf"); }));
          if (ctx.print) list2.appendChild(item("w-print", t("devices.print.print"), function () { ctx.print.open(printable()); }));
        } else if (menu === "style") {
          ["title", "heading", "normal"].forEach(function (s) { list2.appendChild(item("w-style:" + s, w("style_" + s), function () { setStyle(s); }, f.style === s)); });
        } else if (menu === "size") {
          SIZES.forEach(function (n) { list2.appendChild(item("w-size:" + n, String(n), function () { setSize(n); }, f.size === n)); });
        } else if (menu === "color") {
          Object.keys(COLORS).forEach(function (c) {
            var b = item("w-color:" + c, w("color_" + c), function () { setColor(c); }, f.color === c);
            b.insertBefore(h("span", { "class": "egd-w-swatch", style: "background:" + COLORS[c], "aria-hidden": "true" }), b.firstChild);
            list2.appendChild(b);
          });
        }
        pop.appendChild(list2);
        var anchor = tools.querySelector('[data-target="w-' + menu + '"]');
        if (anchor) pop.style.left = anchor.offsetLeft + "px";
      }

      // ---------------------------------------------------------------- editing

      function exec(cmd, value) {
        if (readOnly) return;
        if (document.activeElement !== page && cmd !== "undo" && cmd !== "redo") restore();
        try { document.execCommand("styleWithCSS", false, cmd === "foreColor"); } catch (e) { /* old */ }
        document.execCommand(cmd, false, value === undefined ? null : value);
      }
      var savedRange = null;
      function keepRange() {
        var s = window.getSelection();
        if (s.rangeCount && page.contains(s.getRangeAt(0).commonAncestorContainer)) savedRange = s.getRangeAt(0).cloneRange();
      }
      function restore() {
        page.focus();
        if (savedRange) { var s = window.getSelection(); s.removeAllRanges(); s.addRange(savedRange); }
      }
      // What's copied in one office program can be pasted in another.
      function copy() {
        var s = window.getSelection(), x = s.rangeCount && page.contains(s.anchorNode) ? s.toString() : "";
        if (x) ctx.state.officeClip = { from: "writer", text: x };
      }
      function paste() {
        var clip = ctx.state.officeClip;
        if (!clip || readOnly) return;
        if (document.activeElement !== page) {
          if (savedRange) restore();
          else {                                     // no cursor yet: at the end
            page.focus();
            var s = window.getSelection(), r = document.createRange();
            r.selectNodeContents(page.lastElementChild || page); r.collapse(false); s.removeAllRanges(); s.addRange(r);
          }
        }
        document.execCommand("insertText", false, clip.text);
        ctx.emit("writer.paste", { text: clip.text });
        changed();
      }
      function format1(what) {
        exec(what);
        ctx.emit("writer.format", { what: what, value: here()[what] });
        changed();
      }
      function align(a) { exec(a === "left" ? "justifyLeft" : a === "center" ? "justifyCenter" : "justifyRight"); ctx.emit("writer.format", { what: "align", value: a }); changed(); }
      function list(kind) { exec(kind === "bullets" ? "insertUnorderedList" : "insertOrderedList"); ctx.emit("writer.format", { what: "list", value: here().list }); changed(); }
      function setStyle(s) {
        exec("formatBlock", "<" + TAGS[s] + ">");
        ctx.emit("writer.format", { what: "style", value: s });
        changed();
      }
      // A size in points: the browser's own size 7, made into a span with the size we want.
      function setSize(n) {
        exec("fontSize", "7");
        Array.prototype.forEach.call(page.querySelectorAll('font[size="7"]'), function (f) {
          var s = document.createElement("span");
          s.setAttribute("data-pt", n);
          s.style.fontSize = "calc(var(--egd-w-pt) * " + n + ")";
          while (f.firstChild) s.appendChild(f.firstChild);
          f.parentNode.replaceChild(s, f);
          Array.prototype.forEach.call(s.querySelectorAll("[data-pt]"), function (x) { x.removeAttribute("data-pt"); x.style.fontSize = ""; });
        });
        ctx.emit("writer.format", { what: "size", value: n });
        changed();
      }
      function stepSize(d) {
        var now = here().size, i = SIZES.indexOf(now);
        if (i < 0) i = SIZES.indexOf(12);
        setSize(SIZES[Math.max(0, Math.min(SIZES.length - 1, i + d))]);
      }
      function setColor(c) { exec("foreColor", COLORS[c]); ctx.emit("writer.format", { what: "color", value: c }); changed(); }

      // What the cursor or selection is in: its paragraph's style, and its letters' format.
      function here() {
        var s = window.getSelection(), node = s.rangeCount ? s.getRangeAt(0).startContainer : null;
        if (!node || !page.contains(node)) node = page.querySelector("p, h1, h2, li") || page;
        var e = node.nodeType === 3 ? node.parentNode : node;
        if (e === page && node.childNodes && node.childNodes[s.anchorOffset]) e = node.childNodes[s.anchorOffset].nodeType === 1 ? node.childNodes[s.anchorOffset] : e;
        return charFormat(e);
      }
      function blockOf(e) {
        while (e && e !== page && !/^(P|H1|H2|LI|DIV)$/.test(e.tagName)) e = e.parentNode;
        return e && e !== page ? e : null;
      }
      function charFormat(e) {
        var b = blockOf(e), cs = window.getComputedStyle(e.nodeType === 1 ? e : e.parentNode);
        var u = false;
        for (var x = e; x && x !== page; x = x.parentNode) {
          if (x.tagName === "U" || /underline/.test((x.style && x.style.textDecoration) || "") || /underline/.test((x.style && x.style.textDecorationLine) || "")) u = true;
        }
        var style = b && b.tagName === "H1" ? "title" : b && b.tagName === "H2" ? "heading" : "normal";
        var ptEl = e.closest ? e.closest("[data-pt]") : null;
        var listEl = b && b.tagName === "LI" ? b.parentNode : null;
        var al = b ? window.getComputedStyle(b).textAlign : "left";
        return {
          style: style, bold: parseInt(cs.fontWeight, 10) >= 600 || cs.fontWeight === "bold", italic: cs.fontStyle === "italic", underline: u,
          size: ptEl && page.contains(ptEl) ? +ptEl.getAttribute("data-pt") : STYLE_PT[style], color: colorName(cs.color),
          align: al === "center" ? "center" : al === "right" || al === "end" ? "right" : "left",
          list: listEl ? (listEl.tagName === "OL" ? "numbers" : "bullets") : null
        };
      }

      // The document as paragraphs, for lessons to check.
      function paragraphs() {
        var out = [];
        var blocks = page.querySelectorAll("p, h1, h2, li, div");
        Array.prototype.forEach.call(blocks, function (b) {
          if (b.querySelector("p, h1, h2, li, div")) return;      // only the innermost blocks
          var text = (b.textContent || "").replace(/\u00a0/g, " ");
          var f = charFormat(b), letters = [], walker = document.createTreeWalker(b, NodeFilter.SHOW_TEXT, null, false), n;
          var marks = { bold: "", italic: "", underline: "" };
          while ((n = walker.nextNode())) {
            if (!n.nodeValue.trim()) continue;
            var cf = charFormat(n.parentNode);
            letters.push(cf);
            ["bold", "italic", "underline"].forEach(function (k) { if (cf[k]) marks[k] += n.nodeValue; });
          }
          function all(k) { return letters.length > 0 && letters.every(function (l) { return l[k]; }); }
          function same(k) { return letters.length && letters.every(function (l) { return l[k] === letters[0][k]; }) ? letters[0][k] : null; }
          out.push({ style: f.style, list: f.list, align: f.align, text: text.trim(), bold: all("bold"), italic: all("italic"),
                     underline: all("underline"), size: letters.length ? same("size") : f.size, color: letters.length ? same("color") : f.color,
                     marks: { bold: marks.bold.trim(), italic: marks.italic.trim(), underline: marks.underline.trim() } });
        });
        return out;
      }
      function text() { return paragraphs().map(function (p) { return p.text; }).join("\n"); }
      function dirty() { return !readOnly && page.innerHTML !== saved; }

      function changed() {
        keepRange();
        drawTools();
        status.textContent = w("words", { n: words(text()) }) + (format ? " · " + format.toUpperCase() : "");
        ctx.emit("writer.change", { words: words(text()) });
        ctx.render();
      }

      page.addEventListener("input", changed);
      page.addEventListener("focus", function () {
        if (!page.innerHTML.trim() || page.innerHTML === "<br>") { page.innerHTML = "<p><br></p>"; placeAt(page.firstChild, 0); }
      });
      page.addEventListener("keydown", function (e) {
        var k = (e.key || "").toLowerCase();
        if ((e.ctrlKey || e.metaKey) && k === "s") { e.preventDefault(); save(false); }
        if ((e.ctrlKey || e.metaKey) && (k === "c" || k === "x")) copy();
        if ((e.ctrlKey || e.metaKey) && k === "v" && ctx.state.officeClip) { e.preventDefault(); paste(); }
        if ((e.ctrlKey || e.metaKey) && (k === "b" || k === "i" || k === "u")) { e.preventDefault(); format1(k === "b" ? "bold" : k === "i" ? "italic" : "underline"); }
      });
      document.addEventListener("selectionchange", function () {
        var s = window.getSelection();
        if (!s.rangeCount || !page.contains(s.getRangeAt(0).commonAncestorContainer)) return;
        keepRange();
        var now = s.toString();
        drawTools();
        if (now !== lastSel) { lastSel = now; ctx.render(); }
      });
      function placeAt(node, offset) {
        var r = document.createRange(), s = window.getSelection();
        r.setStart(node, offset); r.collapse(true); s.removeAllRanges(); s.addRange(r);
      }

      // ---------------------------------------------------------------- panels: open, save, spelling, find

      function openPanel(p) {
        panel = panel === p && p !== "save" ? null : p;
        menu = null; drawPop();
        drawPanel();
        drawTools();
        ctx.render();
        var f = side.querySelector("input");
        if (f) f.focus();
      }
      function close() { panel = null; saveAs = null; drawPanel(); drawTools(); ctx.render(); }
      function pbtn(target, label, run, main) {
        return h("button", { type: "button", "class": "egd-w-pbtn" + (main ? " egd-main" : ""), "data-target": target, text: label, onclick: run });
      }
      function drawPanel() {
        side.innerHTML = "";
        side.hidden = !panel;
        if (!panel) return;
        if (panel === "open") {
          side.appendChild(h("h3", { text: w("open_title") }));
          var docs = fs.list("Documents").filter(function (it) { var n = fs.get(it.path); return n && n.type === "doc" && n.format; });
          if (!docs.length) side.appendChild(h("p", { text: w("no_documents") }));
          docs.forEach(function (it) { side.appendChild(pbtn("w-open:" + it.path, it.name, function () { load(it.path); close(); })); });
          side.appendChild(pbtn("w-open-close", t("devices.pc.cancel"), close));
        } else if (panel === "save") {
          var name = h("input", { type: "text", "class": "egd-pc-input", "data-target": "w-save-name", value: saveAs.name, "aria-label": w("file_name"), autocomplete: "off", spellcheck: "false" });
          name.addEventListener("input", function () { saveAs.name = name.value; });
          name.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); finishSave(); } });
          side.appendChild(h("h3", { text: saveAs.format === "pdf" ? w("export_pdf") : w("save_as") }));
          side.appendChild(h("label", { "class": "egd-pc-field" }, [h("span", { text: w("file_name") }), name]));
          side.appendChild(h("p", { "class": "egd-w-where", text: w("saves_in") }));
          if (saveAs.format !== "pdf") {
            var types = h("div", { "class": "egd-w-types", role: "radiogroup", "aria-label": w("file_type") });
            ["odt", "docx"].forEach(function (f) {
              types.appendChild(h("button", { type: "button", role: "radio", "aria-checked": saveAs.format === f ? "true" : "false",
                "class": "egd-w-type" + (saveAs.format === f ? " egd-on" : ""), "data-target": "w-type:" + f, text: w("type_" + f),
                onclick: function () { saveAs.format = f; drawPanel(); ctx.render(); } }));
            });
            side.appendChild(h("span", { "class": "egd-w-label", text: w("file_type") }));
            side.appendChild(types);
          }
          if (saveAs.error) side.appendChild(h("p", { "class": "egd-pc-error", text: t(saveAs.error) }));
          side.appendChild(h("div", { "class": "egd-w-prow" }, [pbtn("w-save-cancel", t("devices.pc.cancel"), close), pbtn("w-save-ok", saveAs.format === "pdf" ? w("export") : w("save"), finishSave, true)]));
        } else if (panel === "spelling") {
          var miss = nextMiss();
          side.appendChild(h("h3", { text: w("spelling") }));
          if (!miss) side.appendChild(h("p", { text: w("spelling_done") }));
          else {
            side.appendChild(h("p", { text: w("not_known", { word: miss.word }) }));
            side.appendChild(h("p", { "class": "egd-w-suggest" }, [h("span", { text: w("suggestion") + " " }), h("strong", { text: miss.fix })]));
            side.appendChild(h("div", { "class": "egd-w-prow" }, [pbtn("w-spell-ignore", w("ignore"), function () { ignored.push(miss.word.toLowerCase()); ctx.emit("writer.spell", { ignore: miss.word }); drawPanel(); ctx.render(); }),
              pbtn("w-spell-change", w("change"), function () { fix(miss); }, true)]));
          }
          side.appendChild(pbtn("w-spell-close", w("close"), close));
        } else if (panel === "find") {
          var find = h("input", { type: "text", "class": "egd-pc-input", "data-target": "w-find-text", "aria-label": w("find_what"), autocomplete: "off", spellcheck: "false" });
          var repl = h("input", { type: "text", "class": "egd-pc-input", "data-target": "w-replace-text", "aria-label": w("replace_with"), autocomplete: "off", spellcheck: "false" });
          var said = h("p", { "class": "egd-w-found", role: "status" });
          side.appendChild(h("h3", { text: w("find") }));
          side.appendChild(h("label", { "class": "egd-pc-field" }, [h("span", { text: w("find_what") }), find]));
          side.appendChild(h("label", { "class": "egd-pc-field" }, [h("span", { text: w("replace_with") }), repl]));
          side.appendChild(said);
          side.appendChild(h("div", { "class": "egd-w-prow" }, [pbtn("w-find-close", w("close"), close), pbtn("w-replace-all", w("replace_all"), function () {
            var n = replaceAll(find.value, repl.value);
            said.textContent = w("replaced", { n: n });
            ctx.say(said.textContent);
          }, true)]));
        }
      }

      function nextMiss() {
        var fixes = data.fixes || {}, found = null;
        var re = /[A-Za-zÀ-ÿ']+/g, m, all = text();
        while ((m = re.exec(all))) {
          var low = m[0].toLowerCase();
          if (fixes[low] && ignored.indexOf(low) < 0) { found = { word: m[0], fix: m[0].charAt(0) !== low.charAt(0) ? fixes[low].charAt(0).toUpperCase() + fixes[low].slice(1) : fixes[low] }; break; }
        }
        return found;
      }
      function fix(miss) {
        replaceIn(miss.word, miss.fix, true, 1);
        ctx.emit("writer.spell", { from: miss.word, to: miss.fix });
        changed();
        drawPanel(); ctx.render();
      }
      // Replace text in the page's text nodes: whole words (for spelling) or any match, without capitals mattering.
      function replaceIn(find, by, whole, max) {
        if (!find) return 0;
        var esc = find.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        var re = new RegExp(whole ? "(^|[^A-Za-zÀ-ÿ'])(" + esc + ")(?![A-Za-zÀ-ÿ'])" : "()(" + esc + ")", "gi");
        var n = 0, walker = document.createTreeWalker(page, NodeFilter.SHOW_TEXT, null, false), nodes = [], node;
        while ((node = walker.nextNode())) nodes.push(node);
        nodes.forEach(function (tn) {
          if (max && n >= max) return;
          tn.nodeValue = tn.nodeValue.replace(re, function (all, pre) { if (max && n >= max) return all; n++; return pre + by; });
        });
        return n;
      }
      function replaceAll(find, by) {
        if (readOnly) return 0;
        var n = replaceIn(find, by, false, 0);
        ctx.emit("writer.replace", { find: find, "with": by, count: n });
        changed();
        return n;
      }

      // ---------------------------------------------------------------- files

      function stem(p) { return fs.base(p).replace(/\.(odt|docx|pdf)$/i, ""); }
      function name() { return path ? fs.base(path) : w("untitled"); }
      function load(p) {
        var n = p ? fs.get(p) : null;
        if (n && n.type === "doc" && n.format) {
          path = p; format = n.format; readOnly = n.format === "pdf";
          page.innerHTML = n.html || "<p>" + String(n.text || "").replace(/[&<>]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]; }) + "</p>";
          ctx.emit("writer.open", { path: p, format: format });
        } else {
          path = null; format = null; readOnly = false;
          page.innerHTML = args && args.html ? args.html : "";
        }
        page.setAttribute("contenteditable", readOnly ? "false" : "true");
        page.setAttribute("aria-readonly", readOnly ? "true" : "false");
        el.classList.toggle("egd-w-readonly", readOnly);
        saved = page.innerHTML;
        ignored = [];
        changed();
      }
      function newDoc() {
        var go = function () { path = null; format = null; readOnly = false; page.setAttribute("contenteditable", "true"); el.classList.remove("egd-w-readonly"); page.innerHTML = ""; saved = ""; ctx.emit("writer.new"); changed(); };
        if (dirty()) askUnsaved(go); else go();
      }
      function save(as) {
        if (readOnly) { startSave("docx"); return; }
        if (!as && path && format && format !== "pdf" && fs.exists(path)) { write(fs.parent(path), fs.base(path), format, false); return; }
        startSave(format && format !== "pdf" ? format : "odt");
      }
      function startSave(f) {
        saveAs = { name: path ? stem(path) : "", format: f, error: null };
        openPanel("save");
      }
      function finishSave() {
        var n = String(saveAs.name || "").trim(), full = n + "." + saveAs.format;
        var bad = fs.badName("Documents", full);
        if (!n) bad = "devices.files.name_empty";
        var existing = fs.find("Documents", full);
        if (bad && !(bad === "devices.files.name_taken" && existing)) { saveAs.error = bad; drawPanel(); ctx.render(); return; }
        if (!fs.exists("Documents")) fs.makePath("Documents");
        var f = saveAs.format;
        panel = null; saveAs = null; drawPanel();
        write("Documents", full, f, true);
      }
      // What printing and a PDF get: the words, a page at a time (about 1,200 letters a page, whole paragraphs).
      function pages() {
        var out = [""];
        paragraphs().forEach(function (p) {
          if (out[out.length - 1].length + p.text.length > 1200 && out[out.length - 1]) out.push("");
          out[out.length - 1] += (out[out.length - 1] ? "\n" : "") + p.text;
        });
        return out;
      }
      function printable() { return { name: path ? fs.base(path) : name(), pages: pages() }; }
      function write(folder, fname, f, as) {
        var p = f === "pdf" ? fs.put(folder, fname, { type: "pdf", pages: pages() })      // a PDF opens in the PDF reader
                            : fs.put(folder, fname, { type: "doc", format: f, html: page.innerHTML, text: text() });
        if (f !== "pdf") { path = p; format = f; saved = page.innerHTML; }
        ctx.say(w(f === "pdf" ? "exported" : "saved", { name: fname }));
        ctx.emit("writer.save", { path: p, format: f, name: fname, as: as });
        changed();
      }
      function askUnsaved(then) {
        ctx.dialog({ text: t("devices.notes.unsaved", { name: name() }), buttons: [
          { label: t("devices.pc.cancel"), target: "dialog:cancel" },
          { label: t("devices.notes.dont_save"), target: "dialog:dont-save", run: function () { saved = page.innerHTML; then(); } },
          { label: w("save"), target: "dialog:save", main: true, run: function () { save(false); } }] });
      }

      try { document.execCommand("defaultParagraphSeparator", false, "p"); } catch (e) { /* old browsers: their own */ }
      load(args && args.path);
      return {
        el: el,
        show: function (a) { if (a && a.path && a.path !== path) load(a.path); },
        title: function () { return (dirty() ? "• " : "") + name() + " – " + t("devices.app.writer"); },
        printable: printable,
        redraw: function () { drawTools(); drawPanel(); },
        close: function () {
          if (!dirty()) return true;
          ctx.dialog({ text: t("devices.notes.unsaved", { name: name() }), buttons: [
            { label: t("devices.pc.cancel"), target: "dialog:cancel" },
            { label: t("devices.notes.dont_save"), target: "dialog:dont-save", run: function () { saved = page.innerHTML; ctx.closeMe(); } },
            { label: w("save"), target: "dialog:save", main: true, run: function () { save(false); } }] });
          return false;
        },
        state: function () {
          var s = window.getSelection(), sel = s.rangeCount && page.contains(s.getRangeAt(0).commonAncestorContainer) ? s.toString() : "";
          return { path: path, name: name(), format: format, dirty: dirty(), readOnly: readOnly, menu: menu, panel: panel,
                   saving: saveAs ? { name: saveAs.name, format: saveAs.format } : null, words: words(text()), selection: sel,
                   spelling: panel === "spelling" ? (nextMiss() || null) : null, paragraphs: paragraphs(),
                   find: panel === "find" ? { find: side.querySelector('[data-target="w-find-text"]').value, replace: side.querySelector('[data-target="w-replace-text"]').value } : null };
        }
      };
    }
  });
})();
