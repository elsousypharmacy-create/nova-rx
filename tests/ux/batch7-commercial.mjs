// Batch 7 Commercial Readiness verification (5/5 items = 26/26 full audit)
// T1: SUPPORTED-MATRIX.md aligned to Egypt (pilot) with NEEDS legal review kept
// T2: Full White-Label on /, /sticker-studio.html, /purchases, manifest.webmanifest + live profile sync
// T3: Professional copy in #novaAuthCard and #novaAboutCard
// T4: Optional taxId & honest receipt title (إيصال بيع vs إيصال بيع ضريبي مبسط + الرقم الضريبي)
// T5: Zero /api/suppliers/status network fetch when backend disabled + clear-demo clears transactional keys while preserving profile/auth/custom catalog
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

// T1 static checks
const matrixMd = fs.readFileSync(path.join(ROOT, 'docs', 'backend', 'legal', 'SUPPORTED-MATRIX.md'), 'utf8');
ok(/\|\s*مصر\s*\|\s*هدف الإطلاق الأول/.test(matrixMd) && !/\|\s*الأردن\s*\|/.test(matrixMd) && /NEEDS legal review/.test(matrixMd),
  'T1 SUPPORTED-MATRIX.md aligned to Egypt (pilot) with NEEDS legal review kept');

const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8'));
const purchasesHtml = fs.readFileSync(path.join(ROOT, 'purchases.html'), 'utf8');
const purchasesJs = fs.readFileSync(path.join(ROOT, 'purchases.js'), 'utf8');
ok(manifest.name === 'NOVA Rx' && !/السوسي/.test(manifest.name),
  'T2a manifest.webmanifest neutralized ("' + manifest.name + '")');
ok(!/elsousypharmacy-create\/nova-rx/.test(purchasesHtml) && !/elsousypharmacy-create\/nova-rx/.test(purchasesJs),
  'T2b purchases.html & purchases.js contain zero hardcoded GitHub repo links');

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--no-sandbox']
});

try {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, serviceWorkers: 'block' });
  const supplierStatusRequests = [];
  await ctx.route('**/*', r => {
    const q = r.request();
    const u = q.url();
    if (u.includes('/api/suppliers/status')) supplierStatusRequests.push(u);
    return (q.method() === 'GET' && u.startsWith(BASE)) ? r.continue() : r.abort();
  });
  await ctx.addInitScript(() => {
    window.print = () => {};
    window.confirm = () => true;
  });

  const page = await ctx.newPage();
  const pageErrs = [];
  page.on('pageerror', e => pageErrs.push(e.message));

  await page.goto(BASE, { waitUntil: 'load' });
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('nova-rx-language', 'ar');
    localStorage.setItem('nova-rx-shift-v1', JSON.stringify({ float: 200, openedAt: Date.now() - 3600e3, openedBy: 'صيدلي' }));
    localStorage.setItem('nova-rx-sales-v1', JSON.stringify([{ id: 'DEMO-SALE-1', total: 50, lines: [] }]));
    localStorage.setItem('nova-rx-lots-v1', JSON.stringify([{ key: '100', lot: 'L1', expiry: '2029-12-31', qty: 3 }]));
  });
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() =>
    window.novaPharmacyProfile && window.novaReceipt && window.novaCatalogApi && window.novaLazy
  );

  // T2c Default neutral identity on fresh / load
  const defaultBrand = await page.evaluate(() => ({
    title: document.title,
    name: document.querySelector('.pharmacy-banner-copy strong')?.textContent?.trim(),
    sub: document.querySelector('.pharmacy-banner-copy span')?.textContent?.trim(),
    prof: window.novaPharmacyProfile.get()
  }));
  ok(defaultBrand.title === 'NOVA Rx | صيدليتك' && defaultBrand.name === 'صيدليتك' && !/السوسي/.test(defaultBrand.name + defaultBrand.sub + JSON.stringify(defaultBrand.prof)),
    'T2c Default white-label identity on / is neutral (' + JSON.stringify(defaultBrand) + ')');

  // T4a Honest receipt title without taxId
  const rcptNoTax = await page.evaluate(() => {
    window.novaReceipt.open({
      id: 'S-NOTAX', number: 'S-7001', at: new Date().toISOString(), payment: 'cash', status: 'final',
      subtotal: 50, discount: 0, vat: 0, total: 50, received: 50, change: 0,
      lines: [{ name: 'بانادول', price: 50, qty: 1, unit: 'box', unitFactor: 1 }]
    });
    return document.querySelector('#receiptSlipContent')?.innerText || '';
  });
  ok(/إيصال بيع\s*\(80mm\)/.test(rcptNoTax) && !/إيصال بيع ضريبي مبسط/.test(rcptNoTax) && !/الرقم الضريبي/.test(rcptNoTax),
    'T4a Receipt without taxId reads "إيصال بيع (80mm)" without tax claims');
  await page.keyboard.press('Escape');

  // Open Settings -> T3 copy, T4 taxId field, T5 silent status + clear demo
  await page.click('.nova-nav-settings, .nova-tab[data-page="settings"], button[data-page="settings"]');
  await page.waitForSelector('#novaAuthCard', { timeout: 6000 });
  await page.evaluate(() => window.novaLazy && window.novaLazy.load());
  await page.waitForSelector('[data-nsw="clear-demo"]', { timeout: 8000 });

  // T3a Auth copy
  const authText = await page.locator('#novaAuthCard').innerText();
  ok(/حسابات محلية على هذا الجهاز — تتفعل المزامنة والحماية السحابية عند ربط السيرفر/.test(authText) && !/ليست حماية حقيقية/.test(authText),
    'T3a #novaAuthCard shows professional local accounts copy');

  // T5a Zero /api/suppliers/status requests when backend disabled
  ok(supplierStatusRequests.length === 0,
    'T5a Zero /api/suppliers/status fetches when Backend Link is disabled (count=' + supplierStatusRequests.length + ')');

  // T4b Save custom pharmacy profile WITH taxId -> updates title, brand, About, receipt
  await page.fill('#novaProfName', 'صيدلية النور الحديثة');
  await page.fill('#novaProfOwner', 'د. سارة أحمد');
  await page.fill('#novaProfPhone', '01099887766');
  await page.fill('#novaProfTaxId', '321-654-987');
  await page.click('#novaProfSave');
  await page.waitForFunction(() => /تم حفظ بيانات الصيدلية/.test(document.querySelector('#novaProfMsg')?.textContent || ''));

  // Re-render Settings to check About card after profile + local catalog customization
  await page.evaluate(() => {
    window.novaCatalogApi.addItem({ name: 'صنف مخصص تجاري', barcode: '6228880001001', price: 35 });
    document.querySelector('.nova-tab[data-page="settings"]')?.click();
  });
  await page.waitForSelector('#novaAboutCard', { timeout: 5000 });
  const aboutText = await page.locator('#novaAboutCard').innerText();
  ok(/v1\.0/.test(aboutText) && !/نسخة تجريبية/.test(aboutText) && /كتالوج الصيدلية المحلي/.test(aboutText),
    'T3b #novaAboutCard removes "نسخة تجريبية" & shows local catalog after customization (' + aboutText.replace(/\s+/g, ' ').slice(0, 120) + ')');

  const rcptWithTax = await page.evaluate(() => {
    window.novaReceipt.open({
      id: 'S-TAX', number: 'S-7002', at: new Date().toISOString(), payment: 'cash', status: 'final',
      subtotal: 100, discount: 0, vat: 14, total: 100, received: 100, change: 0,
      lines: [{ name: 'بانادول', price: 100, qty: 1, unit: 'box', unitFactor: 1 }]
    });
    return document.querySelector('#receiptSlipContent')?.innerText || '';
  });
  ok(/إيصال بيع ضريبي مبسط\s*\(80mm\)/.test(rcptWithTax) && /الرقم الضريبي:\s*321-654-987/.test(rcptWithTax) && /صيدلية النور الحديثة/.test(rcptWithTax),
    'T4b Receipt with taxId prints simplified tax title, Tax ID, and custom pharmacy name');
  await page.keyboard.press('Escape');

  // T2d /sticker-studio.html reads nova-rx-pharmacy-profile-v1 dynamically and has zero Elsousy leak
  const stPage = await ctx.newPage();
  stPage.on('pageerror', e => pageErrs.push(e.message));
  await stPage.goto(BASE + 'sticker-studio.html', { waitUntil: 'load' });
  await stPage.waitForSelector('#brandName', { timeout: 5000 });
  const stInfo = await stPage.evaluate(() => ({
    brandName: document.querySelector('#brandName')?.textContent?.trim(),
    brandSub: document.querySelector('#brandSub')?.textContent?.trim(),
    heroText: document.querySelector('#heroPreview')?.innerText || '',
    logoSrc: document.querySelector('#brandLogo')?.getAttribute('src') || ''
  }));
  ok(stInfo.brandName === 'صيدلية النور الحديثة' && /01099887766/.test(stInfo.brandSub || '') && /صيدلية النور الحديثة/.test(stInfo.heroText) && !/elsousy/i.test(stInfo.logoSrc) && !/السوسي/.test(stInfo.heroText),
    'T2d /sticker-studio.html uses buyer profile and local /icon.svg (' + JSON.stringify(stInfo) + ')');
  await stPage.close();

  // T5b Clear demo data preserves profile, custom items, accounts while clearing sales/lots/shift
  await page.click('[data-nsw="clear-demo"]');
  const postClear = await page.evaluate(() => ({
    sales: localStorage.getItem('nova-rx-sales-v1'),
    lots: localStorage.getItem('nova-rx-lots-v1'),
    shift: localStorage.getItem('nova-rx-shift-v1'),
    demoMode: localStorage.getItem('nova-rx-demo-mode'),
    profile: localStorage.getItem('nova-rx-pharmacy-profile-v1'),
    customItems: localStorage.getItem('nova-rx-custom-items-v1')
  }));
  ok(postClear.sales === null && postClear.lots === null && postClear.shift === null && postClear.demoMode === '0' &&
     /صيدلية النور الحديثة/.test(postClear.profile || '') && /صنف مخصص تجاري/.test(postClear.customItems || ''),
    'T5b Clear demo clears transactional keys while preserving profile & custom catalog');

  ok(pageErrs.length === 0, 'Zero uncaught pageerrors (found ' + pageErrs.length + ': ' + pageErrs.join('; ') + ')');
  await ctx.close();
} finally {
  await browser.close();
  server.close();
}

console.log(fail ? `FAILED (${fail})` : 'ALL BATCH 7 CHECKS PASS');
process.exit(fail ? 1 : 0);
