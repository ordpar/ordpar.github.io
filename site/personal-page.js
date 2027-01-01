(function (global) {
  'use strict';

  var PAIR = 'bm-en';

  var doc = global.document;

  function shell() { return global.ordparShell; }
  function t(key, vars) {
    var s = shell() ? shell().t(key) : key;
    if (vars) { for (var k in vars) { s = s.split('{' + k + '}').join(String(vars[k])); } }
    return s;
  }
  function el(tag, cls, text) {
    var node = doc.createElement(tag);
    if (cls) { node.className = cls; }
    if (text != null) { node.textContent = text; }
    return node;
  }
  function base() { return global.ORDPAR_BASE || '/'; }

  var message = '';
  function say(text) {
    message = text;
    var st = doc.querySelector('.ordpar-personal-status');
    if (st) { st.textContent = text; }
  }

  function searchRow(e) {
    var sh = shell();
    var li = el('li', 'ordpar-personal-row ordpar-history-row');
    if (e.en && sh.englishEntryRow) {
      var en = sh.englishEntryRow('a', e, '', 'ordpar-history-link');
      en.href = base() + PAIR + '/#en=' + encodeURIComponent(e.q);
      li.appendChild(en);
      return li;
    }
    var a = el('a', 'ordpar-history-link');
    a.href = base() + PAIR + '/#q=' + encodeURIComponent(e.q);
    if (e.n === 1 && e.translated && global.ordparPersonal.isOurs(e)) { a.classList.add('is-translated'); }
    a.appendChild(sh.searchRowMain(e));
    var side = a.appendChild(sh.searchRowSide(e));
    li.appendChild(a);
    if (side.querySelector('.is-pending, .is-check')) { held.push({ li: li, side: side, e: e }); }
    return li;
  }

  var held = [];
  var watch = null;
  function fillHeld() {
    var sh = shell(), rows = held;
    held = [];
    if (watch) { watch.disconnect(); watch = null; }
    if (!rows.length || !sh || !sh.fillSearchRow) { return; }
    if (!global.IntersectionObserver) {
      rows.forEach(function (r) { sh.fillSearchRow(r.side, r.e); });
      return;
    }
    watch = new global.IntersectionObserver(function (seen, obs) {
      seen.forEach(function (s) {
        if (!s.isIntersecting) { return; }
        obs.unobserve(s.target);
        var r = rows[Number(s.target.getAttribute('data-held'))];
        if (r) { sh.fillSearchRow(r.side, r.e); }
      });
    }, { rootMargin: '400px 0px' });
    rows.forEach(function (r, i) { r.li.setAttribute('data-held', String(i)); watch.observe(r.li); });
  }

  var favRows = Object.create(null);

  var BUILD = '';
  var favFresh = Object.create(null), favTimer = null;
  function nbRows() { var L = global.ordparLookup; return !!(L && L.nbRows && L.nbRows()); }

  function keepFav(id, fields) {
    favFresh[id] = fields;
    if (!favTimer) { favTimer = global.setTimeout(storeFavs, 250); }
  }
  function storeFavs() {
    if (!favTimer) { return; }
    global.clearTimeout(favTimer);
    favTimer = null;
    var changes = favFresh;
    favFresh = Object.create(null);
    global.ordparPersonal.updateFavourites(changes);
  }
  if (global.addEventListener) { global.addEventListener('pagehide', storeFavs); }

  function isChecked(e) {
    return !!BUILD && e.b === BUILD && !(nbRows() && e.translated && e.nb == null);
  }

  function favLine(e, ours) {
    if (!e.translated) { return e.snip; }
    if (nbRows()) { return e.nb == null ? null : e.nb; }
    return ours ? e.snip : null;
  }

  function paintFav(row, e, waiting) {
    var L = global.ordparLookup, ours = global.ordparPersonal.isOurs(e);
    var line = row.querySelector('.ordpar-row-line');
    var tag = line.querySelector('.ordpar-tag'), untranslated = ours && !e.translated;
    if (tag && !untranslated) { line.removeChild(tag); }
    if (!tag && untranslated) {
      line.appendChild(doc.createTextNode('\n'));
      line.appendChild(el('span', 'ordpar-tag', t('tag.norwegianOnly')));
    }
    var old = row.querySelector('.ordpar-row-snippet'), text = favLine(e, ours);
    if (!text && !(text == null && waiting)) {
      if (old) { old.parentNode.removeChild(old); }
      return;
    }
    var snip = el('span', 'ordpar-row-snippet');
    snip.setAttribute('data-snip', String(e.id));
    snip.lang = e.translated && !nbRows() ? PAIR.split('-')[1] : 'nb';
    if (!text) {
      snip.classList.add('is-pending');
      snip.textContent = '\u00a0';
    } else if (e.translated && !nbRows() && e.g != null && L && L.writeGloss) {
      L.writeGloss(snip, text, true, e.g);
    } else {
      snip.textContent = text;
    }
    if (old) { old.parentNode.insertBefore(snip, old); old.parentNode.removeChild(old); }
    else { line.parentNode.insertBefore(snip, line.nextSibling || null); }
  }

  function refreshFav(row, e) {
    var L = global.ordparLookup, S = global.ordparSearch, P = global.ordparPersonal;
    var word = String(e.word || '').split(' / ')[0].replace(/ \u2026$/, '');
    Promise.all([L.currentSnippets(L.snipKey(L.fold(word))), e.d ? null : S.renumbered(e)]).then(function (got) {
      var now = got[0] && L.rowFields(got[0], e.id);
      if (!got[0]) { paintFav(row, e, false); return; }
      var fields = { b: BUILD || null };
      if (now) {
        for (var k in now) { fields[k] = now[k]; }
        fields.d = PAIR;
        if (!nbRows()) { fields.nb = null; }
      } else if (nbRows()) {
        fields.nb = e.nb || '';
      }
      if (got[1]) { fields.word = got[1].word; fields.hg = got[1].hg; fields.hgs = got[1].hgs; }
      for (var f in fields) { if (fields[f] == null) { delete e[f]; } else { e[f] = fields[f]; } }
      if (got[1]) {
        var w = row.querySelector('.ordpar-row-word');
        w.textContent = '';
        S.headwordInto(w, e);
      }
      paintFav(row, e, false);
      if (got[1] !== false) { keepFav(e.id, fields); }
    }).catch(function () { paintFav(row, e, false); });
  }

  var favWatch = null, favAsk = Object.create(null);
  function watchFav(row, e) {
    if (!global.IntersectionObserver) { refreshFav(row, e); return; }
    if (!favWatch) {
      favWatch = new global.IntersectionObserver(function (seen, obs) {
        seen.forEach(function (s) {
          if (!s.isIntersecting) { return; }
          obs.unobserve(s.target);
          var id = s.target.getAttribute('data-id'), one = favAsk[id];
          delete favAsk[id];
          if (one && one.row === s.target) { refreshFav(one.row, one.e); }
        });
      }, { rootMargin: '400px 0px' });
    }
    favAsk[e.id] = { row: row, e: e };
    favWatch.observe(row);
  }

  function favRow(e, P) {
    if (favRows[e.id]) { return favRows[e.id]; }
    var wrap = global.ordparSearch.listRows([e], Object.create(null),
      { level: 2, mark: false, button: true });
    var row = wrap.firstChild;
    row.classList.add('ordpar-fav-row');
    var L = global.ordparLookup;
    var ask = !!(L && L.currentSnippets && e.word) && !isChecked(e);
    paintFav(row, e, ask);
    if (ask) { watchFav(row, e); }
    var rm = el('button', 'ordpar-result-btn ordpar-fav-remove', t('favourites.remove'));
    rm.type = 'button';
    var said = L && L.headParts
      ? L.headParts(e.word).parts.map(function (p) { return p.w; }).join(', ') : e.word;
    rm.setAttribute('aria-label', t('favourites.removeLabel', { word: said }));
    rm.addEventListener('click', function () {
      var next = row.nextElementSibling || row.previousElementSibling;
      var nextId = next ? next.getAttribute('data-id') : null;
      P.setFavourite(e, false);
      var target = nextId && doc.querySelector('.ordpar-fav-row[data-id="' + nextId + '"] .ordpar-fav-remove');
      var h = doc.querySelector('.ordpar-personal h1');
      if (target) { target.focus(); } else if (h) { h.focus(); }
    });
    row.insertBefore(rm, row.querySelector('.ordpar-row-panel'));
    favRows[e.id] = row;
    return row;
  }

  function syncFavs(box, list, P) {
    var want = list.map(function (e) { return favRow(e, P); });
    var active = doc.activeElement, lost = -1;
    Array.prototype.slice.call(box.children).forEach(function (r, i) {
      if (want.indexOf(r) !== -1) { return; }
      if (active && r.contains(active)) { lost = i; }
      box.removeChild(r);
      if (favWatch) { favWatch.unobserve(r); }
      delete favRows[r.getAttribute('data-id')];
    });
    want.forEach(function (r, i) {
      if (box.children[i] !== r) { box.insertBefore(r, box.children[i] || null); }
    });
    if (lost !== -1) {
      var to = box.children[Math.min(lost, box.children.length - 1)];
      var target = to ? to.querySelector('.ordpar-row-button') : doc.querySelector('.ordpar-personal h1');
      if (target) { target.focus(); }
    }
  }

  var favPage = null;
  function renderFavourites(main, fresh) {
    var P = global.ordparPersonal;
    var list = P ? P.favourites() : [];
    if (favPage && !fresh && main.contains(favPage.wrap)) {
      favPage.empty.hidden = list.length > 0;
      syncFavs(favPage.box, list, P);
      return;
    }
    favRows = Object.create(null);
    if (favWatch) { favWatch.disconnect(); favAsk = Object.create(null); }
    storeFavs();
    list = P ? P.favourites() : [];
    BUILD = main.getAttribute('data-ordpar-lines') || '';
    main.textContent = '';
    var wrap = el('div', 'ordpar-personal');
    var h1 = el('h1', null, t('favourites.title'));
    h1.tabIndex = -1;
    wrap.appendChild(h1);
    var nav = el('p', 'ordpar-personal-nav');
    var link = el('a', null, t('favourites.toHistory'));
    link.href = base() + 'history/';
    nav.appendChild(link);
    wrap.appendChild(nav);
    wrap.appendChild(el('p', 'ordpar-note', t('personal.device')));
    var empty = wrap.appendChild(el('p', 'ordpar-empty ordpar-personal-empty', t('favourites.empty')));
    empty.hidden = list.length > 0;
    var box = wrap.appendChild(el('div', 'ordpar-rows ordpar-fav-rows'));
    syncFavs(box, list, P);
    var tp = el('p', 'ordpar-transfer ordpar-transfer-link');
    var ta = el('a', null, t('transfer.link'));
    ta.href = base() + 'settings/#data';
    tp.appendChild(ta);
    wrap.appendChild(tp);
    var st = el('p', 'ordpar-personal-status');
    st.setAttribute('role', 'status');
    st.textContent = message;
    wrap.appendChild(st);
    main.appendChild(wrap);
    favPage = { wrap: wrap, box: box, empty: empty };
  }

  function render(main, kind, fresh) {
    if (kind === 'favourites') { renderFavourites(main, fresh); return; }
    var P = global.ordparPersonal;
    main.textContent = '';
    var wrap = el('div', 'ordpar-personal');
    var h1 = el('h1', null, t(kind + '.title'));
    h1.tabIndex = -1;
    wrap.appendChild(h1);
    var nav = el('p', 'ordpar-personal-nav');
    var link = el('a', null, t('history.toFavourites'));
    link.href = base() + 'favourites/';
    nav.appendChild(link);
    wrap.appendChild(nav);
    wrap.appendChild(el('p', 'ordpar-note', t('personal.device')));

    var list = P ? P.history() : [];
    if (!list.length) {
      wrap.appendChild(el('p', 'ordpar-empty ordpar-personal-empty', t('history.empty')));
    }
    var ul = el('ul', 'ordpar-personal-list');
    held = [];
    list.forEach(function (e) { ul.appendChild(searchRow(e)); });
    wrap.appendChild(ul);

    var st = el('p', 'ordpar-personal-status');
    st.setAttribute('role', 'status');
    st.textContent = message;

    if (list.length) {
      var actions = el('div', 'ordpar-personal-actions');
      var clear = el('button', 'ordpar-button is-quiet ordpar-history-clear', t('history.clear'));
      clear.type = 'button';
      clear.addEventListener('click', function () { confirmClear(clear); });
      actions.appendChild(clear);
      wrap.appendChild(actions);
    }
    wrap.appendChild(st);
    main.appendChild(wrap);
    fillHeld();
  }

  function confirmOnce(button, at, words, act) {
    if (button.hidden) { return; }
    button.hidden = true;
    var box = el('div', 'ordpar-confirm');
    box.setAttribute('role', 'group');
    var q = el('span', 'ordpar-confirm-text', words.text);
    q.id = 'ordpar-confirm-text';
    box.setAttribute('aria-labelledby', q.id);
    box.appendChild(q);
    var yes = el('button', 'ordpar-button ordpar-confirm-yes', words.yes);
    yes.type = 'button';
    var no = el('button', 'ordpar-button is-quiet ordpar-confirm-no', words.no);
    no.type = 'button';
    var back = function () {
      box.parentNode.removeChild(box);
      button.hidden = false;
      button.focus();
    };
    yes.addEventListener('click', function () { act(back); });
    no.addEventListener('click', back);
    box.appendChild(yes);
    box.appendChild(no);
    at.parentNode.insertBefore(box, at.nextSibling);
    no.focus();
  }

  function confirmClear(clear) {
    confirmOnce(clear, clear,
      { text: t('history.confirm'), yes: t('history.confirmYes'), no: t('history.cancel') },
      function () {
        say(t('history.cleared'));
        global.ordparPersonal.clearHistory();
        var h = doc.querySelector('.ordpar-personal h1');
        if (h) { h.focus(); }
      });
  }

  function start() {
    var main = doc.querySelector('[data-ordpar-personal]');
    if (!main) { return; }
    var kind = main.getAttribute('data-ordpar-personal') === 'history' ? 'history' : 'favourites';
    var draw = function (fresh) {
      doc.title = t(kind + '.title') + ' — ' + t('site.name');
      render(main, kind, fresh);
    };
    draw(true);
    if (global.ordparPersonal) { global.ordparPersonal.onChange(function () { draw(false); }); }
    if (shell() && shell().onChange) {
      var fresh = ['lang', 'nbonly', 'nbequiv', 'nbrows', 'labels'];
      shell().onChange(function (key) {
        if (key === 'render' || fresh.indexOf(key) !== -1) { draw(fresh.indexOf(key) !== -1); }
      });
    }
  }

  global.ordparConfirm = confirmOnce;

  function whenReady() { ((shell() && shell().ready) || Promise.resolve()).then(start); }
  if (doc.readyState === 'loading') { doc.addEventListener('DOMContentLoaded', whenReady); }
  else { whenReady(); }
}(typeof globalThis !== 'undefined' ? globalThis : this));
