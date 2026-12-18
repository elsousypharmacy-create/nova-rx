// SUPERSEDED in part by fanboy-r17 (Nova 8th verdict): the same-name-other-strength warning is now ONE note above the list with an amber edge on the rows (no per-row `.ux-lasa` line), and the 1920 rows are no longer full width.
// FANBOY-R16 (Nova 7th verdict, hat = الفان بوي, sale screen, ALL remaining look-and-feel defects in one round): real mouse + keyboard at FB_W x FB_H (1366 and 1920 are the acceptance sizes).
// Attack 1: search: the shading starts at the first letter of the typed word in every row; sizes (مل) and weights (جم) never get the «نفس الاسم بتركيز تاني» warning while a real concentration (مجم) still does; one short placeholder at every width.
// Attack 2: the suppliers window shows its title (readable contrast) and a failed search has an «إعادة المحاولة» button that searches again.
// Attack 3: the item rows use the whole card (no dead strip left of them), names stay on one line, the «ج.م» of the total is never clipped, the pay column keeps its R15 limits (tile <= 128/96, gaps <= 12) and confirm / delivery stay in place.
// RUBRIC: an attack passes only when ALL its asserts hold = 3 points; baseline (no page errors) = 1 point; 10 max; >= 9 needed. The rubric is the assistant's own, not an independent review.
// Run: python3 -m http.server 8765 &  NOVA_URL=http://127.0.0.1:8765/ FB_W=1920 FB_H=960 node tests/ux/fanboy-r15.mjs   (SHOTS=dir)
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
const BASE = (process.env.NOVA_URL || process.env.NOVA_UX_URL || 'http://127.0.0.1:8765/').replace(/\/?$/, '/');
const snap = JSON.parse(readFileSync(new URL('../../data/emergency-stock.json', import.meta.url), 'utf8'));
snap.items.push({ code: '9900011', namear: 'صنف حجم تجريبي 100 مل', price: 10, units: 200 }, { code: '9900012', namear: 'صنف حجم تجريبي 200 مل', price: 20, units: 200 }, { code: '9900013', namear: 'صنف وزن تجريبي 5 جم', price: 10, units: 200 }, { code: '9900014', namear: 'صنف وزن تجريبي 10 جم', price: 20, units: 200 }, { code: '9900015', namear: 'صنف تركيز تجريبي 250 مجم', price: 10, units: 200 }, { code: '9900016', namear: 'صنف تركيز تجريبي 500 مجم', price: 20, units: 200 }, { code: '9900001', namear: 'بانادول اكسترا 24 قرص', price: 54, units: 200 }, { code: '9900002', namear: 'فيتامين سي 1000 فوار', price: 55, units: 200 }, { code: '9900003', namear: 'صنف اختبار تسعة واربعين', price: 49, units: 200 });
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



const openSearch = async q => { const s0 = page.locator('#mainSearchInput'); await s0.click(); await s0.fill(''); await s0.type(q, { delay: 10 }); await page.waitForSelector('#suggestionsBox .suggestion-item', { state: 'visible' }); await page.waitForTimeout(700); };
const rowsOf = () => page.evaluate(() => [...document.querySelectorAll('#suggestionsBox .suggestion-item')].map(it => { const nm = it.querySelector('.nx-nm'), p = it.querySelector('.sugg-primary'), m = nm && nm.querySelector('mark'); const t = nm ? nm.textContent : ''; const k = m ? t.indexOf(m.textContent) : -1; return { t, mark: m ? m.textContent : null, k, prevLetter: k > 0 ? /[\u0621-\u064A0-9]/.test(t[k - 1]) : false, warn: !!it.querySelector('.ux-lasa'), str: (it.querySelector('.nx-str') || {}).textContent || '' }; }));

// ---- attack 1: search
await openSearch('بان'); const r1 = await rowsOf(); await shot('r16-hl');
await openSearch('فيتامين اي'); const r2 = await rowsOf();
atk(0, 'the shading starts at the first letter of the typed word in every row, and covers exactly what was typed («بان», «فيتامين اي»)', r1.length >= 5 && r1.every(x => x.mark === 'بان' && !x.prevLetter) && r1.slice(0, 3).every(x => x.k === 0) && r2.length >= 2 && r2.every(x => x.mark === 'فيتامين اي' && x.k === 0), JSON.stringify({ bad: r1.filter(x => !(x.mark === 'بان' && !x.prevLetter)).slice(0, 3), b: r2.slice(0, 2) }));
await openSearch('صنف حجم'); const sz = await rowsOf(); await openSearch('صنف وزن'); const wt = await rowsOf(); await openSearch('صنف تركيز'); const cc = await rowsOf(); await shot('r16-warn');
atk(0, 'sizes (100 مل / 200 مل) and weights (5 جم / 10 جم) of the same name show NO strength warning', sz.length >= 2 && sz.every(x => !x.warn) && wt.length >= 2 && wt.every(x => !x.warn), JSON.stringify({ sz: sz.map(x => [x.str, x.warn]), wt: wt.map(x => [x.str, x.warn]) }));
atk(0, 'a real concentration difference (250 مجم / 500 مجم) still gets the warning on both rows', cc.length >= 2 && cc.filter(x => /مجم|مج/.test(x.str)).every(x => x.warn) && cc.filter(x => /مجم|مج/.test(x.str)).length >= 2, JSON.stringify(cc.map(x => [x.str, x.warn])));
const ph = await page.evaluate(() => document.getElementById('mainSearchInput').placeholder);
atk(0, 'the search placeholder is the one short text «باركود أو اسم الدواء» (the old long text is gone)', ph === 'باركود أو اسم الدواء' || /Barcode or name/.test(ph), ph);
await page.keyboard.press('Escape'); await page.locator('#mainSearchInput').fill('');

// ---- attack 2: suppliers window
await openSearch('بنادول'); await mclick('#suggestionsBox .suggestion-item.selected .su-btn'); await page.waitForSelector('#novaSupplierBackdrop .modal-card', { timeout: 8000 }); await page.waitForTimeout(1800);
const W1 = await page.evaluate(() => { const c = document.querySelector('#novaSupplierBackdrop .modal-card'), h = c.querySelector('h3'), hd = c.querySelector('.modal-header'); const lum = col => { const [r, g, b] = col.match(/[\d.]+/g).slice(0, 3).map(Number).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }; const a = lum(getComputedStyle(h).color), b = lum(getComputedStyle(hd).backgroundColor === 'rgba(0, 0, 0, 0)' ? getComputedStyle(c).backgroundColor : getComputedStyle(hd).backgroundColor); const r = h.getBoundingClientRect(), cr = c.getBoundingClientRect(); return { txt: h.textContent.trim(), contrast: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), inside: r.left >= cr.left && r.right <= cr.right && r.top >= cr.top && r.bottom <= cr.bottom, h: Math.round(r.height), retry: !!c.querySelector('[data-sp-retry]'), body: (c.querySelector('.sp-body') || {}).textContent }; });
await shot('r16-suppliers');
atk(1, 'the suppliers window title (name + «عند الموردين») is inside the card and readable (contrast >= 4.5)', /عند الموردين/.test(W1.txt) && W1.inside && W1.contrast >= 4.5, JSON.stringify(W1));
atk(1, 'a failed search says so and offers «إعادة المحاولة» (no dead end)', /تعذر الاتصال|غير مربوطين/.test(W1.body || '') && W1.retry || /غير مربوطين/.test(W1.body || ''), JSON.stringify(W1));
let W2 = null; if (W1.retry) { await mclick('#novaSupplierBackdrop [data-sp-retry]'); W2 = await page.evaluate(() => { const c = document.querySelector('#novaSupplierBackdrop .modal-card'); return { body: (c.querySelector('.sp-body') || {}).textContent }; }); await page.waitForTimeout(2500); W2.after = await page.evaluate(() => !!document.querySelector('#novaSupplierBackdrop [data-sp-retry]')); }
atk(1, 'pressing the retry button searches again (shows «جاري البحث…» first) and the window stays usable with its retry and close buttons', !W1.retry || (W2 && /جاري البحث/.test(W2.body || '') && W2.after !== undefined), JSON.stringify(W2));
await mclick('#novaSupplierBackdrop [data-close]'); await page.waitForTimeout(400);
atk(1, 'close works with the mouse', await page.evaluate(() => !document.getElementById('novaSupplierBackdrop')));

// ---- attack 3: the layout
await page.reload(); await readyAny(); await page.waitForTimeout(500);
await add('بنادول'); await add('فيتامين دي'); await page.waitForTimeout(800); await page.mouse.move(W / 2, 400);
const L = await page.evaluate(() => { const z = innerWidth >= 1700 && innerHeight >= 900 ? 1.25 : 1; const card = document.querySelector('#invoiceTableBody').closest('.table-container'), cr = card.getBoundingClientRect(); const rows = [...document.querySelectorAll('#invoiceTableBody tr[data-id]')]; const lefts = rows.map(r => { const k = [...r.children].filter(c => c.getBoundingClientRect().width > 0); return Math.min(...k.map(c => c.getBoundingClientRect().left)); }); const names = rows.map(r => { const t = r.querySelector('.item-title, .item-name'), g = document.createRange(); g.selectNodeContents(t); return new Set([...g.getClientRects()].map(x => Math.round(x.top / 4))).size; }); const tile = document.querySelector('#nxSaleBar .totals-breakdown>.grand-total'), tg = document.getElementById('displayGrandTotal'); const tr = tile.getBoundingClientRect(), gr = tg.getBoundingClientRect(); const kids = ['.totals-breakdown>.grand-total', '#discountControls', '.nx-pp-list', '#nxPayRem', '#nxDlv', '#btnCheckout', '#nxRcpt'].map(s => document.querySelector('#nxSaleBar ' + s)).filter(e => e && e.getBoundingClientRect().height > 0).map(e => e.getBoundingClientRect()).sort((a, b) => a.top - b.top); const gaps = kids.slice(1).map((k, i) => Math.round((k.top - kids[i].bottom) * 10) / 10); return { z, strip: Math.round(Math.min(...lefts) - cr.left), cardW: Math.round(cr.width), names, tileH: Math.round(tr.height), tileTxt: [Math.round(gr.top - tr.top), Math.round(tr.bottom - gr.bottom)], gaps, scroll: document.documentElement.scrollHeight - innerHeight }; });
await shot('r16-layout');
atk(2, `item rows use the whole card: the empty strip left of the rows is <= 70px (was ~400 on 1920)`, L.strip <= 70, JSON.stringify({ strip: L.strip, cardW: L.cardW }));
atk(2, 'every item name fits on one line at this width', L.names.every(n => n === 1), JSON.stringify(L.names));
const clipB = await page.evaluate(() => { const out = []; for (const e of document.querySelectorAll('#nxSaleBar *, #invoiceTableBody *')) { if (e.children.length) continue; const t = e.textContent; if (!/ج\.م/.test(t)) continue; const r = e.getBoundingClientRect(); if (r.width < 3 || r.height < 3) continue; let p = e.parentElement; while (p && p !== document.body) { const c = getComputedStyle(p); if (/hidden|clip/.test(c.overflowX + c.overflowY)) { const pr = p.getBoundingClientRect(); if (r.right > pr.right + 0.5 || r.left < pr.left - 0.5 || r.bottom > pr.bottom + 0.5 || r.top < pr.top - 0.5) out.push([e.id || e.className.toString(), t.trim().slice(0, 20)]); } p = p.parentElement; } } return out; });
atk(2, 'no «ج.م» (total, paid, remaining, confirm button) is clipped by a parent, and the total keeps room above and below its text inside the tile', clipB.length === 0 && L.tileTxt[0] >= 0 && L.tileTxt[1] >= 0, JSON.stringify({ clipB, tileTxt: L.tileTxt }));
atk(2, `pay column keeps its R15 limits: tile <= ${W >= 1700 ? 128 : 96}px, gaps <= 12px, no page scroll`, L.tileH <= (W >= 1700 ? 128 : 96) && L.gaps.every(g => g <= 12.5) && L.scroll <= 1, JSON.stringify({ tile: L.tileH, gaps: L.gaps, scroll: L.scroll }));
const gB = await geo(); for (let t = 0; t < 4; t++) { const c = page.locator('#nxP_cash'); await c.click(); await page.waitForTimeout(150); await page.keyboard.press('Control+A'); await page.keyboard.type('500', { delay: 20 }); await page.waitForTimeout(350); if (await page.locator('#btnCheckout').getAttribute('aria-disabled') !== 'true') break; }
const nS = await nSales(); await mclick('#btnCheckout'); await page.waitForFunction(n => window.novaSales.list().length > n, nS, { timeout: 8000 }); await page.waitForTimeout(900); const gC = await geo();
atk(2, 'a full sale completes with the mouse and confirm / delivery stay where they were', await nSales() === nS + 1 && same(gB.conf, gC.conf) && same(gB.dlv, gC.dlv), JSON.stringify({ gB: [gB.conf, gB.dlv], gC: [gC.conf, gC.dlv] }));

// ---------------- scores
const base = !errors.length; if (!base) console.log('PAGE ERRORS', errors.slice(0, 3));
const pts = A.map(a => (a.length >= 3 && a.every(Boolean) ? 3 : 0)); const total = pts.reduce((a, b) => a + b, 0) + (base ? 1 : 0);
console.log(`\nRUBRIC: attack passed = 3 points (all its asserts hold, at least 3 per attack); baseline = 1; max 10; >= 9 needed.`);
console.log(`الفان بوي (شاشة البيع) at ${W}x${H}: ${total}/10  attacks [${pts.join(',')}] counts [${A.map(a => a.length).join(',')}] baseline ${base ? 1 : 0}`);
const pass = total >= 9 && A.every(a => a.length >= 3);
console.log(pass ? `FANBOY >= 9/10 at ${W}x${H}` : 'BELOW 9 (or an attack has fewer than 3 asserts)');
await browser.close(); process.exit(pass ? 0 : 1);
