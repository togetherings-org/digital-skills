/*
  Edugame Devices: a calendar, on both devices (after everyday.js). One month, as in June with Monday the 14th today.

  scenario.calendar = { month: "June", days: 30, first: 1 (the 1st's weekday, 0 = Monday), today: 14, people: ["Ama"],
    shared: [{ name, edit }], events: [{ id, title, day, time: "09:00", repeat: "none" | "daily" | "weekly", remind: "none" | "10m" |
    "1h" | "1d" }], at: the day shown }.
  Events: calendar.day {day}, calendar.save {id, title, day, time, repeat, remind, isNew}, calendar.delete {id, title}, calendar.share
  {who, edit}, calendar.unshare {who}.
  Targets: day:<n>, cal-event:<id>, cal-new, cal-title, cal-time, cal-day-less, cal-day-more, cal-repeat:<r>, cal-remind:<r>, cal-save, cal-cancel,
  cal-delete, cal-share, cal-who:<name>, cal-can:<see|edit>, cal-share-ok, cal-unshare:<name>.
  state(): { view: "month" | "form" | "share", at, form: null or { id, title, day, time, repeat, remind }, events, shared, who, can }.
*/
(function () {
  "use strict";
  var D = window.EdugameDevices;
  D.everyday({ id: "calendar", icon: "calendar", color: "#a3361f", width: 470, height: 480, make: function (ui, ctx) {
    var h = ctx.h, t = ctx.t, s = ctx.scenario.calendar || {}, days = s.days || 30, first = s.first === undefined ? 1 : s.first, today = s.today || 14;
    var list = (s.events || []).map(function (e) { var x = {}; Object.keys(e).forEach(function (k) { x[k] = e[k]; }); x.repeat = x.repeat || "none"; x.remind = x.remind || "none"; return x; });
    var shared = (s.shared || []).slice(), at = s.at || today, view = "month", form = null, error = null, who = null, can = "see", made = 0;
    var short = t("devices.cal.short").split(","), long = t("devices.cal.long").split(",");
    function weekday(n) { return (first + n - 1) % 7; }
    function dayWords(n) { return t("devices.cal.date", { weekday: long[weekday(n)], day: n, month: s.month || t("devices.cal.june") }); }
    function on(n) {
      return list.filter(function (e) { return e.day === n || (n > e.day && (e.repeat === "daily" || (e.repeat === "weekly" && (n - e.day) % 7 === 0))); })
        .sort(function (a, b) { return a.time < b.time ? -1 : 1; });
    }
    function save() {
      var time = D.timeOf(form.time), title = form.title.trim();
      if (!title) error = t("devices.cal.no_title"); else if (!time) error = t("devices.cal.no_time"); else error = null;
      if (error) { ui.redraw(); ctx.emit("calendar.refused"); return; }
      var isNew = !form.id, e = { id: form.id || "new-" + (++made), title: title, day: form.day, time: D.timeWords(time), repeat: form.repeat, remind: form.remind };
      list = list.filter(function (x) { return x.id !== e.id; }).concat([e]);
      at = e.day; form = null; view = "month"; ui.redraw(true);
      ctx.say(t("devices.cal.saved", { title: title }));
      ctx.emit("calendar.save", { id: e.id, title: title, day: e.day, time: e.time, repeat: e.repeat, remind: e.remind, isNew: isNew });
    }
    function edit(e) { form = e ? { id: e.id, title: e.title, day: e.day, time: e.time, repeat: e.repeat, remind: e.remind } : { id: null, title: "", day: at, time: "", repeat: "none", remind: "none" }; error = null; view = "form"; ui.redraw(true); ctx.emit("calendar.form", { id: form.id }); }
    function drawMonth() {
      ui.add([h("div", { "class": "egd-ev-head" }, [ui.title(s.month || t("devices.cal.june")), ui.btn("cal-share", t("devices.cal.share"), function () { view = "share"; who = null; can = "see"; ui.redraw(true); ctx.emit("calendar.sharing"); }, { icon: "share" })])]);
      var cells = short.map(function (d) { return h("span", { "class": "egd-cal-dow", "aria-hidden": "true", text: d }); });
      for (var i = 0; i < first; i++) cells.push(h("span", {}));
      for (var n = 1; n <= days; n++) (function (n) {
        var ev = on(n);
        cells.push(h("button", { type: "button", "class": "egd-cal-day" + (n === today ? " egd-cal-today" : ""), "data-target": "day:" + n, "aria-pressed": String(n === at), "aria-label": dayWords(n) + (n === today ? ", " + t("devices.cal.today") : "") + (ev.length ? ": " + ev.map(function (e) { return e.title; }).join(", ") : ""),
          onclick: function () { at = n; ui.redraw(); ctx.emit("calendar.day", { day: n }); } }, [h("span", { text: String(n) }), h("span", { "class": "egd-cal-dots" }, ev.slice(0, 3).map(function () { return h("i", {}); }))]));
      })(n);
      ui.add([h("div", { "class": "egd-cal-grid" }, cells), h("h3", { text: dayWords(at) })]);
      var ev = on(at);
      ui.add(ev.length ? h("div", { "class": "egd-vault-list egd-ev-list" }, ev.map(function (e) {
        var more = [e.repeat !== "none" ? t("devices.cal.r_" + e.repeat) : "", e.remind !== "none" ? t("devices.cal.remind") + ": " + t("devices.cal.m_" + e.remind) : ""].filter(Boolean).join(" · ");
        return h("button", { type: "button", "data-target": "cal-event:" + e.id, onclick: function () { edit(e); } }, [h("strong", { text: e.time + "  " + e.title }), more ? h("span", { text: more }) : null]);
      })) : ui.text(t("devices.cal.nothing"), "egd-ev-quiet"));
      ui.add(ui.btn("cal-new", t("devices.cal.new"), function () { edit(null); }, { main: true, icon: "plus" }));
    }
    function drawForm() {
      function pick(name) { return function (v) { form[name] = v; ui.redraw(); ctx.emit("form.change", { name: name }); }; }
      function step(d) { return function () { form.day = Math.max(1, Math.min(days, form.day + d)); pick("day")(form.day); }; }
      ui.add([ui.title(t(form.id ? "devices.cal.edit" : "devices.cal.new")), ui.box("cal-title", t("devices.cal.title"), form.title, function (v) { form.title = v; }, save),
        h("div", { "class": "egd-ev-choose", role: "group", "aria-label": t("devices.cal.day") }, [h("strong", { "aria-hidden": "true", text: t("devices.cal.day") }), h("div", { "class": "egd-ev-row" }, [
          ui.btn("cal-day-less", "−", step(-1), { label: t("devices.cal.day_before") }), h("span", { "class": "egd-ev-day", role: "status", text: dayWords(form.day) }), ui.btn("cal-day-more", "+", step(1), { label: t("devices.cal.day_after") })])]),
        ui.box("cal-time", t("devices.cal.time"), form.time, function (v) { form.time = v; }, save, { hint: "09:00" }),
        ui.choose("cal-repeat", t("devices.cal.repeat"), ["none", "daily", "weekly"].map(function (r) { return [r, t("devices.cal.r_" + r)]; }), form.repeat, pick("repeat")),
        ui.choose("cal-remind", t("devices.cal.remind"), ["none", "10m", "1h", "1d"].map(function (r) { return [r, t("devices.cal.m_" + r)]; }), form.remind, pick("remind")),
        ui.error(error),
        ui.row([ui.btn("cal-save", t("devices.cal.save"), save, { main: true }), ui.btn("cal-cancel", t("devices.pc.cancel"), function () { form = null; view = "month"; ui.redraw(true); ctx.emit("calendar.cancel"); }),
          form.id ? ui.btn("cal-delete", t("devices.cal.delete"), function () { var x = form; list = list.filter(function (e) { return e.id !== x.id; }); form = null; view = "month"; ui.redraw(true); ctx.emit("calendar.delete", { id: x.id, title: x.title }); }) : null])]);
    }
    function drawShare() {
      ui.add([ui.title(t("devices.cal.share_title")),
        shared.length ? h("div", { "class": "egd-ev-list" }, shared.map(function (p) { return h("div", { "class": "egd-protect-item" }, [h("div", {}, [h("strong", { text: p.name }), h("span", { text: t(p.edit ? "devices.cal.can_edit" : "devices.cal.can_see") })]),
          ui.btn("cal-unshare:" + p.name, t("devices.cal.unshare"), function () { shared = shared.filter(function (x) { return x.name !== p.name; }); ui.redraw(); ctx.emit("calendar.unshare", { who: p.name }); })]); })) : ui.text(t("devices.cal.only_you"), "egd-ev-quiet"),
        ui.choose("cal-who", t("devices.cal.with"), (s.people || []).filter(function (p) { return !shared.some(function (x) { return x.name === p; }); }).map(function (p) { return [p, p]; }), who, function (p) { who = p; error = null; ui.redraw(); ctx.emit("form.change", { name: "who" }); }),
        ui.choose("cal-can", t("devices.cal.may"), [["see", t("devices.cal.can_see")], ["edit", t("devices.cal.can_edit")]], can, function (c) { can = c; ui.redraw(); ctx.emit("form.change", { name: "can" }); }),
        ui.error(error),
        ui.row([ui.btn("cal-share-ok", t("devices.cal.share"), function () {
          if (!who) { error = t("devices.cal.no_who"); ui.redraw(); return; }
          var x = { name: who, edit: can === "edit" }; shared.push(x); who = null; ui.redraw(); ctx.emit("calendar.share", { who: x.name, edit: x.edit });
        }, { main: true }), ui.btn("cal-cancel", t("devices.cal.back"), function () { view = "month"; error = null; ui.redraw(true); ctx.emit("calendar.cancel"); })])]);
    }
    return {
      draw: function () { if (view === "form") drawForm(); else if (view === "share") drawShare(); else drawMonth(); },
      back: function () { if (view === "month") return false; view = "month"; form = null; ui.redraw(true); return true; },
      state: function () { return { view: view, at: at, form: form ? { id: form.id, title: form.title, day: form.day, time: form.time, repeat: form.repeat, remind: form.remind } : null, events: list.map(function (e) { return { id: e.id, title: e.title, day: e.day, time: e.time, repeat: e.repeat, remind: e.remind }; }), shared: shared.slice(), who: who, can: can }; }
    };
  } });
})();
