(function () {
  'use strict';

  var form = document.getElementById('bt-form');
  var verse = document.getElementById('bt-verse');
  var mic = document.getElementById('bt-mic');
  var submit = document.getElementById('bt-submit');
  var error = document.getElementById('bt-error');
  var reply = document.getElementById('bt-reply');
  var comeback = document.getElementById('bt-comeback');
  var note = document.getElementById('bt-note');
  var readBtn = document.getElementById('bt-read');
  var honey = document.getElementById('bt-honey');
  var turnstileHost = document.getElementById('bt-turnstile');
  var turnstileToken = '';
  var busy = false;
  var lastVerse = '';
  var recognition = null;
  var micBase = '';

  function showError(text) {
    if (!error) return;
    error.hidden = !text;
    error.textContent = text || '';
  }

  function SpeechCtor() {
    return window.SpeechRecognition || window.webkitSpeechRecognition || null;
  }

  function setMic(on) {
    if (!mic) return;
    mic.setAttribute('aria-pressed', on ? 'true' : 'false');
    mic.setAttribute('aria-label', on ? 'Stop speaking' : 'Speak your verse');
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
      for (i = 0; i < event.results.length; i += 1) {
        said += event.results[i][0].transcript;
      }
      var prefix = micBase ? micBase.replace(/\s+$/, '') + ' ' : '';
      verse.value = (prefix + said).replace(/^\s+/, '').slice(0, 1600);
    };
    recognition.onend = function () { setMic(false); };
    recognition.onerror = function () {
      setMic(false);
      showError('The microphone did not catch that. Type the verse instead.');
    };
    mic.addEventListener('click', function () {
      if (!recognition) return;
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

  function speak(text) {
    if (!window.speechSynthesis || !text) return;
    window.speechSynthesis.cancel();
    var utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    window.speechSynthesis.speak(utterance);
  }

  function showReply(text, notice) {
    lastVerse = String(text || '').replace(/[\u2014\u2013]/g, ',');
    if (comeback) comeback.textContent = lastVerse;
    if (note) {
      var keep = notice && !/grok|suno|credit/i.test(notice) ? notice : '';
      note.hidden = !keep;
      note.textContent = keep;
    }
    if (reply) reply.hidden = !lastVerse;
    if (readBtn) readBtn.hidden = !lastVerse || !window.speechSynthesis;
  }

  async function sendVerse(event) {
    if (event) event.preventDefault();
    if (busy) return;
    var text = String(verse && verse.value || '').replace(/\r\n/g, '\n').trim();
    if (!text) {
      showError('Type or say a verse first.');
      return;
    }
    busy = true;
    if (submit) submit.disabled = true;
    showError('');
    try {
      var response = await fetch('/api/battle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rounds: 2,
          vibe: 'roast',
          starter: 'human',
          topic: 'Battle rap only. Short punchy rhymes. Playful clean roast. No poem.',
          beat: 'boom-bap',
          energy: 'high',
          name: '',
          variant: 0,
          transcript: [{ role: 'human', text: text }],
          company_website: honey ? honey.value : '',
          turnstile_token: turnstileToken
        })
      });
      var data = await response.json().catch(function () { return {}; });
      if (!response.ok || !data.ok || !data.verse) {
        showError(data.error || 'The bot did not answer. Try again.');
        return;
      }
      showReply(data.verse, data.notice || '');
    } catch (err) {
      showError('The bot did not answer. Check the connection and try again.');
    } finally {
      busy = false;
      if (submit) submit.disabled = false;
    }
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
  if (readBtn) {
    readBtn.hidden = !window.speechSynthesis;
    readBtn.addEventListener('click', function () { speak(lastVerse); });
  }
  bindMic();
  mountTurnstile();
}());
