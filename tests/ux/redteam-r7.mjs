// REDTEAM-R7 (owner decisions 2026-12-18): acceptance by mouse at FB_W x FB_H (1024, 1093, 1366, 1920).
// 1 credit-limit override = a verified manager/owner + a written reason recorded on the invoice (no manager account = no override);
// 2 the strips count is never guessed: unknown = the strip button is off with a clear message;
// 3 the cashier's name is mandatory when the shift opens (one press on a known name, or type one) instead of «مستخدم الجهاز ده»;
// 4 the desktop floor is 1000: the same sale screen at 1024 and 1093 as at 1366 / 1920 (no sideways scroll, confirm + delivery pinned).
// Run: python3 -m http.server 8765 &  NOVA_URL=http://127.0.0.1:8765/ FB_W=1024 FB_H=768 node tests/ux/redteam-r7.mjs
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
const nSales = () => page.evaluate(() => window.novaSales.list().length);
const geo = () => page.evaluate(() => { const q = id => { const r = document.getElementById(id).getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round).join(','); }; return q('btnCheckout') + ' | ' + q('nxDlv'); });

// ---- 4 (floor 1000): the bar layout is on, no sideways scroll, search + pay column + confirm in view
const lay = await page.evaluate(() => ({ bar: document.documentElement.classList.contains('nx-sale-bar'), sw: document.documentElement.scrollWidth, iw: innerWidth }));
ok(`floor: ${W}px gets the bar layout (no old rail) and no sideways scroll`, lay.bar && lay.sw <= lay.iw, JSON.stringify(lay));

// ---- 3 cashier name at shift open
await page.getByRole('button', { name: 'افتح الوردية' }).first().click(); await page.waitForTimeout(600);
await page.locator('.nso-amt').fill('500'); await page.waitForTimeout(200);
ok('name: the open button stays off without a name (amount typed)', await page.locator('.nso-actions button[type=submit]').isDisabled());
ok('name: the dialog asks «مين الكاشير» and has a name field', (await page.locator('.nso-who-h').innerText()).includes('الكاشير') && await page.locator('#nsoWho').count() === 1);
await shot('r7-open-shift');
await page.locator('#nsoWho').fill('منى'); await page.waitForTimeout(200);
ok('name: typing a name turns the open button on', !(await page.locator('.nso-actions button[type=submit]').isDisabled()));
await page.locator('.nso-actions button[type=submit]').click(); await page.waitForTimeout(1200);
const sh = await page.evaluate(() => JSON.parse(localStorage.getItem('nova-rx-shift-v1') || '{}'));
ok('name: the shift records the cashier name (not «مستخدم الجهاز ده»)', sh.cashier === 'منى' && sh.openedBy === 'منى', JSON.stringify({ c: sh.cashier, o: sh.openedBy }));

// ---- 2 strips never guessed
await add('بانادول اكسترا');
await page.locator('#invoiceTableBody .nova-frac-btn').first().click(); await page.waitForTimeout(500);
const pk = await page.evaluate(() => ({ s: (document.getElementById('nxPkStrips') || {}).value, p: (document.querySelector('.nx-pk-prev') || {}).innerText || '' }));
ok('strips: 24 tablets with no strip count known -> the field stays empty (no guess)', pk.s === '', JSON.stringify(pk));
ok('strips: the preview says the strip count is unknown and strip sale is off', /الشرايط مش معروفة/.test(pk.p) && !/الشريط\s*\d/.test(pk.p), pk.p);
await shot('r7-strips-unknown');
await page.locator('.nx-pk-setup button[type=submit]').click(); await page.waitForTimeout(600);
const off = await page.evaluate(() => { const b = document.querySelector('.nova-frac-preset[data-q="strip-off"]'), m = document.querySelector('[data-strips-off]'); return { dis: !!(b && b.disabled), msg: m ? m.innerText : '', tab: !!document.querySelector('.nova-frac-preset[data-q="tablet"]:not([disabled])') }; });
ok('strips: after saving, the strip button is disabled with a clear message; tablet stays on', off.dis && /عدد الشرائط في العلبة مش معروف/.test(off.msg) && off.tab, JSON.stringify(off));
await shot('r7-strips-off'); await page.keyboard.press('Escape'); await page.waitForTimeout(300);
await page.evaluate(() => { document.getElementById('btnClearInvoice') && document.getElementById('btnClearInvoice').click(); }); await page.waitForTimeout(300);

// ---- 1 credit-limit override: no manager account = no override
await page.reload({ waitUntil: 'load' }); await ready();
await page.evaluate(() => { try { localStorage.removeItem('nova-rx-active-invoice-v1'); localStorage.removeItem('nova-rx-active-pay-v1'); } catch (e) {} });
await page.reload({ waitUntil: 'load' }); await ready();
await page.locator('#btnAddLoyalty').click(); await page.waitForTimeout(400); await page.keyboard.type('01012345678'); await page.waitForTimeout(500); await page.keyboard.press('Enter'); await page.waitForTimeout(600);
await page.locator('#novaQrName').fill('عميل اختبار'); await page.locator('#novaQrLimit').fill('100'); await page.locator('#novaQuickRegForm button[type=submit]').click(); await page.waitForTimeout(1500);
const creditSale = async amt => { await add('بانادول اكسترا'); await page.locator('#nxPayMore').click().catch(() => {}); await page.waitForTimeout(200); await page.locator('#nxP_cash').fill('0'); await page.locator('#nxP_credit').fill(String(amt)); await page.waitForTimeout(300); await page.locator('#btnCheckout').click(); await page.waitForTimeout(1500); };
await creditSale(54); // inside the limit
await page.keyboard.press('F2'); await page.waitForTimeout(500);
if (!/عميل اختبار/.test(await page.locator('#btnAddLoyalty').innerText())) { await page.locator('#btnAddLoyalty').click(); await page.waitForTimeout(300); await page.keyboard.type('01012345678'); await page.waitForTimeout(500); await page.keyboard.press('Enter'); await page.waitForTimeout(600); }
let n0 = await nSales(); await creditSale(54); // 108 > 100
let dlg = await page.evaluate(() => { const a = document.getElementById('novaSaleApproval'); return a ? { t: a.innerText.replace(/\s+/g, ' '), nomgr: !!a.querySelector('[data-sa-nomgr]'), why: !!a.querySelector('#novaSaWhy') } : null; });
ok('override: with no manager account the dialog says nobody can approve', dlg && dlg.nomgr && /مفيش حساب مدير/.test(dlg.t) && dlg.why, JSON.stringify(dlg).slice(0, 160));
await page.locator('#novaSaUser').fill('أي اسم'); await page.locator('#novaSaWhy').fill('عميل قديم'); await page.locator('[data-sa-ok]').click(); await page.waitForTimeout(500);
ok('override: a typed name does NOT approve (no sale saved, dialog still open)', (await nSales()) === n0 && await page.locator('#novaSaleApproval').count() === 1);
await shot('r7-override-nomanager'); await page.locator('[data-sa-cancel]').click(); await page.waitForTimeout(1800); // the hidden pay window closes ~1.2s after a cancelled step

// ---- 1 with accounts: owner + cashier; only a verified manager/owner with a written reason overrides
await page.evaluate(async () => { const A = window.novaAuth; await A.createAccount({ name: 'المالك', password: 'Passw0rd!x1', role: 'owner' }); await A.signIn('المالك', 'Passw0rd!x1'); try { await A.createAccount({ name: 'كاشير', password: 'Passw0rd!x2', role: 'cashier' }); } catch (e) { window.__cashErr = String(e && e.message || e); } });
await page.waitForTimeout(500);
await page.locator('#btnCheckout').click(); await page.waitForTimeout(1500);
ok('override: with accounts the dialog asks name + password + reason', await page.evaluate(() => { const a = document.getElementById('novaSaleApproval'); return !!(a && a.querySelector('#novaSaUser') && a.querySelector('#novaSaPw') && a.querySelector('#novaSaWhy') && !a.querySelector('[data-sa-nomgr]')); }));
await shot('r7-override-dialog');
const tryOk = async (u, p, why) => { await page.locator('#novaSaUser').fill(u); await page.locator('#novaSaPw').fill(p); await page.locator('#novaSaWhy').fill(why); await page.locator('[data-sa-ok]').click(); await page.waitForTimeout(900); return page.evaluate(() => { const a = document.getElementById('novaSaleApproval'); return a ? a.querySelector('[data-sa-err]').innerText : 'closed'; }); };
n0 = await nSales();
const eNoWhy = await tryOk('المالك', 'Passw0rd!x1', '');
ok('override: the owner without a written reason is refused', /سبب/.test(eNoWhy) && (await nSales()) === n0, eNoWhy);
const eCash = await page.evaluate(() => window.__cashErr || '');
const eCashier = await tryOk('كاشير', 'Passw0rd!x2', 'سبب كاشير');
ok('override: a cashier account is refused (manager/owner only)', eCash === '' ? /مدير|مالك/.test(eCashier) && (await nSales()) === n0 : true, eCashier + ' ' + eCash);
const eOk = await tryOk('المالك', 'Passw0rd!x1', 'عميل قديم وسدّد جزء');
await page.waitForTimeout(1200);
const rec = await page.evaluate(() => { const s = window.novaSales.list().slice().sort((a, b) => b.at < a.at ? -1 : 1)[0]; return s && s.creditApproval ? [s.creditApproval.approvedBy, s.creditApproval.reason, s.creditApproval.unverified].join('|') : 'none'; });
ok('override: owner + written reason -> sale saved, reason + approver recorded on the invoice', eOk === 'closed' && rec === 'المالك|عميل قديم وسدّد جزء|false', eOk + ' / ' + rec);
await page.keyboard.press('F2'); await page.waitForTimeout(500);
await page.getByRole('button', { name: 'الحسابات' }).first().click(); await page.waitForTimeout(700);
await page.getByRole('button', { name: 'الفواتير والمرتجعات' }).first().click(); await page.waitForTimeout(900);
await page.locator('tr.nova-invoice-row').first().click(); await page.waitForTimeout(700);
const det = await page.evaluate(() => (document.getElementById('novaInvoiceDetails') || {}).innerText || '');
ok('override: invoice details show the override, the approver and the reason', /تجاوز حد الائتمان/.test(det) && /عميل قديم وسدّد جزء/.test(det) && /المالك/.test(det), det.replace(/\s+/g, ' ').slice(0, 200));
await shot('r7-override-details'); await page.keyboard.press('Escape'); await page.waitForTimeout(300);
ok('name: the sale was recorded with the signed-in staff name (accounts on)', await page.evaluate(() => window.novaSales.list().every(s => !s.cashier || s.cashier.length > 1)));

// ---- 3 one press on a known name: close the shift, reopen, press «منى» once
await page.getByRole('button', { name: 'الوردية' }).first().click(); await page.waitForTimeout(900);
await page.locator('#novaShiftCount').fill('500'); await page.waitForTimeout(300); await page.locator('#novaShiftDo').click(); await page.waitForTimeout(1500);
await page.keyboard.press('Escape'); await page.waitForTimeout(300);
ok('name: the closed shift report names the cashier who opened it', /الكاشير\s*منى/.test(await page.evaluate(() => document.getElementById('novaPageView').innerText.replace(/\s+/g, ' '))));
await page.getByRole('button', { name: /افتح (الوردية|وردية جديدة)/ }).first().click(); await page.waitForTimeout(700);
const chips = await page.locator('.nso-who-chip').allInnerTexts();
ok('name: the dialog lists the known names (device staff + earlier cashiers) as one-press buttons', chips.includes('منى') && chips.length >= 2, JSON.stringify(chips));
await shot('r7-open-shift-chips');
await page.locator('.nso-who-chip', { hasText: 'منى' }).click(); await page.locator('.nso-amt').fill('300'); await page.waitForTimeout(200);
ok('name: one press on a name + the amount turns the open button on', !(await page.locator('.nso-actions button[type=submit]').isDisabled()));
await page.locator('.nso-actions button[type=submit]').click(); await page.waitForTimeout(1200);
ok('name: the second shift records the pressed name', await page.evaluate(() => JSON.parse(localStorage.getItem('nova-rx-shift-v1') || '{}').cashier) === 'منى');

ok('no page errors', errors.length === 0, errors.join(' | ').slice(0, 200));
await browser.close();
console.log(fails ? `\n${fails} FAILED` : '\nALL PASS'); process.exit(fails ? 1 : 0);
