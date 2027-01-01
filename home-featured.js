(function () {
  'use strict';

  var api = window.PlaigroundFeaturedPlayer;
  var section = document.querySelector('[data-home-featured]');
  var row = document.querySelector('[data-home-featured-row]');
  if (!api || !section || !row) return;

  var HOME_COUNT = 3;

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
    article.className = 'home-featured-card';

    var title = document.createElement('h3');
    var titleLink = document.createElement('a');
    titleLink.href = '/release/' + slug(track.artist) + '-' + slug(track.title);
    titleLink.textContent = track.title;
    title.appendChild(titleLink);

    var artist = document.createElement('p');
    artist.className = 'home-featured-artist';
    var artistLink = document.createElement('a');
    artistLink.href = '/artist/' + slug(track.artist);
    artistLink.textContent = track.artist;
    artist.appendChild(artistLink);

    var frame = document.createElement('iframe');
    frame.setAttribute('title', 'Spotify player for ' + track.title);
    frame.setAttribute('src', track.embed_url);
    frame.setAttribute('width', '100%');
    frame.setAttribute('height', '152');
    frame.setAttribute('allow', 'encrypted-media; clipboard-write');
    frame.setAttribute('loading', 'lazy');

    article.appendChild(title);
    article.appendChild(artist);
    article.appendChild(frame);
    return article;
  }

  function render(tracks) {
    var few = tracks.slice(0, HOME_COUNT);
    row.innerHTML = '';
    if (!few.length) {
      section.hidden = true;
      return;
    }
    few.forEach(function (track) {
      row.appendChild(card(track));
    });
    section.hidden = false;
  }

  fetch(api.DATA_URL, { credentials: 'same-origin' })
    .then(function (res) { return res.ok ? res.json() : []; })
    .then(function (data) { render(api.normalizeList(data)); })
    .catch(function () { render([]); });
})();
