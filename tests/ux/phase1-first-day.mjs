// PHASE1 (11 Dec 2026): first day at the counter, rehearsed end to end on a fresh 1366x768 device.
// Opening stock -> open shift -> sell -> full return -> close shift -> day report -> encrypted backup -> restore on a new device.
// Local data only: every non-GET request and every other origin is blocked. Nothing is sent anywhere.
// Run: python3 -m http.server 8765 --bind 127.0.0.1 & node tests/ux/phase1-first-day.mjs
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const BASE = process.env.NOVA_URL || 'http://127.0.0.1:8765/';
const origin = new URL(BASE).origin;
const snapshot = readFileSync(new URL('../../data/emergency-stock.json', import.meta.url), 'utf8');
const OUT = 'test-results/phase1';
mkdirSync(OUT, { recursive: true });
const PASS = 'Phase1-rehearsal-only';
const VP = { width: 1366, height: 768 };
const money = (s) => { const m = String(s).replace(/,/g, '').match(/-?\d+(?:\.\d+)?/); return m ? Number(m[0]) : NaN; };

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });
const fails = [];
let writes = 0, shots = 0;

async function newCtx() {
  const ctx = await browser.newContext({ viewport: VP, locale: 'ar-EG', serviceWorkers: 'block', acceptDownloads: true });
  await ctx.route('**/*', (r) => {
    const q = r.request(), u = q.url();
    if (q.method() !== 'GET' && q.method() !== 'HEAD') { writes++; return r.abort(); }
    if (u.includes('/emergency/stock.json')) return r.fulfill({ status: 200, contentType: 'application/json', body: snapshot });
    return u.startsWith(origin) || u.startsWith('data:') || u.startsWith('blob:') ? r.continue() : r.abort();
  });
  await ctx.addInitScript(() => {
    try {
      if (!sessionStorage.getItem('p1-seeded')) { localStorage.clear(); sessionStorage.setItem('p1-seeded', '1'); localStorage.setItem('nova-rx-language', 'ar'); }
      localStorage.setItem('nova-rx-receipt-preview', '1');
    } catch (e) {}
    window.NOVA_STOCK_PROBE = true; // read the price list from /emergency/stock.json (answered from the committed snapshot)
    // trail of what the page did before a failure: clicks, keys, and every switch of the search bar to customer mode
    window.__p1trail = [];
    const tr = (s) => { window.__p1trail.push(Math.round(performance.now()) + ' ' + s); if (window.__p1trail.length > 40) window.__p1trail.shift(); };
    addEventListener('click', (e) => { const t = e.target; tr('click ' + (t && (t.id || t.className || t.tagName)) + ' ' + String((t && t.textContent) || '').trim().slice(0, 20) + (e.isTrusted ? '' : ' (script)')); }, true);
    addEventListener('keydown', (e) => { if (/^F\d|Escape|Enter/.test(e.key)) tr('key ' + e.key + (e.isTrusted ? '' : ' (script)')); }, true);
    addEventListener('focusin', (e) => { const t = e.target; if (t && t.id) tr('focus #' + t.id); }, true);
    document.addEventListener('DOMContentLoaded', () => { const t = document.getElementById('searchModeTag'); if (!t) return; const d = Object.getOwnPropertyDescriptor(Element.prototype, 'className');
      Object.defineProperty(t, 'className', { configurable: true, get() { return d.get.call(this); }, set(v) { if (/customer/.test(v)) tr('mode customer @ ' + String(new Error().stack).split('\n').slice(2, 7).map((s) => s.trim().replace(/https?:\/\/[^/]+/g, '')).join(' < ')); d.set.call(this, v); } }); }, true);
    window.__p1prints = 0;
    window.print = function () { window.__p1prints++; };
  });
  return ctx;
}

async function diag(page, label) {
  try {
    const d = await page.evaluate(() => {
      const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
      return {
        hash: location.hash,
        dialogs: [...document.querySelectorAll('[role=dialog],.modal.active,.nova-return-overlay')].filter(vis).map((e) => (e.id || e.className || '').toString().slice(0, 40)),
        buttons: [...document.querySelectorAll('button')].filter(vis).map((b) => (b.id ? '#' + b.id + ' ' : '') + b.textContent.trim().replace(/\s+/g, ' ').slice(0, 30)).slice(0, 40),
        trail: window.__p1trail || [],
        active: document.activeElement && (document.activeElement.id || document.activeElement.tagName),
        inputs: [...document.querySelectorAll('input,textarea')].filter(vis).map((i) => (i.id ? '#' + i.id : i.name || i.type) + '=' + (i.getAttribute('aria-label') || i.placeholder || '').slice(0, 24)).slice(0, 20),
      };
    });
    console.log('    [' + label + ']', JSON.stringify(d));
  } catch (e) { console.log('    [diag failed]', e.message); }
  try {
    const file = OUT + '/' + label.replace(/[^a-z0-9-]+/gi, '_') + '.jpg';
    await page.screenshot({ path: file, type: 'jpeg', quality: 55 });
    if (process.env.CI && shots < 3) { shots++; console.log('PHASE1-SHOT ' + label + ' BEGIN\n' + readFileSync(file).toString('base64').replace(/.{1,2000}/g, '$&\n') + 'PHASE1-SHOT ' + label + ' END'); }
  } catch (e) {}
}

async function step(page, name, fn) {
  try { await fn(); console.log('  ok  ', name); }
  catch (e) { fails.push(name); console.log('  FAIL', name, '\n    ', String(e.message).split('\n').slice(0, 12).join('\n     ')); await diag(page, name.slice(0, 40)); }
}

async function clickText(page, re, scope = 'button') {
  const loc = page.locator(scope).filter({ hasText: re }).filter({ visible: true }).first();
  await loc.click({ timeout: 4000 });
}
async function nav(page, pageName) {
  await page.locator('.nova-nav .nova-tab[data-page="' + pageName + '"], .nova-tab[data-page="' + pageName + '"]').filter({ visible: true }).first().click({ timeout: 4000 })
    .catch(() => page.evaluate((p) => window.novaSwitchPage(p), pageName));
  await page.waitForTimeout(400);
}
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

const ctx = await newCtx();
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('dialog', (d) => d.dismiss().catch(() => {}));
await page.goto(BASE + '#sale', { waitUntil: 'load' });
await page.waitForFunction(() => window.novaCatalog && window.novaSales && window.novaStock && window.NOVA_DEMO && window.NOVA_DEMO.products.length > 100, null, { timeout: 20000 });

// the item we sell today: a real price-list item with a code and a price
const item = await page.evaluate(() => {
  const p = window.NOVA_DEMO.products.find((x) => x && x.barcode && x.price > 5 && /^[0-9]{6,}$/.test(String(x.barcode)));
  return { code: String(p.barcode), name: p.name, price: p.price };
});
const stockNow = () => page.evaluate((c) => { const p = window.NOVA_DEMO.products.find((x) => String(x.barcode) === c); return window.novaStockNow(p); }, item.code);
console.log('  item', JSON.stringify(item), 'source', await page.evaluate(() => window.novaCatalog.source));

let s0 = null, saleNo = null, total = 0;
await step(page, 'opening stock for the item (10 boxes, far expiry)', async () => {
  const r = await page.evaluate((c) => {
    const exp = new Date(Date.now() + 400 * 864e5).toISOString().slice(0, 10);
    return window.novaStock.addLot({ barcode: c, lot: 'OPEN1', expiry: exp, qty: 10 });
  }, item.code);
  assert.ok(r && r.ok !== false, 'addLot ' + JSON.stringify(r));
  s0 = await stockNow();
  assert.ok(Number(s0) > 0, 'stock after opening ' + s0);
});

await step(page, 'open the shift with 500 in the drawer', async () => {
  const note = page.locator('#nxShiftNote');
  if (await note.isVisible().catch(() => false)) await note.click(); else await nav(page, 'shift');
  await page.waitForTimeout(500);
  await clickText(page, /^\s*افتح الوردية\s*$/);
  await page.waitForTimeout(300);
  await page.locator('#nsoWho').fill('منى'); // red-team R7: the cashier name is mandatory
  const box = page.locator('.nso-amt');
  await box.fill('500');
  await page.locator('[role=dialog] button, .modal.active button').filter({ hasText: /^\s*افتح( الوردية)?\s*$/ }).filter({ visible: true }).first().click();
  await page.waitForTimeout(500);
  const st = await page.evaluate(() => JSON.parse(localStorage.getItem('nova-rx-shift-v1') || 'null'));
  assert.ok(st && (st.open || st.openedAt || st.start || Object.keys(st).length), 'shift state ' + JSON.stringify(st));
  assert.ok(await overflow(page) <= 1, 'shift page sideways scroll ' + await overflow(page));
});

await step(page, 'sell one box by code, pay cash, receipt', async () => {
  await nav(page, 'sale');
  // the cashier already clicked around (shift page and back): the start-up «new invoice starts on the customer» open must not land now
  await page.waitForTimeout(1500);
  assert.ok(!(await page.locator('#uxCustPick').isVisible().catch(() => false)), 'the customer box opened over the search after the shift was opened');
  const before = await page.evaluate(() => window.novaSales.list().length);
  const s = page.locator('#mainSearchInput');
  await s.click(); await s.fill(item.code); await s.press('Enter');
  await page.waitForTimeout(300);
  assert.ok(await page.locator('#invoiceTableBody tr').count() >= 1, 'line added');
  total = money(await page.locator('#displayGrandTotal').textContent());
  assert.ok(total > 0, 'total ' + total);
  // the cashier's keys: F9 (cash amount is prefilled), then Enter; the big button is the fallback
  await page.keyboard.press('F9');
  await page.waitForTimeout(500);
  await page.keyboard.press('Enter');
  const sold = await page.waitForFunction((n) => window.novaSales.list().length > n, before, { timeout: 3000 }).then(() => true, () => false);
  if (!sold) {
    console.log('    F9 + Enter did not finish the sale; trying the button');
    await page.locator('#btnCheckout').click({ timeout: 3000 });
    await page.waitForTimeout(500);
    if (await page.evaluate(() => { const m = document.getElementById('checkoutModal'); return !!(m && m.classList.contains('active')); })) await page.keyboard.press('Enter');
    await page.waitForFunction((n) => window.novaSales.list().length > n, before, { timeout: 5000 });
  }
  const sale = await page.evaluate(() => window.novaSales.list()[0]);
  saleNo = sale.number; assert.equal(sale.status, 'final');
  assert.ok(Math.abs(Number(sale.total) - total) < 0.01, 'sale total ' + sale.total + ' vs screen ' + total);
  const s1 = await stockNow();
  assert.ok(Number(s1) < Number(s0), 'stock went down ' + s0 + ' -> ' + s1);
  await page.keyboard.press('Escape');
  await page.evaluate(() => { const r = document.getElementById('receiptModal'); if (r) r.classList.remove('active'); });
});

await step(page, 'full return from the invoices list puts the stock back', async () => {
  await nav(page, 'invoices');
  await page.locator('[data-return]').filter({ visible: true }).first().click({ timeout: 4000 });
  await page.waitForSelector('.nova-return-overlay', { timeout: 4000 });
  await page.waitForTimeout(500); // the dialog ignores presses in its first 400 ms (double-press guard)
  await page.locator('#novaRetAll').click();
  await page.locator('[data-ret-chip="رجوع العميل"]').click();
  assert.equal(await page.locator('#novaRetReason').inputValue(), 'رجوع العميل', 'reason chip fills the reason');
  await page.locator('#novaRetOk').click();
  await page.waitForFunction(() => window.novaSales.returns().length >= 1, null, { timeout: 5000 });
  const s2 = await stockNow();
  assert.equal(Number(s2), Number(s0), 'stock back to opening');
  assert.ok(await overflow(page) <= 1, 'invoices sideways scroll');
});

await step(page, 'close the shift: count matches the expected drawer', async () => {
  await page.evaluate(() => { document.querySelectorAll('.nova-return-overlay').forEach((e) => e.remove()); });
  await nav(page, 'shift');
  await page.waitForTimeout(500);
  const exp = money(await page.locator('#novaShiftExpected').first().textContent({ timeout: 4000 }));
  assert.ok(Number.isFinite(exp), 'expected drawer ' + exp);
  assert.ok(Math.abs(exp - 500) < 0.01, 'sale then full cash refund leaves the opening 500, got ' + exp);
  await page.locator('#novaShiftCount').fill(String(exp));
  await page.locator('#novaShiftDo').click();
  await page.waitForTimeout(600);
  const confirm = page.locator('[role=dialog] button, .modal.active button').filter({ hasText: /قفل|تأكيد/ }).filter({ visible: true });
  if (await confirm.count()) await confirm.first().click();
  await page.waitForTimeout(500);
  const closings = await page.evaluate(() => JSON.parse(localStorage.getItem('nova-rx-shift-closings-v1') || '[]'));
  assert.ok(Array.isArray(closings) ? closings.length >= 1 : Object.keys(closings).length >= 1, 'a closing was saved');
});

await step(page, 'day report opens and shows the day', async () => {
  await nav(page, 'shift');
  await page.waitForTimeout(400);
  await page.locator('#novaShiftPrintAfter, #novaShiftPrint, #novaPrintDay').filter({ visible: true }).first().click({ timeout: 4000 });
  await page.waitForSelector('#novaDayReportModal', { timeout: 4000 });
  const rep = page.locator('#novaDayReportModal #novaDayReport');
  assert.ok(await rep.isVisible(), 'report preview is visible on screen');
  const txt = await rep.innerText();
  assert.match(txt, /120/, 'report shows the 120 sale and refund');
  assert.match(txt, /عدد الفواتير\s+1(?!\d)/, 'report counts the one invoice of the shift');
  assert.ok(await page.locator('#novaDayReport .nova-dr-head').isVisible() && (await page.locator('#novaDayReport .nova-dr-head').boundingBox()).y >= 0, 'report opens at its top (pharmacy name visible)');
  assert.ok(await overflow(page) <= 1, 'report sideways scroll');
  if (process.env.CI) { const b = (await page.screenshot({ type: 'jpeg', quality: 60 })).toString('base64'); console.log('PHASE1-OK-SHOT day-report BEGIN\n' + b.match(/.{1,4000}/g).join('\n') + '\nPHASE1-OK-SHOT day-report END'); }
  // what the printer gets: only the report, not the app behind it
  await page.evaluate(() => document.body.classList.add('nova-printing-report'));
  await page.emulateMedia({ media: 'print' });
  try {
    assert.ok(await rep.isVisible(), 'report is printed');
    const box = await rep.boundingBox();
    assert.ok(box && box.height > 100, 'printed report has content');
    assert.equal(await page.locator('#btnCheckout, #novaDayPrintGo').filter({ visible: true }).count(), 0, 'app screen and print button are not printed');
  } finally {
    await page.emulateMedia({ media: 'screen' });
    await page.evaluate(() => document.body.classList.remove('nova-printing-report'));
  }
  await page.keyboard.press('Escape');
});

let backupText = null;
await step(page, 'encrypted full backup is created', async () => {
  await page.waitForFunction(() => window.novaFullBackup, null, { timeout: 4000 }).catch(async () => { await nav(page, 'settings'); });
  await page.waitForFunction(() => window.novaFullBackup, null, { timeout: 8000 });
  backupText = await page.evaluate(async (p) => { const r = await window.novaFullBackup.create(p); return await r.blob.text(); }, PASS);
  assert.ok(backupText && backupText.length > 200, 'backup size');
  assert.ok(!backupText.includes(item.name), 'backup is encrypted (no item name in clear text)');
  writeFileSync(OUT + '/rehearsal.novabak', backupText);
});

await step(page, 'no page errors on the first day', async () => assert.deepEqual(errors, []));
await ctx.close();

// a second, empty device restores the backup
const ctx2 = await newCtx();
const p2 = await ctx2.newPage();
const e2 = [];
p2.on('pageerror', (e) => e2.push(e.message));
p2.on('dialog', (d) => d.accept().catch(() => {}));
await p2.goto(BASE + '#sale', { waitUntil: 'load' });
await p2.waitForFunction(() => window.novaSales && window.novaStock && window.NOVA_DEMO && window.NOVA_DEMO.products.length > 100, null, { timeout: 20000 });
await step(p2, 'restore on a new device brings back the invoice, the return and the stock', async () => {
  assert.ok(backupText, 'no backup from the first device');
  assert.equal(await p2.evaluate(() => window.novaSales.list().length), 0, 'new device starts empty');
  await p2.waitForFunction(() => window.novaFullBackup, null, { timeout: 4000 }).catch(async () => { await nav(p2, 'settings'); });
  await p2.waitForFunction(() => window.novaFullBackup, null, { timeout: 8000 });
  const sum = await p2.evaluate(async ({ t, p }) => { const r = await window.novaFullBackup.restore(t, p); return r || true; }, { t: backupText, p: PASS });
  console.log('    restore summary', JSON.stringify(sum).slice(0, 300));
  await p2.reload({ waitUntil: 'load' });
  await p2.waitForFunction(() => window.novaSales && window.novaStock && window.NOVA_DEMO && window.NOVA_DEMO.products.length > 100, null, { timeout: 20000 });
  const got = await p2.evaluate((c) => ({ n: window.novaSales.list().length, num: (window.novaSales.list()[0] || {}).number, ret: window.novaSales.returns().length, stock: window.novaStockNow(window.NOVA_DEMO.products.find((x) => String(x.barcode) === c)) }), item.code);
  assert.equal(got.n, 1, 'one invoice ' + JSON.stringify(got));
  assert.equal(String(got.num), String(saleNo), 'same invoice number');
  assert.equal(got.ret, 1, 'one return');
  assert.equal(Number(got.stock), Number(s0), 'same stock');
});
await step(p2, 'wrong passphrase is refused and changes nothing', async () => {
  const r = await p2.evaluate(async (t) => { try { await window.novaFullBackup.restore(t, 'wrong-pass'); return 'restored'; } catch (e) { return e.code || e.message; } }, backupText);
  assert.notEqual(r, 'restored');
  assert.equal(await p2.evaluate(() => window.novaSales.list().length), 1);
});
await step(p2, 'no page errors on the restored device', async () => assert.deepEqual(e2, []));
await ctx2.close();
await browser.close();

console.log(`PHASE1 first day: ${fails.length ? fails.length + ' failed' : 'all passed'}, ${writes} non-GET requests blocked`);
if (fails.length) throw new Error('phase1-first-day failed: ' + fails.join(' | '));
