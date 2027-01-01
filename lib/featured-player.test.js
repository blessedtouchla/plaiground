'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const player = require('./featured-player');

function read(rel) {
  return fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
}

function run() {
  const shipped = JSON.parse(read('data/featured-player.json'));
  assert.ok(Array.isArray(shipped), 'shipped featured list is an array');
  assert.strictEqual(shipped.length, 13, 'shipped featured list has the 13 verified tracks');
  const shippedTracks = player.normalizeList(shipped);
  assert.strictEqual(shippedTracks.length, 13, 'every shipped track is a valid Spotify embed');
  assert.strictEqual(shipped[0].title, 'My way back home');
  assert.strictEqual(shipped[12].title, 'Géneros Top');
  assert.strictEqual(shippedTracks[0].label_class, null);
  assert.strictEqual(shippedTracks[5].label_class, 'AI-assisted');
  assert.strictEqual(shippedTracks[12].label_class, 'Fully AI');
  shipped.forEach(function (row) {
    assert.ok(!/Ada Night|Jules Park|Nia Bell|Night Drive|Gold Line|Static Bloom/.test(JSON.stringify(row)), 'fixture titles stay out of the shipped list');
  });

  const fixture = JSON.parse(read('lib/fixtures/featured-player.json'));
  assert.ok(fixture.length >= 3, 'fixture has a few test tracks');
  const tracks = player.normalizeList(fixture);
  assert.strictEqual(tracks.length, 3);
  assert.strictEqual(tracks[0].embed_url, 'https://open.spotify.com/embed/track/0000000000000000000001');
  assert.strictEqual(tracks[1].label_class, 'AI-assisted');
  assert.strictEqual(tracks[2].label_class, 'Fully AI');
  tracks.forEach(function (track) {
    assert.ok(track.embed_url.indexOf('https://open.spotify.com/embed/track/') === 0);
    assert.ok(!/autoplay/i.test(track.embed_url));
  });

  assert.strictEqual(player.trackIdFromUrl('https://open.spotify.com/track/0000000000000000000001'), '0000000000000000000001');
  assert.strictEqual(player.trackIdFromUrl('https://open.spotify.com/album/0000000000000000000001'), '');
  assert.strictEqual(player.embedUrl('short'), '');
  assert.strictEqual(player.normalizeTrack({ artist: 'Ada', title: 'Song', spotify_track_url: 'https://example.com', label_class: 'Human' }), null);
  assert.strictEqual(player.normalizeTrack({ artist: 'Ada', title: 'Song', spotify_track_url: fixture[0].spotify_track_url, label_class: 'Nope' }), null);
  const unlabeled = player.normalizeTrack({
    artist: 'Ada',
    title: 'Song',
    spotify_track_url: fixture[0].spotify_track_url,
    label_class: null,
  });
  assert.ok(unlabeled, 'null label_class is allowed');
  assert.strictEqual(unlabeled.label_class, null);

  const shuffled = player.shuffle(tracks, function () { return 0; });
  assert.strictEqual(shuffled.length, 3);
  assert.notDeepStrictEqual(shuffled.map(function (row) { return row.title; }), tracks.map(function (row) { return row.title; }));

  assert.strictEqual(player.isAllowedPage('/'), false);
  assert.strictEqual(player.isAllowedPage('/index.html'), false);
  assert.strictEqual(player.isAllowedPage('/releases'), true);
  assert.strictEqual(player.isAllowedPage('/releases.html'), true);
  assert.strictEqual(player.isAllowedPage('/blog'), true);
  assert.strictEqual(player.isAllowedPage('/blog/welcome'), true);
  assert.strictEqual(player.isAllowedPage('/artists'), true);
  assert.strictEqual(player.isAllowedPage('/charts'), true);
  assert.strictEqual(player.isAllowedPage('/charts/top-100'), true);
  assert.strictEqual(player.isAllowedPage('/admin'), false);
  assert.strictEqual(player.isAllowedPage('/login'), false);
  assert.strictEqual(player.isAllowedPage('/upload'), false);
  assert.strictEqual(player.isAllowedPage('/dashboard'), false);
  assert.strictEqual(player.isAllowedPage('/settings'), false);
  assert.strictEqual(player.isAllowedPage('/featured'), false);

  const memory = {
    data: {},
    getItem(key) { return Object.prototype.hasOwnProperty.call(this.data, key) ? this.data[key] : null; },
    setItem(key, value) { this.data[key] = String(value); },
  };
  assert.strictEqual(player.readCollapsed(memory), true);
  player.writeCollapsed(false, memory);
  assert.strictEqual(player.readCollapsed(memory), false);
  player.writeCollapsed(true, memory);
  assert.strictEqual(player.readCollapsed(memory), true);

  const ui = read('featured-player.js');
  const css = read('featured-player.css');
  const page = read('featured/index.html');
  const pageJs = read('featured-page.js');
  const site = read('site.js');
  const readme = read('data/featured-player.md');

  assert.ok(ui.includes('Featured on plai'), 'player heading is Featured on plai');
  assert.ok(ui.includes('createElement(\'iframe\')') || ui.includes('createElement("iframe")'), 'player creates the Spotify iframe in script');
  assert.ok(ui.includes('ensureIframe'), 'iframe loads after tap or expand');
  assert.ok(ui.includes('frame.src = track.embed_url'), 'next and previous update the Spotify iframe src');
  assert.ok(!/autoplay/i.test(ui), 'player does not autoplay');
  assert.ok(css.includes('#F3CB47') && css.includes('#782FB1') && css.includes('#D03083'), 'player uses the site neon colors');
  assert.ok(/min-height:\s*44px/.test(css) && /min-width:\s*44px/.test(css), 'tap targets are iPhone sized');
  assert.ok(/height:\s*80px/.test(css), 'compact embed stays 80px tall');
  assert.ok(site.includes('featured-player.js'), 'site.js boots the player on public pages');
  assert.ok(site.includes('lib/featured-player.js'), 'site.js loads the featured player helpers');
  assert.ok(site.includes('href: "/featured"') && site.includes('label: "Listen"'), 'public nav Listen link goes to /featured');
  assert.ok(read('index.html').includes('data-home-featured'), 'homepage shows a featured songs row');
  assert.ok(read('dashboard.html').includes('class="side-nav"'), 'signed-in dashboard keeps the side nav');
  assert.ok(page.includes('Featured on plai'), 'featured page uses the same heading');
  assert.ok(page.includes('data-featured-list'), 'featured page lists tracks');
  assert.ok(pageJs.includes('open.spotify.com/embed/track/') || pageJs.includes('embed_url'), 'featured page uses official Spotify embeds');
  assert.ok(readme.includes('null'), 'README note says label_class may be null');
  assert.ok(ui.includes('chip.hidden'), 'player hides the chip when label_class is null');
  assert.ok(pageJs.includes('if (track.label_class)'), 'featured cards hide the chip when label_class is null');
  assert.ok(!/ToneGrid|TooLost|Suno|DistroKid|Flossy/i.test(ui + css + page + pageJs + readme), 'featured player copy stays clear of partner names');
  assert.ok(!/[—–]/.test(ui + page + pageJs + readme), 'featured player copy has no em dash');
  assert.ok(!/\$\d/.test(page + ui), 'featured player copy has no prices');

  console.log('lib/featured-player.test.js ok');
}

run();
