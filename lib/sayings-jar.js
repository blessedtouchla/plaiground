'use strict';

/**
 * Sayings jar for the Hook stop.
 * The writer types or drops sayings they really hear. Plai picks one and offers two
 * hook options built around it. The saying is copied in word for word, so the
 * writer's own words always stay in. The lines Plai adds come from the existing
 * Song Lab suggest action. No new endpoint, no credits.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.SayingsJar = api;
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  var MAX_SAYINGS = 6;
  var MAX_SAYING = 80;
  var MAX_LINE = 80;

  var COPY = {
    chip: 'Sayings jar',
    title: 'Sayings jar',
    help: 'Type or drop things you really hear: a truck slogan, a church sign, what your mom always says. Add as many as you like. Plai picks one and builds two hook options around it. Your words stay in.',
    placeholder: 'A saying you really hear',
    add: 'Add',
    pick: 'Plai, pick one',
    picking: 'Picking...',
    again: 'Pick again',
    empty: 'Add a saying first.',
    full: 'The jar is full. Remove one to add another.',
    dupe: 'That one is already in the jar.',
    picked: 'Plai picked',
    swapSaying: 'Swap saying',
    swapLine: 'Swap line',
    keep: 'Keep this',
    kept: 'Added to your hook. Undo is under the box.',
    mine: 'Your words',
    plai: 'Plai added',
    stays: 'Your saying is in both options, word for word.',
    backup: 'Plai did not answer, so these are backup lines. Your saying is still in them.',
    partial: 'Plai had fewer new lines this time, so one option uses a backup line. Your saying is in both.',
    noNew: 'No new line this time. Your saying is still in.',
    oneOnly: 'Add another saying to swap.',
    failed: 'That did not work. Your sayings are still in the jar. Try again.',
    tooLong: 'Your hook is full. Shorten it, then keep an option.'
  };

  function cleanSaying(value) {
    return String(value == null ? '' : value)
      .replace(/<[^>]*>/g, '')
      .replace(/https?:\/\/\S+/gi, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, MAX_SAYING)
      .trim();
  }

  function splitSayings(value) {
    return String(value == null ? '' : value).split(/\r?\n/).map(cleanSaying).filter(Boolean);
  }

  function same(a, b) {
    return String(a).toLowerCase() === String(b).toLowerCase();
  }

  function addSaying(list, value) {
    var next = (list || []).slice();
    var clean = cleanSaying(value);
    if (!clean) return { list: next, added: false, reason: 'empty' };
    for (var i = 0; i < next.length; i += 1) {
      if (same(next[i], clean)) return { list: next, added: false, reason: 'dupe' };
    }
    if (next.length >= MAX_SAYINGS) return { list: next, added: false, reason: 'full' };
    next.push(clean);
    return { list: next, added: true, reason: '' };
  }

  function removeSaying(list, value) {
    return (list || []).filter(function (item) { return !same(item, value); });
  }

  function wordCount(text) {
    var words = String(text || '').match(/[\p{L}\p{N}']+/gu);
    return words ? words.length : 0;
  }

  // Plai leans toward a saying short enough to sing back, then moves down the jar.
  function pickSaying(list, skip) {
    var used = (skip || []).map(function (item) { return String(item).toLowerCase(); });
    var best = '';
    var bestScore = Infinity;
    (list || []).forEach(function (item, index) {
      if (used.indexOf(String(item).toLowerCase()) !== -1) return;
      var score = Math.abs(wordCount(item) - 4) * 10 + index;
      if (score < bestScore) {
        best = item;
        bestScore = score;
      }
    });
    return best;
  }

  function nextSaying(list, current) {
    var items = list || [];
    if (items.length < 2) return items[0] || '';
    var at = -1;
    items.forEach(function (item, i) { if (same(item, current)) at = i; });
    return items[(at + 1) % items.length];
  }

  function cleanLine(value) {
    var text = String(value == null ? '' : value)
      .replace(/<[^>]*>/g, '')
      .replace(/\s*[\u2014\u2013]\s*/g, ', ')
      .replace(/suno/ig, '')
      .replace(/["\u201C\u201D]/g, '')
      .replace(/^[\s\-\d\.\)\]]+/, '')
      .replace(/\s+/g, ' ')
      .trim();
    text = text.replace(/^'+|'+$/g, '').replace(/\s+,/g, ',').trim();
    return text;
  }

  function bare(text) {
    return String(text || '').toLowerCase().replace(/[^\p{L}\p{N}']+/gu, ' ').trim();
  }

  function findSaying(line, saying) {
    var escaped = String(saying).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    var match = new RegExp("(^|[^\\p{L}\\p{N}'])(" + escaped + ")(?=$|[^\\p{L}\\p{N}'])", 'iu').exec(String(line));
    if (!match) return -1;
    return match.index + match[1].length;
  }

  // Keep lines that add something. A line that only repeats the saying adds nothing.
  // A line that carries the saying inside a longer line is kept: it is built around it.
  function usableLines(lines, saying, seen) {
    var out = [];
    var skip = (seen || []).map(bare);
    (lines || []).forEach(function (line) {
      var clean = cleanLine(line);
      var key = bare(clean);
      if (!clean || clean.length > MAX_LINE || !key) return;
      if (key === bare(saying)) return;
      if (skip.indexOf(key) !== -1 || out.some(function (o) { return bare(o) === key; })) return;
      out.push(clean);
    });
    return out;
  }

  function fallbackLines(saying) {
    return [
      'Sing it back to me.',
      'That is what I keep hearing.',
      'I heard it again today.',
      'Say it once more for me.',
      'It sounds like home.'
    ].filter(function (line) { return line.toLowerCase().indexOf(String(saying).toLowerCase()) === -1; });
  }

  // One option: the writer's saying plus a line from Plai. The saying is never edited.
  // If Plai's line already carries the saying, that line is the option and the saying
  // inside it is swapped for the writer's exact words.
  function buildOption(saying, line, sayingFirst) {
    var at = findSaying(line, saying);
    var parts;
    if (at !== -1) {
      var before = String(line).slice(0, at);
      var after = String(line).slice(at + String(saying).length);
      parts = [];
      if (before) parts.push({ text: before, mine: false, nl: false });
      parts.push({ text: String(saying), mine: true, nl: false });
      if (after) parts.push({ text: after, mine: false, nl: false });
    } else {
      var mine = { text: String(saying), mine: true, nl: false };
      var added = { text: String(line), mine: false, nl: true };
      parts = sayingFirst ? [mine, added] : [{ text: String(line), mine: false, nl: false }, { text: String(saying), mine: true, nl: true }];
    }
    return {
      saying: String(saying),
      line: String(line),
      sayingFirst: !!sayingFirst,
      parts: parts,
      text: parts.map(function (p) { return (p.nl ? '\n' : '') + p.text; }).join('')
    };
  }

  // An option from the dedicated hook-from-saying action: whole lines from Plai, with the
  // writer's saying inside one of them. The saying is swapped back to the writer's exact words.
  function optionFromLines(saying, lines) {
    var parts = [];
    (lines || []).forEach(function (raw, i) {
      var line = String(raw);
      var at = findSaying(line, saying);
      var row = [];
      if (at !== -1) {
        var before = line.slice(0, at);
        var after = line.slice(at + String(saying).length);
        if (before) row.push({ text: before, mine: false, nl: false });
        row.push({ text: String(saying), mine: true, nl: false });
        if (after) row.push({ text: after, mine: false, nl: false });
      } else {
        row.push({ text: line, mine: false, nl: false });
      }
      if (row.length) row[0].nl = i > 0;
      parts = parts.concat(row);
    });
    return {
      saying: String(saying),
      line: parts.map(function (p) { return (p.nl ? '\n' : '') + p.text; }).join(''),
      sayingFirst: false,
      dedicated: true,
      parts: parts,
      text: parts.map(function (p) { return (p.nl ? '\n' : '') + p.text; }).join('')
    };
  }

  function buildOptions(saying, lines) {
    var pool = lines || [];
    var out = [];
    if (pool[0]) out.push(buildOption(saying, pool[0], true));
    if (pool[1]) out.push(buildOption(saying, pool[1], false));
    return out;
  }

  // 'u' marks the writer's characters, 'a' marks Plai's. Same marks the meter already reads.
  function optionMarks(option) {
    var out = '';
    option.parts.forEach(function (part) {
      if (part.nl) out += 'u';
      out += new Array(part.text.length + 1).join(part.mine ? 'u' : 'a');
    });
    return out;
  }

  function appendOption(prevText, prevMarks, option) {
    var text = String(prevText || '');
    var marks = String(prevMarks || '');
    if (marks.length !== text.length) marks = new Array(text.length + 1).join('u');
    if (text.trim() && !/\n$/.test(text)) {
      text += '\n';
      marks += 'u';
    }
    return { text: text + option.text, marks: marks + optionMarks(option) };
  }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function newState() {
    return { sayings: [], picked: '', open: false, pool: [], seen: [], options: [], note: '', sample: false, busy: false, kept: false };
  }

  /**
   * mount(anchor, config): puts the chip and panel before anchor.
   * config.state     object from newState(), owned by the page so it survives a redraw
   * config.request   function(saying) -> Promise of { options: [{lines}] } from the dedicated action,
   *                  or { lines: [], sample: bool } from the suggest fallback, or { error: string }
   * config.keep      function(option) -> { ok: bool, message: string }
   */
  function mount(anchor, config) {
    if (!anchor || !anchor.parentNode) return null;
    var state = config.state;
    var id = 'sj-' + Math.random().toString(36).slice(2, 8);
    var wrap = el('div', 'sj');
    wrap.setAttribute('data-sayings-jar', '');

    var chip = el('button', 'sj-chip', COPY.chip);
    chip.type = 'button';
    chip.setAttribute('aria-expanded', 'false');
    chip.setAttribute('aria-controls', id);

    var panel = el('div', 'sj-panel');
    panel.id = id;
    panel.hidden = true;
    panel.appendChild(el('p', 'sj-title', COPY.title));
    panel.appendChild(el('p', 'sh-help', COPY.help));

    var row = el('div', 'sj-add');
    var input = el('input', 'sh-input sj-input');
    input.type = 'text';
    input.maxLength = MAX_SAYING;
    input.autocomplete = 'off';
    input.placeholder = COPY.placeholder;
    input.setAttribute('aria-label', COPY.placeholder);
    var addBtn = el('button', 'btn btn-gold btn-md', COPY.add);
    addBtn.type = 'button';
    row.appendChild(input);
    row.appendChild(addBtn);
    panel.appendChild(row);

    var list = el('ul', 'sj-list');
    list.setAttribute('aria-label', 'Sayings in the jar');
    panel.appendChild(list);

    var actions = el('div', 'sh-side-actions sj-actions');
    var pickBtn = el('button', 'btn btn-purple btn-md', COPY.pick);
    pickBtn.type = 'button';
    actions.appendChild(pickBtn);
    panel.appendChild(actions);

    var note = el('p', 'sh-help sj-note');
    note.setAttribute('role', 'status');
    panel.appendChild(note);

    var results = el('div', 'sj-results');
    panel.appendChild(results);

    wrap.appendChild(chip);
    wrap.appendChild(panel);
    anchor.parentNode.insertBefore(wrap, anchor);

    function say(text) {
      state.note = text || '';
      note.textContent = state.note;
      note.hidden = !state.note;
    }

    function paintList() {
      list.textContent = '';
      state.sayings.forEach(function (saying) {
        var item = el('li', 'sj-item');
        var tap = el('button', 'sj-saying', saying);
        tap.type = 'button';
        var on = state.picked && same(state.picked, saying);
        if (on) tap.classList.add('is-picked');
        tap.setAttribute('aria-pressed', on ? 'true' : 'false');
        tap.title = 'Build hooks around this one';
        tap.addEventListener('click', function () { generate(saying); });
        var x = el('button', 'sj-x', '\u00D7');
        x.type = 'button';
        x.setAttribute('aria-label', 'Remove: ' + saying);
        x.addEventListener('click', function () {
          state.sayings = removeSaying(state.sayings, saying);
          if (state.picked && same(state.picked, saying)) {
            state.picked = '';
            state.options = [];
            state.pool = [];
          }
          say('');
          paint();
        });
        item.appendChild(tap);
        item.appendChild(x);
        list.appendChild(item);
      });
      pickBtn.disabled = state.busy || !state.sayings.length;
      pickBtn.textContent = state.busy ? COPY.picking : (state.options.length ? COPY.again : COPY.pick);
    }

    function paintResults() {
      results.textContent = '';
      if (!state.options.length || !state.picked) return;
      var head = el('p', 'sj-picked');
      head.appendChild(document.createTextNode(COPY.picked + ' '));
      head.appendChild(el('strong', 'sj-mine', '\u201C' + state.picked + '\u201D'));
      results.appendChild(head);
      var legend = el('p', 'sh-help sj-legend', COPY.stays);
      results.appendChild(legend);
      state.options.forEach(function (option, index) {
        var card = el('div', 'sj-option');
        var text = el('p', 'sj-text');
        option.parts.forEach(function (part) {
          if (part.nl) text.appendChild(document.createElement('br'));
          var span = el('span', part.mine ? 'sj-mine' : 'sj-plai', part.text);
          span.setAttribute('data-from', part.mine ? 'writer' : 'plai');
          text.appendChild(span);
        });
        var tags = el('p', 'sj-tags');
        tags.appendChild(el('span', 'sj-tag sj-tag-mine', COPY.mine));
        tags.appendChild(el('span', 'sj-tag sj-tag-plai', COPY.plai));
        var btns = el('div', 'sh-side-actions');
        var keep = el('button', 'btn btn-purple btn-md', COPY.keep);
        keep.type = 'button';
        keep.addEventListener('click', function () {
          var verdict = config.keep(option) || {};
          if (verdict.ok === false) {
            say(verdict.message || COPY.tooLong);
            return;
          }
          state.kept = true;
          state.options = [];
          state.pool = [];
          say(verdict.message || COPY.kept);
          paint();
        });
        var swap = el('button', 'btn btn-ghost btn-md', COPY.swapLine);
        swap.type = 'button';
        swap.addEventListener('click', function () { swapLine(index, swap); });
        btns.appendChild(keep);
        btns.appendChild(swap);
        card.appendChild(text);
        card.appendChild(tags);
        card.appendChild(btns);
        results.appendChild(card);
      });
      var more = el('div', 'sh-side-actions sj-more');
      var swapSay = el('button', 'btn btn-ghost btn-md', COPY.swapSaying);
      swapSay.type = 'button';
      if (state.sayings.length < 2) {
        swapSay.disabled = true;
        swapSay.title = COPY.oneOnly;
      }
      swapSay.addEventListener('click', function () { generate(nextSaying(state.sayings, state.picked)); });
      more.appendChild(swapSay);
      results.appendChild(more);
    }

    function paint() {
      chip.setAttribute('aria-expanded', state.open ? 'true' : 'false');
      chip.classList.toggle('is-open', !!state.open);
      panel.hidden = !state.open;
      paintList();
      paintResults();
      note.textContent = state.note || '';
      note.hidden = !state.note;
    }

    function takeLines(res, saying) {
      var lines = usableLines(res && res.lines, saying, state.seen);
      if (res && res.sample) state.sample = true;
      return lines;
    }

    // Options from the dedicated action, minus any already shown.
    function dedicatedOptions(res, saying, skip) {
      var out = [];
      var skipKeys = (skip || []).map(bare);
      ((res && res.options) || []).forEach(function (o) {
        var lines = (o && o.lines ? o.lines : []).map(cleanLine).filter(Boolean);
        if (lines.length < 2 || findSaying(lines.join('\n'), saying) === -1) return;
        var option = optionFromLines(saying, lines);
        if (skipKeys.indexOf(bare(option.line)) !== -1) return;
        out.push(option);
      });
      return out;
    }

    function generate(saying) {
      if (state.busy) return;
      if (!state.sayings.length) { say(COPY.empty); paint(); return; }
      var chosen = saying;
      if (!chosen) chosen = state.options.length ? nextSaying(state.sayings, state.picked) : pickSaying(state.sayings, []);
      if (!chosen) chosen = state.sayings[0];
      state.picked = chosen;
      state.busy = true;
      state.kept = false;
      state.seen = [];
      state.pool = [];
      state.sample = false;
      say('');
      paint();
      Promise.resolve(config.request(chosen)).then(function (res) {
        if (res && res.error) {
          state.options = [];
          say(res.error);
          return;
        }
        var made = dedicatedOptions(res, chosen, []);
        if (made.length === 2) {
          state.options = made;
          state.pool = [];
          state.sample = false;
          made.forEach(function (o) { state.seen.push(o.line); });
          say('');
          return;
        }
        var lines = takeLines(res, chosen);
        var padded = lines.slice();
        if (padded.length < 2) padded = padded.concat(usableLines(fallbackLines(chosen), chosen, padded));
        state.pool = padded.slice();
        var options = buildOptions(chosen, state.pool.splice(0, 2));
        state.options = options;
        options.forEach(function (o) { state.seen.push(o.line); });
        state.sample = !!(res && res.sample);
        say(state.sample ? COPY.backup : (lines.length < 2 ? COPY.partial : ''));
      }).catch(function () {
        state.options = [];
        say(COPY.failed);
      }).then(function () {
        state.busy = false;
        paint();
      });
    }

    function swapLine(index, button) {
      var saying = state.picked;
      var current = state.options[index];
      if (!current || state.busy) return;
      function place(line) {
        state.options[index] = buildOption(saying, line, current.sayingFirst);
        state.seen.push(line);
        say(state.sample ? COPY.backup : '');
        paint();
      }
      if (current.dedicated) {
        button.disabled = true;
        Promise.resolve(config.request(saying)).then(function (res) {
          if (res && res.error) { say(res.error); return; }
          var other = state.options[1 - index];
          var skip = state.seen.concat(other ? [other.line] : []);
          var fresh = dedicatedOptions(res, saying, skip);
          if (!fresh.length) { say(COPY.noNew); return; }
          state.options[index] = fresh[0];
          state.seen.push(fresh[0].line);
          say('');
          paint();
        }).catch(function () {
          say(COPY.failed);
        }).then(function () {
          button.disabled = false;
        });
        return;
      }
      if (state.pool.length) {
        place(state.pool.shift());
        return;
      }
      button.disabled = true;
      Promise.resolve(config.request(saying)).then(function (res) {
        if (res && res.error) { say(res.error); return; }
        var lines = usableLines(res && res.lines, saying, state.seen);
        if (res && res.sample) state.sample = true;
        if (!lines.length) lines = usableLines(fallbackLines(saying), saying, state.seen);
        if (!lines.length) { say(COPY.noNew); return; }
        state.pool = lines.slice(1);
        place(lines[0]);
      }).catch(function () {
        say(COPY.failed);
      }).then(function () {
        button.disabled = false;
      });
    }

    function addFrom(value) {
      var items = splitSayings(value);
      if (!items.length) { say(COPY.empty); paint(); return; }
      var reason = '';
      items.forEach(function (item) {
        var verdict = addSaying(state.sayings, item);
        state.sayings = verdict.list;
        if (!verdict.added) reason = verdict.reason;
      });
      say(reason === 'full' ? COPY.full : (reason === 'dupe' ? COPY.dupe : ''));
      input.value = '';
      paint();
    }

    chip.addEventListener('click', function () {
      state.open = !state.open;
      paint();
      if (state.open) {
        try { input.focus({ preventScroll: true }); } catch (err) {}
      }
    });
    addBtn.addEventListener('click', function () { addFrom(input.value); input.focus(); });
    input.addEventListener('keydown', function (event) {
      if (event.key === 'Enter') {
        event.preventDefault();
        addFrom(input.value);
      }
    });
    input.addEventListener('paste', function (event) {
      var data = event.clipboardData && event.clipboardData.getData('text');
      if (data && /\r?\n/.test(data.trim())) {
        event.preventDefault();
        addFrom(data);
      }
    });
    pickBtn.addEventListener('click', function () { generate(''); });
    panel.addEventListener('dragover', function (event) {
      event.preventDefault();
      panel.classList.add('is-drop');
    });
    panel.addEventListener('dragleave', function () { panel.classList.remove('is-drop'); });
    panel.addEventListener('drop', function (event) {
      event.preventDefault();
      panel.classList.remove('is-drop');
      var dropped = event.dataTransfer ? event.dataTransfer.getData('text/plain') : '';
      if (dropped) addFrom(dropped);
    });

    paint();
    return wrap;
  }

  return {
    COPY: COPY,
    MAX_SAYINGS: MAX_SAYINGS,
    MAX_SAYING: MAX_SAYING,
    cleanSaying: cleanSaying,
    splitSayings: splitSayings,
    addSaying: addSaying,
    removeSaying: removeSaying,
    pickSaying: pickSaying,
    nextSaying: nextSaying,
    cleanLine: cleanLine,
    usableLines: usableLines,
    fallbackLines: fallbackLines,
    buildOption: buildOption,
    buildOptions: buildOptions,
    optionFromLines: optionFromLines,
    optionMarks: optionMarks,
    appendOption: appendOption,
    newState: newState,
    mount: mount
  };
}));
