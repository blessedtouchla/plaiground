'use strict';

/**
 * Public store lookups from UPC, ISRC, and delivery IDs.
 * Apple and Deezer have free public APIs. Spotify public pages give
 * track IDs, play counts when listed, followers, and monthly listeners.
 * Results cache in Neon for one day. Missing numbers stay null.
 */

const db = require('./db');

const DAY_MS = 24 * 60 * 60 * 1000;
const FETCH_MS = 8000;
const UA = 'Mozilla/5.0 (compatible; PlaigroundStoreLookup/1.0)';

const CLAIM = {
  spotify: { name: 'Spotify for Artists', url: 'https://artists.spotify.com/' },
  'apple-music': { name: 'Apple Music for Artists', url: 'https://artists.apple.com/' },
  'amazon-music': { name: 'Amazon Music for Artists', url: 'https://artists.amazonmusic.com/' },
  deezer: { name: 'Deezer for Creators', url: 'https://creators.deezer.com/' },
};

const memory = new Map();
let tableReady = null;
let fetchImpl = null;
let nowImpl = null;

function now() {
  return nowImpl ? nowImpl() : Date.now();
}

function trim(value) {
  return String(value == null ? '' : value).trim();
}

function digits(value) {
  return trim(value).replace(/\D+/g, '');
}

function isoDate(value) {
  const raw = trim(value);
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 10);
  return '';
}

function checkedStamp(ms) {
  return new Date(ms || now()).toISOString();
}

function canUseNeon() {
  const url = String(process.env.DATABASE_URL || '').trim();
  if (!url) return false;
  if (/postgres:\/\/memory/i.test(url)) return false;
  return db.hasDatabase();
}

function doFetch(url, opts) {
  const fn = fetchImpl || global.fetch;
  if (typeof fn !== 'function') {
    return Promise.reject(new Error('fetch is not available'));
  }
  const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = setTimeout(function () {
    if (ctrl) ctrl.abort();
  }, FETCH_MS);
  const headers = Object.assign({ Accept: 'application/json, text/html;q=0.9,*/*;q=0.8', 'User-Agent': UA }, (opts && opts.headers) || {});
  return fn(url, Object.assign({ redirect: 'follow' }, opts || {}, { headers, signal: ctrl ? ctrl.signal : undefined }))
    .finally(function () { clearTimeout(timer); });
}

async function readJson(url) {
  const res = await doFetch(url, { headers: { Accept: 'application/json' } });
  if (!res || !res.ok) return null;
  try {
    return await res.json();
  } catch {
    return null;
  }
}

async function readText(url) {
  const res = await doFetch(url, { headers: { Accept: 'text/html' } });
  if (!res) return { ok: false, status: 0, url: url, text: '' };
  let text = '';
  try { text = await res.text(); } catch { text = ''; }
  return { ok: Boolean(res.ok), status: res.status || 0, url: res.url || url, text };
}

async function urlIsLive(url) {
  const href = trim(url);
  if (!/^https?:\/\//i.test(href)) return false;
  try {
    const res = await doFetch(href, { method: 'GET', headers: { Accept: 'text/html' } });
    if (!res) return false;
    if (res.status === 404 || res.status === 410) return false;
    return Boolean(res.ok);
  } catch {
    return false;
  }
}

async function ensureTable() {
  if (!canUseNeon()) return false;
  if (!tableReady) {
    tableReady = db.query(
      'CREATE TABLE IF NOT EXISTS store_lookup_cache ('
      + 'cache_key text PRIMARY KEY, '
      + 'kind text NOT NULL, '
      + 'payload jsonb NOT NULL, '
      + 'checked_at timestamptz NOT NULL DEFAULT now()'
      + ')'
    ).catch(function (err) {
      tableReady = null;
      throw err;
    });
  }
  await tableReady;
  return true;
}

function cacheFresh(checkedAt, refresh) {
  if (refresh) return false;
  const t = Date.parse(checkedAt);
  if (!t) return false;
  return (now() - t) < DAY_MS;
}

async function readCache(key) {
  const mem = memory.get(key);
  if (mem) return mem;
  if (!(await ensureTable().catch(function () { return false; }))) return null;
  try {
    const rows = await db.query(
      'SELECT payload, checked_at FROM store_lookup_cache WHERE cache_key = $1 LIMIT 1',
      [key]
    );
    const row = rows[0];
    if (!row) return null;
    const payload = typeof row.payload === 'string' ? JSON.parse(row.payload) : row.payload;
    const checked = row.checked_at ? new Date(row.checked_at).toISOString() : '';
    const packed = { payload, checked_at: checked };
    memory.set(key, packed);
    return packed;
  } catch {
    return null;
  }
}

async function writeCache(key, kind, payload) {
  const packed = { payload, checked_at: payload.checked_at || checkedStamp() };
  memory.set(key, packed);
  if (!(await ensureTable().catch(function () { return false; }))) return packed;
  try {
    await db.query(
      'INSERT INTO store_lookup_cache (cache_key, kind, payload, checked_at) VALUES ($1, $2, $3::jsonb, $4) '
      + 'ON CONFLICT (cache_key) DO UPDATE SET kind = EXCLUDED.kind, payload = EXCLUDED.payload, checked_at = EXCLUDED.checked_at',
      [key, kind, JSON.stringify(payload), packed.checked_at]
    );
  } catch {
    // Memory still holds the row for this instance.
  }
  return packed;
}

function deliveryId(deliveries, slugs) {
  const list = Array.isArray(deliveries) ? deliveries : [];
  const want = slugs.map(function (s) { return String(s).toLowerCase(); });
  for (let i = 0; i < list.length; i += 1) {
    const row = list[i] || {};
    const dsp = trim(row.dsp || row.dsp_slug || row.dsp_name).toLowerCase().replace(/_/g, '-');
    if (want.indexOf(dsp) === -1 && want.every(function (slug) { return dsp.indexOf(slug) === -1; })) continue;
    const raw = trim(row.dsp_release_id || row.store_id || row.release_uri || row.store_url || '');
    if (raw) return raw;
  }
  return '';
}

function spotifyIdFrom(raw, kind) {
  const text = trim(raw);
  const uri = text.match(/spotify:(album|track|artist):([A-Za-z0-9]+)/i);
  if (uri) return { kind: uri[1].toLowerCase(), id: uri[2] };
  const href = text.match(/open\.spotify\.com\/(album|track|artist)\/([A-Za-z0-9]+)/i);
  if (href) return { kind: href[1].toLowerCase(), id: href[2] };
  if (/^[A-Za-z0-9]{22}$/.test(text)) return { kind: kind || 'album', id: text };
  return null;
}

function amazonAsin(raw) {
  const text = trim(raw);
  const hit = text.match(/\b(B0[A-Z0-9]{8})\b/i);
  return hit ? hit[1].toUpperCase() : '';
}

function deezerId(raw) {
  const text = trim(raw);
  const href = text.match(/deezer\.com\/(?:[a-z]+\/)?(track|album|artist)\/(\d+)/i);
  if (href) return { kind: href[1].toLowerCase(), id: href[2] };
  if (/^\d{5,}$/.test(text)) return { kind: 'album', id: text };
  return null;
}

function appleDate(value) {
  return isoDate(value);
}

function pickAppleRelease(results, releaseDate) {
  const albums = (results || []).filter(function (row) {
    return row && (row.wrapperType === 'collection' || row.collectionType === 'Album' || row.collectionId);
  });
  if (!albums.length) return null;
  const want = isoDate(releaseDate);
  if (want) {
    const matched = albums.filter(function (row) { return appleDate(row.releaseDate) === want; });
    if (matched.length) return matched[0];
  }
  return albums[0];
}

function parseCount(value) {
  const raw = trim(value).replace(/,/g, '');
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

function parseSpotifyArtistStats(html) {
  const text = String(html || '');
  const listeners = text.match(/([\d,]+)\s+monthly listeners/i);
  const followers = text.match(/data-encore-id="text">([\d,]+)<\/p><p[^>]*>Followers<\/p>/i)
    || text.match(/>([\d,]+)<\/p>\s*<p[^>]*>Followers<\/p>/i);
  return {
    monthly_listeners: listeners ? parseCount(listeners[1]) : null,
    followers: followers ? parseCount(followers[1]) : null,
  };
}

function parseSpotifyPlays(html) {
  const text = String(html || '');
  const labeled = text.match(/([\d,]+)\s+plays/i);
  if (labeled) return parseCount(labeled[1]);
  const encore = text.match(/data-encore-id="text">([\d,]{1,15})<\/span>/i);
  if (encore) return parseCount(encore[1]);
  return null;
}

function extractSpotifyTrackId(html) {
  const hit = String(html || '').match(/spotify:track:([A-Za-z0-9]{22})/);
  return hit ? hit[1] : '';
}

function extractSpotifyArtistId(html) {
  const hit = String(html || '').match(/spotify:artist:([A-Za-z0-9]{22})/);
  return hit ? hit[1] : '';
}

function storeRow( partial) {
  return Object.assign({
    dsp: '',
    name: '',
    status: 'Not delivered',
    url: '',
    stats: '',
    stats_value: null,
    checked_at: '',
    live: false,
  }, partial || {});
}

function statusFromDelivery(row, hasUrl) {
  const s = trim(row && (row.status || row.delivery_status)).toLowerCase().replace(/-/g, '_');
  if (hasUrl || s === 'live' || s === 'delivered' || s === 'success' || s === 'landed' || s === 'completed') return 'Live';
  if (s === 'failed' || s === 'fail' || s === 'error' || s === 'rejected') return 'Not delivered';
  if (s) return 'Submitted';
  return hasUrl ? 'Live' : 'Not delivered';
}

async function lookupApple(upc, isrc, releaseDate, title) {
  const code = digits(upc);
  if (!code) return null;
  const data = await readJson('https://itunes.apple.com/lookup?upc=' + encodeURIComponent(code) + '&entity=song');
  const results = data && Array.isArray(data.results) ? data.results : [];
  if (!results.length) {
    const albumsOnly = await readJson('https://itunes.apple.com/lookup?upc=' + encodeURIComponent(code));
    const album = pickAppleRelease(albumsOnly && albumsOnly.results, releaseDate);
    if (!album) return null;
    const songs = await readJson('https://itunes.apple.com/lookup?id=' + encodeURIComponent(album.collectionId) + '&entity=song');
    return appleFromResults((songs && songs.results) || [album], album, isrc, title);
  }
  const album = pickAppleRelease(results, releaseDate) || results[0];
  if (album && album.collectionId && results.every(function (row) { return row.wrapperType !== 'track'; })) {
    const songs = await readJson('https://itunes.apple.com/lookup?id=' + encodeURIComponent(album.collectionId) + '&entity=song');
    return appleFromResults((songs && songs.results) || results, album, isrc, title);
  }
  return appleFromResults(results, album, isrc, title);
}

function appleFromResults(results, album, isrc, title) {
  const tracks = (results || []).filter(function (row) { return row && row.wrapperType === 'track'; });
  const wantIsrc = trim(isrc).toUpperCase();
  const wantTitle = trim(title).toLowerCase();
  let track = null;
  if (wantIsrc) {
    track = tracks.filter(function (row) { return trim(row.isrc).toUpperCase() === wantIsrc; })[0] || null;
  }
  if (!track && wantTitle) {
    track = tracks.filter(function (row) { return trim(row.trackName).toLowerCase() === wantTitle; })[0] || null;
  }
  if (!track) track = tracks[0] || null;
  const collection = album || (results || []).filter(function (row) { return row && row.wrapperType === 'collection'; })[0] || {};
  const songUrl = track && track.trackViewUrl
    ? String(track.trackViewUrl).replace(/[?&]uo=4/, '')
    : (collection.collectionViewUrl ? String(collection.collectionViewUrl).replace(/[?&]uo=4/, '') : '');
  const artistUrl = collection.artistViewUrl
    ? String(collection.artistViewUrl).replace(/[?&]uo=4/, '')
    : (collection.artistId ? ('https://music.apple.com/artist/' + collection.artistId) : '');
  if (!songUrl && !artistUrl) return null;
  return {
    album_id: collection.collectionId ? String(collection.collectionId) : '',
    track_id: track && track.trackId ? String(track.trackId) : '',
    url: songUrl,
    artist_id: collection.artistId ? String(collection.artistId) : '',
    artist_name: trim(collection.artistName || (track && track.artistName)),
    artist_url: artistUrl,
    release_date: appleDate(collection.releaseDate || (track && track.releaseDate)),
  };
}

async function lookupDeezer(upc, isrc) {
  let track = null;
  const code = trim(isrc).replace(/[^A-Za-z0-9]/g, '');
  if (code) {
    track = await readJson('https://api.deezer.com/track/isrc:' + encodeURIComponent(code));
    if (track && track.error) track = null;
  }
  let album = null;
  const upcCode = digits(upc);
  if ((!track || !track.id) && upcCode) {
    album = await readJson('https://api.deezer.com/album/upc:' + encodeURIComponent(upcCode));
    if (album && album.error) album = null;
    if (album && album.tracks && Array.isArray(album.tracks.data) && album.tracks.data[0]) {
      const first = album.tracks.data[0];
      track = await readJson('https://api.deezer.com/track/' + encodeURIComponent(first.id));
    }
  }
  if (!track || !track.id) return null;
  const artistId = track.artist && track.artist.id ? String(track.artist.id) : '';
  let fans = null;
  let artistUrl = artistId ? ('https://www.deezer.com/artist/' + artistId) : '';
  let artistName = trim(track.artist && track.artist.name);
  if (artistId) {
    const artist = await readJson('https://api.deezer.com/artist/' + encodeURIComponent(artistId));
    if (artist && !artist.error) {
      if (artist.nb_fan != null && artist.nb_fan !== '') fans = Number(artist.nb_fan);
      if (!Number.isFinite(fans)) fans = null;
      artistUrl = trim(artist.link) || artistUrl;
      artistName = trim(artist.name) || artistName;
    }
  }
  return {
    track_id: String(track.id),
    album_id: track.album && track.album.id ? String(track.album.id) : '',
    url: trim(track.link) || ('https://www.deezer.com/track/' + track.id),
    artist_id: artistId,
    artist_name: artistName,
    artist_url: artistUrl,
    fans: fans,
  };
}

async function lookupSpotify(deliveries, title) {
  const raw = deliveryId(deliveries, ['spotify']);
  const parsed = spotifyIdFrom(raw, 'album');
  if (!parsed) return null;
  let trackId = parsed.kind === 'track' ? parsed.id : '';
  let albumId = parsed.kind === 'album' ? parsed.id : '';
  let artistId = '';
  const embedKind = trackId ? 'track' : 'album';
  const embedId = trackId || albumId;
  const embed = await readText('https://open.spotify.com/embed/' + embedKind + '/' + embedId);
  if (embed.ok) {
    if (!trackId) trackId = extractSpotifyTrackId(embed.text);
    artistId = extractSpotifyArtistId(embed.text);
  }
  if (!trackId && albumId) {
    const albumPage = await readText('https://open.spotify.com/album/' + albumId);
    if (albumPage.ok) {
      trackId = extractSpotifyTrackId(albumPage.text);
      if (!artistId) artistId = extractSpotifyArtistId(albumPage.text);
    }
  }
  const url = trackId
    ? ('https://open.spotify.com/track/' + trackId)
    : (albumId ? ('https://open.spotify.com/album/' + albumId) : '');
  let plays = null;
  if (trackId) {
    const page = await readText('https://open.spotify.com/track/' + trackId);
    if (page.ok) {
      plays = parseSpotifyPlays(page.text);
      if (!artistId) artistId = extractSpotifyArtistId(page.text);
    }
  }
  let artist = null;
  if (artistId) artist = await lookupSpotifyArtist(artistId);
  return {
    album_id: albumId,
    track_id: trackId,
    url: url,
    plays: plays,
    artist_id: artistId,
    artist_url: artistId ? ('https://open.spotify.com/artist/' + artistId) : '',
    artist_name: artist && artist.name ? artist.name : '',
    followers: artist ? artist.followers : null,
    monthly_listeners: artist ? artist.monthly_listeners : null,
    title: trim(title),
  };
}

async function lookupSpotifyArtist(artistId) {
  const id = trim(artistId);
  if (!id) return null;
  const page = await readText('https://open.spotify.com/artist/' + encodeURIComponent(id));
  if (!page.ok) return { id: id, url: 'https://open.spotify.com/artist/' + id, followers: null, monthly_listeners: null, name: '' };
  const stats = parseSpotifyArtistStats(page.text);
  const nameHit = page.text.match(/<title>([^<]+)<\/title>/i);
  let name = nameHit ? trim(nameHit[1]).replace(/\s*\|\s*Spotify\s*$/i, '') : '';
  return {
    id: id,
    url: 'https://open.spotify.com/artist/' + id,
    name: name,
    followers: stats.followers,
    monthly_listeners: stats.monthly_listeners,
  };
}

async function lookupAmazon(deliveries) {
  const raw = deliveryId(deliveries, ['amazon-music', 'amazon']);
  const asin = amazonAsin(raw);
  if (!asin) return null;
  const url = 'https://music.amazon.com/albums/' + asin;
  const live = await urlIsLive(url);
  if (!live) return { album_id: asin, url: '', live: false };
  return { album_id: asin, url: url, live: true, artist_url: '' };
}

async function lookupOptionalStore(name, deliveries, extraUrl) {
  const raw = extraUrl || deliveryId(deliveries, [name]);
  let url = trim(raw);
  if (url && !/^https?:\/\//i.test(url)) {
    if (name === 'tidal' && /^\d+$/.test(url)) url = 'https://tidal.com/browse/track/' + url;
    else if (name === 'pandora') url = 'https://www.pandora.com/' + url.replace(/^\/+/, '');
    else url = '';
  }
  if (!url) return null;
  const live = await urlIsLive(url);
  if (!live) return null;
  return { url: url, live: true };
}

function findDelivery(deliveries, slugs) {
  const list = Array.isArray(deliveries) ? deliveries : [];
  const want = slugs.map(function (s) { return String(s).toLowerCase(); });
  return list.filter(function (row) {
    const dsp = trim(row && (row.dsp || row.dsp_slug || row.dsp_name)).toLowerCase().replace(/_/g, '-');
    return want.some(function (slug) { return dsp === slug || dsp.indexOf(slug) !== -1; });
  })[0] || null;
}

function releaseCacheKey(input) {
  return [
    'release',
    digits(input.upc) || '-',
    trim(input.isrc).toUpperCase() || '-',
    trim(input.spotify_id || deliveryId(input.deliveries, ['spotify'])) || '-',
    trim(input.amazon_id || deliveryId(input.deliveries, ['amazon-music', 'amazon'])) || '-',
    isoDate(input.release_date) || '-',
  ].join(':');
}

function artistCacheKey(input) {
  return [
    'artist',
    trim(input.artist_id || input.id) || '-',
    trim(input.name).toLowerCase() || '-',
    digits(input.upc) || '-',
    trim(input.isrc).toUpperCase() || '-',
  ].join(':');
}

async function lookupRelease(input, opts) {
  const src = input && typeof input === 'object' ? input : {};
  const refresh = Boolean(opts && opts.refresh);
  const key = releaseCacheKey(src);
  const cached = await readCache(key);
  if (cached && cacheFresh(cached.checked_at, refresh) && cached.payload) {
    return cached.payload;
  }

  const deliveries = Array.isArray(src.deliveries) ? src.deliveries : [];
  const checked = checkedStamp();
  const [apple, deezer, spotify, amazon] = await Promise.all([
    lookupApple(src.upc, src.isrc, src.release_date, src.title).catch(function () { return null; }),
    lookupDeezer(src.upc, src.isrc).catch(function () { return null; }),
    lookupSpotify(deliveries, src.title).catch(function () { return null; }),
    lookupAmazon(deliveries).catch(function () { return null; }),
  ]);

  const tidalUrl = (src.tidal_url || (findDelivery(deliveries, ['tidal']) || {}).store_url || '');
  const pandoraUrl = (src.pandora_url || (findDelivery(deliveries, ['pandora']) || {}).store_url || '');
  const [tidal, pandora] = await Promise.all([
    lookupOptionalStore('tidal', deliveries, tidalUrl).catch(function () { return null; }),
    lookupOptionalStore('pandora', deliveries, pandoraUrl).catch(function () { return null; }),
  ]);

  const stores = [];
  const spotifyDelivery = findDelivery(deliveries, ['spotify']);
  stores.push(storeRow({
    dsp: 'spotify',
    name: 'Spotify',
    status: statusFromDelivery(spotifyDelivery, Boolean(spotify && spotify.url)),
    url: (spotify && spotify.url) || '',
    stats: spotify && spotify.plays != null ? (Number(spotify.plays).toLocaleString('en-US') + ' public plays') : '',
    stats_value: spotify && spotify.plays != null ? spotify.plays : null,
    checked_at: checked,
    live: Boolean(spotify && spotify.url),
  }));

  const appleDelivery = findDelivery(deliveries, ['apple-music', 'apple']);
  stores.push(storeRow({
    dsp: 'apple-music',
    name: 'Apple Music',
    status: statusFromDelivery(appleDelivery, Boolean(apple && apple.url)),
    url: (apple && apple.url) || '',
    stats: '',
    stats_value: null,
    checked_at: checked,
    live: Boolean(apple && apple.url),
  }));

  const amazonDelivery = findDelivery(deliveries, ['amazon-music', 'amazon']);
  stores.push(storeRow({
    dsp: 'amazon-music',
    name: 'Amazon Music',
    status: statusFromDelivery(amazonDelivery, Boolean(amazon && amazon.url)),
    url: (amazon && amazon.url) || '',
    stats: '',
    stats_value: null,
    checked_at: checked,
    live: Boolean(amazon && amazon.url),
  }));

  const deezerDelivery = findDelivery(deliveries, ['deezer']);
  stores.push(storeRow({
    dsp: 'deezer',
    name: 'Deezer',
    status: statusFromDelivery(deezerDelivery, Boolean(deezer && deezer.url)),
    url: (deezer && deezer.url) || '',
    stats: deezer && deezer.fans != null ? (Number(deezer.fans).toLocaleString('en-US') + ' artist fans') : '',
    stats_value: deezer && deezer.fans != null ? deezer.fans : null,
    checked_at: checked,
    live: Boolean(deezer && deezer.url),
  }));

  if (tidal && tidal.url) {
    stores.push(storeRow({
      dsp: 'tidal',
      name: 'Tidal',
      status: 'Live',
      url: tidal.url,
      checked_at: checked,
      live: true,
    }));
  }
  if (pandora && pandora.url) {
    stores.push(storeRow({
      dsp: 'pandora',
      name: 'Pandora',
      status: 'Live',
      url: pandora.url,
      checked_at: checked,
      live: true,
    }));
  }

  deliveries.forEach(function (row) {
    const dsp = trim(row && (row.dsp || row.dsp_slug)).toLowerCase().replace(/_/g, '-');
    if (!dsp || /tonegrid|interspace|distrokid|toolost/.test(dsp)) return;
    if (dsp === 'tidal' || dsp === 'pandora') return;
    if (stores.some(function (item) { return item.dsp === dsp || item.dsp.replace('-music', '') === dsp.replace('-music', ''); })) return;
    const name = trim(row.dsp_name) || dsp.replace(/[-_]+/g, ' ').replace(/\b[a-z]/g, function (ch) { return ch.toUpperCase(); });
    stores.push(storeRow({
      dsp: dsp,
      name: name,
      status: statusFromDelivery(row, Boolean(row.store_url)),
      url: trim(row.store_url),
      checked_at: checked,
      live: Boolean(row.store_url),
    }));
  });

  const liveStores = stores.filter(function (row) { return row.live && row.url; });
  const payload = {
    ok: true,
    kind: 'release',
    upc: digits(src.upc),
    isrc: trim(src.isrc).toUpperCase(),
    title: trim(src.title),
    artist: trim(src.artist),
    checked_at: checked,
    live_count: liveStores.length,
    stores: stores,
    links: {
      spotify: spotify,
      apple: apple,
      amazon: amazon,
      deezer: deezer,
    },
    artist_links: {
      spotify: spotify && spotify.artist_url ? { platform: 'spotify', id: spotify.artist_id, url: spotify.artist_url } : null,
      'apple-music': apple && apple.artist_url ? { platform: 'apple-music', id: apple.artist_id, url: apple.artist_url } : null,
      deezer: deezer && deezer.artist_url ? { platform: 'deezer', id: deezer.artist_id, url: deezer.artist_url } : null,
      'amazon-music': amazon && amazon.artist_url ? { platform: 'amazon-music', id: '', url: amazon.artist_url } : null,
    },
    public_stats: {
      spotify_plays: spotify && spotify.plays != null ? spotify.plays : null,
      deezer_fans: deezer && deezer.fans != null ? deezer.fans : null,
      spotify_followers: spotify && spotify.followers != null ? spotify.followers : null,
      spotify_monthly_listeners: spotify && spotify.monthly_listeners != null ? spotify.monthly_listeners : null,
    },
    claim: CLAIM,
  };
  await writeCache(key, 'release', payload);
  return payload;
}

function mergeArtistLinks(manual, found) {
  const out = [];
  const seen = {};
  (manual || []).forEach(function (row) {
    if (!row || !row.platform) return;
    const platform = trim(row.platform);
    if (seen[platform]) return;
    seen[platform] = true;
    out.push({
      platform: platform,
      id: trim(row.id),
      url: trim(row.url || row.value),
      value: trim(row.value || row.url || row.id),
      source: 'manual',
    });
  });
  Object.keys(found || {}).forEach(function (platform) {
    const row = found[platform];
    if (!row || !row.url || seen[platform]) return;
    seen[platform] = true;
    out.push({
      platform: platform,
      id: trim(row.id),
      url: trim(row.url),
      value: trim(row.url),
      source: 'lookup',
    });
  });
  return out;
}

async function lookupArtist(input, opts) {
  const src = input && typeof input === 'object' ? input : {};
  const refresh = Boolean(opts && opts.refresh);
  const releases = Array.isArray(src.releases) ? src.releases : [];
  const seed = releases[0] || src;
  const key = artistCacheKey({
    artist_id: src.id || src.artist_id,
    name: src.name,
    upc: seed.upc,
    isrc: seed.isrc,
  });
  const cached = await readCache(key);
  if (cached && cacheFresh(cached.checked_at, refresh) && cached.payload) {
    const payload = Object.assign({}, cached.payload);
    payload.platform_links = mergeArtistLinks(src.platform_links, payload.found_links || {});
    return payload;
  }

  const checked = checkedStamp();
  const found = {};
  let stats = {
    spotify_followers: null,
    spotify_monthly_listeners: null,
    deezer_fans: null,
  };
  for (let i = 0; i < Math.max(releases.length, 1); i += 1) {
    const release = releases[i] || src;
    if (!release || (!release.upc && !release.isrc && !(release.deliveries && release.deliveries.length))) continue;
    const looked = await lookupRelease(release, { refresh: refresh });
    const links = looked.artist_links || {};
    Object.keys(links).forEach(function (platform) {
      if (!found[platform] && links[platform] && links[platform].url) found[platform] = links[platform];
    });
    if (looked.public_stats) {
      if (stats.spotify_followers == null && looked.public_stats.spotify_followers != null) {
        stats.spotify_followers = looked.public_stats.spotify_followers;
      }
      if (stats.spotify_monthly_listeners == null && looked.public_stats.spotify_monthly_listeners != null) {
        stats.spotify_monthly_listeners = looked.public_stats.spotify_monthly_listeners;
      }
      if (stats.deezer_fans == null && looked.public_stats.deezer_fans != null) {
        stats.deezer_fans = looked.public_stats.deezer_fans;
      }
    }
    if (found.spotify && found['apple-music'] && found.deezer) break;
  }

  const payload = {
    ok: true,
    kind: 'artist',
    name: trim(src.name),
    checked_at: checked,
    found_links: found,
    platform_links: mergeArtistLinks(src.platform_links, found),
    public_stats: stats,
    claim: CLAIM,
  };
  await writeCache(key, 'artist', payload);
  return payload;
}

async function lookupCatalog(releases, opts) {
  const list = Array.isArray(releases) ? releases : [];
  const out = [];
  for (let i = 0; i < list.length; i += 1) {
    const row = list[i] || {};
    const status = trim(row.status).toLowerCase();
    if (status && status !== 'live' && status !== 'delivered') {
      out.push({
        id: trim(row.uuid || row.id),
        live_count: 0,
        stores: [],
        checked_at: '',
      });
      continue;
    }
    const looked = await lookupRelease(row, opts);
    out.push({
      id: trim(row.uuid || row.id),
      live_count: looked.live_count,
      stores: (looked.stores || []).filter(function (item) { return item.live && item.url; }),
      checked_at: looked.checked_at,
      public_stats: looked.public_stats,
    });
  }
  return { ok: true, kind: 'catalog', releases: out, checked_at: checkedStamp() };
}

async function handle(req, res, helpers) {
  const sendJson = helpers.sendJson;
  const readBody = helpers.readBody;
  const loadUser = helpers.loadUser;
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    sendJson(res, 405, { error: 'Method not allowed.' });
    return;
  }
  const user = await loadUser(req, res);
  if (!user) return;
  let body = {};
  if (req.method === 'POST') {
    try { body = await readBody(req); } catch { body = {}; }
  }
  const query = (req && req.query) || {};
  const kind = trim(body.kind || query.kind || 'release').toLowerCase();
  const refresh = Boolean(body.refresh || query.refresh === '1' || query.refresh === 'true');
  try {
    if (kind === 'catalog') {
      const releases = Array.isArray(body.releases) ? body.releases : [];
      sendJson(res, 200, await lookupCatalog(releases, { refresh: refresh }));
      return;
    }
    if (kind === 'artist') {
      sendJson(res, 200, await lookupArtist(body.artist || body, { refresh: refresh }));
      return;
    }
    const release = body.release || {
      upc: body.upc || query.upc,
      isrc: body.isrc || query.isrc,
      release_date: body.release_date || query.release_date,
      title: body.title || query.title,
      artist: body.artist_name || query.artist,
      deliveries: body.deliveries,
      uuid: body.release_id || query.release_id,
    };
    sendJson(res, 200, await lookupRelease(release, { refresh: refresh }));
  } catch (err) {
    sendJson(res, 502, { error: 'Store lookup is unavailable right now.', ok: false });
  }
}

function setFetchForTests(fn) {
  fetchImpl = fn;
}

function setNowForTests(fn) {
  nowImpl = fn;
}

function resetForTests() {
  memory.clear();
  tableReady = null;
  fetchImpl = null;
  nowImpl = null;
}

module.exports = {
  CLAIM,
  DAY_MS,
  appleFromResults,
  artistCacheKey,
  deliveryId,
  handle,
  lookupArtist,
  lookupCatalog,
  lookupRelease,
  mergeArtistLinks,
  parseSpotifyArtistStats,
  parseSpotifyPlays,
  pickAppleRelease,
  releaseCacheKey,
  resetForTests,
  setFetchForTests,
  setNowForTests,
  statusFromDelivery,
};
