'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = __dirname;
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const html = read('plaiground-media/index.html');
const coverageSrc = read('plaiground-media/coverage.js');
const about = read('about.html');
const contact = read('contact.html');
const sitemap = read('sitemap.xml');
const js = read('site.js');
const mediaAlias = read('media/index.html');

assert.ok(html.includes('<link rel="canonical" href="https://www.wannaplai.com/plaiground-media"'));
assert.ok(html.includes('PLAIGROUND Media covers AI film, AI music, and creator rights.'));
assert.ok(html.includes('We publish articles, interviews, and video about the people making films and music, the tools they use, and how their work is credited and distributed.'));
assert.ok(html.includes('Victoria Imtanes'));
assert.ok(html.includes('German Esteban Nunez'));
assert.ok(html.includes('PLAIGROUND Media is part of PLAIGROUND, a music distribution and publishing company. We don\'t pitch our services to the filmmakers we cover.'));
assert.ok(html.includes('href="/blog/editorial-policy"'));
assert.ok(html.includes('mailto:emailplaiground@gmail.com'));
assert.ok(html.includes('AI International Film Festival, Hollywood'));
assert.ok(html.includes('Attended as press'));
assert.ok(html.includes('https://www.instagram.com/plaigroundmedia/'));
assert.ok(html.includes('https://www.youtube.com/@PlaigroundMedia'));
assert.ok(!/followers|subscribers/i.test(html));
assert.ok(!/\$/.test(html));
assert.ok(!/—|–/.test(html));
assert.ok(!/ToneGrid|TooLost|Suno|DistroKid|Flossy/.test(html));

const sandbox = { window: {}, globalThis: {} };
sandbox.globalThis = sandbox;
vm.runInNewContext(coverageSrc, sandbox);
const data = sandbox.window.PLAIGROUND_MEDIA || sandbox.PLAIGROUND_MEDIA;
assert.ok(data && Array.isArray(data.coverage) && data.coverage.length >= 6, 'coverage array is the source list');
data.coverage.forEach(function (row) {
  assert.ok(html.includes(row.href), 'index.html lists ' + row.href);
  assert.ok(html.includes(row.title), 'index.html lists ' + row.title);
});
assert.ok(data.festivals.some(function (row) {
  return /Hollywood/.test(row.name) && /Dec 12, 2026/.test(row.dateLabel);
}));

assert.ok(about.includes('href="/plaiground-media"'));
assert.ok(contact.includes('Press'));
assert.ok(contact.includes('mailto:emailplaiground@gmail.com'));
assert.ok(sitemap.includes('https://www.wannaplai.com/plaiground-media'));
assert.ok(js.includes('ensurePlaigroundMediaFooter') && js.includes('/plaiground-media'));
assert.ok(js.includes('ensureBlogMediaLink'));
assert.ok(mediaAlias.includes('/plaiground-media'));
assert.ok(fs.existsSync(path.join(root, 'plaiground-media/index.html')));
assert.ok(!fs.readFileSync(path.join(root, 'vercel.json'), 'utf8').includes('plaiground-media'), 'route does not depend on a vercel.json edit');

console.log('plaiground-media.page.test.js ok');
