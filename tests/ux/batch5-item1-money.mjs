// Batch 5 Item 1 verification:
// S1 Atomic credit on QuotaExceededError (rollback sale + keep cart + show red sticky alert)
// S2 F9 storage-full handling (untracked proceeds without write, tracked tries archive & shows storage-full error)
// S3 Mixed payment partial return (debit credit ledger + cash drawer + card split) & reconcile ok
// S4 Cancelled credit invoice via UI #novaCxOk reverses nova.credit & reconcile ok
// S5 Cancelled mixed invoice settles credit + cash drawer + card refund
// S6 Rounded cash sale (33.33, rounding -0.33, collected 33.00) + full return + Reports breakdown + Monthly Income
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p === '/') p = '/index.html';
  const f = path.resolve(ROOT, '.' + p);
  if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}/`;

let fail = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });

try {
  // === Part A: S1 (atomic credit on QuotaExceededError) & S2 (F9 storage-full) ===
  {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, serviceWorkers: 'block' });
    await ctx.route('**/*', r => { const q = r.request(); return (q.method() === 'GET' && q.url().startsWith(BASE)) ? r.continue() : r.abort(); });
    await ctx.addInitScript(() => {
      localStorage.clear();
      localStorage.setItem('nova-rx-language', 'ar');
      localStorage.setItem('nova-rx-shift-v1', JSON.stringify({ float: 500, openedAt: Date.now() - 3600e3, openedBy: 'تجربة' }));
      window.print = () => {};
    });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push(e.message));
    await page.goto(BASE, { waitUntil: 'load' });
    await page.waitForFunction(() => window.novaSales && window.novaStock && window.NovaCredit && window.NOVA_DEMO && window.NOVA_DEMO.products);

    // S2a: Untracked item (stock: null) with Storage.prototype.setItem throwing QuotaExceededError on nova-rx-holds-v1 -> checkout still opens
    await page.evaluate(() => {
      window.NOVA_DEMO.products.unshift({ id: 999001, barcode: '622000999001', name: 'دواء بدون تتبع 500mg', unitPrice: 50, price: 50, stock: null });
      window.__origSetItem = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        if (k === 'nova-rx-holds-v1') throw new DOMException('QuotaExceededError', 'QuotaExceededError');
        return window.__origSetItem.call(this, k, v);
      };
    });
    await page.fill('#mainSearchInput', '622000999001');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(200);
    await page.keyboard.press('F9');
    if (await page.locator('#customerCheckoutGate').isVisible()) await page.locator('#gateSkip').click();
    await page.waitForTimeout(400);
    const untrackedOpened = await page.locator('#checkoutModal.active').count();
    ok(untrackedOpened === 1, `S2a untracked item opens checkout without holds write (${untrackedOpened})`);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(150);

    // S2b: Tracked item when holds write fails with QuotaExceededError -> clear storage-full message (not "تعذر حجز المخزون")
    await page.evaluate(() => {
      Storage.prototype.setItem = window.__origSetItem;
      document.querySelector('#invoiceTableBody [data-act="del"]')?.click?.();
      window.novaStock.setLots([{ key: '622000999002', lot: 'L-STR', expiry: '2028-06-01', qty: 5, cost: 30, location: 'A1' }]);
      window.NOVA_DEMO.products.unshift({ id: 999002, barcode: '622000999002', name: 'دواء متتبع 250mg', unitPrice: 120, price: 120, stock: 5 });
      Storage.prototype.setItem = function (k, v) {
        if (k === 'nova-rx-holds-v1') throw new DOMException('QuotaExceededError', 'QuotaExceededError');
        return window.__origSetItem.call(this, k, v);
      };
    });
    await page.waitForTimeout(150);
    await page.fill('#mainSearchInput', '622000999002');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(200);
    await page.keyboard.press('F9');
    if (await page.locator('#customerCheckoutGate').isVisible()) await page.locator('#gateSkip').click();
    await page.waitForTimeout(500);
    const toastS2b = await page.locator('#toastContainer').innerText();
    const modalS2b = await page.locator('#checkoutModal.active').count();
    ok(modalS2b === 0 && /ممتلئة|نسخة احتياطية/.test(toastS2b) && !/تعذر حجز المخزون/.test(toastS2b),
      `S2b tracked item storage error toast="${toastS2b}" modal=${modalS2b}`);

    // S1: Restore holds write, attach customer via F3 + register UI, fail only nova.credit -> sale rolled back, balance 0, cart intact, sticky red alert
    await page.evaluate(() => {
      Storage.prototype.setItem = function (k, v) {
        if (k === 'nova.credit') throw new DOMException('QuotaExceededError', 'QuotaExceededError');
        return window.__origSetItem.call(this, k, v);
      };
    });
    await page.keyboard.press('F3');
    await page.waitForTimeout(150);
    await page.fill('#mainSearchInput', '01099887766');
    await page.waitForTimeout(150);
    await page.keyboard.press('Enter');
    await page.waitForSelector('#novaQrName');
    await page.fill('#novaQrName', 'عميل آجل اختبار');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(250);
    await page.keyboard.press('F9');
    await page.waitForSelector('#checkoutModal.active');
    await page.locator('.pay-method-btn[data-method="credit"]').click();
    await page.waitForTimeout(150);
    const cartBeforeS1 = await page.evaluate(() => document.querySelectorAll('#invoiceTableBody tr').length);
    await page.locator('#btnConfirmPayment').click();
    await page.waitForTimeout(600);
    const s1 = await page.evaluate(() => ({
      sales: window.novaSales.list().length,
      bal: window.NOVA_DEMO.customers.reduce((m, c) => m + window.NovaCredit.createCreditLedger(localStorage, 'nova.credit').balance(String(c.id)), 0),
      cartRows: document.querySelectorAll('#invoiceTableBody tr').length,
      toast: document.getElementById('toastContainer')?.innerText || '',
      modalOpen: document.getElementById('checkoutModal').classList.contains('active')
    }));
    await page.waitForTimeout(4800); // verify sticky alert stays past normal 4500ms timeout
    const stickyToast = await page.evaluate(() => document.getElementById('toastContainer')?.innerText || '');
    ok(s1.sales === 0 && s1.bal === 0 && s1.cartRows === cartBeforeS1 && s1.cartRows >= 1 && s1.modalOpen && /تعذر تسجيل الآجل/.test(s1.toast) && /تعذر تسجيل الآجل/.test(stickyToast),
      `S1 atomic credit rollback (before=${cartBeforeS1}): ${JSON.stringify(s1)} sticky="${stickyToast}"`);
    ok(errs.length === 0, `Part A pageerrors=${errs.length} (${errs.join('; ')})`);
    await ctx.close();
  }

  // === Part B: S3 Mixed partial return, S4 Cancelled credit UI, S5 Cancelled mixed, S6 Rounding ===
  {
    const now = Date.now(), OPENED = now - 3600e3;
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, serviceWorkers: 'block' });
    await ctx.route('**/*', r => { const q = r.request(); return (q.method() === 'GET' && q.url().startsWith(BASE)) ? r.continue() : r.abort(); });
    await ctx.addInitScript(([t0]) => {
      localStorage.clear();
      localStorage.setItem('nova-rx-language', 'ar');
      localStorage.setItem('nova-rx-shift-v1', JSON.stringify({ float: 500, openedAt: t0, openedBy: 'أحمد' }));
      window.print = () => {};
    }, [OPENED]);
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push(e.message));
    await page.goto(BASE, { waitUntil: 'load' });
    await page.waitForFunction(() => window.novaSales && window.NovaCredit && window.novaDrawerExpected && window.novaSwitchPage);

    // S3: Mixed sale 300 (100 cash + 120 card + 80 credit) -> partial return 100
    const s3 = await page.evaluate(() => {
      const l = window.NovaCredit.createCreditLedger(localStorage, 'nova.credit');
      const nowIso = new Date().toISOString();
      const s = {
        id: 'S-MIX-1', number: 'S-5001', at: nowIso, customer: 'منى اختبار', customerId: 'C-MONA',
        payment: 'mixed', status: 'final',
        tenders: [{ method: 'cash', amount: 100 }, { method: 'card', amount: 120 }, { method: 'credit', amount: 80 }],
        credit: 80, collected: 220, subtotal: 300, discount: 0, vat: 0, total: 300, received: 100, change: 0,
        lines: [
          { name: 'صنف أ', barcode: 'B-A', unit: 'box', unitFactor: 1, price: 100, qty: 1, discount: 0, lots: [{ lot: 'LA', expiry: '2028-01-01', qty: 1, cost: 60 }] },
          { name: 'صنف ب', barcode: 'B-B', unit: 'box', unitFactor: 1, price: 200, qty: 1, discount: 0, lots: [{ lot: 'LB', expiry: '2028-01-01', qty: 1, cost: 120 }] }
        ]
      };
      window.novaSales.add(s);
      l.charge({ id: s.id, customerId: 'C-MONA', amount: 80, override: true });
      const balBefore = l.balance('C-MONA');
      const retRes = window.novaSales.addReturn(s, { 0: 1 }, 'عدم حاجة');
      const balAfter = l.balance('C-MONA');
      const rec = l.reconcile(window.novaSales.list());
      const dr = window.novaDrawerExpected();
      return { balBefore, balAfter, retOk: retRes.ok, tenders: retRes.ret?.tenders, cashReturns: dr.cashReturns, expected: dr.expected, rec };
    });
    ok(s3.retOk && s3.balBefore === 80 && s3.balAfter === 0 && s3.cashReturns === 20 && s3.expected === 580 && s3.rec.ok
      && JSON.stringify(s3.tenders.map(x => [x.method, x.amount])) === JSON.stringify([['credit', 80], ['cash', 20]]),
      `S3 mixed partial return 100: ${JSON.stringify(s3)}`);

    // S5: Cancelled remaining mixed invoice S-MIX-1 (remaining: cash 80 + card 120 = 200)
    const s5 = await page.evaluate(() => {
      const l = window.NovaCredit.createCreditLedger(localStorage, 'nova.credit');
      const sale = window.novaSales.findSale('S-MIX-1');
      const cx = window.novaSales.cancelSale(sale, { reason: 'خطأ كاشير', by: 'كاشير 1', role: 'manager', approvedBy: 'مدير 1' });
      const dr = window.novaDrawerExpected();
      return { ok: cx.ok, tenders: cx.ret?.tenders, bal: l.balance('C-MONA'), cashReturns: dr.cashReturns, expected: dr.expected, rec: l.reconcile(window.novaSales.list()) };
    });
    ok(s5.ok && s5.bal === 0 && s5.cashReturns === 100 && s5.expected === 500 && s5.rec.ok
      && JSON.stringify(s5.tenders.map(x => [x.method, x.amount])) === JSON.stringify([['cash', 80], ['card', 120]]),
      `S5 mixed remaining cancel 200: ${JSON.stringify(s5)}`);

    // S4: Cancelled pure credit invoice (33.33) via UI #novaCxOk
    await page.evaluate(() => {
      const l = window.NovaCredit.createCreditLedger(localStorage, 'nova.credit');
      const sc = {
        id: 'S-CR-1', number: 'S-5002', at: new Date().toISOString(), customer: 'أحمد اختبار', customerId: 'C-AHMED',
        payment: 'credit', status: 'final', tenders: [{ method: 'credit', amount: 33.33 }],
        credit: 33.33, collected: 0, subtotal: 33.33, discount: 0, vat: 0, total: 33.33, received: 0, change: 0,
        lines: [{ name: 'صنف ج', barcode: 'B-C', unit: 'box', unitFactor: 1, price: 33.33, qty: 1, discount: 0, lots: [{ lot: 'LC', expiry: '2028-01-01', qty: 1, cost: 20 }] }]
      };
      window.novaSales.add(sc);
      l.charge({ id: sc.id, customerId: 'C-AHMED', amount: 33.33, override: true });
      window.__novaInvPer = 'all';
      window.novaSwitchPage('invoices');
    });
    await page.waitForSelector('[data-return="S-CR-1"]');
    await page.locator('[data-return="S-CR-1"]').click();
    await page.waitForSelector('.nova-return-overlay #novaCancelBox summary');
    await page.waitForTimeout(450);
    await page.locator('#novaCancelBox summary').click();
    await page.fill('#novaRetReason', 'إلغاء فاتورة آجل');
    await page.fill('#novaCxBy', 'كاشير تجربة');
    await page.selectOption('#novaCxRole', 'manager');
    await page.fill('#novaCxApprover', 'مدير تجربة');
    await page.locator('#novaCxOk').click();
    await page.waitForTimeout(300);
    const s4 = await page.evaluate(() => {
      const l = window.NovaCredit.createCreditLedger(localStorage, 'nova.credit');
      return {
        cancelled: window.novaSales.isCancelled('S-CR-1'),
        bal: l.balance('C-AHMED'),
        rec: l.reconcile(window.novaSales.list())
      };
    });
    ok(s4.cancelled && s4.bal === 0 && s4.rec.ok, `S4 UI cancel credit reverses nova.credit: ${JSON.stringify(s4)}`);

    // S6: Rounded cash sale (33.33, rounding: -0.33, collected 33.00) -> Reports breakdown + Monthly Income -> Full return -> drawer expected === float (500.00)
    await page.evaluate(() => {
      const sr = {
        id: 'S-RND-1', number: 'S-5003', at: new Date().toISOString(), customer: '', payment: 'cash', status: 'final',
        tenders: [{ method: 'cash', amount: 33 }], credit: 0, collected: 33, rounding: -0.33,
        subtotal: 33.33, discount: 0, vat: 0, total: 33.33, received: 33, change: 0,
        lines: [{ name: 'صنف د', barcode: 'B-D', unit: 'box', unitFactor: 1, price: 33.33, qty: 1, discount: 0, lots: [{ lot: 'LD', expiry: '2028-01-01', qty: 1, cost: 20 }] }]
      };
      window.novaSales.add(sr);
      window.novaSwitchPage('reports');
    });
    await page.waitForSelector('#novaPayBreakdown [data-pay-row="rounding"]', { state: 'attached' });
    const s6Before = await page.evaluate(async () => {
      if (window.novaLazy && window.novaLazy.load) await window.novaLazy.load();
      return {
        rndRow: document.querySelector('#novaPayBreakdown [data-pay-row="rounding"]')?.getAttribute('data-amount'),
        repNet: window.__novaRepData?.net,
        repRnd: window.__novaRepData?.rounding,
        inc: window.novaIncome?.compute?.() || null,
        drawerBefore: window.novaDrawerExpected().expected
      };
    });
    // trigger return on S-RND-1
    const s6After = await page.evaluate(() => {
      const sale = window.novaSales.findSale('S-RND-1');
      const r = window.novaSales.addReturn(sale, { 0: 1 }, 'إرجاع كامل مقرب');
      return {
        retOk: r.ok,
        retAmt: r.ret?.amount,
        drawerAfter: window.novaDrawerExpected().expected,
        incAfter: window.novaIncome?.compute?.() || null
      };
    });
    ok(s6Before.rndRow === '-0.33' && Math.abs(s6Before.repRnd + 0.33) < 0.001 && Math.abs(s6Before.drawerBefore - 533) < 0.001
      && s6Before.inc && Math.abs(s6Before.inc.rounding + 0.33) < 0.001 && Math.abs(s6Before.inc.netSales - 33) < 0.001,
      `S6 before return: ${JSON.stringify(s6Before)}`);
    ok(s6After.retOk && s6After.retAmt === 33 && Math.abs(s6After.drawerAfter - 500) < 0.001
      && s6After.incAfter && Math.abs(s6After.incAfter.netSales) < 0.001,
      `S6 after return (drawer back to float 500.00, not 499.67): ${JSON.stringify(s6After)}`);
    ok(errs.length === 0, `Part B pageerrors=${errs.length} (${errs.join('; ')})`);
    await ctx.close();
  }
} finally {
  await browser.close();
  server.close();
}

console.log(fail ? `FAILED: ${fail}` : 'ALL PASS');
process.exit(fail ? 1 : 0);
