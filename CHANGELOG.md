# Changelog

## 0.7.0

- **Faya Digital Skills is now Ember Digital Skills** (Compétences numériques Ember in French), with a short name of
  its own like Lit Typing and Singe Maps. About says that Ember stands for Everyday Mobile Basics and Electronic
  Resources. The id, the download names, and the names in the code are Ember's too, so progress saved in 0.6.0 and
  earlier starts again.
- **The repository is now `ember`,** so the lessons are at faya.games/ember.
- **Edugame Kit 0.11.2** (was 0.8.1): a tidier About panel, with its credits folded. A spreadsheet for people who check the
  French: docs/translations/fr.csv.
- **Office basics**, the first Office programs lesson: which program for which job, opening and saving, file types and PDFs, and
  what's the same in all of them. Spreadsheet basics now teaches opening a file, saving again, and making a PDF, and
  Making slides teaches opening and saving again.
- **Accessibility** has two pages in Phone settings and in Computer settings: seeing, then hearing, moving, and writing
  without typing (captions, mono audio, a longer touch and hold, sticky keys, and voice typing).
- **Useful codes** teaches the SIM's PIN and PUK, and **Making slides** teaches sharing slides as a PDF or as images.
- **Hardware** comes before **Software** in the menu, so that the units about programs follow each other.
- **Social media**, in a made-up network (Faya Friends) whose feed follows what the learner likes, **Using others' work**, in a
  made-up library of pictures and music with their licences (Faya Pictures), and **AI chatbots**, with a made-up chatbot (Faya
  AI) that only has answers we wrote. The Internet unit is complete.
- **Shopping online**, in a made-up shop (Faya Market), **The cloud and backups**, in made-up cloud storage (Faya Cloud), and
  **Video calls**, in a made-up app (Faya Meet) that never uses the real camera or microphone. Video calls starts a new
  heading in Internet, Talking and sharing.
- **Email**, in a made-up webmail (Faya Mail) that learners can read, write, reply, attach files, and report spam in;
  **Downloading files**, which land in the device's own Downloads; and **Two-step verification**, with codes by text
  message, an authenticator app, approving a sign-in on the phone, passkeys, a chat app's PIN, and backup codes.
- Internet has new headings, Accounts and Everyday tasks. **Password managers** is there now, after Accounts and signing in.
- Four new lessons: **Accounts and signing in**, **Password managers**, and **Online forms** in Internet, and **Account
  theft** in Safety and security. They have made-up websites with working forms, a made-up password
  manager (Passwords), and account settings in FayaChat.
- Three more in Safety and security: **Is this site real?**, **Fake apps**, and **Viruses and malware**, with look-alike
  websites and apps, and a made-up Security app that scans a device and removes what's harmful. Scam or not? now leads
  to Is this site real?.
- **Privacy** and **Digital wellbeing**, which complete Safety and security, and **Is this true?** in Internet, where
  learners check a rumour on real Wikipedia or Vikidia pages. Viruses and malware now leads to Digital
  wellbeing.
- **The menu's longest units have headings:** Phones, Computers, Internet, and Office programs, so that a lesson is
  easier to find.
- Numbered steps on Learn pages each start on their own line.
- On Learn pages, tasks that ask learners to judge for themselves (which link is real?) show the ring only after Show
  me, so that it doesn't give the answer away.
- Long words in the answers to a question no longer run over the edge of their button.
- Scam or not?: its Learn pages teach the signs of a scam and what to do again. They had shown Short codes' pages.
- The checks take about a third of the time: the browser test runs as 4 jobs at once, and Kolibri as 5.
- "Update web pages" only runs when someone starts it. It used to start by itself on some branches, fetch every page
  again, and add them to a pull request about something else.
- **Edugame Kit 0.7.0:** the menu page has the kit's footer, with the page's views on the website, and the header has
  the icon beside the name and How to play (?) in place of the list of keys.

- The design notes call Lit Typing by its new name (togetherings-org/plans#19).
- Three new lessons: **Files on a phone** (the Files app, its categories and folders, touch and hold to select,
  Move, Copy, Rename, Delete, the Trash (or Bin), and freeing space), **Storage and SD cards** (Settings › Storage,
  GB and MB, the SD card, moving videos to it, ejecting it, and fake cards), and **Drives and file paths** (the
  computer's drive and USB drives, Windows' drive letters, paths on Faya OS and on Windows, typing a path in Files,
  copying to and from a USB drive, and ejecting it).
- Desktop and windows: windows get bigger and smaller by their edges and corners, with a task on the Learn page and
  one in the check.
- Learn pages can show a path as the computer writes it, and the eject button.
- Home screen and buttons now leads to Files on a phone, and Files on a computer to Drives and file paths.
- Edugame Devices 0.6.0.
- Two new lessons in Internet, on a phone or a computer: **Networks** (Wi-Fi and routers, a local network with an
  Internet-in-a-Box and no internet, "Connected, no internet", hotspots, and local addresses) and **Data: sizes and
  speeds** (KB, MB, and GB, what uses data, Data usage, Data saver and Metered connection, 2G to 5G, and Mbps).
  Using a browser now leads to Networks.
- The Hardware unit, on a pretend workbench: **Setting up a computer** (USB-A, USB-B, and USB-C, screens, the
  network, sound, power, and older ports), **Phone chargers, cables, and slots** (charging ports, chargers and power
  banks, the SIM tray, OTG), **Power and plugs** (West Africa's plugs and mains, plug adapters and voltage
  converters, surges, and charging centres), and **Inside a computer** (putting a desktop together, safely).
- The course plan: Updates is Software's last lesson, with a page on drivers.
- Units renamed: Internet (was The internet), and Safety and security (was Safety).
- The course plan (docs/DESIGN.md) has new lessons: Networks, Accounts and signing in, Is this true?, Online forms,
  Video calls, The cloud and backups, Using others' work, AI chatbots, Viruses and malware, Digital wellbeing,
  Looking after devices, a Fixing problems lesson for phones and for computers (each unit's review), and optional
  lessons (Phone shortcuts, Keyboard shortcuts, More with windows). Command line and coding will be a separate
  project.
- Four new lessons: **Typing on a phone** (the on-screen keyboard, capitals, numbers, and symbols, accents,
  suggestions and autocorrect, the cursor, and copy and paste), **Phone settings** (display, sound and vibration,
  Do not disturb, battery, TalkBack, and magnification), **Computer settings** (display, sound, power and sleep, a
  screen reader, the magnifier, and high contrast), and **Searching** (on a phone or a computer: Faya Search, key
  words, Did you mean, ads and look-alikes, quotes, minus, and `site:`). Home screen and buttons now leads to Typing
  on a phone, Desktop and windows to Computer settings, and Data: sizes and speeds to Searching.
- Faya Search searches the real pages the course has: `tools/web-pages/search_index.py` makes
  `web/<language>/_search.json` when the pages are made.
- Edugame Kit 0.6.5 (was 0.6.3): the kit's menu files again (sections and optional lessons from 0.6.4), and its addresses after the move to togetherings-org.
- Edugame Kit 0.6.6 (its games page check now opens the game a second time for real). ACCESSIBILITY.md says what Faya Digital Skills does so that everyone can play it, and its known gaps. For the website: a `catalogue` section in edugame.json (a lesson) and a `subtitle` word.
- Edugame Kit 0.6.7 (was 0.6.6): each zip has a picture of the icon for RACHEL's home page, the website has a tab
  icon and an icon for phones' home screens, and each release has the icon's sizes in `<game>-<version>-icons.zip` (with a
  wide picture for Kolibri Studio). The Faya Games website now builds again by itself when the game's site is published
  (`secrets: inherit` in `pages.yml`).
- The website moved to **faya.games** (it was faya.togetherings.org, which still leads there), so links to it changed.
- **Edugame Kit 0.8.1** (was 0.7.0): each release also gets a ZIM file of the whole game, for Kiwix.
- The README starts with the icon beside the name, and links to what's next.
- Three new lessons in Phones: **Calls and messages** (the Phone app, two SIM cards, answering and missed calls,
  contacts, calling from messages, what a text costs, emergency calls and emergency contacts), **Short codes**
  (made-up carrier codes for balances, bundles, airtime cards, and mobile money, and codes on a dual-SIM phone), and
  **Useful codes** (the IMEI, your own number, call forwarding, codes never to dial for a stranger, and short
  numbers). Storage and SD cards now leads to Calls and messages, and Useful codes to Kinds of computers.
- Typing on a phone: Auntie Fatu's number is 555 0187 (no country code).
- ACCESSIBILITY.md: no time limits, and missed calls aren't told apart by colour alone.
- Four new lessons in Computers: **The keyboard** (Enter, Backspace, Esc, Shift, Caps Lock, Home, and Delete; select
  all, copy, cut, paste, Undo, and save with the keyboard; screenshots), **Installing programs** (the store,
  installers, the admin prompt, unwanted extras, and uninstalling), **Shared computers** (your files, signing out,
  not saving passwords, private windows, locking, and guest accounts), and **Printing and PDFs** (choosing the
  printer, pages, and copies, saving as PDF, and the print queue). Desktop and windows now leads to The keyboard,
  and Drives and file paths to Installing programs.
- The rest of the Computers unit: **Phone and computer together** (a USB cable, File transfer, copying photos, sending
  files over the same Wi-Fi, and charging from a computer you don't know), **Fixing problems on a computer** (the
  unit's review: a program that doesn't respond, a lost window, Caps Lock, no sound, no Wi-Fi, a loose USB drive, a file
  with no program, and restarting), and two optional lessons: **Keyboard shortcuts** (Alt+Tab, the desktop, finding
  words, tabs, and page size) and **More with windows** (side by side, and more than one desktop).
- A new unit, **Office programs**, with pretend office apps (decided 2026-12-26). First, three Documents lessons in
  Faya Writer, a pretend word processor: **Writing a document** (typing, paragraphs, selecting and changing text,
  Undo, saving as .odt or .docx, opening a document again), **Formatting text** (bold and italic, Title and Heading
  styles, centring, size, colour, and lists), and **Checking a document** (Spelling, find and replace, and a PDF to
  share). Inside a computer now leads to Writing a document.
- The course plan: Office programs uses pretend apps (real LibreOffice may come later), and installing and sharing
  apps stay in Phones.
- Office programs: three Spreadsheets lessons in Faya Sheets, a pretend spreadsheet: **Spreadsheet basics** (cells,
  columns, rows, typing and changing cells, ranges and their sum, and saving as .ods or .xlsx), **Formulas** (=,
  + - * /, SUM and AutoSum, the fill handle, and errors), and **Sorting and formatting a table** (a bold heading row,
  money and percent formats, and sorting rows together). Checking a document now leads to Spreadsheet basics.
- Office programs: the first three Presentations lessons in Faya Slides, a pretend presentation program: **Making
  slides** (titles and points, new slides and layouts, putting slides in order, and saving as .odp or .pptx),
  **Designing slides** (few words, big text and contrast, one theme, and pictures that keep their shape), and **Giving a
  presentation** (the slideshow and its keys, notes and presenter view, a projector, and a PDF as a backup). Sorting and
  formatting a table now leads to Making slides.
- Two more lessons in Hardware, on the workbench: **Looking after devices** (batteries and heat, cleaning safely, water
  and falls, e-waste, and your back and eyes), and **Choosing a used phone or computer** (optional: RAM and storage,
  updates, what to try before paying, a locked phone, and prices too good to be true). Inside a computer now leads to
  Looking after devices.
- Three new lessons in Phones: **Installing apps** (Faya Store: searching, an app's page, installing on Wi-Fi, making
  space, permissions, and uninstalling), **Sharing apps** (install files from phone to phone with Faya Send, "Install
  unknown apps", files that are changed, not whole, or harmful, LocalSend and F-Droid, and Android's new check on apps'
  makers), and **Chat apps** (FayaChat: why it costs less than text messages, ticks, voice notes, photos, groups,
  forwarding, and blocking and reporting strangers). Storage and SD cards now leads to Installing apps, and Calls and
  messages to Chat apps.
- The Phones unit is complete, with two more lessons: **Phone shortcuts** (optional: split screen, choosing your quick
  settings, pressing Power twice, sliding on the space bar to move the cursor, and gesture navigation), and **Fixing
  problems on a phone** (the unit's review: no internet, a local page behind mobile data, a full phone, a frozen app,
  restarting, no sound, TalkBack on by mistake, asking for help well, and what a factory reset does). Useful codes now
  leads to Fixing problems on a phone, and that to Kinds of computers.
- A new unit, **Software**, on a phone or a computer: **What software is** (hardware and software, the system and its
  apps, versions, and closing an app that's stuck), **Open source software** (reading an app's code and its licence,
  why it matters, what "free" can mean, and pirated copies), **File types and default apps** (extensions, programs
  disguised as photos, Open with, and default apps), and **Updates** (why, over Wi-Fi or a metered connection,
  restarting, devices that no longer get them, drivers, and false warnings).
- **Choosing apps**, in Software: comparing apps for the same job in Faya Store, ratings and ads, open source apps,
  permissions, and Lite versions. Open source software now leads to it.
- **Everyday apps**, a new heading in Software (the lessons before it are under How software works), with its first four
  lessons, each on a phone or a computer: **Calculator** (percentages, sharing a cost, brackets, and whether an answer
  makes sense), **Calendar, clock, and weather** (events that repeat, reminders, sharing, alarms and timers, and
  reading a forecast), **Maps and directions** (the right place, directions, a map for offline, OpenStreetMap, and who sees
  where you are), and **Translation** (typing, speaking, and the camera, offline languages, and when not to trust it).
  Updates now leads to Calculator, and Translation to Office basics.
- An "either" lesson's tasks, and its check, can be a list for each device (`{ phone: [...], desktop: [...] }`).
- Facts in the new lessons, checked against their sources: `*#21#` doesn't show every kind of call forwarding, so
  Useful codes says to dial `##002#` when unsure; Calls and messages says not to call back unknown numbers; a wet
  phone's battery comes out if it can; home computers on Windows 10 can get security updates until October 2027; some
  phones restart with Volume down; and a newer Android in Choosing a used phone or computer.
- Two made-up names changed: **Faya Money** (was Faya Pay, close to a real app) and **Faya Database** (was Faya Tables,
  close to Faya Sheets).

## 0.6.0

- The course plan, in [docs/DESIGN.md](docs/DESIGN.md): the units, every lesson in order (done and to come), and
  the decisions behind them.
- Units with short names, in a new order: Phones, Computers, The internet, Safety.
- Two new lessons: **Kinds of phones** (smartphones, feature phones, basic phones, and tablets; Android, iOS, and
  KaiOS; About phone) and **Kinds of computers** (desktops, all-in-ones, laptops, mini PCs, and servers; Windows,
  Linux, macOS, and ChromeOS; About this computer). Their questions have pictures to choose from.
- Lessons renamed for what they teach, with new package ids to match: Touch screens (was Touch practice), Home
  screen and buttons (Phone first steps), Mouse and touchpad (Mouse and touchpad practice), Desktop and windows
  (Computer first steps), and Files on a computer (Files and folders). Saves and scores under the old ids aren't
  kept.
- The phone lessons say they work on Android tablets too.
- Edugame Devices 0.5.0: About phone shows the Android version and the maker's look; the computer's Settings has
  About this computer.

## 0.5.0

- Learn and practise together: each Learn page now has its own tasks to try right there, under its words, with
  "Show me". The separate Practise part is gone; the Check is as before. A task done wrong (like tapping a scam
  link) can be tried again, and a wrong answer is explained.
- **Touch practice**, a game of its own (under Using a phone): tap, double tap, touch and hold, drag, scroll, swipe,
  pinch to zoom (an extra), and all together. A mouse works too.
- **Using a browser** works on a phone or a computer, in a new group, **Using the internet**. The lesson shows
  which device it's on, guesses from the screen (touch or not), and keeps the learner's choice.
- New tasks on the Learn pages: All apps (Phone first steps); choosing an icon, the desktop's right-click menu, the
  app menu, and moving a window (Computer first steps); a new folder, moving a file, and the Trash and back (Files
  and folders); the address bar, switching tabs, and a link in a new tab (Using a browser).
- Words: Flashlight, Trash, Minimize, and Maximize on the pretend devices. A device's words follow its language
  setting, so the lessons' words and tasks always give both names: "the flashlight (or torch)", "the Trash (or
  Bin)", and the Recycle Bin.
- Edugame Devices 0.4.0: the phone's Browser shows real web pages, with tabs.

## 0.4.0

- **Using a browser**, a lesson on the pretend computer: web addresses, links, Back and Forward, the address bar,
  secure and not secure pages, and tabs (middle click and Ctrl+click), on real pages from Simple English Wikipedia
  (Vikidia in French) and an Internet-in-a-Box home page, with the server's copy of Wikipedia.
- Real web pages: `tools/web-pages` and the "Update web pages" workflow fetch them from their lists, with their
  licences and credits, into `web/`.
- Edugame Devices 0.3.0: the computer's web browser.
- Edugame Kit 0.6.3 (HTML pages in content folders).

## 0.3.0

- Two lessons on the pretend computer, under Using a computer: **Computer first steps** (the desktop, the app menu,
  the taskbar, windows, the mouse's buttons, middle click and Ctrl+click) and **Files and folders** (folders, new
  folders, renaming, moving, the Bin, and saving a note). Both in English and French.
- Edugame Devices 0.2.0: the computer.
- Edugame Kit 0.6.2 (the build and the website), and its newer site menu.

## 0.2.0

- Mouse and touchpad practice, a game of its own (a package, under Using a computer): point, click, double-click,
  right-click, drag, scroll, middle-click (an extra: the wheel, a three-finger tap, or Ctrl+click), and all
  together. It asks whether the learner uses a mouse, a touchpad, or both, and explains each level for that. Any
  way of doing each thing counts.

## 0.1.0

- The first version: two lessons, Phone first steps and Scam or not?, each in Learn, Practise, and Check (80%
  passes), in English and French.
- Edugame Devices 0.1.0, the pretend Android phone the lessons use (`devices/`).
