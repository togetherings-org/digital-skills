"""Faya Search's index: web/<language>/_search.json, made from the pages in web/<language>/.

For each page: its address (its canonical link), title, description, and the start of its text (for snippets and
phrases). The pretend browsers' search engine (devices/search.js) reads it. make.py runs this after making the
pages; run it by hand after changing a page written by hand:

    python tools/web-pages/search_index.py            # every language
    python tools/web-pages/search_index.py en
"""
import html.parser
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
WEB = os.path.join(HERE, "..", "..", "web")
TEXT = 2500                     # characters of each page's text kept
SKIP = {"table", "script", "style", "footer", "nav", "figure", "figcaption", "sup", "head", "title"}


class Page(html.parser.HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.title, self.description, self.url, self.text = "", "", "", []
        self.skip, self.in_title = 0, False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "title":
            self.in_title = True
        if tag == "meta" and a.get("name") == "description":
            self.description = a.get("content", "")
        if tag == "link" and a.get("rel") == "canonical":
            self.url = a.get("href", "")
        if tag in SKIP:
            self.skip += 1
        if tag in ("p", "li", "h2", "h3", "br", "div"):
            self.text.append(" ")

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False
        if tag in SKIP and self.skip:
            self.skip -= 1

    def handle_data(self, data):
        if self.in_title:
            self.title += data
        elif not self.skip:
            self.text.append(data)


def index(lang):
    folder = os.path.join(WEB, lang)
    out = []
    for root, dirs, files in os.walk(folder):
        dirs.sort()
        for name in sorted(files):
            if not name.endswith(".html"):
                continue
            path = os.path.join(root, name)
            p = Page()
            with open(path, encoding="utf-8") as f:
                p.feed(f.read())
            if not p.url:
                continue
            text = re.sub(r"\s+", " ", "".join(p.text)).strip()
            text = re.sub(r"\[\d+\]", "", text)
            out.append({"url": p.url, "title": p.title.strip(), "description": p.description.strip(), "text": text[:TEXT]})
    out.sort(key=lambda x: x["url"])
    with open(os.path.join(folder, "_search.json"), "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=0)
        f.write("\n")
    return len(out)


if __name__ == "__main__":
    langs = sys.argv[1:] or sorted(n for n in os.listdir(WEB) if os.path.isdir(os.path.join(WEB, n)))
    for lang in langs:
        print("%s: %d pages in Faya Search" % (lang, index(lang)))
