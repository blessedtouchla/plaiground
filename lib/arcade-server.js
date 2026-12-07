'use strict';
/*
 * Server side of the public Song Helper Arcade at /song-helper. Called from api/song-helper.js (no new api/ file).
 * The xAI key stays on the server (lib/xai-client). Credits are counted on the page, like the v3 preview.
 */
const A = require('./arcade');
const xai = require('./xai-client');
const guard = require('./song-guard');
const parodyV2 = require('./parody-v2');
const artistDev = require('./artist-dev');
const MOD = require('./modernize');

const PAGE_HTML = [
  '<!DOCTYPE html>',
  '<html lang="en">',
  '<head>',
  '  <meta charset="UTF-8" />',
  '  <meta name="viewport" content="width=device-width, initial-scale=1.0" />',
  '  <link rel="icon" href="/favicon.ico" sizes="any" />',
  '  <link rel="apple-touch-icon" href="/apple-touch-icon.png" />',
  '  <title>Genre Arcade: Pick a Genre, Play a Writing Game | PLAIGROUND</title>',
  '  <meta name="description" content="The genre arcade is plai\'s interactive writing game page. Walk genre roads, pick a writing game, and follow mentor tips from Plai as you build a song. For the AI lyrics generator, open Song Lab." />',
  '  <link rel="canonical" href="https://www.wannaplai.com/song-helper" />',
  '  <meta property="og:url" content="https://www.wannaplai.com/song-helper" />',
  '  <meta name="referrer" content="no-referrer" />',
  '  <link rel="preconnect" href="https://fonts.googleapis.com" />',
  '  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />',
  '  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap" />',
  '  <link rel="stylesheet" href="/song-helper-v3.css?v=20261018h1" />',
  '  <link rel="stylesheet" href="/arcade.css?v=20261119couch4" />',
  '  <script>window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments);};</script>',
  '  <script defer src="/_vercel/insights/script.js"></script>',
  '  <script src="/funnel-analytics.js?v=20261111funnel"></script>',
  '</head>',
  '<body class="song-lab">',
  '  <header class="arc-index">',
  '    <h1>Genre arcade and writing studio</h1>',
  '    <p>Walk a genre road, start a writing game, and take mentor tips from Plai while you build the song. For a straight lyrics draft, open the <a href="/song-lab">AI lyrics generator</a>.</p>',
  '    <p class="sh-age">You must be 18+ to use this page.</p>',
  '  </header>',
  '  <main class="v3-app arc-app" id="arc"></main>',
  '  <script src="/lib/fan-song.js?v=20261020r1"></script>',
  '  <script src="/lib/prompt-check.js?v=20261022flip"></script>',
  '  <script src="/lib/slang-mode.js?v=20261022fixbugs"></script>',
  '  <script src="/lib/song-modes.js?v=20261102t3"></script>',
  '  <script src="/lib/modernize.js?v=20261119phase1b"></script>',
  '  <script src="/lib/arcade.js?v=20261119couch4"></script>',
  '  <script src="/membership.js?v=20261121entry"></script>',
  '  <script src="/arcade.js?v=20261121entry"></script>',
  '</body>',
  '</html>',
  '',
].join('\n');

function model() { return xai.chatModel('grok-4.20-0309-non-reasoning'); }

async function chat(system, user, maxTokens, temp) {
  const r = await xai.chat({
    model: model(),
    temperature: typeof temp === 'number' ? temp : 0.8,
    max_tokens: maxTokens || 1400,
    timeoutMs: 25000,
    messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
  });
  return String(r.content || '');
}

function bad(error, status) { return { status: status || 400, body: { ok: false, error } }; }
function ok(body) { return { status: 200, body: Object.assign({ ok: true }, body) }; }
function state(body) {
  const s = (body && body.state && typeof body.state === 'object') ? body.state : {};
  return A.prepareIdeaState(s);
}

function inputGate(s, text) {
  const g = guard.contentFilter(text, { allowVoice: false });
  if (!g.ok) return g;
  return A.checkInput(s, text);
}
function crisisExtra(text) { return A.crisis(text) ? { crisis: A.CRISIS } : {}; }
function allText(s, extra) { return [JSON.stringify(s.answers || {}), (s.built || []).join('\n'), s.title || '', extra || ''].join('\n'); }

function lines3(text) {
  return String(text || '').split('\n').map((l) => l.replace(/^[\d\-*.)\s]+/, '').replace(/^"|"$/g, '').trim())
    .filter((l) => l && !/^\[/.test(l)).slice(0, 3);
}

async function celebResearch(s) {
  const a = s.answers || {};
  const name = String(a.name || '').trim().slice(0, 100);
  if (!name) return bad('Who are we roasting?');
  const g = inputGate(s, name);
  if (!g.ok) return bad(g.error);
  const sample = { persona: name + ', as the public knows them', songs: ['Their biggest hit (the one everyone knows)'], brand: ['The signature look'], moments: ['The moment that went viral'], jokes: ['The running joke fans make'], career: ['The pivot nobody saw coming'] };
  const pack = (d) => {
    const clean = (v, n) => (Array.isArray(v) ? v : (v ? [v] : [])).slice(0, n).map((t) => A.scrubOutput(String(t).slice(0, 160), Object.assign({}, s, { type: 'roast' }))).filter(Boolean);
    const r = { persona: clean(d.persona, 1)[0] || '', songs: clean(d.songs, 6), brand: clean(d.brand, 4), moments: clean(d.moments, 5), jokes: clean(d.jokes, 5), career: clean(d.career, 5), sound: A.normalizeSound(d.sound, [name]) };
    r.topics = [r.persona].concat(r.songs.slice(0, 2), r.moments.slice(0, 2), r.jokes.slice(0, 2)).filter(Boolean);
    return r;
  };
  if (!xai.configured()) return ok({ sample: true, notice: A.SAMPLE_NOTICE, research: pack(sample) });
  try {
    const raw = await chat('You are a comedy roast researcher. Public, widely reported facts only. Never quote lyrics. JSON only.', A.celebResearchPrompt(name), 900, 0.4);
    const m = raw.match(/\{[\s\S]*\}/);
    const d = m ? JSON.parse(m[0]) : null;
    if (!d) throw new Error('parse');
    return ok({ sample: false, research: pack(d) });
  } catch (e) {
    return ok({ sample: true, notice: 'Research is busy, so here are starter ideas.', research: pack(sample) });
  }
}

async function research(body) {
  const s = state(body);
  if (s.sub === 'celeb') return celebResearch(s);
  const a = s.answers || {};
  const song = String(a.song || '').trim().slice(0, 100);
  const artist = String(a.artist || '').trim().slice(0, 100);
  if (!song) return bad('What song are we flipping?');
  const g = inputGate(s, song + ' ' + artist);
  if (!g.ok) return bad(g.error);
  if (!xai.configured()) {
    return ok({ sample: true, notice: A.SAMPLE_NOTICE, research: {
      topics: ['The big boast in the hook', 'How the singer says they do not care', 'The flashy scene everyone remembers', 'The story beat in verse 2'],
      angles: A.parodyAngles(song, artist),
      sound: null,
    } });
  }
  try {
    const raw = await chat('You are a music researcher. Never quote lyrics. JSON only.', A.researchPrompt(song, artist), 700, 0.3);
    const m = raw.match(/\{[\s\S]*\}/);
    const data = m ? JSON.parse(m[0]) : null;
    if (!data || !Array.isArray(data.topics)) throw new Error('parse');
    const names = [song, artist];
    const sound = A.normalizeSound(data.sound, names);
    return ok({ sample: false, research: {
      topics: data.topics.slice(0, 5).map((t) => A.scrubOutput(String(t).slice(0, 160), s)).filter(Boolean),
      angles: A.normalizeAngles(data.angles, song, artist).map((t, i) => A.scrubOutput(String(t).slice(0, 140), s) || A.parodyAngles(song, artist)[i]),
      sound,
    } });
  } catch (e) {
    return ok({ sample: true, notice: 'Research is busy, so here are starter ideas.', research: { topics: ['The hook\'s big claim', 'The attitude in the verses', 'The famous moment'], angles: A.parodyAngles(song, artist), sound: null } });
  }
}

async function lineOptions(body) {
  const s = state(body);
  if (s.aiLevel === 'human') return bad('Me, all me mode has no Plai lines.');
  const g = inputGate(s, allText(s));
  if (!g.ok) return bad(g.error);
  const slot = String(body.slot || 'chorus').slice(0, 30);
  if (!xai.configured()) return ok({ sample: true, notice: A.SAMPLE_NOTICE, lines: A.finishNextLines(A.sampleLines(s, slot), s, slot, body.left) });
  try {
    const raw = await chat(A.baseRules ? A.baseRules(s) : A.BASE_RULES, A.nextLinePrompt(s, slot, body.left), 300, 0.85);
    let got = A.parseNextLines(raw).map((l) => A.scrubOutput(l, s));
    if (!got.filter(Boolean).length) got = lines3(raw).map((l) => A.scrubOutput(l, s));
    const fresh = A.dedupeLines(got.filter(Boolean).map((l) => l.split(' / ')[0]), s.built || []);
    if (fresh.length < 3) {
      // The model echoed the song. Ask once more, naming the lines it must not reuse.
      const retry = await chat(A.BASE_RULES, A.nextLinePrompt(s, slot, body.left) + '\nYour last try repeated lines already in the song. Every option must use NEW words and NEW images. Do not reuse: ' + (s.built || []).join(' | '), 300, 0.95);
      got = got.concat(A.parseNextLines(retry).map((l) => A.scrubOutput(l, s)));
    }
    got = A.finishNextLines(got, s, slot, body.left);
    return ok({ sample: false, lines: got });
  } catch (e) {
    return ok({ sample: true, notice: A.SAMPLE_NOTICE, lines: A.finishNextLines(A.sampleLines(s, slot), s, slot, body.left) });
  }
}

async function writeSong(body) {
  const s = state(body);
  const text = allText(s);
  const g = inputGate(s, text);
  if (!g.ok) return bad(g.error);
  const extra = crisisExtra(text);
  if (s.aiLevel === 'human') {
    // No AI call. Their own lines, in the order they built them.
    const lyrics = A.humanLyrics(s);
    if (!lyrics) return bad('Write at least one line first.');
    return ok(Object.assign({ sample: false, human: true, lyrics }, extra));
  }
  if (!xai.configured()) {
    let lyrics = A.sampleSong(s);
    if (s.type === 'parody') {
      const a = s.answers || {};
      const pack = parodyV2.package({ title: s.title || A.suggestTitle(s), originalTitle: a.song, comment: String(a.newTopic || a.angle || '').replace(/^(what it says|how it says it|the artist)\s*:\s*/i, ''), happened: (s.research && s.research.topics || []).join('. ') });
      lyrics = A.scrubOutput(parodyV2.plain(pack).replace(/\nStyle prompt[\s\S]*$/, '').replace(/^(Straight|Weird Al style mix)\n/, '').replace(/^(Intro|Verse 1|Pre-chorus|Chorus|Verse 2|Bridge|Outro)$/gm, '[$1]'), s);
    }
    lyrics = A.enforceLength(lyrics, s.length);
    return ok(Object.assign({ sample: true, notice: A.SAMPLE_NOTICE, lyrics }, extra));
  }
  try {
    let lyrics = A.scrubOutput(await chat(A.baseRules(s), A.songPrompt(s), 1400, s.sub === 'celeb' ? 0.95 : 0.8), s);
    if (!A.languageOk(lyrics, s.language)) {
      try {
        const again = A.scrubOutput(await chat(A.baseRules(s), A.songPrompt(s) + '\nThe last draft used the wrong language. Rewrite every lyric line in ' + s.language + '. Keep section tags in English. Do not add a [Title] section.', 1400, 0.4), s);
        if (A.languageOk(again, s.language)) lyrics = again;
      } catch (err) { /* keep the first draft */ }
    }
    if (s.type === 'parody' && s.answers && s.answers.song) {
      const pack = parodyV2.scrubPackage({ draft: { sections: A.splitLyrics(lyrics).map((x) => ({ label: x.label, lines: x.lines.map((t) => ({ text: t })) })) } }, { lines: '', title: s.title, originalTitle: s.answers.song });
      lyrics = pack.draft.sections.map((x) => '[' + x.label + ']\n' + x.lines.map((r) => r.text || r).join('\n')).join('\n\n');
    }
    lyrics = A.enforceLength(lyrics, s.length);
    const after = guard.contentFilter(lyrics);
    if (!after.ok || lyrics.split('\n').length < 6) throw new Error('weak');
    return ok(Object.assign({ sample: false, lyrics }, extra));
  } catch (e) {
    return ok(Object.assign({ sample: true, notice: 'The writer is busy, so here is a sample draft.', lyrics: A.sampleSong(s) }, extra));
  }
}

async function battle(body) {
  const s = state(body);
  const round = Math.max(1, Math.min(3, Number(body.round) || 1));
  const userBars = String(body.userBars || '').slice(0, 1200);
  const history = String(body.history || '').slice(0, 4000);
  const g = inputGate(s, allText(s, userBars));
  if (!g.ok) return bad(g.error);
  if (!xai.configured()) return ok({ sample: true, notice: A.SAMPLE_NOTICE, bars: A.sampleBattle(s, round) });
  try {
    const bars = A.scrubOutput(await chat(A.BASE_RULES, A.battlePrompt(s, round, userBars, history), 500), s);
    if (!guard.contentFilter(bars).ok || bars.split('\n').length < 4) throw new Error('weak');
    return ok({ sample: false, bars });
  } catch (e) {
    return ok({ sample: true, notice: A.SAMPLE_NOTICE, bars: A.sampleBattle(s, round) });
  }
}

function localFix(text) {
  const parts = artistDev.splitSong(text);
  const voice = artistDev.inferVoice(parts);
  return parts.map((p) => '[' + p.label + ']\n' + artistDev.improvePart(p.text, p.kind, voice).text).join('\n\n');
}

// Too wordy and Clean up my lines. Clean up and Trim a little only use the writer's own words
// (alignDraft rebuilds every line from them). Tighten and Cut to the bone rewrite each line shorter,
// checked line by line in code, with the delete-only line as the fallback.
async function shape(text, mode, level) {
  let sample = !xai.configured();
  const ask = async (prompt) => { if (sample) return ''; try { return await chat(A.BASE_RULES, prompt, 1400, 0.3); } catch (e) { return ''; } };
  // Step 1: structure only. Same words, same order, real line breaks.
  let draft = await ask(A.cleanupPrompt(text));
  if (!draft || draft.split('\n').length < 3) { draft = A.localLines(text); sample = true; }
  // Bars, not fragments: if the draft chopped lines very short, ask once more.
  const avgWords = (d) => { const it = A.alignDraft(text, d, true).filter((x) => x.words); return it.length ? A.countWords(text) / it.length : 0; };
  if (!sample && avgWords(draft) < 5.5) { const again = await ask(A.cleanupPrompt(text)); if (again && again.split('\n').length >= 3 && avgWords(again) > avgWords(draft)) draft = again; }
  // Tags always come from the writer's own sections, so they match run to run.
  const fresh0 = () => A.fixTags(text, A.alignDraft(text, draft, true));
  const items = fresh0();
  const base = A.draftText(items);
  if (mode === 'trim') {
    // Step 2: cut. Up to 2 tries to reach the level, only ever deleting.
    const lv = A.trimLevel(level);
    const goal = Math.round(A.countWords(base) * lv.pct / 100);
    for (let tries = 0; tries < 2 && A.cutCount(items) < goal * 0.85; tries++) {
      const now = A.draftText(items);
      const list = A.parseCutList(await ask(A.trimPrompt(now, lv.id, goal - A.cutCount(items))));
      if (list.length) A.applyCutList(items, list, goal, lv.pct >= 40 ? 0.6 : 0.7);
      else { A.applyCuts(items, A.localTrimDraft(now, lv.id)); sample = true; break; }
    }
  }
  let out = items, checks = null;
  if (mode === 'trim' && A.isRewriteLevel(level) && !sample) {
    // Step 3 (Tighten, Cut to the bone): rewrite each line shorter. Code checks every line;
    // a line that fails keeps its delete-only version from step 2.
    const lv = A.trimLevel(level);
    const fresh = fresh0;
    const targets = A.lineTargets(fresh(), lv.pct);
    let best = null;
    // Each try asks for 3 lengths per line; code keeps passing versions and picks the mix that lands
    // the song on its word goal. Lines with no passing version keep their delete-only cut. Up to 2 tries.
    const pool = {}; let retry = '';
    const goal = Math.round(A.countWords(base) * (1 - lv.pct / 100));
    for (let tries = 0; tries < 2; tries++) {
      let got = A.parseRewrites(await ask(A.rewritePrompt(fresh(), lv.id, targets, retry)));
      if (Object.keys(got).length) got = A.dropJudged(got, await ask(A.judgePrompt(fresh(), got)));
      Object.keys(got).forEach((k) => { pool[k] = (pool[k] || []).concat(got[k]); });
      if (!Object.keys(pool).length) continue;
      const cand = fresh();
      const report = A.applyRewrites(cand, items, A.chooseRewrites(fresh(), pool, targets, goal), targets);
      const song = A.checkSong(cand, A.countWords(base), lv.pct);
      best = { cand, report, song };
      if (song.onTarget) break;
      retry = report.filter((r) => !r.ok).map((r) => 'line ' + r.line).join(', ') || 'most lines';
    }
    if (best) { out = best.cand; checks = { lines: best.report, song: best.song }; }
  }
  const after = A.draftText(out);
  let notice = sample ? A.SAMPLE_NOTICE : '';
  if (checks && !sample && checks.song.after > checks.song.high) {
    const pct = Math.round((1 - A.countWords(after) / A.countWords(base)) * 100);
    notice = 'Got it ' + pct + '% shorter. Cutting more would break the lines.';
  }
  return { sample, notice, mode, level: mode === 'trim' ? A.trimLevel(level).id : '', items: out, checks, lyrics: after, structured: base, wordsBefore: A.countWords(text), wordsAfter: A.countWords(after) };
}

async function fix(body) {
  const s = state(body);
  const text = String(body.text || '').slice(0, 6000);
  if (text.trim().length < 12) return bad('Paste your song first.');
  const g = inputGate(s, text);
  if (!g.ok) return bad(g.error);
  const extra = crisisExtra(text);
  const line = String(body.line || '').slice(0, 300);
  const off = Array.isArray(body.off) ? body.off.slice(0, 7).map(String) : [];
  if (body.mode === 'trim' || body.mode === 'cleanup') return ok(Object.assign(await shape(text, body.mode, String(body.level || '')), extra));
  if (line) {
    const sample = () => [line.replace(/\b(really|just|very|so)\b\s*/ig, '').trim() || line, line.split(' ').reverse().slice(0, 3).reverse().join(' ') + ', yeah', cap(line.replace(/[.!?]+$/, '')) + ' tonight'];
    if (!xai.configured()) return ok({ sample: true, notice: A.SAMPLE_NOTICE, options: sample() });
    try {
      let got = A.parseLineOptions(await chat(A.BASE_RULES, A.fixPrompt(text, off, line, s), 300), text, line).map((l) => A.scrubOutput(l, s)).filter(Boolean);
      if (got.length < 3) got = got.concat(A.parseLineOptions(await chat(A.BASE_RULES, A.fixPrompt(text, off, line, s), 300), text, line).map((l) => A.scrubOutput(l, s))).filter((l, i, a) => l && a.indexOf(l) === i);
      if (got.length < 3) got = got.concat(sample()).slice(0, 3);
      return ok({ sample: false, options: got });
    } catch (e) {
      return ok({ sample: true, notice: A.SAMPLE_NOTICE, options: sample() });
    }
  }
  if (!xai.configured()) return ok(Object.assign({ sample: true, notice: A.SAMPLE_NOTICE, lyrics: A.scrubOutput(localFix(text), s) }, extra));
  try {
    const lyrics = A.enforceLength(A.keepUntouched(text, A.scrubOutput(await chat(A.BASE_RULES, A.fixPrompt(text, off, '', s)), s), off), s.length);
    if (lyrics.split('\n').length < 4) throw new Error('weak');
    return ok(Object.assign({ sample: false, lyrics }, extra));
  } catch (e) {
    return ok(Object.assign({ sample: true, notice: A.SAMPLE_NOTICE, lyrics: A.scrubOutput(localFix(text), s) }, extra));
  }
}
function cap(x) { x = String(x || '').trim(); return x ? x.charAt(0).toUpperCase() + x.slice(1) : ''; }

async function flip(body) {
  const s = state(body);
  s.card = 'flip';
  const text = String(body.text || '').slice(0, 6000);
  if (text.trim().length < 12) return bad('Paste your song first.');
  const g = inputGate(s, text + '\n' + JSON.stringify(s.flip || {}));
  if (!g.ok) return bad(g.error);
  const extra = crisisExtra(text);
  if (!xai.configured()) return ok(Object.assign({ sample: true, notice: A.SAMPLE_NOTICE, lyrics: A.sampleFlip(text, s) }, extra));
  try {
    const lyrics = A.scrubOutput(await chat(A.BASE_RULES, A.flipPrompt(text, s)), s);
    if (lyrics.split('\n').length < 4) throw new Error('weak');
    return ok(Object.assign({ sample: false, lyrics }, extra));
  } catch (e) {
    return ok(Object.assign({ sample: true, notice: A.SAMPLE_NOTICE, lyrics: A.sampleFlip(text, s) }, extra));
  }
}

// Flip My Song: Modernize it. Public domain text only, confirmed by the user.
function modInput(body) {
  if (!body || body.pdConfirmed !== true) return { err: bad('Confirm the source text is in the public domain first.') };
  const text = String(body.text || '').slice(0, 6000);
  const lines = MOD.sourceLines(text);
  if (lines.length < 2) return { err: bad('Paste the public domain lyrics first.') };
  const s = state(body);
  const g = inputGate(s, text + '\n' + String(body.custom || ''));
  if (!g.ok) return { err: bad(g.error) };
  return { lines, who: MOD.perspectiveText(body.perspective, body.custom), st: MOD.strength(body.strength).id, hooks: MOD.hookLines(text, String(body.title || '').slice(0, 120), Array.isArray(body.keep) ? body.keep.slice(0, 40) : []) };
}
async function modernize(body) {
  const m = modInput(body); if (m.err) return m.err;
  const done = (sample, out) => { const pairs = MOD.pairLines(m.lines, out, m.hooks, m.st); return ok(Object.assign({ sample, perspective: m.who, strength: m.st, pairs, summary: MOD.summary(pairs) }, sample ? { notice: A.SAMPLE_NOTICE } : {})); };
  if (!xai.configured()) return done(true, m.lines);
  try {
    const out = MOD.parseNumbered(await chat(MOD.RULES, MOD.prompt(m.lines, m.who, m.hooks, m.st), 1800, 0.7), m.lines.length);
    // Auto retry once for non-hook lines that came back unchanged.
    for (let i = 0; i < out.length; i++) out[i] = MOD.cleanSwaps(m.lines[i], out[i]);
    const same = m.lines.map((l, i) => i).filter((i) => !m.hooks[m.lines[i].toLowerCase()] && (!out[i] || MOD.diffWords(m.lines[i], out[i]).changedWords === 0));
    if (same.length) {
      try {
        const raw = await chat(MOD.RULES, MOD.retryPrompt(m.lines, same, m.who, m.hooks, m.st), 900, 0.9);
        const map = {};
        String(raw).split(/\r?\n/).forEach((l) => { const x = l.match(/^\s*(\d+)[.):]\s*(.+)$/); if (x) map[Number(x[1]) - 1] = x[2].replace(/^"|"$/g, '').replace(/\u2014/g, ', ').trim(); });
        same.forEach((i) => { if (map[i]) map[i] = MOD.cleanSwaps(m.lines[i], map[i]); if (map[i] && MOD.diffWords(m.lines[i], map[i]).changedWords > 0) out[i] = map[i]; });
      } catch (e) { /* keep first pass */ }
    }
    return done(false, out);
  } catch (e) {
    return done(true, m.lines);
  }
}
async function modernizeLine(body) {
  const m = modInput(body); if (m.err) return m.err;
  const i = Number(body.index);
  if (!(i >= 0 && i < m.lines.length)) return bad('Pick a line to retry.');
  if (m.hooks[m.lines[i].toLowerCase()]) return bad('That is a hook line. It stays as written.');
  if (!xai.configured()) return ok({ sample: true, notice: A.SAMPLE_NOTICE, pair: Object.assign(MOD.pairLines([m.lines[i]], [m.lines[i]], m.hooks, m.st)[0], { i }) });
  try {
    const line = MOD.parseNumbered(await chat(MOD.RULES, MOD.linePrompt(m.lines, i, m.who, String(body.tried || '').slice(0, 300), m.st), 120, 0.9), 1)[0];
    const pair = MOD.pairLines([m.lines[i]], [line], m.hooks, m.st)[0]; pair.i = i;
    return ok({ sample: false, pair });
  } catch (e) {
    return bad('The writer is busy. Try again in a moment.', 502);
  }
}

function status() { return ok({ writer: xai.configured() }); }

async function couch(body) {
  const s = state(body);
  const step = body && body.step === 'catch' ? 'catch' : 'reply';
  const said = A.clipIdea(body && body.said);
  const lines = Array.isArray(body && body.lines) ? body.lines.map((t) => A.clipIdea(t)).filter(Boolean).slice(0, 6) : [];
  const log = Array.isArray(body && body.log) ? body.log.slice(-8).map((m) => ({ who: m && m.who === 'you' ? 'you' : 'plai', text: A.couchSay(m && m.text) })) : [];
  const gateText = [said].concat(lines).concat(log.map((m) => m.text)).join('\n');
  const g = inputGate(s, gateText);
  if (!g.ok) return bad(g.error);
  if (step === 'reply') {
    if (!String(said || '').trim()) return bad('Say a little first.');
    if (!xai.configured()) return ok({ sample: true, noModel: true, thin: A.answerIsThin(said) });
    try {
      const system = 'You are Plai, talking like a friend. No hype. No em dashes. No scores. Never start with "You said". Ask about a person or a mess in their scene.';
      let text = A.couchSay(await chat(system, A.couchReplyPrompt(s, said, log), 280, 0.7));
      if (!A.replySoundsReal(text, said)) {
        text = A.couchSay(await chat(system, A.couchReplyPrompt(s, said, log) + '\nThat last try repeated them or sounded like a form. Under 240 characters. Name who lost their usual job, and ask one question. Do not paste their sentences.', 280, 0.85));
      }
      if (!A.replySoundsReal(text, said)) {
        if (text && !A.repeatsWriter(text, said) && /\?/.test(text) && !A.replyIsTemplate(text)) {
          return ok({ sample: false, thin: A.answerIsThin(said), text: text });
        }
        return ok({ sample: false, noModel: true, thin: A.answerIsThin(said) });
      }
      return ok({ sample: false, thin: A.answerIsThin(said), text: text });
    } catch (e) {
      return { status: 200, body: { ok: false, fallback: true } };
    }
  }
  const source = lines.length ? lines : [said].filter(Boolean);
  if (!source.length) return bad('Say a little first.');
  const plain = A.couchCatch(source);
  if (!xai.configured()) return ok(Object.assign({ sample: true, noModel: true }, plain, { twists: [] }));
  try {
    const system = 'You find a feeling, the writer\'s details, and funny scenes. JSON only. Return exactly 3 different twists. A twist is a joke, not a paraphrase. No hype. No em dashes. No scores.';
    const raw = await chat(system, A.couchCatchPrompt(s, source), 640, 0.85);
    const notes = A.normalizeCouchCatch(raw, source);
    if (notes.twists.length < 2) {
      const rawMore = await chat(system, A.couchMoreTwistsPrompt(s, source, notes.twists), 480, 0.95);
      const more = A.normalizeCouchCatch(rawMore, source);
      notes.twists = A.mergeTwists(notes.twists, more.twists);
    }
    return ok(Object.assign({ sample: false, noModel: false }, notes));
  } catch (e) {
    return { status: 200, body: { ok: false, fallback: true } };
  }
}

async function ideas(body) {
  const s = state(body);
  const g = inputGate(s, allText(s));
  if (!g.ok) return bad(g.error);
  if (!xai.configured()) return ok({ sample: true, notice: A.SAMPLE_NOTICE, ideas: A.sampleIdeas(s) });
  try {
    let got = A.parseIdeas(await chat('You help songwriters brainstorm. Real public facts only for real people and songs. Never quote lyrics.', A.ideasPrompt(s), 400, 0.5), s);
    if (got.length < 6) got = got.concat(A.sampleIdeas(s)).filter((x, i, arr) => arr.indexOf(x) === i).slice(0, 8);
    return ok({ sample: false, ideas: got });
  } catch (e) {
    return ok({ sample: true, notice: 'Plai is busy, so here are starter ideas.', ideas: A.sampleIdeas(s) });
  }
}

async function section(body) {
  const s = state(body);
  const sec = String(body.section || '').slice(0, 1500);
  const idea = A.clipIdea(body.idea);
  const song = String(body.song || '').slice(0, 6000);
  const keep = Array.isArray(body.keep) ? body.keep.slice(0, 8).map(String) : [];
  if (!sec.trim()) return bad('This section has no lines to change.');
  const g = inputGate(s, sec + '\n' + idea);
  if (!g.ok) return bad(g.error);
  const keepLanguage = s.language && !/^english$/i.test(String(s.language));
  if (!xai.configured()) {
    if (keepLanguage) return ok({ sample: true, notice: 'The live writer is not connected, so this section stayed in ' + s.language + '.', lines: sec.split('\n') });
    return ok({ sample: true, notice: A.SAMPLE_NOTICE, lines: A.finishSection('', s, sec, keep, song) });
  }
  try {
    const raw = await chat(A.BASE_RULES, A.sectionPrompt(s, sec, idea, keep, song), 500, 0.85);
    return ok({ sample: false, lines: A.finishSection(raw, s, sec, keep, song) });
  } catch (e) {
    if (keepLanguage) return ok({ sample: true, notice: 'The writer is busy, so this section stayed in ' + s.language + '.', lines: sec.split('\n') });
    return ok({ sample: true, notice: A.SAMPLE_NOTICE, lines: A.finishSection('', s, sec, keep, song) });
  }
}


// ---------- Give me ideas: real stories from the news feed, angles from the AI ----------
const NEWS_CACHE = {};
function decodeXml(t) { return String(t || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim(); }
async function fetchStories(tile) {
  const hit = NEWS_CACHE[tile.id];
  if (hit && Date.now() - hit.at < 15 * 60 * 1000) return hit.items;
  const url = tile.q ? 'https://news.google.com/rss/search?q=' + encodeURIComponent(tile.q + ' when:7d') + '&hl=en-US&gl=US&ceid=US:en' : 'https://news.google.com/rss?hl=en-US&gl=US&ceid=US:en';
  const ctrl = new AbortController(); const timer = setTimeout(() => ctrl.abort(), 8000);
  let xml = '';
  try { const r = await fetch(url, { signal: ctrl.signal, headers: { 'User-Agent': 'Mozilla/5.0 PLAIGROUND Song Lab' } }); if (!r.ok) throw new Error('feed'); xml = await r.text(); } finally { clearTimeout(timer); }
  const items = (xml.match(/<item>[\s\S]*?<\/item>/g) || []).map((it) => {
    const get = (tag) => { const m = it.match(new RegExp('<' + tag + '[^>]*>([\\s\\S]*?)</' + tag + '>')); return m ? decodeXml(m[1]) : ''; };
    const source = get('source');
    let title = get('title'); if (source && title.endsWith(' - ' + source)) title = title.slice(0, -(source.length + 3));
    const d = new Date(get('pubDate'));
    return { title: title.slice(0, 220), link: get('link'), source: source.slice(0, 80), date: isNaN(d) ? '' : d.toISOString().slice(0, 10) };
  }).filter((x) => x.title && /^https:\/\//.test(x.link));
  NEWS_CACHE[tile.id] = { at: Date.now(), items };
  return items;
}
async function newsIdeas(body) {
  const tile = A.ideaTile(String(body.tile || ''));
  if (!tile) return bad('Pick a tile first.');
  const seen = new Set(Array.isArray(body.seen) ? body.seen.slice(0, 60).map(String) : []);
  const none = () => ok({ ideas: [], empty: true, message: A.NO_STORIES });
  if (!xai.configured()) return none();
  let stories;
  try { stories = (await fetchStories(tile)).filter((x) => !seen.has(x.link)); } catch (e) { return none(); }
  if (stories.length < 3) return none();
  stories = stories.slice(0, 10);
  try {
    const raw = await chat('You write song ideas from real news. Facts only from the given headlines. JSON only.', A.newsIdeasPrompt(tile, stories), 900, 0.6);
    const ideas = A.parseNewsIdeas(raw, stories, tile).filter((x) => guard.contentFilter(x.angle + ' ' + x.story, { allowVoice: false }).ok);
    if (!ideas.length) return none();
    return ok({ ideas, tile: tile.id });
  } catch (e) {
    return none();
  }
}

const ACTIONS = { 'arcade-couch': couch, 'arcade-news-ideas': newsIdeas, 'arcade-section': section, 'arcade-ideas': ideas, 'arcade-research': research, 'arcade-lines': lineOptions, 'arcade-write': writeSong, 'arcade-battle': battle, 'arcade-fix': fix, 'arcade-flip': flip, 'arcade-status': status, 'arcade-modernize': modernize, 'arcade-modernize-line': modernizeLine };

module.exports = { PAGE_HTML, ACTIONS, localFix };
