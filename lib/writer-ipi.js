'use strict';

/**
 * Writer IPI on the user's account (profile.writer).
 *
 * GET    /api/me/ipi   session required; { writer: { ipi, pro, pro_other, updated_at } | null }
 * PUT    /api/me/ipi   session required; body { ipi, pro, pro_other? }. POST is accepted too.
 * DELETE /api/me/ipi   session required; clears it.
 *
 * Rewritten onto api/me.js (?action=ipi), so no new Vercel function.
 * Stored: IPI, PRO, optional BMI writer account number, optional publisher name
 * and publisher IPI, and whether the writer IPI may show on the public profile.
 * Never SSN, date of birth, bank details or PRO login details: any such field
 * in the body is rejected, not stored. The BMI writer account number is not a
 * bank account and is never part of the public profile view.
 */

const PROS = ['BMI', 'ASCAP', 'SESAC', 'Other'];
const MIN_DIGITS = 6;
const MAX_DIGITS = 15;
const FORBIDDEN_KEYS = ['ssn', 'social', 'dob', 'birth', 'birthday', 'date_of_birth', 'bank', 'routing', 'account_number', 'password', 'pass', 'login', 'username_pro', 'pro_password', 'pro_login'];

function validation(message) {
  return { error: message };
}

function cleanIpi(value) {
  return String(value == null ? '' : value).trim().replace(/[\s.\-]/g, '');
}

function looksLikeSsn(value) {
  return /^\s*\d{3}[-\s]\d{2}[-\s]\d{4}\s*$/.test(String(value == null ? '' : value));
}

function normalizePro(value) {
  const raw = String(value == null ? '' : value).trim().toLowerCase();
  for (let i = 0; i < PROS.length; i += 1) {
    if (PROS[i].toLowerCase() === raw) return PROS[i];
  }
  return '';
}

function cleanProOther(value) {
  return String(value == null ? '' : value)
    .replace(/[^A-Za-z0-9 &.'()\/-]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60);
}

function hasForbiddenField(body) {
  if (!body || typeof body !== 'object') return false;
  return Object.keys(body).some(function (key) {
    const k = String(key).toLowerCase();
    return FORBIDDEN_KEYS.some(function (bad) { return k === bad || k.indexOf(bad) === 0; });
  });
}

function hasOwn(obj, key) {
  return Boolean(obj && Object.prototype.hasOwnProperty.call(obj, key));
}

function cleanAccount(value) {
  const raw = String(value == null ? '' : value).trim();
  if (!raw) return { value: '' };
  if (looksLikeSsn(raw)) return { error: 'That looks like a Social Security number. Paste the BMI writer account number instead.' };
  const digits = raw.replace(/[\s-]/g, '');
  if (!/^\d{4,20}$/.test(digits)) return { error: 'BMI writer account number should be 4 to 20 digits.' };
  return { value: digits };
}

function cleanPublisherName(value) {
  return String(value == null ? '' : value)
    .replace(/[^A-Za-z0-9 &.'(),/-]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
}

function cleanPublisherIpi(value) {
  const raw = String(value == null ? '' : value);
  if (!String(raw).trim()) return { value: '' };
  if (looksLikeSsn(raw)) return { error: 'That looks like a Social Security number. Paste the publisher IPI instead.' };
  const ipi = cleanIpi(raw);
  if (!/^\d{9,11}$/.test(ipi)) return { error: 'Publisher IPI needs 9 to 11 digits.' };
  return { value: ipi };
}

function attachExtras(out, raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const account = cleanAccount(src.bmi_account);
  if (account.value) out.bmi_account = account.value;
  const publisherName = cleanPublisherName(src.publisher_name);
  if (publisherName) out.publisher_name = publisherName;
  const publisherIpi = cleanPublisherIpi(src.publisher_ipi);
  if (publisherIpi.value) out.publisher_ipi = publisherIpi.value;
  if (src.ipi_public === true) out.ipi_public = true;
  return out;
}

/** PRO without an IPI yet. Rights info can be saved before the IPI exists. */
function normalizePartial(src, current, now) {
  const body = src && typeof src === 'object' ? src : {};
  if (hasForbiddenField(body)) return validation('Only your IPI and PRO are saved here. Never send an SSN, birth date, bank details or a PRO login.');
  const pro = normalizePro(body.pro) || (current && current.pro) || 'BMI';
  const proOther = pro === 'Other'
    ? cleanProOther(body.pro_other || body.proOther || (current && current.pro_other))
    : '';
  if (pro === 'Other' && !proOther) return validation('Type the name of your PRO.');
  return {
    ok: true,
    writer: {
      ipi: '',
      pro: pro,
      pro_other: proOther,
      updated_at: (now || new Date()).toISOString(),
    },
  };
}

function strictWriterIpi(writer, src) {
  if (!src || src.ipi_strict !== true || !writer || !writer.ipi) return { ok: true, writer: writer };
  if (!/^\d{9,11}$/.test(writer.ipi)) return validation('Writer IPI needs 9 to 11 digits.');
  return { ok: true, writer: writer };
}

/**
 * Keep rights fields the settings panel does not send.
 * Keys present on the body replace the stored value, including a blank clear.
 */
function applyRightsInput(writer, src, current) {
  const body = src && typeof src === 'object' ? src : {};
  const next = Object.assign({}, writer || {});
  if (hasOwn(body, 'bmi_account')) {
    const account = cleanAccount(body.bmi_account);
    if (account.error) return { error: account.error };
    if (account.value) next.bmi_account = account.value;
    else delete next.bmi_account;
  } else if (current && current.bmi_account) {
    next.bmi_account = current.bmi_account;
  }
  if (hasOwn(body, 'publisher_name')) {
    const name = cleanPublisherName(body.publisher_name);
    if (name) next.publisher_name = name;
    else delete next.publisher_name;
  } else if (current && current.publisher_name) {
    next.publisher_name = current.publisher_name;
  }
  if (hasOwn(body, 'publisher_ipi')) {
    const publisherIpi = cleanPublisherIpi(body.publisher_ipi);
    if (publisherIpi.error) return { error: publisherIpi.error };
    if (publisherIpi.value) next.publisher_ipi = publisherIpi.value;
    else delete next.publisher_ipi;
  } else if (current && current.publisher_ipi) {
    next.publisher_ipi = current.publisher_ipi;
  }
  if (hasOwn(body, 'ipi_public')) {
    if (body.ipi_public === true || body.ipi_public === 'true') next.ipi_public = true;
    else delete next.ipi_public;
  } else if (current && current.ipi_public === true) {
    next.ipi_public = true;
  }
  if (current && current.locked_at) next.locked_at = current.locked_at;
  return { ok: true, writer: next };
}

/** Validate client input. Returns { ok: true, writer } or { error }. */
function normalize(input, now) {
  const src = input && typeof input === 'object' ? input : {};
  if (hasForbiddenField(src)) return validation('Only your IPI and PRO are saved here. Never send an SSN, birth date, bank details or a PRO login.');
  if (looksLikeSsn(src.ipi)) return validation('That looks like a Social Security number. We never need it. Paste your IPI instead.');
  const ipi = cleanIpi(src.ipi);
  if (!ipi) return validation('Paste your IPI number.');
  if (!/^\d+$/.test(ipi)) return validation('Use numbers only, exactly as your PRO shows your IPI.');
  if (ipi.length < MIN_DIGITS || ipi.length > MAX_DIGITS) return validation("That doesn't look like a full IPI. Check it in your PRO account.");
  const pro = normalizePro(src.pro);
  if (!pro) return validation('Pick your PRO: BMI, ASCAP, SESAC or Other.');
  const proOther = pro === 'Other' ? cleanProOther(src.pro_other || src.proOther) : '';
  if (pro === 'Other' && !proOther) return validation('Type the name of your PRO.');
  return {
    ok: true,
    writer: {
      ipi: ipi,
      pro: pro,
      pro_other: proOther,
      updated_at: (now || new Date()).toISOString(),
    },
  };
}

/** Read a stored value back. Anything malformed reads as null. */
function readWriter(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const ipi = cleanIpi(raw.ipi);
  const pro = normalizePro(raw.pro);
  if (ipi && (!/^\d+$/.test(ipi) || ipi.length > MAX_DIGITS)) return null;
  if (!pro) return null;
  const updated = typeof raw.updated_at === 'string' && !isNaN(Date.parse(raw.updated_at)) ? raw.updated_at : '';
  const locked = typeof raw.locked_at === 'string' && !isNaN(Date.parse(raw.locked_at)) ? raw.locked_at : '';
  const out = {
    ipi: ipi,
    pro: pro,
    pro_other: pro === 'Other' ? cleanProOther(raw.pro_other) : '',
    updated_at: updated,
  };
  if (locked) out.locked_at = locked;
  return attachExtras(out, raw);
}

/**
 * HTTP handler. deps come from api/me.js so auth and storage stay in one place:
 * { loadUser, readBody, sendJson, rejectQueryPassword, bodyHasPassword, mergeFacts, readStored, notConfigured }
 */
async function handle(req, res, deps) {
  const method = String(req.method || 'GET').toUpperCase();
  if (method !== 'GET' && method !== 'PUT' && method !== 'POST' && method !== 'DELETE') {
    res.setHeader('Allow', 'GET, PUT, POST, DELETE');
    deps.sendJson(res, 405, { error: 'Method not allowed.' });
    return;
  }
  if (deps.rejectQueryPassword(req, res)) return;
  const row = await deps.loadUser(req, res);
  if (!row) return;
  try {
    if (method === 'GET') {
      deps.sendJson(res, 200, { writer: readWriter(deps.readStored(row).writer) });
      return;
    }
    const current = readWriter(deps.readStored(row).writer);
    if (current && current.locked_at && method === 'DELETE') {
      deps.sendJson(res, 409, { error: 'Your IPI is locked on this account. Contact support to change it.', writer: current });
      return;
    }
    if (method === 'DELETE') {
      await deps.mergeFacts(row.id, { writer: null });
      deps.sendJson(res, 200, { ok: true, writer: null });
      return;
    }
    let body;
    try {
      body = await deps.readBody(req);
    } catch (err) {
      deps.sendJson(res, 400, { error: 'Invalid JSON.' });
      return;
    }
    if (deps.bodyHasPassword(body)) {
      deps.sendJson(res, 400, { error: 'Password is not accepted here.' });
      return;
    }
    const src = (body && (body.writer || body)) || {};
    const ipi = cleanIpi(src.ipi);
    let parsed = ipi
      ? normalize(src)
      : (src.ipi_strict === true ? normalizePartial(src, current) : normalize(src));
    if (parsed.ok) {
      const strict = strictWriterIpi(parsed.writer, src);
      if (strict.error) parsed = strict;
    }
    if (parsed.ok && current && current.locked_at) {
      const sameIpi = parsed.writer.ipi === current.ipi;
      const samePro = parsed.writer.pro === current.pro
        && (parsed.writer.pro_other || '') === (current.pro_other || '');
      if (!sameIpi || !samePro) {
        deps.sendJson(res, 409, { error: 'Your IPI is locked on this account. Contact support to change it.', writer: current });
        return;
      }
      parsed.writer.ipi = current.ipi;
      parsed.writer.pro = current.pro;
      parsed.writer.pro_other = current.pro_other || '';
      parsed.writer.locked_at = current.locked_at;
    }
    if (parsed.ok) parsed = applyRightsInput(parsed.writer, src, current);
    if (parsed.ok && parsed.writer && parsed.writer.ipi && ((body && body.lock === true) || src.lock === true)) {
      if (!parsed.writer.locked_at) parsed.writer.locked_at = new Date().toISOString();
    }
    if (parsed.error) {
      deps.sendJson(res, 400, { error: parsed.error });
      return;
    }
    const saved = await deps.mergeFacts(row.id, { writer: parsed.writer });
    const stored = saved ? readWriter(deps.readStored(saved).writer) : parsed.writer;
    deps.sendJson(res, 200, { ok: true, writer: stored || parsed.writer });
  } catch (err) {
    if (err && err.code === 'ACCOUNTS_UNCONFIGURED') {
      deps.notConfigured(res);
      return;
    }
    deps.sendJson(res, 503, { error: 'Could not save your IPI right now.' });
  }
}

/**
 * Release record copy of writer IPI and PRO. Cleans whatever the split sheet sent per writer,
 * then puts the account's locked IPI on writer 1 (skipped for roster artists, whose writer is not
 * the account holder). Saved on our release row; the store API has no writer IPI field today.
 */
function attachToWriters(writers, locked, opts) {
  const list = Array.isArray(writers) ? writers : [];
  const mine = locked && locked.locked_at ? readWriter(locked) : null;
  const skipFirst = Boolean(opts && opts.roster);
  return list.map(function (w, index) {
    if (!w || typeof w !== 'object') return w;
    const row = Object.assign({}, w);
    delete row.ipi_locked;
    const ipi = cleanIpi(row.ipi);
    const okIpi = ipi && /^\d+$/.test(ipi) && ipi.length >= MIN_DIGITS && ipi.length <= MAX_DIGITS && !looksLikeSsn(row.ipi);
    if (okIpi) row.ipi = ipi; else delete row.ipi;
    const pro = normalizePro(row.pro);
    if (pro) row.pro = pro; else if (!row.pro || !String(row.pro).trim()) delete row.pro;
    if (index === 0 && mine && !skipFirst) {
      row.ipi = mine.ipi;
      row.pro = mine.pro;
      if (mine.pro_other) row.pro_other = mine.pro_other;
      row.ipi_source = 'settings_locked';
    }
    return row;
  });
}

module.exports = {
  PROS: PROS,
  MIN_DIGITS: MIN_DIGITS,
  MAX_DIGITS: MAX_DIGITS,
  cleanIpi: cleanIpi,
  looksLikeSsn: looksLikeSsn,
  normalizePro: normalizePro,
  normalize: normalize,
  normalizePartial: normalizePartial,
  applyRightsInput: applyRightsInput,
  cleanAccount: cleanAccount,
  readWriter: readWriter,
  attachToWriters: attachToWriters,
  hasForbiddenField: hasForbiddenField,
  handle: handle,
};
