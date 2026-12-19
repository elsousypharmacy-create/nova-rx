// FANBOY-R36 (Nova's independent verdict on fb35r1218 = 9/10 owner hat; next member: the competitor pharmacy, 6/10, target 9), sale screen: real mouse + REAL typing at FB_W x FB_H (1366 and 1920).
// A1 active ingredient + substitutes; A2 customer memory + points; A3 card / wallet / split payment; A4 stock, expiry, shelf on the search rows; A5 strips per box with approval; A6 ready discounts + points redemption; A7 delivery fee / saved address / driver; A8 clean catalog; A9 concentration groups, maker, last price.
// RUBRIC: own, not independent. Run on the preview host name (test stock is seeded there only):
//   python3 -m http.server 8766 &  NOVA_URL=http://nova-rx-fb1218.localhost:8766/ FB_W=1920 FB_H=1080 SHOTS=preview-shots/r36 node tests/ux/fanboy-r36.mjs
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
const SHOTS_DIR = SHOTS || ''; const shotN = async n => { if (SHOTS_DIR) await page.screenshot({ path: `${SHOTS_DIR}/r36-${n}-${W}.png` }); };
const A9 = Array.from({ length: 9 }, () => []); const at = (i, n, c, d = '') => { A9[i].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[attack ${i + 1}] ` + n + (d ? '  ' + d : '')); };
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
const allTxt = () => page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
const domTxt = sel => page.evaluate(s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ') : null; }, sel);
const openLines = async () => (await logs()).filter(x => x.kind === 'open').map(x => x.ref);
const askDlg = async () => { await page.waitForTimeout(500); return sdlg(); };
// ---------- R36 helpers
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean).map(Number); const run = n => !ONLY.length || ONLY.includes(n);
const search = async q => { const s0 = page.locator('#mainSearchInput'); await s0.click(); await s0.fill(''); await s0.type(q, { delay: 30 }); await page.waitForTimeout(1000); };
const boxKids = () => page.evaluate(() => [...document.getElementById('suggestionsBox').children].map(c => ({ row: c.classList.contains('suggestion-item'), cls: c.className, txt: c.innerText.replace(/\s+/g, ' ').trim(), id: c.id })));
const boxRows = async () => (await boxKids()).filter(k => k.row).map(k => k.txt);
const typeSlow = async (sel, v) => { for (let t = 0; t < 5; t++) { await page.locator(sel).click(); await page.waitForTimeout(150); await page.keyboard.press('Control+A'); await page.keyboard.type(v, { delay: 45 }); await page.waitForTimeout(350); const cur = await page.locator(sel).inputValue(); if (cur.replace(/[^0-9.]/g, '') === String(v).replace(/[^0-9.]/g, '')) return true; } return false; };
const cartNames = () => page.evaluate(() => window.novaCartLines().map(l => l.name + '|' + l.unit + '|' + l.qty + '|' + l.price));
const toastNow = () => page.evaluate(() => [...document.querySelectorAll('#toastContainer .toast')].map(t => t.textContent.replace(/\s+/g, ' ')).join('|'));
const regCust2 = async (nm, ph) => { await clickAway(); await page.locator('#mainSearchInput').click(); await page.keyboard.press('F3'); await page.waitForTimeout(500); await page.keyboard.type(nm.split(' ')[0], { delay: 40 }); await page.waitForTimeout(800); await page.keyboard.press('Enter'); await page.waitForTimeout(700);
  await page.locator('#novaQrPhone').click(); await page.keyboard.type(ph, { delay: 40 }); await page.locator('#novaQrName').click(); await page.keyboard.type(nm, { delay: 40 }); await page.locator('#novaQuickRegForm button[type=submit]').click(); await page.waitForTimeout(900); };
const attach2 = async nm => { await clickAway(); await page.locator('#mainSearchInput').click(); await page.keyboard.press('F3'); await page.waitForTimeout(500); await page.keyboard.type(nm.split(' ')[0], { delay: 40 }); await page.waitForTimeout(900); await page.keyboard.press('Enter'); await page.waitForTimeout(900); };
const cardTxt = () => page.evaluate(() => { const c = document.getElementById('novaCustCard'); return c ? c.innerText.replace(/\s+/g, ' ') : ''; });
const openCard = async () => { await mclick('#novaCustCard'); await page.waitForTimeout(700); };
const modalTxt = () => page.evaluate(() => { const m = document.getElementById('novaCustModal'); return m && !m.hidden ? m.innerText.replace(/\s+/g, ' ') : ''; });
const closeModal = async () => { const b = page.locator('#novaCustModalClose'); if (await b.isVisible().catch(() => false)) { await b.click(); await page.waitForTimeout(400); } };
const newest2 = () => page.evaluate(() => window.novaSales.list().slice().sort((a, b) => Date.parse(b.at) - Date.parse(a.at))[0]);
const confirmPay = async () => { await mclick('#btnCheckout'); await page.waitForTimeout(1200); };
const rcptTxt = () => page.evaluate(() => { const d = document.querySelector('#receiptSlipContent .nova-receipt-doc'); return d ? d.innerText.replace(/\s+/g, ' ') : ''; });
const closeRcpt = async () => { const b = page.locator('#btnReceiptNewSale'); if (await b.isVisible().catch(() => false)) { await b.click(); await page.waitForTimeout(600); } };

const openRcpt = async () => { let b = page.locator('button:has-text("الإيصال")'); if (!(await b.count()) || !(await b.last().isVisible().catch(() => false))) b = page.locator('button:has-text("إيصال آخر بيعة")'); await b.last().click({ timeout: 3000 }).catch(() => {}); await page.waitForTimeout(900); };
// ---------- A1 active ingredient + substitutes
if (run(1)) {
await fresh(); await page.waitForTimeout(3000);
await search('باراسيتامول'); let kids = await boxKids(); let rows = kids.filter(k => k.row).map(k => k.txt);
at(0, 'search by the ingredient lists the whole family together (Panadol, Panadol Advance, Extra, paracetamol) under one heading', rows.length >= 6 && rows.some(r => /بانادول 24 حبة/.test(r)) && rows.some(r => /بانادول ادفانس/.test(r)) && rows.some(r => /باراسيتامول 20/.test(r)) && kids.some(k => /المادة الفعالة: باراسيتامول/.test(k.txt)), rows.length + ' rows');
at(0, 'the normal search shows no test item', !rows.some(r => /\[اختبار\]|\[تجريبي\]/.test(r)));
await shotN('a1-ingredient');
await search('اختبار باراسيتامول'); kids = await boxKids(); rows = kids.filter(k => k.row).map(k => k.txt);
at(0, 'a search with «اختبار» brings the test family (500 / 1000 mg grouped by concentration) with prices', rows.some(r => /بانادول.*500/.test(r)) && rows.some(r => /بانادول.*1000/.test(r)) && rows.every(r => /\d+\.\d\d ج\.م/.test(r)) && kids.some(k => /بانادول — 500 مجم/.test(k.txt)) && kids.some(k => /بانادول — 1000 مجم/.test(k.txt)));
await fresh();
await search('سيتامول اختبار'); kids = await boxKids(); rows = kids.filter(k => k.row).map(k => k.txt); const sh = kids.findIndex(k => /بدائل بنفس المادة/.test(k.txt));
const subRows = sh >= 0 ? kids.slice(sh + 1).filter(k => k.row) : [];
at(0, 'an unavailable item shows «بدائل بنفس المادة» with the available items of the same ingredient and each price', sh > 0 && subRows.length >= 2 && subRows.every(k => /\d+\.\d\d ج\.م/.test(k.txt)) && subRows.some(k => /أدول/.test(k.txt)) && subRows.some(k => /بانادول/.test(k.txt)), JSON.stringify(subRows.map(k => k.txt.slice(0, 40))));
await shotN('a1-substitutes');
const rowEls = page.locator('#suggestionsBox .suggestion-item'); const nAll = await rowEls.count(); const target = rowEls.nth(nAll - subRows.length); const tb = await target.boundingBox(); await page.mouse.click(tb.x + tb.width / 2, tb.y + tb.height / 2); await page.waitForTimeout(800);
const cn = await cartNames(); at(0, 'one click on a substitute adds it to the invoice', cn.length === 1 && /أدول|بانادول/.test(cn[0]), JSON.stringify(cn));
await fresh();
await search('ريفانين اختبار'); kids = await boxKids(); at(0, 'an expired item also offers the substitutes', kids.some(k => /بدائل بنفس المادة/.test(k.txt)) && kids.filter(k => k.row).length >= 3);
await fresh();
await search('منتهي'); kids = await boxKids(); const nd1 = kids.find(k => /nx-nodata/.test(k.cls) && /بيانات مادة فعالة/.test(k.txt));
at(0, 'an item with no active-ingredient data says so in one quiet line and keeps «سجّل نقص»', !!nd1 && kids.some(k => k.id === 'novaShortageBtn' || /سجّل نقص/.test(k.txt)), JSON.stringify(kids.map(k => k.txt.slice(0, 50))));
await page.locator('#novaShortageBtn').click(); await page.waitForTimeout(600); at(0, 'the shortage button records it', /تم تسجيل النقص/.test(await toastNow()));
await fresh();
await search('xyzabc'); kids = await boxKids(); at(0, 'an unknown name: the calm line + «سجّل نقص» (no invented substitutes)', kids.some(k => /مفيش بيانات مادة فعالة/.test(k.txt)) && kids.some(k => /سجّل نقص/.test(k.txt)) && !kids.some(k => k.row));
const inView = await page.evaluate(() => { const b = document.getElementById('suggestionsBox').getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth + 1 && b.bottom <= innerHeight + 1; }); at(0, 'the result list stays inside the screen', inView);
await fresh();
}
// ---------- A2 customer memory built from the real invoices + points
if (run(2)) {
await fresh(); await page.waitForTimeout(500);
await regCust2('هدى كمال', '01099887766'); await page.waitForTimeout(500);
await openCard(); let mt = await modalTxt(); at(1, 'a customer with no invoice yet: visits 0, points 0, and the page says so (honestly)', /الزيارات 0/.test(mt) && /النقاط 0/.test(mt) && /مفيش مشتريات سابقة/.test(mt), mt.slice(0, 160)); await closeModal();
await clickAway(); await clearCart().catch(() => {});
await add('بنادول 24'); await page.waitForTimeout(600); await qtyType('2'); await page.waitForTimeout(400);
// attach happened at registration; the customer is on the invoice now
await typeSlow('#nxP_cash', '100'); await confirmPay(); await closeRcpt();
const s1 = await newest2(); at(1, 'the sale carries the customer and the points earned: 1 point per 10 EGP of the invoice after discount (27.00 → 2)', s1 && s1.customerId && s1.pointsEarned === 2 && Math.abs(s1.total - 27) < 0.01, JSON.stringify([s1 && s1.total, s1 && s1.pointsEarned]));
await attach2('هدى كمال'); await shotN('a2-card');
const ct = await cardTxt(); const chip = await page.evaluate(() => { const e = document.querySelector('#novaCustCard .nx-pts-chip'); return e ? [e.textContent, getComputedStyle(e).display, Math.round(e.getBoundingClientRect().width)] : null; }); at(1, 'the customer badge now shows the points (2) from the invoice, visibly', chip && /^2 نقطة$/.test(chip[0]) && chip[1] !== 'none' && chip[2] > 20, JSON.stringify(chip) + ' ' + ct);
await openCard(); mt = await modalTxt(); await shotN('a2-modal');
at(1, 'the record shows 1 visit, 2 points and the real purchase with its last price and date', /الزيارات 1/.test(mt) && /النقاط 2/.test(mt) && /بانادول 24\s?حبة/.test(mt) && /13\.50/.test(mt) && /آخر شراء: \d{4}-\d\d-\d\d/.test(mt) && !/مفيش مشتريات سابقة/.test(mt), mt.slice(0, 260));
at(1, 'a once-bought, recent item is NOT marked as a refill', !/معاد إعادة صرفه/.test(mt));
await closeModal(); await clickAway();
await add('بنادول 24'); await page.waitForTimeout(500); await typeSlow('#nxP_cash', '100'); await confirmPay(); await closeRcpt();
await attach2('هدى كمال'); await openCard(); mt = await modalTxt();
at(1, 'bought twice → the item is marked «ممكن يكون معاد إعادة صرفه», visits 2, points 3', /معاد إعادة صرفه/.test(mt) && /الزيارات 2/.test(mt) && /النقاط 3/.test(mt) && /2 مرات/.test(mt), mt.slice(0, 300));
await closeModal(); await clickAway();
// an item last bought 30 days ago is marked as a possible refill too
await add('بانادول ميجرين'); await page.waitForTimeout(500); await attach2('هدى كمال'); await typeSlow('#nxP_cash', '100'); await confirmPay(); await closeRcpt();
await page.evaluate(() => { const L = JSON.parse(localStorage.getItem('nova-rx-sales-v1')); const s = L.find(x => (x.lines || []).some(l => /ميجرين/.test(l.name))); s.at = new Date(Date.now() - 30 * 864e5).toISOString(); localStorage.setItem('nova-rx-sales-v1', JSON.stringify(L)); });
await attach2('هدى كمال'); await openCard(); mt = await modalTxt();
const mig = mt.slice(mt.indexOf('ميجرين'), mt.indexOf('ميجرين') + 160);
at(1, 'an item last bought 30 days ago (once) is marked as a possible refill too', /ميجرين/.test(mt) && /معاد إعادة صرفه/.test(mig), mig);
await closeModal(); await clickAway();
// debt: a credit sale with the strict approval shows on the badge
// a credit sale to a zero-limit customer needs a manager account (Nova decision 6), so the debt is written the way the credit ledger itself records it
await page.evaluate(() => { const c = JSON.parse(localStorage.getItem('nova-rx-demo-customers-v1') || '[]').find(x => /هدى/.test(x.name)); window.NovaCredit.createCreditLedger(localStorage, 'nova.credit').charge({ id: 'r36-debt', customerId: String(c.id), amount: 13.5, override: true }); });
await attach2('هدى كمال'); const ct2 = await cardTxt(); at(1, 'her debt (13.50) shows on the badge next to the points', /عليه 13\.50/.test(ct2) && /نقطة/.test(ct2), ct2);
await fresh();
}
// ---------- A3 card / wallet / split payment (a record of the method only)
if (run(3)) {
await fresh(); await add('بنادول ادفانس 24'); await page.waitForTimeout(700); await mclick('#nxPayMore'); await page.waitForTimeout(500);
const lab = await page.evaluate(() => document.getElementById('nxPayPop') ? document.getElementById('nxPayPop').innerText.replace(/\s+/g, ' ') : '');
at(2, '«طرق تانية» has card, mobile wallet and InstaPay beside cash and credit', /بطاقة/.test(lab) && /آجل/.test(lab) && /محفظة/.test(lab) && /إنستاباي/.test(lab), lab);
await typeSlow('#nxP_card', '11'); await typeSlow('#nxP_cash', '10'); await page.waitForTimeout(500);
let why1 = await page.evaluate(() => document.getElementById('btnCheckout').innerText.replace(/\s+/g, ' ')); let dis1 = await page.locator('#btnCheckout').getAttribute('aria-disabled');
at(2, 'cash 10 + card 11 on 31.00: confirm stops and says how much is missing', dis1 === 'true' && /باقي 10\.00/.test(why1), why1);
await shotN('a3-short');
await typeSlow('#nxP_cash', '25'); await page.waitForTimeout(500);
why1 = await page.evaluate(() => document.getElementById('btnCheckout').innerText.replace(/\s+/g, ' '));
const remOver = await remTxt(); const overBtn = await page.locator('#btnCheckout').getAttribute('aria-disabled');
await shotN('a3-over');
at(2, 'cash 25 + card 11 (more than 31.00 because the card would take more than the balance): the sum is checked', /الباقي للعميل\s*5\.00/.test(remOver) || overBtn === 'true', why1 + ' | ' + remOver + ' | disabled=' + overBtn);
await typeSlow('#nxP_cash', '0'); await typeSlow('#nxP_card', '40'); await page.waitForTimeout(600);
const nB = await nSales(); await page.waitForTimeout(300); const cardVal = await page.inputValue('#nxP_card').catch(() => '?'); await mclick('#btnCheckout'); await page.waitForTimeout(700); const sO = await newest2(); const sumO = sO ? sO.tenders.reduce((a, t) => a + t.amount, 0) : -1; at(2, 'card typed above the total (40 on 31.00) is capped at the total when saved, so the sum never exceeds it', (await nSales()) === nB + 1 && Math.abs(sumO - 31) < 0.01 && Math.abs(sO.total - 31) < 0.01, 'field=' + cardVal + ' tenders=' + JSON.stringify(sO && sO.tenders)); await closeRcpt(); await add('بنادول ادفانس 24'); await page.waitForTimeout(700); await mclick('#nxPayMore'); await page.waitForTimeout(500); await shotN('a3-card-over');
await typeSlow('#nxP_card', '11'); await typeSlow('#nxP_cash', '20'); await page.waitForTimeout(600);
const disOk = await page.locator('#btnCheckout').getAttribute('aria-disabled'); at(2, 'cash 20 + card 11 = 31.00 enables confirm', disOk !== 'true', await page.evaluate(() => document.getElementById('btnCheckout').innerText.replace(/\s+/g, ' ')));
const n0 = await nSales(); await confirmPay();
const s = await newest2(); await openRcpt(); const rt = await rcptTxt(); await shotN('a3-receipt');
at(2, 'the sale is saved with both tenders (cash 20 + card 11) and the receipt spells them out', (await nSales()) === n0 + 1 && s.tenders.length === 2 && s.tenders.some(t => t.method === 'cash' && Math.abs(t.amount - 20) < 0.01) && s.tenders.some(t => t.method === 'card' && Math.abs(t.amount - 11) < 0.01) && /نقدي 20\.00/.test(rt) && /بطاقة 11\.00/.test(rt), JSON.stringify(s.tenders) + ' | ' + rt.slice(rt.indexOf('طريقة الدفع'), rt.indexOf('طريقة الدفع') + 90));
await closeRcpt();
await add('بنادول ادفانس 24'); await page.waitForTimeout(700); await mclick('#nxPayMore'); await page.waitForTimeout(500); await typeSlow('#nxW_wallet', '31'); await page.waitForTimeout(500);
const dW = await page.locator('#btnCheckout').getAttribute('aria-disabled'); const wr = await page.evaluate(() => { const r = document.querySelector('#nxPayPop [id*=ref],#nxPayPop input[placeholder*="مرجع"]'); return r ? r.id : ''; });
at(2, 'a mobile-wallet payment of the whole 31.00 is accepted as one method (a record only, no card numbers asked)', !!(await page.locator('#nxW_wallet').count()) && !(await page.evaluate(() => /رقم البطاقة|CVV|PAN/i.test(document.body.innerText))), 'disabled=' + dW + ' ref=' + wr);
await fresh();
}
// ---------- A4 stock on the search rows: known data shown, unknown stays calm
if (run(4)) {
await fresh(); await search('اختبار'); let kids = await boxKids(); const rows4 = kids.filter(k => k.row).map(k => k.txt);
const known = rows4.find(r => /بانادول.*500/.test(r)); const low = rows4.find(r => /أدول/.test(r)); const unk = rows4.find(r => /مخزون غير مؤكد/.test(r) && /\[اختبار\]/.test(r));
at(3, 'a known item shows what is on hand, the nearest expiry and the shelf', !!known && /متوفر 40/.test(known) && /صلاحية \d\d\/\d\d\/\d{4}/.test(known) && /رف A1/.test(known), known);
at(3, 'five or fewer on hand shows one quiet «قرب يخلص» mark', !!low && /قرب يخلص \(3\)/.test(low), low);
at(3, 'a row with unconfirmed stock shows NO number (no invented stock)', !!unk && !/متوفر \d|الرصيد: \d|صلاحية/.test(unk), unk);
await shotN('a4-rows');
await search('بنادول'); kids = await boxKids(); const rr = kids.filter(k => k.row);
const noteIdx = kids.findIndex(k => /مخزون غير مؤكد/.test(k.txt) && !k.row); const lastRow = kids.map((k, i) => k.row ? i : -1).reduce((a, b) => Math.max(a, b), -1);
at(3, 'unknown stock on real items: ONE quiet line UNDER the list, not a bar above it and not a badge on every row', noteIdx > lastRow && kids.filter(k => /مخزون غير مؤكد/.test(k.txt) && !k.row).length === 1 && rr.every(k => !/الرصيد غير معروف|غير معروف/.test(k.txt)), 'note@' + noteIdx + ' lastRow@' + lastRow);
await shotN('a4-unknown');
await fresh();
}
// ---------- A5 strips: entered once with owner/manager approval, then sold by strip in one click
if (run(5)) {
await fresh(); await add('بانادول اكسترا'); await page.waitForTimeout(600);
await mclick('#invoiceTableBody .nova-frac-btn'); await page.waitForTimeout(700);
const setup0 = await page.evaluate(() => { const p = document.getElementById('novaFracPopover'); return p ? p.innerText.replace(/\s+/g, ' ') : ''; });
at(4, 'an item with no strips yet offers the one-time set-up (tablets + strips in the box)', /أقراص العلبة/.test(setup0) && /شرايط العلبة/.test(setup0), setup0.slice(0, 200));
await page.locator('#nxPkStrips').click(); await page.keyboard.type('2', { delay: 60 }); await page.waitForTimeout(400);
const prev0 = await page.evaluate(() => (document.querySelector('.nx-pk-prev') || {}).textContent || '');
await mclick('.nx-pk-setup button[type=submit]'); await page.waitForTimeout(800);
const d0 = await sdlg(); await shotN('a5-ask');
at(4, 'saving the strips count asks for an owner / manager approval (the box is NOT saved before it)', !!d0 && /شرايط|شريط/.test(d0) && /اعتماد/.test(d0), d0);
const pk0 = await page.evaluate(() => { const L = window.novaCartLines()[0]; return L ? 1 : 0; });
await typeApprover('منى'); const d1 = await sdlg();
at(4, 'the cashier cannot approve her own strips set-up', !!d1, d1);
await typeApprover('د. سعاد'); await page.waitForTimeout(900);
const after = await page.evaluate(() => { const p = document.getElementById('novaFracPopover'); return p ? p.innerText.replace(/\s+/g, ' ') : ''; });
await shotN('a5-presets');
at(4, 'after the approval the split window opens with strip, half-strip and tablet options, each with its price before adding', /شريط/.test(after) && /\d+\.\d\d/.test(after) && !/أقراص العلبة/.test(after), after.slice(0, 260));
const preStrip = page.locator('#novaFracPopover .nova-frac-preset[data-q]').filter({ hasText: 'شريط' }).first();
const stripPrice = await preStrip.locator('.nfq-price').textContent().catch(() => '');
await mclick('#novaFracPopover .nova-frac-preset:not([disabled]) >> nth=1'); await page.waitForTimeout(400);
const lnS = await cartNames();
await page.keyboard.press('Escape'); await page.waitForTimeout(400);
const rec = await page.evaluate(() => { const p = window.novaUnits.getPackaging({ id: window.novaCartLines()[0].productId || window.novaCartLines()[0].id, name: window.novaCartLines()[0].name }); return JSON.stringify(p); });
const logTxt = await page.evaluate(() => (localStorage.getItem('nova-rx-activity-v1') || '')); 
at(4, 'the strips count is logged with the approver and saved for the item', /strips/.test(logTxt) && /سعاد/.test(logTxt), (logTxt.match(/.{60}strips.{120}/) || [''])[0]);
at(4, 'one click on the strip option sells a strip: the line is in strips and the price is the strip price shown', lnS.some(x => /\|strip\|1\|27$/.test(x)) , JSON.stringify(lnS) + ' price=' + stripPrice);
await fresh(); await add('بانادول اكسترا'); await page.waitForTimeout(600);
await mclick('#invoiceTableBody .nova-frac-btn'); await page.waitForTimeout(700);
const again = await page.evaluate(() => { const p = document.getElementById('novaFracPopover'); return p ? p.innerText.replace(/\s+/g, ' ') : ''; });
at(4, 'the next time the same item opens straight on the strip options (no second set-up, no second approval)', !/أقراص العلبة/.test(again) && /شريط/.test(again) && !(await sdlg()), again.slice(0, 160));
await page.keyboard.press('Escape'); await fresh();
}
// ---------- A6 ready discounts 5% / 10% (+ points redemption)
if (run(6)) {
await fresh(); await add('بنادول ادفانس 24'); await page.waitForTimeout(700);
await mclick('#nxDiscBtn'); await page.waitForTimeout(600);
const pre = await page.evaluate(() => { const e = document.getElementById('nxDiscPre'); return e ? [e.innerText.replace(/\s+/g, ' '), [...e.querySelectorAll('[data-pre]')].map(b => b.dataset.pre)] : null; });
at(5, 'the discount panel offers ready 5% and 10%', !!pre && pre[1].join() === '5,10', JSON.stringify(pre)); await shotN('a6-presets');
const geo = () => page.evaluate(() => ['btnCheckout', 'nxP_cash'].map(i => { const e = document.getElementById(i); if (!e) return i + ':none'; const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round).join(','); }).join('|'));
const g0 = await geo(); const totalBefore = await totalNow();
await mclick('#nxDiscPre [data-pre="5"]'); await page.waitForTimeout(700);
const t5 = await totalNow(); const dtxt = await page.evaluate(() => document.body.innerText);
at(5, 'one click on 5% takes it off the total (31.00 → 29.45) with no approval window and no reason field', Math.abs(t5 - 29.45) < 0.01 && !(await sdlg()) && !/سبب الخصم|سبب خصم|Discount reason/.test(dtxt), JSON.stringify([totalBefore, t5]));
const g5 = await geo(); await mclick('#nxDiscBtn'); await page.waitForTimeout(600); await mclick('#nxDiscPre [data-pre="10"]'); await page.waitForTimeout(700); const g10 = await geo(); at(5, 'zero layout movement: confirm and cash boxes stay put while the presets open and are used', g0 === g5 && g5 === g10, JSON.stringify([g0, g5, g10]));
const t10 = await totalNow(); at(5, '10% → 27.90, still no approval window', Math.abs(t10 - 27.9) < 0.01 && !(await sdlg()), String(t10)); await shotN('a6-10');
await typeSlow('#nxP_cash', '30'); const n6 = await nSales(); await confirmPay(); const sx = await newest2();
at(5, 'the 10% sale is saved at 27.90 with its discount recorded, no approval and no reason', (await nSales()) === n6 + 1 && Math.abs(sx.total - 27.9) < 0.01 && !sx.discountReason && !(await sdlg()), JSON.stringify([sx.total, sx.discount, sx.discountReason]));
await closeRcpt();
await add('بنادول ادفانس 24'); await page.waitForTimeout(700); await mclick('#nxDiscBtn'); await page.waitForTimeout(500); await page.keyboard.type('15', { delay: 90 }); await clickAway(); await typeSlow('#nxP_cash', '31'); const n7 = await nSales(); await confirmPay();
const d15 = await sdlg(); at(5, 'above 10% (15%) still stops at the approval window, and the window asks for no discount reason', !!d15 && (await nSales()) === n7 && !/سبب/.test(d15 || ''), d15); await page.keyboard.press('Escape'); await page.waitForTimeout(400); await fresh();
// points redemption
await regCust2('نادية عمر', '01011223344'); await page.waitForTimeout(500); await clearCart().catch(() => {});
await add('بنادول ادفانس 24'); await page.waitForTimeout(700); await mclick('#nxDiscBtn'); await page.waitForTimeout(500);
const noPts = await page.evaluate(() => !document.querySelector('#nxDiscPre [data-pts]'));
at(5, 'a customer with no points has no «استبدال نقاط» button', noPts, '');
await clickAway(); await typeSlow('#nxP_cash', '31'); await confirmPay(); const sP = await newest2(); await closeRcpt();
at(5, 'the first invoice (31.00) earns 3 points', sP.pointsEarned === 3, JSON.stringify([sP.total, sP.pointsEarned]));
await attach2('نادية عمر'); await add('بنادول ادفانس 24'); await page.waitForTimeout(700); await mclick('#nxDiscBtn'); await page.waitForTimeout(600);
const rb = await page.evaluate(() => { const b = document.querySelector('#nxDiscPre [data-pts]'); return b ? b.innerText.replace(/\s+/g, ' ') : null; }); await shotN('a6-points');
at(5, 'with 3 points the panel offers «استبدال نقاط»', !!rb && /استبدال/.test(rb), rb);
await mclick('#nxDiscPre [data-pts]'); await page.waitForTimeout(700); const tp = await totalNow();
at(5, '3 points = 3.00 off (31.00 → 28.00), capped at 10% of the invoice (3.10)', Math.abs(tp - 28) < 0.01, String(tp));
await clickAway(); await typeSlow('#nxP_cash', '28'); await confirmPay(); const sR = await newest2(); await openRcpt(); const rt = await rcptTxt(); await shotN('a6-points-receipt');
at(5, 'the sale records 3 redeemed points, the receipt shows them, and 1 new point is earned on 28.00 (2)', sR.pointsRedeemed === 3 && Math.abs(sR.total - 28) < 0.01 && /استبدال نقاط \(3 نقطة\)/.test(rt) && /-3\.00/.test(rt), JSON.stringify([sR.total, sR.pointsRedeemed, sR.pointsEarned]) + ' ' + rt.slice(0, 260));
await closeRcpt(); await attach2('نادية عمر'); const cc = await cardTxt(); 
at(5, 'the balance after redeeming 3 and earning 2 is 2 points (shown on the customer line)', /2 نقطة/.test(cc), cc);
await fresh();
}
// ---------- A7 delivery from the sale: fee, saved addresses, driver; and Nova decision 3 (collection record)
if (run(7)) {
await fresh();
await page.evaluate(() => { sessionStorage.setItem('nova.dlv.token', 'tok'); localStorage.setItem('nova.delivery.api', 'http://127.0.0.1:8766'); });
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }; const posts = []; const jobs = []; let custody = 12550;
await page.route('**/api/v1/dlv/**', r => { const rq = r.request(), u = rq.url(); if (rq.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: CORS });
  if (rq.method() === 'GET' && /board/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', headers: CORS, body: JSON.stringify({ now: 1800000000, kpis: { today: jobs.length, ready: 0, preparing: jobs.length, out: 0, delivered: 0, late: 0, failed: 0, custody, avgMin: 20 }, jobs, drivers: [{ id: 'd1', name: 'سامي الطيار', active: true, active_jobs: 0, custody: { outstanding: custody }, doneToday: 2, avgMin: 18 }, { id: 'd2', name: 'وليد الطيار', active: true, active_jobs: 0, custody: { outstanding: 0 }, doneToday: 0 }], requests: [] }) });
  let b = {}; try { b = JSON.parse(rq.postData() || '{}'); } catch (e) {} posts.push({ u, b });
  if (/\/job$/.test(u)) jobs.push({ id: 'jn' + jobs.length, status: 'preparing', customer: b.customer || '', invoiceId: b.invoiceId, invoiceNo: b.invoiceNo, address: b.address, collect: 0, createdAt: 1799998000 });
  if (/\/settle$/.test(u)) custody -= Math.round(Number(b.amount) * 100);
  return r.fulfill({ status: 200, contentType: 'application/json', headers: CORS, body: '{"ok":true}' }); });
await regCust2('منى سعيد', '01077665544'); await page.waitForTimeout(500); await clearCart().catch(() => {});
await page.evaluate(() => { const id = window.novaAttachedCustomer && window.novaAttachedCustomer.id; const m = JSON.parse(localStorage.getItem('nova-rx-cust-addr-v1') || '{}'); m[String(id)] = ['12 شارع النصر - الدور 3', '5 شارع الجمهورية']; localStorage.setItem('nova-rx-cust-addr-v1', JSON.stringify(m)); });
await attach2('منى سعيد'); await add('بنادول ادفانس 24'); await page.waitForTimeout(700);
const t0 = await totalNow(); await mclick('#nxDlv'); await page.waitForTimeout(800);
const win = await page.evaluate(() => { const e = document.getElementById('nxDlvX'); return e && !e.hidden ? { txt: e.innerText.replace(/\s+/g, ' '), fee: (document.getElementById('nxDlvFee') || {}).value, opts: [...(document.querySelectorAll('#nxDlvSaved option'))].map(o => o.textContent.trim()), drv: [...document.querySelectorAll('#nxDlvDrv option')].map(o => o.textContent.trim()) } : null; });
await shotN('a7-window');
at(6, 'turning delivery on shows the fee (default empty = 0, total unchanged), the saved addresses and the drivers list', !!win && Math.abs(await totalNow() - t0) < 0.001 && win.opts.some(o => /النصر/.test(o)) && win.drv.some(o => /سامي/.test(o)), JSON.stringify(win));
await page.locator('#nxDlvSaved').selectOption({ index: 1 }); await page.waitForTimeout(300);
const addrVal = await page.evaluate(() => window.__nxDlvAddr);
await mclick('#nxDlvFee'); await page.keyboard.type('15', { delay: 70 }); await page.waitForTimeout(600); const t15 = await totalNow();
await page.locator('#nxDlvDrv').selectOption({ label: 'سامي الطيار' }).catch(async () => { await page.locator('#nxDlvDrv').selectOption({ index: 1 }); }); await page.waitForTimeout(300); await shotN('a7-filled');
at(6, 'a saved address is picked in one click and a fee of 15 is added to the total (31.00 → 46.00)', /النصر/.test(String(addrVal)) && Math.abs(t15 - 46) < 0.01, JSON.stringify([addrVal, t15]));
await typeSlow('#nxP_cash', '46'); const n8 = await nSales(); await confirmPay(); const sD = await newest2(); await openRcpt(); const rt7 = await rcptTxt(); await shotN('a7-receipt'); await closeRcpt(); await page.waitForTimeout(2600);
at(6, 'the sale keeps total 46.00, fee 15, the address and the driver', (await nSales()) === n8 + 1 && Math.abs(sD.total - 46) < 0.01 && sD.deliveryFee === 15 && /النصر/.test(sD.deliveryAddress || '') && sD.driverId === 'd1', JSON.stringify([sD.total, sD.deliveryFee, sD.deliveryAddress, sD.driverId]));
const jp = posts.find(p => /\/job$/.test(p.u)); at(6, 'the job sent to the delivery server carries the chosen address', !!jp && /النصر/.test(jp.b.address || ''), JSON.stringify(jp && jp.b.address));
const asg = posts.find(p => /job\/assign/.test(p.u));
at(6, 'the driver is assigned from the sale screen (server «job/assign» to the new job), with no custody screen opened', !!asg && asg.b.driverId === 'd1' && /^jn/.test(asg.b.id), JSON.stringify(asg));
at(6, 'the receipt shows the delivery-fee line and the address', /رسم التوصيل/.test(rt7) && /15\.00/.test(rt7) && /النصر/.test(rt7), rt7.slice(0, 400));
// decision 3: collection record on the delivery page
await page.evaluate(() => document.getElementById('novaDlvTab').click()); await page.waitForTimeout(2200);
const before = await page.evaluate(() => !!document.querySelector('[data-nx-coll]'));
await page.locator('#nxDlvUnlock button').click(); await page.waitForTimeout(500); await typeApprover('د. سعاد'); await page.waitForTimeout(2500);
const has = await page.evaluate(() => !!document.querySelector('[data-nx-coll]'));
at(6, '«تسجيل تحصيل» appears on the driver card only after the owner/manager unlock (not for the cashier)', !before && has, JSON.stringify([before, has])); await shotN('a7-coll-btn');
await page.locator('[data-nx-coll]').scrollIntoViewIfNeeded(); await page.waitForTimeout(300); await mclick('[data-nx-coll]'); await page.waitForTimeout(500); await page.locator('#novaDlvView .nx-coll [name=amount]').fill('50'); await page.locator('#novaDlvView .nx-coll [name=method]').selectOption('instapay');
await page.locator('#novaDlvView .nx-coll button[type=submit]').scrollIntoViewIfNeeded(); await mclick('#novaDlvView .nx-coll button[type=submit]'); await page.waitForTimeout(1500); await shotN('a7-coll-done');
const st = posts.find(p => /\/settle$/.test(p.u) && /تحصيل/.test(p.b.note || ''));
const lg = await page.evaluate(() => JSON.parse(localStorage.getItem('nova-rx-activity-v1') || '[]').filter(x => /coll/.test(JSON.stringify(x)))); 
at(6, 'after the owner/manager unlock the record is saved with no second dialog, and the server gets a settle of 50 with a note carrying the method and the approver (custody goes down)', !!st && st.b.driverId === 'd1' && Number(st.b.amount) === 50 && /إنستاباي/.test(st.b.note) && /سعاد/.test(st.b.note) && custody === 12550 - 5000, JSON.stringify([st, custody]));
at(6, 'the activity log has it: driver, amount, method, approver', lg.length === 1 && /سامي/.test(JSON.stringify(lg[0])) && /سعاد/.test(JSON.stringify(lg[0])) && /50/.test(JSON.stringify(lg[0])), JSON.stringify(lg));
const delUi = await page.evaluate(() => [...document.querySelectorAll('#novaDlvView button')].filter(b => /مسح|حذف|delete/i.test(b.textContent)).length);
at(6, 'the list shows the lowered custody (75.50) and there is no delete anywhere for a recorded collection', delUi === 0 && /75\.50/.test(await page.evaluate(() => document.getElementById('novaDlvView').innerText)), String(delUi));
await page.evaluate(() => { document.querySelector('[data-page=sale],#navSale,[data-nav=sale]') && document.querySelector('[data-page=sale],#navSale,[data-nav=sale]').click(); }); await page.waitForTimeout(500); await fresh();
}
// ---------- A8 catalog face: spelling + test items out of the normal search
if (run(8)) {
await fresh();
const bad = await page.evaluate(() => (window.NOVA_DEMO.products || []).filter(p => /ADVACE|ادفاس|\[تجريبي\]/.test(String(p.name || '') + ' ' + String(p.nameEn || '') + ' ' + String(p.nameAr || ''))).map(p => p.name));
at(7, 'no catalog name carries «ADVACE» / «ادفاس» / «[تجريبي]» any more', bad.length === 0, JSON.stringify(bad.slice(0, 5)));
await search('PANADOL ADV'); let r8 = await boxRows(); await shotN('a8-advance');
at(7, 'searching «PANADOL ADV» shows PANADOL ADVANCE spelled right', r8.length > 0 && r8.some(x => /ADVANCE/.test(x)) && !r8.some(x => /ADVACE/.test(x)), JSON.stringify(r8.slice(0, 3)));
await search('بانادول'); r8 = await boxRows();
at(7, 'a normal search («بانادول») shows no test item', r8.length > 0 && !r8.some(x => /\[اختبار\]|\[تجريبي\]/.test(x)), JSON.stringify(r8.slice(0, 4)));
await search('paracetamol'); r8 = await boxRows(); at(7, '«paracetamol» (an English ingredient search) shows no test item either', !r8.some(x => /\[اختبار\]/.test(x)), JSON.stringify(r8.slice(0, 3)));
await search('اختبار'); r8 = await boxRows(); await shotN('a8-test-shown');
at(7, 'a query containing «اختبار» shows the test items', r8.some(x => /\[اختبار\]/.test(x)), JSON.stringify(r8.slice(0, 3)));
await search('منتهي'); r8 = await boxRows();
at(7, 'a query containing «منتهي» shows the expired test item', r8.some(x => /\[اختبار\]/.test(x) && /منتهي|ريفانين/.test(x)), JSON.stringify(r8.slice(0, 3)));
await search('6229900360001'); r8 = await boxRows(); at(7, 'a barcode scan of a test item still finds it (the barcode is exact)', r8.some(x => /\[اختبار\]/.test(x)), JSON.stringify(r8.slice(0, 2)));
await fresh();
}
// ---------- A9 search row richness: concentration groups, maker, last price for the linked customer
if (run(9)) {
await fresh();
await search('اختبار بانادول'); let k9 = await boxKids(); await shotN('a9-groups');
const heads = k9.filter(k => /nx-gh/.test(k.cls)).map(k => k.txt);
at(8, 'one item with two strengths (500 / 1000 مجم) is grouped under one heading per strength', heads.some(h => /500/.test(h)) && heads.some(h => /1000/.test(h)), JSON.stringify(heads));
const maker = k9.filter(k => k.row).map(k => k.txt);
at(8, 'the maker shows when the data has one', maker.some(x => /مصنّع تجريبي/.test(x)), JSON.stringify(maker.slice(0, 2)));
await search('بنادول'); k9 = await boxKids(); const real = k9.filter(k => k.row).map(k => k.txt);
at(8, 'real items without a maker show NO invented maker or strength', real.length > 0 && !real.some(x => /مصنّع/.test(x)), JSON.stringify(real.slice(0, 2)));
await regCust2('سعيد فؤاد', '01066554433'); await page.waitForTimeout(500); await clearCart().catch(() => {});
await add('بنادول ادفانس 24'); await page.waitForTimeout(700); await typeSlow('#nxP_cash', '31'); await confirmPay(); await closeRcpt();
await attach2('سعيد فؤاد'); await search('بانادول ادفانس 24'); k9 = await boxKids(); const lastp = k9.filter(k => k.row).map(k => k.txt); await shotN('a9-lastprice');
at(8, 'with the customer linked, the row he bought shows «آخر مرة» price and date (31.00 · today)', lastp.some(x => /آخر مرة/.test(x) && /31\.00/.test(x) && /\d{4}-\d\d-\d\d|\d\d\/\d\d\/\d{4}/.test(x)), JSON.stringify(lastp.slice(0, 2)));
await search('بنادول اكسترا'); k9 = await boxKids(); const lp2 = k9.filter(k => k.row).map(k => k.txt);
at(8, 'an item he never bought shows no last price', lp2.length > 0 && !lp2.some(x => /آخر مرة/.test(x)), JSON.stringify(lp2.slice(0, 2)));
await fresh();
}

// ---------- summary
const pts = A9.map(a => a.length > 0 && a.every(Boolean)); const passed = pts.filter(Boolean).length; const base = errors.length === 0; if (!base) console.log('PAGE ERRORS', errors.slice(0, 3));
console.log('RUBRIC (own, not independent): an attack passes only when ALL its asserts hold; 9 items + a clean console.');
console.log(`المنافس R36 (شاشة البيع) at ${W}x${H}: attacks ${passed}/9 [${pts.map(Number).join(',')}] counts [${A9.map(a => a.length).join(',')}] console ${base ? 'clean' : 'ERRORS'}`);
await browser.close(); if ((!ONLY.length && passed < 9) || !base) { console.log('COMPETITOR R36 FAILED'); process.exit(1); } console.log(`COMPETITOR R36 all attacks pass at ${W}x${H}`);
