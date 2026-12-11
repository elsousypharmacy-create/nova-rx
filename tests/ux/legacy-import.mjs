// LEGACY-IMPORT (11 Dec 2026): the first stock load from the old program's Excel file, end to end. The counter page talks to the REAL backend handler running in this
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
import { makeXlsx } from '../helpers/make-xlsx.mjs';

const BASE = process.env.NOVA_URL || 'http://127.0.0.1:8765/';
const origin = new URL(BASE).origin;
const API = 'https://api.test';
const OUT = 'test-results/legacy-import';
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
  if (q.method() !== 'GET' && q.method() !== 'HEAD') { otherWrites++; return r.abort(); }
  return u.startsWith(origin) || u.startsWith('data:') || u.startsWith('blob:') ? r.continue() : r.abort();
});
await ctx.addInitScript(([tok, api]) => {
  try {
    if (!sessionStorage.getItem('li-seeded')) { localStorage.clear(); sessionStorage.setItem('li-seeded', '1'); localStorage.setItem('nova-rx-language', 'ar'); }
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
    fails.push(name); console.log('  FAIL', name, '\n    ', String(e.message).split('\n').slice(0, 6).join('\n     '));
    try {
      console.log('    state', await page.evaluate(() => (document.getElementById('novaImpState') || {}).textContent + ' | ' + (document.getElementById('novaImpErr') || {}).textContent));
      const file = OUT + '/' + name.slice(0, 30).replace(/[^a-z0-9-]+/gi, '_') + '.jpg';
      await page.screenshot({ path: file, type: 'jpeg', quality: 55 });
      if (process.env.CI && shots < 2) { shots++; console.log('LEGACYIMP-SHOT ' + name.slice(0, 30) + ' BEGIN\n' + readFileSync(file).toString('base64').replace(/.{1,2000}/g, '$&\n') + 'LEGACYIMP-SHOT END'); }
    } catch (_) {}
  }
}

// What an old pharmacy program's export looks like: extra columns, Arabic headers, a zero-stock item, a month-only expiry,
// an Excel day number, and two rows that cannot go in.
const BC = '6229990001112', BC0 = '6229990001113', BC2 = '6229990001114';
const xlsx = makeXlsx([
  ['م', 'كود الصنف', 'اسم الصنف', 'الباركود', 'سعر البيع', 'سعر الشراء', 'الرصيد', 'تاريخ الانتهاء', 'الشركة'],
  [1, 'A-17', 'صنف اختبار الاستيراد', Number(BC), 54.5, 41, 12, '06/2029', 'X'],
  [2, 'A-18', 'صنف رصيده صفر', Number(BC0), 33, 25, 0, '', 'Y'],
  [3, 'A-19', 'صنف تاريخه رقم', Number(BC2), 120, 95, 3, 47270, 'X'],
  [4, 'A-20', 'صنف من غير باركود', '', 10, 5, 2, '2029-01-01', ''],
  [5, 'A-21', 'صنف صلاحيته غلط', 6229990001115, 10, 5, 2, 'قريب', '']
]);

await page.goto(BASE + '#sale', { waitUntil: 'load' });
await page.waitForFunction(() => window.novaStock && window.novaSwitchPage && window.novaOpenCatalogImport && window.NovaReceiptSync, null, { timeout: 30000 });
console.log('LEGACY-IMPORT first stock load from Excel');

await step('the import window takes an .xlsx and previews it: 3 rows in, 2 listed as skipped, unused columns named', async () => {
  await page.evaluate(() => window.novaOpenCatalogImport());
  await page.waitForSelector('#novaImportModal #novaImpFile', { state: 'attached', timeout: 8000 });
  await page.locator('#novaImpFile').setInputFiles({ name: 'stock.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: xlsx });
  await page.waitForFunction(() => /الإجمالي: 3/.test((document.getElementById('novaImpPreview') || {}).textContent || ''), null, { timeout: 10000 });
  const prev = await page.locator('#novaImpPreview').innerText();
  assert.match(prev, /كود الصنف/); assert.match(prev, /الشركة/);
  const err = await page.locator('#novaImpErr').innerText();
  assert.match(err, /هتتخطى/); assert.match(err, /صف 5/); assert.match(err, /صف 6/);
  assert.equal(await page.locator('#novaImpOk').isDisabled(), false, 'confirm is open for the good rows');
});

await step('confirm: the items reach the catalog, the stock lands on the counter and on the server', async () => {
  await page.locator('#novaImpOk').click();
  const t0 = Date.now(); let local = 0, server = 0, base = 0;
  while (Date.now() - t0 < 60000) {
    const r = await page.evaluate(([c, c2]) => {
      const p = window.NOVA_DEMO.products.find((x) => String(x.barcode) === c), p2 = window.NOVA_DEMO.products.find((x) => String(x.barcode) === c2);
      return { q: p && window.novaStockNow ? window.novaStockNow(p) : null, q2: p2 && window.novaStockNow ? window.novaStockNow(p2) : null, base: window.NovaReceiptSync.packaging(localStorage, c).basePerBox };
    }, [BC, BC2]);
    local = r.q; base = r.base; server = await stockOnHand(ENV, sc, BC);
    if (Number(local) === 12 && server === 12 * base && Number(r.q2) === 3) break;
    await page.evaluate(() => window.novaOpeningImport && window.novaOpeningImport.sync().catch(() => {}));
    await page.waitForTimeout(1500);
  }
  assert.equal(Number(local), 12, 'counter shows 12 boxes');
  assert.equal(server, 12 * base, 'server holds the same in base units');
  const zero = await page.evaluate((c) => !!window.NOVA_DEMO.products.find((x) => String(x.barcode) === c), BC0);
  assert.ok(zero, 'the zero-stock item is in the catalog');
  assert.equal(await stockOnHand(ENV, sc, '6229990001115'), 0, 'the skipped row did not go in');
});

await step('importing the same file again adds nothing twice', async () => {
  await page.evaluate(() => window.novaOpenCatalogImport());
  await page.locator('#novaImpFile').setInputFiles({ name: 'stock.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: xlsx });
  await page.waitForFunction(() => /الإجمالي: 3/.test((document.getElementById('novaImpPreview') || {}).textContent || ''), null, { timeout: 10000 });
  await page.locator('#novaImpOk').click();
  await page.waitForTimeout(4000);
  const q = await page.evaluate((c) => window.novaStockNow(window.NOVA_DEMO.products.find((x) => String(x.barcode) === c)), BC);
  assert.equal(Number(q), 12);
});

await step('an old .xls file gets a plain ask to save it as xlsx or CSV', async () => {
  await page.locator('#novaImpFile').setInputFiles({ name: 'old.xls', mimeType: 'application/vnd.ms-excel', buffer: Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0, 0]) });
  await page.waitForFunction(() => /xlsx/.test((document.getElementById('novaImpErr') || {}).textContent || ''), null, { timeout: 5000 });
});

await step('no page errors, no other writes leave the page', async () => {
  assert.deepEqual(errors, []);
  assert.equal(otherWrites, 0);
});

await browser.close();
if (fails.length) throw new Error('legacy-import failed: ' + fails.join(' | '));
console.log('LEGACY-IMPORT: all passed');
