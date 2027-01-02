/*
  Edugame Devices: a weather app, on both devices (after everyday.js). Its forecasts are the scenario's.

  scenario.weather = { asks: true (asks for the location first), place: id (the one shown), here: id (the one at the device's location),
    places: [{ id, name, area, days: [{ name, sky: "sun" | "cloud" | "rain" | "storm", high, low, rain: 60, wind: 12, hours: [{ time, sky, temp, rain }] }] }] }.
  Events: weather.location {allow}, weather.place {id, how: "typed" | "location"}, weather.day {n}, weather.change.
  Targets: weather-allow, weather-deny, weather-town, weather-find, weather-place:<id>, weather-change, weather-day:<n>.
  state(): { view: "ask" | "find" | "place", place, day, typed, found: [ids] }.
*/
(function () {
  "use strict";
  var D = window.EdugameDevices, SKY = { sun: "sun", cloud: "cloud", rain: "rain", storm: "storm" };
  D.everyday({ id: "weather", icon: "weather", color: "#0b6a94", width: 460, height: 460, make: function (ui, ctx) {
    var h = ctx.h, t = ctx.t, s = ctx.scenario.weather || {}, places = s.places || [], place = s.place || null, view = place ? "place" : s.asks ? "ask" : "find", day = 0, typed = "", found = null;
    function get(id) { return places.filter(function (p) { return p.id === id; })[0]; }
    function go(id, how) { place = id; view = "place"; day = 0; ui.redraw(true); ctx.emit("weather.place", { id: id, how: how }); }
    function find() { var q = D.plain(typed); found = q ? places.filter(function (p) { return D.plain(p.name).indexOf(q) === 0; }).map(function (p) { return p.id; }) : null; ui.redraw(); ctx.emit("weather.find", { found: found || [] }); }
    function rain(n) { return h("span", { "class": "egd-weather-rain" }, [ui.icon("drop"), h("span", { text: t("devices.weather.percent", { n: n }) }), h("span", { "class": "egd-ev-hidden", text: " " + t("devices.weather.rain") })]); }
    return {
      draw: function () {
        if (view === "ask") {
          ui.add([ui.title(t("devices.app.weather")), ui.note("pin", t("devices.weather.ask")), ui.row([ui.btn("weather-allow", t("devices.weather.allow"), function () { ctx.emit("weather.location", { allow: true }); go(s.here, "location"); }), ui.btn("weather-deny", t("devices.weather.deny"), function () { view = "find"; ui.redraw(true); ctx.emit("weather.location", { allow: false }); })])]);
          return;
        }
        if (view === "find") {
          ui.add([ui.title(t("devices.weather.which")), ui.box("weather-town", t("devices.weather.town"), typed, function (v) { typed = v; }, find), ui.btn("weather-find", t("devices.weather.find"), find, { main: true, icon: "search" })]);
          if (found) ui.add(found.length ? h("div", { "class": "egd-vault-list egd-ev-list" }, found.map(function (id) { var p = get(id); return h("button", { type: "button", "data-target": "weather-place:" + id, onclick: function () { go(id, "typed"); } }, [h("strong", { text: p.name }), h("span", { text: p.area })]); })) : ui.text(t("devices.weather.none"), "egd-ev-quiet"));
          return;
        }
        var p = get(place), d = p.days[day];
        ui.add([h("div", { "class": "egd-ev-head" }, [ui.title(p.name), ui.btn("weather-change", t("devices.weather.change"), function () { view = "find"; typed = ""; found = null; ui.redraw(true); ctx.emit("weather.change"); })]),
          h("div", { "class": "egd-weather-days", role: "group", "aria-label": t("devices.weather.days") }, p.days.map(function (x, n) {
            return h("button", { type: "button", "data-target": "weather-day:" + n, "aria-pressed": String(n === day), "aria-label": x.name + ": " + t("devices.weather.s_" + x.sky) + ", " + x.high + "°, " + t("devices.weather.rain") + " " + t("devices.weather.percent", { n: x.rain }), onclick: function () { day = n; ui.redraw(); ctx.emit("weather.day", { n: n }); } },
              [h("strong", { text: x.name }), ui.icon(SKY[x.sky]), h("span", { text: x.high + "° / " + x.low + "°" }), rain(x.rain)]);
          })),
          h("h3", { text: d.name + " – " + t("devices.weather.s_" + d.sky) }), ui.text(t("devices.weather.more", { high: d.high, low: d.low, rain: d.rain, wind: d.wind })),
          d.hours ? h("ul", { "class": "egd-weather-hours" }, d.hours.map(function (x) { return h("li", {}, [h("strong", { text: x.time }), ui.icon(SKY[x.sky]), h("span", { text: x.temp + "°" }), rain(x.rain)]); })) : null]);
      },
      state: function () { return { view: view, place: place, day: day, typed: typed, found: found || [] }; }
    };
  } });
})();
