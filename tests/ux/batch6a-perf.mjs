// Batch 6A verification:
// 1. O(1) isCancelled, novaStock.sold, findExactBarcodeProduct, idle search warmup on 4,378 catalog items
// 2. Incremental #novaFilter search in products preserves exact DOM element, focus, cursor & renders fast without rebuilding header
// 3. 140-ui-language MutationObserver avoids full-body TreeWalker storms (<=2 TreeWalker calls on batch row updates) & still toggles ar<->en
// 4. Empty-invoices / demo-mode sale no longer shows contradictory "لسه مفيش فواتير" + "STOCK LIVE"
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
const snapshot = fs.readFileSync(path.join(ROOT, 'data', 'emergency-stock.json'), 'utf8');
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

// Check literal NUL bytes count in 120-pos-core.js
const posSrc = fs.readFileSync(path.join(ROOT, 'app', '120-pos-core.js'), 'utf8');
ok((posSrc.match(/\0/g) || []).length === 3, '1. app/120-pos-core.js preserves exact 3 literal NUL bytes');

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args: ['--no-sandbox']
});

try {
  // === Context A: STOCK LIVE (4,378 items) ===
  {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 800 }, serviceWorkers: 'block' });
    await ctx.route('**/*', r => {
      const q = r.request();
      return (q.method() === 'GET' && q.url().startsWith(BASE)) ? r.continue() : r.abort();
    });
    await ctx.route('**/emergency/stock.json', r => r.fulfill({ status: 200, contentType: 'application/json', body: snapshot }));
    await ctx.addInitScript(() => {
      localStorage.setItem('nova-rx-language', 'ar');
      window.__twCalls = [];
      const origTW = Document.prototype.createTreeWalker;
      Document.prototype.createTreeWalker = function (root) {
        window.__twCalls.push(root === document.body ? 'body' : ((root && (root.id || root.className || root.tagName)) || 'node'));
        return origTW.apply(this, arguments);
      };
      window.NOVA_STOCK_PROBE = true;
    });

    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push(e.message));
    await page.goto(BASE, { waitUntil: 'load' });
    await page.waitForFunction(() => window.novaCatalog && window.novaCatalog.source === 'STOCK LIVE' && window.novaSales && window.novaStock);
    // Allow idle search index warmup to settle
    await page.waitForTimeout(550);

    // 1. O(1) barcode/sales/stock correctness & fast first search (no 298ms index build stall during keystroke)
    const o1 = await page.evaluate(() => {
      const p0 = window.NOVA_DEMO.products[0];
      const t0 = performance.now();
      const hits = window.novaSearch.search('panadol', 10);
      const tSearch = performance.now() - t0;
      window.novaStock.addLot({ key: window.novaStock.keyOf(p0), lot: 'L6A', expiry: '2028-12-31', qty: 5 });
      window.novaSales.add({
        id: 'S-6A-1', number: 'S-6A-1', at: new Date().toISOString(), payment: 'cash', status: 'final',
        total: 100, tenders: [{ method: 'cash', amount: 100 }],
        lines: [{ name: p0.name, barcode: p0.barcode, qty: 2, price: 50 }]
      });
      window.novaSales.cancelSale(window.novaSales.list().find(x => x.id === 'S-6A-1'), {
        reason: 'test cancel', by: 'المالك', approvedBy: 'المدير', role: 'owner'
      });
      return {
        tSearch: Math.round(tSearch * 10) / 10,
        hitsLen: hits.length,
        cancelled: window.novaSales.isCancelled('S-6A-1'),
        availAfterCancel: window.novaStock.available(window.novaStock.keyOf(p0)),
        barcodeMatch: !!(p0.barcode && window.novaSearch.search(p0.barcode, 1).length)
      };
    });
    ok(o1.hitsLen > 0 && o1.tSearch < 60, `1. Warmed search index queries 4,378 items fast (${o1.tSearch}ms, ${o1.hitsLen} hits)`);
    ok(o1.cancelled === true && o1.availAfterCancel === 5 && o1.barcodeMatch, '1. O(1) isCancelled & stock available after cancel correct: ' + JSON.stringify(o1));

    // 2. Open Products & verify incremental search keeps #novaFilter DOM identity & mid-cursor position
    await page.evaluate(() => window.novaSwitchPage('products'));
    await page.waitForSelector('#novaFilter');
    await page.waitForTimeout(250);

    const inc = await page.evaluate(() => {
      window.__twCalls.length = 0;
      const el = document.getElementById('novaFilter');
      window.__filterRef = el;
      el.focus();
      el.value = 'pana';
      el.setSelectionRange(2, 2);
      const t0 = performance.now();
      el.dispatchEvent(new Event('input', { bubbles: true }));
      const syncMs = performance.now() - t0;
      return {
        sameNode: document.getElementById('novaFilter') === window.__filterRef,
        selStart: el.selectionStart,
        selEnd: el.selectionEnd,
        syncMs: Math.round(syncMs * 10) / 10,
        rowCount: document.querySelectorAll('#novaRows tr').length,
        allChip: document.querySelector('[data-chip-count="all"]')?.textContent
      };
    });
    await page.waitForTimeout(150);
    const twAfterSearch = await page.evaluate(() => window.__twCalls.slice());
    ok(inc.sameNode && inc.selStart === 2 && inc.selEnd === 2, '2. Incremental search preserves #novaFilter element & cursor mid-string: ' + JSON.stringify(inc));
    ok(inc.syncMs < 150 && inc.rowCount > 0 && Number(inc.allChip.replace(/,/g, '')) < 500, '2. Fast incremental filter updates rows & chips: ' + JSON.stringify(inc));
    ok(twAfterSearch.length <= 8 && !twAfterSearch.includes('body'), '3. Zero full-body TreeWalker scans during Stock search: ' + JSON.stringify(twAfterSearch));

    // 3b. Simulate heavy tbody mutation & verify 0 TreeWalker scans, plus language toggle ar<->en works
    await page.evaluate(() => {
      window.__twCalls.length = 0;
      const tb = document.getElementById('novaRows');
      for (let i = 0; i < 40; i++) {
        const tr = document.createElement('tr');
        tr.innerHTML = '<td>صنف ' + i + '</td><td>100</td>';
        tb.appendChild(tr);
      }
    });
    await page.waitForTimeout(80);
    const twOnRows = await page.evaluate(() => window.__twCalls.slice());
    ok(twOnRows.length === 0, '3. 40 tbody row inserts trigger 0 TreeWalker calls: ' + JSON.stringify(twOnRows));

    // Toggle EN -> AR
    await page.evaluate(() => {
      localStorage.setItem('nova-rx-language', 'en');
      document.querySelector('.nova-tab[data-page="settings"]').click();
    });
    await page.waitForSelector('.nova-lang-btn[data-lang="en"]');
    await page.click('.nova-lang-btn[data-lang="en"]');
    await page.waitForTimeout(100);
    const langEn = await page.evaluate(() => ({ lang: document.documentElement.lang, tab0: document.querySelector('.nova-tab[data-page="sale"]')?.textContent.trim() }));
    await page.click('.nova-lang-btn[data-lang="ar"]');
    await page.waitForTimeout(100);
    const langAr = await page.evaluate(() => ({ lang: document.documentElement.lang, tab0: document.querySelector('.nova-tab[data-page="sale"]')?.textContent.trim() }));
    ok(langEn.lang === 'en' && langEn.tab0 === 'Sales' && langAr.lang === 'ar' && langAr.tab0 === 'البيع',
      '3. ar<->en switching still translates UI labels cleanly: ' + JSON.stringify({ langEn, langAr }));

    ok(errs.length === 0, 'Zero pageerrors in Context A: ' + errs.join('; '));
    await ctx.close();
  }

  // === Context B: Demo-mode sale + Invoices copy (no "لسه مفيش فواتير" / no "STOCK LIVE") ===
  {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 800 }, serviceWorkers: 'block' });
    await ctx.route('**/*', r => {
      const q = r.request();
      return (q.method() === 'GET' && q.url().startsWith(BASE) && !/emergency\/stock\.json/.test(q.url())) ? r.continue() : r.abort();
    });
    await ctx.addInitScript(() => {
      localStorage.setItem('nova-rx-language', 'ar');
    });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push(e.message));
    await page.goto(BASE, { waitUntil: 'load' });
    await page.waitForFunction(() => window.novaSales && window.novaSwitchPage);
    await page.evaluate(() => {
      window.novaSales.add({
        id: 'S-DEMO-1', number: 'S-000001', at: new Date().toISOString(), payment: 'cash', status: 'final',
        total: 12, source: 'DEMO', tenders: [{ method: 'cash', amount: 12 }],
        lines: [{ name: 'Demo Drug', barcode: 'D1', qty: 1, price: 12 }]
      });
      window.novaSwitchPage('invoices');
    });
    await page.waitForSelector('.nova-demo-wm[open]');
    const invText = await page.locator('#novaPageView').innerText();
    ok(!invText.includes('لسه مفيش فواتير') && !invText.includes('STOCK LIVE') && invText.includes('S-000001'),
      '4. Invoices after demo sale omits contradictory "لسه مفيش فواتير" & "STOCK LIVE", displays S-000001');
    ok(errs.length === 0, 'Zero pageerrors in Context B: ' + errs.join('; '));
    await ctx.close();
  }
} finally {
  await browser.close();
  server.close();
}

process.exit(fail ? 1 : 0);
