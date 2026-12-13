import { TypingTest } from './engine.js';
import { generateWords, PERIBAHASA, pick } from './words.js';

const STORE_KEY = 'tes-ketik:v1';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const OPTIONS = { time: [15, 30, 60, 120], words: [10, 25, 50, 100] };
const DEFAULT_N = { time: 30, words: 25 };
// How fast you were, told as an animal from the yard.
const ANIMALS = [
  { below: 25, id: 'a-snail', name: 'pelan tapi pasti, kayak siput' },
  { below: 50, id: 'a-cat', name: 'lincah kayak kucing' },
  { below: Infinity, id: 'a-bird', name: 'ngebut kayak burung' },
];
const $ = id => document.getElementById(id);

const els = {
  modes: $('modes'), extras: $('extras'), numtags: $('numtags'), sheetNo: $('sheet-no'),
  tagMonth: $('tag-month'), tagDay: $('tag-day'), bestWpm: $('best-wpm'),
  test: $('test'), counter: $('counter'), paper: $('paper'), lines: $('lines'),
  words: $('words'), caret: $('caret'), input: $('input'),
  result: $('result'), chart: $('chart'), history: $('history'), hRows: $('h-rows'), hCount: $('h-count'),
  clear: $('clear'), counterUnit: $('counter-unit'),
};

const store = loadStore();
let test = null;
let quote = null;
let timer = null;
let sampled = 0;
let wordEls = [];
let lastStats = null;

function loadStore() {
  const base = {
    settings: { mode: 'time', n: 30, punctuation: false, numbers: false, last: { ...DEFAULT_N } },
    history: [], best: {}, sheet: 0,
  };
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
    const merged = { ...base, ...saved, settings: { ...base.settings, ...saved.settings } };
    const s = merged.settings;
    s.last = { ...DEFAULT_N, ...s.last };
    if (s.mode !== 'quote' && !OPTIONS[s.mode]?.includes(s.n)) { s.mode = 'time'; s.n = 30; }
    return merged;
  } catch {
    return base;
  }
}

function saveStore() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch { /* private mode, full disk: carry on */ }
}

const fmt = (n, digits = 0) => n.toLocaleString('id-ID', { maximumFractionDigits: digits, minimumFractionDigits: 0 });

function modeLabel(s) {
  let label = s.mode === 'time' ? `${s.n} detik` : s.mode === 'words' ? `${s.n} kata` : 'peribahasa';
  if (s.mode !== 'quote') {
    if (s.punctuation) label += ' + tanda baca';
    if (s.numbers) label += ' + angka';
  }
  return label;
}

function bestKey(s) {
  return s.mode === 'quote' ? 'quote' : `${s.mode}-${s.n}-${s.punctuation ? 1 : 0}${s.numbers ? 1 : 0}`;
}

/* ---------- starting a test ---------- */

function newTest({ sameText = false } = {}) {
  clearInterval(timer);
  timer = null;
  sampled = 0;
  const s = store.settings;
  let words;
  if (sameText && test) {
    words = test.words.slice(0, s.mode === 'time' ? undefined : test.words.length);
  } else if (s.mode === 'quote') {
    let next;
    do { next = pick(PERIBAHASA); } while (next === quote && PERIBAHASA.length > 1);
    quote = next;
    words = quote[0].split(' ');
  } else {
    words = generateWords(s.mode === 'time' ? 100 : s.n, { punctuation: s.punctuation, numbers: s.numbers });
  }
  test = new TypingTest(words, { mode: s.mode === 'time' ? 'time' : 'words', seconds: s.n });

  renderAllWords();
  els.input.value = '';
  els.result.hidden = true;
  els.test.hidden = false;
  document.body.classList.remove('typing');
  els.sheetNo.textContent = String(store.sheet + 1);
  syncModeButtons();
  updateCounter();
  placeCaret();
  focusInput();
}

function focusInput() {
  els.input.focus({ preventScroll: true });
}

/* ---------- rendering words ---------- */

function makeWord(i) {
  const el = document.createElement('span');
  el.className = 'word';
  fillWord(el, i);
  return el;
}

function fillWord(el, i) {
  const target = test.words[i];
  const typed = test.typed[i] ?? '';
  const len = Math.max(target.length, typed.length);
  const frag = document.createDocumentFragment();
  for (let j = 0; j < len; j++) {
    const ch = document.createElement('span');
    if (j < target.length) {
      ch.textContent = target[j];
      if (j < typed.length) ch.className = typed[j] === target[j] ? 'ok' : 'bad';
    } else {
      ch.textContent = typed[j];
      ch.className = 'extra';
    }
    frag.append(ch);
  }
  el.replaceChildren(frag);
  el.classList.toggle('wrong', i < test.index && typed !== target);
}

function renderAllWords() {
  wordEls = test.words.map((_, i) => makeWord(i));
  els.words.replaceChildren(...wordEls);
  els.words.style.transform = '';
}

function appendWords() {
  // Timed tests never run out of words.
  if (test.words.length - test.index > 40) return;
  const start = test.words.length;
  const s = store.settings;
  test.addWords(generateWords(60, { punctuation: s.punctuation, numbers: s.numbers, after: test.words.at(-1) }));
  for (let i = start; i < test.words.length; i++) {
    const el = makeWord(i);
    wordEls.push(el);
    els.words.append(el);
  }
}

function lineHeight() {
  return parseFloat(getComputedStyle(els.paper).lineHeight);
}

function placeCaret() {
  if (!test) return;
  const word = wordEls[test.index];
  if (!word) return;
  const lh = lineHeight();
  const line = Math.round(word.offsetTop / lh);
  const scroll = Math.max(0, line - 1);
  els.words.style.transform = scroll ? `translateY(${-scroll * lh}px)` : '';

  const typedLen = (test.typed[test.index] ?? '').length;
  const letters = word.children;
  let x = word.offsetLeft;
  if (typedLen < letters.length) x += letters[typedLen].offsetLeft;
  else if (letters.length) x += letters[letters.length - 1].offsetLeft + letters[letters.length - 1].offsetWidth;
  const caretH = els.caret.offsetHeight;
  const y = word.offsetTop - scroll * lh + (lh - caretH) / 2 + lh * 0.02;
  els.caret.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  els.caret.classList.toggle('idle', !test.started || test.finished);
}

function updateCounter() {
  if (!test) return;
  const s = store.settings;
  if (s.mode === 'time') {
    els.counter.textContent = String(Math.max(0, Math.ceil(s.n - test.elapsed())));
    els.counterUnit.textContent = 'detik lagi';
  } else {
    els.counter.textContent = `${Math.min(test.index, test.words.length)}/${test.words.length}`;
    els.counterUnit.textContent = 'kata';
  }
}

/* ---------- input ---------- */

function afterChange(changed) {
  for (const i of changed) if (wordEls[i]) fillWord(wordEls[i], i);
  if (test.started && !timer && !test.finished) startTimer();
  if (test.started && !test.finished) {
    document.body.classList.add('typing');
    els.caret.classList.remove('idle');
  }
  updateCounter();
  if (test.finished) showResult();
  else placeCaret();
}

els.input.addEventListener('input', () => {
  if (!test || test.finished) { els.input.value = ''; return; }
  let v = els.input.value;
  const changed = new Set([test.index]);
  let cut;
  while ((cut = v.indexOf(' ')) !== -1 && !test.finished) {
    test.setCurrent(v.slice(0, cut));
    changed.add(test.index);
    if (!test.finished && test.space()) {
      changed.add(test.index);
      if (store.settings.mode === 'time') appendWords();
    }
    v = v.slice(cut + 1);
  }
  if (!test.finished) test.setCurrent(v);
  els.input.value = test.finished ? '' : test.current;
  afterChange(changed);
});

function goBack(clearWord) {
  const prev = test.back();
  if (prev === null) return false;
  if (clearWord) test.setCurrent('');
  els.input.value = test.current;
  afterChange(new Set([test.index, test.index + 1]));
  return true;
}

els.input.addEventListener('keydown', e => {
  if (!test || test.finished) return;
  if (e.key === 'Backspace' && els.input.value === '') {
    if (goBack(e.ctrlKey || e.altKey || e.metaKey)) e.preventDefault();
  }
  if (e.key.startsWith('Arrow') || e.key === 'Home' || e.key === 'End') e.preventDefault();
});

// Phone keyboards often skip keydown, so catch the delete here too.
els.input.addEventListener('beforeinput', e => {
  if (!test || test.finished) return;
  if (e.inputType === 'deleteContentBackward' && els.input.value === '') {
    if (goBack(false)) e.preventDefault();
  }
});

els.input.addEventListener('paste', e => e.preventDefault());
const keepCursorAtEnd = () => {
  const n = els.input.value.length;
  if (els.input.selectionStart !== n || els.input.selectionEnd !== n) els.input.setSelectionRange(n, n);
};
els.input.addEventListener('click', keepCursorAtEnd);
els.input.addEventListener('select', keepCursorAtEnd);
els.input.addEventListener('focus', () => { els.paper.classList.remove('unfocused'); keepCursorAtEnd(); });
els.input.addEventListener('blur', () => els.paper.classList.add('unfocused'));

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    e.preventDefault();
    newTest();
    return;
  }
  const onControl = e.target.closest?.('button, a');
  if (!els.result.hidden) {
    if (e.key === 'Enter' && !onControl) { e.preventDefault(); newTest(); }
    return;
  }
  if (document.activeElement !== els.input && !onControl && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
    focusInput();
  }
});

document.addEventListener('mousemove', () => document.body.classList.remove('typing'));

/* ---------- timer ---------- */

function startTimer() {
  timer = setInterval(tick, 100);
}

function tick() {
  if (!test || test.finished) { clearInterval(timer); timer = null; return; }
  const secs = test.elapsed();
  const s = store.settings;
  if (s.mode === 'time' && secs >= s.n) {
    // Sample the last second before closing so the chart reaches the end.
    while (sampled < s.n - 1) { sampled++; test.samples.push({ s: sampled, wpm: test.wpmAt(sampled) }); }
    test.finish(test.startedAt + s.n * 1000);
    updateCounter();
    showResult();
    return;
  }
  while (sampled < Math.floor(secs)) {
    sampled++;
    test.samples.push({ s: sampled, wpm: test.wpmAt(sampled) });
  }
  updateCounter();
}

/* ---------- result ---------- */

function showResult() {
  clearInterval(timer);
  timer = null;
  document.body.classList.remove('typing');
  const s = store.settings;
  const st = test.stats();
  lastStats = st;

  const key = bestKey(s);
  const prev = store.best[key];
  const counts = st.accuracy >= 60 && st.wpm > 0;
  const isBest = counts && (!prev || st.wpm > prev.wpm);
  if (isBest) store.best[key] = { wpm: st.wpm, at: Date.now() };
  store.sheet++;
  store.history.unshift({
    at: Date.now(), label: modeLabel(s), wpm: st.wpm, acc: st.accuracy, pb: isBest,
  });
  store.history.length = Math.min(store.history.length, 50);
  saveStore();

  $('r-wpm').textContent = fmt(st.wpm);
  $('r-acc').textContent = `${fmt(st.accuracy)}%`;
  $('r-raw').textContent = fmt(st.raw);
  $('r-cons').textContent = `${fmt(st.consistency)}%`;
  const c = st.chars;
  $('r-ok').textContent = c.correct;
  $('r-bad').textContent = c.incorrect;
  $('r-extra').textContent = c.extra;
  $('r-missed').textContent = c.missed;
  $('r-time').textContent = `${fmt(st.seconds, 1)} dtk`;
  $('r-mode').textContent = modeLabel(s);
  const animal = ANIMALS.find(a => st.wpm < a.below);
  $('r-animal').setAttribute('href', `#${animal.id}`);
  $('r-animal-name').textContent = animal.name;
  renderBest();

  let note = '';
  if (!counts) note = 'ketepatan di bawah 60%, tidak masuk rekor';
  else if (isBest && prev) note = `rekor baru! sebelumnya ${fmt(prev.wpm)}`;
  else if (isBest) note = 'rekor pertama untuk tes ini';
  else if (prev) note = `rekormu ${fmt(prev.wpm)}`;
  $('r-note').textContent = note;

  const meaning = $('r-meaning');
  if (s.mode === 'quote' && quote) {
    const em = document.createElement('em');
    em.textContent = 'Artinya: ';
    meaning.replaceChildren(em, document.createTextNode(quote[1]));
    meaning.hidden = false;
  } else {
    meaning.hidden = true;
  }

  els.test.hidden = true;
  els.result.hidden = false;
  drawChart(st);
  renderHistory();
  $('again').focus({ preventScroll: true });
}

function niceMax(v) {
  const step = v > 150 ? 50 : v > 60 ? 20 : 10;
  return Math.max(step * 2, Math.ceil(v / step) * step);
}

function drawChart(st) {
  const svg = els.chart;
  const W = svg.clientWidth || 600;
  const H = 170;
  const padL = 34, padR = 8, padT = 18, padB = 24;
  const secs = Math.max(1, st.seconds);
  const raw = st.perSecond.map(r => ({ s: Math.min(r.s, secs), v: r.raw }));
  const wpm = st.samples.map(p => ({ s: p.s, v: p.wpm }));
  // A burst of keys in one second can spike far above the rest; don't let it squash the chart.
  const peak = Math.max(10, ...wpm.map(p => p.v));
  const top = niceMax(Math.max(peak, Math.min(Math.max(0, ...raw.map(p => p.v)), peak * 1.6)));
  const clip = v => Math.min(v, top);
  const x = s => padL + (s / secs) * (W - padL - padR);
  const y = v => padT + (1 - clip(v) / top) * (H - padT - padB);
  const path = pts => pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.s).toFixed(1)},${y(p.v).toFixed(1)}`).join('');

  const out = [];
  for (const v of [0, top / 2, top]) {
    out.push(`<line class="grid" x1="${padL}" x2="${W - padR}" y1="${y(v)}" y2="${y(v)}"/>`);
    out.push(`<text class="axis" x="${padL - 8}" y="${y(v) + 4}" text-anchor="end">${v}</text>`);
  }
  const every = secs > 90 ? 20 : secs > 40 ? 10 : secs > 12 ? 5 : 2;
  for (let s = every; s < secs; s += every) {
    out.push(`<text class="axis" x="${x(s)}" y="${H - 4}" text-anchor="middle">${s}</text>`);
  }
  out.push(`<text class="axis" x="${W - padR}" y="${H - 4}" text-anchor="end">${fmt(secs, 1)} dtk</text>`);
  if (raw.length > 1) out.push(`<path class="line-raw" d="${path(raw)}"/>`);
  if (wpm.length > 1) out.push(`<path class="line-wpm" d="${path(wpm)}"/>`);
  else if (wpm.length === 1) out.push(`<circle cx="${x(wpm[0].s)}" cy="${y(wpm[0].v)}" r="3" fill="currentColor"/>`);
  for (const r of st.perSecond) {
    if (r.errors) out.push(`<circle class="err" cx="${x(Math.max(0, Math.min(r.s, secs) - 0.5)).toFixed(1)}" cy="${padT - 8}" r="${Math.min(7, 3.5 + r.errors)}"/>`);
  }
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = out.join('');
}

function renderHistory() {
  const rows = store.history.slice(0, 10);
  els.history.hidden = rows.length === 0;
  els.hCount.textContent = store.history.length > 10 ? `(10 dari ${store.history.length})` : '';
  els.hRows.replaceChildren(...rows.map(h => {
    const tr = document.createElement('tr');
    const d = new Date(h.at);
    const cells = [
      `${d.getDate()} ${MONTHS[d.getMonth()]} ${String(d.getHours()).padStart(2, '0')}.${String(d.getMinutes()).padStart(2, '0')}`,
      h.label, fmt(h.wpm), `${fmt(h.acc)}%`, h.pb ? 'rekor' : '',
    ];
    cells.forEach((text, i) => {
      const td = document.createElement('td');
      if (i === 4 && text) {
        const tag = document.createElement('span');
        tag.textContent = text;
        td.append(tag);
      } else {
        td.textContent = text;
      }
      if (i === 2 || i === 3) td.className = 'n';
      if (i === 4) td.className = 'pb';
      tr.append(td);
    });
    return tr;
  }));
}

/* ---------- options ---------- */

function syncModeButtons() {
  const s = store.settings;
  for (const b of els.modes.querySelectorAll('[data-pick]')) {
    const on = b.dataset.pick === s.mode;
    b.classList.toggle('on', on);
    b.setAttribute('aria-current', on ? 'true' : 'false');
  }
  for (const b of els.modes.querySelectorAll('[data-toggle]')) {
    b.setAttribute('aria-pressed', String(!!s[b.dataset.toggle]));
  }
  els.extras.hidden = s.mode === 'quote';

  // The yellow tags hanging under the chain: how long, or how many words.
  if (s.mode === 'quote') {
    const tag = document.createElement('span');
    tag.className = 'numtag on';
    tag.textContent = 'satu peribahasa acak';
    els.numtags.replaceChildren(tag);
    return;
  }
  const unit = s.mode === 'time' ? 'detik' : 'kata';
  els.numtags.replaceChildren(...OPTIONS[s.mode].map(n => {
    const b = document.createElement('button');
    b.className = 'numtag';
    b.dataset.n = n;
    const on = n === s.n;
    b.classList.toggle('on', on);
    b.setAttribute('aria-current', on ? 'true' : 'false');
    b.textContent = on ? `${n} ${unit}` : String(n);
    if (!on) b.setAttribute('aria-label', `${n} ${unit}`);
    return b;
  }));
}

function renderBest() {
  const best = Math.max(0, ...Object.values(store.best).map(b => b.wpm));
  els.bestWpm.textContent = best ? fmt(best) : '-';
}

els.modes.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const s = store.settings;
  if (b.dataset.pick) {
    if (b.dataset.pick === s.mode) return;
    s.mode = b.dataset.pick;
    if (s.mode !== 'quote') s.n = s.last[s.mode] ?? DEFAULT_N[s.mode];
  } else if (b.dataset.n) {
    if (Number(b.dataset.n) === s.n) return;
    s.n = Number(b.dataset.n);
    s.last[s.mode] = s.n;
  } else if (b.dataset.toggle) {
    s[b.dataset.toggle] = !s[b.dataset.toggle];
  }
  saveStore();
  newTest();
});

$('start').addEventListener('click', () => focusInput());
$('skip').addEventListener('click', () => newTest());
$('again').addEventListener('click', () => newTest());
$('repeat').addEventListener('click', () => newTest({ sameText: true }));

let clearArmed = null;
els.clear.addEventListener('click', () => {
  if (!clearArmed) {
    els.clear.textContent = 'yakin? klik sekali lagi';
    clearArmed = setTimeout(() => { els.clear.textContent = 'hapus riwayat'; clearArmed = null; }, 3000);
    return;
  }
  clearTimeout(clearArmed);
  clearArmed = null;
  store.history = [];
  store.best = {};
  saveStore();
  els.clear.textContent = 'riwayat dihapus';
  setTimeout(() => { els.clear.textContent = 'hapus riwayat'; }, 2000);
  renderHistory();
  renderBest();
});

let resizeFrame;
window.addEventListener('resize', () => {
  cancelAnimationFrame(resizeFrame);
  resizeFrame = requestAnimationFrame(() => {
    placeCaret();
    if (!els.result.hidden && lastStats) drawChart(lastStats);
  });
});

/* ---------- boot ---------- */

const today = new Date();
els.tagMonth.textContent = MONTHS[today.getMonth()].toUpperCase();
els.tagDay.textContent = String(today.getDate());
renderHistory();
renderBest();
newTest();
document.fonts?.ready.then(placeCaret);
