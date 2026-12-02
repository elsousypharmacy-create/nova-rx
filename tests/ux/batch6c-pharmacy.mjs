// Batch 6C verification: all 7 Pharmacy Safety fixes
// T1: splitToks decimal preservation (2.5 vs 5)
// T2: Exact box fraction pricing (3 strips of 20.00 box = 20.00, not 20.01)
// T3: Packaging UI (stripsPerBox + unitsPerStrip) in Item Card + strip sale on catalog item
// T4: Recall / Unrecall buttons in Item Card + affected customer banner
// T5: Partial valid + recalled/expired lot -> insufficient (not recalled/expired)
// T6: refillLastInvoice checks novaStock.available
// T7: Fractional destruction (588) and fractional adjustment (554) preserve integer rawLots
// T8: Controlled drug return logged in register (560 recordReturn via addReturn)
// T9: Receiving warns on missing factory lot without blocking submit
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
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json'
};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p === '/') p = '/index.html';
  const f = path.resolve(ROOT, '.' + p);
  if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(f).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}/`;

let fail = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--no-sandbox']
});

try {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, serviceWorkers: 'block' });
  await ctx.route('**/*', r => {
    const q = r.request();
    return (q.method() === 'GET' && q.url().startsWith(BASE)) ? r.continue() : r.abort();
  });
  await ctx.addInitScript(() => {
    localStorage.clear();
    localStorage.setItem('nova-rx-language', 'ar');
    localStorage.setItem('nova-rx-shift-v1', JSON.stringify({ float: 200, openedAt: Date.now() - 3600e3, openedBy: 'صيدلي' }));
    window.print = () => {};
  });
  const page = await ctx.newPage();
  const pageErrs = [];
  page.on('pageerror', e => pageErrs.push(e.message));

  await page.goto(BASE, { waitUntil: 'load' });
  await page.waitForFunction(() =>
    window.novaStock && window.novaUnits && window.novaSearch &&
    window.novaSales && window.novaCatalogApi && window.NOVA_DEMO
  );
  await page.evaluate(() => window.novaLazy && window.novaLazy.load());
  await page.waitForFunction(() =>
    window.novaItemCard && window.novaDestruction &&
    window.novaControlled && window.novaReceiving
  );

  // T1 + T5 + seed T2 product
  const setupRes = await page.evaluate(() => {
    const out = {};

    // T1: splitToks decimal preservation
    const rA = window.novaCatalogApi.addItem({ name: 'كونكور تجريبي 2.5 مجم', barcode: '6229900001001', price: 30, pack: '30 قرص' });
    const rB = window.novaCatalogApi.addItem({ name: 'كونكور تجريبي 5 مجم', barcode: '6229900001002', price: 45, pack: '30 قرص' });
    const sRes = window.novaSearch.search('كونكور تجريبي 5', 10);
    out.t1 = {
      addedOk: !!(rA?.ok && rB?.ok),
      names: sRes.map(x => x.name),
      has5: sRes.some(x => x.barcode === '6229900001002'),
      has25: sRes.some(x => x.barcode === '6229900001001')
    };

    // T2: Exact box fraction pricing (20.00 box / 3 strips * 3 = 20.00, not 20.01)
    const prod20 = window.novaCatalogApi.addItem({ name: 'دواء عشرين تيست', barcode: '6229900002001', price: 20, pack: '3 شرائط' }).item;
    window.novaUnits.setPackaging(prod20, { stripsPerBox: 3, unitsPerStrip: 10 });
    window.novaStock.addLot({ key: window.novaStock.keyOf(prod20), lot: 'LOT20', expiry: '2029-12-31', qty: 2, cost: 14 });
    out.t2Prod = prod20;

    // T5: Partial valid (1) + recalled (5) / expired (4) => reason === 'insufficient'
    const prodRec = window.novaCatalogApi.addItem({ name: 'صنف سحب جزئي تيست', barcode: '6229900003001', price: 50, pack: 'علبة' }).item;
    const kRec = window.novaStock.keyOf(prodRec);
    window.novaStock.addLot({ key: kRec, lot: 'LOT-OK-1', expiry: '2028-06-30', qty: 1, cost: 30 });
    window.novaStock.addLot({ key: kRec, lot: 'LOT-BAD-1', expiry: '2029-06-30', qty: 5, cost: 30 });
    window.novaStock.recallLot(kRec, 'LOT-BAD-1', 'اختبار سحب');
    const fefoPartial = window.novaStock.fefoPick(kRec, 3);
    const chkPartial = window.novaStock.check('chk-partial', [{ name: prodRec.name, barcode: prodRec.barcode, qty: 3 }]);
    window.novaStock.unrecallLot(kRec, 'LOT-BAD-1');

    const prodExp = window.novaCatalogApi.addItem({ name: 'صنف منتهي جزئي تيست', barcode: '6229900003002', price: 50, pack: 'علبة' }).item;
    const kExp = window.novaStock.keyOf(prodExp);
    window.novaStock.addLot({ key: kExp, lot: 'LOT-OK-2', expiry: '2028-06-30', qty: 1, cost: 30 });
    window.novaStock.addLot({ key: kExp, lot: 'LOT-EXP-2', expiry: '2020-01-31', qty: 4, cost: 30 });
    const fefoExpPartial = window.novaStock.fefoPick(kExp, 3);
    out.t5 = {
      fefoRecReason: fefoPartial.reason,
      chkRecReason: chkPartial.reason,
      fefoExpReason: fefoExpPartial.reason
    };

    return out;
  });

  ok(setupRes.t1.addedOk && setupRes.t1.has5 && !setupRes.t1.has25,
    'T1 splitToks decimal: search "5" matches 5mg only and excludes 2.5mg (' + JSON.stringify(setupRes.t1.names) + ')');
  ok(setupRes.t5.fefoRecReason === 'insufficient' && setupRes.t5.chkRecReason === 'insufficient' && setupRes.t5.fefoExpReason === 'insufficient',
    'T5 partial valid + recalled/expired -> insufficient (' + JSON.stringify(setupRes.t5) + ')');

  // T2 UI check: sell 3 strips of 20.00 box (3 strips/box) -> #displayGrandTotal must equal 20.00
  await page.fill('#mainSearchInput', setupRes.t2Prod.barcode);
  await page.keyboard.press('Enter');
  await page.waitForSelector('#invoiceTableBody tr .nova-frac-btn', { timeout: 5000 });
  await page.locator('#invoiceTableBody tr').first().locator('.nova-frac-btn').click();
  await page.waitForSelector('#novaFracPopover .nova-frac-preset[data-q="strip"]', { timeout: 5000 });
  await page.locator('#novaFracPopover .nova-frac-preset[data-q="strip"]').click();
  await page.locator('#novaFracPopover #novaFracApply').click();
  await page.waitForFunction(() => {
    const u = document.querySelector('#invoiceTableBody tr .nova-frac-btn')?.innerText || '';
    return /شريط/.test(u);
  });
  await page.evaluate(() => {
    const qInp = document.querySelector('#invoiceTableBody tr .qty-input');
    qInp.value = '3';
    qInp.dispatchEvent(new Event('input', { bubbles: true }));
    qInp.dispatchEvent(new Event('change', { bubbles: true }));
  });
  const t2Total = await page.locator('#displayGrandTotal').innerText();
  ok(/20\.00/.test(t2Total) && !/20\.01/.test(t2Total), 'T2 exact fraction box pricing: 3 * 6.67 of 20.00 box -> total ' + t2Total);

  // Clear invoice row before next checks
  await page.evaluate(() => {
    document.querySelector('#invoiceTableBody [data-act="del"]')?.click();
  });

  // T3 + T4 + T7a: Item Card Packaging UI + Recall/Unrecall + Fractional Adjust
  const custMatch = await page.evaluate(() => {
    const cust = (window.NOVA_DEMO?.customers || []).find(c => c.name && String(c.phone || '').replace(/[^0-9]/g, ''));
    const prod = window.novaCatalogApi.addItem({ name: 'صنف كارت تيست', barcode: '6229900004001', price: 60, pack: 'علبة' }).item;
    const k = window.novaStock.keyOf(prod);
    window.novaStock.addLot({ key: k, lot: 'LOT-CARD-1', expiry: '2028-11-30', qty: 3, cost: 40 });
    window.novaStock.addLot({ key: k, lot: 'LOT-CARD-EXP', expiry: '2021-05-31', qty: 2, cost: 40 });
    window.novaSales.add({
      id: 'S-CARD-1',
      number: 'S-CARD-1',
      at: new Date().toISOString(),
      payment: 'cash',
      status: 'final',
      customer: cust ? cust.name : '',
      phone: cust ? cust.phone : '',
      subtotal: 60,
      discount: 0,
      vat: 0,
      total: 60,
      received: 60,
      change: 0,
      lines: [{ name: prod.name, barcode: prod.barcode, price: 60, qty: 1, unit: 'box', unitFactor: 1, lots: [{ lot: 'LOT-CARD-1', expiry: '2028-11-30', qty: 1 }] }]
    });
    window.novaItemCard.open(prod.barcode);
    return { cust: cust ? { name: cust.name, phone: cust.phone } : null, prod };
  });

  await page.waitForSelector('.nova-ic-dialog');
  await page.click('[data-ic-act="open-edit"]');
  await page.waitForSelector('#nova-ic-edit-strips');
  await page.fill('#nova-ic-edit-strips', '4');
  await page.fill('#nova-ic-edit-tabs', '12');
  await page.click('#nova-ic-edit-submit');
  await page.waitForFunction(() => {
    const b = document.querySelector('.nova-ic-banner-ok');
    return b && /تم حفظ تعديلات الصنف/.test(b.textContent || '');
  });
  const savedPkg = await page.evaluate((p) => window.novaUnits.getPackaging(p), custMatch.prod);
  ok(savedPkg && savedPkg.stripsPerBox === 4 && savedPkg.unitsPerStrip === 12,
    'T3 Item Card packaging UI saves stripsPerBox=4, unitsPerStrip=12 (' + JSON.stringify(savedPkg) + ')');

  await page.click('[data-ic-recall="LOT-CARD-1"]');
  const recallBanner = await page.locator('.nova-ic-banner').textContent();
  const hasRecBadge = await page.locator('.nova-ic-badge-rec').count();
  ok(/تم سحب التشغيلة LOT-CARD-1/.test(recallBanner || '') && (!custMatch.cust || (recallBanner || '').includes(custMatch.cust.phone)) && hasRecBadge >= 1,
    'T4 Item Card Recall UI shows banner with customer & badge (' + recallBanner + ')');

  await page.click('[data-ic-unrecall="LOT-CARD-1"]');
  const unrecallBanner = await page.locator('.nova-ic-banner').textContent();
  ok(/تم إلغاء سحب التشغيلة LOT-CARD-1/.test(unrecallBanner || ''), 'T4 Item Card Unrecall restores lot (' + unrecallBanner + ')');

  await page.click('[data-ic-act="open-adj"]');
  await page.waitForSelector('#nova-ic-qty');
  await page.evaluate(() => {
    const sel = document.querySelector('#nova-ic-lot');
    const opt = sel && Array.from(sel.options).find(o => o.textContent.includes('LOT-CARD-1'));
    if (opt) { sel.value = opt.value; sel.dispatchEvent(new Event('change', { bubbles: true })); }
  });
  await page.fill('#nova-ic-qty', '0.5');
  await page.click('#nova-ic-adj-submit');
  await page.waitForFunction(() => {
    const b = document.querySelector('.nova-ic-banner-ok');
    return b && /اتسجلت التسوية/.test(b.textContent || '');
  });
  const afterAdj = await page.evaluate((p) => {
    const lots = window.novaStock.lots(window.novaStock.keyOf(p));
    const lot1 = lots.find(x => x.lot === 'LOT-CARD-1');
    const raw = JSON.parse(localStorage.getItem('nova-rx-lots-v1') || '[]').filter(x => x && x.lot);
    return { onHand1: lot1 ? lot1.onHand : -1, allInt: raw.every(x => Number.isInteger(x.qty)) };
  }, custMatch.prod);
  ok(Math.abs(afterAdj.onHand1 - 1.5) < 1e-6 && afterAdj.allInt,
    'T7a Item Card 0.5 adj leaves 1.5 onHand with integer rawLots (' + JSON.stringify(afterAdj) + ')');
  await page.click('.nova-ic-close');

  // T7b: Fractional Destruction (588-destruction-record.js) + UI decimal inputmode
  await page.click('.nova-tab[data-page="products"]');
  await page.waitForSelector('.nd-qty', { timeout: 5000 }).catch(() => {});
  const destRes = await page.evaluate(async (p) => {
    const k = window.novaStock.keyOf(p);
    await window.novaDestruction.create({
      witnesses: ['د. سارة', 'د. علي'],
      lines: [{ key: k, lot: 'LOT-CARD-EXP', expiry: '2021-05-31', qty: '0.5' }]
    });
    const lots = window.novaStock.lots(k);
    const expLot = lots.find(x => x.lot === 'LOT-CARD-EXP');
    const raw = JSON.parse(localStorage.getItem('nova-rx-lots-v1') || '[]').filter(x => x && x.lot);
    const qtyEl = document.querySelector('.nd-qty');
    return {
      onHandExp: expLot ? expLot.onHand : -1,
      allInt: raw.every(x => Number.isInteger(x.qty)),
      inputMode: qtyEl ? qtyEl.getAttribute('inputmode') : null
    };
  }, custMatch.prod);
  ok(Math.abs(destRes.onHandExp - 1.5) < 1e-6 && destRes.allInt && destRes.inputMode === 'decimal',
    'T7b Destruction 0.5 expired box -> onHand 1.5, integer rawLots, inputmode=' + destRes.inputMode);

  // Switch back to sale view before T6
  await page.click('.nova-tab[data-page="sale"]');
  await page.waitForSelector('#mainSearchInput', { timeout: 5000 });

  // T6: refillLastInvoice checks novaStock.available (stale product.stock=9, lots avail=0)
  const refillSetup = await page.evaluate(() => {
    const pOut = window.novaCatalogApi.addItem({ name: 'صنف رصيد وهمي تيست', barcode: '6229900005001', price: 25, pack: 'علبة' }).item;
    pOut.stock = 9;
    window.novaStock.addLot({ key: window.novaStock.keyOf(pOut), lot: 'LOT-OUT', expiry: '2029-01-31', qty: 1, cost: 15 });
    window.novaSales.add({
      id: 'S-OUT-1',
      number: 'S-OUT-1',
      at: new Date().toISOString(),
      payment: 'cash',
      status: 'final',
      subtotal: 25,
      discount: 0,
      vat: 0,
      total: 25,
      received: 25,
      change: 0,
      lines: [{ name: pOut.name, barcode: pOut.barcode, price: 25, qty: 1, unit: 'box', unitFactor: 1 }]
    });
    const cust = window.NOVA_DEMO.customers[0];
    cust.pastInvoices = [{ id: 'PAST-OUT-1', date: '2026-10-01', items: [{ productId: pOut.id, name: pOut.name, qty: 1 }] }];
    return { custName: cust.name, availNow: window.novaStock.available(pOut), prodName: pOut.name };
  });
  await page.evaluate(() => document.getElementById('searchModeTag')?.click());
  await page.fill('#mainSearchInput', refillSetup.custName);
  await page.waitForSelector('#suggestionsBox .suggestion-item', { timeout: 5000 });
  await page.locator('#suggestionsBox .suggestion-item').first().click();
  const refillRes = await page.evaluate(() => {
    const det = document.getElementById('custExtraDetails');
    if (det) det.open = true;
    document.getElementById('btnRefillLast')?.click();
    return {
      cartText: document.querySelector('#invoiceTableBody')?.innerText || '',
      toastText: document.querySelector('.toast, #toast')?.textContent || document.body.innerText
    };
  });
  ok(refillSetup.availNow === 0 && !refillRes.cartText.includes(refillSetup.prodName),
    'T6 refillLastInvoice respects novaStock.available === 0 instead of stale product.stock');

  // T8: Controlled drug return logged in register
  const t8 = await page.evaluate(() => {
    const ctrlProd = window.novaCatalogApi.addItem({ name: 'دواء جدول تيست', barcode: '6229900006001', price: 90, pack: '10 أقراص' }).item;
    window.novaControlled.setControlled(ctrlProd, true, 'اختبار');
    const ck = window.novaStock.keyOf(ctrlProd);
    window.novaStock.addLot({ key: ck, lot: 'LOT-CTRL-1', expiry: '2029-12-31', qty: 5, cost: 60 });
    const ctrlSale = {
      id: 'S-CTRL-1',
      number: 'S-CTRL-1',
      at: new Date().toISOString(),
      payment: 'cash',
      status: 'final',
      customer: 'أحمد حسن',
      subtotal: 180,
      discount: 0,
      vat: 0,
      total: 180,
      received: 180,
      change: 0,
      lines: [{ name: ctrlProd.name, barcode: ctrlProd.barcode, price: 90, qty: 2, unit: 'box', unitFactor: 1 }]
    };
    window.novaSales.add(ctrlSale);
    window.novaControlled.record([{
      saleId: ctrlSale.id,
      name: ctrlProd.name,
      barcode: ctrlProd.barcode,
      qty: 2,
      unit: 'علبة',
      patientName: 'أحمد حسن',
      nationalId: '29901011234567',
      doctor: 'د. محمد',
      rxRef: 'RX-999'
    }]);
    const retRes = window.novaSales.addReturn(ctrlSale, { 0: 1 }, 'مرتجع عميل اختبار');
    const log = JSON.parse(localStorage.getItem('nova-rx-controlled-log-v1') || '[]');
    const retEntry = log.find(e => e && e.kind === 'return' && e.saleId === ctrlSale.id);
    return {
      retOk: !!retRes?.ok,
      hasReturnEntry: !!retEntry,
      retQty: retEntry ? retEntry.qty : 0,
      copiedPatient: retEntry ? retEntry.patientName : '',
      copiedDoctor: retEntry ? retEntry.doctor : '',
      copiedRx: retEntry ? retEntry.rxRef : ''
    };
  });
  ok(t8.retOk && t8.hasReturnEntry && t8.retQty === -1 && t8.copiedPatient === 'أحمد حسن' && t8.copiedRx === 'RX-999',
    'T8 controlled drug addReturn logs negative entry with patient/Rx metadata (' + JSON.stringify(t8) + ')');

  // T9: Receiving warns on missing factory lot without blocking submit
  await page.evaluate(() => {
    window.__lastToastMsg = '';
    const origToast = window.novaToast;
    window.novaToast = function (m) {
      window.__lastToastMsg = String(m || '');
      if (typeof origToast === 'function') return origToast.apply(this, arguments);
    };
    window.novaReceiving.open();
  });
  await page.waitForFunction(() => !!document.querySelector('#rcvSup'), null, { timeout: 8000 });
  await page.evaluate(() => {
    const sup = document.querySelector('#rcvSup');
    if (sup && sup.options.length > 1) { sup.selectedIndex = 1; sup.dispatchEvent(new Event('change', { bubbles: true })); }
    const inv = document.querySelector('#rcvInv');
    if (inv) { inv.value = 'INV-NOLOT-1'; inv.dispatchEvent(new Event('input', { bubbles: true })); }
    const qIn = document.querySelector('.rcv-line [data-f="q"]');
    if (qIn) {
      qIn.value = 'دواء عشرين تيست';
      qIn.dispatchEvent(new Event('input', { bubbles: true }));
    }
  });
  await page.waitForSelector('.rcv-sug button[data-pick="0"]', { timeout: 5000 });
  await page.click('.rcv-sug button[data-pick="0"]');
  await page.fill('.rcv-line [data-f="qty"]', '2');
  await page.fill('.rcv-line [data-f="exp"]', '12/28');
  await page.fill('.rcv-line [data-f="cost"]', '14');
  // Deliberately leave lot empty!
  const warnText = await page.locator('#rcvSum .rcv-lot-warn').textContent();
  const okDisabled = await page.locator('#rcvOk').isDisabled();
  ok(/بدون تشغيلة مصنع/.test(warnText || '') && !okDisabled,
    'T9a Receiving warns "' + warnText + '" when factory lot empty without blocking #rcvOk');

  await page.evaluate(() => { window.confirm = () => true; });
  await page.click('#rcvOk');
  await page.waitForFunction(() => {
    const txt = (window.__lastToastMsg || '') + ' ' + (document.querySelector('#rcvMsg')?.textContent || '');
    return /بدون رقم تشغيلة مصنع/.test(txt);
  }, null, { timeout: 5000 });
  const t9SavedMsg = await page.evaluate(() => window.__lastToastMsg || document.querySelector('#rcvMsg')?.textContent || '');
  ok(/بدون رقم تشغيلة مصنع/.test(t9SavedMsg), 'T9b Receiving post-save notification includes empty-lot warning (' + t9SavedMsg + ')');

  ok(pageErrs.length === 0, 'Zero uncaught pageerrors (found ' + pageErrs.length + ': ' + pageErrs.join('; ') + ')');
  await ctx.close();
} finally {
  await browser.close();
  server.close();
}

console.log(fail ? `FAILED (${fail})` : 'ALL BATCH 6C CHECKS PASS');
process.exit(fail ? 1 : 0);
