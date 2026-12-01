// CHK-RACE / CHK-SCAN (team review 2026-12-01): a fast cashier's Enter after F9 must finish the sale,
// and a barcode scanned into the payment window's cash field must add the item, not become money. Fake data, local only.
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const BASE = process.env.NOVA_URL || 'http://127.0.0.1:8765/';
const snapshot = readFileSync(new URL('../../data/emergency-stock.json', import.meta.url), 'utf8');
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });
try {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, locale: 'ar-EG' });
  await ctx.route('**/*', (r) => { const q = r.request(), u = q.url(); if (q.method() !== 'GET' && q.method() !== 'HEAD') return r.abort(); return u.startsWith(new URL(BASE).origin) || u.startsWith('data:') ? r.continue() : r.abort(); });
  const page = await ctx.newPage();
  await page.route('**/emergency/stock.json', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: snapshot }));
  await page.addInitScript(() => { try { window.NOVA_STOCK_PROBE = true; window.print = () => {}; if (!sessionStorage.getItem('seeded')) { localStorage.clear(); sessionStorage.setItem('seeded', '1'); } localStorage.setItem('nova-rx-language', 'ar'); localStorage.removeItem('nova-rx-receipt-preview'); localStorage.removeItem('nova.activePage'); } catch {} });
  await page.goto(BASE, { waitUntil: 'load' });
  await page.waitForFunction(() => window.novaCatalog && window.novaCatalog.source === 'STOCK LIVE' && window.novaPay, null, { timeout: 15000 });
  const prods = await page.evaluate(() => window.NOVA_DEMO.products.filter((p) => p && /^\d{6,}$/.test(p.barcode || '') && p.price > 0).slice(0, 2).map((p) => ({ b: p.barcode, price: p.price })));
  const st = () => page.evaluate(() => ({ open: document.getElementById('checkoutModal').classList.contains('active'), rows: [...document.querySelectorAll('#invoiceTableBody tr')].filter((r) => r.getBoundingClientRect().height > 1 && r.innerText.trim()).length, cash: document.getElementById('inputCashReceived').value }));
  const skipGate = async () => { if (await page.locator('#customerCheckoutGate').isVisible()) { await page.keyboard.press('Escape'); } };

  // 1) race: barcode, Enter, F9, Enter with no waits
  await page.evaluate(() => { window.novaSwitchPage && window.novaSwitchPage('sale'); });
  await page.evaluate(() => { try { document.getElementById('gateSkip') && document.getElementById('gateSkip').click(); } catch {} });
  for (let i = 0; i < 2; i++) {
    await page.focus('#mainSearchInput'); await page.keyboard.type(prods[0].b); await page.keyboard.press('Enter'); await page.waitForTimeout(200);
    await page.keyboard.press('F9'); await skipGate(); await page.keyboard.press('Enter');
    await page.waitForTimeout(1500);
    const s = await st();
    if (s.open || s.rows) { await page.keyboard.press('Escape'); await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /فاتورة جديدة/.test(x.innerText)); b && b.click(); }); await page.waitForTimeout(300); await page.keyboard.press('Enter').catch(() => {}); }
    assert.ok(!s.open && s.rows === 0, 'fast Enter after F9 finishes the sale (run ' + (i + 1) + '): ' + JSON.stringify(s));
  }
  console.log('  ok fast Enter after F9 finishes the sale');

  // 1b) F9 twice fast opens the window but never confirms the sale by itself (owner/Jobs 2026-12-01: only Enter confirms)
  await page.focus('#mainSearchInput'); await page.keyboard.type(prods[0].b); await page.keyboard.press('Enter'); await page.waitForTimeout(200);
  await page.keyboard.press('F9'); await page.keyboard.press('F9'); await page.waitForTimeout(1500);
  { const s = await st(); assert.ok(s.open && s.rows === 1, 'double F9 leaves the payment window open: ' + JSON.stringify(s)); }
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  // 1c) a scanner burst right after F9 (window still opening): its Enter must not confirm the sale
  await page.keyboard.press('F9'); await page.keyboard.type(prods[1].b, { delay: 3 }); await page.keyboard.press('Enter'); await page.waitForTimeout(1500);
  { const s = await st(); assert.ok(s.rows >= 1 && (s.open || s.rows >= 1), 'scanner Enter while opening did not finish the sale: ' + JSON.stringify(s)); assert.ok(s.open, 'payment window still open, nothing confirmed: ' + JSON.stringify(s)); }
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /فاتورة جديدة/.test(x.innerText)); b && b.click(); }); await page.waitForTimeout(300); await page.keyboard.press('Enter').catch(() => {}); await page.waitForTimeout(300);
  // 1d) human-speed double F9 (150 ms) only opens; 1e) Enter then Esc while opening sells nothing (QA H1/M1)
  await page.focus('#mainSearchInput'); await page.keyboard.type(prods[0].b); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
  await page.keyboard.press('F9'); await page.waitForTimeout(150); await page.keyboard.press('F9'); await page.waitForTimeout(1200);
  { const s = await st(); assert.ok(s.open && s.rows === 1, 'double F9 150 ms apart only opens: ' + JSON.stringify(s)); }
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  const sales0 = await page.evaluate(() => window.novaSales.listRO().length);
  await page.keyboard.press('F9'); await page.keyboard.press('Enter'); await page.keyboard.press('Escape'); await page.waitForTimeout(1500);
  { const s = await st(), n = await page.evaluate(() => window.novaSales.listRO().length); assert.ok(!s.open && s.rows === 1 && n === sales0, 'Esc while opening cancels: ' + JSON.stringify(s) + ' sales ' + sales0 + '->' + n); }
  await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /فاتورة جديدة/.test(x.innerText)); b && b.click(); }); await page.waitForTimeout(300); await page.keyboard.press('Enter').catch(() => {}); await page.waitForTimeout(300);
  console.log('  ok double F9 / scanner Enter / Esc while opening do not confirm');

  // 2) scan while the payment window is open
  await page.focus('#mainSearchInput'); await page.keyboard.type(prods[0].b); await page.keyboard.press('Enter'); await page.waitForTimeout(400);
  await page.keyboard.press('F9'); await page.waitForFunction(() => document.getElementById('checkoutModal').classList.contains('active'), null, { timeout: 3000 });
  await page.waitForTimeout(300);
  await page.keyboard.type(prods[1].b, { delay: 5 }); await page.keyboard.press('Enter'); await page.waitForTimeout(1200);
  const s2 = await st();
  assert.ok(s2.open, 'payment window reopens after the scan');
  assert.equal(s2.rows, prods[0].b === prods[1].b ? 1 : 2, 'scanned item added to the invoice');
  assert.ok(Number(s2.cash) < 100000, 'barcode did not become the cash amount: ' + s2.cash);
  console.log('  ok scan in payment window adds the item');
  await ctx.close();
} finally { await browser.close(); }
