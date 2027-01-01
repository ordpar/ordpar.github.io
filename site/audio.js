(function (global) {
  'use strict';

  var doc = global.document;
  if (!doc) { return; }
  var WORKER = 'https://ordpar-audio.ordpar.workers.dev/';
  var NAMES = '/audio/';
  var NAMES_ORDER = '/audio/o/';
  var FILES = 'https://ordpar-files.ordpar.workers.dev';
  var SITE = 'https://ordpar.no';
  var NAMES_HASH = ["d59fb6744c","dc5376134d","4e86a5b568","fc9cf755db","45cd1f99bf","bff2cd8d93","7a6675a37a","ec6fd9d6ca","1ae7938076","2327907163","c4b086c02b","73de226491","607509dad6","3dfdb54de1","a71d283425","01de3258be","122b55db61","b0dd3f9494","2fcb2afdd1","c2d2b7cb99","f703e68f03","ec4d295914","cafd20d0e6","b6abb4c482","7f5e4ba58e","5af0849950","751d8ea1fd","a4b4d982f0","25c70b4c1c","288e853c07","a62c408830","beb65fbf08","f421ab75b1","0153b9c2c9","95d2500a65","04f37d4583","2101c0aa31","535e92dc7e","510690ccd7","e4b0406ba6","b03ce13e16","1199c3bc45","c5c5ec9df2","6bc9b04732","9c2b85dcff","d429fafa77","d0ea8644d5","6f52e92585","602573ed63","6536597258","04b3cec428","56f6af3c52","a172cbc0b6","1864748c09","d5c74c9df4","3c998990a7","bada6a2a69","70008fd906","41dcb509d9","5d67ddd352","30bed61eae","abb8e7c99e","b28ea53687","57d3b4c02f","1e353224cd","a6190a3f0a","48672bf71e","caea9e5fab","d90ac8ad41","dd4856470b","1a3f015792","27c2a2164a","2ce20a037e","c51f4c8129","b4e1a71277","f3b1b76ca3","e4ee0e044f","72bd31a6b0","c6427f822e","c93499a0f8","671a7bb92c","1486d5232c","20d4860eda","d140047c34","dc8a64cc70","30e5bfa426","1c0e59b2e1","230752121e","300bbdbeda","15d3e22ae7","ab10d81107","faf9641c27","2a819a0427","e66698b6bd","ba24d11d17","c217f8f8f1","c6012d636a","e5e3684670","51656cb99c","5e94687d6b","e1a5621bd3","2e72cddb02","6006769dd9","7de16ffb99","f2d341c418","05989e2316","5ea16ca3b9","84f14d4739","49195bd5ba","26a79d32cf","f3ec04aa64","6384b8627d","fa6e302ac4","44730e240b","c78e01990a","7ed502e464","84965056e5","e645a05ae3","f3783c4104","fdc16402c5","ef54329b42","28da87ae76","2f6219d494","80e6adc523","8376ca1f72","0c9d92ef3f","7b9921b23a","395c2d2311","b90e0ffb82","d8f0720484","0e46c30934","fad617ea23","2bcb551e89","b1197e2983","49f6d41168","26f7815e68","ef2bafda66","9c52d01cde","70643cb90e","e4fd4247b2","685fe6f7a2","b2b5c52d59","","","","","","","","","","","","","","","","","","10a414ecc4","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","","7ebc2509e2","21ff20c743","45b144d7a2","ffcb72ea02","4ea5b03ded","a01fa2d6b5","0fde746c46","8b2d580db8","3c695ba3bd","38a6732137","8f97a15fab","cacdeef3b4","1e493454ab","4a17c6d666","966cde3714","d175e6d08e","62a19a2700","cc0e5eaff4","f8fc1c67d7","f6b662c8a4","201dbe2664","b22732aaef","89c5c4fa1b","a92189d0fd","3b50fed2ea","9966d320d4","96cbd76a67","b235683bcb","0802e9c2a7","fec81aaa84","fa3afb6138","bf35f25afb","ddc74431ef","98aa7c6f50","ba413395f3","8dcd7fe89d","798d15ea18","a20fbf03c0","d0dda6a448","5de45baa85","d09a8c7f03","dbb7810891","d624cdadf5","fd1e47df6a","3b12c4809a","450b526a3b","53da308628","8b2fa80fa6","03ac8f6c5e","969b5f5547","d8e41fd226","9763851276","a851326bf1","d3d8dac7db","ecc20d9a03","d768e6732d","ae90182208","fbad5b7d37","7ceae7d13d","bf15e51868","60f2d7a0d1","9ece2b8a57","433f9add04","25fb5c936c","373efd1245","614736fb71","41654e50bb","ecedc66702","7a02d6ed10","2e61e62b99","d553941772","3149e38533","d32cb2907b","5b71c62d04","7c73a6980c","c3662a65ea","a73e2f37b3","e2ccfc8f77","3fb0114429","d58000971e","6c8a2119d1","1220f12ac9"];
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
  function tied(b) {
    var u = doc.createElement('span');
    u.className = 'ordpar-play-tie';
    u.appendChild(b);
    return u;
  }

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
      after(link || at0, tied(b));
      return 1;
    }
    if (cls.contains('ordbok-expr-term')) {
      var box = null;
      for (n = el.firstChild; n; n = n.nextSibling) {
        if (n.nodeType === 1 && n.classList.contains('ordpar-level')) { box = n; break; }
      }
      el.insertBefore(tied(button([key(textOf([el]), 0)], id, pos, total)), box);
      return 1;
    }
    if (cls.contains('ordbok-def')) {
      var bits = el.getAttribute('data-a') || '', added = 0, j = 0;
      segments(el).forEach(function (s, i) {
        if (bits && bits.charAt(i) !== '1') { return; }
        var t = norm(textOf(s.nodes).replace(/;\s*$/, '')), my = j++;
        if (!t) { return; }
        var bb = tied(button([pos ? '#' + (at + my) : DEF + t], id, pos, total));
        if (s.br) { el.insertBefore(bb, s.br); } else { el.appendChild(bb); }
        added++;
      });
      return added;
    }
    var expl = null;
    for (n = el.firstChild; n; n = n.nextSibling) { if (n.classList && n.classList.contains('ordbok-exexpl')) { expl = n; } }
    b = tied(button([key(textOf([el], '.ordbok-exexpl'), 0)], id, pos, total));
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
    var out = [], root = art.getAttribute('lang'), en = !!root && root !== 'nb';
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
    var n = 0, els = voiced(art), S = global.ordparSenses;
    if (S && S.inBook) { els = S.inBook(art, els); }
    els.forEach(function (el) {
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
      if (word === main) { after(hw, tied(button([pos ? '#' + lem.getAttribute('data-ai') : main], id, pos, total))); n++; }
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
