// UPC (one per release) and ISRC (one per track) for the artist profile.
// Live distributor rows win. Stored release UPC is the fallback.
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.PlaigroundReleaseCodes = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  var PENDING = 'Pending';

  function first() {
    var i;
    for (i = 0; i < arguments.length; i += 1) {
      var value = arguments[i];
      if (value == null) continue;
      var text = String(value).trim();
      if (!text) continue;
      if (text.toLowerCase() === 'null' || text.toLowerCase() === 'undefined') continue;
      return text;
    }
    return '';
  }

  function codesFor(live, stored) {
    var row = live && typeof live === 'object' ? live : {};
    var saved = stored && typeof stored === 'object' ? stored : {};
    var ids = row.identifiers && typeof row.identifiers === 'object' ? row.identifiers : {};
    var upc = first(row.upc, row.UPC, row.barcode, row.ean, ids.upc, ids.barcode, ids.ean, saved.upc, saved.UPC);
    var tracks = [];
    var list = Array.isArray(row.tracks) ? row.tracks : [];
    list.forEach(function (track, index) {
      if (!track || typeof track !== 'object') return;
      tracks.push({
        title: first(track.title) || ('Track ' + (index + 1)),
        isrc: first(track.isrc, track.ISRC),
      });
    });
    if (!tracks.length) {
      tracks.push({ title: '', isrc: first(row.isrc, row.ISRC, saved.isrc, saved.ISRC) });
    }
    return { upc: upc, tracks: tracks };
  }

  return { PENDING: PENDING, codesFor: codesFor };
});
