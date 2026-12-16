'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

function read(rel) {
  return fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
}

function run() {
  const css = read('site.css');
  const night = css.indexOf('Signed-in drawer on the night background.');
  assert.ok(night !== -1, 'night drawer contrast block is in site.css');
  assert.ok(night > css.indexOf('color: #161616'), 'contrast block sits after the paper-theme link color');
  const nightCss = css.slice(night);
  assert.ok(/body\.app \.side\.side-fresh \.side-nav a[\s\S]*?color:\s*#f3e8ff/.test(nightCss), 'signed-in drawer rows are light #f3e8ff');
  assert.ok(/a\.side-roadmap[\s\S]*?box-shadow:\s*none/.test(nightCss), 'Roadmap row drops the empty gold outline');
  assert.ok(/a\.on[\s\S]*?background:\s*#ffe14a/.test(nightCss), 'active drawer row stays the yellow highlight');
  assert.ok(/a\.side-action[\s\S]*?background:\s*#f3cb47/.test(nightCss), 'Submit a release stays the gold row');
  assert.ok(/side-nav a::before[\s\S]*?background-color:\s*#f3e8ff/.test(nightCss), 'drawer icons are light on the dark menu');
  assert.ok(/\.pro-card p[\s\S]*?color:\s*#f3e8ff/.test(nightCss), 'Your account card text is light');

  const neon = read('neon-pages.css');
  assert.ok(/\.nav\.nav-open \.nav-links[\s\S]*?display:\s*flex !important/.test(neon), 'feature-page phone drawer shows its links when open');

  console.log('drawer-contrast.test.js: ok');
}

run();
