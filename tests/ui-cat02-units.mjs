// 2026-12-09: runs at 1180 — the payment window only exists below 1200 now (new sale layout only on desktop; its steps: tests/ux/sale-bar-steps.mjs).
// N19 / CAT-02: per-item unit conversions (box/strip/tablet), selling in a smaller unit deducts the exact fraction from stock; unknown/unavailable conversions are refused.
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';

const BASE = process.env.NOVA_URL || 'http://127.0.0.1:8765/';
const executablePath = [process.env.CHROME_PATH, chromium.executablePath(), '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].filter(Boolean).find(existsSync);
let n = 0;
const t = async (name, fn) => {
  try { await fn(); } catch (e) { console.log('  FAIL', name, '\n   ', String(e.message).split('\n')[0]); process.exit(1); }
  n++; console.log('  ok', name);
};

const browser = await chromium.launch({ executablePath, args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 1180, height: 800 }, locale: 'ar-EG' });
await ctx.route('**/*', r => {
  const u = r.request().url();
  if (u.startsWith(new URL(BASE).origin) || u.startsWith('data:')) return r.continue();
  return r.abort();
});
await ctx.route('**/emergency/stock.json', r => r.fulfill({ status: 404, body: '' }));
await (await ctx.addInitScript({ content: "try{var P=function(){localStorage.setItem('nova-rx-receipt-preview','1')},C=Storage.prototype.clear;Storage.prototype.clear=function(){C.call(this);if(this===localStorage)P()};P()}catch(e){}" }), ctx).addInitScript(() => {
  try {
    if (!sessionStorage.getItem('seeded')) { localStorage.clear(); sessionStorage.setItem('seeded', '1'); }
    localStorage.setItem('nova-rx-language', 'ar');
    localStorage.removeItem('nova.activePage');
  } catch {}
});

const page = await ctx.newPage();
const errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.goto(BASE, { waitUntil: 'load' });
await page.waitForFunction(() => window.novaUnits && window.novaStock && window.novaSales, null, { timeout: 8000 });

const CONCOR = '6281001234567';  // 3 strips x 10 tablets = 30 tablets/box
const PANADOL = '6281001234568'; // 2 strips x 12 tablets = 24 tablets/box
const OTRIVIN = '6281001234578'; // spray: no strip/tablet conversion

await page.evaluate(({ concor, panadol }) => {
  const c = window.NOVA_DEMO.products.find(x => x.barcode === concor);
  c.price = 30.00; c.stock = 2;
  const p = window.NOVA_DEMO.products.find(x => x.barcode === panadol);
  p.price = 12.00; p.stock = 1;
}, { concor: CONCOR, panadol: PANADOL });

const addByBarcode = async barcode => {
  const i = page.locator('#mainSearchInput');
  await i.fill('');
  await i.fill(barcode);
  await page.waitForTimeout(200);
  await page.locator('#suggestionsBox .suggestion-item').first().click();
};

const checkoutAndConfirm = async () => {
  await page.locator('#btnCheckout').click();
  await page.waitForTimeout(250);
  const skip = page.locator('#checkoutSkipCustomer, [data-skip-customer], #customerGateSkip, #gateSkipCustomer');
  if (await skip.count() && await skip.first().isVisible()) {
    await skip.first().click();
    await page.waitForTimeout(250);
  }
  await page.locator('#inputCashReceived').fill('1000');
  await page.locator('#btnConfirmPayment').click();
  await page.waitForTimeout(300);
  await page.locator('#btnCloseReceipt').click();
  await page.waitForTimeout(150);
};

await t('selling 1 strip deducts 1/3 box from stock and prices the strip accurately', async () => {
  await addByBarcode(CONCOR);
  await page.locator('#invoiceTableBody .nova-frac-btn').first().click();
  await page.locator('#novaFracPopover [data-frac-unit=strip][data-frac-num="1"]').click();
  assert.equal((await page.locator('#invoiceTableBody .col-price').first().innerText()).trim(), '10.00');
  assert.equal((await page.locator('#invoiceTableBody .col-total').first().innerText()).trim(), '10.00');
  await checkoutAndConfirm();

  const avail = await page.evaluate(b => window.novaStock.available(b), CONCOR);
  assert.equal(avail, 1.666666667); // 2 - 1/3 boxes
  const lastSale = await page.evaluate(() => window.novaSales.list()[0]);
  assert.equal(lastSale.lines[0].unit, 'strip');
  assert.equal(lastSale.lines[0].unitFactor, 3);
  assert.equal(lastSale.lines[0].price, 10);
});

await t('selling 5 tablets deducts 5/30 (1/6) box from stock, combining with earlier strip sale to 1.5 boxes left', async () => {
  await addByBarcode(CONCOR);
  await page.locator('#invoiceTableBody .nova-frac-btn').first().click();
  await page.locator('#novaFracPopover [data-frac-unit=tablet]').click();
  await page.locator('#invoiceTableBody input.qty-input').first().fill('5');
  await page.locator('#invoiceTableBody input.qty-input').first().dispatchEvent('change');
  assert.equal((await page.locator('#invoiceTableBody .col-price').first().innerText()).trim(), '1.00');
  assert.equal((await page.locator('#invoiceTableBody .col-total').first().innerText()).trim(), '5.00');
  await checkoutAndConfirm();

  const avail = await page.evaluate(b => window.novaStock.available(b), CONCOR);
  assert.equal(avail, 1.5); // 2 - 1/3 - 5/30 = 1.5 boxes
});

await t('fractional stock boundary: after selling 1 strip of a 1-box item, selling 1 full box is refused but selling the remaining 1 strip succeeds', async () => {
  await addByBarcode(PANADOL);
  await page.locator('#invoiceTableBody .nova-frac-btn').first().click();
  await page.locator('#novaFracPopover [data-frac-unit=strip][data-frac-num="1"]').click();
  await checkoutAndConfirm();
  assert.equal(await page.evaluate(b => window.novaStock.available(b), PANADOL), 0.5);

  // UX67 remembers the last unit per product; reset it so this re-add starts at a full box
  await page.evaluate(() => localStorage.removeItem('nova.unitPref'));
  // Try to sell 1 full box when only 0.5 box remains -> refused
  await addByBarcode(PANADOL);
  await page.locator('#btnCheckout').click();
  await page.waitForTimeout(300);
  assert.equal(await page.locator('#checkoutModal.active').count(), 0);
  assert.ok((await page.locator('body').innerText()).includes('المخزون لا يكفي'));

  // Switch the same line to 12 tablets (= 0.5 box) -> succeeds and brings stock to 0
  await page.locator('#invoiceTableBody .nova-frac-btn').first().click();
  await page.locator('#novaFracPopover [data-frac-unit=tablet]').click();
  await page.locator('#invoiceTableBody input.qty-input').first().fill('12');
  await page.locator('#invoiceTableBody input.qty-input').first().dispatchEvent('change');
  await checkoutAndConfirm();
  assert.equal(await page.evaluate(b => window.novaStock.available(b), PANADOL), 0);
});

await t('unknown units and unavailable conversions are refused across UI, novaUnits, and novaStock', async () => {
  await addByBarcode(OTRIVIN);
  // SALE-CLEAN (owner 2026-12-07): an item that cannot be split shows no unit button; its popover still refuses other units
  assert.equal(await page.locator('#invoiceTableBody .nova-frac-btn').first().isVisible(), false, 'single-unit item has no unit button');
  await page.locator('#invoiceTableBody .nova-frac-btn').first().evaluate(b => b.click());
  const opts = await page.locator('#novaFracPopover [data-frac-unit]').evaluateAll(o => o.map(x => x.dataset.fracUnit));
  assert.deepEqual(opts, [], 'spray product without strip/tablet packaging shows full-box-only note without split buttons');
  assert.ok(await page.locator('#novaFracPopover .nova-frac-none').isVisible(), 'full-box-only message shown');
  assert.equal(await page.locator('#novaFracNum').count(), 0, 'single-unit item disables custom fraction inputs');
  await page.keyboard.press('Escape');

  await addByBarcode(CONCOR);
  await page.locator('#invoiceTableBody .nova-frac-btn').last().click();
  await page.locator('#novaFracNum').fill('2');
  await page.locator('#novaFracDen').fill('5');
  await page.locator('#novaFracApply').click();
  assert.match((await page.locator('#invoiceTableBody .nova-frac-btn').last().innerText()).trim(), /2\s*\/?\s*5|2\s+5/, 'custom fraction 2/5 rendered on line');
  const boxFrac = await page.evaluate(() => { const l = window.novaUnits.convertFraction({ price: 50 }, 2, 5); return l; });
  assert.equal(boxFrac.stockFraction, 0.4);
  assert.equal(boxFrac.lineTotal, 20);
  await page.locator('#invoiceTableBody .nova-frac-btn').last().click();
  await page.locator('#novaFracPopover [data-frac-unit=box]').click();
  if (await page.locator('#novaFracPopover').count()) await page.keyboard.press('Escape');

  const res = await page.evaluate(b => {
    const U = window.novaUnits, S = window.novaStock;
    return {
      unknownUnit: U.convert(b, 1, 'bottle'),
      emptyUnit: U.convert(b, 1, ''),
      unavailableStrip: U.convert(b, 1, 'strip'),
      unavailableTablet: U.convert(b, 1, 'tablet'),
      fractionalQty: U.convert(b, 0.5, 'box'),
      zeroQty: U.convert(b, 0, 'box'),
      uiRefusedStrip: U.setLineUnit('PRD012', 'strip'),
      uiRefusedUnknown: U.setLineUnit('PRD012', 'gallon'),
      stockCheckUnknown: S.check('owner-1', [{ barcode: b, name: 'Otrivin', qty: 1, unit: 'bottle' }]),
      stockReserveUnavailable: S.reserve('owner-1', [{ barcode: b, name: 'Otrivin', qty: 1, unit: 'strip' }]),
    };
  }, OTRIVIN);

  assert.equal(res.unknownUnit.ok, false); assert.equal(res.unknownUnit.error, 'unit-unknown');
  assert.equal(res.emptyUnit.ok, false); assert.equal(res.emptyUnit.error, 'unit-unknown');
  assert.equal(res.unavailableStrip.ok, false); assert.equal(res.unavailableStrip.error, 'unit-unavailable');
  assert.equal(res.unavailableTablet.ok, false); assert.equal(res.unavailableTablet.error, 'unit-unavailable');
  assert.equal(res.fractionalQty.ok, false); assert.equal(res.fractionalQty.error, 'quantity-invalid');
  assert.equal(res.zeroQty.ok, false); assert.equal(res.zeroQty.error, 'quantity-invalid');
  assert.equal(res.uiRefusedStrip.ok, false); assert.equal(res.uiRefusedStrip.error, 'unit-unavailable');
  assert.equal(res.uiRefusedUnknown.ok, false); assert.equal(res.uiRefusedUnknown.error, 'unit-unknown');
  assert.equal(res.stockCheckUnknown.ok, false); assert.equal(res.stockCheckUnknown.error, 'unit-unknown');
  assert.equal(res.stockReserveUnavailable.ok, false); assert.equal(res.stockReserveUnavailable.error, 'unit-unavailable');
});

await t('per-item packaging saved in localStorage persists and rejects invalid or inconsistent definitions', async () => {
  const check = await page.evaluate(b => {
    const U = window.novaUnits;
    const bad1 = U.setPackaging(b, { stripsPerBox: -2 });
    const bad2 = U.setPackaging(b, { stripsPerBox: 3, unitsPerStrip: 10, unitsPerBox: 25 });
    const good = U.setPackaging(b, { stripsPerBox: 4, unitsPerStrip: 5 });
    const conv = U.convert(b, 2, 'strip');
    return { bad1, bad2, good, conv, stored: JSON.parse(localStorage.getItem('nova-rx-packaging-v1') || '{}')[b] };
  }, OTRIVIN);

  assert.equal(check.bad1.ok, false); assert.equal(check.bad1.error, 'packaging-invalid');
  assert.equal(check.bad2.ok, false); assert.equal(check.bad2.error, 'packaging-inconsistent');
  assert.equal(check.good.ok, true);
  assert.deepEqual(check.stored, { stripsPerBox: 4, unitsPerStrip: 5, unitsPerBox: 20 });
  assert.equal(check.conv.ok, true);
  assert.equal(check.conv.stockFraction, 0.5); // 2 strips out of 4 strips/box
});

await t('no page errors', async () => assert.deepEqual(errors, []));

await browser.close();
console.log(`PASS ui CAT-02 units: ${n} cases`);
