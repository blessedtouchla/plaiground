'use strict';

/**
 * Featured songs for the public mini player.
 * Uses official Spotify track embeds only. Does not host audio.
 */

var DATA_URL = '/data/featured-player.json';
var STORAGE_KEY = 'plai.featured-player.collapsed';
var LABEL_CLASSES = ['Human', 'AI-assisted', 'Fully AI'];
var EMBED_PREFIX = 'https://open.spotify.com/embed/track/';
var TRACK_ID_RE = /^[A-Za-z0-9]{22}$/;

function trim(value) {
  return String(value == null ? '' : value).trim();
}

function trackIdFromUrl(url) {
  var raw = trim(url);
  var match = raw.match(/^https:\/\/open\.spotify\.com\/(?:embed\/)?track\/([A-Za-z0-9]{22})(?:[/?#].*)?$/i);
  return match ? match[1] : '';
}

function embedUrl(trackId) {
  var id = trim(trackId);
  if (!TRACK_ID_RE.test(id)) return '';
  return EMBED_PREFIX + id;
}

function isLabelClass(value) {
  return LABEL_CLASSES.indexOf(trim(value)) !== -1;
}

function normalizeLabel(value) {
  if (value == null || trim(value) === '') return null;
  var label = trim(value);
  return isLabelClass(label) ? label : false;
}

function normalizeTrack(row) {
  if (!row || typeof row !== 'object') return null;
  var artist = trim(row.artist);
  var title = trim(row.title);
  var trackId = trackIdFromUrl(row.spotify_track_url);
  var label = normalizeLabel(row.label_class);
  if (!artist || !title || !trackId || label === false) return null;
  return {
    artist: artist,
    title: title,
    spotify_track_url: 'https://open.spotify.com/track/' + trackId,
    release_date: trim(row.release_date),
    label_class: label,
    track_id: trackId,
    embed_url: embedUrl(trackId),
  };
}

function normalizeList(input) {
  var rows = Array.isArray(input) ? input : [];
  var out = [];
  rows.forEach(function (row) {
    var track = normalizeTrack(row);
    if (track) out.push(track);
  });
  return out;
}

function shuffle(list, random) {
  var copy = Array.isArray(list) ? list.slice() : [];
  var rand = typeof random === 'function' ? random : Math.random;
  for (var i = copy.length - 1; i > 0; i -= 1) {
    var j = Math.floor(rand() * (i + 1));
    var tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function pagePath(pathname) {
  var path = trim(pathname).split('?')[0].split('#')[0];
  if (!path) return '/';
  path = path.replace(/\/+$/, '') || '/';
  return path;
}

function isBlockedPage(pathname) {
  var path = pagePath(pathname);
  if (/^\/(admin|login|upload|dashboard|settings|signup|forgot|confirm|confirmed)(\.html)?(\/|$)/i.test(path)) {
    return true;
  }
  if (/^\/(plan-confirm|payouts|earnings|analytics)(\.html)?$/i.test(path)) return true;
  return false;
}

function isAllowedPage(pathname) {
  var path = pagePath(pathname);
  if (isBlockedPage(path)) return false;
  if (path === '/' || path === '/index.html') return true;
  if (/^\/releases(\.html)?$/i.test(path)) return true;
  if (path === '/blog' || path === '/blog.html' || path.indexOf('/blog/') === 0) return true;
  if (/^\/blog-[^/]+\.html$/i.test(path)) return true;
  if (/^\/artists(\.html)?$/i.test(path)) return true;
  if (path === '/charts' || path === '/charts.html' || path.indexOf('/charts/') === 0) return true;
  if (/^\/charts-(top-100|rnb|country|gospel)\.html$/i.test(path)) return true;
  return false;
}

function readCollapsed(storage) {
  try {
    var store = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!store || typeof store.getItem !== 'function') return true;
    var raw = store.getItem(STORAGE_KEY);
    if (raw == null || raw === '') return true;
    return raw !== '0' && raw !== 'false';
  } catch (err) {
    return true;
  }
}

function writeCollapsed(collapsed, storage) {
  try {
    var store = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!store || typeof store.setItem !== 'function') return;
    store.setItem(STORAGE_KEY, collapsed ? '1' : '0');
  } catch (err) {}
}

var api = {
  DATA_URL: DATA_URL,
  STORAGE_KEY: STORAGE_KEY,
  LABEL_CLASSES: LABEL_CLASSES,
  EMBED_PREFIX: EMBED_PREFIX,
  trackIdFromUrl: trackIdFromUrl,
  embedUrl: embedUrl,
  isLabelClass: isLabelClass,
  normalizeLabel: normalizeLabel,
  normalizeTrack: normalizeTrack,
  normalizeList: normalizeList,
  shuffle: shuffle,
  pagePath: pagePath,
  isBlockedPage: isBlockedPage,
  isAllowedPage: isAllowedPage,
  readCollapsed: readCollapsed,
  writeCollapsed: writeCollapsed,
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = api;
}
if (typeof globalThis !== 'undefined') {
  globalThis.PlaigroundFeaturedPlayer = api;
}
