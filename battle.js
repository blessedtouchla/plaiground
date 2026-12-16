(function () {
  'use strict';

  var ROUNDS = 3;
  var form = document.getElementById('bt-form');
  var verse = document.getElementById('bt-verse');
  var mic = document.getElementById('bt-mic');
  var submit = document.getElementById('bt-submit');
  var error = document.getElementById('bt-error');
  var thread = document.getElementById('bt-thread');
  var roundEl = document.getElementById('bt-round');
  var turnEl = document.getElementById('bt-turn');
  var endEl = document.getElementById('bt-end');
  var againBtn = document.getElementById('bt-again');
  var shareBtn = document.getElementById('bt-share');
  var honey = document.getElementById('bt-honey');
  var turnstileHost = document.getElementById('bt-turnstile');
  var turnstileToken = '';
  var busy = false;
  var verses = [];
  var recognition = null;
  var micBase = '';
  var revealTimer = 0;
  var muted = false;
  var speakGen = 0;
  var muteBtn = document.getElementById('bt-mute');

  function showError(text) {
    if (!error) return;
    error.hidden = !text;
    error.textContent = text || '';
  }

  function plain(text) {
    return String(text || '').replace(/[\u2014\u2013]/g, ',');
  }

  function aiCount() {
    return verses.filter(function (item) { return item.role === 'ai'; }).length;
  }

  function finished() {
    return aiCount() >= ROUNDS;
  }

  function currentRound() {
    var n = aiCount() + (busy ? 0 : 1);
    if (finished()) return ROUNDS;
    return Math.min(ROUNDS, Math.max(1, n));
  }

  function setHud() {
    if (roundEl) roundEl.textContent = 'Round ' + currentRound() + ' of ' + ROUNDS;
    if (!turnEl) return;
    if (finished()) turnEl.textContent = 'Battle over';
    else if (busy) turnEl.textContent = "Bot's turn";
    else turnEl.textContent = 'Your turn';
  }

  function SpeechCtor() {
    return window.SpeechRecognition || window.webkitSpeechRecognition || null;
  }

  function setMic(on) {
    if (!mic) return;
    mic.setAttribute('aria-pressed', on ? 'true' : 'false');
    mic.setAttribute('aria-label', on ? 'Stop speaking' : 'Speak your verse');
    mic.textContent = on ? 'Stop' : 'Mic';
  }

  function bindMic() {
    var Ctor = SpeechCtor();
    if (!Ctor || !mic || !verse) {
      if (mic) mic.hidden = true;
      return;
    }
    mic.hidden = false;
    recognition = new Ctor();
    recognition.lang = 'en-US';
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.onresult = function (event) {
      var said = '';
      var i;
      for (i = 0; i < event.results.length; i += 1) said += event.results[i][0].transcript;
      var prefix = micBase ? micBase.replace(/\s+$/, '') + ' ' : '';
      verse.value = (prefix + said).replace(/^\s+/, '').slice(0, 1600);
    };
    recognition.onend = function () { setMic(false); };
    recognition.onerror = function () {
      setMic(false);
      showError('The microphone did not catch that. Type the verse instead.');
    };
    mic.addEventListener('click', function () {
      if (!recognition || busy) return;
      if (mic.getAttribute('aria-pressed') === 'true') {
        recognition.stop();
        setMic(false);
        return;
      }
      showError('');
      micBase = verse.value || '';
      try {
        recognition.start();
        setMic(true);
      } catch (err) {
        setMic(false);
        showError('The microphone did not start. Type the verse instead.');
      }
    });
  }

  function voiceScore(item) {
    var name = String(item.name || '').toLowerCase();
    var lang = String(item.lang || '').toLowerCase();
    if (lang.indexOf('en') !== 0) return -1;
    var score = lang.indexOf('en-us') === 0 ? 4 : 1;
    if (/female|samantha|victoria|karen|moira|fiona|zira|susan|allison|ava|serena|nicky|kathy|salli/.test(name)) score -= 12;
    if (/male/.test(name)) score += 6;
    if (/aaron|alex|daniel|guy|david/.test(name)) score += 8;
    if (/fred|ralph|arthur|albert|reed|evan|nathan/.test(name)) score += 4;
    return score;
  }

  function rapVoice() {
    if (!window.speechSynthesis || !window.speechSynthesis.getVoices) return null;
    var list = window.speechSynthesis.getVoices() || [];
    var best = null;
    var bestScore = -1;
    var i;
    for (i = 0; i < list.length; i += 1) {
      var score = voiceScore(list[i]);
      if (score > bestScore) {
        bestScore = score;
        best = list[i];
      }
    }
    return bestScore > 0 ? best : null;
  }

  function makeUtterance(text) {
    var utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = 1.15;
    utterance.pitch = 0.95;
    var voice = rapVoice();
    if (voice) utterance.voice = voice;
    return utterance;
  }

  function primeSpeech() {
    if (muted || !window.speechSynthesis) return;
    try {
      var blip = new SpeechSynthesisUtterance('\u200b');
      blip.volume = 0;
      blip.rate = 1.15;
      window.speechSynthesis.speak(blip);
    } catch (err) {}
  }

  function speak(text) {
    if (!window.speechSynthesis || !text) return;
    window.speechSynthesis.cancel();
    plain(text).split('\n').forEach(function (line) {
      var trimmed = line.trim();
      if (!trimmed) return;
      window.speechSynthesis.speak(makeUtterance(trimmed));
    });
  }

  function speakLine(text, done) {
    if (muted || !window.speechSynthesis || !text) {
      if (done) done();
      return;
    }
    var finished = false;
    var backup = 0;
    function finish() {
      if (finished) return;
      finished = true;
      window.clearTimeout(backup);
      if (done) done();
    }
    var utterance = makeUtterance(text);
    utterance.onend = finish;
    utterance.onerror = finish;
    backup = window.setTimeout(finish, Math.min(8000, 800 + text.length * 55));
    try {
      window.speechSynthesis.speak(utterance);
    } catch (err) {
      finish();
    }
  }

  function setMute(on) {
    muted = on;
    if (muteBtn) {
      muteBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      muteBtn.textContent = on ? 'Muted' : 'Sound on';
    }
    if (on && window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); } catch (err) {}
    }
  }

  function cardFor(role, lines) {
    var item = document.createElement('li');
    item.className = 'bt-card ' + (role === 'ai' ? 'is-bot' : 'is-you');
    var who = document.createElement('p');
    who.className = 'bt-who';
    who.textContent = role === 'ai' ? 'Bot' : 'You';
    var body = document.createElement('div');
    body.className = 'bt-lines';
    lines.forEach(function (line) {
      var p = document.createElement('p');
      p.textContent = line;
      body.appendChild(p);
    });
    item.appendChild(who);
    item.appendChild(body);
    if (role === 'ai' && window.speechSynthesis) {
      var read = document.createElement('button');
      read.type = 'button';
      read.className = 'bt-read';
      read.textContent = 'Read aloud';
      read.addEventListener('click', function () { speak(lines.join('\n')); });
      item.appendChild(read);
    }
    return item;
  }

  function paintThread() {
    if (!thread) return;
    thread.textContent = '';
    verses.forEach(function (item) {
      var lines = String(item.text || '').split('\n').filter(function (line) { return line.trim(); });
      thread.appendChild(cardFor(item.role, lines.length ? lines : ['']));
    });
  }

  function revealBot(text) {
    var lines = plain(text).split('\n').filter(function (line) { return line.trim(); });
    if (!lines.length) lines = [plain(text)];
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var item = cardFor('ai', []);
    var body = item.querySelector('.bt-lines');
    var gen = speakGen;
    if (thread) thread.appendChild(item);
    function addLine(index) {
      if (gen !== speakGen) return;
      if (index >= lines.length) {
        try { item.scrollIntoView({ block: 'nearest' }); } catch (err) {}
        return;
      }
      var p = document.createElement('p');
      p.textContent = lines[index];
      body.appendChild(p);
      function next() { addLine(index + 1); }
      if (reduce || muted || !window.speechSynthesis) {
        revealTimer = window.setTimeout(next, reduce ? 0 : 280);
        return;
      }
      speakLine(lines[index], next);
    }
    addLine(0);
  }

  function syncForm() {
    var done = finished();
    if (form) form.hidden = done;
    if (endEl) endEl.hidden = !done;
    if (submit) submit.disabled = busy;
    if (verse) verse.disabled = busy;
    if (mic) mic.disabled = busy;
    setHud();
  }

  function transcriptPayload() {
    return verses.map(function (item) {
      return { role: item.role, text: item.text, preview: false };
    });
  }

  async function askBot() {
    var response = await fetch('/api/battle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        rounds: ROUNDS,
        vibe: 'friendly',
        starter: 'human',
        topic: 'Verse for verse. Answer what they just said.',
        beat: 'boom-bap',
        energy: 'high',
        name: '',
        variant: 0,
        transcript: transcriptPayload(),
        company_website: honey ? honey.value : '',
        turnstile_token: turnstileToken
      })
    });
    var data = await response.json().catch(function () { return {}; });
    if (!response.ok || !data.ok || !data.verse) {
      throw new Error(data.error || 'The bot did not answer. Try again.');
    }
    return plain(data.verse);
  }

  async function sendVerse(event) {
    if (event) event.preventDefault();
    if (busy || finished()) return;
    var text = String(verse && verse.value || '').replace(/\r\n/g, '\n').trim();
    if (!text) {
      showError('Type or say a verse first.');
      return;
    }
    if (recognition && mic && mic.getAttribute('aria-pressed') === 'true') {
      try { recognition.stop(); } catch (err) {}
      setMic(false);
    }
    busy = true;
    showError('');
    speakGen += 1;
    if (window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); } catch (err) {}
    }
    primeSpeech();
    verses.push({ role: 'human', text: text });
    if (verse) verse.value = '';
    paintThread();
    syncForm();
    try {
      var reply = await askBot();
      verses.push({ role: 'ai', text: reply });
      revealBot(reply);
    } catch (err) {
      verses.pop();
      paintThread();
      if (verse) verse.value = text;
      showError(err && err.message ? err.message : 'The bot did not answer. Try again.');
    } finally {
      busy = false;
      syncForm();
    }
  }

  function shareText() {
    return verses.map(function (item) {
      return (item.role === 'ai' ? 'Bot' : 'You') + '\n' + item.text;
    }).join('\n\n');
  }

  function shareBattle() {
    var text = shareText();
    if (!text) return;
    if (navigator.share) {
      navigator.share({ title: 'Battle the bot', text: text }).catch(function () {});
      return;
    }
    function done() {
      if (!shareBtn) return;
      var previous = shareBtn.textContent;
      shareBtn.textContent = 'Copied';
      window.setTimeout(function () { shareBtn.textContent = previous; }, 1400);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () {});
      return;
    }
    done();
  }

  function resetBattle() {
    window.clearTimeout(revealTimer);
    speakGen += 1;
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    verses = [];
    busy = false;
    if (verse) verse.value = '';
    showError('');
    if (thread) thread.textContent = '';
    syncForm();
    try { if (verse) verse.focus(); } catch (err) {}
  }

  function mountTurnstile() {
    if (!turnstileHost) return;
    fetch('/api/song-helper?action=status').then(function (response) {
      if (!response.ok) throw new Error('status');
      return response.json();
    }).then(function (pageStatus) {
      if (!pageStatus || !pageStatus.turnstile || !pageStatus.turnstileSiteKey) {
        turnstileHost.hidden = true;
        return;
      }
      turnstileHost.hidden = false;
      var script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
      script.async = true;
      script.onload = function () {
        if (!window.turnstile) return;
        window.turnstile.render(turnstileHost, {
          sitekey: pageStatus.turnstileSiteKey,
          callback: function (token) { turnstileToken = token; }
        });
      };
      document.head.appendChild(script);
    }).catch(function () {
      turnstileHost.hidden = true;
    });
  }

  if (form) form.addEventListener('submit', sendVerse);
  if (againBtn) againBtn.addEventListener('click', resetBattle);
  if (shareBtn) shareBtn.addEventListener('click', shareBattle);
  if (muteBtn) {
    if (!window.speechSynthesis) muteBtn.hidden = true;
    muteBtn.addEventListener('click', function () {
      setMute(!muted);
      if (!muted) primeSpeech();
    });
  }
  if (window.speechSynthesis) {
    window.speechSynthesis.addEventListener('voiceschanged', function () { rapVoice(); });
  }
  bindMic();
  mountTurnstile();
  syncForm();
}());
