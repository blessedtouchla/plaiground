'use strict';

/**
 * Login gate for the slang data. Used by middleware.ts, which runs before static files and before api/.
 *
 * - Signed-in visitors get the curated slang fields only (no notes, scores or source notes).
 * - Signed-out visitors get a 401 with a small JSON body the page turns into a friendly card.
 * - internal/* is never served to anyone.
 *
 * The session check mirrors lib/auth.js (verifySession): the plaiground_session cookie is
 * base64url(JSON {u, e}) + "." + HMAC-SHA256 with SESSION_SECRET. If SESSION_SECRET is missing
 * the gate fails closed (everyone counts as signed out). lib/slang-gate.test.js signs a cookie
 * with lib/auth.js and checks this file accepts it, so the two cannot drift apart unnoticed.
 */
const crypto = require('crypto');

const COOKIE = 'plaiground_session';
const HEADERS = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'private, no-store', vary: 'Cookie', 'x-robots-tag': 'noindex' };

function cookieValue(header, name) {
  const parts = String(header || '').split(';');
  for (let i = 0; i < parts.length; i++) {
    const idx = parts[i].indexOf('=');
    if (idx === -1) continue;
    if (parts[i].slice(0, idx).trim() !== name) continue;
    const raw = parts[i].slice(idx + 1).trim();
    try { return decodeURIComponent(raw); } catch (err) { return raw; }
  }
  return '';
}

function isSignedIn(cookieHeader, secret, nowSec) {
  const key = String(secret || '').trim();
  if (!key) return false;
  const token = cookieValue(cookieHeader, COOKIE).trim();
  const dot = token.lastIndexOf('.');
  if (dot <= 0) return false;
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if (!payload || !sig) return false;
  const expected = crypto.createHmac('sha256', key).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  let data;
  try { data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')); } catch (err) { return false; }
  if (!data || typeof data.u !== 'string' || !data.u) return false;
  const now = typeof nowSec === 'number' ? nowSec : Math.floor(Date.now() / 1000);
  return typeof data.e === 'number' && data.e >= now;
}

function json(status, body) {
  return new Response(JSON.stringify(body), { status: status, headers: HEADERS });
}

function loginRequired() {
  return json(401, {
    ok: false,
    error: 'login_required',
    message: 'Log in to see the slang encyclopedia. Free account. All free, all ways.',
    login: '/login',
    signup: '/signup',
  });
}

function normalizePath(pathname) {
  let p = String(pathname || '/').replace(/\/{2,}/g, '/');
  if (p.length > 1) p = p.replace(/\/+$/, '');
  return p.replace(/\.js$/, '');
}

function regionsOf(entries) {
  const seen = {};
  const list = [];
  entries.forEach(function (row) {
    const tag = String(row && row.region_tag || '').trim();
    if (!tag || seen[tag]) return;
    seen[tag] = true;
    list.push(tag);
  });
  return list.sort();
}

/**
 * @param {Request} request
 * @param {{ secret?: string, curated: { entries: object[] }, now?: number }} ctx
 * @returns {Response | undefined} undefined means "not ours, carry on".
 */
function handle(request, ctx) {
  const url = new URL(request.url);
  const path = normalizePath(url.pathname);

  if (path === '/internal' || path.indexOf('/internal/') === 0) {
    return new Response('Not found', { status: 404, headers: { 'cache-control': 'no-store' } });
  }

  const isDataFile = path === '/data/slang.json';
  const isRawLog = path === '/data/slang-log.csv';
  const isApiSlang = path === '/api/slang' || (path === '/api/song-helper' && url.searchParams.get('action') === 'slang');
  if (!isDataFile && !isRawLog && !isApiSlang) return undefined;

  // The raw research log is never served, signed in or not.
  if (isRawLog) return new Response('Not found', { status: 404, headers: { 'cache-control': 'no-store' } });
  if (request.method !== 'GET' && request.method !== 'HEAD') return json(405, { ok: false, error: 'Use GET.' });
  if (!isSignedIn(request.headers.get('cookie'), ctx.secret, ctx.now)) return loginRequired();

  const entries = (ctx.curated && Array.isArray(ctx.curated.entries)) ? ctx.curated.entries : [];
  if (isDataFile) return json(200, { count: entries.length, entries: entries });

  // Same shape api/song-helper.js used to return for ?action=slang.
  const want = String(url.searchParams.get('region') || '').trim().toLowerCase();
  const rows = (!want || want === 'any') ? entries : entries.filter(function (row) {
    return String(row.region_tag || '').trim().toLowerCase() === want;
  });
  return json(200, { ok: true, count: rows.length, regions: regionsOf(entries), entries: rows });
}

module.exports = { handle: handle, isSignedIn: isSignedIn, cookieValue: cookieValue, normalizePath: normalizePath, COOKIE: COOKIE };
