'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function read(file) {
  return fs.readFileSync(path.join(__dirname, file), 'utf8');
}

function makeEl(attrs) {
  return {
    hidden: Boolean(attrs.hidden),
    textContent: attrs.textContent || '',
    className: attrs.className || '',
    style: {},
    children: [],
    classList: {
      tokens: Object.create(null),
      toggle(name, force) {
        if (force) this.tokens[name] = true;
        else delete this.tokens[name];
      },
      contains(name) { return Boolean(this.tokens[name]); },
    },
    querySelector(sel) {
      if (sel === '[data-analytics-lock]' && this.lock) return this.lock;
      return null;
    },
    appendChild(child) {
      this.children.push(child);
      return child;
    },
  };
}

function loadClient(opts) {
  opts = opts || {};
  const plan = opts.plan || 'creator';
  const lockA = makeEl({ hidden: true });
  const lockB = makeEl({ hidden: true });
  const lockC = makeEl({ hidden: true });
  const dspPanel = makeEl({});
  dspPanel.lock = lockA;
  const locPanel = makeEl({});
  locPanel.lock = lockB;
  const chartPanel = makeEl({ hidden: true });
  chartPanel.lock = lockC;
  const nodes = {
    '[data-analytics-metrics]': makeEl({}),
    '[data-metric="streams"]': makeEl({ textContent: 'Not reported yet' }),
    '[data-metric="revenue"]': makeEl({ textContent: 'Not reported yet' }),
    '[data-metric-top-release]': makeEl({ hidden: true }),
    '[data-metric="top-release"]': makeEl({ textContent: '-' }),
    '[data-metric-top-release-note]': makeEl({ textContent: 'Top release' }),
    '[data-metric-top-dsp]': makeEl({ hidden: true }),
    '[data-metric="top-dsp"]': makeEl({ textContent: '-' }),
    '[data-analytics-dsps]': makeEl({}),
    '[data-analytics-territories]': makeEl({}),
    '[data-analytics-chart]': chartPanel,
    '[data-analytics-chart-bars]': makeEl({}),
    '[data-analytics-chart-labels]': makeEl({}),
    '[data-analytics-empty]': makeEl({ hidden: true }),
    '[data-analytics-status]': makeEl({ hidden: true }),
  };
  const created = [];
  const context = {
    document: {
      querySelector(sel) {
        return nodes[sel] || null;
      },
      querySelectorAll(sel) {
        if (sel === '[data-analytics-lock]') return [lockA, lockB, lockC];
        if (sel === '.panel') return [dspPanel, locPanel, chartPanel];
        return [];
      },
      createElement(tag) {
        const el = makeEl({ className: '' });
        el.tagName = String(tag).toUpperCase();
        created.push(el);
        return el;
      },
    },
    fetch() {
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => ({ summary: {}, dsps: [], territories: [], series: [] }),
      });
    },
    window: {},
    PlaigroundMembership: {
      currentPlan() { return plan; },
      hasPaidAccess() { return plan === 'creator' || plan === 'pro'; },
      applyPlanCopy() {},
    },
  };
  context.window = context;
  vm.runInNewContext(read('lib/store-stats.js'), context);
  vm.runInNewContext(read('analytics.js'), context);
  return { api: context.PlaigroundAnalytics, nodes, locks: [lockA, lockB, lockC], panels: [dspPanel, locPanel, chartPanel] };
}

function run() {
  const html = read('analytics.html');
  [
    '7,412,908',
    '$18,942.60',
    '412,530',
    '$3,412.85',
    'Los Angeles',
    'New York',
    'Lagos',
    'São Paulo',
    '$8,904.22',
    'Monthly listeners',
    'height:88%',
    'height:96%',
    '128,412',
    '$486.20',
    '74,288',
    'Neon Sermon',
  ].forEach(function (needle) {
    assert.strictEqual(html.indexOf(needle), -1, 'analytics.html still has ' + needle);
  });
  assert.ok(html.indexOf('data-require-membership="true"') !== -1);
  assert.ok(html.indexOf('data-require-paid') === -1, 'analytics must not bounce Basic to Pick a plan');
  assert.ok(html.indexOf('Waiting on stores') !== -1);
  assert.ok(html.indexOf('Locked on Basic') === -1);
  assert.ok(html.indexOf('metric-row') !== -1);
  assert.ok(html.indexOf('data-analytics-dsps') !== -1);
  assert.ok(html.indexOf('data-analytics-territories') !== -1);
  assert.ok(html.indexOf('data-analytics-chart') !== -1);
  assert.ok(html.indexOf('analytics.js') !== -1);
  assert.ok(html.indexOf('plai-bubble.js') !== -1);
  assert.ok(html.indexOf(['t', 'g', 'k', '_'].join('')) === -1);
  assert.ok(html.indexOf('<h1>My stats</h1>') !== -1);
  assert.ok(html.indexOf('Updated nightly') !== -1);
  assert.ok(html.indexOf('Your store dashboards') !== -1);
  assert.ok(html.indexOf('Your songs') !== -1);
  assert.ok(html.indexOf('All stores in one view (coming soon)') !== -1);
  assert.ok(html.indexOf('data-stats-all-stores hidden') !== -1);
  assert.ok(html.indexOf('Use exactly the same artist name on every store as on your release.') !== -1);
  assert.ok(html.indexOf('https://artists.spotify.com') !== -1);
  assert.ok(html.indexOf('https://artists.apple.com') !== -1);
  assert.ok(html.indexOf('https://artists.amazonmusic.com') !== -1);
  assert.ok(html.indexOf('https://studio.youtube.com') !== -1);
  assert.ok(html.indexOf('https://artists.tiktok.com') !== -1);
  assert.ok(html.indexOf('Sign in with your Spotify account, search for your artist name and claim your profile. Then invite emailplaiground@gmail.com to your team so we can help you read your numbers.') !== -1);
  assert.ok(html.indexOf('Sign in with your Apple ID, search for your artist name and request access.') !== -1);
  assert.ok(html.indexOf('Sign in with your Amazon account or use the Amazon Music for Artists app, and claim your artist profile.') !== -1);
  assert.ok(html.indexOf("Send us your YouTube channel link and we'll ask about upgrading it to an Official Artist Channel. That puts your music and videos in one place, with stats in YouTube Studio.") !== -1);
  assert.ok(html.indexOf('Once your song is live on TikTok, get your TikTok account certified as an Artist Account, then sign in at artists.tiktok.com. It shows views on videos using your songs, how many posts use each track, and your follower activity. Only you can claim it, but you can add PLAIGROUND to your team so we can see it too.') !== -1);
  assert.ok(html.indexOf('0 of 5 claimed') !== -1);
  assert.ok(html.indexOf('\u2014') === -1, 'My stats copy must not use an em dash');
  assert.ok(!/ToneGrid|TooLost|Suno|DistroKid|Flossy/i.test(html), 'My stats must not name store partners');
  assert.ok(html.indexOf('stats-hub.css') !== -1);
  assert.ok(read('stats-hub.css').indexOf('#F3CB47') !== -1);
  assert.ok(read('stats-hub.css').indexOf('#D03083') !== -1);
  assert.ok(read('stats-hub.css').indexOf('#782FB1') !== -1);

  const js = read('analytics.js');
  assert.ok(js.indexOf('/api/tonegrid/analytics') !== -1);
  assert.ok(js.indexOf('No plays yet') !== -1);
  assert.ok(js.indexOf(['t', 'g', 'k', '_'].join('')) === -1);
  assert.ok(js.indexOf('SHOW_ALL_STORES_IN_ONE_VIEW = false') !== -1);
  assert.ok(js.indexOf('plaiground.stats.claimed') !== -1);
  assert.ok(js.indexOf('open.spotify.com/embed/track/') !== -1);

  const loaded = loadClient({ plan: 'creator' });
  loaded.api.render({
    reported: true,
    summary: {
      total_streams: 12,
      total_revenue_usd: 1.5,
      top_release: { title: 'Night Drive', streams: 12 },
      top_dsp: 'Spotify',
    },
    dsps: [{ dsp: 'Spotify', streams: 12 }],
    territories: [{ territory: 'US', country_name: 'United States', streams: 12 }],
    series: [],
  });
  assert.strictEqual(loaded.nodes['[data-metric="streams"]'].textContent, '12');
  assert.strictEqual(loaded.nodes['[data-metric="revenue"]'].textContent, '$1.50');
  assert.strictEqual(loaded.nodes['[data-metric="top-release"]'].textContent, 'Night Drive');
  assert.strictEqual(loaded.nodes['[data-metric="top-dsp"]'].textContent, 'Spotify');
  assert.strictEqual(loaded.nodes['[data-metric-top-release]'].hidden, false);
  assert.strictEqual(loaded.nodes['[data-analytics-chart]'].hidden, true);
  assert.strictEqual(loaded.nodes['[data-analytics-dsps]'].children.length, 1);
  assert.strictEqual(loaded.nodes['[data-analytics-dsps]'].children[0].children[2].textContent, '12');
  assert.ok(loaded.nodes['[data-analytics-dsps]'].children[0].children[2].textContent.indexOf('$') === -1);
  assert.strictEqual(loaded.nodes['[data-analytics-territories]'].children[0].children[0].textContent, 'United States');
  assert.strictEqual(loaded.api.isEmptyCatalog({
    summary: { total_streams: 0, total_revenue_usd: 0 },
    dsps: [],
    territories: [],
  }), true);

  const basic = loadClient({ plan: 'basic' });
  basic.api.render({
    reported: false,
    summary: {
      total_streams: null,
      total_revenue_usd: null,
      top_release: { title: 'Night Drive', streams: 12 },
      top_dsp: 'Spotify',
    },
    dsps: [{ dsp: 'Spotify', streams: 12 }],
    territories: [{ territory: 'US', country_name: 'United States', streams: 12 }],
    series: [],
  });
  assert.strictEqual(basic.nodes['[data-metric="streams"]'].textContent, 'Not reported yet');
  assert.strictEqual(basic.nodes['[data-metric="revenue"]'].textContent, 'Not reported yet');
  assert.strictEqual(basic.nodes['[data-metric-top-release]'].hidden, false);
  assert.strictEqual(basic.nodes['[data-metric-top-dsp]'].hidden, false);
  assert.strictEqual(basic.nodes['[data-analytics-chart]'].hidden, true, 'empty monthly revenue chart stays hidden');
  basic.locks.forEach(function (el) {
    assert.strictEqual(el.hidden, true, 'free accounts are not locked out of analytics');
  });

  basic.api.render({
    reported: true,
    summary: { total_streams: 4, total_revenue_usd: 0.2 },
    dsps: [{ dsp: 'Spotify', streams: 4 }],
    territories: [{ country_name: 'United States', streams: 4 }],
    series: [],
  });
  assert.strictEqual(basic.nodes['[data-metric="streams"]'].textContent, '4');
  assert.strictEqual(basic.nodes['[data-metric="revenue"]'].textContent, '$0.20');
  const dspRows = basic.nodes['[data-analytics-dsps]'].children;
  assert.strictEqual(dspRows[dspRows.length - 1].children[2].textContent, '4');
  assert.strictEqual(basic.nodes['[data-metric-top-dsp]'].hidden, true);

  const scoped = loadClient({ plan: 'creator' });
  const scope = scoped.api.artistScope(
    { artist: 'Night Artist' },
    { releases: [{ uuid: 'rel-1', title: 'Night Drive', artist: 'Night Artist', isrc: 'USAAA2600001', tracks: [{ title: 'Night Drive', isrc: 'USAAA2600001' }] }] }
  );
  assert.strictEqual(scoped.api.rowBelongs({ isrc: 'USAAA2600001', artist: 'Someone Else', streams: 4 }, scope), true);
  assert.strictEqual(scoped.api.rowBelongs({ artist: 'Night Artist', streams: 4 }, scope), true);
  assert.strictEqual(scoped.api.rowBelongs({ isrc: 'USZZZ2600099', artist: 'Other Act', streams: 90 }, scope), false);
  const kept = scoped.api.recordingRows({
    tracks: [
      { title: 'Night Drive', artist: 'Night Artist', isrc: 'USAAA2600001', streams: 4 },
      { title: 'Other Song', artist: 'Other Act', isrc: 'USZZZ2600099', streams: 90 },
    ],
  }, scope, { releases: [] });
  assert.strictEqual(kept.length, 1);
  assert.strictEqual(kept[0][0], 'Night Drive');
  assert.strictEqual(kept[0][3], '4');
  const missing = scoped.api.recordingRows({ releases: [{ release_uuid: 'rel-1', title: 'Night Drive' }] }, scope, {
    releases: [{ uuid: 'rel-1', title: 'Night Drive', artist: 'Night Artist', tracks: [{ title: 'Night Drive', isrc: 'USAAA2600001' }] }],
  });
  assert.strictEqual(missing[0][2], 'USAAA2600001');
  assert.strictEqual(missing[0][3], 'Not reported yet');

  const tracks = scoped.api.collectSpotifyTracks({
    releases: [{ title: 'Night Drive', spotify_url: 'https://open.spotify.com/track/3nQ9pJoja9LQ2AKpg20hx1' }],
  });
  assert.strictEqual(tracks.length, 1);
  assert.strictEqual(tracks[0].embed, 'https://open.spotify.com/embed/track/3nQ9pJoja9LQ2AKpg20hx1');
  assert.strictEqual(scoped.api.collectSpotifyTracks({
    releases: [{ title: 'Album only', spotify_url: 'https://open.spotify.com/album/7v0Ytestalbumid00001' }],
  }).length, 0);

  assert.strictEqual(scoped.api.claimProgressText({ spotify: true, apple: true }), '2 of 5 claimed');
  assert.strictEqual(scoped.api.SHOW_ALL_STORES_IN_ONE_VIEW, false);

  console.log('analytics.page.test.js ok');
}

run();
