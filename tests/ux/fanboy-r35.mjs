// FANBOY-R35 (Nova's independent verdict on fb34r1218's owner hat = 8.8/10, hat = صاحب الصيدلية, sale screen): real mouse + REAL typing at FB_W x FB_H (1366 and 1920).
// A1 sale-screen undo bar for clear-invoice (survives refresh); A2 delivery custody/drivers behind approval; A3 held delete behind approval; A4 credit limit locked; A5 return of everything left needs approval; A6 WhatsApp behind approval; A7 receipt PDF = logged copy; A8 clean-up + must-not-break.
// RUBRIC: own, not independent. Run on the preview host name (test stock is seeded there only):
//   python3 -m http.server 8766 &  NOVA_URL=http://nova-rx-fb1218.localhost:8766/ FB_W=1920 FB_H=1080 SHOTS=preview-shots/r35 node tests/ux/fanboy-r35.mjs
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
const SHOTS_DIR = SHOTS || ''; const shotN = async n => { if (SHOTS_DIR) await page.screenshot({ path: `${SHOTS_DIR}/r35-${n}-${W}.png` }); };
const A9 = Array.from({ length: 8 }, () => []); const at = (i, n, c, d = '') => { A9[i].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[attack ${i + 1}] ` + n + (d ? '  ' + d : '')); };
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
await page.waitForTimeout(6500);
const toastAny = () => page.evaluate(() => [...document.querySelectorAll('#toastContainer .toast,#novaRetToast')].map(t => t.textContent.replace(/\s+/g, ' ')).join('|'));
const dlCount = { n: 0, last: null }; page.on('download', d => { dlCount.n++; dlCount.last = d; });
const regCust = async (nm, ph, lim) => { await page.locator('#mainSearchInput').click(); await page.keyboard.press('F3'); await page.waitForTimeout(500); await page.keyboard.type(nm.split(' ')[0], { delay: 40 }); await page.waitForTimeout(800); await page.keyboard.press('Enter'); await page.waitForTimeout(700);
  await page.locator('#novaQrPhone').click(); await page.keyboard.type(ph, { delay: 40 }); await page.locator('#novaQrName').click(); await page.keyboard.type(nm, { delay: 40 }); };
const submitReg = async () => { await page.locator('#novaQuickRegForm button[type=submit]').click(); await page.waitForTimeout(900); };
const custLimit = ph => page.evaluate(async ph => { if (!window.novaCreditLimit) await window.novaLazy.load(); const c = JSON.parse(localStorage.getItem('nova-rx-demo-customers-v1') || '[]').find(x => x.phone === ph); return c ? { id: c.id, lim: window.novaCreditLimit.limit(c.id) } : null; }, ph);
const sdlgT = async () => { await page.waitForTimeout(500); return sdlg(); };

// ---------- A1 undo of «مسح الفاتورة» from the sale screen itself, surviving a refresh
await add('بنادول'); await page.waitForTimeout(500); await qtyType('2');
await regCust('هدى كمال', '01055443322'); await submitReg();
await mclick('#nxDiscBtn'); await page.waitForTimeout(500); await page.keyboard.type('5', { delay: 90 }); await clickAway(); await typeCash('7');
const pre1 = await page.evaluate(() => ({ q: window.novaCartLines().map(l => l.qty), pct: document.getElementById('inputPercentDiscount').value, cash: document.getElementById('nxP_cash').value, cust: [...document.querySelectorAll('[data-ncc=name]')].map(e => e.textContent).join('') }));
await clearCart(); await page.waitForTimeout(600); const t1 = await toastAny(); at(0, 'clear invoice: cart empty and the undo toast shows', (await lines()) === 0 && /تم مسح الفاتورة/.test(t1), JSON.stringify([pre1, t1]));
await page.waitForTimeout(21500); const t1b = await toastAny(); at(0, 'the toast is gone after ~20 s', !/تم مسح الفاتورة/.test(t1b));
const bar0 = await page.locator('#nxUndoBar').innerText().catch(() => ''); at(0, 'the sale screen itself shows «آخر عملية قابلة للتراجع: مسح الفاتورة» with the item count (no approval, no day figures)', /آخر عملية قابلة للتراجع/.test(bar0) && /مسح الفاتورة/.test(bar0) && /1 صنف/.test(bar0) && !/إجمالي اليوم|مبيعات اليوم/.test(bar0) && (await stNow()) === 'sale/', bar0); await shotN('a1-bar');
await page.reload(); await ready(); await page.waitForTimeout(2500);
const bar1 = await page.locator('#nxUndoBar').innerText().catch(() => ''); at(0, 'after a page refresh the bar is still there (snapshot is stored, not in memory) and the cart is empty', /مسح الفاتورة/.test(bar1) && (await lines()) === 0, bar1); await shotN('a1-bar-after-reload');
await mclick('[data-nx-undo]'); await page.waitForTimeout(1600);
const post1 = await page.evaluate(() => ({ q: window.novaCartLines().map(l => l.qty), pct: document.getElementById('inputPercentDiscount').value, cash: document.getElementById('nxP_cash').value, cust: [...document.querySelectorAll('[data-ncc=name]')].map(e => e.textContent).join(''), bar: !!document.getElementById('nxUndoBar') })); const lg1 = await logs();
at(0, 'one press (no approval dialog): items + discount + customer + the typed cash come back exactly as they were', !(await sdlg()) && JSON.stringify(post1.q) === JSON.stringify(pre1.q) && post1.pct === pre1.pct && post1.cash === pre1.cash && post1.cust === pre1.cust, JSON.stringify([pre1, post1])); await shotN('a1-restored');
at(0, 'the log has the clear line and the opposite «تراجع عن مسح الفاتورة» line; the bar is gone', lg1.some(x => x.kind === 'clear') && lg1[0].kind === 'undo' && /تراجع عن مسح الفاتورة/.test(lg1[0].ref) && !post1.bar, JSON.stringify(lg1.slice(0, 2)));
await clearCart(); await page.waitForTimeout(500); await add('بنادول'); await page.waitForTimeout(600); await mclick('[data-nx-undo]'); await page.waitForTimeout(700); const tb = await toastAny();
at(0, 'with an invoice already running the bar refuses with the same message and leaves the invoice alone', /فيه فاتورة شغالة/.test(tb) && (await lines()) === 1, tb);
await page.evaluate(() => { const o = JSON.parse(localStorage.getItem('nova-rx-last-undo-v1')); o.by = 'فلانة'; localStorage.setItem('nova-rx-last-undo-v1', JSON.stringify(o)); }); await add('بنادول'); await page.waitForTimeout(700);
at(0, 'an action by another cashier is not offered on this cashier\'s screen', !(await page.locator('#nxUndoBar').count())); await fresh();

// ---------- A2 delivery: custody + drivers behind the approval
await page.addInitScript(() => {}); await page.evaluate(() => { sessionStorage.setItem('nova.dlv.token', 'tok'); localStorage.setItem('nova.delivery.api', 'http://127.0.0.1:8766'); });
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }; const posts = [];
await page.route('**/api/v1/dlv/**', r => { const u = r.request().url(); if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: CORS }); if (r.request().method() === 'GET' && /board/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', headers: CORS, body: JSON.stringify({ now: 1800000000, kpis: { today: 3, ready: 1, preparing: 1, out: 1, delivered: 0, late: 0, failed: 0, custody: 12550, avgMin: 20 }, jobs: [{ id: 'j1', status: 'ready', customer: 'عميل التوصيل', invoiceNo: 'S-000900', collect: 5000, phone: '01000000000', readyAt: 1799999000, createdAt: 1799998000 }, { id: 'j2', status: 'preparing', customer: 'عميل تاني', invoiceNo: 'S-000901', collect: 0, createdAt: 1799998500 }], drivers: [{ id: 'd1', name: 'سامي الطيار', active: true, active_jobs: 1, custody: { outstanding: 12550 }, doneToday: 2, avgMin: 18 }], requests: [] }) }); posts.push(u); return r.fulfill({ status: 200, contentType: 'application/json', headers: CORS, body: '{"ok":true}' }); });
await page.evaluate(() => document.getElementById('novaDlvTab').click()); await page.waitForTimeout(2500);
const dv = () => page.evaluate(() => { const v = document.getElementById('novaDlvView'); return v && !v.hidden ? v.innerText.replace(/\s+/g, ' ') : null; });
const d2 = await dv(); const dom2 = await page.evaluate(() => { const v = document.getElementById('novaDlvView'); return { cust: !!v.querySelector('.dlv-cust'), add: !!v.querySelector('[data-dlv-act=add-driver]'), settle: !!v.querySelector('[data-dlv-act=settle]'), money: /125\.50/.test(v.textContent), holds: /معاه/.test(v.textContent) }; });
at(1, 'cashier opens «التوصيل»: no custody amount (no «.dlv-cust» block, no 125.50), no «+ طيار», no «استلام نقدية» anywhere in the page (not even hidden)', d2 && !/معاه/.test(d2) && !dom2.cust && !dom2.add && !dom2.settle && !dom2.money && !dom2.holds, JSON.stringify([dom2, d2 && d2.slice(0, 200)])); await shotN('a2-dlv-cashier');
at(1, 'he still sees the operational picture: counts (3 today / 1 ready), the order cards with their states and the driver «سامي الطيار» as «في رحلة»', d2 && /النهارده 3/.test(d2) && /جاهز 1/.test(d2) && /S-000900/.test(d2) && /بيتجهز|جاهز/.test(d2) && /سامي الطيار/.test(d2) && /في رحلة/.test(d2), d2 && d2.slice(0, 260));
await page.locator('#nxDlvUnlock button').click(); const ad = await sdlgT(); at(1, 'the one approval row asks the owner / manager approval', ad && /العهدة مع الطيارين وإدارة الطيارين/.test(ad), ad && ad.slice(0, 80));
await typeApprover('منى'); const e2 = await saErr(); at(1, 'approver = the cashier is refused', /غير الكاشير/.test(e2), e2);
await typeApprover('د. سعاد'); await page.waitForTimeout(2200); const d2b = await dv();
at(1, 'after approval the custody (125.50) and «+ طيار» appear and the log has the open line with the approver', d2b && /125\.50/.test(d2b) && /\+ طيار/.test(d2b) && (await logs()).some(x => x.kind === 'open' && x.ref === 'العهدة مع الطيارين وإدارة الطيارين' && x.ap === 'د. سعاد'), JSON.stringify([d2b && d2b.slice(0, 120), await openLines()])); await shotN('a2-dlv-owner');
await page.locator('[data-dlv-act=add-driver]').click(); await page.locator('[data-dlv-form=driver] [name=name]').fill('طيار جديد'); await page.locator('[data-dlv-form=driver] [name=pin]').fill('1234'); await page.locator('[data-dlv-form=driver] button[type=submit]').click(); await page.waitForTimeout(1200);
at(1, 'adding a driver after the approval is logged with the approver', (await logs()).some(x => x.kind === 'drv' && /طيار جديد/.test(x.ref) && x.ap === 'د. سعاد' && x.by === 'منى') && posts.some(u => /driver/.test(u)), JSON.stringify((await logs()).filter(x => x.kind === 'drv')));
await page.getByText('البيع', { exact: true }).first().click(); await page.waitForTimeout(1000); await page.evaluate(() => document.getElementById('novaDlvTab').click()); await page.waitForTimeout(2500); const d2c = await dv();
at(1, 'back on the sale screen and in again: locked again (no custody)', d2c && !/125\.50/.test(d2c) && !/\+ طيار/.test(d2c), d2c && d2c.slice(0, 120)); await page.getByText('البيع', { exact: true }).first().click(); await page.waitForTimeout(1000);

// ---------- A3 held invoice: resume stays, delete needs approval and is logged
await fresh(); await add('بنادول'); await page.waitForTimeout(500); await mclick('#holdCurrentInvoice'); await page.waitForTimeout(900);
const held0 = await page.evaluate(() => JSON.parse(localStorage.getItem('nova-rx-held-invoices-v1') || '[]').length); const hrec = await page.evaluate(() => JSON.parse(localStorage.getItem('nova-rx-held-invoices-v1') || '[]')[0]);
await mclick('#btnHeldInvoices'); await page.waitForTimeout(700); await mclick('[data-held-delete]'); const dh = await sdlgT();
at(2, 'delete (×) on a held invoice stops at the approval, naming the number, amount and cashier', dh && /حذف الفاتورة المعلّقة/.test(dh) && new RegExp(String(hrec.saleNumber || hrec.tmp || hrec.id)).test(dh) && /الكاشير/.test(dh) && held0 === 1, dh && dh.slice(0, 200)); await shotN('a3-held-ask');
await page.keyboard.press('Escape'); await page.waitForTimeout(600); const held1 = await page.evaluate(() => JSON.parse(localStorage.getItem('nova-rx-held-invoices-v1') || '[]').length);
at(2, 'cancelled: nothing deleted, nothing logged', held1 === 1 && !(await logs()).some(x => x.kind === 'held'));
await mclick('[data-held-delete]'); await sdlgT(); await typeApprover('منى'); const e3 = await saErr(); at(2, 'the cashier cannot approve her own delete', /غير الكاشير/.test(e3) && (await page.evaluate(() => JSON.parse(localStorage.getItem('nova-rx-held-invoices-v1') || '[]').length)) === 1, e3);
await typeApprover('د. سعاد'); await page.waitForTimeout(900); const held2 = await page.evaluate(() => JSON.parse(localStorage.getItem('nova-rx-held-invoices-v1') || '[]').length); const hl = (await logs()).find(x => x.kind === 'held');
at(2, 'with an owner approval the delete happens and the log line has number, amount, the held-by cashier and the approver', held2 === 0 && hl && hl.ap === 'د. سعاد' && new RegExp(String(hrec.saleNumber || hrec.tmp || hrec.id)).test(hl.ref) && hl.amount === hrec.total, JSON.stringify(hl));
await fresh(); await add('بنادول'); await page.waitForTimeout(500); await mclick('#holdCurrentInvoice'); await page.waitForTimeout(900); await mclick('#btnHeldInvoices'); await page.waitForTimeout(700); await mclick('[data-held-resume]'); await page.waitForTimeout(900);
at(2, 'resuming a held invoice stays with the cashier (no approval, the items come back)', !(await sdlg()) && (await lines()) === 1); await fresh();

// ---------- A4 credit limit
await add('بنادول'); await page.waitForTimeout(500); await page.locator('#mainSearchInput').click(); await page.keyboard.press('F3'); await page.waitForTimeout(500); await page.keyboard.type('نجلاء', { delay: 40 }); await page.waitForTimeout(800); await page.keyboard.press('Enter'); await page.waitForTimeout(700);
await page.locator('#novaQrPhone').click(); await page.keyboard.type('01066554433', { delay: 40 }); await page.locator('#novaQrName').click(); await page.keyboard.type('نجلاء فؤاد', { delay: 40 });
const lf = await page.evaluate(() => { const f = document.getElementById('novaQrLimit'); return { ro: f.readOnly, v: f.value, ph: f.placeholder, tab: f.tabIndex }; }); await shotN('a4-limit-locked');
at(3, 'the credit-limit field is locked and empty for the cashier («من غير حد ائتمان …»)', lf.ro && lf.v === '' && /من غير حد ائتمان/.test(lf.ph) && lf.tab === -1, JSON.stringify(lf));
await page.locator('#novaQrLimit').click({ force: true }); const dl4 = await sdlgT(); at(3, 'clicking it asks for the owner approval instead of letting her type', dl4 && /حد الائتمان للعميل/.test(dl4), dl4 && dl4.slice(0, 90));
await page.keyboard.press('Escape'); await page.waitForTimeout(600); await page.locator('#novaQrLimit').click({ force: true }).catch(() => {}); await page.waitForTimeout(400); if (await sdlg()) { await page.keyboard.press('Escape'); await page.waitForTimeout(500); } await page.keyboard.type('9000', { delay: 40 });
at(3, 'cancelled: typing 9000 does not land in the field (still empty / locked)', await page.evaluate(() => { const f = document.getElementById('novaQrLimit'); return f.readOnly && f.value === ''; }));
const thr = await page.evaluate(async () => { if (!window.novaCreditLimit) await window.novaLazy.load(); await new Promise(r => setTimeout(r, 600)); try { window.novaCreditLimit.setLimit('X', 500); return 'passed'; } catch (e) { return e.message; } });
at(3, 'a script call to setLimit without approval is refused as well', thr === 'approval', thr);
await submitReg(); const cl0 = await custLimit('01066554433'); at(3, 'registering without approval saves the customer with NO limit («من غير حد ائتمان»)', cl0 && (cl0.lim == null || cl0.lim === 0), JSON.stringify(cl0));
const strip4 = await page.evaluate(() => document.getElementById('nxCustLine').innerText.replace(/\s+/g, ' ')); at(3, 'and the strip says «من غير حد ائتمان»', /من غير حد ائتمان/.test(strip4), strip4); await fresh();
await add('بنادول'); await page.waitForTimeout(500); await page.locator('#mainSearchInput').click(); await page.keyboard.press('F3'); await page.waitForTimeout(500); await page.keyboard.type('وفاء', { delay: 40 }); await page.waitForTimeout(800); await page.keyboard.press('Enter'); await page.waitForTimeout(700);
await page.locator('#novaQrPhone').click(); await page.keyboard.type('01022113344', { delay: 40 }); await page.locator('#novaQrName').click(); await page.keyboard.type('وفاء سالم', { delay: 40 });
await page.locator('#novaQrLimit').click({ force: true }); await sdlgT(); await typeApprover('د. سعاد'); await page.waitForTimeout(700);
await page.locator('#novaQrLimit').click(); await page.keyboard.type('1500', { delay: 50 }); const fv = await page.locator('#novaQrLimit').inputValue(); await submitReg(); await page.waitForTimeout(800);
const cl1 = await custLimit('01022113344'); const ll = (await logs()).find(x => x.kind === 'limit');
at(3, 'with an owner approval she can type 1500, it is saved and the log line shows the customer, the value and the approver', fv === '1500' && cl1 && cl1.lim === 1500 && ll && ll.ap === 'د. سعاد' && ll.by === 'منى' && ll.amount === 1500 && /وفاء سالم/.test(ll.ref), JSON.stringify([fv, cl1, ll])); await fresh();

// ---------- A5 return of everything that is left needs the approval
await add('بنادول'); await page.waitForTimeout(500); await qtyType('3'); await typeCash('500'); await confirmBtn(); await closeCard(); const s5 = await newest(); const r5 = await page.evaluate(() => window.novaSales.returns().length);
const openRet5 = async () => { await mclick('#btnSaleMore'); await page.waitForTimeout(300); await mclick('#nxRetNumBtn'); await page.waitForTimeout(600); };
const retQty = async (v, why) => { await page.locator('input[data-i="0"]').click(); await page.keyboard.press('Control+A'); await page.keyboard.type(v, { delay: 60 }); await page.locator('#nxRetReason').click(); await page.keyboard.press('Control+A'); await page.keyboard.type(why, { delay: 40 }); await mclick('#nxRetOk'); await page.waitForTimeout(700); };
await openRet5(); await retQty('1', 'واحدة تالفة'); at(4, 'a partial return (1 of 3) passes with no approval', !(await sdlg()) && (await page.evaluate(() => window.novaSales.returns().length)) === r5 + 1, await toastAny());
await page.waitForTimeout(500); await openRet5(); await retQty('2', 'باقي الكمية'); const d5 = await sdlgT();
at(4, 'returning ALL the rest (2 of 2 left) stops at the owner approval and records nothing yet', d5 && /مرتجع كل الكمية الباقية/.test(d5) && (await page.evaluate(() => window.novaSales.returns().length)) === r5 + 1, d5 && d5.slice(0, 120)); await shotN('a5-return-all');
await typeApprover('منى'); const e5 = await saErr(); at(4, 'the cashier name is refused as the approver', /غير الكاشير/.test(e5), e5);
await typeApprover('د. سعاد'); await page.waitForTimeout(1000); const rl5 = await page.evaluate(() => window.novaSales.returns().find(r => r.lines[0].qty === 2)); const lg5 = (await logs()).find(x => x.kind === 'return' && x.note === 'باقي الكمية');
at(4, 'with the owner approval it goes through (original method cash) and the log has the cashier, amount, reason and the approver', rl5 && rl5.lines[0].qty === 2 && rl5.tenders.every(t => t.method === 'cash') && lg5 && lg5.by === 'منى' && lg5.ap === 'د. سعاد', JSON.stringify([lg5, rl5 && rl5.lines, rl5 && rl5.tenders])); await fresh();

// ---------- A6 WhatsApp
await add('بنادول'); await page.waitForTimeout(700); await mclick('#novaWaBtn'); const d6 = await sdlgT(); const iv6 = await page.evaluate(() => { const e = document.getElementById('novaInboxView'); return !!(e && e.getClientRects().length); });
at(5, 'the WhatsApp button asks the owner approval; no inbox / link step is drawn for the cashier', d6 && /واتساب/.test(d6) && /اعتماد صاحب/.test(d6) && !iv6 && (await stNow()) === 'sale/' && !(await page.evaluate(() => !!document.getElementById('waHistRetry') && document.getElementById('waHistRetry').getClientRects().length > 0)), JSON.stringify([d6 && d6.slice(0, 80), iv6, await stNow()])); await shotN('a6-wa-ask');
await page.keyboard.press('Escape'); await page.waitForTimeout(600); await page.evaluate(() => window.NovaOpenInbox && window.NovaOpenInbox()); const d6b = await sdlgT(); const st6 = await stNow();
at(5, 'a script entry (NovaOpenInbox) is sent back to the sale screen and asks too', !!d6b && st6 === 'sale/', JSON.stringify([d6b && d6b.slice(0, 60), st6])); await page.keyboard.press('Escape'); await page.waitForTimeout(600);
await mclick('#novaWaBtn'); await sdlgT(); await typeApprover('منى'); const e6 = await saErr(); at(5, 'approver = the cashier is refused', /غير الكاشير/.test(e6), e6);
await typeApprover('د. سعاد'); await page.waitForTimeout(1800); at(5, 'after approval the page opens and the log has the line with the approver', (await stNow()).startsWith('inbox') && (await logs()).some(x => x.kind === 'open' && /واتساب/.test(x.ref) && x.ap === 'د. سعاد'), JSON.stringify([await stNow(), await openLines()]));
await page.evaluate(() => window.novaSwitchPage('sale')); await page.waitForTimeout(900); await fresh();

// ---------- A7 receipt PDF = a logged copy
await sale(); await closeCard(); await mclick('#nxRcpt'); await page.waitForTimeout(900); const s7 = await newest(); const n7 = dlCount.n; const lg7 = (await logs()).length;
await mclick('#btnExportReceiptPdf'); await page.waitForTimeout(1200); const pdf = dlCount.last && dlCount.n > n7 ? await dlCount.last.path().then(p => import('node:fs').then(f => f.readFileSync(p).toString('latin1'))).catch(() => '') : ''; const nm7 = dlCount.last ? dlCount.last.suggestedFilename() : '';
const lr = (await logs()).filter(x => x.kind === 'reprint');
at(6, 'download PDF: the file is marked as a copy (name «…-copy.pdf» and «COPY» inside)', dlCount.n > n7 && /-copy\.pdf$/.test(nm7) && /COPY/.test(pdf), JSON.stringify([nm7, /COPY/.test(pdf), pdf.length]));
at(6, 'the activity log has a line for the PDF with the cashier name and the invoice number, like a reprint', lr.some(x => x.by === 'منى' && x.ref === s7.number + ' (PDF)'), JSON.stringify(lr.slice(0, 2)));
await page.keyboard.press('Escape'); await page.waitForTimeout(500); await clickAway();

// ---------- A8 clean-up + must-not-break
const dead = await page.evaluate(() => ({ menu: !!document.getElementById('novaMoreCustomers'), vis: [...document.querySelectorAll('#novaSaleMoreMenu button')].filter(b => b.getClientRects().length).map(b => b.textContent.trim().slice(0, 20)), shiftBar: (() => { const b = document.getElementById('nxAbBackup'); return !b || !b.getClientRects().length; })() }));
at(7, 'the dead customers item is gone from «المزيد»; the menu shows only live items; backup / export stay hidden on the shift page', !dead.menu && !dead.vis.some(t => /العملاء/.test(t)) && dead.shiftBar, JSON.stringify(dead));
await page.evaluate(() => window.novaSwitchPage('customers')); await page.waitForTimeout(900); const gc = await askDlg(); at(7, 'the customers gate still works', !!gc && /العملاء والمديونيات/.test(gc) && (await stNow()) === 'sale/'); await page.keyboard.press('Escape'); await page.waitForTimeout(600);
await page.evaluate(() => window.novaSwitchPage('settings')); await page.waitForTimeout(900); const gs = await askDlg(); at(7, 'the settings gate still works', !!gs && /الإعدادات/.test(gs)); await page.keyboard.press('Escape'); await page.waitForTimeout(600);
await mclick('#nxInvBtn'); const dI = await askDlg(); at(7, 'the invoices list is still behind the approval', !!dI && /قائمة الفواتير/.test(dI)); await page.keyboard.press('Escape'); await page.waitForTimeout(500);
await fresh(); const gAfter = await geoC(); at(7, 'confirm button never moves (empty vs now)', gEmpty && gAfter && gEmpty.every((v, i) => Math.abs(v - gAfter[i]) <= 1.5), JSON.stringify([gEmpty, gAfter]));
at(7, 'no discount-reason field anywhere; no cost / profit text on the sale screen', !(await page.evaluate(() => /سبب الخصم/.test(document.body.innerText))) && !/مكسب|تكلفة/.test(await page.evaluate(() => document.querySelector('.pos-root').innerText)));

// ---------- summary
const pts = A9.map(a => a.length > 0 && a.every(Boolean)); const passed = pts.filter(Boolean).length; const base = errors.length === 0; if (!base) console.log('PAGE ERRORS', errors.slice(0, 3));
console.log('RUBRIC (own, not independent): an attack passes only when ALL its asserts hold; 8 items + a clean console.');
console.log(`صاحب الصيدلية R35 (شاشة البيع) at ${W}x${H}: attacks ${passed}/8 [${pts.map(Number).join(',')}] counts [${A9.map(a => a.length).join(',')}] console ${base ? 'clean' : 'ERRORS'}`);
await browser.close(); if (passed < 8 || !base) { console.log('OWNER R35 FAILED'); process.exit(1); } console.log(`OWNER R35 all attacks pass at ${W}x${H}`);
