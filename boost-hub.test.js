'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

function read(file) {
  return fs.readFileSync(path.join(__dirname, file), 'utf8');
}

function stripTags(html) {
  return String(html).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function lastLine(html) {
  const matches = String(html).match(/<p[^>]*>[\s\S]*?<\/p>/g) || [];
  assert.ok(matches.length, 'card is missing a last line');
  return stripTags(matches[matches.length - 1]);
}

function hubCards(hub) {
  const grid = hub.match(/<div class="boost-hub-grid"[^>]*>([\s\S]*?)<\/div>/);
  assert.ok(grid, 'boosts.html is missing the Boost hub grid');
  const cards = grid[1].match(/<article class="boost-hub-card[^"]*"[\s\S]*?<\/article>/g) || [];
  return cards;
}

function optionCards(html) {
  return html.match(/<article class="boost-option"[\s\S]*?<\/article>/g) || [];
}

const VENDOR = /Flossy|FlossyTheBoss|@Flossy|FTB\b|DistroKid|TuneCore|CD Baby|CDBaby|Believe Digital|The Orchard|UnitedMasters|United Masters|AWAL|Symphonic|Stem Disinter|ToneGrid|Tonegrid|TooLost|What's Good Entertainment|Suno/i;
const TOGGLE = /type="checkbox"|role="switch"|data-video-collect-toggle|video-collect-toggle|already on|upload switch/i;
const BUY = /Choose Chart Push|Choose Streaming Push|Add to cart|Buy now|Checkout|data-checkout/i;
const PARKED_YT = /YouTube Video Promotion|10k[\s–-]*100k|100k views/i;
const DEAD_IA = /<h3>\s*Playlists\s*<\/h3>|<h3>\s*Charts\s*<\/h3>|<h3>\s*Social Ads\s*<\/h3>/i;
const REQUEST = /mailto:emailplaiground@gmail\.com\?subject=Request(?:%20|\s)a(?:%20|\s)Boost/i;
const PRICE = /\$\d/;
const EMDASH = /\u2014/;
const GUARANTEE = /guaranteed\s*#\s*1|guaranteed streams/i;

function run() {
  const hub = read('boosts.html');
  const index = read('index.html');
  const chart = read('chart-push.html');
  const streaming = read('streaming-push.html');
  const social = read('social-push.html');
  const billboards = read('billboards.html');
  const video = read('video-collect.html');
  const pages = {
    'boosts.html': hub,
    'chart-push.html': chart,
    'streaming-push.html': streaming,
    'social-push.html': social,
    'billboards.html': billboards,
    'video-collect.html': video,
    'index.html': index,
  };

  const cards = hubCards(hub);
  assert.strictEqual(cards.length, 5, 'Boost hub must have five equal cards');
  assert.ok(!PARKED_YT.test(hub), 'parked YouTube views packages must stay off the hub');
  assert.ok(!DEAD_IA.test(hub), 'do not use Playlists / Charts / Social Ads as hub titles');

  const titles = cards.map(function (card) {
    const h3 = card.match(/<h3>([\s\S]*?)<\/h3>/);
    return h3 ? stripTags(h3[1]) : '';
  });
  assert.deepStrictEqual(titles, ['Chart Push', 'Streaming Push', 'Social Push', 'Billboards', 'Video Collect']);

  assert.ok(cards[0].includes('href="chart-push.html"'));
  assert.ok(cards[1].includes('href="streaming-push.html"'));
  assert.ok(cards[2].includes('href="social-push.html"'));
  assert.ok(cards[3].includes('href="billboards.html"'));
  assert.ok(cards[4].includes('href="video-collect.html"'));
  assert.ok(cards[0].includes('is-gold'), 'Chart Push is gold');
  assert.ok(cards[1].includes('is-purple'), 'Streaming Push is purple');
  assert.ok(cards[2].includes('is-magenta'), 'Social Push is magenta');
  assert.ok(cards[3].includes('is-billboard'), 'Billboards uses the gold billboard coat');
  assert.ok(cards[4].includes('is-collect'), 'Video Collect uses gold title + magenta accent');

  assert.ok(/A broad curator and playlist campaign built to drive chart-eligible activity\./.test(cards[0]));
  assert.ok(/Playlist pitching on Spotify, with outreach to the audiences most likely to keep it\./.test(cards[1]));
  assert.ok(/Real people sharing your song across Instagram and short-form video\./.test(cards[2]));
  assert.ok(/Sunset Strip and Times Square placements for a live release\.\s*Photo and video proof included\./.test(stripTags(cards[3])));
  assert.ok(!/Coming soon/i.test(hub), 'Boost hub must not say Coming soon');
  assert.ok(/Get paid when someone uses your song in a video\.\s*YouTube, Instagram, Facebook, TikTok\.\s*We take 0%\.\s*You get 100% of the payout\./.test(stripTags(cards[4])));

  cards.forEach(function (card, i) {
    assert.strictEqual(lastLine(card), 'Open to every artist.', 'hub card ' + (i + 1) + ' last line must be exactly Open to every artist.');
    assert.ok(/Request a Boost/.test(card), 'hub card ' + titles[i] + ' shows Request a Boost');
    assert.ok(REQUEST.test(card), 'hub card ' + titles[i] + ' Request a Boost opens a quote email');
    assert.ok(/Learn more/.test(card), 'hub card ' + titles[i] + ' shows a Learn more CTA');
    assert.ok(/boost-hub-chevron/.test(card), 'hub card ' + titles[i] + ' shows a chevron');
    assert.ok(!/<button/.test(card), 'hub card ' + titles[i] + ' stays free of nested buttons');
    assert.ok(!/Not for sale/.test(card), 'hub card ' + titles[i] + ' drops Not for sale');
  });

  const hubCss = read('site.css').match(/\.boost-hub-grid \{[\s\S]*?\.tease-grid h3 a \{/);
  assert.ok(hubCss, 'site.css keeps a Boost hub card chrome block');
  assert.ok(/--hub-gold:\s*#f3cb47/.test(hubCss[0]));
  assert.ok(/--hub-purple:\s*#782fb1/.test(hubCss[0]));
  assert.ok(/--hub-magenta:\s*#782FB1/.test(hubCss[0]));
  assert.ok(/\.boost-hub-card\.is-collect/.test(hubCss[0]), 'Video Collect keeps a dual gold + magenta coat');
  assert.ok(/\.boost-hub-card\.is-billboard/.test(hubCss[0]), 'Billboards keeps a hub coat');
  assert.ok(!/#7[Dd]3[Cc][Ff][Ff]|#8[Aa]4[Dd][Ff][Ff]|#FF3C8E|#F5C542|#F0C84A|#3FE07A/.test(hubCss[0]), 'hub chrome stays on the brand board only');

  assert.ok(!BUY.test(hub), 'hub must not be a live buy');
  assert.ok(!/\$203|\$227/.test(hub), 'old package prices must not sit on the hub as checkout');
  assert.ok(!TOGGLE.test(hub), 'hub must not ship a Video Collect toggle');
  assert.ok(!TOGGLE.test(video), 'Video Collect is explainer only. No toggle');
  assert.ok(!fs.existsSync(path.join(__dirname, 'video-collect.js')), 'do not ship a Video Collect toggle script');
  assert.ok(!/video-collect\.js/.test(video), 'Video Collect page must not load a toggle script');
  assert.ok(!/None of these can be purchased on this site/.test(hub), 'hub drops the old purchase blocker');

  assert.ok(!/href="boosts.html"/.test(index), 'logged-out homepage must not open the signed-in Boosts shell');
  assert.ok(!/href="video-collect\.html"/.test(index));
  assert.ok(!/href="billboards\.html"/.test(index), 'logged-out homepage must not open the signed-in Billboards page');

  const chartOpts = optionCards(chart);
  assert.deepStrictEqual(chartOpts.map(function (card) {
    return stripTags((card.match(/<h3>([\s\S]*?)<\/h3>/) || [])[1] || '');
  }), ['Single Top 50', 'Album Top 50', '#1 Video']);

  const streamOpts = optionCards(streaming);
  assert.deepStrictEqual(streamOpts.map(function (card) {
    return stripTags((card.match(/<h3>([\s\S]*?)<\/h3>/) || [])[1] || '');
  }), ['Platinum', 'Diamond', 'Legacy']);

  const boardOpts = optionCards(billboards);
  assert.deepStrictEqual(boardOpts.map(function (card) {
    return stripTags((card.match(/<h3>([\s\S]*?)<\/h3>/) || [])[1] || '');
  }), ['Sunset Strip', 'Times Square']);
  assert.ok(/Sunset Spectacular, 8775 Sunset Blvd, West Hollywood, CA/.test(billboards));
  assert.ok(/1560 Broadway, New York, NY/.test(billboards));
  assert.ok(/1-day placement/.test(billboards));
  assert.ok(/Vertical 15-second video or still/.test(billboards));
  assert.ok(/Horizontal still only/.test(billboards));
  assert.ok(/Photo and video proof included/.test(billboards));

  const videoArticle = video.match(/<article class="boost-explainer"[\s\S]*?<\/article>/)[0];
  assert.ok(/Get paid when someone uses your song in a video\. YouTube, Instagram, Facebook, TikTok\. We take 0%\. You get 100% of the payout\./.test(stripTags(videoArticle)));
  assert.strictEqual(lastLine(videoArticle), 'Open to every artist.');
  assert.ok(/Not for sale/.test(video), 'video-collect.html stays intact');

  Object.keys(pages).forEach(function (file) {
    const html = pages[file];
    assert.ok(!VENDOR.test(html), file + ' must never name a vendor or partner');
    assert.ok(!/15\s*%/.test(html), file + ' must not mention a 15% cut');
    if (file !== 'index.html') {
      assert.ok(!BUY.test(html), file + ' must not become a live buy');
      assert.ok(!TOGGLE.test(html), file + ' must not ship a Video Collect toggle');
      assert.ok(/data-require-membership="true"/.test(html));
      assert.ok(/href="boosts.html"[^>]*>Boosts</.test(html));
      assert.ok(!PRICE.test(html), file + ' keeps dollar prices off the page');
      assert.ok(!EMDASH.test(html), file + ' must not use em dashes');
      assert.ok(!GUARANTEE.test(html), file + ' must not promise guaranteed chart or stream results');
    }
    if (file !== 'index.html' && file !== 'video-collect.html') {
      assert.ok(/Request a Boost/.test(html), file + ' shows Request a Boost');
      assert.ok(REQUEST.test(html), file + ' Request a Boost opens a quote email');
      assert.ok(/artist name/i.test(html), file + ' asks for artist name');
      assert.ok(/song title/i.test(html), file + ' asks for song title');
      assert.ok(/release link/i.test(html), file + ' asks for release link');
      assert.ok(/desired boost/i.test(html), file + ' asks for desired boost');
      assert.ok(!/Not for sale/.test(html), file + ' drops Not for sale');
    }
  });

  [chart, streaming, social, billboards, video].forEach(function (html) {
    optionCards(html).concat(html.match(/<article class="boost-explainer"[\s\S]*?<\/article>/g) || []).forEach(function (card) {
      assert.strictEqual(lastLine(card), 'Open to every artist.');
    });
  });

  console.log('boost-hub.test.js ok');
}

run();
