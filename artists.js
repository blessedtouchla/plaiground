(function (global) {
  var PHOTO_RE = /^data:image\/(jpeg|jpg|png);base64,/i;
  var MAX_GENRES = 5;

  function $(sel) {
    if (sel && sel.charAt(0) === '#' && document.getElementById) {
      var byId = document.getElementById(sel.slice(1));
      if (byId) return byId;
    }
    return document.querySelector(sel);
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
    if (!el) return;
    el.hidden = Boolean(hidden);
    if (el.classList && el.classList.toggle) {
      el.classList.toggle('is-hidden', Boolean(hidden));
      if (!hidden && el.classList.remove) el.classList.remove('hidden');
    }
  }

  function closestArtistChoice(target, sel) {
    var node = target;
    while (node && node !== document) {
      if (node.getAttribute && node.getAttribute(sel.replace(/[\[\]]/g, '')) != null) return node;
      if (node.closest) {
        var found = node.closest(sel);
        if (found) return found;
      }
      node = node.parentNode || node.parentElement;
    }
    return null;
  }

  function onArtistChoiceClick(event) {
    var target = event && event.target;
    if (!target) return;
    var add = closestArtistChoice(target, '[data-artist-add]');
    var imp = closestArtistChoice(target, '[data-artist-import]');
    if (!add && !imp) return;
    if (event.preventDefault) event.preventDefault();
    if (event.stopPropagation) event.stopPropagation();
    openArtistForm(add ? 'add' : 'import');
  }

  function catalog() {
    return global.PlaigroundUploadCatalog || { GENRES: [] };
  }

  function checkApi() {
    return global.PlaigroundArtistCheck || null;
  }

  function platformApi() {
    return global.PlaigroundPlatformLinks || null;
  }

  function storePickApi() {
    return global.PlaigroundStorePick || null;
  }

  function canonicalGenre(value) {
    var raw = String(value || '').trim();
    if (!raw) return '';
    var list = catalog().GENRES || [];
    var i;
    for (i = 0; i < list.length; i += 1) {
      if (list[i] === raw || String(list[i]).toLowerCase() === raw.toLowerCase()) return list[i];
    }
    return '';
  }

  function rosterApi() {
    return (typeof PlaigroundArtistRoster !== 'undefined' && PlaigroundArtistRoster) || null;
  }

  function isLeftoverArtistName(name) {
    var api = rosterApi();
    if (api && typeof api.isLeftoverArtistName === 'function') return api.isLeftoverArtistName(name);
    var next = String(name || '').trim().toLowerCase().replace(/\s+/g, ' ');
    if (!next) return false;
    if (
      next === 'john'
      || next === 'john ham'
      || next === 'john doe'
      || next === 'john harper'
      || next === 'patrick'
      || next === 'neon shadows'
      || next === 'neon sermon'
      || next === 'neon santos'
      || next === 'victoria reyes'
      || next === 'victoria void'
    ) return true;
    var first = next.split(' ')[0];
    return first === 'john' || first === 'patrick';
  }

  function rosterFromMe(me) {
    var api = rosterApi();
    if (api && typeof api.fromMe === 'function') return api.fromMe(me);
    var raw = me && me.profile && Array.isArray(me.profile.artists) ? me.profile.artists : [];
    var artists = raw.filter(function (artist) {
      return artist && artist.name && !isLeftoverArtistName(artist.name);
    });
    if (artists.length) return artists.slice();
    if (me && me.artist && !isLeftoverArtistName(me.artist)) {
      return [{ id: 'account', name: me.artist, source: 'created', badge: 'PLAIGROUND', genres: [], photo: '', bio: '' }];
    }
    return [];
  }

  function setPhoto(sel, url) {
    var el = $(sel);
    if (!el) return;
    var art = String(url || '').trim();
    if (el.style) el.style.backgroundImage = art ? ('url("' + art.replace(/"/g, '') + '")') : '';
    if (el.classList && el.classList.toggle) el.classList.toggle('has-art', Boolean(art));
  }

  function post(url, body, opts) {
    var payload = JSON.stringify(body || {});
    var keepalive = Boolean(opts && opts.keepalive) && payload.length < 60000;
    return fetch(url, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: payload,
      keepalive: keepalive,
    }).then(function (response) {
      return response.json().then(function (data) {
        return { ok: response.ok, status: response.status, data: data || {} };
      }).catch(function () {
        return { ok: false, status: response.status, data: {} };
      });
    });
  }

  function fillGenreSelect() {
    var sel = $('#artist-genre');
    if (!sel) return;
    var current = sel.value;
    sel.textContent = '';
    var blank = document.createElement('option');
    blank.value = '';
    blank.textContent = 'Pick a genre';
    sel.appendChild(blank);
    (catalog().GENRES || []).forEach(function (name) {
      var opt = document.createElement('option');
      opt.value = name;
      opt.textContent = name;
      sel.appendChild(opt);
    });
    sel.value = current;
  }

  function renderGenrePicks(values) {
    var host = $('[data-artist-genre-picks]');
    if (!host) return;
    host.textContent = '';
    (values || []).forEach(function (name) {
      var pill = document.createElement('button');
      pill.type = 'button';
      pill.className = 'tag on';
      pill.textContent = name;
      pill.setAttribute('data-genre', name);
      host.appendChild(pill);
    });
  }

  var current = { artists: [], selected: null, photo: '', me: null, catalog: [], mode: '', lookups: {} };
  var painting = false;
  var saveTimer = null;
  var saveInFlight = false;
  var saveAgain = false;
  var saveAgainKeepalive = false;

  function isAccepted(artist) {
    if (!artist || !artist.name) return false;
    var review = String(artist.review_status || '').toLowerCase();
    if (review === 'pending' || review === 'in_review' || review === 'review') return false;
    if (String(artist.name_check || '').toLowerCase() === 'red' && review !== 'accepted') return false;
    return artist.source === 'created' || artist.source === 'linked';
  }

  function artistInitials(name) {
    var parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  }

  function uploadHrefForArtist(artist) {
    var id = String((artist && (artist.id || artist.artist_id)) || '').trim();
    if (!id) return 'upload.html';
    return 'upload.html?artist=' + encodeURIComponent(id);
  }

  function renderList() {
    var host = $('[data-artist-list]');
    if (!host) return;
    host.textContent = '';
    current.artists.forEach(function (artist) {
      var card = document.createElement('article');
      card.className = 'artist-card' + (current.selected && current.selected.id === artist.id ? ' is-on' : '');
      var hit = document.createElement('button');
      hit.type = 'button';
      hit.className = 'artist-card-hit';
      hit.setAttribute('data-artist-id', artist.id);
      hit.setAttribute('aria-label', artist.name || 'Artist');
      var photo = document.createElement('div');
      photo.className = 'artist-card-photo' + (artist.photo ? ' has-art' : '');
      photo.setAttribute('aria-hidden', 'true');
      if (artist.photo) {
        photo.style.backgroundImage = 'url("' + String(artist.photo).replace(/"/g, '') + '")';
      } else {
        photo.textContent = artistInitials(artist.name);
      }
      var title = document.createElement('strong');
      title.className = 'artist-card-name';
      title.textContent = artist.name;
      hit.appendChild(photo);
      hit.appendChild(title);
      if (artist.edit_status === 'pending') {
        var pending = document.createElement('span');
        pending.className = 'artist-card-pending';
        pending.textContent = 'Pending edit';
        hit.appendChild(pending);
      }
      var release = document.createElement('a');
      release.className = 'artist-card-release';
      release.setAttribute('href', uploadHrefForArtist(artist));
      release.setAttribute('data-new-release', '');
      release.setAttribute('data-signed-in-upload', '');
      release.textContent = 'New release with…';
      var more = document.createElement('details');
      more.className = 'artist-card-more';
      var summary = document.createElement('summary');
      summary.setAttribute('aria-label', 'More actions');
      summary.textContent = '⋯';
      var menu = document.createElement('div');
      menu.className = 'artist-card-menu';
      var edit = document.createElement('button');
      edit.type = 'button';
      edit.setAttribute('data-artist-edit-open', artist.id);
      edit.textContent = 'Edit';
      var del = document.createElement('button');
      del.type = 'button';
      del.setAttribute('data-artist-delete', artist.id);
      del.textContent = 'Delete';
      menu.appendChild(edit);
      menu.appendChild(del);
      more.appendChild(summary);
      more.appendChild(menu);
      card.appendChild(more);
      card.appendChild(hit);
      card.appendChild(release);
      host.appendChild(card);
    });
    setHidden('[data-artist-empty]', current.artists.length > 0);
  }

  function setEditingScreen(on) {
    var body = document.body;
    if (body && body.classList && body.classList.toggle) {
      body.classList.toggle('artist-editing', Boolean(on));
    }
  }

  function queryArtistId() {
    try {
      return String(new URLSearchParams(global.location.search).get('id') || '').trim();
    } catch (err) {
      return '';
    }
  }

  function troubleshootHref(opts) {
    if (global.PlaigroundProblem && typeof global.PlaigroundProblem.problemHref === 'function') {
      return global.PlaigroundProblem.problemHref(opts);
    }
    opts = opts || {};
    var params = [];
    if (opts.import) params.push('import=1');
    if (opts.artist) params.push('artist=' + encodeURIComponent(String(opts.artist || '').trim()));
    return params.length ? ('problem.html?' + params.join('&')) : 'problem.html';
  }

  function syncArtistTroubleshoot(artist) {
    var el = $('[data-artist-troubleshoot]');
    if (!el || !el.setAttribute) return;
    var id = artist && (artist.id || artist.artist_id) || '';
    el.setAttribute('href', troubleshootHref({ artist: id }));
  }

  function selectArtist(artist, mode) {
    painting = true;
    current.selected = artist || null;
    current.photo = artist && artist.photo ? artist.photo : '';
    current.mode = artist ? (mode === 'edit' ? 'edit' : 'preview') : '';
    renderList();
    setHidden('[data-artist-preview]', !artist || current.mode !== 'preview');
    setHidden('[data-artist-edit]', !artist || current.mode !== 'edit');
    setEditingScreen(current.mode === 'edit');
    if (!artist) {
      renderSongs(null);
      paintRights(null);
      try {
        document.dispatchEvent(new CustomEvent('plaiground-artist', { detail: { artist: null, mode: '' } }));
      } catch (err) {}
      painting = false;
      return;
    }
    renderSongs(artist);
    paintRights(artist);
    try {
      document.dispatchEvent(new CustomEvent('plaiground-artist', { detail: { artist: artist, mode: current.mode } }));
    } catch (err) {}
    if (current.mode === 'preview') {
      renderPreview(artist);
      painting = false;
      lookupArtistStores(artist).then(function () {
        if (current.selected && current.selected.id === artist.id && current.mode === 'preview') {
          renderPreview(current.selected);
        }
      });
      return;
    }
    paintEdit(artist);
    lookupArtistStores(artist).then(function () {
      if (current.selected && current.selected.id === artist.id && current.mode === 'edit') {
        renderPlatforms(current.selected);
      }
    });
    syncArtistTroubleshoot(artist);
    painting = false;
  }

  function previewArtist(artist) {
    return selectArtist(artist, 'preview');
  }

  function editArtist(artist) {
    return selectArtist(artist, 'edit');
  }

  function renderPreview(artist) {
    if (!artist) return;
    setText('[data-artist-preview-name]', artist.name || '');
    setText('[data-artist-preview-badge]', artist.badge || (artist.source === 'linked' ? 'Linked' : 'PLAIGROUND'));
    var bio = String(artist.bio || '').trim();
    setText('[data-artist-preview-bio]', bio || 'No bio yet.');
    setPhoto('[data-artist-preview-photo]', artist.photo || '');
    setHidden('[data-artist-preview-pending]', artist.edit_status !== 'pending');
    var release = $('[data-artist-preview-release]');
    if (release && release.setAttribute) release.setAttribute('href', uploadHrefForArtist(artist));
    var genresHost = $('[data-artist-preview-genres]');
    if (genresHost) {
      genresHost.textContent = '';
      (artist.genres || []).forEach(function (name) {
        var pill = document.createElement('span');
        pill.className = 'tag on';
        pill.textContent = name;
        genresHost.appendChild(pill);
      });
    }
    setHidden('[data-artist-preview-genres-empty]', (artist.genres || []).length > 0);
    var links = linksForArtist(artist);
    var platformsHost = $('[data-artist-preview-platforms]');
    if (platformsHost) {
      platformsHost.textContent = '';
      links.forEach(function (link) {
        var row = document.createElement('p');
        row.className = 'hint';
        var label = document.createElement('strong');
        var api = platformApi();
        label.textContent = (api && api.platformName ? api.platformName(link.platform) : link.platform) + ': ';
        row.appendChild(label);
        var href = link.url || link.value || '';
        if (href && /^https?:\/\//i.test(href)) {
          var a = document.createElement('a');
          a.href = href;
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          a.textContent = href;
          row.appendChild(a);
        } else {
          var span = document.createElement('span');
          span.textContent = href || (link.id || '');
          row.appendChild(span);
        }
        platformsHost.appendChild(row);
      });
    }
    setHidden('[data-artist-preview-platforms-empty]', links.length > 0);
    paintArtistStats(artist);
    var previewDel = $('[data-artist-preview] [data-artist-delete]');
    if (previewDel) previewDel.setAttribute('data-artist-delete', artist.id);
    var previewEdit = $('[data-artist-preview] [data-artist-edit-open]');
    if (previewEdit) previewEdit.setAttribute('data-artist-edit-open', artist.id);
    syncArtistTroubleshoot(artist);
  }

  function paintEdit(artist) {
    setText('[data-artist-edit-title]', artist.name);
    setText('[data-artist-badge]', artist.badge || (artist.source === 'linked' ? 'Linked' : 'PLAIGROUND'));
    var nameEl = $('#artist-name');
    var bio = $('#artist-bio');
    var change = $('#artist-change');
    if (nameEl) {
      nameEl.value = artist.name || '';
      nameEl.disabled = artist.locked === true;
    }
    renderPlatforms(artist);
    if (bio) bio.value = artist.bio || '';
    if (change) change.value = artist.change_request || '';
    var legalFirst = $('#artist-legal-first');
    var legalLast = $('#artist-legal-last');
    if (legalFirst) legalFirst.value = artist.legal_first || '';
    if (legalLast) legalLast.value = artist.legal_last || '';
    setPhoto('[data-artist-photo-edit]', current.photo);
    renderGenrePicks(artist.genres || []);
    paintAiFields(artist);
    setHidden('[data-artist-locked-note]', !artist.locked);
    setHidden('[data-artist-change-wrap]', !artist.locked);
    setHidden('[data-artist-edit-pending]', artist.edit_status !== 'pending');
    setHidden('[data-artist-pending-note]', artist.edit_status !== 'pending');
    var field = $('[data-artist-name-field]');
    if (field && field.classList) field.classList.toggle('is-locked', artist.locked === true);
    var saveBtn = $('[data-artist-save]');
    if (saveBtn) saveBtn.textContent = 'Save artist';
  }

  function setChecks(sel, values) {
    var want = values || [];
    Array.prototype.forEach.call(document.querySelectorAll(sel), function (box) {
      var key = box.getAttribute(sel.indexOf('human') !== -1 ? 'data-human-contribution' : 'data-ai-contribution');
      box.checked = want.indexOf(key) !== -1;
    });
  }

  function readChecks(attr) {
    var out = [];
    Array.prototype.forEach.call(document.querySelectorAll('[' + attr + ']'), function (box) {
      if (box.checked) out.push(box.getAttribute(attr));
    });
    return out;
  }

  var MIX_KEYS = ['lyrics', 'vocals', 'instruments', 'production_mix'];
  var MIX_TO_CONTRIB = {
    lyrics: 'lyrics',
    vocals: 'vocals_performance',
    instruments: 'beats_production',
    production_mix: 'arrangement_mix',
  };

  function readCreationClass() {
    var picked = document.querySelector('[data-artist-class-pick]:checked');
    return picked ? String(picked.value || '') : '';
  }

  function setCreationClass(value) {
    var want = String(value || '');
    Array.prototype.forEach.call(document.querySelectorAll('[data-artist-class-pick]'), function (box) {
      box.checked = box.value === want;
    });
    syncAiMixVisibility();
  }

  function readAiMix() {
    var out = { lyrics: '', vocals: '', instruments: '', production_mix: '' };
    MIX_KEYS.forEach(function (key) {
      var picked = document.querySelector('[data-ai-mix="' + key + '"]:checked');
      out[key] = picked ? String(picked.value || '') : '';
    });
    return out;
  }

  function setAiMix(mix) {
    var data = mix || {};
    MIX_KEYS.forEach(function (key) {
      var want = String(data[key] || '');
      Array.prototype.forEach.call(document.querySelectorAll('[data-ai-mix="' + key + '"]'), function (box) {
        box.checked = box.value === want;
      });
    });
  }

  function contributionsFromUi() {
    var klass = readCreationClass();
    if (klass === 'human') return { human: [], ai: [] };
    var mix = readAiMix();
    var human = [];
    var ai = [];
    MIX_KEYS.forEach(function (key) {
      var contrib = MIX_TO_CONTRIB[key];
      var val = mix[key];
      if (!contrib || !val) return;
      if (val === 'human' || val === 'mixed') human.push(contrib);
      if (val === 'ai' || val === 'mixed') ai.push(contrib);
    });
    if (klass === 'fully_ai' && ai.indexOf('full_track_support') === -1) ai.push('full_track_support');
    return { human: human, ai: ai };
  }

  function syncContributionHooks() {
    var mapped = contributionsFromUi();
    setChecks('[data-human-contribution]', mapped.human);
    setChecks('[data-ai-contribution]', mapped.ai);
  }

  function syncAiMixVisibility() {
    var klass = readCreationClass();
    var show = klass === 'ai_infused' || klass === 'fully_ai';
    setHidden('[data-artist-ai-mix]', !show);
  }

  function involvementValue() {
    var num = $('#artist-ai-percent');
    if (!num) return null;
    var raw = String(num.value || '').trim();
    if (!raw) return null;
    var n = Number(raw);
    if (!isFinite(n)) return null;
    return Math.round(n);
  }

  function paintAiMeter() {
    var pct = involvementValue();
    var range = $('#artist-ai-range');
    var label = $('[data-artist-ai-meter]');
    var summary = $('[data-artist-ai-summary]');
    var empty = $('[data-artist-ai-empty]');
    var mix = readAiMix();
    var hasMix = MIX_KEYS.some(function (key) { return mix[key]; });
    var detail = $('#artist-ai-detail') ? String($('#artist-ai-detail').value || '').trim() : '';
    var has = pct != null || hasMix || Boolean(detail) || Boolean(readCreationClass());
    if (range && pct != null) range.value = String(pct);
    if (label) label.textContent = pct == null ? 'Not set yet' : ('AI involvement: ' + pct + '%');
    setHidden('[data-artist-ai-empty]', has);
    setHidden('[data-artist-ai-summary]', !has || pct == null);
    if (summary && pct != null) summary.textContent = 'AI involvement: ' + pct + '%';
  }

  function paintAiFields(artist) {
    var klass = artist.creation_class || '';
    if (!klass) {
      var human = artist.human_contributions || [];
      var ai = artist.ai_contributions || [];
      var pct = artist.ai_involvement_percent;
      if (ai.indexOf('full_track_support') !== -1 || (pct != null && pct >= 90 && !human.length)) klass = 'fully_ai';
      else if (ai.length || (pct != null && pct > 0)) klass = 'ai_infused';
      else if (human.length) klass = 'human';
    }
    setCreationClass(klass);
    setAiMix(artist.ai_mix || {});
    if (!(artist.ai_mix && MIX_KEYS.some(function (key) { return artist.ai_mix[key]; }))) {
      var inferred = { lyrics: '', vocals: '', instruments: '', production_mix: '' };
      var humanSet = {};
      var aiSet = {};
      (artist.human_contributions || []).forEach(function (k) { humanSet[k] = true; });
      (artist.ai_contributions || []).forEach(function (k) { aiSet[k] = true; });
      Object.keys(MIX_TO_CONTRIB).forEach(function (mixKey) {
        var contrib = MIX_TO_CONTRIB[mixKey];
        var h = humanSet[contrib];
        var a = aiSet[contrib];
        if (h && a) inferred[mixKey] = 'mixed';
        else if (h) inferred[mixKey] = 'human';
        else if (a) inferred[mixKey] = 'ai';
      });
      setAiMix(inferred);
    }
    syncContributionHooks();
    var detail = $('#artist-ai-detail');
    if (detail) detail.value = artist.ai_process_detail || '';
    var num = $('#artist-ai-percent');
    var range = $('#artist-ai-range');
    var pct = artist.ai_involvement_percent;
    if (num) num.value = pct == null ? '' : String(pct);
    if (range) range.value = pct == null ? '0' : String(pct);
    paintAiMeter();
  }

  function selectedGenres() {
    var host = $('[data-artist-genre-picks]');
    var out = [];
    if (!host) return out;
    Array.prototype.forEach.call(host.querySelectorAll('[data-genre]'), function (el) {
      var name = canonicalGenre(el.getAttribute('data-genre'));
      if (name && out.indexOf(name) === -1) out.push(name);
    });
    return out;
  }

  function catalogPlatforms() {
    var api = platformApi();
    if (api && api.platformList) return api.platformList();
    var pick = storePickApi();
    if (pick && pick.selectableStores) return pick.selectableStores(pick.DEFAULT_STORES || []);
    if (pick && pick.normalizeStores) return pick.normalizeStores(pick.DEFAULT_STORES || []);
    return [];
  }

  function fillCatalogSelect(select, currentSlug) {
    if (!select) return;
    var keep = String(currentSlug || select.value || '');
    select.textContent = '';
    var blank = document.createElement('option');
    blank.value = '';
    blank.textContent = 'Pick a platform';
    select.appendChild(blank);
    catalogPlatforms().forEach(function (row) {
      var opt = document.createElement('option');
      opt.value = row.slug;
      opt.textContent = row.name;
      select.appendChild(opt);
    });
    if (keep) select.value = keep;
  }

  function platformRows(hostSel) {
    var host = $(hostSel);
    if (!host || !host.querySelectorAll) return [];
    return Array.prototype.slice.call(host.querySelectorAll('[data-artist-platform-row]'));
  }

  function setRowError(row, text) {
    var msg = row && row.querySelector ? row.querySelector('[data-artist-platform-row-error]') : null;
    if (!msg) return;
    msg.textContent = text || '';
    msg.hidden = !text;
  }

  function collectRowLinks(hostSel, opts) {
    var api = platformApi();
    var rows = platformRows(hostSel);
    var values = [];
    var i;
    var strict = Boolean(opts && opts.strict);
    for (i = 0; i < rows.length; i += 1) {
      var row = rows[i];
      var sel = row.querySelector ? row.querySelector('[data-artist-platform-slug]') : null;
      var input = row.querySelector ? row.querySelector('[data-artist-platform-url]') : null;
      var platform = sel ? String(sel.value || '').trim() : '';
      var value = input ? String(input.value || '').trim() : '';
      setRowError(row, '');
      if (!platform && !value) continue;
      if (!platform || !value) {
        if (!strict) continue;
        var incomplete = !platform ? 'Pick a platform.' : 'Paste the artist URL.';
        setRowError(row, incomplete);
        return { error: incomplete };
      }
      if (!api || typeof api.matchPlatformValue !== 'function') {
        values.push({ platform: platform, url: value, value: value });
        continue;
      }
      var matched = api.matchPlatformValue(platform, value);
      if (!matched.ok) {
        setRowError(row, matched.error);
        return { error: matched.error };
      }
      values.push({
        platform: matched.platform,
        id: matched.id || '',
        url: matched.url || value,
        value: value,
      });
    }
    if (api && typeof api.validateList === 'function') {
      var checked = api.validateList(values);
      if (checked.error) return { error: checked.error };
      return { ok: true, links: checked.links };
    }
    return { ok: true, links: values };
  }

  function linksForArtist(artist) {
    var api = platformApi();
    if (!artist) return [];
    var manual = [];
    if (artist.platform_links && artist.platform_links.length) manual = artist.platform_links.slice();
    else if (api && typeof api.deriveFromLegacy === 'function') manual = api.deriveFromLegacy(artist);
    var lookup = current.lookups && artist.id ? current.lookups[artist.id] : null;
    var found = (lookup && lookup.platform_links) || [];
    var seen = {};
    var out = [];
    manual.forEach(function (row) {
      if (!row || !row.platform || seen[row.platform]) return;
      seen[row.platform] = true;
      out.push(row);
    });
    found.forEach(function (row) {
      if (!row || !row.platform || seen[row.platform]) return;
      if (!(row.url || row.value)) return;
      seen[row.platform] = true;
      out.push(row);
    });
    return out;
  }

  function paintArtistStats(artist) {
    var host = $('[data-artist-public-stats]');
    if (!host) return;
    var lookup = artist && current.lookups ? current.lookups[artist.id] : null;
    var stats = lookup && lookup.public_stats ? lookup.public_stats : null;
    var bits = [];
    if (stats && stats.spotify_followers != null) bits.push(Number(stats.spotify_followers).toLocaleString('en-US') + ' Spotify followers');
    if (stats && stats.spotify_monthly_listeners != null) bits.push(Number(stats.spotify_monthly_listeners).toLocaleString('en-US') + ' Spotify monthly listeners');
    if (stats && stats.deezer_fans != null) bits.push(Number(stats.deezer_fans).toLocaleString('en-US') + ' Deezer fans');
    var checked = lookup && lookup.checked_at && global.PlaigroundStoreStats && global.PlaigroundStoreStats.formatChecked
      ? global.PlaigroundStoreStats.formatChecked(lookup.checked_at)
      : '';
    if (!bits.length) {
      host.hidden = true;
      host.textContent = '';
      return;
    }
    host.hidden = false;
    host.textContent = bits.join(' · ') + (checked ? ('. Checked ' + checked) : '');
  }

  function lookupArtistStores(artist) {
    if (!artist || !artist.id) return Promise.resolve(null);
    var releases = catalogForArtist(artist).map(function (row) {
      var isrc = String(row.isrc || '').trim();
      if (!isrc && Array.isArray(row.tracks) && row.tracks[0]) isrc = String(row.tracks[0].isrc || '').trim();
      return {
        uuid: row.uuid,
        upc: row.upc,
        isrc: isrc,
        title: row.title,
        artist: row.artist || artist.name,
        release_date: row.release_date,
        status: row.status,
        deliveries: row.deliveries || [],
      };
    });
    return fetch('/api/me?action=store-lookup', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: 'artist',
        artist: {
          id: artist.id,
          name: artist.name,
          platform_links: artist.platform_links || [],
          releases: releases,
        },
      }),
    }).then(function (response) {
      return response.json().then(function (body) {
        if (response.ok && body) current.lookups[artist.id] = body;
        return body;
      }).catch(function () { return null; });
    }).catch(function () { return null; });
  }

  function addPlatformRowTo(hostSel, link, locked, onChange) {
    var host = $(hostSel);
    var api = platformApi();
    if (!host) return null;
    var row = document.createElement('div');
    row.className = 'artist-platform-row';
    row.setAttribute('data-artist-platform-row', '');
    var fields = document.createElement('div');
    fields.className = 'artist-platform-row-fields';
    var sel = document.createElement('select');
    sel.setAttribute('data-artist-platform-slug', '');
    sel.setAttribute('aria-label', 'Platform');
    sel.disabled = locked === true;
    var input = document.createElement('input');
    input.type = 'url';
    input.setAttribute('data-artist-platform-url', '');
    input.setAttribute('aria-label', 'Artist URL');
    input.placeholder = (api && api.urlPlaceholder) ? api.urlPlaceholder(link && link.platform) : 'Artist URL';
    input.autocomplete = 'off';
    input.value = api && api.displayValue ? api.displayValue(link) : ((link && (link.value || link.url || link.id)) || '');
    input.disabled = locked === true;
    var remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'btn btn-ghost btn-sm';
    remove.setAttribute('data-artist-platform-remove', '');
    remove.setAttribute('aria-label', 'Remove platform');
    remove.textContent = 'X';
    remove.hidden = locked === true;
    fields.appendChild(sel);
    fields.appendChild(input);
    fields.appendChild(remove);
    var hint = document.createElement('p');
    hint.className = 'hint';
    hint.setAttribute('data-artist-platform-hint', '');
    var err = document.createElement('p');
    err.className = 'hint is-red';
    err.setAttribute('data-artist-platform-row-error', '');
    err.hidden = true;
    row.appendChild(fields);
    row.appendChild(hint);
    row.appendChild(err);
    host.appendChild(row);
    fillCatalogSelect(sel, link && link.platform);
    function paintRowHint() {
      var slug = sel ? String(sel.value || '') : '';
      input.placeholder = (api && api.urlPlaceholder) ? api.urlPlaceholder(slug) : 'Artist URL';
      hint.textContent = (api && api.urlHint) ? api.urlHint(slug) : '';
    }
    paintRowHint();
    if (!locked) {
      if (sel.addEventListener) {
        sel.addEventListener('change', function () {
          paintRowHint();
          if (typeof onChange === 'function') onChange();
        });
      }
      if (input.addEventListener) {
        input.addEventListener('input', onChange || function () {});
        input.addEventListener('change', onChange || function () {});
      }
      if (remove.addEventListener) {
        remove.addEventListener('click', function () {
          if (row.parentNode) row.parentNode.removeChild(row);
          if (typeof onChange === 'function') onChange();
        });
      }
    }
    return row;
  }

  function openMappingPlai() {
    var pill = document.querySelector('.plai-bubble-pill.is-text');
    if (!pill || typeof pill.click !== 'function') return false;
    pill.click();
    var input = document.querySelector('.plai-bubble-input');
    if (input && !String(input.value || '').trim()) {
      input.value = 'Help me find the public artist page URL for mapping. Walk me through the main stores only: Spotify, Apple Music, Amazon, Deezer, Tidal. Do not list every store. Do not log into any store account. Do not ask for a password.';
      if (typeof input.focus === 'function') input.focus();
    }
    return true;
  }

  function addPlatformRow(link, locked) {
    if (!link && current.selected && current.selected.locked === true) return null;
    return addPlatformRowTo('[data-artist-platforms]', link, locked, scheduleSave);
  }

  function renderPlatforms(artist) {
    var host = $('[data-artist-platforms]');
    if (!host) return;
    host.textContent = '';
    setText('[data-artist-platform-error]', '');
    setHidden('[data-artist-platform-error]', true);
    var locked = Boolean(artist && artist.locked === true);
    linksForArtist(artist).forEach(function (link) { addPlatformRow(link, locked); });
    var add = $('[data-artist-platform-add]');
    if (add) add.hidden = locked;
  }

  function collectPlatformLinks(opts) {
    setText('[data-artist-platform-error]', '');
    setHidden('[data-artist-platform-error]', true);
    var collected = collectRowLinks('[data-artist-platforms]', opts);
    if (collected.error) {
      setText('[data-artist-platform-error]', collected.error);
      setHidden('[data-artist-platform-error]', false);
    }
    return collected;
  }

  function addImportRow(link) {
    return addPlatformRowTo('[data-artist-import-rows]', link, false, syncImportUrl);
  }

  function seedImportRows() {
    var host = $('[data-artist-import-rows]');
    if (!host) return;
    if (!host.querySelectorAll || !host.querySelectorAll('[data-artist-platform-row]').length) {
      addImportRow(null);
    }
    syncImportUrl();
  }

  function syncImportUrl() {
    var collected = collectRowLinks('[data-artist-import-rows]', { strict: false });
    var first = collected.links && collected.links[0];
    var hidden = $('#artist-link-url');
    if (hidden) hidden.value = first ? (first.url || first.value || '') : '';
    var firstInput = $('[data-artist-import-rows] [data-artist-platform-url]');
    if (firstInput && !firstInput.id) firstInput.id = 'artist-link-url-row';
  }

  function collectImportLinks(opts) {
    setText('[data-artist-import-error]', '');
    setHidden('[data-artist-import-error]', true);
    var collected = collectRowLinks('[data-artist-import-rows]', opts);
    if (collected.error) {
      setText('[data-artist-import-error]', collected.error);
      setHidden('[data-artist-import-error]', false);
    }
    syncImportUrl();
    return collected;
  }

  function applyStoreCatalog(stores) {
    var api = platformApi();
    if (api && api.setCatalog && stores && stores.length) api.setCatalog(stores);
    platformRows('[data-artist-import-rows]').forEach(function (row) {
      var sel = row.querySelector ? row.querySelector('[data-artist-platform-slug]') : null;
      if (sel) fillCatalogSelect(sel, sel.value);
    });
    platformRows('[data-artist-platforms]').forEach(function (row) {
      var sel = row.querySelector ? row.querySelector('[data-artist-platform-slug]') : null;
      if (sel) fillCatalogSelect(sel, sel.value);
    });
  }

  function showStatus(text) {
    setText('[data-artists-status]', text || '');
    setHidden('[data-artists-status]', !text);
  }

  function markChoice(kind) {
    var addOn = kind === 'add';
    var importOn = kind === 'import';
    Array.prototype.forEach.call(document.querySelectorAll('[data-artist-add]'), function (btn) {
      if (btn.classList) btn.classList.toggle('is-on', addOn);
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-artist-import]'), function (btn) {
      if (btn.classList) btn.classList.toggle('is-on', importOn);
    });
  }

  function openArtistForm(kind) {
    var add = kind !== 'import';
    if (current.mode === 'edit') selectArtist(current.selected, 'preview');
    setHidden('#artist-create-panel', !add);
    setHidden('[data-artist-create-panel]', !add);
    setHidden('#artist-link-panel', add);
    setHidden('[data-artist-link-panel]', add);
    markChoice(add ? 'add' : 'import');
    if (!add) seedImportRows();
    if (add) {
      if ($('#artist-create-legal-first')) $('#artist-create-legal-first').value = '';
      if ($('#artist-create-legal-last')) $('#artist-create-legal-last').value = '';
    }
    var panel = add ? $('#artist-create-panel') : $('#artist-link-panel');
    var input = add ? $('#artist-create-name') : $('[data-artist-import-rows] [data-artist-platform-url]');
    if (!input && !add) input = $('#artist-link-url');
    if (panel && panel.scrollIntoView) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (input && typeof input.focus === 'function') {
      setTimeout(function () { input.focus(); }, 50);
    }
    return add ? 'add' : 'import';
  }

  function showError(text) {
    setText('[data-artist-error]', text || '');
    setHidden('[data-artist-error]', !text);
  }

  function applyMe(me) {
    if (!me || !me.profile) return;
    current.me = me;
    current.artists = rosterFromMe(me);
    renderList();
    if (!current.selected) {
      var want = queryArtistId();
      var startHash = '';
      try { startHash = String((global.location && global.location.hash) || '').toLowerCase(); } catch (err) { startHash = ''; }
      if (want && startHash !== '#artist-link-panel' && startHash !== '#import') {
        var fromQuery = null;
        current.artists.forEach(function (row) {
          if (row.id === want || row.artist_id === want) fromQuery = row;
        });
        if (fromQuery) {
          selectArtist(fromQuery, 'preview');
          return;
        }
      }
    }
    if (current.selected) {
      var keep = null;
      current.artists.forEach(function (row) {
        if (row.id === current.selected.id) keep = row;
      });
      selectArtist(keep || current.artists[0] || null, current.mode || 'preview');
    } else if (current.artists[0] && current.mode) {
      selectArtist(current.artists[0], current.mode);
    } else {
      renderSongs(null);
    }
  }

  function howItWasMadeOf(stored) {
    var rec = stored && stored.plaiground_ai_disclosure;
    var lib = global.PlaigroundAiDisclosure;
    if (!rec || !lib || typeof lib.howItWasMade !== 'function') return null;
    try { return lib.howItWasMade(rec); } catch (err) { return null; }
  }

  function storedRelease(me, release) {
    var list = me && me.profile && Array.isArray(me.profile.releases) ? me.profile.releases : [];
    var want = String((release && (release.uuid || release.id || release.tonegrid_release_id)) || '').toLowerCase();
    var i;
    for (i = 0; i < list.length; i += 1) {
      var id = String((list[i] && (list[i].tonegrid_release_id || list[i].id)) || '').toLowerCase();
      if (want && id === want) return list[i];
    }
    return null;
  }

  function releaseBelongs(row, artist, me) {
    if (!row || !artist) return false;
    var stored = storedRelease(me, row) || {};
    if (stored.plaiground_artist_id && stored.plaiground_artist_id === artist.id) return true;
    if (row.plaiground_artist_id && row.plaiground_artist_id === artist.id) return true;
    var artistName = String(artist.name || '').toLowerCase();
    var rowName = String(row.artist || row.artist_name || stored.artist_name || '').toLowerCase();
    if (artistName && rowName && artistName === rowName) return true;
    if (current.artists.length === 1) return true;
    return false;
  }

  function catalogForArtist(artist) {
    var me = current.me;
    var catalog = Array.isArray(current.catalog) ? current.catalog.slice() : [];
    var stored = me && me.profile && Array.isArray(me.profile.releases) ? me.profile.releases : [];
    stored.forEach(function (item) {
      var id = String((item && (item.tonegrid_release_id || item.id)) || '');
      if (!id) return;
      var exists = catalog.some(function (row) {
        return String(row.uuid || row.id || '').toLowerCase() === id.toLowerCase();
      });
      if (!exists) {
        catalog.push({
          uuid: id,
          title: item.title || 'Untitled',
          status: item.tonegrid_status || '',
          artist: '',
          plaiground_artist_id: item.plaiground_artist_id || '',
          deliveries: [],
        });
      }
    });
    return catalog.filter(function (row) { return releaseBelongs(row, artist, me); });
  }

  function renderSongs(artist) {
    var host = $('[data-artist-song-list]');
    var empty = $('[data-artist-songs-empty]');
    var panel = $('[data-artist-songs]');
    if (panel) {
      panel.hidden = !artist;
      if (panel.classList && panel.classList.toggle) panel.classList.toggle('is-hidden', !artist);
    }
    if (!host) return;
    host.textContent = '';
    if (!artist) {
      if (empty) empty.hidden = true;
      return;
    }
    var rows = catalogForArtist(artist);
    if (empty) empty.hidden = rows.length > 0;
    var statusApi = global.PlaigroundReleaseStatus;
    var playerApi = global.PlaigroundLivePlayer;
    rows.forEach(function (row) {
      var stored = storedRelease(current.me, row);
      var status = (row && row.status) || (stored && stored.tonegrid_status) || '';
      var info = statusApi ? statusApi.info(status) : { label: status || 'Draft', live: false };
      var card = document.createElement('div');
      card.className = 'artist-song';
      var top = document.createElement('div');
      top.className = 'artist-song-top';
      var title = document.createElement('a');
      title.href = 'song.html?id=' + encodeURIComponent(row.uuid || '');
      var strong = document.createElement('strong');
      strong.textContent = row.title || 'Untitled';
      title.appendChild(strong);
      var pill = document.createElement('span');
      pill.className = 'pill' + (info.live ? ' pill-green' : (info.dot === 'yellow' ? ' is-yellow' : (info.dot === 'red' ? ' is-red' : '')));
      pill.textContent = info.label || 'Draft';
      top.appendChild(title);
      top.appendChild(pill);
      card.appendChild(top);
      var made = howItWasMadeOf(stored);
      if (made) {
        var madeLine = document.createElement('p');
        madeLine.className = 'hint artist-song-made';
        madeLine.setAttribute('data-how-made', '');
        madeLine.textContent = made.text;
        card.appendChild(madeLine);
        if (made.description) {
          var madeDesc = document.createElement('p');
          madeDesc.className = 'hint artist-song-made-desc';
          madeDesc.setAttribute('data-how-made-desc', '');
          madeDesc.textContent = '\u201c' + made.description + '\u201d';
          card.appendChild(madeDesc);
        }
      }
      var player = document.createElement('div');
      player.className = 'owner-player';
      if (playerApi) {
        playerApi.mount(player, {
          status: info.live ? 'live' : status,
          deliveries: row.deliveries || [],
        }, { compact: true });
      }
      card.appendChild(player);
      card.appendChild(renderCodes(row, stored));
      host.appendChild(card);
    });
  }

  function renderCodes(row, stored) {
    var wrap = document.createElement('div');
    wrap.className = 'artist-codes';
    wrap.setAttribute('data-release-codes', '');
    var api = global.PlaigroundReleaseCodes;
    var codes = api && typeof api.codesFor === 'function'
      ? api.codesFor(row, stored)
      : { upc: '', tracks: [{ title: '', isrc: '' }] };
    appendCode(wrap, 'upc', 'UPC', codes.upc || '', '');
    (codes.tracks || []).forEach(function (track) {
      appendCode(wrap, 'isrc', 'ISRC', track && track.isrc, track && track.title);
    });
    return wrap;
  }

  function appendCode(host, kind, label, value, title) {
    var code = String(value || '').trim();
    var row = document.createElement('div');
    row.className = 'artist-code-row' + (code ? '' : ' is-pending');
    row.setAttribute('data-code-kind', kind);
    row.setAttribute('data-code-state', code ? 'ready' : 'pending');
    var name = String(title || '').trim();
    if (name) {
      var heading = document.createElement('p');
      heading.className = 'artist-code-title';
      heading.textContent = sanitizePartnerCopy(name);
      row.appendChild(heading);
    }
    var lab = document.createElement('span');
    lab.className = 'artist-code-label';
    lab.textContent = label;
    var val = document.createElement('span');
    val.className = 'artist-code-value';
    val.textContent = code || 'Pending';
    row.appendChild(lab);
    row.appendChild(val);
    if (code) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'artist-code-copy';
      btn.setAttribute('data-copy-code', code);
      btn.setAttribute('aria-label', 'Copy ' + label);
      btn.textContent = 'Copy';
      row.appendChild(btn);
    } else {
      var wait = document.createElement('span');
      wait.className = 'artist-code-wait';
      wait.textContent = 'Assigned after delivery.';
      row.appendChild(wait);
    }
    host.appendChild(row);
  }

  function copyText(value) {
    var text = String(value || '');
    if (!text) return Promise.resolve(false);
    var clip = global.navigator && global.navigator.clipboard;
    if (clip && typeof clip.writeText === 'function') {
      return clip.writeText(text).then(function () { return true; }, function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    try {
      var area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      if (document.body && document.body.appendChild) document.body.appendChild(area);
      if (area.select) area.select();
      var ok = document.execCommand && document.execCommand('copy');
      if (area.parentNode && area.parentNode.removeChild) area.parentNode.removeChild(area);
      return Boolean(ok);
    } catch (err) {
      return false;
    }
  }

  function onCopyCode(event) {
    var target = event && event.target;
    var btn = target && target.closest ? target.closest('[data-copy-code]') : null;
    if (!btn) return;
    var value = btn.getAttribute('data-copy-code') || '';
    if (!value) return;
    if (event.preventDefault) event.preventDefault();
    copyText(value).then(function (ok) {
      if (!ok) return;
      btn.textContent = 'Copied';
      global.setTimeout(function () { btn.textContent = 'Copy'; }, 1200);
    });
  }

  function rightsField(name) {
    return $('[data-rights-' + name + ']');
  }

  function rightsStatus(text, bad) {
    var el = rightsField('status');
    if (!el) return;
    el.hidden = !text;
    el.textContent = text || '';
    if (el.style) el.style.color = bad ? '#FF8A8A' : '';
  }

  function currentWriter() {
    return current.me && current.me.profile ? current.me.profile.writer : null;
  }

  function paintPublicRights(writer) {
    var body = $('[data-rights-public-body]');
    if (!body) return;
    body.textContent = '';
    var api = global.PlaigroundRightsInfo;
    var view = api && typeof api.publicRights === 'function'
      ? api.publicRights(writer)
      : { pro: '', publisherName: '', writerIpi: '' };
    function line(label, value) {
      var p = document.createElement('p');
      p.className = 'rights-public-line';
      var strong = document.createElement('strong');
      strong.textContent = label;
      p.appendChild(strong);
      p.appendChild(document.createTextNode(' ' + value));
      body.appendChild(p);
    }
    line('PRO', view.pro || 'Not set');
    if (view.publisherName) line('Publisher', view.publisherName);
    line('Writer IPI', view.writerIpi || 'Private');
    var note = document.createElement('p');
    note.className = 'hint';
    note.textContent = 'The BMI writer account number is not on the public profile.';
    body.appendChild(note);
  }

  function paintRights(artist) {
    setHidden('[data-rights-info]', !artist);
    var root = $('[data-rights-info]');
    if (!root || !artist) return;
    var writer = currentWriter();
    var locked = Boolean(writer && writer.locked_at && writer.ipi);
    var pro = rightsField('pro');
    if (pro) {
      pro.value = writer && writer.pro ? writer.pro : 'BMI';
      pro.disabled = locked;
    }
    var other = rightsField('pro-other');
    if (other) {
      other.value = writer && writer.pro_other ? writer.pro_other : '';
      other.disabled = locked;
    }
    var otherWrap = rightsField('other-wrap');
    if (otherWrap) otherWrap.hidden = !pro || pro.value !== 'Other';
    var account = rightsField('account');
    if (account) account.value = writer && writer.bmi_account ? writer.bmi_account : '';
    var ipi = rightsField('ipi');
    if (ipi) {
      ipi.value = writer && writer.ipi ? writer.ipi : '';
      ipi.readOnly = locked;
    }
    var publisher = rightsField('publisher');
    if (publisher) publisher.value = writer && writer.publisher_name ? writer.publisher_name : '';
    var publisherIpi = rightsField('publisher-ipi');
    if (publisherIpi) publisherIpi.value = writer && writer.publisher_ipi ? writer.publisher_ipi : '';
    var toggle = rightsField('ipi-public');
    if (toggle) toggle.checked = Boolean(writer && writer.ipi_public === true);
    paintPublicRights(writer);
  }

  function saveRights() {
    var api = global.PlaigroundRightsInfo;
    var client = global.PlaigroundWriterIpi;
    if (!api || !client || typeof client.saveWriter !== 'function') {
      rightsStatus('Could not save rights info right now.', true);
      return;
    }
    var pro = rightsField('pro');
    var checked = api.validate({
      pro: pro ? pro.value : 'BMI',
      pro_other: rightsField('pro-other') ? rightsField('pro-other').value : '',
      ipi: rightsField('ipi') ? rightsField('ipi').value : '',
      bmi_account: rightsField('account') ? rightsField('account').value : '',
      publisher_name: rightsField('publisher') ? rightsField('publisher').value : '',
      publisher_ipi: rightsField('publisher-ipi') ? rightsField('publisher-ipi').value : '',
      ipi_public: Boolean(rightsField('ipi-public') && rightsField('ipi-public').checked),
    });
    if (checked.error) {
      rightsStatus(checked.error, true);
      return;
    }
    var saveBtn = rightsField('save');
    if (saveBtn) saveBtn.disabled = true;
    rightsStatus('Saving...');
    client.saveWriter(null, checked.writer).then(function (result) {
      if (saveBtn) saveBtn.disabled = false;
      if (!result || !result.ok) {
        rightsStatus((result && result.error) || 'Could not save rights info right now.', true);
        return;
      }
      if (!current.me) current.me = { profile: {} };
      if (!current.me.profile) current.me.profile = {};
      current.me.profile.writer = result.writer;
      paintRights(current.selected);
      rightsStatus('Saved. Free to keep on your profile.');
    });
  }

  function loadMe() {
    if (global.PlaigroundMembership && typeof global.PlaigroundMembership.whenReady === 'function') {
      return global.PlaigroundMembership.whenReady().then(function (result) {
        return (result && result.data) || null;
      });
    }
    return fetch('/api/me', { credentials: 'same-origin', headers: { Accept: 'application/json' } })
      .then(function (response) { return response.json(); })
      .catch(function () { return null; });
  }

  function paintCreateCheck() {
    var api = checkApi();
    var name = $('#artist-create-name') ? $('#artist-create-name').value : '';
    var msg = $('#artist-create-check');
    var yellow = $('#artist-create-yellow');
    var red = $('#artist-create-red');
    if (!api) return { level: 'green' };
    var check = api.checkArtistName(name, { accountArtists: current.artists });
    if (msg) {
      msg.hidden = !name || check.level === 'empty';
      msg.textContent = check.level === 'green' && name
        ? 'No close match. This artist page can be created instantly.'
        : (check.copy || '');
      if (msg.classList && msg.classList.toggle) {
        msg.classList.toggle('is-green', Boolean(name) && check.level === 'green');
        msg.classList.toggle('is-yellow', check.level === 'yellow');
        msg.classList.toggle('is-red', check.level === 'red');
      }
    }
    if (yellow) yellow.hidden = check.level !== 'yellow';
    if (red) red.hidden = check.level !== 'red';
    if (check.level !== 'yellow') {
      var wrap = $('#artist-create-confirm-wrap');
      var box = $('#artist-create-confirm');
      if (wrap) wrap.hidden = true;
      if (box) box.checked = false;
    }
    return check;
  }

  function createArtist(forceReview) {
    var nameEl = $('#artist-create-name');
    var name = nameEl ? String(nameEl.value || '').trim() : '';
    if (!name) {
      showStatus('Artist name is required.');
      return Promise.resolve(null);
    }
    var legalFirst = $('#artist-create-legal-first') ? String($('#artist-create-legal-first').value || '').trim() : '';
    var legalLast = $('#artist-create-legal-last') ? String($('#artist-create-legal-last').value || '').trim() : '';
    var credits = (typeof PlaigroundReleaseCredits !== 'undefined' && PlaigroundReleaseCredits) || null;
    var legal = credits && typeof credits.validateLegalName === 'function'
      ? credits.validateLegalName(legalFirst, legalLast)
      : { error: (!legalFirst || !legalLast) ? 'Legal first and last name are both required.' : '', ok: Boolean(legalFirst && legalLast) };
    if (legal.error) {
      showStatus(legal.error);
      return Promise.resolve(null);
    }
    var check = paintCreateCheck();
    var confirmEl = $('#artist-create-confirm');
    var confirmDifferent = Boolean(confirmEl && confirmEl.checked);
    if (check.level === 'yellow' && !confirmDifferent) {
      showStatus((checkApi() && checkApi().YELLOW_COPY) || check.copy);
      return Promise.resolve(null);
    }
    return post('/api/me/artists', {
      action: 'create',
      artist_action: 'create',
      name: name,
      legal_first: legalFirst,
      legal_last: legalLast,
      confirm_different: confirmDifferent || Boolean(forceReview),
    }).then(function (result) {
      if (!result.ok) {
        showStatus((result.data && result.data.error) || 'Could not create artist.');
        return null;
      }
      applyMe(result.data);
      if (result.data && result.data.created) selectArtist(result.data.created, 'preview');
      if (nameEl) nameEl.value = '';
      if ($('#artist-create-legal-first')) $('#artist-create-legal-first').value = '';
      if ($('#artist-create-legal-last')) $('#artist-create-legal-last').value = '';
      paintCreateCheck();
      showStatus(check.level === 'red' || forceReview
        ? 'Held for review. This name was not sent to the store.'
        : 'Artist profile created.');
      return result.data;
    });
  }

  function linkArtist() {
    var collected = collectImportLinks({ strict: true });
    if (collected.error) {
      showStatus(collected.error);
      return Promise.resolve(null);
    }
    var first = collected.links && collected.links[0];
    if (!first) {
      showStatus('Pick a platform and paste the artist URL.');
      return Promise.resolve(null);
    }
    var urlEl = $('#artist-link-url');
    var nameEl = $('#artist-link-name');
    if (urlEl) urlEl.value = first.url || first.value || '';
    return post('/api/me/artists', {
      action: 'link',
      artist_action: 'link',
      url: first.url || first.value || (urlEl ? urlEl.value : ''),
      platform: first.platform || '',
      name: nameEl ? nameEl.value : '',
      platform_links: collected.links || [],
    }).then(function (result) {
      if (!result.ok) {
        showStatus((result.data && result.data.error) || 'Could not link artist.');
        return null;
      }
      applyMe(result.data);
      if (result.data && result.data.created) selectArtist(result.data.created, 'preview');
      if (urlEl) urlEl.value = '';
      if (nameEl) nameEl.value = '';
      var host = $('[data-artist-import-rows]');
      if (host) host.textContent = '';
      seedImportRows();
      showStatus('Linked artist profile created.');
      return result.data;
    });
  }

  function shrinkImage(dataUrl) {
    return new Promise(function (resolve) {
      if (typeof Image !== 'function' || typeof document === 'undefined' || !document.createElement) {
        resolve(dataUrl);
        return;
      }
      var img = new Image();
      img.onload = function () {
        try {
          var max = 800;
          var w = img.width || max;
          var h = img.height || max;
          if (w > max || h > max) {
            var scale = Math.min(max / w, max / h);
            w = Math.round(w * scale);
            h = Math.round(h * scale);
          }
          var canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          var ctx = canvas.getContext && canvas.getContext('2d');
          if (!ctx || typeof canvas.toDataURL !== 'function') {
            resolve(dataUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', 0.82));
        } catch (err) {
          resolve(dataUrl);
        }
      };
      img.onerror = function () { resolve(dataUrl); };
      img.src = dataUrl;
    });
  }

  function scheduleSave() {
    if (painting || !current.selected) return;
    if (saveTimer) {
      try { clearTimeout(saveTimer); } catch (err) {}
    }
    saveTimer = setTimeout(function () {
      saveTimer = null;
      saveArtist({ quiet: true });
    }, 350);
  }

  function flushSave() {
    if (painting || !current.selected) return Promise.resolve(null);
    if (saveTimer) {
      try { clearTimeout(saveTimer); } catch (err) {}
      saveTimer = null;
    }
    return saveArtist({ quiet: true, keepalive: true });
  }

  function keepQuietSave(data) {
    if (!data) return;
    if (data.profile) {
      current.me = data;
      current.artists = rosterFromMe(data);
    }
    if (data.updated) {
      current.selected = data.updated;
      if (data.updated.photo) current.photo = data.updated.photo;
    }
    renderList();
  }

  function saveArtist(opts) {
    var quiet = Boolean(opts && opts.quiet);
    var keepalive = Boolean(opts && opts.keepalive);
    if (!current.selected) {
      if (!quiet) showError('Select an artist first.');
      return Promise.resolve(null);
    }
    if (saveInFlight) {
      saveAgain = true;
      if (keepalive) saveAgainKeepalive = true;
      return Promise.resolve(null);
    }
    showError('');
    var platforms = collectPlatformLinks({ strict: !quiet });
    if (platforms.error) {
      if (!quiet) showError(platforms.error);
      return Promise.resolve(null);
    }
    saveInFlight = true;
    var nameEl = $('#artist-name');
    var nextPhoto = current.photo || '';
    var storedPhoto = current.selected.photo || '';
    var legacy = { spotify_id: '', apple_id: '', store_url: '' };
    (platforms.links || []).forEach(function (row) {
      if (!legacy.store_url && row && (row.url || row.value)) legacy.store_url = row.url || row.value;
      if (row && row.platform === 'spotify') legacy.spotify_id = row.id || row.value || '';
      if (row && (row.platform === 'apple' || row.platform === 'apple-music')) legacy.apple_id = row.id || row.value || '';
    });
    var body = {
      action: 'update',
      artist_action: 'update',
      id: current.selected.id,
      artist_id: current.selected.artist_id || current.selected.id,
      name: nameEl ? nameEl.value : current.selected.name,
      bio: $('#artist-bio') ? $('#artist-bio').value : '',
      genres: selectedGenres(),
      platform_links: platforms.links || [],
      spotify_id: legacy.spotify_id,
      apple_id: legacy.apple_id,
      store_url: legacy.store_url,
      human_contributions: (function () { syncContributionHooks(); return readChecks('data-human-contribution'); }()),
      ai_contributions: readChecks('data-ai-contribution'),
      ai_process_detail: $('#artist-ai-detail') ? $('#artist-ai-detail').value : '',
      ai_involvement_percent: involvementValue(),
      creation_class: readCreationClass(),
      ai_mix: readAiMix(),
      change_request: $('#artist-change') ? $('#artist-change').value : '',
      legal_first: $('#artist-legal-first') ? $('#artist-legal-first').value : '',
      legal_last: $('#artist-legal-last') ? $('#artist-legal-last').value : '',
      confirm_different: true,
    };
    if (nextPhoto !== storedPhoto) body.photo = nextPhoto;
    return post('/api/me/artists', body, { keepalive: keepalive }).then(function (result) {
      saveInFlight = false;
      if (saveAgain) {
        saveAgain = false;
        var againKeep = saveAgainKeepalive;
        saveAgainKeepalive = false;
        return saveArtist({ quiet: true, keepalive: againKeep });
      }
      if (!result.ok || !result.data || !result.data.updated) {
        showError((result.data && result.data.error) || 'Could not save artist.');
        return null;
      }
      if (quiet) keepQuietSave(result.data);
      else {
        applyMe(result.data);
        selectArtist(result.data.updated, 'edit');
        showStatus('Artist profile saved.');
      }
      return result.data;
    }).catch(function () {
      saveInFlight = false;
      showError('Could not save artist.');
      return null;
    });
  }

  function confirmDelete(artist) {
    var name = artist && artist.name ? (' “' + artist.name + '”') : '';
    var message = 'Delete this artist profile' + name + ' from PLAIGROUND? This cannot be undone.';
    if (typeof global.confirm !== 'function') return false;
    return global.confirm(message);
  }

  function deleteArtist(id) {
    var want = String(id || (current.selected && current.selected.id) || '').trim();
    var found = null;
    current.artists.forEach(function (row) { if (row.id === want || row.artist_id === want) found = row; });
    if (!found) {
      showError('Select an artist first.');
      return Promise.resolve(null);
    }
    if (!confirmDelete(found)) return Promise.resolve({ cancelled: true });
    showError('');
    return post('/api/me/artists', {
      action: 'delete',
      artist_action: 'delete',
      id: found.id,
      artist_id: found.artist_id || found.id,
    }).then(function (result) {
      if (!result.ok || !result.data || !result.data.deleted) {
        var err = (result.data && result.data.error) || 'The store / the distributor cannot delete this artist.';
        showError(err);
        showStatus(err);
        return null;
      }
      var keepId = current.selected && current.selected.id === found.id ? '' : (current.selected && current.selected.id);
      current.selected = null;
      applyMe(result.data);
      if (keepId) {
        var keep = null;
        current.artists.forEach(function (row) { if (row.id === keepId) keep = row; });
        if (keep) selectArtist(keep);
      } else if (!current.artists.length) {
        selectArtist(null);
        setHidden('[data-artist-edit]', true);
        setHidden('[data-artist-preview]', true);
      }
      showStatus('Artist profile deleted.');
      return result.data;
    });
  }

  function readFile(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () { resolve(String(reader.result || '')); };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function bind() {
    try {
    fillGenreSelect();
    var list = $('[data-artist-list]');
    if (list) {
      list.addEventListener('click', function (event) {
        var more = event.target && event.target.closest && event.target.closest('.artist-card-more');
        if (more) return;
        var release = event.target && event.target.closest && event.target.closest('[data-new-release]');
        if (release) return;
        var btn = event.target && event.target.closest && event.target.closest('[data-artist-id]');
        if (!btn) return;
        var id = btn.getAttribute('data-artist-id');
        var found = null;
        current.artists.forEach(function (row) { if (row.id === id) found = row; });
        selectArtist(found, 'preview');
      });
      if (list.addEventListener) {
        list.addEventListener('toggle', function (event) {
          var open = event && event.target;
          if (!open || !open.open || !open.classList || !open.classList.contains('artist-card-more')) return;
          Array.prototype.forEach.call(list.querySelectorAll('details.artist-card-more'), function (row) {
            if (row !== open) row.open = false;
          });
        }, true);
      }
    }
    var genreSel = $('#artist-genre');
    if (genreSel) {
      genreSel.addEventListener('change', function () {
        var pick = canonicalGenre(genreSel.value);
        if (!pick) return;
        var values = selectedGenres();
        if (values.indexOf(pick) === -1 && values.length < MAX_GENRES) values.push(pick);
        renderGenrePicks(values);
        genreSel.value = '';
        scheduleSave();
      });
    }
    var picks = $('[data-artist-genre-picks]');
    if (picks) {
      picks.addEventListener('click', function (event) {
        var pill = event.target && event.target.closest && event.target.closest('[data-genre]');
        if (!pill) return;
        var next = selectedGenres().filter(function (name) { return name !== pill.getAttribute('data-genre'); });
        renderGenrePicks(next);
        scheduleSave();
      });
    }
    var photoPick = $('[data-artist-photo-pick]');
    var photoInput = $('#artist-photo');
    if (photoPick && photoInput) {
      photoPick.addEventListener('click', function () { photoInput.click(); });
      photoInput.addEventListener('change', function () {
        var file = photoInput.files && photoInput.files[0];
        if (!file) return;
        readFile(file).then(function (data) {
          if (!PHOTO_RE.test(data)) {
            showError('Photo must be a JPG or PNG.');
            return;
          }
          return shrinkImage(data).then(function (ready) {
            if (!PHOTO_RE.test(ready)) {
              showError('Photo must be a JPG or PNG.');
              return;
            }
            current.photo = ready;
            setPhoto('[data-artist-photo-edit]', ready);
            showError('');
            saveArtist({ quiet: true });
          });
        });
      });
    }
    var createName = $('#artist-create-name');
    if (createName) {
      createName.addEventListener('input', paintCreateCheck);
      createName.addEventListener('change', paintCreateCheck);
    }
    var createBtn = $('[data-artist-create]');
    if (createBtn) createBtn.addEventListener('click', function () { createArtist(false); });
    var reviewBtn = $('#artist-create-review');
    if (reviewBtn) reviewBtn.addEventListener('click', function () { createArtist(true); });
    var continueBtn = $('#artist-create-continue');
    if (continueBtn) {
      continueBtn.addEventListener('click', function () {
        var wrap = $('#artist-create-confirm-wrap');
        if (wrap) wrap.hidden = false;
      });
    }
    Array.prototype.forEach.call(document.querySelectorAll('[data-artist-add]'), function (btn) {
      btn.addEventListener('click', function (event) {
        if (event && event.preventDefault) event.preventDefault();
        openArtistForm('add');
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-artist-import]'), function (btn) {
      btn.addEventListener('click', function (event) {
        if (event && event.preventDefault) event.preventDefault();
        openArtistForm('import');
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-artist-goto-link]'), function (btn) {
      btn.addEventListener('click', function () {
        openArtistForm('import');
      });
    });
    var startHash = '';
    try { startHash = String((global.location && global.location.hash) || '').toLowerCase(); } catch (err) { startHash = ''; }
    if (startHash === '#artist-link-panel' || startHash === '#import') openArtistForm('import');
    else if (startHash === '#artist-create-panel' || startHash === '#add') openArtistForm('add');
    var linkBtn = $('[data-artist-link]');
    if (linkBtn) linkBtn.addEventListener('click', function () { linkArtist(); });
    var saveBtn = $('[data-artist-save]');
    if (saveBtn) saveBtn.addEventListener('click', function () { saveArtist(); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-artist-delete]'), function (btn) {
      btn.addEventListener('click', function () {
        deleteArtist(btn.getAttribute('data-artist-delete') || '');
      });
    });
    if (list) {
      list.addEventListener('click', function (event) {
        var del = event.target && event.target.closest && event.target.closest('[data-artist-delete]');
        if (!del) return;
        event.preventDefault();
        event.stopPropagation();
        deleteArtist(del.getAttribute('data-artist-delete') || '');
      });
    }
    var range = $('#artist-ai-range');
    var num = $('#artist-ai-percent');
    if (range && num) {
      range.addEventListener('input', function () {
        num.value = range.value;
        paintAiMeter();
      });
      num.addEventListener('input', function () {
        if (String(num.value || '').trim() !== '') range.value = String(Math.max(0, Math.min(100, Number(num.value) || 0)));
        paintAiMeter();
      });
    }
    Array.prototype.forEach.call(document.querySelectorAll('[data-human-contribution], [data-ai-contribution]'), function (box) {
      box.addEventListener('change', function () {
        paintAiMeter();
        scheduleSave();
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-artist-class-pick]'), function (box) {
      box.addEventListener('change', function () {
        syncAiMixVisibility();
        syncContributionHooks();
        paintAiMeter();
        scheduleSave();
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-ai-mix]'), function (box) {
      box.addEventListener('change', function () {
        syncContributionHooks();
        paintAiMeter();
        scheduleSave();
      });
    });
    var detail = $('#artist-ai-detail');
    if (detail) {
      detail.addEventListener('input', function () {
        paintAiMeter();
        scheduleSave();
      });
    }
    var addImport = $('[data-artist-import-add]');
    if (addImport) {
      addImport.addEventListener('click', function () {
        addImportRow(null);
      });
    }
    Array.prototype.forEach.call(document.querySelectorAll('[data-artist-mapping-plai]'), function (btn) {
      btn.addEventListener('click', function (event) {
        if (event && event.preventDefault) event.preventDefault();
        openMappingPlai();
      });
    });
    var addPlatform = $('[data-artist-platform-add]');
    if (addPlatform) {
      addPlatform.addEventListener('click', function () {
        if (current.selected && current.selected.locked === true) return;
        addPlatformRow(null, false);
      });
    }
    var doneEdit = $('[data-artist-edit-done]');
    if (doneEdit) {
      doneEdit.addEventListener('click', function () {
        if (current.selected) selectArtist(current.selected, 'preview');
      });
    }
    if (document.addEventListener) {
      document.addEventListener('click', function (event) {
        var target = event && event.target;
        var editBtn = target && target.closest ? target.closest('[data-artist-edit-open]') : null;
        if (!editBtn) return;
        if (event.preventDefault) event.preventDefault();
        var id = editBtn.getAttribute('data-artist-edit-open') || (current.selected && current.selected.id) || '';
        var found = null;
        current.artists.forEach(function (row) { if (row.id === id || row.artist_id === id) found = row; });
        if (found) selectArtist(found, 'edit');
      });
    }
    ['#artist-bio', '#artist-change', '#artist-name', '#artist-legal-first', '#artist-legal-last'].forEach(function (sel) {
      var field = $(sel);
      if (!field || !field.addEventListener) return;
      field.addEventListener('input', scheduleSave);
      field.addEventListener('change', scheduleSave);
      field.addEventListener('blur', scheduleSave);
    });
    if (range) {
      range.addEventListener('input', scheduleSave);
      range.addEventListener('change', scheduleSave);
    }
    if (num) {
      num.addEventListener('input', scheduleSave);
      num.addEventListener('change', scheduleSave);
    }
    if (global.document && global.document.addEventListener) {
      global.document.addEventListener('visibilitychange', function () {
        if (global.document.hidden) flushSave();
      });
    }
    if (typeof global.addEventListener === 'function') {
      global.addEventListener('pagehide', flushSave);
    }
    } catch (err) { /* Add artist stays bound at document level; still load the roster. */ }

    var songHost = $('[data-artist-song-list]');
    if (songHost && songHost.addEventListener) songHost.addEventListener('click', onCopyCode);
    var rightsSave = rightsField('save');
    if (rightsSave && rightsSave.addEventListener) rightsSave.addEventListener('click', saveRights);
    var rightsPro = rightsField('pro');
    if (rightsPro && rightsPro.addEventListener) {
      rightsPro.addEventListener('change', function () {
        var wrap = rightsField('other-wrap');
        if (wrap) wrap.hidden = rightsPro.value !== 'Other';
      });
    }
    seedImportRows();
    Promise.all([
      loadMe(),
      fetch('/api/tonegrid/releases', { credentials: 'same-origin', headers: { Accept: 'application/json' } })
        .then(function (response) { return response.json(); })
        .then(function (data) { return (data && data.releases) || []; })
        .catch(function () { return []; }),
      fetch('/api/tonegrid/stores', { credentials: 'same-origin', headers: { Accept: 'application/json' } })
        .then(function (response) { return response.json(); })
        .then(function (data) { return (data && data.stores) || []; })
        .catch(function () { return []; }),
    ]).then(function (results) {
      current.catalog = results[1] || [];
      applyStoreCatalog(results[2] || []);
      applyMe(results[0]);
    });
  }

  if (document.addEventListener) {
    document.addEventListener('click', onArtistChoiceClick);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();

  global.PlaigroundArtists = {
    rosterFromMe: rosterFromMe,
    applyMe: applyMe,
    catalogForArtist: catalogForArtist,
    renderSongs: renderSongs,
    selectArtist: selectArtist,
    uploadHrefForArtist: uploadHrefForArtist,
    artistInitials: artistInitials,
    createArtist: createArtist,
    linkArtist: linkArtist,
    saveArtist: saveArtist,
    scheduleSave: scheduleSave,
    flushSave: flushSave,
    deleteArtist: deleteArtist,
    isAccepted: isAccepted,
    paintCreateCheck: paintCreateCheck,
    paintAiFields: paintAiFields,
    involvementValue: involvementValue,
    openArtistForm: openArtistForm,
    previewArtist: previewArtist,
    editArtist: editArtist,
    addImportRow: addImportRow,
    addPlatformRow: addPlatformRow,
    renderPlatforms: renderPlatforms,
    collectPlatformLinks: collectPlatformLinks,
    collectImportLinks: collectImportLinks,
    linksForArtist: linksForArtist,
    applyStoreCatalog: applyStoreCatalog,
    openMappingPlai: openMappingPlai,
    queryArtistId: queryArtistId,
    troubleshootHref: troubleshootHref,
    syncArtistTroubleshoot: syncArtistTroubleshoot,
  };
})(typeof window !== 'undefined' ? window : this);
