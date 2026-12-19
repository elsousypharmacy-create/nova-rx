// FANBOY-R33 (Nova's independent verdict on fb32r1218's owner hat = 8.5/10, hat = صاحب الصيدلية, sale screen): real mouse + REAL typing at FB_W x FB_H (1366 and 1920).
// A1 staff sales behind approval (nothing drawn before); A2 invoices list behind approval (last-sale receipt stays); A3 no profit/cost for the cashier; A4 stock + purchases behind approval; A5 undo window 20 s + undo from the activity log; A6 customer register keeps the typed name; + must-not-break.
// RUBRIC: own, not independent. Run on the preview host name (test stock is seeded there only):
//   python3 -m http.server 8766 &  NOVA_URL=http://nova-rx-fb1218.localhost:8766/ FB_W=1920 FB_H=1080 SHOTS=preview-shots/r33 node tests/ux/fanboy-r33.mjs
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
const SHOTS_DIR = SHOTS || ''; const shotN = async n => { if (SHOTS_DIR) await page.screenshot({ path: `${SHOTS_DIR}/r33-${n}-${W}.png` }); };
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
let LG;
const COSTRE = /مكسب|خسارة|تكلفة|التكلفة|ربح|الربح|Profit|Cost/;
await page.waitForTimeout(6500);
// ---------- A3 no profit / cost for the cashier
await openSearch('[تجريبي] متوفر'); const srTxt = await page.evaluate(() => document.getElementById('suggestionsBox').innerText.replace(/\s+/g, ' ')); await page.keyboard.press('Enter'); await page.waitForTimeout(700);
const hasLots = await page.evaluate(() => { const l = window.novaCartLines()[0]; return !!l && window.novaStock.hasLots(window.novaStock.keyOf(l)); });
await qtyType('2'); await page.waitForTimeout(500);
const cnt = await page.evaluate(() => (document.getElementById('nxCnt') || {}).textContent || ''); const posTxt = await page.evaluate(() => document.querySelector('.pos-root').innerText.replace(/\s+/g, ' '));
at(2, 'the line has a known cost (lots) so a profit WOULD be computed, yet the cashier sees no profit / cost number: under-total line = «' + cnt + '»', hasLots && cnt.length > 0 && !COSTE_(cnt), cnt);
function COSTE_(t) { return COSTRE.test(t) || /\(\d+%\)/.test(t); }
at(2, 'whole sale screen + search rows carry no «مكسب / خسارة / تكلفة / ربح» text', !COSTRE.test(posTxt) && !COSTRE.test(srTxt), (posTxt.match(COSTRE) || [])[0]); await shotN('a3-line');
const ctl = await page.evaluate(async () => { const o = window.__nxBlind; window.__nxBlind = () => false; const i = document.querySelector('#invoiceTableBody .qty-input'); i.value = '3'; i.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(r => setTimeout(r, 700)); const t = (document.getElementById('nxCnt') || {}).textContent || ''; window.__nxBlind = o; return t; });
at(2, 'control: the same line DOES compute «مكسب …» once the gate says owner (so it is hidden, not missing)', /مكسب \d/.test(ctl), ctl);
await typeCash('500'); await confirmBtn(); const cd = await page.evaluate(() => { const e = document.getElementById('novaSaleDone'); return e ? e.innerText.replace(/\s+/g, ' ') : ''; });
at(2, 'the sale-done card shows no profit / cost either', cd && !COSTRE.test(cd), cd.slice(0, 160)); await closeCard();

// ---------- A6 customer register keeps what was typed
await fresh(); await add('بنادول'); await page.waitForTimeout(500);
await page.locator('#mainSearchInput').click(); await page.keyboard.press('F3'); await page.waitForTimeout(500); await page.keyboard.type('مريم', { delay: 40 }); await page.waitForTimeout(700); await page.keyboard.press('Enter'); await page.waitForTimeout(700);
const pre = await page.evaluate(() => document.getElementById('novaQrName').value);
await page.keyboard.type('01099887766', { delay: 40 });
await page.locator('#novaQrName').click(); await page.keyboard.type('مريم السيد حسن', { delay: 40 }); // mouse click then typing, no select-all: the typed name must replace the pre-filled one
const typed = await page.evaluate(() => [document.getElementById('novaQrName').value, document.getElementById('novaQrPhone').value]); await shotN('a6-form');
await page.locator('#novaQuickRegForm button[type=submit]').click(); await page.waitForTimeout(900);
const svd = JSON.parse(await page.evaluate(() => localStorage.getItem('nova-rx-demo-customers-v1')) || '[]'); const nc = svd.find(c => c.phone === '01099887766');
at(5, 'the form was pre-filled «مريم» and the typed «مريم السيد حسن» REPLACED it (not appended)', pre === 'مريم' && typed[0] === 'مريم السيد حسن' && typed[1] === '01099887766', JSON.stringify([pre, typed]));
at(5, 'saved customer = typed name + typed mobile', nc && nc.name === 'مريم السيد حسن', JSON.stringify(nc));
at(5, 'attached to the invoice under that name', /مريم السيد حسن/.test(await page.evaluate(() => document.getElementById('nxCustLine').innerText)), await page.evaluate(() => document.getElementById('nxCustLine').innerText.replace(/\s+/g, ' ')));
await typeCash('500'); await confirmBtn(); await closeCard();
await page.evaluate(() => { const s = window.novaSales.list().slice().sort((a, b) => String(a.number).localeCompare(String(b.number))).slice(-1)[0]; window.novaReceipt.reopenSale(s.id || s.number); }); await page.waitForTimeout(900); const rc6 = await rcpt();
at(5, 'the sale to him prints his name on the receipt', rc6 && /مريم السيد حسن/.test(rc6.txt), rc6 && rc6.txt.slice(0, 200)); await page.keyboard.press('Escape'); await page.waitForTimeout(400);
const f1 = await custQ('مريم السيد'), f2 = await custQ('01099887766'), f3 = await custQ('0109988');
at(5, 'search finds him by name, full mobile and partial mobile with the same name', [f1, f2, f3].every(r => r.length === 1 && /مريم السيد حسن/.test(r[0])), JSON.stringify([f1, f2, f3]));
await page.locator('#mainSearchInput').click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.press('F3'); await page.waitForTimeout(500); await page.keyboard.type('سلمى', { delay: 40 }); await page.waitForTimeout(800); await page.keyboard.press('Enter'); await page.waitForTimeout(1000);
await page.locator('#novaQrPhone').click(); await page.keyboard.type('01099887766', { delay: 40 }); await page.locator('#novaQrName').click(); await page.keyboard.type('سلمى علي', { delay: 40 }); const n6 = (JSON.parse(await page.evaluate(() => localStorage.getItem('nova-rx-demo-customers-v1')) || '[]')).length; await page.locator('#novaQuickRegForm button[type=submit]').click(); await page.waitForTimeout(700);
const er6 = await page.locator('#novaQrErr').innerText().catch(() => ''); const n6b = (JSON.parse(await page.evaluate(() => localStorage.getItem('nova-rx-demo-customers-v1')) || '[]')).length;
at(5, 'a mobile that already belongs to another name is refused with a message (never attached silently under the old name)', /متسجل باسم/.test(er6) && n6b === n6, er6); await page.keyboard.press('Escape'); await page.waitForTimeout(400); await clickAway(); await fresh();

// ---------- A2 invoices list behind approval
await sale(); await page.waitForTimeout(400); await closeCard(); await sale(); await page.waitForTimeout(400); await closeCard();
await mclick('#nxInvBtn'); const d2 = await askDlg(); const rows2 = await page.evaluate(() => document.querySelectorAll('tr.nova-invoice-row').length);
at(1, 'invoices door asks for owner / manager approval and nothing of the list is drawn', d2 && /اعتماد صاحب \/ مدير/.test(d2) && /قائمة الفواتير/.test(d2) && rows2 === 0 && (await stNow()) === 'sale/', JSON.stringify([d2 && d2.slice(0, 60), rows2, await stNow()])); await shotN('a2-ask');
await page.keyboard.press('Escape'); await page.waitForTimeout(700);
at(1, 'cancel: still on the sale screen, no list, no day total', (await stNow()) === 'sale/' && (await page.evaluate(() => document.querySelectorAll('tr.nova-invoice-row').length)) === 0);
await mclick('#nxRcpt'); await page.waitForTimeout(1000); const rr = await rcpt();
at(1, 'without approval the last-sale receipt still opens from the sale screen (marked copy)', rr && rr.copy && /نسخة معاد طباعتها/.test(rr.txt), rr && rr.txt.slice(0, 120)); await shotN('a2-lastreceipt');
await page.keyboard.press('Escape'); await page.waitForTimeout(500); await clickAway();
await mclick('#nxInvBtn'); await askDlg(); await typeApprover('منى'); const e2 = await saErr(); at(1, 'approver = the cashier is refused here too', /غير الكاشير/.test(e2), e2);
await typeApprover('د. سعاد'); await page.waitForTimeout(1500); const rows2b = await invRows();
at(1, 'after approval the invoices list shows (rows with totals) and the log has the «قائمة الفواتير» open line', rows2b.length >= 2 && (await stNow()) === 'invoices/' && (await openLines()).includes('قائمة الفواتير'), JSON.stringify([rows2b.length, await stNow(), await openLines()])); await shotN('a2-open');
await backSale(); await page.waitForTimeout(600); await mclick('#nxInvBtn'); const d2b = await askDlg();
at(1, 'back on the sale screen the list is locked again', !!d2b && /اعتماد/.test(d2b)); await page.keyboard.press('Escape'); await page.waitForTimeout(500);

// ---------- A1 staff sales behind approval, nothing drawn before
await goTab('الوردية'); const stBtn = page.locator('.nx-list [data-tool-go=novaStaffStatsCard]').first(); await stBtn.click(); const d1 = await askDlg();
const card0 = await page.evaluate(() => { const e = document.getElementById('novaStaffStatsCard'); return e ? e.textContent.replace(/\s+/g, ' ') : ''; }); const all0 = await allTxt();
at(0, 'staff-sales door asks for approval; the staff card is not drawn at all (no card text, no amounts)', d1 && /الحضور ومبيعات الموظفين/.test(d1) && !/\d[\d,]*\.\d\d/.test(card0) && !/مبيعات.{0,12}\d|مرتجعات.{0,12}\d|خصومات.{0,12}\d/.test(all0.replace(/اعتماد.*/, '')), JSON.stringify([d1 && d1.slice(0, 70), card0.slice(0, 80), (await stNow())])); await shotN('a1-ask');
await page.keyboard.press('Escape'); await page.waitForTimeout(700);
const all1 = await allTxt(); at(0, 'cancel: shift page, no per-employee sales / returns / discounts anywhere', (await stNow()) === 'reports/shift' && !/مرتجعات \d|خصومات \d/.test(all1) && !(await page.evaluate(() => document.getElementById('novaStaffStatsCard') && /\d[\d,]*\.\d\d/.test(document.getElementById('novaStaffStatsCard').textContent))), await stNow());
await stBtn.click(); await askDlg(); await typeApprover('د. سعاد'); await page.waitForTimeout(1500); const cardT = await domTxt('#novaStaffStatsCard'); const nowV = await stNow();
at(0, 'after approval the staff figures show (cashier منى with money amounts) and the log has the open line', /منى/.test(cardT || '') && /\d[\d,]*\.\d\d/.test(cardT || '') && (await openLines()).includes('الحضور ومبيعات الموظفين'), JSON.stringify([nowV, (cardT || '').slice(0, 160), await openLines()])); await shotN('a1-open');
await page.evaluate(() => window.novaSwitchPage('sale')); await page.waitForTimeout(800);

// ---------- A4 stock + purchases behind approval
await goTab('المخزون'); const d4 = await sdlg(); const stk = await page.evaluate(() => document.querySelector('#novaPageView') ? document.querySelector('#novaPageView').offsetParent !== null && document.querySelector('#novaPageView').innerText.replace(/\s+/g, ' ') : '');
at(3, 'stock door asks for approval; the stock page is not drawn (still the sale screen, no stock numbers)', d4 && /المخزون/.test(d4) && (await stNow()) === 'sale/' && !/رصيد معروف|4,\d\d\d|قيمة المخزون|تكلفة/.test(await allTxt()), JSON.stringify([d4 && d4.slice(0, 50), await stNow()])); await shotN('a4-ask');
await page.keyboard.press('Escape'); await page.waitForTimeout(600);
await page.reload(); await readyAny(); await page.waitForTimeout(2500); await page.evaluate(() => window.novaSwitchPage('products')); await page.waitForTimeout(1500); const d4b = await sdlg();
at(3, 'going to the stock page by any other way (shortcut / script) is sent back to the sale screen and asked, nothing visible', d4b && /اعتماد/.test(d4b) && (await stNow()).startsWith('sale') && !/رصيد معروف|قيمة المخزون/.test(await allTxt()), JSON.stringify([d4b && d4b.slice(0, 50), await stNow()])); await page.keyboard.press('Escape'); await page.waitForTimeout(600);
await page.getByText('الطلبيات', { exact: true }).first().click(); const d4c = await askDlg(); const fr = await page.evaluate(() => !!document.getElementById('novaPurFrame'));
at(3, 'purchases door asks for approval and the purchases page is not even loaded', d4c && /الطلبيات/.test(d4c) && !fr, JSON.stringify([d4c && d4c.slice(0, 50), fr])); await page.keyboard.press('Escape'); await page.waitForTimeout(500);
await goTab('المخزون'); await askDlg(); await typeApprover('د. سعاد'); await page.waitForTimeout(2000); const stk2 = await page.evaluate(() => document.getElementById('novaPageView').innerText.replace(/\s+/g, ' '));
at(3, 'after approval the stock page shows its numbers and the log has the «المخزون» open line', (await stNow()) === 'products/' && /رصيد|الكل/.test(stk2) && (await openLines()).includes('المخزون'), JSON.stringify([await stNow(), stk2.slice(0, 120), await openLines()])); await shotN('a4-open');
await page.evaluate(() => window.novaSwitchPage('sale')); await page.waitForTimeout(800);
await page.getByText('الطلبيات', { exact: true }).first().click(); await askDlg(); await typeApprover('د. سعاد'); await page.waitForTimeout(2500); const fr2 = await page.evaluate(() => !!document.getElementById('novaPurFrame'));
at(3, 'after approval purchases opens and the log has the «الطلبيات» open line', fr2 && (await openLines()).includes('الطلبيات'), JSON.stringify([fr2, await openLines()]));
await page.evaluate(() => { try { window.novaPurShell.close(); } catch (e) {} window.novaSwitchPage('sale'); }); await page.waitForTimeout(900); await clickAway();

// ---------- A5 undo window + undo from the activity log
await fresh(); await sale(); await page.waitForTimeout(500); await closeCard();
await mclick('#nxInvBtn'); await askDlg(); await typeApprover('د. سعاد'); await page.waitForTimeout(1500);
await page.locator('tr.nova-invoice-row').first().getByRole('button', { name: 'مرتجع' }).click(); await page.waitForTimeout(800); await mclick('#novaRetAll'); await page.waitForTimeout(300);
await page.locator('#novaRetReason').click(); await page.keyboard.type('رجوع العميل', { delay: 50 }); await mclick('#novaRetOk'); await page.waitForTimeout(1200);
await page.waitForTimeout(11000); const still = await page.locator('[data-ret-undo]').count();
at(4, 'return: the «تراجع» toast is still there 12 s later', still === 1, still);
const amt5 = (await logs()).find(x => x.kind === 'return'); await mclick('[data-ret-undo]'); await page.waitForTimeout(900); LG = await logs(); const u5 = LG.find(x => x.kind === 'undo' && /مرتجع/.test(x.ref));
at(4, 'undo after 12 s works: the opposite line carries the amount and the original return line stays', u5 && +u5.amount === +amt5.amount && LG.some(x => x.kind === 'return'), JSON.stringify([amt5 && amt5.amount, u5 && u5.amount]));
if (await page.locator('#novaRetCancel').isVisible().catch(() => false)) { await page.locator('#novaRetCancel').click(); await page.waitForTimeout(500); }
await page.locator('tr.nova-invoice-row').first().getByRole('button', { name: 'مرتجع' }).click(); await page.waitForTimeout(800); await mclick('#novaRetAll'); await page.waitForTimeout(300);
await page.locator('#novaRetReason').click(); await page.keyboard.type('رجوع تاني', { delay: 50 }); await mclick('#novaRetOk'); await page.waitForTimeout(1200);
await page.evaluate(() => { const t = document.getElementById('novaRetToast'); if (t) t.remove(); }); if (await page.locator('#novaRetCancel').isVisible().catch(() => false)) { await page.locator('#novaRetCancel').click(); await page.waitForTimeout(500); }
const nU = (await logs()).filter(x => x.kind === 'undo').length; await page.locator('#nxActLogBtn').click(); await page.waitForTimeout(800); const bar = await page.evaluate(() => { const e = document.querySelector('#nxActLog .nx-al-undo'); return e ? e.innerText.replace(/\s+/g, ' ') : null; }); await shotN('a5-log');
at(4, 'toast gone: the activity log still offers «تراجع» for the last return of this shift', bar && /مرتجع/.test(bar), bar);
await page.locator('#nxActLog [data-al-undo]').click(); await page.waitForTimeout(1000); LG = await logs();
at(4, 'undo from the log restores it and writes the opposite line with the amount', LG.filter(x => x.kind === 'undo').length === nU + 1 && LG[0].kind === 'undo' && +LG[0].amount > 0, JSON.stringify(LG.slice(0, 2).map(x => [x.kind, x.ref, x.amount])));
await page.keyboard.press('Escape'); await page.waitForTimeout(400); await backSale(); await fresh();
await add('بنادول'); await add('سيتال'); await page.waitForTimeout(600); await mclick('#holdCurrentInvoice'); await page.waitForTimeout(900); await mclick('#btnHeldInvoices'); await page.waitForTimeout(700);
await mclick('[data-held-delete]'); await page.waitForTimeout(700); await page.waitForTimeout(11000); const tb = await page.locator('#toastContainer .toast-undo, #btnUndoToast').count();
at(4, 'held delete: the «تراجع» toast is still there 12 s later', tb >= 1, tb);
const nH = (await logs()).filter(x => x.kind === 'undo').length; await page.locator('#btnUndoToast').click(); await page.waitForTimeout(800); LG = await logs();
at(4, 'held undo after 12 s restores it and logs the opposite line with the amount', LG.filter(x => x.kind === 'undo').length === nH + 1 && /المعلقة/.test(LG[0].ref) && +LG[0].amount > 0, JSON.stringify(LG[0]));
if (!(await page.locator('[data-held-delete]').first().isVisible().catch(() => false))) { await mclick('#btnHeldInvoices'); await page.waitForTimeout(700); }
await mclick('[data-held-delete]'); await page.waitForTimeout(700); await page.evaluate(() => { document.querySelectorAll('#toastContainer .toast').forEach(t => t.remove()); }); 
await page.keyboard.press('Escape'); await mclick('#nxInvBtn'); await askDlg(); await typeApprover('د. سعاد'); await page.waitForTimeout(1500); await page.locator('#nxActLogBtn').click(); await page.waitForTimeout(800);
const bar2 = await page.evaluate(() => { const e = document.querySelector('#nxActLog .nx-al-undo'); return e ? e.innerText.replace(/\s+/g, ' ') : null; }); const nH2 = (await logs()).filter(x => x.kind === 'undo').length;
at(4, 'after the toast is gone the log offers «تراجع» for the deleted held invoice', bar2 && /معلّقة/.test(bar2), bar2);
await page.locator('#nxActLog [data-al-undo]').click(); await page.waitForTimeout(1000); LG = await logs(); const heldBack = await page.evaluate(() => JSON.parse(localStorage.getItem('nova-rx-held-invoices-v1') || '[]').length);
at(4, 'held undo from the log brings it back and writes the opposite line', heldBack === 1 && LG.filter(x => x.kind === 'undo').length === nH2 + 1, JSON.stringify([heldBack, LG[0] && LG[0].ref]));
await page.keyboard.press('Escape'); await page.waitForTimeout(400); await backSale();

// ---------- A6b must-not-break
await page.evaluate(() => { localStorage.setItem('nova-rx-held-invoices-v1', '[]'); }); await page.evaluate(() => window.novaSwitchPage('sale')); await page.waitForTimeout(1000); await fresh();
const gAfter = await geoC();
at(5, 'confirm button never moves (empty vs now)', gEmpty && gAfter && gEmpty.every((v, i) => Math.abs(v - gAfter[i]) <= 1.5), JSON.stringify([gEmpty, gAfter]));
at(5, 'no discount-reason field anywhere', !(await page.evaluate(() => /سبب الخصم/.test(document.body.innerText))));
at(5, 'sale screen still shows no expected cash / shift totals', !/المتوقع|إجمالي الوردية/.test(await page.evaluate(() => document.querySelector('.pos-root').innerText)));

// ---------- summary
const pts = A9.map(a => a.length > 0 && a.every(Boolean)); const passed = pts.filter(Boolean).length; const base = errors.length === 0; if (!base) console.log('PAGE ERRORS', errors.slice(0, 3));
console.log('RUBRIC (own, not independent): an attack passes only when ALL its asserts hold; 6 items + a clean console.');
console.log(`صاحب الصيدلية R33 (شاشة البيع) at ${W}x${H}: attacks ${passed}/6 [${pts.map(Number).join(',')}] counts [${A9.map(a => a.length).join(',')}] console ${base ? 'clean' : 'ERRORS'}`);
await browser.close(); if (passed < 6 || !base) { console.log('OWNER R33 FAILED'); process.exit(1); } console.log(`OWNER R33 all attacks pass at ${W}x${H}`);
