'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const front = require('./style-front');

function read(rel) {
  return fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
}

const oldies = front.stylePrompt('oldies', 'sweet slow dance song about summer love');
assert.ok(/50s/.test(oldies), 'oldies maps onto the 50s era');
assert.ok(/doo-wop/i.test(oldies), 'oldies uses the doo-wop sound already in the style list');
assert.ok(/finger snaps/.test(oldies), 'the doo-wop sound words stay whole');
assert.ok(/slow/.test(oldies), 'slow dance stays slow');
assert.ok(/sweet/i.test(oldies), 'the vibe stays in the prompt');
assert.ok(/summer|breezy|beach/i.test(oldies), 'summer shows up as a feeling');
assert.ok(!/elvis|beatles|supremes|marvin|sinatra|presley|berry/i.test(oldies), 'oldies prompt names no artist');
assert.ok(!/suno/i.test(oldies), 'style prompt does not say Suno');
assert.ok(!/tonegrid/i.test(oldies), 'style prompt does not say ToneGrid');
assert.ok(!/[—–]/.test(oldies), 'style prompt has no em dash');

const motown = front.stylePrompt('motown', 'sweet');
assert.ok(/60s/.test(motown), 'motown maps onto the 60s');
assert.ok(/soul/i.test(motown), 'motown maps onto soul');
assert.ok(!/motown/i.test(motown), 'the prompt describes the sound instead of the label');

const doowop = front.mapWords('doo-wop');
assert.strictEqual(doowop.era, '50s');
assert.strictEqual(doowop.lead, 'doowop');

const roll = front.mapWords('50s rock and roll');
assert.strictEqual(roll.era, '50s');
assert.strictEqual(roll.lead, 'rock');

const named = front.stylePrompt('oldies like Elvis Presley', 'sweet slow dance');
assert.ok(!/elvis|presley/i.test(named), 'a named singer is left out');
assert.ok(/50s/.test(named));

assert.strictEqual(front.freshen('piano'), 'Rhodes', 'a plain piano ask uses the existing swap list');
const piano = front.stylePrompt('oldies', 'slow piano');
assert.ok(/Rhodes/.test(piano), 'piano in the vibe is swapped before it is copied');

const lyrics = front.lyricsPrompt('a summer night on the porch', 'sweet and slow');
assert.ok(/Write original lyrics/.test(lyrics));
assert.ok(/summer night on the porch/.test(lyrics));
assert.ok(/Copy lyrics prompt|Do not name a real artist/.test(lyrics));
assert.ok(!/suno|tonegrid/i.test(lyrics));
assert.ok(!/[—–]/.test(lyrics));
assert.strictEqual(front.lyricsPrompt('', ''), '');

const stylePage = read('style-generator.html');
const promptPage = read('prompt-generator.html');
const lab = read('song-lab.html');
const site = read('site.js');
const vercel = JSON.parse(read('vercel.json'));

['Style Generator', 'Prompt Generator', 'Copy style prompt', 'Genre or era', 'What do you want?'].forEach(function (label) {
  assert.ok(stylePage.includes(label), 'style page shows ' + label);
});
assert.ok(stylePage.includes('>Make style prompt</button>'));
assert.ok(promptPage.includes('Prompt Generator'));
assert.ok(promptPage.includes('<title>Prompt Generator for Song Ideas | PLAIGROUND</title>'));
assert.ok(promptPage.includes('<meta property="og:title" content="Prompt Generator for Song Ideas | PLAIGROUND" />'));
assert.ok(promptPage.includes('<meta property="og:url" content="https://www.wannaplai.com/prompt-generator" />'));
assert.ok(stylePage.includes('<meta property="og:url" content="https://www.wannaplai.com/style-generator" />'));
assert.ok(!/lyrics generator/i.test(promptPage.match(/<title>([^<]+)<\/title>/)[1]));
assert.ok(promptPage.includes('Song idea'));
assert.ok(promptPage.includes('>Copy lyrics prompt</button>'));
assert.ok(promptPage.includes('>Make lyrics prompt</button>'));
[stylePage, promptPage, lab].forEach(function (html) {
  assert.ok(html.includes('plai-bubble.js'), 'Ask Plai stays on the page');
  assert.ok(html.includes('plai-bubble.css'));
  assert.ok(html.includes('site.js'));
  assert.ok(!/[—–]/.test(html.replace(/<script[\s\S]*?<\/script>/g, '')));
  const visible = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '');
  assert.ok(!/suno/i.test(visible), 'visible copy does not say Suno');
  assert.ok(!/tonegrid/i.test(visible));
});
assert.ok(lab.includes('>Copy lyrics + style</button>'));
assert.ok(!lab.includes('Copy for Suno'));
assert.ok(lab.includes('href="/style-generator"') && lab.includes('>Style Generator</'));
assert.ok(lab.includes('href="/prompt-generator"') && lab.includes('>Prompt Generator</'));
assert.ok(site.includes('href: "/style-generator"') && site.includes('label: "Style Generator"'));
assert.ok(site.includes('href: "/prompt-generator"') && site.includes('label: "Prompt Generator"'));
assert.ok(site.includes('data-nav-group="style-generator"'));
assert.ok(site.includes('data-nav-group="prompt-generator"'));
assert.ok(vercel.rewrites.some(function (row) {
  return row.source === '/style-generator' && row.destination === '/style-generator.html';
}));
assert.ok(vercel.rewrites.some(function (row) {
  return row.source === '/prompt-generator' && row.destination === '/prompt-generator.html';
}));

console.log('lib/style-front.test.js ok');
console.log(oldies);
