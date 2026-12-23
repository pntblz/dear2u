// What the website does on the server: pass requests on to the card store, and build a card's page.
import { readFileSync } from 'node:fs';
import { normalizeName } from '../public/js/design.js';

const template = readFileSync(new URL('../public/card.html', import.meta.url), 'utf8');
const AWAY = 'ที่เก็บการ์ดไม่ตอบ รอสักครู่แล้วลองใหม่นะ';

// Answers null when the store cannot be reached, is broken, or does not recognise us.
async function ask(path, request, env, send, { headers, ...init } = {}) {
  const identity = request.headers.get('x-vercel-oidc-token') ?? env.CARD_KEY; // the key is for local use only
  try {
    const res = await send(env.CARD_API + path, {
      ...init,
      headers: { ...headers, authorization: `Bearer ${identity}` },
      signal: AbortSignal.timeout(8000),
    });
    if (res.status === 401 || (res.status >= 500 && res.status !== 503)) {
      console.error('card store answered', res.status);
      return null;
    }
    return res;
  } catch (error) {
    console.error('card store unreachable:', error.message);
    return null;
  }
}

async function pass(res) {
  const headers = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
  if (!res) return new Response(JSON.stringify({ error: AWAY }), { status: 503, headers });
  return new Response(await res.text(), { status: res.status, headers });
}

export async function createCard(request, env, send = fetch) {
  return pass(await ask('/api/cards', request, env, send, {
    method: 'POST',
    headers: {
      'content-type': request.headers.get('content-type') ?? '',
      'x-visitor': request.headers.get('x-real-ip') ?? 'unknown', // Vercel sets this itself; visitors cannot
    },
    body: await request.text(),
  }));
}

// The name is the last part of the address, or ?name= when the host has rewritten the address.
function nameFrom(request) {
  const url = new URL(request.url);
  const asked = url.searchParams.get('name');
  if (asked !== null) return normalizeName(asked);
  try { return normalizeName(decodeURIComponent(url.pathname)); } catch { return ''; }
}

export async function checkName(request, env, send = fetch) {
  return pass(await ask(`/api/names/${encodeURIComponent(nameFrom(request))}`, request, env, send));
}

const escapeHtml = (s) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const page = (html, status) => new Response(html, {
  status,
  headers: {
    'content-type': 'text/html; charset=utf-8',
    'cache-control': 'no-store',
    'x-robots-tag': 'noindex',
    'referrer-policy': 'no-referrer',
  },
});

const awayPage = `<!doctype html>
<html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>เปิดการ์ดไม่ได้ชั่วคราว</title><link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Niramit:wght@400;600&family=Trirong:ital,wght@1,400&display=swap">
<link rel="stylesheet" href="/css/site.css"></head>
<body><main class="missing"><section class="panel choice"><h1>เปิดการ์ดไม่ได้ชั่วคราว</h1>
<p>การ์ดยังอยู่ แต่ตอนนี้ระบบไม่ตอบ รอสักครู่แล้วลองใหม่นะ</p><a class="btn" href="">ลองใหม่</a></section></main></body></html>`;

export async function showCard(request, env, send = fetch) {
  const name = nameFrom(request);
  const res = name ? await ask(`/api/cards/${encodeURIComponent(name)}`, request, env, send) : { status: 404 };
  if (!res || (res.status !== 200 && res.status !== 404)) return page(awayPage, 503);

  const design = res.status === 200 ? (await res.json()).design : null;
  const title = design
    ? `มีการ์ดปีใหม่ถึง${design.to ? ` ${design.to}` : 'คุณ'}`
    : 'ไม่พบการ์ดใบนี้';
  const meta = [
    `<title>${escapeHtml(title)}</title>`,
    `<meta property="og:title" content="${escapeHtml(title)}">`,
    '<meta property="og:description" content="แตะเพื่อเปิดอ่าน">',
    `<meta property="og:image" content="${new URL(request.url).origin}/og.png">`,
    '<meta name="twitter:card" content="summary_large_image">',
  ].join('\n');
  const data = JSON.stringify(design).replace(/</g, '\\u003c');
  return page(template
    .replace('<!--CARD_META-->', () => meta)
    .replace('<!--CARD_DATA-->', () => `<script type="application/json" id="card-data">${data}</script>`), design ? 200 : 404);
}
