(function () {
  var modes = window.SongModes;
  var slangCore = window.SlangCore;
  if (!modes || !document.getElementById('sh-modes')) return;

  function storyMax() {
    return (window.SongFlow && window.SongFlow.STORY_MAX) || (modes.STORY_MAX || 3000);
  }

  function armStory(el) {
    if (window.SongFlow && window.SongFlow.mountStoryBox) window.SongFlow.mountStoryBox(el);
  }

  function paintStory(el) {
    if (window.SongFlow && window.SongFlow.paintStoryBox) window.SongFlow.paintStoryBox(el);
  }

  function preparedInput(body) {
    try {
      return modes.normalizeInput(body);
    } catch (err) {
      return { __long: !!(err && err.code === 'long'), __bad: true, error: err && err.message };
    }
  }

  if (!window.__plaiHelperSession) {
    window.__plaiHelperSession = 1;
    (window.PlaigroundEventQueue = window.PlaigroundEventQueue || []).push({ name: 'song_helper_started', payload: {} });
  }

  var styleDesign = null;
  var designOpen = false;
  var designNote = '';
  var designUndo = null;
  var craft = {
    vocabulary: 'plain',
    imagery: 'concrete',
    rhyme: 'slant',
    eraSlang: 'now',
    wordplay: 'light',
    rabbit: true,
    region: '',
  };
  var mode = 'write';
  var kind = '';
  var kinds = [];
  var part = 'song';
  var questions = window.SongQuestions;
  var live = null;
  var regionTags = [];
  var addingPart = false;
  var slangRows = [];
  var showProfanity = false;
  var chosenSlang = '';
  var openTip = '';
  var goLabel = 'Make the draft';
  var lyricsReady = false;
  var styleShown = false;
  var v2StyleOpen = false;
  var v2StyleBag = null;
  var followOpen = false;
  var followSkipped = false;
  var followExtra = { place: '', object: '', quote: '' };
  var pendingRevision = '';
  var pendingPrevious = '';
  var feedbackOn = {};
  var feedbackNote = '';
  var lastDraft = null;
  var lastMeta = { preview: true, notice: '' };
  var parodyAck = false;
  var sparkPack = null;
  var sparkGroup = 'trending';
  var sparkNews = '';
  var sparkTopic = '';
  var sparkTopics = [];
  var sparkHeadline = '';
  var sparkDailyOpen = false;
  var sparkAsk = { feel: '', story: '', keep: '' };
  var sparkSeed = null;
  var museId = '';
  var seededAngle = '';
  var ideaLane = '';
  var branch = '';
  var singer = '';
  var hookLocked = false;
  var lockedHook = '';
  var storyBox = false;
  var partStop = '';
  var recipeFocus = 'lead';
  var recipeState = { lead: '', flavor: '', done: false, skipped: false };
  var beatChoice = null;
  var beatBag = null;
  var beatOpen = false;
  var basedOn = false;
  var basedGuideOn = false;
  var basedVibe = null;
  var pageSections = [];
  var formatState = null;
  var feelings = [];
  var riddimState = {
    stop: 'riddim',
    hummed: false,
    memoStatus: '',
    block: '',
    parts: { hook: '', 'verse-1': '', 'verse-2': '', bridge: '', angle: '', dub: '' },
  };
  var cumbiaState = {
    stop: 'hook',
    moment: '',
    slept: false,
    sleepStatus: '',
    parts: { hook: '', 'verse-1': '', 'verse-2': '', bridge: '' },
  };
  var cumbiaBeat = { ctx: null, timer: 0, next: 0, step: 0, playing: false, clap: null, bpm: 92 };
  var KIND_MOOD = {
    love: 'in love',
    heartbreak: 'heartbroken',
    hype: 'hyped',
    petty: 'petty',
    grateful: 'grateful',
    nostalgic: 'nostalgic',
    angry: 'angry',
    mindset: 'mindset'
  };
  var GENRE_LABELS = {
    hiphop: 'Hip-hop',
    rnb: 'R&B',
    country: 'Country',
    pop: 'Pop',
    latin: 'Latin',
    rock: 'Rock',
    gospel: 'Gospel',
    lofi: 'Lo-fi',
    afrobeats: 'Afrobeats',
    indie: 'Indie',
    cumbia: 'Cumbia'
  };
  var sectionKind = '';
  var SPARK_GROUPS = (window.SparkCore && window.SparkCore.GROUPS) || [
    { id: 'trending', label: 'Trending', lanes: ['trending'] },
    { id: 'news', label: 'News', lanes: ['news-world', 'news-music', 'news-movies', 'news-regional'] },
    { id: 'causes', label: 'Causes', lanes: ['causes'] },
    { id: 'mindset', label: 'Mindset', lanes: ['mindset'] },
  ];
  var undoStack = [];
  var pageStatus = { demo: true, disabled: false, turnstile: false };
  var turnstileToken = '';
  var LOG_KEY = 'plaiground.songHelper.log';

  function $(id) { return document.getElementById(id); }

  function fieldValue(id) {
    var el = document.querySelector('#sh-v2-fields [data-field="' + id + '"]');
    if (!el) return '';
    var value = String(el.value || '').trim();
    var hint = String(el.getAttribute('placeholder') || '').trim();
    if (hint && value.toLowerCase() === hint.toLowerCase()) return '';
    return value;
  }

  var FIELD_STORE = 'plaiground.songHelper.fields';

  function readFieldStore() {
    try {
      return JSON.parse(localStorage.getItem(FIELD_STORE) || '{}') || {};
    } catch (err) {
      return {};
    }
  }

  function fieldStoreKey(el) {
    if (!el || !el.closest || !el.closest('#sh-shell')) return '';
    if (el.id === 'sh-honey') return '';
    var data = el.getAttribute('data-field');
    if (data) return 'v2:' + data;
    var spark = el.getAttribute('data-spark-ask');
    if (spark) return 'spark:' + spark;
    if (el.id) return 'id:' + el.id;
    return '';
  }

  function snapshotFields() {
    var saved = readFieldStore();
    var values = saved.values || {};
    var nodes = document.querySelectorAll('#sh-shell input, #sh-shell textarea, #sh-shell select');
    Array.prototype.forEach.call(nodes, function (el) {
      var key = fieldStoreKey(el);
      if (!key) return;
      if (el.type === 'checkbox' || el.type === 'radio') values[key] = el.checked ? '1' : '0';
      else values[key] = String(el.value || '');
    });
    saved.values = values;
    saved.mode = mode || '';
    saved.branch = branch || '';
    var startNow = currentStart();
    if (startNow) saved.start = startNow;
    try {
      localStorage.setItem(FIELD_STORE, JSON.stringify(saved));
    } catch (err) {}
  }

  function applyStoredValue(el, raw) {
    if (!el || raw == null) return;
    if (el.type === 'checkbox') {
      el.checked = raw === '1';
      return;
    }
    if (el.type === 'radio') return;
    if (String(el.value || '').trim()) return;
    el.value = String(raw);
  }

  function restoreStaticFields() {
    var values = readFieldStore().values || {};
    var nodes = document.querySelectorAll('#sh-shell input, #sh-shell textarea, #sh-shell select');
    Array.prototype.forEach.call(nodes, function (el) {
      var key = fieldStoreKey(el);
      if (!key || values[key] == null || values[key] === '') return;
      applyStoredValue(el, values[key]);
    });
    var rabbit = $('sh-rabbit');
    if (rabbit) craft.rabbit = rabbit.checked;
  }

  function restoreV2Fields() {
    var values = readFieldStore().values || {};
    var nodes = document.querySelectorAll('#sh-v2-fields [data-field]');
    Array.prototype.forEach.call(nodes, function (el) {
      var key = 'v2:' + el.getAttribute('data-field');
      if (values[key] == null || values[key] === '') return;
      el.value = String(values[key]);
    });
  }

  function bindFieldAutosave() {
    var shell = $('sh-shell');
    if (!shell || shell.getAttribute('data-autosave')) return;
    shell.setAttribute('data-autosave', '1');
    function onEdit(event) {
      var el = event && event.target;
      if (!fieldStoreKey(el)) return;
      snapshotFields();
      if (el.closest && el.closest('#sh-v2-fields') && mode !== 'write') paintV2Answers();
    }
    shell.addEventListener('input', onEdit);
    shell.addEventListener('change', onEdit);
  }

  function currentStart() {
    if (storyBox) return 'page';
    if (basedOn) return 'based';
    if (branch === 'scratch') return 'scratch';
    if (branch === 'have') return 'page';
    if (branch === 'source') return 'based';
    return '';
  }

  function restoreParodyVisit() {
    var saved = readFieldStore();
    var values = saved.values || {};
    var hasParody = ['v2:originalTitle', 'v2:comment', 'v2:artNote', 'v2:happened'].some(function (key) {
      return String(values[key] || '').trim();
    });
    if (!hasParody || (saved.mode !== 'parody' && saved.mode !== 'cover' && saved.mode !== 'public-domain')) return;
    var flow = window.SongFlow;
    var start = flow && flow.normalizeStart ? flow.normalizeStart(saved.start || saved.branch || 'source') : 'based';
    if (start === 'based' && !basedOn && !storyBox) setBranch('based');
  }

  function adoptHavePaste() {
    var pasteEl = $('sh-have-paste');
    var text = pasteEl ? String(pasteEl.value || '').trim() : '';
    if (!text) return;
    if (pageSections.some(function (row) { return String(row.text || '').trim(); })) return;
    var flow = window.SongFlow;
    var parts = flow && flow.splitLyrics ? flow.splitLyrics(text) : null;
    if (parts && parts.length && (!flow.sectionTotal || flow.sectionTotal(parts) <= storyMax())) {
      pageSections = freshSections(parts);
    } else if (pageSections[0]) {
      pageSections[0].text = text.slice(0, storyMax());
    }
    renderSections();
    persistPage();
  }

  function restoreStart() {
    var saved = readFieldStore();
    var flow = window.SongFlow;
    var start = flow && flow.normalizeStart ? flow.normalizeStart(saved.start || saved.branch) : '';
    if (!start) return;
    if (start === 'page') {
      adoptHavePaste();
      if (!storyBox) setStoryBox(true, { keep: true, quiet: true });
      return;
    }
    if (storyBox) return;
    if (start === 'based') setBranch('based');
    else if (start === 'scratch') setBranch('scratch');
  }

  function readMood() {
    if (window.SongHelperPage && window.SongHelperPage.mood) {
      var fromPage = window.SongHelperPage.mood();
      if (fromPage) return String(fromPage).slice(0, 40);
    }
    var pressed = document.querySelector('#sh-feeling .sh-chip.on[data-group="mood"]');
    if (!pressed) return '';
    var value = pressed.getAttribute('data-value') || '';
    if (value === 'custom') {
      var input = $('sh-mood-input');
      return input ? String(input.value || '').trim().slice(0, 40) : '';
    }
    return String(value).slice(0, 40);
  }

  function ownIdea() {
    rememberAsk();
    var ideaEl = $('sh-own-idea');
    return {
      idea: askValue(ideaEl).slice(0, storyMax()),
      feel: String(sparkAsk.feel || '').slice(0, storyMax()),
      story: String(sparkAsk.story || '').slice(0, storyMax()),
      keep: String(sparkAsk.keep || '').slice(0, storyMax()),
    };
  }

  function payload() {
    var own = ownIdea();
    var star = window.SongFlowPage && window.SongFlowPage.north ? window.SongFlowPage.north() : null;
    var sense = star && star.sensory ? star.sensory : {};
    var titleRaw = (($('sh-working-title') && $('sh-working-title').value) || fieldValue('title') || '').trim();
    var idea = own.idea || '';
    if (titleRaw.length > 80 && idea.indexOf(titleRaw) === -1) {
      var joined = idea ? (idea + ' ' + titleRaw) : titleRaw;
      if (joined.length <= storyMax()) idea = joined;
    }
    return {
      mode: mode,
      kind: kind,
      part: part,
      live: liveAnswers(),
      mood: readMood(),
      idea: idea.slice(0, storyMax()),
      sparkTitle: sparkSeed && sparkSeed.title ? String(sparkSeed.title).slice(0, 80) : '',
      sparkAngle: (sparkSeed && sparkSeed.angle ? String(sparkSeed.angle) : idea).slice(0, storyMax()),
      sparkFeel: (sparkSeed && sparkSeed.feel ? String(sparkSeed.feel) : own.feel).slice(0, storyMax()),
      sparkStory: (sparkSeed && sparkSeed.story ? String(sparkSeed.story) : own.story).slice(0, storyMax()),
      sparkKeep: (sparkSeed && sparkSeed.keep ? String(sparkSeed.keep) : own.keep).slice(0, storyMax()),
      place: fieldValue('place') || followExtra.place || sense.place || '',
      object: fieldValue('object') || followExtra.object || sense.object || '',
      quote: fieldValue('quote') || followExtra.quote || sense.quote || '',
      followQuote: fieldValue('quote') || followExtra.quote || sense.quote || '',
      stylePrompt: currentStyleText(),
      genre: fieldValue('genre'),
      title: titleRaw.slice(0, 80),
      north: window.SongFlowPage ? window.SongFlowPage.north() : null,
      originalTitle: fieldValue('originalTitle'),
      comment: fieldValue('comment'),
      name: fieldValue('name'),
      lines: fieldValue('lines') || pastedOrDraft(),
      year: fieldValue('year'),
      kind: fieldValue('kind') || 'composition',
      work: fieldValue('work'),
      meter: fieldValue('meter') || 'clean',
      reggae: fieldValue('reggae') || 'roots',
      feelings: feelings.slice(0, 2),
      riddimHook: riddimState.parts.hook || '',
      riddimVerse1: riddimState.parts['verse-1'] || '',
      riddimVerse2: riddimState.parts['verse-2'] || '',
      riddimBridge: riddimState.parts.bridge || '',
      riddimAngle: riddimState.parts.angle || '',
      riddimDub: riddimState.parts.dub || '',
      cumbiaHook: mode === 'cumbia' ? (cumbiaState.parts.hook || '') : '',
      cumbiaVerse1: mode === 'cumbia' ? (cumbiaState.parts['verse-1'] || '') : '',
      cumbiaVerse2: mode === 'cumbia' ? (cumbiaState.parts['verse-2'] || '') : '',
      cumbiaBridge: mode === 'cumbia' ? (cumbiaState.parts.bridge || '') : '',
      cumbiaMoment: mode === 'cumbia' ? (cumbiaState.moment || '') : '',
      cumbiaSlept: mode === 'cumbia' && cumbiaState.slept === true,
      barStyle: fieldValue('barStyle') || 'east',
      era: fieldValue('era') || 'now',
      bars: fieldValue('bars') || '8',
      rhymeMeter: fieldValue('rhymeMeter') || '3',
      wordplayMeter: fieldValue('wordplayMeter') || '3',
      varietyMeter: fieldValue('varietyMeter') || '3',
      delivery: fieldValue('delivery'),
      region: craft.region,
      slang: chosenSlang,
      form: fieldValue('form') || 'free',
      spirit: fieldValue('spirit'),
      artNote: fieldValue('artNote'),
      verb: fieldValue('verb'),
      line: fieldValue('line'),
      happened: fieldValue('happened'),
      why: fieldValue('why'),
      parodyAck: parodyAck,
      craft: {
        vocabulary: craft.vocabulary,
        imagery: craft.imagery,
        rhyme: craft.rhyme,
        eraSlang: craft.eraSlang,
        region: craft.region,
        wordplay: craft.wordplay,
        rabbit: craft.rabbit,
      },
      turnstile_token: turnstileToken,
      company_website: ($('sh-honey') && $('sh-honey').value) || '',
      revision: pendingRevision || '',
      previous: pendingPrevious || '',
      singer: singer || '',
      lockedHook: hookLocked ? lockedHook : '',
      hookFirst: false,
    };
  }

  function snapshot() {
    var info = modes.modeById(mode) || {};
    var regionBtn = document.querySelector('#sh-region .sh-chip.on');
    return {
      mode: mode,
      modeLabel: info.label || '',
      topic: ideaTopic(),
      place: fieldValue('place') || followExtra.place || '',
      object: fieldValue('object') || followExtra.object || '',
      quote: fieldValue('quote') || followExtra.quote || '',
      region: regionBtn && craft.region ? regionBtn.textContent : '',
      rhyme: craft.rhyme,
      vocabulary: craft.vocabulary,
      live: liveAnswers(),
    };
  }

  function v2Bag() {
    var snap = snapshot();
    return {
      topic: snap.topic,
      happened: fieldValue('happened'),
      originalTitle: fieldValue('originalTitle'),
      comment: fieldValue('comment'),
      who: fieldValue('name'),
      why: fieldValue('why'),
      line: fieldValue('line'),
      mood: readMood(),
      genre: fieldValue('genre'),
      mode: snap.modeLabel,
      place: snap.place,
      object: snap.object,
      quote: snap.quote,
      region: snap.region,
      rhyme: snap.rhyme,
      vocabulary: snap.vocabulary,
      live: snap.live,
    };
  }

  function answerControl(row) {
    var id = String(row && row.id || '');
    var field = document.querySelector('#sh-v2-fields [data-field="' + id + '"]');
    if (field) return field;
    var map = { happened: 'sh-happened', who: 'sh-who', why: 'sh-why', line: 'sh-line', idea: 'sh-own-idea', mood: 'sh-mood-input' };
    if (map[id]) return document.getElementById(map[id]);
    if (row && row.liveId) return document.getElementById('sh-live-answer');
    return null;
  }

  function writeAnswer(row, text) {
    var field = answerControl(row);
    if (field && (!row.liveId || field.getAttribute('data-live-id') === row.liveId)) {
      field.value = text;
      paintStory(field);
    }
    if (row && row.liveId && live && live.saved) {
      live.saved.forEach(function (item) {
        if (item && item.id === row.liveId) item.text = text;
      });
    }
    snapshotFields();
  }

  function jumpAnswer(row) {
    var field = answerControl(row);
    if (field && field.offsetParent !== null) return;
    if (window.SongHelperPage && window.SongHelperPage.editAnswer) window.SongHelperPage.editAnswer(row && row.liveId ? 'live' : row.id);
  }

  function paintV2Answers() {
    var host = $('sh-v2-answers');
    if (!host || !window.SongPass || !window.SongPass.mountAnswerList || mode === 'write') return;
    window.SongPass.mountAnswerList(host, window.SongPass.summary(v2Bag()), {
      read: function (row) {
        var field = answerControl(row);
        if (field && String(field.value || '').trim()) return field.value;
        return row.value;
      },
      write: writeAnswer,
      jump: jumpAnswer,
    });
  }

  function hideV2Follow() {
    var host = $('sh-v2-follow');
    if (!host) return;
    host.hidden = true;
    host.textContent = '';
  }

  function showV2Follow(asks) {
    var host = $('sh-v2-follow');
    var go = $('sh-v2-go');
    if (!host) return;
    followOpen = true;
    host.hidden = false;
    host.textContent = '';
    asks.forEach(function (ask) {
      var label = document.createElement('label');
      label.className = 'sh-field';
      var span = document.createElement('span');
      span.textContent = ask.ask;
      var input = document.createElement('input');
      input.className = 'sh-input';
      input.placeholder = ask.placeholder || '';
      input.setAttribute('data-follow', ask.id);
      label.appendChild(span);
      label.appendChild(input);
      armStory(input);
      host.appendChild(label);
    });
    var use = document.createElement('button');
    use.type = 'button';
    use.className = 'btn btn-purple btn-md';
    use.textContent = 'Use these';
    use.addEventListener('click', function () {
      host.querySelectorAll('[data-follow]').forEach(function (input) {
        var key = input.getAttribute('data-follow');
        var text = String(input.value || '').trim();
        followExtra[key] = text;
        var field = document.querySelector('#sh-v2-fields [data-field="' + key + '"]');
        if (field && text) field.value = text;
      });
      followOpen = false;
      followSkipped = true;
      hideV2Follow();
      if (go) go.textContent = goLabel;
      paintV2Answers();
      generate();
    });
    host.appendChild(use);
    if (go) go.textContent = 'Skip these';
    try { host.scrollIntoView({ block: 'center' }); } catch (err) {}
  }

  function modeLane(item) {
    if (!item) return '';
    if (item.lane) return item.lane;
    if (item.id === 'flip' || item.id === 'funkify' || item.id === 'review') return 'remix';
    if (item.id === 'parody' || item.id === 'cover' || item.id === 'public-domain') return 'source';
    if (item.id === 'hook' || item.id === 'bars') return 'part';
    if (item.id === 'write' || item.id === 'funny' || item.id === 'madlibs' || item.id === 'superhero' || item.id === 'poem' || item.id === 'battle') return 'create';
    return '';
  }

  function paintModeRow(host, lane) {
    if (!host) return;
    host.textContent = '';
    modes.MODES.forEach(function (item) {
      var itemLane = modeLane(item);
      var show = itemLane === lane || (lane === 'remix' && item.id === 'superhero');
      if (lane === 'create' && itemLane !== 'create') show = false;
      if (!show) return;
      if (lane === 'remix') return;
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'sh-chip' + (mode && item.id === mode ? ' on' : '');
      button.textContent = item.label;
      button.setAttribute('aria-pressed', mode && item.id === mode ? 'true' : 'false');
      button.addEventListener('click', function () {
        if (item.id === 'battle') {
          setMode(item.id);
          return;
        }
        if (item.id === mode) {
          stopCumbiaBeat();
          mode = '';
          var shell = document.getElementById('sh-shell');
          if (shell) shell.classList.remove('is-v2');
          var panel = $('sh-v2');
          if (panel) panel.hidden = true;
          paintModes();
          paintBranch();
          return;
        }
        setMode(item.id);
      });
      host.appendChild(button);
    });
  }

  function paintModes() {
    paintModeRow($('sh-modes'), 'create');
    paintModeRow($('sh-source-modes'), 'source');
    paintKinds();
    paintFeelings();
    paintParts();
    paintLive();
    if (window.SongHelperChips) window.SongHelperChips.foldAll();
  }

  function setMode(id) {
    stopCumbiaBeat();
    if (id === 'battle') {
      var battleUrl = '/battle';
      if (craft.region || chosenSlang) {
        battleUrl += '?region=' + encodeURIComponent(craft.region || '') + '&slang=' + encodeURIComponent(chosenSlang || '');
      }
      window.location.href = battleUrl;
      return;
    }
    mode = id;
    parodyAck = false;
    undoStack = [];
    if (id !== 'superhero' && id !== 'flip' && id !== 'funkify') lastDraft = null;
    var info = modes.modeById(id);
    var shell = document.getElementById('sh-shell');
    if (shell) shell.classList.toggle('is-v2', id !== 'write');
    var panel = $('sh-v2');
    panel.hidden = id === 'write';
    $('sh-v2-blurb').textContent = info.blurb;
    $('sh-v2-out').textContent = '';
    $('sh-v2-extra').textContent = '';
    $('sh-v2-error').hidden = true;
    if (live && live.mode !== id) resetLive();
    paintModes();
    paintFields();
    paintSlang();
    goLabel = id === 'parody' ? 'Check the parody' : (id === 'cover' ? 'Show the steps' : (id === 'hook' ? 'Write the hook' : (id === 'flip' ? 'Flip the draft' : (id === 'funkify' ? 'Funkify the draft' : (id === 'reggae' ? 'Write the reggae draft' : (id === 'cumbia' ? 'Write the cumbia draft' : 'Make the draft'))))));
    lyricsReady = false;
    styleShown = false;
    v2StyleOpen = false;
    v2StyleBag = null;
    var styleHost = $('sh-v2-style');
    if (styleHost) {
      styleHost.hidden = true;
      styleHost.textContent = '';
    }
    followOpen = false;
    hideV2Follow();
    paintV2Answers();
    seedFields();
    syncStructure();
    paintGo();
    paintSourceNotes();
    paintBranch();
  }

  function paintGo() {
    var go = $('sh-v2-go');
    if (!go) return;
    if (pageStatus.disabled || styleShown) {
      go.hidden = true;
      return;
    }
    go.hidden = false;
    if (v2StyleOpen) go.textContent = 'Skip these';
    else if (lyricsReady) go.textContent = 'Make my style prompt';
    else go.textContent = goLabel;
  }

  function addField(host, spec) {
    var label = document.createElement('label');
    label.className = 'sh-field';
    var span = document.createElement('span');
    span.textContent = spec.label;
    label.appendChild(span);
    var el;
    if (spec.kind === 'area') {
      el = document.createElement('textarea');
      el.className = 'sh-area';
      el.rows = spec.rows || 4;
    } else if (spec.kind === 'select') {
      el = document.createElement('select');
      el.className = 'sh-input';
      (spec.options || []).forEach(function (opt) {
        var option = document.createElement('option');
        option.value = opt.id;
        option.textContent = opt.label;
        if (opt.id === spec.value) option.selected = true;
        el.appendChild(option);
      });
    } else {
      el = document.createElement('input');
      el.className = 'sh-input';
      el.type = spec.kind || 'text';
      if (spec.min) el.min = spec.min;
      if (spec.max) el.max = spec.max;
    }
    el.setAttribute('data-field', spec.id);
    if (spec.placeholder) el.placeholder = spec.placeholder;
    if (spec.value && spec.kind !== 'select') el.value = spec.value;
    label.appendChild(el);
    if (spec.story) {
      armStory(el);
      el.addEventListener('input', function () { paintV2Answers(); });
    }
    host.appendChild(label);
  }

  function paintFields() {
    var host = $('sh-v2-fields');
    host.textContent = '';
    var sourceMode = mode === 'parody' || mode === 'cover' || mode === 'public-domain';
    if (mode === 'parody') {
      addField(host, {
        id: 'happened',
        label: 'What happened',
        kind: 'area',
        rows: 6,
        placeholder: 'The real thing that happened, in your words.',
        story: true,
      });
      var happenedHelp = document.createElement('p');
      happenedHelp.className = 'sh-help';
      happenedHelp.textContent = 'Say what happened before you name the song. This stays in the parody.';
      host.appendChild(happenedHelp);
    }
    if (mode === 'parody' || mode === 'cover') {
      addField(host, {
        id: 'originalTitle',
        label: mode === 'cover' ? 'Song you want to cover' : 'Original song',
        placeholder: mode === 'cover' ? 'The real song title' : 'Song title by artist'
      });
    }
    if (mode === 'parody') {
      var parodyHelp = document.createElement('p');
      parodyHelp.className = 'sh-help';
      parodyHelp.textContent = 'Name the original song and artist, for example HUMBLE. by Kendrick Lamar. The new lyric comments on it and does not copy its lyrics or melody.';
      host.appendChild(parodyHelp);
      addField(host, { id: 'title', label: 'Your title (not a look-alike)' });
      addField(host, { id: 'comment', label: 'What are you saying about the original?', kind: 'area', story: true });
      addField(host, { id: 'artNote', label: 'Cover idea, if you have one', placeholder: 'A different picture. Not their art.' });
    }
    if (mode === 'public-domain') {
      addField(host, {
        id: 'work',
        label: 'Source title',
        kind: 'select',
        options: [{ id: '', label: 'Pick a source, or type one below' }].concat(modes.PD_WORKS.map(function (work) {
          return { id: work.title, label: work.title + ' (' + work.year + ')' };
        })),
      });
      addField(host, { id: 'title', label: 'Or type a source title' });
      addField(host, { id: 'year', label: 'Year' });
      addField(host, {
        id: 'kind',
        label: 'Composition or recording',
        kind: 'select',
        value: 'composition',
        options: [
          { id: 'composition', label: 'Composition (1930 and earlier)' },
          { id: 'recording', label: 'Recording (through 1925)' },
        ],
      });
    }
    var rabbit = !sourceMode && craft.rabbit && mode !== 'review' && mode !== 'hook' && mode !== 'madlibs';
    if (rabbit) {
      addField(host, { id: 'place', label: 'A real place', placeholder: 'the kitchen at 2am', story: true });
      addField(host, { id: 'object', label: 'An object you can touch', placeholder: 'a chipped mug', story: true });
      addField(host, { id: 'quote', label: 'Something someone said', placeholder: 'we will figure it out', story: true });
    }
    if (mode === 'hook') {
      addField(host, { id: 'line', label: 'The hook sentence', kind: 'area', placeholder: 'A full sentence you would actually sing.', story: true });
      addField(host, { id: 'happened', label: 'What happened', kind: 'area', placeholder: 'One concrete sentence about what happened.', story: true });
      addField(host, { id: 'why', label: 'Why it matters', kind: 'area', placeholder: 'One sentence about what changed.', story: true });
    }
    if (mode === 'flip') addField(host, { id: 'genre', label: 'Flip it toward', placeholder: 'country' });
    if (mode === 'flip' || mode === 'funkify') {
      addField(host, {
        id: 'lines',
        label: 'Lyrics you already have, if you want to transform them',
        kind: 'area',
        placeholder: 'Paste a verse to reshape it. Leave this blank to draft from your answers.',
      });
    }
    if (mode === 'funny') {
      addField(host, {
        id: 'meter',
        label: 'Comedy meter',
        kind: 'select',
        value: 'clean',
        options: modes.FUNNY_METERS,
      });
    }
    if (mode === 'reggae') {
      addField(host, {
        id: 'reggae',
        label: 'Riddim feel',
        kind: 'select',
        value: 'cali',
        options: modes.REGGAE_LANES,
      });
      paintReggaeGuide(host, 'cali');
      var reggaePick = host.querySelector('[data-field="reggae"]');
      if (reggaePick) reggaePick.addEventListener('change', function () {
        paintReggaeGuide(host, reggaePick.value);
        var lane = host.querySelector('.sh-riddim-lane');
        if (lane && modes.reggaeGuide) lane.textContent = modes.reggaeGuide(reggaePick.value).label;
      });
      paintRiddimRoad(host);
    }
    if (mode === 'cumbia') paintCumbiaRoad(host);
    if (mode === 'madlibs') addField(host, { id: 'verb', label: 'A verb', placeholder: 'wait' });
    if (mode === 'review') addField(host, { id: 'lines', label: 'Your lines', kind: 'area', placeholder: 'One line per row' });
    if (mode === 'homage' || mode === 'superhero') addField(host, { id: 'name', label: mode === 'superhero' ? 'Your name, as the hero' : 'Who the tribute is for' });
    if (mode === 'bars') {
      addField(host, { id: 'barStyle', label: 'Style', kind: 'select', value: 'east', options: modes.BAR_STYLES });
      addField(host, {
        id: 'era',
        label: 'Era',
        kind: 'select',
        value: 'now',
        options: [
          { id: '80s', label: '80s' },
          { id: '90s', label: '90s' },
          { id: '2000s', label: '2000s' },
          { id: '2010s', label: '2010s' },
          { id: 'now', label: 'Now' },
        ],
      });
      addField(host, {
        id: 'bars',
        label: 'Length',
        kind: 'select',
        value: '8',
        options: [
          { id: '4', label: '4 bars' },
          { id: '8', label: '8 bars' },
          { id: '16', label: '16 bars' },
          { id: 'hook', label: 'A hook' },
        ],
      });
      addField(host, { id: 'rhymeMeter', label: 'Rhyme meter (1–5)', kind: 'number', min: '1', max: '5', value: '3' });
      addField(host, { id: 'wordplayMeter', label: 'Wordplay meter (1–5)', kind: 'number', min: '1', max: '5', value: '3' });
      addField(host, { id: 'varietyMeter', label: 'Variety meter (1–5)', kind: 'number', min: '1', max: '5', value: '3' });
      addField(host, { id: 'delivery', label: 'Delivery note', placeholder: 'behind the beat, spoken' });
    }
    if (mode === 'poem') {
      addField(host, { id: 'form', label: 'Form', kind: 'select', value: 'free', options: modes.POEM_FORMS });
      addField(host, { id: 'spirit', label: 'In the spirit of', kind: 'select', value: '', options: modes.POET_SPIRITS });
    }
    if (mode === 'public-domain') {
      var picker = host.querySelector('[data-field="work"]');
      if (picker) picker.addEventListener('change', function () {
        var found = modes.PD_WORKS.filter(function (work) { return work.title === picker.value; })[0];
        if (!found) return;
        var year = host.querySelector('[data-field="year"]');
        var title = host.querySelector('[data-field="title"]');
        if (year) year.value = String(found.year);
        if (title && !title.value) title.value = found.title;
      });
    }
    seedFields();
    restoreV2Fields();
  }

  function paintReggaeGuide(host, id) {
    if (!host || !modes.reggaeGuide) return;
    var guide = modes.reggaeGuide(id);
    var box = host.querySelector('.sh-reggae-guide');
    if (!box) {
      box = document.createElement('div');
      box.className = 'sh-note-block sh-reggae-guide';
      host.appendChild(box);
    }
    box.textContent = '';
    function add(label, text) {
      var p = document.createElement('p');
      p.className = 'sh-help';
      if (label) {
        var strong = document.createElement('strong');
        strong.textContent = label;
        p.appendChild(strong);
        p.appendChild(document.createTextNode(' ' + text));
      } else {
        p.textContent = text;
      }
      box.appendChild(p);
    }
    add('', guide.label);
    add('Coaching.', guide.coaching);
    add('Hook prompt.', guide.hookPrompt);
    add('Verse prompt.', guide.versePrompt);
    add('Rhythm.', guide.rhythm);
    add('Slang.', guide.slang);
    add('', guide.respect);
  }

  function riddimIndex(id) {
    var stops = (modes && modes.RIDDIM_STOPS) || [];
    for (var i = 0; i < stops.length; i += 1) if (stops[i].id === id) return i;
    return 0;
  }

  function riddimWriteStop(id) {
    return id === 'hook' || id === 'verse-1' || id === 'verse-2' || id === 'bridge' || id === 'done' || id === 'angle' || id === 'dub';
  }

  function setRiddimStop(id) {
    if (riddimWriteStop(id) && !riddimState.hummed) {
      riddimState.stop = 'listen';
      riddimState.block = 'Hum or la la a melody before you write any words.';
    } else {
      riddimState.stop = id;
      riddimState.block = '';
    }
    paintRiddimRoad();
  }

  function saveRiddimMemo(fileInput, noteInput, status) {
    var file = fileInput && fileInput.files && fileInput.files[0];
    var note = noteInput ? noteInput.value : '';
    function apply(data) {
      var message = (data && data.ok) ? 'Saved to Idea Vault.' : ((data && data.error) || 'That voice memo did not save.');
      if (data && data.status === 401) message = 'Sign in to save this hum in Idea Vault.';
      riddimState.memoStatus = message;
      if (status) status.textContent = message;
    }
    function post(body) {
      fetch('/api/song-helper?action=vault-save', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          data.status = res.status;
          return data;
        });
      }).then(apply).catch(function () {
        apply({ ok: false, error: 'That voice memo did not save.' });
      });
    }
    if (!file) {
      post({ action: 'vault-save', kind: 'memo', body: note });
      return;
    }
    var reader = new FileReader();
    reader.onload = function () {
      post({
        action: 'vault-save',
        kind: 'memo',
        body: note,
        mime: file.type || 'audio/webm',
        audio: String(reader.result || ''),
      });
    };
    reader.readAsDataURL(file);
  }

  function readHookText() {
    var found = '';
    function take(value) {
      if (found) return;
      var text = String(value || '').replace(/\s+/g, ' ').trim();
      if (text) found = text;
    }
    pageSections.forEach(function (row) {
      var label = String(row.label || '').toLowerCase();
      if (row.kind === 'hook' || label === 'hook' || label === 'chorus' || /hook|chorus/.test(label)) take(row.text);
    });
    var hookLine = $('sh-hook-line');
    if (hookLine) take(hookLine.value);
    var pin = $('sh-hook-pin-text');
    if (pin) take(pin.textContent);
    document.querySelectorAll('#sh-v2-fields [data-field="line"]').forEach(function (el) { take(el.value); });
    if (lastDraft && lastDraft.sections) {
      lastDraft.sections.forEach(function (part) {
        var label = String(part.label || '').toLowerCase();
        if (/hook|chorus/.test(label)) {
          take((part.lines || []).map(function (row) { return row && row.text; }).join(' '));
        }
      });
    }
    return found;
  }

  function copyVersionText(text, button) {
    function mark() {
      button.textContent = 'Copied';
      window.setTimeout(function () { button.textContent = 'Copy'; }, 1600);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(mark).catch(function () {
        var area = button.parentNode && button.parentNode.querySelector('textarea');
        if (area) {
          area.focus();
          area.select();
        }
      });
      return;
    }
    var area = button.parentNode && button.parentNode.querySelector('textarea');
    if (area) {
      area.focus();
      area.select();
    }
  }

  function mountVersionCard(parent, readHook) {
    if (!parent || !window.VersionMaker) return null;
    var card = document.createElement('section');
    card.className = 'sh-version';
    card.setAttribute('aria-label', 'Second version');
    var make = document.createElement('button');
    make.type = 'button';
    make.className = 'sh-version-make';
    make.textContent = 'Make the version';
    var out = document.createElement('div');
    out.className = 'sh-version-out';
    out.hidden = true;
    make.addEventListener('click', function () {
      var made = window.VersionMaker.make(readHook());
      out.hidden = false;
      out.textContent = '';
      if (!made.ok) {
        var miss = document.createElement('p');
        miss.className = 'sh-version-note';
        miss.textContent = made.message;
        out.appendChild(miss);
        return;
      }
      var title = document.createElement('h3');
      title.textContent = 'Second version';
      var echoLabel = document.createElement('p');
      echoLabel.className = 'sh-version-label';
      echoLabel.textContent = 'Echo lines';
      var echo = document.createElement('p');
      echo.className = 'sh-version-echo';
      echo.textContent = made.echo;
      var promptLabel = document.createElement('p');
      promptLabel.className = 'sh-version-label';
      promptLabel.textContent = 'Words for the second track';
      var box = document.createElement('textarea');
      box.className = 'sh-version-box';
      box.readOnly = true;
      box.rows = Math.max(8, made.prompt.split('\n').length + 2);
      box.value = made.prompt;
      box.setAttribute('aria-label', 'Words for the second track');
      var copy = document.createElement('button');
      copy.type = 'button';
      copy.className = 'sh-version-copy';
      copy.textContent = 'Copy';
      copy.addEventListener('click', function () { copyVersionText(box.value, copy); });
      box.style.height = 'auto';
      out.appendChild(title);
      out.appendChild(echoLabel);
      out.appendChild(echo);
      out.appendChild(promptLabel);
      out.appendChild(box);
      box.style.height = (box.scrollHeight + 8) + 'px';
      out.appendChild(copy);
    });
    card.appendChild(make);
    card.appendChild(out);
    parent.appendChild(card);
    return card;
  }

  function paintVersionSlot() {
    var page = $('sh-page');
    if (!page) return;
    var show = partStop === 'done';
    if (!show && basedGuideOn && window.SongFlow && window.SongFlow.basedGuide) {
      var guide = window.SongFlow.basedGuide(pageSections);
      show = !!(guide && guide.section === 'Done');
    }
    var old = page.querySelector('.sh-version');
    if (!show || page.hidden) {
      if (old) old.remove();
      return;
    }
    if (old) return;
    var card = mountVersionCard(page, readHookText);
    var meter = $('sh-meter');
    if (card && meter && meter.parentNode === page && meter.nextSibling !== card) {
      page.insertBefore(card, meter.nextSibling);
    }
  }

  function paintRiddimRoad(host) {
    var boxHost = host || document.getElementById('sh-v2-fields');
    if (!boxHost || !modes || !modes.RIDDIM_STOPS) return;
    var box = boxHost.querySelector('.sh-riddim-road');
    if (!box) {
      box = document.createElement('div');
      box.className = 'sh-note-block sh-riddim-road';
      boxHost.appendChild(box);
    }
    var stop = modes.riddimStop(riddimState.stop);
    var laneId = fieldValue('reggae') || 'cali';
    var guide = modes.reggaeGuide ? modes.reggaeGuide(laneId) : null;
    box.textContent = '';
    var title = document.createElement('h3');
    title.className = 'sh-subhead';
    title.textContent = 'Riddim first';
    box.appendChild(title);
    var lane = document.createElement('p');
    lane.className = 'sh-help sh-riddim-lane';
    lane.textContent = guide ? guide.label : '';
    box.appendChild(lane);
    if (feelings.length && modes.feelingLabels) {
      var felt = document.createElement('p');
      felt.className = 'sh-help sh-riddim-feelings';
      felt.textContent = 'Feelings. ' + modes.feelingLabels(feelings).join(', ') + '.';
      box.appendChild(felt);
    }
    var nav = document.createElement('div');
    nav.className = 'sh-feeling-chips';
    nav.setAttribute('role', 'group');
    nav.setAttribute('aria-label', 'Riddim first stops');
    modes.RIDDIM_STOPS.forEach(function (item) {
      var button = document.createElement('button');
      button.type = 'button';
      var on = item.id === stop.id;
      button.className = 'sh-chip' + (on ? ' on' : '');
      button.textContent = item.label;
      button.setAttribute('aria-pressed', on ? 'true' : 'false');
      button.addEventListener('click', function () { setRiddimStop(item.id); });
      nav.appendChild(button);
    });
    box.appendChild(nav);
    var say = document.createElement('p');
    say.className = 'sh-help';
    say.textContent = (stop.id === 'listen' ? 'Plai says: ' : '') + stop.prompt;
    if (beatChoice && stop.id !== 'riddim' && stop.id !== 'listen' && stop.id !== 'hook' && stop.id !== 'verse-1' && stop.id !== 'swap') {
      say.textContent = beatNote() + ' ' + String(stop.prompt || '').replace(/still on that melody/ig, 'on this beat');
    }
    box.appendChild(say);
    if (riddimState.block) {
      var block = document.createElement('p');
      block.className = 'sh-form-error sh-riddim-block';
      block.textContent = riddimState.block;
      box.appendChild(block);
    }
    if (stop.id === 'listen') {
      var hum = document.createElement('button');
      hum.type = 'button';
      hum.className = 'sh-chip' + (riddimState.hummed ? ' on' : '');
      hum.textContent = 'I hummed it';
      hum.setAttribute('aria-pressed', riddimState.hummed ? 'true' : 'false');
      hum.addEventListener('click', function () {
        riddimState.hummed = !riddimState.hummed;
        if (riddimState.hummed) riddimState.block = '';
        hum.classList.toggle('on', riddimState.hummed);
        hum.setAttribute('aria-pressed', riddimState.hummed ? 'true' : 'false');
        var nextBtn = box.querySelector('.sh-riddim-next');
        if (nextBtn) nextBtn.disabled = stop.id === 'listen' && !riddimState.hummed;
        var blockNote = box.querySelector('.sh-riddim-block');
        if (blockNote && riddimState.hummed && blockNote.parentNode) blockNote.parentNode.removeChild(blockNote);
      });
      box.appendChild(hum);
      var memoHelp = document.createElement('p');
      memoHelp.className = 'sh-help';
      memoHelp.textContent = stop.memo;
      box.appendChild(memoHelp);
      var fileLabel = document.createElement('label');
      fileLabel.className = 'sh-field';
      var fileSpan = document.createElement('span');
      fileSpan.textContent = 'Voice memo';
      var file = document.createElement('input');
      file.className = 'sh-input';
      file.type = 'file';
      file.accept = 'audio/*';
      fileLabel.appendChild(fileSpan);
      fileLabel.appendChild(file);
      box.appendChild(fileLabel);
      var noteLabel = document.createElement('label');
      noteLabel.className = 'sh-field';
      var noteSpan = document.createElement('span');
      noteSpan.textContent = 'Note for the memo';
      var note = document.createElement('input');
      note.className = 'sh-input';
      note.maxLength = 400;
      note.placeholder = 'Optional. A few words about the hum.';
      noteLabel.appendChild(noteSpan);
      noteLabel.appendChild(note);
      box.appendChild(noteLabel);
      var memoStatus = document.createElement('p');
      memoStatus.className = 'sh-help';
      memoStatus.textContent = riddimState.memoStatus || '';
      var save = document.createElement('button');
      save.type = 'button';
      save.className = 'btn btn-ghost btn-md';
      save.textContent = 'Save voice memo';
      save.addEventListener('click', function () { saveRiddimMemo(file, note, memoStatus); });
      var memoActions = document.createElement('div');
      memoActions.className = 'sh-side-actions';
      memoActions.appendChild(save);
      box.appendChild(memoActions);
      box.appendChild(memoStatus);
    }
    if (stop.id === 'hook' || stop.id === 'verse-1' || stop.id === 'verse-2' || stop.id === 'bridge' || stop.id === 'angle' || stop.id === 'dub') {
      if (guide && stop.id === 'hook') {
        var hookHelp = document.createElement('p');
        hookHelp.className = 'sh-help';
        hookHelp.textContent = recipeTip('hook') || guide.hookPrompt;
        box.appendChild(hookHelp);
      }
      if (guide && (stop.id === 'verse-1' || stop.id === 'verse-2')) {
        var verseHelp = document.createElement('p');
        verseHelp.className = 'sh-help';
        verseHelp.textContent = recipeTip(stop.id) || guide.versePrompt;
        box.appendChild(verseHelp);
      }
      if (stop.id === 'bridge') {
        var bridgeMix = recipeTip('bridge');
        if (bridgeMix) {
          var bridgeHelp = document.createElement('p');
          bridgeHelp.className = 'sh-help';
          bridgeHelp.textContent = bridgeMix;
          box.appendChild(bridgeHelp);
        }
      }
      if (stop.id === 'dub' && modes.RIDDIM_DUB_IDEAS) {
        var list = document.createElement('ul');
        list.className = 'sh-help';
        modes.RIDDIM_DUB_IDEAS.forEach(function (idea) {
          var item = document.createElement('li');
          item.textContent = idea;
          list.appendChild(item);
        });
        box.appendChild(list);
      }
      var field = document.createElement('label');
      field.className = 'sh-field';
      var span = document.createElement('span');
      span.textContent = stop.label;
      var area = document.createElement('textarea');
      area.className = 'sh-area';
      area.rows = 4;
      area.value = riddimState.parts[stop.id] || '';
      area.placeholder = stop.id === 'dub' ? 'Your drop-in, if you want one.' : 'Your words.';
      area.addEventListener('input', function () { riddimState.parts[stop.id] = area.value; });
      field.appendChild(span);
      field.appendChild(area);
      box.appendChild(field);
      if (stop.id === 'verse-1') {
        var swapJump = document.createElement('button');
        swapJump.type = 'button';
        swapJump.className = 'btn btn-purple btn-md sh-beat-jump';
        swapJump.textContent = 'Swap the beat';
        swapJump.addEventListener('click', function () {
          riddimState.parts['verse-1'] = area.value;
          beatOpen = true;
          setRiddimStop('swap');
        });
        box.appendChild(swapJump);
      }
    }
    if (stop.id === 'done') {
      ['hook', 'verse-1', 'verse-2', 'bridge'].forEach(function (id) {
        var part = modes.riddimStop(id);
        var block = document.createElement('p');
        block.className = 'sh-help';
        var strong = document.createElement('strong');
        strong.textContent = part.label + '. ';
        block.appendChild(strong);
        block.appendChild(document.createTextNode(String(riddimState.parts[id] || '').trim() || 'This part is still open.'));
        box.appendChild(block);
      });
      mountVersionCard(box, function () {
        return String(riddimState.parts.hook || '').trim() || readHookText();
      });
    }
    var index = riddimIndex(stop.id);
    if (stop.id === 'swap') {
      renderBeatPanel(box, {
        open: beatOpen,
        onOpen: function () {
          beatOpen = true;
          paintRiddimRoad(boxHost);
        },
        onPick: function (choice) {
          rememberBeat(choice);
          beatOpen = false;
          setRiddimStop(modes.RIDDIM_STOPS[index + 1].id);
        },
        onSkip: function () {
          beatOpen = false;
          setRiddimStop(modes.RIDDIM_STOPS[index + 1].id);
        }
      });
    }
    var actions = document.createElement('div');
    actions.className = 'sh-side-actions';
    if (index > 0) {
      var back = document.createElement('button');
      back.type = 'button';
      back.className = 'btn btn-ghost btn-md';
      back.textContent = 'Back';
      back.addEventListener('click', function () {
        riddimState.block = '';
        riddimState.stop = modes.RIDDIM_STOPS[index - 1].id;
        paintRiddimRoad(boxHost);
      });
      actions.appendChild(back);
    }
    if (stop.optional && stop.id === 'angle') {
      var skip = document.createElement('button');
      skip.type = 'button';
      skip.className = 'btn btn-ghost btn-md';
      skip.textContent = 'Skip this';
      skip.addEventListener('click', function () {
        riddimState.parts.angle = '';
        setRiddimStop('dub');
      });
      actions.appendChild(skip);
    }
    if (index < modes.RIDDIM_STOPS.length - 1 && stop.id !== 'swap') {
      var next = document.createElement('button');
      next.type = 'button';
      next.className = 'btn btn-purple btn-md sh-riddim-next';
      next.textContent = stop.id === 'listen' ? 'Hook' : 'Next';
      if (stop.id === 'listen' && !riddimState.hummed) next.disabled = true;
      next.addEventListener('click', function () {
        setRiddimStop(modes.RIDDIM_STOPS[index + 1].id);
      });
      actions.appendChild(next);
    }
    box.appendChild(actions);
  }

  function markCumbiaBeat(step) {
    var dots = document.querySelectorAll('.sh-cumbia-beat');
    Array.prototype.forEach.call(dots, function (dot) {
      dot.classList.toggle('is-now', Number(dot.getAttribute('data-beat')) === step);
    });
  }

  function stopCumbiaBeat() {
    if (cumbiaBeat.timer) clearInterval(cumbiaBeat.timer);
    cumbiaBeat.timer = 0;
    cumbiaBeat.playing = false;
    cumbiaBeat.step = 0;
    cumbiaBeat.clap = null;
    if (cumbiaBeat.ctx) {
      try { cumbiaBeat.ctx.close(); } catch (err) {}
      cumbiaBeat.ctx = null;
    }
    markCumbiaBeat(-1);
  }

  function cumbiaClapBuffer(ctx) {
    var length = Math.floor(ctx.sampleRate * 0.09);
    var buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    var i;
    for (i = 0; i < length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 2.4);
    }
    return buffer;
  }

  function cumbiaClickAt(ctx, time, accent) {
    if (accent && cumbiaBeat.clap) {
      var noise = ctx.createBufferSource();
      var gain = ctx.createGain();
      noise.buffer = cumbiaBeat.clap;
      gain.gain.setValueAtTime(0.85, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.09);
      noise.connect(gain);
      gain.connect(ctx.destination);
      noise.start(time);
      noise.stop(time + 0.1);
      return;
    }
    var osc = ctx.createOscillator();
    var quiet = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(196, time);
    quiet.gain.setValueAtTime(0.08, time);
    quiet.gain.exponentialRampToValueAtTime(0.001, time + 0.05);
    osc.connect(quiet);
    quiet.connect(ctx.destination);
    osc.start(time);
    osc.stop(time + 0.06);
  }

  function startCumbiaBeat() {
    stopCumbiaBeat();
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return false;
    var ctx;
    try { ctx = new Ctx(); } catch (err) { return false; }
    cumbiaBeat.ctx = ctx;
    cumbiaBeat.clap = cumbiaClapBuffer(ctx);
    cumbiaBeat.playing = true;
    cumbiaBeat.step = 0;
    cumbiaBeat.next = ctx.currentTime + 0.05;
    if (ctx.state === 'suspended' && ctx.resume) ctx.resume();
    cumbiaBeat.timer = setInterval(function () {
      if (!cumbiaBeat.playing || !cumbiaBeat.ctx) return;
      var now = cumbiaBeat.ctx.currentTime;
      while (cumbiaBeat.next < now + 0.2) {
        var step = cumbiaBeat.step;
        var at = cumbiaBeat.next;
        cumbiaClickAt(cumbiaBeat.ctx, at, step === 1 || step === 3);
        (function (shown, when) {
          var wait = Math.max(0, (when - cumbiaBeat.ctx.currentTime) * 1000);
          setTimeout(function () {
            if (cumbiaBeat.playing) markCumbiaBeat(shown);
          }, wait);
        })(step, at);
        cumbiaBeat.step = (step + 1) % 4;
        cumbiaBeat.next += 60 / (cumbiaBeat.bpm || 92);
      }
    }, 50);
    return true;
  }

  function cumbiaIndex(id) {
    var stops = (modes && modes.CUMBIA_STOPS) || [];
    for (var i = 0; i < stops.length; i += 1) if (stops[i].id === id) return i;
    return 0;
  }

  function setCumbiaStop(id) {
    if (id !== 'hook') stopCumbiaBeat();
    cumbiaState.stop = id || 'hook';
    paintCumbiaRoad();
  }

  function cumbiaDraftBody() {
    var lines = [];
    if (cumbiaState.moment) lines.push('Moment: ' + cumbiaState.moment);
    [
      ['hook', 'Hook'],
      ['verse-1', 'Verse 1'],
      ['verse-2', 'Verse 2'],
      ['bridge', 'Bridge'],
    ].forEach(function (pair) {
      var text = String(cumbiaState.parts[pair[0]] || '').trim();
      if (text) lines.push(pair[1] + ': ' + text);
    });
    return lines.join('\n');
  }

  function saveCumbiaDraft(status) {
    var titleEl = $('sh-working-title');
    var title = titleEl ? String(titleEl.value || '').trim() : '';
    if (title.length < 2) title = 'Cumbia draft';
    var body = cumbiaDraftBody();
    function apply(data) {
      var message = (data && data.ok)
        ? 'Saved to Idea Vault. Come back tomorrow and write verse 2.'
        : ((data && data.error) || 'That draft did not save.');
      if (data && data.status === 401) message = 'Sign in to save this draft in Idea Vault. Come back tomorrow and write verse 2.';
      if (data && data.ok) cumbiaState.slept = true;
      cumbiaState.sleepStatus = message;
      if (status) status.textContent = message;
    }
    if (body.length < 12 || body.indexOf(' ') === -1) {
      apply({ ok: false, error: 'Write the hook or name the moment before this can be saved.' });
      return;
    }
    fetch('/api/song-helper?action=vault-save', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'vault-save', kind: 'song', title: title, body: body }),
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        data.status = res.status;
        return data;
      });
    }).then(apply).catch(function () {
      apply({ ok: false, error: 'That draft did not save.' });
    });
  }

  function paintCumbiaRoad(host) {
    var boxHost = host || document.getElementById('sh-v2-fields');
    if (!boxHost || !modes || !modes.CUMBIA_STOPS) return;
    var box = boxHost.querySelector('.sh-cumbia-road');
    if (!box) {
      box = document.createElement('div');
      box.className = 'sh-note-block sh-riddim-road sh-cumbia-road';
      boxHost.appendChild(box);
    }
    var stop = modes.cumbiaStop(cumbiaState.stop);
    box.textContent = '';
    var title = document.createElement('h3');
    title.className = 'sh-subhead';
    title.textContent = 'Cumbia road';
    box.appendChild(title);
    var respect = document.createElement('p');
    respect.className = 'sh-help';
    respect.textContent = modes.CUMBIA_RESPECT || '';
    box.appendChild(respect);
    var nav = document.createElement('div');
    nav.className = 'sh-feeling-chips';
    nav.setAttribute('role', 'group');
    nav.setAttribute('aria-label', 'Cumbia road stops');
    modes.CUMBIA_STOPS.forEach(function (item) {
      var button = document.createElement('button');
      button.type = 'button';
      var on = item.id === stop.id;
      button.className = 'sh-chip' + (on ? ' on' : '');
      button.textContent = item.label;
      button.setAttribute('aria-pressed', on ? 'true' : 'false');
      button.addEventListener('click', function () {
        var area = box.querySelector('textarea');
        if (area) cumbiaState.parts[stop.id] = area.value;
        setCumbiaStop(item.id);
      });
      nav.appendChild(button);
    });
    box.appendChild(nav);
    var say = document.createElement('p');
    say.className = 'sh-help';
    var mixedTip = (stop.id === 'hook' || stop.id === 'verse-1' || stop.id === 'verse-2' || stop.id === 'bridge') ? recipeTip(stop.id) : '';
    say.textContent = mixedTip || ('Plai says: ' + stop.prompt);
    if (beatChoice && stop.id !== 'hook' && stop.id !== 'verse-1' && stop.id !== 'swap') {
      var carried = String(mixedTip || stop.prompt || '').replace(/still on the cumbia beat/ig, 'on this beat');
      say.textContent = beatNote() + (carried ? ' ' + carried : '');
    }
    box.appendChild(say);
    if (stop.id === 'hook') {
      var beats = document.createElement('div');
      beats.className = 'sh-cumbia-beats';
      beats.setAttribute('role', 'group');
      beats.setAttribute('aria-label', 'Beats, accent on 2 and 4');
      [1, 2, 3, 4].forEach(function (num) {
        var dot = document.createElement('span');
        dot.className = 'sh-cumbia-beat' + (num === 2 || num === 4 ? ' is-accent' : '');
        dot.setAttribute('data-beat', String(num - 1));
        dot.textContent = String(num);
        beats.appendChild(dot);
      });
      box.appendChild(beats);
      var beatHelp = document.createElement('p');
      beatHelp.className = 'sh-help';
      beatHelp.textContent = 'Beats 2 and 4 are the clap.';
      box.appendChild(beatHelp);
      var beatStatus = document.createElement('p');
      beatStatus.className = 'sh-help sh-cumbia-beat-note';
      beatStatus.hidden = true;
      var play = document.createElement('button');
      play.type = 'button';
      play.className = 'btn btn-ghost btn-md';
      play.textContent = cumbiaBeat.playing ? 'Stop the beat' : 'Plai the beat';
      play.setAttribute('aria-pressed', cumbiaBeat.playing ? 'true' : 'false');
      play.addEventListener('click', function () {
        if (cumbiaBeat.playing) {
          stopCumbiaBeat();
          play.textContent = 'Plai the beat';
          play.setAttribute('aria-pressed', 'false');
          return;
        }
        if (!startCumbiaBeat()) {
          beatStatus.hidden = false;
          beatStatus.textContent = 'This browser could not plai the beat. You can still type the hook.';
          return;
        }
        beatStatus.hidden = true;
        beatStatus.textContent = '';
        play.textContent = 'Stop the beat';
        play.setAttribute('aria-pressed', 'true');
      });
      var playRow = document.createElement('div');
      playRow.className = 'sh-side-actions';
      playRow.appendChild(play);
      box.appendChild(playRow);
      box.appendChild(beatStatus);
      if (cumbiaBeat.playing) markCumbiaBeat(cumbiaBeat.step === 0 ? 3 : cumbiaBeat.step - 1);
    }
    if (stop.id === 'verse-1' && modes.CUMBIA_MOMENTS) {
      var chips = document.createElement('div');
      chips.className = 'sh-feeling-chips';
      chips.setAttribute('role', 'group');
      chips.setAttribute('aria-label', 'Name the moment');
      modes.CUMBIA_MOMENTS.forEach(function (item) {
        var button = document.createElement('button');
        button.type = 'button';
        var on = cumbiaState.moment === item.label;
        button.className = 'sh-chip' + (on ? ' on' : '');
        button.textContent = item.label;
        button.setAttribute('aria-pressed', on ? 'true' : 'false');
        button.addEventListener('click', function () {
          var area = box.querySelector('textarea');
          if (area) cumbiaState.parts['verse-1'] = area.value;
          cumbiaState.moment = cumbiaState.moment === item.label ? '' : item.label;
          paintCumbiaRoad();
        });
        chips.appendChild(button);
      });
      box.appendChild(chips);
    }
    if (stop.id === 'hook' || stop.id === 'verse-1' || stop.id === 'verse-2' || stop.id === 'bridge') {
      var field = document.createElement('label');
      field.className = 'sh-field';
      var span = document.createElement('span');
      span.textContent = stop.id === 'hook' ? 'Hook' : stop.label;
      var area = document.createElement('textarea');
      area.className = 'sh-area';
      area.rows = 4;
      area.value = cumbiaState.parts[stop.id] || '';
      area.placeholder = stop.id === 'hook' ? 'Sing it, or type the hook.' : 'Your words.';
      area.addEventListener('input', function () { cumbiaState.parts[stop.id] = area.value; });
      field.appendChild(span);
      field.appendChild(area);
      box.appendChild(field);
      if (stop.id === 'verse-1') {
        var swapJump = document.createElement('button');
        swapJump.type = 'button';
        swapJump.className = 'btn btn-purple btn-md sh-beat-jump';
        swapJump.textContent = 'Swap the beat';
        swapJump.addEventListener('click', function () {
          cumbiaState.parts['verse-1'] = area.value;
          beatOpen = true;
          setCumbiaStop('swap');
        });
        box.appendChild(swapJump);
      }
    }
    if (stop.id === 'sleep') {
      var save = document.createElement('button');
      save.type = 'button';
      save.className = 'btn btn-ghost btn-md';
      save.textContent = 'Save to Idea Vault';
      var sleepStatus = document.createElement('p');
      sleepStatus.className = 'sh-help';
      sleepStatus.textContent = cumbiaState.sleepStatus || '';
      save.addEventListener('click', function () { saveCumbiaDraft(sleepStatus); });
      var sleepActions = document.createElement('div');
      sleepActions.className = 'sh-side-actions';
      sleepActions.appendChild(save);
      box.appendChild(sleepActions);
      box.appendChild(sleepStatus);
    }
    if (stop.id === 'done') {
      ['hook', 'verse-1', 'verse-2', 'bridge'].forEach(function (id) {
        var part = modes.cumbiaStop(id);
        var block = document.createElement('p');
        block.className = 'sh-help';
        var strong = document.createElement('strong');
        strong.textContent = part.label + '. ';
        block.appendChild(strong);
        var written = String(cumbiaState.parts[id] || '').trim();
        var open = id === 'bridge' ? 'Optional. You can leave this open.' : 'This part is still open.';
        block.appendChild(document.createTextNode(written || open));
        box.appendChild(block);
      });
      mountVersionCard(box, function () {
        return String(cumbiaState.parts.hook || '').trim() || readHookText();
      });
    }
    var index = cumbiaIndex(stop.id);
    if (stop.id === 'swap') {
      renderBeatPanel(box, {
        open: beatOpen,
        onOpen: function () {
          beatOpen = true;
          paintCumbiaRoad(boxHost);
        },
        onPick: function (choice) {
          rememberBeat(choice);
          beatOpen = false;
          setCumbiaStop(modes.CUMBIA_STOPS[index + 1].id);
        },
        onSkip: function () {
          beatOpen = false;
          setCumbiaStop(modes.CUMBIA_STOPS[index + 1].id);
        }
      });
    }
    var actions = document.createElement('div');
    actions.className = 'sh-side-actions';
    function keepTyped() {
      var typed = box.querySelector('textarea');
      if (typed && cumbiaState.parts[stop.id] != null) cumbiaState.parts[stop.id] = typed.value;
    }
    if (index > 0) {
      var back = document.createElement('button');
      back.type = 'button';
      back.className = 'btn btn-ghost btn-md';
      back.textContent = 'Back';
      back.addEventListener('click', function () {
        keepTyped();
        setCumbiaStop(modes.CUMBIA_STOPS[index - 1].id);
      });
      actions.appendChild(back);
    }
    if (stop.optional && stop.id === 'bridge') {
      var skip = document.createElement('button');
      skip.type = 'button';
      skip.className = 'btn btn-ghost btn-md';
      skip.textContent = 'Skip the bridge';
      skip.addEventListener('click', function () {
        cumbiaState.parts.bridge = '';
        setCumbiaStop('done');
      });
      actions.appendChild(skip);
    }
    if (index < modes.CUMBIA_STOPS.length - 1 && stop.id !== 'swap') {
      var next = document.createElement('button');
      next.type = 'button';
      next.className = 'btn btn-purple btn-md';
      next.textContent = 'Next';
      next.addEventListener('click', function () {
        keepTyped();
        setCumbiaStop(modes.CUMBIA_STOPS[index + 1].id);
      });
      actions.appendChild(next);
    }
    box.appendChild(actions);
  }

  function paintSlang() {
    var host = $('sh-slang');
    if (!host) return;
    host.textContent = '';
    if (!slangCore) return;
    var rows = slangCore.suggest(slangRows, craft.region, { profanity: showProfanity });
    if (!craft.region) {
      var note = document.createElement('p');
      note.className = 'sh-help';
      note.textContent = 'Region is optional. Pick one if you want slang and everyday terms from that place.';
      host.appendChild(note);
      return;
    }
    if (!rows.length) {
      var empty = document.createElement('p');
      empty.className = 'sh-help';
      empty.textContent = 'No words in the list for that region' + (showProfanity ? '' : ' (profanity is hidden)') + '.';
      host.appendChild(empty);
      return;
    }
    rows.forEach(function (row) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'sh-chip sh-slang-chip' + (chosenSlang === row.word ? ' on' : '');
      button.textContent = row.word + (row.profanity ? ' · profanity' : '');
      button.title = slangCore.tooltip(row);
      var tip = document.createElement('span');
      tip.className = 'sh-tip';
      tip.hidden = true;
      tip.textContent = row.meaning || '';
      if (row.sources && row.sources[0]) {
        var link = document.createElement('a');
        link.href = row.sources[0];
        link.target = '_blank';
        link.rel = 'noopener';
        link.textContent = 'Source';
        tip.appendChild(document.createTextNode(' '));
        tip.appendChild(link);
      }
      tip.hidden = openTip !== row.word;
      button.addEventListener('click', function () {
        if (chosenSlang === row.word) {
          chosenSlang = '';
          openTip = '';
        } else {
          chosenSlang = row.word;
          openTip = row.word;
        }
        paintSlang();
      });
      host.appendChild(button);
      host.appendChild(tip);
    });
    if (window.SongHelperChips) window.SongHelperChips.fold(host);
  }

  function fillRegions(tags) {
    if (tags) regionTags = tags;
    var host = $('sh-region');
    if (!host) return;
    host.textContent = '';
    function chip(value, label) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'sh-chip' + (craft.region === value ? ' on' : '');
      button.textContent = label;
      button.setAttribute('aria-pressed', craft.region === value ? 'true' : 'false');
      button.addEventListener('click', function () {
        if (value && craft.region === value) craft.region = '';
        else craft.region = value;
        chosenSlang = '';
        fillRegions();
        paintSlang();
        paintV2Answers();
        if (window.SongHelperPage && window.SongHelperPage.refreshAnswers) window.SongHelperPage.refreshAnswers();
      });
      host.appendChild(button);
    }
    chip('', 'No region');
    regionTags.forEach(function (tag) { chip(tag, tag); });
    if (window.SongHelperChips) window.SongHelperChips.fold(host);
    if (window.SongFlowPage && window.SongFlowPage.paintCast) window.SongFlowPage.paintCast();
  }

  function ideaTopic() {
    var own = $('sh-own-idea');
    var text = own ? String(own.value || '').trim() : '';
    if (text) return text;
    if (sparkSeed && sparkSeed.angle) return String(sparkSeed.angle);
    return '';
  }

  function liveAnswers() {
    if (!questions || !live) return [];
    return questions.savedTexts(live).map(function (row) {
      return { id: row.id, ask: row.ask, text: row.text };
    });
  }

  function resetLive() {
    if (!questions) return;
    live = questions.open({
      kind: kind,
      mode: mode,
      mood: readMood(),
      topic: ideaTopic(),
      part: part,
    });
  }

  function touchLive() {
    if (!questions) return;
    if (!live || live.kind !== kind || live.mode !== mode || live.part !== part) {
      resetLive();
      return;
    }
    questions.sync(live, { mood: readMood(), topic: ideaTopic() });
  }

  function paintKinds() {
    var host = $('sh-kinds');
    if (!host || !questions) return;
    host.textContent = '';
    questions.KINDS.forEach(function (item) {
      var button = document.createElement('button');
      button.type = 'button';
      var on = kinds.indexOf(item.id) !== -1;
      button.className = 'sh-chip' + (on ? ' on' : '');
      button.textContent = item.label;
      button.setAttribute('aria-pressed', on ? 'true' : 'false');
      button.addEventListener('click', function () {
        var at = kinds.indexOf(item.id);
        if (at >= 0) kinds.splice(at, 1);
        else if (kinds.length < 2) kinds.push(item.id);
        kind = kinds[0] || '';
        if (window.SongHelperPage && window.SongHelperPage.setMood) {
          window.SongHelperPage.setMood(kind ? (KIND_MOOD[kind] || kind) : '');
        }
        if (window.SongFlowPage) window.SongFlowPage.setKinds(kinds);
        resetLive();
        paintKinds();
        paintLive();
        paintBranch();
        paintV2Answers();
      });
      host.appendChild(button);
    });
    if (window.SongHelperChips) window.SongHelperChips.fold(host);
  }

  function paintFeelings() {
    var host = $('sh-feelings');
    if (!host || !modes || !modes.FEELINGS) return;
    host.textContent = '';
    modes.FEELINGS.forEach(function (item) {
      var button = document.createElement('button');
      button.type = 'button';
      var on = feelings.indexOf(item.id) !== -1;
      button.className = 'sh-chip' + (on ? ' on' : '');
      button.textContent = item.label;
      button.setAttribute('aria-pressed', on ? 'true' : 'false');
      button.addEventListener('click', function () {
        var at = feelings.indexOf(item.id);
        if (at >= 0) feelings.splice(at, 1);
        else if (feelings.length < 2) feelings.push(item.id);
        if (!kind && window.SongHelperPage && window.SongHelperPage.setMood) {
          var first = modes.feelingById(feelings[0] || '');
          window.SongHelperPage.setMood(first ? first.label.toLowerCase() : '');
        }
        paintFeelings();
        paintV2Answers();
        var felt = document.querySelector('.sh-riddim-feelings');
        if (feelings.length && modes.feelingLabels) {
          if (!felt) {
            var road = document.querySelector('.sh-riddim-road');
            var lane = road && road.querySelector('.sh-riddim-lane');
            if (road && lane) {
              felt = document.createElement('p');
              felt.className = 'sh-help sh-riddim-feelings';
              lane.parentNode.insertBefore(felt, lane.nextSibling);
            }
          }
          if (felt) felt.textContent = 'Feelings. ' + modes.feelingLabels(feelings).join(', ') + '.';
        } else if (felt && felt.parentNode) {
          felt.parentNode.removeChild(felt);
        }
      });
      host.appendChild(button);
    });
  }

  function paintParts() {
    var host = $('sh-parts');
    if (!host || !questions) return;
    host.textContent = '';
    questions.PARTS.forEach(function (item) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'sh-chip' + (part && item.id === part ? ' on' : '');
      button.textContent = item.label;
      button.setAttribute('aria-pressed', part && item.id === part ? 'true' : 'false');
      button.addEventListener('click', function () { setPart(item.id, true); });
      host.appendChild(button);
    });
    if (window.SongHelperChips) window.SongHelperChips.fold(host);
  }

  function setPart(id, toggle) {
    if (toggle && part === id) part = '';
    else part = id || 'song';
    addingPart = !!part && part !== 'song';
    resetLive();
    paintParts();
    paintLive();
  }

  function paintOwn() {
    var host = $('sh-own');
    if (!host || !questions) return;
    host.textContent = '';
    var idea = document.createElement('label');
    idea.className = 'sh-field';
    var ideaSpan = document.createElement('span');
    ideaSpan.textContent = 'Your idea';
    var area = document.createElement('textarea');
    area.className = 'sh-area';
    area.id = 'sh-own-idea';
    area.placeholder = 'One sentence about the song.';
    area.addEventListener('input', function () {
      if (String(area.value || '').trim() && (sparkSeed || sparkTopic || sparkHeadline)) {
        clearSparkChoice();
        if (sparkPack) paintSpark(sparkPack);
      }
      persistOwn();
      touchLive();
      paintLive();
      if (mode && mode !== 'write') paintV2Answers();
    });
    idea.appendChild(ideaSpan);
    idea.appendChild(area);
    armStory(area);
    host.appendChild(idea);
    questions.TOPIC_FOLLOWUPS.forEach(function (item) {
      var label = document.createElement('label');
      label.className = 'sh-field';
      var span = document.createElement('span');
      span.textContent = item.ask;
      var input = document.createElement('textarea');
      input.className = 'sh-area';
      input.id = 'sh-own-' + item.id;
      input.rows = 3;
      input.placeholder = item.hint || '';
      input.setAttribute('data-spark-ask', item.id);
      input.addEventListener('input', persistOwn);
      label.appendChild(span);
      label.appendChild(input);
      armStory(input);
      host.appendChild(label);
    });
    restoreOwn();
    var note = document.createElement('p');
    note.className = 'sh-help';
    note.textContent = 'These questions are optional. The more you put in, the more human the draft feels. How do you feel about this, any personal experience, and what the song should hold onto can stay in the lyric. Start writing when you want.';
    host.appendChild(note);
  }

  function syncLiveFields() {
    if (!live) return;
    var saved = liveAnswers();
    function put(id, text) {
      var el = $(id);
      if (!el || !text) return;
      if (!String(el.value || '').trim()) {
        el.value = text;
        paintStory(el);
      }
    }
    saved.forEach(function (row) {
      if (row.id === 'who' || row.id === 'call') put('sh-who', row.text);
      if (row.id === 'moment' || row.id === 'happened' || row.id === 'story') put('sh-happened', row.text);
      if (row.id === 'changed' || row.id === 'why') put('sh-why', row.text);
      if (row.id === 'unsaid' || row.id === 'line' || row.id === 'keep-line') put('sh-line', row.text);
    });
  }

  function paintLive() {
    var ask = $('sh-live-ask');
    var hint = $('sh-live-hint');
    var done = $('sh-live-done');
    var answer = $('sh-live-answer');
    if (!ask || !questions) return;
    touchLive();
    if (answer && document.activeElement !== answer) {
      /* keep what they are typing */
    }
    var card = questions.view(live);
    if (card.done) {
      ask.textContent = addingPart
        ? 'Those part answers can be added to the draft.'
        : 'You can stop here. Anything you answered can go in the draft.';
      if (hint) hint.textContent = 'Skip was always allowed. Ask another stays on each step if you go back by changing the kind or the part.';
      if (done) {
        done.hidden = false;
        done.textContent = '';
        var line = document.createElement('span');
        line.textContent = 'Those answers can go into the draft. You can keep going, or skip the rest.';
        done.appendChild(line);
        if (addingPart && part !== 'song') {
          var add = document.createElement('button');
          add.type = 'button';
          add.className = 'btn btn-purple btn-md';
          add.textContent = part === 'bars' ? 'Add these bars' : ('Add this ' + part);
          add.addEventListener('click', appendLivePart);
          done.appendChild(document.createTextNode(' '));
          done.appendChild(add);
        }
      }
      syncLiveFields();
      return;
    }
    if (done) done.hidden = true;
    ask.textContent = card.ask;
    if (hint) hint.textContent = card.hint || '';
  }

  function readLiveDraft() {
    var answer = $('sh-live-answer');
    if (live && answer) live.draft = String(answer.value || '');
  }

  function clearLiveDraft() {
    var answer = $('sh-live-answer');
    if (answer) answer.value = '';
    if (live) live.draft = '';
  }

  function onLiveNext() {
    readLiveDraft();
    if (questions && live) questions.next(live);
    clearLiveDraft();
    paintLive();
    syncLiveFields();
  }

  function onLiveSkip() {
    if (questions && live) questions.skip(live);
    clearLiveDraft();
    paintLive();
  }

  function onLiveAnother() {
    readLiveDraft();
    if (questions && live) questions.askAnother(live);
    clearLiveDraft();
    paintLive();
    syncLiveFields();
  }

  function onLiveOwn() {
    var box = $('sh-live-custom');
    if (box) box.hidden = false;
    var own = $('sh-live-own');
    if (own) {
      try { own.focus(); } catch (err) {}
    }
  }

  function onLiveOwnGo() {
    var own = $('sh-live-own');
    var text = own ? String(own.value || '').trim() : '';
    if (!text || !questions || !live) return;
    questions.ownQuestion(live, text);
    if (own) own.value = '';
    clearLiveDraft();
    paintLive();
  }

  function appendLivePart() {
    var saved = liveAnswers();
    var byId = {};
    saved.forEach(function (row) {
      if (row.text && !byId[row.id]) byId[row.id] = row.text;
    });
    if (part === 'bars') {
      var rows = [byId.about, byId.proof].filter(Boolean).map(function (text) {
        return { text: text, source: 'user' };
      });
      if (!rows.length) {
        showSectionError('Answer a bars question first. They are optional until you add the part.');
        return;
      }
      var barsSection = { label: 'Bars', lines: rows };
      if (mode === 'write' && window.SongHelperPage && window.SongHelperPage.appendSection) {
        window.SongHelperPage.appendSection(barsSection);
      } else if (lastDraft) {
        lastDraft.sections = (lastDraft.sections || []).concat([barsSection]);
        renderResult({ preview: lastMeta.preview, notice: lastMeta.notice, draft: lastDraft });
      }
      showSectionError('');
      syncStructure();
      return;
    }
    var built = modes.sectionFromAnswers(part, {
      who: byId.who || '',
      happened: byId.happened || byId.moment || '',
      why: byId.why || byId.changed || '',
      line: byId.line || byId.unsaid || '',
      turn: byId.turn || '',
    });
    if (!built.ok) {
      showSectionError(built.error);
      return;
    }
    showSectionError('');
    if (mode === 'write' && window.SongHelperPage && window.SongHelperPage.appendSection && window.SongHelperPage.appendSection(built.section)) {
      syncStructure();
      return;
    }
    if (lastDraft) {
      lastDraft.sections = (lastDraft.sections || []).concat([built.section]);
      renderResult({
        preview: lastMeta.preview,
        notice: lastMeta.notice || (lastMeta.preview ? modes.DEMO_NOTICE : ''),
        draft: lastDraft,
      });
      syncStructure();
      return;
    }
    showSectionError('Write a draft first. Then this part can be added.');
  }

  function showError(message) {
    var el = $('sh-v2-error');
    if (!message) {
      el.hidden = true;
      el.textContent = '';
      return;
    }
    el.hidden = false;
    el.textContent = message;
  }

  function renderResult(data) {
    var out = $('sh-v2-out');
    var extra = $('sh-v2-extra');
    var banner = $('sh-v2-banner');
    var claimPanel = $('sh-v2-claim');
    if (claimPanel) claimPanel.hidden = true;
    lyricsReady = false;
    styleShown = false;
    v2StyleOpen = false;
    var styleHost = $('sh-v2-style');
    if (styleHost) {
      styleHost.hidden = true;
      styleHost.textContent = '';
    }
    out.textContent = '';
    extra.textContent = '';
    lastMeta = {
      preview: Boolean(data.preview),
      notice: data.notice || (data.preview ? modes.DEMO_NOTICE : ''),
    };
    banner.hidden = !data.preview;
    banner.textContent = data.preview ? (data.notice || modes.DEMO_NOTICE) : '';
    if (data.critique) {
      var box = document.createElement('div');
      box.className = 'sh-note-block';
      var title = document.createElement('p');
      title.textContent = data.critique.label || 'Parody check';
      box.appendChild(title);
      (data.critique.blocks || []).forEach(function (text) {
        var p = document.createElement('p');
        p.textContent = text;
        box.appendChild(p);
      });
      ['fairUse', 'release'].forEach(function (key) {
        if (!data.critique[key]) return;
        var p = document.createElement('p');
        p.textContent = data.critique[key];
        box.appendChild(p);
      });
      extra.appendChild(box);
      if (data.step === 'critique' && data.critique.ok) {
        var ack = document.createElement('button');
        ack.type = 'button';
        ack.className = 'btn btn-purple btn-md';
        ack.textContent = 'The check is clear. Write the parody.';
        ack.addEventListener('click', function () {
          parodyAck = true;
          generate();
        });
        extra.appendChild(ack);
      }
    }
    var draft = data.draft;
    if (!draft) {
      syncStructure();
      return;
    }
    if (modes.isPlaceholderLyric) {
      draft.sections = (draft.sections || []).map(function (part) {
        return {
          label: part.label,
          lines: (part.lines || []).filter(function (row) {
            return row && row.text && !modes.isPlaceholderLyric(row.text);
          }),
        };
      }).filter(function (part) { return part.lines.length; });
      if (mode === 'hook' && !modes.allLines(draft).length) {
        showError('The hook did not come back. Try again in a moment.');
        syncStructure();
        return;
      }
    }
    if (mode === 'parody') {
      draft.notes = draft.notes || [];
      [modes.FAIR_USE_NOTE, modes.RELEASE_NOTE].forEach(function (note) {
        if (note && draft.notes.indexOf(note) === -1) draft.notes.push(note);
      });
    }
    lastDraft = draft;
    (window.PlaigroundEventQueue = window.PlaigroundEventQueue || []).push({ name: 'song_helper_draft', payload: {} });
    if (window.PlaigroundClaim) window.PlaigroundClaim.noteGeneration(draft);
    if (draft.steps) {
      var list = document.createElement('ol');
      list.className = 'sh-steps';
      draft.steps.forEach(function (step) {
        var item = document.createElement('li');
        item.textContent = step;
        list.appendChild(item);
      });
      out.appendChild(list);
    }
    (draft.notes || []).forEach(function (note) {
      var p = document.createElement('p');
      p.className = 'sh-help';
      p.textContent = note;
      out.appendChild(p);
    });
    if (draft.sourceWork) {
      var source = document.createElement('p');
      source.className = 'sh-note';
      source.textContent = 'Source: ' + draft.sourceWork.title + ', ' + draft.sourceWork.year + ' (' + draft.sourceWork.kind + '). ' + (draft.sourceWork.label || '');
      out.appendChild(source);
    }
    (draft.sections || []).forEach(function (part) {
      var label = document.createElement('p');
      label.className = 'sh-section-label';
      label.textContent = part.label;
      out.appendChild(label);
      (part.lines || []).forEach(function (row, index) {
        renderLine(out, part, row, index);
      });
    });
    if (draft.edits) renderEdits(out, draft.edits);
    var lines = modes.allLines(draft);
    if (lines.length) {
      remember(draft, data);
      renderSuno(out, draft);
      lyricsReady = true;
      if (claimPanel) claimPanel.hidden = false;
      if (!out.querySelector('.sh-x-reveal-tools')) presentReveal(out);
    }
    paintV2Feedback();
    syncStructure();
    paintGo();
  }

  function verseWords() {
    var bits = [];
    (pageSections || []).forEach(function (row) {
      if (row && (row.id === 'verse-1' || row.id === 'hook')) bits.push(row.text || '');
    });
    if (riddimState && riddimState.parts) bits.push(riddimState.parts['verse-1'] || '');
    if (cumbiaState && cumbiaState.parts) bits.push(cumbiaState.parts['verse-1'] || '');
    document.querySelectorAll('[data-part-text="verse-1"], .sh-riddim-road textarea, .sh-cumbia-road textarea').forEach(function (area) {
      bits.push(area.value || '');
    });
    return bits.join('\n');
  }

  function currentBeatName() {
    if (beatChoice && beatChoice.genre) return beatChoice.genre;
    if (recipeState.lead) return recipeState.lead;
    if (mode === 'reggae') return 'Reggae';
    if (mode === 'cumbia') return 'Cumbia';
    return fieldValue('genre') || '';
  }

  function beatNote() {
    if (!beatChoice) return '';
    return 'Beat from here: ' + beatChoice.label + '. ' + beatChoice.detail;
  }

  function rememberBeat(choice) {
    var design = window.StyleDesign;
    if (!design || !design.applyBeat || !choice) return;
    beatChoice = choice;
    if (choice.bpm) cumbiaBeat.bpm = choice.bpm;
    beatBag = null;
    beatBag = design.applyBeat(collectV2Style(), choice);
    if (beatBag.design) styleDesign = beatBag.design;
    if (recipeState.done && !recipeState.skipped && recipeState.lead) {
      recipeState.lead = choice.genre;
      var leadBox = $('sh-recipe-lead');
      if (leadBox) leadBox.value = choice.genre;
      saveRecipe();
    }
    try {
      var prev = JSON.parse(localStorage.getItem('plaiground.songHelper.story') || '{}') || {};
      prev.beat = { id: choice.id };
      localStorage.setItem('plaiground.songHelper.story', JSON.stringify(prev));
    } catch (err) {}
    if (styleShown && window.SunoStyle) showV2StylePrompt(collectV2Style(), { quiet: true });
    paintStyleDesign();
  }

  function restoreBeat() {
    var saved = {};
    try {
      var story = JSON.parse(localStorage.getItem('plaiground.songHelper.story') || '{}') || {};
      saved = story.beat || {};
    } catch (err) { saved = {}; }
    if (!saved || !saved.id || !window.StyleDesign || !window.StyleDesign.beatById) return;
    var choice = window.StyleDesign.beatById(saved.id);
    if (!choice) return;
    beatChoice = choice;
    if (choice.bpm) cumbiaBeat.bpm = choice.bpm;
    beatBag = window.StyleDesign.applyBeat({ instruments: [] }, choice);
    if (beatBag.design) styleDesign = beatBag.design;
  }

  function renderBeatPanel(parent, opts) {
    if (!parent) return;
    var options = opts || {};
    var wrap = document.createElement('div');
    wrap.className = 'sh-beat-swap';
    var say = document.createElement('p');
    say.className = 'sh-help';
    say.textContent = beatChoice
      ? beatNote()
      : 'If the words went somewhere new, pick a beat that fits what you sang.';
    wrap.appendChild(say);
    if (!options.open) {
      var openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.className = 'btn btn-purple btn-md';
      openBtn.textContent = 'Swap the beat';
      openBtn.addEventListener('click', function () { if (options.onOpen) options.onOpen(); });
      wrap.appendChild(openBtn);
    } else {
      var group = document.createElement('div');
      group.className = 'sh-feeling-chips';
      group.setAttribute('role', 'group');
      group.setAttribute('aria-label', 'Beat feels');
      var design = window.StyleDesign;
      var choices = design && design.suggestBeats ? design.suggestBeats(verseWords(), currentBeatName()) : [];
      choices.forEach(function (choice) {
        var button = document.createElement('button');
        button.type = 'button';
        button.className = 'sh-chip sh-beat-choice';
        var name = document.createElement('span');
        name.textContent = choice.label;
        var detail = document.createElement('small');
        detail.textContent = choice.detail;
        button.appendChild(name);
        button.appendChild(detail);
        button.addEventListener('click', function () { if (options.onPick) options.onPick(choice); });
        group.appendChild(button);
      });
      wrap.appendChild(group);
    }
    var skip = document.createElement('button');
    skip.type = 'button';
    skip.className = 'btn btn-ghost btn-md';
    skip.textContent = 'Keep this beat';
    skip.addEventListener('click', function () { if (options.onSkip) options.onSkip(); });
    wrap.appendChild(skip);
    parent.appendChild(wrap);
  }

  function collectV2Style() {
    var page = window.SongFlowPage;
    var raw = page && page.flowState ? page.flowState() : null;
    var ids = raw && window.SongFlow && window.SongFlow.styleIds ? window.SongFlow.styleIds(raw) : null;
    var genre = fieldValue('genre') || '';
    if (!genre && raw && raw.genres && raw.genres[0]) genre = GENRE_LABELS[raw.genres[0]] || '';
    var bag = withStyleDesign({
      genre: genre,
      mood: readMood() || '',
      region: craft.region || '',
      energy: '',
      tempo: '',
      vocal: '',
      texture: '',
      instruments: [],
      era: '',
      flow: ids
    });
    if (beatBag) {
      if (beatBag.genre) bag.genre = beatBag.genre;
      if (beatBag.tempo) bag.tempo = beatBag.tempo;
      if (beatBag.energy) bag.energy = beatBag.energy;
      if (beatBag.vocal) bag.vocal = beatBag.vocal;
      if (beatBag.design && window.StyleDesign && window.StyleDesign.active(beatBag.design)) bag.design = beatBag.design;
    }
    return bag;
  }

  function withStyleDesign(bag) {
    var next = bag || {};
    if (styleDesign && window.StyleDesign && window.StyleDesign.active(styleDesign)) next.design = styleDesign;
    return next;
  }

  function styleStrip(text) {
    return window.SongHelperCore && window.SongHelperCore.stripArtistNames ? window.SongHelperCore.stripArtistNames(text) : text;
  }

  function paintStyleDesign() {
    var host = $('sh-style-design');
    if (!host || !window.StyleDesign) return;
    if (!styleDesign) styleDesign = window.StyleDesign.blank();
    window.StyleDesign.render(host, {
      design: styleDesign,
      open: designOpen,
      note: designNote,
      canUndo: !!designUndo
    }, {
      onToggle: function (open) {
        designOpen = open;
        paintStyleDesign();
      },
      onChange: function (next) {
        styleDesign = next;
        paintStyleDesign();
        if (styleShown && !v2StyleOpen) showV2StylePrompt(collectV2Style(), { quiet: true });
      },
      onNote: function (text) {
        designNote = text || '';
        paintStyleDesign();
      },
      onFresh: function (result) {
        designUndo = styleDesign;
        styleDesign = result.design;
        designNote = (result.changes || []).join(' ');
        paintStyleDesign();
        if (styleShown && !v2StyleOpen) showV2StylePrompt(collectV2Style(), { quiet: true });
      },
      onUndo: function () {
        if (!designUndo) return;
        styleDesign = designUndo;
        designUndo = null;
        designNote = 'Back to your earlier picks.';
        paintStyleDesign();
        if (styleShown && !v2StyleOpen) showV2StylePrompt(collectV2Style(), { quiet: true });
      },
      promptFor: function (design) {
        var bag = collectV2Style();
        if (window.StyleDesign.active(design)) bag.design = design;
        else delete bag.design;
        return {
          text: window.SunoStyle ? window.SunoStyle.prompt(bag, styleStrip) : '',
          warning: window.StyleDesign.warning(design.lead, design.flavor)
        };
      }
    });
  }

  function showV2StylePrompt(bag, opts) {
    if (!window.SunoStyle) return;
    v2StyleBag = withStyleDesign(bag);
    v2StyleOpen = false;
    styleShown = true;
    var host = $('sh-v2-style');
    window.SunoStyle.renderPrompt(host, window.SunoStyle.prompt(v2StyleBag, styleStrip), function (id) {
      showV2StylePrompt(window.SunoStyle.tweak(v2StyleBag, id), { quiet: true });
    });
    paintGo();
    var revealShell = $('sh-v2');
    if (revealShell) revealShell.classList.add('is-revealed');
    if (!opts || !opts.quiet) {
      try { host.scrollIntoView({ block: 'center' }); } catch (err) {}
    }
  }

  function startV2Style() {
    if (!window.SunoStyle) return;
    var bag = v2StyleBag || collectV2Style();
    var asks = window.SunoStyle.missing(bag).filter(function (ask) {
      var design = bag.design;
      if (!design) return true;
      if (ask.id === 'genre' && design.lead && design.flavor) return false;
      if (ask.id === 'vocal' && (design.tone || design.delivery || design.instrumental)) return false;
      if (ask.id === 'tempo' && design.lead && design.flavor) return false;
      return true;
    });
    if (asks.length) {
      v2StyleBag = bag;
      v2StyleOpen = true;
      window.SunoStyle.renderAsk($('sh-v2-style'), asks, function (chosen) {
        v2StyleOpen = false;
        showV2StylePrompt(window.SunoStyle.applyAnswers(bag, chosen));
      });
      paintGo();
      try { $('sh-v2-style').scrollIntoView({ block: 'center' }); } catch (err) {}
      return;
    }
    showV2StylePrompt(bag);
  }

  function compactV2(source) {
    if (!source || !source.sections) return '';
    return source.sections.map(function (section) {
      var lines = (section.lines || []).map(function (row) {
        return String(row && row.text || '').trim();
      }).filter(Boolean);
      if (!lines.length) return '';
      return (section.label || 'Verse') + '\n' + lines.join('\n');
    }).filter(Boolean).join('\n\n').slice(0, 1600);
  }

  function applyV2Feedback(chosen) {
    if (!window.SongPass) return;
    var plan = window.SongPass.feedbackPlan({
      chips: chosen || Object.keys(feedbackOn).filter(function (id) { return feedbackOn[id]; }),
      note: chosen ? '' : feedbackNote,
    });
    var hint = $('sh-v2-feedback-hint');
    var box = $('sh-v2-clarify');
    if (plan.empty) {
      if (hint) hint.textContent = 'Tap what should change.';
      return;
    }
    if (!plan.clear) {
      if (hint) hint.textContent = '';
      if (!box) return;
      box.hidden = false;
      box.textContent = '';
      var ask = document.createElement('p');
      ask.className = 'sh-help';
      ask.textContent = plan.ask;
      box.appendChild(ask);
      plan.options.forEach(function (option) {
        var button = document.createElement('button');
        button.type = 'button';
        button.className = 'sh-chip';
        button.textContent = option.label;
        button.addEventListener('click', function () {
          var turningOff = button.classList.contains('on');
          feedbackOn = {};
          feedbackNote = '';
          if (!turningOff) feedbackOn[option.id] = true;
          box.querySelectorAll('.sh-chip').forEach(function (chip) {
            var on = !turningOff && chip === button;
            chip.classList.toggle('on', on);
            chip.setAttribute('aria-pressed', on ? 'true' : 'false');
          });
        });
        box.appendChild(button);
      });
      return;
    }
    pendingRevision = plan.instruction;
    pendingPrevious = compactV2(lastDraft);
    generate();
  }

  function paintV2Feedback() {
    var host = $('sh-v2-feedback');
    if (!host || !window.SongPass || !lastDraft || mode === 'write') return;
    host.hidden = false;
    host.textContent = '';
    var title = document.createElement('p');
    title.className = 'sh-answers-title';
    title.textContent = 'What should change?';
    host.appendChild(title);
    var chips = document.createElement('div');
    chips.className = 'sh-chips';
    window.SongPass.CHIPS.forEach(function (chip) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'sh-chip' + (feedbackOn[chip.id] ? ' on' : '');
      button.textContent = chip.label;
      button.setAttribute('aria-pressed', feedbackOn[chip.id] ? 'true' : 'false');
      button.addEventListener('click', function () {
        feedbackOn[chip.id] = !feedbackOn[chip.id];
        paintV2Feedback();
      });
      chips.appendChild(button);
    });
    host.appendChild(chips);
    var note = document.createElement('textarea');
    note.className = 'sh-area';
    note.maxLength = 240;
    note.placeholder = 'Or say it in a few words';
    note.value = feedbackNote;
    note.addEventListener('input', function () { feedbackNote = note.value; });
    host.appendChild(note);
    var clarify = document.createElement('div');
    clarify.className = 'sh-clarify';
    clarify.id = 'sh-v2-clarify';
    clarify.hidden = true;
    host.appendChild(clarify);
    var apply = document.createElement('button');
    apply.type = 'button';
    apply.className = 'btn btn-purple btn-md';
    apply.textContent = 'Apply';
    apply.addEventListener('click', function () { applyV2Feedback(); });
    host.appendChild(apply);
    var hint = document.createElement('p');
    hint.className = 'sh-help';
    hint.id = 'sh-v2-feedback-hint';
    host.appendChild(hint);
    if (window.SongHelperChips) window.SongHelperChips.fold(chips);
  }

  function renderLine(parent, part, row, index) {
    var box = document.createElement('textarea');
    box.className = 'sh-line' + (row.source === 'user' ? ' is-user' : '');
    box.rows = 2;
    if (row.original == null) row.original = row.text;
    if (row.logged == null) row.logged = String(row.text || '').trim();
    box.value = row.text;
    box.addEventListener('input', function () {
      row.text = box.value;
      row.edited = String(box.value || '').trim() !== String(row.original || '').trim();
      box.classList.toggle('is-user', row.source === 'user' || row.edited);
      paint();
    });
    box.addEventListener('blur', function () {
      var before = String(row.logged || '');
      var after = String(box.value || '').trim();
      row.text = box.value;
      row.edited = after !== String(row.original || '').trim();
      if (before !== after && window.PlaigroundClaim) {
        window.PlaigroundClaim.noteEdit({ section: part.label, before: before, after: after });
      }
      row.logged = after;
    });
    parent.appendChild(box);
    var tools = document.createElement('div');
    tools.className = 'sh-line-tools';
    var ruler = document.createElement('p');
    ruler.className = 'sh-ruler';
    function paint() {
      var measure = modes.lineRuler(box.value);
      var hits = modes.clicheHits(box.value);
      var bits = [measure.count + ' syllables', measure.pattern, measure.note];
      if (hits.length && !row.locked) bits.push('Cliché: ' + hits[0]);
      if (row.locked) bits.push('Locked');
      ruler.textContent = bits.join(' · ');
    }
    function vote(value) {
      row.vote = row.vote === value ? 0 : value;
      paint();
    }
    ['Thumbs up', 'Thumbs down', row.locked ? 'Unlock line' : 'Lock line'].forEach(function (label, i) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'sh-mini';
      button.textContent = label;
      button.addEventListener('click', function () {
        if (i === 0) vote(1);
        else if (i === 1) vote(-1);
        else {
          row.locked = !row.locked;
          button.textContent = row.locked ? 'Unlock line' : 'Lock line';
          paint();
        }
      });
      tools.appendChild(button);
    });
    tools.insertBefore(ruler, tools.firstChild);
    parent.appendChild(tools);
    paint();
    box.setAttribute('aria-label', (part.label || 'Line') + ' ' + (index + 1));
  }

  function renderEdits(parent, edits) {
    var heading = document.createElement('p');
    heading.className = 'sh-section-label';
    heading.textContent = 'Line edits';
    parent.appendChild(heading);
    edits.forEach(function (row) {
      var block = document.createElement('div');
      block.className = 'sh-edit';
      var original = document.createElement('p');
      original.textContent = 'Yours: ' + row.original;
      var suggestion = document.createElement('p');
      suggestion.textContent = 'Edit: ' + row.suggestion;
      var note = document.createElement('p');
      note.className = 'sh-help';
      note.textContent = row.note;
      var undo = document.createElement('button');
      undo.type = 'button';
      undo.className = 'sh-mini';
      undo.textContent = 'Undo';
      undo.addEventListener('click', function () {
        suggestion.textContent = 'Edit: ' + row.original;
        note.textContent = 'Undone. Your line is back.';
      });
      block.appendChild(original);
      block.appendChild(suggestion);
      block.appendChild(note);
      block.appendChild(undo);
      parent.appendChild(block);
    });
  }

  function renderSuno(parent, draft) {
    var text = draft.sections.map(function (part) {
      return '[' + part.label + ']\n' + (part.lines || []).map(function (row) { return row.text; }).join('\n');
    }).join('\n\n');
    var card = document.createElement('div');
    card.className = 'sh-suno';
    var area = document.createElement('textarea');
    area.className = 'sh-suno-text';
    area.readOnly = true;
    area.rows = 8;
    area.value = text;
    var warn = document.createElement('p');
    warn.className = 'sh-suno-warn';
    warn.hidden = true;
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn btn-purple btn-md';
    button.textContent = 'Copy lyrics';
    button.addEventListener('click', function () {
      var clichesLocked = modes.allLines(draft).filter(function (row) {
        return modes.clicheHits(row.text).length;
      }).every(function (row) { return row.locked; });
      var check = modes.sunoPrecheck(area.value, { allowCliches: clichesLocked && modes.clicheHits(area.value).length > 0 });
      if (!check.ok) {
        warn.hidden = false;
        warn.textContent = check.blocked[0];
        return;
      }
      if (check.warnings.length && !window.confirm(check.warnings[0] + ' Copy anyway?')) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(area.value).then(function () {
          button.textContent = 'Copied';
          (window.PlaigroundEventQueue = window.PlaigroundEventQueue || []).push({ name: 'song_helper_lyrics_copied', payload: {} });
        }).catch(function () {
          area.focus();
          area.select();
        });
      }
    });
    card.appendChild(area);
    card.appendChild(warn);
    card.appendChild(button);
    parent.appendChild(card);
  }

  function remember(draft, data) {
    var lines = modes.allLines(draft);
    var entry = {
      at: new Date().toISOString(),
      mode: mode,
      title: draft.title || '',
      saved: true,
      preview: Boolean(data.preview),
      votes: lines.map(function (row) { return { text: row.text, vote: row.vote || 0, locked: !!row.locked }; }),
    };
    try {
      var log = JSON.parse(localStorage.getItem(LOG_KEY) || '[]');
      if (!Array.isArray(log)) log = [];
      log.unshift(entry);
      localStorage.setItem(LOG_KEY, JSON.stringify(log.slice(0, 30)));
    } catch (err) {}
    paintLog();
  }

  function paintLog() {
    var host = $('sh-log');
    if (!host) return;
    host.textContent = '';
    var title = document.createElement('p');
    title.className = 'sh-section-label';
    title.textContent = 'Authorship log';
    host.appendChild(title);
    var log = [];
    try { log = JSON.parse(localStorage.getItem(LOG_KEY) || '[]'); } catch (err) { log = []; }
    if (!log.length) {
      var empty = document.createElement('p');
      empty.className = 'sh-help';
      empty.textContent = 'Dated drafts stay on this device until you claim them.';
      host.appendChild(empty);
      return;
    }
    log.slice(0, 6).forEach(function (entry) {
      var p = document.createElement('p');
      p.className = 'sh-help';
      var when = String(entry.at || '').slice(0, 10);
      p.textContent = when + ' · ' + (entry.mode || 'write') + ' · ' + (entry.title || 'Untitled')
        + (entry.preview ? ' · demo sample' : '');
      host.appendChild(p);
    });
  }

  function lyricsFromDraft(draft) {
    if (!draft || !draft.sections) return '';
    return draft.sections.map(function (part) {
      return (part.lines || []).map(function (row) {
        return String(row && row.text || '').trim();
      }).filter(function (text) {
        return text && !modes.isPlaceholderLyric(text);
      }).join('\n');
    }).filter(Boolean).join('\n');
  }

  function showTransformError(message) {
    var el = $('sh-transform-error');
    if (!el) return;
    el.hidden = !message;
    el.textContent = message || '';
  }

  async function generate() {
    showError('');
    var skipping = followOpen;
    if (followOpen) {
      followOpen = false;
      followSkipped = true;
      hideV2Follow();
      var skipGo = $('sh-v2-go');
      if (skipGo) skipGo.textContent = goLabel;
    }
    if (pageStatus.disabled) {
      showError('Song Lab is turned off right now.');
      return;
    }
    var body = payload();
    var prepared = preparedInput(body);
    if (prepared.__long) {
      showError(prepared.error || 'That answer is a little long. Shorten it and try again.');
      return;
    }
    if (prepared.__bad) {
      showError('Those answers did not come through. Try again.');
      return;
    }
    if (mode === 'hook') {
      var hookProblem = modes.hookError(prepared);
      if (hookProblem) {
        showError(hookProblem);
        return;
      }
    }
    var problem = modes.concreteError(prepared);
    if (problem) {
      showError(problem);
      return;
    }
    var quiet = { cover: true, review: true, parody: true, 'public-domain': true };
    if (!skipping && !followSkipped && window.SongPass && !quiet[mode]) {
      var asks = window.SongPass.followups(v2Bag());
      if (asks.length) {
        showV2Follow(asks);
        return;
      }
    }
    if (mode === 'public-domain') {
      var picked = fieldValue('work');
      if (picked && !body.title) body.work = picked;
      else body.work = body.title || picked;
      var found = modes.PD_WORKS.filter(function (work) { return work.title === body.work; })[0];
      if (found && !body.year) body.year = String(found.year);
    }
    var go = $('sh-v2-go');
    go.disabled = true;
    try {
      var response = await fetch('/api/song-helper', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      var data = await response.json().catch(function () { return null; });
      if (!data) throw new Error('offline');
      if (!response.ok || data.ok === false) {
        showError(data.error || 'That draft did not come through.');
        if (data.critique) renderResult(data);
        return;
      }
      renderResult(data);
      pendingRevision = '';
      pendingPrevious = '';
    } catch (err) {
      if (mode === 'hook') {
        showError('The hook did not come back. Try again in a moment.');
        return;
      }
      var local = modes.buildSample(body);
      if (!local.ok) {
        showError(local.error || 'That draft did not come through.');
        return;
      }
      local.notice = modes.DEMO_NOTICE;
      renderResult(local);
      pendingRevision = '';
      pendingPrevious = '';
    } finally {
      go.disabled = false;
    }
  }

  async function askRole(role) {
    var out = $('sh-team-out');
    out.hidden = false;
    out.textContent = 'Working…';
    var body = payload();
    body.action = role;
    body.name = body.name || (($('sh-artist') && $('sh-artist').value) || '');
    try {
      var response = await fetch('/api/song-helper?action=' + role, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      var data = await response.json();
      paintRole(out, data, role);
    } catch (err) {
      var sample = role === 'scoop' ? modes.scoopSample(body) : modes.scoutSample(body);
      paintRole(out, sample, role);
    }
  }

  function paintRole(out, data, role) {
    out.textContent = '';
    var banner = document.createElement('p');
    banner.className = 'sh-banner';
    banner.textContent = data.notice || (data.preview ? modes.DEMO_NOTICE : '');
    if (!banner.textContent) banner.hidden = true;
    out.appendChild(banner);
    if (data.error) {
      var err = document.createElement('p');
      err.textContent = data.error;
      out.appendChild(err);
      return;
    }
    if (role === 'scoop') {
      var bio = document.createElement('p');
      bio.textContent = data.bio || data.text || '';
      var sheet = document.createElement('p');
      sheet.className = 'sh-help';
      sheet.textContent = data.oneSheet || '';
      out.appendChild(bio);
      if (sheet.textContent) out.appendChild(sheet);
      return;
    }
    (data.notes || [data.text || '']).forEach(function (text) {
      if (!text) return;
      var p = document.createElement('p');
      p.textContent = text;
      out.appendChild(p);
    });
  }

  async function applyTransform(which) {
    showTransformError('');
    if (pageStatus.disabled) {
      showTransformError('Song Lab is turned off right now.');
      return;
    }
    var pasted = $('sh-transform-lines') ? String($('sh-transform-lines').value || '').trim() : '';
    var lines = pasted || lyricsFromDraft(activeDraft());
    if (!lines) {
      showTransformError('Paste lyrics, or finish a draft first. You can also pick Flip it or Funkify at the start and fill the feeling and the questions.');
      return;
    }
    var genre = $('sh-transform-genre') ? String($('sh-transform-genre').value || '').trim() : '';
    if (which === 'flip' && !genre) {
      showTransformError('Name the genre to flip toward.');
      return;
    }
    mode = which;
    var shell = document.getElementById('sh-shell');
    if (shell) shell.classList.add('is-v2');
    if ($('sh-v2')) $('sh-v2').hidden = false;
    paintModes();
    var body = payload();
    body.mode = which;
    body.lines = lines;
    if (genre) body.genre = genre;
    var preparedLines = preparedInput(body);
    if (preparedLines.__long) {
      showTransformError(preparedLines.error || 'That answer is a little long. Shorten it and try again.');
      return;
    }
    if (preparedLines.__bad) {
      showTransformError('Those answers did not come through. Try again.');
      return;
    }
    var problem = modes.concreteError(preparedLines);
    if (problem) {
      showTransformError(problem);
      return;
    }
    showError('');
    try {
      var response = await fetch('/api/song-helper', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      var data = await response.json().catch(function () { return null; });
      if (!data) throw new Error('offline');
      if (!response.ok || data.ok === false) {
        showTransformError(data.error || 'That draft did not come through.');
        return;
      }
      renderResult(data);
    } catch (err) {
      var local = modes.buildSample(body);
      if (!local.ok) {
        showTransformError(local.error || 'That draft did not come through.');
        return;
      }
      local.notice = modes.DEMO_NOTICE;
      renderResult(local);
    }
  }

  function songRecord() {
    var draft = activeDraft();
    if (!draftHasContent(draft)) return null;
    var titleEl = document.getElementById('sh-title');
    var blocks = [];
    (draft.sections || []).forEach(function (part) {
      var rows = (part.lines || []).map(function (row) {
        return String(row && row.text || '').trim();
      }).filter(function (text) {
        return text && !modes.isPlaceholderLyric(text);
      });
      if (!rows.length) return;
      blocks.push('[' + (part.label || 'Verse') + ']\n' + rows.join('\n'));
    });
    if (!blocks.length) return null;
    var own = ownIdea();
    return {
      title: titleEl && titleEl.value ? String(titleEl.value).trim().slice(0, 80) : String(draft.title || '').slice(0, 80),
      text: blocks.join('\n\n'),
      mode: mode || 'write',
      mood: readMood(),
      sparkTitle: sparkSeed && sparkSeed.title ? String(sparkSeed.title).slice(0, 80) : '',
      sparkAngle: (sparkSeed && sparkSeed.angle ? String(sparkSeed.angle) : own.idea).slice(0, storyMax()),
      sparkFeel: (sparkSeed && sparkSeed.feel ? String(sparkSeed.feel) : own.feel).slice(0, storyMax()),
      sparkStory: (sparkSeed && sparkSeed.story ? String(sparkSeed.story) : own.story).slice(0, storyMax()),
      sparkKeep: (sparkSeed && sparkSeed.keep ? String(sparkSeed.keep) : own.keep).slice(0, storyMax()),
    };
  }

  function showSaveError(message) {
    var el = $('sh-save-error');
    if (!el) return;
    el.hidden = !message;
    el.textContent = message || '';
  }

  function showSaveGate(message) {
    var gate = $('sh-save-gate');
    if (gate) gate.hidden = false;
    if (message) showSaveError(message);
  }

  function v2StylePrompt() {
    var box = document.querySelector('#sh-v2-style .sh-style-box');
    return box ? String(box.value || '').trim() : '';
  }

  function currentStyleText() {
    var preview = document.querySelector('#sh-style-design .sh-style-preview');
    var shown = preview ? String(preview.value || '').trim() : '';
    if (shown) return shown;
    if (window.SunoStyle && window.StyleDesign && styleDesign && window.StyleDesign.active(styleDesign)) {
      try {
        return String(window.SunoStyle.prompt(collectV2Style(), styleStrip) || '').trim();
      } catch (err) {
        return '';
      }
    }
    return v2StylePrompt();
  }

  function claimHumanParts() {
    var error = $('sh-v2-claim-error');
    var gate = $('sh-v2-claim-gate');
    if (gate) gate.hidden = true;
    var draft = activeDraft();
    if (!draftHasContent(draft) || !window.PlaigroundClaim) {
      if (error) {
        error.hidden = false;
        error.textContent = 'Write the draft first, then this record can list your lines.';
      }
      return;
    }
    if (error) error.hidden = true;
    var bag = v2Bag();
    var answers = [
      { label: 'Topic', value: bag.topic },
      { label: 'What happened', value: bag.happened },
      { label: 'Who', value: bag.who },
      { label: 'Why it mattered', value: bag.why },
      { label: 'The line', value: bag.line },
      { label: 'Where you were', value: bag.place },
      { label: 'Something you can point at', value: bag.object },
      { label: 'What someone said', value: bag.quote },
    ];
    (bag.live || []).forEach(function (row) {
      if (row && (row.ask || row.label)) answers.push({ label: row.ask || row.label, value: row.text || row.value || '' });
    });
    var choices = [
      { label: 'Mode', value: bag.mode },
      { label: 'Mood', value: bag.mood },
      { label: 'Genre', value: bag.genre },
      { label: 'Region', value: bag.region },
    ];
    var feedback = Object.keys(feedbackOn).filter(function (id) { return feedbackOn[id]; });
    if (feedback.length) choices.push({ label: 'Feedback', value: feedback.join(', ') });
    var titleEl = document.getElementById('sh-title');
    var record = window.PlaigroundClaim.build({
      title: (titleEl && titleEl.value && titleEl.value.trim()) || draft.title || '',
      answers: answers,
      choices: choices,
      lines: window.PlaigroundClaim.linesFromDraft(draft),
      stylePrompt: v2StylePrompt(),
    });
    var button = $('sh-v2-claim-go');
    if (button) button.disabled = true;
    window.PlaigroundClaim.submit(record).then(function (result) {
      if (button) button.disabled = false;
      if (result && result.needsAuth) {
        var next = '/claim?id=' + encodeURIComponent(record.id);
        var signup = $('sh-v2-claim-signup');
        var login = $('sh-v2-claim-login');
        if (signup) signup.setAttribute('href', 'signup.html?next=' + encodeURIComponent(next));
        if (login) login.setAttribute('href', 'login.html?next=' + encodeURIComponent(next));
        if (gate) gate.hidden = false;
        return;
      }
      if (!result || !result.ok) {
        if (error) {
          error.hidden = false;
          error.textContent = (result && result.error) || 'The account save did not go through. Your record stays on this device.';
        }
        if (gate) gate.hidden = false;
        return;
      }
      (window.PlaigroundEventQueue = window.PlaigroundEventQueue || []).push({ name: 'claim_created', payload: {} });
      window.location.href = '/claim?id=' + encodeURIComponent(record.id);
    });
  }

  async function saveSong() {
    showSaveError('');
    var gate = $('sh-save-gate');
    if (gate) gate.hidden = true;
    var record = songRecord();
    if (!record) {
      showSaveError('Write a draft before you save.');
      return;
    }
    if (window.PlaigroundLyricsAccount) window.PlaigroundLyricsAccount.hold(record);
    try {
      var session = await fetch('/api/me', { credentials: 'same-origin' });
      if (session.status === 401) {
        showSaveGate('');
        return;
      }
      if (session.status !== 200) {
        showSaveGate('The account save did not go through. Your lyrics stay on this device.');
        return;
      }
      var saveRes = await fetch('/api/me/lyrics', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ song: record }),
      });
      var data = await saveRes.json().catch(function () { return {}; });
      if (saveRes.ok && data && data.song && data.song.id) {
        if (window.PlaigroundLyricsAccount) window.PlaigroundLyricsAccount.clearPending();
        (window.PlaigroundEventQueue = window.PlaigroundEventQueue || []).push({ name: 'song_helper_saved', payload: {} });
        window.location.href = '/my-lyrics?id=' + encodeURIComponent(data.song.id);
        return;
      }
      showSaveGate('The account save did not go through. Your lyrics stay on this device.');
    } catch (err) {
      showSaveGate('The account save did not go through. Your lyrics stay on this device.');
    }
  }

  function bindCraft() {
    document.querySelectorAll('[data-craft]').forEach(function (button) {
      button.addEventListener('click', function () {
        var key = button.getAttribute('data-craft');
        var value = button.getAttribute('data-value');
        var already = button.classList.contains('on');
        craft[key] = already ? '' : value;
        document.querySelectorAll('[data-craft="' + key + '"]').forEach(function (peer) {
          var on = !already && peer === button;
          peer.classList.toggle('on', on);
          peer.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
      });
    });
    var rabbit = $('sh-rabbit');
    if (rabbit) rabbit.addEventListener('change', function () {
      craft.rabbit = rabbit.checked;
      paintFields();
    });
    var heroRemix = $('sh-remix-hero');
    if (heroRemix) heroRemix.addEventListener('click', function () {
      setMode('superhero');
      var panel = $('sh-v2');
      if (panel && panel.scrollIntoView) {
        try { panel.scrollIntoView({ block: 'start' }); } catch (err) {}
      }
    });
    document.querySelectorAll('[data-structure]').forEach(function (button) {
      button.addEventListener('click', function () {
        setPart(button.getAttribute('data-structure'));
        var liveEl = $('sh-live');
        if (liveEl && liveEl.scrollIntoView) {
          try { liveEl.scrollIntoView({ block: 'start' }); } catch (err) {}
        }
      });
    });
    if ($('sh-live-next')) $('sh-live-next').addEventListener('click', onLiveNext);
    if ($('sh-live-skip')) $('sh-live-skip').addEventListener('click', onLiveSkip);
    if ($('sh-live-another')) $('sh-live-another').addEventListener('click', onLiveAnother);
    if ($('sh-live-write')) $('sh-live-write').addEventListener('click', onLiveOwn);
    if ($('sh-live-own-go')) $('sh-live-own-go').addEventListener('click', onLiveOwnGo);
    var feeling = $('sh-feeling');
    if (feeling) feeling.addEventListener('click', function () {
      touchLive();
      paintLive();
    });
    document.querySelectorAll('[data-transform]').forEach(function (button) {
      button.addEventListener('click', function () {
        applyTransform(button.getAttribute('data-transform'));
      });
    });
    $('sh-v2-go').addEventListener('click', function () {
      if (v2StyleOpen) {
        v2StyleOpen = false;
        showV2StylePrompt(v2StyleBag || collectV2Style());
        return;
      }
      if (lyricsReady) {
        startV2Style();
        return;
      }
      generate();
    });
    if ($('sh-save-song')) $('sh-save-song').addEventListener('click', saveSong);
    if ($('sh-v2-claim-go')) $('sh-v2-claim-go').addEventListener('click', claimHumanParts);
    $('sh-scout').addEventListener('click', function () { askRole('scout'); });
    $('sh-scoop').addEventListener('click', function () { askRole('scoop'); });
  }

  function mountTurnstile() {
    var host = $('sh-turnstile');
    if (!host || !pageStatus.turnstile || !pageStatus.turnstileSiteKey) {
      if (host) host.hidden = true;
      return;
    }
    host.hidden = false;
    var script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
    script.async = true;
    script.onload = function () {
      if (!window.turnstile) return;
      window.turnstile.render(host, {
        sitekey: pageStatus.turnstileSiteKey,
        callback: function (token) { turnstileToken = token; },
      });
    };
    document.head.appendChild(script);
  }

  async function loadStatus() {
    var banner = $('sh-demo');
    try {
      var response = await fetch('/api/song-helper?action=status');
      if (!response.ok) throw new Error('status');
      pageStatus = await response.json();
    } catch (err) {
      pageStatus = { demo: true, disabled: false, turnstile: false };
    }
    if (banner) {
      banner.hidden = !(pageStatus.demo || pageStatus.disabled);
      banner.textContent = pageStatus.disabled
        ? 'Song Lab is turned off right now. The page still opens. Drafts stay samples.'
        : 'Demo mode. Samples on this page are not written by AI.';
    }
    mountTurnstile();
  }

  async function loadSlang() {
    try {
      var response = await fetch('/api/song-helper?action=slang');
      if (response.ok) {
        var data = await response.json();
        slangRows = data.entries || [];
        fillRegions(data.regions || (slangCore ? slangCore.regions(slangRows) : []));
        paintSlang();
        return;
      }
    } catch (err) {}
    try {
      var file = await fetch('/data/slang.json');
      if (!file.ok) return;
      var json = await file.json();
      slangRows = json.entries || [];
      fillRegions(slangCore ? slangCore.regions(slangRows) : []);
      paintSlang();
    } catch (err2) {}
  }

  function draftHasContent(value) {
    if (!value || !value.sections) return false;
    return value.sections.some(function (part) {
      return (part.lines || []).some(function (row) {
        var text = String(row && row.text || '').trim();
        return text && !modes.isPlaceholderLyric(text);
      });
    });
  }

  function activeDraft() {
    if (mode === 'write' && window.SongHelperPage && window.SongHelperPage.draft) {
      return window.SongHelperPage.draft();
    }
    return lastDraft;
  }

  function hasDraft() {
    if (window.SongHelperPage && window.SongHelperPage.hasDraft && window.SongHelperPage.hasDraft()) return true;
    return draftHasContent(lastDraft);
  }

  function partPresent(draft) {
    var found = { verse: false, hook: false, bars: false, bridge: false };
    if (!draft || !draft.sections) return found;
    draft.sections.forEach(function (section) {
      var label = String(section.label || '').toLowerCase();
      if (label.indexOf('verse') !== -1) found.verse = true;
      if (label.indexOf('hook') !== -1 || label.indexOf('chorus') !== -1) found.hook = true;
      if (label.indexOf('bar') !== -1) found.bars = true;
      if (label.indexOf('bridge') !== -1) found.bridge = true;
    });
    return found;
  }

  function syncStructure() {
    var panel = $('sh-expand');
    if (!panel) return;
    var ready = hasDraft();
    panel.hidden = !ready;
    var present = partPresent(anyDraft());
    document.querySelectorAll('[data-structure]').forEach(function (button) {
      var name = button.getAttribute('data-structure');
      button.hidden = Boolean(ready && present[name]);
      button.disabled = !ready;
    });
    if (!ready) {
      var ask = $('sh-section-ask');
      if (ask) {
        ask.hidden = true;
        ask.textContent = '';
      }
      showSectionError('');
    }
  }

  function showSectionError(message) {
    var el = $('sh-section-error');
    if (!el) return;
    if (!message) {
      el.hidden = true;
      el.textContent = '';
      return;
    }
    el.hidden = false;
    el.textContent = message;
  }

  function openSectionAsk(kind) {
    if (!modes.SECTION_FIELDS[kind]) return;
    if (!hasDraft()) {
      showSectionError('Write a draft first. A verse, a hook, or a bridge adds to a song that is already on the page.');
      return;
    }
    sectionKind = kind;
    showSectionError('');
    var host = $('sh-section-ask');
    host.hidden = false;
    host.textContent = '';
    var intro = document.createElement('p');
    intro.className = 'sh-help';
    intro.textContent = kind === 'hook'
      ? 'Three answers first. The hook is written from those words.'
      : (kind === 'bridge'
        ? 'Say what turns, who sees it, and why. Then the bridge is written from those answers.'
        : 'Say who, what happened, and why. Then the verse is written from those answers.');
    host.appendChild(intro);
    modes.SECTION_FIELDS[kind].forEach(function (field) {
      addField(host, {
        id: field.id,
        label: field.label,
        kind: 'area',
        placeholder: field.placeholder,
      });
    });
    var go = document.createElement('button');
    go.type = 'button';
    go.className = 'btn btn-purple btn-md';
    go.textContent = kind === 'hook' ? 'Write this hook' : (kind === 'bridge' ? 'Write this bridge' : 'Write this verse');
    go.addEventListener('click', writeSection);
    host.appendChild(go);
    document.querySelectorAll('[data-structure]').forEach(function (button) {
      button.classList.toggle('on', button.getAttribute('data-structure') === kind);
    });
    try { host.scrollIntoView({ block: 'nearest' }); } catch (err) {}
    var first = host.querySelector('textarea, input');
    if (first) {
      try { first.focus(); } catch (err2) {}
    }
  }

  function sectionAnswers() {
    var spec = modes.SECTION_FIELDS[sectionKind] || [];
    var host = $('sh-section-ask');
    var out = {};
    spec.forEach(function (field) {
      var el = host.querySelector('[data-field="' + field.id + '"]');
      var value = el ? String(el.value || '').trim() : '';
      var hint = el ? String(el.getAttribute('placeholder') || '').trim() : '';
      if (hint && value.toLowerCase() === hint.toLowerCase()) value = '';
      if (modes.isPlaceholderLyric(value)) value = '';
      out[field.id] = value;
    });
    return out;
  }

  function writeSection() {
    var built = modes.sectionFromAnswers(sectionKind, sectionAnswers());
    if (!built.ok) {
      showSectionError(built.error);
      return;
    }
    showSectionError('');
    if (mode === 'write') {
      if (!window.SongHelperPage || !window.SongHelperPage.appendSection || !window.SongHelperPage.appendSection(built.section)) {
        showSectionError('Write a draft first. A verse, a hook, or a bridge adds to a song that is already on the page.');
        return;
      }
    } else if (lastDraft) {
      lastDraft.sections = (lastDraft.sections || []).concat([built.section]);
      renderResult({
        preview: lastMeta.preview,
        notice: lastMeta.notice || (lastMeta.preview ? modes.DEMO_NOTICE : ''),
        draft: lastDraft,
      });
    } else {
      showSectionError('Write a draft first. A verse, a hook, or a bridge adds to a song that is already on the page.');
      return;
    }
    var host = $('sh-section-ask');
    host.hidden = true;
    host.textContent = '';
  }

  function seedFields() {
    if (!sparkSeed || !sparkSeed.angle) return;
    var happenedValue = sparkSeed.angle.slice(0, storyMax());
    var quoteValue = sparkSeed.angle.slice(0, storyMax());
    function fill(el, next) {
      if (!el) return;
      var current = String(el.value || '').trim();
      if (!current || current === seededAngle || current === seededAngle.slice(0, next.length)) {
        el.value = next;
        paintStory(el);
      }
    }
    fill($('sh-happened'), happenedValue);
    fill(document.querySelector('#sh-v2-fields [data-field="quote"]'), quoteValue);
    fill(document.querySelector('#sh-v2-fields [data-field="happened"]'), happenedValue);
    seededAngle = happenedValue;
  }

  function clearSparkChoice() {
    sparkTopic = '';
    sparkHeadline = '';
    sparkSeed = null;
    sparkAsk = { feel: '', story: '', keep: '' };
    sparkDailyOpen = false;
    seededAngle = '';
    paintSparkNote();
  }

  function clearOwnIdea() {
    var own = $('sh-own-idea');
    if (own) own.value = '';
    var host = $('sh-own');
    if (!host) return;
    host.querySelectorAll('[data-spark-ask]').forEach(function (el) { el.value = ''; });
  }

  function paintIdeaLane() {
    var ideas = $('sh-ideas-panel');
    var own = $('sh-own-panel');
    var ideasBtn = $('sh-choice-ideas');
    var ownBtn = $('sh-choice-own');
    if (ideas) ideas.hidden = ideaLane !== 'ideas';
    if (own) own.hidden = ideaLane !== 'own';
    var titleField = $('sh-title-field');
    if (titleField) titleField.hidden = ideaLane !== 'ideas' && ideaLane !== 'own';
    if (ideasBtn) {
      var ideasOn = ideaLane === 'ideas';
      ideasBtn.classList.toggle('on', ideasOn);
      ideasBtn.setAttribute('aria-pressed', ideasOn ? 'true' : 'false');
    }
    if (ownBtn) {
      var ownOn = ideaLane === 'own';
      ownBtn.classList.toggle('on', ownOn);
      ownBtn.setAttribute('aria-pressed', ownOn ? 'true' : 'false');
    }
  }

  function showEl(id, on) {
    var el = $(id);
    if (el) el.hidden = !on;
  }

  function sourceModeOn() {
    return mode === 'parody' || mode === 'cover' || mode === 'public-domain';
  }

  function paintSourceNotes() {
    var host = $('sh-source-notes');
    if (!host || !modes) return;
    host.textContent = '';
    if (branch !== 'source' || !sourceModeOn()) {
      host.hidden = true;
      return;
    }
    host.hidden = false;
    var lines = [];
    if (mode === 'parody') lines = [modes.FAIR_USE_NOTE, modes.RELEASE_NOTE];
    else if (mode === 'cover') lines = ['Name the song first. This page does not sell a license.', modes.MECHANICAL_STEPS[0]];
    else if (mode === 'public-domain') lines = [modes.PD_NOTE];
    lines.forEach(function (text) {
      if (!text) return;
      var p = document.createElement('p');
      p.className = 'sh-help';
      p.textContent = text;
      host.appendChild(p);
    });
  }

  function cleanRecipeName(value) {
    return String(value == null ? '' : value).replace(/\s+/g, ' ').trim().slice(0, 40);
  }

  function recipeRecord() {
    return {
      lead: recipeState.lead,
      flavor: recipeState.flavor,
      done: !!recipeState.done,
      skipped: !!recipeState.skipped,
    };
  }

  function saveRecipe() {
    storyPatch({ recipe: recipeRecord() });
  }

  function restoreRecipe() {
    var saved = {};
    try {
      var story = JSON.parse(localStorage.getItem('plaiground.songHelper.story') || '{}') || {};
      saved = story.recipe || (story.page && story.page.recipe) || {};
    } catch (err) { saved = {}; }
    recipeState.lead = cleanRecipeName(saved.lead);
    recipeState.flavor = cleanRecipeName(saved.flavor);
    recipeState.done = !!saved.done;
    recipeState.skipped = !!saved.skipped;
    if (recipeState.skipped) {
      recipeState.lead = '';
      recipeState.flavor = '';
    }
  }

  function recipeGenreNames() {
    var seen = {};
    var names = [];
    function add(label) {
      var name = cleanRecipeName(label);
      var key = name.toLowerCase();
      if (!name || seen[key]) return;
      seen[key] = true;
      names.push(name);
    }
    var packs = window.SongPacks;
    if (packs && packs.list) {
      packs.list().forEach(function (pack) { add(pack && pack.name); });
    }
    add('Reggae');
    var design = window.StyleDesign;
    if (design && design.GENRES) {
      design.GENRES.forEach(function (row) { add(row && row.label); });
    }
    var modesApi = window.SongModes;
    if (modesApi && modesApi.REGGAE_LANES) {
      modesApi.REGGAE_LANES.forEach(function (row) { add(row && row.label); });
    }
    return names;
  }

  function recipeChipNames() {
    var seen = {};
    var names = [];
    function add(label) {
      var name = cleanRecipeName(label);
      var key = name.toLowerCase();
      if (!name || seen[key]) return;
      seen[key] = true;
      names.push(name);
    }
    add('Cumbia');
    add('Trap');
    add('Reggae');
    var packs = window.SongPacks;
    if (packs && packs.list) {
      packs.list().forEach(function (pack) { add(pack && pack.name); });
    }
    return names;
  }

  function packForName(name) {
    var packs = window.SongPacks;
    if (!packs) return null;
    var id = packs.matchGenre ? packs.matchGenre(name) : '';
    if (id && packs.get) {
      var hit = packs.get(id);
      if (hit && hit.id !== 'generic') return hit;
    }
    var key = cleanRecipeName(name).toLowerCase();
    var list = packs.list ? packs.list() : [];
    var i;
    for (i = 0; i < list.length; i += 1) {
      if (String(list[i].name || '').toLowerCase() === key) return list[i];
    }
    return null;
  }

  function styleForName(name) {
    var design = window.StyleDesign;
    if (!design || !design.GENRES) return null;
    var key = cleanRecipeName(name).toLowerCase();
    var rows = design.GENRES;
    var i;
    for (i = 0; i < rows.length; i += 1) {
      if (String(rows[i].label || '').toLowerCase() === key || String(rows[i].id || '').toLowerCase() === key) return rows[i];
    }
    return null;
  }

  function reggaeNote(name, part) {
    var modesApi = window.SongModes;
    if (!modesApi || !modesApi.REGGAE_LANES || !modesApi.reggaeGuide) return '';
    var key = cleanRecipeName(name).toLowerCase();
    var lane = '';
    if (key === 'reggae') lane = 'roots';
    modesApi.REGGAE_LANES.forEach(function (row) {
      var label = String(row.label || '').toLowerCase();
      if (row.id === key || label === key || (key && label.indexOf(key) === 0)) lane = row.id;
    });
    if (!lane) return '';
    var guide = modesApi.reggaeGuide(lane);
    if (!guide) return '';
    if (part === 'hook') return guide.hookPrompt || '';
    if (part === 'verse-1' || part === 'verse-2') return guide.versePrompt || '';
    return guide.coaching || '';
  }

  function cumbiaNote(name, part) {
    var modesApi = window.SongModes;
    if (!modesApi || !modesApi.cumbiaStop) return '';
    if (cleanRecipeName(name).toLowerCase().indexOf('cumbia') === -1) return '';
    var id = part === 'verse-1' || part === 'verse-2' || part === 'bridge' || part === 'hook' ? part : 'hook';
    var stop = modesApi.cumbiaStop(id);
    return stop && stop.prompt ? stop.prompt : '';
  }

  function genreNote(name, part) {
    var fromCumbia = cumbiaNote(name, part);
    if (fromCumbia) return fromCumbia;
    var fromReggae = reggaeNote(name, part);
    if (fromReggae) return fromReggae;
    var pack = packForName(name);
    if (pack && pack.wordHelp) return pack.wordHelp;
    var style = styleForName(name);
    if (!style) return '';
    return [style.sound, style.vocal].filter(Boolean).join(', ');
  }

  function recipeReady() {
    return !!(recipeState.done && !recipeState.skipped && recipeState.lead && recipeState.flavor);
  }

  function recipeTip(part) {
    var key = String(part || '');
    if (key !== 'hook' && key !== 'verse-1' && key !== 'verse-2' && key !== 'bridge') return '';
    var flow = window.SongFlow;
    if (!recipeReady() || !flow || !flow.blendRecipeTip) return '';
    return flow.blendRecipeTip(key, recipeState.lead, recipeState.flavor, genreNote(recipeState.lead, key), genreNote(recipeState.flavor, key));
  }

  function partKey(row) {
    var id = String(row && row.id || '');
    if (id === 'hook' || id === 'verse-1' || id === 'verse-2' || id === 'bridge') return id;
    var label = String(row && row.label || '').toLowerCase();
    if (label === 'hook') return 'hook';
    if (label === 'verse 1') return 'verse-1';
    if (label === 'verse 2') return 'verse-2';
    if (label === 'bridge') return 'bridge';
    return '';
  }

  function paintHookTip() {
    var el = $('sh-hook-tip');
    if (!el) return;
    var tip = recipeTip('hook');
    el.hidden = !tip;
    el.textContent = tip || '';
  }

  function recipeError(message) {
    var el = $('sh-recipe-error');
    if (!el) return;
    el.hidden = !message;
    el.textContent = message || '';
  }

  function readRecipeBoxes() {
    var lead = $('sh-recipe-lead');
    var flavor = $('sh-recipe-flavor');
    if (lead) recipeState.lead = cleanRecipeName(lead.value);
    if (flavor) recipeState.flavor = cleanRecipeName(flavor.value);
  }

  function markRecipeChips() {
    var host = $('sh-recipe-chips');
    var lead = $('sh-recipe-lead');
    var flavor = $('sh-recipe-flavor');
    if (lead) lead.classList.toggle('is-active', recipeFocus !== 'flavor');
    if (flavor) flavor.classList.toggle('is-active', recipeFocus === 'flavor');
    if (!host) return;
    var current = cleanRecipeName((recipeFocus === 'flavor' ? flavor : lead) && (recipeFocus === 'flavor' ? flavor.value : lead.value)).toLowerCase();
    Array.prototype.forEach.call(host.querySelectorAll('.sh-chip'), function (button) {
      var on = button.textContent.toLowerCase() === current && !!current;
      button.classList.toggle('on', on);
      button.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function paintRecipeChrome() {
    var host = $('sh-recipe-chips');
    var list = $('sh-recipe-genres');
    var lead = $('sh-recipe-lead');
    var flavor = $('sh-recipe-flavor');
    if (lead && document.activeElement !== lead) lead.value = recipeState.lead;
    if (flavor && document.activeElement !== flavor) flavor.value = recipeState.flavor;
    if (host && list && !host.getAttribute('data-ready')) {
      host.setAttribute('data-ready', '1');
      recipeGenreNames().forEach(function (name) {
        var option = document.createElement('option');
        option.value = name;
        list.appendChild(option);
      });
      recipeChipNames().forEach(function (name) {
        var button = document.createElement('button');
        button.type = 'button';
        button.className = 'sh-chip';
        button.textContent = name;
        button.setAttribute('aria-pressed', 'false');
        button.addEventListener('click', function () { pickRecipeGenre(name); });
        host.appendChild(button);
      });
    }
    markRecipeChips();
  }

  function pickRecipeGenre(name) {
    var lead = $('sh-recipe-lead');
    var flavor = $('sh-recipe-flavor');
    var target = recipeFocus === 'flavor' ? flavor : lead;
    if (document.activeElement === lead || document.activeElement === flavor) target = document.activeElement;
    else if (lead && !cleanRecipeName(lead.value)) target = lead;
    else if (flavor && !cleanRecipeName(flavor.value)) target = flavor;
    if (!target) return;
    target.value = name;
    recipeFocus = target === flavor ? 'flavor' : 'lead';
    readRecipeBoxes();
    recipeState.done = false;
    recipeState.skipped = false;
    saveRecipe();
    recipeError('');
    markRecipeChips();
    if (target === lead && flavor && !cleanRecipeName(flavor.value)) {
      recipeFocus = 'flavor';
      flavor.focus();
      markRecipeChips();
    }
  }

  function finishRecipe(skip) {
    recipeError('');
    if (skip) {
      var leadBox = $('sh-recipe-lead');
      var flavorBox = $('sh-recipe-flavor');
      if (leadBox) leadBox.value = '';
      if (flavorBox) flavorBox.value = '';
      recipeState.lead = '';
      recipeState.flavor = '';
      recipeState.skipped = true;
      recipeState.done = true;
    } else {
      readRecipeBoxes();
      if (!recipeState.lead || !recipeState.flavor) {
        recipeError('Name both sounds, or skip.');
        return;
      }
      recipeState.skipped = false;
      recipeState.done = true;
    }
    saveRecipe();
    partStop = 'hook';
    paintBranch();
    renderSections();
    paintHookTip();
    var page = $('sh-page');
    var hookPart = document.querySelector('#sh-page-sections .sh-part[data-id="hook"]');
    var hook = $('sh-hook');
    var target = page && !page.hidden && hookPart ? hookPart : (page && !page.hidden ? page : (hook && !hook.hidden ? hook : $('sh-recipe')));
    if (target && target.scrollIntoView) {
      try { target.scrollIntoView({ block: 'start', behavior: quietMotion() }); } catch (err) {}
    } else if (target) revealStep(target.id);
  }

  function bindRecipe() {
    var lead = $('sh-recipe-lead');
    var flavor = $('sh-recipe-flavor');
    var next = $('sh-recipe-next');
    var skip = $('sh-recipe-skip');
    function onType() {
      readRecipeBoxes();
      recipeState.done = false;
      recipeState.skipped = false;
      saveRecipe();
      recipeError('');
      markRecipeChips();
    }
    if (lead) {
      lead.addEventListener('focus', function () { recipeFocus = 'lead'; markRecipeChips(); });
      lead.addEventListener('input', onType);
    }
    if (flavor) {
      flavor.addEventListener('focus', function () { recipeFocus = 'flavor'; markRecipeChips(); });
      flavor.addEventListener('input', onType);
    }
    if (next) next.addEventListener('click', function () { finishRecipe(false); });
    if (skip) skip.addEventListener('click', function () { finishRecipe(true); });
    paintRecipeChrome();
  }

  function paintBranch() {
    if (window.SongHelperPage && window.SongHelperPage.hasDraft && window.SongHelperPage.hasDraft() && !branch && !storyBox) {
      branch = 'scratch';
      if (!ideaLane) ideaLane = 'own';
      if (!kind) {
        kind = 'love';
        kinds = ['love'];
        if (window.SongHelperPage.setMood && window.SongHelperPage.mood && !window.SongHelperPage.mood()) {
          window.SongHelperPage.setMood(KIND_MOOD.love);
        }
      }
    }
    var scratch = branch === 'scratch';
    var source = branch === 'source';
    var hookOn = branch === 'hook';
    var recipePending = !recipeState.done;
    showEl('sh-idea', scratch);
    showEl('sh-recipe', (hookOn && !hookLocked && recipePending) || (!!storyBox && recipePending));
    showEl('sh-hook', hookOn && !hookLocked && !recipePending);
    showEl('sh-source', source);
    var ideaReady = scratch && (ideaLane === 'ideas' || ideaLane === 'own');
    showEl('sh-feeling', ideaReady);
    var feelReady = ideaReady && !!kind;
    var pageFlow = window.SongFlowPage;
    var talk = pageFlow ? pageFlow.talk() : '';
    var draftReady = feelReady && pageFlow && pageFlow.ready();
    var drafted = window.SongHelperPage && window.SongHelperPage.hasDraft && window.SongHelperPage.hasDraft();
    showEl('sh-talk', feelReady);
    showEl('sh-purpose', feelReady && (talk === 'form' || talk === 'plai'));
    showEl('sh-cast', !!draftReady);
    showEl('sh-live', false);
    showEl('sh-craft', !!drafted);
    showEl('sh-part-pick', false);
    var writeSurface = feelReady && (!mode || mode === 'write') && (!!draftReady && pageFlow && pageFlow.opened() || drafted);
    var v2On = (source && sourceModeOn()) || (feelReady && !!mode && mode !== 'write' && mode !== 'battle');
    var shell = document.getElementById('sh-shell');
    if (shell) shell.classList.toggle('is-v2', v2On);
    var finishedLyrics = window.SongHelperPage && window.SongHelperPage.lyricsOpen && window.SongHelperPage.lyricsOpen();
    showEl('sh-write', writeSurface || !!finishedLyrics);
    var panel = $('sh-v2');
    if (panel) panel.hidden = hookLocked ? false : !v2On;
    paintHookPin();
    var scratchBtn = $('sh-choice-scratch');
    var sourceBtn = $('sh-choice-source');
    var hookBtn = $('sh-choice-hook');
    if (scratchBtn) {
      scratchBtn.classList.toggle('on', scratch);
      scratchBtn.setAttribute('aria-pressed', scratch ? 'true' : 'false');
    }
    if (hookBtn) {
      hookBtn.classList.toggle('on', hookOn);
      hookBtn.setAttribute('aria-pressed', hookOn ? 'true' : 'false');
    }
    if (sourceBtn) {
      sourceBtn.classList.toggle('on', source);
      sourceBtn.setAttribute('aria-pressed', source ? 'true' : 'false');
    }
    showEl('sh-based', basedOn);
    showEl('sh-page', !!storyBox && !recipePending);
    paintHookTip();
    showEl('sh-have', branch === 'have');
    var basedBtn = $('sh-choice-based');
    if (basedBtn) {
      basedBtn.classList.toggle('on', basedOn);
      basedBtn.setAttribute('aria-pressed', basedOn ? 'true' : 'false');
    }
    paintBasedPath();
    var pageBtn = $('sh-choice-page');
    if (pageBtn) {
      pageBtn.classList.toggle('on', !!storyBox);
      pageBtn.setAttribute('aria-pressed', storyBox ? 'true' : 'false');
    }
    var haveBtn = $('sh-choice-have');
    if (haveBtn) {
      haveBtn.classList.toggle('on', branch === 'have');
      haveBtn.setAttribute('aria-pressed', branch === 'have' ? 'true' : 'false');
    }
    paintIdeaLane();
    paintSourceNotes();
    paintMuses();
    dressJourney();
  }

  function paintMuses() {
    var host = $('sh-muse-list');
    var note = $('sh-muse-note');
    var flow = window.SongFlow;
    if (!host || !flow || !flow.MUSES) return;
    host.textContent = '';
    flow.MUSES.forEach(function (muse) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'sh-chip' + (museId === muse.id ? ' on' : '');
      button.textContent = muse.label;
      button.setAttribute('aria-pressed', museId === muse.id ? 'true' : 'false');
      button.addEventListener('click', function () {
        museId = museId === muse.id ? '' : muse.id;
        paintMuses();
        if (window.SongFlowPage && window.SongFlowPage.setMuse) window.SongFlowPage.setMuse(window.SongHelperMuse);
      });
      host.appendChild(button);
    });
    var picked = null;
    flow.MUSES.forEach(function (muse) {
      if (muse.id === museId) picked = muse;
    });
    if (note) {
      note.hidden = !picked;
      note.textContent = picked ? picked.prompt : '';
    }
    window.SongHelperMuse = picked;
  }

  function setStoryBox(on, opts) {
    storyBox = !!on;
    if (storyBox) {
      branch = '';
      if (!(opts && opts.keepBased)) {
        basedOn = false;
        basedGuideOn = false;
      }
    }
    paintBranch();
    if (storyBox) renderSections();
    if (storyBox && !(opts && opts.keep)) {
      var page = recipeState.done ? $('sh-page') : $('sh-recipe');
      if (page && page.scrollIntoView) {
        try { page.scrollIntoView({ block: 'nearest' }); } catch (err) {}
      }
    }
    if (!(opts && opts.quiet)) persistPage();
    snapshotFields();
  }

  function revealStep(id) {
    var el = $(id);
    if (!el) return;
    var nav = 72;
    var header = document.querySelector('header.nav');
    if (header && header.getBoundingClientRect) nav = header.getBoundingClientRect().height || nav;
    var top = el.getBoundingClientRect().top + window.scrollY - nav - 12;
    window.scrollTo(0, Math.max(0, top));
  }

  function paintHookPin() {
    var pin = $('sh-hook-pin');
    var text = $('sh-hook-pin-text');
    var title = $('sh-v2-title');
    if (text) text.textContent = lockedHook;
    if (pin) pin.hidden = !hookLocked;
    if (title) title.hidden = !!hookLocked;
    document.querySelectorAll('#sh-hook [data-singer]').forEach(function (button) {
      var on = button.getAttribute('data-singer') === singer;
      button.classList.toggle('on', on);
      button.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function hookError(message) {
    var el = $('sh-hook-error');
    if (!el) return;
    el.hidden = !message;
    el.textContent = message || '';
  }

  function hookLineFromDraft(draft) {
    var sections = (draft && draft.sections) || [];
    var i;
    for (i = 0; i < sections.length; i += 1) {
      var label = String(sections[i].label || '').toLowerCase();
      if (label.indexOf('hook') !== -1 || label.indexOf('chorus') !== -1) {
        var row = (sections[i].lines || [])[0];
        if (row && String(row.text || '').trim()) return String(row.text).trim();
      }
    }
    var lines = modes && modes.allLines ? modes.allLines(draft) : [];
    return lines[0] ? String(lines[0].text || '').trim() : '';
  }

  function withLockedHook(draft) {
    if (!draft || !lockedHook) return draft;
    var sections = (draft.sections || []).slice();
    var already = false;
    sections.forEach(function (part) {
      (part.lines || []).forEach(function (row) {
        if (String(row && row.text || '').trim() === lockedHook) already = true;
      });
    });
    if (!already) sections.unshift({ label: 'Hook', lines: [{ text: lockedHook, source: 'user' }] });
    draft.sections = sections;
    return draft;
  }

  async function postSong(extra) {
    var body = payload();
    Object.keys(extra || {}).forEach(function (key) { body[key] = extra[key]; });
    var response = await fetch('/api/song-helper', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    var data = await response.json().catch(function () { return null; });
    if (!data || !response.ok || data.ok === false) {
      var err = new Error((data && data.error) || 'That draft did not come through.');
      err.data = data;
      throw err;
    }
    return data;
  }

  async function writeHook() {
    hookError('');
    if (!singer) {
      hookError('Pick who is singing.');
      return;
    }
    var line = $('sh-hook-line');
    try {
      var data = await postSong({ mode: 'write', singer: singer, hookFirst: true, lockedHook: '' });
      var text = hookLineFromDraft(data.draft);
      if (line && text) line.value = text;
    } catch (err) {
      hookError(err.message || 'The hook did not come back.');
    }
  }

  async function lockHook() {
    hookError('');
    var line = $('sh-hook-line');
    var text = line ? String(line.value || '').trim() : '';
    if (!singer) {
      hookError('Pick who is singing.');
      return;
    }
    if (text.length < 8) {
      hookError('Write the hook first.');
      return;
    }
    hookLocked = true;
    lockedHook = text;
    paintBranch();
    try {
      var data = await postSong({ mode: 'write', singer: singer, hookFirst: false, lockedHook: text, line: text });
      if (data.draft) data.draft = withLockedHook(data.draft);
      var panel = $('sh-v2');
      if (panel) panel.hidden = false;
      renderResult(data);
      revealStep('sh-hook-pin');
    } catch (err) {
      hookError(err.message || 'The song did not come back.');
    }
  }

  function unlockHook() {
    hookLocked = false;
    branch = 'hook';
    paintBranch();
    revealStep(recipeState.done ? 'sh-hook' : 'sh-recipe');
  }

  function bindPress(button, fn) {
    if (!button || button.getAttribute('data-press') === '1') return;
    button.setAttribute('data-press', '1');
    var last = 0;
    function run(event) {
      if (event && event.type === 'pointerup' && event.pointerType === 'mouse') return;
      var now = Date.now();
      if (now - last < 350) return;
      last = now;
      fn();
    }
    button.addEventListener('click', run);
    button.addEventListener('pointerup', run);
  }

  function setBranch(next) {
    if (next === 'scratch') {
      window.location.assign('/song-lab#desk');
      return;
    }
    if (next !== 'source' && next !== 'have' && next !== 'based' && next !== 'hook') return;
    var wasStory = storyBox;
    storyBox = false;
    basedGuideOn = false;
    if (next === 'based') {
      if (basedOn && !wasStory && branch === '') return;
      branch = '';
      basedOn = true;
      paintBranch();
      if (wasStory) persistPage();
      snapshotFields();
      revealStep('sh-based');
      return;
    }
    basedOn = false;
    if (branch === next) {
      paintBranch();
      if (next === 'scratch') revealStep('sh-idea');
      if (next === 'hook') revealStep(recipeState.done ? 'sh-hook' : 'sh-recipe');
      if (wasStory) persistPage();
      snapshotFields();
      return;
    }
    branch = next;
    if (next !== 'hook') hookLocked = false;
    if ((next === 'scratch' || next === 'hook') && sourceModeOn()) {
      mode = 'write';
      paintModes();
      paintFields();
    }
    paintBranch();
    if (wasStory) persistPage();
    snapshotFields();
    if (next === 'scratch') revealStep('sh-idea');
    if (next === 'hook') revealStep(recipeState.done ? 'sh-hook' : 'sh-recipe');
  }

  function setIdeaLane(next) {
    if (next !== 'ideas' && next !== 'own') return;
    if (next === ideaLane) return;
    ideaLane = next;
    if (next === 'own') clearSparkChoice();
    if (next === 'ideas') clearOwnIdea();
    paintIdeaLane();
    if (sparkPack) paintSpark(sparkPack);
    touchLive();
    paintLive();
    paintBranch();
  }

  function paintSparkNote() {
    var note = $('sh-spark-picked');
    if (!note) return;
    if (!sparkSeed || !sparkSeed.angle) {
      note.hidden = true;
      note.textContent = '';
      return;
    }
    note.hidden = false;
    var title = sparkSeed.title ? (': ' + sparkSeed.title) : '';
    note.textContent = 'Using this spark' + title + '. Start writing when you want. The questions are optional. The more you put in, the more human the draft feels.';
  }

  function sparkText(item) {
    return [(item && item.topic) || '', (item && item.headline) || '', (item && item.title) || '', (item && item.detail) || '', (item && item.flip) || ''].join(' ');
  }

  function askValue(el) {
    if (!el) return '';
    var value = String(el.value || '').trim();
    var hint = String(el.getAttribute('placeholder') || '').trim();
    if (hint && value.toLowerCase() === hint.toLowerCase()) return '';
    return value;
  }

  function pastedOrDraft() {
    var pasted = $('sh-transform-lines');
    var extra = pasted ? String(pasted.value || '').trim() : '';
    if (extra) return extra.slice(0, 4000);
    if (mode !== 'flip' && mode !== 'funkify' && mode !== 'superhero') return '';
    var draft = anyDraft();
    if (!draft || !modes.allLines) return '';
    return modes.allLines(draft).map(function (row) { return row.text; }).join('\n').slice(0, 4000);
  }

  function anyDraft() {
    if (window.SongHelperPage && window.SongHelperPage.hasDraft && window.SongHelperPage.hasDraft()) {
      return window.SongHelperPage.draft();
    }
    return lastDraft;
  }

  function rememberAsk() {
    var hosts = ideaLane === 'own' ? ['sh-own'] : (ideaLane === 'ideas' ? ['sh-spark'] : ['sh-spark', 'sh-own']);
    hosts.forEach(function (id) {
      var host = $(id);
      if (!host) return;
      ['feel', 'story', 'keep'].forEach(function (key) {
        var el = host.querySelector('[data-spark-ask="' + key + '"]');
        if (el) sparkAsk[key] = askValue(el);
      });
    });
    if (sparkSeed) {
      sparkSeed.feel = sparkAsk.feel;
      sparkSeed.story = sparkAsk.story;
      sparkSeed.keep = sparkAsk.keep;
    }
  }

  function persistOwn() {
    try {
      var prev = JSON.parse(localStorage.getItem('plaiground.songHelper.story') || '{}') || {};
      prev.own = ownIdea();
      localStorage.setItem('plaiground.songHelper.story', JSON.stringify(prev));
    } catch (err) {}
  }

  function restoreOwn() {
    var saved = {};
    try {
      saved = (JSON.parse(localStorage.getItem('plaiground.songHelper.story') || '{}') || {}).own || {};
    } catch (err) {
      saved = {};
    }
    function put(id, text) {
      var el = $(id);
      if (!el || String(el.value || '').trim() || !text) return;
      el.value = String(text);
      paintStory(el);
    }
    put('sh-own-idea', saved.idea);
    put('sh-own-feel', saved.feel);
    put('sh-own-story', saved.story);
    put('sh-own-keep', saved.keep);
  }

  function chooseSpark(item, which) {
    if (!item) return;
    rememberAsk();
    var whichId = which === 'flip' ? 'flip' : 'spark';
    if (sparkSeed && sparkSeed.id && sparkSeed.id === item.id && sparkSeed.which === whichId) {
      clearSparkChoice();
      if (sparkPack) paintSpark(sparkPack);
      return;
    }
    var spark = window.SparkCore;
    var angle = which === 'flip'
      ? (item.flip || item.detail || item.title || '')
      : (item.detail || item.title || '');
    angle = String(angle || '').replace(/\s+/g, ' ').trim();
    if (!angle) return;
    if (spark && spark.tragedy(sparkText(item) + ' ' + angle)) return;
    branch = 'scratch';
    if (ideaLane !== 'ideas') {
      ideaLane = 'ideas';
      paintIdeaLane();
    }
    clearOwnIdea();
    var same = sparkSeed && sparkSeed.id && sparkSeed.id === item.id;
    if (!same) sparkAsk = { feel: '', story: '', keep: '' };
    if (item.feel != null) sparkAsk.feel = String(item.feel).slice(0, storyMax());
    if (item.story != null) sparkAsk.story = String(item.story).slice(0, storyMax());
    if (item.keep != null) sparkAsk.keep = String(item.keep).slice(0, storyMax());
    sparkSeed = {
      id: item.id || '',
      title: String(item.title || '').replace(/\s+/g, ' ').trim().slice(0, 80),
      angle: angle.slice(0, storyMax()),
      lane: item.lane || '',
      topic: item.topic || '',
      headline: item.headline || '',
      sourceLabel: item.sourceLabel || '',
      sourceUrl: item.sourceUrl || '',
      which: whichId,
      feel: sparkAsk.feel,
      story: sparkAsk.story,
      keep: sparkAsk.keep,
    };
    touchLive();
    paintLive();
    if (item.daily) sparkDailyOpen = true;
    if (item.topic) sparkTopic = item.topic;
    if (item.headline) sparkHeadline = item.headline;
    seedFields();
    paintSparkNote();
    if (sparkPack) paintSpark(sparkPack);
    paintBranch();
    var ask = document.getElementById('sh-spark-ask');
    if (ask) {
      try { ask.scrollIntoView({ block: 'nearest' }); } catch (err) {}
    }
  }

  function startFromSpark() {
    rememberAsk();
    seedFields();
    paintSparkNote();
    var feeling = $('sh-feeling');
    if (feeling) {
      try { feeling.scrollIntoView({ block: 'start' }); } catch (err) {}
    }
    var mood = document.querySelector('#sh-feeling .sh-chip');
    if (mood) {
      try { mood.focus(); } catch (err2) {}
    }
  }

  function sparkCard(item) {
    var spark = window.SparkCore;
    var article = document.createElement('article');
    article.className = 'spark-card' + (sparkSeed && sparkSeed.id && sparkSeed.id === item.id ? ' is-picked' : '');
    var title = document.createElement('h3');
    title.textContent = item.title || 'Spark';
    var detail = document.createElement('p');
    detail.textContent = item.detail || '';
    var source = document.createElement('p');
    source.className = 'spark-source';
    if (item.sourceUrl) {
      var link = document.createElement('a');
      link.href = item.sourceUrl;
      link.target = '_blank';
      link.rel = 'noopener';
      link.textContent = item.sourceLabel || item.sourceUrl;
      source.appendChild(link);
    } else {
      source.textContent = item.sourceLabel || (spark ? spark.SAMPLE_LABEL : 'Sample. No live source is connected.');
    }
    article.appendChild(title);
    if (detail.textContent) article.appendChild(detail);
    article.appendChild(source);
    var flipLabel = item.lane === 'causes' ? 'Hopeful angle' : 'Flip the angle';
    var answerLabel = item.lane === 'causes' ? 'Protest angle' : 'Answer song';
    addSparkLine(article, flipLabel, item.flip);
    addSparkLine(article, answerLabel, item.answer);
    if (item.cause) addSparkLine(article, 'Cause drop', item.cause);
    if (item.dailyNote) {
      var daily = document.createElement('p');
      daily.className = 'spark-source';
      daily.textContent = item.dailyNote;
      article.appendChild(daily);
    }
    var actions = document.createElement('div');
    actions.className = 'sh-spark-actions';
    actions.appendChild(sparkButton('Use this spark', function () { chooseSpark(item, 'spark'); }));
    if (item.flip) actions.appendChild(sparkButton(item.lane === 'causes' ? 'Hopeful angle' : 'Flip the angle', function () { chooseSpark(item, 'flip'); }));
    article.appendChild(actions);
    return article;
  }

  function addSparkLine(parent, label, text) {
    if (!text) return;
    var p = document.createElement('p');
    var strong = document.createElement('strong');
    strong.textContent = label + ': ';
    p.appendChild(strong);
    p.appendChild(document.createTextNode(text));
    parent.appendChild(p);
  }

  function sparkButton(label, onClick) {
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn btn-ghost btn-md';
    button.textContent = label;
    button.addEventListener('click', onClick);
    return button;
  }

  function sparkChip(label, on, onClick) {
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'sh-chip' + (on ? ' on' : '');
    button.textContent = label;
    button.setAttribute('aria-pressed', on ? 'true' : 'false');
    button.addEventListener('click', onClick);
    return button;
  }

  function sparkLanes() {
    var id = sparkGroup || 'trending';
    var group = SPARK_GROUPS.filter(function (row) { return row.id === id; })[0];
    var lanes = group ? group.lanes.slice() : ['trending'];
    if (id === 'news' && sparkNews && !sparkPack.newsNotice) lanes = [sparkNews];
    return lanes;
  }

  function tabNotice(spark) {
    if (sparkGroup === 'news') return sparkPack.newsNotice || (spark && spark.NEWS_REFRESH_NOTICE) || 'News is refreshing, check back soon';
    if (sparkGroup === 'causes') return (spark && spark.CAUSES_NOTICE) || 'Writing prompts. Each one is a personal story, with a hopeful angle and a protest angle.';
    if (sparkGroup === 'mindset') return (spark && spark.MINDSET_NOTICE) || 'Writing prompts for growth, motivation, healing, and confidence.';
    return sparkPack.notice || (spark && spark.REFRESH_NOTICE) || 'Trending is refreshing, check back soon';
  }

  function tabDaily() {
    if (sparkGroup === 'news') return sparkPack.newsDaily || null;
    if (sparkGroup === 'trending') return sparkPack.daily || null;
    return null;
  }

  function paintSpark(pack) {
    if (pack) sparkPack = pack;
    var host = $('sh-spark');
    var spark = window.SparkCore;
    if (!host || !spark || !sparkPack) return;
    var lanes = sparkLanes();
    var topics = spark.topicsFor(sparkPack.items || [], lanes);
    if (sparkTopic && !topics.some(function (topic) { return topic.label === sparkTopic; })) {
      sparkTopic = '';
      sparkHeadline = '';
    }
    var headlines = spark.headlinesFor(sparkPack.items || [], lanes, sparkTopic);
    if (sparkHeadline && !headlines.some(function (row) { return row.label === sparkHeadline; })) sparkHeadline = '';
    host.textContent = '';
    var sectionLabel = document.createElement('h3');
    sectionLabel.className = 'sh-subhead';
    sectionLabel.textContent = 'Daily Spark';
    host.appendChild(sectionLabel);
    var groups = document.createElement('div');
    groups.className = 'sh-modes';
    groups.id = 'sh-spark-tabs';
    groups.setAttribute('role', 'group');
    groups.setAttribute('aria-label', 'Daily Spark');
    SPARK_GROUPS.forEach(function (group) {
      groups.appendChild(sparkChip(group.label, group.id === sparkGroup, function () {
        rememberAsk();
        if (sparkGroup === group.id) return;
        sparkGroup = group.id;
        sparkNews = '';
        sparkTopics = [];
        clearSparkChoice();
        paintSpark();
      }));
    });
    host.appendChild(groups);
    var banner = document.createElement('p');
    banner.className = 'sh-banner';
    banner.textContent = tabNotice(spark);
    host.appendChild(banner);
    var dailyItem = tabDaily();
    if (dailyItem && !spark.tragedy(sparkText(dailyItem))) {
      var dailyLabel = document.createElement('h3');
      dailyLabel.className = 'sh-subhead';
      dailyLabel.textContent = 'Today';
      host.appendChild(dailyLabel);
      var dailyBtn = document.createElement('button');
      dailyBtn.type = 'button';
      dailyBtn.className = 'spark-headline' + (sparkDailyOpen ? ' on' : '');
      dailyBtn.setAttribute('aria-expanded', sparkDailyOpen ? 'true' : 'false');
      dailyBtn.textContent = dailyItem.headline || dailyItem.title || 'Today';
      dailyBtn.addEventListener('click', function () {
        rememberAsk();
        var dailyId = dailyItem && dailyItem.id;
        var picked = sparkSeed && dailyId && sparkSeed.id === dailyId;
        if (picked) {
          sparkSeed = null;
          sparkAsk = { feel: '', story: '', keep: '' };
          sparkDailyOpen = false;
          paintSparkNote();
          paintSpark();
          return;
        }
        sparkDailyOpen = !sparkDailyOpen;
        paintSpark();
      });
      host.appendChild(dailyBtn);
      if (sparkDailyOpen) host.appendChild(sparkCard(dailyItem));
    }
    if (sparkGroup === 'news' && !sparkPack.newsNotice) {
      var desks = document.createElement('div');
      desks.className = 'sh-modes';
      desks.setAttribute('role', 'group');
      desks.setAttribute('aria-label', 'News desks');
      desks.appendChild(sparkChip('All news', !sparkNews, function () {
        rememberAsk();
        if (!sparkNews) return;
        sparkNews = '';
        sparkTopics = [];
        clearSparkChoice();
        paintSpark();
      }));
      spark.LANES.filter(function (lane) { return lane.id.indexOf('news-') === 0; }).forEach(function (lane) {
        desks.appendChild(sparkChip(lane.label.replace(/^News · /, ''), sparkNews === lane.id, function () {
          rememberAsk();
          if (sparkNews === lane.id) sparkNews = '';
          else sparkNews = lane.id;
          sparkTopics = [];
          clearSparkChoice();
          paintSpark();
        }));
      });
      host.appendChild(desks);
    }
    var topicLabel = document.createElement('h3');
    topicLabel.className = 'sh-subhead';
    topicLabel.textContent = (spark.BROWSE && spark.BROWSE.topics) || 'Topics';
    host.appendChild(topicLabel);
    var topicRow = document.createElement('div');
    topicRow.className = 'sh-modes';
    topicRow.setAttribute('role', 'group');
    topicRow.setAttribute('aria-label', 'Topics');
    if (!topics.length) {
      var emptyTopics = document.createElement('p');
      emptyTopics.className = 'sh-help';
      emptyTopics.textContent = (spark.BROWSE && spark.BROWSE.empty) || 'Nothing in this lane right now.';
      host.appendChild(emptyTopics);
    } else {
      topics.forEach(function (topic) {
        var topicOn = sparkTopics.indexOf(topic.label) !== -1 || sparkTopic === topic.label;
        topicRow.appendChild(sparkChip(topic.label, topicOn, function () {
          rememberAsk();
          var at = sparkTopics.indexOf(topic.label);
          if (at >= 0 || sparkTopic === topic.label) {
            if (at >= 0) sparkTopics.splice(at, 1);
            var was = topic.label;
            if (sparkTopic === topic.label) sparkTopic = sparkTopics[0] || '';
            sparkHeadline = '';
            if (sparkSeed && sparkSeed.topic === was) {
              sparkSeed = null;
              sparkAsk = { feel: '', story: '', keep: '' };
              paintSparkNote();
            }
          } else if (sparkTopics.length < 2) {
            sparkTopics.push(topic.label);
            sparkTopic = topic.label;
            sparkHeadline = '';
            if (sparkSeed && sparkSeed.topic && sparkTopics.indexOf(sparkSeed.topic) === -1) {
              sparkSeed = null;
              paintSparkNote();
            }
            clearOwnIdea();
          }
          paintSpark();
        }));
      });
      host.appendChild(topicRow);
    }
    if (!sparkTopic) {
      var pickTopic = document.createElement('p');
      pickTopic.className = 'sh-help';
      pickTopic.textContent = (spark.BROWSE && spark.BROWSE.pickTopic) || 'Pick a topic.';
      host.appendChild(pickTopic);
    } else {
      var headLabel = document.createElement('h3');
      headLabel.className = 'sh-subhead';
      headLabel.textContent = (spark.BROWSE && spark.BROWSE.headlines) || 'Headlines';
      host.appendChild(headLabel);
      var headRow = document.createElement('div');
      headRow.className = 'spark-headlines';
      headRow.setAttribute('role', 'group');
      headRow.setAttribute('aria-label', 'Headlines');
      headlines.forEach(function (row) {
        var button = document.createElement('button');
        button.type = 'button';
        button.className = 'spark-headline' + (sparkHeadline === row.label ? ' on' : '');
        button.setAttribute('aria-expanded', sparkHeadline === row.label ? 'true' : 'false');
        button.textContent = row.label;
        button.addEventListener('click', function () {
          rememberAsk();
          if (sparkHeadline === row.label) {
            var wasHead = row.label;
            sparkHeadline = '';
            if (sparkSeed && sparkSeed.headline === wasHead) {
              sparkSeed = null;
              sparkAsk = { feel: '', story: '', keep: '' };
              paintSparkNote();
            }
          } else {
            sparkHeadline = row.label;
            clearOwnIdea();
          }
          paintSpark();
        });
        headRow.appendChild(button);
      });
      host.appendChild(headRow);
      if (!sparkHeadline) {
        var pickHead = document.createElement('p');
        pickHead.className = 'sh-help';
        pickHead.textContent = (spark.BROWSE && spark.BROWSE.pickHeadline) || 'Pick a headline.';
        host.appendChild(pickHead);
      } else {
        var list = document.createElement('div');
        list.className = 'spark-list';
        spark.sparksFor(sparkPack.items || [], lanes, sparkTopic, sparkHeadline).forEach(function (item) {
          list.appendChild(sparkCard(item));
        });
        host.appendChild(list);
      }
    }
    if (sparkSeed && sparkSeed.angle) host.appendChild(sparkAskPanel(spark));
    if (window.SongHelperChips) window.SongHelperChips.foldAll();
  }

  function sparkAskPanel(spark) {
    var ask = (spark && spark.ASK) || {};
    var panel = document.createElement('div');
    panel.className = 'spark-ask';
    panel.id = 'sh-spark-ask';
    var lead = document.createElement('p');
    lead.textContent = ask.lead || 'You can start writing now, or answer a few questions first.';
    var optional = document.createElement('p');
    optional.className = 'sh-help';
    optional.textContent = ask.optional || 'These questions are optional. The more you put in, the more human the draft feels.';
    panel.appendChild(lead);
    panel.appendChild(optional);
    addAskField(panel, 'feel', ask.feel || 'How do you feel about this?', ask.feelHint || '');
    addAskField(panel, 'story', ask.story || 'Any personal experience with it?', ask.storyHint || '');
    addAskField(panel, 'keep', ask.keep || 'What do you want the song to hold onto?', ask.keepHint || '');
    panel.appendChild(sparkButton(ask.start || 'Start writing', startFromSpark));
    return panel;
  }

  function addAskField(parent, key, label, hint) {
    var field = document.createElement('label');
    field.className = 'sh-field';
    var span = document.createElement('span');
    span.textContent = label;
    var area = document.createElement('textarea');
    area.className = 'sh-area';
    area.rows = 2;
    area.setAttribute('data-spark-ask', key);
    if (hint) area.placeholder = hint;
    area.value = sparkAsk[key] || '';
    area.addEventListener('input', function () {
      sparkAsk[key] = askValue(area);
      if (sparkSeed) sparkSeed[key] = sparkAsk[key];
    });
    field.appendChild(span);
    field.appendChild(area);
    armStory(area);
    parent.appendChild(field);
  }

  async function loadSpark() {
    var spark = window.SparkCore;
    var pack = spark ? spark.pack() : null;
    try {
      var response = await fetch('/api/spark');
      if (response.ok) {
        var data = await response.json();
        if (data && data.items) pack = data;
        else if (spark && spark.withoutTrending) pack = spark.withoutTrending(pack);
      } else if (spark && spark.withoutTrending) {
        pack = spark.withoutTrending(pack);
      }
    } catch (err) {
      if (spark && spark.withoutTrending) pack = spark.withoutTrending(pack);
    }
    if (pack) paintSpark(pack);
  }

  function applySparkPrompt() {
    var raw = '';
    try { raw = sessionStorage.getItem('plaiground.sparkPrompt') || ''; } catch (err) { return; }
    if (!raw) return;
    var prompt = null;
    try { prompt = JSON.parse(raw); } catch (err) { return; }
    try { sessionStorage.removeItem('plaiground.sparkPrompt'); } catch (err) {}
    if (!prompt) return;
    if (prompt.lane && String(prompt.lane).indexOf('news-') === 0) {
      sparkGroup = 'news';
      sparkNews = prompt.lane;
    } else if (prompt.lane === 'causes' || prompt.lane === 'mindset' || prompt.lane === 'trending') {
      sparkGroup = prompt.lane;
      sparkNews = '';
    }
    chooseSpark({
      id: prompt.id || 'from-spark-page',
      title: prompt.title || '',
      detail: prompt.detail || prompt.answer || prompt.flip || prompt.title || '',
      flip: prompt.flip || '',
      lane: prompt.lane || '',
      topic: prompt.topic || '',
      headline: prompt.headline || '',
      sourceLabel: prompt.sourceLabel || '',
      sourceUrl: prompt.sourceUrl || '',
      feel: prompt.feel || '',
      story: prompt.story || '',
      keep: prompt.keep || '',
    }, prompt.which === 'flip' ? 'flip' : 'spark');
  }

  function storyPatch(patch) {
    try {
      var prev = JSON.parse(localStorage.getItem('plaiground.songHelper.story') || '{}') || {};
      Object.keys(patch || {}).forEach(function (key) { prev[key] = patch[key]; });
      localStorage.setItem('plaiground.songHelper.story', JSON.stringify(prev));
    } catch (err) {}
  }

  function pageError(message) {
    var el = $('sh-page-error');
    if (!el) return;
    el.textContent = message || '';
    el.hidden = !message;
  }

  function findPart(id) {
    var found = null;
    pageSections.forEach(function (row) { if (row.id === id) found = row; });
    return found;
  }

  function partNode(attr, id) {
    var host = $('sh-page-sections');
    if (!host) return null;
    var nodes = host.querySelectorAll('[' + attr + ']');
    var found = null;
    for (var i = 0; i < nodes.length; i += 1) {
      if (nodes[i].getAttribute(attr) === id) found = nodes[i];
    }
    return found;
  }

  function otherBody(id) {
    return pageSections.filter(function (row) { return row.id !== id; }).map(function (row) {
      return String(row.text || '');
    }).join('');
  }

  function adoptSections(rows) {
    var prior = {};
    var flow = window.SongFlow;
    pageSections.forEach(function (row) { prior[row.id] = row; });
    return (rows || []).map(function (row) {
      var old = prior[row.id] || {};
      var text = String(row.text == null ? (old.text || '') : row.text);
      var marks = flow && flow.normalizeMarks ? flow.normalizeMarks(old.text || '', old.marks || '') : '';
      if (text !== String(old.text || '') && flow && flow.retagMarks) marks = flow.retagMarks(old.text || '', marks, text);
      if (flow && flow.normalizeMarks) marks = flow.normalizeMarks(text, marks);
      return {
        id: String(row.id || ''),
        kind: String(row.kind || old.kind || 'verse'),
        label: String(row.label || old.label || 'Verse'),
        text: text,
        marks: marks,
        undo: old.undo || null,
        lastAngle: old.lastAngle || '',
        asked: Array.isArray(old.asked) ? old.asked.slice(0, 12) : [],
        question: old.question || '',
      };
    });
  }

  function freshSections(rows) {
    var flow = window.SongFlow;
    return (rows || []).map(function (row) {
      var text = String(row.text || '');
      return {
        id: String(row.id || ''),
        kind: String(row.kind || 'verse'),
        label: String(row.label || 'Verse'),
        text: text,
        marks: flow && flow.normalizeMarks ? flow.normalizeMarks(text, 'u') : '',
        undo: null,
        lastAngle: '',
        asked: [],
        question: '',
      };
    });
  }

  function partError(id, message) {
    var el = partNode('data-part-error', id);
    if (!el) {
      pageError(message);
      return;
    }
    el.textContent = message || '';
    el.hidden = !message;
  }

  function paintHumanMeter() {
    var flow = window.SongFlow;
    if (!flow || !flow.humanMeter || !flow.sectionBody) return;
    var meter = flow.humanMeter(flow.humanText ? flow.humanText(pageSections) : flow.sectionBody(pageSections));
    var total = flow.sectionTotal ? flow.sectionTotal(pageSections) : meter.count;
    var guide = (basedGuideOn && flow.basedGuide) ? flow.basedGuide(pageSections) : (flow.nextGuide ? flow.nextGuide(pageSections) : null);
    var host = $('sh-meter');
    if (host) {
      host.classList.toggle('is-full', meter.band === 'full');
      host.setAttribute('aria-valuenow', String(Math.min(meter.count, meter.max)));
      host.setAttribute('aria-valuetext', guide ? (meter.line + ' ' + guide.line) : meter.line);
    }
    var label = $('sh-meter-label');
    if (label) label.textContent = meter.label;
    var count = $('sh-meter-count');
    if (count) {
      count.textContent = meter.count + ' / ' + meter.max;
      count.classList.toggle('is-near', meter.count >= (flow.STORY_NEAR || 2700) || total >= (flow.STORY_NEAR || 2700));
    }
    var line = $('sh-meter-line');
    if (line) line.textContent = meter.line;
    var next = $('sh-meter-next');
    if (next && guide) {
      var shaped = recipeTip(partKey({ label: guide.section }));
      next.textContent = shaped || guide.line;
    }
    var note = $('sh-meter-note');
    if (note) note.textContent = meter.note;
    var fill = $('sh-meter-fill');
    if (fill) fill.style.width = Math.min(100, Math.round((Math.min(meter.count, meter.max) / meter.max) * 100)) + '%';
    if (window.SongHelperPage && window.SongHelperPage.lyricsOpen && window.SongHelperPage.lyricsOpen()) paintCleanLyrics();
    paintVersionSlot();
  }

  function paintCleanLyrics() {
    var ready = $('sh-page-ready');
    var clean = $('sh-page-clean');
    var note = $('sh-page-ready-note');
    var flow = window.SongFlow;
    if (!ready || !clean || !flow || !flow.cleanPageLyrics || !flow.sectionText) return;
    var joined = flow.sectionText(pageSections);
    var cleaned = flow.cleanPageLyrics(joined);
    clean.textContent = cleaned;
    var same = cleaned === joined.replace(/\r\n/g, '\n').replace(/^\n+|\n+$/g, '');
    if (note) {
      note.textContent = same
        ? 'Your lyrics are ready. Nothing was rewritten.'
        : 'Your lyrics, with extra blank lines folded up. Every word is still yours.';
    }
  }

  function persistPage() {
    storyPatch({
      page: {
        sections: pageSections.map(function (row) {
          return {
            id: row.id,
            kind: row.kind,
            label: row.label,
            text: row.text,
            marks: row.marks || '',
            undo: row.undo ? { text: row.undo.text || '', marks: row.undo.marks || '' } : null,
            lastAngle: row.lastAngle || '',
            asked: (row.asked || []).slice(0, 12),
            question: row.question || '',
          };
        }),
        lyrics: !!(window.SongHelperPage && window.SongHelperPage.lyricsOpen && window.SongHelperPage.lyricsOpen()),
        open: !!storyBox,
        recipe: recipeRecord(),
      },
    });
  }

  function syncPartCount(id) {
    var row = findPart(id);
    var count = partNode('data-count', id);
    if (count && row) {
      var full = String(row.text || '').length;
      var owned = window.SongFlow && window.SongFlow.ownedLength ? window.SongFlow.ownedLength(row) : full;
      count.textContent = owned === full
        ? (full + ' characters')
        : (full + ' characters. ' + owned + ' count toward the meter.');
    }
  }

  function bindPartInput(area, id) {
    var flow = window.SongFlow;
    function nextValue(start, end, insert) {
      return area.value.slice(0, start) + String(insert == null ? '' : insert) + area.value.slice(end);
    }
    function reject(message) {
      var caret = area.selectionStart;
      var row = findPart(id);
      var keep = row ? row.text : '';
      area.value = keep;
      try {
        var at = Math.min(typeof caret === 'number' ? caret : keep.length, keep.length);
        area.setSelectionRange(at, at);
      } catch (err) {}
      pageError(message || (flow && flow.TOO_LONG) || '');
    }
    area.addEventListener('beforeinput', function (event) {
      if (!flow || !flow.proposeSectionText) return;
      var type = event.inputType || '';
      if (type === 'insertFromPaste' || type.indexOf('insert') !== 0) return;
      var data = event.data;
      if (data == null && type === 'insertLineBreak') data = '\n';
      if (data == null) return;
      var verdict = flow.proposeSectionText(pageSections, id, nextValue(area.selectionStart, area.selectionEnd, data));
      if (!verdict.ok) {
        event.preventDefault();
        pageError(verdict.message);
      }
    });
    area.addEventListener('paste', function (event) {
      if (!flow || !flow.proposeSectionText) return;
      var text = event.clipboardData ? event.clipboardData.getData('text') : '';
      var parsed = flow.splitLyrics ? flow.splitLyrics(text) : null;
      if (parsed && parsed.length >= 2) {
        event.preventDefault();
        if (flow.sectionTotal(parsed) > storyMax()) {
          pageError(flow.TOO_LONG || '');
          return;
        }
        pageSections = freshSections(parsed);
        renderSections();
        pageError('');
        paintHumanMeter();
        persistPage();
        return;
      }
      var verdict = flow.proposeSectionText(pageSections, id, nextValue(area.selectionStart, area.selectionEnd, text));
      if (!verdict.ok) {
        event.preventDefault();
        pageError(verdict.message);
      }
    });
    area.addEventListener('input', function () {
      if (!flow || !flow.proposeSectionText) return;
      var verdict = flow.proposeSectionText(pageSections, id, area.value);
      if (!verdict.ok) {
        reject(verdict.message);
        return;
      }
      pageSections = adoptSections(verdict.sections);
      pageError('');
      partError(id, '');
      syncPartCount(id);
      paintHumanMeter();
      persistPage();
      noteArtistSections();
    });
  }

  function fillAskPanel(panel, id, question, notice) {
    panel.hidden = false;
    panel.textContent = '';
    var q = document.createElement('p');
    q.className = 'sh-q';
    q.textContent = question || '';
    var note = document.createElement('p');
    note.className = 'sh-help';
    note.textContent = notice || 'Answer in your own words. Adding it counts toward the meter.';
    var field = document.createElement('label');
    field.className = 'sh-field';
    var span = document.createElement('span');
    span.textContent = 'Your answer';
    var answer = document.createElement('textarea');
    answer.className = 'sh-area';
    answer.rows = 4;
    answer.placeholder = 'Your words. They get added to this part when you tap the button.';
    field.appendChild(span);
    field.appendChild(answer);
    var actions = document.createElement('div');
    actions.className = 'sh-side-actions';
    var add = document.createElement('button');
    add.type = 'button';
    add.className = 'btn btn-purple btn-md';
    add.textContent = 'Add this to this part';
    add.addEventListener('click', function () { appendAnswer(id, answer); });
    actions.appendChild(add);
    panel.appendChild(q);
    panel.appendChild(note);
    panel.appendChild(field);
    panel.appendChild(actions);
  }

  function renderSections() {
    var host = $('sh-page-sections');
    if (!host) return;
    host.textContent = '';
    pageSections.forEach(function (row) {
      var article = document.createElement('article');
      article.className = 'sh-part';
      article.setAttribute('data-id', row.id);
      var head = document.createElement('div');
      head.className = 'sh-part-head';
      var title = document.createElement('h3');
      title.textContent = row.label;
      var ai = document.createElement('p');
      ai.className = 'sh-ai-label';
      ai.setAttribute('data-ai', row.id);
      ai.textContent = 'AI-assisted';
      ai.hidden = String(row.marks || '').indexOf('a') === -1;
      head.appendChild(title);
      head.appendChild(ai);
      var area = document.createElement('textarea');
      area.className = 'sh-area sh-part-box';
      area.rows = 5;
      area.setAttribute('data-part-text', row.id);
      area.setAttribute('aria-label', row.label);
      area.value = row.text || '';
      area.placeholder = 'Write ' + row.label + ' in your own words.';
      var count = document.createElement('p');
      count.className = 'sh-help sh-part-count';
      count.setAttribute('data-count', row.id);
      count.textContent = String(area.value.length) + ' characters';
      var toggles = document.createElement('div');
      toggles.className = 'sh-edit-toggles';
      toggles.setAttribute('role', 'group');
      toggles.setAttribute('aria-label', 'Edits for ' + row.label);
      [
        ['Extend', function (button) { rewriteSection(row.id, 'extend', button); }],
        ['Shorten', function (button) { rewriteSection(row.id, 'shorten', button); }],
        ['Remove', function () { removePart(row.id); }],
        ['Add section', function () { addPartAfter(row.id); }],
        ['Rhymify', function (button) { rewriteSection(row.id, 'rhymify', button); }],
      ].forEach(function (item) {
        var button = document.createElement('button');
        button.type = 'button';
        button.className = 'btn btn-ghost btn-md sh-toggle';
        button.textContent = item[0];
        button.addEventListener('click', function () { item[1](button); });
        toggles.appendChild(button);
      });
      var undo = document.createElement('button');
      undo.type = 'button';
      undo.className = 'btn btn-ghost btn-md sh-undo';
      undo.textContent = 'Undo';
      undo.hidden = !row.undo;
      undo.setAttribute('data-undo', row.id);
      undo.addEventListener('click', function () { undoPart(row.id); });
      var actions = document.createElement('div');
      actions.className = 'sh-side-actions';
      var askBtn = document.createElement('button');
      askBtn.type = 'button';
      askBtn.className = 'btn btn-purple btn-md';
      askBtn.textContent = 'Ask me a question';
      askBtn.addEventListener('click', function () { askSection(row.id, askBtn); });
      var suggestBtn = document.createElement('button');
      suggestBtn.type = 'button';
      suggestBtn.className = 'btn btn-ghost btn-md';
      suggestBtn.textContent = 'Give me a suggestion';
      suggestBtn.addEventListener('click', function () { suggestSection(row.id, suggestBtn); });
      actions.appendChild(askBtn);
      actions.appendChild(suggestBtn);
      var askPanel = document.createElement('div');
      askPanel.className = 'sh-part-ask';
      askPanel.hidden = !row.question;
      askPanel.setAttribute('data-ask', row.id);
      var suggestPanel = document.createElement('div');
      suggestPanel.className = 'sh-part-suggest';
      suggestPanel.hidden = true;
      suggestPanel.setAttribute('data-suggest', row.id);
      var rewritePanel = document.createElement('div');
      rewritePanel.className = 'sh-rewrite';
      rewritePanel.hidden = true;
      rewritePanel.setAttribute('data-rewrite', row.id);
      var err = document.createElement('p');
      err.className = 'sh-form-error';
      err.setAttribute('role', 'alert');
      err.hidden = true;
      err.setAttribute('data-part-error', row.id);
      article.appendChild(head);
      var partTip = recipeTip(partKey(row));
      if (beatChoice && (row.id === 'verse-2' || row.id === 'bridge')) {
        partTip = beatNote() + (partTip ? ' ' + partTip : '');
      }
      if (partTip) {
        var tip = document.createElement('p');
        tip.className = 'sh-help sh-recipe-tip';
        tip.textContent = partTip;
        article.appendChild(tip);
      }
      article.appendChild(area);
      article.appendChild(count);
      article.appendChild(toggles);
      article.appendChild(undo);
      article.appendChild(actions);
      article.appendChild(askPanel);
      article.appendChild(suggestPanel);
      article.appendChild(rewritePanel);
      var voice = document.createElement('div');
      voice.className = 'sh-voice';
      voice.setAttribute('data-voice', row.id);
      voice.hidden = true;
      article.appendChild(voice);
      article.appendChild(err);
      mountPartScene(article, row, host);
      host.appendChild(article);
      bindPartInput(area, row.id);
      syncPartCount(row.id);
      if (row.question) fillAskPanel(askPanel, row.id, row.question, 'Answer in your own words. Adding it counts toward the meter.');
    });
    noteArtistSections();
  }

  function noteArtistSections() {
    try {
      window.dispatchEvent(new CustomEvent('plaiground-sections', { detail: pageSections }));
    } catch (err) {}
  }

  var PAGE_HELP = 'Each part has its own box. Verse 1, the hook, Verse 2, and the bridge start you off. Add a verse or an outro if you need one. Nothing is filled in until you tap Use this. Extend, Shorten, and Rhymify sit beside your words. Your words stay until you tap Accept or Edit.';
  var BASED_HELP = 'Each part has its own box. This song starts with the recipe, then the Hook, Verse 1, Verse 2, and the Bridge. Done is the last step. Nothing is filled in until you tap Use this. Your words stay until you tap Accept or Edit.';

  function paintBasedPath() {
    var path = $('sh-based-path');
    var help = $('sh-page-help');
    var writing = !!(basedGuideOn && basedVibe && basedVibe.ok);
    if (help) help.textContent = writing ? BASED_HELP : PAGE_HELP;
    if (!path) return;
    if (!writing) {
      path.hidden = true;
      path.textContent = '';
      return;
    }
    path.hidden = false;
    path.textContent = basedVibe.note + ' Style prompt: ' + basedVibe.prompt;
  }

  function paintBasedResult(result) {
    var box = $('sh-based-result');
    var list = $('sh-based-feel');
    var prompt = $('sh-based-prompt');
    var note = $('sh-based-note');
    var err = $('sh-based-error');
    if (!result || !result.ok) {
      basedVibe = null;
      if (box) box.hidden = true;
      if (err) {
        err.hidden = false;
        err.textContent = (result && result.message) || 'Type a song title and an artist.';
      }
      return;
    }
    basedVibe = result;
    if (err) {
      err.hidden = true;
      err.textContent = '';
    }
    if (note) note.textContent = result.note;
    if (prompt) prompt.textContent = result.prompt;
    if (list) {
      list.textContent = '';
      [
        ['Tempo', result.tempo],
        ['Mood', result.mood],
        ['Groove', result.groove],
        ['Structure', result.structure],
        ['Vocal energy', result.vocalEnergy],
        ['Themes', result.themes],
        ['Rhyme density', result.rhymeDensity],
      ].forEach(function (pair) {
        if (!pair[1]) return;
        var li = document.createElement('li');
        li.textContent = pair[0] + ': ' + pair[1];
        list.appendChild(li);
      });
    }
    if (box) box.hidden = false;
  }

  function generatedLeak(result, query) {
    var flow = window.SongFlow;
    if (!flow || !flow.nameLeak || !result) return false;
    return flow.nameLeak({
      tempo: result.tempo,
      mood: result.mood,
      groove: result.groove,
      structure: result.structure,
      vocalEnergy: result.vocalEnergy,
      themes: result.themes,
      rhymeDensity: result.rhymeDensity,
      prompt: result.prompt,
      note: '',
    }, query);
  }

  function describeBased() {
    var flow = window.SongFlow;
    var title = askValue($('sh-based-title'));
    var artist = askValue($('sh-based-artist'));
    if (!flow || !flow.basedOnSong) return;
    var result = flow.basedOnSong(title, artist);
    if (result && result.ok && (generatedLeak(result, title) || generatedLeak(result, artist) || generatedLeak(result, title + ' ' + artist))) {
      result = { ok: false, message: 'That description did not stay original. Try a different title.' };
    }
    paintBasedResult(result);
  }

  function startBasedWrite() {
    var flow = window.SongFlow;
    if (!basedVibe || !basedVibe.ok || !flow || !flow.basedSections) return;
    basedGuideOn = true;
    basedOn = true;
    branch = '';
    var empty = !pageSections.some(function (row) { return String(row.text || '').trim(); });
    if (empty) pageSections = freshSections(flow.basedSections());
    storyBox = true;
    pageError('');
    renderSections();
    paintBranch();
    paintHumanMeter();
    persistPage();
    var page = recipeState.done ? $('sh-page') : $('sh-recipe');
    if (page && page.scrollIntoView) {
      try { page.scrollIntoView({ block: 'nearest' }); } catch (err) {}
    }
  }

  function bootWriteFirst() {
    var host = $('sh-page-sections');
    var lyricsBtn = $('sh-page-lyrics');
    var pageBtn = $('sh-choice-page');
    var addVerse = $('sh-add-verse');
    var addOutro = $('sh-add-outro');
    var flow = window.SongFlow;
    if (!host || !flow || !flow.blankSections) return;
    pageSections = flow.blankSections();
    var saved = {};
    try {
      saved = (JSON.parse(localStorage.getItem('plaiground.songHelper.story') || '{}') || {}).page || {};
    } catch (err) { saved = {}; }
    if (Array.isArray(saved.sections) && saved.sections.length) {
      var restored = saved.sections.map(function (row) {
        return {
          id: String(row && row.id || '').replace(/[^a-z0-9-]/gi, '').slice(0, 24),
          kind: String(row && row.kind || 'verse'),
          label: String(row && row.label || 'Verse').replace(/\s+/g, ' ').trim().slice(0, 40),
          text: String(row && row.text || ''),
          marks: String(row && row.marks || ''),
          undo: row && row.undo && typeof row.undo === 'object' ? {
            text: String(row.undo.text || ''),
            marks: String(row.undo.marks || ''),
          } : null,
          lastAngle: String(row && row.lastAngle || '').replace(/[^a-z]/g, '').slice(0, 16),
          asked: Array.isArray(row && row.asked) ? row.asked.map(function (item) { return String(item || ''); }).filter(Boolean).slice(0, 12) : [],
          question: String(row && row.question || ''),
        };
      }).filter(function (row) { return row.id && row.label; });
      restored.forEach(function (row) {
        if (flow.normalizeMarks) row.marks = flow.normalizeMarks(row.text, row.marks);
        if (row.undo && flow.normalizeMarks) row.undo.marks = flow.normalizeMarks(row.undo.text, row.undo.marks);
      });
      if (flow.sectionTotal(restored) > storyMax()) pageError(flow.TOO_LONG || '');
      else if (restored.length) pageSections = restored;
    } else if (saved.text) {
      var legacy = String(saved.text);
      if (legacy.length > storyMax()) pageError(flow.TOO_LONG || '');
      else if (legacy) pageSections[0].text = legacy;
    }
    renderSections();
    paintHumanMeter();
    var anyText = pageSections.some(function (row) { return String(row.text || '').trim(); });
    if (saved.open || saved.lyrics || anyText) setStoryBox(true, { keep: true, quiet: true });
    if (pageBtn) bindPress(pageBtn, function () { setStoryBox(true); });
    if (addVerse) {
      addVerse.addEventListener('click', function () {
        pageSections = adoptSections(flow.addSection(pageSections, 'verse'));
        renderSections();
        persistPage();
        var last = host.lastElementChild;
        if (last && last.scrollIntoView) {
          try { last.scrollIntoView({ block: 'nearest' }); } catch (err) {}
        }
      });
    }
    if (addOutro) {
      addOutro.addEventListener('click', function () {
        var before = pageSections.length;
        pageSections = adoptSections(flow.addSection(pageSections, 'outro'));
        renderSections();
        persistPage();
        if (pageSections.length === before) pageError('An outro is already on the page.');
        else pageError('');
      });
    }
    if (lyricsBtn) lyricsBtn.addEventListener('click', function () { openLyricsPath(); });
    var acceptFormat = $('sh-format-accept');
    var keepFormat = $('sh-format-keep');
    var polishFormat = $('sh-format-polish');
    if (acceptFormat) acceptFormat.addEventListener('click', function () { acceptFormatStructure(); });
    if (keepFormat) keepFormat.addEventListener('click', function () { keepPastedLyrics(); });
    if (polishFormat) polishFormat.addEventListener('click', function () { polishFormatLabels(polishFormat); });
    if (saved.lyrics && anyText && window.SongHelperPage && window.SongHelperPage.openFinishedLyrics) finishLyrics();
  }

  function addPartAfter(id) {
    var flow = window.SongFlow;
    if (!flow || !flow.insertSection) return;
    pageSections = adoptSections(flow.insertSection(pageSections, id));
    pageError('');
    renderSections();
    paintHumanMeter();
    persistPage();
  }

  function paintPartChrome(id) {
    var row = findPart(id);
    if (!row) return;
    var ai = partNode('data-ai', id);
    if (ai) ai.hidden = String(row.marks || '').indexOf('a') === -1;
    var undo = partNode('data-undo', id);
    if (undo) undo.hidden = !row.undo;
    syncPartCount(id);
    var area = partNode('data-part-text', id);
    if (area && area.value !== row.text) area.value = row.text;
  }

  function commitPreview(id, nextText, kind, edited) {
    var flow = window.SongFlow;
    var row = findPart(id);
    if (!flow || !flow.proposeSectionText || !flow.previewMarks || !row) return;
    var before = String(row.text || '');
    var beforeMarks = flow.normalizeMarks(before, row.marks || '');
    var verdict = flow.proposeSectionText(pageSections, id, nextText);
    if (!verdict.ok) {
      pageError(verdict.message || flow.TOO_LONG || '');
      return;
    }
    row.text = String(nextText || '');
    row.marks = flow.previewMarks(kind, before, beforeMarks, row.text, !!edited);
    row.undo = { text: before, marks: beforeMarks };
    pageError('');
    partError(id, '');
    var panel = partNode('data-rewrite', id);
    if (panel) {
      panel.hidden = true;
      panel.textContent = '';
    }
    paintPartChrome(id);
    paintHumanMeter();
    persistPage();
  }

  function undoPart(id) {
    var flow = window.SongFlow;
    var row = findPart(id);
    if (!row || !row.undo) return;
    var next = String(row.undo.text || '');
    var marks = flow && flow.normalizeMarks ? flow.normalizeMarks(next, row.undo.marks || '') : '';
    var verdict = flow.proposeSectionText(pageSections, id, next);
    if (!verdict.ok) {
      pageError(verdict.message || flow.TOO_LONG || '');
      return;
    }
    row.text = next;
    row.marks = marks;
    row.undo = null;
    pageError('');
    paintPartChrome(id);
    paintHumanMeter();
    persistPage();
  }

  function showRewrite(id, kind, nextText, notice) {
    var row = findPart(id);
    var panel = partNode('data-rewrite', id);
    if (!row || !panel) return;
    var offered = String(nextText || '');
    if (!offered || offered === String(row.text || '')) {
      partError(id, kind === 'shorten'
        ? 'This part is already short. Your words stayed.'
        : 'Nothing new to show. Your words stayed.');
      return;
    }
    panel.hidden = false;
    panel.textContent = '';
    var grid = document.createElement('div');
    grid.className = 'sh-preview-grid';
    var mineWrap = document.createElement('div');
    var mineLabel = document.createElement('p');
    mineLabel.className = 'sh-help';
    mineLabel.textContent = 'Yours';
    var mine = document.createElement('pre');
    mine.className = 'sh-preview-mine';
    mine.textContent = row.text || '';
    mineWrap.appendChild(mineLabel);
    mineWrap.appendChild(mine);
    var altWrap = document.createElement('div');
    var altLabel = document.createElement('p');
    altLabel.className = 'sh-ai-label';
    altLabel.textContent = 'AI-assisted';
    var edit = document.createElement('textarea');
    edit.className = 'sh-area sh-preview-edit';
    edit.rows = 5;
    edit.value = offered;
    edit.setAttribute('aria-label', 'AI-assisted ' + (row.label || 'part'));
    altWrap.appendChild(altLabel);
    altWrap.appendChild(edit);
    grid.appendChild(mineWrap);
    grid.appendChild(altWrap);
    var note = document.createElement('p');
    note.className = 'sh-help';
    note.textContent = notice || 'Nothing changes until you tap Accept. Keep mine leaves your words. Edit counts toward the meter.';
    var actions = document.createElement('div');
    actions.className = 'sh-side-actions';
    var accept = document.createElement('button');
    accept.type = 'button';
    accept.className = 'btn btn-purple btn-md';
    accept.textContent = 'Accept';
    var editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn btn-ghost btn-md';
    editBtn.textContent = 'Edit';
    var keep = document.createElement('button');
    keep.type = 'button';
    keep.className = 'btn btn-ghost btn-md';
    keep.textContent = 'Keep mine';
    var baseline = offered;
    accept.addEventListener('click', function () {
      commitPreview(id, edit.value, kind, edit.value !== baseline);
    });
    editBtn.addEventListener('click', function () {
      commitPreview(id, edit.value, kind, true);
    });
    keep.addEventListener('click', function () {
      panel.hidden = true;
      panel.textContent = '';
      var area = partNode('data-part-text', id);
      var current = findPart(id);
      if (area && current && area.value !== current.text) area.value = current.text;
    });
    actions.appendChild(accept);
    actions.appendChild(editBtn);
    actions.appendChild(keep);
    panel.appendChild(grid);
    panel.appendChild(note);
    panel.appendChild(actions);
    if (panel.scrollIntoView) {
      try { panel.scrollIntoView({ block: 'nearest' }); } catch (err) {}
    }
  }

  function localRewrite(kind, label, text) {
    var core = window.SongHelperCore;
    if (!core) return text;
    if (kind === 'shorten' && core.shortenFallback) return core.shortenFallback(text);
    if (kind === 'rhymify' && core.rhymifyFallback) return core.rhymifyFallback(label, text);
    if (core.extendFallback) return core.extendFallback(label, text);
    return text;
  }

  function rewriteSection(id, kind, button) {
    var row = findPart(id);
    if (!row) return;
    var text = String(row.text || '');
    if (!text.trim()) {
      partError(id, 'Write a little in this part first.');
      return;
    }
    partError(id, '');
    pageError('');
    var before = text;
    var fallback = localRewrite(kind, row.label, text);
    if (button) button.disabled = true;
    fetch('/api/song-helper', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: kind,
        section: row.label,
        text: text,
        others: otherBody(id),
      }),
    }).then(function (response) {
      return response.json().then(function (data) { return { ok: response.ok, data: data }; }).catch(function () { return { ok: false, data: null }; });
    }).then(function (result) {
      var current = findPart(id);
      if (!current || current.text !== before) return;
      var data = result && result.data;
      var next = data && data.text ? String(data.text) : '';
      var notice = data && data.notice ? String(data.notice) : '';
      if (!next || !result || !result.ok) {
        next = fallback;
        notice = notice || 'Nothing changes until you tap Accept. Keep mine leaves your words.';
      }
      var area = partNode('data-part-text', id);
      if (area && area.value !== before) return;
      showRewrite(id, kind, next, notice);
    }).catch(function () {
      var current = findPart(id);
      if (!current || current.text !== before) return;
      showRewrite(id, kind, fallback, 'Nothing changes until you tap Accept. Keep mine leaves your words.');
    }).then(function () {
      if (button) button.disabled = false;
    });
  }

  function removePart(id) {
    var flow = window.SongFlow;
    if (!flow || !flow.removeSection) return;
    var verdict = flow.removeSection(pageSections, id);
    if (!verdict.ok) {
      partError(id, verdict.message || '');
      return;
    }
    pageSections = adoptSections(verdict.sections);
    pageError('');
    renderSections();
    paintHumanMeter();
    persistPage();
  }

  function askSection(id, button) {
    var row = findPart(id);
    var core = window.SongHelperCore;
    if (!row) return;
    var text = String(row.text || '');
    var others = otherBody(id);
    if (!text.trim() && !others.trim()) {
      partError(id, 'Write a little in this part first. Then I can ask about what you wrote.');
      return;
    }
    partError(id, '');
    pageError('');
    var state = { lastAngle: row.lastAngle || '', asked: (row.asked || []).slice(0, 12) };
    var context = [text.trim(), others.trim()].filter(Boolean).join('\n');
    var plan = core && core.askPlan ? core.askPlan(context, state) : { angle: 'feeling', question: 'How do you feel about this?' };
    var fallback = core && core.sectionQuestion ? core.sectionQuestion(row.label, plan.angle, context) : plan.question;
    if (button) button.disabled = true;
    fetch('/api/song-helper', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'ask',
        section: row.label,
        text: text,
        others: others,
        lastAngle: state.lastAngle,
        asked: state.asked,
      }),
    }).then(function (response) {
      return response.json().then(function (data) { return { ok: response.ok, data: data }; }).catch(function () { return { ok: false, data: null }; });
    }).then(function (result) {
      var data = result && result.data;
      var question = data && data.question ? String(data.question) : '';
      var angle = data && data.angle ? String(data.angle) : plan.angle;
      var notice = data && data.notice ? String(data.notice) : '';
      if (!question || !result || !result.ok) {
        question = fallback;
        angle = plan.angle;
        notice = notice || 'This question comes from what you wrote. The writer did not answer, so this is a backup question.';
      }
      if (angle && angle === row.lastAngle && core && core.askPlan && core.sectionQuestion) {
        var fresh = core.askPlan(context, state);
        question = core.sectionQuestion(row.label, fresh.angle, context);
        angle = fresh.angle;
      }
      showPartQuestion(id, question, notice, angle);
    }).catch(function () {
      showPartQuestion(id, fallback, 'This question comes from what you wrote. The writer did not answer, so this is a backup question.', plan.angle);
    }).then(function () {
      if (button) button.disabled = false;
    });
  }

  function showPartQuestion(id, question, notice, angle) {
    var row = findPart(id);
    var text = String(question || '').trim();
    if (row) {
      if (text && (row.asked || []).indexOf(text) === -1) row.asked = (row.asked || []).concat([text]).slice(-12);
      row.lastAngle = angle || '';
      row.question = text;
    }
    var panel = partNode('data-ask', id);
    if (panel) fillAskPanel(panel, id, text, notice);
    persistPage();
    if (panel && panel.scrollIntoView) {
      try { panel.scrollIntoView({ block: 'nearest' }); } catch (err) {}
    }
  }

  function appendAnswer(id, answer) {
    var flow = window.SongFlow;
    var row = findPart(id);
    if (!flow || !flow.applySuggestion || !row || !answer) return;
    if (!String(answer.value || '').trim()) {
      partError(id, flow.ANSWER_EMPTY || 'Write an answer first. It stays out of the song until you add it.');
      return;
    }
    var verdict = flow.applySuggestion(pageSections, id, answer.value);
    if (!verdict.ok) {
      pageError(verdict.message || (flow.TOO_LONG || ''));
      return;
    }
    pageSections = adoptSections(verdict.sections);
    answer.value = '';
    pageError('');
    partError(id, '');
    var area = partNode('data-part-text', id);
    var next = findPart(id);
    if (area && next) area.value = next.text;
    syncPartCount(id);
    paintHumanMeter();
    persistPage();
  }

  function suggestSection(id, button) {
    var row = findPart(id);
    var core = window.SongHelperCore;
    if (!row) return;
    var text = String(row.text || '');
    var others = otherBody(id);
    if (!text.trim() && !others.trim()) {
      partError(id, 'Write a little in this part first. Then I can offer a line.');
      return;
    }
    partError(id, '');
    pageError('');
    var before = text;
    var fallback = core && core.suggestFallback ? core.suggestFallback(row.label, text, others) : [];
    if (button) button.disabled = true;
    fetch('/api/song-helper', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'suggest',
        section: row.label,
        text: text,
        others: others,
      }),
    }).then(function (response) {
      return response.json().then(function (data) { return { ok: response.ok, data: data }; }).catch(function () { return { ok: false, data: null }; });
    }).then(function (result) {
      var data = result && result.data;
      var options = data && Array.isArray(data.options) ? data.options : [];
      var notice = data && data.notice ? String(data.notice) : '';
      if (!options.length || !result || !result.ok) {
        options = fallback;
        notice = notice || 'These are backup lines from what you wrote. Nothing is added until you tap Use this.';
      }
      var current = findPart(id);
      if (current && current.text !== before) return;
      showSuggestions(id, options, notice);
    }).catch(function () {
      showSuggestions(id, fallback, 'These are backup lines from what you wrote. Nothing is added until you tap Use this.');
    }).then(function () {
      if (button) button.disabled = false;
    });
  }

  function showSuggestions(id, options, notice) {
    var panel = partNode('data-suggest', id);
    if (!panel) return;
    panel.hidden = false;
    panel.textContent = '';
    var note = document.createElement('p');
    note.className = 'sh-help';
    note.textContent = 'These are options. Nothing is added until you tap Use this. You can edit a line first, or skip it.';
    if (notice) {
      var extra = document.createElement('p');
      extra.className = 'sh-help';
      extra.textContent = notice;
      panel.appendChild(extra);
    }
    panel.appendChild(note);
    (options || []).forEach(function (line) {
      var wrap = document.createElement('div');
      wrap.className = 'sh-suggest-option';
      var edit = document.createElement('textarea');
      edit.className = 'sh-area sh-suggest-edit';
      edit.rows = 2;
      edit.value = String(line || '');
      var actions = document.createElement('div');
      actions.className = 'sh-side-actions';
      var use = document.createElement('button');
      use.type = 'button';
      use.className = 'btn btn-purple btn-md';
      use.textContent = 'Use this';
      use.addEventListener('click', function () { useSuggestion(id, edit.value); });
      var skip = document.createElement('button');
      skip.type = 'button';
      skip.className = 'btn btn-ghost btn-md';
      skip.textContent = 'Skip';
      skip.addEventListener('click', function () { wrap.remove(); });
      actions.appendChild(use);
      actions.appendChild(skip);
      wrap.appendChild(edit);
      wrap.appendChild(actions);
      panel.appendChild(wrap);
    });
  }

  function useSuggestion(id, line) {
    var flow = window.SongFlow;
    if (!flow || !flow.applySuggestion) return;
    var verdict = flow.applySuggestion(pageSections, id, line);
    if (!verdict.ok) {
      pageError(verdict.message || (flow.TOO_LONG || ''));
      return;
    }
    pageSections = adoptSections(verdict.sections);
    pageError('');
    partError(id, '');
    var area = partNode('data-part-text', id);
    var next = findPart(id);
    if (area && next) area.value = next.text;
    syncPartCount(id);
    paintHumanMeter();
    persistPage();
  }

  function lyricsSource() {
    var filled = pageSections.filter(function (row) { return String(row.text || '').trim(); });
    if (!filled.length) return '';
    if (filled.length === 1) return String(filled[0].text || '');
    return filled.map(function (row) { return String(row.text || '').trim(); }).join('\n\n');
  }

  function hideFormat() {
    var panel = $('sh-format');
    if (panel) panel.hidden = true;
  }

  function renderFormat() {
    var flow = window.SongFlow;
    var panel = $('sh-format');
    var notes = $('sh-format-notes');
    var host = $('sh-format-parts');
    if (!panel || !host || !formatState) return;
    panel.hidden = false;
    if (notes) {
      notes.textContent = '';
      (formatState.notes || []).forEach(function (line) {
        var p = document.createElement('p');
        p.className = 'sh-help sh-format-note';
        p.textContent = line;
        notes.appendChild(p);
      });
    }
    host.textContent = '';
    var choices = [
      ['verse', 'Verse'],
      ['hook', 'Hook'],
      ['prechorus', 'Pre-chorus'],
      ['bridge', 'Bridge'],
      ['outro', 'Outro'],
    ];
    (formatState.sections || []).forEach(function (row, index) {
      var card = document.createElement('article');
      card.className = 'sh-format-part';
      card.setAttribute('data-format-id', row.id);
      var label = document.createElement('label');
      label.className = 'sh-field';
      var span = document.createElement('span');
      span.textContent = 'Label';
      var select = document.createElement('select');
      select.setAttribute('aria-label', 'Label for part ' + (index + 1));
      choices.forEach(function (choice) {
        var option = document.createElement('option');
        option.value = choice[0];
        option.textContent = choice[1];
        if (choice[0] === row.kind) option.selected = true;
        select.appendChild(option);
      });
      select.addEventListener('change', function () {
        formatState.sections = flow.relabelFormat(formatState.sections, row.id, select.value);
        renderFormat();
      });
      label.appendChild(span);
      label.appendChild(select);
      var body = document.createElement('pre');
      body.textContent = row.text || '';
      var moves = document.createElement('div');
      moves.className = 'sh-format-moves';
      function small(text, fn) {
        var button = document.createElement('button');
        button.type = 'button';
        button.className = 'btn btn-ghost btn-md';
        button.textContent = text;
        button.addEventListener('click', fn);
        moves.appendChild(button);
      }
      small('Move up', function () {
        formatState.sections = flow.moveFormat(formatState.sections, row.id, -1);
        renderFormat();
      });
      small('Move down', function () {
        formatState.sections = flow.moveFormat(formatState.sections, row.id, 1);
        renderFormat();
      });
      small('Merge with next', function () {
        var verdict = flow.mergeFormat(formatState.sections, row.id);
        if (!verdict.ok) {
          pageError(verdict.message || '');
          return;
        }
        pageError('');
        formatState.sections = verdict.sections;
        renderFormat();
      });
      card.appendChild(label);
      card.appendChild(body);
      card.appendChild(moves);
      host.appendChild(card);
    });
  }

  function openLyricsPath() {
    var flow = window.SongFlow;
    if (!flow || !flow.formatSong) return;
    var text = lyricsSource();
    if (!text.trim()) {
      pageError('Paste your lyrics into the parts first.');
      return;
    }
    if (text.length > storyMax()) {
      pageError(flow.TOO_LONG || '');
      return;
    }
    var proposal = flow.formatSong(text);
    if (!flow.sameWords(text, proposal.sections)) {
      pageError('Those labels would change your words, so they stayed as you pasted them.');
      return;
    }
    formatState = { original: text, sections: proposal.sections, notes: proposal.notes || [] };
    pageError('');
    renderFormat();
    var panel = $('sh-format');
    if (panel && panel.scrollIntoView) {
      try { panel.scrollIntoView({ block: 'nearest' }); } catch (err) {}
    }
  }

  function acceptFormatStructure() {
    var flow = window.SongFlow;
    if (!formatState || !flow) return;
    if (!flow.sameWordBag(formatState.original, formatState.sections)) {
      pageError('Those labels would change your words, so they stayed as you pasted them.');
      return;
    }
    if (flow.sectionTotal(formatState.sections) > storyMax()) {
      pageError(flow.TOO_LONG || '');
      return;
    }
    pageSections = freshSections(formatState.sections);
    renderSections();
    hideFormat();
    finishLyrics();
  }

  function keepPastedLyrics() {
    hideFormat();
    pageError('');
    finishLyrics();
  }

  function polishFormatLabels(button) {
    var flow = window.SongFlow;
    if (!formatState || !flow) return;
    var before = formatState.sections.map(function (row) { return row.text; });
    if (button) button.disabled = true;
    fetch('/api/song-helper', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'format',
        text: formatState.original,
        blocks: formatState.sections.map(function (row) { return { text: row.text }; }),
      }),
    }).then(function (response) {
      return response.json().then(function (data) { return { ok: response.ok, data: data }; }).catch(function () { return { ok: false, data: null }; });
    }).then(function (result) {
      var data = result && result.data;
      var next = data && Array.isArray(data.sections) ? data.sections : [];
      var texts = next.map(function (row) { return String(row.text || ''); });
      var same = texts.length === before.length && texts.every(function (line, index) { return line === before[index]; });
      if (!result || !result.ok || !same || !flow.sameWords(formatState.original, next)) {
        pageError('The polish kept your words as they are.');
        return;
      }
      formatState.sections = next.map(function (row) {
        return {
          id: String(row.id || ''),
          kind: String(row.kind || 'verse'),
          label: String(row.label || 'Verse'),
          text: String(row.text || ''),
          suggest: String(row.suggest || ''),
        };
      });
      if (data.notes) formatState.notes = data.notes;
      pageError('');
      renderFormat();
    }).catch(function () {
      pageError('Those labels stayed as they are. The polish did not come back.');
    }).then(function () {
      if (button) button.disabled = false;
    });
  }

  function applySoundLayout(hints) {
    var flow = window.SongFlow;
    if (!flow || !flow.layoutFromSounds) return { ok: false, note: 'The layout stays as it is.' };
    if (!pageSections.length && flow.blankSections) pageSections = flow.blankSections();
    function filled(rows) {
      return (rows || []).map(function (row) { return String(row.text || ''); }).filter(function (text) { return text.trim(); }).sort();
    }
    var before = filled(pageSections);
    var result = flow.layoutFromSounds(pageSections, hints || {});
    var after = filled(result.sections);
    if (before.join('\n') !== after.join('\n')) {
      return { ok: false, note: 'Those labels would change your words, so the boxes stayed.' };
    }
    pageSections = adoptSections(result.sections);
    renderSections();
    persistPage();
    return { ok: true, note: result.note || 'Layout updated. Your words stayed in their boxes.' };
  }

  function finishLyrics() {
    var ready = $('sh-page-ready');
    pageError('');
    paintCleanLyrics();
    paintHumanMeter();
    if (ready) ready.hidden = false;
    if (window.SongHelperPage && window.SongHelperPage.openFinishedLyrics) {
      window.SongHelperPage.openFinishedLyrics();
    }
    persistPage();
    if (ready && ready.scrollIntoView) {
      try { ready.scrollIntoView({ block: 'nearest' }); } catch (err) {}
    }
  }

  var ROAD_STOPS = ['mood', 'story', 'recipe', 'hook', 'verse-1', 'swap', 'verse-2', 'bridge', 'done'];

  function quietMotion() {
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    return reduce ? 'auto' : 'smooth';
  }

  function avatarNode(say) {
    var host = document.createElement('div');
    host.className = 'sh-x-host';
    var face = document.createElement('span');
    face.className = 'sh-x-avatar';
    face.setAttribute('aria-hidden', 'true');
    face.innerHTML = '<svg viewBox="0 0 64 64" focusable="false"><circle cx="32" cy="32" r="30" fill="#782FB1"/><circle cx="24" cy="28" r="3.2" fill="#fff"/><circle cx="40" cy="28" r="3.2" fill="#fff"/><path d="M22 40c3 5 17 5 20 0" fill="none" stroke="#F3CB47" stroke-width="2.4" stroke-linecap="round"/></svg>';
    var name = document.createElement('p');
    name.appendChild(document.createTextNode('Plai'));
    var line = document.createElement('span');
    line.textContent = say || 'Ask it in your own words.';
    name.appendChild(line);
    host.appendChild(face);
    host.appendChild(name);
    return host;
  }

  function ensureHost(parent, say) {
    if (!parent) return;
    var host = parent.querySelector('.sh-x-host');
    if (!host) {
      var title = parent.querySelector('.sh-craft-title');
      host = avatarNode(say);
      if (title && title.parentNode === parent) parent.insertBefore(host, title);
      else parent.insertBefore(host, parent.firstChild);
    }
    if (say) {
      var line = host.querySelector('p span');
      if (line) line.textContent = say;
    }
  }

  function journeyStop() {
    if (document.querySelector('.is-revealed')) return 'done';
    var recipe = $('sh-recipe');
    if (recipe && !recipe.hidden) return 'recipe';
    var page = $('sh-page');
    if (page && !page.hidden) return partStop || 'hook';
    var hook = $('sh-hook');
    if (hook && !hook.hidden) return 'hook';
    var purpose = $('sh-purpose');
    if (purpose && !purpose.hidden) return 'story';
    var feeling = $('sh-feeling');
    if (feeling && !feeling.hidden) return 'mood';
    var talk = $('sh-talk');
    if (talk && !talk.hidden) return 'mood';
    return '';
  }

  function refreshRoad(force) {
    var road = $('sh-x-road');
    if (!road) return;
    var stop = force || journeyStop();
    var at = ROAD_STOPS.indexOf(stop);
    road.hidden = at < 0;
    Array.prototype.forEach.call(road.querySelectorAll('[data-stop]'), function (item) {
      var id = item.getAttribute('data-stop');
      var index = ROAD_STOPS.indexOf(id);
      item.classList.toggle('is-now', id === stop);
      item.classList.toggle('is-done', at > index && index >= 0);
    });
  }

  function dressJourney() {
    var page = $('sh-page');
    var purpose = $('sh-purpose');
    var storyOn = purpose && !purpose.hidden;
    var pageOn = page && !page.hidden;
    var feeling = $('sh-feeling');
    if (feeling) {
      var moodOn = !feeling.hidden && !storyOn && !pageOn;
      feeling.classList.toggle('is-scene', moodOn);
      if (moodOn) {
        feeling.setAttribute('data-hue', '2');
        ensureHost(feeling);
      }
    }
    var recipe = $('sh-recipe');
    if (recipe && !recipe.hidden) ensureHost(recipe, "What's your recipe?");
    if (page) {
      page.classList.toggle('is-scene', !!pageOn);
      if (pageOn) {
        var hue = { hook: '0', 'verse-1': '1', 'verse-2': '2', bridge: '3' };
        page.setAttribute('data-hue', hue[partStop || 'hook'] || '0');
        ensureHost(page);
      }
    }
    refreshRoad();
  }

  function answerWords() {
    var chunks = [];
    function add(value) {
      String(value || '').split(/[^A-Za-z0-9']+/).forEach(function (word) {
        var clean = word.trim();
        if (clean.length < 3) chunks.push('');
        else chunks.push(clean);
      });
    }
    var flowPage = window.SongFlowPage;
    var state = flowPage && flowPage.flowState ? flowPage.flowState() : null;
    if (state) {
      add(state.forText);
      add(state.opener);
      add(state.wisdom);
      add(state.keep);
      add(state.aimOther);
      add(state.title);
      Object.keys(state.reveals || {}).forEach(function (key) { add(state.reveals[key]); });
      Object.keys(state.sensory || {}).forEach(function (key) { add(state.sensory[key]); });
      (state.notes || []).forEach(function (note) { add(note && note.text); });
    }
    ['sh-working-title', 'sh-have-paste'].forEach(function (id) {
      var el = $(id);
      if (el) add(el.value);
    });
    document.querySelectorAll('#sh-v2-fields textarea, #sh-v2-fields input, #sh-own textarea, #sh-own input').forEach(function (el) {
      add(el.value);
    });
    if (flowPage && flowPage.north) {
      var star = flowPage.north();
      (star.notes || []).forEach(function (note) { add(note && (note.text || note.value)); });
    }
    var flow = window.SongFlow;
    if (!flow || !flow.usefulTileWords) return [];
    return flow.usefulTileWords(chunks);
  }

  function snapWord(text, word) {
    var body = String(text || '');
    if (!body.trim()) return word;
    var lines = body.split('\n');
    var last = lines[lines.length - 1] || '';
    var count = last.trim() ? last.trim().split(/\s+/).length : 0;
    if (count >= 6) return body.replace(/\s+$/, '') + '\n' + word;
    return body.replace(/\s+$/, '') + ' ' + word;
  }

  function placeTile(tile, area, word) {
    if (!area || !word || (tile && tile.classList.contains('is-used'))) return;
    area.value = snapWord(area.value, word);
    area.dispatchEvent(new Event('input', { bubbles: true }));
    if (tile) {
      tile.classList.add('is-used');
      tile.disabled = true;
    }
  }

  function wordTilesOn() {
    var features = window.PlaigroundFeatures;
    return !!(features && features.enabled && features.enabled('WORD_TILES_ENABLED'));
  }

  function mountWordTiles(article, area) {
    if (!wordTilesOn() || !area) return;
    var words = answerWords();
    if (!words.length) return;
    var board = document.createElement('div');
    board.className = 'sh-x-tiles';
    board.setAttribute('role', 'group');
    board.setAttribute('aria-label', 'Your words');
    words.forEach(function (word) {
      var tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'sh-x-tile';
      tile.textContent = word;
      tile.draggable = true;
      tile.addEventListener('dragstart', function (event) {
        if (!event.dataTransfer) return;
        event.dataTransfer.setData('text/plain', word);
        event.dataTransfer.effectAllowed = 'copy';
      });
      tile.addEventListener('click', function () { placeTile(tile, area, word); });
      board.appendChild(tile);
    });
    area.addEventListener('dragover', function (event) {
      event.preventDefault();
      article.classList.add('is-drop');
    });
    area.addEventListener('dragleave', function () { article.classList.remove('is-drop'); });
    area.addEventListener('drop', function (event) {
      event.preventDefault();
      article.classList.remove('is-drop');
      var dropped = event.dataTransfer ? event.dataTransfer.getData('text/plain') : '';
      if (!dropped) return;
      var match = null;
      Array.prototype.forEach.call(board.querySelectorAll('.sh-x-tile'), function (item) {
        if (!match && item.textContent === dropped && !item.classList.contains('is-used')) match = item;
      });
      placeTile(match, area, dropped);
    });
    article.insertBefore(board, area);
  }

  function mountPartScene(article, row, host) {
    var kind = row.kind;
    var area = article.querySelector('.sh-part-box');
    if (area) mountWordTiles(article, area);
    if (kind !== 'hook' && kind !== 'verse' && kind !== 'bridge') return;
    var next = document.createElement('button');
    next.type = 'button';
    next.className = 'btn btn-purple btn-md sh-x-next';
    next.textContent = 'Next scene';
    next.addEventListener('click', function () {
      var order = ['hook', 'verse-1', 'verse-2', 'bridge'];
      var at = order.indexOf(row.id);
      var following = at >= 0 ? order[at + 1] : '';
      if (!following) {
        partStop = 'done';
        refreshRoad('done');
        paintVersionSlot();
        var meter = $('sh-meter');
        if (meter && meter.scrollIntoView) {
          try { meter.scrollIntoView({ block: 'center', behavior: quietMotion() }); } catch (err) {}
        }
        return;
      }
      partStop = following;
      dressJourney();
      var card = host.querySelector('.sh-part[data-id="' + following + '"]');
      if (card && card.scrollIntoView) {
        try { card.scrollIntoView({ block: 'start', behavior: quietMotion() }); } catch (err2) {}
      }
    });
    if (row.id === 'verse-1') {
      renderBeatPanel(article, {
        open: beatOpen,
        onOpen: function () {
          beatOpen = true;
          partStop = 'swap';
          renderSections();
          dressJourney();
        },
        onPick: function (choice) {
          var live = article.querySelector('[data-part-text="verse-1"]');
          var found = findPart('verse-1');
          if (found && live) found.text = live.value;
          rememberBeat(choice);
          beatOpen = false;
          partStop = 'verse-2';
          renderSections();
          dressJourney();
        },
        onSkip: function () {
          beatOpen = false;
          partStop = 'verse-2';
          renderSections();
          dressJourney();
        }
      });
    }
    article.appendChild(next);
  }

  function replayCurtain(curtain) {
    if (!curtain) return;
    curtain.style.animation = 'none';
    curtain.style.opacity = '1';
    curtain.style.visibility = 'visible';
    void curtain.offsetWidth;
    curtain.style.animation = '';
    curtain.style.opacity = '';
    curtain.style.visibility = '';
  }

  function writeAnother() {
    lastDraft = null;
    lyricsReady = false;
    styleShown = false;
    v2StyleOpen = false;
    var out = $('sh-v2-out');
    if (out) {
      out.textContent = '';
      out.classList.remove('is-revealed');
    }
    var styleHost = $('sh-v2-style');
    if (styleHost) {
      styleHost.hidden = true;
      styleHost.textContent = '';
    }
    var claim = $('sh-v2-claim');
    if (claim) claim.hidden = true;
    var shell = $('sh-v2');
    if (shell) shell.classList.remove('is-revealed');
    var draftStep = document.querySelector('[data-step="draft"]');
    if (draftStep) {
      var old = draftStep.querySelector('.sh-x-reveal-tools');
      if (old) old.remove();
      var curtain = draftStep.querySelector('.sh-x-curtain');
      if (curtain) curtain.remove();
      draftStep.classList.remove('is-revealed');
    }
    paintGo();
    partStop = '';
    refreshRoad();
    var start = $('sh-start');
    if (start && start.scrollIntoView) {
      try { start.scrollIntoView({ block: 'start', behavior: quietMotion() }); } catch (err) {}
    }
  }

  function openGamePicker(button) {
    var features = window.PlaigroundFeatures;
    var tools = window.PlaigroundSongGame;
    if (!features || !tools || !features.enabled('SONG_GAME_ENABLED') || !features.enabled('STAGE_ENABLED')) return;
    var host = document.querySelector('.sh-x-reveal-tools');
    if (!host) return;
    var old = host.querySelector('.sh-x-game-picker');
    if (old) {
      old.hidden = false;
      return;
    }
    var games = tools.openGames(function (name) { return features.enabled(name); });
    if (!games.length) return;
    var card = document.createElement('div');
    card.className = 'sh-x-game-picker';
    var title = document.createElement('p');
    title.className = 'sh-x-game-title';
    title.textContent = 'Pick the games for this song';
    card.appendChild(title);
    games.forEach(function (game) {
      var label = document.createElement('label');
      var input = document.createElement('input');
      input.type = 'checkbox';
      input.checked = true;
      input.value = game.id;
      input.setAttribute('data-game-pick', game.id);
      var text = document.createElement('span');
      var name = document.createElement('strong');
      name.textContent = game.name;
      text.appendChild(name);
      text.appendChild(document.createTextNode(' ' + game.blurb));
      label.appendChild(input);
      label.appendChild(text);
      card.appendChild(label);
    });
    var add = document.createElement('button');
    add.type = 'button';
    add.className = 'btn btn-gold btn-md';
    add.textContent = 'Add to my stage';
    add.addEventListener('click', function () {
      var picked = [];
      card.querySelectorAll('[data-game-pick]').forEach(function (input) {
        if (input.checked) picked.push(input.value);
      });
      if (!picked.length) return;
      makeGame(button, picked);
    });
    card.appendChild(add);
    host.appendChild(card);
  }

  async function makeGame(button, kinds) {
    var features = window.PlaigroundFeatures;
    if (!features || !features.enabled('SONG_GAME_ENABLED') || !features.enabled('STAGE_ENABLED')) return;
    var record = songRecord();
    if (!record) {
      showSaveError('Write a draft before you make it a game.');
      return;
    }
    if (button) {
      button.disabled = true;
      button.textContent = 'Adding it...';
    }
    if (window.PlaigroundLyricsAccount) window.PlaigroundLyricsAccount.hold(record);
    try {
      var session = await fetch('/api/me', { credentials: 'same-origin' });
      if (session.status === 401) {
        showSaveGate('');
        if (button) {
          button.disabled = false;
          button.textContent = 'Make it a game';
        }
        return;
      }
      var stageRes = await fetch('/api/me/stage', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ action: 'make', song: record, games: kinds || [] }),
      });
      var stageData = await stageRes.json().catch(function () { return {}; });
      if (window.PlaigroundLyricsAccount) window.PlaigroundLyricsAccount.clearPending();
      if (!stageRes.ok || !stageData.item) {
        showSaveError((stageData && stageData.error) || 'We could not make the game just now. Your song is still here.');
        if (button) {
          button.disabled = false;
          button.textContent = 'Make it a game';
        }
        return;
      }
      showGameReady(stageData.item);
      if (button) {
        button.disabled = true;
        button.textContent = 'On your stage';
      }
    } catch (err) {
      showSaveGate('We could not make the game just now. Your song is still here.');
      if (button) {
        button.disabled = false;
        button.textContent = 'Make it a game';
      }
    }
  }

  function showGameReady(item) {
    var host = document.querySelector('.sh-x-reveal-tools');
    if (!host || !item) return;
    var old = host.querySelector('.sh-x-game-ready');
    if (old) old.remove();
    var card = document.createElement('div');
    card.className = 'sh-x-game-ready';
    card.setAttribute('role', 'status');
    var title = document.createElement('p');
    title.className = 'sh-x-game-title';
    title.textContent = 'Your game is ready';
    var path = item.play || ('/play/' + item.slug);
    var link = document.createElement('a');
    link.href = path;
    var origin = window.location && window.location.origin ? window.location.origin : '';
    link.textContent = origin + path;
    var note = document.createElement('p');
    note.textContent = 'It is on your stage. Share that link. A friend can plai with no account.';
    card.appendChild(title);
    card.appendChild(link);
    card.appendChild(note);
    host.appendChild(card);
  }

  function presentReveal(anchor) {
    if (!anchor) return;
    var oldCurtain = anchor.querySelector('.sh-x-curtain');
    if (oldCurtain) oldCurtain.remove();
    var oldTools = anchor.querySelector('.sh-x-reveal-tools');
    if (oldTools) oldTools.remove();
    anchor.classList.add('is-revealed');
    var shell = $('sh-v2');
    if (shell && anchor.id === 'sh-v2-out') shell.classList.add('is-revealed');
    var curtain = document.createElement('div');
    curtain.className = 'sh-x-curtain';
    curtain.setAttribute('role', 'status');
    var record = document.createElement('div');
    record.className = 'sh-x-record';
    record.setAttribute('aria-hidden', 'true');
    var line = document.createElement('p');
    line.textContent = 'Your draft is ready.';
    curtain.appendChild(record);
    curtain.appendChild(line);
    var tools = document.createElement('div');
    tools.className = 'sh-x-reveal-tools';
    var wave = document.createElement('div');
    wave.className = 'sh-x-wave';
    wave.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < 12; i += 1) wave.appendChild(document.createElement('span'));
    var actions = document.createElement('div');
    actions.className = 'sh-x-actions';
    var replay = document.createElement('button');
    replay.type = 'button';
    replay.className = 'btn btn-ghost btn-md';
    replay.textContent = 'Replay';
    replay.addEventListener('click', function () { replayCurtain(curtain); });
    var send = document.createElement('a');
    send.className = 'btn btn-purple btn-md';
    send.href = 'upload.html';
    send.textContent = 'Send it to release';
    var again = document.createElement('button');
    again.type = 'button';
    again.className = 'btn btn-ghost btn-md';
    again.textContent = 'Write another';
    again.addEventListener('click', writeAnother);
    actions.appendChild(replay);
    actions.appendChild(send);
    actions.appendChild(again);
    if (window.PlaigroundFeatures && window.PlaigroundFeatures.enabled('SONG_GAME_ENABLED') && window.PlaigroundFeatures.enabled('STAGE_ENABLED')) {
      var gameBtn = document.createElement('button');
      gameBtn.type = 'button';
      gameBtn.className = 'btn btn-gold btn-md';
      gameBtn.textContent = 'Make it a game';
      gameBtn.addEventListener('click', function () { openGamePicker(gameBtn); });
      actions.appendChild(gameBtn);
    }
    tools.appendChild(wave);
    tools.appendChild(actions);
    anchor.insertBefore(curtain, anchor.firstChild);
    anchor.appendChild(tools);
    partStop = 'done';
    refreshRoad('done');
    paintVersionSlot();
    var pageCard = $('sh-page');
    if (!(pageCard && !pageCard.hidden && pageCard.querySelector('.sh-version'))) {
      mountVersionCard(tools, readHookText);
    }
  }

  window.SongHelperExperience = {
    avatar: avatarNode,
    refreshRoad: refreshRoad,
    present: presentReveal,
  };

  window.SongHelperV2 = {
    paintLog: paintLog,
    setMode: setMode,
    syncStructure: syncStructure,
    spark: function () { return sparkSeed; },
    ownIdea: ownIdea,
    snapshot: snapshot,
    repaint: paintBranch,
    kinds: function () { return kinds.slice(); },
    setRegion: function (value) {
      craft.region = value || '';
      chosenSlang = '';
      fillRegions();
      paintSlang();
    },
    region: function () { return craft.region || ''; },
    styleText: currentStyleText,
    rememberFields: snapshotFields,
    refreshAnswers: paintV2Answers,
    pageText: function () {
      return window.SongFlow && window.SongFlow.sectionText ? window.SongFlow.sectionText(pageSections) : '';
    },
    pageSections: function () {
      return pageSections.map(function (row) {
        return { id: row.id, kind: row.kind, label: row.label, text: row.text };
      });
    },
    applySoundLayout: applySoundLayout,
  };
  function mountTrade() {
    var host = $('sh-start');
    if (!host || $('sh-trade')) return;
    var box = document.createElement('section');
    box.id = 'sh-trade';
    box.className = 'sh-craft';
    var title = document.createElement('h2');
    title.className = 'sh-craft-title';
    title.textContent = 'Trade verses';
    var help = document.createElement('p');
    help.className = 'sh-help';
    help.textContent = 'You drop a verse. The reply comes back as the next verse only. It answers you with its own pictures, not a copy of your lines.';
    var area = document.createElement('textarea');
    area.className = 'sh-area';
    area.rows = 6;
    area.maxLength = 1600;
    area.setAttribute('aria-label', 'Your verse');
    var send = document.createElement('button');
    send.type = 'button';
    send.className = 'btn btn-purple btn-md';
    send.textContent = 'Send the verse';
    var out = document.createElement('pre');
    out.className = 'sh-page-clean';
    send.addEventListener('click', function () {
      var verse = String(area.value || '').trim();
      if (!verse) return;
      fetch('/api/battle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rounds: 2,
          vibe: 'friendly',
          starter: 'human',
          topic: 'Trade verses',
          voice: 'girl',
          beat: '',
          energy: '',
          instruments: [],
          variant: 0,
          transcript: [{ role: 'human', text: verse }],
          company_website: ''
        })
      }).then(function (res) { return res.json(); }).then(function (data) {
        out.textContent = data && data.verse ? data.verse : 'The reply did not come back.';
      }).catch(function () {
        out.textContent = 'The reply did not come back.';
      });
    });
    box.appendChild(title);
    box.appendChild(help);
    box.appendChild(area);
    box.appendChild(send);
    box.appendChild(out);
    host.parentNode.insertBefore(box, host);
  }
  var notebookStart = '';
  try { notebookStart = new URLSearchParams(window.location.search).get('start') || ''; } catch (errStart) { notebookStart = ''; }
  if (notebookStart === 'scratch') {
    window.location.replace('/song-lab#desk');
    return;
  }
  if (notebookStart === 'battle') {
    window.location.replace('/battle-bot');
    return;
  }
  bindCraft();
  paintOwn();
  paintModes();
  paintLog();
  applySparkPrompt();
  syncStructure();
  paintIdeaLane();
  var ideasBtn = $('sh-choice-ideas');
  var ownBtn = $('sh-choice-own');
  if (ideasBtn) ideasBtn.addEventListener('click', function () { setIdeaLane('ideas'); });
  if (ownBtn) ownBtn.addEventListener('click', function () { setIdeaLane('own'); });
  var scratchBtn = $('sh-choice-scratch');
  var sourceBtn = $('sh-choice-source');
  var basedBtn = $('sh-choice-based');
  if (scratchBtn) bindPress(scratchBtn, function () { setBranch('scratch'); });
  if (basedBtn) bindPress(basedBtn, function () { setBranch('based'); });
  if (sourceBtn) bindPress(sourceBtn, function () { setBranch('source'); });
  var hookStart = $('sh-choice-hook');
  if (hookStart) bindPress(hookStart, function () { setBranch('hook'); });
  document.querySelectorAll('#sh-hook [data-singer]').forEach(function (button) {
    bindPress(button, function () {
      singer = button.getAttribute('data-singer') || '';
      paintHookPin();
    });
  });
  var hookWrite = $('sh-hook-write');
  var hookLock = $('sh-hook-lock');
  var hookUnlock = $('sh-hook-unlock');
  if (hookWrite) bindPress(hookWrite, function () { writeHook(); });
  if (hookLock) bindPress(hookLock, function () { lockHook(); });
  if (hookUnlock) bindPress(hookUnlock, function () { unlockHook(); });
  var basedGo = $('sh-based-go');
  var basedWrite = $('sh-based-write');
  if (basedGo) basedGo.addEventListener('click', describeBased);
  if (basedWrite) basedWrite.addEventListener('click', startBasedWrite);
  var haveBtn = $('sh-choice-have');
  if (haveBtn) bindPress(haveBtn, function () { setBranch('have'); });
  restoreRecipe();
  restoreBeat();
  bindRecipe();
  paintBranch();
  if (window.HookWarmup && $('sh-hook')) {
    window.HookWarmup.mount($('sh-hook'), {
      onPick: function (title) {
        var line = $('sh-hook-line');
        if (line) line.value = title;
        var working = $('sh-working-title');
        if (working) working.value = title;
      }
    });
  }
  if (notebookStart === 'page' || notebookStart === 'have') setBranch('have');
  else if (notebookStart === 'based') setBranch('based');
  else if (notebookStart === 'battle') mountTrade();
  var moodNext = $('sh-mood-next');
  if (moodNext) moodNext.addEventListener('click', function () {
    if (!kind) {
      var kindsHost = $('sh-kinds');
      if (kindsHost && kindsHost.scrollIntoView) {
        try { kindsHost.scrollIntoView({ block: 'center', behavior: quietMotion() }); } catch (err) {}
      }
      var moodErr = $('sh-mood-error');
      if (moodErr) {
        moodErr.hidden = false;
        moodErr.textContent = 'Pick a feeling, then the next scene opens.';
      }
      return;
    }
    var purpose = $('sh-purpose');
    var talk = $('sh-talk');
    var target = purpose && !purpose.hidden ? purpose : talk;
    if (target && !target.hidden && target.scrollIntoView) {
      try { target.scrollIntoView({ block: 'start', behavior: quietMotion() }); } catch (err2) {}
    }
  });
  bootWriteFirst();
  bindFieldAutosave();
  restoreStaticFields();
  restoreStart();
  restoreParodyVisit();
  paintStyleDesign();
  loadStatus();
  loadSlang();
  loadSpark();
}());
