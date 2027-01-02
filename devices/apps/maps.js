/*
  Edugame Devices: Faya Maps, a made-up map app, on both devices (after everyday.js), and Faya Walks, another app drawn from
  the same map (a place added in one is in the other, as with apps that use OpenStreetMap). The town is the scenario's.

  scenario.maps = { name: "Kola Town", size: 12 (MB, for the offline map), scale: metres for each unit,
    nodes: { id: [x, y] } (the map is 300 by 300), roads: [{ name, path: [node ids], foot: true (a footpath: walking only) }], river: an SVG path,
    places: [{ id, name, kind: "market" | "clinic" | "bus" | "library" | "school" | "water" | "shop", at: node, area, hours, about, far: km (in another
    town: in the search, not on this map) }], me: node, offline: true (no internet), saved: true (this town's map is on the device), people: ["Ama"],
    sharing: null or { who, time }, walks: true (Faya Walks is there too), show: id (a place already open) }.
  Events: maps.search {text, found}, maps.place {id, app}, maps.route {id, mode, far}, maps.go {id, mode}, maps.save {name}, maps.share {who, time},
  maps.unshare {who}, maps.add {name, kind}.
  Targets: maps-text, maps-find, maps-result:<id>, maps-pin:<id>, maps-close, maps-route, maps-mode:<walk|drive>, maps-start, maps-save,
  maps-share, maps-who:<name>, maps-time:<15m|1h|always>, maps-share-ok, maps-unshare, maps-new, maps-kind:<kind>, maps-name, maps-add, maps-cancel;
  in Faya Walks, walks-pin:<id> and walks-close.
  state(): { view: "map" | "place" | "route" | "share" | "add", text, found, place, mode, going, saved, offline, who, time, sharing, kind, name }.
*/
(function () {
  "use strict";
  var D = window.EdugameDevices, KINDS = { market: "basket", clinic: "clinic", bus: "bus", library: "book", school: "school", water: "drop", shop: "store" };
  function dist(a, b) { return Math.sqrt((a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1])); }
  // The shortest way from one node to another: { length, legs: [{ name, length, turn: null | "left" | "right" | "on" }], path: [node ids] }.
  D.mapRoute = function (m, from, to, mode) {
    var next = {}, best = {}, came = {}, todo = Object.keys(m.nodes), path = [], legs = [];
    m.roads.forEach(function (r) {
      if (r.foot && mode !== "walk") return;
      for (var i = 1; i < r.path.length; i++) { var a = r.path[i - 1], b = r.path[i]; (next[a] = next[a] || []).push([b, r.name]); (next[b] = next[b] || []).push([a, r.name]); }
    });
    best[from] = 0;
    while (todo.length) {
      todo.sort(function (a, b) { return (best[a] === undefined ? 1e9 : best[a]) - (best[b] === undefined ? 1e9 : best[b]); });
      var n = todo.shift();
      if (best[n] === undefined) break;
      (next[n] || []).forEach(function (e) { var d = best[n] + dist(m.nodes[n], m.nodes[e[0]]); if (best[e[0]] === undefined || d < best[e[0]] - 1e-9) { best[e[0]] = d; came[e[0]] = [n, e[1]]; } });
    }
    if (best[to] === undefined) return null;
    for (var at = to; at; at = came[at] && came[at][0]) path.unshift(at);
    for (var i = 1; i < path.length; i++) {
      var name = came[path[i]][1], d = dist(m.nodes[path[i - 1]], m.nodes[path[i]]), turn = null, last = legs[legs.length - 1];
      if (i > 1) { var p = m.nodes[path[i - 2]], q = m.nodes[path[i - 1]], r = m.nodes[path[i]], c = (q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0]); turn = Math.abs(c) < 0.25 * dist(p, q) * d ? "on" : c > 0 ? "right" : "left"; }
      if (last && last.name === name && (turn === "on" || (m.roads.filter(function (x) { return x.name === name; })[0] || {}).foot)) last.length += d; else legs.push({ name: name, length: d, turn: turn });
    }
    return { length: best[to] * (m.scale || 5), legs: legs.map(function (l) { return { name: l.name, length: l.length * (m.scale || 5), turn: l.turn }; }), path: path };
  };

  function make(walks) {
    return function (ui, ctx) {
      var h = ctx.h, t = ctx.t, m = ctx.scenario.maps, view = m.show ? "place" : "map", place = m.show || null, text = "", found = null, mode = "walk", going = false, error = null, who = null, time = null, kind = null, name = "";
      if (!m.copied) { m.copied = true; m.places = m.places.slice(); }
      var pre = walks ? "walks" : "maps";
      function get(id) { return m.places.filter(function (p) { return p.id === id; })[0]; }
      function blank() { return m.offline && !m.saved; }
      function length(x) { return x >= 1000 ? t("devices.maps.km", { n: (Math.round(x / 100) / 10).toString().replace(".", t("devices.calc.point")) }) : t("devices.maps.m", { n: Math.round(x / 10) * 10 }); }
      function minutes(r) { return Math.max(1, Math.round(r.length / (mode === "walk" ? 80 : 400))); }
      function open(id) { place = id; view = "place"; going = false; found = null; ui.redraw(true); ctx.emit("maps.place", { id: id, app: pre }); }
      function home() { view = "map"; place = null; found = null; going = false; error = null; ui.redraw(true); ctx.emit("maps.home"); }
      function find() {
        var q = D.plain(text);
        if (blank()) { error = t("devices.maps.needs_net"); found = null; }
        else { error = null; found = q ? m.places.filter(function (p) { return !p.added && (D.plain(p.name).indexOf(q) >= 0 || D.plain(t("devices.maps.k_" + p.kind)).indexOf(q) >= 0); }).map(function (p) { return p.id; }) : null; }
        ui.redraw(); ctx.emit("maps.search", { text: text, found: found || [] });
      }
      function drawMap(route) {
        var box = h("div", { "class": "egd-map" + (walks ? " egd-map-walks" : "") + (blank() ? " egd-map-blank" : "") + (view === "map" ? "" : " egd-map-small"), role: "group", "aria-label": t("devices.maps.map", { name: m.name }) });
        function line(ids, cls) { return '<polyline class="' + cls + '" points="' + ids.map(function (n) { return m.nodes[n].join(","); }).join(" ") + '"/>'; }
        if (!blank()) {
          var names = m.roads.filter(function (r) { return !r.foot; }).map(function (r) {
            var a = m.nodes[r.path[0]], b = m.nodes[r.path[1]], up = Math.abs(a[0] - b[0]) < Math.abs(a[1] - b[1]), x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2;
            return '<text x="' + x + '" y="' + (y + 3) + '"' + (up ? ' transform="rotate(-90 ' + x + " " + y + ')"' : "") + ">" + String(r.name).replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</text>";
          }).join("");
          box.appendChild(h("div", { "class": "egd-map-art", "aria-hidden": "true", html: '<svg viewBox="0 0 300 300">' + (m.river ? '<path class="egd-map-river" d="' + m.river + '"/>' : "") +
            m.roads.map(function (r) { return r.foot ? line(r.path, "egd-map-foot") : line(r.path, "egd-map-edge"); }).join("") + m.roads.map(function (r) { return r.foot ? "" : line(r.path, "egd-map-road"); }).join("") + (route ? line(route.path, "egd-map-route") : "") + names + "</svg>" }));
          m.places.forEach(function (p) {
            if (p.far) return;
            var n = m.nodes[p.at];
            box.appendChild(h("button", { type: "button", "class": "egd-map-pin" + (p.id === place ? " egd-on" : ""), "data-target": pre + "-pin:" + p.id, "aria-label": p.name, title: p.name, style: "left:" + n[0] / 3 + "%;top:" + n[1] / 3 + "%", onclick: function () { open(p.id); } }, [ui.icon(KINDS[p.kind] || "pin")]));
          });
        } else box.appendChild(h("p", { "class": "egd-map-none", text: t("devices.maps.blank") }));
        var me = m.nodes[m.me];
        box.appendChild(h("span", { "class": "egd-map-me", role: "img", "aria-label": t("devices.maps.you"), style: "left:" + me[0] / 3 + "%;top:" + me[1] / 3 + "%" }));
        return box;
      }
      function drawPlace() {
        var p = get(place);
        ui.add(h("div", { "class": "egd-map-card" }, [h("div", { "class": "egd-ev-head" }, [ui.title(p.name), ui.btn(pre + "-close", "", home, { icon: "close", label: t("devices.maps.close") })]),
          ui.text(t("devices.maps.k_" + p.kind) + " · " + (p.area || m.name), "egd-ev-quiet"), p.hours ? ui.note("clock", p.hours) : null, p.about ? ui.text(p.about) : null, p.added ? ui.note("check", t("devices.maps.from_map")) : null,
          walks ? null : ui.btn("maps-route", t("devices.maps.directions"), function () { view = "route"; ui.redraw(true); ctx.emit("maps.route", { id: p.id, mode: mode, far: !!p.far }); }, { main: true, icon: "route" })]));
      }
      function drawRoute(r) {
        var p = get(place);
        ui.add([h("div", { "class": "egd-ev-head" }, [ui.title(t("devices.maps.to", { name: p.name })), ui.btn("maps-close", "", home, { icon: "close", label: t("devices.maps.close") })]),
          ui.choose("maps-mode", t("devices.maps.how"), [["walk", t("devices.maps.walk")], ["drive", t("devices.maps.drive")]], mode, function (x) { mode = x; going = false; ui.redraw(); ctx.emit("maps.route", { id: p.id, mode: mode, far: !!p.far }); })]);
        if (p.far) { ui.add([h("p", { "class": "egd-map-sum", text: length(p.far * 1000) + " · " + (p.area || "") }), ui.note("warning", t("devices.maps.far"))]); return; }
        ui.add([h("p", { "class": "egd-map-sum", text: t("devices.maps.minutes", { n: minutes(r) }) + " · " + length(r.length) }),
          h("ol", { "class": "egd-map-steps" }, r.legs.map(function (l) { return h("li", { text: t("devices.maps.turn_" + (l.turn || "start"), { road: l.name, length: length(l.length) }) }); }).concat([h("li", { text: t("devices.maps.arrive", { name: p.name }) })])),
          going ? ui.note("volume", t("devices.maps.going")) : ui.btn("maps-start", t("devices.maps.start"), function () { going = true; ui.redraw(); ctx.emit("maps.go", { id: p.id, mode: mode }); }, { main: true, icon: "route" })]);
      }
      function drawShare() {
        ui.add(ui.title(t("devices.maps.share")));
        if (m.sharing) { ui.add([ui.note("warning", t("devices.maps.sees", { who: m.sharing.who, time: t("devices.maps.t_" + m.sharing.time) })), ui.row([ui.btn("maps-unshare", t("devices.maps.unshare"), function () { var x = m.sharing; m.sharing = null; ui.redraw(); ctx.emit("maps.unshare", { who: x.who }); }, { main: true }), ui.btn("maps-cancel", t("devices.cal.back"), home)])]); return; }
        ui.add([ui.choose("maps-who", t("devices.maps.who"), (m.people || []).map(function (p) { return [p, p]; }), who, function (p) { who = p; ui.redraw(); ctx.emit("form.change", { name: "who" }); }),
          ui.choose("maps-time", t("devices.maps.long"), ["15m", "1h", "always"].map(function (x) { return [x, t("devices.maps.t_" + x)]; }), time, function (x) { time = x; ui.redraw(); ctx.emit("form.change", { name: "time" }); }), ui.error(error),
          ui.row([ui.btn("maps-share-ok", t("devices.maps.share"), function () {
            if (!who || !time) { error = t("devices.maps.choose_both"); ui.redraw(); return; }
            error = null; m.sharing = { who: who, time: time }; ui.redraw(); ctx.emit("maps.share", { who: who, time: time });
          }, { main: true }), ui.btn("maps-cancel", t("devices.pc.cancel"), home)])]);
      }
      function drawAdd() {
        ui.add([ui.title(t("devices.maps.new")), ui.note("pin", t("devices.maps.here")), ui.choose("maps-kind", t("devices.maps.kind"), ["school", "clinic", "shop", "water"].map(function (k) { return [k, t("devices.maps.k_" + k)]; }), kind, function (k) { kind = k; ui.redraw(); ctx.emit("form.change", { name: "kind" }); }),
          ui.box("maps-name", t("devices.maps.name"), name, function (v) { name = v; }, add), ui.error(error), ui.row([ui.btn("maps-add", t("devices.maps.add"), add, { main: true }), ui.btn("maps-cancel", t("devices.pc.cancel"), home)])]);
      }
      function add() {
        if (!kind || !name.trim()) { error = t("devices.maps.add_both"); ui.redraw(); return; }
        var p = { id: "added-" + m.places.length, name: name.trim(), kind: kind, at: m.me, added: true };
        m.places.push(p); error = null; name = ""; var k = kind; kind = null; place = p.id; view = "place"; ui.redraw(true);
        ctx.emit("maps.add", { name: p.name, kind: k });
      }
      return {
        draw: function () {
          if (view === "share" && !walks) { drawShare(); return; }
          if (view === "add" && !walks) { drawAdd(); return; }
          if (m.offline) ui.add(ui.note("wifi_off", t("devices.maps.offline")));
          if (walks) { ui.add([view === "place" ? null : ui.title(t("devices.app.walks")), drawMap(null)]); if (view === "place") drawPlace(); else ui.add(ui.text(t("devices.maps.same_map"), "egd-ev-quiet")); return; }
          if (m.sharing) ui.add(h("div", { "class": "egd-ev-note" }, [ui.icon("pin"), h("span", { text: t("devices.maps.sees", { who: m.sharing.who, time: t("devices.maps.t_" + m.sharing.time) }) })]));
          if (view === "map") ui.add([h("h2", { "class": "egd-ev-hidden", tabindex: "-1", "data-focus": true, text: t("devices.app.maps") }), h("div", { "class": "egd-map-search" }, [ui.box("maps-text", t("devices.maps.search"), text, function (v) { text = v; }, find), ui.btn("maps-find", "", find, { main: true, icon: "search", label: t("devices.weather.find") })]), ui.error(error)]);
          if (found) { ui.add(found.length ? h("div", { "class": "egd-vault-list egd-ev-list" }, found.map(function (id) { var p = get(id); return h("button", { type: "button", "data-target": "maps-result:" + id, onclick: function () { open(id); } }, [h("strong", { text: p.name }), h("span", { text: (p.area || m.name) + " · " + length(p.far ? p.far * 1000 : D.mapRoute(m, m.me, p.at, "walk").length) })]); })) : ui.text(t("devices.maps.none"), "egd-ev-quiet")); return; }
          var p = place && get(place), r = view === "route" && p && !p.far ? D.mapRoute(m, m.me, p.at, mode) : null;
          if (!(p && p.far)) ui.add(drawMap(r));
          if (view === "place") drawPlace();
          else if (view === "route") drawRoute(r);
          else ui.add(ui.row([m.saved ? ui.note("check", t("devices.maps.saved", { name: m.name })) : ui.btn("maps-save", t("devices.maps.save", { size: D.size(m.size || 12, t) }), function () { if (m.offline) { error = t("devices.maps.needs_net"); ui.redraw(); return; } m.saved = true; ui.redraw(); ctx.say(t("devices.maps.saved", { name: m.name })); ctx.emit("maps.save", { name: m.name }); }, { icon: "download" }),
            ui.btn("maps-share", t("devices.maps.share"), function () { view = "share"; who = null; time = null; ui.redraw(true); ctx.emit("maps.sharing"); }, { icon: "share" }), ui.btn("maps-new", t("devices.maps.new"), function () { view = "add"; kind = null; name = ""; error = null; ui.redraw(true); ctx.emit("maps.adding"); }, { icon: "plus" })]));
        },
        back: function () { if (view === "map" && !found) return false; home(); return true; },
        state: function () { return { view: view, text: text, found: found, place: place, mode: mode, going: going, saved: !!m.saved, offline: !!m.offline, who: who, time: time, sharing: m.sharing || null, kind: kind, name: name, added: m.places.filter(function (p) { return p.added; }).map(function (p) { return { id: p.id, name: p.name, kind: p.kind }; }) }; }
      };
    };
  }
  D.everyday({ id: "maps", icon: "pin", color: "#1f6b3a", width: 480, height: 490, make: make(false) });
  D.everyday({ id: "walks", icon: "route", color: "#8a4b12", width: 420, height: 440, make: make(true) });
})();
