'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function read(file) {
  return fs.readFileSync(path.join(__dirname, file), 'utf8');
}

function sliceBetween(src, startNeedle, endNeedle) {
  const start = src.indexOf(startNeedle);
  const end = src.indexOf(endNeedle, start + startNeedle.length);
  assert.ok(start !== -1 && end !== -1, 'missing slice ' + startNeedle);
  return src.slice(start, end);
}

function makeNode(tag) {
  const classSet = new Set();
  const node = {
    tagName: String(tag || 'div').toUpperCase(),
    className: '',
    textContent: '',
    hidden: false,
    disabled: false,
    children: [],
    parentNode: null,
    attrs: Object.create(null),
    listeners: Object.create(null),
    dataset: Object.create(null),
    style: {
      setProperty(key, value) { this[key] = String(value); },
      getPropertyValue(key) { return this[key] == null ? '' : String(this[key]); },
    },
    getBoundingClientRect() {
      const height = Number(this._height || 0);
      const viewH = 800;
      return { width: 320, height: height, top: viewH - height, bottom: viewH, left: 0, right: 320 };
    },
    value: '',
    _innerHTML: '',
    scrollTop: 0,
    scrollHeight: 0,
    setAttribute(key, value) {
      this.attrs[key] = String(value);
      if (key === 'id') this.id = String(value);
      if (key === 'class') this.className = String(value);
      if (key.slice(0, 5) === 'data-') {
        const camel = key.slice(5).replace(/-([a-z])/g, function (_, ch) { return ch.toUpperCase(); });
        this.dataset[camel] = String(value);
      }
    },
    getAttribute(key) {
      if (key === 'class') return this.className;
      return Object.prototype.hasOwnProperty.call(this.attrs, key) ? this.attrs[key] : null;
    },
    appendChild(child) {
      this.children.push(child);
      child.parentNode = this;
      return child;
    },
    addEventListener(type, fn) {
      if (!this.listeners[type]) this.listeners[type] = [];
      this.listeners[type].push(fn);
    },
    click() {
      const ev = {
        type: 'click',
        currentTarget: this,
        target: this,
        preventDefault: function () {},
      };
      (this.listeners.click || []).forEach(function (fn) { fn(ev); });
    },
    querySelector(sel) {
      return queryOne(this, sel);
    },
    querySelectorAll(sel) {
      const out = [];
      walk(this, function (n) {
        if (matches(n, sel)) out.push(n);
      });
      return out;
    },
  };
  Object.defineProperty(node, 'classList', {
    value: {
      add: function (name) { classSet.add(name); syncClass(); },
      remove: function (name) { classSet.delete(name); syncClass(); },
      contains: function (name) { return classSet.has(name); },
      toggle: function (name, on) {
        if (on === undefined) {
          if (classSet.has(name)) classSet.delete(name);
          else classSet.add(name);
        } else if (on) classSet.add(name);
        else classSet.delete(name);
        syncClass();
      },
    },
  });
  function syncClass() {
    node._className = Array.from(classSet).join(' ');
  }
  Object.defineProperty(node, 'className', {
    get: function () { return this._className || ''; },
    set: function (value) {
      this._className = String(value || '');
      classSet.clear();
      String(value || '').split(/\s+/).filter(Boolean).forEach(function (name) { classSet.add(name); });
    },
  });
  Object.defineProperty(node, 'innerHTML', {
    get: function () { return node._innerHTML || ''; },
    set: function (value) {
      node._innerHTML = String(value);
      if (!value) node.children = [];
    },
  });
  return node;
}

function walk(node, visit) {
  if (!node || node.nodeType === 3) return;
  visit(node);
  (node.children || []).forEach(function (child) { walk(child, visit); });
}

function matches(node, sel) {
  if (!sel || !node || typeof node.getAttribute !== 'function') return false;
  if (sel.charAt(0) === '.') return String(node.className || '').split(/\s+/).indexOf(sel.slice(1)) !== -1;
  if (sel.charAt(0) === '#') return node.id === sel.slice(1);
  if (sel.indexOf('[data-mode="') === 0) {
    return node.getAttribute('data-mode') === sel.slice(12, -2);
  }
  if (sel.charAt(0) === '[' && sel.indexOf('=') === -1) {
    return node.getAttribute && node.getAttribute(sel.slice(1, -1)) != null;
  }
  return node.tagName === String(sel).toUpperCase();
}

function queryOne(root, sel) {
  let found = null;
  walk(root, function (n) {
    if (!found && matches(n, sel)) found = n;
  });
  return found;
}

function loadWidget(options) {
  options = options || {};
  const body = makeNode('body');
  const document = {
    readyState: 'complete',
    body: body,
    documentElement: makeNode('html'),
    createElement: makeNode,
    createTextNode: function (text) {
      return { nodeType: 3, textContent: String(text), parentNode: null };
    },
    getElementById: function (id) {
      return queryOne(body, '#' + id);
    },
    querySelector: function (sel) {
      return queryOne(body, sel);
    },
    querySelectorAll: function (sel) {
      const parts = String(sel).split(',').map(function (part) { return part.trim(); });
      const out = [];
      walk(body, function (n) {
        if (parts.some(function (part) { return matches(n, part); })) out.push(n);
      });
      return out;
    },
    listeners: Object.create(null),
    addEventListener: function (type, fn) {
      if (!this.listeners[type]) this.listeners[type] = [];
      this.listeners[type].push(fn);
    },
  };
  const store = Object.create(null);
  const storage = {
    getItem: function (key) { return Object.prototype.hasOwnProperty.call(store, key) ? store[key] : null; },
    setItem: function (key, value) { store[key] = String(value); },
    removeItem: function (key) { delete store[key]; },
  };
  const getUserMediaCalls = [];
  const sockets = [];
  function FakeWebSocket() {
    this.readyState = 1;
    this.sent = [];
    this.onopen = null;
    this.onmessage = null;
    this.onerror = null;
    this.onclose = null;
    sockets.push(this);
    const self = this;
    setImmediate(function () {
      if (typeof self.onopen === 'function') self.onopen();
    });
  }
  FakeWebSocket.OPEN = 1;
  FakeWebSocket.prototype.send = function (data) { this.sent.push(data); };
  FakeWebSocket.prototype.close = function () {
    this.readyState = 3;
    if (typeof this.onclose === 'function') this.onclose();
  };

  const context = {
    console: console,
    setTimeout: setTimeout,
    setImmediate: setImmediate,
    clearTimeout: clearTimeout,
    document: document,
    window: {
      AudioContext: function () {
        return {
          state: 'running',
          sampleRate: 24000,
          resume: function () { return Promise.resolve(); },
          createMediaStreamSource: function () { return { connect: function () {}, disconnect: function () {} }; },
          createScriptProcessor: function () { return { connect: function () {}, disconnect: function () {}, onaudioprocess: null }; },
          createGain: function () { return { gain: { value: 0 }, connect: function () {}, disconnect: function () {} }; },
          createBuffer: function () { return { getChannelData: function () { return []; } }; },
          createBufferSource: function () { return { connect: function () {}, start: function () {}, stop: function () {}, disconnect: function () {} }; },
          destination: {},
        };
      },
      addEventListener: function () {},
      innerHeight: 800,
      matchMedia: function (query) {
        return {
          matches: Boolean(options.phone) && /max-width:\s*720px/.test(String(query)),
          media: String(query),
          addEventListener: function () {},
          removeEventListener: function () {},
          addListener: function () {},
          removeListener: function () {},
        };
      },
    },
    sessionStorage: storage,
    WebSocket: FakeWebSocket,
    navigator: {
      mediaDevices: {
        getUserMedia: function (constraints) {
          getUserMediaCalls.push(constraints);
          if (options.denyMic) return Promise.reject(new Error('denied'));
          return Promise.resolve({ getTracks: function () { return []; } });
        },
      },
    },
    fetch: function (url, init) {
      const method = (init && init.method) || 'GET';
      if (String(url).indexOf('/api/plai-session') !== -1) {
        if (method === 'GET') {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: function () { return Promise.resolve({ configured: true }); },
          });
        }
        return Promise.resolve({
          ok: true,
          status: 200,
          json: function () { return Promise.resolve({ value: 'test-token' }); },
        });
      }
      return Promise.reject(new Error('unexpected fetch ' + url));
    },
    atob: function () { return ''; },
    btoa: function () { return ''; },
    encodeURIComponent: encodeURIComponent,
  };
  context.window.document = document;
  context.window.sessionStorage = storage;
  context.window.WebSocket = FakeWebSocket;
  context.window.navigator = context.navigator;
  context.window.fetch = context.fetch;
  if (options.chartsPlayer) {
    const player = makeNode('div');
    player.setAttribute('data-charts-player', '');
    player.className = 'charts-player';
    player.hidden = options.chartsPlayer.hidden === true;
    player._height = options.chartsPlayer.height || 220;
    body.appendChild(player);
  }
  vm.runInNewContext(read('plai-bubble.js'), context, { filename: 'plai-bubble.js' });
  return {
    document: document,
    getUserMediaCalls: getUserMediaCalls,
    sockets: sockets,
    root: function () { return document.getElementById('plai-bubble'); },
    chip: function () { return queryOne(body, '.plai-bubble-chip'); },
    pill: function (mode) { return queryOne(body, '[data-mode="' + mode + '"]'); },
    statusText: function () {
      const status = queryOne(body, '.plai-bubble-status');
      if (!status) return '';
      return status.children.map(function (child) { return child.textContent || ''; }).join(' ');
    },
  };
}

function wait(ms) {
  return new Promise(function (resolve) { setTimeout(resolve, ms); });
}

function runStatic() {
  const js = read('plai-bubble.js');
  const css = read('plai-bubble.css');
  const session = read('api/plai-session.js');
  const faq = read('faq.html');
  const apiFiles = fs.readdirSync(path.join(__dirname, 'api'));

  assert.ok(js.includes("text: 'Talk to Plai'"), 'Talk to Plai button stays');
  assert.ok(js.includes("text: 'Text Plai'"), 'Text Plai button stays');
  assert.ok(js.includes("'data-mode': 'talk'") && js.includes("'data-mode': 'text'"), 'pills are tagged by mode');
  assert.ok(js.includes('is-talk') && js.includes('is-text'), 'two distinct pills');
  assert.ok(js.includes("openMode(mode === 'talk')"), 'Talk label is the only path that turns the mic on');
  assert.ok(!/talkPill\.addEventListener\('click', function \(\) \{ openMode\(false\)/.test(js), 'Talk pill is not bound to text mode');
  assert.ok(!/textPill\.addEventListener\('click', function \(\) \{ openMode\(true\)/.test(js), 'Text pill is not bound to voice mode');

  const talkDecl = sliceBetween(js, "talkPill = el('button'", 'textPill = el(');
  assert.ok(talkDecl.includes("'data-mode': 'talk'"), 'Talk markup is data-mode=talk');
  assert.ok(talkDecl.includes("text: 'Talk to Plai'"), 'Talk label stays on the talk pill');
  assert.ok(talkDecl.includes('is-talk'), 'Talk chrome stays on the talk pill');

  const textDecl = sliceBetween(js, "textPill = el('button'", 'panel.id');
  assert.ok(textDecl.includes("'data-mode': 'text'"), 'Text markup is data-mode=text');
  assert.ok(textDecl.includes("text: 'Text Plai'"), 'Text label stays on the text pill');
  assert.ok(textDecl.includes('is-text'), 'Text chrome stays on the text pill');

  const playDelta = sliceBetween(js, 'function playDelta', 'function sendAppend');
  assert.ok(playDelta.includes('!wantMic'), 'Text Plai must not play voice audio');

  const handleAudio = sliceBetween(js, "event.type === 'response.output_audio.delta'", "event.type === 'response.done'");
  assert.ok(handleAudio.includes('if (!wantMic) return'), 'Talking chrome is voice-only');

  const startTalk = sliceBetween(js, 'async function startTalk', 'function isLive');
  assert.ok(startTalk.includes('if (wantMic)'), 'startTalk only captures when Talk was chosen');
  assert.ok(startTalk.includes('stopCapture()'), 'Text path stops/skips the mic');
  assert.ok(startTalk.includes('Allow the microphone to Talk to Plai.'), 'Talk does not fake a Text Plai header if the mic is denied');
  assert.ok(!startTalk.includes("setState('text')") || startTalk.indexOf('if (wantMic)') < startTalk.indexOf("setState(restoring"), 'Talk start does not open as Text Plai');

  assert.ok(js.includes("AGENT_ID = 'agent_BDVzp3Ar3ABtyov5'"), 'keeps the Voice Agent Builder agent');
  assert.ok(js.includes('/api/plai-session'), 'reuses the existing session route');
  assert.ok(/Plai:\s*'PLAY'/.test(js) && /Plai:\s*'PLAY'/.test(js) && /plai:\s*'PLAY'/.test(js), 'spoken Plai / Plai / plai is PLAY');
  assert.ok(/"I'm Plai":\s*"I'm PLAY"/.test(js), 'spoken I\'m Plai is I\'m PLAY');
  assert.ok(!/session\.instructions|instructions:/.test(js), 'frontend must not set Voice Agent instructions');
  const sessionUpdate = sliceBetween(js, 'function configureSession', 'function seedHistory');
  assert.ok(!/buy a car at the click of a button/i.test(sessionUpdate), 'voice session must not dump the FAQ intro');
  assert.ok(!/Meet Plai/i.test(sessionUpdate), 'voice session must not dump the Meet Plai FAQ lead');
  assert.ok(!/session\.instructions|instructions:/.test(sessionUpdate), 'configureSession must not set Voice Agent instructions');
  assert.ok(js.includes('sounds like PLAY'), 'visible name stays Plai with PLAY hint');
  assert.ok(js.includes("Hi, I'm Plai. I'm your release coach. How can I help you?"), 'chat greeting asks how Plai can help');
  assert.ok(!js.includes('Ask me anything about getting your music ready and out.'), 'old ask-me-anything greeting is retired');
  ['Where do I start?', 'How does distribution work?', 'What does it cost?', 'How do I protect my song?'].forEach(function (q) {
    assert.ok(js.includes(q), 'quick chip: ' + q);
  });
  assert.ok(js.includes("href: '/destination'") && js.includes("href: '/how-it-works.html'") && js.includes("href: '/pricing'") && js.includes("href: '/qualify'"), 'each chip has a verified page');
  assert.ok(js.includes('function answerQuick'), 'chip taps show a saved answer');
  assert.ok(js.includes('quickEl.hidden = conversationStarted()'), 'chips hide after the first message');
  assert.ok(!js.includes('\u2014') && !/Human first/i.test(js) && !/\bSuno\b/.test(js), 'quick chat copy stays plain');
  assert.ok(css.includes('.plai-bubble-quick') && css.includes('min-height: 44px'), 'quick chips have a 44px tap target');
  assert.ok(/\.plai-bubble:not\(\.is-closed\) \.plai-bubble-row/.test(css), 'Talk and Text stay visible while the panel is open');
  assert.ok(!/I help people release the music they made with AI tools/.test(js), 'old AI-tools greeting is not shipped');
  assert.ok(js.includes('OLD_COACH_GREETING'), 'old Hey I am Play greeting is rewritten when the voice agent still says it');
  assert.ok(js.includes('isOldHelloStream'), 'streaming voice-agent hello is detected before the full sentence lands');
  const visibleRows = sliceBetween(js, 'function visibleTranscript', 'function renderLog');
  assert.ok(visibleRows.includes('isOldHelloStream'), 'visible chat drops a plai line that is still the old hello');
  const renderLog = sliceBetween(js, 'function renderLog', 'function addLine');
  assert.ok(renderLog.includes('visibleTranscript'), 'renderLog hides the old hello while it is still streaming');
  assert.ok(renderLog.includes('COACH_GREETING'), 'an empty or old-hello log keeps the coach greeting on screen');
  assert.ok(!js.includes('XAI_API_KEY'), 'frontend must not contain XAI_API_KEY');
  assert.ok(!js.includes('ELEVEN') && !/elevenlabs/i.test(js), 'no ElevenLabs');
  assert.ok(!js.includes('tgk_'), 'do not invent a ToneGrid key');
  assert.ok(js.indexOf('getUserMedia') === js.lastIndexOf('getUserMedia'), 'getUserMedia lives in one place');
  assert.ok(js.indexOf('async function startCapture') < js.indexOf('getUserMedia'), 'mic is only requested inside startCapture');

  assert.ok(css.includes('.plai-bubble-pill.is-text'), 'Text Plai has its own chrome');
  assert.ok(css.includes('.plai-bubble-hint'), 'PLAY pronunciation hint is styled');
  assert.ok(css.includes('.plai-bubble-chip'), 'collapsed chrome uses a Plai chip');
  assert.ok(js.includes("text: 'Plai'") && js.includes('plai-bubble-chip'), 'chip label stays Plai');
  assert.ok(!/plai-bubble-chip[\s\S]{0,400}PLAY/.test(js), 'do not rename the chip PLAY');
  assert.ok(!/plai-avatar\.png/.test(js) && !/plai-avatar\.png/.test(css), 'do not put the girl PNG on the signed-in bubble');
  assert.ok(js.includes("PHONE_MQ = '(max-width: 720px)'"), 'phone layout matches the 720px breakpoint');
  assert.ok(css.includes('--plai-sticky-clearance'), 'bubble parks above sticky bottom bars');
  assert.ok(css.includes('calc(var(--plai-sticky-clearance) + 16px)'), 'sticky bars get a 16px gap');
  assert.ok(js.includes('data-charts-player') && js.includes('applyStickyClearance'), '/charts player lifts the chip');

  const phoneCss = css.match(/@media\s*\(max-width:\s*720px\)\s*\{[\s\S]*$/);
  assert.ok(phoneCss, 'phone chrome lives in a 720px query');
  assert.ok(!/\.plai-bubble\s*\{[\s\S]*?top:\s*92px/.test(phoneCss[0]), 'phone chip stays bottom-right, not top-right');
  assert.ok(!/\.plai-bubble\s*\{[\s\S]*?bottom:\s*auto/.test(phoneCss[0]), 'phone chip is not pulled off the bottom');
  assert.ok(/\.plai-bubble-chip\s*\{[\s\S]*?display:\s*inline-flex/.test(css), 'the gold Plai chip is the default control');
  assert.ok(/\.plai-bubble-row\s*\{[\s\S]*?display:\s*none/.test(css), 'Talk/Text stay hidden until the chip opens');
  assert.ok(/\.plai-bubble\.is-menu-open \.plai-bubble-row/.test(css), 'open chip reveals Talk/Text as a menu');
  assert.ok(!/bottom:\s*1?2px/.test(phoneCss[0]), 'phone Talk/Text must not sit on Submit');

  const desktopBubble = css.match(/\.plai-bubble\s*\{[\s\S]*?\}/);
  assert.ok(desktopBubble && /max\(24px/.test(desktopBubble[0]) && /right:\s*24px/.test(desktopBubble[0]), 'marketing pages keep a 24px bottom safe zone');
  const desktopChip = css.match(/\.plai-bubble-chip\s*\{[\s\S]*?\}/);
  assert.ok(desktopChip && /display:\s*inline-flex/.test(desktopChip[0]), 'desktop starts as one gold Plai chip');
  assert.ok(/#F3CB47/.test(desktopChip[0]) || /#F5C542/.test(desktopChip[0]), 'the collapsed chip is gold');

  const siteCss = read('site.css');
  assert.ok(siteCss.includes('body.app > .plai-bubble'), 'signed-in chrome still mounts Talk/Text Plai for nav openers');
  assert.ok(!/body\.auth-full \.plai-bubble\s*\{\s*display:\s*none/.test(siteCss), 'login/signup must not hide Talk/Text Plai');
  assert.ok(!/body\.app\s*>\s*\.plai-bubble\s*\{\s*display:\s*none/.test(siteCss), 'signed-in pages must not hide the whole Plai panel');
  assert.ok(/body\.app \.plai-bubble-chip[\s\S]*?display:\s*none/.test(css), 'signed-in app hides the floating Plai chip');
  assert.ok(/body:has\(> \.flow-top\) \.plai-bubble-chip[\s\S]*?display:\s*none/.test(css), 'signed-in upload/submitted flow hides the floating Plai chip');
  assert.ok(/body\.app \.plai-bubble-row[\s\S]*?display:\s*none/.test(css), 'signed-in app hides floating Talk/Text pills');
  assert.ok(!read('upload.html').includes('data-plai-coach-float'), 'signed-in submit must not get the landing girl');
  assert.ok(!read('upload.html').includes('plai-avatar.png'), 'signed-in submit must not load the girl PNG');
  ['dashboard.html', 'faq.html', 'earnings.html', 'boosts.html', 'chart-push.html', 'streaming-push.html', 'social-push.html', 'billboards.html', 'video-collect.html'].forEach(function (file) {
    const html = read(file);
    assert.ok(html.includes('plai-bubble.js'), file + ' must load Talk/Text Plai');
  });
  assert.ok(read('dashboard.html').includes('data-plai-talk'), 'Overview has a Talk to Plai CTA');
  assert.ok(/data-plai-talk[^>]*>Talk to Plai</.test(read('dashboard.html')), 'Overview Talk CTA is written Plai');
  assert.ok(read('plai-bubble.js').includes('data-plai-talk'), 'Talk CTA opens the existing voice agent');
  assert.ok(read('plai-bubble.js').includes('data-plai-text'), 'Troubleshoot opens the existing Text Plai');
  assert.ok(/data-plai-text[^>]*>Troubleshoot</.test(faq), 'FAQ Troubleshoot is written Troubleshoot');
  assert.ok(!/data-plai-talk[^>]*>Troubleshoot</.test(faq), 'FAQ Troubleshoot must not open Talk to Plai');
  assert.ok(!read('dashboard.html').includes('XAI_API_KEY'), 'Overview must not leak XAI_API_KEY');

  assert.ok(session.includes('process.env.XAI_API_KEY'), 'session route keeps the server key');
  assert.ok(session.includes("method === 'GET'"), 'GET still reports configured without minting');
  assert.strictEqual(apiFiles.filter((name) => name.endsWith('.js')).length, 11, 'api function count includes song-helper, cover-art, and battle');

  assert.ok(faq.includes('Talk to Plai') && faq.includes('Text Plai'), 'FAQ still names both buttons');
  assert.ok(/type only, no mic/i.test(faq), 'FAQ Text Plai copy stays');
  assert.ok(/pronounced[\s\S]*PLAY/i.test(faq) && /she\/her/i.test(faq), 'FAQ PLAY / she-her copy stays');
  assert.ok(faq.slice(faq.indexOf('<h1>Frequently asked questions</h1>')).indexOf('Talk to Plai') !== -1, 'FAQ Plai pointer is not the page lead');
  assert.ok(!/Meet Plai/i.test(faq) && !/<h1>What is Plai\?<\/h1>/.test(faq), 'FAQ no longer opens as the voice-agent intro');

  const frontend = [
    'plai-bubble.js',
    'plai-bubble.css',
    'index.html',
    'faq.html',
    'plai.html',
    'plai-coach.js',
    'site.js',
    'checkout.js',
  ];
  frontend.forEach(function (file) {
    const text = read(file);
    assert.ok(!text.includes('XAI_API_KEY'), file + ' must not leak XAI_API_KEY');
    assert.ok(!text.includes('tgk_'), file + ' must not invent a ToneGrid key');
    assert.ok(!/elevenlabs/i.test(text), file + ' must not add ElevenLabs');
  });
}

function runClicks() {
  const textUi = loadWidget();
  return wait(20).then(function () {
    const text = textUi.pill('text');
    const talk = textUi.pill('talk');
    assert.ok(text && talk, 'both pills mount');
    assert.strictEqual(text.querySelector('.plai-bubble-label').textContent, 'Text Plai');
    assert.strictEqual(talk.querySelector('.plai-bubble-label').textContent, 'Talk to Plai');
    text.click();
    return wait(40);
  }).then(function () {
    assert.strictEqual(textUi.getUserMediaCalls.length, 0, 'Text Plai must not activate the mic');
    assert.ok(/Text Plai/.test(textUi.statusText()), 'Text Plai keeps the type-only header');
    assert.ok(/Mic is off/.test(textUi.statusText()), 'Text Plai says the mic stays off');
    assert.strictEqual(textUi.pill('text').getAttribute('aria-expanded'), 'true');
    assert.strictEqual(textUi.pill('talk').getAttribute('aria-expanded'), 'false');

    const voice = loadWidget();
    return wait(20).then(function () {
      voice.pill('talk').click();
      return wait(40);
    }).then(function () {
      assert.ok(voice.getUserMediaCalls.length >= 1, 'Talk to Plai activates the mic');
      assert.ok(!/Mic is off/.test(voice.statusText()), 'Talk to Plai does not open the Text Plai header');

      const denied = loadWidget({ denyMic: true });
      return wait(20).then(function () {
        denied.pill('talk').click();
        return wait(40);
      }).then(function () {
        assert.ok(/microphone/i.test(denied.statusText()), 'denied mic stays a Talk error, not Text Plai');
        assert.ok(!/Mic is off/.test(denied.statusText()), 'denied Talk does not masquerade as Text Plai');
      });
    });
  });
}

function runPhoneChrome() {
  const desktop = loadWidget();
  return wait(20).then(function () {
    const root = desktop.root();
    const chip = desktop.chip();
    assert.ok(root && chip, 'desktop still mounts the bubble and chip node');
    assert.ok(!root.classList.contains('is-phone'), 'desktop is not the phone breakpoint');
    assert.ok(!root.classList.contains('is-menu-open'), 'desktop starts as one collapsed chip');
    assert.strictEqual(chip.querySelector('.plai-bubble-label').textContent, 'Plai');
    assert.ok(desktop.pill('talk') && desktop.pill('text'), 'desktop keeps the Talk + Text pair');
    assert.strictEqual(desktop.pill('talk').querySelector('.plai-bubble-label').textContent, 'Talk to Plai');
    assert.strictEqual(desktop.pill('text').querySelector('.plai-bubble-label').textContent, 'Text Plai');
    chip.click();
    assert.ok(root.classList.contains('is-menu-open'), 'tapping the desktop chip opens Talk / Text');
    chip.click();
    assert.ok(!root.classList.contains('is-menu-open'), 'tapping the desktop chip again collapses it');

    const phone = loadWidget({ phone: true });
    return wait(20).then(function () {
      const phoneRoot = phone.root();
      const phoneChip = phone.chip();
      assert.ok(phoneRoot.classList.contains('is-phone'), 'phone marks the collapsed chrome');
      assert.ok(!phoneRoot.classList.contains('is-menu-open'), 'phone chip starts closed');
      assert.strictEqual(phoneChip.querySelector('.plai-bubble-label').textContent, 'Plai');
      assert.notStrictEqual(phoneChip.querySelector('.plai-bubble-label').textContent, 'PLAY');
      assert.ok(phone.pill('talk') && phone.pill('text'), 'Talk and Text still exist on phone');
      phoneChip.click();
      assert.ok(phoneRoot.classList.contains('is-menu-open'), 'tapping the chip opens Talk / Text');
      assert.strictEqual(phoneChip.getAttribute('aria-expanded'), 'true');
      phone.pill('text').click();
      return wait(40).then(function () {
        assert.strictEqual(phone.getUserMediaCalls.length, 0, 'phone Text Plai still does not use the mic');
        assert.ok(/Text Plai/.test(phone.statusText()), 'phone Text Plai still opens type-only');
        phoneChip.click();
        assert.ok(!phoneRoot.classList.contains('is-menu-open'), 'tapping the chip again closes the menu');

        const voice = loadWidget({ phone: true });
        return wait(20).then(function () {
          voice.chip().click();
          voice.pill('talk').click();
          return wait(40).then(function () {
            assert.ok(voice.getUserMediaCalls.length >= 1, 'phone Talk to Plai still activates the mic');
            assert.ok(!/Mic is off/.test(voice.statusText()), 'phone Talk does not open as Text Plai');
          });
        });
      });
    });
  });
}

function runPageTalk() {
  const ui = loadWidget();
  return wait(20).then(function () {
    const cta = makeNode('button');
    cta.setAttribute('data-plai-talk', '');
    cta.textContent = 'Talk to Plai';
    ui.document.body.appendChild(cta);
    const ev = { type: 'click', target: cta, currentTarget: cta, preventDefault: function () {} };
    (ui.document.listeners.click || []).forEach(function (fn) { fn(ev); });
    return wait(40).then(function () {
      assert.ok(ui.getUserMediaCalls.length >= 1, 'Overview Talk to Plai CTA activates the mic');
      assert.ok(!/Mic is off/.test(ui.statusText()), 'Overview Talk CTA is not Text Plai');
    });
  });
}

function runPageText() {
  const ui = loadWidget();
  return wait(20).then(function () {
    const cta = makeNode('button');
    cta.setAttribute('data-plai-text', '');
    cta.textContent = 'Troubleshoot';
    ui.document.body.appendChild(cta);
    const ev = { type: 'click', target: cta, currentTarget: cta, preventDefault: function () {} };
    (ui.document.listeners.click || []).forEach(function (fn) { fn(ev); });
    return wait(40).then(function () {
      assert.strictEqual(ui.getUserMediaCalls.length, 0, 'FAQ Troubleshoot must not activate the mic');
      assert.ok(/Text Plai/.test(ui.statusText()), 'FAQ Troubleshoot opens Text Plai');
      assert.ok(/Mic is off/.test(ui.statusText()), 'FAQ Troubleshoot stays type only');
      assert.strictEqual(ui.pill('text').getAttribute('aria-expanded'), 'true');
      assert.strictEqual(ui.pill('talk').getAttribute('aria-expanded'), 'false');
    });
  });
}

function runChartsClearance() {
  const clear = loadWidget({ chartsPlayer: { height: 220 } });
  return wait(20).then(function () {
    assert.strictEqual(clear.root().style.getPropertyValue('--plai-sticky-clearance'), '220px', 'visible charts player lifts the chip');
    const hidden = loadWidget({ chartsPlayer: { height: 220, hidden: true } });
    return wait(20).then(function () {
      assert.strictEqual(hidden.root().style.getPropertyValue('--plai-sticky-clearance'), '0px', 'hidden charts player leaves the 24px marketing safe zone');
    });
  });
}

function logText(ui) {
  const log = queryOne(ui.root(), '.plai-bubble-log');
  if (!log) return '';
  return (log.children || []).map(function (child) { return child.textContent || ''; }).join('\n');
}

function pushEvent(socket, event) {
  socket.onmessage({ data: JSON.stringify(event) });
}

function runGreetingFlash() {
  const ui = loadWidget();
  const coach = "Hi, I'm Plai. I'm your release coach. How can I help you?";
  const oldParts = ['Hey, ', "I'm Play. ", 'I help people ', 'release the music they made with AI tools.'];
  return wait(20).then(function () {
    assert.strictEqual(logText(ui), coach, 'closed panel already shows the coach greeting');
    ui.pill('text').click();
    return wait(40);
  }).then(function () {
    assert.strictEqual(ui.sockets.length, 1, 'Text Plai opens one voice socket');
    const socket = ui.sockets[0];
    oldParts.forEach(function (part) {
      pushEvent(socket, { type: 'response.output_audio_transcript.delta', delta: part });
      const seen = logText(ui);
      assert.ok(seen.indexOf('Hey,') === -1, 'old hello stays off the visible log after ' + JSON.stringify(part));
      assert.ok(!/music they made/i.test(seen), 'old hello body stays off the visible log');
      assert.ok(seen.indexOf(coach) !== -1, 'coach greeting stays visible while the old line streams');
    });
    pushEvent(socket, { type: 'response.output_audio_transcript.done' });
    assert.strictEqual(logText(ui), coach, 'finished old hello is the coach greeting');
    pushEvent(socket, { type: 'response.created' });
    ['Hey, ', "I'm Plai. ", 'What song are you working on?'].forEach(function (part) {
      pushEvent(socket, { type: 'response.output_text.delta', delta: part });
    });
    const real = logText(ui);
    assert.ok(real.indexOf('What song are you working on?') !== -1, 'a real Plai line shows once it leaves the old hello');
    assert.ok(!/music they made/i.test(real), 'the real line does not bring the old hello back');
  });
}

function runQuickChips() {
  const ui = loadWidget();
  return wait(20).then(function () {
    const box = queryOne(ui.root(), '.plai-bubble-quick');
    assert.ok(box && box.hidden !== true, 'quick questions show before the first message');
    assert.strictEqual(box.children.length, 4, 'four quick questions');
    assert.deepStrictEqual(box.children.map(function (node) { return node.textContent; }), [
      'Where do I start?',
      'How does distribution work?',
      'What does it cost?',
      'How do I protect my song?',
    ]);
    assert.ok(logText(ui).indexOf("How can I help you?") !== -1, 'opening line asks how Plai can help');
    box.children[1].click();
    const seen = logText(ui);
    assert.ok(seen.indexOf('How does distribution work?') !== -1, 'the chip is sent as the user message');
    assert.ok(seen.indexOf('All free, all ways.') !== -1, 'distribution answer says the account is free');
    assert.ok(seen.indexOf('No promise of streams or payouts.') !== -1, 'distribution answer does not promise streams');
    const jump = queryOne(ui.root(), '.plai-bubble-jump');
    assert.ok(jump && jump.getAttribute('href') === '/how-it-works.html', 'distribution answer links how it works');
    assert.strictEqual(jump.textContent, 'How it works');
    assert.strictEqual(box.hidden, true, 'chips hide after the first message');
    assert.strictEqual(ui.sockets.length, 0, 'a saved chip answer does not call the voice agent');
    assert.ok(ui.pill('talk') && ui.pill('text'), 'Talk and Text stay available');
  });
}

function run() {
  return runGreetingFlash().then(runQuickChips).then(function () {
    runStatic();
    return runClicks().then(runPhoneChrome).then(runPageTalk).then(runPageText).then(runChartsClearance);
  }).then(function () {
    console.log('plai-bubble.test.js ok');
  });
}

Promise.resolve(run()).catch(function (err) {
  console.error(err);
  process.exit(1);
});
