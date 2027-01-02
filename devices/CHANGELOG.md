# Edugame Devices changelog

## 0.6.0

- The phone's storage (`scenario.storage`: internal storage and an SD card, with file sizes), shared by its apps
  (`ctx.storage`), and its **Files** app: categories, the storages with how full they are, folders, touch and hold
  (or a right-click) to select, Move and Copy (choosing where, a folder at a time), Rename, Delete, and the Trash
  (Restore, Empty trash). Settings has **Storage**: used and free, by kind of file, and Eject SD card. Sizes are
  written as each language writes them (1.5 GB, 1,5 Go).
- **Websites with forms** on both devices (`scenario.browser.made`, devices/site.js and site.css): text boxes, lists,
  radio buttons, tick boxes, choosing a file, and passwords with Show; what's wrong is said under its field; pages can
  show earlier answers; a code comes in a text message. Without `web` pages, the phone's Browser opens these too.
- **Sensors**, a phone app that tries the light, motion, compass, near, location, and vibration parts (`devices/apps/sensors.js`; put
  `sensors` in `home`), and Auto-rotate among the quick settings.
- **QR codes** in Camera (`scenario.camera.sees`): it shows what a code holds, and opens its page or joins its Wi-Fi.
- Settings has **Privacy** (`scenario.privacy`: each permission, and the apps that may use it) and **Security** (`scenario.security`:
  adding a fingerprint, which then unlocks the phone, but not after a restart). A green sign shows when an app is using the
  camera, the microphone, or the location (`scenario.using`), and the notification panel says which app.
- The computer's Settings have the camera and microphone (`scenario.av`).
- `unlock` says how (`by`: "pin" or "fingerprint").
- Accessibility settings: Mono audio and Touch and hold delay on the phone (`mono`, `hold`), and Live captions and Sticky keys on
  the computer (`captions`, `stickyKeys`). They're settings to find; they don't change how the pretend devices work.
- The Phone app changes the SIM's PIN (`**04*old*new*new#`; `phone.simPin`, "1234" at first).
- Faya Slides exports slides as images, one or all of them (`slides.images`), and Photos shows them.
- Copying from Faya Sheets to Faya Writer, and the other way round, with Ctrl+C and Ctrl+V, or buttons
  (`scenario.copyButtons`); `sheet.copy` and `writer.paste` events.
- **Faya Friends** for both browsers (`scenario.social`, devices/social.js): a social network with a feed that follows what's liked
  and hidden, paid posts, pages to follow, and a page to post from.
- **Faya Pictures** for both browsers (`scenario.library`, devices/library.js): pictures and music with their licences, credits, and
  sharing your own. New drawings: goat, boat, drum, and ball.
- **Faya AI** on both devices (`scenario.assistant`, devices/apps/assistant.js): a chatbot with answers that the game writes.
- **A shop** for both browsers (`scenario.shop`, devices/shop.js): products, a basket, delivery, cash or mobile money (Faya
  Money asks on the phone), orders, returns, and people selling their own things.
- **Faya Cloud** on both devices (`scenario.cloud`, devices/apps/cloud.js): uploading, sharing with people or by link, backups,
  and Trash.
- **Faya Meet** on both devices (`scenario.meet`, devices/apps/meet.js): video calls with drawings of people: joining, muting,
  the camera, sharing a window, chat, Audio only, and the data it uses.
- **Faya Mail** on both devices (`scenario.mail`, devices/mail.js): a webmail with folders, Reply, Reply all, Forward, Cc and
  Bcc, names from contacts, attachments with a biggest size, drafts, and spam. It opens in the browser.
- **Downloads** in both browsers (devices/downloads.js): buttons and pictures on made-up websites save files in the
  device's own Downloads; a download can lose its connection and be resumed.
- **Signing in** (devices/signin.js): approving on the phone by choosing a number, passkeys, and **Authenticator**, a phone
  app whose codes change every 30 seconds (`scenario.authenticator`).
- Made-up websites take more parts: `D.siteApps`, `D.siteButtons`, `D.siteForms`, and `D.siteRules` (top of devices/site.js).
- **Passwords**, a password manager on both devices (`scenario.vault`): locked with a master password; makes strong
  passwords, fills them in on the right site only, offers to save, and shows passwords used twice.
- The phone's Settings have **Notifications** (`scenario.notifyApps`) and **Screen time** (`scenario.wellbeing`: each
  app's minutes, daily timers, and bedtime mode), and its power menu can take a **screenshot** (`scenario.screenshots`).
- **Security** on both devices (`scenario.protect`, devices/apps/protect.js): scans for harmful apps, programs, and files,
  a USB drive's too, and removes them.
- FayaChat has an account page (`scenario.chat.account`): two-step verification, linked devices, and getting a stolen
  account back with a code.
- The computer's windows get bigger and smaller by their edges and corners (`window.resize`), never smaller than
  220 by 140.
- The computer can have a USB drive plugged in (`scenario.usb`): Files shows it under Drives, with an eject button
  (`drive.eject`), and dragging a file to the other drive copies it.
- Files shows the folder's path (`/home/aminata/Documents`), in the learner's language; click it or press Ctrl+L to
  type one (`files.open` `{from: "path"}`).
- Networks (`scenario.networks`: Wi-Fi networks, each with or without the internet, and the servers on it;
  `EdugameDevices.net`): the phone's Settings > Network and internet lists them and has Hotspot; the computer has a
  Wi-Fi button on the taskbar with its networks. Both browsers say why a page can't open ("No internet", or "This
  site can't be reached" for a local address on another network). Events `wifi.connect`, `network.open`; state
  `network`.
- Data usage (`scenario.dataUsage`): the phone's Settings has Data usage (the bundle, each app, and Data saver), and
  the computer's Settings has Metered connection and Data usage. The phone's status bar shows its network's
  generation (`scenario.gen`, like "3G").
- The **workbench** (`EdugameDevices.bench`, devices/bench.js and bench.css): units with places (ports, sockets,
  slots) and things on the bench to put in them, by dragging or by a tap and then a place; adapters that give new
  places (OTG, a plug adapter, a power strip); places that show once another is filled (the cooler on the CPU); the
  phone's SIM tray; a power button that starts when everything it needs is in; names that can be hidden. Events
  `bench.put`, `bench.miss` (with why), `bench.remove`, `bench.tap`, `bench.power`, `bench.ground`, `tray.open`,
  `tray.close`.
- Drawings for hardware (`EdugameDevices.art`, devices/bench-art.js): connectors end-on (USB-A, USB-B, Mini-B,
  Micro-B, USB-C, Lightning, HDMI, DisplayPort, VGA, DVI, serial, PS/2, Ethernet, phone line, sound, power), mains
  plugs and sockets (G, C, D, A, universal), and parts (CPU, cooler, RAM, NVMe, SSD, hard disk, graphics card,
  power supply, and more).
- `EdugameDevices.size` (sizes as each language writes them) is in the core now, for both devices.
- Fixed: the phone's words for on and off, and Wi-Fi on and off, showed their keys.
- Icons: usb, eject, sd_card, phone_storage, video, audio, app_file, check, wifi_alert, hotspot, shift, shift_lock,
  enter, sun, volume, mute, vibrate, dnd, battery_saver, accessibility, text_size.
- The phone's **keyboard** (devices/keyboard.js): text boxes with a cursor and a selection
  (`EdugameDevices.textBox`, `ctx.textBox`), and an on-screen keyboard like Gboard: Shift and Caps lock, numbers
  and symbols, accents by touch and hold, suggestions, autocorrect and undoing it, sliding on the space bar, and the
  edit menu (Cut, Copy, Paste, Select all). Messages uses it with `scenario.keyboard`, keeps drafts
  (`messages.draft`), and copies a message by touch and hold.
- The phone's Settings: Sound and vibration (Sound, Vibrate, Silent; volumes; Do not disturb), Display (brightness,
  text size, screen timeout), Battery (Battery saver), and Accessibility (TalkBack, magnification, live caption).
  The status bar shows vibrate, silent, Do not disturb, TalkBack, and Battery saver.
- The computer's Settings: brightness, text and app size, night light, volume and mute (and the taskbar's sound
  button), screen off, sleep, energy saver, a screen reader, a magnifier, and high contrast.
- **Faya Search** (devices/search.js), for both browsers: words in the address bar search the pages of
  `opts.web.searchIndex()`, with ads and other results from `scenario.search`; quotes, minus, `site:`, and Did you
  mean.
- The **Phone** app (devices/apps/dialer.js, was only there to open): Keypad (a real keyboard types too), Recents,
  Contacts (adding one, Call, Message), calls (Answer, Decline, Mute, Speaker, End), one or two SIMs
  (`scenario.phone.sims`; with two, it asks which), codes: the phone's own (`*#06#`, `*#21#`, `**21*number#`,
  `##002#`) and each SIM's carrier's menus (`sims[n].codes`, with `{1}` and `{name1}` for what was answered), and
  emergency numbers (112 and 911, and `scenario.phone.emergency`).
- The lock screen has **Emergency call**: the Phone app's emergency dialer, with Emergency information (the
  emergency contacts, to call without unlocking). Settings has **Safety and emergency** (emergency contacts), and
  About phone shows each SIM's number (or Unknown).
- Messages: a Call button on a thread with a number or a contact's name, and `open("messages", { contact })`.
- The keyboard has a number pad, for a text box with `numeric: true`. Apps can hide the keyboard (`ctx.hideKeyboard`).
- Icons: call_end, call_in, call_out, call_missed, dialpad, person, person_add, sim, emergency, mic_off, forward.
- The computer's **keyboard** (devices/desktop-keyboard.js, `scenario.keyboard`): drawn under the screen (QWERTY, or
  AZERTY in French), to click, for keys a web page never gets and for touch screens; the learner's own works too. Text
  boxes get Undo and Redo, a clipboard shared by the whole computer, and a right-click menu; Caps Lock is the pretend
  computer's own (`scenario.caps`). Print Screen saves a screenshot in Pictures.
- Locking, signing out, other accounts, guests, restarting, and shutting down (devices/desktop-session.js,
  `scenario.power`, `users`, `locked`).
- **Programs** (devices/apps/desktop-programs.js): Faya Store on the computer (`scenario.store`), installer files
  (type `setup`), an installer with unwanted extras, the admin prompt (`scenario.ask`), icons on the desktop, and
  Settings' Installed programs, to uninstall (`scenario.installed`).
- **Printing** (devices/apps/desktop-print.js, `scenario.printers`, `jobs`): the print window, Save as PDF, the print
  queue on the taskbar, and printers with a problem; a PDF reader (files of type `pdf`).
- The computer's browser: a menu, private windows, and made-up websites with accounts (`scenario.browser.sites`),
  with an offer to save the password.
- What's **on the desk** beside the computer (devices/desktop-desk.js): a phone to plug in (`scenario.phone`), which
  shows its files once File transfer is chosen; Faya Send, both ways; and a USB drive that isn't pushed in
  (`usb.loose`). Files shows the phone under Drives.
- The computer's windows: Alt+Tab, the Windows key and D, side by side (`scenario.snap`), more than one desktop
  (`scenario.desktops`), and apps that don't respond (`scenario.frozen`). A file can need a program (`needs`).
- The computer's browser: find on the page, page size, reopening a closed tab, and its other shortcuts.
- Messages at the bottom right of the computer (`ctx.toast`), and dialogs with a name, lines, a warning, or a body.
- Icons: desktops, keyboard, power, sign_out, shield, printer, pdf, setup, brush, calc_sheet, coupon, rocket, private.

- **Faya Writer** (devices/apps/desktop-writer.js), a pretend word processor for the computer: a real editable page,
  File (New, Open, Save, Save as, Export as PDF), Undo and Redo, paragraph styles, text size in points, Bold, Italic,
  Underline, text colour, alignment, lists, Spelling (`scenario.writer.fixes`), Find and replace, and a word count.
  Documents are `{ type: "doc", format: "odt" | "docx" | "pdf", html, text }`; Files opens them in Faya Writer. Export as PDF
  makes a `{ type: "pdf", pages }` file for the PDF reader, and File › Print uses the print window (`printable()`). `state().apps.writer.paragraphs` describes each paragraph for lessons to check.
- The computer's files: `fs.put(folder, name, item)` saves any file.
- Icons: w_undo, w_redo, w_align_left, w_align_center, w_align_right, w_bullets, w_numbers, w_spelling, w_find.
- **Faya Sheets** (devices/apps/desktop-sheets.js), a pretend spreadsheet for the computer: columns A to H and rows 1
  to 15, the formula bar, typing straight into a cell, Enter and Tab, arrow keys, selecting ranges (drag,
  Shift+click, a column or a row), Sum, Average, and Count of the selection, formulas (+ - * /, brackets, SUM,
  AVERAGE, MIN, MAX, COUNT, $ for cells that stay, and errors), copy and paste and the fill handle (moving a formula's
  cells), Undo and Redo, Bold, alignment, number formats (number, money, percent, as each language writes them),
  sorting rows, AutoSum, and saving as .ods or .xlsx (a PDF for the PDF reader, and printing). `state().apps.sheets.cells`
  gives each cell's formula, value, and how it shows.
- Apps say which file types they open (`formats`), and Files opens a document in the app for it.
- Icons: w_table.
- **Faya Slides** (devices/apps/desktop-slides.js), a pretend presentation program for the computer: a list of slides
  (dragged into order, or moved with buttons or Ctrl+Up and Ctrl+Down), three layouts with boxes to type in, four
  themes, text size, Bold, colour, and alignment for a box, pictures from the Pictures folder (moved, and resized by the
  corner or stretched by the side, also with the keyboard), notes, Undo and Redo, saving as .odp or .pptx, a PDF, and
  printing. A slideshow over the whole screen, with its keys and buttons, a black screen, and presenter view
  (`scenario.projector`). `state().apps.slides` gives each slide's words, sizes, colours, and pictures.
- `ctx.cover(element)`: a computer app can fill the whole screen, taskbar and all (`null` takes it away).
- `EdugameDevices.pictures`: drawings for picture files (`{ type: "image", art: "tomatoes" }`), also shown in Photos.
- Icons: w_slides.
- The workbench: tools that do a job and come back (a cloth, a brush), a button to press first (turn off and unplug),
  places that are too hot for a phone, and sorting e-waste from trash; `bench.press`, and `done` and `sorted` in its
  state. New drawings for them, for phones seen from the side, and for sitting well.
- **Apps to install** on the phone (devices/apps/installer.js: `scenario.installed`, `scenario.packages`,
  `scenario.sources`): each takes storage, asks for permissions (once, and changed in Settings), and can be uninstalled.
  Touch and hold an icon for App info and Uninstall. Settings has **Apps** (each app's space and permissions, and
  Install unknown apps), and Storage shows how much apps take. Install files open from Files. An app that can be
  installed is on the phone only once it is.
- **Faya Store** (devices/apps/store.js, was only there to open): search, ads marked Ad, an app's page (maker, rating,
  downloads, size, ads, permissions, and reviews), Install, Update, and My apps.
- **Faya Send** (devices/apps/share.js): sending and receiving apps and files, phone to phone.
- **FayaChat** (devices/apps/chat.js): chats and groups over the internet, ticks, voice notes, photos, forwarding,
  muting, leaving, blocking, and messages that wait for the internet.
- For apps: `ctx.installer`, `ctx.online()`, `ctx.dialog(text, buttons, { title, icon, kind, stack })`, `shown()` (called
  once an app is on the screen), `hidden: true` (on the phone only when it's in `home` or `dock`), `EdugameDevices.hold`,
  and the storage's `add(folder, name, file)`. `state()` has `installed`, `installing`, `sources`, and `dialogKind`.
- Icons: share, book, scan, weather, car, chat, mic, play, attach, checks, group, leave.
- The phone has **split screen** (from an app's icon in Recent apps), quick settings to **edit** (`scenario.tiles`), a
  **power menu** and restarting, buttons on its side (`scenario.buttons`: Volume up, Volume down, and Power, which
  locks, opens the camera or the flashlight with two presses, and opens the power menu when held), Settings › Gestures,
  and apps that freeze (`scenario.frozen`).
- **Camera** (devices/apps/camera.js, was only there to open) takes photos into DCIM › Camera, until the phone is full.
- With `networks`, Browser's made-up pages say "No internet" too, and `scenario.dataFirst` sends everything by mobile
  data when the Wi-Fi has no internet, so a local server can't be reached (as many phones do).
- Icons: off, volume_down, pencil, touch, shutter.
- **Opening files by their extension** (`scenario.openWith`, devices/apps/software.js), on both devices: each kind's
  apps and its default app, Open with (just once, or always), the phone's Settings > Default apps, and, on the
  computer, showing or hiding extensions (`showExt`). Programs for another system (.exe, .apk ...) don't open. Three
  small apps to open files with: Faya Reader (on the phone), Faya Music, and Faya Player.
- **Updates** (`scenario.updates`) in both Settings: checking, downloading (saying when it would use mobile data or a
  metered connection), restarting to install, drivers on the computer, and a device that no longer gets any.
- **Notice** (`scenario.notice`): a pop-up window on the computer, like the ones that try to frighten people.

## 0.5.0

- The phone's About phone shows the Android version and the maker's look (scenario `android`, `makerLook`), like a
  real phone: Android underneath, with the maker's own look on top.
- The computer's Settings has About this computer (its name, system, memory, and storage; scenario `about`), and
  sends `settings.page` `{page: "about"}` when it's opened.

## 0.4.0

- The phone's Browser shows real web pages from the game (`opts.web`, as the computer's does) when the scenario
  has no made-up pages: the address bar, Home, the tabs button (with the number of tabs) and the list of tabs, the
  menu (Forward, Reload, New tab), Back with the phone's Back button, and a link's menu on touch and hold (or a
  right-click): Open link in new tab. Its events are the computer's browser's.
- The phone's "Show me" takes `{ target, action }` too, as the computer's does.
- Icons: more, tabs, plus.
- Words: Flashlight, Trash, Minimize, and Maximize in English; "isn't on this pretend device" for a missing page.

## 0.3.0

- The computer's web browser: tabs, Back, Forward, Reload, Home, the address bar (with a lock or "Not secure"), links
  that open here or in a new tab (middle click, Ctrl+click, or the right-click menu), the address of a link at the
  bottom, and a page for addresses it doesn't have.
- `EdugameDevices.web`: plain HTML pages from the game, shown inside the device with only what reading needs.

## 0.2.0

- The computer (`EdugameDevices.desktop`): desktop icons, the app menu, the taskbar, and windows that minimise,
  maximise, restore, move, and close; right-click menus and dialogs; and pretend files and folders, with Files
  (places, Back and Up, new folders, renaming, cut, copy, and paste, dragging onto folders and the Bin, the keys F2,
  Delete, and Ctrl+X, C, and V), the Bin (restore, delete for good, empty), Notes (saving into Documents), Photos,
  Settings (background and dark theme), and two games to open. Any mouse, touchpad, keyboard, or touch.
- `EdugameDevices.h` moved to `icons.js`, which every device loads first; the version is there too.

## 0.1.0

- The first version: a phone with a lock screen and PIN, home screen, All apps, the three buttons, Recent apps,
  the notification panel with quick settings, and dialogs; Messages, Browser (made-up pages), Settings (network,
  display, about), Faya Pay, and apps to find and open. Taps, swipes, keys, and screen readers; light and dark;
  events and a "Show me" ring for lessons.
