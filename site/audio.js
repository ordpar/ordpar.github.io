(function (global) {
  'use strict';

  var doc = global.document;
  if (!doc) { return; }
  var WORKER = 'https://ordpar-audio.ordpar.workers.dev/';
  var NAMES = '/audio/';
  var NAMES_ORDER = '/audio/o/';
  var FILES = 'https://ordpar-files.ordpar.workers.dev';
  var SITE = 'https://ordpar.no';
  var NAMES_HASH = ["40dd62a4f4","5d247e9db3","f9d326a44a","441bfa1494","9a453007ab","79eb5bae2d","6cd2a255ea","a095706fd8","e607b7eda9","93f6b51089","f401731d35","eddcb57079","02eb7e0d41","262d996c20","f877ffbc9a","a66e81125c","122b55db61","cc6ef6cffa","35fa21d8ca","4549fa622e","bef46d56dc","3faa0f77ac","6c21f55add","682b48a79e","e92d87de82","28e9690722","5597489ac8","32819325e0","990d444bc4","288e853c07","a229643875","38c1806461","e0e7ef1621","764fa5b024","c6cef5d579","23debcee80","ce45b29126","540beb0464","46572625bd","08943bb49f","26e439d6ce","e5eb74b5a8","3ff0825b6c","debf2241ef","cf939027ac","20806113ee","b266210686","2685d70d75","80d12ebe51","1666e6aa1c","86bb09c40b","d41008d810","61b8954c72","1395fd303e","4dbe59d3b9","e7f7dded80","0034d9019e","62b3913d1a","57bb00ed04","1ca4f4084c","30bed61eae","323073280c","8ef4518c41","d2688593c3","5b9fe6d407","49de188aa9","f45e8bb77f","0b2405d7a5","063d24e806","89c9f3e06c","11658171cf","5c417389c5","ced05bac33","3670f4d7a2","9a16331583","b2351a4bdb","307aa15206","d841ff8c38","c5b856e3da","d0531d69f5","87d37a80c1","3bb8bf01d7","7d777fcaba","a53ac0eded","dc8a64cc70","b574a068dd","60e1db4b0d","6d9cce5a35","a6b01219a3","c22f960782","566a4bff5c","b52ad4b29e","ed5c6d9388","a51716814b","84c8dbb080","ace77f9a9e","264383e37f","4bbebbe75f","6190904d41","5c7b5923c4","0aa5a50176","c2aa7963d0","9a7632ffed","c1e59783c4","7c6c75e0b3","76ba508c36","110fdf5889","f2e4cb9b68","361d0e943d","e1ac4ce0e2","8ed0849566","2dd7cf29fd","429ca3637c","76616e5155","0ec50cdea8","6e4a06145e","1ff3f44d3d","115c019e67","83f664c6c9","c74ba125d4","8c0b8efff9","df577f7237","5e825ca6d8","4e4ef6a18a","a615dfd257","af89242678","639e48cfc9","7f3a0c469b","11721f208b","156d70df4b","861b7bd074","b26b11cf89","ff29afaa73","00a311ac09","38969d06c4","f12c67c7f4","1a29c9abc1","cbcb1c7aa3","65d0eed597","842f837b86","8f94244950","65a7118cab","","","","","","","","","","","","","","","","","","10a414ecc4","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","7ebc2509e2","de44fa915a","45b144d7a2","ffcb72ea02","cf75a2d2c7","50e0ec4e9a","0fde746c46","5f0c574307","de431f7606","2378c9a58b","5b522c18cd","a818d9149c","c76df14187","74a8318ac0","7dda9f2f7a","bc12a1174f","732f178589","eecb108b7d","fcd3b600f1","f587f61371","5270d03a92","98612d963b","99cbf9fbd3","08a831ae13","13cd9c7978","79e19b0be3","222fc03330","b1fb644742","66055d1626","fec81aaa84","7be08140a8","3e601230e4","d8ccc4c829","7272747214","b4261a7811","7f9e9f9e36","88aaa669f2","fa52b8675a","cdea7d67e5","f4e989ab37","93a9071f2b","3621cc152c","6e1b3d4fab","31c22849c8","3b12c4809a","8eb6b92f19","587e206581","d9b3f679cb","bf01372453","629e883744","30df097a1d","e532098fbc","29981c4acc","7ed8a9e3a0","389088fbf8","f67c45b329","c7e8a6829b","9d91dd64b9","675b305073","2d992ecc83","ebc64e5d5f","fffc24bc4a","d52c2a23f3","4ea76b92d5","c5c7bbdddc","2ab8c4e866","aa4eb85aee","34aea8d1ef","d1ab224a18","b62ff167da","c90ad8a6cb","b7c54f42b4","990b34a254","d98b617ca8","86a3a8252b","d30878328e","f91f907a43","6719d5d779","ea4fff5fff","def6c333da","34919c0105","f6596ea3ca"];
  var PER = 500;
  var DEF = '\t';
  var GAP = 300;
  var REST_MS = 150;
  var FAIL_MS = 1500;
  var PLAY = { recorded: [[0, 1], [1, 1]], '90': [[1, 1], [0, 1]] };
  var FRAMES = ['', '\u00e5 ', 'har ', 'en ', 'ei ', 'et '];
  var CODE = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_';
  var SVG = '<svg class="ordpar-play-i" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
    '<path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/>' +
    '<path d="M15.5 8.5a5 5 0 0 1 0 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
    '<path d="M18.5 5.5a9.2 9.2 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  var WORDS = { play: ['Play', 'Spill av'], stop: ['Stop', 'Stopp'] };

  var WORDCH = /[\p{L}\p{N}_]/u;

  function norm(t) { return String(t == null ? '' : t).replace(/\s+/g, ' ').trim(); }
  function ruled(t) { return norm(t).replace(/^ei\/en /, 'ei ').replace(/!$/, ''); }

  function setting(key, def) {
    var S = global.ordparShell, v = null;
    if (S && S.getSetting) { try { return S.getSetting(key); } catch (e) {  } }
    try { v = typeof global.ordparRead === 'function' ? global.ordparRead(key) : global.localStorage.getItem(key); } catch (e) { v = null; }
    return v == null ? def : v;
  }
  function clipsOf(v) {
    v = typeof v === 'string' ? v : '';
    var i = v.indexOf(',');
    return i < 0 ? [v, ''] : [v.slice(0, i), v.slice(i + 1)];
  }
  function choose(v) {
    var c = clipsOf(v), order = PLAY[setting('audiospeed', 'recorded')] || PLAY.recorded;
    for (var i = 0; i < order.length; i++) {
      if (c[order[i][0]]) { return { hex: c[order[i][0]], rate: order[i][1] }; }
    }
    return null;
  }
  function rate(v) { var p = choose(arguments.length ? v : '0'); return p ? p.rate : 1; }
  function off() { return setting('audio', 'on') === 'off'; }


  var files = Object.create(null);

  function fileOf(id) { return Math.floor((id - 1) / PER); }
  function namesFile(k) {
    if (!files[k]) {
      var p = global.fetch ? global.fetch(NAMES + k + '.json', { credentials: 'same-origin' })
        .then(function (r) { if (!r.ok) { throw new Error(String(r.status)); } return r.json(); })
        : Promise.reject(new Error('no fetch'));
      files[k] = p.catch(function () { delete files[k]; return null; });
    }
    return files[k];
  }
  function names(id) {
    return namesFile(fileOf(id)).then(function (f) { return f ? (f[String(id)] || {}) : null; });
  }
  var ofiles = Object.create(null);
  function namesUrl(k, origin) {
    var h = NAMES_HASH[k];
    if (!h) { return null; }
    return (origin === SITE ? FILES : '') + NAMES_ORDER + k + '.' + h + '.json';
  }
  function ordered(id) {
    var k = fileOf(id);
    if (!ofiles[k]) {
      var url = namesUrl(k, global.location && global.location.origin);
      var p = !url ? Promise.reject(new Error('no names file')) : global.fetch
        ? global.fetch(url, { credentials: 'same-origin' })
          .then(function (r) { if (!r.ok) { throw new Error(String(r.status)); } return r.json(); })
        : Promise.reject(new Error('no fetch'));
      ofiles[k] = p.catch(function () { delete ofiles[k]; return null; });
    }
    return ofiles[k].then(function (f) {
      if (!f) { return null; }
      var e = f[String(id)], o = Object.create(null), n = 0;
      (Array.isArray(e) ? e : []).forEach(function (v) {
        if (v && typeof v === 'object') { for (var t in v) { o[t] = v[t]; } } else { o['#' + n++] = v; }
      });
      o['#n'] = n;
      return o;
    });
  }
  function source(b) { return b._pos ? ordered(b._id) : names(b._id); }

  function urlOf(entry, key) { var p = choose(entry && entry[key]); return p ? WORKER + 'ordpar-' + p.hex + '.mp3' : null; }
  function rateOf(entry, key) { return rate(entry && entry[key]); }

  var connected = false;
  function preconnect() {
    if (connected || !doc.head || off()) { return; }
    connected = true;
    var l = doc.createElement('link');
    l.rel = 'preconnect';
    l.href = WORKER.replace(/\/$/, '');
    doc.head.appendChild(l);
  }


  function button(keys, id, pos, n) {
    var b = doc.createElement('button');
    b.type = 'button';
    b.className = 'ordpar-play';
    b.innerHTML = SVG + '<span class="ordpar-visually-hidden" data-nosnippet>' +
      '<span class="ordpar-l-en" lang="en">' + WORDS.play[0] + '</span>' +
      '<span class="ordpar-l-nb" lang="nb">' + WORDS.play[1] + '</span></span>';
    b._keys = keys;
    b._id = id;
    if (pos) { b._pos = true; b._n = n; }
    return b;
  }
  function after(node, b) { node.parentNode.insertBefore(b, node.nextSibling); }

  var HIDE = '.ordbok-xpeek, .sr-only, .ordpar-visually-hidden, .ordpar-play, .ordpar-level';
  function textOf(nodes, drop) {
    var box = doc.createElement('div');
    for (var i = 0; i < nodes.length; i++) { box.appendChild(nodes[i].cloneNode(true)); }
    var q = box.querySelectorAll(HIDE + (drop ? ', ' + drop : ''));
    for (var j = 0; j < q.length; j++) { if (q[j].parentNode) { q[j].parentNode.removeChild(q[j]); } }
    return norm(box.textContent);
  }

  function segments(el) {
    var segs = [], cur = [];
    Array.prototype.forEach.call(el.childNodes, function (k) {
      var prev = cur.length ? cur[cur.length - 1] : null;
      if (k.nodeName === 'BR' && prev && prev.nodeType === 3 && /;\s*$/.test(prev.data)) { segs.push({ nodes: cur, br: k }); cur = []; } else { cur.push(k); }
    });
    segs.push({ nodes: cur, br: null });
    return segs;
  }

  function place(el, id, at, total) {
    var cls = el.classList, b, n, pos = at != null;
    var key = function (t, i) { return pos ? '#' + (at + i) : t; };
    if (cls.contains('ordbok-lemma')) {
      var at0 = el;
      for (n = el.nextSibling; n; n = n.nextSibling) {
        if (n.nodeType === 3 && !n.data.trim()) { continue; }
        if (n.nodeType === 1 && (n.classList.contains('ordbok-homograph') || n.classList.contains('sr-only'))) { at0 = n; continue; }
        break;
      }
      var link = at0.parentNode && at0.parentNode.closest ? at0.parentNode.closest('a') : null;
      if (link && link.querySelector('.ordbok-lemma') !== el) { return 0; }
      b = button([key(textOf([el]), 0)], id, pos, total);
      after(link || at0, b);
      return 1;
    }
    if (cls.contains('ordbok-expr-term')) {
      var box = null;
      for (n = el.firstChild; n; n = n.nextSibling) {
        if (n.nodeType === 1 && n.classList.contains('ordpar-level')) { box = n; break; }
      }
      el.insertBefore(button([key(textOf([el]), 0)], id, pos, total), box);
      return 1;
    }
    if (cls.contains('ordbok-def')) {
      var bits = el.getAttribute('data-a') || '', added = 0, j = 0;
      segments(el).forEach(function (s, i) {
        if (bits && bits.charAt(i) !== '1') { return; }
        var t = norm(textOf(s.nodes).replace(/;\s*$/, '')), my = j++;
        if (!t) { return; }
        var bb = button([pos ? '#' + (at + my) : DEF + t], id, pos, total);
        if (s.br) { el.insertBefore(bb, s.br); } else { el.appendChild(bb); }
        added++;
      });
      return added;
    }
    var expl = null;
    for (n = el.firstChild; n; n = n.nextSibling) { if (n.classList && n.classList.contains('ordbok-exexpl')) { expl = n; } }
    b = button([key(textOf([el], '.ordbok-exexpl'), 0)], id, pos, total);
    if (expl) { el.insertBefore(b, expl); } else { el.appendChild(b); }
    return 1;
  }


  function only(el, ok) {
    for (var i = 0; i < el.attributes.length; i++) {
      var a = el.attributes[i].name;
      if (a === 'data-a' || a === 'data-n' || a === 'data-ai') { continue; }
      if (a === 'lang' ? ok.indexOf('lang') >= 0 && el.getAttribute('lang') === 'nb' : ok.indexOf(a) >= 0) { continue; }
      return false;
    }
    return true;
  }
  function inside(el, art, test) {
    for (var k = el.parentNode; k && k !== art; k = k.parentNode) { if (k.nodeType === 1 && test(k)) { return true; } }
    return false;
  }
  function isHw(k) { return /^(H1|H3|P)$/.test(k.tagName) && k.getAttribute('class') === 'ordpar-hw'; }
  function isComp(k) { return k.tagName === 'DIV' && k.attributes.length === 1 && k.getAttribute('class') === 'ordbok-sub ordpar-comp'; }
  function isUntr(k) { return k.tagName === 'DIV' && k.getAttribute('class') === 'ordpar-untr'; }

  function voiced(art) {
    var out = [], en = art.getAttribute('lang') === 'en';
    var all = art.querySelectorAll('span.ordbok-lemma, span.ordbok-expr-term, span.ordbok-def, li');
    for (var i = 0; i < all.length; i++) {
      var el = all[i], c = el.getAttribute('class');
      if (el.tagName === 'LI') {
        var sp = el.firstChild;
        if (el.attributes.length === 0 && sp && sp.nodeName === 'SPAN' && only(sp, ['lang', 'data-nosnippet'])) { out.push(sp); }
      } else if (c === 'ordbok-lemma') {
        if (only(el, ['class']) && inside(el, art, isHw) && WORDCH.test(textOf([el]))) { out.push(el); }
      } else if (c === 'ordbok-expr-term') {
        if (only(el, ['class', 'lang'])) { out.push(el); }
      } else if (c === 'ordbok-def') {
        if (only(el, ['class', 'lang', 'data-nosnippet']) && !inside(el, art, isComp) &&
            (!en || el.getAttribute('lang') === 'nb' || inside(el, art, isUntr))) { out.push(el); }
      }
    }
    return out;
  }
  function legacy(art) {
    return !!(global.ordparDeckAudio || !art || art.querySelector('[data-a=""]'));
  }
  function index(art) {
    if (!art || legacy(art)) { return null; }
    if (art._an != null) { return art._an; }
    var n = 0;
    voiced(art).forEach(function (el) {
      if (el.hasAttribute('data-n')) { return; }
      var bits = el.classList.contains('ordbok-def') ? (el.getAttribute('data-a') || null) : '1';
      var c = bits ? bits.replace(/0/g, '').length : segments(el).length;
      el.setAttribute('data-ai', String(n));
      n += c;
    });
    art._an = n;
    return n;
  }

  function marks(root, id, total) {
    var home = root.closest ? root.closest('.ordbok-xmini') : null, n = 0, pos = total != null;
    var all = root.querySelectorAll(pos ? '[data-ai]' : '[data-a]');
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (el._a || el.closest('.ordbok-xmini') !== home) { continue; }
      el._a = 1;
      n += pos ? place(el, id, +el.getAttribute('data-ai'), total) : place(el, id);
    }
    return n;
  }


  var PART = null;
  function participleHeads() {
    if (PART) { return PART; }
    PART = [];
    var I = global.ordparInflection || {};
    [I.STRINGS, I.NB_STRINGS].forEach(function (s) {
      if (!s) { return; }
      ['perfectParticiple', 'presentParticiple'].forEach(function (k) { if (s[k]) { PART.push(norm(s[k]).toLowerCase()); } });
    });
    return PART;
  }
  function voicedCell(td) {
    var t = td.closest('table');
    if (!t || td.classList.contains('ordpar-unknown')) { return false; }
    if (t.classList.contains('ordpar-infl--wide')) { return !t.classList.contains('ordpar-infl--participle'); }
    var body = td.closest('tbody'), g = body && body.querySelector('th.ordpar-th-group');
    if (!g) { return true; }
    var gt = norm(g.textContent).toLowerCase();
    return !participleHeads().some(function (k) { return gt.indexOf(k) >= 0; });
  }
  function bind(last, b) {
    var tail = last, m = last.nodeType === 3 ? /\S+\s*$/.exec(last.data) : null;
    if (m && m.index > 0) { tail = last.splitText(m.index); }
    var u = doc.createElement('span');
    u.className = 'ordpar-play-unit';
    tail.parentNode.insertBefore(u, tail);
    u.appendChild(tail);
    u.appendChild(b);
  }
  function islandForms(data) {
    var seen = Object.create(null), out = [];
    (Array.isArray(data) ? data : []).forEach(function (lem) {
      (Array.isArray(lem) ? lem.slice(1) : []).forEach(function (par) {
        (Array.isArray(par) ? par.slice(1) : []).forEach(function (f) {
          if (typeof f === 'string' && f.trim() && !seen[f]) { seen[f] = 1; out.push(f); }
        });
      });
    });
    return out;
  }
  function tableKeys(root) {
    var home = root.closest ? root.closest('.ordbok-xmini') : null, keys = null;
    var isl = root.querySelectorAll('script[data-a-cells]');
    for (var i = 0; i < isl.length; i++) {
      var s = isl[i], data;
      if (s.closest('.ordbok-xmini') !== home) { continue; }
      try { data = JSON.parse(s.textContent || ''); } catch (e) { continue; }
      var forms = islandForms(data), code = s.getAttribute('data-a-cells') || '';
      for (var j = 0; j < forms.length && j < code.length; j++) {
        var v = CODE.indexOf(code.charAt(j));
        for (var k = 0; v > 0 && k < FRAMES.length; k++) {
          if (v >> k & 1) { (keys = keys || Object.create(null))[norm(FRAMES[k] + forms[j])] = 1; }
        }
      }
    }
    return keys;
  }
  function cells(root, id, keys, pos) {
    var home = root.closest ? root.closest('.ordbok-xmini') : null, added = 0;
    var tds = root.querySelectorAll('.ordpar-inflection td');
    for (var i = 0; i < tds.length; i++) {
      var td = tds[i];
      if (td._a || td.closest('.ordbok-xmini') !== home) { continue; }
      td._a = 1;
      if (!voicedCell(td)) { continue; }
      var vars = [], cur = [];
      Array.prototype.forEach.call(td.childNodes, function (k) {
        if (k.nodeType === 3 && /^\s*,\s*$/.test(k.data)) { if (cur.length) { vars.push(cur); } cur = []; } else { cur.push(k); }
      });
      if (cur.length) { vars.push(cur); }
      vars.forEach(function (v) {
        var t = ruled(textOf(v));
        if (!t || !keys[t]) { return; }
        var b = button([t], id, pos, null);
        var host = v.length === 1 && v[0].nodeType === 1 && v[0].classList.contains('ordpar-form') ? v[0] : null;
        if (host) { host.appendChild(b); } else { bind(v[v.length - 1], b); }
        added++;
      });
    }
    if (added && global.ordparInflection && global.ordparInflection.fit) {
      try { global.ordparInflection.fit(root); } catch (e) {  }
    }
    return added;
  }


  function idOf(art) {
    var h = art.querySelector('.ordpar-hw[id]'), m = h && /^r(\d+)-hw$/.exec(h.id);
    if (m) { return +m[1]; }
    var host = art.closest('[data-id]'), v = host && host.getAttribute('data-id');
    if (v && /^\d+$/.test(v)) { return +v; }
    v = doc.documentElement.getAttribute('data-article-id');
    return v && /^\d+$/.test(v) ? +v : null;
  }
  function scan(scope) {
    if (off()) { return; }
    var arts = (scope || doc).querySelectorAll('.ordpar-article');
    for (var i = 0; i < arts.length; i++) {
      var art = arts[i];
      if (art.closest('.ordbok-xmini')) { continue; }
      var id = idOf(art);
      if (!id) { continue; }
      var total = index(art), n = marks(art, id, total), keys = tableKeys(art);
      if (keys) { n += cells(art, id, keys, total != null); }
      if ((n || art.querySelector('[data-a], .ordpar-play, .ordpar-inflection')) && ahead()) { preconnect(); }
    }
  }
  function mount(box, id, art) {
    if (!box || !id || off()) { return 0; }
    var total = index(art), pos = total != null, n = marks(box, id, total);
    var hw = box.querySelector('.mini-head .mini-hw'),
      lem = art && art.querySelector(pos ? '.ordpar-hw .ordbok-lemma[data-ai]' : '.ordpar-hw .ordbok-lemma[data-a]');
    if (hw && lem && !hw._a) {
      hw._a = 1;
      var main = textOf([lem]), word = norm(hw.textContent).replace(/\s*\([IVX]+(?:,\s*\d+)?\)$/, '');
      if (word === main) { after(hw, button([pos ? '#' + lem.getAttribute('data-ai') : main], id, pos, total)); n++; }
    }
    if (n && ahead()) { preconnect(); }
    return n;
  }


  var cur = null;
  var pre = null;
  var kept = [];
  var info = null;

  function label(b, words) {
    var en = b.querySelector('.ordpar-l-en'), nb = b.querySelector('.ordpar-l-nb');
    if (en) { en.textContent = words[0]; }
    if (nb) { nb.textContent = words[1]; }
  }
  function state(b, on) {
    b.classList.toggle('ordpar-playing', on);
    label(b, on ? WORDS.stop : WORDS.play);
  }
  function stop() {
    var c = cur;
    cur = null;
    if (!c) { return; }
    clearTimeout(c.t);
    if (c.el) { try { c.el.pause(); } catch (e) {  } c.el.onended = c.el.onerror = null; }
    state(c.btn, false);
  }
  function fail(b) {
    if (cur && cur.btn === b) { stop(); }
    b.classList.add('ordpar-play-failed');
    setTimeout(function () { b.classList.remove('ordpar-play-failed'); }, FAIL_MS);
  }
  function take(url) {
    if (pre && pre.url === url) { var p = pre.el; pre = null; keep(url, p); return p; }
    for (var i = 0; i < kept.length; i++) { if (kept[i].url === url) { return kept[i].el; } }
    var a = new global.Audio();
    a.preload = 'auto';
    a.src = url;
    keep(url, a);
    return a;
  }
  function keep(url, el) {
    kept = kept.filter(function (k) { return k.url !== url; });
    kept.push({ url: url, el: el });
    if (kept.length > 8) { kept.shift(); }
  }
  function speed(a, r) {
    a.defaultPlaybackRate = r;
    a.playbackRate = r;
    a.preservesPitch = true;
    a.webkitPreservesPitch = true;
    a.mozPreservesPitch = true;
  }
  function next(c) {
    if (cur !== c) { return; }
    if (c.i >= c.urls.length) { stop(); return; }
    var r = c.rates[c.i], url = c.urls[c.i++], a = take(url);
    c.el = a;
    info = { src: url, el: a };
    speed(a, r);
    a.onended = function () {
      if (cur !== c) { return; }
      if (c.i < c.urls.length) { c.t = setTimeout(function () { next(c); }, GAP); } else { stop(); }
    };
    a.onerror = function () { if (cur === c) { fail(c.btn); } };
    try { a.currentTime = 0; } catch (e) {  }
    var p = a.play();
    if (p && p.catch) { p.catch(function (err) { if (cur === c && !(err && err.name === 'AbortError')) { fail(c.btn); } }); }
  }
  function press(b) {
    if (cur && cur.btn === b) { stop(); return; }
    stop();
    var c = cur = { btn: b, i: 0 };
    state(b, true);
    source(b).then(function (entry) {
      if (cur !== c) { return; }
      var urls = (b._keys || []).map(function (k) { return urlOf(entry, k); });
      if (!entry || !urls.length || urls.indexOf(null) >= 0 || !agrees(b, entry)) { fail(b); return; }
      c.urls = urls;
      c.rates = (b._keys || []).map(function (k) { return rateOf(entry, k); });
      next(c);
    });
  }
  function agrees(b, entry) {
    if (!b._pos || b._n == null || !(b._keys || []).some(function (k) { return k.charAt(0) === '#'; })) { return true; }
    return !!entry && entry['#n'] === b._n;
  }

  function ahead() {
    var A = global.ordparAhead, m = null;
    if (A && typeof A.mode === 'function') { try { m = A.mode(); } catch (e) { m = null; } }
    if (m == null) { m = setting('minifetch', 'point'); }
    return m !== 'click';
  }

  function preload(b) {
    if (!b.isConnected || (cur && cur.btn === b) || !ahead() || off()) { return; }
    source(b).then(function (entry) {
      var url = agrees(b, entry) ? urlOf(entry, (b._keys || [])[0]) : null;
      if (!url || (pre && pre.url === url)) { return; }
      for (var i = 0; i < kept.length; i++) { if (kept[i].url === url) { return; } }
      if (pre) { try { pre.el.removeAttribute('src'); pre.el.load(); } catch (e) {  } }
      var a = new global.Audio();
      a.preload = 'auto';
      a.src = url;
      try { a.load(); } catch (e) {  }
      pre = { url: url, el: a };
    });
  }

  doc.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('button.ordpar-play') : null;
    if (!b) { return; }
    e.preventDefault();
    e.stopPropagation();
    press(b);
  }, true);

  var restB = null, restT = null;
  function unrest() { clearTimeout(restT); restT = restB = null; }
  doc.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') { return; }
    var b = e.target && e.target.closest ? e.target.closest('button.ordpar-play') : null;
    if (!b) { if (restB) { unrest(); } return; }
    clearTimeout(restT);
    restB = b;
    restT = setTimeout(function () { restT = null; preload(b); }, REST_MS);
  }, { passive: true });
  doc.addEventListener('pointerout', function (e) {
    if (restB && !(e.relatedTarget && restB.contains(e.relatedTarget))) { unrest(); }
  });

  global.ordparAudio = {
    scan: scan, mount: mount, stop: stop, names: names, ordered: ordered, index: index,
    voiced: voiced, norm: norm, ruled: ruled, rate: rate,
    tableKeys: tableKeys, off: off, clipsOf: clipsOf, choose: choose,
    which: function (id, key, inOrder) {
      return (key.charAt(0) === '#' || inOrder ? ordered : names)(id).then(function (e) {
        var u = urlOf(e, key);
        return u ? { src: u, rate: rateOf(e, key) } : null;
      });
    },
    playing: function () { return cur ? cur.btn : null; },
    last: function () {
      if (!info) { return null; }
      var a = info.el;
      return { src: info.src, readyState: a.readyState, duration: a.duration, paused: a.paused,
        currentTime: a.currentTime, playbackRate: a.playbackRate, preservesPitch: a.preservesPitch,
        error: a.error ? a.error.code : null };
    },
    REST_MS: REST_MS, WORKER: WORKER, FILES: FILES, PER: PER, namesUrl: namesUrl
  };

  if (doc.readyState === 'loading') { doc.addEventListener('DOMContentLoaded', function () { scan(); }); } else { scan(); }
}(typeof globalThis !== 'undefined' ? globalThis : this));
