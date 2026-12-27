/*
  Edugame Devices: a workbench, for lessons about hardware. Cables to plug into a computer and a monitor, mains
  plugs and sockets, a phone's charging port and SIM tray, and a computer's parts to put in.

    var bench = EdugameDevices.bench(element, { t: words, scenario: {...} });
    bench.on(function (event, state) { ... });
    bench.highlight(function (state) { return "thing:keyboard"; });     // "Show me": a ring round what to use
    bench.reset(scenario);

  scenario = {
    units: [{ id: "pc", name: "devices.bench.u_pc", places: ["pc-power", "usb1", "hdmi"] }, ...],   // what's on it
    things: ["keyboard", "mouse"],         // what's on the bench to put somewhere
    placed: { "mon-hdmi": "monitor-cable" },   // already in place
    types: { "phone-port": "micro-b" },    // a place of another type than usual (the phone's port)
    labels: true,                          // the names of the places (false for "find the ..." tasks)
    powerNeeds: ["pc-power", "mon-power"], // what the power button needs, to start
    tray: false                            // the phone's SIM tray, out or in
  }

  A thing goes in a place by dragging it there, or by tapping it and then the place (keys: Enter on each). Tapping a
  place that has something in it takes it out again. Only what's done counts, never how. A unit with `when: place`
  shows once something is in that place (the cooler's mount, once the CPU is in); a place's `when` works the same.

  Some places take a tool (tool: true: a cloth, a brush): it does its job, and comes back to the bench. Some take many
  things (many: true: e-waste, the trash). A button with `did` is pressed once (turn off and unplug), and a place's
  `needs` is a button to press first. state().done lists the places and buttons done, and state().sorted what went where.

  Events: bench.press {place} (a button with `did`), bench.pick {thing}, bench.put {thing, place, type}, bench.miss {thing, place, why}, bench.remove {thing,
  place}, bench.tap {place} (an empty place tapped with nothing in hand), bench.power {ok, missing}, bench.ground,
  tray.open, tray.close. state() is { selected, placed: { place: thing }, things: [on the bench], tray, power,
  grounded }. Targets: thing:<id>, place:<id>.

  Plain JavaScript for old phones: no libraries. Words come from opts.t, keys "devices.bench.*".
*/
(function () {
  "use strict";
  var D = window.EdugameDevices = window.EdugameDevices || {};
  var h = D.h;
  function copy(v) { return v === undefined ? v : JSON.parse(JSON.stringify(v)); }

  // Places: what goes in them (a type, or several), their drawing, and their name (devices.bench.p_<name>).
  var PLACES = {
    "pc-power": { type: "power-iec", art: "power-iec", word: "p_power" },
    ps2: { type: "ps2", art: "ps2", word: "p_ps2" },
    usb1: { type: "usb-a", art: "usb-a", word: "p_usb_a" },
    usb2: { type: "usb-a", art: "usb-a", word: "p_usb_a" },
    usb3: { type: "usb-a", art: "usb-a-blue", word: "p_usb_a3" },
    usb4: { type: "usb-a", art: "usb-a-blue", word: "p_usb_a3" },
    usbc: { type: "usb-c", art: "usb-c", word: "p_usb_c" },
    ethernet: { type: "ethernet", art: "ethernet", word: "p_ethernet" },
    hdmi: { type: "hdmi", art: "hdmi", word: "p_hdmi" },
    dp: { type: "dp", art: "dp", word: "p_dp" },
    vga: { type: "vga", art: "vga", word: "p_vga" },
    dvi: { type: "dvi", art: "dvi", word: "p_dvi" },
    serial: { type: "serial", art: "serial", word: "p_serial" },
    "audio-out": { type: "audio", art: "audio-green", word: "p_audio_out" },
    "audio-in": { type: "audio", art: "audio-blue", word: "p_audio_in" },
    mic: { type: "audio", art: "audio-pink", word: "p_mic" },
    "power-button": { button: true, word: "p_power_button" },
    "mon-power": { type: "power-iec", art: "power-iec", word: "p_power" },
    "mon-hdmi": { type: "hdmi", art: "hdmi", word: "p_hdmi" },
    "mon-vga": { type: "vga", art: "vga", word: "p_vga" },
    "printer-usb": { type: "usb-b", art: "usb-b", word: "p_usb_b" },
    "laptop-usbc": { type: "usb-c", art: "usb-c", word: "p_usb_c" },
    // the phone
    "phone-port": { type: "usb-c", art: "usb-c", word: "p_phone_port" },
    "sim-hole": { type: "sim-tool", word: "p_sim_hole", spot: true },
    "tray-sim": { type: "sim", word: "p_tray_sim", when: "tray" },
    "tray-sd": { type: ["sd", "sim"], word: "p_tray_sd", when: "tray" },
    "tray-close": { button: true, word: "p_tray_close", when: "tray" },
    // mains sockets: each takes its own plug, and a universal one takes them all
    "socket-g": { type: "plug-g", art: "socket-g", word: "p_socket_g", wrong: { "plug-c": "need_adapter", "plug-a": "need_adapter", "plug-d": "need_adapter" } },
    "socket-c": { type: "plug-c", art: "socket-c", word: "p_socket_c", wrong: { "plug-g": "need_adapter", "plug-a": "need_adapter", "plug-d": "need_adapter" } },
    "socket-d": { type: "plug-d", art: "socket-d", word: "p_socket_d", wrong: { "plug-g": "need_adapter", "plug-a": "need_adapter", "plug-c": "need_adapter" } },
    "socket-universal": { type: ["plug-a", "plug-c", "plug-g", "plug-d"], art: "socket-universal", word: "p_socket_universal" },
    // inside a computer
    ground: { button: true, word: "p_ground" },
    "cpu-socket": { type: "cpu", word: "p_cpu_socket", spot: true },
    "cooler-mount": { type: "cooler", word: "p_cooler_mount", when: "cpu-socket", spot: true, first: "cpu_first" },
    ram1: { type: "ram", word: "p_ram_slot", spot: true },
    ram2: { type: "ram", word: "p_ram_slot", spot: true },
    m2: { type: "nvme", word: "p_m2", spot: true },
    pcie: { type: "gpu", word: "p_pcie", spot: true },
    "psu-bay": { type: "psu", word: "p_psu_bay", spot: true },
    "drive-bay": { type: ["hdd", "ssd"], word: "p_drive_bay", spot: true },
    "board-power": { type: "psu-cables", word: "p_board_power", when: "psu-bay", spot: true, first: "psu_first" },
    // looking after devices: turning off, cleaning, a good place to charge, and e-waste
    "turn-off": { button: true, word: "p_turn_off", did: "turned_off" },
    "dirty-screen": { type: "cloth", art: "screen-dirty", clean: "screen-clean", word: "p_dirty_screen", tool: true, did: "wiped", needs: "turn-off",
      wrong: { spray: "no_spray", pin: "no_metal", brush: "use_cloth" } },
    "dusty-port": { type: "brush", art: "port-dusty", clean: "usb-c", word: "p_dusty_port", tool: true, did: "brushed", needs: "turn-off",
      wrong: { spray: "no_spray", pin: "no_metal", cloth: "use_brush" } },
    "dusty-vents": { type: "brush", art: "vents-dusty", clean: "vents-clean", word: "p_dusty_vents", tool: true, did: "brushed", needs: "turn-off",
      wrong: { spray: "no_spray", pin: "no_metal", cloth: "use_brush" } },
    "spot-window": { type: "nothing", art: "sunny-window", word: "p_spot_window", spot: true, wrong: { phone: "too_sunny" } },
    "spot-bed": { type: "nothing", art: "pillow", word: "p_spot_bed", spot: true, wrong: { phone: "too_warm" } },
    "spot-table": { type: "phone", art: "table", word: "p_spot_table", spot: true },
    collection: { type: "ewaste", art: "collection", word: "p_collection", many: true, did: "sorted", wrong: { rubbish: "not_ewaste" } },
    "trash-can": { type: "rubbish", art: "trash-can", word: "p_trash_can", many: true, did: "sorted", wrong: { ewaste: "never_trash" } }
  };
  // Things: their type (what places take them), drawing, and name (devices.bench.t_<name>); an adapter `gives`
  // new places of its own once it's in.
  var THINGS = {
    keyboard: { type: "usb-a", art: "keyboard" },
    mouse: { type: "usb-a", art: "mouse" },
    speakers: { type: "audio", art: "speakers" },
    "monitor-cable": { type: "hdmi", art: "cable-hdmi" },
    "vga-cable": { type: "vga", art: "cable-vga" },
    "network-cable": { type: "ethernet", art: "cable-ethernet" },
    "pc-power-cable": { type: "power-iec", art: "cable-power-iec" },
    "mon-power-cable": { type: "power-iec", art: "cable-power-iec" },
    "printer-b": { type: "usb-b", art: "cable-usb-b" },
    "printer-a": { type: "usb-a", art: "cable-usb-a" },
    "usb-drive": { type: "usb-a", art: "usb-drive" },
    "cable-usb-c": { type: "usb-c", art: "cable-usb-c" },
    "cable-micro": { type: "micro-b", art: "cable-micro-b" },
    "cable-lightning": { type: "lightning", art: "cable-lightning" },
    "sim-tool": { type: "sim-tool", art: "sim-tool" },
    sim: { type: "sim", art: "sim" },
    "sd-card": { type: "sd", art: "sd-card" },
    otg: { type: "usb-c", art: "otg", gives: [{ id: "otg-port", type: "usb-a", art: "usb-a", word: "p_otg_port" }] },
    "charger-c": { type: "plug-c", art: "plug-c" },
    "charger-g": { type: "plug-g", art: "plug-g" },
    "fan-a": { type: "plug-a", art: "plug-a" },
    "radio-d": { type: "plug-d", art: "plug-d" },
    "adapter-c-g": { type: "plug-g", art: "adapter-c-g", gives: [{ id: "adapter-socket", type: "plug-c", art: "socket-c", word: "p_adapter_socket" }] },
    "power-strip": { type: "plug-g", art: "power-strip", gives: [
      { id: "strip-1", type: "plug-g", art: "socket-g", word: "p_strip" }, { id: "strip-2", type: "plug-g", art: "socket-g", word: "p_strip" }] },
    "power-bank": { type: "usb-c", art: "power-bank" },
    cpu: { type: "cpu", art: "cpu" },
    cooler: { type: "cooler", art: "cooler" },
    "ram-1": { type: "ram", art: "ram" },
    "ram-2": { type: "ram", art: "ram" },
    nvme: { type: "nvme", art: "nvme" },
    ssd: { type: "ssd", art: "ssd" },
    hdd: { type: "hdd", art: "hdd" },
    gpu: { type: "gpu", art: "gpu" },
    psu: { type: "psu", art: "psu" },
    "psu-cables": { type: "psu-cables", art: "psu-cables" },
    cloth: { type: "cloth", art: "cloth" },
    brush: { type: "brush", art: "brush" },
    spray: { type: "spray", art: "spray" },
    pin: { type: "pin", art: "pin" },
    "charging-phone": { type: "phone", art: "charging-phone" },
    "old-phone": { type: "ewaste", art: "old-phone" },
    "old-battery": { type: "ewaste", art: "old-battery" },
    "old-charger": { type: "ewaste", art: "charger" },
    "torn-box": { type: "rubbish", art: "torn-box" }
  };
  function word(id) { return id.replace(/-/g, "_").replace(/_\d$/, ""); }

  D.bench = function (el, opts) {
    var t = opts.t || function (k) { return k; };
    var root = h("div", { "class": "egd-bench" });
    el.innerHTML = "";
    el.appendChild(root);
    var listeners = [], hint = null, sc, st, extra;    // extra: places given by adapters, by id
    var live = h("p", { "class": "egd-bench-say", "aria-live": "polite", "data-target": "bench-say" });

    function place(id) {
      var p = PLACES[id] || extra[id];
      if (!p) return null;
      if (sc.types && sc.types[id]) { p = copy(p); p.type = sc.types[id]; p.art = sc.types[id]; }
      return p;
    }
    function accepts(p, type) { return [].concat(p.type || []).indexOf(type) >= 0; }
    function shown(p) { return !p.when || (p.when === "tray" ? st.tray : !!st.placed[p.when]); }
    function name(id) { var p = place(id); return t("devices.bench." + p.word); }
    function thingName(id) { return t("devices.bench.t_" + word(id)); }

    function state() {
      return { selected: st.selected, placed: copy(st.placed), things: st.things.slice(), tray: st.tray, power: st.power,
               grounded: st.grounded, message: st.message, done: Object.keys(st.done), sorted: copy(st.sorted) };
    }
    function emit(type, detail) {
      var e = detail || {};
      e.type = type;
      var s = state();
      listeners.slice().forEach(function (fn) { fn(e, s); });
      glow();
    }
    function say(key, vars) {
      st.message = key;
      live.textContent = "";
      var text = t("devices.bench." + key, vars);
      setTimeout(function () { live.textContent = text; }, 30);
    }

    // ---------------------------------------------------------------- doing things

    function pick(id) {
      if (st.things.indexOf(id) < 0) return;
      st.selected = st.selected === id ? null : id;
      draw();
      if (st.selected) { say("holding", { thing: thingName(id) }); emit("bench.pick", { thing: id }); }
    }
    function put(thingId, placeId) {
      var p = place(placeId), th = THINGS[thingId];
      if (!p || !th || st.things.indexOf(thingId) < 0) return;
      var why = null;
      if (p.button) why = "not_here";
      else if (p.needs && inScene(p.needs) && !st.done[p.needs]) why = "off_first";
      else if (st.placed[placeId]) why = "taken";
      else if (!accepts(p, th.type)) {
        why = p.wrong && p.wrong[th.type] ? p.wrong[th.type] : "no_fit";
        // It goes in a place that isn't there yet: say what goes first.
        Object.keys(PLACES).forEach(function (id) {
          var q = PLACES[id];
          if (q.first && !shown(q) && accepts(q, th.type) && inScene(id)) why = q.first;
        });
      }
      if (why) {
        st.selected = thingId;
        draw();
        say(why, { thing: thingName(thingId), place: name(placeId) });
        emit("bench.miss", { thing: thingId, place: placeId, why: why });
        return;
      }
      if (p.tool || p.many) {
        st.selected = null;
        if (p.tool) st.done[placeId] = true;
        else { st.things.splice(st.things.indexOf(thingId), 1); st.sorted[thingId] = placeId; }
        draw();
        say(p.did, { thing: thingName(thingId), place: name(placeId) });
        emit("bench.put", { thing: thingId, place: placeId, type: th.type });
        return;
      }
      st.placed[placeId] = thingId;
      st.things.splice(st.things.indexOf(thingId), 1);
      st.selected = null;
      (th.gives || []).forEach(function (g) { extra[g.id] = { type: g.type, art: g.art, word: g.word, on: placeId, by: thingId }; });
      // The SIM tool opens the tray, and comes back out.
      if (thingId === "sim-tool" && placeId === "sim-hole") {
        delete st.placed[placeId];
        st.things.push(thingId);
        st.tray = true;
        draw();
        say("tray_out");
        emit("bench.put", { thing: thingId, place: placeId, type: th.type });
        emit("tray.open");
        return;
      }
      draw();
      say("put", { thing: thingName(thingId), place: name(placeId) });
      emit("bench.put", { thing: thingId, place: placeId, type: th.type });
    }
    function takeOut(placeId) {
      var thingId = st.placed[placeId], th = THINGS[thingId];
      var busy = (th.gives || []).filter(function (g) { return st.placed[g.id]; })[0];
      if (busy) { say("unplug_first", { thing: thingName(st.placed[busy.id]) }); return; }
      (th.gives || []).forEach(function (g) { delete extra[g.id]; });
      delete st.placed[placeId];
      st.things.push(thingId);
      st.selected = thingId;
      st.power = false;
      draw();
      say("took_out", { thing: thingName(thingId) });
      emit("bench.remove", { thing: thingId, place: placeId });
    }
    function tapPlace(placeId) {
      var p = place(placeId);
      if (p.button) return press(placeId);
      if (st.selected) return put(st.selected, placeId);
      if (st.placed[placeId]) return takeOut(placeId);
      say("this_is", { place: name(placeId) });
      emit("bench.tap", { place: placeId });
    }
    function press(id) {
      if (id === "tray-close") {
        st.tray = false;
        draw();
        say(st.placed["tray-sim"] || st.placed["tray-sd"] ? "tray_in" : "tray_in_empty");
        emit("tray.close", { sim: !!st.placed["tray-sim"], sd: !!st.placed["tray-sd"] });
        return;
      }
      if (id === "ground") {
        st.grounded = true;
        draw();
        say("grounded");
        emit("bench.ground");
        return;
      }
      var pressed = place(id);
      if (pressed.did) {
        st.done[id] = true;
        draw();
        say(pressed.did);
        emit("bench.press", { place: id });
        return;
      }
      if (id === "power-button") {
        var missing = (sc.powerNeeds || []).filter(function (p) { return !st.placed[p]; });
        st.power = !missing.length;
        draw();
        say(st.power ? "power_on" : "power_nothing");
        emit("bench.power", { ok: st.power, missing: missing });
      }
    }
    function inScene(id) {
      return (sc.units || []).some(function (u) { return u.places.indexOf(id) >= 0; });
    }

    // ---------------------------------------------------------------- drawing

    function draw() {
      root.innerHTML = "";
      var area = h("div", { "class": "egd-bench-units" });
      (sc.units || []).forEach(function (u) {
        if (u.when && !(u.when === "tray" ? st.tray : st.placed[u.when])) return;
        var box = h("section", { "class": "egd-bench-unit egd-unit-" + u.id, "aria-label": t(u.name) }, [h("h3", { text: t(u.name) })]);
        var row = h("div", { "class": "egd-bench-places" });
        u.places.forEach(function (id) {
          var p = place(id);
          if (!p || !shown(p)) return;
          row.appendChild(placeButton(id, p));
          // Places an adapter gives come right after it.
          Object.keys(extra).forEach(function (x) { if (extra[x].on === id) row.appendChild(placeButton(x, extra[x])); });
        });
        if (u.id === "monitor" || u.screen) row.appendChild(h("div", { "class": "egd-bench-screen" + (st.power ? " egd-on" : ""), "data-target": "screen",
          text: st.power ? "Faya OS" : "" }));
        box.appendChild(row);
        area.appendChild(box);
      });
      root.appendChild(area);
      var tray = h("section", { "class": "egd-bench-tray", "aria-label": t("devices.bench.on_bench") }, [h("h3", { text: t("devices.bench.on_bench") })]);
      var list = h("div", { "class": "egd-bench-things" });
      st.things.forEach(function (id) { list.appendChild(thingButton(id)); });
      if (!st.things.length) list.appendChild(h("p", { "class": "egd-bench-empty", text: t("devices.bench.nothing_left") }));
      tray.appendChild(list);
      root.appendChild(tray);
      root.appendChild(live);
      glow();
    }
    var count = 0;
    function placeButton(id, p) {
      var thing = st.placed[id], labels = sc.labels !== false;
      count++;
      var label = labels || p.button ? t("devices.bench." + p.word) : t("devices.bench.place_n", { n: Object.keys(PLACES).indexOf(id) + 1 });
      var kids = [];
      if (p.button) kids.push(h("span", { "class": "egd-bench-knob", "aria-hidden": "true" }));
      else kids.push(h("span", { "class": "egd-bench-art", html: D.art(thing ? THINGS[thing].art : st.done[id] && p.clean || p.art || "") }));
      if (labels || p.button) kids.push(h("span", { "class": "egd-bench-name", text: label }));
      return h("button", { type: "button", "class": "egd-bench-place" + (thing || st.done[id] ? " egd-full" : "") + (p.button ? " egd-button" : "") + (p.spot ? " egd-spot" : "") +
        (st.selected ? " egd-ready" : ""), "data-place": id, "data-target": "place:" + id,
        "aria-label": thing ? t("devices.bench.place_with", { place: label, thing: thingName(thing) }) : label,
        onclick: function () { tapPlace(id); } }, kids);
    }
    function thingButton(id) {
      var on = st.selected === id;
      var b = h("button", { type: "button", "class": "egd-bench-thing" + (on ? " egd-on" : ""), "data-thing": id, "data-target": "thing:" + id,
        "aria-pressed": on ? "true" : "false" },
        [h("span", { "class": "egd-bench-art", html: D.art(THINGS[id].art) }), h("span", { "class": "egd-bench-name", text: thingName(id) })]);
      dragFrom(b, id);
      return b;
    }

    // Dragging a thing onto a place; a tap without moving picks it up instead.
    function dragFrom(b, id) {
      var start = null, ghost = null, moved = false;
      b.addEventListener("pointerdown", function (e) {
        if (e.button !== 0) return;
        start = { x: e.clientX, y: e.clientY };
        moved = false;
        if (b.setPointerCapture) try { b.setPointerCapture(e.pointerId); } catch (err) { /* old browsers */ }
      });
      b.addEventListener("pointermove", function (e) {
        if (!start) return;
        if (!moved && Math.abs(e.clientX - start.x) + Math.abs(e.clientY - start.y) < 8) return;
        if (!moved) {
          moved = true;
          ghost = h("div", { "class": "egd-bench-ghost", html: D.art(THINGS[id].art) });
          root.appendChild(ghost);
        }
        var r = root.getBoundingClientRect();
        ghost.style.left = (e.clientX - r.left - 24) + "px";
        ghost.style.top = (e.clientY - r.top - 24) + "px";
        e.preventDefault();
      });
      function end(e) {
        if (!start) return;
        start = null;
        if (!moved) return;
        if (ghost && ghost.parentNode) ghost.parentNode.removeChild(ghost);
        ghost = null;
        var under = document.elementFromPoint(e.clientX, e.clientY);
        var target = under && under.closest ? under.closest("[data-place]") : null;
        b.setAttribute("data-dragged", "1");
        if (target && root.contains(target)) put(id, target.getAttribute("data-place"));
      }
      b.addEventListener("pointerup", end);
      b.addEventListener("pointercancel", function () { start = null; if (ghost && ghost.parentNode) ghost.parentNode.removeChild(ghost); ghost = null; });
      b.addEventListener("click", function () {
        if (b.getAttribute("data-dragged")) { b.removeAttribute("data-dragged"); return; }
        pick(id);
      });
    }

    function glow() {
      Array.prototype.forEach.call(root.querySelectorAll(".egd-glow"), function (x) { x.classList.remove("egd-glow"); });
      if (!hint) return;
      var target = typeof hint === "function" ? hint(state()) : hint;
      if (target && typeof target === "object") target = target.target;
      if (!target) return;
      var x = root.querySelector('[data-target="' + String(target).replace(/"/g, '\\"') + '"]');
      if (x) { x.classList.add("egd-glow"); if (x.scrollIntoView) x.scrollIntoView({ block: "nearest" }); }
    }

    function reset(scenario) {
      sc = copy(scenario || {});
      extra = {};
      st = { selected: null, placed: copy(sc.placed || {}), things: (sc.things || []).slice(), tray: !!sc.tray, power: false, grounded: false, message: null, done: {}, sorted: {} };
      Object.keys(st.placed).forEach(function (p) {
        (THINGS[st.placed[p]].gives || []).forEach(function (g) { extra[g.id] = { type: g.type, art: g.art, word: g.word, on: p, by: st.placed[p] }; });
      });
      root.className = "egd-bench" + (sc.dark ? " egd-dark" : "");
      live.textContent = "";
      draw();
      return api;
    }

    var api = {
      el: root,
      on: function (fn) { listeners.push(fn); return api; },
      off: function (fn) { listeners = listeners.filter(function (f) { return f !== fn; }); return api; },
      state: state,
      reset: reset,
      highlight: function (target) { hint = target || null; glow(); return api; },
      set: function (key, value) { if (key === "dark") root.classList.toggle("egd-dark", !!value); return api; },
      refresh: function () { draw(); return api; },
      destroy: function () { listeners = []; if (root.parentNode) root.parentNode.removeChild(root); }
    };
    reset(opts.scenario);
    return api;
  };
  D.bench.places = PLACES;
  D.bench.things = THINGS;
})();
