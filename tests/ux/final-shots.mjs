// Final look of NOVA Rx (11 Dec 2026): desktop screenshots of the main screens for the owner, on the full preview build.
// Local data only: every non-GET request and every other origin is blocked. Nothing is sent anywhere. Not a test.
// Run: python3 -m http.server 8765 --bind 127.0.0.1 & node tests/ux/final-shots.mjs
import { chromium } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';

const BASE = process.env.NOVA_URL || 'http://127.0.0.1:8765/';
const origin = new URL(BASE).origin;
const snapshot = readFileSync(new URL('../../data/emergency-stock.json', import.meta.url), 'utf8');
const OUT = 'test-results/final-shots';
mkdirSync(OUT, { recursive: true });
const VP = { width: 1366, height: 768 };
const money = (s) => { const m = String(s).replace(/,/g, '').match(/-?\d+(?:\.\d+)?/); return m ? Number(m[0]) : NaN; };

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: VP, locale: 'ar-EG', serviceWorkers: 'block' });
await ctx.route('**/*', (r) => {
  const q = r.request(), u = q.url();
  if (q.method() !== 'GET' && q.method() !== 'HEAD') return r.abort();
  if (u.includes('/emergency/stock.json')) return r.fulfill({ status: 200, contentType: 'application/json', body: snapshot });
  return u.startsWith(origin) || u.startsWith('data:') || u.startsWith('blob:') ? r.continue() : r.abort();
});
await ctx.addInitScript(() => {
  try {
    if (!sessionStorage.getItem('fs-seeded')) { localStorage.clear(); sessionStorage.setItem('fs-seeded', '1'); localStorage.setItem('nova-rx-language', 'ar'); }
    localStorage.setItem('nova-rx-receipt-preview', '1');
  } catch (e) {}
  window.NOVA_STOCK_PROBE = true;
  window.print = function () {};
});
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('dialog', (d) => d.dismiss().catch(() => {}));
const fails = [];
async function shot(name) { await page.waitForTimeout(500); await page.screenshot({ path: OUT + '/' + name + '.png' }); console.log('  shot', name);
  if (process.env.CI) console.log('FINAL-SHOT ' + name + ' BEGIN\n' + readFileSync(OUT + '/' + name + '.png').toString('base64').replace(/.{1,2000}/g, '$&\n') + 'FINAL-SHOT ' + name + ' END'); }
async function step(name, fn) {
  try { await fn(); console.log('  ok  ', name); }
  catch (e) { fails.push(name); console.log('  FAIL', name, String(e.message).split('\n').slice(0, 6).join(' | ')); try { await page.screenshot({ path: OUT + '/FAILED-' + name.replace(/[^a-z0-9-]+/gi, '_').slice(0, 40) + '.png' }); } catch (_) {} }
}
async function nav(p) {
  await page.locator('.nova-tab[data-page="' + p + '"]').filter({ visible: true }).first().click({ timeout: 4000 }).catch(() => page.evaluate((x) => window.novaSwitchPage(x), p));
  await page.waitForTimeout(600);
}
const clickText = (re) => page.locator('button').filter({ hasText: re }).filter({ visible: true }).first().click({ timeout: 4000 });

await page.goto(BASE + '#sale', { waitUntil: 'load' });
await page.waitForFunction(() => window.novaCatalog && window.novaSales && window.novaStock && window.NOVA_DEMO && window.NOVA_DEMO.products.length > 100, null, { timeout: 30000 });
await page.evaluate(() => window.novaLazy && window.novaLazy.load());
await page.waitForTimeout(1500);

// stock for 7 real price-list items; the last 3 sit under their own minimum, so they show as shortages
const items = await page.evaluate(() => {
  const exp = new Date(Date.now() + 400 * 864e5).toISOString().slice(0, 10);
  const list = window.NOVA_DEMO.products.filter((x) => x && x.barcode && x.price > 10 && x.price < 400 && /^[0-9]{8,}$/.test(String(x.barcode))).slice(0, 7);
  const lim = {};
  list.forEach((p, i) => {
    window.novaStock.addLot({ barcode: String(p.barcode), lot: 'L' + (i + 1), expiry: exp, qty: i < 4 ? 40 : 2 + i - 4 });
    if (i >= 4) lim[window.novaStock.keyOf(p)] = { min: 10, max: 30 };
  });
  localStorage.setItem('nova-rx-item-limits-v1', JSON.stringify(lim));
  return list.map((p) => ({ code: String(p.barcode), name: p.name }));
});
console.log('  items', items.length);

await step('open-shift', async () => {
  await nav('shift');
  await clickText(/^\s*افتح الوردية\s*$/);
  await page.waitForTimeout(400);
  await page.locator('[role=dialog] input, .modal.active input').filter({ visible: true }).first().fill('500');
  await shot('03-open-shift');
  await page.locator('[role=dialog] button, .modal.active button').filter({ hasText: /^\s*افتح\s*$/ }).filter({ visible: true }).first().click();
  await page.waitForTimeout(600);
});

async function sell(codes, pic) {
  await nav('sale');
  await page.waitForTimeout(1500);
  const before = await page.evaluate(() => window.novaSales.list().length);
  const s = page.locator('#mainSearchInput');
  for (const c of codes) { await s.click(); await s.fill(c); await s.press('Enter'); await page.waitForTimeout(350); }
  if (pic) { await page.locator('#mainSearchInput').click(); await shot(pic); }
  await page.keyboard.press('F9'); await page.waitForTimeout(600); await page.keyboard.press('Enter');
  const ok = await page.waitForFunction((n) => window.novaSales.list().length > n, before, { timeout: 4000 }).then(() => true, () => false);
  if (!ok) { await page.locator('#btnCheckout').click({ timeout: 3000 }); await page.waitForTimeout(500); await page.keyboard.press('Enter'); await page.waitForFunction((n) => window.novaSales.list().length > n, before, { timeout: 5000 }); }
  await page.keyboard.press('Escape');
  await page.evaluate(() => { const r = document.getElementById('receiptModal'); if (r) r.classList.remove('active'); });
}
await step('sale-screen', () => sell([items[0].code, items[1].code, items[1].code, items[2].code], '01-sale-screen'));
await step('second-sale', () => sell([items[3].code, items[0].code]));

await step('invoices', async () => { await nav('invoices'); await page.waitForTimeout(600); await page.mouse.click(5, 5); await shot('02-invoices'); });

await step('shortages', async () => {
  await nav('products');
  await page.waitForSelector('#novaStockChips [data-stock-filter="low"]', { timeout: 8000 });
  await page.locator('#novaStockChips [data-stock-filter="low"]').click();
  await page.waitForTimeout(800);
  await shot('05-shortages');
});

await step('day-closing-report', async () => {
  await nav('shift');
  const exp = money(await page.locator('#novaShiftExpected').first().textContent({ timeout: 4000 }));
  await page.locator('#novaShiftCount').fill(String(exp));
  await page.locator('#novaShiftDo').click();
  await page.waitForTimeout(700);
  const dlgOk = page.locator('#novaDlgOk');
  if (await dlgOk.isVisible().catch(() => false)) await dlgOk.click();
  const c = page.locator('[role=dialog] button, .modal.active button').filter({ hasText: /قفل|تأكيد/ }).filter({ visible: true });
  if (await c.count()) await c.first().click();
  await page.waitForTimeout(600);
  await page.locator('#novaShiftPrintAfter, #novaShiftPrint, #novaPrintDay').filter({ visible: true }).first().click({ timeout: 4000 });
  await page.waitForSelector('#novaDayReportModal', { timeout: 4000 });
  await shot('04-day-closing-report');
  await page.keyboard.press('Escape');
  await page.evaluate(() => document.getElementById('novaDayReportModal')?.remove());
});

await step('confirm-box', async () => {
  await nav('sale');
  await page.locator('#nlClearDraft').waitFor({ state: 'attached', timeout: 15000 });
  await page.evaluate(() => document.getElementById('nlClearDraft').click());
  await page.waitForSelector('#novaDlg', { state: 'visible', timeout: 4000 });
  await shot('06-confirm-box');
  await page.keyboard.press('Escape');
});

console.log('page errors:', errors.length ? errors.slice(0, 5).join(' | ') : 'none');
console.log(fails.length ? 'FINAL SHOTS: some failed: ' + fails.join(', ') : 'FINAL SHOTS: all taken');
await browser.close();
process.exit(fails.length ? 1 : 0);
