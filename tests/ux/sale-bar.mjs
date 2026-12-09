// SALE-BAR trial (owner 2026-12-08 «ابدأ», desktop >=1200, local only until «تمام»): the sale screen without the side rail —
// customer line above the invoice, discount line under it (amount or %, ✕ removes it), total + «ادفع» in one bottom bar.
// Off by default; «⋯» → «الشكل الجديد» (localStorage nova-sale-layout=new) turns it on. Real price list at 1366x768.
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const BASE = (process.env.NOVA_URL || process.env.NOVA_UX_URL || 'http://127.0.0.1:8765/').replace(/\/?$/, '/');
const snapshot = readFileSync(new URL('../../data/emergency-stock.json', import.meta.url), 'utf8');
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });
async function open(layout, width = 1366) {
  const ctx = await browser.newContext({ viewport: { width, height: 768 }, locale: 'ar-EG', serviceWorkers: 'block' });
  await ctx.route('**/*', r => { const u = r.request().url(); return u.startsWith(new URL(BASE).origin) || u.startsWith('data:') || u.startsWith('blob:') ? r.continue() : r.abort(); });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('dialog', d => d.accept());
  await page.route('**/emergency/stock.json', r => r.fulfill({ status: 200, contentType: 'application/json', body: snapshot }));
  await page.addInitScript((layout) => {
    try {
      if (!sessionStorage.getItem('seeded')) { localStorage.clear(); sessionStorage.setItem('seeded', '1'); if (layout) localStorage.setItem('nova-sale-layout', layout); }
      localStorage.setItem('nova-rx-language', 'ar');
    } catch {}
    window.print = () => {}; window.NOVA_STOCK_PROBE = true;
  }, layout || null);
  await page.goto(BASE + 'index.html#sale', { waitUntil: 'load' });
  await page.waitForFunction(() => window.novaCatalog && window.novaCatalog.source === 'STOCK LIVE' && window.novaPay, null, { timeout: 15000 });
  await page.waitForSelector('#mainSearchInput', { state: 'visible' }); await page.waitForTimeout(400);
  return { ctx, page, errors, s: page.locator('#mainSearchInput') };
}
const add = async (page, s, q) => { await s.click(); await s.fill(''); await s.type(q, { delay: 10 }); await page.waitForSelector('#suggestionsBox .suggestion-item', { timeout: 5000 }); await s.press('Enter'); await page.waitForTimeout(250); };
const dsc = async (page) => { const b = page.locator('#nxDiscBtn'); if (await b.isVisible()) { await b.click(); await page.waitForTimeout(100); } }; // discount field opens from «+ خصم»
const num = t => parseFloat(String(t).replace(/[^\d.]/g, ''));
try {
  { // default: the old layout, nothing moved
    const { ctx, page, errors } = await open(null);
    assert.equal(await page.evaluate(() => document.documentElement.classList.contains('nx-sale-bar') || !!document.getElementById('nxSaleBar')), false, 'off by default during the trial');
    assert.deepEqual(errors, []); await ctx.close(); console.log('  ok default = old layout');
  }
  {
    const { ctx, page, errors, s } = await open('new');
    const lay = await page.evaluate(() => ({ cls: document.documentElement.classList.contains('nx-sale-bar'), rail: getComputedStyle(document.querySelector('.pos-root>.customer-sidebar')).display,
      foot: !!document.querySelector('#nxSaleBar .invoice-footer #btnCheckout'), cust: !!document.querySelector('.nova-sale-actions>#btnAddLoyalty') && document.getElementById('btnAddLoyalty').getBoundingClientRect().height > 0 }));
    assert.deepEqual(lay, { cls: true, rail: 'none', foot: true, cust: true }, 'no rail; total + pay in the bar; customer = icon button next to the search, the panel = finance only');
    for (const q of ['بانادول 24', 'بروفين']) await add(page, s, q);
    const sum = await page.evaluate(() => [...document.querySelectorAll('#invoiceTableBody tr[data-id] td.col-total')].reduce((a, td) => a + parseFloat(td.firstChild ? td.firstChild.textContent.replace(/[^\d.]/g, '') : td.textContent), 0));
    // discount as a percent
    await dsc(page); await page.locator('#uxDiscOne').fill('10%'); await page.locator('#uxDiscOne').dispatchEvent('input'); await page.waitForTimeout(250);
    let d = await page.evaluate(() => ({ shown: !document.getElementById('nxDiscLine').hidden, t: document.getElementById('nxDiscLine').innerText, k: document.querySelector('#nxSaleBar .nx-seg [aria-pressed=true]').dataset.k, tot: document.getElementById('displayGrandTotal').textContent }));
    assert.ok(d.shown && /10%/.test(d.t) && d.k === 'p', 'discount line «خصم 10%» and the % switch pressed ' + JSON.stringify(d));
    assert.ok(Math.abs(num(d.tot) - Math.round(sum * 0.9 * 100) / 100) < 0.02, 'total = items - 10% ' + d.tot + ' vs ' + sum);
    const dv = await page.evaluate(() => document.querySelector('#nxDiscLine .nx-dl-v').textContent);
    assert.ok(Math.abs(num(dv) - Math.round(sum * 10) / 100) < 0.02, 'the line shows the discount amount ' + dv);
    // the ج.م switch turns the same number into pounds
    await dsc(page); await page.locator('#nxSaleBar .nx-seg [data-k=f]').click(); await page.waitForTimeout(250);
    d = await page.evaluate(() => ({ v: document.getElementById('uxDiscOne').value, t: document.getElementById('nxDiscLine').innerText, tot: document.getElementById('displayGrandTotal').textContent }));
    assert.ok(d.v === '10' && /10 ج\.م/.test(d.t) && Math.abs(num(d.tot) - (sum - 10)) < 0.02, '«ج.م» makes it 10 pounds ' + JSON.stringify(d));
    // ✕ on the line removes the discount
    await page.locator('#nxDiscLine .nx-dl-x').click(); await page.waitForTimeout(250);
    d = await page.evaluate(() => ({ hidden: document.getElementById('nxDiscLine').hidden, v: document.getElementById('uxDiscOne').value, tot: document.getElementById('displayGrandTotal').textContent }));
    assert.ok(d.hidden && d.v === '' && Math.abs(num(d.tot) - sum) < 0.02, '✕ removes the discount ' + JSON.stringify(d));
    // review: an entry that is not applied shows no line; «%» on an empty field then a number = percent
    for (const bad of ['abc', '10%5', '0']) {
      await dsc(page); await page.locator('#uxDiscOne').fill(bad); await page.locator('#uxDiscOne').dispatchEvent('input'); await page.waitForTimeout(200);
      assert.equal(await page.evaluate(() => document.getElementById('nxDiscLine').hidden), true, 'no discount line for «' + bad + '»');
    }
    await dsc(page); await page.locator('#uxDiscOne').fill(''); await page.locator('#uxDiscOne').dispatchEvent('input');
    await dsc(page); await page.locator('#nxSaleBar .nx-seg [data-k=p]').click(); await page.keyboard.type('7'); await page.waitForTimeout(250);
    d = await page.evaluate(() => ({ t: document.getElementById('nxDiscLine').innerText, k: document.querySelector('#nxSaleBar .nx-seg [aria-pressed=true]').dataset.k }));
    assert.ok(/7%/.test(d.t) && d.k === 'p', '«%» then 7 = 7% ' + JSON.stringify(d));
    await page.locator('#nxDiscLine .nx-dl-x').click(); await page.waitForTimeout(200);
    // review: held invoices stay reachable from «⋯»
    await page.locator('#btnSaleMore').click(); await page.waitForTimeout(250);
    assert.ok(await page.locator('#higMoreHeld').isVisible() && await page.locator('#higMoreHold').isVisible(), '«تعليق» and «الفواتير المعلقة» in ⋯');
    await page.keyboard.press('Escape'); await page.waitForTimeout(150);
    // review: turning the screen (app/110 moves the parts into the rail and back) keeps them in the bar
    await page.setViewportSize({ width: 1280, height: 1700 }); await page.waitForTimeout(300);
    await page.setViewportSize({ width: 1366, height: 768 }); await page.waitForTimeout(400);
    assert.ok(await page.evaluate(() => !!document.querySelector('#nxSaleBar .invoice-footer #btnCheckout') && !!document.querySelector('#nxCustLine .nova-rail-cust')), 'parts back in the bar after portrait/landscape');
    // a long invoice: the discount line and the bar stay on screen
    for (const q of ['اوجمينتين', 'فولتارين', 'كونجستال', 'زيرتك', 'نيكسيوم', 'كتافلام', 'فيتامين سي', 'انتينال', 'كلاريتين', 'اوميبرازول', 'بنادول', 'ديكلوفين']) { try { await add(page, s, q); } catch {} }
    await dsc(page); await page.locator('#uxDiscOne').fill('5'); await page.locator('#uxDiscOne').dispatchEvent('input'); await page.waitForTimeout(250);
    const v = await page.evaluate(() => { const r = id => document.getElementById(id).getBoundingClientRect(); return { rows: document.querySelectorAll('#invoiceTableBody tr[data-id]').length, bar: r('nxSaleBar').bottom <= innerHeight + 1 && r('nxSaleBar').left > innerWidth / 2, pay: r('btnCheckout').bottom <= innerHeight, disc: !document.getElementById('nxDiscLine').hidden && r('nxDiscLine').bottom <= innerHeight + 1}; });
    assert.ok(v.rows >= 10 && v.bar && v.pay && v.disc, 'long invoice: customer line, discount line and bar stay in view ' + JSON.stringify(v));
    // pay (owner 2026-12-09): no pay window — four rows live in the panel; F9 goes to the cash row, Enter there confirms (empty cash = all cash)
    await s.click(); await page.keyboard.press('F9'); await page.waitForTimeout(300);
    assert.equal(await page.evaluate(() => document.activeElement.id), 'nxP_cash', 'F9 focuses the cash row');
    assert.ok(await page.evaluate(() => !document.getElementById('checkoutModal').classList.contains('active') && document.getElementById('nxPayAdd').closest('#nxSaleBar') !== null), 'rows are in the panel, no pay window');
    await page.keyboard.press('Enter'); await page.waitForTimeout(1800);
    assert.equal(await page.locator('#invoiceTableBody tr[data-id]').count(), 0, 'sale completed');
    // owner 2026-12-09 «ضيفه في «⋯»» (reverses 12-08): «⋯ → الشكل القديم» switches back (reloads); ?layout=old / ?layout=new still work
    await page.click('#btnSaleMore'); assert.equal((await page.textContent('#nxLayoutToggle')).trim(), 'الشكل القديم', '⋯ offers «الشكل القديم» in the new layout'); await page.keyboard.press('Escape');
    await page.goto(BASE + 'index.html?layout=old#sale', { waitUntil: 'load' }); await page.waitForSelector('#mainSearchInput', { state: 'visible' }); await page.waitForTimeout(900);
    let o = await page.evaluate(() => ({ cls: document.documentElement.classList.contains('nx-sale-bar'), foot: !!document.querySelector('.customer-sidebar .invoice-footer #btnCheckout'), bar: !!document.getElementById('nxSaleBar'), ls: localStorage.getItem('nova-sale-layout') }));
    assert.deepEqual(o, { cls: false, foot: true, bar: false, ls: 'old' }, 'old layout: everything back in the rail');
    await page.goto(BASE + 'index.html?layout=new#sale', { waitUntil: 'load' }); await page.waitForSelector('#mainSearchInput', { state: 'visible' }); await page.waitForTimeout(1500);
    o = await page.evaluate(() => !!document.querySelector('#nxSaleBar .invoice-footer #btnCheckout') && !!document.querySelector('.nova-sale-actions>#btnAddLoyalty'));
    assert.ok(o, 'and back to the bar');
    assert.deepEqual(errors, []); await ctx.close(); console.log('  ok 1366 bar layout');
  }
  { // below 1200 nothing changes even when chosen
    const { ctx, page, errors } = await open('new', 1024);
    assert.equal(await page.evaluate(() => document.documentElement.classList.contains('nx-sale-bar') || !!document.getElementById('nxSaleBar')), false, '1024 unchanged');
    assert.deepEqual(errors, []); await ctx.close(); console.log('  ok 1024 unchanged');
  }
  console.log('PASS sale-bar');
} finally { await browser.close(); }
