/*
  Edugame Devices: Faya Slides, a made-up presentation program for the computer (like LibreOffice Impress, PowerPoint,
  or Google Slides, with fewer buttons). On the left, every slide, small; in the middle, the slide being changed, with
  its notes under it. Click a box on the slide and type (Enter starts a new point).

  Toolbar: File (New, Open, Save, Save as .odp or .pptx, Export as PDF, Print), Undo, Redo, New slide, Layout (Title
  slide, Title and points, Title only), Delete slide, Move up, Move down, Theme, Picture (from the Pictures folder),
  and for the selected box its text size (in points, as on a real slide), Bold, colour, and alignment; then Slideshow.
  Slides in the list are also dragged into order, or moved with Ctrl+Up and Ctrl+Down; Delete takes one away. A picture
  is dragged to move it, and resized by its corner (it keeps its shape) or its side (it stretches); with the keyboard,
  the arrow keys move it, + and - resize it, and Delete takes it away.

  The slideshow fills the computer's screen (ctx.cover): a click, the right arrow, Space, or Enter goes on, the left
  arrow goes back, B makes the screen black and back, and Esc ends it. F5 starts it, Shift+F5 from this slide. With
  scenario.projector: true, the computer shows presenter view: what people see on the projector, the next slide, and
  the notes.

  Files: a presentation is { type: "doc", format: "odp" | "pptx", deck }, deck = { theme, slides: [{ layout: "title" |
  "content" | "only", title, sub, body: [points], notes, style: { title: { size, color, bold, align } }, pictures: [{
  art, name, x, y, w, h }] }] } (x, y, w, and h in percent of the slide). pc.open("slides", { path }), or { deck } for a
  new one with something in it ({ at: 2 } opens it on its second slide). A picture in the Pictures folder ({ type: "image",
  art: "tomatoes" }) has a drawing from EdugameDevices.pictures: tomatoes, watering-can, or garden.

  Events: slides.change {box}, slides.select {at}, slides.add {at, layout}, slides.delete {at}, slides.move {from, to},
  slides.layout {layout}, slides.theme {theme}, slides.format {what, value, box}, slides.picture {name}, slides.place
  {x, y, w, h, how: "move" | "corner" | "side"}, slides.unpicture, slides.notes, slides.undo, slides.redo, slides.save
  {path, format, name, as}, slides.open {path}, slides.new, slides.menu {menu}; show.start {at, presenter}, show.go
  {at, back}, show.black {on}, show.end {at}. (at counts from 1.)
  Targets: p-file, p-new, p-open, p-open:<path>, p-open-close, p-save, p-save-as, p-export, p-images, p-which:this, p-which:all, p-type:png, p-type:jpg, p-print, p-save-name,
  p-type:odp, p-type:pptx, p-save-ok, p-save-cancel, p-undo, p-redo, p-add, p-layout, p-layout:<layout>, p-delete,
  p-up, p-down, p-theme, p-theme:<white|night|leaf|sand>, p-picture, p-picture:<file name>, p-picture-close, p-size,
  p-size:<n>, p-bold, p-color, p-color:<auto|black|white|yellow|red|blue|green>, p-align:<left|center>, p-show,
  thumb:<n>, p-box:<title|sub|body>, p-pic:<n>, p-corner, p-side, p-notes, show-screen, show-next, show-back,
  show-black, show-end.
  state(): { path, name, format, dirty, at, count, box: the selected box ("title", "sub", "body", "pic:0", or null),
  menu, panel, saving, theme, unit: how many pixels 1% of the slide's width is, slides: [{ layout, title, sub, body,
  notes, sizes: { title, sub, body }, colors, bolds, aligns, pictures: [{ name, x, y, w, h }] }], show: null or { at,
  black, presenter, over } }.
*/
(function () {
  "use strict";
  var D = window.EdugameDevices;
  var SIZES = [14, 18, 20, 24, 28, 32, 36, 40, 44, 54];
  var LAYOUTS = { title: ["title", "sub"], content: ["title", "body"], only: ["title"] };
  // Where each layout's boxes are (percent of the slide), and their text size in points.
  var PLACES = { title: { title: [8, 26, 84, 28, 54], sub: [8, 58, 84, 20, 28] }, content: { title: [5, 5, 90, 17, 40], body: [5, 26, 90, 68, 28] }, only: { title: [5, 5, 90, 17, 40] } };
  var THEMES = { white: ["#ffffff", "#1b1c1f", "#1b1c1f"], night: ["#14233f", "#ffffff", "#ffd980"], leaf: ["#eaf5e6", "#1d2b1a", "#1f5b2c"], sand: ["#fdf3e0", "#33241a", "#8a3b12"] };
  var COLORS = { black: "#1b1c1f", white: "#ffffff", yellow: "#ffe94d", red: "#c62828", blue: "#1a56db", green: "#1b7a3d" };

  // Drawings for pictures (our own): EdugameDevices.pictures[name] is an SVG, 4 wide and 3 tall.
  var P = D.pictures = D.pictures || {};
  function svg(inside) { return '<svg viewBox="0 0 160 120" preserveAspectRatio="none" aria-hidden="true">' + inside + "</svg>"; }
  P.tomatoes = svg('<rect width="160" height="120" fill="#cfe9f5"/><path d="M0 100h160v20H0z" fill="#7a5230"/><path d="M80 104V20M80 80 46 62M80 64l36-20M80 46 54 30" stroke="#2e7d32" stroke-width="5" fill="none" stroke-linecap="round"/>' +
    '<path d="M80 20c-16-12-26-4-26 6 10 4 20 2 26-6zM116 44c12-12 24-6 26 4-10 6-20 4-26-4zM46 62c-14-8-24-2-26 8 10 4 20 2 26-8z" fill="#43a047"/>' +
    '<circle cx="50" cy="78" r="13" fill="#e53935"/><circle cx="106" cy="62" r="13" fill="#e53935"/><circle cx="94" cy="88" r="12" fill="#ef6c3a"/><circle cx="60" cy="42" r="10" fill="#e53935"/>' +
    '<path d="M44 68l6 4 6-4M100 52l6 4 6-4M88 79l6 4 6-4M55 34l5 3 5-3" stroke="#1b5e20" stroke-width="3" fill="none"/>');
  P["watering-can"] = svg('<rect width="160" height="120" fill="#e3f2d9"/><path d="M0 98h160v22H0z" fill="#7a5230"/><path d="M62 46h54l6 46H56z" fill="#1976d2"/><ellipse cx="89" cy="46" rx="27" ry="7" fill="#0d4f9e"/>' +
    '<path d="M60 74 30 48l-8 8M116 54c24-8 30 24 6 30" stroke="#1976d2" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M18 64l-4 12M25 62l-2 14M12 58l-7 9" stroke="#2f9be0" stroke-width="3" stroke-linecap="round"/>' +
    '<path d="M16 98V84M16 88c-6-6-10-4-12 0 4 4 8 4 12 0zM16 86c4-8 10-6 12-2-4 4-8 4-12 2z" stroke="#2e7d32" stroke-width="2" fill="#43a047"/>');
  P.garden = svg('<rect width="160" height="120" fill="#a9dcf3"/><circle cx="132" cy="24" r="13" fill="#ffd23f"/><path d="M0 62c40-16 110-16 160 0v58H0z" fill="#8a5a33"/>' +
    '<path d="M8 82c40-10 104-10 144 0M2 102c46-12 110-12 156 0" stroke="#6b4324" stroke-width="5" fill="none"/>' + [20, 48, 76, 104, 132].map(function (x) {
      return '<path d="M' + x + ' 78c-9-9-9-15 0-18 9 3 9 9 0 18z" fill="#3c9a42"/><path d="M' + (x + 4) + ' 101c-11-11-11-19 0-22 11 3 11 11 0 22z" fill="#2e7d32"/>'; }).join("") +
    '<path d="M6 60V40M34 56V36M62 54V34M90 54V34M118 55V35M150 60V40M2 48c50-12 104-12 156 0" stroke="#c49a6c" stroke-width="4" fill="none"/>');

  function copy(x) { return JSON.parse(JSON.stringify(x)); }
  function blank(layout) { return { layout: layout, title: "", sub: "", body: [], notes: "", style: {}, pictures: [] }; }
  function full(s) { var b = blank(s.layout || "content"); Object.keys(s).forEach(function (k) { b[k] = copy(s[k]); }); return b; }

  D.registerDesktopApp({
    id: "slides", name: "devices.app.slides", icon: "w_slides", color: "#b3470f", width: 700, height: 480, formats: ["odp", "pptx"],
    open: function (ctx, args) {
      var h = ctx.h, t = ctx.t, fs = ctx.fs;
      var deck, at = 0, sel = null, path = null, format = null, saved = "", menu = null, panel = null, saveAs = null, show = null;
      var undo = [], redo = [], typing = null, drag = null, wide = 0;
      function w(k, v) { return t("devices.slides." + k, v); }

      var tools = h("div", { "class": "egd-w-tools", role: "toolbar", "aria-label": w("tools") });
      var pop = h("div", { "class": "egd-w-pop", hidden: true });
      var list = h("div", { "class": "egd-sl-list", role: "listbox", "aria-label": w("list") });
      var desk = h("div", { "class": "egd-sl-desk" });
      var notes = h("textarea", { "class": "egd-sl-notes", "data-target": "p-notes", rows: "2", "aria-label": w("notes"), placeholder: w("notes_hint"), spellcheck: "false" });
      var side = h("div", { "class": "egd-w-panel", hidden: true });
      var status = h("div", { "class": "egd-w-status", "aria-live": "polite" });
      var el = h("div", { "class": "egd-writer egd-slides" }, [tools, pop, h("div", { "class": "egd-sl-main" }, [list, h("div", { "class": "egd-sl-mid" }, [desk, notes])]), side, status]);

      function now() { return deck.slides[at]; }
      function styleOf(s, box) { return s.style[box] || {}; }
      function sizeOf(s, box) { return styleOf(s, box).size || PLACES[s.layout][box][4]; }
      function isBold(s, box) { var b = styleOf(s, box).bold; return b === undefined ? box === "title" : b; }
      function alignOf(s, box) { return styleOf(s, box).align || (s.layout === "title" ? "center" : "left"); }
      function colorOf(s, box) { var c = styleOf(s, box).color; return c ? COLORS[c] : THEMES[deck.theme][box === "title" ? 2 : 1]; }

      // ---------------------------------------------------------------- a slide, as wide as `width` pixels

      // Sizes inside are in em, and 1em is 1% of the slide's width, so a slide looks the same at any size.
      function slideEl(s, width, edit) {
        var box = h("div", { "class": "egd-sl-slide", style: "background:" + THEMES[deck.theme][0] + ";color:" + THEMES[deck.theme][1] + ";font-size:" + width / 100 + "px;width:" + width + "px;height:" + width * 9 / 16 + "px" });
        LAYOUTS[s.layout].forEach(function (k) {
          var p = PLACES[s.layout][k];
          var words = (k === "body" ? s.body : String(s[k]).split("\n"));
          var b = h("div", { "class": "egd-sl-box egd-sl-" + k + (edit && sel === k ? " egd-on" : ""), style: "left:" + p[0] + "%;top:" + p[1] + "%;width:" + p[2] + "%;height:" + p[3] + "%;font-size:" + (sizeOf(s, k) / 9.6).toFixed(3) + "em;color:" + colorOf(s, k) +
            ";text-align:" + alignOf(s, k) });
          b.style.fontWeight = isBold(s, k) ? "700" : "400";
          words.forEach(function (x) { if (x !== "" || words.length > 1) b.appendChild(h("p", { text: x })); });
          if (edit) {
            b.setAttribute("contenteditable", "true");
            b.setAttribute("role", "textbox");
            b.setAttribute("aria-multiline", "true");
            b.setAttribute("aria-label", w("box_" + k));
            b.setAttribute("data-target", "p-box:" + k);
            b.setAttribute("data-hint", w("hint_" + k));
            b.setAttribute("spellcheck", "false");
            listen(b, k);
          }
          box.appendChild(b);
        });
        s.pictures.forEach(function (pic, n) {
          var on = edit && sel === "pic:" + n;
          var b = h("div", { "class": "egd-sl-pic" + (on ? " egd-on" : ""), role: "img", "aria-label": pic.name, html: P[pic.art] || "", style: "left:" + pic.x + "%;top:" + pic.y + "%;width:" + pic.w + "%;height:" + pic.h + "%" });
          if (edit) {
            b.setAttribute("tabindex", "0");
            b.setAttribute("data-target", "p-pic:" + n);
            b.addEventListener("focus", function () { if (sel !== "pic:" + n) pick("pic:" + n); });
            if (on) ["side", "corner"].forEach(function (k) { b.appendChild(h("span", { "class": "egd-sl-handle egd-sl-" + k, "data-target": "p-" + k, title: w(k) })); });
          }
          box.appendChild(b);
        });
        return box;
      }
      function deskWidth() {
        var wide = (desk.clientWidth || 440) - 24, tall = (desk.clientHeight || 260) - 24;
        return Math.max(160, Math.floor(Math.min(wide, tall * 16 / 9)));
      }
      function drawSlide() {
        // The box being typed in stays the one being typed in (after Bold, say), its cursor at the end.
        var was = document.activeElement, had = was && desk.contains(was) && was.getAttribute("data-target");
        desk.innerHTML = "";
        wide = deskWidth();
        desk.appendChild(slideEl(now(), wide, true));
        var again = had && sel && had === (sel.indexOf("pic") === 0 ? "p-" : "p-box:") + sel ? desk.querySelector('[data-target="' + had + '"]') : null;
        if (again) {
          again.focus();
          if (again.lastChild && sel.indexOf("pic") !== 0) { var g = document.createRange(), x = window.getSelection(); g.selectNodeContents(again.lastChild); g.collapse(false); x.removeAllRanges(); x.addRange(g); }
        }
        if (notes.value !== now().notes) notes.value = now().notes;
      }
      function drawList() {
        var top = list.scrollTop, thumb = el.clientWidth && el.clientWidth < 480 ? 56 : 96;      // smaller on a phone
        list.innerHTML = "";
        deck.slides.forEach(function (s, n) {
          var b = h("button", { type: "button", role: "option", "class": "egd-sl-thumb" + (n === at ? " egd-on" : ""), "aria-selected": n === at ? "true" : "false", "data-target": "thumb:" + (n + 1), "data-n": n,
            "aria-label": w("slide_n", { n: n + 1 }) + (s.title ? ": " + s.title.replace(/\n/g, " ") : "") }, [h("span", { "class": "egd-sl-n", "aria-hidden": "true", text: String(n + 1) }), slideEl(s, thumb, false)]);
          b.addEventListener("click", function () { go(n); });
          list.appendChild(b);
        });
        list.scrollTop = top;
        var on = list.children[at];
        if (on && (on.offsetTop < list.scrollTop || on.offsetTop + on.offsetHeight > list.scrollTop + list.clientHeight)) list.scrollTop = on.offsetTop - 4;
        status.textContent = w("slide_of", { n: at + 1, total: deck.slides.length }) + (format ? " · " + format.toUpperCase() : "");
      }
      function draw() { drawTools(); drawSlide(); drawList(); }

      // ---------------------------------------------------------------- the toolbar

      function btn(target, label, content, run, pressed, off) {
        var b = h("button", { type: "button", "class": "egd-w-btn" + (pressed ? " egd-on" : ""), "data-target": target, "aria-label": label, title: label, disabled: !!off,
          "aria-pressed": pressed === undefined || pressed === null ? null : pressed ? "true" : "false" });
        if (content.charAt(0) === "<") b.innerHTML = content; else b.textContent = content;
        b.addEventListener("mousedown", function (e) { e.preventDefault(); });      // the box keeps the focus
        b.addEventListener("click", function () { run(); });
        return b;
      }
      function sep() { return h("span", { "class": "egd-w-sep", "aria-hidden": "true" }); }
      function textBox() { return sel && sel.indexOf("pic") !== 0 && LAYOUTS[now().layout].indexOf(sel) >= 0 ? sel : null; }
      function drawTools() {
        tools.innerHTML = "";
        var b = textBox(), s = now(), bold = b && isBold(s, b);
        [btn("p-file", w("file"), w("file"), function () { toggle("file"); }), sep(),
         btn("p-undo", w("undo"), D.icon("w_undo"), doUndo), btn("p-redo", w("redo"), D.icon("w_redo"), doRedo), sep(),
         btn("p-add", w("add"), '<span class="egd-sl-label">' + D.icon("plus") + "<span></span></span>", add),
         btn("p-layout", w("layout"), w("layout"), function () { toggle("layout"); }),
         btn("p-delete", w("delete"), D.icon("delete"), remove, null, deck.slides.length < 2),
         btn("p-up", w("up"), D.icon("up"), function () { move(at, at - 1); }, null, at === 0),
         btn("p-down", w("down"), '<span class="egd-sl-flip">' + D.icon("up") + "</span>", function () { move(at, at + 1); }, null, at === deck.slides.length - 1), sep(),
         btn("p-theme", w("theme"), w("theme"), function () { toggle("theme"); }),
         btn("p-picture", w("picture"), D.icon("image"), function () { openPanel("picture"); }, panel === "picture"), sep(),
         btn("p-size", w("size"), b ? String(sizeOf(s, b)) : "–", function () { toggle("size"); }, null, !b),
         btn("p-bold", w("bold"), "<b>B</b>", function () { style("bold", !bold); }, !!bold, !b),
         btn("p-color", w("color"), '<span class="egd-w-a" style="border-color:' + (b ? colorOf(s, b) : "#8e929b") + '">A</span>', function () { toggle("color"); }, null, !b),
         btn("p-align:left", w("align_left"), D.icon("w_align_left"), function () { style("align", "left"); }, !!b && alignOf(s, b) === "left", !b),
         btn("p-align:center", w("align_center"), D.icon("w_align_center"), function () { style("align", "center"); }, !!b && alignOf(s, b) === "center", !b), sep(),
         btn("p-show", w("show"), '<span class="egd-sl-label egd-sl-play">' + D.icon("play") + "<span></span></span>", function () { start(0); })
        ].forEach(function (x) { tools.appendChild(x); });
        tools.querySelector('[data-target="p-add"] span span').textContent = w("add");
        tools.querySelector('[data-target="p-show"] span span').textContent = w("show");
      }
      function toggle(m) { menu = menu === m ? null : m; if (menu) ctx.emit("slides.menu", { menu: menu }); drawPop(); ctx.render(); }
      function item(target, label, run, on, swatch) {
        var b = h("button", { type: "button", role: "menuitem", "class": "egd-w-item" + (on ? " egd-on" : ""), "data-target": target }, [swatch ? h("span", { "class": "egd-w-swatch", style: "background:" + swatch, "aria-hidden": "true" }) : null, label]);
        b.addEventListener("mousedown", function (e) { e.preventDefault(); });
        b.addEventListener("click", function () { menu = null; drawPop(); run(); ctx.render(); });
        return b;
      }
      function drawPop() {
        pop.innerHTML = ""; pop.hidden = !menu;
        if (!menu) return;
        var m = h("div", { "class": "egd-w-menu", role: "menu" }), s = now(), b = textBox();
        if (menu === "file") {
          m.appendChild(item("p-new", w("new"), fresh));
          m.appendChild(item("p-open", w("open"), function () { openPanel("open"); }));
          m.appendChild(item("p-save", w("save"), function () { save(false); }));
          m.appendChild(item("p-save-as", w("save_as"), function () { save(true); }));
          m.appendChild(item("p-export", w("export_pdf"), function () { startSave("pdf"); }));
          m.appendChild(item("p-images", w("export_images"), function () { startSave("png"); saveAs.all = false; drawPanel(); }));
          if (ctx.print) m.appendChild(item("p-print", t("devices.print.print"), function () { ctx.print.open(printable()); }));
        } else if (menu === "layout") Object.keys(LAYOUTS).forEach(function (k) { m.appendChild(item("p-layout:" + k, w("layout_" + k), function () { setLayout(k); }, s.layout === k)); });
        else if (menu === "theme") Object.keys(THEMES).forEach(function (k) { m.appendChild(item("p-theme:" + k, w("theme_" + k), function () { remember(); deck.theme = k; ctx.emit("slides.theme", { theme: k }); changed(); }, deck.theme === k, THEMES[k][0])); });
        else if (menu === "size" && b) SIZES.forEach(function (n) { m.appendChild(item("p-size:" + n, String(n), function () { style("size", n); }, sizeOf(s, b) === n)); });
        else if (menu === "color" && b) ["auto"].concat(Object.keys(COLORS)).forEach(function (c) { m.appendChild(item("p-color:" + c, w("color_" + c), function () { style("color", c === "auto" ? null : c); }, (styleOf(s, b).color || "auto") === c, c === "auto" ? THEMES[deck.theme][b === "title" ? 2 : 1] : COLORS[c])); });
        pop.appendChild(m);
        var a = tools.querySelector('[data-target="p-' + menu + '"]');
        if (a) { pop.style.left = Math.min(a.offsetLeft, Math.max(0, el.clientWidth - 170)) + "px"; pop.style.top = a.offsetTop + a.offsetHeight + 3 + "px"; }
      }

      // ---------------------------------------------------------------- changing the presentation

      function snapshot() { return JSON.stringify(deck); }
      // Typing in one box is one step back, until something else happens.
      function remember(what) {
        if (what && typing === what) return;
        typing = what || null;
        undo.push({ deck: snapshot(), at: at });
        if (undo.length > 60) undo.shift();
        redo = [];
      }
      function step(from, to, name) {
        if (!from.length) return;
        to.push({ deck: snapshot(), at: at });
        var x = from.pop();
        deck = JSON.parse(x.deck); at = Math.min(x.at, deck.slides.length - 1); sel = null; typing = null;
        draw(); ctx.emit(name); ctx.render();
      }
      function doUndo() { step(undo, redo, "slides.undo"); }
      function doRedo() { step(redo, undo, "slides.redo"); }
      function changed() { typing = null; draw(); ctx.render(); }
      function go(n) {
        if (n < 0 || n >= deck.slides.length) return;
        at = n; sel = null; typing = null;
        draw();
        ctx.emit("slides.select", { at: at + 1 });
        ctx.render();
      }
      function add() {
        remember();
        deck.slides.splice(at + 1, 0, blank("content"));
        at++; sel = null;
        draw(); ctx.emit("slides.add", { at: at + 1, layout: "content" }); changed();
      }
      function remove() {
        if (deck.slides.length < 2) return;
        remember();
        var was = at + 1;
        deck.slides.splice(at, 1);
        at = Math.min(at, deck.slides.length - 1); sel = null;
        draw(); ctx.emit("slides.delete", { at: was }); changed();
      }
      function move(from, to) {
        if (to < 0 || to >= deck.slides.length || from === to) return;
        remember();
        deck.slides.splice(to, 0, deck.slides.splice(from, 1)[0]);
        at = to; sel = null;
        draw(); ctx.emit("slides.move", { from: from + 1, to: to + 1 }); changed();
      }
      // Another layout keeps the words: points become the line under the title, and back.
      function setLayout(k) {
        var s = now();
        if (s.layout === k) return;
        remember();
        if (k === "title" && !s.sub && s.body.length) { s.sub = s.body.join("\n"); s.body = []; }
        if (k === "content" && !s.body.length && s.sub) { s.body = s.sub.split("\n"); s.sub = ""; }
        s.layout = k; sel = null;
        ctx.emit("slides.layout", { layout: k }); changed();
      }
      function style(what, value) {
        var b = textBox();
        if (!b) return;
        remember();
        var st = now().style[b] = now().style[b] || {};
        if (value === null) delete st[what]; else st[what] = value;
        ctx.emit("slides.format", { what: what, value: value, box: b });
        changed();
      }
      function pick(box) {
        sel = box; typing = null;
        var inBox = box && box.indexOf("pic") === 0;
        if (inBox) { drawSlide(); var p = desk.querySelector('[data-target="p-' + box + '"]'); if (p && document.activeElement !== p) p.focus(); }
        else Array.prototype.forEach.call(desk.querySelectorAll(".egd-sl-box, .egd-sl-pic"), function (x) { x.classList.toggle("egd-on", x.getAttribute("data-target") === "p-box:" + box); });
        drawTools(); ctx.render();
      }

      // The box's words: a line for each paragraph.
      function linesOf(b) {
        var out = [], loose = "";
        Array.prototype.forEach.call(b.childNodes, function (n) {
          if (n.nodeType === 1 && /^(P|DIV)$/.test(n.nodeName)) { if (loose) { out.push(loose); loose = ""; } out.push(n.textContent); }
          else if (n.nodeName === "BR") { out.push(loose); loose = ""; }
          else loose += n.textContent;
        });
        if (loose) out.push(loose);
        return out.map(function (x) { return x.replace(/\u00a0/g, " "); });
      }
      function listen(b, k) {
        b.addEventListener("focus", function () {
          if (sel !== k) pick(k);
          if (!b.textContent && !b.querySelector("p")) {
            b.innerHTML = "<p><br></p>";
            var r = document.createRange(), s = window.getSelection();
            r.setStart(b.firstChild, 0); r.collapse(true); s.removeAllRanges(); s.addRange(r);
          }
        });
        b.addEventListener("blur", function () { if (!b.textContent && linesOf(b).length < 2) b.innerHTML = ""; });
        b.addEventListener("input", function () {
          remember("type:" + at + k);
          var lines = linesOf(b);
          if (k === "body") now().body = lines; else now()[k] = lines.join("\n");
          if (!lines.join("")) { if (k === "body") now().body = []; else now()[k] = ""; }
          drawList();
          ctx.emit("slides.change", { box: k });
          ctx.render();
        });
        b.addEventListener("paste", function (e) {          // only the words
          e.preventDefault();
          var x = e.clipboardData ? e.clipboardData.getData("text/plain") : "";
          document.execCommand("insertText", false, x);
        });
      }
      notes.addEventListener("focus", function () { sel = null; drawTools(); });
      notes.addEventListener("input", function () { remember("notes:" + at); now().notes = notes.value; ctx.emit("slides.notes", { at: at + 1 }); ctx.render(); });

      // ---------------------------------------------------------------- pictures

      function addPicture(name, art) {
        remember();
        var s = now(), x = 30, y = 30, ww = 46;
        s.pictures.push({ art: art, name: name, x: x, y: y, w: ww, h: ww * 4 / 3 });      // 4 by 3, in percent of a 16 by 9 slide
        sel = "pic:" + (s.pictures.length - 1);
        panel = null; drawPanel();
        ctx.emit("slides.picture", { name: name });
        changed();
      }
      function place(pic, how) { ctx.emit("slides.place", { x: pic.x, y: pic.y, w: pic.w, h: pic.h, how: how }); }
      function limit(pic) {
        pic.w = Math.max(6, Math.min(100, pic.w)); pic.h = Math.max(6, Math.min(140, pic.h));
        pic.x = Math.max(4 - pic.w, Math.min(96, pic.x)); pic.y = Math.max(4 - pic.h, Math.min(96, pic.y));
      }
      desk.addEventListener("pointerdown", function (e) {
        var b = e.target.closest ? e.target.closest(".egd-sl-pic") : null;
        if (e.button) return;
        if (!b) { if (!e.target.closest(".egd-sl-box")) { if (sel) { sel = null; draw(); ctx.render(); } } return; }
        e.preventDefault();
        var how = e.target.classList.contains("egd-sl-corner") ? "corner" : e.target.classList.contains("egd-sl-side") ? "side" : "move";
        var n = +b.getAttribute("data-target").slice(6), unit = desk.firstChild.clientWidth / 100;
        if (sel !== "pic:" + n) pick("pic:" + n);
        drag = { n: n, how: how, x: e.clientX, y: e.clientY, unit: unit, was: copy(now().pictures[n]), moved: false, at: at };
      });
      function onMove(e) {
        if (!drag) return;
        if (drag.at !== at || !now().pictures[drag.n]) { drag = null; return; }
        var pic = now().pictures[drag.n], dx = (e.clientX - drag.x) / drag.unit, dy = (e.clientY - drag.y) / drag.unit * 16 / 9;
        if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 0.7) return;
        if (!drag.moved) { remember(); drag.moved = true; }
        if (drag.how === "move") { pic.x = drag.was.x + dx; pic.y = drag.was.y + dy; }
        else { pic.w = Math.max(6, drag.was.w + dx); if (drag.how === "corner") pic.h = pic.w * drag.was.h / drag.was.w; }
        limit(pic);
        var b = desk.querySelector('[data-target="p-pic:' + drag.n + '"]');
        if (b) { b.style.left = pic.x + "%"; b.style.top = pic.y + "%"; b.style.width = pic.w + "%"; b.style.height = pic.h + "%"; }
      }
      function onUp() {
        if (!drag) return;
        var d = drag;
        drag = null;
        if (!d.moved || !el.isConnected) return;
        drawList(); place(now().pictures[d.n], d.how); ctx.render();
      }
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", function () { drag = null; lifted = null; });
      desk.addEventListener("keydown", function (e) {
        if (!sel || sel.indexOf("pic") !== 0 || e.ctrlKey || e.metaKey) return;
        var n = +sel.slice(4), pic = now().pictures[n], m = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -3], ArrowDown: [0, 3] }[e.key], how = "move";
        if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); remember(); now().pictures.splice(n, 1); sel = null; ctx.emit("slides.unpicture"); changed(); return; }
        if (!m && "+=-".indexOf(e.key) < 0) return;
        e.preventDefault();
        remember("pic" + n + at);
        if (m) { pic.x += m[0]; pic.y += m[1]; } else { var f = e.key === "-" ? 0.9 : 1.1; pic.w *= f; pic.h *= f; how = "corner"; }
        limit(pic); drawSlide(); drawList(); pick(sel); typing = "pic" + n + at; place(pic, how); ctx.render();
      });

      // ---------------------------------------------------------------- the list: dragging slides into order, and keys

      var lifted = null;
      list.addEventListener("pointerdown", function (e) { var b = e.target.closest(".egd-sl-thumb"); if (b && !e.button) lifted = { n: +b.getAttribute("data-n"), y: e.clientY }; });
      function onDrop(e) {
        if (lifted === null) return;
        var from = lifted;
        lifted = null;
        if (Math.abs(e.clientY - from.y) < 12 || !el.isConnected) return;
        var under = document.elementFromPoint(e.clientX, e.clientY), b = under && under.closest ? under.closest(".egd-sl-thumb") : null;
        if (b && list.contains(b)) move(from.n, +b.getAttribute("data-n"));
      }
      window.addEventListener("pointerup", onDrop);
      list.addEventListener("keydown", function (e) {
        var d = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0;
        if (d) { e.preventDefault(); if (e.ctrlKey || e.metaKey) move(at, at + d); else go(at + d); }
        else if (e.key === "Delete") { e.preventDefault(); remove(); }
        else return;
        if (list.children[at]) list.children[at].focus();
      });

      // ---------------------------------------------------------------- the slideshow

      function start(n) {
        show = { at: n, black: false, presenter: !!ctx.scenario.projector, over: false };
        menu = null; drawPop();
        if (document.activeElement && el.contains(document.activeElement)) document.activeElement.blur();
        sel = null; drawTools();
        ctx.emit("show.start", { at: n + 1, presenter: show.presenter });
        drawShow(true);
      }
      function next() {
        if (show.black) { black(); return; }
        if (show.over) { end(); return; }
        if (show.at === deck.slides.length - 1) { show.over = true; ctx.say(w("show_over")); } else show.at++;
        ctx.emit("show.go", { at: show.at + 1, back: false, over: show.over });
        drawShow();
      }
      function prev() {
        if (show.black) { black(); return; }
        if (show.over) show.over = false; else if (show.at > 0) show.at--; else return;
        ctx.emit("show.go", { at: show.at + 1, back: true, over: false });
        drawShow();
      }
      function black() { show.black = !show.black; ctx.emit("show.black", { on: show.black }); drawShow(); }
      function end() {
        var n = show.at;
        show = null; at = n; sel = null;
        ctx.cover(null);
        draw(); ctx.emit("show.end", { at: n + 1 }); ctx.render();
      }
      var showBox = null;
      function drawShow(first) {
        if (!show) return;
        if (first || !showBox) {
          showBox = h("div", { "class": "egd-sl-show", tabindex: "0", role: "region", "aria-label": w("show"), "data-target": "show" });
          showBox.addEventListener("keydown", function (e) {
            if (!show) return;
            var k = e.key;
            if (e.target.closest("button") && (k === "Enter" || k === " ")) return;       // the button's own click
            if (k === "ArrowRight" || k === "ArrowDown" || k === "PageDown" || k === " " || k === "Enter") next();
            else if (k === "ArrowLeft" || k === "ArrowUp" || k === "PageUp" || k === "Backspace") prev();
            else if (k === "Escape") end();
            else if (k.toLowerCase() === "b") black();
            else return;
            e.preventDefault(); e.stopPropagation();
          });
          ctx.cover(showBox);
          showBox.focus();
        }
        var s = deck.slides[show.at], had = showBox.contains(document.activeElement) && document.activeElement.getAttribute("data-target");
        showBox.innerHTML = "";
        showBox.className = "egd-sl-show" + (show.presenter ? " egd-sl-presenter" : "");
        var W = showBox.clientWidth || 700, H = showBox.clientHeight || 400;
        function screen(width) {
          var inside = show.black ? null : show.over ? h("p", { "class": "egd-sl-over", text: w("show_over") }) : slideEl(s, width, false);
          var b = h("div", { "class": "egd-sl-screen", "data-target": "show-screen", style: "width:" + width + "px;height:" + width * 9 / 16 + "px" }, [inside]);
          b.addEventListener("click", next);
          return b;
        }
        if (!show.presenter) showBox.appendChild(h("div", { "class": "egd-sl-stage" }, [screen(Math.floor(Math.min(W, (H - 48) * 16 / 9)))]));
        else {
          var after = deck.slides[show.at + 1];
          showBox.appendChild(h("div", { "class": "egd-sl-pv" }, [
            h("div", { "class": "egd-sl-pvleft" }, [h("h3", { text: w("on_projector") }), screen(Math.floor(Math.min(W * 0.56, (H - 110) * 16 / 9)))]),
            h("div", { "class": "egd-sl-pvright" }, [h("h3", { text: w("next_slide") }), after ? slideEl(after, Math.floor(Math.min(W * 0.28, 190)), false) : h("p", { text: w("last_slide") }),
              h("h3", { text: w("your_notes") }), h("p", { "class": "egd-sl-pvnotes", "data-target": "show-notes", text: s.notes || w("no_notes") })])]));
        }
        function b(target, label, icon, run) { return h("button", { type: "button", "class": "egd-sl-ctl", "data-target": target, "aria-label": label, title: label, html: icon, onclick: run }); }
        showBox.appendChild(h("div", { "class": "egd-sl-bar" }, [b("show-back", w("back"), D.icon("arrow_back"), prev), h("span", { role: "status", text: (show.at + 1) + " / " + deck.slides.length }),
          b("show-next", w("next"), D.icon("arrow_forward"), next), b("show-black", w("black"), '<span class="egd-sl-b">B</span>', black), b("show-end", w("end"), D.icon("close"), end)]));
        var same = had && showBox.querySelector('[data-target="' + had + '"]');
        if (same) same.focus(); else if (had) showBox.focus();
        ctx.render();
      }

      // ---------------------------------------------------------------- files (as Faya Writer does)

      function pbtn(target, label, run, main) { return h("button", { type: "button", "class": "egd-w-pbtn" + (main ? " egd-main" : ""), "data-target": target, text: label, onclick: run }); }
      function openPanel(p) { panel = panel === p && p !== "save" ? null : p; menu = null; drawPop(); drawPanel(); drawTools(); ctx.render(); var f = side.querySelector("input"); if (f) f.focus(); }
      function closePanel() { panel = null; saveAs = null; drawPanel(); drawTools(); ctx.render(); }
      function drawPanel() {
        side.innerHTML = ""; side.hidden = !panel;
        if (!panel) return;
        if (panel === "picture") {
          side.appendChild(h("h3", { text: w("picture_from") }));
          var pics = fs.exists("Pictures") ? fs.list("Pictures").filter(function (it) { var n = fs.get(it.path); return n && n.type === "image" && P[n.art]; }) : [];
          if (!pics.length) side.appendChild(h("p", { text: w("no_pictures") }));
          pics.forEach(function (it) {
            side.appendChild(h("button", { type: "button", "class": "egd-w-pbtn egd-sl-choice", "data-target": "p-picture:" + it.name, onclick: function () { addPicture(it.name, fs.get(it.path).art); } },
              [h("span", { "class": "egd-sl-small", html: P[fs.get(it.path).art] }), h("span", { text: it.name })]));
          });
          side.appendChild(pbtn("p-picture-close", t("devices.pc.cancel"), closePanel));
          return;
        }
        if (panel === "open") {
          side.appendChild(h("h3", { text: w("open_title") }));
          var docs = fs.list("Documents").filter(function (it) { var n = fs.get(it.path); return n && n.type === "doc" && (n.format === "odp" || n.format === "pptx"); });
          if (!docs.length) side.appendChild(h("p", { text: w("none") }));
          docs.forEach(function (it) { side.appendChild(pbtn("p-open:" + it.path, it.name, function () { load(it.path); closePanel(); })); });
          side.appendChild(pbtn("p-open-close", t("devices.pc.cancel"), closePanel));
          return;
        }
        var name = h("input", { type: "text", "class": "egd-pc-input", "data-target": "p-save-name", value: saveAs.name, "aria-label": w("file_name"), autocomplete: "off", spellcheck: "false" });
        name.addEventListener("input", function () { saveAs.name = name.value; });
        name.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); finishSave(); } });
        side.appendChild(h("h3", { text: saveAs.format === "pdf" ? w("export_pdf") : isImage(saveAs.format) ? w("export_images") : w("save_as") }));
        side.appendChild(h("label", { "class": "egd-pc-field" }, [h("span", { text: w("file_name") }), name]));
        side.appendChild(h("p", { "class": "egd-w-where", text: t("devices.writer.saves_in") }));
        if (saveAs.format !== "pdf") {
          var types = h("div", { "class": "egd-w-types", role: "radiogroup", "aria-label": w("file_type") });
          (isImage(saveAs.format) ? ["png", "jpg"] : ["odp", "pptx"]).forEach(function (f) {
            types.appendChild(h("button", { type: "button", role: "radio", "aria-checked": saveAs.format === f ? "true" : "false", "class": "egd-w-type" + (saveAs.format === f ? " egd-on" : ""),
              "data-target": "p-type:" + f, text: w("type_" + f), onclick: function () { saveAs.format = f; drawPanel(); ctx.render(); } }));
          });
          side.appendChild(h("span", { "class": "egd-w-label", text: w("file_type") }));
          side.appendChild(types);
        }
        if (isImage(saveAs.format)) {
          var which = h("div", { "class": "egd-w-types", role: "radiogroup", "aria-label": w("which") });
          [["this", false], ["all", true]].forEach(function (x) {
            which.appendChild(h("button", { type: "button", role: "radio", "aria-checked": saveAs.all === x[1] ? "true" : "false", "class": "egd-w-type" + (saveAs.all === x[1] ? " egd-on" : ""),
              "data-target": "p-which:" + x[0], text: w(x[0] + (x[1] ? "_slides" : "_slide")), onclick: function () { saveAs.all = x[1]; drawPanel(); ctx.render(); } }));
          });
          side.appendChild(h("span", { "class": "egd-w-label", text: w("which") }));
          side.appendChild(which);
        }
        if (saveAs.error) side.appendChild(h("p", { "class": "egd-pc-error", text: t(saveAs.error) }));
        side.appendChild(h("div", { "class": "egd-w-prow" }, [pbtn("p-save-cancel", t("devices.pc.cancel"), closePanel), pbtn("p-save-ok", saveAs.format === "pdf" || isImage(saveAs.format) ? t("devices.writer.export") : w("save"), finishSave, true)]));
      }
      function stem(p) { return fs.base(p).replace(/\.(odp|pptx|pdf)$/i, ""); }
      function name() { return path ? fs.base(path) : w("untitled"); }
      function dirty() { return snapshot() !== saved; }
      function set(d) {
        deck = { theme: d && THEMES[d.theme] ? d.theme : "white", slides: (d && d.slides && d.slides.length ? d.slides : [blank("title")]).map(full) };
        at = 0; sel = null; undo = []; redo = []; typing = null; saved = snapshot();
      }
      function load(p) {
        var n = p ? fs.get(p) : null;
        if (n && n.type === "doc" && (n.format === "odp" || n.format === "pptx")) { path = p; format = n.format; set(n.deck); ctx.emit("slides.open", { path: p }); }
        else { path = null; format = null; set(args && args.deck); if (args && args.at) at = Math.min(args.at, deck.slides.length) - 1; }
        changed();
      }
      function fresh() {
        var run = function () { path = null; format = null; set(null); ctx.emit("slides.new"); changed(); };
        if (!dirty()) { run(); return; }
        unsaved(run);
      }
      function unsaved(then) {
        ctx.dialog({ text: t("devices.notes.unsaved", { name: name() }), buttons: [{ label: t("devices.pc.cancel"), target: "dialog:cancel" },
          { label: t("devices.notes.dont_save"), target: "dialog:dont-save", run: function () { saved = snapshot(); then(); } },
          { label: w("save"), target: "dialog:save", main: true, run: function () { save(false); } }] });
      }
      function save(as) {
        if (!as && path && format && fs.exists(path)) { write(fs.parent(path), fs.base(path), format, false); return; }
        startSave(format || "odp");
      }
      function startSave(f) { saveAs = { name: path ? stem(path) : "", format: f, error: null }; openPanel("save"); }
      function finishSave() {
        var n = String(saveAs.name || "").trim(), whole = n + "." + saveAs.format;
        var bad = n ? fs.badName("Documents", whole) : "devices.files.name_empty";
        if (bad && !(bad === "devices.files.name_taken" && fs.find("Documents", whole))) { saveAs.error = bad; drawPanel(); ctx.render(); return; }
        if (!fs.exists("Documents")) fs.makePath("Documents");
        var f = saveAs.format, all = saveAs.all;
        if (isImage(f)) { panel = null; saveAs = null; drawPanel(); images(n, f, all); return; }
        panel = null; saveAs = null; drawPanel();
        write("Documents", whole, f, true);
      }
      function isImage(f) { return f === "png" || f === "jpg"; }
      // A slide as a picture (its words, and its drawing), for the photo viewer.
      function pictureOf(s) {
        var th = THEMES[deck.theme], esc = function (x) { return String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;"); };
        var lines = s.layout === "title" ? [s.sub] : s.layout === "content" ? s.body.map(function (x) { return "• " + x; }) : [];
        return '<svg viewBox="0 0 320 180" role="img" aria-label="' + esc(s.title).replace(/"/g, "&quot;") + '"><rect width="320" height="180" fill="' + th[0] + '"/><text x="20" y="' + (s.layout === "title" ? 85 : 38) + '" font-size="22" font-weight="700" fill="' + th[2] + '">' + esc(s.title) + "</text>" +
          lines.filter(Boolean).map(function (x, i) { return '<text x="24" y="' + ((s.layout === "title" ? 115 : 70) + i * 24) + '" font-size="15" fill="' + th[1] + '">' + esc(x) + "</text>"; }).join("") + "</svg>";
      }
      // Images: one slide is one file; all of them go in a folder of their own.
      function images(n, f, all) {
        var folder = all ? "Documents/" + n : "Documents";
        if (!fs.exists(folder)) fs.makePath(folder);
        (all ? deck.slides : [now()]).forEach(function (s, i) { fs.put(folder, (all ? w("image_name", { n: i + 1 }) : n) + "." + f, { type: "image", svg: pictureOf(s) }); });
        ctx.say(t("devices.writer.exported", { name: all ? n : n + "." + f }));
        ctx.emit("slides.images", { format: f, all: all, count: all ? deck.slides.length : 1, folder: folder });
        changed();
      }
      // What printing and a PDF get: a page for each slide.
      function pages() { return deck.slides.map(function (s) { return [s.title].concat(s.layout === "title" ? [s.sub] : s.layout === "content" ? s.body.map(function (x) { return "• " + x; }) : []).filter(Boolean).join("\n"); }); }
      function printable() { return { name: name(), pages: pages() }; }
      function write(folder, fname, f, as) {
        var p = fs.put(folder, fname, f === "pdf" ? { type: "pdf", pages: pages() } : { type: "doc", format: f, deck: copy(deck), text: "" });
        if (f !== "pdf") { path = p; format = f; saved = snapshot(); }
        ctx.say(t(f === "pdf" ? "devices.writer.exported" : "devices.writer.saved", { name: fname }));
        ctx.emit("slides.save", { path: p, format: f, name: fname, as: as });
        changed();
      }

      try { document.execCommand("defaultParagraphSeparator", false, "p"); } catch (e) { /* old browsers: their own */ }
      load(args && args.path);
      // The slide fits its window, as the window gets bigger or smaller.
      if (window.ResizeObserver) new window.ResizeObserver(function () {
        if (!el.isConnected || deskWidth() === wide || drag) return;
        wide = deskWidth();
        var one = desk.firstChild.style;
        one.width = wide + "px"; one.height = wide * 9 / 16 + "px"; one.fontSize = wide / 100 + "px";
        drawList();
        ctx.render();
      }).observe(desk);

      // The program's own keys. The computer's keyboard (scenario.keyboard) asks for them first; without it, they come here.
      function keys(e, ctrl, low) {
        if (show) return false;
        if (low === "F5") { start(e.shiftKey ? at : 0); return true; }
        if (ctrl && low === "s") { save(false); return true; }
        if (ctrl && low === "z") { doUndo(); return true; }
        if (ctrl && low === "y") { doRedo(); return true; }
        if (ctrl && low === "m") { add(); return true; }
        if (ctrl && low === "b" && textBox()) { style("bold", !isBold(now(), textBox())); return true; }
        return false;
      }
      el.addEventListener("keydown", function (e) {
        if (keys(e, e.ctrlKey || e.metaKey, e.key.length === 1 ? e.key.toLowerCase() : e.key)) { e.preventDefault(); e.stopPropagation(); }
      });

      return {
        el: el,
        show: function (a) { if (a && a.path && a.path !== path) load(a.path); },
        title: function () { return (dirty() ? "• " : "") + name() + " – " + t("devices.app.slides"); },
        printable: printable,
        redraw: function () { notes.setAttribute("aria-label", w("notes")); notes.placeholder = w("notes_hint"); draw(); drawPanel(); if (show) drawShow(); },
        keys: keys,
        close: function () {
          if (!dirty()) return true;
          unsaved(ctx.closeMe);
          return false;
        },
        state: function () {
          return { path: path, name: name(), format: format, dirty: dirty(), at: at + 1, count: deck.slides.length, box: sel, menu: menu, panel: panel,
            saving: saveAs ? { name: saveAs.name, format: saveAs.format, all: !!saveAs.all } : null, theme: deck.theme, unit: desk.firstChild ? desk.firstChild.clientWidth / 100 : 4,
            slides: deck.slides.map(function (s) {
              var o = { layout: s.layout, title: s.title.trim(), sub: s.sub.trim(), body: s.body.map(function (x) { return x.trim(); }).filter(Boolean), notes: s.notes, sizes: {}, colors: {}, bolds: {}, aligns: {},
                        pictures: s.pictures.map(function (p) { return { name: p.name, x: p.x, y: p.y, w: p.w, h: p.h }; }) };
              LAYOUTS[s.layout].forEach(function (k) { o.sizes[k] = sizeOf(s, k); o.colors[k] = styleOf(s, k).color || null; o.bolds[k] = isBold(s, k); o.aligns[k] = alignOf(s, k); });
              return o;
            }),
            show: show ? { at: show.at + 1, black: show.black, presenter: show.presenter, over: show.over } : null };
        }
      };
    }
  });
})();
