// Vercel gives every run of the site a short-lived signed token saying which project it is.
// Checking that token means there is no shared key to store, paste or leak.
const decode = (part) => Uint8Array.from(atob(part.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const read = (part) => JSON.parse(new TextDecoder().decode(decode(part)));
const RSA = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };

async function download(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`signing keys: ${res.status}`);
  return res.json();
}

export function siteChecker(load = download, now = Date.now) {
  let keys = new Map(), loadedAt = -Infinity;

  async function keyFor(kid, issuer) {
    // An unknown name may be a new key, but look at most once a minute.
    if (!keys.has(kid) && now() - loadedAt > 60_000) {
      const { keys: list } = await load(`${issuer}/.well-known/jwks`);
      keys = new Map(await Promise.all(list.filter((jwk) => jwk.kty === 'RSA').map(async (jwk) =>
        [jwk.kid, await crypto.subtle.importKey('jwk', { kty: jwk.kty, n: jwk.n, e: jwk.e }, RSA, false, ['verify'])])));
      loadedAt = now();
    }
    return keys.get(kid);
  }

  return async function isSite(token, team, project) {
    if (!team || !project) return false;
    try {
      const [head, body, signature] = token.split('.');
      const { alg, kid } = read(head), issuer = `https://oidc.vercel.com/${team}`;
      const key = alg === 'RS256' && await keyFor(kid, issuer);
      if (!key || !await crypto.subtle.verify(RSA, key, decode(signature), new TextEncoder().encode(`${head}.${body}`))) return false;
      const claims = read(body), seconds = now() / 1000;
      return claims.iss === issuer
        && claims.aud === `https://vercel.com/${team}`
        && claims.sub === `owner:${team}:project:${project}:environment:production`
        && claims.exp > seconds && claims.nbf <= seconds + 60;
    } catch (error) {
      if (!(error instanceof SyntaxError || error instanceof DOMException || error instanceof TypeError)) console.error(error.message);
      return false;
    }
  };
}
