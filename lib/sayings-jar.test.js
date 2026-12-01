'use strict';

const assert = require('assert');
const jar = require('./sayings-jar');

// Clean and add
assert.strictEqual(jar.cleanSaying('  Jesus   is <b>the</b> answer  '), 'Jesus is the answer');
assert.strictEqual(jar.cleanSaying('see https://x.com now'), 'see now');
assert.strictEqual(jar.cleanSaying('x'.repeat(200)).length, jar.MAX_SAYING);
assert.deepStrictEqual(jar.splitSayings('One\n\n  Two  \r\nThree'), ['One', 'Two', 'Three']);
let list = [];
let r = jar.addSaying(list, 'Honk if you love Jesus');
assert.ok(r.added);
list = r.list;
r = jar.addSaying(list, 'honk if you love jesus');
assert.ok(!r.added && r.reason === 'dupe');
assert.ok(!jar.addSaying(list, '   ').added);
for (let i = 0; i < 10; i += 1) list = jar.addSaying(list, 'saying ' + i).list;
assert.strictEqual(list.length, jar.MAX_SAYINGS);
assert.strictEqual(jar.addSaying(list, 'one more').reason, 'full');
assert.deepStrictEqual(jar.removeSaying(['a', 'B'], 'b'), ['a']);

// Plai picks a saying short enough to sing back, then moves on
const jarList = ['This is a very long saying that goes on and on and on forever', 'Mind the gap', 'Because I said so'];
assert.strictEqual(jar.pickSaying(jarList, []), 'Because I said so');
assert.strictEqual(jar.pickSaying(jarList, ['Because I said so']), 'Mind the gap');
assert.strictEqual(jar.pickSaying([], []), '');
assert.strictEqual(jar.nextSaying(['a', 'b', 'c'], 'c'), 'a');

// Lines: no dashes, no Suno. Echoes are dropped. A longer line that carries the saying is kept.
const lines = jar.usableLines([
  '1. "Sing it back to me"',
  'Because I said so, and I say it twice',
  'Take it slow \u2014 take it home',
  'Suno made this',
  'because i said so.',
  'Sing it back to me',
  ''
], 'Because I said so', []);
assert.deepStrictEqual(lines, ['Sing it back to me', 'Because I said so, and I say it twice', 'Take it slow, take it home', 'made this']);
assert.ok(lines.every(function (l) { return !/[\u2014\u2013]/.test(l) && !/suno/i.test(l); }));
assert.ok(jar.fallbackLines('Sing it back to me').every(function (l) { return !/sing it back to me/i.test(l); }));

// Options: the saying is in both, word for word, and marked as the writer's
const opts = jar.buildOptions('Mind the gap', ['That is where I stand.', 'Watch my step.', 'spare']);
assert.strictEqual(opts.length, 2);
assert.strictEqual(opts[0].text, 'Mind the gap\nThat is where I stand.');
assert.strictEqual(opts[1].text, 'Watch my step.\nMind the gap');
opts.forEach(function (o) {
  assert.ok(o.text.indexOf('Mind the gap') !== -1);
  const marks = jar.optionMarks(o);
  assert.strictEqual(marks.length, o.text.length);
  const mine = o.text.split('').filter(function (c, i) { return marks[i] === 'u'; }).join('');
  assert.ok(mine.indexOf('Mind the gap') !== -1);
  assert.ok(marks.indexOf('a') !== -1);
});

// A line that already carries the saying becomes the option, with the writer's exact words inside
const inline = jar.buildOption('Mind the gap', 'Please mind the GAP, my friend', true);
assert.strictEqual(inline.text, 'Please Mind the gap, my friend');
assert.deepStrictEqual(inline.parts.map(function (p) { return p.mine; }), [false, true, false]);
const inlineMarks = jar.optionMarks(inline);
assert.strictEqual(inlineMarks.length, inline.text.length);
assert.strictEqual(inline.text.slice(inlineMarks.indexOf('u'), inlineMarks.lastIndexOf('u') + 1), 'Mind the gap');
// Not on a word boundary: treated as a separate line, saying kept whole
const nonWord = jar.buildOption('so', 'Also this', true);
assert.strictEqual(nonWord.text, 'so\nAlso this');

// Keeping appends and never changes what the writer already typed
const prevText = 'My own line.';
const prevMarks = 'u'.repeat(prevText.length);
const next = jar.appendOption(prevText, prevMarks, opts[0]);
assert.ok(next.text.indexOf(prevText + '\n') === 0);
assert.strictEqual(next.marks.length, next.text.length);
assert.strictEqual(next.marks.slice(0, prevText.length), prevMarks);
const fresh = jar.appendOption('', '', opts[1]);
assert.strictEqual(fresh.text, opts[1].text);
assert.strictEqual(fresh.marks.length, fresh.text.length);

// Dedicated action options: whole lines, saying restored to the writer's exact words and marked as theirs
const ded = jar.optionFromLines('Camar\u00F3n que se duerme', ['Y si te duermes, camar\u00F3n QUE se duerme', 'la corriente se lo lleva']);
assert.strictEqual(ded.text, 'Y si te duermes, Camar\u00F3n que se duerme\nla corriente se lo lleva');
const dm = jar.optionMarks(ded);
assert.strictEqual(dm.length, ded.text.length);
assert.strictEqual(ded.text.slice(dm.indexOf('u'), dm.indexOf('u') + 21), 'Camar\u00F3n que se duerme');
assert.ok(ded.dedicated);
const dedPlain = jar.optionFromLines('Mind the gap', ['Hold my hand', 'Mind the gap']);
assert.deepStrictEqual(dedPlain.parts.map(function (p) { return [p.mine, p.nl]; }), [[false, false], [true, true]]);

// Brand copy: no em or en dashes, no Suno, no hype, no "play"
const copy = Object.keys(jar.COPY).map(function (k) { return jar.COPY[k]; }).join(' ');
assert.ok(!/[\u2014\u2013]/.test(copy));
assert.ok(!/suno/i.test(copy));
assert.ok(!/\bplay/i.test(copy));
assert.ok(!/amazing|best|incredible|revolution|game-chang/i.test(copy));

console.log('sayings-jar ok');
