(function (global) {
  var ANALYTICS_URL = '/api/tonegrid/analytics';
  var RELEASES_URL = '/api/tonegrid/releases';
  var CLAIM_KEY = 'plaiground.stats.claimed';
  var STORE_IDS = ['spotify', 'apple', 'amazon', 'youtube', 'tiktok'];
  var SHOW_ALL_STORES_IN_ONE_VIEW = false;
  var DSP_COLORS = ['var(--green)', 'var(--magenta)', '#5B8CFF', '#E89A3F', 'var(--purple)', 'var(--gold)'];
  var TRACK_URL_RE = /(?:open\.spotify\.com\/(?:embed\/)?track\/|spotify:track:)([A-Za-z0-9]{10,40})/i;

  function $(sel) {
    return document.querySelector(sel);
  }

  function $all(sel) {
    return document.querySelectorAll(sel);
  }

  function toNumber(value) {
    if (typeof value === 'number' && isFinite(value)) return value;
    if (typeof value === 'string') {
      var n = Number(String(value).replace(/[$,]/g, '').trim());
      return isFinite(n) ? n : 0;
    }
    return 0;
  }

  function formatCount(value) {
    return toNumber(value).toLocaleString('en-US');
  }

  function formatMoney(value) {
    if (value == null || value === '') return '-';
    var n = toNumber(value);
    return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function sanitizePartnerCopy(text) {
    var next = String(text == null ? '' : text);
    next = next.replace(/\bthe\s+ToneGrid\b/gi, 'the store');
    next = next.replace(/ToneGrid/gi, 'the store');
    next = next.replace(/\s{2,}/g, ' ').replace(/^\s+|\s+$/g, '');
    return next;
  }

  function setText(sel, text) {
    var el = $(sel);
    if (el) el.textContent = text == null ? '' : sanitizePartnerCopy(text);
  }

  function setHidden(sel, hidden) {
    var el = $(sel);
    if (el) el.hidden = Boolean(hidden);
  }

  function emptyMessage() {
    return 'No plays yet. New uploads will show here when the store has numbers.';
  }

  function currentPlan() {
    if (global.PlaigroundMembership && typeof global.PlaigroundMembership.currentPlan === 'function') {
      return String(global.PlaigroundMembership.currentPlan() || '').toLowerCase();
    }
    return '';
  }

  function hasPaidAnalytics() {
    return true;
  }

  function statsApi() {
    return global.PlaigroundStoreStats || null;
  }

  var NOT_REPORTED = 'Not reported yet';

  function applyLock(locked) {
    $all('[data-analytics-lock]').forEach(function (el) {
      el.hidden = !locked;
    });
    $all('.panel').forEach(function (el) {
      if (!el.querySelector || !el.querySelector('[data-analytics-lock]')) return;
      if (el.classList && el.classList.toggle) el.classList.toggle('is-locked', Boolean(locked));
    });
    if (locked) {
      setHidden('[data-metric-top-release]', true);
      setHidden('[data-metric-top-dsp]', true);
      var chart = $('[data-analytics-chart]');
      if (chart) chart.hidden = false;
    }
    if (global.PlaigroundMembership && typeof global.PlaigroundMembership.applyPlanCopy === 'function') {
      global.PlaigroundMembership.applyPlanCopy();
    }
  }

  function isEmptyCatalog(data) {
    var summary = (data && data.summary) || {};
    var streams = toNumber(summary.total_streams);
    var revenue = toNumber(summary.total_revenue_usd);
    var dspTotal = ((data && data.dsps) || []).reduce(function (sum, row) { return sum + toNumber(row.streams); }, 0);
    var locTotal = ((data && data.territories) || []).reduce(function (sum, row) { return sum + toNumber(row.streams); }, 0);
    return streams === 0 && revenue === 0 && dspTotal === 0 && locTotal === 0;
  }

  function renderMetrics(data) {
    var summary = (data && data.summary) || {};
    var api = statsApi();
    setText('[data-metric="streams"]', api && api.streamText ? api.streamText(data, summary.total_streams) : (summary.total_streams == null ? NOT_REPORTED : formatCount(summary.total_streams)));
    setText('[data-metric="revenue"]', api && api.moneyText ? api.moneyText(data, summary.total_revenue_usd) : (summary.total_revenue_usd == null ? NOT_REPORTED : formatMoney(summary.total_revenue_usd)));

    var top = summary.top_release;
    if (top && (top.title || toNumber(top.streams))) {
      setHidden('[data-metric-top-release]', false);
      setText('[data-metric="top-release"]', top.title || '-');
      setText('[data-metric-top-release-note]', formatCount(top.streams) + ' streams');
    } else {
      setHidden('[data-metric-top-release]', true);
    }

    if (summary.top_dsp) {
      setHidden('[data-metric-top-dsp]', false);
      setText('[data-metric="top-dsp"]', summary.top_dsp);
    } else {
      setHidden('[data-metric-top-dsp]', true);
    }
  }

  function reportedNumber(value) {
    if (value == null || value === '') return null;
    if (typeof value === 'number' && isFinite(value)) return value;
    var n = Number(String(value).replace(/[$,%\s]/g, '').trim());
    return isFinite(n) ? n : null;
  }

  function shareText(value) {
    var n = reportedNumber(value);
    if (n == null) return NOT_REPORTED;
    var pct = n <= 1 ? n * 100 : n;
    return (Math.round(pct * 10) / 10).toLocaleString('en-US') + '%';
  }

  function streamOrMissing(value) {
    var n = reportedNumber(value);
    return n == null ? NOT_REPORTED : formatCount(n);
  }

  function normName(value) {
    return String(value == null ? '' : value).trim().toLowerCase().replace(/\s+/g, ' ');
  }

  function normIsrc(value) {
    return String(value == null ? '' : value).trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  }

  function artistScope(me, catalog) {
    var names = {};
    var isrcs = {};
    var releaseIds = {};
    function addName(value) {
      var name = normName(value);
      if (name) names[name] = true;
    }
    function addIsrc(value) {
      var isrc = normIsrc(value);
      if (isrc) isrcs[isrc] = true;
    }
    function addRelease(row) {
      if (!row || typeof row !== 'object') return;
      var id = String(row.uuid || row.release_uuid || row.id || row.tonegrid_release_id || '').trim().toLowerCase();
      if (id) releaseIds[id] = true;
      addName(row.artist || row.artist_name);
      addIsrc(row.isrc || row.ISRC);
      (Array.isArray(row.tracks) ? row.tracks : []).forEach(function (track) {
        addIsrc(track && (track.isrc || track.ISRC));
      });
    }
    if (me) {
      addName(me.artist || me.artist_name);
      var profile = me.profile || {};
      addName(profile.artist || profile.artist_name);
      (Array.isArray(profile.releases) ? profile.releases : []).forEach(addRelease);
      (Array.isArray(me.artists) ? me.artists : []).forEach(function (row) {
        addName(row && (row.name || row.artist || row.artist_name));
      });
    }
    var releases = catalog && Array.isArray(catalog.releases) ? catalog.releases : (Array.isArray(catalog) ? catalog : []);
    releases.forEach(addRelease);
    return { names: names, isrcs: isrcs, releaseIds: releaseIds };
  }

  function rowBelongs(row, scope) {
    if (!row || typeof row !== 'object') return false;
    var hasScope = scope && (Object.keys(scope.names).length || Object.keys(scope.isrcs).length || Object.keys(scope.releaseIds).length);
    if (!hasScope) return true;
    var isrc = normIsrc(row.isrc || row.ISRC);
    if (isrc && scope.isrcs[isrc]) return true;
    var artist = normName(row.artist || row.artist_name);
    if (artist && scope.names[artist]) return true;
    var id = String(row.release_uuid || row.uuid || '').trim().toLowerCase();
    if (id && scope.releaseIds[id]) return true;
    if (!isrc && !artist && !id) return true;
    return false;
  }

  function shareFromStreams(streams, total) {
    if (streams == null || total == null || total <= 0) return null;
    return streams / total;
  }

  function renderBars(hostSel, rows, nameKey) {
    var host = $(hostSel);
    if (!host) return;
    host.textContent = '';
    var list = rows || [];
    if (!list.length) {
      var empty = document.createElement('p');
      empty.className = 'hint';
      empty.textContent = NOT_REPORTED;
      host.appendChild(empty);
      return;
    }
    var max = 0;
    var total = 0;
    list.forEach(function (row) {
      var streams = reportedNumber(row.streams);
      if (streams == null) return;
      total += streams;
      if (streams > max) max = streams;
    });
    list.forEach(function (row, index) {
      var streams = reportedNumber(row.streams);
      var wrap = document.createElement('div');
      wrap.className = 'bar-row';
      var name = document.createElement('span');
      name.textContent = row[nameKey] || row.store || row.dsp || row.name || '-';
      var bar = document.createElement('div');
      bar.className = 'bar';
      var fill = document.createElement('i');
      fill.style.width = (max && streams != null ? Math.round((streams / max) * 100) : 0) + '%';
      fill.style.background = DSP_COLORS[index % DSP_COLORS.length];
      bar.appendChild(fill);
      var count = document.createElement('span');
      count.textContent = streamOrMissing(streams);
      var share = document.createElement('span');
      var shareValue = row.share != null ? row.share : shareFromStreams(streams, total);
      share.textContent = shareValue == null ? '' : shareText(shareValue);
      wrap.appendChild(name);
      wrap.appendChild(bar);
      wrap.appendChild(count);
      if (share.textContent) wrap.appendChild(share);
      host.appendChild(wrap);
    });
  }

  function renderLocations(rows) {
    var host = $('[data-analytics-territories]');
    if (!host) return;
    host.textContent = '';
    var list = rows || [];
    if (!list.length) {
      var empty = document.createElement('p');
      empty.className = 'hint';
      empty.textContent = NOT_REPORTED;
      host.appendChild(empty);
      return;
    }
    var total = 0;
    list.forEach(function (row) {
      var streams = reportedNumber(row.streams);
      if (streams != null) total += streams;
    });
    list.forEach(function (row) {
      var streams = reportedNumber(row.streams);
      var share = row.share != null ? row.share : shareFromStreams(streams, total);
      var line = document.createElement('div');
      line.className = 'loc';
      var name = document.createElement('span');
      name.textContent = row.country_name || row.territory || row.country || '-';
      var count = document.createElement('span');
      count.textContent = streamOrMissing(streams) + (share == null ? '' : ' · ' + shareText(share));
      line.appendChild(name);
      line.appendChild(count);
      host.appendChild(line);
    });
  }

  function fillTable(hostSel, headers, rows) {
    var host = $(hostSel);
    if (!host) return;
    host.textContent = '';
    if (!rows || !rows.length) {
      var empty = document.createElement('p');
      empty.className = 'hint';
      empty.textContent = NOT_REPORTED;
      host.appendChild(empty);
      return;
    }
    var table = document.createElement('table');
    table.className = 'stats-table';
    var thead = document.createElement('thead');
    var headRow = document.createElement('tr');
    headers.forEach(function (label) {
      var th = document.createElement('th');
      th.textContent = label;
      headRow.appendChild(th);
    });
    thead.appendChild(headRow);
    table.appendChild(thead);
    var tbody = document.createElement('tbody');
    rows.forEach(function (cells) {
      var tr = document.createElement('tr');
      cells.forEach(function (value) {
        var td = document.createElement('td');
        td.textContent = value;
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    host.appendChild(table);
  }

  function catalogLookup(catalog) {
    var byId = {};
    var releases = catalog && Array.isArray(catalog.releases) ? catalog.releases : [];
    releases.forEach(function (row) {
      var id = String((row && (row.uuid || row.release_uuid)) || '').trim().toLowerCase();
      if (id) byId[id] = row;
    });
    return byId;
  }

  function recordingRows(payload, scope, catalog) {
    var lookup = catalogLookup(catalog);
    var source = [];
    if (payload && Array.isArray(payload.tracks) && payload.tracks.length) source = payload.tracks;
    else if (payload && Array.isArray(payload.recordings) && payload.recordings.length) source = payload.recordings;
    else if (payload && Array.isArray(payload.releases)) source = payload.releases;
    var rows = [];
    source.forEach(function (row) {
      if (!rowBelongs(row, scope) && !(lookup[String(row.release_uuid || row.uuid || '').toLowerCase()])) return;
      var id = String(row.release_uuid || row.uuid || '').trim().toLowerCase();
      var cat = lookup[id] || {};
      var track = (Array.isArray(cat.tracks) && cat.tracks[0]) || {};
      rows.push([
        row.title || cat.title || 'Untitled',
        row.artist || row.artist_name || cat.artist || NOT_REPORTED,
        row.isrc || row.ISRC || track.isrc || cat.isrc || NOT_REPORTED,
        streamOrMissing(row.streams),
      ]);
    });
    if (!rows.length && catalog && Array.isArray(catalog.releases)) {
      catalog.releases.forEach(function (row) {
        if (!rowBelongs(row, scope) && scope && Object.keys(scope.releaseIds).length) return;
        var tracks = Array.isArray(row.tracks) && row.tracks.length ? row.tracks : [null];
        tracks.forEach(function (track) {
          rows.push([
            (track && track.title) || row.title || 'Untitled',
            row.artist || NOT_REPORTED,
            (track && (track.isrc || track.ISRC)) || row.isrc || NOT_REPORTED,
            NOT_REPORTED,
          ]);
        });
      });
    }
    return rows;
  }

  function windowValue(row, keys) {
    for (var i = 0; i < keys.length; i += 1) {
      if (row && row[keys[i]] != null && row[keys[i]] !== '') return row[keys[i]];
    }
    return null;
  }

  function windowRows(payload, scope) {
    var source = [];
    if (payload && Array.isArray(payload.releases)) source = payload.releases;
    var rows = [];
    var any = false;
    source.forEach(function (row) {
      if (!rowBelongs(row, scope)) return;
      var first7 = windowValue(row, ['first_7_streams', 'streams_first_7', 'first7_streams', 'first_7']);
      var first28 = windowValue(row, ['first_28_streams', 'streams_first_28', 'first28_streams', 'first_28']);
      if (first7 != null || first28 != null) any = true;
      rows.push([
        row.title || 'Untitled',
        streamOrMissing(first7),
        streamOrMissing(first28),
      ]);
    });
    return any ? rows : [];
  }

  function weeklyRows(payload) {
    var source = [];
    if (payload && Array.isArray(payload.weekly) && payload.weekly.length) source = payload.weekly;
    else source = [];
    return source.map(function (row) {
      return {
        label: row.week || row.week_start || row.label || row.date || '',
        streams: reportedNumber(row.streams_all_stores != null ? row.streams_all_stores : row.streams),
      };
    }).filter(function (row) { return row.label; });
  }

  function latestWeekly(payload) {
    var weekly = payload && Array.isArray(payload.weekly) ? payload.weekly : [];
    if (weekly.length) return weekly[0];
    if (payload && payload.engagement && typeof payload.engagement === 'object') return payload.engagement;
    if (payload && payload.artist_weekly && typeof payload.artist_weekly === 'object') return payload.artist_weekly;
    return null;
  }

  function paintFreshness(payload) {
    var stamp = payload && (payload.last_synced_at || (payload.summary && payload.summary.last_synced_at));
    setText('[data-stats-freshness]', stamp ? ('Updated nightly. Last update ' + String(stamp).slice(0, 10) + '.') : 'Updated nightly');
  }

  function paintNightly(payload, scope, catalog) {
    var data = payload || {};
    var week = latestWeekly(data);
    setText('[data-metric="curated"]', week && week.curated_share != null ? shareText(week.curated_share) : NOT_REPORTED);
    setText('[data-metric="mobile"]', week && week.mobile_share != null ? shareText(week.mobile_share) : NOT_REPORTED);
    setText('[data-metric="played-90"]', week && week.played_90s_share != null ? shareText(week.played_90s_share) : NOT_REPORTED);
    var momentum = data.momentum != null ? data.momentum : (data.roster_momentum != null ? data.roster_momentum : (data.summary && data.summary.momentum));
    setText('[data-metric="momentum"]', momentum == null || momentum === '' ? NOT_REPORTED : String(momentum));
    fillTable('[data-stats-recordings]', ['Title', 'Artist', 'ISRC', 'Streams'], recordingRows(data, scope, catalog));
    fillTable('[data-stats-windows]', ['Release', 'First 7 days', 'First 28 days'], windowRows(data, scope));
    var weeklyHost = $('[data-stats-weekly]');
    if (weeklyHost) {
      weeklyHost.textContent = '';
      var weeks = weeklyRows(data);
      if (!weeks.length) {
        var empty = document.createElement('p');
        empty.className = 'hint';
        empty.textContent = NOT_REPORTED;
        weeklyHost.appendChild(empty);
      } else {
        weeks.forEach(function (row) {
          var line = document.createElement('div');
          line.className = 'loc';
          var name = document.createElement('span');
          name.textContent = row.label;
          var count = document.createElement('span');
          count.textContent = streamOrMissing(row.streams);
          line.appendChild(name);
          line.appendChild(count);
          weeklyHost.appendChild(line);
        });
      }
    }
    paintFreshness(data);
  }

  function renderChart(series) {
    var panel = $('[data-analytics-chart]');
    var bars = $('[data-analytics-chart-bars]');
    var labels = $('[data-analytics-chart-labels]');
    if (!panel || !bars || !labels) return;
    if (!series || !series.length) {
      panel.hidden = true;
      bars.textContent = '';
      labels.textContent = '';
      return;
    }
    panel.hidden = false;
    bars.textContent = '';
    labels.textContent = '';
    var max = 0;
    series.forEach(function (row) {
      var value = toNumber(row.revenue_usd != null ? row.revenue_usd : row.streams);
      if (value > max) max = value;
    });
    series.forEach(function (row) {
      var value = toNumber(row.revenue_usd != null ? row.revenue_usd : row.streams);
      var bar = document.createElement('b');
      bar.style.height = (max ? Math.max(4, Math.round((value / max) * 100)) : 4) + '%';
      if (!value) bar.className = 'zero';
      bars.appendChild(bar);
      var label = document.createElement('span');
      label.textContent = row.label;
      labels.appendChild(label);
    });
  }

  function storage() {
    try {
      return global.localStorage || null;
    } catch (err) {
      return null;
    }
  }

  function emptyClaims() {
    var out = {};
    STORE_IDS.forEach(function (id) { out[id] = false; });
    return out;
  }

  function readClaimed() {
    var next = emptyClaims();
    var store = storage();
    if (!store) return next;
    try {
      var raw = store.getItem(CLAIM_KEY);
      var parsed = raw ? JSON.parse(raw) : null;
      if (!parsed || typeof parsed !== 'object') return next;
      STORE_IDS.forEach(function (id) {
        next[id] = parsed[id] === true;
      });
    } catch (err) {}
    return next;
  }

  function writeClaimed(map) {
    var store = storage();
    var next = emptyClaims();
    STORE_IDS.forEach(function (id) {
      next[id] = Boolean(map && map[id]);
    });
    if (store) {
      try { store.setItem(CLAIM_KEY, JSON.stringify(next)); } catch (err) {}
    }
    return next;
  }

  function claimedCount(map) {
    var n = 0;
    STORE_IDS.forEach(function (id) {
      if (map && map[id]) n += 1;
    });
    return n;
  }

  function claimProgressText(map) {
    return claimedCount(map || readClaimed()) + ' of ' + STORE_IDS.length + ' claimed';
  }

  function paintClaims() {
    var claimed = readClaimed();
    $all('[data-stats-claimed]').forEach(function (input) {
      var id = input.getAttribute && input.getAttribute('data-stats-claimed');
      if (!id) return;
      input.checked = Boolean(claimed[id]);
    });
    setText('[data-stats-claim-progress]', claimProgressText(claimed));
  }

  function bindClaims() {
    $all('[data-stats-claimed]').forEach(function (input) {
      if (!input || input._statsBound) return;
      input._statsBound = true;
      if (input.addEventListener) {
        input.addEventListener('change', function () {
          var claimed = readClaimed();
          var id = input.getAttribute && input.getAttribute('data-stats-claimed');
          if (!id) return;
          claimed[id] = Boolean(input.checked);
          writeClaimed(claimed);
          setText('[data-stats-claim-progress]', claimProgressText(claimed));
        });
      }
    });
    paintClaims();
  }

  function trackIdFrom(value) {
    var raw = String(value == null ? '' : value).trim();
    if (!raw) return '';
    var match = raw.match(TRACK_URL_RE);
    return match ? match[1] : '';
  }

  function walkTrackUrls(node, title, found, seen) {
    if (node == null) return;
    if (typeof node === 'string') {
      var id = trackIdFrom(node);
      if (!id || seen[id]) return;
      seen[id] = true;
      found.push({
        id: id,
        title: title || 'Song',
        url: 'https://open.spotify.com/track/' + id,
        embed: 'https://open.spotify.com/embed/track/' + id,
      });
      return;
    }
    if (Array.isArray(node)) {
      node.forEach(function (item) { walkTrackUrls(item, title, found, seen); });
      return;
    }
    if (typeof node !== 'object') return;
    var nextTitle = String(node.title || node.name || title || '').trim() || title;
    Object.keys(node).forEach(function (key) {
      walkTrackUrls(node[key], nextTitle, found, seen);
    });
  }

  function collectSpotifyTracks(payload) {
    var found = [];
    var seen = {};
    walkTrackUrls(payload, '', found, seen);
    return found;
  }

  function renderSongs(payload) {
    var section = $('[data-stats-songs]');
    var host = $('[data-stats-song-list]');
    if (!section || !host) return;
    host.textContent = '';
    var tracks = collectSpotifyTracks(payload);
    if (!tracks.length) {
      section.hidden = true;
      return;
    }
    section.hidden = false;
    tracks.forEach(function (track) {
      var card = document.createElement('article');
      card.className = 'stats-song-card';
      var title = document.createElement('h3');
      title.textContent = track.title || 'Song';
      var frame = document.createElement('iframe');
      frame.className = 'stats-song-embed';
      frame.setAttribute('title', (track.title || 'Song') + ' on Spotify');
      frame.setAttribute('loading', 'lazy');
      frame.setAttribute('allow', 'encrypted-media; clipboard-write; fullscreen; picture-in-picture');
      frame.setAttribute('src', track.embed);
      card.appendChild(title);
      card.appendChild(frame);
      host.appendChild(card);
    });
  }

  function allStoresEnabled() {
    if (SHOW_ALL_STORES_IN_ONE_VIEW) return true;
    var flags = global.PlaigroundStatsFlags;
    return Boolean(flags && flags.allStoresInOneView);
  }

  function applyAllStoresFlag() {
    var section = $('[data-stats-all-stores]');
    if (!section) return;
    section.hidden = !allStoresEnabled();
  }

  var lastScope = artistScope(null, null);
  var lastCatalog = null;

  function storeRows(payload) {
    if (payload && Array.isArray(payload.stores) && payload.stores.length) return payload.stores;
    return (payload && payload.dsps) || [];
  }

  function marketRows(payload) {
    if (payload && Array.isArray(payload.markets) && payload.markets.length) return payload.markets;
    return (payload && payload.territories) || [];
  }

  function render(data, scope, catalog) {
    var payload = data || {};
    var paid = hasPaidAnalytics();
    var useScope = scope || lastScope;
    var useCatalog = catalog || lastCatalog;
    applyLock(!paid);
    renderMetrics(payload);
    renderBars('[data-analytics-dsps]', paid ? storeRows(payload) : [], 'dsp');
    renderLocations(paid ? marketRows(payload) : []);
    renderChart(payload.series || []);
    var empty = isEmptyCatalog(payload);
    setHidden('[data-analytics-empty]', !empty);
    if (empty) setText('[data-analytics-empty]', emptyMessage());
    paintNightly(payload, useScope, useCatalog);
    renderSongs(payload);
    applyAllStoresFlag();
  }

  function setStatus(text) {
    setText('[data-analytics-status]', text || '');
    setHidden('[data-analytics-status]', !text);
  }

  function loadAccount() {
    if (global.PlaigroundMembership && typeof global.PlaigroundMembership.whenReady === 'function') {
      return global.PlaigroundMembership.whenReady().then(function (result) {
        return (result && result.data) || null;
      });
    }
    return Promise.resolve(null);
  }

  function emptyPayload() {
    return { reported: false, summary: { total_streams: null, total_revenue_usd: null }, dsps: [], territories: [], series: [] };
  }

  function fetchJson(url) {
    return fetch(url, { credentials: 'same-origin', headers: { Accept: 'application/json' } })
      .then(function (response) {
        return response.json().then(function (body) {
          return { ok: response.ok, status: response.status, data: body || {} };
        }).catch(function () {
          return { ok: false, status: response.status, data: {} };
        });
      })
      .catch(function () {
        return { ok: false, status: 0, data: {} };
      });
  }

  function songSources(analytics, me, catalog) {
    return {
      analytics: analytics || {},
      account: me || {},
      catalog: catalog || {},
    };
  }

  function load() {
    if (!$('[data-analytics-metrics]')) return;
    bindClaims();
    applyAllStoresFlag();
    setStatus('Loading catalog…');
    fetchJson(ANALYTICS_URL)
      .then(function (result) {
        return loadAccount().then(function (me) {
          return fetchJson(RELEASES_URL).then(function (catalog) {
            return { result: result, me: me, catalog: catalog };
          });
        });
      })
      .then(function (pack) {
        var result = pack.result;
        var me = pack.me;
        var catalog = pack.catalog && pack.catalog.ok ? pack.catalog.data : {};
        var known = me && me.profile && Array.isArray(me.profile.releases) && me.profile.releases.length;
        var hasLive = typeof PlaigroundReleaseStatus !== 'undefined' && PlaigroundReleaseStatus.accountHasLive(me);
        var hideStats = Boolean(known && !hasLive);
        if (result.status === 401) {
          var playsApi = global.PlaigroundMembership;
          var playsSignedIn = Boolean(me && (me.email || me.plan))
            || (playsApi && typeof playsApi.isConfirmedLoggedOut === 'function' && !playsApi.isConfirmedLoggedOut())
            || (playsApi && typeof playsApi.hasLiveSession === 'function' && playsApi.hasLiveSession())
            || (playsApi && typeof playsApi.isSignedIn === 'function' && playsApi.isSignedIn());
          setStatus(playsSignedIn ? '' : 'Sign in to see your plays.');
          render(emptyPayload());
          renderSongs(songSources(emptyPayload(), me, catalog));
          return;
        }
        if (result.status === 503 || result.data.configured === false) {
          setStatus(result.data && result.data.error === 'Accounts are not configured.'
            ? 'Accounts are not configured.'
            : 'Catalog sync is not configured yet.');
          render(emptyPayload());
          renderSongs(songSources(emptyPayload(), me, catalog));
          return;
        }
        if (!result.ok) {
          setStatus(result.data.error || 'Could not load analytics.');
          render(emptyPayload());
          renderSongs(songSources(emptyPayload(), me, catalog));
          return;
        }
        var payload = hideStats ? emptyPayload() : result.data;
        lastCatalog = catalog;
        lastScope = artistScope(me, catalog);
        render(payload, lastScope, catalog);
        renderSongs(songSources(payload, me, catalog));
        if (result.data.errors) {
          setStatus('Some store analytics could not be loaded.');
        } else {
          setStatus('');
        }
      })
      .catch(function () {
        setStatus('Could not reach catalog.');
        render({ summary: {}, dsps: [], territories: [], series: [] });
      });
  }

  global.PlaigroundAnalytics = {
    render: render,
    isEmptyCatalog: isEmptyCatalog,
    collectSpotifyTracks: collectSpotifyTracks,
    renderSongs: renderSongs,
    readClaimed: readClaimed,
    writeClaimed: writeClaimed,
    claimProgressText: claimProgressText,
    bindClaims: bindClaims,
    paintClaims: paintClaims,
    applyAllStoresFlag: applyAllStoresFlag,
    artistScope: artistScope,
    rowBelongs: rowBelongs,
    recordingRows: recordingRows,
    SHOW_ALL_STORES_IN_ONE_VIEW: SHOW_ALL_STORES_IN_ONE_VIEW,
    CLAIM_KEY: CLAIM_KEY,
  };

  load();
})(window);
