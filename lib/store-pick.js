/**
 * Store picker shared by upload and edit release.
 * Default: every store pre-selected, list collapsed.
 * "Pre-select all stores" stays on until Customize + uncheck.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.PlaigroundStorePick = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  var DEFAULT_STORES = [
    { slug: 'spotify', name: 'Spotify' },
    { slug: 'apple-music', name: 'Apple Music' },
    { slug: 'amazon-music', name: 'Amazon Music' },
    { slug: 'deezer', name: 'Deezer' },
    { slug: 'tidal', name: 'Tidal' },
    { slug: 'soundcloud', name: 'SoundCloud' },
    { slug: 'boomplay', name: 'Boomplay' },
    { slug: 'audiomack', name: 'Audiomack' },
    { slug: 'pandora', name: 'Pandora' },
    { slug: 'napster', name: 'Napster' },
    { slug: 'anghami', name: 'Anghami' },
    { slug: 'tiktok', name: 'TikTok' },
    { slug: 'tiktok-music', name: 'TikTok Music' },
    { slug: 'iheartradio', name: 'iHeartRadio' },
    { slug: 'kkbox', name: 'KKBOX' },
    { slug: 'jiosaavn', name: 'JioSaavn' },
    { slug: 'youtube', name: 'YouTube' },
  ];

  var FAQ_DISPLAY_NAMES = {
    '7digital': '7digital',
    acrcloud: 'ACRCloud',
    'amazon-music': 'Amazon Music',
    anghami: 'Anghami',
    'apple-music': 'Apple Music',
    'apple-music-video': 'Apple Music Video',
    audiomack: 'Audiomack',
    'audiomack-video': 'Audiomack Video',
    awa: 'AWA',
    bandcamp: 'Bandcamp',
    beatport: 'Beatport',
    boomplay: 'Boomplay',
    'boomplay-video': 'Boomplay Video',
    canva: 'Canva',
    'claro-musica': 'Claro Música',
    deezer: 'Deezer',
    'facebook-audio-library': 'Facebook Audio Library',
    'facebook-rights-manager': 'Facebook Rights Manager',
    flo: 'FLO',
    gaana: 'Gaana',
    iheartradio: 'iHeartRadio',
    imusica: 'iMusica',
    'instagram-facebook': 'Instagram/Facebook',
    jiosaavn: 'JioSaavn',
    joox: 'JOOX',
    kkbox: 'KKBox',
    lickd: 'Lickd',
    melon: 'Melon',
    mixcloud: 'Mixcloud',
    napster: 'Napster',
    netease: 'NetEase Cloud Music',
    nuuday: 'Nuuday',
    pandora: 'Pandora',
    peloton: 'Peloton',
    pinterest: 'Pinterest',
    qobuz: 'Qobuz',
    roxi: 'Roxi',
    snapchat: 'Snapchat',
    soundcloud: 'SoundCloud',
    soundexchange: 'SoundExchange',
    'soundtrack-your-brand': 'Soundtrack Your Brand',
    spotify: 'Spotify',
    taobao: 'Taobao',
    'tencent-music': 'Tencent Music',
    tidal: 'Tidal',
    'tidal-video': 'TIDAL Video',
    tiktok: 'TikTok',
    'tiktok-music': 'TikTok Music',
    trace: 'Trace',
    trebel: 'Trebel',
    'tuned-global': 'Tuned Global',
    vevo: 'Vevo',
    youtube: 'YouTube',
    'youtube-content-id': 'YouTube Content ID',
    'youtube-music': 'YouTube Music',
  };

  var FAQ_GROUP_DEFS = [
    {
      key: 'streaming',
      title: 'Streaming',
      slugs: [
        'spotify', 'apple-music', 'youtube-music', 'amazon-music', 'deezer', 'tidal',
        'pandora', 'soundcloud', 'audiomack', 'boomplay', 'anghami', 'jiosaavn',
        'netease', 'tencent-music', 'kkbox', 'joox', 'melon', 'flo', 'gaana',
        'napster', 'qobuz', '7digital', 'awa', 'iheartradio', 'mixcloud', 'trebel',
        'nuuday', 'tuned-global', 'claro-musica', 'imusica', 'roxi', 'trace', 'peloton',
      ],
    },
    {
      key: 'social',
      title: 'Social / video',
      slugs: [
        'youtube', 'tiktok', 'tiktok-music', 'instagram-facebook', 'snapchat', 'vevo',
        'apple-music-video', 'audiomack-video', 'boomplay-video', 'tidal-video',
      ],
    },
    {
      key: 'rights',
      title: 'Rights / tools',
      note: 'Still delivered, not a listening app.',
      slugs: [
        'youtube-content-id', 'facebook-rights-manager', 'facebook-audio-library',
        'soundexchange', 'acrcloud', 'canva', 'pinterest', 'lickd',
        'soundtrack-your-brand', 'bandcamp', 'beatport', 'taobao',
      ],
    },
  ];

  function prettySlug(slug) {
    return String(slug || '').replace(/[-_]+/g, ' ').replace(/\b\w/g, function (ch) {
      return ch.toUpperCase();
    });
  }

  function storeName(row) {
    if (!row) return '';
    if (typeof row === 'string') return prettySlug(row);
    var slug = row.slug || '';
    var name = row.name || '';
    if (name && String(name).toLowerCase() !== String(slug).toLowerCase()) return name;
    return prettySlug(slug || name);
  }

  function storeKey(value) {
    return String(value || '').trim().toLowerCase().replace(/[\s_]+/g, '-');
  }

  function isExcludedStore(row) {
    var slug = typeof row === 'string' ? row : (row && (row.slug || row.dsp || row.dsp_slug || ''));
    if (storeKey(slug) === 'youtube-music' || storeKey(slug) === 'youtubemusic') return true;
    var name = typeof row === 'string' ? '' : String((row && (row.name || row.title)) || '');
    return storeKey(name) === 'youtube-music' || storeKey(name) === 'youtubemusic';
  }

  function isYoutubeStore(row) {
    var slug = typeof row === 'string' ? row : (row && (row.slug || row.dsp || row.dsp_slug || row.value || ''));
    var key = storeKey(slug);
    if (key === 'youtube' || key.indexOf('youtube-') === 0 || key.indexOf('youtube_') === 0) return true;
    var name = typeof row === 'string' ? slug : String((row && (row.name || row.title)) || '');
    var nameKey = storeKey(name);
    return nameKey === 'youtube' || nameKey.indexOf('youtube-') === 0;
  }

  function draftUsesAi(draft) {
    var how = String((draft && (draft.made_how || draft.madeHow)) || '').trim().toLowerCase();
    if (how === 'ai_assisted' || how === 'fully_ai' || how === 'full_ai') return true;
    return Boolean(draft && (draft.ai_used === true || draft.ai_used === 'true'));
  }

  function withoutYoutubeStores(list) {
    return (list || []).filter(function (row) { return !isYoutubeStore(row); }).map(function (row) {
      return typeof row === 'string' ? row : (row && (row.slug || row.dsp || row.name)) || row;
    }).filter(Boolean);
  }

  function storesForAiSubmit(list, draft) {
    var slugs = selectableSlugs(list);
    if (!draftUsesAi(draft)) return slugs;
    return slugs.filter(function (slug) { return !isYoutubeStore(slug); });
  }

  function isInactiveStore(row) {
    if (!row || typeof row !== 'object') return false;
    if (row.active === false || row.is_active === false || row.enabled === false) return true;
    if (row.inactive === true) return true;
    var status = String(row.status || row.state || '').trim().toLowerCase();
    return status === 'inactive' || status === 'disabled' || status === 'off';
  }

  function isSelectableStore(row) {
    return !isInactiveStore(row) && !isExcludedStore(row);
  }

  function normalizeStores(list) {
    var out = [];
    var seen = {};
    (list || []).forEach(function (row) {
      var slug = typeof row === 'string' ? row : (row && (row.slug || row.dsp || row.name));
      slug = String(slug || '').trim().toLowerCase();
      if (!slug || seen[slug]) return;
      seen[slug] = true;
      out.push({ slug: slug, name: storeName(typeof row === 'string' ? slug : row) || prettySlug(slug) });
    });
    return out;
  }

  function selectableStores(list) {
    return normalizeStores((list || []).filter(isSelectableStore));
  }

  function selectableSlugs(list) {
    return selectableStores(list).map(function (row) { return row.slug; });
  }

  var INACTIVE_STORE_COPY = 'YouTube Music is not available. Choose other stores and submit again.';
  var AI_YOUTUBE_COPY = 'YouTube is not available for AI releases. It stays off for this submit.';

  function blockedStores(list) {
    return normalizeStores((list || []).filter(function (row) {
      return isInactiveStore(row) || isExcludedStore(row);
    }));
  }

  function selectedRaw(root) {
    if (!root) return [];
    var list = q(root, '[data-store-list]') || q(root, '[data-edit-stores]');
    var allBox = q(root, '[data-store-all]');
    return allBox && allBox.checked ? slugsFrom(list, false) : slugsFrom(list, true);
  }

  function selectedBlocked(root) {
    return blockedStores(selectedRaw(root));
  }

  function inactiveStoreError(list) {
    var blocked = blockedStores(list);
    var hasYt = blocked.some(function (row) { return isExcludedStore(row); });
    if (!blocked.length || hasYt) return INACTIVE_STORE_COPY;
    var names = blocked.map(function (row) { return row.name || prettySlug(row.slug); }).filter(Boolean);
    if (names.length === 1) {
      return names[0] + ' is not available. Choose other stores and submit again.';
    }
    return 'One of those destinations is not available. Uncheck it and submit again.';
  }

  function q(root, sel) {
    return root && root.querySelector ? root.querySelector(sel) : null;
  }

  function setHidden(el, hidden) {
    if (!el) return;
    el.hidden = Boolean(hidden);
    if (el.classList && el.classList.toggle) el.classList.toggle('is-hidden', Boolean(hidden));
    else if (el.classList) {
      if (hidden && el.classList.add) el.classList.add('is-hidden');
      if (!hidden && el.classList.remove) el.classList.remove('is-hidden');
    }
  }

  function listBoxes(list) {
    if (!list || !list.querySelectorAll) return [];
    return Array.prototype.slice.call(list.querySelectorAll('input[type="checkbox"]'));
  }

  function slugsFrom(list, checkedOnly) {
    return listBoxes(list).filter(function (box) {
      return !checkedOnly || box.checked;
    }).map(function (box) { return box.value; });
  }

  function selected(root) {
    if (!root) return [];
    var list = q(root, '[data-store-list]') || q(root, '[data-edit-stores]');
    var allBox = q(root, '[data-store-all]');
    var slugs = allBox && allBox.checked ? slugsFrom(list, false) : slugsFrom(list, true);
    slugs = selectableSlugs(slugs);
    if (root.getAttribute && root.getAttribute('data-block-youtube') === '1') {
      slugs = slugs.filter(function (slug) { return !isYoutubeStore(slug); });
    }
    return slugs;
  }

  function asCount(value) {
    var n = Number(value);
    return n > 0 ? n : 0;
  }

  function isAllStores(picked, total, allOn) {
    var n = asCount(total);
    var p = asCount(picked);
    if (allOn) return true;
    if (n > 0 && p >= n) return true;
    return false;
  }

  function summaryCopyStyle(root, summary) {
    var fromSummary = summary && summary.getAttribute ? summary.getAttribute('data-store-copy') : '';
    var fromRoot = root && root.getAttribute ? root.getAttribute('data-store-copy') : '';
    return String(fromSummary || fromRoot || '').trim();
  }

  function isDefaultCatalog(list) {
    var live = selectableStores(list);
    var fallback = selectableStores(DEFAULT_STORES);
    if (!live.length || live.length !== fallback.length) return false;
    return live.every(function (row, i) {
      return row && fallback[i] && row.slug === fallback[i].slug;
    });
  }

  function formatReviewSummary(picked, total, allOn, style) {
    var n = asCount(total);
    var p = asCount(picked);
    if (style === 'included') {
      if (isAllStores(p, n, allOn)) return n ? ('All ' + n + ' stores · included') : 'All stores · included';
      if (n) return p + ' of ' + n + ' stores';
      return p ? (p + ' stores') : 'All stores · included';
    }
    if (isAllStores(p, n, allOn) && n) return 'All ' + n + ' stores will receive this release.';
    if (n) return p + ' of ' + n + ' stores selected.';
    return 'All stores will receive this release.';
  }

  function formatSubmitted(picked, total, allOn) {
    var n = asCount(total);
    var p = asCount(picked);
    if (!n && !p) return '';
    if (isAllStores(p, n, allOn)) return 'All ' + (n || p) + ' stores';
    return p + ' of ' + n + ' stores';
  }

  function faqFallbackStores() {
    var out = [];
    FAQ_GROUP_DEFS.forEach(function (def) {
      def.slugs.forEach(function (slug) {
        out.push({ slug: slug, name: FAQ_DISPLAY_NAMES[slug] || prettySlug(slug) });
      });
    });
    return out;
  }

  function faqLabel(row) {
    if (!row) return '';
    var slug = String(row.slug || '').toLowerCase();
    if (slug && FAQ_DISPLAY_NAMES[slug]) return FAQ_DISPLAY_NAMES[slug];
    return row.name || prettySlug(slug);
  }

  function groupFaqStores(list) {
    var stores = normalizeStores(list && list.length ? list : faqFallbackStores());
    var bySlug = {};
    stores.forEach(function (row) { bySlug[row.slug] = row; });
    var used = {};
    var groups = [];
    FAQ_GROUP_DEFS.forEach(function (def) {
      var items = [];
      def.slugs.forEach(function (slug) {
        if (!bySlug[slug]) return;
        used[slug] = true;
        items.push({ slug: slug, name: faqLabel(bySlug[slug]) });
      });
      if (!items.length) return;
      groups.push({
        key: def.key,
        title: def.title,
        note: def.note || '',
        names: items.map(function (item) { return item.name; }),
        stores: items,
      });
    });
    var extra = stores.filter(function (row) { return !used[row.slug]; });
    if (extra.length) {
      groups.push({
        key: 'also',
        title: 'Also delivered',
        note: '',
        names: extra.map(faqLabel),
        stores: extra.map(function (row) {
          return { slug: row.slug, name: faqLabel(row) };
        }),
      });
    }
    return groups;
  }

  function formatFaqStores(list) {
    var stores = normalizeStores(list && list.length ? list : faqFallbackStores());
    var groups = groupFaqStores(stores);
    var names = stores.map(faqLabel).filter(Boolean);
    var count = names.length;
    return {
      count: count,
      names: names,
      groups: groups,
      // Do not paint stores.length. The public sentence stays "every major store."
      sentence: 'We deliver to every major store.',
    };
  }

  function faqDoc(root) {
    return (root && root.ownerDocument)
      || (typeof document !== 'undefined' ? document : null);
  }

  function paintFaqStoreGroups(host, groups, doc) {
    if (!host) return;
    host.textContent = '';
    if (Array.isArray(host.children)) host.children.length = 0;
    groups.forEach(function (group) {
      var wrap = doc && doc.createElement ? doc.createElement('div') : { children: [] };
      wrap.className = 'faq-store-group';
      var heading = doc && doc.createElement ? doc.createElement('h3') : { textContent: '' };
      heading.textContent = group.title;
      if (wrap.appendChild) wrap.appendChild(heading);
      if (group.note) {
        var note = doc && doc.createElement ? doc.createElement('p') : { textContent: '' };
        note.className = 'faq-store-note';
        note.textContent = group.note;
        if (wrap.appendChild) wrap.appendChild(note);
      }
      var ul = doc && doc.createElement ? doc.createElement('ul') : { children: [] };
      group.names.forEach(function (name) {
        var item = doc && doc.createElement ? doc.createElement('li') : { textContent: '' };
        item.textContent = name;
        if (ul.appendChild) ul.appendChild(item);
      });
      if (wrap.appendChild) wrap.appendChild(ul);
      if (host.appendChild) host.appendChild(wrap);
    });
  }

  function paintFaqStores(root, list) {
    var info = formatFaqStores(list);
    if (!root) return info;
    var sentenceEls = root.querySelectorAll
      ? root.querySelectorAll('[data-faq-store-count]')
      : [];
    if ((!sentenceEls || !sentenceEls.length) && root.querySelector) {
      var one = root.querySelector('[data-faq-store-count]');
      sentenceEls = one ? [one] : [];
    }
    Array.prototype.forEach.call(sentenceEls, function (sentence) {
      sentence.textContent = info.sentence;
    });
    var doc = faqDoc(root);
    var groupsHost = root.querySelector ? root.querySelector('[data-faq-store-groups]') : null;
    if (groupsHost) paintFaqStoreGroups(groupsHost, info.groups, doc);
    var host = root.querySelector ? root.querySelector('[data-faq-store-list]') : null;
    if (host && !groupsHost) {
      host.textContent = '';
      if (Array.isArray(host.children)) host.children.length = 0;
      info.names.forEach(function (name) {
        var item = doc && doc.createElement ? doc.createElement('li') : { textContent: name };
        item.textContent = name;
        if (host.appendChild) host.appendChild(item);
      });
    }
    return info;
  }

  function ensureChrome(root, doc) {
    if (q(root, '[data-store-all]')) {
      if (!q(root, '[data-store-list]') && q(root, '[data-edit-stores]')) {
        q(root, '[data-edit-stores]').setAttribute('data-store-list', '');
      }
      return;
    }
    var bar = doc.createElement('div');
    bar.className = 'store-pick-bar';
    var toggle = doc.createElement('label');
    toggle.className = 'toggle-line';
    var box = doc.createElement('input');
    box.className = 'toggle-input';
    box.type = 'checkbox';
    box.setAttribute('data-store-all', '');
    box.checked = true;
    var knob = doc.createElement('span');
    knob.className = 'toggle on';
    knob.setAttribute('aria-hidden', 'true');
    var text = doc.createElement('span');
    text.textContent = 'Pre-select all stores';
    toggle.appendChild(box);
    toggle.appendChild(knob);
    toggle.appendChild(text);
    var customize = doc.createElement('button');
    customize.type = 'button';
    customize.className = 'btn btn-ghost btn-sm';
    customize.setAttribute('data-store-customize', '');
    customize.textContent = 'Customize';
    bar.appendChild(toggle);
    bar.appendChild(customize);
    var summary = doc.createElement('p');
    summary.className = 'hint';
    summary.setAttribute('data-store-summary', '');
    var list = q(root, '[data-store-list]') || q(root, '[data-edit-stores]');
    if (!list) {
      list = doc.createElement('div');
      list.className = 'store-pick is-hidden';
      list.setAttribute('data-store-list', '');
      list.setAttribute('data-edit-stores', '');
      list.hidden = true;
    } else {
      list.setAttribute('data-store-list', '');
    }
    root.appendChild(bar);
    root.appendChild(summary);
    if (!list.parentNode) root.appendChild(list);
  }

  function bind(root, opts) {
    if (!root) return null;
    opts = opts || {};
    var doc = (opts.document) || (typeof document !== 'undefined' ? document : null);
    if (!doc || !doc.createElement) return null;
    var stores = selectableStores(opts.stores && opts.stores.length ? opts.stores : DEFAULT_STORES);
    var blockYoutube = opts.blockYoutube === true;
    if (root.setAttribute) root.setAttribute('data-block-youtube', blockYoutube ? '1' : '0');
    var selectedSlugs = Array.isArray(opts.selected)
      ? opts.selected.map(function (slug) { return String(slug || '').toLowerCase(); }).filter(Boolean)
      : null;
    if (blockYoutube && selectedSlugs) {
      selectedSlugs = selectedSlugs.filter(function (slug) { return !isYoutubeStore(slug); });
    }
    var allOn = !selectedSlugs || !selectedSlugs.length;
    if (selectedSlugs && selectedSlugs.length && stores.length && selectedSlugs.length < stores.length) {
      allOn = selectedSlugs.length === stores.length;
    }
    if (selectedSlugs && stores.length && selectedSlugs.length >= stores.length) allOn = true;

    ensureChrome(root, doc);
    var allBox = q(root, '[data-store-all]');
    var customize = q(root, '[data-store-customize]');
    var summary = q(root, '[data-store-summary]');
    var list = q(root, '[data-store-list]') || q(root, '[data-edit-stores]');
    var state = root._plaigroundStores || {};

    function emit() {
      var picked = selected(root);
      var total = slugsFrom(list, false).length || stores.length;
      var allOn = Boolean(allBox && allBox.checked);
      var style = summaryCopyStyle(root, summary);
      if (style === 'included' && allOn && isDefaultCatalog(stores)) total = 0;
      if (summary) summary.textContent = formatReviewSummary(picked.length, total, allOn, style);
      if (typeof opts.onChange === 'function') {
        opts.onChange(picked, allOn, total);
      }
    }

    function setAllChecked(on) {
      listBoxes(list).forEach(function (box) {
        if (blockYoutube && isYoutubeStore(box.value)) {
          box.checked = false;
          box.disabled = true;
          return;
        }
        box.checked = on;
      });
      if (allBox) allBox.checked = on && !(blockYoutube && stores.some(function (row) { return isYoutubeStore(row); }));
      if (allBox && allBox.parentNode) {
        var knob = allBox.parentNode.querySelector ? allBox.parentNode.querySelector('.toggle') : null;
        if (knob && knob.classList && knob.classList.toggle) knob.classList.toggle('on', on);
      }
    }

    function fillList() {
      if (!list) return;
      list.textContent = '';
      if (Array.isArray(list.children)) list.children.length = 0;
      var picked = {};
      if (!allOn && selectedSlugs) {
        selectedSlugs.forEach(function (slug) { picked[slug] = true; });
      }
      stores.forEach(function (row) {
        var label = doc.createElement('label');
        label.className = 'store-pick-item';
        var box = doc.createElement('input');
        box.type = 'checkbox';
        box.className = 'store-pick-box';
        box.value = row.slug;
        box.checked = allOn || Boolean(picked[row.slug]);
        if (blockYoutube && isYoutubeStore(row)) {
          box.checked = false;
          box.disabled = true;
          if (label.setAttribute) label.setAttribute('data-ai-youtube-blocked', '1');
        }
        if (box.addEventListener) {
          box.addEventListener('change', function () {
            if (blockYoutube && isYoutubeStore(box.value)) {
              box.checked = false;
              return;
            }
            var every = listBoxes(list).every(function (item) {
              return item.checked || (blockYoutube && isYoutubeStore(item.value));
            });
            if (allBox) allBox.checked = every;
            if (allBox && allBox.parentNode) {
              var knob = allBox.parentNode.querySelector ? allBox.parentNode.querySelector('.toggle') : null;
              if (knob && knob.classList && knob.classList.toggle) knob.classList.toggle('on', every);
            }
            emit();
          });
        }
        var name = doc.createElement('span');
        name.className = 'store-pick-name';
        name.textContent = row.name;
        label.appendChild(box);
        label.appendChild(name);
        list.appendChild(label);
      });
    }

    fillList();
    setHidden(list, true);
    if (customize) customize.textContent = 'Customize';
    setAllChecked(allOn);
    if (!allOn && selectedSlugs) {
      listBoxes(list).forEach(function (box) {
        if (blockYoutube && isYoutubeStore(box.value)) {
          box.checked = false;
          box.disabled = true;
          return;
        }
        box.checked = selectedSlugs.indexOf(String(box.value).toLowerCase()) !== -1;
      });
      if (allBox) allBox.checked = false;
    }
    if (blockYoutube) {
      listBoxes(list).forEach(function (box) {
        if (!isYoutubeStore(box.value)) return;
        box.checked = false;
        box.disabled = true;
      });
      if (allBox) allBox.checked = false;
    }

    if (!state.bound) {
      if (allBox && allBox.addEventListener) {
        allBox.addEventListener('change', function () {
          if (allBox.checked) {
            setAllChecked(true);
            setHidden(list, true);
            if (customize) customize.textContent = 'Customize';
          } else {
            setHidden(list, false);
            if (customize) customize.textContent = 'Hide stores';
          }
          emit();
        });
      }
      if (customize && customize.addEventListener) {
        customize.addEventListener('click', function (event) {
          if (event && event.preventDefault) event.preventDefault();
          var open = !(list && list.hidden);
          setHidden(list, open);
          customize.textContent = open ? 'Customize' : 'Hide stores';
        });
      }
      state.bound = true;
      root._plaigroundStores = state;
    }

    emit();
    return {
      selected: function () { return selected(root); },
      stores: stores,
    };
  }

  return {
    DEFAULT_STORES: DEFAULT_STORES,
    FAQ_FALLBACK_STORES: faqFallbackStores(),
    normalizeStores: normalizeStores,
    selectableStores: selectableStores,
    selectableSlugs: selectableSlugs,
    blockedStores: blockedStores,
    selectedBlocked: selectedBlocked,
    inactiveStoreError: inactiveStoreError,
    INACTIVE_STORE_COPY: INACTIVE_STORE_COPY,
    isExcludedStore: isExcludedStore,
    isYoutubeStore: isYoutubeStore,
    draftUsesAi: draftUsesAi,
    withoutYoutubeStores: withoutYoutubeStores,
    storesForAiSubmit: storesForAiSubmit,
    AI_YOUTUBE_COPY: AI_YOUTUBE_COPY,
    isInactiveStore: isInactiveStore,
    isSelectableStore: isSelectableStore,
    bind: bind,
    selected: selected,
    formatReviewSummary: formatReviewSummary,
    formatSubmitted: formatSubmitted,
    formatFaqStores: formatFaqStores,
    groupFaqStores: groupFaqStores,
    paintFaqStores: paintFaqStores,
  };
});
