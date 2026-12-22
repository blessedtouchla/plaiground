'use strict';

/**
 * Client helpers for public store stats and "Not reported yet" copy.
 * Never invents a zero when a store has not sent a number.
 */

var NOT_REPORTED = 'Not reported yet';

function trim(value) {
  return String(value == null ? '' : value).trim();
}

function analyticsReported(analytics) {
  if (!analytics || typeof analytics !== 'object') return false;
  if (analytics.reported === false) return false;
  if (analytics.errors && analytics.errors.releases) return false;
  return true;
}

function hasNumber(value) {
  if (value == null || value === '') return false;
  var n = Number(String(value).replace(/[$,]/g, '').trim());
  return Number.isFinite(n);
}

function formatChecked(iso) {
  var raw = trim(iso);
  if (!raw) return '';
  var d = new Date(raw);
  if (isNaN(d.getTime())) return raw.slice(0, 10);
  var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return months[d.getUTCMonth()] + ' ' + d.getUTCDate() + ', ' + d.getUTCFullYear();
}

function streamText(analytics, scopedStreams) {
  if (!analyticsReported(analytics)) return NOT_REPORTED;
  if (hasNumber(scopedStreams)) return Number(scopedStreams).toLocaleString('en-US');
  var summary = analytics.summary || {};
  if (hasNumber(summary.total_streams)) return Number(summary.total_streams).toLocaleString('en-US');
  return NOT_REPORTED;
}

function moneyText(analytics, scopedRevenue) {
  if (!analyticsReported(analytics)) return NOT_REPORTED;
  var value = scopedRevenue;
  if (!hasNumber(value)) value = analytics.summary && analytics.summary.total_revenue_usd;
  if (!hasNumber(value)) return NOT_REPORTED;
  return '$' + Number(value).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function publicPlayText(lookup) {
  var plays = lookup && lookup.public_stats && lookup.public_stats.spotify_plays;
  if (!hasNumber(plays)) return '';
  var checked = formatChecked(lookup.checked_at);
  return Number(plays).toLocaleString('en-US') + ' public plays' + (checked ? (', checked ' + checked) : '');
}

function liveStoresFromLookup(lookup) {
  return ((lookup && lookup.stores) || []).filter(function (row) {
    return row && row.live && row.url;
  });
}

function liveStoresFromDeliveries(release) {
  var api = (typeof PlaigroundLivePlayer !== 'undefined' && PlaigroundLivePlayer)
    || (typeof globalThis !== 'undefined' && globalThis.PlaigroundLivePlayer)
    || null;
  if (!api || typeof api.linksFrom !== 'function') return [];
  var live = api.isLiveStatus && api.isLiveStatus(release && (release.status || release.tonegrid_status));
  if (!live) return [];
  return (api.linksFrom(release) || []).map(function (link) {
    return { dsp: link.dsp, name: link.name, url: link.open, live: true };
  }).filter(function (row) { return row.url; });
}

function liveLabel(count) {
  var n = Number(count) || 0;
  if (n === 1) return 'Live on 1 store';
  return 'Live on ' + n + ' stores';
}

function paintBadges(host, stores) {
  if (!host) return;
  host.textContent = '';
  (stores || []).forEach(function (row) {
    if (!row || !row.url) return;
    var a = document.createElement('a');
    a.className = 'store-badge';
    a.href = row.url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = row.name || 'Store';
    a.setAttribute('data-store-badge', row.dsp || '');
    if (host.appendChild) host.appendChild(a);
  });
}

var api = {
  NOT_REPORTED: NOT_REPORTED,
  analyticsReported: analyticsReported,
  formatChecked: formatChecked,
  liveLabel: liveLabel,
  liveStoresFromDeliveries: liveStoresFromDeliveries,
  liveStoresFromLookup: liveStoresFromLookup,
  moneyText: moneyText,
  paintBadges: paintBadges,
  publicPlayText: publicPlayText,
  streamText: streamText,
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = api;
}
if (typeof globalThis !== 'undefined') {
  globalThis.PlaigroundStoreStats = api;
}
