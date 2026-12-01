'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const gate = require('./slang-gate');
const importer = require('../scripts/import-slang');

const root = path.join(__dirname, '..');
const SECRET = 'test-secret-not-real';
process.env.SESSION_SECRET = SECRET;
const auth = require('./auth');

const raw = JSON.parse(fs.readFileSync(path.join(root, 'internal', 'slang', 'slang.json'), 'utf8'));
const curated = JSON.parse(fs.readFileSync(path.join(root, 'internal', 'slang', 'slang-public.json'), 'utf8'));
const csv = fs.readFileSync(path.join(root, 'internal', 'slang', 'slang-log.csv'), 'utf8');

// 1. The curated file is exactly what the importer produces from the raw log, and carries no internal fields.
assert.deepStrictEqual(curated, importer.publicPayload(importer.importCsv(csv)), 'run: node scripts/import-slang.js');
assert.strictEqual(curated.entries.length, raw.entries.length);
const INTERNAL = ['notes', 'source_note', 'confidence', 'first_seen', 'source_url', 'source_url_2'];
curated.entries.forEach((row) => {
  INTERNAL.forEach((key) => assert.ok(!(key in row), row.word + ' leaks ' + key));
  Object.keys(row).forEach((key) => assert.ok(importer.PUBLIC_FIELDS.indexOf(key) !== -1, 'unexpected field ' + key));
});
assert.ok(!/confidence|source_note/.test(JSON.stringify(curated)), 'no internal field names in curated json');

// 2. Nothing raw is deployed.
const ignore = fs.readFileSync(path.join(root, '.vercelignore'), 'utf8');
assert.ok(/^internal\/slang\/slang-log\.csv$/m.test(ignore));
assert.ok(/^internal\/slang\/slang\.json$/m.test(ignore));
assert.ok(!fs.existsSync(path.join(root, 'data', 'slang.json')) && !fs.existsSync(path.join(root, 'data', 'slang-log.csv')), 'raw files must not sit under data/');

// 3. Session check agrees with lib/auth.js.
const good = auth.signSession('user-1', {});
const cookie = (v) => 'theme=dark; plaiground_session=' + encodeURIComponent(v) + '; plaiground_signed=1';
assert.ok(gate.isSignedIn(cookie(good), SECRET));
assert.ok(!gate.isSignedIn(cookie(good), 'other-secret'), 'wrong secret');
assert.ok(!gate.isSignedIn(cookie(good), ''), 'no secret fails closed');
assert.ok(!gate.isSignedIn('plaiground_signed=1', SECRET), 'hint cookie alone is not a session');
assert.ok(!gate.isSignedIn(cookie(good.slice(0, -2) + 'xx'), SECRET), 'bad signature');
assert.ok(!gate.isSignedIn('', SECRET));
assert.ok(!gate.isSignedIn(cookie(good), SECRET, Math.floor(Date.now() / 1000) + 365 * 24 * 3600), 'expired');
assert.ok(!gate.isSignedIn(cookie('abc.def'), SECRET));

// 4. Responses.
const req = (p, init) => new Request('https://www.wannaplai.com' + p, init || {});
const ctx = (cookieHeader) => ({ secret: SECRET, curated: curated });
async function call(p, cookieHeader, init) {
  const headers = Object.assign({}, init && init.headers, cookieHeader ? { cookie: cookieHeader } : {});
  return gate.handle(req(p, Object.assign({}, init, { headers: headers })), ctx());
}
(async () => {
  for (const p of ['/data/slang.json', '/api/slang', '/api/slang/', '/api/song-helper?action=slang', '/api/song-helper.js?action=slang&region=Toronto', '//data//slang.json']) {
    const out = await call(p);
    assert.strictEqual(out.status, 401, p + ' logged out');
    const body = await out.json();
    assert.strictEqual(body.error, 'login_required');
    assert.ok(/Free account\. All free, all ways\./.test(body.message));
    assert.ok(!/\b(member|premium|unlock|upgrade|always)\b/i.test(JSON.stringify(body)));
    assert.ok(/no-store/.test(out.headers.get('cache-control')));
    assert.ok(!('entries' in body));
  }
  const bogus = await call('/data/slang.json', 'plaiground_session=' + encodeURIComponent(good.slice(0, -2) + 'xx'));
  assert.strictEqual(bogus.status, 401);

  const ok = await call('/data/slang.json', cookie(good));
  assert.strictEqual(ok.status, 200);
  const data = await ok.json();
  assert.strictEqual(data.entries.length, curated.entries.length);
  assert.ok(!/confidence|source_note|"notes"|first_seen/.test(JSON.stringify(data)));
  assert.ok(/no-store/.test(ok.headers.get('cache-control')) && /private/.test(ok.headers.get('cache-control')));

  const api = await (await call('/api/song-helper?action=slang&region=Toronto', cookie(good))).json();
  assert.ok(api.ok && api.count > 0 && api.count < curated.entries.length);
  assert.ok(api.entries.every((row) => row.region_tag === 'Toronto'));
  assert.ok(api.regions.indexOf('Toronto') !== -1);
  const apiAll = await (await call('/api/slang', cookie(good))).json();
  assert.strictEqual(apiAll.count, curated.entries.length);

  // The raw log and internal/* are 404 for everyone, signed in or not.
  for (const p of ['/data/slang-log.csv', '/internal/slang/slang.json', '/internal/slang/slang-log.csv', '/internal/slang/slang-public.json', '/internal']) {
    assert.strictEqual((await call(p)).status, 404, p);
    assert.strictEqual((await call(p, cookie(good))).status, 404, p + ' signed in');
  }
  // Other API actions and other paths are untouched.
  assert.strictEqual(await call('/api/song-helper?action=status'), undefined);
  assert.strictEqual(await call('/api/song-helper', null, { method: 'POST' }), undefined);
  assert.strictEqual(await call('/slang'), undefined);
  assert.strictEqual(await call('/data/siqa-chart.json'), undefined);
  assert.strictEqual((await call('/data/slang.json', cookie(good), { method: 'POST' })).status, 405);

  // 5. middleware.ts is wired to this file and covers every gated path.
  const mw = fs.readFileSync(path.join(root, 'middleware.ts'), 'utf8');
  ['/data/slang.json', '/data/slang-log.csv', '/api/slang', '/api/song-helper', '/internal/:path*'].forEach((m) => assert.ok(mw.includes("'" + m + "'"), 'matcher ' + m));
  assert.ok(mw.includes("from './internal/slang/slang-public.json'") && !mw.includes('internal/slang/slang.json'), 'middleware reads curated json only');
  console.log('slang gate tests passed');
})().catch((err) => { console.error(err); process.exit(1); });
