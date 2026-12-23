import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateDesign, checkSlug, normalizeName, HEADLINES, LIMITS, SAMPLES, THEMES, PATTERNS, PICTURES, BORDERS } from '../public/js/design.js';

const good = {
  theme: 'cherry', pattern: 'stripes', picture: 'river', border: 'leaf',
  headline: 'สวัสดีปีใหม่', to: 'มินท์', letter: 'ขอให้ปีนี้ใจดีกับเธอ\nHappy 2027', from: 'ภูมิ',
};

test('a complete design in Thai and English is kept as written', () => {
  assert.deepEqual(validateDesign(good), { ok: true, design: good });
});

test('unknown fields are dropped', () => {
  const { design } = validateDesign({ ...good, admin: true });
  assert.equal('admin' in design, false);
});

test('recipient and sender may be left empty', () => {
  const r = validateDesign({ ...good, to: undefined, from: '  ' });
  assert.equal(r.ok, true);
  assert.equal(r.design.to, '');
  assert.equal(r.design.from, '');
});

for (const [field, value] of [
  ['theme', 'nope'], ['pattern', 'constructor'], ['picture', '../secret'], ['border', 'toString'],
  ['headline', '   '], ['headline', 'พิมพ์เองนะ'], ['letter', ''], ['letter', 42],
  ['letter', 'ก'.repeat(LIMITS.letter + 1)],
]) {
  test(`rejects ${field} = ${JSON.stringify(value).slice(0, 20)}`, () => {
    const r = validateDesign({ ...good, [field]: value });
    assert.equal(r.ok, false);
    assert.equal(r.field, field);
    assert.ok(r.message);
  });
}

test('a design made before letter borders existed gets the original one', () => {
  const { border, ...older } = good;
  assert.equal(validateDesign(older).design.border, 'ribbon');
});

test('a design that is not an object is rejected', () => {
  assert.equal(validateDesign(null).ok, false);
});

test('a link name is lowercased', () => {
  assert.deepEqual(checkSlug(' HBD-Mint '), { ok: true, name: 'hbd-mint' });
});

for (const bad of ['ab', '-abc', 'abc-', 'a b c', 'สวัสดี', 'a/b/c', 'x'.repeat(41), 'make', 'api', 'card', 'index']) {
  test(`link name ${JSON.stringify(bad).slice(0, 20)} is refused with a reason`, () => {
    const r = checkSlug(bad);
    assert.equal(r.ok, false);
    assert.ok(r.message);
  });
}

test('a code can be typed in any case, with spaces around it', () => {
  assert.equal(normalizeName('  7K2MQX '), '7k2mqx');
});

test('pasting the whole link works as well as the code', () => {
  assert.equal(normalizeName('https://example.com/hbd-mint?fbclid=1#top'), 'hbd-mint');
  assert.equal(normalizeName('example.com/hbd-mint/'), 'hbd-mint');
});

test('every offered headline is accepted', () => {
  assert.ok(HEADLINES.length >= 4);
  for (const headline of HEADLINES) assert.equal(validateDesign({ ...good, headline }).ok, true, headline);
});

test('the home page samples are real designs, one per colour, and together show every choice', () => {
  assert.deepEqual(Object.keys(SAMPLES), Object.keys(THEMES));
  for (const [id, sample] of Object.entries(SAMPLES)) {
    assert.equal(sample.theme, id);
    assert.equal(validateDesign({ ...sample, letter: 'x' }).ok, true, id);
  }
  const used = (field) => Object.values(SAMPLES).map((s) => s[field]).sort();
  assert.deepEqual(used('pattern'), Object.keys(PATTERNS).sort());
  assert.deepEqual(used('picture'), Object.keys(PICTURES).sort());
  assert.deepEqual(used('border'), Object.keys(BORDERS).sort());
  assert.deepEqual(used('headline'), [...HEADLINES].sort());
});
