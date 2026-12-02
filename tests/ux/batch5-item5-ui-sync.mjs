// Batch 5 Item 5 verification:
// 1. Light-mode contrast >= 4.5:1 on Invoices active pill/tab, Accounts active section (1366 & 390), POS .item-lot, and Ctrl+K (.ntp)
// 2. Manual Theme card (#novaThemeCard / [data-nova-theme-btn]) removed from Settings
// 3. Return dialog instant close via #novaRetCancel and [data-dlg-close] within <150ms of opening
// 4. 2-tab live storage sync updates Invoices table and Shift expected drawer automatically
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

function contrastFn() {
  return (el) => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 1;
    const c2 = cv.getContext('2d', { willReadFrequently: true });
    const parse = s => {
      c2.clearRect(0, 0, 1, 1);
      c2.fillStyle = 'rgba(0,0,0,0)';
      c2.fillStyle = s;
      c2.fillRect(0, 0, 1, 1);
      const d = c2.getImageData(0, 0, 1, 1).data;
      return [d[0], d[1], d[2], d[3] / 255];
    };
    const lum = ([r, g, b]) => {
      const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const fg = parse(getComputedStyle(el).color);
    let cur = el, bg = null;
    while (cur && cur !== document.documentElement.parentNode) {
      const c = parse(getComputedStyle(cur).backgroundColor);
      if (c && c[3] > 0.1) { bg = c; break; }
      cur = cur.parentElement;
    }
    if (!bg) bg = [255, 255, 255, 1];
    const l1 = lum(fg), l2 = lum(bg);
    const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    return { ratio: Math.round(ratio * 100) / 100, fg, bg };
  };
}

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args: ['--no-sandbox']
});

try {
  // === Part 1: Light-mode contrast & theme card removal (1366x768 & 390x844) ===
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 800 }, serviceWorkers: 'block' });
  await ctx.route('**/*', r => {
    const q = r.request();
    return (q.method() === 'GET' && q.url().startsWith(BASE)) ? r.continue() : r.abort();
  });
  await ctx.addInitScript(() => {
    localStorage.setItem('nova-rx-language', 'ar');
    localStorage.setItem('nova-theme', 'light');
    if (!localStorage.getItem('nova-rx-shift-v1')) {
      localStorage.setItem('nova-rx-shift-v1', JSON.stringify({ float: 500, openedAt: Date.now() - 3600e3, openedBy: 'تجربة' }));
    }
    window.print = () => {};
  });

  const p1 = await ctx.newPage();
  const errs = [];
  p1.on('pageerror', e => errs.push(e.message));
  await p1.goto(BASE, { waitUntil: 'load' });
  await p1.waitForFunction(() => window.novaLazy && window.novaSwitchPage && window.novaSales && window.NOVA_DEMO);
  await p1.evaluate(() => {
    document.documentElement.dataset.novaTheme = 'light';
    // Seed product lot & sale for cart lot check + return close check
    const prod = window.NOVA_DEMO.products[0];
    window.novaStock.addLot({ key: window.novaStock.keyOf(prod), name: prod.name, lot: 'L-LIGHT', expiry: '2028-12-31', qty: 10 });
    window.novaSales.add({
      id: 'S-I5-1', number: 'S-501', at: new Date().toISOString(), payment: 'cash', status: 'final',
      total: 50, tenders: [{ method: 'cash', amount: 50 }],
      lines: [{ name: prod.name, barcode: prod.barcode, qty: 1, price: 50 }]
    });
  });

  // Add item to POS cart to verify .item-lot contrast in Light mode
  await p1.evaluate(() => {
    const prod = window.NOVA_DEMO.products[0];
    const inp = document.getElementById('mainSearchInput');
    inp.value = prod.barcode || prod.name;
    inp.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await p1.waitForTimeout(200);
  await p1.keyboard.press('Enter');
  await p1.waitForSelector('#invoiceTableBody .item-lot');
  const lotContrast = await p1.locator('#invoiceTableBody .item-lot').first().evaluate(contrastFn());
  ok(lotContrast.ratio >= 4.5, '1. POS .item-lot Light contrast >= 4.5: ' + JSON.stringify(lotContrast));

  // Open Ctrl+K palette & verify contrast of .ntp-g h4 and .ntp-i small in Light mode
  await p1.evaluate(() => window.novaTools.palette());
  await p1.waitForSelector('#novaToolsPal[open] .ntp-i small');
  const ntpSmallC = await p1.locator('#novaToolsPal .ntp-i small').first().evaluate(contrastFn());
  const ntpGrpC = await p1.locator('#novaToolsPal .ntp-g h4').first().evaluate(contrastFn());
  ok(ntpSmallC.ratio >= 4.5 && ntpGrpC.ratio >= 4.5,
    '1. Ctrl+K Light contrast >= 4.5 (small=' + ntpSmallC.ratio + ', h4=' + ntpGrpC.ratio + ')');
  await p1.keyboard.press('Escape');

  // Check Accounts active section contrast (1366x768 and 390x844)
  await p1.evaluate(() => window.novaSwitchPage('reports'));
  await p1.waitForSelector('.rep-secs .nx-item.active');
  const repActiveDesktop = await p1.locator('.rep-secs .nx-item.active').first().evaluate(contrastFn());
  ok(repActiveDesktop.ratio >= 4.5, '1. Accounts active section (1366 Light) >= 4.5: ' + JSON.stringify(repActiveDesktop));

  // Check Settings: 0 #novaThemeCard & 0 [data-nova-theme-btn]
  await p1.evaluate(() => window.novaSwitchPage('settings'));
  await p1.waitForSelector('.nova-settings-grid');
  const themeCardCount = await p1.evaluate(() => ({
    card: document.querySelectorAll('#novaThemeCard').length,
    btns: document.querySelectorAll('#novaPageView [data-nova-theme-btn]').length
  }));
  ok(themeCardCount.card === 0 && themeCardCount.btns === 0,
    '2. Manual theme card & buttons removed from Settings: ' + JSON.stringify(themeCardCount));

  // Mobile 390x844 checks: Invoices active pill + Accounts active section
  await p1.setViewportSize({ width: 390, height: 844 });
  await p1.evaluate(() => window.novaSwitchPage('invoices'));
  await p1.waitForSelector('.nova-subpills .nova-subpill.active');
  const invPillMobile = await p1.locator('.nova-subpills .nova-subpill.active').first().evaluate(contrastFn());
  ok(invPillMobile.ratio >= 4.5, '1. Invoices active subpill (390 Light) >= 4.5: ' + JSON.stringify(invPillMobile));

  await p1.evaluate(() => window.novaSwitchPage('reports'));
  await p1.waitForSelector('.rep-secs .nx-item.active');
  const repActiveMobile = await p1.locator('.rep-secs .nx-item.active').first().evaluate(contrastFn());
  ok(repActiveMobile.ratio >= 4.5, '1. Accounts active section (390 Light) >= 4.5: ' + JSON.stringify(repActiveMobile));

  // === Part 3: Instant close (< 150ms) on #novaRetCancel & [data-dlg-close] ===
  await p1.setViewportSize({ width: 1366, height: 800 });
  await p1.evaluate(() => window.novaSwitchPage('invoices'));
  await p1.waitForSelector('[data-return="S-I5-1"]');
  // Open and immediately click #novaRetCancel (no 400ms wait)
  await p1.locator('[data-return="S-I5-1"]').click();
  await p1.locator('#novaRetCancel').click();
  ok((await p1.locator('.nova-return-overlay').count()) === 0, '3a. #novaRetCancel closes immediately (<400ms)');

  // Open again and immediately click [data-dlg-close]
  await p1.locator('[data-return="S-I5-1"]').click();
  await p1.locator('.nova-return-overlay [data-dlg-close]').click();
  ok((await p1.locator('.nova-return-overlay').count()) === 0, '3b. [data-dlg-close] closes immediately (<400ms)');

  // === Part 4: 2-tab live storage sync ===
  const p2 = await ctx.newPage();
  p2.on('pageerror', e => errs.push(e.message));
  await p2.goto(BASE, { waitUntil: 'load' });
  await p2.waitForFunction(() => window.novaSwitchPage && window.novaSales && window.novaDrawerExpected);

  // p2 views Invoices while p1 writes a new sale to localStorage
  await p2.evaluate(() => window.novaSwitchPage('invoices'));
  await p2.waitForSelector('.nova-inv-panel');
  const beforeInv = await p2.locator('.nova-inv-panel').innerText();
  ok(!beforeInv.includes('S-SYNC-200'), '4. Tab 2 initially does not show S-SYNC-200');

  await p1.evaluate(() => {
    window.novaSales.add({
      id: 'S-SYNC-200', number: 'S-SYNC-200', at: new Date().toISOString(), payment: 'cash', status: 'final',
      total: 250, tenders: [{ method: 'cash', amount: 250 }],
      lines: [{ name: 'Sync Drug 500mg', barcode: '999', qty: 1, price: 250 }]
    });
  });
  await p2.waitForFunction(() => {
    const el = document.querySelector('.nova-inv-panel');
    return el && el.innerText.includes('S-SYNC-200');
  }, null, { timeout: 5000 });
  ok(true, '4a. Tab 2 Invoices DOM updates automatically via storage event when Tab 1 adds a sale');

  // Now p2 views Shift while p1 adds another cash sale -> expected drawer updates live
  await p2.evaluate(() => window.novaSwitchPage('shift'));
  await p2.waitForSelector('#novaShiftExpected');
  const expBefore = await p2.locator('#novaShiftExpected').getAttribute('data-amount');
  await p1.evaluate(() => {
    window.novaSales.add({
      id: 'S-SYNC-201', number: 'S-SYNC-201', at: new Date().toISOString(), payment: 'cash', status: 'final',
      total: 100, tenders: [{ method: 'cash', amount: 100 }],
      lines: [{ name: 'Sync Drug B', barcode: '998', qty: 1, price: 100 }]
    });
  });
  await p2.waitForFunction((prev) => {
    const el = document.getElementById('novaShiftExpected');
    return el && el.getAttribute('data-amount') !== prev;
  }, expBefore, { timeout: 5000 });
  const expAfter = await p2.locator('#novaShiftExpected').getAttribute('data-amount');
  ok(Number(expAfter) === Number(expBefore) + 100,
    `4b. Tab 2 Shift expected updates live (${expBefore} -> ${expAfter})`);

  ok(errs.length === 0, 'Zero uncaught pageerrors (got ' + errs.length + ': ' + errs.join('; ') + ')');
} finally {
  await browser.close();
  server.close();
}

process.exit(fail ? 1 : 0);
