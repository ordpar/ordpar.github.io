(function (global) {
  'use strict';

  var doc = global.document;
  var SECTIONS = ['style', 'article', 'search', 'data'];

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
    var st = doc.querySelector('.ordpar-settings-status');
    if (st) { st.textContent = text; }
  }

  var PRESETS = [
    { "id": "default", "values": {} },
    { "id": "plain", "values": { "levels": "off", "phraseorder": "alpha", "senseorder": "book", "audio": "off", "glossnums": "order", "glosslight": "off", "exlimit": "all" } },
    { "id": "english", "values": { "emph": "en", "formulas": "en", "exlimit": "3" } },
    { "id": "concise", "values": { "defs": "en", "exlimit": "2", "exmore": "on", "minicontent": "slim", "minispacing": "article", "nestminis": "inplace", "emph": "en", "formulas": "en" } },
    { "id": "learners", "values": { "exeye": "on", "emph": "no", "examples": "both", "exlimit": "3", "subsenses": "defs", "formulas": "both", "nestminis": "inplace", "levels": "on", "phraseorder": "level", "senseorder": "usage", "audiospeed": "90", "glossnums": "every", "glossmany": "cut" } }
  ];

  function articleSettings() {
    return shell().SETTINGS.filter(function (sp) { return sp.section === 'article' && !sp.layer; });
  }

  function presetValues(pr) {
    var out = {}, has = Object.prototype.hasOwnProperty;
    articleSettings().forEach(function (sp) {
      out[sp.key] = has.call(pr.values, sp.key) ? pr.values[sp.key] : sp.def;
    });
    shell().SETTINGS.forEach(function (sp) {
      if (sp.layer && has.call(pr.values, sp.key)) { out[sp.key] = pr.values[sp.key]; }
    });
    return out;
  }

  function matching() {
    var sh = shell();
    for (var i = 0; i < PRESETS.length; i++) {
      var want = presetValues(PRESETS[i]), same = true;
      for (var k in want) { if (sh.getSetting(k) !== want[k]) { same = false; break; } }
      if (same) { return PRESETS[i].id; }
    }
    return null;
  }

  function syncPresets() {
    var on = matching();
    Array.prototype.forEach.call(doc.querySelectorAll('button[data-preset]'), function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-preset') === on ? 'true' : 'false');
    });
  }

  var BY_PRESET = 'ordpar-by-preset';
  function byPreset() {
    try { var v = JSON.parse(global.localStorage.getItem(BY_PRESET) || '{}'); return v && typeof v === 'object' ? v : {}; }
    catch (e) { return {}; }
  }
  function saveByPreset(v) {
    try {
      if (Object.keys(v).length) { global.localStorage.setItem(BY_PRESET, JSON.stringify(v)); }
      else { global.localStorage.removeItem(BY_PRESET); }
    } catch (e) {  }
  }
  function forgetByPreset(key) {
    var v = byPreset();
    if (Object.prototype.hasOwnProperty.call(v, key)) { delete v[key]; saveByPreset(v); }
  }

  function applyPreset(pr) {
    var sh = shell(), want = presetValues(pr), waits = [], has = Object.prototype.hasOwnProperty;
    var by = byPreset(), layers = {};
    shell().SETTINGS.forEach(function (sp) { if (sp.layer) { layers[sp.key] = true; } });
    Object.keys(by).forEach(function (k) {
      if (has.call(want, k)) { return; }
      if (sh.getSetting(k) === by[k].set) { want[k] = by[k].was; }
      delete by[k];
    });
    Object.keys(want).forEach(function (k) {
      if (!layers[k] || !has.call(pr.values, k)) { return; }
      var now = sh.getSetting(k);
      if (now !== want[k]) { by[k] = { was: now, set: want[k] }; }
    });
    saveByPreset(by);
    for (var k in want) { waits.push(sh.setSetting(k, want[k])); }
    return Promise.all(waits).then(function () {
      sync();
      say(t('settings.presets.done', { name: t('settings.presets.' + pr.id) }));
    });
  }

  function presets() {
    var sec = el('section', 'ordpar-settings-section ordpar-presets');
    sec.id = 'presets';
    var h2 = el('h2');
    var title = h2.appendChild(el('span', null, t('settings.presets.title')));
    title.id = 'presets-title';
    sec.setAttribute('aria-labelledby', title.id);
    sec.appendChild(h2);
    var data = { hint: '', lines: PRESETS.map(function (pr) {
      return { label: t('settings.presets.' + pr.id), text: t('settings.presets.' + pr.id + '.note') };
    }), link: { href: '/help/#settings', text: t('settings.presets.helpLink') } };
    var hc = hintControl({ key: 'presets' }, data, sec, h2, t('settings.presets.title'));
    hc.button.setAttribute('aria-label', t('settings.presets.hintButton'));
    var p = el('p', 'ordpar-note ordpar-settings-intro', t('settings.presets.intro'));
    p.id = 'presets-intro';
    sec.setAttribute('aria-describedby', p.id);
    sec.appendChild(p);
    var row = el('div', 'ordpar-presets-row');
    var on = matching();
    PRESETS.forEach(function (pr) {
      var b = el('button', 'ordpar-button is-quiet ordpar-preset', t('settings.presets.' + pr.id));
      b.type = 'button';
      b.setAttribute('data-preset', pr.id);
      b.setAttribute('aria-pressed', pr.id === on ? 'true' : 'false');
      b.addEventListener('click', function () { applyPreset(pr); });
      row.appendChild(b);
    });
    sec.appendChild(row);
    return sec;
  }


  function choices(sp) {
    if (sp.key === 'colour') {
      return (shell().colours() || []).map(function (c) {
        return { value: c.id, label: c.name, colour: c };
      });
    }
    return sp.values.map(function (v) {
      var key = 'settings.' + sp.key + '.' + v;
      var label = sp.key === 'lang' ? t('lang.name') : (/^\d+$/.test(v) && t(key) === key ? v : t(key));
      return { value: v, label: label };
    });
  }


  function drawn(sp) {
    if (sp.gate === 'counting') { return global.ORDPAR_COUNTING === true; }
    return true;
  }

  function shown(sp) {
    var sh = shell();
    if (sp.key === 'exmore') { return sh.getSetting('exlimit') !== 'all'; }
    if (sp.key === 'exeyewhat') { return sh.getSetting('exeye') === 'on'; }
    if (sp.key === 'phraseorder') { return sh.getSetting('levels') === 'on'; }
    if (sp.key === 'glossmany') { return sh.getSetting('glossnums') !== 'off'; }
    if (sp.key === 'glossscroll') { return sh.getSetting('glosslight') === 'on'; }
    if (sp.key === 'nbequiv') { return sh.getSetting('nbonly') === 'on'; }
    if (sp.key === 'nbrows' || sp.key === 'nbhover') {
      return sh.getSetting('nbonly') === 'on' && sh.getSetting('nbequiv') === 'hidden';
    }
    return true;
  }

  function swatch(c) {
    var sw = el('span', 'ordpar-swatch');
    sw.setAttribute('aria-hidden', 'true');
    [c.day, c.night].forEach(function (col) {
      var s = el('span');
      s.style.background = col;
      sw.appendChild(s);
    });
    return sw;
  }

  function noteOf(sp, ch) {
    if (ch.colour) { return ch.colour.note || ''; }
    var nkey = 'settings.' + sp.key + '.' + ch.value + '.note';
    return t(nkey) !== nkey ? t(nkey) : '';
  }

  var HELP_LINKS = { levels: '/help/#cefr-levels', senseorder: '/help/#the-order-of-the-senses' };

  function hintOf(sp, list) {
    var hkey = 'settings.' + sp.key + '.hint';
    var hint = t(hkey) !== hkey ? t(hkey) : '';
    var lines = [];
    (list || choices(sp)).forEach(function (ch) {
      var n = noteOf(sp, ch);
      if (n) { lines.push({ label: ch.label, text: n }); }
    });
    if (!hint && !lines.length) { return null; }
    var out = { hint: hint, lines: lines };
    if (HELP_LINKS[sp.key]) { out.link = { href: HELP_LINKS[sp.key], text: t('settings.' + sp.key + '.helpLink') }; }
    return out;
  }


  var openHint = null;
  var leaveTimer = null;

  function hintShow(h, pinned) {
    if (leaveTimer) { clearTimeout(leaveTimer); leaveTimer = null; }
    if (openHint === h) { h.pinned = h.pinned || pinned; if (h.pinned) { guardPin(h); } return; }
    if (openHint) { hintHide(openHint); }
    var box = el('span', 'ordpar-hint-box');
    if (h.data.hint) { box.appendChild(el('span', 'ordpar-hint-line', h.data.hint)); }
    h.data.lines.forEach(function (ln) {
      var row = el('span', 'ordpar-hint-line');
      row.appendChild(el('strong', null, ln.label + ':'));
      row.appendChild(doc.createTextNode(' ' + ln.text));
      box.appendChild(row);
    });
    if (h.data.link) {
      var more = el('a', null, h.data.link.text);
      more.href = h.data.link.href;
      box.appendChild(el('span', 'ordpar-hint-line')).appendChild(more);
    }
    h.live.appendChild(box);
    h.button.setAttribute('aria-expanded', 'true');
    h.pinned = pinned;
    openHint = h;
    if (pinned) { guardPin(h); }
    hintPlace(h, box);
  }

  function guard() { return shell() && shell().hintGuard; }
  function guardPin(h) {
    var g = guard();
    if (g) { g.pin(h.wrap, function () { hintHide(h); }); }
  }

  function hintHide(h) {
    if (!h) { return; }
    h.live.textContent = '';
    h.button.setAttribute('aria-expanded', 'false');
    h.pinned = false;
    if (guard()) { guard().unpin(h.wrap); }
    if (openHint === h) { openHint = null; }
  }

  function hintPlace(h, box) {
    if (!box.getBoundingClientRect) { return; }
    var f = h.field.getBoundingClientRect(), b = h.button.getBoundingClientRect();
    box.style.top = Math.round(b.bottom - f.top + 4) + 'px';
    var w = box.getBoundingClientRect().width;
    box.style.left = Math.round(Math.max(0, Math.min(b.left - f.left, f.width - w))) + 'px';
  }

  function hovered(node) {
    try { return node.matches(':hover'); } catch (e) { return false; }
  }

  function hintControl(sp, data, group, legend, name) {
    var wrap = el('span', 'ordpar-hint');
    var button = el('button', 'ordpar-hint-button', '?');
    button.type = 'button';
    button.setAttribute('aria-label', t('settings.hintButton', { title: name }));
    button.setAttribute('aria-expanded', 'false');
    var live = el('span', 'ordpar-hint-live');
    live.id = 'ordpar-' + sp.key + '-hint';
    live.setAttribute('role', 'status');
    button.setAttribute('aria-controls', live.id);
    wrap.appendChild(button);
    wrap.appendChild(live);
    legend.appendChild(doc.createTextNode(' '));
    legend.appendChild(wrap);
    var h = { wrap: wrap, button: button, live: live, field: group, data: data, pinned: false, quiet: false };
    button.addEventListener('click', function () {
      if (openHint === h && h.pinned) { hintHide(h); h.quiet = hovered(wrap); } else { hintShow(h, true); }
    });
    wrap.addEventListener('pointerenter', function (e) {
      if (e.pointerType !== 'mouse') { return; }
      if (openHint === h) { if (leaveTimer) { clearTimeout(leaveTimer); leaveTimer = null; } return; }
      if (h.quiet || (openHint && openHint.pinned)) { return; }
      hintShow(h, false);
    });
    wrap.addEventListener('pointerleave', function (e) {
      if (e.pointerType !== 'mouse') { return; }
      h.quiet = false;
      if (openHint !== h || h.pinned) { return; }
      leaveTimer = setTimeout(function () {
        leaveTimer = null;
        if (openHint === h && !h.pinned) { hintHide(h); }
      }, 200);
    });
    return h;
  }

  function field(sp, subId) {
    var group = el('fieldset', 'ordpar-field');
    var legend = el('legend');
    var title = el('span', 'ordpar-field-title', t('settings.' + sp.key));
    title.id = 'ordpar-' + sp.key + '-legend';
    legend.appendChild(title);
    group.appendChild(legend);
    group.setAttribute('aria-labelledby', (subId ? subId + ' ' : '') + title.id);
    var list = choices(sp);
    var data = hintOf(sp, list);
    if (data) {
      var name = (subId && sp.sub ? t('settings.sub.' + sp.sub) + ', ' : '') + t('settings.' + sp.key);
      hintControl(sp, data, group, legend, name);
    }
    group.setAttribute('data-setting', sp.key);
    group.hidden = !shown(sp);
    var current = shell().getSetting(sp.key);
    if (sp.control === 'select') {
      var box = el('div', 'ordpar-select');
      var select = el('select');
      select.id = 'ordpar-' + sp.key;
      select.setAttribute('data-key', sp.key);
      select.setAttribute('aria-labelledby', (subId ? subId + ' ' : '') + title.id);
      list.forEach(function (ch) {
        var opt = el('option', null, ch.label);
        opt.value = ch.value;
        opt.selected = current === ch.value;
        select.appendChild(opt);
      });
      select.addEventListener('change', function () { forgetByPreset(sp.key); shell().setSetting(sp.key, select.value); });
      box.appendChild(select);
      group.appendChild(box);
      return group;
    }
    list.forEach(function (ch) {
      var id = 'ordpar-' + sp.key + '-' + ch.value;
      var wrap = el('div', 'ordpar-radio');
      var input = el('input');
      input.type = 'radio';
      input.name = 'ordpar-' + sp.key;
      input.value = ch.value;
      input.id = id;
      input.checked = current === ch.value;
      input.setAttribute('data-key', sp.key);
      input.addEventListener('change', function () {
        if (input.checked) { forgetByPreset(sp.key); shell().setSetting(sp.key, ch.value); }
      });
      var label = el('label');
      label.htmlFor = id;
      if (ch.colour) { label.appendChild(swatch(ch.colour)); label.appendChild(doc.createTextNode(' ')); }
      label.appendChild(doc.createTextNode(ch.label));
      wrap.appendChild(input);
      wrap.appendChild(label);
      var noteText = noteOf(sp, ch);
      if (noteText) {
        var note = el('span', 'ordpar-choice-note', noteText);
        note.id = id + '-note';
        note.hidden = true;
        input.setAttribute('aria-describedby', note.id);
        wrap.appendChild(note);
      }
      group.appendChild(wrap);
    });
    return group;
  }

  function sync() {
    var sh = shell();
    Array.prototype.forEach.call(doc.querySelectorAll('input[data-key]'), function (input) {
      input.checked = sh.getSetting(input.getAttribute('data-key')) === input.value;
    });
    Array.prototype.forEach.call(doc.querySelectorAll('select[data-key]'), function (select) {
      select.value = sh.getSetting(select.getAttribute('data-key'));
    });
    sh.SETTINGS.forEach(function (sp) {
      var group = doc.querySelector('fieldset[data-setting="' + sp.key + '"]');
      if (group) { group.hidden = !shown(sp); }
    });
    if (query) { filter(); }
    syncPresets();
  }


  function exportText(P) {
    var sh = shell();
    return JSON.stringify(P.exportData(sh ? sh.getSetting : null), null, 1) + '\n';
  }

  function shareables(text, name) {
    var nav = global.navigator || {};
    if (!nav.share || !nav.canShare || typeof global.File !== 'function') { return []; }
    var tries = [[name, 'text/plain'], [name.replace(/\.txt$/, '.json'), 'application/json']];
    var out = [];
    for (var i = 0; i < tries.length; i++) {
      try {
        var f = new global.File([text], tries[i][0], { type: tries[i][1] });
        if (nav.canShare({ files: [f] })) { out.push(f); }
      } catch (e) {  }
    }
    return out;
  }

  function errorText(err) {
    return err ? (err.name || 'Error') + ': ' + (err.message || String(err)) : 'unknown';
  }

  function shareFile(files, text, name) {
    var file = files[0];
    global.navigator.share({ files: [file], title: name }).catch(function (err) {
      if (err && err.name === 'AbortError') { return; }
      if (files.length > 1) { shareFile(files.slice(1), text, name); return; }
      download(text, name);
      say(t('transfer.shareFailed', { error: errorText(err), name: name }));
    });
  }

  function download(text, name) {
    var blob = new global.Blob([text], { type: 'text/plain' });
    var url = global.URL.createObjectURL(blob);
    var a = el('a');
    a.href = url;
    a.download = name;
    a.hidden = true;
    doc.body.appendChild(a);
    a.click();
    doc.body.removeChild(a);
    global.setTimeout(function () { global.URL.revokeObjectURL(url); }, 2000);
  }

  function readFile(file) {
    if (file.text) { return file.text(); }
    return new Promise(function (resolve, reject) {
      var r = new global.FileReader();
      r.onload = function () { resolve(String(r.result)); };
      r.onerror = reject;
      r.readAsText(file);
    });
  }

  function transfer() {
    var P = global.ordparPersonal;
    var box = el('fieldset', 'ordpar-field ordpar-transfer');
    box.appendChild(el('legend', null, t('transfer.title')));
    if (!P) { return box; }
    box.appendChild(el('p', 'ordpar-note', t('transfer.intro')));
    var actions = el('div', 'ordpar-settings-actions');

    var exp = el('button', 'ordpar-button is-quiet ordpar-export', t('transfer.export'));
    exp.type = 'button';
    exp.addEventListener('click', function () {
      var name = P.exportName(new Date());
      download(exportText(P), name);
      say(t('transfer.exported', { name: name }));
    });
    actions.appendChild(exp);

    var probe = shareables('{}', P.exportName(new Date()));
    if (probe.length) {
      var send = el('button', 'ordpar-button is-quiet ordpar-share-file', t('transfer.share'));
      send.type = 'button';
      send.addEventListener('click', function () {
        var name = P.exportName(new Date());
        var text = exportText(P);
        var files = shareables(text, name);
        if (!files.length) { download(text, name); say(t('transfer.exported', { name: name })); return; }
        shareFile(files, text, name);
      });
      actions.appendChild(send);
    }

    var input = el('input', 'ordpar-import-input');
    input.type = 'file';
    input.accept = '.json,.txt,application/json,text/plain';
    input.hidden = true;
    input.id = 'ordpar-import-file';
    var imp = el('button', 'ordpar-button is-quiet ordpar-import', t('transfer.import'));
    imp.type = 'button';
    imp.addEventListener('click', function () { input.click(); });
    input.addEventListener('change', function () {
      var file = input.files && input.files[0];
      input.value = '';
      if (!file) { return; }
      readFile(file).then(function (text) {
        var res = P.importText(text);
        if (!res.ok) { say(t('transfer.' + res.error)); return; }
        say(t('transfer.done', { f: res.added.favourites, h: res.added.history }));
        var sh = shell();
        if (sh && sh.applyAll) { sh.applyAll(); }
      }, function () { say(t('transfer.parse')); });
    });
    actions.appendChild(imp);
    actions.appendChild(input);
    box.appendChild(actions);
    return box;
  }

  function stored() {
    var box = el('fieldset', 'ordpar-field ordpar-stored');
    box.appendChild(el('legend', null, t('settings.storedTitle')));
    box.appendChild(el('p', 'ordpar-note', t('settings.stored')));
    var row = el('div', 'ordpar-settings-actions');
    var reset = el('button', 'ordpar-button ordpar-settings-reset', t('settings.reset'));
    reset.type = 'button';
    reset.addEventListener('click', function () {
      saveByPreset({});
      Promise.resolve(shell().resetSettings()).then(function () { sync(); say(t('settings.resetDone')); });
    });
    var wipe = el('button', 'ordpar-button ordpar-settings-delete', t('settings.delete'));
    wipe.type = 'button';
    wipe.addEventListener('click', function () {
      global.ordparConfirm(wipe, row,
        { text: t('settings.deleteConfirm'), yes: t('settings.deleteYes'), no: t('settings.deleteNo') },
        function (back) {
          shell().deleteStoredData();
          sync();
          say(t('settings.deleted'));
          back();
        });
    });
    row.appendChild(reset);
    row.appendChild(wipe);
    box.appendChild(row);
    box.appendChild(el('p', 'ordpar-note ordpar-reset-note', t('settings.resetNote')));
    box.appendChild(el('p', 'ordpar-note ordpar-reset-note', t('settings.deleteNote')));
    popup(box);
    return box;
  }

  function popup(box) {
    var row = el('div', 'ordpar-settings-actions ordpar-popup-actions');
    var btn = el('button', 'ordpar-button ordpar-settings-popup', t('settings.popup'));
    btn.type = 'button';
    row.appendChild(btn);
    box.appendChild(row);
    var note = el('p', 'ordpar-note ordpar-reset-note ordpar-popup-note');
    shell().linkText(note, t('settings.popupNote'), base() + 'more/#popup');
    box.appendChild(note);
    var line = el('div', 'ordpar-code ordpar-popup-line');
    var code = el('code');
    line.appendChild(code);
    line.hidden = true;
    box.appendChild(line);
    btn.addEventListener('click', function () {
      var sh = shell(), text = sh.popupAddress();
      code.textContent = text;
      sh.copyText(text, code, function () { line.hidden = false; }).then(function (ok) {
        if (ok) { say(t('settings.popupDone')); }
      });
    });
  }


  var NEEDS = { exmore: 'exlimit', exeyewhat: 'exeye', phraseorder: 'levels', glossmany: 'glossnums',
    glossscroll: 'glosslight', nbequiv: 'nbonly', nbrows: 'nbequiv', nbhover: 'nbequiv' };

  var query = '';
  var foldsBefore = null;

  function plain(s) {
    s = String(s == null ? '' : s).toLowerCase();
    if (s.normalize) { s = s.normalize('NFD').replace(/\p{M}+/gu, ''); }
    return ' ' + s.replace(/[^\p{L}\p{N}]+/gu, ' ').trim() + ' ';
  }

  function matches(q, text) {
    var words = plain(q).trim(), hay = plain(text);
    return !!words && words.split(' ').every(function (w) { return hay.indexOf(' ' + w) !== -1; });
  }

  function findWords(key) {
    var k = 'settings.find.words.' + key;
    return t(k) !== k ? t(k) : '';
  }

  function findText(sp) {
    var h = hintOf(sp);
    return {
      names: [t('settings.section.' + sp.section), sp.sub ? t('settings.sub.' + sp.sub) : '', t('settings.' + sp.key),
        findWords(sp.key)].concat(choices(sp).map(function (c) { return c.label; })).join(' \n '),
      says: h ? [h.hint].concat(h.lines.map(function (l) { return l.text; })).join(' \n ') : ''
    };
  }

  function finding(q, extra) {
    var items = shell().SETTINGS.filter(drawn).map(function (sp) {
      var x = findText(sp);
      return { key: sp.key, names: x.names, says: x.says };
    }).concat(extra || []);
    var hit = items.filter(function (x) { return matches(q, x.names); });
    if (!hit.length) { hit = items.filter(function (x) { return matches(q, x.says); }); }
    var keys = {};
    hit.forEach(function (x) {
      for (var k = x.key; k && !keys[k]; k = NEEDS[k]) { keys[k] = true; }
    });
    return keys;
  }

  function each(root, sel, fn) { Array.prototype.forEach.call(root.querySelectorAll(sel), fn); }
  function mark(node, off) {
    if (off) { node.setAttribute('data-nomatch', ''); } else { node.removeAttribute('data-nomatch'); }
  }

  function boxes(wrap) {
    var out = [];
    var add = function (node, key) {
      var names = [findWords(key)];
      each(node, 'h2 > span, h3, legend, button', function (n) { names.push(n.textContent); });
      out.push({ key: '#' + key, names: names.join(' \n '), says: node.textContent, node: node });
    };
    var pre = wrap.querySelector('#presets');
    if (pre) { add(pre, 'presets'); }
    var data = wrap.querySelector('#data');
    Array.prototype.forEach.call(data ? data.children : [], function (n) {
      if (n.tagName === 'H2' || n.hasAttribute('data-setting') || n.querySelector('fieldset[data-setting]')) { return; }
      add(n, n.classList.contains('ordpar-stored') ? 'stored' : n.classList.contains('ordpar-transfer') ? 'transfer' : 'offline');
    });
    return out;
  }

  function filter() {
    var wrap = doc.querySelector('.ordpar-settings-page');
    var count = wrap && wrap.querySelector('.ordpar-settings-find p');
    if (!count) { return; }
    var on = !!plain(query).trim();
    var folds = wrap.querySelectorAll('details[data-fold]');
    if (openHint) { hintHide(openHint); }
    if (on && !foldsBefore) { foldsBefore = openFolds(wrap); }
    var others = on ? boxes(wrap) : [];
    var keys = on ? finding(query, others) : {};
    var n = 0;
    each(wrap, '[data-nomatch]', function (x) { mark(x, false); });
    if (on) {
      each(wrap, 'fieldset[data-setting]', function (f) {
        var hit = keys[f.getAttribute('data-setting')];
        mark(f, !hit);
        if (hit && !f.hidden) { n += 1; }
      });
      others.forEach(function (x) { mark(x.node, !keys[x.key]); if (keys[x.key]) { n += 1; } });
      var left = function (box) {
        return Array.prototype.some.call(box.querySelectorAll('fieldset'), function (f) {
          return !f.hidden && !f.hasAttribute('data-nomatch');
        });
      };
      each(wrap, '.ordpar-settings-sub', function (s) { mark(s, !left(s)); });
      SECTIONS.forEach(function (id) {
        var s = doc.getElementById(id);
        if (s) { mark(s, !left(s) && !others.some(function (x) { return keys[x.key] && s.contains(x.node); })); }
      });
      mark(wrap.querySelector('nav'), true);
    }
    Array.prototype.forEach.call(folds, function (d) {
      if (on) { d.open = !d.parentNode.hasAttribute('data-nomatch'); }
      else if (foldsBefore) { d.open = !!foldsBefore[d.getAttribute('data-fold')]; }
    });
    if (!on) { foldsBefore = null; }
    count.textContent = !on ? '' : n ? shell().tn('settings.find.count', n)
      : t('settings.find.none', { q: query.trim() });
  }

  function finder() {
    var box = el('div', 'ordpar-settings-find');
    box.setAttribute('role', 'search');
    var row = box.appendChild(el('div', 'ordpar-combobox'));
    var input = el('input');
    input.type = 'text';
    input.id = 'ordpar-settings-q';
    input.placeholder = t('settings.find.label');
    input.setAttribute('aria-label', t('settings.find.label'));
    input.setAttribute('autocomplete', 'off');
    input.setAttribute('spellcheck', 'false');
    input.setAttribute('enterkeyhint', 'search');
    input.value = query;
    var clear = el('button', 'ordpar-clear', '×');
    clear.type = 'button';
    clear.setAttribute('aria-label', t('search.clear'));
    var set = function (v) { query = v; if (input.value !== v) { input.value = v; } filter(); };
    input.addEventListener('input', function () { set(input.value); });
    input.addEventListener('keydown', function (e) {
      if ((e.key === 'Escape' || e.key === 'Esc') && input.value) { e.preventDefault(); set(''); }
    });
    clear.addEventListener('click', function () { set(''); input.focus(); });
    row.appendChild(input);
    row.appendChild(clear);
    var count = box.appendChild(el('p', 'ordpar-note'));
    count.setAttribute('role', 'status');
    return box;
  }

  function unfilter() {
    if (!query) { return; }
    query = '';
    var input = doc.getElementById('ordpar-settings-q');
    if (input) { input.value = ''; }
    filter();
  }


  function backLink() {
    var p = el('p', 'ordpar-back-row');
    var a = el('a', 'ordpar-back');
    a.href = base();
    var arrow = el('span', null, '← ');
    arrow.setAttribute('aria-hidden', 'true');
    a.appendChild(arrow);
    a.appendChild(doc.createTextNode(t('settings.back')));
    a.addEventListener('click', function (e) {
      var ref = doc.referrer;
      var same = false;
      try { same = !!ref && new URL(ref).origin === global.location.origin; } catch (x) {  }
      if (same && global.history.length > 1) { e.preventDefault(); global.history.back(); }
    });
    p.appendChild(a);
    return p;
  }

  function intro(box, h3, sub) {
    var key = 'settings.sub.' + sub + '.intro';
    if (t(key) === key) { return null; }
    var p = el('p', 'ordpar-note ordpar-settings-intro', t(key));
    p.id = h3.id.replace(/-title$/, '-intro');
    box.appendChild(p);
    box.setAttribute('role', 'group');
    box.setAttribute('aria-labelledby', h3.id);
    box.setAttribute('aria-describedby', p.id);
    return p;
  }

  function fold(div, h3, name, wasOpen) {
    var det = el('details', 'ordpar-settings-fold ordpar-settings-subfold');
    det.setAttribute('data-fold', name);
    det.open = !!wasOpen[name];
    det.appendChild(el('summary')).appendChild(h3);
    div.appendChild(det);
    return det;
  }

  function openFolds(main) {
    var out = {};
    Array.prototype.forEach.call(main.querySelectorAll('details[data-fold]'), function (d) {
      if (d.open) { out[d.getAttribute('data-fold')] = true; }
    });
    return out;
  }

  function render(main) {
    var sh = shell();
    openHint = null;
    var wasOpen = openFolds(main);
    main.textContent = '';
    var wrap = el('div', 'ordpar-settings-page');
    wrap.appendChild(backLink());
    var h1 = el('h1', null, t('settings.title'));
    h1.tabIndex = -1;
    wrap.appendChild(h1);
    wrap.appendChild(el('p', 'ordpar-note', t('settings.applied')));
    wrap.appendChild(finder());

    var jump = el('nav');
    jump.setAttribute('aria-label', t('settings.jump'));
    var ul = el('ul', 'ordpar-jump');
    SECTIONS.forEach(function (id) {
      var a = el('a', null, t('settings.section.' + id));
      a.href = '#' + id;
      ul.appendChild(el('li')).appendChild(a);
    });
    jump.appendChild(ul);
    wrap.appendChild(jump);
    wrap.appendChild(presets());

    SECTIONS.forEach(function (id) {
      var sec = el('section', 'ordpar-settings-section');
      sec.id = id;
      var h2 = el('h2', null, t('settings.section.' + id));
      h2.id = id + '-title';
      sec.setAttribute('aria-labelledby', h2.id);
      sec.appendChild(h2);
      var sub = null, box = sec, late = [];
      sh.SETTINGS.forEach(function (sp) {
        if (sp.section !== id || !drawn(sp)) { return; }
        if (sp.key === 'colour' && !(sh.colours() || []).length) { return; }
        if (id === 'data' && !sp.sub) { late.push(sp); return; }
        if ((sp.sub || null) !== sub) {
          sub = sp.sub || null;
          box = sec;
          if (sub) {
            var div = el('div', 'ordpar-settings-sub');
            var h3 = el('h3', null, t('settings.sub.' + sub));
            h3.id = id + '-' + sub + '-title';
            if (id === 'article') { box = fold(div, h3, id + '-' + sub, wasOpen); }
            else { div.appendChild(h3); box = div; }
            intro(box, h3, sub);
            sec.appendChild(div);
          }
        }
        box.appendChild(field(sp, sub ? id + '-' + sub + '-title' : null));
      });
      if (id === 'data') {
        if (global.ordparOffline) {
          try { sec.appendChild(global.ordparOffline.section(t, sh.lang)); } catch (e) {  }
        }
        sec.appendChild(transfer());
        late.forEach(function (sp) { sec.appendChild(field(sp, null)); });
        sec.appendChild(stored());
      }
      wrap.appendChild(sec);
    });

    var st = el('p', 'ordpar-settings-status');
    st.setAttribute('role', 'status');
    st.textContent = message;
    wrap.appendChild(st);
    main.appendChild(wrap);
    if (query) { filter(); }
  }

  function start() {
    var main = doc.querySelector('[data-ordpar-settings]');
    if (!main || !shell()) { return; }
    var draw = function () {
      doc.title = t('settings.title') + ' — ' + t('site.name');
      render(main);
    };
    draw();
    var go = function (hash) { if (hash) { unfilter(); } if (shell().openFold) { shell().openFold(hash); } };
    go(global.location.hash);
    global.addEventListener('hashchange', function () { go(global.location.hash); });
    doc.addEventListener('click', function (e) {
      var a = e.target && e.target.closest && e.target.closest('a[href*="#"]');
      if (!a || !a.hash || a.hash !== global.location.hash) { return; }
      if (a.host !== global.location.host || a.pathname !== global.location.pathname) { return; }
      go(a.hash);
    });
    shell().onChange(function (key) {
      if (key === 'lang') { draw(); } else { sync(); }
    });
    global.addEventListener('storage', function (e) {
      if (!e || e.key == null || shell().KEYS.indexOf(e.key) !== -1) { sync(); }
    });
    doc.addEventListener('pointerdown', function (e) {
      if (openHint && !openHint.pinned && !(e.target && openHint.wrap.contains(e.target))) { hintHide(openHint); }
    });
    doc.addEventListener('keydown', function (e) {
      if (openHint && (e.key === 'Escape' || e.key === 'Esc')) {
        var h = openHint;
        hintHide(h);
        h.quiet = hovered(h.wrap);
        if (h.wrap.contains(doc.activeElement) && doc.activeElement !== h.button) { h.button.focus(); }
      }
    });
  }

  global.ordparSettings = { noteOf: noteOf, hintOf: hintOf, field: field, intro: intro, fold: fold, drawn: drawn, shown: shown,
    finding: finding, NEEDS: NEEDS,
    PRESETS: PRESETS, presetValues: presetValues, matching: matching };

  function whenReady() { ((shell() && shell().ready) || Promise.resolve()).then(start); }
  if (doc.readyState === 'loading') { doc.addEventListener('DOMContentLoaded', whenReady); }
  else { whenReady(); }
}(typeof globalThis !== 'undefined' ? globalThis : this));
