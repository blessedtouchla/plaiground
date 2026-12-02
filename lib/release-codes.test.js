'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const codes = require('./release-codes');

const live = {
  upc: '194399123456',
  tracks: [
    { title: 'Dolly', isrc: 'USRC17607839' },
    { title: 'Moon', isrc: '' },
  ],
};
const parsed = codes.codesFor(live, { upc: 'should-not-win' });
assert.strictEqual(parsed.upc, '194399123456');
assert.strictEqual(parsed.tracks.length, 2);
assert.strictEqual(parsed.tracks[0].isrc, 'USRC17607839');
assert.strictEqual(parsed.tracks[1].title, 'Moon');
assert.strictEqual(parsed.tracks[1].isrc, '');

const pending = codes.codesFor({ title: 'Draft' }, { upc: '012345678905' });
assert.strictEqual(pending.upc, '012345678905', 'stored UPC fills in when the live row has none');
assert.strictEqual(pending.tracks.length, 1);
assert.strictEqual(pending.tracks[0].isrc, '');
assert.strictEqual(codes.PENDING, 'Pending');

const releaseLevel = codes.codesFor({ isrc: 'USRC17607840' }, null);
assert.strictEqual(releaseLevel.tracks[0].isrc, 'USRC17607840');
assert.strictEqual(releaseLevel.tracks[0].title, '');

const artists = fs.readFileSync(path.join(__dirname, '..', 'artists.js'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, '..', 'artists.html'), 'utf8');
const css = fs.readFileSync(path.join(__dirname, '..', 'rights-info.css'), 'utf8');
assert.ok(artists.includes('data-release-codes'));
assert.ok(artists.includes('Assigned after delivery.'));
assert.ok(css.includes('@media (min-width: 1280px)'));
assert.ok(css.includes('grid-template-columns: 1fr'));
assert.ok(!/\u2014/.test(artists + html + css));
assert.ok(!/Suno/i.test(artists + html + css));
assert.ok(!/ToneGrid|Tonegrid/.test(html.replace(/<script\b[\s\S]*?<\/script>/gi, '')));

console.log('release-codes tests passed');
