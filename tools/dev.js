// Runs the whole site on this computer: pages and functions here on 8787, the card store on 8788.
// Extra arguments go to wrangler, e.g. --persist-to <folder>.
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { extname } from 'node:path';

const key = randomUUID(); // fresh each run, never leaves this computer
Object.assign(process.env, { CARD_API: 'http://127.0.0.1:8788', CARD_KEY: key });
const store = spawn(process.execPath, ['node_modules/wrangler/bin/wrangler.js', 'dev', '--port', '8788', '--var', `CARD_KEY:${key}`, ...process.argv.slice(2)], { stdio: ['ignore', 'inherit', 'inherit'] });
store.on('exit', (code) => process.exit(code ?? 1));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => store.kill());
process.on('exit', () => store.kill());

const site = await import('../src/site.js');
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png' };
const root = new URL('../public/', import.meta.url);

async function file(pathname) {
  for (const path of pathname === '/' ? ['/index.html'] : [pathname, `${pathname}.html`]) {
    const url = new URL(`.${path}`, root), type = TYPES[extname(path)];
    if (!type || !url.href.startsWith(root.href)) continue;
    try { return new Response(await readFile(url), { headers: { 'content-type': `${type}; charset=utf-8`, 'cache-control': 'no-store' } }); } catch { /* try the next one */ }
  }
}

async function answer(request) {
  const { pathname } = new URL(request.url);
  if (pathname === '/api/cards' && request.method === 'POST') return site.createCard(request, process.env);
  if (request.method !== 'GET') return new Response('', { status: 405 });
  if (/^\/api\/names\/[^/]+$/.test(pathname)) return site.checkName(request, process.env);
  return await file(pathname) ?? (/^\/[^/.]+$/.test(pathname) ? site.showCard(request, process.env) : new Response('ไม่พบ', { status: 404 }));
}

createServer(async (req, res) => {
  try {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const out = await answer(new Request(`http://${req.headers.host}${req.url}`, {
      method: req.method === 'HEAD' ? 'GET' : req.method,
      headers: { 'content-type': req.headers['content-type'] ?? '', 'x-real-ip': req.socket.remoteAddress ?? '' },
      body: chunks.length ? Buffer.concat(chunks) : undefined,
    }));
    res.writeHead(out.status, Object.fromEntries(out.headers));
    res.end(Buffer.from(await out.arrayBuffer()));
  } catch (error) {
    console.error(error);
    res.writeHead(500).end();
  }
}).listen(8787, '127.0.0.1', () => console.log('site: http://localhost:8787'));
