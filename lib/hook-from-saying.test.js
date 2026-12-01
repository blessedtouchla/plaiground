'use strict';

const assert = require('assert');
const hook = require('./hook-from-saying');

const S = 'Because I said so';
const goodJson = JSON.stringify({ options: [
  { lines: [S, 'And that is the end of the road'] },
  { lines: ['Mama drew a line in the dust', 'because i SAID so, so I go'] }
] });

function mockRes() {
  return { statusCode: 0, headers: {}, setHeader(k, v) { this.headers[k] = v; }, end(raw) { this.body = raw; this.json = JSON.parse(raw); } };
}

(async function () {
  // normalize
  const n = hook.normalize({ saying: '  <b>Because</b> I said so  ', mood: 'x'.repeat(100), genre: 'Pop', story: 'a'.repeat(500) });
  assert.strictEqual(n.saying, 'Because I said so');
  assert.strictEqual(n.mood.length, 40);
  assert.strictEqual(n.story.length, 300);
  assert.strictEqual(hook.normalize({}).saying, '');

  // saying matching: word edges, case restored, Unicode safe
  assert.strictEqual(hook.findSaying('and Because I said so, ok', S), 4);
  assert.strictEqual(hook.findSaying('Also this', 'so'), -1);
  assert.strictEqual(hook.findSaying('Dicen: Camarón que se duerme, se lo lleva', 'Camarón que se duerme'), 7);
  assert.strictEqual(hook.restore('and because i SAID so', S), 'and Because I said so');

  // parse: two options, saying verbatim, each adds a line
  const ok = hook.parseOptions(goodJson, S);
  assert.strictEqual(ok.length, 2);
  ok.forEach(function (o) { assert.ok(o.text.indexOf(S) !== -1); assert.ok(o.lines.length >= 2); });
  assert.strictEqual(ok[1].lines[1], 'Because I said so, so I go');
  // a second, broken JSON object after the first does not break the answer
  const doubled = goodJson + '\n\n{"options":[{"lines":["x","y"}]}';
  assert.strictEqual(hook.parseOptions(doubled, S).length, 2);
  assert.strictEqual(hook.parseOptions('Here you go: ' + goodJson + ' thanks', S).length, 2);
  // a missing bracket in the model's JSON still yields the lines
  const broken = '{"options":[{"lines":["Why do I clean my room","Because I said so"]},{"lines":["Dont ask me why just do it now","Because I said so"}]}';
  assert.strictEqual(hook.parseOptions(broken, S).length, 2);
  // rejects: altered saying, echo only, reused line, too long, one option, junk, dashes and Suno cleaned
  assert.strictEqual(hook.parseOptions(JSON.stringify({ options: [{ lines: ['Cause I said so', 'x y'] }, { lines: ['Because I said so', 'y z'] }] }), S), null);
  assert.strictEqual(hook.parseOptions(JSON.stringify({ options: [{ lines: [S, S] }, { lines: [S, 'new one'] }] }), S), null);
  assert.strictEqual(hook.parseOptions(JSON.stringify({ options: [{ lines: [S, 'same line'] }, { lines: ['same line', S] }] }), S), null);
  assert.strictEqual(hook.parseOptions(JSON.stringify({ options: [{ lines: [S, 'q'.repeat(90)] }, { lines: [S, 'ok line'] }] }), S), null);
  assert.strictEqual(hook.parseOptions('{"options":[{"lines":["Because I said so","one more"]}]}', S), null);
  assert.strictEqual(hook.parseOptions('nope', S), null);
  const dashed = hook.parseOptions(JSON.stringify({ options: [{ lines: [S, 'Go slow \u2014 go home'] }, { lines: ['Suno line here', S] }] }), S);
  const joined = dashed.map(function (o) { return o.text; }).join('\n');
  assert.ok(!/[\u2014\u2013]/.test(joined) && !/suno/i.test(joined));

  // prompt rules
  assert.ok(/word for word/.test(hook.SYSTEM));
  assert.ok(/Never change/.test(hook.SYSTEM));
  assert.ok(/copyrighted/.test(hook.SYSTEM));
  assert.ok(/same language/.test(hook.SYSTEM));
  assert.ok(/Spanish/.test(hook.SYSTEM));
  assert.ok(!/[\u2014\u2013]/.test(hook.SYSTEM) && !/suno/i.test(hook.SYSTEM));
  const msgs = hook.buildMessages({ saying: S, mood: 'happy', genre: '', story: '' });
  assert.strictEqual(JSON.parse(msgs[1].content).saying, S);
  assert.strictEqual(JSON.parse(msgs[1].content).genre, undefined);

  // handle: live, fallback, blocked output, errors
  let seen = null;
  const live = await hook.handle(hook.normalize({ saying: S, mood: 'warm' }), { configured: true, chat(m) { seen = m; return { content: goodJson }; }, filter() { return { ok: true }; } });
  assert.strictEqual(live.status, 200);
  assert.strictEqual(live.body.fallback, false);
  assert.strictEqual(live.body.source, 'grok');
  assert.strictEqual(live.body.options.length, 2);
  assert.strictEqual(JSON.parse(seen[1].content).mood, 'warm');
  const off = await hook.handle(hook.normalize({ saying: S }), { configured: false });
  assert.strictEqual(off.body.fallback, true);
  assert.strictEqual(off.body.options.length, 2);
  off.body.options.forEach(function (o) { assert.ok(o.text.indexOf(S) !== -1); });
  const bad = await hook.handle(hook.normalize({ saying: S }), { configured: true, chat() { return { content: 'no json' }; } });
  assert.strictEqual(bad.body.fallback, true);
  const thrown = await hook.handle(hook.normalize({ saying: S }), { configured: true, chat() { throw new Error('x'); } });
  assert.strictEqual(thrown.body.fallback, true);
  const filtered = await hook.handle(hook.normalize({ saying: S }), { configured: true, chat() { return { content: goodJson }; }, filter() { return { ok: false }; } });
  assert.strictEqual(filtered.body.fallback, true);
  const empty = await hook.handle(hook.normalize({}), { configured: true });
  assert.strictEqual(empty.status, 400);

  // the real handler: same guard as suggest, additive, no credit field
  const handler = require('../api/song-helper');
  const prevKey = process.env.XAI_API_KEY;
  const prevFetch = global.fetch;
  let xaiCalls = 0;
  let lastBody = null;
  async function post(body, ip) {
    const res = mockRes();
    await handler({ method: 'POST', headers: { 'x-forwarded-for': ip || '198.51.100.7' }, body: body }, res);
    return res;
  }
  try {
    delete process.env.XAI_API_KEY;
    const sample = await post({ action: 'hook-from-saying', saying: S });
    assert.strictEqual(sample.json.ok, true);
    assert.strictEqual(sample.json.fallback, true);
    assert.strictEqual(sample.json.options.length, 2);
    assert.ok(!('charged' in sample.json) && !('credits' in sample.json));

    process.env.XAI_API_KEY = 'test-key-not-real';
    global.fetch = async function (url, init) {
      xaiCalls += 1;
      lastBody = JSON.parse(init.body);
      return { ok: true, status: 200, json: async function () { return { choices: [{ message: { content: goodJson } }] }; } };
    };
    const liveRes = await post({ action: 'hook-from-saying', saying: S, mood: 'warm', genre: 'Country', story: 'my mom' }, '198.51.100.8');
    assert.strictEqual(liveRes.json.fallback, false);
    assert.strictEqual(liveRes.json.options.length, 2);
    assert.strictEqual(xaiCalls, 1);
    assert.strictEqual(JSON.parse(lastBody.messages[1].content).genre, 'Country');
    assert.ok(/word for word/.test(lastBody.messages[0].content));

    // moderation runs before the model. A blocked saying is a 400 and no model call.
    const before = xaiCalls;
    const blocked = await post({ action: 'hook-from-saying', saying: 'I will kill you tomorrow' }, '198.51.100.9');
    assert.strictEqual(blocked.statusCode, 400);
    assert.strictEqual(blocked.json.ok, false);
    assert.strictEqual(xaiCalls, before);
    // empty saying
    const none = await post({ action: 'hook-from-saying', saying: '   ' }, '198.51.100.10');
    assert.strictEqual(none.statusCode, 400);
    // model error falls back, flagged
    global.fetch = async function () { return { ok: false, status: 500, json: async function () { return {}; } }; };
    const err = await post({ action: 'hook-from-saying', saying: S }, '198.51.100.11');
    assert.strictEqual(err.json.fallback, true);
    // the old suggest action still answers
    global.fetch = async function () { return { ok: true, status: 200, json: async function () { return { choices: [{ message: { content: 'One line\nTwo line\nThree line' } }] }; } }; };
    const old = await post({ action: 'suggest', section: 'Hook', text: 'Mind the gap' }, '198.51.100.12');
    assert.strictEqual(old.json.ok, true);
    assert.ok(Array.isArray(old.json.options));
    // same per-IP limit as suggest: a flood from one address gets a 429 and no more model calls
    global.fetch = async function () { xaiCalls += 1; return { ok: true, status: 200, json: async function () { return { choices: [{ message: { content: goodJson } }] }; } }; };
    let limited = null;
    for (let i = 0; i < 400 && !limited; i += 1) {
      const r = await post({ action: 'hook-from-saying', saying: S }, '198.51.100.99');
      if (r.statusCode === 429) limited = r;
    }
    assert.ok(limited, 'rate limit reached');
    assert.strictEqual(limited.json.ok, false);
  } finally {
    global.fetch = prevFetch;
    if (prevKey === undefined) delete process.env.XAI_API_KEY; else process.env.XAI_API_KEY = prevKey;
  }

  console.log('hook-from-saying ok');
})().catch(function (err) { console.error(err); process.exit(1); });
