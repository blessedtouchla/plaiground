#!/usr/bin/env node
// Build crawlable HTML from public catalog files the frontend already reads.
// Does not call api/. Does not invent chart ranks, dates, or covers.
'use strict';

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const FEATURED_SRC = '/data/featured-player.json';
const FEATURED_DATE = '2027-01-01';

function read(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

function write(rel, text) {
  const file = path.join(root, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

function esc(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function slug(value) {
  return String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'untitled';
}

function trackId(url) {
  const match = String(url || '').match(/\/track\/([A-Za-z0-9]{22})/);
  return match ? match[1] : '';
}

function embedUrl(url) {
  const id = trackId(url);
  return id ? 'https://open.spotify.com/embed/track/' + id : '';
}

function releaseSlug(track) {
  return slug(track.artist) + '-' + slug(track.title);
}

function artistSlug(name) {
  return slug(name);
}

function replaceBlock(html, name, inner) {
  const start = '<!-- catalog:' + name + ':start -->';
  const end = '<!-- catalog:' + name + ':end -->';
  const block = start + '\n' + inner + '\n' + end;
  if (html.includes(start) && html.includes(end)) {
    return html.replace(new RegExp(start + '[\\s\\S]*?' + end), block);
  }
  return null;
}

function featuredCard(track) {
  const href = '/release/' + releaseSlug(track);
  const label = track.label_class
    ? '<p class="featured-card-kicker">' + esc(track.label_class) + '</p>'
    : '';
  const embed = embedUrl(track.spotify_track_url);
  const frame = embed
    ? '<iframe title="Spotify player for ' + esc(track.title) + '" src="' + esc(embed) + '" width="100%" height="80" allow="encrypted-media; clipboard-write" loading="lazy"></iframe>'
    : '<p>Streaming link: Data unavailable</p>';
  return [
    '<article class="featured-card">',
    label,
    '<h2><a href="' + href + '">' + esc(track.title) + '</a></h2>',
    '<p class="featured-card-artist"><a href="/artist/' + artistSlug(track.artist) + '">' + esc(track.artist) + '</a></p>',
    '<p class="featured-card-date">Release date: ' + esc(track.release_date || 'Data unavailable') + '</p>',
    frame,
    '</article>'
  ].filter(Boolean).join('\n');
}

function homeCard(track) {
  const href = '/release/' + releaseSlug(track);
  const embed = embedUrl(track.spotify_track_url);
  const frame = embed
    ? '<iframe title="Spotify player for ' + esc(track.title) + '" src="' + esc(embed) + '" width="100%" height="152" allow="encrypted-media; clipboard-write" loading="lazy"></iframe>'
    : '<p>Streaming link: Data unavailable</p>';
  return [
    '<article class="home-featured-card">',
    '<h3><a href="' + href + '">' + esc(track.title) + '</a></h3>',
    '<p class="home-featured-artist"><a href="/artist/' + artistSlug(track.artist) + '">' + esc(track.artist) + '</a></p>',
    frame,
    '</article>'
  ].join('\n');
}

function chartRow(track, chart) {
  const rank = track.rank == null || track.rank === '' ? 'Data unavailable' : String(track.rank);
  const title = track.title || 'Data unavailable';
  const artist = track.artist || 'Data unavailable';
  const cover = track.youtubeId
    ? '<img class="charts-cover" alt="" src="https://i.ytimg.com/vi/' + esc(track.youtubeId) + '/hqdefault.jpg" />'
    : '<span class="charts-cover is-empty" aria-hidden="true"></span>';
  const missing = track.youtubeId ? '' : '<span class="charts-missing">Cover: Data unavailable</span>';
  return [
    '<li class="charts-row charts-static-row">',
    '<span class="charts-rank">' + esc(rank) + '</span>',
    cover,
    '<span class="charts-meta"><span class="charts-title">' + esc(title) + '</span><span class="charts-artist">' + esc(artist) + '</span>' + missing + '</span>',
    '</li>'
  ].join('');
}

function pageShell(opts) {
  const title = esc(opts.title);
  const description = esc(opts.description);
  const canonical = esc(opts.canonical);
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
  <meta name="description" content="${description}" />
  <link rel="canonical" href="${canonical}" />
  <meta property="og:type" content="${esc(opts.ogType || 'website')}" />
  <meta property="og:url" content="${canonical}" />
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${description}" />
  <meta property="og:image" content="https://www.wannaplai.com/assets/plaiground-logo.png" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${title}" />
  <meta name="twitter:description" content="${description}" />
  <meta name="twitter:image" content="https://www.wannaplai.com/assets/plaiground-logo.png" />
  <link rel="stylesheet" href="/site.css?v=20261007polish" />
  <link rel="stylesheet" href="/plai-bubble.css" />
  <script type="application/ld+json">${opts.jsonLd}</script>
</head>
<body>
  <header class="nav">
    <div class="wrap nav-inner">
      <a class="logo" href="/" aria-label="PLAIGROUND"><img src="/assets/plaiground-logo.png" alt="PLAIGROUND" /></a>
      <nav class="nav-links" aria-label="Primary">
        <a href="/featured">Listen</a>
        <a href="/charts">SIQA Charts</a>
        <a href="/signup">Release a song</a>
      </nav>
    </div>
  </header>
  <main>
    <section class="page-hero left">
      <div class="wrap">
        ${opts.body}
      </div>
    </section>
  </main>
  <footer>
    <div class="wrap">
      <p class="copy">© 2026 PLAIGROUND LLC</p>
      <p><a href="/featured">Featured songs</a> · <a href="/roster">Roster</a></p>
    </div>
  </footer>
  <script src="/site.js?v=20261014pixels"></script>
  <script src="/plai-bubble.js" defer></script>
</body>
</html>
`;
}

function buildReleasePage(track) {
  const slugName = releaseSlug(track);
  const canonical = 'https://www.wannaplai.com/release/' + slugName;
  const date = track.release_date || 'Data unavailable';
  const storeLinks = Array.isArray(track.store_links) ? track.store_links : [];
  const stream = track.spotify_track_url
    ? '<p>Streaming: <a href="' + esc(track.spotify_track_url) + '">' + esc(track.spotify_track_url) + '</a></p>'
    : storeLinks.length
      ? '<p>Streaming: ' + storeLinks.map(function (link) {
        return '<a href="' + esc(link.url) + '">' + esc(link.label || link.url) + '</a>';
      }).join(' · ') + '</p>'
      : '<p>Streaming links: Data unavailable</p>';
  const cover = track.cover_url
    ? '<p><img src="' + esc(track.cover_url) + '" alt="Cover for ' + esc(track.title) + '" width="300" height="300" /></p>'
    : '<p>Cover: Data unavailable</p>';
  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'MusicRecording',
    name: track.title,
    url: canonical,
    datePublished: track.release_date || undefined,
    byArtist: { '@type': 'MusicGroup', name: track.artist },
    inAlbum: {
      '@type': 'MusicAlbum',
      name: track.title,
      byArtist: { '@type': 'MusicGroup', name: track.artist }
    }
  });
  const html = pageShell({
    title: track.title + ' by ' + track.artist + ' | PLAIGROUND',
    description: track.title + ' by ' + track.artist + ', released on plai. Release date ' + date + '.',
    canonical: canonical,
    ogType: 'music.song',
    jsonLd: jsonLd,
    body: [
      '<p class="eyebrow magenta">Release</p>',
      '<h1>' + esc(track.title) + '</h1>',
      '<p class="lead">Artist: <a href="/artist/' + artistSlug(track.artist) + '">' + esc(track.artist) + '</a></p>',
      cover,
      '<p>Release date: ' + esc(date) + '</p>',
      track.label_class ? '<p>Label: ' + esc(track.label_class) + '</p>' : '',
      stream,
      '<p>Source: <a href="' + (track.source || FEATURED_SRC) + '">' + esc(track.source || FEATURED_SRC) + '</a>, ' + (track.source ? 'public catalog' : 'public featured list') + ' as of ' + FEATURED_DATE + '.</p>',
      '<p><a href="/featured">Back to featured songs</a></p>'
    ].filter(Boolean).join('\n        ')
  });
  write('release/' + slugName + '/index.html', html);
  return '/release/' + slugName;
}

function buildArtistPage(artist, tracks) {
  const slugName = artistSlug(artist);
  const canonical = 'https://www.wannaplai.com/artist/' + slugName;
  const items = tracks.map(function (track) {
    return '<li><a href="/release/' + releaseSlug(track) + '">' + esc(track.title) + '</a> · Release date: ' + esc(track.release_date || 'Data unavailable') + '</li>';
  }).join('\n          ');
  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'MusicGroup',
    name: artist,
    url: canonical
  });
  const html = pageShell({
    title: artist + ' on PLAIGROUND | PLAIGROUND',
    description: artist + ' releases listed from the public featured songs on plai.',
    canonical: canonical,
    jsonLd: jsonLd,
    body: [
      '<p class="eyebrow magenta">Artist</p>',
      '<h1>' + esc(artist) + '</h1>',
      '<p>Cover: Data unavailable</p>',
      '<p>Source: <a href="' + FEATURED_SRC + '">' + FEATURED_SRC + '</a>, public featured list as of ' + FEATURED_DATE + '.</p>',
      '<ul>',
      items,
      '</ul>'
    ].join('\n        ')
  });
  write('artist/' + slugName + '/index.html', html);
  return '/artist/' + slugName;
}

function patchFeatured(tracks) {
  let html = read('featured/index.html');
  const cards = tracks.map(featuredCard).join('\n');
  const inner = cards || '';
  let next = replaceBlock(html, 'featured', inner);
  if (!next) {
    html = html.replace(
      '<p class="featured-empty" data-featured-empty>No featured songs are listed yet.</p>\n      <div class="featured-list" data-featured-list></div>',
      '<p class="featured-empty" data-featured-empty' + (tracks.length ? ' hidden' : '') + '>No featured songs are listed yet.</p>\n      <div class="featured-list" data-featured-list>\n<!-- catalog:featured:start -->\n' + inner + '\n<!-- catalog:featured:end -->\n      </div>'
    );
    next = html;
  } else {
    next = next.replace(
      /<p class="featured-empty" data-featured-empty(?: hidden)?>/,
      tracks.length
        ? '<p class="featured-empty" data-featured-empty hidden>'
        : '<p class="featured-empty" data-featured-empty>'
    );
  }
  write('featured/index.html', next);
}

function patchHome(tracks) {
  ['index.html', 'es/index.html', 'pt/index.html', 'fr/index.html'].forEach(function (file) {
    let html = read(file);
    const few = tracks.slice(0, 3);
    const inner = few.map(homeCard).join('\n');
    let next = replaceBlock(html, 'home-featured', inner);
    if (!next) {
      html = html.replace(
        '<section class="home-featured" data-home-featured hidden>',
        '<section class="home-featured" data-home-featured' + (few.length ? '' : ' hidden') + '>'
      );
      html = html.replace(
        '<div class="home-featured-row" data-home-featured-row></div>',
        '<div class="home-featured-row" data-home-featured-row>\n<!-- catalog:home-featured:start -->\n' + inner + '\n<!-- catalog:home-featured:end -->\n      </div>'
      );
      next = html;
    } else if (few.length) {
      next = next.replace('<section class="home-featured" data-home-featured hidden>', '<section class="home-featured" data-home-featured>');
    }
    write(file, next);
  });
}

function patchChart(file, dataRel) {
  const chart = JSON.parse(read(dataRel));
  const tracks = Array.isArray(chart.tracks) ? chart.tracks : [];
  let html = read(file);
  const rows = tracks.length
    ? tracks.map(function (track) { return chartRow(track, chart); }).join('\n')
    : '<li class="charts-empty">Data unavailable</li>';
  const source = '<p class="charts-static-source">Chart source: <a href="' + esc(chart.official || '') + '">' + esc(chart.official || 'Data unavailable') + '</a>. Week of ' + esc(chart.week || 'Data unavailable') + '. Category: ' + esc(chart.category || 'Data unavailable') + '.</p>';
  let next = replaceBlock(html, 'chart', source + '\n' + rows);
  if (!next) {
    html = html.replace(
      '<ol class="charts-list" data-charts-list></ol>',
      '<ol class="charts-list" data-charts-list>\n<!-- catalog:chart:start -->\n' + source + '\n' + rows + '\n<!-- catalog:chart:end -->\n        </ol>'
    );
    next = html;
  }
  write(file, next);
}

function patchRoster(artists) {
  let html = read('roster.html');
  const links = artists.map(function (name) {
    return '<a href="/artist/' + artistSlug(name) + '">' + esc(name) + ' releases</a>';
  }).join('\n          ');
  let next = replaceBlock(html, 'roster-artists', links);
  if (!next) {
    html = html.replace(
      '<div class="roster-grid">',
      '<p class="roster-release-links">Public release pages from the featured list:</p>\n        <!-- catalog:roster-artists:start -->\n          ' + links + '\n        <!-- catalog:roster-artists:end -->\n        <div class="roster-grid">'
    );
    next = html;
  }
  write('roster.html', next);
}

function patchSitemap(urls) {
  let xml = read('sitemap.xml');
  urls.forEach(function (route) {
    const loc = 'https://www.wannaplai.com' + route;
    if (xml.includes('<loc>' + loc + '</loc>')) return;
    xml = xml.replace('</urlset>', '  <url><loc>' + loc + '</loc><lastmod>2027-01-01</lastmod></url>\n</urlset>');
  });
  write('sitemap.xml', xml);
}

function main() {
  const featured = JSON.parse(read('data/featured-player.json'));
  if (!Array.isArray(featured)) throw new Error('featured-player.json must be an array');
  let catalog = [];
  try {
    const exported = JSON.parse(read('data/public-catalog.json'));
    catalog = Array.isArray(exported.releases) ? exported.releases : [];
  } catch (err) {
    catalog = [];
  }
  patchFeatured(featured);
  patchHome(featured);
  patchChart('charts-top-100.html', 'data/siqa-chart.json');
  patchChart('charts-rnb.html', 'data/siqa-rnb.json');
  patchChart('charts-country.html', 'data/siqa-country.json');
  patchChart('charts-gospel.html', 'data/siqa-gospel.json');

  const byArtist = {};
  const urls = [];
  const pageTracks = featured.slice();
  const seen = {};
  featured.forEach(function (track) {
    seen[(track.artist + '\n' + track.title).toLowerCase()] = true;
  });
  catalog.forEach(function (row) {
    const key = (row.artist + '\n' + row.title).toLowerCase();
    if (seen[key]) return;
    seen[key] = true;
    pageTracks.push({
      title: row.title,
      artist: row.artist,
      release_date: row.release_date,
      cover_url: row.cover_url || '',
      store_links: Array.isArray(row.store_links) ? row.store_links : [],
      source: '/data/public-catalog.json',
    });
  });
  pageTracks.forEach(function (track) {
    urls.push(buildReleasePage(track));
    if (!byArtist[track.artist]) byArtist[track.artist] = [];
    byArtist[track.artist].push(track);
  });
  Object.keys(byArtist).sort().forEach(function (artist) {
    urls.push(buildArtistPage(artist, byArtist[artist]));
  });
  patchRoster(Object.keys(byArtist).sort());
  patchSitemap(urls);
  console.log('build-catalog-html.js wrote ' + featured.length + ' featured releases');
}

main();
