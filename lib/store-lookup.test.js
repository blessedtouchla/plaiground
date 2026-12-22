'use strict';

const assert = require('assert');
const lookup = require('./store-lookup');

function jsonRes(body, status) {
  return {
    ok: status == null ? true : status >= 200 && status < 300,
    status: status || 200,
    url: '',
    json: async () => body,
    text: async () => JSON.stringify(body),
  };
}

function htmlRes(html, status, url) {
  return {
    ok: status == null ? true : status >= 200 && status < 300,
    status: status || 200,
    url: url || '',
    json: async () => ({}),
    text: async () => html,
  };
}

async function run() {
  lookup.resetForTests();
  const calls = [];
  lookup.setFetchForTests(async function (url) {
    calls.push(String(url));
    const href = String(url);
    if (href.indexOf('itunes.apple.com/lookup?upc=4069977686446') !== -1) {
      return jsonRes({
        resultCount: 2,
        results: [
          {
            wrapperType: 'collection',
            collectionId: 6847261191,
            artistId: 1143372001,
            artistName: 'Herman Watson',
            collectionViewUrl: 'https://music.apple.com/us/album/nasty-single/6847261191?uo=4',
            artistViewUrl: 'https://music.apple.com/us/artist/herman-watson/1143372001?uo=4',
            releaseDate: '2026-11-16T08:00:00Z',
          },
          {
            wrapperType: 'track',
            trackId: 6847261527,
            trackName: 'Nasty',
            collectionId: 6847261191,
            artistId: 1143372001,
            artistName: 'Herman Watson',
            trackViewUrl: 'https://music.apple.com/us/album/nasty/6847261191?i=6847261527&uo=4',
            artistViewUrl: 'https://music.apple.com/us/artist/herman-watson/1143372001?uo=4',
            releaseDate: '2026-11-16T08:00:00Z',
          },
        ],
      });
    }
    if (href.indexOf('api.deezer.com/track/isrc:DE1QW2692768') !== -1) {
      return jsonRes({
        id: 4473838372,
        link: 'https://www.deezer.com/track/4473838372',
        artist: { id: 5694659, name: 'Herman Watson' },
        album: { id: 1168306212 },
      });
    }
    if (href.indexOf('api.deezer.com/artist/5694659') !== -1) {
      return jsonRes({ id: 5694659, name: 'Herman Watson', nb_fan: 2, link: 'https://www.deezer.com/artist/5694659' });
    }
    if (href.indexOf('open.spotify.com/embed/album/4beBa0C4JgFnAcFgAgJFzf') !== -1) {
      return htmlRes('spotify:track:3nQ9pJoja9LQ2AKpg20hx1 spotify:artist:2uwi44BiWfSG7PK1DpSi13');
    }
    if (href.indexOf('open.spotify.com/track/3nQ9pJoja9LQ2AKpg20hx1') !== -1) {
      return htmlRes('<span>2,699 plays</span> spotify:artist:2uwi44BiWfSG7PK1DpSi13');
    }
    if (href.indexOf('open.spotify.com/artist/2uwi44BiWfSG7PK1DpSi13') !== -1) {
      return htmlRes('<meta content="Artist · 137 monthly listeners." /><p data-encore-id="text">27</p><p data-encore-id="text">Followers</p>');
    }
    if (href.indexOf('music.amazon.com/albums/B0HLB8G4QW') !== -1) {
      return htmlRes('amazon', 200, href);
    }
    if (href.indexOf('tidal.com') !== -1 && href.indexOf('565029877') !== -1) {
      return htmlRes('missing', 404, href);
    }
    return htmlRes('', 404, href);
  });

  const nasty = await lookup.lookupRelease({
    upc: '4069977686446',
    isrc: 'DE1QW2692768',
    title: 'Nasty',
    artist: 'Herman Watson',
    release_date: '2026-11-16',
    deliveries: [
      { dsp: 'spotify', status: 'live', dsp_release_id: '4beBa0C4JgFnAcFgAgJFzf' },
      { dsp: 'amazon-music', status: 'pending' },
    ],
  });
  assert.strictEqual(nasty.ok, true);
  const apple = nasty.stores.filter((row) => row.dsp === 'apple-music')[0];
  const deezer = nasty.stores.filter((row) => row.dsp === 'deezer')[0];
  const spotify = nasty.stores.filter((row) => row.dsp === 'spotify')[0];
  assert.ok(apple.url.indexOf('6847261527') !== -1 || apple.url.indexOf('6847261191') !== -1);
  assert.strictEqual(deezer.url, 'https://www.deezer.com/track/4473838372');
  assert.strictEqual(spotify.url, 'https://open.spotify.com/track/3nQ9pJoja9LQ2AKpg20hx1');
  assert.strictEqual(nasty.public_stats.spotify_plays, 2699);
  assert.strictEqual(nasty.public_stats.deezer_fans, 2);
  assert.strictEqual(nasty.public_stats.spotify_followers, 27);
  assert.strictEqual(nasty.public_stats.spotify_monthly_listeners, 137);
  assert.ok(nasty.live_count >= 3);
  assert.ok(!nasty.stores.some((row) => row.dsp === 'tidal'));
  assert.ok(nasty.checked_at);

  const firstCalls = calls.length;
  const cached = await lookup.lookupRelease({
    upc: '4069977686446',
    isrc: 'DE1QW2692768',
    title: 'Nasty',
    release_date: '2026-11-16',
    deliveries: [
      { dsp: 'spotify', status: 'live', dsp_release_id: '4beBa0C4JgFnAcFgAgJFzf' },
    ],
  });
  assert.strictEqual(cached.public_stats.spotify_plays, 2699);
  assert.strictEqual(calls.length, firstCalls, 'second lookup uses the day cache');

  const artist = await lookup.lookupArtist({
    id: 'artist-1',
    name: 'Herman Watson',
    platform_links: [{ platform: 'spotify', url: 'https://open.spotify.com/artist/manualKeep', value: 'https://open.spotify.com/artist/manualKeep' }],
    releases: [{
      upc: '4069977686446',
      isrc: 'DE1QW2692768',
      title: 'Nasty',
      release_date: '2026-11-16',
      deliveries: [{ dsp: 'spotify', status: 'live', dsp_release_id: '4beBa0C4JgFnAcFgAgJFzf' }],
    }],
  });
  const spotifyLink = artist.platform_links.filter((row) => row.platform === 'spotify')[0];
  assert.strictEqual(spotifyLink.url, 'https://open.spotify.com/artist/manualKeep');
  assert.strictEqual(spotifyLink.source, 'manual');
  assert.ok(artist.platform_links.some((row) => row.platform === 'apple-music' && row.source === 'lookup'));
  assert.ok(artist.platform_links.some((row) => row.platform === 'deezer' && row.source === 'lookup'));
  assert.strictEqual(artist.public_stats.deezer_fans, 2);

  const deadTidal = await lookup.lookupRelease({
    upc: '',
    isrc: '',
    deliveries: [{ dsp: 'tidal', store_url: 'https://tidal.com/browse/track/565029877' }],
  }, { refresh: true });
  assert.ok(!deadTidal.stores.some((row) => row.dsp === 'tidal' && row.url), 'dead Tidal links stay hidden');

  const picked = lookup.pickAppleRelease([
    { wrapperType: 'collection', collectionId: 1, releaseDate: '2026-09-13T00:00:00Z' },
    { wrapperType: 'collection', collectionId: 2, releaseDate: '2026-10-18T00:00:00Z' },
  ], '2026-10-18');
  assert.strictEqual(picked.collectionId, 2);

  const merged = lookup.mergeArtistLinks(
    [{ platform: 'spotify', url: 'https://open.spotify.com/artist/keep' }],
    { spotify: { url: 'https://open.spotify.com/artist/auto' }, deezer: { url: 'https://www.deezer.com/artist/1' } }
  );
  assert.strictEqual(merged.filter((row) => row.platform === 'spotify')[0].url, 'https://open.spotify.com/artist/keep');
  assert.ok(merged.some((row) => row.platform === 'deezer'));

  lookup.resetForTests();
  console.log('lib/store-lookup.test.js ok');
}

run().catch(function (err) {
  console.error(err);
  process.exit(1);
});
