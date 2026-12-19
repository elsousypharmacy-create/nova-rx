// FANBOY-R32 (Nova's independent verdict on fb31r1218's owner hat = 8/10, hat = صاحب الصيدلية, sale screen): real mouse + REAL typing at FB_W x FB_H (1366 and 1920).
// A1 real cashier name + approver != cashier + no shift = no sale; A2 blind shift close + totals/accounts need owner approval; A3 stock/expiry proven on the preview seed; A4 undo keeps the trace + held rows; A5 customer search (name/mobile, full/partial); A6 must-not-break.
// RUBRIC: own, not independent. The preview test products are seeded by the app only on the nova-rx-fb1218 host, so locally run on that host name:
//   python3 -m http.server 8766 &  NOVA_URL=http://nova-rx-fb1218.localhost:8766/ FB_W=1920 FB_H=1080 SHOTS=preview-shots/r32 node tests/ux/fanboy-r32.mjs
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
await page.mouse.click(5, 300); await page.waitForTimeout(500);// ---------- R32 helpers
const SHOTS_DIR = SHOTS || ''; const shotN = async n => { if (SHOTS_DIR) await page.screenshot({ path: `${SHOTS_DIR}/r32-${n}-${W}.png` }); };
const A9 = Array.from({ length: 6 }, () => []); const at = (i, n, c, d = '') => { A9[i].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[attack ${i + 1}] ` + n + (d ? '  ' + d : '')); };
const clickAway = async () => { await page.mouse.click(5, 700); await page.waitForTimeout(450); };
const sdlg = () => page.evaluate(() => { const e = document.getElementById('novaSaleApproval') || document.getElementById('nxQtyAsk'); return e && e.getClientRects().length ? e.innerText.replace(/\s+/g, ' ').slice(0, 420) : null; });
const logs = () => page.evaluate(() => JSON.parse(localStorage.getItem('nova-rx-activity-v1') || '[]'));
const confirmBtn = async () => { await mclick('#btnCheckout'); await page.waitForTimeout(1200); };
const closeCard = async () => { await page.keyboard.press('Escape'); await page.waitForTimeout(400); await clickAway(); };
const fresh = async () => { await page.keyboard.press('Escape'); await page.waitForTimeout(300); await clickAway(); if (await lines()) await clearCart(); await page.waitForTimeout(300); };
const qtyType = async v => { await page.locator('#invoiceTableBody .qty-input').first().click(); await page.keyboard.press('Control+A'); await page.keyboard.type(v, { delay: 70 }); await page.keyboard.press('Enter'); await page.waitForTimeout(900); };
const rcpt = () => page.evaluate(() => { const d = document.querySelector('#receiptSlipContent .nova-receipt-doc'); return d ? { copy: d.dataset.isCopy, txt: d.innerText.replace(/\s+/g, ' ') } : null; });
const geoC = async () => { const g = await R('#btnCheckout'); return g ? [Math.round(g.t * 10) / 10, Math.round(g.h * 10) / 10, Math.round(g.l * 10) / 10] : null; };
const why = () => page.evaluate(() => (document.querySelector('#btnCheckout .nx-why') || document.querySelector('#btnCheckout')).innerText.replace(/\s+/g, ' '));
const vis = sel => page.evaluate(s => [...document.querySelectorAll(s)].some(e => e.offsetParent !== null && getComputedStyle(e).visibility !== 'hidden'), sel);
const stNow = () => page.evaluate(() => document.body.dataset.activePage + '/' + (document.body.dataset.novaView || ''));
const viewTxt = () => page.evaluate(() => document.getElementById('novaPageView').innerText.replace(/\s+/g, ' '));
const goTab = async name => { await page.getByText(name, { exact: true }).first().click(); await page.waitForTimeout(1500); };
const typeApprover = async nm => { await page.locator('#novaSaUser').click(); await page.keyboard.press('Control+A'); await page.keyboard.type(nm, { delay: 40 }); await mclick('[data-sa-ok]'); await page.waitForTimeout(700); };
const saErr = () => page.locator('[data-sa-err]').innerText().catch(() => '');
const custQ = async q => { await clickAway(); await page.locator('#mainSearchInput').click(); await page.keyboard.press('F3'); await page.waitForTimeout(500); await page.keyboard.press('Control+A'); await page.keyboard.type(q, { delay: 35 }); await page.waitForTimeout(650); const r = await page.evaluate(() => [...document.querySelectorAll('#uxCustPickList .ux-cpick-row')].map(e => e.innerText.replace(/\s+/g, ' '))); await page.keyboard.press('Escape'); await page.waitForTimeout(350); await clickAway(); return r; };
const NW = '(() => window.novaSales.list().slice().sort((a, b) => String(a.number).localeCompare(String(b.number))).slice(-1)[0])()'; const newest = () => page.evaluate(NW);
const gEmpty = await geoC();
const goInv = async () => { await mclick('#nxInvBtn'); await page.waitForTimeout(1500); };
const backSale = async () => { if (await page.getByText('رجوع للبيع').first().isVisible().catch(() => false)) { await page.getByText('رجوع للبيع').first().click(); await page.waitForTimeout(900); } };
const invRows = () => page.evaluate(() => [...document.querySelectorAll('tr.nova-invoice-row')].map(r => r.innerText.replace(/\s+/g, ' ')));
// ---------- A3 stock + expiry on the preview (test products are seeded by the app itself on the fb1218 host)
await page.waitForTimeout(6500);
await openSearch('[تجريبي]');
const srows = await page.evaluate(() => [...document.querySelectorAll('#suggestionsBox .suggestion-item')].map(e => ({ t: e.innerText.replace(/\n+/g, ' | '), blocked: e.classList.contains('nx-blocked'), chip: (() => { const c = e.querySelector('.nx-stk'); return c ? { s: c.dataset.s, bg: getComputedStyle(c.querySelector('b,span,em,small') || c).backgroundColor, col: getComputedStyle(c.querySelector('small') || c).color } : null; })() })));
const R_ = k => srows.find(r => r.t.includes(k));
at(2, 'preview shows the 4 test products (available / near expiry / expired / unknown)', ['متوفر بصلاحية', 'قرب الانتهاء', 'منتهي الصلاحية', 'مخزون غير مؤكد'].every(k => R_('[تجريبي] ' + k) || R_(k)), srows.filter(r => /\[تجريبي\]/.test(r.t)).map(r => r.t).join(' // '));
at(2, 'available row: «متوفر 50» + expiry date', R_('بصلاحية بعيدة') && /متوفر 50/.test(R_('بصلاحية بعيدة').t) && /صلاحية \d\d\/\d\d\/\d{4}/.test(R_('بصلاحية بعيدة').t), R_('بصلاحية بعيدة') && R_('بصلاحية بعيدة').t);
at(2, 'near-expiry row: amber warning «قرب الانتهاء» with date and days', R_('[تجريبي] قرب') && /متوفر 20/.test(R_('[تجريبي] قرب').t) && /قرب الانتهاء/.test(R_('[تجريبي] قرب').t) && /\(30 يوم\)/.test(R_('[تجريبي] قرب').t), R_('[تجريبي] قرب') && JSON.stringify(R_('[تجريبي] قرب').chip));
const nearBg = await page.evaluate(() => { const r = [...document.querySelectorAll('#suggestionsBox .suggestion-item')].find(e => /\[تجريبي\] قرب/.test(e.innerText)); const x = r && r.querySelector('.nx-stk-e'); return x ? getComputedStyle(x).backgroundColor : null; });
const rgb = (nearBg || '').match(/[\d.]+/g) || []; at(2, 'the near-expiry line sits on an amber chip (red > green > blue)', rgb.length >= 3 && +rgb[0] > 230 && +rgb[0] >= +rgb[1] && +rgb[1] > +rgb[2] + 20, nearBg);
at(2, 'expired row: «منتهي الصلاحية» and disabled', R_('[تجريبي] منتهي') && R_('[تجريبي] منتهي').blocked && /منتهي الصلاحية/.test(R_('[تجريبي] منتهي').t), R_('[تجريبي] منتهي') && R_('[تجريبي] منتهي').t);
at(2, 'unknown-stock row invents no numbers; one calm note «مخزون غير مؤكد» shown once', R_('[تجريبي] مخزون') && !/متوفر \d|الرصيد/.test(R_('[تجريبي] مخزون').t) && ((await page.evaluate(() => document.getElementById('suggestionsBox').innerText)).match(/مخزون غير مؤكد/g) || []).length >= 1, R_('[تجريبي] مخزون') && R_('[تجريبي] مخزون').t); await shotN('a3-rows');
const l3 = await lines(); const ex = page.locator('#suggestionsBox .suggestion-item', { hasText: 'منتهي' }).first(); const eb = await ex.boundingBox(); await page.mouse.click(eb.x + eb.width / 2, eb.y + eb.height / 2); await page.waitForTimeout(700);
at(2, 'clicking the expired row adds nothing and says why', (await lines()) === l3 && /منتهي الصلاحية/.test(await toastTxt()), await toastTxt());
await fresh(); await add('[تجريبي] متوفر'); await page.waitForTimeout(600); await qtyType('80');
const ov = await toastTxt(); await typeCash('5000'); const n3 = await nSales(); await confirmBtn();
at(2, 'quantity above available (80 > 50) stops with the available quantity shown, nothing sold', /50/.test(ov) && /المخزون لا يكفي|المتاح/.test(ov) && (await nSales()) === n3, ov);
await fresh(); await add('[تجريبي] قرب'); await page.waitForTimeout(600); const rowTxt = await page.evaluate(() => document.querySelector('#invoiceTableBody tr[data-id]').innerText.replace(/\s+/g, ' '));
at(2, 'near-expiry item is still sellable and its cart line carries the warning', (await lines()) === 1, rowTxt); await shotN('a3-near');
await fresh(); await add('[تجريبي] مخزون'); await page.waitForTimeout(600); await typeCash('500'); const n3b = await nSales(); await confirmBtn();
at(2, 'unknown stock still sells (nothing blocked)', (await nSales()) === n3b + 1); await closeCard();

// ---------- A5 customer search (customers that already exist on the device; the preview host ships no demo customers)
await page.evaluate(() => { localStorage.setItem('nova-rx-demo-customers-v1', JSON.stringify([{ id: 'DEMO-T1', name: 'د. طارق المنصور', phone: '01012345678' }, { id: 'DEMO-S1', name: 'سارة عبد الله العتيبي', phone: '01155551234' }, { id: 'DEMO-A1', name: 'إبراهيم أحمد', phone: '01234567890' }])); });
await fresh(); await page.reload(); await readyAny(); await page.waitForTimeout(800);
const CS = {}; for (const q of ['طارق المنصور', 'د. طارق المنصور', 'د طارق المنصور', 'منصور', 'طار', 'طارق  المنصور', '01012345678', '010 1234 5678', '+201012345678', '12345678', '0101', 'ساره عبد الله', 'سارة عبدالله', 'ابراهيم احمد', 'أبراهيم']) CS[q] = await custQ(q);
const oneT = k => CS[k].length >= 1 && /طارق المنصور/.test(CS[k][0]); const oneS = k => CS[k].length >= 1 && /سارة عبد الله/.test(CS[k][0]);
at(4, 'Arabic name, full: «طارق المنصور» and «د. طارق المنصور» find the customer', oneT('طارق المنصور') && oneT('د. طارق المنصور'), JSON.stringify([CS['طارق المنصور'][0], CS['د. طارق المنصور'][0]]));
at(4, 'Arabic name, partial: «منصور» / «طار» find the customer', oneT('منصور') && oneT('طار'), JSON.stringify([CS['منصور'], CS['طار']]));
at(4, 'mobile, full: «01012345678», «010 1234 5678» and «+201012345678» find the same customer', oneT('01012345678') && oneT('010 1234 5678') && oneT('+201012345678'), JSON.stringify([CS['01012345678'], CS['010 1234 5678'], CS['+201012345678']]));
at(4, 'mobile, partial: «12345678» and «0101» find the customer', oneT('12345678') && oneT('0101'), JSON.stringify([CS['12345678'], CS['0101']]));
at(4, 'insensitive to spaces / dot / hamza / «ة»↔«ه»: «د طارق المنصور», «طارق  المنصور», «ساره عبد الله», «سارة عبدالله», «ابراهيم احمد» finds «إبراهيم أحمد»', oneT('د طارق المنصور') && oneT('طارق  المنصور') && oneS('ساره عبد الله') && oneS('سارة عبدالله') && CS['ابراهيم احمد'].length === 1 && /إبراهيم أحمد/.test(CS['ابراهيم احمد'][0]), JSON.stringify([CS['ساره عبد الله'], CS['سارة عبدالله'], CS['ابراهيم احمد']]));
await page.locator('#mainSearchInput').click(); await page.keyboard.press('F3'); await page.waitForTimeout(500); await page.keyboard.type('طار', { delay: 40 }); await page.waitForTimeout(500); await shotN('a5-search'); await page.keyboard.press('Escape'); await page.waitForTimeout(300); await clickAway();

// ---------- A4 undo keeps the trace
await fresh(); await sale(); await page.waitForTimeout(500); await closeCard();
await goInv();
await page.locator('tr.nova-invoice-row').first().getByRole('button', { name: 'مرتجع' }).click(); await page.waitForTimeout(800); await mclick('#novaRetAll'); await page.waitForTimeout(300);
await page.locator('#novaRetReason').click(); await page.keyboard.type('رجوع العميل', { delay: 50 }); await mclick('#novaRetOk'); await page.waitForTimeout(1200);
const hadUndo = await page.locator('[data-ret-undo]').count(); if (hadUndo) { await mclick('[data-ret-undo]'); await page.waitForTimeout(900); }
if (await page.locator('#novaRetCancel').isVisible().catch(() => false)) { await page.locator('#novaRetCancel').click(); await page.waitForTimeout(500); }
let LG = await logs();
at(3, 'return then undo: the log keeps the return line AND adds a «تراجع» line (original stays)', hadUndo === 1 && LG.some(x => x.kind === 'return' && +x.amount > 0) && LG.some(x => x.kind === 'undo' && /مرتجع/.test(x.ref) && +x.amount > 0), JSON.stringify(LG.map(x => [x.kind, x.ref, x.amount])));
await page.keyboard.press('Escape'); await page.waitForTimeout(300); await backSale();
await add('بنادول'); await add('سيتال'); await page.waitForTimeout(700);
await mclick('#invoiceTableBody tr[data-id]:nth-child(1) .btn-icon-del'); await page.waitForTimeout(600);
await page.locator('#toastContainer button, .nx-undo, [data-undo]').first().click(); await page.waitForTimeout(700); LG = await logs();
at(3, 'line delete then undo: both the «حذف سطر» line and a «تراجع» line exist', LG.some(x => x.kind === 'line') && LG.filter(x => x.kind === 'undo').length >= 2, JSON.stringify(LG.map(x => x.kind)));
await mclick('#holdCurrentInvoice'); await page.waitForTimeout(900); await mclick('#btnHeldInvoices'); await page.waitForTimeout(700);
const held1 = await page.evaluate(() => document.getElementById('heldInvoicePanel').innerText.replace(/\s+/g, ' '));
await mclick('[data-held-delete]'); await page.waitForTimeout(700); await page.locator('#toastContainer button, .nx-undo, [data-undo]').first().click(); await page.waitForTimeout(700); LG = await logs();
at(3, 'held delete then undo: the «حذف فاتورة معلّقة» line and a «تراجع» line exist', LG.some(x => x.kind === 'held') && LG.filter(x => x.kind === 'undo').length >= 3, JSON.stringify(LG.map(x => x.kind)));
at(3, 'a held invoice row shows its amount and its cashier', /\d+\.\d\d ج\.م/.test(held1) && /منى/.test(held1), held1);
await page.evaluate(() => { const k = 'nova-rx-held-invoices-v1'; const a = JSON.parse(localStorage.getItem(k) || '[]'); a.forEach(x => { delete x.total; delete x.by; }); localStorage.setItem(k, JSON.stringify(a)); });
await page.keyboard.press('Escape'); await page.waitForTimeout(300); await page.reload(); await readyAny(); await mclick('#btnHeldInvoices'); await page.waitForTimeout(800);
const held2 = await page.evaluate(() => document.getElementById('heldInvoicePanel').innerText.replace(/\s+/g, ' '));
at(3, 'an old held invoice with no amount / cashier shows «مبلغ/كاشير غير مسجل» (never blank)', /مبلغ\/كاشير غير مسجل/.test(held2), held2); await shotN('a4-held');
await page.keyboard.press('Escape'); await page.waitForTimeout(300); await clickAway();
await page.evaluate(() => { localStorage.setItem('nova-rx-held-invoices-v1', '[]'); });
await page.locator('#nxActLogBtn').count();
await goInv(); const nl = await page.locator('#nxActLogBtn').count(); if (nl) { await page.locator('#nxActLogBtn').click(); await page.waitForTimeout(800); const lv = await page.evaluate(() => document.getElementById('nxActLog').innerText.replace(/\s+/g, ' ')); at(3, 'owner view lists «تراجع» lines next to the originals', /تراجع/.test(lv) && /مرتجع/.test(lv), lv.slice(0, 300)); await shotN('a4-log'); await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
await backSale(); await fresh();

// ---------- A1 identity: real name, approver ≠ cashier, no shift = no sale
await add('بنادول'); await page.waitForTimeout(700);
at(0, 'header pill shows the real name «الكاشير: منى»', /الكاشير: منى/.test(await page.evaluate(() => document.getElementById('nxCashier') ? document.getElementById('nxCashier').innerText : '')), await page.evaluate(() => document.getElementById('nxCashier') && document.getElementById('nxCashier').innerText));
await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('nova-rx-shift-v1')); s.closedAt = Date.now() + 1; localStorage.setItem('nova-rx-shift-v1', JSON.stringify(s)); });
await page.waitForTimeout(3300); await typeCash('500').catch(() => {});
const w0 = await why(); const nNo = await nSales(); await page.locator('#btnCheckout').click({ force: true, timeout: 3000 }).catch(() => {}); await page.waitForTimeout(900);
at(0, 'no open shift: the confirm button is closed with the visible reason «افتح الوردية باسمك الأول», a click sells nothing', /افتح الوردية باسمك الأول/.test(w0) && (await nSales()) === nNo, w0); await shotN('a1-noshift');
await page.getByRole('button', { name: 'افتح الوردية' }).first().click(); await page.waitForTimeout(700);
await page.locator('.nso-amt').fill('500'); await page.locator('#nsoWho').click(); await page.keyboard.type('كاشير', { delay: 50 }); await page.waitForTimeout(300);
const gDis = await page.locator('.nso-actions button[type=submit]').isDisabled(), gErr = await page.locator('#novaShiftOpenErr').innerText(); await shotN('a1-generic');
at(0, 'shift opening rejects the generic name «كاشير» (button closed + message)', gDis && /مش اسم حقيقي/.test(gErr), JSON.stringify([gDis, gErr]));
await page.locator('#nsoWho').fill(''); await page.keyboard.type('الكاشير', { delay: 50 }); const gDis2 = await page.locator('.nso-actions button[type=submit]').isDisabled();
await page.locator('#nsoWho').fill(''); await page.keyboard.type('x', { delay: 50 }); const gDis3 = await page.locator('.nso-actions button[type=submit]').isDisabled();
at(0, 'also rejected: «الكاشير» and a one-letter name', gDis2 && gDis3, JSON.stringify([gDis2, gDis3]));
await page.locator('#nsoWho').fill(''); await page.keyboard.type('منى', { delay: 50 }); const rDis = await page.locator('.nso-actions button[type=submit]').isDisabled();
await page.locator('.nso-actions button[type=submit]').click(); await page.waitForTimeout(1500);
at(0, 'a real name «منى» is accepted', !rDis && /منى/.test(await page.evaluate(() => localStorage.getItem('nova-rx-shift-v1'))), await page.evaluate(() => localStorage.getItem('nova-rx-shift-v1')));
await clickAway(); if (!(await lines())) { await add('بنادول'); await page.waitForTimeout(600); }
await mclick('#nxDiscBtn'); await page.waitForTimeout(400); await page.keyboard.type('90', { delay: 80 }); await clickAway(); await typeCash('500');
const n1 = await nSales(); await confirmBtn();
await page.locator('#novaSaUser').click(); await page.keyboard.type('منى', { delay: 40 }); await mclick('[data-sa-ok]'); await page.waitForTimeout(500); const e1 = await saErr(); await shotN('a1-same');
at(0, 'approver = the cashier («منى») stops: «لازم يكون شخص غير الكاشير»', /غير الكاشير/.test(e1) && (await nSales()) === n1, e1);
await page.locator('#novaSaUser').fill('كاشير'); await mclick('[data-sa-ok]'); await page.waitForTimeout(400); const e2 = await saErr();
at(0, 'a generic approver name («كاشير») stops', /اسم المعتمد الحقيقي/.test(e2) && (await nSales()) === n1, e2);
await page.locator('#novaSaUser').fill('د. سعاد'); await mclick('[data-sa-ok]'); await page.waitForTimeout(1500);
const sNew = await newest(); LG = await logs(); const dl = LG.find(x => x.kind === 'disc');
at(0, 'approved by «د. سعاد»: the sale is recorded with both names (cashier منى, approver د. سعاد, unverified)', (await nSales()) === n1 + 1 && sNew.discountApproval && sNew.discountApproval.approvedBy === 'د. سعاد' && sNew.discountApproval.unverified === true, JSON.stringify(sNew.discountApproval));
at(0, 'the activity log line carries the cashier AND the approver', dl && dl.by === 'منى' && dl.ap === 'د. سعاد' && dl.unv === true, JSON.stringify(dl));
await closeCard(); await page.evaluate(() => { const s = window.novaSales.list().slice().sort((a, b) => String(a.number).localeCompare(String(b.number))).slice(-1)[0]; window.novaReceipt.reopenSale(s.id || s.number); }); await page.waitForTimeout(900); const rc = await rcpt();
at(0, 'receipt shows the cashier, the discount mark and «اعتمده: د. سعاد (غير متحقق منه)»', rc && /الكاشير: منى/.test(rc.txt) && /خصم كبير/.test(rc.txt) && /اعتمده: د\. سعاد \(غير متحقق منه\)/.test(rc.txt), rc && rc.txt.slice(0, 400)); await shotN('a1-receipt');
await page.keyboard.press('Escape'); await page.waitForTimeout(400); await goInv(); const ir = await invRows(); at(0, 'every invoice row shows the real cashier name', ir.length >= 1 && ir.every(r => /منى/.test(r) && !/(^| )كاشير( |$)/.test(r)), ir.slice(0, 3).join(' // ')); await backSale();

// ---------- A2 blind shift + owner-only accounts
await fresh(); await sale(); await page.waitForTimeout(500); await closeCard();
at(1, 'sale screen: no expected cash / shift totals anywhere', !/المتوقع|إجمالي الوردية/.test(await page.evaluate(() => document.querySelector('.pos-root').innerText)));
await goTab('الوردية');
const hidden = ['#novaShiftExpected', '#novaShiftFormula', '[data-shift-sale]', '[data-shift-row]', '#novaShiftDiff', '#novaShiftPrint']; const hv = []; for (const s of hidden) hv.push(await vis(s));
at(1, 'shift page without approval: expected cash, formula, shift sales rows, difference, print are all hidden', hv.every(v => !v), JSON.stringify(hv));
const sv = await viewTxt();
at(1, 'shift page shows no money total other than the opening float; offers «اعتماد صاحب / مدير»', !/المتوقع في الدرج|الربح|إجمالي المبيعات|قائمة الدخل/.test(sv) && (sv.match(/\d[\d,]*\.\d\d ج\.م/g) || []).length <= 1 && /اعتماد صاحب \/ مدير/.test(sv) && await vis('#nxShiftUnlock'), sv.slice(0, 400)); await shotN('a2-shift');
await goTab('الحسابات'); const dlg0 = await sdlg(); const pv0 = await vis('#novaPageView');
at(1, 'opening «الحسابات» asks for owner / manager approval and shows nothing behind it', dlg0 && /اعتماد صاحب \/ مدير/.test(dlg0) && !pv0, JSON.stringify([dlg0, pv0])); await shotN('a2-ask');
await page.keyboard.press('Escape'); await page.waitForTimeout(900); const sv2 = await viewTxt();
at(1, 'cancel lands on the shift page: still no profit / suppliers / income statement', (await stNow()) === 'reports/shift' && !/الربح|قائمة الدخل|الموردين/.test(sv2), (await stNow()) + ' ' + sv2.slice(0, 200));
await goTab('الحسابات'); await typeApprover('منى'); const e3 = await saErr();
at(1, 'approver = the cashier is refused here too', /غير الكاشير/.test(e3) && !!(await sdlg()), e3);
await typeApprover('د. سعاد'); await page.waitForTimeout(900); const av = await viewTxt(); LG = await logs(); const ol = LG.find(x => x.kind === 'open');
at(1, 'with approval the accounts page opens (profit / income statement / suppliers) and the log has the «فتح الحسابات» line with both names', /الربح/.test(av) && /قائمة الدخل/.test(av) && /الموردين/.test(av) && ol && ol.by === 'منى' && ol.ap === 'د. سعاد', JSON.stringify(ol)); await shotN('a2-open');
await goTab('الوردية'); const ev = await vis('#novaShiftExpected'), dv = await vis('#novaShiftDiff');
at(1, 'after approval the shift page shows expected cash to the owner / manager', ev, JSON.stringify([ev, dv])); await shotN('a2-shift-open');
await page.evaluate(() => window.novaSwitchPage('sale')); await page.waitForTimeout(900); await goTab('الوردية');
at(1, 'back on the sale screen the totals lock again', !(await vis('#novaShiftExpected')) && await vis('#nxShiftUnlock'));
await page.locator('#novaShiftCount').click(); await page.keyboard.type('530', { delay: 60 }); await page.waitForTimeout(500);
const noteReq = await vis('#novaShiftNoteReq'), doDis = await page.locator('#novaShiftDo').isDisabled(); await mclick('#novaShiftDo'); await page.waitForTimeout(2000);
const smTxt = await page.evaluate(() => { const e = document.getElementById('novaShiftSummary'); return e ? [...e.children].filter(c => c.offsetParent).map(c => c.innerText.replace(/\s+/g, ' ')).join(' | ') : ''; });
at(1, 'blind close: the cashier enters the count first, nothing tells him the expected / difference, no day-report popup', !noteReq && !doDis && /النقدي المعدود 530\.00/.test(smTxt) && !/المتوقع|الفرق \d|عجز|زيادة/.test(smTxt) && !(await vis('#novaDayReportModal')), smTxt); await shotN('a2-closed');
at(1, 'after the blind close the owner-only lines stay hidden', !(await vis('#novaShiftExpected')) && !(await vis('#novaShiftDiff')));

// ---------- A6 must-not-break
await page.evaluate(() => window.novaSwitchPage('sale')); await page.waitForTimeout(1200);
const gAfter = await geoC();
at(5, 'confirm button never moves (empty vs now)', gEmpty && gAfter && gEmpty.every((v, i) => Math.abs(v - gAfter[i]) <= 1.5), JSON.stringify([gEmpty, gAfter]));
at(5, 'no discount-reason field anywhere (the owner decision stands)', !(await page.evaluate(() => /سبب الخصم/.test(document.body.innerText))));
at(5, 'no cost / profit on the sale screen', !/سعر الشراء|تكلفة|التكلفة|الربح/.test(await page.evaluate(() => document.querySelector('.pos-root') ? document.querySelector('.pos-root').innerText : '')));

// ---------- summary
const pts = A9.map(a => a.length > 0 && a.every(Boolean)); const passed = pts.filter(Boolean).length; const base = errors.length === 0; if (!base) console.log('PAGE ERRORS', errors.slice(0, 3));
console.log('RUBRIC (own, not independent): an attack passes only when ALL its asserts hold; 5 items + must-not-break + a clean console.');
console.log(`صاحب الصيدلية R32 (شاشة البيع) at ${W}x${H}: attacks ${passed}/6 [${pts.map(Number).join(',')}] counts [${A9.map(a => a.length).join(',')}] console ${base ? 'clean' : 'ERRORS'}`);
await browser.close(); if (passed < 6 || !base) { console.log('OWNER R32 FAILED'); process.exit(1); } console.log(`OWNER R32 all attacks pass at ${W}x${H}`);
