// PHASE1-SS (11 Dec 2026): one stock source, end to end. The counter page talks to the REAL backend handler running in this
// process (node:sqlite with the real migrations, in-memory KV, a fake owner session). Nothing leaves the machine: requests to
// https://api.test are answered here, every other origin is blocked.
// First run sends the whole shelf; then a manual lot, a sale that is held back while the stock op goes first, a stock
// adjustment, and a shift closing. After each, the server total for the item equals the device's on-hand.
// Run: python3 -m http.server 8765 --bind 127.0.0.1 & node tests/ux/phase1-stock-sync.mjs
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { applyMigrations, loadMigrationsFromDir } from '../../backend/src/db/migrate.js';
import { handle } from '../../backend/src/index.js';
import { createTenant } from '../../backend/src/onboarding.js';
import { sha256Hex } from '../../backend/src/auth/auth.js';
import { stockOnHand } from '../../backend/src/sales/service.js';

const BASE = process.env.NOVA_URL || 'http://127.0.0.1:8765/';
const origin = new URL(BASE).origin;
const API = 'https://api.test';
const OUT = 'test-results/phase1-ss';
mkdirSync(OUT, { recursive: true });
const priceList = readFileSync(new URL('../../data/emergency-stock.json', import.meta.url), 'utf8');

const db = new DatabaseSync(':memory:');
db.exec('PRAGMA foreign_keys=ON');
await applyMigrations(db, await loadMigrationsFromDir(fileURLToPath(new URL('../../backend/migrations', import.meta.url))));
const mk = (sql, a = []) => ({ bind: (...x) => mk(sql, x), async first() { return db.prepare(sql).get(...a) ?? null; }, async all() { return { results: db.prepare(sql).all(...a) }; }, async run() { const r = db.prepare(sql).run(...a); return { meta: { changes: Number(r.changes) } }; }, get sql() { return sql; }, get a() { return a; } });
const D1 = { prepare: (s) => mk(s), async batch(list) { db.exec('BEGIN'); try { for (const s of list) db.prepare(s.sql).run(...s.a); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; } } };
const kvm = new Map();
const KV = { async get(k) { return kvm.has(k) ? kvm.get(k) : null; }, async put(k, v) { kvm.set(k, v); }, async delete(k) { kvm.delete(k); } };
const ENV = { NOVA_AUTH: '1', NOVA_SYNC: '1', NOVA_SALES_WRITES: '1', DB: D1, KV, NOVA_TENANT_ID: 'ten-a' };
const T = await createTenant(D1, { tenantId: 'ten-a', name: 'x', branches: ['b'], owner: { username: 'owner-a', password: 'pw-owner-a-12345' } });
const sc = { tenantId: 'ten-a', branchId: T.branchIds[0] };
const TOKEN = 'o'.repeat(40), nowS = () => Math.floor(Date.now() / 1000);
await KV.put('sess:' + (await sha256Hex(TOKEN)), JSON.stringify({ user: 'owner-a', role: 'owner', roles: ['Owner'], tenant: 'ten-a', tenantId: 'ten-a',
  tenantBranchIds: [sc.branchId], assignedBranchIds: [sc.branchId], activeBranchId: sc.branchId, expires: nowS() + 3600, refreshExpires: nowS() + 3600, reauthAt: nowS() }));

let holdSales = false, heldSales = 0, stockOps = 0, otherWrites = 0;
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, locale: 'ar-EG', serviceWorkers: 'block' });
await ctx.route('**/*', async (r) => {
  const q = r.request(), u = q.url();
  if (u.startsWith(API)) {
    const cors = { 'access-control-allow-origin': origin, 'access-control-allow-headers': 'authorization, content-type, x-request-id, idempotency-key', 'access-control-allow-methods': 'GET, POST, PUT, OPTIONS' };
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
    if (u.includes('/api/v1/sync/push')) {
      const ops = (JSON.parse(q.postData() || '{}').ops) || [];
      if (holdSales && ops.some((o) => !o.kind)) { heldSales++; return r.abort(); } // the sale waits (network failure for it only)
      stockOps += ops.filter((o) => o.entity === 'stock_set').length;
    }
    const res = await handle(new Request(u, { method: q.method(), headers: q.headers(), body: ['GET', 'HEAD'].includes(q.method()) ? undefined : q.postData() }), ENV);
    return r.fulfill({ status: res.status, headers: { ...Object.fromEntries(res.headers), ...cors }, body: await res.text() });
  }
  if (u.includes('/emergency/stock.json')) return r.fulfill({ status: 200, contentType: 'application/json', body: priceList });
  if (q.method() !== 'GET' && q.method() !== 'HEAD') { otherWrites++; return r.abort(); }
  return u.startsWith(origin) || u.startsWith('data:') || u.startsWith('blob:') ? r.continue() : r.abort();
});
await ctx.addInitScript(([tok, api]) => {
  try {
    if (!sessionStorage.getItem('ss-seeded')) { localStorage.clear(); sessionStorage.setItem('ss-seeded', '1'); localStorage.setItem('nova-rx-language', 'ar'); }
    localStorage.setItem('novaBackend.enabled', 'true');
    localStorage.setItem('novaBackend.url', api);
    sessionStorage.setItem('novaBackend.token', tok);
    localStorage.setItem('nova-rx-receipt-preview', '1');
  } catch (e) {}
  window.NOVA_STOCK_PROBE = true;
  window.print = function () {};
}, [TOKEN, API]);

const fails = [];
let shots = 0;
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('dialog', (d) => d.dismiss().catch(() => {}));
async function step(name, fn) {
  try { await fn(); console.log('  ok  ', name); }
  catch (e) {
    fails.push(name); console.log('  FAIL', name, '\n    ', String(e.message).split('\n').slice(0, 5).join('\n     '));
    try {
      const st = await page.evaluate(() => ({ outbox: JSON.parse(localStorage.getItem('nova.outbox') || '[]').map((e) => [e.key.slice(0, 24), e.payload.op || 'sale', e.status, e.lastError, (e.conflicts || []).map((c) => c.code).join()]).slice(-8), sync: localStorage.getItem('nova-rx-stock-sync-v1') && JSON.parse(localStorage.getItem('nova-rx-stock-sync-v1')).fullAt }));
      console.log('    state', JSON.stringify(st));
      const file = OUT + '/' + name.slice(0, 30).replace(/[^a-z0-9-]+/gi, '_') + '.jpg';
      await page.screenshot({ path: file, type: 'jpeg', quality: 55 });
      if (process.env.CI && shots < 2) { shots++; console.log('PHASE1SS-SHOT ' + name.slice(0, 30) + ' BEGIN\n' + readFileSync(file).toString('base64').replace(/.{1,2000}/g, '$&\n') + 'PHASE1SS-SHOT END'); }
    } catch (_) {}
  }
}
const devQty = (code) => page.evaluate((c) => { const s = window.novaStockSync.snapshot(); return s && s[c] ? s[c].qty : 0; }, code);
const allSent = () => page.evaluate(() => JSON.parse(localStorage.getItem('nova.outbox') || '[]').filter((e) => e.payload && e.payload.op === 'stock').every((e) => e.status === 'synced'));
async function serverEqualsDevice(code, label, timeout = 45000) {
  const t0 = Date.now(); let d, s;
  while (Date.now() - t0 < timeout) {
    d = await devQty(code); s = await stockOnHand(ENV, sc, code);
    if (s === d && await allSent()) return d;
    await page.waitForTimeout(1000);
  }
  throw new Error(label + ': server ' + s + ' vs device ' + d);
}

await page.goto(BASE + '#sale', { waitUntil: 'load' });
await page.waitForFunction(() => window.novaStock && window.NOVA_DEMO && window.NOVA_DEMO.products.length > 100 && window.novaStockSync, null, { timeout: 30000 });
const item = await page.evaluate(() => {
  const p = window.NOVA_DEMO.products.find((x) => x && x.barcode && x.price > 5 && /^[0-9]{6,}$/.test(String(x.barcode)));
  return { code: String(p.barcode), name: p.name };
});
console.log('PHASE1 one stock source (item ' + item.code + ')');

await step('opening stock (10 boxes) and the first full send: the server holds the same number for the item', async () => {
  const r = await page.evaluate((c) => window.novaStock.addLot({ barcode: c, lot: 'OPEN1', expiry: new Date(Date.now() + 600 * 864e5).toISOString().slice(0, 10), qty: 10 }), item.code);
  assert.ok(r && r.ok !== false, 'addLot ' + JSON.stringify(r));
  const q = await serverEqualsDevice(item.code, 'first run', 90000);
  assert.ok(q > 0, 'item has stock ' + q);
  const full = await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('nova-rx-stock-sync-v1') || '{}'); return !!s.fullAt; });
  assert.ok(full, 'the first full send is recorded');
  const nProducts = db.prepare("SELECT COUNT(DISTINCT product_id) AS n FROM inventory_movements WHERE ref_type='stock_set'").get().n;
  console.log('    products on the server after the first send: ' + nProducts);
});

await step('a manual lot (10 boxes) reaches the server by itself', async () => {
  const before = await devQty(item.code);
  await page.evaluate((c) => window.novaStock.addLot({ barcode: c, lot: 'MAN1', expiry: new Date(Date.now() + 400 * 864e5).toISOString().slice(0, 10), qty: 10 }), item.code);
  const after = await serverEqualsDevice(item.code, 'manual lot');
  assert.ok(after > before, 'went up ' + before + ' -> ' + after);
});

async function clickText(re) { await page.locator('button').filter({ hasText: re }).filter({ visible: true }).first().click({ timeout: 4000 }); }
async function nav(name) {
  await page.locator('.nova-tab[data-page="' + name + '"]').filter({ visible: true }).first().click({ timeout: 4000 })
    .catch(() => page.evaluate((p) => window.novaSwitchPage(p), name));
  await page.waitForTimeout(400);
}
await step('open the shift (the cashier sells only in an open shift)', async () => {
  const note = page.locator('#nxShiftNote');
  if (await note.isVisible().catch(() => false)) await note.click(); else await nav('shift');
  await page.waitForTimeout(500);
  await clickText(/^\s*افتح الوردية\s*$/);
  await page.waitForTimeout(300);
  await page.locator('#nsoWho').fill('منى'); // red-team R7: the cashier name is mandatory
  await page.locator('.nso-amt').fill('500');
  await page.locator('[role=dialog] button, .modal.active button').filter({ hasText: /^\s*افتح( الوردية)?\s*$/ }).filter({ visible: true }).first().click();
  await page.waitForTimeout(500);
  await nav('sale');
});

await step('a sale held back on the network, a stock change after it: the server still lands on the device number', async () => {
  holdSales = true;
  const before = await page.evaluate(() => window.novaSales.list().length);
  const s = page.locator('#mainSearchInput');
  await s.click(); await s.fill(item.code); await s.press('Enter');
  await page.waitForTimeout(300);
  await page.keyboard.press('F9'); await page.waitForTimeout(500); await page.keyboard.press('Enter');
  const sold = await page.waitForFunction((n) => window.novaSales.list().length > n, before, { timeout: 3000 }).then(() => true, () => false);
  if (!sold) {
    await page.locator('#btnCheckout').click({ timeout: 3000 }); await page.waitForTimeout(500);
    if (await page.evaluate(() => { const m = document.getElementById('checkoutModal'); return !!(m && m.classList.contains('active')); })) await page.keyboard.press('Enter');
    await page.waitForFunction((n) => window.novaSales.list().length > n, before, { timeout: 5000 });
  }
  await page.keyboard.press('Escape');
  await page.evaluate(() => { const r = document.getElementById('receiptModal'); if (r) r.classList.remove('active'); });
  // another stock change while the sale is still waiting
  await page.evaluate((c) => window.novaStock.addLot({ barcode: c, lot: 'MAN2', expiry: new Date(Date.now() + 500 * 864e5).toISOString().slice(0, 10), qty: 2 }), item.code);
  const t0 = Date.now();
  while (Date.now() - t0 < 30000 && !(await page.evaluate(() => JSON.parse(localStorage.getItem('nova.outbox') || '[]').some((e) => e.payload.op === 'stock' && e.status === 'synced' && (e.payload.pending || []).length)))) await page.waitForTimeout(1000);
  assert.ok(heldSales > 0, 'the sale push was held back');
  const pendingOp = await page.evaluate(() => JSON.parse(localStorage.getItem('nova.outbox') || '[]').filter((e) => e.payload.op === 'stock' && (e.payload.pending || []).length).pop());
  assert.ok(pendingOp && pendingOp.status === 'synced', 'stock op went first and listed the waiting sale');
  holdSales = false;
  await serverEqualsDevice(item.code, 'after the held sale', 60000);
  const saleOnServer = db.prepare("SELECT COUNT(*) AS n FROM inventory_movements WHERE kind='sale'").get().n;
  assert.ok(saleOnServer >= 1, 'the sale reached the server too');
});

await step('a stock adjustment (2 boxes out of a lot) reaches the server', async () => {
  const before = await devQty(item.code);
  await page.evaluate(() => window.novaLazy && window.novaLazy.load());
  await page.waitForFunction(() => window.novaItemCard && typeof window.novaItemCard.adjust === 'function', null, { timeout: 15000 });
  await page.evaluate(async (c) => {
    const k = window.novaStock.keyOf(window.NOVA_DEMO.products.find((x) => String(x.barcode) === c));
    const l = window.novaStock.lots(k).find((x) => x.lot === 'MAN1');
    await window.novaItemCard.adjust({ id: 'adj-test-1', reason: 'damaged', note: 'test', lines: [{ key: k, code: c, name: 'x', lot: l.lot, expiry: l.expiry, qty: 2, cost: 1 }] });
  }, item.code);
  const after = await serverEqualsDevice(item.code, 'adjustment');
  assert.ok(after < before, 'went down ' + before + ' -> ' + after);
});

await step('a shift closing sends the whole shelf again', async () => {
  const opsBefore = stockOps;
  const fullBefore = await page.evaluate(() => JSON.parse(localStorage.getItem('nova-rx-stock-sync-v1') || '{}').fullAt || 0);
  await page.evaluate(() => { const a = JSON.parse(localStorage.getItem('nova-rx-shift-closings-v1') || '[]'); a.push({ id: 'cl-test', at: Date.now(), expected: 0, counted: 0 }); localStorage.setItem('nova-rx-shift-closings-v1', JSON.stringify(a)); });
  await serverEqualsDevice(item.code, 'after closing');
  const t0 = Date.now();
  let fullAfter = fullBefore;
  while (Date.now() - t0 < 30000 && (fullAfter === fullBefore || stockOps === opsBefore)) {
    await page.waitForTimeout(1000);
    fullAfter = await page.evaluate(() => JSON.parse(localStorage.getItem('nova-rx-stock-sync-v1') || '{}').fullAt || 0);
  }
  assert.ok(fullAfter > fullBefore, 'a new full send after the closing');
  assert.ok(stockOps > opsBefore, 'it reached the server');
});

await step('server link off: nothing is sent', async () => {
  await page.evaluate(() => localStorage.setItem('novaBackend.enabled', 'false'));
  const n0 = await page.evaluate(() => JSON.parse(localStorage.getItem('nova.outbox') || '[]').length);
  await page.evaluate((c) => window.novaStock.addLot({ barcode: c, lot: 'MAN3', expiry: '2031-01-01', qty: 1 }), item.code);
  await page.waitForTimeout(4500);
  const n1 = await page.evaluate(() => JSON.parse(localStorage.getItem('nova.outbox') || '[]').length);
  assert.equal(n1, n0, 'no new op');
});

await step('no page errors, no other writes leave the page', async () => {
  assert.deepEqual(errors, []);
  assert.equal(otherWrites, 0);
});

await browser.close();
if (fails.length) throw new Error('phase1-stock-sync failed: ' + fails.join(' | '));
console.log('PHASE1 one stock source: all passed');
