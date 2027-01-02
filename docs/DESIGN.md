# Ember Digital Skills: design

What the course teaches, in what order, and the decisions behind it. The plan changes as lessons are made: change
this file with them. Each lesson is marked **done** (in the game), **planned** (agreed), or **proposed** (an idea not
yet agreed).

## How lessons work

- **One package per lesson.** A release has a zip for each lesson and, for each language, a bundle with all of
  them. No lesson is released on its own. Package ids follow the lesson's name (`kinds-of-phones`); until the first
  full release they can change without keeping old saves.
- **Learn and practise together.** Each Learn page explains one thing and has its own tasks to try right there, on
  the same page, on a pretend phone or computer beside it, with "Show me". Then the **Check**: scored, 80% passes. A
  task in the check counts when it's done without Show me, without skipping, and without the mistake it watches for.
- **Units are menu groups.** Each lesson's `config.menu.group` in `edugame.json`; the heading is
  `menu.<group>_heading` in `lang/`. A lesson's place in its unit is the order learners should meet it, but any
  lesson can be taken on its own.
- **The longest units have headings** (Phones, Computers, Internet, Software, and Office programs): `config.menu.heading` in
  `edugame.json`, a word in `lang/`. Numbers run on through the unit. Keep lessons with the same heading together, and
  add a heading when its first lesson is made. Shorter units don't need them.
- **Which unit a lesson goes in:** setting up and using something normally goes in that thing's unit; someone trying to
  trick or harm you goes in Safety and security (owner, 2027-01-01).
- **Lessons may overlap where it makes sense**, because learners may not do them in order, especially in different
  units. Pages can overlap, but not most of a lesson. What's taught must be the same in both (read the other lesson
  first, and change both together); how it's shown can fit the lesson it's in.
- **Phones and Computers mirror each other**: the same lesson in the same place, then each device's own lessons.
- **"Either" lessons** for what's the same on both devices (Internet, Safety and security): the learner chooses phone or
  computer, guessed from the screen (touch only: phone), always in view and easy to change. The choice is kept in
  that lesson's save only: Kolibri and Moodle keep each package's save apart.
- **Simulate** what's risky or can't be seen from inside Kolibri (the pretend devices in `devices/`); use the real
  device for touch, the mouse, and typing, and real office programs for documents.
- **Optional lessons** (`"optional": true` in a package's `config.menu`, from kit 0.6.4): marked "Optional", left out
  of the unit's "x of y done", and never offered as "Next". For extras a learner may take or leave, like shortcuts.
  Core skills (copy and paste, Undo, screenshots, finding text on a page) go in required lessons, not optional ones.
- **Fixing problems** comes last in Phones and in Computers: each task starts with something wrong, and the learner
  finds and fixes it with what the unit taught. It works as the unit's review.
- **Tips and tricks are named for what they do** ("Keyboard shortcuts"), never a grab bag called "Tips and tricks":
  a teacher should know from the name what a lesson teaches.
- **Desktops and laptops**: everything on computers works with a mouse or a touchpad, and checks count what was
  done, not how.

## Words and names

- **Unit names are short nouns**, with one exception: Safety and security (the scam lessons are about safety, the
  password and account lessons about security). In French, "Sécurité" says both. Lesson names say what they teach ("Home screen and buttons", not "first steps").
- **Device words**: the pretend devices say Flashlight, Trash, Minimize, and Maximize. A real device's words follow
  its language setting (UK English, and phones set to West African English, say Torch and Bin; Windows says Recycle
  Bin), so lessons name both: "the flashlight (or torch)", "the Trash (or Bin)".
- **Apps and programs**: lessons name the commonly used ones and their free and open-source alternatives (WhatsApp
  and Signal, Xender and LocalSend, Microsoft Office and LibreOffice). On computers, say "apps (or programs)".
- **Made up**: companies and services (Faya Mobile, Faya Money, Faya Store, FayaChat ...; never a real one, and never
  a name close to a real brand), the kola (KL), places, phone numbers with 555, and short codes. Real websites whose
  real pages we show keep their real names (Wikipedia, Vikidia, Internet-in-a-Box). Operating systems are named as
  they are (Android, Windows, Linux ...).
- **No syllabus names** in lessons: they serve several subjects and countries, and syllabi change.
- **Who uses it**: often a lab or a classroom with an Internet-in-a-Box and no central accounts, so a computer is
  shared on one account and learners' own accounts are in the server's programs (Kolibri). Many rely on mobile
  data, phones with little storage, and short codes.

## The course

### 1. Phones

Most of this unit works on tablets too: most tablets run Android, like most phones. Kinds of phones says so, and
says what needs a SIM card (calls, text messages, short codes).

#### The basics

1. **Kinds of phones** (done, `kinds-of-phones`): smartphones, feature phones, basic phones, and tablets; what every
   phone can do; Android (with each maker's look), iOS, and KaiOS; finding yours in About phone.
2. **Touch screens** (done, `touch-screens`): tap, double tap, touch and hold, drag, scroll, swipe, pinch to zoom
   (an extra), and all together. Levels, each with its best; a mouse works too.
3. **Home screen and buttons** (done, `home-screen-and-buttons`): unlocking with a PIN, apps, all apps, Back, Home,
   Recent apps, the notification panel and quick settings, Settings. To add: screenshots.
4. **Typing on a phone** (done, `typing-on-a-phone`): the on-screen keyboard (Edugame Devices' own, like Gboard:
   letters, Shift once and Caps lock, numbers and symbols, Delete); accents by touch and hold; suggestions,
   autocorrect, and undoing it; the cursor, selecting a word, the edit menu (Cut, Copy, Paste, Select all), copying a
   message and pasting it in another chat. Sliding on the space bar moves the cursor (said in passing; Phone shortcuts
   practises it). A real keyboard types in the pretend one too.
5. **Phone settings** (done, `phone-settings`): Display (brightness, dark theme, text size, screen timeout), Sound
   and vibration (Sound, Vibrate, Silent; each volume; Do not disturb, and alarms still ringing), Battery (Battery
   saver; what uses the most), Accessibility (TalkBack and its double tap, turning it off when it's on by mistake,
   magnification by triple tap) on a page about seeing, then a page about hearing, moving, and writing by voice (live
   caption, mono audio, the touch and hold delay, the keyboard's microphone). Wi-Fi and mobile data are in Networks and
   Data. Accessibility has no lesson of its own (owner, 2027-01-02): each setting is taught where it's used. Captions come
   back in Media players, and describing a picture is in Pictures and tables.
   To add: a short page on permissions, because Settings is where people first meet the word (owner, 2027-01-02): what a
   permission is, where the list is (often under Privacy; each maker names it differently), and turning one off. Permissions
   then grow over three lessons: this page; Camera and sensors (who is using the camera, microphone, and location); and
   Installing apps (what a new app asks for, and whether it needs it).

   Then **Camera and sensors** (planned, last in The basics; the numbers after it move up when it's made): one part of the
   phone does different jobs in different apps. Six pages: what's in a phone (camera, microphone, motion, light, location,
   and fingerprint sensors, and vibration; cheaper phones leave some out); one camera, many jobs (photos, video calls,
   scanning papers, translating signs, QR codes); QR codes (scanning one, reading the address before opening it, joining
   Wi-Fi, linking a device); movement and place (turning the screen, the compass, and GPS, which works without the
   internet even when the map doesn't); fingerprint and face (setting them up, why a PIN is still needed, where the
   fingerprint is kept); and who's using them (the dot on newer phones, and the permissions for these parts, building on
   Phone settings). Taking good photos is in Creative programs, and scanning in PDFs and scanning.

#### Files and apps

6. **Files on a phone** (done, `files-on-a-phone`): the Files app (categories, internal storage, DCIM, Download),
   touch and hold to select, Move, Copy, Rename, Delete, the Trash (or Bin), and freeing space (videos take the
   most; the Trash still takes space until it's emptied). Many people don't know how, and phones with little
   storage fill up.
7. **Storage and SD cards** (done, `storage-and-sd-cards`): Settings › Storage (used, free, and what's using it;
   GB and MB), the SD card in Files, moving videos to it (move, not copy; apps mostly can't go there), ejecting it,
   and fake cards.
8. **Installing apps** (done, `installing-apps`): what a store is (Google Play and the App Store named; Faya Store is
   made up); searching, and reading an app's page (maker, size, rating, downloads, reviews, ads); installing on Wi-Fi;
   not enough space (uninstall what isn't used); permissions (does it need this for what I want? a flashlight (or
   torch) that asks for contacts; changing them in Settings › Apps); uninstalling, three ways. Fake apps (Safety and
   security) and Choosing apps (Software) reuse the store and its apps (`storeApps` in lessons.js).
9. **Sharing apps** (done, `sharing-apps`): getting apps from other people, the way most do (Xender and Quick Share
   named; Faya Send, made up, is the same one as on the computer): no mobile data, install files (`.apk`), "Install
   unknown apps" (allow one app, then turn it off again), the risks (changed, incomplete, or old copies; money apps only
   from the store), Android's developer verification (a few countries from September 2026, others from 2027:
   unregistered apps need a setting, a restart, and a day's wait), and open alternatives (LocalSend, F-Droid's Nearby, a
   library of apps on an Internet-in-a-Box).

#### Calls, messages, and codes

10. **Calls and messages** (done, `calls-and-messages`): the Phone app (Keypad, Recents, Contacts), calling and ending a
    call; **two SIM cards** (one SIM at first, then the dual-SIM tray, whose second place takes a SIM or a microSD card,
    and choosing a SIM for a call); answering and declining, missed calls, and ringing once on purpose to ask for a call
    back (explained, without a local name for it), but never calling back an unknown number; saving a contact from
    Recents, Message from a contact, calling from Messages, and what a text costs (160 letters a message); **emergency
    calls**: Emergency call on the locked phone, 112 (built into mobile phones, and passed on by many networks, but not
    everywhere: learn your own country's numbers), realistic expectations (help can be far, slow, or not come; save the
    numbers of help nearby; never test or joke), emergency contacts (Settings › Safety and emergency) shown on the
    locked phone, and information and service numbers in general (no country's numbers).
11. **Chat apps** (done, `chat-apps`): FayaChat, like WhatsApp; why most people use a chat app (data or Wi-Fi costs less
    than text messages); ticks, and a message that waits for the internet; voice notes and photos, and what uses the
    most data; groups (who sees what, mute, leave one you didn't ask for); forwarding, and "Forwarded many times";
    WhatsApp, Telegram, and Signal, and end-to-end encryption; blocking and reporting a stranger, and never sending a
    code (Account theft goes further).
12. **Short codes** (done, `short-codes`): what a short code is (works on any phone, no internet); each carrier
    has its own, so these are made up (Faya Mobile's `*555#`, Faya Telecom's `*444#`) and learners find their own
    carrier's; answering a menu, confirming before paying, Back, and menus that close (said, never timed: learners
    have all the time they need); a data bundle; airtime from a scratch card (`*555*number#`) and keeping its number
    secret; mobile money by code (reading the name on the confirm screen, saying No to a wrong number, never telling
    anyone the PIN); on a dual-SIM phone, a code goes to the chosen SIM's carrier.
13. **Useful codes** (done, `useful-codes`): codes that are the same on every GSM phone and network (`*#06#` for the
    IMEI, two on a dual-SIM phone; `*#21#`, `##002#`, and `**21*number#` for call forwarding; `*#21#` misses calls
    forwarded only when busy or unanswered, so `##002#` is the safe one); finding your own number (About phone often
    says Unknown, then the carrier's code); never dialling a code someone sends you, and what to do if you did; short
    numbers that send texts (subscriptions that cost airtime; STOP often ends them, or ask the carrier); the SIM PIN
    (`**04*old*new*new#`) and the PUK: three wrong PINs lock the SIM, and ten wrong PUKs end it for good.

#### Shortcuts and troubleshooting

14. **Phone shortcuts** (done, optional, `phone-shortcuts`): split screen, editing quick settings, pressing Power twice
    (the camera, or the flashlight (or torch), in Settings › Gestures), sliding a finger along the space bar to move the
    cursor while typing, and gesture navigation (explained: the pretend phone keeps its three buttons, since a real back
    swipe would leave Kolibri).
15. **Fixing problems on a phone** (done, `fixing-problems-on-a-phone`, the unit's review): no internet (airplane mode,
    Wi-Fi and data off, a finished bundle), a local page (`box.lan`) that won't open while mobile data is on (reported
    on many Android phones: when the Wi-Fi has no internet, everything goes by mobile data), a full phone whose camera
    won't save, a frozen app, no sound, a phone that doesn't ring, TalkBack on by mistake, and a slow phone (restart
    it); the habits: read the message, one thing at a time, restart, update, search for its exact words, and ask well; a
    factory reset is last, and erases everything. Any way of fixing a problem counts.

### 2. Computers

#### The basics

1. **Kinds of computers** (done, `kinds-of-computers`): desktops, all-in-ones, laptops, Chromebooks, mini PCs like
   the Raspberry Pi, and servers (an Internet-in-a-Box is a Raspberry Pi working as a server); Windows, Linux, macOS,
   and ChromeOS; finding yours in About this computer.
2. **Mouse and touchpad** (done, `mouse-and-touchpad`): point, click, double-click, right-click, drag, scroll,
   middle-click (an extra, also Ctrl+click), and all together. It asks mouse, touchpad, or both, and gives tips for
   that.
3. **Desktop and windows** (done, `desktop-and-windows`): the desktop, the app menu, the taskbar, windows (minimize,
   maximize, restore, move, resize, close), the mouse's buttons, the desktop's right-click menu. To add: shutting
   down and restarting.
4. **The keyboard** (done, `the-keyboard`): the pretend computer has a keyboard under its screen (QWERTY, AZERTY in
   French), to click or to copy on your own: some keys never reach a web page, and many laptops and Chromebooks leave
   some out. Enter, Backspace, Esc, Shift and Caps Lock, arrows, Home, End, and Delete; the shortcuts everyone uses:
   select all, copy, cut, paste, Undo, save; screenshots (Print Screen, and other systems' ways). Touch typing is Lit
   Typing.
5. **Computer settings** (done, `computer-settings`): Display (brightness, text and app size, night light, dark
   mode), Sound (the taskbar's sound button, volume, mute, what to check when there's no sound), Power (screen off,
   sleep, energy saver; sleep or shut down), Accessibility (a screen reader, shown as words at the bottom of the
   screen; the magnifier; high contrast; a browser's page size and reader view) on a page about seeing, then a page about
   hearing and the keyboard (live captions, sticky keys, the on-screen keyboard, voice typing). Wi-Fi is in Networks.
   To add: a page on the camera, microphone, and fingerprint reader, which many computers don't have: choosing which
   microphone to use, covering or switching off the camera, and plugging in a webcam. No lesson of its own.

#### Files and programs

6. **Files on a computer** (done, `files-on-a-computer`): folders and places, Back and Up, new folders, renaming,
   moving and copying, the Trash, saving a note.
7. **Drives and file paths** (done, `drives-and-file-paths`): drives (the computer's own, USB drives; Windows'
   letters, C:), paths (`/home/aminata/Documents` on Faya OS, `C:\Users\...` on Windows; typing one in Files),
   copying to and from a USB drive (dragging to another drive copies), ejecting it safely, and programs on someone
   else's drive.
8. **Installing programs** (done, `installing-programs`): the store (Faya Store), installer files from the maker's own
   website, never cracked programs, the admin prompt (did I start this, and who made it?), unwanted extras (Custom,
   not Quick), and uninstalling (deleting the icon isn't enough). The programs and the extras are made up.

#### Sharing, printing, and connecting

9. **Shared computers** (done, `shared-computers`): on one shared account (the usual set-up), take your files with you
   and empty the Trash, sign out of websites and the server's programs (closing the window isn't enough), don't let
   the browser save passwords, private windows and what they don't hide; where people have their own accounts,
   locking the screen, signing out, and Guest. The websites are made up (Faya Mail, Faya Class).
10. **Printing and PDFs** (done, `printing-and-pdfs`): Ctrl+P in any program, the preview, choosing the printer, pages,
    copies, black and white, and both sides; Save as PDF, and why; when nothing comes out: look at the printer, and
    the print queue instead of clicking Print again; drivers in passing.
11. **Phone and computer together** (done, `phone-and-computer-together`): the cable, and choosing File transfer on the
    phone; the phone under Drives in Files, and copying photos from DCIM › Camera; sending files over the same Wi-Fi
    with no internet (LocalSend is named; the pretend app is Faya Send); charging from a computer, and Charging only on
    one you don't know.

#### Shortcuts and troubleshooting

12. **Keyboard shortcuts** (done, optional, `keyboard-shortcuts`): Alt+Tab, showing the desktop (Windows key+D), Ctrl+F,
    tabs (Ctrl+T, Ctrl+W, and Ctrl+Shift+T to reopen one), and page size (Ctrl and +, −, 0). On the pretend keyboard,
    since a real browser keeps some of these for itself.
13. **More with windows** (done, optional, `more-with-windows`): two windows side by side (dragged to an edge, or the
    Windows key and an arrow), and more than one desktop.
14. **Fixing problems on a computer** (done, `fixing-problems-on-a-computer`, the unit's review): a program not
    responding, a window that disappeared, a password that's "wrong" (Caps Lock), no sound, Wi-Fi off, a USB drive that
    doesn't show up, a file with no program to open it, and restarting a slow computer; the habits: read the message,
    one thing at a time, restart, search for its exact words, and ask well.

### 3. Internet

#### The basics

1. **Using a browser** (done, `using-a-browser`, either device): addresses, links, Back and Forward, the address
   bar, secure pages, tabs; real pages from Wikipedia (Vikidia in French) and an Internet-in-a-Box. To add: finding
   text on a page.
2. **Networks** (done, `networks`, either): Wi-Fi, routers, and joining a network; the internet as networks joined
   together; a local network with a server (an Internet-in-a-Box, a school's Kolibri) that opens with no internet
   and costs no data, and its own copy of Wikipedia; what "Connected, no internet" means; hotspots and whose data
   they use; local addresses (`box.lan`, `192.168.1.1`) and leaving a router's settings to whoever looks after it. Phone and computer settings turn
   Wi-Fi on, Phone and computer together uses the same network, and Hardware has the Ethernet port: they point
   here. If networking grows to two or three lessons, the unit could become "Network and internet", as in
   settings menus.
3. **Data: sizes and speeds** (done, `data-sizes-and-speeds`, either): KB, MB, and GB, and how big things are;
   bundle sums; what uses data (video most), Data usage; saving data (Data saver on a phone, Metered connection on a
   computer, lower video quality); 2G to 5G, Mbps, bits and bytes, and download times. Here rather than in Hardware:
   most learners meet these words in data bundles.
4. **Searching** (done, `searching`, either): Faya Search (made up) in the address bar; results (title, address,
   words); key words, not questions; Did you mean; ads (marked, paid for) and a look-alike with a made-up address
   promising a cure; quotes, minus, and `site:`. It searches the real pages the course already has
   (`web/<language>/_search.json`, made by `tools/web-pages/search_index.py`), and the scenario adds the ads and
   look-alikes.
5. **Downloading files** (done, `downloading-files`, either): opening or saving, and saving a picture; the real button or an ad;
   finding the file again, and a second copy; checking the end of its name before opening it; a download that stops, its
   size, and Wi-Fi. Files land in the device's own Downloads (`devices/downloads.js`). Finding the file is also in both
   Files lessons, endings in File types and default apps, and the dangers in Fake apps, and Viruses and malware.

#### Accounts

6. **Accounts and signing in** (done, `accounts-and-signing-in`, either): creating an account or signing in; usernames
   (taken ones), and long passwords of three or four words, a different one for each account; showing what you typed,
   and capitals; a forgotten password, with a code by text message; the phone number that codes go to, changed before
   the old SIM goes; signing out (Shared computers has more). Two-step verification is its own
   lesson, and the attacks are in Account theft. It says what an email address is for, since many websites ask for one. Passwords follow NIST SP 800-63B-4 (2025): length, not mixed characters, and no changing them every
   few months. The websites (Faya Class, Faya Library, Faya Jobs) are made up (`devices/site.js`).
7. **Password managers** (done, `password-managers`, either): strong passwords are hard to remember. Remember a few (the
   phone's PIN, the password manager's own, your main email, your mobile money PIN), and let the manager make and keep
   the rest, with the master password on paper, kept safe. It fills in only on the right address, so nothing offered is
   a warning; passwords used twice, and which to change first; passkeys in a few words (more in Two-step verification). KeePassDX and KeePassXC
   (offline), Bitwarden, and the phone's or browser's own are named; the one in the lesson, Passwords, is made up.
8. **Two-step verification** (done, `two-step-verification`, phone, where the codes come): why a second proof (2FA); all the
   common kinds: codes by text message, call, or email; an authenticator app (added and used: `devices/signin.js`);
   approving on the phone by choosing a number, and No when nobody asked; passkeys and security keys, the strongest,
   since they don't work on a fake page; a chat app's PIN; backup codes on paper, and moving to a new phone. Text
   messages are weaker, but much better than nothing (the order follows CISA's). Google's and Microsoft's apps are named,
   and Aegis and Ente Auth (open source). Codes from Authenticator stay good here, so nobody is hurried.

#### Everyday tasks

9. **Email** (done, `email`, either): Faya Mail, a made-up webmail (`devices/mail.js`). The address, and why this is the account
   to protect first; reading and replying, and writing to an office; To, a subject, and Drafts; attachments, the biggest
   size, and a file nobody expected; Reply all, Cc, and Bcc; spam, a good email in Spam, and Unsubscribe. It comes right
   after the accounts lessons (owner, 2027-01-01). It teaches attaching a file in full, as Online forms does.
10. **Online forms** (done, `online-forms`, either): boxes, lists, round buttons, tick boxes, and stars; what a form says
    when something is wrong (a phone number, a date as DD/MM/YYYY); checking the answers before sending, sending once,
    and keeping the number it gives; choosing a file, and the biggest size; giving only what's needed (a box ticked
    already, never a PIN or another account's password).
11. **Shopping online** (done, `shopping-online`, either): Faya Market (made up, `devices/shop.js`): the whole cost with
    delivery, ratings, and the description; the basket, and a box that's ticked already; cash, mobile money (the PIN only in
    the phone's own question, with its amount and name), and cards; the order number, looking before paying, and returns;
    buying from a person (see it first, a busy place by day, no deposits), as police and consumer advice says. Fake shops
    are also in Is this site real?, and Scam or not?.
12. **The cloud and backups** (done, `the-cloud-and-backups`, either): Faya Cloud (made up, `devices/apps/cloud.js`): what the
    cloud is, and uploading; sharing with people or by link, to look or to change; a backup is a second copy somewhere else,
    and one that happens by itself on Wi-Fi; a copy on a USB drive (computer) or an SD card (phone), and where to keep it;
    the Trash, folders that are the same everywhere, and restoring on a new device. Nextcloud (open source) is named.
    Copying to a card and a drive are also in Storage and SD cards, and Drives and file paths.

#### Talking and sharing

13. **Video calls** (done, `video-calls`, either): Faya Meet (made up, `devices/apps/meet.js`; drawings of people, never the real
    camera or microphone): joining with a code, muted; unmuting to answer, Raise hand, chat, and echo; the camera, light, and
    what's behind you; sharing one window, and stopping; data (about 800 MB to more than 2 GB an hour with a group, about
    30 MB with sound only: Zoom's published figures), and leaving. Jitsi Meet (open source) is named.
14. **Social media** (done, `social-media`, either): Faya Friends (made up, `devices/social.js`): how a feed chooses what you see
    (its order really follows what the learner likes and hides); adverts, paid partnerships, and influencers; real and false
    pages, and unfollowing; a page for a business or a group, a good post, and an unhappy customer; comparing yourself,
    and seeing only people who agree. Who sees your posts is in Privacy, and bullying and blocking in Digital wellbeing.

#### Checking and using information

15. **Is this true?** (done, `is-this-true`, either): stopping before sharing; who wrote it, why, and when; checking in
    other places (a false claim about malaria, answered by the real Wikipedia or Vikidia page, found with Faya Search);
    how Wikipedia works, and its sources; old or made-up photos, copied voices, and putting a mistake right. It follows
    the SIFT moves (Mike Caulfield: stop, investigate the source, find better coverage, trace claims). The false claims
    are harmless ones, and never about politics or real people.
16. **Using others' work** (done, `using-others-work`, either): Faya Pictures (made up, `devices/library.js`): copyright, and
    asking; Creative Commons licences, and finding a picture by what you want to do with it; a credit's four parts (title, maker,
    where it is, and licence, as Creative Commons recommends); your own words, quoting, and plagiarism; a licence for your
    own work, and music in videos. Laws differ, so it says "in nearly every country" and "many countries". Software
    licences are in Open source software.
17. **AI chatbots** (done, `ai-chatbots`, either): Faya AI (made up, `devices/apps/assistant.js`: answers we wrote, not an AI, and
    it says so): asking clearly, and asking for changes; wrong answers that sound sure ("Are you sure?" gets another wrong
    one), checked on the bus company's own website; what not to type, and the setting that keeps chats; learning with it rather
    than handing in its work, saying that you used it, ages, and talking to a person when it matters.

### 4. Safety and security

Every "is this a trick?" lesson is here, by the trick rather than by where it happens; lessons in other units teach
the skill and point here.

1. **Scam or not?** (done, `scam-or-not`, phone): signs of a scam in messages and web pages, deleting one without
   tapping its link, checking in the real app.
2. **Is this site real?** (done, `is-this-site-real`, either): the site's real name, just before the first single /;
   look-alike letters, added words, and other endings; what the lock does and doesn't say; seeing where a link goes
   before opening it (hover, or touch and hold), short links, and QR codes; what a page wants (hurry, secrets, money
   first); leaving it and typing the address you know; what to do after being tricked.
3. **Fake apps** (done, `fake-apps`, phone): copies in the store (who made it, downloads, and the worst reviews), some of
   them ads; SMS, Accessibility, and Device admin; install files and "Gold" versions, and updates only from the store;
   empty promises (free data, loans with a fee first, easy earnings); getting rid of one, and changing what it saw.
4. **Account theft** (done, `account-theft`, phone, where the codes come): a code, or "Are you signing in?", that nobody
   asked for; "send me the code" from a friend's stolen account, and from "support"; linked devices and QR codes;
   getting a chat account back (the new code throws the thief out; WhatsApp's wait of up to 7 days for an unknown PIN),
   and warning friends; another account whose password was changed; a number moved to another SIM. Setting up
   two-step verification is in Internet.
5. **Privacy** (done, `privacy`, either): personal information, and what small pieces say together; who can see a post
   and a profile; photos (the background, the place, and asking the people in them); cookies, permissions, and what a
   private window does and doesn't hide; closing old accounts, lending a phone, other people's information, and someone
   who demands your passwords. Faya Friends, a made-up website, is where learners post.
6. **Viruses and malware** (done, `viruses-and-malware`, either): kinds of malware and real signs (being slow isn't one);
   how it gets in (strange apps, cracked programs, attachments, USB drives, old software); the protection that's built
   in, scanning, and removing, in Security, a made-up app; false warnings with a number to call; what to do, in order,
   and ransomware (backups on a drive that's unplugged, and not paying). Backups have more in The cloud and backups.
7. **Digital wellbeing** (done, `digital-wellbeing`, phone): screen time and daily timers (time on a screen isn't bad in
   itself); notifications, and streaks; sleep, and bedtime mode; bullying (don't answer, keep a screenshot, block and
   report, tell someone), and standing by others; threats to share private photos (never pay, tell someone today; Take
   It Down and StopNCII), and strangers who want secrets or to meet. No helpline numbers: they differ by country.

### 5. Hardware

Before Software: together they show the difference (owner, 2027-01-02; it was after it), so Software leads into the
units about programs. These lessons are on a pretend **workbench** (Edugame Devices'
`bench`, `device: "bench"`): cables to plug in, mains plugs and sockets, a phone's port and SIM tray, and a
computer's parts. A thing goes in by dragging it or by tapping it and then its place; a wrong place says why. Our own
drawings, no makers' names. Each lesson starts with what keeps you and the device safe.

1. **Setting up a computer** (done, `setting-up-a-computer`): the parts of a desktop; USB-A (blue: USB 3), USB-B
   (printers; Mini-USB and Micro-USB), and USB-C, with a cable's two ends; screens (HDMI, DisplayPort, VGA, and
   adapters); Ethernet, the sound sockets' colours, power, and the power button; older ports to recognise (PS/2,
   serial, DVI, Mini DisplayPort), with no questions about them. The check finds ports with their names hidden.
2. **Phone chargers, cables, and slots** (done, `phone-chargers-cables-and-slots`): USB-C, micro-USB, and Lightning
   from the phone's side; watts and fast charging, charge-only cables, fake chargers, power banks, a clean port, and
   swollen batteries; the SIM tray (the tool, nano, micro, and standard SIMs, dual SIM and the shared SIM 2 or SD
   place, eSIM); OTG adapters (back to Drives and file paths).
3. **Power and plugs** (done, `power-and-plugs`): West Africa's mains (220 to 240 V, 50 Hz) and plugs by country
   (UK-style G, Euro C/E/F, round-pin D, US A on imported things, universal sockets); plug adapters, and never
   forcing a two-pin plug into a UK-style socket; labels: 100-240V chargers need only a plug adapter, 110/120 V
   things need a voltage converter; surges, surge protectors, stabilisers, UPSs, unplugging in power cuts, and
   overloaded power strips; charging centres: charge a power bank there, use your own charger, and deny data access.
   One lesson for now; it could split in two (plugs and voltage; power problems and charging centres) if it grows.
4. **Inside a computer** (done, `inside-a-computer`): safety (unplug, static, never open a power supply), the
   motherboard, the CPU and cooler (in that order), RAM compared with storage, drives (HDD, SATA SSD, NVMe) and their
   speeds, the power supply and its cables, the graphics card (built-in graphics are enough for most), and laptops
   and phones (soldered RAM and storage, one chip). Putting a desktop together is the check.
5. **Choosing a used phone or computer** (done, optional, `choosing-a-used-phone-or-computer`): RAM and storage in an
   advert (with a guide for 2026: change it as the years go by), and looking in Settings, not at the sticker; whether it
   still gets updates (Windows 10's normal updates stopped in October 2025, and the security updates people can sign up
   for stop in October 2027; Linux on older computers; an SSD for a slow one); trying a phone (your own charger and SIM
   card, a swollen back, `*#06#`, and never one locked to the last owner's account) and a laptop (power, USB ports,
   sound, keys, the battery) before paying; and prices too good to be true. Prices are made up, in kola.
6. **Looking after devices** (done, `looking-after-devices`): heat, the battery's worst enemy, and charging habits;
   cleaning (off and unplugged, a soft cloth and a dry brush, never spray or metal); water (off, battery out if it comes
   out, no charging, no rice) and falls; e-waste (mend or give first; a repair shop where there's no collection; erase
   it before it goes); posture, eyes, and ears.

### 6. Software

On a phone or a computer (the learner chooses), with tasks for each where they differ. The first of three units about
programs, from general to specific: then Office programs, and Creative programs. Two headings: How software works, and Everyday
apps.

#### How software works

1. **What software is** (done, `what-software-is`): hardware and software; the operating system and apps, in more depth
   than the Kinds lessons (an app is made for a system); versions, and comparing them (4.12 is newer than 4.9);
   closing an app that's stuck, restarting, and telling a software problem from a hardware one.
2. **Open source software** (done, `open-source-software`): source code, read in a small made-up app (Faya Sums); why
   it matters, and why it isn't always better; free, "free with ads", free to start, and pirated; licences (MIT and
   GPL), read in the app's LICENSE file. LibreOffice, GIMP, and VLC are named beside the paid programs they replace.
3. **Choosing apps** (done, `choosing-apps`, phone): two or more apps for each job in Faya Store, compared by maker,
   rating (and how many people gave it), reviews, and size; ads at the top of the results; well-known apps with their
   open alternatives, and F-Droid; permissions that the job doesn't need; Lite versions; and when a website is enough.
   The apps in the store are made up. Installing, uninstalling, and sharing apps are in Phones and Computers.
   Planned: a short page on the main kinds of app, and the units that teach them.
4. **File types and default apps** (done, `file-types-and-default-apps`): extensions (.jpg, .mp3, .pdf, .docx ...);
   programs (.apk, .exe, .deb, .dmg), one disguised as a photo (`photo.jpg.apk`), and hidden extensions on a computer;
   Open with, once or always; default apps; a new name doesn't change what's inside.
5. **Updates** (done, `updates`): why they matter (security holes first), where real ones
   come from; over Wi-Fi on a phone, and Metered connection on a computer; restarting, and never turning it off in the
   middle; devices that stop getting them. A page on **drivers**: small programs that let the computer use a piece of
   hardware; most come with updates or when you plug something in; when one is missing, something just doesn't work (no
   sound after reinstalling, a printer it can't find); get them only from the system's updates or the maker's own
   site; never a "driver updater" or "PC booster" (a false "Your drivers are out of date!" pop-up to close; on the
   phone, a web page that says it found viruses). On phones they come with system updates. Not a lesson of its own:
   too little to practise. Setting up a computer, Printing and PDFs, and Fixing problems on a computer mention drivers
   where they come up.

#### Everyday apps

Each on a phone or a computer. Apps that most devices have, or that most people need.

6. **Calculator** (done, `calculator`): percentages and discounts, sharing a cost, and brackets; why a basic calculator can say 20 and a
   scientific one 14 for 2 + 3 × 4; and whether an answer makes sense. The pretend calculator has both kinds. OpenCalc and
   Qalculate! are named.
7. **Calendar, clock, and weather** (done, `calendar-clock-and-weather`): planning a day. Events, things that repeat, and sharing a calendar; reminders;
   alarms and timers; reading a forecast (what a 60% chance of rain means), and why a weather app asks where you are
   (you can type your town instead). Most phones don't ring an alarm when they're switched off. Etar and Thunderbird are named.
8. **Maps and directions** (done, `maps-and-directions`): finding a place, directions, a map saved for offline, and who sees where you are. Say
   plainly that **OpenStreetMap** is a map of the world that anyone can add to, and that many apps use its data (Organic
   Maps, CoMaps, OsmAnd): a village or a school added once can appear in all of them. Google Maps is named too. The learner
   adds a school in Faya Maps, and finds it in Faya Walks, which has the same map.
9. **Translation** (done, `translation`): typing, speaking, and the camera; languages saved for offline; when not to trust it (a
   medicine, a contract). The learner translates a sentence back to find a word with two meanings. Between this language and
   French (English for French speakers). Offline Translator and Firefox are named.
10. **Notes, documents, and ebooks** (planned): the right kind of file for the job. Notes and lists in plain text (.txt);
    Markdown (.md): plain text with simple marks; .docx and .odt in short (Office programs teaches them); ebooks
    (.epub): text that fits the screen, text size, and bookmarks; PDFs in one paragraph, leading to the next lesson.
11. **PDFs and scanning** (planned): what PDFs are, and searching them; scanning papers (flat, in good light, the edges and
    the turn, several pages in one PDF, a clear name; on a computer, a printer with a scanner, or a phone's scan sent over;
    FairScan, open source with no ads, is named); filling in and signing; joining, and taking out pages; hiding private
    details properly; why changing a PDF's words is hard, and changing the original and exporting again is better.
    LibreOffice Draw, Acrobat, and BentoPDF (open source; files stay in the browser) are named. Printing and PDFs keeps
    its page on what a PDF is. Scanning was going to be a lesson in Phones, but it's one use among many (owner, 2027-01-02).
12. **Media players** (planned): music, podcasts, audiobooks, and video. Kinds of file (.mp3, .m4a, .ogg, .wav, .flac; .mp4, .mkv,
    .webm), their size and quality, and why one sometimes won't play; streaming or downloading, and the data each uses;
    speed, subtitles, a sleep timer, and bookmarks. VLC first, and AntennaPod for podcasts (both open source).

Considered and left out: mobile money (Short codes teaches it) and a lesson on taking notes (in lesson 10).

### 7. Office programs

Several lessons for each program, on the computer, in **pretend office apps** in Edugame Devices (owner,
2026-12-26): Faya Writer first, then a spreadsheet and slides. Like every other lesson, each task is checked as the
learner works, with Show me, offline, on any device. Printing is Computers' Printing and PDFs.

**Three optional lessons check a real file** (planned; owner, 2027-01-02), the last in Documents, Spreadsheets, and
Presentations: learners start from a template (.docx, .xlsx, or .pptx), change it in any real program, and choose the
file in the lesson, which reads it on their own device and sends it nowhere. Documents comes first. Kolibri's frame
blocks downloads, and has no resource type for office files, so how learners get the template is still being tried out:
see "Real files in Kolibri" below.

Real programs to name: LibreOffice (Writer, Calc, Impress, and Draw and Base where they fit) beside Microsoft's and
Google's; on Android, Collabora Office, which is built on LibreOffice; for working together, Collabora Online. They're open
source and free for anyone, which is why they're named: never point to one school's or project's own server or box.
Microsoft Publisher was retired in October 2026.

1. **Office basics** (done, `office-basics`): one required lesson, first, about one school fair: its letter, its costs, and its talk. Which program for which job (databases and drawings
   mentioned); opening from Files and from File › Open; Save, Save as, and programs that save as you type; file types you
   can change (.docx, .odt, .xlsx, .ods, .pptx, .odp) and PDFs to share; what's the same in all of them (the File menu,
   Undo, Print, and copying from one to another). Each program's own first lesson keeps its share of this, because
   people may start there.
2. **Documents** (Faya Writer, a pretend word processor: a real editable page):
   1. **Writing a document** (done, `writing-a-document`): what a word processor is (Faya Writer is made up; real
      ones named: LibreOffice Writer, Microsoft Word, Google Docs, WPS Writer), typing, Enter for a new paragraph,
      the cursor, selecting and typing over, Backspace, Undo and Redo, saving (a name, Documents, .odt or .docx),
      opening a document from Files, and saving again.
   2. **Formatting text** (done, `formatting-text`): select first, then Bold, Italic (Underline said, used little);
      paragraph styles (Title, Heading, Normal text) rather than big bold text; centring, text size in points, text
      colour; bulleted and numbered lists.
   3. **Checking a document** (done, `checking-a-document`): Spelling (Change, and Ignore for names), find and
      replace (and reading it over after), and exporting a PDF to share while keeping the .odt or .docx to change.
   4. **Pictures and tables** (planned): inserting a picture, describing it for people who can't see it (alt text), a
      simple table.
   5. **Page layout** (planned): margins, page size, page breaks, headers and footers, page numbers.
   6. **A letter and a CV** (planned): putting it together, from a template.
   7. **Check a real document** (planned, optional): a real file, made in any program.
3. **Spreadsheets** (Faya Sheets, a pretend spreadsheet: columns A to H, rows 1 to 15):
   1. **Spreadsheet basics** (done, `spreadsheet-basics`): what a spreadsheet is (real ones named: LibreOffice Calc,
      Microsoft Excel, Google Sheets, WPS Spreadsheets), cells, columns, rows, and cell names; typing words and
      numbers (numbers without the money's name), Enter and Tab, changing a cell, the formula bar; ranges and the
      Sum, Average, and Count under the grid; saving as .ods or .xlsx, and what .csv is; opening it again,
      saving again, and a PDF.
   2. **Formulas** (done, `formulas`): = and `+ - * /`, using cells' names; SUM (and AVERAGE, MIN, MAX, COUNT),
      ranges, AutoSum; the fill handle, and formulas that change their cells as they're copied; answers that update;
      errors (#NAME?, #DIV/0!, #ERROR!). Functions have English names; the lesson says real spreadsheets in other
      languages may name them in that language.
   3. **Sorting and formatting a table** (done, `sorting-and-formatting`): a bold, centred heading row; number
      formats (money in kola, percent) that change the look, not the number; sorting rows with every column
      selected, never one column alone.
   4. **Charts** (planned): a column chart and a pie chart from a table.
   5. **$ and bigger tables** (planned): absolute cells ($D$7, already used in Sorting's share column), freezing the
      heading row, filters, and when a spreadsheet isn't enough: what a database is (LibreOffice Base and Microsoft
      Access named).
   6. **A budget** (planned): a spreadsheet of money in and out, from start to end.
   7. **Check a real spreadsheet** (planned, optional): a real file, made in any program.
4. **Presentations** (Faya Slides, a pretend presentation program). The lessons share one made-up talk, about a school
   garden:
   1. **Making slides** (done, `making-slides`): what a presentation is (real programs named: LibreOffice Impress,
      Microsoft PowerPoint, Google Slides, WPS Presentation); typing in a slide's boxes; new slides and layouts, one
      idea each; putting slides in order, deleting, Undo; saving as .odp or .pptx, and checking on the other computer;
      opening it again, and saving again; sharing slides as a PDF (a page each) or as images (.png or .jpg, a file each;
      LibreOffice Impress exports only the slide you're on).
   2. **Designing slides** (done, `designing-slides`): the main words only (about five points at most); text of 24 or
      more, and contrast; one theme for every slide; a picture clear of the words, resized by its corner.
   3. **Giving a presentation** (done, `giving-a-presentation`): the slideshow and its keys (right, left, Esc, B),
      notes, presenter view (`scenario.projector`), joining a projector, facing the people, practising with a clock,
      and backups (a PDF, a USB drive, notes on paper).
   4. **Charts and tables in slides** (planned): one clear chart instead of a table of numbers.
   5. **Transitions and animations** (planned): what they're for, and why to use few.
   6. **A talk from start to end** (planned): from an outline to the slideshow, putting it all together.
   7. **Check a real presentation** (planned, optional): a real file, made in any program.
5. **Working together** (last, once people have used all three programs):
   1. **Editing together** (planned): sharing a document, who can view or change it, seeing others type, and earlier
      versions. Collabora Online, Google Docs, and Microsoft 365 named.
   2. **Comments and changes** (planned): commenting, suggesting changes, and accepting or rejecting them, online or by
      sending a file back and forth.
   3. **Making a form** (planned): good questions, sharing it, and answers that arrive as a spreadsheet.

**Real files in Kolibri** (tested in Kolibri 0.19.5 with Chromium, 2027-01-02): a lesson's frame is
`sandbox="allow-scripts allow-same-origin"`, so a normal click on a file in the lesson's zip does nothing, nor do
`download`, `target="_blank"`, or `window.open`. Ctrl+click, Shift+click, and the middle button do download it, if the link
has no `download` attribute, and so does the file's own address in a new tab. Choosing a file and reading it in the lesson
works, and so does copying formatted text. Still to try: Firefox, phones, and the Kolibri app for Android.

### 8. Creative programs (planned)

Pictures, drawings, posters, sound, and video (owner, 2027-01-02). Sound and video are pretend, as in Video calls: a drawn
sound wave with the words on it, and drawn scenes for clips. Nothing uses the real camera or microphone.

| Job | Adobe | Open source | Others |
|---|---|---|---|
| Photos | Photoshop | GIMP | Paint, Paint.NET |
| Drawings and logos | Illustrator | Inkscape, LibreOffice Draw | Affinity |
| Posters, books, and magazines | InDesign | Scribus, LibreOffice Draw | Canva, Affinity |
| Sound | Audition | Audacity | the phone's recorder |
| Video | Premiere Pro | Kdenlive; LibreCuts on Android (a beta in 2026) | DaVinci Resolve, CapCut, VN, YouTube Create |

1. **Creative basics** (planned): which program for which job, and why so many are like Adobe's (the table above); pixels and
   shapes (raster and vector); layers; the file you keep to change and the one you share (.jpg, .png, .svg). Part of a page
   on 3D and technical drawing (Blender and FreeCAD named). The next lessons only remind of these.
2. **Taking and editing photos** (planned, phone or computer): two pages on taking them (light, holding still, getting
   closer instead of zooming, a clean lens) and three on editing (crop and turn; brightness, and hiding private
   details; making it smaller for a form that takes 2 MB at most), always keeping the original.
3. **Drawings and logos** (planned, computer): a logo made of shapes, enlarged beside one made of pixels. Photoshop can hold
   shapes too; in Paint.NET a shape becomes pixels once it's finished, so it's only named here for the difference.
4. **Designing a poster** (planned, computer): one message, what people see first, two fonts at most, contrast, lining things
   up, and exporting a PDF to print. It can use the logo from the lesson before.
5. **Recording and editing sound** (planned, phone or computer): a quiet place, the distance to the microphone, asking first,
   cutting, volume, and .mp3 or .wav.
6. **Editing a video** (planned, phone first, or a computer): a short upright clip for social media: clips in order, trimming,
   words on screen, music you may use (Using others' work), and a size you can send. DaVinci Resolve is free but not open
   source, and needs a strong computer; Kdenlive suits older ones.

### Command line and coding: a separate project (planned)

Command line and coding will be a separate repository and course, for the learners who go on: Digital Skills is
everyday skills for everyone, and these need much heavier tools (a pretend terminal with real files behind it,
something that runs code). Edugame Devices moves to its own repository then (a terminal would be another app on the
pretend Faya OS computer). Its name is to be decided. Digital Skills ends with Creative programs; Drives and file paths
(`/home/aminata`) leads towards it, and a short "What is a command line?" in Software could point to it.

- **Command line**: the Linux command line. Open-source games that teach it, to look at first: GameShell (a real
  terminal; French and English), Bashcrawl (a dungeon of folders; GPL-3.0), Terminus (in the browser), Command
  Line Heroes: Bash. Free but not open source: OverTheWire Bandit (needs the internet), Linux Journey.
- **Coding**: binary and hexadecimal, and coding.
- Also there rather than here: the history and generations of computers, and how the internet works inside (IP
  addresses beyond local ones, DNS, packets).
