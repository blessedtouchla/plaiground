/* Homepage title toy. Uses Song Lab's hook warmup titles. No new backend. */
(function () {
  var warm = window.HookWarmup;
  var root = document.querySelector('[data-pg-toy]');
  if (!root || !warm || typeof warm.sampleTitles !== 'function') return;

  var starts = warm.BEFORE.slice();
  var lands = warm.AFTER.slice();
  var week = isoWeek(new Date());
  var turn = week % starts.length;
  var landTurn = week % lands.length;
  starts = starts.slice(turn).concat(starts.slice(0, turn));
  lands = lands.slice(landTurn).concat(lands.slice(0, landTurn));

  var state = { before: '', after: '' };
  var plai = root.querySelector('[data-pg-plai]');
  var live = root.querySelector('[data-pg-live]');
  var startRow = root.querySelector('[data-pg-starts]');
  var landRow = root.querySelector('[data-pg-lands]');
  var titles = root.querySelector('[data-pg-titles]');
  var note = root.querySelector('[data-pg-note]');
  var send = root.querySelector('[data-pg-send]');
  var latest = [];
  var liveStart = 'Tap a start and a landing. Plai hands you a title. No account.';

  function isoWeek(date) {
    var d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    var day = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - day);
    var yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  }

  function clean(value) {
    return String(value || '').replace(/^the\s+/i, '');
  }

  function chip(row, label, key, featured) {
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'pg-chip' + (featured ? ' is-week' : '');
    button.textContent = label;
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', function () {
      state[key] = state[key] === label ? '' : label;
      Array.prototype.forEach.call(row.children, function (child) {
        var on = child.textContent === state[key];
        child.classList.toggle('is-on', on);
        child.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      paint();
    });
    row.appendChild(button);
  }

  function paint() {
    titles.textContent = '';
    if (!state.before && !state.after) {
      latest = [];
      if (live) {
        live.textContent = liveStart;
        live.classList.remove('is-title');
      }
      if (note) note.textContent = '';
      if (send) send.hidden = true;
      return;
    }
    var from = clean(state.before || 'here');
    var to = state.after || 'home';
    var all = warm.sampleTitles(from, to);
    if (state.before && state.after) latest = all;
    else if (state.before) latest = [all[0]];
    else latest = [all[1]];
    latest.forEach(function (title) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'pg-title';
      button.textContent = title;
      button.addEventListener('click', function () {
        Array.prototype.forEach.call(titles.children, function (child) {
          child.classList.toggle('is-on', child === button);
        });
        copyText(title);
        if (live) live.textContent = title;
        if (note) note.textContent = 'Copied. Send it, or keep going in Song Lab.';
      });
      titles.appendChild(button);
    });
    if (live) {
      live.textContent = latest[0];
      live.classList.add('is-title');
    }
    if (send) send.hidden = false;
    if (note) {
      note.textContent = latest.length > 1
        ? 'Three titles. Tap one to copy it.'
        : 'Tap the other row for two more.';
    }
    if (plai) {
      plai.src = '/for-david-fv/img/plai-gotit.webp';
      plai.classList.remove('is-pop');
      void plai.offsetWidth;
      plai.classList.add('is-pop');
    }
  }

  function pack() {
    return latest.join('\n') + '\nhttps://www.wannaplai.com/';
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(function () { fallbackCopy(text); });
      return;
    }
    fallbackCopy(text);
  }

  function fallbackCopy(text) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.left = '-999px';
    document.body.appendChild(area);
    area.select();
    try { document.execCommand('copy'); } catch (err) {}
    document.body.removeChild(area);
  }

  starts.forEach(function (label, index) { chip(startRow, label, 'before', index === 0); });
  lands.forEach(function (label, index) { chip(landRow, label, 'after', index === 0); });
  if (send) {
    send.hidden = true;
    send.addEventListener('click', function () {
      if (!latest.length) return;
      copyText(pack());
      if (note) note.textContent = 'Copied for a friend.';
      if (plai) plai.src = '/for-david-fv/img/plai-wink.webp';
    });
  }
})();

(function () {
  var scene = document.querySelector('[data-pg-scene]');
  var spots = document.querySelectorAll('[data-pg-open]');
  function point(id) {
    if (scene) scene.setAttribute('data-point', id || '');
  }
  Array.prototype.forEach.call(spots, function (btn) {
    var id = btn.getAttribute('data-pg-open');
    var dialog = document.getElementById('pg-pop-' + id);
    btn.setAttribute('aria-expanded', 'false');
    btn.addEventListener('click', function () {
      if (!dialog || !dialog.showModal) return;
      dialog.showModal();
      btn.setAttribute('aria-expanded', 'true');
    });
    btn.addEventListener('mouseenter', function () { point(id); });
    btn.addEventListener('focus', function () { point(id); });
    btn.addEventListener('mouseleave', function () { point(''); });
    btn.addEventListener('blur', function () { point(''); });
    if (!dialog) return;
    dialog.addEventListener('close', function () {
      btn.setAttribute('aria-expanded', 'false');
      point('');
    });
    dialog.addEventListener('click', function (event) {
      if (event.target === dialog) dialog.close();
    });
    Array.prototype.forEach.call(dialog.querySelectorAll('[data-pg-close]'), function (close) {
      close.addEventListener('click', function () { dialog.close(); });
    });
    Array.prototype.forEach.call(dialog.querySelectorAll('a[href="#pricing"]'), function (link) {
      link.addEventListener('click', function () { dialog.close(); });
    });
  });
})();
