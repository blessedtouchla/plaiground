/**
 * Submit-page legal names and import note.
 * Save draft is cancelled. Does not hop, attach, mint, or remap Continue send.
 */
(function (root) {
  var credits = root.PlaigroundReleaseCredits || null;
  var draftFiles = root.PlaigroundUploadDraftFiles || null;

  function $(sel, doc) {
    doc = doc || root.document;
    return doc ? doc.querySelector(sel) : null;
  }

  function val(id, doc) {
    var el = (doc || root.document) && (doc || root.document).getElementById(id);
    return el ? String(el.value || '').trim() : '';
  }

  function fillVal(id, value, doc) {
    var el = (doc || root.document) && (doc || root.document).getElementById(id);
    if (!el) return;
    el.value = value == null ? '' : String(value);
  }

  function roster() {
    var me = root.PlaigroundMembership && typeof root.PlaigroundMembership.account === 'function'
      ? root.PlaigroundMembership.account()
      : null;
    var list = me && me.profile && Array.isArray(me.profile.artists) ? me.profile.artists : [];
    return list;
  }

  function selectedArtist() {
    var pick = val('tg-artist-select');
    var name = val('tg-artist') || val('tg-artist-new');
    var found = null;
    roster().forEach(function (row) {
      if (!row) return;
      if (row.id === pick || row.artist_id === pick || row.name === pick || row.name === name) found = row;
    });
    return found;
  }

  function modeOf() {
    return val('tg-artist-mode') || 'choose';
  }

  function legalInputs(doc) {
    doc = doc || root.document;
    if (modeOf() === 'create') {
      return {
        first: val('tg-legal-first-create', doc),
        last: val('tg-legal-last-create', doc),
      };
    }
    return {
      first: val('tg-legal-first', doc),
      last: val('tg-legal-last', doc),
    };
  }

  function clearWrapLegal(doc) {
    fillVal('tg-legal-first', '', doc);
    fillVal('tg-legal-last', '', doc);
  }

  function songwriterName(doc) {
    var legal = legalInputs(doc);
    var fromLegal = [legal.first, legal.last].filter(Boolean).join(' ');
    if (fromLegal) return fromLegal;
    if (modeOf() === 'create') return val('tg-artist-new', doc);
    var artist = selectedArtist();
    if (artist && artist.name) return String(artist.name).trim();
    var stage = val('tg-artist', doc) || val('tg-artist-new', doc);
    if (stage) return stage;
    var me = root.PlaigroundMembership && typeof root.PlaigroundMembership.account === 'function'
      ? root.PlaigroundMembership.account()
      : null;
    var accountName = me && (me.name || me.display_name || (me.profile && (me.profile.name || me.profile.artist_name)));
    if (accountName) return String(accountName).trim();
    var draft = credits && credits.readDraft ? credits.readDraft(root) : {};
    return String((draft && (draft.name || draft.artist_name || draft.performer)) || '').trim();
  }

  function defaultCopyrightYear(doc) {
    var draft = credits && credits.readDraft ? credits.readDraft(root) : {};
    var raw = String((draft && (draft.copyright_year || draft.release_date)) || '').trim();
    var match = raw.match(/^(\d{4})/);
    if (match) return match[1];
    return String((root.Date ? new root.Date() : new Date()).getFullYear());
  }

  function fillIfEmpty(id, value, doc) {
    var el = (doc || root.document) && (doc || root.document).getElementById(id);
    if (!el) return;
    if (String(el.value || '').trim()) return;
    if (value == null || value === '') return;
    el.value = String(value);
  }

  function syncAutoCredit(id, name, doc) {
    var el = (doc || root.document) && (doc || root.document).getElementById(id);
    if (!el) return;
    var cur = String(el.value || '').trim();
    var prev = el.getAttribute ? el.getAttribute('data-auto-credit') : '';
    if (!cur || (prev != null && cur === prev)) {
      el.value = name || '';
      if (el.setAttribute) el.setAttribute('data-auto-credit', name || '');
    }
  }

  function restoreCredits(doc) {
    var draft = credits && credits.readDraft ? credits.readDraft(root) : {};
    var label = String((draft && draft.label) || '').trim();
    if (label && label !== 'PLAIGROUND') fillVal('tg-label', label, doc);
    else fillVal('tg-label', 'PLAIGROUND', doc);
    var cOwner = String((draft && draft.copyright_holder) || '').trim();
    var pOwner = String((draft && draft.master_owner) || '').trim();
    if (cOwner && cOwner !== 'PLAIGROUND') fillVal('tg-copyright-owner', cOwner, doc);
    if (pOwner && pOwner !== 'PLAIGROUND') fillVal('tg-phonogram-owner', pOwner, doc);
    var year = String((draft && draft.copyright_year) || '').trim();
    if (year) fillVal('tg-copyright-year', year, doc);
  }

  function paintCredits(doc) {
    var name = songwriterName(doc);
    syncAutoCredit('tg-copyright-owner', name, doc);
    syncAutoCredit('tg-phonogram-owner', name, doc);
    fillIfEmpty('tg-copyright-year', defaultCopyrightYear(doc), doc);
  }

  function persistCredits(doc) {
    if (!credits) return;
    credits.writeDraft({
      label: val('tg-label', doc),
      copyright_holder: val('tg-copyright-owner', doc),
      master_owner: val('tg-phonogram-owner', doc),
      copyright_year: val('tg-copyright-year', doc),
    }, root);
  }

  function artistSavedLegal(artist) {
    var fromArtist = credits && credits.artistLegal ? credits.artistLegal(artist) : { first: '', last: '' };
    return {
      first: fromArtist && fromArtist.first ? fromArtist.first : '',
      last: fromArtist && fromArtist.last ? fromArtist.last : '',
    };
  }

  function prefillLegal(doc) {
    var mode = modeOf();
    if (mode === 'create' || mode === 'link') {
      clearWrapLegal(doc);
      return;
    }
    var artist = selectedArtist();
    var legal = artistSavedLegal(artist);
    fillIfEmpty('tg-legal-first', legal.first, doc);
    fillIfEmpty('tg-legal-last', legal.last, doc);
  }

  function hasLegalInputs(doc) {
    doc = doc || root.document;
    if (modeOf() === 'create') {
      return Boolean(doc && (doc.getElementById('tg-legal-first-create') || doc.getElementById('tg-legal-last-create')));
    }
    return Boolean(doc && (doc.getElementById('tg-legal-first') || doc.getElementById('tg-legal-last')));
  }

  function persistLegal(doc) {
    if (!credits) return;
    var legal = legalInputs(doc);
    var artist = selectedArtist();
    var saved = artistSavedLegal(artist);
    var mode = modeOf();
    var typed = Boolean(legal.first || legal.last);
    var first = legal.first;
    var last = legal.last;
    if (mode !== 'create' && !typed) {
      first = saved.first;
      last = saved.last;
    }
    var localId = artist && (artist.id || artist.artist_id) ? String(artist.id || artist.artist_id).trim() : '';
    var storeId = artist && artist.tonegrid_artist_id ? String(artist.tonegrid_artist_id).trim() : '';
    var legalPatch = {
      artist_mode: mode,
    };
    if (typed || hasLegalInputs(doc) || first || last) {
      legalPatch.legal_first = first;
      legalPatch.legal_last = last;
    }
    if (localId && localId !== 'account') legalPatch.plaiground_artist_id = localId;
    if (storeId && storeId.toLowerCase() !== localId.toLowerCase()) {
      legalPatch.artist_id = storeId;
      legalPatch.tonegrid_artist_id = storeId;
    }
    credits.writeDraft(legalPatch, root);
    if (mode === 'create') return;
    if (first && last) {
      credits.rememberLegal(first, last, root);
      credits.writeLegalToArtist(artist && (artist.id || artist.artist_id), first, last, root);
    }
  }

  function collectPageFields() {
    var legal = legalInputs();
    var artist = selectedArtist();
    var saved = artistSavedLegal(artist);
    var mode = modeOf();
    var first = legal.first;
    var last = legal.last;
    if (mode !== 'create' && !first && !last) {
      first = saved.first;
      last = saved.last;
    }
    return {
      artist_mode: mode,
      legal_first: first,
      legal_last: last,
      name: val('tg-artist') || val('tg-artist-new') || (artist && artist.name) || '',
      creating_artist: mode === 'create',
    };
  }

  function wrapGate() {
    if (!credits || typeof credits.installUploadGate !== 'function') return;
    credits.installUploadGate(root);
    var api = root.PlaigroundUploadRequired;
    if (!api || api._uploadLegalWrap) return;
    var original = api.validateUploadPage;
    api.validateUploadPage = function (fields) {
      var extra = collectPageFields();
      var merged = Object.assign({}, fields || {}, extra);
      return original(merged);
    };
    api._uploadLegalWrap = true;
  }

  function showLegal(doc) {
    var wrap = $('[data-artist-legal]', doc);
    var hint = $('[data-artist-legal-hint]', doc);
    var mode = modeOf();
    var hide = mode === 'link' || mode === 'create';
    if (wrap) {
      wrap.hidden = hide;
      if (wrap.classList && wrap.classList.toggle) wrap.classList.toggle('is-hidden', hide);
    }
    if (hint) {
      hint.hidden = hide;
      if (hint.classList && hint.classList.toggle) hint.classList.toggle('is-hidden', hide);
    }
    if (hide) clearWrapLegal(doc);
  }

  function stayHere(doc) {
    var mode = (doc || root.document).getElementById('tg-artist-mode');
    if (mode) mode.value = 'choose';
    var select = (doc || root.document).getElementById('tg-artist-select');
    if (select && (select.value === '__create__' || select.value === '__link__')) {
      select.value = '';
    }
    var choose = (doc || root.document).getElementById('artist-choose-wrap');
    var create = (doc || root.document).getElementById('artist-create-wrap');
    var link = (doc || root.document).getElementById('artist-link-wrap');
    if (choose) choose.hidden = false;
    if (create) create.hidden = true;
    if (link) link.hidden = true;
    showLegal(doc);
    prefillLegal(doc);
    persistLegal();
  }

  function collectSavePatch() {
    return {};
  }

  function restoreForm(doc) {
    if (!credits) return {};
    if (albumEntry() && !resumeAsked() && !flowLive()) return {};
    var draft = credits.readDraft ? credits.readDraft(root) : {};
    draft = draft || {};
    if (credits && typeof credits.dropLeftoverSavedDraft === 'function') {
      credits.dropLeftoverSavedDraft(root);
      draft = credits.readDraft ? credits.readDraft(root) : {};
    } else if (draft.saved_draft === true || draft.saved_draft === 'true') {
      return {};
    }
    return draft || {};
  }

  function saveDraft() {
    return Promise.resolve(false);
  }

  function goArtists(event) {
    if (event && event.preventDefault) event.preventDefault();
    if (root.location) root.location.href = 'artists.html';
    return true;
  }

  function pageSearch() {
    try { return String((root.location && root.location.search) || ''); } catch (err) { return ''; }
  }

  function albumEntry() {
    return /(?:^|[?&])type=album(?:&|$)/i.test(pageSearch());
  }

  function resumeAsked() {
    return /(?:^|[?&])resume=1(?:&|$)/i.test(pageSearch());
  }

  function flowLive() {
    try { return root.sessionStorage && root.sessionStorage.getItem('plaiground.upload.live') === '1'; } catch (err) { return false; }
  }

  function blankAlbumFields(doc) {
    doc = doc || root.document;
    if (!doc || !doc.getElementById) return;
    ['tg-title', 'tg-copyright-owner', 'tg-phonogram-owner', 'tg-copyright-year', 'tg-featured', 'tg-lyrics', 'tg-artist', 'tg-artist-new'].forEach(function (id) {
      fillVal(id, '', doc);
    });
    var catalog = root.PlaigroundUploadCatalog;
    ['tg-genre', 'tg-language', 'tg-price'].forEach(function (id) {
      var el = doc.getElementById(id);
      if (!el) return;
      if (catalog && typeof catalog.setTypeaheadValue === 'function' && id !== 'tg-price') catalog.setTypeaheadValue(el, '');
      else fillVal(id, '', doc);
    });
    var list = doc.querySelector && doc.querySelector('[data-track-list]');
    if (list) list.textContent = '';
    var count = doc.getElementById('tg-album-count');
    if (count) count.value = '';
    var artMeta = doc.querySelector && doc.querySelector('[data-art-meta]');
    if (artMeta) artMeta.textContent = '';
    var cover = root.PlaigroundUploadCover;
    if (cover && typeof cover.clear === 'function') {
      try { cover.clear(); } catch (errCover) {}
    }
  }

  function parkedAlbumDraft() {
    var raw = '';
    try { raw = (root.localStorage && root.localStorage.getItem('plaiground.store.parked_album')) || ''; } catch (err) {}
    if (!raw) return {};
    try { return JSON.parse(raw) || {}; } catch (err2) { return {}; }
  }

  function albumDraftHasContent(draft) {
    draft = draft || {};
    var title = String(draft.title || '').trim();
    return Boolean(title || draft.artwork_name || draft.artwork_object_key || draft.artwork_url || (Array.isArray(draft.tracks) && draft.tracks.length) || Number(draft.album_count) > 0);
  }

  function showParkedAlbumNote(doc, draft) {
    var note = doc && doc.querySelector ? doc.querySelector('[data-resume-draft]') : null;
    var label = doc && doc.querySelector ? doc.querySelector('[data-resume-draft-title]') : null;
    var title = String((draft && draft.title) || '').trim();
    if (!note) return;
    note.hidden = false;
    if (label) label.textContent = title ? ('Saved album: ' + title + '.') : 'A saved album is on this device.';
  }

  function parkStaleAlbum(doc) {
    var draft = credits && credits.readDraft ? (credits.readDraft(root) || {}) : {};
    var parked = parkedAlbumDraft();
    var has = albumDraftHasContent(draft);
    var hasParked = albumDraftHasContent(parked);
    try {
      if (has && root.localStorage) root.localStorage.setItem('plaiground.store.parked_album', JSON.stringify(draft));
      if (root.sessionStorage) root.sessionStorage.setItem('plaiground.upload.blank', '1');
    } catch (err) {}
    if (has && credits && typeof credits.clearWorkingDraft === 'function') credits.clearWorkingDraft(root);
    blankAlbumFields(doc);
    if (has || hasParked) showParkedAlbumNote(doc, has ? draft : parked);
  }

  function restoreParkedAlbumDraft() {
    var parked = parkedAlbumDraft();
    if (!albumDraftHasContent(parked)) return parked;
    try { delete parked.saved_draft; } catch (err) {}
    var text = JSON.stringify(parked);
    try { if (root.localStorage) root.localStorage.setItem('plaiground.store.draft', text); } catch (err2) {}
    try { if (root.sessionStorage) root.sessionStorage.setItem('plaiground.store.draft', text); } catch (err3) {}
    try { if (root.sessionStorage) root.sessionStorage.removeItem('plaiground.upload.blank'); } catch (err4) {}
    try { if (root.sessionStorage) root.sessionStorage.setItem('plaiground.upload.live', '1'); } catch (err5) {}
    return parked;
  }

  function bind(doc) {
    doc = doc || root.document;
    if (!doc || !doc.getElementById) return false;
    if (!doc.getElementById('tg-artist-mode')) return false;
    wrapGate();
    if (credits && typeof credits.dropLeftoverSavedDraft === 'function') {
      credits.dropLeftoverSavedDraft(root);
    }
    var blankAlbum = albumEntry() && !resumeAsked() && !flowLive();
    if (blankAlbum) parkStaleAlbum(doc);
    var fresh = credits && typeof credits.consumeFreshStart === 'function'
      ? credits.consumeFreshStart(root)
      : false;
    if (!fresh && !blankAlbum) restoreForm(doc);
    prefillLegal(doc);
    showLegal(doc);
    persistLegal(doc);
    if (!blankAlbum) restoreCredits(doc);
    paintCredits(doc);
    var leftover = credits && credits.readDraft ? credits.readDraft(root) : {};
    var resumeSaved = leftover && (leftover.saved_draft === true || leftover.saved_draft === 'true');
    if (!fresh && !blankAlbum && !resumeSaved && draftFiles && typeof draftFiles.restorePickedFiles === 'function') {
      draftFiles.restorePickedFiles(root);
    }

    function onLegal() {
      persistLegal(doc);
      paintCredits(doc);
      persistCredits(doc);
    }
    ['tg-label', 'tg-copyright-owner', 'tg-phonogram-owner', 'tg-copyright-year'].forEach(function (id) {
      var el = doc.getElementById(id);
      if (!el || !el.addEventListener) return;
      el.addEventListener('input', function () { persistCredits(doc); });
      el.addEventListener('change', function () { persistCredits(doc); });
    });
    ['tg-legal-first', 'tg-legal-last', 'tg-legal-first-create', 'tg-legal-last-create'].forEach(function (id) {
      var el = doc.getElementById(id);
      if (!el || !el.addEventListener) return;
      el.addEventListener('input', onLegal);
      el.addEventListener('change', onLegal);
    });
    var select = doc.getElementById('tg-artist-select');
    if (select && select.addEventListener) {
      select.addEventListener('change', function () {
        var legal = artistSavedLegal(selectedArtist());
        fillVal('tg-legal-first', legal.first, doc);
        fillVal('tg-legal-last', legal.last, doc);
        persistLegal();
        paintCredits(doc);
      });
    }
    ['tg-artist', 'tg-artist-new'].forEach(function (id) {
      var el = doc.getElementById(id);
      if (!el || !el.addEventListener) return;
      el.addEventListener('input', function () { paintCredits(doc); });
      el.addEventListener('change', function () { paintCredits(doc); });
    });
    var mode = doc.getElementById('tg-artist-mode');
    if (mode && mode.addEventListener) {
      mode.addEventListener('change', function () {
        showLegal(doc);
        prefillLegal(doc);
        persistLegal();
        paintCredits(doc);
      });
    }
    Array.prototype.forEach.call(doc.querySelectorAll('[data-upload-go-artists]'), function (btn) {
      if (!btn || !btn.addEventListener) return;
      btn.addEventListener('click', function (event) {
        goArtists(event);
      });
    });
    Array.prototype.forEach.call(doc.querySelectorAll('[data-artist-import-stay]'), function (btn) {
      if (!btn || !btn.addEventListener) return;
      btn.addEventListener('click', function (event) {
        if (event && event.preventDefault) event.preventDefault();
        stayHere(doc);
      });
    });
    if (root.PlaigroundMembership && typeof root.PlaigroundMembership.whenReady === 'function') {
      root.PlaigroundMembership.whenReady().then(function () {
        prefillLegal(doc);
        persistLegal(doc);
        paintCredits(doc);
      });
    }
    return true;
  }

  var api = {
    bind: bind,
    blankAlbumFields: blankAlbumFields,
    parkStaleAlbum: parkStaleAlbum,
    parkedAlbumDraft: parkedAlbumDraft,
    restoreParkedAlbumDraft: restoreParkedAlbumDraft,
    albumDraftHasContent: albumDraftHasContent,
    collectPageFields: collectPageFields,
    collectSavePatch: collectSavePatch,
    goArtists: goArtists,
    prefillLegal: prefillLegal,
    restoreForm: restoreForm,
    saveDraft: saveDraft,
    stayHere: stayHere,
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.PlaigroundUploadCredits = api;
  if (root.document) {
    var formReady = root.document.getElementById && root.document.getElementById('tg-artist-mode');
    if (formReady) bind(root.document);
    else if (root.document.readyState === 'loading' && root.document.addEventListener) {
      root.document.addEventListener('DOMContentLoaded', function () { bind(root.document); });
    } else {
      bind(root.document);
    }
  }
}(typeof globalThis !== 'undefined' ? globalThis : this));
