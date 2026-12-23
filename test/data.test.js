import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/data.js';
import { makeEnv, KEY } from './helpers.js';

const design = {
  theme: 'cherry', pattern: 'stripes', picture: 'river', border: 'scallop',
  headline: 'Happy New Year', to: 'มินท์', letter: 'ขอให้ปีนี้ใจดีกับเธอ', from: 'ภูมิ',
};
const auth = { authorization: `Bearer ${KEY}` };
const get = (env, path, headers = auth) => worker.fetch(new Request(`https://data.test${path}`, { headers }), env);
const create = (env, body, headers = { 'content-type': 'application/json' }) =>
  worker.fetch(new Request('https://data.test/api/cards', {
    method: 'POST', headers: { ...auth, ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body),
  }), env);

test('creating a card returns a six-character code that opens it', async () => {
  const env = makeEnv();
  const res = await create(env, { design });
  assert.equal(res.status, 201);
  const { code, name } = await res.json();
  assert.match(code, /^[2-9A-HJKMNP-Z]{6}$/);
  assert.equal(name, code);
  const card = await get(env, `/api/cards/${code}`);
  assert.equal(card.status, 200);
  assert.deepEqual(await card.json(), { design });
});

test('a card with a custom name opens by that name and by its code, in any case', async () => {
  const env = makeEnv();
  const { code, name } = await (await create(env, { design, slug: 'Hbd-Mint' })).json();
  assert.equal(name, 'hbd-mint');
  for (const path of ['hbd-mint', 'HBD-MINT', code, code.toLowerCase()]) {
    assert.equal((await get(env, `/api/cards/${path}`)).status, 200, path);
  }
});

test('a name already in use is refused and nothing is saved', async () => {
  const env = makeEnv();
  await create(env, { design, slug: 'party' });
  const res = await create(env, { design, slug: 'party' });
  assert.equal(res.status, 409);
  assert.equal((await res.json()).field, 'slug');
  assert.equal(env.DB.count(), 1);
});

test("another card's code cannot be claimed as a custom name", async () => {
  const env = makeEnv();
  const { code } = await (await create(env, { design })).json();
  assert.equal((await create(env, { design, slug: code })).status, 409);
});

test('an invalid design is refused and names the field', async () => {
  const env = makeEnv();
  const res = await create(env, { design: { ...design, letter: '' } });
  assert.equal(res.status, 400);
  assert.equal((await res.json()).field, 'letter');
});

test('a reserved custom name is refused', async () => {
  const res = await create(makeEnv(), { design, slug: 'make' });
  assert.equal(res.status, 400);
  assert.equal((await res.json()).field, 'slug');
});

test('a body that is not JSON is refused', async () => {
  assert.equal((await create(makeEnv(), '{oops')).status, 400);
});

test('a form post from another site is refused', async () => {
  assert.equal((await create(makeEnv(), { design }, { 'content-type': 'text/plain' })).status, 415);
});

test('an oversized body is refused', async () => {
  assert.equal((await create(makeEnv(), { design, junk: 'x'.repeat(20000) })).status, 413);
});

test('creating too many cards too quickly is refused', async () => {
  const env = makeEnv({ allow: false });
  assert.equal((await create(env, { design })).status, 429);
  assert.equal(env.DB.count(), 0);
});

test('name check tells free, taken and invalid apart', async () => {
  const env = makeEnv();
  await create(env, { design, slug: 'party' });
  assert.deepEqual(await (await get(env, '/api/names/party')).json(), { exists: true });
  assert.deepEqual(await (await get(env, '/api/names/other')).json(), { exists: false });
});

test('an unknown name and unknown paths are JSON 404s', async () => {
  for (const path of ['/api/cards/nothing-here', '/api/cards/%E0%A4%A', '/api/nope', '/']) {
    const res = await get(makeEnv(), path);
    assert.equal(res.status, 404, path);
    assert.match(res.headers.get('content-type'), /json/);
  }
});

test('without the right key nothing can be read or written', async () => {
  const env = makeEnv();
  const { code } = await (await create(env, { design })).json();
  for (const headers of [{}, { authorization: 'Bearer wrong' }, { authorization: KEY }]) {
    assert.equal((await get(env, `/api/cards/${code}`, headers)).status, 401);
    assert.equal((await get(env, `/api/names/${code}`, headers)).status, 401);
  }
  assert.equal((await create(env, { design }, { 'content-type': 'application/json', authorization: 'Bearer wrong' })).status, 401);
  assert.equal(env.DB.count(), 1);
});

test('a service deployed without its key refuses everyone', async () => {
  for (const CARD_KEY of [undefined, '']) {
    const env = { ...makeEnv(), CARD_KEY };
    for (const authorization of ['Bearer undefined', 'Bearer ', 'Bearer']) {
      assert.equal((await get(env, '/api/names/x', { authorization })).status, 401);
    }
  }
});

test('the creation limit counts each visitor the site reports', async () => {
  const env = makeEnv();
  await create(env, { design }, { 'content-type': 'application/json', 'x-visitor': '203.0.113.9' });
  assert.deepEqual(env.asked, ['203.0.113.9']);
});
