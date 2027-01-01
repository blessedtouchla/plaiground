(function () {
  'use strict';

  var api = window.PlaigroundFeaturedPlayer;
  var section = document.querySelector('[data-home-featured]');
  var row = document.querySelector('[data-home-featured-row]');
  if (!api || !section || !row) return;

  var HOME_COUNT = 3;

  function card(track) {
    var article = document.createElement('article');
    article.className = 'home-featured-card';

    var title = document.createElement('h3');
    title.textContent = track.title;

    var artist = document.createElement('p');
    artist.className = 'home-featured-artist';
    artist.textContent = track.artist;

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
