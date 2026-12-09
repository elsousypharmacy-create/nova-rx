// SALE-APPLE (owner 2026-12-08 «صلح كله», desktop >=1200 only): sale-screen fixes from the hands-on Apple-standards pass.
// Real price list (4378 items) at 1366x768: «3*صنف» quantity, Tab -> quantity of the new line, a line past the fold scrolls into
// view, «1.5» points at the unit button, a big quantity with no stock count asks for a second look (undo), the first split of a
// real tablet item asks for its box once, sold-most-first ranking, «نسبة» inside the discount field, the discount breakdown above
// the total, the pay window (method first, delivery last, closed-shift line), one message after a sale.
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const BASE = (process.env.NOVA_URL || process.env.NOVA_UX_URL || 'http://127.0.0.1:8765/').replace(/\/?$/, '/');
const snapshot = readFileSync(new URL('../../data/emergency-stock.json', import.meta.url), 'utf8');
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });
async function open(seed) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, locale: 'ar-EG', serviceWorkers: 'block' });
  await ctx.route('**/*', r => { const u = r.request().url(); return u.startsWith(new URL(BASE).origin) || u.startsWith('data:') || u.startsWith('blob:') ? r.continue() : r.abort(); });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.route('**/emergency/stock.json', r => r.fulfill({ status: 200, contentType: 'application/json', body: snapshot }));
  await page.addInitScript((seed) => {
    try {
      if (!sessionStorage.getItem('seeded')) { localStorage.clear(); sessionStorage.setItem('seeded', '1'); if (seed) for (const k in seed) localStorage.setItem(k, seed[k]); }
      localStorage.setItem('nova-rx-language', 'ar');
    } catch {}
    window.print = () => {}; window.NOVA_STOCK_PROBE = true; // loopback host: load the routed price list
  }, seed || null);
  await page.goto(BASE + 'index.html#sale', { waitUntil: 'load' });
  await page.waitForFunction(() => window.novaCatalog && window.novaCatalog.source === 'STOCK LIVE' && window.novaPay, null, { timeout: 15000 });
  await page.waitForSelector('#mainSearchInput', { state: 'visible' });
  return { ctx, page, errors, s: page.locator('#mainSearchInput') };
}
const type = async (page, s, q) => { await s.click(); await s.fill(''); await s.type(q, { delay: 10 }); await page.waitForSelector('#suggestionsBox .suggestion-item', { timeout: 5000 }); };
const toasts = page => page.evaluate(() => document.getElementById('toastContainer').innerText.replace(/\s+/g, ' '));
try {
  {
    const { ctx, page, errors, s } = await open();
    // «3*بانادول» adds three
    await type(page, s, '3*بانادول 24'); await s.press('Enter'); await page.waitForTimeout(200);
    assert.equal(await page.locator('#invoiceTableBody tr[data-id] .qty-input').first().inputValue(), '3', '«3*صنف» sets the quantity');
    // Tab from the empty search box lands on that line's quantity
    await s.click(); await page.keyboard.press('Tab');
    assert.ok(await page.evaluate(() => document.activeElement.classList.contains('qty-input')), 'Tab goes to the quantity of the line just added');
    await page.keyboard.press('Escape');
    // the first split of a real tablet item asks for its box once; then strip / tablet are offered
    const fb = page.locator('#invoiceTableBody tr[data-id] .nova-frac-btn').first();
    assert.ok(await fb.isVisible(), 'unit button shows on «بانادول 24حبة»');
    await fb.click(); await page.waitForSelector('#novaFracPopover .nx-pk-setup');
    assert.equal(await page.inputValue('#nxPkTabs'), '24', 'tablets suggested from the name');
    await page.fill('#nxPkStrips', '5'); await page.keyboard.press('Enter'); await page.waitForTimeout(150);
    assert.match(await page.locator('#novaFracPopover .nx-pk-err').innerText(), /بالتساوي/, 'strips that do not divide the tablets are refused');
    await page.fill('#nxPkStrips', '2'); await page.keyboard.press('Enter');
    await page.waitForSelector('#novaFracPopover .nova-frac-preset[data-q="strip"]');
    await page.click('#novaFracPopover .nova-frac-preset[data-q="strip"]'); await page.keyboard.press('Escape'); await page.waitForTimeout(150);
    assert.match(await page.locator('#invoiceTableBody tr[data-id]').first().innerText(), /شريط/, 'line sold by the strip');
    assert.ok(await page.evaluate(() => JSON.parse(localStorage.getItem('nova-rx-packaging-v1') || '{}')['30012153']), 'box saved for this item');
    // «1.5» points at the unit button
    const q = page.locator('#invoiceTableBody tr[data-id] .qty-input').first();
    await q.click(); await q.fill('1.5'); await q.press('Enter'); await page.waitForTimeout(200);
    assert.match(await toasts(page), /زرار الوحدة/, '«1.5» says where to sell part of a box');
    // a big quantity of boxes with no stock count: second look + undo (strips/tablets: no warning — review Torvalds #5)
    await q.click(); await q.fill('50'); await q.press('Enter'); await page.waitForTimeout(200);
    assert.doesNotMatch(await toasts(page), /كمية كبيرة/, '50 strips is not called out');
    await q.click(); await q.fill('1'); await q.press('Enter');
    await type(page, s, 'بروفين'); await s.press('Enter'); await page.waitForTimeout(200);
    const q2 = page.locator('#invoiceTableBody tr[data-id] .qty-input').nth(1);
    await q2.click(); await q2.fill('50'); await q2.press('Enter'); await page.waitForTimeout(200);
    assert.match(await toasts(page), /كمية كبيرة: 50 علبة/, 'big quantity of boxes is called out');
    await page.locator('#toastContainer button').last().click(); await page.waitForTimeout(200);
    assert.equal(await q2.inputValue(), '1', 'undo puts the quantity back');
    // Arabic-Indic digits in the quantity field (review Hamilton)
    await q2.click(); await q2.fill('٢'); await q2.press('Enter'); await page.waitForTimeout(150);
    assert.equal(await q2.inputValue(), '2', '«٢» is a quantity');
    // a line past the fold scrolls into view
    for (const w of ['اوجمينتين 1جي', 'كونجستال', 'فولتارين', 'بروفين', 'كتافلام', 'نيكسيوم', 'زيرتك', 'كلاريتين', 'انتينال', 'جافيسكون', 'كونكور', 'ليبيتور', 'جلوكوفاج']) {
      try { await type(page, s, w); await s.press('Enter'); await page.waitForTimeout(120); } catch (_) {}
    }
    const fold = await page.evaluate(() => { const rs = document.querySelectorAll('#invoiceTableBody tr[data-id]'), r = rs[rs.length - 1].getBoundingClientRect(); return { n: rs.length, vis: r.top >= 0 && r.bottom <= innerHeight }; });
    assert.ok(fold.n >= 12, 'enough lines to pass the fold (' + fold.n + ')'); assert.ok(fold.vis, 'last added line is in view');
    // «نسبة» inside the discount field; breakdown right above the total
    await page.fill('#uxDiscOne', '10%'); await page.press('#uxDiscOne', 'Enter'); await page.waitForTimeout(250);
    const d = await page.evaluate(() => { const k = document.querySelector('.ux-disc-kind').getBoundingClientRect(), i = document.getElementById('uxDiscOne').getBoundingClientRect(), rail = document.querySelector('.customer-sidebar .nova-rail-box').getBoundingClientRect(), sum = document.getElementById('higRailSummary').getBoundingClientRect(), foot = document.querySelector('.nova-rail-foot').getBoundingClientRect(); return { inside: k.left >= i.left && k.right <= i.right, inRail: i.left >= rail.left - 0.5, gap: Math.round(foot.top - sum.bottom) }; });
    assert.ok(d.inside && d.inRail, '«نسبة» sits inside the field, field inside the rail ' + JSON.stringify(d));
    assert.ok(d.gap >= 0 && d.gap <= 24, 'discount breakdown sits right above the total (gap ' + d.gap + ')');
    // pay window: closed-shift line, method before delivery
    await page.keyboard.press('F9'); await page.waitForSelector('#checkoutModal.active');
    const pw = await page.evaluate(() => { const y = id => document.getElementById(id).getBoundingClientRect().top; const sh = document.getElementById('nxPayShift'); return { shift: !!sh && !sh.hidden && sh.getBoundingClientRect().height >= 44, order: y('nxPayShift') < document.querySelector('#checkoutModal .pay-methods-grid').getBoundingClientRect().top && document.querySelector('#checkoutModal .pay-methods-grid').getBoundingClientRect().top < y('novaDlvSwitch') }; });
    assert.ok(pw.shift, 'pay window says the shift is closed');
    // RAIL-RIGHT (owner 2026-12-08 «شكله غريب» → «نفّذه»): rail on the right by default, item name at most 480px, ✕ at the far edge
    const rr = await page.evaluate(() => { const r = e => e.getBoundingClientRect(), rail = r(document.querySelector('.customer-sidebar')), tr = document.querySelector('#invoiceTableBody tr[data-id]'), tbl = r(tr);
      return { right: document.documentElement.classList.contains('nx-rail-right') && rail.left > innerWidth / 2, item: Math.round(r(tr.querySelector('.col-item')).width), del: Math.round(r(tr.querySelector('.btn-icon-del')).left - tbl.left) }; });
    assert.ok(rr.right && rr.item <= 480 && rr.del <= 40, 'rail right, name column <=480, ✕ at the far edge ' + JSON.stringify(rr));
    // PAY-CALM (owner «الدفع مش سلس… مش عايز مبالغ جاهزة»): over the rail, amount first, methods one row under it, no ready amounts,
    // «الباقي» only when there is change
    const calm = await page.evaluate(() => { const r = e => e.getBoundingClientRect(), card = r(document.querySelector('#checkoutModal .modal-card')), rail = r(document.querySelector('.customer-sidebar .nova-rail-box')), y = s => r(document.querySelector(s)).top;
      return { overRail: card.left <= rail.right && card.right >= rail.left, w: Math.round(card.width), amountFirst: y('#inputCashReceived') < y('#checkoutModal .pay-methods-grid') && y('#checkoutModal .pay-methods-grid') < y('#novaDlvSwitch'),
        ready: r(document.querySelector('#checkoutModal .quick-cash-row')).height, change: (e => ({ h: Math.round(e.getBoundingClientRect().height), quiet: document.getElementById('cashDetailsBox').classList.contains('nx-no-change') }))(document.querySelector('#checkoutModal .change-due-box')),
        clipped: [...document.querySelectorAll('#checkoutModal .pay-method-btn')].filter(b => b.offsetParent && b.scrollWidth > b.clientWidth + 1).map(b => b.innerText) }; });
    assert.ok(calm.overRail && calm.w >= 380 && calm.w <= 400, 'pay window opens over the rail ' + JSON.stringify(calm));
    assert.ok(calm.amountFirst, 'amount, then methods, then delivery'); assert.equal(calm.ready, 0, 'no ready amounts'); assert.ok(calm.change.h > 0 && calm.change.h <= 48 && calm.change.quiet, 'RAIL-RIGHT: «الباقي» is one quiet row when paid exactly ' + JSON.stringify(calm.change)); assert.deepEqual(calm.clipped, [], 'RAIL-RIGHT: no pay method clipped');
    await page.evaluate(() => { const i = document.getElementById('inputCashReceived'); i.value = String(Math.ceil(parseFloat(document.getElementById('modalAmountDue').textContent) + 20)); i.dispatchEvent(new Event('input', { bubbles: true })); }); await page.waitForTimeout(150); // total + 20
    assert.ok(await page.evaluate(() => !document.getElementById('cashDetailsBox').classList.contains('nx-no-change') && parseFloat(document.getElementById('displayChangeDue').textContent) > 0), '«الباقي» shows the change');
    await page.keyboard.press('Enter'); await page.waitForTimeout(1500);
    const after = await page.evaluate(() => ({ card: !!document.querySelector('#novaSaleDone.show'), t: document.getElementById('toastContainer').innerText }));
    assert.ok(after.card, '«تم البيع» card'); assert.doesNotMatch(after.t, /الفاتورة الجديدة جاهزة/, 'one message after a sale, not two');
    assert.deepEqual(errors, [], 'no page errors');
    console.log('  ok 1366 sale flow');
    await ctx.close();
  }
  {
    // ranking: among equal matches the item this pharmacy sold most comes first (tablets over syrup here)
    const sale = { id: 'T1', number: 'S-T1', at: new Date().toISOString(), total: 1, lines: [{ productId: '30011234', barcode: '30011234', name: 'x', qty: 1, price: 1 }] };
    const { ctx, page, s } = await open();
    const ids = await page.evaluate(() => window.novaSearch.search('اوجمينتين').slice(0, 3).map(p => p.id));
    const pick = ids[2];
    await page.evaluate((pick) => { const L = []; for (let i = 0; i < 6; i++) L.push({ id: 'T' + i, number: 'S-T' + i, at: new Date().toISOString(), total: 1, lines: [{ productId: pick, barcode: pick, name: 'x', qty: 1, price: 1 }] }); localStorage.setItem('nova-rx-sales-v1', JSON.stringify(L)); }, pick);
    await page.evaluate(() => window.novaSearch.search('اوجمينتين')); await page.waitForTimeout(1800); // count is rebuilt when idle (review Torvalds #2)
    const now = await page.evaluate(() => window.novaSearch.search('اوجمينتين').slice(0, 3).map(p => p.id));
    assert.equal(now[0], pick, 'sold-most item first ' + JSON.stringify({ ids, now })); void sale; void s;
    console.log('  ok ranking by sales');
    await ctx.close();
  }
  {
    const { ctx, page } = await open();
    await page.setViewportSize({ width: 1024, height: 768 }); await page.waitForTimeout(300);
    assert.ok(await page.evaluate(() => { const w = document.getElementById('nxPayShift'); return !w || getComputedStyle(w).display === 'none'; }), 'tablet: no pay-window shift line');
    console.log('  ok 1024 unchanged');
    await ctx.close();
  }
  console.log('PASS sale-apple');
} finally { await browser.close(); }
