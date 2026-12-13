import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TypingTest } from '../js/engine.js';
import { generateWords, COMMON_WORDS, PERIBAHASA } from '../js/words.js';

function fakeClock() {
  let t = 0;
  const clock = () => t;
  clock.advance = ms => { t += ms; };
  return clock;
}

function typeWord(test, clock, word, msPerKey = 100) {
  for (let i = 1; i <= word.length; i++) {
    test.setCurrent(word.slice(0, i));
    clock.advance(msPerKey);
  }
}

test('perfect run in word mode ends on the last correct letter', () => {
  const clock = fakeClock();
  const t = new TypingTest(['saya', 'makan', 'nasi'], { clock });
  typeWord(t, clock, 'saya'); t.space();
  typeWord(t, clock, 'makan'); t.space();
  assert.equal(t.finished, false);
  t.setCurrent('n'); t.setCurrent('na'); t.setCurrent('nas');
  clock.advance(100);
  t.setCurrent('nasi');
  assert.equal(t.finished, true);
  const s = t.stats();
  assert.equal(s.accuracy, 100);
  assert.deepEqual(s.chars, { correct: 13, incorrect: 0, extra: 0, missed: 0 });
  // 4 + 1 + 5 + 1 + 4 = 15 correct chars
  assert.equal(t.correctChars(), 15);
});

test('wpm uses five characters per word', () => {
  const clock = fakeClock();
  const t = new TypingTest(['abcd', 'abcd'], { clock });
  t.setCurrent('a');            // starts the clock at 0
  t.setCurrent('ab'); t.setCurrent('abc'); t.setCurrent('abcd'); t.space();
  t.setCurrent('a'); t.setCurrent('ab'); t.setCurrent('abc');
  clock.advance(6000);
  t.setCurrent('abcd');         // 4 + space + 4 = 9 chars in 6 s
  assert.equal(Math.round(t.stats().wpm), 18);
});

test('mistakes lower accuracy and show in the breakdown', () => {
  const clock = fakeClock();
  const t = new TypingTest(['kopi', 'teh'], { clock });
  t.setCurrent('k'); t.setCurrent('ko'); t.setCurrent('kop'); t.setCurrent('kopu'); t.setCurrent('kopuu');
  t.space();
  t.setCurrent('t'); t.setCurrent('te'); t.setCurrent('teh');
  const s = t.stats();
  assert.deepEqual(s.chars, { correct: 6, incorrect: 1, extra: 1, missed: 0 });
  // 9 keys: 8 letters + 1 space; wrong: 'u', 'u', and the space after a wrong word
  assert.equal(Math.round(s.accuracy), Math.round((6 / 9) * 100));
});

test('backspace goes back only into a word with a mistake', () => {
  const t = new TypingTest(['satu', 'dua', 'tiga'], { clock: fakeClock() });
  t.setCurrent('satu'); t.space();
  assert.equal(t.back(), null, 'correct word stays locked');
  t.setCurrent('dia'); t.space();
  assert.equal(t.back(), 'dia');
  assert.equal(t.index, 1);
  t.setCurrent(''); t.setCurrent('d'); t.setCurrent('du'); t.setCurrent('dua');
  t.space();
  assert.equal(t.index, 2);
});

test('space on an empty word does nothing', () => {
  const t = new TypingTest(['a', 'b'], { clock: fakeClock() });
  assert.equal(t.space(), false);
  assert.equal(t.started, false);
});

test('time mode keeps going past the word list and stops when told', () => {
  const clock = fakeClock();
  const t = new TypingTest(['ya', 'ya'], { mode: 'time', seconds: 15, clock });
  typeWord(t, clock, 'ya'); t.space();
  typeWord(t, clock, 'ya');
  assert.equal(t.finished, false, 'last word does not end a timed test');
  t.addWords(['ya']);
  t.space();
  assert.equal(t.index, 2);
  t.finish(t.startedAt + 15000);
  assert.equal(t.elapsed(), 15);
  assert.equal(t.stats().perSecond.length, 15);
});

test('missed letters count only for words that were left', () => {
  const t = new TypingTest(['pagi', 'siang'], { mode: 'time', clock: fakeClock() });
  t.setCurrent('pa'); t.space();
  t.setCurrent('si');
  assert.deepEqual(t.charBreakdown(), { correct: 4, incorrect: 0, extra: 0, missed: 2 });
});

test('word generator', () => {
  const plain = generateWords(200, { rng: mulberry(1) });
  assert.equal(plain.length, 200);
  assert.ok(plain.every(w => COMMON_WORDS.includes(w)));
  for (let i = 1; i < plain.length; i++) assert.notEqual(plain[i], plain[i - 1]);
  const punct = generateWords(200, { punctuation: true, rng: mulberry(2) });
  assert.match(punct[0], /^[A-Z]/);
  assert.ok(punct.some(w => /[.?!]$/.test(w)));
  const nums = generateWords(400, { numbers: true, rng: mulberry(3) });
  assert.ok(nums.some(w => /^\d+$/.test(w)));
  assert.equal(new Set(COMMON_WORDS).size, COMMON_WORDS.length);
  assert.ok(PERIBAHASA.every(([a, b]) => a.endsWith('.') && b.length > 0));
});

function mulberry(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
