// PHASE2 (11 Dec 2026): the shelf rehearsal from the completion plan, end to end against the REAL backend handler running in this
// process (node:sqlite with the real migrations, in-memory KV, a fake owner session). Nothing leaves the machine.
// 20 items come in from the old program's file, a blind count finds one short and one over, then 3 sales, a receipt of 2 items
// and 1 return. After all of it: every item's stock equals the hand count, the item card's movements add up to the stock and
// say who did what, the near-expiry list is right, and the server holds the same numbers.
// Run: python3 -m http.server 8765 --bind 127.0.0.1 & node tests/ux/phase2-shelf.mjs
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
const OUT = 'test-results/phase2-shelf';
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
    if (!sessionStorage.getItem('p2-seeded')) { localStorage.clear(); sessionStorage.setItem('p2-seeded', '1'); localStorage.setItem('nova-rx-language', 'ar'); }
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
page.on('dialog', (d) => d.accept().catch(() => {}));
await autoAnswer(page);
async function step(name, fn) {
  try { await fn(); console.log('  ok  ', name); }
  catch (e) {
    fails.push(name); console.log('  FAIL', name, '\n    ', String(e.message).split('\n').slice(0, 8).join('\n     '));
    try {
      const file = OUT + '/' + name.slice(0, 30).replace(/[^a-z0-9-]+/gi, '_') + '.jpg';
      await page.screenshot({ path: file, type: 'jpeg', quality: 55 });
      if (process.env.CI && shots < 2) { shots++; console.log('PHASE2-SHOT ' + name.slice(0, 30) + ' BEGIN\n' + readFileSync(file).toString('base64').replace(/.{1,2000}/g, '$&\n') + 'PHASE2-SHOT END'); }
    } catch (_) {}
  }
}
async function nav(pageName) {
  await page.locator('.nova-tab[data-page="' + pageName + '"]').filter({ visible: true }).first().click({ timeout: 4000 })
    .catch(() => page.evaluate((p) => window.novaSwitchPage(p), pageName));
  await page.waitForTimeout(400);
}

// The shelf: 20 items. Items 1-3 run out within 90 days, item 4 in 120 days, the rest in 2029.
const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const items = Array.from({ length: 20 }, (_, i) => {
  const n = i + 1;
  return { n, code: '62299900030' + String(n).padStart(2, '0'), name: 'صنف رف التجربة ' + n, price: 20 + n, cost: 10 + n, qty: 4 + n,
    expiry: n <= 3 ? day(30 + n * 15) : n === 4 ? day(120) : '2029-' + String((n % 12) + 1).padStart(2, '0') + '-15' };
});
const expected = Object.fromEntries(items.map((it) => [it.code, it.qty]));
const it = (n) => items[n - 1];
const now = (code) => page.evaluate((c) => { const p = window.NOVA_DEMO.products.find((x) => String(x.barcode) === c); return p ? Number(window.novaStockNow(p)) : null; }, code);
const allNow = () => page.evaluate((codes) => codes.map((c) => { const p = window.NOVA_DEMO.products.find((x) => String(x.barcode) === c); return p ? Number(window.novaStockNow(p)) : null; }), items.map((x) => x.code));
async function matchesHand(label) {
  const got = await allNow();
  const bad = items.map((x, i) => [x.n, expected[x.code], got[i]]).filter(([, e, g]) => e !== g);
  assert.deepEqual(bad, [], label + ': [item, hand count, NOVA] that differ');
}

await page.goto(BASE + '#sale', { waitUntil: 'load' });
await page.waitForFunction(() => window.novaStock && window.NOVA_DEMO && window.NOVA_DEMO.products.length > 100 && window.novaOpenCatalogImport && window.novaSales, null, { timeout: 30000 });
console.log('PHASE2 shelf rehearsal: 20 items, count, 3 sales, receipt of 2, 1 return');

await step('20 items come in from the old program file', async () => {
  const csv = ['الاسم,الباركود,سعر البيع,التكلفة,الرصيد,الصلاحية'].concat(items.map((x) => [x.name, x.code, x.price, x.cost, x.qty, x.expiry].join(','))).join('\n');
  const r = await page.evaluate(async (text) => {
    await window.novaOpenCatalogImport();
    for (let i = 0; i < 50 && !window.novaOpeningImport; i++) await new Promise((res) => setTimeout(res, 200));
    const api = window.novaOpeningImport, model = await api.preview(text);
    if (model.issues.length) return { issues: model.issues };
    await api.confirm(model);
    document.getElementById('novaImportModal')?.remove();
    return { rows: model.rows.length };
  }, csv);
  assert.equal(r.rows, 20, JSON.stringify(r));
  const t0 = Date.now(); let got = [];
  while (Date.now() - t0 < 60000) {
    got = await allNow();
    if (got.every((g, i) => g === items[i].qty)) break;
    await page.evaluate(() => window.novaOpeningImport.sync().catch(() => {}));
    await page.waitForTimeout(1500);
  }
  await matchesHand('after the import');
});

let countId = null;
await step('blind count of the shelf: item 5 is one short, item 6 has two more', async () => {
  await nav('products');
  await page.evaluate(() => window.novaLazy && window.novaLazy.load());
  await page.waitForFunction(() => !!(window.novaStockCount && window.novaItemCard), null, { timeout: 15000 });
  const r = await page.evaluate(async ([list, c5, c6]) => {
    const S = window.novaStock, N = window.novaStockCount, sess = N.start();
    const keys = list.map((code) => S.keyOf(window.NOVA_DEMO.products.find((p) => String(p.barcode) === code)));
    keys.forEach((k) => N.addProduct(k));
    keys.forEach((k, i) => S.lots(k).forEach((l) => {
      const extra = list[i] === c5 ? -1 : list[i] === c6 ? 2 : 0;
      N.setCount(sess.id, k, l.lot, l.expiry, l.onHand + extra);
    }));
    const diffs = N.differences(sess.id).filter((d) => d.delta);
    await N.close(sess.id, 'فقد / سرقة');
    return { id: sess.id, diffs: diffs.map((d) => [d.code, d.delta]), closed: !!N.sessions().find((x) => x.id === sess.id).closedAt };
  }, [items.map((x) => x.code), it(5).code, it(6).code]);
  countId = r.id;
  assert.deepEqual(r.diffs.sort(), [[it(5).code, -1], [it(6).code, 2]].sort(), 'only the two differences');
  assert.ok(r.closed, 'count closed');
  expected[it(5).code] -= 1; expected[it(6).code] += 2;
  await matchesHand('after the count');
});

await step('open the shift and sell items 7, 8 and 9 by code', async () => {
  await nav('sale');
  const note = page.locator('#nxShiftNote');
  if (await note.isVisible().catch(() => false)) await note.click(); else await nav('shift');
  await page.waitForTimeout(500);
  await page.locator('button').filter({ hasText: /^\s*افتح الوردية\s*$/ }).filter({ visible: true }).first().click({ timeout: 4000 });
  await page.waitForTimeout(300);
  await page.locator('#nsoWho').fill('منى'); // red-team R7: the cashier name is mandatory
  await page.locator('.nso-amt').fill('500');
  await page.locator('[role=dialog] button, .modal.active button').filter({ hasText: /^\s*افتح( الوردية)?\s*$/ }).filter({ visible: true }).first().click();
  await page.waitForTimeout(500);
  await nav('sale');
  for (const n of [7, 8, 9]) {
    const before = await page.evaluate(() => window.novaSales.list().length);
    const s = page.locator('#mainSearchInput');
    await s.click(); await s.fill(it(n).code); await s.press('Enter');
    await page.waitForTimeout(300);
    assert.equal(await page.locator('#invoiceTableBody tr').count(), 1, 'one line for item ' + n);
    await page.keyboard.press('F9'); await page.waitForTimeout(500); await page.keyboard.press('Enter');
    const ok = await page.waitForFunction((b) => window.novaSales.list().length > b, before, { timeout: 4000 }).then(() => true, () => false);
    if (!ok) {
      await page.locator('#btnCheckout').click({ timeout: 3000 }); await page.waitForTimeout(500);
      if (await page.evaluate(() => !!document.querySelector('#checkoutModal.active'))) await page.keyboard.press('Enter');
      await page.waitForFunction((b) => window.novaSales.list().length > b, before, { timeout: 5000 });
    }
    await page.keyboard.press('Escape');
    await page.evaluate(() => { const r = document.getElementById('receiptModal'); if (r) r.classList.remove('active'); });
    expected[it(n).code] -= 1;
  }
  await matchesHand('after 3 sales');
});

await step('receive a supplier invoice: 3 boxes each of items 10 and 11', async () => {
  await page.evaluate(() => { location.hash = '#receiving'; });
  await page.waitForFunction(() => document.body.dataset.activePage === 'receiving' || !!document.querySelector('.rcv-actions, .rcv-rail, [data-rcv]'), null, { timeout: 8000 }).catch(() => {});
  const openBtn = page.locator('button').filter({ hasText: /^\s*استلام فاتورة\s*$/ }).filter({ visible: true });
  if (await openBtn.count()) await openBtn.first().click({ timeout: 8000 });
  else await page.locator('[data-rcv=new]').first().dispatchEvent('click');
  await page.locator('#rcvForm').waitFor({ timeout: 8000 });
  await page.locator('#rcvSup').selectOption({ index: 1 });
  await page.locator('#rcvInv').fill('P2-INV-1');
  for (const [i, n] of [[0, 10], [1, 11]]) {
    if (i) await page.locator('[data-rcv-add]').click();
    const row = page.locator('.rcv-line').nth(i);
    await row.locator('[data-f=q]').fill(it(n).code);
    const pk = row.locator('[data-pick]').first(); await pk.waitFor({ timeout: 5000 }); await pk.click();
    await row.locator('[data-f=qty]').fill('3'); await row.locator('[data-f=cost]').fill(String(it(n).cost));
    await row.locator('[data-f=exp]').fill('10/30'); await row.locator('[data-f=lot]').fill('P2R' + n);
  }
  await page.locator('#rcvOk').click();
  await page.locator('#rcvForm').waitFor({ state: 'detached', timeout: 8000 });
  expected[it(10).code] += 3; expected[it(11).code] += 3;
  await matchesHand('after the receipt');
});

await step('the customer brings back the last sale (item 9)', async () => {
  await page.evaluate(() => { location.hash = '#sale'; });
  await nav('invoices');
  await page.locator('[data-return]').filter({ visible: true }).first().click({ timeout: 4000 });
  await page.waitForSelector('.nova-return-overlay', { timeout: 4000 });
  await page.waitForTimeout(500);
  await page.locator('#novaRetAll').click();
  await page.locator('[data-ret-chip="رجوع العميل"]').click();
  await page.locator('#novaRetOk').click();
  await page.waitForFunction(() => window.novaSales.returns().length >= 1, null, { timeout: 5000 });
  expected[it(9).code] += 1;
  await matchesHand('after the return');
});

await step('item cards: movements add up to the stock and say what happened and who', async () => {
  for (const [n, words] of [[6, ['جرد: زيادة']], [5, ['جرد: عجز']], [9, ['بيع', 'مرتجع عميل']], [10, ['استلام']]]) {
    const r = await page.evaluate((code) => {
      document.querySelectorAll('.nova-ic-backdrop').forEach((b) => b.remove());
      window.novaItemCard.open(code);
      const d = document.querySelector('.nova-ic-dialog');
      const txt = d ? d.innerText : '';
      document.querySelectorAll('.nova-ic-backdrop').forEach((b) => b.remove());
      return txt;
    }, it(n).code);
    for (const w of words) assert.ok(r.includes(w), 'item ' + n + ' card shows «' + w + '»');
    assert.ok(r.includes('بواسطة'), 'item ' + n + ' card has the who column');
    assert.ok(!r.includes('فيه فرق'), 'item ' + n + ' movements add up to the stock:\n' + r.slice(0, 900));
  }
});

await step('near-expiry list (90 days) shows items 1, 2 and 3 only from this shelf', async () => {
  await page.evaluate(() => window.novaLazy && window.novaLazy.load());
  await page.waitForFunction(() => !!window.novaExpiryClearance, null, { timeout: 15000 });
  const rows = await page.evaluate(() => JSON.stringify(window.novaExpiryClearance.nearExpiry(90)));
  const shown = items.filter((x) => rows.includes(x.code)).map((x) => x.n);
  assert.deepEqual(shown, [1, 2, 3], 'near-expiry items');
});

await step('the server holds the same stock as the counter for all 20 items', async () => {
  const t0 = Date.now(); let bad = [];
  while (Date.now() - t0 < 60000) {
    const dev = await page.evaluate((codes) => { const s = window.novaStockSync.snapshot() || {}; return codes.map((c) => (s[c] ? s[c].qty : 0)); }, items.map((x) => x.code));
    bad = [];
    for (let i = 0; i < items.length; i++) { const sv = await stockOnHand(ENV, sc, items[i].code); if (sv !== dev[i]) bad.push([items[i].n, dev[i], sv]); }
    if (!bad.length) break;
    await page.evaluate(() => window.novaStockSync && window.novaStockSync.run(true));
    await page.waitForTimeout(2000);
  }
  assert.deepEqual(bad, [], '[item, counter, server] that differ');
});

await step('no page errors, no other writes leave the page', async () => {
  assert.deepEqual(errors, []);
  assert.equal(otherWrites, 0);
});

await browser.close();
if (fails.length) throw new Error('phase2-shelf failed: ' + fails.join(' | '));
console.log('PHASE2-SHELF: all passed');
