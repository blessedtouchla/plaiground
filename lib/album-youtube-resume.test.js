'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function read(rel) {
  return fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
}

function storage() {
  const data = Object.create(null);
  return {
    getItem(key) { return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null; },
    setItem(key, value) { data[key] = String(value); },
    removeItem(key) { delete data[key]; },
  };
}

function el(opts) {
  opts = opts || {};
  const node = {
    id: opts.id || '',
    value: opts.value != null ? opts.value : '',
    hidden: Boolean(opts.hidden),
    textContent: opts.textContent || '',
    attrs: {},
    listeners: {},
    classList: { toggle() {}, add() {}, contains() { return false; } },
    setAttribute(name, value) { this.attrs[name] = String(value); },
    getAttribute(name) { return this.attrs[name] == null ? null : this.attrs[name]; },
    addEventListener(type, fn) { this.listeners[type] = fn; },
    querySelector() { return null; },
    querySelectorAll() { return []; },
  };
  return node;
}

function loadAlbumCredits(opts) {
  opts = opts || {};
  const title = el({ id: 'tg-title', value: opts.title || '' });
  const mode = el({ id: 'tg-artist-mode', value: 'choose' });
  const note = el({ hidden: true });
  const label = el({ textContent: 'A saved album is on this device.' });
  const trackList = el();
  const count = el({ id: 'tg-album-count' });
  const byId = {
    'tg-artist-mode': mode,
    'tg-title': title,
    'tg-album-count': count,
    'tg-label': el({ id: 'tg-label' }),
    'tg-copyright-owner': el({ id: 'tg-copyright-owner' }),
    'tg-phonogram-owner': el({ id: 'tg-phonogram-owner' }),
    'tg-copyright-year': el({ id: 'tg-copyright-year' }),
    'tg-legal-first': el({ id: 'tg-legal-first' }),
    'tg-legal-last': el({ id: 'tg-legal-last' }),
    'tg-featured': el({ id: 'tg-featured' }),
    'tg-lyrics': el({ id: 'tg-lyrics' }),
    'tg-artist': el({ id: 'tg-artist' }),
    'tg-artist-new': el({ id: 'tg-artist-new' }),
    'tg-genre': el({ id: 'tg-genre' }),
    'tg-language': el({ id: 'tg-language' }),
    'tg-price': el({ id: 'tg-price' }),
    'tg-artist-select': el({ id: 'tg-artist-select' }),
  };
  const local = storage();
  const session = storage();
  if (opts.draft) local.setItem('plaiground.store.draft', JSON.stringify(opts.draft));
  if (opts.parked) local.setItem('plaiground.store.parked_album', JSON.stringify(opts.parked));
  let deletedHold = false;
  const context = {
    document: {
      readyState: 'complete',
      getElementById(id) { return byId[id] || null; },
      querySelector(sel) {
        if (sel === '[data-resume-draft]') return note;
        if (sel === '[data-resume-draft-title]') return label;
        if (sel === '[data-track-list]') return trackList;
        if (sel === '[data-art-meta]') return el();
        return null;
      },
      querySelectorAll() { return []; },
      addEventListener() {},
    },
    localStorage: local,
    sessionStorage: session,
    location: { href: 'upload.html?type=album', search: '?type=album' },
    indexedDB: {
      deleteDatabase() { deletedHold = true; },
    },
    PlaigroundMembership: {
      account() { return { profile: { artists: [] } }; },
      whenReady() { return Promise.resolve(); },
    },
  };
  context.globalThis = context;
  vm.runInNewContext(read('lib/release-credits.js'), context);
  vm.runInNewContext(read('lib/upload-credits.js'), context);
  context.PlaigroundUploadCredits.bind(context.document);
  return { context, title, note, label, local, session, deletedHold: function () { return deletedHold; } };
}

function run() {
  const storeClient = read('store-client.js');
  const reviewHtml = read('review.html');
  const uploadHtml = read('upload.html');

  assert.ok(storeClient.includes("method: 'PUT'"), 'submit replaces the store selection instead of only adding stores');
  assert.ok(storeClient.includes("/dsps"), 'submit writes the chosen stores before the store submit call');
  assert.ok(storeClient.includes('replaceReleaseStores'), 'AI submit replaces leftover YouTube on the release');
  assert.ok(storeClient.includes('storesForAiSubmit'), 'AI submit drops every YouTube slug');
  assert.ok(storeClient.includes('resumeParkedAlbum'), 'Resume draft restores the parked album');
  assert.ok(storeClient.includes('ensureAlbumTracks'), 'Resume draft rebuilds album track rows');
  assert.ok(storeClient.includes('restoreAlbumTrackFiles'), 'Resume draft restores held album audio');
  assert.ok(storeClient.includes('paintRestoredCover'), 'Resume draft restores the held cover');
  assert.ok(reviewHtml.includes('data-ai-youtube-note'), 'Review tells the artist YouTube stays off for AI');
  assert.ok(uploadHtml.includes('data-resume-draft-go'), 'Album upload still has Resume draft');
  assert.ok(!/ToneGrid|TooLost|Suno|DistroKid/.test(reviewHtml.match(/data-ai-youtube-note[\s\S]*?<\/p>/)[0]));

  const parked = loadAlbumCredits({
    draft: {
      type: 'album',
      title: 'Amber Apartment',
      name: 'papaya tapes',
      artwork_name: 'amber.jpg',
      album_count: 20,
      tracks: Array.from({ length: 20 }, function (_, i) {
        return { title: 'Track ' + (i + 1), audio_name: 'track-' + (i + 1) + '.wav' };
      }),
    },
  });
  assert.strictEqual(parked.note.hidden, false, 'album entry shows the saved-album banner');
  assert.ok(/Amber Apartment/.test(parked.label.textContent), 'banner names the saved album');
  assert.strictEqual(parked.title.value, '', 'album entry blanks the working form');
  assert.strictEqual(parked.deletedHold(), false, 'parking an album must keep held cover and track audio');
  const parkedDraft = JSON.parse(parked.local.getItem('plaiground.store.parked_album') || '{}');
  assert.strictEqual(parkedDraft.title, 'Amber Apartment');
  assert.strictEqual(parkedDraft.tracks.length, 20);

  const reload = loadAlbumCredits({
    parked: parkedDraft,
  });
  assert.strictEqual(reload.note.hidden, false, 'reload still offers Resume draft from the parked album');
  const restored = reload.context.PlaigroundUploadCredits.restoreParkedAlbumDraft();
  assert.strictEqual(restored.title, 'Amber Apartment');
  assert.strictEqual(restored.name, 'papaya tapes');
  assert.strictEqual(restored.tracks.length, 20);
  assert.strictEqual(JSON.parse(reload.local.getItem('plaiground.store.draft')).title, 'Amber Apartment');
  assert.notStrictEqual(reload.session.getItem('plaiground.upload.blank'), '1');

  console.log('lib/album-youtube-resume.test.js ok');
}

run();
