// PHASE5 (11 Dec 2026): reports and the owner's numbers agree with a week worked out by hand.
// Seven invoices over eight days, with the lot cost each sale took (as the sale screen records it), one item sold with no
// known cost, an invoice discount and a part return. The reports page (today and last 7 days), the profit report and the
// owner dashboard must give the same sales, returns, net and profit as the hand sums below, and the profit must leave out
// (and count) the item with no cost instead of treating it as free.
// Run: python3 -m http.server 8765 --bind 127.0.0.1 & node tests/ux/phase5-reports.mjs
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';

const BASE = process.env.NOVA_URL || 'http://127.0.0.1:8765/';
const origin = new URL(BASE).origin;
const OUT = 'test-results/phase5-reports';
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
  try { if (!sessionStorage.getItem('p5-seeded')) { localStorage.clear(); sessionStorage.setItem('p5-seeded', '1'); localStorage.setItem('nova-rx-language', 'ar'); } } catch (e) {}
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
      if (process.env.CI && shots < 2) { shots++; console.log('PHASE5-SHOT ' + name.slice(0, 30) + ' BEGIN\n' + readFileSync(file).toString('base64').replace(/.{1,2000}/g, '$&\n') + 'PHASE5-SHOT END'); }
    } catch (_) {}
  }
}
const money2 = (n) => Math.round(n * 100) / 100;

await page.goto(BASE + '#sale', { waitUntil: 'load' });
await page.waitForFunction(() => window.NOVA_DEMO && window.NOVA_DEMO.products.length > 3 && window.novaSales && window.novaSwitchPage, null, { timeout: 30000 });
console.log('PHASE5 reports: one hand-worked week against the reports page, the profit report and the owner dashboard');

// Hand sums (EGP). Today: 100 + 70 + 40 = 210 sold, 50 returned, net 160, 3 invoices.
//   Profit today: S1 keeps 1 of 2 (50 - 30 = 20), S2 70 - 50 = 20, S3 has no cost (left out, counted). = 40 on 120 known.
// Last 7 days adds S4 200 (cost 120) and S5 160 (cost 100): sold 570, net 520, 5 invoices, profit 40 + 80 + 60 = 180.
// The same weekday last week: S7 80, so today is +100% against it. S6 (10 days ago) is outside the week.
await step('a week of invoices as the sale screen records them, with a part return today', async () => {
  const r = await page.evaluate(() => {
    const P = window.NOVA_DEMO.products.filter((p) => p && p.barcode).slice(0, 3);
    const now = new Date(), sod = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime(), day = 864e5;
    const at = (d, sec) => new Date(d === 0 ? Math.min(Date.now() - 1000, sod + sec * 1000) : sod - d * day + 12 * 36e5 + sec * 1000).toISOString();
    const L = (p, qty, price, cost) => ({ barcode: String(p.barcode), name: p.name, qty, price, discount: 0, unit: 'pack', lots: cost == null ? [] : [{ lot: 'P5', expiry: '2029-01-31', qty, cost }] });
    const S = (id, d, sec, pay, lines, disc) => { const sub = lines.reduce((t, l) => t + l.qty * l.price, 0), total = sub - (disc || 0);
      return { id, number: id, at: at(d, sec), status: 'final', source: 'TEST', subtotal: sub, discount: disc || 0, total, vat: 0, payment: pay, tenders: [{ method: pay, amount: total }], received: total, change: 0, lines }; };
    const sales = [
      S('P5-S1', 0, 60, 'cash', [L(P[0], 2, 50, 30)]),
      S('P5-S2', 0, 120, 'card', [L(P[1], 1, 80, 50)], 10),
      S('P5-S3', 0, 180, 'cash', [L(P[2], 1, 40, null)]),
      S('P5-S4', 2, 0, 'cash', [L(P[0], 4, 50, 30)]),
      S('P5-S5', 5, 0, 'card', [L(P[1], 2, 80, 50)]),
      S('P5-S6', 10, 0, 'cash', [L(P[0], 10, 50, 30)]),
      S('P5-S7', 7, 0, 'cash', [L(P[2], 2, 40, null)]),
    ];
    sales.forEach((s) => window.novaSales.add(s, { skipSync: true }));
    const ret = window.novaSales.addReturn(window.novaSales.findSale('P5-S1') || sales[0], { 0: 1 }, 'مرتجع اختبار');
    return { ok: ret && ret.ok !== false, ret, n: window.novaSales.list().length };
  });
  assert.ok(r.ok, JSON.stringify(r));
  assert.ok(r.n >= 7, 'seven invoices stored');
});

async function repData(per) {
  await page.evaluate((p) => { window.__novaRepPeriod = p; window.__novaRepData = null; window.novaSwitchPage('reports'); }, per);
  await page.waitForFunction(() => window.__novaRepData, null, { timeout: 10000 });
  return page.evaluate(() => window.__novaRepData);
}

await step('reports page, today: sold 210, returned 50, net 160, 3 invoices', async () => {
  const d = await repData('day');
  assert.deepEqual([money2(d.sales), money2(d.returns), money2(d.net), d.count], [210, 50, 160, 3], JSON.stringify(d));
  assert.equal(money2(d.split.cash), 140, 'cash today'); assert.equal(money2(d.split.card), 70, 'card today');
});

await step('reports page, last 7 days: sold 570, net 520, 5 invoices', async () => {
  const d = await repData('week');
  assert.deepEqual([money2(d.sales), money2(d.returns), money2(d.net), d.count], [570, 50, 520, 5], JSON.stringify(d));
});

await step('profit at the real lot cost: 40 today, 180 this week, the item with no cost left out and counted', async () => {
  await page.evaluate(() => window.novaLazy && window.novaLazy.load());
  await page.waitForFunction(() => window.novaProfitSlow && window.novaOwnerDash, null, { timeout: 15000 });
  const r = await page.evaluate(() => {
    const now = new Date(), sod = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const t = window.novaProfitSlow.profit(sod, sod + 864e5 - 1), w = window.novaProfitSlow.profit(sod - 6 * 864e5, Date.now() + 1);
    return { t: [t.revenue, t.cost, t.profit, t.marginPct, t.costMissing], w: [w.revenue, w.cost, w.profit, w.costMissing] };
  });
  assert.deepEqual(r.t, [160, 80, 40, 33.33, 1], 'today ' + JSON.stringify(r.t));
  assert.deepEqual(r.w, [520, 300, 180, 1], 'week ' + JSON.stringify(r.w));
});

await step('the owner dashboard says the same: net 160, 3 invoices, +100% on last week, profit 40', async () => {
  const o = await page.evaluate(() => { const x = window.novaOwnerDash.compute(Date.now() + 7); return { s: x.salesToday, p: x.profitToday }; });
  assert.deepEqual([money2(o.s.net), o.s.invoices, Math.round(o.s.vsLastWeekPct)], [160, 3, 100], JSON.stringify(o.s));
  assert.deepEqual([o.p.available, o.p.profit, o.p.costMissing], [true, 40, 1], JSON.stringify(o.p));
  await page.evaluate(() => { window.__novaRepPeriod = 'day'; window.novaSwitchPage('reports'); });
  // the summary's own number row gets a fifth number: today's profit (the old dashboard section is kept out of that view)
  const tile = page.locator('#novaKpiPeriod [data-kpi="profit"]');
  await tile.waitFor({ timeout: 10000 });
  const txt = await tile.textContent();
  assert.ok(txt.includes('40.00') && txt.includes('1 صنف من غير تكلفة'), txt);
  const row = await page.evaluate(() => { const r = document.querySelector('#novaKpiPeriod .nova-kpis').getBoundingClientRect(); return [...document.querySelectorAll('#novaKpiPeriod .nova-kpi')].map((k) => Math.round(k.getBoundingClientRect().top - r.top)); });
  assert.equal(new Set(row).size, 1, 'five numbers on one line at 1366x768: ' + row);
  await tile.click();
  await page.waitForFunction(() => document.getElementById('novaPageView').dataset.rsec === 'profit', null, { timeout: 8000 });
});

await step('nothing was sent and no page errors', async () => {
  assert.equal(writes, 0, 'non-GET requests');
  assert.deepEqual(errors, []);
});

await browser.close();
if (fails.length) throw new Error('phase5-reports failed: ' + fails.join(' | '));
console.log('PHASE5-REPORTS: all passed');
