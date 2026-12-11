// Jobs Batch 2 verification:
// 1. Single drawer cash calculation & label across Shift and Accounts (+ matching lowStock count on STOCK LIVE)
// 2. Invoices defaults to Today, paginates at 50 with Show-50-more, and search still finds older invoices
// 3. Shift closed shows only Open Shift button; open shows expected, counted, and Close button
// 4. Customers hides frozen loyalty UI (tier, visits, points) even when customer records carry them
// 5. Products hides empty Stock & Expiry columns on fresh STOCK LIVE until first count/receiving, then shows them
// Bonus: Credit/Split checkout shows the attached customer name
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const ROOT = process.env.NOVA_TEST_ROOT ? path.resolve(process.env.NOVA_TEST_ROOT) : process.cwd();
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2'
};

const server = http.createServer((req, res) => {
  const u = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
  const rel = u === '/' ? 'index.html' : u.replace(/^\/+/, '');
  const fp = path.resolve(ROOT, rel);
  if (!fp.startsWith(ROOT + path.sep) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) {
    res.writeHead(404).end('not found');
    return;
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(fp).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}/`;
const snapshot = fs.readFileSync(path.join(ROOT, 'data/emergency-stock.json'), 'utf8');
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });

async function newPage(initFn, arg) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, locale: 'ar-EG', serviceWorkers: 'block' });
  await ctx.route('**/*', r => {
    const q = r.request(), u = q.url();
    if (u.includes('/emergency/stock.json')) return r.fulfill({ status: 200, contentType: 'application/json', body: snapshot });
    if (q.method() !== 'GET' && q.method() !== 'HEAD') return r.abort();
    return u.startsWith(BASE) || u.startsWith('data:') || u.startsWith('blob:') ? r.continue() : r.abort();
  });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(String(e.message || e)));
  await page.addInitScript(() => {
    window.NOVA_STOCK_PROBE = true;
    window.print = () => {};
    try { localStorage.setItem('nova-rx-language', 'ar'); localStorage.setItem('nova-rx-onboarding-done', '1'); } catch {}
  });
  if (initFn) await page.addInitScript(initFn, arg);
  await page.goto(BASE, { waitUntil: 'load' });
  await page.waitForFunction(() => window.novaCatalog && window.novaCatalog.source === 'STOCK LIVE' && window.novaSales && window.novaStock, null, { timeout: 30000 });
  return { ctx, page, errs };
}

try {
  // ---- Test 1: Drawer parity (hot + archived simulation) + lowStock parity + Shift closed/open state ----
  {
    const now = Date.now();
    const today = new Date(); today.setHours(1, 0, 0, 0);
    const tBase = Math.max(today.getTime(), now - 3600000);
    const { ctx, page, errs } = await newPage(({ tBase }) => {
      // Closed shift with stale counted value from prior close
      localStorage.setItem('nova-rx-shift-v1', JSON.stringify({ float: 500, counted: 99999, closedId: 'SC0', closedAt: tBase - 1000 }));
      localStorage.setItem('nova-rx-shift-closings-v1', JSON.stringify([{ id: 'SC0', at: tBase - 1000, period: 'day', periodLabel: 'اليوم', float: 500, expected: 500, counted: 495, diff: -5 }]));
      localStorage.setItem('nova-rx-sales-v1', JSON.stringify([
        { id: 'S-HOT-1', number: 'S-000101', at: new Date(tBase + 1000).toISOString(), payment: 'cash', total: 100, vat: 0, lines: [{ name: 'A', qty: 1, price: 100 }] }
      ]));
      localStorage.setItem('nova-rx-cash-out-v1', JSON.stringify([
        { id: 'CO-1', at: tBase + 2000, amount: 25, note: 'test' }
      ]));
      localStorage.setItem('nova-rx-lots-v1', JSON.stringify([
        { key: '30000426', lot: 'L1', expiry: '2027-12-31', qty: 5 }
      ]));
      // PHASE3: a shortage needs a minimum (the item's own, or 7 days of its sales)
      localStorage.setItem('nova-rx-item-limits-v1', JSON.stringify({ '30000426': { min: 10, max: 20, shelf: '' } }));
    }, { tBase });

    // Inject an archived sale into novaSales.uiList while keeping list() hot-only (reproduces the 395,516 vs 110,344 bug)
    await page.evaluate((tBase) => {
      const archSale = { id: 'S-ARCH-1', number: 'S-000050', at: new Date(tBase + 500).toISOString(), payment: 'cash', total: 200, vat: 0, lines: [{ name: 'B', qty: 1, price: 200 }] };
      const origUi = window.novaSales.uiList;
      window.novaSales.uiList = (fromMs) => origUi(fromMs).concat([archSale]);
    }, tBase);

    // Check Shift CLOSED state first
    await page.evaluate(() => window.novaSwitchPage('reports', 'shift'));
    await page.waitForSelector('#novaShiftOpenBtn');
    assert.equal(await page.locator('#novaShiftOpenBtn').isVisible(), true, 'closed shift shows Open Shift button');
    assert.equal(await page.locator('#novaShiftExpected').isVisible(), false, 'closed shift hides expected amount');
    assert.equal(await page.locator('#novaShiftCount').isVisible(), false, 'closed shift hides counted input');
    assert.equal(await page.locator('#novaShiftDo').isVisible(), false, 'closed shift hides close button');
    assert.equal(await page.locator('#novaShiftExpBar').isVisible(), false, 'closed shift hides expense bar');
    const shiftClosedExp = await page.locator('#novaShiftExpected').getAttribute('data-amount');
    assert.equal(shiftClosedExp, '775.00', 'drawer expected = 500 + 100 + 200 - 25 = 775.00');

    // Check Accounts (Reports) matches exact same drawer expected AND label AND lowStock
    await page.evaluate(() => window.novaSwitchPage('reports'));
    await page.waitForSelector('.rep-secs [data-rsec="money"]');
    await page.locator('.rep-secs [data-rsec="money"]').click();
    await page.waitForSelector('#novaRepMoney');
    const acct = await page.evaluate(() => {
      const d = window.novaOwnerDash.compute(Date.now());
      const mcText = document.querySelector('#novaRepMoney .rep-mc')?.innerText || '';
      return { expected: d.cashDrawer.expected, low: d.lowStock, mcText };
    });
    assert.equal(acct.expected, 775, 'Accounts cashDrawer.expected matches Shift (775)');
    assert.ok(acct.mcText.includes('المتوقع في الدرج') && acct.mcText.includes('775.00'), 'Accounts uses unified label and value: ' + acct.mcText);
    assert.ok(!acct.mcText.includes('كاش الدرج المتوقع'), 'old mismatched label removed');
    assert.equal(acct.low.available, true, 'Accounts lowStock available on STOCK LIVE lots');
    assert.equal(acct.low.count, 1, 'Accounts lowStock matches Products نواقص (1)');

    // Open Shift with float 250 -> expected/counted/close become visible and expected updates cleanly
    await page.evaluate(() => window.novaSwitchPage('reports', 'shift'));
    await page.locator('#novaShiftOpenBtn').click();
    const dlg = page.locator('[role=dialog][aria-modal=true]').last();
    await dlg.locator('input[type=number]').fill('250');
    await dlg.locator('button[type=submit]').click();
    await page.waitForTimeout(200);
    assert.equal(await page.locator('#novaShiftExpected').isVisible(), true, 'open shift shows expected');
    assert.equal(await page.locator('#novaShiftCount').isVisible(), true, 'open shift shows counted input');
    assert.equal(await page.locator('#novaShiftDo').isVisible(), true, 'open shift shows close button');
    assert.equal(await page.locator('#novaShiftCount').inputValue(), '', 'no stale counted carried from prior closed shift');
    assert.deepEqual(errs, [], 'no page errors in Test 1');
    await ctx.close();
  }

  // ---- Test 2: Invoices defaults to Today + pagination 50 + search finds older ----
  {
    const now = Date.now();
    const yday = now - 86400000 * 2;
    const { ctx, page, errs } = await newPage(({ now, yday }) => {
      const arr = [];
      for (let i = 0; i < 65; i++) {
        arr.push({ id: 'ST-' + i, number: 'S-' + String(1000 + i), at: new Date(now - i * 1000).toISOString(), payment: 'cash', total: 10, lines: [{ name: 'صنف', qty: 1, price: 10 }] });
      }
      arr.push({ id: 'SY-1', number: 'S-000099', at: new Date(yday).toISOString(), payment: 'cash', total: 55, lines: [{ name: 'قديـم', qty: 1, price: 55 }] });
      localStorage.setItem('nova-rx-sales-v1', JSON.stringify(arr));
    }, { now, yday });

    await page.evaluate(() => window.novaSwitchPage('invoices'));
    await page.waitForSelector('.nova-inv-per [data-inv-per="today"]');
    assert.equal(await page.locator('.nova-inv-per [data-inv-per="today"]').getAttribute('aria-pressed'), 'true', 'Invoices defaults to today');
    await page.waitForTimeout(300);
    assert.equal(await page.locator('#novaInvRows .nova-invoice-row').count(), 50, 'Invoices paginates at 50 rows');
    assert.ok(await page.locator('#novaInvMore').isVisible(), 'Show 50 more button visible');
    await page.locator('#novaInvMore').click();
    await page.waitForTimeout(300);
    assert.equal(await page.locator('#novaInvRows .nova-invoice-row').count(), 65, 'Show more loads remaining today rows');

    // Searching by older invoice number finds it even from default view
    await page.locator('#novaFilter').fill('S-000099');
    await page.waitForTimeout(200);
    assert.equal(await page.locator('#novaInvRows .nova-invoice-row').count(), 1, 'search finds older invoice');
    assert.deepEqual(errs, [], 'no page errors in Test 2');
    await ctx.close();
  }

  // ---- Test 3: Customers hides frozen loyalty UI + Credit customer name in checkout ----
  {
    const { ctx, page, errs } = await newPage(() => {
      localStorage.setItem('nova-rx-demo-customers-v1', JSON.stringify([
        { id: 'DEMO-L1', name: 'د. سارة علي', phone: '01011223344', tier: 'gold', visits: 12, points: 450, pastInvoices: [] }
      ]));
    });

    await page.evaluate(() => window.novaSwitchPage('customers'));
    await page.waitForSelector('[data-cust-row="DEMO-L1"]');
    assert.equal(await page.locator('.nova-tier-badge').count(), 0, 'no loyalty tier badges');
    const hdrs = await page.locator('#novaPageView thead th').allInnerTexts();
    for (const bad of ['المستوى', 'الزيارات', 'النقاط']) assert.ok(!hdrs.includes(bad), 'no loyalty header: ' + bad);
    const kpiTxt = await page.locator('#novaPageView .nova-kpis').innerText();
    assert.ok(!kpiTxt.includes('إجمالي الزيارات') && !kpiTxt.includes('نقاط الولاء'), 'no loyalty KPIs: ' + kpiTxt);
    await page.locator('[data-cust-row="DEMO-L1"] td').first().click();
    await page.waitForSelector('#novaCustDetail');
    const detTxt = await page.locator('#novaCustDetail').innerText();
    assert.ok(!detTxt.includes('المستوى') && !detTxt.includes('الزيارات') && !detTxt.includes('النقاط'), 'no loyalty rows in customer detail');

    // Bonus: credit checkout displays customer name
    await page.evaluate(() => window.novaSwitchPage('sale'));
    await page.keyboard.press('F3');
    await page.locator('#mainSearchInput').fill('01011223344');
    await page.waitForTimeout(200);
    await page.locator('#mainSearchInput').press('Enter');
    await page.locator('#mainSearchInput').fill('30000426');
    await page.locator('#mainSearchInput').press('Enter');
    await page.keyboard.press('F9');
    await page.waitForSelector('#checkoutModal.active');
    await page.keyboard.press('F11'); // credit
    await page.waitForTimeout(100);
    assert.match(await page.locator('#checkoutCreditCust').innerText(), /سارة علي/, 'credit checkout shows attached customer name');
    const custColor = await page.evaluate(() => {
      if (window.NovaTheme && window.NovaTheme.set) window.NovaTheme.set('light');
      document.documentElement.setAttribute('data-nova-theme', 'light');
      return getComputedStyle(document.getElementById('checkoutCreditCust')).color;
    });
    assert.notEqual(custColor, 'rgb(121, 201, 235)', 'credit customer contrast fixed in light theme, got ' + custColor);
    assert.deepEqual(errs, [], 'no page errors in Test 3');
    await ctx.close();
  }

  // ---- Test 4: Products hides empty Stock & Expiry columns on fresh STOCK LIVE, reveals after receiving ----
  {
    const { ctx, page, errs } = await newPage();
    await page.evaluate(() => window.novaSwitchPage('products'));
    await page.waitForSelector('#novaStockNotice');
    const hdrFresh = await page.locator('.nova-prod-cards thead th').allInnerTexts();
    assert.ok(!hdrFresh.includes('الرصيد'), 'fresh STOCK LIVE hides empty Stock column');
    assert.ok(!hdrFresh.includes('أقرب صلاحية'), 'fresh STOCK LIVE hides empty Expiry column');

    // Receive 1 item -> both columns appear automatically with counted item first
    await page.evaluate(() => {
      const p = window.NOVA_DEMO.products[50];
      window.novaStock.addLot({ key: window.novaStock.keyOf(p), lot: 'L-NEW', expiry: '2028-06-30', qty: 12 });
      window.novaSwitchPage('products');
    });
    await page.waitForSelector('.nova-prod-cards thead th');
    const hdrAfter = await page.locator('.nova-prod-cards thead th').allInnerTexts();
    assert.ok(hdrAfter.includes('الرصيد'), 'Stock column appears after receiving');
    assert.ok(hdrAfter.includes('أقرب صلاحية'), 'Expiry column appears after receiving');
    assert.match(await page.locator('#novaRows tr:first-child td.pc-stock').innerText(), /12/, 'counted item sorted to top');
    // Depleted (0 qty) item counted in Products نواقص matching Accounts lowStock, and price sort keeps Stock/Expiry columns
    await page.evaluate(() => {
      const p0 = window.NOVA_DEMO.products[400];
      window.novaStock.addLot({ key: window.novaStock.keyOf(p0), lot: 'L-ZERO', expiry: '2028-06-30', qty: 1 });
      window.novaSales.add({ payment: 'cash', lines: [{ key: window.novaStock.keyOf(p0), name: p0.name, barcode: p0.barcode, unit: 'box', unitFactor: 1, price: p0.price, qty: 1, discount: 0 }] });
      window.novaSwitchPage('products');
    });
    await page.waitForSelector('.nova-prod-cards thead th');
    const lowChip = await page.locator('[data-chip-count="low"]').innerText();
    const dashLow = await page.evaluate(() => window.novaOwnerDash.compute(Date.now()).lowStock.count);
    assert.equal(Number(lowChip.replace(/,/g, '')), dashLow, 'Products نواقص includes 0-qty items matching Accounts lowStock');
    await page.locator('th [data-sort="price"]').click();
    await page.waitForTimeout(100);
    const hdrPriceSort = await page.locator('.nova-prod-cards thead th').allInnerTexts();
    assert.ok(hdrPriceSort.includes('الرصيد') && hdrPriceSort.includes('أقرب صلاحية'), 'Stock & Expiry stay visible under price sort');
    assert.deepEqual(errs, [], 'no page errors in Test 4');
    await ctx.close();
  }

  // ---- Test 5: Reviewers regression check (pre-shift sale isolation, shift drawer expense refresh, single green close button, future lastClosing open) ----
  {
    const now = Date.now();
    const tBase = Math.max(new Date().setHours(1, 0, 0, 0), now - 3600000);
    const { ctx, page, errs } = await newPage(({ tBase }) => {
      localStorage.setItem('nova-rx-sales-v1', JSON.stringify([
        { id: 'S-PRE-1', number: 'S-000201', at: new Date(tBase + 1000).toISOString(), payment: 'cash', total: 100, vat: 0, lines: [{ name: 'A', qty: 1, price: 100 }] }
      ]));
    }, { tBase });

    await page.evaluate(() => window.novaSwitchPage('reports', 'shift'));
    await page.waitForSelector('#novaShiftOpenBtn');
    await page.locator('#novaShiftOpenBtn').click();
    let dlg = page.locator('[role=dialog][aria-modal=true]').last();
    await dlg.locator('input[type=number]').fill('500');
    await dlg.locator('button[type=submit]').click();
    await page.waitForSelector('#novaShiftExpected');
    assert.equal(await page.locator('#novaShiftExpected').getAttribute('data-amount'), '500.00', 'pre-shift sale excluded on first shift open');
    const ssot1 = await page.evaluate(() => window.novaDrawerExpected().expected);
    assert.equal(ssot1, 500, 'novaDrawerExpected matches Shift on first open');

    // Record drawer expense while on Shift -> #novaShiftExpected & #novaShiftExpSum update immediately
    await page.evaluate(() => window.novaCashOut.add(45, 'test exp', 'cashier'));
    await page.waitForFunction(() => document.getElementById('novaShiftExpected')?.getAttribute('data-amount') === '455.00', null, { timeout: 5000 });

    // Close shift -> single visible green button (#novaShiftOpenNew), #novaShiftOpenBtn hidden/absent
    await page.locator('#novaShiftCount').fill('455');
    await page.locator('#novaShiftDo').click();
    await page.waitForSelector('#novaShiftSummary');
    const visGreens = await page.evaluate(() => [...document.querySelectorAll('#novaPageView .btn-primary')].filter(b => b.offsetParent !== null).map(b => b.id));
    assert.deepEqual(visGreens, ['novaShiftOpenNew'], 'only one green primary button after shift close: ' + JSON.stringify(visGreens));

    // Set closing timestamp into future -> opening next shift still succeeds cleanly
    await page.evaluate(() => {
      const cls = JSON.parse(localStorage.getItem('nova-rx-shift-closings-v1') || '[]');
      if (cls.length) { cls[cls.length - 1].at = Date.now() + 3600000; localStorage.setItem('nova-rx-shift-closings-v1', JSON.stringify(cls)); }
    });
    await page.locator('#novaShiftOpenNew').click();
    dlg = page.locator('[role=dialog][aria-modal=true]').last();
    await dlg.locator('input[type=number]').fill('200');
    await dlg.locator('button[type=submit]').click();
    await page.waitForFunction(() => document.getElementById('novaShiftCount')?.offsetParent !== null && document.getElementById('novaShiftExpected')?.getAttribute('data-amount') === '200.00', null, { timeout: 5000 });
    assert.deepEqual(errs, [], 'no page errors in Test 5');
    await ctx.close();
  }

  console.log('jobs-batch2 PASS');
} finally {
  await browser.close();
  server.close();
}
