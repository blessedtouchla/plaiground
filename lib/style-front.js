'use strict';

/**
 * Front door for Style Generator and Prompt Generator.
 * Maps everyday words onto the eras and genres already in StyleDesign,
 * then asks SunoStyle for the copyable prompt.
 * Sound words only. Real artist names stay out of the text people copy.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.StyleFront = api;
}(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this), function () {
  var EXTRA_NAMES = [
    'elvis presley', 'chuck berry', 'buddy holly', 'little richard', 'bill haley',
    'fats domino', 'jerry lee lewis', 'roy orbison', 'nat king cole', 'frank sinatra',
    'patsy cline', 'the beach boys', 'beach boys', 'the everly brothers', 'everly brothers',
    'the platters', 'the drifters', 'the supremes', 'diana ross', 'the temptations',
    'the four tops', 'four tops', 'smokey robinson', 'marvin gaye', 'the shirelles',
    'aretha franklin', 'otis redding', 'james brown', 'sam cooke', 'jackie wilson',
    'ray charles', 'etta james', 'tina turner', 'the ronettes', 'bo diddley',
    'elvis', 'platters', 'drifters', 'supremes', 'temptations', 'shirelles', 'ronettes', 'beatles'
  ].sort(function (a, b) { return b.length - a.length; });

  var GENRE_RULES = [
    { re: /\b(?:50s|fifties|1950s) rock and roll\b|\b(?:50s|fifties|1950s) rock n roll\b|\brock and roll\b|\brock n roll\b|\brockabilly\b/, era: '50s', lead: 'rock' },
    { re: /\bdoo wop\b/, era: '50s', lead: 'doowop' },
    { re: /\bmotown\b/, era: '60s', lead: 'soul' },
    { re: /\boldies\b/, era: '50s', lead: 'doowop' },
    { re: /\b(?:50s|fifties|1950s)\b/, era: '50s' },
    { re: /\b(?:60s|sixties|1960s)\b/, era: '60s' },
    { re: /\b(?:70s|seventies|1970s)\b/, era: '70s' },
    { re: /\bdisco\b/, era: '70s', lead: 'soul' },
    { re: /\bsynth pop\b/, era: '80s', lead: 'synthpop' },
    { re: /\b(?:80s|eighties|1980s)\b/, era: '80s' },
    { re: /\b(?:90s|nineties|1990s)\b/, era: '90s' },
    { re: /\b(?:2000s|y2k)\b/, era: '2000s' },
    { re: /\bfuture\b|\bfuturistic\b/, era: 'future' },
    { re: /\b(?:right now|modern|today)\b/, era: 'now' },
    { re: /\b(?:r and b|rnb)\b/, lead: 'rnb' },
    { re: /\bsoul\b/, lead: 'soul' },
    { re: /\bhip hop\b|\brap\b/, lead: 'hiphop' },
    { re: /\btrap\b/, lead: 'trap' },
    { re: /\bcountry\b/, lead: 'country' },
    { re: /\bgospel\b/, lead: 'gospel' },
    { re: /\bfolk\b/, lead: 'folk' },
    { re: /\bindie\b/, lead: 'indie' },
    { re: /\bafrobeats\b|\bafrobeat\b/, lead: 'afrobeats' },
    { re: /\breggaeton\b/, lead: 'reggaeton' },
    { re: /\bbossa\b/, lead: 'bossa' },
    { re: /\bdrill\b/, lead: 'drill' },
    { re: /\bambient\b/, lead: 'ambient' },
    { re: /\blo fi\b|\blofi\b/, lead: 'lofi' },
    { re: /\bhouse\b/, lead: 'house' },
    { re: /\blatin\b/, lead: 'latin' },
    { re: /\bpop\b/, lead: 'pop' },
    { re: /\brock\b/, lead: 'rock' }
  ];

  var INSTRUMENT_WORDS = [
    { re: /\bacoustic guitar\b/, name: 'acoustic guitar' },
    { re: /\belectric guitar\b/, name: 'electric guitar' },
    { re: /\bguitar\b/, name: 'electric guitar' },
    { re: /\bpiano\b/, name: 'piano' },
    { re: /\bdrums?\b/, name: 'live drums' },
    { re: /\bbass\b/, name: 'bass' },
    { re: /\bsynth\b/, name: 'synth' },
    { re: /\bstrings\b/, name: 'strings' },
    { re: /\b808s?\b/, name: '808s' }
  ];

  function load(file, globalName) {
    if (typeof require === 'function') {
      try { return require(file); } catch (err) {}
    }
    var host = typeof window !== 'undefined' ? window : null;
    return host && host[globalName] ? host[globalName] : null;
  }

  function styleApi() { return load('./suno-style', 'SunoStyle'); }
  function designApi() { return load('./style-design', 'StyleDesign'); }
  function cluesApi() { return load('./style-clues', 'StyleClues'); }
  function swapsApi() { return load('./style-swaps', 'StyleSwaps'); }
  function coreApi() { return load('./song-helper', 'SongHelperCore'); }

  function clip(value, max) {
    return String(value == null ? '' : value).replace(/[—–]/g, ',').replace(/\s+/g, ' ').trim().slice(0, max || 160);
  }

  function norm(value) {
    return String(value || '').toLowerCase()
      .replace(/&/g, ' and ')
      .replace(/['’]/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function escapeRegExp(value) {
    return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function hideBrands(text) {
    return String(text || '').replace(/\b(?:motown|suno|tonegrid)\b/ig, ' ');
  }

  function stripNames(input) {
    var text = hideBrands(clip(input, 500));
    var stripped = false;
    var core = coreApi();
    if (core && core.stripArtistNames) {
      var cleaned = core.stripArtistNames(text);
      if (cleaned && typeof cleaned === 'object') {
        if (cleaned.stripped) stripped = true;
        text = cleaned.text || '';
      }
    }
    EXTRA_NAMES.forEach(function (name) {
      var re = new RegExp('(^|[^A-Za-z0-9])' + escapeRegExp(name) + '(?![A-Za-z0-9])', 'ig');
      var next = text.replace(re, '$1');
      if (next !== text) {
        stripped = true;
        text = next;
      }
    });
    text = text.replace(/\b(?:sounds like|in the style of|style of|inspired by|channeling|like)\b/ig, ' ');
    text = hideBrands(text).replace(/\s{2,}/g, ' ').replace(/\s+,/g, ',').replace(/^[,\s]+|[,\s]+$/g, '').trim();
    return { text: text, stripped: stripped };
  }

  function byId(list, id) {
    var rows = list || [];
    for (var i = 0; i < rows.length; i += 1) {
      if (rows[i].id === id) return rows[i];
    }
    return null;
  }

  function mapWords(text) {
    var key = norm(text);
    var era = '';
    var lead = '';
    var design = designApi();
    GENRE_RULES.forEach(function (rule) {
      if (!rule.re.test(key)) return;
      if (!era && rule.era && (!design || byId(design.ERAS, rule.era))) era = rule.era;
      if (!lead && rule.lead && (!design || byId(design.GENRES, rule.lead))) lead = rule.lead;
    });
    return { era: era, lead: lead };
  }

  function freshen(name) {
    var swaps = swapsApi();
    var list = swaps && swaps.SWAPS ? swaps.SWAPS : [];
    var key = String(name || '').toLowerCase();
    for (var i = 0; i < list.length; i += 1) {
      if (String(list[i].from || '').toLowerCase() === key) return list[i].to;
    }
    return name;
  }

  function namedInstrument(text) {
    var key = norm(text);
    for (var i = 0; i < INSTRUMENT_WORDS.length; i += 1) {
      if (INSTRUMENT_WORDS[i].re.test(key)) return freshen(INSTRUMENT_WORDS[i].name);
    }
    return '';
  }

  function readVibe(text, era) {
    var key = norm(text);
    var tempo = '';
    if (/\b(?:slow|ballad|waltz)\b/.test(key)) tempo = 'slow';
    else if (/\b(?:fast|upbeat|hype|energetic)\b/.test(key)) tempo = 'fast';
    else if (/\b(?:mid|medium|groovy)\b/.test(key)) tempo = 'mid';
    else if (/\bdance\b/.test(key)) tempo = 'fast';
    var tone = '';
    if (/\b(?:sweet|tender|soft|gentle|romantic|smooth)\b/.test(key)) tone = 'smooth';
    else if (/\b(?:raspy|gritty)\b/.test(key)) tone = 'raspy';
    else if (/\b(?:whisper|breathy)\b/.test(key)) tone = 'breathy';
    else if (/\b(?:powerful|belt)\b/.test(key)) tone = 'powerful';
    else if (/\bairy\b/.test(key)) tone = 'airy';
    var scene = '';
    if (/\b(?:summer|beach|ocean)\b/.test(key)) scene = 'empty-beach';
    else if (/\b(?:midnight|2am|late night|night drive)\b/.test(key)) scene = 'drive-2am';
    else if (/\bkitchen\b/.test(key)) scene = 'sunday-kitchen';
    else if (/\bchurch\b/.test(key)) scene = 'church-pews';
    else if (/\brain\b/.test(key)) scene = 'tin-roof';
    else if (/\bporch\b/.test(key)) scene = 'porch-dusk';
    else if (/\bdance\b/.test(key)) scene = 'empty-floor';
    var mix = '';
    if (era === '50s' || era === '60s' || era === '70s') mix = 'tape';
    else if (era === '80s') mix = 'radio';
    var distance = tempo === 'slow' ? 'close' : '';
    var energy = tempo === 'slow' ? 'low' : tempo === 'fast' ? 'high' : tempo === 'mid' ? 'medium' : '';
    return { tempo: tempo, tone: tone, scene: scene, mix: mix, distance: distance, energy: energy };
  }

  function moodLine(text) {
    var line = stripNames(text).text;
    line = line.replace(/\bsongs?\b/ig, ' ');
    line = line.replace(/\b(?:please|make me|i want|a)\b/ig, ' ');
    return clip(line, 80);
  }

  function genreParts(lead) {
    var design = designApi();
    var genre = design ? byId(design.GENRES, lead) : null;
    if (!genre) return { label: '', sound: '' };
    return { label: genre.label || '', sound: genre.sound || '' };
  }

  function stylePrompt(genreText, vibeText) {
    var genreRaw = clip(genreText, 160);
    var vibeRaw = clip(vibeText, 240);
    var mapped = mapWords(genreRaw);
    if (!mapped.era && !mapped.lead) {
      var fromVibe = mapWords(vibeRaw);
      mapped.era = fromVibe.era;
      mapped.lead = fromVibe.lead;
    }
    var designLib = designApi();
    var design = designLib && designLib.blank ? designLib.blank() : { instruments: [] };
    if (mapped.era) design.era = mapped.era;
    if (mapped.lead) design.lead = mapped.lead;
    var vibe = readVibe(vibeRaw, design.era || '');
    if (vibe.tone) design.tone = vibe.tone;
    if (vibe.scene && (!designLib || byId(designLib.SCENES, vibe.scene))) design.scene = vibe.scene;
    if (vibe.mix) design.mix = vibe.mix;
    if (vibe.distance) design.distance = vibe.distance;
    var instrument = namedInstrument(vibeRaw);
    var parts = genreParts(design.lead);
    var instruments = [];
    if (instrument) instruments.push(instrument);
    if (parts.sound && instruments.indexOf(parts.sound) === -1) instruments.push(parts.sound);
    if (instruments.length) design.instruments = instruments.slice(0, 4);
    var label = parts.label;
    if (!label) {
      var leftover = stripNames(genreRaw).text;
      if (leftover && norm(leftover) !== 'oldies' && norm(leftover) !== 'motown') label = clip(leftover, 60);
    }
    var mood = moodLine(vibeRaw);
    if (!label && !design.era && !mood) return '';
    var bag = {
      genre: label,
      mood: mood,
      tempo: vibe.tempo,
      energy: vibe.energy,
      era: design.era || '',
      instruments: (design.instruments || []).slice(),
      flow: {
        forId: '',
        aimId: /\blove\b/.test(norm(vibeRaw)) ? '' : '',
        kindId: /\blove\b/.test(norm(vibeRaw)) ? 'love' : (/\b(?:sad|heartbreak|cry)\b/.test(norm(vibeRaw)) ? 'heartbreak' : ''),
        opener: '',
        scene: stripNames(vibeRaw).text,
        object: ''
      },
      design: design
    };
    var api = styleApi();
    var text = api && api.prompt ? api.prompt(bag, function (value) { return stripNames(value).text; }) : '';
    if (!text) {
      var clues = cluesApi();
      if (clues && clues.blend) {
        var blended = clues.blend(bag, bag.flow);
        text = (blended.parts || []).concat(blended.avoid ? [blended.avoid] : []).join(', ');
      }
    }
    text = stripNames(text).text;
    text = hideBrands(text).replace(/\s{2,}/g, ' ').replace(/\s+,/g, ',').replace(/^[,\s]+|[,\s]+$/g, '').trim();
    return text;
  }

  function lyricsPrompt(idea, feel) {
    var topic = stripNames(idea).text;
    var mood = stripNames(feel).text;
    topic = hideBrands(topic).replace(/\s{2,}/g, ' ').trim();
    mood = hideBrands(mood).replace(/\s{2,}/g, ' ').trim();
    if (!topic && !mood) return '';
    var lines = ['Write original lyrics.'];
    if (topic) lines.push('The song is about: ' + topic + '.');
    if (mood) lines.push('How it should feel: ' + mood + '.');
    lines.push('Shape: verse, chorus, verse, chorus, bridge, chorus.');
    lines.push('Use plain, specific words.');
    lines.push('Do not name a real artist. Do not copy an existing song.');
    return lines.join('\n');
  }

  function copyButton(text, button) {
    if (!button) return;
    var previous = button.textContent;
    function done() {
      button.textContent = 'Copied';
      setTimeout(function () { button.textContent = previous; }, 1400);
    }
    function fallback() {
      if (typeof document === 'undefined') return;
      var area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'absolute';
      area.style.left = '-9999px';
      document.body.appendChild(area);
      area.select();
      try { document.execCommand('copy'); } catch (err) {}
      area.remove();
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () { fallback(); done(); });
      return;
    }
    fallback();
    done();
  }

  function wireStylePage() {
    var form = document.getElementById('style-gen-form');
    if (!form || form.getAttribute('data-wired') === '1') return;
    form.setAttribute('data-wired', '1');
    var genre = document.getElementById('style-genre');
    var vibe = document.getElementById('style-vibe');
    var output = document.getElementById('style-output');
    var note = document.getElementById('style-note');
    var copy = document.getElementById('style-copy');
    function run() {
      var text = stylePrompt(genre && genre.value, vibe && vibe.value);
      if (output) output.value = text;
      if (note) note.textContent = text ? 'This describes the sound. It does not name an artist.' : 'Add a genre or a vibe and the prompt will show up here.';
      if (copy) copy.disabled = !text;
    }
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      run();
    });
    if (copy) {
      copy.addEventListener('click', function () {
        if (!output || !output.value) return;
        copyButton(output.value, copy);
      });
    }
  }

  function wirePromptPage() {
    var form = document.getElementById('prompt-gen-form');
    if (!form || form.getAttribute('data-wired') === '1') return;
    form.setAttribute('data-wired', '1');
    var idea = document.getElementById('prompt-idea');
    var feel = document.getElementById('prompt-feel');
    var output = document.getElementById('prompt-output');
    var note = document.getElementById('prompt-note');
    var copy = document.getElementById('prompt-copy');
    function run() {
      var text = lyricsPrompt(idea && idea.value, feel && feel.value);
      if (output) output.value = text;
      if (note) note.textContent = text ? 'Copy this and use it as the lyrics brief.' : 'Add a song idea and the prompt will show up here.';
      if (copy) copy.disabled = !text;
    }
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      run();
    });
    if (copy) {
      copy.addEventListener('click', function () {
        if (!output || !output.value) return;
        copyButton(output.value, copy);
      });
    }
  }

  function mount() {
    if (typeof document === 'undefined') return;
    wireStylePage();
    wirePromptPage();
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
    else mount();
  }

  return {
    mapWords: mapWords,
    stripNames: stripNames,
    freshen: freshen,
    stylePrompt: stylePrompt,
    lyricsPrompt: lyricsPrompt,
    mount: mount
  };
}));
