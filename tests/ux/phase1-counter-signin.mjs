// PHASE1-SIGNIN (11 Dec 2026): the counter signs in with a staff name and password, and with "remember this device" it keeps
// reaching the server after the tab is closed and opened again. Real backend handler in this process (node:sqlite with the
// real migrations, in-memory KV); requests to https://api.test are answered here, every other origin is blocked.
// Run: python3 -m http.server 8765 --bind 127.0.0.1 & node tests/ux/phase1-counter-signin.mjs
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { applyMigrations, loadMigrationsFromDir } from '../../backend/src/db/migrate.js';
import { handle } from '../../backend/src/index.js';
import { createTenant } from '../../backend/src/onboarding.js';
import { sha256Hex } from '../../backend/src/auth/auth.js';

const BASE = process.env.NOVA_URL || 'http://127.0.0.1:8765/';
const origin = new URL(BASE).origin;
const API = 'https://api.test';
const OUT = 'test-results/phase1-signin';
mkdirSync(OUT, { recursive: true });

const db = new DatabaseSync(':memory:');
db.exec('PRAGMA foreign_keys=ON');
await applyMigrations(db, await loadMigrationsFromDir(fileURLToPath(new URL('../../backend/migrations', import.meta.url))));
const mk = (sql, a = []) => ({ bind: (...x) => mk(sql, x), async first() { return db.prepare(sql).get(...a) ?? null; }, async all() { return { results: db.prepare(sql).all(...a) }; }, async run() { const r = db.prepare(sql).run(...a); return { meta: { changes: Number(r.changes) } }; }, get sql() { return sql; }, get a() { return a; } });
const D1 = { prepare: (s) => mk(s), async batch(list) { db.exec('BEGIN'); try { for (const s of list) db.prepare(s.sql).run(...s.a); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; } } };
const kvm = new Map();
const KV = { async get(k) { return kvm.has(k) ? kvm.get(k) : null; }, async put(k, v) { kvm.set(k, v); }, async delete(k) { kvm.delete(k); } };
const ENV = { NOVA_AUTH: '1', NOVA_SYNC: '1', NOVA_SALES_WRITES: '1', DB: D1, KV, NOVA_TENANT_ID: 'ten-a' };
const PW = 'pw-owner-a-12345';
await createTenant(D1, { tenantId: 'ten-a', name: 'x', branches: ['b'], owner: { username: 'owner-a', password: PW } });

const calls = [];
let otherWrites = 0;
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, locale: 'ar-EG', serviceWorkers: 'block' });
await ctx.route('**/*', async (r) => {
  const q = r.request(), u = q.url();
  if (u.startsWith(API)) {
    const cors = { 'access-control-allow-origin': origin, 'access-control-allow-headers': 'authorization, content-type, x-request-id, idempotency-key', 'access-control-allow-methods': 'GET, POST, PUT, OPTIONS' };
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
    const res = await handle(new Request(u, { method: q.method(), headers: q.headers(), body: ['GET', 'HEAD'].includes(q.method()) ? undefined : q.postData() }), ENV);
    calls.push([new URL(u).pathname, res.status]);
    return r.fulfill({ status: res.status, headers: { ...Object.fromEntries(res.headers), ...cors }, body: await res.text() });
  }
  if (q.method() !== 'GET' && q.method() !== 'HEAD') { otherWrites++; return r.abort(); }
  return u.startsWith(origin) || u.startsWith('data:') || u.startsWith('blob:') ? r.continue() : r.abort();
});
await ctx.addInitScript((api) => {
  try {
    if (!localStorage.getItem('si-seeded')) { localStorage.clear(); localStorage.setItem('si-seeded', '1'); localStorage.setItem('nova-rx-language', 'ar'); }
    localStorage.setItem('novaBackend.enabled', 'true');
    localStorage.setItem('novaBackend.url', api);
  } catch (e) {}
  window.print = function () {};
}, API);

const fails = [];
let shots = 0;
const errors = [];
async function open() {
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('dialog', (d) => d.dismiss().catch(() => {}));
  await p.goto(BASE + '#sale', { waitUntil: 'load' });
  await p.waitForFunction(() => window.novaSwitchPage && window.novaBackendFlag && window.novaSync, null, { timeout: 20000 });
  return p;
}
async function step(p, name, fn) {
  try { await fn(); console.log('  ok  ', name); }
  catch (e) {
    fails.push(name); console.log('  FAIL', name, '\n    ', String(e.message).split('\n').slice(0, 5).join('\n     '));
    try {
      console.log('    calls', JSON.stringify(calls.slice(-8)));
      const file = OUT + '/' + name.slice(0, 30).replace(/[^a-z0-9-]+/gi, '_') + '.jpg';
      await p.screenshot({ path: file, type: 'jpeg', quality: 55 });
      if (process.env.CI && shots < 2) { shots++; console.log('PHASE1SI-SHOT ' + name.slice(0, 30) + ' BEGIN\n' + readFileSync(file).toString('base64').replace(/.{1,2000}/g, '$&\n') + 'PHASE1SI-SHOT END'); }
    } catch (_) {}
  }
}
async function settings(p) {
  await p.evaluate(() => window.novaSwitchPage('settings'));
  await p.evaluate(() => window.novaLazy && window.novaLazy.load());
  await p.waitForSelector('#novaCounterSignIn', { state: 'attached', timeout: 15000 });
  const link = p.locator('[data-set-sec="sync"]');
  if (await link.count()) await link.first().click();
  await p.waitForSelector('#novaCounterSignIn', { timeout: 5000 });
  await p.locator('#novaCounterSignIn').scrollIntoViewIfNeeded();
}
const sessions = () => [...kvm.keys()].filter((k) => k.startsWith('sess:')).length;
const pulled = (since) => calls.slice(since).filter(([path, s]) => path === '/api/v1/sync/pull' && s === 200).length;

console.log('PHASE1 counter sign-in (1366x768)');
const p1 = await open();

await step(p1, 'with the link on and nobody signed in, settings shows the sign-in form', async () => {
  await settings(p1);
  assert.equal(await p1.locator('#novaSignInState').getAttribute('data-state'), 'out');
  assert.equal(await p1.locator('#novaSignInForm input[name=trust]').isChecked(), true, 'remember is ticked by default');
});

await step(p1, 'a wrong password is refused with a plain message and no session', async () => {
  await p1.locator('#novaSignInForm input[name=username]').fill('owner-a');
  await p1.locator('#novaSignInForm input[name=password]').fill('wrong-password-1');
  await p1.locator('#novaSignInBtn').click();
  await p1.waitForFunction(() => /غلط/.test((document.getElementById('novaSignInMsg') || {}).textContent || ''), null, { timeout: 8000 });
  assert.equal(await p1.locator('#novaSignInForm input[name=password]').inputValue(), '', 'password box cleared');
  assert.equal(sessions(), 0);
});

await step(p1, 'the right password signs in, remembers the device, and the counter reaches the server', async () => {
  await p1.locator('#novaSignInForm input[name=password]').fill(PW);
  await p1.locator('#novaSignInBtn').click();
  await p1.waitForSelector('#novaSignInState[data-state="in"]', { timeout: 8000 });
  assert.match(await p1.locator('#novaSignInState').innerText(), /owner-a/);
  const st = await p1.evaluate(() => ({ tok: !!sessionStorage.getItem('novaBackend.token'), ls: !!localStorage.getItem('novaBackend.refresh'), ss: !!sessionStorage.getItem('novaBackend.refresh') }));
  assert.deepEqual(st, { tok: true, ls: true, ss: false });
  const n0 = calls.length;
  await p1.evaluate(() => window.novaSync.syncNow());
  assert.ok(pulled(n0) >= 1, 'pull answered 200');
});

const rt1 = await p1.evaluate(() => localStorage.getItem('novaBackend.refresh'));
await p1.close();

const n0 = calls.length;
const p2 = await open();
await step(p2, 'tab closed and opened again: the counter renews by itself and syncs', async () => {
  await p2.evaluate(() => window.novaSync.syncNow());
  const seen = calls.slice(n0).map(([path, s]) => path + ':' + s);
  assert.ok(seen.includes('/api/v1/auth/refresh:200'), 'renewed: ' + seen.join(' '));
  assert.ok(pulled(n0) >= 1, 'then the pull went through: ' + seen.join(' '));
  const after = await p2.evaluate(() => ({ tok: !!sessionStorage.getItem('novaBackend.token'), rt: localStorage.getItem('novaBackend.refresh') }));
  assert.ok(after.tok, 'new access token for this tab');
  assert.ok(after.rt && after.rt !== rt1, 'the refresh token rotated');
});

await step(p2, 'the old refresh token no longer works (single use)', async () => {
  const res = await handle(new Request(API + '/api/v1/auth/refresh', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ refresh_token: rt1 }) }), ENV);
  assert.equal(res.status, 401);
});

await step(p2, 'sign out clears the device and ends the server session', async () => {
  await settings(p2);
  await p2.waitForSelector('#novaSignInState[data-state="in"]', { timeout: 5000 });
  const tok = await p2.evaluate(() => sessionStorage.getItem('novaBackend.token'));
  await p2.locator('#novaSignOut').click();
  await p2.waitForSelector('#novaSignInState[data-state="out"]', { timeout: 8000 });
  const st = await p2.evaluate(() => ({ tok: sessionStorage.getItem('novaBackend.token'), rt: localStorage.getItem('novaBackend.refresh'), u: localStorage.getItem('novaBackend.user') }));
  assert.deepEqual(st, { tok: null, rt: null, u: null });
  assert.equal(kvm.has('sess:' + (await sha256Hex(tok))), false, 'server session gone');
});

await step(p2, 'without "remember", the sign-in lasts for this tab only', async () => {
  await p2.locator('#novaSignInForm input[name=username]').fill('owner-a');
  await p2.locator('#novaSignInForm input[name=password]').fill(PW);
  await p2.locator('#novaSignInForm input[name=trust]').uncheck();
  await p2.locator('#novaSignInBtn').click();
  await p2.waitForSelector('#novaSignInState[data-state="in"]', { timeout: 8000 });
  const st = await p2.evaluate(() => ({ ls: localStorage.getItem('novaBackend.refresh'), ss: !!sessionStorage.getItem('novaBackend.refresh') }));
  assert.deepEqual(st, { ls: null, ss: true });
});

await step(p2, 'English mode: the sign-in card has no Arabic left', async () => {
  await p2.evaluate(() => localStorage.setItem('nova-rx-language', 'en'));
  await p2.reload({ waitUntil: 'load' });
  await p2.waitForFunction(() => window.novaSwitchPage && window.novaBackendFlag && document.documentElement.lang === 'en', null, { timeout: 20000 });
  await settings(p2);
  const t = await p2.locator('#novaBackendCard').innerText();
  assert.ok(!/[؀-ۿ]/.test(t), 'Arabic in EN: ' + t);
  assert.match(t, /Signed in as/);
  await p2.evaluate(() => localStorage.setItem('nova-rx-language', 'ar'));
});

await step(p2, 'no page errors, no other writes leave the page, passwords never stored', async () => {
  assert.deepEqual(errors, []);
  assert.equal(otherWrites, 0);
  const dump = await p2.evaluate(() => JSON.stringify(Object.assign({}, localStorage)) + JSON.stringify(Object.assign({}, sessionStorage)));
  assert.ok(!dump.includes(PW) && !dump.includes('wrong-password-1'), 'a password was stored');
});

await browser.close();
if (fails.length) throw new Error('phase1-counter-signin failed: ' + fails.join(' | '));
console.log('PHASE1 counter sign-in: all passed');
