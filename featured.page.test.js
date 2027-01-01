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
