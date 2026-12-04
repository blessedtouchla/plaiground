'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

function read(file) {
  return fs.readFileSync(path.join(__dirname, file), 'utf8');
}

const APP_PAGES = [
  'dashboard.html',
  'how.html',
  'releases.html',
  'song.html',
  'splits.html',
  'splits-empty.html',
  'earnings.html',
  'analytics.html',
  'payouts.html',
  'settings.html',
  'plan-confirm.html',
  'artists.html',
  'profile.html',
  'library.html',
  'boosts.html',
  'chart-push.html',
  'streaming-push.html',
  'social-push.html',
  'video-collect.html',
  'publishing-register.html',
  'faq.html',
  'contact.html',
  'plai.html',
  'problem.html',
];

function run() {
  const index = read('index.html');
  const indexNav = index.match(/<nav class="nav-links"[^>]*>[\s\S]*?<\/nav>/);
  const indexHero = index.match(/<section class="hero"[\s\S]*?<\/section>/) || [''];
  assert.ok(indexNav && !/Have a problem\?/.test(indexNav[0]), 'public landing nav must not add Have a problem?');
  assert.ok(!/Have a problem\?/.test(indexHero[0]), 'public landing hero must not add Have a problem?');
  assert.ok(!index.includes('data-have-problem'), 'public landing must not ship the signed-in problem control');
  assert.ok(index.includes('Wanna plai?'), 'homepage eyebrow is the Wanna plai? call');
  assert.ok(!/Built for any AI music creator/i.test(index), 'homepage must not use the AI-only eyebrow');
  assert.ok(!/for AI music creators/i.test(index), 'homepage meta must not say for AI music creators');
  assert.ok(/for artists and all music/i.test(index), 'homepage meta must be all-music');
  assert.ok(/100% of your recording royalties\. Publishing is optional, under a separate agreement/i.test(index), 'homepage promises 100% of recording royalties');
  assert.ok(index.includes('class="public-header-tools"'), 'homepage HTML pins Login outside the drawer');
  assert.ok(/class="public-header-tools"[\s\S]*href="login.html">Log in/.test(index), 'homepage phone Login is in the header cluster');
  assert.ok(index.includes('public-menu-toggle'), 'homepage HTML has the public menu toggle');
  assert.ok(/class="btn btn-gold btn-md" href="signup\.html">Join free</.test(indexHero[0]), 'homepage gold CTA is Join free');
  assert.ok(!/<section class="hero"[\s\S]*Join for free/.test(index), 'hero does not keep a second Join for free primary');
  assert.ok(!/Put my team to work/.test(indexHero[0]), 'hero keeps a single primary');
  assert.ok(/class="steps distro-pipe"[\s\S]*<p class="eyebrow">Distribution<\/p>[\s\S]*\$2\.49 per song[\s\S]*href="signup\.html">Distribute my song</.test(index), 'homepage store section names Distribution and the release button');

  const how = read('how-it-works.html');
  const howAppCopy = read('how.html');
  assert.ok(!/Built for AI-assisted creators/i.test(how), 'how-it-works must not lead as AI-only');
  assert.ok(/<h1>Market the act\.<\/h1>/.test(how), 'how-it-works leads with marketing the act');
  assert.ok(/id="distribute"/.test(how) && /We also get the release on the stores\./.test(how), 'store delivery stays a supporting line');
  const howHero = how.match(/<section class="page-hero[\s\S]*?<\/section>/) || [''];
  assert.ok(!/\$2\.49/.test(howHero[0]), 'how-it-works does not lead with the per-song price');
  assert.ok(/<p class="eyebrow">Distribution<\/p>[\s\S]*\$2\.49 per song[\s\S]*Distribution is optional[\s\S]*href="signup\.html">Distribute my song</.test(how), 'distribute section names the phase, the price, and the release button');
  assert.ok(/id="after-upload"/.test(how) && /Package the act\./.test(how), 'After upload track packages the act');
  assert.ok(how.includes('<h3>Upload</h3>') && how.includes('<h3>Release</h3>') && how.includes('<h3>Get paid</h3>'), 'Distribute steps stay Upload / Release / Get paid');
  assert.ok(/Label clearly/.test(how) && /A&amp;R optional/.test(how), 'After upload names label, then optional A&R');
  assert.ok(!/for life|forever/i.test(how), 'how-it-works does not say for life');
  assert.ok(!/Three steps from/.test(how), 'how-it-works does not sell the company as only three steps');
  assert.ok(!/one membership that gets the song into stores/i.test(how), 'how-it-works does not sell a membership hero');
  assert.ok(!/data-checkout-plan/.test(how), 'how-it-works does not start the old plan checkout');
  ['how.html'].forEach(function (file) {
    const html = read(file);
    const cols = html.match(/<article class="how-col">[\s\S]*?<\/article>/g) || [];
    const whoIdx = html.indexOf('class="how-who"');
    const stepsIdx = html.indexOf('how-cols');
    assert.strictEqual(cols.length, 3, file + ' has exactly three numbered steps');
    assert.ok(whoIdx !== -1 && stepsIdx !== -1 && whoIdx < stepsIdx, file + ' keeps who-this-is-for above the three steps');
    assert.ok(html.includes('Who this is for'), file + ' names who this is for');
    assert.ok(/Independent artists/i.test(html) && /human, AI-assisted, or full AI/i.test(html), file + ' is for human, AI-assisted, or full AI artists');
    assert.ok(/one free account that gets the song into stores/i.test(html), file + ' states the free account');
    assert.ok(/publishing, boosts, and payouts/i.test(html), file + ' names publishing, boosts, and payouts');
    assert.ok(/PLAIGROUND takes 0%/i.test(html) && /Artists keep 100% of their royalties/i.test(html), file + ' states 0% take and artists keep their royalties');
    assert.ok(html.includes('Three steps from') && html.includes('upload to paid.'), file + ' restores Three steps from upload to paid');
    assert.ok(!html.includes('Four steps from') && !html.includes('Five steps from'), file + ' must not keep four or five steps');
    assert.ok(html.includes('<h3>Upload</h3>') && html.includes('<h3>Release</h3>') && html.includes('<h3>Get paid</h3>'), file + ' steps stay Upload / Release / Get paid');
    assert.ok(!html.includes('<h3>Artist profile</h3>') && !/01\s*Artist profile/.test(html), file + ' must not number Artist profile as a How it works step');
    const note = 'And a cherry on top: make your Artist profile once so stores know who you are.';
    const noteIdx = html.indexOf(note);
    assert.ok(noteIdx !== -1, file + ' mentions Artist profile as a cherry-on-top above the steps');
    assert.ok(html.includes('class="how-who-note"') && html.indexOf('class="how-who-note"') < stepsIdx, file + ' keeps the Artist profile note in who-this-is-for, not the numbered list');
    assert.ok(noteIdx < stepsIdx, file + ' puts the Artist profile mention above the three steps');
    assert.strictEqual((html.match(/<div class="n [pmg]">0[1-9]<\/div>/g) || []).length, 3, file + ' still has exactly three numbered step badges');
    assert.ok(html.includes('Drop your finished track, cover art, and lyrics. Tell us what is human and what is AI-assisted.'), file + ' Upload step copy stays');
    assert.ok(html.includes('We generate the split sheet, everyone signs, and we deliver on the date you choose.'), file + ' Release step body stays date-first');
    assert.ok(html.includes('Distribution to 50+ platforms'), file + ' Release bullet names 50+ platforms');
    assert.ok(!/\b220\b/.test(html) && !/\b200\b/.test(html), file + ' must not invent a 220 / 200 store count');
    assert.ok(!/the stores we send to/i.test(html) && !/live store catalog/i.test(html), file + ' must not say stores we send to or live store catalog');
    assert.ok(html.includes('Distribution to 50+ platforms') || html.includes('Upload + distribution to 50+ platforms'), file + ' names 50+ platforms');
    assert.ok(html.includes('Royalties hit your dashboard automatically. Every artist can see earnings and withdraw them.'), file + ' Get paid is open to every artist');
    assert.ok(/Publishing, Boosts, and payouts are open to every artist/i.test(html), file + ' Get paid does not gate on a plan');
    assert.ok(!/ToneGrid|InterSpace|DistroKid|\bFrank\b/i.test(html), file + ' must not name a store partner');
  });
  assert.ok(!/human authorship is required/i.test(how), 'do not require human authorship');
  assert.ok(!/Keep 100%/i.test(how), 'do not invent keep-100% copy on how-it-works');
  assert.ok(!/\d+\s*%\s*(of (streams|revenue)|DSP|Spotify|Apple)/i.test(how), 'do not invent DSP percentages on how-it-works');
  assert.ok(!/ToneGrid (takes|take|fee|commission|cut)/i.test(how), 'do not invent a ToneGrid take on how-it-works');
  assert.ok(!/migrate/i.test(how), 'how-it-works must not add catalog migrate UI');
  assert.ok(!/distrokid/i.test(how), 'how-it-works does not name a distributor');
  assert.ok(howAppCopy.includes('class="how-who"') && howAppCopy.includes('Who this is for'), 'signed-in how.html matches the public who-this-is-for block');
  assert.ok(/\.how-cols \{[\s\S]*?grid-template-columns:\s*repeat\(3/.test(read('site.css')), 'How it works columns stay three');

  const faq = read('faq.html');
  assert.ok(!/PLAIGROUND is built for AI-assisted artists/i.test(faq), 'FAQ must not use AI-only slogan language');
  assert.ok(/You declare what is human and what is AI-assisted on upload/i.test(faq), 'FAQ keeps the upload attest');
  assert.ok(!/Meet PLAI/i.test(faq), 'FAQ must not lead with Meet PLAI');
  assert.ok(!/<h1>What is PLAI\?<\/h1>/.test(faq), 'FAQ must not title What is PLAI');
  assert.ok(faq.indexOf('<h1>Frequently asked questions</h1>') !== -1, 'FAQ title is Frequently asked questions');
  const faqBody = faq.slice(faq.indexOf('<h1>Frequently asked questions</h1>'));
  assert.ok(faqBody.indexOf('Talk to Plai') !== -1, 'FAQ Plai pointer stays after the questions');
  assert.ok(/buy a car at the click of a button/i.test(faq), 'FAQ lead starts with the car-click line');
  assert.ok(/marketing the act[\s\S]{0,160}as easy as a click of a button/i.test(faq), 'FAQ lead states the click-of-a-button goal for marketing the act');
  assert.ok(/We also get the song on the stores/i.test(faq), 'FAQ lead keeps store delivery as a supporting line');
  assert.ok(/We are new/i.test(faq), 'FAQ lead says we are new');
  assert.ok(/Please send any and all feedback/i.test(faq), 'FAQ lead asks for feedback');
  assert.ok(faq.includes('mailto:emailplaiground@gmail.com'), 'FAQ lead keeps the public feedback mailto');
  assert.ok(/What do I get with a free account\?/i.test(faq), 'FAQ answers what a free account includes');
  assert.ok(/Your free account stays free\. Monthly plans are optional add-ons when they open/i.test(faq), 'FAQ says the free account stays free and monthly plans are optional');
  assert.ok(/Coming soon \/ join waitlist/i.test(faq), 'FAQ labels management plans as coming soon');
  assert.ok(/\$59/.test(faq) && /\$179/.test(faq) && /\$449/.test(faq) && /\$299/.test(faq), 'FAQ lists the new plan and package prices');
  assert.ok(/fee on the placement, not a royalty cut/i.test(faq), 'FAQ says the sync percent is a placement fee');
  assert.ok(/What is publishing\?/i.test(faq), 'FAQ answers What is publishing');
  assert.ok(/collected by societies, not stores/i.test(faq), 'publishing answer says societies collect');
  assert.ok(/What are Boosts\?/i.test(faq), 'FAQ answers What are Boosts');
  assert.ok(/not a membership plan/i.test(faq), 'Boosts are marketing, not a plan');
  assert.ok(/Chart Push/i.test(faq) && /Streaming Push/i.test(faq) && /Social Push/i.test(faq) && /Video Collect/i.test(faq), 'Boosts name the four live package titles');
  assert.ok(/What is MSP\?/i.test(faq), 'FAQ answers What is MSP');
  assert.ok(/Multiple Streams of Revenue/i.test(faq), 'MSP is Multiple Streams of Revenue');
  assert.ok(/How do I get into my account\?/i.test(faq), 'FAQ answers signed-in access');
  assert.ok(/The left menu is the product/i.test(faq), 'signed-in access names the left menu');
  assert.ok(/Take a song down from the release page with Remove/i.test(faq), 'takedown is Remove on the release page');
  assert.ok(/Draft, pending, and processing releases are removed from PLAIGROUND/i.test(faq), 'not-live Remove deletes locally');
  assert.ok(!/If the release is pending or processing, we ask stores/i.test(faq), 'not-live Remove must not ask stores');
  assert.ok(!/request from the stores/i.test(faq), 'not-live copy must not say request from the stores');
  assert.ok(!/take a song down from Settings/i.test(faq), 'takedown must not say Settings');
  assert.ok(/pronounced[\s\S]*PLAY/i.test(faq), 'FAQ says Plai is pronounced PLAY');
  assert.ok(/she\/her/i.test(faq), 'FAQ says Plai uses she/her');
  assert.ok(faq.includes('Talk to Plai') && faq.includes('Text Plai'), 'FAQ points to Talk and Text Plai');
  assert.ok(/type only, no mic/i.test(faq), 'FAQ says Text Plai is type only');
  assert.ok(/My song is on the wrong artist page/i.test(faq), 'FAQ covers a song on the wrong artist page');
  assert.ok(/Someone else.s song is on this page/i.test(faq), 'FAQ covers someone else\'s song on this page');
  assert.ok(/Artist mapping looks wrong/i.test(faq), 'FAQ covers artist mapping');
  assert.ok(/We can fix this by hand/i.test(faq) && /We can fix artist mapping by hand/i.test(faq), 'FAQ says these artist-page issues are fixed by hand');
  assert.ok(/href="problem.html">Have a problem\?<\/a>/.test(faq), 'FAQ sends those issues through Have a problem?');
  assert.ok(/data-plai-text[^>]*>Troubleshoot</.test(faq), 'FAQ Troubleshoot opens Text Plai');
  assert.ok(!/data-problem-form/.test(faq), 'FAQ must not invent a second problem form');
  const faqVisible = faq.replace(/<script\b[\s\S]*?<\/script>/gi, '');
  assert.ok(!/ToneGrid|InterSpace|Flossy|DistroKid|\bFrank\b/i.test(faqVisible), 'FAQ must not name the store partner');
  assert.ok(!/\b15\s*%/.test(faqVisible), 'FAQ must not mention a 15% cut');
  assert.ok(!/\b150 platforms\b/.test(faqVisible), 'FAQ must not say 150 platforms');
  assert.ok(/50\+ platforms/.test(faqVisible), 'FAQ says 50+ platforms');
  assert.ok(!/\b220\b/.test(faqVisible), 'FAQ must not say 220');
  assert.ok(!/live store catalog/i.test(faqVisible), 'FAQ must not say live store catalog');
  assert.ok(!/the stores we send to/i.test(faqVisible), 'FAQ must not say the stores we send to');
  assert.ok(!/keep 95|95%|5% cut/i.test(faqVisible), 'FAQ must not say a 95% keep or 5% cut');
  assert.ok(/We deliver to 50\+ platforms/.test(faq), 'FAQ Where do you deliver says 50+ platforms');
  assert.ok(/distribution to 50\+ platforms/.test(faq), 'FAQ plan difference says 50+ platforms');
  assert.ok(!/type="checkbox"|role="switch"|data-video-collect-toggle|video-collect-toggle/i.test(faq), 'FAQ must not ship a Video Collect toggle');
  assert.ok(!/statement line|already on|upload switch/i.test(faqVisible), 'FAQ must not invent statement-line names');
  assert.ok(/Platforms we distribute to/i.test(faq), 'FAQ has Platforms we distribute to');
  assert.ok(/data-faq-store-groups/.test(faq) && /data-faq-stores/.test(faq), 'FAQ paints platforms from the live store catalog');
  assert.ok(/paint\(\);/.test(faq), 'FAQ paints the fallback catalog before the live fetch');
  assert.ok(!/paint\(PlaigroundStorePick\.DEFAULT_STORES\)/.test(faq), 'FAQ must not paint the short default picker list');
  assert.ok(/Monetize \(AI\)/.test(faq), 'FAQ has Monetize (AI)');
  assert.ok(/No AI/.test(faq) && /AI-assisted/.test(faq) && /Fully AI/.test(faq), 'Monetize (AI) uses the three attest labels');
  assert.ok(/Full AI tracks are allowed/.test(faq), 'Fully AI tracks are allowed');
  assert.ok(/We still distribute even when a store will not pay/.test(faq), 'we still distribute when a store will not pay');
  assert.ok(/Tidal: will not pay royalties on music they identify as wholly AI-generated/.test(faq), 'Tidal Fully AI pay rule is locked');
  assert.ok(/Deezer: tags fully AI, keeps it out of recs\/playlists/.test(faq), 'Deezer Fully AI rule is locked');
  assert.ok(/We do not promise they will pay every stream/.test(faq), 'no invented all-store pay promise');
  assert.ok(/treated as a human work with AI help/.test(faq), 'AI-assisted is a human work with AI help');
  assert.ok(/No AI follows normal store pay rules/.test(faq), 'No AI follows normal store pay rules');
  assert.ok(/FAQ is current as of August 28, 2026/.test(faq), 'Monetize (AI) is dated');
  assert.ok(/A store can list a song and still not pay/.test(faq), 'listing is not the same as pay');
  assert.ok(/YouTube Content ID is real collection on PLAIGROUND/.test(faq), 'Content ID is real collection');
  assert.ok(/not just sending the song to YouTube Music/.test(faq), 'Content ID is not YouTube Music delivery');
  assert.ok(/Instagram\/Facebook \(Meta Rights Manager\)/.test(faq) && /TikTok native-video ID/.test(faq), 'Video Collect family is locked');
  assert.ok(/Separate from YouTube Music, Instagram stickers, and TikTok Sounds/.test(faq), 'Video Collect is separate from Sounds and stickers');
  assert.ok(/The product name is Video Collect/.test(faq), 'product name is Video Collect');
  assert.ok(/Every artist can use it\. Publishing not required/.test(faq), 'Video Collect is open to every artist');
  assert.ok(/Opt-in per song\. Original audio only/.test(faq), 'Video Collect is opt-in original audio');
  assert.ok(/Covers, samples, and already-claimed conflicts get a review/.test(faq), 'conflicts get a review');
  assert.ok(/100% of your recording royalties\. Publishing is optional, under a separate agreement\./.test(faq), 'FAQ payout answer uses the recording royalties line');
  assert.ok(/first royalty cycle after a match/.test(faq), 'first pay is the first cycle after a match');
  assert.ok(/collection and monetize, not a views buy/.test(faq), 'Video Collect Monetize is collection');
  assert.ok(/Not the same as buying YouTube views/.test(faq), 'not a YouTube views buy');
  assert.ok(/Views packages stay parked/.test(faq), 'views packages stay parked');
  assert.ok(/<li>YouTube Content ID<\/li>/.test(faq) && /<li>Instagram\/Facebook Meta Rights Manager<\/li>/.test(faq) && /<li>TikTok native-video ID<\/li>/.test(faq), 'Video Collect platforms list is on the page');
  ['song.html', 'artists.html'].forEach(function (file) {
    const page = read(file);
    assert.ok(!/This song is on the wrong artist page/i.test(page), file + ' must not add the leftover wrong-page button');
    assert.ok(!/Someone else.s song is on this page/i.test(page), file + ' must not add the leftover someone-else button');
    assert.ok(!/data-plai-text[^>]*>Troubleshoot</.test(page), file + ' must not get the FAQ Troubleshoot control');
    assert.ok(!/<select[^>]*(problem-type|data-problem-type)/i.test(page), file + ' must not add a problem-type picker');
  });
  const plaiPointer = faq.indexOf('class="faq-plai"');
  const stuckAt = faq.indexOf('Still stuck on something?');
  assert.ok(plaiPointer !== -1 && stuckAt !== -1 && plaiPointer < stuckAt, 'short Plai pointer sits near Still stuck, not the lead');

  const PUBLIC_PAGES = [
    'index.html',
    'how-it-works.html',
    'transparency.html',
    'faq.html',
    'basic.html',
    'creator.html',
    'pro.html',
    'boost.html',
    'about.html',
    'contact.html',
    'login.html',
    'signup.html',
    'royalties.html',
    'plai.html',
  ];
  PUBLIC_PAGES.forEach(function (file) {
    const html = read(file);
    assert.ok(/<a class="logo"[^>]*href="(?:\/index\.html|index\.html|\/)"/.test(html), file + ' top-left wordmark must be a real public homepage link');
    assert.ok(html.includes('href="index.html#pricing">Plans and Pricing</a>'), file + ' must rename Pricing to Plans and Pricing');
    assert.ok(!html.includes('Learn more: Basic'), file + ' does not list Basic as a plan hero');
    assert.ok(!html.includes('Learn more: Creator'), file + ' does not list Creator as a plan hero');
    assert.ok(!html.includes('Learn more: Pro'), file + ' does not list Pro as a plan hero');
    assert.ok(html.includes('href="faq.html">FAQ</a>'), file + ' must feature FAQ on the public menu');
    assert.ok(html.includes('href="how-it-works.html">How it works</a>'), file + ' keeps How it works public');
    assert.ok(html.includes('href="login.html">Log in</a>'), file + ' keeps Log in');
    assert.ok(!/data-require-membership="true"/.test(html), file + ' stays public when logged out');
    assert.ok(html.includes('Release Now'), file + ' keeps Release Now');
    assert.ok(!/href="boost.html">Boost<\/a>/.test(html), file + ' must not put Boost on the public menu');
    assert.ok(!/>Admin</.test(html), file + ' must not put Admin on the public menu');
    assert.ok(!/href="admin(?:\.html|\/signups)?"/.test(html), file + ' must not link the owner admin page');
    const nav = html.match(/<nav class="nav-links"[^>]*>[\s\S]*?<\/nav>/);
    assert.ok(nav, file + ' must keep the public nav');
    assert.ok(nav[0].includes('href="royalties.html"'), file + ' must list How you get paid as its own top-level public menu item');
    assert.ok(nav[0].includes('How you get paid') || nav[0].includes('Royalties'), file + ' menu label is How you get paid or Royalties');
    assert.ok(nav[0].includes('href="faq.html">FAQ</a>'), file + ' keeps FAQ on the public menu');
    assert.ok(!/<details[\s\S]{0,500}href="royalties.html"/.test(nav[0]), file + ' must not nest How you get paid inside a Plans submenu');
    assert.ok(!/public-plans-submenu/.test(nav[0]), file + ' Pricing is not a Basic / Creator / Pro submenu');
    const productNav = nav[0].slice(nav[0].indexOf('data-nav-group="product"'), nav[0].indexOf('data-nav-group="after"'));
    assert.ok(!/royalties\.html/.test(productNav), file + ' How you get paid stays outside Product');
    assert.ok(/data-nav-group="product"[\s\S]*data-nav-group="after"[\s\S]*data-nav-group="trust"[\s\S]*data-nav-group="listen"[\s\S]*data-nav-group="stories"/.test(nav[0]), file + ' public nav sections are Product, After upload, Trust, Listen, Stories');
    assert.ok(/data-nav-group="after"[\s\S]*href="[^"]*ar\.html"[^>]*>A&amp;R<\/a>[\s\S]*href="[^"]*epk\.html"[\s\S]*royalties\.html/.test(nav[0]), file + ' After upload is A&R, EPK, How you get paid');
    assert.ok(/data-nav-group="trust"[\s\S]*transparency\.html[\s\S]*faq\.html/.test(nav[0]), file + ' Trust is Transparency then FAQ');
    assert.ok(/data-nav-group="listen"[\s\S]*SIQA Charts/.test(nav[0]), file + ' Listen keeps SIQA Charts');
    assert.ok(/data-nav-group="stories"[\s\S]*href="[^"]*blog\.html"[^>]*>Blog<\/a>/.test(nav[0]), file + ' Stories is Blog');
    assert.ok(!/href="[^"]*video-collect\.html"/.test(nav[0]) && !/href="[^"]*sync\.html"/.test(nav[0]), file + ' public nav does not add Sync or Video Collect');
    assert.ok(nav[0].includes('href="index.html#pricing">Plans and Pricing</a>'), file + ' Plans and Pricing must stay a real compare-page link');
    assert.ok(!nav[0].includes('Learn more: Basic') && !nav[0].includes('Learn more: Creator') && !nav[0].includes('Learn more: Pro'), file + ' Product nav does not nest Basic / Creator / Pro as plan heroes');
    const header = html.match(/<header class="nav">[\s\S]*?<\/header>/);
    assert.ok(header && /class="public-header-tools"[\s\S]*Log in/.test(header[0]), file + ' Log in stays a top header link');
    assert.ok(header && !/<div class="nav-actions">[\s\S]*Log in/.test(header[0]), file + ' Log in is not a button in nav-actions');
    assert.ok(!/href="boost.html">Marketing Boost<\/a>/.test(nav[0]), file + ' must not put Marketing Boost in the public header');
    const navLinks = nav[0].match(/<a\b[^>]*>[\s\S]*?<\/a>/g) || [];
    const lastNav = navLinks[navLinks.length - 1] || '';
    assert.ok(/Blog/.test(lastNav), file + ' last public nav item is Blog under Stories');
    const siqa = nav[0].match(/<a\b[^>]*class="[^"]*nav-siqa[^"]*"[^>]*>[\s\S]*?<\/a>/);
    assert.ok(siqa && /SIQA Charts/.test(siqa[0]), file + ' SIQA Charts stays in the public nav');
    assert.ok(siqa && /href="\/charts"/.test(siqa[0]), file + ' SIQA Charts goes to /charts');
    assert.ok(siqa && /#F3CB47/.test(siqa[0]), file + ' SIQA Charts is gold');
  });

  const royalties = read('royalties.html');
  assert.ok(royalties.includes('Wanna plai?'), 'royalties page keeps the Wanna plai? call');
  assert.ok(/PLAIGROUND takes no commission/i.test(royalties), 'royalties page states no commission');
  assert.ok(/takes no commission on your recording royalties/i.test(royalties), 'royalties page states a 0% cut');
  assert.ok(/The account is free/i.test(royalties), 'royalties page says the account is free');
  assert.ok(/There is no monthly subscription/i.test(royalties), 'royalties page says there is no monthly subscription');
  assert.ok(!/\$14\.99/.test(royalties) && !/\$19\.99/.test(royalties), 'royalties page does not sell old membership prices');
  assert.ok(/One free account for everyone/i.test(royalties), 'royalties page states one free account');
  assert.ok(!/Creator and Pro are the same product/i.test(royalties), 'royalties page must not use same-product Creator framing');
  assert.ok(!/8 distribution uploads/i.test(royalties) && !/8 publishing registrations/i.test(royalties), 'royalties page does not keep the old caps');
  assert.ok(/Publishing registration is separate from distribution/i.test(royalties), 'publishing stays separate from distribution');
  assert.ok(/Every artist can register/i.test(royalties), 'publishing is open to every artist');
  assert.ok(/Stores \(Spotify, Apple/i.test(royalties), 'royalties page says stores take their usual cut');
  assert.ok(!/\d+\s*%\s*(of (streams|revenue)|DSP|Spotify|Apple)/i.test(royalties), 'do not invent DSP percentages');
  assert.ok(/Royalties pass through after the stores pay/i.test(royalties), 'no invented ToneGrid take: royalties pass through after stores pay');
  assert.ok(!/ToneGrid (takes|take|fee|commission|cut)/i.test(royalties), 'do not invent a ToneGrid take rate');
  assert.ok(/Money shows as \$0 until a release is actually live/i.test(royalties), 'money stays $0 until a live release reports');
  assert.ok(/Payouts only after real royalties arrive/i.test(royalties), 'payouts wait for real royalties');
  assert.ok(/Every artist can see totals and withdraw them/i.test(royalties), 'every artist can see totals and withdraw');
  assert.ok(/Payouts are quarterly, with a \$10 minimum/i.test(royalties), 'royalties page keeps the quarterly $10 minimum');
  assert.ok(/shown before you pay/i.test(royalties), 'optional prices are shown before you pay');
  assert.ok(!/\$14\.99/.test(royalties) && !/\$19\.99/.test(royalties), 'royalties page does not restate old plan prices');
  assert.ok(!/Keep 100% of your royalties/i.test(royalties), 'do not invent keep-100% copy');

  const faqPaid = read('faq.html');
  assert.ok(faqPaid.includes('href="royalties.html">How you get paid</a>'), 'FAQ links to How you get paid');
  assert.ok(/PLAIGROUND takes no commission/i.test(faqPaid), 'FAQ commission answer matches the lock');
  assert.ok(read('index.html').includes('href="royalties.html">How you get paid</a>'), 'Plans and Pricing landing links Get paid to the royalties page');
  assert.ok(read('how-it-works.html').includes('href="royalties.html">How you get paid</a>'), 'How it works Get paid step links the royalties page');
  assert.ok(read('creator.html').includes('href="royalties.html">How you get paid</a>'), 'Creator Learn more links Get paid to the royalties page');
  assert.ok(read('basic.html').includes('href="royalties.html">How you get paid</a>'), 'Basic Learn more links the royalties page from the existing payout copy');

  assert.ok(index.includes('class="plans price-ladder"'), 'landing still has the public price ladder');
  assert.ok(index.includes('plan-name">Free account</div>'), 'free account is the $0 card');
  assert.ok(/class="distro-addon">Distribute: <strong>\$2\.49<\/strong> per song \(add-on after you create an account\)/.test(index), 'distribute is a short add-on line, not a plan card');
  assert.ok(!/plan-name">Distribute</.test(index) && !/offer-distro/.test(index), 'distribute is not a peer pricing card');
  assert.ok(index.includes('plan-name">A&amp;R Act Pack</div>') && index.includes('$149') && /one-time/i.test(index), 'A&R Act Pack is the locked $149 one-time card');
  assert.ok(!/plan-name">(?:Basic|Creator|Pro)<\/div>/.test(index), 'Basic / Creator / Pro are not the pricing hero');
  assert.ok(!/data-checkout-plan/.test(index), 'homepage does not start a Stripe checkout for the old plans');
  assert.ok(!/for life|\/forever/i.test(index), 'homepage does not say for life');
  assert.ok(!/One Platform that handles it all/i.test(index), 'homepage does not sell one platform for distribution, publishing, and marketing');
  assert.ok(!/Don’t miss out on your publishing revenue/.test(index), 'homepage does not close on the publishing scare');
  assert.ok(!/The same product as Pro/i.test(index), 'Creator card must not say same as Pro');
  assert.ok(!/grow a release/i.test(index), 'do not sell Creator as a different product');
  assert.ok(index.includes('id="playground"'), 'logged-out landing shows the playground grid');
  const playGrid = index.match(/<section class="playground"[\s\S]*?<\/section>/);
  assert.ok(playGrid && /href="\/epk"/.test(playGrid[0]) && /href="\/ar"/.test(playGrid[0]) && /href="royalties\.html"/.test(playGrid[0]), 'playground keeps EPK, A&R, and earnings');
  assert.ok(playGrid && /<h3>Check and file<\/h3>/.test(playGrid[0]) && /class="play-go">Is my song ready\?</.test(playGrid[0]) && /href="\/qualify"/.test(playGrid[0]), 'Check and file opens the qualify check');
  assert.ok(playGrid && /<h3>My roadmap<\/h3>/.test(playGrid[0]) && /href="\/destination"/.test(playGrid[0]), 'My roadmap sits in the grid');
  assert.ok(playGrid && /is-roadmap[\s\S]*play-band-make[\s\S]*play-band-protect[\s\S]*play-band-out/.test(playGrid[0]), 'grid order is roadmap, Make it, Protect it, Put it out');
  assert.ok(playGrid && /data-id="human"[\s\S]*<h3>Make it human<\/h3>/.test(playGrid[0]), 'Make it human fills the third Make it tile');
  assert.ok(playGrid && !/<h3>Qualify my song<\/h3>|<h3>Protect it<\/h3>/.test(playGrid[0]), 'Qualify and Protect are not separate grid cards');
  assert.ok(playGrid && !/\/guide|\/spark|\/battle/.test(playGrid[0]), 'Guide, What\'s hot, and Battle stay out of the grid');
  assert.ok(read('qualify.html').includes('<title>Qualify my song - PLAIGROUND</title>'), 'Qualify page title stays');
  assert.ok(read('qualify.html').includes('A quick check on whether your song is ready for copyright, publishing, sync and a clean release.'), 'Qualify page leads with the plain explainer');
  assert.ok(read('login.html').includes('href="/qualify">Is my song ready?</a>'), 'What\'s new uses the qualify check label');
  assert.ok(!read('login.html').includes('Qualify my song'), 'What\'s new does not keep the old qualify label');
  assert.ok(read('site.js').includes('label: "Is my song ready?"'), 'public What\'s new menu uses the qualify check label');
  assert.ok(!/Starter[\s\S]*\$49/i.test(index), 'landing must not show Boost size cards');

  const creator = read('creator.html');
  assert.ok(/superseded/i.test(creator), 'Creator Learn more is marked superseded');
  assert.ok(creator.includes('href="index.html#pricing"'), 'Creator Learn more points at the new pricing story');
  assert.ok(!/data-checkout-plan/.test(creator), 'Creator Learn more does not start the old checkout');
  assert.ok(!/The same product as/i.test(creator), 'Creator must not headline same product as Pro');
  assert.ok(!/same as Pro|same product as Pro|Creator is Pro|It is Pro|Same features as Pro|only difference from Pro|a month for Pro|Pro with a monthly cap|Pro with the monthly cap|Pro with 8|Same release tools as Pro/i.test(creator), 'Creator-facing same-as-Pro copy is banned');
  assert.ok(!/grow a release/i.test(creator), 'Creator Learn more must not sell a different product');
  assert.ok(!/What Creator does not include/i.test(creator), 'Creator must not list Pro-only extras');

  const CREATOR_FACING = [
    'creator.html',
    'index.html',
    'how-it-works.html',
    'faq.html',
    'royalties.html',
    'basic.html',
    'settings.html',
    'plan-confirm.html',
    'earnings.html',
    'payouts.html',
    'account.js',
  ];
  CREATOR_FACING.forEach(function (file) {
    const text = read(file);
    assert.ok(!/same product as Pro/i.test(text), file + ' must not say same product as Pro');
    assert.ok(!/same as Pro/i.test(text), file + ' must not say same as Pro');
    assert.ok(!/Creator is Pro/i.test(text), file + ' must not say Creator is Pro');
    assert.ok(!/It is Pro with/i.test(text), file + ' must not say it is Pro');
    assert.ok(!/Same features as Pro/i.test(text), file + ' must not say same features as Pro');
    assert.ok(!/Creator and Pro are the same product/i.test(text), file + ' must not use same-product Creator framing');
  });
  assert.ok(!/Same product as Pro/i.test(read('lib/stripe-plans.js')), 'checkout plan detail must not say same product as Pro');
  assert.ok(/One free account for everyone/i.test(read('account.js')), 'Settings JS says one free account');
  assert.ok(/function planPitch\(\) \{\s*return 'Free account';/.test(read('account.js')), 'Settings pitch is the free account');

  const pro = read('pro.html');
  assert.ok(/superseded/i.test(pro), 'Pro Learn more is marked superseded');
  assert.ok(pro.includes('href="index.html#pricing"'), 'Pro Learn more points at the new pricing story');
  assert.ok(!/data-checkout-plan/.test(pro), 'Pro Learn more does not start the old checkout');
  assert.ok(!/Everything in Creator, plus publishing/i.test(pro), 'Pro must not sell extras Creator already has');
  assert.ok(!/The same product as Creator/.test(pro), 'Pro page is not the membership hero');
  assert.ok(/There is no migrate button/i.test(read('faq.html')), 'FAQ still says there is no migrate button');
  assert.ok(!/instant DSP|take over|takeover|ToneGrid/i.test(pro), 'Pro must not invent DSP takeover or name ToneGrid');
  assert.ok(!/Migrate catalog|data-migrate|migrate-catalog/i.test(pro), 'Pro Learn more must not add a migrate UI');

  ['faq.html', 'royalties.html', 'settings.html', 'plan-confirm.html', 'earnings.html', 'payouts.html', 'account.js'].forEach(function (file) {
    assert.ok(!/\b(Basic|Creator|Pro)\b/.test(read(file)), file + ' does not sell Basic, Creator, or Pro');
  });
  assert.ok(/plus catalog migration/i.test(read('lib/stripe-plans.js')), 'shared Pro plan detail includes catalog migration');
  assert.ok(!/catalog migration/i.test(read('account.js').match(/creator:\s*'[^']+'/)[0]), 'Creator Settings detail must not include catalog migration');
  assert.ok(!/catalog migration/i.test(read('lib/stripe-plans.js').match(/creator:\s*'[^']+'/)[0]), 'shared Creator plan detail must not include catalog migration');
  assert.ok(!/catalog migration/i.test(read('creator.html')), 'Creator Learn more must not claim catalog migration');
  assert.ok(!/catalog migration/i.test(read('basic.html')), 'Basic Learn more must not claim catalog migration');
  const freeCard = index.match(/plan-name">Free account[\s\S]*?<\/article>/);
  const packCard = index.match(/plan-name">A&amp;R Act Pack[\s\S]*?<\/article>/);
  assert.ok(freeCard && /\$0/.test(freeCard[0]) && !/catalog migration/i.test(freeCard[0]), 'free account card is $0 and does not sell catalog migration');
  assert.ok(/class="distro-addon"[\s\S]*\$2\.49/.test(index) && !/data-checkout-plan/.test(index), 'distribute line shows $2.49 without a live checkout');
  assert.ok(packCard && /\$149/.test(packCard[0]) && /one-time/i.test(packCard[0]) && !/draft/i.test(packCard[0]) && !/data-checkout-plan/.test(packCard[0]), 'Act Pack card is $149 one-time and does not charge');
  assert.ok(/Persona kit/.test(packCard[0]) && /one update/i.test(packCard[0]) && /Release QC/.test(packCard[0]) && /Compliance routing/.test(packCard[0]) && /Plai Research/.test(packCard[0]), 'Act Pack card lists the locked contents');
  const priceSheet = index.match(/<section class="pricing"[\s\S]*?<\/section>/);
  assert.ok(priceSheet && /\$0/.test(priceSheet[0]) && /\$2\.49/.test(priceSheet[0]) && /\$149/.test(priceSheet[0]) && /\$299/.test(priceSheet[0]) && /\$199/.test(priceSheet[0]) && /\$99/.test(priceSheet[0]) && /\$59\/mo/.test(priceSheet[0]) && /\$179\/mo/.test(priceSheet[0]) && /\$449\/mo/.test(priceSheet[0]) && /\$29\/mo/.test(priceSheet[0]) && /\$19\/mo/.test(priceSheet[0]) && /\$75\/hr/.test(priceSheet[0]) && /15-20% service fee/.test(priceSheet[0]), 'pricing lists the approved catalog');
  assert.ok(priceSheet && !/\$79/.test(priceSheet[0]) && !/Growth campaign|Sync package|Unchanged|Cost \+ 15-20%/.test(priceSheet[0]), 'old prices and changelog labels stay off the homepage sheet');
  assert.ok(/Apply free/.test(priceSheet[0]) && /No charge to apply/.test(priceSheet[0]) && /Human \+ AI/.test(priceSheet[0]) && /Human-involved, AI-powered/.test(priceSheet[0]), 'waitlist packages use Apply free');
  assert.ok(!/Coming soon \/ join waitlist/.test(priceSheet[0]) && !/Join the waitlist/.test(priceSheet[0]), 'price sheet does not keep the old waitlist line');
  assert.ok(/data-apply-package="Persona package"/.test(priceSheet[0]) && /data-apply-package="Content engine"/.test(priceSheet[0]) && /data-apply-package="Launch Prep"/.test(priceSheet[0]) && /data-apply-package="Fan growth setup"/.test(priceSheet[0]) && /data-apply-package="Starter"/.test(priceSheet[0]) && /data-apply-package="Grow"/.test(priceSheet[0]) && /data-apply-package="Full management"/.test(priceSheet[0]) && /data-apply-package="Coaching"/.test(priceSheet[0]), 'named waitlist packages open Apply free');
  assert.ok(packCard && !/data-apply-package/.test(packCard[0]) && /Talk to A&amp;R/.test(packCard[0]), 'Act Pack stays a purchase path');
  assert.ok(/Optional\. Your free account stays free\./.test(priceSheet[0]), 'monthly plans are optional and the free account stays free');
  assert.ok(/<details class="price-later">/.test(priceSheet[0]), 'extra prices sit in one coming soon list');
  assert.ok(/fee on the placement, not a royalty cut/.test(priceSheet[0]), 'sync percent is a placement fee');
  assert.ok(/\$149 \+ \$2\.49 \(\$151\.49\)/.test(priceSheet[0]), 'bundle note shows Act Pack plus the first song');
  assert.ok(/Distribution is not required to buy A&amp;R/.test(priceSheet[0]), 'A&R does not require Distro');
  assert.ok(/No placement promise/.test(priceSheet[0]), 'Sync package makes no placement promise');
  assert.ok(!/pricing on request/i.test(index), 'pricing does not say pricing on request');
  assert.ok(!/data-checkout-plan/.test(priceSheet[0]), 'price sheet does not start checkout');
  const indexHeader = index.match(/<header class="nav">[\s\S]*?<\/header>/);
  assert.ok(indexHeader && !/Growth campaign|Sync package|href="[^"]*sync\.html"/.test(indexHeader[0]), 'Growth and Sync stay off the public header');
  assert.ok(!/plan-name">(?:Basic|Creator|Pro)/.test(how), 'How it works does not restage Basic / Creator / Pro cards');
  assert.ok(!/data-for-plans="creator"/.test(read('earnings.html')), 'Earnings does not keep a Creator sidebar');
  assert.ok(!/data-for-plans="creator"/.test(read('payouts.html')), 'Payouts does not keep a Creator sidebar');
  assert.ok(/Every artist can see earnings and withdraw them/i.test(read('earnings.html')), 'Earnings is open to every artist');
  assert.ok(/Every artist can see earnings and withdraw them/i.test(read('payouts.html')), 'Payouts is open to every artist');
  ['dashboard.html', 'site.js', 'creator.html', 'basic.html', 'terms.html', 'split-sheet.html'].forEach(function (file) {
    const text = read(file);
    assert.ok(!/Migrate catalog|data-migrate|migrate-catalog/i.test(text), file + ' must not add a migrate UI');
  });

  const boost = read('boost.html');
  assert.ok(boost.includes('membership.js'), 'boost.html can detect a signed-in session');
  assert.ok(!/data-require-membership="true"/.test(boost), 'boost.html must not dump signed-in users to login');
  assert.ok(!/Go Pro to unlock/i.test(boost), 'boost.html must not lead with a plan pitch CTA');
  assert.ok(!/Every Pro release can add a Boost/i.test(boost), 'boost.html must not say Pro-only');
  assert.ok(!/Pro-only/i.test(boost), 'boost.html must not say Pro-only');
  assert.ok(!/Add a Starter Boost|Add a Momentum Boost|Add a Launch Boost|#boost-sizes/i.test(boost), 'logged-out Boost page is not a live buy');
  assert.ok(!/class="size-grid"/i.test(boost), 'logged-out Boost page must not show the 3 Boost size cards');
  assert.ok(/Starter[\s\S]*\$49/i.test(boost) === false, 'Starter $49 is not a public buy option');
  assert.ok(/publishing/i.test(boost) && /marketing boosts/i.test(boost) && /sync/i.test(boost), 'logged-out Boost page teases publishing, boosts, sync');
  assert.ok(/Every signed-in artist can add a Boost/i.test(boost), 'Boosts are open to every signed-in artist');
  assert.ok(!/class="plans"/i.test(boost), 'boost.html must not become membership plan cards');

  const boosts = read('boosts.html');
  assert.ok(!/Go Pro to unlock/i.test(boosts), 'boosts.html must not pitch Go Pro');
  assert.ok(/Grow Your Music/i.test(boosts), 'boosts.html stays a marketing dashboard');
  assert.ok(!/data-require-paid/i.test(boosts), 'boosts.html must not dump Basic to Pick a plan');
  assert.ok(/data-require-membership="true"/i.test(boosts), 'boosts.html stays a signed-in page');
  assert.ok(boosts.includes('data-boost-hub'), 'boosts.html is the four-card Boost hub');
  assert.ok(/Chart Push/.test(boosts) && /Streaming Push/.test(boosts) && /Social Push/.test(boosts) && /Video Collect/.test(boosts), 'hub lists the four live package titles');
  assert.ok(/Boosts are open to every artist/i.test(boosts), 'Boosts are open to every artist');
  assert.ok(/Every signed-in artist can add a Boost/i.test(boosts), 'Boost lock is not a plan gate');

  const css = read('site.css');
  assert.ok(/@media \(max-width: 980px\)[\s\S]*\.side \{[\s\S]*transform: translateX\(-110%\)/i.test(css), 'mobile CSS must hide the stacked .side menu');
  assert.ok(/\.app\.nav-open \.side/i.test(css), 'open app drawer must show .side');
  assert.ok(/\.topbar \.menu-toggle \{ display: inline-flex; \}/i.test(css), 'mobile topbar shows the hamburger');
  assert.ok(css.includes('/* -- Public nav sections (Product / After upload / Trust / Listen / Stories) -- */'), 'public nav sections cut is in site.css');
  assert.ok(/Public nav sections[\s\S]*\.public-menu-toggle \{ display: inline-flex !important; \}/.test(css), 'phone Menu opens the sectioned drawer');
  assert.ok(/Public nav sections[\s\S]*\.nav\.nav-open \.nav-group-label/.test(css), 'phone Menu shows section labels');
  assert.ok(css.includes('.public-header-tools'), 'public header keeps a Login cluster outside the drawer');
  assert.ok(/Public nav sections[\s\S]*\.public-header-tools \{[\s\S]*flex-direction: row/.test(css), 'phone Log in stays on the top row');
  assert.ok(css.includes('.public-header-tools .login'), 'pinned Login keeps the existing pill look');
  assert.ok(css.includes('.nav-submenu'), 'public nav has a plans submenu');
  assert.ok(css.includes('.nav-submenu-toggle'), 'public nav has a chevron toggle');
  assert.ok(css.includes('.nav-links > a[href="basic.html"]'), 'un-nested Learn more stays hidden until the shared menu nests it');
  assert.ok(/hover: hover[\s\S]*\.nav-item\.has-submenu:hover \.nav-submenu/i.test(css), 'desktop hover reveals the plan submenu');
  assert.ok(/\.nav\.nav-open \.nav-item\.has-submenu \.nav-submenu \{ display: block; \}/.test(css), 'phone Menu shows Basic / Creator / Pro nested under Plans');

  const js = read('site.js');
  assert.ok(js.includes('setupAppMenu') && js.includes('setupPublicMenu'), 'site.js wires both menus');
  assert.ok(js.includes('setupBrandLogos') && js.includes('goBrandHome'), 'site.js wires the top-left PLAIGROUND wordmark as a real home link');
  assert.ok(js.includes('brandHomeHref') && js.includes('dashboard.html') && js.includes('index.html'), 'wordmark goes to Overview when signed in and the public homepage when logged out');
  assert.ok(js.includes('return "/index.html"') || js.includes("return '/index.html'"), 'logged-out wordmark uses a root-absolute homepage so /charts/top-100 does not 404');
  assert.ok(js.includes('setupPublicHeaderLogin') && js.includes('public-header-tools'), 'shared public nav pins Login on the header');
  assert.ok(js.includes('is-public-bar'), 'shared public nav marks the Tesla bar');
  assert.ok(js.includes('public-header-login'), 'shared public nav reuses one header Login');
  assert.ok(js.includes('href = "/login.html"') || js.includes('href="/login.html"'), 'pinned Login reuses the existing sign-in page at a root-absolute path');
  assert.ok(js.includes('isSignedIn'), 'pinned Login hides when already signed in');
  assert.ok(js.includes('document.body.classList.contains("app")'), 'signed-in app chrome does not get the public Login');
  assert.ok(js.includes('setupPublicPlansMenu'), 'shared public nav still folds old plan heroes');
  assert.ok(js.includes('ensureWhatsNewPublic') && js.includes('ensureWhatsNewSide'), 'What\'s new is added to the public nav and the signed-in menu');
  assert.ok(js.includes('href: "/song-lab"') && js.includes('href: "/cover-art"') && js.includes('href: "/spark"') && js.includes('href: "/battle"'), 'What\'s new reuses Song Lab, Cover Art, What\'s hot, and Battle');
  assert.ok(js.includes('href: "/style-generator"') && js.includes('label: "Style Generator"'), 'menu lists Style Generator');
  assert.ok(js.includes('href: "/prompt-generator"') && js.includes('label: "Prompt Generator"'), 'menu lists Prompt Generator');
  assert.ok(js.includes('data-nav-group="style-generator"') && js.includes('data-nav-group="prompt-generator"'), 'Style Generator and Prompt Generator survive the nav rebuild');
  assert.ok(js.includes('href: "/copyright"') && js.includes('href: "/qualify"') && js.includes('href: "/claim"') && js.includes('href: "/make-human"') && js.includes('href: "/destination"') && js.includes('href: "/guide"'), 'What\'s new also lists the rest of the new tools');
  assert.ok(js.includes('href: "/contracts"'), 'What\'s new leads with the contracts hub');
  assert.ok(js.includes('href: "/contracts/review"') && js.includes('href: "/contracts/fix"') && js.includes('href: "/contracts/create"'), 'Contracts submenu lists Review, Fix, and Create mine');
  assert.ok(js.includes('Human library') && js.includes('AI library'), 'Contracts submenu lists the Human and AI library');
  assert.ok(js.includes('ensureContractsPublic') && js.includes('makeNavGroup("contracts"') && js.includes('link.href = "/contracts"'), 'Contracts is a top-level menu with its hub link');
  const login = read('login.html');
  assert.ok(login.includes('id="whats-new"'), 'login page shows the What\'s new section');
  assert.ok(login.includes('href="/song-helper">Song Helper</a>') && login.includes('href="/cover-art">Cover Art</a>') && login.includes('href="/spark">What\'s hot</a>') && login.includes('href="/battle">Battle</a>') && login.includes('href="/contracts">Contracts</a>'), 'login page reuses the homepage feature buttons');
  assert.ok(!/—/.test(login.slice(login.indexOf('id="whats-new"'), login.indexOf('auth-panel'))), 'login What\'s new copy stays free of em dashes');
  assert.ok(js.includes('foldPublicPlanHeroes'), 'Pricing link is not a Basic / Creator / Pro nest');
  assert.ok(!js.includes('Show Basic, Creator, and Pro'), 'chevron is not labeled as three plan heroes');
  assert.ok(!js.includes('submenu.appendChild(basic)') && !js.includes('submenu.appendChild(creator)') && !js.includes('submenu.appendChild(pro)'), 'submenu does not nest Basic, Creator, and Pro');
  assert.ok(!/boost\.html/.test(js), 'shared public nav must not nest Boost');
  assert.ok(js.includes('data-nav-group", "after"') || js.includes('After upload'), 'shared public nav builds After upload');
  assert.ok(js.includes('data-footer-journey') && js.includes('title: "Create"') && js.includes('title: "Release"') && js.includes('title: "Grow"') && js.includes('title: "Protect"'), 'shared footer builds Create, Release, Grow, and Protect');
  assert.ok(/terms\\.html/.test(js) && js.includes('setupPublicFooter'), 'shared footer leaves terms.html for a separate review');
  assert.ok(js.includes('label: "Release now"') && js.includes('label: "Route map"') && js.includes('label: "Social Media Presence"') && js.includes('label: "Contracts hub"'), 'shared footer lists release, the route map, Social Media Presence, and the contracts hub');
  const footerCss = read('site.css');
  assert.ok(/\.footer-grid \{[^}]*repeat\(auto-fit, minmax\(128px, 1fr\)\)/.test(footerCss), 'footer columns wrap on desktop');
  assert.ok(/@media \(max-width: 1100px\) \{[\s\S]*\.footer-grid \{ grid-template-columns: repeat\(3, minmax\(0, 1fr\)\); \}/.test(footerCss), 'tablet footer uses three columns');
  assert.ok(/@media \(max-width: 640px\) \{[\s\S]*\.footer-grid \{ grid-template-columns: 1fr; \}/.test(footerCss), 'phone footer stacks to one column');
  assert.ok(index.includes('data-nav-group="style-generator"') && index.includes('href="/style-generator">Style Generator</a>'), 'homepage nav lists Style Generator');
  assert.ok(index.includes('data-nav-group="prompt-generator"') && index.includes('href="/prompt-generator">Prompt Generator</a>'), 'homepage nav lists Prompt Generator');
  const indexFooter = read('index.html').match(/<footer>[\s\S]*?<\/footer>/);
  assert.ok(indexFooter && /<h4>Create<\/h4>[\s\S]*href="\/style-generator">Style Generator<\/a>[\s\S]*href="\/prompt-generator">Prompt Generator<\/a>/.test(indexFooter[0]), 'homepage Create footer lists Style Generator and Prompt Generator');
  assert.ok(indexFooter && /<h4>Create<\/h4>[\s\S]*<h4>Release<\/h4>[\s\S]*<h4>After upload<\/h4>[\s\S]*<h4>Grow<\/h4>[\s\S]*<h4>Protect<\/h4>[\s\S]*<h4>Trust<\/h4>[\s\S]*<h4>Company<\/h4>[\s\S]*<h4>Legal<\/h4>[\s\S]*<h4>Account<\/h4>/.test(indexFooter[0]), 'homepage footer order is Create, Release, After upload, Grow, Protect, Trust, Company, Legal, Account');
  const chartsFooter = read('charts.html').match(/<footer>[\s\S]*?<\/footer>/);
  assert.ok(chartsFooter && /href="\/signup\.html">Release now<\/a>/.test(chartsFooter[0]) && /href="\/ar\.html">A&amp;R<\/a>/.test(chartsFooter[0]) && /href="\/charts">SIQA Charts<\/a>/.test(chartsFooter[0]), 'charts footer keeps root-absolute journey links');
  const blogFooter = read('blog-30-day-plan.html').match(/<footer>[\s\S]*?<\/footer>/);
  assert.ok(blogFooter && /<h4>Create<\/h4>/.test(blogFooter[0]) && /<h4>Protect<\/h4>/.test(blogFooter[0]) && /<h4>Account<\/h4>/.test(blogFooter[0]), 'blog pages use the same journey footer');
  assert.ok(blogFooter && /href="\/ar\.html">A&amp;R<\/a>/.test(blogFooter[0]) && /href="\/signup\.html">Release now<\/a>/.test(blogFooter[0]) && /href="\/index\.html#pricing">Plans and Pricing<\/a>/.test(blogFooter[0]), 'blog footer links stay root-absolute on /blog paths');
  const PLAINOW_FOOTER = '<a href="https://www.plainow.com" target="_blank" rel="noopener">PLAINOW</a>';
  assert.ok(indexFooter && /<h4>Company<\/h4>[\s\S]*href="https:\/\/www\.plainow\.com" target="_blank" rel="noopener">PLAINOW<\/a>/.test(indexFooter[0]), 'homepage Company footer links PLAINOW once');
  assert.strictEqual((indexFooter[0].match(/https:\/\/www\.plainow\.com/g) || []).length, 1, 'homepage footer has one PLAINOW link');
  assert.ok(js.includes('ensurePlainowFooter') && js.includes('label: "PLAINOW"') && js.includes('rel: "noopener"'), 'shared footer builder adds PLAINOW with rel=noopener');
  assert.ok(!/submenu\.appendChild\([\s\S]{0,120}royalt/.test(js), 'plans submenu must not nest How you get paid');
  assert.ok(js.includes('setupPublicSocials'), 'site.js keeps footer socials from one shared block');
  assert.ok(js.includes('https://www.facebook.com/profile.php?id=61593116849937'), 'shared socials use the PLAIGROUND Facebook profile');
  assert.ok(js.includes('https://www.instagram.com/plaigroundmusic'), 'shared socials use the PLAIGROUND Instagram');
  assert.ok(!js.includes('https://www.tiktok.com') && !js.includes('https://x.com'), 'shared socials drop TikTok and X');
  assert.ok(js.includes('aria-label="Facebook"') && js.includes('aria-label="Instagram"'), 'shared socials stay labeled Facebook and Instagram');
  assert.ok(js.includes('menu-toggle'), 'site.js injects a hamburger');
  assert.ok(js.includes('public-menu-toggle'), 'Menu pill stays on the public header');
  assert.ok(js.includes('nav-open'), 'site.js toggles the drawer');
  assert.ok(!/catalog-migrate|catalogMigrate/.test(js), 'shared public nav must not add catalog migrate');

  const FACEBOOK_HREF = 'https://www.facebook.com/profile.php?id=61593116849937';
  const INSTAGRAM_HREF = 'https://www.instagram.com/plaigroundmusic';
  const FACEBOOK_GLYPH = 'M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c5.05-.5 9-4.76 9-9.95z';
  const INSTAGRAM_GLYPH = 'M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zm10 2H7a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zm-5 3.2A3.8 3.8 0 1 1 8.2 12 3.8 3.8 0 0 1 12 8.2zm0 2A1.8 1.8 0 1 0 13.8 12 1.8 1.8 0 0 0 12 10.2zM17.2 6.6a.9.9 0 1 1-.9.9.9.9 0 0 1 .9-.9z';
  const TIKTOK_GLYPH = 'M14.5 3c.4 2.4 1.8 4 4.1 4.2v2.3';
  const X_GLYPH = 'M18.2 3H21l-6.5 7.4L22 21h-6.2';
  const htmlFiles = fs.readdirSync(__dirname).filter(function (name) { return name.endsWith('.html'); });
  htmlFiles.forEach(function (file) {
    const html = read(file);
    const footerMatch = html.match(/<footer[\s\S]*?<\/footer>/);
    if (!footerMatch || !/<h4>Company<\/h4>/.test(footerMatch[0])) return;
    const company = footerMatch[0].match(/<h4>Company<\/h4>[\s\S]*?<\/div>/);
    assert.ok(company && company[0].includes(PLAINOW_FOOTER), file + ' Company footer links PLAINOW in a new tab');
    assert.strictEqual((footerMatch[0].match(/href="https:\/\/www\.plainow\.com"/g) || []).length, 1, file + ' footer has one PLAINOW link');
  });
  const socialPages = htmlFiles.filter(function (file) { return read(file).includes('class="socials"'); });
  assert.ok(socialPages.length >= 20, 'every public footer copy is still scanned');
  socialPages.forEach(function (file) {
    const html = read(file);
    const socials = html.match(/<div class="socials">[\s\S]*?<\/div>/);
    assert.ok(socials, file + ' must keep a socials block');
    const block = socials[0];
    assert.ok(block.includes(FACEBOOK_HREF), file + ' Facebook must be the PLAIGROUND profile');
    assert.ok(block.includes(INSTAGRAM_HREF), file + ' Instagram must be @plaigroundmusic');
    assert.ok(block.includes('aria-label="Facebook"') && block.includes('title="Facebook"'), file + ' Facebook needs an accessible name');
    assert.ok(block.includes('aria-label="Instagram"') && block.includes('title="Instagram"'), file + ' Instagram needs an accessible name');
    assert.ok(block.includes(FACEBOOK_GLYPH), file + ' Facebook icon must look like Facebook');
    assert.ok(block.includes(INSTAGRAM_GLYPH), file + ' Instagram icon must look like Instagram');
    assert.ok(!block.includes(TIKTOK_GLYPH) && !block.includes(X_GLYPH), file + ' must not keep TikTok or X glyphs');
    assert.ok(!block.includes('href="https://www.tiktok.com"') && !block.includes('href="https://x.com"'), file + ' must not keep TikTok or X homepage links');
    assert.ok(!/href="https:\/\/www\.instagram\.com["?#]/i.test(block), file + ' must not keep a bare Instagram homepage link');
    assert.ok((block.match(/target="_blank"/g) || []).length === 2, file + ' socials open in a new tab');
    assert.ok((block.match(/rel="noopener"/g) || []).length === 2, file + ' socials use rel=noopener');
    assert.ok((block.match(/<a /g) || []).length === 2, file + ' footer has Facebook and Instagram only');
  });
  htmlFiles.forEach(function (file) {
    const html = read(file);
    assert.ok(!/href="https:\/\/www\.tiktok\.com"|href="https:\/\/x\.com"/i.test(html), file + ' must not link TikTok or X homepages');
    assert.ok(!/mibextid|igsi/i.test(html), file + ' must not keep share-tracking params');
  });

  APP_PAGES.forEach(function (file) {
    const html = read(file);
    assert.ok(/<a class="logo"[^>]*href="dashboard\.html"/.test(html), file + ' signed-in wordmark must be a real Overview link');
    assert.ok(html.includes('class="side"') || html.includes("class='side'"), file + ' is missing the app menu');
    assert.ok(/src="site\.js(?:\?v=[^"]*)?"/.test(html), file + ' must load the hamburger script');
    assert.ok(html.includes('href="how.html">How it works</a>'), file + ' must list How it works in the signed-in menu');
    assert.ok(html.includes('href="splits.html">Split sheets</a>'), file + ' menu item must be Split sheets');
    assert.ok(html.includes('href="artists.html">Artist Profiles</a>'), file + ' must list Artist Profiles in the signed-in menu');
    assert.ok(html.includes('href="settings.html">Settings</a>'), file + ' must keep Settings separate from Artist Profiles');
    assert.ok(html.includes('href="faq.html">FAQ</a>'), file + ' must list FAQ in the signed-in menu');
    const sideNav = html.match(/<nav class="side-nav">[\s\S]*?<\/nav>/);
    assert.ok(sideNav, file + ' must keep a side-nav');
    assert.ok(/Settings<\/a>\s*<a(?: class="on")? href="how.html">How it works<\/a>\s*<a(?: class="on")? href="faq.html">FAQ<\/a>/.test(sideNav[0]), file + ' must put How it works after Settings, above FAQ');
    assert.ok(/<p class="side-label">Create<\/p>/.test(sideNav[0]) && /<p class="side-label">Act<\/p>/.test(sideNav[0]) && /<p class="side-label">Money<\/p>/.test(sideNav[0]) && /<p class="side-label">Plai<\/p>/.test(sideNav[0]) && /<p class="side-label">Account<\/p>/.test(sideNav[0]), file + ' signed-in menu is Create / Act / Money / Plai / Account');
    assert.ok(/<a class="side-action" href="upload.html" data-new-release data-signed-in-upload>New release<\/a>\s*<p class="side-price">\$2\.49 a song<\/p>\s*<a(?: class="on")? href="releases.html">Releases<\/a>\s*<a(?: class="on")? href="artists.html">Artist Profiles<\/a>\s*<a(?: class="on")? href="splits.html">Split sheets<\/a>/.test(sideNav[0]), file + ' Create is New release, Releases, Artist Profiles, Split sheets');
    assert.ok(/<p class="side-label">Money<\/p>\s*<a(?: class="on")? href="boosts.html"[^>]*>Boosts<\/a>\s*<a[^>]*data-publishing-register[^>]*>Publishing<\/a>\s*<a(?: class="on")? href="earnings.html">Earnings<\/a>\s*<a(?: class="on")? href="analytics.html">Analytics<\/a>\s*<a(?: class="on")? href="payouts.html">Payouts<\/a>/.test(sideNav[0]), file + ' Money is Boosts, Publishing, Earnings, Analytics, Payouts');
    assert.ok(/<p class="side-label">Plai<\/p>\s*<button[^>]*data-plai-talk[^>]*>Talk to Plai<\/button>\s*<button[^>]*data-plai-text[^>]*>Text to Plai<\/button>/.test(sideNav[0]), file + ' Plai is Talk to Plai then Text to Plai');
    assert.ok(/<p class="side-label">Account<\/p>\s*<a(?: class="on")? href="settings.html">Settings<\/a>\s*<a(?: class="on")? href="how.html">How it works<\/a>\s*<a(?: class="on")? href="faq.html">FAQ<\/a>/.test(sideNav[0]), file + ' Account is Settings, How it works, FAQ');
    assert.ok(!/>PLAY</.test(sideNav[0]), file + ' must not rename Plai to PLAY in the menu');
    assert.ok(!/elevenlabs/i.test(sideNav[0]), file + ' must not invent ElevenLabs');
    assert.ok(!/data-overview-menu/.test(sideNav[0]) && !/side-submenu/.test(sideNav[0]) && !/href="dashboard.html">Overview</.test(sideNav[0]), file + ' must not keep the Overview nest');
    assert.ok(!/side-submenu-toggle|side-submenu-chevron/.test(sideNav[0]), file + ' must not keep an Overview chevron');
    assert.ok(!/href="boosts.html"[^>]*data-for-plans/.test(sideNav[0]), file + ' Boosts is not plan-gated');
    assert.ok(!/data-publishing-register[^>]*data-for-plans/.test(sideNav[0]) && !/data-for-plans[^>]*data-publishing-register/.test(sideNav[0]), file + ' Publishing is not plan-gated');
    assert.ok(!/href="song\.html"[^>]*>New release<\/a>/.test(sideNav[0]), file + ' New release must not go to song.html');
    assert.ok(!/href="splits.html">Splits<\/a>/.test(html), file + ' must not keep the old Splits menu label');
    assert.ok(sideNav, file + ' must keep the signed-in side nav');
    assert.ok(sideNav[0].includes('data-publishing-register'), file + ' Publishing uses the paid-access register gate');
    assert.ok(!/>Admin</.test(sideNav[0]), file + ' must not put Admin on the artist menu');
    assert.ok(!/href="admin(?:\.html|\/signups)?"/.test(sideNav[0]), file + ' must not link the owner admin page');
    assert.ok(/FAQ<\/a>\s*<a[^>]*data-have-problem[^>]*>Have a problem\?<\/a>/.test(sideNav[0]), file + ' must keep Have a problem? after FAQ');
    const sideLinks = sideNav[0].match(/<a\b[^>]*>[\s\S]*?<\/a>/g) || [];
    const lastSide = sideLinks[sideLinks.length - 1] || '';
    assert.ok(/SIQA Charts/.test(lastSide), file + ' last signed-in nav item is SIQA Charts');
    assert.ok(/href="\/charts"/.test(lastSide), file + ' SIQA Charts goes to /charts');
    assert.ok(/#F3CB47/.test(lastSide), file + ' SIQA Charts is gold');
    assert.ok(/class="nav-siqa"/.test(lastSide), file + ' SIQA Charts uses nav-siqa');
    assert.ok(/Have a problem\?<\/a>\s*<a class="nav-siqa" href="\/charts" style="color:#F3CB47">SIQA Charts<\/a>/.test(sideNav[0]), file + ' SIQA Charts sits last after Have a problem?');
    assert.ok(!/>Blog</.test(sideNav[0]), file + ' must not invent Blog into the locked signed-in IA');
  });
  assert.ok(!index.includes('class="side-nav"'), 'homepage must not share the signed-in side-nav');
  assert.ok(!/href="boost.html">Marketing boosts<\/a>/.test(index), 'homepage does not lead with a marketing-boosts tease');
  assert.ok(!/<section class="landing-tease"[\s\S]*href="boosts.html"/.test(index), 'logged-out homepage must not send people into boosts.html');
  const vercel = JSON.parse(read('vercel.json'));
  assert.ok((vercel.rewrites || []).some(function (row) {
    return row.source === '/login' && row.destination === '/login.html';
  }), '/login must rewrite to login.html');
  ['/pricing.html', '/plans.html', '/pricing', '/plans'].forEach(function (source) {
    assert.ok((vercel.redirects || []).some(function (row) {
      return row.source === source && String(row.destination).indexOf('#pricing') !== -1;
    }), source + ' must redirect to the live plans section');
  });
  fs.readdirSync(__dirname).filter(function (name) { return name.endsWith('.html'); }).forEach(function (file) {
    const html = read(file);
    const sideNav = html.match(/<nav class="side-nav"[^>]*>[\s\S]*?<\/nav>/);
    if (!sideNav) return;
    const sideLinks = sideNav[0].match(/<a\b[^>]*>[\s\S]*?<\/a>/g) || [];
    const lastSide = sideLinks[sideLinks.length - 1] || '';
    assert.ok(/SIQA Charts/.test(lastSide), file + ' side-nav last item is SIQA Charts');
    assert.ok(/href="\/charts"/.test(lastSide), file + ' side-nav SIQA Charts goes to /charts');
    assert.ok(/#F3CB47/.test(lastSide), file + ' side-nav SIQA Charts is gold');
  });
  assert.ok(/href="faq.html">FAQ<\/a>/.test(read('faq.html').match(/<nav class="side-nav">[\s\S]*?<\/nav>/)[0]), 'signed-in FAQ chrome marks the FAQ page');
  assert.ok(/class="on" href="faq.html">FAQ<\/a>/.test(read('faq.html')), 'faq.html marks FAQ active in the signed-in menu');
  assert.ok(read('site.js').includes('setupSignedInPublicAppChrome'), 'signed-in visits to public+app FAQ swap to the app sidebar');
  assert.ok(read('contact.html').includes('data-account-who>Hi there'), 'Contact keeps the signed-in Hi there header');
  assert.ok(read('contact.html').includes('src="membership.js"') && read('contact.html').includes('src="account.js"'), 'Contact reads the live session for signed-in chrome');
  assert.ok(!/data-require-membership|data-require-paid/i.test(read('contact.html')), 'Contact must not dump signed-in users to login');

  const pubRegNav = read('publishing-register.html').match(/<nav class="side-nav">[\s\S]*?<\/nav>/);
  assert.ok(pubRegNav && /class="on" href="publishing-register.html" data-publishing-register/.test(pubRegNav[0]), 'Publishing is current on the register page');
  assert.ok(js.includes('publishing-register.html') && js.includes('publishing.html') && js.includes('data-publishing-register'), 'shared app menu marks Publishing current on register/explainer');
  assert.ok(!js.includes('setupOverviewSubmenu') && !js.includes('isOverviewHomeLink') && !js.includes('data-overview-menu'), 'signed-in JS must not keep the Overview nest');
  assert.ok(js.includes('setupAppBlogLink'), 'Blog injector stays; not invented into Account HTML');

  const releases = read('releases.html');
  const siteCss = read('site.css');
  assert.ok(/\.side-nav a\.side-action(?:,[\s\S]*?\.side-nav a\.side-action\.on)? \{[\s\S]*?background:\s*#f3cb47/.test(siteCss), 'signed-in New release CTA uses the same gold #f3cb47 as Edit Submit');
  assert.ok(!/\.side-nav a\.side-action \{\s*background:\s*rgba\(125,\s*60,\s*255/.test(siteCss), 'New release is not another purple menu row');
  assert.ok(/\.side-nav a \{[\s\S]*?color:\s*var\(--muted-2\)/.test(siteCss), 'other signed-in menu items stay the default row, not gold');
  assert.ok(/\.side-nav a\.nav-siqa(?:,[\s\S]*?\.side-nav a\.nav-siqa:hover)? \{[\s\S]*?color:\s*#F3CB47/.test(siteCss), 'signed-in SIQA Charts is gold text, not a gold button');
  assert.ok(!/\.side-nav a\.nav-siqa[\s\S]{0,120}background:\s*#f3cb47/i.test(siteCss), 'SIQA Charts must not reuse the New release gold pill');
  assert.ok(siteCss.includes('/* -- Signed-in nav Tesla cut (Create / Money / PLAI / Account, no Overview nest) -- */'), 'signed-in drawer Tesla cut is in site.css');
  assert.ok(/\.side-nav a\.side-action[\s\S]*?background:\s*#f3cb47/.test(siteCss), 'New release stays the gold CTA after the sectioned cut');
  assert.ok(/Signed-in nav Tesla cut[\s\S]*?\.side-nav a\.on \{[\s\S]*?background:\s*transparent/.test(siteCss), 'current-page active is a quiet purple outline, not a second gold/purple pill');
  assert.ok(/class="page-head-actions releases-head-actions"/.test(releases), 'Releases actions use a real wrap so they cannot overlap');
  assert.ok(/class="btn btn-purple btn-md"[^>]*data-new-release/.test(releases), 'New release is the primary action');
  assert.ok(/class="btn btn-ghost btn-sm"[^>]*data-album-upload/.test(releases), 'Upload album stays a smaller secondary action');
  assert.ok(!/data-new-release[^>]*btn-sm|btn-sm[^>]*data-new-release/.test(releases), 'New release is not a tiny pill');
  assert.ok(siteCss.includes('.releases-head-actions [data-new-release]'));
  assert.ok(siteCss.includes('.releases-head-actions [data-album-upload]'));
  assert.ok(/\.releases-head-actions \{\s*display:\s*flex;\s*flex-direction:\s*column/.test(siteCss), 'New release stacks above Upload album');
  assert.ok(siteCss.includes('.releases-head-actions [data-new-release]') && siteCss.includes('order: 1'));
  assert.ok(siteCss.includes('.releases-head-actions [data-album-upload]') && siteCss.includes('order: 2'));
  assert.ok(/<th>Release<\/th>\s*<th class="release-edit-col">Edit<\/th>\s*<th>Status<\/th>/.test(releases), 'Edit is its own aligned column after Release');
  assert.ok(/class="release-table-wrap"/.test(releases) && /data-release-table/.test(releases), 'Releases table wrap keeps the list scrollable');
  assert.ok(siteCss.includes('table.data th.release-edit-col') && siteCss.includes('white-space: nowrap'), 'Edit column stays aligned down the table');
  assert.ok(siteCss.includes('table.data td.release-edit-col .btn') && siteCss.includes('min-height: 44px'), 'phone Edit column stays tappable');
  assert.ok(siteCss.includes('.release-table-wrap') && siteCss.includes('overflow-x: auto'), 'phone table can scroll without covering New release');
  assert.ok(/class="catalog-stats releases-stats"/.test(releases), 'Releases stats card is marked for phone centering');
  assert.ok(siteCss.includes('.releases-stats') && siteCss.includes('justify-items: center'), 'TOTAL / LIVE / PENDING / REJECTED card is centered on phone');
  assert.ok(siteCss.includes('.app .page .releases-stats'), 'phone Releases stats card uses the centered page rule');
  assert.ok(/\.releases-stats \{\s*[\s\S]*?grid-template-columns:\s*repeat\(4/.test(siteCss), 'phone stats stay one centered four-number card');
  assert.ok(/\.nav \.logo \{\s*position:\s*relative;\s*z-index:\s*2;/.test(siteCss), 'public wordmark sits above the centered nav so the click lands on the <a>');
  assert.ok(/\.topbar \.logo img,\s*\n\s*\.topbar \.mobile-only-logo img/.test(siteCss), 'phone header gives the full PLAIGROUND logo room');
  assert.ok(siteCss.includes('.topbar .menu-toggle-text { display: none; }'), 'Menu label yields room for the full wordmark');
  assert.ok(!/max-width:\s*min\(220px,\s*52vw\)/.test(siteCss), 'logo must not clip the D with a 52vw cap');

  const dash = read('dashboard.html');
  const howApp = read('how.html');
  assert.ok(!dash.includes('class="workflow"'), 'Overview must not keep the 4-step block in the page body');
  assert.ok(dash.indexOf('Overview') < dash.indexOf('How a submission works'), 'Overview How it works link stays at the bottom');
  assert.ok(dash.indexOf('data-next-up') < dash.indexOf('How a submission works'), 'next-up sits above How it works');
  assert.ok(dash.indexOf('Talk to Plai') < dash.indexOf('How a submission works'), 'Talk to Plai sits above How it works');
  assert.ok(!dash.includes('data-msp-section'), 'Overview must not keep an MSP earnings board');
  assert.ok(howApp.includes('<h3>Upload</h3>') && howApp.includes('<h3>Release</h3>') && howApp.includes('<h3>Get paid</h3>'), 'signed-in How it works is Upload / Release / Get paid');
  assert.ok(!howApp.includes('01 Artist profile') && !howApp.includes('Attest rights') && !howApp.includes('Review &amp; pay'), 'signed-in How it works drops the extra numbered steps');
  assert.ok(!howApp.includes('Five steps from a finished track') && !howApp.includes('Four steps from a finished track'), 'signed-in How it works is three steps');
  assert.ok(/data-require-membership="true"/i.test(howApp), 'signed-in How it works dumps logged-out visitors to login');
  assert.ok(!/data-require-paid/i.test(howApp), 'signed-in How it works must not dump Basic to Pick a plan');

  const terms = read('terms.html');
  assert.ok(/src="site\.js(?:\?v=[^"]*)?"/.test(terms), 'terms.html has public nav chrome and needs the hamburger');
  assert.ok(terms.includes('href="index.html#pricing">Pricing</a>'), 'do not overwrite terms.html public copy');
  assert.ok(terms.includes('emailplaiground@gmail.com'), 'terms.html keeps the public contact email');
  assert.ok(terms.includes('mailto:emailplaiground@gmail.com'), 'terms.html contact is a mailto link');
  assert.ok(!/Alfred/.test(terms), 'terms.html must not contain Alfred');
  assert.ok(!terms.includes('90048'), 'terms.html must not contain 90048');
  assert.ok(!terms.includes('515 N'), 'terms.html must not contain 515 N');
  assert.ok(!terms.includes('#210'), 'terms.html must not contain #210');
  assert.ok(!/West Hollywood/.test(terms), 'terms.html must not publish the apartment city');
  assert.ok(!/Mail:/.test(terms), 'terms.html must not keep a Mail: street line');
  assert.ok(/Los Angeles County/.test(terms), 'terms.html keeps Los Angeles County courts');
  assert.ok(/California limited liability company|California LLC/.test(terms), 'terms.html keeps the California LLC');
  const shippedHits = [];
  function scanShipped(rel) {
    const raw = read(rel);
    if (/Alfred|90048|515 N|#210|West Hollywood/.test(raw)) shippedHits.push(rel);
  }
  fs.readdirSync(__dirname).forEach(function (name) {
    if (/\.test\.js$/.test(name)) return;
    if (/\.(html|js|json|md)$/.test(name)) scanShipped(name);
  });
  ['lib', 'api', 'data', 'assets'].forEach(function (dir) {
    const full = path.join(__dirname, dir);
    if (!fs.existsSync(full)) return;
    fs.readdirSync(full).forEach(function (name) {
      if (/\.test\.js$/.test(name)) return;
      if (/\.(html|js|json|md)$/.test(name)) scanShipped(path.join(dir, name));
    });
  });
  assert.strictEqual(shippedHits.length, 0, 'no public-facing file may ship the home street: ' + shippedHits.join(', '));
  const split = read('split-sheet.html');
  assert.ok(!split.includes('class="side"'), 'split-sheet.html is flow chrome, not the app sidebar');
  assert.ok(!split.includes('Learn more: Basic'), 'do not overwrite split-sheet.html');
  ['upload.html', 'attest.html', 'review.html'].forEach(function (file) {
    const html = read(file);
    assert.ok(/class="stepper"/.test(html), file + ' keeps the 4-step bar');
    assert.ok(/href="upload.html"/.test(html) && /href="attest.html"/.test(html), file + ' stepper is tappable back to Upload and Attest');
    assert.ok(/href="split-sheet.html"/.test(html) && /href="review.html"/.test(html), file + ' stepper is tappable to Split sheet and Review');
  });
  assert.ok(split.includes('class="stepper"'), 'split-sheet.html keeps the stepper for JS to wire');
  assert.ok(read('membership.js').includes('bindFlowStepper'), 'membership.js wires the stepper on split-sheet.html without editing that page');
  assert.ok(/cursor:\s*pointer/.test(read('site.css')), 'stepper steps look tappable');

  const publicNav = runPublicNav({ signedIn: false, app: false });
  assert.ok(publicNav.tools, 'logged-out public header builds the Login + Menu cluster');
  assert.ok(isLoginHref(publicNav.login.getAttribute('href')), 'pinned Login uses the existing sign-in page');
  assert.strictEqual(publicNav.login.hidden, false, 'logged-out public header shows Login');
  assert.ok(publicNav.toggle, 'Menu pill stays next to the pinned Login');
  assert.strictEqual(publicNav.tools.children[0], publicNav.login, 'Login is first in the header cluster');
  assert.strictEqual(publicNav.tools.children[1], publicNav.toggle, 'Menu sits under / after Login');
  assert.strictEqual(publicNav.header.querySelectorAll('a.login').length, 1, 'only one header Login');
  assert.ok(publicNav.heroJoin, 'Join for free stays in the hero');
  assert.ok(isPublicHomeHref(publicNav.logo && publicNav.logo.getAttribute('href')), 'logged-out wordmark href is the public homepage');
  assert.strictEqual(publicNav.logo.tagName, 'A', 'logged-out wordmark is a real <a>');
  fireClick(publicNav.logo);
  assert.ok(isPublicHomeHref(publicNav.location.href), 'logged-out wordmark click goes to the public homepage');
  assert.notStrictEqual(publicNav.location.href, 'how-it-works.html', 'logged-out wordmark must not refresh the current marketing page');
  assert.ok(isPublicHomeHref(publicNav.footerLogo.getAttribute('href')), 'footer wordmark stays a homepage link');

  const chartsNav = runPublicNav({ signedIn: false, app: false, pathname: '/charts/top-100' });
  assert.ok(String(chartsNav.logo.getAttribute('href')).charAt(0) === '/', 'nested /charts wordmark href is root-absolute');
  assert.ok(isPublicHomeHref(chartsNav.logo.getAttribute('href')), 'nested /charts wordmark still goes to the public homepage');
  fireClick(chartsNav.logo);
  assert.ok(isPublicHomeHref(chartsNav.location.href), 'nested /charts wordmark click goes to the public homepage');
  assert.ok(String(chartsNav.location.href).indexOf('/charts/') === -1, 'nested /charts wordmark must not resolve to /charts/index.html');
  assert.ok(isLoginHref(chartsNav.login.getAttribute('href')), 'nested /charts Login still goes to sign-in');
  assert.ok(String(chartsNav.login.getAttribute('href')).charAt(0) === '/', 'nested /charts Login href is root-absolute');

  const signedInPublic = runPublicNav({ signedIn: true, app: false });
  assert.strictEqual(signedInPublic.login.hidden, true, 'signed-in visitors do not get the public header Login');
  assert.ok(signedInPublic.toggle, 'signed-in public pages still keep Menu');
  assert.ok(isOverviewHref(signedInPublic.logo.getAttribute('href')), 'signed-in public wordmark href is Overview');
  fireClick(signedInPublic.logo);
  assert.ok(isOverviewHref(signedInPublic.location.href), 'signed-in wordmark click goes to Overview, not a homepage refresh');
  assert.ok(isPublicHomeHref(signedInPublic.footerLogo.getAttribute('href')), 'footer wordmark is not rewritten when signed in');

  const appNav = runPublicNav({ signedIn: true, app: true });
  assert.ok(!appNav.tools, 'signed-in app chrome does not gain the public Login cluster');
  assert.ok(!appNav.login, 'signed-in Hi there / PG pages do not get a header Login');
  assert.ok(!appNav.toggle || !appNav.toggle.classList.contains('public-menu-toggle'), 'app Menu is not the public header cluster');
  assert.ok(appNav.logo, 'signed-in phone header keeps a PLAIGROUND wordmark');
  assert.ok(isOverviewHref(appNav.logo.getAttribute('href')), 'signed-in phone wordmark href is Overview');
  fireClick(appNav.logo);
  assert.ok(isOverviewHref(appNav.location.href), 'signed-in phone wordmark click goes to Overview');
  assert.notStrictEqual(appNav.location.href, 'settings.html', 'signed-in wordmark must not refresh the current app page');

  const contactSignedIn = runPublicAppChromeSwap({ signedIn: true });
  assert.strictEqual(contactSignedIn.header.hidden, true, 'signed-in Contact hides the public Login header');
  assert.strictEqual(contactSignedIn.side.hidden, false, 'signed-in Contact shows the app sidebar');
  assert.strictEqual(contactSignedIn.topbar.hidden, false, 'signed-in Contact shows the Hi there topbar');
  assert.ok(contactSignedIn.body.classList.contains('app'), 'signed-in Contact uses app chrome');
  assert.strictEqual(contactSignedIn.who.textContent, 'Hi there', 'signed-in Contact greeting stays Hi there');
  const contactSignedOut = runPublicAppChromeSwap({ signedIn: false });
  assert.strictEqual(contactSignedOut.header.hidden, false, 'logged-out Contact keeps the public header');
  assert.strictEqual(contactSignedOut.side.hidden, true, 'logged-out Contact hides the app sidebar');
  assert.ok(!contactSignedOut.body.classList.contains('app'), 'logged-out Contact is not app chrome');

  function runPublishingOn(pathname) {
    const pub = el('a', { href: 'publishing-register.html' });
    pub.setAttribute('data-publishing-register', '');
    pub.textContent = 'Publishing';
    const side = el('aside', { class: 'side' }, [pub]);
    const topbar = el('div', { class: 'topbar' }, [el('a', { class: 'who', href: 'settings.html' })]);
    const document = {
      body: el('body', { class: 'app' }, [side, el('div', { class: 'app-main' }, [topbar])]),
      querySelector: function (sel) { return document.body.querySelector(sel); },
      querySelectorAll: function (sel) { return document.body.querySelectorAll(sel); },
      createElement: function (tag) { return el(tag); },
      addEventListener: function () {},
    };
    const context = {
      document: document,
      window: {
        location: { pathname: pathname },
        PlaigroundMembership: {
          isSignedIn: function () { return true; },
          whenReady: function (cb) { if (typeof cb === 'function') cb(); },
        },
      },
      NodeList: Array,
    };
    context.window.document = document;
    require('vm').runInNewContext(read('site.js'), context);
    return pub;
  }
  assert.ok(runPublishingOn('/publishing-register.html').classList.contains('on'), 'register page marks Publishing current');
  assert.ok(runPublishingOn('/publishing.html').classList.contains('on'), 'explainer marks Publishing current');
  assert.ok(!runPublishingOn('/dashboard.html').classList.contains('on'), 'other app pages do not mark Publishing current');

  console.log('public-copy-nav.test.js ok');
}

function isPublicHomeHref(href) {
  const path = String(href || '').split('?')[0].split('#')[0];
  const file = path.split('/').pop();
  return file === 'index.html' || file === '' || path === '/';
}

function isOverviewHref(href) {
  const path = String(href || '').split('?')[0].split('#')[0];
  return path === 'dashboard.html' || path === '/dashboard.html';
}

function isLoginHref(href) {
  const path = String(href || '').split('?')[0].split('#')[0];
  return path === 'login.html' || path === '/login.html';
}

function fireClick(node) {
  assert.ok(node, 'wordmark must exist before click');
  (node.listeners.click || []).forEach(function (fn) {
    fn({ preventDefault: function () {}, target: node });
  });
}

function el(tag, attrs, kids) {
  const node = {
    tagName: String(tag).toUpperCase(),
    className: '',
    id: '',
    hidden: false,
    href: '',
    type: '',
    parentNode: null,
    children: [],
    attributes: Object.create(null),
    textContent: '',
    innerHTML: '',
    classList: {
      contains: function (name) {
        return (' ' + node.className + ' ').indexOf(' ' + name + ' ') !== -1;
      },
      add: function (name) {
        if (!node.classList.contains(name)) node.className = (node.className + ' ' + name).trim();
      },
      remove: function (name) {
        node.className = node.className.split(/\s+/).filter(function (part) { return part && part !== name; }).join(' ');
      },
      toggle: function (name, on) {
        if (on === false) node.classList.remove(name);
        else if (on === true || !node.classList.contains(name)) node.classList.add(name);
        else node.classList.remove(name);
        return node.classList.contains(name);
      },
    },
    setAttribute: function (key, value) {
      node.attributes[key] = String(value);
      if (key === 'class') node.className = String(value);
      if (key === 'id') node.id = String(value);
      if (key === 'href') node.href = String(value);
      if (key === 'type') node.type = String(value);
    },
    getAttribute: function (key) {
      if (key === 'class') return node.className;
      if (key === 'id') return node.id;
      if (key === 'href') return node.href;
      if (key === 'type') return node.type;
      return Object.prototype.hasOwnProperty.call(node.attributes, key) ? node.attributes[key] : null;
    },
    removeAttribute: function (key) {
      delete node.attributes[key];
    },
    hasAttribute: function (key) {
      return node.getAttribute(key) != null && node.getAttribute(key) !== '';
    },
    closest: function (sel) {
      var current = node;
      var options = String(sel || '').split(',');
      while (current) {
        for (var i = 0; i < options.length; i += 1) {
          if (match(current, options[i].trim())) return current;
        }
        current = current.parentNode;
      }
      return null;
    },
    get firstChild() { return node.children[0] || null; },
    appendChild: function (child) {
      if (child.parentNode) child.parentNode.removeChild(child);
      child.parentNode = node;
      node.children.push(child);
      return child;
    },
    insertBefore: function (child, ref) {
      if (child.parentNode) child.parentNode.removeChild(child);
      child.parentNode = node;
      const index = node.children.indexOf(ref);
      if (index === -1) node.children.push(child);
      else node.children.splice(index, 0, child);
      return child;
    },
    removeChild: function (child) {
      node.children = node.children.filter(function (item) { return item !== child; });
      child.parentNode = null;
      return child;
    },
    listeners: Object.create(null),
    addEventListener: function (type, fn) {
      if (!node.listeners[type]) node.listeners[type] = [];
      node.listeners[type].push(fn);
    },
    contains: function (other) {
      if (other === node) return true;
      return node.children.some(function (child) { return child.contains(other); });
    },
    querySelector: function (sel) { return qsa(node, sel)[0] || null; },
    querySelectorAll: function (sel) { return qsa(node, sel); },
  };
  Object.keys(attrs || {}).forEach(function (key) { node.setAttribute(key, attrs[key]); });
  (kids || []).forEach(function (child) { node.appendChild(child); });
  return node;
}

function match(node, sel) {
  sel = String(sel || '');
  var attr = '';
  if (sel.indexOf('[') !== -1) {
    attr = sel.slice(sel.indexOf('[') + 1, sel.lastIndexOf(']'));
    sel = sel.slice(0, sel.indexOf('['));
  }
  var parts = sel.split('.');
  var tag = parts[0];
  var classes = parts.slice(1);
  if (tag && node.tagName !== tag.toUpperCase()) return false;
  for (var i = 0; i < classes.length; i += 1) {
    if (!node.classList.contains(classes[i])) return false;
  }
  if (!attr) return true;
  if (attr.indexOf('=') === -1) return node.getAttribute(attr) != null;
  var name = attr.split('=')[0];
  var value = attr.split('=').slice(1).join('=').replace(/^["']|["']$/g, '');
  return String(node.getAttribute(name) || '') === value;
}

function qsa(root, selector) {
  const parts = String(selector || '').trim().split(/\s+/);
  function walk(node, acc) {
    acc.push(node);
    node.children.forEach(function (child) { walk(child, acc); });
    return acc;
  }
  let current = [root];
  parts.forEach(function (part) {
    const next = [];
    current.forEach(function (node) {
      walk(node, []).forEach(function (candidate) {
        if (candidate !== node && match(candidate, part) && next.indexOf(candidate) === -1) next.push(candidate);
      });
    });
    current = next;
  });
  current.forEach = Array.prototype.forEach;
  return current;
}

function runPublicAppChromeSwap(options) {
  const vm = require('vm');
  const login = el('a', { class: 'login', href: 'login.html' });
  login.textContent = 'Log in';
  const header = el('header', { class: 'nav' }, [
    el('div', { class: 'nav-inner wrap' }, [
      el('nav', { class: 'nav-links' }),
      el('div', { class: 'nav-actions' }, [login]),
    ]),
  ]);
  const who = el('a', { class: 'who', href: 'settings.html' });
  who.textContent = 'Hi there';
  const topbar = el('div', { class: 'topbar' }, [who]);
  const side = el('aside', { class: 'side' }, [el('a', { href: 'dashboard.html' })]);
  const footer = el('footer', {});
  const body = el('body', {}, [
    header,
    side,
    el('div', { class: 'app-main' }, [topbar, el('main', {})]),
    footer,
  ]);
  const document = {
    body: body,
    querySelector: function (sel) { return body.querySelector(sel); },
    querySelectorAll: function (sel) { return body.querySelectorAll(sel); },
    createElement: function (tag) { return el(tag); },
    addEventListener: function () {},
  };
  const context = {
    document: document,
    window: {
      PlaigroundMembership: {
        isSignedIn: function () { return !!options.signedIn; },
        whenReady: function (cb) { if (typeof cb === 'function') cb(); },
      },
    },
    NodeList: Array,
  };
  context.window.document = document;
  vm.runInNewContext(read('site.js'), context);
  return {
    body: body,
    header: header,
    side: side,
    topbar: topbar,
    who: who,
    login: login,
    footer: footer,
  };
}

function runPublicNav(options) {
  const vm = require('vm');
  const document = {
    body: null,
    querySelector: function (sel) { return document.body.querySelector(sel); },
    querySelectorAll: function (sel) { return document.body.querySelectorAll(sel); },
    createElement: function (tag) { return el(tag); },
    addEventListener: function () {},
  };
  const context = {
    document: document,
    window: {
      PlaigroundMembership: {
        isSignedIn: function () { return !!options.signedIn; },
        whenReady: function (cb) { if (typeof cb === 'function') cb(); },
      },
    },
    NodeList: Array,
  };
  context.window.document = document;

  if (options.app) {
    const who = el('a', { class: 'who', href: 'settings.html' });
    who.textContent = 'Hi there';
    const topbar = el('div', { class: 'topbar' }, [who]);
    const side = el('aside', { class: 'side' }, [el('a', { class: 'logo', href: 'dashboard.html' })]);
    const location = { href: 'settings.html', pathname: '/settings.html' };
    context.window.location = location;
    document.body = el('body', { class: 'app' }, [side, el('div', { class: 'app-main' }, [topbar])]);
    vm.runInNewContext(read('site.js'), context);
    return {
      header: null,
      tools: document.body.querySelector('.public-header-tools'),
      login: document.body.querySelector('a.login'),
      toggle: document.body.querySelector('.public-menu-toggle'),
      heroJoin: null,
      logo: topbar.querySelector('.logo') || side.querySelector('.logo'),
      location: location,
      footerLogo: null,
    };
  }

  const login = el('a', { class: 'login', href: 'login.html' });
  login.textContent = 'Log in';
  const actions = el('div', { class: 'nav-actions' }, [
    login,
    el('a', { class: 'btn btn-purple btn-sm', href: 'signup.html' }),
  ]);
  const links = el('nav', { class: 'nav-links' }, [
    el('a', { href: 'how-it-works.html' }),
    el('a', { href: 'index.html#pricing' }),
    el('a', { href: 'basic.html' }),
    el('a', { href: 'creator.html' }),
    el('a', { href: 'pro.html' }),
    el('a', { href: 'royalties.html' }),
    el('a', { href: 'faq.html' }),
  ]);
  const logo = el('a', { class: 'logo', href: 'index.html' });
  const footerLogo = el('a', { class: 'logo', href: 'index.html' });
  const inner = el('div', { class: 'nav-inner wrap' }, [
    logo,
    links,
    actions,
  ]);
  const header = el('header', { class: 'nav' }, [inner]);
  const heroJoin = el('a', { class: 'btn btn-purple btn-md', href: 'signup.html?plan=basic' });
  heroJoin.setAttribute('data-plan', 'basic');
  heroJoin.textContent = 'Join for free';
  const location = { href: 'how-it-works.html', pathname: options.pathname || '/how-it-works.html' };
  context.window.location = location;
  document.body = el('body', {}, [
    header,
    el('main', {}, [el('div', { class: 'hero-ctas' }, [heroJoin])]),
    el('footer', {}, [el('div', { class: 'footer-brand' }, [footerLogo])]),
  ]);
  vm.runInNewContext(read('site.js'), context);
  return {
    header: header,
    tools: inner.querySelector('.public-header-tools'),
    login: header.querySelector('a.login'),
    toggle: inner.querySelector('.menu-toggle'),
    heroJoin: heroJoin,
    logo: logo,
    location: location,
    footerLogo: footerLogo,
  };
}

run();
