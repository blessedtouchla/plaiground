#!/usr/bin/env node
// SEO health check for the static site. Reads only, unless --write-sitemap is passed.
//   node scripts/seo-check.js                 report problems, exit 1 on errors
//   node scripts/seo-check.js --write-sitemap rebuild sitemap.xml lastmod dates from git history
// Rules it enforces (see docs/seo-checklist.md):
//  - every sitemap URL is served by a file through vercel.json and that file's canonical is the same URL
//  - no sitemap URL is redirected
//  - every canonical points at https://www.wannaplai.com and at a route that resolves
//  - blog posts carry BlogPosting JSON-LD with datePublished, plus BreadcrumbList
//  - titles are 65 characters or less and descriptions are 70 to 165 characters (warnings)
'use strict';
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const ORIGIN = 'https://www.wannaplai.com';
const errors = [];
const warnings = [];
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

const vercel = JSON.parse(read('vercel.json'));
const rewrites = new Map();
for (const r of vercel.rewrites || []) {
  if (/[:(*]/.test(r.source) || r.has) continue;
  if (!rewrites.has(r.source)) rewrites.set(r.source, r.destination); // Vercel uses the first match
}
const redirects = new Set();
for (const r of vercel.redirects || []) {
  if (/[:(*]/.test(r.source) || r.has) continue;
  redirects.add(r.source);
}

function fileForRoute(p) {
  if (p === '/' || p === '') return 'index.html';
  if (redirects.has(p)) return null;
  const dest = rewrites.get(p);
  if (dest && dest.startsWith('/api/')) return 'DYNAMIC';
  if (dest) {
    const file = dest.replace(/^\//, '').split('?')[0];
    return fs.existsSync(path.join(root, file)) ? file : null;
  }
  const direct = p.replace(/^\//, '');
  if (/\.html$/.test(direct) && fs.existsSync(path.join(root, direct))) return direct;
  if (direct && fs.existsSync(path.join(root, direct, 'index.html'))) return direct + '/index.html';
  return null;
}

function meta(html, re) {
  const m = html.match(re);
  return m ? m[1] : null;
}
function canonicalOf(html) {
  return meta(html, /<link[^>]+rel="canonical"[^>]*href="([^"]+)"/i);
}
function ldTypes(html) {
  const out = [];
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      const o = JSON.parse(m[1]);
      const list = Array.isArray(o) ? o : (o['@graph'] || [o]);
      for (const x of list) out.push(x);
    } catch (e) {
      out.push({ '@type': 'INVALID', error: e.message });
    }
  }
  return out;
}

// 1. sitemap
const sitemap = read('sitemap.xml');
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const seen = new Set();
for (const loc of locs) {
  if (seen.has(loc)) errors.push(`sitemap lists ${loc} twice`);
  seen.add(loc);
  if (!loc.startsWith(ORIGIN + '/')) { errors.push(`sitemap URL is not on ${ORIGIN}: ${loc}`); continue; }
  const route = loc.slice(ORIGIN.length) || '/';
  if (route !== '/' && route.endsWith('/')) errors.push(`sitemap URL has a trailing slash: ${loc}`);
  if (redirects.has(route)) { errors.push(`sitemap lists a redirected URL: ${loc}`); continue; }
  const file = fileForRoute(route);
  if (!file) { errors.push(`sitemap URL has no file behind it: ${loc}`); continue; }
  if (file === 'DYNAMIC') continue; // served by a function; check it live instead
  const canon = canonicalOf(read(file));
  if (!canon) errors.push(`${file} (sitemap ${loc}) has no canonical`);
  else if (canon !== loc) errors.push(`sitemap lists ${loc} but ${file} declares canonical ${canon}`);
}

// 2. every page with a canonical
const htmlFiles = fs.readdirSync(root).filter((f) => f.endsWith('.html'));
for (const dir of ['es', 'pt', 'fr', 'plaiground-media']) {
  if (fs.existsSync(path.join(root, dir, 'index.html'))) htmlFiles.push(dir + '/index.html');
}
const titles = new Map();
for (const f of htmlFiles) {
  const html = read(f);
  const canon = canonicalOf(html);
  const noindex = /name="robots"[^>]*noindex/i.test(html);
  if (!canon || noindex) continue;
  const servedBy = new Set([...rewrites].filter(([src]) => !redirects.has(src)).map(([, d]) => d).map((d) => d.replace(/^\//, '').split('?')[0]));
  if (redirects.has('/' + f) && !servedBy.has(f)) continue; // file is never served (its .html URL redirects away)
  if (!canon.startsWith(ORIGIN + '/')) { errors.push(`${f}: canonical is not on ${ORIGIN}: ${canon}`); continue; }
  const route = canon.slice(ORIGIN.length) || '/';
  const target = fileForRoute(route);
  if (!target) errors.push(`${f}: canonical ${canon} does not resolve to a page (404 or redirect)`);
  else if (target !== f) warnings.push(`${f}: canonical ${canon} is served by ${target}`);
  const og = meta(html, /<meta[^>]+property="og:url"[^>]*content="([^"]+)"/i);
  if (og && og !== canon) warnings.push(`${f}: og:url ${og} differs from canonical ${canon}`);
  const title = meta(html, /<title>([^<]*)<\/title>/i) || '';
  const desc = meta(html, /<meta[^>]+name="description"[^>]*content="([^"]*)"/i) || '';
  if (!title) errors.push(`${f}: missing <title>`);
  if (title.length > 65) warnings.push(`${f}: title is ${title.length} chars (aim for 65 or less)`);
  if (desc.length < 70 || desc.length > 165) warnings.push(`${f}: description is ${desc.length} chars (aim for 70 to 165)`);
  if (titles.has(title)) warnings.push(`${f}: same title as ${titles.get(title)}`);
  else titles.set(title, f);
  const h1 = (html.match(/<h1[\s>]/gi) || []).length;
  if (h1 !== 1) warnings.push(`${f}: has ${h1} <h1> tags`);
  const ld = ldTypes(html);
  for (const x of ld) if (x['@type'] === 'INVALID') errors.push(`${f}: invalid JSON-LD (${x.error})`);
  if (/^blog-.+\.html$/.test(f) && route.startsWith('/blog/')) {
    const post = ld.find((x) => x['@type'] === 'BlogPosting' || x['@type'] === 'Article');
    if (!post) errors.push(`${f}: blog post has no BlogPosting JSON-LD`);
    else if (!post.datePublished) errors.push(`${f}: BlogPosting has no datePublished`);
    if (!ld.find((x) => x['@type'] === 'BreadcrumbList')) warnings.push(`${f}: blog post has no BreadcrumbList`);
    if (!/<meta[^>]+property="og:image"/i.test(html)) warnings.push(`${f}: blog post has no og:image`);
    if (!seen.has(canon)) errors.push(`${f}: blog post ${canon} is not in sitemap.xml`);
  }
}

// 3. optional: rewrite lastmod from git (ignores commits that touched 25+ html files, which are sitewide nav edits)
if (process.argv.includes('--write-sitemap')) {
  const log = execSync('git log --format=__C%x20%H%x20%cs --name-only', { cwd: root, maxBuffer: 1 << 28 }).toString();
  const last = new Map();
  let cur = null;
  const commits = [];
  for (const line of log.split('\n')) {
    if (line.startsWith('__C ')) { const [, h, d] = line.split(' '); cur = { h, d, files: [] }; commits.push(cur); }
    else if (line.trim() && cur) cur.files.push(line.trim());
  }
  const any = new Map();
  for (const c of commits) {
    for (const f of c.files) if (!any.has(f)) any.set(f, c.d);
    const sitewide = c.files.filter((f) => f.endsWith('.html')).length >= 25;
    if (sitewide) continue;
    for (const f of c.files) if (!last.has(f)) last.set(f, c.d);
  }
  const today = new Date().toISOString().slice(0, 10);
  const out = sitemap.replace(/<url><loc>([^<]+)<\/loc>(?:<lastmod>[^<]*<\/lastmod>)?<\/url>/g, (all, loc) => {
    const file = fileForRoute(loc.slice(ORIGIN.length) || '/');
    const d = (file && (last.get(file) || any.get(file))) || today;
    return `<url><loc>${loc}</loc><lastmod>${d}</lastmod></url>`;
  });
  fs.writeFileSync(path.join(root, 'sitemap.xml'), out);
  console.log('sitemap.xml lastmod rebuilt from git history');
}

for (const w of warnings) console.warn('seo warning: ' + w);
if (errors.length) {
  console.error(`seo-check FAILED (${errors.length}):\n - ` + errors.join('\n - '));
  process.exit(1);
}
console.log(`seo-check OK (${locs.length} sitemap URLs, ${warnings.length} warnings)`);
