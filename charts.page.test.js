'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

function read(file) {
  return fs.readFileSync(path.join(__dirname, file), 'utf8');
}

function run() {
  const html = read('charts.html');
  const top100Html = read('charts-top-100.html');
  const rnbHtml = read('charts-rnb.html');
  const countryHtml = read('charts-country.html');
  const gospelHtml = read('charts-gospel.html');
  const css = read('charts.css');
  const js = read('charts.js');
  const api = read('api/youtube.js');
  const vercel = JSON.parse(read('vercel.json'));
  const chart = JSON.parse(read('data/siqa-chart.json'));
  const rnb = JSON.parse(read('data/siqa-rnb.json'));
  const country = JSON.parse(read('data/siqa-country.json'));
  const gospel = JSON.parse(read('data/siqa-gospel.json'));

  assert.ok(html.includes('Listen-only'), 'badge is Listen-only');
  assert.ok(html.includes('SIQA’s chart · player by PLAIGROUND'), 'kicker is exact');
  assert.ok(html.includes('Hear the chart.'), 'headline starts Hear the chart.');
  assert.ok(html.includes('Don’t search it.'), 'headline ends Don’t search it.');
  assert.ok(
    html.includes('SIQA ranks the week. We added play so you can tap a song and listen, instead of hunting every title on YouTube.'),
    'lead copy is exact'
  );
  assert.ok(html.includes('https://www.thesiqa.com/charts'), 'official charts URL is present');
  assert.ok(html.includes('Official charts:'), 'Official charts label is present');
  assert.ok(html.includes('Week of November 17th, 2026'), 'week line is exact');
  const sitemap = read('sitemap.xml');
  ['/charts', '/charts/top-100', '/charts/rnb', '/charts/country', '/charts/gospel'].forEach(function (route) {
    assert.ok(sitemap.includes('https://www.wannaplai.com' + route + '<'), 'sitemap lists ' + route);
  });
  const robots = read('robots.txt');
  assert.ok(/User-agent:\s*OAI-SearchBot[\s\S]*Allow:\s*\//.test(robots), 'OAI-SearchBot is allowed');
  assert.ok(!/User-agent:\s*OAI-SearchBot[\s\S]*Disallow:\s*\/\s*$/m.test(robots), 'OAI-SearchBot is not blocked from the public site');
  assert.ok(/User-agent:\s*OAI-SearchBot[\s\S]*Disallow:\s*\/api\//.test(robots), 'OAI-SearchBot cannot crawl /api/');
  assert.ok(/User-agent:\s*OAI-SearchBot[\s\S]*Disallow:\s*\/admin/.test(robots), 'OAI-SearchBot cannot crawl /admin');
  assert.ok(html.includes('Not affiliated · not a copy of SIQA'), 'disclaimer is exact');
  assert.ok(html.includes('assets/plaiground-logo.png'), 'uses the existing PLAIGROUND logo');
  assert.ok(!/collab/i.test(html) && !/PLAIGROUND × SIQA/.test(html), 'must not call this a collab');
  assert.ok(!/ToneGrid|DistroKid|InterSpace/i.test(html + css + js), 'charts page must not name a store partner');

  const sheetAt = html.indexOf('data-charts-sheet');
  assert.ok(sheetAt > 0, 'how-it-is-calculated sheet is on the same page');
  const visibleHero = html.slice(0, sheetAt);
  assert.ok(visibleHero.includes('Top 100'), 'hub names Top 100 without opening the sheet');
  assert.ok(visibleHero.includes('These are SIQA’s weekly charts: Top 100 plus Top 20 R&B, Country, and Gospel.') || visibleHero.includes('These are SIQA’s weekly charts: Top 100 plus Top 20 R&amp;B, Country, and Gospel.'), 'hub names all four SIQA charts');
  assert.ok(visibleHero.includes('Ranked 50/50 streams + airplay vs social. Method is SIQA’s.'), 'ranking teaser is visible next to Top 100');
  assert.ok(visibleHero.includes('How it’s calculated'), 'exact button label How it’s calculated is visible');
  assert.ok(/<button[^>]*data-charts-calc-open[^>]*>How it’s calculated<\/button>/.test(visibleHero), 'How it’s calculated is an on-page button');
  assert.ok(html.includes('week of November 17th, 2026'), 'sheet names week of November 17th, 2026');
  assert.ok(html.includes('50% streams'), 'page source includes 50% streams');
  assert.ok(html.includes('emailplaiground@gmail.com'), 'page source includes emailplaiground@gmail.com');
  assert.ok(html.includes('thesiqa.com/charts-faq'), 'page source includes thesiqa.com/charts-faq');
  assert.ok(
    html.includes('These are SIQA’s weekly charts (week of November 17th, 2026 until they update).'),
    'hub sheet week line is locked'
  );
  assert.ok(html.includes('href="/charts/top-100"') && html.includes('TOP 100 AI SONGS'), 'hub links to Top 100 page');
  assert.ok(html.includes('href="/charts/rnb"') && html.includes('TOP 20 AI R&B SONGS'), 'hub links to R&B page');
  assert.ok(html.includes('href="/charts/country"') && html.includes('TOP 20 AI COUNTRY SONGS'), 'hub links to Country page');
  assert.ok(html.includes('href="/charts/gospel"') && html.includes('TOP 20 AI GOSPEL SONGS'), 'hub links to Gospel page');
  assert.ok(top100Html.includes('These are SIQA’s weekly Top 100 AI songs.'), 'Top 100 page line is exact');
  assert.ok(
    top100Html.includes('These are SIQA’s weekly Top 100 AI songs (week of November 17th, 2026 until they update).'),
    'Top 100 sheet week line is locked'
  );
  assert.ok(rnbHtml.includes('These are SIQA’s weekly Top 20 AI R&B songs.'), 'R&B page has its own copy');
  assert.ok(countryHtml.includes('These are SIQA’s weekly Top 20 AI Country songs.'), 'Country page has its own copy');
  assert.ok(gospelHtml.includes('These are SIQA’s weekly Top 20 AI Gospel songs.'), 'Gospel page has its own copy');
  assert.ok(
    html.includes('SIQA’s public score is 50% streams and airplay + 50% social impact. Listening: Spotify, Apple Music, YouTube. Social: TikTok, Instagram Reels. Discovery includes Shazam. Inner math is theirs and proprietary. Updates Tuesdays 12pm PT. No pay-to-chart.'),
    'sheet method copy is locked'
  );
  assert.ok(
    html.includes('We love this because it is an honest AI chart with a disclosed method, not a fake playlist buy.'),
    'sheet why-we-love copy is locked'
  );
  assert.ok(
    html.includes('If you run charts (genre, language, country, AI-class) and want them listened-to on PLAIGROUND, write'),
    'sheet invite copy is locked'
  );
  assert.ok(html.includes('https://www.thesiqa.com/charts-faq'), 'official SIQA FAQ is a real outbound URL');
  assert.ok(html.includes('data-charts-sheet-close'), 'sheet closes from X or backdrop');
  assert.ok(!/youtube\.com\/watch/.test(html + top100Html + rnbHtml + countryHtml + gospelHtml) && !/youtu\.be/.test(html + top100Html), 'no YouTube watch links on chart pages');
  assert.ok(!read('index.html').includes('How it’s calculated'), 'homepage files unchanged');
  assert.ok(!read('index.html').includes('thesiqa.com/charts-faq'), 'homepage files unchanged');
  assert.ok(!read('index.html').includes('50% streams and airplay'), 'homepage files unchanged');

  assert.ok(/#D03083/.test(css) && /#F3CB47/.test(css) && /#782FB1/.test(css), 'charts CSS uses brand pink, gold, purple');
  assert.ok(/#61B63A/.test(css) && /#F09416/.test(css) && /#08060C/.test(css), 'charts CSS uses brand green, orange, dark');

  assert.strictEqual(chart.week, 'November 17th, 2026');
  assert.strictEqual(chart.official, 'https://www.thesiqa.com/charts');
  assert.strictEqual(chart.tracks.length, 100, 'Top 100 only');
  assert.strictEqual(chart.tracks[0].rank, 1);
  assert.strictEqual(chart.tracks[0].title, 'Let Me Be');
  assert.strictEqual(chart.tracks[0].artist, 'The Second Voice');
  assert.strictEqual(chart.tracks[0].youtubeId, '1WwS3IcEzcA', 'rank 1 uses the Let Me Be official video');
  assert.strictEqual(chart.tracks[1].rank, 2);
  assert.strictEqual(chart.tracks[1].title, 'RUBBERZ');
  assert.strictEqual(chart.tracks[1].artist, 'Fenix Flexin');
  assert.strictEqual(chart.tracks[1].youtubeId, 'Hl5_Lc6b3AU', 'Rubberz keeps its own YouTube id');
  const derulo = chart.tracks.find(function (track) { return track.title === 'LET ME BE'; });
  assert.ok(derulo, 'the Derulo LET ME BE row is still a real SIQA entry');
  assert.strictEqual(derulo.artist, 'Jason Derulo, The Second Voice, Qing Madi');
  assert.ok(!derulo.youtubeId, 'the Derulo LET ME BE row does not reuse the #1 video id');
  assert.strictEqual(chart.tracks[99].rank, 100);
  assert.strictEqual(chart.tracks[99].title, 'His Temptation');
  assert.strictEqual(chart.tracks[99].artist, 'The Soulful Gentlemen');
  chart.tracks.forEach(function (track, i) {
    assert.strictEqual(track.rank, i + 1, 'ranks stay 1–100 in order');
    assert.ok(track.title && track.artist, 'track ' + track.rank + ' has title and artist');
    if (track.rank > 2) assert.ok(!track.youtubeId, 'only known #1 and #2 rows ship a youtubeId');
  });

  assert.ok(!js.includes('RANK_ONE_ID') && !js.includes('applyRankOne'), 'player does not force a rank-1 YouTube id');
  assert.ok(!/Number\(track\.rank\)\s*===?\s*1/.test(js), 'player does not special-case rank 1 video id');
  assert.ok(!js.includes('Hl5_Lc6b3AU'), 'Rubberz id is not hardcoded onto every #1 play');
  assert.ok(js.includes('playAt(index)'), 'row click plays that row index');
  assert.ok(js.includes('if (track.youtubeId) return Promise.resolve(track.youtubeId);'), 'resolveId uses the row’s own id');
  assert.ok(js.includes('function stopEmbed'), 'player can stop a leftover embed');
  assert.ok(!/else if \(target && typeof target\.playVideo === "function"\)/.test(js), 'onReady does not resume a stopped leftover video');
  assert.ok(js.includes('else stopEmbed()'), 'a row with no id stops the previous video');
  assert.ok(js.includes('data-charts-waiting'), 'waiting frame is marked so the last video is not shown');
  assert.ok(/if \(filtered\[currentIndex\] !== track\) return;[\s\S]*Could not load this title/.test(js), 'a failed resolve does not overwrite a newer row');
  assert.ok(js.includes('/api/youtube'), 'browser calls our YouTube API');
  assert.ok(!/youtubei\/v1\/search/.test(js), 'browser must not call InnerTube');
  assert.ok(!/AIza/.test(js) && !/AIza/.test(html + top100Html), 'no YouTube API key in the frontend');
  assert.ok(js.includes('data-charts-src'), 'player reads the page’s own chart JSON');
  assert.ok(js.includes('if (isGenreChartHref(href) && !isSameChartPage(href)) return'), 'category pages navigate for real instead of the browse iframe');
  assert.ok(js.includes('openBrowse(href)'), 'other wannaplai pages open in the player shell');
  assert.ok(!/history\.pushState/.test(js), 'browse does not rewrite the address bar to the iframe URL');
  assert.ok(js.includes('stopImmediatePropagation'), 'browse wins over the logo’s hard homepage jump');

  assert.strictEqual(chart.category, 'TOP 100 AI SONGS');
  assert.strictEqual(rnb.week, 'November 17th, 2026');
  assert.strictEqual(rnb.category, 'TOP 20 AI R&B SONGS');
  assert.strictEqual(rnb.tracks.length, 20);
  assert.strictEqual(rnb.tracks[0].title, 'Love Notes');
  assert.strictEqual(rnb.tracks[0].artist, 'Olivia B Moore');
  assert.strictEqual(country.category, 'TOP 20 AI COUNTRY SONGS');
  assert.strictEqual(country.tracks.length, 20);
  assert.strictEqual(country.tracks[0].title, 'You Problem');
  assert.strictEqual(country.tracks[0].artist, 'Dust & Harmony');
  assert.strictEqual(country.tracks[1].title, 'Banjo Boy');
  assert.strictEqual(country.tracks[1].artist, 'Got Dem Blues');
  assert.strictEqual(country.tracks[2].title, "I'll Burn This B*tch Down");
  assert.strictEqual(gospel.category, 'TOP 20 AI GOSPEL SONGS');
  assert.strictEqual(gospel.tracks.length, 20);
  assert.strictEqual(gospel.tracks[0].title, 'Girl, I Am Anointed');
  assert.strictEqual(gospel.tracks[0].artist, 'Nyqki Nicole');
  [rnb, country, gospel].forEach(function (pack) {
    pack.tracks.forEach(function (track, i) {
      assert.strictEqual(track.rank, i + 1, pack.category + ' ranks stay in order');
      assert.ok(track.title && track.artist, pack.category + ' track ' + track.rank + ' has title and artist');
    });
  });

  const playerHtml = top100Html.slice(top100Html.indexOf('data-charts-player'), top100Html.indexOf('<footer>'));
  assert.ok(playerHtml.length > 0, 'player bar markup is on the Top 100 page');
  assert.ok(/<iframe[^>]*data-charts-frame/.test(playerHtml), 'player is a YouTube iframe embed');
  assert.ok(top100Html.includes('https://www.youtube.com/iframe_api'), 'page loads the YouTube IFrame Player API');
  assert.ok(js.includes('onYouTubeIframeAPIReady') && js.includes('YT.Player'), 'JS binds the IFrame Player API');
  assert.ok(js.includes('onStateChange'), 'player watches YouTube state so the next chart song can autoplay');
  assert.ok(js.includes('playAt(currentIndex + 1)'), 'ended songs advance to the next row');
  assert.ok(top100Html.includes('data-charts-browse'), 'browse iframe keeps the player open across the site');
  assert.ok(/class="charts-browse"/.test(css) || /html\.is-charts-browse/.test(css), 'browse iframe stays above the player bar');
  assert.ok(/\.charts-browse \{[\s\S]*z-index:\s*65/.test(css), 'browse shell sits above the public nav so the destination page is actually visible');
  assert.ok(/height:\s*calc\(100vh - 72px\)/.test(css), 'browse iframe has a real viewport height');
  assert.ok(playerHtml.includes('data-charts-play'), 'mini-player has play/pause');
  assert.ok(playerHtml.includes('Back to charts'), 'mini-player has Back to charts');
  assert.ok(playerHtml.includes('data-charts-expand'), 'mini-player can expand the embed');
  assert.ok(/min-height:\s*64px/.test(css), 'mini-player stays a compact Tesla bar');
  assert.ok(/html:not\(\.is-charts-browse\) \.charts-back/.test(css), 'Back to charts shows only while browsing');
  assert.ok(/--plai-sticky-clearance/.test(read('plai-bubble.css')), 'Plai parks above the mini-player');
  assert.ok(css.includes('body.charts-page:has(.charts-player:not([hidden])) .plai-bubble'), 'charts CSS also parks Plai above the mini-player');
  [rnbHtml, countryHtml, gospelHtml].forEach(function (page) {
    assert.ok(page.includes('data-charts-play') && page.includes('Back to charts'), 'genre pages share the mini-player');
    assert.ok(/href="\/index\.html"/.test(page.match(/<a class="logo"[^>]*>/)[0]), 'genre logo still goes to the homepage');
  });
  assert.ok(/href="\/index\.html"/.test(top100Html.match(/<a class="logo"[^>]*>/)[0]), 'Top 100 logo still goes to the homepage');
  assert.ok(js.includes('https://www.youtube.com/embed/'), 'embed URL is youtube.com/embed/VIDEO_ID');
  assert.ok(js.includes('modestbranding=1'), 'embed uses modestbranding=1');
  assert.ok(js.includes('rel=0'), 'embed uses rel=0');
  assert.ok(js.includes('playsinline=1'), 'embed uses playsinline=1');
  assert.ok(js.includes('origin=https://www.wannaplai.com'), 'embed sets origin to wannaplai.com');
  assert.ok(js.includes('enablejsapi=1'), 'embed enables the IFrame API');
  assert.ok(!/allowfullscreen/i.test(playerHtml), 'player iframe does not request fullscreen');
  assert.ok(!/picture-in-picture/i.test(playerHtml), 'player iframe does not request picture-in-picture');
  assert.ok(!/youtube\.com\/watch/.test(js) && !/youtube\.com\/watch/.test(playerHtml), 'no youtube.com/watch in player or JS');
  assert.ok(!/youtu\.be/.test(js) && !/youtu\.be/.test(playerHtml), 'no youtu.be links in player or JS');
  assert.ok(!/window\.location/.test(js) && !/window\.open/.test(js), 'player never navigates or opens a window');
  assert.ok(!/target="_blank"/.test(playerHtml), 'player bar has no target=_blank');
  assert.ok(!/Open in YouTube|Watch on YouTube/i.test(top100Html + js), 'no owned Open/Watch on YouTube control');
  assert.ok(js.includes('document.createElement("button")'), 'chart rows are on-page buttons');
  assert.ok(/position:\s*fixed/.test(css) || /position:\s*sticky/.test(css), 'player bar stays on the page while scrolling');
  assert.ok(/\.charts-frame\[data-charts-waiting\]/.test(css), 'waiting embed is hidden so the last video does not keep showing');
  assert.ok(js.includes('function togglePlay'), 'mini-player can pause without killing the embed');
  assert.ok(js.includes('closeBrowse'), 'Back to charts closes the browse shell');
  assert.ok(js.includes('browseEl.style.display = ""'), 'closing browse clears the inline display so the chart list is visible again');
  assert.ok(js.includes('function liftPlai'), 'mini-player lifts the pre-login Plai chip');
  assert.ok(/padding-right:\s*88px/.test(css), 'mini-player leaves room so the Plai chip does not cover Play/Back');

  assert.ok(api.includes('youtubei/v1/search'), 'server POSTs InnerTube search');
  assert.ok(/clientName:\s*'WEB'/.test(api), 'InnerTube uses WEB client context');
  assert.ok(api.includes('new Map()') || api.includes('cache'), 'server caches video ids in memory');

  const rewrite = (vercel.rewrites || []).find(function (rule) {
    return rule.source === '/charts' && rule.destination === '/charts.html';
  });
  assert.ok(rewrite, 'vercel.json rewrites /charts to /charts.html');
  [
    ['/charts/top-100', '/charts-top-100.html'],
    ['/charts/rnb', '/charts-rnb.html'],
    ['/charts/country', '/charts-country.html'],
    ['/charts/gospel', '/charts-gospel.html'],
  ].forEach(function (pair) {
    const rule = (vercel.rewrites || []).find(function (row) {
      return row.source === pair[0] && row.destination === pair[1];
    });
    assert.ok(rule, 'vercel.json rewrites ' + pair[0] + ' to ' + pair[1]);
  });
  assert.ok(read('plai-bubble.js').includes('data-charts-player'), 'Plai measures the sticky charts player');
  assert.ok(read('plai-bubble.css').includes('--plai-sticky-clearance'), 'Plai parks above the sticky charts player');
  const loginRewrite = (vercel.rewrites || []).find(function (rule) {
    return rule.source === '/login' && rule.destination === '/login.html';
  });
  assert.ok(loginRewrite, 'vercel.json rewrites /login to /login.html');
  ['/pricing.html', '/plans.html', '/pricing', '/plans'].forEach(function (source) {
    const rule = (vercel.redirects || []).find(function (row) {
      return row.source === source && String(row.destination).indexOf('/free') !== -1;
    });
    assert.ok(rule, 'vercel.json redirects ' + source + ' to the free page');
  });

  const nav = html.match(/<nav class="nav-links"[^>]*>[\s\S]*?<\/nav>/);
  assert.ok(nav, 'charts page keeps the public nav');
  const siqa = nav[0].match(/<a\b[^>]*class="[^"]*nav-siqa[^"]*"[^>]*>[\s\S]*?<\/a>/);
  assert.ok(siqa && /SIQA Charts/.test(siqa[0]), 'Listen section keeps SIQA Charts');
  assert.ok(siqa && /href="\/charts"/.test(siqa[0]), 'SIQA Charts goes to /charts');
  assert.ok(siqa && /#F3CB47/.test(siqa[0]), 'SIQA Charts is gold');
  assert.ok(/data-nav-group="listen"[\s\S]*href="\/featured">Listen<\/a>[\s\S]*SIQA Charts[\s\S]*data-nav-group="stories"/.test(nav[0]), 'Listen goes to /featured, then SIQA Charts, before Stories');

  const chartPages = [
    ['charts.html', html],
    ['charts-top-100.html', top100Html],
    ['charts-rnb.html', rnbHtml],
    ['charts-country.html', countryHtml],
    ['charts-gospel.html', gospelHtml],
  ];
  chartPages.forEach(function (pair) {
    const file = pair[0];
    const page = pair[1];
    const header = page.match(/<header class="nav">[\s\S]*?<\/header>/);
    assert.ok(header, file + ' keeps the public header');
    assert.ok(/<a class="logo"[^>]*href="\/(?:index\.html)?"/.test(header[0]), file + ' logo is a root-absolute homepage link');
    assert.ok(!/<a class="logo"[^>]*href="index\.html"/.test(header[0]), file + ' logo must not use a relative index.html');
    assert.ok(/href="\/login\.html">Log in<\/a>/.test(header[0]), file + ' Log in is root-absolute');
    assert.ok(/href="\/how-it-works\.html">How it works<\/a>/.test(header[0]), file + ' Menu How it works is root-absolute');
    assert.ok(/href="\/index\.html#pricing">All free<\/a>/.test(header[0]), file + ' Menu All free is root-absolute');
    assert.ok(/href="\/faq\.html">FAQ<\/a>/.test(header[0]), file + ' Menu FAQ is root-absolute');
  });

  const dashNav = read('dashboard.html').match(/<nav class="side-nav"[^>]*>[\s\S]*?<\/nav>/);
  assert.ok(dashNav, 'dashboard keeps a signed-in side-nav');
  const dashLinks = dashNav[0].match(/<a\b[^>]*>[\s\S]*?<\/a>/g) || [];
  const lastDash = dashLinks[dashLinks.length - 1] || '';
  assert.ok(/SIQA Charts/.test(lastDash), 'signed-in side-nav last item is SIQA Charts');
  assert.ok(/href="\/charts"/.test(lastDash), 'signed-in SIQA Charts goes to /charts');
  assert.ok(/#F3CB47/.test(lastDash), 'signed-in SIQA Charts is gold');
  assert.ok(!read('index.html').includes('class="side-nav"'), 'homepage does not share signed-in side-nav');

  console.log('charts.page.test.js ok');
}

run();
