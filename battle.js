(function () {
  'use strict';

  var ROUNDS = 3;
  var REMIX_CAP = 3;
  var REMIXES = [
    { label: 'More personal', instruction: 'Flip their exact lines back. No insults about real identity.' },
    { label: 'Less personal', instruction: 'General wordplay only. Nothing aimed at their specifics.' },
    { label: 'Harder', instruction: 'Sharper punchlines.' },
    { label: 'Funnier', instruction: 'More jokes, lighter.' },
    { label: 'Shorter', instruction: 'Write exactly 4 lines.' },
    { label: 'Switch the flow', instruction: 'Different rhythm and rhyme pattern.' }
  ];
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
  var primed = false;
  var readToken = 0;
  var activeRead = null;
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
    else if (busy) turnEl.textContent = "BYTE's turn";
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

  function listedVoices() {
    if (!window.speechSynthesis || !window.speechSynthesis.getVoices) return [];
    try { return window.speechSynthesis.getVoices() || []; } catch (err) { return []; }
  }

  function rapVoice() {
    var list = listedVoices();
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

  function youVoice() {
    var rap = rapVoice();
    var list = listedVoices();
    var other = null;
    var i;
    for (i = 0; i < list.length; i += 1) {
      if (rap && list[i] === rap) continue;
      if (String(list[i].lang || '').toLowerCase().indexOf('en') !== 0) continue;
      var name = String(list[i].name || '').toLowerCase();
      if (/female|samantha|victoria|karen|moira|fiona|zira|susan|allison|ava|serena|nicky/.test(name)) return list[i];
      if (!other) other = list[i];
    }
    return other;
  }

  function makeUtterance(text, kind) {
    var utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    var voice = null;
    if (kind === 'you') {
      utterance.rate = 1.05;
      utterance.pitch = 1.2;
      voice = youVoice();
    } else {
      utterance.rate = 1.15;
      utterance.pitch = 0.95;
      voice = rapVoice();
    }
    if (voice) {
      try { utterance.voice = voice; } catch (err) {}
    }
    return utterance;
  }

  function resetReadButtons() {
    activeRead = null;
    if (!thread) return;
    thread.querySelectorAll('.bt-read').forEach(function (btn) {
      btn.textContent = 'Read aloud';
      btn.setAttribute('aria-pressed', 'false');
    });
  }

  function stopSpeaking() {
    readToken += 1;
    try {
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
        if (window.speechSynthesis.paused && window.speechSynthesis.resume) window.speechSynthesis.resume();
      }
    } catch (err) {}
    resetReadButtons();
  }

  function primeSpeech() {
    if (primed || !window.speechSynthesis) return;
    primed = true;
    try {
      var synth = window.speechSynthesis;
      if (synth.paused && synth.resume) synth.resume();
      var blip = new SpeechSynthesisUtterance(' ');
      blip.volume = 0.01;
      blip.rate = 1.15;
      synth.speak(blip);
    } catch (err) {
      primed = false;
    }
  }

  function speakNow(text, kind, button) {
    var synth = window.speechSynthesis;
    if (!synth || !text) return;
    if (muted) setMute(false);
    var lines = plain(text).split('\n').map(function (line) { return line.trim(); }).filter(function (line) { return line; });
    if (!lines.length) return;
    readToken += 1;
    var token = readToken;
    try { synth.cancel(); } catch (err) {}
    try { if (synth.paused && synth.resume) synth.resume(); } catch (err) {}
    resetReadButtons();
    activeRead = button || null;
    if (button) {
      button.textContent = 'Stop';
      button.setAttribute('aria-pressed', 'true');
    }
    var left = lines.length;
    function oneDone() {
      left -= 1;
      if (token !== readToken) return;
      if (left <= 0) resetReadButtons();
    }
    var i;
    for (i = 0; i < lines.length; i += 1) {
      var utterance = makeUtterance(lines[i], kind);
      utterance.onend = oneDone;
      utterance.onerror = oneDone;
      synth.speak(utterance);
    }
  }

  function speakLine(text, done) {
    var settled = false;
    var backup = 0;
    function finish() {
      if (settled) return;
      settled = true;
      window.clearTimeout(backup);
      if (done) done();
    }
    if (activeRead || muted || !window.speechSynthesis || !text) {
      revealTimer = window.setTimeout(finish, 280);
      return;
    }
    var synth = window.speechSynthesis;
    var utterance = makeUtterance(text, 'byte');
    backup = window.setTimeout(finish, Math.min(8000, 800 + text.length * 55));
    utterance.onend = finish;
    utterance.onerror = function () {
      if (settled) return;
      settled = true;
      window.clearTimeout(backup);
      revealTimer = window.setTimeout(function () { if (done) done(); }, 280);
    };
    try {
      if (synth.paused && synth.resume) synth.resume();
      synth.speak(utterance);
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
    if (on) stopSpeaking();
  }

  function verseLines(text) {
    var lines = plain(text).split('\n').filter(function (line) { return line.trim(); });
    return lines.length ? lines : [plain(text)];
  }

  function closeChips() {
    if (!thread) return;
    thread.querySelectorAll('.bt-chips').forEach(function (box) { box.hidden = true; });
    thread.querySelectorAll('.bt-plus').forEach(function (btn) {
      btn.setAttribute('aria-expanded', 'false');
    });
  }

  function attachRemix(item, index) {
    var verse = verses[index];
    var old = item.querySelector('.bt-remix');
    if (old) old.remove();
    if (!verse || verse.role !== 'ai' || (verse.remixes || 0) >= REMIX_CAP) return;
    var wrap = document.createElement('div');
    wrap.className = 'bt-remix';
    var plus = document.createElement('button');
    plus.type = 'button';
    plus.className = 'bt-plus';
    plus.textContent = '+';
    plus.setAttribute('aria-label', 'Remix this verse');
    plus.setAttribute('aria-expanded', 'false');
    var chips = document.createElement('div');
    chips.className = 'bt-chips';
    chips.hidden = true;
    REMIXES.forEach(function (chip) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bt-chip';
      btn.textContent = chip.label;
      btn.addEventListener('click', function () { remixVerse(index, chip); });
      chips.appendChild(btn);
    });
    plus.addEventListener('click', function () {
      if (busy) return;
      var opening = chips.hidden;
      closeChips();
      if (opening) {
        chips.hidden = false;
        plus.setAttribute('aria-expanded', 'true');
        try { chips.scrollIntoView({ block: 'center' }); } catch (err) {}
      }
    });
    wrap.appendChild(plus);
    wrap.appendChild(chips);
    item.appendChild(wrap);
  }

  function cardFor(role, lines, index) {
    var item = document.createElement('li');
    item.className = 'bt-card ' + (role === 'ai' ? 'is-bot' : 'is-you');
    var who = document.createElement('p');
    who.className = 'bt-who';
    who.textContent = role === 'ai' ? 'BYTE' : 'You';
    var body = document.createElement('div');
    body.className = 'bt-lines';
    lines.forEach(function (line) {
      var p = document.createElement('p');
      p.textContent = line;
      body.appendChild(p);
    });
    item.appendChild(who);
    item.appendChild(body);
    if (window.speechSynthesis) {
      var read = document.createElement('button');
      read.type = 'button';
      read.className = 'bt-read';
      read.textContent = 'Read aloud';
      read.setAttribute('aria-pressed', 'false');
      read.addEventListener('click', function () {
        var current = verses[index];
        var text = current ? current.text : lines.join('\n');
        if (activeRead === read) {
          stopSpeaking();
          return;
        }
        speakNow(text, role === 'ai' ? 'byte' : 'you', read);
      });
      item.appendChild(read);
    }
    if (role === 'ai' && lines.length) attachRemix(item, index);
    return item;
  }

  function paintThread() {
    if (!thread) return;
    thread.textContent = '';
    verses.forEach(function (item, index) {
      var lines = String(item.text || '').split('\n').filter(function (line) { return line.trim(); });
      thread.appendChild(cardFor(item.role, lines.length ? lines : [''], index));
    });
  }

  function revealBot(text, index, existing) {
    var lines = verseLines(text);
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var item = existing || cardFor('ai', [], index);
    var body = item.querySelector('.bt-lines');
    var gen = speakGen;
    if (body) body.textContent = '';
    var oldRemix = item.querySelector('.bt-remix');
    if (oldRemix) oldRemix.remove();
    if (!existing && thread) thread.appendChild(item);
    function addLine(lineIndex) {
      if (gen !== speakGen) return;
      if (lineIndex >= lines.length) {
        attachRemix(item, index);
        syncForm();
        try { item.scrollIntoView({ block: 'nearest' }); } catch (err) {}
        return;
      }
      var p = document.createElement('p');
      p.textContent = lines[lineIndex];
      body.appendChild(p);
      function next() { addLine(lineIndex + 1); }
      if (reduce || muted || !window.speechSynthesis) {
        revealTimer = window.setTimeout(next, reduce ? 0 : 280);
        return;
      }
      speakLine(lines[lineIndex], next);
    }
    addLine(0);
    return item;
  }

  function syncForm() {
    var done = finished();
    if (form) form.hidden = done;
    if (endEl) endEl.hidden = !done;
    if (submit) submit.disabled = busy;
    if (verse) verse.disabled = busy;
    if (mic) mic.disabled = busy;
    if (thread) {
      thread.querySelectorAll('.bt-plus, .bt-chip').forEach(function (btn) { btn.disabled = busy; });
    }
    setHud();
  }

  function transcriptPayload() {
    return verses.map(function (item) {
      return { role: item.role, text: item.text, preview: false };
    });
  }

  function withSignoff(text) {
    var lines = plain(text).split('\n').map(function (line) { return line.trim(); }).filter(function (line) { return line; });
    if (!lines.length) return 'Your turn.';
    if (/^your turn\.?$/i.test(lines[lines.length - 1])) {
      lines[lines.length - 1] = 'Your turn.';
      return lines.join('\n');
    }
    lines.push('Your turn.');
    return lines.join('\n');
  }

  function topicFor(instruction) {
    var topic = instruction
      ? ('BYTE, clean comeback. ' + instruction)
      : "BYTE is PLAI's sparring partner. Playful comeback, never mean. Answer their verse.";
    return topic.length > 120 ? topic.slice(0, 120) : topic;
  }

  async function askBot(options) {
    var opts = options || {};
    var response = await fetch('/api/battle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        rounds: ROUNDS,
        vibe: 'friendly',
        starter: 'human',
        topic: opts.topic || topicFor(''),
        beat: 'boom-bap',
        energy: 'high',
        name: '',
        variant: opts.variant || 0,
        transcript: opts.transcript || transcriptPayload(),
        company_website: honey ? honey.value : '',
        turnstile_token: turnstileToken
      })
    });
    var data = await response.json().catch(function () { return {}; });
    if (!response.ok || !data.ok || !data.verse) {
      throw new Error(data.error || 'The bot did not answer. Try again.');
    }
    return withSignoff(data.verse);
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
      verses.push({ role: 'ai', text: reply, remixes: 0 });
      revealBot(reply, verses.length - 1);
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

  async function remixVerse(index, chip) {
    var verse = verses[index];
    if (busy || !verse || verse.role !== 'ai' || (verse.remixes || 0) >= REMIX_CAP) return;
    var prior = verses.slice(0, index);
    var last = prior[prior.length - 1];
    if (!last || last.role !== 'human') {
      showError('The bot did not answer. Try again.');
      return;
    }
    busy = true;
    showError('');
    closeChips();
    speakGen += 1;
    if (window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); } catch (err) {}
    }
    primeSpeech();
    syncForm();
    try {
      var reply = await askBot({
        topic: topicFor(chip.instruction),
        variant: (verse.remixes || 0) + 1,
        transcript: prior.map(function (item) {
          return { role: item.role, text: item.text, preview: false };
        })
      });
      verse.text = reply;
      verse.remixes = (verse.remixes || 0) + 1;
      var card = thread && thread.children[index];
      if (card) revealBot(reply, index, card);
      else paintThread();
    } catch (err) {
      showError(err && err.message ? err.message : 'The bot did not answer. Try again.');
    } finally {
      busy = false;
      syncForm();
    }
  }

  function shareText() {
    return verses.map(function (item) {
      return (item.role === 'ai' ? 'BYTE' : 'You') + '\n' + item.text;
    }).join('\n\n');
  }

  function shareBattle() {
    var text = shareText();
    if (!text) return;
    if (navigator.share) {
      navigator.share({ title: 'Battle BYTE', text: text }).catch(function () {});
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
  document.addEventListener('pointerdown', function () {
    if (!muted) primeSpeech();
  }, true);
  if (window.speechSynthesis) {
    window.speechSynthesis.addEventListener('voiceschanged', function () { listedVoices(); });
    window.speechSynthesis.onvoiceschanged = function () { listedVoices(); };
    listedVoices();
  }
  bindMic();
  mountTurnstile();
  syncForm();
}());
