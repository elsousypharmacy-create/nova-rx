// SALE-FIX-1211 (owner 2026-12-11 «صلح كل البيع»): desktop (1366x768) checks for the sale-screen fixes.
// 1) الحسابات → «الفواتير والمرتجعات» opens the invoices list (hash, active page, rows) and a row opens its details.
// 2) the «خصم 10%» line under the items goes away when the invoice is cleared or its last item is deleted.
// 3) the undo toast (with its «تراجع» button) stays on screen for the whole undo window (~6 s).
// 4) the units count reads «3 وحدات», not «3 وحدة».
// 6) closing the stickers panel puts the cursor back in the sale search box.
// Runs from tests/ux/undo-cart.mjs (CI «Playwright POS smoke»); screenshots go to test-results/sale-fixes-1211/ (uploaded by CI).
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const BASE = process.env.NOVA_UX_URL || 'http://127.0.0.1:8766/';
const OUT = 'test-results/sale-fixes-1211'; fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ headless: true });
const fails = [];
const check = async (name, fn) => { try { await fn(); console.log('  ok  ' + name); } catch (e) { fails.push(name); console.log('  FAIL ' + name + ': ' + (e && e.message || e)); } };
try {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, locale: 'ar-EG' });
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => { errors.push(String(e && e.stack || e)); console.log('[pageerror] ' + (e && e.stack || e)); });
  page.on('console', m => { if (m.type() === 'error') console.log('[console.error] ' + m.text()); });
  page.on('dialog', d => { console.log('[dialog] ' + d.type() + ': ' + d.message()); d.dismiss().catch(() => {}); });
  const shot = async name => { await page.screenshot({ path: OUT + '/' + name + '.png' }); const b = (await page.screenshot({ type: 'jpeg', quality: 72 })).toString('base64'); const n = Math.ceil(b.length / 3000); for (let i = 0; i < n; i++) console.log('SHOT ' + name + ' ' + i + '/' + n + ' ' + b.slice(i * 3000, (i + 1) * 3000)); };
  await page.addInitScript(() => { try { if (!sessionStorage.getItem('s')) { localStorage.clear(); sessionStorage.setItem('s', '1'); } localStorage.setItem('nova-rx-language', 'ar'); } catch {} });
  await page.goto(BASE + 'index.html');
  await page.waitForFunction(() => window.novaCatalog && window.novaCatalog.source && window.NOVA_DEMO && window.NOVA_DEMO.products.length && window.novaSales);
  await page.waitForTimeout(800);
  const search = page.locator('#mainSearchInput');
  const prods = await page.evaluate(() => window.NOVA_DEMO.products.filter(p => p && p.barcode && p.price > 0).slice(0, 2).map(p => p.barcode));
  const add = async code => { await search.fill(code); await page.keyboard.press('Enter'); await page.waitForTimeout(150); };
  const rows = () => page.locator('#invoiceTableBody tr').count();
  const discShown = () => page.evaluate(() => { const d = document.getElementById('nxDiscLine'); return !!d && !d.hidden && d.getClientRects().length > 0; });
  const setDisc = async v => { await page.evaluate(v => { const i = document.getElementById('uxDiscOne'); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); }, v); await page.waitForTimeout(200); };
  const clearDlg = async () => { await page.locator('#novaInvoiceActionDialog button[data-action="clear"]').click(); await page.waitForTimeout(200); };

  // ---- 4: units plural
  await check('4 units plural «3 وحدات»', async () => {
    await add(prods[0]);
    for (let k = 0; k < 2; k++) { await page.locator('#invoiceTableBody tr').first().hover(); await page.locator('#invoiceTableBody [data-act="inc"]').first().click(); await page.waitForTimeout(100); }
    const txt = await page.evaluate(() => document.body.innerText);
    await shot('4-units');
    assert.ok(!/(^|\s)3 وحدة(\s|$)/.test(txt), 'no «3 وحدة»');
    assert.ok(/3 وحدات/.test(txt), '«3 وحدات» shown');
  });

  // ---- 2: discount line goes with the invoice (F4 clear, then delete of the last item)
  await check('2a discount line hidden after F4 clear', async () => {
    await setDisc('10%');
    assert.equal(await discShown(), true, 'discount line shows while there are items');
    await shot('2a-before-clear');
    await search.focus(); await search.press('F4'); await clearDlg();
    assert.equal(await rows(), 0);
    await page.waitForTimeout(300);
    await shot('2a-after-clear');
    assert.equal(await discShown(), false, 'discount line hidden on an empty invoice');
    await page.locator('#btnUndoToast').click(); await page.waitForTimeout(300);
    assert.equal(await rows(), 1, 'undo restores the item');
    assert.equal(await discShown(), true, 'undo restores the discount');
  });
  await check('2b discount cleared when the last item is deleted', async () => {
    await page.locator('#invoiceTableBody tr').first().hover();
    const del = page.locator('#invoiceTableBody [data-act="del"], #invoiceTableBody [data-act="remove"], #invoiceTableBody .btn-delete').first();
    if (await del.count()) await del.click(); else { for (let k = 0; k < 3; k++) { await page.locator('#invoiceTableBody tr').first().hover(); await page.locator('#invoiceTableBody [data-act="dec"]').first().click(); await page.waitForTimeout(120); } }
    await page.waitForTimeout(300);
    assert.equal(await rows(), 0);
    assert.equal(await discShown(), false, 'discount line hidden');
    await add(prods[1]);
    const d = await page.evaluate(() => (document.getElementById('displayDiscount') || {}).textContent || '');
    const row = await page.evaluate(() => { const r = document.getElementById('discountRow'); return r ? r.style.display : ''; });
    await shot('2b-next-customer');
    assert.equal(row, 'none', 'the next customer does not inherit the old 10% (' + d + ')');
  });

  // ---- 3: undo toast stays for the undo window
  await check('3 undo toast stays ~6 s', async () => {
    await search.focus(); await search.press('F4'); await clearDlg();
    await page.waitForTimeout(4500);
    await shot('3-undo-at-4.5s');
    assert.equal(await page.locator('#btnUndoToast').count(), 1, 'undo button still there at 4.5 s');
    assert.ok(await page.locator('#btnUndoToast').isVisible(), 'undo button visible at 4.5 s');
    await page.waitForTimeout(2500);
    assert.equal(await page.locator('#btnUndoToast').count(), 0, 'gone after the undo window');
  });

  // ---- 6: stickers panel gives focus back to the search
  await check('6 focus back to search after closing stickers', async () => {
    await page.evaluate(() => { const b = document.getElementById('btnSaleLabels'); if (b) b.click(); else document.getElementById('novaLabelsPanel').classList.add('open'); });
    await page.waitForTimeout(1500);
    const opened = await page.evaluate(() => document.getElementById('novaLabelsPanel').classList.contains('open'));
    assert.ok(opened, 'panel opened');
    await page.keyboard.press('Escape'); await page.waitForTimeout(500);
    const ae1 = await page.evaluate(() => document.activeElement && (document.activeElement.id || document.activeElement.tagName));
    console.log('    after Escape focus=' + ae1);
    await page.evaluate(() => { const b = document.getElementById('btnSaleLabels'); if (b) b.click(); else document.getElementById('novaLabelsPanel').classList.add('open'); });
    await page.waitForTimeout(800);
    const x = page.locator('#novaLabelsClose');
    if (await x.isVisible()) await x.click(); else await page.evaluate(() => document.getElementById('novaLabelsClose').click());
    await page.waitForTimeout(500);
    const ae2 = await page.evaluate(() => document.activeElement && (document.activeElement.id || document.activeElement.tagName));
    console.log('    after close button focus=' + ae2);
    await search.type('بان', { delay: 40 }); await page.waitForTimeout(500); await shot('6-focus-after-close'); await search.fill('');
    assert.equal(ae1, 'mainSearchInput', 'Escape → search');
    assert.equal(ae2, 'mainSearchInput', 'close button → search');
  });

  // ---- 1: Accounts → «الفواتير والمرتجعات»
  const openInvoices = async tag => {
    await page.evaluate(() => { const t = document.querySelector('.nova-nav .nova-tab[data-page="reports"]'); if (t) t.click(); else window.novaSwitchPage('reports'); });
    await page.waitForTimeout(1200);
    const link = page.locator('.nx-rep-link', { hasText: 'الفواتير والمرتجعات' }).first();
    console.log('    [' + tag + '] rail link count=' + await link.count() + ' hash=' + await page.evaluate(() => location.hash));
    if (await link.count()) await link.click(); else await page.evaluate(() => document.getElementById('btnSaleInvoices').click());
    await page.waitForTimeout(1200);
    await shot('1-invoices-' + tag);
    return page.evaluate(() => ({ hash: location.hash, active: document.body.dataset.activePage, rows: document.querySelectorAll('#novaInvRows tr.nova-invoice-row').length, empty: !!document.querySelector('.nova-empty-card,#novaInvRows [role=status]'), filter: !!document.getElementById('novaFilter'), err: window.__novaRenderErr || '' }));
  };
  await check('1a invoices page opens (fresh device)', async () => {
    const r = await openInvoices('fresh'); console.log('    ' + JSON.stringify(r));
    assert.equal(r.hash, '#invoices'); assert.equal(r.active, 'invoices'); assert.ok(r.filter, 'invoice search shown');
  });
  await check('1b invoices page lists today’s invoices (6 seeded, net 0) and a row opens details', async () => {
    await page.evaluate(() => {
      const now = Date.now();
      for (let i = 1; i <= 6; i++) {
        window.novaSales.add({ id: 'sf-' + i, number: 'S-90' + i, customer: '', at: new Date(now - i * 60000).toISOString(), payment: i % 2 ? 'cash' : 'card', lines: [{ name: 'صنف اختبار ' + i, qty: 2, price: 10, productId: 'x' + i }], subtotal: 20, total: 20 }, { skipSync: true });
        const s = window.novaSales.list().find(x => x.id === 'sf-' + i); if (s && window.novaSales.addReturn) window.novaSales.addReturn(s, { 0: 2 }, 'اختبار');
      }
    });
    await page.evaluate(() => window.novaSwitchPage('sale')); await page.waitForTimeout(400);
    const r = await openInvoices('seeded'); console.log('    ' + JSON.stringify(r));
    assert.equal(r.hash, '#invoices'); assert.equal(r.active, 'invoices'); assert.ok(r.rows >= 6, 'six rows listed (' + r.rows + ')');
    await page.locator('#novaInvRows .nova-invoice-number').first().click(); await page.waitForTimeout(600);
    await shot('1-invoice-details');
    assert.ok(await page.locator('#novaInvoiceDetails').count(), 'details open');
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  });
  await check('1c a damaged invoice record does not break the page', async () => {
    await page.evaluate(() => { const k = 'nova-rx-sales-v1', a = JSON.parse(localStorage.getItem(k) || '[]'); a.unshift({ id: 'sf-bad', number: 'S-999', at: 'not-a-date', lines: [{ name: null, qty: 'x' }], total: 'abc', payment: 7 }); a.unshift({ id: 'sf-bad2', number: null, at: new Date().toISOString(), lines: [null], total: null }); localStorage.setItem(k, JSON.stringify(a)); });
    await page.reload(); await page.waitForFunction(() => window.novaSales && window.novaCatalog && window.novaCatalog.source); await page.waitForTimeout(800);
    const r = await openInvoices('damaged'); console.log('    ' + JSON.stringify(r));
    assert.equal(r.hash, '#invoices'); assert.equal(r.active, 'invoices'); assert.ok(r.rows >= 6, 'good rows still listed (' + r.rows + ')'); assert.equal(r.err, '', 'no page render threw (reports included)');
  });
  console.log('    pageerrors=' + errors.length);
  if (fails.length) throw new Error('sale-fixes-1211 failed: ' + fails.join(' | '));
  assert.deepEqual(errors, [], 'no page errors');
  console.log('sale-fixes-1211 passed');
} finally { await browser.close(); }
