(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PlaigroundI18n = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
  'use strict';

  var STORAGE_KEY = 'plaiground.lang';
  var LOCALES = ['en', 'es', 'pt', 'fr'];
  var HTML_LANG = { en: 'en', es: 'es', pt: 'pt-BR', fr: 'fr' };
  var current = 'en';
  var started = false;

  function mergePacks(base, extra) {
    var out = { en: {}, es: {}, pt: {}, fr: {} };
    LOCALES.forEach(function (locale) {
      var fromBase = (base && base[locale]) || {};
      var fromExtra = (extra && extra[locale]) || {};
      Object.keys(fromBase).forEach(function (key) { out[locale][key] = fromBase[key]; });
      Object.keys(fromExtra).forEach(function (key) { out[locale][key] = fromExtra[key]; });
    });
    return out;
  }

  function strings() {
    var base = null;
    var extra = null;
    if (root && root.PlaigroundI18nStrings) base = root.PlaigroundI18nStrings;
    if (root && root.PlaigroundI18nPages) extra = root.PlaigroundI18nPages;
    if (typeof require === 'function') {
      try { if (!base) base = require('./i18n-strings'); } catch (err) {}
      try { if (!extra) extra = require('./i18n-pages'); } catch (err2) {}
    }
    if (!base) base = { en: {}, es: {}, pt: {}, fr: {} };
    return extra ? mergePacks(base, extra) : base;
  }

  function normalize(code) {
    var raw = String(code || '').trim().toLowerCase().replace('_', '-');
    if (!raw) return '';
    if (raw === 'pt-br' || raw.indexOf('pt') === 0) return 'pt';
    if (raw.indexOf('es') === 0) return 'es';
    if (raw.indexOf('fr') === 0) return 'fr';
    if (raw.indexOf('en') === 0) return 'en';
    return '';
  }

  function queryLang(search) {
    var q = String(search || '');
    if (q.charAt(0) === '?') q = q.slice(1);
    var parts = q.split('&');
    for (var i = 0; i < parts.length; i += 1) {
      var pair = parts[i].split('=');
      if (decodeURIComponent(pair[0] || '') === 'lang') {
        return normalize(decodeURIComponent(pair[1] || ''));
      }
    }
    return '';
  }

  function detectFromNavigator(nav) {
    var list = [];
    if (nav && nav.languages && nav.languages.length) {
      for (var i = 0; i < nav.languages.length; i += 1) list.push(nav.languages[i]);
    }
    if (nav && nav.language) list.push(nav.language);
    for (var j = 0; j < list.length; j += 1) {
      var hit = normalize(list[j]);
      if (hit) return hit;
    }
    return 'en';
  }

  function pathLang(pathname) {
    var path = String(pathname || '').replace(/\/+$/, '') || '/';
    if (path === '/es') return 'es';
    if (path === '/pt') return 'pt';
    if (path === '/fr') return 'fr';
    return '';
  }

  function resolveLang(opts) {
    var options = opts || {};
    var fromQuery = queryLang(options.search);
    if (fromQuery) return fromQuery;
    var fromPath = pathLang(options.pathname);
    if (fromPath) return fromPath;
    var stored = '';
    try {
      stored = options.storage && options.storage.getItem ? options.storage.getItem(STORAGE_KEY) : '';
    } catch (err) {}
    var fromStore = normalize(stored);
    if (fromStore) return fromStore;
    return detectFromNavigator(options.navigator);
  }

  function t(key, lang) {
    var pack = strings();
    var locale = LOCALES.indexOf(lang) === -1 ? current : lang;
    var table = pack[locale] || pack.en || {};
    if (table[key]) return table[key];
    if (pack.en && pack.en[key]) return pack.en[key];
    return '';
  }

  function persist(lang, storage) {
    try {
      if (storage && storage.setItem) storage.setItem(STORAGE_KEY, lang);
    } catch (err) {}
  }

  function setDocumentLang(doc, lang) {
    if (doc && doc.documentElement) doc.documentElement.lang = HTML_LANG[lang] || 'en';
  }

  function applyAttr(nodes, attr, prop, lang) {
    for (var i = 0; i < nodes.length; i += 1) {
      var el = nodes[i];
      var key = el.getAttribute(attr);
      var value = t(key, lang);
      if (!value) continue;
      if (prop === 'text') el.textContent = value;
      else el.setAttribute(prop, value);
    }
  }

  function chromeMap() {
    var pack = strings().en || {};
    var map = {};
    Object.keys(pack).forEach(function (key) {
      if (/^(nav|footer|dash|common)\./.test(key) || key === 'home.people') {
        map[pack[key]] = key;
      }
    });
    map['All free, all ways.'] = 'common.allFree';
    map['All Free, All Ways'] = 'common.allFreeTitle';
    map['Join free'] = 'nav.joinFree';
    map['Release Now'] = 'nav.releaseNow';
    map['Log in'] = 'nav.login';
    map['Sign in'] = 'footer.signIn';
    map['Cover Art'] = 'nav.coverArt';
    map['Battle the Bot'] = 'nav.battle';
    map['Song Lab'] = 'nav.songLab';
    return map;
  }

  function applyChrome(doc, lang) {
    if (!doc || !doc.querySelectorAll) return;
    var map = chromeMap();
    var roots = doc.querySelectorAll('header.nav, .nav-drawer, footer, .side, .side-nav, .flow-top, .topbar, .start-nav, .start-foot, .page, main');
    for (var r = 0; r < roots.length; r += 1) {
      var nodes = roots[r].querySelectorAll('a, button, h1, h2, h3, h4, p, span, small, label, th');
      for (var i = 0; i < nodes.length; i += 1) {
        var el = nodes[i];
        if (el.getAttribute('data-i18n') || el.getAttribute('data-lang-switch') || el.closest && el.closest('[data-lang-switch]')) continue;
        if (el.children && el.children.length) continue;
        var text = String(el.textContent || '').replace(/\s+/g, ' ').trim();
        var key = map[text] || map[el.getAttribute('data-i18n-src') || ''];
        if (!key && el.getAttribute('data-i18n-src')) key = map[el.getAttribute('data-i18n-src')];
        if (!el.getAttribute('data-i18n-src') && map[text]) el.setAttribute('data-i18n-src', text);
        key = map[el.getAttribute('data-i18n-src') || text];
        if (!key) continue;
        var next = t(key, lang);
        if (next) el.textContent = next;
      }
      var ariaNodes = roots[r].querySelectorAll('[aria-label]');
      for (var a = 0; a < ariaNodes.length; a += 1) {
        var node = ariaNodes[a];
        if (node.getAttribute('data-i18n-aria')) continue;
        var label = node.getAttribute('aria-label');
        if (label === 'Open menu') node.setAttribute('aria-label', t('nav.openMenu', lang));
        if (label === 'Primary') node.setAttribute('aria-label', t('nav.primary', lang));
        if (label === 'Talk to Plai, pronounced PLAY') node.setAttribute('aria-label', t('dash.talkAria', lang));
        if (label === 'Text to Plai, text only, microphone stays off') node.setAttribute('aria-label', t('dash.textAria', lang));
      }
    }
  }

  function apply(doc, lang) {
    var documentRef = doc || (root && root.document);
    if (!documentRef || !documentRef.querySelectorAll) return;
    var locale = lang || current;
    applyAttr(documentRef.querySelectorAll('[data-i18n]'), 'data-i18n', 'text', locale);
    applyAttr(documentRef.querySelectorAll('[data-i18n-placeholder]'), 'data-i18n-placeholder', 'placeholder', locale);
    applyAttr(documentRef.querySelectorAll('[data-i18n-aria]'), 'data-i18n-aria', 'aria-label', locale);
    applyAttr(documentRef.querySelectorAll('[data-i18n-title]'), 'data-i18n-title', 'title', locale);
    applyAttr(documentRef.querySelectorAll('[data-i18n-script]'), 'data-i18n-script', 'data-hw-script', locale);
    applyChrome(documentRef, locale);
    setDocumentLang(documentRef, locale);
    var notes = documentRef.querySelectorAll('.legal-lang-note, .split-legal-note');
    for (var n = 0; n < notes.length; n += 1) notes[n].hidden = locale === 'en';
    syncSwitchers(documentRef, locale);
  }

  function makeSwitcher(doc, lang) {
    var wrap = doc.createElement('div');
    wrap.className = 'lang-switch';
    wrap.setAttribute('data-lang-switch', '1');
    wrap.setAttribute('role', 'group');
    wrap.setAttribute('aria-label', t('lang.label', lang));
    LOCALES.forEach(function (code) {
      var btn = doc.createElement('button');
      btn.type = 'button';
      btn.className = 'lang-switch-btn' + (code === lang ? ' is-on' : '');
      btn.setAttribute('data-lang', code);
      btn.setAttribute('aria-pressed', code === lang ? 'true' : 'false');
      btn.textContent = t('lang.' + code, lang);
      btn.addEventListener('click', function () {
        setLang(code, { persist: true, doc: doc });
      });
      wrap.appendChild(btn);
    });
    return wrap;
  }

  function syncSwitchers(doc, lang) {
    if (!doc || !doc.querySelectorAll) return;
    var groups = doc.querySelectorAll('[data-lang-switch]');
    for (var i = 0; i < groups.length; i += 1) {
      groups[i].setAttribute('aria-label', t('lang.label', lang));
      var buttons = groups[i].querySelectorAll('[data-lang]');
      for (var b = 0; b < buttons.length; b += 1) {
        var on = buttons[b].getAttribute('data-lang') === lang;
        buttons[b].classList.toggle('is-on', on);
        buttons[b].setAttribute('aria-pressed', on ? 'true' : 'false');
      }
    }
  }

  function placeSwitcher(doc, host, before) {
    if (!host || host.querySelector('[data-lang-switch]')) return;
    var switcher = makeSwitcher(doc, current);
    if (before && before.parentNode === host) host.insertBefore(switcher, before);
    else host.appendChild(switcher);
  }

  function mountSwitchers(doc) {
    var documentRef = doc || (root && root.document);
    if (!documentRef || !documentRef.querySelector) return;
    var inner = documentRef.querySelector('header.nav .nav-inner');
    if (inner) placeSwitcher(documentRef, inner, inner.querySelector('.nav-links') || inner.querySelector('.public-header-tools'));
    var drawer = documentRef.querySelector('.nav-drawer');
    if (drawer) {
      var drawerHost = drawer.querySelector('.lang-switch-drawer');
      if (!drawerHost) {
        drawerHost = documentRef.createElement('div');
        drawerHost.className = 'lang-switch-drawer';
        drawer.appendChild(drawerHost);
      }
      placeSwitcher(documentRef, drawerHost);
    }
    var startActions = documentRef.querySelector('.start-nav-actions');
    if (startActions) placeSwitcher(documentRef, startActions, startActions.firstChild);
    var topbar = documentRef.querySelector('.topbar');
    if (topbar) placeSwitcher(documentRef, topbar, topbar.querySelector('.who'));
    var flow = documentRef.querySelector('.flow-top');
    if (flow) placeSwitcher(documentRef, flow, flow.querySelector('.who'));
    var ipg = documentRef.querySelector('.ipg-top');
    if (ipg) placeSwitcher(documentRef, ipg, ipg.querySelector('.ipg-badge'));
    var persona = documentRef.querySelector('.pz-top');
    if (persona) placeSwitcher(documentRef, persona, persona.querySelector('.home'));
  }

  function setLang(lang, opts) {
    var options = opts || {};
    var next = normalize(lang) || 'en';
    current = next;
    var storage = options.storage || (root && root.localStorage);
    if (options.persist !== false) persist(next, storage);
    var doc = options.doc || (root && root.document);
    apply(doc, next);
    mountSwitchers(doc);
    apply(doc, next);
    return next;
  }

  function init(opts) {
    var options = opts || {};
    var win = options.window || root;
    var doc = options.doc || (win && win.document);
    var storage = options.storage || (win && win.localStorage);
    var nav = options.navigator || (win && win.navigator);
    var search = options.search;
    var pathname = options.pathname;
    if (search == null && win && win.location) search = win.location.search;
    if (pathname == null && win && win.location) pathname = win.location.pathname;
    current = resolveLang({ search: search, pathname: pathname, storage: storage, navigator: nav });
    persist(current, storage);
    started = true;
    if (doc) {
      mountSwitchers(doc);
      apply(doc, current);
    }
    return current;
  }

  function loadInto(doc, done) {
    if (!doc || !doc.createElement) {
      if (done) done();
      return;
    }
    function finish() {
      init();
      if (done) done();
    }
    if (root.PlaigroundI18nStrings && root.PlaigroundI18n && started) {
      finish();
      return;
    }
    if (root.PlaigroundI18nStrings && root.PlaigroundI18nPages) {
      finish();
      return;
    }
    var parent = doc.head || doc.documentElement || doc.body;
    if (!parent || !parent.appendChild) {
      finish();
      return;
    }
    function loadI18n() {
      var second = doc.createElement('script');
      second.src = '/lib/i18n.js';
      second.onload = finish;
      parent.appendChild(second);
    }
    function loadPages() {
      if (root.PlaigroundI18nPages) {
        loadI18n();
        return;
      }
      var pages = doc.createElement('script');
      pages.src = '/lib/i18n-pages.js';
      pages.onload = loadI18n;
      parent.appendChild(pages);
    }
    if (root.PlaigroundI18nStrings) {
      loadPages();
      return;
    }
    var first = doc.createElement('script');
    first.src = '/lib/i18n-strings.js';
    first.onload = loadPages;
    parent.appendChild(first);
  }

  var api = {
    STORAGE_KEY: STORAGE_KEY,
    LOCALES: LOCALES,
    HTML_LANG: HTML_LANG,
    normalize: normalize,
    queryLang: queryLang,
    pathLang: pathLang,
    detectFromNavigator: detectFromNavigator,
    resolveLang: resolveLang,
    t: t,
    apply: apply,
    setLang: setLang,
    init: init,
    mountSwitchers: mountSwitchers,
    loadInto: loadInto,
    getLang: function () { return current; }
  };

  if (typeof window !== 'undefined' && window.document && root === window) {
    var boot = function () { init(); };
    if (window.document.readyState === 'loading') window.document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }

  return api;
});
