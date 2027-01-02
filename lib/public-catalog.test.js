'use strict';

const assert = require('assert');
const {
  PUBLIC_FIELDS,
  assertPublicShape,
  catalogFromUsers,
  publicRelease,
} = require('./public-catalog');

const delivered = {
  title: 'Night Drive',
  artist: 'Ada Night',
  tonegrid_status: 'approved',
  delivered_at: '2026-09-08T16:10:57Z',
  release_date: '2026-09-13',
  artwork_url: 'https://cdn.example/night-drive.jpg',
  links: [{ label: 'Spotify', url: 'https://open.spotify.com/track/abc' }],
  email: 'hidden@example.com',
  user_id: 'secret',
};

const pub = publicRelease(delivered, 'Fallback');
assert.ok(pub);
assert.deepStrictEqual(Object.keys(pub), PUBLIC_FIELDS);
assert.ok(assertPublicShape(pub));
assert.strictEqual(pub.cover_url, 'https://cdn.example/night-drive.jpg');
assert.strictEqual(pub.store_links[0].url, 'https://open.spotify.com/track/abc');
assert.ok(!JSON.stringify(pub).includes('hidden@example.com'));
assert.ok(!JSON.stringify(pub).includes('secret'));

assert.strictEqual(publicRelease(Object.assign({}, delivered, { delivered_at: '' }), 'Ada'), null);
assert.strictEqual(publicRelease(Object.assign({}, delivered, { tonegrid_status: 'pending' }), 'Ada'), null);

const privateCover = publicRelease(Object.assign({}, delivered, {
  artwork_url: 'https://bucket.r2.cloudflarestorage.com/covers/abc/art.jpg?X-Amz-Signature=1',
}), 'Ada');
assert.strictEqual(privateCover.cover_url, '');

const rows = catalogFromUsers([{
  email: 'ada@example.com',
  artist_name: 'Ada Night',
  profile: { releases: [delivered, { title: 'Draft', tonegrid_status: 'draft' }] },
}]);
assert.strictEqual(rows.length, 1);
assert.strictEqual(rows[0].title, 'Night Drive');

console.log('public-catalog.test.js ok');
