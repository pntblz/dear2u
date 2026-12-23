import { test } from 'node:test';
import assert from 'node:assert/strict';
import { siteChecker } from '../src/identity.js';
import worker from '../src/data.js';
import { makeEnv } from './helpers.js';

const RSA = { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' };
const ours = await crypto.subtle.generateKey(RSA, true, ['sign', 'verify']);
const theirs = await crypto.subtle.generateKey(RSA, true, ['sign', 'verify']);
const other = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
// A key of another kind in the list must not stop ours from being read.
const jwks = { keys: [{ ...await crypto.subtle.exportKey('jwk', other.publicKey), kid: 'ec' }, { ...await crypto.subtle.exportKey('jwk', ours.publicKey), kid: 'k1' }] };

const NOW = 1_800_000_000;
const good = {
  iss: 'https://oidc.vercel.com/my-team', aud: 'https://vercel.com/my-team',
  sub: 'owner:my-team:project:cards:environment:production', nbf: NOW - 10, exp: NOW + 3600,
};
const part = (value) => Buffer.from(typeof value === 'string' ? value : JSON.stringify(value)).toString('base64url');
async function sign(claims = {}, { head = { alg: 'RS256', kid: 'k1' }, key = ours.privateKey } = {}) {
  const text = `${part(head)}.${part({ ...good, ...claims })}`;
  return `${text}.${Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(text))).toString('base64url')}`;
}
function setUp({ fail = () => false } = {}) {
  const clock = { now: NOW * 1000 }, asked = [];
  const check = siteChecker(async (url) => { asked.push(url); if (fail()) throw new Error('down'); return jwks; }, () => clock.now);
  return { asked, clock, isSite: (token) => check(token, 'my-team', 'cards') };
}

test('our site in production is recognised', async () => {
  const { isSite, asked } = setUp();
  assert.equal(await isSite(await sign()), true);
  assert.deepEqual(asked, ['https://oidc.vercel.com/my-team/.well-known/jwks']);
});

test('any other project, team, environment or moment is refused', async () => {
  const { isSite } = setUp();
  for (const claims of [
    { sub: 'owner:my-team:project:other:environment:production' },
    { sub: 'owner:my-team:project:cards:environment:preview' },
    { sub: 'owner:evil:project:cards:environment:production' },
    { iss: 'https://oidc.vercel.com/evil' }, { aud: 'https://vercel.com/evil' }, { aud: undefined },
    { exp: NOW - 1 }, { exp: undefined }, { nbf: NOW + 600 },
  ]) assert.equal(await isSite(await sign(claims)), false, JSON.stringify(claims));
});

test('forged and broken tokens are refused', async () => {
  const { isSite } = setUp();
  const [head, , signature] = (await sign()).split('.');
  for (const token of [
    await sign({}, { key: theirs.privateKey }),
    await sign({}, { head: { alg: 'none', kid: 'k1' } }),
    await sign({}, { head: { alg: 'HS256', kid: 'k1' } }),
    await sign({}, { head: { alg: 'RS256', kid: 'unknown' } }),
    `${head}.${part({ ...good, exp: NOW + 9999 })}.${signature}`,
    `${head}.${part(good)}.`, 'a.b.c', 'abc', '',
  ]) assert.equal(await isSite(token), false, token.slice(0, 60));
});

test('signing keys are remembered, and unknown key names cannot make us ask again and again', async () => {
  const { isSite, asked, clock } = setUp();
  for (let i = 0; i < 3; i++) await isSite(await sign());
  for (let i = 0; i < 5; i++) await isSite(await sign({}, { head: { alg: 'RS256', kid: `x${i}` } }));
  assert.equal(asked.length, 1);
  clock.now += 61_000;
  await isSite(await sign({}, { head: { alg: 'RS256', kid: 'rotated' } }));
  assert.equal(asked.length, 2);
  assert.equal(await isSite(await sign()), true);
});

test('a failed key download is refused, then tried again at the next visit', async () => {
  let down = true;
  const { isSite } = setUp({ fail: () => down });
  assert.equal(await isSite(await sign()), false);
  down = false;
  assert.equal(await isSite(await sign()), true);
});

test('nothing is recognised until the team and project are set', async () => {
  const check = siteChecker(async () => jwks, () => NOW * 1000);
  for (const [team, project] of [[undefined, undefined], ['my-team', ''], ['', 'cards']]) {
    assert.equal(await check(await sign(), team, project), false);
  }
});

test('the card store lets the site in by its identity alone, with no shared key', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => Response.json(jwks));
  const env = { ...makeEnv(), CARD_KEY: undefined, SITE_TEAM: 'my-team', SITE_PROJECT: 'cards' };
  const time = Math.floor(Date.now() / 1000);
  const ask = async (claims) => (await worker.fetch(new Request('https://data.test/api/names/party', {
    headers: { authorization: `Bearer ${await sign({ nbf: time - 5, exp: time + 60, ...claims })}` },
  }), env)).status;
  assert.equal(await ask(), 200);
  assert.equal(await ask({ sub: 'owner:my-team:project:other:environment:production' }), 401);
});
