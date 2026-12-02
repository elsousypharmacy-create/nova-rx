// Batch 6B verification:
// 1. /purchases topbar/copy/emoji cleanup, hide all-'—' rate & supplier columns, green --ux-go primary CTAs, no drug ellipsis on 390px
// 2. Settings: <=1 visible green .btn-primary per section, no duplicate section heading in single-section mode, Setup copy & calm local sync, 80/58 numerals
// 3. Accounts: #novaKpiPeriod & #novaRepMoney borderless/transparent (no cards-inside-cards), مبيعات نقدي
// 4. Invoices & Customers: البيع tab not active/subactive
// 5. Stock & CSV Import: إجمالي العلب, خلصانين chip, Arabic CSV placeholder & header-row error guidance
// 6. 0 pageerrors across 1366x768 & 390x844 (light & dark)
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
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json'
};
const snapshot = fs.readFileSync(path.join(ROOT, 'data', 'emergency-stock.json'), 'utf8');
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p === '/') p = '/index.html';
  else if (p === '/purchases') p = '/purchases.html';
  const f = path.resolve(ROOT, '.' + p);
  if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(f).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}/`;

let fail = 0;
const ok = (c, m, d = '') => { console.log((c ? 'PASS ' : 'FAIL ') + m + (d ? ' -> ' + d : '')); if (!c) fail++; };

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args: ['--no-sandbox']
});

try {
  // === Part A: /purchases desktop & phone ===
  for (const vp of [{ name: 'desktop', w: 1366, h: 768, theme: 'light' }, { name: 'phone', w: 390, h: 844, theme: 'dark' }]) {
    const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, locale: 'ar-EG', serviceWorkers: 'block' });
    await ctx.route('**/*', r => {
      const q = r.request();
      return (q.method() === 'GET' && q.url().startsWith(BASE)) ? r.continue() : r.abort();
    });
    await ctx.addInitScript((theme) => {
      localStorage.setItem('nova-rx-language', 'ar');
      localStorage.setItem('nova-theme', theme);
      localStorage.setItem('nova-rx-device-low-v1', JSON.stringify({
        at: Date.now(),
        tracked: 2,
        items: [
          { id: '1', code: '6221007001122', name: 'كالترات 600+د+مينيرالس 60 قرص', stock: 0, minStock: 30, idealStock: 30, price: 120 },
          { id: '2', code: '6221007002244', name: 'أوجمنتين 1 جم 14 قرص', stock: 12, minStock: 30, idealStock: 30, price: 125 }
        ]
      }));
    }, vp.theme);
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push(String(e.message || e)));
    await page.goto(BASE + 'purchases?standalone=1', { waitUntil: 'load' });
    await page.waitForSelector('#rows tr.needs-row', { timeout: 15000 });
    await page.waitForTimeout(250);

    const purRes = await page.evaluate(() => {
      const topNav = document.querySelector('.nova-topbar nav');
      const topText = topNav ? topNav.textContent : '';
      const waLink = document.querySelector('.nova-topbar a[href="/#wa"]');
      const panelText = (document.getElementById('panelNeeds') || {}).innerText || '';
      const lockBody = (document.querySelector('#needsLockWrap .unlock-body') || {}).textContent || '';
      const emojiRe = /[\u{1F300}-\u{1FAFF}]/u;
      const rateTh = document.querySelector('.needs-table th:nth-child(4)');
      const supTh = document.querySelector('.needs-table th:nth-child(5)');
      const prepBtn = document.getElementById(window.innerWidth >= 768 ? 'prepareOrderBtn' : 'phonePrepareOrderBtn');
      const prepBg = prepBtn && !prepBtn.disabled ? getComputedStyle(prepBtn).backgroundColor : '';
      const drugNameEl = document.querySelector('.needs-name');
      const drugCs = drugNameEl ? getComputedStyle(drugNameEl) : null;
      const waBg = waLink ? getComputedStyle(waLink).backgroundColor : '';
      const hasOverflow = document.documentElement.scrollWidth > window.innerWidth;
      return {
        hasAccountsLink: topText.includes('الحسابات'),
        hasOldReports: topText.includes('التقارير'),
        hasTools: topText.includes('الأدوات'),
        hasWaLink: !!waLink,
        waBg,
        hasOverflow,
        hasEmoji: emojiRe.test(panelText),
        hasOldLowLabel: panelText.includes('قربوا يخلصوا'),
        hasNewLowLabel: (document.getElementById('counterLowBtn')?.textContent || '').includes('نواقص'),
        hasOldPinCopy: lockBody.includes('رقم الداشبورد') || panelText.includes('رقم الداشبورد'),
        hasNewPinCopy: lockBody.includes('رمز فتح النواقص'),
        rateHidden: rateTh ? getComputedStyle(rateTh).display === 'none' : false,
        supHidden: supTh ? getComputedStyle(supTh).display === 'none' : false,
        prepBg,
        drugEllipsis: drugCs ? drugCs.textOverflow === 'ellipsis' && drugCs.whiteSpace === 'nowrap' : false
      };
    });

    ok(purRes.hasAccountsLink && !purRes.hasOldReports, `${vp.name} /purchases topbar shows الحسابات not التقارير`);
    ok(!purRes.hasTools && purRes.hasWaLink && purRes.waBg !== 'rgb(21, 128, 61)' && !purRes.hasOverflow, `${vp.name} /purchases topbar omits الأدوات & shows non-green WhatsApp pill cleanly`);
    ok(!purRes.hasEmoji, `${vp.name} /purchases #panelNeeds has 0 emojis`);
    ok(!purRes.hasOldLowLabel && purRes.hasNewLowLabel, `${vp.name} /purchases low filter reads نواقص`);
    ok(!purRes.hasOldPinCopy && purRes.hasNewPinCopy, `${vp.name} /purchases uses رمز فتح النواقص copy`);
    if (vp.w >= 768) {
      ok(purRes.rateHidden && purRes.supHidden, `${vp.name} /purchases hides empty بيتباع & أرخص مورد columns`);
    }
    ok(purRes.prepBg === 'rgb(21, 128, 61)', `${vp.name} /purchases primary CTA is Core green`, purRes.prepBg);
    ok(!purRes.drugEllipsis, `${vp.name} /purchases drug names do not truncate with ellipsis`);
    ok(errs.length === 0, `${vp.name} /purchases 0 pageerrors`, errs.join('; '));
    await ctx.close();
  }

  // === Part B: Main App (Settings, Accounts, Invoices/Customers, Stock & CSV) ===
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, locale: 'ar-EG', serviceWorkers: 'block' });
  await ctx.route('**/*', r => {
    const q = r.request();
    return (q.method() === 'GET' && q.url().startsWith(BASE)) ? r.continue() : r.abort();
  });
  await ctx.route('**/emergency/stock.json', r => r.fulfill({ status: 200, contentType: 'application/json', body: snapshot }));
  await ctx.addInitScript(() => {
    window.NOVA_STOCK_PROBE = true;
    localStorage.setItem('nova-rx-language', 'ar');
    localStorage.setItem('nova-theme', 'light');
    localStorage.setItem('nova-rx-onboarding-done', '1');
  });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(String(e.message || e)));
  await page.goto(BASE, { waitUntil: 'load' });
  await page.waitForFunction(() => window.novaSwitchPage && window.novaCatalog && window.novaSales && window.novaStock, null, { timeout: 30000 });

  // 1. Settings sections: max 1 green .btn-primary per section, no duplicate heading in single-section mode
  await page.evaluate(() => window.novaSwitchPage('settings'));
  await page.waitForSelector('.nova-set-nav [data-set-sec]', { timeout: 10000 });
  await page.waitForTimeout(300);

  const secCounts = {};
  for (const sec of ['general', 'sale', 'setup', 'backup', 'devices']) {
    await page.locator(`.nova-set-nav [data-set-sec="${sec}"]`).click();
    await page.waitForTimeout(150);
    secCounts[sec] = await page.evaluate((s) => {
      const visibleCards = [...document.querySelectorAll('#novaPageView .nova-setting-card:not(.nova-sec-hide)')];
      const visPrim = [...document.querySelectorAll('#novaPageView .nova-setting-card:not(.nova-sec-hide) .btn-primary')]
        .filter(b => getComputedStyle(b).display !== 'none' && getComputedStyle(b).visibility !== 'hidden').length;
      const visHeadings = [...document.querySelectorAll('#novaPageView .nova-set-sec:not(.nova-sec-hide)')].length;
      const text = visibleCards.map(c => c.textContent).join('\n');
      const syncHint = document.querySelector('#novaSetupCard .nsw-list')?.textContent || '';
      const syncBad = document.querySelectorAll('#novaSetupCard .nsw-list .nsw-dot-bad, #novaSetupCard [data-nsw-ok="0"]').length;
      return { visPrim, visHeadings, text, syncHint, syncBad };
    }, sec);
  }
  ok(secCounts.general.visHeadings === 0 && secCounts.general.visPrim <= 1, 'Settings general has 0 duplicate heading & <=1 green primary', JSON.stringify(secCounts.general));
  ok(secCounts.sale.visPrim === 1, 'Settings البيع والعروض has exactly 1 green primary button', String(secCounts.sale.visPrim));
  ok(secCounts.setup.visPrim === 1 && secCounts.setup.text.includes('افتح المخزون') && !secCounts.setup.text.includes('افتح الأصناف'), 'Settings تجهيز الصيدلية has 1 green primary & افتح المخزون copy');
  ok(secCounts.setup.syncHint.includes('العمل محلي على هذا الجهاز'), 'Settings sync row shows calm local-mode explanation');
  ok(secCounts.backup.visPrim === 0, 'Settings backup card has <=1 primary button (secondary button inside card)', String(secCounts.backup.visPrim));
  ok(secCounts.devices.text.includes('80') && secCounts.devices.text.includes('58') && !secCounts.devices.text.includes('٨٠') && !secCounts.devices.text.includes('٥٨'), 'Settings devices uses 80/58 not ٨٠/٥٨');

  // 2. Accounts: no cards-inside-cards on #novaKpiPeriod & #novaRepMoney; مبيعات نقدي
  await page.evaluate(() => {
    window.novaSales.add({
      id: 'sale-6b-1',
      number: 'S-000010',
      at: new Date().toISOString(),
      payment: 'cash',
      subtotal: 100,
      discount: 0,
      total: 100,
      lines: [{ name: 'بانادول', qty: 2, price: 50 }]
    });
    window.novaSwitchPage('reports');
  });
  await page.waitForSelector('#novaKpiPeriod', { timeout: 10000 });
  await page.waitForTimeout(250);
  const accCheck = await page.evaluate(() => {
    const p = document.getElementById('novaKpiPeriod');
    const m = document.getElementById('novaRepMoney');
    const pcs = p ? getComputedStyle(p) : null;
    const mcs = m ? getComputedStyle(m) : null;
    return {
      kpiTransparent: pcs ? pcs.backgroundColor === 'rgba(0, 0, 0, 0)' && pcs.borderTopWidth === '0px' : false,
      moneyTransparent: mcs ? mcs.backgroundColor === 'rgba(0, 0, 0, 0)' && mcs.borderTopWidth === '0px' : false,
      text: document.getElementById('novaPageView')?.textContent || ''
    };
  });
  ok(accCheck.kpiTransparent && accCheck.moneyTransparent, 'Accounts #novaKpiPeriod and #novaRepMoney have no outer card border/fill');
  ok(!accCheck.text.includes('مبيعات كاش') && accCheck.text.includes('مبيعات نقدي'), 'Accounts uses مبيعات نقدي instead of مبيعات كاش');

  // 3. Invoices & Customers: البيع tab is NOT active or subactive
  for (const pg of ['invoices', 'customers']) {
    await page.evaluate((p) => window.novaSwitchPage(p), pg);
    await page.waitForTimeout(150);
    const saleActive = await page.evaluate(() => {
      const t = document.querySelector('.nova-tab[data-page="sale"]');
      return !!(t && (t.classList.contains('active') || t.classList.contains('nova-tab-subactive')));
    });
    ok(!saleActive, `${pg}: البيع top tab is not highlighted`);
  }

  // 4. Stock & CSV import copy
  await page.evaluate(() => window.novaSwitchPage('products'));
  await page.waitForSelector('#novaStockChips', { timeout: 10000 });
  const stockCheck = await page.evaluate(() => {
    const chipsText = document.getElementById('novaStockChips')?.textContent || '';
    const kebabLbl = document.querySelector('.nova-inv-more > summary')?.getAttribute('aria-label') || '';
    const addTxt = document.getElementById('novaAddProductBtn')?.textContent || '';
    return { chipsText, kebabLbl, addTxt };
  });
  ok(stockCheck.chipsText.includes('خلصانين') || stockCheck.chipsText.includes('نواقص'), 'Stock filter chips use Core terminology');
  ok(stockCheck.kebabLbl === 'إدارة المخزون', 'Stock kebab aria-label is إدارة المخزون', stockCheck.kebabLbl);
  ok(stockCheck.addTxt.includes('أضِف صنف'), 'Add button uses أضِف صنف', stockCheck.addTxt);

  // Open CSV import modal and verify Arabic placeholder + missing-header message
  await page.evaluate(() => window.novaOpenCatalogImport(document.body));
  await page.waitForSelector('#novaImportModal #novaImpText', { timeout: 5000 });
  const csvPh = await page.locator('#novaImpText').getAttribute('placeholder');
  await page.locator('#novaImpText').fill('بانادول,50');
  await page.waitForTimeout(100);
  const csvErr = await page.locator('#novaImpPreview').textContent();
  ok(csvPh && csvPh.includes('الاسم,الباركود,السعر'), 'CSV import placeholder is Arabic example', csvPh);
  ok(csvErr && csvErr.includes('أول سطر لازم يحتوي على أسماء الأعمدة'), 'CSV import clarifies missing header row', csvErr);

  ok(errs.length === 0, 'Main app 0 pageerrors', errs.join('; '));
  await ctx.close();

  // === Part C: Mobile Bottom Nav Receiving Highlight (390x844) ===
  {
    const ctxMob = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ar-EG', serviceWorkers: 'block', hasTouch: true, isMobile: true });
    await ctxMob.route('**/*', r => {
      const q = r.request();
      return (q.method() === 'GET' && q.url().startsWith(BASE)) ? r.continue() : r.abort();
    });
    await ctxMob.route('**/emergency/stock.json', r => r.fulfill({ status: 200, contentType: 'application/json', body: snapshot }));
    await ctxMob.addInitScript(() => {
      window.NOVA_STOCK_PROBE = true;
      localStorage.setItem('nova-rx-language', 'ar');
      localStorage.setItem('nova-theme', 'dark');
      localStorage.setItem('nova-rx-onboarding-done', '1');
    });
    const mPage = await ctxMob.newPage();
    const mErrs = [];
    mPage.on('pageerror', e => mErrs.push(String(e.message || e)));
    await mPage.goto(BASE, { waitUntil: 'load' });
    await mPage.waitForFunction(() => window.novaSwitchPage && document.querySelector('#novaBottomNav'), null, { timeout: 30000 });
    await mPage.evaluate(() => window.novaSwitchPage('receiving'));
    await mPage.waitForTimeout(200);
    const navCheck = await mPage.evaluate(() => ({
      pur: document.querySelector('#novaBottomNav [data-bnav="purchases"]')?.getAttribute('aria-current'),
      more: document.querySelector('#novaBottomNav [data-bnav="more"]')?.getAttribute('aria-current')
    }));
    ok(navCheck.pur === 'page' && navCheck.more !== 'page', '390px bottom nav highlights الطلبيات (not المزيد) on receiving', JSON.stringify(navCheck));
    ok(mErrs.length === 0, '390px bottom nav 0 pageerrors', mErrs.join('; '));
    await ctxMob.close();
  }
} finally {
  await browser.close();
  server.close();
}

if (fail > 0) {
  console.error('FAILED:', fail);
  process.exit(1);
}
console.log('ALL BATCH 6B CHECKS PASS');
