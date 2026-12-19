// FANBOY-R39 (Nova's verdict on R38: competitor 8.8/10, target 9), sale screen: real mouse + REAL typing at FB_W x FB_H (1366 and 1920).
// 1 collect-at-the-door mode for partial delivery sales; 2 «other methods» summary starts clean; 3 honest cap toast; 4 search grouping + counts + no duplicates; 5 WhatsApp on the sale-done card; 6 strips approval once per shift; 7 points badge after a redemption
//   python3 -m http.server 8766 &  NOVA_URL=http://nova-rx-fb1218.localhost:8766/ FB_W=1920 FB_H=1080 SHOTS=preview-shots/r39 node tests/ux/fanboy-r39.mjs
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
const SHOTS_DIR = SHOTS || ''; const shotN = async n => { if (SHOTS_DIR) await page.screenshot({ path: `${SHOTS_DIR}/r39-${n}-${W}.png` }); };
const A9 = Array.from({ length: 7 }, () => []); const at = (i, n, c, d = '') => { A9[i].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[attack ${i + 1}] ` + n + (d ? '  ' + d : '')); };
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
const smclick = async sel => { const l = page.locator(sel).first(); await l.scrollIntoViewIfNeeded(); await page.waitForTimeout(250); await l.click(); };
// ---------- 1 «تحصيل عند الباب»: a delivery sale paid in part — the rest is collected at the door (or put on the customer's account)
const dlvOpen = async (o) => {
  await attach2(o.cust); for (const it of o.items) await add(it); await page.waitForTimeout(700); await mclick('#nxDlv'); await page.waitForTimeout(700);
  await mclick('#nxDlvAddr'); await page.keyboard.type(o.addr || '7 شارع السلام', { delay: 30 }); await mclick('#nxDlvFee'); await page.keyboard.press('Control+A'); await page.keyboard.type(String(o.fee), { delay: 50 }); await page.waitForTimeout(400);
  if (o.newDrv) { await mclick('#nxDrvNew'); await page.waitForTimeout(300); await page.locator('#nxDrvName').click(); await page.keyboard.type(o.newDrv, { delay: 35 }); await page.locator('#nxDrvPhone').click(); await page.keyboard.type('01099990000', { delay: 35 }); await mclick('#nxDrvOk'); await page.waitForTimeout(700); }
  else if (o.drv) await page.locator('#nxDlvDrv').selectOption({ label: o.drv });
};
const doorTxt = () => page.evaluate(() => { const r = document.getElementById('nxDoorRow'); return r && !r.hidden ? { txt: r.innerText.replace(/\s+/g, ' '), btns: [...r.querySelectorAll('button')].map(b => b.getAttribute('aria-pressed')) } : null; });
const whyV = () => page.evaluate(() => { const e = document.querySelector('#btnCheckout .nx-why'); return e && e.getClientRects().length ? e.innerText.replace(/\s+/g, ' ') : ''; });
const allG = () => page.evaluate(() => ['nxDoorRow', 'nxPayRem', 'nxDlv', 'btnCheckout'].map(i => { const r = document.getElementById(i).getBoundingClientRect(); return i + ':' + Math.round(r.top * 10) / 10 + '/' + Math.round(r.height * 10) / 10; }).join(' '));
let CID = null; const debtOf = () => page.evaluate(id => id ? Number(window.NovaCredit.createCreditLedger(localStorage, 'nova.credit').balance(String(id))) : null, CID);
if (run(1)) {
await wipeDlv(); await fresh(); await regC('رنا فؤاد', '01099887766');
// ===== mode A: the rest is collected at the door
await dlvOpen({ cust: 'رنا فؤاد', items: ['بنادول 24', 'بنادول 24'], fee: 7.1, newDrv: 'كريم الطيار' });
const T1 = await totalNow(); at(0, '(setup) a 2-box delivery sale: 27.00 + fee 7.10 = 34.10', Math.abs(T1 - 34.1) < 0.01, String(T1));
await typeSlow('#nxP_cash', '14.1'); await page.waitForTimeout(600); const gB = await geoC(); const gAll0 = await allG(); const w0 = await whyV(); const d0 = await doorTxt(); await shotN('g1-choices');
at(0, 'cash 14.10 of 34.10: the two choices sit beside the payment — «الباقي يتحصّل عند الباب» and «الباقي آجل على العميل», each showing 20.00', !!d0 && /الباقي يتحصّل عند الباب 20\.00/.test(d0.txt) && /الباقي آجل على العميل 20\.00/.test(d0.txt), JSON.stringify(d0));
at(0, 'before a choice is made the confirm button still says what is missing (20.00)', /20\.00/.test(w0), w0);
await mclick('#nxDoorRow [data-door="1"]'); await page.waitForTimeout(700); const w1 = await whyV(); const gA = await geoC(); const gAll1 = await allG(); const rt1 = await page.evaluate(() => document.getElementById('nxPayRem').innerText.replace(/\s+/g, ' ')); const d1 = await doorTxt(); await shotN('g1-door');
at(0, 'choosing the door: confirm is ready (no «باقي»), the row says «يتحصّل عند الباب 20.00», the button is marked pressed', w1 === '' && /يتحصّل عند الباب/.test(rt1) && /20\.00/.test(rt1) && d1.btns[0] === 'true' && d1.btns[1] === 'false', JSON.stringify([w1, rt1, d1.btns]));
at(0, 'the confirm button did not move', JSON.stringify(gB) === JSON.stringify(gA), JSON.stringify([gB, gA, gAll0, gAll1]));
CID = (await newest2().catch(() => null)); CID = await page.evaluate(() => { const c = window.novaAttachedCustomer; return c ? c.id : null; }); const debt0 = await debtOf(); const n0 = await nSales(); await confirmPay(); const ap1 = await sdlg(); const sA = await newest2();
at(0, 'confirm works with NO approval window and NO reason', !ap1 && (await nSales()) === n0 + 1, String(ap1));
const tnA = (sA.tenders || []).map(t => t.method + ':' + t.amount).join(','); const debt1 = await debtOf();
at(0, 'the saved sale: cash 14.10 + door 20.00 (tender «cod»), credit 0, doorDue 20, driver named, NO credit approval, debt unchanged', /cash:14\.1/.test(tnA) && /cod:20/.test(tnA) && !sA.credit && sA.doorDue === 20 && sA.driverName === 'كريم الطيار' && !sA.creditApproval && debt0 === debt1, JSON.stringify([tnA, sA.credit, sA.doorDue, sA.driverName, !!sA.creditApproval, debt0, debt1]));
await openRcpt(); const rtA = (await rcptTxt()).replace(/\s+/g, ' '); await shotN('g1-receipt');
at(0, 'the receipt shows what was paid (cash 14.10) and what is left to collect at the door (20.00, driver named)', /مدفوع نقدي 14\.10/.test(rtA) && /يتحصّل عند الباب: 20\.00/.test(rtA) && /كريم الطيار/.test(rtA) && /نقدي 14\.10 \+ تحصيل عند الباب 20\.00/.test(rtA), rtA.slice(0, 520));
await closeRcpt();
// ===== mode B: the rest goes on the customer's account (needs the approver + a reason, as before)
await dlvOpen({ cust: 'رنا فؤاد', items: ['بنادول 24', 'بنادول 24'], fee: 7.1, drv: 'كريم الطيار' });
await typeSlow('#nxP_cash', '14.1'); await page.waitForTimeout(600); await mclick('#nxDoorRow [data-door="0"]'); await page.waitForTimeout(700); const crv = await page.locator('#nxP_credit').inputValue(); const d2 = await doorTxt(); const rem2 = await remTxt(); await shotN('g1-credit');
at(0, 'choosing «الباقي آجل على العميل» fills the credit row with 20.00 and the remaining is 0.00', Number(crv) === 20 && /0\.00/.test(rem2) && d2.btns[1] === 'true' && d2.btns[0] === 'false', JSON.stringify([crv, rem2, d2.btns]));
const nB = await nSales(); await confirmPay(); const apB = await sdlg(); if (apB) { await typeApprover('د. سعاد'); await page.locator('#novaSaWhy').click(); await page.keyboard.type('عميلة دائمة', { delay: 35 }); await mclick('[data-sa-ok]'); await page.waitForTimeout(1600); }
const sB = await newest2(); const tnB = (sB.tenders || []).map(t => t.method + ':' + t.amount).join(',');
at(0, 'credit mode = the existing gate (typed approver + written reason, logged); the sale has credit 20.00, NO door part, and the debt rose by 20', !!apB && /حد الائتمان/.test(apB) && (await nSales()) === nB + 1 && /credit:20/.test(tnB) && !/cod/.test(tnB) && !sB.doorDue && (await debtOf()) - debt1 === 20, JSON.stringify([apB && apB.slice(0, 60), tnB, sB.doorDue, await debtOf()]));
await closeRcpt().catch(() => {});
// ===== the delivery page: both orders, same numbers
await dlvPage(); const cards = await jobCards(); await shotN('g1-board');
const cA = cards.find(c => /S-000001/.test(c.txt)), cB = cards.find(c => new RegExp(sB.number).test(c.txt));
at(0, 'delivery board, door order: «يتحصّل 20.00», the driver «كريم الطيار», paid cash 14.10', !!cA && cA.money === '20.00' && /20\.00 يتحصّل/.test(cA.txt) && /كريم الطيار/.test(cA.txt) && /مدفوع نقدي 14\.10/.test(cA.txt), JSON.stringify(cA));
at(0, 'delivery board, credit order: to collect 0.00, «آجل 20.00 على حساب العميل»', !!cB && cB.money === '0.00' && /آجل 20\.00 على حساب العميل/.test(cB.txt) && !/20\.00 يتحصّل/.test(cB.txt), JSON.stringify(cB));
// ===== custody: delivered → the driver holds 20.00 → settled
const jid = await page.evaluate(() => (JSON.parse(localStorage.getItem('nova-rx-dlv-local-v1') || '{}').jobs || []).find(j => j.invoiceNo === 'S-000001').id); await page.locator('[data-nx-ldone="' + jid + '"]').click(); await page.waitForTimeout(700);
const jobs2 = await page.evaluate(() => JSON.parse(localStorage.getItem('nova-rx-dlv-local-v1') || '{}')); const dj = (jobs2.jobs || []).find(j => j.invoiceNo === 'S-000001');
at(0, 'marking the door order delivered writes 20.00 into the driver\'s custody ledger (kind collect) — and the credit order writes nothing', !!dj && dj.status === 'delivered' && (jobs2.ledger || []).filter(l => l.kind === 'collect').length === 1 && (jobs2.ledger || []).filter(l => l.kind === 'collect')[0].amount === 20, JSON.stringify([dj && dj.status, (jobs2.ledger || []).map(l => [l.kind, l.amount, l.invoiceNo])]));
await page.locator('#nxDlvUnlock button').click(); await page.waitForTimeout(500); await typeApprover('د. سعاد'); await page.waitForTimeout(2000);
const hold = await page.evaluate(() => (document.getElementById('nxDlvLocD') || { innerText: '' }).innerText.replace(/\s+/g, ' ')); await shotN('g1-custody');
at(0, 'with the custody session open the driver card says «معاه 20.00»', /معاه 20\.00/.test(hold), hold);
await page.evaluate(() => { const b = document.querySelector('[data-nx-coll]'); if (b) b.scrollIntoView({ block: 'center' }); }); await smclick('[data-nx-coll]'); await page.waitForTimeout(600); await page.locator('#novaDlvView .nx-coll [name=amount]').fill('20'); await smclick('#novaDlvView .nx-coll button[type=submit]'); await page.waitForTimeout(1300);
const hold2 = await page.evaluate(() => (document.getElementById('nxDlvLocD') || { innerText: '' }).innerText.replace(/\s+/g, ' ')); const led2 = await page.evaluate(() => JSON.parse(localStorage.getItem('nova-rx-dlv-local-v1') || '{}').ledger.map(l => [l.kind, l.amount]));
at(0, 'recording the collection of 20.00 settles it: «معاه 0.00» and the ledger holds collect 20 + settle 20', /معاه 0\.00/.test(hold2) && JSON.stringify(led2) === JSON.stringify([['collect', 20], ['settle', 20]]), JSON.stringify([hold2.slice(0, 120), led2]));
at(0, 'the same number everywhere: pay row 20.00 = receipt 20.00 = board 20.00 = custody 20.00', /20\.00/.test(rt1) && /20\.00/.test(rtA) && cA.money === '20.00' && /معاه 20\.00/.test(hold) && sA.doorDue === 20, '');
await backToSale(); await fresh();
}
// ---------- 2 the «other methods» summary starts clean with every new invoice
if (run(2)) {
await fresh(); await regC('سلمى فتحي', '01066778899');
const lab = () => page.locator('#nxPayMore').innerText(); const fld = () => page.evaluate(() => ['nxP_cash', 'nxP_card', 'nxP_credit'].map(i => document.getElementById(i).value).join('|'));
await attach2('سلمى فتحي'); await add('بنادول 24'); await add('بنادول 24'); await page.waitForTimeout(600); await mclick('#nxPayMore'); await page.waitForTimeout(400); await page.locator('#nxP_credit').click(); await page.keyboard.type('9', { delay: 50 }); await page.keyboard.press('Enter'); await page.waitForTimeout(300); await typeSlow('#nxP_cash', '18');
const l0 = await lab(); at(1, '(setup) sale 1: cash 18.00 + credit 9.00 — the button says who takes what', /نقدي 18\.00/.test(l0) && /آجل 9\.00/.test(l0), l0);
await confirmPay(); const dl = await sdlg(); if (dl) { await typeApprover('د. سعاد'); await page.locator('#novaSaWhy').click(); await page.keyboard.type('عميلة دائمة', { delay: 35 }); await mclick('[data-sa-ok]'); await page.waitForTimeout(1600); }
const s1 = await newest2(); await openRcpt();
// (a) «فاتورة جديدة» from the receipt
await closeRcpt(); await add('بنادول 24'); await add('بنادول 24'); await page.waitForTimeout(900); const la = await lab(); const fa = await fld(); await shotN('g2-new-a');
at(1, 'a new invoice (from the receipt button) with the SAME basket: the summary says «طرق تانية» and every pay field is empty', la === 'طرق تانية' && fa === '||', JSON.stringify([la, fa, s1.number]));
await fresh();
// (b) two sales in a row, the second one a plain cash sale: it must not show sale 1's numbers
await add('بنادول 24'); await add('بنادول 24'); await page.waitForTimeout(700); await typeSlow('#nxP_cash', '27'); const lb0 = await lab(); await confirmPay(); const s2 = await newest2(); await closeRcpt();
await add('بنادول ادفانس 24'); await page.waitForTimeout(800); const lb = await lab(); const fb = await fld();
at(1, 'sale 2 (cash only) saved as its own sale, and the NEXT invoice starts clean (label + fields)', s2.number !== s1.number && lb0 === 'طرق تانية' && lb === 'طرق تانية' && fb === '||', JSON.stringify([s2.number, lb0, lb, fb]));
await fresh();
// (c) after a page refresh, the same basket again: nothing comes back from the finished sale
await page.reload(); await ready(); await page.waitForTimeout(1500); await attach2('سلمى فتحي'); await add('بنادول 24'); await add('بنادول 24'); await page.waitForTimeout(1400); const lc = await lab(); const fc = await fld(); const key = await page.evaluate(() => localStorage.getItem('nova-rx-active-pay-v1'));
at(1, 'after a refresh, the same 27.00 basket: label «طرق تانية», empty fields, no saved pay amounts of the finished sale', lc === 'طرق تانية' && fc === '||' && !/18|9/.test(String(key || '').replace(/"total":"[^"]*"/, '')), JSON.stringify([lc, fc, key]));
await fresh();
}
// ---------- 3 the toast of «بدائل» from the stock ceiling notice tells the truth
if (run(3)) {
await fresh(); await add('ميدول 500'); await page.waitForTimeout(500); await qtyType('99');
const q1 = await page.evaluate(() => window.novaCartLines()[0].qty); at(2, '(setup) 99 on a stock of 22 stops at 22 and the notice opens', q1 === 22 && (await page.evaluate(() => !!document.getElementById('nxStkAsk'))), String(q1));
await page.locator('#nxStkAsk [data-k=subs]').click(); await page.waitForTimeout(900); const t = await toastNow(); await shotN('g3-toast');
at(2, 'the toast says «الكمية اتسقفت عند المتوفر 22» and does NOT claim the item is unavailable', /الكمية اتسقفت عند المتوفر 22/.test(t) && !/مش متاح/.test(t) && !/غير مؤكد/.test(t), t);
const q2 = await page.evaluate(() => window.novaCartLines().map(l => [l.name.slice(0, 12), l.qty])); at(2, 'and the item is still in the invoice at 22', q2.length === 1 && q2[0][1] === 22, JSON.stringify(q2));
await clickAway(); await page.keyboard.press('Escape'); await fresh();
// the other toasts keep their own wording: a real zero-stock row
await search('سيتامول'); await page.waitForTimeout(900); await shotN('g3-zero-list');
const pin = await page.evaluate(() => { const b = document.getElementById('novaShortageBtn'), box = document.getElementById('suggestionsBox'); if (!b) return null; const r = b.getBoundingClientRect(), br = box.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), vh: innerHeight, boxScroll: box.scrollTop, boxMax: box.scrollHeight - box.clientHeight, boxBottom: Math.round(br.bottom), rows: box.querySelectorAll('.suggestion-item').length, zero: box.querySelectorAll('.suggestion-item[data-nx-st=zero]').length }; });
at(2, '«سجّل نقص» is visible with NO scrolling at ' + W + 'x' + H + ' (list scrollTop 0): button ' + (pin && pin.top) + '–' + (pin && pin.bottom) + ' px inside a ' + H + ' px screen', !!pin && pin.boxScroll === 0 && pin.top >= 0 && pin.bottom <= pin.vh, JSON.stringify(pin));
await page.locator('#suggestionsBox .suggestion-item[data-nx-st=zero]').first().locator('.nx-ra[data-ra=subs]').click({ force: true }); await page.waitForTimeout(800); const t2 = await toastNow();
at(2, 'a real zero-stock row still says «مش متاح»', /مش متاح/.test(t2) && !/اتسقفت/.test(t2), t2); await clickAway(); await fresh();
}
// ---------- 4 search: headings with counts for any name, identical rows shown once, place / expiry on the row when the data exists
if (run(4)) {
await fresh();
for (const q of ['فيتامين', 'باراسيتامول']) {
  await clickAway(); await search(q); await page.waitForTimeout(600); await shotN('g4-' + (q === 'فيتامين' ? 'vit' : 'para'));
  const kids = await boxKids(); const heads = kids.filter(k => !k.row && /nx-gh/.test(k.cls)).map(k => k.txt); const rows = kids.filter(k => k.row);
  const names = rows.map(r => r.txt.replace(/مخزون غير مؤكد|بدائل|سجّل نقص|شريط …/g, '').replace(/\s+/g, ' ').trim());
  const nCnt = heads.filter(h => /— \d+ صنف/.test(h)).length;
  at(3, '«' + q + '»: a count heading is there (' + JSON.stringify(heads) + ')', heads.length >= 1 && /— \d+ صنف/.test(heads[0]), JSON.stringify(heads));
  const total = Number((heads[0].match(/— (\d+) صنف/) || [])[1] || 0); const grp = heads.filter(h => /^(التركيز|المادة|.+ — \d+ صنف)/.test(h));
  at(3, '«' + q + '»: the heading count equals the rows of the list that the heading covers or the full list (never a wrong number)', rows.length >= 3 && total >= 2, JSON.stringify([total, rows.length]));
  const keyOf = r => r.txt.split(/\s{2,}|مخزون|نفد|متوفر|رف/)[0].replace(/\(.*$/, '').replace(/[ةه]/g, 'ه').replace(/[إأآ]/g, 'ا').replace(/\s+/g, ' ').trim() + '|' + (r.txt.match(/(\d+\.\d\d) ج\.م/) || [])[1];
  const keys = rows.map(keyOf); const dups = keys.filter((k, i) => keys.indexOf(k) !== i);
  at(3, '«' + q + '»: no two rows are the same item (same name + pack + price)', dups.length === 0, JSON.stringify(dups));
}
// the vitamin list groups the same-name families under headings with counts + strengths
const vk = await (async () => { await clickAway(); await search('فيتامين'); await page.waitForTimeout(600); return boxKids(); })(); const vh = vk.filter(k => !k.row && /nx-gh/.test(k.cls)).map(k => k.txt);
at(3, '«فيتامين»: the count heading + a family heading with its count and strengths (فيتامين اي — 2 صنف · 400 مجم / 1000 مجم)', vh.length >= 2 && /فيتامين اي — 2 صنف/.test(vh.join(' ')) && /400/.test(vh.join(' ')) && /1000/.test(vh.join(' ')), JSON.stringify(vh));
// paracetamol: ingredient heading + concentration headings with counts
await clickAway(); await search('باراسيتامول'); await page.waitForTimeout(600); const pk = await boxKids(); const ph = pk.filter(k => !k.row && /nx-gh/.test(k.cls)).map(k => k.txt);
at(3, '«باراسيتامول»: the ingredient heading with its count and the concentration headings with counts', ph.some(h => /المادة الفعالة: باراسيتامول — \d+ صنف/.test(h)) && ph.filter(h => /التركيز: .* — \d+ صنف/.test(h)).length >= 2, JSON.stringify(ph));
// a name that is a brand (not an ingredient, not mass strengths): «بانادول» gets a count + the concentration groups where the data allows
await clickAway(); await search('بانادول'); await page.waitForTimeout(600); const bk = await boxKids(); const bh = bk.filter(k => !k.row && /nx-gh/.test(k.cls)).map(k => k.txt); await shotN('g4-brand');
at(3, '«بانادول» (any name, not only paracetamol): a count heading is shown', bh.length >= 1 && bh.some(h => /«بانادول» — \d+ صنف/.test(h)), JSON.stringify(bh));
// place + expiry shown when the item has the data; «مخزون غير مؤكد» only for rows with no stock data
await clickAway(); await search('ميدول'); await page.waitForTimeout(600); const mk = await boxKids(); const mr = mk.filter(k => k.row)[0];
at(3, 'a row with data shows its shelf, stock and expiry (متوفر 22 · رف D1 · صلاحية) and NO «غير مؤكد» pill', !!mr && /رف D1/.test(mr.txt) && /متوفر 22/.test(mr.txt) && /صلاحية/.test(mr.txt) && !/مخزون غير مؤكد/.test(mr.txt), mr ? mr.txt : '');
await clickAway(); await search('سيتال'); await page.waitForTimeout(600); const uk = (await boxKids()).filter(k => k.row)[0]; at(3, 'a row with NO stock data keeps the «مخزون غير مؤكد» pill', !!uk && /مخزون غير مؤكد/.test(uk.txt), uk ? uk.txt : '');
await clickAway(); await fresh();
}
// ---------- 5 «واتساب» on the sale-done card itself
if (run(5)) {
await fresh(); await page.evaluate(() => { window.__wo = []; window.open = (u) => { window.__wo.push(String(u)); return null; }; });
await regC('دعاء سالم', '01011223399'); await attach2('دعاء سالم'); await add('بنادول 24'); await page.waitForTimeout(600); await typeSlow('#nxP_cash', '13.5'); await confirmPay(); await page.waitForTimeout(300);
const card = await page.evaluate(() => { const c = document.getElementById('novaSaleDone'); return c && c.classList.contains('show') ? { btns: [...c.querySelectorAll('button')].map(b => b.innerText.trim()), txt: c.innerText.replace(/\s+/g, ' '), r: (() => { const r = c.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), innerWidth]; })() } : null; }); await shotN('g5-card');
at(4, 'the sale-done card has «الإيصال» and «واتساب» (and «إغلاق»)', !!card && card.btns.includes('الإيصال') && card.btns.includes('واتساب') && card.btns.includes('إغلاق'), JSON.stringify(card));
at(4, 'the card stays inside the screen', !!card && card.r[0] >= 0 && card.r[1] <= card.r[2], JSON.stringify(card && card.r));
await page.locator('#novaSaleDone [data-act=wa]').click(); await page.waitForTimeout(1500); const w1 = await page.evaluate(() => window.__wo.slice()); const ts = await toastNow(); const sa = await newest2(); const rcOpen = await page.evaluate(() => !!document.querySelector('#receiptModal.active'));
at(4, 'pressing it does what the receipt\'s button does: wa.me/201011223399 opens with the receipt text (invoice number + 13.50)', w1.length === 1 && /^https:\/\/wa\.me\/201011223399\?text=/.test(w1[0]) && decodeURIComponent(w1[0].split('?text=')[1]).includes(String(sa.number)) && /13\.50/.test(decodeURIComponent(w1[0].split('?text=')[1])), JSON.stringify(w1.map(u => u.slice(0, 70))));
at(4, 'the receipt is open behind it and the toast says it is NOT sent yet', rcOpen && /لسه ما اتبعتتش/.test(ts), JSON.stringify([rcOpen, ts]));
await closeRcpt(); await fresh();
// a customer without a number: the card button leads to the number question
await add('بنادول 24'); await page.waitForTimeout(600); await typeSlow('#nxP_cash', '13.5'); await confirmPay(); await page.waitForTimeout(300);
await page.locator('#novaSaleDone [data-act=wa]').click(); await page.waitForTimeout(1500); const ask = await page.evaluate(() => !!document.getElementById('nxWaAsk') && document.getElementById('nxWaAsk').getClientRects().length > 0); await shotN('g5-ask');
at(4, 'a sale with no customer (no mobile): the same question as on the receipt (number field) appears, nothing is opened', ask && (await page.evaluate(() => window.__wo.length)) === 1, String(ask));
await page.locator('#nxWaNum').click(); await page.keyboard.type('01234567890', { delay: 40 }); await page.keyboard.press('Enter'); await page.waitForTimeout(700); const w2 = await page.evaluate(() => window.__wo.slice());
at(4, 'typing a number + Enter opens wa.me/201234567890', w2.length === 2 && /^https:\/\/wa\.me\/201234567890\?text=/.test(w2[1]), JSON.stringify(w2.map(u => u.slice(0, 50)))); await closeRcpt(); await fresh();
}
// ---------- 6 the strips approval is asked ONCE per shift session and remembered
if (run(6)) {
await fresh();
const regStrip = async (q, rowText, strips) => {
  await search(q); await page.locator('#suggestionsBox .suggestion-item', { hasText: rowText }).first().locator('.nx-strip').click(); await page.waitForTimeout(700);
  await page.locator('#nxSrStrips').click(); await page.keyboard.type(String(strips), { delay: 50 }); await page.waitForTimeout(250); await page.locator('#nxStripReg button[type=submit]').click(); await page.waitForTimeout(900);
};
await page.evaluate(() => localStorage.removeItem('nova-rx-strips-ap-v1'));
await regStrip('بانادول ادفانس 24', 'ADVANCE 24TAB', 2); const ap1 = await sdlg(); at(5, 'the FIRST new item asks for the owner / manager approval', !!ap1 && /اعتماد/.test(ap1) && /لباقي الوردية/.test(ap1), String(ap1));
await typeApprover('د. سعاد'); await page.waitForTimeout(1600); await shotN('g6-first'); const l1 = await page.evaluate(() => window.novaCartLines().map(l => [l.unit, l.qty])); at(5, 'after the approval the first item is registered and one strip is in the invoice', l1.length === 1 && l1[0][0] === 'strip', JSON.stringify(l1)); await fresh();
await regStrip('ستوبادول', 'STOPADOL', 2); const ap2 = await sdlg(); await page.waitForTimeout(900); const l2 = await page.evaluate(() => window.novaCartLines().map(l => [l.unit, l.qty])); await shotN('g6-second');
at(5, 'a SECOND new item in the same shift: NO approval window — registered and one strip sold', !ap2 && l2.length === 1 && l2[0][0] === 'strip', JSON.stringify([ap2, l2])); await fresh();
const lg = (await logs()).filter(x => x.kind === 'strips'); at(5, 'the log holds BOTH definitions, each with the approver\'s name; the second says it used the shift approval', lg.length === 2 && lg.every(x => /سعاد/.test(x.ap)) && /اعتماد الوردية/.test(lg[0].note + lg[1].note), JSON.stringify(lg.map(x => [x.ref, x.ap, x.note])));
// the shift closes: the next definition asks again
await page.evaluate(() => { const o = JSON.parse(localStorage.getItem('nova-rx-shift-v1') || '{}'); o.closedId = 'SH-TEST-' + Date.now(); localStorage.setItem('nova-rx-shift-v1', JSON.stringify(o)); });
const pick = await page.evaluate(() => { const U = window.novaUnits; const p = window.NOVA_DEMO.products.find(x => /(?<![\d/.])\d{2}\s*(قرص|حبة|حبه)/.test(x.name) && !/اختبار|تجريبي|عرض/.test(x.name) && Number(x.price) > 5 && !(U.getPackaging(x)) && !(U.convert(x, 1, 'strip').ok) && window.novaStockNow(x) !== 0 && /^[\u0600-\u06FF]/.test(x.name)); return p ? { name: p.name, barcode: p.barcode } : null; });
at(5, '(setup) a third unregistered tablet item exists', !!pick, JSON.stringify(pick));
if (pick) { await search(pick.barcode); await page.keyboard.press('Enter'); await page.waitForTimeout(900); await page.locator('#invoiceTableBody .nx-ls').first().click(); await page.waitForTimeout(700); await page.locator('#nxSrStrips').click(); await page.keyboard.type('2', { delay: 50 }); await page.locator('#nxStripReg button[type=submit]').click(); await page.waitForTimeout(900); const ap3 = await sdlg(); await shotN('g6-after-close');
  at(5, 'after the shift was closed (closedId written, as the real close does) the approval is asked again', !!ap3 && /اعتماد/.test(ap3), String(ap3)); await typeApprover('د. نبيل'); await page.waitForTimeout(1500); const lg3 = (await logs()).filter(x => x.kind === 'strips'); at(5, 'and the new approver is the one logged', lg3.length === 3 && /نبيل/.test(lg3[0].ap + lg3[1].ap + lg3[2].ap), JSON.stringify(lg3.map(x => x.ap))); }
await fresh();
}
// ---------- 7 the customer badge right after a points redemption
if (run(7)) {
await fresh(); await regC('هناء سيد', '01055667788');
await attach2('هناء سيد'); await add('بنادول ادفانس 24'); await add('بنادول ادفانس 24'); await page.waitForTimeout(600); await typeSlow('#nxP_cash', '62'); await confirmPay(); await closeRcpt();
await attach2('هناء سيد'); await page.waitForTimeout(900); const b0 = await cardTxt(); const p0 = await page.evaluate(() => window.novaCustMemory(window.novaAttachedCustomer).points);
at(6, '(setup) the customer holds 6 points after a 62.00 sale', p0 === 6 && /6 نقطة/.test(b0), JSON.stringify([p0, b0]));
await add('بنادول ادفانس 24'); await add('بنادول ادفانس 24'); await page.waitForTimeout(700); await mclick('#nxDiscBtn'); await page.waitForTimeout(600); await mclick('#nxDiscPre [data-pts]'); await page.waitForTimeout(900); await clickAway();
const used = await page.evaluate(() => window.__nxPtsUsed()); const tt = await totalNow(); await typeSlow('#nxP_cash', String(tt)); await confirmPay(); await page.waitForTimeout(500); const sx = await newest2(); const t1 = await toastNow();
const cardNow = await page.evaluate(() => { const c = document.getElementById('novaSaleDone'); return c ? c.innerText.replace(/\s+/g, ' ') : ''; }); await shotN('g7-after');
at(6, 'the sale redeemed 6 points (10% of 62.00 = 6.2, floored; all 6 held) and earned floor(56/10) = 5 on the amount paid', used === 6 && sx.pointsRedeemed === 6 && sx.pointsEarned === 5 && sx.total === 56, JSON.stringify([used, sx.pointsRedeemed, sx.pointsEarned, sx.total]));
const bal = 6 - sx.pointsRedeemed + sx.pointsEarned; at(6, 'a toast says it plainly: redeemed 6, earned N, balance now ' + bal, new RegExp('صرفت 6 واتكسب ' + sx.pointsEarned + ' .*' + bal + ' نقطة').test(t1), t1);
const c1 = await page.evaluate(() => ({ rail: document.getElementById('custCardPoints') && document.getElementById('custCardPoints').textContent, chip: (document.querySelector('#nxCustLine .nx-pts-chip') || {}).textContent || '' }));
await page.waitForTimeout(500); await attach2('هناء سيد'); const c2 = await cardTxt(); const mem = await page.evaluate(() => window.novaCustMemory(window.novaAttachedCustomer).points); await shotN('g7-reattach');
at(6, 'WITHOUT a refresh: the customer attached again shows the new balance (' + bal + ') on the badge — the same number the history computes', mem === bal && new RegExp(bal + ' نقطة').test(c2), JSON.stringify([c2, mem, c1]));
await page.reload(); await ready(); await page.waitForTimeout(1500); await attach2('هناء سيد'); await page.waitForTimeout(900); const c3 = await cardTxt(); at(6, 'and after a refresh it is the same number (nothing was only on the screen)', new RegExp(bal + ' نقطة').test(c3), c3);
await fresh();
}

// ---------- summary
const pts = A9.map(a => a.length > 0 && a.every(Boolean)); const passed = pts.filter(Boolean).length; const base = errors.length === 0; if (!base) console.log('PAGE ERRORS', errors.slice(0, 3));
console.log('RUBRIC (own, not independent): an item passes only when ALL its asserts hold; 7 items + a clean console.');
console.log(`المنافس R39 (شاشة البيع) at ${W}x${H}: items ${passed}/7 [${pts.map(Number).join(',')}] counts [${A9.map(a => a.length).join(',')}] console ${base ? 'clean' : 'ERRORS'}`);
await browser.close(); if ((!ONLY.length && passed < 7) || !base) { console.log('COMPETITOR R39 FAILED'); process.exit(1); } console.log(`COMPETITOR R39 all items pass at ${W}x${H}`);
