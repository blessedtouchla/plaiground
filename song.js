(function (global) {
  var DRAFT_KEY = 'plaiground.store.draft';
  var RELEASES_URL = '/api/tonegrid/releases';
  var ANALYTICS_URL = '/api/tonegrid/analytics';
  var DSP_COLORS = ['var(--green)', 'var(--magenta)', '#E24B4B', '#5B8CFF', 'var(--purple)'];

  function $(sel) {
    if (sel && sel.charAt(0) === '#' && document.getElementById) {
      var byId = document.getElementById(sel.slice(1));
      if (byId) return byId;
    }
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
    return '$' + toNumber(value).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function statsApi() {
    return global.PlaigroundStoreStats || null;
  }

  var NOT_REPORTED = 'Not reported yet';

  function reportedStreams(analytics, scoped) {
    var api = statsApi();
    if (api && typeof api.streamText === 'function') return api.streamText(analytics, scoped);
    return NOT_REPORTED;
  }

  function reportedMoney(analytics, scoped) {
    var api = statsApi();
    if (api && typeof api.moneyText === 'function') return api.moneyText(analytics, scoped);
    return NOT_REPORTED;
  }

  var AUDIO_SIZE_COPY = 'Audio must be 200 MB or smaller.';
  var AUDIO_REQUIRED_COPY = 'Audio required. Upload your master before sending';
  var COVER_REQUIRED_COPY = 'Cover art is required.';
  var DEFAULT_CATALOG_TIMEOUT_MS = 30000;
  var AUDIO_POST_TIMEOUT_MS = 90000;
  var PLATFORM_AUDIO_BYTES = Math.floor(4.2 * 1024 * 1024);
  var AUDIO_CHUNK_BYTES = 3 * 1024 * 1024;

  function sanitizePartnerCopy(text, status) {
    var next = String(text == null ? '' : text);
    if (status === 413 || /request entry too large|request entity too large|payload too large|function_payload_too_large|content too large/i.test(next)) {
      return 'We could not send the audio.';
    }
    if (/audio must be 200\s*mb or smaller/i.test(next)) return AUDIO_SIZE_COPY;
    next = next.replace(/\bthe\s+ToneGrid\b/gi, 'the store');
    next = next.replace(/ToneGrid/gi, 'the store');
    next = next.replace(/\bCloudflare\b/gi, 'the store');
    next = next.replace(/\bInterSpace\b/gi, 'the store');
    next = next.replace(/\bR2\b/g, 'the store');
    next = next.replace(/\s{2,}/g, ' ').replace(/^\s+|\s+$/g, '');
    return next;
  }

  function catalogTimeoutMs() {
    try {
      if (global.PlaigroundCatalogTimeoutMs != null) {
        var n = Number(global.PlaigroundCatalogTimeoutMs);
        if (n > 0 && isFinite(n)) return n;
      }
    } catch (err) {}
    return DEFAULT_CATALOG_TIMEOUT_MS;
  }

  function catalogTimeoutMessage() {
    return 'We could not reach the store. Try again.';
  }

  function audioPostTimeoutMs() {
    try {
      if (global.PlaigroundAudioTimeoutMs != null) {
        var n = Number(global.PlaigroundAudioTimeoutMs);
        if (n > 0 && isFinite(n)) return n;
      }
    } catch (err) {}
    return AUDIO_POST_TIMEOUT_MS;
  }

  function withCatalogTimeout(work, timeoutMs) {
    var ms = Number(timeoutMs);
    if (!(ms > 0 && isFinite(ms))) ms = catalogTimeoutMs();
    var controller = typeof AbortController === 'function' ? new AbortController() : null;
    var signal = controller && controller.signal;
    if (typeof setTimeout !== 'function') {
      return Promise.resolve().then(function () {
        return typeof work === 'function' ? work(signal) : work;
      });
    }
    var settled = false;
    return new Promise(function (resolve, reject) {
      var timer = setTimeout(function () {
        if (settled) return;
        settled = true;
        try { if (controller) controller.abort(); } catch (err) {}
        var err = new Error(catalogTimeoutMessage());
        err.timedOut = true;
        reject(err);
      }, ms);
      Promise.resolve()
        .then(function () { return typeof work === 'function' ? work(signal) : work; })
        .then(function (value) {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          resolve(value);
        }, function (err) {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          reject(err);
        });
    });
  }

  function setText(sel, text) {
    var el = $(sel);
    if (el) el.textContent = text == null ? '' : sanitizePartnerCopy(text);
  }

  function setHidden(sel, hidden) {
    var el = $(sel);
    if (!el) return;
    el.hidden = Boolean(hidden);
    if (el.classList && el.classList.toggle) el.classList.toggle('is-hidden', Boolean(hidden));
  }

  function queryId() {
    try {
      return String(new URLSearchParams(global.location.search).get('id') || '').trim();
    } catch (err) {
      return '';
    }
  }

  function queryEdit() {
    try {
      return String(new URLSearchParams(global.location.search).get('edit') || '').trim() === '1';
    } catch (err) {
      return false;
    }
  }

  function releaseId(release) {
    return String((release && (release.uuid || release.release_uuid || release.id)) || queryId() || '').trim();
  }

  function editHref(id) {
    var next = String(id || '').trim();
    return next ? ('song.html?id=' + encodeURIComponent(next) + '&edit=1') : 'releases.html';
  }

  function artistProfileId(me, draft, release) {
    var fromDraft = String((draft && draft.plaiground_artist_id) || '').trim();
    if (fromDraft) return fromDraft;
    var rid = releaseId(release).toLowerCase();
    var releases = me && me.profile && Array.isArray(me.profile.releases) ? me.profile.releases : [];
    var i;
    for (i = 0; i < releases.length; i++) {
      var row = releases[i];
      var id = String((row && (row.tonegrid_release_id || row.id)) || '').toLowerCase();
      if (rid && id === rid && row.plaiground_artist_id) return String(row.plaiground_artist_id);
    }
    var artists = me && me.profile && Array.isArray(me.profile.artists) ? me.profile.artists : [];
    var name = String((release && release.artist) || (draft && (draft.artist || draft.name)) || '').trim().toLowerCase();
    if (name) {
      for (i = 0; i < artists.length; i++) {
        if (String(artists[i].name || '').trim().toLowerCase() === name) {
          return String(artists[i].id || artists[i].artist_id || '');
        }
      }
    }
    return '';
  }

  function troubleshootHref(release, artist) {
    if (global.PlaigroundProblem && typeof global.PlaigroundProblem.problemHref === 'function') {
      return global.PlaigroundProblem.problemHref({ release: release, artist: artist });
    }
    var params = [];
    if (release) params.push('release=' + encodeURIComponent(release));
    if (artist) params.push('artist=' + encodeURIComponent(artist));
    return params.length ? ('problem.html?' + params.join('&')) : 'problem.html';
  }

  function syncEditTroubleshoot() {
    var el = $('[data-edit-troubleshoot]');
    if (!el || !el.setAttribute) return;
    var release = releaseId(lastEdit.release);
    var artist = artistProfileId(lastEdit.me, lastEdit.draft, lastEdit.release);
    el.setAttribute('href', troubleshootHref(release, artist));
  }

  function showSongError(text) {
    setText('[data-song-status]', text || '');
    setHidden('[data-song-status]', !text);
  }

  function markEditHref(id) {
    var el = $('[data-song-edit]');
    if (!el || !el.setAttribute) return;
    el.setAttribute('href', editHref(id));
  }

  function readDraft() {
    try {
      return JSON.parse(global.localStorage.getItem(DRAFT_KEY) || '{}') || {};
    } catch (err) {
      try {
        return JSON.parse(global.sessionStorage.getItem(DRAFT_KEY) || '{}') || {};
      } catch (inner) {
        return {};
      }
    }
  }

  function writeDraftFor(releaseId, patch) {
    var draft = readDraft();
    var current = String(draft.release_id || '').toLowerCase();
    var want = String(releaseId || '').toLowerCase();
    if (current && want && current !== want) draft = { release_id: releaseId };
    Object.keys(patch || {}).forEach(function (key) {
      if (patch[key] !== undefined) draft[key] = patch[key];
    });
    if (want && !draft.release_id) draft.release_id = releaseId;
    var text = JSON.stringify(draft);
    try { global.localStorage.setItem(DRAFT_KEY, text); } catch (err) {}
    try { global.sessionStorage.setItem(DRAFT_KEY, text); } catch (err) {}
    return draft;
  }

  function toIsoDate(value) {
    var raw = String(value || '').trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
    var mdy = raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
    if (!mdy) return '';
    return mdy[3] + '-' + String(mdy[1]).padStart(2, '0') + '-' + String(mdy[2]).padStart(2, '0');
  }

  function pad2(n) {
    return String(n).padStart ? String(n).padStart(2, '0') : ('0' + n).slice(-2);
  }

  function toLocalIsoDate(d) {
    if (!d || typeof d.getFullYear !== 'function') return '';
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function minSubmitDate() {
    var d = new Date();
    d.setDate(d.getDate() + 7);
    return toLocalIsoDate(d);
  }

  function todayLocal() {
    return toLocalIsoDate(new Date());
  }

  function isReadyEditDate(date, existing) {
    var picked = toIsoDate(date);
    if (!picked) return false;
    if (picked >= minSubmitDate()) return true;
    var keep = toIsoDate(existing);
    return Boolean(keep && picked === keep);
  }

  function markEditDateState(dateEl, date, existing) {
    var ready = isReadyEditDate(date, existing);
    var tooSoon = Boolean(date && !ready);
    var message = tooSoon ? 'Stores need 7 days of lead time.' : '';
    if (dateEl && typeof dateEl.setCustomValidity === 'function') {
      dateEl.setCustomValidity(message);
    }
    if (dateEl && dateEl.classList) {
      if (dateEl.classList.toggle) dateEl.classList.toggle('is-invalid', tooSoon);
      else if (tooSoon && dateEl.classList.add) dateEl.classList.add('is-invalid');
      else if (dateEl.classList.remove) dateEl.classList.remove('is-invalid');
    }
    if (dateEl && dateEl.setAttribute) {
      if (tooSoon) dateEl.setAttribute('aria-invalid', 'true');
      else if (dateEl.removeAttribute) dateEl.removeAttribute('aria-invalid');
    }
    var hint = typeof document !== 'undefined' && document.getElementById
      ? document.getElementById('edit-release-date-hint')
      : null;
    if (hint && hint.classList) {
      if (hint.classList.toggle) hint.classList.toggle('is-error', tooSoon);
      else if (tooSoon && hint.classList.add) hint.classList.add('is-error');
      else if (hint.classList.remove) hint.classList.remove('is-error');
    }
    return ready;
  }

  function todayUtc() {
    return new Date().toISOString().slice(0, 10);
  }

  function truthyFlag(value, fallback) {
    if (value === true || value === 'true' || value === 1 || value === '1') return true;
    if (value === false || value === 'false' || value === 0 || value === '0') return false;
    return fallback;
  }

  function setSwitch(input, on) {
    if (!input) return;
    input.checked = Boolean(on);
    if (input.setAttribute) input.setAttribute('aria-checked', on ? 'true' : 'false');
    var knob = input.nextElementSibling;
    if (knob && knob.classList) {
      if (on) knob.classList.add('on');
      else knob.classList.remove('on');
    }
  }

  function setPanel(panel, show) {
    if (!panel) return;
    panel.hidden = !show;
    if (panel.classList && panel.classList.toggle) panel.classList.toggle('is-hidden', !show);
  }

  function currentPlan(me) {
    if (me && me.plan) return String(me.plan).toLowerCase();
    if (global.PlaigroundMembership && typeof global.PlaigroundMembership.currentPlan === 'function') {
      return String(global.PlaigroundMembership.currentPlan() || '').toLowerCase();
    }
    return '';
  }

  function isPaid(plan) {
    return plan === 'creator' || plan === 'pro';
  }

  function typeLabel(type) {
    if (type === 'ep') return 'EP';
    if (type === 'album') return 'Album';
    return 'Single';
  }

  function yearOf(date) {
    var raw = String(date || '').trim();
    if (/^\d{4}-/.test(raw)) return raw.slice(0, 4);
    if (/^\d{4}$/.test(raw)) return raw;
    return '';
  }

  function statusApi() {
    return (typeof PlaigroundReleaseStatus !== 'undefined' && PlaigroundReleaseStatus) || null;
  }

  function statusStep(release, draft) {
    var status = String((release && (release.status || release.tonegrid_status)) || '').toLowerCase();
    if (draft && draft.tonegrid_status && !status) status = String(draft.tonegrid_status).toLowerCase();
    var api = statusApi();
    if (api && typeof api.displayInfo === 'function' && release) {
      var deliveredLive = api.displayInfo(release, status);
      if (deliveredLive && deliveredLive.group === 'live') return 'live';
    }
    var g = api ? api.group(status) : '';
    if (g === 'live' || g === 'needs_fix' || g === 'qc_rejected' || g === 'processing' || g === 'platform_qc' || g === 'pending' || g === 'removing' || g === 'taken_down') return g;
    if (status === 'live' || status === 'delivered') return 'live';
    if (status === 'needs-fix' || status === 'needs_fix' || status === 'needsfix') return 'needs_fix';
    if (status === 'rejected' || status === 'qc_rejected' || status === 'qc_failed' || status === 'qc_reject' || status === 'error' || status === 'failed') return 'qc_rejected';
    if (status === 'qc_inspection') return 'platform_qc';
    if (status === 'approved' || status === 'processing' || status === 'delivering') return 'processing';
    if (status === 'pending' || status === 'pending_review') return 'pending';
    if (status === 'draft') return 'draft';
    var writers = (draft && Array.isArray(draft.writers)) ? draft.writers : [];
    var solo = Boolean(draft && (draft.solo_owned_100 === true || draft.solo_owned_100 === 'true')) && !String((draft && draft.featured) || '').trim();
    var signed = Boolean(draft && (draft.signwell_signed === true || String(draft.signwell_status || '') === 'Completed' || String(draft.signwell_status || '') === 'solo'));
    if (!solo && writers.length > 1 && !signed && !(draft && draft.submitted)) return 'signatures';
    if (draft && draft.submitted) return 'pending';
    return g || 'draft';
  }

  function storedRelease(me, release) {
    var list = me && me.profile && Array.isArray(me.profile.releases) ? me.profile.releases : [];
    var want = String((release && (release.uuid || release.id)) || '').toLowerCase();
    var i;
    for (i = 0; i < list.length; i += 1) {
      var id = String((list[i] && (list[i].tonegrid_release_id || list[i].id)) || '').toLowerCase();
      if (want && id === want) return list[i];
    }
    return null;
  }

  function statusLabel(step) {
    var api = statusApi();
    if (api) return api.label(step);
    if (step === 'live') return 'Live';
    if (step === 'needs_fix') return 'Needs fix';
    if (step === 'qc_rejected' || step === 'rejected') return 'QC rejected';
    if (step === 'draft') return 'Draft';
    if (step === 'signatures') return 'Awaiting signatures';
    if (step === 'platform_qc' || step === 'qc_inspection') return 'Platform QC';
    if (step === 'processing') return 'Processing';
    if (step === 'removing') return 'Removing';
    return 'PLAIGROUND QC';
  }

  function getJson(url) {
    return withCatalogTimeout(function (signal) {
      var opts = { credentials: 'same-origin', headers: { Accept: 'application/json' } };
      if (signal) opts.signal = signal;
      return fetch(url, opts).then(function (response) {
        return response.json().then(function (body) {
          return { ok: response.ok, status: response.status, data: body || {} };
        }).catch(function () {
          return { ok: false, status: response.status, data: {} };
        });
      });
    }).catch(function (err) {
      var timedOut = Boolean(err && err.timedOut);
      return {
        ok: false,
        status: 0,
        timedOut: timedOut,
        data: { error: catalogTimeoutMessage() },
      };
    });
  }

  function showSongRetry(show) {
    var wrap = $('[data-song-retry-wrap]');
    if (wrap) wrap.hidden = !show;
  }

  function isHangLoad(result) {
    if (!result) return true;
    if (result.timedOut === true) return true;
    return result.status === 0 || result.status === 502 || result.status === 504 || result.status === 524;
  }

  function loadMe() {
    if (global.PlaigroundMembership && typeof global.PlaigroundMembership.whenReady === 'function') {
      return global.PlaigroundMembership.whenReady().then(function (result) {
        if (result && result.ok && result.data && !result.data.pending) return result.data;
        if (global.PlaigroundMembership.account) return global.PlaigroundMembership.account();
        return null;
      });
    }
    return getJson('/api/me').then(function (result) {
      return result.ok ? result.data : null;
    });
  }

  function accountIds(me) {
    var ids = (me && Array.isArray(me.tonegrid_release_ids)) ? me.tonegrid_release_ids.slice() : [];
    return ids.map(function (id) { return String(id || '').trim(); }).filter(Boolean);
  }

  function idAllowed(ids, id) {
    var want = String(id || '').toLowerCase();
    if (!want) return false;
    return ids.some(function (row) { return String(row).toLowerCase() === want; });
  }

  function draftRelease(draft, me) {
    if (!draft || !draft.release_id) return null;
    return {
      uuid: String(draft.release_id),
      title: String(draft.title || '').trim(),
      type: 'single',
      status: draft.submitted ? 'pending' : 'draft',
      genre: String(draft.genre || '').trim(),
      language: String(draft.language || '').trim(),
      artwork_url: String((draft && (draft.artwork_url || draft.cover_art_url || draft.cover_url)) || '').trim(),
      release_date: String(draft.release_date || '').trim(),
      artist: String(draft.name || (me && me.artist) || '').trim(),
      dsps: Array.isArray(draft.dsps) ? draft.dsps.slice() : [],
      tracks: draft.track_id ? [{ uuid: String(draft.track_id), title: String(draft.title || '').trim(), language: String(draft.language || '').trim() }] : [],
    };
  }

  function pickRelease(list, me, draft) {
    var ids = accountIds(me);
    var rows = Array.isArray(list) ? list.slice() : [];
    rows = rows.map(function (row) {
      if (!row || row.uuid) return row;
      var fallback = String(row.release_uuid || row.id || '').trim();
      return fallback ? Object.assign({}, row, { uuid: fallback }) : row;
    });
    if (ids.length) {
      rows = rows.filter(function (row) { return idAllowed(ids, row.uuid); });
    }
    var requested = queryId();
    var draftRow = draftRelease(draft, me);
    if (draftRow && (!ids.length || idAllowed(ids, draftRow.uuid)) && !rows.some(function (row) {
      return String(row.uuid).toLowerCase() === String(draftRow.uuid).toLowerCase();
    })) {
      rows.push(draftRow);
    }
    if (ids.length && !rows.length) {
      ids.forEach(function (id) {
        rows.push({ uuid: String(id), title: '', type: 'single', status: 'pending' });
      });
    }
    function find(id) {
      var want = String(id || '').toLowerCase();
      if (!want) return null;
      for (var i = 0; i < rows.length; i += 1) {
        if (String(rows[i].uuid || '').toLowerCase() === want) return rows[i];
      }
      return null;
    }
    if (requested) {
      if (ids.length && !idAllowed(ids, requested)) return null;
      return overlayPendingEdit(find(requested) || (idAllowed(ids, requested) ? { uuid: requested, title: '', type: 'single', status: 'pending' } : null), draft, me);
    }
    return null;
  }

  function isLiveConfirmed(release, draft) {
    return statusStep(release, draft) === 'live';
  }

  function storeStatusOf(release, draft) {
    return String(
      (release && (release.status || release.tonegrid_status))
      || (draft && draft.tonegrid_status)
      || ''
    ).trim().toLowerCase().replace(/[\s-]+/g, '_');
  }

  function isStoreDraft(release, draft) {
    return storeStatusOf(release, draft) === 'draft';
  }

  function isUnsubmittedDraft(release, draft) {
    var api = statusApi();
    if (api && typeof api.isUnsubmittedDraft === 'function') return api.isUnsubmittedDraft(release, draft);
    var credits = global.PlaigroundReleaseCredits;
    if (credits && typeof credits.isUnsubmittedDraft === 'function') return credits.isUnsubmittedDraft(release, draft);
    if (draft && (draft.saved_draft === true || draft.saved_draft === 'true')) return true;
    if (release && (release.local_draft === true || release.id === 'local-draft')) return true;
    var submitted = (draft && draft.submitted) || (release && release.submitted);
    if (submitted === true || submitted === 'true') return false;
    return isStoreDraft(release, draft);
  }

  function firstTrackId(release, draft) {
    var id = String((release && (release.uuid || release.id)) || (draft && draft.release_id) || queryId() || '').trim();
    if (isGoldenEraRelease(id)) {
      var pinned = pickPinnedTrackId((release && release.tracks) || [], GOLDEN_ERA_TRACK);
      if (pinned) return pinned;
      var existing = existingTrackIds(release, draft);
      var i;
      for (i = 0; i < existing.length; i += 1) {
        if (isUuidTrack(existing[i]) && catalogPrefixMatch(existing[i], GOLDEN_ERA_TRACK)) return existing[i];
      }
      return '';
    }
    var ids = existingTrackIds(release, draft);
    return ids[0] || '';
  }

  function existingTrackIds(release, draft) {
    var out = [];
    var seen = Object.create(null);
    function add(id) {
      var next = String(id || '').trim();
      if (!next) return;
      var key = next.toLowerCase();
      if (seen[key]) return;
      seen[key] = true;
      out.push(next);
    }
    ((release && release.tracks) || []).forEach(function (track) {
      add(track && (track.uuid || track.id || track.track_id));
    });
    add(draft && (draft.track_id || draft.tonegrid_track_id));
    return out;
  }

  var GOLDEN_ERA_RELEASE = 'd412cc82';
  var GOLDEN_ERA_TRACK = 'cc81621f';

  function catalogPrefixMatch(have, want) {
    var a = String(have || '').trim().toLowerCase().replace(/-/g, '');
    var b = String(want || '').trim().toLowerCase().replace(/-/g, '');
    if (!a || !b) return false;
    return a.indexOf(b) === 0 || b.indexOf(a) === 0;
  }

  function isUuidTrack(id) {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(id || '').trim());
  }

  function isGoldenEraRelease(id) {
    return catalogPrefixMatch(id, GOLDEN_ERA_RELEASE);
  }

  function pickPinnedTrackId(tracks, prefix) {
    var list = Array.isArray(tracks) ? tracks : [];
    var i;
    for (i = 0; i < list.length; i += 1) {
      var id = String((list[i] && (list[i].uuid || list[i].id || list[i].track_id)) || '').trim();
      if (id && catalogPrefixMatch(id, prefix)) return id;
    }
    return '';
  }

  function releaseMissingTracks(release) {
    return !release || !Array.isArray(release.tracks) || !release.tracks.length;
  }

  function leftoverArtworkFieldNames() {
    return ['artwork_object_key', 'cover_object_key', 'artwork_s3_key', 'leftover_artwork_key'];
  }

  function stripGoldenEraLeftoverArtwork(releaseId) {
    var page = String(releaseId || queryId() || '').trim();
    if (!isGoldenEraRelease(page)) return;
    var draft = readDraft();
    var draftId = String((draft && (draft.release_id || draft.tonegrid_release_id)) || '').trim();
    if (draftId && !isGoldenEraRelease(draftId)) return;
    if (!draft || typeof draft !== 'object') draft = {};
    leftoverArtworkFieldNames().forEach(function (name) {
      draft[name] = '';
    });
    if (!draft.release_id) draft.release_id = page;
    var text = JSON.stringify(draft);
    try { global.localStorage.setItem(DRAFT_KEY, text); } catch (err) {}
    try { global.sessionStorage.setItem(DRAFT_KEY, text); } catch (err) {}
    if (lastEdit && lastEdit.draft && isGoldenEraRelease(lastEdit.draft.release_id || page)) {
      leftoverArtworkFieldNames().forEach(function (name) {
        lastEdit.draft[name] = '';
      });
    }
  }

  function tracksFromPayload(payload) {
    if (!payload) return [];
    if (Array.isArray(payload)) return payload;
    if (typeof payload !== 'object') return [];
    if (Array.isArray(payload.tracks)) return payload.tracks;
    if (payload.tracks && Array.isArray(payload.tracks.data)) return payload.tracks.data;
    if (payload.release && payload.release !== payload) {
      var fromRelease = tracksFromPayload(payload.release);
      if (fromRelease.length) return fromRelease;
    }
    if (payload.data && payload.data !== payload && !Array.isArray(payload.data)) {
      var fromData = tracksFromPayload(payload.data);
      if (fromData.length) return fromData;
    }
    if (payload.data && Array.isArray(payload.data.tracks)) return payload.data.tracks;
    if (payload.data && Array.isArray(payload.data)) return payload.data;
    return [];
  }

  function fetchEditStoreTracks(releaseId) {
    var id = String(releaseId || '').trim();
    if (!id || isRemovedCatalogRow(id)) return Promise.resolve({ ok: false, tracks: [], data: {} });
    var tracksUrl = RELEASES_URL + '/' + encodeURIComponent(id) + '/tracks';
    var releaseUrl = RELEASES_URL + '/' + encodeURIComponent(id);
    function fromRelease() {
      return getJson(releaseUrl).then(function (one) {
        var payload = (one && one.data) || {};
        return { ok: Boolean(one && one.ok), tracks: tracksFromPayload(payload), data: payload };
      }).catch(function () {
        return { ok: false, tracks: [], data: {} };
      });
    }
    return getJson(tracksUrl).then(function (listed) {
      var listedTracks = tracksFromPayload((listed && listed.data) || {});
      if (listed && listed.ok && listedTracks.length) {
        return { ok: true, tracks: listedTracks, data: listed.data };
      }
      return fromRelease();
    }).catch(fromRelease);
  }

  function applyEditStoreAssets(payload, tracks) {
    var list = Array.isArray(tracks) ? tracks.slice() : [];
    if (!list.length) list = tracksFromPayload(payload);
    var row = payload && typeof payload === 'object'
      ? (payload.release && typeof payload.release === 'object' ? Object.assign({}, payload, payload.release) : payload)
      : {};
    if (lastEdit.release) {
      var next = Object.assign({}, lastEdit.release);
      if (list.length) next.tracks = list;
      if (row.artwork_url) next.artwork_url = next.artwork_url || row.artwork_url;
      if (row.cover_art_url) next.cover_art_url = next.cover_art_url || row.cover_art_url;
      if (row.cover_url) next.cover_url = next.cover_url || row.cover_url;
      if (row.artwork_object_key) next.artwork_object_key = next.artwork_object_key || row.artwork_object_key;
      lastEdit.release = next;
    }
    var hasAudio = storeReleaseHasAudio(lastEdit.release, lastEdit.draft);
    if (!hasAudio) {
      var i;
      for (i = 0; i < list.length; i += 1) {
        if (trackRowHasAudio(list[i])) {
          hasAudio = true;
          break;
        }
      }
    }
    lastEdit.storeHasAudio = Boolean(lastEdit.storeHasAudio) || hasAudio;
    lastEdit.storeHasCover = Boolean(lastEdit.storeHasCover) || storeReleaseHasCover(lastEdit.release || row, lastEdit.draft);
    return Boolean(lastEdit.storeHasAudio);
  }

  function refreshEditStoreAssets(releaseId) {
    return fetchEditStoreTracks(releaseId).then(function (got) {
      applyEditStoreAssets(got && got.data, got && got.tracks);
      return Boolean(lastEdit.storeHasAudio);
    }).catch(function () {
      return Boolean(lastEdit.storeHasAudio);
    });
  }

  function resolvePendingTrackId(releaseId, release, draft, selectedId) {
    var picked = String(selectedId || '').trim();
    if (isGoldenEraRelease(releaseId)) {
      if (isUuidTrack(picked) && catalogPrefixMatch(picked, GOLDEN_ERA_TRACK)) {
        return Promise.resolve(picked);
      }
      var pinned = pickPinnedTrackId((release && release.tracks) || [], GOLDEN_ERA_TRACK);
      if (pinned) return Promise.resolve(pinned);
      var existing = existingTrackIds(release, draft);
      var i;
      for (i = 0; i < existing.length; i += 1) {
        if (isUuidTrack(existing[i]) && catalogPrefixMatch(existing[i], GOLDEN_ERA_TRACK)) {
          return Promise.resolve(existing[i]);
        }
      }
    } else if (isUuidTrack(picked)) {
      return Promise.resolve(picked);
    } else {
      var have = existingTrackIds(release, draft)[0] || '';
      if (isUuidTrack(have)) return Promise.resolve(have);
    }
    return fetchEditStoreTracks(releaseId).then(function (got) {
      var tracks = (got && got.tracks) || [];
      if (isGoldenEraRelease(releaseId)) return pickPinnedTrackId(tracks, GOLDEN_ERA_TRACK);
      return String((tracks[0] && (tracks[0].uuid || tracks[0].id || tracks[0].track_id)) || '').trim();
    });
  }

  stripGoldenEraLeftoverArtwork(queryId());

  function truthyApplied(value) {
    return value === true || value === 'true' || value === 1 || value === '1';
  }

  function firstText() {
    var i;
    for (i = 0; i < arguments.length; i += 1) {
      var text = String(arguments[i] == null ? '' : arguments[i]).trim();
      if (text) return text;
    }
    return '';
  }

  function matchingEditSource(release, draft) {
    if (!release || !draft) return false;
    var want = String(draft.release_id || '').toLowerCase();
    var have = String(release.uuid || release.id || '').toLowerCase();
    if (!want || !have) return false;
    return want === have;
  }

  function applySavedEditFields(next, src) {
    if (!next || !src) return next;
    var title = firstText(src.title);
    if (title) next.title = title;
    var artist = firstText(src.artist, src.name);
    if (artist) next.artist = artist;
    var genre = firstText(src.genre);
    if (genre) next.genre = genre;
    var language = firstText(src.language);
    if (language) next.language = language;
    else if (src.language !== undefined && src.instrumental) next.language = '';
    var date = firstText(src.release_date);
    if (date) next.release_date = date;
    var art = firstText(src.artwork_url, src.cover_art_url, src.cover_url);
    if (art) next.artwork_url = art;
    if (src.lyrics !== undefined) next.lyrics = String(src.lyrics == null ? '' : src.lyrics);
    if (Array.isArray(src.dsps) && src.dsps.length) next.dsps = src.dsps.slice();
    var featured = firstText(src.featured);
    if (featured) next.featured = featured;
    var price = firstText(src.price);
    if (price) next.price = price;
    if (src.select_preorder !== undefined) next.select_preorder = src.select_preorder;
    if (src.preorder_date !== undefined) next.preorder_date = src.preorder_date;
    if (src.define_time !== undefined) next.define_time = src.define_time;
    if (src.release_time !== undefined) next.release_time = src.release_time;
    if (src.release_timezone !== undefined) next.release_timezone = src.release_timezone;
    return next;
  }

  function overlayPendingEdit(release, draft, me) {
    if (!release) return release;
    var next = Object.assign({}, release);
    applySavedEditFields(next, storedRelease(me, release));
    if (!matchingEditSource(release, draft)) return next;
    var live = isLiveConfirmed(release, draft);
    if (live && !truthyApplied(draft && draft.edit_applied)) return next;
    return applySavedEditFields(next, draft);
  }

  function markLife(step) {
    $all('[data-life]').forEach(function (el) {
      var on = el.getAttribute('data-life') === step;
      if (el.classList && el.classList.toggle) el.classList.toggle('on', on);
    });
  }

  var coverPreview = null;
  var lastSplitPdf = '';

  function setCover(url) {
    if (coverPreview) {
      coverPreview.setStored(url);
      setText('[data-song-cover-note]', coverPreview.currentUrl() ? 'Cover art' : 'No cover uploaded');
      return;
    }
    var el = $('[data-song-cover]');
    if (!el) return;
    var art = String(url || '').trim();
    if (el.style) {
      el.style.backgroundImage = art ? 'url("' + art.replace(/"/g, '') + '")' : '';
    }
    if (el.classList && el.classList.toggle) el.classList.toggle('has-art', Boolean(art));
    setText('[data-song-cover-note]', art ? 'Cover art' : 'No cover uploaded');
  }

  function bindCoverPreview() {
    var api = global.PlaigroundCoverPreview;
    if (!api || typeof api.bind !== 'function') return;
    if (coverPreview) return;
    var input = $('#edit-art');
    var tile = $('[data-song-cover]');
    if (!input && !tile) return;
    coverPreview = api.bind({
      input: input,
      tile: tile,
      note: $('[data-song-cover-note]'),
      clearButton: $('[data-art-clear]'),
      storedUrl: '',
      window: global,
      URL: global.URL,
    });
  }

  function splitWriters(release, draft, me) {
    var stored = storedRelease(me, release) || {};
    var row = Object.assign({}, stored, release || {});
    var api = global.PlaigroundSplitSheets;
    var writers = (draft && Array.isArray(draft.writers))
      ? draft.writers.filter(function (item) { return item && (item.name || item.first_name || item.legal_first); })
      : [];
    if (!writers.length && Array.isArray(row.writers)) {
      writers = row.writers.filter(function (item) { return item && (item.name || item.first_name || item.legal_first); });
    }
    var solo = api && typeof api.isSoloOwned === 'function'
      ? api.isSoloOwned(row, draft)
      : Boolean(draft && (draft.solo_owned_100 === true || draft.solo_owned_100 === 'true')) && !String((draft && draft.featured) || '').trim();
    var legal = api && typeof api.writerFullName === 'function' ? api.writerFullName(row, draft) : '';
    if (!writers.length && !solo && !legal) return [];
    if (solo || writers.length <= 1) {
      var one = writers[0] || {};
      var name = legal;
      if (!name && !solo) return [];
      return [{
        name: name,
        role: one.role || '',
        share: one.share || 100,
        signed: true,
        selfAttested: Boolean(solo),
      }];
    }
    var signed = api && typeof api.signatureStatus === 'function'
      ? api.signatureStatus(row, draft) === 'yes'
      : Boolean(draft && (draft.signwell_signed === true || String(draft.signwell_status || '') === 'Completed'));
    return writers.map(function (item) {
      var fromWriter = api && typeof api.writerFullName === 'function'
        ? api.writerFullName({ writers: [item] }, null)
        : String((item && item.name) || '').trim();
      return {
        name: fromWriter || 'Writer',
        role: String((item && (item.role || item.roles)) || '').trim(),
        share: toNumber(item && item.share),
        signed: signed,
      };
    });
  }

  function renderWriters(writers) {
    var host = $('[data-song-writers]');
    if (!host) return;
    host.textContent = '';
    writers.forEach(function (row) {
      var line = document.createElement('div');
      line.className = 'loc';
      var left = document.createElement('span');
      var bits = [row.name];
      if (row.role) bits.push(row.role);
      if (row.share) bits.push(String(row.share).replace(/\.0$/, '') + '%');
      left.textContent = bits.join(' · ');
      var right = document.createElement('span');
      if (row.selfAttested) {
        right.className = 'live';
        right.textContent = 'self-attested';
      } else {
        right.className = row.signed ? 'live' : 'wait';
        right.textContent = row.signed ? 'Signed' : 'Awaiting signature';
      }
      line.appendChild(left);
      line.appendChild(right);
      host.appendChild(line);
    });
  }

  function renderDsps(rows) {
    var host = $('[data-song-dsps]');
    if (!host) return;
    host.textContent = '';
    var list = rows || [];
    var total = list.reduce(function (sum, row) { return sum + toNumber(row.streams); }, 0);
    list.forEach(function (row, index) {
      var streams = toNumber(row.streams);
      var tr = document.createElement('tr');
      var name = document.createElement('td');
      name.textContent = row.dsp || row.name || 'Store';
      var count = document.createElement('td');
      count.textContent = row.streams == null || row.streams === '' ? NOT_REPORTED : formatCount(streams);
      var share = document.createElement('td');
      var bar = document.createElement('div');
      bar.className = 'share-bar';
      var fill = document.createElement('i');
      fill.style.width = (total ? Math.max(2, Math.round((streams / total) * 100)) : 0) + '%';
      fill.style.background = DSP_COLORS[index % DSP_COLORS.length];
      bar.appendChild(fill);
      share.appendChild(bar);
      var money = document.createElement('td');
      money.textContent = row.revenue_usd == null || row.revenue_usd === '' ? NOT_REPORTED : formatMoney(row.revenue_usd);
      tr.appendChild(name);
      tr.appendChild(count);
      tr.appendChild(share);
      tr.appendChild(money);
      host.appendChild(tr);
    });
    setHidden('[data-song-breakdown-empty]', list.length > 0);
  }

  function render(opts) {
    opts = opts || {};
    var me = opts.me || null;
    var draft = opts.draft || {};
    var release = opts.release || null;
    var analytics = opts.analytics || {};
    var plan = currentPlan(me);
    var paid = isPaid(plan);
    var lookup = opts.lookup || lastLookup || null;

    if (!release) {
      lastEdit = { me: me, draft: draft, release: null, analytics: analytics };
      setText('[data-song-status]', opts.error || 'No release on this account yet.');
      setHidden('[data-song-status]', false);
      setText('[data-song-title]', 'Untitled');
      setText('[data-song-meta]', '');
      setText('[data-song-pill]', 'PLAIGROUND QC');
      markLife('pending');
      setCover('');
      setText('[data-song-streams]', NOT_REPORTED);
      setText('[data-song-earnings]', NOT_REPORTED);
      setHidden('[data-song-breakdown]', false);
      setHidden('[data-song-publishing]', true);
      setHidden('[data-song-boosts]', true);
      setHidden('[data-song-boost]', true);
      setHidden('[data-song-edit]', true);
      markEditHref('');
      setHidden('[data-song-remove]', true);
      setHidden('[data-song-split-empty]', false);
      setHidden('[data-song-split-attest]', true);
      lastSplitPdf = '';
      setHidden('[data-song-split-preview]', true);
      setHidden('[data-song-split-download]', true);
      setHidden('[data-song-rejection]', true);
      setHidden('[data-song-qc-rejected]', true);
      mountLivePlayer(null);
      mountSongLinks(null);
      mountStoreStatus(null);
      setText('[data-song-codes]', 'UPC: Not assigned\nISRC: Not assigned');
      return;
    }

    var missingMaster = Array.isArray(release.tracks) && release.tracks.length && !storeReleaseHasAudio(release, draft);
    setHidden('[data-song-status]', !opts.error && !missingMaster);
    if (opts.error) setText('[data-song-status]', opts.error);
    else if (missingMaster) setText('[data-song-status]', AUDIO_REQUIRED_COPY);

    release = overlayPendingEdit(release, draft, me);
    var step = statusStep(release, draft);
    markLife(step);
    setText('[data-song-title]', release.title || 'Untitled');
    var stored = storedRelease(me, release);
    if (stored && stored.tonegrid_status && !(release && release.status)) {
      release.status = stored.tonegrid_status;
    }
    var merged = {};
    if (stored) Object.keys(stored).forEach(function (key) { merged[key] = stored[key]; });
    if (release) Object.keys(release).forEach(function (key) { merged[key] = release[key]; });
    var rawStatus = (release && (release.status || release.tonegrid_status))
      || (stored && (stored.tonegrid_status || stored.status))
      || step;
    var api = statusApi();
    var shown = (api && typeof api.displayInfo === 'function') ? api.displayInfo(merged, rawStatus) : null;
    var alertText = shown ? String(shown.alert || '').trim() : '';
    var rejection = String((release && release.rejection_reason) || (stored && stored.rejection_reason) || '').trim();
    var leftoverOnly = Boolean(rejection) && api && typeof api.isLeftoverQcLine === 'function'
      && rejection.split(/\n+/).map(function (line) { return line.trim(); }).filter(Boolean)
        .every(function (line) { return api.isLeftoverQcLine(line); });
    if (leftoverOnly && api && api.isQcRejected && api.isQcRejected(rawStatus)) rejection = '';
    if (leftoverOnly && api && api.isProblem && !api.isProblem(rawStatus)) rejection = '';
    var pillLabel = shown && shown.label ? shown.label : statusLabel(step);
    var needsFix = (shown && shown.group === 'needs_fix') || step === 'needs_fix'
      || (shown && shown.label === 'Needs fix' && !((shown && shown.group === 'qc_rejected') || step === 'qc_rejected'));
    var qcRejected = (shown && shown.group === 'qc_rejected') || step === 'qc_rejected';
    setText('[data-song-pill]', pillLabel);
    var pill = $('[data-song-pill]');
    if (pill && pill.classList) {
      pill.classList.toggle('pill-green', (shown && shown.live) || step === 'live');
      pill.classList.toggle('is-yellow', !needsFix && !qcRejected && !((shown && shown.live) || step === 'live') && (step === 'pending' || step === 'processing' || step === 'platform_qc'));
      pill.classList.toggle('is-red', needsFix || qcRejected);
    }
    setHidden('[data-song-rejection]', !needsFix);
    setHidden('[data-song-qc-rejected]', !qcRejected);
    setText('[data-song-rejection-reason]', !needsFix ? '' : (alertText || rejection || 'The store sent this release back. Fix the details and resubmit.'));
    setText('[data-song-qc-reason]', !qcRejected ? '' : (alertText || rejection || 'QC rejected this leftover.'));

    var artist = String(release.artist || draft.name || (me && me.artist) || '').trim();
    var meta = [artist, typeLabel(release.type), yearOf(release.release_date), release.genre].filter(Boolean);
    setText('[data-song-meta]', meta.join(' · '));
    var cover = '';
    if (global.PlaigroundCoverUrl && typeof global.PlaigroundCoverUrl.from === 'function') {
      cover = global.PlaigroundCoverUrl.from(release);
    } else {
      cover = String((release && (release.artwork_url || release.cover_art_url || release.cover_url)) || '').trim();
    }
    setCover(cover);
    var coverKey = (global.PlaigroundCoverUrl && typeof global.PlaigroundCoverUrl.objectKey === 'function')
      ? global.PlaigroundCoverUrl.objectKey(release) || global.PlaigroundCoverUrl.objectKey(draft)
      : String((release && release.artwork_object_key) || (draft && draft.artwork_object_key) || '').trim();
    if (!cover && coverKey && hopApi() && typeof hopApi().previewUrl === 'function') {
      hopApi().previewUrl(coverKey).then(function (url) {
        if (url) setCover(url);
      });
    }

    var summary = analytics.summary || {};
    var scoped = ((analytics.releases || []).filter(function (row) {
      return String(row.release_uuid || row.uuid || '').toLowerCase() === String(release.uuid || '').toLowerCase();
    })[0]) || {};
    var showStats = step === 'live';
    var streamCopy = showStats ? reportedStreams(analytics, scoped.streams) : NOT_REPORTED;
    var playCopy = lookup && statsApi() && typeof statsApi().publicPlayText === 'function'
      ? statsApi().publicPlayText(lookup)
      : '';
    if (showStats && streamCopy === NOT_REPORTED && playCopy) streamCopy = playCopy;
    setText('[data-song-streams]', streamCopy);
    setText('[data-song-earnings]', showStats ? reportedMoney(analytics, scoped.revenue_usd) : NOT_REPORTED);

    var dsps = analytics.dsps || [];
    setHidden('[data-song-breakdown]', false);
    renderDsps(dsps);

    var writers = splitWriters(release, draft, me);
    var storedSplit = storedRelease(me, release) || {};
    var splitRow = Object.assign({}, storedSplit, release || {});
    var splitApi = global.PlaigroundSplitSheets;
    var splitStatus = splitApi && typeof splitApi.signatureStatus === 'function'
      ? splitApi.signatureStatus(splitRow, draft)
      : '';
    var splitPdf = splitApi && typeof splitApi.existingPdf === 'function'
      ? splitApi.existingPdf(splitRow, draft)
      : '';
    var soloSheet = splitApi && typeof splitApi.isSoloOwned === 'function'
      ? splitApi.isSoloOwned(splitRow, draft)
      : writers.some(function (row) { return row.selfAttested; });
    var hasWriters = writers.some(function (row) { return row.name; }) || soloSheet;
    setHidden('[data-song-split-empty]', hasWriters);
    setHidden('[data-song-split-attest]', !soloSheet);
    if (soloSheet) {
      setText('[data-song-split-attest]', 'self-attested, no sheet required');
      setText('[data-song-split-status]', 'self-attested');
      var attestStatus = $('[data-song-split-status]');
      if (attestStatus) attestStatus.className = 'live';
      if (hasWriters) renderWriters(writers);
    } else if (hasWriters) {
      renderWriters(writers);
      var label = splitStatus === 'yes' ? 'yes' : splitStatus === 'pending' ? 'pending' : 'no';
      setText('[data-song-split-status]', label);
      var statusEl = $('[data-song-split-status]');
      if (statusEl) statusEl.className = splitStatus === 'yes' ? 'live' : 'wait';
    } else {
      setText('[data-song-split-status]', 'no');
    }
    var previewBtn = $('[data-song-split-preview]');
    var downloadBtn = $('[data-song-split-download]');
    lastSplitPdf = splitPdf;
    if (previewBtn) previewBtn.hidden = !splitPdf;
    if (downloadBtn) downloadBtn.hidden = !splitPdf;

    setHidden('[data-song-publishing]', !paid);
    setHidden('[data-song-boosts]', false);
    setHidden('[data-song-boost]', false);
    var id = releaseId(release);
    if (id && !release.uuid) release.uuid = id;
    markEditHref(id);
    setHidden('[data-song-edit]', qcRejected);
    setHidden('[data-song-remove]', !me || !id || step === 'taken_down' || step === 'removing');
    var boostCta = $('[data-song-boost]');
    if (boostCta) {
      boostCta.classList.toggle('is-off', !paid);
      if (paid) boostCta.removeAttribute('aria-disabled');
      else boostCta.setAttribute('aria-disabled', 'true');
    }
    if (global.PlaigroundMembership && typeof global.PlaigroundMembership.applyPlanCopy === 'function') {
      global.PlaigroundMembership.applyPlanCopy();
    }
    fillCatalogSelects();
    var panel = $('[data-release-edit]');
    var editing = Boolean(panel && !panel.hidden && !editClosed && lastEdit.release);
    if (editing && isLiveConfirmed(lastEdit.release, lastEdit.draft) && !isLiveConfirmed(release, draft)) {
      lastEdit.me = me;
      lastEdit.analytics = analytics;
    } else {
      var keepTracks = (lastEdit.release && lastEdit.release.tracks) || [];
      var keepAudio = Boolean(lastEdit.storeHasAudio);
      var keepCover = Boolean(lastEdit.storeHasCover);
      var nextRelease = release;
      if (nextRelease && (!nextRelease.tracks || !nextRelease.tracks.length) && keepTracks.length
        && String((lastEdit.release && lastEdit.release.uuid) || '') === String((nextRelease && nextRelease.uuid) || '')) {
        nextRelease = Object.assign({}, nextRelease, { tracks: keepTracks });
      }
      lastEdit = { me: me, draft: draft, release: nextRelease, analytics: analytics };
      lastEdit.storeHasAudio = keepAudio || storeReleaseHasAudio(nextRelease, draft);
      lastEdit.storeHasCover = keepCover || storeReleaseHasCover(nextRelease, draft);
    }
    var playerRelease = Object.assign({}, release, { status: step });
    mountLivePlayer(playerRelease);
    mountSongLinks(playerRelease);
    mountStoreStatus(release, lookup);
    setText('[data-song-codes]', codesText(release));
    var panelOpen = Boolean(panel && !panel.hidden && !editClosed);
    if (queryEdit() && !editClosed && !panelOpen) {
      if (isUnsubmittedDraft(release, draft)) {
        try {
          if (global.location) global.location.replace('releases.html');
        } catch (err) {}
        return;
      }
      openEdit({ me: me, draft: draft, release: release });
    }
  }

  function mountLivePlayer(release) {
    var host = $('[data-song-player]');
    var api = global.PlaigroundLivePlayer;
    if (!host || !api) return;
    api.mount(host, release);
  }

  function mountSongLinks(release) {
    var panel = $('[data-song-links]');
    var list = $('[data-song-link-list]');
    var api = global.PlaigroundLivePlayer;
    if (!panel) return;
    var info = api && typeof api.mountLinks === 'function'
      ? api.mountLinks(list, release)
      : { live: false, links: [] };
    var show = Boolean(info && info.live && info.links && info.links.length);
    setHidden('[data-song-links]', !show);
  }

  function codesText(release) {
    var upc = String((release && release.upc) || '').trim();
    var isrcs = [];
    var seen = {};
    function pushIsrc(value) {
      var code = String(value || '').trim();
      if (!code || seen[code]) return;
      seen[code] = true;
      isrcs.push(code);
    }
    pushIsrc(release && release.isrc);
    ((release && release.tracks) || []).forEach(function (track) {
      pushIsrc(track && track.isrc);
    });
    return 'UPC: ' + (upc || 'Not assigned') + '\nISRC: ' + (isrcs.length ? isrcs.join(', ') : 'Not assigned');
  }

  function checkedCopy(iso) {
    var api = statsApi();
    if (api && typeof api.formatChecked === 'function') return api.formatChecked(iso);
    return String(iso || '').slice(0, 10);
  }

  function mountStoreStatus(release, lookup) {
    var list = $('[data-song-stores-list]');
    var empty = $('[data-song-stores-empty]');
    var api = global.PlaigroundLivePlayer;
    var rows = [];
    if (lookup && Array.isArray(lookup.stores) && lookup.stores.length) {
      rows = lookup.stores;
      if (list) {
        list.textContent = '';
        rows.forEach(function (row) {
          var line = document.createElement('div');
          line.className = 'song-store-status-row';
          var name = document.createElement('span');
          name.textContent = row.name || 'Store';
          var st = document.createElement('span');
          st.textContent = row.status || 'Not delivered';
          if (row.status === 'Live') st.className = 'live';
          if (row.status === 'Not delivered') st.className = 'wait';
          line.appendChild(name);
          line.appendChild(st);
          if (row.url) {
            var link = document.createElement('a');
            link.href = row.url;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            link.textContent = 'Open';
            line.appendChild(link);
          }
          var stats = document.createElement('span');
          stats.className = 'song-store-stats';
          if (row.stats) {
            stats.textContent = row.stats + (row.checked_at ? (', checked ' + checkedCopy(row.checked_at)) : '');
          } else {
            stats.textContent = NOT_REPORTED;
          }
          line.appendChild(stats);
          list.appendChild(line);
        });
      }
    } else if (list && api && typeof api.mountStoreStatus === 'function') {
      rows = api.mountStoreStatus(list, release) || [];
    } else if (list && api && typeof api.pickDeliveries === 'function') {
      rows = api.pickDeliveries(release && release.deliveries) || [];
    }
    var show = Boolean(rows.length);
    if (list) list.hidden = !show;
    if (empty) empty.hidden = show;
  }

  function loadStoreLookup(release) {
    if (!release) return Promise.resolve(null);
    var isrc = String(release.isrc || '').trim();
    if (!isrc && Array.isArray(release.tracks) && release.tracks[0]) isrc = String(release.tracks[0].isrc || '').trim();
    return fetch('/api/me?action=store-lookup', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: 'release',
        refresh: false,
        release: {
          uuid: release.uuid,
          upc: release.upc,
          isrc: isrc,
          title: release.title,
          artist: release.artist,
          release_date: release.release_date,
          deliveries: release.deliveries || [],
          status: release.status,
        },
      }),
    }).then(function (response) {
      return response.json().then(function (body) {
        return response.ok ? body : null;
      }).catch(function () { return null; });
    }).catch(function () { return null; });
  }

  function load() {
    if (!$('[data-song-title]')) return Promise.resolve(null);
    if (!queryId()) {
      try { global.location.href = 'releases.html'; } catch (err) {}
      return Promise.resolve({ redirect: 'releases.html' });
    }
    setText('[data-song-status]', 'Loading release…');
    setHidden('[data-song-status]', false);
    showSongRetry(false);
    var draft = readDraft();
    return loadMe().then(function (me) {
      return Promise.all([
        getJson(RELEASES_URL),
        getJson(ANALYTICS_URL + (queryId() ? ('?release_uuid=' + encodeURIComponent(queryId())) : '')),
      ]).then(function (results) {
        var list = results[0];
        var analytics = results[1];
        var error = '';
        var retryable = false;
        if (list.status === 401) error = 'Sign in to see this release.';
        else if (list.status === 503 || (list.data && list.data.configured === false)) error = 'Catalog sync is not configured yet.';
        else if (isHangLoad(list)) {
          error = catalogTimeoutMessage();
          retryable = true;
        }
        else if (!list.ok && list.status) {
          error = sanitizePartnerCopy(list.data.error || 'Could not load this release.');
          retryable = list.status >= 500;
        }
        var release = pickRelease((list.ok && list.data.releases) || [], me, draft);
        function mergeStoreRow(current, one) {
          if (!one || !one.ok || !one.data) return current;
          var payload = one.data;
          var row = payload;
          if (payload.release && typeof payload.release === 'object') {
            row = Object.assign({}, payload, payload.release);
          }
          var extra = tracksFromPayload(payload);
          if (row.uuid || row.title || row.artwork_url || extra.length) {
            var next = Object.assign({}, current || {}, row);
            if (extra.length) next.tracks = extra;
            return next;
          }
          return current;
        }
        function finish(nextRelease, nextError) {
          if (isGoldenEraRelease((nextRelease && nextRelease.uuid) || queryId())) {
            stripGoldenEraLeftoverArtwork((nextRelease && nextRelease.uuid) || queryId());
          }
          var currentDraft = readDraft();
          nextRelease = overlayPendingEdit(nextRelease, currentDraft, me);
          showSongRetry(retryable);
          render({
            me: me,
            draft: currentDraft,
            release: nextRelease,
            analytics: analytics.ok ? analytics.data : {},
            error: nextError,
            lookup: lastLookup,
          });
          return loadStoreLookup(nextRelease).then(function (lookup) {
            lastLookup = lookup;
            render({
              me: me,
              draft: currentDraft,
              release: nextRelease,
              analytics: analytics.ok ? analytics.data : {},
              error: nextError,
              lookup: lookup,
            });
            return nextRelease;
          });
        }
        if (release && queryId() && String(release.uuid).toLowerCase() === queryId().toLowerCase() && release.artwork_url == null) {
          return getJson(RELEASES_URL + '/' + encodeURIComponent(release.uuid)).then(function (one) {
            if (isHangLoad(one) && !error) {
              error = catalogTimeoutMessage();
              retryable = true;
            }
            return finish(mergeStoreRow(release, one), error);
          });
        }
        if (release && !release.artwork_url && release.uuid) {
          return getJson(RELEASES_URL + '/' + encodeURIComponent(release.uuid)).then(function (one) {
            if (isHangLoad(one) && !error) {
              error = catalogTimeoutMessage();
              retryable = true;
            }
            return finish(mergeStoreRow(release, one), error);
          });
        }
        if (release && release.uuid && !isRemovedCatalogRow(release.uuid) && (releaseMissingTracks(release) || !storeReleaseHasAudio(release, draft))) {
          return getJson(RELEASES_URL + '/' + encodeURIComponent(release.uuid)).then(function (one) {
            if (isHangLoad(one) && !error) {
              error = catalogTimeoutMessage();
              retryable = true;
            }
            return finish(mergeStoreRow(release, one), error);
          });
        }
        if (!release && queryId()) {
          return getJson(RELEASES_URL + '/' + encodeURIComponent(queryId())).then(function (one) {
            if (one.status === 404) {
              try { global.location.href = 'releases.html'; } catch (err) {}
              return { redirect: 'releases.html', gone: true };
            }
            if (isHangLoad(one) && !error) {
              error = catalogTimeoutMessage();
              retryable = true;
            }
            var oneRow = (one.ok && one.data) ? one.data : null;
            if (oneRow && (oneRow.uuid || oneRow.title)) {
              return finish(oneRow, error);
            }
            return finish(release, error || 'No release on this account yet.');
          });
        }
        return finish(release, error || (release ? '' : 'No release on this account yet.'));
      });
    }).catch(function () {
      showSongRetry(true);
      render({ draft: draft, error: catalogTimeoutMessage() });
      return null;
    });
  }

  function parseSave(response) {
    return response.json().then(function (data) {
      return { ok: response.ok, status: response.status, data: data || {} };
    }).catch(function () {
      return { ok: false, status: response.status, data: { error: 'The store rejected the edit.' } };
    });
  }

  function sendJson(url, method, body) {
    return withCatalogTimeout(function (signal) {
      var opts = {
        method: method,
        credentials: 'same-origin',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: body == null ? undefined : JSON.stringify(body),
      };
      if (signal) opts.signal = signal;
      return fetch(url, opts).then(parseSave);
    });
  }

  function hopApi() {
    try {
      if (typeof PlaigroundObjectHop !== 'undefined' && PlaigroundObjectHop) return PlaigroundObjectHop;
    } catch (err) {}
    return global.PlaigroundObjectHop || null;
  }

  function hopPut(kind, file) {
    var api = hopApi();
    if (!api || typeof api.put !== 'function' || !file) {
      return Promise.reject(new Error(kind === 'audio' ? 'We could not send the audio.' : 'We could not finish this step.'));
    }
    return api.put(kind, file);
  }

  function editAlreadyQueued(release, draft) {
    var status = String((release && release.status) || (draft && (draft.tonegrid_status || draft.status)) || '').toLowerCase();
    if (draft && (draft.submitted === true || draft.submitted === 'true')) return true;
    if (status === 'pending' || status === 'processing' || status === 'approved' || status === 'live' || status === 'delivered') return true;
    return status === 'signatures' || status === 'awaiting_signature' || status === 'awaiting signatures';
  }

  function isNonBlockingEditSubmit(result) {
    var data = (result && result.data) || {};
    var code = String(data.code || '');
    var err = String(data.error || data.message || '');
    if (code === 'SIGNWELL_REQUIRED' || code === 'SIGNWELL_UNSIGNED' || code === 'SIGNWELL_TRIAL') return true;
    return /create the split sheet|split sheet|unsigned|awaiting sign|already submitted|already pending/i.test(err);
  }

  function showEditRetry(show) {
    var retry = $('[data-edit-retry]');
    if (!retry) return;
    retry.hidden = !show;
  }

  function goEditSubmitted(id, hops, nextStatus) {
    setEditError('');
    showEditRetry(false);
    var href = 'edit-submitted.html' + (id ? ('?id=' + encodeURIComponent(id)) : '');
    try { global.location.href = href; } catch (err) {}
    return { ok: true, created: false, hops: hops, releaseId: id, status: nextStatus, redirect: href };
  }

  function isCreateReleaseUrl(url, method) {
    if (String(method || '').toUpperCase() !== 'POST') return false;
    var path = String(url || '').split('?')[0].replace(/\/$/, '');
    return /\/api\/tonegrid\/releases$/.test(path) || /\/api\/tonegrid\/artists$/.test(path);
  }

  function setEditError(text) {
    setText('[data-edit-error]', text || '');
    setHidden('[data-edit-error]', !text);
  }

  function setFieldWhy(name, text) {
    var el = $('[data-edit-why="' + name + '"]');
    if (!el) return;
    el.textContent = text || '';
    el.hidden = !text;
  }

  function lockControl(el, whyName, reason) {
    if (el) {
      el.disabled = true;
      if (el.setAttribute) el.setAttribute('aria-disabled', 'true');
      var field = el.closest ? el.closest('.field') : null;
      if (field && field.classList) field.classList.add('is-locked');
    }
    if (whyName && reason) setFieldWhy(whyName, reason);
  }

  function unlockControl(el, whyName, reason) {
    if (el) {
      el.disabled = false;
      if (el.removeAttribute) {
        el.removeAttribute('disabled');
        el.removeAttribute('aria-disabled');
      }
      var field = el.closest ? el.closest('.field') : null;
      if (field && field.classList) field.classList.remove('is-locked');
    }
    if (whyName) setFieldWhy(whyName, reason || '');
  }

  function applyToneGridError(result, whyName, el) {
    var message = sanitizePartnerCopy((result && result.data && result.data.error) || 'The store rejected the edit.', result && result.status);
    if (el || whyName) lockControl(el, whyName, message);
    return message;
  }

  function storePickRoot() {
    return $('[data-store-pick]') || $('[data-edit-stores]');
  }

  function selectedStores() {
    var root = storePickRoot();
    if (root && global.PlaigroundStorePick && typeof global.PlaigroundStorePick.selected === 'function') {
      return global.PlaigroundStorePick.selected(root);
    }
    var host = $('[data-edit-stores]');
    if (!host || !host.querySelectorAll) return [];
    return Array.prototype.slice.call(host.querySelectorAll('input[type="checkbox"]:checked')).map(function (box) {
      return box.value;
    });
  }

  function fillStores(stores, selected) {
    var root = storePickRoot();
    if (root && global.PlaigroundStorePick && typeof global.PlaigroundStorePick.bind === 'function') {
      global.PlaigroundStorePick.bind(root, {
        stores: stores,
        selected: selected && selected.length ? selected : null,
      });
      return;
    }
    var host = $('[data-edit-stores]');
    if (!host) return;
    host.textContent = '';
    var picked = {};
    var allOn = !selected || !selected.length;
    (selected || []).forEach(function (slug) { picked[String(slug).toLowerCase()] = true; });
    (stores || []).forEach(function (row) {
      var slug = typeof row === 'string' ? row : row.slug;
      if (!slug) return;
      var label = document.createElement('label');
      label.className = 'store-pick-item';
      var box = document.createElement('input');
      box.type = 'checkbox';
      box.className = 'store-pick-box';
      box.value = slug;
      box.checked = allOn || Boolean(picked[slug.toLowerCase()]);
      var name = document.createElement('span');
      name.className = 'store-pick-name';
      name.textContent = row.name || slug;
      label.appendChild(box);
      label.appendChild(name);
      host.appendChild(label);
    });
  }

  function selectedExplicit() {
    var on = document.querySelector('[data-edit-explicit] [data-explicit].on');
    return Boolean(on && on.getAttribute('data-explicit') === 'true');
  }

  function selectedMadeHow() {
    var on = document.querySelector('[data-edit-made-how].on');
    return on ? on.getAttribute('data-edit-made-how') : '';
  }

  function setExplicit(on) {
    $all('[data-edit-explicit] [data-explicit]').forEach(function (el) {
      var yes = el.getAttribute('data-explicit') === 'true';
      if (el.classList && el.classList.toggle) el.classList.toggle('on', Boolean(on) === yes);
    });
  }

  function setMadeHow(value) {
    $all('[data-edit-made-how]').forEach(function (el) {
      if (el.classList && el.classList.toggle) el.classList.toggle('on', el.getAttribute('data-edit-made-how') === value);
    });
  }

  function persistEditReleaseDate(dateEl, opts) {
    opts = opts || {};
    if (!dateEl) return '';
    var raw = String(dateEl.value || '').trim();
    var picked = toIsoDate(raw);
    var release = lastEdit && lastEdit.release;
    var releaseId = release && release.uuid;
    var existing = toIsoDate(release && release.release_date);
    if (!raw && opts.ignoreEmpty) {
      var kept = toIsoDate(readDraft().release_date) || existing;
      if (kept && !dateEl.value) dateEl.value = kept;
      markEditDateState(dateEl, dateEl.value || kept, existing);
      return toIsoDate(dateEl.value) || kept || '';
    }
    if (picked) {
      if (dateEl.value !== picked) dateEl.value = picked;
      markEditDateState(dateEl, picked, existing);
      if (releaseId) writeDraftFor(releaseId, { release_date: picked });
      return picked;
    }
    if (opts.snapIfEmpty) {
      var snap = (existing && existing < minSubmitDate()) ? existing : minSubmitDate();
      dateEl.value = snap;
      markEditDateState(dateEl, snap, existing);
      if (releaseId) writeDraftFor(releaseId, { release_date: snap });
      return snap;
    }
    markEditDateState(dateEl, '', existing);
    return '';
  }

  function collectSchedule() {
    var preorderOn = $('#edit-preorder-on');
    var timeOn = $('#edit-time-on');
    var preorderEl = $('#edit-preorder-date');
    var timeEl = $('#edit-release-time');
    var zoneEl = $('#edit-release-timezone');
    var releaseDate = persistEditReleaseDate($('#edit-release-date'), { ignoreEmpty: true });
    var selectPreorder = Boolean(preorderOn && preorderOn.checked);
    var defineTime = Boolean(timeOn && timeOn.checked);
    if (preorderEl) {
      preorderEl.min = todayUtc();
      if (releaseDate) preorderEl.max = releaseDate;
      else if (preorderEl.removeAttribute) preorderEl.removeAttribute('max');
    }
    setSwitch(preorderOn, selectPreorder);
    setSwitch(timeOn, defineTime);
    setPanel($('#edit-preorder-panel'), selectPreorder);
    setPanel($('#edit-time-panel'), defineTime);
    return {
      select_preorder: selectPreorder,
      preorder_date: selectPreorder ? toIsoDate(preorderEl && preorderEl.value) : '',
      define_time: defineTime,
      release_time: timeEl ? String(timeEl.value || '').trim() : '',
      release_timezone: zoneEl ? String(zoneEl.value || '').trim() : '',
      release_date: releaseDate,
    };
  }

  function openNativeDatePicker(dateEl) {
    if (!dateEl || dateEl.disabled || typeof dateEl.showPicker !== 'function') return;
    try {
      dateEl.showPicker();
    } catch (err) {
      /* Safari throws if the sheet is already open or the call is not from a gesture. */
    }
  }

  function bindNativeDatePicker(dateEl) {
    if (!dateEl || !dateEl.addEventListener) return dateEl;
    if (dateEl.type !== 'time') {
      dateEl.type = 'date';
      if (dateEl.setAttribute) dateEl.setAttribute('type', 'date');
    }
    dateEl.addEventListener('click', function () {
      openNativeDatePicker(dateEl);
    });
    return dateEl;
  }

  function bindSchedule() {
    ['edit-preorder-on', 'edit-time-on', 'edit-preorder-date', 'edit-release-time', 'edit-release-timezone', 'edit-release-date'].forEach(function (id) {
      var el = $('#' + id);
      if (!el || !el.addEventListener) return;
      if (id === 'edit-release-date' || id === 'edit-preorder-date') bindNativeDatePicker(el);
      el.addEventListener('change', function () {
        if (id === 'edit-release-date') persistEditReleaseDate(el, { ignoreEmpty: true });
        collectSchedule();
      });
      el.addEventListener('input', function () {
        if (id === 'edit-release-date') persistEditReleaseDate(el, { ignoreEmpty: true });
        collectSchedule();
      });
    });
  }

  function syncLanguageField(instrumental) {
    var field = $('[data-language-field]');
    if (!field) return;
    field.hidden = Boolean(instrumental);
    if (field.classList && field.classList.toggle) field.classList.toggle('is-hidden', Boolean(instrumental));
  }

  function syncLyricsField(instrumental) {
    var field = $('[data-edit-lyrics-field]');
    if (!field) return;
    field.hidden = Boolean(instrumental);
    if (field.classList && field.classList.toggle) field.classList.toggle('is-hidden', Boolean(instrumental));
  }

  function selectedEditLyrics(instrumental) {
    if (instrumental) return '';
    var el = $('#edit-lyrics');
    return el ? String(el.value || '') : '';
  }

  function fillCatalogSelects() {
    var catalog = global.PlaigroundUploadCatalog;
    if (catalog && typeof catalog.fillUploadSelects === 'function') {
      try { catalog.fillUploadSelects(document); } catch (err) {}
    }
    var genre = $('#edit-genre');
    var language = $('#edit-language');
    if (catalog && genre && genre.options && genre.options.length < 3 && catalog.GENRES) {
      catalog.GENRES.forEach(function (name) {
        var opt = document.createElement('option');
        opt.value = name;
        opt.textContent = name;
        genre.appendChild(opt);
      });
    }
    if (catalog && language && language.options && language.options.length < 3 && catalog.LANGUAGES) {
      catalog.LANGUAGES.forEach(function (row) {
        var opt = document.createElement('option');
        opt.value = row.code;
        opt.textContent = row.name;
        language.appendChild(opt);
      });
    }
    if (catalog && (typeof catalog.ensureTypeahead === 'function' || typeof catalog.bindTypeahead === 'function')) {
      var bind = catalog.ensureTypeahead || catalog.bindTypeahead;
      try {
        if (genre && catalog.GENRES) bind.call(catalog, genre, catalog.GENRES, function (name) { return name; }, function (name) { return name; });
        if (language && catalog.LANGUAGES) {
          bind.call(catalog, language, catalog.LANGUAGES, function (row) { return row.code; }, function (row) { return row.name; });
        }
      } catch (err) {}
    }
  }

  function syncCatalogValues() {
    var catalog = global.PlaigroundUploadCatalog;
    if (!catalog || typeof catalog.syncTypeahead !== 'function') return;
    catalog.syncTypeahead($('#edit-genre'));
    catalog.syncTypeahead($('#edit-language'));
  }

  function setCatalogValue(select, value) {
    var catalog = global.PlaigroundUploadCatalog;
    if (catalog && typeof catalog.setTypeaheadValue === 'function') {
      return catalog.setTypeaheadValue(select, value);
    }
    if (select) select.value = value || '';
    return select ? select.value : '';
  }

  function typeaheadTypedValue(select, fallbackId) {
    if (!select) return '';
    var input = select.parentNode && select.parentNode.querySelector
      ? select.parentNode.querySelector('.typeahead-input')
      : null;
    if (!input && typeof document !== 'undefined' && document.getElementById) {
      input = document.getElementById(fallbackId || (select.id ? select.id + '-type' : ''));
    }
    return input ? String(input.value || '').trim() : '';
  }

  function pickedGenre(fallback) {
    var select = $('#edit-genre');
    var typed = typeaheadTypedValue(select, 'edit-genre-type');
    var selected = select ? String(select.value || '').trim() : '';
    var raw = typed || selected;
    var catalog = global.PlaigroundUploadCatalog;
    if (catalog && typeof catalog.canonicalCatalogValue === 'function') {
      var canon = catalog.canonicalCatalogValue(select, raw);
      if (canon === '') return '';
      if (canon) return canon;
      if (typed && selected && typed !== selected) {
        canon = catalog.canonicalCatalogValue(select, selected);
        if (canon) return canon;
      }
      var keep = String(fallback || '').trim();
      if (keep && raw && keep.toLowerCase() === raw.toLowerCase()) return keep;
      return null;
    }
    return raw;
  }

  function pickedLanguage(instrumental) {
    if (instrumental) return '';
    var select = $('#edit-language');
    var typed = typeaheadTypedValue(select, 'edit-language-type');
    var selected = select ? String(select.value || '').trim() : '';
    var raw = typed || selected;
    var catalog = global.PlaigroundUploadCatalog;
    if (catalog && typeof catalog.canonicalCatalogValue === 'function') {
      var canon = catalog.canonicalCatalogValue(select, raw);
      if (canon) return String(canon).toLowerCase();
      if (typed && selected && typed !== selected) {
        canon = catalog.canonicalCatalogValue(select, selected);
        if (canon) return String(canon).toLowerCase();
      }
      return '';
    }
    if (catalog && catalog.LANGUAGES && catalog.LANGUAGES.length) {
      var low = raw.toLowerCase();
      var i;
      for (i = 0; i < catalog.LANGUAGES.length; i += 1) {
        var row = catalog.LANGUAGES[i];
        if (row && (row.code === low || String(row.name || '').toLowerCase() === low)) {
          return String(row.code || '').toLowerCase();
        }
      }
      return '';
    }
    return raw.toLowerCase();
  }

  function audioAllowed(file) {
    if (!file) return Promise.resolve(true);
    var accept = global.PlaigroundAudioAccept;
    if (accept && typeof accept.fileLooksAllowed === 'function') return accept.fileLooksAllowed(file);
    var name = String(file.name || '').toLowerCase();
    var type = String(file.type || '').toLowerCase();
    return Promise.resolve(/\.(wav|flac|mp3|mpeg|mpga)$/.test(name) || /audio\/(wav|x-wav|wave|flac|x-flac|mpeg|mp3|x-mpeg|x-mp3|mpeg3|mpg)/.test(type));
  }

  function audioNeedsChunks(file) {
    return Boolean(file && Number(file.size) > PLATFORM_AUDIO_BYTES && typeof file.slice === 'function');
  }

  function newAudioUploadId() {
    try {
      if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
      }
    } catch (err) {}
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (ch) {
      var r = Math.random() * 16 | 0;
      var v = ch === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  function postTrackAudio(trackId, audio) {
    var url = '/api/tonegrid/tracks/' + encodeURIComponent(trackId) + '/audio';
    function sendOnce(body, headers) {
      return withCatalogTimeout(function (signal) {
        var opts = {
          method: 'POST',
          credentials: 'same-origin',
          headers: headers,
          body: body,
        };
        if (signal) opts.signal = signal;
        return fetch(url, opts).then(parseSave);
      }, audioPostTimeoutMs());
    }
    if (!audioNeedsChunks(audio)) {
      var audioForm = new FormData();
      audioForm.append('audio', audio, audio.name || 'audio.wav');
      return sendOnce(audioForm, { Accept: 'application/json' });
    }
    var size = Number(audio.size) || 0;
    var count = Math.max(2, Math.ceil(size / AUDIO_CHUNK_BYTES));
    var uploadId = newAudioUploadId();
    var index = 0;
    function next() {
      if (index >= count) return Promise.resolve({ ok: true, status: 200, data: {} });
      var start = index * AUDIO_CHUNK_BYTES;
      var end = Math.min(size, start + AUDIO_CHUNK_BYTES);
      var part = audio.slice(start, end, audio.type || 'application/octet-stream');
      var body = new FormData();
      body.append('audio', part, audio.name || 'audio.wav');
      var headers = {
        Accept: 'application/json',
        'x-plaiground-upload-id': uploadId,
        'x-plaiground-chunk-index': String(index),
        'x-plaiground-chunk-count': String(count),
        'x-plaiground-filename': audio.name || 'audio.wav',
        'x-plaiground-total-bytes': String(size),
      };
      if (audio.type) headers['x-plaiground-mime'] = audio.type;
      var thisIndex = index;
      index += 1;
      return sendOnce(body, headers).then(function (result) {
        if (!result || !result.ok) return result;
        if (thisIndex >= count - 1) return result;
        return next();
      });
    }
    return next();
  }

  function currentEditState() {
    return lastEdit || {};
  }

  var lastEdit = { me: null, draft: {}, release: null, analytics: {} };
  var lastLookup = null;
  var editClosed = false;

  function openEdit(opts) {
    opts = opts || {};
    var panel = $('[data-release-edit]');
    var release = opts.release || lastEdit.release;
    var draft = opts.draft || lastEdit.draft || {};
    var me = opts.me || lastEdit.me;
    var id = releaseId(release);
    if (release && id && !release.uuid) release.uuid = id;
    if (!panel) {
      showSongError('Could not open the editor on this page.');
      return false;
    }
    if (!id) {
      showSongError('This release has no store ID yet, so it cannot be edited.');
      return false;
    }
    if (lastEdit.release && releaseId(lastEdit.release) !== id) {
      lastEdit.storeHasAudio = false;
      lastEdit.storeHasCover = false;
    }
    lastEdit = {
      me: me,
      draft: draft,
      release: release,
      analytics: opts.analytics || lastEdit.analytics || {},
      storeHasAudio: storeReleaseHasAudio(release, draft) || Boolean(lastEdit.storeHasAudio),
      storeHasCover: storeReleaseHasCover(release, draft) || Boolean(lastEdit.storeHasCover),
    };
    editClosed = false;
    syncEditTroubleshoot();
    panel.hidden = false;
    if (panel.classList && panel.classList.toggle) panel.classList.toggle('is-hidden', false);
    panel.setAttribute('data-release-id', id);
    markEditHref(id);
    setText('[data-edit-status]', statusLabel(statusStep(release, draft)));
    fillCatalogSelects();
    var title = $('#edit-title');
    var artist = $('#edit-artist');
    var featured = $('#edit-featured');
    var genre = $('#edit-genre');
    var language = $('#edit-language');
    var price = $('#edit-price');
    var dateEl = $('#edit-release-date');
    var inst = $('#edit-instrumental');
    var lyrics = $('#edit-lyrics');
    var track = (release.tracks && release.tracks[0]) || {};
    if (title) title.value = release.title || draft.title || '';
    if (artist) {
      artist.value = String(release.artist || draft.artist || draft.name || (me && me.artist) || '').trim();
      artist.disabled = false;
      if (artist.removeAttribute) {
        artist.removeAttribute('disabled');
        artist.removeAttribute('aria-disabled');
      }
      var artistField = artist.closest ? artist.closest('.field') : null;
      if (artistField && artistField.classList) artistField.classList.remove('is-locked');
    }
    if (featured) featured.value = String(draft.featured || '').trim();
    var labelEl = $('#edit-label');
    if (labelEl) {
      var storedLabel = String(release.label || release.record_label || draft.label || '').trim();
      labelEl.value = (storedLabel && storedLabel !== 'PLAIGROUND') ? storedLabel : 'PLAIGROUND';
    }
    if (genre) {
      genre.disabled = false;
      if (genre.removeAttribute) {
        genre.removeAttribute('disabled');
        genre.removeAttribute('aria-disabled');
      }
      var genreField = genre.closest ? genre.closest('.field') : null;
      if (genreField && genreField.classList) genreField.classList.remove('is-locked');
    }
    if (language) {
      language.disabled = false;
      if (language.removeAttribute) {
        language.removeAttribute('disabled');
        language.removeAttribute('aria-disabled');
      }
      var languageField = language.closest ? language.closest('.field') : null;
      if (languageField && languageField.classList) languageField.classList.remove('is-locked');
    }
    setCatalogValue(genre, release.genre || draft.genre || '');
    setCatalogValue(language, release.language || track.language || draft.language || '');
    syncCatalogValues();
    if (price) price.value = draft.price || '';
    if (inst) inst.checked = Boolean(draft.instrumental);
    if (lyrics) lyrics.value = String(draft.lyrics != null ? draft.lyrics : (release.lyrics || (track && track.lyrics) || ''));
    syncLanguageField(inst && inst.checked);
    syncLyricsField(inst && inst.checked);
    var existingDate = toIsoDate(release.release_date || draft.release_date);
    if (dateEl) {
      dateEl.type = 'date';
      // Do not set min to the 7-day lock. IOS clears any tap below min.
      if (existingDate && existingDate < todayLocal()) dateEl.min = existingDate;
      else {
        dateEl.min = '';
        if (dateEl.removeAttribute) dateEl.removeAttribute('min');
      }
      if (dateEl.setAttribute) dateEl.setAttribute('aria-describedby', 'edit-release-date-hint');
      dateEl.value = existingDate || '';
      markEditDateState(dateEl, existingDate, existingDate);
    }
    var preorderOn = $('#edit-preorder-on');
    var timeOn = $('#edit-time-on');
    var preorderEl = $('#edit-preorder-date');
    var timeEl = $('#edit-release-time');
    var zoneEl = $('#edit-release-timezone');
    setSwitch(preorderOn, truthyFlag(draft.select_preorder, Boolean(toIsoDate(draft.preorder_date))));
    setSwitch(timeOn, truthyFlag(draft.define_time, true));
    if (preorderEl) preorderEl.value = toIsoDate(draft.preorder_date);
    if (timeEl) timeEl.value = draft.release_time || timeEl.value || '00:00';
    if (zoneEl && draft.release_timezone) zoneEl.value = draft.release_timezone;
    collectSchedule();
    setExplicit(track.explicit === true || draft.explicit === true);
    var attest = $('[data-edit-attest]');
    if (attest) {
      var haveAttest = Boolean(draft.made_how);
      attest.hidden = !haveAttest;
      if (haveAttest) setMadeHow(draft.made_how);
    }
    var writers = splitWriters(release, draft, me);
    var splitCopy = $('[data-edit-splits-copy]');
    if (splitCopy) {
      splitCopy.textContent = writers.length
        ? ('Splits stay on this release · ' + writers.map(function (row) { return row.name; }).join(', ') + '.')
        : 'No split sheet on file for this release.';
    }
    var audioEl = $('#edit-audio');
    var trackId = firstTrackId(release, draft);
    var draftOnStore = isStoreDraft(release, draft);
    var pendingOnStore = storeStatusOf(release, draft) === 'pending';
    var knownStoreAudio = editHasStoreAudio(release, draft);
    var knownMissingAudio = Array.isArray(release.tracks) && release.tracks.length && !knownStoreAudio;
    if (audioEl && (trackId || draftOnStore || pendingOnStore)) {
      unlockControl(
        audioEl,
        'audio',
        knownStoreAudio
          ? editAudioReplaceHint(release, draft)
          : (knownMissingAudio ? AUDIO_REQUIRED_COPY : '')
      );
      if (trackId) audioEl.setAttribute('data-track-id', trackId);
      else if (audioEl.removeAttribute) audioEl.removeAttribute('data-track-id');
    } else if (audioEl) {
      lockControl(audioEl, 'audio', 'This release has no track ID yet, so audio cannot be replaced.');
    }
    if (isGoldenEraRelease(id) && (!trackId || !catalogPrefixMatch(trackId, GOLDEN_ERA_TRACK))) {
      resolvePendingTrackId(id, release, draft, trackId).then(function (ready) {
        if (!ready || !catalogPrefixMatch(ready, GOLDEN_ERA_TRACK)) return;
        if ($('#edit-audio')) $('#edit-audio').setAttribute('data-track-id', ready);
        writeDraftFor(id, { track_id: ready });
      });
    }
    getJson('/api/tonegrid/stores').then(function (result) {
      fillStores((result.ok && result.data && result.data.stores) || [], release.dsps || draft.dsps || []);
    });
    setEditError('');
    ['title', 'genre', 'language', 'release_date', 'stores', 'artwork'].forEach(function (name) {
      setFieldWhy(name, '');
    });
    if (knownMissingAudio) {
      setEditError(AUDIO_REQUIRED_COPY);
      setFieldWhy('audio', AUDIO_REQUIRED_COPY);
    }
    if (!editHasStoreCover(release, draft)) {
      setFieldWhy('artwork', COVER_REQUIRED_COPY);
      if (knownStoreAudio) setEditError(COVER_REQUIRED_COPY);
    }
    refreshEditStoreAssets(id).then(function () {
      if (editClosed || releaseId(lastEdit.release) !== id) return;
      paintEditMediaHints(lastEdit.release, lastEdit.draft);
    });
    try {
      if (global.history && global.history.replaceState) {
        global.history.replaceState({}, '', editHref(id));
      }
    } catch (err) {}
    if (typeof panel.scrollIntoView === 'function') {
      try { panel.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (err) {
        try { panel.scrollIntoView(true); } catch (inner) {}
      }
    }
    return true;
  }

  function beginEdit(event) {
    var release = lastEdit.release;
    var id = releaseId(release);
    if (!id) {
      if (event && event.preventDefault) event.preventDefault();
      showSongError('This release has no store ID yet, so it cannot be edited.');
      return false;
    }
    if (!release) {
      release = { uuid: id, title: '', type: 'single', status: 'pending' };
      lastEdit.release = release;
    } else if (!release.uuid) {
      release.uuid = id;
    }
    var opened = openEdit(lastEdit);
    if (opened && event && event.preventDefault) event.preventDefault();
    return opened;
  }

  function closeEdit() {
    editClosed = true;
    if (coverPreview) coverPreview.clear();
    var panel = $('[data-release-edit]');
    if (!panel) return;
    panel.hidden = true;
    if (panel.classList && panel.classList.toggle) panel.classList.toggle('is-hidden', true);
    try {
      var id = queryId() || (lastEdit.release && lastEdit.release.uuid) || '';
      if (global.history && global.history.replaceState) {
        global.history.replaceState({}, '', id ? ('song.html?id=' + encodeURIComponent(id)) : 'song.html');
      }
    } catch (err) {}
  }

  function stayOnRelease(releaseId) {
    var id = String(releaseId || '').trim();
    try {
      if (global.history && global.history.replaceState) {
        global.history.replaceState({}, '', id ? ('song.html?id=' + encodeURIComponent(id)) : 'song.html');
      }
    } catch (err) {}
    return load();
  }

  function selectedEditFile(id) {
    var input = $(id.indexOf('#') === 0 ? id : '#' + id);
    if (!input) return null;
    if (input._plaigroundFile) return input._plaigroundFile;
    if (input.files && input.files[0]) return input.files[0];
    return null;
  }

  function persistEditAudioFile(file) {
    var input = $('#edit-audio');
    if (!input || !file) return file || null;
    input._plaigroundFile = file;
    return file;
  }

  function bindEditAudioPick() {
    var input = $('#edit-audio');
    if (!input || !input.addEventListener || input._plaigroundAudioBound) return;
    input._plaigroundAudioBound = true;
    input.addEventListener('change', function () {
      var picked = (input.files && input.files[0]) || input._plaigroundFile || null;
      if (picked) persistEditAudioFile(picked);
      if (picked) setFieldWhy('audio', '');
    });
  }

  function trackRowHasAudio(row) {
    if (!row || typeof row !== 'object') return false;
    var status = String(row.audio_status || '').toLowerCase();
    if (status === 'processing' || status === 'uploaded' || status === 'ready' || status === 'ok') return true;
    if (Number(row.file_size) > 0) return true;
    return Boolean(String(
      row.audio_url
      || row.audio_s3_key
      || row.s3_key
      || row.s3_url
      || row.audio_object_key
      || row.object_key
      || row.s3
      || row.audio
      || ''
    ).trim());
  }

  function storeReleaseHasAudio(release, draft) {
    var tracks = ((release && release.tracks) || []).slice();
    var extra = tracksFromPayload(release);
    var i;
    for (i = 0; i < extra.length; i += 1) tracks.push(extra[i]);
    for (i = 0; i < tracks.length; i += 1) {
      if (trackRowHasAudio(tracks[i])) return true;
    }
    if (draft && trackRowHasAudio(draft)) return true;
    return false;
  }

  function editAudioReplaceHint(release, draft) {
    return isStoreDraft(release, draft)
      ? 'Drafts can replace the audio. Saving sends the new file to the store on this same release.'
      : 'Replace the master on this same track if the store allows it. This is not a new release.';
  }

  function paintEditMediaHints(release, draft) {
    release = release || lastEdit.release || {};
    draft = draft || lastEdit.draft || {};
    var audioEl = $('#edit-audio');
    var trackId = firstTrackId(release, draft);
    var draftOnStore = isStoreDraft(release, draft);
    var pendingOnStore = storeStatusOf(release, draft) === 'pending';
    var hasAudio = editHasStoreAudio(release, draft);
    var hasCover = editHasStoreCover(release, draft);
    if (audioEl && (trackId || draftOnStore || pendingOnStore)) {
      unlockControl(audioEl, 'audio', hasAudio ? editAudioReplaceHint(release, draft) : AUDIO_REQUIRED_COPY);
      if (trackId) audioEl.setAttribute('data-track-id', trackId);
      else if (audioEl.removeAttribute) audioEl.removeAttribute('data-track-id');
    } else if (audioEl) {
      lockControl(audioEl, 'audio', 'This release has no track ID yet, so audio cannot be replaced.');
    }
    if (!hasAudio) {
      setEditError(AUDIO_REQUIRED_COPY);
      setFieldWhy('audio', AUDIO_REQUIRED_COPY);
    } else {
      var err = $('[data-edit-error]');
      if (err && String(err.textContent || '') === AUDIO_REQUIRED_COPY) setEditError('');
    }
    if (!hasCover) {
      setFieldWhy('artwork', COVER_REQUIRED_COPY);
      if (hasAudio) setEditError(COVER_REQUIRED_COPY);
    }
  }

  function storeReleaseHasCover(release, draft) {
    return Boolean(String(
      (release && (release.artwork_url || release.cover_art_url || release.cover_url || release.artwork_object_key))
      || (draft && (draft.artwork_url || draft.cover_art_url || draft.cover_url || draft.artwork_object_key))
      || ''
    ).trim());
  }

  function editHasStoreAudio(release, draft) {
    return storeReleaseHasAudio(release, draft) || Boolean(lastEdit && lastEdit.storeHasAudio);
  }

  function editHasStoreCover(release, draft) {
    return storeReleaseHasCover(release, draft) || Boolean(lastEdit && lastEdit.storeHasCover);
  }

  function collectedLeaveName(draft, release, me) {
    var writers = splitWriters(release, draft, me);
    var w = writers[0] || {};
    return String(
      w.name
      || [draft && (draft.legal_first || draft.legalFirst), draft && (draft.legal_last || draft.legalLast)].filter(Boolean).join(' ')
      || (me && [me.legal_first, me.legal_last].filter(Boolean).join(' '))
      || (draft && (draft.name || draft.artist || draft.artist_name || draft.songwriter_name))
      || (release && (release.artist || release.name))
      || (me && me.artist)
      || ''
    ).trim();
  }

  function trackContributorFields(name) {
    var next = String(name || '').trim();
    if (!next) return null;
    var parts = next.split(/\s+/);
    var first = parts[0] || next;
    var last = parts.slice(1).join(' ') || first;
    var person = { name: next, first_name: first, last_name: last };
    return {
      contributors: [
        Object.assign({}, person, { role: 'Songwriter' }),
        Object.assign({}, person, { role: 'Composer' }),
        Object.assign({}, person, { role: 'Performer' }),
        Object.assign({}, person, { role: 'Producer' }),
      ],
    };
  }

  function hopCopyrightBody(draft, release, me) {
    var name = collectedLeaveName(draft, release, me);
    var year = String((draft && draft.copyright_year) || (release && release.copyright_year) || '').trim();
    if (!year && draft && draft.release_date) {
      var match = String(draft.release_date).match(/^(\d{4})/);
      if (match) year = match[1];
    }
    var cOwner = String((draft && (draft.copyright_holder || draft.copyright_owner)) || name || '').trim();
    var pOwner = String((draft && draft.master_owner) || name || '').trim();
    var body = {};
    if (cOwner) {
      body.copyright_holder = cOwner;
      body.copyright_owner = cOwner;
    }
    if (pOwner) body.master_owner = pOwner;
    if (year) body.copyright_year = year;
    return body;
  }

  function resultHasAudio(result) {
    var data = (result && result.data) || {};
    return trackRowHasAudio(data) || trackRowHasAudio(data.track);
  }

  function resultDeniesAudio(result) {
    if (!result || result.ok === false) return true;
    var data = (result && result.data) || {};
    if (data.error) return true;
    return !resultHasAudio(result);
  }

  function persistableCoverUrl(url) {
    var next = String(url || '').trim();
    if (/^https?:\/\//i.test(next) || /^data:image\//i.test(next)) return next;
    return '';
  }

  function fileToCoverDataUrl(file) {
    if (!file || typeof FileReader !== 'function') return Promise.resolve('');
    return new Promise(function (resolve) {
      var reader = new FileReader();
      reader.onload = function () {
        var data = String(reader.result || '');
        resolve(/^data:image\//i.test(data) ? data : '');
      };
      reader.onerror = function () { resolve(''); };
      try { reader.readAsDataURL(file); } catch (err) { resolve(''); }
    });
  }

  function pendingCoverUrl(art) {
    if (coverPreview && typeof coverPreview.currentUrl === 'function') {
      var have = persistableCoverUrl(coverPreview.currentUrl());
      if (have) return have;
      have = String(coverPreview.currentUrl() || '').trim();
      if (have) return have;
    }
    if (art && global.URL && typeof global.URL.createObjectURL === 'function') {
      try { return global.URL.createObjectURL(art); } catch (err) {}
    }
    return '';
  }

  function persistPlaigroundRelease(draft, release) {
    var id = String((draft && draft.release_id) || (release && (release.uuid || release.id)) || '').trim();
    var title = String((draft && draft.title) || (release && release.title) || '').trim();
    if (!id && !title) return;
    var body = {
      action: 'record_release',
      release: {
        title: title,
        artist: String((draft && (draft.artist || draft.name)) || (release && release.artist) || '').trim(),
        plaiground_artist_id: String((draft && draft.plaiground_artist_id) || '').trim(),
        tonegrid_status: String((release && (release.status || release.tonegrid_status)) || (draft && draft.tonegrid_status) || 'pending').toLowerCase(),
        tonegrid_release_id: id,
        id: id,
        artwork_url: String((draft && draft.artwork_url) || (release && release.artwork_url) || '').trim(),
        artwork_object_key: isGoldenEraRelease(id)
          ? String((draft && draft.artwork_object_key) || '').trim()
          : String((draft && draft.artwork_object_key) || (release && release.artwork_object_key) || '').trim(),
        genre: String((draft && draft.genre) || (release && release.genre) || '').trim(),
        language: String((draft && draft.language) || (release && release.language) || '').trim(),
        lyrics: draft && draft.lyrics !== undefined ? String(draft.lyrics || '') : String((release && release.lyrics) || ''),
        release_date: String((draft && draft.release_date) || (release && release.release_date) || '').trim(),
        dsps: Array.isArray(draft && draft.dsps) ? draft.dsps : (Array.isArray(release && release.dsps) ? release.dsps : []),
        featured: String((draft && draft.featured) || (release && release.featured) || '').trim(),
        featured_list: (function () {
          var text = String((draft && draft.featured) || (release && release.featured) || '').trim();
          if (global.PlaigroundFeaturedArtists && typeof global.PlaigroundFeaturedArtists.submitFields === 'function') {
            return global.PlaigroundFeaturedArtists.submitFields({ featured: text, type: 'single' }).featured_list;
          }
          return text ? text.split(',').map(function (name) { return name.trim(); }).filter(Boolean) : [];
        })(),
        label: String((draft && draft.label) || (release && (release.label || release.record_label)) || '').trim(),
        price: String((draft && draft.price) || (release && release.price) || '').trim(),
        select_preorder: Boolean(draft && draft.select_preorder),
        preorder_date: String((draft && draft.preorder_date) || '').trim(),
        define_time: Boolean(draft && draft.define_time),
        release_time: String((draft && draft.release_time) || '').trim(),
        release_timezone: String((draft && draft.release_timezone) || '').trim(),
      },
    };
    try {
      fetch('/api/me/artists', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }).catch(function () {});
    } catch (err) {}
  }

  function hopRecordLabelBody(value) {
    var label = String(value || '').trim();
    if (label === 'PLAIGROUND') label = '';
    label = label || 'PLAIGROUND';
    return { label: label, record_label: label, label_name: label };
  }

  function typedRecordLabel() {
    var el = $('#edit-label');
    var typed = el ? String(el.value || '').trim() : '';
    if (typed === 'PLAIGROUND') return '';
    return typed;
  }

  function isRemovedCatalogRow(id) {
    var n = String(id || '').trim().toLowerCase().replace(/-/g, '');
    return n.indexOf('df51342b') === 0 || n.indexOf('7544eade') === 0;
  }

  function failPendingEdit(id, message) {
    var saveBtn = $('[data-edit-save]');
    if (saveBtn) saveBtn.removeAttribute('aria-busy');
    showEditRetry(true);
    setEditError(message || 'The cover or audio did not reach the store. Try again.');
    return { ok: false, created: false, applied: false, releaseId: id };
  }

  function applyImmediateEdit(id, fields) {
    var hopCover = fields.art ? hopPut('cover', fields.art) : Promise.resolve('');
    return hopCover.then(function (coverKey) {
      if (fields.art && !String(coverKey || '').trim()) {
        return failPendingEdit(id, 'The cover did not reach the store. Try again.');
      }
      var artSend = coverKey
        ? sendJson('/api/tonegrid/releases/' + encodeURIComponent(id) + '/artwork', 'POST', { object_key: coverKey })
        : Promise.resolve({ ok: true, skipped: true });
      return artSend.then(function (artResult) {
        if (fields.art && (!artResult || !artResult.ok)) {
          return failPendingEdit(
            id,
            applyToneGridError(artResult, 'artwork', $('#edit-art')) || 'The cover did not reach the store. Try again.'
          );
        }
        var releaseBody = Object.assign(
          {
            title: fields.title,
            genre: fields.genre,
          },
          hopRecordLabelBody(fields.label),
          hopCopyrightBody(lastEdit.draft, lastEdit.release, lastEdit.me)
        );
        if (fields.language) releaseBody.language = fields.language;
        if (fields.release_date) releaseBody.release_date = fields.release_date;
        if (fields.artist) {
          releaseBody.artist = fields.artist;
          releaseBody.artist_name = fields.artist;
        }
        return sendJson('/api/tonegrid/releases/' + encodeURIComponent(id), 'PUT', releaseBody).then(function (rel) {
          if (!rel || !rel.ok) {
            return failPendingEdit(id, applyToneGridError(rel, 'title', $('#edit-title')) || 'The store did not save this edit.');
          }
          var creditName = collectedLeaveName(lastEdit.draft, lastEdit.release, lastEdit.me);
          var credits = trackContributorFields(creditName);
          if (!credits) {
            return failPendingEdit(id, 'This song needs a songwriter legal first and last name.');
          }
          if (fields.featured) {
            credits.featured = fields.featured;
            credits.featured_list = String(fields.featured).split(',').map(function (part) { return part.trim(); }).filter(Boolean);
          }
          if (fields.title) credits.title = fields.title;
          if (fields.language) credits.language = fields.language;
          if (fields.explicit === true || fields.explicit === false) credits.explicit = fields.explicit;
          var trackId = String(fields.trackId || '').trim();
          var creditSend = trackId
            ? sendJson('/api/tonegrid/tracks/' + encodeURIComponent(trackId), 'PUT', credits)
            : Promise.resolve({ ok: true, skipped: true });
          return creditSend.then(function (credited) {
            if (trackId && credited && !credited.ok) {
              return failPendingEdit(id, applyToneGridError(credited, 'audio', $('#edit-audio')) || 'Credits did not reach the store.');
            }
            return fileToCoverDataUrl(coverKey ? null : fields.art).then(function (storedCover) {
              return { coverKey: coverKey, storedCover: storedCover };
            });
          });
        });
      });
    }).then(function (hopped) {
      if (!hopped || hopped.ok === false) return hopped;
      var cover = persistableCoverUrl(hopped.storedCover) || pendingCoverUrl(fields.art);
      var keep = persistableCoverUrl(cover);
      var draft = writeDraftFor(id, {
        title: fields.title,
        artist: fields.artist,
        featured: fields.featured,
        genre: fields.genre,
        language: fields.language,
        lyrics: fields.lyrics,
        price: fields.price,
        release_date: fields.release_date,
        dsps: fields.dsps,
        label: fields.label || undefined,
        artwork_url: keep || undefined,
        artwork_object_key: hopped.coverKey || undefined,
        edit_applied: true,
      });
      if (fields.title) draft.title = fields.title;
      if (fields.artist) draft.artist = fields.artist;
      if (fields.genre) draft.genre = fields.genre;
      if (fields.language) draft.language = fields.language;
      if (fields.lyrics !== undefined) draft.lyrics = fields.lyrics;
      if (fields.release_date) draft.release_date = fields.release_date;
      if (Array.isArray(fields.dsps)) draft.dsps = fields.dsps;
      if (fields.label) draft.label = fields.label;
      if (keep) draft.artwork_url = keep;
      if (hopped.coverKey) draft.artwork_object_key = hopped.coverKey;
      draft.edit_applied = true;
      var release = Object.assign({}, lastEdit.release || {}, {
        uuid: id,
        title: fields.title || draft.title || (lastEdit.release && lastEdit.release.title) || '',
        artist: fields.artist || draft.artist || (lastEdit.release && lastEdit.release.artist) || '',
        genre: fields.genre || draft.genre || (lastEdit.release && lastEdit.release.genre) || '',
        language: fields.language || draft.language || (lastEdit.release && lastEdit.release.language) || '',
        lyrics: fields.lyrics !== undefined ? fields.lyrics : (draft.lyrics || (lastEdit.release && lastEdit.release.lyrics) || ''),
        release_date: fields.release_date || draft.release_date || (lastEdit.release && lastEdit.release.release_date) || '',
        dsps: Array.isArray(fields.dsps) && fields.dsps.length ? fields.dsps : (draft.dsps || (lastEdit.release && lastEdit.release.dsps) || []),
        status: (lastEdit.release && lastEdit.release.status) || (draft && draft.tonegrid_status) || 'pending',
      });
      release = overlayPendingEdit(release, draft, lastEdit.me);
      if (fields.title) release.title = fields.title;
      if (fields.artist) release.artist = fields.artist;
      if (fields.genre) release.genre = fields.genre;
      if (fields.language) release.language = fields.language;
      if (fields.lyrics !== undefined) release.lyrics = fields.lyrics;
      if (fields.release_date) release.release_date = fields.release_date;
      if (Array.isArray(fields.dsps) && fields.dsps.length) release.dsps = fields.dsps;
      if (fields.label) {
        release.label = fields.label;
        release.record_label = fields.label;
      }
      // Never paint a blob: preview URL here: closeEdit() revokes it via
      // coverPreview.clear() right before render() would draw it, guaranteeing
      // a broken image. Leave artwork_url untouched (falls back to whatever
      // the release already had) so render()'s own previewUrl(coverKey)
      // fallback resolves the real, freshly-uploaded cover instead.
      if (keep) release.artwork_url = keep;
      lastEdit.draft = draft;
      lastEdit.release = release;
      persistPlaigroundRelease(draft, release);
      var saveBtn = $('[data-edit-save]');
      if (saveBtn) saveBtn.removeAttribute('aria-busy');
      showEditRetry(false);
      setEditError('');
      closeEdit();
      render({
        me: lastEdit.me,
        draft: draft,
        release: release,
        analytics: lastEdit.analytics || {},
      });
      return {
        ok: true,
        created: false,
        applied: true,
        releaseId: id,
        hops: [],
      };
    }).catch(function (err) {
      return failPendingEdit(id, (err && err.message) || 'The cover did not reach the store. Try again.');
    });
  }

  function submitEdit() {
    var panel = $('[data-release-edit]');
    var id = (panel && panel.getAttribute('data-release-id')) || (lastEdit.release && lastEdit.release.uuid) || queryId();
    if (!id) {
      setEditError('Open a release before submitting an edit.');
      return Promise.resolve({ ok: false, created: false });
    }
    var saveBtn = $('[data-edit-save]');
    if (isRemovedCatalogRow(id)) {
      if (saveBtn) saveBtn.removeAttribute('aria-busy');
      setEditError('This release cannot be updated.');
      return Promise.resolve({ ok: false, created: false, releaseId: id });
    }
    if (saveBtn) saveBtn.setAttribute('aria-busy', 'true');
    showEditRetry(false);
    var liveEdit = isLiveConfirmed(lastEdit.release, lastEdit.draft);
    var draftEdit = isStoreDraft(lastEdit.release, lastEdit.draft);
    if (liveEdit) setEditError('Submitting edit to the store…');
    else if (draftEdit) setEditError('Saving this draft to the store…');
    else setEditError('');
    var title = $('#edit-title') ? String($('#edit-title').value || '').trim() : '';
    var artistName = $('#edit-artist') ? String($('#edit-artist').value || '').trim() : '';
    var originalGenre = String((lastEdit.release && lastEdit.release.genre) || (lastEdit.draft && lastEdit.draft.genre) || '').trim();
    var genre = pickedGenre(originalGenre);
    if (genre === null) {
      if (saveBtn) saveBtn.removeAttribute('aria-busy');
      setEditError('Pick a genre from the list.');
      return Promise.resolve({ ok: false, created: false, releaseId: id });
    }
    var instrumental = Boolean($('#edit-instrumental') && $('#edit-instrumental').checked);
    var language = pickedLanguage(instrumental);
    var lyrics = selectedEditLyrics(instrumental);
    var price = $('#edit-price') ? String($('#edit-price').value || '').trim() : '';
    var featured = $('#edit-featured') ? String($('#edit-featured').value || '').trim() : '';
    var label = typedRecordLabel();
    var schedule = collectSchedule();
    var date = schedule.release_date;
    var art = selectedEditFile('edit-art');
    var audio = selectedEditFile('edit-audio');
    if (audio) persistEditAudioFile(audio);
    var trackId = String(
      ($('#edit-audio') && $('#edit-audio').getAttribute('data-track-id'))
      || firstTrackId(lastEdit.release, lastEdit.draft)
      || ''
    ).trim();
    var dsps = selectedStores();
    if (!instrumental && !language) {
      setEditError('Language is required.');
      if (saveBtn) saveBtn.removeAttribute('aria-busy');
      return Promise.resolve({ ok: false, created: false });
    }
    var me = lastEdit.me;
    var release = lastEdit.release || {};
    var draft = lastEdit.draft || readDraft();
    var artistId = String((me && me.tonegrid_artist_id) || draft.artist_id || '').trim();
    writeDraftFor(id, {
      title: title,
      artist: artistName,
      name: artistName || draft.name || '',
      genre: genre,
      language: language,
      price: price,
      featured: featured,
      instrumental: instrumental,
      lyrics: lyrics,
      label: label || 'PLAIGROUND',
      explicit: selectedExplicit(),
      made_how: selectedMadeHow() || draft.made_how || '',
      release_date: date,
      select_preorder: schedule.select_preorder,
      preorder_date: schedule.preorder_date,
      define_time: schedule.define_time,
      release_time: schedule.release_time,
      release_timezone: schedule.release_timezone,
      dsps: dsps,
      release_id: id,
      artist_id: artistId || draft.artist_id || '',
      track_id: trackId || draft.track_id || '',
      edit_applied: true,
    });

    var errors = [];
    var hops = [];

    if (!liveEdit && !draftEdit) {
      if (isGoldenEraRelease(id) && !art) {
        stripGoldenEraLeftoverArtwork(id);
      }
      function applyPendingFields() {
        return applyImmediateEdit(id, {
          title: title,
          artist: artistName,
          featured: featured,
          genre: genre,
          language: language,
          explicit: selectedExplicit(),
          lyrics: lyrics,
          price: price,
          release_date: date,
          dsps: dsps,
          art: art,
          label: label,
          trackId: trackId,
        });
      }
      function afterStoreAssets() {
        var current = lastEdit.release || release;
        var currentDraft = lastEdit.draft || draft;
        if (!audio && !editHasStoreAudio(current, currentDraft) && !isGoldenEraRelease(id)) {
          return failPendingEdit(id, AUDIO_REQUIRED_COPY);
        }
        if (!art && !editHasStoreCover(current, currentDraft) && !isGoldenEraRelease(id)) {
          return failPendingEdit(id, COVER_REQUIRED_COPY);
        }
        if (!audio) return applyPendingFields();
        return resolvePendingTrackId(id, lastEdit.release, lastEdit.draft, trackId).then(function (readyId) {
        trackId = readyId;
        if (!trackId) {
          return failPendingEdit(id, 'This release has no track ID yet, so audio cannot be replaced.');
        }
        if (isGoldenEraRelease(id) && !catalogPrefixMatch(trackId, GOLDEN_ERA_TRACK)) {
          return failPendingEdit(id, 'This release has no track ID yet, so audio cannot be replaced.');
        }
        if ($('#edit-audio')) $('#edit-audio').setAttribute('data-track-id', trackId);
        writeDraftFor(id, { track_id: trackId });
        return audioAllowed(audio).then(function (ok) {
          if (!ok) {
            var message = (global.PlaigroundAudioAccept && global.PlaigroundAudioAccept.ERROR) || 'Audio must be WAV, FLAC, or MP3.';
            if (saveBtn) saveBtn.removeAttribute('aria-busy');
            setEditError(message);
            return { ok: false, created: false, releaseId: id };
          }
          return hopPut('audio', audio).then(function (key) {
            if (!String(key || '').trim()) {
              return failPendingEdit(id, 'The audio did not reach the store. Try again.');
            }
            writeDraftFor(id, { audio_object_key: key, audio_name: audio.name || '' });
            return sendJson('/api/tonegrid/tracks/' + encodeURIComponent(trackId) + '/audio', 'POST', { object_key: key }).then(function (result) {
              if (result && !result.ok) {
                return failPendingEdit(id, applyToneGridError(result, 'audio', $('#edit-audio')) || 'The audio did not reach the store. Try again.');
              }
              if (resultDeniesAudio(result)) {
                return refreshEditStoreAssets(id).then(function (hasAudio) {
                  if (!hasAudio && !editHasStoreAudio(lastEdit.release, lastEdit.draft)) {
                    return failPendingEdit(id, AUDIO_REQUIRED_COPY);
                  }
                  lastEdit.storeHasAudio = true;
                  writeDraftFor(id, { audio_name: audio.name || '', audio_uploaded: true });
                  return applyPendingFields();
                });
              }
              lastEdit.storeHasAudio = true;
              writeDraftFor(id, { audio_name: audio.name || '', audio_uploaded: true });
              return applyPendingFields();
            });
          });
        });
        }).catch(function (err) {
          var failed = failPendingEdit(id, (err && err.message) || 'The audio did not reach the store. Try again.');
          failed.timedOut = Boolean(err && err.timedOut);
          return failed;
        });
      }
      return refreshEditStoreAssets(id).then(afterStoreAssets);
    }

    function runHop(label, task) {
      return task.then(function (result) {
        hops.push({ label: label, ok: Boolean(result && result.ok), status: result && result.status, data: result && result.data });
        return result;
      });
    }

    function pickCreatedTrackId(result) {
      var data = (result && result.data) || {};
      var row = data.track || data;
      return String((row && (row.uuid || row.track_id || row.id)) || data.uuid || data.track_id || data.id || '').trim();
    }

    function editTrackCreateBody() {
      var body = {
        release_id: id,
        title: title || (release.title || ''),
        position: 1,
        explicit: selectedExplicit(),
      };
      if (language || instrumental) body.language = language;
      var writers = splitWriters(release, draft, me);
      var name = writers[0] && writers[0].name ? String(writers[0].name).trim() : '';
      var first = String((draft && (draft.legal_first || draft.legalFirst)) || (me && me.legal_first) || '').trim();
      var last = String((draft && (draft.legal_last || draft.legalLast)) || (me && me.legal_last) || '').trim();
      if (!first && name) {
        var parts = name.split(/\s+/);
        first = parts[0] || '';
        last = parts.slice(1).join(' ');
      }
      if (first) body.legal_first = first;
      if (last) body.legal_last = last;
      if (name || first) {
        body.writers = [{
          name: name || (first + (last ? ' ' + last : '')),
          first_name: first,
          last_name: last,
        }];
      }
      if (featured) {
        body.featured = featured;
        body.featured_list = featured.split(',').map(function (part) { return part.trim(); }).filter(Boolean);
      }
      if (draft && draft.made_how) body.made_how = draft.made_how;
      return body;
    }

    function ensureEditTrackId(currentId) {
      var have = String(currentId || '').trim();
      if (have) return Promise.resolve(have);
      var existing = existingTrackIds(lastEdit.release, lastEdit.draft);
      if (existing.length) return Promise.resolve(existing[0]);
      if (!audio) return Promise.resolve('');
      var pendingOnStore = storeStatusOf(lastEdit.release, lastEdit.draft) === 'pending';
      if (pendingOnStore || !draftEdit) return Promise.resolve('');
      return runHop('track_create', sendJson('/api/tonegrid/tracks', 'POST', editTrackCreateBody())).then(function (result) {
        if (!result || !result.ok) {
          errors.push(applyToneGridError(result, 'audio', $('#edit-audio')));
          return '';
        }
        var minted = pickCreatedTrackId(result);
        if (minted) {
          if ($('#edit-audio')) $('#edit-audio').setAttribute('data-track-id', minted);
          writeDraftFor(id, { track_id: minted });
        }
        return minted;
      });
    }

    var releaseBody = { title: title };
    if (date) releaseBody.release_date = date;
    if (genre) releaseBody.genre = genre;
    if (language || instrumental) releaseBody.language = language;
    Object.assign(releaseBody, hopRecordLabelBody(label));

    var chain = runHop('release', sendJson('/api/tonegrid/releases/' + encodeURIComponent(id), 'PUT', releaseBody)).then(function (result) {
      if (!result.ok) errors.push(applyToneGridError(result, result.data && /date/i.test(result.data.error || '') ? 'release_date' : 'title', $('#edit-title')));
      return runHop('dsps', sendJson('/api/tonegrid/releases/' + encodeURIComponent(id) + '/dsps', 'PUT', { dsps: selectedStores() }));
    }).then(function (result) {
      if (!result.ok) errors.push(applyToneGridError(result, 'stores', null));
      if (!trackId) return { ok: true, skipped: true };
      var trackBody = { title: title || (release.title || '') };
      if (language || instrumental) trackBody.language = language;
      trackBody.explicit = selectedExplicit();
      var leaveCredits = trackContributorFields(collectedLeaveName(draft, release, me));
      if (leaveCredits) Object.assign(trackBody, leaveCredits);
      if (featured) {
        trackBody.featured = featured;
        trackBody.featured_list = featured.split(',').map(function (part) { return part.trim(); }).filter(Boolean);
      }
      return runHop('track', sendJson('/api/tonegrid/tracks/' + encodeURIComponent(trackId), 'PUT', trackBody));
    }).then(function (result) {
      if (result && !result.ok && !result.skipped) errors.push(applyToneGridError(result, 'language', null));
      if (!art) return { ok: true, skipped: true };
      return hopPut('cover', art).then(function (key) {
        writeDraftFor(id, { artwork_object_key: key, artwork_name: art.name || '' });
        return runHop('artwork', sendJson('/api/tonegrid/releases/' + encodeURIComponent(id) + '/artwork', 'POST', { object_key: key }));
      }).catch(function (err) {
        if (err && err.timedOut) throw err;
        return { ok: false, data: { error: (err && err.message) || 'We could not finish this step.' } };
      });
    }).then(function (result) {
      if (result && !result.ok && !result.skipped) errors.push(applyToneGridError(result, 'artwork', $('#edit-art')));
      return refreshEditStoreAssets(id).then(function () {
        if (!audio && !editHasStoreAudio(lastEdit.release || release, lastEdit.draft || draft)) {
          errors.push(AUDIO_REQUIRED_COPY);
          return { ok: false, skipped: false, data: { error: AUDIO_REQUIRED_COPY } };
        }
        if (!audio) return { ok: true, skipped: true };
        return ensureEditTrackId(trackId).then(function (readyId) {
          trackId = readyId;
          if (!trackId) {
            var missing = 'This release has no track ID yet, so audio cannot be replaced.';
            errors.push(missing);
            return { ok: false, skipped: false, data: { error: missing } };
          }
          return audioAllowed(audio).then(function (ok) {
            if (!ok) {
              var message = (global.PlaigroundAudioAccept && global.PlaigroundAudioAccept.ERROR) || 'Audio must be WAV, FLAC, or MP3.';
              errors.push(message);
              return { ok: false, skipped: false, data: { error: message } };
            }
            return hopPut('audio', audio).then(function (key) {
              if (!String(key || '').trim()) {
                return { ok: false, data: { error: AUDIO_REQUIRED_COPY } };
              }
              writeDraftFor(id, { audio_object_key: key, audio_name: audio.name || '' });
              return runHop('audio', sendJson('/api/tonegrid/tracks/' + encodeURIComponent(trackId) + '/audio', 'POST', { object_key: key })).then(function (audioResult) {
                if (audioResult && resultDeniesAudio(audioResult)) {
                  return refreshEditStoreAssets(id).then(function (hasAudio) {
                    if (hasAudio || editHasStoreAudio(lastEdit.release, lastEdit.draft)) {
                      lastEdit.storeHasAudio = true;
                      audioResult.ok = true;
                      return audioResult;
                    }
                    audioResult.ok = false;
                    if (!audioResult.data || !audioResult.data.error) {
                      audioResult.data = { error: AUDIO_REQUIRED_COPY };
                    }
                    return audioResult;
                  });
                }
                if (audioResult && audioResult.ok) lastEdit.storeHasAudio = true;
                if (audioResult && audioResult.ok && !resultHasAudio(audioResult)) {
                  audioResult.ok = true;
                }
                return audioResult;
              });
            }).catch(function (err) {
              if (err && err.timedOut) throw err;
              return { ok: false, data: { error: (err && err.message) || 'We could not send the audio.' } };
            });
          });
        });
      });
    }).then(function (result) {
      if (result && !result.ok && !result.skipped) errors.push(applyToneGridError(result, 'audio', $('#edit-audio')));
      if (errors.length) return { ok: false, skipped: true, blocked: true };
      return {
        ok: true,
        skipped: true,
        queued: true,
        skippedSplit: !editAlreadyQueued(release, draft),
        data: { status: release.status || (draft && draft.tonegrid_status) || 'pending' },
      };
    }).then(function (result) {
      if (saveBtn) saveBtn.removeAttribute('aria-busy');
      if (result && !result.ok && !isNonBlockingEditSubmit(result)) {
        errors.push(applyToneGridError(result, 'release_date', $('#edit-release-date')));
      }
      if (errors.length) {
        showEditRetry(false);
        setEditError(errors.join(' '));
        return { ok: false, created: false, hops: hops, errors: errors, releaseId: id };
      }
      var nextStatus = (result && result.data && result.data.status) || release.status || 'pending';
      return fileToCoverDataUrl(art).then(function (storedCover) {
        var keep = persistableCoverUrl(storedCover);
        var saved = writeDraftFor(id, {
          title: title,
          artist: artistName,
          featured: featured,
          genre: genre,
          language: language,
          lyrics: lyrics,
          price: price,
          release_date: date,
          dsps: dsps,
          artwork_url: keep || undefined,
          edit_applied: true,
        });
        var local = Object.assign({}, release, {
          uuid: id,
          title: title || release.title || '',
          artist: artistName || release.artist || '',
          genre: genre || release.genre || '',
          language: language || release.language || '',
          lyrics: lyrics,
          release_date: date || release.release_date || '',
          dsps: dsps.length ? dsps : (release.dsps || []),
          status: nextStatus,
        });
        if (keep) local.artwork_url = keep;
        persistPlaigroundRelease(saved, local);
        lastEdit.draft = saved;
        lastEdit.release = local;
        if (draftEdit) {
          showEditRetry(false);
          setEditError('');
          closeEdit();
          render({
            me: lastEdit.me,
            draft: saved,
            release: local,
            analytics: lastEdit.analytics || {},
          });
          return {
            ok: true,
            created: false,
            applied: true,
            hops: hops,
            releaseId: id,
            status: nextStatus,
          };
        }
        return goEditSubmitted(id, hops, nextStatus);
      });
    }).catch(function (err) {
      if (saveBtn) saveBtn.removeAttribute('aria-busy');
      setEditError(catalogTimeoutMessage());
      showEditRetry(true);
      return { ok: false, created: false, hops: hops, releaseId: id, timedOut: Boolean(err && err.timedOut) };
    });

    return chain;
  }

  function wipeUploadDraftStorage() {
    try { if (global.localStorage) global.localStorage.removeItem(DRAFT_KEY); } catch (err) {}
    try { if (global.sessionStorage) global.sessionStorage.removeItem(DRAFT_KEY); } catch (err) {}
    try { if (global.localStorage) global.localStorage.removeItem('plaiground.tonegrid.draft'); } catch (err) {}
    try { if (global.sessionStorage) global.sessionStorage.removeItem('plaiground.tonegrid.draft'); } catch (err) {}
    var membership = global.PlaigroundMembership;
    if (membership && typeof membership.clearNewReleaseState === 'function') {
      membership.clearNewReleaseState();
    }
    var files = global.PlaigroundUploadDraftFiles;
    if (files && typeof files.wipeHeld === 'function') {
      files.wipeHeld(global);
    }
  }

  function clearDraftIf(releaseId, title) {
    var draft = readDraft();
    var want = String(releaseId || '').toLowerCase();
    var have = String(draft.release_id || '').toLowerCase();
    var titleMatch = Boolean(title && draft.title && String(draft.title).trim().toLowerCase() === String(title).trim().toLowerCase());
    if ((want && have && have === want) || titleMatch || !have) {
      wipeUploadDraftStorage();
    }
  }

  function confirmRemove(release) {
    var step = statusStep(release, lastEdit.draft);
    var qcRejected = step === 'qc_rejected';
    var storeBacked = step === 'live' || step === 'pending' || step === 'processing' || step === 'removing';
    var message = qcRejected
      ? "This leftover was rejected in QC. Remove it, then start a new release and pick the audio on Upload. This cannot be undone."
      : storeBacked
        ? 'Ask stores to take this release down? It stays listed until the store confirms. This cannot be undone.'
        : 'Remove this release from PLAIGROUND? This cannot be undone.';
    if (typeof global.confirm !== 'function') return false;
    return global.confirm(message);
  }

  function gonePollMs() {
    if (global.PlaigroundGonePollMs === 0) return 0;
    var n = Number(global.PlaigroundGonePollMs);
    if (n > 0) return n;
    return 2500;
  }

  function applyRemovingStatus(status) {
    var next = status || 'takedown_submitted';
    if (lastEdit.release) lastEdit.release.status = next;
    var api = statusApi();
    var pill = (api && typeof api.label === 'function') ? api.label(next) : statusLabel(statusStep({ status: next }, lastEdit.draft));
    setText('[data-song-pill]', pill);
    markLife(statusStep({ status: next }, lastEdit.draft));
    setHidden('[data-song-remove]', true);
  }

  function pollUntilStoreGone(id, attempt) {
    attempt = attempt || 0;
    if (!id) return Promise.resolve({ ok: false });
    return getJson('/api/tonegrid/releases/' + encodeURIComponent(id)).then(function (result) {
      if (result.status === 404 || (result.data && (result.data.removed === true || result.data.gone === true))) {
        clearDraftIf(id, (lastEdit.release && lastEdit.release.title) || (lastEdit.draft && lastEdit.draft.title) || '');
        wipeUploadDraftStorage();
        try { global.location.href = 'releases.html'; } catch (err) {}
        return { ok: true, removed: true, redirect: 'releases.html', result: result };
      }
      if (result.ok && result.data && result.data.status) applyRemovingStatus(result.data.status);
      var wait = gonePollMs();
      if (wait && attempt < 20 && typeof global.setTimeout === 'function') {
        global.setTimeout(function () { pollUntilStoreGone(id, attempt + 1); }, wait);
      }
      return { ok: true, takedown: true, status: (result.data && result.data.status) || 'takedown_submitted', result: result };
    }).catch(function () {
      return { ok: true, takedown: true, status: 'takedown_submitted' };
    });
  }

  function removeRelease() {
    var release = lastEdit.release;
    var id = (release && release.uuid) || queryId();
    var btn = $('[data-song-remove]');
    if (!id) {
      setText('[data-song-status]', 'Open a release before removing it.');
      setHidden('[data-song-status]', false);
      return Promise.resolve({ ok: false });
    }
    if (!confirmRemove(release || { uuid: id, status: (lastEdit.release && lastEdit.release.status) || '' })) {
      return Promise.resolve({ ok: false, cancelled: true });
    }
    if (btn) btn.setAttribute('aria-busy', 'true');
    setText('[data-song-status]', 'Removing…');
    setHidden('[data-song-status]', false);
    return sendJson('/api/tonegrid/releases/' + encodeURIComponent(id), 'DELETE', {}).then(function (result) {
      if (btn) btn.removeAttribute('aria-busy');
      if (!result.ok) {
        var err = (result.data && result.data.error) || 'The store could not remove this release.';
        if (/only draft or rejected releases can be deleted/i.test(err)) {
          err = 'The store could not take this release down.';
        }
        if (/cannot be removed/i.test(err)) {
          var step = statusStep(release || {}, lastEdit.draft);
          if (step === 'qc_rejected') {
            err = 'The store still has this leftover. Try Remove again in a moment.';
          }
        }
        setText('[data-song-status]', err);
        setHidden('[data-song-status]', false);
        return { ok: false, result: result };
      }
      if (result.data && result.data.removed) {
        clearDraftIf(id, (release && release.title) || (lastEdit.draft && lastEdit.draft.title) || '');
        wipeUploadDraftStorage();
        try { global.location.href = 'releases.html'; } catch (err) {}
        return { ok: true, removed: true, redirect: 'releases.html', result: result };
      }
      var status = (result.data && result.data.status) || 'takedown_submitted';
      applyRemovingStatus(status);
      setText('[data-song-status]', 'Takedown submitted to stores. This release stays listed until the store confirms.');
      setHidden('[data-song-status]', false);
      return pollUntilStoreGone(id).then(function (polled) {
        if (polled && polled.removed) return polled;
        return { ok: true, takedown: true, status: (polled && polled.status) || status, result: result };
      });
    }).catch(function () {
      if (btn) btn.removeAttribute('aria-busy');
      setText('[data-song-status]', 'We could not reach the store.');
      setHidden('[data-song-status]', false);
      return { ok: false };
    });
  }

  function generatedOn() {
    try { return new Date().toISOString().slice(0, 10); } catch (err) { return ''; }
  }

  function releaseIdOf(release) {
    return String((release && (release.uuid || release.id)) || queryId() || '').trim();
  }

  function releaseStats(release, draft, analytics) {
    var step = statusStep(release, draft);
    var summary = (analytics && analytics.summary) || {};
    var scoped = (((analytics && analytics.releases) || []).filter(function (row) {
      return String(row.release_uuid || row.uuid || '').toLowerCase() === String((release && release.uuid) || '').toLowerCase();
    })[0]) || {};
    var showStats = step === 'live';
    return {
      streams: showStats ? reportedStreams(analytics, scoped.streams) : NOT_REPORTED,
      earnings: showStats ? reportedMoney(analytics, scoped.revenue_usd) : NOT_REPORTED,
    };
  }

  function releaseStatementDoc(opts) {
    opts = opts || {};
    var release = opts.release || lastEdit.release || {};
    var draft = opts.draft || lastEdit.draft || {};
    var me = opts.me || lastEdit.me;
    var analytics = opts.analytics || lastEdit.analytics || {};
    var artist = String(release.artist || draft.name || (me && me.artist) || '').trim();
    var step = statusStep(release, draft);
    var stats = releaseStats(release, draft, analytics);
    var rows = ((analytics.dsps) || []).map(function (row) {
      return [row.dsp || row.name || 'Store', row.streams == null ? NOT_REPORTED : formatCount(row.streams), row.revenue_usd == null ? NOT_REPORTED : formatMoney(row.revenue_usd)];
    });
    var fields = [{ label: 'Title', value: release.title || 'Untitled' }];
    if (artist) fields.push({ label: 'Artist', value: artist });
    fields.push({ label: 'Status', value: statusLabel(step) });
    fields.push({ label: 'Streams', value: stats.streams });
    fields.push({ label: 'Earnings', value: stats.earnings });
    return {
      title: 'PLAIGROUND',
      subtitle: 'Release statement',
      generated: generatedOn(),
      fields: fields,
      tableTitle: rows.length ? 'By platform' : '',
      columns: rows.length ? ['Platform', 'Streams', 'Earnings'] : [],
      rows: rows,
    };
  }

  function releaseStatementPdf(opts) {
    var pdf = global.PlaigroundStatementPdf;
    if (!pdf || typeof pdf.build !== 'function') return '';
    return pdf.build(releaseStatementDoc(opts));
  }

  function missingReleaseIdMessage() {
    return 'Open a release before downloading a statement.';
  }

  function downloadReleaseStatement(opts) {
    opts = opts || {};
    var release = opts.release || lastEdit.release;
    var id = releaseIdOf(release);
    if (!id) {
      setText('[data-song-status]', missingReleaseIdMessage());
      setHidden('[data-song-status]', false);
      return false;
    }
    var bytes = releaseStatementPdf({
      release: release || { uuid: id },
      draft: opts.draft || lastEdit.draft,
      me: opts.me || lastEdit.me,
      analytics: opts.analytics || lastEdit.analytics,
    });
    var pdf = global.PlaigroundStatementPdf;
    if (!bytes || !pdf || typeof pdf.download !== 'function') {
      setText('[data-song-status]', 'Could not build a statement PDF.');
      setHidden('[data-song-status]', false);
      return false;
    }
    pdf.download('plaiground-release-statement.pdf', bytes);
    return true;
  }

  function openExistingSplitPdf() {
    var url = String(lastSplitPdf || '').trim();
    if (!url) return false;
    if (global.open) {
      try { global.open(url, '_blank', 'noopener'); } catch (err) {}
    }
    return true;
  }

  function downloadExistingSplitPdf() {
    var url = String(lastSplitPdf || '').trim();
    if (!url) return false;
    var doc = global.document;
    if (!doc || typeof doc.createElement !== 'function') return false;
    var link = doc.createElement('a');
    link.href = url;
    link.download = 'split-sheet.pdf';
    link.rel = 'noopener';
    if (doc.body && typeof doc.body.appendChild === 'function') {
      doc.body.appendChild(link);
      if (typeof link.click === 'function') link.click();
      if (link.parentNode && typeof link.parentNode.removeChild === 'function') link.parentNode.removeChild(link);
    } else if (typeof link.click === 'function') {
      link.click();
    }
    return true;
  }

  function bindDownload() {
    var btn = $('[data-song-download]');
    if (!btn || !btn.addEventListener) return;
    btn.addEventListener('click', function (event) {
      if (event && event.preventDefault) event.preventDefault();
      downloadReleaseStatement();
    });
  }

  function bindSplitSheet() {
    var preview = $('[data-song-split-preview]');
    if (preview && preview.addEventListener) {
      preview.addEventListener('click', function (event) {
        if (event && event.preventDefault) event.preventDefault();
        openExistingSplitPdf();
      });
    }
    var download = $('[data-song-split-download]');
    if (download && download.addEventListener) {
      download.addEventListener('click', function (event) {
        if (event && event.preventDefault) event.preventDefault();
        downloadExistingSplitPdf();
      });
    }
  }

  function bindSongRetry() {
    var btn = $('[data-song-retry]');
    if (!btn || !btn.addEventListener) return;
    btn.addEventListener('click', function (event) {
      if (event && event.preventDefault) event.preventDefault();
      showSongRetry(false);
      load();
    });
  }

  function bindEdit() {
    var openBtn = $('[data-song-edit]');
    if (openBtn && openBtn.addEventListener) {
      openBtn.addEventListener('click', function (event) {
        beginEdit(event);
      });
    }
    var saveBtn = $('[data-edit-save]');
    if (saveBtn && saveBtn.addEventListener) {
      saveBtn.addEventListener('click', function () { submitEdit(); });
    }
    var retryBtn = $('[data-edit-retry]');
    if (retryBtn && retryBtn.addEventListener) {
      retryBtn.addEventListener('click', function () { submitEdit(); });
    }
    var cancelBtn = $('[data-edit-cancel]');
    if (cancelBtn && cancelBtn.addEventListener) {
      cancelBtn.addEventListener('click', closeEdit);
    }
    var removeBtn = $('[data-song-remove]');
    if (removeBtn && removeBtn.addEventListener) {
      removeBtn.addEventListener('click', function () { removeRelease(); });
    }
    var inst = $('#edit-instrumental');
    if (inst && inst.addEventListener) {
      inst.addEventListener('change', function () {
        syncLanguageField(inst.checked);
        syncLyricsField(inst.checked);
      });
    }
    $all('[data-edit-explicit] [data-explicit]').forEach(function (el) {
      if (!el.addEventListener) return;
      el.addEventListener('click', function (event) {
        event.preventDefault();
        setExplicit(el.getAttribute('data-explicit') === 'true');
      });
    });
    $all('[data-edit-made-how]').forEach(function (el) {
      if (!el.addEventListener) return;
      el.addEventListener('click', function () { setMadeHow(el.getAttribute('data-edit-made-how')); });
    });
    bindSchedule();
    bindCoverPreview();
    bindEditAudioPick();
  }

  global.PlaigroundSong = {
    render: render,
    pickRelease: pickRelease,
    statusStep: statusStep,
    splitWriters: splitWriters,
    load: load,
    openEdit: openEdit,
    beginEdit: beginEdit,
    editHref: editHref,
    closeEdit: closeEdit,
    submitEdit: submitEdit,
    removeRelease: removeRelease,
    isCreateReleaseUrl: isCreateReleaseUrl,
    isLiveConfirmed: isLiveConfirmed,
    isStoreDraft: isStoreDraft,
    overlayPendingEdit: overlayPendingEdit,
    currentEditState: currentEditState,
    artistProfileId: artistProfileId,
    troubleshootHref: troubleshootHref,
    syncEditTroubleshoot: syncEditTroubleshoot,
    downloadReleaseStatement: downloadReleaseStatement,
    releaseStatementPdf: releaseStatementPdf,
    releaseStatementDoc: releaseStatementDoc,
    openExistingSplitPdf: openExistingSplitPdf,
    downloadExistingSplitPdf: downloadExistingSplitPdf,
  };
  fillCatalogSelects();
  bindEdit();
  bindSongRetry();
  bindDownload();
  bindSplitSheet();
  load();
})(window);
