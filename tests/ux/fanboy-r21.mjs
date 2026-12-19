// SUPERSEDED IN PART (R22): address field is now beside the pay column (not over the delivery button); hold/held buttons are drawn disabled at zero (not hidden); qty-1 price is shown.
// FANBOY-R21 (Nova 12th verdict, hat = الكاشير المستعجل 7/10, sale screen, ALL defects in one round): real mouse + keyboard at FB_W x FB_H (1366 and 1920 are the acceptance sizes).
// Attack 1: ZERO movement of confirm / delivery / receipt / remaining row while the discount (percent, amount, reason) and the other pay methods open, apply and close; no clipping or overlap; a typed cash amount is never overwritten.
// Attack 2: new customer in one form (name shows, Enter saves, focus back on the search), delivery needs an address (confirm says why), «آجل» in one press, hold in one press + restore in two, sale numbers only at confirmation in order, receipt closes with Enter and the next sale needs no mouse.
// Attack 3: search (English / Arabic, cheapest exact match first, barcode prefix), delete × inside the quantity group, bigger quieter-but-readable texts, calm supplier button, F9 hint.
// RUBRIC: an attack passes only when ALL its asserts hold = 3 points; baseline (no page errors) = 1 point; 10 max; >= 9 needed. The rubric is the assistant's own, not an independent review.
// Run: python3 -m http.server 8765 &  NOVA_URL=http://127.0.0.1:8765/ FB_W=1920 FB_H=960 SHOTS=preview-shots/r20 node tests/ux/fanboy-r20.mjs

import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
const BASE = (process.env.NOVA_URL || process.env.NOVA_UX_URL || 'http://127.0.0.1:8765/').replace(/\/?$/, '/');
const snap = JSON.parse(readFileSync(new URL('../../data/emergency-stock.json', import.meta.url), 'utf8'));
snap.items.push({ code: '9900021', namear: 'كونكور تجريبي 5 30 حبة', price: 10, units: 200 }, { code: '9900022', namear: 'كونكور تجريبي 10 30 حبة', price: 20, units: 200 }, { code: '9900011', namear: 'صنف حجم تجريبي 100 مل', price: 10, units: 200 }, { code: '9900012', namear: 'صنف حجم تجريبي 200 مل', price: 20, units: 200 }, { code: '9900013', namear: 'صنف وزن تجريبي 5 جم', price: 10, units: 200 }, { code: '9900014', namear: 'صنف وزن تجريبي 10 جم', price: 20, units: 200 }, { code: '9900015', namear: 'صنف تركيز تجريبي 250 مجم', price: 10, units: 200 }, { code: '9900016', namear: 'صنف تركيز تجريبي 500 مجم', price: 20, units: 200 }, { code: '9900001', namear: 'بانادول اكسترا 24 قرص', price: 54, units: 200 }, { code: '9900002', namear: 'فيتامين سي 1000 فوار', price: 55, units: 200 }, { code: '9900003', namear: 'صنف اختبار تسعة واربعين', price: 49, units: 200 });
snap.items.push({ code: '6223001234567', namear: 'شامبو تجريبي 200 مل', price: 55, units: 50 }, { code: '6223009999990', namear: 'صابون تجريبي', price: 20, units: 50 });
const W = +(process.env.FB_W || 1920), H = +(process.env.FB_H || 1080), SHOTS = process.env.SHOTS || '';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: W, height: H }, locale: 'ar-EG', serviceWorkers: 'block' });
await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(BASE).origin }).catch(() => {});
await ctx.route('**/*', r => { const u = r.request().url(); return u.startsWith(new URL(BASE).origin) || u.startsWith('data:') || u.startsWith('blob:') ? r.continue() : r.abort(); });
const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(String(e.message || e)));
await page.route('**/emergency/stock.json', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(snap) }));
await page.addInitScript(() => { try { if (!sessionStorage.getItem('s')) { localStorage.clear(); sessionStorage.setItem('s', '1'); } localStorage.setItem('nova-rx-language', 'ar'); localStorage.setItem('nova-ux1212', 'on'); localStorage.setItem('nova-fullscreen', 'off'); } catch {} window.print = () => {}; window.NOVA_STOCK_PROBE = true; });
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
await page.mouse.click(5, 300); await page.waitForTimeout(500);

// ================= ATTACK 1: discount + other methods never move anything
await add('بنادول'); await page.waitForTimeout(900); await typeCash('8'); await page.mouse.move(5, 650); await page.waitForTimeout(300);
await add('بنادول'); await page.waitForTimeout(900); await page.mouse.move(5, 650); await page.waitForTimeout(300);
const Z = await page.evaluate(() => { const b = document.getElementById('nxSaleBar'); return b.getBoundingClientRect().width / b.offsetWidth; }); const T1 = await totalNow(), Y0 = await Y(); await shot('r21-a1-before');
await mclick('#nxDiscBtn'); await page.waitForTimeout(450);
const Y1 = await Y(), col = await R('#nxSaleBar');
const DO = { seg: await R('.nx-seg'), inp: await R('#uxDiscOne'), why: await R('#nxDiscWhy'), row: await R('#discountControls'), kinds: await page.evaluate(() => [...document.querySelectorAll('.nx-seg button')].map(b => b.textContent.trim())) };
await shot('r21-a1-discount-open');
await mclick('.nx-seg button[data-k=p]'); await page.waitForTimeout(150); await page.keyboard.type('10', { delay: 40 }); await page.waitForTimeout(300);
await page.keyboard.press('Enter'); await page.waitForTimeout(250); const act1 = await active();
await page.keyboard.type('زبون دائم', { delay: 20 }); await page.waitForTimeout(150); await shot('r21-a1-discount-reason');
await page.keyboard.press('Enter'); await page.waitForTimeout(500); const act2 = await active();
const Y2 = await Y(), T2 = await totalNow(), btnTxt = await page.evaluate(() => document.getElementById('nxDiscBtn').textContent.replace(/\s+/g, ' ').trim()), cashV = await page.locator('#nxP_cash').inputValue(), rem2 = await remTxt();
await shot('r21-a1-discount-applied');
console.log('Y base   ', fmtY(Y0)); console.log('Y open   ', fmtY(Y1)); console.log('Y applied', fmtY(Y2)); console.log('total ' + T1 + ' -> ' + T2 + ' | button «' + btnTxt + '» | cash «' + cashV + '» | ' + rem2);
atk(0, 'discount: opening it and applying it keep confirm / delivery / receipt / remaining row within 2px (base -> open -> applied)', dmax(Y0, Y1) <= 2 && dmax(Y0, Y2) <= 2, 'open ' + dmax(Y0, Y1) + 'px, applied ' + dmax(Y0, Y2) + 'px');
atk(0, 'discount UI: no clipping or overlap (kind switch + number field + reason line all inside the pay column), kind chosen BEFORE the number («مبلغ» / «نسبة %»), reason is ONE line (<= 52px)', inside(DO.seg, col) && inside(DO.inp, col) && inside(DO.why, col) && noOverlap(DO.seg, DO.inp) && DO.kinds.join('|') === 'مبلغ|نسبة %' && DO.why.h <= 52 * Z, JSON.stringify({ kinds: DO.kinds, whyH: DO.why && DO.why.h }));
atk(0, 'discount keys: Enter on the number goes to the reason (auto), Enter on the reason applies and focus returns to the search; 10% is really taken off and shown on the «خصم» button', act1 === 'nxDiscWhy' && act2 === 'mainSearchInput' && Math.abs(T2 - Math.round(T1 * 90) / 100) < 0.011 && /\d/.test(btnTxt), JSON.stringify({ act1, act2, T1, T2, btnTxt }));
atk(0, 'manual cash stays: «8» typed by hand is still «8» after another item and a discount, and the remaining row shows the true difference', cashV === '8' && rem2.includes((Math.round((T2 - 8) * 100) / 100).toFixed(2)), JSON.stringify({ cashV, rem2, T2 }));
await mclick('#nxPayMore'); await page.waitForTimeout(450); const Y3 = await Y(); await shot('r21-a1-more-open');
const PO = await page.evaluate(() => { const rows = [...document.querySelectorAll('#nxPayPop>.nx-pp-row')].filter(r => r.getClientRects().length).map(r => { const l = r.querySelector('label'), i = r.querySelector('input:not([hidden]),#nxPayCust'), lb = l.getBoundingClientRect(), ib = i ? i.getBoundingClientRect() : null; return { t: l.textContent.trim(), clip: l.scrollWidth > l.clientWidth + 1, overlap: !!ib && lb.left < ib.right - 1 && lb.right > ib.left + 1 }; }); const p = document.getElementById('nxPayPop').getBoundingClientRect(); return { rows, pop: { l: p.left, r: p.right } }; });
await page.locator('#nxP_card').fill('5'); await page.waitForTimeout(350); const Y4 = await Y(), rem4 = await remTxt();
await page.keyboard.press('Enter'); await page.waitForTimeout(350); const Y5 = await Y(), act5 = await active(), moreTxt = await page.locator('#nxPayMore').textContent();
console.log('Y more open', fmtY(Y3)); console.log('Y card typed', fmtY(Y4), rem4); console.log('Y closed', fmtY(Y5), moreTxt, act5);
atk(0, 'other methods: opening them, typing a card amount and closing keep everything within 2px; the panel stays inside the pay column', dmax(Y0, Y3) <= 2 && dmax(Y0, Y4) <= 2 && dmax(Y0, Y5) <= 2 && PO.pop.l >= col.l - 1 && PO.pop.r <= col.r + 1, 'open ' + dmax(Y0, Y3) + 'px, typed ' + dmax(Y0, Y4) + 'px, closed ' + dmax(Y0, Y5) + 'px');
atk(0, 'other methods: full names (card / credit / cash wallet / InstaPay), no clipped label, no label over its amount box, Enter closes and returns to the search, the amount stays summarised on the button', PO.rows.length === 4 && PO.rows.every(r => !r.clip && !r.overlap) && PO.rows.map(r => r.t).join('|').includes('محفظة كاش') && act5 === 'mainSearchInput' && /بطاقة 5\.00/.test(moreTxt), JSON.stringify({ rows: PO.rows, act5, moreTxt }));
await page.locator('#nxPayMore').click(); await page.locator('#nxP_card').fill(''); await page.keyboard.press('Enter'); await page.waitForTimeout(300);

// ================= ATTACK 2: customer, credit, delivery, hold, numbers, receipt
await clearCart(); await page.waitForTimeout(400); await page.mouse.click(5, 300);
await add('بنادول'); await page.waitForTimeout(900); await page.mouse.move(5, 650); await page.waitForTimeout(300);
const YA = await Y();
await mclick('#btnAddLoyalty'); await page.waitForTimeout(400); await page.keyboard.type('01098765432', { delay: 15 }); await page.waitForTimeout(400); await page.keyboard.press('Enter'); await page.waitForTimeout(500);
const qr = await page.evaluate(() => !!document.getElementById('novaQuickReg')), qrAct = await active();
await page.keyboard.type('منى السيد', { delay: 15 }); await shot('r21-a2-register'); await page.keyboard.press('Enter'); await page.waitForTimeout(700);
const CU = await page.evaluate(() => ({ card: document.getElementById('custCardName').textContent.trim(), att: window.novaAttachedCustomer && window.novaAttachedCustomer.name, line: (document.getElementById('nxCustLine') || {}).textContent || '', act: document.activeElement.id }));
console.log('CUSTOMER', JSON.stringify(CU), 'form opened with name focused:', qr, qrAct);
atk(1, 'new customer: 1 press + phone + Enter + name + Enter = attached with the TYPED name (card, invoice line, record), focus back on the search', qr && qrAct === 'novaQrName' && CU.card === 'منى السيد' && CU.att === 'منى السيد' && CU.line.includes('منى السيد') && CU.act === 'mainSearchInput', JSON.stringify(CU));
await mclick('#nxDlv'); await page.waitForTimeout(500);
const D1 = await page.evaluate(() => { const k = document.getElementById('nxDlv').getBoundingClientRect(), a = document.getElementById('nxDlvAddr'), ab = a && a.getClientRects().length ? a.getBoundingClientRect() : null, c = document.getElementById('btnCheckout'); return { addr: ab ? { l: ab.left, t: ab.top, w: ab.width, h: ab.height } : null, k: { l: k.left, t: k.top, w: k.width, h: k.height }, dis: c.getAttribute('aria-disabled'), why: c.getAttribute('data-why') || '', act: document.activeElement.id }; });
const YD = await Y(); await shot('r21-a2-delivery-address');
const nS0 = await nSales(); await page.locator('#btnCheckout').click({ force: true }).catch(() => {}); await page.waitForTimeout(500); const nS1 = await nSales();
atk(1, 'delivery on a customer with no address: an address field opens EXACTLY over the delivery button (no movement, <= 2px), it has focus, confirm is blocked with the written reason and a press does not sell', !!D1.addr && Math.abs(D1.addr.l - D1.k.l) <= 2 && Math.abs(D1.addr.t - D1.k.t) <= 2 && Math.abs(D1.addr.w - D1.k.w) <= 2 && D1.act === 'nxDlvAddr' && D1.dis === 'true' && /عنوان/.test(D1.why) && dmax(YA, YD) <= 2 && nS1 === nS0, JSON.stringify({ D1, move: dmax(YA, YD), sold: nS1 - nS0 }));
await mclick('#nxDlv'); await page.waitForTimeout(300); await page.keyboard.type('شارع التحرير 5', { delay: 15 }); await page.keyboard.press('Enter'); await page.waitForTimeout(400);
await mclick('#nxPayMore'); await page.waitForTimeout(350); await mclick('#nxPayPop .nx-pp-row[data-k=credit] label'); await page.waitForTimeout(450);
const CR = await page.evaluate(() => ({ credit: document.getElementById('nxP_credit').value, cash: document.getElementById('nxP_cash').value, ph: document.getElementById('nxP_cash').placeholder, tot: parseFloat(document.getElementById('displayGrandTotal').textContent.replace(/[^0-9.]/g, '')), rem: document.getElementById('nxPayRem').textContent.replace(/\s+/g, ' ').trim(), dis: document.getElementById('btnCheckout').getAttribute('aria-disabled'), why: document.getElementById('btnCheckout').getAttribute('data-why'), addr: window.__nxDlvAddr }));
const YC = await Y(); await shot('r21-a2-credit');
console.log('CREDIT', JSON.stringify(CR), 'move', dmax(YA, YC));
atk(1, '«آجل»: ONE press on the credit row moves the whole amount from cash to credit (cash empties by itself, remaining 0.00), nothing moves (<= 2px), confirm opens now that the address is typed', Math.abs(+CR.credit - CR.tot) < 0.011 && CR.cash === '' && Number(CR.ph) === 0 && /0\.00/.test(CR.rem) && CR.dis !== 'true' && dmax(YA, YC) <= 2, JSON.stringify(CR));
await page.keyboard.press('Enter'); await page.waitForTimeout(300);
const nB = await nSales(); await page.locator('#btnCheckout').click(); await page.waitForFunction(n => window.novaSales.list().length > n, nB, { timeout: 8000 }); await page.waitForTimeout(500);
const JOB = await page.evaluate(() => { const o = JSON.parse(localStorage.getItem('nova.dlv.outbox') || '[]'), s = window.novaSales.list().slice().sort((a, b) => Date.parse(a.at) - Date.parse(b.at)).slice(-1)[0]; return { addr: o.map(j => j.address), cust: o.map(j => j.customer), pay: JSON.stringify(s.tenders || s.payment).slice(0, 120) }; });
console.log('DELIVERY JOB', JSON.stringify(JOB));
atk(1, 'credit + delivery sale with the typed address passes and the delivery job carries the typed address and the typed customer name', JOB.addr.includes('شارع التحرير 5') && JOB.cust.includes('منى السيد') && /credit|آجل/.test(JOB.pay), JSON.stringify(JOB));
// hold / restore / numbers
await page.mouse.click(5, 300); await page.waitForTimeout(400);
const N0 = await page.evaluate(() => document.getElementById('activeSaleNumber').textContent.trim());
await add('بنادول'); await page.waitForTimeout(800); await page.mouse.move(5, 650);
const HB = await R('#holdCurrentInvoice'); await mclick('#holdCurrentInvoice'); await page.waitForTimeout(700);
const H1 = await page.evaluate(() => { const b = document.getElementById('btnHeldInvoices'), r = b.getBoundingClientRect(); return { lines: window.novaCartLines().length, num: document.getElementById('activeSaleNumber').textContent.trim(), vis: !b.hidden && r.width > 0, w: r.width, h: r.height, cnt: document.getElementById('heldInvoiceCount').textContent, tmp: (JSON.parse(localStorage.getItem('nova-rx-held-invoices-v1') || '[]')[0] || {}) }; });
await shot('r21-a2-held-badge');
await add('بنادول'); await page.waitForTimeout(800); await pay(); const sA = (await lastNos(1))[0];
await mclick('#btnHeldInvoices'); await page.waitForTimeout(350); await shot('r21-a2-held-list'); await mclick('#heldInvoiceList [data-held-resume]'); await page.waitForTimeout(700);
const H2 = await page.evaluate(() => ({ lines: window.novaCartLines().length, num: document.getElementById('activeSaleNumber').textContent.trim(), cnt: document.getElementById('heldInvoiceCount').textContent }));
await pay(); const sB = (await lastNos(1))[0];
const seqN = s => +String(s).replace(/\D/g, '');
console.log('HOLD', JSON.stringify({ N0, HB: HB && [HB.w, HB.h], H1: { ...H1, tmp: H1.tmp.tmp }, sA, H2, sB }));
atk(1, 'hold: ONE visible press (button >= 44px) empties the invoice, a badge with the count shows, the parked invoice has a temporary label (not an S- number) and the open sale number is NOT consumed', HB && HB.h >= 44 && HB.w >= 44 && H1.lines === 0 && H1.vis && H1.cnt === '1' && /^معلّقة/.test(H1.tmp.tmp || '') && !H1.tmp.saleNumber && H1.num === N0, JSON.stringify({ HB: HB && [HB.w, HB.h], H1: { ...H1, tmp: H1.tmp.tmp }, N0 }));
atk(1, 'numbers: restore takes two presses (held button, then «استرجاع»); sale numbers are given at confirmation only and stay in order (' + N0 + ' then next)', H2.lines === 1 && H2.cnt === '0' && sA === N0 && seqN(sB) === seqN(sA) + 1 && H2.num === sB, JSON.stringify({ N0, sA, sB, H2 }));
// receipt
const RC = await page.evaluate(() => { const b = document.getElementById('nxRcpt'); return { dis: b.disabled, txt: b.textContent.replace(/\s+/g, ' ').trim() }; });
await mclick('#nxRcpt'); await page.waitForTimeout(700); const modalOn = await page.evaluate(() => document.getElementById('receiptModal').classList.contains('active'));
await page.keyboard.press('Enter'); await page.waitForTimeout(500);
const afterEnter = await page.evaluate(() => ({ on: document.getElementById('receiptModal').classList.contains('active'), act: document.activeElement.id }));
const nS2 = await nSales(); await page.keyboard.type('بنادول', { delay: 15 }); await page.waitForSelector('#suggestionsBox .suggestion-item', { state: 'visible' }); await page.keyboard.press('Enter'); await page.waitForTimeout(500); await page.keyboard.press('F9'); await page.waitForTimeout(500); await page.keyboard.press('Enter'); await page.waitForTimeout(1200);
const nS3 = await nSales(); const actEnd = await active();
console.log('RECEIPT', JSON.stringify({ RC, modalOn, afterEnter, sold: nS3 - nS2, actEnd }));
atk(1, 'receipt: the button names the last sale after the sale; Enter closes the receipt and the search has focus at once; the next sale (type, Enter, F9, Enter) needs no mouse', !RC.dis && RC.txt.includes(sB) && modalOn && !afterEnter.on && afterEnter.act === 'mainSearchInput' && nS3 - nS2 === 1, JSON.stringify({ RC, afterEnter, sold: nS3 - nS2 }));
await page.reload(); await readyAny(); await page.waitForTimeout(2500);
const RC2 = await page.evaluate(() => { const b = document.getElementById('nxRcpt'); return { dis: b.disabled, txt: b.textContent.replace(/\s+/g, ' ').trim(), last: window.novaSales.list().slice().sort((a, b) => Date.parse(a.at) - Date.parse(b.at) || String(a.number).localeCompare(String(b.number))).slice(-1)[0].number }; });
atk(1, 'after a reload with the shift still open the receipt button is NOT «ما فيش بيع» (it names the last sale of the shift)', !RC2.dis && RC2.txt.includes(RC2.last), JSON.stringify(RC2));

// ================= ATTACK 3: search, delete, readable texts
await page.mouse.click(5, 300); await page.waitForTimeout(400);
const SRCH = async q => { await openSearch(q); return page.evaluate(() => [...document.querySelectorAll('#suggestionsBox .suggestion-item')].map(e => ({ n: (e.querySelector('.sugg-primary') || e).textContent.replace(/\s+/g, ' ').trim(), p: parseFloat((e.querySelector('.sugg-price') || { textContent: '0' }).textContent.replace(/[^0-9.]/g, '')) }))); };
const sa = await SRCH('aspirin'); await shot('r21-a3-aspirin'); await page.keyboard.press('Escape'); await page.locator('#mainSearchInput').fill('');
const sb = await SRCH('622300'); await shot('r21-a3-barcode'); await page.keyboard.press('Escape'); await page.locator('#mainSearchInput').fill('');
const sc = await SRCH('بانادول'); await shot('r21-a3-panadol'); await page.keyboard.press('Escape'); await page.locator('#mainSearchInput').fill('');
const sd = await SRCH('panadol'); await page.keyboard.press('Escape'); await page.locator('#mainSearchInput').fill('');
const lowFirst = r => r.length > 1 && r[0].p === Math.min(...r.map(x => x.p));
console.log('SEARCH aspirin :', sa.slice(0, 3).map(x => x.n + ' ' + x.p).join(' ; ')); console.log('SEARCH 622300  :', sb.slice(0, 3).map(x => x.n + ' ' + x.p).join(' ; ')); console.log('SEARCH بانادول :', sc.slice(0, 3).map(x => x.n + ' ' + x.p).join(' ; ')); console.log('SEARCH panadol :', sd.slice(0, 3).map(x => x.n + ' ' + x.p).join(' ; '));
atk(2, 'search: first result (= Enter target) is the cheapest for aspirin (English), for بانادول and panadol; a barcode prefix (622300) returns its items, cheapest first', lowFirst(sa) && lowFirst(sc) && lowFirst(sd) && sb.length >= 2 && lowFirst(sb), JSON.stringify({ a: sa[0], c: sc[0], d: sd[0], bn: sb.length }));
await add('بنادول'); await page.waitForTimeout(800); await page.mouse.move(5, 650);
const DL = await page.evaluate(() => { const td = document.querySelector('#invoiceTableBody tr[data-id] td.col-qty'), x = td.querySelector('.btn-icon-del').getBoundingClientRect(), dec = td.querySelector('[data-act=dec]').getBoundingClientRect(), tb = td.getBoundingClientRect(), cs = getComputedStyle(td.querySelector('.btn-icon-del')), cd = getComputedStyle(td.querySelector('[data-act=dec]')); return { w: x.width, h: x.height, inCell: x.left >= tb.left - 1 && x.right <= tb.right + 1, dist: Math.abs((x.left + x.right) / 2 - (dec.left + dec.right) / 2), bg: cs.backgroundColor, bgDec: cd.backgroundColor, color: cs.color }; });
await shot('r21-a3-row'); const n0 = await lines(); await mclick('#invoiceTableBody .btn-icon-del'); await page.waitForTimeout(500); const n1 = await lines(); const tt = await toastTxt(); const undo = await page.evaluate(() => [...document.querySelectorAll('#toastContainer button,#toastContainer .toast')].some(e => /تراجع|Undo/.test(e.textContent)));
const rd = m => m.match(/[\d.]+/g).slice(0, 3).map(Number);
atk(2, 'delete ×: inside the quantity cell, >= 44px square, <= 400px from the − button (was ~780), red-tinted (different from the quantity buttons), ONE press removes the line and an undo is offered', DL.inCell && DL.w >= 44 && DL.h >= 44 && DL.dist <= 400 && rd(DL.bg)[0] > rd(DL.bg)[1] + 8 && DL.bg !== DL.bgDec && n0 === 1 && n1 === 0 && undo, JSON.stringify({ DL, n0, n1, undo }));
if (undo) { await page.evaluate(() => [...document.querySelectorAll('#toastContainer button')].find(e => /تراجع|Undo/.test(e.textContent)).click()); await page.waitForTimeout(400); }
await openSearch('بانادول'); await shot('r21-a3-readable');
const RB = await page.evaluate(() => { const it = document.querySelector('#suggestionsBox .suggestion-item'), sub = it.querySelector('.sugg-primary bdi') || it.querySelector('.sugg-sub'), b = it.querySelector('.su-btn'), cs = e => getComputedStyle(e), conf = getComputedStyle(document.getElementById('btnCheckout'), '::after'); return { subFs: sub ? parseFloat(cs(sub).fontSize) : 0, subCol: sub ? cs(sub).color : '', btnH: b ? b.getBoundingClientRect().height : 0, btnFs: b ? parseFloat(cs(b).fontSize) : 0, btnBd: b ? cs(b).borderTopColor : '', f9: conf.content, f9fs: parseFloat(conf.fontSize) }; });
const hits = await page.evaluate(() => [...document.querySelectorAll('#suggestionsBox .suggestion-item')].map(e => e.querySelector('.su-btn') ? e.querySelector('.su-btn').getBoundingClientRect().height : 0));
console.log('READABLE', JSON.stringify(RB)); await page.keyboard.press('Escape'); await page.locator('#mainSearchInput').fill('');
atk(2, 'texts: the English name / stock line is >= 13px and dark enough (contrast >= 4.5 on white), the supplier button is on EVERY row, >= 44px, with a lighter border than the old #c9d2dc, and a clear F9 chip sits on «تأكيد البيع»', RB.subFs >= 13 && contrast(RB.subCol, 'rgb(255, 255, 255)') >= 4.5 && hits.length >= 3 && hits.every(h => h >= 43.5) && luminance(RB.btnBd) > luminance('rgb(201, 210, 220)') && /F9/.test(RB.f9) && RB.f9fs >= 13, JSON.stringify(RB));
const VOID = await page.evaluate(() => ({ colB: Math.round(document.getElementById('nxSaleBar').getBoundingClientRect().bottom), ih: innerHeight }));
console.log('VOID below the columns (NOT changed in R21, needs Nova): columns end at y' + VOID.colB + ' of ' + VOID.ih);
await page.mouse.click(5, 650); await page.waitForTimeout(300);

// ---------------- scores
const base = !errors.length; if (!base) console.log('PAGE ERRORS', errors.slice(0, 3));
const pts = A.map(a => (a.length >= 3 && a.every(Boolean) ? 3 : 0)); const total = pts.reduce((a, b) => a + b, 0) + (base ? 1 : 0);
console.log(`\nRUBRIC: attack passed = 3 points (all its asserts hold, at least 3 per attack); baseline = 1; max 10; >= 9 needed.`);
console.log(`الكاشير المستعجل (شاشة البيع) at ${W}x${H}: ${total}/10  attacks [${pts.join(',')}] counts [${A.map(a => a.length).join(',')}] baseline ${base ? 1 : 0}`);
const pass = total >= 9 && A.every(a => a.length >= 3);
console.log(pass ? `URGENT-CASHIER >= 9/10 at ${W}x${H}` : 'BELOW 9 (or an attack has fewer than 3 asserts)');
await browser.close(); process.exit(pass ? 0 : 1);
