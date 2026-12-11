// PHASE3 (11 Dec 2026): buying, end to end on the real backend handler in this process (same harness as phase2-shelf).
// One shortage rule everywhere: an item is short when its stock is under its own minimum, or (no minimum set) under 7 days
// of its last 30 days of sales. Items that never sold and have no minimum are not short.
// 5 items come in, 3 have sales, 1 has its own limit. The shortage list, the stock page chips and the purchases list must
// show the same 3 items. Then a supplier invoice is received for the shortage, paid in part, and 2 boxes go back to the
// supplier: stock, lot cost and the supplier balance must all follow. No order is ever sent to a supplier.
// Run: python3 -m http.server 8765 --bind 127.0.0.1 & node tests/ux/phase3-buying.mjs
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
import { autoAnswer } from './_dlg.mjs';

const BASE = process.env.NOVA_URL || 'http://127.0.0.1:8765/';
const origin = new URL(BASE).origin;
const API = 'https://api.test';
const OUT = 'test-results/phase3-buying';
mkdirSync(OUT, { recursive: true });
const priceList = readFileSync(new URL('../../data/emergency-stock.json', import.meta.url), 'utf8');
const purchasesHtml = readFileSync(new URL('../../purchases.html', import.meta.url), 'utf8');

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

let stockOps = 0, otherWrites = 0;
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, locale: 'ar-EG', serviceWorkers: 'block' });
await ctx.route('**/*', async (r) => {
  const q = r.request(), u = q.url();
  if (u.startsWith(API)) {
    const cors = { 'access-control-allow-origin': origin, 'access-control-allow-headers': 'authorization, content-type, x-request-id, idempotency-key', 'access-control-allow-methods': 'GET, POST, PUT, OPTIONS' };
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
    if (u.includes('/api/v1/sync/push')) {
      const ops = (JSON.parse(q.postData() || '{}').ops) || [];
            stockOps += ops.filter((o) => o.entity === 'stock_set').length;
    }
    const res = await handle(new Request(u, { method: q.method(), headers: q.headers(), body: ['GET', 'HEAD'].includes(q.method()) ? undefined : q.postData() }), ENV);
    return r.fulfill({ status: res.status, headers: { ...Object.fromEntries(res.headers), ...cors }, body: await res.text() });
  }
  if (u.includes('/emergency/stock.json')) return r.fulfill({ status: 200, contentType: 'application/json', body: priceList });
  if (u.startsWith(origin + '/purchases?') || u === origin + '/purchases') return r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: purchasesHtml });
  if (q.method() !== 'GET' && q.method() !== 'HEAD') { if (/\/api\/(suppliers|purchas|aumet|po)\b|cart|checkout|order/i.test(u)) supplierWrites++; else otherWrites++; return r.abort(); }
  return u.startsWith(origin) || u.startsWith('data:') || u.startsWith('blob:') ? r.continue() : r.abort();
});
await ctx.addInitScript(([tok, api]) => {
  try {
    if (!sessionStorage.getItem('p3-seeded')) { localStorage.clear(); sessionStorage.setItem('p3-seeded', '1'); localStorage.setItem('nova-rx-language', 'ar'); }
    localStorage.setItem('novaBackend.enabled', 'true');
    localStorage.setItem('novaBackend.url', api);
    sessionStorage.setItem('novaBackend.token', tok);
    localStorage.setItem('nova-rx-receipt-preview', '1');
  } catch (e) {}
  window.NOVA_STOCK_PROBE = true;
  window.print = function () {};
}, [TOKEN, API]);


let supplierWrites = 0;
const fails = [];
let shots = 0;
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('dialog', (d) => d.accept().catch(() => {}));
await autoAnswer(page);
async function step(name, fn) {
  try { await fn(); console.log('  ok  ', name); }
  catch (e) {
    fails.push(name); console.log('  FAIL', name, '\n    ', String(e.message).split('\n').slice(0, 8).join('\n     '));
    try {
      const file = OUT + '/' + name.slice(0, 30).replace(/[^a-z0-9-]+/gi, '_') + '.jpg';
      await page.screenshot({ path: file, type: 'jpeg', quality: 55 });
      if (process.env.CI && shots < 2) { shots++; console.log('PHASE3-SHOT ' + name.slice(0, 30) + ' BEGIN\n' + readFileSync(file).toString('base64').replace(/.{1,2000}/g, '$&\n') + 'PHASE3-SHOT END'); }
    } catch (_) {}
  }
}
async function nav(pageName) {
  await page.locator('.nova-tab[data-page="' + pageName + '"]').filter({ visible: true }).first().click({ timeout: 4000 })
    .catch(() => page.evaluate((p) => window.novaSwitchPage(p), pageName));
  await page.waitForTimeout(400);
}


// A sold 30 of 33, B never sold (2 left), C has its own limit 10/20 and 5 left, D sold 30 of 70, E sold its last 3.
// Expected: A short (3 < 7 days = 7), C short (5 < its 10), E short and out (0 < 1). B and D are not short.
const items = [
  { id: 'A', qty: 33, sold: 30, cost: 12 }, { id: 'B', qty: 2, sold: 0, cost: 8 }, { id: 'C', qty: 5, sold: 0, cost: 20 },
  { id: 'D', qty: 70, sold: 30, cost: 5 }, { id: 'E', qty: 3, sold: 3, cost: 30 },
].map((x, i) => ({ ...x, code: '622999000401' + i, name: 'صنف شراء ' + x.id, price: x.cost * 2 }));
const by = Object.fromEntries(items.map((x) => [x.id, x]));
const now = (code) => page.evaluate((c) => { const p = window.NOVA_DEMO.products.find((x) => String(x.barcode) === c); return p ? Number(window.novaStockNow(p)) : null; }, code);
const shortIds = () => page.evaluate((list) => list.filter((x) => { const p = window.NOVA_DEMO.products.find((y) => String(y.barcode) === x.code); return p && window.novaIsShort(p, window.novaStockNow(p)); }).map((x) => x.id), items);
let supId = null;
const acct = (fn, arg) => page.evaluate(([f, a, sid]) => {
  const A = window.NovaSupplierAccounts.createSupplierAccounts(localStorage, 'nova.supplierAccounts');
  if (f === 'balance') return A.balance(sid);
  if (f === 'pay') return A.pay({ id: 'p3-pay-1', supplierId: sid, amount: a });
  if (f === 'credit') return A.creditBalance(sid);
  return null;
}, [fn, arg, supId]);

await page.goto(BASE + '#sale', { waitUntil: 'load' });
await page.waitForFunction(() => window.novaStock && window.NOVA_DEMO && window.NOVA_DEMO.products.length > 100 && window.novaOpenCatalogImport && window.novaSales && window.novaIsShort, null, { timeout: 30000 });
console.log('PHASE3 buying: shortage rule, purchases list, receive, pay, supplier return');

await step('5 items come in, 3 of them sold this month, C has its own limit', async () => {
  const csv = ['الاسم,الباركود,سعر البيع,التكلفة,الرصيد,الصلاحية'].concat(items.map((x) => [x.name, x.code, x.price, x.cost, x.qty, '2029-06-15'].join(','))).join('\n');
  const r = await page.evaluate(async (text) => {
    await window.novaOpenCatalogImport();
    for (let i = 0; i < 50 && !window.novaOpeningImport; i++) await new Promise((res) => setTimeout(res, 200));
    const api = window.novaOpeningImport, model = await api.preview(text);
    if (model.issues.length) return { issues: model.issues };
    await api.confirm(model);
    document.getElementById('novaImportModal')?.remove();
    return { rows: model.rows.length };
  }, csv);
  assert.equal(r.rows, 5, JSON.stringify(r));
  const t0 = Date.now();
  while (Date.now() - t0 < 60000 && (await now(by.A.code)) !== 33) { await page.evaluate(() => window.novaOpeningImport.sync().catch(() => {})); await page.waitForTimeout(1500); }
  await page.evaluate(([list, cCode]) => {
    const P = (c) => window.NOVA_DEMO.products.find((x) => String(x.barcode) === c), K = (p) => window.novaStock.keyOf(p);
    const lim = JSON.parse(localStorage.getItem('nova-rx-item-limits-v1') || '{}'); lim[K(P(cCode))] = { min: 10, max: 20 };
    localStorage.setItem('nova-rx-item-limits-v1', JSON.stringify(lim));
    list.filter((x) => x.sold).forEach((x, i) => {
      const p = P(x.code);
      window.novaSales.add({ id: 'p3-sale-' + x.id, number: 'P3-' + (i + 1), at: new Date(Date.now() - (i + 1) * 36e5).toISOString(), status: 'final', source: 'TEST',
        customer: 'عميل نقدي', total: x.sold * x.price, lines: [{ key: K(p), barcode: x.code, name: x.name, qty: x.sold, price: x.price, unit: 'pack' }] }, { skipSync: true });
    });
  }, [items, by.C.code]);
  for (const x of items) assert.equal(await now(x.code), x.qty - x.sold, 'stock of ' + x.id);
});

await step('one rule: A, C and E are short; B (never sold) and D (plenty) are not', async () => {
  assert.deepEqual(await shortIds(), ['A', 'C', 'E']);
  const mins = await page.evaluate((list) => list.map((x) => { const p = window.NOVA_DEMO.products.find((y) => String(y.barcode) === x.code), r = window.novaReorderMin(p); return [x.id, r.min, r.max]; }), items);
  assert.deepEqual(mins, [['A', 7, 21], ['B', null, null], ['C', 10, 20], ['D', 7, 21], ['E', 1, 3]], 'min/max per item');
});

await step('the shortage list for buying has the same 3 items, lowest first', async () => {
  await page.evaluate(() => window.novaLazy && window.novaLazy.load());
  await page.waitForFunction(() => !!(window.novaItemLimits && window.novaItemLimits.reorder), null, { timeout: 15000 });
  const r = await page.evaluate((codes) => { const x = window.novaItemLimits.reorder(); return { mine: x.items.filter((i) => codes.includes(i.code)).map((i) => [i.code, i.stock, i.minStock, i.idealStock]), out: x.items.filter((i) => codes.includes(i.code) && i.stock <= 0).length }; }, items.map((x) => x.code));
  assert.deepEqual(r.mine, [[by.C.code, 5, 10, 20], [by.A.code, 3, 7, 21], [by.E.code, 0, 1, 3]]);
  assert.equal(r.out, 1, 'one of them is out');
});

await step('the stock page counts the same shortage', async () => {
  await nav('products');
  await page.waitForSelector('#novaStockChips [data-chip-count="low"]', { timeout: 8000 });
  const f = page.locator('#novaFilter'); if (await f.count()) { await f.fill('صنف شراء'); await page.waitForTimeout(700); }
  const c = await page.evaluate(() => { const g = (k) => { const b = document.querySelector('#novaStockChips [data-chip-count="' + k + '"]'); return b ? Number(String(b.textContent).replace(/[^\d]/g, '')) || 0 : null; }; return { low: g('low'), out: g('out') }; });
  assert.ok(c.low === 3 || (c.low || 0) + (c.out || 0) === 3, 'low/out chips on the 5 items: ' + JSON.stringify(c));
  const rowsLow = await page.locator('#novaPageView tr').filter({ hasText: 'صنف شراء' }).locator('[data-low="1"]').count();
  assert.equal(rowsLow, 3, 'three rows marked short');
});

await step('the purchases page lists A, C and E only, with order quantities up to the maximum', async () => {
  await page.evaluate(() => { const n = document.getElementById('novaPurchasesNav'); if (n) n.click(); });
  await page.waitForSelector('#novaPurFrame', { timeout: 8000 });
  const fr = page.frameLocator('#novaPurFrame');
  const frame = () => page.frames().find((f) => /\/purchases/.test(f.url()));
  const t0 = Date.now();
  while (Date.now() - t0 < 20000 && !frame()) await page.waitForTimeout(200);
  await frame().waitForFunction(() => document.body && /صنف شراء/.test(document.body.innerText), null, { timeout: 20000 }).catch(async () => {
    await frame().evaluate(() => typeof loadStock === 'function' && loadStock(true));
    await frame().waitForFunction(() => /صنف شراء/.test(document.body.innerText), null, { timeout: 10000 });
  });
  const txt = await frame().evaluate(() => document.body.innerText);
  for (const id of ['A', 'C', 'E']) assert.ok(txt.includes(by[id].name), id + ' is on the purchases list');
  for (const id of ['B', 'D']) assert.ok(!txt.includes(by[id].name), id + ' is not on the purchases list');
  const n = await frame().evaluate(() => Number(document.getElementById('countOutOfStock')?.textContent || 0) + Number(document.getElementById('countLowStock')?.textContent || 0));
  assert.ok(n >= 3, 'counters show at least the 3 items: ' + n);
  await page.evaluate(() => { const f = document.getElementById('novaPurFrame'); if (f) f.setAttribute('aria-hidden', 'true'); location.hash = '#sale'; });
  void fr;
});

await step('receive the supplier invoice: 18 boxes of A at 12.50', async () => {
  await page.evaluate(() => { location.hash = '#receiving'; });
  await page.waitForTimeout(500);
  await page.evaluate(() => window.novaLazy && window.novaLazy.load());
  await page.waitForFunction(() => !!window.NovaSupplierAccounts, null, { timeout: 15000 });
  const openBtn = page.locator('button').filter({ hasText: /^\s*استلام فاتورة\s*$/ }).filter({ visible: true });
  if (await openBtn.count()) await openBtn.first().click({ timeout: 8000 });
  else await page.locator('[data-rcv=new]').first().dispatchEvent('click');
  await page.locator('#rcvForm').waitFor({ timeout: 8000 });
  await page.locator('#rcvSup').selectOption({ index: 1 });
  await page.locator('#rcvInv').fill('P3-INV-1');
  const row = page.locator('.rcv-line').nth(0);
  await row.locator('[data-f=q]').fill(by.A.code);
  const pk = row.locator('[data-pick]').first(); await pk.waitFor({ timeout: 5000 }); await pk.click();
  await row.locator('[data-f=qty]').fill('18'); await row.locator('[data-f=cost]').fill('12.5');
  await row.locator('[data-f=exp]').fill('10/30'); await row.locator('[data-f=lot]').fill('P3A');
  await page.locator('#rcvOk').click();
  await page.locator('#rcvForm').waitFor({ state: 'detached', timeout: 8000 });
  assert.equal(await now(by.A.code), 21, 'A stock after receiving');
  const lot = await page.evaluate((code) => { const p = window.NOVA_DEMO.products.find((x) => String(x.barcode) === code), k = window.novaStock.keyOf(p); return JSON.stringify(JSON.parse(localStorage.getItem('nova-rx-lots-v1') || '[]').filter((l) => l.key === k && l.lot === 'P3A')); }, by.A.code);
  assert.ok(/12\.5/.test(lot), 'the new lot keeps its cost: ' + lot);
  supId = await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('nova.supplierAccounts') || '{}'); const m = JSON.stringify(s).match(/"supplierId":"([^"]+)"[^{}]*"ref":"P3-INV-1"|"ref":"P3-INV-1"[^{}]*"supplierId":"([^"]+)"/); return m ? (m[1] || m[2]) : null; });
  assert.ok(supId, 'the invoice is on a supplier account');
  assert.equal(await acct('balance'), 225, 'supplier balance = 18 x 12.50');
  assert.deepEqual(await shortIds(), ['C', 'E'], 'A is no longer short');
});

await step('pay the supplier 100: balance 125', async () => {
  await acct('pay', 100);
  assert.equal(await acct('balance'), 125);
});

await step('send 2 boxes of A back to the supplier: stock 19 and a credit of 25', async () => {
  await page.waitForFunction(() => !!(window.novaSupplierReturns && window.novaSupplierReturns.save), null, { timeout: 15000 });
  const r = await page.evaluate(async ([code, sid]) => {
    const p = window.NOVA_DEMO.products.find((x) => String(x.barcode) === code), k = window.novaStock.keyOf(p);
    const l = window.novaStock.lots(k).find((x) => x.lot === 'P3A');
    const s = JSON.parse(localStorage.getItem('nova.supplierAccounts') || '{}');
    const name = (s.suppliers && s.suppliers[sid] && s.suppliers[sid].name) || '';
    try { await window.novaSupplierReturns.save({ supplier: name, reason: 'تالف', note: 'phase3', lines: [{ key: k, code, name: p.name, lot: l.lot, expiry: l.expiry, qty: 2, cost: 12.5 }] }); return { ok: true, name }; }
    catch (e) { return { ok: false, err: String(e.message || e), name }; }
  }, [by.A.code, supId]);
  assert.ok(r.ok, JSON.stringify(r));
  assert.equal(await now(by.A.code), 19, 'A stock after the return');
  const bal = await acct('balance'), cr = await acct('credit');
  assert.ok(bal === 100 || cr === 25, 'the return is credited to the supplier: balance ' + bal + ', credit ' + cr);
});

await step('nothing was sent to a supplier, no page errors', async () => {
  assert.equal(supplierWrites, 0, 'no supplier cart or order calls');
  assert.equal(otherWrites, 0);
  assert.deepEqual(errors, []);
});

await browser.close();
if (fails.length) throw new Error('phase3-buying failed: ' + fails.join(' | '));
console.log('PHASE3-BUYING: all passed');
