"""
The game's browser test: plays it in Chromium on Edugame Kit's test page, which pretends to be a learning
system (Kolibri). The Build workflow runs it (game.yml's "browser-tests" input):

    python -m tests.e2e_browser [--screenshots DIR] [--only part,part]

Needs Edugame Kit and Playwright: pip install playwright && python -m playwright install chromium.
Each lesson is a package, so each is served on its own, as a learner gets it. It checks every language opens and
fits a phone, every word can be read in both themes (the page's and the pretend phone's), the phone's taps,
swipes, and keys, each Learn page's tasks and the Check in each lesson (Using a browser on a phone and on a
computer), Show me, mistakes, every level of Mouse and touchpad practice (and touch) and of Touch practice, the play
steps in tests/kolibri_play.py, and the website's menu. It fails on any error or warning in the browser.
"""
import argparse
import json
import os
import sys
import time

from playwright.sync_api import sync_playwright

from edugame import project, testing

from tests import kolibri_play
from tests.kolibri_play import DONE, WORK

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GAME = project.load(ROOT)
LEARN = "!document.getElementById('learn').hidden"
AFTER = "!document.getElementById('after').hidden"


def shot(page, shots, name):
    if shots:
        page.screenshot(path=os.path.join(shots, name + ".png"))


class Play:
    """kolibri_play's `game`, on a frame of the test page."""

    def __init__(self, page, frame, package):
        self.page, self.frame, self.package, self.data = page, frame, package, {}

    def js(self, expression):
        return self.frame.evaluate(expression)

    def wait_for(self, expression, timeout=30):
        try:
            self.frame.wait_for_function(expression, timeout=timeout * 1000)
            return True
        except Exception:
            return False

    def click(self, selector):
        self.frame.locator(selector).first.click()

    def tap(self, target):
        """Taps something on the pretend phone, by its data-target."""
        self.click('#phone [data-target="%s"]' % target)

    def text(self, selector):
        return self.frame.locator(selector).first.inner_text()

    def hold(self, selector):
        """Touch and hold, as kolibri_play's steps do it."""
        kolibri_play.act(self, json.dumps({"action": "hold", "sel": selector}))

    def check(self, condition, what):
        assert condition, what


def open_lesson(page, server_for, lesson, lang=None):
    """A lesson as a learner gets it: its own package, fresh."""
    frame = testing.open_game(page, server_for(lesson), lang=lang)
    game = Play(page, frame, lesson)
    game.wait_for(LEARN)
    return game


CONTRAST = """() => {
  function rgb(c) { var m = c.match(/[\\d.]+/g).map(Number); return m.length > 3 && m[3] === 0 ? null : m.slice(0, 3); }
  function lum(c) { return c.map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); })
    .reduce(function (s, v, i) { return s + v * [0.2126, 0.7152, 0.0722][i]; }, 0); }
  function back(el) { for (; el; el = el.parentElement) { var b = rgb(getComputedStyle(el).backgroundColor); if (b) return b; } return [255, 255, 255]; }
  var bad = [];
  document.querySelectorAll("button, span, p, li, h1, h2, h3, strong, label").forEach(function (el) {
    var own = Array.prototype.some.call(el.childNodes, function (n) { return n.nodeType === 3 && n.textContent.trim(); });
    if (!own || !el.offsetParent || el.closest('.egd-sr, [disabled]')) return;
    var a = lum(rgb(getComputedStyle(el).color)), b = lum(back(el));
    var ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    if (ratio < 4.5) bad.push(el.textContent.trim().slice(0, 30) + " (" + ratio.toFixed(1) + ")");
  });
  return bad;
}"""


def check_languages(page, server_for, shots):
    """Each language opens on the lesson's first Learn page, the page says which it is, and it fits a phone."""
    for code in GAME.languages:
        game = open_lesson(page, server_for, "home-screen-and-buttons", lang=code)
        assert game.js("document.documentElement.lang") == code, code
        shot(page, shots, "learn-%s" % code)
        page.set_viewport_size({"width": 390, "height": 800})
        assert testing.fits(game.frame), "%s: the game is wider than a phone" % code
        page.set_viewport_size({"width": 1100, "height": 900})


def phone_views(game):
    """Visits the phone's views, and returns the words on each that are hard to read."""
    bad = []

    def look(name):
        bad.extend("%s: %s" % (name, b) for b in game.js(CONTRAST))
    look("lock")
    game.tap("lock")
    look("pin")
    for d in "2580":
        game.tap("pin:" + d)
    look("home")
    game.tap("status-bar")
    look("notification panel")
    game.tap("note:aminata")
    look("messages")
    game.tap("nav:home")
    game.tap("all-apps")
    look("all apps")
    game.tap("app:settings")
    game.tap("settings:network")
    game.tap("toggle:wifi")
    look("settings")
    game.tap("nav:home")
    game.tap("app:browser")
    game.tap("bookmark:news.faya")
    look("browser")
    game.tap("nav:recent")
    look("recent apps")
    return bad


def check_themes(page, server_for, shots):
    """Every word on the page and on the pretend phone stands out from what's behind it (4.5:1): the page in both
    of its themes, and the phone in both of its own."""
    for theme in ("light", "dark"):
        game = open_lesson(page, server_for, "home-screen-and-buttons")
        game.js("document.documentElement.setAttribute('data-theme', %r)" % theme)
        bad = ["learn: %s" % b for b in game.js(CONTRAST)]
        bad += phone_views(game)
        shot(page, shots, "phone-%s" % theme)
        game.js("emberGame.device().set('dark', true)")
        bad += ["phone dark: %s" % b for b in game.js(CONTRAST)]
        game.tap("card:browser")
        bad += ["phone dark browser: %s" % b for b in game.js(CONTRAST)]
        shot(page, shots, "phone-dark-in-%s" % theme)
        game = open_lesson(page, server_for, "scam-or-not")
        game.js("document.documentElement.setAttribute('data-theme', %r)" % theme)
        game.click("#learn-skip")
        game.wait_for(WORK)
        bad += ["scam check: %s" % b for b in game.js(CONTRAST)]
        shot(page, shots, "scam-check-%s" % theme)
        assert not bad, "%s theme: hard to read: %s" % (theme, ", ".join(bad))


def learn_and_try(page, server_for, shots):
    """Home screen and buttons the whole way: every Learn page, with its own tasks right there (the ring showing the way),
    then the check."""
    game = open_lesson(page, server_for, "home-screen-and-buttons")

    def each(game, n):
        assert game.text("#learn-progress") == "Page %d of 5" % n, game.text("#learn-progress")
        tasks = game.js("!document.getElementById('try-box').hidden")
        assert tasks == (n > 1), "page %d: tasks to try: %s" % (n, tasks)
        if n == 2:
            assert game.js("document.querySelector('#phone .egd-glow') !== null"), "the page's task shows the way with a ring"
            shot(page, shots, "learn-try-ring")
        if n == 4:
            assert game.js("document.querySelectorAll('#learn-text .nav-icon').length") == 3, "the three buttons drawn"
            assert game.text("#try-progress") == "1 of 2", game.text("#try-progress")
            shot(page, shots, "learn-buttons")
    pages = kolibri_play.do_learn(game, each)
    assert pages == 5
    game.wait_for(WORK)
    assert "Check" in game.text("#phase")
    assert game.js("document.querySelector('#phone .egd-glow') === null"), "no ring in the check"
    while not game.js(DONE):
        said = kolibri_play.do_task(game)
        assert said == "✓ Well done!", said
        game.click("#go-on")
    assert "100%" in game.text("#result"), game.text("#result")
    assert game.js("document.getElementById('next-lesson').hidden"), "no website here: no Next lesson button"
    assert game.text("#next-name") == "Next lesson: Typing on a phone", game.text("#next-name")
    shot(page, shots, "done")
    cmi, record = testing.saved(page, GAME.id)
    assert record["home-screen-and-buttons"][0] == 100, record


def gestures(page, server_for, shots):
    """Swipes and keys work as well as taps: swipe up to unlock, the PIN typed on a keyboard (wrong, then right),
    swipe down for the notification panel, and Back closes it."""
    game = open_lesson(page, server_for, "home-screen-and-buttons")
    box = game.frame.locator("#phone .egd-lock").bounding_box()
    x = box["x"] + box["width"] / 2
    page.mouse.move(x, box["y"] + box["height"] * 0.8)
    page.mouse.down()
    page.mouse.move(x, box["y"] + box["height"] * 0.4, steps=5)
    page.mouse.up()
    assert game.wait_for("document.querySelector('#phone .egd-pin') !== null", 5), "swiping up shows the PIN pad"
    game.click("#phone .egd-pin-say")
    page.keyboard.type("1111")
    assert game.wait_for("document.querySelector('#phone .egd-pin-say').textContent === 'Wrong PIN. Try again.'", 5)
    shot(page, shots, "pin-wrong")
    page.keyboard.type("2580")
    assert game.wait_for("emberGame.device().state().view === 'home'", 5), "the PIN typed on the keyboard unlocks it"
    box = game.frame.locator("#phone .egd-status").bounding_box()
    page.mouse.move(box["x"] + 40, box["y"] + 5)
    page.mouse.down()
    page.mouse.move(box["x"] + 40, box["y"] + 200, steps=5)
    page.mouse.up()
    assert game.wait_for("emberGame.device().state().shade", 5), "swiping down opens the notification panel"
    game.tap("nav:back")
    assert game.js("!emberGame.device().state().shade"), "Back closes it"


def show_me(page, server_for, shots):
    """Show me in the check: the ring shows the way, the task gets done, and it doesn't count."""
    game = open_lesson(page, server_for, "home-screen-and-buttons")
    game.click("#learn-skip")
    game.wait_for(WORK)
    game.click("#show-me")
    assert game.js("document.querySelector('#phone .egd-glow[data-target=lock]') !== null"), "the ring is on the lock"
    shot(page, shots, "show-me")
    said = kolibri_play.do_task(game)
    assert said == "✓ Done, with help.", said
    game.click("#go-on")
    game.click("#skip")
    assert game.text("#feedback") == "✗ Skipped.", game.text("#feedback")
    assert game.text("#marks") == "✓ ✗", game.text("#marks")


def scam_lesson(page, server_for, shots):
    """Scam or not? done right scores 100%; then mistakes: a link tapped in the delete task, and wrong answers."""
    game = open_lesson(page, server_for, "scam-or-not")
    shot(page, shots, "scam-learn")
    # Short codes' words once took the place of these (both lessons used the same word keys).
    for n in range(1, 5):
        words = game.text("#learn-text")
        assert ("trick", "Signs of a scam", "never ask for your PIN", "don't tap the link")[n - 1] in words, (n, words)
        if n < 4:
            game.click("#learn-next")
    game = open_lesson(page, server_for, "scam-or-not")
    kolibri_play.do_check(game)
    game.wait_for(DONE)
    assert "100%" in game.text("#result"), game.text("#result")
    assert "Is this site real?" in game.text("#next-name"), game.text("#next-name")
    # On the Learn pages: a wrong answer is explained, and the link tapped can be tried again.
    game = open_lesson(page, server_for, "scam-or-not")
    game.click("#learn-next")
    game.click("#try-safe")
    assert game.text("#try-feedback") == "✗ Not quite.", game.text("#try-feedback")
    assert "PIN" in game.text("#try-why"), game.text("#try-why")
    assert game.text("#try-next") == "Next task", game.text("#try-next")
    shot(page, shots, "scam-wrong")
    game.click("#try-next")
    assert kolibri_play.do_task(game).startswith("✓")
    game.click("#learn-next")
    assert kolibri_play.do_task(game).startswith("✓")
    game.click("#learn-next")
    game.tap("msg-link")
    assert game.wait_for("emberGame.over()", 5)
    assert game.text("#try-feedback") == "✗ Not quite.", game.text("#try-feedback")
    assert "trick" in game.text("#try-why"), game.text("#try-why")
    assert game.js("emberGame.device().state().app") == "browser", "the link opened its page"
    shot(page, shots, "scam-link")
    assert game.text("#try-next") == "Try again", game.text("#try-next")
    game.click("#try-next")
    assert game.js("emberGame.device().state().app") == "messages", "trying again starts the task again"
    assert kolibri_play.do_task(game).startswith("✓")


def check_wrong(page, server_for):
    """A check done badly: every answer wrong, and every task skipped. It doesn't pass."""
    game = open_lesson(page, server_for, "scam-or-not")
    game.click("#learn-skip")
    game.wait_for(WORK)
    while not game.js(DONE):
        if game.js("emberGame.item().ask"):
            game.click("#answer-safe" if game.js("emberGame.item().ask.right") == "scam" else "#answer-scam")
        else:
            game.click("#skip")
        game.click("#go-on")
    assert "0%" in game.text("#result"), game.text("#result")
    assert "Practise, then try again" in game.text("#pass-text")


def check_french(page, server_for, shots):
    """French: the lesson's words, and the phone's."""
    game = open_lesson(page, server_for, "home-screen-and-buttons", lang="fr")
    assert "Android" in game.text("#learn-text")
    game.tap("lock")
    for d in "2580":
        game.tap("pin:" + d)
    game.tap("all-apps")
    names = game.frame.eval_on_selector_all("#phone .egd-drawer .egd-appicon-name", "ns => ns.map(n => n.textContent)")
    assert "Paramètres" in names and "Navigateur" in names, names
    shot(page, shots, "drawer-fr")


def check_phone_size(page, server_for, shots):
    """On a phone, the task and the pretend phone fit the screen together."""
    page.set_viewport_size({"width": 360, "height": 740})
    try:
        game = open_lesson(page, server_for, "home-screen-and-buttons")
        game.click("#learn-skip")
        game.wait_for(WORK)
        shot(page, shots, "small-check")
        width = game.js("document.documentElement.clientWidth")
        box = game.js("JSON.parse(JSON.stringify(document.getElementById('phone-box').getBoundingClientRect()))")
        assert box["width"] >= width - 20, "the phone takes the screen's width: %s of %s" % (box["width"], width)
        assert testing.fits(game.frame), "the game is wider than a phone"
    finally:
        page.set_viewport_size({"width": 1100, "height": 900})


def open_practice(page, server_for, lang=None):
    game = Play(page, testing.open_game(page, server_for("mouse-and-touchpad"), lang=lang), "mouse-and-touchpad")
    game.wait_for("!document.getElementById('pp-ask').hidden || !document.getElementById('pp-levels').hidden")
    return game


def practice_levels(page, server_for, shots):
    """Mouse and touchpad practice: it asks what the learner points with, then every level played with the mouse,
    right the first time (the middle click with the wheel); the levels list shows each best."""
    game = open_practice(page, server_for)
    assert game.js("!document.getElementById('pp-ask').hidden"), "a new learner is asked what they use"
    shot(page, shots, "practice-ask")
    game.click("#pp-use-touchpad")
    assert game.text("#pp-you-use") == "Tips are for a touchpad.", game.text("#pp-you-use")
    for level in ["point", "click", "double", "right", "drag", "scroll", "middle", "mixed"]:
        said = kolibri_play.play_level(game, level)
        assert "100%" in said, "%s: %s" % (level, said)
        if level == "right":
            shot(page, shots, "practice-done")
        game.click("#pp-all")
    bests = game.frame.eval_on_selector_all(".pp-level span", "ss => ss.map(s => s.textContent)")
    assert all("Best: 100%" in b for b in bests), bests
    assert "Extra." in bests[6], "the middle click is an extra: %s" % bests[6]
    shot(page, shots, "practice-levels")
    cmi, record = testing.saved(page, GAME.id)
    assert record["_save"] == {"pointer": "touchpad"}, record
    assert cmi.get("cmi.core.lesson_status") == "passed", "All together completes it"


def practice_mistakes(page, server_for, shots):
    """What doesn't count, and says why: one click on a present, a left click on the box, a left click on the link;
    and Ctrl+click counts as a middle click."""
    game = open_practice(page, server_for)
    game.click("#pp-use-mouse")
    game.click(".pp-level[data-level=double]")
    game.wait_for("EmberPractice.round() !== null")
    game.frame.locator(kolibri_play.TARGET).last.click()
    assert game.wait_for("document.getElementById('pp-said').textContent.indexOf('That was one click') >= 0", 3), game.text("#pp-said")
    assert "1 miss" in game.text("#pp-misses"), game.text("#pp-misses")
    game.frame.locator(kolibri_play.TARGET).last.dblclick()
    assert game.wait_for("EmberPractice.round().state().done === 1", 3), "the double-click after it counts"
    shot(page, shots, "practice-one-click")
    game.click("#pp-stop")
    game.click(".pp-level[data-level=right]")
    game.wait_for("EmberPractice.round() !== null")
    game.frame.locator(kolibri_play.TARGET).last.click()
    assert "Right-click instead" in game.text("#pp-said"), game.text("#pp-said")
    game.frame.locator(kolibri_play.TARGET).last.click(button="right")
    game.click("[data-pp-menu=rename]")
    assert "Choose Open" in game.text("#pp-said"), game.text("#pp-said")
    game.click("#pp-stop")
    game.click(".pp-level[data-level=middle]")
    game.wait_for("EmberPractice.round() !== null")
    game.frame.locator(kolibri_play.TARGET).last.click()
    assert "Press the wheel, or hold Ctrl" in game.text("#pp-said"), game.text("#pp-said")
    game.frame.locator(kolibri_play.TARGET).last.click(modifiers=["Control"])
    assert game.wait_for("EmberPractice.round().state().done === 1", 3), "Ctrl+click counts as a middle click"
    game.click("#pp-stop")


def practice_touch(browser, server_for, shots):
    """On a touch screen alone, it doesn't ask about a mouse: it says what touch does, and a tap clicks."""
    context = browser.new_context(viewport={"width": 390, "height": 800}, has_touch=True, is_mobile=True)
    errors = testing.watch(context)
    page = context.new_page()
    try:
        game = open_practice(page, server_for)
        assert game.js("!document.getElementById('pp-levels').hidden"), "no question on a touch screen"
        assert "touch screen" in game.text("#pp-you-use"), game.text("#pp-you-use")
        assert testing.fits(game.frame), "the practice is wider than a phone"
        game.frame.locator(".pp-level[data-level=click]").tap()
        game.wait_for("EmberPractice.round() !== null")
        game.frame.locator(kolibri_play.TARGET).last.tap()
        assert game.wait_for("EmberPractice.round().state().done === 1", 3), "a tap clicks"
        shot(page, shots, "practice-touch")
        # Touch practice, on a touch screen: what to use, and a tap is a tap.
        game = Play(page, testing.open_game(page, server_for("touch-screens")), "touch-screens")
        game.wait_for("!document.getElementById('pp-levels').hidden")
        assert "one finger" in game.text("#pp-you-use"), game.text("#pp-you-use")
        assert testing.fits(game.frame), "touch practice is wider than a phone"
        game.frame.locator(".pp-level[data-level=tap]").tap()
        game.wait_for("EmberPractice.round() !== null")
        game.frame.locator(kolibri_play.TARGET).last.tap()
        assert game.wait_for("EmberPractice.round().state().done === 1", 3), "a tap taps"
        shot(page, shots, "touch-practice-phone")
    finally:
        context.close()
    assert not errors, errors


def touch_practice(page, server_for, shots):
    """Touch practice: no question first; every level, played with a mouse (as a computer can), right the first time:
    a click is a tap, a right-click opens the menu, a drag sideways swipes, and Ctrl and the wheel zoom. Press and
    hold works as touch and hold. All together completes it."""
    game = Play(page, testing.open_game(page, server_for("touch-screens")), "touch-screens")
    game.wait_for("!document.getElementById('pp-levels').hidden")
    assert game.text("#pp-levels-title") == "Touch screens", game.text("#pp-levels-title")
    assert game.js("document.getElementById('pp-change').hidden"), "nothing to choose"
    for level in ["tap", "double-tap", "hold", "drag", "scroll", "swipe", "pinch", "mixed"]:
        said = kolibri_play.play_level(game, level)
        assert "100%" in said, "%s: %s" % (level, said)
        if level in ("swipe", "pinch"):
            shot(page, shots, "touch-%s" % level)
        game.click("#pp-all")
    bests = game.frame.eval_on_selector_all(".pp-level span", "ss => ss.map(s => s.textContent)")
    assert all("Best: 100%" in b for b in bests), bests
    assert "Extra." in bests[6], "pinching is an extra: %s" % bests[6]
    cmi, record = testing.saved(page, GAME.id)
    assert record["touch-mixed"][0] == 100, record
    assert cmi.get("cmi.core.lesson_status") == "passed", "All together completes it"
    # Press and hold, with the mouse, is touch and hold.
    game.click(".pp-level[data-level=hold]")
    game.wait_for("EmberPractice.round() !== null")
    box = game.frame.locator(kolibri_play.TARGET).last.bounding_box()
    page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
    page.mouse.down()
    page.wait_for_timeout(750)
    page.mouse.up()
    assert game.wait_for("document.querySelector('[data-pp-menu=open]') !== null", 3), "press and hold opens the menu"
    game.click("[data-pp-menu=open]")
    assert game.wait_for("EmberPractice.round().state().done === 1", 3), "and Open counts"
    game.click("#pp-stop")
    game.click(".pp-level[data-level=hold]")
    game.wait_for("EmberPractice.round() !== null")
    game.frame.locator(kolibri_play.TARGET).last.click()
    assert "That was a tap" in game.text("#pp-said"), game.text("#pp-said")
    game.click("#pp-stop")


def practice_themes(page, server_for, shots):
    """The practice's words stand out in both themes."""
    for theme in ("light", "dark"):
        game = open_practice(page, server_for)
        game.js("document.documentElement.setAttribute('data-theme', %r)" % theme)
        bad = ["ask: %s" % b for b in game.js(CONTRAST)]
        game.click("#pp-use-both")
        bad += ["levels: %s" % b for b in game.js(CONTRAST)]
        game.click(".pp-level[data-level=mixed]")
        game.wait_for("EmberPractice.round() !== null")
        bad += ["mixed: %s" % b for b in game.js(CONTRAST)]
        shot(page, shots, "practice-mixed-%s" % theme)
        game.click("#pp-stop")
        assert not bad, "%s theme: hard to read: %s" % (theme, ", ".join(bad))


def computer_lesson(page, server_for, shots):
    """Desktop and windows the whole way: the Learn pages (with the window buttons drawn), each page's tasks with
    the ring, and the check, done the right way: right 100%."""
    game = open_lesson(page, server_for, "desktop-and-windows")
    assert game.js("!document.getElementById('pc-box').hidden && document.getElementById('phone-box').hidden"), "the computer, not the phone"
    assert game.text("#learn-note").startswith("Nothing you do on the pretend computer"), game.text("#learn-note")
    assert game.js("document.getElementById('device-choice').hidden"), "a computer lesson doesn't offer the phone"

    def each(game, n):
        if n == 1:
            assert game.js("document.querySelector('#pc .egd-glow') !== null"), "the page's task shows the way with a ring"
            shot(page, shots, "pc-learn-ring")
        if n == 4:
            assert game.js("document.querySelectorAll('#learn-text .nav-icon').length") == 4, "the window buttons drawn"
            shot(page, shots, "pc-learn-windows")
    assert kolibri_play.do_learn(game, each) == 5
    game.wait_for(WORK)
    n = 0
    while not game.js(DONE):
        n += 1
        said = kolibri_play.do_task(game)
        assert said == "✓ Well done!", "%s: %s" % (game.text("#task"), said)
        if n == 9:
            shot(page, shots, "pc-check-background")
        game.click("#go-on")
    assert "100%" in game.text("#result"), game.text("#result")
    assert game.text("#next-name") == "Next lesson: The keyboard", game.text("#next-name")


def files_lesson(page, server_for, shots):
    """Files on a computer: every Learn page's tasks (a new folder, a move, the Trash and back), and the check done right
    scores 100%."""
    game = open_lesson(page, server_for, "files-on-a-computer")
    shot(page, shots, "files-learn")
    assert kolibri_play.do_learn(game) == 5
    kolibri_play.do_check(game)
    game.wait_for(DONE)
    assert "100%" in game.text("#result"), game.text("#result")
    cmi, record = testing.saved(page, GAME.id)
    assert record["files-on-a-computer"][0] == 100, record


def files_by_hand(page, server_for, shots):
    """The ways a learner might do it that the hints don't: keys (F2, Delete, Ctrl+X, Ctrl+V), dragging onto the Bin
    and onto a folder in the places, and the mistakes the computer explains (a name that's taken, an empty name)."""
    game = open_lesson(page, server_for, "files-on-a-computer")
    pc = "#pc "
    def tap(target, **kw):
        game.click(pc + '[data-target="%s"]' % target) if not kw else game.frame.locator(pc + '[data-target="%s"]' % target).first.click(**kw)
    game.frame.locator(pc + '[data-target="item:Documents"]').dblclick()
    # F2: a name that's taken
    tap("item:Price list")
    page.keyboard.press("F2")
    page.keyboard.type("Shop notes")
    page.keyboard.press("Enter")
    assert game.wait_for("document.querySelector('#pc .egd-pc-dialog-text') && document.querySelector('#pc .egd-pc-dialog-text').textContent.indexOf('already') >= 0", 3), "a taken name is explained"
    shot(page, shots, "files-name-taken")
    tap("dialog:ok")
    # Delete key
    tap("item:Old timetable")
    page.keyboard.press("Delete")
    assert game.js("emberGame.device().state().bin.length") == 2, "Delete moves it to the Trash"
    # Ctrl+X, then Ctrl+V in Pictures
    tap("item:Shop notes")
    page.keyboard.press("Control+x")
    tap("place:Pictures")
    page.keyboard.press("Control+v")                # the place button keeps the keys in Files
    assert game.js("'Shop notes' in emberGame.device().state().files.Pictures"), "Ctrl+X and Ctrl+V move it"
    # Drag onto Downloads in the places
    a = game.frame.locator(pc + '[data-target="item:Shop notes"]').bounding_box()
    b = game.frame.locator(pc + '[data-target="place:Downloads"]').bounding_box()
    page.mouse.move(a["x"] + 20, a["y"] + 20)
    page.mouse.down()
    page.mouse.move(b["x"] + 30, b["y"] + 10, steps=10)
    page.mouse.up()
    assert game.js("'Shop notes' in emberGame.device().state().files.Downloads"), "dragging onto a place moves it"
    # Drag onto the Bin
    tap("place:Downloads")
    a = game.frame.locator(pc + '[data-target="item:Shop notes"]').bounding_box()
    b = game.frame.locator(pc + '[data-target="place:@bin"]').bounding_box()
    page.mouse.move(a["x"] + 20, a["y"] + 20)
    page.mouse.down()
    page.mouse.move(b["x"] + 30, b["y"] + 10, steps=10)
    page.mouse.up()
    assert game.js("emberGame.device().state().bin.length") == 3, "dragging onto the Trash deletes it: %s" % game.js("JSON.stringify([emberGame.device().state().bin, emberGame.device().state().apps.files])")
    # New folder with no name
    tap("files-new-folder")
    page.keyboard.press("Control+a")
    page.keyboard.press("Backspace")
    page.keyboard.press("Enter")
    assert game.wait_for("document.querySelector('#pc .egd-pc-dialog-text') && document.querySelector('#pc .egd-pc-dialog-text').textContent.indexOf('empty') >= 0", 3), "an empty name is explained"
    tap("dialog:ok")
    shot(page, shots, "files-by-hand")


def computer_themes(page, server_for, shots):
    """The computer's words stand out in both of its themes, on the page's light and dark themes: the desktop,
    Files, a right-click menu, the app menu, and a dialog. In French, Home's folders have French names."""
    for theme in ("light", "dark"):
        game = open_lesson(page, server_for, "files-on-a-computer")
        game.js("document.documentElement.setAttribute('data-theme', %r)" % theme)
        bad = []
        for pc_dark in (False, True):
            game.js("emberGame.device().set('dark', %s)" % ("true" if pc_dark else "false"))
            name = "%s page, %s computer" % (theme, "dark" if pc_dark else "light")
            bad += ["%s, Files: %s" % (name, b) for b in game.js(CONTRAST)]
            game.frame.locator('#pc [data-target="item:Documents"]').dblclick()
            game.frame.locator('#pc [data-target="item:%s"]' % ("Shop notes" if pc_dark else "Price list")).click(button="right")
            bad += ["%s, menu: %s" % (name, b) for b in game.js(CONTRAST)]
            game.click('#pc [data-target="ctx:to-bin"]')
            game.click('#pc [data-target="menu-button"]')
            bad += ["%s, app menu: %s" % (name, b) for b in game.js(CONTRAST)]
            game.click('#pc [data-target="menu-app:notes"]')
            game.click('#pc [data-target="notes-save"]')
            bad += ["%s, dialog: %s" % (name, b) for b in game.js(CONTRAST)]
            shot(page, shots, "pc-%s" % name.replace(", ", "-").replace(" ", "-"))
            game.click('#pc [data-target="dialog:cancel"]')
            game.click('#pc [data-target="win:notes:close"]')
            game.click('#pc [data-target="place:Home"]')
        assert not bad, "hard to read: %s" % ", ".join(bad)
    game = open_lesson(page, server_for, "files-on-a-computer", lang="fr")
    names = game.frame.eval_on_selector_all("#pc .egd-files-name", "ns => ns.map(n => n.textContent)")
    assert names == ["Documents", "Téléchargements", "Images"], names
    assert game.text("#pc .egd-pc-title-text") == "Dossier personnel", game.text("#pc .egd-pc-title-text")


def computer_touch(browser, server_for, shots):
    """On a touch screen alone, a computer lesson says it's best with a mouse or touchpad; a double tap opens an
    icon, and touch and hold is a right-click."""
    context = browser.new_context(viewport={"width": 800, "height": 1000}, has_touch=True, is_mobile=True)
    errors = testing.watch(context)
    page = context.new_page()
    try:
        game = open_lesson(page, server_for, "files-on-a-computer")
        assert "touch screen" in game.text("#learn-note"), game.text("#learn-note")
        target = game.frame.locator('#pc [data-target="item:Documents"]')
        target.tap()
        page.wait_for_timeout(120)
        target.tap()
        assert game.wait_for("emberGame.device().state().apps.files.place === 'Documents'", 3), "a double tap opens a folder"
        box = game.frame.locator('#pc [data-target="item:Price list"]').bounding_box()
        session = context.new_cdp_session(page)
        point = [{"x": box["x"] + box["width"] / 2, "y": box["y"] + box["height"] / 2}]
        session.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": point})
        page.wait_for_timeout(800)
        session.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        assert game.wait_for("emberGame.device().state().contextMenu === 'item'", 3), "touch and hold opens the menu"
        shot(page, shots, "pc-touch")
    finally:
        context.close()
    assert not errors, errors


def kinds_lessons(page, server_for, shots):
    """Kinds of phones and Kinds of computers: the Learn pages' pictures, questions with pictures to choose from (a
    wrong one explained), the device's About page, and the check done right: 100%. Pictures and answers stand out
    in both themes."""
    for lesson, first in (("kinds-of-phones", 3), ("kinds-of-computers", 2)):
        game = open_lesson(page, server_for, lesson)
        assert game.js("document.querySelectorAll('#learn-pictures figure').length") == first, "the first page's pictures"
        assert game.js("document.querySelectorAll('#try-answers .pic-choice').length") == 3, "pictures to choose from"
        bad = []
        for theme in ("light", "dark"):
            game.js("document.documentElement.setAttribute('data-theme', %r)" % theme)
            bad += ["%s %s: %s" % (lesson, theme, b) for b in game.js(CONTRAST)]
        assert not bad, "hard to read: %s" % ", ".join(bad)
        shot(page, shots, "%s-learn" % lesson)
        right = game.js("emberGame.item().ask.right")
        wrong = game.js("emberGame.item().ask.choices.filter(c => c.id !== %r)[0].id" % right)
        game.click("#try-" + wrong)
        assert game.text("#try-feedback") == "✗ Not quite.", game.text("#try-feedback")
        assert game.text("#try-why"), "a wrong answer is explained"
        game.click("#learn-skip")
        game.wait_for(WORK)
        game.click("#quit")
        game.wait_for(LEARN)

        def each(game, n):
            if n == 4:
                shot(page, shots, "%s-about" % lesson)
        assert kolibri_play.do_learn(game, each) == 4
        game.wait_for(WORK)
        while not game.js(DONE):
            said = kolibri_play.do_task(game)
            assert said.startswith("✓") and "help" not in said, "%s: %s: %s" % (lesson, game.text("#task"), said)
            game.click("#go-on")
        assert "100%" in game.text("#result"), game.text("#result")
        shot(page, shots, "%s-done" % lesson)


def storage_lessons(page, server_for, shots):
    """Files on a phone, Storage and SD cards, and Drives and file paths: every Learn page's tasks and the check
    done the right way score 100%, and each lesson leads to the next. The phone's Files app, its Trash, and Settings >
    Storage stand out in both themes; sizes and paths are written as each language writes them."""
    for lesson, pages, nxt in (("files-on-a-phone", 4, "Storage and SD cards"), ("storage-and-sd-cards", 4, "Installing apps"),
                               ("drives-and-file-paths", 4, "Installing programs")):
        game = open_lesson(page, server_for, lesson)

        def each(game, n):
            if n == 2:
                shot(page, shots, "%s-learn" % lesson)
        assert kolibri_play.do_learn(game, each) == pages, lesson
        game.wait_for(WORK)
        while not game.js(DONE):
            said = kolibri_play.do_task(game)
            assert said.startswith("✓") and "help" not in said, "%s: %s: %s" % (lesson, game.text("#task"), said)
            game.click("#go-on")
        assert "100%" in game.text("#result"), "%s: %s" % (lesson, game.text("#result"))
        assert game.text("#next-name") == "Next lesson: " + nxt, game.text("#next-name")
        cmi, record = testing.saved(page, GAME.id)
        assert record[lesson][0] == 100, record

    # The phone's Files and Storage, in both themes.
    for theme in ("light", "dark"):
        game = open_lesson(page, server_for, "storage-and-sd-cards")
        game.js("document.documentElement.setAttribute('data-theme', %r)" % theme)
        bad = []
        for dark in (False, True):
            game.js("emberGame.device().set('dark', %s)" % ("true" if dark else "false"))
            name = "%s page, %s phone" % (theme, "dark" if dark else "light")

            def look(view):
                bad.extend("%s, %s: %s" % (name, view, b) for b in game.js(CONTRAST))
            game.tap("app:files")
            look("files")
            game.tap("storage:internal")
            game.tap("item:DCIM")
            game.tap("item:Camera")
            kolibri_play.act(game, json.dumps({"sel": '#phone [data-target="item:IMG_0501.jpg"]', "action": "hold"}))
            assert game.js("emberGame.device().state().appState.selected.length") == 1, "touch and hold selects"
            look("selected")
            shot(page, shots, "phone-files-selected-%s-%s" % (theme, "dark" if dark else "light"))
            game.tap("act:delete")
            look("dialog")
            game.tap("dialog:ok")
            game.tap("nav:back")
            game.tap("nav:back")
            game.tap("nav:back")
            game.tap("trash")
            look("trash")
            game.tap("restore:IMG_0501.jpg")
            game.tap("nav:back")
            game.tap("nav:home")
            game.tap("app:settings")
            game.tap("settings:storage")
            look("storage")
            game.tap("app-back")
            game.tap("nav:home")
        assert not bad, "hard to read: %s" % ", ".join(bad)
    st = game.js("emberGame.device().state().storage.internal")
    assert st["free"] < 1600 and st["total"] == 16384, st

    # French: sizes with a comma, and Home's folders' French names in paths, typed and shown.
    game = open_lesson(page, server_for, "storage-and-sd-cards", lang="fr")
    game.tap("app:files")
    assert "1,5 Go libres sur 16 Go" in game.text('#phone [data-target="storage:internal"]'), game.text('#phone [data-target="storage:internal"]')
    game = open_lesson(page, server_for, "drives-and-file-paths", lang="fr")
    pc = "#pc "
    game.click(pc + '[data-target="files-path"]')
    game.frame.locator(pc + '[data-target="files-path"]').fill("/home/aminata/Images")
    game.frame.locator(pc + '[data-target="files-path"]').press("Enter")
    assert game.js("emberGame.device().state().apps.files.place") == "Pictures", "a French folder name typed"
    assert game.text(pc + '[data-target="files-path"]') == "/home/aminata/Images", game.text(pc + '[data-target="files-path"]')

    # Paths by hand: Ctrl+L, a path that isn't there, the USB drive's own path, and the eject button.
    game = open_lesson(page, server_for, "drives-and-file-paths")
    game.click(pc + '[data-target="files-main"]')
    page.keyboard.press("Control+l")
    assert game.js("emberGame.device().state().apps.files.typing"), "Ctrl+L types a path"
    page.keyboard.press("Control+a")
    page.keyboard.type("/home/aminata/Nowhere")
    page.keyboard.press("Enter")
    assert game.wait_for("document.querySelector('#pc .egd-pc-dialog-text') && document.querySelector('#pc .egd-pc-dialog-text').textContent.indexOf('Nowhere') >= 0", 3), "a path that isn't there is explained"
    game.click(pc + '[data-target="dialog:ok"]')
    game.click(pc + '[data-target="place:usb"]')
    assert game.text(pc + '[data-target="files-path"]') == "/media/aminata/FAYA USB", game.text(pc + '[data-target="files-path"]')
    assert game.js("emberGame.device().state().apps.files.place") == "@usb"
    shot(page, shots, "pc-usb-drive")
    bad = []
    for theme in ("light", "dark"):
        game.js("document.documentElement.setAttribute('data-theme', %r)" % theme)
        for dark in ("false", "true"):
            game.js("emberGame.device().set('dark', %s)" % dark)
            bad += ["%s %s: %s" % (theme, dark, b) for b in game.js(CONTRAST)]
    assert not bad, "hard to read: %s" % ", ".join(bad)
    game.click(pc + '[data-target="eject:usb"]')
    assert game.js("emberGame.device().state().apps.files.place") == "", "ejecting the drive it's on goes Home"
    assert not game.js("emberGame.device().state().usb"), "the drive is gone"
    game.click(pc + '[data-target="dialog:ok"]')
    assert game.js("document.querySelector('#pc [data-target=\\'place:usb\\']') === null"), "no drive in the places"


def network_lessons(page, server_for, shots):
    """Networks, and Data: sizes and speeds, on a computer and on a phone: every Learn page's tasks and the check done
    right score 100%. Joining Wi-Fi, a network with no internet (its own server opens, the internet doesn't), a
    hotspot, Data usage, and Data saver or Metered connection; their words stand out in both themes."""
    for lesson, nxt in (("networks", "Data: sizes and speeds"), ("data-sizes-and-speeds", "Searching")):
        for kind in ("desktop", "phone"):
            game = open_lesson(page, server_for, lesson)
            if kind == "phone":
                game.click("#use-phone")
            assert game.js("emberGame.kind()") == kind
            assert kolibri_play.do_learn(game) == (5 if lesson == "networks" else 4), (lesson, kind)
            game.wait_for(WORK)
            while not game.js(DONE):
                said = kolibri_play.do_task(game)
                assert said.startswith("✓") and "help" not in said, "%s on a %s: %s: %s" % (lesson, kind, game.text("#task"), said)
                game.click("#go-on")
            assert "100%" in game.text("#result"), "%s on a %s: %s" % (lesson, kind, game.text("#result"))
            assert game.text("#next-name") == "Next lesson: " + nxt, game.text("#next-name")

    # No internet: the box opens, the internet doesn't, and says why. Both devices, both themes.
    bad = []
    for kind in ("desktop", "phone"):
        for theme in ("light", "dark"):
            for dark in ("false", "true"):
                game = open_lesson(page, server_for, "networks")
                if kind == "phone":
                    game.click("#use-phone")
                game.js("document.documentElement.setAttribute('data-theme', %r)" % theme)
                game.click("#learn-next")
                game.click("#learn-next")
                game.wait_for("emberGame.page() === 2")
                game.js("emberGame.device().set('dark', %s)" % dark)
                kolibri_play.do_task(game)                  # Wikipedia on the internet: No internet
                assert game.js("!!document.querySelector('[data-target=\"offline\"]')"), "%s: the page says why" % kind
                name = "%s, %s page, dark %s" % (kind, theme, dark)
                bad += ["%s, no internet: %s" % (name, b) for b in game.js(CONTRAST)]
                shot(page, shots, "no-internet-%s-%s-%s" % (kind, theme, dark))
                if kind == "desktop":
                    game.click('#pc [data-target="net-button"]')
                    assert game.js("emberGame.device().state().networkPanel"), "the Wi-Fi button opens the networks"
                    bad += ["%s, networks: %s" % (name, b) for b in game.js(CONTRAST)]
                    game.click('#pc [data-target="net-button"]')
                    assert not game.js("emberGame.device().state().networkPanel"), "and closes them"
                else:
                    game.tap("nav:home")
                    game.tap("app:settings")
                    game.tap("settings:network")
                    assert "Connected, no internet" in game.text('#phone [data-target="wifi:School library"]')
                    bad += ["%s, settings: %s" % (name, b) for b in game.js(CONTRAST)]
    assert not bad, "hard to read: %s" % ", ".join(bad)

    # Data usage on the phone, in French: sizes with a comma.
    game = open_lesson(page, server_for, "data-sizes-and-speeds", lang="fr")
    game.click("#use-phone")
    game.click("#learn-next")
    kolibri_play.do_task(game)
    assert "2,8 Go" in game.text('#phone [data-target="data-used"]'), game.text('#phone [data-target="data-used"]')
    for theme in ("light", "dark"):
        game.js("document.documentElement.setAttribute('data-theme', %r)" % theme)
        bad += ["data usage %s: %s" % (theme, b) for b in game.js(CONTRAST)]
    assert not bad, "hard to read: %s" % ", ".join(bad)


def hardware_lessons(page, server_for, shots):
    """The Hardware lessons, on the workbench: every Learn page and the check done right score 100%. A thing goes in by
    a tap and then its place as well as by dragging; a wrong place says why, and nothing moves; a place with something
    in it gives it back. The bench and its words stand out in both themes."""
    for lesson, nxt in (("setting-up-a-computer", "Phone chargers, cables, and slots"), ("phone-chargers-cables-and-slots", "Power and plugs"),
                        ("power-and-plugs", "Inside a computer"), ("inside-a-computer", "Looking after devices")):
        game = open_lesson(page, server_for, lesson)
        assert game.js("emberGame.kind()") == "bench"

        def each(game, n):
            if n == 1:
                shot(page, shots, "bench-%s" % lesson)
        kolibri_play.do_learn(game, each)
        game.wait_for(WORK)
        while not game.js(DONE):
            said = kolibri_play.do_task(game)
            assert said.startswith("✓") and "help" not in said, "%s: %s: %s" % (lesson, game.text("#task"), said)
            game.click("#go-on")
        assert "100%" in game.text("#result"), "%s: %s" % (lesson, game.text("#result"))
        if nxt:
            assert game.text("#next-name") == "Next lesson: " + nxt, game.text("#next-name")

    b = "#bench "
    game = open_lesson(page, server_for, "power-and-plugs")
    game.click("#learn-next")
    game.wait_for("emberGame.page() === 1")
    # A Euro plug in a UK-style socket: it says to use an adapter, and the plug stays in hand.
    game.click(b + '[data-target="thing:charger-c"]')
    assert game.js("emberGame.device().state().selected") == "charger-c", "a tap picks it up"
    game.click(b + '[data-target="place:socket-g"]')
    st = game.js("emberGame.device().state()")
    assert st["message"] == "need_adapter" and not st["placed"], st
    assert game.wait_for("document.querySelector('#bench .egd-bench-say').textContent.indexOf('adapter') >= 0", 3), "it says to use an adapter"
    # Tapping: the adapter, then the plug in it.
    game.click(b + '[data-target="thing:adapter-c-g"]')
    game.click(b + '[data-target="place:socket-g"]')
    game.click(b + '[data-target="thing:charger-c"]')
    game.click(b + '[data-target="place:adapter-socket"]')
    st = game.js("emberGame.device().state()")
    assert st["placed"] == {"socket-g": "adapter-c-g", "adapter-socket": "charger-c"}, st
    assert game.js("emberGame.over()"), "the task is done, by taps alone"
    # The adapter can't come out with the plug still in it; the plug can.
    game.click(b + '[data-target="place:socket-g"]')
    assert game.js("emberGame.device().state().message") == "unplug_first"
    game.click(b + '[data-target="place:adapter-socket"]')
    st = game.js("emberGame.device().state()")
    assert st["selected"] == "charger-c" and "adapter-socket" not in st["placed"], st

    # Inside a computer: the cooler before the CPU says the CPU goes first.
    game = open_lesson(page, server_for, "inside-a-computer")
    game.click("#learn-next")
    game.wait_for("emberGame.page() === 1")
    game.click(b + '[data-target="thing:cooler"]')
    game.click(b + '[data-target="place:cpu-socket"]')
    assert game.js("emberGame.device().state().message") == "cpu_first"
    bad = []
    for theme in ("light", "dark"):
        game.js("document.documentElement.setAttribute('data-theme', %r)" % theme)
        for dark in ("false", "true"):
            game.js("emberGame.device().set('dark', %s)" % dark)
            bad += ["%s page, dark bench %s: %s" % (theme, dark, x) for x in game.js(CONTRAST)]
    assert not bad, "hard to read: %s" % ", ".join(bad)

    # The names hidden for "find the ...": no names on the places, and tapping one says what it is.
    game = open_lesson(page, server_for, "setting-up-a-computer")
    game.click("#learn-skip")
    game.wait_for(WORK)
    assert game.js("document.querySelectorAll('#bench .egd-bench-place .egd-bench-name').length") == 1, "only the power button is named"
    game.click(b + '[data-target="place:hdmi"]')
    assert game.wait_for("document.querySelector('#bench .egd-bench-say').textContent.indexOf('HDMI') >= 0", 3), "it says what the place is"


def care_lessons(page, server_for, shots):
    """Looking after devices, and Choosing a used phone or computer, done right in English and French: 100%. On the
    bench, cleaning waits until the computer is off; a spray says why not; a tool comes back; e-waste never goes in
    the trash; and in the check, a harmful mistake counts. Everything stands out in both themes."""
    def play(lesson, nxt, lang=None):
        return play_through(page, server_for, lesson, "bench", nxt, lang=lang, pages=5)
    play("choosing-a-used-phone-or-computer", "Looking after devices")
    play("choosing-a-used-phone-or-computer", None, "fr")
    play("looking-after-devices", "What software is")
    play("looking-after-devices", None, "fr")
    b, state, bad = "#bench ", "emberGame.device().state()", []

    def use(thing, place):
        game.click(b + '[data-target="thing:%s"]' % thing)
        game.click(b + '[data-target="place:%s"]' % place)
        return game.js(state)
    game = open_lesson(page, server_for, "looking-after-devices")
    bad += themes_contrast(game, "Where to charge")
    assert use("charging-phone", "spot-window")["message"] == "too_sunny"
    shot(page, shots, "care-charge")
    game.click("#learn-next")
    st = use("cloth", "dirty-screen")
    assert st["message"] == "off_first" and not st["done"], st
    game.click(b + '[data-target="thing:cloth"]')
    game.click(b + '[data-target="place:turn-off"]')
    st = use("spray", "dirty-screen")
    assert st["message"] == "no_spray" and st["done"] == ["turn-off"], st
    game.click(b + '[data-target="thing:spray"]')
    st = use("brush", "dusty-vents")
    assert "dusty-vents" in st["done"] and "brush" in st["things"], "the brush comes back: %s" % st
    bad += themes_contrast(game, "Cleaning")
    shot(page, shots, "care-clean")
    for _ in range(2):
        game.click("#learn-next")
    assert use("old-battery", "trash-can")["message"] == "never_trash"
    game.click(b + '[data-target="place:collection"]')
    assert game.js(state)["sorted"] == {"old-battery": "collection"}, game.js(state)
    bad += themes_contrast(game, "E-waste")
    shot(page, shots, "care-waste")
    game.click("#learn-next")
    page.mouse.move(0, 0)
    bad += themes_contrast(game, "Sitting well")
    shot(page, shots, "care-sit")
    game.click("#learn-next")
    game.wait_for(WORK)
    use("charging-phone", "spot-bed")
    assert game.text("#feedback").startswith("\u2717") and "hot" in game.text("#why"), game.text("#why")
    game = open_lesson(page, server_for, "choosing-a-used-phone-or-computer")
    for _ in range(2):
        game.click("#learn-next")
    for _ in range(2):
        kolibri_play.do_task(game)
        game.click("#try-next")
    bad += themes_contrast(game, "Used phones")
    shot(page, shots, "used-back")
    game.click("#learn-next")
    shot(page, shots, "used-laptop")
    page.set_viewport_size({"width": 390, "height": 800})
    assert testing.fits(game.frame), "wider than a phone"
    page.set_viewport_size({"width": 1100, "height": 900})
    assert not bad, "hard to read: %s" % ", ".join(bad)


def window_resize(page, server_for, shots):
    """Windows get bigger and smaller by their edges and corners, never smaller than the least they can be."""
    game = open_lesson(page, server_for, "desktop-and-windows")
    game.js("emberGame.device().open('files')")
    pc = "#pc "
    before = game.js("emberGame.device().state().windows.filter(w => w.app === 'files')[0]")
    game.frame.locator(pc + '[data-target="win:files:resize-e"]').scroll_into_view_if_needed()
    box = game.frame.locator(pc + '[data-target="win:files:resize-e"]').bounding_box()
    page.mouse.move(box["x"] + 3, box["y"] + box["height"] / 2)
    page.mouse.down()
    page.mouse.move(box["x"] + 3 - 450, box["y"] + box["height"] / 2, steps=8)
    page.mouse.up()
    after = game.js("emberGame.device().state().windows.filter(w => w.app === 'files')[0]")
    assert after["w"] == 220 and after["h"] == before["h"] and after["x"] == before["x"], (before, after)
    game.frame.locator(pc + '[data-target="win:files:resize-se"]').scroll_into_view_if_needed()
    box = game.frame.locator(pc + '[data-target="win:files:resize-se"]').bounding_box()
    page.mouse.move(box["x"] + 5, box["y"] + 5)
    page.mouse.down()
    page.mouse.move(box["x"] + 105, box["y"] + 65, steps=8)
    page.mouse.up()
    bigger = game.js("emberGame.device().state().windows.filter(w => w.app === 'files')[0]")
    assert bigger["w"] == 320 and bigger["h"] == after["h"] + 60, (after, bigger)
    shot(page, shots, "pc-resized")


def browser_lesson(page, server_for, shots):
    """Using a browser, on a computer and on a phone: every Learn page's tasks, and the check done right (the
    Internet-in-a-Box page, a real Wikipedia page through its local copy, Back, the address bar, a link, a link in a
    new tab, switching, and closing): 100% on each. The choice of device is in view, and kept."""
    for kind in ("desktop", "phone"):
        game = open_lesson(page, server_for, "using-a-browser")
        assert game.js("!document.getElementById('device-choice').hidden"), "the lesson says which device it's on"
        assert game.js("emberGame.kind()") == "desktop", "a computer with a mouse starts on the computer"
        if kind == "phone":
            game.click("#use-phone")
            assert game.js("emberGame.kind()") == "phone" and game.js("!document.getElementById('phone-box').hidden"), "the phone, when chosen"
            assert game.js("document.getElementById('use-phone').getAttribute('aria-pressed')") == "true"
        shot(page, shots, "browser-learn-%s" % kind)

        def each(game, n):
            if n in (2, 4):
                shot(page, shots, "browser-learn-%s-%d" % (kind, n))
        assert kolibri_play.do_learn(game, each) == 5
        game.wait_for(WORK)
        assert game.text("#work-device").startswith("On a phone" if kind == "phone" else "On a computer"), game.text("#work-device")
        n = 0
        while not game.js(DONE):
            n += 1
            said = kolibri_play.do_task(game)
            assert said == "✓ Well done!", "%s: %s: %s" % (kind, game.text("#task"), said)
            if n in (2, 5, 8):
                shot(page, shots, "browser-check-%s-%d" % (kind, n))
            game.click("#go-on")
        assert "100%" in game.text("#result"), game.text("#result")
        cmi, record = testing.saved(page, GAME.id)
        if kind == "phone":
            assert record["_save"] == {"device": "phone"}, record
    # Every word on a real page stands out, with each device in both of its themes.
    for kind, box in (("desktop", "#pc"), ("phone", "#phone")):
        game = open_lesson(page, server_for, "using-a-browser")
        game.click("#use-" + kind)
        game.js("emberGame.device().open('browser', { url: 'https://simple.wikipedia.org/wiki/Sierra_Leone' })")
        game.wait_for("document.querySelector('%s .egd-web-page h1') !== null" % box, 10)
        bad = []
        for dark in ("false", "true"):
            game.js("emberGame.device().set('dark', %s)" % dark)
            game.wait_for("document.querySelector('%s .egd-web-page h1') !== null" % box, 10)
            bad += ["%s dark %s: %s" % (kind, dark, b) for b in game.js(CONTRAST)]
            shot(page, shots, "browser-page-%s-dark-%s" % (kind, dark))
        if kind == "phone":
            game.tap("tabs-button")
            bad += ["phone tabs: %s" % b for b in game.js(CONTRAST)]
            game.tap("nav:back")
            game.tap("browser-menu")
            bad += ["phone menu: %s" % b for b in game.js(CONTRAST)]
            shot(page, shots, "browser-phone-menu")
        assert not bad, "hard to read: %s" % ", ".join(bad[:10])


def browser_pages(page, server_for, shots):
    """Every page in web/ shows in the browser, in its language: its title, its words, and at least one link; a
    missing page says so; and the lists in tools/web-pages all have their pages."""
    import glob
    for lang in ("en", "fr"):
        with open(os.path.join(ROOT, "tools", "web-pages", lang + ".txt"), encoding="utf-8") as f:
            wanted = [line.strip() for line in f if line.strip() and not line.startswith("#")]
        game = open_lesson(page, server_for, "using-a-browser", lang=lang)
        missing = [u for u in wanted if not game.js("window.emberWeb.has(%s)" % json.dumps(u))]
        assert not missing, "%s: pages not in web/%s: %s" % (lang, lang, missing)
        files = sorted(glob.glob(os.path.join(ROOT, "web", lang, "**", "*.html"), recursive=True))
        bad = game.js("""(async (files) => {
          const bad = [];
          for (const f of files) {
            const html = await EduGame.load(f);
            const p = EdugameDevices.web.render(html, "https://" + f.split("/").slice(2).join("/").replace(/\\.html$/, ""), {});
            if (!p.title || p.body.textContent.trim().length < 40 || !p.body.querySelector("[data-href]")) bad.push(f);
          }
          return bad;
        })(%s)""" % json.dumps([os.path.relpath(f, ROOT).replace(os.sep, "/") for f in files]))
        assert not bad, "%s: pages that don't show: %s" % (lang, bad)
    game.js("emberGame.device().open('browser', { url: 'https://example.org/nowhere' })")
    assert game.wait_for("document.querySelector('#pc .egd-web-missing') !== null", 5), "a missing page says so"
    shot(page, shots, "browser-missing")


def play_through(page, server_for, lesson, kind, nxt, lang=None, pages=4):
    """A lesson done right, start to end: every Learn page's tasks and the check, then 100%."""
    game = open_lesson(page, server_for, lesson, lang=lang)
    if game.js("emberGame.kind()") != kind:
        game.click("#use-" + kind)
    assert game.js("emberGame.kind()") == kind, (lesson, game.js("emberGame.kind()"))
    assert kolibri_play.do_learn(game) == pages, (lesson, kind)
    game.wait_for(WORK)
    while not game.js(DONE):
        said = kolibri_play.do_task(game)
        assert said.startswith("\u2713") and "help" not in said, "%s on a %s (%s): %s: %s" % (lesson, kind, lang, game.text("#task"), said)
        game.click("#go-on")
    result = game.text("#result")
    assert "100" in result, "%s on a %s (%s): %s" % (lesson, kind, lang, result)
    if nxt:
        assert nxt in game.text("#next-name"), game.text("#next-name")
    return game


def themes_contrast(game, name, then=None):
    """Hard-to-read things in the page and the device, in both page themes and both device themes."""
    bad = []
    for theme in ("light", "dark"):
        for dark in ("false", "true"):
            game.js("document.documentElement.setAttribute('data-theme', %r)" % theme)
            game.js("emberGame.device().set('dark', %s)" % dark)
            if then:
                then()
            bad += ["%s, %s page, dark %s: %s" % (name, theme, dark, b) for b in game.js(CONTRAST)]
    return bad


def typing_lesson(page, server_for, shots):
    """Typing on a phone: done right in English and French scores 100%. The keyboard: Shift once and Caps lock,
    symbols, accents by touch and hold, suggestions, autocorrect and undoing it, the edit menu, copy and paste, the
    cursor, and a real keyboard; it stands out in both themes."""
    play_through(page, server_for, "typing-on-a-phone", "phone", "Phone settings")
    play_through(page, server_for, "typing-on-a-phone", "phone", "Les param\u00e8tres du t\u00e9l\u00e9phone", lang="fr")

    game = open_lesson(page, server_for, "typing-on-a-phone")
    game.click("#learn-next")
    game.wait_for("emberGame.page() === 1")
    state = "emberGame.device().state()"
    game.tap("reply")
    assert game.js(state + ".keyboard.open"), "the reply box opens the keyboard"
    assert game.js(state + ".keyboard.shift") == "once", "a capital to start"
    game.tap("key:h")
    assert game.js(state + ".keyboard.shift") == "off", "then small letters"
    for k in "ello":
        game.tap("key:" + k)
    assert game.js(state + ".keyboard.box.text") == "Hello"
    game.tap("key:shift")
    game.tap("key:shift")
    assert game.js(state + ".keyboard.shift") == "lock", "Shift twice is Caps lock"
    game.tap("key:space")
    game.tap("key:o")
    game.tap("key:k")
    assert game.js(state + ".keyboard.box.text") == "Hello OK"
    game.tap("key:shift")
    game.tap("key:sym")
    game.tap("key:4")
    game.tap("key:abc")
    assert game.js(state + ".keyboard.box.text") == "Hello OK4"
    game.tap("key:backspace")
    assert game.js(state + ".keyboard.box.text") == "Hello OK"
    # Accents: touch and hold.
    game.hold('#phone [data-target="key:e"]')
    assert game.js(state + ".keyboard.popup"), "holding e shows its accents"
    shot(page, shots, "keyboard-accents")
    game.tap("accent:\u00e9")
    assert game.js(state + ".keyboard.box.text") == "Hello OK\u00e9"
    # Autocorrect, and Delete straight after undoes it.
    for _ in range(3):
        game.tap("key:backspace")
    for k in "teh":
        game.tap("key:" + k)
    game.tap("key:space")
    assert game.js(state + ".keyboard.box.text").endswith("the "), game.js(state + ".keyboard.box.text")
    game.tap("key:backspace")
    assert game.js(state + ".keyboard.box.text") == "Hello teh ", game.js(state + ".keyboard.box.text")
    # A real keyboard types too.
    game.frame.locator('#phone [data-target="reply"]').press("x")
    assert game.js(state + ".keyboard.box.text") == "Hello teh x", game.js(state + ".keyboard.box.text")
    bad = themes_contrast(game, "keyboard")
    shot(page, shots, "keyboard")
    # The edit menu: hold a word.
    game.hold('#phone [data-target="reply:char:1"]')
    assert game.js(state + ".keyboard.box.selection") == "Hello", game.js(state + ".keyboard.box.selection")
    assert game.js(state + ".keyboard.box.menu"), "and the edit menu shows"
    bad += themes_contrast(game, "edit menu")
    shot(page, shots, "keyboard-edit-menu")
    game.tap("edit:copy")
    assert game.js(state + ".clipboard") == "Hello"
    assert not bad, "hard to read: %s" % ", ".join(bad)


def settings_lessons(page, server_for, shots):
    """Phone settings and Computer settings: done right in English and French scores 100%. Text size, TalkBack and
    magnification on the phone; text size, the sound button, high contrast, the magnifier and the screen reader on the
    computer; every settings page stands out in both themes."""
    play_through(page, server_for, "phone-settings", "phone", "Files on a phone", pages=5)
    play_through(page, server_for, "phone-settings", "phone", None, lang="fr", pages=5)
    play_through(page, server_for, "computer-settings", "desktop", "Files on a computer", pages=5)
    play_through(page, server_for, "computer-settings", "desktop", None, lang="fr", pages=5)

    game = open_lesson(page, server_for, "phone-settings")
    state = "emberGame.device().state()"
    game.tap("app:settings")
    bad = []
    for name in ("display", "sound", "battery", "accessibility"):
        game.tap("settings:" + name)
        bad += themes_contrast(game, "phone settings, " + name)
        shot(page, shots, "phone-settings-" + name)
        game.tap("app-back")
    game.tap("settings:display")
    game.tap("choice:font:largest")
    assert game.js("document.querySelector('#phone [data-font]').getAttribute('data-font')") == "largest"
    game.tap("app-back")
    game.tap("settings:accessibility")
    game.tap("choice:hold:long")
    game.tap("toggle:mono")
    assert game.js(state + ".settings.hold") == "long" and game.js(state + ".settings.mono")
    game.tap("toggle:talkback")
    assert game.js(state + ".settings.talkback"), "TalkBack is on"
    game.tap("toggle:talkback")
    assert game.js(state + ".settings.talkback"), "one tap only picks it"
    bad += themes_contrast(game, "TalkBack")
    game.frame.locator('#phone [data-target="toggle:talkback"]').dblclick()
    assert not game.js(state + ".settings.talkback"), "a double tap uses it"

    game = open_lesson(page, server_for, "computer-settings")
    game.frame.locator('#pc [data-target="icon:settings"]').dblclick()
    game.wait_for("!!emberGame.device().state().apps.settings")
    page.mouse.move(0, 0)                           # not hovering over the icon
    bad += themes_contrast(game, "computer settings")
    shot(page, shots, "computer-settings")
    game.click('#pc [data-target="toggle:contrast"]')
    bad += ["high contrast: " + b for b in game.js(CONTRAST)]
    shot(page, shots, "computer-high-contrast")
    game.click('#pc [data-target="toggle:contrast"]')
    game.click('#pc [data-target="toggle:reader"]')
    game.click('#pc [data-target="toggle:dark"]')
    bad += themes_contrast(game, "screen reader")
    game.click('#pc [data-target="sound-button"]')
    assert game.js(state + ".soundPanel"), "the sound button opens the volume"
    bad += themes_contrast(game, "sound panel")
    shot(page, shots, "computer-sound")
    assert not bad, "hard to read: %s" % ", ".join(bad)


def computers_lessons(page, server_for, shots):
    """The keyboard, and the lessons from Installing programs to Fixing problems on a computer: done right in English
    and French scores 100%. An optional lesson is never the next one."""
    for lesson, nxt, pages in (("the-keyboard", "Computer settings", 6), ("installing-programs", "Shared computers", 5),
                               ("shared-computers", "Printing and PDFs", 5), ("printing-and-pdfs", "Phone and computer together", 4),
                               ("phone-and-computer-together", "Fixing problems on a computer", 4), ("keyboard-shortcuts", "Fixing problems on a computer", 5),
                               ("more-with-windows", "Fixing problems on a computer", 3), ("fixing-problems-on-a-computer", "Using a browser", 5)):
        play_through(page, server_for, lesson, "desktop", nxt, pages=pages)
        play_through(page, server_for, lesson, "desktop", None, lang="fr", pages=pages)


def computer_keyboard(page, server_for, shots):
    """The pretend computer's keyboard, with the learner's own: Shift, Caps Lock (the pretend one's), select, copy,
    paste, Undo and Redo; Ctrl+P and the arrow keys; and its own keys, clicked. Every new window stands out."""
    game = open_lesson(page, server_for, "the-keyboard")
    state = "emberGame.device().state()"
    note = '#pc [data-target="note-text"]'
    text = state + ".apps.notes.text"
    keys = page.keyboard

    def key(*names):
        for k in names:
            game.click('#pc [data-target="key:%s"]' % k)
    game.click("#learn-skip")                        # not a task's page: nothing ends while the keys are tried
    game.wait_for(WORK)
    game.click("#skip")
    game.click(note)
    keys.press("Control+a")
    keys.press("Shift+T")
    keys.type("wo bags")
    assert game.js(text) == "Two bags", game.js(text)
    keys.press("CapsLock")
    assert game.js(state + ".keys.caps"), "Caps Lock is on"
    keys.type(" of rice")
    assert game.js(text) == "Two bags OF RICE", game.js(text)
    keys.press("CapsLock")
    keys.press("Control+z")
    assert game.js(text).startswith("Two bags OF") and "RICE" not in game.js(text), game.js(text)
    keys.press("Control+y")
    assert game.js(text) == "Two bags OF RICE", game.js(text)
    keys.press("Control+a")
    keys.press("Control+c")
    keys.press("End")
    keys.press("Control+v")
    assert game.js(text) == "Two bags OF RICETwo bags OF RICE", game.js(text)
    # The same with the keys on the screen: Shift stays down for one key, and the cursor moves.
    key("Control", "a", "Delete", "Shift", "a", "b", " ", "c", "ArrowLeft", "Backspace", "Enter", "ArrowUp", "End", "Shift", "/")
    assert game.js(text) == "Ab?\nc", game.js(text)
    game.frame.locator(note).click(button="right")
    assert game.js(state + ".contextMenu") == "text", "a right-click in the note has its own menu"
    key("Escape")
    assert game.js(state + ".contextMenu") is None, "Esc closes it"
    key("PrintScreen")
    assert game.js(state + ".toast") == "screenshot"
    page.mouse.move(0, 0)
    bad = themes_contrast(game, "keyboard and message")
    shot(page, shots, "computer-keyboard")
    game.click('#pc [data-target="toast:open"]')
    assert game.js(state + ".focus") == "photos"

    # Every key fits its place on a small screen, and the note stays usable.
    page.set_viewport_size({"width": 400, "height": 800})
    page.wait_for_timeout(200)
    wide = game.js("Array.prototype.filter.call(document.querySelectorAll('#pc .egd-key'), function (k) { return k.scrollWidth > k.clientWidth + 1; }).map(function (k) { return k.textContent; })")
    shot(page, shots, "computer-keyboard-phone")
    page.set_viewport_size({"width": 1100, "height": 900})
    assert not wide, "keys too narrow for their words: %s" % wide

    game = open_lesson(page, server_for, "installing-programs")
    game.click("#learn-skip")
    game.wait_for(WORK)
    game.click('#pc [data-target="menu-button"]')
    game.click('#pc [data-target="menu-app:store"]')
    page.mouse.move(0, 0)
    bad += themes_contrast(game, "store")
    game.js("emberGame.device().open('installer', { program: 'video', extras: ['coupons'] })")
    game.click('#pc [data-target="setup-next"]')
    bad += themes_contrast(game, "installer")
    game.click("#skip")
    game.click("#go-on")
    game.click("#answers button")
    game.click("#go-on")
    game.wait_for(state + ".dialogName === 'admin'")
    bad += themes_contrast(game, "admin prompt")
    shot(page, shots, "computer-admin")

    game = open_lesson(page, server_for, "printing-and-pdfs")
    game.click(note)
    keys.press("Control+p")
    assert game.js(state + ".print.open"), "Ctrl+P opens the pretend print window"
    bad += themes_contrast(game, "print window")
    shot(page, shots, "computer-print")
    game.click('#pc [data-target="print-pages:some"]')
    game.frame.locator('#pc [data-target="print-range"]').fill("7")
    game.click('#pc [data-target="dialog:print"]')
    assert game.js(state + ".print.open"), "pages that aren't there: it says so, and stays open"
    assert "from 1 to 1" in game.text("#pc .egd-pc-error"), game.text("#pc .egd-pc-error")

    # A private window signs in on its own, and a wrong password is refused.
    game = open_lesson(page, server_for, "shared-computers")
    game.click("#learn-skip")
    game.wait_for(WORK)
    game.click('#pc [data-target="browser-menu"]')
    game.click('#pc [data-target="ctx:private"]')
    private = '#pc [data-win="browser-private"] '
    game.click(private + '[data-target="shortcut:https://mail.faya"]')
    game.frame.locator(private + '[data-target="page:password"]').fill("wrong")
    game.click(private + '[data-target="page:sign-in"]')
    assert "isn't right" in game.text(private + ".egd-pc-error"), game.text(private + ".egd-pc-error")
    game.frame.locator(private + '[data-target="page:password"]').fill("mango-river-42")
    keys.press("Enter")
    game.frame.locator(private + '[data-target="page:sign-out"]').wait_for()
    assert game.js(state + ".apps['browser-private'].offer") is None, "a private window doesn't offer to save the password"
    page.mouse.move(0, 0)
    bad += themes_contrast(game, "private window")
    assert not bad, "hard to read: %s" % ", ".join(bad)


def computer_extras(page, server_for, shots):
    """The phone on the desk (its files go when it's unplugged), Alt+Tab, finding words with the learner's own keys,
    windows side by side and their size again after, desktops, and a frozen window. Everything new stands out."""
    state = "emberGame.device().state()"
    keys = page.keyboard

    def tap(*targets):
        for x in targets:
            game.click('#pc [data-target="%s"]' % x)

    def app(s):
        return game.js("%s.windows.filter(function (w) { return w.app === '%s'; })[0]" % (state, s))
    game = open_lesson(page, server_for, "phone-and-computer-together")
    game.click("#learn-skip")
    game.wait_for(WORK)
    game.click("#skip")
    tap("phone:plug", "phone:notice")
    bad = themes_contrast(game, "phone, USB choices")
    tap("phone:files")
    game.frame.locator('#pc [data-target="icon:files"]').dblclick()
    tap("place:phone")
    page.mouse.move(0, 0)
    bad += themes_contrast(game, "phone in Files")
    shot(page, shots, "computer-phone")
    tap("phone:unplug")
    assert game.js(state + ".apps.files.place") == "", "unplugged, Files goes back Home"
    assert game.js(state + ".files['@phone'] === undefined"), "and the phone's files are gone"

    game = open_lesson(page, server_for, "keyboard-shortcuts")
    tap("key:Alt", "key:Tab")
    assert game.js(state + ".switcher") == "files", "Alt+Tab marks the window before"
    page.mouse.move(0, 0)
    bad += themes_contrast(game, "Alt+Tab")
    tap("key:Escape")
    assert game.js(state + ".switcher") is None and game.js(state + ".focus") == "notes", "Esc leaves it where it was"
    game.click("#learn-skip")
    game.wait_for(WORK)
    game.js("emberGame.device().open('browser')")
    game.click("#pc .egd-web-page h1")
    keys.press("Control+f")
    keys.type("the")
    assert game.js(state + ".apps.browser.find.count") > 5, game.js(state + ".apps.browser.find")
    page.mouse.move(0, 0)
    bad += themes_contrast(game, "find on the page")
    shot(page, shots, "computer-find")
    before = game.js("document.querySelector('#pc .egd-web-page').textContent")
    keys.press("Escape")
    assert game.js("document.querySelectorAll('#pc mark').length") == 0, "Esc takes the marks away"
    assert game.js("document.querySelector('#pc .egd-web-page').textContent") == before, "and the page is as it was"

    game = open_lesson(page, server_for, "more-with-windows")
    size = app("notes")["w"]
    kolibri_play.act(game, json.dumps({"action": "drag", "sel": '#pc [data-target="win:notes:title"]', "to": '#pc [data-target="edge:left"]'}))
    assert app("notes")["snap"] == "left", app("notes")
    kolibri_play.act(game, json.dumps({"action": "drag", "sel": '#pc [data-target="win:notes:title"]', "by": [60, 60]}))
    assert app("notes")["snap"] is None and app("notes")["w"] == size, app("notes")
    tap("desktops", "desktop-new")
    assert game.js(state + ".desktops.at") == 1 and game.js(state + ".focus") is None, "a new desktop is empty"
    tap("desktops")
    page.mouse.move(0, 0)
    bad += themes_contrast(game, "desktops")
    shot(page, shots, "computer-desktops")

    game = open_lesson(page, server_for, "fixing-problems-on-a-computer")
    tap("win:notes:close")
    assert game.js(state + ".dialogName") == "frozen"
    tap("dialog:wait")
    assert app("notes")["frozen"], "waiting doesn't help"
    bad += themes_contrast(game, "frozen window")
    assert not bad, "hard to read: %s" % ", ".join(bad)


def search_lesson(page, server_for, shots):
    """Searching, on a computer and on a phone, in English and French: done right scores 100%. Faya Search finds
    pages by their words, suggests a spelling, marks ads, and understands quotes, minus, and site:; its results stand
    out in both themes."""
    for kind in ("desktop", "phone"):
        play_through(page, server_for, "searching", kind, "Downloading files")
    play_through(page, server_for, "searching", "desktop", None, lang="fr")

    game = open_lesson(page, server_for, "searching")
    game.click("#use-desktop")
    b = "emberGame.device().state().apps.browser"

    def search(words):
        game.frame.locator('#pc [data-target="address"]').fill(words)
        game.frame.locator('#pc [data-target="address"]').press("Enter")
        game.wait_for("%s.url.indexOf('search.faya') >= 0 && !!document.querySelector('#pc .search-count')" % b)
        return game.js("Array.prototype.map.call(document.querySelectorAll('#pc [data-id=\"result\"]'), function (a) { return (a.getAttribute('data-target') || '').replace(/^link:/, ''); })")

    found = search("malaria cure")
    assert "https://simple.wikipedia.org/wiki/Malaria" in found, found
    assert game.js("document.querySelectorAll('#pc .search-ad').length") == 1, "one ad"
    assert not game.js("!!document.querySelector('#pc [data-id=\"did-you-mean\"]')"), "no Did you mean for words it knows"
    bad = themes_contrast(game, "results")
    shot(page, shots, "search-results")
    search("cassva")
    assert game.js("document.querySelector('#pc [data-id=\"did-you-mean\"]').textContent") == "cassava"
    found = search("site:simple.wiktionary.org mosquito")
    assert found and all("simple.wiktionary.org" in u for u in found), found
    with_tree = search("mango")
    without = search("mango -tree")
    assert len(without) < len(with_tree) or not any("tree" in u.lower() for u in without), (with_tree, without)
    found = search('"west africa"')
    assert found, "a phrase in quotes finds pages"
    assert not search("zzqx"), "nothing for words no page has"
    assert not bad, "hard to read: %s" % ", ".join(bad)


def calls_lessons(page, server_for, shots):
    """Calls and messages, Short codes, and Useful codes: done right in English and French scores 100%. The Phone
    app: the keypad (and a real keyboard), Recents, Contacts, a call, two SIMs, a code's menu and its number pad, the
    phone's own codes, the locked phone's Emergency call, emergency contacts, and calling from Messages; they stand
    out in both themes."""
    for lesson, nxt, pages in (("calls-and-messages", "Chat apps", 5), ("short-codes", "Useful codes", 5), ("useful-codes", "Fixing problems on a phone", 6)):
        play_through(page, server_for, lesson, "phone", nxt, pages=pages)
        play_through(page, server_for, lesson, "phone", None, lang="fr", pages=pages)

    state = "emberGame.device().state()"
    bad = []
    game = open_lesson(page, server_for, "calls-and-messages")
    game.tap("app:phone")
    bad += themes_contrast(game, "keypad")
    game.frame.locator('#phone [data-target="dial:1"]').press("5")   # a real keyboard types on the keypad too
    assert game.js(state + ".appState.typed") == "5", game.js(state + ".appState.typed")
    game.tap("dial-delete")
    for k in "5550142":
        game.tap("dial:" + k)
    assert "Mum" in game.text('#phone .egd-dial-number'), "the keypad says whose number it is"
    game.tap("dial-call")
    assert game.js(state + ".appState.call.state") == "calling"
    game.wait_for(state + ".appState.call.state === 'talking'")
    game.tap("call-mute")
    assert game.js(state + ".appState.call.muted")
    bad += themes_contrast(game, "call")
    shot(page, shots, "phone-call")
    game.tap("call-end")
    game.tap("tab:recents")
    assert game.js(state + ".appState.calls[0].type") == "out", "the call is in Recents"
    bad += themes_contrast(game, "recents")
    game.tap("tab:contacts")
    bad += themes_contrast(game, "contacts")
    game.tap("contact:ama")
    game.tap("contact-message")
    assert game.js(state + ".app") == "messages" and game.js(state + ".appState.thread") == "ama", "Message opens her thread"
    game.tap("thread-call")
    assert game.js(state + ".app") == "phone" and game.js(state + ".appState.call.number") == "555 0193", "Messages calls her"
    game.tap("call-end")
    game.tap("app-back")                                        # back from Ama's contact page

    # A code: its menu, and the number pad to answer it.
    game.tap("tab:keypad")
    for k in "*555#":
        game.tap("dial:" + k)
    game.tap("dial-call")
    assert game.js(state + ".appState.ussd.id") == "main"
    game.tap("ussd-reply")
    assert game.js(state + ".keyboard.page") == "num", "a number pad to answer"
    bad += themes_contrast(game, "code menu")
    shot(page, shots, "phone-code")
    game.tap("key:9")
    game.tap("ussd-send")
    assert "not one of the choices" in game.text("#phone .egd-ussd-text"), game.text("#phone .egd-ussd-text")
    game.tap("ussd-ok")
    assert not game.js(state + ".keyboard.open"), "the keyboard goes with the menu"
    for k in "*999#":
        game.tap("dial:" + k)
    game.tap("dial-call")
    assert "invalid MMI code" in game.text("#phone .egd-ussd-text"), "an unknown code"
    game.tap("ussd-ok")
    for code, said in (("**04*9999*2580*2580#", "Wrong PIN"), ("**04*1234*2580*2581#", "Wrong PIN"), ("**04*1234*2580*2580#", "was changed"), ("**04*1234*1111*1111#", "Wrong PIN")):
        for k in code:
            game.tap("dial:" + k)
        game.tap("dial-call")
        assert said in game.text("#phone .egd-ussd-text"), code + ": " + game.text("#phone .egd-ussd-text")
        game.tap("ussd-ok")
    for k in "**21*5550188#":
        game.tap("dial:" + k)
    game.tap("dial-call")
    assert game.js(state + ".appState.forwarding") == "5550188", "**21*number# forwards calls"
    game.tap("ussd-ok")
    for k in "*#06#":
        game.tap("dial:" + k)
    assert "IMEI" in game.text("#phone .egd-ussd-text"), "*#06# shows the IMEI at once"
    game.tap("ussd-ok")

    # The locked phone: Emergency call, its emergency contacts, and Settings' Safety and emergency.
    game = open_lesson(page, server_for, "calls-and-messages")
    for _ in range(4):
        game.click("#learn-next")
    game.wait_for("emberGame.page() === 4")
    game.tap("lock-emergency")
    assert game.js(state + ".emergency"), "Emergency call opens on the locked phone"
    bad += themes_contrast(game, "emergency call")
    shot(page, shots, "phone-emergency")
    for k in "5550142":
        game.tap("dial:" + k)
    game.tap("dial-call")
    assert not game.js(state + ".appState.call"), "only emergency numbers from the locked phone"
    game.tap("emergency-info")
    assert "No emergency contacts" in game.text("#phone .egd-dialer")
    game.tap("nav:back")
    game.tap("nav:back")
    assert not game.js(state + ".emergency") and game.js(state + ".locked"), "Back leaves it, still locked"
    game = open_lesson(page, server_for, "calls-and-messages")
    game.tap("app:settings")
    game.tap("settings:emergency")
    game.tap("emergency-add")
    game.tap("emergency-pick:mum")
    bad += themes_contrast(game, "safety and emergency")
    assert game.js(state + ".settings") is not None
    assert not bad, "hard to read: %s" % ", ".join(bad)


PHONE = "emberGame.device().state()"


def fresh_phone(game, scenario):
    """The lesson's phone, started again with a scenario of the test's own."""
    game.js("emberGame.device().reset(%s)" % json.dumps(scenario))


def apps_lessons(page, server_for, shots):
    """Installing apps and Sharing apps: done right in English and French scores 100%. Faya Store: ads above the
    results, not enough space, mobile data, no internet, stopping a download, and updates; permissions asked once, and
    changed in Settings; touch and hold on an icon; install files that need a permission, aren't whole, or are harmful;
    and an app that isn't installed isn't on the phone. Everything stands out in both themes."""
    for lesson, nxt, pages in (("installing-apps", "Sharing apps", 5), ("sharing-apps", "Calls and messages", 4)):
        play_through(page, server_for, lesson, "phone", nxt, pages=pages)
        play_through(page, server_for, lesson, "phone", None, lang="fr", pages=pages)

    bad = []
    game = open_lesson(page, server_for, "installing-apps")
    game.tap("all-apps")
    assert not game.js("!!document.querySelector('#phone [data-target=\\'app:plenty-heaps\\']')"), "not installed: not on the phone"
    game.tap("nav:home")
    game.tap("app:store")
    bad += themes_contrast(game, "store")
    game.tap("store-search")
    for k in "torch":
        game.tap("key:" + k)
    game.tap("key:enter")
    assert game.js(PHONE + ".appState.results")[0] == "light", game.js(PHONE + ".appState.results")
    assert "Ad" in game.text('#phone [data-target="store-app:light"]'), "a paid result says Ad"
    bad += themes_contrast(game, "store results")
    game.tap("app-back")
    game.tap("store-app:dictionary")
    bad += themes_contrast(game, "store app")
    shot(page, shots, "phone-store")
    game.tap("store-install")
    game.tap("store-cancel")
    assert game.js(PHONE + ".appState.status") == "none", "Cancel stops the download"
    page.wait_for_timeout(1200)
    assert not game.js(PHONE + ".installed.dictionary"), "and it stays stopped"

    apps = [{"id": "big", "name": "Big", "icon": "video", "color": "#c62828", "size": 900}, {"id": "mid", "name": "Mid", "icon": "scan", "color": "#00695c", "size": 60,
             "permissions": ["camera"], "page": {"actions": [{"id": "go", "label": "Go", "needs": "camera", "yes": "Yes", "no": "No"}]}},
            {"id": "old", "name": "Old", "icon": "book", "color": "#6a1b9a", "size": 10}]
    sc = {"locked": False, "settings": {"wifi": False, "data": True}, "store": {"apps": apps}, "installed": [{"id": "old", "update": 5}], "home": ["store", "settings", "files", "old"],
          "storage": {"internal": {"total": 1000, "system": 500, "files": {"Download": {
              "bad.apk": {"type": "apk", "size": 5, "app": "mid", "harmful": "It reads your messages."}, "half.apk": {"type": "apk", "size": 5, "app": "mid", "broken": True}}}}}}
    fresh_phone(game, sc)
    game.tap("app:store")
    game.tap("store-app:big")
    game.tap("store-install")
    assert game.js(PHONE + ".dialogKind") == "no-space", "bigger than the free space"
    bad += themes_contrast(game, "no space")
    game.tap("dialog:cancel")
    game.tap("app-back")
    game.tap("store-app:mid")
    game.tap("store-install")
    assert game.js(PHONE + ".dialogKind") == "mobile-data", "it asks before using mobile data"
    game.tap("dialog:anyway")
    assert game.wait_for(PHONE + ".installed.mid", 5), "then installs"
    game.tap("store-open")
    game.tap("do:go")
    bad += themes_contrast(game, "permission")
    game.tap("dialog:once")
    assert game.js(PHONE + ".installed.mid.permissions.camera") == "ask", "Only this time asks again"
    game.tap("do:go")
    game.tap("dialog:deny")
    game.tap("do:go")
    assert not game.js(PHONE + ".dialog") and "No" in game.text("#phone .egd-app-said"), "Don't allow isn't asked again"
    bad += themes_contrast(game, "an installed app")
    game.tap("nav:home")
    game.hold('#phone [data-target="app:mid"]')
    assert game.js(PHONE + ".dialogKind") == "icon-menu"
    game.tap("icon:info")
    game.tap("perm:camera")
    assert game.js(PHONE + ".installed.mid.permissions.camera") == "allow", "Settings changes it"
    bad += themes_contrast(game, "app info")
    game.tap("app-uninstall")
    game.tap("dialog:uninstall")
    assert not game.js(PHONE + ".installed.mid") and game.js(PHONE + ".appState.page") == "apps", "gone, and back at the list of apps"
    bad += themes_contrast(game, "apps in settings")
    game.tap("nav:home")
    game.tap("app:store")
    game.tap("store-tab:mine")
    game.tap("store-app:old")
    game.tap("store-update")
    assert game.wait_for(PHONE + ".appState.status === 'installed'", 5), "an update"
    game.js("emberGame.device().set('data', false)")
    game.tap("store-tab:home")
    game.tap("store-app:mid")
    game.tap("store-install")
    assert game.js(PHONE + ".dialogKind") == "offline"
    game.tap("dialog:ok")
    # Install files, from Files.
    game.tap("nav:home")
    game.tap("app:files")
    game.tap("cat:download")
    game.tap("item:half.apk")
    assert game.js(PHONE + ".dialogKind") == "unknown-source"
    game.tap("dialog:settings")
    bad += themes_contrast(game, "install unknown apps")
    game.tap("source:files")
    assert game.js(PHONE + ".app") == "files" and game.js(PHONE + ".dialogKind") == "package-broken", "allowed: back to the file, which isn't whole"
    game.tap("dialog:ok")
    game.tap("item:bad.apk")
    game.tap("dialog:install")
    assert game.js(PHONE + ".dialogKind") == "package-harmful"
    bad += themes_contrast(game, "harmful app")
    shot(page, shots, "phone-harmful-app")
    game.tap("dialog:ok")
    assert not game.js(PHONE + ".installed.mid"), "Don't install"
    game.tap("nav:home")
    game.tap("app:settings")                  # still on Install unknown apps
    game.tap("app-back")
    game.tap("app-back")
    game.tap("settings:storage")
    assert "10 MB" in game.text('#phone [data-target="storage-kind:internal:apps"]'), "installed apps take space"

    game = open_lesson(page, server_for, "sharing-apps")
    game.tap("app:share")
    bad += themes_contrast(game, "faya send")
    game.tap("share-receive")
    bad += themes_contrast(game, "an offer")
    game.tap("share-accept")
    assert "internal/Download/plenty-heaps.apk" in game.js(PHONE + ".storage.internal.paths"), "what's received is in Download"
    bad += themes_contrast(game, "received")
    assert not bad, "hard to read: %s" % ", ".join(bad)


def chat_lesson(page, server_for, shots):
    """Chat apps: done right in English and French scores 100%. FayaChat: a message waits without the internet and goes
    with it, a tap on the microphone records until Send, a group's info, forwarding to one chat at a time, and blocking;
    it stands out in both themes, and its messages can be picked with the keyboard."""
    play_through(page, server_for, "chat-apps", "phone", "Short codes", pages=5)
    play_through(page, server_for, "chat-apps", "phone", None, lang="fr", pages=5)
    bad = []
    game = open_lesson(page, server_for, "chat-apps")
    game.tap("app:chat")
    bad += themes_contrast(game, "chats")
    game.tap("chat:ama")
    bad += themes_contrast(game, "a chat")
    shot(page, shots, "phone-chat")
    game.js("emberGame.device().set('wifi', false)")
    game.tap("chat-mic")
    assert game.js(PHONE + ".appState.recording") == "locked", "a tap keeps recording"
    bad += themes_contrast(game, "recording")
    game.tap("voice-send")
    assert game.js(PHONE + ".appState.last.status") == "waiting" and "Waiting" in game.text("#phone .egd-bubble.egd-me:last-child")
    bad += themes_contrast(game, "waiting")
    game.js("emberGame.device().set('wifi', true)")
    assert game.js(PHONE + ".appState.last.status") == "delivered", "it goes once there's the internet"
    game.frame.locator('#phone [data-target="chat-msg:0"]').press("Enter")
    assert game.js(PHONE + ".appState.selected") == 0, "Enter picks a message"
    bad += themes_contrast(game, "a message picked")
    game.tap("msg-copy")
    assert game.js(PHONE + ".clipboard") == "Are you coming to practice?"
    game.tap("chat-attach")
    bad += themes_contrast(game, "photos")
    game.tap("attach:goat")
    bad += themes_contrast(game, "a photo")
    game.tap("app-back")
    game.tap("chat:market")
    game.hold('#phone [data-target="chat-msg:2"]')
    game.tap("msg-forward")
    game.tap("forward-to:ama")
    game.tap("forward-to:mum")
    assert game.js(PHONE + ".appState.to") == ["mum"], "forwarded many times: one chat at a time"
    bad += themes_contrast(game, "forward")
    game.tap("app-back")
    game.tap("msg-cancel")
    game.tap("chat-title")
    bad += themes_contrast(game, "group info")
    game.tap("app-back")
    game.tap("app-back")
    game.tap("chat-new")
    bad += themes_contrast(game, "new chat")
    game.tap("contact:musa")
    game.tap("chat-title")
    game.tap("chat-block")
    game.tap("dialog:block")
    assert "You blocked Musa" in game.text("#phone .egd-chat-offline"), "blocked: nothing to write in"
    bad += themes_contrast(game, "blocked")
    assert not bad, "hard to read: %s" % ", ".join(bad)


def phone_review_lessons(page, server_for, shots):
    """Phone shortcuts and Fixing problems on a phone: done right in English and French scores 100%. Two apps at once,
    editing the quick settings, the side buttons (Power once, twice, and held), restarting, a frozen app, the camera
    with no room, and a local page behind mobile data; they stand out in both themes, and the phone still fits."""
    for lesson, nxt, pages in (("phone-shortcuts", "Fixing problems on a phone", 4), ("fixing-problems-on-a-phone", "Kinds of computers", 5)):
        play_through(page, server_for, lesson, "phone", nxt, pages=pages)
        play_through(page, server_for, lesson, "phone", None, lang="fr", pages=pages)
    bad = []
    game = open_lesson(page, server_for, "phone-shortcuts")
    game.tap("nav:recent")
    bad += themes_contrast(game, "recent apps")
    game.tap("card-menu:browser")
    game.tap("card:split")
    game.tap("nav:back")
    assert game.js(PHONE + ".view") == "recents" and not game.js(PHONE + ".splitPick"), "Back changes your mind"
    game.tap("card-menu:browser")
    game.tap("card:split")
    game.tap("app:messages")
    assert game.js(PHONE + ".split") == {"top": "browser", "bottom": "messages"}
    game.tap("bookmark:news.faya")
    assert "Faya News" in game.text('#phone [data-target="split:top"]'), "the top app still works"
    game.tap("thread:aminata")
    assert game.js("!!document.querySelector('#phone [data-target=\\'split:bottom\\'] .egd-reply')"), "and so does the bottom one"
    bad += themes_contrast(game, "split screen")
    shot(page, shots, "phone-split")
    game.tap("split-close:bottom")
    assert game.js(PHONE + ".app") == "browser" and not game.js(PHONE + ".split")
    game.tap("status-bar")
    bad += themes_contrast(game, "quick settings")
    game.tap("tiles-edit")
    bad += themes_contrast(game, "editing quick settings")
    game.tap("tile-remove:torch")
    game.tap("tile-add:batterySaver")
    game.tap("tiles-done")
    assert game.js(PHONE + ".tiles") == ["wifi", "data", "airplane", "dark", "batterySaver"], game.js(PHONE + ".tiles")
    game.tap("tile:batterySaver")
    assert game.js(PHONE + ".settings.batterySaver")
    game.tap("nav:back")
    game.tap("volume-down")
    assert game.js(PHONE + ".settings.media") == 6
    game.tap("power")
    assert game.wait_for(PHONE + ".locked", 3), "one press locks it"
    game.frame.locator('#phone [data-target="power"]').dblclick()
    assert game.js(PHONE + ".app") == "camera" and not game.js(PHONE + ".locked"), "two presses open the camera"
    bad += themes_contrast(game, "camera")
    game.hold('#phone [data-target="power"]')
    page.wait_for_timeout(600)
    assert game.js(PHONE + ".dialogKind") == "power" and not game.js(PHONE + ".locked"), "holding it opens its menu, and nothing else"
    bad += themes_contrast(game, "power menu")
    game.tap("power:restart")
    assert game.js(PHONE + ".view") == "boot" and game.js(PHONE + ".recents") == [], "a restart closes everything"
    assert game.wait_for(PHONE + ".view === 'lock'", 5), "then asks for the PIN"
    page.set_viewport_size({"width": 390, "height": 800})
    assert testing.fits(game.frame), "with its side buttons, it fits a phone"
    page.set_viewport_size({"width": 1100, "height": 900})

    game = open_lesson(page, server_for, "fixing-problems-on-a-phone")
    assert "No internet" in game.text('#phone [data-target="offline"]')
    bad += themes_contrast(game, "no internet")
    fresh_phone(game, {"locked": False, "networks": [], "frozen": ["browser"], "recents": ["browser"], "open": {"app": "browser"}})
    game.tap("frozen")
    bad += themes_contrast(game, "not responding")
    game.tap("dialog:wait")
    game.tap("frozen")
    game.tap("dialog:close")
    assert game.js(PHONE + ".view") == "home" and game.js(PHONE + ".frozen") == [], "closed, and it works again"
    assert not bad, "hard to read: %s" % ", ".join(bad)


def office_lessons(page, server_for, shots):
    """Writing a document, Formatting text, and Checking a document: done right in English and French scores 100%.
    Faya Writer: typing, Ctrl+B, styles, Undo, saving as .docx and .odt (and a name it refuses), opening a document
    from Files, a PDF that opens to read only, Spelling, and Find and replace; it stands out in both themes."""
    for lesson, nxt, pages in (("writing-a-document", "Formatting text", 4), ("formatting-text", "Checking a document", 4), ("checking-a-document", "Spreadsheet basics", 3)):
        play_through(page, server_for, lesson, "desktop", nxt, pages=pages)
        play_through(page, server_for, lesson, "desktop", None, lang="fr", pages=pages)

    wr = "emberGame.device().state().apps.writer"
    bad = []
    game = open_lesson(page, server_for, "writing-a-document")
    game.frame.locator('#pc [data-target="icon:writer"]').dblclick()
    game.wait_for("!!" + wr)
    page.mouse.move(0, 0)
    pg = game.frame.locator('#pc [data-target="w-page"]')
    pg.click()
    page.keyboard.type("Hello")
    page.keyboard.press("Control+a")
    page.keyboard.press("Control+b")
    assert game.js(wr + ".paragraphs[0].bold"), "Ctrl+B makes it bold"
    page.keyboard.press("Control+z")
    assert not game.js(wr + ".paragraphs[0].bold"), "Ctrl+Z takes it back"
    assert game.js(wr + ".words") == 1 and "Words: 1" in game.text('#pc [data-target="w-words"]')
    bad += themes_contrast(game, "writer")
    for m in ("file", "style", "size", "color"):
        game.click('#pc [data-target="w-%s"]' % m)
        assert game.js(wr + ".menu") == m
        bad += themes_contrast(game, "writer %s menu" % m)
        game.click('#pc [data-target="w-%s"]' % m)
    game.click('#pc [data-target="w-file"]')
    game.click('#pc [data-target="w-save"]')
    assert game.js(wr + ".panel") == "save", "a new document asks for a name"
    bad += themes_contrast(game, "save panel")
    shot(page, shots, "writer-save")
    game.click('#pc [data-target="w-save-ok"]')
    assert game.js(wr + ".panel") == "save" and "name" in game.text("#pc .egd-w-panel").lower(), "no name: it says so"
    game.frame.locator('#pc [data-target="w-save-name"]').fill("Hi")
    game.click('#pc [data-target="w-type:docx"]')
    game.click('#pc [data-target="w-save-ok"]')
    assert game.js(wr + ".path") == "Documents/Hi.docx" and not game.js(wr + ".dirty")
    assert "Hi.docx" in game.text("#pc .egd-pc-title-text"), game.text("#pc .egd-pc-title-text")
    game.click('#pc [data-target="w-file"]')
    game.click('#pc [data-target="w-export"]')
    game.click('#pc [data-target="w-save-ok"]')
    assert game.js("emberGame.device().state().files.Documents['Hi.pdf'].type") == "pdf", "a PDF in Documents"
    game.click('#pc [data-target="win:writer:close"]')
    # Files opens a PDF in the PDF reader, with the document's words; File > Print opens the print window.
    game.frame.locator('#pc [data-target="icon:files"]').dblclick()
    game.frame.locator('#pc [data-target="item:Documents"]').dblclick()
    game.frame.locator('#pc [data-target="item:Hi.pdf"]').dblclick()
    game.wait_for("emberGame.device().state().apps.pdf && emberGame.device().state().apps.pdf.path === 'Documents/Hi.pdf'")
    assert "Hello" in game.text("#pc .egd-pdf-pages"), game.text("#pc .egd-pdf-pages")
    game.click('#pc [data-target="win:pdf:close"]')
    game.frame.locator('#pc [data-target="item:Hi.docx"]').dblclick()
    game.wait_for(wr + " && " + wr + ".path === 'Documents/Hi.docx'")
    game.click('#pc [data-target="w-file"]')
    game.click('#pc [data-target="w-print"]')
    assert game.js("emberGame.device().state().print.open"), "File > Print opens the print window"
    game.click('#pc [data-target="dialog:cancel"]')

    # Spelling and Find and replace, in both themes.
    game = open_lesson(page, server_for, "checking-a-document")
    game.click('#pc [data-target="w-spelling"]')
    assert game.js(wr + ".spelling.word") == "recieve"
    bad += themes_contrast(game, "spelling")
    shot(page, shots, "writer-spelling")
    game.click('#pc [data-target="w-find"]')
    game.frame.locator('#pc [data-target="w-find-text"]').fill("monday")
    game.frame.locator('#pc [data-target="w-replace-text"]').fill("Tuesday")
    game.click('#pc [data-target="w-replace-all"]')
    assert "2 replaced" in game.text("#pc .egd-w-found"), game.text("#pc .egd-w-found")
    assert "Tuesday" in game.js(wr + ".paragraphs[2].text")
    bad += themes_contrast(game, "find and replace")
    assert not bad, "hard to read: %s" % ", ".join(bad)


def office_basics(page, server_for, shots):
    """Office basics done right in English and French scores 100%. By hand: the wrong program, the wrong cell copied, the
    total copied from Faya Sheets and pasted in Faya Writer (buttons and keys, both ways), and everything stands out."""
    play_through(page, server_for, "office-basics", "desktop", "Writing a document", pages=5)
    play_through(page, server_for, "office-basics", "desktop", None, lang="fr", pages=5)
    apps, bad = "emberGame.device().state().apps", []

    def at(n):
        game = open_lesson(page, server_for, "office-basics")
        for _ in range(n - 1):
            game.click("#learn-next")
        page.mouse.move(0, 0)
        page.wait_for_timeout(200)
        return game

    game = at(1)
    shot(page, shots, "office-basics-1")
    game.frame.locator('#pc [data-target="icon:slides"]').dblclick()
    page.wait_for_timeout(200)
    assert "word processor" in game.text("#try-why"), "the wrong program says why"
    game = at(2)
    game.frame.locator('#pc [data-target="icon:files"]').dblclick()
    page.wait_for_timeout(200)
    game.frame.locator('#pc [data-target="item:Documents"]').dblclick()
    page.wait_for_timeout(200)
    shot(page, shots, "office-basics-2")
    for n in (3, 4):
        game = at(n)
        shot(page, shots, "office-basics-%d" % n)
    game = at(5)
    bad += themes_contrast(game, "Copying between programs")
    shot(page, shots, "office-basics-5")
    game.click('#pc [data-target="cell:B2"]')
    game.click('#pc [data-target="s-copy"]')
    assert "B5" in game.text("#try-why"), "the wrong cell says why"
    game.click('#pc [data-target="cell:B5"]')
    page.keyboard.press("Control+c")
    game.click('#pc [data-target="task:writer"]')
    game.click('#pc [data-target="w-paste"]')
    assert game.js(apps + ".writer.paragraphs.slice(-1)[0].text") == "155", "the total lands on the empty line at the end"
    shot(page, shots, "office-basics-pasted")
    game.click('#pc [data-target="w-undo"]')
    assert "155" not in game.js(apps + ".writer.paragraphs.map(function (p) { return p.text; }).join(' ')")
    # And the other way round, with the keys.
    game.click('#pc [data-target="w-page"]')
    page.keyboard.press("Control+Home")
    page.keyboard.press("Shift+End")
    page.keyboard.press("Control+c")
    game.click('#pc [data-target="task:sheets"]')
    game.click('#pc [data-target="cell:D1"]')
    page.keyboard.press("Control+v")
    assert game.js(apps + ".sheets.cells.D1.raw") == "School fair", "words from Faya Writer go in a cell"
    assert not bad, "Hard to see: " + "; ".join(bad)


def sheets_lessons(page, server_for, shots):
    """Spreadsheet basics, Formulas, and Sorting and formatting a table: done right in English and French scores
    100%. Faya Sheets: typing in the formula bar and in a cell, Enter and Tab, the arrow keys, Delete and Undo, a
    range's sum, formulas and their errors, copy and paste moving a formula's cells, the fill handle, AutoSum, sorting
    rows together, number formats in each language, and saving; it stands out in both themes."""
    for lesson, nxt, pages in (("spreadsheet-basics", "Formulas", 5), ("formulas", "Sorting and formatting a table", 4), ("sorting-and-formatting", "Making slides", 3)):
        play_through(page, server_for, lesson, "desktop", nxt, pages=pages)
        play_through(page, server_for, lesson, "desktop", None, lang="fr", pages=pages)

    sh = "emberGame.device().state().apps.sheets"
    bad = []
    game = open_lesson(page, server_for, "spreadsheet-basics")
    game.frame.locator('#pc [data-target="icon:sheets"]').dblclick()
    game.wait_for("!!" + sh)
    page.mouse.move(0, 0)
    game.click('#pc [data-target="cell:A1"]')
    page.keyboard.type("5")                                   # typing in a cell goes in the formula bar
    page.keyboard.press("Enter")
    assert game.js(sh + ".cells.A1.value") == 5 and game.js(sh + ".selected") == "A2", "Enter puts it in and goes down"
    page.keyboard.type("7")
    page.keyboard.press("Tab")
    assert game.js(sh + ".selected") == "B2", "Tab goes right"
    page.keyboard.press("ArrowLeft")
    page.keyboard.press("ArrowDown")
    page.keyboard.type("=A1+A2*2")
    page.keyboard.press("Enter")
    assert game.js(sh + ".cells.A3.value") == 19, "* before +"
    game.click('#pc [data-target="cell:A3"]')
    page.keyboard.press("Control+c")
    game.click('#pc [data-target="cell:B3"]')
    page.keyboard.press("Control+v")
    assert game.js(sh + ".cells.B3.raw") == "=B1+B2*2", "pasting moves a formula's cells"
    game.click('#pc [data-target="cell:C1"]')
    page.keyboard.type("=1/0")
    page.keyboard.press("Enter")
    assert game.text('#pc [data-target="cell:C1"]') == "#DIV/0!"
    game.click('#pc [data-target="cell:C2"]')
    page.keyboard.type("=SUMM(A1:A2)")
    page.keyboard.press("Enter")
    assert game.text('#pc [data-target="cell:C2"]') == "#NAME?"
    page.keyboard.press("ArrowUp")
    page.keyboard.press("Delete")
    assert not game.js(sh + ".cells.C2"), "Delete empties it"
    page.keyboard.press("Control+z")
    assert game.js(sh + ".cells.C2.raw") == "=SUMM(A1:A2)", "Undo brings it back"
    game.click('#pc [data-target="cell:A1"]')
    game.frame.locator('#pc [data-target="cell:A1"]').click(modifiers=["Shift"])
    game.frame.locator('#pc [data-target="cell:A3"]').click(modifiers=["Shift"])
    assert game.js(sh + ".range") == "A1:A3" and game.js(sh + ".stats.sum") == 31, game.js(sh + ".stats")
    bad += themes_contrast(game, "sheets")
    shot(page, shots, "sheets")
    for m in ("file", "format"):
        game.click('#pc [data-target="s-%s"]' % m)
        bad += themes_contrast(game, "sheets %s menu" % m)
        game.click('#pc [data-target="s-%s"]' % m)
    game.click('#pc [data-target="s-file"]')
    game.click('#pc [data-target="s-save"]')
    game.frame.locator('#pc [data-target="s-save-name"]').fill("Marks")
    bad += themes_contrast(game, "sheets save")
    game.click('#pc [data-target="s-save-ok"]')
    assert game.js(sh + ".path") == "Documents/Marks.ods", "an .ods to start with"
    game.click('#pc [data-target="win:sheets:close"]')
    game.frame.locator('#pc [data-target="icon:files"]').dblclick()
    game.frame.locator('#pc [data-target="item:Documents"]').dblclick()
    game.frame.locator('#pc [data-target="item:Marks.ods"]').dblclick()
    game.wait_for("!!" + sh)
    assert game.js(sh + ".cells.A3.value") == 19, "Files opens it in Faya Sheets"

    # Number formats in French: a comma for decimals, and the kola after the number.
    game = open_lesson(page, server_for, "sorting-and-formatting", lang="fr")
    game.frame.locator('#pc [data-target="cell:B3"]').click()
    game.click('#pc [data-target="s-format"]')
    game.click('#pc [data-target="s-format:money"]')
    assert game.text('#pc [data-target="cell:B3"]') == "12,00 KL", game.text('#pc [data-target="cell:B3"]')
    assert not bad, "hard to read: %s" % ", ".join(bad)


def accounts_lessons(page, server_for, shots, only):
    """Downloading files, Accounts and signing in, Password managers, Two-step verification, Email, Online forms, and
    Account theft, done right on each device they're for, in English and French."""
    both = ("phone", "desktop")
    for lesson, kinds, nxt, pages in (
            ("downloading-files", both, "Accounts and signing in", 5), ("accounts-and-signing-in", both, "Password managers", 5),
            ("password-managers", both, "Two-step verification", 5), ("two-step-verification", ("phone",), "Email", 6),
            ("email", both, "Online forms", 6), ("online-forms", both, "Shopping online", 5),
            ("shopping-online", both, "The cloud and backups", 5), ("the-cloud-and-backups", both, "Video calls", 5), ("video-calls", both, "Social media", 5), ("social-media", both, "Is this true?", 5),
            ("using-others-work", both, "AI chatbots", 5), ("ai-chatbots", both, "Scam or not?", 5), ("account-theft", ("phone",), "Privacy", 5)):
        if only and lesson not in only:
            continue
        for kind in kinds:
            play_through(page, server_for, lesson, kind, nxt, pages=pages)
            play_through(page, server_for, lesson, kind, None, lang="fr", pages=pages)


def social_library_and_ai(page, server_for, shots):
    """Faya Friends, Faya Pictures, and Faya AI, by hand: how the feed follows what you like, the mistakes the lessons watch
    for, and a chatbot that changes its answer; everything stands out in both themes, and fits the screen."""
    state, bad = "emberGame.device().state()", []

    for kind, box in (("phone", "#phone "), ("desktop", "#pc ")):
        def at(lesson, n):
            game = open_lesson(page, server_for, lesson)
            if game.js("emberGame.kind()") != kind:
                game.click("#use-" + kind)
            for _ in range(n - 1):
                game.click("#learn-next")
            page.mouse.move(0, 0)
            page.wait_for_timeout(200)
            return game

        def loc(target):
            return game.frame.locator(box + '[data-target="%s"]' % target).first

        def press(target):
            loc(target).click()
            page.wait_for_timeout(80)

        def look(name, where):
            bad.extend(themes_contrast(game, name + ", " + kind))
            over = game.js("(() => { var b = document.querySelector('%s%s'); return b.scrollWidth - b.clientWidth; })()" % (box, where))
            assert over <= 1, "%s is wider than the %s" % (name, kind)
            shot(page, shots, name.lower().replace(" ", "-") + "-" + kind)

        def why():
            return game.text("#try-why")

        web = ".egd-web-page"
        made = state + (".appState" if kind == "phone" else ".apps.browser") + ".made.app"
        ai = state + (".appState" if kind == "phone" else ".apps.assistant")

        # The feed: the wrong post hidden, a like that moves farming to the top, and a list of only what you follow.
        game = at("social-media", 1)
        look("Social feed", web)
        assert game.js(made + ".order[1]") == "soap", "an advert comes second"
        press("social-hide:match")
        assert "isn't gossip" in why(), why()
        game = at("social-media", 2)
        press("social-why:soap")
        assert "paid" in game.text(box + '[data-post="soap"] .egd-mail-note')
        press("social-hide:star")
        assert "Sponsored" in why(), why()
        press("social-like:straw")
        press("social-refresh")
        assert game.js(made + ".order[0]") in ("water", "straw"), "what you like comes first"
        press("social-following")
        order = game.js(made + ".order")
        assert "soap" not in order and order[0] in ("water", "star"), "only what you follow, newest first: %s" % order
        # Pages: the one with the most followers is the false one.
        game = at("social-media", 3)
        look("Social pages", web)
        press("social-page:mobile-2")
        look("Social page", web)
        press("social-follow")
        assert "address" in why(), why()
        # A page of your own: nothing written, then no price.
        game = at("social-media", 4)
        press("social-post")
        assert "Write something" in game.text(box + ".egd-made-error")
        look("Social post", web)
        loc("social-text").fill("Come and buy our good tomatoes")
        press("social-photo:tomatoes")
        press("social-post")
        assert "missing" in why(), why()
        look("Social posted", web)

        # The library: a goat that can't be sold, the ticks, a credit that names nobody, and sharing your own.
        game = at("using-others-work", 2)
        look("Library list", web)
        press("library-item:goat-hill")
        look("Library item", web)
        press("library-use")
        assert "NC" in why(), why()
        game = at("using-others-work", 2)
        press("library-need:sell")
        assert loc("library-item:goat-hill").count() == 0 and loc("library-item:boat").count() == 0 and loc("library-item:goat").count() == 1
        press("library-need:change")
        assert loc("library-item:tomatoes").count() == 0 and loc("library-item:tomatoes-rain").count() == 1
        game = at("using-others-work", 3)
        press("library-credit")
        assert "Choose" in game.text(box + ".egd-made-error")
        press("library-part:internet")
        look("Library credit", web)
        press("library-credit")
        assert "four things" in why(), why()
        look("Library done", web)
        game = at("using-others-work", 5)
        press("library-publish")
        assert "Choose" in game.text(box + ".egd-made-error")
        look("Library share", web)
        press("library-choose:by")
        press("library-publish")
        assert "earn" in why(), why()

        # The chatbot: a vague question, one it has no answer for, and a message with a PIN in it.
        game = at("ai-chatbots", 1)
        loc("ai-text").fill("Help me write a letter")
        press("ai-send")
        assert "guess" in why(), why()
        loc("ai-text").fill("zzz")
        loc("ai-text").press("Enter")
        page.wait_for_timeout(80)
        assert "pretend" in loc("ai-last").inner_text() and game.js(ai + ".last") is None
        loc("ai-text").fill("Please write a text to my landlord, my tap is leaking")
        press("ai-send")
        assert "bucket" in loc("ai-last").inner_text(), "other words get the same answer"
        look("AI answer", ".egd-ai")
        game = at("ai-chatbots", 4)
        look("AI draft", ".egd-ai")
        press("ai-send")
        assert "PIN" in why(), why()
        press("ai-settings")
        look("AI settings", ".egd-ai")
        game = at("ai-chatbots", 5)
        look("AI ask", ".egd-ai")
        press("ai-ask:0")
        assert "question you" in why(), why()
    assert not bad, "Hard to see: " + "; ".join(bad)


def shop_cloud_and_calls(page, server_for, shots):
    """Faya Market, Faya Cloud, and Faya Meet, by hand: what they refuse and say, and the mistakes the lessons watch for;
    everything stands out in both themes, and fits the screen."""
    state, bad = "emberGame.device().state()", []

    for kind, box in (("phone", "#phone "), ("desktop", "#pc ")):
        def at(lesson, n):
            game = open_lesson(page, server_for, lesson)
            if game.js("emberGame.kind()") != kind:
                game.click("#use-" + kind)
            for _ in range(n - 1):
                game.click("#learn-next")
            page.mouse.move(0, 0)
            page.wait_for_timeout(200)
            return game

        def loc(target):
            return game.frame.locator(box + '[data-target="%s"]' % target).first

        def press(target):
            loc(target).click()
            page.wait_for_timeout(80)

        def look(name, where):
            bad.extend(themes_contrast(game, name + ", " + kind))
            over = game.js("(() => { var b = document.querySelector('%s%s'); return b.scrollWidth - b.clientWidth; })()" % (box, where))
            assert over <= 1, "%s is wider than the %s" % (name, kind)
            shot(page, shots, name.lower().replace(" ", "-") + "-" + kind)

        def why():
            return game.text("#try-why")

        def app(name):
            return state + (".appState" if kind == "phone" else ".apps." + name)

        # The shop: the cheapest price isn't the cheapest, a wrong PIN, no way to pay chosen, and the risky seller.
        shop, web = app("browser") + ".made.app", ".egd-web-page"
        game = at("shopping-online", 1)
        look("Shop list", web)
        press("shop-item:sunny")
        look("Shop item", web)
        press("shop-add")
        assert "delivery" in why(), why()
        assert game.js(shop + ".total") == 140
        game = at("shopping-online", 2)
        look("Shop basket", web)
        press("shop-checkout")
        assert "one lamp" in why(), why()
        game = at("shopping-online", 3)
        press("shop-place")
        assert "Choose how" in game.text(box + ".egd-made-error")
        press("shop-deliver:collect")
        assert game.js(shop + ".total") == 110 and loc("shop-address").count() == 0, "collecting is free"
        press("shop-deliver:home")
        press("shop-pay:mobile")
        look("Shop checkout", web)
        press("shop-place")
        loc("shop-pin").fill("1111")
        press("shop-pay-ok")
        assert "isn't right" in game.text(box + ".egd-ask .egd-made-error"), "a wrong PIN"
        look("Shop pay", web)
        press("shop-pay-no")
        assert game.js(shop + ".ask") is None and game.js(shop + ".view") == "checkout", "cancelled: nothing is bought"
        game = at("shopping-online", 4)
        press("shop-order:kettle-1")
        press("shop-return")
        assert "reason" in game.text(box + ".egd-made-error")
        look("Shop return", web)
        press("shop-why:mind")
        press("shop-return")
        assert "broken" in why(), why()
        game = at("shopping-online", 5)
        look("Shop people", web)
        press("shop-item:kadi")
        press("shop-message")
        assert "before you've seen" in why(), why()

        # Faya Cloud: sharing needs a person, the wrong person, and the wrong file from the Trash.
        game = at("the-cloud-and-backups", 2)
        press("cloud-upload")
        look("Cloud files", ".egd-cloud")
        press("cloud-file:garden-photos.zip")
        look("Cloud share", ".egd-cloud")
        press("cloud-share")
        assert "Choose a person" in game.text(box + ".egd-mail-note")
        press("cloud-who:1")
        press("cloud-can:edit")
        press("cloud-share")
        assert "Choose Musa" in why(), why()
        game = at("the-cloud-and-backups", 3)
        press("cloud-tab:backup")
        press("backup-on")
        look("Cloud backup", ".egd-cloud")
        assert not why(), "on, but not yet only on Wi-Fi"
        game = at("the-cloud-and-backups", 5)
        press("cloud-tab:trash")
        look("Cloud trash", ".egd-cloud")
        press("cloud-undelete:old-timetable.pdf")
        assert "aminata-cv" in why(), why()

        # Faya Meet: a wrong code, coming in loud, showing the wrong thing, the chat, and the data it uses.
        meet = app("meet")
        game = at("video-calls", 1)
        look("Meet start", ".egd-meet")
        loc("meet-code").fill("river-24")
        press("meet-join")
        assert "No meeting" in game.text(box + ".egd-made-error")
        loc("meet-code").fill("River 42")
        press("meet-join")
        assert "microphone on" in why(), why()
        game.wait_for(meet + ".view === 'call'")
        press("meet-leave")
        press("meet-again")
        assert game.js(meet + ".view") == "start", "back to the door, to turn the microphone off"
        game = at("video-calls", 2)
        press("meet-mic")
        press("meet-mic")
        page.wait_for_timeout(1200)
        assert not game.js(meet + ".talked"), "muted again too soon: nobody heard"
        press("meet-mic")
        game.wait_for(meet + ".talked")
        press("meet-hand")
        press("meet-chat")
        loc("meet-text").fill("Thank you")
        press("meet-send")
        assert "Thank you" in game.text(box + ".egd-meet-chat")
        look("Meet call", ".egd-meet")
        game = at("video-calls", 3)
        look("Meet weak", ".egd-meet")
        game = at("video-calls", 4)
        press("meet-share")
        look("Meet choose", ".egd-meet")
        press("meet-window:screen")
        assert "messages" in why(), why()
        look("Meet sharing", ".egd-meet")
        game = at("video-calls", 5)
        assert "800 MB" in game.text(box + ".egd-meet-data")
        press("meet-audio")
        assert "30 MB" in game.text(box + ".egd-meet-data")
        look("Meet audio", ".egd-meet")
    assert not bad, "hard to read: %s" % bad


def mail_and_proofs(page, server_for, shots):
    """Faya Mail, downloads, approving a sign-in, passkeys, and Authenticator, by hand: what they refuse and say, what they
    keep, and the mistakes the lessons watch for; everything stands out in both themes, and fits the screen."""
    state, bad = "emberGame.device().state()", []
    wide = "(() => { var b = document.querySelector('%s .egd-page, %s .egd-web'); return b.scrollWidth - b.clientWidth; })()"

    for kind, box, browser in (("phone", "#phone ", state + ".appState"), ("desktop", "#pc ", state + ".apps.browser")):
        def at(lesson, n):
            game = open_lesson(page, server_for, lesson)
            if game.js("emberGame.kind()") != kind:
                game.click("#use-" + kind)
            for _ in range(n - 1):
                game.click("#learn-next")
            page.mouse.move(0, 0)
            page.wait_for_timeout(200)
            return game

        def loc(target):
            return game.frame.locator(box + '[data-target="%s"]' % target).first

        def press(target):
            loc(target).click()
            page.wait_for_timeout(80)

        def look(name):
            bad.extend(themes_contrast(game, name + ", " + kind))
            assert game.js(wide % (box, box)) <= 1, "%s is wider than the %s" % (name, kind)
            shot(page, shots, name.lower().replace(" ", "-") + "-" + kind)

        mail = browser + ".made.app"
        # Downloads: an ad is the mistake; a second copy gets a number; the picture's menu; a stopped download goes on.
        game = at("downloading-files", 1)
        look("Downloads page")
        press("page:pic:tomatoes")
        assert not game.js(browser + ".made.more.download"), "a tap on a picture saves nothing"
        loc("page:pic:tomatoes").click(button="right")
        loc("ctx:save-image").wait_for()
        shot(page, shots, "downloads-picture-" + kind)
        press("ctx:save-image")
        game.wait_for(browser + ".made.more.download.status === 'done'")
        press("link:https://school.faya/guide")
        for name in ("tomato-guide.pdf", "tomato-guide (1).pdf"):
            press("page:get:guide")
            game.wait_for(browser + ".made.more.download.status === 'done' && " + browser + ".made.more.download.name === '%s'" % name)
        look("Downloads done")
        press("download-show")
        assert loc("item:tomato-guide (1).pdf").count() == 1, "Show in Files opens Downloads"
        game = at("downloading-files", 2)
        look("Downloads ads")
        press("page:ad-1")
        assert "ad" in game.text("#try-why"), game.text("#try-why")
        game = at("downloading-files", 4)
        press("page:get:program")
        game.wait_for("document.getElementById('try-why').textContent.indexOf('program') >= 0")
        game = at("downloading-files", 5)
        press("page:get:video")
        game.wait_for(browser + ".made.more.download.status === 'stopped'")
        look("Downloads stopped")
        press("download-close")
        assert not game.js(browser + ".made.more.download")

        # Faya Mail: refusals, names, Cc and Bcc, a file that's too big, no subject, drafts, and going back.
        game = at("email", 3)
        look("Mail inbox")
        press("mail-write")
        press("mail-send")
        assert "Who is it for" in game.text(box + ".egd-made-error"), "nobody to send to"
        loc("mail-to").fill("musa")
        loc("mail-pick:musa@mail.faya").wait_for()
        look("Mail names")
        loc("mail-to").fill("musa@mail")
        press("mail-send")
        assert "musa@mail" in game.text(box + ".egd-made-error") and loc("mail-to").get_attribute("aria-invalid") == "true"
        loc("mail-to").fill("mus")
        press("mail-pick:musa@mail.faya")
        assert loc("mail-to").input_value() == "musa@mail.faya"
        press("mail-attach")
        look("Mail files")
        press("mail-file:2")
        assert "too big" in game.text(box + ".egd-made-error"), "310 MB"
        press("mail-attach")
        press("mail-file:0")
        press("mail-more")
        loc("mail-text").fill("Hello")
        press("mail-send")
        loc("mail-anyway").wait_for()
        look("Mail no subject")
        press("mail-fix")
        press("mail-back")
        assert game.js(mail + ".folder") == "drafts" and len(game.js(mail + ".ids")) == 1, "left half-written: a draft"
        press("mail-item:" + game.js(mail + ".ids[0]"))
        assert loc("mail-text").input_value() == "Hello" and game.js(mail + ".write.files") == ["garden.jpg"], "a draft goes on"
        loc("mail-subject").fill("The match")
        press("mail-send")
        assert game.text("#try-why") or game.js("emberGame.over()"), "Musa, a subject, and a message are enough"
        game = at("email", 5)
        press("mail-item:garden")
        look("Mail message")
        press("mail-reply")
        loc("mail-text").fill("Yes")
        press("mail-send")
        assert "Reply all" in game.text("#try-why"), game.text("#try-why")
        press("mail-folder:inbox")
        press("mail-item:garden")
        press("mail-replyall")
        assert "fatu@mail.faya" in loc("mail-to").input_value() and "aminata" not in loc("mail-to").input_value()
        if kind == "phone":
            press("nav:back")
            assert game.js(mail + ".view") == "list", "Back leaves the email, not the page"
        game = at("email", 6)
        press("mail-item:prize")
        press("mail-link")
        assert "links" in game.text("#try-why"), game.text("#try-why")
        press("mail-back")
        press("mail-folder:spam")
        look("Mail spam")

    # On the phone: the wrong number, saying No, a wrong code, and codes from Authenticator.
    kind, box, browser = "phone", "#phone ", state + ".appState"
    game = at("two-step-verification", 2)
    look("Two-step app")
    loc("page:code").fill("111111")
    press("page:app-on")
    assert "Authenticator" in game.text(box + ".egd-made-error")
    press("page:otp:class")
    bad += themes_contrast(game, "Authenticator")
    shot(page, shots, "two-step-authenticator")
    code = game.js(state + ".appState.codes['class']")
    assert len(code) == 6 and code.isdigit(), code
    game = at("two-step-verification", 3)
    loc("page:user").fill("aminata-7")
    loc("page:password").fill("goat-river-window")
    press("page:signin")
    look("Two-step approve")
    press("approve:12")
    assert "number" in game.text("#try-why"), game.text("#try-why")
    press("approve:no")
    assert "stopped" in game.text(box + ".egd-web-page h1")
    game = at("two-step-verification", 4)
    press("page:passkey")
    look("Two-step passkey")
    press("passkey:no")
    assert not game.js(browser + ".made.more.passkey")
    game = at("account-theft", 1)
    look("Two-step unasked")
    press("approve:47")
    assert "Press No" in game.text("#try-why"), game.text("#try-why")
    assert not bad, "hard to read: %s" % bad


def made_websites(page, server_for, shots):
    """The made-up websites by hand: what forms refuse and say, what they keep, the mistakes the lessons watch for,
    the password manager's offers (and none on a fake page), a wrong master password, and FayaChat's account pages;
    everything stands out in both themes."""
    state, bad = "emberGame.device().state()", []

    def at(lesson, kind, n):
        """A lesson's page n, on a device."""
        game = open_lesson(page, server_for, lesson)
        if game.js("emberGame.kind()") != kind:
            game.click("#use-" + kind)
        for _ in range(n - 1):
            game.click("#learn-next")
        page.mouse.move(0, 0)
        page.wait_for_timeout(200)
        return game

    for kind, box, browser in (("phone", "#phone ", state + ".appState"), ("desktop", "#pc ", state + ".apps.browser")):
        def field(name):
            return game.frame.locator(box + '[data-target="page:%s"]' % name)

        def press(target):
            game.frame.locator(box + '[data-target="%s"]' % target).first.click()
            page.wait_for_timeout(80)

        def errors():
            return game.frame.locator(box + ".egd-made-error").all_inner_texts()

        # Creating an account: a taken name, then a weak password, and what was typed stays.
        game = at("accounts-and-signing-in", kind, 2)
        press("page:join")
        assert len(errors()) == 3, errors()
        bad += themes_contrast(game, "Errors in a form, " + kind)
        shot(page, shots, "accounts-errors-" + kind)
        field("name").fill("Aminata")
        field("user").fill("Aminata ")
        field("new-password").fill("aminata-1234-aminata")
        field("new-password").press("Enter")
        assert len(errors()) == 2 and "already" in errors()[0] and "guess" in errors()[1], errors()
        assert field("name").input_value() == "Aminata" and field("user").get_attribute("aria-invalid") == "true"
        game.js("emberGame.device().set('dark', true)")
        page.wait_for_timeout(200)
        assert field("name").input_value() == "Aminata", "what's typed stays when the page is drawn again"
        # A forgotten password: the code comes, a wrong one is refused, and closing the message works.
        game = at("accounts-and-signing-in", kind, 4)
        press("link:https://class.faya/forgot")
        field("user").fill("aminata-7")
        press("page:send-code")
        assert "482913" in game.js(browser + ".made.sms"), game.js(browser)
        bad += themes_contrast(game, "A text message, " + kind)
        shot(page, shots, "accounts-code-" + kind)
        field("code").fill("111111")
        field("new-password").fill("seven-lamps-dancing")
        press("page:reset")
        assert len(errors()) == 1 and "code" in errors()[0].lower(), errors()
        press("sms-close")
        assert game.js(browser + ".made.sms") is None

        # Forms: a tick left on is the mistake to watch for; a file that's too big is refused.
        game = at("online-forms", kind, 4)
        press("page:file:cv")
        press("file-pick:0")
        press("page:apply")
        assert len(errors()) == 1 and "too big" in errors()[0], errors()
        press("page:file:cv")
        shot(page, shots, "forms-file-" + kind)
        press("file-pick:2")
        press("page:apply")
        assert "CV" in game.text("#try-why"), game.text("#try-why")
        game = at("online-forms", kind, 1)
        bad += themes_contrast(game, "A form, " + kind)
        shot(page, shots, "forms-card-" + kind)
        game = at("online-forms", kind, 3)
        press("page:confirm")
        assert "wrong phone number" in game.text("#try-why"), game.text("#try-why")
        game = at("online-forms", kind, 5)
        field("name").fill("Musa")
        field("phone").fill("5550142")
        press("page:alerts")
        assert "ticked" in game.text("#try-why"), game.text("#try-why")

        # The password manager: a wrong master password, the list, and what it offers on real and fake pages.
        game = at("password-managers", kind, 1)
        if kind == "phone":
            press("app:vault")
        else:
            game.frame.locator(box + '[data-target="icon:vault"]').dblclick()
        vault = state + (".appState" if kind == "phone" else ".apps.vault")
        game.frame.locator(box + '[data-target="vault-master"]').fill("yellow goats")
        press("vault-unlock")
        assert game.js(vault + ".locked") and len(errors()) == 1
        game.frame.locator(box + '[data-target="vault-master"]').fill("yellow goats climb slowly")
        press("vault-unlock")
        assert not game.js(vault + ".locked")
        assert game.frame.locator(box + ".egd-vault-list .egd-vault-warn").count() == 2, "two websites with one password"
        bad += themes_contrast(game, "Passwords, " + kind)
        shot(page, shots, "passwords-list-" + kind)
        press("vault-item:library.faya")
        press("vault-show")
        assert "mango-river-42" in game.frame.locator(box + ".egd-vault-secret").inner_text()
        press("vault-copy")
        bad += themes_contrast(game, "One password, " + kind)
        game = at("password-managers", kind, 2)
        bad += themes_contrast(game, "A strong password, " + kind)
        shot(page, shots, "passwords-suggest-" + kind)
        field("user").fill("aminata-7")
        field("new-password").fill("my-own-long-password")
        press("page:join")
        assert "remember" in game.text("#try-why") or game.js(browser + ".made.offer") == "jobs.faya", game.js(browser)
        assert game.js(browser + ".made.offer") == "jobs.faya", "the browser offers to save it"
        bad += themes_contrast(game, "Save your password?, " + kind)
        press("save-password:yes")
        assert game.js(browser + ".made.offer") is None
        game = at("password-managers", kind, 3)
        press("vault:fill")
        assert field("password").input_value() == "goat-river-window"
        kolibri_play.do_task(game)
        game.click("#try-next")
        page.wait_for_timeout(200)
        assert game.frame.locator(box + '[data-target="vault:fill"]').count() == 0, "nothing for a fake page"
        assert "class-faya.help" in game.frame.locator(box + ".egd-made-none").inner_text()
        bad += themes_contrast(game, "A fake page, " + kind)
        shot(page, shots, "passwords-fake-" + kind)

    # FayaChat: answering the thief is the mistake; a PIN needs 6 digits; a wrong code is refused.
    game = at("two-step-verification", "phone", 5)
    game.tap("chat-menu")
    bad += themes_contrast(game, "FayaChat's account")
    shot(page, shots, "codes-account")
    game.tap("account-twostep")
    game.tap("pin-box")
    game.tap("key:7")
    game.tap("pin-save")
    assert "6 digits" in game.text("#phone .egd-made-error"), "a short PIN"
    bad += themes_contrast(game, "A PIN for FayaChat")
    shot(page, shots, "codes-pin")
    game = at("account-theft", "phone", 4)
    game.tap("nav:back")
    game = at("account-theft", "phone", 4)
    bad += themes_contrast(game, "A stolen account")
    game.tap("account-send")
    game.tap("code-box")
    game.tap("key:1")
    game.tap("code-go")
    assert "isn't right" in game.text("#phone .egd-made-error")
    bad += themes_contrast(game, "A stolen account's code")
    shot(page, shots, "codes-stolen")
    assert not bad, "hard to read: %s" % bad


def slides_lessons(page, server_for, shots):
    """Making slides, Designing slides, and Giving a presentation: done right in English and French scores 100%. Faya
    Slides: typing in a slide's boxes, Bold without losing the cursor, adding, moving (by mouse, buttons, and keys), and
    deleting slides, Undo, layouts keeping the words, a picture by mouse and by keys, saving and opening again from
    Files, a PDF with a page for each slide, the slideshow's keys and buttons, and presenter view; the mistakes the
    lessons watch for; it stands out in both themes, and fits a phone."""
    for lesson, nxt, pages in (("making-slides", "Designing slides", 6), ("designing-slides", "Giving a presentation", 4), ("giving-a-presentation", None, 4)):
        play_through(page, server_for, lesson, "desktop", nxt, pages=pages)
        play_through(page, server_for, lesson, "desktop", None, lang="fr", pages=pages)

    sl = "emberGame.device().state().apps.slides"
    bad = []

    def click(target, **more):
        game.frame.locator('#pc [data-target="%s"]' % target).click(**more)

    def titles():
        return game.js(sl + ".slides.map(s => s.title).join('|')")

    # Typing, Bold in the middle of it, and new points.
    game = open_lesson(page, server_for, "making-slides")
    game.frame.locator('#pc [data-target="icon:slides"]').dblclick()
    game.wait_for("!!" + sl)
    click("p-box:title")
    page.keyboard.type("Our ")
    click("p-bold")
    page.keyboard.type("garden")
    assert titles() == "Our garden" and game.js(sl + ".slides[0].bolds.title") is False, "the cursor stays after Bold"
    page.keyboard.press("Control+b")
    assert game.js(sl + ".slides[0].bolds.title") is True
    click("p-add")
    click("p-box:body")
    page.keyboard.type("One")
    page.keyboard.press("Enter")
    page.keyboard.type("Two")
    assert game.js(sl + ".slides[1].body") == ["One", "Two"], game.js(sl + ".slides[1].body")
    click("p-layout")
    click("p-layout:title")
    assert game.js(sl + ".slides[1].sub") == "One\nTwo", "another layout keeps the words"
    click("p-undo")
    assert game.js(sl + ".slides[1].layout") == "content" and game.js(sl + ".slides[1].body") == ["One", "Two"]
    click("p-redo")
    assert game.js(sl + ".slides[1].layout") == "title"

    # Slides in order: the buttons, the keys, and dragging; deleting, and Undo.
    game = open_lesson(page, server_for, "making-slides")
    for _ in range(2):
        game.click("#learn-next")
    was = "Our garden|Thank you|Why a garden?|What we grow|What we grow"
    assert titles() == was, titles()
    click("thumb:2")
    click("p-down")
    assert titles().startswith("Our garden|Why a garden?|Thank you|") and game.js(sl + ".at") == 3
    game.frame.locator('#pc [data-target="thumb:3"]').focus()
    page.keyboard.press("Control+ArrowUp")
    assert titles() == was and game.js(sl + ".at") == 2
    page.keyboard.press("Delete")
    assert game.js(sl + ".count") == 4
    page.keyboard.press("Control+z")
    assert titles() == was, "Undo brings a slide back"
    bad += themes_contrast(game, "slides")
    shot(page, shots, "slides")
    for m in ("file", "layout", "theme"):
        click("p-" + m)
        bad += themes_contrast(game, "slides %s menu" % m)
        click("p-" + m)
    for theme in ("night", "leaf", "sand"):
        click("p-theme")
        click("p-theme:" + theme)
        bad += [b for b in game.js(CONTRAST) if b]

    # Saving, and opening it again from Files.
    click("p-file")
    click("p-save")
    game.frame.locator('#pc [data-target="p-save-name"]').fill("Talk")
    bad += themes_contrast(game, "slides save")
    click("p-save-ok")
    assert game.js(sl + ".path") == "Documents/Talk.odp", "an .odp to start with"
    click("win:slides:close")
    game.frame.locator('#pc [data-target="icon:files"]').dblclick()
    game.frame.locator('#pc [data-target="item:Documents"]').dblclick()
    game.frame.locator('#pc [data-target="item:Talk.odp"]').dblclick()
    game.wait_for("!!" + sl)
    assert game.js(sl + ".count") == 5 and game.js(sl + ".theme") == "sand", "Files opens it in Faya Slides"

    # Slides as images: this one, then all of them in a folder; Photos shows them.
    click("p-file")
    click("p-images")
    bad += themes_contrast(game, "slides images")
    shot(page, shots, "slides-images")
    game.frame.locator('#pc [data-target="p-save-name"]').fill("One")
    click("p-type:jpg")
    click("p-save-ok")
    click("p-file")
    click("p-images")
    game.frame.locator('#pc [data-target="p-save-name"]').fill("All of them")
    click("p-which:all")
    click("p-save-ok")
    click("win:slides:close")
    game.frame.locator('#pc [data-target="item:One.jpg"]').wait_for()
    game.frame.locator('#pc [data-target="item:All of them"]').dblclick()
    assert game.frame.locator('#pc [data-target^="item:Slide "]').count() == 5, "a picture for each slide"
    game.frame.locator('#pc [data-target="item:Slide 2.png"]').dblclick()
    game.frame.locator("#pc .egd-photo svg text").first.wait_for()
    shot(page, shots, "slides-image-open")

    # A pale colour is explained, and a picture works with the keyboard; its side stretches it.
    game = open_lesson(page, server_for, "designing-slides")
    game.click("#learn-next")
    click("p-box:body")
    click("p-size")
    click("p-size:28")
    game.click("#try-next")
    click("p-color")
    click("p-color:white")
    assert "hard to read" in game.text("#try-why"), "white on white is explained"
    for _ in range(2):
        game.click("#learn-next")
    click("p-picture")
    bad += themes_contrast(game, "slides picture")
    click("p-picture:tomatoes.jpg")
    pic = sl + ".slides[1].pictures[0]"
    game.frame.locator('#pc [data-target="p-pic:0"]').focus()
    x, w = game.js(pic + ".x"), game.js(pic + ".w")
    for _ in range(3):
        page.keyboard.press("ArrowRight")
    page.keyboard.press("-")
    assert game.js(pic + ".x") > x and game.js(pic + ".w") < w, "the arrow keys move it, and - makes it smaller"
    assert abs(game.js(pic + ".h") / game.js(pic + ".w") - 4 / 3) < 0.01, "it keeps its shape"
    side = game.frame.locator('#pc [data-target="p-side"]')
    side.scroll_into_view_if_needed()
    box = side.bounding_box()
    page.mouse.move(box["x"] + 9, box["y"] + 9)
    page.mouse.down()
    page.mouse.move(box["x"] - 60, box["y"] + 9, steps=5)
    page.mouse.up()
    assert game.js(pic + ".h") / game.js(pic + ".w") > 1.5, "the side stretches it"
    game.frame.locator('#pc [data-target="p-pic:0"]').focus()
    page.keyboard.press("Delete")
    assert game.js(sl + ".slides[1].pictures.length") == 0

    # The slideshow: its keys, its end, and the black screen; the taskbar is out of reach under it.
    game = open_lesson(page, server_for, "giving-a-presentation")
    click("p-show")
    for key, at in (("ArrowRight", 2), ("Space", 3), ("ArrowLeft", 2), ("Enter", 3), ("PageDown", 4)):
        page.keyboard.press(key)
        assert game.js(sl + ".show.at") == at, (key, at)
    page.keyboard.press("ArrowRight")
    assert game.js(sl + ".show.over"), "the end of the slideshow"
    page.keyboard.press("ArrowLeft")
    page.keyboard.press("b")
    assert game.js(sl + ".show.black") and game.js(sl + ".show.at") == 4
    page.keyboard.press("b")
    assert not game.js(sl + ".show.black")
    bad += themes_contrast(game, "slideshow")
    shot(page, shots, "slideshow")
    click("show-screen")
    click("show-screen")
    assert game.js(sl + ".show") is None, "a click after the end ends it"
    click("p-show")
    page.keyboard.press("Escape")
    assert game.js(sl + ".show") is None and game.js("!document.querySelector('#pc .egd-pc-cover, #pc [inert]')"), "Esc ends it"

    # Presenter view, a PDF's pages, and a new page of the lesson takes the slideshow away.
    game.click("#learn-next")
    click("p-show")
    click("show-next")
    assert "40 bags" in game.text('#pc [data-target="show-notes"]'), "the notes, for the speaker"
    bad += themes_contrast(game, "presenter view")
    shot(page, shots, "presenter-view")
    for _ in range(2):
        game.click("#learn-next")
    assert game.js("!document.querySelector('#pc .egd-pc-cover')"), "a fresh computer has no slideshow"
    click("p-file")
    click("p-export")
    game.frame.locator('#pc [data-target="p-save-name"]').fill("Talk")
    click("p-save-ok")
    assert game.js("emberGame.device().state().files.Documents['Talk.pdf'].pages.length") == 4, "a page for each slide"

    # On a phone's screen, the slide still has room.
    page.set_viewport_size({"width": 390, "height": 800})
    game = open_lesson(page, server_for, "giving-a-presentation", lang="fr")
    assert game.js(sl + ".unit") > 1.6, "the slide is %s px wide" % (game.js(sl + ".unit") * 100)
    shot(page, shots, "slides-phone")
    page.set_viewport_size({"width": 1100, "height": 900})
    assert not bad, "hard to read: %s" % ", ".join(bad)


def tricks_lessons(page, server_for, shots):
    """Is this site real?, Fake apps, and Viruses and malware, done right on each device they're for, in English and
    French."""
    both = ("phone", "desktop")
    for lesson, kinds, nxt in (("is-this-site-real", both, "Fake apps"), ("fake-apps", ("phone",), "Account theft"),
                               ("viruses-and-malware", both, "Digital wellbeing")):
        for kind in kinds:
            play_through(page, server_for, lesson, kind, nxt, pages=5)
            play_through(page, server_for, lesson, kind, None, lang="fr", pages=5)


def tricks_by_hand(page, server_for, shots):
    """The mistakes those lessons watch for: opening a look-alike link, typing a PIN on a fake page, installing the copy,
    letting wallpapers read messages, opening the strange install file, and pressing a false warning's button; what
    Security finds, and that it finds nothing afterwards. Everything stands out in both themes."""
    state, bad = "emberGame.device().state()", []

    def at(lesson, kind, n):
        """A lesson's page n, on a device."""
        game = open_lesson(page, server_for, lesson)
        if game.js("emberGame.kind()") != kind:
            game.click("#use-" + kind)
        for _ in range(n - 1):
            game.click("#learn-next")
        page.mouse.move(0, 0)
        page.wait_for_timeout(200)
        return game

    for kind, box in (("phone", "#phone "), ("desktop", "#pc ")):
        def press(target, **how):
            game.frame.locator(box + '[data-target="%s"]' % target).first.click(**how)
            page.wait_for_timeout(80)

        game = at("is-this-site-real", kind, 1)
        assert "class.faya.sign-in.help" in (game.frame.locator(box + '[data-target="address"]').input_value()), "the whole name shows"
        bad += themes_contrast(game, "A look-alike, " + kind)
        shot(page, shots, "site-lookalike-" + kind)
        game = at("is-this-site-real", kind, 3)
        assert game.frame.locator(box + ".egd-glow").count() == 0, "no ring gives the answer away"
        game.click("#try-show")
        assert game.frame.locator(box + ".egd-glow").count() == 1, "Show me still shows it"
        shot(page, shots, "site-links-" + kind)
        if kind == "desktop":
            game.frame.locator(box + '[data-target="link:https://classfaya.win/"]').hover()
            assert "classfaya.win" in game.text(box + ".egd-web-status")
        press("link:https://classfaya.win/")
        assert "isn't class.faya" in game.text("#try-why"), game.text("#try-why")
        game = at("is-this-site-real", kind, 4)
        bad += themes_contrast(game, "A frightening page, " + kind)
        shot(page, shots, "site-money-" + kind)
        game.frame.locator(box + '[data-target="page:phone"]').fill("555 0100")
        game.frame.locator(box + '[data-target="page:pin"]').fill("1234")
        press("page:unlock")
        assert "thief" in game.text("#try-why"), game.text("#try-why")

        game = at("viruses-and-malware", kind, 4)
        shot(page, shots, "malware-alarm-" + kind)
        press("page:clean")
        assert "Don't press" in game.text("#try-why"), game.text("#try-why")

        # Security: it finds both things, one goes, and a scan afterwards finds only what's left.
        game = at("viruses-and-malware", kind, 3)
        if kind == "phone":
            press("app:protect")
        else:
            game.frame.locator(box + '[data-target="icon:protect"]').dblclick()
        app = state + (".appState" if kind == "phone" else ".apps.protect")
        press("protect-scan")
        page.wait_for_function("() => true")
        page.wait_for_timeout(900)
        assert game.js(app + ".found") == ["ads", "spy"], game.js(app)
        bad += themes_contrast(game, "Security, " + kind)
        shot(page, shots, "malware-security-" + kind)
        press("protect-remove:spy")
        press("protect-scan")
        page.wait_for_timeout(900)
        assert game.js(app + ".found") == ["ads"], game.js(app)
        press("protect-remove:ads")
        bad += themes_contrast(game, "Security, nothing found, " + kind)
        assert "Nothing harmful" in game.text(box + ".egd-protect-state")

    # On the phone, a held link's menu shows where it goes.
    game = at("is-this-site-real", "phone", 3)
    game.frame.locator('#phone [data-target="link:https://classfaya.win/"]').click(button="right")
    assert "classfaya.win" in game.text("#phone .egd-sheet-title")

    # Fake apps: the copy comes first, as an ad; installing it, allowing SMS, and opening the file are mistakes.
    game = at("fake-apps", "phone", 1)
    game.tap("store-search")
    for key in "faya":
        game.tap("key:" + key)
    game.tap("store-go")
    page.wait_for_timeout(200)
    assert game.js(state + ".appState.results")[0] == "pay-copy", game.js(state + ".appState.results")
    shot(page, shots, "fake-results")
    game.frame.locator('#phone [data-target="store-app:pay-copy"]').first.click()
    bad += themes_contrast(game, "A copy's page")
    shot(page, shots, "fake-copy")
    game.tap("store-install")
    page.wait_for_timeout(1300)
    assert "CashApps 247" in game.text("#try-why"), game.text("#try-why")
    game = at("fake-apps", "phone", 2)
    game.tap("app:wallpapers")
    shot(page, shots, "fake-sms")
    game.tap("dialog:allow")
    assert "codes" in game.text("#try-why"), game.text("#try-why")
    game = at("fake-apps", "phone", 3)
    game.js("emberGame.device().open('files', { path: 'internal/Download' })")
    page.wait_for_timeout(200)
    game.tap("item:fayachat-gold.apk")
    shot(page, shots, "fake-file")
    assert "Opening it" in game.text("#try-why"), game.text("#try-why")
    game = at("fake-apps", "phone", 4)
    bad += themes_contrast(game, "Free data")
    shot(page, shots, "fake-data")
    assert not bad, "hard to read: %s" % bad


def judgement_lessons(page, server_for, shots):
    """Is this true?, Privacy, and Digital wellbeing, done right on each device they're for, in English and French."""
    both = ("phone", "desktop")
    for lesson, kinds, nxt in (("is-this-true", both, "Using others' work"), ("privacy", both, "Viruses and malware"),
                               ("digital-wellbeing", ("phone",), "Setting up a computer")):
        for kind in kinds:
            play_through(page, server_for, lesson, kind, nxt, pages=5)
            play_through(page, server_for, lesson, kind, None, lang="fr", pages=5)


def judgement_by_hand(page, server_for, shots):
    """The mistakes those lessons watch for: sharing the rumour, posting to everyone, sharing the wrong photo or its
    place, accepting every cookie, turning off a person's messages, answering a bully, and blocking before keeping proof.
    The false claim and the real page are both there to read, and everything stands out in both themes."""
    state, bad = "emberGame.device().state()", []

    def at(lesson, kind, n):
        """A lesson's page n, on a device."""
        game = open_lesson(page, server_for, lesson)
        if game.js("emberGame.kind()") != kind:
            game.click("#use-" + kind)
        for _ in range(n - 1):
            game.click("#learn-next")
        page.mouse.move(0, 0)
        page.wait_for_timeout(200)
        return game

    for kind, box in (("phone", "#phone "), ("desktop", "#pc ")):
        def press(target):
            game.frame.locator(box + '[data-target="%s"]' % target).first.click()
            page.wait_for_timeout(100)

        def why(words):
            assert words in game.text("#try-why"), game.text("#try-why")

        game = at("is-this-true", kind, 1)
        assert game.frame.locator(box + ".egd-glow").count() == 0, "no ring gives the answer away"
        bad += themes_contrast(game, "A rumour, " + kind)
        shot(page, shots, "true-rumour-" + kind)
        press("page:share")
        why("214 people")
        game = at("is-this-true", kind, 2)
        shot(page, shots, "true-tea-" + kind)
        game = at("is-this-true", kind, 3)
        kolibri_play.do_task(game)
        assert "mosquito" in game.frame.locator(box + ".egd-web-page").inner_text()
        shot(page, shots, "true-malaria-" + kind)

        game = at("privacy", kind, 1)
        game.click("#try-answers button")
        game.click("#try-next")
        bad += themes_contrast(game, "A post, " + kind)
        shot(page, shots, "privacy-post-" + kind)
        press("page:post")
        why("public")
        game = at("privacy", kind, 2)
        bad += themes_contrast(game, "A profile, " + kind)
        shot(page, shots, "privacy-profile-" + kind)
        press("page:who:friends")
        press("page:save")
        why("still open")
        game = at("privacy", kind, 3)
        press("page:file:photo")
        press("file-pick:0")
        press("page:share")
        why("who you are")
        game = at("privacy", kind, 3)
        press("page:file:photo")
        press("file-pick:2")
        shot(page, shots, "privacy-photo-" + kind)
        press("page:share")
        why("the place went")
        game = at("privacy", kind, 4)
        bad += themes_contrast(game, "Cookies, " + kind)
        shot(page, shots, "privacy-cookies-" + kind)
        press("page:all")
        why("312")

    # On the phone: screen time, notifications, and a bully.
    game = at("digital-wellbeing", "phone", 1)
    game.tap("app:settings")
    game.tap("settings:wellbeing")
    game.click("#try-next")
    game.tap("time-app:video")
    bad += themes_contrast(game, "Screen time")
    shot(page, shots, "wellbeing-time")
    game.tap("timer:video:60")
    assert game.js(state + ".appState.timers.video") == 60 and "Well done" not in game.text("#try-feedback")
    game = at("digital-wellbeing", "phone", 2)
    game.tap("app:settings")
    game.tap("settings:notifications")
    bad += themes_contrast(game, "Notifications")
    shot(page, shots, "wellbeing-notifications")
    game.tap("notify:chat")
    assert "Keep that one" in game.text("#try-why"), game.text("#try-why")
    game = at("digital-wellbeing", "phone", 4)
    bad += themes_contrast(game, "Cruel messages")
    shot(page, shots, "wellbeing-mean")
    game.tap("chat-report")
    game.tap("dialog:block")
    assert "keep proof first" in game.text("#try-why"), game.text("#try-why")
    game = at("digital-wellbeing", "phone", 4)
    kolibri_play.do_task(game)
    assert "Screenshot saved" in game.text("#phone .egd-toast"), "the learner sees that it worked"
    shot(page, shots, "wellbeing-screenshot")
    assert not bad, "hard to read: %s" % bad


def software_lessons(page, server_for, shots):
    """The Software lessons, done right on a phone and a computer, in English and French. Then opening files with
    another app, once or always, and the phone's Default apps; hidden extensions; updates over mobile data; the
    mistakes the lessons watch for (opening a disguised program, pressing a false warning's button); every new page
    stands out in both themes."""
    chain = [("what-software-is", "Open source software"), ("open-source-software", "Choosing apps"),
             ("file-types-and-default-apps", "Updates"), ("updates", "Calculator")]
    for lesson, nxt in chain:
        for kind in ("phone", "desktop"):
            play_through(page, server_for, lesson, kind, nxt)
            play_through(page, server_for, lesson, kind, None, lang="fr")
    state = "emberGame.device().state()"
    bad = []

    def at(lesson, kind, n):
        """A lesson's page n, on a device."""
        game = open_lesson(page, server_for, lesson)
        if game.js("emberGame.kind()") != kind:
            game.click("#use-" + kind)
        for _ in range(n - 1):
            game.click("#learn-next")
        page.mouse.move(0, 0)
        return game

    # The phone: a disguised app, Open with, and Default apps.
    game = at("file-types-and-default-apps", "phone", 2)
    shot(page, shots, "software-types-phone")
    game.tap("item:holiday-photo.jpg.apk")
    assert "pretending" not in game.text("#try-why") and "last extension" in game.text("#try-why"), game.text("#try-why")
    game = at("file-types-and-default-apps", "phone", 3)
    game.hold('#phone [data-target="item:Market song.mp3"]')
    shot(page, shots, "software-select-phone")
    game.tap("act:open-with")
    assert game.js("document.querySelector('#phone [data-target=\"open-once\"]').disabled"), "an app is chosen first"
    game.tap("open-app:player")
    bad += themes_contrast(game, "Open with, phone")
    shot(page, shots, "software-openwith-phone")
    game.tap("nav:back")
    assert game.js(state + ".appState.opening") is None, "Back closes the sheet"
    game.tap("nav:home")
    game.tap("app:settings")
    game.tap("settings:defaults")
    game.tap("default:mp3:ask")
    bad += themes_contrast(game, "Default apps")
    shot(page, shots, "software-defaults-phone")
    game.tap("nav:home")
    game.tap("app:files")
    game.tap("item:Market song.mp3")
    assert game.js(state + ".appState.opening.path").endswith("Market song.mp3"), "with no default app, the phone asks"
    game.tap("open-app:music")
    game.tap("open-always")
    assert game.js(state + ".openWith.mp3") == "music" and game.js(state + ".app") == "music"
    bad += themes_contrast(game, "Faya Music, phone")
    shot(page, shots, "software-music-phone")

    # The computer: hidden extensions, and Open with.
    game = at("file-types-and-default-apps", "desktop", 2)
    names = "Array.from(document.querySelectorAll('#pc .egd-files-main .egd-files-name')).map(n => n.textContent)"
    assert "holiday-photo.jpg" in game.js(names), game.js(names)
    kolibri_play.do_task(game)
    assert "holiday-photo.jpg.exe" in game.js(names), game.js(names)
    shot(page, shots, "software-types-pc")
    game = at("file-types-and-default-apps", "desktop", 3)
    game.frame.locator('#pc [data-target="item:Market song.mp3"]').click(button="right")
    shot(page, shots, "software-menu-pc")
    game.click('#pc [data-target="ctx:open-with"]')
    game.click('#pc [data-target="open-app:player"]')
    game.click('#pc [data-target="open-always"]')
    bad += themes_contrast(game, "Open with, computer")
    shot(page, shots, "software-openwith-pc")
    game.click('#pc [data-target="dialog:open"]')
    assert game.js(state + ".openWith.mp3") == "player"
    bad += themes_contrast(game, "Faya Player, computer")
    game = at("open-source-software", "desktop", 1)
    kolibri_play.do_task(game)
    shot(page, shots, "software-code-pc")
    game = at("open-source-software", "phone", 4)
    kolibri_play.do_task(game)
    bad += themes_contrast(game, "Faya Reader, phone")
    shot(page, shots, "software-licence-phone")

    # Updates: over mobile data, and a false warning.
    game = at("updates", "phone", 2)
    game.tap("nav:home")
    game.tap("app:settings")
    game.tap("settings:update")
    bad += themes_contrast(game, "System update")
    shot(page, shots, "software-update-phone")
    game.tap("update-download")
    assert "bundle" in game.text("#try-why"), game.text("#try-why")
    game = at("updates", "phone", 4)
    shot(page, shots, "software-warning-phone")
    game.tap("page-button:clean")
    assert "button" in game.text("#try-why"), game.text("#try-why")
    game = at("updates", "desktop", 4)
    bad += themes_contrast(game, "Notice")
    shot(page, shots, "software-warning-pc")
    game.click('#pc [data-target="notice-button"]')
    assert "button" in game.text("#try-why"), game.text("#try-why")
    game = at("updates", "desktop", 4)
    game.click('#pc [data-target="win:notice:close"]')
    game.click("#try-next")
    game.frame.locator('#pc [data-target="icon:settings"]').dblclick()
    game.click('#pc [data-target="settings:updates"]')
    page.mouse.move(0, 0)
    bad += themes_contrast(game, "Updates, computer")
    shot(page, shots, "software-updates-pc")
    page.set_viewport_size({"width": 390, "height": 800})
    game = at("file-types-and-default-apps", "phone", 1)
    assert testing.fits(game.frame), "wider than a phone"
    shot(page, shots, "software-small")
    page.set_viewport_size({"width": 1100, "height": 900})
    assert not bad, "hard to read: %s" % ", ".join(bad)


def choosing_apps(page, server_for, shots):
    """Choosing apps, done right in English and French: 100%. Installing the wrong one of two ends the task and says
    why, the ad shows as one, and the store stands out in both themes."""
    play_through(page, server_for, "choosing-apps", "phone", "File types and default apps")
    play_through(page, server_for, "choosing-apps", "phone", None, lang="fr")
    game = open_lesson(page, server_for, "choosing-apps")
    kolibri_play.do_task(game)
    page.mouse.move(0, 0)
    bad = themes_contrast(game, "Two notes apps")
    shot(page, shots, "choosing-results")
    assert game.js("document.querySelector('#phone [data-target=\"store-app:supernotes\"] .egd-ad') !== null"), "the ad says so"
    game.click("#learn-next")
    game.tap("app:store")
    game.tap("store-app:supernotes")
    bad += themes_contrast(game, "Super Notes Free")
    shot(page, shots, "choosing-page")
    game.tap("store-install")
    assert game.wait_for("document.getElementById('try-why').textContent !== ''", 5) and "ads" in game.text("#try-why"), game.text("#try-why")
    assert not bad, "hard to read: %s" % ", ".join(bad)


def everyday_lessons(page, server_for, lessons):
    """The everyday apps' lessons, done right on a phone and a computer, in English and French, score 100%."""
    names = {"calculator": "Calendar, clock, and weather", "calendar-clock-and-weather": "Maps and directions",
             "maps-and-directions": "Translation", "translation": "Office basics"}
    for lesson in lessons:
        for kind in ("phone", "desktop"):
            play_through(page, server_for, lesson, kind, names[lesson], pages=5)
            play_through(page, server_for, lesson, kind, None, lang="fr", pages=5)


def everyday_by_hand(page, server_for, shots):
    """Calculator, Calendar, Clock, Weather, Faya Maps, and Faya Translate, by hand: how they work, what they refuse, and the
    mistakes the lessons watch for; everything stands out in both themes, and fits the screen."""
    state, bad = "emberGame.device().state()", []

    for kind, box in (("phone", "#phone "), ("desktop", "#pc ")):
        def at(lesson, n, lang="en"):
            game = open_lesson(page, server_for, lesson, lang=lang)
            if game.js("emberGame.kind()") != kind:
                game.click("#use-" + kind)
            for _ in range(n - 1):
                game.click("#learn-next")
            page.mouse.move(0, 0)
            page.wait_for_timeout(200)
            return game

        def loc(target):
            return game.frame.locator(box + '[data-target="%s"]' % target).first

        def press(*targets):
            for target in targets:
                loc(target).click()
                page.wait_for_timeout(60)

        def look(name):
            bad.extend(themes_contrast(game, name + ", " + kind))
            over = game.js("(() => { var b = document.querySelector('%s.egd-ev'); return b.scrollWidth - b.clientWidth; })()" % box)
            assert over <= 1, "%s is wider than the %s" % (name, kind)
            shot(page, shots, name.lower().replace(" ", "-") + "-" + kind)

        def why():
            return game.text("#try-why")

        def app(name):
            return state + (".appState" if kind == "phone" else ".apps." + name)

        # Calculator: sums with the keyboard, a % after - on both kinds, squares, dividing by 0, and French decimals.
        calc = app("calculator")
        game = at("calculator", 1)

        def sums(keys):
            press("calc:C", *["calc:" + k for k in keys])
            return game.js(calc + ".shown")
        look("Calculator")
        loc("calc:C").focus()
        page.keyboard.type("12.5*4")
        page.keyboard.press("Enter")
        assert game.js(calc + ".value") == 50, "the keyboard works, and Enter is ="
        assert sums("2+3*4=") == "20" and sums("250-20%=") == "200" and sums("5-8=") == "\u22123"
        assert sums("6/0=") == "Error"
        assert sums("7=+1=") == "8", "it carries on with the answer"
        press("calc-mode:scientific")
        look("Scientific calculator")
        assert sums("2+3*4=") == "14" and sums("(2+3)*4=") == "20" and sums("250-20%=") == "200" and sums("3s+r1=") == "10"
        assert sums("2*=") == "Error"
        game = at("calculator", 2, lang="fr")
        assert sums("7/2=") == "3,5"
        game = at("calculator", 2)
        sums("80*15%=")
        game.click("#try-next")
        sums("250-20=")
        assert "20%" in why(), why()

        # Calendar: nothing without a title and a time, other ways to write a time, every week, deleting, and sharing too much.
        cal = app("calendar")
        game = at("calendar-clock-and-weather", 2)
        look("Calendar")
        press("day:15", "cal-new")
        look("New event")
        press("cal-save")
        assert "title" in game.text(box + ".egd-made-error")
        loc("cal-title").fill("Test")
        loc("cal-time").fill("25:00")
        press("cal-save")
        assert "time" in game.text(box + ".egd-made-error")
        loc("cal-time").fill("7h05")
        press("cal-repeat:weekly", "cal-save", "day:29")
        assert "07:05" in game.text(box + ".egd-ev-list"), "two weeks later, it's there again"
        press("day:28")
        assert game.js("!document.querySelector('%s.egd-ev-list')" % box), "but not the day before"
        press("day:22", "cal-event:new-1", "cal-delete", "day:15")
        assert game.js(cal + ".events.length") == 2
        game = at("calendar-clock-and-weather", 3)
        press("cal-share", "cal-who:Ama", "cal-can:edit", "cal-share-ok")
        assert "change or delete" in why(), why()
        look("Shared calendar")

        # Clock: wrong days, an alarm off and on, and a timer that pauses.
        clock = app("clock")
        game = at("calendar-clock-and-weather", 4)
        press("alarm-on:wake")
        assert game.js(clock + ".alarms[0].on")
        press("alarm-new")
        look("New alarm")
        loc("alarm-time").fill("5:30")
        press("alarm-day:0", "alarm-save")
        assert "days" in why(), why()
        look("Alarms")
        press("clock-tab:timer", "timer-start")
        assert "minutes" in game.text(box + ".egd-made-error")
        loc("timer-minutes").fill("3")
        press("timer-start", "timer-pause")
        look("Timer")
        left = game.js(clock + ".timer.left")
        page.wait_for_timeout(1200)
        assert left > 170 and game.js(clock + ".timer.left") == left, "a paused timer waits"

        # Weather: letting it have the location is explained, and a town it doesn't know.
        game = at("calendar-clock-and-weather", 5)
        look("Weather asks")
        press("weather-allow")
        assert "knows where you are" in why(), why()
        look("Weather")
        press("weather-change")
        loc("weather-town").fill("Nowhere")
        press("weather-find")
        assert "No town" in game.text(box + ".egd-ev")

        # Maps: the wrong clinic, the two ways there, a map that isn't saved, and sharing for too long.
        maps = app("maps")
        game = at("maps-and-directions", 1)
        look("Map")
        loc("maps-text").fill("CLINIC")
        press("maps-find")
        look("Map search")
        press("maps-result:clinic-2")
        assert "42 km" in why(), why()
        game = at("maps-and-directions", 2)
        press("maps-route")
        look("Directions")
        walk = game.text(box + ".egd-map-sum")
        assert "footpath" in game.text(box + ".egd-map-steps")
        press("maps-mode:drive")
        drive = game.text(box + ".egd-map-sum")
        assert walk != drive and "footpath" not in game.text(box + ".egd-map-steps"), (walk, drive)
        game = at("maps-and-directions", 4)
        press("maps-new", "maps-add")
        assert "name" in game.text(box + ".egd-made-error")
        press("maps-kind:shop")
        loc("maps-name").fill("Kola Farm School")
        press("maps-add")
        assert "School" in why(), why()
        game = at("maps-and-directions", 5)
        press("maps-share", "maps-share-ok")
        assert "Choose" in game.text(box + ".egd-made-error")
        press("maps-who:Ama", "maps-time:always", "maps-share-ok")
        assert "short time" in why(), why()
        look("Sharing where you are")

        # Translate: the wrong number, a sentence it doesn't know, and no internet.
        tr = app("translate")
        game = at("translation", 2)
        look("Translate")
        loc("tr-text").fill("Good morning")
        press("tr-go")
        assert "pretend" in game.text(box + ".egd-made-error")
        loc("tr-text").fill("where is the bus station")
        press("tr-go")
        assert game.js(tr + ".out").startswith("O\u00f9 est"), "capitals and the question mark don't matter"
        look("Translated")
        press("tr-swap")
        assert game.js(tr + ".from") == "fr" and game.js(tr + ".text").startswith("O\u00f9"), "swapping takes the translation along"
        press("tr-from", "tr-from:en")
        assert game.js(tr + ".to") == "fr", "choosing the other one's language swaps them"
        press("translate-tab:speak")
        look("Translate by speaking")
        game = at("translation", 3)
        look("Translate a sign")
        game = at("translation", 4)
        press("translate-tab:langs")
        look("Languages")
    assert not bad, "hard to read: %s" % ", ".join(bad)


def check_menu(page, shots):
    """The website's menu: a card for each group of lessons."""
    import functools
    import http.server
    import subprocess
    import tempfile
    import threading
    site = tempfile.mkdtemp()
    subprocess.run(["edugame", "pages", ROOT, "-o", site], check=True, stdout=subprocess.DEVNULL)

    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *args):
            pass
    handler = functools.partial(Quiet, directory=site)
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        page.goto("http://127.0.0.1:%d/en/" % server.server_port)
        page.wait_for_selector(".eg-menu-card h2")
        cards = page.eval_on_selector_all(".eg-menu-card h2", "hs => hs.map(h => h.textContent)")
        assert cards[:7] == ["Phones", "Computers", "Internet", "Safety and security", "Hardware", "Software", "Office programs"], cards
        lessons = page.eval_on_selector_all(".eg-menu-card", "cs => cs.map(c => c.textContent)")
        for name in ("Choosing a used phone or computer", "Looking after devices"):
            assert name in lessons[cards.index("Hardware")], name
        for name in ("Kinds of phones", "Touch screens", "Home screen and buttons", "Typing on a phone", "Phone settings",
                     "Files on a phone", "Storage and SD cards", "Installing apps", "Sharing apps", "Calls and messages", "Chat apps",
                     "Short codes", "Useful codes", "Phone shortcuts", "Fixing problems on a phone"):
            assert name in lessons[0], lessons[0]
        for name in ("Kinds of computers", "Mouse and touchpad", "Desktop and windows", "Computer settings", "Files on a computer",
                     "Drives and file paths", "The keyboard", "Installing programs", "Shared computers", "Printing and PDFs",
                     "Phone and computer together", "Keyboard shortcuts", "More with windows", "Fixing problems on a computer"):
            assert name in lessons[1], lessons[1]
        for name in ("Using a browser", "Networks", "Data: sizes and speeds", "Searching"):
            assert name in lessons[2], lessons[2]
        for name in ("Setting up a computer", "Phone chargers, cables, and slots", "Power and plugs", "Inside a computer"):
            assert name in lessons[cards.index("Hardware")], name
        for name in ("What software is", "Open source software", "Choosing apps", "File types and default apps", "Updates",
                     "How software works", "Everyday apps", "Calculator", "Calendar, clock, and weather", "Maps and directions", "Translation"):
            assert name in lessons[cards.index("Software")], name
        for name in ("Office basics", "Writing a document", "Formatting text", "Checking a document", "Spreadsheet basics", "Formulas",
                     "Sorting and formatting a table", "Making slides", "Designing slides", "Giving a presentation"):
            assert name in lessons[6], lessons[6]
        if shots:
            page.screenshot(path=os.path.join(shots, "menu.png"), full_page=True)
    finally:
        server.shutdown()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--screenshots", help="a folder for screenshots")
    parser.add_argument("--only", help="run only these parts, by name, separated by commas (for working on it)")
    args = parser.parse_args()
    if args.screenshots:
        os.makedirs(args.screenshots, exist_ok=True)
    servers = {}

    def server_for(package):
        if package not in servers:
            servers[package] = testing.serve(ROOT, package=package)
        return servers[package][1]

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            context = browser.new_context(viewport={"width": 1100, "height": 900})
            errors = testing.watch(context)
            page = context.new_page()
            shots = args.screenshots
            # (name, about how many seconds it takes, the check). game.yml's browser-jobs runs the test in several jobs
            # at once: testing.part gives this job's share (EDUGAME_PART, like "2/4"), the jobs about the same length.
            # Most of these times are guesses from how long each check is: each run prints the real ones.
            parts = [
                ("languages", 5, lambda: check_languages(page, server_for, shots)),
                ("themes", 10, lambda: check_themes(page, server_for, shots)),
                ("learn-and-try", 14, lambda: learn_and_try(page, server_for, shots)),
                ("gestures", 11, lambda: gestures(page, server_for, shots)),
                ("show-me", 7, lambda: show_me(page, server_for, shots)),
                ("scam", 17, lambda: scam_lesson(page, server_for, shots)),
                ("wrong", 6, lambda: check_wrong(page, server_for)),
                ("french", 5, lambda: check_french(page, server_for, shots)),
                ("phone-size", 7, lambda: check_phone_size(page, server_for, shots)),
                ("computer", 12, lambda: computer_lesson(page, server_for, shots)),
                ("files", 5, lambda: files_lesson(page, server_for, shots)),
                ("files-by-hand", 22, lambda: files_by_hand(page, server_for, shots)),
                ("computer-themes", 13, lambda: computer_themes(page, server_for, shots)),
                ("computer-touch", 11, lambda: computer_touch(browser, server_for, shots)),
                ("kinds", 15, lambda: kinds_lessons(page, server_for, shots)),
                ("storage", 42, lambda: storage_lessons(page, server_for, shots)),
                ("resize", 10, lambda: window_resize(page, server_for, shots)),
                ("networks", 26, lambda: network_lessons(page, server_for, shots)),
                ("hardware", 30, lambda: hardware_lessons(page, server_for, shots)),
                ("care", 26, lambda: care_lessons(page, server_for, shots)),
                ("browser", 22, lambda: browser_lesson(page, server_for, shots)),
                ("browser-pages", 11, lambda: browser_pages(page, server_for, shots)),
                ("typing", 26, lambda: typing_lesson(page, server_for, shots)),
                ("settings", 21, lambda: settings_lessons(page, server_for, shots)),
                ("computers", 5, lambda: computers_lessons(page, server_for, shots)),
                ("computer-keyboard", 44, lambda: computer_keyboard(page, server_for, shots)),
                ("computer-extras", 30, lambda: computer_extras(page, server_for, shots)),
                ("search", 15, lambda: search_lesson(page, server_for, shots)),
                ("calls", 42, lambda: calls_lessons(page, server_for, shots)),
                ("apps", 50, lambda: apps_lessons(page, server_for, shots)),
                ("chat", 23, lambda: chat_lesson(page, server_for, shots)),
                ("phone-review", 29, lambda: phone_review_lessons(page, server_for, shots)),
                ("office", 31, lambda: office_lessons(page, server_for, shots)),
                ("office-basics", 30, lambda: office_basics(page, server_for, shots)),
                ("sheets", 32, lambda: sheets_lessons(page, server_for, shots)),
                ("slides", 36, lambda: slides_lessons(page, server_for, shots)),
                ("software", 48, lambda: software_lessons(page, server_for, shots)),
                ("choosing-apps", 20, lambda: choosing_apps(page, server_for, shots)),
                ("accounts", 75, lambda: accounts_lessons(page, server_for, shots, ("accounts-and-signing-in", "password-managers", "online-forms", "account-theft"))),
                ("email", 60, lambda: accounts_lessons(page, server_for, shots, ("downloading-files", "two-step-verification", "email"))),
                ("social", 80, lambda: accounts_lessons(page, server_for, shots, ("social-media", "using-others-work", "ai-chatbots"))),
                ("shopping", 70, lambda: accounts_lessons(page, server_for, shots, ("shopping-online", "the-cloud-and-backups", "video-calls"))),
                ("social-by-hand", 60, lambda: social_library_and_ai(page, server_for, shots)),
                ("shopping-by-hand", 60, lambda: shop_cloud_and_calls(page, server_for, shots)),
                ("email-by-hand", 60, lambda: mail_and_proofs(page, server_for, shots)),
                ("tricks", 70, lambda: tricks_lessons(page, server_for, shots)),
                ("tricks-by-hand", 30, lambda: tricks_by_hand(page, server_for, shots)),
                ("judgement", 70, lambda: judgement_lessons(page, server_for, shots)),
                ("judgement-by-hand", 35, lambda: judgement_by_hand(page, server_for, shots)),
                ("made-websites", 40, lambda: made_websites(page, server_for, shots)),
                ("practice", 10, lambda: practice_levels(page, server_for, shots)),
                ("practice-mistakes", 13, lambda: practice_mistakes(page, server_for, shots)),
                ("practice-touch", 12, lambda: practice_touch(browser, server_for, shots)),
                ("practice-themes", 7, lambda: practice_themes(page, server_for, shots)),
                ("touch-practice", 16, lambda: touch_practice(page, server_for, shots)),
                ("everyday-1", 65, lambda: everyday_lessons(page, server_for, ("calculator", "calendar-clock-and-weather"))),
                ("everyday-2", 45, lambda: everyday_lessons(page, server_for, ("maps-and-directions", "translation"))),
                ("everyday-by-hand", 75, lambda: everyday_by_hand(page, server_for, shots)),
                ("menu", 19, lambda: check_menu(page, shots)),
                ("play-steps", 3, lambda: testing.play_steps(page, server_for("scam-or-not"), ROOT, shots=shots)),
                ("play-steps-practice", 5, lambda: testing.play_steps(page, server_for("mouse-and-touchpad"), ROOT, shots=shots)),
                ("play-steps-touch", 5, lambda: testing.play_steps(page, server_for("touch-screens"), ROOT, shots=shots)),
                ("play-steps-browser", 3, lambda: testing.play_steps(page, server_for("using-a-browser"), ROOT, shots=shots)),
                ("play-steps-typing", 8, lambda: testing.play_steps(page, server_for("typing-on-a-phone"), ROOT, shots=shots)),
                ("play-steps-search", 3, lambda: testing.play_steps(page, server_for("searching"), ROOT, shots=shots)),
                ("play-steps-codes", 9, lambda: testing.play_steps(page, server_for("short-codes"), ROOT, shots=shots)),
                ("play-steps-apps", 5, lambda: testing.play_steps(page, server_for("installing-apps"), ROOT, shots=shots)),
                ("play-steps-fixing", 5, lambda: testing.play_steps(page, server_for("fixing-problems-on-a-phone"), ROOT, shots=shots)),
                ("play-steps-office", 3, lambda: testing.play_steps(page, server_for("formatting-text"), ROOT, shots=shots)),
                ("play-steps-sheets", 16, lambda: testing.play_steps(page, server_for("formulas"), ROOT, shots=shots)),
                ("play-steps-slides", 4, lambda: testing.play_steps(page, server_for("designing-slides"), ROOT, shots=shots)),
            ]
            mine = testing.part([(name, seconds) for name, seconds, _ in parts])
            for name, _, run in parts:
                if name in mine and (not args.only or name in args.only.split(",")):
                    began = time.time()
                    run()
                    print("ok   %s (%d s)" % (name, time.time() - began), flush=True)
            browser.close()
    finally:
        for server, _ in servers.values():
            server.shutdown()
    if errors:
        sys.exit("Problems in the browser:\n  " + "\n  ".join(errors))
    print("%s: the browser test passed." % GAME.title)


if __name__ == "__main__":
    main()
