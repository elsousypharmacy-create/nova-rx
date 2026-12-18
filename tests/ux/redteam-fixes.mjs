// REDTEAM-R6 (owner 2026-12-18, locked brief «جولة إصلاح باقي الريد تيم»): acceptance for the nine red-team defects, by mouse, at FB_W x FB_H (1366x768 and 1920x1080).
// Owner hat: (1) the printed shift report shows credit (آجل) and its sales/net include it, matching the closing-screen credit row; (2) a manual discount needs a written reason
//   before confirm (grey «اكتب سبب الخصم»), and the reason + cashier show in the invoice details; (3) a customer credit limit field in add-customer / quick register, and a credit sale over it stops.
// Cashier hat: (1) strips field: never guessed (R7: unknown = strip sale off, see redteam-r7.mjs); (2) a discount above the total keeps confirm grey (Fanboy R1, re-checked in fanboy-r1.mjs); (3) typed amounts survive a page refresh, with a notice.
// Competitor hat: (1) inventory shows last price-update date + how many items have known stock/expiry; (2) a visible «تصدير» button and the backup status on Accounts. (3 support: waits for the owner's contact details.)
// Scenario 163 (2 x 54 + 55, discount 13, paid 200, change 50, partial return 49.69, shift close difference 0) is asserted in fanboy-r1.mjs.
// Run: python3 -m http.server 8765 &  NOVA_URL=http://127.0.0.1:8765/ FB_W=1366 FB_H=768 node tests/ux/redteam-fixes.mjs
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
const BASE = (process.env.NOVA_URL || process.env.NOVA_UX_URL || 'http://127.0.0.1:8765/').replace(/\/?$/, '/');
const snap = JSON.parse(readFileSync(new URL('../../data/emergency-stock.json', import.meta.url), 'utf8'));
snap.items.push({ code: '9900001', namear: 'بانادول اكسترا 24 قرص', price: 54, units: 200 }, { code: '9900002', namear: 'فيتامين سي 1000 فوار', price: 55, units: 200 }, { code: '9900003', namear: 'صنف اختبار تسعة واربعين', price: 49, units: 200 });
const W = +(process.env.FB_W || 1920), H = +(process.env.FB_H || 1080), SHOTS = process.env.SHOTS || '';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: W, height: H }, locale: 'ar-EG', serviceWorkers: 'block' });
await ctx.route('**/*', r => { const u = r.request().url(); return u.startsWith(new URL(BASE).origin) || u.startsWith('data:') || u.startsWith('blob:') ? r.continue() : r.abort(); });
const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(String(e.message || e)));
await page.route('**/emergency/stock.json', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(snap) }));
await page.addInitScript(() => { try { if (!sessionStorage.getItem('s')) { localStorage.clear(); sessionStorage.setItem('s', '1'); } localStorage.setItem('nova-rx-language', 'ar'); localStorage.setItem('nova-ux1212', 'on'); localStorage.setItem('nova-fullscreen', 'off'); } catch {} window.print = () => {}; window.NOVA_STOCK_PROBE = true; });
const ready = async () => { await page.waitForFunction(() => window.novaCatalog && window.novaCatalog.source === 'STOCK LIVE' && window.novaPay && window.novaSales, null, { timeout: 30000 }); await page.waitForSelector('#mainSearchInput', { state: 'visible' }); await page.waitForTimeout(1500); };
await page.goto(BASE + 'index.html#sale'); await ready();
let fails = 0; const ok = (n, c, d = '') => { console.log((c ? 'PASS ' : 'FAIL ') + n + (d ? '  ' + d : '')); if (!c) fails++; };
const shot = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${n}-${W}.png` }); };
const add = async q => { const s = page.locator('#mainSearchInput'); await s.click(); await s.type(q, { delay: 10 }); await page.waitForSelector('#suggestionsBox .suggestion-item'); await page.keyboard.press('Enter'); await page.waitForTimeout(500); };
const why = () => page.evaluate(() => document.getElementById('btnCheckout').innerText.replace(/\s+/g, ' ').trim());
const nSales = () => page.evaluate(() => window.novaSales.list().length);
const rep = () => page.evaluate(() => [...document.querySelectorAll('#novaDayReport tr')].map(r => r.innerText.replace(/\s+/g, ' ').trim()));

// open the shift with 500
await page.getByRole('button', { name: 'افتح الوردية' }).first().click(); await page.waitForTimeout(600); await page.locator('#nsoWho').fill('منى'); await page.locator('.nso-amt').fill('500'); await page.keyboard.press('Enter'); await page.waitForTimeout(900);

// ---- Cashier 1: strips start with the box's strip count (24 tablets -> 2 strips), preview shows strip + tablet price
await add('بانادول اكسترا');
await page.locator('#invoiceTableBody .nova-frac-btn').first().click(); await page.waitForTimeout(500);
const pk = await page.evaluate(() => ({ t: (document.getElementById('nxPkTabs') || {}).value, s: (document.getElementById('nxPkStrips') || {}).value, p: (document.querySelector('.nx-pk-prev') || {}).innerText || '' }));
ok('cashier1 (owner decision R7: never guessed): 24 tablets with no known strip count -> the field stays empty and strip sale is announced off', pk.t === '24' && pk.s === '' && /الشرايط مش معروفة/.test(pk.p), JSON.stringify(pk));
ok('cashier1: the preview still shows the tablet price', /القرص\s*2\.25/.test(pk.p), pk.p.replace(/\s+/g, ' '));
await shot('r6-strips'); await page.keyboard.press('Escape'); await page.waitForTimeout(300);
await page.evaluate(() => { const b = [...document.querySelectorAll('.nova-frac-overlay button,[role=dialog] button')].find(x => /إلغاء|إغلاق/.test(x.innerText)); if (b) b.click(); }); await page.waitForTimeout(300);
await page.evaluate(() => { document.getElementById('btnClearInvoice') && document.getElementById('btnClearInvoice').click(); }); await page.waitForTimeout(300);
await page.reload({ waitUntil: 'load' }); await ready();
await page.evaluate(() => { try { localStorage.removeItem('nova-rx-active-invoice-v1'); localStorage.removeItem('nova-rx-active-pay-v1'); } catch (e) {} });
await page.reload({ waitUntil: 'load' }); await ready();

// ---- Owner 2 + Cashier 3: discount reason gate, then typed amounts survive a refresh
await add('بانادول اكسترا'); await add('فيتامين سي 1000');
await page.locator('#nxDiscBtn').click(); await page.waitForTimeout(250); await page.locator('#uxDiscOne').fill('13'); await page.waitForTimeout(300);
await page.locator('#mainSearchInput').click(); await page.locator('#nxP_cash').fill('200'); await page.waitForTimeout(300);
ok('owner2: discount without a reason -> confirm grey, reason inside it', /اكتب سبب الخصم/.test(await why()), await why());
await page.locator('#nxDiscBtn').click(); await page.waitForTimeout(250); await shot('r6-discount-reason');
const n0 = await nSales(); await page.locator('#btnCheckout').click({ force: true }); await page.waitForTimeout(700);
ok('owner2: pressing confirm without a reason saves nothing', (await nSales()) === n0);
if (!(await page.locator('#nxDiscWhy').isVisible())) { await page.locator('#nxDiscBtn').click(); await page.waitForTimeout(250); }
await page.locator('#nxDiscWhy').fill('عميل دائم'); await page.locator('#mainSearchInput').click(); await page.locator('#nxP_cash').fill('200'); await page.locator('#nxP_cash').press('Tab'); await page.waitForTimeout(500);
await page.reload({ waitUntil: 'load' }); await ready(); await page.waitForTimeout(1200);
const rs = await page.evaluate(() => ({ rows: document.querySelectorAll('#invoiceTableBody tr[data-id]').length, cash: (document.getElementById('nxP_cash') || {}).value, total: document.getElementById('displayGrandTotal').innerText, why: (document.getElementById('nxDiscWhy') || {}).value, toast: (document.getElementById('toastContainer') || {}).innerText || '' }));
ok('cashier3: after refresh the invoice is back with the typed cash 200 and the reason', rs.rows === 2 && rs.cash === '200' && rs.why === 'عميل دائم', JSON.stringify(rs));
ok('cashier3: a notice says the invoice was restored', /الفاتورة اتسترجعت/.test(rs.toast), rs.toast);
await shot('r6-restored');
await page.locator('#btnCheckout').click(); await page.waitForTimeout(1500);
const sale = await page.evaluate(() => { const s = window.novaSales.list().slice().sort((a, b) => b.at < a.at ? -1 : 1)[0]; return s && [s.total, s.discountReason, !!s.discountBy].join('|'); });
ok('owner2: sale saved with the reason and the cashier (54 + 55 - 13 = 96)', sale === '96|عميل دائم|true', sale);
await page.keyboard.press('F2'); await page.waitForTimeout(500);
await page.getByRole('button', { name: 'الحسابات' }).first().click(); await page.waitForTimeout(600);
await page.getByRole('button', { name: 'الفواتير والمرتجعات' }).first().click(); await page.waitForTimeout(900);
await page.locator('tr.nova-invoice-row').first().click(); await page.waitForTimeout(600);
const det = await page.evaluate(() => (document.getElementById('novaInvoiceDetails') || {}).innerText || '');
ok('owner2: invoice details show the discount reason and the cashier', /سبب الخصم/.test(det) && /عميل دائم/.test(det) && /الكاشير/.test(det), det.replace(/\s+/g, ' ').slice(0, 160));
await shot('r6-invoice-details'); await page.keyboard.press('Escape'); await page.waitForTimeout(300);
await page.getByRole('button', { name: 'البيع' }).first().click(); await page.waitForTimeout(700);

// ---- Owner 3: credit limit in quick register, a credit sale over it stops
await page.keyboard.press('F2'); await page.waitForTimeout(400);
await page.locator('#btnAddLoyalty').click(); await page.waitForTimeout(400); await page.keyboard.type('01012345678'); await page.waitForTimeout(500); await page.keyboard.press('Enter'); await page.waitForTimeout(600);
ok('owner3: add-customer has a credit-limit field', await page.locator('#novaQrLimit').count() === 1);
await page.locator('#novaQrName').fill('عميل اختبار'); await page.locator('#novaQrLimit').fill('100'); await shot('r6-credit-limit-field');
await page.locator('#novaQuickRegForm button[type=submit]').click(); await page.waitForTimeout(1500);
const creditSale = async amt => { await add('بانادول اكسترا'); await page.locator('#nxPayMore').click().catch(() => {}); await page.waitForTimeout(200); await page.locator('#nxP_cash').fill('0'); await page.locator('#nxP_credit').fill(String(amt)); await page.waitForTimeout(300); await page.locator('#btnCheckout').click(); await page.waitForTimeout(1500); };
const nb = await nSales(); await creditSale(54);
ok('owner3: a credit sale inside the limit (54 of 100) goes through', (await nSales()) === nb + 1);
await page.keyboard.press('F2'); await page.waitForTimeout(500);
if (!/عميل اختبار/.test(await page.locator('#btnAddLoyalty').innerText())) { await page.locator('#btnAddLoyalty').click(); await page.waitForTimeout(300); await page.keyboard.type('01012345678'); await page.waitForTimeout(500); await page.keyboard.press('Enter'); await page.waitForTimeout(600); }
const nb2 = await nSales(); await creditSale(54);
const dlg = await page.evaluate(() => { const a = document.getElementById('novaSaleApproval'); return a ? a.innerText.replace(/\s+/g, ' ') : ''; });
ok('owner3: a second credit sale (108 > 100) stops with a clear reason and saves nothing', /حد الائتمان/.test(dlg) && (await nSales()) === nb2, dlg.slice(0, 140));
await shot('r6-credit-stop'); await page.keyboard.press('Escape'); await page.waitForTimeout(400);
await page.evaluate(() => { const a = document.getElementById('novaSaleApproval'); if (a) { const b = [...a.querySelectorAll('button')].find(x => /إلغاء|رجوع|إغلاق/.test(x.innerText)); if (b) b.click(); } }); await page.waitForTimeout(300);

// ---- Owner 1: the printed shift report shows credit, matching the closing screen
await page.getByRole('button', { name: 'الوردية' }).first().click(); await page.waitForTimeout(900);
await page.getByRole('button', { name: 'طباعة تقرير الوردية' }).first().click(); await page.waitForTimeout(900);
const rows = await rep(); const row = k => (rows.find(r => r.indexOf(k) === 0) || '').replace(/[^\d.]+$/, '');
const creditRow = rows.find(r => /^آجل/.test(r)) || '';
ok('owner1: the printed shift report has a credit (آجل) line of 54.00', /54\.00/.test(creditRow), rows.join(' ; ').slice(0, 300));
await shot('r6-shift-report'); await page.keyboard.press('Escape'); await page.waitForTimeout(300);
const closing = await page.evaluate(() => (document.getElementById('novaPageView') || {}).innerText.replace(/\s+/g, ' '));
ok('owner1: the closing screen credit row shows 54.00 too', /مبيعات آجل[^\d]{0,30}\d?[^\d]{0,5}54\.00/.test(closing), closing.slice(0, 200));

// ---- Competitor 1 + 2: inventory shows the date and known/all; Accounts has «تصدير» and the backup status
await page.getByRole('button', { name: 'المخزون' }).first().click(); await page.waitForTimeout(1800);
const sk = await page.evaluate(() => (document.getElementById('nxStockKnown') || {}).innerText || '');
ok('competitor1: inventory shows last price update + known stock / expiry out of all', /آخر تحديث للأسعار:\s*\d/.test(sk) && /رصيد معروف لـ\s*[\d,]+\s*من\s*[\d,]+/.test(sk) && /صلاحية معروفة لـ\s*[\d,]+\s*من\s*[\d,]+/.test(sk), sk.replace(/\s+/g, ' '));
await shot('r6-inventory');
await page.getByRole('button', { name: 'الحسابات' }).first().click(); await page.waitForTimeout(1200);
const bar = await page.evaluate(() => { const b = document.getElementById('nxAcctBar'), e = document.getElementById('nxAbExport'), r = e && e.getBoundingClientRect(); return b && { shown: b.getClientRects().length > 0, text: b.innerText.replace(/\s+/g, ' '), exp: e.innerText, w: Math.round(r.width), h: Math.round(r.height), dis: e.disabled }; });
ok('competitor2: Accounts shows a visible «تصدير» button and the backup status', bar && bar.shown && bar.exp === 'تصدير' && !bar.dis && bar.h >= 40 && /نسخة احتياطية/.test(bar.text), JSON.stringify(bar));
await shot('r6-accounts-bar');
await page.locator('#nxAbExport').click(); await page.waitForTimeout(1500);
ok('competitor2: «تصدير» lands on the Excel export card', await page.evaluate(() => { const c = document.getElementById('novaExcelExport'); return !!c && c.getClientRects().length > 0; }));
await shot('r6-export');
await page.getByRole('button', { name: 'الحسابات' }).first().click(); await page.waitForTimeout(600);
await page.locator('#nxAbBackup').click(); await page.waitForTimeout(2500);
ok('competitor2: the backup button opens the backup section in Settings', await page.evaluate(() => document.body.dataset.activePage === 'settings' && !!document.querySelector('.nfb-card-actions')));
await shot('r6-backup');

ok('no page errors', errors.length === 0, errors.join(' | ').slice(0, 200));
await browser.close();
console.log(fails ? `\n${fails} FAILED` : '\nALL PASS'); process.exit(fails ? 1 : 0);
