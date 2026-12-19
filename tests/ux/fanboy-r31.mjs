// FANBOY-R31 (Nova's independent verdict on fb30r1218's owner hat = 6.5/10, hat = صاحب الصيدلية, sale screen): real mouse + REAL typing at FB_W x FB_H (1366 and 1920).
// A1 discount over 10% needs manager approval + badge; A2 >100 units needs an explicit window; A3 stock/expiry visible + blocked; A4 credit limit; A5 new debt on card + receipt; A6 owner activity log; A7 cashier name; A8 no suppliers/cost; A9 reprint logged + marked; A10 must-not-break.
// RUBRIC: own, not independent. Run: python3 -m http.server 8766 &  NOVA_URL=http://127.0.0.1:8766/ FB_W=1920 FB_H=1080 SHOTS=preview-shots/r31 node tests/ux/fanboy-r31.mjs
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
const BASE = (process.env.NOVA_URL || process.env.NOVA_UX_URL || 'http://127.0.0.1:8765/').replace(/\/?$/, '/');
const snap = JSON.parse(readFileSync(new URL('../../data/emergency-stock.json', import.meta.url), 'utf8'));
snap.items.push({ code: '9900021', namear: 'كونكور تجريبي 5 30 حبة', price: 10, units: 200 }, { code: '9900022', namear: 'كونكور تجريبي 10 30 حبة', price: 20, units: 200 }, { code: '9900011', namear: 'صنف حجم تجريبي 100 مل', price: 10, units: 200 }, { code: '9900012', namear: 'صنف حجم تجريبي 200 مل', price: 20, units: 200 }, { code: '9900013', namear: 'صنف وزن تجريبي 5 جم', price: 10, units: 200 }, { code: '9900014', namear: 'صنف وزن تجريبي 10 جم', price: 20, units: 200 }, { code: '9900015', namear: 'صنف تركيز تجريبي 250 مجم', price: 10, units: 200 }, { code: '9900016', namear: 'صنف تركيز تجريبي 500 مجم', price: 20, units: 200 }, { code: '9900001', namear: 'بانادول اكسترا 24 قرص', price: 54, units: 200 }, { code: '9900002', namear: 'فيتامين سي 1000 فوار', price: 55, units: 200 }, { code: '9900003', namear: 'صنف اختبار تسعة واربعين', price: 49, units: 200 });
snap.items.push({ code: '6223001234567', namear: 'شامبو تجريبي 200 مل', price: 55, units: 50 }, { code: '6223009999990', namear: 'صابون تجريبي', price: 20, units: 50 });
const W = +(process.env.FB_W || 1920), H = +(process.env.FB_H || 1080), SHOTS = process.env.SHOTS || '';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'], headless: !process.env.HEADED });
const ctx = await browser.newContext({ viewport: { width: W, height: H }, locale: 'ar-EG', serviceWorkers: 'block' });
await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(BASE).origin }).catch(() => {});
await ctx.route('**/*', r => { const u = r.request().url(); return u.startsWith(new URL(BASE).origin) || u.startsWith('data:') || u.startsWith('blob:') ? r.continue() : r.abort(); });
const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(String(e.message || e)));
await page.route('**/emergency/stock.json', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(snap) }));
await page.addInitScript(fs => { window.__FS = fs; try { if (!sessionStorage.getItem('s')) { localStorage.clear(); sessionStorage.setItem('s', '1'); } localStorage.setItem('nova-rx-language', 'ar'); localStorage.setItem('nova-ux1212', 'on'); localStorage.setItem('nova-fullscreen', window.__FS || 'off'); } catch {} window.print = () => {}; window.NOVA_STOCK_PROBE = true; }, process.env.FS || 'off');
const ready = async () => { await page.waitForFunction(() => window.novaCatalog && window.novaCatalog.source === 'STOCK LIVE' && window.novaPay && window.novaSales, null, { timeout: 30000 }); await page.waitForSelector('#mainSearchInput', { state: 'visible' }); await page.waitForTimeout(1500); };
await page.goto(BASE + 'index.html#sale'); await ready();
const readyAny = async () => { await page.waitForFunction(() => window.novaPay && window.novaSales, null, { timeout: 30000 }); await page.waitForTimeout(2000); };
const score = {}; const ok = (hat, n, c, d = '') => { (score[hat] = score[hat] || []).push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[${hat}] ` + n + (d ? '  ' + d : '')); };
const shot = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${n}-${W}.png` }); };
const add = async q => { const s = page.locator('#mainSearchInput'); await s.click(); await s.fill(''); await s.type(q, { delay: 10 }); await page.waitForSelector('#suggestionsBox .suggestion-item'); await page.keyboard.press('Enter'); await page.waitForTimeout(500); };
const LS = k => page.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), k);
const nSales = () => page.evaluate(() => window.novaSales.list().length);
const rows = () => page.locator('#invoiceTableBody tr[data-id]').count();
const luminance = c => { const [r, g, b] = c.match(/[\d.]+/g).slice(0, 3).map(Number).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };


const A = [[], [], []]; const atk = (i, n, c, d = '') => { A[i].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[attack ${i + 1}] ` + n + (d ? '  ' + d : '')); };
const hit = (a, b) => a && b && a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;
const rectOf = sel => page.evaluate(sel => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return r.width > 0 ? { l: r.left, t: r.top, r: r.right, b: r.bottom } : null; }, sel);
await page.getByRole('button', { name: 'افتح الوردية' }).first().click(); await page.waitForTimeout(600);
await page.locator('.nso-amt').fill('500'); await page.locator('#nsoWho').fill('منى'); await page.locator('.nso-actions button[type=submit]').click(); await page.waitForTimeout(700);
await page.waitForTimeout(2500);




const geo = () => page.evaluate(() => { const r = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return b.width > 0 ? { l: Math.round(b.left), t: Math.round(b.top), b: Math.round(b.bottom), w: Math.round(b.width), h: Math.round(b.height) } : null; }; return { conf: r('#btnCheckout'), dlv: r('#nxDlv'), rc: r('#nxRcpt'), ih: innerHeight }; });
const same = (a, b) => a && b && ['l', 't', 'w', 'h'].every(k => Math.abs(a[k] - b[k]) <= 1);
const dlvState = () => page.evaluate(() => { const k = document.getElementById('nxDlv'), sw = document.getElementById('novaDlvSwitch'); return { dis: k.getAttribute('aria-disabled') === 'true', on: k.classList.contains('on'), swOn: !!sw && sw.classList.contains('on'), op: +getComputedStyle(k).opacity, title: k.title }; });
const toastTxt = () => page.evaluate(() => [...document.querySelectorAll('#toastContainer .toast')].map(t => t.textContent).join('|'));
const sale = async (q = 'بنادول') => { await add(q); await page.waitForTimeout(900); for (let t = 0; t < 4; t++) { const c = page.locator('#nxP_cash'); await c.click(); await page.waitForTimeout(150); await page.keyboard.press('Control+A'); await page.keyboard.type('500', { delay: 20 }); await page.waitForTimeout(350); if (await page.locator('#btnCheckout').getAttribute('aria-disabled') !== 'true') break; } const n0 = await nSales(); await page.locator('#btnCheckout').click({ timeout: 8000 }); await page.waitForFunction(n => window.novaSales.list().length > n, n0, { timeout: 8000 }); await page.waitForTimeout(250); };
const mclick = async sel => { const b = await page.locator(sel).boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); };
const lines = () => page.evaluate(() => window.novaCartLines().length);




const openSearch = async q => { const s0 = page.locator('#mainSearchInput'); await s0.click(); await s0.fill(''); await s0.type(q, { delay: 10 }); await page.waitForSelector('#suggestionsBox .suggestion-item', { state: 'visible' }); await page.waitForTimeout(800); };

const clearCart = async () => { await mclick('#btnSaleMore'); await page.waitForTimeout(300); await mclick('.nova-clear-invoice'); await page.waitForTimeout(500); const ok = page.getByRole('button', { name: 'امسح الفاتورة' }).last(); if (await ok.isVisible().catch(() => false)) { const bb = await ok.boundingBox(); await page.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); } await page.waitForTimeout(600); await page.mouse.click(5, 650); await page.waitForTimeout(300); return await lines(); };
const typeCash = async v => { for (let t = 0; t < 4; t++) { await page.locator('#nxP_cash').click(); await page.waitForTimeout(150); await page.keyboard.press('Control+A'); await page.keyboard.type(v, { delay: 30 }); await page.waitForTimeout(450); if ((await page.locator('#nxP_cash').inputValue()) === v) break; } await page.mouse.move(5, 650); await page.waitForTimeout(300); };

const Y = () => page.evaluate(() => { const o = {}; for (const [k, s] of Object.entries({ conf: '#btnCheckout', dlv: '#nxDlv', rc: '#nxRcpt', rem: '#nxPayRem' })) { const e = document.querySelector(s); const b = e.getBoundingClientRect(); o[k] = [Math.round(b.top * 10) / 10, Math.round(b.bottom * 10) / 10]; } return o; });
const dmax = (a, b) => Math.max(...Object.keys(a).flatMap(k => [Math.abs(a[k][0] - b[k][0]), Math.abs(a[k][1] - b[k][1])]));
const fmtY = y => Object.entries(y).map(([k, v]) => k + ' ' + v[0]).join(' | ');
const totalNow = () => page.evaluate(() => parseFloat(document.getElementById('displayGrandTotal').textContent.replace(/[^0-9.]/g, '')));
const remTxt = () => page.evaluate(() => document.getElementById('nxPayRem').textContent.replace(/\s+/g, ' ').trim());
const R = sel => page.evaluate(sel => { const e = document.querySelector(sel); if (!e || !e.getClientRects().length) return null; const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; }, sel);
const active = () => page.evaluate(() => document.activeElement && (document.activeElement.id || document.activeElement.tagName));
const inside = (a, c, m = 1) => a && c && a.l >= c.l - m && a.r <= c.r + m;
const noOverlap = (a, b) => a && b && (a.r <= b.l + 1 || b.r <= a.l + 1 || a.b <= b.t + 1 || b.b <= a.t + 1);
const pay = async () => { for (let t = 0; t < 4; t++) { const c = page.locator('#nxP_cash'); await c.click(); await page.waitForTimeout(150); await page.keyboard.press('Control+A'); await page.keyboard.type('500', { delay: 20 }); await page.waitForTimeout(350); if (await page.locator('#btnCheckout').getAttribute('aria-disabled') !== 'true') break; } const n0 = await nSales(); await page.locator('#btnCheckout').click({ timeout: 8000 }); await page.waitForFunction(n => window.novaSales.list().length > n, n0, { timeout: 8000 }); await page.waitForTimeout(300); };
const lastNos = n => page.evaluate(n => window.novaSales.list().slice().sort((a, b) => Date.parse(a.at) - Date.parse(b.at) || String(a.number).localeCompare(String(b.number))).slice(-n).map(x => x.number), n);
await page.mouse.click(5, 300); await page.waitForTimeout(500);const seedStockNow = () => page.evaluate(() => {
  const day = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10), mk = (name, bc, price) => window.novaCatalogApi.addItem({ name, barcode: bc, price, pack: 'علبة' }).item;
  const A = mk('اختبارمخزن متوفر', '6229911000001', 20), B = mk('اختبارمخزن قريب', '6229911000002', 30), C = mk('اختبارمخزن منتهي', '6229911000003', 40); mk('اختبارمخزن غامض', '6229911000004', 50);
  const add = (p, lot, exp, qty) => window.novaStock.addLot({ key: window.novaStock.keyOf(p), name: p.name, lot, expiry: day(exp), qty, cost: 5 });
  add(A, 'LA', 400, 50); add(B, 'LB', 30, 20); add(C, 'LC', -20, 10);
});
// ---------- R31 helpers
const SHOTS_DIR = SHOTS || ''; const shotN = async n => { if (SHOTS_DIR) await page.screenshot({ path: `${SHOTS_DIR}/r31-${n}-${W}.png` }); };
const A9 = Array.from({ length: 10 }, () => []); const at = (i, n, c, d = '') => { A9[i].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[attack ${i + 1}] ` + n + (d ? '  ' + d : '')); };
const clickAway = async () => { await page.mouse.click(5, 700); await page.waitForTimeout(450); };
const sdlg = () => page.evaluate(() => { const e = document.getElementById('novaSaleApproval') || document.getElementById('nxQtyAsk'); return e && e.getClientRects().length ? e.innerText.replace(/\s+/g, ' ').slice(0, 420) : null; });
const card = () => page.evaluate(() => { const e = document.getElementById('novaSaleDone'); return e && e.getClientRects().length ? e.innerText.replace(/\s+/g, ' ') : null; });
const strip = () => page.evaluate(() => document.getElementById('nxCustLine').innerText.replace(/\s+/g, ' '));
const logs = () => page.evaluate(() => JSON.parse(localStorage.getItem('nova-rx-activity-v1') || '[]'));
const setLim = v => page.evaluate(v => { const l = window.NovaCredit.createCreditLedger(localStorage, 'nova.credit'); l.setLimit('CUST001', v); window.dispatchEvent(new StorageEvent('storage', { key: 'nova.credit' })); return [l.limitOf('CUST001'), l.balance('CUST001')]; }, v);
const pickCust = async () => { await clickAway(); await page.locator('#mainSearchInput').click(); await page.keyboard.press('F3'); await page.waitForTimeout(500); await page.keyboard.type('طارق', { delay: 40 }); await page.waitForTimeout(700); const row = await page.evaluate(() => (document.querySelector('#uxCustPickList .ux-cpick-row') || {}).innerText); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await page.waitForTimeout(800); return (row || '').replace(/\s+/g, ' '); };
const credit = async (c, v) => { if (c) await typeCash(c); if (!(await page.locator('#nxP_credit').isVisible())) { await mclick('#nxPayMore'); await page.waitForTimeout(450); } for (let k = 0; k < 4; k++) { await page.locator('#nxP_credit').click(); await page.keyboard.press('Control+A'); await page.keyboard.type(v, { delay: 40 }); await page.waitForTimeout(450); if (await page.locator('#btnCheckout').getAttribute('aria-disabled') !== 'true') break; } };
const confirmBtn = async () => { await mclick('#btnCheckout'); await page.waitForTimeout(1200); };
const closeCard = async () => { await page.keyboard.press('Escape'); await page.waitForTimeout(400); await clickAway(); };
const fresh = async () => { await page.keyboard.press('Escape'); await page.waitForTimeout(300); await clickAway(); if (await lines()) await clearCart(); await page.waitForTimeout(300); };
const qtyType = async v => { await page.locator('#invoiceTableBody .qty-input').first().click(); await page.keyboard.press('Control+A'); await page.keyboard.type(v, { delay: 70 }); await page.keyboard.press('Enter'); await page.waitForTimeout(900); };
const qtyVal = () => page.evaluate(() => document.querySelector('#invoiceTableBody .qty-input') ? document.querySelector('#invoiceTableBody .qty-input').value : null);
const goInv = async () => { await mclick('#nxInvBtn'); await page.waitForTimeout(1500); };
const backSale = async () => { await page.getByText('رجوع للبيع').first().click(); await page.waitForTimeout(900); };
const invRows = () => page.evaluate(() => [...document.querySelectorAll('tr.nova-invoice-row')].map(r => r.innerText.replace(/\s+/g, ' ')));
const rcpt = () => page.evaluate(() => { const d = document.querySelector('#receiptSlipContent .nova-receipt-doc'); return d ? { copy: d.dataset.isCopy, txt: d.innerText.replace(/\s+/g, ' ') } : null; });
const geoC = async () => { const g = await R('#btnCheckout'); return g ? [Math.round(g.t * 10) / 10, Math.round(g.h * 10) / 10, Math.round(g.l * 10) / 10] : null; };

await page.evaluate(() => { window.__newest = () => window.novaSales.list().slice().sort((a, b) => String(a.number).localeCompare(String(b.number))).slice(-1)[0]; });
// ---------- A10 groundwork: confirm button position in 3 states (before anything changes it)
const gEmpty = await geoC();
await seedStockNow();
await add('بنادول'); await page.waitForTimeout(600); const gItem = await geoC();

// ---------- A1 discount
await fresh(); await add('بنادول'); await page.waitForTimeout(600);
await mclick('#nxDiscBtn'); await page.waitForTimeout(500);
const dText = await page.evaluate(() => document.body.innerText); at(0, 'no discount-reason field in the discount UI', !/سبب الخصم|سبب خصم|Discount reason/.test(dText));
await page.keyboard.type('10', { delay: 90 }); await clickAway(); await typeCash('500'); const n1 = await nSales(); await confirmBtn();
const c10 = await card();
at(0, '10% passes without an approval window; success card shows «خصم 10% · 1.35 ج.م»', (await nSales()) === n1 + 1 && !(await sdlg()) && c10 && /10%/.test(c10) && /1\.35/.test(c10), c10);
await shotN('a1-card10'); await closeCard();
await add('بنادول'); await page.waitForTimeout(600);
await mclick('#nxDiscBtn'); await page.waitForTimeout(500); await page.keyboard.type('90', { delay: 90 }); await clickAway(); await typeCash('500'); const n2 = await nSales(); await confirmBtn();
const d90 = await sdlg();
at(0, '90% stops at an approval window naming 90% and the 10% limit; nothing sold', (await nSales()) === n2 && d90 && /90%/.test(d90) && /10%/.test(d90), d90);
await shotN('a1-approval');
await page.keyboard.press('Escape'); await page.waitForTimeout(500);
at(0, 'cancelling the approval leaves it unsold', (await nSales()) === n2 && !(await sdlg()));
await typeCash('500'); await confirmBtn(); await page.locator('#novaSaUser').click(); await page.keyboard.type('المدير أحمد', { delay: 40 }); await mclick('[data-sa-ok]'); await page.waitForTimeout(1300);
const c90 = await card(); const last = await page.evaluate(() => window.__newest());
at(0, 'with the approver name the 90% sale is saved, the card shows «خصم 90% · 12.15 ج.م», record keeps who approved', (await nSales()) === n2 + 1 && c90 && /90%/.test(c90) && /12\.15/.test(c90) && last.discountApproval && last.discountApproval.approvedBy === 'المدير أحمد', JSON.stringify([c90, last.discountApproval]));
await shotN('a1-card90'); await closeCard();
await goInv(); const rows1 = await invRows();
at(0, 'invoice list shows the discount badge on both discounted invoices (10% and 90%)', rows1.some(r => /خصم.*90%/.test(r)) && rows1.some(r => /خصم.*10%/.test(r)), JSON.stringify(rows1.map(r => r.slice(0, 120))));
await shotN('a1-list');
await page.evaluate(() => { const s = window.__newest(); window.novaReceipt.reopenSale(s.id || s.number); }); await page.waitForTimeout(900);
const r90 = await rcpt(); at(0, 'receipt shows the discount with % and amount', r90 && /الخصم/.test(r90.txt) && /90/.test(r90.txt) && /12\.15/.test(r90.txt), r90 && r90.txt.slice(0, 420)); await shotN('a1-receipt'); await page.keyboard.press('Escape'); await page.waitForTimeout(400); await backSale();

// ---------- A2 quantity
await fresh(); await add('بنادول'); await page.waitForTimeout(600);
await qtyType('100'); at(1, '100 units go through with no window', !(await sdlg()) && (await qtyVal()) === '100');
await qtyType('999'); const q9 = await sdlg();
at(1, '999 stops at the «تأكيد الكمية» window with item, quantity and total (not a toast)', q9 && /تأكيد الكمية/.test(q9) && /999/.test(q9) && /13486\.50/.test(q9) && /بانادول/.test(q9) && /إلغاء/.test(q9), q9);
const qb = await R('#nxQtyAsk'); at(1, 'the window is fully on screen', qb && qb.l >= 0 && qb.t >= 0 && qb.r <= W && qb.b <= H, JSON.stringify(qb)); await shotN('a2-window');
await mclick('[data-qa-no]'); await page.waitForTimeout(700);
at(1, 'cancel returns the previous quantity (100)', (await qtyVal()) === '100' && !(await sdlg()), await qtyVal());
await qtyType('999'); await mclick('[data-qa-ok]'); await page.waitForTimeout(700);
at(1, '«تأكيد الكمية» keeps 999', (await qtyVal()) === '999' && !(await sdlg()), await qtyVal());
await qtyType('999'); await page.keyboard.press('Escape'); await page.waitForTimeout(500);
await qtyType('1');

// ---------- A3 stock + expiry
await fresh(); await openSearch('اختبارمخزن');
const srows = await page.evaluate(() => [...document.querySelectorAll('#suggestionsBox .suggestion-item')].map(e => ({ t: e.innerText.replace(/\n+/g, ' | '), blocked: e.classList.contains('nx-blocked'), chip: (() => { const c = e.querySelector('.nx-stk'); return c ? { s: c.dataset.s, bg: getComputedStyle(c.querySelector('b,span,em') || c).backgroundColor, col: getComputedStyle(c).color } : null; })() })));
const R_ = k => srows.find(r => r.t.includes(k));
at(2, 'available row: «متوفر 50» + expiry date', R_('متوفر') && /متوفر 50/.test(R_('متوفر').t) && /صلاحية \d\d\/\d\d\/\d{4}/.test(R_('متوفر').t), R_('متوفر') && R_('متوفر').t);
at(2, 'near-expiry row: «متوفر 20» + warning with date and days', R_('قريب') && /متوفر 20/.test(R_('قريب').t) && /قرب الانتهاء/.test(R_('قريب').t) && /\(30 يوم\)/.test(R_('قريب').t), R_('قريب') && R_('قريب').t);
at(2, 'expired row: «منتهي الصلاحية» and disabled', R_('منتهي') && R_('منتهي').blocked && /منتهي الصلاحية/.test(R_('منتهي').t), R_('منتهي') && R_('منتهي').t);
at(2, 'unknown-stock row invents no numbers; one calm note «مخزون غير مؤكد» shown', R_('غامض') && !/متوفر|الرصيد/.test(R_('غامض').t) && /مخزون غير مؤكد/.test(await page.evaluate(() => document.getElementById('suggestionsBox').innerText)), R_('غامض') && R_('غامض').t);
at(2, 'old duplicate chips «الرصيد / صلاحية MM/YYYY» are gone from the rows', !srows.some(r => /الرصيد/.test(r.t)));
await shotN('a3-rows');
const l3 = await lines(); const ex = page.locator('#suggestionsBox .suggestion-item', { hasText: 'منتهي' }).first(); const eb = await ex.boundingBox(); await page.mouse.click(eb.x + eb.width / 2, eb.y + eb.height / 2); await page.waitForTimeout(700);
at(2, 'clicking the expired row adds nothing and says why', (await lines()) === l3 && /منتهي الصلاحية/.test(await toastTxt()), await toastTxt());
await fresh(); await add('اختبارمخزن متوفر'); await page.waitForTimeout(600); await qtyType('80');
const ov = await toastTxt(); await typeCash('5000'); const n3 = await nSales(); await confirmBtn();
at(2, 'quantity above available (80 > 50) is refused with the available quantity shown, nothing sold', /50/.test(ov) && /المخزون لا يكفي|المتاح/.test(ov) && (await nSales()) === n3, ov);
await fresh(); await add('اختبارمخزن غامض'); await page.waitForTimeout(600); await typeCash('500'); const n3b = await nSales(); await confirmBtn();
at(2, 'a product with no stock data still sells (nothing blocked)', (await nSales()) === n3b + 1); await closeCard();

// ---------- A4 + A5 credit limit and customer debt
await fresh(); const prow0 = await pickCust(); const h0 = await strip();
at(3, 'customer without a limit: picker row + header say «من غير حد ائتمان»', /من غير حد ائتمان/.test(prow0) && /من غير حد ائتمان/.test(h0), JSON.stringify([prow0, h0]));
await add('بنادول'); await page.waitForTimeout(600); await credit('5', '8.5'); const n4 = await nSales(); await confirmBtn(); const dn = await sdlg();
at(3, 'credit for a customer without a limit stops for manager approval (no sale)', (await nSales()) === n4 && dn && /من غير حد ائتمان/.test(dn), dn); await shotN('a4-nolimit');
await page.keyboard.press('Escape'); await page.waitForTimeout(500); await fresh();
await setLim(100); const prow1 = await pickCust(); const h1 = await strip();
at(3, 'customer with a limit: picker row + header show «حد الائتمان 100 ج.م»', /حد الائتمان 100/.test(prow1) && /حد الائتمان 100/.test(h1), JSON.stringify([prow1, h1]));
await add('بنادول'); await page.waitForTimeout(600); await credit('5', '8.5'); const n5 = await nSales(); await confirmBtn(); const cc1 = await card();
at(3, 'credit under the limit passes', (await nSales()) === n5 + 1 && !(await sdlg()), cc1);
at(4, 'mixed sale (cash 5 + credit 8.50): success card shows «دين العميل دلوقتي: 8.50 ج.م»', cc1 && /دين العميل دلوقتي: 8\.50 ج\.م/.test(cc1), cc1); await shotN('a5-card-mixed');
await page.evaluate(() => { const s = window.__newest(); window.__s1 = s.id || s.number; });
await closeCard(); await fresh(); const prow2 = await pickCust(); const h2 = await strip();
at(3, 'after the debt: picker + header read «عليه 8.50 من حد 100 ج.م»', /عليه 8\.50 من حد 100/.test(prow2) && /عليه 8\.50 من حد 100/.test(h2), JSON.stringify([prow2, h2])); await shotN('a4-header-debt');
await add('بنادول'); await page.waitForTimeout(600); await credit('', '13.5'); const n6 = await nSales(); await confirmBtn(); const cc2 = await card();
at(4, 'pure credit sale: card shows the new total debt «22.00 ج.م»', (await nSales()) === n6 + 1 && cc2 && /دين العميل دلوقتي: 22\.00 ج\.م/.test(cc2), cc2); await closeCard();
await page.evaluate(() => { const s = window.__newest(); window.novaReceipt.reopenSale(s.id || s.number); }); await page.waitForTimeout(900); const rc2 = await rcpt();
at(4, 'receipt of the credit sale carries the debt row', rc2 && /دين العميل/.test(rc2.txt) && /22\.00/.test(rc2.txt), rc2 && rc2.txt.slice(-160)); await page.keyboard.press('Escape'); await page.waitForTimeout(400);
await fresh(); await pickCust(); await add('بنادول'); await page.waitForTimeout(600); await qtyType('10'); await credit('', '135'); const n7 = await nSales(); await confirmBtn(); const dov = await sdlg();
at(3, 'credit that passes the limit (22.00 + 135.00 > 100) stops with manager approval, nothing sold', (await nSales()) === n7 && dov && /تعدّي حد الائتمان/.test(dov) && /100\.00/.test(dov), dov); await shotN('a4-over');
await page.keyboard.press('Escape'); await page.waitForTimeout(500); await fresh();

// ---------- A6 activity log
await add('بنادول'); await add('سيتال'); await page.waitForTimeout(700);
await mclick('#invoiceTableBody tr[data-id]:nth-child(1) .btn-icon-del'); await page.waitForTimeout(600);
await add('بنادول'); await page.waitForTimeout(500); await clearCart();
await add('بنادول'); await add('سيتال'); await page.waitForTimeout(700); await mclick('#holdCurrentInvoice'); await page.waitForTimeout(900);
await mclick('#btnHeldInvoices'); await page.waitForTimeout(700);
const heldTxt = await page.evaluate(() => [...document.querySelectorAll('#heldInvoicePanel .nova-held-row, #heldInvoicePanel li, #heldInvoicePanel [data-held-id]')].map(e => e.innerText.replace(/\s+/g, ' ')).join(' || ') || document.getElementById('heldInvoicePanel').innerText.replace(/\s+/g, ' '));
at(5, 'held list shows the amount and the cashier who held it', /\d+\.\d\d ج\.م/.test(heldTxt) && /منى/.test(heldTxt), heldTxt); await shotN('a6-held');
await mclick('[data-held-delete]'); await page.waitForTimeout(700); await page.keyboard.press('Escape'); await page.waitForTimeout(300); await clickAway();
await goInv();
await page.locator('tr.nova-invoice-row').first().getByRole('button', { name: 'مرتجع' }).click(); await page.waitForTimeout(800); await mclick('#novaRetAll'); await page.waitForTimeout(300);
await page.locator('#novaRetReason').click(); await page.keyboard.type('رجوع العميل', { delay: 50 }); await page.waitForTimeout(400); await mclick('#novaRetOk'); await page.waitForTimeout(1200); if (await page.locator('#novaRetCancel').isVisible().catch(() => false)) { await page.locator('#novaRetCancel').click(); await page.waitForTimeout(500); }
await page.evaluate(() => { const L = window.novaSales.list(); const s = L.slice().reverse().find(x => !window.novaSales.isCancelled(x.id) && !(window.novaSales.returnedQty(x.id) && Object.keys(window.novaSales.returnedQty(x.id)).length)); window.novaSales.cancelSale(s, { reason: 'خطأ في البيع', role: 'manager', by: 'منى', approvedBy: 'د. أحمد' }); });
await page.waitForTimeout(500);
const LG = await logs(); const kinds = [...new Set(LG.map(x => x.kind))];
at(5, 'the log holds line delete, invoice clear, held delete, return and void', ['line', 'clear', 'held', 'return', 'cancel'].every(k => kinds.includes(k)), JSON.stringify(kinds));
at(5, 'every entry has time, cashier name and (for money events) the amount', LG.length >= 5 && LG.every(x => x.at && x.by === 'منى') && ['line', 'clear', 'held', 'return', 'cancel'].every(k => LG.filter(x => x.kind === k).every(x => +x.amount > 0)), JSON.stringify(LG.map(x => [x.kind, x.amount, x.by, (x.at || '').slice(11, 19)])));
await page.locator('#nxActLogBtn').click(); await page.waitForTimeout(800); const lv = await page.evaluate(() => document.getElementById('nxActLog').innerText.replace(/\s+/g, ' '));
at(5, 'owner view (invoices page, «سجل النشاط») lists them with time / cashier / action / item-invoice / amount', /الوقت/.test(lv) && /الكاشير/.test(lv) && /حذف سطر/.test(lv) && /مسح فاتورة/.test(lv) && /حذف فاتورة معلّقة/.test(lv) && /مرتجع/.test(lv) && /إلغاء/.test(lv), lv.slice(0, 600)); await shotN('a6-log');
await page.keyboard.press('Escape'); await page.waitForTimeout(400);

// ---------- A9 reprint
const nlog0 = (await logs()).filter(x => x.kind === 'reprint').length;
await page.locator('tr.nova-invoice-row').first().getByRole('button', { name: 'نسخة' }).click(); await page.waitForTimeout(1000); const rp = await rcpt();
at(8, 'the reprinted receipt is marked «نسخة معاد طباعتها»', rp && rp.copy === 'true' && /نسخة معاد طباعتها/.test(rp.txt), JSON.stringify(rp && [rp.copy, rp.txt.slice(0, 120)])); await shotN('a9-receipt');
const rlog = (await logs()).filter(x => x.kind === 'reprint'); const rl = rlog[rlog.length - 1];
at(8, 'the log gained a reprint entry with invoice number, cashier and time', rlog.length === nlog0 + 1 && rl && rl.ref && rl.by === 'منى' && rl.at, JSON.stringify(rl));
await page.keyboard.press('Escape'); await page.waitForTimeout(400);
await page.locator('#nxActLogBtn').click(); await page.waitForTimeout(700); at(8, 'the log viewer lists «إعادة طباعة»', /إعادة طباعة/.test(await page.evaluate(() => document.getElementById('nxActLog').innerText))); await page.keyboard.press('Escape'); await page.waitForTimeout(300);

// ---------- A7 cashier name
const rows7 = await invRows(); at(6, 'every row of the invoices list shows «الكاشير: <name>»', rows7.length > 0 && rows7.every(r => /الكاشير: منى/.test(r)), rows7.length + ' rows');
await backSale(); at(6, 'the sale header shows the cashier name', /الكاشير: منى/.test(await strip()), await strip());
at(6, 'the receipt shows the cashier', rp && /الكاشير: منى/.test(rp.txt), rp && rp.txt.slice(60, 160));
await page.evaluate(() => localStorage.removeItem('nova-rx-shift-v1')); await page.reload(); await readyAny(); await page.waitForTimeout(1500); await page.evaluate(() => { window.__newest = () => window.novaSales.list().slice().sort((a, b) => String(a.number).localeCompare(String(b.number))).slice(-1)[0]; });
await page.getByRole('button', { name: 'افتح الوردية' }).first().click(); await page.waitForTimeout(700); await page.locator('.nso-amt').fill('500');
const sub = page.locator('.nso-actions button[type=submit]'); const dis0 = await sub.isDisabled(); await page.locator('#nsoWho').click(); await page.keyboard.type('م', { delay: 60 }); const dis1 = await sub.isDisabled();
await sub.click({ force: true, timeout: 1500 }).catch(() => {}); await page.waitForTimeout(500); const shiftNo = await page.evaluate(() => JSON.parse(localStorage.getItem('nova-rx-shift-v1') || 'null'));
await page.keyboard.type('نى', { delay: 60 }); const dis2 = await sub.isDisabled();
at(6, 'opening a shift without a name is impossible (button disabled empty and with 1 char; nothing stored), enabled once a name is typed', dis0 && dis1 && !shiftNo && !dis2, JSON.stringify([dis0, dis1, !!shiftNo, dis2]));
await sub.click(); await page.waitForTimeout(900); await page.waitForTimeout(1500);

// ---------- A8 no suppliers / cost
await fresh(); await openSearch('بنادول'); await page.waitForTimeout(600);
const supp = await page.evaluate(() => ({ btn: [...document.querySelectorAll('button,a,[role=button]')].filter(e => e.getClientRects().length && /الموردين|مورد/.test(e.textContent)).map(e => e.textContent.trim().slice(0, 30)), su: document.querySelectorAll('.su, .su-btn, [data-supplier], #supplierLookup').length, txt: document.querySelector('.pos-root').innerText + ' ' + document.getElementById('suggestionsBox').innerText }));
at(7, 'search rows have no «الموردين» button and no supplier window exists', supp.btn.length === 0 && supp.su === 0, JSON.stringify([supp.btn, supp.su])); await shotN('a8-rows');
at(7, 'no purchase price / cost / profit text on the sale screen or search rows', !/سعر الشراء|تكلفة|التكلفة|ربح|الربح|Cost|Profit/.test(supp.txt));
await page.keyboard.press('Enter'); await page.waitForTimeout(600); const unitInput = await page.evaluate(() => document.querySelectorAll('#invoiceTableBody tr[data-id] input').length);
at(7, 'the receipt carries no cost / profit text', !(await page.evaluate(() => { const r = window.__newest(); window.novaReceipt.reopenSale(r.id || r.number); return false; })) && !/تكلفة|ربح|مورد/.test((await (async () => { await page.waitForTimeout(800); const x = await rcpt(); return x ? x.txt : ''; })()))); await page.keyboard.press('Escape'); await page.waitForTimeout(300);

// ---------- A10 must-not-break
const gAfter = await geoC();
at(9, 'unit price is not editable (only the quantity box is an input in the line)', unitInput === 1, unitInput);
at(9, 'confirm button never moves: empty / with item / after all the dialogs (top, height, left)', gEmpty && gItem && gAfter && [gItem, gAfter].every(g => g.every((v, i) => Math.abs(v - gEmpty[i]) <= 1.5)), JSON.stringify([gEmpty, gItem, gAfter]));
at(9, 'no shift totals / expected cash on the sale screen', !/المتوقع|إجمالي الوردية|Expected cash/.test(await page.evaluate(() => document.querySelector('.pos-root').innerText)));

// ---------- summary
const pts = A9.map(a => a.length > 0 && a.every(Boolean)); const passed = pts.filter(Boolean).length; const base = errors.length === 0; if (!base) console.log('PAGE ERRORS', errors.slice(0, 3));
console.log('RUBRIC (own, not independent): an attack passes only when ALL its asserts hold; 9 items + must-not-break + a clean console.');
console.log(`صاحب الصيدلية R31 (شاشة البيع) at ${W}x${H}: attacks ${passed}/10 [${pts.map(Number).join(',')}] counts [${A9.map(a => a.length).join(',')}] console ${base ? 'clean' : 'ERRORS'}`);
await browser.close(); if (passed < 10 || !base) { console.log('OWNER R31 FAILED'); process.exit(1); } console.log(`OWNER R31 all attacks pass at ${W}x${H}`);
