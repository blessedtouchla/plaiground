'use strict';

/**
 * Owner playback after ToneGrid says live/delivered.
 * Streams from official DSP pages (Spotify / Apple / YouTube Music)
 * using delivery dsp_release_id. Never hosts or copies audio.
 * Draft/pending can preview the uploaded file via audio_url / object key / held file.
 */

var WAIT_COPY = 'Available when live.';
var LIVE_WAIT_COPY = 'Live on stores. Stream links appear when Spotify, Apple Music, or YouTube Music send a release ID.';
var PREVIEW_COPY = 'Preview of the uploaded file.';

function trim(value) {
  return String(value == null ? '' : value).trim();
}

function slugOf(value) {
  return trim(value).toLowerCase().replace(/_/g, '-');
}

function isLiveStatus(status) {
  var s = slugOf(status).replace(/-/g, '_');
  return s === 'live' || s === 'delivered';
}

function httpUrl(value) {
  var raw = trim(value);
  if (/^https?:\/\/[^\s]+$/i.test(raw)) return raw;
  return '';
}

function hopApi() {
  try {
    if (typeof PlaigroundObjectHop !== 'undefined' && PlaigroundObjectHop) return PlaigroundObjectHop;
  } catch (err) {}
  try {
    if (typeof window !== 'undefined' && window.PlaigroundObjectHop) return window.PlaigroundObjectHop;
  } catch (err2) {}
  return null;
}

function leftoverDraft(release) {
  try {
    var raw = typeof localStorage !== 'undefined' ? localStorage.getItem('plaiground.store.draft') : '';
    var draft = raw ? JSON.parse(raw) : null;
    if (!draft || typeof draft !== 'object') return null;
    var want = trim((release && (release.uuid || release.id || release.tonegrid_release_id)) || '').toLowerCase();
    var got = trim(draft.release_id || draft.tonegrid_release_id || '').toLowerCase();
    if (want && got && want !== got) return null;
    return draft;
  } catch (err) {
    return null;
  }
}

function previewAudioOf(release) {
  var row = release && typeof release === 'object' ? release : {};
  var tracks = Array.isArray(row.tracks) ? row.tracks : [];
  var first = tracks[0] || {};
  var draft = leftoverDraft(row) || {};
  var url = httpUrl(row.audio_url || row.preview_url || row.track_url || first.audio_url || first.preview_url || draft.audio_url);
  var key = trim(row.audio_object_key || row.audioObjectKey || first.audio_object_key || first.audioObjectKey || draft.audio_object_key);
  return { url: url, key: key };
}

function attachHeldPreview(audio, note) {
  var files;
  try {
    files = (typeof PlaigroundUploadDraftFiles !== 'undefined' && PlaigroundUploadDraftFiles)
      || (typeof window !== 'undefined' && window.PlaigroundUploadDraftFiles);
  } catch (err) {
    files = null;
  }
  if (!files || typeof files.keepHeldFiles !== 'function') return false;
  files.keepHeldFiles(typeof window !== 'undefined' ? window : undefined).then(function (held) {
    var file = held && held.audio;
    if (!file) return;
    try {
      audio.src = URL.createObjectURL(file);
      note.textContent = PREVIEW_COPY;
    } catch (err2) {}
  });
  return true;
}

function spotifyLink(kind, id) {
  if (!id) return null;
  var type = kind === 'track' ? 'track' : 'album';
  return {
    dsp: 'spotify',
    name: 'Spotify',
    id: id,
    kind: type,
    uri: 'spotify:' + type + ':' + id,
    open: 'https://open.spotify.com/' + type + '/' + id,
    embed: 'https://open.spotify.com/embed/' + type + '/' + id,
  };
}

function appleLink(id) {
  if (!id) return null;
  return {
    dsp: 'apple-music',
    name: 'Apple Music',
    id: id,
    kind: 'album',
    uri: 'apple:album:' + id,
    open: 'https://music.apple.com/album/' + id,
    embed: 'https://embed.music.apple.com/us/album/' + id,
  };
}

function deezerLink(kind, id) {
  if (!id) return null;
  var type = kind === 'album' ? 'album' : 'track';
  return {
    dsp: 'deezer',
    name: 'Deezer',
    id: id,
    kind: type,
    uri: 'deezer:' + type + ':' + id,
    open: 'https://www.deezer.com/' + type + '/' + id,
    embed: '',
  };
}

function amazonLink(id) {
  if (!id) return null;
  return {
    dsp: 'amazon-music',
    name: 'Amazon Music',
    id: id,
    kind: 'album',
    uri: 'amazon:album:' + id,
    open: 'https://music.amazon.com/albums/' + id,
    embed: '',
  };
}

function youtubeLink(id, kind) {
  if (!id) return null;
  var list = kind === 'playlist' || /^OLAK5uy/i.test(id) || /^PL/i.test(id);
  if (list) {
    return {
      dsp: 'youtube-music',
      name: 'YouTube Music',
      id: id,
      kind: 'playlist',
      uri: id,
      open: 'https://music.youtube.com/playlist?list=' + encodeURIComponent(id),
      embed: 'https://www.youtube.com/embed?listType=playlist&list=' + encodeURIComponent(id),
    };
  }
  return {
    dsp: 'youtube-music',
    name: 'YouTube Music',
    id: id,
    kind: 'video',
    uri: id,
    open: 'https://music.youtube.com/watch?v=' + encodeURIComponent(id),
    embed: 'https://www.youtube.com/embed/' + encodeURIComponent(id),
  };
}

var PARTNER_RE = /tonegrid|interspace|distrokid/i;
var LANDED = { live: true, delivered: true, success: true, landed: true, completed: true };
var FAILED = {
  failed: true,
  fail: true,
  error: true,
  rejected: true,
  delivery_failed: true,
  delivery_fail: true,
};

function prettyStoreName(value, fallback) {
  var slug = slugOf(value);
  if (PARTNER_RE.test(slug)) return fallback || '';
  if (slug === 'apple-music' || slug === 'apple_music') return 'Apple Music';
  if (slug === 'youtube-music' || slug === 'youtube_music') return 'YouTube Music';
  if (slug === 'spotify') return 'Spotify';
  if (slug === 'amazon-music' || slug === 'amazon_music' || slug === 'amazon') return 'Amazon Music';
  if (slug === 'deezer') return 'Deezer';
  if (slug && slug !== 'store') {
    return slug.replace(/[-_]+/g, ' ').replace(/\b[a-z]/g, function (ch) {
      return ch.toUpperCase();
    });
  }
  return fallback || 'Store';
}

function destinationName(row) {
  if (!row || typeof row !== 'object') return '';
  var raw = trim(row.dsp_name || row.name || row.dsp || row.dsp_slug || '');
  if (!raw || PARTNER_RE.test(raw)) return '';
  return prettyStoreName(raw, '');
}

function deliveryLabel(status) {
  var s = slugOf(status).replace(/-/g, '_');
  if (!s) return 'Not delivered';
  if (LANDED[s]) return 'Live';
  if (FAILED[s]) return 'Not delivered';
  if (s === 'processing' || s === 'delivering' || s === 'approved' || s === 'qc_inspection') return 'Submitted';
  if (s === 'pending' || s === 'pending_review') return 'Submitted';
  return 'Submitted';
}

function fromUrl(url, dspHint) {
  var href = httpUrl(url);
  if (!href) return null;
  var spotify = href.match(/open\.spotify\.com\/(album|track|playlist)\/([A-Za-z0-9]+)/i);
  if (spotify) return spotifyLink(spotify[1].toLowerCase(), spotify[2]);
  var apple = href.match(/music\.apple\.com\/[^/]+\/album\/[^/]*\/?(\d+)/i) || href.match(/[?&]i=(\d+)/);
  if (apple) return appleLink(apple[1]);
  var deezer = href.match(/deezer\.com\/(?:[a-z]+\/)?(track|album)\/(\d+)/i);
  if (deezer) return deezerLink(deezer[1].toLowerCase(), deezer[2]);
  var amazon = href.match(/music\.amazon\.[^/]+\/(?:albums|tracks)\/(B0[A-Z0-9]{8})/i);
  if (amazon) return amazonLink(amazon[1].toUpperCase());
  var ytList = href.match(/[?&]list=([A-Za-z0-9_-]+)/);
  if (ytList && /youtube/i.test(href)) return youtubeLink(ytList[1], 'playlist');
  var ytVid = href.match(/(?:youtu\.be\/|v=)([A-Za-z0-9_-]{11})/);
  if (ytVid) return youtubeLink(ytVid[1], 'video');
  var slug = slugOf(dspHint);
  return {
    dsp: slug || 'store',
    name: prettyStoreName(slug, 'Store'),
    id: '',
    kind: 'link',
    uri: href,
    open: href,
    embed: '',
  };
}

function parseDelivery(row) {
  if (!row || typeof row !== 'object') return null;
  var dsp = slugOf(row.dsp || row.dsp_slug || row.dsp_name || row.name);
  var raw = trim(row.dsp_release_id || row.release_uri || row.store_id || row.uri || '');
  var storeUrl = httpUrl(row.store_url || row.listen_url || row.url || '');
  var fromHref = storeUrl ? fromUrl(storeUrl, dsp) : null;
  if (fromHref && fromHref.embed) return fromHref;

  var spotify = raw.match(/spotify:(album|track|playlist):([A-Za-z0-9]+)/i);
  if (spotify) return spotifyLink(spotify[1].toLowerCase(), spotify[2]);
  if ((dsp === 'spotify' || !dsp) && /^[A-Za-z0-9]{22}$/.test(raw)) return spotifyLink('album', raw);

  var appleId = (raw.match(/id(\d+)/i) || raw.match(/(?:album|song):(\d+)/i) || raw.match(/^(\d{8,})$/));
  if (appleId && (dsp.indexOf('apple') !== -1 || /apple/i.test(raw))) return appleLink(appleId[1]);
  if (dsp.indexOf('apple') !== -1 && appleId) return appleLink(appleId[1]);

  if (dsp.indexOf('youtube') !== -1 && raw) {
    var list = raw.match(/list=([A-Za-z0-9_-]+)/);
    if (list) return youtubeLink(list[1], 'playlist');
    if (/^OLAK5uy|^PL/i.test(raw)) return youtubeLink(raw, 'playlist');
    if (/^[A-Za-z0-9_-]{11}$/.test(raw)) return youtubeLink(raw, 'video');
  }

  var deezerHref = raw.match(/deezer\.com\/(?:[a-z]+\/)?(track|album)\/(\d+)/i);
  if (deezerHref) return deezerLink(deezerHref[1].toLowerCase(), deezerHref[2]);
  if (dsp.indexOf('deezer') !== -1 && /^\d{5,}$/.test(raw)) return deezerLink('album', raw);

  var amazonHref = raw.match(/\b(B0[A-Z0-9]{8})\b/i);
  if (amazonHref && (dsp.indexOf('amazon') !== -1 || /amazon/i.test(raw))) return amazonLink(amazonHref[1].toUpperCase());
  if (dsp.indexOf('amazon') !== -1 && amazonHref) return amazonLink(amazonHref[1].toUpperCase());

  if (fromHref) return fromHref;
  return null;
}

function pickDeliveries(payload) {
  var list = [];
  var raw = payload && payload.data && !Array.isArray(payload) ? payload.data : payload;
  if (Array.isArray(payload)) list = payload;
  else if (raw && Array.isArray(raw.deliveries)) list = raw.deliveries;
  else if (raw && Array.isArray(raw.data)) list = raw.data;
  else if (Array.isArray(raw)) list = raw;
  var out = [];
  var seen = {};
  list.forEach(function (row) {
    if (!row || typeof row !== 'object') return;
    var parsed = parseDelivery(row);
    var name = destinationName(row) || destinationName(parsed) || prettyStoreName(row.dsp || row.dsp_slug, '');
    var item = {
      dsp: slugOf(row.dsp || row.dsp_slug || (parsed && parsed.dsp)),
      dsp_name: name,
      status: slugOf(row.status || row.delivery_status),
      label: deliveryLabel(row.status || row.delivery_status),
      dsp_release_id: trim(row.dsp_release_id || row.release_uri || row.store_id || ''),
      store_url: httpUrl(row.store_url || row.listen_url || (parsed && parsed.open) || ''),
    };
    if (!item.dsp_name && !item.dsp && !item.dsp_release_id && !item.store_url) return;
    if (!item.dsp_name && item.dsp) item.dsp_name = prettyStoreName(item.dsp, '');
    if (!item.dsp_name) return;
    var key = item.dsp + ':' + (item.dsp_release_id || item.store_url);
    if (seen[key]) return;
    seen[key] = true;
    out.push(item);
  });
  return out;
}

function linksFrom(release) {
  var rows = [];
  if (release && Array.isArray(release.deliveries)) rows = release.deliveries;
  else if (Array.isArray(release)) rows = release;
  var links = [];
  var seen = {};
  rows.forEach(function (row) {
    var parsed = parseDelivery(row);
    if (!parsed || !parsed.open) return;
    if (seen[parsed.dsp + ':' + parsed.open]) return;
    seen[parsed.dsp + ':' + parsed.open] = true;
    if (!parsed.name || parsed.name === 'Store') {
      parsed = Object.assign({}, parsed, {
        name: prettyStoreName(row.dsp_name || row.name || row.dsp || parsed.dsp, parsed.name),
      });
    }
    links.push(parsed);
  });
  return links;
}

function preferEmbeds(links) {
  var rank = { spotify: 1, 'apple-music': 2, 'youtube-music': 3 };
  return (links || []).slice().sort(function (a, b) {
    return (rank[a.dsp] || 9) - (rank[b.dsp] || 9);
  });
}

function state(release) {
  var live = isLiveStatus(release && (release.status || release.tonegrid_status));
  var links = live ? preferEmbeds(linksFrom(release)) : [];
  return {
    live: live,
    links: links,
    disabled: !live || !links.length,
    note: !live ? WAIT_COPY : (links.length ? '' : LIVE_WAIT_COPY),
  };
}

function clearHost(host) {
  while (host.firstChild) host.removeChild(host.firstChild);
}

function paintPreview(host, release, note) {
  var src = previewAudioOf(release);
  var audio = document.createElement('audio');
  audio.controls = true;
  audio.preload = 'metadata';
  audio.className = 'owner-audio';
  audio.setAttribute('data-owner-audio', '');
  if (src.url) {
    audio.src = src.url;
  } else if (src.key) {
    var hop = hopApi();
    if (hop && typeof hop.previewUrl === 'function') {
      hop.previewUrl(src.key).then(function (href) {
        if (href) audio.src = href;
        else attachHeldPreview(audio, note);
      });
    } else if (!attachHeldPreview(audio, note)) {
      return false;
    }
  } else if (!attachHeldPreview(audio, note)) {
    return false;
  }
  host.appendChild(audio);
  note.textContent = PREVIEW_COPY;
  host.appendChild(note);
  host.className = (host.className || '').replace(/\bis-wait\b/g, '').trim() + ' is-preview';
  host.setAttribute('data-owner-player', 'preview');
  return true;
}

function mount(host, release, opts) {
  if (!host) return state(release);
  var info = state(release);
  var compact = Boolean(opts && opts.compact);
  clearHost(host);
  host.className = (host.className || '').replace(/\bis-live\b|\bis-wait\b|\bis-preview\b/g, '').trim() + (info.live && info.links.length ? ' is-live' : ' is-wait');
  host.setAttribute('data-owner-player', info.live ? 'live' : 'wait');

  var note = document.createElement('p');
  note.className = 'hint';
  note.setAttribute('data-owner-player-note', '');
  note.textContent = info.note || (info.live ? 'Stream from the store, not PLAIGROUND.' : WAIT_COPY);

  if (!info.live) {
    if (paintPreview(host, release, note)) return info;
    var disabled = document.createElement('button');
    disabled.type = 'button';
    disabled.className = 'btn btn-ghost btn-sm owner-play is-off';
    disabled.disabled = true;
    disabled.setAttribute('aria-disabled', 'true');
    disabled.textContent = 'Play';
    host.appendChild(disabled);
    host.appendChild(note);
    return info;
  }

  if (!info.links.length) {
    if (paintPreview(host, release, note)) return info;
    var pending = document.createElement('button');
    pending.type = 'button';
    pending.className = 'btn btn-ghost btn-sm owner-play is-off';
    pending.disabled = true;
    pending.setAttribute('aria-disabled', 'true');
    pending.textContent = 'Play';
    host.appendChild(pending);
    host.appendChild(note);
    return info;
  }

  info.links.forEach(function (link, index) {
    if (!compact && link.embed && index === 0) {
      var frame = document.createElement('iframe');
      frame.src = link.embed;
      frame.setAttribute('allow', 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture');
      frame.setAttribute('loading', 'lazy');
      frame.setAttribute('title', link.name + ' player');
      frame.className = 'owner-embed';
      host.appendChild(frame);
    }
    var open = document.createElement('a');
    open.className = 'btn btn-purple btn-sm owner-play';
    open.href = link.open;
    open.target = '_blank';
    open.rel = 'noopener noreferrer';
    open.textContent = compact || index > 0 ? ('Play on ' + link.name) : ('Play on ' + link.name);
    host.appendChild(open);
  });
  if (!info.note) {
    note.textContent = 'Streams from the live store page. PLAIGROUND does not host this file.';
  }
  host.appendChild(note);
  return info;
}

function mountLinks(host, release) {
  var info = state(release);
  if (!host) return info;
  clearHost(host);
  var show = Boolean(info.live && info.links.length);
  host.hidden = !show;
  if (host.classList && host.classList.toggle) host.classList.toggle('is-hidden', !show);
  if (host.setAttribute) host.setAttribute('data-owner-links', show ? 'ready' : (info.live ? 'wait' : 'off'));
  if (!show) return info;
  info.links.forEach(function (link) {
    if (!link || !httpUrl(link.open)) return;
    var line = document.createElement('div');
    line.className = 'loc';
    var open = document.createElement('a');
    open.href = link.open;
    open.target = '_blank';
    open.rel = 'noopener noreferrer';
    open.textContent = link.name || 'Store';
    line.appendChild(open);
    host.appendChild(line);
  });
  return info;
}

function mountStoreStatus(host, release) {
  if (!host) return [];
  host.textContent = '';
  var rows = pickDeliveries(release && release.deliveries);
  rows.forEach(function (row) {
    var line = document.createElement('div');
    line.className = 'song-store-status-row';
    var name = document.createElement('span');
    name.textContent = row.dsp_name || prettyStoreName(row.dsp, 'Store');
    var st = document.createElement('span');
    st.textContent = row.label || deliveryLabel(row.status) || 'Not assigned';
    if (row.label === 'Live' || LANDED[slugOf(row.status).replace(/-/g, '_')]) st.className = 'live';
    if (row.label === 'Not delivered' || FAILED[slugOf(row.status).replace(/-/g, '_')]) st.className = 'wait';
    line.appendChild(name);
    line.appendChild(st);
    host.appendChild(line);
  });
  return rows;
}

var api = {
  LIVE_WAIT_COPY: LIVE_WAIT_COPY,
  WAIT_COPY: WAIT_COPY,
  PREVIEW_COPY: PREVIEW_COPY,
  deliveryLabel: deliveryLabel,
  destinationName: destinationName,
  isLiveStatus: isLiveStatus,
  linksFrom: linksFrom,
  mount: mount,
  mountLinks: mountLinks,
  mountStoreStatus: mountStoreStatus,
  amazonLink: amazonLink,
  deezerLink: deezerLink,
  parseDelivery: parseDelivery,
  pickDeliveries: pickDeliveries,
  prettyStoreName: prettyStoreName,
  previewAudioOf: previewAudioOf,
  state: state,
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = api;
}
if (typeof globalThis !== 'undefined') {
  globalThis.PlaigroundLivePlayer = api;
}
