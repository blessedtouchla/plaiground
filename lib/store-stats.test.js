'use strict';

const assert = require('assert');
const stats = require('./store-stats');

assert.strictEqual(stats.streamText({ reported: false, summary: { total_streams: 0 } }, 0), 'Not reported yet');
assert.strictEqual(stats.streamText({ errors: { releases: 'missing' }, summary: { total_streams: 0 } }, 0), 'Not reported yet');
assert.strictEqual(stats.streamText({ reported: true, summary: { total_streams: 12 } }, 12), '12');
assert.strictEqual(stats.moneyText({ reported: false, summary: { total_revenue_usd: 0 } }, 0), 'Not reported yet');
assert.strictEqual(stats.liveLabel(1), 'Live on 1 store');
assert.strictEqual(stats.liveLabel(3), 'Live on 3 stores');
assert.ok(stats.publicPlayText({ checked_at: '2026-12-22T00:00:00.000Z', public_stats: { spotify_plays: 2699 } }).indexOf('2,699 public plays') !== -1);
assert.strictEqual(stats.publicPlayText({ public_stats: { spotify_plays: null } }), '');
console.log('lib/store-stats.test.js ok');
