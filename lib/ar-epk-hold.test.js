'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

function read(rel) {
  return fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
}

function visible(html) {
  return html
    .replace(/<script\b[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ');
}

function run() {
  const ar = read('ar.html');
  const epk = read('epk.html');
  const index = read('index.html');
  const css = read('site.css');
  const vercel = read('vercel.json');
  const seen = visible(ar + '\n' + epk);

  assert.ok(/Release your music free/.test(ar), 'A&R page leads with free release');
  assert.ok(/All free, all ways\./.test(ar), 'A&R page uses the free tagline');
  assert.ok(!/\$\d/.test(visible(ar)), 'A&R page shows no dollar prices');
  assert.ok(/Persona kit/i.test(ar) && /Hosted EPK/i.test(ar), 'Act Pack includes persona kit and hosted EPK');
  assert.ok(/Release QC/i.test(ar) && /Compliance routing/i.test(ar) && /Plai Research/i.test(ar), 'Act Pack includes release QC, compliance routing, and Plai Research');
  assert.ok(/Human<\/strong>\s*·\s*<strong>AI-assisted<\/strong>\s*·\s*<strong>Fully AI/i.test(ar), 'disclosure names the three classes');
  assert.ok(/one update/i.test(ar), 'hosted EPK includes one update');
  assert.ok(!/\$79/.test(ar) && !/Growth campaign|Sync package/.test(ar), 'A&R page drops the old EPK, Growth campaign, and Sync package');
  assert.ok(!/Coming soon \/ join waitlist/.test(ar) && !/Join the waitlist/.test(ar), 'A&R page does not keep the old waitlist line');
  assert.ok(/data-apply-package="A&amp;R Act Pack"/.test(ar) === false && /Talk to A&amp;R/.test(ar), 'A&R still offers a way to talk');
  assert.ok(/A&amp;R without Distro/.test(ar), 'A&R does not require Distro');
  assert.ok(!/pricing on request/i.test(ar), 'A&R does not say pricing on request');
  const arHeader = ar.match(/<header class="nav">[\s\S]*?<\/header>/);
  assert.ok(arHeader && !/Growth campaign|Sync package|href="[^"]*sync\.html"/.test(arHeader[0]), 'Growth and Sync stay off the A&R header');
  assert.ok(/Already releasing elsewhere\? Start here\./.test(ar), 'A&R works without a PLAIGROUND release');
  assert.ok(/A&amp;R without Distro/.test(ar), 'already-releasing path is A&R without Distro');
  assert.ok(/href="contact\.html"/.test(ar), 'Act Pack CTA goes to contact, not a new Stripe charge');
  assert.ok(!/data-checkout-plan/.test(ar), 'Act Pack does not start Checkout');

  const q3 = 'EPK included, because acts need a pack, not a file.';
  assert.ok(epk.includes(q3), 'EPK keeps the pack quote');

  assert.ok(/No fake trauma bios/i.test(seen), 'soft-stop: no fake trauma bios');
  assert.ok(/No fake bios/i.test(seen), 'soft-stop: no fake bios');
  assert.ok(/No secret-human AI/i.test(seen), 'soft-stop: no secret-human AI');
  assert.ok(/No bury-Human/i.test(seen), 'soft-stop: no bury-Human');
  assert.ok(/No guaranteed placements or streams/i.test(seen), 'soft-stop: no guaranteed placements');
  assert.ok(/No detector promises/i.test(seen), 'soft-stop: no detector promises');
  assert.ok(/No spam farms/i.test(seen), 'soft-stop: no spam farms');

  assert.ok(/Disclosure line/i.test(epk) && /mix %/i.test(epk), 'EPK includes disclosure line + mix %');
  assert.ok(/Sync-ready notes/i.test(epk) && /stems/i.test(epk) && /instrumental/i.test(epk) && /one-stop/i.test(epk), 'EPK includes sync-ready notes');
  assert.ok(/All free, all ways\./.test(epk) && !/\$\d/.test(visible(epk)), 'EPK is free and shows no dollar price');
  assert.ok(!/pricing on request/i.test(epk) && !/data-checkout-plan/.test(epk), 'EPK does not start checkout');
  assert.ok(/bio/i.test(epk) && /Photos/i.test(epk) && /Music embeds/i.test(epk) && /One-sheet/i.test(epk) && /Socials/i.test(epk), 'EPK lists core pack pieces');

  assert.ok(!/\$14\.99|\$19\.99|\$149/.test(visible(ar)), 'A&R does not sell a membership or an Act Pack price');
  assert.ok(!/ToneGrid|DistroKid|InterSpace|\bFrank\b|hop\.put|object hop/i.test(seen), 'pages do not invent hop or name a store partner');
  assert.ok(!/Spotify for Artists|SubmitHub|UnitedMasters|CD Baby/i.test(seen), 'pages do not name a distributor brand beyond PLAIGROUND/wannaplai');
  assert.ok(!/we guarantee (playlist|placement|streams)|guaranteed #1|playlist guarantee/i.test(seen), 'no guaranteed placement promise copy');

  const arNav = ar.match(/<nav class="nav-links"[^>]*>[\s\S]*?<\/nav>/);
  const epkNav = epk.match(/<nav class="nav-links"[^>]*>[\s\S]*?<\/nav>/);
  assert.ok(arNav && /data-nav-group="release"[\s\S]*artist-services\.html/.test(arNav[0]), 'A&R sits under Artist services, not as a top-level plan link');
  assert.ok(arNav && !/>\s*Fully AI\s*</i.test(arNav[0]) && !/>\s*AI-assisted\s*</i.test(arNav[0]), 'disclosure classes are not primary nav categories');
  assert.ok(epkNav && /data-nav-group="release"[\s\S]*artist-services\.html/.test(epkNav[0]), 'EPK page uses the same Release group');

  assert.ok(/href="\/epk-maker"/.test(index), 'homepage links the public EPK page');
  const hero = index.match(/<section class="hero"[\s\S]*?<\/section>/);
  assert.ok(hero && !/ar\.html|epk\.html/.test(hero[0]), 'A&R/EPK stay out of the hero primary CTA cluster');
  assert.ok(!/class="btn[^"]*" href="ar\.html"/.test(index) && !/class="btn[^"]*" href="epk\.html"/.test(index), 'A&R/EPK are not button primaries on the homepage');
  const indexNav = index.match(/<nav class="nav-links"[^>]*>[\s\S]*?<\/nav>/);
  assert.ok(indexNav && /How It Works/.test(indexNav[0]), 'homepage nav lists How It Works');
  assert.ok(indexNav && !/class="btn[^"]*"[^>]*href="ar\.html"/.test(indexNav[0]), 'A&R is not a nav button primary');
  const indexFooter = index.match(/<footer[\s\S]*?<\/footer>/);
  assert.ok(indexFooter && /href="\/faq"/.test(indexFooter[0]) && /href="\/epk-maker"/.test(indexFooter[0]) && /href="\/blog"/.test(indexFooter[0]), 'homepage quiet footer keeps FAQ, EPK, and Blog');

  assert.ok(/"source":\s*"\/ar"/.test(vercel) && /"destination":\s*"\/ar\.html"/.test(vercel), 'vercel rewrites /ar');
  assert.ok(/"source":\s*"\/epk"/.test(vercel) && /"destination":\s*"\/epk\.html"/.test(vercel), 'vercel rewrites /epk');
  assert.ok(/"source":\s*"\/already-released"/.test(vercel) && /"destination":\s*"\/already-released\.html"/.test(vercel), 'vercel rewrites /already-released');
  const released = read('already-released.html');
  assert.ok(/<h1>Already out\? Put it to work\.<\/h1>/.test(released), 'already-released headline stays');
  assert.ok(/Keep your distributor\. Your songs stay where they are\./.test(released), 'already-released keeps the catalog where it is');
  assert.ok(/no field to paste a released song link/.test(released), 'already-released does not invent a song-link import');
  assert.ok(/no migrate button/.test(released), 'already-released keeps the no-migrate-button fact');
  assert.ok(/href="signup.html\?plan=basic"/.test(released), 'already-released CTA uses the existing signup');

  const cutStart = css.indexOf('/* -- PLAIGROUND A&R + EPK');
  assert.ok(cutStart !== -1, 'site.css has the A&R/EPK cut');
  const cut = css.slice(cutStart);
  assert.ok(/#f3cb47/i.test(cut) && /#782fb1/i.test(cut), 'A&R/EPK accents use gold and purple');
  assert.ok(!/#d03083|#D03083|#A2FF00|#3[Ff][Ee]07[Aa]|#F09416/.test(cut), 'A&R/EPK cut stays off competing primaries');

  assert.ok(!/epk\/example|fake artist|press quote from/i.test(seen), 'no invented example EPK bios or press quotes');

  const artists = read('artists.html');
  assert.ok(artists.includes('class="artists-act-edu"'), 'Artist Profiles carries Act, not just files education');
  assert.ok(/href="ar\.html">A&R · EPK included</.test(artists), 'Artist Profiles soft-links A&R');
  assert.ok(/href="epk\.html">What’s in an EPK</.test(artists), 'Artist Profiles soft-links EPK');

  console.log('lib/ar-epk-hold.test.js ok');
}

run();
