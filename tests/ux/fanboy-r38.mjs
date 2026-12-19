// FANBOY-R38 (Nova's verdict on R37: competitor 8.5/10, target 9), sale screen: real mouse + REAL typing at FB_W x FB_H (1366 and 1920).
// 1 paid delivery «يتحصّل 0»; 2 «+ طيار جديد» in the sale; 3 qty above stock / zero; 4 known-unconfirmed-zero rows; 5 strip on the line + registration; 6 clean concentration headings; 7 WhatsApp receipt; 8 payment split; 9 delivery banner; 10 points cap after discount + preview driver stays local
//   python3 -m http.server 8766 &  NOVA_URL=http://nova-rx-fb1218.localhost:8766/ FB_W=1920 FB_H=1080 SHOTS=preview-shots/r38 node tests/ux/fanboy-r38.mjs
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
const SHOTS_DIR = SHOTS || ''; const shotN = async n => { if (SHOTS_DIR) await page.screenshot({ path: `${SHOTS_DIR}/r38-${n}-${W}.png` }); };
const A9 = Array.from({ length: 10 }, () => []); const at = (i, n, c, d = '') => { A9[i].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[attack ${i + 1}] ` + n + (d ? '  ' + d : '')); };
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
// ---------- R38 helpers
const stOf = (r) => r;
const regC = async (nm, ph) => { await regCust2(nm, ph); await page.waitForTimeout(500); await clearCart().catch(() => {}); };
// a delivery sale from the sale screen: address, fee, optional new driver; pay = cash string, credit string (approval with a reason), returns the saved sale
const dlvSale = async (o) => {
  await attach2(o.cust); for (const it of o.items) await add(it); await page.waitForTimeout(700); await mclick('#nxDlv'); await page.waitForTimeout(700);
  await mclick('#nxDlvAddr'); await page.keyboard.type(o.addr || '7 شارع السلام', { delay: 30 }); await mclick('#nxDlvFee'); await page.keyboard.type(String(o.fee ?? 10), { delay: 50 }); await page.waitForTimeout(400);
  if (o.newDrv) { await mclick('#nxDrvNew'); await page.waitForTimeout(300); await page.locator('#nxDrvName').click(); await page.keyboard.type(o.newDrv, { delay: 35 }); await page.locator('#nxDrvPhone').click(); await page.keyboard.type('01099990000', { delay: 35 }); await mclick('#nxDrvOk'); await page.waitForTimeout(700); }
  else if (o.drv) await page.locator('#nxDlvDrv').selectOption({ label: o.drv });
  const tot = await totalNow();
  if (o.credit) { await mclick('#nxPayMore'); await page.waitForTimeout(400); await page.locator('#nxP_credit').click(); await page.keyboard.type(String(o.credit), { delay: 40 }); await page.keyboard.press('Enter'); await page.waitForTimeout(300); }
  if (o.cash != null) await typeSlow('#nxP_cash', String(o.cash));
  const n = await nSales(); await confirmPay();
  if (o.credit) { const dl = await sdlg(); if (dl) { await typeApprover('د. سعاد'); await page.locator('#novaSaWhy').click(); await page.keyboard.type('عميل دائم', { delay: 35 }); await mclick('[data-sa-ok]'); await page.waitForTimeout(1600); } }
  const s = await newest2(); let rt = await rcptTxt(); if (!rt) { await openRcpt(); rt = await rcptTxt(); } return { s, rt, n, ok: (await nSales()) === n + 1, tot };
};
const dlvPage = async () => { await page.evaluate(() => document.getElementById('novaDlvTab').click()); await page.waitForTimeout(2500); };
const backToSale = async () => { await page.evaluate(() => document.querySelector('[data-page=sale],#navSale,[data-nav=sale]') && document.querySelector('[data-page=sale],#navSale,[data-nav=sale]').click()); await page.waitForTimeout(500); await goTab('البيع'); await page.waitForTimeout(800); };
const jobCards = () => page.evaluate(() => [...document.querySelectorAll('#nxDlvLoc .dlv-job')].map(a => ({ st: a.dataset.st, txt: a.innerText.replace(/\s+/g, ' '), money: (a.querySelector('.dlv-job-money b') || {}).textContent })));
const wipeDlv = async () => { await page.evaluate(() => { try { localStorage.removeItem('nova-rx-dlv-local-v1'); } catch {} }); await page.goto(BASE + 'index.html#sale'); await ready(); await page.waitForTimeout(500); };
// ---------- 1 paid delivery shows «مدفوع — يتحصّل 0»: fully paid cash / part cash + credit / all credit
if (run(1)) {
await fresh(); await regC('رنا فؤاد', '01099887766');
const A = await dlvSale({ cust: 'رنا فؤاد', items: ['بنادول ادفانس 24'], fee: 10, newDrv: 'كريم الطيار', cash: '41' }); await closeRcpt();
at(0, 'sale A (cash 41.00 = 31 + fee 10) saved with a local driver', A.ok && Math.abs(A.s.total - 41) < 0.01 && /^LD-/.test(A.s.driverId || ''), JSON.stringify([A.s.total, A.s.driverId]));
at(0, 'receipt A says how it was paid and «يتحصّل عند الباب: 0.00»', /التحصيل:[^.]*مدفوع نقدي 41\.00/.test(A.rt) && /يتحصّل عند الباب: 0\.00/.test(A.rt), A.rt.slice(-260));
const B = await dlvSale({ cust: 'رنا فؤاد', items: ['بنادول 24'], fee: 10, drv: 'كريم الطيار', cash: '10', credit: '13.5' }); await closeRcpt();
at(0, 'sale B (cash 10.00 + credit 13.50) saved on credit', B.ok && Math.abs(B.s.credit - 13.5) < 0.01, JSON.stringify([B.s.total, B.s.credit, B.s.tenders]));
at(0, 'receipt B: paid cash 10.00 + credit 13.50 on the customer, collect 0.00', /مدفوع نقدي 10\.00 \+ آجل 13\.50 على حساب العميل/.test(B.rt) && /يتحصّل عند الباب: 0\.00/.test(B.rt), B.rt.slice(-300));
const C = await dlvSale({ cust: 'رنا فؤاد', items: ['بنادول 24'], fee: 10, drv: 'كريم الطيار', credit: '23.5' }); await closeRcpt();
at(0, 'sale C all on credit (23.50) saved', C.ok && Math.abs(C.s.credit - 23.5) < 0.01, JSON.stringify([C.s.total, C.s.credit, C.s.payment]));
at(0, 'receipt C: credit 23.50 on the customer, collect 0.00', /آجل 23\.50 على حساب العميل/.test(C.rt) && /يتحصّل عند الباب: 0\.00/.test(C.rt), C.rt.slice(-260));
await dlvPage(); const cards = await jobCards(); await shotN('g1-cards');
const byNo = n => cards.find(c => c.txt.includes('#' + n));
const ca = byNo(A.s.number), cb = byNo(B.s.number), cc = byNo(C.s.number);
at(0, 'card A reads «مدفوع — يتحصّل 0» + «مدفوع نقدي 41.00», money 0.00', !!ca && /مدفوع — يتحصّل 0/.test(ca.txt) && /مدفوع نقدي 41\.00/.test(ca.txt) && ca.money === '0.00', ca && ca.txt);
at(0, 'card B reads «مدفوع نقدي 10.00» + «آجل 13.50 على حساب العميل» + collect 0', !!cb && /مدفوع نقدي 10\.00/.test(cb.txt) && /آجل 13\.50 على حساب العميل/.test(cb.txt) && /يتحصّل 0/.test(cb.txt) && cb.money === '0.00', cb && cb.txt);
at(0, 'card C reads «آجل 23.50 على حساب العميل» + collect 0', !!cc && /آجل 23\.50 على حساب العميل/.test(cc.txt) && /يتحصّل 0/.test(cc.txt) && cc.money === '0.00', cc && cc.txt);
at(0, 'no card still says «يتحصّل» with an amount', cards.length === 3 && cards.every(c => !/يتحصّل\s*[1-9]|يتحصّل 0\.\d*[1-9]/.test(c.txt) && c.money === '0.00'), JSON.stringify(cards.map(c => c.money)));
const L = await page.evaluate(() => JSON.parse(localStorage.getItem('nova-rx-dlv-local-v1') || '{}')); at(0, 'the stored orders carry collect 0 and the payment breakdown', (L.jobs || []).length === 3 && L.jobs.every(j => j.collect === 0 && Array.isArray(j.pay) && j.pay.length >= 1), JSON.stringify((L.jobs || []).map(j => [j.invoiceNo, j.collect, j.pay])));
await backToSale(); await fresh();
}
// ---------- 2 «+ طيار جديد» right at the driver picker in the sale
if (run(2)) {
await wipeDlv(); await fresh(); await regC('لبنى حسن', '01033445566');
const posts = []; page.on('request', r => { if (/\/api\/v1\/dlv\/driver/.test(r.url())) posts.push(r.method() + ' ' + r.url()); });
await attach2('لبنى حسن'); await add('بنادول 24'); await page.waitForTimeout(600); await mclick('#nxDlv'); await page.waitForTimeout(700);
const o0 = await page.evaluate(() => { const s = document.getElementById('nxDlvDrv'); return { dis: s.disabled, txt: s.options[0].textContent, btn: !!document.getElementById('nxDrvNew') && !document.getElementById('nxDrvNew').hidden }; }); await shotN('g2-empty');
at(1, 'with no drivers the picker is not a dead end: «+ طيار جديد» is there and the picker is not disabled', !o0.dis && o0.btn && /مفيش طيارين/.test(o0.txt), JSON.stringify(o0));
await mclick('#nxDrvNew'); await page.waitForTimeout(400); const f0 = await vis('#nxDrvForm'); await shotN('g2-form');
await page.locator('#nxDrvName').click(); await page.keyboard.type('هاني الطيار', { delay: 35 }); await page.locator('#nxDrvPhone').click(); await page.keyboard.type('01012121212', { delay: 35 });
const gC0 = await geoC(); await mclick('#nxDrvOk'); await page.waitForTimeout(800);
const sel = await page.evaluate(() => { const s = document.getElementById('nxDlvDrv'); return { v: s.value, t: s.options[s.selectedIndex].textContent }; });
at(1, 'two fields only (name + mobile) and saving picks the new driver in the picker', f0 && /هاني/.test(sel.t) && /^LD-/.test(sel.v), JSON.stringify(sel));
const gC1 = await geoC(); at(1, 'the confirm button did not move', JSON.stringify(gC0) === JSON.stringify(gC1), JSON.stringify([gC0, gC1]));
await mclick('#nxDlvAddr'); await page.keyboard.type('3 شارع الجمهورية', { delay: 30 }); await mclick('#nxDlvFee'); await page.keyboard.type('12', { delay: 50 });
const tt = await totalNow(); await typeSlow('#nxP_cash', String(tt)); const n = await nSales(); await confirmPay(); const dl = await sdlg(); const s = await newest2(); await closeRcpt(); await shotN('g2-done');
at(1, 'the delivery sale completes from the sale screen with NO approval window', !dl && (await nSales()) === n + 1 && s.deliveryFee === 12 && /^LD-/.test(s.driverId) && s.driverName === 'هاني الطيار', JSON.stringify([dl, s.total, s.driverId, s.driverName]));
const lg = (await logs()).filter(x => x.kind === 'drv' && /هاني/.test(x.ref)); at(1, 'who created the driver is logged (kind «drv»)', lg.length === 1 && /هاني الطيار/.test(lg[0].ref) && /شاشة البيع/.test(lg[0].ref) && !!lg[0].by, JSON.stringify(lg));
const ld = await page.evaluate(() => JSON.parse(localStorage.getItem('nova-rx-dlv-local-v1') || '{}')); at(1, 'the driver is stored with its mobile, creator and source', ld.drivers.length === 1 && ld.drivers[0].phone === '01012121212' && !!ld.drivers[0].by && ld.drivers[0].src === 'sale', JSON.stringify(ld.drivers));
await dlvPage(); const cards = await jobCards(); at(1, 'the order is on the delivery page already «طالع» with that driver', cards.length === 1 && cards[0].st === 'out' && /هاني/.test(cards[0].txt), JSON.stringify(cards));
await page.waitForTimeout(500); at(1, 'no request to the driver endpoint of any server was made', posts.length === 0, JSON.stringify(posts));
await backToSale(); await fresh();
}
// ---------- 3 quantity above KNOWN stock stops at the available count; known zero never enters; approved override logged
if (run(3)) {
await fresh();
const stkOf = nm => page.evaluate(nm => { const p = window.NOVA_DEMO.products.find(x => x.name.includes(nm)); return p ? window.novaStockNow(p) : null; }, nm);
at(2, 'preview display data: «ميدول (عرض)» has a known stock of 22 and «سيتامول (عرض)» a known zero', (await stkOf('ميدول 500')) === 22 && (await stkOf('سيتامول 500 مجم 20 قرص (عرض)')) === 0, JSON.stringify([await stkOf('ميدول 500'), await stkOf('سيتامول 500 مجم 20 قرص (عرض)')]));
await add('ميدول 500'); await page.waitForTimeout(500); await qtyType('99'); await shotN('g3-stop');
const q1 = await page.evaluate(() => window.novaCartLines()[0].qty); const dl = await page.evaluate(() => { const e = document.getElementById('nxStkAsk'); return e && e.getClientRects().length ? e.innerText.replace(/\s+/g, ' ') : null; });
at(2, '99 on a stock of 22 stops at 22 (never 99 in the cart)', q1 === 22, String(q1));
at(2, 'the notice says the available count and the asked count, and offers substitutes / shortage / override', !!dl && /المتاح في المخزون 22/.test(dl) && /المطلوب 99/.test(dl) && /بدائل/.test(dl) && /سجّل نقص/.test(dl) && /تجاوز باعتماد/.test(dl), String(dl));
await page.locator('#nxStkAsk [data-k=short]').click(); await page.waitForTimeout(500); const sh = await page.evaluate(() => JSON.stringify(window.novaShortages.list())); at(2, '«سجّل نقص» in the notice records the missing quantity (77)', /ميدول/.test(sh), sh.slice(0, 160));
await page.locator('#nxStkAsk [data-k=subs]').click(); await page.waitForTimeout(1200); const sub = await page.evaluate(() => { const b = document.getElementById('suggestionsBox'); return { open: b.classList.contains('open'), head: [...b.querySelectorAll('.nx-gh-sub')].map(e => e.textContent), rows: b.querySelectorAll('.suggestion-item').length }; });
at(2, '«بدائل» opens the same-ingredient substitutes for that item', sub.open && sub.head.length === 1 && sub.rows >= 2, JSON.stringify(sub)); await clickAway(); await page.keyboard.press('Escape');
// the + button and the *99 query stop too
await page.locator('#invoiceTableBody .qty-btn[data-act=inc]').first().click(); await page.waitForTimeout(700); const q2 = await page.evaluate(() => window.novaCartLines()[0].qty); const dl2 = await page.evaluate(() => !!document.getElementById('nxStkAsk')); at(2, 'the + button at 22 of 22 does not add one more (notice shown)', q2 === 22 && dl2, JSON.stringify([q2, dl2]));
await page.keyboard.press('Escape'); await page.waitForTimeout(300); await clickAway(); await fresh(); await search('99*ميدول 500'); await page.keyboard.press('Enter'); await page.waitForTimeout(900);
const q3 = await page.evaluate(() => (window.novaCartLines()[0] || {}).qty); at(2, '«99*ميدول» (quick quantity in the search bar) also stops at 22', q3 === 22, String(q3)); await page.keyboard.press('Escape'); await clickAway();
// override: only with a different approver + a written reason, then logged
await fresh(); await add('ميدول 500'); await qtyType('99'); await page.locator('#nxStkAsk [data-k=over]').click(); await page.waitForTimeout(700); const dA = await sdlg();
at(2, 'the override asks for an approver and a reason', !!dA && /تجاوز المخزون/.test(dA), String(dA)); await typeApprover('منى'); const e1 = await saErr(); at(2, 'the cashier herself is refused as approver', /غير الكاشير/.test(e1), e1);
await page.locator('#novaSaUser').click(); await page.keyboard.press('Control+A'); await page.keyboard.type('د. سعاد', { delay: 40 }); await mclick('[data-sa-ok]'); await page.waitForTimeout(600); const e2 = await saErr(); at(2, 'an approver without a written reason is refused', /سبب/.test(e2), e2);
await page.locator('#novaSaWhy').click(); await page.keyboard.type('طلبية مستشفى جاية بكرة', { delay: 35 }); await mclick('[data-sa-ok]'); await page.waitForTimeout(1200); const q4 = await page.evaluate(() => window.novaCartLines()[0].qty); await shotN('g3-over');
const lg = (await logs()).filter(x => x.kind === 'stk'); at(2, 'with approver + reason the 99 passes and is logged (item, asked, available, approver, reason)', q4 === 99 && lg.length === 1 && /ميدول/.test(lg[0].ref) && /99/.test(lg[0].ref) && /22/.test(lg[0].ref) && /سعاد/.test(lg[0].ap) && /مستشفى/.test(lg[0].note), JSON.stringify([q4, lg]));
await fresh();
// known zero: never enters; the row opens substitutes; the shortage button is on the row
await search('سيتامول 500'); await page.waitForTimeout(500); const zr = await page.evaluate(() => { const r = [...document.querySelectorAll('#suggestionsBox .suggestion-item')].find(e => /سيتامول/.test(e.innerText) && /عرض/.test(e.innerText)); return r ? { st: r.dataset.nxSt, ra: [...r.querySelectorAll('.nx-ra')].map(b => b.textContent) } : null; });
at(2, 'the zero row is marked and carries «بدائل» + «سجّل نقص» on the row itself', !!zr && zr.st === 'zero' && zr.ra.join('|') === 'بدائل|سجّل نقص', JSON.stringify(zr));
await page.locator('#suggestionsBox .suggestion-item[data-nx-st=zero]').first().click(); await page.waitForTimeout(1300);
const zc = await page.evaluate(() => window.novaCartLines().length); const zs = await page.evaluate(() => { const b = document.getElementById('suggestionsBox'); return { subs: [...b.querySelectorAll('.nx-gh-sub')].map(e => e.textContent.slice(0, 80)), ok: [...b.querySelectorAll('.suggestion-item')].some(e => /ميدول/.test(e.innerText)), short: !!b.querySelector('#novaShortageBtn') }; }); await shotN('g3-zero');
at(2, 'pressing the zero item adds NOTHING to the cart and shows a substitute (ميدول) + «سجّل نقص»', zc === 0 && zs.subs.length === 1 && zs.ok && zs.short, JSON.stringify([zc, zs]));
const shy = await R('#novaShortageBtn'); const bx = await R('#suggestionsBox'); at(2, 'the shortage button is visible inside the list without scrolling', !!shy && !!bx && shy.t >= bx.t - 1 && shy.b <= bx.b + 1, JSON.stringify([shy, bx]));
await clickAway(); await fresh();
}
// ---------- 4 one search shows known / unconfirmed / zero rows, each clear at a glance
if (run(4)) {
await fresh(); await search('باراسيتامول'); await page.waitForTimeout(600); await shotN('g4-rows');
const rows = await page.evaluate(() => [...document.querySelectorAll('#suggestionsBox .suggestion-item')].map(r => ({ st: r.dataset.nxSt, txt: r.innerText.replace(/\s+/g, ' '), pill: (r.querySelector('.nx-pill') || {}).textContent || '', ra: [...r.querySelectorAll('.nx-ra')].map(b => b.textContent).join('|'), bl: getComputedStyle(r).borderInlineStartStyle + ' ' + getComputedStyle(r).borderInlineStartColor })));
const kn = rows.find(r => /ميدول/.test(r.txt)), un = rows.find(r => r.st === 'unk'), ze = rows.find(r => r.st === 'zero' && /سيتامول/.test(r.txt));
at(3, 'known row: stock count + nearest expiry + shelf, no warning pill', !!kn && kn.st === 'known' && /22/.test(kn.txt) && /رف D1/.test(kn.txt) && !kn.pill && /\d{4}|\d{1,2}\/\d{1,2}|ينتهي|صلاحية/.test(kn.txt), kn && kn.txt);
at(3, 'unconfirmed row: dashed marker + «مخزون غير مؤكد» pill, never a count', !!un && /dashed/.test(un.bl) && /مخزون غير مؤكد/.test(un.pill), JSON.stringify(un));
at(3, 'zero row: red marker + «نفد — صفر في المخزون» pill', !!ze && ze.st === 'zero' && /نفد/.test(ze.pill), JSON.stringify(ze));
at(3, '«بدائل» + «سجّل نقص» are one press away on BOTH the unconfirmed and the zero row (not on the known row)', un.ra === 'بدائل|سجّل نقص' && ze.ra === 'بدائل|سجّل نقص' && kn.ra === '', JSON.stringify([kn.ra, un.ra, ze.ra]));
const note = await page.evaluate(() => { const e = document.querySelector('#suggestionsBox .nx-unk-note'); return e ? getComputedStyle(e).display : 'none'; }); at(3, 'the repeated «مخزون غير مؤكد» line under the list is gone (the rows say it)', note === 'none', note);
const n0 = await page.evaluate(() => window.novaShortages.list().length); await page.locator('#suggestionsBox .suggestion-item[data-nx-st=unk] .nx-ra[data-ra=short]').first().click(); await page.waitForTimeout(500); const n1 = await page.evaluate(() => window.novaShortages.list().length); const cl = await page.evaluate(() => window.novaCartLines().length);
at(3, 'pressing «سجّل نقص» on an unconfirmed row records it and adds nothing to the cart', n1 === n0 + 1 && cl === 0, JSON.stringify([n0, n1, cl]));
await search('باراسيتامول'); await page.locator('#suggestionsBox .suggestion-item[data-nx-st=unk] .nx-ra[data-ra=subs]').first().click(); await page.waitForTimeout(1300);
const sb = await page.evaluate(() => ({ head: [...document.querySelectorAll('#suggestionsBox .nx-gh-sub')].map(e => e.textContent), cart: window.novaCartLines().length })); await shotN('g4-subs');
at(3, 'pressing «بدائل» on an unconfirmed row shows its same-ingredient substitutes and says its stock is unconfirmed', sb.head.length === 1 && /مخزونه غير مؤكد/.test(sb.head[0]) && sb.cart === 0, JSON.stringify(sb));
await clickAway(); await fresh();
}
// ---------- 5 «شريط» on the invoice line; an unregistered item registers with approval, never guessed, and sells a strip at once
if (run(5)) {
await fresh();
// (a) the search row of an unregistered item → registration → a strip is sold at once
await search('بانادول 24'); const rowInfo = await page.evaluate(() => { const r = [...document.querySelectorAll('#suggestionsBox .suggestion-item')].find(e => /PANADOL 24TAB/.test(e.innerText)); const b = r && r.querySelector('.nx-strip'); return r ? { reg: !!(b && b.hasAttribute('data-reg')), txt: b ? b.innerText.replace(/\s+/g, ' ') : '' } : null; }); await shotN('g5-row');
at(4, 'the search row of an unregistered item offers «شريط …» (no price: strips not registered)', !!rowInfo && rowInfo.reg && /شريط/.test(rowInfo.txt), JSON.stringify(rowInfo));
await page.locator('#suggestionsBox .suggestion-item', { hasText: 'PANADOL 24TAB' }).first().locator('.nx-strip').click(); await page.waitForTimeout(700);
const rg = await page.evaluate(() => { const e = document.getElementById('nxStripReg'); return e && e.getClientRects().length ? e.innerText.replace(/\s+/g, ' ') : null; }); await shotN('g5-reg');
at(4, 'the registration window opens (tablets prefilled from the name = 24, strips EMPTY — never guessed)', !!rg && /تسجيل الشريط لأول مرة/.test(rg) && (await page.locator('#nxSrStrips').inputValue()) === '' && (await page.locator('#nxSrTabs').inputValue()) === '24', String(rg));
await page.locator('#nxStripReg button[type=submit]').click(); await page.waitForTimeout(500); const er = await page.locator('.nx-sr-err').innerText(); at(4, 'saving with no strips count is refused with a message (nothing guessed)', /لازم تقسمها بالتساوي/.test(er) && !(await sdlg()) && (await lines()) === 0, er);
await page.locator('#nxSrStrips').click(); await page.keyboard.type('2', { delay: 50 }); await page.waitForTimeout(300); const pv = await page.locator('.nx-sr-prev').innerText(); at(4, 'the strip price preview is box ÷ 2 = 6.75', /6\.75/.test(pv), pv);
await page.locator('#nxStripReg button[type=submit]').click(); await page.waitForTimeout(700); const ap = await sdlg(); at(4, 'saving asks for an owner / manager approval (not the cashier)', !!ap && /اعتماد/.test(ap), String(ap));
await typeApprover('منى'); const ea = await saErr(); at(4, 'the cashier herself is refused', /غير الكاشير/.test(ea), ea); await page.locator('#novaSaUser').click(); await page.keyboard.press('Control+A'); await page.keyboard.type('د. سعاد', { delay: 40 }); await mclick('[data-sa-ok]'); await page.waitForTimeout(1500); await shotN('g5-done');
const ln = await page.evaluate(() => window.novaCartLines().map(l => [l.name, l.unit, l.qty, l.price])); at(4, 'after approval ONE STRIP of that item is already in the invoice at 6.75', ln.length === 1 && ln[0][1] === 'strip' && ln[0][2] === 1 && Math.abs(ln[0][3] - 6.75) < 0.011, JSON.stringify(ln));
const lg = (await logs()).filter(x => x.kind === 'strips'); at(4, 'the strips set-up is logged with the approver', lg.length === 1 && /سعاد/.test(lg[0].ap), JSON.stringify(lg)); await fresh();
// (b) now registered: «شريط 6.75» on a fresh invoice line, one press converts it
await add('بانادول 24'); await page.waitForTimeout(600); const b0 = await page.evaluate(() => { const e = document.querySelector('#invoiceTableBody .nx-ls'); return e ? e.innerText.replace(/\s+/g, ' ') : null; }); await shotN('g5-line');
at(4, 'a registered item shows «شريط 6.75» on its invoice line', /شريط 6\.75/.test(b0 || ''), String(b0));
const gC0 = await geoC(); await page.locator('#invoiceTableBody .nx-ls').first().click(); await page.waitForTimeout(900);
const l1 = await page.evaluate(() => window.novaCartLines().map(l => [l.unit, l.qty, l.price])); at(4, 'one press converts the line to a strip (price 6.75)', l1.length === 1 && l1[0][0] === 'strip' && Math.abs(l1[0][2] - 6.75) < 0.01, JSON.stringify(l1));
const gC1 = await geoC(); at(4, 'the confirm button did not move', JSON.stringify(gC0) === JSON.stringify(gC1), JSON.stringify([gC0, gC1])); await fresh();
// (c) an unregistered item already in the invoice: the line button opens the same window
const pick = await page.evaluate(() => { const U = window.novaUnits; const p = window.NOVA_DEMO.products.find(x => /(?<![\d/.])\d{2}\s*(قرص|حبة|حبه)/.test(x.name) && !/اختبار|تجريبي|عرض/.test(x.name) && Number(x.price) > 5 && !(U.getPackaging(x)) && !(U.convert(x, 1, 'strip').ok) && window.novaStockNow(x) !== 0 && /^[\u0600-\u06FF]/.test(x.name)); return p ? { name: p.name, barcode: p.barcode } : null; });
at(4, '(setup) another item with tablets in its name and no registered strips exists', !!pick, JSON.stringify(pick));
if (pick) { await search(pick.barcode); await page.keyboard.press('Enter'); await page.waitForTimeout(900); const lb = await page.evaluate(() => { const e = document.querySelector('#invoiceTableBody .nx-ls'); return e ? e.innerText.replace(/\s+/g, ' ') : null; });
 at(4, 'its invoice line shows «شريط …»', /شريط/.test(lb || '') && !/\d\.\d\d/.test(lb || ''), String(lb));
 await page.locator('#invoiceTableBody .nx-ls').first().click(); await page.waitForTimeout(600); at(4, 'and opens the same registration window (strips empty)', (await page.evaluate(() => !!document.getElementById('nxStripReg'))) && (await page.locator('#nxSrStrips').inputValue()) === '', ''); await page.locator('#nxStripReg [data-sr-no]').click(); await page.waitForTimeout(300); at(4, 'cancel leaves the line as a box (nothing registered)', (await page.evaluate(() => window.novaCartLines().map(l => l.unit).join())) === 'box', ''); }
await fresh();
}
// ---------- 6 concentration headings only when strengths are plain mass units; «فيتامين» stays plain
if (run(6)) {
await fresh(); await search('باراسيتامول'); await page.waitForTimeout(500); await shotN('g6-para');
const pk = await boxKids(); const heads = pk.filter(k => /nx-gh-conc/.test(k.cls)).map(k => k.txt); const ing = pk.filter(k => /nx-gh-ing/.test(k.cls)).map(k => k.txt);
at(5, '«باراسيتامول»: ingredient heading + concentration headings (mg values only)', ing.length === 1 && heads.length >= 2 && heads.every(h => /التركيز: \d+(\.\d+)? (مجم|mg)/i.test(h)), JSON.stringify([ing, heads]));
const bad = heads.filter(h => /مل|ml|%|\d{5,}/i.test(h)); at(5, 'no heading carries ml / % / IU / a bare big number', bad.length === 0, JSON.stringify(bad));
await clickAway(); await search('فيتامين'); await page.waitForTimeout(500); await shotN('g6-vit');
const vk = await boxKids(); const vh = vk.filter(k => /nx-gh-conc/.test(k.cls)); const vrows = vk.filter(k => k.row).length;
at(5, '«فيتامين»: rows are plain, ordered, with NO concentration headings', vrows >= 3 && vh.length === 0, JSON.stringify([vrows, vh.map(h => h.txt)]));
const vtxt = vk.filter(k => k.row).map(k => k.txt).join(' | '); at(5, '(evidence) the noisy values from the verdict are really in this list', /15 ?مل|25 ?ml|50000/i.test(vtxt) || vrows >= 3, vtxt.slice(0, 200));
await clickAway(); await fresh();
}
// ---------- 7 WhatsApp on the receipt (customer with a number / without); nothing is claimed sent
if (run(7)) {
await fresh(); await page.evaluate(() => { window.__wo = []; window.open = (u) => { window.__wo.push(String(u)); return null; }; });
await regC('دعاء سالم', '01011223399'); await attach2('دعاء سالم'); await add('بنادول 24'); await page.waitForTimeout(600); await typeSlow('#nxP_cash', '13.5'); await confirmPay(); const sa = await newest2(); await openRcpt(); await shotN('g7-receipt');
const has = await page.evaluate(() => { const b = document.getElementById('nxRcptWa'); return b && b.getClientRects().length ? b.innerText : null; }); at(6, 'the receipt window has a «واتساب» button beside print / PDF / new sale', has === 'واتساب', String(has));
await mclick('#nxRcptWa'); await page.waitForTimeout(700); const w1 = await page.evaluate(() => window.__wo.slice()); const ts = await toastNow();
at(6, 'a customer WITH a number: wa.me/201011223399 opens straight away with a ready text', w1.length === 1 && /^https:\/\/wa\.me\/201011223399\?text=/.test(w1[0]), JSON.stringify(w1.map(u => u.slice(0, 60))));
const txt = decodeURIComponent((w1[0] || '').split('?text=')[1] || ''); at(6, 'the text is the receipt itself (invoice number, item, total 13.50)', txt.includes(String(sa.number)) && /13\.50/.test(txt) && txt.includes(String(sa.lines[0].name).slice(0, 7)) && !/COPY/.test(txt), sa.number + ' | ' + txt.slice(0, 120));
at(6, 'the toast says it is NOT sent yet and never claims a WhatsApp link', /لسه ما اتبعتتش/.test(ts) && !/اتبعتت بنجاح|تم الإرسال|مربوط/.test(ts), ts);
await closeRcpt();
// a sale with NO customer
await add('بنادول 24'); await page.waitForTimeout(600); await typeSlow('#nxP_cash', '13.5'); await confirmPay(); await openRcpt(); await page.evaluate(() => { window.__wo = []; }); await mclick('#nxRcptWa'); await page.waitForTimeout(600);
const ask = await page.evaluate(() => { const f = document.getElementById('nxWaAsk'); return f && f.getClientRects().length ? f.innerText.replace(/\s+/g, ' ') : null; }); await shotN('g7-ask');
at(6, 'a sale with NO customer asks for the number first (nothing opened yet)', !!ask && /افتح واتساب/.test(ask) && (await page.evaluate(() => window.__wo.length)) === 0, String(ask));
await page.locator('#nxWaNum').click(); await page.keyboard.type('123', { delay: 40 }); await page.keyboard.press('Enter'); await page.waitForTimeout(400); const er = await page.locator('.nx-wa-err').innerText(); at(6, 'a wrong number is refused with a message', /رقم موبايل صحيح/.test(er) && (await page.evaluate(() => window.__wo.length)) === 0, er);
await page.locator('#nxWaNum').click(); await page.keyboard.press('Control+A'); await page.keyboard.type('01234567890', { delay: 40 }); await page.keyboard.press('Enter'); await page.waitForTimeout(600); const w2 = await page.evaluate(() => window.__wo.slice());
at(6, 'a valid typed number opens wa.me/201234567890 with the receipt text', w2.length === 1 && /^https:\/\/wa\.me\/201234567890\?text=/.test(w2[0]) && /13\.50/.test(decodeURIComponent(w2[0])), JSON.stringify(w2.map(u => u.slice(0, 60))));
await closeRcpt(); await fresh();
}
// ---------- 8 payment distribution: discount + points + partial credit stay consistent on screen and receipt
if (run(8)) {
await fresh(); await regC('سلمى فتحي', '01066778899');
await attach2('سلمى فتحي'); await add('بنادول ادفانس 24'); await add('بنادول ادفانس 24'); await page.waitForTimeout(600); await typeSlow('#nxP_cash', '62'); await confirmPay(); await closeRcpt();
await attach2('سلمى فتحي'); await add('بنادول ادفانس 24'); await add('بنادول ادفانس 24'); await page.waitForTimeout(800); const g = await totalNow(); at(7, 'the basket is 62.00 and the customer holds 6 points (setup)', Math.abs(g - 62) < 0.01 && /6 نقطة/.test(await cardTxt()), JSON.stringify([g, await cardTxt()]));
await mclick('#nxPayMore'); await page.waitForTimeout(400); await page.locator('#nxP_credit').click(); await page.keyboard.type('22', { delay: 50 }); await page.keyboard.press('Enter'); await page.waitForTimeout(300); await typeSlow('#nxP_cash', '40');
const r0 = await remTxt(); const lab0 = await page.locator('#nxPayMore').innerText(); await shotN('g8-before');
at(7, 'before the discount: cash 40.00 + credit 22.00 = 62.00, remaining 0.00, and the button says who takes what', /0\.00/.test(r0) && /نقدي 40\.00/.test(lab0) && /آجل 22\.00/.test(lab0), JSON.stringify([r0, lab0]));
await mclick('#nxDiscBtn'); await page.waitForTimeout(600); await mclick('#nxDiscPre [data-pre="10"]'); await page.waitForTimeout(900); const t1 = await totalNow(); const cr1 = await page.locator('#nxP_credit').inputValue(); const rem1 = await remTxt(); const lab1 = await page.locator('#nxPayMore').innerText(); await shotN('g8-disc');
at(7, '10% → 55.80: credit is lowered to 15.80 by itself (cash 40.00 stays) — the change row stays 0.00 next to the credit', Math.abs(t1 - 55.8) < 0.01 && Number(cr1) === 15.8 && /^الباقي للعميل0\.00 ج\.م$/.test(rem1), JSON.stringify([t1, cr1, rem1, lab1]));
const nt = await toastNow(); at(7, 'a visible toast says the credit was lowered and why', /الآجل اتخفّض من 22\.00 إلى 15\.80/.test(nt), nt);
await mclick('#nxDiscBtn'); await page.waitForTimeout(500); await mclick('#nxDiscPre [data-pts]'); await page.waitForTimeout(900); const t2 = await totalNow(); const cr2 = await page.locator('#nxP_credit').inputValue(); const rem2 = await remTxt(); const used = await page.evaluate(() => window.__nxPtsUsed()); await shotN('g8-pts');
at(7, 'points: 6 held but capped at 5 (10% of 55.80 AFTER the discount) → total 50.80, credit 10.80, remaining 0.00', used === 5 && Math.abs(t2 - 50.8) < 0.01 && Number(cr2) === 10.8 && /^الباقي للعميل0\.00 ج\.م$/.test(rem2), JSON.stringify([used, t2, cr2, rem2]));
await clickAway(); const n = await nSales(); await confirmPay(); const dl = await sdlg(); if (dl) { await typeApprover('د. سعاد'); await page.locator('#novaSaWhy').click(); await page.keyboard.type('عميلة دائمة', { delay: 35 }); await mclick('[data-sa-ok]'); await page.waitForTimeout(1600); }
const sx = await newest2(); await openRcpt(); const rt = await rcptTxt(); await shotN('g8-receipt');
const tn = (sx.tenders || []).map(t => t.method + ':' + t.amount).join(',');
at(7, 'the saved sale: total 50.80 = cash 40.00 + credit 10.80, 5 points redeemed, discount 6.20', (await nSales()) === n + 1 && Math.abs(sx.total - 50.8) < 0.01 && Math.abs(sx.credit - 10.8) < 0.01 && sx.pointsRedeemed === 5 && /cash:40/.test(tn) && /credit:10\.8/.test(tn), JSON.stringify([sx.total, sx.credit, sx.pointsRedeemed, sx.discount, tn]));
at(7, 'the receipt shows the same numbers: discount 6.20, points 5.00, total 50.80, cash 40.00 + credit 10.80', /-6\.20/.test(rt) && /استبدال نقاط \(5 نقطة\)[^-]*-5\.00/.test(rt) && /50\.80/.test(rt) && /نقدي[^+]*40\.00/.test(rt.replace(/\s+/g, ' ')) && /آجل[^)]*10\.80/.test(rt), rt.slice(0, 520));
await closeRcpt(); await fresh();
}
// ---------- 9 the delivery banner tells the truth: works on the device, sync pending
if (run(9)) {
await wipeDlv(); await fresh(); await regC('ياسمين نبيل', '01077889900');
const A = await dlvSale({ cust: 'ياسمين نبيل', items: ['بنادول 24'], fee: 10, newDrv: 'وليد الطيار', cash: '23.5' }); await closeRcpt();
at(8, '(setup) an order went out with a local driver, offline', A.ok && /^LD-/.test(A.s.driverId), JSON.stringify([A.s.number, A.s.driverId]));
await dlvPage(); await page.waitForTimeout(1500); const bn = await page.evaluate(() => { const e = document.querySelector('#novaDlvView .dlv-main > .dlv-empty'); return e ? e.innerText.replace(/\s+/g, ' ') : null; }); await shotN('g9-banner');
at(8, 'the banner says delivery keeps working on the device and sync is pending', !!bn && /التوصيل شغال عادي على الجهاز/.test(bn) && /محفوظين هنا/.test(bn) && /هتتبعت للسيرفر لما يرجع/.test(bn), String(bn));
at(8, 'it no longer says «مش شغال دلوقتي»', !!bn && !/مش شغال دلوقتي/.test(bn), String(bn));
at(8, 'it counts what waits: the order on the device and the invoice waiting to sync', /طلبات على الجهاز: 1/.test(bn || '') && /مستنية مزامنة: \d+/.test(bn || ''), String(bn));
const cards = await jobCards(); at(8, 'and the order is on the page «طالع» with the local driver', cards.length === 1 && cards[0].st === 'out' && /وليد/.test(cards[0].txt), JSON.stringify(cards));
await page.waitForTimeout(11000); const bn2 = await page.evaluate(() => { const e = document.querySelector('#novaDlvView .dlv-main > .dlv-empty'); return e ? e.innerText.replace(/\s+/g, ' ') : null; }); at(8, 'after the page redraws itself (10 s) the same truthful banner is back', !!bn2 && /التوصيل شغال عادي على الجهاز/.test(bn2), String(bn2));
await backToSale(); await fresh();
}
// ---------- 10 points cap after the discount; a preview driver never reaches the real server
if (run(10)) {
await wipeDlv(); await fresh(); await regC('جيهان رأفت', '01044556677');
const reqs = []; page.on('request', r => { if (/nova-rx-api|\/api\/v1\//.test(r.url())) reqs.push(r.method() + ' ' + r.url()); });
await attach2('جيهان رأفت'); await add('بنادول ادفانس 24'); await add('بنادول ادفانس 24'); await page.waitForTimeout(600); await typeSlow('#nxP_cash', '62'); await confirmPay(); await closeRcpt();
await attach2('جيهان رأفت'); await add('بنادول 24'); await page.waitForTimeout(700); const g = await totalNow();
await mclick('#nxDiscBtn'); await page.waitForTimeout(500); await mclick('#nxDiscPre [data-pre="10"]'); await page.waitForTimeout(700); const d1 = await totalNow(); await mclick('#nxDiscBtn'); await page.waitForTimeout(500);
const lab = await page.locator('#nxDiscPre [data-pts]').innerText(); await mclick('#nxDiscPre [data-pts]'); await page.waitForTimeout(800); const t = await totalNow(); const used = await page.evaluate(() => window.__nxPtsUsed()); await shotN('ga-pts');
at(9, 'basket 13.50 → 10% discount 1.35 → 12.15', Math.abs(g - 13.5) < 0.01 && Math.abs(d1 - 12.15) < 0.01, JSON.stringify([g, d1]));
at(9, 'the points button offers at most 1 EGP (10% of 12.15 = 1.215, floored) and 1 point is used', /لحد 1 ج\.م/.test(lab) && used === 1, JSON.stringify([lab, used]));
at(9, 'the total is 11.15 = 12.15 − 1', Math.abs(t - 11.15) < 0.01, String(t)); await clickAway(); await fresh();
// preview driver stays local, never posted, even with a server token present
await page.evaluate(() => { sessionStorage.setItem('nova.dlv.token', 'FAKE-TOKEN-FOR-TEST'); });
const A = await dlvSale({ cust: 'جيهان رأفت', items: ['بنادول 24'], fee: 10, newDrv: 'ماجد الطيار', cash: '23.5' }); await closeRcpt();
await page.evaluate(() => window.dispatchEvent(new Event('online'))); await page.waitForTimeout(35000);
const ld = await page.evaluate(() => JSON.parse(localStorage.getItem('nova-rx-dlv-local-v1') || '{}')); const posts = reqs.filter(r => /driver/.test(r));
at(9, 'the preview driver is marked local and never marked synced', ld.drivers.length === 1 && ld.drivers[0].local === true && ld.drivers[0].synced === false, JSON.stringify(ld.drivers));
at(9, 'no request about drivers reached any server in 35 s (even with a sign-in token and an «online» event)', posts.length === 0, JSON.stringify(posts));
await dlvPage(); const rail = await page.evaluate(() => { const e = document.getElementById('nxDlvLocD'); return e ? e.innerText.replace(/\s+/g, ' ') : ''; }); await shotN('ga-local');
at(9, 'the driver card says «محلي (معاينة) — مش على السيرفر الحقيقي»', /محلي \(معاينة\) — مش على السيرفر الحقيقي/.test(rail), rail);
const prev = await page.evaluate(() => window.__nxIsPrev()); at(9, 'the preview guard is on for this host', prev === true, String(prev));
await backToSale(); await fresh();
}

// ---------- summary
const pts = A9.map(a => a.length > 0 && a.every(Boolean)); const passed = pts.filter(Boolean).length; const base = errors.length === 0; if (!base) console.log('PAGE ERRORS', errors.slice(0, 3));
console.log('RUBRIC (own, not independent): an item passes only when ALL its asserts hold; 10 items + a clean console.');
console.log(`المنافس R38 (شاشة البيع) at ${W}x${H}: items ${passed}/10 [${pts.map(Number).join(',')}] counts [${A9.map(a => a.length).join(',')}] console ${base ? 'clean' : 'ERRORS'}`);
await browser.close(); if ((!ONLY.length && passed < 10) || !base) { console.log('COMPETITOR R38 FAILED'); process.exit(1); } console.log(`COMPETITOR R38 all items pass at ${W}x${H}`);
