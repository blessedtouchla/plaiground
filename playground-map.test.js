'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname);
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'playground-map.css'), 'utf8');
const js = fs.readFileSync(path.join(root, 'playground-map.js'), 'utf8');
const vercel = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
const main = html.slice(html.indexOf('<main>'), html.indexOf('<section class="pricing"'));
const head = html.slice(0, html.indexOf('<body'));

assert.ok(head.includes('<title>PLAIGROUND: AI Music Distribution and Songwriting Tools</title>'));
assert.ok(head.includes('<link rel="canonical" href="https://www.wannaplai.com/" />'));
assert.ok(head.includes('og:title'));
assert.ok(head.includes('content="PLAIGROUND: AI Music Distribution and Songwriting Tools"'));
assert.ok(main.includes('All free, all ways.'));
assert.ok(/class="btn btn-gold btn-md" href="signup\.html"/.test(main));
assert.ok(main.includes('Join free'));
assert.ok(main.includes('href="#pricing"'));
assert.ok(html.includes('id="pricing"'));
assert.ok(!html.includes('Persona package'), 'no paid persona package on the free homepage');
assert.ok(main.includes('href="/song-lab">Song Lab</a>'));
assert.ok(main.includes('href="/lyric-helper?mode=tribute"'));
assert.ok(main.includes('>Tribute Song</b>'));
assert.ok(main.includes('href="/ai-lyrics-generator"'));
assert.ok(!/[—–]/.test(main + css + js));
assert.ok(!/Suno|ToneGrid|TooLost|Too Lost|human first/i.test(main + js));
assert.ok(/prefers-reduced-motion:\s*reduce/.test(css));
assert.ok(js.includes('HookWarmup') && js.includes('sampleTitles'));
assert.ok(!main.includes('class="pg-door"'), 'boxed door grid is gone');
assert.ok(main.includes('id="pg-pop-make"') && main.includes('id="pg-pop-protect"') && main.includes('id="pg-pop-out"') && main.includes('id="pg-pop-around"'));
assert.ok(main.includes('A cartoon playground under a cream sky'));
assert.ok(css.includes('.pg-flag') && css.includes('.pg-balloon'));
assert.ok(html.includes('lib/hook-warmup.js'));

function cleanPath(value) {
  const raw = String(value || '').split('#')[0];
  if (!raw || raw.startsWith('http')) return raw;
  const q = raw.indexOf('?');
  return q === -1 ? raw : raw.slice(0, q);
}

function wwwRedirects(source) {
  return (vercel.redirects || []).filter(function (row) {
    if (row.source !== source) return false;
    if (!row.has) return true;
    return !row.has.some(function (rule) {
      return rule.type === 'host' && rule.value === 'wannaplai.com';
    });
  });
}

function resolve(start) {
  let current = cleanPath(start);
  const seen = new Set();
  for (let hop = 0; hop < 6; hop += 1) {
    if (!current || current.startsWith('http')) return { ok: true, external: current || start };
    if (seen.has(current)) return { ok: false, reason: 'loop', path: current };
    seen.add(current);
    const redirect = wwwRedirects(current)[0];
    if (redirect) {
      const dest = redirect.destination.replace('https://www.wannaplai.com', '');
      current = cleanPath(dest);
      continue;
    }
    const rewrite = (vercel.rewrites || []).find(function (row) { return row.source === current; });
    if (rewrite) {
      if (String(rewrite.destination).indexOf('/api/') === 0) return { ok: true, api: rewrite.destination };
      const file = rewrite.destination.replace(/^\//, '');
      const abs = path.join(root, file);
      return { ok: fs.existsSync(abs) && fs.statSync(abs).isFile(), file: file };
    }
    const rel = current.replace(/^\//, '');
    const abs = path.join(root, rel);
    if (fs.existsSync(abs) && fs.statSync(abs).isFile()) return { ok: true, file: rel };
    return { ok: false, reason: 'missing', path: current };
  }
  return { ok: false, reason: 'hops', path: current };
}

const hrefs = [];
const re = /<a\b[^>]*href="([^"]+)"/g;
let match;
while ((match = re.exec(main))) hrefs.push(match[1]);
const unique = [...new Set(hrefs)].filter(function (href) { return href.charAt(0) !== '#'; });
unique.forEach(function (href) {
  const found = resolve(href);
  assert.ok(found.ok, href + ' ' + JSON.stringify(found));
});

const warm = require('./lib/hook-warmup');
const titles = warm.sampleTitles('kitchen', 'home');
assert.strictEqual(titles.length, 3);
assert.ok(titles[0].indexOf('kitchen') !== -1);

console.log('playground-map.test.js ok', unique.length, 'links');
