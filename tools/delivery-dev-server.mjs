#!/usr/bin/env node
// DLV-02 local server (owner 2026-11-30: work offline first). Runs the REAL Worker code (backend/src/index.js handle())
// on Node with node:sqlite standing in for D1 and a small file-backed map for KV, and serves the app files next to it:
//   /            -> NOVA Rx (index.html), the «التوصيل» page talks to /api/v1/dlv/* on this same origin
//   /delivery/   -> the driver web app
// Data lives in .nova/delivery-dev/ (git-ignored). Nothing leaves this machine; no Cloudflare, no deploy.
// Usage: node tools/delivery-dev-server.mjs [--port 8780] [--lan]      (--lan: phones on the same Wi-Fi can open it)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { applyMigrations, loadMigrationsFromDir } from '../backend/src/db/migrate.js';
import { handle } from '../backend/src/index.js';
import { sha256Hex } from '../backend/src/auth/auth.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const PORT = Number(arg('--port', process.env.PORT || 8780));
const LAN = process.argv.includes('--lan');
const DATA = path.join(ROOT, '.nova', 'delivery-dev');
fs.mkdirSync(DATA, { recursive: true });

const sql = new DatabaseSync(process.argv.includes('--memory') ? ':memory:' : path.join(DATA, 'nova-dev.sqlite'));
const clean = (a) => a.map((v) => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v));
const D1 = {
  prepare: (q) => {
    const bound = (args) => ({
      async all() { return { results: sql.prepare(q).all(...clean(args)) }; },
      async first() { return sql.prepare(q).get(...clean(args)) ?? null; },
      async run() { const r = sql.prepare(q).run(...clean(args)); return { success: true, meta: { changes: Number(r.changes) } }; },
    });
    return { bind: (...a) => bound(a), ...bound([]) };
  },
  async exec(q) { sql.exec(q); return { success: true }; },
};
// migrations: same files Cloudflare applies
await applyMigrations({ exec: async (q) => sql.exec(q), prepare: (q) => ({ all: () => sql.prepare(q).all(), run: (...a) => sql.prepare(q).run(...a) }) },
  await loadMigrationsFromDir(path.join(ROOT, 'backend', 'migrations')));

const KVF = path.join(DATA, 'kv.json');
const kvm = new Map(Object.entries(fs.existsSync(KVF) ? JSON.parse(fs.readFileSync(KVF, 'utf8') || '{}') : {}));
const saveKv = () => fs.writeFileSync(KVF, JSON.stringify(Object.fromEntries(kvm)));
const KV = {
  async get(k) { return kvm.has(k) ? kvm.get(k) : null; },
  async put(k, v) { kvm.set(k, v); saveKv(); },
  async delete(k) { kvm.delete(k); saveKv(); },
};
const env = { NOVA_ENV: 'dev', NOVA_DELIVERY: '1', NOVA_TENANT_ID: 'default', NOVA_BRANCH_ID: 'main', DB: D1, KV };

// dev-only staff session for the pharmacy screen on this computer (the real app signs in through /api/v1/auth)
async function staffToken() {
  const tok = 'dev' + crypto.randomBytes(20).toString('hex'), at = Math.floor(Date.now() / 1000);
  await KV.put('sess:' + (await sha256Hex(tok)), JSON.stringify({ user: 'owner', role: 'owner', roles: ['Owner'], tenantId: 'default',
    tenantBranchIds: ['main'], assignedBranchIds: ['main'], activeBranchId: 'main', expires: at + 86400, refreshExpires: at + 86400, reauthAt: at }));
  return tok;
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.jpg': 'image/jpeg' };
const isLocal = (req) => ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
    if (url.pathname.startsWith('/api/')) {
      const chunks = []; for await (const c of req) chunks.push(c);
      const body = chunks.length ? Buffer.concat(chunks) : undefined;
      const r = await handle(new Request(url.href, { method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : body }), env);
      res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer())); return;
    }
    if (url.pathname === '/dev/staff-token') {
      if (!isLocal(req)) { res.writeHead(403).end('local only'); return; }
      res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify({ token: await staffToken() })); return;
    }
    let p = decodeURIComponent(url.pathname);
    if (p.endsWith('/')) p += 'index.html';
    let f = path.resolve(ROOT, '.' + p);
    if (!path.extname(f) && !fs.existsSync(f) && fs.existsSync(f + '.html')) f += '.html'; // /purchases -> purchases.html like the Worker
    if (!f.startsWith(ROOT + path.sep) || /[\\/]\.(nova|git)([\\/]|$)/.test(f.slice(ROOT.length)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404).end('not found'); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache' });
    fs.createReadStream(f).pipe(res);
  } catch (e) {
    res.writeHead(500, { 'content-type': 'text/plain' }); res.end('dev server error');
    console.error(e);
  }
});
server.listen(PORT, LAN ? '0.0.0.0' : '127.0.0.1', () => {
  console.log('NOVA delivery dev server: http://127.0.0.1:' + PORT + '/  (driver app: /delivery/)');
  if (LAN) for (const list of Object.values(os.networkInterfaces())) for (const a of list || []) if (a.family === 'IPv4' && !a.internal) console.log('  phone on the same Wi-Fi: http://' + a.address + ':' + PORT + '/delivery/');
});
