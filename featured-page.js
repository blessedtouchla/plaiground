(function () {
  'use strict';

  var api = window.PlaigroundFeaturedPlayer;
  var list = document.querySelector('[data-featured-list]');
  var empty = document.querySelector('[data-featured-empty]');
  if (!api || !list) return;

  function slug(value) {
    return String(value || '')
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'untitled';
  }

  function card(track) {
    var article = document.createElement('article');
    article.className = 'featured-card';

    if (track.label_class) {
      var kicker = document.createElement('p');
      kicker.className = 'featured-card-kicker';
      kicker.textContent = track.label_class;
      article.appendChild(kicker);
    }

    var title = document.createElement('h2');
    var titleLink = document.createElement('a');
    titleLink.href = '/release/' + slug(track.artist) + '-' + slug(track.title);
    titleLink.textContent = track.title;
    title.appendChild(titleLink);

    var artist = document.createElement('p');
    artist.className = 'featured-card-artist';
    var artistLink = document.createElement('a');
    artistLink.href = '/artist/' + slug(track.artist);
    artistLink.textContent = track.artist;
    artist.appendChild(artistLink);

    var frame = document.createElement('iframe');
    frame.setAttribute('title', 'Spotify player for ' + track.title);
    frame.setAttribute('src', track.embed_url);
    frame.setAttribute('width', '100%');
    frame.setAttribute('height', '80');
    frame.setAttribute('allow', 'encrypted-media; clipboard-write');
    frame.setAttribute('loading', 'lazy');

    article.appendChild(title);
    article.appendChild(artist);
    article.appendChild(frame);
    return article;
  }

  function render(tracks) {
    list.innerHTML = '';
    if (!tracks.length) {
      if (empty) empty.hidden = false;
      return;
    }
    if (empty) empty.hidden = true;
    tracks.forEach(function (track) {
      list.appendChild(card(track));
    });
  }

  fetch(api.DATA_URL, { credentials: 'same-origin' })
    .then(function (res) { return res.ok ? res.json() : []; })
    .then(function (data) { render(api.normalizeList(data)); })
    .catch(function () { render([]); });
})();
