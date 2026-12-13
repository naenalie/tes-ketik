# tes ketik

A typing speed test that uses Indonesian words instead of English ones. Most typing sites only offer English, and typing *menyimpan* or *berbicara* feels different from typing *the* and *of*, so this one sticks to the words people here actually type every day.

**Live:** https://naenalie.github.io/tes-ketik/

![The 30-second test on its blue page](docs/screenshot.png)

## What it does

- Three kinds of test: a timer (15, 30, 60 or 120 seconds), a fixed number of words (10 to 100), or a single Indonesian proverb (*peribahasa*). After a proverb you get its meaning in plain words.
- Optional punctuation and numbers. With punctuation on, the words come in short sentences with capitals, commas and full stops.
- Your score: words per minute, raw speed, accuracy, consistency, and a count of correct, wrong, extra and skipped letters.
- A chart of your speed second by second, with a dot on every second where you made a mistake.
- Personal bests for each test setting and your last 50 results, saved in the browser's localStorage. Nothing leaves your machine.
- Works with a phone keyboard too. A hidden input catches what you type, so the on-screen keyboard opens when you tap the words.

Press `Esc` any time to start over with new words. The clock only starts on your first letter.

## How the scoring works

Words per minute counts only the letters of words you got fully right, plus the space after each one, and divides by five (the usual "word" length in typing tests). A half-typed last word counts if what you typed so far is correct. Raw speed counts every key you pressed, right or wrong, so the gap between the two tells you how much your mistakes cost you.

Like most typing tests, you can backspace into the previous word only if it has a mistake in it. A word you got right stays locked.

## The look

The page is drawn like a picture book set in a back yard: flat blue sky with clouds, a grass field with bushes and flowers, and everything else made of paper with wobbly hand-drawn outlines (an SVG displacement filter roughs up every border). A date tag hangs from a pin, a leather pouch counts your sheets, and the modes hang as charms on a chain; the one you pick turns into a painted cardboard sign, and the length options hang under it as paper tags. The test itself sits on a pinned cream card with ruled lines, watched by a yellow bird at a tiny keyboard. Results land in a fenced garden bed: each number is a note pinned into the dirt, and your speed is shown as an animal, from a snail to a cat to the bird. Buttons are a torn strip of blue paper with tape and a yellow ticket. Everything is drawn in inline SVG, and the type is Patrick Hand.

## Running it

It's plain HTML, CSS and JavaScript modules with no build step.

```bash
git clone https://github.com/naenalie/tes-ketik
cd tes-ketik
python3 -m http.server 8000   # then open http://localhost:8000
```

Opening `index.html` straight from the file system won't work, because browsers block ES modules on `file://`.

The scoring logic lives in `js/engine.js` and doesn't touch the DOM, so it has its own tests (Node 18 or newer):

```bash
npm test
```

## Files

```
index.html        page markup
css/style.css     all styling
js/words.js       405 common words, 30 proverbs, word generator
js/engine.js      typing state and scoring, no DOM
js/app.js         rendering, input handling, chart, saved results
tests/            node:test tests for the engine and word generator
```

## License

MIT
