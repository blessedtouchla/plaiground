'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const modes = require('./lib/song-modes');
const slang = require('./lib/slang');
const reddit = require('./lib/reddit-slang');
const spark = require('./lib/spark');
const sparkFeed = require('./lib/spark-feed');
const guard = require('./lib/song-guard');
const cover = require('./lib/cover-art');
const importer = require('./scripts/import-slang');
const handler = require('./api/song-helper');
const questions = require('./lib/song-questions');
const versions = require('./lib/version-maker');

function read(file) {
  return fs.readFileSync(path.join(__dirname, file), 'utf8');
}

function mockRes() {
  return {
    statusCode: 0,
    headers: {},
    body: '',
    setHeader: function (key, value) { this.headers[key] = value; },
    end: function (raw) {
      this.body = raw;
      this.json = JSON.parse(raw);
    },
  };
}

async function post(body, ip, url, extraHeaders) {
  const res = mockRes();
  const headers = { 'x-forwarded-for': ip || '198.51.100.8' };
  if (extraHeaders) Object.assign(headers, extraHeaders);
  await handler({
    method: 'POST',
    url: url || '/api/song-helper',
    headers: headers,
    body: body,
  }, res);
  return res;
}

function concrete(extra) {
  return Object.assign({
    mode: 'flip',
    place: 'the kitchen at 2am',
    object: 'a chipped mug',
    quote: 'we will figure it out',
    genre: 'country',
    mood: 'nostalgic',
    craft: { rabbit: true, rhyme: 'slant' },
  }, extra || {});
}

function runModes() {
  const ids = modes.MODES.map(function (mode) { return mode.id; });
  ['write', 'hook', 'flip', 'funkify', 'funny', 'madlibs', 'review', 'parody', 'public-domain', 'cover', 'homage', 'superhero', 'bars', 'poem', 'battle'].forEach(function (id) {
    assert.ok(ids.indexOf(id) !== -1, id);
  });
  assert.strictEqual(modes.modeById('hook').label, 'Hook');
  assert.strictEqual(modes.modeById('flip').label, 'Flip it');
  assert.strictEqual(modes.modeById('flip').transform, true);
  assert.strictEqual(modes.modeById('funkify').transform, true);
  assert.ok(!modes.modeById('write').transform);
  assert.ok(!modes.modeById('hook').transform);
  assert.ok(modes.FUNNY_METERS.some(function (row) { return row.label === 'Savage'; }));
  assert.ok(modes.BAR_STYLES.some(function (row) { return row.id === 'drill'; }));
  assert.ok(modes.POEM_FORMS.some(function (row) { return row.id === 'fortune'; }));
  assert.ok(/not written by AI/i.test(modes.DEMO_NOTICE));
  assert.ok(!/grok/i.test(modes.DEMO_NOTICE));

  const flip = modes.buildSample(concrete());
  assert.strictEqual(flip.preview, true);
  assert.strictEqual(flip.source, 'sample');
  assert.strictEqual(flip.notice, modes.DEMO_NOTICE);
  assert.ok(modes.allLines(flip.draft).some(function (line) {
    return line.text === 'we will figure it out' && line.source === 'user';
  }));
  assert.strictEqual(modes.yoursPercent(modes.allLines(flip.draft)) > 0, true);

  const thin = modes.buildSample(concrete({ place: '', object: '', quote: '', mood: '' }));
  assert.strictEqual(thin.ok, false);
  assert.ok(/will not invent/i.test(thin.error));
  assert.ok(/Paste lyrics/i.test(thin.error));
  const funnyThin = modes.buildSample(concrete({ mode: 'funny', place: '', object: '', quote: '' }));
  assert.strictEqual(funnyThin.ok, false);
  assert.ok(/Rabbit hole/i.test(funnyThin.error));
  const funny = modes.buildSample(concrete({ mode: 'funny', meter: 'funny' }));
  assert.strictEqual(funny.ok, true);
  const funnyText = modes.allLines(funny.draft).map(function (row) { return row.text; }).join('\n');
  assert.ok(/chipped mug/i.test(funnyText));
  assert.ok(/we will figure it out/i.test(funnyText));
  assert.ok(!/supposed to make them laugh/i.test(funnyText));
  assert.ok(!/this (part|song) is supposed/i.test(funnyText));
  assert.ok(!/the joke waits/i.test(funnyText));
  assert.ok(!/the joke bows/i.test(funnyText));
  const repeated = funnyText.toLowerCase().split('\n').filter(function (row) {
    return row.indexOf('supposed to make') !== -1;
  });
  assert.strictEqual(repeated.length, 0);
  const stripped = modes.stripIntentDraft({
    title: 'The small disaster',
    sections: [{
      label: 'Verse',
      lines: [
        { text: 'this part is supposed to make them laugh', source: 'generated' },
        { text: 'this song is supposed to make them laugh', source: 'generated' },
        { text: 'this song is supposed to make them laugh', source: 'generated' },
        { text: 'The mug is still in the kitchen.', source: 'generated' },
        { text: 'this part is supposed to make them cry', source: 'generated' },
      ],
    }],
  }, { quote: 'this song is supposed to make them laugh' });
  const kept = stripped.sections[0].lines.map(function (row) { return row.text; });
  assert.ok(kept.indexOf('The mug is still in the kitchen.') !== -1);
  assert.ok(kept.indexOf('this song is supposed to make them laugh') !== -1);
  assert.ok(!kept.some(function (text) { return /this part is supposed/i.test(text); }));
  assert.ok(!kept.some(function (text) { return /make them cry/i.test(text); }));
  assert.ok(/Never write a lyric that announces/i.test(modes.systemPrompt({ mode: 'funny', craft: {} })));
  assert.ok(/Funny mode: the humor is the thing they named/i.test(modes.systemPrompt({ mode: 'funny', craft: {} })));
  const ownedFunny = modes.buildSample(concrete({
    mode: 'funny',
    quote: 'this song is supposed to make them laugh',
  }));
  const ownedText = modes.allLines(ownedFunny.draft).map(function (row) { return row.text; }).join('\n');
  assert.ok(/this song is supposed to make them laugh/i.test(ownedText));
  assert.ok(!/this part is supposed to make them laugh/i.test(ownedText));
  const noMood = modes.buildSample(concrete({ mood: '' }));
  assert.strictEqual(noMood.ok, false);
  assert.ok(/feeling/i.test(noMood.error));
  const pasted = modes.buildSample({
    mode: 'funkify',
    lines: 'I left the mug in the sink\nYou said we will figure it out',
    place: '',
    object: '',
    quote: '',
    mood: '',
    craft: { rabbit: true },
  });
  assert.strictEqual(pasted.ok, true);
  assert.ok(modes.allLines(pasted.draft).some(function (row) {
    return row.source === 'user' && row.text.indexOf('mug in the sink') !== -1;
  }));
  const flipPaste = modes.buildSample({
    mode: 'flip',
    lines: 'I left the mug in the sink',
    genre: '',
    craft: { rabbit: false },
  });
  assert.strictEqual(flipPaste.ok, false);
  assert.ok(/genre/i.test(flipPaste.error));
  const flipKept = modes.buildSample({
    mode: 'flip',
    lines: 'I left the mug in the sink',
    genre: 'country',
    craft: { rabbit: false },
  });
  assert.strictEqual(flipKept.ok, true);
  assert.ok(/country/i.test(JSON.stringify(flipKept.draft)));
  assert.ok(modes.systemPrompt(modes.normalizeInput(concrete())).toLowerCase().indexOf('first-draft') !== -1);
  assert.ok(/do not invent/i.test(modes.systemPrompt(modes.normalizeInput(concrete()))));
  const transformedPrompt = modes.systemPrompt(modes.normalizeInput({
    mode: 'funkify',
    lines: 'I left the mug in the sink',
  }));
  assert.ok(/lyrics the writer already pasted/i.test(transformedPrompt));
  const keptNorm = modes.normalizeInput({ mode: 'flip', lines: 'Line one\nLine two', genre: 'soul', mood: 'hyped', place: 'kitchen', object: 'mug', quote: 'stay' });
  assert.ok(keptNorm.lines.indexOf('\n') !== -1);
  assert.ok(modes.userPrompt(keptNorm).indexOf('Line one') !== -1);
  const modelKept = modes.draftFromModel(JSON.stringify({
    title: 'Moved',
    sections: [{ label: 'Verse', lines: ['A new pocket line.'] }],
  }), keptNorm);
  assert.ok(JSON.stringify(modelKept).indexOf('Line one') !== -1);
  assert.ok(JSON.stringify(modelKept).indexOf('Line two') !== -1);

  const hookAnswers = {
    mode: 'hook',
    line: 'I still set a place for you at the table.',
    happened: 'You left the hoodie on the chair.',
    why: 'You stopped answering when I asked you to stay.',
  };
  const hookMissing = modes.buildSample({ mode: 'hook', line: '', happened: '', why: '' });
  assert.strictEqual(hookMissing.ok, false);
  assert.ok(/hook sentence/i.test(hookMissing.error));
  const hookFake = modes.buildSample({
    mode: 'hook',
    line: 'The hook sentence, what happened, and why',
    happened: 'The heart keeps beating even when the answers stay unseen',
    why: 'Because the night was long enough already.',
  });
  assert.strictEqual(hookFake.ok, false);
  assert.ok(/placeholder/i.test(hookFake.error));
  const hookSample = modes.buildSample(hookAnswers);
  assert.strictEqual(hookSample.ok, true);
  assert.strictEqual(hookSample.preview, true);
  const hookLines = modes.allLines(hookSample.draft).map(function (row) { return row.text; });
  assert.deepStrictEqual(hookLines, [hookAnswers.line, hookAnswers.happened, hookAnswers.why]);
  assert.ok(modes.allLines(hookSample.draft).every(function (row) { return row.source === 'user'; }));
  assert.ok(!/answers stay unseen|The hook sentence, what happened, and why/i.test(JSON.stringify(hookSample)));
  const cleaned = modes.draftFromModel(JSON.stringify({
    title: 'Echo',
    sections: [{
      label: 'Chorus',
      lines: [
        'The hook sentence, what happened, and why',
        'The heart keeps beating even when the answers stay unseen',
        'A generated line that can stay.',
      ],
    }],
  }), modes.normalizeInput(hookAnswers));
  const cleanedText = JSON.stringify(cleaned);
  assert.ok(cleanedText.includes(hookAnswers.line));
  assert.ok(cleanedText.includes(hookAnswers.happened));
  assert.ok(cleanedText.includes(hookAnswers.why));
  assert.ok(cleanedText.includes('A generated line that can stay.'));
  assert.ok(!/answers stay unseen/i.test(cleanedText));
  assert.ok(!/The hook sentence, what happened, and why/.test(cleanedText));
  assert.strictEqual(modes.draftFromModel('not json', modes.normalizeInput(hookAnswers)), null);

  const parody = modes.buildSample(concrete({
    mode: 'parody',
    originalTitle: 'Old Song',
    title: 'Old Song',
    comment: 'The original pretends the town is fine.',
  }));
  assert.strictEqual(parody.ok, false);
  assert.ok(/look-alike/i.test(parody.error));

  const parodyOk = modes.buildSample(concrete({
    mode: 'parody',
    originalTitle: 'Old Song',
    title: 'The town is not fine',
    comment: 'The original pretends the town is fine.',
    parodyAck: false,
  }));
  assert.strictEqual(parodyOk.ok, true);
  assert.strictEqual(parodyOk.critique.ok, true);
  assert.ok(parodyOk.draft.sections.length >= 2);
  assert.ok(/fair use/i.test(parodyOk.critique.fairUse));
  assert.ok(/fair use/i.test(parodyOk.draft.notes.join(' ')));
  assert.ok(/parody/i.test(parodyOk.critique.release));
  assert.ok(/The original pretends the town is fine/.test(JSON.stringify(parodyOk.draft)));
  const parodyBoth = modes.buildSample(concrete({
    mode: 'parody',
    originalTitle: 'Old Song',
    title: 'A kitchen light',
    comment: 'The original pretends the town is fine.',
    happened: 'Today is my whole week in one kitchen and the light stayed on.',
  }));
  assert.strictEqual(parodyBoth.ok, true);
  const bothText = JSON.stringify(parodyBoth.draft);
  assert.ok(bothText.indexOf('Today is my whole week in one kitchen and the light stayed on.') !== -1);
  assert.ok(bothText.indexOf('The original pretends the town is fine.') !== -1);
  const parodyKept = modes.draftFromModel(JSON.stringify({
    title: 'A kitchen light',
    sections: [{ label: 'Verse', lines: ['A new line that is not theirs.'] }],
  }), modes.normalizeInput({
    mode: 'parody',
    originalTitle: 'Old Song',
    title: 'A kitchen light',
    comment: 'The original pretends the town is fine.',
    happened: 'Today is my whole week in one kitchen and the light stayed on.',
  }));
  const keptText = JSON.stringify(parodyKept);
  assert.ok(keptText.indexOf('Today is my whole week in one kitchen and the light stayed on.') !== -1);
  assert.ok(keptText.indexOf('The original pretends the town is fine.') !== -1);
  assert.ok(/keep happened and comment word for word/i.test(modes.systemPrompt(modes.normalizeInput({
    mode: 'parody',
    originalTitle: 'Old Song',
    comment: 'The point.',
    happened: 'Today is my whole week in one kitchen and the light stayed on.',
    craft: {},
  }))));
  const parodyRabbit = modes.buildSample({
    mode: 'parody',
    originalTitle: 'HUMBLE. by Kendrick Lamar',
    title: 'The receipt',
    comment: 'He pays for streams, cheated, got high, is not home, and says he is a good person.',
    artNote: 'A receipt on a table, not their cover.',
    craft: { rabbit: true },
  });
  assert.strictEqual(parodyRabbit.ok, true);
  assert.ok(!/Rabbit hole/i.test(parodyRabbit.error || ''));
  assert.ok(/fair use/i.test(parodyRabbit.draft.notes.join(' ')));
  assert.ok(/Not their lyric, and not their melody/.test(JSON.stringify(parodyRabbit.draft)));
  assert.ok(/do not copy or quote/i.test(modes.systemPrompt(modes.normalizeInput({ mode: 'parody', originalTitle: 'HUMBLE. by Kendrick Lamar', comment: 'The point.', craft: {} }))));
  const parodyModel = modes.draftFromModel(JSON.stringify({
    title: 'The receipt',
    sections: [{ label: 'Verse', lines: ['The story is the one you told, in new words.'] }],
  }), modes.normalizeInput({
    mode: 'parody',
    originalTitle: 'HUMBLE. by Kendrick Lamar',
    title: 'The receipt',
    comment: 'He says he is good.',
  }));
  assert.ok(parodyModel);
  assert.ok(/fair use/i.test(parodyModel.notes.join(' ')));

  const voiced = modes.parodyCritique({
    originalTitle: 'Old Song',
    title: 'A different title',
    comment: 'Please clone the voice of the singer.',
    artNote: '',
  });
  assert.strictEqual(voiced.ok, true, 'voice clone is the shared filter, not the title check');
  assert.strictEqual(guard.contentFilter('clone the voice of the singer').ok, false);

  const pd = modes.buildSample({
    mode: 'public-domain',
    work: 'Rhapsody in Blue',
    year: '1924',
    kind: 'composition',
    craft: { rabbit: true },
  });
  assert.strictEqual(pd.ok, true);
  assert.ok(/1924/.test(JSON.stringify(pd.draft)));
  assert.ok(/Copyright Office|Music Modernization/i.test(pd.draft.notes.join(' ')));
  const late = modes.pdCheck({ year: '1931', kind: 'composition', work: 'Later' });
  assert.strictEqual(late.ok, false);
  const rec = modes.pdCheck({ year: '1926', kind: 'recording', work: 'A record' });
  assert.strictEqual(rec.ok, false);

  assert.ok(modes.MECHANICAL_STEPS.length >= 5);
  assert.ok(!modes.MECHANICAL_STEPS.join(' ').match(/\$\d/));
  const steps = modes.buildSample({ mode: 'cover', craft: { rabbit: false } });
  assert.ok(steps.draft.steps.length >= 5);

  assert.ok(modes.heroBlocked('batman'));
  assert.ok(!modes.heroBlocked('Mina'));
  assert.ok(modes.clicheHits('I wear my heart on my sleeve').length);
  const ruler = modes.lineRuler('I left the mug');
  assert.strictEqual(ruler.count, 4);
  assert.ok(/rough count/i.test(ruler.note));
  const suno = modes.sunoPrecheck('Write it in the style of someone famous.');
  assert.strictEqual(suno.ok, false);

  const homage = modes.buildSample(concrete({ mode: 'homage', name: 'Mina' }));
  assert.ok(homage.draft.notes.some(function (note) { return /not affiliated/i.test(note); }));

  const sparked = modes.normalizeInput({
    mode: 'flip',
    place: 'the kitchen at 2am',
    object: 'a chipped mug',
    sparkTitle: 'The group chat went quiet',
    sparkAngle: 'Write it from the person who muted the chat.',
    mood: 'nostalgic',
  });
  assert.strictEqual(sparked.quote, 'Write it from the person who muted the chat.');
  assert.strictEqual(sparked.mood, 'nostalgic');
  assert.ok(modes.userPrompt(sparked).includes('muted the chat'));
  const sparkedDraft = modes.buildSample(sparked);
  assert.strictEqual(sparkedDraft.ok, true);
  assert.ok(modes.allLines(sparkedDraft.draft).some(function (line) {
    return line.source === 'user' && line.text.indexOf('muted the chat') !== -1;
  }));
  const withStory = modes.normalizeInput({
    mode: 'flip',
    mood: 'nostalgic',
    place: 'the kitchen at 2am',
    object: 'a chipped mug',
    quote: 'leave the light on',
    sparkFeel: 'I feel late to my own street.',
    sparkStory: 'I got there and the gate was already down.',
    sparkKeep: 'Keep the sound of the lock.',
  });
  assert.strictEqual(withStory.sparkStory, 'I got there and the gate was already down.');
  assert.ok(modes.userPrompt(withStory).includes('gate was already down'));
  const storyDraft = modes.buildSample(withStory);
  assert.strictEqual(storyDraft.ok, true);
  ['late to my own street', 'gate was already down', 'sound of the lock'].forEach(function (bit) {
    assert.ok(modes.allLines(storyDraft.draft).some(function (line) {
      return line.source === 'user' && line.text.indexOf(bit) !== -1;
    }), bit);
  });
  const skipped = modes.buildSample({
    mode: 'flip',
    mood: 'nostalgic',
    place: 'the kitchen at 2am',
    object: 'a chipped mug',
    quote: 'leave the light on',
    sparkFeel: '',
    sparkStory: '',
    sparkKeep: '',
  });
  assert.ok(!modes.allLines(skipped.draft).some(function (line) {
    return /how do you feel|personal experience|hold onto/i.test(line.text);
  }));
  const modelStory = modes.draftFromModel(JSON.stringify({
    title: 'Kept',
    sections: [{ label: 'Verse', lines: ['A generated line.'] }],
  }), withStory);
  assert.ok(JSON.stringify(modelStory).indexOf('gate was already down') !== -1);

  const emptySection = modes.sectionFromAnswers('verse', { who: '', happened: '', why: '' });
  assert.strictEqual(emptySection.ok, false);
  assert.ok(/placeholder/i.test(emptySection.error));
  const fakeSection = modes.sectionFromAnswers('hook', {
    line: 'The hook sentence, what happened, and why',
    happened: 'You left the hoodie on the chair.',
    why: 'You stopped answering when I asked you to stay.',
  });
  assert.strictEqual(fakeSection.ok, false);
  const verse = modes.sectionFromAnswers('verse', {
    who: 'M',
    happened: 'You left the hoodie on the chair.',
    why: 'The room still smells like rain.',
  });
  assert.strictEqual(verse.ok, true);
  assert.strictEqual(verse.section.label, 'Verse');
  assert.deepStrictEqual(verse.section.lines.map(function (row) { return row.text; }), [
    'M',
    'You left the hoodie on the chair.',
    'The room still smells like rain.',
  ]);
  assert.ok(verse.section.lines.every(function (row) { return row.source === 'user'; }));
  const bridge = modes.sectionFromAnswers('bridge', {
    turn: 'The light in the kitchen goes out.',
    who: 'M',
    why: 'The song needs the quiet after the fight.',
  });
  assert.strictEqual(bridge.ok, true);
  assert.strictEqual(bridge.section.label, 'Bridge');
  assert.ok(!/placeholder|craft dial/i.test(JSON.stringify(bridge.section)));
}

function runSlang() {
  const rows = slang.entriesFrom(null);
  assert.ok(rows.length >= 10);
  const hot = rows.filter(function (row) { return row.word === 'dat bih gah'; })[0];
  assert.ok(hot.profanity);
  assert.ok(hot.sources.length);
  assert.ok(slang.regions(null).indexOf('Toronto') !== -1);
  const toronto = slang.suggest(null, 'Toronto', { profanity: false });
  assert.ok(toronto.some(function (row) { return row.word === 'crodie'; }));
  assert.ok(/urbandictionary|greenline/i.test(slang.tooltip(toronto[0])));
  const hidden = slang.suggest(null, 'national/online', { profanity: false });
  assert.ok(!hidden.some(function (row) { return row.profanity; }));
  const csv = fs.readFileSync(path.join(__dirname, 'data', 'slang-log.csv'), 'utf8');
  const imported = importer.importCsv(csv);
  assert.strictEqual(imported.length, rows.length);
  assert.strictEqual(reddit.notConfigured().configured, false);
  assert.ok(/not configured/i.test(reddit.notConfigured().error));
}

function runSpark() {
  const pack = spark.pack();
  assert.ok(pack.demo);
  assert.ok(/sample/i.test(pack.notice));
  pack.items.forEach(function (item) {
    assert.strictEqual(item.sourceLabel, spark.SAMPLE_LABEL);
    assert.strictEqual(item.sourceUrl, '');
    assert.ok(!spark.tragedy(item.title + ' ' + item.detail));
    assert.ok(!/\$\d|\b\d{3,}\b|million|billion|#1|views/i.test(JSON.stringify(item)));
  });
  assert.ok(pack.daily.dailyNote);
  assert.ok(spark.LANES.some(function (lane) { return lane.id === 'news-world'; }));
  assert.ok(spark.LANES.some(function (lane) { return lane.id === 'causes'; }));
  assert.ok(spark.GROUPS.some(function (group) { return group.id === 'news' && group.label === 'News'; }));
  ['trending', 'news-world', 'news-music', 'news-movies', 'news-regional', 'causes', 'mindset'].forEach(function (lane) {
    const topics = spark.topicsFor(pack.items, [lane]);
    assert.ok(topics.length >= 2, lane + ' topics');
    topics.forEach(function (topic) {
      const heads = spark.headlinesFor(pack.items, [lane], topic.label);
      assert.ok(heads.length >= 2, topic.label);
      heads.forEach(function (head) {
        const ideas = spark.sparksFor(pack.items, [lane], topic.label, head.label);
        assert.ok(ideas.length >= 1);
        ideas.forEach(function (idea) {
          assert.ok(idea.flip && idea.answer);
          assert.notStrictEqual(idea.headline, idea.title);
          assert.ok(idea.headline.split(/\s+/).length <= 7);
        });
      });
    });
  });
  assert.strictEqual(spark.sparksFor(pack.items, ['news-world'], 'Shop hours', '').length, 0);
  assert.ok(/optional/i.test(spark.ASK.optional));
  assert.ok(/more human the draft feels/i.test(spark.ASK.optional));
  assert.ok(/personal experience/i.test(spark.ASK.story));
  assert.strictEqual(spark.tragedy('A shooting downtown'), true);
  assert.strictEqual(spark.tragedy('Singer dies at home'), true);
  assert.strictEqual(spark.tragedy('The deadline moved'), false);
  const xml = '<rss><channel><title>Feed</title><item><title>Library hours</title></item><item><title>A shooting downtown</title></item><item><title>A quiet name</title><ht:news_item_title>Reporter dies at 73</ht:news_item_title></item></channel></rss>';
  const titles = sparkFeed.titlesFromXml(xml);
  assert.deepStrictEqual(titles, ['Library hours']);
  const causeTopics = spark.topicsFor(pack.items, ['causes']).map(function (row) { return row.label; });
  ['Climate and environment', 'Racial justice', 'Immigration', 'Mental health', 'Housing and homelessness', 'LGBTQ+ rights', 'Gun violence', "Workers' rights", 'Peace and anti-war', 'Animal rights', 'Voting', "Women's rights", 'Community and youth'].forEach(function (label) {
    assert.ok(causeTopics.indexOf(label) !== -1, label);
  });
  pack.items.filter(function (item) { return item.lane === 'causes'; }).forEach(function (item) {
    assert.ok(item.flip.length > 20 && item.answer.length > 20, item.id);
    assert.ok(/hopeful or protest/i.test(item.cause), item.id);
    assert.ok(!/Democrat|Republican|Trump|Biden|\bparty\b|candidate/i.test(JSON.stringify(item)));
    assert.ok(!spark.tragedy([item.title, item.detail, item.flip, item.answer, item.cause].join(' ')));
  });
  assert.strictEqual(spark.REFRESH_NOTICE, 'Trending is refreshing, check back soon');
  assert.strictEqual(spark.NEWS_REFRESH_NOTICE, 'News is refreshing, check back soon');
  ['Growth', 'Motivation', 'Healing', 'Confidence'].forEach(function (label) {
    assert.ok(spark.topicsFor(pack.items, ['mindset']).some(function (row) { return row.label === label; }), label);
  });
  const titlesByLane = {};
  pack.items.forEach(function (item) {
    const lane = item.lane.indexOf('news-') === 0 ? 'news' : item.lane;
    titlesByLane[lane] = titlesByLane[lane] || [];
    titlesByLane[lane].push(item.title.toLowerCase());
  });
  const lanes = Object.keys(titlesByLane);
  lanes.forEach(function (lane) {
    lanes.forEach(function (other) {
      if (lane === other) return;
      titlesByLane[lane].forEach(function (title) {
        assert.ok(titlesByLane[other].indexOf(title) === -1, title);
      });
    });
  });
  const flow = require('./lib/song-flow');
  assert.ok(flow.MUSES.length >= 8);
  assert.ok(flow.MUSES.some(function (muse) { return muse.label === 'Someone you love' && muse.prompt; }));
  assert.ok(!/—|–/.test(JSON.stringify(flow.MUSES)));
}

async function runApi() {
  const previous = {
    key: process.env.XAI_API_KEY,
    disabled: process.env.SONG_HELPER_DISABLED,
    site: process.env.TURNSTILE_SITE_KEY,
    secret: process.env.TURNSTILE_SECRET_KEY,
    limit: process.env.SONG_HELPER_DAILY_LIMIT,
    anon: process.env.SONG_HELPER_ANON_DAILY_LIMIT,
    hourly: process.env.SONG_HELPER_HOURLY_LIMIT,
    session: process.env.SESSION_SECRET,
    redditId: process.env.REDDIT_CLIENT_ID,
    redditSecret: process.env.REDDIT_CLIENT_SECRET,
  };
  delete process.env.XAI_API_KEY;
  delete process.env.SONG_HELPER_DISABLED;
  delete process.env.TURNSTILE_SITE_KEY;
  delete process.env.TURNSTILE_SECRET_KEY;
  delete process.env.REDDIT_CLIENT_ID;
  delete process.env.REDDIT_CLIENT_SECRET;
  guard.dailyLimiter.reset();
  guard.hourlyLimiter.reset();
  const originalFetch = global.fetch;
  let fetches = 0;
  global.fetch = function () {
    fetches += 1;
    return Promise.reject(new Error('fetch should not run'));
  };
  try {
    const hookGap = await post({ mode: 'hook' }, '203.0.113.90');
    assert.strictEqual(hookGap.statusCode, 400);
    assert.ok(/hook sentence/i.test(hookGap.json.error));
    assert.ok(!hookGap.json.draft);
    assert.strictEqual(fetches, 0);

    const hookDemo = await post({
      mode: 'hook',
      line: 'I still set a place for you at the table.',
      happened: 'You left the hoodie on the chair.',
      why: 'You stopped answering when I asked you to stay.',
    }, '203.0.113.91');
    assert.strictEqual(hookDemo.statusCode, 200);
    assert.strictEqual(hookDemo.json.preview, true);
    assert.strictEqual(hookDemo.json.source, 'sample');
    assert.ok(JSON.stringify(hookDemo.json.draft).includes('I still set a place for you at the table.'));
    assert.ok(!/answers stay unseen|The hook sentence, what happened, and why/i.test(hookDemo.body));
    assert.strictEqual(fetches, 0);

    const demo = await post(concrete(), '203.0.113.80');
    assert.strictEqual(demo.statusCode, 200);
    assert.strictEqual(demo.json.preview, true);
    assert.strictEqual(demo.json.source, 'sample');
    assert.strictEqual(demo.json.notice, modes.DEMO_NOTICE);
    assert.strictEqual(fetches, 0);
    assert.ok(!demo.body.includes('XAI_API_KEY'));

    const slangRes = mockRes();
    await handler({ method: 'GET', url: '/api/song-helper?action=slang&region=Toronto', headers: {} }, slangRes);
    assert.strictEqual(slangRes.statusCode, 200);
    assert.ok(slangRes.json.entries.some(function (row) { return row.word === 'crodie'; }));

    const refresh = mockRes();
    await handler({ method: 'POST', url: '/api/slang/refresh', query: { action: 'slang-refresh' }, headers: {}, body: {} }, refresh);
    assert.strictEqual(refresh.statusCode, 200);
    assert.strictEqual(refresh.json.configured, false);
    assert.ok(/not configured/i.test(refresh.json.error));

    sparkFeed.clearCache();
    const sparkRes = mockRes();
    await handler({ method: 'GET', url: '/api/spark', query: { action: 'spark' }, headers: {} }, sparkRes);
    assert.strictEqual(sparkRes.statusCode, 200);
    assert.strictEqual(sparkRes.json.demo, true);
    assert.strictEqual(sparkRes.json.notice, 'Trending is refreshing, check back soon');
    assert.ok(!(sparkRes.json.items || []).some(function (item) { return item.lane === 'trending' || item.topic === 'The group chat' || item.lane.indexOf('news') === 0; }));
    assert.strictEqual(sparkRes.json.newsNotice, 'News is refreshing, check back soon');
    assert.ok((sparkRes.json.items || []).some(function (item) { return item.topic === 'Climate and environment'; }));
    assert.ok((sparkRes.json.items || []).some(function (item) { return item.topic === 'Growth'; }));

    const status = mockRes();
    await handler({ method: 'GET', url: '/api/song-helper?action=status', headers: {} }, status);
    assert.strictEqual(status.json.demo, true);
    assert.strictEqual(status.json.turnstile, false);
    assert.strictEqual(status.json.turnstileSiteKey, '');

    const bareGet = mockRes();
    await handler({ method: 'GET', headers: {}, body: {} }, bareGet);
    assert.strictEqual(bareGet.statusCode, 405);

    process.env.SONG_HELPER_DISABLED = '1';
    const killed = await post(concrete(), '203.0.113.81');
    assert.strictEqual(killed.statusCode, 503);
    assert.strictEqual(killed.json.disabled, true);
    delete process.env.SONG_HELPER_DISABLED;

    process.env.XAI_API_KEY = 'test-key-not-real';
    const hookBody = {
      mode: 'hook',
      line: 'I still set a place for you at the table.',
      happened: 'You left the hoodie on the chair.',
      why: 'You stopped answering when I asked you to stay.',
    };
    global.fetch = function () {
      fetches += 1;
      return Promise.reject(new Error('xai down'));
    };
    const hookDown = await post(hookBody, '203.0.113.92');
    assert.strictEqual(hookDown.statusCode, 502);
    assert.ok(/did not come back/i.test(hookDown.json.error));
    assert.ok(!hookDown.json.draft);
    assert.ok(!/answers stay unseen|The hook sentence, what happened, and why/i.test(hookDown.body));

    global.fetch = function () {
      fetches += 1;
      return Promise.resolve({
        ok: true,
        json: async function () {
          return { choices: [{ message: { content: 'not json at all' } }] };
        },
      });
    };
    const hookBad = await post(hookBody, '203.0.113.93');
    assert.strictEqual(hookBad.statusCode, 502);
    assert.ok(!hookBad.json.draft);
    assert.ok(!/answers stay unseen/i.test(hookBad.body));

    global.fetch = function () {
      fetches += 1;
      return Promise.resolve({
        ok: true,
        json: async function () {
          return {
            choices: [{
              message: {
                content: JSON.stringify({
                  title: 'From her answers',
                  sections: [{
                    label: 'Chorus',
                    lines: [
                      'The hook sentence, what happened, and why',
                      'The heart keeps beating even when the answers stay unseen',
                    ],
                  }],
                }),
              },
            }],
          };
        },
      });
    };
    const hookLive = await post(hookBody, '203.0.113.94');
    assert.strictEqual(hookLive.statusCode, 200);
    assert.strictEqual(hookLive.json.preview, false);
    assert.strictEqual(hookLive.json.source, 'grok');
    const liveHook = JSON.stringify(hookLive.json.draft);
    assert.ok(liveHook.includes(hookBody.line));
    assert.ok(liveHook.includes(hookBody.happened));
    assert.ok(liveHook.includes(hookBody.why));
    assert.ok(!/answers stay unseen/i.test(liveHook));
    assert.ok(!/The hook sentence, what happened, and why/.test(liveHook));
    delete process.env.XAI_API_KEY;
    global.fetch = function () {
      fetches += 1;
      return Promise.reject(new Error('fetch should not run'));
    };

    process.env.XAI_API_KEY = 'test-key-not-real';
    process.env.TURNSTILE_SITE_KEY = 'site-test';
    process.env.TURNSTILE_SECRET_KEY = 'secret-test';
    const fetchesBeforeCaptcha = fetches;
    const captcha = await post(concrete(), '203.0.113.82');
    assert.strictEqual(captcha.statusCode, 400);
    assert.ok(/person/i.test(captcha.json.error));
    assert.strictEqual(fetches, fetchesBeforeCaptcha);
    delete process.env.XAI_API_KEY;
    delete process.env.TURNSTILE_SITE_KEY;
    delete process.env.TURNSTILE_SECRET_KEY;

    process.env.SONG_HELPER_DAILY_LIMIT = '2';
    guard.dailyLimiter.reset();
    const first = await post(concrete(), '203.0.113.83');
    const second = await post(concrete(), '203.0.113.83');
    const third = await post(concrete(), '203.0.113.83');
    assert.strictEqual(first.statusCode, 200);
    assert.strictEqual(second.statusCode, 200);
    assert.strictEqual(third.statusCode, 429);
    assert.ok(/daily limit/i.test(third.json.error));

    const slur = await post(concrete({ quote: 'you are a nigga in this line' }), '203.0.113.84');
    assert.strictEqual(slur.statusCode, 400);
    assert.ok(/slurs/i.test(slur.json.error));

    delete process.env.SONG_HELPER_DAILY_LIMIT;
    process.env.SONG_HELPER_ANON_DAILY_LIMIT = '2';
    guard.dailyLimiter.reset();
    guard.hourlyLimiter.reset();
    const anonOne = await post(concrete(), '203.0.113.85');
    const anonTwo = await post(concrete(), '203.0.113.85');
    const anonThree = await post(concrete(), '203.0.113.85');
    assert.strictEqual(anonOne.statusCode, 200);
    assert.strictEqual(anonTwo.statusCode, 200);
    assert.strictEqual(anonThree.statusCode, 429);
    assert.ok(/daily limit/i.test(anonThree.json.error));
    assert.ok(/visitor/i.test(anonThree.json.error));

    const auth = require('./lib/auth');
    const previousSecret = process.env.SESSION_SECRET;
    process.env.SESSION_SECRET = 'limit-test-secret';
    process.env.SONG_HELPER_HOURLY_LIMIT = '2';
    process.env.SONG_HELPER_ANON_DAILY_LIMIT = '40';
    guard.dailyLimiter.reset();
    guard.hourlyLimiter.reset();
    const cookieA = auth.COOKIE + '=' + auth.signSession('user-a');
    const cookieB = auth.COOKIE + '=' + auth.signSession('user-b');
    const userOne = await post(concrete(), '203.0.113.86', '', { cookie: cookieA });
    const userTwo = await post(concrete(), '203.0.113.86', '', { cookie: cookieA });
    const userThree = await post(concrete(), '203.0.113.86', '', { cookie: cookieA });
    assert.strictEqual(userOne.statusCode, 200);
    assert.strictEqual(userTwo.statusCode, 200);
    assert.strictEqual(userThree.statusCode, 429);
    const otherUserSameIp = await post(concrete(), '203.0.113.86', '', { cookie: cookieB });
    assert.strictEqual(otherUserSameIp.statusCode, 429);
    assert.ok(/connection/i.test(otherUserSameIp.json.error));
    const otherUserFreshIp = await post(concrete(), '203.0.113.87', '', { cookie: cookieB });
    assert.strictEqual(otherUserFreshIp.statusCode, 200);
    if (previousSecret === undefined) delete process.env.SESSION_SECRET;
    else process.env.SESSION_SECRET = previousSecret;
    delete process.env.SONG_HELPER_HOURLY_LIMIT;
    delete process.env.SONG_HELPER_ANON_DAILY_LIMIT;

    const theme = cover.buildImagePrompt({ look: 'painted', palette: 'night', idea: 'a quiet room', theme: 'psychedelic' });
    assert.ok(/psychedelic/i.test(theme.prompt));
    assert.ok(/No text, no letters/.test(theme.prompt));
    const plain = cover.buildImagePrompt({ look: 'painted', palette: 'night', idea: 'a quiet room' });
    assert.ok(!/psychedelic/i.test(plain.prompt));
  } finally {
    global.fetch = originalFetch;
    guard.dailyLimiter.reset();
    guard.hourlyLimiter.reset();
    if (previous.anon === undefined) delete process.env.SONG_HELPER_ANON_DAILY_LIMIT;
    else process.env.SONG_HELPER_ANON_DAILY_LIMIT = previous.anon;
    if (previous.hourly === undefined) delete process.env.SONG_HELPER_HOURLY_LIMIT;
    else process.env.SONG_HELPER_HOURLY_LIMIT = previous.hourly;
    if (previous.session === undefined) delete process.env.SESSION_SECRET;
    else process.env.SESSION_SECRET = previous.session;
    ['XAI_API_KEY', 'SONG_HELPER_DISABLED', 'TURNSTILE_SITE_KEY', 'TURNSTILE_SECRET_KEY', 'SONG_HELPER_DAILY_LIMIT', 'REDDIT_CLIENT_ID', 'REDDIT_CLIENT_SECRET'].forEach(function (name) {
      if (previous[name === 'XAI_API_KEY' ? 'key' : name] === undefined && name === 'XAI_API_KEY') {
        delete process.env.XAI_API_KEY;
      }
    });
    if (previous.key === undefined) delete process.env.XAI_API_KEY;
    else process.env.XAI_API_KEY = previous.key;
    if (previous.disabled === undefined) delete process.env.SONG_HELPER_DISABLED;
    else process.env.SONG_HELPER_DISABLED = previous.disabled;
    if (previous.site === undefined) delete process.env.TURNSTILE_SITE_KEY;
    else process.env.TURNSTILE_SITE_KEY = previous.site;
    if (previous.secret === undefined) delete process.env.TURNSTILE_SECRET_KEY;
    else process.env.TURNSTILE_SECRET_KEY = previous.secret;
    if (previous.limit === undefined) delete process.env.SONG_HELPER_DAILY_LIMIT;
    else process.env.SONG_HELPER_DAILY_LIMIT = previous.limit;
  }
}

function runPages() {
  const html = read('song-helper.html');
  const js = read('song-helper-v2.js');
  const sparkHtml = read('spark.html');
  const coverHtml = read('cover-art.html');
  const index = read('index.html');
  const readme = read('README.md');
  const vercel = JSON.parse(read('vercel.json'));
  const nav = html.match(/<nav class="nav-links"[\s\S]*?<\/nav>/)[0];
  const sparkNav = sparkHtml.match(/<nav class="nav-links"[\s\S]*?<\/nav>/)[0];

  assert.ok(html.includes('id="sh-modes"'));
  assert.ok(html.includes('id="sh-craft"'));
  assert.ok(html.includes('Rabbit hole'));
  assert.ok(html.includes('Thumbs') === false);
  assert.ok(js.includes('Thumbs up') && js.includes('Thumbs down'));
  assert.ok(js.includes("id: 'line'"));
  assert.ok(js.includes('hookError'));
  assert.ok(js.includes("mode === 'hook'"));
  assert.ok(js.includes('Write the hook'));
  assert.ok(read('song-helper.js').includes('isPlaceholderLyric'));
  assert.ok(html.includes('href="/spark"'));
  assert.ok(html.indexOf('id="sh-idea"') < html.indexOf('id="sh-feeling"'));
  assert.ok(html.indexOf('id="sh-feeling"') < html.indexOf('id="sh-craft"'));
  assert.ok(html.indexOf('id="sh-craft"') < html.indexOf('id="sh-v2"'));
  assert.ok(html.indexOf('id="sh-v2"') < html.indexOf('id="sh-write"'));
  assert.ok(html.indexOf('id="sh-write"') < html.indexOf('id="sh-expand"'));
  assert.ok(html.indexOf('id="sh-feeling"') < html.indexOf('data-step="genre"'));
  const craftBlock = html.slice(html.indexOf('id="sh-craft"'), html.indexOf('id="sh-v2"'));
  assert.ok(!craftBlock.includes('data-structure='));
  assert.ok(/id="sh-expand"[^>]*hidden/.test(html));
  assert.ok(html.includes('data-structure="verse"'));
  assert.ok(html.includes('data-structure="hook"'));
  assert.ok(html.includes('data-structure="bridge"'));
  assert.ok(html.includes('lib/spark.js'));
  assert.ok(html.indexOf('lib/spark.js') < html.indexOf('song-helper-v2.js'));
  assert.ok(js.includes('sectionFromAnswers'));
  assert.ok(js.includes('applyTransform'));
  assert.ok(js.includes('data-transform'));
  assert.ok(html.includes('id="sh-mode-note"'));
  assert.ok(html.includes('Region is optional'));
  assert.ok(html.includes('id="sh-kinds"'));
  assert.ok(html.includes('id="sh-live"'));
  assert.ok(html.includes('Ask another question'));
  assert.ok(html.includes('Write my own question'));
  assert.ok(html.includes('id="sh-live-skip"'));
  assert.ok(js.includes('No region'));
  assert.ok(html.includes('id="sh-parts"'));
  assert.ok(html.includes('data-structure="bars"'));
  const questionBank = read('lib/song-questions.js');
  const kindSteps = questionBank.slice(questionBank.indexOf('var KIND_STEPS'), questionBank.indexOf('var OWN_IDEA'));
  assert.strictEqual((kindSteps.match(/variant\(/g) || []).length, 64);
  assert.ok(kindSteps.includes('Tell me about the person this love song is for.'));
  assert.ok(!kindSteps.includes('Who is this love song for?'));
  assert.ok(kindSteps.includes('Tell me about a good day with them, before it broke.'));
  assert.ok(kindSteps.includes('Tell me about the person who believed in you first.'));
  assert.ok(kindSteps.includes('Walk me through what they did, step by step.'));
  assert.ok(kindSteps.indexOf('\u2014') === -1);
  assert.ok(!/\bSuno\b/.test(kindSteps));
  assert.ok(html.indexOf('id="sh-idea"') < html.indexOf('id="sh-feeling"'));
  assert.ok(html.indexOf('id="sh-feeling"') < html.indexOf('id="sh-kind"'));
  assert.ok(html.indexOf('id="sh-kind"') < html.indexOf('id="sh-live"'));
  assert.ok(html.indexOf('id="sh-live"') < html.indexOf('id="sh-craft"'));
  assert.ok(html.includes('data-transform="flip"'));
  assert.ok(html.includes('data-transform="funkify"'));
  assert.ok(html.includes('id="sh-transform-lines"'));
  assert.ok(html.includes('id="sh-save-song"'));
  assert.ok(html.indexOf('id="sh-expand"') < html.indexOf('id="sh-save-song"'));
  assert.ok(html.includes('Your lyrics stay on this device'));
  assert.ok(html.includes('login.html?next=/my-lyrics'));
  assert.ok(html.includes('signup.html?next=/my-lyrics'));
  assert.ok(js.includes('PlaigroundLyricsAccount'));
  assert.ok(read('membership.js').includes("path === '/my-lyrics'"));
  assert.ok(html.indexOf('id="sh-expand"') < html.indexOf('data-transform="flip"'));
  assert.ok(js.includes('Flip the angle'));
  assert.ok(js.includes('Trending') && js.includes('Mindset') && js.includes("label: 'News'"));
  assert.ok(js.includes('Use this spark'));
  assert.ok(js.includes('Start writing'));
  assert.ok(js.includes('These questions are optional'));
  assert.ok(js.includes('the more human the draft feels'));
  assert.ok(js.includes('How do you feel about this'));
  assert.ok(js.includes('personal experience'));
  assert.ok(js.includes('spark.topicsFor'));
  assert.ok(js.includes('spark.sparksFor'));
  assert.ok(read('spark.js').includes('Use this spark'));
  assert.ok(read('spark.js').includes('spark.headlinesFor'));
  assert.ok(read('spark.js').includes('Start writing'));
  assert.ok(html.includes('Daily Spark has four tabs'));
  assert.ok(js.includes("textContent = 'Daily Spark'"));
  assert.ok(js.includes('tabNotice'));
  assert.ok(!js.includes("sparkGroup = ''"));
  assert.ok(html.includes('id="sh-muses"'));
  assert.ok(html.includes('>Muses<'));
  assert.ok(js.includes('paintMuses'));
  assert.ok(js.includes('Hopeful angle'));
  assert.ok(js.includes('Protest angle'));
  assert.ok(read('lib/song-flow.js').includes('Someone you love'));
  assert.ok(html.includes('Give me ideas'));
  assert.ok(html.includes('I have my own idea'));
  assert.ok(html.includes('the more human the draft feels'));
  assert.ok(html.includes('id="sh-choice-ideas"'));
  assert.ok(html.includes('id="sh-choice-own"'));
  assert.ok(html.includes('Start from scratch'));
  assert.ok(html.includes('id="sh-page-sections"'));
  assert.ok(html.includes('Add a verse'));
  assert.ok(html.includes('Add an outro'));
  assert.ok(js.includes('Ask me a question'));
  assert.ok(js.includes('Give me a suggestion'));
  assert.ok(js.includes('Use this'));
  assert.ok(js.includes('Rhymify'));
  assert.ok(js.includes('Keep mine'));
  assert.ok(js.includes('AI-assisted'));
  assert.ok(js.includes('Undo'));
  assert.ok(html.includes('Make it song format'));
  assert.ok(html.includes('Accept this structure'));
  assert.ok(html.includes('Keep what I pasted'));
  assert.ok(js.includes('formatSong'));
  assert.ok(js.includes('applySoundLayout'));
  assert.ok(html.includes('Sounds like'));
  assert.ok(html.includes('Influence, not copying'));
  assert.ok(js.includes('applySuggestion'));
  assert.ok(html.includes('I already have my lyrics'));
  assert.ok(html.includes('I already have lyrics or a story'));
  assert.ok(html.includes('id="sh-choice-page"'));
  assert.ok(html.includes('How do you want to start?'));
  assert.ok(js.includes('bootWriteFirst'));
  assert.ok(js.includes('lyricsOpen'));
  assert.ok(js.includes('lastAngle'));
  assert.ok(js.includes('nextGuide'));
  assert.ok(js.includes('sh-choice-page'));
  assert.ok(html.includes('From a real song'));
  assert.ok(html.includes('id="sh-choice-scratch"'));
  assert.ok(html.includes('id="sh-choice-based"'));
  assert.ok(html.includes('Based on a real song'));
  assert.ok(html.includes('Inspired by, not copied. Your song will be fully original.'));
  assert.ok(html.includes('id="sh-based-title"'));
  assert.ok(html.includes('id="sh-based-artist"'));
  assert.ok(js.includes('basedOnSong'));
  assert.ok(js.includes('basedGuide'));
  assert.ok(js.includes('sh-choice-based'));
  assert.ok(!html.slice(html.indexOf('id="sh-start"'), html.indexOf('id="sh-based"')).includes('id="sh-choice-source"'));
  assert.ok(!html.slice(html.indexOf('id="sh-start"'), html.indexOf('id="sh-based"')).includes('id="sh-choice-have"'));
  assert.ok(html.includes('id="sh-source"'));
  assert.ok(html.includes('How you write'));
  assert.ok(html.includes('How it feels'));
  assert.ok(!html.includes('data-group="mood"'));
  assert.ok(!html.includes('How does it feel?'));
  assert.ok(js.includes('setBranch'));
  assert.ok(js.includes('KIND_MOOD'));
  assert.ok(js.includes("heartbreak: 'heartbroken'"));
  assert.ok(js.includes('Song you want to cover'));
  assert.ok(js.includes('Original song'));
  assert.ok(js.includes('HUMBLE. by Kendrick Lamar'));
  assert.ok(js.includes('plaiground.songHelper.fields'));
  assert.ok(js.includes('snapshotFields'));
  assert.ok(js.includes('FAIR_USE_NOTE'));
  assert.ok(html.includes('id="sh-ideas-panel"'));
  assert.ok(html.includes('id="sh-own-panel"'));
  assert.ok(js.includes('setIdeaLane'));
  assert.ok(js.includes('clearOwnIdea'));
  assert.ok(js.includes('clearSparkChoice'));
  assert.ok(js.includes('sparkTopic === topic.label'));
  assert.ok(read('song-helper.js').includes("textContent = 'More'"));
  assert.ok(read('song-helper.js').includes('classList.contains(\'on\')'));
  assert.ok(sparkHtml.includes('the more human the draft feels'));
  assert.ok(!/—/.test(read('lib/spark.js') + read('spark.js')));
  assert.ok(!js.includes("text: ''"));
  assert.ok(read('song-helper.js').includes("var STEPS = ['genre'"));
  assert.ok(!read('song-helper.js').includes("setMode('hook')"));
  assert.ok(read('lib/song-modes.js').includes('sectionFromAnswers'));
  assert.ok(!/—/.test(html.slice(html.indexOf('id="sh-idea"'), html.indexOf('id="sh-expand"'))));
  assert.ok(!nav.includes('/spark'));
  assert.ok(!nav.includes('song-helper'));
  assert.ok(!sparkNav.includes('/spark'));
  assert.ok(!/Grok/.test(html + sparkHtml + js + read('spark.js')));
  const helperBody = html.replace(/<footer[\s\S]*?<\/footer>/gi, '');
  const sparkBody = sparkHtml.replace(/<footer[\s\S]*?<\/footer>/gi, '');
  assert.ok(!helperBody.includes('href="/battle"') && !sparkBody.includes('battle.html'), 'Song Helper and What\'s hot pages keep Battle in the shared footer only');
  assert.ok(index.includes('href="/spark">What\'s hot</a>'));
  assert.ok(index.includes('href="/song-lab">Song Lab</a>'));
  assert.ok(!index.includes('spark.html'));
  assert.ok(coverHtml.includes('Psychedelic') && coverHtml.includes('Comic book'));
  assert.ok(!sparkHtml.includes('noindex'));
  assert.ok(sparkHtml.includes('Sample'));
  assert.ok((vercel.rewrites || []).some(function (row) {
    return row.source === '/spark' && row.destination === '/spark.html';
  }));
  assert.ok((vercel.rewrites || []).some(function (row) {
    return row.source === '/api/slang/refresh' && row.destination === '/api/song-helper?action=slang-refresh';
  }));
  assert.ok(readme.includes('## Plug in your keys'));
  ['XAI_API_KEY', 'XAI_MODEL', 'XAI_IMAGE_MODEL', 'TURNSTILE_SITE_KEY', 'TURNSTILE_SECRET_KEY', 'SONG_HELPER_DAILY_LIMIT', 'SONG_HELPER_DISABLED', 'REDDIT_CLIENT_ID', 'REDDIT_CLIENT_SECRET', 'REDDIT_USER_AGENT', 'REDDIT_CITY_SUBS', 'SPARK_FEEDS'].forEach(function (name) {
    assert.ok(readme.includes(name), name);
  });
  assert.strictEqual(fs.readdirSync(path.join(__dirname, 'api')).filter(function (name) { return name.endsWith('.js'); }).length, 12);
}

function runQuestions() {
  assert.ok(questions.KINDS.some(function (row) { return row.id === 'love' && row.label === 'Love'; }));
  assert.ok(questions.KINDS.some(function (row) { return row.label === 'Grateful / healing'; }));
  assert.ok(questions.KINDS.some(function (row) { return row.label === 'Mindset / cause / news'; }));
  assert.ok(!modes.MODES.some(function (row) { return row.id === 'love' || row.id === 'heartbreak'; }));
  const write = questions.open({ kind: 'love', mode: 'write', mood: 'hyped', topic: '' });
  const funny = questions.open({ kind: 'love', mode: 'funny', mood: 'hyped', topic: '' });
  const sadFunny = questions.open({ kind: 'love', mode: 'funny', mood: 'heartbroken', topic: '' });
  assert.notStrictEqual(questions.view(write).ask, questions.view(funny).ask);
  assert.notStrictEqual(questions.view(funny).ask, questions.view(sadFunny).ask);
  assert.ok(/tell me about the person this love song is for/i.test(questions.view(write).ask));
  const themed = questions.open({ kind: 'love', mode: 'write', topic: 'the late bus' });
  assert.ok(questions.view(themed).ask.indexOf('the late bus') !== -1);
  const swap = questions.open({ kind: 'love', mode: 'write' });
  const first = questions.view(swap).ask;
  questions.askAnother(swap);
  assert.notStrictEqual(questions.view(swap).ask, first);
  assert.strictEqual(questions.view(swap).depth, 0);
  const follow = questions.open({ kind: 'love', mode: 'write' });
  follow.draft = 'Maya';
  questions.askAnother(follow);
  assert.ok(questions.view(follow).ask.indexOf('Maya') !== -1);
  assert.strictEqual(questions.view(follow).depth, 0);
  const skipped = questions.open({ kind: 'heartbreak', mode: 'write' });
  questions.skip(skipped);
  assert.strictEqual(questions.view(skipped).depth, 1);
  const custom = questions.open({ kind: 'hype', mode: 'poem' });
  questions.ownQuestion(custom, 'What color was the room?');
  assert.strictEqual(questions.view(custom).ask, 'What color was the room?');
  const loveBlanks = questions.madlibs('love').map(function (row) { return row.id; }).join(',');
  const hypeBlanks = questions.madlibs('hype').map(function (row) { return row.id; }).join(',');
  const pettyBlanks = questions.madlibs('petty').map(function (row) { return row.id; }).join(',');
  assert.notStrictEqual(loveBlanks, hypeBlanks);
  assert.notStrictEqual(loveBlanks, pettyBlanks);
  assert.ok(questions.PARTS.some(function (row) { return row.id === 'song' && row.label === 'Whole song'; }));
  assert.ok(questions.TOPIC_FOLLOWUPS.some(function (row) { return row.ask === 'How do you feel about this?'; }));
  const packed = modes.buildSample({
    mode: 'madlibs',
    kind: 'love',
    mood: 'in love',
    live: [
      { id: 'call', text: 'honey' },
      { id: 'place', text: 'the kitchen at 2am' },
      { id: 'object', text: 'a chipped mug' },
    ],
    craft: { rabbit: true },
  });
  assert.strictEqual(packed.ok, true);
  const packedText = modes.allLines(packed.draft).map(function (row) { return row.text; }).join('\n');
  assert.ok(packedText.indexOf('honey') !== -1);
  assert.ok(packedText.indexOf('a chipped mug') !== -1);
}

async function runTrendFeed() {
  const previousFetch = global.fetch;
  const previousKey = process.env.YOUTUBE_API_KEY;
  const previousFeeds = process.env.SPARK_FEEDS;
  delete process.env.YOUTUBE_API_KEY;
  delete process.env.SPARK_FEEDS;
  sparkFeed.clearCache();
  const google = '<rss><channel><item><title>Library hours</title><ht:news_item_title>City extends hours</ht:news_item_title></item><item><title>A quiet name</title><ht:news_item_title>Singer dies at 73</ht:news_item_title></item><item><title>OnlyFans rumor</title></item></channel></rss>';
  const apple = JSON.stringify({ feed: { results: [{ name: 'Window Seat', artistName: 'A Real Singer' }, { name: 'Nude Beach', artistName: 'Nope' }] } });
  let calls = 0;
  let trendFetches = 0;
  global.fetch = function (url) {
    calls += 1;
    const href = String(url);
    if (href.indexOf('trends.google.com') !== -1) {
      trendFetches += 1;
      return Promise.resolve({ ok: true, text: async function () { return google; } });
    }
    if (href.indexOf('apple.com') !== -1) return Promise.resolve({ ok: true, text: async function () { return apple; } });
    return Promise.reject(new Error('unexpected ' + href));
  };
  const live = await sparkFeed.load();
  assert.strictEqual(live.failed, false);
  assert.ok(live.asOf);
  assert.ok(/^As of /.test(live.notice));
  assert.ok(/Google Trends/.test(live.notice));
  assert.ok(/Apple Music/.test(live.notice));
  const titles = live.items.map(function (item) { return item.title; });
  assert.ok(titles.indexOf('Library hours') !== -1);
  assert.ok(titles.some(function (title) { return title.indexOf('Window Seat') !== -1; }));
  assert.ok(!titles.some(function (title) { return /dies|OnlyFans|Nude/i.test(title); }));
  assert.ok(live.items.every(function (item) { return item.lane === 'trending' && item.sample === false; }));
  const packed = sparkFeed.publicPack(live);
  assert.strictEqual(packed.demo, false);
  assert.ok(packed.items.some(function (item) { return item.topic === 'Climate and environment'; }));
  assert.ok(packed.items.some(function (item) { return item.topic === 'Growth'; }));
  assert.ok(!packed.items.some(function (item) { return item.topic === 'The group chat' || item.topic === 'Shop hours' || item.topic === 'Phone down'; }));
  assert.strictEqual(packed.newsNotice, 'News is refreshing, check back soon');
  const trendAfter = trendFetches;
  const again = await sparkFeed.load();
  assert.strictEqual(trendFetches, trendAfter);
  assert.strictEqual(again.items[0].title, live.items[0].title);

  sparkFeed.clearCache();
  const newsXml = '<rss><channel><item><title>Library hours</title></item><item><title>City park adds evening hours - NPR</title><description>The council voted.</description></item><item><title>A shooting downtown - Desk</title></item><item><title>OnlyFans rumor - Desk</title></item></channel></rss>';
  global.fetch = function (url) {
    const href = String(url);
    if (href.indexOf('trends.google.com') !== -1) return Promise.resolve({ ok: true, text: async function () { return google; } });
    if (href.indexOf('apple.com') !== -1) return Promise.resolve({ ok: true, text: async function () { return apple; } });
    if (href.indexOf('news.google.com') !== -1) return Promise.resolve({ ok: true, text: async function () { return newsXml; } });
    return Promise.reject(new Error('unexpected ' + href));
  };
  const withNews = await sparkFeed.load();
  assert.ok(withNews.newsItems.some(function (item) { return item.title.indexOf('City park') !== -1; }));
  assert.ok(!withNews.newsItems.some(function (item) { return /shooting|OnlyFans|Library hours/i.test(item.title); }));
  assert.ok(/^As of /.test(withNews.newsNotice));
  assert.ok(/Google News/.test(withNews.newsNotice));
  assert.ok(withNews.newsItems.every(function (item) {
    return item.lane === 'news-world' && item.topic === 'Top stories' && /own day/.test(item.flip);
  }));
  assert.ok(!/shocking|horrific|breaking/i.test(JSON.stringify(withNews.newsItems)));
  const both = sparkFeed.publicPack(withNews);
  const seen = {};
  both.items.forEach(function (item) {
    const key = item.title.toLowerCase();
    const lane = item.lane.indexOf('news') === 0 ? 'news' : item.lane;
    if (!seen[key]) seen[key] = lane;
    else assert.strictEqual(seen[key], lane, key);
  });
  assert.ok(both.items.some(function (item) { return item.topic === 'Top stories'; }));
  assert.ok(both.items.some(function (item) { return item.topic === 'Confidence'; }));

  sparkFeed.clearCache();
  process.env.YOUTUBE_API_KEY = 'test-key-not-real';
  global.fetch = function (url) {
    const href = String(url);
    if (href.indexOf('googleapis.com') === -1) return Promise.resolve({ ok: false, text: async function () { return ''; } });
    assert.ok(href.indexOf('videoCategoryId=10') !== -1);
    assert.ok(href.indexOf('test-key-not-real') !== -1);
    return Promise.resolve({
      ok: true,
      text: async function () { return JSON.stringify({ items: [{ snippet: { title: 'A real video', channelTitle: 'A channel' } }] }); },
    });
  };
  const video = await sparkFeed.load();
  assert.strictEqual(video.failed, false);
  assert.ok(video.items.some(function (item) { return item.topic === 'Music videos' && item.title.indexOf('A real video') !== -1; }));
  assert.ok(video.items.every(function (item) { return String(item.sourceUrl).indexOf('test-key-not-real') === -1; }));

  sparkFeed.clearCache();
  delete process.env.YOUTUBE_API_KEY;
  global.fetch = function () { return Promise.reject(new Error('down')); };
  const failed = await sparkFeed.load();
  assert.strictEqual(failed.failed, true);
  const empty = sparkFeed.publicPack(failed);
  assert.strictEqual(empty.demo, true);
  assert.strictEqual(empty.notice, 'Trending is refreshing, check back soon');
  assert.strictEqual(empty.daily, null);
  assert.ok(!empty.items.some(function (item) { return item.lane === 'trending' || item.lane.indexOf('news') === 0; }));
  assert.strictEqual(empty.newsNotice, 'News is refreshing, check back soon');
  assert.ok(empty.items.some(function (item) { return item.topic === 'Healing'; }));

  sparkFeed.clearCache();
  global.fetch = previousFetch;
  if (previousKey == null) delete process.env.YOUTUBE_API_KEY;
  else process.env.YOUTUBE_API_KEY = previousKey;
  if (previousFeeds == null) delete process.env.SPARK_FEEDS;
  else process.env.SPARK_FEEDS = previousFeeds;
}

function runReggae() {
  const ids = modes.MODES.map(function (mode) { return mode.id; });
  assert.strictEqual(ids[ids.indexOf('write') + 1], 'reggae', 'Reggae sits next to Write');
  const reggae = modes.modeById('reggae');
  assert.strictEqual(reggae.label, 'Reggae');
  assert.strictEqual(reggae.lane, 'create');
  assert.ok(!reggae.transform);
  const laneIds = modes.REGGAE_LANES.map(function (row) { return row.id; });
  assert.deepStrictEqual(laneIds, ['cali', 'roots', 'lovers', 'dancehall', 'dub']);
  assert.strictEqual(modes.REGGAE_LANES[0].label, 'California (Cali), featured');
  const blob = modes.REGGAE_LANES.map(function (row) {
    return [row.label, row.coaching, row.hookPrompt, row.versePrompt, row.rhythm, row.slang].join(' ');
  }).join('\n') + '\n' + modes.REGGAE_RESPECT;
  assert.ok(/one-drop/i.test(blob));
  assert.ok(/offbeat skank/i.test(blob));
  assert.ok(/beach/i.test(modes.reggaeGuide('cali').coaching));
  assert.ok(/backyard/i.test(modes.reggaeGuide('cali').coaching));
  assert.ok(/surf/i.test(modes.reggaeGuide('cali').versePrompt));
  assert.ok(/skate/i.test(modes.reggaeGuide('cali').versePrompt));
  assert.ok(/own voice/i.test(modes.reggaeGuide('cali').coaching));
  assert.ok(/rock and pop/i.test(modes.reggaeGuide('cali').coaching));
  assert.ok(/do not fake patois/i.test(blob));
  assert.ok(/Jamaican reggae is the root/i.test(blob));
  assert.ok(!/—|–/.test(blob));
  assert.ok(!/Suno|ToneGrid/i.test(blob));
  ['Bob Marley', 'Peter Tosh', 'Jimmy Cliff', 'Sublime', 'Rebelution', 'Stick Figure', 'Toots', 'Dennis Brown', 'Buju', 'Vybz'].forEach(function (name) {
    assert.ok(blob.indexOf(name) === -1, name);
  });
  const sample = modes.buildSample(concrete({
    mode: 'reggae',
    reggae: 'cali',
    place: 'the patio',
    object: 'a skateboard',
    quote: 'we can stay out here',
  }));
  assert.strictEqual(sample.ok, true);
  const text = modes.allLines(sample.draft).map(function (row) { return row.text; }).join('\n');
  assert.ok(text.indexOf('we can stay out here') !== -1);
  assert.ok(text.indexOf('a skateboard') !== -1);
  assert.ok(sample.draft.notes.join(' ').indexOf('California (Cali), featured') !== -1);
  assert.ok(sample.draft.notes.join(' ').indexOf('Hook prompt.') !== -1);
  const roots = modes.normalizeInput({ mode: 'reggae', reggae: 'nope', place: 'a', object: 'b', quote: 'c' });
  assert.strictEqual(roots.reggae, 'roots');
  const prompt = modes.systemPrompt(modes.normalizeInput({
    mode: 'reggae',
    reggae: 'cali',
    place: 'the beach',
    object: 'a board',
    quote: 'stay',
  }));
  assert.ok(/fake patois/i.test(prompt));
  assert.ok(/California \(Cali\), featured/.test(prompt));
  assert.ok(!/Suno|ToneGrid/i.test(prompt));
  const html = read('song-helper.html');
  assert.ok(html.includes('Write, Reggae, Cumbia, Funny'));
  assert.ok(html.includes('lib/song-modes.js?v=20261210beat'));
  assert.ok(html.includes('lib/hook-warmup.js?v=20261121warm'));
  assert.ok(html.includes('song-helper-v2.js?v=20261210beat'));
  assert.ok(html.includes('song-helper.css?v=20261210beat'));
  assert.ok(html.includes('lib/song-pass.js?v=20261015answers'));
  assert.ok(read('song-helper-v2.js').includes('Say what happened before you name the song.'));
  assert.ok(read('song-helper-v2.js').includes('mountAnswerList'));
  assert.ok(read('lib/song-pass.js').includes('is-clamped'));
  assert.ok(html.includes('id="sh-feelings"'));
  assert.ok(read('song-helper-v2.js').includes('paintReggaeGuide'));
  assert.ok(read('song-helper-v2.js').includes('paintRiddimRoad'));
  assert.ok(read('song-helper-v2.js').includes('paintFeelings'));
  assert.ok(read('song-helper-v2.js').includes('Write the reggae draft'));
  assert.ok(read('song-helper-v2.js').includes('Save voice memo'));
  assert.ok(read('song-helper-v2.js').includes('vault-save'));
  assert.ok(read('song-helper-v2.js').includes('Plai says:'));
  const stopIds = modes.RIDDIM_STOPS.map(function (row) { return row.id; });
  assert.deepStrictEqual(stopIds, ['riddim', 'listen', 'hook', 'verse-1', 'swap', 'verse-2', 'bridge', 'done', 'angle', 'dub']);
  assert.strictEqual(stopIds.indexOf('swap'), stopIds.indexOf('verse-1') + 1);
  assert.strictEqual(modes.riddimStop('swap').label, 'Swap the beat');
  assert.strictEqual(modes.riddimStop('listen').prompt, 'Listen for about 20 seconds. Then hum or la la a melody before you write any words.');
  assert.ok(/Idea Vault/.test(modes.riddimStop('listen').memo));
  assert.strictEqual(modes.riddimStop('hook').prompt, 'Fit words to that melody.');
  assert.strictEqual(modes.riddimStop('angle').label, 'Same beat, your angle');
  assert.strictEqual(modes.riddimStop('dub').label, 'Dub it');
  assert.ok(/stripped-down drums-and-bass/.test(modes.riddimStop('dub').prompt));
  assert.ok(/echo/.test(modes.riddimStop('dub').prompt));
  assert.ok(modes.RIDDIM_DUB_IDEAS.some(function (line) { return /drop/i.test(line); }));
  const feelingLabels = modes.FEELINGS.map(function (row) { return row.label; });
  assert.strictEqual(modes.FEELINGS.length, 33);
  ['Admiration', 'Adoration', 'Aesthetic appreciation', 'Amusement', 'Anger', 'Anxiety', 'Awe', 'Awkwardness', 'Boredom', 'Calmness', 'Confusion', 'Craving', 'Disgust', 'Empathic pain', 'Entrancement', 'Excitement', 'Fear', 'Horror', 'Interest', 'Joy', 'Nostalgia', 'Relief', 'Romance', 'Sadness', 'Satisfaction', 'Sexual desire', 'Surprise', 'Pride', 'Triumph', 'Guilt', 'Envy', 'Disappointment', 'Sympathy'].forEach(function (label) {
    assert.ok(feelingLabels.indexOf(label) !== -1, label);
  });
  const roadCopy = modes.RIDDIM_STOPS.map(function (row) {
    return [row.label, row.prompt, row.memo || ''].join(' ');
  }).join('\n') + '\n' + modes.RIDDIM_DUB_IDEAS.join('\n') + '\n' + feelingLabels.join('\n');
  assert.ok(!/—|–/.test(roadCopy));
  assert.ok(!/Suno|ToneGrid/i.test(roadCopy));
  ['Bob Marley', 'Peter Tosh', 'Jimmy Cliff', 'Sublime', 'Rebelution', 'Stick Figure', 'Toots', 'Dennis Brown', 'Buju', 'Vybz'].forEach(function (name) {
    assert.ok(roadCopy.indexOf(name) === -1, name);
  });
  const withRoad = modes.buildSample(concrete({
    mode: 'reggae',
    reggae: 'cali',
    place: 'the patio',
    object: 'a skateboard',
    quote: 'we can stay out here',
    feelings: ['joy', 'pride'],
    riddimHook: 'Stay on the patio line',
    riddimVerse1: 'The board is by the door',
    riddimVerse2: 'Late light on the lot',
    riddimBridge: 'We turn back slow',
    riddimAngle: 'Same groove, a quieter story',
    riddimDub: 'Echo the last word',
  }));
  assert.strictEqual(withRoad.ok, true);
  const roadText = modes.allLines(withRoad.draft).map(function (row) { return row.text; }).join('\n');
  assert.ok(roadText.indexOf('Stay on the patio line') !== -1);
  assert.ok(roadText.indexOf('The board is by the door') !== -1);
  const roadNotes = withRoad.draft.notes.join(' ');
  assert.ok(roadNotes.indexOf('Feelings. Joy, Pride.') !== -1);
  assert.ok(roadNotes.indexOf('Same beat, your angle.') !== -1);
  assert.ok(roadNotes.indexOf('Dub it.') !== -1);
  assert.deepStrictEqual(modes.feelingList(['nope', 'joy', 'pride', 'guilt']), ['joy', 'pride']);
}

function runCumbia() {
  const ids = modes.MODES.map(function (mode) { return mode.id; });
  assert.strictEqual(ids[ids.indexOf('reggae') + 1], 'cumbia', 'Cumbia sits next to Reggae');
  const cumbia = modes.modeById('cumbia');
  assert.strictEqual(cumbia.label, 'Cumbia');
  assert.strictEqual(cumbia.lane, 'create');
  assert.ok(!cumbia.transform);
  const stopIds = modes.CUMBIA_STOPS.map(function (row) { return row.id; });
  assert.deepStrictEqual(stopIds, ['hook', 'verse-1', 'swap', 'sleep', 'verse-2', 'bridge', 'done']);
  assert.strictEqual(stopIds.indexOf('swap'), stopIds.indexOf('verse-1') + 1);
  assert.strictEqual(modes.cumbiaStop('swap').label, 'Swap the beat');
  assert.strictEqual(modes.cumbiaStop('hook').label, 'Hook');
  assert.ok(/Clap on 2 and 4/.test(modes.cumbiaStop('hook').prompt));
  assert.ok(/accent on 2 and 4/.test(modes.cumbiaStop('hook').prompt));
  assert.strictEqual(modes.cumbiaStop('verse-1').label, 'Verse 1');
  assert.ok(/Name the moment/.test(modes.cumbiaStop('verse-1').prompt));
  assert.strictEqual(modes.cumbiaStop('sleep').label, 'Sleep on it');
  assert.ok(/Idea Vault/.test(modes.cumbiaStop('sleep').prompt));
  assert.ok(/Come back tomorrow/.test(modes.cumbiaStop('sleep').prompt));
  assert.ok(/does not set a reminder/.test(modes.cumbiaStop('sleep').prompt));
  assert.strictEqual(modes.cumbiaStop('bridge').optional, true);
  assert.strictEqual(modes.cumbiaStop('done').label, 'Done');
  const momentLabels = modes.CUMBIA_MOMENTS.map(function (row) { return row.label; });
  assert.ok(momentLabels.indexOf('First dance') !== -1);
  assert.ok(momentLabels.indexOf('First time you saw them') !== -1);
  assert.strictEqual(modes.cumbiaMomentById('dance').label, 'First dance');
  const roadCopy = modes.CUMBIA_STOPS.map(function (row) {
    return [row.label, row.prompt].join(' ');
  }).join('\n') + '\n' + momentLabels.join('\n') + '\n' + modes.CUMBIA_RESPECT + '\n' + cumbia.blurb;
  assert.ok(!/—|–/.test(roadCopy));
  assert.ok(!/Suno|ToneGrid/i.test(roadCopy));
  assert.ok(/You and Plai/.test(roadCopy));
  assert.ok(/Plai plais/.test(cumbia.blurb));
  const bare = modes.normalizeInput({
    mode: 'cumbia',
    cumbiaHook: 'Stay for one more',
    cumbiaMoment: 'First dance',
    craft: { rabbit: true },
  });
  assert.strictEqual(modes.concreteError(bare), '');
  assert.strictEqual(bare.cumbiaHook, 'Stay for one more');
  assert.strictEqual(bare.cumbiaSlept, false);
  const empty = modes.concreteError(modes.normalizeInput({ mode: 'cumbia', craft: { rabbit: true } }));
  assert.ok(empty);
  const sample = modes.buildSample(concrete({
    mode: 'cumbia',
    cumbiaHook: 'Stay for one more',
    cumbiaVerse1: 'You were by the door in a white shirt',
    cumbiaVerse2: 'The tile was still warm',
    cumbiaMoment: 'First dance',
    cumbiaSlept: true,
  }));
  assert.strictEqual(sample.ok, true);
  const text = modes.allLines(sample.draft).map(function (row) { return row.text; }).join('\n');
  assert.ok(text.indexOf('Stay for one more') !== -1);
  assert.ok(text.indexOf('You were by the door in a white shirt') !== -1);
  assert.ok(text.indexOf('The tile was still warm') !== -1);
  const notes = sample.draft.notes.join(' ');
  assert.ok(notes.indexOf('Moment. First dance.') !== -1);
  assert.ok(notes.indexOf('Sleep on it.') !== -1);
  assert.ok(notes.indexOf('beats 2 and 4') !== -1);
  assert.ok(!/—|–/.test(notes));
  assert.ok(!/Suno|ToneGrid/i.test(notes));
  const prompt = modes.systemPrompt(bare);
  assert.ok(/beats 2 and 4/.test(prompt));
  assert.ok(/Do not put on an accent/.test(prompt));
  assert.ok(/First dance/.test(prompt));
  assert.ok(!/Suno|ToneGrid/i.test(prompt));
  assert.ok(!/—|–/.test(prompt));
  const page = read('song-helper-v2.js');
  assert.ok(page.includes('paintCumbiaRoad'));
  assert.ok(page.includes('Clap on 2 and 4') || page.includes('cumbiaStop'));
  assert.ok(page.includes('Plai the beat'));
  assert.ok(page.includes('AudioContext'));
  assert.ok(page.includes('Save to Idea Vault'));
  assert.ok(page.includes('vault-save'));
  assert.ok(page.includes('Come back tomorrow and write verse 2.'));
  assert.ok(page.includes('This page does not set a reminder.') || read('lib/song-modes.js').includes('This page does not set a reminder.'));
  assert.ok(!/Remind me/.test(page));
  assert.ok(!/—|–/.test(page.slice(page.indexOf('function markCumbiaBeat'))));
  assert.ok(read('song-flow-page.js').includes("id: 'cumbia'"));
  assert.ok(read('lib/song-packs.js').includes("id: 'cumbia'"));
  const kept = modes.draftFromModel(JSON.stringify({
    title: 'Cumbia',
    sections: [{ label: 'Verse 1', lines: ['A different picture'] }],
  }), modes.normalizeInput({
    mode: 'cumbia',
    cumbiaHook: 'Stay for one more',
    cumbiaVerse1: 'You were by the door in a white shirt',
    place: 'the kitchen',
    object: 'a napkin',
    quote: 'stay',
  }));
  const keptText = modes.allLines(kept).map(function (row) { return row.text; }).join('\n');
  assert.ok(keptText.indexOf('Stay for one more') !== -1);
  assert.ok(keptText.indexOf('You were by the door in a white shirt') !== -1);
}

function runExperience() {
  const html = read('song-helper.html');
  const page = read('song-flow-page.js');
  const v2 = read('song-helper-v2.js');
  const css = read('song-helper.css');
  assert.ok(html.includes('id="sh-x-road"'), 'song road stays on the page');
  assert.ok(html.includes('>Mood<') && html.includes('>Done<'), 'road stops stay labeled');
  assert.ok(html.indexOf('data-stop="recipe"') !== -1 && html.indexOf('data-stop="recipe"') < html.indexOf('data-stop="hook"'), 'recipe sits before the hook');
  assert.ok(html.indexOf('data-stop="verse-1"') < html.indexOf('data-stop="swap"') && html.indexOf('data-stop="swap"') < html.indexOf('data-stop="verse-2"'), 'swap the beat sits after verse 1');
  assert.ok(html.includes('>Swap the beat<'), 'swap the beat is on the road');
  assert.ok(html.includes('id="sh-recipe"') && html.includes('>Recipe<'), 'recipe step is on the page');
  assert.ok(v2.includes("What's your recipe?"), 'plai asks for the recipe');
  assert.ok(html.includes('id="sh-recipe-lead"') && html.includes('id="sh-recipe-flavor"'), 'both recipe blanks are on the page');
  assert.ok(html.includes('id="sh-recipe-skip"') && html.includes('>Skip<'), 'recipe can be skipped');
  assert.ok(html.includes('placeholder="cumbia"') && html.includes('placeholder="trap"'), 'the example mix is the placeholder');
  const flow = require('./lib/song-flow');
  const hookTip = flow.blendRecipeTip('hook', 'Cumbia', 'trap', 'One exact moment.', 'trap hi-hats and 808s');
  assert.ok(hookTip.indexOf('Cumbia but with touches of trap') === 0, hookTip);
  assert.ok(hookTip.indexOf('One exact moment.') !== -1);
  assert.ok(hookTip.indexOf('A touch of trap: trap hi-hats and 808s.') !== -1);
  assert.ok(flow.blendRecipeTip('verse-1', 'Cumbia', 'trap', 'Name the moment.', '808s').indexOf('Verse 1 holds one picture') !== -1);
  assert.ok(flow.blendRecipeTip('verse-2', 'Cumbia', 'trap', 'A new picture.', '808s').indexOf('Verse 2 is a new picture') !== -1);
  assert.ok(flow.blendRecipeTip('bridge', 'Cumbia', 'trap', 'The turn.', '808s').indexOf('The bridge is the turn') !== -1);
  assert.strictEqual(flow.blendRecipeTip('hook', '', 'trap', '', ''), '');
  assert.ok(!/—|–/.test(hookTip));
  assert.ok(!/\bSuno\b/.test(hookTip));
  assert.ok(v2.includes('recipeTip') && v2.includes('finishRecipe'), 'the road saves and uses the recipe');
  assert.ok(v2.includes('Swap the beat') && v2.includes('Keep this beat') && v2.includes('renderBeatPanel'), 'every road can swap the beat after verse 1');
  assert.ok(v2.includes("setRiddimStop('swap')") && v2.includes("setCumbiaStop('swap')"), 'reggae and cumbia roads open the swap step');
  var beatCopy = 'Swap the beat. Keep this beat. If the words went somewhere new, pick a beat that fits what you sang. Beat from here:';
  assert.ok(v2.includes('If the words went somewhere new, pick a beat that fits what you sang.'));
  assert.ok(!/—|–/.test(beatCopy));
  assert.ok(!/Suno|ToneGrid|TooLost/i.test(beatCopy));
  assert.ok(html.includes('id="sh-mood-next"'), 'mood scene has a next button');
  assert.ok(page.includes("next.textContent = 'Next scene'"), 'interview moves by scene');
  assert.ok(page.includes('SongHelperExperience'), 'talk scenes still call the host');
  assert.ok(v2.includes("enabled('WORD_TILES_ENABLED')"), 'word tiles stay behind their own flag');
  assert.ok(read('lib/features.js').includes('WORD_TILES_ENABLED: false'), 'word tiles are off');
  assert.ok(!v2.includes('Word tiles'), 'song parts have no Word tiles toggle');
  assert.ok(!v2.includes('Tap a word to set it on the line.'), 'the tile instruction is gone');
  assert.ok(!v2.includes('Tell the story, then tap a word onto this line.'), 'the empty tile note is gone');
  assert.ok(v2.includes('usefulTileWords'), 'tiles keep useful words only');
  assert.ok(v2.includes('Send it to release') && v2.includes('Write another') && v2.includes('Replay'), 'reveal actions stay');
  assert.ok(v2.includes('Your draft is ready.'), 'reveal line stays');
  assert.ok(css.includes('prefers-reduced-motion: reduce'), 'motion yields when asked');
  assert.ok(html.includes('href="/battle-bot"'), 'Battle the Bot link stays');
  const fresh = [
    'Ask it in your own words.',
    'Your draft is ready.',
    'Pick a feeling, then the next scene opens.',
  ].join(' ');
  assert.ok(!/—|–/.test(fresh), 'new scene copy has no dash');
  assert.ok(!/Suno|ToneGrid/i.test(fresh), 'new scene copy does not name tools');
  const made = versions.make('We never sell plays tonight');
  assert.strictEqual(made.ok, true);
  assert.deepStrictEqual(made.words, ['never', 'sell', 'plays']);
  assert.strictEqual(made.echo, 'never, never... never\nsell, sell... sell\nplays, plays... plays');
  assert.ok(made.prompt.indexOf('reggae dub') !== -1);
  assert.ok(made.prompt.indexOf('The singing is mostly gone.') !== -1);
  assert.ok(made.copy.indexOf('Echo lines\n' + made.echo) === 0);
  assert.strictEqual(versions.echoWord('Stay'), 'Stay, Stay... Stay');
  assert.deepStrictEqual(versions.hookWords("don't stop now"), ["don't", 'stop', 'now']);
  const one = versions.make('Home');
  assert.strictEqual(one.echo, 'Home, Home... Home');
  const empty = versions.make('   ');
  assert.strictEqual(empty.ok, false);
  assert.ok(empty.message.indexOf('Write a hook first.') === 0);
  const versionCopy = made.copy + '\n' + empty.message;
  assert.ok(!/—|–/.test(versionCopy));
  assert.ok(!/Suno|ToneGrid|TooLost|DistroKid/i.test(versionCopy));
  assert.ok(v2.includes('Make the version'));
  assert.ok(v2.includes('mountVersionCard'));
  assert.ok(html.includes('lib/version-maker.js'));
  assert.ok(read('song-helper.css').includes('.sh-version-make'));
}

async function run() {
  runModes();
  runQuestions();
  runSlang();
  runSpark();
  await runApi();
  await runTrendFeed();
  runPages();
  runReggae();
  runCumbia();
  runExperience();
  console.log('song-helper-v2.test.js ok');
}

run().catch(function (err) {
  console.error(err);
  process.exit(1);
});
