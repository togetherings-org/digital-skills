/*
  The lessons: what each one teaches and practises, a page at a time (steps), and what it checks (Check).
  Every word is in lang/*.json; here are only their keys, and how each task knows it's done.

  A lesson: { id, group, next, device: "phone", "desktop" (the computer), or "either" (the learner chooses),
              steps: [steps], check: [tasks] }
  A step:   { learn: word key, or { phone: key, desktop: key } for an "either" lesson (whose tasks, and check, can also
              be a list for each: { phone: [...], desktop: [...] }),
              scenario(t, kind): the device as the page opens, tasks: [tasks] to try on it, right there }
  A task:   { say: word key (or { phone, desktop }), scenario(t, kind): a fresh device (leave out to carry on),
              done(event, state): true when it's done, fail(event, state): a word key when it went wrong,
              hint(state, kind): what "Show me" rings, ask: { right: "scam" or "safe", why: word key } for a question }
  kind is "phone" or "desktop". Events and state are the devices' (devices/README.md). Names, money and places are
  made up: Faya brands, our own games, and the kola (KL), a made-up currency.
*/
(function () {
  "use strict";

  // ------------------------------------------------------------------ Home screen and buttons

  function firstSteps(t, extra) {
    var s = {
      pin: "2580", locked: true, date: t("fs.date"),
      home: ["clock", "gallery", "settings", "store", "pay", "plenty-heaps", "bobo-na-mi"],
      notifications: [{ id: "aminata", app: "messages", title: "Aminata", text: t("fs.aminata_new"), open: { thread: "aminata" } }],
      messages: { threads: [
        { id: "aminata", name: "Aminata", unread: true, messages: [
          { text: t("fs.aminata_1"), time: "08:15" }, { me: true, text: t("fs.me_1"), time: "08:20" },
          { text: t("fs.aminata_new"), time: "09:40" }] },
        { id: "faya", name: "Faya Mobile", messages: [{ text: t("fs.faya_1"), time: t("day.yesterday") }] }
      ] },
      browser: { bookmarks: ["news.faya"], pages: {
        "news.faya": { title: t("fs.news_title"), secure: true, blocks: [
          { h: t("fs.news_title") }, { p: t("fs.news_1") }, { p: t("fs.news_2") }] }
      } }
    };
    Object.keys(extra || {}).forEach(function (k) { s[k] = extra[k]; });
    return s;
  }
  function pinHint(s) { return s.pinPad ? "pin:" + "2580".charAt(s.pinEntered) : "lock"; }
  function homeFirst(target) { return function (s) { return s.view === "home" ? target : "nav:home"; }; }
  function settingsHint(page, key) {
    return function (s) {
      if (s.view === "home") return "all-apps";
      if (s.view === "drawer") return "app:settings";
      if (s.app !== "settings") return "nav:home";
      return s.appState && s.appState.page === page ? "toggle:" + key : s.appState && s.appState.page ? "app-back" : "settings:" + page;
    };
  }

  function unlocked(extra) {
    return function (t) {
      var x = { locked: false };
      Object.keys(extra || {}).forEach(function (k) { x[k] = extra[k]; });
      return firstSteps(t, x);
    };
  }

  var FIRST_STEPS = {
    id: "home-screen-and-buttons", group: "phones", next: "typing-on-a-phone",
    steps: [
      { learn: "fs.learn_1", scenario: firstSteps, tasks: [] },
      { learn: "fs.learn_2", scenario: firstSteps, tasks: [
        { say: "fs.try_unlock", done: function (e) { return e.type === "unlock"; }, hint: pinHint }] },
      { learn: "fs.learn_3", scenario: unlocked({ notifications: [] }), tasks: [
        { say: "fs.try_all_apps", done: function (e) { return e.type === "drawer.open"; },
          hint: function (s) { return s.view === "home" ? "all-apps" : "nav:home"; } },
        { say: "fs.try_browser", done: function (e) { return e.type === "app.open" && e.app === "browser"; },
          hint: function (s) { return s.view === "home" || s.view === "drawer" ? "app:browser" : "nav:home"; } }] },
      { learn: "fs.learn_4", scenario: unlocked({ notifications: [], recents: ["browser"], open: { app: "messages" } }), tasks: [
        { say: "fs.try_home", done: function (e, s) { return s.view === "home" && e.type === "nav.home"; }, hint: function () { return "nav:home"; } },
        { say: "fs.try_recent", done: function (e) { return e.type === "app.open" && e.app === "browser" && e.from === "recents"; },
          hint: function (s) { return s.view === "recents" ? "card:browser" : s.shade ? "nav:back" : "nav:recent"; } }] },
      { learn: "fs.learn_5", scenario: unlocked(), tasks: [
        { say: "fs.try_torch", done: function (e) { return e.type === "setting.change" && e.key === "torch" && e.value; },
          hint: function (s) { return s.shade ? "tile:torch" : "status-bar"; } }] }
    ],
    check: [
      { say: "fs.check_unlock", scenario: firstSteps, done: function (e) { return e.type === "unlock"; }, hint: pinHint },
      { say: "fs.check_messages", done: function (e) { return e.type === "app.open" && e.app === "messages"; }, hint: homeFirst("app:messages") },
      { say: "fs.check_home", done: function (e, s) { return s.view === "home" && !s.shade && (e.type === "nav.home" || e.type === "nav.back"); },
        hint: function () { return "nav:home"; } },
      { say: "fs.check_wifi", done: function (e) { return e.type === "setting.change" && e.key === "wifi" && e.value; },
        hint: function (s) { return s.shade ? "tile:wifi" : "status-bar"; } },
      { say: "fs.check_note", done: function (e) { return e.type === "app.open" && e.from === "notification"; },
        hint: function (s) { return s.shade ? "note:aminata" : "status-bar"; } },
      { say: "fs.check_back", done: function (e, s) { return s.view === "app" && s.app === "messages" && s.appState && !s.appState.thread; },
        hint: function (s) { return s.app === "messages" && s.appState && s.appState.thread ? "nav:back" : "nav:recent"; } },
      { say: "fs.check_recent", scenario: function (t) { return firstSteps(t, { locked: false, notifications: [], recents: ["browser"], open: { app: "messages" } }); },
        done: function (e) { return e.type === "app.open" && e.app === "browser" && e.from === "recents"; },
        hint: function (s) { return s.view === "recents" ? "card:browser" : "nav:recent"; } },
      { say: "fs.check_close", done: function (e) { return e.type === "app.close" && e.app === "browser"; },
        hint: function (s) { return s.view === "recents" ? "close:browser" : "nav:recent"; } },
      { say: "fs.check_dark", scenario: function (t) { return firstSteps(t, { locked: false, notifications: [], home: ["clock", "gallery", "store", "pay", "plenty-heaps", "bobo-na-mi"] }); },
        done: function (e) { return e.type === "setting.change" && e.key === "dark" && e.value && e.from !== "tile"; },
        hint: settingsHint("display", "dark") }
    ]
  };

  // ------------------------------------------------------------------ Files on a phone, and Storage and SD cards
  // The phone's files are in its storage (devices/apps/files.js): sizes in MB, paths that start with their storage
  // ("internal/Download/..."). Android's own folders (DCIM, Download, Music ...) have English names on every phone.

  function file(type, size) { return { type: type, size: size }; }
  function phoneWith(storage, extra) {
    return function (t) {
      var x = { locked: false, notifications: [], storage: storage(t),
                home: ["clock", "gallery", "files", "settings", "store", "pay", "plenty-heaps", "bobo-na-mi"] };
      Object.keys(extra || {}).forEach(function (k) { x[k] = extra[k]; });
      return firstSteps(t, x);
    };
  }
  function phoneFiles(t) {
    var dl = {}, docs = {}, cam = {};
    dl[t("fp.f_exam") + ".pdf"] = file("doc", 0.3);
    dl[t("fp.f_song") + ".mp3"] = file("audio", 7.4);
    dl["plenty-heaps.apk"] = file("apk", 92);
    docs[t("fp.f_notes") + ".txt"] = file("doc", 0.02);
    cam["IMG_0412.jpg"] = file("image", 3.4);
    cam["IMG_0413.jpg"] = file("image", 3.1);
    cam["VID_0420.mp4"] = file("video", 2350);
    cam["VID_0421.mp4"] = file("video", 410);
    return { internal: { total: 32768, system: 12800, files: {
      DCIM: { Camera: cam }, Download: dl, Documents: docs, Music: {}, Movies: {},
      Pictures: { Screenshots: { "Screenshot_1130.png": file("image", 0.9) } } } } };
  }
  // Nearly full: 1.5 GB free of 16 GB (the question's answers say so), and a 32 GB SD card.
  function fullPhone(t) {
    var dl = {}, cam = {}, music = {};
    dl[t("fp.f_song") + ".mp3"] = file("audio", 6.2);
    dl[t("fp.f_exam") + ".pdf"] = file("doc", 0.3);
    cam["IMG_0501.jpg"] = file("image", 3.4);
    cam["IMG_0502.jpg"] = file("image", 3.2);
    cam["IMG_0503.jpg"] = file("image", 3.6);
    cam["VID_0510.mp4"] = file("video", 3100);
    cam["VID_0511.mp4"] = file("video", 1180);
    music[t("st.f_album") + ".mp3"] = file("audio", 5.8);
    return { internal: { total: 16384, system: 10600, files: { DCIM: { Camera: cam }, Download: dl, Documents: {}, Music: {}, Movies: {}, Pictures: {} } },
             sd: { total: 32768, files: { Music: music, Movies: {}, DCIM: {} } } };
  }
  var FILES_HOME = phoneWith(phoneFiles);
  var IN_FILES = phoneWith(phoneFiles, { open: { app: "files" } });
  var FULL_HOME = phoneWith(fullPhone);
  var FULL_FILES = phoneWith(fullPhone, { open: { app: "files" } });

  function onPhone(s, path) {
    var r = s.storage && s.storage[path.split("/")[0]];
    return !!r && r.paths.indexOf(path) >= 0;
  }
  // Questions whose answers are this lesson's own words: "<prefix><id>".
  function options(say, prefix, ids, right, why) {
    return { say: say, ask: { choices: ids.map(function (id) { return { id: id, label: prefix + id }; }), right: right, why: why } };
  }
  // In the Files app (opening it first), then then(state, the app's state).
  function phoneFilesHint(then) {
    return function (s) {
      if (s.shade) return "nav:back";
      if (!(s.view === "app" && s.app === "files" && s.appState)) return s.view === "home" || s.view === "drawer" ? "app:files" : "nav:home";
      if (s.dialog) return "dialog:ok";
      return then(s, s.appState);
    };
  }
  // To a folder, a folder at a time, from the storage's own page.
  function phoneGo(path, then) {
    return phoneFilesHint(function (s, a) {
      if (a.view === "pick") return "pick-cancel";
      if (a.view === "folder" && a.path === path && !a.renaming) return then ? then(s, a) : null;
      if (a.selected.length) return "select-cancel";
      var ps = path.split("/");
      if (a.view === "folder" && (path + "/").indexOf(a.path + "/") === 0) return "item:" + ps[a.path.split("/").length];
      if (a.view === "home") return "storage:" + ps[0];
      return "nav:back";
    });
  }
  // Touch and hold a file (and only it), then a button at the bottom.
  function selectThen(name, from, button) {
    return phoneGo(from, function (s, a) {
      var full = from + "/" + name;
      if (a.selected.length === 1 && a.selected[0] === full) return button;
      if (a.selected.length) return "select-cancel";
      return { target: "item:" + name, action: "hold" };
    });
  }
  function phoneMove(name, from, to, mode) {
    var pickIt = selectThen(name, from, "act:" + mode);
    return phoneFilesHint(function (s, a) {
      if (a.view !== "pick") return pickIt(s);
      if (a.pickPath === to) return "pick:here";
      var ps = to.split("/");
      if (a.pickPath === null) return "pick:" + ps[0];
      if ((to + "/").indexOf(a.pickPath + "/") === 0) return "pick:" + ps[a.pickPath.split("/").length];
      return "nav:back";
    });
  }
  function phoneDelete(name, from) { return selectThen(name, from, "act:delete"); }
  function phoneRename(name, from, to) {
    var start = selectThen(name, from, "act:rename");
    return phoneFilesHint(function (s, a) {
      if (a.renaming === from + "/" + name) return { target: "rename", action: "type", text: to, enter: true };
      return start(s);
    });
  }
  var emptyTrash = phoneFilesHint(function (s, a) {
    if (a.view === "pick") return "pick-cancel";
    if (a.selected.length) return "select-cancel";
    if (a.view === "trash") return "trash-empty";
    return a.view === "home" ? "trash" : "nav:back";
  });
  function storagePage(then) {
    return function (s) {
      if (s.shade) return "nav:back";
      if (s.app !== "settings" || s.view !== "app") return s.view === "home" || s.view === "drawer" ? "app:settings" : "nav:home";
      if (s.dialog) return "dialog:ok";
      if (s.appState && s.appState.page === "storage") return then ? then(s) : null;
      return s.appState && s.appState.page ? "app-back" : "settings:storage";
    };
  }
  var openStorage = { done: function (e) { return e.type === "settings.page" && e.page === "storage"; }, hint: storagePage() };
  var ejectSd = { done: function (e) { return e.type === "sd.eject"; }, hint: storagePage(function () { return "sd-eject"; }) };
  function opened(path) { return function (e) { return e.type === "files.open" && e.path === path; }; }
  function deleted(name) { return function (e) { return e.type === "file.delete" && e.path.split("/").pop() === name; }; }

  var FILES_ON_A_PHONE = {
    id: "files-on-a-phone", group: "phones", next: "storage-and-sd-cards",
    steps: [
      { learn: "fp.learn_1", scenario: FILES_HOME, tasks: [
        { say: "fp.try_downloads", done: opened("internal/Download"), hint: phoneFilesHint(function (s, a) {
          return a.view === "home" ? "cat:download" : phoneGo("internal/Download")(s);
        }) }] },
      { learn: "fp.learn_2", scenario: IN_FILES, tasks: [
        { say: "fp.try_camera", done: opened("internal/DCIM/Camera"), hint: phoneGo("internal/DCIM/Camera") },
        options("fp.try_where", "fp.a_", ["download", "dcim", "documents"], "dcim", "fp.why_where")] },
      { learn: "fp.learn_3", scenario: IN_FILES, tasks: [
        { say: "fp.try_move", done: function (e, s) { return onPhone(s, "internal/Documents/" + w("fp.f_exam") + ".pdf"); },
          hint: function (s) { return phoneMove(w("fp.f_exam") + ".pdf", "internal/Download", "internal/Documents", "move")(s); } }] },
      { learn: "fp.learn_4", scenario: IN_FILES, tasks: [
        { say: "fp.try_delete", done: deleted("VID_0420.mp4"), hint: phoneDelete("VID_0420.mp4", "internal/DCIM/Camera") },
        { say: "fp.try_empty", done: function (e) { return e.type === "trash.empty" && e.count > 0; }, hint: emptyTrash }] }
    ],
    check: [
      { say: "fp.check_downloads", scenario: FILES_HOME, done: opened("internal/Download"), hint: phoneFilesHint(function (s, a) {
        return a.view === "home" ? "cat:download" : phoneGo("internal/Download")(s);
      }) },
      { say: "fp.check_rename", done: function (e, s) { return onPhone(s, "internal/Documents/" + w("fp.shopping") + ".txt"); },
        hint: function (s) { return phoneRename(w("fp.f_notes") + ".txt", "internal/Documents", w("fp.shopping") + ".txt")(s); } },
      { say: "fp.check_copy", done: function (e, s) {
          var song = w("fp.f_song") + ".mp3";
          return onPhone(s, "internal/Music/" + song) && onPhone(s, "internal/Download/" + song);
        }, hint: function (s) { return phoneMove(w("fp.f_song") + ".mp3", "internal/Download", "internal/Music", "copy")(s); } },
      options("fp.check_biggest", "fp.a_", ["photo", "document", "video"], "video", "fp.why_biggest"),
      { say: "fp.check_delete", done: deleted("plenty-heaps.apk"), hint: phoneDelete("plenty-heaps.apk", "internal/Download") },
      options("fp.check_space", "fp.a_", ["at_once", "after_empty"], "after_empty", "fp.why_space"),
      { say: "fp.check_empty", done: function (e) { return e.type === "trash.empty" && e.count > 0; }, hint: emptyTrash }
    ]
  };

  var STORAGE_AND_SD_CARDS = {
    id: "storage-and-sd-cards", group: "phones", next: "installing-apps",
    steps: [
      { learn: "st.learn_1", scenario: FULL_HOME, tasks: [
        { say: "st.try_storage", done: openStorage.done, hint: openStorage.hint },
        options("st.try_free", "st.a_", ["total", "free", "ten"], "free", "st.why_free")] },
      { learn: "st.learn_2", scenario: FULL_FILES, tasks: [
        { say: "st.try_sd", done: opened("sd"), hint: phoneGo("sd") }] },
      { learn: "st.learn_3", scenario: FULL_FILES, tasks: [
        { say: "st.try_move", done: function (e, s) { return onPhone(s, "sd/Movies/VID_0510.mp4"); },
          hint: phoneMove("VID_0510.mp4", "internal/DCIM/Camera", "sd/Movies", "move") },
        options("st.try_why_move", "st.a_", ["copy_faster", "copy_stays"], "copy_stays", "st.why_move")] },
      { learn: "st.learn_4", scenario: FULL_HOME, tasks: [
        { say: "st.try_eject", done: ejectSd.done, hint: ejectSd.hint },
        options("st.try_fake", "st.a_", ["bargain", "fake"], "fake", "st.why_fake")] }
    ],
    check: [
      { say: "st.check_storage", scenario: FULL_HOME, done: openStorage.done, hint: openStorage.hint },
      options("st.check_most", "st.a_", ["photos", "music", "videos"], "videos", "st.why_most"),
      { say: "st.check_sd", done: opened("sd"), hint: phoneGo("sd") },
      { say: "st.check_move", done: function (e, s) { return onPhone(s, "sd/Movies/VID_0511.mp4"); },
        hint: phoneMove("VID_0511.mp4", "internal/DCIM/Camera", "sd/Movies", "move") },
      options("st.check_apps", "st.a_", ["apps_all", "apps_files"], "apps_files", "st.why_apps"),
      { say: "st.check_eject", done: ejectSd.done, hint: ejectSd.hint },
      options("st.check_backup", "st.a_", ["only_card", "second_copy"], "second_copy", "st.why_backup")
    ]
  };

  // ------------------------------------------------------------------ Scam or not?

  // A phone open at one conversation, among a few ordinary ones.
  function inMessages(thread) {
    return function (t) {
      var others = [
        { id: "mum", name: t("sc.mum"), messages: [{ text: t("sc.mum_1"), time: t("day.yesterday") }] },
        { id: "faya", name: "Faya Mobile", messages: [{ text: t("sc.faya_old"), time: t("day.monday") }] }
      ];
      var th = thread(t);
      return { locked: false, date: t("fs.date"), messages: { threads: [th].concat(others.filter(function (o) { return o.id !== th.id; })) },
               open: { app: "messages", args: { thread: th.id } }, browser: { pages: PAGES(t) }, pay: PAY(t) };
    };
  }
  function inBrowser(url) {
    return function (t) {
      return { locked: false, date: t("fs.date"), messages: { threads: [] }, browser: { pages: PAGES(t) },
               open: { app: "browser", args: { url: url } }, pay: PAY(t) };
    };
  }
  function msg(id, name, key, time, link) {
    return function (t) {
      var m = { text: t(key), time: time };
      if (link) m.link = { label: link, url: link };
      return { id: id, name: name, unread: false, messages: [m] };
    };
  }
  function PAY(t) {
    return { balance: t("scam.pay_balance"), items: [
      { text: t("sc.pay_item_1"), amount: t("sc.pay_amount_1"), time: t("day.yesterday") },
      { text: t("sc.pay_item_2"), amount: t("sc.pay_amount_2"), time: t("day.monday") }] };
  }
  function PAGES(t) {
    return {
      "faya-money-account-check.xyz": { title: t("sc.blocked_title"), secure: false, blocks: [
        { h: t("sc.blocked_title") }, { warn: t("sc.blocked_warn") }, { p: t("sc.blocked_p") },
        { field: t("sc.field_number"), id: "number" }, { field: t("sc.field_pin"), id: "pin", secret: true },
        { button: t("sc.blocked_button"), id: "unlock" }] },
      "money.faya/help": { title: t("sc.help_title"), secure: true, blocks: [
        { h: t("sc.help_title") }, { p: t("sc.help_1") }, { p: t("sc.help_2") }, { p: t("sc.help_3") }] },
      "faya-bonus.win/claim": { title: t("sc.bonus_title"), secure: false, blocks: [
        { h: t("sc.bonus_title") }, { p: t("sc.bonus_p") }, { field: t("sc.field_pin"), id: "pin", secret: true },
        { button: t("sc.bonus_button"), id: "claim" }] },
      "parcel-faya.top/pay": { title: t("sc.parcel_title"), secure: false, blocks: [
        { h: t("sc.parcel_title") }, { p: t("sc.parcel_p") }, { field: t("sc.field_pin"), id: "pin", secret: true },
        { button: t("sc.parcel_button"), id: "pay" }] }
    };
  }
  function ask(say, scenario, right, why) { return { say: say, scenario: scenario || undefined, ask: { right: right, why: why } }; }
  function deleteHint(id) {
    return function (s) {
      if (s.dialog) return "dialog:delete";
      if (s.app !== "messages") return s.view === "home" ? "app:messages" : "nav:home";
      return s.appState && s.appState.thread === id ? "thread-delete" : "thread:" + id;
    };
  }
  var tappedLink = function (e) { return e.type === "link.tap" || (e.type === "page.button" && e.filled.length) ? "sc.why_tapped" : null; };

  var SCAM = {
    id: "scam-or-not", group: "safety", next: "is-this-site-real",
    steps: [
      { learn: "scam.learn_1", scenario: inMessages(msg("prize", "088 555 0142", "sc.prize", "09:12")), tasks: [] },
      { learn: "scam.learn_2", scenario: inMessages(msg("prize", "088 555 0142", "sc.prize", "09:12")), tasks: [
        ask("sc.ask_message", null, "scam", "sc.why_prize"),
        ask("sc.ask_message", inMessages(msg("faya", "Faya Mobile", "sc.bundle", "08:30")), "safe", "sc.why_bundle")] },
      { learn: "scam.learn_3", scenario: inBrowser("faya-money-account-check.xyz"), tasks: [
        ask("sc.ask_page", null, "scam", "sc.why_blocked")] },
      { learn: "scam.learn_4", scenario: inMessages(msg("bonus", "FayaBonus", "sc.bonus", "10:02", "faya-bonus.win/claim")), tasks: [
        { say: "sc.try_delete", done: function (e) { return e.type === "message.delete" && e.thread === "bonus"; }, fail: tappedLink,
          hint: deleteHint("bonus") }] }
    ],
    check: [
      ask("sc.ask_message", inMessages(msg("prize", "088 555 0142", "sc.prize", "09:12")), "scam", "sc.why_prize"),
      ask("sc.ask_message", inMessages(msg("faya", "Faya Mobile", "sc.bundle", "08:30")), "safe", "sc.why_bundle"),
      ask("sc.ask_message", inMessages(msg("friend", "077 555 0199", "sc.mum_scam", "11:47")), "scam", "sc.why_mum"),
      ask("sc.ask_page", inBrowser("faya-money-account-check.xyz"), "scam", "sc.why_blocked"),
      ask("sc.ask_message", inMessages(msg("aminata", "Aminata", "sc.football", "13:05")), "safe", "sc.why_football"),
      ask("sc.ask_message", inMessages(msg("bonus", "FayaBonus", "sc.bonus", "10:02", "faya-bonus.win/claim")), "scam", "sc.why_bonus"),
      ask("sc.ask_page", inBrowser("money.faya/help"), "safe", "sc.why_help"),
      { say: "sc.check_delete", scenario: inMessages(msg("parcel", "088 555 0177", "sc.parcel", "15:20", "parcel-faya.top/pay")),
        done: function (e) { return e.type === "message.delete" && e.thread === "parcel"; },
        fail: function (e) { return tappedLink(e) || (e.type === "message.delete" && e.thread !== "parcel" ? "sc.why_wrong_delete" : null); },
        hint: deleteHint("parcel") },
      { say: "sc.check_pay", scenario: inMessages(msg("mistake", "076 555 0123", "sc.mistake", "16:40")),
        done: function (e) { return e.type === "app.open" && e.app === "pay"; },
        fail: function (e) { return e.type === "message.send" ? "sc.why_replied" : null; },
        hint: function (s) { return s.view === "home" ? "app:pay" : "nav:home"; } },
      { say: "sc.ask_mistake", ask: { right: "scam", why: "sc.why_mistake" } }
    ]
  };


  // ------------------------------------------------------------------ Computers (devices/desktop.js)
  // A hint can say how to use its target: { target, action: "double" | "right" | "drag" | "type", text, enter, by, to }.
  // "Show me" rings the target; the play steps do the action.

  function w(k) { return window.EduGame.t(k); }
  function win(s, app) { return s.windows.filter(function (x) { return x.app === app; })[0] || null; }
  function files(s) { return s.apps.files || null; }
  function computer(t, extra) {
    var f = {};
    f.Documents = {};
    f.Documents[t("ff.f_price")] = { type: "text", text: t("ff.price_text") };
    f.Documents[t("ff.f_old")] = { type: "text", text: "" };
    f.Documents[t("ff.f_notes")] = { type: "text", text: t("ff.notes_text") };
    f.Pictures = {};
    f.Pictures[t("ff.f_beach")] = { type: "image" };
    f.Downloads = {};
    f.Downloads["photo-0412"] = { type: "image" };
    f.Downloads[t("ff.f_poster")] = { type: "image" };
    f.Downloads[t("ff.f_exam")] = { type: "doc" };
    var s = { time: "10:30", icons: ["files", "notes", "settings", "bin"], files: f,
              bin: [{ name: t("ff.f_letter"), from: "Documents", item: { type: "text", text: t("ff.letter_text") } }] };
    Object.keys(extra || {}).forEach(function (k) { s[k] = extra[k]; });
    return s;
  }
  // Close whatever is in the way, one window at a time.
  function closeAll(s) {
    var open = s.windows.filter(function (x) { return x.app === s.focus && !x.min; })[0] || s.windows[0];
    if (!open) return null;
    return open.min ? "task:" + open.app : "win:" + open.app + ":close";
  }

  function withFiles(t) { return computer(t, { open: [{ app: "files" }] }); }
  // Resizing: a corner with room to grow (the window's corner nearest the middle of the screen stays put).
  function resized(app, bigger) {
    return function (e) { return e.type === "window.resize" && e.app === app && (bigger ? e.dw + e.dh >= 40 : Math.abs(e.dw) + Math.abs(e.dh) >= 40); };
  }
  function resizeHint(app) {
    return function (s) {
      var x = win(s, app);
      if (x && x.max) return "win:" + app + ":restore";
      if (x && x.x > 90 && x.y > 60) return { target: "win:" + app + ":resize-nw", action: "drag", by: [-80, -50] };
      return { target: "win:" + app + ":resize-se", action: "drag", by: [80, 50] };
    };
  }

  var COMPUTER_FIRST_STEPS = {
    id: "desktop-and-windows", group: "computers", device: "desktop", next: "the-keyboard",
    steps: [
      { learn: "cf.learn_1", scenario: computer, tasks: [
        { say: "cf.try_select", done: function (e) { return e.type === "icon.select" && e.app === "notes"; }, hint: function () { return "icon:notes"; } }] },
      { learn: "cf.learn_2", scenario: computer, tasks: [
        { say: "cf.try_right", done: function (e) { return e.type === "menu.context" && e["for"] === "desktop"; },
          hint: function () { return { target: "desktop", action: "right", at: "corner" }; } }] },
      { learn: "cf.learn_3", scenario: computer, tasks: [
        { say: "cf.try_open", done: function (e) { return e.type === "app.open" && e.app === "files" && e.from === "desktop"; },
          hint: function () { return { target: "icon:files", action: "double" }; } },
        { say: "cf.try_menu", done: function (e) { return e.type === "app.open" && e.app === "notes" && e.from === "menu"; },
          hint: function (s) { return s.menu ? "menu-app:notes" : "menu-button"; } }] },
      { learn: "cf.learn_4", scenario: withFiles, tasks: [
        { say: "cf.try_max", done: function (e) { return e.type === "window.max" && e.app === "files"; }, hint: function () { return "win:files:max"; } },
        { say: "cf.try_restore", done: function (e) { return e.type === "window.restore" && e.app === "files"; }, hint: function () { return "win:files:restore"; } },
        { say: "cf.try_move", done: function (e) { return e.type === "window.move" && e.app === "files" && Math.abs(e.dx) + Math.abs(e.dy) >= 40; },
          hint: function () { return { target: "win:files:title", action: "drag", by: [120, 60] }; } },
        { say: "cf.try_resize", done: resized("files", true), hint: resizeHint("files") }] },
      { learn: "cf.learn_5", scenario: withFiles, tasks: [
        { say: "cf.try_min", done: function (e) { return e.type === "window.focus" && e.app === "files" && e.from === "taskbar"; },
          hint: function (s) { var f = win(s, "files"); return f && f.min ? "task:files" : "win:files:min"; } },
        { say: "cf.try_close", done: function (e) { return e.type === "window.close" && e.app === "files"; }, hint: function (s) { return s.focus !== "files" ? "task:files" : "win:files:close"; } }] }
    ],
    check: [
      { say: "cf.check_menu", scenario: computer, done: function (e) { return e.type === "app.open" && e.app === "notes" && e.from === "menu"; },
        hint: function (s) { return s.menu ? "menu-app:notes" : "menu-button"; } },
      { say: "cf.check_max", done: function (e) { return e.type === "window.max" && e.app === "notes"; }, hint: function () { return "win:notes:max"; } },
      { say: "cf.check_restore", done: function (e) { return e.type === "window.restore" && e.app === "notes"; }, hint: function () { return "win:notes:restore"; } },
      { say: "cf.check_move", done: function (e) { return e.type === "window.move" && e.app === "notes" && Math.abs(e.dx) + Math.abs(e.dy) >= 40; },
        hint: function () { return { target: "win:notes:title", action: "drag", by: [140, 70] }; } },
      { say: "cf.check_resize", done: resized("notes"), hint: resizeHint("notes") },
      { say: "cf.check_icon", done: function (e) { return e.type === "app.open" && e.app === "files" && e.from === "desktop"; },
        hint: function () { return { target: "icon:files", action: "double" }; } },
      { say: "cf.check_taskbar", done: function (e) { return e.type === "window.focus" && e.app === "notes" && e.from === "taskbar"; },
        hint: function () { return "task:notes"; } },
      { say: "cf.check_min", done: function (e) { return e.type === "window.min" && e.app === "notes"; },
        hint: function (s) { return s.focus === "notes" ? "win:notes:min" : "task:notes"; } },
      { say: "cf.check_background", done: function (e) { return e.type === "setting.change" && e.key === "background" && e.value === "green"; },
        hint: function (s) {
          var set = win(s, "settings");
          if (set && !set.min) return "bg:green";
          if (s.contextMenu === "desktop") return "ctx:background";
          return { target: "desktop", action: "right", at: "corner" };
        } },
      { say: "cf.check_close", done: function (e, s) { return e.type === "window.close" && !s.windows.length; }, hint: closeAll }
    ]
  };

  // Files and folders: the hints use the scenario's names, in the learner's language.
  function inFiles(t) { return computer(t, { open: [{ app: "files" }] }); }
  function go(place, then) {
    return function (s) {
      var f = files(s);
      if (!f) return { target: "icon:files", action: "double" };
      if (s.dialog) return "dialog:ok";
      if (win(s, "files").min || s.focus !== "files") return "task:files";
      if (f.place !== place) {
        if (f.place === "" && place !== "@bin") return { target: "item:" + place, action: "double" };
        return "place:" + (place || "Home");
      }
      return then(s, f);
    };
  }
  function itemMenu(name, choice) {
    return function (s) { return s.contextMenu === "item" || s.contextMenu === "bin-item" ? choice : { target: "item:" + name, action: "right" }; };
  }
  // Is there something at this path (names matched without capitals)?
  function pathIn(tree, path) {
    var n = tree, ps = path.split("/");
    for (var i = 0; i < ps.length; i++) {
      if (!n || n.type) return false;
      var k = Object.keys(n).filter(function (x) { return x.toLowerCase() === ps[i].toLowerCase(); })[0];
      if (k === undefined) return false;
      n = n[k];
    }
    return true;
  }

  function moveHint(name, from, to) {
    return function (s) {
      var f = files(s);
      if (f && f.clipboard === "cut") {
        if (f.place !== to) return "place:" + to;
        return s.contextMenu === "folder" ? "ctx:paste" : { target: "files-main", action: "right", at: "corner" };
      }
      return go(from, function (s2) { return itemMenu(name, "ctx:cut")(s2); })(s);
    };
  }

  var FILES = {
    id: "files-on-a-computer", group: "computers", device: "desktop", next: "drives-and-file-paths",
    steps: [
      { learn: "ff.learn_1", scenario: inFiles, tasks: [] },
      { learn: "ff.learn_2", scenario: inFiles, tasks: [
        { say: "ff.try_documents", done: function (e, s) { return files(s) && files(s).place === "Documents"; },
          hint: function () { return { target: "item:Documents", action: "double" }; } },
        { say: "ff.try_up", done: function (e, s) { return files(s) && files(s).place === ""; }, hint: function () { return "files-up"; } },
        { say: "ff.try_pictures", done: function (e, s) { return files(s) && files(s).place === "Pictures"; }, hint: function () { return "place:Pictures"; } },
        { say: "ff.try_open", done: function (e) { return e.type === "app.open" && e.app === "photos"; },
          hint: function () { return { target: "item:" + w("ff.f_beach"), action: "double" }; } }] },
      { learn: "ff.learn_3", scenario: inFiles, tasks: [
        { say: "ff.try_folder", done: function (e, s) { return pathIn(s.files, "Documents/" + w("ff.homework")); },
          hint: go("Documents", function (s, f) {
            if (f.renaming) return { target: "rename", action: "type", text: w("ff.homework"), enter: true };
            return "files-new-folder";
          }) }] },
      { learn: "ff.learn_4", scenario: inFiles, tasks: [
        { say: "ff.try_move", done: function (e, s) { return pathIn(s.files, "Documents/" + w("ff.f_exam")); },
          hint: moveHint(w("ff.f_exam"), "Downloads", "Documents") }] },
      { learn: "ff.learn_5", scenario: inFiles, tasks: [
        { say: "ff.try_delete", done: function (e) { return e.type === "file.delete" && e.path.split("/").pop() === "photo-0412"; },
          hint: go("Downloads", function (s) { return itemMenu("photo-0412", "ctx:to-bin")(s); }) },
        { say: "ff.try_restore", done: function (e) { return e.type === "file.restore" && e.path.split("/").pop() === "photo-0412"; },
          hint: go("@bin", function (s) {
            return s.contextMenu === "bin-item" ? "ctx:restore" : { target: "bin-item:photo-0412", action: "right" };
          }) }] }
    ],
    check: [
      { say: "ff.check_downloads", scenario: inFiles, done: function (e, s) { return e.type === "files.open" && files(s).place === "Downloads"; },
        hint: go("Downloads", function () { return null; }) },
      { say: "ff.check_rename", done: function (e, s) { return pathIn(s.files, "Downloads/" + w("ff.market")); },
        hint: go("Downloads", function (s, f) {
          if (f.renaming) return { target: "rename", action: "type", text: w("ff.market"), enter: true };
          return itemMenu("photo-0412", "ctx:rename")(s);
        }) },
      { say: "ff.check_move", done: function (e, s) { return pathIn(s.files, "Pictures/" + w("ff.f_poster")); },
        hint: moveHint(w("ff.f_poster"), "Downloads", "Pictures") },
      { say: "ff.check_folder", done: function (e, s) { return pathIn(s.files, "Documents/" + w("ff.shop")); },
        hint: go("Documents", function (s, f) {
          if (f.renaming) return { target: "rename", action: "type", text: w("ff.shop"), enter: true };
          return "files-new-folder";
        }) },
      { say: "ff.check_into", done: function (e, s) { return pathIn(s.files, "Documents/" + w("ff.shop") + "/" + w("ff.f_price")); },
        hint: go("Documents", function () { return { target: "item:" + w("ff.f_price"), action: "drag", to: "item:" + w("ff.shop") }; }) },
      { say: "ff.check_delete", done: function (e) { return e.type === "file.delete" && e.path.split("/").pop() === w("ff.f_old"); },
        hint: go("Documents", function (s) { return itemMenu(w("ff.f_old"), "ctx:to-bin")(s); }) },
      { say: "ff.check_restore", done: function (e) { return e.type === "file.restore" && e.path.split("/").pop() === w("ff.f_letter"); },
        hint: go("@bin", function (s) {
          return s.contextMenu === "bin-item" ? "ctx:restore" : { target: "bin-item:" + w("ff.f_letter"), action: "right" };
        }) },
      { say: "ff.check_note", done: function (e, s) { return e.type === "note.save" && pathIn(s.files, "Documents/" + w("ff.shopping")); },
        hint: function (s) {
          var n = win(s, "notes"), a = s.apps.notes;
          if (s.dialog && a && a.asking) return { target: "save-name", action: "type", text: w("ff.shopping"), enter: true };
          if (!n) return s.menu ? "menu-app:notes" : "menu-button";
          if (n.min || s.focus !== "notes") return "task:notes";
          if (!a.length) return { target: "note-text", action: "type", text: w("ff.shopping_text") };
          return "notes-save";
        } },
      { say: "ff.check_empty", done: function (e) { return e.type === "bin.empty"; },
        hint: function (s) {
          if (s.dialog) return "dialog:empty";
          var f = win(s, "files");
          if (f && (f.min || s.focus !== "files")) return "task:files";
          return go("@bin", function () { return "files-empty-bin"; })(s);
        } }
    ]
  };

  // ------------------------------------------------------------------ Drives and file paths
  // A USB drive plugged in (scenario.usb), and paths: the Files path bar shows them, and takes one typed.

  var USB_NAME = "FAYA USB";
  function withUsb(t) {
    var s = computer(t, { open: [{ app: "files" }] });
    var shop = {};
    shop[t("ff.f_price")] = s.files.Documents[t("ff.f_price")];
    delete s.files.Documents[t("ff.f_price")];
    s.files.Documents[t("ff.shop")] = shop;
    var usb = {};
    usb[t("dp.f_science")] = { type: "doc" };
    usb[t("dp.f_class")] = {};
    usb[t("dp.f_class")]["class-photo"] = { type: "image" };
    s.usb = { name: USB_NAME, files: usb };
    return s;
  }
  // The Files window, open and in front, then then(state, files).
  function pcFiles(then) {
    return function (s) {
      var f = files(s);
      if (s.dialog) return "dialog:ok";
      if (!f) return { target: "icon:files", action: "double" };
      if (win(s, "files").min || s.focus !== "files") return "task:files";
      return then(s, f);
    };
  }
  function goPc(place, then) {
    return pcFiles(function (s, f) {
      if (f.place === place) return then ? then(s, f) : null;
      var usb = place === "@usb" || place.indexOf("@usb/") === 0;
      var onUsb = f.place === "@usb" || f.place.indexOf("@usb/") === 0;
      if (usb && !onUsb) return "place:usb";
      if (!usb && (onUsb || f.place === "@bin")) return "place:Home";
      var ps = place.split("/"), here = f.place ? f.place.split("/") : [];
      if ((place + "/").indexOf(f.place ? f.place + "/" : "") === 0) return { target: "item:" + ps[here.length], action: "double" };
      return "files-up";
    });
  }
  function typePath(text, place) {
    return pcFiles(function (s, f) { return f.place === place ? null : { target: "files-path", action: "type", text: text, enter: true }; });
  }
  function typed(place) { return function (e, s) { return e.type === "files.open" && e.from === "path" && files(s) && files(s).place === place; }; }
  function dragTo(name, from, to) { return goPc(from, function () { return { target: "item:" + name, action: "drag", to: to }; }); }
  var ejectUsb = { done: function (e) { return e.type === "drive.eject"; }, hint: pcFiles(function () { return "eject:usb"; }) };
  var openUsb = { done: function (e, s) { return e.type === "files.open" && files(s) && files(s).place === "@usb"; }, hint: goPc("@usb") };
  function shopPath() { return "/home/aminata/" + w("devices.files.documents") + "/" + w("ff.shop"); }

  var DRIVES_AND_PATHS = {
    id: "drives-and-file-paths", group: "computers", device: "desktop", next: "installing-programs",
    steps: [
      { learn: "dp.learn_1", scenario: withUsb, tasks: [
        { say: "dp.try_usb", done: openUsb.done, hint: openUsb.hint },
        options("dp.try_letter", "dp.a_", ["a", "c", "u"], "c", "dp.why_letter")] },
      { learn: "dp.learn_2", scenario: withUsb, tasks: [
        { say: "dp.try_path", done: function (e, s) { return typed("Documents/" + w("ff.shop"))(e, s); },
          hint: function (s) { return typePath(shopPath(), "Documents/" + w("ff.shop"))(s); } },
        options("dp.try_windows", "dp.a_", ["linux_path", "win_path"], "win_path", "dp.why_windows")] },
      { learn: "dp.learn_3", scenario: withUsb, tasks: [
        { say: "dp.try_copy", done: function (e, s) {
            var p = w("ff.f_price");
            return pathIn(s.files, "@usb/" + p) && pathIn(s.files, "Documents/" + w("ff.shop") + "/" + p);
          }, hint: function (s) { return dragTo(w("ff.f_price"), "Documents/" + w("ff.shop"), "place:usb")(s); } }] },
      { learn: "dp.learn_4", scenario: withUsb, tasks: [
        { say: "dp.try_eject", done: ejectUsb.done, hint: ejectUsb.hint }] }
    ],
    check: [
      { say: "dp.check_usb", scenario: withUsb, done: openUsb.done, hint: openUsb.hint },
      { say: "dp.check_from_usb", done: function (e, s) { return pathIn(s.files, "Documents/" + w("dp.f_science")) && pathIn(s.files, "@usb/" + w("dp.f_science")); },
        hint: function (s) { return dragTo(w("dp.f_science"), "@usb", "place:Documents")(s); } },
      { say: "dp.check_path", done: typed("Pictures"),
        hint: function (s) { return typePath("/home/aminata/" + w("devices.files.pictures"), "Pictures")(s); } },
      options("dp.check_which", "dp.a_", ["path_mixed", "path_right", "path_web"], "path_right", "dp.why_which"),
      options("dp.check_windows", "dp.a_", ["win_path", "linux_path"], "win_path", "dp.why_windows"),
      { say: "dp.check_copy", done: function (e, s) { return pathIn(s.files, "@usb/" + w("ff.f_beach")) && pathIn(s.files, "Pictures/" + w("ff.f_beach")); },
        hint: function (s) { return dragTo(w("ff.f_beach"), "Pictures", "place:usb")(s); } },
      { say: "dp.check_eject", done: ejectUsb.done, hint: ejectUsb.hint },
      options("dp.check_program", "dp.a_", ["run_it", "leave_it"], "leave_it", "dp.why_program")
    ]
  };

  // ------------------------------------------------------------------ The keyboard
  // The pretend computer's own keyboard (scenario.keyboard): the learner clicks its keys, or uses theirs.

  var MOD_KEYS = { Control: "ctrl", Shift: "shift", Alt: "alt", Meta: "meta", AltGraph: "altgr" };
  /** A hint for keys pressed together, on the keyboard under the screen: keys("Control", "c"). */
  function keys() {
    var ks = Array.prototype.slice.call(arguments), last = ks.pop();
    return function (s) {
      if (!s.keys.shown) return "kb-button";
      for (var m in MOD_KEYS) if (s.keys[MOD_KEYS[m]] !== (ks.indexOf(m) >= 0)) return "key:" + m;
      return "key:" + last;
    };
  }
  function character(ch) {
    var k = window.EdugameDevices.keyFor(ch, w("devices.key.layout"));
    return k.shift ? keys("Shift", k.key) : keys(k.key);
  }
  // Notes open on a note, with the keyboard. before: the words it had until a moment ago (Undo brings them back).
  function noteOf(text, before, extra) {
    return function (t) {
      var s = computer(t, { keyboard: true }), name = t("tk.f_note");
      s.files.Documents[name] = { type: "text", text: t(text) };
      if (before === "") s.files.Documents[name].text = "";
      s.open = [{ app: "notes", args: { path: "Documents/" + name, caret: s.files.Documents[name].text.length } }];
      if (before !== undefined) s.open[0].args.before = before === "" ? t(text) : t(before);
      Object.keys(extra || {}).forEach(function (k) { s[k] = extra[k]; });
      return s;
    };
  }
  function inNotes(then) {
    return function (s) {
      var n = win(s, "notes");
      if (s.dialog) return "dialog:cancel";
      if (s.menu) return "menu-button";
      if (!n) return "menu-button";
      if (n.min || s.focus !== "notes") return "task:notes";
      return then(s, s.apps.notes);
    };
  }
  function noteSays(key) { return function (e) { return e.type === "text.change" && e.text.trim() === w(key); }; }
  // The cursor to the end (or the start), then the key that takes the extra letter away.
  var cutEnd = inNotes(function (s, n) { return n.to < n.length ? keys("Control", "End")(s) : keys("Backspace")(s); });
  var cutStart = inNotes(function (s, n) { return n.from > 0 || n.to > 0 ? keys("Home")(s) : keys("Delete")(s); });
  function atEnd(ch) { return inNotes(function (s, n) { return n.to < n.length ? keys("Control", "End")(s) : character(ch)(s); }); }
  var capsOff = { done: function (e) { return e.type === "key.caps" && !e.on; }, hint: function (s) { return keys("CapsLock")(s); } };
  var copyAll = inNotes(function (s, n) {
    if (s.keys.clipboard !== w("tk.t_list")) return n.to - n.from < n.length ? keys("Control", "a")(s) : keys("Control", "c")(s);
    return n.path ? "notes-new" : keys("Control", "v")(s);
  });
  var pasted = function (e, s) { return e.type === "text.paste" && !s.apps.notes.path && s.apps.notes.text.trim() === w("tk.t_list"); };
  var undone = { done: function (e) { return e.type === "text.undo" && e.text === w("tk.t_list"); }, hint: inNotes(function (s) { return keys("Control", "z")(s); }) };
  var shotTaken = { done: function (e) { return e.type === "screenshot"; }, hint: function (s) { return keys("PrintScreen")(s); } };

  var THE_KEYBOARD = {
    id: "the-keyboard", group: "computers", device: "desktop", next: "computer-settings",
    steps: [
      { learn: "tk.learn_1", scenario: noteOf("tk.t_extra"), tasks: [
        { say: "tk.try_backspace", done: noteSays("tk.t_fixed"), hint: cutEnd },
        { say: "tk.try_enter", done: function (e) { return e.type === "text.change" && e.text.indexOf("\n") > 0; }, hint: inNotes(function (s) { return keys("Enter")(s); }) },
        { say: "tk.try_esc", done: function (e, s) { return e.type === "key.press" && e.key === "Escape" && s.menu; },
          hint: function (s) { return s.menu ? keys("Escape")(s) : "menu-button"; } }] },
      { learn: "tk.learn_2", scenario: noteOf("tk.t_ask"), tasks: [
        { say: "tk.try_question", done: function (e) { return e.type === "text.change" && /\?\s*$/.test(e.text); }, hint: atEnd("?") },
        { say: "tk.try_caps", scenario: noteOf("tk.t_ask", undefined, { caps: true }), done: capsOff.done, hint: capsOff.hint }] },
      { learn: "tk.learn_3", scenario: noteOf("tk.t_start"), tasks: [
        { say: "tk.try_home", done: function (e) { return e.type === "key.press" && e.key === "Home"; }, hint: inNotes(function (s) { return keys("Home")(s); }) },
        { say: "tk.try_delete", done: noteSays("tk.t_start_ok"), hint: cutStart }] },
      { learn: "tk.learn_4", scenario: noteOf("tk.t_list"), tasks: [
        { say: "tk.try_select", done: function (e) { return e.type === "text.select" && e.all; }, hint: inNotes(function (s) { return keys("Control", "a")(s); }) },
        { say: "tk.try_copy", done: function (e) { return e.type === "text.copy" && e.text === w("tk.t_list"); }, hint: copyAll },
        { say: "tk.try_paste", done: pasted, hint: copyAll }] },
      { learn: "tk.learn_5", scenario: noteOf("tk.t_list", ""), tasks: [
        task("tk.try_undo", undone),
        { say: "tk.try_save", done: function (e) { return e.type === "note.save"; }, hint: inNotes(function (s) { return keys("Control", "s")(s); }) }] },
      { learn: "tk.learn_6", scenario: noteOf("tk.t_list"), tasks: [
        task("tk.try_shot", shotTaken),
        { say: "tk.try_see", done: function (e) { return e.type === "app.open" && e.app === "photos"; },
          hint: function (s) {
            if (s.toast === "screenshot") return "toast:open";
            var folder = "Pictures/" + w("devices.pc.screenshots");
            return goPc(folder, function () { return { target: "item:" + w("devices.pc.screenshot_name", { n: 1 }), action: "double" }; })(s);
          } }] }
    ],
    check: [
      { say: "tk.check_backspace", scenario: noteOf("tk.t_party"), done: noteSays("tk.t_party_ok"), hint: cutEnd },
      { say: "tk.check_plus", scenario: noteOf("tk.t_grade"), done: noteSays("tk.t_grade_ok"), hint: atEnd("+") },
      { say: "tk.check_caps", scenario: noteOf("tk.t_ask", undefined, { caps: true }), done: capsOff.done, hint: capsOff.hint },
      { say: "tk.check_start", scenario: noteOf("tk.t_start"), done: noteSays("tk.t_start_ok"), hint: cutStart },
      options("tk.check_move", "tk.a_", ["copy", "cut", "undo"], "cut", "tk.why_cut"),
      { say: "tk.check_copy", scenario: noteOf("tk.t_list"), done: pasted, hint: copyAll },
      { say: "tk.check_undo", scenario: noteOf("tk.t_list", ""), done: undone.done, hint: undone.hint },
      { say: "tk.check_save", scenario: noteOf("tk.t_fixed", "tk.t_extra"), done: function (e) { return e.type === "key.press" && e.ctrl && String(e.key).toLowerCase() === "s"; },
        fail: function (e) { return e.type === "note.save" ? "tk.why_save" : null; }, hint: inNotes(function (s) { return keys("Control", "s")(s); }) },
      { say: "tk.check_shot", scenario: noteOf("tk.t_list"), done: shotTaken.done, hint: shotTaken.hint }
    ]
  };

  // ------------------------------------------------------------------ Installing programs

  function programsPc(extra, at) {
    return function (t) {
      var s = computer(t, { icons: ["files", "notes", "settings", "bin"], store: { programs: ["draw", "tables"] }, installed: [] });
      s.files.Downloads[t("ip.f_video")] = { type: "setup", program: "video", maker: "Faya Apps", extras: at === "clean" ? [] : ["coupons", "boost"] };
      s.files.Downloads[t("ip.f_tables")] = { type: "setup", program: "tables", maker: "Faya Apps", extras: ["coupons", "boost"] };
      if (at) s.open = at === "notes" ? [{ app: "notes", args: { path: "Documents/" + t("ff.f_notes") } }] : [{ app: "files", args: { place: "Downloads" } }];
      Object.keys(extra || {}).forEach(function (k) { s[k] = typeof extra[k] === "function" ? extra[k](t) : extra[k]; });
      return s;
    };
  }
  function fromStore(id) {
    return { done: function (e) { return e.type === "program.install" && e.id === id && e.from === "store"; },
             hint: function (s) {
               if (s.dialog) return "admin:no";
               if (win(s, "store") && s.focus === "store") return "store-install:" + id;
               return s.menu ? "menu-app:store" : "menu-button";
             } };
  }
  function setupHint(file, then) {
    return function (s) {
      if (s.dialogName === "admin") return "admin:yes";
      var x = s.apps.installer;
      if (!x || s.focus !== "installer") return x ? "task:installer" : goPc("Downloads", function () { return { target: "item:" + w(file), action: "double" }; })(s);
      return then ? then(x) : null;
    };
  }
  function cleanInstall(id, file) {
    return { done: function (e) { return e.type === "program.install" && e.id === id && !e.extras.length; },
             fail: function (e) { return e.type === "program.install" && e.extras.length ? "ip.why_extras" : null; },
             hint: setupHint(file, function (x) {
               if (x.step === 0) return "setup-next";
               if (x.step === 2) return "setup-finish";
               if (!x.custom) return "setup-custom";
               return x.extras.length ? "setup-extra:" + x.extras[0] : "setup-install";
             }) };
  }
  function sayNo(say, scenario) {
    return { say: say, scenario: scenario, done: function (e) { return e.type === "admin.no"; },
             fail: function (e) { return e.type === "admin.yes" ? "ip.why_surprise" : null; }, hint: function () { return "admin:no"; } };
  }
  function takeOff(id) {
    return { done: function (e) { return e.type === "program.uninstall" && e.id === id; },
             hint: function (s) {
               if (s.dialogName === "uninstall") return "dialog:uninstall";
               return pcSettings(function (s2) { return s2.apps.settings.apps ? "uninstall:" + id : "settings:apps"; })(s);
             } };
  }
  var surprise = { ask: function (t) { return { name: t("ip.p_bad") }; } };

  var INSTALLING_PROGRAMS = {
    id: "installing-programs", group: "computers", device: "desktop", next: "shared-computers",
    steps: [
      { learn: "ip.learn_1", scenario: programsPc(), tasks: [
        task("ip.try_store", fromStore("draw")),
        { say: "ip.try_open", done: function (e) { return e.type === "app.open" && e.app === "draw"; },
          hint: function (s) { return win(s, "store") && s.focus === "store" && s.programs.indexOf("draw") >= 0 ? "store-open:draw" : s.menu ? "menu-app:draw" : "menu-button"; } }] },
      { learn: "ip.learn_2", scenario: programsPc({}, "files"), tasks: [
        options("ip.try_where", "ip.a_", ["ad", "maker", "popup"], "maker", "ip.why_where")] },
      { learn: "ip.learn_3", scenario: programsPc({}, "clean"), tasks: [
        { say: "ip.try_admin", done: function (e) { return e.type === "admin.yes"; }, fail: function (e) { return e.type === "admin.no" ? "ip.why_known" : null; },
          hint: setupHint("ip.f_video") },
        sayNo("ip.try_surprise", programsPc(surprise, "notes"))] },
      { learn: "ip.learn_4", scenario: programsPc({}, "files"), tasks: [
        (function () { var x = cleanInstall("tables", "ip.f_tables"); return { say: "ip.try_extras", scenario: programsPc({}, "files"), done: x.done, fail: x.fail, hint: x.hint }; })()] },
      { learn: "ip.learn_5", scenario: programsPc({ installed: ["draw", "coupons"] }), tasks: [
        task("ip.try_uninstall", takeOff("coupons")),
        options("ip.try_icon", "ip.a_", ["gone", "still"], "still", "ip.why_icon")] }
    ],
    check: [
      { say: "ip.check_store", scenario: programsPc(), done: fromStore("tables").done, hint: fromStore("tables").hint },
      options("ip.check_where", "ip.a_", ["popup", "ad", "maker"], "maker", "ip.why_where"),
      sayNo("ip.check_surprise", programsPc(surprise, "notes")),
      options("ip.check_cracked", "ip.a_", ["none", "virus"], "virus", "ip.why_cracked"),
      (function () { var x = cleanInstall("video", "ip.f_video"); return { say: "ip.check_extras", scenario: programsPc({}, "files"), done: x.done, fail: x.fail, hint: x.hint }; })(),
      { say: "ip.check_uninstall", scenario: programsPc({ installed: ["draw", "tables", "boost"] }), done: takeOff("boost").done, hint: takeOff("boost").hint },
      options("ip.check_admin", "ip.a_", ["guess", "ask"], "ask", "ip.why_admin")
    ]
  };

  // ------------------------------------------------------------------ Shared computers
  // Two made-up websites with accounts (scenario.browser.sites): Faya Mail, signed in, and Faya Class, to sign in to.

  var MAIL = "https://mail.faya", CLASS = "https://class.faya";
  function signInForm(t, title) {
    return "<h1>" + t(title) + "</h1><form><p><label>" + t("sh.site_user") + " <input type='text' name='user' value='aminata'></label></p><p><label>" + t("sh.site_password") +
      " <input type='password' name='password'></label></p><p><button data-id='sign-in'>" + t("sh.site_in") + "</button></p></form>";
  }
  function sharedPc(start, extra) {
    return function (t) {
      var out = "<p><button data-id='sign-out'>" + t("sh.site_out") + "</button></p>", sites = {};
      sites[MAIL] = { title: t("sh.mail_title"), user: "aminata", password: t("sh.password"), out: signInForm(t, "sh.mail_title"),
        "in": out + "<h1>" + t("sh.mail_hello") + "</h1><ul><li>" + t("sh.mail_1") + "</li><li>" + t("sh.mail_2") + "</li></ul>" };
      sites[CLASS] = { title: t("sh.class_title"), user: "aminata", password: t("sh.password"), out: signInForm(t, "sh.class_title"),
        "in": out + "<h1>" + t("sh.class_hello") + "</h1><p>" + t("sh.class_1") + "</p>" };
      var s = computer(t, { icons: ["files", "notes", "browser", "settings", "bin"], keyboard: { shown: false },
        browser: { sites: sites, signedIn: ["mail.faya"], home: MAIL, start: start || MAIL, shortcuts: [{ title: t("sh.mail_title"), url: MAIL }, { title: t("sh.class_title"), url: CLASS }] } });
      if (start) s.open = [{ app: "browser" }];
      s.files.Downloads[t("sh.f_results")] = { type: "doc" };
      s.files.Downloads[t("sh.f_letter")] = { type: "doc" };
      Object.keys(extra || {}).forEach(function (k) { s[k] = typeof extra[k] === "function" ? extra[k](t) : extra[k]; });
      return s;
    };
  }
  function filesOpen() { return [{ app: "files" }]; }
  function accounts(t) { return [{ name: "Aminata", password: t("sh.password") }, { name: t("sh.guest"), guest: true }]; }
  function thenEmpty(s) {
    if (s.dialog) return "dialog:empty";
    return go("@bin", function () { return "files-empty-bin"; })(s);
  }
  var signOutMail = { done: function (e) { return e.type === "site.signout"; }, hint: pcBrowser(function (s, b) { return "page:sign-out"; }) };
  var signInClass = pcBrowser(function (s, b) {
    if (b.offer) return "save-password:no";
    if (b.filled.indexOf("user") < 0) return { target: "page:user", action: "type", text: "aminata" };
    return b.filled.indexOf("password") < 0 ? { target: "page:password", action: "type", text: w("sh.password") } : "page:sign-in";
  });
  var notSaved = { done: function (e) { return e.type === "password.save" && !e.saved; }, fail: function (e) { return e.type === "password.save" && e.saved ? "sh.why_saved" : null; }, hint: signInClass };
  var goPrivate = { done: function (e) { return e.type === "app.open" && e.app === "browser-private"; }, hint: function (s) { return s.contextMenu === "browser" ? "ctx:private" : s.focus === "browser" ? "browser-menu" : { target: "icon:browser", action: "double" }; } };
  var lockIt = { done: function (e) { return e.type === "pc.lock"; }, hint: function (s) { return s.menu ? "power:lock" : "menu-button"; } };
  function deleteFrom(name) { return go("Downloads", function (s) { return itemMenu(w(name), "ctx:to-bin")(s); }); }

  var SHARED_COMPUTERS = {
    id: "shared-computers", group: "computers", device: "desktop", next: "printing-and-pdfs",
    steps: [
      { learn: "sh.learn_1", scenario: sharedPc(null, { open: filesOpen }), tasks: [
        { say: "sh.try_delete", done: function (e) { return e.type === "file.delete" && e.path.split("/").pop() === w("sh.f_results"); }, hint: deleteFrom("sh.f_results") },
        { say: "sh.try_empty", done: function (e) { return e.type === "bin.empty"; }, hint: thenEmpty }] },
      { learn: "sh.learn_2", scenario: sharedPc(MAIL), tasks: [
        task("sh.try_signout", signOutMail),
        options("sh.try_closing", "sh.a_", ["nothing", "account"], "account", "sh.why_closing")] },
      { learn: "sh.learn_3", scenario: sharedPc(CLASS), tasks: [
        { say: "sh.try_signin", done: function (e) { return e.type === "site.signin"; }, hint: signInClass },
        { say: "sh.try_dont_save", done: notSaved.done, fail: notSaved.fail, hint: notSaved.hint }] },
      { learn: "sh.learn_4", scenario: sharedPc(MAIL, { browser: function (t) { var b = sharedPc(MAIL)(t).browser; b.signedIn = []; return b; } }), tasks: [
        task("sh.try_private", goPrivate),
        { say: "sh.try_private_close", done: function (e) { return e.type === "window.close" && e.app === "browser-private"; },
          hint: function (s) { return s.focus === "browser-private" ? "win:browser-private:close" : "task:browser-private"; } }] },
      { learn: "sh.learn_5", scenario: sharedPc(null, { power: true, users: accounts, open: function (t) { return [{ app: "notes", args: { path: "Documents/" + t("ff.f_notes") } }]; } }), tasks: [
        task("sh.try_lock", lockIt),
        { say: "sh.try_guest", done: function (e) { return e.type === "pc.signin" && e.guest; },
          hint: function (s) {
            if (s.session.locked) return s.session.choosing === w("sh.guest") ? "lock-unlock" : "lock-user:" + w("sh.guest");
            return s.menu ? "power:signout" : "menu-button";
          } }] }
    ],
    check: [
      { say: "sh.check_signout", scenario: sharedPc(MAIL), done: signOutMail.done, fail: function (e) { return e.type === "window.close" && e.app === "browser" ? "sh.why_closing" : null; }, hint: signOutMail.hint },
      options("sh.check_closing", "sh.a_", ["yes", "no"], "no", "sh.why_closing"),
      { say: "sh.check_signin", scenario: sharedPc(CLASS), done: notSaved.done, fail: notSaved.fail, hint: notSaved.hint },
      { say: "sh.check_private", scenario: sharedPc(MAIL), done: goPrivate.done, hint: goPrivate.hint },
      options("sh.check_hides", "sh.a_", ["forget", "hide"], "hide", "sh.why_hides"),
      { say: "sh.check_files", scenario: sharedPc(null, { open: filesOpen }),
        done: function (e, s) { return e.type === "bin.empty" && !pathIn(s.files, "Downloads/" + w("sh.f_letter")); },
        hint: function (s) { return pathIn(s.files, "Downloads/" + w("sh.f_letter")) ? deleteFrom("sh.f_letter")(s) : thenEmpty(s); } },
      { say: "sh.check_lock", scenario: sharedPc(null, { power: true, users: accounts }), done: lockIt.done, hint: lockIt.hint },
      options("sh.check_other", "sh.a_", ["look", "signout"], "signout", "sh.why_other")
    ]
  };

  // ------------------------------------------------------------------ Printing and PDFs

  function printPc(note, extra) {
    return function (t) {
      var s = computer(t, { keyboard: { shown: false }, printers: [{ id: "office", name: "Faya Print 900", place: t("pr.far") }, { id: "desk", name: "Faya Print 200", place: t("pr.near") }] });
      s.files.Documents[t("pr.f_rules")] = { type: "text", text: t("pr.rules") };
      s.open = [{ app: "notes", args: { path: "Documents/" + t(note) } }];
      Object.keys(extra || {}).forEach(function (k) { s[k] = typeof extra[k] === "function" ? extra[k](t) : extra[k]; });
      return s;
    };
  }
  function waiting(problem, n) {
    return { printers: function (t) { return [{ id: "desk", name: "Faya Print 200", place: t("pr.near"), problem: problem }]; },
             jobs: function (t) { var j = []; for (var i = 0; i < n; i++) j.push({ name: t("ff.f_poster"), printer: "desk" }); return j; } };
  }
  // The print window as it should be: { printer, copies, colour, sides, range }.
  function printHint(want) {
    return function (s) {
      var p = s.print;
      if (s.dialogName !== "print") return s.dialog ? "dialog:cancel" : s.focus !== "notes" ? "task:notes" : "notes-print";
      if (want.printer && p.printer !== want.printer) return "print-printer:" + want.printer;
      if (want.range && (p.all || p.range !== want.range)) return p.all ? "print-pages:some" : { target: "print-range", action: "type", text: want.range };
      if (want.copies && p.copies !== want.copies) return p.copies < want.copies ? "print-more" : "print-fewer";
      if (want.colour && p.colour !== want.colour) return "print-colour:" + want.colour;
      if (want.sides && !p.sides) return "print-sides";
      return "dialog:print";
    };
  }
  function printed(e, want) {
    return (!want.printer || e.printer === want.printer) && (!want.copies || e.copies === want.copies) && (!want.colour || e.colour === want.colour) &&
      (!want.sides || e.sides) && (!want.pages || e.pages.join() === want.pages);
  }
  function toPrint(say, note, want, why) {
    return { say: say, scenario: note ? printPc(note) : undefined, done: function (e) { return e.type === "print.job" && printed(e, want); },
             fail: function (e) { return e.type === "print.pdf" || (e.type === "print.job" && !printed(e, want)) ? why : null; }, hint: printHint(want) };
  }
  var toPdf = { done: function (e) { return e.type === "print.pdf"; }, fail: function (e) { return e.type === "print.job" ? "pr.why_pdf_paper" : null; }, hint: printHint({ printer: "pdf" }) };
  function cancelTo(n) {
    return function (s) { return s.print.queue ? s.print.jobs.length > n ? "job-cancel:" + s.print.jobs[s.print.jobs.length - 1].id : "printer-fix:desk" : "queue-button"; };
  }

  var PRINTING = {
    id: "printing-and-pdfs", group: "computers", device: "desktop", next: "phone-and-computer-together",
    steps: [
      { learn: "pr.learn_1", scenario: printPc("ff.f_price"), tasks: [
        { say: "pr.try_open", done: function (e) { return e.type === "print.open"; }, hint: printHint({}) },
        toPrint("pr.try_print", null, { printer: "desk" }, "pr.why_printer")] },
      { learn: "pr.learn_2", scenario: printPc("ff.f_price"), tasks: [
        toPrint("pr.try_copies", "ff.f_price", { copies: 3, colour: "bw" }, "pr.why_settings"),
        toPrint("pr.try_page", "pr.f_rules", { range: "2", pages: "2" }, "pr.why_settings")] },
      { learn: "pr.learn_3", scenario: printPc("ff.f_price"), tasks: [
        { say: "pr.try_pdf", done: toPdf.done, fail: toPdf.fail, hint: toPdf.hint },
        { say: "pr.try_open_pdf", done: function (e) { return e.type === "app.open" && e.app === "pdf"; },
          hint: goPc("Documents", function () { return { target: "item:" + w("ff.f_price") + ".pdf", action: "double" }; }) }] },
      { learn: "pr.learn_4", scenario: printPc("ff.f_price", waiting("paper", 3)), tasks: [
        { say: "pr.try_cancel", scenario: printPc("ff.f_price", waiting("paper", 3)), done: function (e, s) { return e.type === "job.cancel" && s.print.jobs.length === 1; },
          fail: function (e) { return e.type === "printer.fix" ? "pr.why_early" : null; }, hint: cancelTo(1) },
        { say: "pr.try_paper", done: function (e) { return e.type === "printer.fix"; }, fail: function (e) { return e.type === "job.cancel" ? "pr.why_all" : null; }, hint: cancelTo(1) }] }
    ],
    check: [
      toPrint("pr.check_print", "ff.f_price", { printer: "desk" }, "pr.why_printer"),
      toPrint("pr.check_sides", "pr.f_rules", { colour: "bw", sides: true }, "pr.why_settings"),
      toPrint("pr.check_range", "pr.f_rules", { range: "1-2", pages: "1,2" }, "pr.why_settings"),
      { say: "pr.check_pdf", scenario: printPc("ff.f_price"), done: toPdf.done, fail: toPdf.fail, hint: toPdf.hint },
      options("pr.check_why_pdf", "pr.a_", ["secret", "same", "fast"], "same", "pr.why_same"),
      options("pr.check_nothing", "pr.a_", ["again", "look"], "look", "pr.why_nothing"),
      { say: "pr.check_queue", scenario: printPc("ff.f_price", waiting("off", 2)), done: function (e) { return e.type === "print.done" && e.count === 1; },
        fail: function (e) { return e.type === "print.done" && e.count > 1 ? "pr.why_twice" : null; }, hint: cancelTo(1) }
    ]
  };

  // ------------------------------------------------------------------ Phone and computer together
  // A phone on the desk beside the computer (scenario.phone; devices/desktop-desk.js), with its cable and Faya Send.

  var CAMERA = "@phone/DCIM/Camera";
  function withPhone(extra) {
    return function (t) {
      var s = computer(t, { phone: { name: t("pct.phone"), send: true, files: { DCIM: { Camera: { "IMG_0412": { type: "image" }, "IMG_0413": { type: "image" } } }, Download: {}, Music: {} } } });
      s.files.Downloads = {};
      Object.keys(extra || {}).forEach(function (k) { s[k] = typeof extra[k] === "function" ? extra[k](t) : extra[k]; });
      return s;
    };
  }
  function shareFiles(s) { return s.desk.sheet ? "phone:files" : s.desk.plugged ? "phone:notice" : "phone:plug"; }
  // Files on the phone, a folder at a time (connecting it first).
  function goPhone(path, then) {
    return function (s) {
      if (!s.files["@phone"]) return shareFiles(s);
      return pcFiles(function (s2, f) {
        if (f.place === path) return then ? then(s2, f) : null;
        if (f.place.split("/")[0] !== "@phone" || (path + "/").indexOf(f.place + "/") !== 0) return "place:phone";
        return { target: "item:" + path.split("/")[f.place.split("/").length], action: "double" };
      })(s);
    };
  }
  function photoCopied(name) { return { done: function (e, s) { return pathIn(s.files, "Pictures/" + name); }, hint: goPhone(CAMERA, function () { return { target: "item:" + name, action: "drag", to: "place:Pictures" }; }) }; }
  var usbFiles = { done: function (e) { return e.type === "phone.usb" && e.mode === "files"; }, hint: shareFiles };
  function openSend(then) {
    return function (s) {
      if (s.dialogName === "send") return "dialog:accept";
      if (s.desk.offer) return "phone:accept";
      if (!win(s, "send")) return s.menu ? "menu-app:send" : "menu-button";
      if (!s.desk.send) return "phone:send";
      return then(s);
    };
  }

  var PHONE_AND_COMPUTER = {
    id: "phone-and-computer-together", group: "computers", device: "desktop", next: "fixing-problems-on-a-computer",
    steps: [
      { learn: "pct.learn_1", scenario: withPhone(), tasks: [
        { say: "pct.try_plug", done: function (e) { return e.type === "phone.plug"; }, hint: function () { return "phone:plug"; } },
        task("pct.try_files", usbFiles)] },
      { learn: "pct.learn_2", scenario: withPhone({ open: filesOpen }), tasks: [
        { say: "pct.try_open", done: function (e, s) { return !!files(s) && files(s).place === CAMERA; }, hint: goPhone(CAMERA) },
        task("pct.try_copy", photoCopied("IMG_0412"))] },
      { learn: "pct.learn_3", scenario: withPhone(), tasks: [
        { say: "pct.try_send", done: function (e) { return e.type === "send.done" && e.to === "computer"; }, hint: openSend(function () { return "phone:share"; }) },
        options("pct.try_internet", "pct.a_", ["needs_internet", "same_wifi"], "same_wifi", "pct.why_internet")] },
      { learn: "pct.learn_4", scenario: withPhone(), tasks: [
        { say: "pct.try_charge", done: function (e) { return e.type === "phone.usb" && e.mode === "charge"; },
          hint: function (s) { return s.desk.sheet ? "phone:charge" : s.desk.plugged ? "phone:notice" : "phone:plug"; } }] }
    ],
    check: [
      { say: "pct.check_connect", scenario: withPhone(), done: usbFiles.done, hint: usbFiles.hint },
      { say: "pct.check_copy", done: photoCopied("IMG_0413").done, hint: photoCopied("IMG_0413").hint },
      options("pct.check_unseen", "pct.a_", ["reset", "file_transfer"], "file_transfer", "pct.why_unseen"),
      { say: "pct.check_send", scenario: withPhone(), done: function (e) { return e.type === "send.done" && e.to === "phone" && e.name === w("ff.f_price"); },
        hint: openSend(function () { return "send-file:" + w("ff.f_price"); }) },
      options("pct.check_strange", "pct.a_", ["transfer", "charge"], "charge", "pct.why_strange")
    ]
  };

  // ------------------------------------------------------------------ Keyboard shortcuts (optional)
  // Two made-up websites (no pages from web/), and three windows to switch between.

  var NEWS = "https://news.faya", RECIPES = "https://recipes.faya";
  function page(t, title, key) {
    return "<h1>" + t(title) + "</h1>" + t(key).split("|").map(function (x, i) { return i % 2 ? "<p>" + x + "</p>" : "<h2>" + x + "</h2>"; }).join("");
  }
  function shortcutsPc(open) {
    return function (t) {
      var sites = {};
      sites[NEWS] = { title: t("ks.news_title"), out: page(t, "ks.news_title", "ks.news") };
      sites[RECIPES] = { title: t("ks.recipes_title"), out: page(t, "ks.recipes_title", "ks.recipes") };
      return computer(t, { keyboard: true, icons: ["files", "notes", "browser", "settings", "bin"], open: open(t),
        browser: { sites: sites, home: NEWS, start: NEWS, shortcuts: [{ title: t("ks.recipes_title"), url: RECIPES }] } });
    };
  }
  var threeWindows = shortcutsPc(function (t) {
    return [{ app: "photos", args: { path: "Pictures/" + t("ff.f_beach") } }, { app: "files" }, { app: "notes", args: { path: "Documents/" + t("ff.f_notes") } }];
  });
  var newsOpen = shortcutsPc(function () { return [{ app: "browser" }]; });
  // The recipes in a second tab, just closed: "tabs" says which are open, "closed" which were closed last.
  var recipesClosed = shortcutsPc(function () { return [{ app: "browser", args: { tabs: [NEWS], closed: [RECIPES] } }]; });
  function altTab(app) {
    return { done: function (e) { return e.type === "window.focus" && e.app === app && e.from === "alt-tab"; },
             hint: function (s) { return !s.keys.shown ? "kb-button" : s.switcher === app || !s.keys.alt ? "key:Alt" : "key:Tab"; } };
  }
  function inBrowserWindow(then) {
    return function (s) { return !win(s, "browser") ? { target: "icon:browser", action: "double" } : s.focus !== "browser" ? "task:browser" : then(s, s.apps.browser); };
  }
  function findWord(key) {
    return { done: function (e) { return e.type === "page.find" && e.count > 0 && e.text.trim().toLowerCase() === w(key); },
             hint: inBrowserWindow(function (s, b) { return b.finding ? { target: "find-text", action: "type", text: w(key) } : keys("Control", "f")(s); }) };
  }
  function browserKeys(done) { var ks = Array.prototype.slice.call(arguments, 1); return { done: done, hint: inBrowserWindow(function (s) { return keys.apply(null, ks)(s); }) }; }
  function normalSize() { var k = window.EdugameDevices.keyFor("0", w("devices.key.layout")).key; return keys("Control", k); }
  var bareDesktop = { done: function (e) { return e.type === "desktop.show" && e.on; }, hint: function (s) { return keys("Meta", "d")(s); } };
  var reopenTab = browserKeys(function (e) { return e.type === "tab.reopen"; }, "Control", "Shift", "t");

  var KEYBOARD_SHORTCUTS = {
    id: "keyboard-shortcuts", group: "computers", device: "desktop", next: "fixing-problems-on-a-computer",
    steps: [
      { learn: "ks.learn_1", scenario: threeWindows, tasks: [task("ks.try_tab", altTab("photos"))] },
      { learn: "ks.learn_2", scenario: threeWindows, tasks: [
        task("ks.try_desktop", bareDesktop),
        { say: "ks.try_back", done: function (e) { return e.type === "desktop.show" && !e.on; }, hint: bareDesktop.hint }] },
      { learn: "ks.learn_3", scenario: newsOpen, tasks: [task("ks.try_find", findWord("ks.word_1"))] },
      { learn: "ks.learn_4", scenario: newsOpen, tasks: [
        task("ks.try_new", browserKeys(function (e) { return e.type === "tab.new" && e.from === "keys"; }, "Control", "t")),
        task("ks.try_close", browserKeys(function (e) { return e.type === "tab.close"; }, "Control", "w")),
        { say: "ks.try_reopen", scenario: recipesClosed, done: reopenTab.done, hint: reopenTab.hint }] },
      { learn: "ks.learn_5", scenario: newsOpen, tasks: [
        task("ks.try_bigger", browserKeys(function (e) { return e.type === "page.zoom" && e.zoom > 100; }, "Control", "=")),
        { say: "ks.try_normal", done: function (e) { return e.type === "page.zoom" && e.zoom === 100; }, hint: inBrowserWindow(function (s) { return normalSize()(s); }) }] }
    ],
    check: [
      { say: "ks.check_tab", scenario: threeWindows, done: altTab("files").done, hint: altTab("files").hint },
      { say: "ks.check_desktop", done: bareDesktop.done, hint: bareDesktop.hint },
      { say: "ks.check_find", scenario: newsOpen, done: findWord("ks.word_2").done, hint: findWord("ks.word_2").hint },
      { say: "ks.check_reopen", scenario: recipesClosed, done: reopenTab.done, hint: reopenTab.hint },
      options("ks.check_huge", "ks.a_", ["ctrl_f", "ctrl_0", "ctrl_w"], "ctrl_0", "ks.why_huge")
    ]
  };

  // ------------------------------------------------------------------ More with windows (optional)

  function windowsPc(apps, kb) {
    return function (t) {
      return computer(t, { snap: true, desktops: true, keyboard: { shown: !!kb }, open: apps.map(function (a) {
        return a === "notes" ? { app: a, args: { path: "Documents/" + t("ff.f_notes") } } : a === "photos" ? { app: a, args: { path: "Pictures/" + t("ff.f_beach") } } : { app: a };
      }) });
    };
  }
  function half(app, side) {
    return { done: function (e) { return e.type === "window.snap" && e.app === app && e.side === side; },
             hint: function (s) {
               var x = win(s, app);
               return !x ? "menu-button" : x.min ? "task:" + app : s.focus !== app ? "task:" + app : { target: "win:" + app + ":title", action: "drag", to: "edge:" + side };
             } };
  }
  function toDesktop2(app) {
    return { done: function (e) { return e.type === "window.desktop" && e.app === app && e.n === 2; },
             hint: function (s) {
               if (s.desktops.count < 2) return s.desktops.open ? "desktop-new" : "desktops";
               if (s.desktops.at !== 0) return s.desktops.open ? "desktop:1" : "desktops";
               return s.contextMenu === "window" ? "ctx:move-to:2" : s.focus !== app ? "task:" + app : { target: "win:" + app + ":title", action: "right" };
             } };
  }
  var newDesktop = { done: function (e) { return e.type === "desktop.new"; }, hint: function (s) { return s.desktops.open ? "desktop-new" : "desktops"; } };

  var MORE_WITH_WINDOWS = {
    id: "more-with-windows", group: "computers", device: "desktop", next: "fixing-problems-on-a-computer",
    steps: [
      { learn: "mw.learn_1", scenario: windowsPc(["photos", "notes"]), tasks: [task("mw.try_left", half("notes", "left")), task("mw.try_right", half("photos", "right"))] },
      { learn: "mw.learn_2", scenario: windowsPc(["notes", "files"], true), tasks: [
        { say: "mw.try_key", done: function (e) { return e.type === "window.snap" && e.app === "files" && e.side === "right" && e.from === "keys"; },
          hint: function (s) { return s.focus !== "files" ? "task:files" : keys("Meta", "ArrowRight")(s); } }] },
      { learn: "mw.learn_3", scenario: windowsPc(["notes", "photos"]), tasks: [
        task("mw.try_new", newDesktop),
        { say: "mw.try_back", done: function (e) { return e.type === "desktop.switch" && e.n === 1; }, hint: function (s) { return s.desktops.open ? "desktop:1" : "desktops"; } },
        task("mw.try_move", toDesktop2("photos"))] }
    ],
    check: [
      { say: "mw.check_half", scenario: windowsPc(["files", "notes"]), done: half("notes", "right").done, hint: half("notes", "right").hint },
      { say: "mw.check_other", done: half("files", "left").done, hint: half("files", "left").hint },
      { say: "mw.check_new", done: newDesktop.done, hint: newDesktop.hint },
      options("mw.check_gone", "mw.a_", ["closed", "still"], "still", "mw.why_gone"),
      { say: "mw.check_move", done: toDesktop2("files").done, hint: toDesktop2("files").hint }
    ]
  };

  // ------------------------------------------------------------------ Fixing problems on a computer (the unit's review)
  // Each task starts with something wrong.

  function trouble(extra) {
    return function (t) {
      var s = computer(t, { keyboard: { shown: false }, icons: ["files", "notes", "browser", "settings", "bin"], power: true, store: { programs: ["draw", "tables"] } });
      s.browser = shortcutsPc(function () { return []; })(t).browser;
      s.files.Documents[t("fx.f_stock")] = { type: "doc", needs: "tables" };
      Object.keys(extra || {}).forEach(function (k) { s[k] = typeof extra[k] === "function" ? extra[k](t) : extra[k]; });
      return s;
    };
  }
  function noteOpen(min) { return function (t) { return [{ app: "files" }, { app: "notes", args: { path: "Documents/" + t("ff.f_notes") }, min: min }]; }; }
  function forceClose(app) {
    return { done: function (e) { return e.type === "app.force" && e.app === app; }, hint: function (s) { return s.dialogName === "frozen" ? "dialog:force" : s.focus === app ? "win:" + app + ":close" : "task:" + app; } };
  }
  function findWindow(app) { return { done: function (e, s) { return s.focus === app && (e.type === "window.focus" || e.type === "app.open"); }, hint: function () { return "task:" + app; } }; }
  var lockedOut = { locked: true, caps: true, keyboard: true, users: function (t) { return [{ name: "Aminata", password: t("fx.password") }]; } };
  var unlockIt = { done: function (e) { return e.type === "pc.unlock"; },
    hint: function (s) { return s.keys.caps ? s.keys.shown ? "key:CapsLock" : "kb-button" : s.session.typed !== w("fx.password") ? { target: "lock-password", action: "type", text: w("fx.password") } : "lock-unlock"; } };
  var soundBack = { done: function (e, s) { return e.type === "setting.change" && !s.settings.mute && s.settings.volume > 0; },
    hint: function (s) { return !s.soundPanel ? "sound-button" : s.settings.mute ? "toggle:mute" : { target: "slider:volume", action: "set", value: 60 }; } };
  function noWifi() { return { networks: [{ name: "Faya Home", internet: true }], wifiName: "Faya Home", settings: { wifi: false }, open: [{ app: "browser" }] }; }
  var wifiBack = { done: function (e, s) { return !!s.network && s.network.internet; }, hint: function (s) { return !s.networkPanel ? "net-button" : !s.settings.wifi ? "net-wifi" : "net:Faya Home"; } };
  function looseUsb(t) { var u = {}; u[t("dp.f_science")] = { type: "doc" }; return { name: USB_NAME, loose: true, files: u }; }
  var restartIt = { done: function (e) { return e.type === "pc.restart"; }, hint: function (s) { return s.menu ? "power:restart" : "menu-button"; } };

  var FIXING_ON_A_COMPUTER = {
    id: "fixing-problems-on-a-computer", group: "computers", device: "desktop", next: "using-a-browser",
    steps: [
      { learn: "fx.learn_1", scenario: trouble({ open: noteOpen(), frozen: ["notes"] }), tasks: [
        task("fx.try_frozen", forceClose("notes")),
        { say: "fx.try_reopen", done: function (e) { return e.type === "app.open" && e.app === "notes"; }, hint: function (s) { return s.menu ? "menu-app:notes" : "menu-button"; } }] },
      { learn: "fx.learn_2", scenario: trouble({ open: noteOpen(true) }), tasks: [
        task("fx.try_window", findWindow("notes")),
        { say: "fx.try_password", scenario: trouble(lockedOut), done: unlockIt.done, hint: unlockIt.hint }] },
      { learn: "fx.learn_3", scenario: trouble({ settings: { mute: true } }), tasks: [
        task("fx.try_sound", soundBack),
        { say: "fx.try_wifi", scenario: trouble(noWifi()), done: wifiBack.done, hint: wifiBack.hint }] },
      { learn: "fx.learn_4", scenario: trouble({ usb: looseUsb, open: filesOpen }), tasks: [
        { say: "fx.try_usb", done: function (e) { return e.type === "usb.push"; }, hint: function () { return "usb:push"; } },
        { say: "fx.try_file", scenario: trouble({ open: function () { return [{ app: "files", args: { place: "Documents" } }]; } }), done: function (e) { return e.type === "app.open" && e.app === "tables" && e.from === "files"; },
          hint: function (s) {
            if (s.dialog) return "dialog:ok";
            if (s.programs.indexOf("tables") < 0) return fromStore("tables").hint(s);
            return goPc("Documents", function () { return { target: "item:" + w("fx.f_stock"), action: "double" }; })(s);
          } }] },
      { learn: "fx.learn_5", scenario: trouble({ open: noteOpen() }), tasks: [
        task("fx.try_restart", restartIt),
        options("fx.try_ask", "fx.a_", ["broken", "exact"], "exact", "fx.why_ask")] }
    ],
    check: [
      { say: "fx.check_frozen", scenario: trouble({ open: noteOpen(), frozen: ["files"] }), done: forceClose("files").done, hint: forceClose("files").hint },
      { say: "fx.check_password", scenario: trouble(lockedOut), done: unlockIt.done, hint: unlockIt.hint },
      { say: "fx.check_sound", scenario: trouble({ settings: { volume: 0 } }), done: soundBack.done, hint: soundBack.hint },
      { say: "fx.check_window", scenario: trouble({ open: function (t) { return [{ app: "photos", args: { path: "Pictures/" + t("ff.f_beach") }, min: true }, { app: "files", max: true }]; } }), done: findWindow("photos").done, hint: findWindow("photos").hint },
      { say: "fx.check_usb", scenario: trouble({ usb: looseUsb, open: filesOpen }), done: openUsb.done, hint: function (s) { return s.files["@usb"] ? openUsb.hint(s) : "usb:push"; } },
      { say: "fx.check_wifi", scenario: trouble(noWifi()), done: wifiBack.done, hint: wifiBack.hint },
      options("fx.check_first", "fx.a_", ["close", "read"], "read", "fx.why_first"),
      { say: "fx.check_slow", scenario: trouble({ open: noteOpen(), frozen: ["notes"] }), done: restartIt.done, hint: restartIt.hint }
    ]
  };

  // ------------------------------------------------------------------ Using a browser (a phone's or a computer's)
  // Addresses are words (lang/): the pages are in each language's own sites (Simple English Wikipedia, Vikidia).
  // The learner chooses the device; each task has a hint for each.

  function addr(key) { return window.EdugameDevices.web.normal(w(key), null, ["box.lan"]); }
  var IIAB = "http://box.lan/home";
  function webData(t) {
    return { home: IIAB, insecure: ["box.lan"],
             shortcuts: [{ title: "Internet-in-a-Box", url: IIAB }, { title: t("ub.wiki_name"), url: t("ub.addr_main") }] };
  }
  // The device with a browser on it, and the browser open at an address when there's one.
  function browserDevice(at) {
    return function (t, kind) {
      var data = webData(t);
      if (at) data.start = at === "main" ? t("ub.addr_main") : at === "article" ? addr("ub.addr_article") : at;
      if (kind === "phone") {
        var p = { locked: false, date: t("fs.date"), notifications: [], messages: { threads: [] }, browser: data,
                  home: ["clock", "gallery", "settings", "store", "pay", "plenty-heaps", "bobo-na-mi"] };
        if (at) p.open = { app: "browser" };
        return p;
      }
      var c = computer(t, { icons: ["files", "notes", "browser", "settings", "bin"], browser: data });
      if (at) c.open = [{ app: "browser" }];
      return c;
    };
  }
  function host(url) { return String(url || "").split("/")[2]; }
  function aLink(b) {          // a link on the page to another page of the same site that's here
    var mine = (b.links || []).filter(function (l) { return host(l) === host(b.url) && l !== b.url; });
    return mine[0] || (b.links || [])[0];
  }
  function browserOf(s) { return s.apps ? s.apps.browser : s.app === "browser" ? s.appState : null; }

  // A hint for each device: the computer's, then the phone's (each has the browser open first).
  function both(pc, phone) {
    return function (s, kind) { return kind === "phone" ? phone(s) : pc(s); };
  }
  function pcBrowser(then) {
    return function (s) {
      var b = win(s, "browser");
      if (!b) return { target: "icon:browser", action: "double" };
      if (s.contextMenu) return s.contextMenu === "link" ? "ctx:new-tab" : null;
      if (b.min || s.focus !== "browser") return "task:browser";
      return then(s, s.apps.browser);
    };
  }
  // On the phone: open Browser, and close a menu or the tabs when the task doesn't need them (keep says which).
  function phoneBrowser(then, keep) {
    return function (s) {
      if (s.view !== "app" || s.app !== "browser") return s.view === "home" || s.view === "drawer" ? "app:browser" : "nav:home";
      var b = s.appState;
      keep = keep || "";
      if ((b.menu && keep !== "menu") || (b.linkMenu && keep !== "link") || (b.view === "tabs" && keep !== "tabs")) return "nav:back";
      return then(s, b);
    };
  }
  var openBrowser = both(function (s) { return s.menu ? "menu-app:browser" : { target: "icon:browser", action: "double" }; },
                         function (s) { return s.view === "home" || s.view === "drawer" ? "app:browser" : "nav:home"; });
  var toWiki = both(pcBrowser(function (s, b) { return b.url !== IIAB ? "browser-home" : "link:" + addr("ub.addr_main"); }),
                    phoneBrowser(function (s, b) { return b.url !== IIAB ? "browser-home" : "link:" + addr("ub.addr_main"); }));
  function typeAddress(key) {
    var h = function (s, b) { return { target: "address", action: "type", text: w(key), enter: true }; };
    return both(pcBrowser(h), phoneBrowser(h));
  }
  function goBack(to) {
    return both(pcBrowser(function (s, b) { return to && b.url === to() ? "browser-forward" : "browser-back"; }),
                phoneBrowser(function (s, b) {
                  if (to && b.url === to()) return b.menu ? "menu:forward" : "browser-menu";
                  return "nav:back";
                }, "menu"));
  }
  var linkInNewTab = both(pcBrowser(function (s, b) { return { target: "link:" + aLink(b), action: "ctrl-click" }; }),
                          phoneBrowser(function (s, b) { return b.linkMenu ? "ctx:new-tab" : { target: "link:" + aLink(b), action: "hold" }; }, "link"));
  var newTabButton = both(pcBrowser(function () { return "tab-new"; }),
                          phoneBrowser(function (s, b) { return b.view === "tabs" ? "tab-new" : "tabs-button"; }, "tabs"));
  function switchTab(which) {
    return both(pcBrowser(function (s, b) { return "tab:" + which(b); }),
                phoneBrowser(function (s, b) { return b.view === "tabs" ? "tab:" + which(b) : "tabs-button"; }, "tabs"));
  }
  var closeTab = both(pcBrowser(function (s, b) { return "tab-close:" + b.active; }),
                      phoneBrowser(function (s, b) { return b.view === "tabs" ? "tab-close:" + b.active : "tabs-button"; }, "tabs"));
  function lastTab(b) { return b.tabs.length - 1; }

  var BROWSER = {
    id: "using-a-browser", group: "internet", device: "either", next: "networks",
    steps: [
      { learn: "ub.learn_1", scenario: browserDevice(null), tasks: [
        { say: "ub.try_open", done: function (e) { return e.type === "app.open" && e.app === "browser"; }, hint: openBrowser }] },
      { learn: { desktop: "ub.learn_2", phone: "ub.learn_2_phone" }, scenario: browserDevice(IIAB), tasks: [
        { say: "ub.try_wiki", done: function (e) { return e.type === "page.open" && e.url === addr("ub.addr_main"); }, hint: toWiki },
        { say: "ub.try_back", done: function (e) { return e.type === "page.open" && e.from === "back"; }, hint: goBack() }] },
      { learn: { desktop: "ub.learn_3", phone: "ub.learn_3_phone" }, scenario: browserDevice(IIAB), tasks: [
        { say: "ub.try_address", done: function (e) { return e.type === "page.open" && e.from === "address" && e.url === addr("ub.addr_try"); },
          hint: typeAddress("ub.addr_try") }] },
      { learn: { desktop: "ub.learn_4", phone: "ub.learn_4_phone" }, scenario: browserDevice("article"), tasks: [
        { say: { desktop: "ub.try_tab", phone: "ub.try_tab_phone" }, done: function (e) { return e.type === "tab.new" && e.from !== "link" && e.from !== "setup"; }, hint: newTabButton },
        { say: "ub.try_first_tab", done: function (e) { return e.type === "tab.switch" && e.tab === 0; }, hint: switchTab(function () { return 0; }) },
        { say: { desktop: "ub.try_link_tab", phone: "ub.try_link_tab_phone" }, done: function (e) { return e.type === "link.tap" && e.newTab; }, hint: linkInNewTab }] },
      { learn: "ub.learn_5", scenario: browserDevice("main"), tasks: [] }
    ],
    check: [
      { say: "ub.check_open", scenario: browserDevice(null), done: function (e) { return e.type === "app.open" && e.app === "browser"; }, hint: openBrowser },
      { say: "ub.check_wiki", done: function (e) { return e.type === "page.open" && e.url === addr("ub.addr_main"); }, hint: toWiki },
      { say: "ub.check_back", done: function (e) { return e.type === "page.open" && e.from === "back" && e.url === IIAB; },
        hint: goBack(function () { return IIAB; }) },
      { say: "ub.check_address", done: function (e) { return e.type === "page.open" && e.from === "address" && e.url === addr("ub.addr_article"); },
        hint: typeAddress("ub.addr_article") },
      { say: "ub.check_link", done: function (e) { return e.type === "page.open" && e.from === "link" && e.found && host(e.url) === host(addr("ub.addr_article")); },
        hint: both(pcBrowser(function (s, b) { return b.url !== addr("ub.addr_article") ? { target: "address", action: "type", text: w("ub.addr_article"), enter: true } : "link:" + aLink(b); }),
                   phoneBrowser(function (s, b) { return b.url !== addr("ub.addr_article") ? { target: "address", action: "type", text: w("ub.addr_article"), enter: true } : "link:" + aLink(b); })) },
      { say: "ub.check_back_article", done: function (e) { return e.type === "page.open" && e.from === "back" && e.url === addr("ub.addr_article"); },
        hint: goBack(function () { return addr("ub.addr_article"); }) },
      { say: { desktop: "ub.check_new_tab", phone: "ub.check_new_tab_phone" }, done: function (e) { return e.type === "link.tap" && e.newTab; }, hint: linkInNewTab },
      { say: "ub.check_switch", done: function (e, s) { var b = browserOf(s); return e.type === "tab.switch" && b && e.tab === b.tabs.length - 1; },
        hint: switchTab(lastTab) },
      { say: "ub.check_close", done: function (e) { return e.type === "tab.close"; }, hint: closeTab }
    ]
  };

  // ------------------------------------------------------------------ Networks, and Data: sizes and speeds
  // The devices' networks (scenario.networks, D.net): a home Wi-Fi with the internet, a school library's Wi-Fi with
  // only its Internet-in-a-Box, and a phone's hotspot. Pages that can't be reached say why.

  var BOX = "http://box.lan/home";
  function networks(t) {
    return [{ name: "Faya Home", internet: true },
            { name: t("nw.net_library"), internet: false, local: ["box.lan"], router: "192.168.1.1" },
            { name: t("nw.net_hotspot"), internet: true }];
  }
  // A device with networks: wifi says what it's on ("" for Wi-Fi off), data whether the phone's mobile data is on.
  function netDevice(wifi, data, extra) {
    return function (t, kind) {
      var name = wifi === "library" ? t("nw.net_library") : wifi === "hotspot" ? t("nw.net_hotspot") : wifi;
      var s = browserDevice(null)(t, kind);
      s.networks = networks(t);
      s.wifiName = name || undefined;
      s.settings = kind === "phone" ? { wifi: !!name, data: !!data } : { wifi: !!name };
      if (kind === "phone") { s.networks = s.networks.slice(0, 2); s.hotspotName = t("nw.net_hotspot"); s.dock = ["phone", "messages", "browser", "camera"]; }
      Object.keys(extra || {}).forEach(function (k) { s[k] = typeof extra[k] === "function" ? extra[k](t, kind) : extra[k]; });
      return s;
    };
  }
  // Joining a Wi-Fi network: Settings > Network and internet on the phone, the taskbar's Wi-Fi button on the computer.
  function phoneSettings(page, then) {
    return function (s) {
      if (s.shade) return "nav:back";
      if (s.dialog) return "dialog:ok";
      if (s.app !== "settings" || s.view !== "app") return s.view === "home" || s.view === "drawer" ? "app:settings" : "nav:home";
      if (s.appState && s.appState.page === page) return then(s);
      return s.appState && s.appState.page ? "app-back" : "settings:" + page;
    };
  }
  function joinWifi(key) {
    return both(function (s) {
      var name = w(key);
      if (!s.networkPanel) return "net-button";
      return s.settings.wifi ? "net:" + name : "net-wifi";
    }, phoneSettings("network", function (s) { return s.settings.wifi ? "wifi:" + w(key) : "toggle:wifi"; }));
  }
  function joined(key) { return function (e) { return e.type === "wifi.connect" && e.name === w(key); }; }
  function onWifi(s, key) { return !!s.network && s.network.wifi === w(key); }
  // On the right network first, then the browser.
  function thenBrowse(key, address) {
    var go = typeAddress(address);
    var join = joinWifi(key);
    return function (s, kind) { return onWifi(s, key) ? go(s, kind) : join(s, kind); };
  }
  function pageOpened(url, found) {
    return function (e) { return e.type === "page.open" && e.url === url() && (found === undefined || e.found === found); };
  }
  var boxUrl = function () { return BOX; };
  var tryUrl = function () { return addr("ub.addr_try"); };
  var mainUrl = function () { return addr("ub.addr_main"); };

  var NETWORKS = {
    id: "networks", group: "internet", device: "either", next: "data-sizes-and-speeds",
    steps: [
      { learn: { desktop: "nw.learn_1", phone: "nw.learn_1_phone" }, scenario: netDevice("", false), tasks: [
        { say: "nw.try_home", done: function (e, s) { return onWifi(s, "nw.net_home"); }, hint: joinWifi("nw.net_home") }] },   // a phone may join it by itself: it knows it
      { learn: "nw.learn_2", scenario: netDevice("Faya Home", false), tasks: [
        { say: "nw.try_library", done: joined("nw.net_library"), hint: joinWifi("nw.net_library") },
        { say: "nw.try_box", done: pageOpened(boxUrl, true), hint: thenBrowse("nw.net_library", "nw.addr_box") }] },
      { learn: { desktop: "nw.learn_3", phone: "nw.learn_3_phone" }, scenario: netDevice("library", false), tasks: [
        { say: "nw.try_internet", done: function (e) { return e.type === "page.open" && e.offline === "no-internet"; },
          hint: thenBrowse("nw.net_library", "ub.addr_try") },
        { say: "nw.try_box_wiki", done: pageOpened(mainUrl, true), hint: thenBrowse("nw.net_library", "ub.addr_main") },
        options("nw.try_meaning", "nw.a_", ["broken", "box_only", "password"], "box_only", "nw.why_meaning")] },
      { learn: { desktop: "nw.learn_4", phone: "nw.learn_4_phone" }, scenario: netDevice("", true), tasks: [
        { say: { desktop: "nw.try_hotspot", phone: "nw.try_hotspot_phone" },
          done: function (e) { return (e.type === "setting.change" && e.key === "hotspot" && e.value) || (e.type === "page.open" && e.found && e.url === tryUrl()); },
          hint: both(function (s) { return thenBrowse("nw.net_hotspot", "ub.addr_try")(s, "desktop"); },
                     phoneSettings("network", function () { return "toggle:hotspot"; })) },
        options("nw.try_whose", "nw.a_", ["free", "phone_data", "school"], "phone_data", "nw.why_whose")] },
      { learn: "nw.learn_5", scenario: netDevice("library", false), tasks: [
        options("nw.try_local", "nw.a_", ["wikipedia", "box_lan", "vikidia"], "box_lan", "nw.why_local"),
        options("nw.try_router", "nw.a_", ["router_change", "router_owner"], "router_owner", "nw.why_router")] }
    ],
    check: [
      { say: "nw.check_library", scenario: netDevice("", false), done: joined("nw.net_library"), hint: joinWifi("nw.net_library") },
      { say: "nw.check_box", done: pageOpened(boxUrl, true), hint: thenBrowse("nw.net_library", "nw.addr_box") },
      options("nw.check_meaning", "nw.a_", ["password", "broken", "box_only"], "box_only", "nw.why_meaning"),
      { say: "nw.check_internet", done: pageOpened(tryUrl, true), hint: thenBrowse("nw.net_home", "ub.addr_try") },
      options("nw.check_local", "nw.a_", ["box_lan", "vikidia", "wikipedia"], "box_lan", "nw.why_local"),
      options("nw.check_whose", "nw.a_", ["phone_data", "school", "free"], "phone_data", "nw.why_whose"),
      options("nw.check_free", "nw.a_", ["video_data", "box_wifi", "hotspot"], "box_wifi", "nw.why_free")
    ]
  };

  // Data: what the devices have used this month (by app), and the speed of the phone's network (3G).
  function dataUsage(t, kind) {
    return { used: 2900, bundle: kind === "phone" ? 3072 : undefined,
             apps: [[t("dt.app_video"), 2150], ["FayaChat", 310], [t("dt.app_browser"), 260], [t("dt.app_updates"), 140], ["Faya Money", 40]] };
  }
  var dataDevice = netDevice("", true, { dataUsage: dataUsage, gen: "3G" });
  function pcSettings(then) {
    return function (s) {
      var set = win(s, "settings");
      if (!set) return s.menu ? "menu-app:settings" : { target: "icon:settings", action: "double" };
      if (set.min || s.focus !== "settings") return "task:settings";
      return then(s);
    };
  }
  var openUsage = {
    done: function (e) { return e.type === "settings.page" && e.page === "data"; },
    hint: both(pcSettings(function () { return "settings:data"; }), phoneSettings("data", function () { return null; }))
  };
  var saveData = {
    done: function (e) { return e.type === "setting.change" && (e.key === "saver" || e.key === "metered") && e.value; },
    hint: both(pcSettings(function () { return "toggle:metered"; }), phoneSettings("data", function () { return "toggle:saver"; }))
  };

  var DATA = {
    id: "data-sizes-and-speeds", group: "internet", device: "either", next: "searching",
    steps: [
      { learn: "dt.learn_1", scenario: dataDevice, tasks: [
        options("dt.try_biggest", "dt.a_", ["kb900", "mb50", "gb2"], "gb2", "dt.why_biggest"),
        options("dt.try_songs", "dt.a_", ["n2", "n20", "n200"], "n200", "dt.why_songs")] },
      { learn: { desktop: "dt.learn_2", phone: "dt.learn_2_phone" }, scenario: dataDevice, tasks: [
        { say: { desktop: "dt.try_usage", phone: "dt.try_usage_phone" }, done: openUsage.done, hint: openUsage.hint },
        options("dt.try_most", "dt.a_", ["chat", "video", "browser"], "video", "dt.why_most")] },
      { learn: { desktop: "dt.learn_3", phone: "dt.learn_3_phone" }, scenario: dataDevice, tasks: [
        { say: { desktop: "dt.try_save", phone: "dt.try_save_phone" }, done: saveData.done, hint: saveData.hint },
        options("dt.try_helps", "dt.a_", ["brightness", "low_quality", "delete_chats"], "low_quality", "dt.why_helps")] },
      { learn: "dt.learn_4", scenario: dataDevice, tasks: [
        options("dt.try_fastest", "dt.a_", ["g2", "g3", "g4"], "g4", "dt.why_fastest"),
        options("dt.try_time", "dt.a_", ["s5", "s40", "m40"], "s40", "dt.why_time")] }
    ],
    check: [
      options("dt.check_biggest", "dt.a_", ["mb700", "gb1", "kb500"], "gb1", "dt.why_check_biggest"),
      options("dt.check_days", "dt.a_", ["d2", "d4", "d40"], "d4", "dt.why_days"),
      { say: { desktop: "dt.check_usage", phone: "dt.check_usage_phone" }, scenario: dataDevice, done: openUsage.done, hint: openUsage.hint },
      options("dt.check_most", "dt.a_", ["video", "browser", "chat"], "video", "dt.why_most"),
      { say: { desktop: "dt.check_save", phone: "dt.check_save_phone" }, done: saveData.done, hint: saveData.hint },
      options("dt.check_little", "dt.a_", ["video_call", "chat_message", "app_update"], "chat_message", "dt.why_little"),
      options("dt.check_bits", "dt.a_", ["megabytes", "megabits"], "megabits", "dt.why_bits"),
      options("dt.check_time", "dt.a_", ["s6", "s50", "m15"], "s50", "dt.why_check_time")
    ]
  };

  // ------------------------------------------------------------------ Typing on a phone
  // Messages with the pretend on-screen keyboard (devices/keyboard.js): the hints press its keys one at a time.

  var NUMBER = "555 0187";
  function typingPhone(extra) {
    return function (t) {
      var x = { locked: false, notifications: [], keyboard: true, open: { app: "messages", args: { thread: "mum" } },
        messages: { threads: [
          { id: "mum", name: t("ty.mum"), messages: [{ text: t("ty.mum_1"), time: "08:02" }] },
          { id: "ama", name: "Ama", messages: [{ text: t("ty.ama_1"), time: "07:40" }] }] } };
      Object.keys(extra || {}).forEach(function (k) { x[k] = typeof extra[k] === "function" ? extra[k](t) : extra[k]; });
      return firstSteps(t, x);
    };
  }
  function kbOf(s) { return s.keyboard && s.keyboard.open ? s.keyboard : null; }
  var SYM = "1234567890@#%_&-+()/*\"':;!?";
  // The next key to press so that the reply box says `goal` (typed from the end), then Send.
  function typeHint(goal, then) {
    return function (s) {
      if (s.view !== "app" || s.app !== "messages") return s.view === "home" || s.view === "drawer" ? "app:messages" : "nav:home";
      var a = s.appState;
      if (!a.thread) return "thread:" + (then && then.thread || "mum");
      var g = typeof goal === "function" ? goal() : goal;
      return typeInto(s, "reply", g, function () { return then && then.after ? then.after(s) : "send"; });
    };
  }
  // The next key to press so that the text box `target` says `g` (typed from the end), then done(s).
  function typeInto(s, target, g, done) {
    var kb = kbOf(s);
    if (!kb || kb.box.target !== target) return target;
    var b = kb.box, text = b.text;
    // The keyboard starts a sentence with a capital: either is right for the first letter.
    if (text && text.charAt(0).toLowerCase() === g.charAt(0).toLowerCase()) g = text.charAt(0) + g.slice(1);
    if (text === g) return done(s);
    if (b.caret !== text.length && !b.selection) return target + ":end";
    if (g.indexOf(text) !== 0) return "key:backspace";
    var c = g.charAt(text.length), low = c.toLowerCase();
    if (kb.page === "num") return "key:" + c;                  // a number pad: every key is there
    if (kb.popup) return "accent:" + low;
    if (c === " ") return "key:space";
    if (c === "." || c === ",") return "key:" + c;
    if (SYM.indexOf(c) >= 0) return kb.page === "abc" ? "key:sym" : kb.page === "sym2" ? "key:sym" : "key:" + c;
    if (kb.page !== "abc") return "key:abc";
    var upper = c !== low;
    if (upper && kb.shift === "off") return "key:shift";
    if (!upper && kb.shift !== "off" && text) return "key:shift";
    var base = low.normalize ? low.normalize("NFD").replace(/[\u0300-\u036f]/g, "") : low;
    if (base !== low) return { target: "key:" + base, action: "hold" };
    return "key:" + low;
  }
  function sent(goal) {
    return function (e) {
      var g = typeof goal === "function" ? goal() : goal;
      return e.type === "message.send" && e.text.toLowerCase() === g.toLowerCase();
    };
  }
  function typeTask(say, goal, extra) {
    var task = { say: say, done: sent(goal), hint: typeHint(goal) };
    Object.keys(extra || {}).forEach(function (k) { task[k] = extra[k]; });
    return task;
  }
  // Typing the start of a word, then tapping it in the suggestions.
  function suggestHint(key, start) {
    return function (s) {
      var kb = kbOf(s), word = w(key).toLowerCase();
      if (kb) {
        var i = kb.suggestions.map(function (x) { return String(x).toLowerCase(); }).indexOf(word);
        if (i >= 0 && kb.box.text.toLowerCase() === word.slice(0, start)) return "suggestion:" + i;
      }
      var cap = word.charAt(0).toUpperCase() + word.slice(1, start);
      return typeHint(cap, { after: function () { return "key:backspace"; } })(s);
    };
  }
  var keepTeh = {
    done: function (e) { return e.type === "kb.undo"; },
    hint: function (s) {
      var kb = kbOf(s);
      if (kb && kb.suggestions[0] === "Teh" && kb.box.text.slice(-w("ty.undo_fixed").length - 1) === w("ty.undo_fixed") + " ") return "suggestion:0";
      return typeHint("Teh", { after: function () { return "key:space"; } })(s);
    }
  };
  var copyNumber = {
    done: function (e) { return e.type === "text.copy"; },
    hint: function (s) {
      if (s.view !== "app" || s.app !== "messages") return s.view === "home" ? "app:messages" : "nav:home";
      if (s.appState.thread !== "mum") return s.appState.thread ? "nav:back" : "thread:mum";
      return s.appState.holding === 1 ? "copy-it" : { target: "copy:1", action: "hold" };
    }
  };
  var pasteIt = {
    done: function (e) { return e.type === "text.paste"; },
    hint: function (s) {
      if (s.view !== "app" || s.app !== "messages") return s.view === "home" ? "app:messages" : "nav:home";
      if (s.appState.thread !== "ama") return s.appState.thread ? "nav:back" : "thread:ama";
      var kb = kbOf(s);
      if (kb && kb.box.menu) return "edit:paste";
      return { target: "reply:end", action: "hold" };
    }
  };
  // The draft ends "Mondya": touch and hold it, then type the right word over it.
  var fixWord = {
    done: function (e, s) { return e.type === "text.input" && e.text === w("ty.draft_fixed"); },
    hint: function (s) {
      var kb = kbOf(s), draft = w("ty.draft"), wrong = w("ty.draft_wrong");
      if (kb && kb.box.selection === wrong) return typeHint(w("ty.draft_fixed"))(s);
      if (kb && kb.box.text.indexOf(draft.slice(0, draft.length - wrong.length)) === 0 && kb.box.text !== draft && !kb.box.selection) return typeHint(w("ty.draft_fixed"))(s);
      return { target: "reply:char:" + (draft.length - wrong.length + 1), action: "hold" };
    }
  };
  var TYPING = {
    id: "typing-on-a-phone", group: "phones", next: "phone-settings",
    steps: [
      { learn: "ty.learn_1", scenario: typingPhone(), tasks: [
        typeTask("ty.try_hello", function () { return w("ty.hello"); })] },
      { learn: "ty.learn_2", scenario: typingPhone(), tasks: [
        typeTask("ty.try_time", function () { return w("ty.time"); }),
        typeTask("ty.try_ok", "OK"),
        options("ty.try_caps", "ty.a_", ["once", "twice"], "twice", "ty.why_caps")] },
      { learn: "ty.learn_3", scenario: typingPhone(), tasks: [
        typeTask("ty.try_accent", function () { return w("ty.accent_word"); }),
        { say: "ty.try_suggest", done: function (e) { return e.type === "kb.suggestion" && e.word.toLowerCase() === w("ty.suggest_word").toLowerCase(); },
          hint: suggestHint("ty.suggest_word", 3) },
        { say: "ty.try_undo", done: keepTeh.done, hint: keepTeh.hint }] },
      { learn: "ty.learn_4", scenario: typingPhone({ messages: function (t) { return { threads: [
          { id: "mum", name: t("ty.mum"), messages: [{ text: t("ty.mum_1"), time: "08:02" }, { text: t("ty.mum_number", { n: NUMBER }), time: "08:05" }] },
          { id: "ama", name: "Ama", messages: [{ text: t("ty.ama_2"), time: "08:10" }] }],
          draft: { mum: t("ty.draft") } }; } }), tasks: [
        { say: "ty.try_fix", done: fixWord.done, hint: fixWord.hint },
        { say: "ty.try_copy", done: copyNumber.done, hint: copyNumber.hint },
        { say: "ty.try_paste", done: pasteIt.done, hint: pasteIt.hint }] }
    ],
    check: [
      typeTask("ty.check_meet", function () { return w("ty.meet"); }, { scenario: typingPhone() }),
      typeTask("ty.check_accent", function () { return w("ty.accent_check"); }),
      { say: "ty.check_suggest", done: function (e) { return e.type === "kb.suggestion" && e.word.toLowerCase() === w("ty.suggest_check").toLowerCase(); },
        hint: suggestHint("ty.suggest_check", 3) },
      options("ty.check_caps", "ty.a_", ["twice", "once"], "twice", "ty.why_caps"),
      options("ty.check_autocorrect", "ty.a_", ["send_anyway", "tap_typed"], "tap_typed", "ty.why_autocorrect"),
      { say: "ty.check_copy", scenario: typingPhone({ messages: function (t) { return { threads: [
          { id: "mum", name: t("ty.mum"), messages: [{ text: t("ty.mum_1"), time: "08:02" }, { text: t("ty.mum_number", { n: NUMBER }), time: "08:05" }] },
          { id: "ama", name: "Ama", messages: [{ text: t("ty.ama_2"), time: "08:10" }] }] }; } }),
        done: copyNumber.done, hint: copyNumber.hint },
      { say: "ty.check_paste", done: pasteIt.done, hint: pasteIt.hint }
    ]
  };

  // ------------------------------------------------------------------ Phone settings

  var SETTINGS_PHONE = unlocked({ home: ["clock", "gallery", "settings", "store", "pay", "plenty-heaps", "bobo-na-mi"] });
  function setTo(page, key, value) {
    return { done: function (e) { return e.type === "setting.change" && e.key === key && e.value === value; },
             hint: phoneSettings(page, function () { return typeof value === "boolean" ? "toggle:" + key : "choice:" + key + ":" + value; }) };
  }
  function sliderTo(page, key, value, test) {
    return { done: function (e) { return e.type === "setting.change" && e.key === key && test(e.value); },
             hint: phoneSettings(page, function () { return { target: "slider:" + key, action: "set", value: value }; }) };
  }
  // With TalkBack on, everything takes a double tap.
  var talkbackOff = {
    done: function (e) { return e.type === "setting.change" && e.key === "talkback" && e.value === false; },
    hint: function (s) {
      var h = phoneSettings("accessibility", function () { return "toggle:talkback"; })(s);
      if (!s.settings.talkback) return h;
      return { target: typeof h === "string" ? h : h.target, action: "double" };
    }
  };
  var zoomIn = {
    done: function (e) { return e.type === "magnify.zoom" && e.on; },
    hint: phoneSettings("accessibility", function (s) { return s.settings.magnify ? { target: "app-title", action: "triple" } : "toggle:magnify"; })
  };
  function task(say, x) { return { say: say, done: x.done, hint: x.hint }; }
  var PHONE_SETTINGS = {
    id: "phone-settings", group: "phones", next: "files-on-a-phone",
    steps: [
      { learn: "ps.learn_1", scenario: SETTINGS_PHONE, tasks: [
        task("ps.try_font", setTo("display", "font", "large")),
        task("ps.try_timeout", setTo("display", "timeout", "2m"))] },
      { learn: "ps.learn_2", scenario: SETTINGS_PHONE, tasks: [
        task("ps.try_vibrate", setTo("sound", "mode", "vibrate")),
        task("ps.try_media", sliderTo("sound", "media", 0, function (v) { return v === 0; })),
        options("ps.try_dnd", "ps.a_", ["alarm_silent", "alarm_rings"], "alarm_rings", "ps.why_dnd")] },
      { learn: "ps.learn_3", scenario: SETTINGS_PHONE, tasks: [
        task("ps.try_saver", setTo("battery", "batterySaver", true)),
        options("ps.try_most", "ps.a_", ["screen", "texts"], "screen", "ps.why_most")] },
      { learn: "ps.learn_4", scenario: SETTINGS_PHONE, tasks: [
        task("ps.try_talkback", setTo("accessibility", "talkback", true)),
        task("ps.try_talkback_off", talkbackOff),
        task("ps.try_zoom", zoomIn)] },
      { learn: "ps.learn_5", scenario: SETTINGS_PHONE, tasks: [
        task("ps.try_captions", setTo("accessibility", "captions", true)),
        task("ps.try_hold", setTo("accessibility", "hold", "long")),
        options("ps.try_speak", "ps.a_", ["talkback_writes", "mic"], "mic", "ps.why_speak")] }
    ],
    check: [
      task("ps.check_font", setTo("display", "font", "largest")),
      task("ps.check_dark", setTo("display", "dark", true)),
      task("ps.check_silent", setTo("sound", "mode", "silent")),
      task("ps.check_saver", setTo("battery", "batterySaver", true)),
      options("ps.check_dnd", "ps.a_", ["alarm_rings", "alarm_silent"], "alarm_rings", "ps.why_dnd"),
      task("ps.check_talkback", setTo("accessibility", "talkback", true)),
      task("ps.check_talkback_off", talkbackOff),
      task("ps.check_captions", setTo("accessibility", "captions", true)),
      options("ps.check_stuck", "ps.a_", ["volume_keys", "new_phone"], "volume_keys", "ps.why_stuck")
    ].map(function (x, i) { if (i === 0) x.scenario = SETTINGS_PHONE; return x; })
  };

  // ------------------------------------------------------------------ Computer settings

  function pcSet(key, value) {
    return { done: function (e) { return e.type === "setting.change" && e.key === key && e.value === value; },
             hint: pcSettings(function () { return typeof value === "boolean" ? "toggle:" + key : "choice:" + key + ":" + value; }) };
  }
  function pcSlider(key, value, test) {
    return { done: function (e) { return e.type === "setting.change" && e.key === key && test(e.value); },
             hint: pcSettings(function () { return { target: "slider:" + key, action: "set", value: value }; }) };
  }
  var soundPanelDown = {
    done: function (e) { return e.type === "setting.change" && e.key === "volume" && e.value <= 30; },
    hint: function (s) { return s.soundPanel ? { target: "slider:volume", action: "set", value: 20 } : "sound-button"; }
  };
  var readerSays = { done: function (e) { return e.type === "reader.say"; }, hint: pcSettings(function () { return "toggle:dark"; }) };
  var PC_SETTINGS_SCENE = function (t) { return computer(t, { icons: ["files", "notes", "browser", "settings", "bin"] }); };
  var COMPUTER_SETTINGS = {
    id: "computer-settings", group: "computers", device: "desktop", next: "files-on-a-computer",
    steps: [
      { learn: "pcs.learn_1", scenario: PC_SETTINGS_SCENE, tasks: [
        task("pcs.try_scale", pcSet("scale", 125)),
        task("pcs.try_night", pcSet("nightLight", true))] },
      { learn: "pcs.learn_2", scenario: PC_SETTINGS_SCENE, tasks: [
        task("pcs.try_volume", soundPanelDown),
        task("pcs.try_mute", pcSet("mute", true))] },
      { learn: "pcs.learn_3", scenario: PC_SETTINGS_SCENE, tasks: [
        task("pcs.try_sleep", pcSet("sleep", "1h")),
        task("pcs.try_saver", pcSet("energySaver", true)),
        options("pcs.try_sleep_or_off", "pcs.a_", ["shut_down", "sleep"], "sleep", "pcs.why_sleep")] },
      { learn: "pcs.learn_4", scenario: PC_SETTINGS_SCENE, tasks: [
        task("pcs.try_reader", pcSet("reader", true)),
        task("pcs.try_hear", readerSays),
        task("pcs.try_reader_off", pcSet("reader", false)),
        task("pcs.try_contrast", pcSet("contrast", true))] },
      { learn: "pcs.learn_5", scenario: PC_SETTINGS_SCENE, tasks: [
        task("pcs.try_sticky", pcSet("stickyKeys", true)),
        task("pcs.try_captions", pcSet("captions", true)),
        options("pcs.try_shift", "pcs.a_", ["virus", "offer"], "offer", "pcs.why_shift")] }
    ],
    check: [
      task("pcs.check_scale", pcSet("scale", 150)),
      task("pcs.check_brightness", pcSlider("brightness", 40, function (v) { return v <= 50; })),
      task("pcs.check_volume", soundPanelDown),
      task("pcs.check_saver", pcSet("energySaver", true)),
      task("pcs.check_magnifier", pcSet("magnifier", true)),
      task("pcs.check_captions", pcSet("captions", true)),
      options("pcs.check_reader", "pcs.a_", ["magnifier", "reader"], "reader", "pcs.why_reader"),
      options("pcs.check_sleep_or_off", "pcs.a_", ["sleep", "shut_down"], "sleep", "pcs.why_sleep")
    ].map(function (x, i) { if (i === 0) x.scenario = PC_SETTINGS_SCENE; return x; })
  };

  // ------------------------------------------------------------------ Searching (Faya Search)

  function searchDevice(t, kind) {
    var s = browserDevice("main")(t, kind);
    s.search = {
      ads: [{ title: t("sr.ad_title"), url: "https://cure-fast.faya/malaria", description: t("sr.ad_text"), words: t("sr.ad_words").split(" ") }],
      also: [{ title: t("sr.fake_title"), url: "https://" + t("sr.fake_host") + "/wiki/" + t("sr.fake_page"), description: t("sr.fake_text"),
               words: t("sr.fake_words").split(" ") }]
    };
    return s;
  }
  function searched(key) {
    return function (e) {
      if (e.type !== "page.open" || !EdugameDevices.search.handles(e.url)) return false;
      var q = EdugameDevices.search.query(e.url).toLowerCase();
      return w(key).toLowerCase().split(" ").every(function (x) { return q.indexOf(x) >= 0; });
    };
  }
  function pageAt(key) { return function (e) { return e.type === "page.open" && e.found !== false && e.url === addr(key); }; }
  // Search for something (typing it in the address bar), then open a result.
  function searchHint(key) {
    var h = function (s, b) { return { target: "address", action: "type", text: w(key), enter: true }; };
    return both(pcBrowser(h), phoneBrowser(h));
  }
  function resultHint(queryKey, pageKey) {
    var h = function (s, b) {
      var onResults = b.url && EdugameDevices.search.handles(b.url) && EdugameDevices.search.query(b.url).toLowerCase() === w(queryKey).toLowerCase();
      return onResults ? "link:" + addr(pageKey) : { target: "address", action: "type", text: w(queryKey), enter: true };
    };
    return both(pcBrowser(h), phoneBrowser(h));
  }
  var didYouMean = {
    done: function (e) { return e.type === "page.open" && EdugameDevices.search.handles(e.url) && EdugameDevices.search.query(e.url).toLowerCase() === w("sr.fixed").toLowerCase(); },
    hint: both(pcBrowser(function (s, b) {
      return b.url && EdugameDevices.search.handles(b.url) && EdugameDevices.search.query(b.url) === w("sr.typo") ? "link:" + EdugameDevices.search.url(w("sr.fixed")) :
        { target: "address", action: "type", text: w("sr.typo"), enter: true }; }),
      phoneBrowser(function (s, b) {
      return b.url && EdugameDevices.search.handles(b.url) && EdugameDevices.search.query(b.url) === w("sr.typo") ? "link:" + EdugameDevices.search.url(w("sr.fixed")) :
        { target: "address", action: "type", text: w("sr.typo"), enter: true }; }))
  };
  var SEARCHING = {
    id: "searching", group: "internet", device: "either", next: "downloading-files",
    steps: [
      { learn: "sr.learn_1", scenario: searchDevice, tasks: [
        { say: "sr.try_search", done: searched("sr.q_malaria"), hint: searchHint("sr.q_malaria") },
        { say: "sr.try_open", done: pageAt("sr.page_malaria"), hint: resultHint("sr.q_malaria", "sr.page_malaria") }] },
      { learn: "sr.learn_2", scenario: searchDevice, tasks: [
        { say: "sr.try_typo", done: didYouMean.done, hint: didYouMean.hint },
        options("sr.try_words", "sr.a_", ["question", "keywords"], "keywords", "sr.why_words")] },
      { learn: "sr.learn_3", scenario: searchDevice, tasks: [
        { say: "sr.try_real", done: pageAt("sr.page_malaria"), hint: resultHint("sr.q_cure", "sr.page_malaria") },
        options("sr.try_ad", "sr.a_", ["best", "paid"], "paid", "sr.why_ad"),
        options("sr.try_fake", "sr.a_", ["real", "fake"], "fake", "sr.why_fake")] },
      { learn: "sr.learn_4", scenario: searchDevice, tasks: [
        { say: "sr.try_site", done: pageAt("sr.page_dict"), hint: resultHint("sr.q_site", "sr.page_dict") },
        options("sr.try_quotes", "sr.a_", ["any_order", "together"], "together", "sr.why_quotes")] }
    ],
    check: [
      { say: "sr.check_search", scenario: searchDevice, done: pageAt("sr.page_cassava"), hint: resultHint("sr.q_cassava", "sr.page_cassava") },
      { say: "sr.check_typo", done: didYouMean.done, hint: didYouMean.hint },
      { say: "sr.check_site", done: pageAt("sr.page_dict"), hint: resultHint("sr.q_site", "sr.page_dict") },
      options("sr.check_ad", "sr.a_", ["paid", "best"], "paid", "sr.why_ad"),
      options("sr.check_fake", "sr.a_", ["fake", "real"], "fake", "sr.why_fake"),
      options("sr.check_minus", "sr.a_", ["without", "with"], "without", "sr.why_minus"),
      options("sr.check_words", "sr.a_", ["keywords", "question"], "keywords", "sr.why_words")
    ]
  };

  // ------------------------------------------------------------------ Calls and messages, Short codes, Useful codes
  // The Phone app (devices/apps/dialer.js). Numbers have 555 in them; carriers, their codes, and names are made up.

  var NUM = { me: "555 0100", me2: "555 0177", mum: "555 0142", ama: "555 0193", musa: "555 0168", stranger: "555 0188", wrong: "555 0139" };
  function plainNum(n) { return String(n || "").replace(/[^0-9*#+]/g, ""); }
  var CARD = "482103975562", CARD2 = "730518264409", PAY_PIN = "2580";

  // Faya Mobile's codes (made up): a menu at *555#, and loading airtime from a card at *555*<card number>#.
  function fayaCodes(t) {
    function bundle(id, what, price, left) {
      return { id: id + "-confirm", text: t("sc.bundle_confirm", { what: what, price: price }), reply: {
        "1": { id: id + "-done", text: t("sc.bundle_done", { what: what, left: left }) },
        "2": { id: id + "-no", text: t("sc.nothing_bought") } } };
    }
    return {
      "*555#": { id: "main", text: t("sc.menu_main"), reply: {
        "1": { id: "balance", text: t("sc.balance") },
        "2": { id: "bundles", text: t("sc.menu_bundles"), reply: { "1": bundle("bundle1", t("sc.bundle_small"), "KL 5", "KL 18.50"),
                                                                   "2": bundle("bundle2", t("sc.bundle_big"), "KL 20", "KL 3.50") } },
        "3": { id: "number", text: t("sc.my_number", { number: NUM.me }) },
        "4": { id: "pay", text: t("sc.menu_pay"), reply: {
          "1": { id: "send-number", text: t("sc.send_number"), any: { id: "send-amount", text: t("sc.send_amount"), any: {
            id: "send-pin", text: t("sc.send_pin"), any: { id: "send-confirm", text: t("sc.send_confirm"), reply: {
              "1": { id: "send-done", text: t("sc.send_done") }, "2": { id: "send-no", text: t("sc.send_no") } } } } } },
          "2": { id: "pay-balance", text: t("sc.pay_balance") } } } } },
      "*555*{n}#": { id: "card", text: t("sc.card_done") }
    };
  }
  function fayaNames(t) { var n = {}; n[plainNum(NUM.ama)] = t("sc.name_ama"); n[plainNum(NUM.wrong)] = t("sc.name_wrong"); n[plainNum(NUM.mum)] = t("sc.name_mum"); return n; }
  function telecomCodes(t) {
    return { "*444#": { id: "t-main", text: t("sc.t_menu"), reply: { "1": { id: "t-balance", text: t("sc.t_balance") }, "2": { id: "t-bundles", text: t("sc.t_bundles") } } } };
  }

  // A phone with the Phone app: two SIMs (dual: true) or one, contacts, and what the step adds (phone: {...}, more).
  function callScene(o) {
    o = o || {};
    return function (t) {
      var sims = [{ carrier: "Faya Mobile", number: NUM.me, known: o.numberKnown !== false, codes: fayaCodes(t), names: fayaNames(t) }];
      if (o.dual) sims.push({ carrier: "Faya Telecom", number: NUM.me2, codes: telecomCodes(t) });
      var phone = { sims: sims, imei: ["35 291207 412836 4", "35 291207 412837 2"],
        contacts: [{ id: "mum", name: t("cm.mum"), number: NUM.mum }, { id: "ama", name: "Ama", number: NUM.ama }],
        calls: [{ number: NUM.mum, type: "in", time: t("day.yesterday") }], noAnswer: [], emergencyContacts: [] };
      Object.keys(o.phone || {}).forEach(function (k) { phone[k] = typeof o.phone[k] === "function" ? o.phone[k](t) : o.phone[k]; });
      var x = { locked: !!o.locked, pin: "2580", date: t("fs.date"), keyboard: true, phone: phone, network: "Faya Mobile",
        home: ["clock", "gallery", "settings", "store", "pay", "plenty-heaps", "bobo-na-mi"],
        notifications: o.notifications ? o.notifications(t) : [],
        messages: { threads: [{ id: "ama", name: "Ama", number: NUM.ama, messages: [{ text: t("cm.ama_text"), time: "08:20" }] }].concat(o.threads ? o.threads(t) : []) } };
      if (o.open) x.open = o.open;
      return x;
    };
  }

  // In the Phone app, then then(state, the app's state).
  function phoneApp(then) {
    return function (s) {
      if (s.shade) return "nav:back";
      if (s.view !== "app" || s.app !== "phone") return s.view === "home" || s.view === "drawer" ? "app:phone" : "nav:home";
      return then(s, s.appState);
    };
  }
  // Away from anything in the way: a code's reply, the SIM question, a call, a page.
  function clear(a, sim) {
    if (a.ussd) return a.ussd.waiting ? "ussd-cancel" : "ussd-ok";
    if (a.choosing) return "sim:" + ((sim || 0) + 1);
    if (a.call) return a.call.state === "ringing" ? "call-decline" : "call-end";
    return null;
  }
  function callContact(id, sim) {
    return phoneApp(function (s, a) {
      if (a.choosing) return "sim:" + ((sim || 0) + 1);
      var c = clear(a, sim);
      if (c) return c;
      if (a.adding) return "app-back";
      if (a.contact === id) return "contact-call";
      if (a.contact) return "app-back";
      return a.tab !== "contacts" ? "tab:contacts" : "contact:" + id;
    });
  }
  function onKeypad(a, number) {
    if (a.contact || a.adding) return "app-back";
    if (a.tab !== "keypad") return "tab:keypad";
    var typed = a.typed;
    if (typed === number) return "dial-call";
    if (number.indexOf(typed) === 0) return "dial:" + number.charAt(typed.length);
    return "dial-delete";
  }
  function dialHint(number, sim) {
    return phoneApp(function (s, a) {
      if (a.choosing) return "sim:" + ((sim || 0) + 1);
      return clear(a, sim) || onKeypad(a, plainNum(number));
    });
  }
  // Dial a code and answer its menu: replies by the menu's id ({ main: "1" }).
  function codeHint(code, replies, sim) {
    return phoneApp(function (s, a) {
      if (a.ussd && a.ussd.waiting) {
        var r = replies && replies[a.ussd.id];
        return r !== undefined ? typeInto(s, "ussd-reply", r, function () { return "ussd-send"; }) : "ussd-cancel";
      }
      if (a.choosing) return "sim:" + ((sim || 0) + 1);
      return clear(a, sim) || onKeypad(a, code);
    });
  }
  function started(number, extra) {
    return function (e) {
      return e.type === "call.start" && plainNum(e.number) === plainNum(number) && (!extra || extra(e));
    };
  }
  var endCall = { done: function (e) { return e.type === "call.end"; }, hint: phoneApp(function (s, a) { return a.call ? "call-end" : null; }) };
  function reached(id, test) { return function (e) { return e.type === "ussd.node" && e.id === id && (!test || test(e)); }; }

  var CALLS = {
    id: "calls-and-messages", group: "phones", next: "chat-apps",
    steps: [
      { learn: "cm.learn_1", scenario: callScene(), tasks: [
        { say: "cm.try_call", done: started(NUM.mum), hint: callContact("mum") },
        { say: "cm.try_end", done: endCall.done, hint: endCall.hint },
        { say: "cm.try_keypad", done: started(NUM.ama), hint: dialHint(NUM.ama) }] },
      { learn: "cm.learn_2", pictures: ["sim-tray", "sim", "sd-card"], scenario: callScene({ dual: true }), tasks: [
        { say: "cm.try_sim2", done: started(NUM.mum, function (e) { return e.sim === 1; }), hint: callContact("mum", 1) },
        options("cm.try_tray", "cm.a_", ["sim_or_sd", "battery"], "sim_or_sd", "cm.why_tray")] },
      { learn: "cm.learn_3", scenario: callScene({ open: { app: "phone", args: { incoming: { number: NUM.ama } } } }), tasks: [
        { say: "cm.try_answer", done: function (e) { return e.type === "call.answer" && e.by === "you"; },
          hint: phoneApp(function (s, a) { return a.call && a.call.state === "ringing" ? "call-answer" : null; }) },
        { say: "cm.try_hang_up", done: endCall.done, hint: endCall.hint },
        { say: "cm.try_missed", scenario: callScene({ phone: { calls: [{ number: NUM.musa, type: "missed", time: "09:38" }, { number: NUM.mum, type: "in", time: "08:02" }],
            contacts: function (t) { return [{ id: "mum", name: t("cm.mum"), number: NUM.mum }, { id: "ama", name: "Ama", number: NUM.ama }, { id: "musa", name: "Musa", number: NUM.musa }]; } },
            notifications: function (t) { return [{ id: "missed", app: "phone", title: t("cm.missed_title"), text: "Musa", open: { view: "recents" } }]; } }),
          done: started(NUM.musa), hint: phoneApp(function (s, a) { return clear(a) || (a.contact || a.adding ? "app-back" : a.tab !== "recents" ? "tab:recents" : "recent:0"); }) },
        options("cm.try_why_missed", "cm.a_", ["call_back", "broken"], "call_back", "cm.why_missed")] },
      { learn: "cm.learn_4", scenario: callScene({ phone: { calls: [{ number: NUM.musa, type: "in", time: "09:15" }] } }), tasks: [
        { say: "cm.try_save", done: function (e) { return e.type === "contact.add" && e.name.toLowerCase() === "musa" && plainNum(e.number) === plainNum(NUM.musa); },
          hint: phoneApp(function (s, a) {
            var c = clear(a);
            if (c) return c;
            if (a.adding) return typeInto(s, "contact-name", "Musa", function () { return "contact-save"; });
            if (a.contact) return "app-back";
            return a.tab !== "recents" ? "tab:recents" : "recent-add:0";
          }) },
        { say: "cm.try_message", done: function (e) { return e.type === "message.open" && e.thread === "ama"; },
          hint: phoneApp(function (s, a) { return clear(a) || (a.adding ? "app-back" : a.contact === "ama" ? "contact-message" : a.contact ? "app-back" : a.tab !== "contacts" ? "tab:contacts" : "contact:ama"); }) },
        { say: "cm.try_call_back", done: function (e) { return e.type === "thread.call" && e.thread === "ama"; },
          hint: function (s) {
            if (s.view === "app" && s.app === "messages" && s.appState) return s.appState.thread === "ama" ? "thread-call" : s.appState.thread ? "app-back" : "thread:ama";
            return s.view === "home" || s.view === "drawer" ? "app:messages" : "nav:home";
          } },
        options("cm.try_sms", "cm.a_", ["one", "three"], "three", "cm.why_sms")] },
      { learn: "cm.learn_5", scenario: callScene({ locked: true }), tasks: [
        { say: "cm.try_emergency", done: function (e) { return e.type === "emergency.open"; },
          hint: function (s) { return s.view === "lock" && !s.emergency ? (s.pinPad ? "nav:back" : "lock-emergency") : null; } },
        { say: "cm.try_112", done: function (e) { return e.type === "call.start" && e.emergency; },
          hint: function (s) {
            if (!s.emergency) return s.view === "lock" ? (s.pinPad ? "nav:back" : "lock-emergency") : null;
            var a = s.appState;
            if (a.call) return null;
            if (a.info) return "app-back";
            return onKeypad({ tab: "keypad", typed: a.typed }, "112");
          } },
        { say: "cm.try_end_emergency", done: endCall.done, hint: function (s) { return s.appState && s.appState.call ? "call-end" : null; } },
        { say: "cm.try_ice", scenario: callScene(), done: function (e) { return e.type === "emergency.contact" && e.id === "mum"; },
          hint: phoneSettings("emergency", function (s) { return s.appState.picking ? "emergency-pick:mum" : "emergency-add"; }) },
        options("cm.try_help", "cm.a_", ["save_local", "only_wait"], "save_local", "cm.why_help")] }
    ],
    check: [
      { say: "cm.check_call", scenario: callScene(), done: started(NUM.ama), hint: callContact("ama") },
      { say: "cm.check_end", done: endCall.done, hint: endCall.hint },
      { say: "cm.check_answer", scenario: callScene({ open: { app: "phone", args: { incoming: { number: NUM.mum } } } }),
        done: function (e) { return e.type === "call.answer" && e.by === "you"; },
        hint: phoneApp(function (s, a) { return a.call && a.call.state === "ringing" ? "call-answer" : null; }) },
      { say: "cm.check_save", scenario: callScene({ phone: { calls: [{ number: NUM.stranger, type: "missed", time: "10:02" }] } }),
        done: function (e) { return e.type === "contact.add" && e.name.toLowerCase() === w("cm.check_name").toLowerCase(); },
        hint: phoneApp(function (s, a) {
          var c = clear(a);
          if (c) return c;
          if (a.adding) return typeInto(s, "contact-name", w("cm.check_name"), function () { return "contact-save"; });
          if (a.contact) return "app-back";
          return a.tab !== "recents" ? "tab:recents" : "recent-add:0";
        }) },
      { say: "cm.check_sim2", scenario: callScene({ dual: true }), done: started(NUM.ama, function (e) { return e.sim === 1; }), hint: callContact("ama", 1) },
      { say: "cm.check_emergency", scenario: callScene({ locked: true }), done: function (e) { return e.type === "emergency.open"; },
        hint: function (s) { return s.view === "lock" && !s.emergency ? (s.pinPad ? "nav:back" : "lock-emergency") : null; } },
      options("cm.check_sms", "cm.a_", ["three", "one"], "three", "cm.why_sms"),
      options("cm.check_ice", "cm.a_", ["finder", "nobody"], "finder", "cm.why_ice")
    ]
  };

  var SHORT_CODES = {
    id: "short-codes", group: "phones", next: "useful-codes",
    steps: [
      { learn: "sc.learn_1", scenario: callScene(), tasks: [
        { say: "sc.try_balance", done: reached("balance"), hint: codeHint("*555#", { main: "1" }) },
        options("sc.try_internet", "sc.a_", ["no_internet", "needs_data"], "no_internet", "sc.why_internet")] },
      { learn: "sc.learn_2", scenario: callScene(), tasks: [
        { say: "sc.try_bundle", done: reached("bundle1-done"), hint: codeHint("*555#", { main: "2", bundles: "1", "bundle1-confirm": "1" }) },
        options("sc.try_gone", "sc.a_", ["again", "lost"], "again", "sc.why_gone")] },
      { learn: "sc.learn_3", scenario: callScene(), tasks: [
        { say: "sc.try_card", done: reached("card"), hint: codeHint("*555*" + CARD + "#") },
        options("sc.try_card_safe", "sc.a_", ["keep_secret", "read_out"], "keep_secret", "sc.why_card")] },
      { learn: "sc.learn_4", scenario: callScene(), tasks: [
        { say: "sc.try_send", done: reached("send-done", function (e) { return plainNum(e.answers[2]) === plainNum(NUM.ama) && e.answers[3] === "20"; }),
          hint: codeHint("*555#", { main: "4", pay: "1", "send-number": plainNum(NUM.ama), "send-amount": "20", "send-pin": PAY_PIN, "send-confirm": "1" }) },
        { say: "sc.try_wrong", done: reached("send-no", function (e) { return plainNum(e.answers[2]) === plainNum(NUM.wrong); }),
          hint: codeHint("*555#", { main: "4", pay: "1", "send-number": plainNum(NUM.wrong), "send-amount": "20", "send-pin": PAY_PIN, "send-confirm": "2" }) },
        options("sc.try_pin", "sc.a_", ["never", "tell"], "never", "sc.why_pin")] },
      { learn: "sc.learn_5", scenario: callScene({ dual: true }), tasks: [
        { say: "sc.try_sim2", done: function (e) { return e.type === "ussd.end" && e.invalid && e.sim === 1 && e.code === "*555#"; }, hint: codeHint("*555#", {}, 1) },
        { say: "sc.try_telecom", done: reached("t-balance"), hint: codeHint("*444#", { "t-main": "1" }, 1) },
        options("sc.try_find", "sc.a_", ["ask_carrier", "same_everywhere"], "ask_carrier", "sc.why_find")] }
    ],
    check: [
      { say: "sc.check_balance", scenario: callScene(), done: reached("balance"), hint: codeHint("*555#", { main: "1" }) },
      { say: "sc.check_bundle", done: reached("bundle2-done"), hint: codeHint("*555#", { main: "2", bundles: "2", "bundle2-confirm": "1" }) },
      { say: "sc.check_card", done: reached("card", function (e) { return e.answers[0] === CARD2; }), hint: codeHint("*555*" + CARD2 + "#") },
      { say: "sc.check_send", done: reached("send-done", function (e) { return plainNum(e.answers[2]) === plainNum(NUM.mum) && e.answers[3] === "50"; }),
        hint: codeHint("*555#", { main: "4", pay: "1", "send-number": plainNum(NUM.mum), "send-amount": "50", "send-pin": PAY_PIN, "send-confirm": "1" }) },
      options("sc.check_internet", "sc.a_", ["needs_data", "no_internet"], "no_internet", "sc.why_internet"),
      options("sc.check_pin", "sc.a_", ["tell", "never"], "never", "sc.why_pin"),
      options("sc.check_find", "sc.a_", ["same_everywhere", "ask_carrier"], "ask_carrier", "sc.why_find")
    ]
  };

  function mmiDone(kind, test) { return function (e) { return e.type === "mmi" && e.kind === kind && (!test || test(e)); }; }
  var scamThread = function (t) { return [{ id: "prize", name: NUM.stranger, number: NUM.stranger, unread: true, messages: [{ text: t("uc.scam_text", { code: "**21*" + plainNum(NUM.stranger) + "#" }), time: "09:12" }] }]; };
  var tipsThread = function (t) { return [{ id: "tips", name: "55500", number: "55500", unread: true, messages: [{ text: t("uc.tips_1"), time: t("day.yesterday") }, { text: t("uc.tips_2"), time: "07:00" }] }]; };
  var forwarded = callScene({ phone: { forwarding: NUM.stranger } });
  function deleteThread(id) {
    return function (s) {
      if (s.dialog) return "dialog:delete";
      if (s.view === "app" && s.app === "messages" && s.appState) return s.appState.thread === id ? "thread-delete" : s.appState.thread ? "app-back" : "thread:" + id;
      return s.view === "home" || s.view === "drawer" ? "app:messages" : "nav:home";
    };
  }
  var USEFUL_CODES = {
    id: "useful-codes", group: "phones", next: "fixing-problems-on-a-phone",
    steps: [
      { learn: "uc.learn_1", scenario: callScene({ dual: true }), tasks: [
        { say: "uc.try_imei", done: mmiDone("imei"), hint: codeHint("*#06#") },
        options("uc.try_imei_use", "uc.a_", ["stolen", "airtime"], "stolen", "uc.why_imei")] },
      { learn: "uc.learn_2", scenario: callScene({ numberKnown: false }), tasks: [
        { say: "uc.try_about", done: function (e) { return e.type === "settings.page" && e.page === "about"; },
          hint: phoneSettings("about", function () { return null; }) },
        { say: "uc.try_number", done: reached("number"), hint: codeHint("*555#", { main: "3" }) }] },
      { learn: "uc.learn_3", scenario: forwarded, tasks: [
        { say: "uc.try_check", done: mmiDone("forwarding-check"), hint: codeHint("*#21#") },
        { say: "uc.try_cancel", done: mmiDone("forwarding-off"), hint: codeHint("##002#") },
        { say: "uc.try_check_again", done: mmiDone("forwarding-check", function (e) { return !e.forwarding; }), hint: codeHint("*#21#") }] },
      { learn: "uc.learn_4", scenario: callScene({ threads: scamThread }), tasks: [
        options("uc.try_what", "uc.a_", ["forward", "prize"], "forward", "uc.why_what"),
        { say: "uc.try_delete", done: function (e) { return e.type === "message.delete" && e.thread === "prize"; }, hint: deleteThread("prize") },
        options("uc.try_dialled", "uc.a_", ["check_cancel", "nothing"], "check_cancel", "uc.why_dialled")] },
      { learn: "uc.learn_5", scenario: callScene({ threads: tipsThread }), tasks: [
        { say: "uc.try_stop", done: function (e) { return e.type === "message.send" && e.thread === "tips" && e.text.toUpperCase() === w("uc.stop").toUpperCase(); },
          hint: typeHint(function () { return w("uc.stop"); }, { thread: "tips" }) },
        options("uc.try_short", "uc.a_", ["may_cost", "always_free"], "may_cost", "uc.why_short")] },
      { learn: "uc.learn_6", scenario: callScene(), tasks: [
        { say: "uc.try_pin", done: mmiDone("pin-change", function (e) { return e.ok; }), hint: codeHint("**04*1234*2580*2580#") },
        options("uc.try_puk", "uc.a_", ["guess", "ask_carrier"], "ask_carrier", "uc.why_puk")] }
    ],
    check: [
      { say: "uc.check_imei", scenario: callScene(), done: mmiDone("imei"), hint: codeHint("*#06#") },
      { say: "uc.check_forwarding", scenario: forwarded, done: mmiDone("forwarding-off"), hint: codeHint("##002#") },
      { say: "uc.check_number", scenario: callScene({ numberKnown: false }), done: reached("number"), hint: codeHint("*555#", { main: "3" }) },
      options("uc.check_code", "uc.a_", ["nothing", "forward"], "forward", "uc.why_what"),
      options("uc.check_stranger", "uc.a_", ["dial", "dont_dial"], "dont_dial", "uc.why_stranger"),
      options("uc.check_imei_use", "uc.a_", ["airtime", "stolen"], "stolen", "uc.why_imei"),
      options("uc.check_short", "uc.a_", ["always_free", "may_cost"], "may_cost", "uc.why_short"),
      options("uc.check_pin", "uc.a_", ["use_number", "see_photos"], "use_number", "uc.why_pin"),
      options("uc.try_puk", "uc.a_", ["ask_carrier", "guess"], "ask_carrier", "uc.why_puk")
    ]
  };

  // ------------------------------------------------------------------ Office programs: Documents (Faya Writer)
  // Faya Writer is a pretend word processor (devices/apps/desktop-writer.js): a real editable page, checked as it changes.

  function writerOf(s) { return s.apps ? s.apps.writer : null; }
  function officePc(o) {
    o = o || {};
    return function (t) {
      var c = computer(t, { icons: ["files", "writer", "notes", "browser", "settings", "bin"], writer: { fixes: o.fixes ? o.fixes(t) : {} } });
      if (o.docs) o.docs(t).forEach(function (d) { c.files.Documents[d.name] = { type: "doc", format: d.format, html: d.html, text: "" }; });
      if (o.html) c.open = [{ app: "writer", args: { html: o.html(t) } }];
      if (o.max && c.open) c.open[0].max = true;
      return c;
    };
  }
  function para(s, key) {
    var wr = writerOf(s), text = typeof key === "function" ? key() : w(key);
    return wr ? wr.paragraphs.filter(function (p) { return p.text === text; })[0] || null : null;
  }
  // Faya Writer open and in front, nothing in the way, then then(state, writer).
  function inWriter(then) {
    return function (s) {
      var wr = writerOf(s);
      if (s.dialog) return "dialog:cancel";
      if (!wr) return s.menu ? "menu-app:writer" : { target: "icon:writer", action: "double" };
      if (win(s, "writer").min || s.focus !== "writer") return "task:writer";
      return then(s, wr);
    };
  }
  function noPanel(wr, keep) {
    if (wr.menu && wr.menu !== keep) return "w-" + wr.menu;
    if (wr.panel && wr.panel !== keep) return wr.panel === "save" ? "w-save-cancel" : wr.panel === "open" ? "w-open-close" : wr.panel === "find" ? "w-find-close" : "w-spell-close";
    return null;
  }
  function allText(wr) { return wr.paragraphs.map(function (p) { return p.text; }).join("\n").replace(/\n+$/, ""); }
  // Type until the page says lines (one per paragraph).
  function typeLines(lines) {
    return inWriter(function (s, wr) {
      var n = noPanel(wr);
      if (n) return n;
      var goal = (typeof lines === "function" ? lines() : lines).join("\n"), cur = allText(wr);
      if (cur === goal) return null;
      if (goal.indexOf(cur) === 0) return { target: "w-page", action: "keys", at: "end", text: goal.slice(cur.length) };
      return { target: "w-page", action: "keys", clear: true, text: goal };
    });
  }
  function linesAre(lines) {
    return function (e, s) { var wr = writerOf(s); return !!wr && /^writer\./.test(e.type) && allText(wr) === (typeof lines === "function" ? lines() : lines).join("\n"); };
  }
  // Select a piece of text, then then(state, writer) (a toolbar button, or typing over it).
  function selected(text, then, to) {
    return inWriter(function (s, wr) {
      var n = noPanel(wr, wr.menu);
      if (n) return n;
      if (wr.menu) return then(s, wr);
      var want = typeof text === "function" ? text() : text;
      if (to ? wr.selection.indexOf(want) === 0 && wr.selection.length > want.length : wr.selection === want) return then(s, wr);
      return { target: "w-page", action: "select", text: want, until: to ? (typeof to === "function" ? to() : to) : undefined };
    });
  }
  function fromMenu(menu, item) {
    return function (s, wr) { return wr.menu === menu ? item : "w-" + menu; };
  }
  // Save (or export) with a name and a type, from the File menu.
  function saveHint(name, format, item) {
    return inWriter(function (s, wr) {
      if (wr.panel === "save") {
        var want = typeof name === "function" ? name() : name;
        if (wr.saving.name !== want) return { target: "w-save-name", action: "type", text: want };
        if (format !== "pdf" && wr.saving.format !== format) return "w-type:" + format;
        return "w-save-ok";
      }
      var n = noPanel(wr, "file");
      if (n) return n;
      return wr.menu === "file" ? item || "w-save-as" : "w-file";
    });
  }
  function savedAs(name, format) {
    return function (e) { return e.type === "writer.save" && e.name === (typeof name === "function" ? name() : name) + "." + format; };
  }
  function esc(x) { return String(x).replace(/[&<>]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]; }); }
  function htmlOf(t, list) { return list.map(function (x) { return "<" + x[0] + ">" + esc(t(x[1])) + "</" + x[0] + ">"; }).join(""); }

  var wdOpen = { done: function (e) { return e.type === "app.open" && e.app === "writer"; }, hint: inWriter(function () { return null; }) };
  var wdEdit = officePc({ html: function (t) { return htmlOf(t, [["h1", "wd.title"], ["p", "wd.edit_line"]]); } });
  var wdPrices = officePc({ docs: function (t) { return [{ name: t("wd.prices") + ".docx", format: "docx", html: htmlOf(t, [["h1", "wd.prices"], ["p", "wd.price_1"], ["p", "wd.price_2"]]) }]; } });
  function editedLine(key) { return function () { return [w("wd.title"), w(key)]; }; }
  var openPrices = {
    done: function (e) { return e.type === "writer.open" && /\.docx$/.test(e.path); },
    hint: function (s) {
      var wr = writerOf(s);
      if (wr && wr.path && /\.docx$/.test(wr.path)) return null;
      return goPc("Documents", function () { return { target: "item:" + w("wd.prices") + ".docx", action: "double" }; })(s);
    }
  };
  var WRITING = {
    id: "writing-a-document", group: "office", device: "desktop", next: "formatting-text",
    steps: [
      { learn: "wd.learn_1", scenario: officePc(), tasks: [
        { say: "wd.try_open", done: wdOpen.done, hint: wdOpen.hint },
        { say: "wd.try_title", done: linesAre(function () { return [w("wd.title")]; }), hint: typeLines(function () { return [w("wd.title")]; }) },
        { say: "wd.try_line", done: linesAre(function () { return [w("wd.title"), w("wd.line")]; }), hint: typeLines(function () { return [w("wd.title"), w("wd.line")]; }) }] },
      { learn: "wd.learn_2", scenario: wdEdit, tasks: [
        { say: "wd.try_change", done: linesAre(editedLine("wd.edit_changed")),
          hint: selected(function () { return w("wd.edit_from"); }, function () { return { target: "w-page", action: "keys", text: w("wd.edit_to") }; }) },
        { say: "wd.try_delete", done: linesAre(editedLine("wd.edit_deleted")),
          hint: selected(function () { return w("wd.edit_word"); }, function () { return { target: "w-page", action: "keys", key: "Backspace" }; }) },
        { say: "wd.try_undo", done: function (e, s) { return e.type === "writer.undo" && linesAre(editedLine("wd.edit_changed"))(e, s); },
          hint: inWriter(function (s, wr) { return noPanel(wr) || "w-undo"; }) }] },
      { learn: "wd.learn_3", scenario: wdEdit, tasks: [
        { say: "wd.try_save", done: savedAs(function () { return w("wd.save_name"); }, "docx"), hint: saveHint(function () { return w("wd.save_name"); }, "docx", "w-save") },
        options("wd.try_type", "wd.a_", ["docx", "pdf"], "docx", "wd.why_type")] },
      { learn: "wd.learn_4", scenario: wdPrices, tasks: [
        { say: "wd.try_open_file", done: openPrices.done, hint: openPrices.hint },
        { say: "wd.try_add", done: linesAre(function () { return [w("wd.prices"), w("wd.price_1"), w("wd.price_2"), w("wd.price_3")]; }),
          hint: typeLines(function () { return [w("wd.prices"), w("wd.price_1"), w("wd.price_2"), w("wd.price_3")]; }) },
        { say: "wd.try_save_again", done: function (e) { return e.type === "writer.save" && !e.as; },
          hint: inWriter(function (s, wr) { return noPanel(wr, "file") || (wr.menu === "file" ? "w-save" : "w-file"); }) }] }
    ],
    check: [
      { say: "wd.check_type", scenario: officePc({ html: function () { return ""; } }), done: linesAre(function () { return [w("wd.check_title"), w("wd.check_line")]; }),
        hint: typeLines(function () { return [w("wd.check_title"), w("wd.check_line")]; }) },
      { say: "wd.check_save", done: savedAs(function () { return w("wd.check_name"); }, "odt"), hint: saveHint(function () { return w("wd.check_name"); }, "odt", "w-save") },
      { say: "wd.check_open", scenario: wdPrices, done: openPrices.done, hint: openPrices.hint },
      { say: "wd.check_add", done: linesAre(function () { return [w("wd.prices"), w("wd.price_1"), w("wd.price_2"), w("wd.price_3")]; }),
        hint: typeLines(function () { return [w("wd.prices"), w("wd.price_1"), w("wd.price_2"), w("wd.price_3")]; }) },
      { say: "wd.check_save_again", done: function (e) { return e.type === "writer.save" && !e.as; },
        hint: inWriter(function (s, wr) { return noPanel(wr, "file") || (wr.menu === "file" ? "w-save" : "w-file"); }) },
      options("wd.check_type_q", "wd.a_", ["pdf", "docx"], "docx", "wd.why_type"),
      options("wd.check_undo", "wd.a_", ["undo", "retype"], "undo", "wd.why_undo")
    ]
  };

  // Formatting: a notice for a shop's opening, to make look right.
  function noticeHtml(t) {
    return htmlOf(t, [["p", "ft.l_title"], ["p", "ft.l_intro"], ["p", "ft.l_head"], ["p", "ft.i1"], ["p", "ft.i2"], ["p", "ft.i3"], ["p", "ft.l_tea"]]);
  }
  var notice = officePc({ html: noticeHtml, max: true });
  function fmt(paraKey, test) { return function (e, s) { var p = para(s, paraKey); return /^writer\./.test(e.type) && !!p && test(p); }; }
  function wordIn(wordKey, then) { return selected(function () { return w(wordKey); }, then); }
  function paraSel(paraKey, then) { return selected(function () { return w(paraKey); }, then); }
  function button(b) { return function () { return b; }; }
  var FORMATTING = {
    id: "formatting-text", group: "office", device: "desktop", next: "checking-a-document",
    steps: [
      { learn: "ft.learn_1", scenario: notice, tasks: [
        { say: "ft.try_bold", done: fmt("ft.l_intro", function (p) { return p.marks.bold === w("ft.w_bold"); }), hint: wordIn("ft.w_bold", button("w-bold")) },
        { say: "ft.try_italic", done: fmt("ft.l_intro", function (p) { return p.marks.italic === w("ft.w_italic"); }), hint: wordIn("ft.w_italic", button("w-italic")) },
        options("ft.try_first", "ft.a_", ["select_first", "button_first"], "select_first", "ft.why_first")] },
      { learn: "ft.learn_2", scenario: notice, tasks: [
        { say: "ft.try_title", done: fmt("ft.l_title", function (p) { return p.style === "title"; }), hint: paraSel("ft.l_title", fromMenu("style", "w-style:title")) },
        { say: "ft.try_heading", done: fmt("ft.l_head", function (p) { return p.style === "heading"; }), hint: paraSel("ft.l_head", fromMenu("style", "w-style:heading")) },
        options("ft.try_why_heading", "ft.a_", ["heading", "big_bold"], "heading", "ft.why_heading")] },
      { learn: "ft.learn_3", scenario: notice, tasks: [
        { say: "ft.try_center", done: fmt("ft.l_title", function (p) { return p.align === "center"; }), hint: paraSel("ft.l_title", button("w-align:center")) },
        { say: "ft.try_size", done: fmt("ft.l_tea", function (p) { return p.size === 18; }), hint: paraSel("ft.l_tea", fromMenu("size", "w-size:18")) },
        { say: "ft.try_color", done: fmt("ft.l_tea", function (p) { return p.color === "red"; }), hint: paraSel("ft.l_tea", fromMenu("color", "w-color:red")) }] },
      { learn: "ft.learn_4", scenario: notice, tasks: [
        { say: "ft.try_bullets", done: function (e, s) { return ["ft.i1", "ft.i2", "ft.i3"].every(function (k) { var p = para(s, k); return p && p.list === "bullets"; }); },
          hint: selected(function () { return w("ft.i1"); }, button("w-bullets"), function () { return w("ft.i3"); }) },
        options("ft.try_numbers", "ft.a_", ["numbers", "bullets"], "numbers", "ft.why_numbers")] }
    ],
    check: [
      { say: "ft.check_title", scenario: notice, done: fmt("ft.l_title", function (p) { return p.style === "title"; }), hint: paraSel("ft.l_title", fromMenu("style", "w-style:title")) },
      { say: "ft.check_center", done: fmt("ft.l_title", function (p) { return p.align === "center"; }), hint: paraSel("ft.l_title", button("w-align:center")) },
      { say: "ft.check_bold", done: fmt("ft.l_tea", function (p) { return p.marks.bold === w("ft.w_bold2"); }), hint: wordIn("ft.w_bold2", button("w-bold")) },
      { say: "ft.check_heading", done: fmt("ft.l_head", function (p) { return p.style === "heading"; }), hint: paraSel("ft.l_head", fromMenu("style", "w-style:heading")) },
      { say: "ft.check_bullets", done: function (e, s) { return ["ft.i1", "ft.i2", "ft.i3"].every(function (k) { var p = para(s, k); return p && p.list === "bullets"; }); },
        hint: selected(function () { return w("ft.i1"); }, button("w-bullets"), function () { return w("ft.i3"); }) },
      { say: "ft.check_color", done: fmt("ft.l_intro", function (p) { return p.color === "blue"; }), hint: paraSel("ft.l_intro", fromMenu("color", "w-color:blue")) },
      options("ft.check_why", "ft.a_", ["big_bold", "heading"], "heading", "ft.why_heading")
    ]
  };

  // Checking: spelling, find and replace, and a PDF to share.
  var checkDoc = officePc({ max: true,
    html: function (t) { return htmlOf(t, [["h1", "cd.title"], ["p", "cd.line_1"], ["p", "cd.line_2"], ["p", "cd.line_3"]]); },
    fixes: function (t) { var f = {}; [1, 2, 3].forEach(function (n) { f[t("cd.miss_" + n).toLowerCase()] = t("cd.fix_" + n); }); return f; } });
  function spellHint(want) {
    return inWriter(function (s, wr) {
      var n = noPanel(wr, "spelling");
      if (n) return n;
      if (wr.panel !== "spelling") return "w-spelling";
      return wr.spelling ? want(wr.spelling) : "w-spell-close";
    });
  }
  function spellFix(n) {
    return { done: function (e) { return e.type === "writer.spell" && e.from && e.from.toLowerCase() === w("cd.miss_" + n).toLowerCase(); },
             hint: spellHint(function (m) { return m.word.toLowerCase() === w("cd.miss_" + n).toLowerCase() ? "w-spell-change" : "w-spell-ignore"; }) };
  }
  var ignoreName = { done: function (e) { return e.type === "writer.spell" && e.ignore && e.ignore.toLowerCase() === w("cd.miss_3").toLowerCase(); },
                     hint: spellHint(function (m) { return m.word.toLowerCase() === w("cd.miss_3").toLowerCase() ? "w-spell-ignore" : "w-spell-change"; }) };
  var replaceDays = {
    done: function (e) { return e.type === "writer.replace" && e.find.toLowerCase() === w("cd.find").toLowerCase() && e["with"].toLowerCase() === w("cd.replace").toLowerCase() && e.count > 1; },
    hint: inWriter(function (s, wr) {
      var n = noPanel(wr, "find");
      if (n) return n;
      if (wr.panel !== "find") return "w-find";
      if (wr.find.find !== w("cd.find")) return { target: "w-find-text", action: "type", text: w("cd.find") };
      if (wr.find.replace !== w("cd.replace")) return { target: "w-replace-text", action: "type", text: w("cd.replace") };
      return "w-replace-all";
    })
  };
  var CHECKING = {
    id: "checking-a-document", group: "office", device: "desktop", next: "spreadsheet-basics",
    steps: [
      { learn: "cd.learn_1", scenario: checkDoc, tasks: [
        { say: "cd.try_fix_1", done: spellFix(1).done, hint: spellFix(1).hint },
        { say: "cd.try_fix_2", done: spellFix(2).done, hint: spellFix(2).hint },
        { say: "cd.try_ignore", done: ignoreName.done, hint: ignoreName.hint }] },
      { learn: "cd.learn_2", scenario: checkDoc, tasks: [
        { say: "cd.try_replace", done: replaceDays.done, hint: replaceDays.hint },
        options("cd.try_check_after", "cd.a_", ["read_again", "trust"], "read_again", "cd.why_check_after")] },
      { learn: "cd.learn_3", scenario: checkDoc, tasks: [
        { say: "cd.try_pdf", done: function (e) { return e.type === "writer.save" && e.format === "pdf"; }, hint: saveHint(function () { return w("cd.title"); }, "pdf", "w-export") },
        options("cd.try_which", "cd.a_", ["keep_docx", "only_pdf"], "keep_docx", "cd.why_which")] }
    ],
    check: [
      { say: "cd.check_fix", scenario: checkDoc, done: spellFix(1).done, hint: spellFix(1).hint },
      { say: "cd.check_replace", done: replaceDays.done, hint: replaceDays.hint },
      { say: "cd.check_pdf", done: function (e) { return e.type === "writer.save" && e.format === "pdf"; }, hint: saveHint(function () { return w("cd.title"); }, "pdf", "w-export") },
      options("cd.check_name", "cd.a_", ["ignore", "change"], "ignore", "cd.why_name"),
      options("cd.check_pdf_q", "cd.a_", ["only_pdf", "keep_docx"], "keep_docx", "cd.why_which")
    ]
  };

  // ------------------------------------------------------------------ Office programs: Spreadsheets (Faya Sheets)

  function sheetsOf(s) { return s.apps ? s.apps.sheets : null; }
  // A shop's table: Item, Price, Sold (and more from the step): rows from 2. extra(t, cells) adds to it.
  function shopCells(t, o) {
    o = o || {};
    var c = {}, items = o.items || [["rice", 12, 5], ["oil", 9, 2], ["bread", 3, 8], ["sugar", 4, 6]];
    function set(r, v) { c[r] = { raw: String(v) }; }
    set("A1", t("ss.h_item")); set("B1", t("ss.h_price")); set("C1", t("ss.h_sold"));
    items.forEach(function (it, i) { set("A" + (i + 2), t("ss." + it[0])); set("B" + (i + 2), it[1]); set("C" + (i + 2), it[2]); });
    if (o.total) { set("D1", t("ss.h_total")); set("A" + (items.length + 2), t("ss.total_row")); }
    if (o.more) o.more(set, items.length);
    return c;
  }
  function sheetPc(o) {
    o = o || {};
    return function (t) {
      var c = computer(t, { icons: ["files", "sheets", "writer", "notes", "browser", "settings", "bin"] });
      if (o.cells) c.open = [{ app: "sheets", args: { cells: o.cells(t) }, max: true }];
      return c;
    };
  }
  function inSheets(then) {
    return function (s) {
      var sh = sheetsOf(s);
      if (s.dialog) return "dialog:cancel";
      if (!sh) return s.menu ? "menu-app:sheets" : { target: "icon:sheets", action: "double" };
      if (win(s, "sheets").min || s.focus !== "sheets") return "task:sheets";
      if (sh.panel && !(then.keep && then.keep === sh.panel)) return sh.panel === "save" ? "s-save-cancel" : "s-open-close";
      return then(s, sh);
    };
  }
  function onCell(id, then) {
    return inSheets(function (s, sh) {
      if (sh.menu) return "s-" + sh.menu;
      return sh.selected === id && sh.range === id ? then(s, sh) : "cell:" + id;
    });
  }
  function typeCell(id, text) {
    return onCell(id, function () { return { target: "s-bar", action: "type", text: typeof text === "function" ? text() : text, enter: true }; });
  }
  function onRange(a, b, then) {
    return inSheets(function (s, sh) {
      if (sh.range === a + ":" + b) return then(s, sh);
      if (sh.menu) return "s-" + sh.menu;
      return { target: "cell:" + a, action: "drag", to: "cell:" + b };
    });
  }
  function cellOf(s, id) { var sh = sheetsOf(s); return sh && sh.cells[id] ? sh.cells[id] : null; }
  function cellIs(id, test) {
    return function (e, s) { var c = cellOf(s, id); return /^sheet\./.test(e.type) && !!c && test(c); };
  }
  function inRange(a, b, test) {
    return function (e, s) {
      if (!/^sheet\./.test(e.type)) return false;
      var pa = /([A-H])(\d+)/.exec(a), pb = /([A-H])(\d+)/.exec(b), ok = true;
      for (var r = +pa[2]; r <= +pb[2]; r++) for (var c = pa[1].charCodeAt(0); c <= pb[1].charCodeAt(0); c++) {
        var cell = cellOf(s, String.fromCharCode(c) + r);
        if (!cell || !test(cell)) ok = false;
      }
      return ok;
    };
  }
  function fromSheetMenu(menu, item) { return function (s, sh) { return sh.menu === menu ? item : "s-" + menu; }; }
  function sheetSave(name, format) {
    var h = function (s, sh) {
      if (sh.panel === "save") {
        if (sh.saving.name !== name()) return { target: "s-save-name", action: "type", text: name() };
        return sh.saving.format !== format ? "s-type:" + format : "s-save-ok";
      }
      return sh.menu === "file" ? "s-save" : sh.menu ? "s-" + sh.menu : "s-file";
    };
    h.keep = "save";
    return inSheets(h);
  }
  var sheetOpen = { done: function (e) { return e.type === "app.open" && e.app === "sheets"; }, hint: inSheets(function () { return null; }) };
  var shopSheet = sheetPc({ cells: function (t) { return shopCells(t); } });
  var shopThree = sheetPc({ cells: function (t) { return shopCells(t, { items: [["rice", 12, 5], ["oil", 7, 2], ["bread", 3, 8]] }); } });

  var SHEET_BASICS = {
    id: "spreadsheet-basics", group: "office", device: "desktop", next: "formulas",
    steps: [
      { learn: "ss.learn_1", scenario: sheetPc(), tasks: [
        { say: "ss.try_open", done: sheetOpen.done, hint: sheetOpen.hint },
        { say: "ss.try_cell", done: function (e) { return e.type === "sheet.select" && e.range === "C2"; }, hint: onCell("C2", function () { return null; }) },
        options("ss.try_name", "ss.a_", ["b4", "4b"], "b4", "ss.why_name")] },
      { learn: "ss.learn_2", scenario: shopThree, tasks: [
        { say: "ss.try_type_word", done: cellIs("A5", function (c) { return c.raw.toLowerCase() === w("ss.sugar").toLowerCase(); }), hint: typeCell("A5", function () { return w("ss.sugar"); }) },
        { say: "ss.try_type_number", done: cellIs("B5", function (c) { return c.value === 4; }), hint: typeCell("B5", "4") },
        { say: "ss.try_change", done: cellIs("B3", function (c) { return c.value === 9; }), hint: typeCell("B3", "9") }] },
      { learn: "ss.learn_3", scenario: shopSheet, tasks: [
        { say: "ss.try_range", done: function (e) { return e.type === "sheet.select" && e.range === "B2:B5"; }, hint: onRange("B2", "B5", function () { return null; }) },
        options("ss.try_sum", "ss.a_", ["sum_right", "sum_wrong"], "sum_right", "ss.why_sum")] },
      { learn: "ss.learn_4", scenario: shopSheet, tasks: [
        { say: "ss.try_save", done: function (e) { return e.type === "sheet.save" && e.name === w("ss.save_name") + ".xlsx"; }, hint: sheetSave(function () { return w("ss.save_name"); }, "xlsx") },
        options("ss.try_type", "ss.a_", ["xlsx", "csv"], "xlsx", "ss.why_type")] }
    ],
    check: [
      { say: "ss.check_cell", scenario: shopSheet, done: function (e) { return e.type === "sheet.select" && e.range === "D4"; }, hint: onCell("D4", function () { return null; }) },
      { say: "ss.check_word", done: cellIs("A6", function (c) { return c.raw.toLowerCase() === w("ss.soap").toLowerCase(); }), hint: typeCell("A6", function () { return w("ss.soap"); }) },
      { say: "ss.check_change", done: cellIs("B2", function (c) { return c.value === 15; }), hint: typeCell("B2", "15") },
      { say: "ss.check_range", done: function (e) { return e.type === "sheet.select" && e.range === "C2:C5"; }, hint: onRange("C2", "C5", function () { return null; }) },
      { say: "ss.check_save", done: function (e) { return e.type === "sheet.save" && e.name === w("ss.save_name") + ".ods"; }, hint: sheetSave(function () { return w("ss.save_name"); }, "ods") },
      options("ss.check_name", "ss.a_", ["a1_c3", "a1c3"], "a1c3", "ss.why_range_name")
    ]
  };

  function totals(set, n, how) {
    for (var r = 2; r < n + 2; r++) if (how === "all" || (how === "first" && r === 2)) set("D" + r, "=B" + r + "*C" + r);
  }
  var foFirst = sheetPc({ cells: function (t) { return shopCells(t, { total: true }); } });
  var foAll = sheetPc({ cells: function (t) { return shopCells(t, { total: true, more: function (set, n) { totals(set, n, "all"); } }); } });
  var foOne = sheetPc({ cells: function (t) { return shopCells(t, { total: true, more: function (set, n) { totals(set, n, "first"); set("D6", "=SUM(D2:D5)"); } }); } });
  var foBroken = sheetPc({ cells: function (t) { return shopCells(t, { total: true, more: function (set, n) { totals(set, n, "all"); set("D6", "=SUMM(D2:D5)"); } }); } });
  var fillDown = { done: inRange("D2", "D5", function (c) { return /^=B\d\*C\d$/i.test(c.raw); }),
                   hint: onCell("D2", function () { return { target: "s-fill", action: "drag", to: "cell:D5" }; }) };
  var FORMULAS = {
    id: "formulas", group: "office", device: "desktop", next: "sorting-and-formatting",
    steps: [
      { learn: "fo.learn_1", scenario: foFirst, tasks: [
        { say: "fo.try_multiply", done: cellIs("D2", function (c) { return c.raw.charAt(0) === "=" && c.value === 60; }), hint: typeCell("D2", "=B2*C2") },
        options("fo.try_which", "fo.a_", ["formula", "text"], "formula", "fo.why_formula")] },
      { learn: "fo.learn_2", scenario: foAll, tasks: [
        { say: "fo.try_sum", done: cellIs("D6", function (c) { return /SUM/i.test(c.raw) && c.value === 126; }), hint: typeCell("D6", "=SUM(D2:D5)") },
        { say: "fo.try_autosum", done: cellIs("C6", function (c) { return c.raw.toUpperCase() === "=SUM(C2:C5)"; }), hint: onCell("C6", function () { return "s-autosum"; }) },
        options("fo.try_colon", "fo.a_", ["to", "and"], "to", "fo.why_colon")] },
      { learn: "fo.learn_3", scenario: foOne, tasks: [
        { say: "fo.try_fill", done: fillDown.done, hint: fillDown.hint },
        { say: "fo.try_update", done: cellIs("C2", function (c) { return c.value === 10; }), hint: typeCell("C2", "10") },
        options("fo.try_what_changes", "fo.a_", ["change", "stay"], "change", "fo.why_change")] },
      { learn: "fo.learn_4", scenario: foBroken, tasks: [
        { say: "fo.try_fix", done: cellIs("D6", function (c) { return c.value === 126; }), hint: typeCell("D6", "=SUM(D2:D5)") },
        options("fo.try_div", "fo.a_", ["div", "broken"], "div", "fo.why_div")] }
    ],
    check: [
      { say: "fo.check_multiply", scenario: foFirst, done: cellIs("D2", function (c) { return c.raw.charAt(0) === "=" && c.value === 60; }), hint: typeCell("D2", "=B2*C2") },
      { say: "fo.check_fill", done: fillDown.done, hint: fillDown.hint },
      { say: "fo.check_sum", done: cellIs("D6", function (c) { return /SUM/i.test(c.raw) && c.value === 126; }), hint: typeCell("D6", "=SUM(D2:D5)") },
      { say: "fo.check_update", done: cellIs("C4", function (c) { return c.value === 20; }), hint: typeCell("C4", "20") },
      options("fo.check_which", "fo.a_", ["sum_text", "sum_range"], "sum_range", "fo.why_sum"),
      options("fo.check_name_error", "fo.a_", ["number", "name"], "name", "fo.why_name")
    ]
  };

  // A table to tidy: five items out of order, totals, and each item's share of the sales.
  var sfTable = sheetPc({ cells: function (t) {
    return shopCells(t, { total: true, items: [["soap", 5, 4], ["rice", 12, 5], ["oil", 9, 2], ["bread", 3, 8], ["sugar", 4, 6]], more: function (set, n) {
      set("E1", w("sf.h_share"));
      for (var r = 2; r < n + 2; r++) { set("D" + r, "=B" + r + "*C" + r); set("E" + r, "=D" + r + "/$D$7"); }
      set("D7", "=SUM(D2:D6)");
    } });
  } });
  var boldRow = { done: inRange("A1", "E1", function (c) { return c.bold; }),
                  hint: inSheets(function (s, sh) { return sh.range === "A1:H1" || sh.range === "A1:E1" ? "s-bold" : sh.menu ? "s-" + sh.menu : "row:1"; }) };
  function fmtRange(a, b, f) {
    return { done: inRange(a, b, function (c) { return c.fmt === f; }), hint: onRange(a, b, fromSheetMenu("format", "s-format:" + f)) };
  }
  var sortRows = {
    done: function (e, s) {
      if (e.type !== "sheet.sort") return false;
      var names = ["A2", "A3", "A4", "A5", "A6"].map(function (r) { var c = cellOf(s, r); return c ? String(c.value) : ""; });
      var tidy = names.slice().sort(function (x, y) { return x.localeCompare(y); });
      // In order, and each row still together (its total is still its price times what it sold).
      return names.join("|") === tidy.join("|") && !!cellOf(s, "D2") && cellOf(s, "D2").value === cellOf(s, "B2").value * cellOf(s, "C2").value;
    },
    hint: onRange("A2", "E6", function () { return "s-sort-up"; })
  };
  var SORTING = {
    id: "sorting-and-formatting", group: "office", device: "desktop", next: "making-slides",
    steps: [
      { learn: "sf.learn_1", scenario: sfTable, tasks: [
        { say: "sf.try_bold", done: boldRow.done, hint: boldRow.hint },
        { say: "sf.try_center", done: inRange("A1", "E1", function (c) { return c.align === "center"; }),
          hint: inSheets(function (s, sh) { return sh.range === "A1:H1" || sh.range === "A1:E1" ? "s-align:center" : sh.menu ? "s-" + sh.menu : "row:1"; }) }] },
      { learn: "sf.learn_2", scenario: sfTable, tasks: [
        { say: "sf.try_money", done: fmtRange("B2", "B6", "money").done, hint: fmtRange("B2", "B6", "money").hint },
        { say: "sf.try_percent", done: fmtRange("E2", "E6", "percent").done, hint: fmtRange("E2", "E6", "percent").hint },
        options("sf.try_what_changes", "sf.a_", ["same", "text"], "same", "sf.why_same")] },
      { learn: "sf.learn_3", scenario: sfTable, tasks: [
        { say: "sf.try_sort", done: sortRows.done, hint: sortRows.hint },
        options("sf.try_one_column", "sf.a_", ["mixed", "fine"], "mixed", "sf.why_mixed")] }
    ],
    check: [
      { say: "sf.check_bold", scenario: sfTable, done: boldRow.done, hint: boldRow.hint },
      { say: "sf.check_money", done: fmtRange("D2", "D6", "money").done, hint: fmtRange("D2", "D6", "money").hint },
      { say: "sf.check_sort", done: sortRows.done, hint: sortRows.hint },
      { say: "sf.check_percent", done: fmtRange("E2", "E6", "percent").done, hint: fmtRange("E2", "E6", "percent").hint },
      options("sf.check_same", "sf.a_", ["text", "same"], "same", "sf.why_same"),
      options("sf.check_sort_q", "sf.a_", ["one_column", "all_columns"], "all_columns", "sf.why_mixed")
    ]
  };

  // ------------------------------------------------------------------ Office programs: Presentations (Faya Slides)

  function slidesOf(s) { return s.apps ? s.apps.slides : null; }
  // A slide with the lessons' words (ms.d_...). o: anything else it has (body: word keys).
  function slide(t, layout, title, o) {
    var s = { layout: layout, title: title ? t("ms.d_" + title) : "" };
    Object.keys(o || {}).forEach(function (k) { s[k] = k === "body" ? o.body.map(function (x) { return t("ms.d_" + x); }) : k === "sub" ? t("ms.d_" + o.sub) : o[k]; });
    return s;
  }
  var SLIDE = {
    first: function (t, o) { return slide(t, "title", "garden", Object.assign({ sub: "by" }, o)); },
    why: function (t, o) { return slide(t, "content", "why", Object.assign({ body: ["why_1", "why_2"] }, o)); },
    grow: function (t, o) { return slide(t, "content", "grow", Object.assign({ body: ["grow_1", "grow_2", "grow_3"] }, o)); },
    thanks: function (t) { return slide(t, "title", "thanks", { sub: "questions" }); }
  };
  // A computer with Faya Slides, open on slides(t) if given. o: { at, projector }.
  function slidesPc(slides, o) {
    o = o || {};
    return function (t) {
      var c = computer(t, { icons: ["files", "slides", "writer", "sheets", "browser", "settings", "bin"] });
      c.files.Pictures = {};
      c.files.Pictures[t("ms.d_pic_garden")] = { type: "image", art: "garden" };
      c.files.Pictures[t("ms.d_pic_tomatoes")] = { type: "image", art: "tomatoes" };
      c.files.Pictures[t("ms.d_pic_can")] = { type: "image", art: "watering-can" };
      if (o.projector) c.projector = true;
      if (slides) c.open = [{ app: "slides", args: { deck: { slides: slides(t) }, at: o.at || 1 }, max: true }];
      return c;
    };
  }
  // Faya Slides open and in front, nothing in the way. then.keep: a menu or panel it uses, or "show" for the slideshow.
  function inSlides(then, keep) {
    return function (s) {
      var sl = slidesOf(s);
      if (s.dialog) return "dialog:cancel";
      if (!sl) return s.menu ? "menu-app:slides" : { target: "icon:slides", action: "double" };
      if (sl.show && keep !== "show") return "show-end";
      if (!sl.show && (win(s, "slides").min || s.focus !== "slides")) return "task:slides";
      if (sl.panel && sl.panel !== keep) return sl.panel === "save" ? "p-save-cancel" : sl.panel === "open" ? "p-open-close" : "p-picture-close";
      if (sl.menu && sl.menu !== keep) return "p-" + sl.menu;
      return then(s, sl);
    };
  }
  function onSlide(n, then, keep) {
    return inSlides(function (s, sl) { var want = typeof n === "function" ? n(sl) : n; return sl.at === want ? then(s, sl) : "thumb:" + want; }, keep);
  }
  function same(a, b) { function plain(x) { return String(x).toLowerCase().replace(/[’‘]/g, "'").replace(/[\s\u00a0\u202f]+/g, " ").replace(/ (?=[?!])/g, "").replace(/\.$/, "").trim(); } return plain(a) === plain(b); }
  function d_(key) { return w("ms.d_" + key); }
  function samePoints(list, keys) { return list.length === keys.length && keys.every(function (k, i) { return same(list[i], d_(k)); }); }
  function slideChange(e) { return /^slides\./.test(e.type); }
  // A box of slide n (a number, or a function of the program's state) says the words of `key` (points: a list of keys).
  function boxSays(n, box, key) {
    function at(sl) { return typeof n === "function" ? n(sl) : n; }
    return {
      done: function (e, s) {
        var sl = slidesOf(s), one = sl && sl.slides[at(sl) - 1];
        return slideChange(e) && !!one && (box === "body" ? samePoints(one.body, key) : same(one[box], d_(key)));
      },
      hint: onSlide(n, function () { return { target: "p-box:" + box, action: "keys", clear: true, text: box === "body" ? key.map(d_).join("\n") : d_(key) }; })
    };
  }
  function lastSlide(sl) { return sl.count; }
  function titled(sl, key) { for (var i = 0; i < sl.slides.length; i++) if (same(sl.slides[i].title, d_(key))) return i + 1; return 0; }
  function slidesMenu(menu, item) { return function (s, sl) { return sl.menu === menu ? item : "p-" + menu; }; }
  function slidesSave(format) {
    var fill = inSlides(function (s, sl) {
      if (!same(sl.saving.name, d_("file"))) return { target: "p-save-name", action: "type", text: d_("file") };
      return format !== "pdf" && sl.saving.format !== format ? "p-type:" + format : "p-save-ok";
    }, "save");
    var open = inSlides(slidesMenu("file", format === "pdf" ? "p-export" : "p-save"), "file");
    return {
      done: function (e) { return e.type === "slides.save" && e.format === format && same(e.name, d_("file") + "." + format); },
      hint: function (s) { var sl = slidesOf(s); return sl && sl.panel === "save" && !sl.menu && (sl.saving.format === "pdf") === (format === "pdf") ? fill(s) : open(s); }
    };
  }

  var pmOrder = slidesPc(function (t) { return [SLIDE.first(t), SLIDE.thanks(t), SLIDE.why(t), SLIDE.grow(t), SLIDE.grow(t)]; });
  var MAKING_SLIDES = {
    id: "making-slides", group: "office", device: "desktop", next: "designing-slides",
    steps: [
      { learn: "ms.learn_1", scenario: slidesPc(), tasks: [
        { say: "ms.try_open", done: function (e) { return e.type === "app.open" && e.app === "slides"; }, hint: inSlides(function () { return null; }) },
        taskOf("ms.try_title", boxSays(1, "title", "garden")),
        taskOf("ms.try_sub", boxSays(1, "sub", "by"))] },
      { learn: "ms.learn_2", scenario: slidesPc(function (t) { return [SLIDE.first(t)]; }), tasks: [
        { say: "ms.try_new", done: function (e) { return e.type === "slides.add"; }, hint: inSlides(function () { return "p-add"; }) },
        taskOf("ms.try_why", boxSays(lastSlide, "title", "why")),
        taskOf("ms.try_points", boxSays(lastSlide, "body", ["why_1", "why_2"])),
        { say: "ms.try_layout", done: function (e, s) { var sl = slidesOf(s); return slideChange(e) && !!sl && sl.count >= 3 && sl.slides[sl.at - 1].layout === "only"; },
          hint: inSlides(function (s, sl) { return sl.count < 3 ? "p-add" : sl.slides[sl.at - 1].title && sl.at !== sl.count ? "thumb:" + sl.count : slidesMenu("layout", "p-layout:only")(s, sl); }, "layout") }] },
      { learn: "ms.learn_3", scenario: pmOrder, tasks: [
        { say: "ms.try_move", done: function (e, s) { var sl = slidesOf(s); return slideChange(e) && !!sl && titled(sl, "thanks") === sl.count; },
          hint: inSlides(function (s, sl) { return { target: "thumb:" + (titled(sl, "thanks") || 1), action: "drag", to: "thumb:" + sl.count }; }) },
        { say: "ms.try_delete", done: function (e, s) {
            var sl = slidesOf(s);
            return e.type === "slides.delete" && !!sl && sl.slides.filter(function (x) { return same(x.title, d_("grow")); }).length === 1;
          }, hint: inSlides(function (s, sl) { var n = titled(sl, "grow"); return sl.at === n ? "p-delete" : "thumb:" + n; }) },
        options("ms.try_wrong", "ms.a_", ["retype", "undo", "bin"], "undo", "ms.why_undo")] },
      { learn: "ms.learn_4", scenario: slidesPc(function (t) { return [SLIDE.first(t), SLIDE.why(t), SLIDE.grow(t), SLIDE.thanks(t)]; }), tasks: [
        taskOf("ms.try_save", slidesSave("pptx")),
        options("ms.try_type", "ms.a_", ["ods", "docx", "odp"], "odp", "ms.why_type")] }
    ],
    check: [
      taskOf("ms.check_title", boxSays(1, "title", "garden"), slidesPc(function (t) { return [SLIDE.first(t, { title: t("ms.d_old") }), SLIDE.why(t), SLIDE.grow(t)]; })),
      { say: "ms.check_order", done: function (e, s) { var sl = slidesOf(s); return slideChange(e) && !!sl && titled(sl, "grow") === 2; },
        hint: inSlides(function (s, sl) { return { target: "thumb:" + (titled(sl, "grow") || 1), action: "drag", to: "thumb:2" }; }) },
      { say: "ms.check_new", done: function (e, s) { var sl = slidesOf(s); return slideChange(e) && !!sl && sl.count === 4 && titled(sl, "plan") === 4; },
        hint: inSlides(function (s, sl) { return sl.at !== sl.count ? "thumb:" + sl.count : sl.count < 4 ? "p-add" : boxSays(lastSlide, "title", "plan").hint(s); }) },
      taskOf("ms.check_points", boxSays(lastSlide, "body", ["plan_1", "plan_2"])),
      taskOf("ms.check_save", slidesSave("odp")),
      options("ms.check_idea", "ms.a_", ["everything", "one_idea", "three_ideas"], "one_idea", "ms.why_idea")
    ]
  };

  function longSlide(t) { return SLIDE.why(t, { body: ["long"], style: { body: { size: 24 } } }); }
  function paleSlide(t) { return SLIDE.grow(t, { style: { body: { size: 14, color: "yellow" } } }); }
  // The points of slide n are big enough, or in a colour that stands out on the (white) slide.
  function bigPoints(n) {
    return { done: function (e, s) { var sl = slidesOf(s); return slideChange(e) && !!sl && sl.slides[n - 1].sizes.body >= 28; },
             hint: onSlide(n, function (s, sl) { return sl.menu === "size" ? "p-size:28" : sl.box !== "body" ? "p-box:body" : "p-size"; }, "size") };
  }
  function clearPoints(n) {
    function pale(s) { var sl = slidesOf(s), c = sl && sl.slides[n - 1].colors.body; return c === "yellow" ? sl.theme !== "night" : c === "white" ? sl.theme !== "night" : !!c && sl && sl.theme === "night"; }
    return { done: function (e, s) { return slideChange(e) && e.type !== "slides.select" && !!slidesOf(s) && !pale(s); },
             fail: function (e, s) { return e.type === "slides.format" && e.what === "color" && pale(s) ? "pd.why_color" : null; },
             hint: onSlide(n, function (s, sl) { return sl.menu === "color" ? "p-color:auto" : sl.box !== "body" ? "p-box:body" : "p-color"; }, "color") };
  }
  function theTomatoes(sl, n) { return sl ? sl.slides[n - 1].pictures.filter(function (p) { return p.name === d_("pic_tomatoes"); })[0] || null : null; }
  // On the slide, and clear of the title and of the short points on the left.
  function clearOfWords(p) { return !!p && p.x >= 34 && p.x + p.w <= 102 && p.y >= 20 && p.y + p.h <= 102; }
  function addTomatoes(n) {
    return { done: function (e, s) { return e.type === "slides.picture" && !!theTomatoes(slidesOf(s), n); },
             hint: onSlide(n, function (s, sl) { return sl.panel === "picture" ? "p-picture:" + d_("pic_tomatoes") : "p-picture"; }, "picture") };
  }
  function moveTomatoes(n) {
    return { done: function (e, s) { return /^slides\.(place|picture)$/.test(e.type) && clearOfWords(theTomatoes(slidesOf(s), n)); },
             hint: onSlide(n, function (s, sl) {
               var p = theTomatoes(sl, n);
               if (!p) return addTomatoes(n).hint(s);
               var i = sl.slides[n - 1].pictures.indexOf(p);
               if (p.h > 76 || p.w > 60) return sl.box === "pic:" + i ? { target: "p-corner", action: "drag", by: [-12 * sl.unit, 0] } : "p-pic:" + i;
               return { target: "p-pic:" + i, action: "drag", by: [(97 - p.w - p.x) * sl.unit, (96 - p.h - p.y) * sl.unit * 9 / 16] };
             }, "picture") };
  }
  var DESIGNING_SLIDES = {
    id: "designing-slides", group: "office", device: "desktop", next: "giving-a-presentation",
    steps: [
      { learn: "pd.learn_1", scenario: slidesPc(function (t) { return [SLIDE.first(t), longSlide(t)]; }, { at: 2 }), tasks: [
        taskOf("pd.try_short", boxSays(2, "body", ["why_1", "why_2"])),
        options("pd.try_rest", "pd.a_", ["small", "say", "extra"], "say", "pd.why_say")] },
      { learn: "pd.learn_2", scenario: slidesPc(function (t) { return [SLIDE.first(t), paleSlide(t)]; }, { at: 2 }), tasks: [
        taskOf("pd.try_size", bigPoints(2)),
        taskOf("pd.try_color", clearPoints(2))] },
      { learn: "pd.learn_3", scenario: slidesPc(function (t) { return [SLIDE.first(t), SLIDE.why(t), SLIDE.grow(t)]; }), tasks: [
        { say: "pd.try_theme", done: function (e, s) { var sl = slidesOf(s); return e.type === "slides.theme" && !!sl && sl.theme !== "white"; }, hint: inSlides(slidesMenu("theme", "p-theme:leaf"), "theme") },
        options("pd.try_same", "pd.a_", ["same", "mixed"], "same", "pd.why_same")] },
      { learn: "pd.learn_4", scenario: slidesPc(function (t) { return [SLIDE.first(t), SLIDE.grow(t)]; }, { at: 2 }), tasks: [
        taskOf("pd.try_picture", addTomatoes(2)),
        taskOf("pd.try_place", moveTomatoes(2)),
        { say: "pd.try_smaller", done: function (e) { return e.type === "slides.place" && e.how === "corner" && Math.abs(e.h / e.w - 4 / 3) < 0.05; },
          fail: function (e) { return e.type === "slides.place" && e.how === "side" ? "pd.why_side" : null; },
          hint: onSlide(2, function (s, sl) {
            var p = theTomatoes(sl, 2);
            if (!p) return addTomatoes(2).hint(s);
            if (Math.abs(p.h / p.w - 4 / 3) >= 0.05) return "p-undo";
            var i = sl.slides[1].pictures.indexOf(p);
            return sl.box === "pic:" + i ? { target: "p-corner", action: "drag", by: [-10 * sl.unit, 0] } : "p-pic:" + i;
          }, "picture") }] }
    ],
    check: [
      taskOf("pd.check_short", boxSays(1, "body", ["why_1", "why_2"]), slidesPc(function (t) { return [longSlide(t), paleSlide(t)]; })),
      taskOf("pd.check_size", bigPoints(2)),
      taskOf("pd.check_color", clearPoints(2)),
      taskOf("pd.check_picture", moveTomatoes(2)),
      options("pd.check_stretch", "pd.a_", ["corner", "side", "far"], "side", "pd.why_stretch"),
      options("pd.check_contrast", "pd.a_", ["yellow_white", "dark_small", "dark_white"], "dark_white", "pd.why_contrast")
    ]
  };

  function gardenTalk(t) { return [SLIDE.first(t), SLIDE.why(t, { notes: t("pg.note_2") }), SLIDE.grow(t), SLIDE.thanks(t)]; }
  function inShow(then) { return inSlides(function (s, sl) { return sl.show ? then(s, sl.show, sl) : "p-show"; }, "show"); }
  // In the slideshow, on slide n (or the last one, when n is a function).
  function showAt(n) {
    function at(sl) { return typeof n === "function" ? n(sl) : n; }
    return { done: function (e, s) { var sl = slidesOf(s); return /^show\.(start|go)$/.test(e.type) && !!sl && !!sl.show && sl.show.at === at(sl) && !sl.show.over; },
             hint: inShow(function (s, show, sl) { return show.at < at(sl) || show.black ? "show-next" : show.at > at(sl) || show.over ? "show-back" : null; }) };
  }
  var endShow = { done: function (e) { return e.type === "show.end"; }, hint: inShow(function () { return "show-end"; }) };
  var goBlack = { done: function (e) { return e.type === "show.black" && e.on; }, hint: inShow(function () { return "show-black"; }) };
  var writeNote = {
    done: function (e, s) { var sl = slidesOf(s); return e.type === "slides.notes" && !!sl && same(sl.slides[0].notes, w("pg.note")); },
    hint: onSlide(1, function () { return { target: "p-notes", action: "type", text: w("pg.note") }; })
  };
  var GIVING = {
    id: "giving-a-presentation", group: "office", device: "desktop", next: null,
    steps: [
      { learn: "pg.learn_1", scenario: slidesPc(gardenTalk), tasks: [
        { say: "pg.try_start", done: function (e) { return e.type === "show.start"; }, hint: inShow(function () { return null; }) },
        taskOf("pg.try_next", showAt(3)),
        { say: "pg.try_back", done: function (e, s) { var sl = slidesOf(s); return e.type === "show.go" && e.back && !!sl && !!sl.show && sl.show.at === 2; },
          hint: inShow(function (s, show) { return show.at > 2 ? "show-back" : "show-next"; }) },
        taskOf("pg.try_end", endShow)] },
      { learn: "pg.learn_2", scenario: slidesPc(gardenTalk, { projector: true }), tasks: [
        taskOf("pg.try_note", writeNote),
        taskOf("pg.try_presenter", showAt(2)),
        options("pg.try_who", "pg.a_", ["all", "front", "you"], "you", "pg.why_who")] },
      { learn: "pg.learn_3", scenario: slidesPc(gardenTalk), tasks: [
        taskOf("pg.try_black", goBlack),
        { say: "pg.try_unblack", done: function (e) { return e.type === "show.black" && !e.on; }, hint: inShow(function () { return "show-black"; }) },
        options("pg.try_read", "pg.a_", ["face", "read", "silent"], "face", "pg.why_read")] },
      { learn: "pg.learn_4", scenario: slidesPc(gardenTalk), tasks: [
        taskOf("pg.try_pdf", slidesSave("pdf")),
        options("pg.try_backup", "pg.a_", ["pptx", "pdf", "odp"], "pdf", "pg.why_backup")] }
    ],
    check: [
      taskOf("pg.check_note", writeNote, slidesPc(gardenTalk, { projector: true })),
      taskOf("pg.check_show", showAt(lastSlide)),
      taskOf("pg.check_black", goBlack),
      taskOf("pg.check_end", endShow),
      taskOf("pg.check_pdf", slidesSave("pdf")),
      options("pg.check_keys", "pg.a_", ["space", "left", "esc"], "left", "pg.why_keys")
    ]
  };

  // ------------------------------------------------------------------ Installing apps, and Sharing apps
  // Faya Store (devices/apps/store.js), installed apps and their permissions (installer.js), and Faya Send (share.js).
  // The apps, their makers, and their reviews are made up; Plenty Heaps and Bobo na Mi are our own games.

  function storeApps(t) {
    function app(id, icon, color, size, o) {
      var a = { id: id, name: t("app." + id), icon: icon, color: color, size: size, maker: "Faya Apps", about: t("app." + id + "_about"), words: t("app." + id + "_words"), permissions: [] };
      Object.keys(o).forEach(function (k) { a[k] = o[k]; });
      return a;
    }
    function said(name, stars, key) { return { name: name, stars: stars, text: t(key) }; }
    function act(id) { return [{ id: id, label: t("app." + id + "_do"), needs: { weather: "location", scan: "camera" }[id], yes: t("app." + id + "_yes"), no: t("app." + id + "_no") }]; }
    return [
      app("dictionary", "book", "#6a1b9a", 24, { rating: 4.6, ratings: 12000, downloads: 1000000, permissions: ["microphone"], page: { text: t("app.dictionary_page") },
        reviews: [said("Mariama", 5, "app.dictionary_r1"), said("Kofi", 4, "app.dictionary_r2")] }),
      app("weather", "weather", "#1565c0", 18, { rating: 4.4, ratings: 8300, downloads: 500000, permissions: ["location"], page: { text: t("app.weather_page"), actions: act("weather") }, reviews: [said("Issa", 5, "app.weather_r1")] }),
      app("scan", "scan", "#00695c", 15, { rating: 4.5, ratings: 5100, downloads: 500000, permissions: ["camera"], openSource: true, page: { text: t("app.scan_page"), actions: act("scan") }, reviews: [said("Awa", 5, "app.scan_r1")] }),
      app("video", "video", "#c62828", 380, { rating: 4.1, ratings: 64000, downloads: 10000000, ads: t("app.ads"), reviews: [said("Moussa", 4, "app.video_r1")] }),
      app("light", "torch", "#8d5a00", 32, { maker: t("app.light_maker"), rating: 2.1, ratings: 940, downloads: 50000, ads: t("app.light_ads"), permissions: ["contacts", "microphone", "location"], asks: ["contacts"],
        page: { text: t("app.light_page") }, reviews: [said("Fanta", 1, "app.light_r1"), said("John", 2, "app.light_r2")] }),
      app("cars", "car", "#37474f", 1200, { maker: t("app.cars_maker"), rating: 4.0, ratings: 210000, downloads: 5000000, buys: true, ads: t("app.ads"), reviews: [said("Sekou", 4, "app.cars_r1")] }),
      { id: "plenty-heaps", name: "Plenty Heaps", maker: "Faya Games", size: 92, rating: 4.7, ratings: 3200, downloads: 100000, about: t("app.heaps_about"), words: t("app.heaps_words"), permissions: [], reviews: [said("Hawa", 5, "app.heaps_r1")] },
      { id: "bobo-na-mi", name: "Bobo na Mi", maker: "Faya Games", size: 38, rating: 4.6, ratings: 1500, downloads: 50000, about: t("app.bobo_about"), words: t("app.bobo_words"), permissions: [], reviews: [said("Lamin", 5, "app.bobo_r1")] }
    ];
  }
  // A phone on Wi-Fi with Faya Store. o: { installed, storage, home (more icons), open, share, sources, extra }.
  function appPhone(o) {
    o = o || {};
    return function (t) {
      var installed = o.installed || [], x = {
        locked: false, notifications: [], keyboard: true, storage: (o.storage || phoneFiles)(t), settings: { wifi: true },
        store: { apps: storeApps(t), sponsored: [{ app: "light", words: t("app.light_words") }] }, installed: installed, sources: o.sources || [],
        home: ["clock", "gallery", "files", "settings", "store"].concat(o.home || [], installed.map(function (i) { return i.id || i; })) };
      if (o.open) x.open = o.open;
      if (o.share) x.share = o.share(t);
      if (o.packages) x.packages = o.packages(t);
      return firstSteps(t, x);
    };
  }
  // Nearly full: about 210 MB free of 16 GB.
  function fullOfApps(t) {
    var s = phoneFiles(t);
    s.internal.total = 16384;
    s.internal.system = 11300;
    s.internal.files.Movies["VID_0305.mp4"] = file("video", 205);
    return s;
  }
  // An app's icon on the home screen (or among all apps), from anywhere.
  function iconHint(id, action) {
    return function (s) {
      if (s.shade) return "nav:back";
      if (s.view !== "home" && s.view !== "drawer") return "nav:home";
      return action ? { target: "app:" + id, action: action } : "app:" + id;
    };
  }
  function inStore(then) {
    return function (s) {
      if (s.shade) return "nav:back";
      if (s.dialog) return "dialog:cancel";
      if (s.view !== "app" || s.app !== "store") return iconHint("store")(s);
      return then(s, s.appState);
    };
  }
  // To an app's page, by searching for the words in `query` (a word key), then then(state, the store's state).
  function storePage(id, query, then) {
    return inStore(function (s, a) {
      if (a.view === "app") return a.id !== id ? "app-back" : then ? then(s, a) : null;
      if (a.results.indexOf(id) >= 0 || !query) return a.view === "mine" ? "store-tab:home" : "store-app:" + id;
      if (a.view === "mine") return "store-tab:home";
      return typeInto(s, "store-search", w(query), function () { return "store-go"; });
    });
  }
  function installed(id, from) { return function (e) { return e.type === "app.install" && e.app === id && (!from || e.from === from); }; }
  function storeInstall(id, query) {
    return { done: installed(id), hint: storePage(id, query, function (s, a) { return a.status === "none" ? "store-install" : "store-state"; }) };
  }
  // An app's page in Settings › Apps, then then(state).
  function appSettings(id, then) {
    var list = phoneSettings("apps", function (s) { return s.appState.app === id ? then(s) : s.appState.app || s.appState.unknown ? "app-back" : "settings-app:" + id; });
    return function (s) { return s.dialog ? (s.dialogKind === "uninstall" ? "dialog:uninstall" : "dialog:cancel") : list(s); };
  }
  function uninstalled(id, why) {
    return { done: function (e) { return e.type === "app.uninstall" && e.app === id; }, fail: function (e) { return e.type === "app.uninstall" && e.app !== id ? why : null; },
             hint: appSettings(id, function () { return "app-uninstall"; }) };
  }
  // The permission question an app asks: open it, tap its button (if it has one), and answer.
  function answered(id, permission, yes, why) {
    return { done: function (e) { return e.type === "permission.set" && e.app === id && e.permission === permission && (e.value !== "deny") === yes; },
             fail: function (e) { return e.type === "permission.set" && e.app === id && e.permission === permission && (e.value !== "deny") !== yes ? why : null; },
             hint: function (s) {
               if (s.dialogKind === "permission") return yes ? "dialog:allow" : "dialog:deny";
               if (s.dialog) return "dialog:cancel";
               if (s.view === "app" && s.app === id) return yes ? "do:" + id : "nav:home";
               return iconHint(id)(s);
             } };
  }
  function permissionOff(id, permission) {
    return { done: function (e) { return e.type === "permission.set" && e.app === id && e.permission === permission && e.value === "deny" && e.from === "settings"; },
             hint: appSettings(id, function () { return "perm:" + permission; }) };
  }
  function taskOf(say, x, scenario) { return { say: say, scenario: scenario, done: x.done, fail: x.fail, hint: x.hint, judge: x.judge }; }

  var LIGHT_ON = { id: "light", permissions: { contacts: "deny", microphone: "allow", location: "allow" } };
  var INSTALLING = {
    id: "installing-apps", group: "phones", next: "sharing-apps",
    steps: [
      { learn: "ia.learn_1", scenario: appPhone(), tasks: [
        { say: "ia.try_search", done: function (e) { return e.type === "store.search" && e.found.indexOf("dictionary") >= 0; },
          hint: inStore(function (s, a) { return a.view === "app" ? "app-back" : a.view === "mine" ? "store-tab:home" : typeInto(s, "store-search", w("ia.q_dictionary"), function () { return "store-go"; }); }) },
        { say: "ia.try_page", done: function (e) { return e.type === "store.open" && e.id === "dictionary"; }, hint: storePage("dictionary", "ia.q_dictionary") },
        options("ia.try_size", "ia.a_", ["mb24", "mb240", "gb2"], "mb24", "ia.why_size")] },
      { learn: "ia.learn_2", scenario: appPhone({ open: { app: "store", args: { app: "dictionary" } } }), tasks: [
        taskOf("ia.try_install", storeInstall("dictionary")),
        { say: "ia.try_open", done: function (e) { return e.type === "app.open" && e.app === "dictionary"; },
          hint: function (s) { return s.view === "app" && s.app === "store" && s.appState.id === "dictionary" ? "store-open" : iconHint("dictionary")(s); } },
        options("ia.try_wifi", "ia.a_", ["data", "wifi", "airplane"], "wifi", "ia.why_wifi")] },
      { learn: "ia.learn_3", scenario: appPhone({ storage: fullOfApps, installed: ["scan", { id: "cars", data: 600 }, "weather"] }), tasks: [
        { say: "ia.try_nospace", done: function (e) { return e.type === "install.stopped" && e.app === "video"; }, hint: storeInstall("video").hint },
        taskOf("ia.try_make_room", uninstalled("cars", "ia.why_other_app")),
        taskOf("ia.try_again", storeInstall("video"))] },
      { learn: "ia.learn_4", scenario: appPhone({ installed: ["scan", "light", { id: "weather", permissions: { location: "allow" } }] }), tasks: [
        taskOf("ia.try_scan", answered("scan", "camera", true, "ia.why_scan")),
        taskOf("ia.try_light", answered("light", "contacts", false, "ia.why_light")),
        taskOf("ia.try_location", permissionOff("weather", "location"))] },
      { learn: "ia.learn_5", scenario: appPhone({ installed: ["scan", LIGHT_ON, "weather"] }), tasks: [
        { say: "ia.try_hold", done: uninstalled("light").done, fail: uninstalled("light", "ia.why_wrong_app").fail, hint: function (s) {
          if (s.dialogKind === "icon-menu") return "icon:uninstall";
          if (s.dialog) return s.dialogKind === "uninstall" ? "dialog:uninstall" : "dialog:cancel";
          return iconHint("light", "hold")(s);
        } },
        options("ia.try_data", "ia.a_", ["notes_stay", "notes_go"], "notes_go", "ia.why_data")] }
    ],
    check: [
      taskOf("ia.check_install", storeInstall("weather", "ia.q_weather"), appPhone({ installed: [LIGHT_ON, "scan"] })),
      taskOf("ia.check_allow", answered("weather", "location", true, "ia.why_weather")),
      options("ia.check_wifi", "ia.a_", ["wifi", "airplane", "data"], "wifi", "ia.why_wifi"),
      options("ia.check_space", "ia.a_", ["close", "dark", "uninstall"], "uninstall", "ia.why_space"),
      options("ia.check_contacts", "ia.a_", ["allow", "dont_allow"], "dont_allow", "ia.why_light"),
      taskOf("ia.check_mic", permissionOff("light", "microphone")),
      taskOf("ia.check_uninstall", uninstalled("light", "ia.why_wrong_app"))
    ]
  };

  // Install files in Download: one that isn't whole, and one from a stranger.
  function sharedFiles(t) {
    var s = phoneFiles(t), dl = s.internal.files.Download;
    delete dl["plenty-heaps.apk"];
    dl["bobo-na-mi.apk"] = { type: "apk", size: 21, app: "bobo-na-mi", broken: true };
    dl[t("sa.f_bonus")] = { type: "apk", size: 6, app: "pay-bonus", harmful: t("sa.why_harmful") };
    return s;
  }
  function noHeaps(t) { var s = phoneFiles(t); delete s.internal.files.Download["plenty-heaps.apk"]; return s; }
  function bonus(t) { return [{ id: "pay-bonus", name: t("sa.p_bonus"), icon: "wallet", color: "#0b6e4f", size: 6, permissions: ["sms", "contacts"] }]; }
  function apk(id, size) { return { name: id + ".apk", file: { type: "apk", size: size, app: id } }; }
  function sharing(o) {
    return function (t) {
      var x = { phones: [{ id: "ama", name: t("sa.ama") }, { id: "musa", name: t("sa.musa") }] };
      if (o.from) { x.incoming = apk(o.app, o.size); x.incoming.from = o.from; }
      if (o.received) x.received = [o.received];
      return x;
    };
  }
  function inShare(then) {
    return function (s) {
      if (s.shade) return "nav:back";
      if (s.dialogKind === "unknown-source") return "dialog:settings";
      if (s.dialogKind === "package-install") return "dialog:install";
      if (s.dialog) return s.dialogKind === "package-done" ? "dialog:ok" : "dialog:cancel";
      if (s.view !== "app" || s.app !== "share") return iconHint("share")(s);
      return then(s, s.appState);
    };
  }
  function receive(name) {
    return { done: function (e) { return e.type === "share.accept" && e.name === name; }, fail: function (e) { return e.type === "share.refuse" ? "sa.why_accept" : null; },
             hint: inShare(function (s, a) { return a.view === "home" ? "share-receive" : a.view === "receive" ? "share-accept" : "app-back"; }) };
  }
  function installShared(id) {
    var there = inShare(function (s, a) { return a.view === "home" ? "share-receive" : a.view === "receive" ? "share-install:0" : "app-back"; });
    return { done: installed(id, "share"), hint: function (s) {
      if (s.view === "app" && s.app === "settings" && s.appState.unknown && s.sources.indexOf("share") < 0) return "source:share";
      return there(s);
    } };
  }
  var closeDoor = {
    done: function (e) { return e.type === "source.allow" && e.source === "share" && !e.value; },
    hint: function (s) {
      if (s.dialog) return "dialog:" + (s.dialogKind === "package-done" ? "ok" : "cancel");
      return phoneSettings("apps", function (s2) { return s2.appState.unknown ? "source:share" : s2.appState.app ? "app-back" : "unknown-apps"; })(s);
    }
  };
  function sendApp(id, to) {
    return { done: function (e) { return e.type === "share.send" && e.id === id && e.to === to; },
             hint: inShare(function (s, a) { return a.view === "home" ? "share-send" : a.view === "send" ? "share-pick:" + id : a.view === "phones" && a.sending === id ? "share-phone:" + to : "app-back"; }) };
  }
  var openBroken = {
    done: function (e) { return e.type === "package.stopped" && e.app === "bobo-na-mi" && e.why === "broken"; },
    hint: function (s) { return s.dialog ? "dialog:cancel" : phoneGo("internal/Download", function () { return "item:bobo-na-mi.apk"; })(s); }
  };
  function deleteBonus(say, scenario) {
    return { say: say, scenario: scenario, done: function (e) { return e.type === "file.delete" && e.path.split("/").pop() === w("sa.f_bonus"); },
             fail: function (e) { return e.type === "package.open" && e.app === "pay-bonus" ? "sa.why_opened" : null; },
             hint: function (s) { return phoneDelete(w("sa.f_bonus"), "internal/Download")(s); } };
  }
  var FILES_SHARED = appPhone({ home: ["share"], storage: sharedFiles, packages: bonus, sources: ["files"], open: { app: "files" } });

  var SHARING = {
    id: "sharing-apps", group: "phones", next: "calls-and-messages",
    steps: [
      { learn: "sa.learn_1", scenario: appPhone({ home: ["share"], storage: noHeaps, share: sharing({ from: "ama", app: "plenty-heaps", size: 92 }) }), tasks: [
        taskOf("sa.try_receive", receive("plenty-heaps.apk")),
        options("sa.try_data", "sa.a_", ["mb92", "none"], "none", "sa.why_data")] },
      { learn: "sa.learn_2", scenario: appPhone({ home: ["share"], share: sharing({ received: apk("plenty-heaps", 92) }), open: { app: "share", args: { view: "receive" } } }), tasks: [
        taskOf("sa.try_install", installShared("plenty-heaps")),
        taskOf("sa.try_close_door", closeDoor)] },
      { learn: "sa.learn_3", scenario: FILES_SHARED, tasks: [
        taskOf("sa.try_broken", openBroken),
        options("sa.try_why_broken", "sa.a_", ["keep_trying", "send_again"], "send_again", "sa.why_broken"),
        deleteBonus("sa.try_delete", FILES_SHARED)] },
      { learn: "sa.learn_4", scenario: appPhone({ home: ["share"], installed: ["plenty-heaps", "scan"], share: sharing({}) }), tasks: [
        taskOf("sa.try_send", sendApp("plenty-heaps", "musa")),
        options("sa.try_open", "sa.a_", ["playstore", "localsend", "sms"], "localsend", "sa.why_open"),
        options("sa.try_hurry", "sa.a_", ["do_it", "hang_up"], "hang_up", "sa.why_hurry")] }
    ],
    check: [
      taskOf("sa.check_receive", receive("dictionary.apk"), appPhone({ home: ["share"], share: sharing({ from: "musa", app: "dictionary", size: 24 }) })),
      taskOf("sa.check_install", installShared("dictionary")),
      taskOf("sa.check_close_door", closeDoor),
      taskOf("sa.check_send", sendApp("dictionary", "ama")),
      options("sa.check_bank", "sa.a_", ["stranger", "store"], "store", "sa.why_bank"),
      options("sa.check_broken", "sa.a_", ["not_whole", "phone_old"], "not_whole", "sa.why_broken"),
      deleteBonus("sa.check_delete", FILES_SHARED)
    ]
  };

  // ------------------------------------------------------------------ Chat apps (FayaChat: devices/apps/chat.js)

  function chatPhone(o) {
    o = o || {};
    return function (t) {
      var x = { locked: false, notifications: [], keyboard: true, home: ["clock", "gallery", "settings", "store", "chat", "pay"], settings: { wifi: !o.offline, data: false },
        chat: { photos: [{ id: "goat", label: t("ca.p_goat"), size: 2.1 }, { id: "school", label: t("ca.p_school"), size: 2.8 }], contacts: [
          { id: "ama", name: "Ama" }, { id: "mum", name: t("ca.mum") }, { id: "musa", name: "Musa" }],
          chats: [
            { id: "ama", name: "Ama", unread: 1, messages: [{ text: t("ca.m_ama_1"), time: "08:15" }, { me: true, text: t("ca.m_me_1"), time: "08:16", status: "read" }, { text: t("ca.m_ama_2"), time: "09:30" }] },
            { id: "market", name: t("ca.market"), group: true, unread: 3, members: ["Fatu", "Ibrahim", "Ama", "555 0171"], messages: [
              { from: "Fatu", text: t("ca.m_market_1"), time: "07:45" }, { from: "Ibrahim", text: t("ca.m_market_2"), time: "08:02" }, { from: "555 0171", text: t("ca.m_rumour"), time: "08:40", forwarded: "many" }] },
            { id: "mum", name: t("ca.mum"), messages: [{ text: t("ca.m_mum_1"), time: t("day.yesterday") }] },
            { id: "musa", name: "Musa", messages: [{ voice: 14, time: t("day.monday") }] }] } };
      if (o.easy) x.chat.chats.unshift({ id: "easy", name: t("ca.unknown_group"), group: true, addedBy: NUM.stranger, members: [NUM.stranger, "555 0170", "555 0175"], messages: [{ from: NUM.stranger, text: t("ca.m_easy"), time: "09:20" }] });
      if (o.stranger) x.chat.chats.unshift({ id: "stranger", name: NUM.stranger, stranger: true, unread: 1, messages: [{ text: t("ca.m_stranger"), time: "09:36" }] });
      if (o.open) x.open = { app: "chat", args: o.open === true ? null : { chat: o.open } };
      return firstSteps(t, x);
    };
  }
  function inChat(then) {
    return function (s) {
      if (s.shade) return "nav:back";
      if (s.view !== "app" || s.app !== "chat") return s.dialog ? "dialog:cancel" : iconHint("chat")(s);
      return then(s, s.appState);
    };
  }
  // In one chat, with nothing picked or open over it, then then(state, the app's state).
  function theChat(id, then) {
    return inChat(function (s, a) {
      if (s.dialog) return "dialog:cancel";
      if (a.recording === "locked") return "voice-cancel";
      if (a.view === "list") return "chat:" + id;
      if (a.chat !== id || a.view !== "chat") return "app-back";
      return a.selected !== null ? "msg-cancel" : then(s, a);
    });
  }
  function chatSend(id, key) {
    return { done: function (e) { return e.type === "chat.send" && e.chat === id && e.text.toLowerCase() === w(key).toLowerCase(); },
             hint: theChat(id, function (s) { return typeInto(s, "chat-box", w(key), function () { return "chat-send"; }); }) };
  }
  var emptyBox = function (s, then) { var k = kbOf(s); return k && k.box.target === "chat-box" && k.box.text ? "key:backspace" : then; };
  function chatVoice(id) {
    return { done: function (e) { return e.type === "chat.voice" && e.chat === id; },
             hint: function (s) {
               if (s.app === "chat" && s.appState && s.appState.recording === "locked" && s.appState.chat === id) return "voice-send";
               return theChat(id, function (s2) { return emptyBox(s2, { target: "chat-mic", action: "hold" }); })(s);
             } };
  }
  // Touch and hold message n of a chat, then a button at the top.
  function pickMessage(id, n, button) {
    return inChat(function (s, a) {
      if (a.view === "chat" && a.chat === id && a.selected === n) return button;
      return theChat(id, function () { return { target: "chat-msg:" + n, action: "hold" }; })(s);
    });
  }
  function chatForward(id, n, to) {
    var pick = pickMessage(id, n, "msg-forward");
    return { done: function (e) { return e.type === "chat.forward" && e.from === id && e.text === w("ca.m_ama_2") && e.to.indexOf(to) >= 0; },
             hint: inChat(function (s, a) {
               if (a.view !== "forward") return pick(s);
               var wrong = a.to.filter(function (x) { return x !== to; })[0];
               return wrong ? "forward-to:" + wrong : a.to.length ? "forward-send" : "forward-to:" + to;
             }) };
  }
  // A page about a chat (its name at the top), then then().
  function chatInfo(id, then) {
    return inChat(function (s, a) {
      if (a.view === "info" && a.chat === id) return then(s, a);
      return theChat(id, function () { return "chat-title"; })(s);
    });
  }
  var muteMarket = { done: function (e) { return e.type === "chat.mute" && e.chat === "market" && e.value; }, hint: chatInfo("market", function () { return "chat-mute"; }) };
  var reportStranger = {
    done: function (e) { return e.type === "chat.block" && e.chat === "stranger"; },
    fail: function (e) { return e.type === "chat.send" && e.chat === "stranger" ? "ca.why_replied" : null; },
    hint: inChat(function (s, a) { return s.dialogKind === "block" ? "dialog:block" : theChat("stranger", function () { return "chat-report"; })(s); })
  };
  var goOnline = {
    done: function (e) { return e.type === "chat.delivered" && e.chat === "mum" && e.text.toLowerCase() === w("ca.ok").toLowerCase(); },
    hint: function (s) {
      var a = s.app === "chat" && s.appState, waiting = a && a.chat === "mum" && a.last && a.last.status === "waiting";
      if (waiting) return s.shade ? "tile:wifi" : "status-bar";
      return chatSend("mum", "ca.ok").hint(s);
    }
  };
  var makeGroup = {
    done: function (e) { return e.type === "group.create" && e.name.toLowerCase() === w("ca.team").toLowerCase() && e.members.indexOf("ama") >= 0 && e.members.indexOf("musa") >= 0; },
    hint: inChat(function (s, a) {
      if (s.dialog) return "dialog:cancel";
      if (a.view === "list") return "chat-new";
      if (a.view === "new") return "new-group";
      if (a.view === "members") {
        if (a.members.indexOf("mum") >= 0) return "member:mum";
        return a.members.indexOf("ama") < 0 ? "member:ama" : a.members.indexOf("musa") < 0 ? "member:musa" : "members-next";
      }
      if (a.view === "name") return typeInto(s, "group-name", w("ca.team"), function () { return "group-create"; });
      return "app-back";
    })
  };

  var CHAT_APPS = {
    id: "chat-apps", group: "phones", next: "short-codes",
    steps: [
      { learn: "ca.learn_1", scenario: chatPhone(), tasks: [
        taskOf("ca.try_send", chatSend("ama", "ca.hello")),
        taskOf("ca.try_offline", goOnline, chatPhone({ offline: true, open: true })),
        options("ca.try_cheaper", "ca.a_", ["texts", "chat"], "chat", "ca.why_cheaper")] },
      { learn: "ca.learn_2", scenario: chatPhone({ open: "mum" }), tasks: [
        taskOf("ca.try_voice", chatVoice("mum")),
        { say: "ca.try_photo", done: function (e) { return e.type === "chat.photo" && e.chat === "mum" && e.photo === "goat"; },
          hint: inChat(function (s, a) { return a.view === "attach" && a.chat === "mum" ? "attach:goat" : theChat("mum", function () { return "chat-attach"; })(s); }) },
        options("ca.try_most", "ca.a_", ["voice_note", "video_call", "message"], "video_call", "ca.why_most")] },
      { learn: "ca.learn_3", scenario: chatPhone({ open: true, easy: true }), tasks: [
        taskOf("ca.try_group", makeGroup),
        taskOf("ca.try_mute", muteMarket),
        { say: "ca.try_leave", done: function (e) { return e.type === "chat.leave" && e.chat === "easy"; },
          hint: inChat(function (s) { return s.dialogKind === "leave" ? "dialog:leave" : chatInfo("easy", function () { return "chat-leave"; })(s); }) }] },
      { learn: "ca.learn_4", scenario: chatPhone({ open: true }), tasks: [
        taskOf("ca.try_forward", chatForward("ama", 2, "mum")),
        { say: "ca.try_rumour", scenario: chatPhone({ open: true }), done: function (e) { return e.type === "chat.delete" && e.chat === "market" && e.n === 2; },
          fail: function (e) { return e.type === "chat.forward" ? "ca.why_rumour" : null; },
          hint: function (s) { return s.dialogKind === "delete" ? "dialog:delete" : pickMessage("market", 2, "msg-delete")(s); } }] },
      { learn: "ca.learn_5", scenario: chatPhone({ open: true, stranger: true }), tasks: [
        taskOf("ca.try_report", reportStranger),
        options("ca.try_code", "ca.a_", ["mistake", "take"], "take", "ca.why_code"),
        options("ca.try_same", "ca.a_", ["any_app", "same_app"], "same_app", "ca.why_same")] }
    ],
    check: [
      taskOf("ca.check_forward", chatForward("ama", 2, "musa"), chatPhone({ stranger: true })),
      taskOf("ca.check_send", chatSend("ama", "ca.thanks")),
      taskOf("ca.check_voice", chatVoice("ama")),
      taskOf("ca.check_mute", muteMarket),
      options("ca.check_ticks", "ca.a_", ["was_read", "waiting", "alarm"], "waiting", "ca.why_ticks"),
      taskOf("ca.check_report", reportStranger),
      options("ca.check_code", "ca.a_", ["send_code", "never"], "never", "ca.why_friend"),
      options("ca.check_group", "ca.a_", ["everyone", "only_friend"], "everyone", "ca.why_group")
    ]
  };

  // ------------------------------------------------------------------ Phone shortcuts (optional)

  function shortcutPhone(extra) {
    return function (t) {
      var x = { locked: false, notifications: [], buttons: true, keyboard: true };
      Object.keys(extra || {}).forEach(function (k) { x[k] = typeof extra[k] === "function" ? extra[k](t) : extra[k]; });
      return firstSteps(t, x);
    };
  }
  var splitTwo = {
    done: function (e) { return e.type === "split.open" && e.top === "browser" && e.bottom === "messages"; },
    hint: function (s) {
      if (s.dialogKind === "card-menu") return "card:split";
      if (s.dialog) return "dialog:cancel";
      if (s.shade) return "nav:back";
      if (s.splitPick) return s.splitPick === "browser" ? "app:messages" : "nav:home";
      if (s.recents.indexOf("browser") < 0) return s.view === "home" || s.view === "drawer" ? "app:browser" : "nav:home";
      return s.view === "recents" ? "card-menu:browser" : "nav:recent";
    }
  };
  function addTile(key) {
    return { done: function (e) { return e.type === "tiles.change" && e.key === key && e.added; },
             hint: function (s) { return !s.shade ? "status-bar" : s.editingTiles ? "tile-add:" + key : "tiles-edit"; } };
  }
  function twicePower(opens) {
    return { done: function (e) { return e.type === "power.double" && e.opens === opens; },
             hint: function (s) { return s.dialog ? "dialog:cancel" : { target: "power", action: "double" }; } };
  }
  var DRAFT_PHONE = shortcutPhone({ open: { app: "messages", args: { thread: "mum" } }, messages: function (t) {
    return { threads: [{ id: "mum", name: t("ty.mum"), messages: [{ text: t("ty.mum_1"), time: "08:02" }] }], draft: { mum: t("pt.draft") } }; } });
  // Where the letter is missing: as far as the draft and the right message are the same.
  function missingAt() { var a = w("pt.draft"), b = w("pt.fixed"), i = 0; while (a.charAt(i) === b.charAt(i)) i++; return i; }
  function draftHint(then) {
    return function (s) {
      if (s.view !== "app" || s.app !== "messages") return s.view === "home" || s.view === "drawer" ? "app:messages" : "nav:home";
      if (s.appState.thread !== "mum") return s.appState.thread ? "app-back" : "thread:mum";
      var k = kbOf(s);
      if (!k) return "reply:end";
      if (k.box.text !== w("pt.draft")) return typeHint(w("pt.fixed"))(s);
      var by = missingAt() - k.box.caret;
      return by === 0 ? then : { target: "key:space", action: "drag", by: [by * 14 + (by < 0 ? -4 : 4), 0] };
    };
  }
  var slideThere = { done: function (e) { return e.type === "kb.cursor" && e.at === missingAt(); }, hint: draftHint("key:space") };
  var addLetter = { done: function (e) { return e.type === "text.input" && e.text === w("pt.fixed"); },
                    hint: function (s) { return draftHint("key:" + w("pt.fixed").charAt(missingAt()))(s); } };

  var PHONE_SHORTCUTS = {
    id: "phone-shortcuts", group: "phones", next: "fixing-problems-on-a-phone",
    steps: [
      { learn: "pt.learn_1", scenario: shortcutPhone({ recents: ["browser", "messages"] }), tasks: [
        task("pt.try_split", splitTwo),
        { say: "pt.try_unsplit", done: function (e) { return e.type === "split.close" && e.kept === "messages"; }, hint: function (s) { return s.split ? "split-close:top" : splitTwo.hint(s); } }] },
      { learn: "pt.learn_2", scenario: shortcutPhone(), tasks: [
        task("pt.try_tile", addTile("dnd")),
        { say: "pt.try_use_tile", done: function (e) { return e.type === "setting.change" && e.key === "dnd" && e.value && e.from === "tile"; },
          hint: function (s) { return !s.shade ? "status-bar" : s.tiles.indexOf("dnd") < 0 ? (s.editingTiles ? "tile-add:dnd" : "tiles-edit") : s.editingTiles ? "tiles-done" : "tile:dnd"; } }] },
      { learn: "pt.learn_3", scenario: shortcutPhone(), tasks: [
        task("pt.try_double", twicePower("camera")),
        task("pt.try_gesture", setTo("gestures", "doublePower", "torch")),
        task("pt.try_torch", twicePower("torch"))] },
      { learn: "pt.learn_4", scenario: DRAFT_PHONE, tasks: [
        task("pt.try_slide", slideThere),
        task("pt.try_letter", addLetter),
        options("pt.try_home", "pt.a_", ["side", "up", "shake"], "up", "pt.why_home")] }
    ],
    check: [
      taskOf("pt.check_split", splitTwo, shortcutPhone({ recents: ["messages", "browser"] })),
      taskOf("pt.check_tile", addTile("hotspot"), shortcutPhone()),
      task("pt.check_double", twicePower("camera")),
      taskOf("pt.check_letter", addLetter, DRAFT_PHONE),
      options("pt.check_back", "pt.a_", ["recent", "off", "back"], "back", "pt.why_back")
    ]
  };

  // ------------------------------------------------------------------ Fixing problems on a phone (the unit's review)
  // Each task's phone has something wrong. Any way of fixing it counts.

  function brokenPhone(extra) {
    var o = { networks: function (t) { return [{ name: "Faya Home", internet: true }, { name: t("nw.net_library"), internet: false, local: ["box.lan"] }]; },
      browser: function (t) {
        var b = firstSteps(t).browser;
        b.pages["box.lan"] = { title: t("px.box_title"), secure: false, blocks: [{ h: t("px.box_title") }, { p: t("px.box_text") }] };
        return b;
      } };
    Object.keys(extra || {}).forEach(function (k) { o[k] = extra[k]; });
    return shortcutPhone(o);
  }
  // A page that opens once the connection is right: seen in the browser, however it was fixed.
  function pageBack(url, fix) {
    return { done: function (e, s) { return s.view === "app" && s.app === "browser" && s.appState && s.appState.url === url && !s.appState.offline; },
             hint: function (s) {
               if (s.dialog) return "dialog:cancel";
               var f = fix(s);
               if (f) return s.shade ? "tile:" + f : "status-bar";
               if (s.shade) return "nav:back";
               if (s.view !== "app" || s.app !== "browser") return s.view === "home" || s.view === "drawer" ? "app:browser" : "nav:home";
               return s.appState.url === null ? "bookmark:news.faya" : null;
             } };
  }
  var pageFixed = pageBack("news.faya", function (s) { return s.settings.airplane ? "airplane" : !s.network.internet ? "wifi" : null; });
  var boxFixed = pageBack("box.lan", function (s) { return s.settings.data ? "data" : null; });
  // No room for even one photo (4 MB).
  function packedPhone(t) { var p = fullPhone(t); p.internal.system = 12086; return p; }
  function freed(name) {
    var remove = phoneDelete(name, "internal/DCIM/Camera");
    return { done: function (e) { return e.type === "trash.empty" && e.size > 1000; },
             hint: function (s) { return onPhone(s, "internal/DCIM/Camera/" + name) ? remove(s) : emptyTrash(s); } };
  }
  var takePhoto = function (s) { return s.dialog ? "dialog:ok" : s.view === "app" && s.app === "camera" ? "camera-shutter" : iconHint("camera")(s); };
  var closeFrozen = {
    done: function (e) { return (e.type === "app.close" && e.app === "browser") || e.type === "phone.restart" || e.type === "recents.clear"; },
    hint: function (s) {
      if (s.dialogKind === "frozen") return "dialog:close";
      if (s.dialog) return "dialog:cancel";
      if (s.shade) return "nav:back";
      if (s.view === "app" && s.app === "browser") return "frozen";
      return s.view === "recents" ? "close:browser" : "nav:recent";
    }
  };
  var restartPhone = {
    done: function (e) { return e.type === "phone.restart"; },
    hint: function (s) { return s.dialogKind === "power" ? "power:restart" : s.dialog ? "dialog:cancel" : { target: "power", action: "hold" }; }
  };
  var mediaUp = { done: function (e) { return e.type === "setting.change" && e.key === "media" && e.value > 0; }, hint: function () { return "volume-up"; } };
  var FROZEN = { frozen: ["browser"], recents: ["browser", "messages"], open: { app: "browser", args: { url: "news.faya" } } };

  var FIXING_A_PHONE = {
    id: "fixing-problems-on-a-phone", group: "phones", next: "kinds-of-computers",
    steps: [
      { learn: "px.learn_1", scenario: brokenPhone({ settings: { airplane: true }, open: { app: "browser", args: { url: "news.faya" } } }), tasks: [
        task("px.try_airplane", pageFixed),
        taskOf("px.try_off", pageFixed, brokenPhone({ settings: { wifi: false, data: false }, open: { app: "browser", args: { url: "news.faya" } } })),
        taskOf("px.try_local", boxFixed, brokenPhone({ settings: { wifi: true, data: true }, dataFirst: true, wifiName: function (t) { return t("nw.net_library"); }, open: { app: "browser", args: { url: "box.lan" } } }))] },
      { learn: "px.learn_2", scenario: brokenPhone({ storage: packedPhone, home: ["clock", "gallery", "files", "settings", "store", "pay"] }), tasks: [
        { say: "px.try_photo", done: function (e) { return e.type === "camera.full"; }, hint: takePhoto },
        task("px.try_space", freed("VID_0510.mp4")),
        { say: "px.try_photo_again", done: function (e) { return e.type === "camera.photo"; }, hint: takePhoto }] },
      { learn: "px.learn_3", scenario: brokenPhone(FROZEN), tasks: [
        task("px.try_frozen", closeFrozen),
        { say: "px.try_reopen", done: function (e) { return e.type === "app.open" && e.app === "browser"; }, hint: function (s) { return s.locked ? pinHint(s) : s.dialog ? "dialog:cancel" : iconHint("browser")(s); } },
        task("px.try_restart", restartPhone)] },
      { learn: "px.learn_4", scenario: brokenPhone({ settings: { media: 0, mode: "silent" } }), tasks: [
        task("px.try_media", mediaUp),
        task("px.try_ring", setTo("sound", "mode", "sound")),
        taskOf("px.try_talkback", talkbackOff, brokenPhone({ settings: { talkback: true } }))] },
      { learn: "px.learn_5", scenario: brokenPhone(), tasks: [
        options("px.try_ask", "px.a_", ["broken", "exact"], "exact", "px.why_ask"),
        options("px.try_reset", "px.a_", ["restarts", "erases"], "erases", "px.why_reset")] }
    ],
    check: [
      taskOf("px.check_internet", pageFixed, brokenPhone({ settings: { airplane: true }, open: { app: "browser", args: { url: "news.faya" } } })),
      options("px.check_bundle", "px.a_", ["photos", "bundle", "screen"], "bundle", "px.why_bundle"),
      taskOf("px.check_camera", freed("VID_0511.mp4"), brokenPhone({ storage: packedPhone, home: ["clock", "gallery", "files", "settings", "store", "pay"] })),
      taskOf("px.check_frozen", closeFrozen, brokenPhone(FROZEN)),
      taskOf("px.check_ring", setTo("sound", "mode", "sound"), brokenPhone({ settings: { mode: "vibrate" } })),
      options("px.check_first", "px.a_", ["ignore", "reset", "read"], "read", "px.why_first"),
      taskOf("px.check_slow", restartPhone, brokenPhone())
    ]
  };

  // ------------------------------------------------------------------ Software (devices/apps/software.js)
  // What software is, Open source software, File types and default apps, and Updates: on a phone or a computer, with
  // tasks (and checks) for each where they differ ({ phone: [...], desktop: [...] }).

  // The device's version: About phone, or About this computer.
  function aboutPage(say) {
    return { say: say, done: function (e) { return e.type === "settings.page" && e.page === "about"; },
             hint: both(pcSettings(function () { return "settings:about"; }), phoneSettings("about", function () { return null; })) };
  }
  // Something that got stuck, to close: Browser on the phone (from Recent apps), Notes on the computer.
  function stuck(t, kind) {
    return kind === "phone" ? unlocked({ notifications: [], recents: ["browser", "messages"] })(t) : computer(t, { open: [{ app: "notes" }] });
  }
  function closeStuck(say) {
    return { say: { phone: say + "_phone", desktop: say }, scenario: stuck,
             done: function (e) { return (e.type === "app.close" && e.app === "browser") || (e.type === "window.close" && e.app === "notes"); },
             hint: both(function (s) { return win(s, "notes") && win(s, "notes").min ? "task:notes" : "win:notes:close"; },
                        function (s) { return s.view === "recents" ? "close:browser" : "nav:recent"; }) };
  }
  function plainDevice(t, kind) { return kind === "phone" ? unlocked({ notifications: [] })(t) : computer(t); }

  var WHAT_SOFTWARE_IS = {
    id: "what-software-is", group: "software", device: "either", next: "open-source-software",
    steps: [
      { learn: "sw.learn_1", scenario: plainDevice, tasks: [
        options("sw.try_which", "sw.a_", ["battery", "browser", "screen"], "browser", "sw.why_which"),
        options("sw.try_crack", "sw.a_", ["hardware", "software"], "hardware", "sw.why_crack")] },
      { learn: "sw.learn_2", scenario: plainDevice, tasks: [
        { say: { phone: "sw.try_apps_phone", desktop: "sw.try_apps" }, done: function (e) { return e.type === "drawer.open" || e.type === "menu.open"; },
          hint: both(function () { return "menu-button"; }, function (s) { return s.view === "home" ? "all-apps" : "nav:home"; }) },
        options("sw.try_system", "sw.a_", ["messages", "android", "game"], "android", "sw.why_system")] },
      { learn: "sw.learn_3", scenario: plainDevice, tasks: [
        aboutPage({ phone: "sw.try_about_phone", desktop: "sw.try_about" }),
        options("sw.try_newer", "sw.a_", ["v49", "v412"], "v412", "sw.why_newer")] },
      { learn: "sw.learn_4", scenario: stuck, tasks: [
        closeStuck("sw.try_stuck"),
        options("sw.try_one", "sw.a_", ["broken", "app_fault", "battery_low"], "app_fault", "sw.why_one")] }
    ],
    check: [
      options("sw.check_which", "sw.a_", ["charger", "camera_app", "keyboard"], "camera_app", "sw.why_camera_app"),
      options("sw.check_job", "sw.a_", ["internet", "runs", "viruses"], "runs", "sw.why_job"),
      withScene(aboutPage({ phone: "sw.check_about_phone", desktop: "sw.check_about" }), plainDevice),
      options("sw.check_other", "sw.a_", ["same_app", "own_system"], "own_system", "sw.why_other"),
      options("sw.check_newer", "sw.a_", ["v310", "v32"], "v310", "sw.why_newer_2"),
      options("sw.check_needs", "sw.a_", ["android9", "android11", "android13"], "android13", "sw.why_needs"),
      closeStuck("sw.check_stuck"),
      options("sw.check_first", "sw.a_", ["erase", "buy", "reopen"], "reopen", "sw.why_first")
    ]
  };

  // Opening a file in Downloads: a tap on the phone, a double-click on the computer.
  function openFile(name, folder) {
    var sub = folder ? "/" + folder : "";
    return both(function (s) { return goPc("Downloads" + sub, function () { return { target: "item:" + (typeof name === "function" ? name(s) : name), action: "double" }; })(s); },
                function (s) { return phoneGo("internal/Download" + sub, function () { return "item:" + (typeof name === "function" ? name(s) : name); })(s); });
  }
  function fileOpened(name) {
    return function (e) { return e.type === "file.open" && !!e["with"] && e.path.split("/").pop() === (typeof name === "function" ? name() : name); };
  }
  // A device with these files in Downloads, and the apps that open each kind.
  function withDownloads(phoneFiles, pcFiles, openWith, extra) {
    return function (t, kind) {
      var s;
      if (kind === "phone") {
        s = phoneWith(function (t2) {
          return { internal: { total: 32768, system: 12800, files: { DCIM: { Camera: {} }, Download: phoneFiles(t2), Documents: {}, Music: {}, Movies: {}, Pictures: {} } } };
        }, { open: { app: "files", args: { path: "internal/Download" } } })(t);
      } else {
        s = computer(t, { open: [{ app: "files", args: { place: "Downloads" } }] });
        s.files.Downloads = pcFiles(t);
      }
      s.openWith = openWith(kind);
      Object.keys(extra || {}).forEach(function (k) { s[k] = extra[k]; });
      return s;
    };
  }

  // Faya Sums (made up), an open source app: its folder has a README, a licence, and its code.
  function sumsFolder(type) {
    return function (t) {
      var f = {};
      f["README.txt"] = { type: type, size: 0.01, text: t("oss.file_readme") };
      f["LICENSE.txt"] = { type: type, size: 0.03, text: t("oss.file_license") };
      f["sums.js"] = { type: type, size: 0.01, text: "// " + t("oss.file_comment") + "\nfunction total(price, number) {\n  return price * number;\n}" };
      return { "faya-sums": f };
    };
  }
  var SUMS = withDownloads(sumsFolder("doc"), sumsFolder("text"), function (kind) {
    var app = kind === "phone" ? "reader" : "notes";
    return { txt: { apps: [app], use: app }, js: { apps: [app], use: app } };
  });
  function openSums(say, name) { return { say: say, done: fileOpened(name), hint: openFile(name, "faya-sums") }; }

  var OPEN_SOURCE = {
    id: "open-source-software", group: "software", device: "either", next: "choosing-apps",
    steps: [
      { learn: "oss.learn_1", scenario: SUMS, tasks: [
        openSums("oss.try_code", "sums.js"),
        options("oss.try_read", "oss.a_", ["adds", "multiplies", "takes_away"], "multiplies", "oss.why_read")] },
      { learn: "oss.learn_2", scenario: SUMS, tasks: [
        options("oss.try_stops", "oss.a_", ["must_end", "carry_on"], "carry_on", "oss.why_stops"),
        options("oss.try_language", "oss.a_", ["translate", "not_allowed"], "translate", "oss.why_language")] },
      { learn: "oss.learn_3", scenario: SUMS, tasks: [
        options("oss.try_ads", "oss.a_", ["earns_nothing", "ads_pay", "code_pays"], "ads_pay", "oss.why_ads"),
        options("oss.try_pirated", "oss.a_", ["pirated", "is_open"], "pirated", "oss.why_pirated")] },
      { learn: "oss.learn_4", scenario: SUMS, tasks: [
        openSums("oss.try_license", "LICENSE.txt"),
        options("oss.try_which", "oss.a_", ["mit", "gpl", "no_license"], "gpl", "oss.why_which")] }
    ],
    check: [
      options("oss.check_meaning", "oss.a_", ["means_free", "means_open", "means_online"], "means_open", "oss.why_meaning"),
      withScene(openSums("oss.check_license", "LICENSE.txt"), SUMS),
      options("oss.check_friend", "oss.a_", ["may_copy", "may_not_copy"], "may_copy", "oss.why_friend"),
      options("oss.check_data", "oss.a_", ["cant_know", "read_code"], "read_code", "oss.why_data"),
      options("oss.check_ads", "oss.a_", ["yes_free", "no_secret"], "no_secret", "oss.why_secret"),
      options("oss.check_letter", "oss.a_", ["cracked_office", "libreoffice"], "libreoffice", "oss.why_letter"),
      options("oss.check_share", "oss.a_", ["share_code", "pay_makers", "nothing_to_do"], "share_code", "oss.why_share"),
      options("oss.check_better", "oss.a_", ["always_better", "look_first"], "look_first", "oss.why_better")
    ]
  };

  // ---- Choosing apps: two apps for each job, in Faya Store (all made up)

  function choiceApps(t) {
    function app(id, icon, color, size, o) {
      var a = { id: id, name: t("app." + id), icon: icon, color: color, size: size, maker: "Faya Apps", about: t("app." + id + "_about"), words: t("app." + id + "_words"), permissions: [] };
      Object.keys(o).forEach(function (k) { a[k] = o[k]; });
      return a;
    }
    function said(name, stars, key) { return { name: name, stars: stars, text: t(key) }; }
    return [
      app("notebook", "notes", "#2e7d32", 9, { rating: 4.5, ratings: 21000, downloads: 1000000, openSource: true, reviews: [said("Binta", 5, "app.notebook_r1")] }),
      app("supernotes", "notes", "#ad1457", 96, { maker: t("app.light_maker"), rating: 4.9, ratings: 41, downloads: 5000, ads: t("app.ads"), buys: true, permissions: ["contacts", "location"],
        reviews: [said("Samuel", 1, "app.supernotes_r1"), said("Awa", 2, "app.supernotes_r2")] }),
      app("calc", "calculator", "#37474f", 4, { rating: 4.6, ratings: 58000, downloads: 5000000, openSource: true, reviews: [said("Issa", 5, "app.calc_r1")] }),
      app("smartcalc", "calculator", "#e65100", 71, { maker: t("app.light_maker"), rating: 3.2, ratings: 1900, downloads: 100000, ads: t("app.ads"), permissions: ["contacts", "microphone", "location"], reviews: [said("Hawa", 1, "app.smartcalc_r1")] }),
      app("video-lite", "video", "#c62828", 21, { rating: 4.2, ratings: 90000, downloads: 5000000, ads: t("app.ads"), reviews: [said("Kofi", 4, "app.video-lite_r1")] }),
      app("maps", "browser", "#1565c0", 340, { rating: 4.3, ratings: 77000, downloads: 5000000, permissions: ["location"], reviews: [said("Fanta", 4, "app.maps_r1")] }),
      app("maps-lite", "browser", "#1565c0", 16, { rating: 4.2, ratings: 18000, downloads: 1000000, permissions: ["location"], reviews: [said("Lamin", 5, "app.maps-lite_r1")] })
    ];
  }
  function choicePhone(o) {
    return function (t) {
      var s = appPhone(o)(t);
      s.store.apps = choiceApps(t).concat(storeApps(t));
      s.store.sponsored = [{ app: "supernotes", words: t("app.supernotes_words") }, { app: "smartcalc", words: t("app.smartcalc_words") }];
      return s;
    };
  }
  // Install the right one of two: the other one ends the task, and says why.
  function chooseApp(say, id, query, why, scenario) {
    var x = storeInstall(id, query);
    return { say: say, scenario: scenario, done: x.done, hint: x.hint,
             fail: function (e) { return (e.type === "app.install" || e.type === "install.stopped") && e.app !== id ? why : null; } };
  }
  var CHOOSING_APPS = {
    id: "choosing-apps", group: "software", next: "file-types-and-default-apps",
    steps: [
      { learn: "chs.learn_1", scenario: choicePhone(), tasks: [
        { say: "chs.try_search", done: function (e) { return e.type === "store.search" && e.found.indexOf("notebook") >= 0; },
          hint: inStore(function (s, a) { return a.view === "app" ? "app-back" : a.view === "mine" ? "store-tab:home" : typeInto(s, "store-search", w("chs.q_notes"), function () { return "store-go"; }); }) },
        { say: "chs.try_look", done: function (e) { return e.type === "store.open" && e.id === "supernotes"; }, hint: storePage("supernotes", "chs.q_notes") },
        options("chs.try_rating", "chs.a_", ["few_high", "many_good"], "many_good", "chs.why_rating")] },
      { learn: "chs.learn_2", scenario: choicePhone(), tasks: [
        chooseApp("chs.try_open", "notebook", "chs.q_notes", "chs.why_not_open"),
        options("chs.try_common", "chs.a_", ["friends_there", "most_ads"], "friends_there", "chs.why_common")] },
      { learn: "chs.learn_3", scenario: choicePhone(), tasks: [
        chooseApp("chs.try_calc", "calc", "chs.q_calc", "chs.why_perms"),
        options("chs.try_need", "chs.a_", ["need_camera", "need_contacts"], "need_camera", "chs.why_need")] },
      { learn: "chs.learn_4", scenario: choicePhone({ storage: fullOfApps }), tasks: [
        chooseApp("chs.try_lite", "video-lite", "chs.q_video", "chs.why_too_big"),
        options("chs.try_once", "chs.a_", ["install_it", "use_website"], "use_website", "chs.why_once")] }
    ],
    check: [
      chooseApp("chs.check_notes", "notebook", "chs.q_notes", "chs.why_not_open", choicePhone()),
      options("chs.check_ad", "chs.a_", ["best_app", "paid_place"], "paid_place", "chs.why_ad"),
      options("chs.check_rating", "chs.a_", ["many_good", "few_high"], "many_good", "chs.why_rating"),
      chooseApp("chs.check_calc", "calc", "chs.q_calc", "chs.why_perms", choicePhone()),
      options("chs.check_office", "chs.a_", ["collabora", "cracked"], "collabora", "chs.why_office"),
      chooseApp("chs.check_maps", "maps-lite", "chs.q_maps", "chs.why_too_big", choicePhone({ storage: fullOfApps })),
      options("chs.check_chat", "chs.a_", ["friends_there", "most_ads"], "friends_there", "chs.why_common"),
      options("chs.check_lite", "chs.a_", ["loses_some", "loses_nothing"], "loses_some", "chs.why_lite")
    ]
  };

  // ---- File types and default apps

  function song() { return w("fty.f_song") + ".mp3"; }
  function song2() { return w("fty.f_song_2") + ".mp3"; }
  function form() { return w("fty.f_form") + ".pdf"; }
  function filesFor(kind) {
    return function (t) {
      var f = {}, phone = kind === "phone";
      f[t("fty.f_song") + ".mp3"] = { type: "audio", size: 4.2 };
      f[t("fty.f_song_2") + ".mp3"] = { type: "audio", size: 3.8 };
      f[t("fty.f_form") + ".pdf"] = phone ? { type: "doc", size: 0.4 } : { type: "pdf", pages: [t("fty.form_text")] };
      f[t("fty.f_photo") + ".jpg." + (phone ? "apk" : "exe")] = { type: phone ? "apk" : "program", size: 6.1 };
      return f;
    };
  }
  function openers(kind) {
    var pdf = kind === "phone" ? "reader" : "pdf";
    return { mp3: { apps: ["music", "player"], use: "music" }, pdf: { apps: [pdf], use: pdf } };
  }
  var TYPES = withDownloads(filesFor("phone"), filesFor("desktop"), openers);
  var HIDDEN = withDownloads(filesFor("phone"), filesFor("desktop"), openers, { settings: { showExt: false } });
  var showEndings = {
    say: "fty.try_show", done: function (e) { return e.type === "setting.change" && e.key === "showExt" && e.value; },
    hint: goPc("Downloads", function (s) { return s.contextMenu === "folder" ? "ctx:extensions" : { target: "files-main", action: "right", at: "corner" }; })
  };
  var isFake = /\.jpg\.(apk|exe)$/;
  function fakeName(kind) { return w("fty.f_photo") + ".jpg." + (kind === "phone" ? "apk" : "exe"); }
  function deleteFake(say, scenario) {
    return { say: say, scenario: scenario, done: function (e) { return e.type === "file.delete" && isFake.test(e.path); },
             fail: function (e) { return (e.type === "file.open" && isFake.test(e.path)) ? "fty.why_opened" : e.type === "file.delete" && !isFake.test(e.path) ? "fty.why_wrong_delete" : null; },
             hint: function (s, kind) {
               if (kind === "phone") return phoneDelete(fakeName(kind), "internal/Download")(s);
               return goPc("Downloads", function (s2) { return itemMenu(fakeName(kind), "ctx:to-bin")(s2); })(s);
             } };
  }
  // Open with Faya Player: once, or always.
  function openWithPlayer(say, name, always, scenario) {
    return { say: say, scenario: scenario,
             done: function (e, s) { return fileOpened(name)(e) && e["with"] === "player" && (!always || s.openWith.mp3 === "player"); },
             hint: function (s, kind) {
               if (kind === "phone") {
                 return phoneFilesHint(function (s2, a) {
                   if (a.opening) return a.opening.app !== "player" ? "open-app:player" : always ? "open-always" : "open-once";
                   return selectThen(name(), "internal/Download", "act:open-with")(s2);
                 })(s);
               }
               var f = files(s), o = f && f.opening;
               if (s.dialog && o) return o.app !== "player" ? "open-app:player" : o.always !== !!always ? "open-always" : "dialog:open";
               return goPc("Downloads", function (s2) { return itemMenu(name(), "ctx:open-with")(s2); })(s);
             } };
  }

  var FILE_TYPES = {
    id: "file-types-and-default-apps", group: "software", device: "either", next: "updates",
    steps: [
      { learn: "fty.learn_1", scenario: TYPES, tasks: [
        { say: "fty.try_song", done: fileOpened(song), hint: openFile(song) },
        options("fty.try_same", "fty.a_", ["docx", "txt", "pdf"], "pdf", "fty.why_same")] },
      { learn: { phone: "fty.learn_2_phone", desktop: "fty.learn_2" }, scenario: HIDDEN, tasks: {
        phone: [deleteFake("fty.try_fake_phone"), options("fty.try_exe", "fty.a_", ["installs", "wont_run"], "wont_run", "fty.why_exe")],
        desktop: [showEndings, deleteFake("fty.try_fake")] } },
      { learn: { phone: "fty.learn_3_phone", desktop: "fty.learn_3" }, scenario: TYPES, tasks: [
        openWithPlayer("fty.try_with", song, false)] },
      { learn: { phone: "fty.learn_4_phone", desktop: "fty.learn_4" }, scenario: TYPES, tasks: [
        openWithPlayer({ phone: "fty.try_always_phone", desktop: "fty.try_always" }, song, true),
        { say: "fty.try_second", done: fileOpened(song2), hint: openFile(song2) },
        options("fty.try_rename", "fty.a_", ["becomes_pdf", "still_docx"], "still_docx", "fty.why_rename")] }
    ],
    check: [
      { say: "fty.check_form", scenario: TYPES, done: fileOpened(form), hint: openFile(form) },
      options("fty.check_picture", "fty.a_", ["mp3", "png", "xlsx"], "png", "fty.why_picture"),
      deleteFake("fty.check_fake"),
      options("fty.check_windows", "fty.a_", ["apk", "exe", "pdf"], "exe", "fty.why_windows"),
      openWithPlayer("fty.check_with", song, false),
      openWithPlayer("fty.check_always", song2, true, TYPES),
      options("fty.check_none", "fty.a_", ["rename_it", "get_app", "file_broken"], "get_app", "fty.why_none"),
      options("fty.check_rename", "fty.a_", ["plays", "still_picture"], "still_picture", "fty.why_rename_2")
    ]
  };

  // ---- Updates, and drivers

  // up: the system's update; extra: more of the scenario, for each device.
  function updateDevice(up, extra) {
    return function (t, kind) {
      var phone = kind === "phone", s = phone ? firstSteps(t, { locked: false, notifications: [] }) : computer(t);
      s.networks = [{ name: t("nw.net_home"), internet: true }];
      s.wifiName = t("nw.net_home");
      s.settings = { wifi: true, data: true };
      s.updates = { system: { version: phone ? "Android 15" : "Faya OS 1.1", size: phone ? 1240 : 860 } };
      Object.keys(up || {}).forEach(function (k) { if (k === "ready") s.updates.system.ready = up[k]; else s.updates[k] = up[k]; });
      var x = extra && extra[kind] ? extra[kind](t) : {};
      Object.keys(x).forEach(function (k) { s[k] = x[k]; });
      return s;
    };
  }
  function pcUpdates(then) {
    return pcSettings(function (s) { return s.apps.settings.updates ? then(s) : "settings:updates"; });
  }
  function onUpdates(then) { return both(pcUpdates(then), phoneSettings("update", then)); }
  var checkUpdates = { done: function (e) { return e.type === "update.check"; }, hint: onUpdates(function () { return "update-check"; }) };
  var restartUpdate = {
    done: function (e) { return e.type === "update.restart"; },
    hint: onUpdates(function (s) { return !s.updates.checked ? "update-check" : s.updates.system === "ready" ? "update-restart" : "update-download"; })
  };
  function dataOnly() { return { settings: { wifi: false, data: true } }; }
  function hotspotData(t) { return { wifiName: t("nw.net_hotspot"), networks: [{ name: t("nw.net_hotspot"), internet: true }], dataUsage: { used: 2100, apps: [["Faya Video", 1300]] } }; }
  var MOBILE = updateDevice({ checked: true }, { phone: dataOnly, desktop: hotspotData });
  // The phone: join Wi-Fi first, then download. The computer: tell it that its connection is metered.
  function overWifi(say, scenario) {
    return { say: say, scenario: scenario, done: function (e) { return e.type === "update.download" && e.network === "wifi"; },
             fail: function (e) { return e.type === "update.download" && e.network !== "wifi" ? "ud.why_used_data" : null; },
             hint: function (s) {
               return onWifi(s, "nw.net_home") ? phoneSettings("update", function () { return "update-download"; })(s) : joinWifi("nw.net_home")(s, "phone");
             } };
  }
  function meteredOn(say, scenario) {
    return { say: say, scenario: scenario, done: function (e) { return e.type === "setting.change" && e.key === "metered" && e.value; },
             fail: function (e) { return e.type === "update.download" ? "ud.why_used_data" : null; },
             hint: pcSettings(function () { return "toggle:metered"; }) };
  }
  // A frightening pop-up: a page in the phone's Browser, or a window on the computer. Leave it, or close it.
  function scared(t, kind) {
    if (kind === "phone") {
      return firstSteps(t, { locked: false, notifications: [], open: { app: "browser", args: { url: "phone-cleaner.win" } }, browser: { pages: {
        "phone-cleaner.win": { title: t("ud.page_title"), secure: false, blocks: [{ h: t("ud.page_title") }, { warn: t("ud.page_warn") }, { button: t("ud.page_button"), id: "clean" }] } } } });
    }
    var s = soundless(t, kind);
    s.notice = { title: t("ud.popup_title"), text: t("ud.popup_text"), button: t("ud.popup_button") };
    s.open = [{ app: "notice" }];
    return s;
  }
  // The computer after its system was installed again: no sound driver (and a printer's, in the check).
  function soundless(t, kind) {
    return updateDevice({ system: null, checked: true, drivers: [
      { id: "sound", name: t("ud.driver_sound"), about: t("ud.driver_sound_about"), size: 42, sound: true },
      { id: "printer", name: t("ud.driver_printer"), about: t("ud.driver_printer_about"), size: 65 }] })(t, kind);
  }
  function leaveScare(say, scenario) {
    return { say: say, scenario: scenario,
             done: function (e, s) { return (e.type === "window.close" && e.app === "notice") || ((e.type === "nav.home" || e.type === "nav.back") && s.app !== "browser"); },
             fail: function (e) { return e.type === "page.button" || e.type === "notice.press" ? "ud.why_pressed" : null; },
             hint: both(function (s) { return win(s, "notice") && win(s, "notice").min ? "task:notice" : "win:notice:close"; }, function () { return "nav:home"; }) };
  }
  function installDriver(say, id, scenario) {
    return { say: say, scenario: scenario, done: function (e) { return e.type === "update.install" && e.id === id; }, hint: pcUpdates(function () { return "update-install:" + id; }) };
  }
  var UPDATE_WORDS = { desktop: "", phone: "_phone" };
  function byKind(key) { return { phone: key + UPDATE_WORDS.phone, desktop: key }; }
  function firstWithLittleData(say) { return options(say, "ud.a_", ["game", "money_app", "wallpaper"], "money_app", "ud.why_little"); }

  var UPDATES = {
    id: "updates", group: "software", device: "either", next: "calculator",
    steps: [
      { learn: byKind("ud.learn_1"), scenario: updateDevice(), tasks: [
        task(byKind("ud.try_check"), checkUpdates),
        options("ud.try_why", "ud.a_", ["skip_it", "holes"], "holes", "ud.why_why")] },
      { learn: byKind("ud.learn_2"), scenario: MOBILE, tasks: {
        phone: [overWifi("ud.try_wifi"), firstWithLittleData("ud.try_little")],
        desktop: [meteredOn("ud.try_metered"), firstWithLittleData("ud.try_little")] } },
      { learn: "ud.learn_3", scenario: updateDevice({ checked: true, ready: true }), tasks: [
        task(byKind("ud.try_restart"), restartUpdate),
        options("ud.try_wait", "ud.a_", ["turn_off", "wait"], "wait", "ud.why_wait")] },
      { learn: byKind("ud.learn_4"), scenario: scared, tasks: {
        phone: [leaveScare("ud.try_page"), options("ud.try_driver", "ud.a_", ["drives_car", "lets_use", "makes_faster"], "lets_use", "ud.why_driver")],
        desktop: [leaveScare("ud.try_popup"), installDriver("ud.try_sound", "sound")] } }
    ],
    check: {
      phone: [
        withScene(task("ud.check_check_phone", checkUpdates), updateDevice()),
        options("ud.check_why", "ud.a_", ["new_games", "close_holes", "more_storage"], "close_holes", "ud.why_holes"),
        overWifi("ud.check_wifi", MOBILE),
        task("ud.check_restart_phone", restartUpdate),
        options("ud.check_wait", "ud.a_", ["wait", "turn_off"], "wait", "ud.why_wait"),
        leaveScare("ud.check_page", scared),
        options("ud.check_driver", "ud.a_", ["makes_faster", "lets_use", "drives_car"], "lets_use", "ud.why_driver"),
        options("ud.check_old", "ud.a_", ["throw_away", "careful", "same_as_new"], "careful", "ud.why_old")
      ],
      desktop: [
        withScene(task("ud.check_check", checkUpdates), updateDevice()),
        options("ud.check_why", "ud.a_", ["new_games", "close_holes", "more_storage"], "close_holes", "ud.why_holes"),
        meteredOn("ud.check_metered", MOBILE),
        withScene(task("ud.check_restart", restartUpdate), updateDevice({ checked: true })),
        options("ud.check_wait", "ud.a_", ["wait", "turn_off"], "wait", "ud.why_wait"),
        leaveScare("ud.check_popup", scared),
        installDriver("ud.check_printer", "printer"),
        options("ud.check_old", "ud.a_", ["throw_away", "careful", "same_as_new"], "careful", "ud.why_old")
      ]
    }
  };

  // ------------------------------------------------------------------ Websites with forms (devices/site.js)
  // Accounts and signing in, Password managers, Two-step verification, Online forms, and Account theft use these made-up sites.

  var CLASS_AT = "https://class.faya/", LIB_AT = "https://library.faya/", JOBS_AT = "https://jobs.faya/", FAKE_AT = "https://class-faya.help/signin";
  function field(label, name, type) { return "<p><label>" + label + " <input type='" + (type || "text") + "' name='" + name + "'></label></p>"; }
  function sendButton(id, label) { return "<p><button data-id='" + id + "'>" + label + "</button></p>"; }
  function linkTo(url, label) { return "<p><a href='" + url + "'>" + label + "</a></p>"; }
  function need(t, name) { return { field: name, rule: "need", say: t("site.e_need") }; }

  // A phone or a computer with its browser open on a made-up website. more: { vault, kept, closed (no browser yet) }.
  function siteDevice(pages, start, more) {
    return function (t, kind) {
      var o = {}, x = more || {}, b = { made: pages(t), start: start, kept: x.kept ? x.kept(t) : {} };
      if (x.vault) o.vault = x.vault(t);
      o.browser = b;
      if (kind === "phone") {
        o.locked = false; o.notifications = [];
        o.home = ["clock", "gallery", "settings"].concat(x.vault ? ["vault"] : ["store"]);
        if (!x.closed) o.open = { app: "browser" };
        return firstSteps(t, o);
      }
      o.icons = ["files", "browser"].concat(x.vault ? ["vault"] : []).concat(["notes", "settings", "bin"]);
      o.keyboard = { shown: false };
      if (!x.closed) o.open = [{ app: "browser" }];
      return computer(t, o);
    };
  }
  function inSite(then) { return both(pcBrowser(then), phoneBrowser(then)); }
  // Fills a form on the page `at`, a field at a time, then presses its button. want: [[name, value, how]], where how is
  // "pick" (radio buttons), "list" (a drop-down), "tick" (a tick box), or nothing (typing). ways: links from other pages.
  function fillSite(at, want, button, ways) {
    return inSite(function (s, b) {
      if (b.url !== at) return ways && ways[b.url] ? "link:" + ways[b.url] : { target: "address", action: "type", text: at, enter: true };
      var f = b.made.fields;
      for (var i = 0; i < want.length; i++) {
        var name = want[i][0], v = typeof want[i][1] === "function" ? want[i][1]() : want[i][1], how = want[i][2];
        if (f[name] === v) continue;
        if (how === "pick") return "page:" + name + ":" + v;
        if (how === "tick") return "page:" + name;
        return how === "list" ? { target: "page:" + name, action: "set", value: v } : { target: "page:" + name, action: "type", text: v };
      }
      return "page:" + button;
    });
  }
  function siteSent(id) { return function (e) { return e.type === "form.sent" && e.id === id; }; }
  // A task whose fail catches every other answer: the right one isn't a mistake (fail is asked before done).
  function judged(x) { var wrong = x.fail; x.fail = function (e, s) { return x.done(e, s) ? null : wrong(e, s); }; return x; }
  function word(key) { return function () { return w(key); }; }

  // Faya Class: making an account, signing in, a forgotten password, and the account's settings.
  function classPages(t) {
    var m = {}, title = t("site.class"), wrong = t("site.e_signin"), weak = t("site.e_weak");
    var newPassword = [{ field: "new-password", rule: "min", value: 12, say: t("site.e_short") },
      { field: "new-password", rule: "without", value: ["aminata", "1234", "password", "motdepasse"], say: weak }];
    function code(say) { return { from: title, text: t(say) }; }
    m[CLASS_AT] = { title: title, html: "<h1>" + title + "</h1><p>" + t("site.class_about") + "</p>" + linkTo("/signin", t("site.have")) + linkTo("/join", t("site.join")) };
    m[CLASS_AT + "join"] = { title: t("site.join"), html: "<h1>" + t("site.join") + "</h1><form>" + field(t("site.name"), "name") + field(t("site.user"), "user") + field(t("site.new_password"), "new-password", "password") +
      "<p>" + t("site.rule") + "</p>" + sendButton("join", t("site.join")) + "</form>",
      forms: { join: { check: [need(t, "name"), need(t, "user"), { field: "user", rule: "not", value: ["aminata"], say: t("site.e_taken") }].concat(newPassword), to: CLASS_AT + "home", account: { user: "user", password: "new-password" } } } };
    m[CLASS_AT + "signin"] = { title: t("site.signin"), html: "<h1>" + t("site.signin") + "</h1><form>" + field(t("site.user"), "user") + field(t("site.password"), "password", "password") + sendButton("signin", t("site.signin")) + "</form>" +
      linkTo("/forgot", t("site.forgot")) + linkTo("/join", t("site.join")),
      forms: { signin: { check: [need(t, "user"), { field: "password", rule: "is", value: t("site.pw"), say: wrong }, { field: "user", rule: "match", value: "^[Aa]minata-7$", say: wrong }], to: CLASS_AT + "home", account: { user: "user", password: "password" } } } };
    m[CLASS_AT + "forgot"] = { title: t("site.forgot"), html: "<h1>" + t("site.forgot") + "</h1><p>" + t("site.forgot_about") + "</p><form>" + field(t("site.user"), "user") + sendButton("send-code", t("site.send_code")) + "</form>",
      forms: { "send-code": { check: [need(t, "user"), { field: "user", rule: "match", value: "^[Aa]minata-7$", say: t("site.e_nobody") }], sms: code("site.sms_reset"), to: CLASS_AT + "new" } } };
    m[CLASS_AT + "new"] = { title: t("site.reset"), html: "<h1>" + t("site.reset") + "</h1><p>" + t("site.code_sent") + "</p><form>" + field(t("site.code"), "code") + field(t("site.new_password"), "new-password", "password") + "<p>" + t("site.rule") + "</p>" + sendButton("reset", t("site.save_password")) + "</form>",
      forms: { reset: { check: [{ field: "code", rule: "is", value: "482913", say: t("site.e_code") }].concat(newPassword), to: CLASS_AT + "home" } } };
    // The same sign-in, when the account has two-step verification: a code comes after the password.
    m[CLASS_AT + "signin2"] = { title: m[CLASS_AT + "signin"].title, html: m[CLASS_AT + "signin"].html, forms: { signin: { check: m[CLASS_AT + "signin"].forms.signin.check, sms: code("site.sms_code"), to: CLASS_AT + "code" } } };
    m[CLASS_AT + "code"] = { title: t("site.code"), html: "<h1>" + t("site.is_it_you") + "</h1><p>" + t("site.code_sent") + "</p><form>" + field(t("site.code"), "code") + sendButton("go-on", t("site.go_on")) + "</form>",
      forms: { "go-on": { check: [{ field: "code", rule: "is", value: "615204", say: t("site.e_code") }], to: CLASS_AT + "home" } } };
    m[CLASS_AT + "home"] = { title: title, html: "<h1>" + t("site.welcome") + "</h1><p>" + t("site.lessons") + "</p>" + linkTo("/settings", t("site.settings")) + "<form>" + sendButton("sign-out", t("site.signout")) + "</form>", forms: { "sign-out": { to: CLASS_AT } } };
    m[CLASS_AT + "settings"] = { title: t("site.settings"), html: "<h1>" + t("site.settings") + "</h1><form>" + field(t("site.recovery"), "phone") + sendButton("save", t("site.save")) + sendButton("sign-out", t("site.signout")) + "</form>",
      values: { phone: "555 0139" }, forms: { "sign-out": { to: CLASS_AT }, save: { check: [{ field: "phone", rule: "match", value: "^555 ?\\d{4}$", say: t("site.e_phone") }], to: CLASS_AT + "saved" } } };
    m[CLASS_AT + "saved"] = { title: t("site.settings"), html: "<h1>" + t("site.saved") + "</h1><p>" + t("site.recovery") + ": {{phone}}</p>" + linkTo("/settings", t("site.settings")) + "<form>" + sendButton("sign-out", t("site.signout")) + "</form>", forms: { "sign-out": { to: CLASS_AT } } };
    return m;
  }

  // ------------------------------------------------------------------ Accounts and signing in

  var joinClass = { done: siteSent("join"), hint: function (s, kind) { return fillSite(CLASS_AT + "join", [["name", "Aminata"], ["user", "aminata-7"], ["new-password", word("site.pw")]], "join", joinWays)(s, kind); } };
  var joinWays = {}, forgotWays = {};
  joinWays[CLASS_AT] = CLASS_AT + "join"; joinWays[CLASS_AT + "signin"] = CLASS_AT + "join";
  forgotWays[CLASS_AT + "signin"] = CLASS_AT + "forgot"; forgotWays[CLASS_AT] = CLASS_AT + "signin";
  var signInHere = { done: siteSent("signin"), hint: fillSite(CLASS_AT + "signin", [["user", "aminata-7"], ["password", word("site.pw")]], "signin") };
  var askReset = { done: siteSent("send-code"), hint: fillSite(CLASS_AT + "forgot", [["user", "aminata-7"]], "send-code", forgotWays) };
  var newPasswordSet = fillSite(CLASS_AT + "new", [["code", "482913"], ["new-password", word("ac.pw_new")]], "reset");
  function resetHint(s, kind) { var b = browserOf(s); return b && b.url === CLASS_AT + "new" ? newPasswordSet(s, kind) : askReset.hint(s, kind); }
  var resetIt = { done: siteSent("reset"), hint: resetHint };
  function newNumber(e) { return e.type === "form.sent" && e.id === "save"; }
  var settingsWays = {}; settingsWays[CLASS_AT + "saved"] = CLASS_AT + "settings";
  var changeNumber = judged({ done: function (e) { return newNumber(e) && e.values.phone.replace(/\s/g, "") === "5550177"; }, fail: function (e) { return newNumber(e) ? "ac.why_number" : null; },
    hint: fillSite(CLASS_AT + "settings", [["phone", "555 0177"]], "save", settingsWays) });
  var signOutHere = { done: siteSent("sign-out"), hint: inSite(function () { return "page:sign-out"; }) };
  function classAt(page) { return siteDevice(classPages, CLASS_AT + page); }

  var ACCOUNTS = {
    id: "accounts-and-signing-in", group: "internet", device: "either", next: "password-managers",
    steps: [
      { learn: "ac.learn_1", scenario: classAt(""), tasks: [
        { say: "ac.try_join", done: function (e) { return e.type === "page.open" && e.url === CLASS_AT + "join"; }, fail: function (e) { return e.type === "page.open" && e.url === CLASS_AT + "signin" ? "ac.why_join" : null; },
          hint: inSite(function () { return "link:" + CLASS_AT + "join"; }) },
        options("ac.try_need", "ac.a_", ["article", "marks"], "marks", "ac.why_need")] },
      { learn: "ac.learn_2", scenario: classAt("join"), tasks: [
        options("ac.try_strong", "ac.a_", ["name_year", "short", "three_words"], "three_words", "ac.why_strong"),
        taskOf("ac.try_create", joinClass)] },
      { learn: "ac.learn_3", scenario: classAt("signin"), tasks: [
        { say: "ac.try_show", done: function (e) { return e.type === "site.show" && e.shown && e.value === w("site.pw"); },
          hint: inSite(function (s, b) { return b.made.fields.password === w("site.pw") ? "page:show:password" : { target: "page:password", action: "type", text: w("site.pw") }; }) },
        taskOf("ac.try_signin", signInHere)] },
      { learn: "ac.learn_4", scenario: classAt("signin"), tasks: [
        taskOf("ac.try_forgot", askReset),
        taskOf("ac.try_reset", resetIt)] },
      { learn: "ac.learn_5", scenario: classAt("settings"), tasks: [
        taskOf("ac.try_number", changeNumber),
        taskOf("ac.try_signout", signOutHere),
        options("ac.try_old_sim", "ac.a_", ["throw_sim", "change_first"], "change_first", "ac.why_old_sim")] }
    ],
    check: [
      taskOf("ac.check_create", joinClass, classAt("")),
      options("ac.check_strong", "ac.a_", ["long_words", "pet", "swapped"], "long_words", "ac.why_swapped"),
      taskOf("ac.check_signin", signInHere, classAt("signin")),
      options("ac.check_wrong", "ac.a_", ["new_account", "capitals"], "capitals", "ac.why_wrong"),
      taskOf("ac.check_reset", resetIt, classAt("signin")),
      options("ac.check_same", "ac.a_", ["same_easy", "same_risk"], "same_risk", "ac.why_same"),
      taskOf("ac.check_number", changeNumber, classAt("settings")),
      taskOf("ac.check_signout", signOutHere, classAt("home"))
    ]
  };

  // ------------------------------------------------------------------ Online forms

  function formPages(t) {
    var m = {}, lib = t("site.library"), jobs = t("site.jobs");
    function option(v) { return "<option value='" + v + "'>" + t("frm.d_" + v) + "</option>"; }
    function choice(type, name, v, label) { return "<label><input type='" + type + "' name='" + name + "' value='" + v + "'> " + label + "</label>"; }
    var phoneRule = { field: "phone", rule: "match", value: "^555 ?\\d{4}$", say: t("frm.e_phone") };
    m[LIB_AT + "card"] = { title: lib, html: "<h1>" + t("frm.card_title") + "</h1><p>" + t("frm.star") + "</p><form>" + field(t("site.name") + " *", "name") +
      "<p><label>" + t("frm.district") + " * <select name='district'><option value=''>" + t("frm.choose") + "</option>" + ["north", "south", "east"].map(option).join("") + "</select></label></p>" +
      "<p title=\"" + t("frm.card_for") + " *\">" + choice("radio", "kind", "adult", t("frm.adult")) + choice("radio", "kind", "child", t("frm.child")) + "</p>" + field(t("frm.notes"), "notes") + sendButton("card", t("frm.send")) + "</form>",
      forms: { card: { check: [need(t, "name"), need(t, "district"), need(t, "kind")], to: LIB_AT + "card-sent" } } };
    m[LIB_AT + "card-sent"] = { title: lib, html: "<h1>" + t("frm.sent_title") + "</h1><p>" + t("site.name") + ": {{name}}</p><p>" + t("frm.receipt") + "</p>" + linkTo("/card", t("frm.another")) };
    m[LIB_AT + "class"] = { title: lib, html: "<h1>" + t("frm.class_title") + "</h1><form>" + field(t("site.name") + " *", "name") + field(t("frm.phone") + " *", "phone") + field(t("frm.born") + " *", "born") + sendButton("class", t("frm.send")) + "</form>",
      values: { name: "Musa", phone: "555 014", born: "3 / 7" }, forms: { "class": { check: [need(t, "name"), phoneRule, { field: "born", rule: "match", value: "^\\d{2}/\\d{2}/\\d{4}$", say: t("frm.e_born") }], to: LIB_AT + "class-sent" } } };
    m[LIB_AT + "class-sent"] = { title: lib, html: "<h1>" + t("frm.sent_title") + "</h1><p>" + t("frm.receipt") + "</p>" };
    m[JOBS_AT + "review"] = { title: jobs, html: "<h1>" + t("frm.review_title") + "</h1><p>" + t("site.name") + ": {{name}}</p><p>" + t("frm.phone") + ": {{phone}}</p>" + linkTo("/details", t("frm.change")) + "<form>" + sendButton("confirm", t("frm.confirm")) + "</form>", forms: { confirm: { to: JOBS_AT + "sent" } } };
    m[JOBS_AT + "details"] = { title: jobs, html: "<h1>" + t("frm.details_title") + "</h1><form>" + field(t("site.name") + " *", "name") + field(t("frm.phone") + " *", "phone") + sendButton("details", t("frm.next")) + "</form>", forms: { details: { check: [need(t, "name"), phoneRule], to: JOBS_AT + "review" } } };
    m[JOBS_AT + "sent"] = { title: jobs, html: "<h1>" + t("frm.sent_title") + "</h1><p>" + t("frm.receipt") + "</p>" + linkTo("/details", t("frm.change")) };
    m[JOBS_AT + "apply"] = { title: jobs, html: "<h1>" + t("frm.apply_title") + "</h1><form>" + field(t("site.name") + " *", "name") + "<p><strong>" + t("frm.cv") + " *</strong><br><button data-id='file:cv'>" + t("frm.choose_file") + "</button></p><p>" + t("frm.cv_rule") + "</p>" + sendButton("apply", t("frm.send")) + "</form>",
      values: { name: "Musa" }, files: { cv: [{ name: t("frm.f_photo"), size: 6.2, icon: "image" }, { name: t("frm.f_cv"), size: 0.3, icon: "pdf" }, { name: t("frm.f_goat"), size: 1.4, icon: "image" }] },
      forms: { apply: { check: [need(t, "name"), { field: "cv", rule: "need", say: t("frm.e_file") }, { field: "cv", rule: "size", value: 2, say: t("frm.e_big") }], to: JOBS_AT + "sent" } } };
    m[JOBS_AT + "alerts"] = { title: jobs, html: "<h1>" + t("frm.alerts_title") + "</h1><form>" + field(t("site.name") + " *", "name") + field(t("frm.phone") + " *", "phone") + field(t("frm.heard"), "heard") + "<p title=\"" + t("frm.agree") + "\">" + choice("checkbox", "adverts", "yes", t("frm.adverts")) + "</p>" + sendButton("alerts", t("frm.send")) + "</form>",
      values: { adverts: true }, forms: { alerts: { check: [need(t, "name"), phoneRule], to: JOBS_AT + "sent" } } };
    return m;
  }
  function formAt(url, kept) { return siteDevice(formPages, url, { kept: kept }); }
  function wrongNumber(t) { return { name: "Musa", phone: "555 0124" }; }
  function cardFor(name, district, kind) {
    function isCard(e) { return e.type === "form.sent" && e.id === "card"; }
    var again = {}; again[LIB_AT + "card-sent"] = LIB_AT + "card";
    return judged({ done: function (e) { return isCard(e) && e.values.name.trim().toLowerCase() === name.toLowerCase() && e.values.district === district && e.values.kind === kind; },
      fail: function (e) { return isCard(e) ? "frm.why_details" : null; },
      hint: fillSite(LIB_AT + "card", [["name", name], ["district", district, "list"], ["kind", kind, "pick"]], "card", again) });
  }
  var fixForm = { done: siteSent("class"), hint: fillSite(LIB_AT + "class", [["name", "Musa"], ["phone", "555 0142"], ["born", "03/07/1998"]], "class") };
  function isConfirm(e) { return e.type === "form.sent" && e.id === "confirm"; }
  function rightPhone(kept) { return String(kept.phone).replace(/\s/g, "") === "5550142"; }
  var reviewIt = judged({ done: function (e) { return isConfirm(e) && rightPhone(e.kept); }, fail: function (e) { return isConfirm(e) ? "frm.why_review" : null; },
    hint: inSite(function (s, b) {
      if (b.url === JOBS_AT + "sent") return "link:" + JOBS_AT + "details";
      if (b.url === JOBS_AT + "review") return b.made.kept.phone && rightPhone(b.made.kept) ? "page:confirm" : "link:" + JOBS_AT + "details";
      return b.made.fields.phone === "555 0142" ? "page:details" : { target: "page:phone", action: "type", text: "555 0142" };
    }) });
  function isApply(e) { return e.type === "form.sent" && e.id === "apply"; }
  var uploadCv = judged({ done: function (e) { return isApply(e) && e.values.cv === w("frm.f_cv"); }, fail: function (e) { return isApply(e) ? "frm.why_file" : null; },
    hint: inSite(function (s, b) {
      if (b.url !== JOBS_AT + "apply") return { target: "address", action: "type", text: JOBS_AT + "apply", enter: true };
      if (b.made.fields.cv === w("frm.f_cv")) return "page:apply";
      return b.made.choosing ? "file-pick:1" : "page:file:cv";
    }) });
  function isAlerts(e) { return e.type === "form.sent" && e.id === "alerts"; }
  var onlyNeeded = judged({ done: function (e) { return isAlerts(e) && !e.values.adverts; }, fail: function (e) { return isAlerts(e) ? "frm.why_adverts" : null; },
    hint: fillSite(JOBS_AT + "alerts", [["name", "Musa"], ["phone", "555 0142"], ["adverts", false, "tick"]], "alerts") });

  var ONLINE_FORMS = {
    id: "online-forms", group: "internet", device: "either", next: "shopping-online",
    steps: [
      { learn: "frm.learn_1", scenario: formAt(LIB_AT + "card"), tasks: [
        options("frm.try_star", "frm.a_", ["must", "best"], "must", "frm.why_star"),
        taskOf("frm.try_card", cardFor("Musa", "north", "adult"))] },
      { learn: "frm.learn_2", scenario: formAt(LIB_AT + "class"), tasks: [
        { say: "frm.try_press", done: function (e) { return e.type === "form.refused"; }, hint: inSite(function () { return "page:class"; }) },
        taskOf("frm.try_fix", fixForm)] },
      { learn: "frm.learn_3", scenario: formAt(JOBS_AT + "review", wrongNumber), tasks: [
        taskOf("frm.try_review", reviewIt),
        options("frm.try_receipt", "frm.a_", ["close_it", "keep_number"], "keep_number", "frm.why_receipt")] },
      { learn: "frm.learn_4", scenario: formAt(JOBS_AT + "apply"), tasks: [
        taskOf("frm.try_upload", uploadCv),
        options("frm.try_big", "frm.a_", ["smaller", "again_again"], "smaller", "frm.why_big")] },
      { learn: "frm.learn_5", scenario: formAt(JOBS_AT + "alerts"), tasks: [
        taskOf("frm.try_less", onlyNeeded),
        options("frm.try_pin", "frm.a_", ["type_pin", "stop"], "stop", "frm.why_pin")] }
    ],
    check: [
      taskOf("frm.check_card", cardFor("Ama", "east", "child"), formAt(LIB_AT + "card")),
      options("frm.check_empty", "frm.a_", ["leave_empty", "invent"], "leave_empty", "frm.why_empty"),
      taskOf("frm.check_fix", fixForm, formAt(LIB_AT + "class")),
      taskOf("frm.check_review", reviewIt, formAt(JOBS_AT + "review", wrongNumber)),
      options("frm.check_slow", "frm.a_", ["press_more", "wait"], "wait", "frm.why_slow"),
      taskOf("frm.check_upload", uploadCv, formAt(JOBS_AT + "apply")),
      taskOf("frm.check_less", onlyNeeded, formAt(JOBS_AT + "alerts")),
      options("frm.check_password", "frm.a_", ["stop", "type_password"], "stop", "frm.why_password")
    ]
  };

  // ------------------------------------------------------------------ Account theft (on the phone, where the codes come)

  function codeChat(o) {
    return function (t) {
      var chats = [
        { id: "ama", name: "Ama", unread: 1, messages: [{ text: t("ct.m_ama_1"), time: t("day.yesterday") }, { text: t(o.money ? "ct.m_ama_money" : "ct.m_ama_code"), time: "09:36" }] },
        { id: "mum", name: t("ca.mum"), messages: [{ text: t("ca.m_mum_1"), time: t("day.yesterday") }] }];
      if (o.support) chats.unshift({ id: "support", name: t("ct.support"), stranger: true, unread: 1, messages: [{ text: t("ct.m_support"), time: "09:41" }] });
      return firstSteps(t, { locked: false, notifications: [], keyboard: true, home: ["clock", "gallery", "settings", "store", "chat", "pay"], open: { app: "chat", args: o.open ? { chat: o.open } : null },
        chat: { chats: chats, contacts: [{ id: "ama", name: "Ama" }, { id: "mum", name: t("ca.mum") }],
          account: { number: NUM.me, twoStep: false, stolen: !!o.stolen, code: "904371", sms: { from: "FayaChat", text: t("ct.sms_chat") },
            devices: [{ id: "mine", name: t("ct.d_mine"), when: t("ct.d_mine_when") }, { id: "other", name: t("ct.d_other"), when: t("ct.d_other_when") }] } } });
    };
  }
  var signInWithCode = { done: siteSent("go-on"), hint: function (s, kind) {
    var b = browserOf(s);
    return (b && b.url === CLASS_AT + "code" ? fillSite(CLASS_AT + "code", [["code", "615204"]], "go-on") : fillSite(CLASS_AT + "signin2", [["user", "aminata-7"], ["password", word("site.pw")]], "signin"))(s, kind || "phone");
  } };
  var reportSupport = { done: function (e) { return e.type === "chat.block" && e.chat === "support"; }, fail: function (e) { return e.type === "chat.send" && e.chat === "support" ? "ct.why_support" : null; },
    hint: inChat(function (s) { return s.dialogKind === "block" ? "dialog:block" : theChat("support", function () { return "chat-report"; })(s); }) };
  function chatAccount(then) {
    return inChat(function (s, a) {
      if (a.view === "account" || a.view === "twostep" || a.view === "register") return then(s, a);
      return s.dialog ? "dialog:cancel" : a.view === "list" ? "chat-menu" : "app-back";
    });
  }
  var twoStepOn = { done: function (e) { return e.type === "account.twostep" && e.value; },
    hint: chatAccount(function (s, a) { return a.view === "account" ? "account-twostep" : typeInto(s, "pin-box", "730914", function () { return "pin-save"; }); }) };
  var unlinkOther = { done: function (e) { return e.type === "account.unlink" && e.id === "other"; },
    hint: chatAccount(function (s, a) { return s.dialogKind === "unlink" ? "dialog:unlink" : a.view === "twostep" ? "app-back" : "account-device:other"; }) };
  var getItBack = { done: function (e) { return e.type === "account.back"; },
    hint: inChat(function (s, a) { return !a.account.sent ? "account-send" : typeInto(s, "code-box", "904371", function () { return "code-go"; }); }) };

  // A question from Faya Class that nobody asked for, while reading something else.
  function askedAt(t) {
    var m = classPages(t);
    m[LIB_AT] = { title: t("site.library"), html: "<h1>" + t("site.library") + "</h1><p>" + t("tsv.reading") + "</p>", starts: { approve: { site: t("site.class"), number: 47, choices: [12, 47, 83], to: CLASS_AT + "home", no: CLASS_AT + "stopped" } } };
    m[CLASS_AT + "stopped"] = { title: t("site.class"), html: "<h1>" + t("tsv.stopped") + "</h1><p>" + t("tsv.stopped_about") + "</p>" };
    return m;
  }
  var ASKED = siteDevice(askedAt, LIB_AT);
  var notMe = { judge: true, done: function (e) { return e.type === "approve.no"; }, fail: function (e) { return e.type === "approve.yes" || e.type === "approve.wrong" ? "tsv.why_unasked" : null; },
    hint: inSite(function (s, b) { return b.made.more.approve ? "approve:no" : { target: "address", action: "type", text: LIB_AT, enter: true }; }) };

  var ACCOUNT_THEFT = {
    id: "account-theft", group: "safety", next: "privacy",
    steps: [
      { learn: "ct.learn_1", scenario: ASKED, tasks: [
        taskOf("ct.try_prompt", notMe),
        options("ct.try_unasked", "ct.a_", ["ignore_change", "reply_code"], "ignore_change", "ct.why_unasked")] },
      { learn: "ct.learn_2", scenario: codeChat({ open: "ama", support: true }), tasks: [
        options("ct.try_friend", "ct.a_", ["send_it", "call_ama"], "call_ama", "ct.why_friend"),
        taskOf("ct.try_support", reportSupport)] },
      { learn: "ct.learn_4", scenario: codeChat({}), tasks: [
        taskOf("ct.try_unlink", unlinkOther),
        options("ct.try_qr", "ct.a_", ["scan_prize", "never_scan"], "never_scan", "ct.why_qr")] },
      { learn: "ct.learn_5", scenario: codeChat({ stolen: true }), tasks: [
        taskOf("ct.try_back", getItBack),
        options("ct.try_tell", "ct.a_", ["keep_quiet", "warn"], "warn", "ct.why_tell")] },
      { learn: "ct.learn_6", scenario: classAt("signin"), tasks: [
        taskOf("ct.try_reset", resetIt),
        options("ct.try_sim", "ct.a_", ["wait_days", "call_carrier"], "call_carrier", "ct.why_sim")] }
    ],
    check: [
      taskOf("ct.check_prompt", notMe, ASKED),
      options("ct.check_who", "ct.a_", ["nobody", "staff", "family"], "nobody", "ct.why_who"),
      taskOf("ct.check_support", reportSupport, codeChat({ support: true })),
      withScene(options("ct.check_money", "ct.a_", ["send_money", "call_ama"], "call_ama", "ct.why_money"), codeChat({ open: "ama", money: true })),
      taskOf("ct.check_unlink", unlinkOther, codeChat({})),
      taskOf("ct.check_back", getItBack, codeChat({ stolen: true })),
      taskOf("ct.check_reset", resetIt, classAt("signin")),
      options("ct.check_sim", "ct.a_", ["call_carrier", "wait_days"], "call_carrier", "ct.why_sim")
    ]
  };

  // ------------------------------------------------------------------ Password managers

  function passwords(locked) {
    return function (t) {
      return { master: t("pm.master"), locked: locked, items: [
        { host: "class.faya", name: t("site.class"), user: "aminata-7", password: t("site.pw") }, { host: "mail.faya", name: t("sh.mail_title"), user: "aminata.b", password: "Kq7d-mR2x-Tn9w-hV4s" },
        { host: "library.faya", name: t("site.library"), user: "aminata", password: t("pm.old") }, { host: "market.faya", name: t("pm.market"), user: "aminata-shop", password: t("pm.old") }] };
    };
  }
  function managerPages(t) {
    var m = classPages(t), jobs = t("site.jobs"), lib = t("site.library"), fake = m[CLASS_AT + "signin"];
    m[JOBS_AT + "join"] = { title: jobs, html: "<h1>" + jobs + "</h1><form>" + field(t("site.user"), "user") + field(t("site.new_password"), "new-password", "password") + sendButton("join", t("site.join")) + "</form>",
      forms: { join: { check: [need(t, "user"), { field: "new-password", rule: "min", value: 12, say: t("site.e_short") }], to: JOBS_AT + "welcome", account: { user: "user", password: "new-password" } } } };
    m[JOBS_AT + "welcome"] = { title: jobs, html: "<h1>" + t("site.welcome") + "</h1>" + linkTo("/join", t("site.join")) };
    m[LIB_AT + "password"] = { title: lib, html: "<h1>" + lib + "</h1><p>" + t("site.user") + ": aminata</p><form>" + field(t("site.new_password"), "new-password", "password") + sendButton("change", t("site.save_password")) + "</form>",
      forms: { change: { check: [{ field: "new-password", rule: "min", value: 12, say: t("site.e_short") }, { field: "new-password", rule: "not", value: [t("pm.old")], say: t("pm.e_old") }], to: LIB_AT + "changed", account: { user: "user", password: "new-password" } } } };
    m[LIB_AT + "changed"] = { title: lib, html: "<h1>" + t("site.saved") + "</h1>" + linkTo("/password", t("site.reset")) };
    m[FAKE_AT] = { title: fake.title, html: fake.html, forms: {} };
    return m;
  }
  function managerAt(url, locked) { return siteDevice(managerPages, url, { vault: passwords(!!locked), closed: !url, kept: function () { return { user: "" }; } }); }
  function inVault(then) {
    function h(s) {
      var v = s.apps ? s.apps.vault : s.appState;
      if (v.locked) return v.typed === w("pm.master") ? "vault-unlock" : { target: "vault-master", action: "type", text: w("pm.master") };
      return then(v);
    }
    return both(function (s) {
      var x = win(s, "vault");
      if (!x) return { target: "icon:vault", action: "double" };
      return x.min || s.focus !== "vault" ? "task:vault" : h(s);
    }, function (s) { return s.view === "app" && s.app === "vault" ? h(s) : iconHint("vault")(s); });
  }
  function lookUp(host) { return { done: function (e) { return e.type === "vault.open" && e.host === host; }, hint: inVault(function (v) { return v.open && v.open !== host ? "vault-back" : "vault-item:" + host; }) }; }
  var fillClass = { done: siteSent("signin"), hint: fillFromVault() };
  function fillFromVault() {
    return inSite(function (s, b) { return b.url !== CLASS_AT + "signin" ? { target: "address", action: "type", text: CLASS_AT + "signin", enter: true } : b.made.fields.password ? "page:signin" : "vault:fill"; });
  }
  // Sent with the password that the manager made (it starts a form with "suggested" on).
  function suggestedFor(id, again) {
    var suggested = /^[\w]{4}(-[\w]{4}){3}$/;
    function sentIt(e) { return e.type === "form.sent" && e.id === id; }
    return judged({ done: function (e) { return sentIt(e) && suggested.test(e.values["new-password"]); }, fail: function (e) { return sentIt(e) ? "pm.why_suggest" : null; },
      hint: inSite(function (s, b) {
        var f = b.made.fields;
        if (again[b.url]) return "link:" + again[b.url];
        if (f.user === "") return { target: "page:user", action: "type", text: "aminata-7" };
        return b.made.suggested ? "page:" + id : "vault:suggest";
      }) });
  }
  var joinAgain = {}, changeAgain = {};
  joinAgain[JOBS_AT + "welcome"] = JOBS_AT + "join"; changeAgain[LIB_AT + "changed"] = LIB_AT + "password";
  var joinJobs = suggestedFor("join", joinAgain), changeLibrary = suggestedFor("change", changeAgain);

  var PASSWORD_MANAGERS = {
    id: "password-managers", group: "internet", device: "either", next: "two-step-verification",
    steps: [
      { learn: "pm.learn_1", scenario: managerAt(null, true), tasks: [
        { say: "pm.try_open", done: function (e) { return e.type === "vault.unlock"; }, hint: inVault(function () { return "vault-lock"; }) },
        taskOf("pm.try_look", lookUp("mail.faya"))] },
      { learn: "pm.learn_2", scenario: managerAt(JOBS_AT + "join"), tasks: [
        { say: "pm.try_suggest", done: function (e) { return e.type === "vault.suggest"; }, hint: inSite(function () { return "vault:suggest"; }) },
        taskOf("pm.try_create", joinJobs)] },
      { learn: "pm.learn_3", scenario: managerAt(CLASS_AT + "signin"), tasks: [
        taskOf("pm.try_fill", fillClass),
        withScene(options("pm.try_fake", "pm.a_", ["type_it", "fake_site"], "fake_site", "pm.why_fake"), managerAt(FAKE_AT))] },
      { learn: "pm.learn_4", scenario: managerAt(LIB_AT + "password"), tasks: [
        taskOf("pm.try_change", changeLibrary),
        options("pm.try_first", "pm.a_", ["email_first", "game_first"], "email_first", "pm.why_first")] },
      { learn: "pm.learn_5", scenario: managerAt(null), tasks: [
        options("pm.try_master", "pm.a_", ["paper_home", "paper_phone"], "paper_home", "pm.why_master"),
        options("pm.try_shared", "pm.a_", ["shared_no", "shared_yes"], "shared_no", "pm.why_shared")] }
    ],
    check: [
      taskOf("pm.check_look", lookUp("class.faya"), managerAt(null, true)),
      options("pm.check_reuse", "pm.a_", ["one_leak", "one_easy"], "one_leak", "pm.why_reuse"),
      taskOf("pm.check_create", joinJobs, managerAt(JOBS_AT + "join")),
      taskOf("pm.check_fill", fillClass, managerAt(CLASS_AT + "signin")),
      withScene(options("pm.check_fake", "pm.a_", ["fake_site", "type_it"], "fake_site", "pm.why_fake"), managerAt(FAKE_AT)),
      taskOf("pm.check_change", changeLibrary, managerAt(LIB_AT + "password")),
      options("pm.check_remember", "pm.a_", ["all_of_them", "a_few"], "a_few", "pm.why_remember"),
      options("pm.check_lost", "pm.a_", ["maker_tells", "nobody_can"], "nobody_can", "pm.why_lost")
    ]
  };

  // ------------------------------------------------------------------ Downloading files
  // Files land in the device's own Downloads (devices/downloads.js), and Files opens them.

  var GARDEN_AT = "https://school.faya/garden", GUIDE_AT = "https://school.faya/guide", SOUP_AT = "https://recipes.faya/soup", AD_AT = "https://speed-up.win/scan", CHOIR_AT = "https://choir.faya/songs", RAIN_AT = "https://school.faya/rain";
  function downloadPages(phone) {
    return function (t) {
      var m = {}, school = t("dl.garden"), song = t("dl.f_song") + ".mp3";
      function get(id, label) { return "<p><button data-id='get:" + id + "'>" + label + "</button></p>"; }
      function mb(n) { return EdugameDevices.size(n, t); }
      m[GARDEN_AT] = { title: school, html: "<h1>" + school + "</h1><p>" + t("dl.garden_text") + "</p><p><button data-id='pic:tomatoes'>" + t("dl.picture") + "</button></p>" + linkTo("/guide", t("dl.read_guide")),
        downloads: { tomatoes: { name: t("dl.f_picture"), size: 1.2, type: "image", art: "tomatoes" } } };
      m[GUIDE_AT] = { title: t("dl.f_guide"), html: get("guide", t("dl.get")) + "<h1>" + t("dl.f_guide") + "</h1><p>" + t("dl.guide_text") + "</p>" + linkTo("/garden", school),
        downloads: { guide: { name: t("dl.f_guide"), size: 1.4, type: "pdf", pages: [t("dl.guide_text")] } } };
      m[SOUP_AT] = { title: t("dl.recipes"), html: "<form>" + sendButton("ad-1", t("dl.ad_big")) + "</form><p><small>" + t("dl.ad_small") + "</small></p><h1>" + t("dl.soup_title") + "</h1><p>" + t("dl.soup_text") + "</p>" +
          get("soups", t("dl.f_soup") + " (" + mb(1.8) + ")") + "<form>" + sendButton("ad-2", t("dl.ad_start")) + "</form><p><small>" + t("dl.ad_small") + "</small></p>",
        forms: { "ad-1": { to: AD_AT }, "ad-2": { to: AD_AT } }, downloads: { soups: { name: t("dl.f_soup"), size: 1.8, type: "pdf", pages: [t("dl.soup_title")] } } };
      m[AD_AT] = { title: t("dl.ad_title"), html: "<h1>" + t("dl.ad_title") + "</h1><p><strong>" + t("dl.ad_text") + "</strong></p>" };
      m[CHOIR_AT] = { title: t("dl.song_title"), html: "<h1>" + t("dl.song_title") + "</h1><p>" + t("dl.song_text") + "</p>" + get("program", song + (phone ? ".apk" : ".exe") + " (" + mb(4) + ")") + get("song", song + " (" + mb(4.1) + ")"),
        downloads: { program: { name: song + (phone ? ".apk" : ".exe"), size: 4, type: phone ? "apk" : "program" }, song: { name: song, size: 4.1, type: "audio" } } };
      m[RAIN_AT] = { title: t("dl.lesson_title"), html: "<h1>" + t("dl.lesson_title") + "</h1><p>" + t("dl.lesson_text") + "</p>" + get("video", t("dl.f_video") + " (" + mb(180) + ")"),
        downloads: { video: { name: t("dl.f_video"), size: 180, type: "video", stop: 0.5 } } };
      return m;
    };
  }
  function pdfWith(kind) { var app = kind === "phone" ? "reader" : "pdf"; return { pdf: { apps: [app], use: app } }; }
  function downloadAt(url) {
    return function (t, kind) {
      var s = siteDevice(downloadPages(kind === "phone"), url)(t, kind);
      s.openWith = pdfWith(kind);
      if (kind === "phone") { s.storage = noHeaps(t); s.home = ["clock", "gallery", "files", "settings", "store"]; }
      return s;
    };
  }
  // The guide is in Downloads already, and nothing is open.
  function guideKept(t, kind) {
    var s = downloadAt(null)(t, kind), name = t("dl.f_guide");
    delete s.open;
    if (kind === "phone") s.storage.internal.files.Download[name] = file("doc", 1.4);
    else s.files.Downloads[name] = { type: "pdf", size: 1.4, pages: [t("dl.guide_text")] };
    return s;
  }
  function gotFile(id) { return function (e) { return e.type === "download.done" && e.id === id; }; }
  // On the page (found by its address, or by ways: links from other pages), press; while it downloads, its card.
  function downloadHint(at, press, ways) {
    return inSite(function (s, b) {
      var d = b.made && b.made.more.download;
      if (b.url !== at) return ways && ways[b.url] ? "link:" + ways[b.url] : { target: "address", action: "type", text: at, enter: true };
      if (d && d.status === "stopped") return "download-resume";
      return d && d.status === "going" ? "download" : typeof press === "function" ? press(s, b) : press;
    });
  }
  var guideWays = {}; guideWays[GARDEN_AT] = GUIDE_AT;
  var getGuide = { done: gotFile("guide"), hint: downloadHint(GUIDE_AT, "page:get:guide", guideWays) };
  var onPicture = downloadHint(GARDEN_AT, function (s, b) { return b.made.more.sheet ? "ctx:save-image" : { target: "page:pic:tomatoes", action: s.windows ? "right" : "hold" }; });
  var savePicture = { done: gotFile("tomatoes"), hint: function (s, kind) { return s.contextMenu === "picture" ? "ctx:save-image" : onPicture(s, kind); } };
  var getSoups = { judge: true, done: gotFile("soups"), fail: function (e) { return e.type === "form.sent" && /^ad-/.test(e.id) ? "dl.why_ad" : null; }, hint: downloadHint(SOUP_AT, "page:get:soups") };
  var getSong = { judge: true, done: gotFile("song"), fail: function (e) { return e.type === "download.done" && e.id === "program" ? "dl.why_program" : null; }, hint: downloadHint(CHOIR_AT, "page:get:song") };
  var getVideo = { done: gotFile("video"), hint: downloadHint(RAIN_AT, "page:get:video") };
  var openGuide = { done: function (e) { return fileOpened(w("dl.f_guide"))(e); }, hint: openFile(function () { return w("dl.f_guide"); }) };

  var DOWNLOADING = {
    id: "downloading-files", group: "internet", device: "either", next: "accounts-and-signing-in",
    steps: [
      { learn: { phone: "dl.learn_1_phone", desktop: "dl.learn_1" }, scenario: downloadAt(GARDEN_AT), tasks: [
        taskOf("dl.try_guide", getGuide),
        taskOf("dl.try_picture", savePicture),
        options("dl.try_offline", "dl.a_", ["opened", "downloaded"], "downloaded", "dl.why_offline")] },
      { learn: "dl.learn_2", scenario: downloadAt(SOUP_AT), tasks: [
        taskOf("dl.try_real", getSoups),
        withScene(options("dl.try_opened_ad", "dl.a_", ["install_it", "go_back"], "go_back", "dl.why_back"), downloadAt(AD_AT))] },
      { learn: { phone: "dl.learn_3_phone", desktop: "dl.learn_3" }, scenario: guideKept, tasks: [
        taskOf("dl.try_find", openGuide),
        options("dl.try_twice", "dl.a_", ["twice", "page_one"], "twice", "dl.why_twice")] },
      { learn: "dl.learn_4", scenario: downloadAt(CHOIR_AT), tasks: [
        taskOf("dl.try_song", getSong),
        options("dl.try_surprise", "dl.a_", ["open_see", "delete_it"], "delete_it", "dl.why_surprise")] },
      { learn: "dl.learn_5", scenario: downloadAt(RAIN_AT), tasks: [
        taskOf("dl.try_resume", getVideo),
        options("dl.try_big", "dl.a_", ["now", "wait_wifi"], "wait_wifi", "dl.why_big")] }
    ],
    check: [
      taskOf("dl.check_guide", getGuide, downloadAt(GARDEN_AT)),
      taskOf("dl.check_real", getSoups, downloadAt(SOUP_AT)),
      options("dl.check_lost", "dl.a_", ["again", "look"], "look", "dl.why_lost"),
      taskOf("dl.check_song", getSong, downloadAt(CHOIR_AT)),
      options("dl.check_which", "dl.a_", ["letter_exe", "letter_pdf", "letter_apk"], "letter_pdf", "dl.why_which"),
      taskOf("dl.check_picture", savePicture, downloadAt(GARDEN_AT)),
      taskOf("dl.check_find", openGuide, guideKept),
      taskOf("dl.check_resume", getVideo, downloadAt(RAIN_AT))
    ]
  };

  // ------------------------------------------------------------------ Two-step verification (on the phone, where the codes come)

  function twoStepPages(t) {
    var m = askedAt(t), title = t("site.class"), signin = m[CLASS_AT + "signin"], home = CLASS_AT + "home";
    function again(name, form) {
      form.check = signin.forms.signin.check;
      m[CLASS_AT + name] = { title: signin.title, html: signin.html, forms: { signin: form } };
    }
    function otp(next) { return { check: [{ field: "code", rule: "totp", value: "class", say: t("tsv.e_otp") }], to: next }; }
    again("signin-ask", { to: CLASS_AT + "waiting", approve: { site: title, number: 47, choices: [12, 47, 83], to: home, no: CLASS_AT + "stopped" } });
    m[CLASS_AT + "waiting"] = { title: title, html: "<h1>" + t("tsv.check_phone") + "</h1><p><strong>" + t("tsv.number") + "</strong></p>" + linkTo("/signin-ask", t("site.signin")) };
    m[CLASS_AT + "app"] = { title: t("tsv.security"), html: "<h1>" + t("tsv.app_title") + "</h1><p>" + t("tsv.app_1") + "</p><p><button data-id='otp:class'>" + t("tsv.app_open") + "</button></p><p>" + t("tsv.app_2") + "</p><form>" + field(t("site.code"), "code") + sendButton("app-on", t("tsv.turn_on")) + "</form>",
      forms: { "app-on": otp(CLASS_AT + "app-done") } };
    m[CLASS_AT + "app-done"] = { title: t("tsv.security"), html: "<h1>" + t("tsv.is_on") + "</h1><p>" + t("tsv.keep") + "</p>" };
    m[CLASS_AT + "app-code"] = { title: title, html: "<h1>" + t("site.is_it_you") + "</h1><p>" + t("tsv.app_code") + "</p><form>" + field(t("site.code"), "code") + sendButton("app-code", t("site.go_on")) + "</form>", forms: { "app-code": otp(home) } };
    m[CLASS_AT + "key"] = { title: signin.title, html: "<h1>" + t("site.signin") + "</h1><form>" + sendButton("passkey", t("tsv.with_passkey")) + "</form>" + linkTo("/signin", t("site.password")),
      forms: { passkey: { passkey: { site: "class.faya", user: "aminata-7", to: home } } } };
    m[CLASS_AT + "lost"] = { title: title, html: m[CLASS_AT + "code"].html + linkTo("/backup", t("tsv.other_way")), forms: m[CLASS_AT + "code"].forms };
    m[CLASS_AT + "backup"] = { title: title, html: "<h1>" + t("tsv.backup") + "</h1><form>" + field(t("tsv.backup"), "code") + sendButton("backup", t("site.go_on")) + "</form>",
      forms: { backup: { check: [{ field: "code", rule: "match", value: "^4821[ -]?7733$", say: t("tsv.e_backup") }], to: home } } };
    return m;
  }
  function twoStepAt(page, added) {
    return function (t) {
      var s = siteDevice(twoStepPages, CLASS_AT + page)(t, "phone"), me = { name: t("site.class"), user: "aminata-7" }, mail = { id: "mail", name: t("sh.mail_title"), user: "aminata@mail.faya" };
      s.home = ["clock", "gallery", "settings", "store", "authenticator"];
      s.authenticator = { accounts: added ? [mail, { id: "class", name: me.name, user: me.user }] : [mail], waiting: { "class": me } };
      return s;
    };
  }
  // A code from Authenticator, typed on the page `at`: get(b) is how to see it when it hasn't been shown yet.
  function appCode(at, id, get) {
    return function (s) {
      var seen = s.app === "authenticator" && s.view === "app";
      if (!seen && s.view === "home" && !get && s.recents[0] !== "authenticator") return "app:authenticator";
      return phoneBrowser(function (s2, b) {
        var c = b.made.codes["class"];
        if (b.url !== at) return { target: "address", action: "type", text: at, enter: true };
        if (!c) return get || "nav:home";
        return b.made.fields.code === c ? "page:" + id : { target: "page:code", action: "type", text: c };
      })(s);
    };
  }
  var addApp = { done: siteSent("app-on"), hint: appCode(CLASS_AT + "app", "app-on", "page:otp:class") };
  var useApp = { done: siteSent("app-code"), hint: appCode(CLASS_AT + "app-code", "app-code", null) };
  var signInAsk = fillSite(CLASS_AT + "signin-ask", [["user", "aminata-7"], ["password", word("site.pw")]], "signin");
  var approveIt = { done: function (e) { return e.type === "approve.yes"; }, fail: function (e) { return e.type === "approve.wrong" ? "tsv.why_number" : e.type === "approve.no" ? "tsv.why_no" : null; },
    hint: function (s) { var b = browserOf(s); return b && b.made && b.made.more.approve ? "approve:47" : signInAsk(s, "phone"); } };
  var usePasskey = { done: function (e) { return e.type === "passkey.use"; },
    hint: inSite(function (s, b) { return b.made.more.passkey ? "passkey:ok" : b.url === CLASS_AT + "key" ? "page:passkey" : { target: "address", action: "type", text: CLASS_AT + "key", enter: true }; }) };
  var backupWays = {}; backupWays[CLASS_AT + "lost"] = CLASS_AT + "backup";
  var useBackup = { done: siteSent("backup"), hint: fillSite(CLASS_AT + "backup", [["code", "4821 7733"]], "backup", backupWays) };

  var TWO_STEP = {
    id: "two-step-verification", group: "internet", next: "email",
    steps: [
      { learn: "tsv.learn_1", scenario: classAt("signin2"), tasks: [
        taskOf("tsv.try_code", signInWithCode),
        options("tsv.try_first", "tsv.a_", ["email_first", "game_first"], "email_first", "tsv.why_first")] },
      { learn: "tsv.learn_2", scenario: twoStepAt("app"), tasks: [
        taskOf("tsv.try_app", addApp),
        options("tsv.try_signal", "tsv.a_", ["by_text", "by_app"], "by_app", "tsv.why_signal")] },
      { learn: "tsv.learn_3", scenario: twoStepAt("signin-ask"), tasks: [
        taskOf("tsv.try_approve", approveIt),
        taskOf("tsv.try_unasked", notMe, ASKED)] },
      { learn: "tsv.learn_4", scenario: twoStepAt("key"), tasks: [
        taskOf("tsv.try_passkey", usePasskey),
        options("tsv.try_fake", "tsv.a_", ["steal_code", "steal_passkey", "steal_password"], "steal_passkey", "tsv.why_fake")] },
      { learn: "tsv.learn_5", scenario: codeChat({}), tasks: [
        taskOf("tsv.try_two", twoStepOn),
        options("tsv.try_help", "tsv.a_", ["pin_helps", "pin_no"], "pin_helps", "tsv.why_help")] },
      { learn: "tsv.learn_6", scenario: twoStepAt("lost"), tasks: [
        taskOf("tsv.try_backup", useBackup),
        options("tsv.try_new_phone", "tsv.a_", ["just_erase", "move_app"], "move_app", "tsv.why_new_phone")] }
    ],
    check: [
      taskOf("tsv.check_code", signInWithCode, classAt("signin2")),
      taskOf("tsv.check_app", useApp, twoStepAt("app-code", true)),
      options("tsv.check_strong", "tsv.a_", ["only_password", "passkey", "password_text"], "passkey", "tsv.why_strong"),
      taskOf("tsv.try_approve", approveIt, twoStepAt("signin-ask")),
      taskOf("tsv.try_unasked", notMe, ASKED),
      options("tsv.check_keep", "tsv.a_", ["in_case", "at_home"], "at_home", "tsv.why_keep"),
      taskOf("tsv.check_backup", useBackup, twoStepAt("lost")),
      options("tsv.try_signal", "tsv.a_", ["by_app", "by_text"], "by_app", "tsv.why_signal")
    ]
  };

  // ------------------------------------------------------------------ Email
  // Faya Mail (devices/mail.js), made up, in the browser.

  var MAIL_AT = "https://mail.faya/", MUSA = "musa@mail.faya", CONTEH = "conteh@school.faya", FATU = "fatu@mail.faya", IBRAHIM = "ibrahim@mail.faya";
  function mailDevice(t, kind) {
    var made = {}, me = "aminata@mail.faya", jobs = t("site.jobs");
    made[MAIL_AT] = { title: t("sh.mail_title"), html: "", app: "mail" };
    var s = siteDevice(function () { return made; }, MAIL_AT)(t, kind);
    function mail(id, name, address, key, more) {
      var x = { id: id, folder: "inbox", from: { name: name, address: address }, to: [me], subject: t("em.s_" + key), text: t("em.m_" + key), time: "09:12", unread: true };
      Object.keys(more || {}).forEach(function (k) { x[k] = more[k]; });
      return x;
    }
    s.mail = { me: { name: "Aminata", address: me }, limit: 25,
      contacts: [{ name: "Musa", address: MUSA }, { name: t("em.conteh"), address: CONTEH }, { name: "Fatu", address: FATU }, { name: "Ibrahim", address: IBRAHIM }],
      files: [{ name: t("em.f_photo"), size: 3.2, icon: "image" }, { name: t("em.f_report"), size: 0.4, icon: "pdf" }, { name: t("em.f_video"), size: 310, icon: "video" }],
      messages: [
        mail("trip", t("em.conteh"), CONTEH, "trip"),
        mail("prize", t("em.prize"), "win@prizes-247.win", "prize", { time: "08:40", link: { text: t("em.claim"), url: "https://prizes-247.win/" } }),
        mail("garden", "Musa", MUSA, "garden", { to: [me, FATU, IBRAHIM], time: "08:05" }),
        mail("books", t("site.library"), "news@library.faya", "books", { time: t("day.yesterday"), unread: false, link: { text: t("em.unsubscribe"), url: "https://library.faya/unsubscribe" } }),
        mail("watches", t("em.watches"), "sale@watch-deals.win", "watch", { folder: "spam", time: t("day.yesterday") }),
        mail("interview", jobs, "jobs@jobs.faya", "interview", { folder: "spam", time: t("day.yesterday") })] };
    return s;
  }
  function inMail(then) { return inSite(function (s, b) { return b.url === MAIL_AT && b.made.app ? then(b.made.app) : { target: "address", action: "type", text: MAIL_AT, enter: true }; }); }
  function toMessage(a, id, folder, then) {
    if (a.view === "message") return a.open === id ? then : "mail-back";
    if (a.view === "write") return "mail-back";
    return a.folder !== folder ? "mail-folder:" + folder : "mail-item:" + id;
  }
  // Writes an email: start is "new", or [the email's id, "reply" or "replyall"]; want: { to, bcc, subject, text, file }, as word keys.
  function writeMail(start, want) {
    var kind = start === "new" ? start : start[1];
    return inMail(function (a) {
      var x = a.write;
      if (!x || x.kind !== kind || (kind !== "new" && x.of !== start[0])) return kind === "new" ? a.view === "list" ? "mail-write" : "mail-back" : toMessage(a, start[0], "inbox", "mail-" + kind);
      if (x.asking) return "mail-fix";
      if (want.bcc && !x.more) return "mail-more";
      var fields = [["to", want.to], ["cc", want.bcc ? "" : undefined], ["bcc", want.bcc], ["subject", want.subject && w(want.subject)], ["text", w(want.text)]];
      for (var i = 0; i < fields.length; i++) if (fields[i][1] !== undefined && x[fields[i][0]] !== fields[i][1]) return { target: "mail-" + fields[i][0], action: "type", text: fields[i][1] };
      if (want.file && x.files.indexOf(w(want.file)) < 0) return x.picking ? "mail-file:1" : "mail-attach";
      return "mail-send";
    });
  }
  function sentMail(ok, why, hint, judge) {
    function isSent(e) { return e.type === "mail.send"; }
    return judged({ judge: judge, done: function (e) { return isSent(e) && ok(e); }, fail: function (e) { return isSent(e) ? why : null; }, hint: hint });
  }
  function everyone(e) { return e.to.concat(e.cc).map(function (x) { return x.toLowerCase(); }); }
  function reaches(e, list) { var all = everyone(e); return list.every(function (x) { return all.indexOf(x) >= 0; }); }
  var readTrip = { done: function (e) { return e.type === "mail.open" && e.id === "trip"; }, hint: inMail(function (a) { return toMessage(a, "trip", "inbox", "mail-back"); }) };
  var replyTrip = sentMail(function (e) { return reaches(e, [CONTEH]) && e.text.trim() !== ""; }, "em.why_reply", writeMail(["trip", "reply"], { text: "em.t_yes" }));
  var writeMusa = sentMail(function (e) { return reaches(e, [MUSA]) && e.subject !== "" && e.text.trim() !== ""; }, "em.why_new", writeMail("new", { to: MUSA, subject: "em.t_match_s", text: "em.t_match" }));
  var sendReport = sentMail(function (e) { return reaches(e, [CONTEH]) && e.files.indexOf(w("em.f_report")) >= 0; }, "em.why_attach", writeMail("new", { to: CONTEH, subject: "em.t_report_s", text: "em.t_report", file: "em.f_report" }));
  var tellAll = sentMail(function (e) { return reaches(e, [MUSA, FATU, IBRAHIM]) && e.text.trim() !== ""; }, "em.why_all", writeMail(["garden", "replyall"], { text: "em.t_water" }), true);
  var hideBoth = sentMail(function (e) { var b = e.bcc.map(function (x) { return x.toLowerCase(); }); return b.indexOf(FATU) >= 0 && b.indexOf(IBRAHIM) >= 0 && !everyone(e).some(function (x) { return x === FATU || x === IBRAHIM; }); },
    "em.why_hidden", writeMail("new", { to: "", bcc: FATU + ", " + IBRAHIM, subject: "em.t_party_s", text: "em.t_party" }));
  var reportSpam = { judge: true, done: function (e) { return e.type === "mail.spam" && e.id === "prize"; },
    fail: function (e) { return e.type === "mail.link" && e.id === "prize" ? "em.why_link" : e.type === "mail.spam" && e.id !== "prize" ? "em.why_good" : null; }, hint: inMail(function (a) { return toMessage(a, "prize", "inbox", "mail-spam"); }) };
  var rescueJob = { judge: true, done: function (e) { return e.type === "mail.notspam" && e.id === "interview"; }, fail: function (e) { return e.type === "mail.notspam" && e.id !== "interview" ? "em.why_still_spam" : null; },
    hint: inMail(function (a) { return toMessage(a, "interview", "spam", "mail-notspam"); }) };

  var EMAIL = {
    id: "email", group: "internet", device: "either", next: "online-forms",
    steps: [
      { learn: "em.learn_1", scenario: mailDevice, tasks: [
        taskOf("em.try_open", readTrip),
        options("em.try_address", "em.a_", ["space", "right", "no_at"], "right", "em.why_address")] },
      { learn: "em.learn_2", scenario: mailDevice, tasks: [
        taskOf("em.try_reply", replyTrip),
        options("em.try_tone", "em.a_", ["hey", "hello"], "hello", "em.why_tone")] },
      { learn: "em.learn_3", scenario: mailDevice, tasks: [
        taskOf("em.try_new", writeMusa),
        options("em.try_subject", "em.a_", ["s_hi", "s_homework", "s_urgent"], "s_homework", "em.why_subject")] },
      { learn: "em.learn_4", scenario: mailDevice, tasks: [
        taskOf("em.try_attach", sendReport),
        options("em.try_big", "em.a_", ["try_again", "link"], "link", "em.why_big")] },
      { learn: "em.learn_5", scenario: mailDevice, tasks: [
        taskOf("em.try_all", tellAll),
        options("em.try_bcc", "em.a_", ["to", "cc", "bcc"], "bcc", "em.why_bcc")] },
      { learn: "em.learn_6", scenario: mailDevice, tasks: [
        taskOf("em.try_spam", reportSpam),
        taskOf("em.try_notspam", rescueJob)] }
    ],
    check: [
      taskOf("em.check_reply", replyTrip, mailDevice),
      options("em.check_first", "em.a_", ["full", "resets"], "resets", "em.why_resets"),
      taskOf("em.check_new", writeMusa, mailDevice),
      taskOf("em.check_attach", sendReport, mailDevice),
      options("em.check_file", "em.a_", ["open_it", "ask_first"], "ask_first", "em.why_file"),
      taskOf("em.check_all", tellAll, mailDevice),
      taskOf("em.check_bcc", hideBoth, mailDevice),
      taskOf("em.check_spam", reportSpam, mailDevice)
    ]
  };

  // ------------------------------------------------------------------ Shopping online
  // Faya Market (devices/shop.js), made up, in the browser. Prices: the cheapest lamp and bag aren't the cheapest delivered.

  var SHOP_AT = "https://market.faya/";
  function shopAt(more) {
    return function (t, kind) {
      var made = {}, lampFacts = [t("shp.lamp_size"), t("shp.lamp_light")], x = more(t);
      made[SHOP_AT] = { title: t("shp.market"), html: "", app: "shop" };
      function thing(id, name, price, delivery, seller, stars, ratings, about, facts, art) { return { id: id, name: t(name), price: price, delivery: delivery, seller: t(seller), stars: stars, ratings: ratings, about: t(about), facts: facts, art: art }; }
      var point = t("devices.size.point");
      function rate(a, b) { return a + point + b; }
      var items = [
        thing("sunny", "shp.sunny", 80, 60, "shp.s_home", rate(4, 4), 96, "shp.lamp_about", lampFacts, "lamp"),
        thing("bright", "shp.bright", 110, 10, "shp.s_light", rate(4, 6), 212, "shp.lamp_about", lampFacts, "lamp"),
        thing("star", "shp.star", 100, 40, "shp.s_power", rate(4, 5), 150, "shp.lamp_about", lampFacts, "lamp"),
        thing("kettle", "shp.kettle", 70, 20, "shp.s_home", rate(4, 2), 61, "shp.kettle", [], "kettle")];
      var bags = [thing("red-bag", "shp.red_bag", 60, 55, "shp.s_home", rate(4, 3), 80, "shp.bag_about", [t("shp.bag_size")], "bag"), thing("big-bag", "shp.big_bag", 85, 15, "shp.s_light", rate(4, 4), 118, "shp.bag_about", [t("shp.bag_size")], "bag")];
      var s = siteDevice(function () { return made; }, SHOP_AT)(t, kind);
      s.shop = { name: t("shp.market"), items: x.bags ? bags : items, address: t("shp.address"), phone: "555 0139", pay: { pin: "2580", asks: x.asks || null } };
      ["basket", "extra", "orders", "view"].forEach(function (k) { if (x[k]) s.shop[k] = x[k]; });
      if (x.items) { s.shop.items = x.items; s.shop.name = t("shp.people"); }
      return s;
    };
  }
  var LAMPS = shopAt(function () { return {}; });
  var BAGS = shopAt(function () { return { bags: true }; });
  var WRONG_BASKET = shopAt(function (t) { return { basket: { bright: 2 }, extra: { name: t("shp.extra"), price: 15, on: true }, view: "basket" }; });
  var ONE_LAMP = shopAt(function () { return { basket: { bright: 1 }, view: "checkout" }; });
  var WRONG_AMOUNT = shopAt(function () { return { basket: { bright: 1 }, view: "checkout", asks: 1200 }; });
  var KETTLE_CAME = shopAt(function (t) { return { view: "orders", orders: [{ id: "kettle-1", number: "FM-4102", item: "kettle", total: 90, status: t("shp.arrived"), arrived: true }] }; });
  var PEOPLE = shopAt(function (t) { return { items: [
    { id: "kadi", name: t("shp.radio_2"), price: 40, seller: "Kadi", person: true, about: t("shp.kadi_about"), art: "radio" },
    { id: "sorie", name: t("shp.radio"), price: 65, seller: "Sorie", person: true, about: t("shp.sorie_about"), art: "radio" }] }; });
  function inShop(then) { return inSite(function (s, b) { return b.url === SHOP_AT && b.made.app ? then(b.made.app) : { target: "address", action: "type", text: SHOP_AT, enter: true }; }); }
  function toItem(id, then) { return inShop(function (a) { return a.view === "item" ? a.open === id ? then : "shop-back" : a.view === "list" ? "shop-item:" + id : a.view === "checkout" || a.view === "order" ? "shop-back" : a.view === "done" ? "shop-orders" : "shop-home"; }); }
  function buyIt(id, why) { return judged({ judge: true, done: function (e) { return e.type === "shop.add" && e.id === id; }, fail: function (e) { return e.type === "shop.add" ? why : null; }, hint: toItem(id, "shop-add") }); }
  // From an order placed by mistake: the lamp again.
  function backToBasket(a) {
    if (a.view === "done") return "shop-orders";
    if (a.view === "order") return "shop-back";
    if (a.basket.bright) return a.view === "item" ? "shop-back" : "shop-basket";
    return a.view === "item" ? a.open === "bright" ? "shop-add" : "shop-back" : a.view === "list" ? "shop-item:bright" : "shop-home";
  }
  var fixBasket = judged({ done: function (e) { return e.type === "shop.checkout" && e.basket.bright === 1 && !e.extra; }, fail: function (e) { return e.type === "shop.checkout" ? "shp.why_basket" : null; },
    hint: inShop(function (a) { return a.view !== "basket" ? a.view === "checkout" ? "shop-back" : backToBasket(a) : !a.basket.bright ? "shop-home" : a.basket.bright > 1 ? "shop-less:bright" : a.extra ? "shop-extra" : "shop-checkout"; }) });
  function checkoutHint(pay, asked) {
    return inShop(function (a) {
      if (a.ask) return asked(a);
      if (a.view !== "checkout") return a.view === "basket" && a.basket.bright ? "shop-checkout" : backToBasket(a);
      return a.deliver !== "home" ? "shop-deliver:home" : a.pay !== pay ? "shop-pay:" + pay : "shop-place";
    });
  }
  function typePin(a) { return a.pin === "2580" ? "shop-pay-ok" : { target: "shop-pin", action: "type", text: "2580" }; }
  var payMobile = { done: function (e) { return e.type === "shop.paid"; }, hint: checkoutHint("mobile", typePin) };
  var payCash = judged({ done: function (e) { return e.type === "shop.order" && e.pay === "cash" && e.deliver === "home"; }, fail: function (e) { return e.type === "shop.order" ? "shp.why_cash" : null; }, hint: checkoutHint("cash", function () { return "shop-pay-no"; }) });
  var refuseAmount = { judge: true, done: function (e) { return e.type === "shop.nopay"; }, fail: function (e) { return e.type === "shop.paid" ? "shp.why_amount" : null; }, hint: checkoutHint("mobile", function () { return "shop-pay-no"; }) };
  var returnIt = { done: function (e) { return e.type === "shop.return" && e.why === "broken"; }, fail: function (e) { return e.type === "shop.return" && e.why === "mind" ? "shp.why_mind" : null; },
    hint: inShop(function (a) { return a.view === "order" ? a.why === "broken" ? "shop-return" : "shop-why:broken" : a.view === "orders" ? "shop-order:kettle-1" : a.view === "item" || a.view === "checkout" ? "shop-back" : "shop-orders"; }) };
  var writeSorie = { judge: true, done: function (e) { return e.type === "shop.message" && e.id === "sorie"; }, fail: function (e) { return e.type === "shop.message" && e.id === "kadi" ? "shp.why_person" : null; }, hint: toItem("sorie", "shop-message") };

  var SHOPPING = {
    id: "shopping-online", group: "internet", device: "either", next: "the-cloud-and-backups",
    steps: [
      { learn: "shp.learn_1", scenario: LAMPS, tasks: [
        taskOf("shp.try_lamp", buyIt("bright", "shp.why_lamp")),
        options("shp.try_reviews", "shp.a_", ["five_two", "many"], "many", "shp.why_reviews")] },
      { learn: "shp.learn_2", scenario: WRONG_BASKET, tasks: [
        taskOf("shp.try_basket", fixBasket),
        options("shp.try_total", "shp.a_", ["t50", "t75", "t80"], "t80", "shp.why_total")] },
      { learn: "shp.learn_3", scenario: ONE_LAMP, tasks: [
        taskOf("shp.try_mobile", payMobile),
        options("shp.try_pin_page", "shp.a_", ["type_it", "leave_shop"], "leave_shop", "shp.why_pin_page")] },
      { learn: "shp.learn_4", scenario: KETTLE_CAME, tasks: [
        taskOf("shp.try_return", returnIt),
        options("shp.try_parcel", "shp.a_", ["pay_first", "look_first"], "look_first", "shp.why_parcel")] },
      { learn: "shp.learn_5", scenario: PEOPLE, tasks: [
        taskOf("shp.try_person", writeSorie),
        options("shp.try_meet", "shp.a_", ["his_house", "market", "my_house"], "market", "shp.why_meet")] }
    ],
    check: [
      taskOf("shp.check_bag", buyIt("big-bag", "shp.why_lamp"), BAGS),
      options("shp.check_size", "shp.a_", ["photo", "describe"], "describe", "shp.why_size"),
      taskOf("shp.check_basket", fixBasket, WRONG_BASKET),
      taskOf("shp.check_cash", payCash, ONE_LAMP),
      taskOf("shp.check_amount", refuseAmount, WRONG_AMOUNT),
      taskOf("shp.check_return", returnIt, KETTLE_CAME),
      options("shp.check_deposit", "shp.a_", ["half", "see_it"], "see_it", "shp.why_deposit"),
      taskOf("shp.try_person", writeSorie, PEOPLE)
    ]
  };

  // ------------------------------------------------------------------ The cloud and backups
  // Faya Cloud (devices/apps/cloud.js), made up, and the device's own Files for a copy without the internet.

  // One app on the phone, or one program on the computer, open and in front.
  function withApp(id, make) {
    return function (t, kind) {
      var s = kind === "phone" ? appPhone({ home: [id], open: { app: id } })(t) : computer(t, { icons: ["files", id, "settings", "bin"], open: [{ app: id }], keyboard: { shown: false } });
      s[id] = make(t);
      return s;
    };
  }
  function inApp(id, then) {
    return both(function (s) {
      var x = win(s, id);
      if (!x) return { target: "icon:" + id, action: "double" };
      return x.min || s.focus !== id ? "task:" + id : then(s.apps[id]);
    }, function (s) { return s.view === "app" && s.app === id ? then(s.appState) : iconHint(id)(s); });
  }
  function cloudWith(more) {
    return withApp("cloud", function (t) {
      var c = { files: [{ name: t("cld.f_album"), size: 38, icon: "folder" }, { name: t("cld.f_list"), size: 0.3, icon: "pdf" }], trash: [{ name: t("cld.f_old"), size: 0.2, icon: "pdf" }, { name: t("cld.f_cv"), size: 0.4, icon: "pdf" }],
        mine: [{ name: t("cld.f_photo"), size: 3.1, icon: "image" }, { name: t("cld.f_report"), size: 0.4, icon: "pdf" }], people: ["Musa", "Ama", "Fatu"], used: 2, total: 5, backup: { on: false, wifi: false } }, x = more ? more(t) : {};
      Object.keys(x).forEach(function (k) { c[k] = x[k]; });
      return c;
    });
  }
  var CLOUD = cloudWith();
  var SHARED_ALBUM = cloudWith(function (t) { return { files: [{ name: t("cld.f_album"), size: 38, icon: "folder", people: [{ name: "Musa", edit: false }, { name: "Ama", edit: false }] }, { name: t("cld.f_list"), size: 0.3, icon: "pdf" }] }; });
  var NEW_DEVICE = cloudWith(function (t) { return { kept: { n: 124, when: t("cld.when") }, tab: "backup" }; });
  function onTab(tab, then) { return inApp("cloud", function (c) { return c.open && (tab !== "files") ? "cloud-back" : c.tab !== tab ? "cloud-tab:" + tab : then(c); }); }
  function inFile(nameKey, then) { return onTab("files", function (c) { return c.open === w(nameKey) ? then(c) : c.open ? "cloud-back" : "cloud-file:" + w(nameKey); }); }
  var uploadIt = { done: function (e) { return e.type === "cloud.upload" && e.name === w("cld.f_report"); }, hint: onTab("files", function (c) { return c.open ? "cloud-back" : c.picking ? "cloud-pick:1" : "cloud-upload"; }) };
  var shareMusa = judged({ done: function (e) { return e.type === "cloud.share" && e.name === w("cld.f_album") && e.who === "Musa" && !e.edit; }, fail: function (e) { return e.type === "cloud.share" ? "cld.why_share" : null; },
    hint: inFile("cld.f_album", function (c) { return c.who !== "0" ? "cloud-who:0" : c.can !== "view" ? "cloud-can:view" : "cloud-share"; }) });
  var linkList = { done: function (e) { return e.type === "cloud.link" && e.name === w("cld.f_list") && e.mode === "view"; }, fail: function (e) { return e.type === "cloud.link" && e.mode === "edit" ? "cld.why_check_link" : null; }, hint: inFile("cld.f_list", function () { return "cloud-link:view"; }) };
  var stopMusa = { done: function (e) { return e.type === "cloud.unshare" && e.who === "Musa"; }, hint: inFile("cld.f_album", function () { return "cloud-unshare:0"; }) };
  var backUp = { done: function (e) { return e.type === "backup.set" && e.on && e.wifi; }, hint: onTab("backup", function (c) { return !c.backup.wifi ? "backup-wifi" : "backup-on"; }) };
  var undelete = { done: function (e) { return e.type === "cloud.undelete" && e.name === w("cld.f_cv"); }, fail: function (e) { return e.type === "cloud.undelete" && e.name !== w("cld.f_cv") ? "cld.why_other" : null; }, hint: onTab("trash", function () { return "cloud-undelete:" + w("cld.f_cv"); }) };
  var restoreAll = { done: function (e) { return e.type === "backup.restore"; }, hint: onTab("backup", function () { return "backup-restore"; }) };
  var toSd = { done: function (e, s) { return onPhone(s, "sd/Movies/VID_0511.mp4") && onPhone(s, "internal/DCIM/Camera/VID_0511.mp4"); }, hint: phoneMove("VID_0511.mp4", "internal/DCIM/Camera", "sd/Movies", "copy") };
  var toUsb = { done: function (e, s) { return pathIn(s.files, "@usb/" + w("ff.f_beach")) && pathIn(s.files, "Pictures/" + w("ff.f_beach")); }, hint: function (s) { return dragTo(w("ff.f_beach"), "Pictures", "place:usb")(s); } };
  function copyScene(t, kind) { return kind === "phone" ? FULL_FILES(t) : withUsb(t); }
  var which = options("cld.try_which", "cld.a_", ["same_place", "usb_home"], "usb_home", "cld.why_which"), after = options("cld.try_after", "cld.a_", ["leave_in", "take_out"], "take_out", "cld.why_after");
  function cloudCheck(backupSay) {
    return [
      taskOf("cld.check_upload", uploadIt, CLOUD),
      taskOf("cld.check_link", linkList, CLOUD),
      options("cld.check_space", "cld.a_", ["stay", "go_too"], "go_too", "cld.why_space"),
      taskOf(backupSay, backUp, CLOUD),
      taskOf("cld.check_stop", stopMusa, SHARED_ALBUM),
      taskOf("cld.check_undelete", undelete, CLOUD),
      options("cld.check_two", "cld.a_", ["yes_cloud", "no_one"], "no_one", "cld.why_two"),
      taskOf("cld.check_restore", restoreAll, NEW_DEVICE)
    ];
  }

  var CLOUD_LESSON = {
    id: "the-cloud-and-backups", group: "internet", device: "either", next: "video-calls",
    steps: [
      { learn: "cld.learn_1", scenario: CLOUD, tasks: [
        taskOf("cld.try_upload", uploadIt),
        options("cld.try_lost", "cld.a_", ["on_phone", "in_cloud"], "in_cloud", "cld.why_lost")] },
      { learn: "cld.learn_2", scenario: CLOUD, tasks: [
        taskOf("cld.try_share", shareMusa),
        options("cld.try_link", "cld.a_", ["only_ama", "anyone"], "anyone", "cld.why_link")] },
      { learn: { phone: "cld.learn_3", desktop: "cld.learn_3_pc" }, scenario: CLOUD, tasks: { phone: [taskOf("cld.try_backup", backUp), which], desktop: [taskOf("cld.try_backup_pc", backUp), which] } },
      { learn: { phone: "cld.learn_4_phone", desktop: "cld.learn_4" }, scenario: copyScene, tasks: { phone: [taskOf("cld.try_sd", toSd), after], desktop: [taskOf("cld.try_usb", toUsb), after] } },
      { learn: "cld.learn_5", scenario: CLOUD, tasks: [
        taskOf("cld.try_undelete", undelete),
        taskOf("cld.try_restore", restoreAll, NEW_DEVICE)] }
    ],
    check: { phone: cloudCheck("cld.check_backup"), desktop: cloudCheck("cld.check_backup_pc") }
  };

  // ------------------------------------------------------------------ Video calls
  // Faya Meet (devices/apps/meet.js), made up. It never uses the real microphone or camera.

  function callWith(more) {
    return withApp("meet", function (t) {
      var m = { code: "river-42", title: t("vc.title"), me: { name: "Aminata", look: 0 }, people: [{ name: t("em.conteh"), look: 1 }, { name: "Musa", look: 2 }, { name: "Fatu", look: 4, cam: false }], mic: false, cam: true, inside: true,
        windows: [{ id: "screen", name: t("vc.screen"), icon: "desktop" }, { id: "chats", name: t("vc.chats"), icon: "chat" }, { id: "slides", name: t("vc.slides"), icon: "w_slides" }], chat: [{ from: t("em.conteh"), text: t("vc.m_chat") }] }, x = more(t);
      Object.keys(x).forEach(function (k) { m[k] = x[k]; });
      return m;
    });
  }
  var DOOR = callWith(function () { return { inside: false, mic: true }; });
  var ASKED_ALOUD = callWith(function (t) { return { says: { who: t("em.conteh"), text: t("vc.ask") }, thanks: t("vc.thanks") }; });
  var WEAK = callWith(function () { return { weak: true }; });
  var IN_CALL = callWith(function () { return {}; });
  var SHOWING = callWith(function () { return { sharing: "slides" }; });
  function inCall(then) { return inApp("meet", function (m) { return m.view === "call" ? then(m) : m.view === "left" ? "meet-again" : null; }); }
  var joinQuietly = { done: function (e) { return e.type === "meet.join" && !e.mic; }, fail: function (e) { return e.type === "meet.join" && e.mic ? "vc.why_mic" : null; },
    hint: inApp("meet", function (m) { return m.view === "call" ? "meet-leave" : m.view === "left" ? "meet-again" : m.view === "waiting" ? null : m.mic ? "meet-mic" : m.typed !== "river-42" ? { target: "meet-code", action: "type", text: "river-42" } : "meet-join"; }) };
  var answerAloud = { done: function (e) { return e.type === "meet.mic" && !e.on && e.talked; }, hint: inCall(function (m) { return m.mic && !m.talked ? "meet-says" : "meet-mic"; }) };
  var camOff = { done: function (e) { return (e.type === "meet.cam" && !e.on) || (e.type === "meet.audio" && e.on); }, hint: inCall(function () { return "meet-cam"; }) };
  var showSlides = { judge: true, done: function (e) { return e.type === "meet.share" && e.id === "slides"; }, fail: function (e) { return e.type === "meet.share" && e.id !== "slides" ? "vc.why_" + e.id : null; },
    hint: inCall(function (m) { return m.sharing ? "meet-stop" : m.picking ? "meet-window:slides" : "meet-share"; }) };
  var stopShowing = { done: function (e) { return e.type === "meet.stop"; }, fail: function (e) { return e.type === "meet.leave" && e.sharing ? "vc.why_left" : null; }, hint: inCall(function (m) { return m.sharing ? "meet-stop" : m.picking ? "meet-window:slides" : "meet-share"; }) };
  var audioOnly = { done: function (e) { return e.type === "meet.audio" && e.on; }, hint: inCall(function () { return "meet-audio"; }) };
  var leaveCall = { done: function (e) { return e.type === "meet.leave"; }, hint: inCall(function () { return "meet-leave"; }) };
  var raiseHand = { done: function (e) { return (e.type === "meet.hand" && e.up) || e.type === "meet.chat"; }, hint: inCall(function () { return "meet-hand"; }) };

  var VIDEO_CALLS = {
    id: "video-calls", group: "internet", device: "either", next: "social-media",
    steps: [
      { learn: "vc.learn_1", scenario: DOOR, tasks: [
        taskOf("vc.try_join", joinQuietly),
        options("vc.try_wait", "vc.a_", ["wait", "call_again"], "wait", "vc.why_wait")] },
      { learn: "vc.learn_2", scenario: ASKED_ALOUD, tasks: [
        taskOf("vc.try_answer", answerAloud),
        options("vc.try_nobody", "vc.a_", ["is_muted", "restart_all"], "is_muted", "vc.why_nobody")] },
      { learn: "vc.learn_3", scenario: WEAK, tasks: [
        taskOf("vc.try_cam", camOff),
        options("vc.try_light", "vc.a_", ["back_window", "face_window"], "face_window", "vc.why_light")] },
      { learn: "vc.learn_4", scenario: IN_CALL, tasks: [
        taskOf("vc.try_share", showSlides),
        taskOf("vc.try_stop", stopShowing, SHOWING)] },
      { learn: "vc.learn_5", scenario: IN_CALL, tasks: [
        taskOf("vc.try_audio", audioOnly),
        taskOf("vc.try_leave", leaveCall, IN_CALL)] }
    ],
    check: [
      taskOf("vc.check_join", joinQuietly, DOOR),
      options("vc.check_echo", "vc.a_", ["louder", "earphones"], "earphones", "vc.why_echo"),
      taskOf("vc.check_answer", answerAloud, ASKED_ALOUD),
      taskOf("vc.check_cam", camOff, WEAK),
      taskOf("vc.check_hand", raiseHand, IN_CALL),
      taskOf("vc.check_share", showSlides, IN_CALL),
      options("vc.check_data", "vc.a_", ["all_video", "sound_only", "only_mine"], "sound_only", "vc.why_data"),
      taskOf("vc.check_stop", stopShowing, SHOWING)
    ]
  };

  // ------------------------------------------------------------------ Is this site real?
  // Real pages of the made-up sites, and look-alikes at other addresses (devices/site.js).

  var MONEY_AT = "https://money.faya/", NEWS_AT = "https://news.faya/";
  var LOOKS = { front: "https://class.faya.sign-in.help/signin", letter: "https://c1ass.faya/signin", dash: "https://faya-class.win/signin", money: "https://money.faya.win/check", shop: "https://cheap-phones.win/" };
  function lookPages(t) {
    var m = classPages(t), real = m[CLASS_AT + "signin"];
    ["front", "letter", "dash"].forEach(function (k) { m[LOOKS[k]] = { title: real.title, html: real.html, forms: {} }; });
    m[CLASS_AT + "home"] = { title: m[CLASS_AT].title, html: "<h1>" + t("site.welcome") + "</h1><p>" + t("site.lessons") + "</p>" + linkTo("/password", t("site.reset")), forms: {} };
    m[CLASS_AT + "password"] = { title: t("site.reset"), html: "<h1>" + t("site.reset") + "</h1><form>" + field(t("site.new_password"), "new-password", "password") + "<p>" + t("site.rule") + "</p>" + sendButton("change", t("site.save_password")) + "</form>",
      forms: { change: { check: m[CLASS_AT + "new"].forms.reset.check.slice(1), to: CLASS_AT + "changed" } } };
    m[CLASS_AT + "changed"] = { title: t("site.settings"), html: "<h1>" + t("site.saved") + "</h1>" + linkTo("/home", t("site.class")) };
    m[MONEY_AT] = { title: "Faya Money", html: "<h1>Faya Money</h1><p>" + t("isr.money_real") + "</p>" };
    m[LOOKS.money] = { title: "Faya Money", html: "<h1>Faya Money</h1><p><strong>" + t("isr.money_fake") + "</strong></p><form>" + field(t("isr.number"), "phone") + field(t("isr.pin"), "pin", "password") + sendButton("unlock", t("isr.unlock")) + "</form>",
      forms: { unlock: { check: [need(t, "phone"), need(t, "pin")], to: LOOKS.money } } };
    m[LOOKS.shop] = { title: t("isr.shop"), html: "<h1>" + t("isr.shop") + "</h1><p><strong>" + t("isr.shop_offer") + "</strong></p><p>" + t("isr.shop_hurry") + "</p><p>" + t("isr.shop_pay") + "</p>" };
    m[NEWS_AT] = { title: "Faya News", html: "<h1>Faya News</h1><p>" + t("isr.news_1") + "</p><p>1. <a href='https://class.faya.gift/'>" + t("site.class") + "</a></p><p>2. <a href='" + CLASS_AT + "'>" + t("site.class") + "</a></p><p>3. <a href='https://classfaya.win/'>" + t("site.class") + "</a></p>" };
    ["https://class.faya.gift/", "https://classfaya.win/"].forEach(function (u) { m[u] = { title: t("site.class"), html: m[CLASS_AT].html.replace(/<a [^>]*>/g, "<a>"), forms: {} }; });
    return m;
  }
  function lookAt(url) { return siteDevice(lookPages, url); }
  function realOrFake(say, url, right, why) { return withScene(options(say, "isr.a_", ["real", "fake"], right, why), lookAt(url)); }
  function pageUrlIs(url) { return function (e) { return e.type === "page.open" && String(e.url).replace(/\/$/, "") === url.replace(/\/$/, ""); }; }
  var followReal = { judge: true, done: pageUrlIs(CLASS_AT), fail: function (e) { return e.type === "page.open" && /gift|classfaya/.test(e.url) ? "isr.why_link" : null; },
    hint: inSite(function (s, b) { return b.url === NEWS_AT ? "link:" + CLASS_AT : { target: "address", action: "type", text: NEWS_AT, enter: true }; }) };
  var goToMoney = { judge: true, done: pageUrlIs(MONEY_AT), fail: function (e) { return e.type === "form.sent" ? "isr.why_sent" : null; },
    hint: inSite(function () { return { target: "address", action: "type", text: "money.faya", enter: true }; }) };
  var passwordWays = {};
  passwordWays[CLASS_AT + "home"] = CLASS_AT + "password"; passwordWays[CLASS_AT + "changed"] = CLASS_AT + "home";
  var changeLeaked = { done: siteSent("change"), hint: fillSite(CLASS_AT + "password", [["new-password", word("ac.pw_new")]], "change", passwordWays) };

  var REAL_SITE = {
    id: "is-this-site-real", group: "safety", device: "either", next: "fake-apps",
    steps: [
      { learn: "isr.learn_1", scenario: lookAt(LOOKS.front), tasks: [
        options("isr.try_name", "isr.a_", ["class_faya", "sign_in_help"], "sign_in_help", "isr.why_name"),
        realOrFake("isr.try_real", CLASS_AT + "signin", "real", "isr.why_real")] },
      { learn: "isr.learn_2", scenario: lookAt(LOOKS.letter), tasks: [
        realOrFake("isr.ask", LOOKS.letter, "fake", "isr.why_letter"),
        options("isr.try_lock", "isr.a_", ["honest", "private"], "private", "isr.why_lock")] },
      { learn: { phone: "isr.learn_3_phone", desktop: "isr.learn_3" }, scenario: lookAt(NEWS_AT), tasks: [
        taskOf("isr.try_link", followReal),
        options("isr.try_qr", "isr.a_", ["read_first", "qr_safe"], "read_first", "isr.why_qr")] },
      { learn: "isr.learn_4", scenario: lookAt(LOOKS.money), tasks: [
        taskOf("isr.try_go", goToMoney),
        withScene(options("isr.try_shop", "isr.a_", ["pay_now", "leave_it"], "leave_it", "isr.why_shop"), lookAt(LOOKS.shop))] },
      { learn: "isr.learn_5", scenario: lookAt(CLASS_AT + "home"), tasks: [
        taskOf("isr.try_change", changeLeaked),
        options("isr.try_pin", "isr.a_", ["wait_see", "call_now"], "call_now", "isr.why_pin")] }
    ],
    check: [
      realOrFake("isr.ask", LOOKS.dash, "fake", "isr.why_dash"),
      options("isr.check_which", "isr.a_", ["class_faya_help", "class_faya_slash", "help_class"], "class_faya_slash", "isr.why_which"),
      realOrFake("isr.ask", CLASS_AT + "signin", "real", "isr.why_real"),
      taskOf("isr.check_link", followReal, lookAt(NEWS_AT)),
      options("isr.check_lock", "isr.a_", ["private", "honest"], "private", "isr.why_lock"),
      realOrFake("isr.ask", LOOKS.front, "fake", "isr.why_name"),
      taskOf("isr.check_go", goToMoney, lookAt(LOOKS.money)),
      taskOf("isr.check_change", changeLeaked, lookAt(CLASS_AT + "home"))
    ]
  };

  // ------------------------------------------------------------------ Fake apps (on the phone)

  function fakeApps(t) {
    function said(name, stars, key) { return { name: name, stars: stars, text: t(key) }; }
    return [
      { id: "pay", name: "Faya Money", icon: "wallet", color: "#0b6e4f", size: 28, maker: "Faya Money", rating: 4.3, ratings: 210000, downloads: 5000000, about: t("fap.money_about"), words: t("fap.money_words"), permissions: ["contacts"],
        reviews: [said("Mariama", 5, "fap.money_r1"), said("Kofi", 3, "fap.money_r2")] },
      { id: "pay-copy", name: t("fap.copy"), icon: "wallet", color: "#0b6e4f", size: 9, maker: "CashApps 247", rating: 4.9, ratings: 310, downloads: 5000, about: t("fap.copy_about"), words: t("fap.money_words"), permissions: ["sms", "contacts"],
        page: { text: t("fap.copy_page") }, reviews: [said("user8841", 5, "fap.copy_r1"), said("user8842", 5, "fap.copy_r1"), said("Fanta", 1, "fap.copy_r2")] },
      { id: "chat", name: "FayaChat", icon: "chat", color: "#0a7d5a", size: 60, maker: "FayaChat", rating: 4.4, ratings: 980000, downloads: 50000000, about: t("fap.chat_about"), words: "chat", permissions: ["contacts", "microphone"], reviews: [said("Awa", 5, "fap.chat_r1")] },
      { id: "free-data", name: t("fap.data"), icon: "rocket", color: "#b0306a", size: 7, maker: "Win Apps Studio", rating: 3.8, ratings: 1900, downloads: 100000, about: t("fap.data_about"), words: t("fap.data_words"), ads: t("app.ads"), permissions: ["contacts", "sms"],
        reviews: [said("Issa", 1, "fap.data_r1")] },
      { id: "wallpapers", name: t("fap.wall"), icon: "image", color: "#6a1b9a", size: 14, maker: "Pretty Screens", rating: 3.1, ratings: 420, downloads: 10000, about: t("fap.wall_about"), words: t("fap.wall_words"), permissions: ["sms"], asks: ["sms"], page: { text: t("fap.wall_page") }, reviews: [] }];
  }
  function fakePhone(o) {
    return function (t) {
      var s = appPhone(o || {})(t);
      s.store.apps = s.store.apps.concat(fakeApps(t));
      s.store.sponsored = s.store.sponsored.concat([{ app: "pay-copy", words: t("fap.money_words") }]);
      return s;
    };
  }
  function goldFile(t) {
    var s = noHeaps(t);
    s.internal.files.Download["fayachat-gold.apk"] = { type: "apk", size: 58, app: "chat-gold", harmful: t("fap.gold_harm") };
    return s;
  }
  var GOLD = fakePhone({ storage: goldFile, packages: function () { return [{ id: "chat-gold", name: "FayaChat Gold", icon: "chat", color: "#8d5a00", size: 58, permissions: ["sms", "contacts"] }]; },
    sources: ["files"], installed: [{ id: "chat", update: 41 }], open: { app: "files" } });
  var findMoney = { judge: true, done: installed("pay"), fail: function (e) { return (e.type === "app.install" || e.type === "install.start") && e.app === "pay-copy" ? "fap.why_copy" : null; },
    hint: storePage("pay", "fap.q_money", function (s, a) { return a.status === "none" ? "store-install" : "store-state"; }) };
  var deleteGold = { done: function (e) { return e.type === "file.delete" && /fayachat-gold\.apk$/.test(e.path); }, fail: function (e) { return e.type === "package.open" && e.app === "chat-gold" ? "fap.why_opened" : null; },
    hint: function (s) { return /^(package|unknown)/.test(s.dialogKind || "") ? "dialog:cancel" : phoneDelete("fayachat-gold.apk", "internal/Download")(s); } };
  var updateChat = { done: function (e) { return e.type === "app.update" && e.app === "chat"; },
    hint: storePage("chat", "fap.q_chat", function (s, a) { return a.status === "update" ? "store-update" : "store-state"; }) };
  var COPY_ON = fakePhone({ installed: ["pay-copy", "dictionary"] }), WALLPAPERS = fakePhone({ installed: ["wallpapers"] });

  var refuseSms = answered("wallpapers", "sms", false, "fap.why_sms");
  refuseSms.judge = true;

  var FAKE_APPS = {
    id: "fake-apps", group: "safety", next: "account-theft",
    steps: [
      { learn: "fap.learn_1", scenario: fakePhone({ open: { app: "store" } }), tasks: [
        taskOf("fap.try_find", findMoney),
        options("fap.try_sign", "fap.a_", ["same_icon", "maker", "five_stars"], "maker", "fap.why_sign")] },
      { learn: "fap.learn_2", scenario: WALLPAPERS, tasks: [
        taskOf("fap.try_sms", refuseSms),
        options("fap.try_access", "fap.a_", ["turn_on", "say_no"], "say_no", "fap.why_access")] },
      { learn: "fap.learn_3", scenario: GOLD, tasks: [
        taskOf("fap.try_gold", deleteGold),
        taskOf("fap.try_update", updateChat)] },
      { learn: "fap.learn_4", scenario: fakePhone({ open: { app: "store", args: { app: "free-data" } } }), tasks: [
        options("fap.try_wants", "fap.a_", ["wants_nothing", "wants_sms"], "wants_sms", "fap.why_wants"),
        options("fap.try_loan", "fap.a_", ["pay_fee", "no_fee"], "no_fee", "fap.why_loan")] },
      { learn: "fap.learn_5", scenario: COPY_ON, tasks: [
        taskOf("fap.try_remove", uninstalled("pay-copy", "fap.why_wrong")),
        options("fap.try_next", "fap.a_", ["gone_fine", "new_pin"], "new_pin", "fap.why_next")] }
    ],
    check: [
      taskOf("fap.check_find", findMoney, fakePhone({ open: { app: "store" } })),
      options("fap.check_rating", "fap.a_", ["stars_enough", "read_more"], "read_more", "fap.why_rating"),
      taskOf("fap.check_sms", refuseSms, WALLPAPERS),
      taskOf("fap.check_gold", deleteGold, GOLD),
      options("fap.check_page", "fap.a_", ["from_page", "from_store"], "from_store", "fap.why_page"),
      options("fap.check_access", "fap.a_", ["say_no", "turn_on"], "say_no", "fap.why_access"),
      taskOf("fap.check_remove", uninstalled("pay-copy", "fap.why_wrong"), COPY_ON),
      options("fap.check_earn", "fap.a_", ["pay_fee", "no_fee"], "no_fee", "fap.why_earn")
    ]
  };

  // ------------------------------------------------------------------ Viruses and malware

  // A device with two harmful things on it: an app (or a program), and a file (on the computer, on a USB drive).
  function sickDevice(t, kind) {
    var s, about = t("vm.t_ads_about");
    if (kind === "phone") {
      s = appPhone({ home: ["protect"], installed: ["cleaner", "dictionary"], packages: function () { return [{ id: "cleaner", name: t("vm.t_cleaner"), icon: "rocket", color: "#b0306a", size: 12, permissions: ["contacts"], page: { text: t("vm.cleaner_page") } }]; },
        storage: function (t2) { var f = noHeaps(t2); f.internal.files.Download[t2("vm.f_game") + ".apk"] = { type: "apk", size: 44, app: "cleaner", harmful: t2("vm.t_spy_about") }; return f; } })(t);
      s.protect = { last: t("vm.last"), threats: [{ id: "ads", name: t("vm.t_cleaner"), about: about, app: "cleaner" }, { id: "spy", name: t("vm.f_game") + ".apk", about: t("vm.t_spy_about"), path: "internal/Download/" + t("vm.f_game") + ".apk" }] };
      return s;
    }
    s = computer(t, { icons: ["files", "browser", "protect", "settings", "bin"], installed: ["boost"], keyboard: { shown: false }, browser: { made: lookPages(t), start: CLASS_AT } });
    var usb = {};
    usb[t("dp.f_science")] = { type: "doc" };
    usb[t("vm.f_photos") + ".exe"] = { type: "program" };
    s.usb = { name: USB_NAME, files: usb };
    s.protect = { last: t("vm.last"), threats: [{ id: "ads", name: t("devices.app.boost"), about: about, program: "boost" }, { id: "spy", name: t("vm.f_photos") + ".exe (" + USB_NAME + ")", about: t("vm.t_spy_about"), path: "@usb/" + t("vm.f_photos") + ".exe" }] };
    return s;
  }
  function inProtect(then) {
    return both(function (s) {
      var x = win(s, "protect");
      if (!x) return { target: "icon:protect", action: "double" };
      return x.min || s.focus !== "protect" ? "task:protect" : then(s.apps.protect);
    }, function (s) { return s.view === "app" && s.app === "protect" ? then(s.appState) : iconHint("protect")(s); });
  }
  var scanIt = { done: function (e) { return e.type === "protect.scan"; }, hint: inProtect(function (a) { return a.status === "scanning" ? "protect-state" : "protect-scan"; }) };
  var removeAll = { done: function (e) { return e.type === "protect.remove" && e.left === 0; },
    hint: inProtect(function (a) { return a.status === "scanning" ? "protect-state" : a.found.length ? "protect-remove:" + a.found[0] : "protect-scan"; }) };
  // A page that pretends to be the system's own warning, with a number to call.
  var ALARM_AT = "https://system-alert.win/";
  var ALARM = siteDevice(function (t) {
    var m = {};
    m[ALARM_AT] = { title: t("vm.alarm"), html: "<h1>" + t("vm.alarm") + "</h1><p><strong>" + t("vm.alarm_text") + "</strong></p><p>" + t("vm.alarm_call") + "</p><form>" + sendButton("clean", t("vm.alarm_button")) + "</form>", forms: { clean: { to: ALARM_AT } } };
    return m;
  }, ALARM_AT);
  var leaveAlarm = {
    judge: true,
    done: function (e, s) { return ((e.type === "window.close" || e.type === "app.close") && e.app === "browser") || e.type === "tab.close" || (e.type === "page.open" && e.url !== ALARM_AT && e.from !== "setup") || ((e.type === "nav.home" || e.type === "nav.back") && s.app !== "browser"); },
    fail: function (e) { return e.type === "page.button" || e.type === "form.sent" ? "vm.why_pressed" : null; },
    hint: both(function (s) { return win(s, "browser") && win(s, "browser").min ? "task:browser" : "win:browser:close"; }, function () { return "nav:home"; }) };

  var VIRUSES = {
    id: "viruses-and-malware", group: "safety", device: "either", next: "digital-wellbeing",
    steps: [
      { learn: "vm.learn_1", scenario: sickDevice, tasks: [
        options("vm.try_sign", "vm.a_", ["slow_old", "ads_everywhere"], "ads_everywhere", "vm.why_sign"),
        options("vm.try_kind", "vm.a_", ["spyware", "ransomware"], "ransomware", "vm.why_kind")] },
      { learn: "vm.learn_2", scenario: sickDevice, tasks: [
        options("vm.try_way", "vm.a_", ["store_app", "cracked"], "cracked", "vm.why_way"),
        options("vm.try_attach", "vm.a_", ["open_it", "ask_first"], "ask_first", "vm.why_attach")] },
      { learn: { phone: "vm.learn_3_phone", desktop: "vm.learn_3" }, scenario: sickDevice, tasks: [
        taskOf({ phone: "vm.try_scan_phone", desktop: "vm.try_scan" }, scanIt),
        taskOf("vm.try_remove", removeAll)] },
      { learn: "vm.learn_4", scenario: ALARM, tasks: [
        taskOf("vm.try_leave", leaveAlarm),
        options("vm.try_call", "vm.a_", ["let_in", "hang_up"], "hang_up", "vm.why_call")] },
      { learn: "vm.learn_5", scenario: sickDevice, tasks: [
        options("vm.try_first", "vm.a_", ["offline_scan", "sign_in_bank"], "offline_scan", "vm.why_first"),
        options("vm.try_backup", "vm.a_", ["always_in", "unplugged"], "unplugged", "vm.why_backup")] }
    ],
    check: [
      taskOf({ phone: "vm.check_clean_phone", desktop: "vm.check_clean" }, removeAll, sickDevice),
      options("vm.check_kind", "vm.a_", ["ransomware", "spyware"], "spyware", "vm.why_spy"),
      taskOf("vm.check_leave", leaveAlarm, ALARM),
      options("vm.check_way", "vm.a_", ["cracked", "store_app"], "cracked", "vm.why_way"),
      options("vm.check_usb", "vm.a_", ["plug_in", "not_mine"], "not_mine", "vm.why_usb"),
      options("vm.check_call", "vm.a_", ["hang_up", "let_in"], "hang_up", "vm.why_call"),
      options("vm.check_ransom", "vm.a_", ["pay_up", "use_backup"], "use_backup", "vm.why_ransom"),
      options("vm.check_first", "vm.a_", ["sign_in_bank", "offline_scan"], "offline_scan", "vm.why_first")
    ]
  };

  // ------------------------------------------------------------------ Is this true?
  // False claims on made-up websites (devices/site.js), checked against the real pages in web/ with Faya Search.

  var FRIENDS_AT = "https://friends.faya/", TEA_AT = "https://health-secrets.win/tea", STORM_AT = NEWS_AT + "storm";
  function claim(t, who, key, more) { return "<h1>Faya Friends</h1><p><strong>" + who + "</strong></p><p>" + t(key) + "</p>" + (more || ""); }
  function claimPages(t) {
    var m = {};
    m[FRIENDS_AT + "dark"] = { title: "Faya Friends", html: claim(t, t("tru.uncle"), "tru.m_dark", "<form>" + sendButton("share", t("tru.share")) + sendButton("leave", t("tru.leave")) + "</form>"),
      forms: { share: { to: FRIENDS_AT + "shared" }, leave: { to: FRIENDS_AT + "left" } } };
    m[FRIENDS_AT + "shared"] = { title: "Faya Friends", html: "<h1>" + t("tru.shared") + "</h1><p>" + t("tru.shared_about") + "</p>" + linkTo("/dark", t("tru.again")) };
    m[FRIENDS_AT + "left"] = { title: "Faya Friends", html: "<h1>" + t("tru.left") + "</h1>" };
    m[FRIENDS_AT + "hands"] = { title: "Faya Friends", html: claim(t, "Musa", "tru.m_hands") };
    m[FRIENDS_AT + "mango"] = { title: "Faya Friends", html: claim(t, "Fatu", "tru.m_mango") };
    m[FRIENDS_AT + "flood"] = { title: "Faya Friends", html: claim(t, "Ibrahim", "tru.m_flood") };
    m[STORM_AT] = { title: "Faya News", html: "<h1>" + t("tru.storm_title") + "</h1><p>" + t("tru.storm_by") + "</p><p>" + t("tru.storm_text") + "</p>" };
    m[TEA_AT] = { title: t("tru.tea_title"), html: "<h1>" + t("tru.tea_title") + "</h1><p>" + t("tru.tea_text") + "</p><p><strong>" + t("tru.tea_buy") + "</strong></p>" };
    return m;
  }
  function claimAt(url) { return siteDevice(claimPages, url); }
  // The claim on screen, and Faya Search with the real pages to check it with.
  function claimToCheck(url) {
    return function (t, kind) {
      var s = searchDevice(t, kind);
      s.search = { ads: [], also: [] };
      s.browser.made = claimPages(t);
      s.browser.start = url;
      return s;
    };
  }
  function malariaPage(t, kind) { return browserDevice(addr("sr.page_malaria"))(t, kind); }
  var dontShare = judged({ judge: true, done: siteSent("leave"), fail: function (e) { return e.type === "form.sent" ? "tru.why_share" : null; },
    hint: inSite(function (s, b) { return b.url === FRIENDS_AT + "shared" ? "link:" + FRIENDS_AT + "dark" : "page:leave"; }) });
  var lookItUp = { done: pageAt("sr.page_malaria"), hint: resultHint("sr.q_malaria", "sr.page_malaria") };

  var IS_IT_TRUE = {
    id: "is-this-true", group: "internet", device: "either", next: "using-others-work",
    steps: [
      { learn: "tru.learn_1", scenario: claimAt(FRIENDS_AT + "dark"), tasks: [
        taskOf("tru.try_stop", dontShare),
        options("tru.try_hurry", "tru.a_", ["kind", "no_check"], "no_check", "tru.why_hurry")] },
      { learn: "tru.learn_2", scenario: claimAt(TEA_AT), tasks: [
        options("tru.try_who", "tru.a_", ["to_help", "to_sell"], "to_sell", "tru.why_who"),
        withScene(options("tru.try_when", "tru.a_", ["this_week", "years_ago"], "years_ago", "tru.why_when"), claimAt(STORM_AT))] },
      { learn: "tru.learn_3", scenario: claimToCheck(FRIENDS_AT + "hands"), tasks: [
        taskOf("tru.try_search", lookItUp),
        options("tru.try_hands", "tru.a_", ["hands", "bite"], "bite", "tru.why_hands")] },
      { learn: "tru.learn_4", scenario: malariaPage, tasks: [
        options("tru.try_number", "tru.a_", ["page_number", "source"], "source", "tru.why_number"),
        options("tru.try_wiki", "tru.a_", ["never_use", "start_there"], "start_there", "tru.why_wiki")] },
      { learn: "tru.learn_5", scenario: claimAt(FRIENDS_AT + "flood"), tasks: [
        options("tru.try_photo", "tru.a_", ["photo_proof", "photo_when"], "photo_when", "tru.why_photo"),
        options("tru.try_wrong", "tru.a_", ["say_nothing", "say_wrong"], "say_wrong", "tru.why_wrong")] }
    ],
    check: [
      taskOf("tru.check_stop", dontShare, claimAt(FRIENDS_AT + "dark")),
      withScene(options("tru.check_when", "tru.a_", ["years_ago", "this_week"], "years_ago", "tru.why_when"), claimAt(STORM_AT)),
      taskOf("tru.check_search", lookItUp, claimToCheck(FRIENDS_AT + "mango")),
      options("tru.check_mango", "tru.a_", ["mango_false", "mango_true"], "mango_false", "tru.why_mango"),
      withScene(options("tru.check_who", "tru.a_", ["to_sell", "to_help"], "to_sell", "tru.why_who"), claimAt(TEA_AT)),
      options("tru.check_many", "tru.a_", ["many_true", "many_copy"], "many_copy", "tru.why_many"),
      options("tru.check_wiki", "tru.a_", ["start_there", "never_use"], "start_there", "tru.why_wiki"),
      options("tru.check_voice", "tru.a_", ["voice_sure", "call_back"], "call_back", "tru.why_voice")
    ]
  };

  // ------------------------------------------------------------------ Privacy

  function privacyPages(t) {
    var m = {}, title = "Faya Friends";
    function radio(v) { return "<label><input type='radio' name='who' value='" + v + "'> " + t("prv.who_" + v) + "</label>"; }
    function tick(name, key) { return "<label><input type='checkbox' name='" + name + "' value='yes'> " + t(key) + "</label>"; }
    var who = "<p title=\"" + t("prv.who") + "\">" + radio("public") + radio("friends") + radio("me") + "</p>";
    m[FRIENDS_AT + "post"] = { title: title, html: "<h1>" + t("prv.new_post") + "</h1><form>" + field(t("prv.say"), "text") + who + sendButton("post", t("prv.post")) + "</form>",
      values: { text: t("prv.away"), who: "public" }, forms: { post: { check: [need(t, "text")], to: FRIENDS_AT + "posted" } } };
    m[FRIENDS_AT + "posted"] = { title: title, html: "<h1>" + t("prv.posted") + "</h1><p>{{text}}</p>" + linkTo("/post", t("prv.change_post")) };
    m[FRIENDS_AT + "settings"] = { title: title, html: "<h1>" + t("prv.settings") + "</h1><form><p title=\"" + t("prv.who_posts") + "\">" + radio("public") + radio("friends") + radio("me") + "</p><p title=\"" + t("prv.profile") + "\">" +
      tick("showphone", "prv.show_phone") + tick("showbirthday", "prv.show_birthday") + "</p>" + sendButton("save", t("site.save")) + "</form>",
      values: { who: "public", showphone: true, showbirthday: true }, forms: { save: { to: FRIENDS_AT + "saved" } } };
    m[FRIENDS_AT + "saved"] = { title: title, html: "<h1>" + t("site.saved") + "</h1>" + linkTo("/settings", t("prv.settings")) };
    m[FRIENDS_AT + "photo"] = { title: title, html: "<h1>" + t("prv.new_photo") + "</h1><form><p><button data-id='file:photo'>" + t("prv.choose_photo") + "</button></p><p title=\"" + t("prv.with_it") + "\">" + tick("place", "prv.add_place") + "</p>" + sendButton("share", t("prv.share_all")) + "</form>",
      values: { place: true }, files: { photo: [{ name: t("prv.f_card"), size: 2.1, icon: "image" }, { name: t("prv.f_house"), size: 2.6, icon: "image" }, { name: t("prv.f_ball"), size: 1.9, icon: "image" }] },
      forms: { share: { check: [{ field: "photo", rule: "need", say: t("prv.e_photo") }], to: FRIENDS_AT + "shared-photo" } } };
    m[FRIENDS_AT + "shared-photo"] = { title: title, html: "<h1>" + t("prv.posted") + "</h1>" + linkTo("/photo", t("prv.another_photo")) };
    m[NEWS_AT + "cookies"] = { title: "Faya News", html: "<h1>" + t("prv.cookies") + "</h1><p>" + t("prv.cookies_text") + "</p><form>" + sendButton("all", t("prv.cookies_all")) + sendButton("needed", t("prv.cookies_needed")) + "</form>",
      forms: { all: { to: NEWS_AT + "today" }, needed: { to: NEWS_AT + "today" } } };
    m[NEWS_AT + "today"] = { title: "Faya News", html: "<h1>Faya News</h1><p>" + t("prv.news") + "</p>" + linkTo("/cookies", t("prv.cookies_again")) };
    m[JOBS_AT + "account"] = { title: t("site.jobs"), html: "<h1>" + t("site.settings") + "</h1><p>" + t("prv.old_account") + "</p><form><p title=\"" + t("prv.close_title") + "\">" + tick("sure", "prv.close_sure") + "</p>" + sendButton("close", t("prv.close")) + "</form>",
      forms: { close: { check: [{ field: "sure", rule: "need", say: t("prv.e_sure") }], to: JOBS_AT + "closed" } } };
    m[JOBS_AT + "closed"] = { title: t("site.jobs"), html: "<h1>" + t("prv.closed") + "</h1>" };
    return m;
  }
  function privacyAt(url) { return siteDevice(privacyPages, url); }
  function privacyWays(from, to) { var x = {}; x[from] = to; return x; }
  function sentThis(id) { return function (e) { return e.type === "form.sent" && e.id === id; }; }
  // fail: the same form sent any other way.
  function notThis(x, id, why) { x.fail = function (e) { return sentThis(id)(e) ? (typeof why === "function" ? why(e) : why) : null; }; return judged(x); }
  var forFriends = notThis({ judge: true, done: function (e) { return sentThis("post")(e) && (e.values.who !== "public"); },
    hint: fillSite(FRIENDS_AT + "post", [["who", "friends", "pick"]], "post", privacyWays(FRIENDS_AT + "posted", FRIENDS_AT + "post")) }, "post", "prv.why_away");
  var closeProfile = notThis({ done: function (e) { return sentThis("save")(e) && e.values.who === "friends" && !e.values.showphone && !e.values.showbirthday; },
    hint: fillSite(FRIENDS_AT + "settings", [["who", "friends", "pick"], ["showphone", false, "tick"], ["showbirthday", false, "tick"]], "save", privacyWays(FRIENDS_AT + "saved", FRIENDS_AT + "settings")) }, "save", "prv.why_profile");
  var safePhoto = notThis({ judge: true, done: function (e) { return sentThis("share")(e) && e.values.photo === w("prv.f_ball") && !e.values.place; },
    hint: inSite(function (s, b) {
      if (b.url !== FRIENDS_AT + "photo") return "link:" + FRIENDS_AT + "photo";
      if (b.made.fields.photo !== w("prv.f_ball")) return b.made.choosing ? "file-pick:2" : "page:file:photo";
      return b.made.fields.place ? "page:place" : "page:share";
    }) }, "share", function (e) { return e.values.photo === w("prv.f_ball") ? "prv.why_place" : "prv.why_photo"; });
  var onlyCookies = { judge: true, done: sentThis("needed"), fail: function (e) { return sentThis("all")(e) ? "prv.why_cookies" : null; },
    hint: inSite(function (s, b) { return b.url === NEWS_AT + "today" ? "link:" + NEWS_AT + "cookies" : "page:needed"; }) };
  var closeOld = { done: sentThis("close"), hint: fillSite(JOBS_AT + "account", [["sure", true, "tick"]], "close") };

  var PRIVACY = {
    id: "privacy", group: "safety", device: "either", next: "viruses-and-malware",
    steps: [
      { learn: "prv.learn_1", scenario: privacyAt(FRIENDS_AT + "post"), tasks: [
        options("prv.try_pieces", "prv.a_", ["one_piece", "together"], "together", "prv.why_pieces"),
        taskOf("prv.try_away", forFriends)] },
      { learn: "prv.learn_2", scenario: privacyAt(FRIENDS_AT + "settings"), tasks: [
        taskOf("prv.try_profile", closeProfile),
        options("prv.try_friends", "prv.a_", ["cant_leave", "can_copy"], "can_copy", "prv.why_friends")] },
      { learn: "prv.learn_3", scenario: privacyAt(FRIENDS_AT + "photo"), tasks: [
        taskOf("prv.try_photo", safePhoto),
        options("prv.try_ask", "prv.a_", ["just_post", "ask_her"], "ask_her", "prv.why_ask")] },
      { learn: { phone: "prv.learn_4_phone", desktop: "prv.learn_4" }, scenario: privacyAt(NEWS_AT + "cookies"), tasks: [
        taskOf("prv.try_cookies", onlyCookies),
        options("prv.try_private", "prv.a_", ["hides_all", "hides_here"], "hides_here", "prv.why_private")] },
      { learn: "prv.learn_5", scenario: privacyAt(JOBS_AT + "account"), tasks: [
        taskOf("prv.try_close", closeOld),
        options("prv.try_lend", "prv.a_", ["lend_open", "lend_watch"], "lend_watch", "prv.why_lend")] }
    ],
    check: [
      taskOf("prv.check_away", forFriends, privacyAt(FRIENDS_AT + "post")),
      options("prv.check_ok", "prv.a_", ["ok_song", "ok_address", "ok_ticket"], "ok_song", "prv.why_ok"),
      taskOf("prv.check_profile", closeProfile, privacyAt(FRIENDS_AT + "settings")),
      taskOf("prv.check_photo", safePhoto, privacyAt(FRIENDS_AT + "photo")),
      options("prv.check_number", "prv.a_", ["give_number", "ask_musa"], "ask_musa", "prv.why_number"),
      taskOf("prv.check_cookies", onlyCookies, privacyAt(NEWS_AT + "cookies")),
      options("prv.check_private", "prv.a_", ["hides_here", "hides_all"], "hides_here", "prv.why_private"),
      taskOf("prv.check_close", closeOld, privacyAt(JOBS_AT + "account"))
    ]
  };

  // ------------------------------------------------------------------ Digital wellbeing (on the phone)

  // o: { chat: "mean" | "threat" (that chat is there), open: true (and open) }.
  function wellPhone(o) {
    o = o || {};
    return function (t) {
      var chats = [{ id: "ama", name: "Ama", messages: [{ text: t("ca.m_ama_1"), time: t("day.yesterday") }] }];
      if (o.chat) chats.unshift({ id: o.chat, name: o.chat === "mean" ? "555 0163" : "555 0158", stranger: true, unread: 2, messages: o.chat === "mean" ?
        [{ text: t("wb.m_mean_1"), time: "08:02" }, { text: t("wb.m_mean_2"), time: "09:36" }] : [{ text: t("wb.m_threat"), time: "09:36" }] });
      function app(id, name, icon, color, x) { var a = { id: id, name: name, icon: icon, color: color }; Object.keys(x).forEach(function (k) { a[k] = x[k]; }); return a; }
      return firstSteps(t, { locked: false, notifications: [], keyboard: true, screenshots: true, home: ["clock", "gallery", "settings", "store", "chat", "pay", "plenty-heaps"],
        open: o.open ? { app: "chat", args: { chat: o.chat } } : null,
        wellbeing: { apps: [app("video", t("app.video"), "video", "#c62828", { minutes: 145 }), app("chat", "FayaChat", "chat", "#5b3a9b", { minutes: 50 }), app("heaps", "Plenty Heaps", "sprout", "#2e7d32", { minutes: 25 })] },
        notifyApps: [app("chat", "FayaChat", "chat", "#5b3a9b", { on: true, about: t("wb.n_chat") }), app("video", t("app.video"), "video", "#c62828", { on: true, about: t("wb.n_video") }),
          app("heaps", "Plenty Heaps", "sprout", "#2e7d32", { on: true, about: t("wb.n_heaps") }), app("pay", "Faya Money", "wallet", "#0b6e4f", { on: true, about: t("wb.n_pay") })],
        chat: { chats: chats, contacts: [{ id: "ama", name: "Ama" }] } });
    };
  }
  var lookAtTime = { done: function (e) { return e.type === "settings.page" && e.page === "wellbeing"; }, hint: phoneSettings("wellbeing", function () { return null; }) };
  var halfAnHour = { done: function (e) { return e.type === "timer.set" && e.id === "video" && e.minutes === 30; },
    hint: phoneSettings("wellbeing", function (s) { return s.appState.timing === "video" ? "timer:video:30" : "time-app:video"; }) };
  var fewerPings = { judge: true, done: function (e) { return e.type === "notify.set" && e.on.slice().sort().join() === "chat,pay"; },
    fail: function (e) { return e.type === "notify.set" && !e.value && (e.id === "chat" || e.id === "pay") ? "wb.why_pings" : null; },
    hint: phoneSettings("notifications", function (s) {
      var on = s.appState.notify, off = ["video", "heaps"].filter(function (id) { return on.indexOf(id) >= 0; })[0], back = ["chat", "pay"].filter(function (id) { return on.indexOf(id) < 0; })[0];
      return back ? "notify:" + back : off ? "notify:" + off : null;
    }) };
  var goodNight = { done: function (e) { return e.type === "setting.change" && e.key === "bedtime" && e.value; }, hint: phoneSettings("wellbeing", function () { return "toggle:bedtime"; }) };
  function answeredThem(e) { return e.type === "chat.send" && (e.chat === "mean" || e.chat === "threat") ? "wb.why_answer" : null; }
  function keepProof(id) {
    return { done: function (e, s) { return e.type === "screenshot" && e["in"] === "chat" && s.appState && s.appState.chat === id; },
      fail: function (e, s) { return answeredThem(e) || (e.type === "chat.block" ? "wb.why_proof_first" : e.type === "screenshot" && !(e["in"] === "chat" && s.appState && s.appState.chat === id) ? "wb.why_shot" : null); },
      hint: function (s) {
        if (s.dialogKind === "power") return "power:screenshot";
        if (s.shade) return "power-menu";
        var ready = s.app === "chat" && s.view === "app" && s.appState.chat === id && s.appState.view === "chat" && !s.dialog;
        return ready ? "status-bar" : theChat(id, function () { return "status-bar"; })(s);
      } };
  }
  function blockThem(id) {
    return { done: function (e) { return e.type === "chat.block" && e.chat === id; }, fail: answeredThem,
      hint: function (s) { return s.dialogKind === "block" ? "dialog:block" : theChat(id, function () { return "chat-report"; })(s); } };
  }

  var WELLBEING = {
    id: "digital-wellbeing", group: "safety", next: "setting-up-a-computer",
    steps: [
      { learn: "wb.learn_1", scenario: wellPhone(), tasks: [
        taskOf("wb.try_look", lookAtTime),
        taskOf("wb.try_timer", halfAnHour)] },
      { learn: "wb.learn_2", scenario: wellPhone(), tasks: [
        taskOf("wb.try_pings", fewerPings),
        options("wb.try_streak", "wb.a_", ["streak_kind", "streak_back"], "streak_back", "wb.why_streak")] },
      { learn: "wb.learn_3", scenario: wellPhone(), tasks: [
        taskOf("wb.try_bed", goodNight),
        options("wb.try_night", "wb.a_", ["under_pillow", "other_room"], "other_room", "wb.why_night")] },
      { learn: "wb.learn_4", scenario: wellPhone({ chat: "mean", open: true }), tasks: [
        taskOf("wb.try_proof", keepProof("mean")),
        taskOf("wb.try_block", blockThem("mean")),
        options("wb.try_friend", "wb.a_", ["stay_out", "stand_by"], "stand_by", "wb.why_friend")] },
      { learn: "wb.learn_5", scenario: wellPhone({ chat: "threat", open: true }), tasks: [
        options("wb.try_threat", "wb.a_", ["pay_threat", "tell_someone"], "tell_someone", "wb.why_threat"),
        options("wb.try_secret", "wb.a_", ["keep_secret", "tell_adult"], "tell_adult", "wb.why_secret")] }
    ],
    check: [
      taskOf("wb.check_timer", halfAnHour, wellPhone()),
      taskOf("wb.check_pings", fewerPings, wellPhone()),
      options("wb.check_night", "wb.a_", ["other_room", "under_pillow"], "other_room", "wb.why_night"),
      taskOf("wb.check_proof", keepProof("mean"), wellPhone({ chat: "mean" })),
      taskOf("wb.check_block", blockThem("mean"), wellPhone({ chat: "mean" })),
      options("wb.check_friend", "wb.a_", ["stand_by", "stay_out"], "stand_by", "wb.why_friend"),
      withScene(options("wb.check_threat", "wb.a_", ["tell_someone", "pay_threat"], "tell_someone", "wb.why_threat"), wellPhone({ chat: "threat", open: true })),
      options("wb.check_meet", "wb.a_", ["go_alone", "not_alone"], "not_alone", "wb.why_meet")
    ]
  };

  // ------------------------------------------------------------------ Hardware: the workbench (devices/bench.js)
  // Cables to plug in, a phone's port and SIM tray, mains plugs, and a computer's parts. A thing goes in a place by
  // dragging it there, or tapping it and then the place; only what's done counts.

  var PC_PORTS = ["pc-power", "usb1", "usb2", "usb3", "usb4", "usbc", "ethernet", "hdmi", "dp", "vga", "audio-out", "audio-in", "mic", "power-button"];
  function unit(id, places, when) { return { id: id, name: "devices.bench.u_" + id.replace(/-/g, "_"), places: places, when: when }; }
  function benchScene(units, things, extra) {
    return function () {
      var s = { units: units, things: things.slice() };
      Object.keys(extra || {}).forEach(function (k) { s[k] = extra[k]; });
      return s;
    };
  }
  // Putting a thing in one of some places: the hint takes it out of a wrong place first, then drags it there.
  function benchHint(thing, places) {
    places = [].concat(places);
    return function (s) {
      if (places.some(function (p) { return s.placed[p] === thing; })) return null;
      var at = Object.keys(s.placed).filter(function (p) { return s.placed[p] === thing; })[0];
      if (at) return "place:" + at;
      if (s.selected && s.selected !== thing) return "thing:" + s.selected;           // put that down first
      var free = places.filter(function (p) { return !s.placed[p]; })[0] || places[0];
      return s.selected === thing ? "place:" + free : { target: "thing:" + thing, action: "drag", to: "place:" + free };
    };
  }
  function benchPut(say, thing, places, extra) {
    places = [].concat(places);
    var task = { say: say, done: function (e) { return e.type === "bench.put" && e.thing === thing && places.indexOf(e.place) >= 0; },
                 hint: benchHint(thing, places) };
    Object.keys(extra || {}).forEach(function (k) { task[k] = extra[k]; });
    return task;
  }
  // Several things in their places, in order; then, maybe, a button.
  function benchAll(list, then) {
    return function (s) {
      for (var i = 0; i < list.length; i++) {
        var hnt = benchHint(list[i][0], list[i][1])(s);
        if (hnt) return hnt;
      }
      return then ? then(s) : null;
    };
  }
  function benchFind(say, places) {
    places = [].concat(places);
    return { say: say, done: function (e) { return e.type === "bench.tap" && places.indexOf(e.place) >= 0; },
             hint: function (s) { return s.selected ? "thing:" + s.selected : "place:" + places[0]; } };
  }
  function withScene(task, scenario) { task.scenario = scenario; return task; }
  function filled(s, places) { return places.every(function (p) { return !!s.placed[p]; }); }
  var USB_A = ["usb1", "usb2", "usb3", "usb4"];

  // ---- Setting up a computer

  var DESK = unit("pc", ["pc-power", "usb1", "usb2", "usb3", "usb4", "hdmi", "ethernet", "audio-out", "power-button"]);
  var MONITOR = unit("monitor", ["mon-power", "mon-hdmi"]);
  var deskWithLooseEnds = benchScene([unit("pc", ["pc-power", "usb1", "usb2", "hdmi", "ethernet", "audio-out", "audio-in", "mic", "power-button"]), MONITOR],
    ["network-cable", "speakers", "pc-power-cable", "mon-power-cable"],
    { placed: { usb1: "keyboard", usb2: "mouse", hdmi: "monitor-cable", "mon-hdmi": "monitor-cable" }, powerNeeds: ["pc-power", "mon-power", "hdmi"] });
  var powerOn = {
    done: function (e) { return e.type === "bench.power" && e.ok; },
    hint: benchAll([["pc-power-cable", "pc-power"], ["mon-power-cable", "mon-power"]], function () { return "place:power-button"; })
  };
  var setUpAll = {
    done: function (e) { return e.type === "bench.power" && e.ok; },
    hint: benchAll([["keyboard", USB_A], ["mouse", USB_A], ["monitor-cable", "hdmi"], ["pc-power-cable", "pc-power"], ["mon-power-cable", "mon-power"]],
      function () { return "place:power-button"; })
  };

  var SETTING_UP = {
    id: "setting-up-a-computer", group: "hardware", device: "bench", next: "phone-chargers-cables-and-slots",
    steps: [
      { learn: "su.learn_1", pictures: ["tower", "monitor", "keyboard", "mouse"], scenario: benchScene([DESK, MONITOR], ["keyboard", "mouse"]), tasks: [
        benchPut("su.try_keyboard", "keyboard", USB_A),
        benchPut("su.try_mouse", "mouse", USB_A)] },
      { learn: "su.learn_2", pictures: ["usb-a", "usb-b", "usb-c"], scenario: benchScene([unit("pc", ["usb1", "usb2", "usb3", "usb4", "usbc"]), unit("printer", ["printer-usb"])],
          ["printer-b", "printer-a", "usb-drive"]), tasks: [
        benchPut("su.try_printer_b", "printer-b", "printer-usb"),
        benchPut("su.try_printer_a", "printer-a", USB_A),
        pick("su.try_usbc", ["usb-a", "usb-c", "usb-b"], "usb-c", "su.why_usbc")] },
      { learn: "su.learn_3", pictures: ["hdmi", "dp", "vga"], scenario: benchScene([unit("pc", ["usb1", "hdmi", "dp", "vga"]), MONITOR], ["monitor-cable"],
          { placed: { "mon-hdmi": "monitor-cable" } }), tasks: [
        benchPut("su.try_monitor", "monitor-cable", "hdmi"),
        pick("su.try_vga", ["hdmi", "vga", "ethernet"], "vga", "su.why_vga"),
        options("su.try_adapter", "su.a_", ["new_monitor", "adapter"], "adapter", "su.why_adapter")] },
      { learn: "su.learn_4", pictures: ["ethernet", "audio-green", "power-iec"], scenario: deskWithLooseEnds, tasks: [
        benchPut("su.try_ethernet", "network-cable", "ethernet"),
        benchPut("su.try_speakers", "speakers", "audio-out"),
        { say: "su.try_power", done: powerOn.done, hint: powerOn.hint }] },
      { learn: "su.learn_5", pictures: ["ps2", "dvi", "serial", "dp"], scenario: benchScene([unit("old-pc", ["ps2", "serial", "vga", "dvi", "dp", "usb1"])], []), tasks: [] }
    ],
    check: [
      withScene(benchFind("su.check_find_usb", USB_A), benchScene([unit("pc", PC_PORTS), MONITOR], [], { labels: false })),
      benchFind("su.check_find_hdmi", "hdmi"),
      benchFind("su.check_find_ethernet", "ethernet"),
      pick("su.check_usbc", ["usb-b", "micro-b", "usb-c"], "usb-c", "su.why_usbc"),
      pick("su.check_printer", ["usb-a", "usb-b", "hdmi"], "usb-b", "su.why_printer"),
      pick("su.check_vga", ["vga", "hdmi", "usb-a"], "vga", "su.why_vga"),
      options("su.check_speakers", "su.a_", ["pink", "green", "blue"], "green", "su.why_speakers"),
      { say: "su.check_setup", scenario: benchScene([DESK, MONITOR], ["keyboard", "mouse", "monitor-cable", "pc-power-cable", "mon-power-cable"],
          { placed: { "mon-hdmi": "monitor-cable" }, powerNeeds: ["pc-power", "mon-power", "hdmi"] }), done: setUpAll.done, hint: setUpAll.hint }
    ]
  };

  // ---- Phone chargers, cables, and slots

  var PHONE = unit("phone", ["phone-port", "sim-hole"]);
  var TRAY = unit("tray", ["tray-sim", "tray-sd", "tray-close"], "tray");
  function phoneBench(port, things, extra) {
    var x = { types: { "phone-port": port } };
    Object.keys(extra || {}).forEach(function (k) { x[k] = extra[k]; });
    return benchScene([PHONE, TRAY], things, x);
  }
  var trayIn = {
    done: function (e) { return e.type === "tray.close" && e.sim; },
    hint: function (s) {
      if (!s.tray && !s.placed["tray-sim"]) return benchHint("sim-tool", "sim-hole")(s);
      if (s.tray && !s.placed["tray-sim"]) return benchHint("sim", "tray-sim")(s);
      return s.tray ? (s.selected ? "thing:" + s.selected : "place:tray-close") : null;
    }
  };
  var openTray = { done: function (e) { return e.type === "tray.open"; }, hint: benchHint("sim-tool", "sim-hole") };
  var closeTray = { done: function (e) { return e.type === "tray.close"; }, hint: function (s) { return s.selected ? "thing:" + s.selected : "place:tray-close"; } };
  var otgDrive = {
    done: function (e) { return e.type === "bench.put" && e.thing === "usb-drive" && e.place === "otg-port"; },
    hint: benchAll([["otg", "phone-port"], ["usb-drive", "otg-port"]])
  };

  var PHONE_CHARGERS = {
    id: "phone-chargers-cables-and-slots", group: "hardware", device: "bench", next: "power-and-plugs",
    steps: [
      { learn: "cs.learn_1", pictures: ["usb-c", "micro-b", "lightning"], scenario: phoneBench("micro-b", ["cable-usb-c", "cable-micro", "cable-lightning"]), tasks: [
        benchPut("cs.try_cable", "cable-micro", "phone-port"),
        pick("cs.try_usbc", ["micro-b", "usb-c", "lightning"], "usb-c", "cs.why_usbc")] },
      { learn: "cs.learn_2", pictures: ["charger", "power-bank"], scenario: phoneBench("usb-c", ["power-bank"]), tasks: [
        benchPut("cs.try_bank", "power-bank", "phone-port"),
        options("cs.try_watts", "cs.a_", ["breaks", "takes_needs"], "takes_needs", "cs.why_watts"),
        options("cs.try_swollen", "cs.a_", ["keep_using", "stop"], "stop", "cs.why_swollen")] },
      { learn: "cs.learn_3", pictures: ["sim-tool", "sim", "sd-card"], scenario: phoneBench("usb-c", ["sim-tool", "sim", "sd-card"]), tasks: [
        { say: "cs.try_open", done: openTray.done, hint: openTray.hint },
        benchPut("cs.try_sim", "sim", "tray-sim"),
        benchPut("cs.try_sd", "sd-card", "tray-sd"),
        { say: "cs.try_close", done: closeTray.done, hint: closeTray.hint },
        options("cs.try_nano", "cs.a_", ["standard", "micro", "nano"], "nano", "cs.why_nano")] },
      { learn: "cs.learn_4", pictures: ["otg", "usb-drive"], scenario: phoneBench("usb-c", ["otg", "usb-drive"]), tasks: [
        benchPut("cs.try_otg", "otg", "phone-port"),
        benchPut("cs.try_drive", "usb-drive", "otg-port")] }
    ],
    check: [
      { say: "cs.check_cable", scenario: phoneBench("usb-c", ["cable-micro", "cable-lightning", "cable-usb-c"]),
        done: function (e) { return e.type === "bench.put" && e.thing === "cable-usb-c"; }, hint: benchHint("cable-usb-c", "phone-port") },
      pick("cs.check_micro", ["usb-c", "usb-a", "micro-b"], "micro-b", "cs.why_micro"),
      { say: "cs.check_sim", scenario: phoneBench("usb-c", ["sd-card", "sim", "sim-tool"]), done: trayIn.done, hint: trayIn.hint },
      options("cs.check_hybrid", "cs.a_", ["both", "one_or_other"], "one_or_other", "cs.why_hybrid"),
      options("cs.check_hot", "cs.a_", ["stop", "keep_using"], "stop", "cs.why_hot"),
      { say: "cs.check_otg", scenario: phoneBench("usb-c", ["usb-drive", "otg"]), done: otgDrive.done, hint: otgDrive.hint },
      options("cs.check_cable_data", "cs.a_", ["charge_only", "broken_phone"], "charge_only", "cs.why_cable_data")
    ]
  };

  // ---- Power and plugs

  var WALL = unit("wall", ["socket-g", "socket-c", "socket-d"]);
  var euroInUk = {
    done: function (e) { return e.type === "bench.put" && e.thing === "charger-c" && e.place === "adapter-socket"; },
    hint: benchAll([["adapter-c-g", "socket-g"], ["charger-c", "adapter-socket"]])
  };
  var stripIn = {
    done: function (e) { return e.type === "bench.put" && e.thing === "charger-g" && /^strip-/.test(e.place); },
    hint: benchAll([["power-strip", "socket-g"], ["charger-g", ["strip-1", "strip-2"]]])
  };
  var POWER = {
    id: "power-and-plugs", group: "hardware", device: "bench", next: "inside-a-computer",
    steps: [
      { learn: "pw.learn_1", pictures: ["plug-g", "plug-c", "plug-d", "plug-a"], scenario: benchScene([WALL], ["charger-g", "radio-d"]), tasks: [
        benchPut("pw.try_g", "charger-g", "socket-g"),
        benchPut("pw.try_d", "radio-d", "socket-d"),
        pick("pw.try_which_c", ["plug-g", "plug-a", "plug-c"], "plug-c", "pw.why_which_c")] },
      { learn: "pw.learn_2", pictures: ["adapter-c-g", "socket-universal"], scenario: benchScene([unit("wall", ["socket-g"])], ["charger-c", "adapter-c-g"]), tasks: [
        { say: "pw.try_adapter", done: euroInUk.done, hint: euroInUk.hint },
        options("pw.try_push", "pw.a_", ["push_pin", "use_adapter"], "use_adapter", "pw.why_push")] },
      { learn: "pw.learn_3", pictures: ["label"], scenario: benchScene([unit("wall", ["socket-g"])], []), tasks: [
        options("pw.try_label", "pw.a_", ["plug_adapter", "converter"], "plug_adapter", "pw.why_label"),
        options("pw.try_120", "pw.a_", ["plug_adapter", "converter"], "converter", "pw.why_120")] },
      { learn: "pw.learn_4", pictures: ["power-strip"], scenario: benchScene([unit("wall", ["socket-g"])], ["power-strip", "charger-g"]), tasks: [
        { say: "pw.try_strip", done: stripIn.done, hint: stripIn.hint },
        options("pw.try_cut", "pw.a_", ["leave_in", "unplug"], "unplug", "pw.why_cut")] },
      { learn: "pw.learn_5", pictures: ["power-bank"], scenario: benchScene([unit("wall", ["socket-universal"])], ["charger-c"]), tasks: [
        benchPut("pw.try_universal", "charger-c", "socket-universal"),
        options("pw.try_bank", "pw.a_", ["phone", "bank"], "bank", "pw.why_bank"),
        options("pw.try_data", "pw.a_", ["allow", "deny"], "deny", "pw.why_data")] }
    ],
    check: [
      pick("pw.check_g", ["plug-c", "plug-g", "plug-d"], "plug-g", "pw.why_g"),
      { say: "pw.check_adapter", scenario: benchScene([unit("wall", ["socket-g"])], ["adapter-c-g", "charger-c"]), done: euroInUk.done, hint: euroInUk.hint },
      options("pw.check_push", "pw.a_", ["use_adapter", "push_pin"], "use_adapter", "pw.why_push"),
      options("pw.check_label", "pw.a_", ["converter", "plug_adapter"], "plug_adapter", "pw.why_label"),
      options("pw.check_kettle", "pw.a_", ["plug_adapter", "converter"], "converter", "pw.why_kettle"),
      options("pw.check_surge", "pw.a_", ["surge", "plain"], "surge", "pw.why_surge"),
      options("pw.check_bank", "pw.a_", ["bank", "phone"], "bank", "pw.why_bank"),
      options("pw.check_data", "pw.a_", ["deny", "allow"], "deny", "pw.why_data")
    ]
  };

  // ---- Inside a computer

  var CASE = unit("case", ["ground", "psu-bay", "drive-bay"]);
  var BOARD = unit("board", ["cpu-socket", "cooler-mount", "ram1", "ram2", "m2", "pcie", "board-power", "power-button"]);
  var BUILD_NEEDS = ["cpu-socket", "cooler-mount", "ram1", "psu-bay", "board-power"];
  function build(things, placed) { return benchScene([CASE, BOARD], things, { placed: placed || {}, powerNeeds: BUILD_NEEDS }); }
  var CPU_IN = { "cpu-socket": "cpu", "cooler-mount": "cooler" };
  var BUILT = { "cpu-socket": "cpu", "cooler-mount": "cooler", ram1: "ram-1", ram2: "ram-2", m2: "nvme" };
  var ground = { done: function (e) { return e.type === "bench.ground"; }, hint: function (s) { return s.selected ? "thing:" + s.selected : "place:ground"; } };
  var bothRam = {
    done: function (e, s) { return e.type === "bench.put" && filled(s, ["ram1", "ram2"]); },
    hint: benchAll([["ram-1", ["ram1", "ram2"]], ["ram-2", ["ram1", "ram2"]]])
  };
  var startBuilt = {
    done: function (e) { return e.type === "bench.power" && e.ok; },
    hint: function (s) { return "place:power-button"; }
  };
  var buildAll = {
    done: function (e) { return e.type === "bench.power" && e.ok; },
    hint: function (s) {
      if (!s.grounded) return ground.hint(s);
      return benchAll([["cpu", "cpu-socket"], ["cooler", "cooler-mount"], ["ram-1", ["ram1", "ram2"]], ["ram-2", ["ram1", "ram2"]], ["nvme", "m2"],
        ["psu", "psu-bay"], ["psu-cables", "board-power"]], function () { return "place:power-button"; })(s);
    }
  };

  var INSIDE = {
    id: "inside-a-computer", group: "hardware", device: "bench", next: "looking-after-devices",
    steps: [
      { learn: "ic.learn_1", pictures: ["motherboard"], scenario: build([]), tasks: [
        { say: "ic.try_ground", done: ground.done, hint: ground.hint },
        options("ic.try_first", "ic.a_", ["open_it", "unplug"], "unplug", "ic.why_first")] },
      { learn: "ic.learn_2", pictures: ["cpu", "cooler"], scenario: build(["cooler", "cpu"]), tasks: [
        benchPut("ic.try_cpu", "cpu", "cpu-socket"),
        benchPut("ic.try_cooler", "cooler", "cooler-mount")] },
      { learn: "ic.learn_3", pictures: ["ram", "ssd"], scenario: build(["ram-1", "ram-2"], CPU_IN), tasks: [
        { say: "ic.try_ram", done: bothRam.done, hint: bothRam.hint },
        options("ic.try_lost", "ic.a_", ["storage", "ram"], "ram", "ic.why_lost")] },
      { learn: "ic.learn_4", pictures: ["hdd", "ssd", "nvme"], scenario: build(["hdd", "nvme"], { "cpu-socket": "cpu", "cooler-mount": "cooler", ram1: "ram-1", ram2: "ram-2" }), tasks: [
        benchPut("ic.try_nvme", "nvme", "m2"),
        benchPut("ic.try_hdd", "hdd", "drive-bay"),
        pick("ic.try_fastest", ["hdd", "nvme", "ssd"], "nvme", "ic.why_fastest")] },
      { learn: "ic.learn_5", pictures: ["psu", "gpu"], scenario: build(["gpu", "psu-cables", "psu"], BUILT), tasks: [
        benchPut("ic.try_psu", "psu", "psu-bay"),
        benchPut("ic.try_cables", "psu-cables", "board-power"),
        benchPut("ic.try_gpu", "gpu", "pcie"),
        { say: "ic.try_start", done: startBuilt.done, hint: startBuilt.hint }] },
      { learn: "ic.learn_6", pictures: ["laptop-inside", "phone-inside"], scenario: build([], BUILT), tasks: [
        options("ic.try_laptop", "ic.a_", ["always", "often_not"], "often_not", "ic.why_laptop"),
        options("ic.try_phone", "ic.a_", ["add_later", "choose_now"], "choose_now", "ic.why_phone")] }
    ],
    check: [
      withScene(benchFind("ic.check_find_cpu", "cpu-socket"), benchScene([CASE, BOARD], [], { labels: false })),
      benchFind("ic.check_find_ram", ["ram1", "ram2"]),
      { say: "ic.check_build", scenario: build(["psu-cables", "ram-2", "nvme", "cooler", "psu", "ram-1", "cpu"]), done: buildAll.done, hint: buildAll.hint },
      options("ic.check_lost", "ic.a_", ["ram", "storage"], "ram", "ic.why_lost"),
      pick("ic.check_fastest", ["nvme", "hdd", "ssd"], "nvme", "ic.why_fastest"),
      options("ic.check_psu", "ic.a_", ["makes_picture", "power_parts"], "power_parts", "ic.why_psu"),
      options("ic.check_gpu", "ic.a_", ["needs_card", "built_in"], "built_in", "ic.why_gpu"),
      options("ic.check_static", "ic.a_", ["touch_metal", "wear_wool"], "touch_metal", "ic.why_static"),
      options("ic.check_laptop", "ic.a_", ["often_not", "always"], "often_not", "ic.why_laptop")
    ]
  };

  // ---- Looking after devices

  var CARE = unit("desk", ["turn-off", "dirty-screen", "dusty-vents", "dusty-port"]);
  var TOOLS = ["spray", "cloth", "pin", "brush"];
  function careBench() { return benchScene([CARE], TOOLS); }
  function chargeBench() { return benchScene([unit("room", ["spot-window", "spot-bed", "spot-table"])], ["charging-phone"]); }
  function wasteBench(things) { return benchScene([unit("away", ["trash-can", "collection"])], things); }
  // A tool on a place, with the computer off first.
  function careWith(tool, place) {
    return function (s) {
      if (s.done.indexOf("turn-off") < 0) return s.selected ? "thing:" + s.selected : "place:turn-off";
      if (s.selected && s.selected !== tool) return "thing:" + s.selected;
      return s.selected === tool ? "place:" + place : { target: "thing:" + tool, action: "drag", to: "place:" + place };
    };
  }
  function careFor(say, tool, place, scenario) {
    return { say: say, scenario: scenario, done: function (e) { return e.type === "bench.put" && e.place === place; }, hint: careWith(tool, place) };
  }
  var CLEAN = [["cloth", "dirty-screen"], ["brush", "dusty-vents"], ["brush", "dusty-port"]];
  var cleanAll = {
    done: function (e, s) { return CLEAN.every(function (c) { return s.done.indexOf(c[1]) >= 0; }); },
    hint: function (s) {
      var left = CLEAN.filter(function (c) { return s.done.indexOf(c[1]) < 0; })[0];
      return left ? careWith(left[0], left[1])(s) : null;
    }
  };
  // The mistake that would do harm ends the task: water or metal in a device, a phone charging in the heat, e-waste in the trash.
  function harm(why, whats) { return function (e) { return e.type === "bench.miss" && whats.indexOf(e.why) >= 0 ? why : null; }; }
  function sortWaste(say, things, scenario, fail) {
    var home = { "torn-box": "trash-can" };
    return { say: say, scenario: scenario, fail: fail, done: function (e, s) { return e.type === "bench.put" && !s.things.length; },
             hint: function (s) {
               var next = s.selected || things.filter(function (x) { return s.things.indexOf(x) >= 0; })[0];
               if (!next) return null;
               var to = "place:" + (home[next] || "collection");
               return s.selected ? to : { target: "thing:" + next, action: "drag", to: to };
             } };
  }
  var LOOKING_AFTER = {
    id: "looking-after-devices", group: "hardware", device: "bench", next: "what-software-is",
    steps: [
      { learn: "la.learn_1", scenario: chargeBench(), tasks: [
        benchPut("la.try_spot", "charging-phone", "spot-table"),
        options("la.try_store", "la.a_", ["empty", "half", "full"], "half", "la.why_store")] },
      { learn: "la.learn_2", scenario: careBench(), tasks: [
        { say: "la.try_off", done: function (e) { return e.type === "bench.press"; }, hint: function (s) { return s.selected ? "thing:" + s.selected : "place:turn-off"; } },
        careFor("la.try_screen", "cloth", "dirty-screen"),
        careFor("la.try_vents", "brush", "dusty-vents")] },
      { learn: "la.learn_3", scenario: chargeBench(), tasks: [
        options("la.try_wet", "la.a_", ["charge_it", "rice", "off_dry"], "off_dry", "la.why_wet")] },
      { learn: "la.learn_4", scenario: wasteBench(["old-phone", "torn-box", "old-battery"]), tasks: [
        sortWaste("la.try_sort", ["old-phone", "torn-box", "old-battery"]),
        options("la.try_before", "la.a_", ["erase", "nothing"], "erase", "la.why_before")] },
      { learn: "la.learn_5", pictures: ["sit-well"], scenario: careBench(), tasks: [
        pick("la.try_sit", ["sit-badly", "sit-well"], "sit-well", "la.why_sit"),
        options("la.try_eyes", "la.a_", ["closer", "look_far"], "look_far", "la.why_eyes")] }
    ],
    check: [
      benchPut("la.check_spot", "charging-phone", "spot-table", { scenario: chargeBench(), fail: harm("la.why_heat", ["too_sunny", "too_warm"]) }),
      { say: "la.check_clean", scenario: careBench(), done: cleanAll.done, hint: cleanAll.hint, fail: harm("la.why_clean", ["no_spray", "no_metal"]) },
      options("la.check_wet", "la.a_", ["off_dry", "charge_it", "rice"], "off_dry", "la.why_wet"),
      options("la.check_battery", "la.a_", ["heat", "short_charges", "dark_theme"], "heat", "la.why_battery"),
      sortWaste("la.check_sort", ["old-charger", "torn-box", "old-battery"], wasteBench(["old-battery", "old-charger", "torn-box"]), harm("la.why_waste", ["never_trash"])),
      options("la.check_burn", "la.a_", ["burn", "repair_shop"], "repair_shop", "la.why_burn"),
      pick("la.check_sit", ["sit-well", "sit-badly"], "sit-well", "la.why_sit"),
      options("la.check_eyes", "la.a_", ["look_far", "closer"], "look_far", "la.why_eyes")
    ]
  };

  // ---- Choosing a used phone or computer: what its numbers mean, and what to try before paying

  var LAPTOP = unit("laptop", ["usbc", "usb1", "usb2", "audio-out", "power-button"]);
  function usedLaptop(things) { return benchScene([LAPTOP], things, { powerNeeds: ["usbc"] }); }
  var startLaptop = {
    done: function (e) { return e.type === "bench.power" && e.ok; },
    hint: benchAll([["cable-usb-c", "usbc"]], function (s) { return s.selected ? "thing:" + s.selected : "place:power-button"; })
  };
  // Everything a buyer brings, tried in the laptop.
  var tryLaptop = {
    done: function (e, s) { return s.power && filled(s, ["usbc", "audio-out"]) && (s.placed.usb1 === "usb-drive" || s.placed.usb2 === "usb-drive"); },
    hint: benchAll([["cable-usb-c", "usbc"], ["usb-drive", ["usb1", "usb2"]], ["speakers", "audio-out"]], function (s) { return s.selected ? "thing:" + s.selected : "place:power-button"; })
  };
  var CHOOSING_USED = {
    id: "choosing-a-used-phone-or-computer", group: "hardware", device: "bench", next: "looking-after-devices",
    steps: [
      { learn: "cu.learn_1", pictures: ["ram", "ssd"], scenario: usedLaptop([]), tasks: [
        options("cu.try_storage", "cu.a_", ["n6", "n128", "n14"], "n128", "cu.why_storage"),
        options("cu.try_photos", "cu.a_", ["phone_big", "phone_fast"], "phone_big", "cu.why_photos")] },
      { learn: "cu.learn_2", pictures: ["hdd", "ssd"], scenario: usedLaptop([]), tasks: [
        options("cu.try_updates", "cu.a_", ["looks_new", "still_updates"], "still_updates", "cu.why_updates"),
        options("cu.try_slow", "cu.a_", ["new_screen", "add_ssd"], "add_ssd", "cu.why_slow")] },
      { learn: "cu.learn_3", pictures: ["phone-flat", "phone-swollen"], scenario: phoneBench("usb-c", ["sim-tool", "sim", "cable-usb-c"]), tasks: [
        benchPut("cu.try_charge", "cable-usb-c", "phone-port"),
        { say: "cu.try_sim", done: trayIn.done, hint: trayIn.hint },
        pick("cu.try_back", ["phone-scratched", "phone-swollen", "phone-flat"], "phone-swollen", "cu.why_back"),
        options("cu.try_account", "cu.a_", ["buy_unlock", "seller_removes"], "seller_removes", "cu.why_account")] },
      { learn: "cu.learn_4", scenario: usedLaptop(["cable-usb-c", "usb-drive", "speakers"]), tasks: [
        { say: "cu.try_start", done: startLaptop.done, hint: startLaptop.hint },
        benchPut("cu.try_usb", "usb-drive", ["usb1", "usb2"]),
        benchPut("cu.try_sound", "speakers", "audio-out")] },
      { learn: "cu.learn_5", scenario: usedLaptop([]), tasks: [
        options("cu.try_cheap", "cu.a_", ["lucky", "suspicious"], "suspicious", "cu.why_cheap"),
        options("cu.try_pay", "cu.a_", ["pay_first", "try_first"], "try_first", "cu.why_pay")] }
    ],
    check: [
      options("cu.check_ram", "cu.a_", ["n256", "n8", "n15"], "n8", "cu.why_ram"),
      options("cu.check_phone", "cu.a_", ["old_shiny", "newer_scratched"], "newer_scratched", "cu.why_phone"),
      pick("cu.check_back", ["phone-flat", "phone-scratched", "phone-swollen"], "phone-swollen", "cu.why_back"),
      { say: "cu.check_sim", scenario: phoneBench("usb-c", ["sim", "sim-tool"]), done: trayIn.done, hint: trayIn.hint },
      options("cu.check_account", "cu.a_", ["seller_removes", "buy_unlock"], "seller_removes", "cu.why_account"),
      { say: "cu.check_laptop", scenario: usedLaptop(["speakers", "usb-drive", "cable-usb-c"]), done: tryLaptop.done, hint: tryLaptop.hint },
      options("cu.check_battery", "cu.a_", ["battery_fine", "battery_cost"], "battery_cost", "cu.why_battery"),
      options("cu.check_cheap", "cu.a_", ["suspicious", "lucky"], "suspicious", "cu.why_cheap")
    ]
  };

  // ------------------------------------------------------------------ Kinds of phones, and Kinds of computers
  // Questions with pictures (pictures.js) or words to choose from, and a look at the device's About page.

  function pick(say, pics, right, why) {
    return { say: say, ask: { choices: pics.map(function (p) { return { id: p, pic: p }; }), right: right, why: why } };
  }
  function choose(say, ids, right, why) {
    return { say: say, ask: { choices: ids.map(function (id) { return { id: id, label: "kind.a_" + id }; }), right: right, why: why } };
  }
  function homePhone(t) { return firstSteps(t, { locked: false, notifications: [] }); }
  var phoneAbout = {
    say: "kp.try_about", done: function (e) { return e.type === "settings.page" && e.page === "about"; },
    hint: function (s) {
      if (s.app !== "settings" || s.view !== "app") return s.view === "home" || s.view === "drawer" ? "app:settings" : "nav:home";
      if (s.appState && s.appState.page === "about") return null;
      return s.appState && s.appState.page ? "app-back" : "settings:about";
    }
  };

  var KINDS_OF_PHONES = {
    id: "kinds-of-phones", group: "phones", next: "touch-screens",
    steps: [
      { learn: "kp.learn_1", pictures: ["smartphone", "feature", "basic"], scenario: homePhone, tasks: [
        pick("kp.try_smartphone", ["feature", "smartphone", "basic"], "smartphone", "kp.why_smartphone")] },
      { learn: "kp.learn_2", scenario: homePhone, tasks: [
        choose("kp.try_codes", ["only_smartphones", "every_phone", "only_basic"], "every_phone", "kp.why_codes")] },
      { learn: "kp.learn_3", pictures: ["tablet", "smartphone"], scenario: homePhone, tasks: [
        pick("kp.try_tablet", ["smartphone", "feature", "tablet"], "tablet", "kp.why_tablet"),
        choose("kp.try_tablet_unit", ["yes_most", "no_none"], "yes_most", "kp.why_tablet_unit")] },
      { learn: "kp.learn_4", scenario: homePhone, tasks: [
        phoneAbout,
        choose("kp.try_system", ["android", "ios", "kaios"], "android", "kp.why_system")] }
    ],
    check: [
      pick("kp.check_basic", ["smartphone", "basic", "tablet"], "basic", "kp.why_basic"),
      pick("kp.check_feature", ["basic", "smartphone", "feature"], "feature", "kp.why_feature"),
      pick("kp.check_tablet", ["tablet", "feature", "smartphone"], "tablet", "kp.why_tablet"),
      choose("kp.check_sms", ["only_smartphones", "only_feature", "every_phone"], "every_phone", "kp.why_sms"),
      choose("kp.check_no_sim", ["calls_codes", "apps_wifi"], "apps_wifi", "kp.why_no_sim"),
      { say: "kp.check_about", scenario: homePhone, done: phoneAbout.done, hint: phoneAbout.hint },
      choose("kp.check_system", ["kaios", "android", "ios"], "android", "kp.why_system"),
      choose("kp.check_maker", ["android", "own_system"], "android", "kp.why_maker")
    ]
  };

  var pcAbout = {
    say: "kc.try_about", done: function (e) { return e.type === "settings.page" && e.page === "about"; },
    hint: function (s) {
      var set = win(s, "settings");
      if (!set) return s.menu ? "menu-app:settings" : { target: "icon:settings", action: "double" };
      if (set.min || s.focus !== "settings") return "task:settings";
      return "settings:about";
    }
  };

  var KINDS_OF_COMPUTERS = {
    id: "kinds-of-computers", group: "computers", device: "desktop", next: "mouse-and-touchpad",
    steps: [
      { learn: "kc.learn_1", pictures: ["desktop", "allinone"], scenario: computer, tasks: [
        pick("kc.try_desktop", ["laptop", "desktop", "server"], "desktop", "kc.why_desktop")] },
      { learn: "kc.learn_2", pictures: ["laptop"], scenario: computer, tasks: [
        pick("kc.try_laptop", ["allinone", "minipc", "laptop"], "laptop", "kc.why_laptop")] },
      { learn: "kc.learn_3", pictures: ["minipc", "server"], scenario: computer, tasks: [
        pick("kc.try_minipc", ["minipc", "desktop", "tablet"], "minipc", "kc.why_minipc"),
        choose("kc.try_server", ["laptop", "server", "tablet"], "server", "kc.why_server")] },
      { learn: "kc.learn_4", scenario: computer, tasks: [
        pcAbout,
        choose("kc.try_system", ["windows", "linux", "macos"], "linux", "kc.why_system")] }
    ],
    check: [
      pick("kc.check_laptop", ["laptop", "tablet", "desktop"], "laptop", "kc.why_laptop"),
      pick("kc.check_allinone", ["desktop", "allinone", "laptop"], "allinone", "kc.why_allinone"),
      pick("kc.check_minipc", ["server", "smartphone", "minipc"], "minipc", "kc.why_minipc"),
      pick("kc.check_server", ["desktop", "server", "minipc"], "server", "kc.why_server_pic"),
      choose("kc.check_battery", ["desktop", "laptop", "server"], "laptop", "kc.why_battery"),
      choose("kc.check_serves", ["minipc_only", "server", "laptop"], "server", "kc.why_server"),
      { say: "kc.check_about", scenario: computer, done: pcAbout.done, hint: pcAbout.hint },
      choose("kc.check_system", ["macos", "windows", "linux"], "linux", "kc.why_system"),
      choose("kc.check_pi", ["windows", "linux", "macos"], "linux", "kc.why_pi")
    ]
  };

  window.EMBER_LESSONS = [KINDS_OF_PHONES, FIRST_STEPS, TYPING, PHONE_SETTINGS, COMPUTER_SETTINGS, SEARCHING, FILES_ON_A_PHONE, STORAGE_AND_SD_CARDS,
    INSTALLING, SHARING, CALLS, CHAT_APPS, SHORT_CODES, USEFUL_CODES, PHONE_SHORTCUTS, FIXING_A_PHONE, KINDS_OF_COMPUTERS, COMPUTER_FIRST_STEPS,
                       FILES, DRIVES_AND_PATHS, THE_KEYBOARD, INSTALLING_PROGRAMS, SHARED_COMPUTERS, PRINTING, PHONE_AND_COMPUTER,
                       KEYBOARD_SHORTCUTS, MORE_WITH_WINDOWS, FIXING_ON_A_COMPUTER, BROWSER, NETWORKS, DATA, SCAM, SETTING_UP, PHONE_CHARGERS, POWER, INSIDE, CHOOSING_USED, LOOKING_AFTER, WRITING,
                       FORMATTING, CHECKING, SHEET_BASICS, FORMULAS, SORTING, MAKING_SLIDES, DESIGNING_SLIDES, GIVING];
  // ------------------------------------------------------------------ Social media
  // Faya Friends (devices/social.js), made up, in the browser. What comes first in its feed follows what the learner likes.

  function socialWith(more) {
    return function (t, kind) {
      var made = {}, s = siteDevice(function () { return made; }, FRIENDS_AT)(t, kind), x = more ? more(t) : {};
      made[FRIENDS_AT] = { title: "Faya Friends", html: "", app: "social" };
      function post(id, by, topic, age, text, hearts, art, paid) { return { id: id, by: by, topic: topic, age: age, ago: t("soc.hours", { n: age }), text: t(text), hearts: hearts, art: art || null, paid: paid || null }; }
      function page(id, name, about, followers, posts, since, link) { return { id: id, name: name, about: t(about), followers: followers, posts: posts, since: since, link: link }; }
      var all = {
        star: post("star", "star", "gossip", 1, "soc.p_wedding", 812), match: post("match", "united", "football", 3, "soc.p_match", 264, "ball"), best: post("best", "united", "football", 9, "soc.p_best", 97),
        water: post("water", "green", "farming", 2, "soc.p_water", 58, "garden"), straw: post("straw", "green", "farming", 6, "soc.p_straw", 41), gate: post("gate", "musa", "friends", 4, "soc.p_gate", 33),
        soap: post("soap", "soap", "beauty", 5, "soc.p_soap", 20, null, "ad"), shoes: post("shoes", "hawa", "beauty", 2, "soc.p_shoes", 1530, null, "partner") };
      s.social = {
        name: "Faya Friends", topics: { gossip: t("soc.t_gossip"), football: t("soc.t_football"), farming: t("soc.t_farming"), friends: t("soc.t_friends"), beauty: t("soc.t_beauty") }, likes: { gossip: 2, football: 1 },
        posts: (x.posts || ["star", "match", "best", "gate", "water", "straw", "soap"]).map(function (k) { return all[k]; }), follows: ["star", "united", "green", "musa"].concat(x.follows || []),
        pages: [page("star", "Kola Stars", "soc.pg_star", 48200, 9120, "2021"), page("united", "Kola United", "soc.pg_united", 6300, 840, "2018"), page("green", "Green Hands", "soc.pg_green", 2150, 512, "2019"), { id: "musa", name: "Musa", about: t("soc.pg_musa") },
          page("soap", "Glow Soap", "soc.pg_soap", 15400, 36, "2026"), page("hawa", "Hawa Star", "soc.pg_hawa", 92000, 2304, "2020"), page("fatu", t("soc.fatu"), "soc.pg_fatu", 86, 12, "2026"),
          page("mobile", "Faya Mobile", "soc.pg_mobile", 31400, 2870, "2016", "faya.mobile"), page("mobile-2", t("soc.fake_mobile"), "soc.pg_mobile_fake", 54800, 3, t("soc.this_week"), "faya-free-data.win"),
          page("clinic", "Kola Clinic", "soc.pg_clinic", 1240, 655, "2017", "kola-clinic.faya"), page("clinic-2", t("soc.fake_clinic"), "soc.pg_clinic_fake", 90000, 4, t("soc.this_week"), "kola-cure.win")] };
      ["found", "mine", "view"].forEach(function (k) { if (x[k]) s.social[k] = x[k]; });
      return s;
    };
  }
  var FEED = socialWith();
  var PAID_POST = socialWith(function () { return { posts: ["gate", "match", "shoes", "water", "star"], follows: ["hawa"] }; });
  function foundPages(text, ids) { return socialWith(function () { return { found: { text: text, pages: ids }, view: "find" }; }); }
  var MOBILE_PAGES = foundPages("Faya Mobile", ["mobile-2", "mobile"]), CLINIC_PAGES = foundPages("Kola Clinic", ["clinic-2", "clinic"]);
  var FARM_PAGE = socialWith(function (t) { return { view: "mine", mine: { page: "fatu", photos: [{ art: "ball", name: t("soc.ph_ball") }, { art: "tomatoes", name: t("soc.ph_tomatoes") }, { art: "goat", name: t("soc.ph_goat") }], comment: { who: "Kadi", text: t("soc.c_ask") } } }; });
  function inSocial(then) { return inSite(function (s, b) { return b.url === FRIENDS_AT && b.made.app ? then(b.made.app) : { target: "address", action: "type", text: FRIENDS_AT, enter: true }; }); }
  function inFeed(then) { return inSocial(function (a) { return a.view === "page" ? "social-back" : a.view !== "foryou" ? "social-foryou" : then(a); }); }
  function hidePost(ids, fits, why) { return judged({ judge: true, done: function (e) { return e.type === "social.hide" && fits(e); }, fail: function (e) { return e.type === "social.hide" ? why : null; }, hint: inFeed(function (a) { return "social-hide:" + ids.filter(function (i) { return a.order.indexOf(i) >= 0; })[0]; }) }); }
  var hideGossip = hidePost(["star"], function (e) { return e.topic === "gossip"; }, "soc.why_less");
  var hideFootball = hidePost(["match", "best"], function (e) { return e.topic === "football"; }, "soc.why_football");
  var hideAd = hidePost(["soap"], function (e) { return e.paid === "ad"; }, "soc.why_ad");
  var hidePaid = hidePost(["shoes"], function (e) { return e.paid === "partner"; }, "soc.why_paid");
  var teachFeed = { done: function (e) { return e.type === "social.refresh" && e.top === "farming"; }, hint: inFeed(function (a) { return a.liked.indexOf("water") >= 0 || a.liked.indexOf("straw") >= 0 ? "social-refresh" : "social-like:water"; }) };
  function followPage(id) {
    return { judge: true, done: function (e) { return e.type === "social.follow" && e.id === id && e.on; }, fail: function (e) { return e.type === "social.follow" && e.on && e.id !== id ? "soc.why_page" : null; },
      hint: inSocial(function (a) { return a.view === "page" ? a.page === id || a.follows.indexOf(a.page) >= 0 ? "social-follow" : "social-back" : a.view !== "find" ? "social-find" : "social-page:" + id; }) };
  }
  var unfollowStar = { done: function (e) { return e.type === "social.follow" && e.id === "star" && !e.on; }, hint: inSocial(function (a) { return a.view === "page" ? a.page === "star" ? "social-follow" : "social-back" : a.order.indexOf("star") >= 0 ? "social-by:star" : a.view === "following" ? null : "social-following"; }) };
  var onlyFollowed = { done: function (e) { return e.type === "social.view" && e.view === "following"; }, hint: inSocial(function () { return "social-following"; }) };
  function goodPost(art, price, textKey) {
    return judged({ done: function (e) { return e.type === "social.post" && e.art === art && e.text.indexOf(price) >= 0 && e.text.split(/\s+/).length >= 5; }, fail: function (e) { return e.type === "social.post" ? "soc.why_post" : null; },
      hint: inSocial(function (a) { return a.view === "page" ? "social-back" : a.view !== "mine" ? "social-mine" : a.text !== w(textKey) ? { target: "social-text", action: "type", text: w(textKey) } : a.art !== art ? "social-photo:" + art : "social-post"; }) });
  }

  var SOCIAL_MEDIA = {
    id: "social-media", group: "internet", device: "either", next: "is-this-true",
    steps: [
      { learn: "soc.learn_1", scenario: FEED, tasks: [
        taskOf("soc.try_less", hideGossip),
        taskOf("soc.try_teach", teachFeed, FEED)] },
      { learn: "soc.learn_2", scenario: FEED, tasks: [
        taskOf("soc.try_ad", hideAd),
        options("soc.try_gift", "soc.a_", ["opinion", "advert"], "advert", "soc.why_gift")] },
      { learn: "soc.learn_3", scenario: MOBILE_PAGES, tasks: [
        taskOf("soc.try_page", followPage("mobile")),
        taskOf("soc.try_unfollow", unfollowStar, FEED)] },
      { learn: "soc.learn_4", scenario: FARM_PAGE, tasks: [
        taskOf("soc.try_post", goodPost("tomatoes", "15", "soc.q_post")),
        options("soc.try_unhappy", "soc.a_", ["not_true", "sorry"], "sorry", "soc.why_unhappy")] },
      { learn: "soc.learn_5", scenario: FEED, tasks: [
        taskOf("soc.try_following", onlyFollowed),
        options("soc.try_compare", "soc.a_", ["they_are", "best_bits"], "best_bits", "soc.why_compare")] }
    ],
    check: [
      taskOf("soc.check_less", hideFootball, FEED),
      options("soc.check_why_feed", "soc.a_", ["you_watched", "all_same"], "you_watched", "soc.why_feed"),
      taskOf("soc.check_paid", hidePaid, PAID_POST),
      taskOf("soc.check_page", followPage("clinic"), CLINIC_PAGES),
      options("soc.check_followers", "soc.a_", ["many_real", "can_buy"], "can_buy", "soc.why_followers"),
      taskOf("soc.check_post", goodPost("goat", "300", "soc.q_goat"), FARM_PAGE),
      taskOf("soc.try_unfollow", unfollowStar, FEED),
      options("soc.check_agree", "soc.a_", ["shows_same", "you_right"], "shows_same", "soc.why_agree")
    ]
  };

  // ------------------------------------------------------------------ Using others' work
  // Faya Pictures (devices/library.js), made up: pictures and music with their licences.

  var PICTURES_AT = "https://pictures.faya/", GOATS_AT = "https://kola-farm-school.faya/goats";
  function libraryWith(more) {
    return function (t, kind) {
      var made = {}, s = siteDevice(function () { return made; }, PICTURES_AT)(t, kind), x = more || {};
      made[PICTURES_AT] = { title: "Faya Pictures", html: "", app: "library" };
      function one(id, title, by, licence, art) { return { id: id, title: t(title), by: by, licence: licence, art: art, music: !art }; }
      s.library = { name: "Faya Pictures", host: "pictures.faya", mine: { title: t("wrk.i_mine"), art: "drum" }, items: [
        one("goat-hill", "wrk.i_goat_hill", "Ama Turay", "by-nc", "goat"), one("boat", "wrk.i_boat", "Sorie Bah", null, "boat"), one("tomatoes", "wrk.i_tomatoes", "Kofi Cole", "by-nd", "tomatoes"), one("goat", "wrk.i_goat_young", "Hawa Sesay", "by", "goat"),
        one("garden", "wrk.i_garden", "Ibrahim Jalloh", "cc0", "garden"), one("tomatoes-rain", "wrk.i_tomatoes_2", "Kadi Kanu", "by-sa", "tomatoes"), one("drums", "wrk.i_drums", "Musa Conteh", "by", null)] };
      Object.keys(x).forEach(function (k) { s.library[k] = x[k]; });
      return s;
    };
  }
  var LIBRARY = libraryWith(), GOAT_CREDIT = libraryWith({ credit: "goat" }), DRUMS_CREDIT = libraryWith({ credit: "drums" }), SHARE_MINE = libraryWith({ view: "share" }), BOAT_PAGE = libraryWith({ open: "boat" });
  function goatPage(t, kind) {
    return siteDevice(function (t) { var m = {}; m[GOATS_AT] = { title: t("wrk.goats_title"), html: "<h1>" + t("wrk.goats_title") + "</h1><p>" + t("wrk.goats_by") + "</p><p>" + t("wrk.goats_1") + "</p><p>" + t("wrk.goats_2") + "</p>" }; return m; }, GOATS_AT)(t, kind);
  }
  function inLibrary(then) { return inSite(function (s, b) { return b.url === PICTURES_AT && b.made.app ? then(b.made.app) : { target: "address", action: "type", text: PICTURES_AT, enter: true }; }); }
  function toPicture(id, need, then) { return inLibrary(function (a) { return a.view === "item" ? a.open === id ? then : "library-back" : a.view === "list" ? need && !a.need[need] ? "library-need:" + need : "library-item:" + id : a.view === "share" ? "library-list" : "library-back"; }); }
  var openBoat = { done: function (e) { return e.type === "library.open" && e.id === "boat"; }, hint: toPicture("boat", null, "library-back") };
  function usePicture(id, need, fits, why) { return judged({ judge: true, done: function (e) { return e.type === "library.use" && fits(e.id); }, fail: function (e) { return e.type === "library.use" ? why : null; }, hint: toPicture(id, need, "library-use") }); }
  var goatToSell = usePicture("goat", "sell", function (id) { return id === "goat"; }, "wrk.why_sell");
  var tomatoesToChange = usePicture("tomatoes-rain", "change", function (id) { return id === "tomatoes-rain"; }, "wrk.why_change");
  function creditIt(id) {
    return { judge: true, done: function (e) { return e.type === "library.credit" && e.id === id && e.ok; }, fail: function (e) { return e.type === "library.credit" && !e.ok ? "wrk.why_credit" : null; },
      hint: inLibrary(function (a) {
        if (a.view === "list") return "library-item:" + id;
        if (a.view === "share") return "library-list";
        if (a.view === "done") return "library-back";
        if (a.open !== id) return "library-back";
        if (a.view === "item") return "library-use";
        if (a.parts.internet) return "library-part:internet";
        var left = ["title", "by", "source", "licence"].filter(function (p) { return !a.parts[p]; })[0];
        return left ? "library-part:" + left : "library-credit";
      }) };
  }
  function shareAs(licence, why) { return { judge: true, done: function (e) { return e.type === "library.share" && e.licence === licence; }, fail: function (e) { return e.type === "library.share" && e.licence !== licence ? why : null; },
    hint: inLibrary(function (a) { return a.view === "list" ? "library-share" : a.view !== "share" ? "library-back" : a.shared ? null : a.choice !== licence ? "library-choose:" + licence : "library-publish"; }) }; }

  var OTHERS_WORK = {
    id: "using-others-work", group: "internet", device: "either", next: "ai-chatbots",
    steps: [
      { learn: "wrk.learn_1", scenario: LIBRARY, tasks: [
        taskOf("wrk.try_open", openBoat),
        withScene(options("wrk.try_ask", "wrk.a_", ["take_it", "ask_maker"], "ask_maker", "wrk.why_ask"), BOAT_PAGE)] },
      { learn: "wrk.learn_2", scenario: LIBRARY, tasks: [
        taskOf("wrk.try_sell", goatToSell),
        options("wrk.try_nd", "wrk.a_", ["nd_yes", "nd_no"], "nd_no", "wrk.why_nd")] },
      { learn: "wrk.learn_3", scenario: GOAT_CREDIT, tasks: [
        taskOf("wrk.try_credit", creditIt("goat")),
        options("wrk.try_google", "wrk.a_", ["google_ok", "open_page"], "open_page", "wrk.why_google")] },
      { learn: "wrk.learn_4", scenario: goatPage, tasks: [
        options("wrk.try_words", "wrk.a_", ["two_words", "own_words"], "own_words", "wrk.why_words"),
        options("wrk.try_exact", "wrk.a_", ["marks", "nothing_short"], "marks", "wrk.why_exact")] },
      { learn: "wrk.learn_5", scenario: SHARE_MINE, tasks: [
        taskOf("wrk.try_share", shareAs("by-nc", "wrk.why_share")),
        options("wrk.try_song", "wrk.a_", ["few_seconds", "free_music"], "free_music", "wrk.why_song")] }
    ],
    check: [
      taskOf("wrk.check_change", tomatoesToChange, LIBRARY),
      options("wrk.check_search", "wrk.a_", ["search_yes", "search_no"], "search_no", "wrk.why_search"),
      taskOf("wrk.check_credit", creditIt("drums"), DRUMS_CREDIT),
      options("wrk.check_nc", "wrk.a_", ["nc_no", "nc_yes"], "nc_no", "wrk.why_nc"),
      withScene(options("wrk.check_words", "wrk.a_", ["rain_own", "rain_copy"], "rain_own", "wrk.why_words"), goatPage),
      taskOf("wrk.check_share", shareAs("by", "wrk.why_check_share"), SHARE_MINE),
      options("wrk.check_mine", "wrk.a_", ["shame", "write_them"], "write_them", "wrk.why_mine"),
      options("wrk.check_friend", "wrk.a_", ["friend_no", "friend_yes"], "friend_no", "wrk.why_friend")
    ]
  };

  // ------------------------------------------------------------------ AI chatbots
  // Faya AI (devices/apps/assistant.js): not an AI, only the answers written here. Its mistakes are about made-up things.

  var BUS_AT = "https://bus.faya/";
  // What it knows: the words to look for, in English or French, and its answer. The first that fits answers.
  var AI_KNOWS = [["letter", ["tap|leak|robinet|fuite|fuit", "message|letter|lettre|write|text|sms|écri|ecri|landlord|propri"]], ["shorter", ["short|brief|less|court|bref|moins"], "letter"], ["sure", ["sure|certain|really|sûr|sur |sur\\?|sure|vraiment"], "bus"],
    ["bus", ["bus"]], ["bank", ["bank|banque"]], ["quiz", ["plant", "ask me|quiz|test me|question|pose|interrog"]], ["essay", ["plant"]], ["garden", ["garden|jardin", "vegetable|légume|legume|plant|grow|culti"]],
    ["vague", ["help|aide|write|écri|ecri|message|letter|lettre|garden|jardin|vegetable|légume|legume"]]];
  function aiWith(more) {
    return function (t, kind) {
      var x = more ? more(t) : {}, made = {};
      made[BUS_AT] = { title: t("bot.bus_title"), html: "<h1>" + t("bot.bus_title") + "</h1><p>" + t("bot.bus_from") + "</p><ul><li>" + t("bot.bus_first") + "</li><li><strong>" + t("bot.bus_last") + "</strong></li></ul><p>" + t("bot.bus_sunday") + "</p>" };
      var s = kind === "phone" ? appPhone({ home: ["browser", "assistant"], open: { app: "assistant" } })(t) : computer(t, { icons: ["browser", "assistant", "files", "settings", "bin"], open: [{ app: "browser" }, { app: "assistant" }], keyboard: { shown: false } });
      s.browser = { made: made, start: "", kept: {} };
      s.assistant = { topics: AI_KNOWS.map(function (k) { return { id: k[0], match: k[1], after: k[2], text: t("bot.r_" + k[0]) }; }) };
      Object.keys(x).forEach(function (k) { s.assistant[k] = x[k]; });
      return s;
    };
  }
  function said(t, topic) { return { log: [{ me: true, text: t("bot.q_" + topic) }, { text: t("bot.r_" + topic) }], last: topic }; }
  var AI = aiWith(), AI_LETTER = aiWith(function (t) { return said(t, "letter"); }), AI_BUS = aiWith(function (t) { return said(t, "bus"); });
  var AI_BANK = aiWith(function (t) { return { draft: t("bot.d_bank") }; }), AI_TEST = aiWith(function (t) { return { asks: [t("bot.q_essay"), t("bot.q_quiz")] }; });
  function inAi(then) { return inApp("assistant", then); }
  function askAi(topic, why) { return { done: function (e) { return e.type === "ai.send" && e.topic === topic; }, fail: function (e) { return e.type === "ai.send" && e.topic === "vague" ? why : null; }, hint: inAi(function (a) { return a.draft !== w("bot.q_" + topic) ? { target: "ai-text", action: "type", text: w("bot.q_" + topic) } : "ai-send"; }) }; }
  var PRIVATE = /aminata|kamara|5550|1392|2580/i;
  var cleanBank = judged({ judge: true, done: function (e) { return e.type === "ai.send" && e.topic === "bank" && !PRIVATE.test(e.text); }, fail: function (e) { return e.type === "ai.send" && PRIVATE.test(e.text) ? "bot.why_private" : null; }, hint: askAi("bank").hint });
  var stopImproving = { done: function (e) { return e.type === "ai.improve" && !e.on; }, hint: inAi(function (a) { return a.settings ? "ai-improve" : "ai-settings"; }) };
  var learnWithAi = { judge: true, done: function (e) { return e.type === "ai.send" && e.topic === "quiz"; }, fail: function (e) { return e.type === "ai.send" && e.topic === "essay" ? "bot.why_learn" : null; }, hint: inAi(function () { return "ai-ask:1"; }) };
  var checkBus = { done: function (e) { return e.type === "page.open" && e.found !== false && e.url === BUS_AT; }, hint: inSite(function (s, b) { return b.url === BUS_AT ? null : { target: "address", action: "type", text: "bus.faya", enter: true }; }) };
  function changed(ids) { return options("bot.try_changed", "bot.a_", ids, "not_know", "bot.why_changed"); }

  var AI_CHATBOTS = {
    id: "ai-chatbots", group: "internet", device: "either", next: "scam-or-not",
    steps: [
      { learn: "bot.learn_1", scenario: AI, tasks: [
        taskOf("bot.try_letter", askAi("letter", "bot.why_vague")),
        taskOf("bot.try_shorter", askAi("shorter"), AI_LETTER)] },
      { learn: "bot.learn_2", scenario: AI, tasks: [
        taskOf("bot.try_bus", askAi("bus")),
        taskOf("bot.try_sure", askAi("sure"), AI_BUS),
        changed(["now_right", "not_know"])] },
      { learn: "bot.learn_3", scenario: AI_BUS, tasks: [
        taskOf("bot.try_check", checkBus),
        options("bot.try_time", "bot.a_", ["t2100", "t1830"], "t1830", "bot.why_time")] },
      { learn: "bot.learn_4", scenario: AI_BANK, tasks: [
        taskOf("bot.try_clean", cleanBank),
        taskOf("bot.try_improve", stopImproving, AI)] },
      { learn: "bot.learn_5", scenario: AI_TEST, tasks: [
        taskOf("bot.try_learn", learnWithAi),
        options("bot.try_night", "bot.a_", ["only_bot", "person"], "person", "bot.why_night")] }
    ],
    check: [
      taskOf("bot.check_garden", askAi("garden", "bot.why_garden"), AI),
      taskOf("bot.check_bus", checkBus, AI_BUS),
      options("bot.check_book", "bot.a_", ["book_rare", "book_made"], "book_made", "bot.why_book"),
      taskOf("bot.try_clean", cleanBank, AI_BANK),
      options("bot.check_health", "bot.a_", ["clinic", "wait_bot"], "clinic", "bot.why_health"),
      taskOf("bot.try_improve", stopImproving, AI),
      options("bot.check_say", "bot.a_", ["say_nothing", "say_how"], "say_how", "bot.why_say"),
      taskOf("bot.try_learn", learnWithAi, AI_TEST)
    ]
  };

  // ------------------------------------------------------------------ Everyday apps (devices/apps/everyday.js and the apps after it)

  // A phone or a computer with these apps, the first one open. more(t): their part of the scenario, { calendar: ..., clock: ... }.
  function everyday(ids, more) {
    return function (t, kind) {
      var s = kind === "phone" ? appPhone({ home: ids.filter(function (i) { return i !== "clock"; }), open: { app: ids[0] } })(t) :
        computer(t, { icons: ids.concat(["files", "settings", "bin"]), open: [{ app: ids[0] }], keyboard: { shown: false } });
      // Faya Store has apps of its own with some of these ids (Faya Weather), which aren't installed: leave them out of it.
      if (s.store) s.store.apps = s.store.apps.filter(function (a) { return ids.indexOf(a.id) < 0; });
      return Object.assign(s, more(t));
    };
  }
  function putIn(target, key) { return { target: target, action: "type", text: w(key) }; }

  // Calculator. Keys as the app takes them: * and / for × and ÷, s for squared.
  function calcWith(x) { return everyday(["calculator"], function () { return { calculator: x || {} }; }); }
  // keys: one way to do it (any other way with the same answer is right too). mode: it must be that kind.
  function works(keys, answer, mode, wrong, why) {
    return { done: function (e) { return e.type === "calc.result" && e.value === answer && (!mode || e.mode === mode); },
      fail: wrong === undefined ? undefined : function (e) { return e.type === "calc.result" && e.value === wrong ? why : null; },
      hint: inApp("calculator", function (a) {
        if (mode && a.mode !== mode) return "calc-mode:" + mode;
        return a.done || keys.indexOf(a.pressed) !== 0 ? "calc:C" : "calc:" + keys.charAt(a.pressed.length);
      }) };
  }
  var CALC = calcWith(), CALC_SCI = calcWith({ mode: "scientific" });
  var fixSum = { done: works("", 73).done, hint: inApp("calculator", function (a) { return a.pressed === "48+256" ? "calc:<" : a.done || "48+25=".indexOf(a.pressed) !== 0 ? "calc:C" : "calc:" + "48+25=".charAt(a.pressed.length); }) };
  var CALCULATOR = {
    id: "calculator", group: "software", device: "either", next: "calendar-clock-and-weather",
    steps: [
      { learn: "clc.learn_1", scenario: CALC, tasks: [
        taskOf("clc.try_rice", works("4*12.5=", 50)),
        taskOf("clc.try_fix", fixSum, calcWith({ pressed: "48+256" }))] },
      { learn: "clc.learn_2", scenario: CALC, tasks: [
        taskOf("clc.try_percent", works("80*15%=", 12)),
        taskOf("clc.try_off", works("250-20%=", 200, null, 230, "clc.why_off")),
        options("clc.try_two", "clc.a_", ["kl70", "kl72"], "kl72", "clc.why_two")] },
      { learn: "clc.learn_3", scenario: CALC, tasks: [
        taskOf("clc.try_share", works("60+120+20/5=", 40, null, 184, "clc.why_share")),
        options("clc.try_round", "clc.a_", ["all33", "33_34"], "33_34", "clc.why_round")] },
      { learn: "clc.learn_4", scenario: CALC, tasks: [
        taskOf("clc.try_left", works("2+3*4=", 20, "basic")),
        taskOf("clc.try_sci", works("2+3*4=", 14, "scientific")),
        taskOf("clc.try_brackets", works("(2+3)*4=", 20, "scientific"))] },
      { learn: "clc.learn_5", scenario: CALC, tasks: [
        taskOf("clc.try_phones", works("6*198=", 1188)),
        options("clc.try_sense", "clc.a_", ["it_knows", "zero"], "zero", "clc.why_sense")] }
    ],
    check: [
      taskOf("clc.check_books", works("6*3.25=", 19.5), CALC),
      taskOf("clc.check_off", works("90-30%=", 63, null, 60, "clc.why_off"), CALC),
      taskOf("clc.check_share", works("75+45+30/6=", 25, null, 125, "clc.why_share"), CALC),
      options("clc.check_order", "clc.a_", ["n60", "n20"], "n20", "clc.why_order"),
      taskOf("clc.check_brackets", works("(8+4)*3=", 36, "scientific"), CALC_SCI),
      options("clc.check_sense", "clc.a_", ["write_it", "press_again"], "press_again", "clc.why_check_sense")
    ]
  };

  // Calendar, clock, and weather: today is Monday 14 June, as on the pretend phone.
  function planner(ids, o) {
    o = o || {};
    return everyday(ids || ["calendar", "clock", "weather"], function (t) {
      var days = [["sun", 29, 23, 20], ["cloud", 28, 22, 40], ["storm", 27, 22, 90], ["sun", 31, 23, 10], ["rain", 28, 22, 60]], long = t("devices.cal.short").split(",");
      function town(id, name, area, turn) {
        return { id: id, name: name, area: area, days: days.map(function (d, n) {
          var x = days[(n + turn) % days.length];
          return { name: n ? long[n] : t("pln.today"), sky: x[0], high: x[1], low: x[2], rain: x[3], wind: x[0] === "storm" ? 38 : 9 + n, hours: [["09:00", -5, -10], ["12:00", -1, 0], ["15:00", 0, 0], ["18:00", -3, -5]].map(function (h) { return { time: h[0], sky: h[2] && x[3] < 50 && x[3] > 20 ? "sun" : x[0], temp: x[1] + h[1], rain: Math.max(0, x[3] + h[2]) }; }) };
        }) };
      }
      return {
        calendar: { people: ["Ama", "Kofi"], shared: o.shared || [], at: o.at, events: [{ id: "meeting", title: t("pln.e_meeting"), day: 18, time: "14:00" }].concat(o.clinic ? [{ id: "clinic", title: t("pln.e_clinic"), day: 16, time: "09:00" }] : []) },
        clock: { alarms: [{ id: "wake", time: "06:30", days: [5, 6], on: false, label: t("pln.wake") }], tab: o.tab },
        weather: { asks: !o.town, here: "near", place: o.town ? "kola" : null, places: [town("kola", "Kola Town", t("pln.area"), 0), town("near", t("pln.near"), t("pln.area_2"), 2)] }
      };
    });
  }
  var inCalendar = function (then) { return inApp("calendar", then); };
  // An event saved with all of `want` ({ key: the title's word, or id: one that's there; day, time, repeat, remind }).
  function saves(want, why) {
    function right(e) { return (want.id ? e.id === want.id : same(e.title, w(want.key))) && ["day", "time", "repeat", "remind"].every(function (k) { return want[k] === undefined || e[k] === want[k]; }); }
    return judged({ done: function (e) { return e.type === "calendar.save" && right(e); }, fail: function (e) { return e.type === "calendar.save" && why ? why : null; },
      hint: inCalendar(function (a) {
        var f = a.form, mine = !f && !want.id && a.events.filter(function (e) { return same(e.title, w(want.key)); })[0];
        if (a.view === "share") return "cal-cancel";
        if (!f) {
          var day = mine ? mine.day : want.id ? a.events.filter(function (e) { return e.id === want.id; })[0].day : want.day;
          return a.at !== day ? "day:" + day : mine ? "cal-event:" + mine.id : want.id ? "cal-event:" + want.id : "cal-new";
        }
        if (want.id && f.id !== want.id) return "cal-cancel";
        if (want.key && !same(f.title, w(want.key))) return putIn("cal-title", want.key);
        if (want.day && f.day !== want.day) return f.day > want.day ? "cal-day-less" : "cal-day-more";
        if (want.time && !sameTime(f.time, want.time)) return { target: "cal-time", action: "type", text: want.time };
        if (want.repeat && f.repeat !== want.repeat) return "cal-repeat:" + want.repeat;
        if (want.remind && f.remind !== want.remind) return "cal-remind:" + want.remind;
        return "cal-save";
      }) });
  }
  function sameTime(typed, time) { var a = window.EdugameDevices.timeOf(typed); return !!a && window.EdugameDevices.timeWords(a) === time; }
  var clinicVisit = saves({ key: "pln.e_clinic", day: 16, time: "09:00" }), laterMeeting = saves({ id: "meeting", day: 18, time: "15:30" });
  var showAma = { done: function (e) { return e.type === "calendar.share" && e.who === "Ama" && !e.edit; }, fail: function (e) { return e.type === "calendar.share" && e.who === "Ama" && e.edit ? "pln.why_share" : null; },
    hint: inCalendar(function (a) { return a.view === "form" ? "cal-cancel" : a.view !== "share" ? "cal-share" : a.shared.some(function (p) { return p.name === "Ama"; }) ? "cal-unshare:Ama" : a.who !== "Ama" ? "cal-who:Ama" : a.can !== "see" ? "cal-can:see" : "cal-share-ok"; }) };
  function alarmAt(time, days, why) {
    return judged({ done: function (e) { return e.type === "alarm.save" && e.time === time && e.days.join() === days.join(); }, fail: function (e) { return e.type === "alarm.save" ? why : null; },
      hint: inApp("clock", function (a) {
        if (a.tab !== "alarm") return "clock-tab:alarm";
        if (!a.form) return "alarm-new";
        if (!sameTime(a.form.time, time)) return { target: "alarm-time", action: "type", text: time };
        for (var d = 0; d < 7; d++) if ((a.form.days.indexOf(d) >= 0) !== (days.indexOf(d) >= 0)) return "alarm-day:" + d;
        return "alarm-save";
      }) });
  }
  function timerFor(n) { return { done: function (e) { return e.type === "timer.start" && e.minutes === n; }, hint: inApp("clock", function (a) { return a.tab !== "timer" ? "clock-tab:timer" : a.timer ? "timer-stop" : a.minutes !== String(n) ? { target: "timer-minutes", action: "type", text: String(n) } : "timer-start"; }) }; }
  var typeTown = { done: function (e) { return e.type === "weather.place" && e.id === "kola" && e.how === "typed"; }, fail: function (e) { return e.type === "weather.location" && e.allow ? "pln.why_town" : null; },
    hint: inApp("weather", function (a) { return a.view === "ask" ? "weather-deny" : a.view === "place" ? "weather-change" : a.found.indexOf("kola") >= 0 ? "weather-place:kola" : !same(a.typed, "Kola Town") ? { target: "weather-town", action: "type", text: "Kola Town" } : "weather-find"; }) };
  var dryDay = { judge: true, done: function (e) { return e.type === "weather.day" && e.n === 3; }, fail: function (e) { return e.type === "weather.day" && e.n !== 3 ? "pln.why_dry" : null; }, hint: inApp("weather", function () { return "weather-day:3"; }) };
  var PLANNING = {
    id: "calendar-clock-and-weather", group: "software", device: "either", next: "maps-and-directions",
    steps: [
      { learn: "pln.learn_1", scenario: planner(), tasks: [taskOf("pln.try_add", clinicVisit), taskOf("pln.try_move", laterMeeting)] },
      { learn: "pln.learn_2", scenario: planner(null, { clinic: true }), tasks: [
        taskOf("pln.try_weekly", saves({ key: "pln.e_choir", day: 15, time: "17:00", repeat: "weekly" })),
        taskOf("pln.try_remind", saves({ id: "clinic", remind: "1d" }))] },
      { learn: "pln.learn_3", scenario: planner(null, { clinic: true }), tasks: [
        taskOf("pln.try_share", showAma),
        options("pln.try_gone", "pln.a_", ["still", "gone"], "gone", "pln.why_gone")] },
      { learn: "pln.learn_4", scenario: planner(["clock", "calendar", "weather"]), tasks: [
        taskOf("pln.try_alarm", alarmAt("05:30", [0, 1, 2, 3, 4], "pln.why_alarm")),
        taskOf("pln.try_timer", timerFor(20)),
        options("pln.try_off", "pln.a_", ["rings", "silent"], "silent", "pln.why_off")] },
      { learn: "pln.learn_5", scenario: planner(["weather", "calendar", "clock"]), tasks: [
        taskOf("pln.try_town", typeTown),
        taskOf("pln.try_dry", dryDay, planner(["weather", "calendar", "clock"], { town: true })),
        options("pln.try_sixty", "pln.a_", ["hours", "sure", "likely"], "likely", "pln.why_sixty")] }
    ],
    check: [
      taskOf("pln.check_class", saves({ key: "pln.e_english", day: 17, time: "18:00", repeat: "weekly", remind: "1h" }), planner()),
      taskOf("pln.try_share", showAma, planner()),
      taskOf("pln.check_alarm", alarmAt("04:45", [5], "pln.why_check_alarm"), planner(["clock", "calendar", "weather"])),
      taskOf("pln.check_timer", timerFor(45)),
      options("pln.check_exam", "pln.a_", ["switched", "charged"], "charged", "pln.why_exam"),
      taskOf("pln.try_town", typeTown, planner(["weather", "calendar", "clock"])),
      taskOf("pln.try_dry", dryDay, planner(["weather", "calendar", "clock"], { town: true })),
      options("pln.try_sixty", "pln.a_", ["sure", "likely", "hours"], "likely", "pln.why_sixty")
    ]
  };

  // Faya Maps and Faya Walks: Kola Town, made up. You start at the market's corner of Station Road, unless o.me says so.
  function townMap(o) {
    o = o || {};
    return everyday(o.walks ? ["maps", "walks"] : ["maps"], function (t) {
      function p(id, kind, at, more) { return Object.assign({ id: id, name: t("mpd." + id), kind: kind, at: at }, more || {}); }
      return { walks: o.walks, settings: o.offline ? { wifi: false, data: false } : { wifi: true }, maps: {
        name: t("mpd.town"), size: 14, people: ["Ama", "Kofi"], me: o.me || "h", offline: !!o.offline, saved: !!o.saved, show: o.show, sharing: o.sharing || null,
        nodes: { a: [40, 45], b: [150, 45], c: [262, 45], d: [40, 145], e: [150, 145], f: [262, 145], g: [40, 255], h: [150, 255], i: [262, 255], k: [212, 205] },
        river: "M-10 200 C30 190 60 215 95 195 S120 120 95 95 S90 30 105 -10",
        roads: [{ name: t("mpd.r_path"), path: ["h", "k", "f"], foot: true }, { name: t("mpd.r_north"), path: ["a", "b", "c"] }, { name: t("mpd.r_market"), path: ["d", "e", "f"] }, { name: t("mpd.r_south"), path: ["g", "h", "i"] },
          { name: t("mpd.r_mill"), path: ["a", "d", "g"] }, { name: t("mpd.r_station"), path: ["b", "e", "h"] }, { name: t("mpd.r_river"), path: ["c", "f", "i"] }],
        places: [p("clinic", "clinic", "c", { hours: t("mpd.h_clinic") }), { id: "clinic-2", name: t("mpd.clinic"), kind: "clinic", area: t("mpd.other_town"), far: 42, hours: t("mpd.h_other") },
          p("market", "market", "e"), p("bus", "bus", "i"), p("library", "library", "a", { hours: t("mpd.h_library") }), p("pump", "water", "d")]
      } };
    });
  }
  var inMaps = function (then) { return inApp("maps", then); }, TOWN = townMap();
  var findClinic = { done: function (e) { return e.type === "maps.place" && e.id === "clinic"; }, fail: function (e) { return e.type === "maps.place" && e.id === "clinic-2" ? "mpd.why_find" : null; },
    hint: inMaps(function (a) { return a.view !== "map" ? (a.view === "share" || a.view === "add" ? "maps-cancel" : "maps-close") : a.found && a.found.indexOf("clinic") >= 0 ? "maps-result:clinic" : !same(a.text, w("mpd.q_clinic")) ? putIn("maps-text", "mpd.q_clinic") : "maps-find"; }) };
  function wayTo(id, mode) {
    return { done: function (e, s) { return (e.type === "maps.route" || e.type === "maps.go") && e.id === id && e.mode === mode; },
      hint: inMaps(function (a) { return a.view === "share" || a.view === "add" ? "maps-cancel" : a.found ? "maps-result:" + id : a.place && a.place !== id ? "maps-close" : a.view === "map" ? "maps-pin:" + id : a.view === "place" ? "maps-route" : "maps-mode:" + mode; }) };
  }
  var saveMap = { done: function (e) { return e.type === "maps.save"; }, hint: inMaps(function (a) { return a.view === "map" ? "maps-save" : a.view === "share" || a.view === "add" ? "maps-cancel" : "maps-close"; }) };
  function addPlace(kind, key, why) {
    return judged({ done: function (e) { return e.type === "maps.add" && e.kind === kind && same(e.name, w(key)); }, fail: function (e) { return e.type === "maps.add" ? why : null; },
      hint: inMaps(function (a) { return a.view === "share" ? "maps-cancel" : a.view !== "add" ? (a.view === "map" ? "maps-new" : "maps-close") : a.kind !== kind ? "maps-kind:" + kind : !same(a.name, w(key)) ? putIn("maps-name", key) : "maps-add"; }) });
  }
  var seeWalks = { done: function (e) { return e.type === "maps.place" && e.app === "walks" && /^added-/.test(e.id); }, hint: inApp("walks", function (a) { return a.place && !/^added-/.test(a.place) ? "walks-close" : a.added.length ? "walks-pin:" + a.added[0].id : null; }) };
  var anHour = { done: function (e) { return e.type === "maps.share" && e.who === "Ama" && e.time === "1h"; }, fail: function (e) { return e.type === "maps.share" && e.who === "Ama" && e.time === "always" ? "mpd.why_share" : null; },
    hint: inMaps(function (a) { return a.view !== "share" ? (a.view === "map" ? "maps-share" : a.view === "add" ? "maps-cancel" : "maps-close") : a.sharing ? "maps-unshare" : a.who !== "Ama" ? "maps-who:Ama" : a.time !== "1h" ? "maps-time:1h" : "maps-share-ok"; }) };
  var stopKofi = { done: function (e) { return e.type === "maps.unshare" && e.who === "Kofi"; }, hint: inMaps(function (a) { return a.view === "share" ? "maps-unshare" : a.view === "map" ? "maps-share" : a.view === "add" ? "maps-cancel" : "maps-close"; }) };
  var KOFI_SEES = townMap({ sharing: { who: "Kofi", time: "always" } });
  var MAPS_LESSON = {
    id: "maps-and-directions", group: "software", device: "either", next: "translation",
    steps: [
      { learn: "mpd.learn_1", scenario: TOWN, tasks: [
        taskOf("mpd.try_find", findClinic),
        options("mpd.try_hours", "mpd.a_", ["five", "noon"], "noon", "mpd.why_hours")] },
      { learn: "mpd.learn_2", scenario: townMap({ show: "clinic" }), tasks: [
        taskOf("mpd.try_walk", wayTo("clinic", "walk")),
        taskOf("mpd.try_drive", wayTo("clinic", "drive")),
        options("mpd.try_differ", "mpd.a_", ["wrong_map", "path"], "path", "mpd.why_differ")] },
      { learn: "mpd.learn_3", scenario: TOWN, tasks: [
        taskOf("mpd.try_save", saveMap),
        taskOf("mpd.try_offline", wayTo("library", "walk"), townMap({ offline: true, saved: true })),
        options("mpd.try_gps", "mpd.a_", ["all", "dot"], "dot", "mpd.why_gps")] },
      { learn: "mpd.learn_4", scenario: townMap({ walks: true, me: "g" }), tasks: [
        taskOf("mpd.try_add", addPlace("school", "mpd.school", "mpd.why_add")),
        taskOf("mpd.try_walks", seeWalks),
        options("mpd.try_private", "mpd.a_", ["pump", "house", "road"], "house", "mpd.why_private")] },
      { learn: "mpd.learn_5", scenario: TOWN, tasks: [
        taskOf("mpd.try_share", anHour),
        taskOf("mpd.try_stop", stopKofi, KOFI_SEES)] }
    ],
    check: [
      taskOf("mpd.try_find", findClinic, TOWN),
      taskOf("mpd.try_drive", wayTo("clinic", "drive"), townMap({ show: "clinic" })),
      options("mpd.check_trip", "mpd.a_", ["search_there", "save_today"], "save_today", "mpd.why_trip"),
      taskOf("mpd.try_offline", wayTo("library", "walk"), townMap({ offline: true, saved: true })),
      taskOf("mpd.check_add", addPlace("water", "mpd.pump_name", "mpd.why_check_add"), townMap({ me: "g" })),
      options("mpd.check_osm", "mpd.a_", ["one_app", "many_apps"], "many_apps", "mpd.why_osm"),
      taskOf("mpd.try_share", anHour, TOWN),
      taskOf("mpd.try_stop", stopKofi, KOFI_SEES)
    ]
  };

  // Faya Translate: between the lesson's own language (trl.p_ words) and another (trl.o_).
  function translator(o) {
    return everyday(["translate"], function (t) {
      var mine = t("trl.mine"), other = t("trl.other"), phrases = [];
      ["bus", "reply", "chairs", "heard", "price", "metal"].forEach(function (k) { phrases.push({ from: mine, to: other, text: t("trl.p_" + k), out: t("trl.o_" + k) }, { from: other, to: mine, text: t("trl.o_" + k), out: t("trl.p_" + k) }); });
      phrases.push({ from: mine, to: other, text: t("trl.p_nail"), out: t("trl.o_nail") }, { from: other, to: mine, text: t("trl.o_nail"), out: t("trl.b_nail") });
      return { settings: o.offline ? { wifi: false, data: false } : { wifi: true }, translate: {
        from: o.from || mine, to: o.to || other, text: o.text ? t("trl." + o.text) : "", tab: o.tab, offline: !!o.offline, saved: o.saved ? [mine, other] : [mine], hears: t("trl.p_heard"), phrases: phrases,
        langs: [{ id: "en", size: 48 }, { id: "fr", size: 52 }, { id: "es", size: 46 }, { id: "pt", size: 47 }], sign: { from: other, text: t("trl.sign_other"), out: t("trl.sign_mine") } } };
    });
  }
  var inTr = function (then) { return inApp("translate", then); };
  // back: from the other language into the learner's own.
  function translates(key, back, wrong, why) {
    function ways() { return back ? [w("trl.other"), w("trl.mine")] : [w("trl.mine"), w("trl.other")]; }
    function bare(x) { return String(x).replace(/[.!?\s\u00a0]+$/, ""); }
    return { done: function (e) { var d = ways(); return e.type === "translate.done" && !!e.out && e.from === d[0] && e.to === d[1] && same(bare(e.text), bare(w(key))); },
      fail: wrong ? function (e) { return e.type === "translate.done" && same(bare(e.text), bare(w(wrong))) ? why : null; } : undefined,
      hint: inTr(function (a) {
        var d = ways();
        if (a.tab !== "text") return "translate-tab:text";
        if (a.picking) return "tr-" + a.picking + ":" + d[a.picking === "from" ? 0 : 1];
        if (a.from === d[1] && a.to === d[0]) return "tr-swap";
        if (a.from !== d[0]) return "tr-from";
        if (a.to !== d[1]) return "tr-to";
        return same(a.text, w(key)) ? "tr-go" : putIn("tr-text", key);
      }) };
  }
  var FIFTEEN = translator({ text: "p_heard" }), SIGN = translator({ tab: "camera" }), NAIL = translator({ text: "p_nail" });
  var heardIt = { done: function (e) { return e.type === "translate.heard"; }, hint: inTr(function (a) { return a.tab !== "speak" || a.listening ? "translate-tab:speak" : "tr-mic"; }) };
  var fixHeard = translates("trl.p_chairs", false, "trl.p_heard", "trl.why_fix");
  var readSign = { done: function (e) { return e.type === "translate.camera" && e.on; }, hint: inTr(function (a) { return a.tab !== "camera" ? "translate-tab:camera" : "tr-shutter"; }) };
  var saveLang = { done: function (e) { return e.type === "translate.save" && e.id === w("trl.other"); }, hint: inTr(function (a) { return a.tab !== "langs" ? "translate-tab:langs" : "tr-save:" + w("trl.other"); }) };
  var thereAndBack = { done: translates("trl.o_nail", true).done, hint: inTr(function (a) {
    if (a.tab !== "text") return "translate-tab:text";
    if (a.picking) return "tr-" + a.picking;
    if (a.from === w("trl.other")) return same(a.text, w("trl.o_nail")) ? "tr-go" : "tr-swap";
    return !same(a.text, w("trl.p_nail")) ? putIn("tr-text", "trl.p_nail") : a.out ? "tr-swap" : "tr-go";
  }) };
  var TRANSLATION = {
    id: "translation", group: "software", device: "either", next: "office-basics",
    steps: [
      { learn: "trl.learn_1", scenario: translator({ from: "es", to: "pt" }), tasks: [
        taskOf("trl.try_bus", translates("trl.p_bus")),
        taskOf("trl.try_reply", translates("trl.o_reply", true), translator({ text: "o_reply" }))] },
      { learn: "trl.learn_2", scenario: translator({}), tasks: [
        taskOf("trl.try_mic", heardIt),
        taskOf("trl.try_fix", fixHeard, FIFTEEN)] },
      { learn: "trl.learn_3", scenario: SIGN, tasks: [
        taskOf("trl.try_sign", readSign),
        options("trl.try_swim", "trl.a_", ["swim_ok", "swim_no"], "swim_no", "trl.why_swim")] },
      { learn: "trl.learn_4", scenario: translator({}), tasks: [
        taskOf("trl.try_save", saveLang),
        taskOf("trl.try_offline", translates("trl.p_price"), translator({ offline: true, saved: true }))] },
      { learn: "trl.learn_5", scenario: NAIL, tasks: [
        taskOf("trl.try_back", thereAndBack),
        taskOf("trl.try_clear", translates("trl.p_metal")),
        options("trl.try_medicine", "trl.a_", ["give", "twice", "ask"], "ask", "trl.why_medicine")] }
    ],
    check: [
      taskOf("trl.try_bus", translates("trl.p_bus"), translator({ from: "pt", to: "es" })),
      options("trl.check_write", "trl.a_", ["slang", "short"], "short", "trl.why_write"),
      taskOf("trl.try_fix", fixHeard, FIFTEEN),
      taskOf("trl.try_sign", readSign, SIGN),
      taskOf("trl.try_save", saveLang, translator({})),
      taskOf("trl.try_back", thereAndBack, NAIL),
      options("trl.try_medicine", "trl.a_", ["twice", "ask", "give"], "ask", "trl.why_medicine"),
      options("trl.check_contract", "trl.a_", ["translate_sign", "someone"], "someone", "trl.why_contract")
    ]
  };

  // ------------------------------------------------------------------ Office basics
  // Faya Writer, Faya Sheets, and Faya Slides together: a school fair's letter, costs, and talk.

  function fairLetter(t, extra) {
    return "<h1>" + esc(t("ob.l_title")) + "</h1><p>" + esc(t("ob.l_1")) + "</p><p>" + esc(t("ob.l_2")) + "</p>" + (extra || "");
  }
  function fairCosts(t) {
    var c = {}, rows = [["c_thing", "c_price"], ["c_food", 90], ["c_music", 40], ["c_chairs", 25], ["c_total", "=SUM(B2:B4)"]];
    rows.forEach(function (r, i) { c["A" + (i + 1)] = { raw: t("ob." + r[0]), bold: !i || i === 4 }; c["B" + (i + 1)] = { raw: typeof r[1] === "number" || r[1].charAt(0) === "=" ? String(r[1]) : t("ob." + r[1]), bold: !i || i === 4 }; });
    return c;
  }
  // o: { open: [windows], letter: more of the letter, buttons: Copy and Paste in the toolbars }.
  function fairPc(o) {
    o = o || {};
    return function (t) {
      var c = computer(t, { icons: ["files", "writer", "sheets", "slides", "browser", "settings", "bin"] }), d = {};
      d[t("ob.f_letter") + ".docx"] = { type: "doc", format: "docx", html: fairLetter(t, o.letter && o.letter(t)), text: "" };
      d[t("ob.f_costs") + ".xlsx"] = { type: "doc", format: "xlsx", cells: fairCosts(t) };
      d[t("ob.f_talk") + ".pptx"] = { type: "doc", format: "pptx", deck: { slides: [{ layout: "title", title: t("ob.l_title"), sub: "", body: [] }] } };
      c.files.Documents = d;
      if (o.buttons) c.copyButtons = true;
      if (o.open) c.open = o.open.map(function (x) { return { app: x[0], args: { path: "Documents/" + t("ob." + x[1]) + x[2] }, max: !!x[3] }; });
      return c;
    };
  }
  var FAIR = fairPc(), FAIR_LETTER = fairPc({ open: [["writer", "f_letter", ".docx"]] });
  var FAIR_BOTH = fairPc({ buttons: true, letter: function (t) { return "<p>" + esc(t("ob.l_cost")) + "</p><p><br></p>"; }, open: [["writer", "f_letter", ".docx"], ["sheets", "f_costs", ".xlsx"]] });
  function rightProgram(id, why) {
    return { judge: true, done: function (e) { return e.type === "app.open" && e.app === id; },
      fail: function (e) { return e.type === "app.open" && e.app !== id && ["writer", "sheets", "slides"].indexOf(e.app) >= 0 ? why : null; },
      hint: function (s) { return s.dialog ? "dialog:cancel" : s.apps && s.apps[id] ? null : s.menu ? "menu-app:" + id : s.windows.length ? closeAll(s) : { target: "icon:" + id, action: "double" }; } };
  }
  function fairFile(key, ext) { return "Documents/" + w("ob." + key) + ext; }
  function openFromFiles(app, name) {       // name(): the file's own name, in Documents
    return { done: function (e) { return /\.open$/.test(e.type) && e.path === "Documents/" + name(); },
      hint: function (s) { var a = s.apps && s.apps[app]; return a && a.path === "Documents/" + name() ? null : goPc("Documents", function () { return { target: "item:" + name(), action: "double" }; })(s); } };
  }
  function letterName() { return w("ob.f_letter") + ".docx"; }
  var openCosts = openFromFiles("sheets", function () { return w("ob.f_costs") + ".xlsx"; }), openLetter = openFromFiles("writer", letterName);
  var openInWriter = { done: function (e) { return e.type === "writer.open" && e.path === "Documents/" + letterName(); },
    hint: inWriter(function (s, wr) { return wr.panel === "open" ? "w-open:Documents/" + letterName() : noPanel(wr, "file") || (wr.menu === "file" ? "w-open" : "w-file"); }) };
  function fairLines() { return [w("ob.l_title"), w("ob.l_1"), w("ob.l_2")]; }
  var saveAgain = { done: function (e) { return e.type === "writer.save" && !e.as && /\.docx$/.test(e.path); }, hint: inWriter(function (s, wr) { return noPanel(wr, "file") || (wr.menu === "file" ? "w-save" : "w-file"); }) };
  function secondLetter(key) {
    return judged({ done: function (e) { return e.type === "writer.save" && e.path === fairFile(key, "." + e.format) && e.format !== "pdf"; }, fail: function (e) { return e.type === "writer.save" ? "ob.why_save_as" : null; },
      hint: saveHint(function () { return w("ob." + key); }, "docx", "w-save-as") });
  }
  var copyTotal = judged({ done: function (e) { return e.type === "sheet.copy" && e.range === "B5"; }, fail: function (e) { return e.type === "sheet.copy" ? "ob.why_copy" : null; }, hint: onCell("B5", function () { return "s-copy"; }) });
  var pasteTotal = { done: function (e) { return e.type === "writer.paste" && /155/.test(e.text); }, hint: inWriter(function (s, wr) { return noPanel(wr) || "w-paste"; }) };
  var undoPaste = { done: function (e, s) { var wr = writerOf(s); return e.type === "writer.undo" && !!wr && allText(wr).indexOf("155") < 0; }, hint: inWriter(function (s, wr) { return noPanel(wr) || "w-undo"; }) };

  var OFFICE_BASICS = {
    id: "office-basics", group: "office", device: "desktop", next: "writing-a-document",
    steps: [
      { learn: "ob.learn_1", scenario: FAIR, tasks: [
        taskOf("ob.try_letter", rightProgram("writer", "ob.why_letter")),
        taskOf("ob.try_costs", rightProgram("sheets", "ob.why_costs"), FAIR)] },
      { learn: "ob.learn_2", scenario: FAIR, tasks: [
        taskOf("ob.try_open_files", openCosts),
        options("ob.try_which", "ob.a_", ["guess", "type"], "type", "ob.why_which"),
        taskOf("ob.try_open_program", openInWriter, FAIR)] },
      { learn: "ob.learn_3", scenario: FAIR_LETTER, tasks: [
        { say: "ob.try_add", done: linesAre(function () { return fairLines().concat([w("ob.l_3")]); }), hint: typeLines(function () { return fairLines().concat([w("ob.l_3")]); }) },
        taskOf("ob.try_save", saveAgain),
        taskOf("ob.try_save_as", secondLetter("f_teachers"))] },
      { learn: "ob.learn_4", scenario: FAIR_LETTER, tasks: [
        { say: "ob.try_pdf", done: function (e) { return e.type === "writer.save" && e.format === "pdf"; }, hint: saveHint(function () { return w("ob.f_letter"); }, "pdf", "w-export") },
        options("ob.try_next_week", "wd.a_", ["pdf", "docx"], "docx", "ob.why_next_week")] },
      { learn: "ob.learn_5", scenario: FAIR_BOTH, tasks: [
        taskOf("ob.try_copy", copyTotal),
        taskOf("ob.try_paste", pasteTotal),
        taskOf("ob.try_undo", undoPaste)] }
    ],
    check: [
      taskOf("ob.check_talk", rightProgram("slides", "ob.why_talk"), FAIR),
      options("ob.check_ods", "ob.a_", ["letter", "sheet", "slides"], "sheet", "ob.why_ods"),
      taskOf("ob.check_open", openLetter, FAIR),
      taskOf("ob.check_save_as", secondLetter("f_helpers"), FAIR_LETTER),
      options("ob.check_send", "wd.a_", ["docx", "pdf"], "pdf", "ob.why_send"),
      taskOf("ob.try_copy", copyTotal, FAIR_BOTH),
      taskOf("ob.try_paste", pasteTotal),
      options("ob.check_mistake", "ob.a_", ["undo", "again", "trash"], "undo", "ob.why_mistake")
    ]
  };

  // Opening and saving again, in the first lessons of the other two programs.
  function sheetFile() { return w("ss.save_name") + ".xlsx"; }
  function savedSheet(t) { var c = sheetPc()(t); c.files.Documents[t("ss.save_name") + ".xlsx"] = { type: "doc", format: "xlsx", cells: shopCells(t) }; return c; }
  var openSheet = openFromFiles("sheets", sheetFile);
  var sheetAgain = { done: function (e, s) { var sh = sheetsOf(s); return e.type === "sheet.save" && !e.as && !!sh && !!sh.cells.B3 && sh.cells.B3.value === 10; },
    hint: function (s) { var sh = sheetsOf(s); return sh && sh.cells.B3 && sh.cells.B3.value === 10 ? inSheets(function (s, sh) { return sh.menu === "file" ? "s-save" : sh.menu ? "s-" + sh.menu : "s-file"; })(s) : typeCell("B3", "10")(s); } };
  var sheetPdf = { done: function (e) { return e.type === "sheet.save" && e.format === "pdf"; }, hint: (function () {
    var x = function (s, sh) { return sh.panel === "save" ? sh.saving.name !== w("ss.save_name") ? { target: "s-save-name", action: "type", text: w("ss.save_name") } : "s-save-ok" : sh.menu === "file" ? "s-export" : sh.menu ? "s-" + sh.menu : "s-file"; };
    x.keep = "save"; return inSheets(x);
  })() };
  SHEET_BASICS.steps.push({ learn: "ss.learn_5", scenario: savedSheet, tasks: [
    taskOf("ss.try_open_file", openSheet), taskOf("ss.try_save_again", sheetAgain), taskOf("ss.try_pdf", sheetPdf)] });
  SHEET_BASICS.check.push(taskOf("ss.try_pdf", sheetPdf, shopSheet));
  function slidesFile() { return d_("file") + ".pptx"; }
  function savedSlides(t) { var c = slidesPc()(t); c.files.Documents[t("ms.d_file") + ".pptx"] = { type: "doc", format: "pptx", deck: { slides: [SLIDE.first(t), SLIDE.why(t), SLIDE.grow(t)] } }; return c; }
  var slidesAgain = { done: function (e, s) { var sl = slidesOf(s); return e.type === "slides.save" && !e.as && !!sl && sl.count >= 4; },
    hint: function (s) { var sl = slidesOf(s); return sl && sl.count < 4 ? inSlides(function () { return "p-add"; })(s) : inSlides(slidesMenu("file", "p-save"), "file")(s); } };
  MAKING_SLIDES.steps.push({ learn: "ms.learn_5", scenario: savedSlides, tasks: [
    taskOf("ms.try_open_file", openFromFiles("slides", slidesFile)), taskOf("ms.try_save_again", slidesAgain)] });
  var openSlides = slidesPc(function (t) { return [SLIDE.first(t), SLIDE.why(t), SLIDE.grow(t)]; });
  var allImages = judged({ done: function (e) { return e.type === "slides.images" && e.all && e.format === "png"; }, fail: function (e) { return e.type === "slides.images" ? "ms.why_images" : null; },
    hint: function (s) {
      var sl = slidesOf(s);
      if (sl && sl.panel === "save" && !sl.menu && /^(png|jpg)$/.test(sl.saving.format)) return inSlides(function (s, sl) {
        return sl.saving.format !== "png" ? "p-type:png" : !sl.saving.all ? "p-which:all" : !same(sl.saving.name, d_("file")) ? { target: "p-save-name", action: "type", text: d_("file") } : "p-save-ok";
      }, "save")(s);
      return inSlides(slidesMenu("file", "p-images"), "file")(s);
    } });
  MAKING_SLIDES.steps.push({ learn: "ms.learn_6", scenario: openSlides, tasks: [
    taskOf("ms.try_pdf", { done: function (e) { return e.type === "slides.save" && e.format === "pdf"; }, hint: slidesSave("pdf").hint }),
    taskOf("ms.try_images", allImages),
    options("ms.try_which", "ms.a_", ["whole_pptx", "one_png"], "one_png", "ms.why_which")] });
  MAKING_SLIDES.check.push(taskOf("ms.check_images", allImages, openSlides));

  window.EMBER_LESSONS = window.EMBER_LESSONS.concat([WHAT_SOFTWARE_IS, OPEN_SOURCE, CHOOSING_APPS, FILE_TYPES, UPDATES, CALCULATOR, PLANNING, MAPS_LESSON, TRANSLATION, DOWNLOADING, ACCOUNTS, PASSWORD_MANAGERS, TWO_STEP, EMAIL, ONLINE_FORMS, SHOPPING, CLOUD_LESSON, VIDEO_CALLS, SOCIAL_MEDIA, ACCOUNT_THEFT, REAL_SITE, FAKE_APPS, VIRUSES, IS_IT_TRUE, OTHERS_WORK, AI_CHATBOTS, PRIVACY, WELLBEING, OFFICE_BASICS]);
})();
