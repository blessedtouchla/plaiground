'use strict';

const assert = require('assert');
const plans = require('./plans');

function uuid(n) {
  const hex = String(n).padStart(12, '0');
  return '11111111-1111-4111-8111-' + hex;
}

function row(plan, releases) {
  const ids = [];
  const at = [];
  (releases || []).forEach((item) => {
    if (typeof item === 'string') {
      ids.push(item);
      at.push(null);
      return;
    }
    ids.push(item.id);
    at.push(item.at || null);
  });
  return { plan, tonegrid_release_ids: ids, tonegrid_release_at: at };
}

function run() {
  const now = new Date('2026-08-23T12:00:00.000Z');
  assert.strictEqual(plans.calendarMonthKey(now), '2026-08');
  assert.strictEqual(plans.BASIC_LIMIT, 1);
  assert.strictEqual(plans.CREATOR_MONTHLY, 8);

  const emptyBasic = plans.evaluate(row('basic', []), now);
  assert.strictEqual(emptyBasic.allowed, true);
  assert.strictEqual(emptyBasic.used, 0);
  assert.strictEqual(emptyBasic.limit, null);
  assert.strictEqual(emptyBasic.period, 'lifetime');
  assert.strictEqual(emptyBasic.album_allowed, true);

  const basicAlbum = plans.evaluate(row('basic', []), now, { type: 'album' });
  assert.strictEqual(basicAlbum.allowed, true);
  assert.strictEqual(basicAlbum.album_allowed, true);
  assert.ok(!basicAlbum.error);

  const freeAlbum = plans.evaluate({ plan: null, tonegrid_release_ids: [] }, now, { type: 'album' });
  assert.strictEqual(freeAlbum.plan, 'basic');
  assert.strictEqual(freeAlbum.allowed, true);
  assert.strictEqual(freeAlbum.album_allowed, true);

  const creatorAlbum = plans.evaluate(row('creator', [{ id: uuid(1), at: '2026-08-01T00:00:00.000Z' }]), now, { type: 'album' });
  assert.strictEqual(creatorAlbum.allowed, true);
  assert.strictEqual(creatorAlbum.album_allowed, true);
  assert.strictEqual(creatorAlbum.used, 1, 'one album counts as one release');

  const usedBasic = plans.evaluate(row('basic', [uuid(1)]), now);
  assert.strictEqual(usedBasic.allowed, true);
  assert.strictEqual(usedBasic.used, 1);
  assert.strictEqual(usedBasic.limit, null);
  assert.ok(!usedBasic.error);

  const continueSame = plans.evaluate(row('basic', [uuid(1)]), now, { continueReleaseId: uuid(1) });
  assert.strictEqual(continueSame.allowed, true);
  assert.strictEqual(continueSame.continuing, true);

  const continueOther = plans.evaluate(row('basic', [uuid(1)]), now, { continueReleaseId: uuid(2) });
  assert.strictEqual(continueOther.allowed, true);

  const noPlan = plans.evaluate({ tonegrid_release_ids: [uuid(1)] }, now);
  assert.strictEqual(noPlan.plan, 'basic');
  assert.strictEqual(noPlan.allowed, true);
  assert.strictEqual(noPlan.limit, null);

  const freePlan = plans.evaluate({ plan: 'free', tonegrid_release_ids: [uuid(1), uuid(2)] }, now);
  assert.strictEqual(freePlan.plan, 'basic');
  assert.strictEqual(freePlan.allowed, true);
  assert.strictEqual(freePlan.limit, null);

  const creatorOpen = plans.evaluate(row('creator', [
    { id: uuid(1), at: '2026-08-01T00:00:00.000Z' },
    { id: uuid(2), at: '2026-08-10T00:00:00.000Z' },
    { id: uuid(3), at: '2026-07-31T23:00:00.000Z' },
  ]), now);
  assert.strictEqual(creatorOpen.allowed, true);
  assert.strictEqual(creatorOpen.used, 2);
  assert.strictEqual(creatorOpen.limit, 8);
  assert.strictEqual(creatorOpen.period, 'month');

  const sevenThisMonth = [];
  for (let i = 1; i <= 7; i += 1) sevenThisMonth.push({ id: uuid(i), at: '2026-08-0' + i + 'T00:00:00.000Z' });
  for (let i = 8; i <= 20; i += 1) sevenThisMonth.push({ id: uuid(i), at: '2026-07-01T00:00:00.000Z' });
  const creator7 = plans.evaluate(row('creator', sevenThisMonth), now);
  assert.strictEqual(creator7.allowed, true);
  assert.strictEqual(creator7.used, 7);

  const eightThisMonth = sevenThisMonth.slice();
  eightThisMonth[6] = { id: uuid(7), at: '2026-08-07T00:00:00.000Z' };
  eightThisMonth.splice(7, 0, { id: uuid(21), at: '2026-08-20T00:00:00.000Z' });
  const creator8 = plans.evaluate(row('creator', eightThisMonth), now);
  assert.strictEqual(creator8.allowed, false);
  assert.strictEqual(creator8.used, 8);
  assert.strictEqual(creator8.error, plans.CREATOR_ERROR);

  const undated8 = [];
  for (let i = 1; i <= 8; i += 1) undated8.push(uuid(i));
  const creatorUndated = plans.evaluate(row('creator', undated8), now);
  assert.strictEqual(creatorUndated.allowed, false, 'missing timestamps count as this month');
  assert.strictEqual(creatorUndated.used, 8);

  const lastMonthOnly = [];
  for (let i = 1; i <= 8; i += 1) lastMonthOnly.push({ id: uuid(i), at: '2026-07-15T00:00:00.000Z' });
  const creatorReset = plans.evaluate(row('creator', lastMonthOnly), now);
  assert.strictEqual(creatorReset.allowed, true);
  assert.strictEqual(creatorReset.used, 0);

  const pro = plans.evaluate(row('pro', eightThisMonth.concat(lastMonthOnly)), now);
  assert.strictEqual(pro.allowed, true);
  assert.strictEqual(pro.limit, null);
  assert.strictEqual(pro.album_allowed, true);
  assert.ok(!pro.error);

  const heldPro = plans.evaluate(Object.assign(row('pro', [uuid(1)]), { status: 'hold' }), now);
  assert.strictEqual(heldPro.allowed, false, 'hold stays blocked after the one-release slot');
  assert.strictEqual(heldPro.plan, 'basic');
  assert.strictEqual(heldPro.limit, 1);
  assert.strictEqual(heldPro.album_allowed, false);
  assert.strictEqual(heldPro.error, plans.BASIC_ERROR);

  const heldEmpty = plans.evaluate(Object.assign(row('creator', []), { status: 'hold' }), now);
  assert.strictEqual(heldEmpty.allowed, true, 'hold still allows the one-release slot');
  assert.strictEqual(heldEmpty.album_allowed, false, 'hold stays blocked from albums');

  const warnedPro = plans.evaluate(Object.assign(row('pro', [uuid(1)]), { status: 'warning' }), now);
  assert.strictEqual(warnedPro.allowed, true, 'warning does not lock upload beyond Basic');
  assert.strictEqual(warnedPro.plan, 'pro');

  const staffBasic = plans.evaluate(Object.assign(row('basic', eightThisMonth.concat(lastMonthOnly)), {
    email: 'email.plaiground+lab@gmail.com',
    email_confirmed_at: new Date().toISOString(),
  }), now);
  assert.strictEqual(staffBasic.plan, 'pro', 'staff Gmail alias is unlimited Pro on evaluate');
  assert.strictEqual(staffBasic.allowed, true);
  assert.strictEqual(staffBasic.limit, null);
  assert.strictEqual(staffBasic.album_allowed, true);

  const victoriaCreator = plans.evaluate(Object.assign(row('creator', eightThisMonth), {
    email: 'victoriaimtanes@gmail.com',
  }), now);
  assert.strictEqual(victoriaCreator.plan, 'creator', 'Victoria stays on her stored Creator plan');
  assert.strictEqual(victoriaCreator.allowed, false);

  console.log('plans.test.js ok');
}

run();
