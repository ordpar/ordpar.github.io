(function (global) {
  'use strict';

  var PAIR = 'bm-en';
  var TR = PAIR.split('-')[1];
  var EQUIV_SEARCH = true;

  var SPECIAL = { 'æ': 'ae', 'ø': 'oe', 'å': 'aa' };
  var KEEP = { 'æ': 1, 'ø': 1, 'å': 1 };
  var PLAIN = /[^\x00-\x7fæøå]/;
  var MARKS = /^[\u0300-\u036f]+$/;
  var MISC = 'misc';
  var SPLIT = { b: 1, f: 1, k: 1, s: 1, t: 1 };
  var MAX_QUERY = 200;
  var MAX_WORDS = 20;
  var MAX_WORD_LEN = 40;

  var config = {
    base: (global.ORDPAR_BASE || '/'),
    maxSuggestions: 20,
    similarCount: 5,
    similarPer: 3
  };

  var shards = {};
  var pending = {};
  var headwords = {};
  var headwordsPending = {};
  var tails = {};
  var tailsPending = {};
  var translated = null;
  var translatedList = null;
  var translatedPending = null;
  var randomList = null;
  var randomPending = null;


  function defaultLoader(name) {
    return fetch(config.base + 'index/' + name, { credentials: 'omit' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }
  var loader = defaultLoader;

  function setLoader(fn) { loader = fn || defaultLoader; }

  function configure(opts) {
    for (var k in (opts || {})) { config[k] = opts[k]; }
    return config;
  }


  function fold(s) {
    return (s == null ? '' : String(s)).normalize('NFC').toLowerCase();
  }

  function bareChar(c) {
    if (c < '\x80' || KEEP[c]) { return c; }
    var d = c.normalize('NFD');
    if (d.length > 1 && d.charAt(0) >= 'a' && d.charAt(0) <= 'z' && MARKS.test(d.slice(1))) {
      return d.charAt(0);
    }
    return c;
  }

  function bare(s) {
    var f = fold(s);
    if (!PLAIN.test(f)) { return f; }
    var out = '';
    for (var i = 0; i < f.length; i++) { out += bareChar(f.charAt(i)); }
    return out;
  }

  function accentMatch(q, w) {
    if (w.length < q.length) { return false; }
    for (var i = 0; i < q.length; i++) {
      var a = q.charAt(i), b = w.charAt(i);
      if (a !== b && a !== bareChar(b)) { return false; }
    }
    return true;
  }

  function charKey(c) {
    if (!c) { return MISC; }
    if (c >= 'a' && c <= 'z') { return c; }
    if (SPECIAL[c]) { return SPECIAL[c]; }
    return MISC;
  }

  function letterKey(s) { return charKey(bare(s).charAt(0)); }

  function shardKey(s) {
    var f = bare(s), key = charKey(f.charAt(0));
    if (!SPLIT[key]) { return key; }
    return key + '-' + charKey(f.charAt(1));
  }

  function suggestKey(s) {
    var f = fold(s);
    if (f.length === 1 && SPLIT[letterKey(f)]) { return letterKey(f) + '-top'; }
    return shardKey(f);
  }

  function tailKey(s) { var b = bare(s); return charKey(b.charAt(1)) + '-' + charKey(b.charAt(2)); }
  function remainderKey(s) { return charKey(s.charAt(0)) + '-' + charKey(s.charAt(1)); }
  function snipKey(s) {
    var b = bare(s);
    return charKey(b.charAt(0)) + '-' + charKey(b.charAt(1)) + '-' + charKey(b.charAt(2));
  }

  var RULES = [
    ['hv', 'k', 'start', ''], ['hv', 'v', 'start', ''], ['k', 'hv', 'start', ''], ['v', 'hv', 'start', ''],
    ['kv', 'hv', 'start', ''], ['hv', 'kv', 'start', ''],
    ['kj', 'sj', 'any', 's'], ['kj', 'skj', 'any', 's'], ['sj', 'kj', 'any', ''],
    ['sj', 'skj', 'any', ''], ['skj', 'kj', 'any', ''], ['skj', 'sj', 'any', ''],
    ['tj', 'kj', 'start', ''], ['kj', 'tj', 'start', ''],
    ['gj', 'hj', 'start', ''], ['gj', 'j', 'start', ''], ['hj', 'gj', 'start', ''],
    ['hj', 'j', 'start', ''], ['j', 'gj', 'start', ''], ['j', 'hj', 'start', ''],
    ['aa', 'å', 'all', ''], ['å', 'aa', 'all', ''], ['ae', 'æ', 'all', ''],
    ['æ', 'ae', 'all', ''], ['oe', 'ø', 'all', ''], ['ø', 'oe', 'all', ''],
    ['æ', 'eg', 'end', ''], ['eg', 'æ', 'end', ''],
    ['æ', 'e', 'inner', ''], ['e', 'æ', 'inner', ''],
    ['c', 'k', 'any', ''], ['c', 's', 'any', ''], ['ph', 'f', 'any', ''],
    ['th', 't', 'any', ''], ['x', 'ks', 'any', ''], ['qu', 'kv', 'any', '']
  ];
  var DOUBLING = 'bdfgklmnprstv';
  var MAX_REWRITES = 40;
  var WORD_EDGE = ' -';

  function overlaps(i, j, spans) {
    for (var k = 0; k < spans.length; k++) {
      if (i < spans[k][1] && spans[k][0] < j) { return true; }
    }
    return false;
  }

  function rewriteOnce(q, avoid) {
    var out = [], n = q.length, i, j, p;
    avoid = avoid || [];
    for (var k = 0; k < RULES.length; k++) {
      var frm = RULES[k][0], to = RULES[k][1], where = RULES[k][2], notAfter = RULES[k][3];
      var L = frm.length, T = to.length;
      if (where === 'all') {
        var pos = [];
        i = q.indexOf(frm);
        while (i !== -1) { pos.push(i); i = q.indexOf(frm, i + L); }
        if (!pos.length) { continue; }
        var clash = false;
        for (p = 0; p < pos.length; p++) { if (overlaps(pos[p], pos[p] + L, avoid)) { clash = true; } }
        if (!clash) {
          var spans = [];
          for (p = 0; p < pos.length; p++) { spans.push([pos[p] + p * (T - L), pos[p] + p * (T - L) + T]); }
          out.push([q.split(frm).join(to), spans]);
        }
        continue;
      }
      i = q.indexOf(frm);
      while (i !== -1) {
        var ok = !(notAfter && i > 0 && q.charAt(i - 1) === notAfter);
        if (where === 'start' && i > 0 && WORD_EDGE.indexOf(q.charAt(i - 1)) === -1) { ok = false; }
        if (where === 'end' && i + L < n && WORD_EDGE.indexOf(q.charAt(i + L)) === -1) { ok = false; }
        if (where === 'inner' && (i + L >= n || WORD_EDGE.indexOf(q.charAt(i + L)) !== -1)) { ok = false; }
        if (ok && avoid.length && overlaps(i, i + L, avoid)) { ok = false; }
        if (ok) { out.push([q.slice(0, i) + to + q.slice(i + L), [[i, i + T]]]); }
        i = q.indexOf(frm, i + 1);
      }
    }
    i = 0;
    while (i < n) {
      var c = q.charAt(i);
      j = i;
      while (j < n && q.charAt(j) === c) { j++; }
      if (DOUBLING.indexOf(c) !== -1 && !(avoid.length && overlaps(i, j, avoid))) {
        if (j - i === 1) { out.push([q.slice(0, i) + c + q.slice(i), [[i, i + 2]]]); }
        else if (j - i === 2) { out.push([q.slice(0, i) + q.slice(i + 1), [[i, i + 1]]]); }
      }
      i = j;
    }
    return out;
  }

  function rewrites(q) {
    var seen = Object.create(null), res = [], singles = [], i, k, r;
    seen[q] = 1;
    var once = rewriteOnce(q, null);
    for (i = 0; i < once.length; i++) {
      r = once[i][0];
      if (r && !seen[r]) { seen[r] = 1; res.push(r); singles.push(once[i]); }
    }
    for (i = 0; i < singles.length && res.length < MAX_REWRITES; i++) {
      var two = rewriteOnce(singles[i][0], singles[i][1]);
      for (k = 0; k < two.length; k++) {
        r = two[k][0];
        if (r && !seen[r]) { seen[r] = 1; res.push(r); }
      }
    }
    return res.slice(0, MAX_REWRITES);
  }

  function caseDistance(q, w) {
    q = String(q).normalize('NFC'); w = String(w).normalize('NFC');
    var n = 0, m = Math.min(q.length, w.length);
    for (var i = 0; i < m; i++) {
      var a = q.charAt(i), b = w.charAt(i);
      if (a.toLowerCase() !== a.toUpperCase() && b.toLowerCase() !== b.toUpperCase() &&
          (a !== a.toLowerCase()) !== (b !== b.toLowerCase())) { n++; }
    }
    return n;
  }

  function guard(q) {
    var s = (q == null ? '' : String(q)).trim();
    if (!s) { return { ok: false, reason: 'empty' }; }
    if (s.length > MAX_QUERY) { s = s.slice(0, MAX_QUERY); }
    var words = s.split(/\s+/);
    if (words.length > MAX_WORDS) { return { ok: false, reason: 'tooManyWords' }; }
    for (var i = 0; i < words.length; i++) {
      if (words[i].length > MAX_WORD_LEN) { return { ok: false, reason: 'wordTooLong' }; }
    }
    return { ok: true, query: s };
  }

  function prepare(key, raw) {
    var shard = raw || { k: key, heads: {}, forms: {}, words: {} };
    shard.foldedHeads = foldMap(shard.heads);
    shard.foldedForms = foldMap(shard.forms);
    var hex = shard.n || '', band = Object.create(null);
    Object.keys(shard.heads).sort().forEach(function (w, i) {
      band[w] = i < hex.length ? parseInt(hex.charAt(i), 16) : 0;
    });
    shard.headList = Object.keys(shard.heads).map(function (w) {
      return { w: w, f: fold(w), b: bare(w), n: band[w] };
    }).sort(function (a, b) { return a.f < b.f ? -1 : (a.f > b.f ? 1 : 0); });
    var pflags = shard.p || '';
    shard.pages = Object.create(null);
    if (pflags) {
      Object.keys(shard.heads).sort().forEach(function (w, i) {
        if (pflags.charAt(i) === '1') { shard.pages[fold(w)] = 1; }
      });
    }
    (shard.pf || []).forEach(function (w) { shard.pages[fold(w)] = 1; });
    return shard;
  }

  function foldMap(map) {
    var out = Object.create(null);
    for (var form in map) {
      var f = bare(form);
      (out[f] || (out[f] = [])).push(form);
    }
    return out;
  }

  function loadShard(key) {
    if (shards[key]) { return Promise.resolve(shards[key]); }
    if (pending[key]) { return pending[key]; }
    pending[key] = Promise.resolve(loader(key + '.json')).then(function (raw) {
      shards[key] = prepare(key, raw);
      delete pending[key];
      return shards[key];
    });
    return pending[key];
  }

  var ROW_CODES = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  function similarEntries(data) {
    if (!data) { return []; }
    var list = Array.isArray(data) ? data : (data.w || []);
    var bands = Array.isArray(data) ? '' : (data.f || '');
    var pages = Array.isArray(data) ? '' : (data.p || '');
    var arts = Array.isArray(data) ? '' : (data.a || '');
    var trs = Array.isArray(data) ? '' : (data.x || '');
    var kinds = Array.isArray(data) ? '' : (data.k || '');
    var kc = (!Array.isArray(data) && data.kc) || [];
    var out = new Array(list.length);
    for (var i = 0; i < list.length; i++) {
      var code = ROW_CODES.indexOf(kinds.charAt(i));
      out[i] = { w: list[i], f: fold(list[i]), b: bare(list[i]),
                 n: i < bands.length ? parseInt(bands.charAt(i), 16) : 0,
                 p: pages.charAt(i) === '1',
                 c: i < arts.length ? parseInt(arts.charAt(i), 16) : null,
                 x: trs.charAt(i) === '1',
                 k: code >= 0 && code < kc.length ? kc[code] : '' };
    }
    return out;
  }

  function loadHeadwords(letter) {
    if (headwords[letter]) { return Promise.resolve(headwords[letter]); }
    if (headwordsPending[letter]) { return headwordsPending[letter]; }
    headwordsPending[letter] = Promise.resolve(loader('headwords/' + letter + '.json')).then(function (data) {
      var entries = similarEntries(data);
      var buckets = Object.create(null);
      for (var i = 0; i < entries.length; i++) {
        var c = entries[i].b.charAt(0);
        (buckets[c] || (buckets[c] = [])).push(entries[i]);
      }
      headwords[letter] = { list: entries.map(function (e) { return e.w; }), buckets: buckets,
                            byBare: Object.create(null) };
      delete headwordsPending[letter];
      return headwords[letter];
    });
    return headwordsPending[letter];
  }

  function loadTails(key) {
    if (tails[key]) { return Promise.resolve(tails[key]); }
    if (tailsPending[key]) { return tailsPending[key]; }
    tailsPending[key] = Promise.resolve(loader('tails/' + key + '.json')).then(function (data) {
      tails[key] = similarEntries(data);
      delete tailsPending[key];
      return tails[key];
    });
    return tailsPending[key];
  }

  var snippets = {};
  var snippetsPending = {};
  function loadSnippets(key) {
    if (snippets[key]) { return Promise.resolve(snippets[key]); }
    if (snippetsPending[key]) { return snippetsPending[key]; }
    snippetsPending[key] = Promise.resolve(loader('snip/' + key + '.json')).then(function (data) {
      snippets[key] = data || {};
      delete snippetsPending[key];
      return snippets[key];
    });
    return snippetsPending[key];
  }
  var currentFiles = {};
  function currentSnippets(key) {
    if (currentFiles[key]) { return currentFiles[key]; }
    var name = 'snip/' + key + '.json';
    var got = loader !== defaultLoader ? Promise.resolve(loader(name))
      : fetch(config.base + 'index/' + name, { credentials: 'omit', cache: 'no-cache' })
        .then(function (r) { return r.ok ? r.json() : (r.status === 404 ? {} : null); });
    currentFiles[key] = got.catch(function () { return null; }).then(function (data) {
      if (data) { snippets[key] = data; } else { delete currentFiles[key]; }
      return data || null;
    });
    return currentFiles[key];
  }

  function rowFields(snips, id) {
    id = String(id);
    var has = function (map) { return !!map && Object.prototype.hasOwnProperty.call(map, id); };
    var untranslated = (snips._u || []).indexOf(Number(id)) !== -1;
    if (!has(snips) && !untranslated) { return null; }
    return { translated: !untranslated, snip: String(snips[id] || '').slice(0, 400),
      drop: has(snips._d) ? snips._d[id] : null,
      g: !untranslated && isGloss(snips, id) ? glossMarks(snips, id) || '' : null,
      nb: nbDef(snips, id).slice(0, 400) };
  }

  function loadedSnippets(key) { return snippets[key] || null; }

  function isGloss(snips, id) {
    var g = snips && snips._g;
    if (!g || !g.length) { return false; }
    if (!snips.__gset) {
      var set = Object.create(null);
      for (var i = 0; i < g.length; i++) { set[String(g[i])] = 1; }
      try { Object.defineProperty(snips, '__gset', { value: set }); } catch (e) { snips.__gset = set; }
    }
    return !!snips.__gset[String(id)];
  }

  function nbDef(snips, id) {
    if (!snips || !snips._n) { return ''; }
    id = String(id);
    if (Object.prototype.hasOwnProperty.call(snips._n, id)) { return snips._n[id] || ''; }
    return snips[id] || '';
  }
  function nbRows() {
    var S = global.ordparShell, L = S && S.layer ? S.layer() : null;
    return !!(L && L.hidden && L.rows === 'nbdef');
  }
  function rowView(snips) {
    if (!snips || !nbRows()) { return snips; }
    if (snips.__nbview) { return snips.__nbview; }
    var v = {}, k;
    for (k in snips) {
      if (Object.prototype.hasOwnProperty.call(snips, k) && /^\d+$/.test(k)) {
        var text = nbDef(snips, k);
        if (text) { v[k] = text; }
      }
    }
    if (snips._h) { v._h = snips._h; }
    v._n = snips._n || {};
    try { Object.defineProperty(snips, '__nbview', { value: v }); } catch (e) { snips.__nbview = v; }
    return v;
  }

  var GLOSS_CLASS = 'ordpar-sgloss';
  var SEP_CLASS = 'ordpar-gsep';

  function glossMarks(snips, id) {
    var q = snips && snips._q;
    return q && Object.prototype.hasOwnProperty.call(q, String(id)) ? String(q[String(id)] || '') : '';
  }

  function glossRanges(text, marks) {
    var n = text.length, out = [], i = text.indexOf(' \u00b7 ');
    while (i >= 0) { out.push(['s', i, i + 3]); i = text.indexOf(' \u00b7 ', i + 3); }
    String(marks || '').split(' ').forEach(function (tok) {
      var m = /^([pxm])(\d+)-(\d+)$/.exec(tok);
      if (!m) { return; }
      var s = +m[2], e = Math.min(+m[3], n);
      if (s >= e) { return; }
      if (m[1] !== 'p') { out.push([m[1], s, e]); return; }
      var close = e - s > 1 && text.charAt(e - 1) === ')';
      out.push(['b', s, s + 1]);
      if ((close ? e - 1 : e) > s + 1) { out.push(['q', s + 1, close ? e - 1 : e]); }
      if (close) { out.push(['b', e - 1, e]); }
    });
    return out.sort(function (a, b) { return a[1] - b[1] || b[2] - a[2]; });
  }

  var RANGE_CLASS = { s: SEP_CLASS, b: 'ordpar-gb', q: 'ordpar-gq', x: 'ordpar-gexpl' };

  function appendGlossText(node, text, marks) {
    var doc = node.ownerDocument;
    text = String(text);
    var stack = [{ node: node, end: text.length }], at = 0;
    function to(p) {
      if (p > at) { stack[stack.length - 1].node.appendChild(doc.createTextNode(text.slice(at, p))); at = p; }
    }
    glossRanges(text, marks).forEach(function (r) {
      while (stack.length > 1 && stack[stack.length - 1].end <= r[1]) { to(stack[stack.length - 1].end); stack.pop(); }
      if (r[2] > stack[stack.length - 1].end) { return; }
      to(r[1]);
      var e = doc.createElement(r[0] === 'm' ? 'em' : 'span');
      if (RANGE_CLASS[r[0]]) { e.className = RANGE_CLASS[r[0]]; }
      if (r[0] === 'm') { e.lang = 'nb'; }
      stack[stack.length - 1].node.appendChild(e);
      stack.push({ node: e, end: r[2] });
    });
    while (stack.length > 1) { to(stack[stack.length - 1].end); stack.pop(); }
    to(text.length);
  }

  function writeGloss(node, text, gloss, marks) {
    node.textContent = '';
    if (gloss) {
      node.classList.add(GLOSS_CLASS);
      appendGlossText(node, text, marks);
    } else {
      node.classList.remove(GLOSS_CLASS);
      node.textContent = text;
    }
  }

  function loadTranslated() {
    if (translated) { return Promise.resolve(translated); }
    if (translatedPending) { return translatedPending; }
    translatedPending = Promise.resolve(loader('translated.json')).then(function (list) {
      translatedList = list || [];
      translated = new Set(translatedList);
      translatedPending = null;
      return translated;
    });
    return translatedPending;
  }


  function article(shard, id, form) {
    var w = shard.words[String(id)] || ['', 0, ''];
    var a = {
      id: id,
      word: w[0],
      hg: formHg(w, form),
      pos: w[2] || '',
      translated: translated ? translated.has(id) : null
    };
    if (Array.isArray(w[1])) { a.hgs = w[1].slice(); }
    return a;
  }

  var SEP = ' / ';

  function formHg(w, form) {
    var hg = w[1];
    if (!Array.isArray(hg)) { return hg || 0; }
    var forms = String(w[0] || '').replace(/ …$/, '').split(SEP);
    var i = form == null ? -1 : forms.indexOf(form);
    if (i >= 0 && i < hg.length) { return hg[i] || 0; }
    for (var k = 0; k < hg.length; k++) { if (hg[k]) { return hg[k]; } }
    return 0;
  }

  function headParts(word, hg, hgs) {
    var text = String(word == null ? '' : word), cut = / …$/.test(text);
    var forms = text.replace(/ …$/, '').split(SEP);
    var list = Array.isArray(hgs) && hgs.length ? hgs : null;
    return {
      parts: forms.map(function (f, i) { return { w: f, hg: list ? (list[i] || 0) : (hg || 0) }; }),
      cut: cut
    };
  }

  function headText(word, hg, hgs) {
    var h = headParts(word, hg, hgs);
    return h.parts.map(function (p) { return p.w + (p.hg ? ' ' + roman(p.hg) : ''); }).join(', ')
      + (h.cut ? ' …' : '');
  }

  function homographRank(a) { return !a.hg ? 0 : (a.pos === 'VERB' ? 1 : 2); }
  function homographOrder(a, b) {
    return (homographRank(a) - homographRank(b)) || (a.hg - b.hg) || (a.id - b.id);
  }

  function resultOrder(a, b) {
    return ((b.translated ? 1 : 0) - (a.translated ? 1 : 0)) || homographOrder(a, b);
  }

  function nbSteps(shard) {
    if (shard._nbSteps !== undefined) { return shard._nbSteps; }
    var steps = null, digits = shard.l || '';
    if (digits) {
      steps = Object.create(null);
      Object.keys(shard.words || {}).map(Number).sort(function (x, y) { return x - y; }).forEach(function (id, n) {
        steps[id] = n < digits.length ? Number(digits.charAt(n)) : 5;
      });
    }
    try { Object.defineProperty(shard, '_nbSteps', { value: steps, enumerable: false }); } catch (e) { shard._nbSteps = steps; }
    return steps;
  }

  function group(shard, foldedMap, sourceMap, folded, matched) {
    var steps = nbSteps(shard);
    var forms = (foldedMap[bare(folded)] || []).filter(function (form) {
      return accentMatch(folded, fold(form));
    }).sort();
    return forms.map(function (form) {
      var articles = (sourceMap[form] || []).map(function (id) {
        var a = article(shard, id, matched ? form : null);
        var w = shard.words[String(id)];
        if (matched && w && w[3]) { a.word = form; delete a.hgs; }
        if (steps) { a.step = steps[id] == null ? 5 : steps[id]; }
        return a;
      });
      if (matched) { articles.sort(resultOrder); }
      return { form: form, articles: articles };
    });
  }

  function lookup(q, typed) {
    var g = guard(q);
    if (!g.ok) { return Promise.resolve({ query: q, folded: '', heads: [], forms: [], count: 0, guard: g.reason }); }
    var folded = fold(g.query);
    return Promise.all([loadShard(shardKey(folded)), loadTranslated()]).then(function (r) {
      var shard = r[0];
      var heads = group(shard, shard.foldedHeads, shard.heads, folded, true);
      var forms = group(shard, shard.foldedForms, shard.forms, folded, false);
      var seen = Object.create(null);
      heads.concat(forms).forEach(function (grp) {
        if (fold(grp.form) === folded) { grp.articles.forEach(function (a) { seen[a.id] = 1; }); }
      });
      var dedupe = function (groups) {
        return groups.filter(function (grp) {
          if (fold(grp.form) === folded) { return true; }
          grp.articles = grp.articles.filter(function (a) { return !seen[a.id]; });
          grp.articles.forEach(function (a) { seen[a.id] = 1; });
          return grp.articles.length > 0;
        });
      };
      heads = dedupe(heads);
      forms = dedupe(forms);
      var firstForm = forms.length ? forms[0].form : null;
      forms = oneListing(heads, forms, typed == null ? g.query : String(typed).trim());
      var ids = Object.create(null), count = 0;
      heads.concat(forms).forEach(function (grp) {
        grp.articles.forEach(function (a) { if (!ids[a.id]) { ids[a.id] = 1; count++; } });
      });
      var res = { query: g.query, folded: folded, heads: heads, forms: forms, count: count,
        firstForm: firstForm };
      if (!forms.length || !shard.t) { return res; }
      return loadLabels().then(function (table) {
        forms.forEach(function (grp) {
          grp.articles.forEach(function (a) {
            var c = labelCode(shard, grp.form, a.id);
            a.label = (c && table && table[c]) || '';
            a.labelNb = (c && table && table._nb && table._nb[c]) || '';
          });
        });
        return res;
      });
    });
  }

  function oneListing(heads, forms, typed) {
    var want = String(typed || '').normalize('NFC');
    var first = forms.filter(function (grp) { return grp.form.normalize('NFC') === want; });
    var rest = forms.filter(function (grp) { return grp.form.normalize('NFC') !== want; });
    var seen = Object.create(null);
    heads.forEach(function (grp) { grp.articles.forEach(function (a) { seen[a.id] = 1; }); });
    return first.concat(rest).filter(function (grp) {
      grp.articles = grp.articles.filter(function (a) { return !seen[a.id]; });
      grp.articles.forEach(function (a) { seen[a.id] = 1; });
      return grp.articles.length > 0;
    });
  }

  function completions(shard, p, typed) {
    var bp = bare(p), hits = [];
    for (var i = 0; i < shard.headList.length; i++) {
      var h = shard.headList[i];
      if (h.b.lastIndexOf(bp, 0) === 0 && accentMatch(p, h.f)) {
        hits.push({ w: h.w, f: h.f, b: h.b, n: h.n, shard: shard });
      }
    }
    hits.forEach(function (h) {
      h.later = h.b.length > p.length && h.f.slice(0, p.length) !== p ? 1 : 0;
      h.cd = caseDistance(typed, h.w);
    });
    hits.sort(function (a, b) {
      return (a.later - b.later) || (a.w.length - b.w.length) || (a.cd - b.cd) ||
        (a.f < b.f ? -1 : a.f > b.f ? 1 : 0) || (a.w < b.w ? -1 : a.w > b.w ? 1 : 0);
    });
    hits.forEach(function (h, i) { h.at = i; });
    return hits;
  }

  function suggestRank(h, b) {
    if (h.b === b) { return 0; }
    if (h.later) { return 4; }
    if (h.w.indexOf(' ') !== -1) { return 3; }
    return h.translated ? 1 : 2;
  }
  function rankSuggestions(hits, b) {
    hits.forEach(function (h) { h.rank = suggestRank(h, b); });
    return hits.sort(function (x, y) {
      return (x.rank - y.rank) ||
        ((x.rank === 1 || x.rank === 2) ? (y.n - x.n) : 0) || (x.at - y.at);
    });
  }

  function suggestQuery(prefix) {
    var raw = prefix == null ? '' : String(prefix);
    var g = guard(raw);
    if (!g.ok) { return null; }
    return { query: g.query.replace(/\s+/g, ' '), trailing: /\s$/.test(raw) };
  }

  function suggest(prefix, limit) {
    var sq = suggestQuery(prefix);
    if (!sq) { return Promise.resolve([]); }
    var p = fold(sq.query);
    limit = limit || config.maxSuggestions;
    var loads = [loadShard(suggestKey(p)), loadTranslated()];
    if (sq.trailing) { loads.push(loadShard(shardKey(p + ' '))); }
    var mark = function (h) {
      h.ids = h.shard.heads[h.w] || [];
      h.translated = h.ids.some(function (id) { return translated.has(id); });
      return h;
    };
    return Promise.all(loads).then(function (r) {
      var bp = bare(p);
      var hits = rankSuggestions(completions(r[0], p, sq.query).map(mark), bp);
      if (sq.trailing) {
        var seen = Object.create(null), merged = [];
        var add = function (h) { if (!seen[h.w]) { seen[h.w] = 1; merged.push(h); } };
        hits.forEach(function (h) { if (h.b === bp) { add(h); } });
        completions(r[2], p + ' ', sq.query + ' ').map(mark).forEach(add);
        hits.forEach(add);
        hits = merged;
      }
      var items = mergeArticles(hits).slice(0, limit).map(function (h) {
        var one = h.ids.length === 1 ? h.shard.words[String(h.ids[0])] : null;
        var item = { word: h.w, ids: h.ids, translated: h.translated, pos: (one && one[2]) || '' };
        if (one) {
          item.line = typedLine(one, h.forms, p);
        } else {
          item.articles = h.ids.map(function (id) { return article(h.shard, id, h.w); }).sort(resultOrder);
        }
        return item;
      });
      return addFormRows(items, r[0], sq, p, limit);
    });
  }

  function formList(shard) {
    if (shard._formList) { return shard._formList; }
    var list = Object.keys(shard.forms || {}).map(function (w) { return { w: w, f: fold(w), b: bare(w) }; });
    try { Object.defineProperty(shard, '_formList', { value: list, enumerable: false }); } catch (e) { shard._formList = list; }
    return list;
  }

  function addFormRows(items, shard, sq, p, limit) {
    var bp = bare(p);
    var heads = Object.create(null), exactHead = false;
    shard.headList.forEach(function (h) {
      heads[h.f] = 1;
      if (h.b === bp && accentMatch(p, h.f)) { exactHead = true; }
    });
    var exact = [], cont = [];
    formList(shard).forEach(function (x) {
      if (x.b.lastIndexOf(bp, 0) !== 0 || !accentMatch(p, x.f) || heads[x.f]) { return; }
      var ids = shard.forms[x.w] || [];
      var seen = Object.create(null), hw = [], anyTr = false;
      ids.forEach(function (id) {
        var on = !!(translated && translated.has(id));
        anyTr = anyTr || on;
        var w = lemmaOf({ word: (shard.words[String(id)] || [''])[0] });
        if (!w) { return; }
        if (!seen[w]) { seen[w] = { w: w, translated: false }; hw.push(seen[w]); }
        if (on) { seen[w].translated = true; }
      });
      var h = { w: x.w, f: x.f, ids: ids, heads: hw, tr: anyTr,
        later: x.b.length > p.length && x.f.slice(0, p.length) !== p ? 1 : 0,
        phrase: sq.trailing && x.f.lastIndexOf(p + ' ', 0) === 0 ? 0 : 1,
        cd: caseDistance(sq.query, x.w) };
      (x.b === bp ? exact : cont).push(h);
    });
    if (!exact.length && !cont.length) { return items; }
    var order = function (x, y) {
      return (x.later - y.later) || (x.phrase - y.phrase) || ((y.tr ? 1 : 0) - (x.tr ? 1 : 0)) ||
        (x.w.length - y.w.length) || (x.cd - y.cd) ||
        (x.f < y.f ? -1 : x.f > y.f ? 1 : 0) || (x.w < y.w ? -1 : x.w > y.w ? 1 : 0);
    };
    exact.sort(order);
    cont.sort(order);
    var have = Object.create(null);
    items.forEach(function (it) { if (it.ids && it.ids.length === 1) { have[it.ids[0]] = 1; } });
    var take = function (h) {
      if (h.ids.length !== 1) { return true; }
      if (have[h.ids[0]]) { return false; }
      have[h.ids[0]] = 1;
      return true;
    };
    var row = function (h, place) {
      return { word: h.w, ids: h.ids.slice(), translated: h.tr, pos: '', form: place,
        heads: h.heads.map(function (x) { return { w: x.w, translated: x.translated }; }) };
    };
    var top = [], shown = Object.create(null);
    if (!exactHead) {
      exact.forEach(function (h) { if (take(h)) { top.push(row(h, 'top')); shown[h.w] = 1; } });
    }
    var pool = exact.filter(function (h) { return !shown[h.w]; }).concat(cont);
    var bottom = [];
    for (var i = 0; i < pool.length && bottom.length < limit; i++) {
      if (take(pool[i])) { bottom.push(row(pool[i], 'bottom')); }
    }
    var base = items, after = [];
    if (bottom.length && !sq.trailing && !/\s/.test(sq.query)) {
      for (var k = 0; k < base.length; k++) {
        if (/\s/.test(base[k].word)) { after = base.slice(k); base = base.slice(0, k); break; }
      }
    }
    var room = limit - top.length;
    base = base.slice(0, Math.max(0, room));
    bottom = bottom.slice(0, Math.max(0, room - base.length));
    after = after.slice(0, Math.max(0, room - base.length - bottom.length));
    return top.concat(base, after, bottom);
  }

  function mergeArticles(hits) {
    var byId = Object.create(null), out = [];
    hits.forEach(function (h) {
      if (h.ids.length !== 1) { out.push(h); return; }
      var id = h.ids[0], row = byId[id];
      if (row) { row.forms.push(h.w); return; }
      byId[id] = h;
      h.forms = [h.w];
      out.push(h);
    });
    return out;
  }

  function suggestSections(items, typed) {
    var all = items || [], top = [], base = [], bottom = [];
    all.forEach(function (it) {
      if (it.form === 'top') { top.push(it); }
      else if (it.form) { bottom.push(it); }
      else { base.push(it); }
    });
    var sec = headSections(base, typed), k = top.length;
    var out = { rows: top.concat(sec.rows, bottom), start: sec.start >= 0 ? sec.start + k : -1,
      end: sec.end >= 0 ? sec.end + k : -1 };
    if (bottom.length) {
      out.fstart = k + sec.rows.length;
      out.fend = out.fstart + bottom.length;
    }
    return out;
  }

  function headSections(items, typed) {
    var raw = typed == null ? '' : String(typed);
    var sq = suggestQuery(raw);
    var bq = sq ? bare(fold(sq.query)) : null;
    var exact = function (it) { return bq !== null && bare(fold(it.word)) === bq; };
    var rows = (items || []).slice();
    var trailing = !!(sq && sq.trailing);
    if (trailing) {
      var ex = [], tr = [], no = [];
      rows.forEach(function (it) { (exact(it) ? ex : it.translated ? tr : no).push(it); });
      rows = ex.concat(tr, no);
    }
    var start = -1, end = -1;
    for (var i = 0; i < rows.length; i++) {
      var it = rows[i];
      var nb = !it.translated && !exact(it) && (trailing || it.word.indexOf(' ') === -1);
      if (start < 0) { if (nb) { start = i; } }
      else if (!nb) { end = i; break; }
    }
    if (start >= 0 && end < 0) { end = rows.length; }
    return { rows: rows, start: start, end: end };
  }

  function headLine(one, forms, p) {
    var bp = bare(p);
    var matches = function (w) { return bare(w).lastIndexOf(bp, 0) === 0 && accentMatch(p, fold(w)); };
    var text = one[0] || '', cut = / …$/.test(text);
    var shown = one[3] ? forms.slice() : text.replace(/ …$/, '').split(SEP);
    forms.forEach(function (w) { if (shown.indexOf(w) === -1) { shown.push(w); } });
    var line = shown.filter(Boolean).map(function (w) { return { w: w, match: matches(w) }; });
    if (cut && !one[3]) { line.push({ w: '\u2026', match: false }); }
    return line;
  }

  function typedLine(one, forms, p) {
    var line = headLine(one, forms, p), pick = null;
    for (var i = 0; i < line.length; i++) { if (line[i].match) { pick = line[i].w; break; } }
    if (pick == null) { pick = forms[0]; }
    return [{ w: pick, match: true, hg: formHg(one, pick) }];
  }

  function distance(a, b, cutoff) {
    var la = a.length, lb = b.length;
    if (Math.abs(la - lb) > cutoff) { return cutoff + 1; }
    var prev2 = null, prev = new Array(lb + 1), cur = new Array(lb + 1), i, j;
    for (j = 0; j <= lb; j++) { prev[j] = j; }
    for (i = 1; i <= la; i++) {
      cur[0] = i;
      var rowMin = i;
      for (j = 1; j <= lb; j++) {
        var cost = a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1;
        var v = Math.min(cur[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
        if (i > 1 && j > 1 && a.charAt(i - 1) === b.charAt(j - 2) && a.charAt(i - 2) === b.charAt(j - 1)) {
          v = Math.min(v, prev2[j - 2] + 1);
        }
        cur[j] = v;
        if (v < rowMin) { rowMin = v; }
      }
      if (rowMin > cutoff) { return cutoff + 1; }
      prev2 = prev; prev = cur; cur = prev2.slice();
    }
    return prev[lb];
  }

  function charCounts(s) {
    var out = Object.create(null);
    for (var i = 0; i < s.length; i++) { var ch = s.charAt(i); out[ch] = (out[ch] || 0) + 1; }
    return out;
  }
  function bagDistance(counts, n, w) {
    var seen = Object.create(null), extra = 0;
    for (var i = 0; i < w.length; i++) {
      var ch = w.charAt(i), k = (seen[ch] || 0) + 1;
      seen[ch] = k;
      if (k > (counts[ch] || 0)) { extra++; }
    }
    return Math.max(extra, n - (w.length - extra));
  }

  function letterLimit(n) { return Math.max(1, Math.floor(n / config.similarPer)); }
  function wordLimit(n) { return Math.floor(n / config.similarPer); }
  function wordsLimit(m) { return Math.max(1, Math.floor(m / config.similarPer)); }

  function sameWord(a, b) {
    if (a === b) { return true; }
    var lim = wordLimit(a.length);
    return lim > 0 && distance(a, b, lim) <= lim;
  }

  function sharedWords(qw, cw) {
    var k = cw.length, prev = new Array(k + 1), cur, i, j;
    for (j = 0; j <= k; j++) { prev[j] = 0; }
    for (i = 0; i < qw.length; i++) {
      cur = new Array(k + 1); cur[0] = 0;
      for (j = 1; j <= k; j++) {
        cur[j] = sameWord(qw[i], cw[j - 1]) ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1]);
      }
      prev = cur;
    }
    return prev[k];
  }

  function cmpStr(a, b) { return a < b ? -1 : (a > b ? 1 : 0); }

  function bucketByBare(file, c) {
    var m = file.byBare[c];
    if (!m) {
      m = file.byBare[c] = Object.create(null);
      var b = file.buckets[c] || [];
      for (var i = 0; i < b.length; i++) { (m[b[i].b] || (m[b[i].b] = [])).push(b[i]); }
    }
    return m;
  }

  function similar(q, n, wide) {
    wide = wide !== false;
    var g = guard(q);
    if (!g.ok) { return Promise.resolve([]); }
    var fq = fold(g.query), f = bare(fq);
    n = n || config.similarCount;
    var lim = letterLimit(f.length);
    var qw = f.split(/\s+/), m = qw.length;
    var wlim = m > 1 ? wordsLimit(m) : -1;
    var rw = wide ? rewrites(f) : [];
    var own = shardKey(f);
    var widen = !!wide && f.length > 1;
    var loads = [loadHeadwords(letterKey(f))];
    if (widen) {
      loads.push(loadTails(remainderKey(f.slice(1))), loadTails(remainderKey(f)),
        loadHeadwords(letterKey(f.slice(1))));
    }
    var needShard = false;
    rw.forEach(function (r) {
      loads.push(loadHeadwords(letterKey(r)));
      if (shardKey(r) === own) { needShard = true; }
    });
    var shardP = needShard ? loadShard(own) : Promise.resolve(null);
    return Promise.all([Promise.all(loads), shardP]).then(function (res) {
      var files = res[0], shard = res[1];
      var cands = Object.create(null), list = [];
      var keep = function (e, wd, d) {
        var c = cands[e.w];
        if (!c) {
          c = cands[e.w] = { wd: wd, dist: d, cd: caseDistance(g.query, e.w),
            first: e.b.charAt(0) === f.charAt(0) ? 0 : 1,
            band: e.n, gap: Math.abs(e.b.length - f.length), f: e.f, word: e.w, page: !!e.p,
            count: e.c == null ? null : e.c, tr: !!e.x, pos: e.k || '' };
          list.push(c);
        } else {
          if (wd < c.wd) { c.wd = wd; }
          if (d < c.dist) { c.dist = d; }
        }
      };
      var pool = (files[0].buckets[f.charAt(0)] || []);
      if (widen) {
        pool = pool.concat(files[1], files[2], files[3].buckets[f.charAt(1)] || []);
      }
      var qc = charCounts(f), qn = f.length, bags = Object.create(null);
      var bagOf = function (bw) {
        var b = bags[bw];
        if (b === undefined) { b = bags[bw] = bagDistance(qc, qn, bw); }
        return b;
      };
      var seen = Object.create(null);
      for (var i = 0; i < pool.length; i++) {
        var cand = pool[i];
        if (seen[cand.w]) { continue; }
        seen[cand.w] = 1;
        if (cand.b === f && accentMatch(fq, cand.f)) { continue; }
        var gap = Math.abs(cand.b.length - f.length);
        var d = gap <= lim && bagOf(cand.b) <= lim ? distance(f, cand.b, lim) : lim + 1;
        var wd = wlim + 1;
        if (wlim > 0 && cand.b.indexOf(' ') !== -1) {
          var cw = cand.ws || (cand.ws = cand.b.split(/\s+/));
          if (Math.abs(cw.length - m) <= wlim) {
            var c = sharedWords(qw, cw), diff = Math.max(m, cw.length) - c;
            if (c >= 2 && diff <= wlim) { wd = diff; }
          }
        }
        if (d > lim && wd > wlim) { continue; }
        if (d > lim) { d = distance(f, cand.b, f.length + cand.b.length); }
        keep(cand, wd, d);
      }
      var base = widen ? 4 : 1, near = lim - 1;
      rw.forEach(function (r, k) {
        var bucket = near < 1 ? (bucketByBare(files[base + k], r.charAt(0))[r] || [])
          : (files[base + k].buckets[r.charAt(0)] || []);
        var rb = bagDistance(qc, qn, r);
        for (var i = 0; i < bucket.length; i++) {
          var e = bucket[i];
          if (e.b === f && accentMatch(fq, e.f)) { continue; }
          if (Math.abs(e.b.length - r.length) <= near && bagOf(e.b) - rb <= near) {
            var d = distance(r, e.b, near);
            if (d <= near) { keep(e, wlim + 1, d ? d + 1 : 0); }
          }
        }
        if (shard && shardKey(r) === own) {
          var hit = (shard.foldedForms[r] || []).slice().sort();
          if (hit.length && !shard.foldedHeads[r]) {
            keep({ w: hit[0], f: fold(hit[0]), b: r, n: 0, p: !!shard.pages[fold(hit[0])], c: 0 }, wlim + 1, 0);
          }
        }
      });
      list.sort(function (a, b) {
        return (a.wd - b.wd) || (a.dist - b.dist) || (a.cd - b.cd) || (b.band - a.band) || (a.first - b.first) ||
          (a.gap - b.gap) || cmpStr(a.f, b.f) || cmpStr(a.word, b.word);
      });
      return list.slice(0, n).map(function (s) {
        return { word: s.word, dist: s.dist, page: s.page ? pagePath(s.f) : null,
                 count: s.count, translated: s.tr, pos: s.pos };
      });
    });
  }

  function loadRandom() {
    if (randomList) { return Promise.resolve(randomList); }
    if (randomPending) { return randomPending; }
    randomPending = Promise.resolve(loader('random.json')).then(function (list) {
      randomList = list || [];
      randomPending = null;
      return randomList;
    });
    return randomPending;
  }

  function randomHeadword() {
    return loadRandom().then(function (list) {
      if (!list || !list.length) { return null; }
      return list[Math.floor(Math.random() * list.length)];
    });
  }


  var randomEnData = null;
  var randomEnPending = null;
  function loadRandomEnglish() {
    if (randomEnData) { return Promise.resolve(randomEnData); }
    if (randomEnPending) { return randomEnPending; }
    randomEnPending = Promise.resolve(enFile('random-en.json')).then(function (data) {
      randomEnData = data && data.n ? data : { n: {} };
      randomEnPending = null;
      return randomEnData;
    });
    return randomEnPending;
  }

  function enPool(shard, letter) {
    if (!shard.pool) {
      shard.pool = shard.keys.filter(function (k) {
        return enLetter(k) === letter && enNorm((shard.d && shard.d[k]) || k) === k;
      });
    }
    return shard.pool;
  }

  function randomEnglish() {
    return loadRandomEnglish().then(function (data) {
      var letters = Object.keys(data.n).sort(), total = 0, i;
      for (i = 0; i < letters.length; i++) { total += data.n[letters[i]] || 0; }
      if (!total) { return null; }
      var r = Math.min(Math.floor(Math.random() * total), total - 1);
      for (i = 0; i < letters.length; i++) {
        var n = data.n[letters[i]] || 0;
        if (r < n) { break; }
        r -= n;
      }
      var letter = letters[i];
      return loadEnglish(letter).then(function (shard) {
        var pool = enPool(shard, letter);
        if (!pool.length) { return null; }
        var k = pool.length === data.n[letter] ? pool[r] : pool[Math.floor(Math.random() * pool.length)];
        return (shard.d && shard.d[k]) || k;
      });
    });
  }

  function shownOrder(res) {
    var all = [];
    ((res && res.heads) || []).forEach(function (grp) { all = all.concat(grp.articles); });
    return {
      all: all,
      done: all.filter(function (a) { return a.translated; }),
      todo: all.filter(function (a) { return !a.translated; })
    };
  }
  function levelSorted(list) {
    return list.map(function (a, i) { return [a, i]; }).sort(function (x, y) {
      var sx = x[0].step == null ? 5 : x[0].step, sy = y[0].step == null ? 5 : y[0].step;
      return (sx - sy) || (x[1] - y[1]);
    }).map(function (x) { return x[0]; });
  }

  function drawnOrder(res, byLevel) {
    var o = shownOrder(res);
    var forms = ((res && res.forms) || []).map(function (grp) {
      return { form: grp.form, articles: byLevel ? levelSorted(grp.articles) : grp.articles.slice() };
    });
    return {
      done: byLevel ? levelSorted(o.done) : o.done,
      todo: byLevel ? levelSorted(o.todo) : o.todo,
      forms: forms
    };
  }

  function levelOrder() {
    var shell = global.ordparShell;
    if (!shell || !shell.getSetting) { return false; }
    return shell.getSetting('levels') === 'on' && shell.getSetting('phraseorder') === 'level';
  }

  function firstShown(res) {
    var o = shownOrder(res), a = o.done[0] || o.todo[0];
    return a ? a.id : null;
  }

  function articleUrl(id) { return config.base + PAIR + '/' + id + '/'; }
  function searchUrl(q) { return config.base + PAIR + '/#q=' + encodeURIComponent(q); }


  function pagePath(fq) {
    return config.base + PAIR + '/' + encodeURIComponent(fq).replace(/[!'()*]/g, function (c) {
      return '%' + c.charCodeAt(0).toString(16).toUpperCase();
    }) + '/';
  }

  function pageFor(q) {
    var g = guard(q);
    if (!g.ok) { return Promise.resolve(null); }
    var fq = fold(g.query);
    return Promise.resolve(loadShard(shardKey(fq))).then(function (shard) {
      return shard && shard.pages && shard.pages[fq] ? pagePath(fq) : null;
    }, function () { return null; });
  }

  function address(q) {
    return pageFor(q).then(function (url) { return url || searchUrl(q); });
  }

  function searchAddress(q, drawn) {
    var mark = drawn ? DRAWN_MARK : '';
    return pageFor(q).then(function (url) {
      return (url ? url + '#q=' + encodeURIComponent(String(q).trim()) : searchUrl(String(q).trim())) + mark;
    });
  }

  function pageTitle(res) {
    var here = pathWord(global.location && global.location.pathname);
    if (!res || !here || here !== res.folded) { return Promise.resolve(null); }
    return pageFor(res.query).then(function (url) {
      if (!url) { return null; }
      var heads = [], ids = Object.create(null), n = 0;
      res.heads.forEach(function (grp) {
        if (fold(grp.form) === res.folded && heads.indexOf(grp.form) === -1) { heads.push(grp.form); }
        grp.articles.forEach(function (a) { if (!ids[a.id]) { ids[a.id] = 1; n++; } });
      });
      heads.sort();
      var word = null;
      if (heads.length) {
        if (n === 1) { return { one: firstShown(res) }; }
        var first = firstShown(res);
        var holds = res.heads.filter(function (grp) {
          return grp.articles.some(function (a) { return a.id === first; });
        }).map(function (grp) { return grp.form; });
        word = heads.filter(function (f) { return holds.indexOf(f) !== -1; })[0] || heads[0];
      } else {
        var rows = res.forms.filter(function (grp) { return grp.articles.length; });
        word = rows.length ? (res.firstForm || rows[0].form) : null;
      }
      return word ? { title: word + ' — ' + t('dictionary_name') } : null;
    }, function () { return null; });
  }

  function pathWord(path) {
    var b = config.base;
    if (!path || path.indexOf(b) !== 0) { return null; }
    var at = b + PAIR + '/';
    if (path.indexOf(at) !== 0) { return null; }
    var m = /^([^\/]+)\/?(?:index\.html)?$/.exec(path.slice(at.length));
    if (!m) { return null; }
    var w;
    try { w = decodeURIComponent(m[1]); } catch (e) { return null; }
    return /^\d+$/.test(w) ? null : fold(w);
  }

  var labelTable = null;
  var labelPending = null;
  function loadLabels() {
    if (labelTable) { return Promise.resolve(labelTable); }
    if (labelPending) { return labelPending; }
    labelPending = Promise.resolve(loader('labels.json')).then(function (data) {
      labelTable = data || {};
      labelPending = null;
      return labelTable;
    }, function () { labelPending = null; return {}; });
    return labelPending;
  }

  function labelCode(shard, form, id) {
    var t = shard.t || '';
    if (!t) { return ''; }
    if (!shard.labelAt) {
      var at = Object.create(null), k = 0;
      Object.keys(shard.forms).sort().forEach(function (f) {
        at[f] = k;
        k += shard.forms[f].length;
      });
      shard.labelAt = at;
    }
    var start = shard.labelAt[form];
    if (start === undefined) { return ''; }
    var i = shard.forms[form].indexOf(id);
    return i < 0 ? '' : t.charAt(start + i);
  }


  var EN_DIR = 'en/';
  function enFile(name) { return EQUIV_SEARCH ? loader(name) : null; }
  var enShards = {};
  var enPending = {};
  var EN_EDGE = /^[\s.,;:!?'"‘’“”\-–—\/]+|[\s.,;:!?'"‘’“”\-–—\/]+$/g;

  function enNorm(s) {
    s = String(s == null ? '' : s).toLowerCase().replace(/\s+/g, ' ').replace(EN_EDGE, '');
    var m = /^(to|a|an|the) (.+)$/.exec(s);
    return m ? m[2].replace(EN_EDGE, '') : s;
  }

  function enLetter(k) {
    var c = bare(String(k || '')).charAt(0);
    return c >= 'a' && c <= 'z' ? c : MISC;
  }

  function loadEnglish(letter) {
    if (enShards[letter]) { return Promise.resolve(enShards[letter]); }
    if (enPending[letter]) { return enPending[letter]; }
    enPending[letter] = Promise.resolve(enFile(EN_DIR + letter + '.json')).then(function (raw) {
      var shard = raw || { k: letter, e: {}, a: {}, d: {}, sp: {}, ir: {}, missing: true };
      shard.keys = Object.keys(shard.e || {}).sort();
      enShards[letter] = shard;
      delete enPending[letter];
      return shard;
    });
    return enPending[letter];
  }

  var enTails = {};
  var enTailsPending = {};
  function loadEnglishTails(key) {
    if (enTails[key]) { return Promise.resolve(enTails[key]); }
    if (enTailsPending[key]) { return enTailsPending[key]; }
    enTailsPending[key] = Promise.resolve(enFile(EN_DIR + 'tails/' + key + '.json')).then(function (raw) {
      var file = raw || { t: key, e: {}, a: {}, d: {}, missing: true };
      enTails[key] = file;
      delete enTailsPending[key];
      return file;
    });
    return enTailsPending[key];
  }

  function enVariants(q, shard) {
    var sp = (shard && shard.sp) || {};
    var t = q.split(' ').map(function (w) { return Object.prototype.hasOwnProperty.call(sp, w) ? sp[w] : w; }).join(' ');
    return t !== q ? [q, t] : [q];
  }

  function enArticle(shard, id) {
    var x = shard.a[String(id)] || ['', 0, '', 0, 0, []];
    var a = { id: Number(id), word: x[0], pos: x[2] || '', translated: true,
              band: x[3] || 0, rank: x[4] || 0, units: x[5] || [],
              marks: x[6] && typeof x[6] === 'object' ? x[6] : null };
    if (Array.isArray(x[1])) {
      a.hgs = x[1].slice();
      a.hg = formHg(x, null);
    } else { a.hg = x[1] || 0; }
    a.first = String(x[0] || '').replace(/ …$/, '').split(SEP)[0];
    a.firstHg = a.hgs ? (a.hgs[0] || 0) : a.hg;
    return a;
  }

  function enSteps(shard) {
    if (shard._steps) { return shard._steps; }
    var digits = shard.l || '', ids = Object.keys(shard.a || {}).map(Number).sort(function (x, y) { return x - y; });
    var steps = Object.create(null);
    ids.forEach(function (id, n) { steps[id] = n < digits.length ? Number(digits.charAt(n)) : 5; });
    try { Object.defineProperty(shard, '_steps', { value: steps, enumerable: false }); } catch (e) { shard._steps = steps; }
    return steps;
  }

  function enOrder(shard) {
    var steps = enSteps(shard);
    function score(m) { var s = steps[m.id]; return m.unit - 1 + (s == null ? 5 : s); }
    return function (x, y) {
      var ax = shard.a[String(x.id)], ay = shard.a[String(y.id)];
      return (score(x) - score(y)) || (ay[3] - ax[3]) ||
        (x.unit - y.unit) || (x.pos - y.pos) || (ax[4] - ay[4]);
    };
  }

  function enArticlesOf(shard, key) {
    var seen = Object.create(null), list = [];
    (shard.e[key] || []).forEach(function (e) {
      if (!seen[e[0]]) { seen[e[0]] = 1; list.push({ id: e[0], unit: e[1], pos: e[2] }); }
    });
    return list.sort(enOrder(shard));
  }

  function englishItem(shard, key) {
    return { key: key, word: (shard.d && shard.d[key]) || key,
             arts: enArticlesOf(shard, key).map(function (m) { return enArticle(shard, m.id); }) };
  }

  function englishLookup(q) {
    var g = guard(q);
    if (!g.ok) { return Promise.resolve({ query: q, key: '', matches: [], count: 0, guard: g.reason }); }
    var p = enNorm(g.query);
    return loadEnglish(enLetter(p)).then(function (shard) {
      var by = Object.create(null), list = [];
      if (p) {
        enVariants(p, shard).forEach(function (v) {
          (shard.e[v] || []).forEach(function (e) {
            var m = by[e[0]];
            if (!m) { m = by[e[0]] = { id: e[0], unit: e[1], pos: e[2], spans: [] }; list.push(m); }
            else if (e[1] < m.unit || (e[1] === m.unit && e[2] < m.pos)) { m.unit = e[1]; m.pos = e[2]; }
            m.spans.push([e[1], e[3], e[4]]);
          });
        });
      }
      list.sort(enOrder(shard));
      list.forEach(function (m) { m.article = enArticle(shard, m.id); });
      return { query: g.query, key: p, shard: shard, matches: list, count: list.length };
    });
  }

  function englishSuggest(prefix, limit) {
    var sq = suggestQuery(prefix);
    if (!sq) { return Promise.resolve([]); }
    var p = enNorm(sq.query);
    if (!p) { return Promise.resolve([]); }
    limit = limit || config.maxSuggestions;
    return loadEnglish(enLetter(p)).then(function (shard) {
      var vs = enVariants(p, shard), items = [];
      shard.keys.forEach(function (k) {
        var rank = -1;
        for (var i = 0; i < vs.length; i++) {
          if (k === vs[i]) { rank = 0; break; }
          if (k.lastIndexOf(vs[i], 0) === 0) {
            var r = k.indexOf(' ') < 0 ? 1 : 2;
            rank = rank < 0 ? r : Math.min(rank, r);
          }
        }
        if (rank < 0) { return; }
        var top = 0;
        shard.e[k].forEach(function (e) { top = Math.max(top, shard.a[String(e[0])][3]); });
        items.push({ k: k, rank: rank, top: top });
      });
      items.sort(function (x, y) {
        return (x.rank - y.rank) || (x.rank === 1 ? y.top - x.top : 0) ||
          (x.k.length - y.k.length) || cmpStr(x.k, y.k);
      });
      return items.slice(0, limit).map(function (x) { return englishItem(shard, x.k); });
    });
  }

  function enStems(w, ir) {
    var out = [w];
    var add = function (s) { if (s.length >= 3 && out.indexOf(s) < 0) { out.push(s); } };
    var cut = function (suf) {
      if (w.length < suf.length + 3 || w.slice(-suf.length) !== suf) { return; }
      var b = w.slice(0, -suf.length);
      add(b); add(b + 'e');
      if (b.length > 3 && b.charAt(b.length - 1) === b.charAt(b.length - 2)) { add(b.slice(0, -1)); }
    };
    cut('ing'); cut('ed'); cut('es'); cut('s');
    if (w.length > 4 && /ie[sd]$/.test(w)) { add(w.slice(0, -3) + 'y'); }
    var base = ir && Object.prototype.hasOwnProperty.call(ir, w) ? ir[w] : null;
    if (base && out.indexOf(base) < 0) { out.push(base); }
    return out;
  }

  function enTokens(k) { return k.split(/[\s\-]+/).filter(Boolean); }

  function englishSimilar(q, n, shown) {
    var g = guard(q);
    if (!g.ok) { return Promise.resolve([]); }
    var p = enNorm(g.query);
    n = n || config.similarCount;
    if (p.length < 3) { return Promise.resolve([]); }
    var lim = letterLimit(p.length), on = shown || {}, b = bare(p);
    return Promise.all([loadEnglish(enLetter(p)), loadEnglishTails(remainderKey(b.slice(1))),
      loadEnglishTails(remainderKey(b)), loadEnglish(enLetter(b.slice(1)))]).then(function (got) {
      var shard = got[0];
      var ir = shard.ir || {}, vs = enVariants(p, shard), L = enLetter(p);
      var mine = enStems(p, ir).concat(vs), out = [];
      shard.keys.forEach(function (k) {
        if (vs.indexOf(k) !== -1) { return; }
        var ids = [], seen = Object.create(null);
        shard.e[k].forEach(function (e) { if (!seen[e[0]]) { seen[e[0]] = 1; ids.push(e[0]); } });
        if (ids.length && ids.every(function (i) { return on[i]; })) { return; }
        var w, d;
        if (k.indexOf(' ') !== -1 || k.indexOf('-') !== -1) {
          if (enTokens(k).indexOf(p) === -1) { return; }
          w = 0; d = 0;
        } else if (enStems(k, ir).some(function (s) { return mine.indexOf(s) !== -1; })) {
          w = 0; d = 0;
        } else {
          if (enLetter(k) !== L) { return; }
          d = distance(p, k, lim);
          if (d > lim) { return; }
          w = 1;
        }
        var top = 0;
        ids.forEach(function (i) { top = Math.max(top, shard.a[String(i)][3]); });
        out.push({ k: k, w: w, d: d, top: top, from: shard });
      });
      var seen = Object.create(null);
      out.forEach(function (x) { seen[x.k] = 1; });
      vs.forEach(function (v) { seen[v] = 1; });
      var second = got[3], c2 = b.charAt(1);
      var pools = [got[1], got[2], { e: second.e, a: second.a, d: second.d || {}, _steps: enSteps(second), only: function (k) {
        return k.indexOf(' ') === -1 && k.indexOf('-') === -1 && bare(k).charAt(0) === c2;
      } }];
      pools.forEach(function (pool) {
        Object.keys(pool.e || {}).sort().forEach(function (k) {
          if (seen[k] || (pool.only && !pool.only(k))) { return; }
          seen[k] = 1;
          var ids = [], had = Object.create(null);
          pool.e[k].forEach(function (e) { if (!had[e[0]]) { had[e[0]] = 1; ids.push(e[0]); } });
          if (ids.length && ids.every(function (i) { return on[i]; })) { return; }
          var d = distance(p, k, lim);
          if (d > lim) { return; }
          var top = 0;
          ids.forEach(function (i) { top = Math.max(top, pool.a[String(i)][3]); });
          out.push({ k: k, w: 1, d: d, top: top, from: pool });
        });
      });
      out.sort(function (x, y) {
        return (x.w - y.w) || (x.d - y.d) || (y.top - x.top) || (x.k.length - y.k.length) || cmpStr(x.k, y.k);
      });
      return out.slice(0, n).map(function (x) { return englishItem(x.from, x.k); });
    });
  }

  function englishUrl(q) { return config.base + PAIR + '/#en=' + encodeURIComponent(q); }

  var ordparLookup = {
    englishLookup: englishLookup, englishSuggest: englishSuggest, englishSimilar: englishSimilar,
    englishItem: englishItem, enArticle: enArticle, enNorm: enNorm, enLetter: enLetter, enStems: enStems,
    loadEnglish: loadEnglish, englishUrl: englishUrl,
    equivSearch: EQUIV_SEARCH,
    config: config, configure: configure, setLoader: setLoader,
    fold: fold, bare: bare, accentMatch: accentMatch,
    letterKey: letterKey, shardKey: shardKey, suggestKey: suggestKey,
    tailKey: tailKey, remainderKey: remainderKey, snipKey: snipKey, rewrites: rewrites, RULES: RULES, useList: useList, formHits: formHits,
    caseDistance: caseDistance, bagDistance: bagDistance, charCounts: charCounts,
    guard: guard, suggestQuery: suggestQuery, distance: distance, letterLimit: letterLimit, sharedWords: sharedWords,
    loadShard: loadShard, loadHeadwords: loadHeadwords, loadTails: loadTails,
    loadTranslated: loadTranslated, loadRandom: loadRandom, loadSnippets: loadSnippets,
    currentSnippets: currentSnippets, rowFields: rowFields,
    loadedSnippets: loadedSnippets,
    nbDef: nbDef, nbRows: nbRows, rowView: rowView,
    isGloss: isGloss, glossMarks: glossMarks, writeGloss: writeGloss, appendGlossText: appendGlossText,
    GLOSS_CLASS: GLOSS_CLASS, SEP_CLASS: SEP_CLASS,
    lookup: lookup, suggest: suggest, similar: similar, formHg: formHg, headParts: headParts, headText: headText, homographOrder: homographOrder, resultOrder: resultOrder, rankSuggestions: rankSuggestions, mergeArticles: mergeArticles, suggestSections: suggestSections, headLine: headLine, typedLine: typedLine,
    randomHeadword: randomHeadword, randomEnglish: randomEnglish, enPool: enPool,
    shownOrder: shownOrder, firstShown: firstShown, drawnOrder: drawnOrder, levelSorted: levelSorted, levelOrder: levelOrder,
    articleUrl: articleUrl, searchUrl: searchUrl,
    pagePath: pagePath, pageFor: pageFor, address: address, searchAddress: searchAddress,
    pathWord: pathWord, loadLabels: loadLabels,
    MAX_QUERY: MAX_QUERY
  };


  var MISS_LINKS = {
    naob: ['results.naob', 'https://naob.no/s%C3%B8k/'],
    norskOrdbok: ['results.norskOrdbok', 'https://norsk-ordbok.no/nno/no/']
  };
  function missWhy(q) {
    var p = el('p', 'ordpar-note');
    var word = encodeURIComponent(String(q || '').trim());
    t('results.noneWhy').split(/(\{naob\}|\{norskOrdbok\})/).forEach(function (part) {
      var m = /^\{(naob|norskOrdbok)\}$/.exec(part);
      if (!m) { if (part) { p.appendChild(global.document.createTextNode(part)); } return; }
      var a = el('a', 'ordpar-miss-link', t(MISS_LINKS[m[1]][0]));
      a.href = MISS_LINKS[m[1]][1] + word;
      a.target = '_blank';
      a.rel = 'noopener nofollow';
      p.appendChild(a);
    });
    return p;
  }

  function t(key, vars) {
    var shell = global.ordparShell;
    var s = shell ? shell.t(key) : key;
    if (vars) {
      for (var k in vars) { s = s.split('{' + k + '}').join(String(vars[k])); }
    }
    return s;
  }
  function tn(key, n, vars) {
    var shell = global.ordparShell;
    return shell ? shell.tn(key, n, vars) : key;
  }

  function el(tag, cls, text) {
    var node = global.document.createElement(tag);
    if (cls) { node.className = cls; }
    if (text != null) { node.textContent = text; }
    return node;
  }

  function srOnly(text) {
    var node = el('span', 'ordpar-visually-hidden', text);
    node.setAttribute('data-nosnippet', '');
    return node;
  }

  function spaced(node) {
    var kids = node && node.childNodes, doc = global.document;
    if (!kids || !node.insertBefore || !doc || !doc.createTextNode) { return node; }
    for (var i = kids.length - 1; i > 0; i--) {
      if (kids[i].nodeType === 1 && kids[i - 1].nodeType === 1) {
        node.insertBefore(global.document.createTextNode('\n'), kids[i]);
      }
    }
    return node;
  }

  function posLabel(pos) {
    if (!pos) { return ''; }
    var S = global.ordparShell;
    if (S && S.posWords) { return S.posWords(pos); }
    var label = t('pos.' + pos);
    return label === 'pos.' + pos ? '' : label;
  }
  function posSpan(pos) {
    var S = global.ordparShell;
    if (S && S.posSpan) { return S.posSpan(pos); }
    var label = posLabel(pos);
    return label ? el('span', 'ordpar-pos', label) : null;
  }

  var ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
  function roman(n) { return ROMAN[n] || String(n); }

  function homograph(node, hg) {
    if (!hg) { return; }
    var mark = el('span', 'ordbok-homograph ordpar-hg', roman(hg));
    mark.setAttribute('aria-hidden', 'true');
    node.appendChild(mark);
    node.appendChild(srOnly(' ' + t('results.homograph', { n: hg })));
  }

  function headwordInto(node, a) {
    if (!a.word) { node.appendChild(global.document.createTextNode('#' + a.id)); return; }
    var h = headParts(a.word, a.hg, a.hgs);
    h.parts.forEach(function (p, i) {
      if (i) { node.appendChild(global.document.createTextNode(', ')); }
      node.appendChild(global.document.createTextNode(p.w));
      if (p.hg) { node.appendChild(global.document.createTextNode(' ')); homograph(node, p.hg); }
    });
    if (h.cut) { node.appendChild(global.document.createTextNode(' …')); }
  }

  function renumbered(a) {
    if (!a.word || String(a.word).indexOf(SEP) === -1) { return Promise.resolve(null); }
    var first = String(a.word).split(SEP)[0].replace(/ …$/, '');
    return Promise.resolve(loadShard(shardKey(fold(first)))).then(function (shard) {
      if (!shard || !shard.words || !Object.keys(shard.words).length) { return false; }
      return redrawFrom(a, shard.words[String(a.id)]);
    }).catch(function () { return false; });
  }

  function redrawFrom(a, w) {
    if (!w || typeof w[0] !== 'string') { return null; }
    var mine = String(a.word).split(SEP), theirs = w[0].split(SEP);
    if (mine.length !== theirs.length ||
        mine.slice().sort().join(SEP) !== theirs.slice().sort().join(SEP)) { return null; }
    var hg = Array.isArray(w[1]) ? 0 : (w[1] || 0), hgs = Array.isArray(w[1]) ? w[1] : null;
    if (w[0] === a.word && headText(w[0], hg, hgs) === headText(a.word, a.hg, a.hgs)) {
      return null;
    }
    return { id: a.id, word: w[0], hg: hg, hgs: hgs };
  }

  function articleItem(a) {
    var li = el('li', 'ordpar-hit');
    var link = el('a', 'ordpar-hit-link');
    headwordInto(link, a);
    link.href = articleUrl(a.id);
    link.lang = 'nb';
    li.appendChild(link);
    var pos = posSpan(a.pos);
    if (pos) { li.appendChild(pos); }
    if (a.label) {
      var S = global.ordparShell, nbl = a.labelNb && S && S.nbWords && S.nbWords();
      var fl = li.appendChild(el('span', 'ordpar-form-label', '(' + (nbl ? a.labelNb : a.label) + ')'));
      if (nbl) { fl.lang = 'nb'; }
    }
    if (!a.translated) { li.appendChild(el('span', 'ordpar-tag', t('tag.norwegianOnly'))); }
    return spaced(li);
  }

  function section(cls, heading) {
    var sec = el('section', cls);
    var h = el('h2', 'ordpar-section-title');
    h.textContent = heading;
    sec.appendChild(h);
    return sec;
  }

  function inflectedSection(form, also) {
    var sec = section('ordpar-inflected', '');
    var h = sec.firstChild;
    t(also ? 'results.inflectedAlso' : 'results.inflected').split('{q}').forEach(function (part, i) {
      if (i) {
        var w = el('i', 'ordpar-searched', form);
        w.lang = 'nb';
        h.appendChild(w);
      }
      if (part) { h.appendChild(global.document.createTextNode(part)); }
    });
    return sec;
  }

  function articleList(articles) {
    var ul = el('ul', 'ordpar-hits-list');
    articles.forEach(function (a) {
      var li = articleItem(a);
      recordOnOpen(li.firstChild, a);
      if (lemmaOf(a)) {
        var snip = el('span', 'ordpar-hit-snippet is-pending', '\u00a0');
        snip.setAttribute('data-snip', String(a.id));
        snip.lang = a.translated && !nbRows() ? TR : 'nb';
        li.appendChild(snip);
        spaced(li);
      }
      ul.appendChild(li);
    });
    return spaced(ul);
  }

  function lemmaOf(a) {
    var w = (a.word || '').split(SEP)[0].replace(/ …$/, '');
    return w;
  }

  function announce(root, text) {
    var live = root.querySelector('[data-ordpar-live]');
    if (live) { live.textContent = text; }
  }


  function extractArticle(page) {
    var s = /<div class="?ordbok[\s">]/.exec(page);
    var start = s ? s.index : -1;
    var f = start < 0 ? null : FOOT_TAG.exec(page.slice(start))
      || /<footer class="?ordpar-attr"?>/.exec(page.slice(start));
    var end = f ? start + f.index : -1;
    if (start < 0 || end < 0) { return null; }
    var cap = /<p class="?ordpar-caption"?>[\s\S]*?<\/p>/.exec(page.slice(0, start));
    var fe = page.indexOf('</footer>', end);
    var foot = page.slice(end, fe < 0 ? page.length : fe);
    var notice = /<p class="?ordpar-change"?>[\s\S]*?<\/p>/.exec(foot);
    var ttl = /<title>([\s\S]*?)<\/title>/.exec(page.slice(0, start));
    return { caption: cap ? cap[0] : '', fragment: page.slice(start, end).replace(/\s+$/, ''),
      notice: notice ? notice[0] : '', meta: pageMeta(page),
      title: ttl ? unescapeAttr(ttl[1]) : '' };
  }

  function pageMeta(page) {
    var tag = /<html\b[^>]*>/.exec(page);
    var attr = function (name) {
      var m = tag && new RegExp('\\s' + name + '="([^"]*)"').exec(tag[0]);
      return m ? unescapeAttr(m[1]) : null;
    };
    var snip = attr('data-snip');
    if (snip == null) {
      var d = /<meta name="description" content="([^"]*)">/.exec(page);
      snip = d ? unescapeAttr(d[1]) : '';
    }
    return { snip: snip, drop: attr('data-drop') };
  }

  function unescapeAttr(v) {
    return v.replace(/&(quot|#x27|#39|lt|gt|amp);/g, function (m, e) {
      return { quot: '"', '#x27': "'", '#39': "'", lt: '<', gt: '>', amp: '&' }[e];
    });
  }

  function withMeta(a, got) {
    if (!got || !got.meta) { return a; }
    var b = {};
    for (var k in a) { b[k] = a[k]; }
    b.snip = got.meta.snip;
    b.drop = got.meta.drop;
    return b;
  }

  function personalFields(a) {
    var f = { id: a.id, word: a.word || String(a.id), hg: a.hg || 0, pos: a.pos || '',
      translated: !!a.translated, snip: a.snip || '' };
    if (a.hgs) { f.hgs = a.hgs.slice(); f.hg = formHg([a.word, a.hgs], null); }
    if (a.drop != null) { f.drop = a.drop; }
    return f;
  }

  function scopeArticle(html, id, level) {
    level = level || 3;
    var p = 'r' + id + '-';
    var self = '/' + PAIR + '/' + id + '/#';
    html = html.replace(/<[a-zA-Z][^>]*>/g, function (tag) {
      return tag
        .replace(/(\s)(id|for|data-for|data-paradigm)=(?:"([^"]*)"|([^\s"'=<>`]+))/g, function (m, s, a, q, u) {
          return s + a + '="' + p + (q != null ? q : u) + '"';
        })
        .replace(/(\s)href=(?:"([^"]*)"|([^\s"'=<>`]+))/g, function (m, s, q, u) {
          var v = q != null ? q : u;
          return v.indexOf(self) === 0 ? s + 'href="#' + p + v.slice(self.length) + '"' : m;
        });
    });
    html = html.replace(/<h1 class=("?)ordpar-hw\1(?=[\s>])([^>]*)>([\s\S]*?)<\/h1>/, function (m, q, attrs, inner) {
      return '<h3 class="ordpar-hw"' + attrs + ' id="' + p + 'hw"'
        + (level !== 3 ? ' aria-level="' + level + '"' : '') + '>' + inner + '</h3>';
    });
    return html.replace(/<h3(?: lang=("?)en\1)?(?: aria-level=("?)\d\2)?>/g,
      '<h3 lang="en" aria-level="' + (level + 1) + '">');
  }


  var FOOT_CLASS = 'ordpar-card-foot';
  var FOOT_TAG = new RegExp('<footer class="?' + FOOT_CLASS + '"?>');
  var classTable = null;

  function classNames() {
    if (classTable) { return classTable; }
    classTable = (global.fetch ? global.fetch('/site/classmap.json', { credentials: 'omit' })
      : Promise.reject(new Error('no fetch')))
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; })
      .then(function (data) {
        var map = data && data.map;
        if (!map) { classTable = null; return null; }
        var back = Object.create(null);
        for (var k in map) { if (Object.prototype.hasOwnProperty.call(map, k)) { back[map[k]] = k; } }
        if (map[FOOT_CLASS]) { return back; }
        return back[FOOT_CLASS] ? map : null;
      });
    return classTable;
  }

  function ownClasses(page) {
    if (!page || FOOT_TAG.test(page)) { return Promise.resolve(page); }
    return classNames().then(function (table) {
      if (!table) { return page; }
      return page.replace(/<[a-zA-Z][^>]*>/g, function (tag) {
        return tag.replace(/(\sclass=)(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/, function (m, a, q, s, u) {
          var v = q != null ? q : s != null ? s : u;
          var w = v.split(/\s+/).map(function (x) { return table[x] || x; }).join(' ');
          return a + '"' + w + '"';
        });
      });
    });
  }

  var articleCache = Object.create(null);

  function fetchArticle(id) {
    if (articleCache[id]) { return articleCache[id]; }
    var p = (global.fetch ? global.fetch(articleUrl(id), { credentials: 'omit' })
      : Promise.reject(new Error('no fetch')))
      .then(function (r) { return r.ok ? r.text() : null; })
      .then(ownClasses)
      .then(function (text) { return text ? extractArticle(text) : null; })
      .catch(function () { return null; })
      .then(function (got) {
        if (!got) { delete articleCache[id]; }
        return got;
      });
    articleCache[id] = p;
    return p;
  }

  function absoluteUrl(id) {
    var loc = global.location;
    return (loc && loc.origin && loc.origin !== 'null' ? loc.origin : '') + articleUrl(id);
  }

  function resultControls(a) {
    var nav = global.navigator || {};
    var url = absoluteUrl(a.id);
    var title = a.word ? headText(a.word, a.hg, a.hgs) : String(a.id);
    var p = el('p', 'ordpar-result-controls');
    if (nav.clipboard && nav.clipboard.writeText) {
      var copy = el('button', 'ordpar-result-btn ordpar-result-copy', t('results.copyLink'));
      copy.type = 'button';
      var done = el('span', 'ordpar-result-copied ordpar-visually-hidden');
      done.setAttribute('role', 'status');
      var timer = null;
      copy.addEventListener('click', function () {
        nav.clipboard.writeText(url).then(function () {
          copy.textContent = t('results.copyDone');
          done.textContent = '';
          if (timer) { clearTimeout(timer); }
          timer = setTimeout(function () {
            done.textContent = t('results.copied');
            timer = setTimeout(function () { done.textContent = ''; }, 2500);
          }, 50);
        }, function () {  });
      });
      p.appendChild(copy);
      p.appendChild(done);
    }
    if (nav.share) {
      var share = el('button', 'ordpar-result-btn ordpar-result-share', t('results.share'));
      share.type = 'button';
      share.addEventListener('click', function () {
        nav.share({ title: title, url: url }).catch(function () {  });
      });
      p.appendChild(share);
    }
    if (global.ordparReport && global.ordparReport.mount) { global.ordparReport.mount(p, a.id); }
    if (global.ordparPersonal) {
      p.appendChild(global.ordparPersonal.heartButton(personalFields(a), 'ordpar-result-heart'));
    }
    return spaced(p);
  }

  function mountArticle(host, a, got, level) {
    a = withMeta(a, got);
    host.innerHTML = (got.caption ? got.caption + '\n' : '') + scopeArticle(got.fragment, a.id, level) + '\n';
    host.appendChild(resultControls(a));
    if (got.notice) { host.insertAdjacentHTML('beforeend', '\n' + got.notice); }
    if (global.ordparSenses && global.ordparSenses.sync) {
      try { global.ordparSenses.sync(host); } catch (e) {  }
    }
    if (global.ordparInflection && global.ordparInflection.mountAll) {
      try { global.ordparInflection.mountAll(host); } catch (e) {  }
    }
    if (typeof global.ordparDefs === 'function') {
      try { global.ordparDefs(); } catch (e) {  }
    }
    if (global.ordparInflection && global.ordparInflection.fit) {
      try { global.ordparInflection.fit(host); } catch (e) {  }
    }
  }

  function fullArticles(articles, seen) {
    var wrap = el('div', 'ordpar-results-full');
    var shown = [];
    articles.forEach(function (a) {
      if (seen[a.id]) { return; }
      seen[a.id] = 1;
      var art = el('article', 'ordpar-result');
      art.setAttribute('data-id', String(a.id));
      art.setAttribute('aria-labelledby', 'r' + a.id + '-hw');
      art.setAttribute('aria-busy', 'true');
      art.appendChild(el('p', 'ordpar-empty', a.word || ('#' + a.id)));
      wrap.appendChild(art);
      shown.push(fetchArticle(a.id).then(function (got) {
        art.removeAttribute('aria-busy');
        if (got) { art.ordparTitle = got.title || ''; mountArticle(art, a, got, 3); return withMeta(a, got); }
        art.removeAttribute('aria-labelledby');
        art.textContent = '';
        var ul = el('ul', 'ordpar-hits-list');
        ul.appendChild(articleItem(a));
        art.appendChild(ul);
        return null;
      }));
    });
    wrap.shown = Promise.all(shown);
    return spaced(wrap);
  }

  function listRows(articles, seen, opts) {
    var level = (opts && opts.level) || 3;
    var mark = !(opts && opts.mark === false);
    var asButton = !!(opts && opts.button);
    var wrap = el('div', 'ordpar-rows');
    var drawn = [];
    articles.forEach(function (a) {
      if (seen[a.id]) { return; }
      seen[a.id] = 1;
      drawn.push(a.id);
      var row = el(asButton ? 'div' : 'details', 'ordpar-row');
      row.setAttribute('data-id', String(a.id));
      var head = el('h' + level, 'ordpar-row-head');
      var btn = el(asButton ? 'button' : 'summary', 'ordpar-row-button');
      btn.id = 'r' + a.id + '-row';
      if (asButton) {
        btn.type = 'button';
        btn.setAttribute('aria-expanded', 'false');
        btn.setAttribute('aria-controls', 'r' + a.id + '-panel');
      }
      var line = el('span', 'ordpar-row-line');
      var word = el('span', 'ordpar-row-word');
      headwordInto(word, a);
      word.lang = 'nb';
      line.appendChild(word);
      if (mark && global.ordparPersonal) { line.appendChild(global.ordparPersonal.favMark(a.id)); }
      var pos = posSpan(a.pos);
      if (pos) { line.appendChild(pos); }
      if (!a.translated) { line.appendChild(el('span', 'ordpar-tag', t('tag.norwegianOnly'))); }
      btn.appendChild(el('span', 'ordpar-row-chevron'));
      btn.lastChild.setAttribute('aria-hidden', 'true');
      var text = asButton ? btn : btn.appendChild(head);
      text.appendChild(line);
      var snip = el('span', 'ordpar-row-snippet is-pending', '\u00a0');
      snip.setAttribute('data-snip', String(a.id));
      snip.lang = a.translated && !nbRows() ? TR : 'nb';
      text.appendChild(snip);
      spaced(line);
      spaced(text);
      spaced(btn);
      if (asButton) { head.appendChild(btn); }
      row.appendChild(asButton ? head : btn);
      var panel = el('div', 'ordpar-row-panel');
      panel.id = 'r' + a.id + '-panel';
      panel.setAttribute('role', 'region');
      panel.setAttribute('aria-labelledby', btn.id);
      if (asButton) { panel.hidden = true; }
      row.appendChild(panel);
      spaced(row);
      var loaded = false;
      var load = function () {
        if (loaded) { return; }
        loaded = true;
        panel.setAttribute('aria-busy', 'true');
        panel.textContent = '';
        panel.appendChild(el('p', 'ordpar-empty', t('results.loading')));
        fetchArticle(a.id).then(function (got) {
          panel.removeAttribute('aria-busy');
          if (got) {
            mountArticle(panel, a, got, level + 1);
            return;
          }
          loaded = false;
          panel.textContent = '';
          var ul = el('ul', 'ordpar-hits-list');
          ul.appendChild(articleItem(a));
          panel.appendChild(ul);
        });
      };
      if (asButton) {
        btn.addEventListener('click', function () {
          var open = btn.getAttribute('aria-expanded') !== 'true';
          btn.setAttribute('aria-expanded', open ? 'true' : 'false');
          row.classList.toggle('is-open', open);
          panel.hidden = !open;
          if (open) { load(); }
        });
      } else {
        btn.addEventListener('click', function () { if (!row.open) { load(); } });
        row.addEventListener('toggle', function () { if (row.open) { load(); } });
      }
      wrap.appendChild(row);
    });
    var ahead = global.ordparAhead;
    if (ahead && ahead.mode && ahead.mode() === 'page') {
      drawn.forEach(function (id) { ahead.queue('a' + id, function () { return fetchArticle(id); }); });
    }
    return spaced(wrap);
  }

  function dropRule(drop, snip) {
    return drop ? drop : (snip ? String(snip).split(' · ')[0] : '');
  }

  function recordSearch(q, res, shownP, t) {
    var P = global.ordparPersonal;
    if (!P || !P.recordSearch || !res || !res.count) { return Promise.resolve(); }
    if (t == null) { t = Date.now(); }
    var ids = Object.create(null), n = 0, one = null;
    res.heads.forEach(function (grp) {
      grp.articles.forEach(function (a) { if (!ids[a.id]) { ids[a.id] = 1; n++; one = a; } });
    });
    if (!n) { P.recordSearch({ q: q, n: 0 }, t); return Promise.resolve(); }
    if (n > 1) { P.recordSearch({ q: q, n: n }, t); return Promise.resolve(); }
    var write = function (text) {
      P.recordSearch({ q: q, n: 1, word: one.word || String(one.id), hg: one.hg || 0,
        pos: one.pos || '', translated: !!one.translated, text: text || '' }, t);
    };
    write('');
    if (!one.translated) { return Promise.resolve(); }
    var fromSnip = function () {
      var w = lemmaOf(one);
      if (!w) { return; }
      return loadSnippets(snipKey(fold(w))).then(function (snips) {
        var id = String(one.id);
        var drop = snips && snips._d && Object.prototype.hasOwnProperty.call(snips._d, id)
          ? snips._d[id] : null;
        var text = dropRule(drop, snips && snips[id]);
        if (text) { write(text); }
      }, function () {  });
    };
    if (!shownP) { return Promise.resolve(fromSnip()); }
    return shownP.then(function (lists) {
      var hit = null;
      [].concat.apply([], lists || []).forEach(function (b) { if (b && b.id === one.id) { hit = b; } });
      if (hit) { var text = dropRule(hit.drop, hit.snip); if (text) { write(text); } return; }
      return fromSnip();
    }, fromSnip);
  }

  function recordOpened(a) {
    var P = global.ordparPersonal;
    var w = lemmaOf(a);
    if (!P || !P.recordSearch || !w) { return Promise.resolve(); }
    var t = Date.now();
    P.recordSearch({ q: w, n: 1, word: a.word || String(a.id), hg: a.hg || 0, pos: a.pos || '',
      translated: !!a.translated, text: '' }, t);
    return lookup(w).then(function (res) {
      var found = res && res.heads.some(function (grp) {
        return grp.articles.some(function (b) { return b.id === a.id; });
      });
      if (!found) { res = { count: 1, heads: [{ form: w, articles: [a] }], forms: [] }; }
      return recordSearch(w, res, null, t);
    }).catch(function () {  });
  }

  var OPEN_WAIT = 1200;
  function recordOnOpen(link, a) {
    link.addEventListener('click', function (ev) {
      var done = recordOpened(a);
      if (ev.defaultPrevented || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey
          || ev.altKey || !global.location) { return; }
      ev.preventDefault();
      var gone = false;
      var go = function () { if (!gone) { gone = true; global.location.href = link.href; } };
      done.then(go, go);
      setTimeout(go, OPEN_WAIT);
    });
    link.addEventListener('auxclick', function (ev) { if (ev.button === 1) { recordOpened(a); } });
  }

  function fillSnippets(wrap, snips, last) {
    var spans = wrap.querySelectorAll('[data-snip].is-pending');
    var nb = nbRows();
    if (nb) { snips = rowView(snips); }
    for (var i = 0; i < spans.length; i++) {
      var id = spans[i].getAttribute('data-snip');
      var text = snips && snips[id];
      if (text) {
        writeGloss(spans[i], text, isGloss(snips, id), glossMarks(snips, id));
        if (nb) { spans[i].lang = 'nb'; }
        spans[i].classList.remove('is-pending');
      } else if (last) {
        spans[i].parentNode.removeChild(spans[i]);
      }
    }
  }

  function resultsHeading(count) {
    var h = el('h2', 'ordpar-section-title ordpar-dict-title');
    h.appendChild(el('span', 'ordpar-dict-name', t('results.dictionary')));
    var badge = el('span', 'ordpar-count');
    var n = el('span', null, String(count));
    n.setAttribute('aria-hidden', 'true');
    badge.appendChild(n);
    badge.appendChild(srOnly(' ' + tn('results.count', count)));
    h.appendChild(badge);
    return spaced(h);
  }

  function listMode() {
    var shell = global.ordparShell;
    var v = shell && shell.getSetting ? shell.getSetting('listview') : 'forms';
    return v === 'on' || v === 'off' || v === 'multi' ? v : 'forms';
  }

  function useList(mode, n, f) {
    if (mode === 'on') { return true; }
    if (mode === 'multi') { return n > 1; }
    if (mode === 'forms') { return n > 1 || (n === 1 && (f || 0) > 0); }
    return false;
  }

  function formHits(res) {
    var f = 0;
    ((res && res.forms) || []).forEach(function (grp) { f += (grp.articles || []).length; });
    return f;
  }

  var last = null;
  var watching = false;
  function watchSetting() {
    var shell = global.ordparShell;
    if (watching || !shell || !shell.onChange) { return; }
    watching = true;
    shell.onChange(function (key) {
      var layer = ['nbonly', 'nbequiv', 'nbrows', 'nbhover', 'labels'].indexOf(key) !== -1;
      if (last && !last.en && (layer || listMode() !== last.mode || levelOrder() !== last.level)) {
        render(last.root, last.query, { typed: last.typed });
      }
    });
  }

  function pageHeading(root, q, en) {
    if (!root || !root.querySelector || !root.insertBefore) { return; }
    var h = root.querySelector('[data-ordpar-h1]');
    if (!h) {
      h = el('h1', 'ordpar-visually-hidden');
      h.setAttribute('data-ordpar-h1', '');
      root.insertBefore(h, root.firstChild);
    }
    q = String(q || '').trim();
    var s = el('span');
    s.setAttribute('data-nosnippet', '');
    if (!q) { s.textContent = t('site.name') + ': ' + t('site.tagline'); }
    else {
      t('results.heading').split('{q}').forEach(function (part, i) {
        if (i) { s.appendChild(el('span', null, q)).lang = en ? TR : 'nb'; }
        if (part) { s.appendChild(global.document.createTextNode(part)); }
      });
    }
    h.textContent = '';
    h.appendChild(s);
  }

  function searchingLine() { return el('p', 'ordpar-empty', t('results.searching')); }

  function searching(root, query, en) {
    if (!root || !guard(query).ok) { return; }
    var results = root.querySelector('[data-ordpar-results]') || root;
    last = { root: root, query: query, mode: listMode(), level: levelOrder() };
    watchSetting();
    results.textContent = '';
    pageHeading(root, query, !!en);
    results.appendChild(searchingLine());
    idle(root, false);
  }

  function idle(root, on) {
    if (root && root.classList) { root.classList.toggle('ordpar-idle', !!on); }
  }

  function render(root, query, opts) {
    if (opts && opts.en) { return renderEnglish(root, query, opts); }
    var record = !!(opts && opts.record);
    var typed = opts && opts.typed != null && fold(opts.typed) === fold(query) ? opts.typed : null;
    var results = root.querySelector('[data-ordpar-results]') || root;
    var mode = listMode();
    var byLevel = levelOrder();
    var list = false;
    last = { root: root, query: query, mode: mode, level: byLevel, typed: typed };
    watchSetting();
    var mine = last;
    results.textContent = '';
    pageHeading(root, query);
    var g = guard(query);
    idle(root, !g.ok && g.reason === 'empty');
    if (!g.ok) {
      if (g.reason !== 'empty') {
        results.appendChild(el('p', 'ordpar-empty', t('search.' + g.reason)));
        announce(root, t('search.' + g.reason));
      }
      return Promise.resolve(null);
    }
    results.appendChild(searchingLine());
    return lookup(g.query, typed).then(function (res) {
      if (mine !== last) { return res; }
      results.textContent = '';
      var seen = Object.create(null);
      var shown = null;
      if (res.count) {
        var hits = el('section', 'ordpar-hits');
        hits.appendChild(resultsHeading(res.count));
        var order = shownOrder(res), all = order.all, drawn = drawnOrder(res, byLevel);
        var done = drawn.done, todo = drawn.todo;
        var ids = Object.create(null), n = 0;
        all.forEach(function (a) { if (!ids[a.id]) { ids[a.id] = 1; n++; } });
        list = useList(mode, n, formHits(res));
        if (list) {
          if (all.length) { hits.appendChild(listRows(done.concat(todo), seen)); }
        } else {
          var full = [];
          if (done.length) { full.push(hits.appendChild(fullArticles(done, seen))); }
          if (todo.length) {
            if (done.length) { hits.appendChild(el('p', 'ordpar-untr-head', t('results.untranslated'))); }
            full.push(hits.appendChild(fullArticles(todo, seen)));
          }
          shown = Promise.all(full.map(function (w) { return w.shown; }));
          if (n === 1) {
            shown.then(function () {
              var art = hits.querySelector('.ordpar-result');
              if (mine === last && art && art.ordparTitle) { global.document.title = art.ordparTitle; }
            });
          }
        }
        results.appendChild(spaced(hits));
      }
      var above = res.heads.some(function (grp) { return grp.articles.length; });
      drawnOrder(res, byLevel).forms.forEach(function (grp, i) {
        var sec = inflectedSection(grp.form, above || i > 0);
        sec.appendChild(articleList(grp.articles));
        results.appendChild(spaced(sec));
      });
      spaced(results);
      var keys = [];
      var addKey = function (k) { if (keys.indexOf(k) === -1) { keys.push(k); } };
      if (list && res.heads.some(function (grp) { return grp.articles.length; })) {
        addKey(snipKey(fold(g.query)));
      }
      res.forms.forEach(function (grp) {
        grp.articles.forEach(function (a) { var w = lemmaOf(a); if (w) { addKey(snipKey(fold(w))); } });
      });
      Promise.all(keys.map(function (k) {
        return loadSnippets(k).then(function (snips) {
          if (mine === last) { fillSnippets(results, snips, false); }
        });
      })).then(function () {
        if (mine === last) { fillSnippets(results, null, true); }
      });
      pageTitle(res).then(function (pt) {
        if (mine !== last || !pt) { return; }
        if (pt.title) { global.document.title = pt.title; return; }
        if (list) {
          fetchArticle(pt.one).then(function (got) {
            if (mine === last && got && got.title) { global.document.title = got.title; }
          });
        }
      });
      if (record) { recordSearch(g.query, res, shown); }
      if (!res.count) {
        var miss = el('section', 'ordpar-miss');
        miss.appendChild(el('h2', 'ordpar-section-title', t('results.none', { q: g.query })));
        miss.appendChild(missWhy(g.query));
        results.appendChild(spaced(miss));
        spaced(results);
        announce(root, t('results.liveNone', { q: g.query }));
      } else {
        announce(root, tn('results.liveHits', res.count, { q: g.query }));
      }
      var showing = res.count || res.forms.some(function (grp) { return grp.articles.length; });
      var whole = showing && shown ? shown.then(null, function () { return null; }) : null;
      return Promise.all([similar(g.query, showing ? SIMILAR_POOL : null), whole]).then(function (both) {
        var words = both[0];
        if (mine !== last) { return res; }
        var rows = !res.count && canDrawRows();
        if (showing) { words = dropRepeats(words, res, pageSpellings(results)); }
        if (!rows) { words = words.filter(function (s) { return s.count !== 0; }); }
        if (showing) { words = words.slice(0, config.similarCount); }
        if (words.length) {
          var sec = section('ordpar-similar', t('results.similar'));
          var ul = el('ul', 'ordpar-similar-list' + (rows ? ' ordpar-similar-rows' : ''));
          words.forEach(function (s, i) {
            var li = el('li');
            var a = rows ? similarRow(s) : el('a', null, s.word);
            a.href = s.page ? s.page + '#q=' + encodeURIComponent(s.word) : searchUrl(s.word);
            if (!rows) { a.lang = 'nb'; }
            ul.appendChild(li).appendChild(a);
          });
          sec.appendChild(spaced(ul));
          results.appendChild(spaced(sec));
          spaced(results);
        }
        return res;
      });
    });
  }

  var SIMILAR_POOL = 30;

  function dropRepeats(words, res, spell) {
    var on = Object.create(null), arts = [];
    (res.heads || []).concat(res.forms || []).forEach(function (grp) {
      grp.articles.forEach(function (a) { if (!on[a.id]) { on[a.id] = 1; arts.push(a); } });
    });
    if (!arts.length) { return words; }
    return words.filter(function (s) {
      var sh = shards[shardKey(fold(s.word))];
      var ids = sh && sh.heads && sh.heads[s.word];
      if (ids && ids.length) { return !ids.every(function (id) { return on[id]; }); }
      if (!s.count) { return true; }
      var carriers = 0;
      arts.forEach(function (a) {
        var forms = String(a.word || '').replace(/ …$/, '').split(SEP);
        if (spell && spell[a.id]) { forms = forms.concat(spell[a.id]); }
        if (forms.indexOf(s.word) !== -1) { carriers++; }
      });
      return carriers < s.count;
    });
  }

  function pageSpellings(root) {
    var out = Object.create(null);
    Array.prototype.forEach.call(root.querySelectorAll('.ordpar-result[data-id]'), function (art) {
      var list = [];
      Array.prototype.forEach.call(art.querySelectorAll('.ordpar-hw .ordbok-lemma'), function (l) {
        var w = l.textContent.replace(/^[\s,]+|[\s,]+$/g, '');
        if (w) { list.push(w); }
      });
      out[art.getAttribute('data-id')] = list;
    });
    return out;
  }


  function renderEnglish(root, query, opts) {
    var record = !!(opts && opts.record);
    var results = root.querySelector('[data-ordpar-results]') || root;
    last = { root: root, query: query, mode: listMode(), en: true };
    watchSetting();
    var mine = last;
    results.textContent = '';
    pageHeading(root, query, true);
    var g = guard(query);
    idle(root, !g.ok && g.reason === 'empty');
    if (!g.ok) {
      if (g.reason !== 'empty') {
        results.appendChild(el('p', 'ordpar-empty', t('search.' + g.reason)));
        announce(root, t('search.' + g.reason));
      }
      return Promise.resolve(null);
    }
    results.appendChild(searchingLine());
    return englishLookup(g.query).then(function (res) {
      if (mine !== last) { return res; }
      results.textContent = '';
      var on = Object.create(null);
      var arts = res.matches.map(function (m) { on[m.id] = 1; return m.article; });
      if (res.count) {
        var hits = el('section', 'ordpar-hits ordpar-hits-en');
        hits.appendChild(resultsHeading(res.count));
        if (res.count === 1) {
          var full = hits.appendChild(fullArticles(arts, Object.create(null)));
          full.shown.then(function () {
            var art = hits.querySelector('.ordpar-result');
            if (mine === last && art && art.ordparTitle) { global.document.title = art.ordparTitle; }
          });
        } else {
          var wrap = hits.appendChild(listRows(arts, Object.create(null)));
          wrap.classList.add('ordpar-rows-en');
          res.matches.forEach(function (m) {
            var snip = wrap.querySelector('[data-snip="' + m.id + '"]');
            if (!snip) { return; }
            snip.textContent = '';
            snip.lang = TR;
            snip.classList.remove('is-pending');
            englishGloss(snip, m.article.units, m.spans, m.article.marks);
          });
        }
        results.appendChild(spaced(hits));
        announce(root, tn('results.liveHits', res.count, { q: g.query }));
        if (record) { recordEnglish(g.query, res); }
      } else {
        var miss = results.appendChild(el('section', 'ordpar-miss ordpar-miss-en'));
        miss.appendChild(el('h2', 'ordpar-section-title', t('results.noneEn', { q: g.query })));
        miss.appendChild(el('p', 'ordpar-note', t('results.noneEnWhy')));
        spaced(miss);
        announce(root, t('results.liveNone', { q: g.query }));
      }
      return englishSimilar(g.query, null, on).then(function (items) {
        if (mine !== last) { return res; }
        if (items.length) {
          var S = global.ordparShell;
          var rows = !res.count && !!(S && S.englishRow);
          var sec = section('ordpar-similar ordpar-similar-en', t('results.similarEn'));
          var ul = el('ul', 'ordpar-similar-list' + (rows ? ' ordpar-similar-rows' : ''));
          var drawn = [];
          items.forEach(function (it, i) {
            var li = el('li');
            var a = rows ? S.englishRow('a', it, 'ordpar-similar-row') : el('a', null, it.word);
            if (!rows) { a.lang = TR; }
            a.href = englishUrl(it.word);
            ul.appendChild(li).appendChild(a);
            if (rows) { drawn.push(a); }
          });
          sec.appendChild(spaced(ul));
          results.appendChild(spaced(sec));
          spaced(results);
          drawn.forEach(function (a) { if (a.ordparFit) { a.ordparFit(); } });
        }
        return res;
      });
    });
  }

  function englishGloss(node, units, spans, marks) {
    var doc = node.ownerDocument;
    (units || []).forEach(function (u, i) {
      u = String(u);
      if (i) {
        var sep = doc.createElement('span');
        sep.className = SEP_CLASS;
        sep.appendChild(doc.createTextNode(' \u00b7 '));
        node.appendChild(sep);
      }
      var hs = (spans || []).filter(function (s) { return s[0] === i + 1; })
        .sort(function (a, b) { return a[1] - b[1]; });
      var hits = [], at = 0;
      hs.forEach(function (s) {
        if (s[1] < at) { return; }
        var e = Math.min(s[2], u.length);
        if (e > s[1]) { hits.push([s[1], e]); }
        at = s[2];
      });
      var ms = enMentions(marks, i + 1, u.length);
      var cuts = [0, u.length];
      hits.concat(ms).forEach(function (r) { cuts.push(r[0], r[1]); });
      cuts = cuts.filter(function (c, j) { return cuts.indexOf(c) === j; })
        .sort(function (a, b) { return a - b; });
      var hitNo = -1, hitNode = null, em = null;
      for (var j = 0; j + 1 < cuts.length; j++) {
        var a = cuts[j], b = cuts[j + 1];
        if (b <= a) { continue; }
        var h = -1, inM = false, k;
        for (k = 0; k < hits.length; k++) { if (hits[k][0] <= a && b <= hits[k][1]) { h = k; break; } }
        for (k = 0; k < ms.length; k++) { if (ms[k][0] <= a && b <= ms[k][1]) { inM = true; break; } }
        if (h !== hitNo) {
          hitNo = h;
          em = null;
          hitNode = null;
          if (h >= 0) {
            hitNode = doc.createElement('span');
            hitNode.className = 'ordpar-en-hit';
            node.appendChild(hitNode);
          }
        }
        var parent = hitNode || node;
        if (!inM) { em = null; parent.appendChild(doc.createTextNode(u.slice(a, b))); continue; }
        if (!em) {
          em = doc.createElement('em');
          em.lang = 'nb';
          parent.appendChild(em);
        }
        em.appendChild(doc.createTextNode(u.slice(a, b)));
      }
    });
  }

  function enMentions(marks, n, len) {
    var q = marks && Object.prototype.hasOwnProperty.call(marks, String(n)) ? String(marks[String(n)] || '') : '';
    var out = [];
    q.split(' ').forEach(function (tok) {
      var m = /^m(\d+)-(\d+)$/.exec(tok);
      if (!m) { return; }
      var s = +m[1], e = Math.min(+m[2], len);
      if (e > s) { out.push([s, e]); }
    });
    return out.sort(function (x, y) { return x[0] - y[0]; });
  }

  function recordEnglish(q, res) {
    var P = global.ordparPersonal;
    if (!P || !P.recordSearch || !res || !res.count) { return; }
    P.recordSearch({ q: q, n: res.count, en: true }, Date.now());
  }

  function canDrawRows() {
    var S = global.ordparShell;
    return !!(S && S.searchRowMain && S.searchRowSide && S.fillSearchRow && S.similarArticles);
  }

  function similarRow(s) {
    var S = global.ordparShell;
    var a = el('a', 'ordpar-option ordpar-similar-row');
    if (s.count === 0) { return formRow(a, s.word); }
    if (s.count == null) {
      var held = a.appendChild(S.searchRowMain({ q: s.word, n: 0 }));
      lookup(s.word).then(function (res) {
        var ids = Object.create(null), n = 0, one = null;
        ((res && res.heads) || []).forEach(function (grp) {
          grp.articles.forEach(function (x) { if (!ids[x.id]) { ids[x.id] = 1; n++; one = x; } });
        });
        if (!n) { return; }
        var e = n > 1 ? { q: s.word, n: n } : { q: s.word, n: 1, word: one.word || String(one.id),
          hg: one.hg || 0, pos: one.pos || '', translated: !!one.translated, text: '' };
        a.replaceChild(S.searchRowMain(e), held);
        if (n === 1 && e.translated) { a.classList.add('is-translated'); }
        spaced(a);
        S.fillSearchRow(a.appendChild(S.searchRowSide(e)), e);
        spaced(a);
      });
      return a;
    }
    var e = s.count > 1 ? { q: s.word, n: s.count }
      : { q: s.word, n: 1, word: s.word, hg: 0, pos: s.pos || '', translated: !!s.translated, text: '' };
    if (s.translated) { a.classList.add('is-translated'); }
    a.appendChild(S.searchRowMain(e));
    S.fillSearchRow(a.appendChild(S.searchRowSide(e)), e, null, S.similarArticles);
    spaced(a);
    return a;
  }

  function formRow(a, word) {
    var S = global.ordparShell;
    a.classList.add('ordpar-similar-form');
    a.appendChild(S.searchRowMain({ q: word, n: 0 }));
    var side = a.appendChild(el('span', 'ordpar-option-side'));
    spaced(a);
    var text = side.appendChild(el('span', 'ordpar-option-gloss is-pending', '\u00a0'));
    lookup(word).then(function (res) {
      var heads = S.formHeads((res && res.forms) || []);
      if (!heads.length) { side.removeChild(text); return; }
      text.textContent = '';
      S.formOf(text, heads);
      text.classList.remove('is-pending');
    }, function () { side.removeChild(text); });
    return a;
  }

  function wireRandom(root) {
    var buttons = (root || global.document).querySelectorAll('[data-ordpar-random]');
    Array.prototype.forEach.call(buttons, function (btn) {
      btn.addEventListener('click', function () {
        btn.disabled = true;
        var S = global.ordparShell;
        var en = randomEnglishOn();
        var pending = btn.ordparDraw;
        btn.ordparDraw = null;
        btn.ordparDrawGen = (btn.ordparDrawGen || 0) + 1;
        var draw = function () { return en ? randomEnglish() : randomHeadword(); };
        (pending && pending.en === en
          ? pending.word.then(function (w) { return w == null ? draw() : w; }, draw)
          : draw()).then(function (w) {
          btn.disabled = false;
          if (w == null) { return; }
          if (en) {
            if (S && S.search && S.search(w, { random: true, en: true })) {
              if (global.scrollTo) { global.scrollTo(0, 0); }
              return;
            }
            global.location.href = englishUrl(w) + DRAWN_MARK;
            return;
          }
          if (typeof w === 'number') { global.location.href = articleUrl(w); return; }
          if (S && S.search && S.search(w, { random: true })) {
            if (global.scrollTo) { global.scrollTo(0, 0); }
            return;
          }
          searchAddress(w, true).then(function (href) { global.location.href = href; });
        });
      });
    });
  }

  function randomEnglishOn() {
    var S = global.ordparShell;
    return !!(S && S.direction && S.direction() === 'en') && !(S.equivHidden && S.equivHidden());
  }

  function drawAhead(btn) {
    var en = randomEnglishOn(), d = btn.ordparDraw;
    if (!d || d.en !== en) {
      d = btn.ordparDraw = { en: en, word: (en ? randomEnglish() : randomHeadword()) };
    }
    return d.word.then(function (w) {
      if (w == null && btn.ordparDraw === d) { btn.ordparDraw = null; }
      return { w: w, en: en };
    }, function () {
      if (btn.ordparDraw === d) { btn.ordparDraw = null; }
      return { w: null, en: en };
    });
  }

  var DRAWN_MARK = '&random';

  function hashQuery(hash) {
    var m = /(?:^#|&)q=([^&]*)/.exec(hash || '');
    return m ? m[1] : null;
  }

  function hashEnglish(hash) {
    if (!EQUIV_SEARCH) { return null; }
    var m = /(?:^#|&)en=([^&]*)/.exec(hash || '');
    return m ? m[1] : null;
  }

  function decodeRaw(raw) {
    raw = raw.replace(/\+/g, ' ');
    try { return decodeURIComponent(raw); } catch (e) { return raw; }
  }

  var wiredLinks = false;
  var ordparSearch = {
    render: render,
    searching: searching,
    extractArticle: extractArticle, scopeArticle: scopeArticle, roman: roman, pageMeta: pageMeta,
    fetchArticle: fetchArticle,
    withMeta: withMeta, personalFields: personalFields, headwordInto: headwordInto, redrawFrom: redrawFrom,
    renumbered: renumbered,
    listRows: listRows,
    recordSearch: recordSearch, recordOpened: recordOpened, recordOnOpen: recordOnOpen,
    wireRandom: wireRandom,
    drawAhead: drawAhead, randomEnglishOn: randomEnglishOn,
    englishGloss: englishGloss,
    queryFromLocation: function () {
      var loc = global.location;
      if (!loc) { return ''; }
      var raw = hashQuery(loc.hash);
      if (raw == null) {
        var m = /[?&]q=([^&#]*)/.exec(loc.search || '');
        if (!m) { return ''; }
        raw = m[1];
      }
      raw = raw.replace(/\+/g, ' ');
      try { return decodeURIComponent(raw); } catch (e) { return raw; }
    },
    englishFromLocation: function () {
      var loc = global.location;
      var raw = loc ? hashEnglish(loc.hash) : null;
      return raw == null ? '' : decodeRaw(raw);
    },
    addressEnglish: function () {
      var st = null;
      try { st = global.history && global.history.state; } catch (e) { st = null; }
      if (st && typeof st.q === 'string') { return !!st.en; }
      return !!(global.location && hashEnglish(global.location.hash) != null);
    },
    englishUrl: englishUrl,
    DRAWN_MARK: DRAWN_MARK,
    hashQuery: hashQuery, hashEnglish: hashEnglish,
    takeDrawn: function () {
      var loc = global.location, h = global.history;
      if (!loc) { return false; }
      var hash = loc.hash || '';
      var at = hash.indexOf(DRAWN_MARK);
      var en = hashQuery(hash) == null && hashEnglish(hash) != null;
      if ((hashQuery(hash) != null || en) && at > 0
          && (at + DRAWN_MARK.length === hash.length || hash.charAt(at + DRAWN_MARK.length) === '&')) {
        var q = en ? ordparSearch.englishFromLocation() : ordparSearch.queryFromLocation();
        var rest = hash.slice(0, at) + hash.slice(at + DRAWN_MARK.length);
        try {
          if (h && h.replaceState) {
            h.replaceState(en ? { q: q, random: true, en: true } : { q: q, random: true }, '', loc.pathname + loc.search + rest);
          }
        } catch (e) {  }
        return true;
      }
      try { return !!(h && h.state && h.state.random); } catch (e) { return false; }
    },
    wireFragmentLinks: function (onSearch) {
      var doc = global.document, loc = global.location;
      if (!doc || !loc || wiredLinks) { return; }
      wiredLinks = true;
      doc.addEventListener('click', function (e) {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) { return; }
        var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
        if (!a || a.target || a.hasAttribute('download')) { return; }
        var url;
        try { url = new global.URL(a.href, loc.href); } catch (err) { return; }
        var raw = url.search ? null : hashQuery(url.hash), en = false;
        if (raw == null && !url.search) { raw = hashEnglish(url.hash); en = raw != null; }
        if (url.origin !== loc.origin || raw == null) { return; }
        if (url.pathname !== loc.pathname && url.pathname !== config.base + PAIR + '/'
            && !pathWord(url.pathname)) { return; }
        e.preventDefault();
        var q = decodeRaw(raw);
        onSearch(q.trim(), en ? { en: true } : undefined);
      });
    },
    fragmentAddress: function () {
      var loc = global.location, h = global.history;
      if (!loc || !h || !h.replaceState || !/[?&]q=/.test(loc.search || '')) { return false; }
      var q = ordparSearch.queryFromLocation();
      var rest = (loc.search || '').slice(1).split('&').filter(function (kv) {
        return kv && kv.split('=')[0] !== 'q';
      }).join('&');
      try {
        h.replaceState(h.state, '', loc.pathname + (rest ? '?' + rest : '')
          + (q ? '#q=' + encodeURIComponent(q) : ''));
        return true;
      } catch (e) { return false; }
    },
    addressQuery: function () {
      var st = null;
      try { st = global.history && global.history.state; } catch (e) { st = null; }
      if (st && typeof st.q === 'string') { return st.q; }
      return ordparSearch.queryFromLocation() || ordparSearch.englishFromLocation()
        || pathWord(global.location && global.location.pathname) || '';
    },
    cameByHistory: cameByHistory,
    answerInPlace: answerInPlace,
    wordPage: wordPage
  };

  function cameByHistory() {
    try {
      var nav = global.performance.getEntriesByType('navigation')[0];
      return !!nav && nav.type === 'back_forward';
    } catch (e) { return false; }
  }

  function answerInPlace(main) {
    var d = global.document, h = global.history;
    var start = { path: global.location.pathname, title: d.title };
    var show = function (q, record, en) {
      d.title = q + ' — ' + t('site.name');
      var box = d.getElementById('ordpar-q');
      if (box && box.value !== q) { box.value = q; }
      var S = global.ordparShell;
      if (S && S.setDirection) { S.setDirection(en ? 'en' : 'nb', { quiet: true }); }
      return render(main, q, { record: record, en: !!en });
    };
    var seq = 0, loading = 0;
    var go = function (q, how) {
      var drawn = !!(how && how.random), en = !!(how && how.en), mine = ++seq;
      loading = mine;
      d.title = q + ' — ' + t('site.name');
      var box = d.getElementById('ordpar-q');
      if (box && box.value !== q) { box.value = q; }
      searching(main, q, en);
      return (en ? Promise.resolve(englishUrl(q)) : address(q)).then(function (url) {
        if (mine !== seq) { return null; }
        loading = 0;
        var state = drawn ? (en ? { q: q, random: true, en: true } : { q: q, random: true })
          : en ? { q: q, search: true, en: true } : { q: q, search: true };
        try { h.pushState(state, '', url); } catch (e) {  }
        return show(q, !drawn, en);
      });
    };
    var S = global.ordparShell;
    if (S && S.setSearchHandler) { S.setSearchHandler(go); }
    ordparSearch.wireFragmentLinks(function (q, how) { if (global.scrollTo) { global.scrollTo(0, 0); } go(q, how); });
    global.addEventListener('popstate', function () {
      var cut = !!loading;
      seq++; loading = 0;
      var q = ordparSearch.addressQuery();
      if (!q) {
        if (cut) { render(main, q, { record: false }); }
        return;
      }
      var st = null;
      try { st = h.state; } catch (e) { st = null; }
      if (global.location.pathname === start.path && !(st && (st.search || st.en))) {
        render(main, q, { record: false });
        d.title = start.title;
        return;
      }
      show(q, false, ordparSearch.addressEnglish());
    });
    return go;
  }

  function wordPage(main, word) {
    var d = global.document;
    main = main || d.getElementById('ordpar-main');
    if (!main) { return Promise.resolve(null); }
    word = word || main.getAttribute('data-ordpar-word') || pathWord(global.location.pathname) || '';
    var S = global.ordparShell;
    return Promise.resolve(S && S.ready).then(function () {
      var h = global.history, loc = global.location, q = word, record = false;
      var title = main.querySelector('.ordpar-word-title');
      var typed = title ? title.textContent : null;
      var hash = loc.hash || '';
      var drawn = ordparSearch.takeDrawn();
      var asked = ordparSearch.queryFromLocation();
      if (hashQuery(hash) != null) {
        if (asked && fold(asked) === fold(word)) {
          q = asked;
          typed = null;
          record = !drawn && !cameByHistory();
        }
        try {
          h.replaceState(drawn ? { q: q, random: true } : (record ? { q: q, search: true } : null),
            '', loc.pathname + loc.search);
        } catch (e) {  }
      } else {
        var st = null;
        try { st = h.state; } catch (e) { st = null; }
        if (st && typeof st.q === 'string' && fold(st.q) === fold(word)) {
          q = st.q;
          typed = null;
          record = !!st.search && !st.random && !cameByHistory();
        }
      }
      var box = d.getElementById('ordpar-q');
      if (box && !box.value) { box.value = q; }
      answerInPlace(main);
      return render(main, q, { record: record, typed: typed });
    });
  }

  (function () {
    var d = global.document;
    if (!d || !d.addEventListener) { return; }
    var go = function () {
      var m = d.querySelector('main[data-ordpar-word]');
      if (m) { wordPage(m); }
    };
    if (d.readyState === 'complete') { setTimeout(go, 0); } else { d.addEventListener('DOMContentLoaded', go); }
  }());

  global.ordparLookup = ordparLookup;
  global.ordparSearch = ordparSearch;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ordparLookup: ordparLookup, ordparSearch: ordparSearch };
  }
}(typeof globalThis !== 'undefined' ? globalThis : this));
