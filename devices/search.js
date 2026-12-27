/*
  Edugame Devices: Faya Search, a made-up search engine for the pretend browsers. Words typed in the address bar
  (anything that isn't an address) search with it, at https://search.faya/search?q=words. Its pages are made here,
  as plain HTML that the browsers show like any other page.

    EdugameDevices.search.isQuery(text)  true for words to search, false for an address ("box.lan/home", "a.org")
    EdugameDevices.search.url(words)     the results page's address
    EdugameDevices.search.handles(url)   true for Faya Search's own pages
    EdugameDevices.search.page(url, { index, extra, t })   Promise of the page's HTML

  index is Promise of [{ url, title, description, text }] (a game makes it: Ember Digital Skills' tools/web-pages/
  search_index.py). extra is the scenario's: { ads: [{ title, url, description, words: [...] }], also: [the same,
  as ordinary results, for look-alike sites] }: they show when a word of theirs is searched for.

  It searches like real search engines, simply: every word (accents and capitals don't matter; a word's plural
  finds it too), "words in quotes" together, -word to leave a word out, and site:host for one site. Titles count
  most, then descriptions, then the text. When a word isn't found anywhere, it offers the nearest one ("Did you
  mean"). Results show the title (a link), the address, and a few words around what you searched for; ads come first,
  marked Ad.
*/
(function () {
  "use strict";
  var D = window.EdugameDevices = window.EdugameDevices || {};
  var HOST = "search.faya";

  function plain(s) {
    s = String(s || "").toLowerCase();
    return s.normalize ? s.normalize("NFD").replace(/[̀-ͯ]/g, "") : s;
  }
  function words(s) { return plain(s).split(/[^a-z0-9']+/).filter(Boolean); }
  function stem(w) { return w.length > 3 ? w.replace(/(ies)$/, "y").replace(/(es|s)$/, "") : w; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function isQuery(text) {
    text = String(text || "").trim();
    if (!text) return false;
    if (/^[a-z]+:\/\//i.test(text)) return false;
    if (/\s/.test(text)) return true;
    return !/^[^\s\/]+\.[a-z]{2,}([\/?#:].*)?$/i.test(text) && !/^(localhost|\d+\.\d+\.\d+\.\d+)/i.test(text);
  }
  function url(q) { return "https://" + HOST + "/search?q=" + encodeURIComponent(String(q).trim()).replace(/%20/g, "+"); }
  function handles(u) { return String(u || "").replace(/^https?:\/\//, "").split(/[\/?#]/)[0].toLowerCase() === HOST; }
  function queryOf(u) {
    var m = String(u).match(/[?&]q=([^&#]*)/);
    if (!m) return "";
    try { return decodeURIComponent(m[1].replace(/\+/g, " ")); } catch (e) { return m[1]; }
  }

  // The query: words, "phrases", -left out, site:host.
  function parse(q) {
    var out = { words: [], phrases: [], not: [], site: null };
    String(q).replace(/"([^"]*)"/g, function (m, p) { if (p.trim()) out.phrases.push(plain(p.trim())); return " "; })
      .split(/\s+/).forEach(function (w) {
        if (!w) return;
        if (/^site:/i.test(w)) { out.site = w.slice(5).toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, ""); return; }
        if (w.charAt(0) === "-" && w.length > 1) { out.not = out.not.concat(words(w.slice(1))); return; }
        out.words = out.words.concat(words(w));
      });
    out.phrases.forEach(function (p) { out.words = out.words.concat(words(p)); });
    return out;
  }
  function hostOf(u) { return String(u).replace(/^https?:\/\//, "").split(/[\/?#]/)[0].toLowerCase(); }

  function score(doc, q) {
    var title = " " + words(doc.title).map(stem).join(" ") + " ", desc = " " + words(doc.description).map(stem).join(" ") + " ";
    var text = " " + words(doc.text).map(stem).join(" ") + " ";
    var all = plain(doc.title + " " + doc.description + " " + doc.text);
    if (q.site && hostOf(doc.url) !== q.site && hostOf(doc.url).slice(-q.site.length - 1) !== "." + q.site) return 0;
    for (var i = 0; i < q.not.length; i++) if ((title + desc + text).indexOf(" " + stem(q.not[i]) + " ") >= 0) return 0;
    for (var j = 0; j < q.phrases.length; j++) if (all.indexOf(q.phrases[j]) < 0) return 0;
    var total = 0, found = 0;
    q.words.forEach(function (w) {
      var s = " " + stem(w) + " ", n = 0;
      if (title.indexOf(s) >= 0) n += 8;
      if (desc.indexOf(s) >= 0) n += 3;
      var at = 0, c = 0;
      while ((at = text.indexOf(s, at)) >= 0 && c < 5) { c++; at++; }
      n += c;
      if (n) found++;
      total += n;
    });
    if (!q.words.length) return q.site || q.phrases.length ? 1 : 0;
    if (found < q.words.length) return found ? total / 10 : 0;      // pages with all the words come first
    return total + 100;
  }

  // A few words of the text around the first word searched for, with the words in bold.
  function snippet(doc, q) {
    var text = doc.description || doc.text, low = plain(text);
    var first = q.phrases[0] || q.words[0];
    var at = first ? low.indexOf(first) : -1;
    if (at < 0 && first) { at = plain(doc.text).indexOf(first); if (at >= 0) { text = doc.text; low = plain(text); } }
    var start = Math.max(0, at - 60), part = text.slice(start, start + 170);
    if (start > 0) part = "… " + part.replace(/^\S*\s/, "");
    if (start + 170 < text.length) part = part.replace(/\s\S*$/, "") + " …";
    var out = esc(part);
    q.words.forEach(function (w) {
      if (w.length < 3) return;
      out = out.replace(new RegExp("(^|[^\\w])(" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\w*)", "gi"), "$1<b>$2</b>");
    });
    return out;
  }

  function distance(a, b) {
    var d = [];
    for (var i = 0; i <= a.length; i++) { d[i] = [i]; }
    for (var j = 1; j <= b.length; j++) d[0][j] = j;
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1));
    return d[a.length][b.length];
  }
  // "Did you mean": each word that's nowhere in the index, swapped for the nearest one that is.
  function suggest(q, docs) {
    var vocab = {};
    docs.forEach(function (d) { words(d.title + " " + d.description + " " + d.text).forEach(function (w) { if (w.length > 2) vocab[w] = (vocab[w] || 0) + 1; }); });
    var changed = false;
    var fixed = q.split(/\s+/).map(function (w) {
      var p = plain(w);
      if (!p || vocab[p] || vocab[stem(p)] || /^(site:|-|")/.test(w) || p.length < 4) return w;
      var best = null, bd = 3;
      Object.keys(vocab).forEach(function (v) {
        if (Math.abs(v.length - p.length) > 2) return;
        var dd = distance(p, v);
        if (dd < bd || dd === bd && best && vocab[v] > vocab[best]) { bd = dd; best = v; }
      });
      if (best && bd <= 2) { changed = true; return best; }
      return w;
    });
    return changed ? fixed.join(" ") : null;
  }

  function header(t, q) {
    return '<header><p><b>Faya Search</b></p><form><input name="q" type="search" data-id="search-box" value="' + esc(q || "") +
      '" placeholder="' + esc(t("devices.search.placeholder")) + '"><button data-id="search-go">' + esc(t("devices.search.button")) + "</button></form></header>";
  }
  function result(r, q, ad, t) {
    var shown = r.url.replace(/^https?:\/\//, "").replace(/\/$/, "");
    try { shown = decodeURI(shown); } catch (e) { /* keep */ }
    return '<div class="search-result' + (ad ? " search-ad" : "") + '">' + (ad ? '<p><b class="search-ad-mark">' + esc(t("devices.search.ad")) + "</b> " : "<p>") +
      '<cite class="search-cite">' + esc(shown) + "</cite></p>" +
      '<h3><a href="' + esc(r.url) + '" data-id="result">' + esc(r.title) + "</a></h3><p>" + (r.snippet || esc(r.description || "")) + "</p></div>";
  }
  function matches(e, q) {
    var ws = (e.words || []).map(plain);
    return q.words.some(function (w) { return ws.indexOf(w) >= 0 || ws.indexOf(stem(w)) >= 0; });
  }

  function page(u, o) {
    var t = o.t, q = queryOf(u), extra = o.extra || {};
    var path = String(u).replace(/^https?:\/\/[^\/]+/, "").split(/[?#]/)[0];
    var html = '<!doctype html><html><head><title>' + esc(q ? t("devices.search.title_q", { q: q }) : "Faya Search") + "</title></head><body>";
    if (path !== "/search" || !q.trim()) {
      return Promise.resolve(html + header(t, "") + "<p>" + esc(t("devices.search.home")) + "</p></body></html>");
    }
    return Promise.resolve(o.index).then(function (docs) {
      docs = docs || [];
      var pq = parse(q);
      var ads = (extra.ads || []).filter(function (a) { return matches(a, pq); });
      var also = (extra.also || []).filter(function (a) { return matches(a, pq); }).map(function (a) { return { doc: a, s: 150 }; });
      var found = docs.map(function (d) { return { doc: d, s: score(d, pq) }; }).filter(function (x) { return x.s > 0; });
      found = found.concat(also).sort(function (a, b) { return b.s - a.s; }).slice(0, 10);
      var out = html + header(t, q);
      var better = suggest(q, docs.concat((extra.ads || []).concat(extra.also || []).map(function (a) {
        return { title: a.title, description: a.description || "", text: (a.words || []).join(" ") }; })));
      if (better) out += '<p class="search-did-you-mean">' + esc(t("devices.search.did_you_mean")) + ' <a href="' + esc(url(better)) + '" data-id="did-you-mean"><b>' + esc(better) + "</b></a></p>";
      out += '<p class="search-count">' + esc(t("devices.search.count", { n: found.length })) + "</p>";
      ads.forEach(function (a) { out += result(a, pq, true, t); });
      found.forEach(function (x) { x.doc.snippet = x.doc.text ? snippet(x.doc, pq) : null; out += result(x.doc, pq, false, t); });
      if (!found.length) out += "<p>" + esc(t("devices.search.none", { q: q })) + "</p>";
      return out + "</body></html>";
    });
  }

  // A browser's pages with Faya Search's own added: web.searchIndex() (Promise of the index) comes from the game.
  function wrap(web, ctx) {
    var index = null;
    function getIndex() { if (!index) index = Promise.resolve(web.searchIndex ? web.searchIndex() : []).catch(function () { return []; }); return index; }
    var w = {};
    Object.keys(web).forEach(function (k) { w[k] = web[k]; });
    w.has = function (u) { return handles(u) || !!(web.has && web.has(u)); };
    w.load = function (u) { return handles(u) ? page(u, { index: getIndex(), extra: ctx.scenario && ctx.scenario.search, t: ctx.t }) : web.load(u); };
    return w;
  }
  // On a search page: the button, or Enter in the box, searches for what's in the box.
  function bind(body, go) {
    var box = body.querySelector('[data-id="search-box"]'), button = body.querySelector('[data-id="search-go"]');
    if (!box) return;
    function search() { if (box.value.trim()) go(url(box.value)); }
    box.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); search(); } });
    if (button) button.addEventListener("click", search);
  }

  D.search = { HOST: HOST, isQuery: isQuery, url: url, handles: handles, query: queryOf, page: page, parse: parse, wrap: wrap, bind: bind };
})();
