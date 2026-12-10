'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function read(file) {
  return fs.readFileSync(path.join(__dirname, file), 'utf8');
}

function run() {
  const review = read('review.html');
  const submitted = read('submitted.html');
  const split = read('split-sheet.html');
  const attest = read('attest.html');

  ['$199', '$49', '$248', 'Distribution lead', 'fees shown in full'].forEach(function (needle) {
    assert.ok(review.indexOf(needle) === -1, 'review.html still has ' + needle);
    assert.ok(submitted.indexOf(needle) === -1, 'submitted.html still has ' + needle);
    assert.ok(split.indexOf(needle) === -1, 'split-sheet.html still has ' + needle);
    assert.ok(attest.indexOf(needle) === -1, 'attest.html still has ' + needle);
  });

  assert.ok(review.indexOf('$0.00') !== -1);
  assert.ok(review.indexOf('Total') !== -1 && review.indexOf('strong class="total"') !== -1);
  assert.ok(review.indexOf('Nothing is charged on this screen') !== -1);
  assert.ok(review.indexOf('Nothing is charged on this screen.') !== -1);
  assert.ok(review.indexOf('Included in membership') === -1);
  assert.ok(review.indexOf('data-review-upsell') !== -1);
  assert.ok(review.indexOf('checkout.js') === -1);
  assert.ok(review.indexOf('data-checkout-plan') === -1);
  assert.ok(review.indexOf('Pay and submit') === -1);
  assert.ok(review.indexOf('Charged now') === -1);
  assert.ok(review.indexOf('Every store costs the same one fee') === -1);
  assert.ok(review.indexOf('Optional · $9.99') === -1);
  assert.ok(review.indexOf('Pre-screen your audio') === -1);
  assert.ok(review.indexOf('Run pre-screen') === -1);
  assert.ok(!/Due now[\s\S]*\$9\.99/.test(review));
  assert.ok(!/Distribution\$0/.test(review));

  assert.ok(submitted.indexOf('164 of 163 stores') === -1);
  assert.ok(submitted.indexOf('data-submit-stores') !== -1);
  assert.ok(submitted.indexOf('data-submit-release-date') !== -1);
  assert.ok(submitted.indexOf('data-submit-deliver-date') !== -1);
  assert.ok(submitted.indexOf('PG-2026-0314') === -1);
  assert.ok(submitted.indexOf('12 Sep') === -1);
  assert.ok(submitted.indexOf('M. Hale') === -1);
  assert.ok(submitted.indexOf('I. Novak') === -1);
  assert.ok(submitted.indexOf('$0.00 · included') !== -1);
  assert.ok(submitted.indexOf('included in membership') === -1);
  assert.ok(submitted.indexOf('Distribution is included. Nothing extra was charged on this release.') !== -1);
  assert.ok(review.indexOf('Nothing is charged on this screen.') !== -1);
  assert.ok(review.indexOf('Included in membership') === -1);
  assert.ok(split.indexOf('Included with your free account') !== -1);
  assert.ok(split.indexOf('Free with your account') !== -1, 'split sheet distribution is free with the account');
  assert.ok(split.indexOf('included in membership') === -1);
  assert.ok(split.indexOf('None taken by PLAIGROUND') !== -1);
  assert.ok(split.indexOf('Publishing registration') !== -1);

  assert.ok(review.indexOf('data-review-cover') !== -1, 'review.html thumbnail has a cover hook');
  const storeClientAt = review.search(/src="store-client\.js(\?v=[^"]+)?"/);
  assert.ok(storeClientAt !== -1, 'review.html loads store-client.js');
  ['lib/cover-url.js', 'lib/cover-preview.js', 'lib/object-hop.js'].forEach(function (src) {
    assert.ok(
      review.indexOf('src="' + src) !== -1,
      'review.html loads ' + src + ' so the cover thumbnail can resolve'
    );
    assert.ok(
      review.indexOf('src="' + src) < storeClientAt,
      src + ' must load before store-client.js'
    );
  });

  const upsell = { hidden: true, classList: { tokens: Object.create(null), toggle(name, force) { if (force) this.tokens[name] = true; else delete this.tokens[name]; } } };
  function bind(plan, paid) {
    const context = {
      document: {
        querySelector(sel) { return sel === '[data-review-upsell]' ? upsell : null; },
      },
      window: {
        PlaigroundMembership: {
          currentPlan() { return plan; },
          hasPaidAccess() { return paid; },
          whenReady(cb) { cb(); },
        },
      },
    };
    context.window.document = context.document;
    const src = review.match(/<script>\s*\(function \(\) \{[\s\S]*?\}\)\(\);\s*<\/script>/);
    assert.ok(src, 'missing review upsell script');
    vm.runInNewContext(src[0].replace(/^<script>/, '').replace(/<\/script>$/, ''), context);
    return upsell.hidden;
  }

  assert.strictEqual(bind('basic', false), true, 'no plan upsell on review');
  upsell.hidden = false;
  assert.strictEqual(bind('creator', true), true, 'no plan upsell on review');
  upsell.hidden = false;
  assert.strictEqual(bind('pro', true), true, 'no plan upsell on review');

  function planNode(plans, hidden) {
    return {
      hidden: Boolean(hidden),
      attrs: { 'data-for-plans': plans },
      getAttribute(name) { return this.attrs[name]; },
      classList: { tokens: Object.create(null), toggle(name, force) { if (force) this.tokens[name] = true; else delete this.tokens[name]; } },
    };
  }
  function applyForPlan(plan) {
    const nodes = [
      planNode('basic', false),
      planNode('creator pro', true),
    ];
    const membership = fs.readFileSync(path.join(__dirname, 'membership.js'), 'utf8');
    const context = {
      localStorage: { getItem() { return plan; }, setItem() {}, removeItem() {} },
      sessionStorage: { getItem() { return plan; }, setItem() {}, removeItem() {} },
      document: {
        currentScript: { getAttribute() { return null; } },
        readyState: 'complete',
        querySelector() { return null; },
        querySelectorAll(sel) { return sel === '[data-for-plans]' ? nodes : []; },
        addEventListener() {},
      },
      location: { href: 'review.html', pathname: '/review.html', search: '', replace() {} },
      fetch: undefined,
    };
    context.window = context;
    vm.runInNewContext(membership, context);
    context.PlaigroundMembership.recordPlan(plan);
    context.PlaigroundMembership.applyPlanCopy();
    return nodes;
  }
  const basicNodes = applyForPlan('basic');
  assert.strictEqual(basicNodes[0].hidden, false, 'Basic keeps distribution-only copy');
  assert.strictEqual(basicNodes[1].hidden, true, 'Basic hides publishing-included copy');
  const creatorNodes = applyForPlan('creator');
  assert.strictEqual(creatorNodes[0].hidden, true, 'Creator hides Basic-only copy');
  assert.strictEqual(creatorNodes[1].hidden, false, 'Creator keeps publishing + distribution copy');
  const proNodes = applyForPlan('pro');
  assert.strictEqual(proNodes[0].hidden, true, 'Pro hides Basic-only copy');
  assert.strictEqual(proNodes[1].hidden, false, 'Pro keeps publishing + distribution copy');

  console.log('review-fees.test.js ok');
}

run();
