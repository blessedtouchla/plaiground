'use strict';

/**
 * Public catalog rows for approved and delivered releases.
 * Exposed fields only: title, artist, release_date, cover_url, store_links.
 */

const PUBLIC_FIELDS = ['title', 'artist', 'release_date', 'cover_url', 'store_links'];

function trim(value) {
  return String(value == null ? '' : value).trim();
}

function statusOf(row) {
  return trim(row && (row.tonegrid_status || row.status)).toLowerCase().replace(/[\s-]+/g, '_');
}

function deliveredAt(row) {
  return trim(row && (row.delivered_at || row.deliveredAt));
}

function isApprovedAndDelivered(row) {
  if (!row || typeof row !== 'object') return false;
  const status = statusOf(row);
  if (status === 'taken_down' || status === 'rejected' || status === 'draft' || status === 'pending') return false;
  if (!deliveredAt(row)) return false;
  return status === 'approved' || status === 'live' || status === 'delivered' || status === '';
}

function isPrivateCover(url) {
  const text = trim(url);
  if (!text) return true;
  if (/^(data:|blob:)/i.test(text)) return true;
  if (/^(audio|covers)\//i.test(text)) return true;
  if (!/^https:\/\//i.test(text)) return true;
  if (/X-Amz-|Signature=|r2\.cloudflarestorage\.com|\.r2\.|s3[.-]amazonaws\.com/i.test(text)) return true;
  return false;
}

function publicCoverUrl(row) {
  const url = trim(row && (row.artwork_url || row.cover_url || row.cover_art_url));
  if (isPrivateCover(url)) return '';
  return url;
}

function publicStoreLinks(row) {
  const links = [];
  const raw = row && Array.isArray(row.links) ? row.links : [];
  raw.forEach(function (item) {
    const url = trim(typeof item === 'string' ? item : item && item.url);
    if (!/^https:\/\//i.test(url)) return;
    if (isPrivateCover(url)) return;
    links.push({ label: trim(item && item.label).slice(0, 40) || 'Listen', url: url });
  });
  const spotify = trim(row && row.spotify_track_url);
  if (/^https:\/\/open\.spotify\.com\//i.test(spotify) && !links.some(function (link) { return link.url === spotify; })) {
    links.push({ label: 'Spotify', url: spotify });
  }
  return links;
}

function publicRelease(row, fallbackArtist) {
  if (!isApprovedAndDelivered(row)) return null;
  const title = trim(row.title);
  const artist = trim(row.artist || row.name || fallbackArtist);
  if (!title || !artist) return null;
  return {
    title: title,
    artist: artist,
    release_date: trim(row.release_date) || deliveredAt(row).slice(0, 10),
    cover_url: publicCoverUrl(row),
    store_links: publicStoreLinks(row),
  };
}

function catalogFromUsers(users) {
  const out = [];
  const seen = new Set();
  (Array.isArray(users) ? users : []).forEach(function (user) {
    const profile = user && user.profile;
    const parsed = typeof profile === 'string' ? safeJson(profile) : profile;
    const releases = parsed && Array.isArray(parsed.releases) ? parsed.releases : [];
    const fallbackArtist = trim(user && user.artist_name);
    releases.forEach(function (row) {
      const pub = publicRelease(row, fallbackArtist);
      if (!pub) return;
      const key = (pub.artist + '\n' + pub.title).toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      out.push(pub);
    });
  });
  out.sort(function (a, b) {
    return (a.artist + a.title).localeCompare(b.artist + b.title);
  });
  return out;
}

function safeJson(text) {
  try {
    return JSON.parse(text);
  } catch (err) {
    return null;
  }
}

function assertPublicShape(row) {
  const keys = Object.keys(row || {});
  return keys.length === PUBLIC_FIELDS.length && PUBLIC_FIELDS.every(function (key) {
    return Object.prototype.hasOwnProperty.call(row, key);
  });
}

module.exports = {
  PUBLIC_FIELDS,
  assertPublicShape,
  catalogFromUsers,
  isApprovedAndDelivered,
  isPrivateCover,
  publicRelease,
};
