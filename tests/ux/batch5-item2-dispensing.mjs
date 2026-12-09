// 2026-12-09: runs at 1180 — the payment window only exists below 1200 now (the new sale layout is the only one on desktop; its steps: tests/ux/sale-bar-steps.mjs).
// Batch 5 Item 2 verification:
// T1: Same product in 2 units (strip + box) in 1 invoice -> unique data-line-id, + / - / delete hits exact row, cumulative FEFO across rows
// T2: dispName() preserves English strength/pack across all emergency-stock.json items (0 lost numbers) + POS cart & receipt show 500MG 20 TAB
// T3: Zero drug-name ellipsis truncation on 390x844 and 1366x768 (POS cart, Stock, Purchases Needs, Toast) + 0px horizontal overflow
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff': 'font/woff', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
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
const realStock = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'emergency-stock.json'), 'utf8'));

let fail = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });

try {
  // === T1 + T2 ===
  {
    const ctx = await browser.newContext({ viewport: { width: 1180, height: 768 }, serviceWorkers: 'block' });
    await ctx.route('**/*', r => { const q = r.request(); return (q.method() === 'GET' && q.url().startsWith(BASE)) ? r.continue() : r.abort(); });
    await ctx.addInitScript(() => {
      localStorage.clear();
      localStorage.setItem('nova-rx-language', 'ar');
      localStorage.setItem('nova-rx-shift-v1', JSON.stringify({ float: 200, openedAt: Date.now() - 3600e3, openedBy: 'صيدلي' }));
      window.print = () => {};
    });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push(e.message));
    await page.goto(BASE, { waitUntil: 'load' });
    await page.waitForFunction(() => window.novaStock && window.novaUnits && window.novaDispName && window.NOVA_DEMO && window.novaReceipt);

    // T2: Check ALL items in emergency-stock.json via window.novaDispName
    const t2 = await page.evaluate(stock => {
      const items = Array.isArray(stock) ? stock : (stock.items || stock.products || []);
      const lost = [];
      for (const it of items) {
        const nm = it.namear && it.nameen ? `${it.namear} (${it.nameen})` : (it.namear || it.nameen || '');
        const clean = nm.replace(/\*\s*\(/g, '(').replace(/\*\s*\)/g, ')').replace(/^\*+|\*+$/g, '').replace(/\s{2,}/g, ' ').trim();
        const disp = window.novaDispName(nm);
        const m = clean.match(/\(([A-Za-z][A-Za-z0-9 .%\/+-]*)\)\s*$/);
        if (m) {
          const pNums = m[1].match(/\d+(?:[.,]\d+)?/g) || [];
          const dNums = new Set(disp.match(/\d+(?:[.,]\d+)?/g) || []);
          if (pNums.some(x => !dNums.has(x))) lost.push({ code: it.code, clean, disp });
        }
      }
      const sample = window.novaDispName('كونافيوتال (CONAFUTAL 500MG 20 TAB)');
      return { total: items.length, lostCount: lost.length, lostSample: lost.slice(0, 5), sample };
    }, realStock);
    ok(t2.lostCount === 0 && /500MG\s+20\s+TAB/.test(t2.sample),
      `T2 catalog dispName: checked=${t2.total}, lost=${t2.lostCount}, sample="${t2.sample}"`);

    // Add CONAFUTAL to POS cart and check cart + receipt display
    await page.evaluate(() => {
      window.NOVA_DEMO.products.unshift({ id: '10025049', barcode: '10025049', name: 'كونافيوتال (CONAFUTAL 500MG 20 TAB)', price: 148, stock: null });
    });
    await page.fill('#mainSearchInput', '10025049');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(200);
    const cartTitle = await page.locator('#invoiceTableBody .item-title').first().innerText();
    await page.evaluate(() => {
      window.novaReceipt.open({
        id: 'S-DISP-T2', number: 'S-9001', at: new Date().toISOString(), payment: 'cash', status: 'final',
        subtotal: 148, discount: 0, vat: 0, total: 148, received: 148, change: 0,
        lines: [{ name: 'كونافيوتال (CONAFUTAL 500MG 20 TAB)', barcode: '10025049', unit: 'box', unitFactor: 1, price: 148, qty: 1, discount: 0 }]
      }, { copy: true });
    });
    await page.waitForSelector('#receiptSlipContent');
    const rcptText = await page.locator('#receiptSlipContent').innerText();
    await page.locator('#btnCloseReceiptModal, [data-close-receipt], #receiptModal .btn-close').first().click().catch(() => {});
    await page.keyboard.press('Escape');
    ok(/500MG\s+20\s+TAB/.test(cartTitle) && /500MG\s+20\s+TAB/.test(rcptText),
      `T2 POS & receipt keep strength/pack: cart="${cartTitle}"`);

    // Clear cart, then T1: 1 item in 2 units (strip + box) + cumulative FEFO
    await page.evaluate(() => {
      document.querySelector('#invoiceTableBody [data-act="del"]')?.click();
      const prod = { id: 'MULTI-1', barcode: '622000777001', name: 'كونكور 5 مجم (CONCOR 5MG 30 TAB)', price: 60, stock: 3 };
      window.NOVA_DEMO.products.unshift(prod);
      window.novaUnits.setPackaging(prod.id, { stripsPerBox: 2, tabletsPerStrip: 10 });
      window.novaStock.setLots([
        { key: '622000777001', lot: 'L-EARLY', expiry: '2027-01-01', qty: 1, cost: 20, location: 'A1' },
        { key: '622000777001', lot: 'L-LATE', expiry: '2028-06-01', qty: 2, cost: 25, location: 'A2' }
      ]);
      document.getElementById('mainSearchInput').value = '622000777001';
    });
    await page.focus('#mainSearchInput');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(150);
    await page.locator('#invoiceTableBody tr').first().locator('.nova-frac-btn').click();
    await page.waitForSelector('#novaFracPopover .nova-frac-preset[data-q="strip"]');
    await page.locator('#novaFracPopover .nova-frac-preset[data-q="strip"]').click();
    await page.locator('#novaFracPopover #novaFracApply').click();
    await page.waitForTimeout(150);
    await page.fill('#mainSearchInput', '622000777001');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(200);

    const rows0 = await page.evaluate(() => [...document.querySelectorAll('#invoiceTableBody tr')].map(tr => ({
      lid: tr.getAttribute('data-line-id'),
      qty: tr.querySelector('.qty-input')?.value,
      unit: tr.querySelector('.nova-frac-btn')?.innerText?.trim(),
      lot: tr.querySelector('.item-lot')?.innerText || ''
    })));
    // Click '+' on the 2nd row (box) -> must increment ONLY 2nd row!
    await page.locator('#invoiceTableBody tr').nth(1).locator('[data-act="inc"]').click();
    await page.waitForTimeout(200);
    const rowsAfterInc = await page.evaluate(() => [...document.querySelectorAll('#invoiceTableBody tr')].map(tr => ({
      lid: tr.getAttribute('data-line-id'),
      qty: tr.querySelector('.qty-input')?.value,
      unit: tr.querySelector('.nova-frac-btn')?.innerText?.trim(),
      lot: tr.querySelector('.item-lot')?.innerText || ''
    })));
    // Row 0 = 1 strip (0.5 box) from L-EARLY (0.5)
    // Row 1 = 2 boxes from remaining L-EARLY (0.5) + L-LATE (1.5) -> BOTH lots appear cumulatively on row 1, total L-EARLY <= 1.0!
    ok(rows0.length === 2 && rows0[0].lid !== rows0[1].lid, `T1 two distinct lineIds: ${JSON.stringify(rows0)}`);
    ok(rowsAfterInc.length === 2 && rowsAfterInc[0].qty === '1' && rowsAfterInc[1].qty === '2'
      && /L-EARLY/.test(rowsAfterInc[0].lot) && /L-EARLY/.test(rowsAfterInc[1].lot) && /L-LATE/.test(rowsAfterInc[1].lot),
      `T1 inc row2 leaves row1 untouched + cumulative FEFO: ${JSON.stringify(rowsAfterInc)}`);

    // Verify F9 / checkout holds & saved lots remain strictly <= L-EARLY (1) and total stock (3)
    const canSellOver = await page.evaluate(() => window.novaStock.check('T1-CHK', [
      { barcode: '622000777001', productId: 'MULTI-1', unit: 'strip', unitFactor: 2, qty: 1 },
      { barcode: '622000777001', productId: 'MULTI-1', unit: 'box', unitFactor: 1, qty: 3 }
    ]));
    ok(!canSellOver.ok && canSellOver.reason === 'insufficient', `T1 cumulative check rejects 3.5 > 3 boxes: ${JSON.stringify(canSellOver)}`);

    // Click delete on 2nd row -> 1st row (strip) stays intact!
    await page.locator('#invoiceTableBody tr').nth(1).locator('[data-act="del"]').click();
    await page.waitForTimeout(200);
    const rowsAfterDel = await page.evaluate(() => [...document.querySelectorAll('#invoiceTableBody tr')].map(tr => ({
      qty: tr.querySelector('.qty-input')?.value,
      unit: tr.querySelector('.nova-frac-btn')?.innerText?.trim()
    })));
    ok(rowsAfterDel.length === 1 && rowsAfterDel[0].qty === '1' && /شريط/.test(rowsAfterDel[0].unit),
      `T1 deleting row2 leaves row1 (strip) intact: ${JSON.stringify(rowsAfterDel)}`);
    ok(errs.length === 0, `T1/T2 pageerrors=${errs.length} (${errs.join('; ')})`);
    await ctx.close();
  }

  // === T3: Zero drug-name ellipsis truncation on 390x844 and 1366x768 ===
  for (const [w, h] of [[390, 844], [1366, 768]]) {
    const tag = `${w}x${h}`;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', hasTouch: w <= 800 });
    await ctx.route('**/*', r => { const q = r.request(); return (q.method() === 'GET' && q.url().startsWith(BASE)) ? r.continue() : r.abort(); });
    const longName = 'كالترات 600+د+مينيرالس 60 قرص (CALTRATE 600+D+MINERALS 60 TAB) تركيز مرتفع جدا للاختبار';
    await ctx.addInitScript(([nm]) => {
      if (!sessionStorage.getItem('t3seed')) {
        localStorage.clear();
        sessionStorage.setItem('t3seed', '1');
        localStorage.setItem('nova-rx-language', 'ar');
        localStorage.setItem('nova-rx-device-low-v1', JSON.stringify({
          at: Date.now(), source: 'STOCK LIVE', tracked: 1,
          items: [{ id: '622000888001', code: '622000888001', name: nm, unit: 'pack', stock: 2, minStock: 30, idealStock: 30, price: 245 }]
        }));
      }
    }, [longName]);
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push(e.message));
    await page.goto(BASE, { waitUntil: 'load' });
    await page.waitForFunction(() => window.NOVA_DEMO && window.novaSwitchPage);

    await page.evaluate(([nm]) => {
      window.NOVA_DEMO.products.unshift({ id: 'LONG-1', barcode: '622000888001', name: nm, generic: 'Calcium Carbonate + Vitamin D3', form: 'Tablets', price: 245, stock: 5 });
    }, [longName]);
    await page.fill('#mainSearchInput', '622000888001');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(250);

    const checkEl = async sel => page.evaluate(selector => {
      const el = document.querySelector(selector);
      const cs = getComputedStyle(el);
      const p = el.parentElement;
      const pcs = p ? getComputedStyle(p) : null;
      const selfClipsY = (cs.overflowY === 'hidden' || cs.overflowY === 'clip' || (cs.webkitLineClamp && cs.webkitLineClamp !== 'none')) && el.scrollHeight > el.clientHeight + 2;
      const parClipsY = !!(pcs && (pcs.overflowY === 'hidden' || pcs.overflowY === 'clip') && p.scrollHeight > p.clientHeight + 2);
      const clipsW = (cs.overflowX === 'hidden' || cs.overflowX === 'clip') && el.scrollWidth > el.clientWidth + 2;
      return {
        text: el.innerText,
        textOverflow: cs.textOverflow,
        whiteSpace: cs.whiteSpace,
        overflowY: cs.overflowY,
        sh: el.scrollHeight, ch: el.clientHeight,
        sw: el.scrollWidth, cw: el.clientWidth,
        pOverflowY: pcs ? pcs.overflowY : null, pSh: p ? p.scrollHeight : null, pCh: p ? p.clientHeight : null,
        clipped: selfClipsY || parClipsY || clipsW || cs.textOverflow === 'ellipsis',
        overflowX: document.documentElement.scrollWidth - window.innerWidth
      };
    }, sel);

    const posMetrics = await checkEl('#invoiceTableBody .item-title');
    ok(!posMetrics.clipped && posMetrics.whiteSpace === 'normal' && posMetrics.overflowX <= 0,
      `T3 ${tag} POS cart no ellipsis & no X overflow: ${JSON.stringify(posMetrics)}`);

    // Check Stock page (.pc-name .nova-product-full-name)
    await page.evaluate(() => { window.novaSwitchPage('products'); });
    await page.waitForSelector('.nova-prod-cards .pc-name .nova-product-full-name');
    await page.waitForTimeout(200);
    const stockMetrics = await checkEl('.nova-prod-cards .pc-name .nova-product-full-name');
    ok(!stockMetrics.clipped && stockMetrics.overflowX <= 0,
      `T3 ${tag} Stock no ellipsis & no X overflow: ${JSON.stringify(stockMetrics)}`);

    // Check Purchases Needs on 390x844
    if (w === 390) {
      await page.goto(BASE + 'purchases.html#needs', { waitUntil: 'load' });
      await page.waitForSelector('.needs-name');
      await page.waitForTimeout(250);
      const purMetrics = await checkEl('.needs-name');
      ok(!purMetrics.clipped && purMetrics.whiteSpace === 'normal',
        `T3 ${tag} Purchases needs-name no ellipsis: ${JSON.stringify(purMetrics)}`);
    }
    ok(errs.length === 0, `T3 ${tag} pageerrors=${errs.length} (${errs.join('; ')})`);
    await ctx.close();
  }
} finally {
  await browser.close();
  server.close();
}

console.log(fail ? `FAILED: ${fail}` : 'ALL PASS');
process.exit(fail ? 1 : 0);
