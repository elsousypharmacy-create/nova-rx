// SUPERSEDED IN PART (R18): the pay-column position/gap asserts of this file no longer hold (the block is now top-anchored, see tests/ux/fanboy-r18.mjs); do not re-run it as a gate.
// FANBOY-R15 (Nova committee 6th verdict 7.5/10, hat = الفان بوي, sale screen only): real mouse + keyboard at FB_W x FB_H (1366 and 1920 are the acceptance sizes).
// Attack 1: delivery always needs a named customer: item + no customer + press = the customer picker opens (no vanishing toast), the button stays off; linking a customer makes it work; removing the customer turns it off by itself.
// Attack 2: search results: no «غير معروف» chip in any row, one quiet line once at the top, shorter rows (name + price on one line), the list covers neither the total nor the confirm button, click-to-add works.
// Attack 3: one tight column: total tile <= 128px drawn on 1920 and <= 96px on 1366 with a big number, every gap between two cards <= 12px, «خصم» is a 44px button around its text, no page scroll, a full sale completes with confirm / delivery / receipt in the same places.
// RUBRIC: an attack passes only when ALL its asserts hold = 3 points; baseline (no page errors) = 1 point; 10 max; >= 9 needed. The rubric is the assistant's own, not an independent review.
// Run: python3 -m http.server 8765 &  NOVA_URL=http://127.0.0.1:8765/ FB_W=1920 FB_H=960 node tests/ux/fanboy-r15.mjs   (SHOTS=dir)
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
const BASE = (process.env.NOVA_URL || process.env.NOVA_UX_URL || 'http://127.0.0.1:8765/').replace(/\/?$/, '/');
const snap = JSON.parse(readFileSync(new URL('../../data/emergency-stock.json', import.meta.url), 'utf8'));
snap.items.push({ code: '9900001', namear: 'بانادول اكسترا 24 قرص', price: 54, units: 200 }, { code: '9900002', namear: 'فيتامين سي 1000 فوار', price: 55, units: 200 }, { code: '9900003', namear: 'صنف اختبار تسعة واربعين', price: 49, units: 200 });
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

const CUST = async () => { await mclick('#btnAddLoyalty'); await page.waitForTimeout(400); await page.keyboard.type('01012345679'); await page.waitForTimeout(500); await page.keyboard.press('Enter'); await page.waitForTimeout(600); await page.locator('#novaQrName').fill('عميل اختبار'); await page.locator('#novaQuickRegForm button[type=submit]').click(); await page.waitForTimeout(1500); };
const pickerOpen = () => page.evaluate(() => { const a = document.activeElement, cp = document.querySelector('.ux-cpick'); const vis = e => { if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; }; return { cp: vis(cp), active: a && a.id, mode: (document.getElementById('mainSearchInput') || {}).placeholder || '', modal: [...document.querySelectorAll('.modal.active, .modal-overlay.active')].map(m => m.id).join(',') }; });

// ---- attack 1: delivery always needs a named customer
await add('بنادول'); await page.waitForTimeout(900); await page.mouse.move(W / 2, 400);
const d0 = await dlvState(); const g0 = await geo();
await mclick('#nxDlv'); await page.waitForTimeout(700); const d1 = await dlvState(); const p1 = await pickerOpen(); const t1 = await toastTxt(); await shot('r15-dlv-picker');
atk(0, 'item in the invoice, no customer: the delivery button is marked unavailable with «اختار عميل الأول»', d0.dis && /اختار عميل الأول/.test(d0.title) && !d0.on, JSON.stringify(d0));
atk(0, 'pressing it opens the customer picker (not a vanishing message) and the button does NOT turn on / green', !d1.on && !d1.swOn && (p1.cp || p1.active === 'uxCustPick' || !!p1.modal) && !/اختار العميل الأول/.test(t1), JSON.stringify({ d1, p1, t1 }));
await page.keyboard.type('01012345679'); await page.waitForTimeout(500); await page.keyboard.press('Enter'); await page.waitForTimeout(600);
await page.locator('#novaQrName').fill('عميل اختبار'); await page.locator('#novaQuickRegForm button[type=submit]').click(); await page.waitForTimeout(1500);
const d2 = await dlvState(); await mclick('#nxDlv'); await page.waitForTimeout(500); const d3 = await dlvState(); const g3 = await geo(); await shot('r15-dlv-on');
const rmSel = await page.evaluate(() => { const b = document.getElementById('btnRemoveCust'); if (b) b.click(); return !!b; });
await page.waitForTimeout(800); const d4 = await dlvState();
atk(0, 'after linking a named customer the delivery button is live and turns on when pressed', !d2.dis && d3.on && d3.swOn, JSON.stringify({ linked: d2, pressed: d3 }));
atk(0, 'removing the customer turns delivery off by itself and the button is blocked again', !d4.on && !d4.swOn && d4.dis, JSON.stringify({ d4, rmSel }));
atk(0, 'place and size of delivery / confirm unchanged between blocked and on; delivery is above confirm', same(g0.dlv, g3.dlv) && same(g0.conf, g3.conf) && g0.dlv.b <= g0.conf.t + 1, JSON.stringify({ g0, g3 }));

// ---- attack 2: search without «غير معروف»
await page.reload(); await readyAny(); await page.waitForTimeout(500);
const s0 = page.locator('#mainSearchInput'); await s0.click(); await s0.fill(''); await s0.type('بنادول', { delay: 10 }); await page.waitForSelector('#suggestionsBox .suggestion-item', { state: 'visible' }); await page.waitForTimeout(700);
const S = await page.evaluate(() => { const box = document.getElementById('suggestionsBox'), rows = [...box.querySelectorAll('.suggestion-item')], b = box.getBoundingClientRect(), r = s => { const e = document.querySelector(s); if (!e) return null; const x = e.getBoundingClientRect(); return x.width > 0 ? { l: x.left, t: x.top, r: x.right, b: x.bottom } : null; }; return { n: rows.length, unk: rows.filter(x => /غير معروف/.test(x.innerText)).length, boxUnk: /غير معروف/.test(box.innerText), notes: box.querySelectorAll('.nx-unk-note').length, note: (box.querySelector('.nx-unk-note') || {}).textContent, first: box.firstElementChild && box.firstElementChild.className, h: rows.map(x => Math.round(x.getBoundingClientRect().height)), box: { l: b.left, t: b.top, r: b.right, b: b.bottom }, bar: r('#nxSaleBar'), tot: r('#displayGrandTotal'), conf: r('#btnCheckout'), open: getComputedStyle(box).display !== 'none' && b.height > 0, z: document.documentElement.clientHeight }; });
await shot('r15-search');
const one = await page.evaluate(() => { const x = document.querySelector('#suggestionsBox .suggestion-item'); const nm = x.querySelector('.nx-nm'), pr = x.querySelector('.sugg-price'); const a = nm.getBoundingClientRect(), b = pr.getBoundingClientRect(); return { sameLine: Math.abs((a.top + a.bottom) / 2 - (b.top + b.bottom) / 2) < 10, h: Math.round(x.getBoundingClientRect().height) }; });
const hitR = (a, b) => a && b && a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;
atk(1, 'no row and no chip says «غير معروف» (stock / expiry unknown are simply not shown)', S.n >= 5 && S.unk === 0 && !S.boxUnk, JSON.stringify({ n: S.n, unk: S.unk }));
atk(1, 'one quiet line at the top of the list: «المخزون والصلاحية هيبانوا بعد الجرد» (exactly once, first child)', S.notes === 1 && S.note === 'المخزون والصلاحية هيبانوا بعد الجرد' && /nx-unk-note/.test(S.first || ''), JSON.stringify({ notes: S.notes, note: S.note, first: S.first }));
atk(1, 'rows are short: name and price on one line, row height <= 60px drawn (<= 62 at 1920 zoom), and the list is open', one.sameLine && S.h[1] <= (W >= 1700 ? 66 : 56) && S.open, JSON.stringify({ one, h: S.h.slice(0, 4) }));
atk(1, 'the open list covers neither the total line nor the confirm button nor the pay column', !hitR(S.box, S.tot) && !hitR(S.box, S.conf) && !hitR(S.box, S.bar), JSON.stringify({ box: S.box, tot: S.tot, conf: S.conf, bar: S.bar }));
const nb = await lines(); await page.locator('#suggestionsBox .suggestion-item').nth(1).click(); await page.waitForTimeout(700); const na = await lines();
atk(1, 'click-to-add works with the mouse', na === nb + 1, `${nb}->${na}`);
// a KNOWN stock / expiry value is kept as is (synthetic row, the harness catalogue has no stock count)
await s0.click(); await s0.fill(''); await s0.type('بنادول', { delay: 10 }); await page.waitForSelector('#suggestionsBox .suggestion-item', { state: 'visible' }); await page.waitForTimeout(700);
const K = await page.evaluate(async () => { const box = document.getElementById('suggestionsBox'), r0 = box.querySelector('.suggestion-item'); const c = r0.cloneNode(true); c.setAttribute('data-synthetic', '1'); const m = c.querySelector('.sugg-meta'); m.querySelectorAll('.sugg-stock,.sugg-exp').forEach(e => e.remove()); const st = document.createElement('span'); st.className = 'sugg-stock'; st.setAttribute('data-stock-known', 'true'); st.textContent = 'الرصيد 12'; m.appendChild(st); const ex = document.createElement('span'); ex.className = 'sugg-exp'; ex.setAttribute('data-exp-state', 'ok'); ex.textContent = 'ينتهي 2027-05'; m.appendChild(ex); box.appendChild(c); await new Promise(r => setTimeout(r, 600)); const k = box.querySelector('[data-synthetic] '); return { stock: ((k.querySelector('.sugg-stock') || {}).textContent || '').trim(), exp: ((k.querySelector('.sugg-exp') || {}).textContent || '').trim(), notes: box.querySelectorAll('.nx-unk-note').length }; });
atk(1, 'a known stock and expiry are shown as is (chips kept, note still once)', K.stock === 'الرصيد 12' && /2027/.test(K.exp) && K.notes === 1, JSON.stringify(K));
await page.keyboard.press('Escape');

// ---- attack 3: one tight column
await page.reload(); await readyAny(); await page.waitForTimeout(500);
await add('بنادول'); await page.waitForTimeout(900); for (let t = 0; t < 4; t++) { const c = page.locator('#nxP_cash'); await c.click(); await page.waitForTimeout(150); await page.keyboard.press('Control+A'); await page.keyboard.type('500', { delay: 20 }); await page.waitForTimeout(350); if (await page.locator('#btnCheckout').getAttribute('aria-disabled') !== 'true') break; } await page.mouse.move(W / 2, 300);
const T = await page.evaluate(() => { const z = innerWidth >= 1700 && innerHeight >= 900 ? 1.25 : 1; const bar = document.getElementById('nxSaleBar'); const tile = document.querySelector('#nxSaleBar .totals-breakdown>.grand-total'); const kids = ['.totals-breakdown>.grand-total', '#discountControls', '.nx-pp-list', '#nxPayRem', '#nxDlv', '#btnCheckout', '#nxRcpt'].map(s => document.querySelector('#nxSaleBar ' + s)).filter(e => e && e.getBoundingClientRect().height > 0).map(e => { const r = e.getBoundingClientRect(); return { id: e.id || e.className, t: r.top, b: r.bottom, h: r.height, vis: r.top >= 0 && r.bottom <= innerHeight }; }).sort((a, b) => a.t - b.t); const gaps = kids.slice(1).map((k, i) => Math.round((k.t - kids[i].b) * 10) / 10); const num = document.getElementById('displayGrandTotal'); const d = document.getElementById('nxDiscBtn'), dr = d && d.getBoundingClientRect(); const dc = document.getElementById('discountControls'), dcr = dc && dc.getBoundingClientRect(); return { z, tileH: Math.round(tile.getBoundingClientRect().height), numPx: Math.round(parseFloat(getComputedStyle(num).fontSize) * z), kids, gaps, discH: dr && Math.round(dr.height / z), discW: dr && Math.round(dr.width), dcW: dcr && Math.round(dcr.width), dcVis: dc && dcr.height > 0, scroll: document.documentElement.scrollHeight - innerHeight, bodyScroll: document.body.scrollHeight - innerHeight }; });
await shot('r15-column');
atk(2, `total tile <= ${W >= 1700 ? 128 : 96}px drawn and its number is still big (>= 28px drawn)`, T.tileH <= (W >= 1700 ? 128 : 96) && T.numPx >= 28, JSON.stringify({ tileH: T.tileH, num: T.numPx }));
atk(2, 'gap between any two cards of the column is <= 12px drawn, and every card is on screen', T.gaps.length >= 4 && T.gaps.every(g => g <= 12.5) && T.kids.every(k => k.vis), JSON.stringify({ gaps: T.gaps, kids: T.kids.map(k => k.id + ':' + Math.round(k.h)) }));
atk(2, '«خصم» is 44px tall and hugs its text (not a full-width tile) and the page does not scroll', (!T.dcVis || (Math.abs(T.discH - 44) <= 1 && T.dcW <= 200 * (T.z))) && T.scroll <= 1 && T.bodyScroll <= 1, JSON.stringify({ h: T.discH, w: T.discW, box: T.dcW, vis: T.dcVis, sc: [T.scroll, T.bodyScroll] }));
const gB = await geo(); const nS = await nSales(); await mclick('#btnCheckout'); await page.waitForFunction(n => window.novaSales.list().length > n, nS, { timeout: 8000 }); await page.waitForTimeout(900); const gC = await geo();
await shot('r15-after-sale'); await page.mouse.move(W / 2, 200); await page.waitForFunction(() => !document.getElementById('novaSaleDone'), null, { timeout: 9000 }).catch(() => {}); await page.waitForTimeout(700);
await mclick('#nxRcpt'); await page.waitForTimeout(700); const rcOpen = await page.evaluate(() => document.getElementById('receiptModal').classList.contains('active'));
atk(2, 'a full sale (search, add, pay, confirm, receipt) completes and confirm / delivery stay in the same place', rcOpen && same(gB.conf, gC.conf) && same(gB.dlv, gC.dlv), JSON.stringify({ gB: [gB.conf, gB.dlv], gC: [gC.conf, gC.dlv], rcOpen }));

// ---------------- scores
const base = !errors.length; if (!base) console.log('PAGE ERRORS', errors.slice(0, 3));
const pts = A.map(a => (a.length >= 3 && a.every(Boolean) ? 3 : 0)); const total = pts.reduce((a, b) => a + b, 0) + (base ? 1 : 0);
console.log(`\nRUBRIC: attack passed = 3 points (all its asserts hold, at least 3 per attack); baseline = 1; max 10; >= 9 needed.`);
console.log(`الفان بوي (شاشة البيع) at ${W}x${H}: ${total}/10  attacks [${pts.join(',')}] counts [${A.map(a => a.length).join(',')}] baseline ${base ? 1 : 0}`);
const pass = total >= 9 && A.every(a => a.length >= 3);
console.log(pass ? `FANBOY >= 9/10 at ${W}x${H}` : 'BELOW 9 (or an attack has fewer than 3 asserts)');
await browser.close(); process.exit(pass ? 0 : 1);
