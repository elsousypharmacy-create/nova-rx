// Jobs Batch 3 verification:
// 1. /purchases.html#needs shows the exact same shortages as Stock & Accounts (novaStockNow), and «الشيفت» replaced by «الوردية»
// 2. Accounts («الحسابات») mounts only active section's card (no 22 hidden cards) and keeps <= 1 visible green button per section
// 3. Invoices row elements decluttered (<= 12 elements/row) while reprint & return actions still work
// 4. Settings removes product-decision controls (touch button size, receipt preview, sound tick) while keeping sale rules
// 5. Single home for Expenses (#novaExpensesSection in Accounts; Shift shows compact summary + link #novaShiftExpGo)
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
  const rel = u === '/' ? 'index.html' : (u === '/purchases' ? 'purchases.html' : u.replace(/^\/+/, ''));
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

async function openApp(initFn, arg) {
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
  // ---- Test 1 & 2: /purchases shortages parity + Accounts single-section lazy mount & <= 1 green button + no «الشيفت» ----
  {
    const now = Date.now();
    const { ctx, page, errs } = await openApp((nowMs) => {
      localStorage.setItem('nova-rx-lots-v1', JSON.stringify([
        { key: '30028481', lot: 'L1', expiry: '2027-12-31', qty: 5 },
        { key: '30017213', lot: 'L2', expiry: '2027-12-31', qty: 1 }
      ]));
      // PHASE3: a shortage needs a minimum: P1 has the pharmacist's own minimum (10), P2 sold 1 box this month (minimum 1).
      localStorage.setItem('nova-rx-item-limits-v1', JSON.stringify({ '30028481': { min: 10, max: 20, shelf: '' } }));
      localStorage.setItem('nova-rx-sales-v1', JSON.stringify([
        { id: 'S-1', number: 'S-000001', at: new Date(nowMs - 60000).toISOString(), payment: 'cash', total: 40, vat: 0, lines: [{ key: '30017213', name: 'P2', barcode: '30017213', unit: 'box', unitFactor: 1, price: 40, qty: 1 }] }
      ]));
      localStorage.setItem('nova-rx-shift-closings-v1', JSON.stringify([
        { id: 'SC-1', at: nowMs - 30000, period: 'day', periodLabel: 'اليوم', float: 100, expected: 140, counted: 130, diff: -10 }
      ]));
    }, now);

    // Seed real supplier balance + draft/approved expenses using official store API (so green-button check covers populated tables)
    await page.evaluate(() => {
      if (window.__novaSupplierProvider && window.__novaSupplierProvider.addSupplier) {
        window.__novaSupplierProvider.addSupplier({ name: 'مورد تجربة' });
      }
      if (window.NovaSupplierAccounts && window.NovaSupplierAccounts.createSupplierAccounts) {
        const acct = window.NovaSupplierAccounts.createSupplierAccounts(localStorage, 'nova.supplierAccounts');
        const sups = window.__novaSupplierProvider ? window.__novaSupplierProvider.suppliers() : [];
        const sid = sups[0] ? sups[0].id : 'sup1';
        acct.addInvoice({ id: 'inv-b3-1', supplierId: sid, amount: 500, document: 'INV-B3' });
        acct.addExpense({ id: 'exp-b3-1', amount: 300, category: 'utilities', document: 'E-1', createdBy: 'u1' });
        acct.addExpense({ id: 'exp-b3-2', amount: 350, category: 'rent', document: 'E-2', createdBy: 'u1' });
        acct.approveExpense('exp-b3-2', 'u2');
      }
    });

    // Open Accounts -> triggers nova-rx-device-low-v1 sync + verify no hidden extra cards mount + no «الشيفت» wording
    await page.evaluate(() => window.novaSwitchPage('reports'));
    await page.waitForSelector('#novaRepActs');
    await page.waitForTimeout(300);

    const acct = await page.evaluate(() => {
      const hiddenTools = ['novaVaultCard', 'novaIncomeCard', 'novaSupplierAccountsSection', 'novaExpensesSection', 'novaProfitSlow', 'novaFridgeLog', 'novaControlledRegister', 'novaSensitiveLogSection', 'novaCashDrawerCard'];
      const mountedOnSum = hiddenTools.filter(id => !!document.getElementById(id));
      const od = window.novaOwnerDash ? window.novaOwnerDash.compute(Date.now()) : null;
      const alertsTxt = (od && od.alerts ? od.alerts.map(a => a.text).join(' ') : '') + ' ' + (document.getElementById('novaOwnerDashboardSection')?.innerText || '');
      return { mountedOnSum, low: od && od.lowStock, alertsTxt };
    });
    assert.deepEqual(acct.mountedOnSum, [], 'Accounts sum view skips mounting hidden lazy cards: ' + JSON.stringify(acct.mountedOnSum));
    assert.equal(acct.low.count, 2, 'Accounts lowStock count is 2');
    assert.ok(!acct.alertsTxt.includes('الشيفت'), 'no «الشيفت» wording in Accounts alerts: ' + acct.alertsTxt);

    // Verify EVERY section in Accounts has at most 1 visible green button and section cards mount on demand
    const greenCounts = await page.evaluate(async () => {
      const out = {};
      const secs = [...document.querySelectorAll('.rep-secs [data-rsec]')].map(b => b.dataset.rsec);
      for (const s of secs) {
        document.querySelector(`.rep-secs [data-rsec="${s}"]`).click();
        await new Promise(r => setTimeout(r, 200));
        const greens = [...document.querySelectorAll('#novaPageView button, #novaPageView .btn-primary')]
          .filter(b => b.offsetParent !== null && (b.classList.contains('btn-primary') || /rgb\(21,\s*128,\s*61\)|rgb\(30,\s*154,\s*96\)/.test(getComputedStyle(b).backgroundColor)))
          .map(b => b.id || b.innerText.trim());
        out[s] = greens;
      }
      return out;
    });
    for (const [sec, greens] of Object.entries(greenCounts)) {
      assert.ok(greens.length <= 1, `Accounts section ${sec} has <= 1 green button, got ${JSON.stringify(greens)}`);
    }
    assert.ok(await page.evaluate(() => !!document.getElementById('novaExpensesSection')), 'exp section mounted on demand');

    // Open /purchases.html#needs in same context -> shows the exact 2 shortage items (1 out + 1 low)
    const p2 = await ctx.newPage();
    p2.on('pageerror', e => errs.push(String(e.message || e)));
    await p2.goto(BASE + 'purchases.html#needs', { waitUntil: 'load' });
    await p2.waitForFunction(() => Number(document.getElementById('countOutOfStock')?.textContent || 0) + Number(document.getElementById('countLowStock')?.textContent || 0) === 2, null, { timeout: 10000 });
    const pur = await p2.evaluate(() => ({
      out: Number(document.getElementById('countOutOfStock')?.textContent || 0),
      low: Number(document.getElementById('countLowStock')?.textContent || 0)
    }));
    assert.equal(pur.out, 1, '/purchases out-of-stock matches 1');
    assert.equal(pur.low, 1, '/purchases low-stock matches 1');
    assert.deepEqual(errs, [], 'no page errors in Test 1&2');
    await ctx.close();
  }

  // ---- Test 3: Decluttered Invoices rows + working reprint & return ----
  {
    const now = Date.now();
    const { ctx, page, errs } = await openApp((nowMs) => {
      localStorage.setItem('nova-rx-sales-v1', JSON.stringify([
        { id: 'SI-1', number: 'S-000111', at: new Date(nowMs - 1000).toISOString(), payment: 'cash', total: 25, lines: [{ name: 'دواء', qty: 1, price: 25 }] }
      ]));
    }, now);
    await page.evaluate(() => window.novaSwitchPage('invoices'));
    await page.waitForSelector('#novaInvRows tr.nova-invoice-row');
    const rowMetrics = await page.evaluate(() => {
      const tr = document.querySelector('#novaInvRows tr.nova-invoice-row');
      return { elCount: tr ? tr.querySelectorAll('*').length : 999, hasReprint: !!tr?.querySelector('[data-reprint]'), hasReturn: !!tr?.querySelector('[data-return]') };
    });
    assert.ok(rowMetrics.elCount <= 12, 'Invoices row element count <= 12, got ' + rowMetrics.elCount);
    assert.ok(rowMetrics.hasReprint && rowMetrics.hasReturn, 'Invoices reprint & return buttons still present');
    await page.locator('[data-return="SI-1"]').click();
    await page.waitForSelector('.nova-return-overlay');
    assert.deepEqual(errs, [], 'no page errors in Test 3');
    await ctx.close();
  }

  // ---- Test 4 & 5: Decision settings removed + Single home for Expenses (Shift summary links to #novaExpensesSection) ----
  {
    const { ctx, page, errs } = await openApp();
    await page.evaluate(() => window.novaSwitchPage('settings'));
    await page.waitForSelector('#novaSaleSettingsCard');
    const sett = await page.evaluate(() => ({
      touchCard: !!document.getElementById('novaTouchCard'),
      previewCb: !!document.getElementById('nssReceiptPreview'),
      soundCb: !!document.getElementById('nssAddSound'),
      roundSel: !!document.getElementById('nssRound'),
      discInp: !!document.getElementById('nssDisc')
    }));
    assert.equal(sett.touchCard, false, 'touch button-size decision card removed');
    assert.equal(sett.previewCb, false, 'receipt preview decision checkbox removed');
    assert.equal(sett.soundCb, false, 'sound tick decision checkbox removed');
    assert.ok(sett.roundSel && sett.discInp, 'operational sale rules kept');

    await page.evaluate(() => window.novaSwitchPage('reports', 'shift'));
    await page.waitForSelector('#novaShiftOpenBtn');
    await page.locator('#novaShiftOpenBtn').click();
    const dlg = page.locator('[role=dialog][aria-modal=true]').last();
    await dlg.locator('input[type=number]').fill('100');
    await dlg.locator('button[type=submit]').click();
    await page.waitForSelector('#novaShiftExpGo');
    const shiftView = await page.evaluate(() => ({
      oldFormAdd: !!document.getElementById('nseAdd'),
      expSum: document.getElementById('novaShiftExpSum')?.textContent || '',
      greens: [...document.querySelectorAll('#novaPageView .btn-primary')].filter(b => b.offsetParent !== null).map(b => b.id)
    }));
    assert.equal(shiftView.oldFormAdd, false, 'duplicate expense form removed from Shift');
    assert.ok(shiftView.expSum.includes('مصروفات الوردية'), 'Shift shows expenses summary');
    assert.deepEqual(shiftView.greens, ['novaShiftDo'], 'only Close Shift is green on open Shift');

    await page.locator('#novaShiftExpGo').click();
    await page.waitForSelector('#novaExpensesSection', { timeout: 10000 });
    // Regression guard: clicking +Add expense inside #novaExpensesSection must open #nsaExpAmt dialog, NOT bounce back to Shift
    await page.evaluate(async () => {
      await window.novaAuth.createAccount({ name: 'مالك بي 3', role: 'owner', password: 'owner-pass-3' });
      await window.novaAuth.signIn('مالك بي 3', 'owner-pass-3');
    });
    await page.locator('#novaExpensesSection [data-nsa-act="addexp"]').click();
    await page.waitForSelector('#nsaExpAmt', { timeout: 5000 });
    await page.locator('#nsaExpAmt').fill('50');
    await page.locator('#nsaExpDoc').fill('B3-OWNER-EXP');
    await page.locator('#nsaExpGo').click();
    await page.waitForSelector('#nsaExpAmt', { state: 'detached', timeout: 5000 });
    assert.ok(await page.locator('#novaExpensesSection').isVisible(), 'owner remains on Expenses after saving quick expense');

    // Cashier (without reports.view) clicking #novaShiftExpGo on Shift must open #novaExpensesSection cleanly (no bounce back to shift)
    await page.evaluate(async () => {
      await window.novaAuth.createAccount({ name: 'كاشير بي 3', role: 'cashier', password: 'cash-pass-3' });
      await window.novaAuth.signIn('كاشير بي 3', 'cash-pass-3');
      window.novaSwitchPage('shift');
    });
    await page.waitForSelector('#novaShiftExpGo', { timeout: 5000 });
    await page.locator('#novaShiftExpGo').click();
    await page.waitForSelector('#novaExpensesSection', { timeout: 5000 });
    await page.waitForTimeout(300);
    assert.ok(await page.locator('#novaExpensesSection').isVisible(), 'cashier sees #novaExpensesSection without bounce back to shift');
    await page.locator('#novaExpensesSection [data-nsa-act="addexp"]').click();
    await page.waitForSelector('#nsaExpAmt', { timeout: 5000 });
    await page.locator('#nsaExpAmt').fill('40');
    await page.locator('#nsaExpDoc').fill('B3-CASH-EXP');
    await page.locator('#nsaExpGo').click();
    await page.waitForSelector('#nsaExpAmt', { state: 'detached', timeout: 5000 });
    assert.deepEqual(errs, [], 'no page errors in Test 4&5');
    await ctx.close();
  }

  // ---- Test 6: Cold standalone /purchases.html#needs (unitFactor divide + returns map + no empty dev overwrite) ----
  {
    const nowMs = Date.now();
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, locale: 'ar-EG', serviceWorkers: 'block' });
    await ctx.route('**/*', r => {
      const q = r.request(), u = q.url();
      if (q.method() !== 'GET' && q.method() !== 'HEAD') return r.abort();
      return u.startsWith(BASE) || u.startsWith('data:') || u.startsWith('blob:') ? r.continue() : r.abort();
    });
    const pCold = await ctx.newPage();
    const coldErrs = []; pCold.on('pageerror', e => coldErrs.push(String(e.message || e)));
    await pCold.addInitScript((ts) => {
      localStorage.setItem('nova-rx-language', 'ar');
      localStorage.setItem('nova-rx-lots-v1', JSON.stringify([
        { key: '30028481', lot: 'L1', expiry: '2027-12-31', qty: 10 },
        { key: '30017213', lot: 'L2', expiry: '2027-12-31', qty: 5 }
      ]));
      localStorage.setItem('nova-rx-sales-v1', JSON.stringify([
        { id: 'SC-1', number: 'S-C1', at: new Date(ts - 60000).toISOString(), payment: 'cash', total: 60, vat: 0, lines: [{ key: '30028481', name: 'دواء شريط', barcode: '30028481', unit: 'strip', unitFactor: 3, price: 30, qty: 6 }] }
      ]));
      localStorage.setItem('nova-rx-returns-v1', JSON.stringify([
        { id: 'RET-1', saleId: 'SC-1', at: new Date(ts - 30000).toISOString(), amount: 30, lines: [{ idx: 0, name: 'دواء شريط', qty: 3 }] }
      ]));
    }, nowMs);
    await pCold.goto(BASE + 'purchases.html#needs', { waitUntil: 'load' });
    await pCold.waitForFunction(() => document.querySelectorAll('#rows tr').length === 2, null, { timeout: 10000 });
    const rows = await pCold.evaluate(() => [...document.querySelectorAll('#rows tr')].map(tr => ({ text: tr.innerText.replace(/\s+/g, ' ').trim() })));
    const stripRow = rows.find(r => r.text.includes('30028481') || r.text.includes('دواء شريط'));
    assert.ok(stripRow && stripRow.text.includes('دواء شريط') && stripRow.text.includes('9'), 'cold /purchases computes 10 - (6-3)/3 = 9 with product name: ' + JSON.stringify(rows));

    // Empty nova-rx-device-low-v1 without tracked must NOT overwrite valid novaNeedsLastStockV1
    await pCold.evaluate((ts) => {
      localStorage.setItem('nova-rx-device-low-v1', JSON.stringify({ at: ts + 5000, items: [] }));
      localStorage.setItem('novaNeedsLastStockV1', JSON.stringify({ at: ts, items: [{ id: '999', code: '999', name: 'محفوظ مسبقًا', unit: 'pack', stock: 2, minStock: 30, idealStock: 30, price: 15 }] }));
    }, nowMs);
    await pCold.reload({ waitUntil: 'load' });
    await pCold.waitForFunction(() => (document.getElementById('rows')?.innerText || '').includes('محفوظ مسبقًا'), null, { timeout: 10000 });

    // Explicit synced-zero (tracked > 0, items: []) MUST replace stale novaNeedsLastStockV1 with 0 shortages
    await pCold.evaluate((ts) => {
      localStorage.setItem('nova-rx-device-low-v1', JSON.stringify({ at: ts + 8000, items: [], tracked: 15 }));
    }, nowMs);
    await pCold.reload({ waitUntil: 'load' });
    await pCold.waitForFunction(() => Number(document.getElementById('countOutOfStock')?.textContent || 0) === 0 && Number(document.getElementById('countLowStock')?.textContent || 0) === 0 && !(document.getElementById('rows')?.innerText || '').includes('محفوظ مسبقًا'), null, { timeout: 10000 });
    assert.deepEqual(coldErrs, [], 'no page errors in cold /purchases');
    await ctx.close();
  }

  console.log('jobs-batch3 PASS');
} finally {
  await browser.close();
  server.close();
}
