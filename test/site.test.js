import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import worker from '../src/data.js';
import { createCard, checkName, showCard } from '../src/site.js';
import { makeEnv, KEY } from './helpers.js';

const design = {
  theme: 'cherry', pattern: 'stripes', picture: 'river', border: 'scallop',
  headline: 'Happy New Year', to: 'มินท์', letter: 'ขอให้ปีนี้ใจดีกับเธอ', from: 'ภูมิ',
};
const site = { CARD_API: 'https://data.test', CARD_KEY: KEY };
// The site functions talking to the real data service, without a network in between.
function connect(env = makeEnv()) {
  const send = (url, init) => worker.fetch(new Request(url, init), env);
  return {
    env,
    create: (body, headers = {}) => createCard(new Request('https://card.test/api/cards', {
      method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body),
    }), site, send),
    check: (name) => checkName(new Request(`https://card.test/api/names/${name}`), site, send),
    show: (path) => showCard(new Request(`https://card.test${path}`), site, send),
  };
}
const down = async () => { throw new TypeError('fetch failed'); };
const dataIn = (html) => JSON.parse(html.match(/<script type="application\/json" id="card-data">(.*?)<\/script>/s)[1]);

test('a card made on the site opens from its code and from its link name', async () => {
  const { create, show } = connect();
  const res = await create({ design, slug: 'hbd-mint' });
  assert.equal(res.status, 201);
  const { code } = await res.json();
  for (const path of [`/api/card?name=${code}`, '/api/card?name=HBD-mint', `/${code}`, '/hbd-mint']) {
    const page = await show(path);
    assert.equal(page.status, 200, path);
    assert.deepEqual(dataIn(await page.text()), design);
  }
});

test('refusals reach the visitor with their status, message and field', async () => {
  const { create } = connect();
  const res = await create({ design: { ...design, letter: '' } });
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.equal(body.field, 'letter');
  assert.ok(body.error);
});

test('a form post from another site is refused', async () => {
  const { create, env } = connect();
  assert.equal((await create({ design }, { 'content-type': 'text/plain' })).status, 415);
  assert.equal(env.DB.count(), 0);
});

test("the visitor's address comes from the host, not from what the visitor claims", async () => {
  const { create, env } = connect();
  await create({ design }, { 'x-real-ip': '203.0.113.9', 'x-visitor': 'someone-else' });
  assert.deepEqual(env.asked, ['203.0.113.9']);
});

test('name check tells free and taken apart', async () => {
  const { create, check } = connect();
  await create({ design, slug: 'party' });
  assert.deepEqual(await (await check('party')).json(), { exists: true });
  assert.deepEqual(await (await check('other')).json(), { exists: false });
});

test('an unknown name shows the not-found page', async () => {
  const { show } = connect();
  for (const path of ['/nothing-here', '/api/card?name=', '/%E0%A4%A']) {
    const res = await show(path);
    assert.equal(res.status, 404, path);
    assert.match(res.headers.get('content-type'), /html/);
    assert.equal(dataIn(await res.text()), null);
  }
});

test('card text cannot break out into the page, and dollar signs survive', async () => {
  const { create, show } = connect();
  const nasty = { ...design, to: '"><img src=x onerror=1>', letter: "</script><script>alert(1)</script> $& $1 $'" };
  const { code } = await (await create({ design: nasty })).json();
  const html = await (await show(`/${code}`)).text();
  assert.equal(html.includes('<script>alert(1)'), false);
  assert.equal(html.includes('<img src=x'), false);
  assert.deepEqual(dataIn(html), nasty);
});

test('the link preview names the recipient, and cards stay out of search', async () => {
  const { create, show } = connect();
  const { code } = await (await create({ design })).json();
  const res = await show(`/${code}`);
  const html = await res.text();
  assert.match(html, /<meta property="og:title" content="[^"]*มินท์[^"]*">/);
  assert.match(html, /<meta property="og:image" content="https:\/\/card\.test\/og\.png">/);
  assert.match(res.headers.get('x-robots-tag'), /noindex/);
});

test('when the data service is down, a card is never reported as missing', async () => {
  const broken = async () => Response.json({ error: 'x' }, { status: 500 });
  const wrongKey = (url, init) => worker.fetch(new Request(url, init), { ...makeEnv(), CARD_KEY: 'other' });
  for (const send of [down, broken, wrongKey]) {
    const page = await showCard(new Request('https://card.test/7K2MQX'), site, send);
    assert.equal(page.status, 503);
    const html = await page.text();
    assert.equal(html.includes('ไม่พบ'), false);
    assert.match(html, /ลองใหม่/);
    const check = await checkName(new Request('https://card.test/api/names/party'), site, send);
    assert.equal(check.status, 503);
    const made = await createCard(new Request('https://card.test/api/cards', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }), site, send);
    assert.equal(made.status, 503);
    assert.match((await made.json()).error, /ลอง/);
  }
});

test('shared links to the site itself are titled with its name', () => {
  const page = (file) => readFileSync(new URL(`../public/${file}`, import.meta.url), 'utf8');
  assert.match(page('index.html'), /<title>dear2u<\/title>/);
  assert.match(page('index.html'), /<meta property="og:title" content="dear2u">/);
  assert.match(page('make.html'), /<meta property="og:title" content="[^"]*dear2u">/);
});

test("the site shows the store the identity its host gave it, on every kind of request", async () => {
  const seen = [];
  const send = async (url, init) => { seen.push(init.headers.authorization); return Response.json({ error: 'x' }, { status: 404 }); };
  const headers = { 'x-vercel-oidc-token': 'aaa.bbb.ccc', 'content-type': 'application/json' };
  const env = { CARD_API: 'https://data.test' };
  await createCard(new Request('https://card.test/api/cards', { method: 'POST', headers, body: '{}' }), env, send);
  await checkName(new Request('https://card.test/api/names/party', { headers }), env, send);
  await showCard(new Request('https://card.test/party', { headers }), env, send);
  assert.deepEqual(seen, Array(3).fill('Bearer aaa.bbb.ccc'));
});

test('link preview pictures have a full address, as chat apps need', () => {
  for (const file of ['index.html', 'make.html']) {
    const html = readFileSync(new URL(`../public/${file}`, import.meta.url), 'utf8');
    assert.match(html, /<meta property="og:image" content="https:\/\/dear2u\.vercel\.app\/og\.png">/, file);
  }
});

test('every page carries the site name in its top bar', () => {
  for (const file of ['index.html', 'make.html', 'card.html']) {
    const html = readFileSync(new URL(`../public/${file}`, import.meta.url), 'utf8');
    assert.match(html, /<span class="brand">dear2u<\/span>/, file);
  }
});
