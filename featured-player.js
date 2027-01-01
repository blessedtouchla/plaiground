(function () {
  'use strict';

  var api = window.PlaigroundFeaturedPlayer;
  if (!api) return;
  if (!api.isAllowedPage(window.location && window.location.pathname)) return;
  if (document.querySelector('[data-featured-player]')) return;

  var state = {
    tracks: [],
    index: 0,
    collapsed: true,
    iframeLoaded: false,
  };

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function current() {
    return state.tracks[state.index] || null;
  }

  function liftCharts() {
    var charts = document.querySelector('.charts-player');
    return !!(charts && !charts.hidden);
  }

  function setBodyPad() {
    document.body.classList.add('has-featured-player');
    document.body.classList.toggle('has-featured-player-expanded', !state.collapsed);
    if (liftCharts()) document.body.classList.add('has-featured-player-over-charts');
  }

  function ensureIframe(host, track) {
    if (!host || !track) return;
    var frame = host.querySelector('iframe');
    if (!frame) {
      frame = document.createElement('iframe');
      frame.setAttribute('title', 'Spotify player for ' + track.title);
      frame.setAttribute('width', '100%');
      frame.setAttribute('height', '80');
      frame.setAttribute('allow', 'encrypted-media; clipboard-write');
      frame.setAttribute('loading', 'lazy');
      host.appendChild(frame);
    }
    if (frame.getAttribute('src') !== track.embed_url) {
      frame.setAttribute('src', track.embed_url);
      frame.src = track.embed_url;
    }
    state.iframeLoaded = true;
  }

  function render(root) {
    var track = current();
    if (!track) {
      root.hidden = true;
      return;
    }
    root.hidden = false;
    root.classList.toggle('is-expanded', !state.collapsed);
    root.querySelector('[data-featured-title]').textContent = track.title;
    root.querySelector('[data-featured-artist]').textContent = track.artist;
    var chip = root.querySelector('[data-featured-chip]');
    if (track.label_class) {
      chip.hidden = false;
      chip.textContent = track.label_class;
    } else {
      chip.hidden = true;
      chip.textContent = '';
    }
    var toggle = root.querySelector('[data-featured-toggle]');
    toggle.setAttribute('aria-expanded', state.collapsed ? 'false' : 'true');
    toggle.textContent = state.collapsed ? 'Open' : 'Hide';
    var wrap = root.querySelector('[data-featured-frame]');
    if (!state.collapsed || state.iframeLoaded) {
      if (!state.collapsed) ensureIframe(wrap, track);
      else if (state.iframeLoaded) ensureIframe(wrap, track);
    }
    setBodyPad();
  }

  function move(root, step) {
    if (!state.tracks.length) return;
    state.index = (state.index + step + state.tracks.length) % state.tracks.length;
    render(root);
  }

  function mount(tracks) {
    state.tracks = api.shuffle(tracks);
    state.index = 0;
    state.collapsed = api.readCollapsed();
    state.iframeLoaded = false;
    if (!state.tracks.length) return;

    var root = el('aside', 'featured-player');
    root.setAttribute('data-featured-player', '1');
    root.setAttribute('data-plai-sticky', '1');
    root.setAttribute('aria-label', 'Featured on plai');

    var inner = el('div', 'featured-player-inner');
    var now = el('div', 'featured-player-now');
    now.appendChild(el('p', 'featured-player-kicker', 'Featured on plai'));
    var title = el('p', 'featured-player-title');
    title.setAttribute('data-featured-title', '1');
    var artist = el('p', 'featured-player-artist');
    artist.setAttribute('data-featured-artist', '1');
    var chip = el('span', 'featured-player-chip');
    chip.setAttribute('data-featured-chip', '1');
    now.appendChild(title);
    now.appendChild(artist);
    now.appendChild(chip);

    var controls = el('div', 'featured-player-controls');
    var prev = el('button', 'featured-player-btn', 'Prev');
    prev.type = 'button';
    prev.setAttribute('aria-label', 'Previous featured song');
    var next = el('button', 'featured-player-btn', 'Next');
    next.type = 'button';
    next.setAttribute('aria-label', 'Next featured song');
    var toggle = el('button', 'featured-player-btn featured-player-toggle', 'Open');
    toggle.type = 'button';
    toggle.setAttribute('data-featured-toggle', '1');
    toggle.setAttribute('aria-expanded', 'false');
    controls.appendChild(prev);
    controls.appendChild(next);
    controls.appendChild(toggle);

    var frameWrap = el('div', 'featured-player-frame-wrap');
    frameWrap.setAttribute('data-featured-frame', '1');

    inner.appendChild(now);
    inner.appendChild(controls);
    inner.appendChild(frameWrap);
    root.appendChild(inner);
    document.body.appendChild(root);

    function onFirstTap() {
      if (state.collapsed) {
        state.collapsed = false;
        api.writeCollapsed(false);
      }
      render(root);
    }

    now.addEventListener('click', onFirstTap);
    prev.addEventListener('click', function () { move(root, -1); });
    next.addEventListener('click', function () { move(root, 1); });
    toggle.addEventListener('click', function () {
      state.collapsed = !state.collapsed;
      api.writeCollapsed(state.collapsed);
      render(root);
    });

    render(root);
  }

  function start() {
    fetch(api.DATA_URL, { credentials: 'same-origin' })
      .then(function (res) { return res.ok ? res.json() : []; })
      .then(function (data) { mount(api.normalizeList(data)); })
      .catch(function () {});
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
