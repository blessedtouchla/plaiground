'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

function read(rel) {
  return fs.readFileSync(path.join(__dirname, rel), 'utf8');
}

const BANNED = /ToneGrid|TooLost|Suno|DistroKid|Flossy/i;
const BAD_COLOR = /#7D3CFF|#FF3C8E|#F5C542|#7d3cff|#ff3c8e|#f5c542/;

function visible(html) {
  return html
    .replace(/<script\b[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ');
}

function run() {
  const pages = ['index.html', 'es/index.html', 'pt/index.html', 'fr/index.html'];
  pages.forEach(function (file) {
    const html = read(file);
    const copy = visible(html);
    assert.ok(html.includes('home-v4'), file + ' is the V4 homepage');
    assert.ok(html.includes('assets/plaiground-logo.png'), file + ' uses the official logo');
    assert.ok(/<img class="hero-logo" src="(?:\/)?assets\/plaiground-logo\.png"/.test(html), file + ' puts the official logo at the top of the hero');
    assert.ok(html.indexOf('class="hero-logo"') < html.indexOf('id="home-title"'), file + ' hero logo sits above the headline');
    assert.ok(html.includes('assets/plai-avatar.png'), file + ' uses the real Plai avatar');
    assert.ok(html.includes('hreflang="es"') && html.includes('hreflang="pt-BR"') && html.includes('hreflang="fr"'), file + ' keeps hreflang');
    assert.ok(!html.includes('$'), file + ' has no dollar signs');
    assert.ok(!html.includes('\u2014'), file + ' has no em dashes');
    assert.ok(!BANNED.test(html), file + ' does not name a banned partner');
    assert.ok(!BAD_COLOR.test(html), file + ' stays on brand-board colors');
    assert.ok(!/href="\/blog"/.test(html.match(/<nav class="nav-links"[\s\S]*?<\/nav>/)[0]), file + ' keeps Blog out of the top nav');
    assert.ok(/href="\/featured"/.test(html.match(/<nav class="nav-links"[\s\S]*?<\/nav>/)[0]), file + ' keeps Listen in the top nav');
    assert.ok(/href="\/plai\.html"/.test(html.match(/<nav class="nav-links"[\s\S]*?<\/nav>/)[0]), file + ' keeps Talk to Plai in the top nav');
    assert.ok(/href="\/free"/.test(html.match(/<nav class="nav-links"[\s\S]*?<\/nav>/)[0]), file + ' nav links How it\'s free to /free');
    assert.ok(!/#pricing/.test(html.match(/<nav class="nav-links"[\s\S]*?<\/nav>/)[0]), file + ' nav does not point at the old pricing hash');
    assert.ok(html.includes('data-home-featured'), file + ' wires the featured songs row');
    assert.ok(html.includes('home-featured.js'), file + ' loads the featured songs row');
    assert.ok(html.includes('id="released-playlist"'), file + ' wires the released playlist section');
    assert.ok(/id="released-playlist"[^>]*hidden/.test(html), file + ' playlist stays hidden until real tracks exist');
    assert.ok(html.includes('href="/distribution"') && html.includes('href="/publishing"') && html.includes('href="/royalties"') && html.includes('href="/charts"'), file + ' how steps link the real pages');
    assert.ok(html.includes('data-how-start-free') && html.includes('href="/signup"'), file + ' how section Start free goes to signup');
    assert.ok(html.includes('href="/artists"') && html.includes('href="/research"') && html.includes('href="/ar"') && html.includes('href="/epk-maker"'), file + ' more free tools link working pages');
  });

  const index = read('index.html');
  assert.ok(index.includes('href="/free" data-i18n="home.v4.freeNav">How it\'s free</a>'), 'English homepage nav says How it\'s free');
  assert.ok(index.includes('Made with AI? You\'re welcome here.'), 'release step welcomes AI-made music');
  assert.ok(index.includes('Release your music free.'), 'English hero headline is locked');
  assert.ok(index.includes('HUMAN · AI-ASSISTED · FULL AI'), 'English eyebrow is locked');
  assert.ok(index.includes('Keep 100% of your royalties · BMI-Approved Publisher · All free, all ways'), 'trust bar is locked');
  assert.ok(index.includes('PLAIGROUND is free music distribution and publishing for every musician.'), 'homepage definition is plain HTML');
  assert.ok(index.includes('<title>PLAIGROUND: Free Music Distribution and Publishing for Every Musician</title>'), 'homepage title is the free distribution line');
  assert.ok(index.includes('Make it. Own it. Release it.'), 'closing headline is locked');
  assert.ok(index.includes('href="/signup"'), 'Start Free uses the real signup route');
  assert.ok(read('home-v4.css').includes('#F3CB47') && read('home-v4.css').includes('#782FB1') && read('home-v4.css').includes('#D03083'), 'V4 CSS uses brand-board colors');
  assert.ok(read('home-v4.css').includes('background: #050505 !important'), 'V4 CSS keeps the homepage dark against the paper theme');
  assert.ok(read('home-v4.css').includes('width: clamp(320px, 34vw, 480px)'), 'desktop hero logo stays in the 320-480px range');
  assert.ok(read('home-v4.css').includes('width: 76vw'), 'phone hero logo stays about three quarters of the screen');
  assert.ok(!BAD_COLOR.test(read('home-v4.css')), 'V4 CSS avoids retired brand colors');
  const catalog = JSON.parse(read('data/released-on-plaiground.json'));
  assert.ok(Array.isArray(catalog.tracks) && catalog.tracks.length === 0, 'playlist catalog ships empty until real opted-in tracks exist');
  assert.ok(read('home-v4.js').includes('/data/released-on-plaiground.json'), 'playlist reads the opted-in catalog file');
  assert.ok(read('es/index.html').includes('Lanza tu música gratis.'), 'Spanish homepage is translated');
  assert.ok(read('pt/index.html').includes('Lance sua música grátis.'), 'Portuguese homepage is translated');
  assert.ok(read('fr/index.html').includes('Publiez votre musique gratuitement.'), 'French homepage is translated');
  assert.ok(read('site.js').includes('home-v4'), 'public chrome leaves the V4 homepage nav and footer alone');

  console.log('home-v4.test.js ok');
}

run();
