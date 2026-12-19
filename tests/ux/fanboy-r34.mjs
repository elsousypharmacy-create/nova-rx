// FANBOY-R34 (Nova's independent verdict on fb33r1218's owner hat = 8.7/10, hat = صاحب الصيدلية, sale screen): real mouse + REAL typing at FB_W x FB_H (1366 and 1920).
// A1 settings + backup + export behind the approval; A2 customers page behind the approval from any entrance (selected customer keeps working); A3 limited return by invoice number; A4 undo of clear-invoice from the log bar; A5 use-the-existing-customer button; A6 must-not-break.
// RUBRIC: own, not independent. Run on the preview host name (test stock is seeded there only):
//   python3 -m http.server 8766 &  NOVA_URL=http://nova-rx-fb1218.localhost:8766/ FB_W=1920 FB_H=1080 SHOTS=preview-shots/r34 node tests/ux/fanboy-r34.mjs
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
const SHOTS_DIR = SHOTS || ''; const shotN = async n => { if (SHOTS_DIR) await page.screenshot({ path: `${SHOTS_DIR}/r34-${n}-${W}.png` }); };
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
const allTxt = () => page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
const domTxt = sel => page.evaluate(s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ') : null; }, sel);
const openLines = async () => (await logs()).filter(x => x.kind === 'open').map(x => x.ref);
const askDlg = async () => { await page.waitForTimeout(500); return sdlg(); };
await page.waitForTimeout(6500);
const ACC = /إضافة حساب|Add account|أول حساب/; const dlCount = { n: 0 }; page.on('download', () => { dlCount.n++; });
const ret0 = () => page.evaluate(() => window.novaSales.returns().length);
const toastAny = () => page.evaluate(() => [...document.querySelectorAll('#toastContainer .toast,#novaRetToast')].map(t => t.textContent.replace(/\s+/g, ' ')).join('|'));
const svCust = () => page.evaluate(() => JSON.parse(localStorage.getItem('nova-rx-demo-customers-v1') || '[]'));
const pageHas = re => page.evaluate(s => new RegExp(s).test((document.getElementById('novaPageView') && document.getElementById('novaPageView').getClientRects().length) ? document.getElementById('novaPageView').innerText : ''), re.source);

// ---------- A1 settings + backup + export behind the approval, nothing drawn before
await mclick('.nova-tab-gear'); const g1 = await askDlg();
const v1 = await page.evaluate(() => (document.getElementById('novaPageView') || { textContent: '' }).textContent.replace(/\s+/g, ' ')); const body1 = await allTxt();
at(0, 'settings gear asks for approval only: still the sale screen, no settings text in the page view, no «إضافة حساب» button anywhere', g1 && /اعتماد صاحب \/ مدير/.test(g1) && /الإعدادات/.test(g1) && (await stNow()) === 'sale/' && !ACC.test(v1) && !ACC.test(body1) && !/تحميل نسخة احتياطية|بيانات الصيدلية/.test(v1), JSON.stringify([g1 && g1.slice(0, 70), await stNow(), v1.length])); await shotN('a1-settings-ask');
await page.keyboard.press('Escape'); await page.waitForTimeout(700);
at(0, 'cancel: sale screen, settings never opened, nothing logged', (await stNow()) === 'sale/' && !(await openLines()).includes('الإعدادات'));
await mclick('.nova-tab-gear'); await askDlg(); await typeApprover('منى'); const e1 = await saErr(); at(0, 'approver = the cashier is refused', /غير الكاشير/.test(e1), e1);
await typeApprover('د. سعاد'); await page.waitForTimeout(1600);
at(0, 'approver ≠ cashier opens the settings page and the log has «الإعدادات» with the approver name', (await stNow()) === 'settings/' && (await logs()).some(x => x.kind === 'open' && x.ref === 'الإعدادات' && x.ap === 'د. سعاد' && x.by === 'منى'), JSON.stringify([await stNow(), (await logs()).filter(x => x.kind === 'open').map(x => x.ref + '/' + x.ap)])); await shotN('a1-settings-open');
await page.getByText('البيع', { exact: true }).first().click(); await page.waitForTimeout(1200);
await mclick('.nova-tab-gear'); const g1b = await askDlg(); at(0, 'back on the sale screen the settings are locked again', !!g1b && /الإعدادات/.test(g1b) && (await stNow()) === 'sale/'); await page.keyboard.press('Escape'); await page.waitForTimeout(600);
await page.evaluate(() => window.novaSwitchPage('settings')); await page.waitForTimeout(900); const g1c = await askDlg(); const v1c = await page.evaluate(() => (document.getElementById('novaPageView') || { offsetParent: 1, textContent: '' }).offsetParent === null || getComputedStyle(document.getElementById('novaPageView')).display === 'none' || document.documentElement.classList.contains('nx-gating'));
at(0, 'a script / shortcut entry (novaSwitchPage) is sent back to the sale screen and asks approval', !!g1c && (await stNow()) === 'sale/' && v1c, JSON.stringify([g1c && g1c.slice(0, 50), await stNow()])); await page.keyboard.press('Escape'); await page.waitForTimeout(700);
await goTab('الوردية'); await page.waitForTimeout(600);
const hasBk = await page.locator('#nxAbBackup').isVisible().catch(() => false), hasEx = await page.locator('#nxAbExport').isVisible().catch(() => false);
const inDom = await page.evaluate(() => !!document.getElementById('nxAbBackup') && !!document.getElementById('nxAbExport'));
at(0, 'on the shift page the backup / export buttons exist but are not shown to the cashier (they show on the Accounts screen only) — so the doors below are tried by script click', inDom && !hasBk && !hasEx, JSON.stringify([inDom, hasBk, hasEx, await stNow()]));
const dl0 = dlCount.n; await page.evaluate(() => document.getElementById('nxAbBackup').click()); const gb = await askDlg(); const bodyB = await allTxt();
at(0, 'backup button: approval dialog only, no settings content drawn, nothing downloaded', gb && /النسخة الاحتياطية/.test(gb) && !ACC.test(bodyB) && (await stNow()) !== 'settings/' && dlCount.n === dl0, JSON.stringify([gb && gb.slice(0, 70), await stNow(), dlCount.n - dl0])); await page.keyboard.press('Escape'); await page.waitForTimeout(700);
await page.evaluate(() => document.getElementById('nxAbExport').click()); const gx = await askDlg(); at(0, 'export button: approval dialog only, nothing downloaded, no export card drawn', gx && /النسخة الاحتياطية \/ التصدير/.test(gx) && dlCount.n === dl0 && !(await page.evaluate(() => !!document.getElementById('novaExcelExport') && document.getElementById('novaExcelExport').offsetParent !== null)), JSON.stringify([gx && gx.slice(0, 70), dlCount.n - dl0]));
await typeApprover('د. سعاد'); await page.waitForTimeout(1800);
at(0, 'after approval the export opens and the log has «النسخة الاحتياطية / التصدير» with the approver', (await logs()).some(x => x.kind === 'open' && x.ref === 'النسخة الاحتياطية / التصدير' && x.ap === 'د. سعاد'), JSON.stringify((await openLines())));
await page.evaluate(() => window.novaSwitchPage('sale')); await page.waitForTimeout(900); await fresh();

// ---------- A2 customers page behind the approval from any entrance; the selected customer keeps working
await page.evaluate(() => document.getElementById('novaMoreCustomers').click()); const g2 = await askDlg(); const v2 = await page.evaluate(() => (document.getElementById('novaPageView') || { textContent: '' }).textContent.replace(/\s+/g, ' '));
at(1, 'the customers doors (the «العملاء والمديونيات» menu item and the sale-screen button, hidden in this layout, so tried by script click) ask approval only; no customer list / debts drawn', g2 && /العملاء والمديونيات/.test(g2) && (await stNow()) === 'sale/' && !/مديونية|إجمالي الديون|اسم العميل/.test(v2) && (await page.evaluate(() => document.querySelectorAll('#novaPageView tbody tr').length)) === 0, JSON.stringify([g2 && g2.slice(0, 60), await stNow(), v2.length])); await shotN('a2-customers-ask');
await page.keyboard.press('Escape'); await page.waitForTimeout(700);
await page.keyboard.press('Escape'); await page.waitForTimeout(500); await page.evaluate(() => document.getElementById('btnSaleCustomers').click()); const g2c = await askDlg(); at(1, 'the second customers button asks too', !!g2c && /العملاء والمديونيات/.test(g2c) && (await stNow()) === 'sale/'); await page.keyboard.press('Escape'); await page.waitForTimeout(700);
await page.evaluate(() => window.novaSwitchPage('customers')); await page.waitForTimeout(900); const g2b = await askDlg(); at(1, 'script entry to the customers page is redirected to the sale screen and asks approval', !!g2b && /العملاء/.test(g2b) && (await stNow()) === 'sale/'); await page.keyboard.press('Escape'); await page.waitForTimeout(700);
await fresh(); await add('بنادول'); await page.waitForTimeout(500);
await page.locator('#mainSearchInput').click(); await page.keyboard.press('F3'); await page.waitForTimeout(500); await page.keyboard.type('مريم', { delay: 40 }); await page.waitForTimeout(800); await page.keyboard.press('Enter'); await page.waitForTimeout(700);
await page.locator('#novaQrPhone').click(); await page.keyboard.type('01099887766', { delay: 40 }); await page.locator('#novaQrName').click(); await page.keyboard.type('مريم السيد حسن', { delay: 40 }); await page.locator('#novaQuickRegForm button[type=submit]').click(); await page.waitForTimeout(900);
await page.locator('#mainSearchInput').click(); await page.keyboard.press('F3'); await page.waitForTimeout(500); await page.keyboard.type('مريم', { delay: 40 }); await page.waitForTimeout(800); const pick = await page.locator('#uxCustPickList .ux-cpick-row').count();
if (pick) { await page.locator('#uxCustPickList .ux-cpick-row').first().click(); await page.waitForTimeout(900); }
const strip = await page.evaluate(() => document.getElementById('nxCustLine').innerText.replace(/\s+/g, ' ')); const dl2 = await sdlg();
at(1, 'choosing a customer in the sale works without approval (strip shows his name, no approval dialog)', /مريم/.test(strip) && !dl2, JSON.stringify([strip, dl2]));
await page.getByText('السجل', { exact: false }).first().click().catch(() => {}); await page.waitForTimeout(1000); const dl2b = await sdlg();
at(1, 'his own history link in the strip needs no approval and stays on the sale screen', !dl2b && (await stNow()) === 'sale/', JSON.stringify([dl2b, await stNow()])); await page.keyboard.press('Escape'); await page.waitForTimeout(500);
await mclick('#nxPayMore'); await page.waitForTimeout(400); at(1, 'credit input for him (his own debt) is available to the cashier (under «طرق تانية»)', await page.locator('#nxP_credit').isVisible().catch(() => false)); await page.keyboard.press('Escape'); await page.waitForTimeout(300); await shotN('a2-selected-customer');
at(1, 'the full debts list is not on the cashier screen', !(await pageHas(/مديونية|إجمالي الديون/)) && !/إجمالي الديون/.test(await allTxt()));
await fresh();

// ---------- A3 limited return: by invoice number, reason mandatory, original payment, logged, no list / totals
await add('بنادول'); await page.waitForTimeout(500); await qtyType('3'); await typeCash('500'); await confirmBtn(); await closeCard(); const s1 = await newest();
await mclick('#btnSaleMore'); await page.waitForTimeout(300); const mi = await page.locator('#nxRetNumBtn').isVisible().catch(() => false); await mclick('#nxRetNumBtn'); await page.waitForTimeout(700);
const bx = await page.evaluate(() => { const e = document.getElementById('nxRetBox'); return e ? { t: e.innerText.replace(/\s+/g, ' '), n: document.getElementById('nxRetNum').value } : null; });
at(2, 'the «المزيد» menu has «مرتجع برقم فاتورة»; the dialog opens with the last invoice number', mi && bx && bx.n === s1.number && /طريقة الدفع الأصلية: نقدًا/.test(bx.t), JSON.stringify([mi, bx && bx.n, s1.number, bx && bx.t.slice(0, 160)])); await shotN('a3-dialog');
at(2, 'no invoice list and no day totals anywhere (cashier on the sale screen, one invoice only)', (await stNow()) === 'sale/' && (await page.evaluate(() => document.querySelectorAll('tr.nova-invoice-row').length)) === 0 && !/إجمالي اليوم|مبيعات اليوم|الإجمالي اليومي/.test(bx.t) && (bx.t.match(/S-\d+/g) || []).length <= 1, bx && bx.t.slice(0, 200));
const r0 = await ret0(); await page.locator('input[data-i="0"]').click(); await page.keyboard.press('Control+A'); await page.keyboard.type('1', { delay: 60 }); await page.waitForTimeout(300); await mclick('#nxRetOk'); await page.waitForTimeout(500);
const er3 = await page.locator('#nxRetErr').innerText().catch(() => ''); at(2, 'no reason → rejected (message, nothing recorded)', /اكتب سبب المرتجع/.test(er3) && (await ret0()) === r0, JSON.stringify([er3, await ret0(), r0]));
await page.locator('#nxRetReason').click(); await page.keyboard.type('العميل غيّر رأيه', { delay: 40 }); const sm3 = await page.locator('#nxRetSum').innerText();
await mclick('#nxRetOk'); await page.waitForTimeout(900); const rl = await page.evaluate(() => window.novaSales.returns().slice(-1)[0]); const t3 = await toastAny();
at(2, 'partial return (1 of 3) with a reason passes: refund = 1 unit, ONE tender = the original method (cash), toast says so', (await ret0()) === r0 + 1 && rl && rl.saleId === s1.id && rl.lines.length === 1 && rl.lines[0].qty === 1 && Array.isArray(rl.tenders) && rl.tenders.length === 1 && rl.tenders[0].method === 'cash' && /نقدًا/.test(t3) && /نقدًا/.test(sm3), JSON.stringify([rl && rl.amount, rl && rl.tenders, t3, sm3])); await shotN('a3-toast');
const L3 = (await logs())[0]; at(2, 'the activity log has it: kind return, by the cashier, with amount and the reason', L3 && L3.kind === 'return' && L3.by === 'منى' && L3.amount === rl.amount && L3.note === 'العميل غيّر رأيه', JSON.stringify(L3));
await page.locator('[data-nx-ret-undo]').first().click().catch(() => {}); await page.waitForTimeout(700); at(2, 'the 20 s toast «تراجع» removes it (and the log gets the opposite line)', (await ret0()) === r0 && (await logs()).some(x => x.kind === 'undo' && /تراجع عن مرتجع/.test(x.ref)), JSON.stringify([await ret0(), (await logs())[0]]));
await mclick('#btnSaleMore'); await page.waitForTimeout(300); await mclick('#nxRetNumBtn'); await page.waitForTimeout(600); await page.locator('#nxRetNum').click(); await page.keyboard.press('Control+A'); await page.keyboard.type('ZZ-999', { delay: 40 }); await page.keyboard.press('Enter'); await page.waitForTimeout(500);
at(2, 'an unknown number says so (no invoice drawn)', /مفيش فاتورة/.test(await page.locator('#nxRetErr').innerText()) && !(await page.locator('#nxRetOk').count()));
await page.locator('#nxRetNum').click(); await page.keyboard.press('Control+A'); await page.keyboard.type(String(Number(s1.number.replace(/\D/g, ''))), { delay: 40 }); await page.keyboard.press('Enter'); await page.waitForTimeout(600);
at(2, 'typing only the digits of the number finds the same invoice', (await page.locator('#nxRetOk').count()) === 1 && /S-0*\d+/.test(await page.locator('.nx-rb-info').innerText()), await page.locator('.nx-rb-info').innerText().catch(() => ''));
await page.locator('#nxRetReason').click(); await page.keyboard.type('إلغاء الفاتورة كلها', { delay: 40 }); await mclick('#nxRetCx'); const ap3 = await askDlg();
at(2, 'full cancellation asks the owner / manager approval', ap3 && /اعتماد صاحب \/ مدير|إلغاء فاتورة كاملة/.test(ap3), ap3 && ap3.slice(0, 90));
await typeApprover('منى'); const e3 = await saErr(); at(2, 'the cashier cannot approve her own cancellation', /غير الكاشير/.test(e3) && !(await page.evaluate(id => window.novaSales.isCancelled(id), s1.id)), e3);
await typeApprover('د. سعاد'); await page.waitForTimeout(1000); const cx = await page.evaluate(id => window.novaSales.isCancelled(id), s1.id);
at(2, 'after approval the invoice is cancelled and logged with the cashier name + reason', cx && (await logs()).some(x => x.kind === 'cancel' && x.by === 'منى' && x.note === 'إلغاء الفاتورة كلها'), JSON.stringify((await logs()).filter(x => x.kind === 'cancel').slice(0, 1)));
await sale(); await closeCard(); await mclick('#nxRcpt'); await page.waitForTimeout(900); const rcb = await page.locator('#nxRcptRet').isVisible().catch(() => false);
if (rcb) { await page.locator('#nxRcptRet').click(); await page.waitForTimeout(700); } const n3 = await page.evaluate(() => { const e = document.getElementById('nxRetNum'); return e ? e.value : null; }); const s3 = await newest();
at(2, 'the last-sale receipt carries «مرتجع على الفاتورة دي» and it opens the same dialog on that invoice', rcb && n3 === s3.number, JSON.stringify([rcb, n3, s3.number])); await page.keyboard.press('Escape'); await page.waitForTimeout(500); await clickAway();
at(2, 'no invoice list appeared at any point of the return path', (await page.evaluate(() => document.querySelectorAll('tr.nova-invoice-row').length)) === 0 && (await stNow()) === 'sale/');

// ---------- A4 clear invoice → undo from the activity-log bar
await fresh(); await add('بنادول'); await page.waitForTimeout(500); await qtyType('2'); await typeCash('7'); const pay0 = await page.locator('#nxP_cash').inputValue();
await clearCart(); await page.waitForTimeout(600); const t4 = await toastAny(); at(3, 'clear invoice: cart empty, toast offers undo', (await lines()) === 0 && /تم مسح الفاتورة/.test(t4), t4);
await page.waitForTimeout(21500); const t4b = await toastAny(); at(3, 'the toast disappears after ~20 s (invoice still empty)', !/تم مسح الفاتورة/.test(t4b) && (await lines()) === 0, t4b);
await mclick('#nxInvBtn'); await askDlg(); await typeApprover('د. سعاد'); await page.waitForTimeout(1500); await mclick('#nxActLogBtn'); await page.waitForTimeout(600);
const bar4 = await page.locator('.nx-al-undo').innerText().catch(() => ''); at(3, 'the log bar still offers «آخر عملية قابلة للتراجع: مسح الفاتورة» with 1 item', /مسح الفاتورة/.test(bar4) && /1 صنف/.test(bar4), bar4); await shotN('a4-bar');
await page.locator('[data-al-undo]').click(); await page.waitForTimeout(1500);
const ln4 = await page.evaluate(() => window.novaCartLines().map(l => l.qty)); const pay4 = await page.locator('#nxP_cash').inputValue(); const lg4 = await logs();
at(3, 'undo from the bar restores the invoice (qty 2) and the typed payment, back on the sale screen', ln4.length === 1 && ln4[0] === 2 && pay4 === pay0 && (await stNow()) === 'sale/', JSON.stringify([ln4, pay4, pay0, await stNow()])); await shotN('a4-restored');
at(3, 'the log has the clear line and the opposite «تراجع عن مسح الفاتورة» line; the slot is empty', lg4.some(x => x.kind === 'clear') && lg4[0].kind === 'undo' && /تراجع عن مسح الفاتورة/.test(lg4[0].ref) && (await page.evaluate(() => localStorage.getItem('nova-rx-last-undo-v1'))) == null, JSON.stringify(lg4.slice(0, 2)));
await clearCart(); await add('بنادول'); await page.waitForTimeout(500); await mclick('#nxInvBtn'); await askDlg(); await typeApprover('د. سعاد'); await page.waitForTimeout(1500); await mclick('#nxActLogBtn'); await page.waitForTimeout(600);
await page.locator('[data-al-undo]').click(); await page.waitForTimeout(900); const t4c = await toastAny(); const ln4b = await page.evaluate(() => window.novaCartLines().map(l => l.qty));
at(3, 'with an invoice already running the bar refuses (message, running invoice untouched)', /فيه فاتورة شغالة/.test(t4c) && ln4b.length === 1 && ln4b[0] === 1, JSON.stringify([t4c, ln4b]));
await page.evaluate(() => window.novaSwitchPage('sale')); await page.waitForTimeout(800); await fresh();

// ---------- A5 «استخدم العميل الموجود»
await add('بنادول'); await page.waitForTimeout(500);
await page.locator('#mainSearchInput').click(); await page.keyboard.press('F3'); await page.waitForTimeout(500); await page.keyboard.type('ليلى', { delay: 40 }); await page.waitForTimeout(800); await page.keyboard.press('Enter'); await page.waitForTimeout(700);
await page.locator('#novaQrPhone').click(); await page.keyboard.type('01077665544', { delay: 40 }); await page.locator('#novaQrName').click(); await page.keyboard.type('ليلى حسن', { delay: 40 }); await page.locator('#novaQuickRegForm button[type=submit]').click(); await page.waitForTimeout(900);
const c0 = (await svCust()).length; await fresh(); await add('بنادول'); await page.waitForTimeout(500);
await page.locator('#mainSearchInput').click(); await page.keyboard.press('F3'); await page.waitForTimeout(500); await page.keyboard.type('سارة', { delay: 40 }); await page.waitForTimeout(800); await page.keyboard.press('Enter'); await page.waitForTimeout(700);
await page.locator('#novaQrPhone').click(); await page.keyboard.type('01077665544', { delay: 40 }); await page.locator('#novaQrName').click(); await page.keyboard.type('سارة محمد', { delay: 40 }); await page.locator('#novaQuickRegForm button[type=submit]').click(); await page.waitForTimeout(700);
const er5 = await page.locator('#novaQrErr').innerText().catch(() => ''); const useB = await page.locator('#novaQrUse').isVisible().catch(() => false); await shotN('a5-refusal');
at(4, 'registering a mobile that already exists → refusal naming the old customer + the button «استخدم العميل الموجود»', /متسجل باسم: ليلى حسن/.test(er5) && useB && /استخدم العميل الموجود/.test(er5), JSON.stringify([er5, useB]));
await mclick('#novaQrUse'); await page.waitForTimeout(900); const st5 = await page.evaluate(() => [...document.querySelectorAll('[data-ncc=name]')].map(e => e.textContent).join('|') + ' / ' + document.getElementById('nxCustLine').innerText.replace(/\s+/g, ' ')); const cs5 = await svCust();
at(4, 'pressing it attaches the EXISTING customer under his original name and closes the form', /^ليلى حسن/.test(st5) && !/^[^/]*سارة/.test(st5) && !(await page.locator('#novaQuickRegForm').count()), st5); await shotN('a5-attached');
at(4, 'no new customer was created and the stored name did not change', cs5.length === c0 && cs5.filter(c => c.phone === '01077665544').length === 1 && cs5.find(c => c.phone === '01077665544').name === 'ليلى حسن', JSON.stringify([c0, cs5.length, cs5.map(c => c.name)]));
await typeCash('500'); await confirmBtn(); await closeCard(); const s5 = await newest(); at(4, 'the sale is saved to him (customer name on the invoice)', /ليلى حسن/.test(String(s5.customerName || s5.customer || '')) || String(s5.customerId || '') === (cs5.find(c => c.phone === '01077665544') || {}).id, JSON.stringify([s5.customerName, s5.customerId]));

// ---------- A6 must-not-break
await page.evaluate(() => window.novaSwitchPage('sale')); await page.waitForTimeout(1000); await fresh();
const gAfter = await geoC();
at(5, 'confirm button never moves (empty vs now)', gEmpty && gAfter && gEmpty.every((v, i) => Math.abs(v - gAfter[i]) <= 1.5), JSON.stringify([gEmpty, gAfter]));
at(5, 'no discount-reason field anywhere', !(await page.evaluate(() => /سبب الخصم/.test(document.body.innerText))));
at(5, 'sale screen still shows no expected cash / shift totals / profit', !/المتوقع|إجمالي الوردية|مكسب/.test(await page.evaluate(() => document.querySelector('.pos-root').innerText)));
await mclick('#nxInvBtn'); const dI = await askDlg(); at(5, 'the invoices list is still behind the approval (R33)', !!dI && /قائمة الفواتير/.test(dI)); await page.keyboard.press('Escape'); await page.waitForTimeout(500);

// ---------- summary
const pts = A9.map(a => a.length > 0 && a.every(Boolean)); const passed = pts.filter(Boolean).length; const base = errors.length === 0; if (!base) console.log('PAGE ERRORS', errors.slice(0, 3));
console.log('RUBRIC (own, not independent): an attack passes only when ALL its asserts hold; 6 items + a clean console.');
console.log(`صاحب الصيدلية R34 (شاشة البيع) at ${W}x${H}: attacks ${passed}/6 [${pts.map(Number).join(',')}] counts [${A9.map(a => a.length).join(',')}] console ${base ? 'clean' : 'ERRORS'}`);
await browser.close(); if (passed < 6 || !base) { console.log('OWNER R34 FAILED'); process.exit(1); } console.log(`OWNER R34 all attacks pass at ${W}x${H}`);
