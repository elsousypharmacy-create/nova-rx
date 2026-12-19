// SUPERSEDED IN PART (R21): the supplier-button text size is now <= 14px (R21 item 9: bigger readable texts, same calm border); tests/ux/fanboy-r21.mjs covers the new sizes.
// FANBOY-R20 (Nova 11th verdict 8.5/10, hat = الفان بوي, sale screen, ALL remaining defects in one round): real mouse + keyboard at FB_W x FB_H (1366 and 1920 are the acceptance sizes).
// Attack 1: ZERO movement of the pay card, delivery, confirm and receipt between THREE states (empty / one item / paid more than the total), one reserved «المتبقي/الباقي» row, no «المدفوع» row, written x,y,w numbers, enabled choices on the empty invoice <= 12.
// Attack 2: content fills the width (small side gaps, no horizontal scroll), the pay column and the invoice card end together (also with 12 lines), the void sits around the content, ONE guidance line, disabled things look disabled (grey), unit price only when the quantity is not 1.
// Attack 3: search order (typed name first, variants together, price ascending inside a group), «more results below» line, calmer supplier button (>= 44px), «المزيد» menu + toolbar (one-line names, two different hold/held icons, readable disabled WhatsApp).
// RUBRIC: an attack passes only when ALL its asserts hold = 3 points; baseline (no page errors) = 1 point; 10 max; >= 9 needed. The rubric is the assistant's own, not an independent review.
// Run: python3 -m http.server 8765 &  NOVA_URL=http://127.0.0.1:8765/ FB_W=1920 FB_H=960 SHOTS=preview-shots/r20 node tests/ux/fanboy-r20.mjs

import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
const BASE = (process.env.NOVA_URL || process.env.NOVA_UX_URL || 'http://127.0.0.1:8765/').replace(/\/?$/, '/');
const snap = JSON.parse(readFileSync(new URL('../../data/emergency-stock.json', import.meta.url), 'utf8'));
snap.items.push({ code: '9900021', namear: 'كونكور تجريبي 5 30 حبة', price: 10, units: 200 }, { code: '9900022', namear: 'كونكور تجريبي 10 30 حبة', price: 20, units: 200 }, { code: '9900011', namear: 'صنف حجم تجريبي 100 مل', price: 10, units: 200 }, { code: '9900012', namear: 'صنف حجم تجريبي 200 مل', price: 20, units: 200 }, { code: '9900013', namear: 'صنف وزن تجريبي 5 جم', price: 10, units: 200 }, { code: '9900014', namear: 'صنف وزن تجريبي 10 جم', price: 20, units: 200 }, { code: '9900015', namear: 'صنف تركيز تجريبي 250 مجم', price: 10, units: 200 }, { code: '9900016', namear: 'صنف تركيز تجريبي 500 مجم', price: 20, units: 200 }, { code: '9900001', namear: 'بانادول اكسترا 24 قرص', price: 54, units: 200 }, { code: '9900002', namear: 'فيتامين سي 1000 فوار', price: 55, units: 200 }, { code: '9900003', namear: 'صنف اختبار تسعة واربعين', price: 49, units: 200 });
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


const R = sel => page.evaluate(sel => { const e = document.querySelector(sel); if (!e) return null; const b = e.getBoundingClientRect(); return b.width > 0 ? { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height } : null; }, sel);
const SEL = { 'tab البيع': '.nova-nav>.nova-tab:nth-child(1)', 'tab الوردية': '.nova-nav>.nova-tab:nth-child(2)', 'tab المخزون': '.nova-nav>.nova-tab:nth-child(3)', 'واتساب': '#novaWaBtn', 'إعدادات': '.nova-tab-gear', 'بحث': '#mainSearchInput', 'chip دواء': '#searchModeTag', 'عميل نقدي': '#btnAddLoyalty', 'الفواتير': '#nxInvBtn', 'طباعة الاستعمال': '#btnSaleLabels', 'المزيد': '#btnSaleMore', 'الإجمالي': '.totals-breakdown>.grand-total', 'خصم': '#discountControls', 'نقدي/طرق': '.nx-pp-list', 'المتبقي/الباقي': '#nxPayRem', 'توصيل': '#nxDlv', 'تأكيد البيع': '#btnCheckout', 'إيصال': '#nxRcpt' };
const measure = () => page.evaluate(SEL => Object.fromEntries(Object.entries(SEL).map(([k, s]) => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return [k, null]; const b = e.getBoundingClientRect(); return [k, { x: Math.round(b.left), y: Math.round(b.top), w: Math.round(b.width), h: Math.round(b.height) }]; })), SEL);
const choices = () => page.evaluate(() => { const ok = e => { if (!e.getClientRects().length) return false; if (e.closest('[inert]')) return false; const c = getComputedStyle(e); if (c.visibility === 'hidden' || c.display === 'none' || +c.opacity === 0) return false; if (e.disabled || e.getAttribute('aria-disabled') === 'true') return false; const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && b.bottom > 0 && b.top < innerHeight && b.right > 0 && b.left < innerWidth; }; const all = [...document.querySelectorAll('button,a[href],input:not([type=hidden]),select,textarea,[role=button]')].filter(ok); return { total: all.length, ids: all.map(e => e.id || e.className.toString().slice(0, 18)) }; });
const colorOf = (sel, pseudo) => page.evaluate(([s, p]) => { const e = document.querySelector(s); if (!e) return null; const c = getComputedStyle(e, p || null); return { color: c.color, bg: c.backgroundColor, border: c.borderTopColor, size: parseFloat(c.fontSize), op: +c.opacity }; }, [sel, pseudo || '']);
const grey = c => { const m = c && c.match(/[\d.]+/g); if (!m) return false; const [r, g, b] = m.slice(0, 3).map(Number); return Math.max(r, g, b) - Math.min(r, g, b) <= 28; };
const alpha0 = c => /rgba\(.*,\s*0\)$/.test(c) || c === 'transparent';
const clearCart = async () => { await mclick('#btnSaleMore'); await page.waitForTimeout(300); await mclick('.nova-clear-invoice'); await page.waitForTimeout(500); const ok = page.getByRole('button', { name: 'امسح الفاتورة' }).last(); if (await ok.isVisible().catch(() => false)) { const bb = await ok.boundingBox(); await page.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); } await page.waitForTimeout(600); await page.mouse.click(5, 650); await page.waitForTimeout(300); return await lines(); };
const typeCash = async v => { for (let t = 0; t < 4; t++) { await page.locator('#nxP_cash').click(); await page.waitForTimeout(150); await page.keyboard.press('Control+A'); await page.keyboard.type(v, { delay: 30 }); await page.waitForTimeout(450); if ((await page.locator('#nxP_cash').inputValue()) === v) break; } await page.mouse.move(5, 650); await page.waitForTimeout(300); };
await page.mouse.click(5, 300); await page.waitForTimeout(500);

// ================= ATTACK 1: three states, zero movement
const E = await measure(); const CE = await choices();
const empRem = await page.evaluate(() => ({ txt: document.getElementById('nxPayRem').textContent.replace(/\s+/g, ' ').trim(), rows: document.querySelectorAll('#nxPayRem .nx-ps').length, q: !!document.querySelector('#nxPayRem .nx-ps-q') }));
await shot('r20-empty');
await add('بنادول'); await page.waitForTimeout(900); await page.mouse.move(5, 650); await page.waitForTimeout(400);
const I = await measure(); const CI = await choices();
const itemRem = await page.evaluate(() => ({ txt: document.getElementById('nxPayRem').textContent.replace(/\s+/g, ' ').trim(), rows: document.querySelectorAll('#nxPayRem .nx-ps').length }));
await shot('r20-item');
await typeCash('500');
const O = await measure();
const overRem = await page.evaluate(() => ({ txt: document.getElementById('nxPayRem').textContent.replace(/\s+/g, ' ').trim(), rows: document.querySelectorAll('#nxPayRem .nx-ps').length, c: !!document.querySelector('#nxPayRem .nx-ps-c') }));
await shot('r20-overpaid');
const keys = Object.keys(SEL); const d3 = keys.map(k => { const a = E[k], b = I[k], c = O[k]; if (!a || !b || !c) return [k, 'MISSING']; const f = (p, q) => Math.max(Math.abs(p.x - q.x), Math.abs(p.y - q.y), Math.abs(p.w - q.w), Math.abs(p.h - q.h)); return [k, Math.max(f(a, b), f(a, c))]; });
console.log(`MEASURE (x,y,w,h screen px) at ${W}x${H}: empty | one item | paid more than the total`);
for (const k of ['تأكيد البيع', 'توصيل', 'إيصال', 'المتبقي/الباقي', 'tab البيع', 'بحث', 'عميل نقدي']) { const f = z => z[k] ? `${z[k].x},${z[k].y} w${z[k].w} h${z[k].h}` : '-'; console.log(`  ${k}: ${f(E)} | ${f(I)} | ${f(O)}`); }
atk(0, 'confirm, delivery and receipt keep the same y (diff <= 2px) in the three states: empty, one item, paid more than the total', ['تأكيد البيع', 'توصيل', 'إيصال'].every(k => E[k] && I[k] && O[k] && Math.abs(E[k].y - I[k].y) <= 2 && Math.abs(E[k].y - O[k].y) <= 2), JSON.stringify(['تأكيد البيع', 'توصيل', 'إيصال'].map(k => [k, E[k] && E[k].y, I[k] && I[k].y, O[k] && O[k].y])));
atk(0, 'all 18 measured elements keep x, y, width and height (<= 2px) across the three states', d3.every(x => x[1] !== 'MISSING' && x[1] <= 2), JSON.stringify(d3.filter(x => x[1] === 'MISSING' || x[1] > 2)));
atk(0, 'ONE reserved row: «المتبقي» quiet 0.00 when empty, red «المتبقي» with an item, green «الباقي للعميل» when overpaid — and no «المدفوع» row in any state', empRem.rows === 1 && empRem.q && /المتبقي/.test(empRem.txt) && itemRem.rows === 1 && /المتبقي/.test(itemRem.txt) && overRem.rows === 1 && overRem.c && /الباقي للعميل/.test(overRem.txt) && ![empRem.txt, itemRem.txt, overRem.txt].some(t => /المدفوع/.test(t)), JSON.stringify([empRem, itemRem, overRem]));
atk(0, 'enabled visible choices on the empty invoice <= 12 (7 nav + 5 sale; nothing hidden to get there)', CE.total <= 12, `empty ${CE.total} (${CE.ids.join(' ')}) | item ${CI.total}`);

// ================= ATTACK 2: width, ends together, void around, one hint, disabled look, unit price
await shot('r20-item-line1');
const unit1 = await colorOf('#invoiceTableBody td.col-price'); const tot1 = await colorOf('#invoiceTableBody td.col-total');
await page.locator('#nxP_cash').fill(''); await page.locator('#invoiceTableBody .qty-btn[data-act=inc]').first().click(); await page.waitForTimeout(500); await page.mouse.move(5, 650);
const unit2 = await colorOf('#invoiceTableBody td.col-price'); await shot('r20-item-qty2');
const left = await clearCart(); await page.mouse.click(5, 300); await page.waitForTimeout(500);
const geoE = await page.evaluate(() => { const w = document.querySelector('.main-workspace').getBoundingClientRect(), p = document.getElementById('nxSaleBar').getBoundingClientRect(), c = document.querySelector('.table-container').getBoundingClientRect(), rc = document.getElementById('nxRcpt').getBoundingClientRect(), h = document.getElementById('emptyInvoiceState').getBoundingClientRect(), hd = document.querySelector('.invoice-table thead').getBoundingClientRect(); const sub = document.getElementById('emptyInvoiceSub'), fr = document.getElementById('novaFirstRunHint'); const vis = e => !!e && e.getClientRects().length > 0 && getComputedStyle(e).display !== 'none'; const st = document.getElementById('emptyInvoiceState'); const txt = [...st.children].filter(vis).map(e => e.textContent.trim()).filter(Boolean); return { gapL: Math.round(w.left), gapR: Math.round(innerWidth - w.right), pb: p.bottom, cb: c.bottom, rb: rc.bottom, panelVoid: Math.round(p.bottom - rc.bottom), subVis: vis(sub), frVis: vis(fr), txt, after: getComputedStyle(st, '::after').content, hintTop: Math.round(h.top - hd.bottom), hintBottom: Math.round(c.bottom - h.bottom), sx: document.documentElement.scrollWidth - innerWidth, cx: document.querySelector('.table-container').scrollWidth - document.querySelector('.table-container').clientWidth }; });
await shot('r20-empty-2');
const dis = { more: await colorOf('#nxPayMore'), badge: await colorOf('#nxDlv', '::after'), dlv: await colorOf('#nxDlv'), wa: await colorOf('#novaWaBtn'), waLbl: await colorOf('#novaWaBtn .wa-lbl'), tag: await colorOf('#btnSaleLabels'), tagTxt: await colorOf('#btnSaleLabels>span') };
atk(1, 'content fills the width: side gaps <= 40px (screen) each, no horizontal scroll anywhere; the pay column and the invoice card end at the same bottom (<= 2px) in the empty state', geoE.gapL <= 40 * (W >= 1700 ? 1.25 : 1) && geoE.gapR <= 40 * (W >= 1700 ? 1.25 : 1) && geoE.sx <= 0 && geoE.cx <= 1 && Math.abs(geoE.pb - geoE.cb) <= 2, JSON.stringify({ gapL: geoE.gapL, gapR: geoE.gapR, sx: geoE.sx, cx: geoE.cx, pb: geoE.pb, cb: geoE.cb }));
atk(1, 'void measured: under the last pay element <= 24px (inside the panel); in the empty card the message sits in the middle (void above and below within 40px of each other)', geoE.panelVoid <= 24 && Math.abs(geoE.hintTop - geoE.hintBottom) <= 40, JSON.stringify({ panelVoid: geoE.panelVoid, above: geoE.hintTop, below: geoE.hintBottom }));
atk(1, 'ONE guidance line: the old second sentence and the first-run steps are hidden; the visible text is the title + the single line «ابحث بالاسم أو امسح الباركود»', !geoE.subVis && !geoE.frVis && /ابحث بالاسم أو امسح الباركود/.test(geoE.after) && geoE.txt.length <= 2, JSON.stringify([geoE.subVis, geoE.frVis, geoE.after, geoE.txt]));
atk(1, 'disabled looks disabled (empty invoice): «طرق تانية», the delivery badge and WhatsApp / usage-print are grey (no blue / amber / green) and still readable (contrast >= 4.5 on their own background)', grey(dis.more.color) && grey(dis.badge.color) && grey(dis.badge.border) && grey(dis.waLbl.color) && grey(dis.tagTxt.color) && contrast(dis.waLbl.color, dis.wa.bg) >= 4.5 && contrast(dis.tagTxt.color, dis.tag.bg) >= 4.5, JSON.stringify(dis));
atk(1, 'unit price shows only when the quantity is not 1: at quantity 1 the price cell is invisible (only the line total), at quantity 2 it is dark and visible', alpha0(unit1.color) && !alpha0(unit2.color) && /29, 29, 31/.test(unit2.color), JSON.stringify([unit1.color, unit2.color]));
// long invoice: the card grows with the lines to the screen bottom, both columns still end together, nothing leaves the screen sideways
const codes = snap.items.filter(x => x.code && /^\d{6,}$/.test(String(x.code)) && x.units > 0).slice(0, 14).map(x => String(x.code));
for (const c of codes) await add(c); await page.waitForTimeout(700); await page.mouse.move(5, 650);
const longG = await page.evaluate(() => { const p = document.getElementById('nxSaleBar').getBoundingClientRect(), c = document.querySelector('.table-container'), r = c.getBoundingClientRect(); return { n: document.querySelectorAll('#invoiceTableBody tr[data-id]').length, pb: Math.round(p.bottom), cb: Math.round(r.bottom), ih: innerHeight, scroll: c.scrollHeight > c.clientHeight, sx: document.documentElement.scrollWidth - innerWidth, conf: Math.round(document.getElementById('btnCheckout').getBoundingClientRect().top) }; });
await shot('r20-long-invoice');
atk(1, `a long invoice (${codes.length} added): the card stops at the screen bottom, scrolls inside, the pay column ends with it (<= 2px), no sideways scroll, «تأكيد البيع» keeps y ${E['تأكيد البيع'].y}`, longG.n >= 8 && longG.cb <= longG.ih && longG.scroll && Math.abs(longG.pb - longG.cb) <= 2 && longG.sx <= 0 && Math.abs(longG.conf - E['تأكيد البيع'].y) <= 2, JSON.stringify(longG));
await clearCart(); await page.mouse.click(5, 300);

// ================= ATTACK 3: search order + hint + supplier button, toolbar and «المزيد»
await openSearch('بنادول'); await page.mouse.move(5, H - 40); await page.waitForTimeout(500);
await shot('r20-search');
const SR = await page.evaluate(() => { const b = document.getElementById('suggestionsBox'); const rows = [...b.querySelectorAll('.suggestion-item')].map(r => ({ n: r.querySelector('.nx-nm, .sugg-primary').textContent.replace(/[A-Za-z0-9 &.\-]+$/, '').trim(), p: parseFloat(r.querySelector('.sugg-price').textContent), btn: r.querySelector('.su-btn') && (() => { const q = r.querySelector('.su-btn'), c = getComputedStyle(q), x = q.getBoundingClientRect(); return { h: x.height, vis: getComputedStyle(r.querySelector('.su')).visibility, bd: c.borderTopColor, fs: parseFloat(c.fontSize) }; })() })); const h = b.querySelector('.nx-more-hint'); const hr = h && h.getBoundingClientRect(), br = b.getBoundingClientRect(); const inner = hr ? hr.top : br.bottom; const cut = [...b.querySelectorAll('.suggestion-item')].filter(x => { const q = x.getBoundingClientRect(); return q.top < inner - 1.5 && q.bottom > inner + 1.5; }).length; return { rows, hint: h && !h.hidden ? h.textContent : null, cut, z: 1 }; });
const key = n => n.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').split(/\s+/).filter(t => t && !/[0-9]/.test(t) && !/^(حبه|حبة|قرص|شريط|كبسولة|اقراص)$/.test(t)).join(' ');
const ks = SR.rows.map(r => key(r.n)); const seen = new Set(); let contiguous = true; ks.forEach((k, i) => { if (i && k !== ks[i - 1] && seen.has(k)) contiguous = false; seen.add(k); });
let priceAsc = true; SR.rows.forEach((r, i) => { if (i && ks[i] === ks[i - 1] && r.p < SR.rows[i - 1].p) priceAsc = false; });
const groups = []; ks.forEach((k, i) => { if (!groups.length || groups[groups.length - 1].k !== k) groups.push({ k, min: SR.rows[i].p }); }); const first = groups[0]; const gsorted = groups.slice(1).every((g, i, a) => !i || g.min >= a[i - 1].min);
console.log('SEARCH ORDER (name | price):'); SR.rows.forEach(r => console.log('  ' + r.n + ' | ' + r.p));
atk(2, 'result order: the plain typed name first, variants of one medicine are contiguous, price ascending inside each group, the other groups by their lowest price', SR.rows.length >= 6 && /^بان?ادول$/.test(ks[0].replace(/ا/g, 'ا')) || ks[0].replace(/ا/g, '') === 'بنادول' ? contiguous && priceAsc && gsorted : false, JSON.stringify({ ks, prices: SR.rows.map(r => r.p), contiguous, priceAsc, gsorted }));
atk(2, 'a quiet line «نتائج أكتر تحت» shows under the list when rows are hidden, the list ends on a whole row, and the last row is reachable (scroll to the end says «آخر النتائج»)', !!SR.hint && /نتائج أكتر تحت/.test(SR.hint) && SR.cut === 0 && await (async () => { await page.locator('#suggestionsBox').evaluate(b => { b.scrollTop = b.scrollHeight; }); await page.waitForTimeout(300); return /آخر النتائج/.test(await page.locator('#suggestionsBox .nx-more-hint').textContent()); })(), JSON.stringify([SR.hint, SR.cut]));
atk(2, '«الموردين» stays on every row without hover, >= 44px high, quieter than before (border lighter than #c9d2dc, text <= 14px: R21 made the small grey texts bigger)', SR.rows.length >= 6 && SR.rows.every(r => r.btn && r.btn.h >= 43.5 && r.btn.vis === 'visible' && r.btn.fs <= 14 && luminance(r.btn.bd) > luminance('rgb(201, 210, 220)')), JSON.stringify(SR.rows.slice(0, 2).map(r => r.btn)));
await page.keyboard.press('Escape'); await page.locator('#mainSearchInput').fill(''); await page.mouse.click(5, 300);
await shot('r20-toolbar');
await mclick('#btnSaleMore'); await page.waitForTimeout(400);
const M = await page.evaluate(() => { const wrap = document.querySelector('#btnSaleMore').parentElement, menu = document.getElementById('novaSaleMoreMenu') || wrap.querySelector('.nova-more-menu'); const items = [...wrap.querySelectorAll('button')].filter(e => e.id !== 'btnSaleMore' && e.getClientRects().length).map(e => { const r = e.getBoundingClientRect(), sp = e.querySelector('span'); const sps = [...e.querySelectorAll('span')].filter(x => x.textContent.trim().length > 2 && x.getClientRects().length), sp2 = sps.sort((a, b) => b.textContent.length - a.textContent.length)[0] || sp; let one = true; if (sp2) { const rg = document.createRange(); rg.selectNodeContents(sp2); one = new Set([...rg.getClientRects()].map(q => Math.round(q.top / 6))).size <= 1; } const sv = e.querySelector('svg'); return { t: e.textContent.trim().slice(0, 14), w: Math.round(r.width), oneLine: one, ic: sv ? sv.innerHTML.slice(0, 60) : (getComputedStyle(e, '::before').content !== 'none' ? 'before' : '') }; }); const mr = menu.getBoundingClientRect(); const hold = wrap.querySelector('#holdCurrentInvoice svg, #higMoreHold svg'), held = wrap.querySelector('#btnHeldInvoices svg, #higMoreHeld svg'); const tag = document.getElementById('btnSaleLabels'), tsp = tag.querySelector('span'), inv = document.getElementById('nxInvBtn'); return { items, menuW: Math.round(mr.width), sum: items.reduce((a, b) => a + b.w, 0), hold: hold && hold.innerHTML, held: held && held.innerHTML, tagOne: (() => { const rg = document.createRange(); rg.selectNodeContents(tsp); return new Set([...rg.getClientRects()].map(q => Math.round(q.top / 6))).size <= 1; })(), tagH: Math.round(tag.getBoundingClientRect().height), invH: Math.round(inv.getBoundingClientRect().height) }; });
await shot('r20-more-menu');
console.log('MORE MENU width ' + M.menuW + ' (tiles ' + M.sum + ')', JSON.stringify(M.items.map(i => [i.t, i.w, i.oneLine])));
atk(2, '«المزيد»: every tile name is on ONE line, the menu is as wide as its content (menu width <= tiles + 60px: its own padding and gaps)', M.items.length >= 5 && M.items.every(i => i.oneLine) && M.menuW <= M.sum + 60, JSON.stringify({ w: M.menuW, sum: M.sum, one: M.items.map(i => i.oneLine) }));
atk(2, '«تعليق الفاتورة» and «الفواتير المعلقة» have clearly different icons; «طباعة الاستعمال» is one line and as high as its neighbours', M.hold && M.held && M.hold !== M.held && M.tagOne && Math.abs(M.tagH - M.invH) <= 2, JSON.stringify([M.hold, M.held, M.tagOne, M.tagH, M.invH]));
await page.keyboard.press('Escape'); await page.mouse.click(5, 650); await page.waitForTimeout(300);

// ---------------- scores
const base = !errors.length; if (!base) console.log('PAGE ERRORS', errors.slice(0, 3));
const pts = A.map(a => (a.length >= 3 && a.every(Boolean) ? 3 : 0)); const total = pts.reduce((a, b) => a + b, 0) + (base ? 1 : 0);
console.log(`\nRUBRIC: attack passed = 3 points (all its asserts hold, at least 3 per attack); baseline = 1; max 10; >= 9 needed.`);
console.log(`الفان بوي (شاشة البيع) at ${W}x${H}: ${total}/10  attacks [${pts.join(',')}] counts [${A.map(a => a.length).join(',')}] baseline ${base ? 1 : 0}`);
const pass = total >= 9 && A.every(a => a.length >= 3);
console.log(pass ? `FANBOY >= 9/10 at ${W}x${H}` : 'BELOW 9 (or an attack has fewer than 3 asserts)');
await browser.close(); process.exit(pass ? 0 : 1);
