// PHASE4 (11 Dec 2026): customers and money, on this device.
// The customer list and what each customer owes come over from the old program as one Excel/CSV file (name, mobile,
// balance, credit limit). Mobile is the key: a number already here is not added twice, and importing the same file again
// adds no debt. Then a customer's statement must show the opening balance, a part payment at the counter must lower it,
// and the drawer close must count that cash collection in the expected total and show the day's credit sales beside it.
// Nothing is sent anywhere: every non-GET request is blocked and counted.
// Run: python3 -m http.server 8765 --bind 127.0.0.1 & node tests/ux/phase4-money.mjs
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';

const BASE = process.env.NOVA_URL || 'http://127.0.0.1:8765/';
const origin = new URL(BASE).origin;
const OUT = 'test-results/phase4-money';
mkdirSync(OUT, { recursive: true });

let writes = 0;
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, locale: 'ar-EG', serviceWorkers: 'block' });
await ctx.route('**/*', async (r) => {
  const q = r.request(), u = q.url();
  if (q.method() !== 'GET' && q.method() !== 'HEAD') { writes++; return r.abort(); }
  return u.startsWith(origin) || u.startsWith('data:') || u.startsWith('blob:') ? r.continue() : r.abort();
});
await ctx.addInitScript(() => {
  try { if (!sessionStorage.getItem('p4-seeded')) { localStorage.clear(); sessionStorage.setItem('p4-seeded', '1'); localStorage.setItem('nova-rx-language', 'ar'); } } catch (e) {}
  window.print = function () {};
});

const fails = [];
let shots = 0;
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('dialog', (d) => d.accept().catch(() => {}));
async function step(name, fn) {
  try { await fn(); console.log('  ok  ', name); }
  catch (e) {
    fails.push(name); console.log('  FAIL', name, '\n    ', String(e.message).split('\n').slice(0, 10).join('\n     '));
    try {
      const file = OUT + '/' + name.slice(0, 30).replace(/[^a-z0-9-]+/gi, '_') + '.jpg';
      await page.screenshot({ path: file, type: 'jpeg', quality: 55 });
      if (process.env.CI && shots < 2) { shots++; console.log('PHASE4-SHOT ' + name.slice(0, 30) + ' BEGIN\n' + readFileSync(file).toString('base64').replace(/.{1,2000}/g, '$&\n') + 'PHASE4-SHOT END'); }
    } catch (_) {}
  }
}
// The first number in the text (the currency «ج.م» has a dot, so stripping letters alone leaves "1250.50." = NaN).
const num = (s) => { const m = String(s || '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/,/g, '').match(/-?\d+(?:\.\d+)?/); return m ? Number(m[0]) : NaN; };
const bal = (id) => page.evaluate((i) => window.NovaCredit.createCreditLedger(localStorage, 'nova.credit').balance(i), id);
const custCount = () => page.evaluate(() => window.NOVA_DEMO.customers.length);

await page.goto(BASE + '#sale', { waitUntil: 'load' });
await page.waitForFunction(() => window.NOVA_DEMO && window.NOVA_DEMO.customers && window.novaSwitchPage && window.NovaCredit, null, { timeout: 30000 });
console.log('PHASE4 money: customer import with opening debts, statement, collection, drawer close');

// One customer already on this device keeps its record (its mobile is in the file under another spelling).
const known = await page.evaluate(() => {
  const c = { id: 'DEMO-p4-known', name: 'عميلة قديمة', phone: '01000000402', tier: 'جديد', points: 0, visits: 0, pastInvoices: [] };
  const list = JSON.parse(localStorage.getItem('nova-rx-demo-customers-v1') || '[]'); list.push(c);
  localStorage.setItem('nova-rx-demo-customers-v1', JSON.stringify(list)); window.NOVA_DEMO.customers.push(c);
  return c.id;
});
const NEW1 = 'DEMO-imp-01000000401', NEW2 = 'DEMO-imp-01000000403';
const file = '﻿اسم العميل;رقم الموبايل;المديونية;حد الآجل\n'
  + 'عميل استيراد أول;٠١٠٠٠٠٠٠٤٠١;"1,250.50";2000\n'
  + 'عميلة قديمة;+20 100 000 0402;300;\n'
  + 'عميل استيراد تالت;01000000403;0;500\n'
  + 'رقم ناقص;12345;40;\n';
let before = 0;

// The drawer close is only shown for an open shift, so the day starts the way the cashier starts it.
await step('open the shift with an empty drawer', async () => {
  await page.evaluate(() => window.novaSwitchPage('reports', 'shift'));
  await page.locator('button').filter({ hasText: /^\s*افتح الوردية\s*$/ }).filter({ visible: true }).first().click({ timeout: 15000 });
  await page.waitForTimeout(300);
  await page.locator('#nsoWho').fill('منى'); // red-team R7: the cashier name is mandatory
  await page.locator('.nso-amt').fill('0');
  await page.locator('[role=dialog] button, .modal.active button').filter({ hasText: /^\s*افتح( الوردية)?\s*$/ }).filter({ visible: true }).first().click();
  await page.waitForFunction(() => { const s = JSON.parse(localStorage.getItem('nova-rx-shift-v1') || '{}'); return !!s.openedAt; }, null, { timeout: 8000 });
});

await step('the customers page has the import next to add customer', async () => {
  before = await custCount();
  await page.evaluate(() => window.novaSwitchPage('customers'));
  await page.waitForSelector('#novaCustImport', { state: 'visible', timeout: 15000 });
  await page.click('#novaCustImport');
  await page.waitForSelector('#novaCustImpModal #novaCiText', { timeout: 15000 });
});

await step('preview: 3 customers, 1,550.50 owed, the short mobile is skipped', async () => {
  await page.fill('#novaCiText', file);
  const pv = await page.textContent('#novaCiPreview');
  assert.match(pv, /3\s*عميل/, pv);
  assert.ok(pv.includes('1,550.50'), pv);
  const err = await page.textContent('#novaCiErr');
  assert.ok(/سطر 5/.test(err) && /9 لـ 15/.test(err), err);
  assert.equal(await custCount(), before, 'nothing changes before Confirm');
});

await step('confirm: 2 new customers, the known one kept, 3 opening balances, a limit', async () => {
  await page.click('#novaCiOk');
  await page.waitForFunction(() => window.__novaCustImport, null, { timeout: 8000 });
  const s = await page.evaluate(() => window.__novaCustImport);
  assert.deepEqual([s.added, s.existing, s.openings, s.openingTotal, s.openingSkipped, s.failed.length], [2, 1, 2, 1550.5, 0, 0], JSON.stringify(s));
  assert.equal(await custCount(), before + 2);
  assert.equal(await bal(NEW1), 1250.5); assert.equal(await bal(known), 300); assert.equal(await bal(NEW2), 0);
  const lim = await page.evaluate((i) => window.NovaCredit.createCreditLedger(localStorage, 'nova.credit').limitOf(i), NEW1);
  assert.equal(Number(lim), 2000, 'credit limit');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('nova-rx-demo-customers-v1')).map((c) => c.id));
  assert.ok(saved.includes(NEW1) && saved.includes(NEW2), 'saved on this device');
});

await step('the same file again adds no customer and no debt', async () => {
  await page.evaluate(() => { window.__novaCustImport = null; });
  await page.fill('#novaCiText', '');
  await page.fill('#novaCiText', file);
  await page.click('#novaCiOk', { timeout: 5000 });
  await page.waitForFunction(() => window.__novaCustImport, null, { timeout: 8000 });
  const s = await page.evaluate(() => window.__novaCustImport);
  assert.deepEqual([s.added, s.openings, s.openingSkipped], [0, 0, 2], JSON.stringify(s));
  assert.equal(await custCount(), before + 2);
  assert.equal(await bal(NEW1), 1250.5);
  await page.keyboard.press('Escape');
  await page.waitForSelector('#novaCustImpModal', { state: 'detached', timeout: 4000 });
});

await step('the statement shows the opening balance and the same total', async () => {
  await page.evaluate(() => window.novaSwitchPage('customers'));
  await page.waitForTimeout(500);
  const row = page.locator('tr[data-cust-row="' + NEW1 + '"]');
  const f = page.locator('#novaFilter'); if (await f.count() && await f.isVisible()) { await f.fill('استيراد'); await page.waitForTimeout(600); }
  await row.first().waitFor({ timeout: 8000 });
  assert.ok((await row.first().textContent()).includes('1,250.50'), 'debt on the row: ' + (await row.first().textContent()));
  await row.first().click();
  await page.locator('[data-cd-stmt]').first().click({ timeout: 8000 });
  await page.waitForSelector('#novaStatement [data-stmt-balance]', { timeout: 8000 });
  const t = await page.textContent('#novaStatement');
  assert.ok(t.includes('رصيد افتتاحي'), 'opening line on the statement');
  assert.equal(num(await page.textContent('#novaStatement [data-stmt-balance]')), 1250.5);
  await page.keyboard.press('Escape');
});

await step('a cash part payment of 250.50 at the counter leaves 1,000', async () => {
  await page.locator('tr[data-cust-row="' + NEW1 + '"]').first().click();
  await page.locator('[data-cd-pay]').first().click({ timeout: 8000 });
  await page.fill('#novaPayAmt', '250.50');
  await page.selectOption('#novaPayMethod', 'cash');
  await page.click('#novaPayOk');
  await page.waitForSelector('#novaPayDebt', { state: 'detached', timeout: 8000 });
  assert.equal(await bal(NEW1), 1000);
});

await step('the drawer close counts the collection and shows the credit sale beside it', async () => {
  await page.evaluate((id) => window.NovaCredit.createCreditLedger(localStorage, 'nova.credit').charge({ id: 'p4-sale-1', customerId: id, amount: 80, override: true }), NEW2);
  await page.evaluate(() => window.novaSwitchPage('reports', 'shift'));
  await page.waitForSelector('#novaShiftExpected', { timeout: 15000 });
  assert.equal(await page.locator('[data-shift-row="debt"]').getAttribute('data-amount'), '250.50');
  await page.waitForSelector('[data-shift-sale="credit"]', { timeout: 8000 });
  assert.equal(await page.locator('[data-shift-sale="credit"]').getAttribute('data-amount'), '80.00');
  const f = (await page.locator('#novaShiftFormula').getAttribute('data-formula')).split('|').map(Number);
  assert.equal(num(await page.locator('#novaShiftExpected').getAttribute('data-amount')), Math.round(f.reduce((a, b) => a + b, 0) * 100) / 100, 'expected = the rows above it');
  assert.ok(f.includes(250.5), 'collection is in the drawer formula');
  assert.ok(!f.includes(80), 'credit sale is not in the drawer');
});

await step('nothing was sent and no page errors', async () => {
  assert.equal(writes, 0, 'non-GET requests');
  assert.deepEqual(errors, []);
});

await browser.close();
if (fails.length) throw new Error('phase4-money failed: ' + fails.join(' | '));
console.log('PHASE4-MONEY: all passed');
