// FANBOY-R41 (Nova's verdict on R40: competitor 8.9/10, target 9), sale screen: real mouse + REAL typing at FB_W x FB_H (1366 and 1920).
// 1 stock line really visible + honest heading counts; 2 delivery block covers nothing, confirm never moves; 3 calm offers / points strip on the empty screen; 4 sale-done card whole inside the screen; 5 strips (register / one press / title); 6 delivery board counts + late / needs-return + server orders; 7 panel vs row, tooltip, points net, returns after credit / waiver
//   python3 -m http.server 8766 &  NOVA_URL=http://nova-rx-fb1218.localhost:8766/ FB_W=1920 FB_H=1080 SHOTS=preview-shots/r41 node tests/ux/fanboy-r41.mjs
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
const SHOTS_DIR = SHOTS || ''; const shotN = async n => { if (SHOTS_DIR) await page.screenshot({ path: `${SHOTS_DIR}/r41-${n}-${W}.png` }); };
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
// ---------- 1 partial collection at the door: «اتسلّم» asks «اتحصّل كام؟»; the custody gets only what was collected
const kpiMap = () => page.evaluate(() => { const o = {}; document.querySelectorAll('#novaDlvView .dlv-kpi').forEach(k => { o[(k.querySelector('small') || {}).textContent.trim()] = (k.querySelector('b') || {}).textContent.trim() + (k.querySelector('.nx-kc') ? ' ' + k.querySelector('.nx-kc').textContent.trim() : ''); }); return o; });
const jobOf = no => page.evaluate(n => (JSON.parse(localStorage.getItem('nova-rx-dlv-local-v1') || '{}').jobs || []).find(j => j.invoiceNo === n), no);
const ledOf = () => page.evaluate(() => (JSON.parse(localStorage.getItem('nova-rx-dlv-local-v1') || '{}').ledger || []).map(l => [l.kind, l.amount]));
const cardOf = no => page.evaluate(n => { const a = [...document.querySelectorAll('#nxDlvLoc .dlv-job')].find(x => x.innerText.includes(n)); return a ? a.innerText.replace(/\s+/g, ' ') : null; }, no);
const doorSale = async (cust, drv) => { await dlvOpen({ cust, items: ['بنادول 24', 'بنادول 24'], fee: 7.1, ...(drv ? { drv } : { newDrv: 'كريم الطيار' }) }); if (!CID) CID = await page.evaluate(() => { const c = window.novaAttachedCustomer; return c ? c.id : null; }); await typeSlow('#nxP_cash', '14.1'); await page.waitForTimeout(600); await mclick('#nxDoorRow [data-door="1"]'); await page.waitForTimeout(700); await confirmPay(); await closeRcpt().catch(() => {}); return newest2(); };
const openForm = async no => { const j = await jobOf(no); await page.locator('[data-nx-ldone="' + j.id + '"]').click(); await page.waitForTimeout(700); };
const formTxt = () => page.evaluate(() => { const f = document.querySelector('.nx-dc'); return f ? { txt: f.innerText.replace(/\s+/g, ' '), amt: f.querySelector('[name=amt]').value, restHidden: f.querySelector('.nx-dc-rest').hidden, pressed: [...f.querySelectorAll('[data-nx-dcc]')].map(b => b.getAttribute('aria-pressed')) } : null; });
const typeAmt = async v => { await page.locator('.nx-dc [name=amt]').click(); await page.keyboard.press('Control+A'); await page.keyboard.type(v, { delay: 50 }); await page.waitForTimeout(400); };
const holdTxt = () => page.evaluate(() => (document.getElementById('nxDlvLocD') || { innerText: '' }).innerText.replace(/\s+/g, ' '));
// ---------- 1 the stock line is REALLY visible; headings count the real rows
if (run(1)) {
await fresh();
const L2 = () => page.evaluate(() => {
  const b = document.getElementById('suggestionsBox'), br = b.getBoundingClientRect(), kids = [...b.children]; const n = b.querySelector('.nx-unk-note'); let nv = null;
  if (n) { const r = n.getBoundingClientRect(), cs = getComputedStyle(n), mid = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); nv = { shown: n.getClientRects().length > 0 && cs.display !== 'none' && cs.visibility !== 'hidden' && r.height > 8, top: Math.round(r.top), boxTop: Math.round(br.top), inBox: r.top >= br.top - 1 && r.bottom <= br.bottom + 1, onTop: !!mid && (mid === n || n.contains(mid)), txt: n.innerText.trim() }; }
  const rows = kids.filter(k => k.classList.contains('suggestion-item')); const firstTop = rows[0] ? Math.round(rows[0].getBoundingClientRect().top) : null;
  const nz = t => String(t).replace(/[أإآ]/g, 'ا').replace(/ايكس/g, 'اكس').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim(); const subAt = kids.findIndex(k => k.classList.contains('nx-gh-sub')), rowsMain = kids.filter((k, i) => k.classList.contains('suggestion-item') && (subAt < 0 || i < subAt));
  const heads = []; kids.forEach(k => { if (!k.classList.contains('nx-gh') || k.classList.contains('nx-gh-sub')) return; const m = /— (\d+) /.exec(k.innerText), fam = nz(k.innerText.split(' — ')[0].replace(/[«»]/g, '')); const real = k.classList.contains('nx-gh-cnt') ? rowsMain.length : rowsMain.filter(r => nz((r.querySelector('.sugg-primary') || r).innerText).startsWith(fam)).length; heads.push({ t: k.innerText.trim(), said: m ? +m[1] : null, real }); });
  return { rows: rows.length, nv, firstTop, heads, pills: b.querySelectorAll('.nx-pill.unk').length };
});
await search('بانادول'); await page.waitForTimeout(900); const a = await L2(); await shotN('g1-panadol');
at(0, '«بانادول»: ONE calm line «المخزون والصلاحية هيبانوا بعد الجرد» is REALLY visible (displayed, inside the list, on top, above the first row)', a.rows >= 8 && !!a.nv && a.nv.shown && a.nv.inBox && a.nv.onTop && a.nv.txt === 'المخزون والصلاحية هيبانوا بعد الجرد' && a.nv.top < a.firstTop && a.pills === 0, JSON.stringify([a.nv, a.firstTop, a.pills]));
at(0, '«بانادول»: every heading number equals the rows really under it (اكسترا = 3 rows, ادفانس = 2 rows, the total = all rows)', a.heads.length >= 3 && a.heads.every(h => h.said === h.real) && a.heads.some(h => /اكسترا/.test(h.t) && h.said === 3), JSON.stringify(a.heads));
await clickAway(); await fresh(); await search('فيتامين'); await page.waitForTimeout(900); const b = await L2(); await shotN('g1-vit');
at(0, '«فيتامين»: the same line is visible, no pill on the 6 rows, headings equal the real rows', b.rows === 6 && !!b.nv && b.nv.shown && b.nv.inBox && b.nv.onTop && b.pills === 0 && b.heads.every(h => h.said === h.real), JSON.stringify([b.rows, b.nv, b.heads]));
await clickAway(); await fresh(); await search('ميدول'); await page.waitForTimeout(900); const c = await L2(); const row = await page.evaluate(() => document.querySelector('#suggestionsBox .suggestion-item').innerText.replace(/\s+/g, ' ')); await shotN('g1-known');
at(0, '«ميدول» (known stock): its row shows «متوفر 22 · رف D1 · صلاحية <date>» — nothing invented on unknown rows', /متوفر 22/.test(row) && /رف D1/.test(row) && /صلاحية \d\d\/\d\d\/\d{4}/.test(row) && c.pills === 0, row);
await clickAway(); await fresh(); await search('سيتامول'); await page.waitForTimeout(900); const zr = await page.evaluate(() => { const r = document.querySelector('#suggestionsBox .suggestion-item[data-nx-st=zero]'); return r ? { aria: r.getAttribute('aria-disabled'), cls: r.className, pill: !!r.querySelector('.nx-pill.zero'), col: getComputedStyle(r).borderInlineStartColor } : null; });
at(0, 'a known ZERO row stays red and closed (red «نفد» pill, aria-disabled)', !!zr && zr.aria === 'true' && zr.pill && /209, 67, 67/.test(zr.col), JSON.stringify(zr));
await clickAway(); await fresh();
}
// ---------- 2 the delivery block never covers an item name or an invoice line; the confirm button never moves
if (run(2)) {
await wipeDlv(); await fresh(); await regC('منى جلال', '01077665544');
const G2 = () => page.evaluate(() => {
  const rc = e => { const b = e.getBoundingClientRect(); return { l: Math.round(b.left), t: Math.round(b.top), r: Math.round(b.right), b: Math.round(b.bottom) }; }; const win = document.getElementById('nxDlvX'); const wr = win && win.getClientRects().length ? rc(win) : null;
  const rows = [...document.querySelectorAll('#invoiceTableBody tr')].map(rc), titles = [...document.querySelectorAll('#invoiceTableBody .item-title')].map(e => { const r = e.getBoundingClientRect(), pts = [[r.left + 4, r.top + r.height / 2], [r.right - 4, r.top + r.height / 2], [r.left + r.width / 2, r.top + 3]]; return { txt: e.innerText.trim(), r: rc(e), free: pts.every(p => { const x = document.elementFromPoint(p[0], p[1]); return !!x && !(win && win.contains(x)); }) }; });
  const hit = (a, c) => a && c && a.l < c.r && a.r > c.l && a.t < c.b && a.b > c.t; const cc = document.getElementById('novaCustCard'), cr = cc && cc.getClientRects().length ? rc(cc) : null, ad = document.getElementById('nxDlvAddr'), ar = ad && ad.getClientRects().length ? rc(ad) : null, se = rc(document.getElementById('mainSearchInput')), pay = document.getElementById('nxSaleBar') ? rc(document.getElementById('nxSaleBar')) : null;
  return { win: wr, rows, titles, anyRowHit: rows.some(r => hit(wr, r)), custHit: hit(wr, cr), addrHit: hit(wr, ar), searchHit: hit(wr, se), payHit: hit(wr, pay), inScreen: !!wr && wr.l >= 0 && wr.t >= 0 && wr.r <= innerWidth && wr.b <= innerHeight, addr: ar, pay, mh: win ? win.style.maxHeight : '' };
});
const cf = async () => { const g = await geoC(); return JSON.stringify(g); };
const c0 = await cf();
await dlvOpen({ cust: 'منى جلال', items: ['بنادول 24'], fee: 7.1, newDrv: 'كريم الطيار' }); await typeSlow('#nxP_cash', '14.1'); await page.waitForTimeout(800); const g1 = await G2(); const c1 = await cf(); await shotN('g2-one');
at(1, 'ONE item: the delivery window (fee, driver, door choices) covers no invoice line, no item name (the name is the topmost thing at its own points), not the customer bar / address / search / pay column', !!g1.win && !g1.anyRowHit && g1.titles.length === 1 && g1.titles.every(t => t.free) && !g1.custHit && !g1.addrHit && !g1.searchHit && !g1.payHit, JSON.stringify(g1));
at(1, 'the window is whole inside the screen, no inner scrolling, and sits to the left of the address field', g1.inScreen && g1.mh === '' && g1.win.r <= g1.addr.l + 1, JSON.stringify([g1.win, g1.addr, g1.mh]));
await mclick('#nxDoorRow [data-door="1"]'); await page.waitForTimeout(500); const c2 = await cf(); await mclick('#nxDoorRow [data-door="0"]'); await page.waitForTimeout(500); const c3 = await cf(); await mclick('#nxDoorRow [data-door="1"]'); await page.waitForTimeout(500); const c4 = await cf();
const eq = (a, b) => { const x = JSON.parse(a), y = JSON.parse(b); return x.every((v, i) => Math.abs(v - y[i]) <= 2); };
at(1, 'the confirm button does not move (≤2 px: top / height / left) between: no delivery · delivery on · door · credit · door again', [c1, c2, c3, c4].every(x => eq(c0, x)), JSON.stringify([c0, c1, c2, c3, c4]));
await shotN('g2-door');
await add('ميدول'); await page.waitForTimeout(900); const g2 = await G2(); await shotN('g2-two');
at(1, 'TWO items (a longer title): nothing is covered either — both names are on top, the window sits under the last line', !!g2.win && !g2.anyRowHit && g2.titles.length === 2 && g2.titles.every(t => t.free) && g2.win.t >= g2.rows[g2.rows.length - 1].b && g2.inScreen, JSON.stringify([g2.win, g2.rows, g2.titles.map(t => t.free)]));
await fresh(); await page.waitForTimeout(500);
}
// ---------- 3 a calm strip in the empty sale screen (offers / customer points), nothing pushed
if (run(3)) {
await wipeDlv(); await fresh(); await page.evaluate(() => localStorage.removeItem('nova-rx-offers-v1')); await page.reload(); await ready(); await page.waitForTimeout(1200); await regC('هالة مراد', '01033445566');
const HM = () => page.evaluate(() => { const h = document.getElementById('nxHome'); if (!h || !h.getClientRects().length || h.hidden) return null; const r = h.getBoundingClientRect(), mid = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); const tc = document.querySelector('.pos-root .table-container').getBoundingClientRect(); return { txt: h.innerText.replace(/\s+/g, ' '), r: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)], inCard: r.left >= tc.left && r.right <= tc.right && r.top >= tc.top && r.bottom <= tc.bottom, h: Math.round(r.height), tall: r.height }; });
const GG = () => page.evaluate(() => ['mainSearchInput', 'btnCheckout', 'nxSaleBar'].map(i => { const b = document.getElementById(i).getBoundingClientRect(); return [Math.round(b.left * 10) / 10, Math.round(b.top * 10) / 10, Math.round(b.width * 10) / 10, Math.round(b.height * 10) / 10]; }).concat([(() => { const b = document.querySelector('.pos-root .table-container').getBoundingClientRect(); return [Math.round(b.left * 10) / 10, Math.round(b.top * 10) / 10, Math.round(b.width * 10) / 10, Math.round(b.height * 10) / 10]; })()]));
await clickAway(); await page.waitForTimeout(500); const e0 = await HM(); const gA = await GG(); await shotN('g3-empty');
at(2, 'empty sale screen (no offer, no customer): one calm line «مفيش عروض شغّالة دلوقتي» floats inside the empty invoice card, one line high', !!e0 && /مفيش عروض شغّالة دلوقتي/.test(e0.txt) && e0.inCard && e0.h <= 48, JSON.stringify(e0));
await page.evaluate(() => { document.getElementById('nxHome').hidden = true; }); await page.waitForTimeout(200); const gB = await GG();
at(2, 'it pushes nothing: search / confirm / pay column / invoice card are at the same pixels with and without it (≤1 px)', JSON.stringify(gA) === JSON.stringify(gB) || gA.every((g, i) => g.every((v, k) => Math.abs(v - gB[i][k]) <= 1)), JSON.stringify([gA, gB]));
await page.evaluate(() => { localStorage.setItem('nova-rx-offers-v1', JSON.stringify({ offers: [{ id: 'O1', active: true, type: 'pct', pct: 10, name: 'خصم 10% على المسكنات', items: [], categories: ['مسكنات'] }], coupons: [] })); }); await page.evaluate(() => document.getElementById('mainSearchInput').focus()); await page.keyboard.type('x'); await page.keyboard.press('Backspace'); await page.waitForTimeout(700); await clickAway(); await page.waitForTimeout(500); const e1 = await HM(); await shotN('g3-offer');
at(2, 'with an active offer: «عرض شغّال: خصم 10% على المسكنات»', !!e1 && /عرض شغّال: خصم 10% على المسكنات/.test(e1.txt), JSON.stringify(e1));
await attach2('هالة مراد'); await page.waitForTimeout(900); const e2 = await HM(); await shotN('g3-customer');
at(2, 'with a customer picked: the same line also says «نقاط هالة مراد: N»', !!e2 && /نقاط هالة مراد: \d+/.test(e2.txt) && /عرض شغّال/.test(e2.txt), JSON.stringify(e2));
await add('بنادول 24'); await page.waitForTimeout(800); const e3 = await HM(); await shotN('g3-item');
at(2, 'with the first item the strip is gone', e3 === null, JSON.stringify(e3));
await fresh(); await page.waitForTimeout(700); const e4 = await HM(); at(2, 'and it comes back when the cart is empty again', !!e4, JSON.stringify(e4));
await page.evaluate(() => localStorage.removeItem('nova-rx-offers-v1')); await fresh();
}
// ---------- 4 the sale-done card is whole inside the screen
if (run(4)) {
await wipeDlv(); await fresh(); await regC('رشا عادل', '01088990011');
const card = () => page.evaluate(() => { const c = document.getElementById('novaSaleDone'); if (!c || !c.classList.contains('show')) return null; const r = c.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), W: innerWidth, H: innerHeight, txt: c.innerText.replace(/\s+/g, ' ') }; });
await attach2('رشا عادل'); await add('بنادول 24'); await page.waitForTimeout(600); await typeSlow('#nxP_cash', '13.5'); await confirmPay(); await page.waitForTimeout(700); const k1 = await card(); await shotN('g4-card');
at(3, 'the «تم البيع» card (with the customer points line) is whole inside the screen: left ≥ 0, right ≤ width, bottom ≤ height', !!k1 && k1.l >= 0 && k1.r <= k1.W && k1.t >= 0 && k1.b <= k1.H && /نقاط رشا عادل/.test(k1.txt), JSON.stringify(k1));
await page.waitForTimeout(900); const k2 = await card(); at(3, '…and still whole a moment later (it never slides out again)', !!k2 && k2.r <= k2.W && k2.l >= 0, JSON.stringify(k2));
await closeRcpt().catch(() => {}); await fresh();
await add('بنادول 24'); await page.waitForTimeout(500); await typeSlow('#nxP_cash', '13.5'); await confirmPay(); await page.waitForTimeout(700); const k3 = await card(); await shotN('g4-card-nocust');
at(3, 'a sale without a customer: the card is whole inside the screen too', !!k3 && k3.l >= 0 && k3.r <= k3.W && k3.b <= k3.H, JSON.stringify(k3));
await closeRcpt().catch(() => {}); await fresh();
}
// ---------- 5 strips: a registered strip is one press; an unregistered one says «سجّل الشريط» and never blocks the sale; the line title says «شريط»
if (run(5)) {
await fresh(); await page.evaluate(() => { localStorage.removeItem('nova-rx-strips-ap-v1'); });
await search('ميدول'); const rowTxt0 = await page.evaluate(() => document.querySelector('#suggestionsBox .suggestion-item .nx-strip') ? document.querySelector('#suggestionsBox .suggestion-item .nx-strip').innerText.trim() : null);
await search('بانادول'); const labs = await page.evaluate(() => [...document.querySelectorAll('#suggestionsBox .suggestion-item .nx-strip')].map(b => b.innerText.replace(/\s+/g, ' ').trim()));
at(4, 'rows of بانادول: every unregistered strip button says «سجّل الشريط» (no «شريط …»)', labs.length >= 5 && labs.every(l => l === 'سجّل الشريط'), JSON.stringify(labs));
await clickAway(); await fresh(); await search('بانادول 24'); await page.locator('#suggestionsBox .suggestion-item').first().click(); await page.waitForTimeout(900); const bx = await page.evaluate(() => window.novaCartLines().map(l => [l.unit, l.qty]));
at(4, 'an unregistered item still sells normally with a plain click (the sale is never blocked): a box line', bx.length === 1 && (bx[0][0] === 'box' || bx[0][0] === undefined || bx[0][0] === 'pack' || bx[0][0] === ''), JSON.stringify(bx));
await fresh(); await search('ميدول'); await page.locator('#suggestionsBox .suggestion-item', { hasText: 'ميدول' }).first().locator('.nx-strip').click(); await page.waitForTimeout(800);
await page.locator('#nxSrStrips').click(); await page.keyboard.type('2', { delay: 50 }); await page.locator('#nxStripReg button[type=submit]').click(); await page.waitForTimeout(900); await typeApprover('د. سعاد'); await page.waitForTimeout(1600);
const ln = await page.evaluate(() => { const tr = document.querySelector('#invoiceTableBody tr'); return { title: tr.querySelector('.item-title').innerText.trim(), gen: tr.querySelector('.item-generic').innerText.replace(/\s+/g, ' ').trim(), unit: window.novaCartLines()[0].unit, price: window.novaCartLines()[0].price, frac: tr.querySelector('.nova-frac-btn').innerText.trim() }; }); await shotN('g5-line');
at(4, 'registering «ميدول» (2 strips per box) sells a strip: the line TITLE says «شريط» (not «20 قرص»), price 14.00', ln.unit === 'strip' && ln.price === 14 && /— شريط/.test(ln.title) && !/20 قرص/.test(ln.title) && /شريط/.test(ln.gen) && ln.frac === 'شريط', JSON.stringify(ln));
await typeSlow('#nxP_cash', '14'); await confirmPay(); await page.waitForTimeout(500); const sx = await newest2(); await closeRcpt().catch(() => {}); at(4, 'the registered strip sale completes: one line, unit strip, total 14.00', sx.total === 14 && (sx.lines || sx.items || []).length === 1, JSON.stringify([sx.total, (sx.lines || sx.items || []).map(l => l.unit)]));
await fresh(); await search('ميدول'); const lab2 = await page.evaluate(() => { const b = [...document.querySelectorAll('#suggestionsBox .suggestion-item')][0].querySelector('.nx-strip'); return b ? b.innerText.replace(/\s+/g, ' ').trim() : null; }); await shotN('g5-ready');
at(4, 'the registered item now shows «شريط 14.00» on its row; ONE press puts a strip line in the cart', /^شريط 14\.00$/.test(lab2 || ''), String(lab2));
await page.locator('#suggestionsBox .suggestion-item .nx-strip').first().click(); await page.waitForTimeout(900); const l3 = await page.evaluate(() => window.novaCartLines().map(l => [l.unit, l.price, l.qty])); at(4, '…and the cart has exactly one strip line at 14.00', JSON.stringify(l3) === JSON.stringify([['strip', 14, 1]]), JSON.stringify(l3));
await fresh();
}
// ---------- 6 delivery page: the counts match what is shown; the banner is honest and covers nothing; late / needs-return are real numbers; server orders get the same form
if (run(6)) {
await wipeDlv(); await fresh();
const now = Date.now(), mk = (id, st, o) => Object.assign({ id: 'J' + id, invoiceId: 'INV' + id, invoiceNo: 'S-9' + id, customer: 'عميل ' + id, collect: 0, pay: [], driverId: 'LD-t1', driverName: 'كريم الطيار', status: st, at: now - 3600e3, outAt: now - 3500e3, got: 0, log: [] }, o || {});
await page.evaluate(([a]) => { localStorage.setItem('nova-rx-dlv-local-v1', JSON.stringify({ drivers: [{ id: 'LD-t1', name: 'كريم الطيار', phone: '01099990000', active: true, synced: false }], ledger: [], jobs: a })); }, [[mk(1, 'waiting'), mk(2, 'out', { collect: 20 }), mk(3, 'out', { collect: 10, outAt: now - 100 * 60e3, at: now - 110 * 60e3 }), mk(4, 'out', { collect: 8, got: 12, partAt: now - 600e3 }), mk(5, 'delivered', { doneAt: now - 600e3 })]]);
await dlvPage(); await page.waitForTimeout(800); await shotN('g6-board');
const B = await page.evaluate(() => { const cards = [...document.querySelectorAll('#nxDlvLoc .dlv-job')], ban = document.querySelector('.dlv-main > .dlv-empty'), br = ban ? ban.getBoundingClientRect() : null, h = document.querySelector('#nxDlvLoc .nx-ld-h'); const k = {}; document.querySelectorAll('#novaDlvView .dlv-kpi').forEach(x => { k[(x.querySelector('small') || {}).textContent.trim()] = (x.querySelector('b') || {}).textContent.trim(); }); const first = cards[0] ? cards[0].getBoundingClientRect() : null, hr = h ? h.getBoundingClientRect() : null; return { cards: cards.length, head: h ? h.innerText.trim() : '', banner: ban ? ban.innerText.replace(/\s+/g, ' ') : '', bannerBottom: br ? Math.round(br.bottom) : null, headTop: hr ? Math.round(hr.top) : null, firstTop: first ? Math.round(first.top) : null, overlap: br ? cards.some(c => { const r = c.getBoundingClientRect(); return br.left < r.right && br.right > r.left && br.top < r.bottom && br.bottom > r.top; }) : null, k }; });
at(5, '5 orders on the device: the heading says «طلبات على الجهاز (5)» and 5 cards are shown', B.cards === 5 && /\(5\)/.test(B.head), JSON.stringify([B.cards, B.head]));
at(5, 'the «server unreachable» banner counts the SAME number as the cards (5), says what is waiting to sync, and overlaps no card', /طلبات على الجهاز: 5/.test(B.banner) && B.overlap === false, JSON.stringify([B.banner, B.overlap]));
at(5, '«متأخر» = 1 (out for more than 90 minutes) and «محتاج يرجع» = 1 (a partial collection is still open) — real numbers, not «—»', B.k['متأخر'] === '1' && B.k['محتاج يرجع'] === '1', JSON.stringify(B.k));
await page.evaluate(() => { const v = JSON.parse(localStorage.getItem('nova-rx-dlv-local-v1')); v.jobs.forEach(j => { if (j.id === 'J3') { j.status = 'delivered'; j.doneAt = Date.now(); } if (j.id === 'J4') { j.collect = 0; j.status = 'delivered'; j.doneAt = Date.now(); } }); localStorage.setItem('nova-rx-dlv-local-v1', JSON.stringify(v)); }); await goTab('البيع'); await dlvPage(); await page.waitForTimeout(800); const k2 = await kpiMap();
at(5, 'when nothing is late and nothing is open the two counters read «0», not «—»', k2['متأخر'] === '0' && k2['محتاج يرجع'] === '0', JSON.stringify(k2));
// ---- a server order: the same form (kept here, marked waiting to sync)
await page.route('**/api/v1/dlv/board', r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ now: Math.floor(Date.now() / 1000), kpis: { today: 1, ready: 0, preparing: 0, out: 1, delivered: 0, late: 0, failed: 0, custody: 0, avgMin: null }, drivers: [{ id: 'SD1', name: 'سامي الطيار', active: 1, active_jobs: 1, doneToday: 0, custody: { outstanding: 0 } }], requests: [], jobs: [{ id: 'SJ1', status: 'out', customer: 'عميل السيرفر', invoiceNo: 'S-777001', invoiceId: 'INV-S1', phone: '01011112222', address: '5 شارع النيل', collect: 2000, collected: 0, driverId: 'SD1', pickedAt: Math.floor(Date.now() / 1000) - 600, readyAt: Math.floor(Date.now() / 1000) - 900, createdAt: Math.floor(Date.now() / 1000) - 1200 }] }) }));
await page.evaluate(() => window.novaDelivery.load()); await page.waitForTimeout(1200); await shotN('g6-server');
const sc = await page.evaluate(() => { const c = [...document.querySelectorAll('.dlv-list .dlv-job:not([data-nx-lj])')].find(x => x.innerText.includes('S-777001')); return c ? { txt: c.innerText.replace(/\s+/g, ' '), btn: !!c.querySelector('[data-nx-sdone]') } : null; });
at(5, 'a server-board order «يتحصّل 20.00» has the same «اتسلّم للعميل وحصّل» button', !!sc && sc.btn && /20\.00/.test(sc.txt), JSON.stringify(sc));
await page.locator('[data-nx-sdone="SJ1"]').click(); await page.waitForTimeout(700); const sf = await formTxt(); await shotN('g6-server-form');
at(5, '…it opens «اتحصّل كام؟» filled with 20.00', !!sf && /اتحصّل كام/.test(sf.txt) && sf.amt === '20.00', JSON.stringify(sf));
await typeAmt('12'); await page.locator('.nx-dc [data-nx-dcc=keep]').click(); await page.waitForTimeout(400); await page.locator('.nx-dc button[type=submit]').click(); await page.waitForTimeout(1000); await shotN('g6-server-kept');
const sc2 = await page.evaluate(() => { const c = [...document.querySelectorAll('.dlv-list .dlv-job:not([data-nx-lj])')].find(x => x.innerText.includes('S-777001')); const L = JSON.parse(localStorage.getItem('nova-rx-dlv-local-v1')); return { txt: c ? c.innerText.replace(/\s+/g, ' ') : null, m: (L.jobs || []).find(j => j.id === 'srv-SJ1'), led: (L.ledger || []).map(l => [l.kind, l.amount]) }; });
at(5, 'keeping the rest: the card says «8.00» still to collect + «اتحصّل 12.00 محليًا — مستنية مزامنة», the local copy holds collected 12 / due 8 and the ledger one collect of 12', !!sc2.txt && /8\.00/.test(sc2.txt) && /اتحصّل 12\.00 محليًا — مستنية مزامنة/.test(sc2.txt) && sc2.m && sc2.m.got === 12 && sc2.m.collect === 8 && JSON.stringify(sc2.led) === JSON.stringify([['collect', 12]]), JSON.stringify(sc2));
await page.unroute('**/api/v1/dlv/board'); await backToSale(); await fresh();
}
// ---------- 7 contradictions + Nova's decisions: points, returns after credit / waiver, the «طرق تانية» tooltip, the substitutes panel
if (run(7)) {
await wipeDlv(); await fresh(); await regC('هناء سيد', '01055667788');
// --- substitutes panel vs the row's own ingredient
await search('بانادول'); await page.waitForTimeout(900); const nRows = await page.locator('#suggestionsBox .suggestion-item').count(); const bad = [];
for (let i = 0; i < nRows; i++) {
  await fresh(); await search('بانادول'); await page.waitForTimeout(700); const row = page.locator('#suggestionsBox .suggestion-item').nth(i); const btn = row.locator('[data-ra=subs]'); if (!(await btn.count())) continue; const rt = await row.innerText(); const hasIng = /Paracetamol|Caffeine/.test(rt);
  await btn.scrollIntoViewIfNeeded(); await btn.click(); await page.waitForTimeout(600); const panel = await page.evaluate(() => [...document.querySelectorAll('#suggestionsBox .nx-nodata,#suggestionsBox .nx-gh-sub')].map(x => x.innerText.replace(/\s+/g, ' ')).join(' | '));
  if (hasIng && /ما لوش بيانات مادة|ومفيش له بيانات مادة/.test(panel)) bad.push([rt.replace(/\s+/g, ' ').slice(0, 50), panel]); if (!hasIng && !/ما لوش بيانات مادة|ومفيش له بيانات مادة|مفيش دواء/.test(panel) && !/بدائل بنفس المادة/.test(panel)) bad.push(['no-ing but no panel text', panel]);
}
at(6, 'for EVERY بانادول row: when the row shows its ingredient (e.g. Paracetamol + Caffeine) the panel never says «no ingredient data»; a row without one says so, and says «مخزونه غير مؤكد» (not «مش متاح»)', nRows >= 8 && bad.length === 0, JSON.stringify(bad));
const nd1 = await page.evaluate(() => 0); await fresh(); await search('بانادول ميجرين'); await page.waitForTimeout(700); await page.locator('#suggestionsBox .suggestion-item [data-ra=subs]').first().click(); await page.waitForTimeout(600); const mp = await page.evaluate(() => [...document.querySelectorAll('#suggestionsBox .nx-nodata')].map(x => x.innerText.replace(/\s+/g, ' ')).join(' | ')); await shotN('g7-panel');
at(6, 'the no-data panel for an item with UNKNOWN stock says «مخزونه غير مؤكد وما لوش بيانات مادة فعالة» (it never calls it «مش متاح»)', /مخزونه غير مؤكد وما لوش بيانات مادة فعالة/.test(mp) && !/مش متاح/.test(mp), mp);
// --- «طرق تانية» tooltip
await clickAway(); await fresh(); const tt = () => page.evaluate(() => { const b = document.getElementById('nxPayMore'); return { t: b.textContent.trim(), has: b.hasAttribute('title'), title: b.getAttribute('title') || '' }; });
const t0 = await tt(); await add('بنادول 24'); await page.waitForTimeout(500); await typeSlow('#nxP_cash', '13.5'); await page.waitForTimeout(500); const t1 = await tt(); await mclick('#nxPayMore'); await page.waitForTimeout(300); await page.locator('#nxP_card').click(); await page.keyboard.type('5', { delay: 40 }); await page.waitForTimeout(500); const t2 = await tt(); await shotN('g7-tooltip');
at(6, 'new sale, nothing typed: «طرق تانية» with NO tooltip at all (no empty bubble); cash only → the tooltip is this sale\'s summary; after a split it names the split', !t0.has && /الدفع الحالي: نقدي/.test(t1.title) && /نقدي/.test(t2.t) && /بطاقة 5\.00/.test(t2.title), JSON.stringify([t0, t1, t2]));
await fresh(); await page.evaluate(() => { document.getElementById('nxP_cash').value = ''; }); await clickAway();
// --- points (Nova decision 1): the badge falls by the points spent and rises by what the MONEY part earns; the card shows the net
const cardL = () => page.evaluate(() => { const c = document.getElementById('novaSaleDone'); const p = c && c.querySelector('.nsd-pts'); return { pts: p ? p.innerText.replace(/\s+/g, ' ') : null }; });
const badge = () => page.evaluate(() => window.novaCustMemory(window.novaAttachedCustomer).points);
await attach2('هناء سيد'); await add('بنادول ادفانس 24'); await add('بنادول ادفانس 24'); await page.waitForTimeout(600); await typeSlow('#nxP_cash', '62'); await confirmPay(); await page.waitForTimeout(300); await closeRcpt().catch(() => {}); await page.waitForTimeout(300);
await attach2('هناء سيد'); await page.waitForTimeout(900); const p0 = await badge();
await add('بنادول ادفانس 24'); await add('بنادول ادفانس 24'); await page.waitForTimeout(700); await mclick('#nxDiscBtn'); await page.waitForTimeout(600); await mclick('#nxDiscPre [data-pts]'); await page.waitForTimeout(900); await clickAway();
const used = await page.evaluate(() => window.__nxPtsUsed()); const tt2 = await totalNow(); await typeSlow('#nxP_cash', String(tt2)); await confirmPay(); await page.waitForTimeout(300); const sx = await newest2(); const c2 = await cardL(); await shotN('g7-points');
at(6, '(setup) the customer holds 6 points; redeeming 6 on a 62 sale makes the total 56', p0 === 6 && used === 6 && sx.total === 56 && sx.pointsRedeemed === 6, JSON.stringify([p0, used, sx.total, sx.pointsRedeemed]));
at(6, 'the sale earns on the MONEY part (56 → 5 points), and the done card says «نقاط هناء سيد: 5 (−1)» (6 − 6 + 5)', sx.pointsEarned === 5 && /نقاط هناء سيد: 5 \(−1\)/.test(c2.pts || ''), JSON.stringify([sx.pointsEarned, c2.pts]));
await closeRcpt().catch(() => {}); await page.waitForTimeout(400); await attach2('هناء سيد'); await page.waitForTimeout(900); const p1 = await badge(); at(6, 'the customer badge reads 5 right away (no refresh)', p1 === 5, String(p1)); await fresh();
// --- returns after the rest went on credit / was waived (Nova decision 5)
const openRet = async () => { await mclick('#btnSaleMore'); await page.waitForTimeout(300); await mclick('#nxRetNumBtn'); await page.waitForTimeout(600); };
const retQty = async (v, why) => { await page.locator('input[data-i="0"]').click(); await page.keyboard.press('Control+A'); await page.keyboard.type(v, { delay: 60 }); await page.locator('#nxRetReason').click(); await page.keyboard.press('Control+A'); await page.keyboard.type(why, { delay: 40 }); await mclick('#nxRetOk'); await page.waitForTimeout(900); };
const rets = () => page.evaluate(() => window.novaSales.returns().map(r => ({ amount: r.amount, cut: r.doorCut, ck: r.creditCut, cw: r.waiveCut, cash: r.cashRefund, t: (r.tenders || []).map(t => t.method + ':' + t.amount + (t.direction ? '/' + t.direction : '')).join(',') })));
await wipeDlv(); await fresh(); const sC = await doorSale('هناء سيد', null); const dBefore = await debtOf(); await dlvPage(); await openForm(sC.number); await typeAmt('12'); await page.locator('.nx-dc [data-nx-dcc=credit]').click(); await page.waitForTimeout(400); await page.locator('.nx-dc button[type=submit]').click(); await page.waitForTimeout(700);
await typeApprover('د. سعاد'); await page.locator('#novaSaWhy').click(); await page.keyboard.type('عميلة دائمة', { delay: 35 }); await mclick('[data-sa-ok]'); await page.waitForTimeout(1500); const dAfter = await debtOf();
await backToSale(); await fresh(); await openRet(); await retQty('1', 'علبة تالفة'); const rC = (await rets())[0], dRet = await debtOf(), jC = await jobOf(sC.number); await shotN('g7-ret-credit');
at(6, 'A: door 20 → 12 collected, 8 moved to the customer account (+8). Returning 1 box (13.50): the debt falls FIRST (8 → 0), only 5.50 goes back as money', dAfter - dBefore === 8 && rC.ck === 8 && rC.cash === 5.5 && dRet === dBefore && /credit:8\/cancel/.test(rC.t) && /cash:5\.5\/refund/.test(rC.t) && jC.toCredit === 0, JSON.stringify([dBefore, dAfter, dRet, rC, jC.toCredit]));
await page.evaluate(() => { const r = window.novaSales.returns()[0]; window.novaSales.removeReturn(r.id); }); await page.waitForTimeout(700); const dUndo = await debtOf(), jU = await jobOf(sC.number);
at(6, 'undoing that return puts the debt back (8) and the order\'s credit record (8)', dUndo - dBefore === 8 && jU.toCredit === 8, JSON.stringify([dBefore, dUndo, jU.toCredit]));
await wipeDlv(); await fresh(); const sW = await doorSale('هناء سيد', null); await page.waitForTimeout(600); await dlvPage(); await openForm(sW.number); await typeAmt('12'); await page.locator('.nx-dc [data-nx-dcc=waive]').click(); await page.waitForTimeout(400); await page.locator('.nx-dc button[type=submit]').click(); await page.waitForTimeout(700);
await typeApprover('د. سعاد'); await page.locator('#novaSaWhy').click(); await page.keyboard.type('العميل اعترض على الرسم', { delay: 35 }); await mclick('[data-sa-ok]'); await page.waitForTimeout(1500);
await backToSale(); await fresh(); const nR = (await rets()).length; await openRet(); await retQty('1', 'علبة تالفة'); const rW = (await rets())[nR], jW = await jobOf(sW.number);
at(6, 'B: the rest (8) was waived. Returning 1 box (13.50): the waiver record falls first (8 → 0), no money goes back above what was really paid (5.50)', rW.cw === 8 && rW.cash === 5.5 && /cash:5\.5\/refund/.test(rW.t) && jW.waived === 0, JSON.stringify([rW, jW.waived]));
await fresh();
}
// ---------- summary
const pts = A9.map(a => a.length > 0 && a.every(Boolean)); const passed = pts.filter(Boolean).length; const base = errors.length === 0; if (!base) console.log('PAGE ERRORS', errors.slice(0, 3));
console.log('RUBRIC (own, not independent): an item passes only when ALL its asserts hold; 7 items + a clean console.');
console.log(`المنافس R41 (شاشة البيع) at ${W}x${H}: items ${passed}/7 [${pts.map(Number).join(',')}] counts [${A9.map(a => a.length).join(',')}] console ${base ? 'clean' : 'ERRORS'}`);
await browser.close(); if ((!ONLY.length && passed < 7) || !base) { console.log('COMPETITOR R41 FAILED'); process.exit(1); } console.log(`COMPETITOR R41 all items pass at ${W}x${H}`);
