'use strict';

const assert = require('assert');
const base = require('./lib/i18n-strings');
const pages = require('./lib/i18n-pages');
const i18n = require('./lib/i18n');
const strings = { en: {}, es: {}, pt: {}, fr: {} };
['en', 'es', 'pt', 'fr'].forEach(function (locale) {
  Object.assign(strings[locale], base[locale], pages[locale]);
});

const LOCALES = ['en', 'es', 'pt', 'fr'];
const FORBIDDEN = /ToneGrid|TooLost|Suno|DistroKid|Flossy/i;

function makeEl(tag, attrs) {
  const el = {
    tagName: String(tag || 'div').toUpperCase(),
    children: [],
    parentNode: null,
    attrs: Object.assign({}, attrs || {}),
    textContent: (attrs && attrs.textContent) || '',
    hidden: false,
    className: (attrs && attrs.className) || '',
    listeners: {},
    classList: {
      tokens: {},
      toggle(name, force) {
        if (force === undefined) this.tokens[name] = !this.tokens[name];
        else this.tokens[name] = !!force;
      },
      contains(name) { return !!this.tokens[name]; },
    },
    getAttribute(name) {
      return Object.prototype.hasOwnProperty.call(this.attrs, name) ? this.attrs[name] : null;
    },
    setAttribute(name, value) {
      this.attrs[name] = String(value);
    },
    addEventListener(type, fn) {
      this.listeners[type] = fn;
    },
    appendChild(child) {
      child.parentNode = this;
      this.children.push(child);
      return child;
    },
    insertBefore(child, before) {
      child.parentNode = this;
      const idx = this.children.indexOf(before);
      if (idx === -1) this.children.push(child);
      else this.children.splice(idx, 0, child);
      return child;
    },
    querySelector(sel) {
      return this.querySelectorAll(sel)[0] || null;
    },
    querySelectorAll(sel) {
      const out = [];
      const walk = (node) => {
        (node.children || []).forEach((child) => {
          if (matches(child, sel)) out.push(child);
          walk(child);
        });
      };
      walk(this);
      return out;
    },
    closest(sel) {
      let node = this;
      while (node) {
        if (matches(node, sel)) return node;
        node = node.parentNode;
      }
      return null;
    },
  };
  return el;
}

function matches(el, sel) {
  if (!el || !sel) return false;
  if (sel.charAt(0) === '.') return (' ' + (el.className || '') + ' ').indexOf(' ' + sel.slice(1) + ' ') !== -1;
  if (sel.charAt(0) === '[') {
    const inner = sel.slice(1, -1);
    const eq = inner.indexOf('=');
    if (eq === -1) return el.getAttribute(inner) != null;
    const name = inner.slice(0, eq);
    const value = inner.slice(eq + 1).replace(/"/g, '');
    return el.getAttribute(name) === value;
  }
  if (sel.indexOf('.') !== -1) {
    const parts = sel.split('.');
    if (parts[0] && el.tagName !== parts[0].toUpperCase()) return false;
    return parts.slice(1).every((cls) => (' ' + (el.className || '') + ' ').indexOf(' ' + cls + ' ') !== -1);
  }
  return el.tagName === sel.toUpperCase();
}

function makeDoc() {
  const documentElement = makeEl('html');
  documentElement.lang = 'en';
  const body = makeEl('body');
  const head = makeEl('head');
  documentElement.appendChild(head);
  documentElement.appendChild(body);
  const doc = {
    documentElement: documentElement,
    head: head,
    body: body,
    createElement(tag) { return makeEl(tag); },
    querySelector(sel) {
      if (matches(documentElement, sel)) return documentElement;
      return documentElement.querySelector(sel);
    },
    querySelectorAll(sel) {
      const out = [];
      if (matches(documentElement, sel)) out.push(documentElement);
      return out.concat(documentElement.querySelectorAll(sel));
    },
  };
  return doc;
}

function run() {
  LOCALES.forEach(function (locale) {
    assert.ok(strings[locale], locale + ' locale exists');
  });

  const keys = Object.keys(strings.en);
  assert.ok(keys.length > 50, 'English pack has a full key set');
  LOCALES.forEach(function (locale) {
    keys.forEach(function (key) {
      const value = strings[locale][key];
      assert.ok(typeof value === 'string' && value.trim() !== '', locale + ' missing or empty: ' + key);
      assert.ok(!/—/.test(value), locale + ' has an em dash in ' + key);
      assert.ok(!/\$(?!0\b|10\b)/.test(value), locale + ' has a price mark in ' + key);
      assert.ok(!FORBIDDEN.test(value), locale + ' names a forbidden partner in ' + key);
      assert.ok(!/guarantee/i.test(value), locale + ' has a guarantee in ' + key);
    });
    Object.keys(strings[locale]).forEach(function (key) {
      assert.ok(strings.en[key], locale + ' extra key ' + key);
    });
  });

  assert.ok(/free/i.test(strings.en['common.allFree']), 'English leads with free');
  assert.ok(/gratis/i.test(strings.es['common.allFree']), 'Spanish leads with free');
  assert.ok(/grátis|gratis/i.test(strings.pt['common.allFree']), 'Portuguese leads with free');
  assert.ok(/gratuit/i.test(strings.fr['common.allFree']), 'French leads with free');
  assert.strictEqual(strings.en['nav.songLab'], 'Song Lab');
  assert.strictEqual(strings.es['nav.songLab'], 'Song Lab');
  assert.strictEqual(strings.pt['nav.songLab'], 'Song Lab');
  assert.strictEqual(strings.fr['nav.songLab'], 'Song Lab');

  assert.strictEqual(i18n.resolveLang({ search: '?lang=es', storage: { getItem() { return 'fr'; } }, navigator: { language: 'pt-BR' } }), 'es');
  assert.strictEqual(i18n.resolveLang({ search: '?utm=1&lang=pt', storage: { getItem() { return 'es'; } }, navigator: { language: 'fr' } }), 'pt');
  assert.strictEqual(i18n.resolveLang({ search: '?lang=fr' }), 'fr');
  assert.strictEqual(i18n.resolveLang({ search: '', pathname: '/es' }), 'es');
  assert.strictEqual(i18n.resolveLang({ search: '', pathname: '/pt/' }), 'pt');
  assert.strictEqual(i18n.resolveLang({ search: '', pathname: '/fr' }), 'fr');
  assert.strictEqual(i18n.pathLang('/es'), 'es');
  assert.strictEqual(i18n.resolveLang({ search: '?lang=en', storage: { getItem() { return 'es'; } } }), 'en');
  assert.strictEqual(i18n.resolveLang({ search: '', storage: { getItem() { return 'es'; } }, navigator: { language: 'fr-FR' } }), 'es');
  assert.strictEqual(i18n.resolveLang({ search: '', storage: { getItem() { return null; } }, navigator: { languages: ['pt-BR', 'en'], language: 'pt-BR' } }), 'pt');
  assert.strictEqual(i18n.resolveLang({ search: '', storage: { getItem() { return null; } }, navigator: { language: 'es-MX' } }), 'es');
  assert.strictEqual(i18n.resolveLang({ search: '', storage: { getItem() { return null; } }, navigator: { language: 'fr-CA' } }), 'fr');
  assert.strictEqual(i18n.resolveLang({ search: '', storage: { getItem() { return null; } }, navigator: { language: 'de-DE' } }), 'en');

  const store = {};
  const storage = {
    getItem(key) { return Object.prototype.hasOwnProperty.call(store, key) ? store[key] : null; },
    setItem(key, value) { store[key] = String(value); },
  };
  const doc = makeDoc();
  const startActions = makeEl('div', { className: 'start-nav-actions' });
  const signIn = makeEl('a', { className: 'start-signin', textContent: 'Sign In' });
  signIn.setAttribute('data-i18n', 'start.signIn');
  signIn.textContent = 'Sign In';
  const startFree = makeEl('a', { className: 'start-cta', textContent: 'Start Free' });
  startFree.setAttribute('data-i18n', 'start.startFree');
  startFree.textContent = 'Start Free';
  startActions.appendChild(signIn);
  startActions.appendChild(startFree);
  const headline = makeEl('h1');
  headline.setAttribute('data-i18n', 'start.h1');
  headline.textContent = strings.en['start.h1'];
  const email = makeEl('input');
  email.setAttribute('data-i18n-placeholder', 'login.emailPh');
  email.setAttribute('placeholder', 'you@label.com');
  const menu = makeEl('button');
  menu.setAttribute('data-i18n-aria', 'nav.openMenu');
  menu.setAttribute('aria-label', 'Open menu');
  doc.body.appendChild(startActions);
  doc.body.appendChild(headline);
  doc.body.appendChild(email);
  doc.body.appendChild(menu);

  i18n.init({
    doc: doc,
    storage: storage,
    search: '?lang=es',
    navigator: { language: 'en-US' },
    window: { document: doc, localStorage: storage, location: { search: '?lang=es' }, navigator: { language: 'en-US' } },
  });

  assert.strictEqual(store['plaiground.lang'], 'es');
  assert.strictEqual(doc.documentElement.lang, 'es');
  assert.strictEqual(headline.textContent, strings.es['start.h1']);
  assert.strictEqual(signIn.textContent, strings.es['start.signIn']);
  assert.strictEqual(startFree.textContent, strings.es['start.startFree']);
  assert.strictEqual(email.getAttribute('placeholder'), strings.es['login.emailPh']);
  assert.strictEqual(menu.getAttribute('aria-label'), strings.es['nav.openMenu']);
  assert.ok(startActions.querySelector('[data-lang-switch]'), 'start header gets the language switcher');

  i18n.setLang('fr', { doc: doc, storage: storage, persist: true });
  assert.strictEqual(store['plaiground.lang'], 'fr');
  assert.strictEqual(doc.documentElement.lang, 'fr');
  assert.strictEqual(headline.textContent, strings.fr['start.h1']);

  i18n.setLang('pt', { doc: doc, storage: storage, persist: true });
  assert.strictEqual(doc.documentElement.lang, 'pt-BR');
  assert.strictEqual(headline.textContent, strings.pt['start.h1']);

  i18n.setLang('en', { doc: doc, storage: storage, persist: true });
  assert.strictEqual(doc.documentElement.lang, 'en');
  assert.strictEqual(headline.textContent, strings.en['start.h1']);

  console.log('i18n.test.js ok');
}

run();
