// FANBOY-R40 (Nova's verdict on R39: competitor 8.9/10, target 9), sale screen: real mouse + REAL typing at FB_W x FB_H (1366 and 1920).
// 1 partial door collection; 2 live delivery counters; 3 «other methods» tooltip clean; 4 honest «بدائل» toast; 5 stock-state line + group headings; 6 strip details; 7 delivery block in one column; 8 points (earn none when redeeming) + done-card line; 9 returns on a door sale; 10 WhatsApp on the done card opens WhatsApp itself
//   python3 -m http.server 8766 &  NOVA_URL=http://nova-rx-fb1218.localhost:8766/ FB_W=1920 FB_H=1080 SHOTS=preview-shots/r40 node tests/ux/fanboy-r40.mjs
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
const SHOTS_DIR = SHOTS || ''; const shotN = async n => { if (SHOTS_DIR) await page.screenshot({ path: `${SHOTS_DIR}/r40-${n}-${W}.png` }); };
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
if (run(1)) {
await wipeDlv(); await fresh(); await regC('رنا فؤاد', '01099887766');
const sA = await doorSale('رنا فؤاد'); 
at(0, '(setup) a door sale: cash 14.10 + door 20.00, driver كريم الطيار', sA.doorDue === 20 && sA.driverName === 'كريم الطيار', JSON.stringify([sA.number, sA.doorDue]));
await dlvPage(); const k0 = await kpiMap(); const c0 = await cardOf(sA.number);
at(0, 'the board card: «20.00 يتحصّل» and the button says «اتسلّم للعميل وحصّل»', /20\.00 يتحصّل/.test(c0) && /اتسلّم للعميل وحصّل/.test(c0), c0);
await openForm(sA.number); const f0 = await formTxt(); await shotN('g1-form');
at(0, '«اتسلّم» opens «اتحصّل كام؟» filled with the full 20.00, no choices yet (nothing is closed)', !!f0 && /اتحصّل كام/.test(f0.txt) && f0.amt === '20.00' && f0.restHidden && (await jobOf(sA.number)).status === 'out' && (await ledOf()).length === 0, JSON.stringify(f0));
await typeAmt('12'); const f1 = await formTxt(); await shotN('g1-rest');
at(0, 'typing 12: the rest 8.00 appears with the three choices (stays to collect / on the customer / waive)', f1 && !f1.restHidden && /الباقي 8\.00/.test(f1.txt) && /يفضل يتحصّل والطلب مفتوح/.test(f1.txt) && /آجل على العميل/.test(f1.txt) && /إعفاء/.test(f1.txt), JSON.stringify(f1 && f1.txt));
await page.locator('.nx-dc button[type=submit]').click(); await page.waitForTimeout(600); const f1b = await formTxt();
at(0, 'confirming with NO choice for the rest does nothing but ask (order, ledger unchanged)', !!f1b && /اختار إيه اللي يحصل في الباقي 8\.00/.test(f1b.txt) && (await jobOf(sA.number)).status === 'out' && (await ledOf()).length === 0, JSON.stringify(f1b && f1b.txt));
await page.locator('.nx-dc [data-nx-dcc=keep]').click(); await page.waitForTimeout(500); await page.locator('.nx-dc button[type=submit]').click(); await page.waitForTimeout(900);
const jA = await jobOf(sA.number), cA = await cardOf(sA.number), kA = await kpiMap(), lA = await ledOf(); await shotN('g1-kept');
at(0, 'keep: the order is still OUT and still says «8.00 يتحصّل» (collected 12.00); the ledger holds ONE collect of 12.00', jA.status === 'out' && jA.collect === 8 && jA.got === 12 && /8\.00 يتحصّل/.test(cA) && /اتحصّل 12\.00 من الباب/.test(cA) && JSON.stringify(lA) === JSON.stringify([['collect', 12]]), JSON.stringify([jA.status, jA.collect, jA.got, cA, lA]));
await page.locator('#nxDlvUnlock button').click(); await page.waitForTimeout(500); await typeApprover('د. سعاد'); await page.waitForTimeout(2000); const h1 = await holdTxt(); await shotN('g1-custody');
at(0, 'the driver\'s custody is +12.00 only («معاه 12.00»), and the counter «مع الطيار» still counts the open order with «يتحصّل 8.00»', /معاه 12\.00/.test(h1) && /يتحصّل 8\.00/.test(kA['مع الطيار'] || ''), JSON.stringify([h1.slice(0, 100), kA]));
await openForm(sA.number); const f2 = await formTxt();
at(0, 'delivering again: the box is filled with the REST 8.00; confirming closes the order (delivered) and the custody becomes 20.00', !!f2 && f2.amt === '8.00' && f2.restHidden, JSON.stringify(f2));
await page.locator('.nx-dc button[type=submit]').click(); await page.waitForTimeout(1200); const jA2 = await jobOf(sA.number), h2 = await holdTxt();
at(0, 'after the second collection: delivered, collect 0, ledger [collect 12, collect 8], «معاه 20.00»', jA2.status === 'delivered' && jA2.collect === 0 && JSON.stringify(await ledOf()) === JSON.stringify([['collect', 12], ['collect', 8]]) && /معاه 20\.00/.test(h2), JSON.stringify([jA2.status, await ledOf(), h2.slice(0, 100)]));
// ----- the rest goes on the customer account (approval + reason)
await backToSale(); await fresh(); const debt0 = await debtOf();
const sB = await doorSale('رنا فؤاد', 'كريم الطيار'); await dlvPage(); await openForm(sB.number); await typeAmt('12'); await page.locator('.nx-dc [data-nx-dcc=credit]').click(); await page.waitForTimeout(400); await page.locator('.nx-dc button[type=submit]').click(); await page.waitForTimeout(700);
const apB = await sdlg(); const jB0 = await jobOf(sB.number);
at(0, 'credit choice asks the approver + a written reason, and nothing changes before it', !!apB && /الباقي 8\.00/.test(apB) && jB0.status === 'out' && (await debtOf()) === debt0, String(apB && apB.slice(0, 120)));
await typeApprover('د. سعاد'); await page.waitForTimeout(500); const er1 = await saErr();
await page.locator('#novaSaWhy').click(); await page.keyboard.type('عميلة دائمة', { delay: 35 }); await mclick('[data-sa-ok]'); await page.waitForTimeout(1500);
const jB = await jobOf(sB.number), debtB = await debtOf(), cB = await cardOf(sB.number), lgB = (await logs()).filter(x => x.kind === 'dlvk');
at(0, 'approved: delivered, the 8.00 became debt on the customer (+8.00), the custody got 12.00 only, the order says «اتنقل آجل 8.00»', jB.status === 'delivered' && jB.collect === 0 && jB.toCredit === 8 && debtB - debt0 === 8 && /اتنقل آجل 8\.00/.test(cB) && (await ledOf()).filter(l => l[0] === 'collect').slice(-1)[0][1] === 12 && lgB.length === 1 && /سعاد/.test(lgB[0].ap), JSON.stringify([jB.status, jB.toCredit, debtB - debt0, cB, lgB.map(x => [x.ap, x.a, x.note])]));
// ----- waive (owner approval + reason): no debt, custody only the collected part
await backToSale(); await fresh(); const debt1 = await debtOf();
const sC = await doorSale('رنا فؤاد', 'كريم الطيار'); await dlvPage(); await openForm(sC.number); await typeAmt('12'); await page.locator('.nx-dc [data-nx-dcc=waive]').click(); await page.waitForTimeout(400); await page.locator('.nx-dc button[type=submit]').click(); await page.waitForTimeout(700);
const apC = await sdlg(); at(0, 'waive asks the owner approval + a written reason', !!apC && /إعفاء/.test(apC), String(apC && apC.slice(0, 100)));
await typeApprover('د. سعاد'); await page.locator('#novaSaWhy').click(); await page.keyboard.type('العميل اعترض على الرسم', { delay: 35 }); await mclick('[data-sa-ok]'); await page.waitForTimeout(1500);
const jC = await jobOf(sC.number), cC = await cardOf(sC.number), lgC = (await logs()).filter(x => x.kind === 'dlvw'), h3 = await (async () => { await page.waitForTimeout(500); if (!/معاه/.test(await holdTxt()) && await page.locator('#nxDlvUnlock button').count()) { await page.locator('#nxDlvUnlock button').click(); await page.waitForTimeout(500); await typeApprover('د. سعاد'); await page.waitForTimeout(2000); } return holdTxt(); })();
at(0, 'approved: delivered, waived 8.00 under the approver (no debt: unchanged), custody +12.00 → «معاه 44.00» in total', jC.status === 'delivered' && jC.waived === 8 && /سعاد/.test(jC.waivedBy) && /اتعفى 8\.00/.test(cC) && (await debtOf()) === debt1 && lgC.length === 1 && /معاه 44\.00/.test(h3), JSON.stringify([jC.status, jC.waived, jC.waivedBy, cC, await debtOf(), debt1, lgC.map(x => [x.ap, x.a, x.note]), h3.slice(0, 100)]));
await shotN('g1-waived');
await backToSale(); await fresh();
}
// ---------- 2 the delivery page counters are live
if (run(2)) {
await wipeDlv(); await fresh(); await regC('سلمى عادل', '01066001122');
const sA = await doorSale('سلمى عادل'); const sB = await doorSale('سلمى عادل', 'كريم الطيار');
await dlvOpen({ cust: 'سلمى عادل', items: ['بنادول 24'], fee: 5 }); await typeSlow('#nxP_cash', '18.5'); await confirmPay(); await closeRcpt().catch(() => {}); const sC = await newest2();
await dlvPage(); const k1 = await kpiMap(); await shotN('g2-kpi-a');
at(1, 'three orders on the board (2 out with the driver, 1 waiting): «النهارده 3 · جاهز 1 · مع الطيار 2 · اتسلّم 0», «يتحصّل 40.00» next to the out ones', k1['النهارده'] === '3' && k1['جاهز'] === '1' && /^2/.test(k1['مع الطيار']) && /يتحصّل 40\.00/.test(k1['مع الطيار']) && k1['اتسلّم'] === '0', JSON.stringify(k1));
await openForm(sA.number); await page.locator('.nx-dc button[type=submit]').click(); await page.waitForTimeout(1200); const k2 = await kpiMap();
at(1, 'after one delivery the counters follow at once: «مع الطيار 1 · اتسلّم 1», «يتحصّل 20.00»', /^1/.test(k2['مع الطيار']) && /يتحصّل 20\.00/.test(k2['مع الطيار']) && k2['اتسلّم'] === '1' && k2['جاهز'] === '1', JSON.stringify(k2));
const jC = await jobOf(sC.number); await page.locator('[data-nx-lsel="' + jC.id + '"]').selectOption({ label: 'كريم الطيار' }); await page.locator('[data-nx-lout="' + jC.id + '"]').click(); await page.waitForTimeout(1000); const k3 = await kpiMap(); await shotN('g2-kpi-b');
at(1, 'sending the waiting order out: «جاهز 0 · مع الطيار 2 · اتسلّم 1»', k3['جاهز'] === '0' && /^2/.test(k3['مع الطيار']) && k3['اتسلّم'] === '1' && k3['النهارده'] === '3', JSON.stringify(k3));
await page.reload(); await ready(); await page.waitForTimeout(800); await dlvPage(); const k4 = await kpiMap(); at(1, 'after a page refresh the same numbers come back', JSON.stringify(k4) === JSON.stringify(k3), JSON.stringify(k4));
await backToSale(); await fresh();
}
// ---------- 3 «طرق تانية» tooltip / label start clean
if (run(3)) {
await fresh(); await regC('منى جلال', '01077665544');
const lab = () => page.evaluate(() => { const b = document.getElementById('nxPayMore'); return { t: b.textContent.trim(), title: b.title || '', aria: b.getAttribute('aria-label') || '' }; });
await attach2('منى جلال'); for (let i = 0; i < 4; i++) await add('بنادول 24'); await page.waitForTimeout(600); await typeSlow('#nxP_cash', '32'); await mclick('#nxPayMore'); await page.waitForTimeout(400); await page.locator('#nxP_card').click(); await page.keyboard.type('22', { delay: 50 }); await page.keyboard.press('Enter'); await page.waitForTimeout(500);
const l0 = await lab(); at(2, '(setup) split sale: cash 32 + card 22 — label and tooltip name both', /نقدي 32\.00/.test(l0.t) && /بطاقة 22\.00/.test(l0.t) && /بطاقة 22\.00/.test(l0.title), JSON.stringify(l0));
await confirmPay(); const s1 = await newest2(); await closeRcpt().catch(() => {});
at(2, '(setup) the sale was saved as cash 32 + card 22', (s1.tenders || []).map(t => t.method + ':' + t.amount).join(',') === 'cash:32,card:22', JSON.stringify(s1.tenders));
await add('بنادول ادفانس 24'); await page.waitForTimeout(900); const l1 = await lab(); const fl = await page.evaluate(() => ['nxP_cash', 'nxP_card', 'nxP_credit'].map(i => document.getElementById(i).value).join('|')); await shotN('g3-next');
at(2, 'the NEXT sale: «طرق تانية», no tooltip, no leftover aria text, empty pay boxes', l1.t === 'طرق تانية' && l1.title === '' && !/نقدي|بطاقة/.test(l1.aria) && fl === '||', JSON.stringify([l1, fl]));
const hv = await page.evaluate(() => { const b = document.getElementById('nxPayMore'); return b.getAttribute('title'); }); at(2, 'the title attribute itself is gone or empty (nothing for the hover to show)', hv === null || hv === '', String(hv));
await fresh();
}
// ---------- 4 the «بدائل» toast always matches the list
if (run(4)) {
await fresh();
const panel = () => page.evaluate(() => { const b = document.getElementById('suggestionsBox'); return { sub: !!b.querySelector('.nx-gh-sub'), note: [...b.querySelectorAll('.nx-nodata')].map(n => n.innerText.replace(/\s+/g, ' ')).join(' | '), rows: b.querySelectorAll('.suggestion-item').length }; });
await search('بانادول كولد'); await page.waitForTimeout(900); await page.locator('#suggestionsBox .suggestion-item', { hasText: 'COLD&FLU DAY' }).first().locator('.nx-ra[data-ra=subs]').click({ force: true }); await page.waitForTimeout(900);
const t1 = await toastNow(), p1 = await panel(); await shotN('g4-nosub');
at(3, 'an item with NO active-ingredient data: the panel says there are no substitutes and the toast does NOT claim any', !p1.sub && /مفيش بدائل/.test(p1.note) && !/دي بدائل بنفس المادة/.test(t1) && /مفيش بدائل/.test(t1), JSON.stringify([t1, p1]));
await clickAway(); await fresh();
await search('بانادول ادفانس 24'); await page.waitForTimeout(900); await page.locator('#suggestionsBox .suggestion-item', { hasText: 'ADVANCE 24TAB' }).first().locator('.nx-ra[data-ra=subs]').click({ force: true }); await page.waitForTimeout(900);
const t2 = await toastNow(), p2 = await panel(); await shotN('g4-sub');
at(3, 'an item WITH an active ingredient and substitutes: the panel lists them and the toast says «دي بدائل بنفس المادة»', p2.sub && /دي بدائل بنفس المادة/.test(t2), JSON.stringify([t2, p2]));
await clickAway(); await fresh();
await add('ميدول 500'); await page.waitForTimeout(500); await qtyType('99'); await page.locator('#nxStkAsk [data-k=subs]').click(); await page.waitForTimeout(900); const t3 = await toastNow(), p3 = await panel();
at(3, 'the quantity-cap dialog: the toast keeps the 22 and matches the list (substitutes listed ⇒ «دي بدائل»)', /الكمية اتسقفت عند المتوفر 22/.test(t3) && (p3.sub ? /دي بدائل بنفس المادة/.test(t3) : /مفيش بدائل/.test(t3)) && !/مش متاح/.test(t3), JSON.stringify([t3, p3]));
await clickAway(); await fresh();
}
// ---------- 5 stock state: one calm line instead of a badge on every unknown row; known rows keep their data; groups show the ingredient
if (run(5)) {
await fresh();
const lst = () => page.evaluate(() => { const b = document.getElementById('suggestionsBox'); const kids = [...b.children]; return { pills: b.querySelectorAll('.nx-pill.unk').length, zeroPills: b.querySelectorAll('.nx-pill.zero').length, notes: [...b.querySelectorAll('.nx-unk-note')].map(n => n.innerText.trim()), noteIdx: kids.findIndex(k => k.classList.contains('nx-unk-note')), firstRow: kids.findIndex(k => k.classList.contains('suggestion-item')), rows: b.querySelectorAll('.suggestion-item').length, heads: [...b.querySelectorAll('.nx-gh')].map(h => h.innerText.trim()) }; });
await search('بانادول'); await page.waitForTimeout(1000); const a = await lst(); await shotN('g5-panadol');
at(4, '«بانادول»: ' + 'no «مخزون غير مؤكد» badge on any row, ONE quiet line above the list: «المخزون والصلاحية هيبانوا بعد الجرد»', a.rows >= 8 && a.pills === 0 && a.notes.length === 1 && a.notes[0] === 'المخزون والصلاحية هيبانوا بعد الجرد' && a.noteIdx >= 0 && a.noteIdx < a.firstRow, JSON.stringify(a));
at(4, '«بانادول إكسترا» is ONE group (اكسترا + ايكسترا spellings) whose heading shows the ingredient the items have, like «ادفانس» shows its strength', a.heads.some(h => /بانادول (اكسترا|ايكسترا) — 3 صنف/.test(h) && /Paracetamol \+ Caffeine/.test(h)) && a.heads.some(h => /بانادول ادفانس — 2 صنف · 500 مجم/.test(h)), JSON.stringify(a.heads));
await clickAway(); await fresh(); await search('فيتامين'); await page.waitForTimeout(1000); const b = await lst(); await shotN('g5-vit');
at(4, '«فيتامين»: same — no badge on the 6 rows, one line above, the headings stay', b.pills === 0 && b.notes.length === 1 && b.noteIdx < b.firstRow && b.heads.some(h => /«فيتامين» — 6 صنف/.test(h)), JSON.stringify(b));
await clickAway(); await fresh(); await search('ميدول'); await page.waitForTimeout(900); const c = await lst(); const row = await page.evaluate(() => document.querySelector('#suggestionsBox .suggestion-item').innerText.replace(/\s+/g, ' ')); await shotN('g5-known');
at(4, '«ميدول» (known stock): still shows «متوفر 22», shelf and expiry; no unknown-stock pill on its own row (the one calm note may show only because the substitutes below it are unknown)', /متوفر 22/.test(row) && /رف D1/.test(row) && /صلاحية 23\/01\/2028/.test(row) && c.pills === 0, row + " | " + JSON.stringify(c));
await clickAway(); await fresh(); await search('سيتامول'); await page.waitForTimeout(900); const d0 = await lst(); const zr = await page.evaluate(() => { const r = document.querySelector('#suggestionsBox .suggestion-item[data-nx-st=zero]'); return r ? { cls: r.className, aria: r.getAttribute('aria-disabled'), col: getComputedStyle(r).borderInlineStartColor } : null; });
at(4, 'a known ZERO row stays red and closed (the red «نفد» pill, aria-disabled)', d0.zeroPills >= 1 && !!zr && zr.aria === 'true' && /nx-gone/.test(zr.cls) && /209, 67, 67|rgb\(209/.test(zr.col), JSON.stringify([d0.zeroPills, zr]));
const nums = await page.evaluate(() => (document.getElementById('suggestionsBox').innerText.match(/متوفر \d+/g) || []).length);
at(4, 'no stock number was made up: «متوفر N» appears only on the labelled display rows', nums <= 2, String(nums));
await clickAway(); await fresh();
}
// ---------- 6 strip details
if (run(6)) {
await fresh(); await page.evaluate(() => localStorage.removeItem('nova-rx-strips-ap-v1'));
const regLbl = () => page.evaluate(() => { const b = document.querySelector('#nxStripReg button[type=submit]'); return b ? b.textContent.trim() : null; });
await search('ميدول'); await page.locator('#suggestionsBox .suggestion-item', { hasText: 'ميدول' }).first().locator('.nx-strip').click(); await page.waitForTimeout(800); const lb1 = await regLbl(); await shotN('g6-reg1');
at(5, 'no approval given in this shift yet: the save button says «احفظ باعتماد وبيع شريط»', lb1 === 'احفظ باعتماد وبيع شريط', String(lb1));
await page.locator('#nxSrStrips').click(); await page.keyboard.type('2', { delay: 50 }); await page.locator('#nxStripReg button[type=submit]').click(); await page.waitForTimeout(900); await typeApprover('د. سعاد'); await page.waitForTimeout(1600);
const ln = await page.evaluate(() => { const tr = document.querySelector('#invoiceTableBody tr'); return { gen: tr.querySelector('.item-generic').firstChild.nodeValue.trim(), unit: window.novaCartLines()[0].unit, price: window.novaCartLines()[0].price, colPrice: tr.querySelector('.col-price').textContent.trim(), frac: tr.querySelector('.nova-frac-btn').textContent.trim() }; }); await shotN('g6-line');
at(5, 'after the switch to a strip (14.00): the line says «شريط» in its description (not «علبة"), price 14.00, unit selector «شريط»', /شريط/.test(ln.gen) && !/علبة/.test(ln.gen) && ln.unit === 'strip' && ln.price === 14 && ln.colPrice === '14.00' && ln.frac === 'شريط', JSON.stringify(ln));
await fresh();
await search('ستوبادول'); await page.locator('#suggestionsBox .suggestion-item', { hasText: 'STOPADOL' }).first().locator('.nx-strip').click(); await page.waitForTimeout(800); const lb2 = await regLbl(); await shotN('g6-reg2');
at(5, 'a SECOND item in the same shift (the approval is already given): the button says just «احفظ وبيع شريط»', lb2 === 'احفظ وبيع شريط', String(lb2));
await page.locator('#nxSrStrips').click(); await page.keyboard.type('2', { delay: 50 }); await page.locator('#nxStripReg button[type=submit]').click(); await page.waitForTimeout(1200); const ap2 = await sdlg(); const l2 = await page.evaluate(() => window.novaCartLines().map(l => [l.unit, l.qty]));
at(5, '…and it saves and sells a strip with NO approval window', !ap2 && l2.length === 1 && l2[0][0] === 'strip', JSON.stringify([ap2, l2]));
const lg = (await logs()).filter(x => x.kind === 'strips'); at(5, 'the log holds both definitions under the approver', lg.length === 2 && lg.every(x => /سعاد/.test(x.ap)), JSON.stringify(lg.map(x => [x.ref, x.ap])));
await fresh();
// the shift closes: the next definition asks again, and the button says so
await page.evaluate(() => { const o = JSON.parse(localStorage.getItem('nova-rx-shift-v1') || '{}'); o.closedId = 'SH-T-' + Date.now(); localStorage.setItem('nova-rx-shift-v1', JSON.stringify(o)); });
const pick = await page.evaluate(() => { const U = window.novaUnits; const p = window.NOVA_DEMO.products.find(x => /(?<![\d/.])\d{2}\s*(قرص|حبة|حبه)/.test(x.name) && !/اختبار|تجريبي|عرض/.test(x.name) && Number(x.price) > 5 && !(U.getPackaging(x)) && !(U.convert(x, 1, 'strip').ok) && window.novaStockNow(x) !== 0 && /^[\u0600-\u06FF]/.test(x.name)); return p ? { name: p.name, barcode: p.barcode } : null; });
if (pick) { await search(pick.barcode); await page.keyboard.press('Enter'); await page.waitForTimeout(900); await page.locator('#invoiceTableBody .nx-ls').first().click(); await page.waitForTimeout(700); const lb3 = await regLbl(); await shotN('g6-reg3');
  at(5, 'after the shift was closed the approval is needed again: the button says «احفظ باعتماد وبيع شريط»', lb3 === 'احفظ باعتماد وبيع شريط', String(lb3)); await page.keyboard.press('Escape'); }
else at(5, '(setup) a third unregistered tablet item exists', false, '');
await fresh();
}
// ---------- 7 the delivery block is ONE column beside the customer + pay column; confirm never moves
if (run(7)) {
await wipeDlv(); await fresh(); await regC('هبة نادر', '01044556677');
const R4 = sel => page.evaluate(s => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left * 10) / 10, Math.round(r.top * 10) / 10, Math.round(r.right * 10) / 10, Math.round(r.bottom * 10) / 10]; }, sel);
const conf = async () => { const g = await R4('#btnCheckout'); return g ? [g[1], g[3] - g[1], g[0], g[2] - g[0]] : null; };
const states = {};
await attach2('هبة نادر'); await add('بنادول 24'); await add('بنادول 24'); await page.waitForTimeout(700); states.noDlv = await conf();
await mclick('#nxDlv'); await page.waitForTimeout(700); await mclick('#nxDlvAddr'); await page.keyboard.type('7 شارع السلام', { delay: 30 }); await mclick('#nxDlvFee'); await page.keyboard.type('7.1', { delay: 50 }); await page.waitForTimeout(700); states.dlv = await conf();
await mclick('#nxDrvNew'); await page.waitForTimeout(300); await page.locator('#nxDrvName').click(); await page.keyboard.type('كريم الطيار', { delay: 35 }); await page.locator('#nxDrvPhone').click(); await page.keyboard.type('01099990000', { delay: 35 }); await mclick('#nxDrvOk'); await page.waitForTimeout(700);
const win = await R4('#nxDlvX'), adr = await R4('#nxDlvAddr'), rail = await R4('#nxSaleBar'); await shotN('g7-cluster');
const inter = win && adr && !(win[2] <= adr[0] || adr[2] <= win[0] || win[3] <= adr[1] || adr[3] <= win[1]);
at(6, 'the address field and the fee / driver window share ONE column: same left and right edge (≤2 px)', !!win && !!adr && Math.abs(win[0] - adr[0]) <= 2 && Math.abs(win[2] - adr[2]) <= 2, JSON.stringify({ win, adr }));
at(6, 'they touch (gap ≤ 12 px, never overlapping) and the column sits right next to the pay column (gap ≤ 20 px)', !!win && !!adr && !inter && (Math.abs(win[3] - adr[1]) <= 12 || Math.abs(adr[3] - win[1]) <= 12) && rail[0] - adr[2] <= 20 && rail[0] - adr[2] >= 0, JSON.stringify({ win, adr, railLeft: rail[0] }));
at(6, 'the whole block is inside the screen', win[0] >= 0 && win[1] >= 0 && win[2] <= W && win[3] <= H && adr[0] >= 0 && adr[3] <= H, JSON.stringify({ win, adr, W, H }));
await typeSlow('#nxP_cash', '14.1'); await page.waitForTimeout(700); states.choices = await conf(); const door = await R4('#nxDoorRow');
await mclick('#nxDoorRow [data-door="1"]'); await page.waitForTimeout(700); states.door = await conf(); await mclick('#nxDoorRow [data-door="0"]'); await page.waitForTimeout(700); states.credit = await conf(); await mclick('#nxDoorRow [data-door="1"]'); await page.waitForTimeout(700); states.door2 = await conf();
const mv = k => { const v = Object.values(states).filter(Boolean); return Math.max(...v.map(a => Math.abs(a[k] - v[0][k]))); };
const win2 = await R4('#nxDlvX'); at(6, 'the «يتحصّل عند الباب / آجل على العميل» choices are INSIDE the same delivery column (under the fee / driver), and the remaining line in the pay column says what the driver collects', !!door && door[0] >= win2[0] && door[2] <= win2[2] && door[1] >= win2[1] && door[3] <= win2[3] && /يتحصّل عند الباب/.test(await page.evaluate(() => document.getElementById('nxPayRem').innerText)), JSON.stringify({ door, win2 }));
at(6, 'the confirm button does not move (≤2 px: top / height / left / width) across: no delivery · delivery on · both choices shown · door · credit · door again', Math.max(mv(0), mv(1), mv(2), mv(3)) <= 2, JSON.stringify(states));
await page.evaluate(() => { document.getElementById('mainSearchInput').focus(); });
await fresh();
}
// ---------- 8 (a) points: a redeeming sale earns none (badge falls by exactly the points spent); the done card shows «نقاط <name>: balance (±delta)»
if (run(8)) {
await fresh(); await regC('هناء سيد', '01055667788');
const cardL = () => page.evaluate(() => { const c = document.getElementById('novaSaleDone'); const p = c && c.querySelector('.nsd-pts'); return { pts: p ? p.innerText.replace(/\s+/g, ' ') : null, visible: !!c && c.classList.contains('show'), txt: c ? c.innerText.replace(/\s+/g, ' ') : '' }; });
const badge = () => page.evaluate(() => window.novaCustMemory(window.novaAttachedCustomer).points);
await attach2('هناء سيد'); await add('بنادول ادفانس 24'); await add('بنادول ادفانس 24'); await page.waitForTimeout(600); await typeSlow('#nxP_cash', '62'); await confirmPay(); await page.waitForTimeout(300); const c1 = await cardL(); await shotN('g8-card-earn'); const s1 = await newest2();
at(7, 'a plain 62.00 sale: the done card says «نقاط هناء سيد: 6 (+6)»', /نقاط هناء سيد: 6 \(\+6\)/.test(c1.pts || ''), JSON.stringify([c1.pts, s1.pointsEarned]));
await closeRcpt().catch(() => {}); await page.waitForTimeout(300);
await attach2('هناء سيد'); await page.waitForTimeout(900); const p0 = await badge(); const b0 = await cardTxt();
at(7, '(setup) the badge shows 6 points', p0 === 6 && /6 نقطة/.test(b0), JSON.stringify([p0, b0]));
await add('بنادول ادفانس 24'); await add('بنادول ادفانس 24'); await page.waitForTimeout(700); await mclick('#nxDiscBtn'); await page.waitForTimeout(600); await mclick('#nxDiscPre [data-pts]'); await page.waitForTimeout(900); await clickAway();
const used = await page.evaluate(() => window.__nxPtsUsed()); const tt = await totalNow(); await typeSlow('#nxP_cash', String(tt)); await confirmPay(); await page.waitForTimeout(300); const sx = await newest2(); const c2 = await cardL(); await shotN('g8-card-spend');
at(7, 'redeeming 6: the sale earns NONE (pointsEarned 0) — nothing is earned on a sale paid partly with points', used === 6 && sx.pointsRedeemed === 6 && sx.pointsEarned === 0 && sx.total === 56, JSON.stringify([used, sx.pointsRedeemed, sx.pointsEarned, sx.total]));
at(7, 'the done card says «نقاط هناء سيد: 0 (−6)» — the badge fell by exactly the 6 spent', /نقاط هناء سيد: 0 \(−6\)/.test(c2.pts || ''), JSON.stringify(c2.pts));
await closeRcpt().catch(() => {}); await page.waitForTimeout(400); await attach2('هناء سيد'); await page.waitForTimeout(900); const p1 = await badge(); await shotN('g8-badge-after');
at(7, 'WITHOUT a refresh the customer\'s badge is 0 (the same number the history computes)', p1 === 0, String(p1));
await page.reload(); await ready(); await page.waitForTimeout(1500); await attach2('هناء سيد'); await page.waitForTimeout(900); const p2 = await badge(); at(7, 'and after a refresh it is still 0', p2 === 0, String(p2));
await add('بنادول ادفانس 24'); await add('بنادول ادفانس 24'); await page.waitForTimeout(600); await typeSlow('#nxP_cash', '62'); await confirmPay(); await page.waitForTimeout(300); const c3 = await cardL(); await shotN('g8-card-earn2');
at(7, 'the next plain 62.00 sale earns again: «نقاط هناء سيد: 6 (+6)»', /نقاط هناء سيد: 6 \(\+6\)/.test(c3.pts || ''), JSON.stringify(c3.pts));
await closeRcpt().catch(() => {}); await fresh();
}
// ---------- 9 (b) a return on a sale with money still due at the door
if (run(9)) {
await wipeDlv(); await fresh(); await regC('ياسمين رضا', '01012121212');
const openRet = async () => { await mclick('#btnSaleMore'); await page.waitForTimeout(300); await mclick('#nxRetNumBtn'); await page.waitForTimeout(600); };
const retQty = async (v, why) => { await page.locator('input[data-i="0"]').click(); await page.keyboard.press('Control+A'); await page.keyboard.type(v, { delay: 60 }); await page.locator('#nxRetReason').click(); await page.keyboard.press('Control+A'); await page.keyboard.type(why, { delay: 40 }); await mclick('#nxRetOk'); await page.waitForTimeout(900); };
const rets = () => page.evaluate(() => window.novaSales.returns().map(r => ({ num: r.number, amount: r.amount, method: r.method, cut: r.doorCut, cash: r.cashRefund, t: (r.tenders || []).map(t => t.method + ':' + t.amount + (t.direction ? '/' + t.direction : '')).join(',') })));
// --- A: nothing collected yet
const sA = await doorSale('ياسمين رضا'); await dlvPage(); await backToSale(); await fresh();
await openRet(); await retQty('1', 'علبة تالفة'); const apA = await sdlg(); const rA = (await rets())[0]; const jA = await jobOf(sA.number); await shotN('g9-ret-a');
at(8, 'A (door 20.00, nothing collected): returning 1 box (13.50) needs no approval; NO money goes back — the return is a «cod» cut of 13.50', !apA && !!rA && rA.amount === 13.5 && rA.cut === 13.5 && rA.cash === 0 && rA.t === 'cod:13.5/cancel', JSON.stringify([apA, rA]));
at(8, 'the order\'s «يتحصّل» went from 20.00 to 6.50 and its log says why', jA.collect === 6.5 && (jA.log || []).length === 1 && jA.log[0].cut === 13.5 && jA.log[0].refund === 0, JSON.stringify([jA.collect, jA.log]));
const lgA = (await logs()).filter(x => x.kind === 'dlvr'); at(8, 'the activity log has the line (order, customer, «نقص من يتحصّل 13.50 — مفيش رد فلوس»)', lgA.length === 1 && /13\.50/.test(lgA[0].ref) && /مفيش رد فلوس/.test(lgA[0].ref) && /ياسمين/.test(lgA[0].ref), JSON.stringify(lgA.map(x => x.ref)));
await dlvPage(); const cA = await cardOf(sA.number); await shotN('g9-board-a'); at(8, 'the delivery board shows «6.50 يتحصّل»', /6\.50 يتحصّل/.test(cA), cA);
// undo of the return gives the cut back
await page.evaluate(() => { const r = window.novaSales.returns()[0]; window.novaSales.removeReturn(r.id); }); await page.waitForTimeout(600); const jA2 = await jobOf(sA.number); at(8, 'undoing the return gives the cut back: «يتحصّل» is 20.00 again', jA2.collect === 20 && (jA2.log || []).some(x => x.kind === 'return-undone'), JSON.stringify([jA2.collect, jA2.log]));
await backToSale(); await fresh();
// --- B: 12.00 already collected, 8.00 still due
await wipeDlv(); await fresh(); const sB = await doorSale('ياسمين رضا'); await dlvPage(); await openForm(sB.number); await typeAmt('12'); await page.locator('.nx-dc [data-nx-dcc=keep]').click(); await page.waitForTimeout(400); await page.locator('.nx-dc button[type=submit]').click(); await page.waitForTimeout(900);
await backToSale(); await fresh(); const n0 = (await rets()).length; await openRet(); await retQty('1', 'علبة تالفة'); const rB = (await rets())[0]; const jB = await jobOf(sB.number); await shotN('g9-ret-b');
at(8, 'B (12.00 collected, 8.00 still due): returning 1 box (13.50): the 8.00 is cut from «يتحصّل» and only 5.50 goes back as money', (await rets()).length === n0 + 1 && rB.cut === 8 && rB.cash === 5.5 && /cash:5\.5\/refund/.test(rB.t) && /cod:8\/cancel/.test(rB.t), JSON.stringify(rB));
at(8, 'the order: «يتحصّل» 0.00, what was collected (12.00) stays in the custody ledger, the log holds the cut', jB.collect === 0 && jB.got === 12 && jB.log.length === 1 && jB.log[0].cut === 8 && jB.log[0].refund === 5.5 && JSON.stringify(await ledOf()) === JSON.stringify([['collect', 12]]), JSON.stringify([jB.collect, jB.got, jB.log, await ledOf()]));
await fresh();
}
// ---------- 10 (e) the done card's «واتساب» opens WhatsApp itself — the receipt is not shown
if (run(10)) {
await fresh(); await page.evaluate(() => { window.__wo = []; window.open = (u) => { window.__wo.push(String(u)); return null; }; });
await regC('دعاء سالم', '01011223399'); await attach2('دعاء سالم'); await add('بنادول 24'); await page.waitForTimeout(600); await typeSlow('#nxP_cash', '13.5'); await confirmPay(); await page.waitForTimeout(300);
const vis = () => page.evaluate(() => { const m = document.getElementById('receiptModal'); const r = m ? m.getBoundingClientRect() : null; const cs = m ? getComputedStyle(m) : null; return { active: !!m && m.classList.contains('active'), shown: !!m && m.classList.contains('active') && cs.opacity !== '0' && cs.visibility !== 'hidden' && cs.display !== 'none' && r.width > 0, quiet: document.documentElement.classList.contains('nx-wa-quiet') }; });
const card = await page.evaluate(() => { const c = document.getElementById('novaSaleDone'); return c && c.classList.contains('show') ? { btns: [...c.querySelectorAll('button')].map(b => b.innerText.trim()) } : null; }); await shotN('g10-card');
at(9, 'the sale-done card has «الإيصال» and «واتساب»', !!card && card.btns.includes('الإيصال') && card.btns.includes('واتساب'), JSON.stringify(card));
await page.locator('#novaSaleDone [data-act=wa]').click(); await page.waitForTimeout(250); const mid = await vis(); await page.waitForTimeout(1300); const w1 = await page.evaluate(() => window.__wo.slice()); const ts = await toastNow(); const sa = await newest2(); const v1 = await vis(); await shotN('g10-after');
const tx = w1[0] ? decodeURIComponent(w1[0].split('?text=')[1] || '') : '';
at(9, 'pressing it opens wa.me/201011223399 straight away with the receipt text (invoice number + 13.50 + the pharmacy name)', w1.length === 1 && /^https:\/\/wa\.me\/201011223399\?text=/.test(w1[0]) && tx.includes(String(sa.number)) && /13\.50/.test(tx), JSON.stringify([w1.map(u => u.slice(0, 60)), tx.slice(0, 80)]));
at(9, 'the receipt window is NEVER shown (not during the preparation, not after) and the toast says it is not sent yet', !mid.shown && !v1.active && !v1.quiet && /لسه ما اتبعتتش/.test(ts), JSON.stringify([mid, v1, ts]));
at(9, 'the search box has the focus again (ready for the next sale)', await page.evaluate(() => document.activeElement && document.activeElement.id === 'mainSearchInput'), '');
await fresh();
// the «الإيصال» button alone opens the receipt
await add('بنادول 24'); await page.waitForTimeout(600); await typeSlow('#nxP_cash', '13.5'); await confirmPay(); await page.waitForTimeout(300); await page.locator('#novaSaleDone [data-act=receipt]').click(); await page.waitForTimeout(900); const v2 = await vis();
at(9, 'the «الإيصال» button alone opens the receipt window (and opens no WhatsApp)', v2.shown && (await page.evaluate(() => window.__wo.length)) === 1, JSON.stringify(v2)); await closeRcpt(); await fresh();
// a sale with no customer: the number question (no receipt behind it)
await add('بنادول 24'); await page.waitForTimeout(600); await typeSlow('#nxP_cash', '13.5'); await confirmPay(); await page.waitForTimeout(300);
await page.locator('#novaSaleDone [data-act=wa]').click(); await page.waitForTimeout(1500); const ask = await page.evaluate(() => { const a = document.getElementById('nxWaAsk'); return !!a && a.getClientRects().length > 0; }); const v3 = await vis(); await shotN('g10-ask');
at(9, 'no customer number: a small number question appears (no receipt behind it) and nothing is opened yet', ask && !v3.shown && (await page.evaluate(() => window.__wo.length)) === 1, JSON.stringify([ask, v3]));
await page.locator('#nxWaNum').click(); await page.keyboard.type('01234567890', { delay: 40 }); await page.keyboard.press('Enter'); await page.waitForTimeout(700); const w2 = await page.evaluate(() => window.__wo.slice());
at(9, 'typing a number + Enter opens wa.me/201234567890 with the receipt text; the question closes', w2.length === 2 && /^https:\/\/wa\.me\/201234567890\?text=/.test(w2[1]) && !(await page.evaluate(() => !!document.getElementById('nxWaAsk'))) && !(await vis()).shown, JSON.stringify(w2.map(u => u.slice(0, 50)))); await fresh();
}

// ---------- summary
const pts = A9.map(a => a.length > 0 && a.every(Boolean)); const passed = pts.filter(Boolean).length; const base = errors.length === 0; if (!base) console.log('PAGE ERRORS', errors.slice(0, 3));
console.log('RUBRIC (own, not independent): an item passes only when ALL its asserts hold; 10 items + a clean console.');
console.log(`المنافس R40 (شاشة البيع) at ${W}x${H}: items ${passed}/10 [${pts.map(Number).join(',')}] counts [${A9.map(a => a.length).join(',')}] console ${base ? 'clean' : 'ERRORS'}`);
await browser.close(); if ((!ONLY.length && passed < 10) || !base) { console.log('COMPETITOR R40 FAILED'); process.exit(1); } console.log(`COMPETITOR R40 all items pass at ${W}x${H}`);
