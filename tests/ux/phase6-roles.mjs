// PHASE6 (11 Dec 2026): each person sees only what their job needs.
// Five accounts on one counter (owner, manager, accountant, pharmacist, cashier). Profit and cost («profit.view») are for
// the owner, the manager and the accountant; a cashier cannot cancel an invoice (a manager signs in for that) and the
// refusal is written to the denial log the owner reads. The server has the same rule table (tests/unit/backend-permissions).
// Run: python3 -m http.server 8765 --bind 127.0.0.1 & node tests/ux/phase6-roles.mjs
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';

const BASE = process.env.NOVA_URL || 'http://127.0.0.1:8765/';
const origin = new URL(BASE).origin;
const OUT = 'test-results/phase6-roles';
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
  try { if (!sessionStorage.getItem('p6-seeded')) { localStorage.clear(); sessionStorage.setItem('p6-seeded', '1'); localStorage.setItem('nova-rx-language', 'ar'); } } catch (e) {}
  window.print = function () {};
});

const fails = [];
let shots = 0;
const page = await ctx.newPage();
const errors = [];
const dialogs = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('dialog', (d) => { dialogs.push(d.message()); d.accept().catch(() => {}); });
async function step(name, fn) {
  try { await fn(); console.log('  ok  ', name); }
  catch (e) {
    fails.push(name); console.log('  FAIL', name, '\n    ', String(e.message).split('\n').slice(0, 10).join('\n     '));
    try {
      const file = OUT + '/' + name.slice(0, 30).replace(/[^a-z0-9-]+/gi, '_') + '.jpg';
      await page.screenshot({ path: file, type: 'jpeg', quality: 55 });
      if (process.env.CI && shots < 2) { shots++; console.log('PHASE6-SHOT ' + name.slice(0, 30) + ' BEGIN\n' + readFileSync(file).toString('base64').replace(/.{1,2000}/g, '$&\n') + 'PHASE6-SHOT END'); }
    } catch (_) {}
  }
}

await page.goto(BASE + '#sale', { waitUntil: 'load' });
await page.waitForFunction(() => window.NOVA_DEMO && window.NOVA_DEMO.products.length > 3 && window.novaSales && window.novaSwitchPage && window.novaAuth && window.novaPerms, null, { timeout: 30000 });
console.log('PHASE6 roles: profit only for owner, manager and accountant; a cashier cannot cancel an invoice');

await step('two invoices today with lot cost, and five staff accounts', async () => {
  const r = await page.evaluate(async () => {
    const P = window.NOVA_DEMO.products.filter((p) => p && p.barcode).slice(0, 2);
    const at = (s) => new Date(Date.now() - s * 1000).toISOString();
    const L = (p, qty, price, cost) => ({ barcode: String(p.barcode), name: p.name, qty, price, discount: 0, unit: 'pack', lots: [{ lot: 'P6', expiry: '2029-01-31', qty, cost }] });
    const S = (id, s, lines) => { const t = lines.reduce((a, l) => a + l.qty * l.price, 0); return { id, number: id, at: at(s), status: 'final', source: 'TEST', subtotal: t, discount: 0, total: t, vat: 0, payment: 'cash', tenders: [{ method: 'cash', amount: t }], received: t, change: 0, lines }; };
    window.novaSales.add(S('P6-S1', 120, [L(P[0], 2, 50, 30)]), { skipSync: true });
    window.novaSales.add(S('P6-S2', 60, [L(P[1], 1, 80, 50)]), { skipSync: true });
    const A = window.novaAuth;
    await A.createAccount({ name: 'أحمد', password: 'owner-pass-1' }); await A.signIn('أحمد', 'owner-pass-1');
    for (const [name, role] of [['منى', 'manager'], ['ليلى', 'accountant'], ['هاني', 'pharmacist'], ['سارة', 'cashier']]) await A.createAccount({ name, role, password: 'staff-pass-1' });
    return A.accounts().map((a) => a.role).sort();
  });
  assert.deepEqual(r, ['accountant', 'cashier', 'manager', 'owner', 'pharmacist']);
});

const signIn = (name) => page.evaluate((n) => window.novaAuth.signIn(n, n === 'أحمد' ? 'owner-pass-1' : 'staff-pass-1').then(() => window.novaAuth.current().role), name);
const can = (a) => page.evaluate((x) => window.novaPerms.can(x), a);
async function reports(sec) {
  await page.evaluate((s) => { window.__novaRepPeriod = 'day'; window.__novaRepSec = s; window.novaSwitchPage('reports'); }, sec);
  await page.evaluate(() => window.novaLazy && window.novaLazy.load());
  await page.waitForFunction(() => window.novaProfitSlow && window.novaOwnerDash && window.novaIncome, null, { timeout: 15000 });
  await page.evaluate((s) => { const v = document.getElementById('novaPageView'); if (v) v.dataset.rsec = s; window.__novaRepSec = s; window.dispatchEvent(new Event('nova-rsec-change')); }, sec);
  await page.waitForTimeout(700);
}

await step('the rule table: who may see profit and who may cancel', async () => {
  const got = {};
  for (const n of ['أحمد', 'منى', 'ليلى', 'هاني', 'سارة']) { const role = await signIn(n); got[role] = [await can('profit.view'), await can('sale.cancel')]; }
  assert.deepEqual(got, { owner: [true, true], manager: [true, true], accountant: [true, false], pharmacist: [false, false], cashier: [false, false] });
});

await step('the cashier is refused a cancel, the invoice stays, and the refusal is logged for the owner', async () => {
  await page.waitForFunction(() => typeof window.novaToast === 'function', null, { timeout: 20000 });
  assert.equal(await signIn('سارة'), 'cashier');
  await page.evaluate(() => window.novaPerms.clearDenied());
  const ok = await page.evaluate(() => window.novaAuthUI.allow('sale.cancel'));
  assert.equal(ok, false, 'cancel allowed for a cashier');
  assert.equal(await page.evaluate(() => window.novaSales.isCancelled('P6-S1')), false, 'invoice still standing');
  const log = await page.evaluate(() => window.novaPerms.denied());
  assert.equal(log.length, 1); assert.equal(log[0].action, 'sale.cancel'); assert.equal(log[0].role, 'cashier'); assert.equal(log[0].account, 'سارة');
  // PHASE7: the refusal is told on the app's own toast strip, not in the browser's grey box
  const told = await page.locator('#toastContainer .toast.error').filter({ hasText: 'ليس لديك صلاحية' }).count();
  assert.ok(told >= 1, 'the cashier was told on the toast strip');
  assert.equal(dialogs.length, 0, 'no browser box: ' + dialogs.join(' | '));
});

await step('the cashier opening reports lands on the drawer close, with no profit anywhere', async () => {
  await page.evaluate(() => window.novaSwitchPage('reports'));
  await page.waitForTimeout(900);
  assert.equal(await page.locator('[data-od-card="profit-today"], [data-kpi="profit"], [data-nps-tab="profit"], #novaIncomeCard').count(), 0);
});

await step('the pharmacist sees slow-moving stock but no profit, no cost and no income statement', async () => {
  assert.equal(await signIn('هاني'), 'pharmacist');
  await reports('sum');
  await page.locator('#novaKpiPeriod').waitFor({ state: 'attached', timeout: 10000 });
  await page.waitForTimeout(500);
  assert.equal(await page.locator('[data-od-card="profit-today"], [data-kpi="profit"]').count(), 0, 'profit on the summary');
  await reports('profit');
  await page.locator('#novaProfitSlow').waitFor({ timeout: 10000 });
  assert.equal(await page.locator('#novaProfitSlow [data-nps-tab="profit"]').count(), 0, 'profit tab');
  assert.ok((await page.textContent('#novaProfitSlow .nps-title')).includes('الراكدة'));
  assert.ok(!/تكلفة|ربح/.test(await page.textContent('#novaProfitSlow')), 'no cost or profit words: ' + (await page.textContent('#novaProfitSlow')).slice(0, 200));
  await reports('inc');
  assert.equal(await page.locator('#novaIncomeCard').count(), 0, 'income statement');
  const incBtn = page.locator('.rep-secs [data-rsec="inc"]');
  if (await incBtn.count()) assert.equal(await incBtn.first().isHidden(), true, 'income statement entry is hidden');
});

await step('the manager sees today\'s profit (70) and the profit report', async () => {
  assert.equal(await signIn('منى'), 'manager');
  await reports('sum');
  const tile = page.locator('#novaKpiPeriod [data-kpi="profit"]');
  await tile.waitFor({ timeout: 10000 });
  assert.ok((await tile.textContent()).includes('70.00'), await tile.textContent()); // (50 - 30) x 2 + (80 - 50)
  await reports('profit');
  await page.locator('#novaProfitSlow [data-nps-tab="profit"]').waitFor({ timeout: 10000 });
  await reports('inc');
  await page.locator('#novaIncomeCard').waitFor({ timeout: 10000 });
});

await step('nothing was sent and no page errors', async () => {
  assert.equal(writes, 0, 'non-GET requests');
  assert.deepEqual(errors, []);
});

await browser.close();
if (fails.length) throw new Error('phase6-roles failed: ' + fails.join(' | '));
console.log('PHASE6-ROLES: all passed');
