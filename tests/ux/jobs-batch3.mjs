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
      localStorage.setItem('nova-rx-sales-v1', JSON.stringify([
        { id: 'S-1', number: 'S-000001', at: new Date(nowMs - 60000).toISOString(), payment: 'cash', total: 40, vat: 0, lines: [{ key: '30017213', name: 'P2', barcode: '30017213', unit: 'box', unitFactor: 1, price: 40, qty: 1 }] }
      ]));
      localStorage.setItem('nova-rx-shift-closings-v1', JSON.stringify([
        { id: 'SC-1', at: nowMs - 30000, period: 'day', periodLabel: 'اليوم', float: 100, expected: 140, counted: 130, diff: -10 }
      ]));
    }, now);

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
        await new Promise(r => setTimeout(r, 80));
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
    assert.deepEqual(errs, [], 'no page errors in Test 4&5');
    await ctx.close();
  }

  console.log('jobs-batch3 PASS');
} finally {
  await browser.close();
  server.close();
}
