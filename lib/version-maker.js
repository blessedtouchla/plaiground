'use strict';

/*
 * Builds a second-track version from three words in the hook.
 * Front end only. No names of outside music tools.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.VersionMaker = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  var SKIP = {
    a: 1, an: 1, the: 1, and: 1, or: 1, but: 1, to: 1, of: 1, in: 1, on: 1,
    for: 1, my: 1, your: 1, we: 1, i: 1, you: 1, it: 1, is: 1, at: 1, be: 1,
    as: 1, so: 1, if: 1, our: 1, me: 1, do: 1
  };

  function tokens(text) {
    return String(text || '').match(/[A-Za-z0-9]+(?:'[A-Za-z0-9]+)*/g) || [];
  }

  function hookWords(text) {
    var raw = tokens(text);
    var content = raw.filter(function (word) {
      return word.length > 1 && !SKIP[word.toLowerCase()];
    });
    var pool = content.length ? content : raw.filter(function (word) { return word.length > 1; });
    if (!pool.length) pool = raw;
    return pool.slice(0, 3);
  }

  function echoWord(word) {
    return word + ', ' + word + '... ' + word;
  }

  function make(hook) {
    var words = hookWords(hook);
    if (!words.length) {
      return {
        ok: false,
        words: [],
        echo: '',
        prompt: '',
        copy: '',
        message: 'Write a hook first. This uses three words from it.'
      };
    }
    var echo = words.map(echoWord).join('\n');
    var prompt = [
      'Second track. A reggae dub version of this song.',
      'The singing is mostly gone. Only small pieces of the hook stay, and they echo.',
      'Heavy echo and a long reverb. Bass and drums sit up front. The rest of the music sits back.',
      'Keep only these pieces of the hook:',
      echo
    ].join('\n');
    return {
      ok: true,
      words: words,
      echo: echo,
      prompt: prompt,
      copy: 'Echo lines\n' + echo + '\n\n' + prompt,
      message: ''
    };
  }

  return { hookWords: hookWords, echoWord: echoWord, make: make };
});
