// The card store: a small service in front of the D1 database. Only the site may call it.
import { validateDesign, checkSlug, normalizeName } from '../public/js/design.js';
import { siteChecker } from './identity.js';

const isSite = siteChecker();

const MAX_BODY = 16_000;
// No 0/O, 1/I/L: codes get read aloud and typed by hand.
const ALPHABET = '23456789abcdefghjkmnpqrstuvwxyz';

const json = (body, status = 200) =>
  Response.json(body, { status, headers: { 'cache-control': 'no-store' } });
const refuse = (status, message, field) => json({ error: message, field }, status);

function randomCode() {
  let code = '';
  while (code.length < 6) {
    const [byte] = crypto.getRandomValues(new Uint8Array(1));
    if (byte < 248) code += ALPHABET[byte % 31]; // 248 = 8 × 31, so every letter is equally likely
  }
  return code;
}

const nameExists = async (env, name) =>
  Boolean(await env.DB.prepare('SELECT 1 AS found FROM names WHERE name = ?').bind(name).first());

async function createCard(request, env) {
  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    return refuse(415, 'ส่งข้อมูลผิดรูปแบบ');
  }
  const visitor = request.headers.get('x-visitor') ?? 'unknown'; // set by the site, the only caller let in
  if (!(await env.CREATE_LIMIT.limit({ key: visitor })).success) {
    return refuse(429, 'ทำการ์ดเร็วไปนิด รอสักหนึ่งนาทีแล้วลองใหม่นะ');
  }

  const text = await request.text();
  if (text.length > MAX_BODY) return refuse(413, 'ข้อมูลการ์ดใหญ่เกินไป');
  let body;
  try { body = JSON.parse(text); } catch { return refuse(400, 'ส่งข้อมูลผิดรูปแบบ'); }

  const checked = validateDesign(body?.design);
  if (!checked.ok) return refuse(400, checked.message, checked.field);

  let slug = null;
  if (body.slug) {
    const result = checkSlug(body.slug);
    if (!result.ok) return refuse(400, result.message, 'slug');
    slug = result.name;
  }

  const addName = env.DB.prepare('INSERT INTO names (name, code) VALUES (?, ?)');
  for (let attempt = 0; attempt < 4; attempt++) {
    if (slug && await nameExists(env, slug)) return refuse(409, 'ชื่อนี้มีคนใช้แล้ว ลองชื่ออื่นนะ', 'slug');
    const code = randomCode();
    if (code === slug) continue;
    try {
      await env.DB.batch([
        env.DB.prepare('INSERT INTO cards (code, design) VALUES (?, ?)').bind(code, JSON.stringify(checked.design)),
        addName.bind(code, code),
        ...(slug ? [addName.bind(slug, code)] : []),
      ]);
      const shown = code.toUpperCase();
      return json({ code: shown, name: slug ?? shown }, 201);
    } catch (error) {
      // Someone took the same code or name a moment earlier: go round again.
      if (!/UNIQUE constraint/i.test(String(error?.message))) throw error;
    }
  }
  return refuse(503, 'ระบบยุ่งอยู่ ลองอีกครั้งนะ');
}

async function readCard(name, env) {
  const row = name && await env.DB
    .prepare('SELECT cards.design FROM names JOIN cards ON cards.code = names.code WHERE names.name = ?')
    .bind(name).first();
  return row ? json({ design: JSON.parse(row.design) }) : refuse(404, 'ไม่พบการ์ดใบนี้');
}

const digest = async (text) =>
  new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))).join();

// CARD_KEY exists only when running on one computer (tools/dev.js); online, the site proves who it is.
// Comparing digests keeps the time taken from hinting at how much of a guess was right.
async function allowed(request, env) {
  const header = request.headers.get('authorization') ?? '';
  if (env.CARD_KEY && await digest(header) === await digest(`Bearer ${env.CARD_KEY}`)) return true;
  return header.startsWith('Bearer ') && isSite(header.slice(7), env.SITE_TEAM, env.SITE_PROJECT);
}

function nameIn(pathname) {
  try { return normalizeName(decodeURIComponent(pathname)); } catch { return ''; }
}

export default {
  async fetch(request, env) {
    if (!(await allowed(request, env))) return refuse(401, 'ไม่มีสิทธิ์');
    const { pathname } = new URL(request.url);
    if (pathname === '/api/cards' && request.method === 'POST') return createCard(request, env);
    if (request.method === 'GET') {
      if (pathname.startsWith('/api/cards/')) return readCard(nameIn(pathname), env);
      if (pathname.startsWith('/api/names/')) return json({ exists: await nameExists(env, nameIn(pathname)) });
    }
    return refuse(404, 'ไม่พบ');
  },
};
