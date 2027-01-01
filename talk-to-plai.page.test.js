'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function read(file) {
  return fs.readFileSync(path.join(__dirname, file), 'utf8');
}

function visible(html) {
  return html.replace(/<script\b[\s\S]*?<\/script>/gi, '').replace(/<style\b[\s\S]*?<\/style>/gi, '');
}

function runStatic() {
  const page = read('plai.html');
  const js = read('talk-to-plai.js');
  const css = read('talk-to-plai.css');
  const site = read('site.js');
  const bubble = read('plai-bubble.js');
  const talkCopy = (page.match(/<div class="talk-shell">[\s\S]*?<\/div>\s*<\/main>/) || [''])[0];
  const copy = visible(talkCopy) + '\n' + js;

  assert.ok(page.includes('<title>Talk to Plai | PLAIGROUND</title>'), 'page title is Talk to Plai');
  assert.ok(page.includes('talk-plai-page'), 'page uses the dedicated chat body');
  assert.ok(page.includes('data-talk-log') && page.includes('data-talk-form'), 'chat log and form are on the page');
  assert.ok(page.includes('data-talk-chips'), 'starter chips mount on the page');
  assert.ok(page.includes('data-talk-new'), 'New chat is on the page');
  assert.ok(page.includes('data-talk-mute'), 'mute toggle is on the page');
  assert.ok(page.includes('data-talk-mic'), 'mic button is on the page');
  assert.ok(page.includes('Plai is an AI guide and can make mistakes.'), 'AI mistake note is visible');
  assert.ok(page.includes('/assets/plai/plai-girl-loop.mp4'), 'loop clip slot is documented on the page');
  assert.ok(page.includes('src="/assets/plai/plai-girl.jpg"'), 'still face uses plai-girl.jpg');
  assert.ok(page.includes('poster="/assets/plai/plai-girl.jpg"'), 'loop uses plai-girl.jpg as poster');
  assert.ok(/<video[^>]*autoplay[^>]*muted[^>]*loop[^>]*playsinline/.test(page), 'loop plays muted, looping, inline, and autoplaying');
  assert.ok(js.includes('prefers-reduced-motion: reduce'), 'reduced motion keeps the still image');
  assert.ok(fs.existsSync(path.join(__dirname, 'assets/plai/plai-girl.jpg')), 'still asset is in the repo');
  assert.ok(fs.existsSync(path.join(__dirname, 'assets/plai/plai-girl-loop.mp4')), 'loop asset is in the repo');
  assert.ok(page.includes('href="/plai.html">Talk to Plai</a>'), 'page nav includes Talk to Plai');
  assert.ok(!/<style[\s>]/.test(page), 'page styles stay in the stylesheet');

  ['How do I release my song free?', "What's a split sheet?", 'Can I release AI music?', 'How do I get paid?', 'What is PLAIGROUND?'].forEach(function (q) {
    assert.ok(js.includes(q), 'starter chip: ' + q);
  });
  assert.ok(js.includes("/api/song-helper?action=plai-ask"), 'chat uses the existing Ask Plai endpoint');
  assert.ok(js.includes('sessionStorage'), 'chat survives a refresh in the browser session');
  assert.ok(js.includes('SpeechRecognition') || js.includes('webkitSpeechRecognition'), 'mic uses the browser speech API');
  assert.ok(js.includes('speechSynthesis'), 'optional read aloud uses speech synthesis');
  assert.ok(js.includes("href: '/signup'") && js.includes("label: 'Release your music'"), 'release answers can link signup');
  assert.ok(js.includes("href: '/split-sheets'") && js.includes("label: 'Split sheet'"), 'split answers can link the split sheet');
  assert.ok(js.includes("href: '/faq'") && js.includes("label: 'FAQ'"), 'answers can link the FAQ');
  assert.ok(js.includes("href: '/featured'") && js.includes("label: 'Listen'"), 'answers can link Listen');
  assert.ok(js.includes('/contact'), 'unsure answers offer Contact');
  assert.ok(js.includes('I am not sure about that one'), 'unsure copy does not invent an answer');
  assert.ok(css.includes('#F3CB47') || css.includes('#f3cb47'), 'gold stays in the chat theme');
  assert.ok(css.includes('#782FB1') || css.includes('#782fb1'), 'purple stays in the chat theme');
  assert.ok(css.includes('#D03083') || css.includes('#d03083'), 'magenta stays in the chat theme');
  assert.ok(css.includes('is-speaking'), 'face has a speaking state');
  assert.ok(css.includes('.talk-chips[hidden]'), 'starter chips hide after the first question');
  assert.ok(css.includes('color: #161616 !important'), 'action buttons keep dark text on gold');
  assert.ok(site.includes('label: "Talk to Plai"') && site.includes('href: "/plai.html"'), 'live public nav adds Talk to Plai');
  assert.ok(bubble.includes("window.location.href = '/plai.html'"), 'Talk to Plai buttons open the dedicated page');
  assert.ok(read('index.html').includes('href="/plai.html">Talk to Plai</a>'), 'homepage nav lists Talk to Plai');
  assert.ok(read('talk.html').includes('/plai.html'), 'talk.html points at the dedicated page');
  assert.ok(read('assets/plai/README.md').includes('/assets/plai/plai-girl-loop.mp4'), 'face slot is documented');
  assert.ok(!read('blog.html').includes('talk-plai'), 'blog.html stays unchanged');

  assert.ok(!/\u2014|\u2013/.test(copy), 'page copy has no em dashes');
  assert.ok(!/\$/.test(visible(talkCopy)), 'page copy has no dollar signs');
  assert.ok(!/ToneGrid|TooLost|Suno|DistroKid|Flossy/i.test(visible(talkCopy)), 'page copy does not name outside vendors');
  assert.ok(!/XAI_API_KEY/.test(page + js), 'frontend does not leak the model key');
  assert.ok(!/stream|payout|guarantee/i.test(visible(talkCopy)), 'page copy does not promise streams or payouts');
}

function makeEl(tag) {
  const node = {
    tagName: String(tag).toUpperCase(),
    children: [],
    attrs: {},
    style: {},
    hidden: false,
    value: '',
    textContent: '',
    className: '',
    listeners: {},
    classList: {
      toggle: function (name, on) {
        const set = new Set(String(node.className || '').split(/\s+/).filter(Boolean));
        if (on) set.add(name); else set.delete(name);
        node.className = Array.from(set).join(' ');
      },
      add: function (name) { node.classList.toggle(name, true); },
      remove: function (name) { node.classList.toggle(name, false); },
    },
    setAttribute: function (key, value) { node.attrs[key] = String(value); },
    getAttribute: function (key) { return node.attrs[key] == null ? null : node.attrs[key]; },
    appendChild: function (child) { node.children.push(child); return child; },
    addEventListener: function (type, fn) {
      if (!node.listeners[type]) node.listeners[type] = [];
      node.listeners[type].push(fn);
    },
    querySelector: function (sel) {
      if (sel === 'source') return node.children.find(function (child) { return child.tagName === 'SOURCE'; }) || null;
      return null;
    },
    focus: function () {},
    load: function () {},
    play: function () { return Promise.resolve(); },
    pause: function () {},
  };
  return node;
}

async function runChat() {
  const log = makeEl('div');
  const form = makeEl('form');
  const input = makeEl('input');
  const chips = makeEl('div');
  const status = makeEl('p');
  const face = makeEl('div');
  const still = makeEl('img');
  const video = makeEl('video');
  const source = makeEl('source');
  video.children.push(source);
  const mic = makeEl('button');
  const mute = makeEl('button');
  const neu = makeEl('button');
  const store = {};
  const calls = [];

  const document = {
    title: 'Talk to Plai | PLAIGROUND',
    querySelector: function (sel) {
      return {
        '[data-talk-log]': log,
        '[data-talk-form]': form,
        '[data-talk-chips]': chips,
        '[data-talk-status]': status,
        '[data-talk-face]': face,
        '[data-talk-still]': still,
        '[data-talk-loop]': video,
        '[data-talk-mic]': mic,
        '[data-talk-mute]': mute,
        '[data-talk-new]': neu,
      }[sel] || null;
    },
    getElementById: function (id) { return id === 'talk-input' ? input : null; },
    createElement: makeEl,
    addEventListener: function () {},
  };

  const context = {
    window: {
      SpeechRecognition: null,
      webkitSpeechRecognition: null,
      speechSynthesis: null,
      location: { pathname: '/plai.html', search: '' },
    },
    document: document,
    sessionStorage: {
      getItem: function (key) { return Object.prototype.hasOwnProperty.call(store, key) ? store[key] : null; },
      setItem: function (key, value) { store[key] = String(value); },
      removeItem: function (key) { delete store[key]; },
    },
    location: { pathname: '/plai.html', search: '' },
    fetch: function (url, init) {
      calls.push({ url: url, body: JSON.parse(init.body) });
      return Promise.resolve({
        ok: true,
        status: 200,
        json: function () {
          return Promise.resolve({
            ok: true,
            source: 'ai',
            reply: 'A split sheet says who wrote the song. Sign it before delivery. You can open the FAQ too.',
          });
        },
      });
    },
    URLSearchParams: URLSearchParams,
  };
  context.window.document = document;
  context.window.sessionStorage = context.sessionStorage;
  context.window.fetch = context.fetch;

  vm.runInNewContext(read('talk-to-plai.js'), context, { filename: 'talk-to-plai.js' });
  assert.strictEqual(chips.children.length, 5, 'five starter chips render');
  assert.ok(log.children.length >= 1, 'greeting shows before the first question');

  chips.children[1].listeners.click[0]();
  await new Promise(function (resolve) { setTimeout(resolve, 20); });
  assert.strictEqual(calls.length, 1, 'a chip asks the live endpoint');
  assert.ok(String(calls[0].url).indexOf('action=plai-ask') !== -1, 'chip uses plai-ask');
  assert.strictEqual(calls[0].body.question, "What's a split sheet?");
  const last = log.children[log.children.length - 1];
  assert.ok(String(last.textContent).indexOf('split sheet') !== -1, 'Plai reply is shown');
  const links = last.children[0] ? last.children[0].children.map(function (a) { return a.textContent; }) : [];
  assert.ok(links.indexOf('Split sheet') !== -1, 'split reply offers a Split sheet button');
  assert.ok(store['plaiground.talkToPlai'], 'chat is saved in the session');
  assert.strictEqual(chips.hidden, true, 'chips hide after the first question');

  neu.listeners.click[0]();
  assert.ok(!store['plaiground.talkToPlai'], 'New chat clears the saved session');
  assert.strictEqual(chips.hidden, false, 'New chat brings the starter chips back');
}

runStatic();
runChat().then(function () {
  console.log('talk-to-plai.page.test.js ok');
}).catch(function (err) {
  console.error(err);
  process.exit(1);
});
