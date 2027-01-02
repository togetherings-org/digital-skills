# Edugame Devices

Pretend devices for lessons: a phone that works like most Android phones, a computer (a desktop or a laptop)
that works like most computers, and a workbench for hardware (cables, plugs, a SIM tray, and a computer's parts). Plain JavaScript and CSS, no
libraries, nothing loaded from other servers, so it works offline, in Kolibri's sandboxed frame, and on old
phones. It lives in Ember Digital Skills for now, and will move to a repository of its own (`edugame-devices`) when a
second game uses it. Nothing here knows about the lessons.

Version 0.6.0 (`EdugameDevices.version`). MIT licence; the icons are our own.

## Using it

```html
<link rel="stylesheet" href="devices/phone.css">
<div id="phone" style="width: 21rem; height: 40rem"></div>
<script src="devices/icons.js"></script>          <!-- first: icons, EdugameDevices.h, and the version -->
<script src="devices/keyboard.js"></script>       <!-- text boxes and the on-screen keyboard -->
<script src="devices/phone.js"></script>
<script src="devices/apps/messages.js"></script>   <!-- the apps the lesson needs -->
<script src="devices/apps/dialer.js"></script>     <!-- Phone: calls, contacts, codes, and Emergency call -->
<script src="devices/web.js"></script>            <!-- for real web pages in Browser -->
<script src="devices/search.js"></script>         <!-- Faya Search, after web.js -->
<script src="devices/apps/browser.js"></script>
<script src="devices/apps/settings.js"></script>
<script src="devices/apps/pay.js"></script>
<script src="devices/apps/installer.js"></script>  <!-- installed apps, permissions, and install files: with store.js or share.js -->
<script src="devices/apps/store.js"></script>      <!-- Faya Store -->
<script src="devices/apps/share.js"></script>      <!-- Faya Send -->
<script src="devices/apps/chat.js"></script>       <!-- FayaChat -->
<script src="devices/apps/camera.js"></script>     <!-- Camera -->
<script src="devices/apps/sensors.js"></script>    <!-- Sensors -->
```

```js
var phone = EdugameDevices.phone(document.getElementById("phone"), { t: EduGame.t, scenario: { pin: "2580" } });
phone.on(function (event, state) {
  if (event.type === "app.open" && event.app === "messages") { /* the learner opened Messages */ }
});
phone.highlight(function (state) { return state.locked ? "lock" : "app:messages"; });   // "Show me"
phone.reset(scenario);      // start again, with another scenario
```

The phone fills the element it's put in: give that a width and a height (about 1 by 2). Sizes are in rem.

| Method | Does |
| --- | --- |
| `on(fn)`, `off(fn)` | `fn(event, state)` after everything that happens |
| `state()` | `{ locked, pinPad, pinEntered, view, app, shade, recents, settings, dialog, appState }`; `view` is `lock`, `home`, `drawer`, `recents` or `app` |
| `reset(scenario)` | a fresh phone |
| `highlight(target or fn)` | a pulsing ring round `[data-target=...]`; a function gets the state after every change. `null` takes it away |
| `open(app, args)`, `press("back" / "home" / "recent")`, `set(key, value)` | for setting up a task |
| `refresh()` | draws everything again, after the language changes |

## Scenarios

What's on the phone. Everything is optional; the words in it are already in the learner's language.

```js
{
  pin: "2580", locked: true, time: "09:41", date: "Monday 14 June", battery: 78,
  network: "Faya Mobile", wifiName: "Faya Home", deviceName: "Faya A1",
  settings: { wifi: false, data: true, airplane: false, torch: false, dark: false },
  dock: ["phone", "messages", "browser", "camera"],
  home: ["clock", "gallery", "settings", "store", "pay", "plenty-heaps", "bobo-na-mi"],
  only: [...],                                   // the apps in All apps (default: every app loaded)
  notifications: [{ id, app, title, text, open: { thread: "aminata" } }],
  recents: ["browser"],                          // apps already open (the first is the latest)
  open: { app: "messages", args: { thread: "aminata" } },   // start in an app (unlocked phones only)
  messages: { threads: [{ id, name, unread, messages: [{ me, text, time, link: { label, url } }] }] },
  browser: { bookmarks: [url], pages: { url: { title, secure, blocks: [{ h }, { p }, { note }, { warn },
             { link, to }, { button, id, to }, { field, id, secret }] } } },
           // or, with no pages, real web pages from opts.web: { home, insecure, start, shortcuts } (below)
  pay: { balance: "KL 412", items: [{ text, amount, time }] },
  storage: { internal: { total: 32768, system: 12800, files: { DCIM: { Camera: { "IMG_0412.jpg": { type: "image", size: 3.4 } } } } },
             sd: { total: 32768, files: { Music: {} } } },      // sizes in MB; leave sd out for no SD card
  networks: [{ name: "Faya Home", internet: true }, { name: "School library", internet: false, local: ["box.lan"] }],
  wifiName: "Faya Home", signal: true, gen: "4G", hotspotName: "Aminata's phone",
  dataUsage: { used: 2900, bundle: 3072, apps: [["Faya Video", 2150], ["FayaChat", 310]] },  // MB
  keyboard: true,                                // Messages' reply box uses the on-screen keyboard
  messages: { threads: [...], draft: { mum: "See you on Mondya" } },   // text already in a reply box
  search: { ads: [{ title, url, description, words: ["malaria", "cure"] }],     // Faya Search's ads, and
            also: [{ title, url, description, words }] }                         // results that aren't real pages
}
```

With `networks`, the phone knows what it can reach (`EdugameDevices.net`): a Wi-Fi network with the internet, or
mobile data (when it's on, and `signal` isn't false), reaches websites; a local address (`box.lan`, `192.168.x.x`)
opens only on the network that has it in `local` (or as its `router`). The Browser shows "No internet" or "This site
can't be reached" for the rest. Settings > Network and internet lists the networks (tap to join) and has Hotspot
(it turns Wi-Fi off, as phones do). Without `networks`, every page opens. `state().network` is `{ wifi, internet }`.

The phone's storage (`devices/apps/files.js`) is one for all its apps: Files shows and changes it, and Settings >
Storage shows how full it is and ejects the SD card. A file is `{ type: "image" | "video" | "audio" | "doc" | "apk",
size }`, a folder an object of them; paths start with their storage (`internal/Download/Song.mp3`, `sd/Movies`).
`state().storage` is `{ internal: { total, used, free, paths }, sd: ..., trash: [names] }`, and Files' own state is
`{ view: "home" | "folder" | "category" | "trash" | "pick", path, category, selected, picking, pickPath, renaming }`.
In Files, a tap opens and touch and hold (or a right-click) selects; Move and Copy ask where, a folder at a time.

### The keyboard

`EdugameDevices.textBox(o)` is a box to write in with a caret and a selection (not an `<input>`, so the pretend
keyboard, and not the device's own, types in it; a real keyboard types in it too). `EdugameDevices.phoneKeyboard`
is the phone's on-screen keyboard, like Gboard: letters, Shift (once, and twice for Caps lock), `?123` and `=\<`
for numbers and symbols, touch and hold for accents (`devices.kb.more`), suggestions from `devices.kb.words`,
autocorrect from `devices.kb.fixes` (tap the typed word, or Delete straight after, to undo it), and sliding along
the space bar to move the cursor. In a box, a tap moves the cursor and touch and hold selects a word and shows Cut,
Copy, Paste, and Select all. Apps get one with `ctx.textBox(o)`, and copy with `ctx.copy(text)`;
`state().keyboard` is `{ open, page, shift, popup, suggestions, box: { text, caret, selection, menu } }` and
`state().clipboard` what was copied. A box with `numeric: true` gets a number pad (0 to 9, * and #), as phones
show for a number; `ctx.hideKeyboard()` puts the keyboard away.

### Settings

Settings has Display (dark theme, brightness, text size, screen timeout), Sound and vibration (Sound, Vibrate, or
Silent; ring, media, and alarm volumes; Do not disturb), Battery (Battery saver), and Accessibility (TalkBack,
magnification, live caption, mono audio, touch and hold delay). Text size and brightness change the whole screen. With TalkBack on, a tap picks
something and reads it out (in a bar at the bottom), and a double tap uses it; with magnification on, three taps
zoom in and out (`magnify.zoom` `{on}`).

### Phone (calls, contacts, and codes)

`devices/apps/dialer.js` is the Phone app: Keypad, Recents, and Contacts (add one, Call, Message), calls (Answer,
Decline, Mute, Speaker, End; a call is answered after a moment unless its number is in `noAnswer`), and codes.

```js
phone: {
  sims: [{ carrier: "Faya Mobile", number: "555 0100", known: true,       // known: false makes About phone say Unknown
           codes: { "*555#": { id: "main", text: "Faya Mobile\n1. My balance", reply: { "1": { id: "balance", text: "..." } } },
                    "*555*{n}#": { id: "card", text: "Card {1} loaded" } },
           names: { "5550193": "Ama B." } },                               // {name3}: the name for answer 3's number
         { carrier: "Faya Telecom", number: "555 0177", codes: {} }],     // two SIMs: it asks which to use
  imei: ["35 291207 412836 4", "35 291207 412837 2"],
  contacts: [{ id: "mum", name: "Mum", number: "555 0142" }],
  calls: [{ number: "555 0168", type: "missed", time: "09:38" }],         // Recents, newest first
  noAnswer: [], forwarding: null, emergency: [], emergencyContacts: ["mum"]
}
```

A number that starts with * or # and ends with # is a code. The phone answers its own standard codes, the same on
every GSM network: `*#06#` (the IMEI, at once), `*#21#` (is call forwarding on?), `**21*number#` (forward calls), `**04*old*new*new#` (change the SIM's PIN),
and `##21#` or `##002#` (stop). Other codes go to the chosen SIM's carrier: a menu of nodes `{ id, text, reply,
any }`, answered on a number pad; a node with neither `reply` nor `any` ends it. An unknown code says "Connection
problem or invalid MMI code", as Android does. Menus here never close by themselves.

The lock screen has **Emergency call**: the Phone app's emergency dialer over the lock screen (only 112, 911, and
`emergency` numbers), with Emergency information (the emergency contacts, to call without unlocking). Settings has
Safety and emergency, where emergency contacts are added, and About phone shows each SIM's number. In Messages, a
thread with a `number`, or a contact's name, has a Call button.

### Installed apps, Faya Store, and Faya Send

`devices/apps/installer.js` keeps the apps that can be installed and uninstalled, `devices/apps/store.js` is the store,
and `devices/apps/share.js` sends and receives apps between phones. A lesson makes up the apps (or one list for several
lessons), in the learner's language:

```js
store: {
  apps: [{ id: "scan", name: "Faya Scan", icon: "scan", color: "#00695c", size: 15,           // MB
           maker: "Faya Apps", about: "Scan QR codes.", words: "qr code reader",               // words: search finds them too
           rating: 4.5, ratings: 5100, downloads: 500000, reviews: [{ name: "Awa", stars: 5, text: "Quick." }],
           ads: "An advert's words", buys: true, openSource: true, price: "KL 20", hidden: true,   // all optional
           permissions: ["camera"],              // camera, microphone, location, contacts, sms, phone, files, notifications
           asks: ["camera"],                     // asked as it first opens
           page: { text: "Point the camera at a code.",                                        // what it opens to
                   actions: [{ id: "scan", label: "Scan a code", needs: "camera", yes: "Looking ...", no: "No camera." }] } }],
  sponsored: [{ app: "bright-light", words: "flashlight torch" }],       // an Ad above the results, for those words
  askAbove: 20                                                          // MB: ask before using mobile data
},
packages: [{ id: "pay-bonus", name: "Faya Money Bonus", icon: "wallet", size: 6 }],      // apps the store doesn't have
installed: ["scan", { id: "light", data: 300, permissions: { contacts: "allow" }, update: 12 }],
sources: ["files"],                                                     // apps allowed to install unknown apps
storage: { internal: { ..., files: { Download: { "scan.apk": { type: "apk", size: 15, app: "scan" },
             "half.apk": { type: "apk", size: 7, app: "scan", broken: true },          // not whole: it won't install
             "bonus.apk": { type: "apk", size: 6, app: "pay-bonus", harmful: "It reads your messages." } } } } },
share: { phones: [{ id: "ama", name: "Ama's phone" }], files: ["internal/Download/Song.mp3"],
         incoming: { from: "ama", name: "scan.apk", file: { type: "apk", size: 15, app: "scan" } } },
home: ["store", "share", "files", "settings", "scan"]                  // Faya Send and FayaChat are only where home or dock has them
```

- An app listed in `store.apps` or `packages` is on the phone **only once it's installed**, even one of the devices' own
  (`plenty-heaps`). Any other id opens to its `page`. Installing puts its icon on the home screen.
- **Installing from the store** can be stopped: no internet, not enough space (`size` and `data` count in the
  storage), or a question before a big download on mobile data. A download takes about a second, and can be canceled.
- **An install file** (from Files, Faya Send, or a FayaChat message's `file`) first needs its app to be allowed
  (Settings › Apps › Install unknown apps; the phone comes back to it by itself), then asks. For look-alikes (Fake apps),
  make a second app with nearly the same `name` and `icon`, and another `maker`, `downloads`, and `reviews`.
- **Permissions** are `ask`, `allow`, or `deny`; "Only this time" stays `ask`. Settings › Apps shows and changes them.
- `state().installed` is `{ id: { from, space, permissions, update } }`; `state().dialogKind` names the open question
  (the list is in installer.js), so a hint can answer it: `dialog:cancel`, `ok`, `anyway`, `free`, `settings`,
  `install`, `open`, `uninstall`, `allow`, `once`, or `deny`.

| Event | Details |
| --- | --- |
| `store.search` `{words, found}`, `store.open` `{id}`, `store.mine` | Faya Store |
| `install.start` `{app, size, wifi}`, `install.stopped` `{app, why}`, `install.cancel`, `app.install` `{app, from}`, `app.update`, `app.uninstall` `{app, from, size}` | `why`: `no-space` or `offline`; `from`: `store`, `files`, `share`, `chat` (uninstalling: `icon`, `store`, `settings`) |
| `package.open` `{app, source}`, `package.stopped` `{app, why}`, `package.cancel`, `source.allow` `{source, value}` | install files; `why`: `source`, `broken`, `harmful`, or `no-space` |
| `permission.ask` `{app, permission}`, `permission.set` `{app, permission, value, from}`, `app.do` `{app, action, ok}`, `icon.menu` `{app}` | an app's questions and buttons |
| `share.open` `{view}`, `share.accept` `{name, path, from}`, `share.refuse`, `share.send` `{to, id, path}`, `file.add` `{path, size}` | Faya Send |

Targets: `store-search`, `store-go`, `store-app:<id>`, `store-tab:<home|mine>`, `store-state` (always on an app's page),
`store-install`, `store-cancel`, `store-open`, `store-update`, `store-uninstall`; `icon:info`, `icon:uninstall`; in
Settings `settings-app:<id>`, `app-open`, `app-uninstall`, `perm:<permission>`, `unknown-apps`, `source:<app>`;
`do:<action>` in an app; `share-send`, `share-receive`, `share-accept`, `share-refuse`, `share-install:<n>`,
`share-pick:<app or file>`, `share-phone:<id>`.

### Split screen, side buttons, and things that go wrong

- **Split screen**: in Recent apps, an app's icon (`card-menu:<app>`) has App info and Split screen (`card:split`); the
  second app is chosen from all apps. `state().split` is `{ top, bottom }`, and `split-close:<top|bottom>` closes one.
- **Quick settings** are `scenario.tiles` (default: `wifi`, `data`, `airplane`, `torch`, `dark`); `tiles-edit` adds
  (`tile-add:<key>`) and takes out (`tile-remove:<key>`) these and `hotspot`, `batterySaver`, and `dnd`, until
  `tiles-done`. Beside it, `power-menu`.
- **`buttons: true`** puts `volume-up`, `volume-down`, and `power` on the phone's side. Power locks the phone; two quick
  presses open what `settings.doublePower` says (`camera`, `torch`, or `off`; Settings › Gestures); holding it opens the
  power menu (`power:restart`, `power:off`). A restart closes every app, and ends locked.
- **`frozen: ["browser"]`**: an app that doesn't answer. A tap on it (`frozen`) offers Wait or Close app (`dialog:wait`,
  `dialog:close`); closing it, from there or from Recent apps, or restarting makes it work again.
- **`dataFirst: true`** (with `networks`): on a Wi-Fi with no internet and mobile data on, local addresses can't be
  reached, as on many phones.
- **Camera** (`devices/apps/camera.js`): `camera-shutter` saves a photo in DCIM › Camera, or says the phone is full
  (`state().dialogKind` `camera-full`: `dialog:ok`, or `dialog:files`). With `camera: { sees: [{ id, name, label, qr: { address } or
  { wifi } }] }` it can be pointed at QR codes (`see:<id>`, `qr-open`; `qr.seen` and `qr.open` `{id, address, wifi}`).
- **Sensors** (`devices/apps/sensors.js`, when `home` has `sensors`): a page for each part (`part:<name>`; its header lists the rest).
- **Privacy** and **Security** in Settings (`privacy: true`, `security: true`): `perm-kind:<permission>` and `perm-app:<app>`; `finger-add`
  and `finger-touch`, then `lock-finger` on the lock screen, which a restart takes away until the PIN is typed.
- **An app using the microphone, camera, or location** (`using: [{ app, permission }]`): a green sign at the top while it's allowed to,
  and `using:<app>` in the notification panel (`using.open`), which opens the app's page in Settings.

Events: `card.menu` `{app}`, `split.start` `{app}`, `split.open` `{top, bottom}`, `split.close` `{app, kept}`,
`tiles.edit`, `tiles.change` `{key, added}`, `tiles.done`, `volume.press` `{up}`, `power.double` `{opens}`, `lock`,
`power.menu`, `phone.restart`, `phone.started`, `phone.off`, `app.frozen` `{app}`, `camera.photo` `{path}`, `camera.full`.

### FayaChat

`devices/apps/chat.js` is a chat app like the ones most people use: chats, groups, ticks, voice notes (hold the
microphone, or tap it and then Send), photos, forwarding (touch and hold a message, or Enter on it), muting, leaving,
and blocking. A message sent without the internet waits, and goes once the phone is connected. Its scenario
(`chat: { chats, contacts, photos }`), events, state, and targets are at the top of the file.

### Faya Search

`EdugameDevices.search` is a made-up search engine at `search.faya`, for both browsers: words typed in the address
bar (not an address) search it. It searches `opts.web.searchIndex()` (`[{ url, title, description, text }]`; Faya
Digital Skills makes `web/<language>/_search.json` from its real pages), with the scenario's `search.ads` (marked
Ad) and `search.also`. It understands "quotes", `-word`, and `site:host`, and suggests a spelling (Did you mean).

## Events

| Event | Details |
| --- | --- |
| `lock.swipe`, `pin.wrong`, `unlock` | the lock screen |
| `nav.back`, `nav.home`, `nav.recent` | the three buttons (`ignored: true` while locked) |
| `shade.open`, `shade.close`, `notification.tap` `{id, app}` | the notification panel |
| `drawer.open`, `app.open` `{app, from}`, `app.close` `{app}`, `recents.clear` | apps; `from` is `home`, `recents`, `notification` or `setup` |
| `setting.change` `{key, value, from}` | `from` is `tile` (quick settings) or `settings` |
| `message.open`, `message.send` `{text}`, `message.delete` `{thread}`, `link.tap` `{url}` | Messages |
| `page.open` `{url, found}`, `page.type` `{url, id}`, `page.button` `{url, id, filled}` | Browser, with made-up pages (with real ones: as the computer's browser, below, and `tabs.open`, `menu.open`, `link.menu` `{url}`) |
| `settings.page` `{page}`, `pay.open` | Settings, Faya Money |
| `wifi.connect` `{name, internet}`, and `page.open` `{offline}` (`offline`, `no-internet`, or `not-here`) | networks |
| `dial.key` `{key}`, `call.start` `{number, name, sim, emergency}`, `call.ring`, `call.answer` `{number, by}`, `call.decline`, `call.end` `{number, talked}`, `sim.choose` `{sim}`, `contact.open` `{id}`, `contact.add` `{name, number}`, `ussd.start` `{code, sim}`, `ussd.node` `{code, id, answers}`, `ussd.reply` `{text}`, `ussd.end` `{id, invalid, cancelled}`, `mmi` `{code, kind, forwarding}`, `emergency.open`, `emergency.info`, `emergency.contact` `{id}`, `thread.call` `{thread}` | Phone, Emergency call, and calling from Messages |
| `kb.key` `{key}`, `kb.shift` `{shift}`, `kb.page`, `kb.accent`, `kb.suggestion` `{word}`, `kb.autocorrect` `{from, to}`, `kb.undo`, `kb.cursor`, `text.input` `{text}`, `text.select`, `text.copy` `{text}`, `text.cut`, `text.paste` `{text}` | the keyboard and text boxes |
| `talkback.say` `{text}`, `magnify.zoom` `{on}` | Accessibility |
| `files.open` `{path}` (or `{category}`, `{view}`), `file.select`, `file.move` `{from, to}`, `file.copy`, `file.rename`, `file.delete` `{path, size}`, `file.restore`, `trash.empty` `{count, size}`, `sd.eject` | Files, and Settings > Storage |

## Targets

What `highlight` can ring (`data-target`): `lock`, `pin:0` to `pin:9`, `pin:del`, `status-bar`, `nav:back`,
`nav:home`, `nav:recent`, `all-apps`, `app:<id>`, `tile:<setting>`, `note:<id>`, `shade-close`, `card:<app>`,
`close:<app>`, `clear-all`, `app-back`, `thread:<id>`, `thread-delete`, `msg-link`, `reply`, `send`, `dialog:cancel`,
`dialog:delete`, `address`, `bookmark:<url>`, `page-link:<id>`, `page-button:<id>`, `field:<id>`, `settings:<page>`,
`toggle:<setting>`, `balance`; in Files `cat:<download|image|video|audio|doc|apk>`, `storage:<internal|sd>`,
`trash`, `item:<name>`, `select-cancel`, `act:<move|copy|rename|delete>`, `rename`, `rename-ok`, `pick:<storage or
folder>`, `pick:here`, `pick-cancel`, `restore:<name>`, `trash-empty`; in Settings > Storage `sd-eject`; in Settings > Network and internet `wifi:<name>`, `toggle:hotspot`; in Settings > Data
usage `toggle:saver`, `data-used`, `data-app:<name>`; in the Browser `offline`; the keyboard's `key:<key>` (`shift`,
`backspace`, `space`, `enter`, `sym`, `abc`), `accent:<letter>`, `suggestion:<n>`, and in a text box
`<box>:char:<n>`, `<box>:end`, `edit:<cut|copy|paste|select-all>`; in Messages `copy:<n>` and `copy-it`; in
Settings `slider:<setting>`, `choice:<setting>:<value>`, `battery-level`, and the page's title `app-title`; in
Phone `tab:<keypad|recents|contacts>`, `dial:<0-9, *, #>`, `dial-delete`, `dial-call`, `recent:<n>`,
`recent-add:<n>`, `contact:<id>`, `contact-new`, `contact-call`, `contact-message`, `contact-name`, `contact-number`,
`contact-save`, `call-answer`, `call-decline`, `call-mute`, `call-speaker`, `call-end`, `sim:<1|2>`, `sim-cancel`,
`ussd-reply`, `ussd-send`, `ussd-cancel`, `ussd-ok`, `emergency-info`, `emergency-contact:<id>`; the lock screen's
`lock-emergency`; Settings' `emergency-add` and `emergency-pick:<id>`; Messages' `thread-call`.

## Apps

`messages`, `browser`, `settings`, `files`, `pay` (Faya Money), `phone` (Phone), `store` (Faya Store), `share` (Faya Send), `chat` (FayaChat), `camera` (Camera), and
apps that are there to find, open, switch to and close: `gallery`, `clock`, `plenty-heaps`, `bobo-na-mi`. Another game can add its
own:

```js
EdugameDevices.registerApp({
  id: "calculator", name: "devices.app.calculator", icon: "calculator", color: "#3949ab",
  open: function (ctx, args) {
    // ctx: t, h (makes elements), icon, data (scenario.calculator), settings(), set(key, value),
    //      emit(type, details), render(), open(app, args), dialog(text, buttons, more), say(text), scenario, storage,
    //      installer, online()
    var el = ctx.h("div", { "class": "egd-app" }, [ ... ]);
    return { el: el, back: function () { return false; }, show: function (args) {}, redraw: function () {},
             state: function () { return {}; } };
  }
});
```

`back()` returns true when the app went back a step itself (false: the phone goes home).

## Words

The phone asks for its words through `opts.t(key, vars)`, keys starting `devices.`: `devices.phone.*`,
`devices.nav.*`, `devices.tile.*`, `devices.app.*`, `devices.messages.*`, `devices.browser.*`, `devices.settings.*`,
`devices.pay.*`, `devices.kb.*`, `devices.search.*`, `devices.call.*`, `devices.installer.*`, `devices.appstore.*`,
`devices.share.*`, `devices.chat.*`. Ember Digital Skills keeps them in its `lang/*.json`.

## Made up, on purpose

Brands are Faya ones or our own games' (never a real company, bank, or mobile money service), and the system is
"Faya OS". It looks like Android in general, not like any one maker's phone. The buttons are the three-button
navigation: a real phone's edge swipes would leave Kolibri.

## The computer

```html
<link rel="stylesheet" href="devices/desktop.css">
<div id="pc" style="width: 48rem; height: 30rem"></div>
<script src="devices/icons.js"></script>
<script src="devices/desktop-keyboard.js"></script>     <!-- the keyboard, before desktop.js -->
<script src="devices/desktop-session.js"></script>      <!-- locking and accounts, before desktop.js -->
<script src="devices/desktop-desk.js"></script>         <!-- a phone and a USB drive on the desk, before desktop.js -->
<script src="devices/desktop.js"></script>
<script src="devices/apps/desktop-files.js"></script>   <!-- Files and the Bin -->
<script src="devices/apps/desktop-notes.js"></script>   <!-- Notes, Photos, Settings, and games to open -->
<script src="devices/apps/desktop-writer.js"></script>  <!-- Faya Writer, a word processor -->
<script src="devices/apps/desktop-sheets.js"></script>  <!-- Faya Sheets, a spreadsheet -->
<script src="devices/apps/desktop-slides.js"></script>  <!-- Faya Slides, presentations -->
<script src="devices/web.js"></script>                  <!-- before the browser -->
<script src="devices/search.js"></script>               <!-- Faya Search -->
<script src="devices/apps/desktop-browser.js"></script> <!-- the web browser -->
<script src="devices/apps/desktop-print.js"></script>   <!-- printing, and the PDF reader -->
<script src="devices/apps/desktop-programs.js"></script> <!-- Faya Store, installers, and programs -->
```

```js
var pc = EdugameDevices.desktop(document.getElementById("pc"), { t: EduGame.t, scenario: { ... } });
```

It has the same methods as the phone (`on`, `off`, `state`, `reset`, `highlight`, `refresh`, `open`, `set`), and
`fs()`, the pretend files. It looks like computers in general, not one maker's: icons on the desktop, a taskbar
along the bottom with the app menu at its left, and windows with minimise, maximise (restore), and close at the
top right; a window moves by its title bar, and gets bigger or smaller by its edges and corners. Any way of clicking works: a mouse, a touchpad, Enter on the keyboard,
the menu key or Shift+F10 for a right-click, and on a touch screen a double tap to open and touch and hold for a
right-click. Lay it out wider than tall; a window made while the computer is hidden gets its size once it shows.

### Scenarios

```js
{
  time: "10:30",
  icons: ["files", "notes", "settings", "bin"],            // on the desktop
  settings: { background: "blue", dark: false },         // background: blue, green or sunset
  files: { Documents: { "Price list": { type: "text", text: "..." }, Shop: {} }, Pictures: {}, Downloads: {} },
  bin: [{ name: "Letter", from: "Documents", item: { type: "text", text: "..." } }],
  open: [{ app: "files", args: { place: "Documents" }, min: false, max: false }],
  only: [...],                                           // the apps in the app menu (default: all)
  usb: { name: "FAYA USB", files: { "Science notes": { type: "doc" } } },   // a USB drive, plugged in
  user: "aminata",                                       // whose home it is, for paths
  networks: [...], wifiName: "Faya Home", ethernet: false, // as the phone's; the Wi-Fi button is on the taskbar
  dataUsage: { used: 2900, apps: [["Faya Video", 2150]] }  // Settings' Data usage, with Metered connection
}
```

Paths are written as on Faya OS (like Linux): `/home/aminata/Documents/Shop`, and `/media/aminata/FAYA USB` for the
USB drive; Home's folders are named in the learner's language. Files shows the path at the top: click it (or press
Ctrl+L) to type one, with `~` for Home. The USB drive is under Drives in Files' places, with its eject button;
dragging a file to the other drive copies it, as computers do.

A file's type is `text` (Notes opens it), `image` (Photos), or `doc` (nothing here opens it). A folder is an object
with no type. Names are what learners see, so a lesson writes them in the learner's language; `Documents`,
`Pictures`, and `Downloads` keep these names inside, and Files shows them translated.

### Opening files, and updates (both devices)

`devices/apps/software.js` and `devices/software.css` add these to the phone and the computer (load them after both
devices' own apps). Each is off until its scenario field is there.

```js
{
  openWith: { mp3: { apps: ["music", "player"], use: "music" },      // which apps open .mp3, and the default one
              pdf: { apps: ["reader"] } },                           // no default yet: the phone asks
  updates: { system: { version: "Android 15", size: 1240, ready: false },   // MB; ready: already downloaded
             drivers: [{ id: "sound", name: "Sound card", about: "...", size: 42, sound: true }],   // the computer
             checked: false, ended: false },                         // ended: this device gets no more updates
  notice: { title: "...", text: "...", button: "..." }               // the computer: open: [{ app: "notice" }]
}
```

- A file with an extension that isn't in `openWith` has no app to open it, and one for another system (.apk, .exe,
  .msi, .deb, .dmg) says so. Faya Reader (`reader`, on the phone; the computer has its PDF reader, `pdf`), Faya Music (`music`),
  and Faya Player (`player`) are there only when `openWith` names them. A file's `text` shows in Faya Reader.
- Events: `file.open` `{path, with, program}`, `openwith.open` `{path}`, `default.set` `{ext, with}`, `update.check`,
  `update.download` `{network}` (`wifi`, `data`, or `metered`), `update.install` `{id}`, `update.restart`, and
  `notice.press`; the computer's `setting.change` `{key: "showExt"}`.
- State: `openWith` (`{ mp3: "music" }`) and `updates` (`{ checked, system: "found", "ready", or "installed", drivers }`);
  Files' `opening` while it asks which app.
- Targets: `act:open-with`, `open-app:<app>`, `open-once`, `open-always`, `settings:defaults`, `default:<ext>:<app or
  ask>`, and `settings:update` on the phone; `ctx:open-with`, `ctx:extensions`, `dialog:open`, and `settings:updates` on
  the computer; `update-check`, `update-download`, `update-restart`, `update-install:<id>`, and `notice-button`.

### Settings

The computer's Settings has Display (brightness, text and app size: 100, 125, or 150%, night light, dark mode),
Sound (volume and mute; the taskbar's sound button opens them too), Power (screen off, sleep, energy saver), and
Accessibility (a screen reader, which shows what it would say in a bar at the bottom and sends `reader.say`
`{text}`; a magnifier that follows the pointer; high contrast). Targets `slider:<setting>`, `choice:<setting>:<value>`,
`toggle:<setting>`, `sound-button`; `state().soundPanel`.

### Faya Writer (a word processor)

`devices/apps/desktop-writer.js` is a pretend word processor: a real editable page (so the keyboard, selecting,
Ctrl+B, Ctrl+Z and the rest work as everywhere), with File (New, Open, Save, Save as, Export as PDF), Undo, Redo,
paragraph styles (Title, Heading, Normal text), text size in points, Bold, Italic, Underline, text colour, alignment,
bulleted and numbered lists, Spelling, Find and replace, and a word count. A document is
`{ type: "doc", format: "odt" | "docx", html, text }`, saved in Documents with its type at the end of its name; Files
opens it in Faya Writer. Export as PDF saves `{ type: "pdf", pages }` for the PDF reader, and File › Print (or Ctrl+P)
prints, through the print window (both from apps/desktop-print.js), using the app's `printable()`. `pc.open("writer", { path })`, or
`{ html }` for a new document with something in it. `scenario.writer.fixes` (`{ "recieve": "receive" }`) is what
Spelling finds and suggests. `state().apps.writer.paragraphs` gives each paragraph's style, list, alignment, text,
and format (bold, italic, underline when all its letters are; `marks` for the letters that are), for lessons to
check. Events: `writer.change`, `writer.format` `{what, value}`, `writer.save` `{path, format, name, as}`,
`writer.open`, `writer.spell`, `writer.replace` `{find, with, count}`. The header of desktop-writer.js lists its
targets. `fs.put(folder, name, item)` saves any file.

### Faya Sheets (a spreadsheet)

`devices/apps/desktop-sheets.js` is a pretend spreadsheet: columns A to H, rows 1 to 15, a formula bar, and a grid
that works with the mouse and the keys (its header lists them all). Formulas start with =: numbers, cells, `+ - * /`,
brackets, SUM, AVERAGE, MIN, MAX, and COUNT, with $ for cells that stay when a formula is copied or filled; errors
are #NAME?, #DIV/0!, #REF!, and #ERROR!. The toolbar has File, Undo, Redo, Bold, alignment, number formats (number,
money, percent), Sort A to Z and Z to A, and AutoSum. A spreadsheet is `{ type: "doc", format: "ods" | "xlsx",
cells: { A1: { raw, bold, align, fmt } } }`; `pc.open("sheets", { path })`, or `{ cells }`. It exports PDFs and prints
as Faya Writer does. `state().apps.sheets`
has `selected`, `range`, `stats` (sum, average, count of the selection), and `cells` with each one's `raw`, `value`,
and `text`. Events: `sheet.select`, `sheet.change`, `sheet.format`, `sheet.sort`, `sheet.fill`, `sheet.paste`,
`sheet.save`, `sheet.open`. Desktop apps can say which file types they open (`formats: ["ods", "xlsx"]`), and
Files opens a document in that app.

### Faya Slides (presentations)

`devices/apps/desktop-slides.js` is a pretend presentation program: the slides in a list, the one being changed with
its boxes to type in, and the speaker's notes. A presentation is `{ type: "doc", format: "odp" | "pptx", deck }`, with
`deck = { theme, slides: [{ layout, title, sub, body: [points], notes, style, pictures }] }` (the file's header has it
all, with its targets and events); `pc.open("slides", { path })`, or `{ deck, at }` for a new one with something in it.
Layouts: `title`, `content`, `only`. Themes: `white`, `night`, `leaf`, `sand`. It exports PDFs and prints as Faya
Writer does, a page for each slide, and exports images (.png or .jpg): this slide, or all of them in a folder of their own
(`slides.images` `{format, all, count, folder}`).

Pictures come from the Pictures folder: files like `{ type: "image", art: "tomatoes" }`, whose drawing is in
`EdugameDevices.pictures` (tomatoes, watering-can, and garden; a game can add its own SVGs, 4 wide and 3 tall). Photos
shows them too.

The slideshow covers the computer's screen, with `ctx.cover(element)`, which any computer app can use (`null` takes it
away). With `projector: true` in the scenario, the computer shows presenter view: what's on the projector, the next
slide, and the notes. `state().apps.slides` has `at` and `count` (slides count from 1), `box` (what's selected),
`theme`, `slides`, and `show` (`{ at, black, presenter, over }`, or null). Events: `slides.change`, `slides.add`,
`slides.move`, `slides.delete`, `slides.format`, `slides.place`, `slides.save`, `show.start`, `show.go`, `show.black`,
`show.end`, and more.

### State and events

`state()` is `{ menu, contextMenu, dialog, selected, focus, settings, windows: [{ app, min, max, x, y, w, h }],
apps: { files: { place, path, typing, usb, selected, renaming, clipboard, items }, notes: { path, length, text,
dirty, asking } }, files, bin, usb }`. The USB drive's files are under `files["@usb"]`. `contextMenu` says what the open right-click menu is for: `desktop`, `icon:<app>`, `item`,
`folder`, or `bin-item`.

| Event | Details |
| --- | --- |
| `app.open` `{app, from}` | `from`: `desktop`, `menu`, `taskbar`, `files`, `desktop-menu`, or `setup` |
| `window.focus` `{app, from}`, `window.min`, `window.max`, `window.restore`, `window.move` `{dx, dy}`, `window.resize` `{w, h, dw, dh, edge}`, `window.close` | windows; `from` is `taskbar`, `click`, `button`, or `title` |
| `menu.open`, `menu.close`, `menu.context` `{for}`, `dialog.open`, `icon.select`, `setting.change` `{key, value}` | the desktop |
| `files.open` `{place, from}`, `files.select`, `files.cut`, `files.copy` | Files; `from` is `click`, `path` (typed), or `back` |
| `folder.create`, `file.rename` `{from, to, name}`, `file.move` `{from, to}`, `file.copy`, `file.delete` `{path}`, `file.restore`, `file.save`, `bin.delete`, `bin.empty`, `drive.eject` `{drive, name}` | the pretend files |
| `note.type`, `note.save` `{path}` | Notes |
| `network.open`, `wifi.connect` `{name, internet}`, `settings.page` `{page: "data"}`, `setting.change` `{key: "wifi" or "metered"}` | networks and data |

### Targets

`desktop`, `icon:<app>`, `menu-button`, `menu-app:<app>`, `task:<app>`, `win:<app>:title`, `win:<app>:min`,
`win:<app>:max`, `win:<app>:restore`, `win:<app>:close`, `win:<app>:resize-<n|s|e|w|ne|nw|se|sw>`, `ctx:<choice>` (`open`, `cut`, `copy`, `rename`,
`to-bin`, `paste`, `new-folder`, `restore`, `delete-forever`, `background`, `files`), `dialog:<button>` (`ok`,
`cancel`, `save`, `empty`, `delete`, `dont-save`), `files-back`, `files-up`, `files-path`, `files-main`,
`files-new-folder`, `files-empty-bin`, `place:<Home|Documents|Pictures|Downloads|@bin|usb>`, `eject:usb`, `net-button`, `net-wifi`, `net:<name>`,
`settings:data`, `toggle:metered`, `data-app:<name>`, `offline`, `item:<name>`,
`bin-item:<name>`, `rename`, `note-text`, `notes-new`, `notes-save`, `save-name`, `bg:<colour>`, `toggle:dark`.
A lesson's hint can say what to do with its target too: `{ target, action: "double" | "right" | "type" | "drag" |
"ctrl-click" | "hold", text, enter, to, by }`; the ring goes round the target, on the phone and on the computer.

### The keyboard, accounts, programs, and printing

Each is off until its scenario field is there, and the top of its file lists its targets, events, and state.

```js
{
  keyboard: true,                  // or { shown: false }: a taskbar button shows it. caps: true starts with Caps Lock on
  power: true,                     // Lock, Sign out, Restart, and Shut down in the app menu
  users: [{ name: "Aminata", password: "..." }, { name: "Guest", guest: true }], locked: false,
  store: { programs: ["draw", "tables"] }, installed: ["coupons"],   // Faya Store; Settings' Installed programs
  ask: { name: "free-credit-now", maker: null },                     // the admin prompt, out of nowhere
  printers: [{ id: "desk", name: "Faya Print 200", place: "beside you", problem: "paper" }],
  jobs: [{ name: "Poster", printer: "desk" }],                       // waiting in the print queue
  browser: { sites: { "https://mail.faya": { title, user, password, in: "<html>", out: "<html>" } }, signedIn: ["mail.faya"] },
  phone: { name: "Aminata's phone", files: { DCIM: { Camera: {} } }, send: true },   // on the desk, with its cable
  usb: { name: "FAYA USB", files: {}, loose: true },                 // not pushed in yet
  snap: true, desktops: true, frozen: ["notes"]                      // windows: side by side, desktops, not responding
}
```

- **Keys** (desktop-keyboard.js): `key.press`, `key.caps`, `text.change`, `text.select`, `text.copy`, `text.cut`,
  `text.paste`, `text.undo`, `text.redo`, and `screenshot` `{path}`. Targets `key:<key>` and `kb-button`. A key pressed
  with others: click `key:Control`, then `key:c`. `EdugameDevices.keyFor(character, layout)` says which key types it.
  An app answers keys of its own with `keys(event, ctrl, key)`, and Ctrl+P with `printable()` (`{ name, pages }`).
- **Accounts** (desktop-session.js): `pc.lock`, `pc.unlock`, `pc.wrong_password`, `pc.signout`, `pc.signin`,
  `pc.restart`, `pc.shutdown`, `pc.start`; `state().session`.
- **Programs** (apps/desktop-programs.js): `program.install` `{id, from, extras}`, `program.uninstall`, `admin.ask`,
  `admin.yes`, `admin.no`, `icon.remove`. A file of type `setup` (`{ program, maker, extras }`) is an installer.
- **Printing** (apps/desktop-print.js): `print.open`, `print.job`, `print.pdf`, `print.cancel`, `job.cancel`,
  `printer.fix`, `print.done`; `state().print`. A file of type `pdf` (`{ pages: [...] }`) opens in the PDF reader.
- **Websites with accounts and private windows** (apps/desktop-browser.js): `site.signin`, `site.signout`,
  `site.refused`, `password.save` `{host, saved}`.

- **On the desk** (desktop-desk.js): `phone.plug`, `phone.unplug`, `phone.usb` `{mode}`, `usb.push`, `send.offer`,
  `send.done` `{name, to}`, `drive.add`, `drive.remove`; `state().desk`. The phone's files are at `@phone`.
- **Windows**: `window.snap` `{app, side, from}`, `window.unsnap`, `desktop.show` `{on}`, `desktop.new`,
  `desktop.switch` `{n}`, `window.desktop` `{app, n}`, `switch.move` (Alt+Tab, then `window.focus` from `alt-tab`),
  `app.force`, `app.wait`. Targets `edge:left`, `edge:right`, `edge:top` (to drag a window to), `desktops`,
  `desktop:<n>`, `desktop-new`, `ctx:move-to:<n>`, `dialog:wait`, `dialog:force`.
- **The browser's shortcuts**: `page.find`, `page.zoom`, `tab.reopen`.

### The web browser

The phone's Browser (`devices/apps/browser.js`) shows the same pages when the scenario gives it no made-up pages:
the address bar at the top, Home, the tabs button (a square with the number of tabs; it opens the list of tabs, with
New tab and each tab's ×), and the menu (Forward, Reload, New tab). The phone's Back button goes back a page, and
touch and hold on a link (or a right-click) opens its menu: Open link in new tab, Open link. Give the phone
`opts.web` too. Its events are the computer browser's (below); `state().appState` is the same as the computer's
`state().apps.browser`, with `view` (`page` or `tabs`), `menu`, and `linkMenu` (the link whose menu is open). Its
targets are the computer browser's, and `tabs-button`, `browser-menu`, `menu:forward`, `menu:reload`, and
`menu:new-tab`; the phone's own `nav:back` is Back.

`devices/web.js` and `devices/apps/desktop-browser.js` give the computer a browser: tabs, Back, Forward, Reload,
Home, and the address bar, with a lock or "Not secure". Links open in the same tab, or in a new one with a middle
click, Ctrl+click, or the link's right-click menu; the address shows at the bottom while the pointer is on a link.

Pages are plain HTML files, which the game hands over as `opts.web` when it makes the computer:

```js
web: {
  has(url),     // is there a page at this address?
  load(url),    // a Promise of its HTML
  asset(url),   // the file a picture at this address is in
  rebase(url)   // optional: [from, to] for a page seen at another address (a server's copy of Wikipedia)
}
```

A page is never put in a frame: `EdugameDevices.web.render` parses it with the browser's own parser and keeps only
headings, paragraphs, lists, tables, links, pictures, and form fields (no scripts, styles, or outside requests), so
a lesson sees every link and button. `EdugameDevices.web.fileFor(url)` is where a page is kept: its host and path
(`simple.wikipedia.org/wiki/Cassava`), with `: * ? " < > | \` as `~`. A page the game doesn't have says so.

The phone's Settings also have **Notifications** (`scenario.notifyApps`; `notify.set` `{id, value, on}`) and **Screen
time** (`scenario.wellbeing`; `timer.set` `{id, minutes}`, and the setting `bedtime`): the top of `apps/settings.js` says
what goes in them. `scenario.screenshots: true` puts Screenshot in the power menu: `screenshot` `{view, in, name}`.

**Security** (`devices/apps/protect.js`, with site.css; load it after both devices' apps) is a check for harmful apps and
files on both devices: `scenario.protect = { last, threats: [{ id, name, about, app | program | path }] }`. It finds only
what's really there. Events `protect.scan` `{found}` and `protect.remove` `{id, left}`; the top of the file has the rest.

**Made-up websites with forms** (`devices/site.js` and `devices/site.css`; load them after both browsers) work in both
browsers, with or without `opts.web`: `scenario.browser.made = { address: { title, html, values, files, forms } }`. The
top of site.js says what a form's rules are, and its events and targets: `form.sent` `{url, id, values, kept}`,
`form.refused` `{fields}`, `site.show`, `file.choose`, and `sms.arrive`. The browser's state has `made`. With
`scenario.vault = { master, locked, items }` there's also **Passwords**, a password manager app (`vault`), which offers
strong passwords and fills them in on the right site: `vault.unlock`, `vault.open`, `vault.suggest`, `vault.fill`, and
`vault.save`. FayaChat's account page (`scenario.chat.account`) is described at the top of `apps/chat.js`.

Three more parts load after site.js, and the top of each file has its scenario, events, and targets. `devices/downloads.js`:
`<button data-id="get:guide">` with the page's `downloads` saves a file in the device's Downloads, and `pic:` is a picture to
save. `devices/signin.js`: a form's `approve` and `passkey`, and **Authenticator** (the phone's app, `scenario.authenticator`).
`devices/mail.js`: **Faya Mail**, a page with `app: "mail"`, and `scenario.mail` `{ me, contacts, files, limit, messages }`.

`devices/shop.js` (after mail.js, whose looks it shares) is a shop: a page with `app: "shop"`, and `scenario.shop` `{ name, items, basket,
extra, orders, view, pay }`. Two more apps work on both devices, each with its scenario, events, and targets at the top of its file:
**Faya Cloud** (`devices/apps/cloud.js`, `scenario.cloud`) and **Faya Meet** (`devices/apps/meet.js`, `scenario.meet`).

`devices/social.js` (after shop.js) is a social network: a page with `app: "social"`, and `scenario.social`. `devices/library.js` (after
social.js, whose drawings it shares) is a library of pictures and music with licences: a page with `app: "library"`, and
`scenario.library`. **Faya AI** (`devices/apps/assistant.js`, `scenario.assistant`) is a chatbot app on both devices: the game gives it its
answers, and what words each one answers. The top of each file has its scenario, events, and targets.

`scenario.browser = { home, insecure: [hosts that are http], start, shortcuts: [{ title, url }] }` (shortcuts are
on a new tab). `state().apps.browser` is `{ tabs: [{ url, title }], active, url, canBack, canForward, links }`,
`links` being the page's links to other pages the game has.

| Event | Details |
| --- | --- |
| `page.open` | `{url, tab, found, title, from}`; `from`: `link`, `address`, `back`, `forward`, `reload`, `home`, `shortcut`, `switch`, or `setup` |
| `link.tap` | `{url, newTab}` |
| `tab.new` `{tab, from}`, `tab.switch` `{tab}`, `tab.close` `{tab}` | tabs |
| `page.button` | `{url, id, filled}`: a button on a page (forms never really send) |

Targets: `tab:<n>`, `tab-close:<n>`, `tab-new`, `browser-back`, `browser-forward`, `browser-reload`,
`browser-home`, `address`, `link:<address>`, `shortcut:<address>`, `ctx:open-link`, `ctx:new-tab`.

### Apps

`files` (with `bin`, which opens Files at the Trash), `browser`, `notes`, `photos`, `settings`, and the games `plenty-heaps` and
`bobo-na-mi`. Another game adds its own with `EdugameDevices.registerDesktopApp({ id, name, icon, color, width,
height, open(ctx, args) })`; `ctx` has `t`, `h`, `icon`, `bindItem` (clicks, double-clicks, and right-clicks done
any way), `fs`, `settings()`, `set`, `emit`, `render`, `open`, `menu(x, y, for, items)`, `dialog({ text, field,
buttons })`, `say`, and `closeMe`. `open` returns `{ el, title(), show(args), redraw(), close(), state() }`;
`close()` returning false keeps the window (Notes asks about unsaved changes).

## The workbench

`EdugameDevices.bench(element, { t, scenario })` (devices/bench.js, bench.css, and the drawings in bench-art.js) has
the same `on`, `state`, `reset`, `highlight`, and `set("dark", ...)` as the phone and the computer.

```js
{
  units: [{ id: "pc", name: "devices.bench.u_pc", places: ["pc-power", "usb1", "hdmi", "power-button"] }],
  things: ["keyboard", "monitor-cable"],      // on the bench, to put somewhere
  placed: { "mon-hdmi": "monitor-cable" },    // already in
  types: { "phone-port": "micro-b" },         // a place of another type (the phone's port)
  labels: false,                              // hide the places' names ("find the HDMI port")
  powerNeeds: ["pc-power", "mon-power"]       // what the power button needs
}
```

Places and things are named in `EdugameDevices.bench.places` and `.things` (each with its type, drawing, and words
`devices.bench.p_<name>` and `t_<name>`). A thing goes in a place of its type, by dragging it or by tapping it and
then the place (Enter works on each); a wrong one says why (`no_fit`, `need_adapter`, `cpu_first` ...) and stays in
hand. Tapping a full place takes its thing back out, unless an adapter still has something in it. An adapter
`gives` places of its own (OTG, a plug adapter, a power strip); a place with `when` shows once another is filled
(the cooler, on the CPU). The SIM tool opens the phone's tray (`tray.open`), and "Push the tray in" closes it.

| Event | When |
| --- | --- |
| `bench.pick` `{thing}`, `bench.put` `{thing, place, type}`, `bench.miss` `{thing, place, why}`, `bench.remove` | things moved |
| `bench.tap` `{place}` | an empty place tapped with nothing in hand ("find the ...") |
| `bench.press` `{place}` | a button pressed that does its job once (`turn-off`) |
| `bench.power` `{ok, missing}`, `bench.ground`, `tray.open`, `tray.close` `{sim, sd}` | buttons |

Some places take a tool, which comes back to the bench (`dirty-screen` takes the `cloth`; `dusty-vents` and `dusty-port`
the `brush`), after `turn-off` when the unit has it. `collection` and `trash-can` take many things.

`state()` is `{ selected, placed: { place: thing }, things, tray, power, grounded, message, done: [places], sorted:
{ thing: place } }`. Targets are
`thing:<id>`, `place:<id>`, `screen`, and `bench-say`. `EdugameDevices.art(name)` gives any drawing as SVG markup.
