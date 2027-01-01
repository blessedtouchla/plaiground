'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

function read(file) {
  return fs.readFileSync(path.join(__dirname, file), 'utf8');
}

function run() {
  const html = read('featured/index.html');
  const js = read('featured-page.js');
  const data = JSON.parse(read('data/featured-player.json'));
  const fixture = JSON.parse(read('lib/fixtures/featured-player.json'));

  assert.ok(html.includes('<link rel="canonical" href="https://www.wannaplai.com/featured"'), 'featured page canonical is /featured');
  assert.ok(html.includes('Featured on plai'), 'featured page heading is Featured on plai');
  assert.ok(html.includes('official Spotify player'), 'featured page names the official Spotify player');
  assert.ok(html.includes('No featured songs are listed yet.'), 'empty list has a plain empty state');
  assert.ok(html.includes('My way back home'), 'featured page ships crawlable song titles');
  assert.ok(html.includes('/release/herman-watson-my-way-back-home'), 'featured titles link to public release pages');
  assert.ok(js.includes('https://open.spotify.com/embed/track/') || js.includes('embed_url'), 'cards use the official embed URL');
  assert.ok(js.includes("height', '80'") || js.includes('height="80"') || js.includes("'80'"), 'cards use the compact 80px embed');
  assert.ok(!/autoplay/i.test(html + js), 'featured page does not autoplay');
  assert.strictEqual(data.length, 13, 'shipped JSON has the 13 verified tracks');
  assert.ok(data.some(function (row) { return row.label_class == null; }), 'some shipped tracks have a null label');
  assert.ok(fixture.length >= 3, 'test tracks live only in the fixture');
  fixture.forEach(function (row) {
    assert.ok(!JSON.stringify(data).includes(row.title), 'fixture titles are not shipped');
    assert.ok(!JSON.stringify(data).includes(row.spotify_track_url), 'fixture Spotify ids are not shipped');
  });
  assert.ok(js.includes('if (track.label_class)'), 'featured cards hide a null label chip');
  assert.ok(!/ToneGrid|TooLost|Suno|DistroKid|Flossy/i.test(html + js), 'featured page copy stays clear of partner names');
  assert.ok(!/[—–]/.test(html + js), 'featured page copy has no em dash');
  assert.ok(html.includes('plai'), 'brand is spelled plai in sentences');
  assert.ok(/padding:\s*calc\(var\(--nav-h/.test(read('featured-page.css')), 'featured page clears the fixed header');
  assert.ok(html.includes('href="/featured">Listen</a>'), 'featured page public nav links Listen to /featured');

  const index = read('index.html');
  const homeJs = read('home-featured.js');
  const homeCss = read('home-featured.css');
  const site = read('site.js');
  assert.ok(index.includes('href="/featured">Listen</a>'), 'homepage public nav links Listen to /featured');
  assert.ok(index.includes('data-home-featured'), 'homepage has a featured songs section');
  assert.ok(index.includes('See all featured songs'), 'homepage featured row links to the full list');
  assert.ok(index.includes('home-featured.js'), 'homepage loads the featured songs row');
  assert.ok(index.includes('lib/featured-player.js'), 'homepage uses the featured player library');
  assert.ok(homeJs.includes('DATA_URL') && homeJs.includes('normalizeList'), 'homepage row reads the featured player list');
  assert.ok(homeJs.includes('embed_url'), 'homepage row uses official Spotify embeds');
  assert.ok(!/autoplay/i.test(index + homeJs), 'homepage featured row does not autoplay');
  assert.ok(homeCss.includes('#F3CB47') && homeCss.includes('#782FB1') && homeCss.includes('#D03083'), 'homepage featured row uses the site neon colors');
  assert.ok(/min-height:\s*44px/.test(homeCss), 'homepage featured link is iPhone tappable');
  assert.ok(/height:\s*152px/.test(homeCss), 'homepage Spotify embeds stay tall enough to tap on iPhone');
  assert.ok(/-webkit-overflow-scrolling:\s*touch/.test(homeCss), 'homepage featured row scrolls on iPhone');
  assert.ok(homeJs.includes("'152'") || homeJs.includes('"152"'), 'homepage row uses the 152px Spotify embed');
  assert.ok(site.includes('href: "/featured"') && site.includes('label: "Listen"'), 'shared public nav adds Listen before login');
  assert.ok(!/ToneGrid|TooLost|Suno|DistroKid|Flossy/i.test(homeJs + homeCss + index.slice(index.indexOf('data-home-featured'), index.indexOf('data-home-featured') + 800)), 'homepage featured copy stays clear of partner names');
  assert.ok(!/[—–]/.test(homeJs + homeCss), 'homepage featured copy has no em dash');

  const blocked = ['admin.html', 'login.html', 'upload.html', 'dashboard.html', 'settings.html'];
  blocked.forEach(function (file) {
    const src = read(file);
    assert.ok(!src.includes('featured-player.js'), file + ' does not hardcode the mini player');
  });

  ['index.html', 'releases.html', 'blog.html', 'artists.html', 'charts.html'].forEach(function (file) {
    assert.ok(read(file).includes('site.js'), file + ' loads site.js so the mini player can boot');
  });

  console.log('featured.page.test.js ok');
}

run();
