(function () {
  'use strict';
  // Ask Plai: floating text chat on every page. Plai answers about what is on this screen.
  if (window.__plaiAsk) return; window.__plaiAsk = true;
  try { if (window.parent && window.parent !== window) return; } catch (e) {}
  var ENDPOINT = '/api/song-helper?action=plai-ask';
  var history = [];
  var FILM_KEY = 'plai-film';
  function filmOn() {
    try {
      var params = new URLSearchParams(window.location.search);
      if (params.get('film') === '1') sessionStorage.setItem(FILM_KEY, '1');
      if (sessionStorage.getItem(FILM_KEY) === '1') {
        document.documentElement.classList.add('plai-film');
        return true;
      }
    } catch (e) {}
    return false;
  }
  var filming = filmOn();
  var css = '#plai-ask-btn{position:fixed;right:max(12px, env(safe-area-inset-right));bottom:max(12px, env(safe-area-inset-bottom));left:auto;z-index:40;display:flex;align-items:center;justify-content:center;gap:8px;width:48px;height:48px;padding:0;background:#782FB1;color:#fff;border:2px solid #F3CB47;border-radius:50%;font:800 0/1 Satoshi,system-ui,sans-serif;cursor:pointer;box-shadow:0 6px 16px rgba(120,47,177,.28)}' +
    '#plai-ask-btn .pa-face{width:28px;height:28px;border-radius:50%;background:#F3CB47;color:#161616;display:grid;place-items:center;font-size:16px}' +
    '#plai-ask-btn .pa-label{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}' +
    '@media (min-width:900px){#plai-ask-btn{width:auto;height:44px;border-radius:999px;padding:0 14px 0 8px;font-size:14px}#plai-ask-btn .pa-label{position:static;width:auto;height:auto;margin:0;overflow:visible;clip:auto}}' +
    '#plai-ask-panel{position:fixed;right:max(12px, env(safe-area-inset-right));left:auto;bottom:calc(68px + env(safe-area-inset-bottom));z-index:41;width:min(380px,calc(100vw - 24px));max-height:min(560px,calc(100vh - 120px));display:flex;flex-direction:column;background:#fff;color:#161616;border:2px solid #782FB1;border-radius:18px;box-shadow:0 10px 40px rgba(22,22,22,.16);font:15px/1.45 Satoshi,system-ui,sans-serif;overflow:hidden}' +
    '#plai-ask-panel[hidden]{display:none}#plai-ask-panel header{display:flex;justify-content:space-between;align-items:center;padding:10px 14px;background:#F7F0FB;color:#161616;font-weight:800}' +
    '#plai-ask-panel header button{background:none;border:0;color:#782FB1;font-size:20px;cursor:pointer}#pa-log{flex:1;overflow:auto;padding:12px;display:flex;flex-direction:column;gap:8px}' +
    '.pa-m{padding:8px 12px;border-radius:14px;max-width:88%;white-space:pre-wrap;color:#161616}.pa-u{align-self:flex-end;background:#782FB1;color:#fff}.pa-p{align-self:flex-start;background:#FFF8E8;border:1px solid #F3CB47;color:#161616}' +
    '#pa-form{display:flex;gap:6px;padding:10px;border-top:1px solid rgba(22,22,22,.12)}#pa-q{flex:1;background:#fff;color:#161616;border:1px solid rgba(22,22,22,.28);border-radius:10px;padding:8px}#pa-form button{background:#F3CB47;color:#161616;border:0;border-radius:10px;padding:8px 12px;font-weight:800;cursor:pointer}' +
    '.pa-chips{display:flex;flex-wrap:wrap;gap:6px}.pa-chips button{background:#fff;color:#782FB1;border:1px solid #782FB1;border-radius:99px;padding:5px 10px;font-size:13px;cursor:pointer}' +
    '@media print{#plai-ask-btn,#plai-ask-panel{display:none!important}}' +
    'html.plai-film #plai-ask-btn,html.plai-film #plai-ask-panel,html.plai-film .plai-bubble{display:none!important}' +
    'body.plai-ask-on{padding-bottom:calc(120px + env(safe-area-inset-bottom, 0px))!important}';
  function el(tag, attrs, text) { var n = document.createElement(tag); for (var k in attrs) n.setAttribute(k, attrs[k]); if (text) n.textContent = text; return n; }
  function pageContext() {
    var root = document.querySelector('main') || document.querySelector('article') || document.body;
    var clone = root.cloneNode(true);
    clone.querySelectorAll('script,style,noscript,svg,nav,footer,#plai-ask-panel,#plai-ask-btn,[aria-hidden="true"]').forEach(function (n) { n.remove(); });
    return String(clone.innerText || clone.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 3500);
  }
  function init() {
    var style = el('style'); style.textContent = css; document.head.appendChild(style);
    if (filming || document.documentElement.classList.contains('plai-film')) return;
    if (document.body) document.body.classList.add('plai-ask-on');
    var btn = el('button', { id: 'plai-ask-btn', type: 'button', 'aria-expanded': 'false', 'aria-controls': 'plai-ask-panel' });
    btn.innerHTML = '<span class="pa-face" aria-hidden="true">P</span><span class="pa-label">Ask Plai</span>';
    btn.setAttribute('aria-label', 'Ask Plai');
    var panel = el('section', { id: 'plai-ask-panel', role: 'dialog', 'aria-label': 'Ask Plai' }); panel.hidden = true;
    panel.innerHTML = '<header><span>Plai, your host</span><button type="button" aria-label="Close" id="pa-x">×</button></header><div id="pa-log" aria-live="polite"></div>' +
      '<form id="pa-form"><input type="text" name="company_website" tabindex="-1" autocomplete="off" style="display:none"><input id="pa-q" maxlength="500" placeholder="Ask about this page..." aria-label="Ask Plai a question"><button type="submit">Send</button></form>';
    document.body.appendChild(btn); document.body.appendChild(panel);
    var log = panel.querySelector('#pa-log'), q = panel.querySelector('#pa-q'), form = panel.querySelector('#pa-form');
    function say(cls, text) { var m = el('div', { 'class': 'pa-m ' + cls }, text); log.appendChild(m); log.scrollTop = log.scrollHeight; return m; }
    function ask(text) {
      text = String(text || '').trim(); if (!text) return;
      say('pa-u', text); var wait = say('pa-p', 'Plai is thinking...');
      fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question: text, title: document.title, path: location.pathname, context: pageContext(), history: history.slice(-6), company_website: form.company_website.value }) })
        .then(function (r) { return r.json().catch(function () { return {}; }); })
        .then(function (d) { var a = (d && (d.reply || d.error)) || 'Plai did not answer. Try again.'; wait.textContent = a; history.push({ role: 'user', content: text }, { role: 'assistant', content: a }); })
        .catch(function () { wait.textContent = 'Network hiccup. Try again.'; });
    }
    var opened = false;
    function toggle(open) {
      panel.hidden = !open; btn.setAttribute('aria-expanded', String(open));
      if (open && !opened) {
        opened = true;
        say('pa-p', 'Hi, I\'m Plai! Ask me anything about this page, or tap one:');
        var chips = el('div', { 'class': 'pa-chips' });
        ['Explain this page', 'What should I do next?', 'How does this work?'].forEach(function (c) { var b = el('button', { type: 'button' }, c); b.onclick = function () { ask(c); }; chips.appendChild(b); });
        log.appendChild(chips);
      }
      if (open) q.focus();
    }
    btn.onclick = function () { toggle(panel.hidden); };
    panel.querySelector('#pa-x').onclick = function () { toggle(false); btn.focus(); };
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) toggle(false); });
    form.onsubmit = function (e) { e.preventDefault(); var t = q.value; q.value = ''; ask(t); };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
