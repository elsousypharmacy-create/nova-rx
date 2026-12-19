// FANBOY-R37 (Nova's verdict on R36: competitor 7.8/10, target 9), sale screen: real mouse + REAL typing at FB_W x FB_H (1366 and 1920).
// 1 loyal customer 10% + points; 2 delivery with no server; 3 credit sale limit 0 + approval; 4 zero-stock row; 5 one-click strip; 6 debt next to points; 7 test items hidden; 8 concentration headings; 9 PDF / device payload / returns / card cap / custody session
//   python3 -m http.server 8766 &  NOVA_URL=http://nova-rx-fb1218.localhost:8766/ FB_W=1920 FB_H=1080 SHOTS=preview-shots/r37 node tests/ux/fanboy-r37.mjs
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
const SHOTS_DIR = SHOTS || ''; const shotN = async n => { if (SHOTS_DIR) await page.screenshot({ path: `${SHOTS_DIR}/r37-${n}-${W}.png` }); };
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
const smclick = async sel => { const l = page.locator(sel).first(); await l.scrollIntoViewIfNeeded(); await page.waitForTimeout(250); await l.click(); };
// ---------- 1 loyal customer: ready 10% + points together, no approval, receipt itemised
if (run(1)) {
await fresh();
await regCust2('نادية عمر', '01011223399'); await page.waitForTimeout(500); await clearCart().catch(() => {});
await add('بنادول ادفانس 24'); await add('بنادول ادفانس 24'); await page.waitForTimeout(600); await typeSlow('#nxP_cash', '62'); await confirmPay(); const s0 = await newest2(); await closeRcpt();
at(0, 'the customer earns 6 points on a 62.00 invoice (setup)', s0.pointsEarned === 6, JSON.stringify([s0.total, s0.pointsEarned]));
await attach2('نادية عمر'); await add('بنادول ادفانس 24'); await add('بنادول 24'); await page.waitForTimeout(800); const gross = await totalNow();
at(0, 'the basket is 44.50 (31.00 + 13.50)', Math.abs(gross - 44.5) < 0.01, String(gross));
await mclick('#nxDiscBtn'); await page.waitForTimeout(600); await mclick('#nxDiscPre [data-pre="10"]'); await page.waitForTimeout(600); await mclick('#nxDiscBtn'); await page.waitForTimeout(500); await mclick('#nxDiscPre [data-pts]'); await page.waitForTimeout(800);
const t = await totalNow(); await shotN('g1-both');
at(0, '10% (4.45) + 4 points (4.00) together: 44.50 → 36.05', Math.abs(t - 36.05) < 0.01, String(t));
await clickAway(); await typeSlow('#nxP_cash', '36.05'); const n = await nSales(); await confirmPay(); const dl = await sdlg();
at(0, 'confirm passes with NO approval window and no discount reason', !dl && (await nSales()) === n + 1, String(dl));
const sx = await newest2(); await openRcpt(); const rt = await rcptTxt(); await shotN('g1-receipt');
at(0, 'the sale records total 36.05, 4 redeemed points, and no discount-approval trail', Math.abs(sx.total - 36.05) < 0.01 && sx.pointsRedeemed === 4 && !sx.discountApproval, JSON.stringify([sx.total, sx.discount, sx.pointsRedeemed]));
at(0, 'the receipt itemises: «الخصم» 4.45 and a separate «استبدال نقاط (4 نقطة)» 4.00', /الخصم[^-]{0,12}-4\.45/.test(rt) && /استبدال نقاط \(4 نقطة\)/.test(rt) && /-4\.00/.test(rt), rt.slice(0, 380));
await closeRcpt();
const lg = (await logs()).filter(x => x.kind === 'disc'); at(0, 'no «big discount» approval was logged for it', lg.length === 0, JSON.stringify(lg));
// 5% + points also passes; above 10% still asks
await attach2('نادية عمر'); await add('بنادول ادفانس 24'); await page.waitForTimeout(700); await mclick('#nxDiscBtn'); await page.waitForTimeout(500); await mclick('#nxDiscPre [data-pre="5"]'); await page.waitForTimeout(500); await mclick('#nxDiscBtn'); await page.waitForTimeout(500); await mclick('#nxDiscPre [data-pts]'); await page.waitForTimeout(700);
const t5 = await totalNow(); await clickAway(); await typeSlow('#nxP_cash', String(t5)); const n5 = await nSales(); await confirmPay();
at(0, '5% + points (31.00 → ' + t5 + ') also passes with no approval', !(await sdlg()) && (await nSales()) === n5 + 1, String(t5)); await closeRcpt();
await add('بنادول ادفانس 24'); await page.waitForTimeout(700); await mclick('#nxDiscBtn'); await page.waitForTimeout(500); await page.keyboard.type('15', { delay: 90 }); await clickAway(); await typeSlow('#nxP_cash', '31'); const n7 = await nSales(); await confirmPay();
const d15 = await sdlg(); at(0, 'a 15% discount still stops at the approval window', !!d15 && (await nSales()) === n7, d15); await page.keyboard.press('Escape'); await page.waitForTimeout(400); await fresh();
}
// ---------- 2 delivery with NO server: local driver, sale with fee + saved address, driver from the sale, status survives refresh
if (run(2)) {
await fresh();
await regCust2('منى سعيد', '01077665544'); await page.waitForTimeout(500); await clearCart().catch(() => {});
await page.evaluate(() => document.getElementById('novaDlvTab').click()); await page.waitForTimeout(2500);
const offTxt = await page.evaluate(() => document.getElementById('novaDlvView').innerText.replace(/\s+/g, ' '));
await shotN('g2-offline'); at(1, 'the delivery page opens with no server (offline notice, no crash)', /التوصيل مش شغال|محفوظة على الجهاز|مفيش طيارين/.test(offTxt), offTxt.slice(0, 160));
await page.locator('#nxDlvUnlock button').click(); await page.waitForTimeout(500); await typeApprover('د. سعاد'); await page.waitForTimeout(1800);
await smclick('[data-dlv-act="add-driver"]'); await page.waitForTimeout(500); await page.locator('[data-dlv-form=driver] [name=name]').scrollIntoViewIfNeeded(); await page.locator('[data-dlv-form=driver] [name=name]').click(); await page.keyboard.type('سامي الطيار', { delay: 40 }); await page.locator('[data-dlv-form=driver] [name=pin]').click(); await page.keyboard.type('1234', { delay: 40 });
await smclick('[data-dlv-form=driver] button[type=submit]'); await page.waitForTimeout(1200); await shotN('g2-driver');
const dcard = await page.evaluate(() => { const e = document.getElementById('nxDlvLocD'); return e ? e.innerText.replace(/\s+/g, ' ') : null; }); const toast1 = await toastNow();
at(1, 'a driver is created with no server (saved on the device, shown on the page, queued to sync)', !!dcard && /سامي/.test(dcard) && /لسه ما اتبعتش/.test(dcard), dcard + ' | ' + toast1);
const ldv = await page.evaluate(() => JSON.parse(localStorage.getItem('nova-rx-dlv-local-v1') || '{}')); at(1, 'the local driver record is stored', ldv.drivers && ldv.drivers.length === 1 && ldv.drivers[0].synced === false, JSON.stringify(ldv.drivers));
await page.evaluate(() => document.querySelector('[data-page=sale],#navSale,[data-nav=sale]') && document.querySelector('[data-page=sale],#navSale,[data-nav=sale]').click()); await page.waitForTimeout(500); await goTab('البيع'); await page.waitForTimeout(800);
// sale 1: fee + address typed + saved in one click + the driver picked on the sale
await attach2('منى سعيد'); await add('بنادول ادفانس 24'); await page.waitForTimeout(700); await mclick('#nxDlv'); await page.waitForTimeout(800);
const win0 = await page.evaluate(() => ({ chips: [...document.querySelectorAll('#nxDlvChips .nx-chip')].length, save: !document.getElementById('nxDlvSave').hidden, drv: [...document.querySelectorAll('#nxDlvDrv option')].map(o => o.textContent.trim()) }));
at(1, 'the sale-screen window lists the local driver and offers no «save» button before an address is typed', win0.drv.some(o => /سامي/.test(o)) && !win0.save, JSON.stringify(win0));
await mclick('#nxDlvAddr'); await page.keyboard.type('12 شارع النصر - الدور 3', { delay: 35 }); await page.waitForTimeout(700);
const sv = await page.evaluate(() => { const b = document.getElementById('nxDlvSave'); return b && !b.hidden ? b.innerText.replace(/\s+/g, ' ') : null; }); await shotN('g2-save');
at(1, 'a typed new address shows «احفظ العنوان ده للعميل»', !!sv, String(sv)); await mclick('#nxDlvSave'); await page.waitForTimeout(700);
const chips = await page.evaluate(() => [...document.querySelectorAll('#nxDlvChips .nx-chip')].map(c => c.textContent.trim())); at(1, 'saved with one click: the address is now a one-click chip', chips.some(c => /النصر/.test(c)), JSON.stringify(chips));
await mclick('#nxDlvFee'); await page.keyboard.type('15', { delay: 70 }); await page.waitForTimeout(500); await page.locator('#nxDlvDrv').selectOption({ label: 'سامي الطيار' }); await page.waitForTimeout(300);
const t15 = await totalNow(); await typeSlow('#nxP_cash', String(t15)); const n8 = await nSales(); await confirmPay(); const sD = await newest2(); await closeRcpt(); await page.waitForTimeout(800);
at(1, 'the delivery sale is saved (31 + fee 15 = 46) with address and local driver', (await nSales()) === n8 + 1 && Math.abs(sD.total - 46) < 0.01 && sD.deliveryFee === 15 && /النصر/.test(sD.deliveryAddress || '') && /^LD-/.test(sD.driverId || ''), JSON.stringify([sD.total, sD.deliveryFee, sD.deliveryAddress, sD.driverId]));
// sale 2: no driver at the sale → «منتظر», then assigned from the delivery page
await attach2('منى سعيد'); await add('بنادول 24'); await page.waitForTimeout(700); await mclick('#nxDlv'); await page.waitForTimeout(800);
const chipTxt = await page.evaluate(() => (document.querySelector('#nxDlvChips .nx-chip') || {}).textContent); await mclick('#nxDlvChips .nx-chip'); await page.waitForTimeout(500); const addr2 = await page.evaluate(() => document.getElementById('nxDlvAddr').value);
at(1, 'the saved address is reused with ONE click on its chip (fills the address box)', /النصر/.test(addr2), JSON.stringify([chipTxt, addr2])); await typeSlow('#nxP_cash', String(await totalNow())); await confirmPay(); await closeRcpt(); await page.waitForTimeout(800);
await page.evaluate(() => document.getElementById('novaDlvTab').click()); await page.waitForTimeout(2500); await shotN('g2-jobs');
const jobs = await page.evaluate(() => [...document.querySelectorAll('#nxDlvLoc .dlv-job')].map(a => a.dataset.st + ':' + a.innerText.replace(/\s+/g, ' ').slice(0, 90)));
at(1, 'two orders on the page: one already «طالع» (driver picked on the sale), one «منتظر»', jobs.length === 2 && jobs.some(j => /^out:.*طالع/.test(j)) && jobs.some(j => /^waiting:.*منتظر/.test(j)), JSON.stringify(jobs));
await page.locator('[data-nx-lsel]').scrollIntoViewIfNeeded(); await page.locator('[data-nx-lsel]').selectOption({ label: 'سامي الطيار' }); await page.waitForTimeout(300); await smclick('[data-nx-lout]'); await page.waitForTimeout(900);
const st2 = await page.evaluate(() => [...document.querySelectorAll('#nxDlvLoc .dlv-job')].map(a => a.dataset.st)); at(1, 'assigning from the page moves the waiting order to «طالع»', st2.every(s => s === 'out'), JSON.stringify(st2));
await page.reload(); await readyAny(); await page.waitForTimeout(1500); await page.evaluate(() => document.getElementById('novaDlvTab').click()); await page.waitForTimeout(2500); await shotN('g2-reload');
const st3 = await page.evaluate(() => [...document.querySelectorAll('#nxDlvLoc .dlv-job')].map(a => a.dataset.st + '/' + /طالع/.test(a.innerText))); const drv3 = await page.evaluate(() => !!document.getElementById('nxDlvLocD'));
at(1, 'after a page refresh both orders are still «طالع» and the driver is still there', st3.length === 2 && st3.every(s => /^out\/true/.test(s)) && drv3, JSON.stringify(st3));
await page.evaluate(() => document.querySelector('[data-page=sale],#navSale,[data-nav=sale]') && document.querySelector('[data-page=sale],#navSale,[data-nav=sale]').click()); await goTab('البيع'); await fresh();
}
// ---------- 3 credit sale to a limit-0 customer: typed approver (not the cashier) + reason, logged; 6 debt shown next to points
if (run(3)) {
await fresh();
await regCust2('هدى مراد', '01022334455'); await page.waitForTimeout(500); await clearCart().catch(() => {});
await attach2('هدى مراد'); await add('بنادول 24'); await page.waitForTimeout(700);
await page.locator('#nxP_credit').scrollIntoViewIfNeeded().catch(() => {}); await mclick('#nxPayMore'); await page.waitForTimeout(500); await page.locator('#nxP_credit').click(); await page.waitForTimeout(500); const crv = await page.locator('#nxP_credit').inputValue(); await page.keyboard.press('Enter'); await page.waitForTimeout(400);
const n = await nSales(); await confirmPay(); const dl = await sdlg(); await shotN('g3-dialog');
at(2, 'a credit sale to a limit-0 customer opens an approval window (not an «impossible» refusal)', !!dl && /حده صفر|حد الائتمان|صفر/.test(dl) && !/مفيش حساب مدير|No manager account/.test(dl), dl);
await typeApprover('منى'); const e1 = await saErr(); const stuck1 = !!(await sdlg());
at(2, 'the approver «منى» (the cashier) is refused', stuck1 && (await nSales()) === n, e1);
await page.locator('#novaSaUser').click(); await page.keyboard.press('Control+A'); await page.keyboard.type('د. سعاد', { delay: 40 }); await mclick('[data-sa-ok]'); await page.waitForTimeout(700); const e2 = await saErr(); const stuck2 = !!(await sdlg());
at(2, 'a different approver with NO written reason is refused', stuck2 && (await nSales()) === n, e2);
await page.locator('#novaSaWhy').click(); await page.keyboard.type('عميل دائم بيسدد آخر الشهر', { delay: 35 }); await mclick('[data-sa-ok]'); await page.waitForTimeout(1600); await shotN('g3-done');
const sc = await newest2(); const lg = (await logs()).filter(x => x.kind === 'credit');
at(2, 'approver «د. سعاد» + a reason: the sale passes and is saved on credit', (await nSales()) === n + 1 && sc.credit > 0 && Math.abs(sc.credit - 13.5) < 0.01, JSON.stringify([sc.total, sc.credit, sc.payment, crv]));
at(2, 'the approval is logged (approver, customer, amount, unverified mark) like the other doors', lg.length === 1 && /سعاد/.test(JSON.stringify(lg[0])) && /هدى/.test(JSON.stringify(lg[0])) && /بيسدد/.test(lg[0].note || ''), JSON.stringify(lg));
const lim = await page.evaluate(id => { try { return window.novaCreditLimit.check(id, 1).limit; } catch (e) { return String(e); } }, sc.customerId); at(2, 'the customer limit stays 0 by default (nothing was raised)', lim === 0 || lim == null, String(lim));
await closeRcpt(); await attach2('هدى مراد'); await page.waitForTimeout(700); const cc = await cardTxt(); await shotN('g3-badge');
const strip = await page.evaluate(() => { const e = document.querySelector('#nxCustLine, .ncc-line, #novaCustCard'); return e ? e.innerText.replace(/\s+/g, ' ') : ''; }); const bar = await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').match(/[^\n]{0,60}نقطة[^\n]{0,80}/g));
at(5, 'the customer badge shows the points AND the debt (13.50) together', /نقطة/.test(cc) && /عليه/.test(cc) && /13\.50/.test(cc), cc);
await openCard(); const mt = await modalTxt(); await closeModal(); at(5, 'the debt matches the customer file', /13\.50/.test(mt), mt.slice(0, 200));
await fresh();
}
// ---------- 4 zero-stock row never enters the cart: substitutes + «سجّل نقص» at once
if (run(4)) {
await fresh(); await page.evaluate(() => { localStorage.setItem('nova-rx-test-mode-v1', '1'); }); await page.reload(); await readyAny(); await page.waitForTimeout(1200); await fresh();
await search('سيتامول'); const k0 = await boxKids(); const first = k0.find(k => k.row);
at(3, 'test mode on: the out-of-stock row is listed and marked as gone (stock 0)', !!first && /nx-gone/.test(first.cls) && /متوفر 0/.test(first.txt), first && first.cls + ' | ' + first.txt);
const before = await cartNames(); await page.locator('#suggestionsBox .suggestion-item.nx-gone').first().click(); await page.waitForTimeout(1100); const after = await cartNames(); const k1 = await boxKids(); await shotN('g4-click');
at(3, 'a mouse click on the zero-stock row does NOT put it in the cart', JSON.stringify(before) === JSON.stringify(after) && after.length === 0, JSON.stringify(after));
const hasSub = k1.some(k => /nx-gh-sub/.test(k.cls)) && k1.some(k => /nx-nodata/.test(k.cls) || k.id === 'novaShortageBtn' || /سجّل نقص/.test(k.txt)); const bar = await page.evaluate(() => !!document.querySelector('#suggestionsBox #novaShortageBtn'));
at(3, 'it shows the same-ingredient substitutes and the «سجّل نقص» button right away', hasSub && bar, JSON.stringify(k1.map(k => k.cls + ':' + k.txt.slice(0, 40))));
const shn0 = await page.evaluate(() => JSON.stringify(window.novaShortages && window.novaShortages.list ? window.novaShortages.list().length : -1)); await page.locator('#novaShortageBtn').evaluate(b => b.scrollIntoView({ block: 'center' })); await page.waitForTimeout(300); const inView = await page.evaluate(() => { const r = document.getElementById('novaShortageBtn').getBoundingClientRect(); return r.bottom <= innerHeight && r.top >= 0; }); await mclick('#novaShortageBtn'); await page.waitForTimeout(700); const shn1 = await page.evaluate(() => JSON.stringify(window.novaShortages && window.novaShortages.list ? window.novaShortages.list().length : -1));
at(3, '«سجّل نقص» records the shortage and the cart is still empty', shn0 !== shn1 && (await cartNames()).length === 0, shn0 + '→' + shn1 + ' inView=' + inView + ' list=' + (await page.evaluate(() => localStorage.getItem('nova-rx-shortages-v1'))));
await search('سيتامول'); await page.keyboard.press('Enter'); await page.waitForTimeout(900); const ent = await cartNames();
at(3, 'Enter on the zero-stock row (the first one) does not add it either', ent.length === 0, JSON.stringify(ent));
await search('سيتامول'); const sub = await page.locator('#suggestionsBox .suggestion-item:not(.nx-gone)').first().textContent(); await page.locator('#suggestionsBox .suggestion-item:not(.nx-gone)').first().click(); await page.waitForTimeout(800); const c3 = await cartNames();
at(3, 'a substitute from the list adds normally in one click', c3.length === 1 && !/سيتامول/.test(c3[0]), JSON.stringify([sub.replace(/\s+/g, ' ').slice(0, 50), c3]));
await page.evaluate(() => localStorage.removeItem('nova-rx-test-mode-v1')); await fresh();
}
// ---------- 5 strip sale: one click from the search row (after the one-time registration with approval)
if (run(5)) {
await fresh(); await page.evaluate(() => localStorage.removeItem('nova-rx-test-mode-v1')); await page.reload(); await readyAny(); await page.waitForTimeout(1000); await fresh();
await search('بانادول 24'); const r0 = await page.evaluate(() => [...document.querySelectorAll('#suggestionsBox .suggestion-item')].filter(r => /PANADOL 24TAB/.test(r.innerText)).map(r => !!r.querySelector('.nx-strip'))[0]);
at(4, 'before any strips count is registered the row has NO strip button (a count is never guessed)', r0 === false, String(r0));
await fresh(); await add('بانادول 24'); await page.waitForTimeout(600); await mclick('#invoiceTableBody .nova-frac-btn'); await page.waitForTimeout(700);
await page.locator('#nxPkStrips').click(); await page.keyboard.type('2', { delay: 60 }); await mclick('.nx-pk-setup button[type=submit]'); await page.waitForTimeout(800);
const d0 = await sdlg(); at(4, 'the one-time registration asks for an owner / manager approval', !!d0 && /شرايط|شريط/.test(d0), d0); await typeApprover('د. سعاد'); await page.waitForTimeout(900); await page.keyboard.press('Escape'); await page.waitForTimeout(400); await fresh();
await search('بانادول 24'); const btn = await page.evaluate(() => { const r = [...document.querySelectorAll('#suggestionsBox .suggestion-item')].find(r => /PANADOL 24TAB/.test(r.innerText)); const b = r && r.querySelector('.nx-strip'); return b ? b.innerText.replace(/\s+/g, ' ') : null; }); await shotN('g5-row');
at(4, 'the search row now has «شريط 6.75»', !!btn && /شريط/.test(btn) && /6\.75/.test(btn), String(btn));
const before = await cartNames(); const nd0 = await sdlg(); await page.locator('#suggestionsBox .suggestion-item', { hasText: 'PANADOL 24TAB' }).first().locator('.nx-strip').click(); await page.waitForTimeout(900); const L = await cartNames(); await shotN('g5-added');
at(4, 'ONE click adds one strip at 6.75 (cart: a single strip line) with no window opening', before.length === 0 && L.length === 1 && /\|strip\|1\|6\.75$/.test(L[0]) && !(await sdlg()) && !(await page.evaluate(() => !!document.getElementById('novaFracPopover'))), JSON.stringify(L));
const tot = await totalNow(); at(4, 'the total is 6.75', Math.abs(tot - 6.75) < 0.01, String(tot));
await search('بانادول 24'); await page.locator('#suggestionsBox .suggestion-item', { hasText: 'PANADOL 24TAB' }).first().locator('.nx-strip').click(); await page.waitForTimeout(800); const L2 = await cartNames(); at(4, 'a second click makes it 2 strips (13.50)', L2.length === 1 && /\|strip\|2\|6\.75$/.test(L2[0]), JSON.stringify(L2));
await fresh();
}
// ---------- 7 test items only in an explicit test mode
if (run(7)) {
await fresh(); await page.evaluate(() => localStorage.removeItem('nova-rx-test-mode-v1')); await page.reload(); await readyAny(); await page.waitForTimeout(1000); await fresh();
const bad = []; for (const q of ['اختبار', 'سيتامول', 'تجريبي', 'كافيمول', 'كونكور', 'شامبو']) { await search(q); const rows = await boxRows(); if (rows.some(r => /\[اختبار\]|\[تجريبي\]|صنف اختبار|تجريبي/.test(r))) bad.push(q + ' → ' + rows.filter(r => /\[اختبار\]|\[تجريبي\]|صنف اختبار|تجريبي/.test(r)).join(' / ').slice(0, 120)); }
await shotN('g7-normal'); at(6, 'normal sale search shows NO test item for «اختبار» or any other word (6 words tried)', bad.length === 0, JSON.stringify(bad));
await search('بانادول'); const real = (await boxRows()).length; at(6, 'real items still show normally', real >= 5, String(real));
await page.evaluate(() => localStorage.setItem('nova-rx-test-mode-v1', '1')); await page.reload(); await readyAny(); await page.waitForTimeout(1000); await fresh(); await search('اختبار'); const tm = await boxRows(); await shotN('g7-testmode');
at(6, 'explicit test mode shows them again', tm.some(r => /\[اختبار\]/.test(r)), JSON.stringify(tm.slice(0, 2)));
await page.evaluate(() => localStorage.removeItem('nova-rx-test-mode-v1')); await page.reload(); await readyAny(); await page.waitForTimeout(800); await fresh();
}
// ---------- 8 concentration group headings from the item's strength DATA; no strength = no invented group
if (run(8)) {
await fresh(); await page.evaluate(() => localStorage.removeItem('nova-rx-test-mode-v1')); await search('باراسيتامول'); await page.waitForTimeout(500); const ks = await boxKids(); await shotN('g8-groups');
const heads = ks.filter(k => /nx-gh-conc/.test(k.cls)).map(k => k.txt); const order = ks.map(k => (k.row ? 'R' : /nx-gh-ing/.test(k.cls) ? 'I' : /nx-gh-conc/.test(k.cls) ? 'G' : '?'));
at(7, 'the «باراسيتامول» search has labelled concentration headings (500 and 1000 مجم)', heads.length >= 2 && heads.some(h => /500 مجم/.test(h)) && heads.some(h => /1000 مجم/.test(h)), JSON.stringify(heads));
const firstGrp = order.indexOf('G'); const ungrouped = ks.slice(0, firstGrp).filter(k => k.row).map(k => k.txt);
at(7, 'items with NO known strength (Extra = paracetamol + caffeine) are listed first under no concentration heading', ungrouped.length >= 1 && ungrouped.every(t => !/\d+ مجم/.test(t.replace(/Paracetamol \+ Caffeine/g, ''))), JSON.stringify(ungrouped.map(t => t.slice(0, 40))));
const g500 = ks.findIndex(k => /nx-gh-conc/.test(k.cls) && /500/.test(k.txt)); const g1000 = ks.findIndex(k => /nx-gh-conc/.test(k.cls) && /1000/.test(k.txt)); const cetal1000 = ks.findIndex(k => k.row && /CETAL 1000MG/.test(k.txt));
at(7, 'every row sits under its own heading (the 1000 item is under «1000 مجم», after the 500 group)', g500 >= 0 && g1000 > g500 && cetal1000 > g1000, JSON.stringify([g500, g1000, cetal1000]));
const cnt = heads.map(h => Number((/— (\d+) صنف/.exec(h) || [])[1] || 0)); const rowsUnder = []; let cur = -1; ks.forEach(k => { if (/nx-gh-conc/.test(k.cls)) { rowsUnder.push(0); cur = rowsUnder.length - 1; } else if (/nx-gh/.test(k.cls)) cur = -1; else if (k.row && cur >= 0) rowsUnder[cur]++; });
at(7, 'each heading\'s count equals the rows under it (no invented numbers)', JSON.stringify(cnt) === JSON.stringify(rowsUnder), JSON.stringify([cnt, rowsUnder]));
await fresh();
}
// ---------- 9a receipt PDF + device payload carry the fee / points lines like the screen receipt; returns of points; fee never refunded on a partial return
const seedDrv = () => page.evaluate(() => { const v = JSON.parse(localStorage.getItem('nova-rx-dlv-local-v1') || '{}'); v.drivers = [{ id: 'LD-T1', name: 'سامي الطيار', phone: '', at: Date.now(), synced: true }]; v.jobs = v.jobs || []; v.ledger = v.ledger || []; localStorage.setItem('nova-rx-dlv-local-v1', JSON.stringify(v)); });
const pdfTxt = sale => page.evaluate(s => window.novaReceipt.buildPdf(s).lines.map(String), sale);
const openRet9 = async () => { await mclick('#btnSaleMore'); await page.waitForTimeout(300); await mclick('#nxRetNumBtn'); await page.waitForTimeout(600); };
const retQty9 = async (v, why) => { await page.locator('input[data-i="0"]').click(); await page.keyboard.press('Control+A'); await page.keyboard.type(v, { delay: 60 }); await page.locator('#nxRetReason').click(); await page.keyboard.press('Control+A'); await page.keyboard.type(why, { delay: 40 }); await mclick('#nxRetOk'); await page.waitForTimeout(800); };
if (run(9)) {
await fresh(); await seedDrv();
await regCust2('ليلى حسن', '01099887766'); await page.waitForTimeout(500); await clearCart().catch(() => {});
await add('بنادول ادفانس 24'); await add('بنادول ادفانس 24'); await page.waitForTimeout(500); await typeSlow('#nxP_cash', '62'); await confirmPay(); await closeRcpt();
await attach2('ليلى حسن'); await add('بنادول ادفانس 24'); await add('بنادول ادفانس 24'); await page.waitForTimeout(700); const g0 = await totalNow();
await mclick('#nxDiscBtn'); await page.waitForTimeout(500); await mclick('#nxDiscPre [data-pre="10"]'); await page.waitForTimeout(500); await mclick('#nxDiscBtn'); await page.waitForTimeout(500); await mclick('#nxDiscPre [data-pts]'); await page.waitForTimeout(600);
await mclick('#nxDlv'); await page.waitForTimeout(800); await mclick('#nxDlvAddr'); await page.keyboard.type('7 شارع الهرم', { delay: 35 }); await mclick('#nxDlvFee'); await page.keyboard.type('15', { delay: 60 }); await page.locator('#nxDlvDrv').selectOption({ label: 'سامي الطيار' }); await page.waitForTimeout(400);
const tB = await totalNow(); await typeSlow('#nxP_cash', String(tB)); await confirmPay(); const sB = await newest2(); await closeRcpt();
at(8, 'setup: delivery sale with 10% + points + fee 15 + address + driver (total ' + tB + ')', sB.deliveryFee === 15 && sB.pointsRedeemed >= 1 && /الهرم/.test(sB.deliveryAddress || '') && sB.driverId === 'LD-T1', JSON.stringify([g0, sB.total, sB.discount, sB.pointsRedeemed, sB.pointsEarned]));
const pl = await pdfTxt(sB).catch(e => [String(e)]); const pj = pl.join(' | '); await shotN('g9-sale');
at(8, 'the receipt PDF has the discount, the points-redemption, the delivery-fee, the earned-points and the address lines', /الخصم/.test(pj) && /استبدال نقاط/.test(pj) && /رسم التوصيل/.test(pj) && /نقاط مكتسبة/.test(pj) && /الهرم/.test(pj), pj.slice(0, 700));
const px = await page.evaluate(s => window.__nxRcX ? window.__nxRcX(s) : null, sB);
at(8, 'the device-print payload carries the same fields (discount, points redeemed + earned, fee, address)', !!px && px.deliveryFee === 15 && px.pointsRedeemed === sB.pointsRedeemed && px.pointsEarned === sB.pointsEarned && /الهرم/.test(px.deliveryAddress || ''), JSON.stringify(px));
const lm = await page.evaluate(() => { const o = []; const c = { create: window.NovaDevicePrint && window.NovaDevicePrint.create }; return !!c.create; }); 
// partial return (1 of 2 units): points deducted / restored in proportion, the delivery fee stays
await attach2('ليلى حسن'); const c0 = await cardTxt(); const p0 = Number((/(\d+) نقطة/.exec(c0) || [])[1]);
await openRet9(); await retQty9('1', 'واحدة تالفة'); const rets = await page.evaluate(() => window.novaSales.returns()); const rt = rets[rets.length - 1]; const rr = Math.min(1, rt.amount / sB.total); const exp = p0 + (Math.round(sB.pointsRedeemed - Math.round(sB.pointsRedeemed * rr)) * -1 + sB.pointsRedeemed) * 0 ;
await attach2('ليلى حسن'); const c1 = await cardTxt(); const p1 = Number((/(\d+) نقطة/.exec(c1) || [])[1]);
const dEarn = Math.round(sB.pointsEarned * rr), dRed = Math.round(sB.pointsRedeemed * rr);
at(8, 'a partial return refunds the goods only — the delivery fee is NOT refunded (' + rt.amount + ' of ' + sB.total + ')', Math.abs(rt.amount - (sB.total - 15) / 2) < 0.03, JSON.stringify([rt.amount, sB.total]));
at(8, 'the points follow the money returned: earned points deducted pro-rata and redeemed points returned pro-rata', p1 === p0 - dEarn + dRed, JSON.stringify({ before: p0, after: p1, dEarn, dRed, rr: Math.round(rr * 1000) / 1000 }));
await fresh();
}
// ---------- 9b fee after the order went out (approval + log), card above the total (visible note), custody collection session
if (run(10)) {
await fresh(); await seedDrv();
await regCust2('رنا فؤاد', '01033221100'); await page.waitForTimeout(500); await clearCart().catch(() => {});
const mk = async (drv, fee) => { await attach2('رنا فؤاد'); await add('بنادول ادفانس 24'); await add('بنادول ادفانس 24'); await page.waitForTimeout(700); await mclick('#nxDlv'); await page.waitForTimeout(800); await mclick('#nxDlvAddr'); await page.keyboard.type('3 شارع الجيش', { delay: 35 }); await mclick('#nxDlvFee'); await page.keyboard.type(fee, { delay: 60 }); if (drv) await page.locator('#nxDlvDrv').selectOption({ label: 'سامي الطيار' }); await page.waitForTimeout(400); await typeSlow('#nxP_cash', String(await totalNow())); await confirmPay(); const s = await newest2(); await closeRcpt(); return s; };
const sOut = await mk(true, '12'); const rN0 = await page.evaluate(() => window.novaSales.returns().length);
await openRet9(); await retQty9('2', 'رجوع الكل'); const dOut = await sdlg(); await shotN('g10-feeout');
at(8, 'returning everything on an order that already went out stops at the approval and the message names the delivery fee', !!dOut && /رسم التوصيل/.test(dOut) && /12\.00/.test(dOut) && (await page.evaluate(() => window.novaSales.returns().length)) === rN0, dOut);
await typeApprover('منى'); const eC = await saErr(); at(8, 'the cashier cannot approve it', /غير الكاشير/.test(eC), eC);
await typeApprover('د. سعاد'); await page.waitForTimeout(1000); const rl = await page.evaluate(() => window.novaSales.returns()); const lastR = rl.find(r => Math.abs(r.amount - sOut.total) < 0.02);
const lgF = (await logs()).filter(x => x.kind === 'return' && /رسم توصيل/.test(x.ref));
at(8, 'with the approval the full return (fee included) is saved and a log line records the fee refund with the approver', rl.length === rN0 + 1 && Math.abs(lastR.amount - sOut.total) < 0.02 && lgF.length === 1 && lgF[0].ap === 'د. سعاد' && Math.abs(lgF[0].amount - 12) < 0.01, JSON.stringify([lastR && lastR.amount, sOut.total, lgF]));
const sWait = await mk(false, '10'); const rN1 = await page.evaluate(() => window.novaSales.returns().length);
await openRet9(); await retQty9('2', 'قبل الخروج'); const dW = await sdlg(); at(8, 'an order that has NOT gone out: the return approval does not mention a fee exception, and the fee comes back with the full return', !!dW && !/رغم إن الطلب خرج/.test(dW), dW);
await typeApprover('د. سعاد'); await page.waitForTimeout(1000); const rl2 = await page.evaluate(() => window.novaSales.returns()); const l2 = rl2[rl2.length - 1]; const lgW = (await logs()).filter(x => x.kind === 'return' && /رسم توصيل/.test(x.ref));
at(8, 'before it goes out the fee is refunded with the full return, and no fee-after-out line is logged for it', rl2.length === rN1 + 1 && rl2.some(r => Math.abs(r.amount - sWait.total) < 0.02) && lgW.length === 1, JSON.stringify([rl2.map(r => r.amount), sWait.total, lgW.length]));
// card above the total
await fresh(); await add('بنادول ادفانس 24'); await page.waitForTimeout(600); await mclick('#nxPayMore'); await page.waitForTimeout(500); await page.locator('#nxP_card').click(); await page.keyboard.type('40', { delay: 80 }); await mclick('#nxPayMore'); await page.waitForTimeout(500);
const capNote = await page.evaluate(() => { const e = document.getElementById('nxCapNote'); return e && !e.hidden ? e.textContent : null; }); const cv = await page.locator('#nxP_card').inputValue(); await shotN('g10-cap');
at(8, 'a card amount above the total (40 on 31.00) is set to the total with a visible note «اتظبطت على الإجمالي»', cv === '31.00' && /اتظبطت على الإجمالي/.test(capNote || ''), JSON.stringify([cv, capNote]));
const nCap = await nSales(); const okBtn = await why(); await confirmPay(); const sCap = await newest2(); at(8, 'the sale is not stopped: it completes with the card = 31.00', (await nSales()) === nCap + 1 && Math.abs(sCap.total - 31) < 0.01 && sCap.payment === 'card', JSON.stringify([okBtn, sCap.total, sCap.payment, sCap.tenders])); await closeRcpt();
await fresh();
}
// ---------- 9c custody collection session with a LOCAL driver: one approval, every entry logged, «قفل», expiry, no delete
if (run(11)) {
await fresh(); await seedDrv();
await regCust2('سلمى نبيل', '01044556677'); await page.waitForTimeout(500); await clearCart().catch(() => {});
await add('بنادول ادفانس 24'); await page.waitForTimeout(600); await mclick('#nxDlv'); await page.waitForTimeout(800); await mclick('#nxDlvAddr'); await page.keyboard.type('9 شارع التحرير', { delay: 35 }); await mclick('#nxDlvFee'); await page.keyboard.type('15', { delay: 60 }); await page.locator('#nxDlvDrv').selectOption({ label: 'سامي الطيار' }); await page.waitForTimeout(400);
await typeSlow('#nxP_cash', String(await totalNow())); await confirmPay(); const sC = await newest2(); await closeRcpt();
await page.evaluate(() => document.getElementById('novaDlvTab').click()); await page.waitForTimeout(2500);
await smclick('[data-nx-ldone]'); await page.waitForTimeout(800);
const bl0 = await page.evaluate(() => ({ coll: !!document.querySelector('[data-nx-coll]'), holds: /معاه/.test(document.getElementById('nxDlvLocD') ? document.getElementById('nxDlvLocD').innerText : ''), sess: !!document.getElementById('nxDlvSess') }));
at(8, 'the cashier sees no custody amount, no collection button and no session strip before the approval', !bl0.coll && !bl0.holds && !bl0.sess, JSON.stringify(bl0));
await page.locator('#nxDlvUnlock button').click(); await page.waitForTimeout(500); await typeApprover('د. سعاد'); await page.waitForTimeout(2000); await shotN('g11-open');
const op = await page.evaluate(() => ({ strip: (document.getElementById('nxDlvSess') || {}).innerText, holds: (document.getElementById('nxDlvLocD') || {}).innerText, coll: !!document.querySelector('[data-nx-coll]') }));
at(8, 'after ONE approval the session strip shows who approved and for how long, with the custody (46.00) and the collection button', /سعاد/.test(op.strip || '') && /د/.test(op.strip || '') && /46\.00/.test(op.holds || '') && op.coll, JSON.stringify(op));
await smclick('[data-nx-coll]'); await page.waitForTimeout(400); await page.locator('#novaDlvView .nx-coll [name=amount]').fill('30'); await page.locator('#novaDlvView .nx-coll [name=method]').selectOption('instapay'); await smclick('#novaDlvView .nx-coll button[type=submit]'); await page.waitForTimeout(1200);
const d1 = await sdlg(); const cus1 = await page.evaluate(() => (document.getElementById('nxDlvLocD') || {}).innerText.replace(/\s+/g, ' '));
at(8, 'the first collection (30, InstaPay) is recorded with NO second dialog and the custody drops to 16.00', !d1 && /16\.00/.test(cus1) && /إنستاباي/.test(cus1) && /سعاد/.test(cus1), JSON.stringify([d1, cus1])); await shotN('g11-entry');
await smclick('[data-nx-coll]'); await page.waitForTimeout(600); await page.locator('#novaDlvView .nx-coll [name=amount]').fill('16'); await smclick('#novaDlvView .nx-coll button[type=submit]'); await page.waitForTimeout(1200);
const lg = (await logs()).filter(x => x.kind === 'coll'); const led = await page.evaluate(() => JSON.parse(localStorage.getItem('nova-rx-dlv-local-v1')).ledger);
at(8, 'the second collection in the same session is also recorded; every entry is logged with driver, amount, method and the approver\'s name', lg.length === 2 && lg.every(x => /سامي/.test(x.ref) && /سعاد/.test(x.ap)) && lg.some(x => x.amount === 30 && /إنستاباي/.test(x.ref)) && lg.some(x => x.amount === 16), JSON.stringify(lg));
at(8, 'the local ledger keeps both entries and the original collection (append-only)', led.length === 3 && led.filter(x => x.kind === 'settle').length === 2 && led.some(x => x.kind === 'collect' && x.amount === 46), JSON.stringify(led.map(x => [x.kind, x.amount, x.method, x.ap])));
const delUi = await page.evaluate(() => [...document.querySelectorAll('#novaDlvView button')].filter(b => /مسح|حذف|delete|تعديل/i.test(b.textContent)).length); at(8, 'there is no delete / edit button for any recorded entry', delUi === 0, String(delUi));
await smclick('[data-nx-lock]'); await page.waitForTimeout(900);
const lk = await page.evaluate(() => ({ coll: !!document.querySelector('[data-nx-coll]'), sess: !!document.getElementById('nxDlvSess'), holds: /معاه/.test((document.getElementById('nxDlvLocD') || { innerText: '' }).innerText), unlock: !!document.getElementById('nxDlvUnlock') }));
at(8, '«قفل» closes the session at once: strip, custody and collection button are gone and the approval is asked for again', !lk.coll && !lk.sess && !lk.holds && lk.unlock, JSON.stringify(lk));
await page.locator('#nxDlvUnlock button').click(); await page.waitForTimeout(500); await typeApprover('د. نبيل'); await page.waitForTimeout(1500); const reopened = await page.evaluate(() => /نبيل/.test((document.getElementById('nxDlvSess') || { innerText: '' }).innerText));
await page.evaluate(() => { const o = Date.now; Date.now = () => o() + 11 * 60 * 1000; }); await page.evaluate(() => window.novaDelivery.load()); await page.waitForTimeout(1500);
const ex = await page.evaluate(() => ({ sess: !!document.getElementById('nxDlvSess'), unlock: !!document.getElementById('nxDlvUnlock') }));
at(8, 'a new approval opens a new session (under the new approver) and 10 minutes later it expires by itself', reopened && !ex.sess && ex.unlock, JSON.stringify([reopened, ex]));
await page.evaluate(() => document.querySelector('[data-page=sale],#navSale,[data-nav=sale]') && document.querySelector('[data-page=sale],#navSale,[data-nav=sale]').click()); await goTab('البيع'); await fresh();
}

// ---------- summary
const pts = A9.map(a => a.length > 0 && a.every(Boolean)); const passed = pts.filter(Boolean).length; const base = errors.length === 0; if (!base) console.log('PAGE ERRORS', errors.slice(0, 3));
console.log('RUBRIC (own, not independent): an item passes only when ALL its asserts hold; 9 items + a clean console.');
console.log(`المنافس R37 (شاشة البيع) at ${W}x${H}: items ${passed}/9 [${pts.map(Number).join(',')}] counts [${A9.map(a => a.length).join(',')}] console ${base ? 'clean' : 'ERRORS'}`);
await browser.close(); if ((!ONLY.length && passed < 9) || !base) { console.log('COMPETITOR R37 FAILED'); process.exit(1); } console.log(`COMPETITOR R37 all items pass at ${W}x${H}`);
