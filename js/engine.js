// Typing test logic. Nothing in here touches the DOM, so it runs under node --test.

export class TypingTest {
  constructor(words, { mode = 'words', seconds = 30, clock = () => performance.now() } = {}) {
    this.words = words.slice();
    this.typed = [''];
    this.index = 0;
    this.mode = mode;          // 'time' or 'words' (quotes count as words)
    this.seconds = seconds;
    this.clock = clock;
    this.keys = [];            // one entry per keystroke: { t: ms since start, ok }
    this.samples = [];         // one entry per second: { s, wpm }
    this.startedAt = null;
    this.endedAt = null;
  }

  get started() { return this.startedAt !== null; }
  get finished() { return this.endedAt !== null; }
  get current() { return this.typed[this.index]; }
  get target() { return this.words[this.index]; }

  start() {
    if (this.startedAt === null) this.startedAt = this.clock();
  }

  // `value` is what sits in the input for the current word, without spaces.
  setCurrent(value) {
    if (this.finished) return;
    const prev = this.current;
    if (value === prev) return;
    this.start();
    if (value.startsWith(prev)) {
      for (let i = prev.length; i < value.length; i++) this.record(value[i] === this.target[i]);
    }
    this.typed[this.index] = value;
    // In word and quote mode the last word ends the test as soon as it is right.
    if (this.mode !== 'time' && this.index === this.words.length - 1 && value === this.target) this.finish();
  }

  // Returns false when there was nothing to commit.
  space() {
    if (this.finished || this.current === '') return false;
    this.start();
    this.record(this.current === this.target);
    if (this.index === this.words.length - 1) {
      this.finish();
      return true;
    }
    this.index++;
    this.typed[this.index] = '';
    return true;
  }

  // Backspace on an empty word goes back only if the previous word has a mistake.
  // Returns the text to put back in the input, or null if nothing happened.
  back() {
    if (this.finished || this.index === 0 || this.current !== '') return null;
    if (this.typed[this.index - 1] === this.words[this.index - 1]) return null;
    this.typed.length = this.index;
    this.index--;
    return this.current;
  }

  record(ok) {
    this.keys.push({ t: this.clock() - this.startedAt, ok });
  }

  addWords(list) {
    this.words.push(...list);
  }

  elapsed(at = this.clock()) {
    if (!this.started) return 0;
    return ((this.endedAt ?? at) - this.startedAt) / 1000;
  }

  finish(at = this.clock()) {
    if (this.finished || !this.started) return;
    this.endedAt = at;
    const s = this.elapsed();
    const last = this.samples.at(-1);
    if (!last || s - last.s > 0.25) this.samples.push({ s, wpm: this.wpmAt(s) });
  }

  // Characters that count toward WPM: correct words, the spaces after them,
  // and a correct start of the word still being typed.
  correctChars() {
    let n = 0;
    for (let i = 0; i <= this.index; i++) {
      const typed = this.typed[i] ?? '';
      const target = this.words[i];
      const committed = i < this.index;
      if (typed === target) n += target.length + (committed ? 1 : 0);
      else if (!committed && target.startsWith(typed)) n += typed.length;
    }
    return n;
  }

  wpmAt(seconds) {
    if (seconds <= 0) return 0;
    return (this.correctChars() / 5) / (seconds / 60);
  }

  charBreakdown() {
    const c = { correct: 0, incorrect: 0, extra: 0, missed: 0 };
    for (let i = 0; i <= this.index; i++) {
      const typed = this.typed[i] ?? '';
      const target = this.words[i];
      const committed = i < this.index || (this.finished && this.mode !== 'time');
      const len = Math.max(typed.length, target.length);
      for (let j = 0; j < len; j++) {
        if (j < typed.length && j < target.length) typed[j] === target[j] ? c.correct++ : c.incorrect++;
        else if (j >= target.length) c.extra++;
        else if (committed) c.missed++;
      }
    }
    return c;
  }

  // Keystrokes and errors per whole second, for the chart and consistency.
  perSecond() {
    const total = Math.max(1, Math.ceil(this.elapsed() - 1e-9));
    const rows = Array.from({ length: total }, (_, i) => ({ s: i + 1, keys: 0, errors: 0 }));
    for (const k of this.keys) {
      const i = Math.min(total - 1, Math.floor(k.t / 1000));
      rows[i].keys++;
      if (!k.ok) rows[i].errors++;
    }
    return rows.map(r => ({ ...r, raw: r.keys * 12 }));
  }

  stats() {
    const secs = this.elapsed();
    const ok = this.keys.filter(k => k.ok).length;
    const rows = this.perSecond();
    // Leave out a short last second, it skews the spread.
    const full = rows.filter(r => r.s <= Math.floor(secs) || rows.length === 1).map(r => r.raw);
    const mean = full.reduce((a, b) => a + b, 0) / (full.length || 1);
    const sd = Math.sqrt(full.reduce((a, b) => a + (b - mean) ** 2, 0) / (full.length || 1));
    return {
      wpm: this.wpmAt(secs),
      raw: secs > 0 ? (this.keys.length / 5) / (secs / 60) : 0,
      accuracy: this.keys.length ? (ok / this.keys.length) * 100 : 0,
      consistency: mean > 0 ? Math.max(0, 100 * (1 - sd / mean)) : 0,
      seconds: secs,
      chars: this.charBreakdown(),
      perSecond: rows,
      samples: this.samples.slice(),
    };
  }
}
