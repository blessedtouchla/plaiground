(function () {
  'use strict';

  var ENDPOINT = '/api/song-helper?action=plai-ask';
  var STORE_KEY = 'plaiground.talkToPlai';
  var MUTE_KEY = 'plaiground.talkToPlai.mute';
  var STILL = '/assets/plai/plai-girl.jpg';
  var LOOP = '/assets/plai/plai-girl-loop.mp4';
  var MAX_TEXT = 500;
  var GREETING = "Hi, I'm Plai. Ask me anything about PLAIGROUND. Type, or tap the mic if your browser can hear you.";
  var UNSURE = "I am not sure about that one. I do not want to guess. The team can help on the Contact page.";
  var CHIPS = [
    'How do I release my song free?',
    "What's a split sheet?",
    'Can I release AI music?',
    'How do I get paid?',
    'What is PLAIGROUND?'
  ];
  var ACTIONS = [
    { test: /split sheets?/i, href: '/split-sheets', label: 'Split sheet' },
    { test: /\bfaq\b/i, href: '/faq', label: 'FAQ' },
    { test: /\/featured|\blisten\b|featured songs?/i, href: '/featured', label: 'Listen' },
    { test: /sign up|signup|join free|release your music|release a song|release my song/i, href: '/signup', label: 'Release your music' },
    { test: /publish/i, href: '/copyright', label: 'Publishing' },
    { test: /song lab|song helper/i, href: '/song-lab', label: 'Song Lab' },
    { test: /how it works/i, href: '/how-it-works', label: 'How it works' },
    { test: /contact/i, href: '/contact', label: 'Contact' }
  ];

  var logEl = document.querySelector('[data-talk-log]');
  var form = document.querySelector('[data-talk-form]');
  var inputEl = document.getElementById('talk-input');
  var chipsEl = document.querySelector('[data-talk-chips]');
  var statusEl = document.querySelector('[data-talk-status]');
  var faceEl = document.querySelector('[data-talk-face]');
  var stillEl = document.querySelector('[data-talk-still]');
  var videoEl = document.querySelector('[data-talk-loop]');
  var micBtn = document.querySelector('[data-talk-mic]');
  var muteBtn = document.querySelector('[data-talk-mute]');
  var newBtn = document.querySelector('[data-talk-new]');
  if (!logEl || !form || !inputEl) return;

  var history = [];
  var busy = false;
  var muted = false;
  var recognition = null;
  var listening = false;
  var Speech = window.SpeechRecognition || window.webkitSpeechRecognition;

  function setStatus(text) {
    if (statusEl) statusEl.textContent = text || '';
  }

  function setSpeaking(on) {
    if (faceEl) faceEl.classList.toggle('is-speaking', Boolean(on));
  }

  function save() {
    try {
      sessionStorage.setItem(STORE_KEY, JSON.stringify(history.filter(function (row) { return row && !row.pending; })));
      sessionStorage.setItem(MUTE_KEY, muted ? '1' : '0');
    } catch (e) {}
  }

  function load() {
    try {
      muted = sessionStorage.getItem(MUTE_KEY) === '1';
      var raw = sessionStorage.getItem(STORE_KEY);
      var rows = raw ? JSON.parse(raw) : [];
      if (Array.isArray(rows)) history = rows.filter(function (row) {
        return row && !row.pending && (row.role === 'user' || row.role === 'plai') && row.text;
      });
    } catch (e) {
      history = [];
    }
  }

  function cleanReply(text) {
    var body = String(text || '')
      .replace(/[ \t]*[\u2014\u2013][ \t]*/g, ', ')
      .replace(/\s+\n/g, '\n')
      .trim();
    body = body.split('\n').map(function (line) {
      return line.split(/(?<=[.!?])\s+/).filter(function (part) {
        return part && !/tonegrid|toolost|too lost|suno|distrokid|flossy|\$\s*\d/i.test(part);
      }).join(' ');
    }).filter(Boolean).join('\n').trim();
    return body;
  }

  function looksUnsure(text, source) {
    if (source && source !== 'ai') return true;
    return /not sure|don't know|do not know|i blanked|resting right now|could not answer|cannot answer|can't answer|not certain|no idea/i.test(String(text || ''));
  }

  function actionLinks(text, unsure) {
    var found = [];
    var seen = {};
    ACTIONS.forEach(function (item) {
      if (found.length >= 3 || seen[item.href]) return;
      if (item.test.test(text)) {
        seen[item.href] = true;
        found.push(item);
      }
    });
    if (unsure && !seen['/contact']) found.push({ href: '/contact', label: 'Contact' });
    return found.slice(0, 3);
  }

  function render() {
    logEl.innerHTML = '';
    var rows = history.length ? history : [{ role: 'plai', text: GREETING }];
    rows.forEach(function (row) {
      var bubble = document.createElement('div');
      bubble.className = 'talk-msg is-' + (row.role === 'user' ? 'user' : 'plai');
      bubble.textContent = row.text;
      if (row.role === 'plai' && row.links && row.links.length) {
        var actions = document.createElement('div');
        actions.className = 'talk-actions';
        row.links.forEach(function (link) {
          var a = document.createElement('a');
          a.href = link.href;
          a.textContent = link.label;
          actions.appendChild(a);
        });
        bubble.appendChild(actions);
      }
      logEl.appendChild(bubble);
    });
    logEl.scrollTop = logEl.scrollHeight;
    if (chipsEl) chipsEl.hidden = history.some(function (row) { return row.role === 'user'; });
  }

  function speak(text) {
    if (muted || !text || !window.speechSynthesis) return;
    try {
      window.speechSynthesis.cancel();
      var utter = new SpeechSynthesisUtterance(String(text).replace(/\s+/g, ' '));
      utter.rate = 1.02;
      utter.onstart = function () { setSpeaking(true); };
      utter.onend = function () { if (!busy) setSpeaking(false); };
      window.speechSynthesis.speak(utter);
    } catch (e) {}
  }

  function pageContext() {
    return 'Talk to Plai page. PLAIGROUND guide for releasing music, split sheets, publishing, AI disclosure, and how the site works.';
  }

  function ask(text) {
    text = String(text || '').replace(/\s+/g, ' ').trim().slice(0, MAX_TEXT);
    if (!text || busy) return;
    busy = true;
    history.push({ role: 'user', text: text });
    history.push({ role: 'plai', text: 'Plai is thinking...', pending: true });
    render();
    save();
    setSpeaking(true);
    setStatus('Plai is answering.');
    var prior = history.filter(function (row) { return !row.pending; }).slice(0, -1).slice(-6).map(function (row) {
      return { role: row.role === 'plai' ? 'assistant' : 'user', content: row.text };
    });
    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        question: text,
        title: document.title,
        path: location.pathname,
        context: pageContext(),
        history: prior,
        company_website: ''
      })
    }).then(function (response) {
      return response.json().catch(function () { return {}; }).then(function (data) {
        return { ok: response.ok, status: response.status, data: data || {} };
      });
    }).then(function (result) {
      var data = result.data || {};
      var reply = cleanReply(data.reply || '');
      var unsure = !result.ok || !reply || looksUnsure(reply, data.source);
      if (result.status === 429) {
        reply = data.error || 'Plai needs a breather. Try again soon.';
        unsure = true;
      } else if (unsure) {
        reply = reply && data.source === 'ai' ? reply : UNSURE;
        if (reply.indexOf('Contact') === -1) reply = reply + ' You can also use the Contact page.';
      }
      history = history.filter(function (row) { return !row.pending; });
      history.push({ role: 'plai', text: reply, links: actionLinks(reply + ' ' + text, unsure) });
      render();
      save();
      speak(reply);
      setStatus(unsure ? 'Plai was not sure, so she pointed you to Contact.' : '');
    }).catch(function () {
      history = history.filter(function (row) { return !row.pending; });
      history.push({
        role: 'plai',
        text: UNSURE,
        links: [{ href: '/contact', label: 'Contact' }]
      });
      render();
      save();
      setStatus('Could not reach Plai. Try again, or use Contact.');
    }).then(function () {
      busy = false;
      if (muted || !window.speechSynthesis) setSpeaking(false);
    });
  }

  function stopListen() {
    listening = false;
    if (micBtn) {
      micBtn.classList.remove('is-on');
      micBtn.setAttribute('aria-pressed', 'false');
    }
    try { if (recognition) recognition.stop(); } catch (e) {}
  }

  function startListen() {
    if (!Speech) {
      setStatus('This browser cannot hear speech. You can still type.');
      return;
    }
    if (listening) {
      stopListen();
      setStatus('');
      return;
    }
    recognition = new Speech();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = function (event) {
      var said = event.results[0] && event.results[0][0] && event.results[0][0].transcript;
      stopListen();
      if (said) {
        inputEl.value = said;
        ask(said);
        inputEl.value = '';
      }
    };
    recognition.onerror = function () {
      stopListen();
      setStatus('The mic did not catch that. You can type instead.');
    };
    recognition.onend = function () {
      if (listening) stopListen();
    };
    try {
      recognition.start();
      listening = true;
      if (micBtn) {
        micBtn.classList.add('is-on');
        micBtn.setAttribute('aria-pressed', 'true');
      }
      setStatus('Listening. Speak now.');
    } catch (e) {
      stopListen();
      setStatus('The mic could not start. You can type instead.');
    }
  }

  function syncMute() {
    if (!muteBtn) return;
    muteBtn.setAttribute('aria-pressed', muted ? 'true' : 'false');
    muteBtn.textContent = muted ? 'Unmute' : 'Mute';
    muteBtn.setAttribute('aria-label', muted ? 'Unmute Plai read aloud' : 'Mute Plai read aloud');
  }

  function reduceMotion() {
    try {
      return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (e) {
      return false;
    }
  }

  function showStill() {
    if (videoEl) {
      videoEl.hidden = true;
      try { videoEl.pause(); } catch (e) {}
    }
    if (stillEl) stillEl.hidden = false;
  }

  function setupFace() {
    if (stillEl) {
      stillEl.src = STILL;
      stillEl.addEventListener('error', function () {
        stillEl.src = '/assets/plai-avatar.png';
      });
    }
    if (!videoEl) return;
    videoEl.setAttribute('poster', STILL);
    videoEl.muted = true;
    videoEl.defaultMuted = true;
    videoEl.loop = true;
    videoEl.playsInline = true;
    videoEl.autoplay = true;
    videoEl.setAttribute('playsinline', '');
    videoEl.setAttribute('muted', '');
    if (reduceMotion()) {
      showStill();
      return;
    }
    if (stillEl) stillEl.hidden = true;
    videoEl.hidden = false;
    videoEl.addEventListener('error', showStill);
    var source = videoEl.querySelector('source');
    if (source && source.getAttribute('src') !== LOOP) source.src = LOOP;
    var play = videoEl.play();
    if (play && play.catch) play.catch(showStill);
  }

  function startFromQuery() {
    var params;
    try { params = new URLSearchParams(window.location.search); } catch (e) { return; }
    if (!params) return;
    if (params.get('topic') === 'release-week' && !history.length) {
      history.push({ role: 'user', text: 'Help me plan posts for release week.' });
      history.push({
        role: 'plai',
        text: 'A week out, post a short teaser clip. Three days out, share behind the scenes, a lyric card, and a countdown. On release day, post the link. After that, thank fans and share their posts. What day does the song come out?',
        links: [{ href: '/release-week', label: 'Release week' }]
      });
      save();
    }
    var typed = params.get('q');
    if (typed) inputEl.value = String(typed).slice(0, MAX_TEXT);
  }

  CHIPS.forEach(function (label) {
    var chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'talk-chip';
    chip.textContent = label;
    chip.addEventListener('click', function () { ask(label); });
    if (chipsEl) chipsEl.appendChild(chip);
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var text = inputEl.value;
    inputEl.value = '';
    ask(text);
  });
  if (micBtn) micBtn.addEventListener('click', startListen);
  if (muteBtn) muteBtn.addEventListener('click', function () {
    muted = !muted;
    if (muted && window.speechSynthesis) window.speechSynthesis.cancel();
    syncMute();
    save();
    if (muted) setSpeaking(false);
  });
  if (newBtn) newBtn.addEventListener('click', function () {
    history = [];
    try { sessionStorage.removeItem(STORE_KEY); } catch (e) {}
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    setSpeaking(false);
    setStatus('');
    render();
    inputEl.focus();
  });
  document.addEventListener('click', function (event) {
    var node = event.target;
    while (node && node !== document) {
      if (node.getAttribute && node.getAttribute('data-plai-talk') != null) {
        event.preventDefault();
        inputEl.focus();
        return;
      }
      node = node.parentNode;
    }
  });

  if (!Speech && micBtn) {
    micBtn.hidden = true;
  }

  load();
  syncMute();
  setupFace();
  startFromQuery();
  render();
  setStatus('Plai is an AI guide and can make mistakes.');
})();
