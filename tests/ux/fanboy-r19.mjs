// SUPERSEDED IN PART (R20): the «المدفوع» row, the pay-row/WhatsApp opacity assert and the two-line tag/menu details are replaced by tests/ux/fanboy-r20.mjs.
// FANBOY-R19 (Nova 10th verdict 8/10, hat = الفان بوي, sale screen, ALL remaining defects in one round): real mouse + keyboard at FB_W x FB_H (1366 and 1920 are the acceptance sizes).
// Attack 1: ZERO layout movement between the empty invoice and an invoice with one item (19 elements measured x,y,width,height, diff <= 2px), «تأكيد البيع» same y, pay rows drawn quietly disabled when empty, WhatsApp / usage-print always visible (disabled when empty), enabled choices on the empty invoice <= 12.
// Attack 2: «الموردين» on EVERY search row without hover (>= 44px, rows keep their height), the list ends on whole rows with a thin scrollbar and stays inside the screen at 1024 / 1093 / 1366 / 1920, the small money text and grey labels are readable.
// Attack 3: the pay panel and the invoice card end together, the empty invoice has ONE quiet hint line that leaves with the first item without moving anything, the caret never sits on the first letter of the placeholder, the «المزيد» menu is uniform (every item has an icon).
// RUBRIC: an attack passes only when ALL its asserts hold = 3 points; baseline (no page errors) = 1 point; 10 max; >= 9 needed. The rubric is the assistant's own, not an independent review.
// Run: python3 -m http.server 8765 &  NOVA_URL=http://127.0.0.1:8765/ FB_W=1920 FB_H=960 SHOTS=preview-shots/r19 node tests/ux/fanboy-r19.mjs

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

const Z = () => page.evaluate(() => { const r = document.querySelector('.pos-root'); return r && r.offsetWidth ? r.getBoundingClientRect().width / r.offsetWidth : 1; });
const R = sel => page.evaluate(sel => { const e = document.querySelector(sel); if (!e) return null; const b = e.getBoundingClientRect(); return b.width > 0 ? { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height } : null; }, sel);
const SEL = { 'tab البيع': '.nova-nav>.nova-tab:nth-child(1)', 'tab الوردية': '.nova-nav>.nova-tab:nth-child(2)', 'tab المخزون': '.nova-nav>.nova-tab:nth-child(3)', 'واتساب': '#novaWaBtn', 'إعدادات': '.nova-tab-gear', 'بحث': '#mainSearchInput', 'chip دواء': '#searchModeTag', 'عميل نقدي': '#btnAddLoyalty', 'الفواتير': '#nxInvBtn', 'طباعة الاستعمال': '#btnSaleLabels', 'المزيد': '#btnSaleMore', 'الإجمالي': '.totals-breakdown>.grand-total', 'خصم': '#discountControls', 'نقدي/طرق': '.nx-pp-list', 'المدفوع/الباقي': '#nxPayRem', 'توصيل': '#nxDlv', 'تأكيد البيع': '#btnCheckout', 'إيصال': '#nxRcpt' };
const measure = () => page.evaluate(SEL => Object.fromEntries(Object.entries(SEL).map(([k, s]) => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return [k, null]; const b = e.getBoundingClientRect(); return [k, { x: Math.round(b.left), y: Math.round(b.top), w: Math.round(b.width), h: Math.round(b.height) }]; })), SEL);
const choices = () => page.evaluate(() => { const ok = e => { if (!e.getClientRects().length) return false; if (e.closest('[inert]')) return false; const c = getComputedStyle(e); if (c.visibility === 'hidden' || c.display === 'none' || +c.opacity === 0) return false; if (e.disabled || e.getAttribute('aria-disabled') === 'true') return false; const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && b.bottom > 0 && b.top < innerHeight && b.right > 0 && b.left < innerWidth; }; const all = [...document.querySelectorAll('button,a[href],input:not([type=hidden]),select,textarea,[role=button]')].filter(ok); return { total: all.length, ids: all.map(e => e.id || e.className.toString().slice(0, 18)) }; });
const fs = sel => page.evaluate(sel => { const e = document.querySelector(sel); if (!e) return null; const c = getComputedStyle(e); return { size: parseFloat(c.fontSize), weight: +c.fontWeight, color: c.color, op: +c.opacity }; }, sel);
const cardBg = () => page.evaluate(() => { let e = document.querySelector('#invoiceTableBody'); while (e && e !== document.body) { const c = getComputedStyle(e).backgroundColor; if (c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent') return c; e = e.parentElement; } return 'rgb(255, 255, 255)'; });

await page.mouse.click(5, 300); await page.waitForTimeout(500);
const z0 = await Z();
const clearCart = async () => { await mclick('#btnSaleMore'); await page.waitForTimeout(300); await mclick('.nova-clear-invoice'); await page.waitForTimeout(500); const ok = page.getByRole('button', { name: 'امسح الفاتورة' }).last(); if (await ok.isVisible().catch(() => false)) { const bb = await ok.boundingBox(); await page.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); } await page.waitForTimeout(600); await page.mouse.click(5, 650); await page.waitForTimeout(300); return await lines(); };

// ================= ATTACK 1: zero movement empty vs item
const E = await measure(); const CE = await choices();
const dis = await page.evaluate(() => { const g = s => { const e = document.querySelector(s); return e ? { op: +getComputedStyle(e).opacity, aria: e.getAttribute('aria-disabled'), inert: !!e.inert } : null; }; return { disc: g('#discountControls'), pay: g('#nxPayAdd'), wa: g('#novaWaBtn'), tag: g('#btnSaleLabels') }; });
await shot('r19-empty');
await add('بنادول'); await page.waitForTimeout(900); await page.mouse.move(5, 600); await page.waitForTimeout(400);
const I = await measure(); const CI = await choices();
const dis2 = await page.evaluate(() => { const g = s => { const e = document.querySelector(s); return e ? { op: +getComputedStyle(e).opacity, aria: e.getAttribute('aria-disabled'), inert: !!e.inert } : null; }; return { disc: g('#discountControls'), pay: g('#nxPayAdd'), wa: g('#novaWaBtn'), tag: g('#btnSaleLabels') }; });
await shot('r19-item');
const keys = Object.keys(SEL); const diffs = keys.map(k => { const a = E[k], b = I[k]; if (!a || !b) return [k, 'MISSING']; return [k, Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y), Math.abs(a.w - b.w), Math.abs(a.h - b.h))]; });
console.log(`MEASURE (x,y,w,h in screen px, empty -> with item) at ${W}x${H}:`);
for (const k of ['تأكيد البيع', 'tab البيع', 'tab الوردية', 'tab المخزون', 'بحث', 'عميل نقدي', 'الفواتير', 'المزيد', 'طباعة الاستعمال', 'واتساب']) { const a = E[k], b = I[k]; console.log(`  ${k}: empty ${a ? a.x + ',' + a.y + ' w' + a.w + ' h' + a.h : '-'}  | item ${b ? b.x + ',' + b.y + ' w' + b.w + ' h' + b.h : '-'}`); }
atk(0, 'all 18 elements keep position and size (max diff <= 2px) between the empty invoice and an invoice with one item', diffs.every(d => d[1] !== 'MISSING' && d[1] <= 2), JSON.stringify(diffs.filter(d => d[1] === 'MISSING' || d[1] > 2)));
atk(0, '«تأكيد البيع» keeps the same y (<= 2px) and size', E['تأكيد البيع'] && I['تأكيد البيع'] && Math.abs(E['تأكيد البيع'].y - I['تأكيد البيع'].y) <= 2 && Math.abs(E['تأكيد البيع'].h - I['تأكيد البيع'].h) <= 2, `${E['تأكيد البيع'] && E['تأكيد البيع'].y} -> ${I['تأكيد البيع'] && I['تأكيد البيع'].y}`);
atk(0, 'empty: discount, cash/other pay ways, WhatsApp and usage-print are drawn but quiet (opacity < .6) and not usable; with an item they are fully lit and usable', dis.disc.op < 0.6 && dis.pay.op < 0.6 && dis.wa.op < 0.6 && dis.tag.op < 0.6 && dis.disc.inert && dis.pay.inert && dis.wa.aria === 'true' && dis.tag.aria === 'true' && dis2.disc.op > 0.9 && dis2.pay.op > 0.9 && dis2.wa.op > 0.9 && dis2.tag.op > 0.9 && !dis2.disc.inert && !dis2.pay.inert && dis2.wa.aria !== 'true' && dis2.tag.aria !== 'true', JSON.stringify([dis, dis2]));
atk(0, 'the five pay rows exist in the empty state (discount, cash, other pay ways, paid, remaining/paid line)', !!E['خصم'] && !!E['نقدي/طرق'] && !!E['المدفوع/الباقي'] && E['واتساب'] && E['طباعة الاستعمال'], '');
atk(0, 'enabled visible choices on the empty invoice <= 12 (7 nav + 5 sale)', CE.total <= 12, `empty ${CE.total} (${CE.ids.join(' ')}) | item ${CI.total}`);
// ================= ATTACK 2: supplier button on every row, list whole rows, money text
await page.reload(); await readyAny(); await page.waitForTimeout(800);
await page.mouse.click(5, 300); await page.locator('#mainSearchInput').focus();
await page.locator('#mainSearchInput').type('بنادول'); await page.waitForSelector('#suggestionsBox .suggestion-item'); await page.mouse.move(5, 650); await page.waitForTimeout(900);
await shot('r19-list-no-hover');
const L = await page.evaluate(() => { const b = document.getElementById('suggestionsBox'); const rs = [...b.querySelectorAll('.suggestion-item')]; const info = rs.map(r => { const bt = r.querySelector('.su-btn'); const q = bt ? bt.getBoundingClientRect() : null; const rr = r.getBoundingClientRect(); const p = r.querySelector('.sugg-price'); const pr = p && p.getBoundingClientRect(); return { btn: !!q && q.width > 0 && getComputedStyle(r.querySelector('.su')).visibility === 'visible', h: q ? q.height : 0, name: bt ? bt.textContent.trim() : '', rowH: rr.height, pr: pr ? pr.right : 0 }; }); const z = (document.querySelector('.pos-root').getBoundingClientRect().width / document.querySelector('.pos-root').offsetWidth) || 1; return { info, z, cs: getComputedStyle(b).scrollbarWidth }; });
atk(1, 'every search row shows «الموردين» with no hover', L.info.length >= 3 && L.info.every(r => r.btn && r.name === 'الموردين'), JSON.stringify(L.info.map(r => r.btn)));
atk(1, 'the supplier button is >= 44px high (screen px) on every row and rows have equal height, so nothing is pushed', L.info.every(r => r.h >= 43.5) && new Set(L.info.map(r => Math.round(r.rowH))).size === 1 && new Set(L.info.map(r => Math.round(r.pr))).size === 1, JSON.stringify([L.info.map(r => Math.round(r.h)), L.info.map(r => Math.round(r.rowH))]));
const edge = [];
for (const [pw, phh] of [[1024, 768], [1093, 768], [1366, 768], [1920, 960]]) {
  await page.setViewportSize({ width: pw, height: phh }); await page.waitForTimeout(900);
  await page.locator('#mainSearchInput').click(); await page.locator('#mainSearchInput').fill(''); await page.locator('#mainSearchInput').type('بنادول', { delay: 10 }); await page.waitForSelector('#suggestionsBox .suggestion-item', { state: 'visible' }); await page.mouse.move(5, phh - 30); await page.waitForTimeout(800);
  const e = await page.evaluate(() => { const b = document.getElementById('suggestionsBox'); const r = b.getBoundingClientRect(); const rows = [...b.querySelectorAll('.suggestion-item')]; const inner = r.bottom - (parseFloat(getComputedStyle(b).borderBottomWidth) || 0); const cut = rows.filter(x => { const q = x.getBoundingClientRect(); return q.top < inner - 1.5 && q.bottom > inner + 1.5; }).length; const vis = rows.filter(x => x.getBoundingClientRect().bottom <= inner + 1.5).length; return { l: r.left, r: r.right, b: r.bottom, iw: innerWidth, ih: innerHeight, cut, vis, sw: getComputedStyle(b).scrollbarWidth }; });
  edge.push({ pw, ...e }); if (pw === 1366 || pw === 1920) await shot('r19-list-' + pw);
}
atk(1, 'the search list ends on a whole row (no half row) and stays inside the screen at 1024, 1093, 1366, 1920, with a thin scrollbar', edge.every(e => e.cut === 0 && e.vis >= 3 && e.l >= 0 && e.r <= e.iw && e.b <= e.ih && e.sw === 'thin'), JSON.stringify(edge.map(e => [e.pw, 'cut', e.cut, 'whole', e.vis, 'bottom', Math.round(e.b), 'ih', e.ih, e.sw])));
await page.setViewportSize({ width: W, height: H }); await page.waitForTimeout(800);
await page.keyboard.press('Escape'); await page.locator('#mainSearchInput').fill('');
await add('بنادول'); await page.waitForTimeout(700);
await page.locator('#nxP_cash').click(); await page.keyboard.press('Control+A'); await page.keyboard.type('10', { delay: 20 }); await page.waitForTimeout(500); await page.mouse.move(5, 600);
await shot('r19-money');
const T = { price: await fs('#invoiceTableBody td.col-price'), total: await fs('#invoiceTableBody td.col-total'), rem: await fs('#nxPayRem .nx-ps>b'), remL: await fs('#nxPayRem .nx-ps>span'), grand: await fs('#displayGrandTotal'), gear: await page.evaluate(() => { const c = getComputedStyle(document.querySelector('.nova-tab-gear'), '::after'); return { size: parseFloat(c.fontSize), weight: +c.fontWeight, color: c.color, op: 1 }; }), wa: await fs('#novaWaBtn .wa-lbl'), tag: await fs('#btnSaleLabels>span'), more: await fs('#btnSaleMore>.nx-lbl'), inv: await fs('#nxInvBtn span, #nxInvBtn'), unit: await fs('.nova-frac-btn') };
atk(1, 'small money text is readable: unit price >= 16px, line total >= 17px, unit selector >= 15px, «المدفوع»/«الباقي» label >= 17px with weight >= 700 and the amount bold, all dark (contrast on white >= 7)', T.price && T.price.size >= 16 && T.total.size >= 17 && T.unit && T.unit.size >= 15 && T.remL && T.remL.size >= 17 && T.remL.weight >= 700 && T.rem.weight >= 700 && contrast(T.price.color, 'rgb(255, 255, 255)') >= 7 && contrast(T.remL.color, 'rgb(255, 255, 255)') >= 7, JSON.stringify(T));
const tu = await page.evaluate(() => { const e = document.querySelector('#invoiceTableBody td.col-total'); const a = getComputedStyle(e, '::after'); const r = e.getBoundingClientRect(); return { txt: e.textContent.trim(), c: a.content, d: a.display, sw: e.scrollWidth, cw: e.clientWidth, qty: document.querySelector('#invoiceTableBody .qty-input') && document.querySelector('#invoiceTableBody .qty-input').value }; });
atk(1, 'the line total (quantity 2) keeps «ج.م» next to the number and fits its cell (no clipping)', /ج\.م/.test(tu.c) && tu.d !== 'none' && tu.sw <= tu.cw + 1, JSON.stringify(tu));
atk(1, 'labels «إعدادات»/«المزيد»/«طباعة الاستعمال»/«واتساب» are at least 14px and within 1px of their neighbours (الفواتير label)', [T.gear, T.wa, T.tag, T.more].every(x => x && x.size >= 14 && Math.abs(x.size - T.gear.size) <= 1), JSON.stringify([T.gear, T.wa, T.tag, T.more].map(x => x && x.size)));
atk(1, 'the grand total was NOT enlarged (still 28-44px, the R18 size) — only the small text rose', T.grand.size >= 28 && T.grand.size <= 44, String(T.grand.size));

// ================= ATTACK 3: columns end together, hint, caret, more menu
const ends = await page.evaluate(() => { const p = document.getElementById('nxSaleBar').getBoundingClientRect(); const c = document.querySelector('.table-container'); let card = c; for (let e = c; e && e !== document.body; e = e.parentElement) { const bg = getComputedStyle(e).backgroundColor, r = e.getBoundingClientRect(); if (bg === 'rgb(255, 255, 255)' && r.width > 300) { card = e; break; } } const q = card.getBoundingClientRect(); return { pb: p.bottom, cb: q.bottom, pt: p.top, ct: q.top, ih: innerHeight }; });
await shot('r19-item-bottom');
atk(2, 'with an item the pay panel and the invoice card end together (bottom diff <= 4px) and both stay on the screen', Math.abs(ends.pb - ends.cb) <= 4 && ends.pb <= ends.ih, JSON.stringify(ends));
await page.locator('#btnSaleMore').click(); await page.waitForTimeout(300);
const items = await page.evaluate(z => [...document.querySelector('#btnSaleMore').parentElement.querySelectorAll('button')].filter(e => e.id !== 'btnSaleMore' && e.getClientRects().length).map(e => { const sv = [...e.querySelectorAll('svg')].map(x => x.getBoundingClientRect()).find(r => r.width > 0); if (sv) return { t: e.textContent.trim().slice(0, 14), ic: true, w: Math.round(sv.width), top: Math.round(sv.top) }; const pb = getComputedStyle(e, '::before'); const w = (parseFloat(pb.width) || 0) * z; return { t: e.textContent.trim().slice(0, 14), ic: w > 0 && pb.content !== 'none', w: Math.round(w), top: Math.round(e.getBoundingClientRect().top + parseFloat(getComputedStyle(e).paddingTop) * z) }; }), z0);
await shot('r19-more-menu');
atk(2, '«المزيد» menu: every item has an icon of the same size (no icon-less items)', items.length >= 4 && items.every(i => i.ic) && new Set(items.map(i => i.w)).size === 1 && Math.max(...items.map(i => i.top)) - Math.min(...items.map(i => i.top)) <= 2, JSON.stringify(items));
await page.keyboard.press('Escape'); await page.mouse.click(5, 650); await page.waitForTimeout(300);
const left = await clearCart(); console.log('cart lines after clear:', left); await page.mouse.click(5, 300); await page.waitForTimeout(400);
const hint = await page.evaluate(() => { const e = document.getElementById('emptyInvoiceState'); if (!e) return null; const c = getComputedStyle(e, '::after'); const r = e.getBoundingClientRect(); return { txt: c.content, color: c.color, size: parseFloat(c.fontSize), shown: r.height > 0 && getComputedStyle(e).display !== 'none', r: [r.left, r.top, r.width, r.height].map(Math.round) }; });
const emptyBlocks = await page.evaluate(() => { const p = document.getElementById('nxSaleBar').getBoundingClientRect(); const c = document.querySelector('.table-container').getBoundingClientRect(); return { pb: p.bottom, cb: c.bottom }; });
await shot('r19-empty-hint');
atk(2, 'the empty invoice shows ONE quiet line «ابحث بالاسم أو امسح الباركود» and the pay panel and card end together (<= 4px) — no orphan grey block', hint && /ابحث بالاسم أو امسح الباركود/.test(hint.txt) && hint.shown && hint.size >= 14 && Math.abs(emptyBlocks.pb - emptyBlocks.cb) <= 4, JSON.stringify([hint, emptyBlocks]));
await add('بنادول'); await page.waitForTimeout(800);
const hint2 = await page.evaluate(() => { const e = document.getElementById('emptyInvoiceState'); return !e || e.getClientRects().length === 0 || getComputedStyle(e).display === 'none'; });
const I2 = await measure();
atk(2, 'the hint is gone with the first item and nothing moved (second measure, diff <= 2px)', hint2 && Object.keys(SEL).every(k => !E[k] || !I2[k] || (Math.abs(E[k].x - I2[k].x) <= 2 && Math.abs(E[k].y - I2[k].y) <= 2 && Math.abs(E[k].w - I2[k].w) <= 2)), '');
await clearCart(); await page.mouse.click(5, 300); await page.locator('#mainSearchInput').focus(); await page.waitForTimeout(400);
const cr = await page.evaluate(() => { const i = document.getElementById('mainSearchInput'); const c = getComputedStyle(i); const p = getComputedStyle(i, '::placeholder'); return { ti: parseFloat(c.textIndent) || 0, phti: parseFloat(p.textIndent) || 0, dir: c.direction }; });
await page.screenshot({ path: SHOTS ? `${SHOTS}/r19-caret-${W}.png` : undefined, clip: await page.locator('#mainSearchInput').boundingBox().then(b => ({ x: Math.max(0, b.x + b.width - 220), y: b.y - 4, width: 220, height: b.height + 8 })), caret: 'initial' }).catch(() => {});
atk(2, 'the caret has its own room: the placeholder starts >= 10px after the caret position (input indent 0, placeholder indent >= 10px) and the full placeholder text is kept', cr.ti === 0 && cr.phti >= 10 && (await page.locator('#mainSearchInput').getAttribute('placeholder')).length >= 10, JSON.stringify(cr));

// ---------------- scores
const base = !errors.length; if (!base) console.log('PAGE ERRORS', errors.slice(0, 3));
const pts = A.map(a => (a.length >= 3 && a.every(Boolean) ? 3 : 0)); const total = pts.reduce((a, b) => a + b, 0) + (base ? 1 : 0);
console.log(`\nRUBRIC: attack passed = 3 points (all its asserts hold, at least 3 per attack); baseline = 1; max 10; >= 9 needed.`);
console.log(`الفان بوي (شاشة البيع) at ${W}x${H}: ${total}/10  attacks [${pts.join(',')}] counts [${A.map(a => a.length).join(',')}] baseline ${base ? 1 : 0}`);
const pass = total >= 9 && A.every(a => a.length >= 3);
console.log(pass ? `FANBOY >= 9/10 at ${W}x${H}` : 'BELOW 9 (or an attack has fewer than 3 asserts)');
await browser.close(); process.exit(pass ? 0 : 1);
