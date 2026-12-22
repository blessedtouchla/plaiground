'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function read(rel) {
  return fs.readFileSync(path.join(__dirname, rel), 'utf8');
}

function loadPixel(opts) {
  const options = opts || {};
  const scripts = [];
  const cookies = options.cookie || '';
  const store = Object.assign({}, options.store || {});
  const document = {
    cookie: cookies,
    readyState: 'complete',
    head: {
      appendChild(node) { scripts.push(node); },
    },
    createElement() {
      return { async: false, src: '', parentNode: null };
    },
    getElementsByTagName() {
      return [{ parentNode: { insertBefore(node) { scripts.push(node); } } }];
    },
    addEventListener() {},
  };
  const window = {
    document: document,
    localStorage: {
      getItem(key) { return Object.prototype.hasOwnProperty.call(store, key) ? store[key] : null; },
    },
    PLAIGROUND_META_PIXEL_ID: options.pixelId,
  };
  vm.runInNewContext(read('meta-pixel.js'), {
    window: window,
    document: document,
    globalThis: window,
  });
  return { window: window, scripts: scripts };
}

function run() {
  const funnel = read('funnel-analytics.js');
  assert.ok(!funnel.includes("va('event'"));
  assert.ok(!funnel.includes('va("event"'));
  assert.ok(funnel.includes('PlaigroundAnalytics'));
  assert.ok(read('signup.html').includes("PlaigroundAnalytics.track('signup_completed'"));
  assert.ok(!read('signup.html').includes("va('event'"));
  assert.ok(read('site.js').includes('/_vercel/insights/script.js'));
  assert.ok(read('site.js').includes('/meta-pixel.js'));
  assert.ok(read('signup.html').includes('/meta-pixel.js'));
  assert.ok(read('login.html').includes('/meta-pixel.js'));
  assert.ok(read('start.html').includes('/meta-pixel.js'));
  assert.ok(read('start/index.html').includes('/meta-pixel.js'));

  const start = read('start.html');
  assert.ok(start.includes('Free Split Sheet + Free Music Release. All Free, All Ways.'));
  assert.ok(start.includes('Lock your song splits in minutes with a free split sheet, keep your AI song credits clean, and release your music free.'));
  assert.ok(start.includes('Create your free split sheet'));
  assert.ok(start.includes('Set your clean artist and AI credits'));
  assert.ok(start.includes('Release free. All free, all ways.'));
  assert.ok(start.includes('data-meta-lead'));
  assert.ok(start.includes('href="/signup.html"'));
  assert.ok(start.includes('Sign In'));
  assert.ok(start.includes('Start Free'));
  assert.ok(start.includes('class="start-page"'));
  assert.ok(!/—/.test(start));
  assert.ok(!/\$\d/.test(start));
  assert.ok(!/ToneGrid|TooLost|Suno|DistroKid|Flossy/i.test(start));
  assert.ok(!/guarantee/i.test(start));
  assert.ok(!start.includes('nav-links'));
  assert.ok(read('start.css').includes('#160a22'));
  assert.ok(!read('start.css').includes('background:#fff') && !read('start.css').includes('background: #fff'));
  assert.ok(!read('start.css').includes('background:#FFFFFF') && !read('start.css').includes('background: #FFFFFF'));

  const helper = read('meta-pixel.js');
  assert.ok(helper.includes("var META_PIXEL_ID = '';"));
  assert.ok(helper.includes('PLAIGROUND_META_PIXEL_ID'));
  assert.ok(helper.includes('CompleteRegistration'));
  assert.ok(helper.includes('Lead'));
  assert.ok(helper.includes('PageView'));

  const unset = loadPixel();
  assert.strictEqual(unset.window.PlaigroundMetaPixel.pixelId(), '');
  assert.strictEqual(unset.window.PlaigroundMetaPixel.ready(), false);
  unset.window.PlaigroundMetaPixel.track('Lead');
  unset.window.PlaigroundMetaPixel.pageView();
  assert.strictEqual(unset.scripts.length, 0);
  assert.ok(!unset.window.fbq);

  const set = loadPixel({ pixelId: '123456789012345' });
  assert.strictEqual(set.window.PlaigroundMetaPixel.pixelId(), '123456789012345');
  assert.ok(set.window.fbq);
  set.window.PlaigroundMetaPixel.track('Lead');
  set.window.PlaigroundMetaPixel.track('CompleteRegistration');

  const denied = loadPixel({ pixelId: '123456789012345', cookie: 'plaiground_consent=denied' });
  denied.window.PlaigroundMetaPixel.track('Lead');
  assert.ok(!denied.window.fbq);

  const vercel = read('vercel.json');
  assert.ok(vercel.includes('"outputDirectory": "."'));
  assert.ok(!read('blog.html').includes('meta-pixel.js?v=changed-by-this-test'));

  console.log('meta-ads-start.test.js ok');
}

run();
