import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { coverSvg, endpaperSvg, letterSvg, backSvg, patternThumb, headlineThumb, borderThumb, salutation, turn, nearestFront, restingAngle } from '../public/js/card.js';
import { THEMES, PATTERNS, PICTURES, HEADLINES, BORDERS } from '../public/js/design.js';

const base = { theme: 'cherry', pattern: 'stripes', picture: 'river', headline: 'Happy New Year' };

test('every colour, pattern and picture combination draws without gaps', () => {
  for (const theme of Object.keys(THEMES)) {
    assert.doesNotMatch(letterSvg({ ...base, theme }), /undefined|NaN/);
    for (const pattern of Object.keys(PATTERNS)) {
      assert.doesNotMatch(patternThumb(pattern, theme) + endpaperSvg({ ...base, theme, pattern }) + backSvg({ ...base, theme, pattern }), /undefined|NaN/);
      for (const picture of Object.keys(PICTURES)) {
        assert.doesNotMatch(coverSvg({ ...base, theme, pattern, picture }), /undefined|NaN/, `${theme}/${pattern}/${picture}`);
      }
    }
  }
});

test('each picture has its artwork file', () => {
  for (const picture of Object.keys(PICTURES)) {
    assert.ok(existsSync(new URL(`../public/art/${picture}.svg`, import.meta.url)), picture);
  }
});

test('patterns look different from one another', () => {
  const drawn = Object.keys(PATTERNS).map((p) => patternThumb(p, 'cherry'));
  assert.equal(new Set(drawn).size, drawn.length);
});

test('there are six letter borders, each drawn differently in every colour', () => {
  const ids = Object.keys(BORDERS);
  assert.equal(ids.length, 6);
  for (const theme of Object.keys(THEMES)) {
    const pages = ids.map((border) => letterSvg({ ...base, theme, border })), thumbs = ids.map((border) => borderThumb(border, theme));
    for (const svg of [...pages, ...thumbs]) assert.doesNotMatch(svg, /undefined|NaN/);
    assert.equal(new Set(pages).size, 6);
    assert.equal(new Set(thumbs).size, 6);
  }
});

test('a card saved before letter borders existed keeps its bow', () => {
  assert.equal(letterSvg(base), letterSvg({ ...base, border: 'ribbon' }));
  assert.equal(letterSvg({ ...base, border: 'constructor' }), letterSvg({ ...base, border: 'ribbon' }));
});

test('every locked headline has its own lettering', () => {
  const drawn = HEADLINES.map((headline) => headlineThumb(headline));
  for (const svg of drawn) assert.doesNotMatch(svg, /undefined|NaN/);
  assert.equal(new Set(drawn).size, HEADLINES.length);
});

test('a card saved with a headline that is no longer offered still draws', () => {
  assert.doesNotMatch(coverSvg({ ...base, headline: '<script>x</script>' }), /undefined|NaN|<script>/);
});

test('opening the card does not show the cover picture a second time', () => {
  assert.equal(endpaperSvg(base).includes('/art/'), false);
});

test('dragging sideways spins freely, dragging up or down only tilts', () => {
  assert.equal(turn({ x: 0, y: 350 }, 100, 0).y > 360, true);
  assert.equal(turn({ x: 0, y: 0 }, 0, -5000).x, 38);
  assert.equal(turn({ x: 0, y: 0 }, 0, 5000).x, -38);
});

test('facing front again takes the shortest way round', () => {
  assert.equal(nearestFront(350), 360);
  assert.equal(nearestFront(-170), 0);
  assert.equal(nearestFront(730), 720);
});

test('a released card never stops edge-on, it eases to the nearer side', () => {
  assert.equal(restingAngle(106), 180);
  assert.equal(restingAngle(75), 0);
  assert.equal(restingAngle(-100), -180);
  assert.equal(restingAngle(290), 360);
});

test('a released card keeps a gentle angle the person chose', () => {
  assert.equal(restingAngle(30), 30);
  assert.equal(restingAngle(-160), -160);
});

test('the salutation follows the language of the name', () => {
  assert.equal(salutation('มินท์'), 'ถึง มินท์');
  assert.equal(salutation('Mint'), 'Dear Mint,');
  assert.equal(salutation(''), '');
});

test('a still cover uses the unmoving artwork, and that artwork exists', () => {
  for (const picture of Object.keys(PICTURES)) {
    assert.match(coverSvg({ ...base, picture }, { still: true }), new RegExp(`/art/${picture}-still\\.svg`));
    assert.ok(existsSync(new URL(`../public/art/${picture}-still.svg`, import.meta.url)), picture);
  }
  assert.doesNotMatch(coverSvg(base), /-still/);
});
