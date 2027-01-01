'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const STAMP = '20261014pixels';
const CSS_STAMP = '20261007polish';
const NAV_STAMP = '20260917pl2';
const ARTISTS_STAMP = '20260922ar3';
const HOME_OLD = '20260918h3';

const PUBLIC_PAGES = [
  'index.html',
  'how-it-works.html',
  'transparency.html',
  'faq.html',
  'basic.html',
  'creator.html',
  'pro.html',
  'boost.html',
  'about.html',
  'contact.html',
  'login.html',
  'signup.html',
  'royalties.html',
  'plai.html',
  'blog.html',
  'charts.html',
];

function read(rel) {
  return fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
}

function teslaCut(css) {
  const start = css.indexOf('/* -- Public nav sections (Product / After upload / Trust / Listen / Stories) -- */');
  assert.ok(start !== -1, 'public nav sections cut is in site.css');
  return css.slice(start);
}

function run() {
  const css = read('site.css');
  const js = read('site.js');
  const cut = teslaCut(css);
  const index = read('index.html');
  const dash = read('dashboard.html');
  const artists = read('artists.html');
  const header = index.match(/<header class="nav">[\s\S]*?<\/header>/);
  const hero = index.match(/<section class="hero"[\s\S]*?<\/section>/);

  assert.ok(header, 'homepage keeps the public header');
  assert.ok(index.includes('site.css?v=20261023menu2'), 'homepage cache-busts site.css');
  assert.ok(index.includes('site.js?v=20261024acc1'), 'homepage cache-busts site.js');
  assert.ok(!index.includes('site.css?v=' + HOME_OLD), 'h3 stamp is retired after the public nav pass');
  assert.ok(!index.includes('site.css?v=20260924w1'), 'w1 stamp is retired after the pricing story');
  assert.ok(!index.includes('site.css?v=20260924p1'), 'p1 stamp is retired after the locked prices');
  assert.ok(!index.includes('site.css?v=20260924p2'), 'p2 stamp is retired after the pricing ladder');
  assert.ok(!index.includes('site.css?v=20260918n1'), 'n1 stamp is retired after the visible-bar fix');
  assert.ok(!index.includes('site.js?v=20260918h1'), 'h1 site.js stamp is retired after the public nav pass');
  assert.ok(/href="\/index\.html"/.test(header[0].match(/<a class="logo"[^>]*>/)[0]), 'homepage wordmark is root-absolute /index.html');

  PUBLIC_PAGES.forEach(function (file) {
    const html = read(file);
    const nav = html.match(/<nav class="nav-links"[^>]*>[\s\S]*?<\/nav>/);
    assert.ok(nav, file + ' keeps the public nav');
    if (file !== 'index.html') {
      const cssStamp = file === 'plai.html' ? '20270101talk' : (file === 'signup.html' ? '20261023menu2' : CSS_STAMP);
      assert.ok(html.includes('site.css?v=' + cssStamp), file + ' cache-busts site.css at ' + cssStamp);
    }
    if (file !== 'blog.html') assert.ok(nav[0].includes('How it works') || nav[0].includes('How It Works'), file + ' keeps How it works');
    if (file === 'index.html' || file === 'blog.html') return;
    assert.ok(/href="\/featured">Listen<\/a>/.test(nav[0]), file + ' keeps Listen');
    assert.ok(/SIQA Charts/.test(nav[0]), file + ' keeps SIQA Charts');
    assert.ok(/href="\/blog">Blog<\/a>/.test(nav[0]), file + ' keeps Blog');
    assert.ok(/Talk to Plai/.test(nav[0]), file + ' keeps Talk to Plai');
    assert.ok(html.includes('Log in'), file + ' keeps Log in');
    assert.ok(!/href="boost.html">Boost<\/a>/.test(nav[0]), file + ' does not invent Boost on the public bar');
    assert.ok(!/>Admin</.test(nav[0]), file + ' does not invent Admin on the public bar');
    assert.ok(!/ToneGrid|DistroKid|hop\.put|\bCEO\b/i.test(nav[0]), file + ' no hop / distributor / CEO in the public bar');
  });

  assert.ok(js.includes('header.classList.add("is-public-bar")'), 'public header is marked for the Tesla bar');
  assert.ok(js.includes('return "/index.html"'), 'logged-out wordmark stays root-absolute /index.html');
  assert.ok(js.includes('setupPublicMenu') && js.includes('setupAppMenu'), 'signed-in and public menus stay separate');
  assert.ok(js.includes('setupPublicBlogLink'), 'Blog injector stays');
  assert.ok(js.includes('setupPublicNavSections'), 'shared builder groups the public nav');
  assert.ok(!js.includes('hop.put') && !/ToneGrid|DistroKid/.test(js), 'public nav JS does not invent hop or a distributor');
  assert.ok(js.includes('label: "Listen"') && js.includes('label: "Talk to Plai"'), 'public nav names Listen and Talk to Plai');
  assert.ok(!/Suno/.test(js), 'public nav JS does not say Suno');

  assert.ok(/\.public-menu-toggle \{ display: inline-flex !important; \}/.test(cut), 'phone shows Menu so the sectioned drawer can open');
  assert.ok(/data-nav-group="listen"|nav-group-label/.test(css), 'Listen / Stories labels exist for the drawer');
  assert.ok(/\.nav\.nav-open \.nav-group-label/.test(cut), 'open Menu shows section labels');
  assert.ok(/\.nav\.nav-open \.nav-links \{[\s\S]*flex-direction:\s*column/.test(cut), 'open Menu stacks the sections');
  assert.ok(/flex-direction:\s*row/.test(cut), 'Log in stays quiet on the same top row');
  assert.ok(/\.nav-links,\s*\n\s*\.nav-actions \{ display: none !important; \}/.test(cut), 'closed phone bar hides the link row so gold Enter stays the primary');
  assert.ok(!/#d03083|#D03083/.test(cut), 'Magenta stays off this public bar pass');
  assert.ok(!/#3[Ff][Ee]07[Aa]|#F09416/.test(cut), 'Green/Orange stay off this public bar pass');
  assert.ok(!/ToneGrid|DistroKid|distributor|hop\.put|Elon|CEO/i.test(cut), 'cut does not invent hop / distributor / CEO');

  assert.ok(dash.includes('site.css?v=' + NAV_STAMP), '#290 signed-in nav Tesla stamp is not reverted');
  assert.ok(/<p class="side-label">Create<\/p>/.test(dash) && /<p class="side-label">Act<\/p>/.test(dash) && /<p class="side-label">Money<\/p>/.test(dash) && /<p class="side-label">Plai<\/p>/.test(dash) && /<p class="side-label">Account<\/p>/.test(dash), 'signed-in nav is Create / Act / Money / Plai / Account');
  assert.ok(artists.includes('site.css?v=' + ARTISTS_STAMP), '#293 Artist Profiles Tesla stamp is not reverted');
  assert.ok(hero[0].includes('Start Free'), 'gold CTA stays the homepage primary');
  assert.ok(!/Join for free/.test(hero[0]), 'hero does not grow a second primary');
  assert.ok(index.includes('class="hero-logo"'), '#303 living wordmark is not reverted');
  assert.ok(read('charts-top-100.html').includes('href="/index.html"'), '#301 genre logo still goes home');
  assert.ok(read('charts.js').includes('openBrowse(href)'), '#302 mini-player browse shell stays');

  console.log('lib/public-nav-tesla-cut.test.js ok');
}

run();
