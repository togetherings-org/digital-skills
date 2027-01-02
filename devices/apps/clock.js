/*
  Edugame Devices: the clock, with alarms and timers, on both devices (after everyday.js). Every phone has it.

  scenario.clock = { alarms: [{ id, time: "06:00", days: [0-6, 0 = Monday], on, label }], tab: "alarm" | "timer" }.
  Events: alarm.save {id, time, days, label}, alarm.set {id, on}, alarm.delete {id}, timer.start {minutes}, timer.stop, timer.done.
  Targets: clock-tab:<alarm|timer>, alarm-on:<id>, alarm-new, alarm-time, alarm-day:<0-6>, alarm-save, alarm-cancel, alarm-delete:<id>, timer-minutes,
  timer-start, timer-pause, timer-stop.
  state(): { tab, form: null or { time, days }, alarms, minutes: the box, timer: null or { minutes, left: seconds, paused } }.
*/
(function () {
  "use strict";
  var D = window.EdugameDevices;
  D.everyday({ id: "clock", icon: "clock", color: "#3949ab", width: 400, height: 420, always: true, make: function (ui, ctx) {
    var h = ctx.h, t = ctx.t, s = ctx.scenario.clock || {}, tab = s.tab || "alarm", form = null, error = null, minutes = "", timer = null, tick = null, made = 0;
    var alarms = (s.alarms || []).map(function (a) { return { id: a.id, time: a.time, days: (a.days || []).slice(), on: a.on !== false, label: a.label || "" }; });
    var short = t("devices.cal.short").split(","), long = t("devices.cal.long").split(",");
    function daysWords(d) { return !d.length ? t("devices.clock.once") : d.length === 7 ? t("devices.clock.every_day") : d.slice().sort().map(function (n) { return short[n]; }).join(", "); }
    function left() { return timer.paused ? timer.left : Math.max(0, Math.round((timer.end - Date.now()) / 1000)); }
    function leftWords() { var n = left(), m = Math.floor(n / 60), x = n % 60; return m + ":" + (x < 10 ? "0" : "") + x; }
    function run() {
      clearInterval(tick);
      tick = setInterval(function () {
        if (!timer || !ui.el.isConnected || (ctx.live && !ctx.live())) { clearInterval(tick); return; }
        var b = ui.el.querySelector(".egd-clock-left"); if (b) b.textContent = leftWords();
        if (!timer.paused && !left()) { clearInterval(tick); var m = timer.minutes; timer = null; ctx.say(t("devices.clock.done")); ui.redraw(); ctx.emit("timer.done", { minutes: m }); }
      }, 500);
    }
    function save() {
      var time = D.timeOf(form.time);
      if (!time) { error = t("devices.cal.no_time"); ui.redraw(); return; }
      var a = { id: "new-" + (++made), time: D.timeWords(time), days: form.days.slice().sort(), on: true, label: "" };
      alarms.push(a); form = null; error = null; ui.redraw(true); ctx.emit("alarm.save", { id: a.id, time: a.time, days: a.days });
    }
    function start() {
      var n = parseFloat(String(minutes).replace(",", "."));
      if (!(n > 0 && n <= 600)) { error = t("devices.clock.no_minutes"); ui.redraw(); return; }
      error = null; timer = { minutes: n, end: Date.now() + n * 60000, left: n * 60, paused: false }; run(); ui.redraw(true); ctx.emit("timer.start", { minutes: n });
    }
    function drawAlarms() {
      if (form) {
        ui.add([ui.title(t("devices.clock.new_alarm")), ui.box("alarm-time", t("devices.cal.time"), form.time, function (v) { form.time = v; }, save, { hint: "06:00" }),
          h("div", { "class": "egd-ev-choose", role: "group", "aria-label": t("devices.clock.days") }, [h("strong", { "aria-hidden": "true", text: t("devices.clock.days") }), h("div", { "class": "egd-ev-row egd-clock-days" }, short.map(function (d, n) {
            return h("button", { type: "button", "class": "egd-ev-chip", "data-target": "alarm-day:" + n, "aria-label": long[n], "aria-pressed": String(form.days.indexOf(n) >= 0), text: d, onclick: function () { var i = form.days.indexOf(n); if (i < 0) form.days.push(n); else form.days.splice(i, 1); ui.redraw(); ctx.emit("form.change", { name: "days" }); } });
          }))]), ui.text(daysWords(form.days), "egd-ev-quiet"), ui.error(error), ui.row([ui.btn("alarm-save", t("devices.cal.save"), save, { main: true }), ui.btn("alarm-cancel", t("devices.pc.cancel"), function () { form = null; error = null; ui.redraw(true); ctx.emit("alarm.cancel"); })])]);
        return;
      }
      ui.add(ui.title(t("devices.clock.alarm")));
      if (!alarms.length) ui.add(ui.text(t("devices.clock.no_alarms"), "egd-ev-quiet"));
      alarms.forEach(function (a) {
        ui.add(h("div", { "class": "egd-protect-item egd-clock-alarm" + (a.on ? "" : " egd-clock-off") }, [h("div", {}, [h("strong", { "class": "egd-clock-time", text: a.time }), h("span", { text: (a.label ? a.label + " · " : "") + daysWords(a.days) })]),
          ui.btn("alarm-on:" + a.id, t(a.on ? "devices.clock.on" : "devices.clock.off"), function () { a.on = !a.on; ui.redraw(); ctx.emit("alarm.set", { id: a.id, on: a.on }); }, { pressed: a.on, main: a.on, label: a.time + " " + t("devices.clock.alarm") }),
          ui.btn("alarm-delete:" + a.id, "", function () { alarms.splice(alarms.indexOf(a), 1); ui.redraw(); ctx.emit("alarm.delete", { id: a.id }); }, { icon: "bin", label: t("devices.cal.delete") + " " + a.time })]));
      });
      ui.add(ui.btn("alarm-new", t("devices.clock.new_alarm"), function () { form = { time: "", days: [] }; ui.redraw(true); ctx.emit("alarm.form"); }, { main: true, icon: "plus" }));
    }
    function drawTimer() {
      ui.add(ui.title(t("devices.clock.timer")));
      if (!timer) { ui.add([ui.box("timer-minutes", t("devices.clock.minutes"), minutes, function (v) { minutes = v; }, start, { hint: "10" }), ui.error(error), ui.btn("timer-start", t("devices.clock.start"), start, { main: true })]); return; }
      ui.add([h("p", { "class": "egd-clock-left", role: "timer", text: leftWords() }), ui.row([ui.btn("timer-pause", t(timer.paused ? "devices.clock.go_on" : "devices.clock.pause"), function () {
        if (timer.paused) { timer.end = Date.now() + timer.left * 1000; timer.paused = false; } else { timer.left = left(); timer.paused = true; } ui.redraw(); ctx.emit("timer.pause", { on: timer.paused }); }),
        ui.btn("timer-stop", t("devices.clock.stop"), function () { timer = null; clearInterval(tick); ui.redraw(true); ctx.emit("timer.stop"); })])]);
    }
    return {
      draw: function () { ui.add(ui.tabs([["alarm", t("devices.clock.alarm"), "bell"], ["timer", t("devices.clock.timer"), "clock"]], tab, function (x) { tab = x; form = null; error = null; ui.redraw(); ctx.emit("clock.tab", { tab: x }); })); if (tab === "timer") drawTimer(); else drawAlarms(); },
      back: function () { if (!form) return false; form = null; ui.redraw(true); return true; },
      close: function () { clearInterval(tick); },
      state: function () { return { tab: tab, form: form ? { time: form.time, days: form.days.slice() } : null, alarms: alarms.map(function (a) { return { id: a.id, time: a.time, days: a.days.slice(), on: a.on }; }), minutes: minutes, timer: timer ? { minutes: timer.minutes, left: left(), paused: timer.paused } : null }; }
    };
  } });
})();
