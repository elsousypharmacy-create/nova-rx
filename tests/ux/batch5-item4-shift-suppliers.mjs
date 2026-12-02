// Batch 5 Item 4 verification:
// S1 shift.close RBAC (store/accountant/delivery denied; cashier allowed), cashier field in closing record, Arabic empty-float validation
// S2 Fawry counted in walletSales + vault drawer_in subtracted from expected drawer & shown on Shift & Owner Dashboard
// S3 cashOut kind ('expense'|'supplier') respected by Monthly Income even with custom note; shift label clarified; Receiving creates idempotent Supplier Account invoice
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json'
};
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
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args: ['--no-sandbox']
});

try {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 820 }, serviceWorkers: 'block' });
  await ctx.route('**/*', r => {
    const q = r.request();
    return (q.method() === 'GET' && q.url().startsWith(BASE)) ? r.continue() : r.abort();
  });
  await ctx.addInitScript(() => {
    if (!sessionStorage.getItem('__item4_seeded')) {
      localStorage.clear();
      sessionStorage.setItem('__item4_seeded', '1');
    }
    localStorage.setItem('nova-rx-language', 'ar');
    window.print = () => {};
    window.confirm = () => true;
  });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await page.goto(BASE, { waitUntil: 'load' });
  await page.waitForFunction(() => window.novaAuth && window.novaPerms && window.novaLazy && window.novaSwitchPage);
  await page.evaluate(() => window.novaLazy.load());
  await page.waitForFunction(() => window.novaShiftOpen && window.novaVault && window.novaIncome && window.NovaSupplierAccounts && window.novaReceiving && !window.novaReceiving._stub);

  // S1: Create accounts and verify shift.close RBAC
  await page.evaluate(async () => {
    await window.novaAuth.createAccount({ name: 'المالك', password: 'pass1234', role: 'owner' });
    await window.novaAuth.signIn('المالك', 'pass1234');
    await window.novaAuth.createAccount({ name: 'مخزن', password: 'pass1234', role: 'store' });
    await window.novaAuth.createAccount({ name: 'محاسب', password: 'pass1234', role: 'accountant' });
    await window.novaAuth.createAccount({ name: 'مندوب', password: 'pass1234', role: 'delivery' });
    await window.novaAuth.createAccount({ name: 'كاشير', password: 'pass1234', role: 'cashier' });
  });

  for (const r of [
    { name: 'مخزن', role: 'store' },
    { name: 'محاسب', role: 'accountant' },
    { name: 'مندوب', role: 'delivery' }
  ]) {
    const res = await page.evaluate(async u => {
      await window.novaAuth.signIn(u.name, 'pass1234');
      window.novaNavRoles.apply();
      window.novaPerms.clearDenied();
      const tabHidden = !!document.querySelector('.nova-tab[data-page="shift"]')?.hidden;
      const openOk = window.novaShiftOpen.open(100);
      const denied = window.novaPerms.denied().some(x => x.action === 'shift.close' && x.role === u.role);
      window.novaSwitchPage('shift');
      return {
        tabHidden,
        openOk,
        denied,
        hasDeniedBox: !!document.getElementById('novaShiftDenied'),
        hasClosePanel: !!document.getElementById('novaShiftClose')
      };
    }, r);
    ok(res.tabHidden, `S1 (${r.role}): shift tab hidden`);
    ok(res.openOk === false && res.denied, `S1 (${r.role}): novaShiftOpen.open denied & logged`);
    ok(res.hasDeniedBox && !res.hasClosePanel, `S1 (${r.role}): #shift shows denied message instead of close controls`);
  }

  // Sign in as cashier -> allowed, Arabic validation on empty float, cashier recorded in closing
  await page.evaluate(async () => {
    await window.novaAuth.signIn('كاشير', 'pass1234');
    window.novaNavRoles.apply();
    window.novaSwitchPage('shift');
  });
  await page.waitForSelector('#novaShiftOpenBtn');
  const cashierTabVisible = await page.evaluate(() => document.querySelector('.nova-tab[data-page="shift"]').hidden === false);
  ok(cashierTabVisible, 'S1 (cashier): shift tab visible');

  await page.click('#novaShiftOpenBtn');
  await page.waitForSelector('.nova-shift-modal-card');
  // Submit empty form -> should NOT trigger browser native block and should show Arabic #novaShiftOpenErr
  await page.locator('.nova-shift-modal-card button[type="submit"]').click();
  const emptyErr = await page.locator('#novaShiftOpenErr').innerText();
  ok(emptyErr.includes('أدخل رصيد الافتتاح'), 'S1: empty float shows Arabic error without native browser tooltip: ' + emptyErr);

  await page.locator('.nova-shift-modal-card input[type="number"]').fill('500');
  await page.locator('.nova-shift-modal-card button[type="submit"]').click();
  await page.waitForSelector('#novaShiftCount');

  await page.fill('#novaShiftCount', '500');
  await page.click('#novaShiftDo');
  await page.waitForSelector('#novaShiftSummary');
  const closingRec = await page.evaluate(() => {
    const a = JSON.parse(localStorage.getItem('nova-rx-shift-closings-v1') || '[]');
    return a[a.length - 1] || null;
  });
  ok(closingRec && closingRec.cashier === 'كاشير', 'S1: shift closing records cashier name (got ' + JSON.stringify(closingRec?.cashier) + ')');

  // S2: Re-open shift (500), record cash sale (200) + Fawry sale (150), then vault drawer_in (700)
  await page.evaluate(async () => {
    await window.novaAuth.signIn('المالك', 'pass1234');
    window.novaNavRoles.apply();
    window.novaShiftOpen.open(500);
    const t = Date.now() + 20;
    const sales = JSON.parse(localStorage.getItem('nova-rx-sales-v1') || '[]');
    sales.push(
      { id: 'S-I4-CASH', number: 'S-901', at: new Date(t).toISOString(), payment: 'cash', status: 'final', total: 200, tenders: [{ method: 'cash', amount: 200 }], lines: [{ name: 'Item A', barcode: '1', qty: 1, price: 200 }] },
      { id: 'S-I4-FAWRY', number: 'S-902', at: new Date(t + 10).toISOString(), payment: 'fawry', status: 'final', total: 150, tenders: [{ method: 'fawry', amount: 150 }], lines: [{ name: 'Item B', barcode: '2', qty: 1, price: 150 }] }
    );
    localStorage.setItem('nova-rx-sales-v1', JSON.stringify(sales));
  });
  const drBeforeVault = await page.evaluate(() => window.novaDrawerExpected());
  ok(drBeforeVault.walletSales === 150 && drBeforeVault.cashSales === 200 && drBeforeVault.expected === 700,
    'S2: Fawry counted in walletSales (150) and expected = 700: ' + JSON.stringify(drBeforeVault));

  const vaultRes = await page.evaluate(() => {
    const t = Date.now() + 50;
    return window.novaVault.move({ type: 'drawer_in', amount: 700, reason: 'توريد الخزنة اليومي', shiftRef: 'SC-I4-1', at: t });
  });
  ok(vaultRes && vaultRes.ok, 'S2: vault drawer_in accepted');

  await page.evaluate(() => window.novaSwitchPage('shift'));
  await page.waitForSelector('#novaShiftExpected');
  const s2Ui = await page.evaluate(() => ({
    dr: window.novaDrawerExpected(),
    expAttr: document.getElementById('novaShiftExpected')?.getAttribute('data-amount'),
    vaultRowAmt: document.querySelector('[data-shift-row="vault"]')?.getAttribute('data-amount'),
    formula: document.getElementById('novaShiftFormula')?.getAttribute('data-formula'),
    dashDrawer: window.novaOwnerDash?.compute(Date.now())?.cashDrawer
  }));
  ok(s2Ui.dr.vaultOut === 700 && s2Ui.dr.expected === 0, 'S2: novaDrawerExpected subtracts vaultOut (expected === 0)');
  ok(s2Ui.expAttr === '0.00' && s2Ui.vaultRowAmt === '-700.00' && String(s2Ui.formula).includes('-700.00'),
    'S2: Shift UI reflects expected=0.00 and vault row -700.00: ' + JSON.stringify(s2Ui));
  ok(s2Ui.dashDrawer && s2Ui.dashDrawer.expected === 0 && s2Ui.dashDrawer.vaultOut === 700,
    'S2: Owner Dashboard reflects vaultOut=700 & expected=0');

  // S3a: cash-out kind & monthly income separation + clarified shift label
  const s3Cash = await page.evaluate(() => {
    const expTxt = document.getElementById('novaShiftExpSum')?.textContent || '';
    // Add 40 expense and 100 supplier payment with custom note that lacks 'سداد مورد' prefix
    window.novaCashOut.add(40, 'فاتورة كهرباء مخصصة', 'المالك', 'expense');
    window.novaCashOut.add(100, 'دفعة نقدية لفارما بدون كلمة مفتاحية', 'المالك', 'supplier');
    const now = new Date();
    const m = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
    const inc = window.novaIncome.compute(m);
    const list = window.novaCashOut.list();
    return { expTxt, drawerExp: inc.drawerExpenses, kinds: list.map(x => x.kind) };
  });
  ok(s3Cash.expTxt.includes('مصروفات وسداد موردين'), 'S3: Shift expenses bar shows clarified label: ' + s3Cash.expTxt);
  ok(s3Cash.drawerExp === 40 && s3Cash.kinds.includes('expense') && s3Cash.kinds.includes('supplier'),
    'S3: Monthly Income counts expense (40) & excludes supplier payment via kind: ' + JSON.stringify(s3Cash));

  // S3b: Receiving links confirmed invoice into Supplier Accounts idempotently
  await page.evaluate(() => {
    localStorage.setItem('nova.supplierAccounts', JSON.stringify({ suppliers: {}, moves: [], expenses: [], bank: [] }));
    localStorage.setItem('nova-rx-suppliers-v1', JSON.stringify([]));
    window.novaReceiving.open();
  });
  await page.waitForSelector('#rcvOk');
  await page.selectOption('#rcvSup', 'أوميت');
  await page.fill('#rcvInv', 'INV-I4-88');
  const qInp = page.locator('.rcv-line [data-f="q"]').first();
  await qInp.fill('pan');
  await page.waitForSelector('.rcv-line .rcv-sug button[data-pick="0"]');
  await page.locator('.rcv-line .rcv-sug button[data-pick="0"]').first().click();
  await page.locator('.rcv-line [data-f="qty"]').first().fill('2');
  await page.locator('.rcv-line [data-f="lot"]').first().fill('LOT-I4');
  await page.locator('.rcv-line [data-f="exp"]').first().fill('06/28');
  await page.locator('.rcv-line [data-f="cost"]').first().fill('125');
  await page.click('#rcvOk');
  await page.waitForFunction(() => {
    try {
      const r = JSON.parse(localStorage.getItem('nova-rx-receipts-v1') || '[]');
      return r.some(x => x && x.invoice === 'INV-I4-88' && !x.pending);
    } catch { return false; }
  });

  const supRes = await page.evaluate(() => {
    const sups = window.__novaSupplierProvider.suppliers();
    const hit = sups.find(s => s.name === 'أوميت');
    const acct = window.NovaSupplierAccounts.createSupplierAccounts(localStorage, 'nova.supplierAccounts');
    const bal = hit ? acct.balance(hit.id) : null;
    // Also verify addInvoice idempotency with same receipt id
    const recs = JSON.parse(localStorage.getItem('nova-rx-receipts-v1') || '[]');
    const rec = recs.find(x => x.invoice === 'INV-I4-88');
    if (hit && rec) acct.addInvoice({ id: rec.id, supplierId: hit.id, amount: 250, ref: rec.invoice });
    const balAfter = hit ? acct.balance(hit.id) : null;
    return { hit, bal, balAfter };
  });
  ok(supRes.hit && supRes.bal === 250 && supRes.balAfter === 250,
    'S3: Confirmed receiving creates supplier & idempotent 250.00 invoice in NovaSupplierAccounts: ' + JSON.stringify(supRes));

  ok(errs.length === 0, 'Zero uncaught pageerrors (got ' + errs.length + ': ' + errs.join('; ') + ')');
} finally {
  await browser.close();
  server.close();
}

process.exit(fail ? 1 : 0);
