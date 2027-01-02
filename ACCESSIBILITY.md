# Accessibility

What Ember Digital Skills does so that everyone can play it, and what it doesn't do yet. If something stops you from playing,
please [open an issue](../../issues/new/choose) and say what you use (a keyboard, a screen reader, a phone ...):
we'd like to fix it.

## From Edugame Kit

- **Light, dark, and automatic themes**, and **text size** (Normal, Larger, and Largest), in Options (⚙).
- **High contrast** on the header and panels: text 4.5:1 against its background, and 3:1 for the edges of things to
  press, in both themes.
- **How to play** (?, or the `?` key), with the game's keys.
- **Screen reader names** for the header's buttons, in the player's language, and panels that keep the keyboard
  inside while they're open (Escape closes them).
- **The player's language**, chosen in Options.

## What Ember Digital Skills does

- **Keyboard:** buttons and lists work with the keyboard (the arrow keys, Tab, and Enter), the keys are in How to play, and a real keyboard types in the pretend phone and computer.
- **Keys that a device doesn't have:** computer lessons that need the keyboard draw one under the pretend screen. Its keys can be clicked or tapped, and Ctrl, Shift, and Alt stay down until the next key, so every shortcut can be done with one finger.
- **Screen readers:** right and wrong answers and what changes are read out (`EduGame.say`), and buttons that show only a symbol have names.
- **Text size:** text is sized in `rem`.
- **Motion:** movement stops when the device asks for less motion.
- **Show me:** every task has a hint that shows what to do.
- **Faya Writer** (Office programs): its page is a real editable text box, so the keyboard works as in any word processor (arrows, Shift to select, Ctrl+B, Ctrl+I, Ctrl+U, Ctrl+Z, Ctrl+S), and every toolbar button has a name.
- **Faya Sheets** (Office programs): the grid works with the keyboard (arrow keys, Shift+arrows to select, Enter, Tab, Delete, F2 or typing to edit, Ctrl+C, Ctrl+V, Ctrl+Z, Ctrl+S), and each cell's name and value are given to screen readers. Copying a formula down is also possible with Ctrl+C and Ctrl+V, for anyone who can't drag the fill handle.
- **Faya Slides** (Office programs): a slide's boxes are real editable text boxes with names, and every toolbar button has a name. Nothing needs dragging: slides also move with the Move slide up and Move slide down buttons or Ctrl+Up and Ctrl+Down, and a selected picture moves with the arrow keys, resizes with + and −, and goes with Delete. The slideshow works with the keyboard (right and left arrows, Space, Enter, B, Esc) and with buttons under the slide, and nothing moves by itself. Known gap: the Tab key goes through the slide's boxes, but resizing a picture by its side (stretching it) is only by mouse or touch; no task asks for it.
- **No time limits:** nothing in a lesson is timed. Real code menus (like `*555#`) close after a short while, and the lessons say so, but the pretend phone's menus wait as long as the learner needs.
- **Touch and hold:** where the pretend phone needs it (an app's icon, a file, a message), a right-click works too, and restarting is also in the notification panel, without holding the Power button. In FayaChat, Enter picks a message, and a tap or Enter on the microphone records without holding it.
- **Not by colour alone:** FayaChat's last message says Waiting, Sent, Delivered, or Read beside its ticks. Missed calls are red in Recents and also say "Missed"; the call buttons have names (Answer, Decline, End call) as well as their green and red.
- **Where a link goes** (Is this site real?): on the computer, its address shows at the bottom when the mouse is on it or the keyboard reaches it; on the phone, in the menu from touch and hold or a right-click. Known gap: on the computer, a screen reader doesn't say that address; on the phone, the menu's name does.
- **Forms on the made-up websites:** every field has a label, groups of round buttons and tick boxes have a name, and what's wrong is in words under its field, with a sign as well as red. A screen reader hears it, and the keyboard goes to the first field to fix. Text messages with a code stay until they're closed or used, and are read out.
- **Social media, pictures, and the chatbot:** buttons and choices have words, not only icons, and work with the keyboard. Posts that are paid for say so in words. What changes in a feed is said, and the chatbot's answers are read out as they come.
- **Shopping, the cloud, and video calls:** buttons, boxes, and choices have labels, and work with the keyboard. In video calls, what people say is in words, never only sound; who has no picture or a muted microphone is said, not only shown; and nothing is timed.
- **Faya Mail, downloads, and signing in:** every field and button has a label, what's wrong is in words under its field, and a finished or stopped download is said aloud. Codes in Authenticator change every 30 seconds, as real ones do, but an older code still works, so nobody is hurried. The seconds aren't read aloud as they change.
- **Saving a picture** (Downloading files): touch and hold, a right-click, or the keyboard's menu key (or Shift+F10).
- **Everyday apps** (Calculator, Calendar, Clock, Weather, Faya Maps, and Faya Translate): every button, box, day, and place on the map has a name, and they work with the keyboard (the calculator also takes typed numbers, and Enter for =). Directions are in words as well as on the map, and a day's weather is in words as well as a picture. Nothing needs to be heard or spoken: the pretend microphone writes what it hears, and timers in the lessons don't have to run out. Known gap: what a footpath looks like on the map is only drawn; the directions say when one is used.
- **Warnings in words:** Updates says in words when a download would use mobile data or a metered connection, as well as in red, and choosing an app in Open with works with the keyboard.

## Known gaps

- **Mouse and touch lessons:** "Mouse and touchpad" and "Touch screens" teach the mouse and fingers themselves, so they can't be done with a keyboard.
- **The pretend computer's keyboard on a phone:** its keys are there, but small. Those lessons are best on a computer or a tablet.

## Not checked yet

- **Screen readers:** how well the pretend phone and computer can be used with a real screen reader (they have a pretend screen reader of their own, which the lessons teach).
- **Colour:** whether anything is told apart by colour alone.

Edugame Kit's [docs/ACCESSIBILITY.md](https://github.com/togetherings-org/edugame-kit/blob/main/docs/ACCESSIBILITY.md)
explains each of these and how to check them.
