(function () {
  'use strict';

  var PLAYLIST_SRC = '/data/released-on-plaiground.json';

  function qs(sel, root) {
    return (root || document).querySelector(sel);
  }

  function text(key, fallback) {
    var i18n = window.PlaigroundI18n;
    if (i18n && typeof i18n.t === 'function') {
      var value = i18n.t(key, i18n.getLang && i18n.getLang());
      if (value) return value;
    }
    return fallback;
  }

  function openDrawer() {
    var drawer = qs('#plai-drawer');
    if (!drawer) return;
    drawer.classList.add('is-open');
    drawer.hidden = false;
    var first = drawer.querySelector('.plai-q');
    if (first) first.focus();
  }

  function closeDrawer() {
    var drawer = qs('#plai-drawer');
    if (!drawer) return;
    drawer.classList.remove('is-open');
    drawer.hidden = true;
  }

  function openExistingPlai() {
    var trigger = document.querySelector('[data-plai-text]');
    if (trigger) trigger.click();
  }

  function wirePlai() {
    var pill = qs('#plai-ask-pill');
    var drawer = qs('#plai-drawer');
    if (pill) pill.addEventListener('click', openDrawer);
    if (!drawer) return;
    drawer.querySelectorAll('[data-plai-close]').forEach(function (node) {
      node.addEventListener('click', closeDrawer);
    });
    drawer.querySelectorAll('.plai-q').forEach(function (btn) {
      btn.addEventListener('click', function () {
        closeDrawer();
        openExistingPlai();
      });
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') closeDrawer();
    });
  }

  function safeUrl(value) {
    var raw = String(value || '').trim();
    if (!raw) return '';
    if (raw.charAt(0) === '/') return raw;
    if (/^https:\/\//i.test(raw)) return raw;
    return '';
  }

  function renderTrack(track) {
    var item = document.createElement('article');
    item.className = 'track';
    var cover = safeUrl(track.coverUrl || track.cover);
    var title = String(track.title || '').trim();
    var artist = String(track.artist || track.artist_name || '').trim();
    if (!title) return null;

    if (cover) {
      var img = document.createElement('img');
      img.src = cover;
      img.alt = '';
      item.appendChild(img);
    } else {
      var spacer = document.createElement('div');
      spacer.setAttribute('aria-hidden', 'true');
      item.appendChild(spacer);
    }

    var meta = document.createElement('div');
    var h3 = document.createElement('h3');
    h3.textContent = title;
    meta.appendChild(h3);
    if (artist) {
      var p = document.createElement('p');
      p.textContent = artist;
      meta.appendChild(p);
    }
    item.appendChild(meta);

    var actions = document.createElement('div');
    actions.className = 'track-actions';
    var songHref = '';
    if (track.songId) songHref = '/song.html?id=' + encodeURIComponent(String(track.songId));
    else songHref = safeUrl(track.songUrl);
    if (songHref) {
      var open = document.createElement('a');
      open.href = songHref;
      open.textContent = text('home.v4.open', 'Open');
      actions.appendChild(open);
    }
    var store = safeUrl(track.storeUrl);
    if (store) {
      var storeLink = document.createElement('a');
      storeLink.href = store;
      storeLink.rel = 'noopener';
      storeLink.target = '_blank';
      storeLink.textContent = text('home.v4.store', 'Store');
      actions.appendChild(storeLink);
    }
    item.appendChild(actions);

    var audioUrl = safeUrl(track.audioUrl || track.previewUrl);
    if (audioUrl) {
      var audio = document.createElement('audio');
      audio.controls = true;
      audio.preload = 'none';
      audio.src = audioUrl;
      item.appendChild(audio);
    }
    return item;
  }

  function hidePlaylist(section) {
    if (!section) return;
    section.hidden = true;
    section.setAttribute('hidden', '');
  }

  function loadPlaylist() {
    var section = qs('#released-playlist');
    var list = qs('#released-playlist-list');
    if (!section || !list) return;
    hidePlaylist(section);
    fetch(PLAYLIST_SRC, { headers: { Accept: 'application/json' } })
      .then(function (res) {
        if (!res.ok) return { tracks: [] };
        return res.json();
      })
      .then(function (data) {
        var tracks = data && Array.isArray(data.tracks) ? data.tracks : [];
        var real = tracks.filter(function (track) {
          return track && String(track.title || '').trim() && (track.optedIn === true || track.opted_in === true);
        });
        if (!real.length) {
          hidePlaylist(section);
          return;
        }
        list.innerHTML = '';
        real.forEach(function (track) {
          var node = renderTrack(track);
          if (node) list.appendChild(node);
        });
        if (!list.children.length) {
          hidePlaylist(section);
          return;
        }
        section.hidden = false;
        section.removeAttribute('hidden');
      })
      .catch(function () {
        hidePlaylist(section);
      });
  }

  function placeNav() {
    var inner = document.querySelector('header.nav .nav-inner');
    if (!inner) return;
    var logo = inner.querySelector('.logo');
    var links = document.querySelector('header.nav .nav-links');
    var switches = document.querySelectorAll('header.nav .lang-switch');
    var lang = switches[0] || null;
    var i;
    for (i = 1; i < switches.length; i += 1) {
      if (switches[i].parentNode) switches[i].parentNode.removeChild(switches[i]);
    }
    var tools = inner.querySelector('.public-header-tools');
    var actions = document.querySelector('header.nav .nav-actions');
    if (logo) inner.appendChild(logo);
    if (links) inner.appendChild(links);
    if (lang) inner.appendChild(lang);
    if (tools) inner.appendChild(tools);
    if (actions) inner.appendChild(actions);
  }

  function wireHowStart() {
    var button = document.querySelector('[data-how-start-free]');
    if (!button) return;
    button.addEventListener('click', function () {
      var detail = { place: 'how-it-works', href: button.getAttribute('href') || '/signup' };
      try {
        document.dispatchEvent(new CustomEvent('plaiground:how-start-free', { detail: detail }));
      } catch (err) {}
      if (window.PlaigroundEvents && typeof window.PlaigroundEvents.track === 'function') {
        window.PlaigroundEvents.track('how_start_free', detail);
      }
    });
  }

  function boot() {
    placeNav();
    wirePlai();
    wireHowStart();
    loadPlaylist();
    placeNav();
    var tries = 0;
    var timer = setInterval(function () {
      placeNav();
      tries += 1;
      if (tries > 20) clearInterval(timer);
    }, 150);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
