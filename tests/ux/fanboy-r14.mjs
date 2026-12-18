// SUPERSEDED in part by fanboy-r15 (Nova 6th verdict): delivery now ALWAYS needs a named customer, so attack 1 here (item without customer = live delivery) no longer matches the page; run fanboy-r15 for that rule.
// FANBOY-R14 (Nova committee 5th verdict 7.5/10, hat = الفان بوي, sale screen only): real mouse + keyboard at FB_W x FB_H (1366 and 1920 are the acceptance sizes).
// Attack 1: the blocked «توصيل للعميل» row looks like another kind of control (dashed grey frame, no switch, grey fill) with its reason written beside the name (nothing cut), while the live row is unchanged.
// Attack 2: the receipt window has ONE print button: the first press prints the original, the next presses print marked copies, the second button is gone, a receipt that was printed before opens as a copy.
// Attack 3: less dead space and a shorter mouse path: on 1920 the empty strip left of the item rows is <= 430px (was 544) and the work area is narrower; the pay rows, summary, delivery and confirm are one group with no gap inside it, so cash box -> confirm is <= 300px (was 382 at 960).
// RUBRIC: an attack passes only when ALL its asserts hold = 3 points; baseline (no page errors) = 1 point; 10 max; >= 9 needed. The rubric is the assistant's own, not an independent review.
// Run: python3 -m http.server 8765 &  NOVA_URL=http://127.0.0.1:8765/ FB_W=1920 FB_H=1080 node tests/ux/fanboy-r14.mjs   (SHOTS=dir)
// Run: python3 -m http.server 8765 &  NOVA_URL=http://127.0.0.1:8765/ FB_W=1920 FB_H=1080 node tests/ux/fanboy-r13.mjs   (SHOTS=dir)
// Run: python3 -m http.server 8765 &  NOVA_URL=http://127.0.0.1:8765/ FB_W=1920 FB_H=1080 node tests/ux/fanboy-r12.mjs   (SHOTS=dir)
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


const mclick = async sel => { const b = await page.locator(sel).boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); };
const sale = async (q = 'بنادول') => { await add(q); await page.waitForTimeout(900); for (let t = 0; t < 4; t++) { const c = page.locator('#nxP_cash'); await c.click(); await page.waitForTimeout(150); await page.keyboard.press('Control+A'); await page.keyboard.type('500', { delay: 20 }); await page.waitForTimeout(350); if (await page.locator('#btnCheckout').getAttribute('aria-disabled') !== 'true') break; } const n0 = await nSales(); await page.locator('#btnCheckout').click({ timeout: 8000 }); await page.waitForFunction(n => window.novaSales.list().length > n, n0, { timeout: 8000 }); await page.waitForTimeout(250); };
const wide = W >= 1700 && H >= 900;

// ---- attack 1: the blocked delivery row
const rowInfo = () => page.evaluate(() => { const k = document.getElementById('nxDlv'), c = getComputedStyle(k), a = getComputedStyle(k, '::after'), sw = k.querySelector('i'), sp = k.querySelector('span'), r = k.getBoundingClientRect(), s = sp.getBoundingClientRect(); return { blocked: k.classList.contains('nx-blocked'), why: k.getAttribute('data-why'), after: a.content, afterBg: a.backgroundColor, afterCol: a.color, afterDisp: a.display, bg: c.backgroundColor, bd: c.borderTopStyle + ' ' + c.borderTopColor, col: c.color, sw: sw ? getComputedStyle(sw).display : 'none', h: Math.round(r.height), w: Math.round(r.width), cut: k.scrollWidth > k.clientWidth + 1, spanH: Math.round(s.height), spanR: Math.round(s.right), rowL: Math.round(r.left) }; });
await page.mouse.move(W / 2, 300); const bl = await rowInfo(); await shot('r14-dlv-blocked');
await add('بنادول'); await page.waitForTimeout(900); const lv = await rowInfo(); await shot('r14-dlv-live');
const blText = /ضيف صنف أو عميل/.test(bl.after) && bl.after.includes('ضيف صنف');
atk(0, 'the blocked row writes what to do beside the name («ضيف صنف أو عميل»), on a visible amber note, and the live row has no note', blText && bl.afterDisp !== 'none' && !!bl.why && !lv.why && lv.after === 'none', JSON.stringify([bl.after, bl.afterBg, lv.after]));
atk(0, 'the blocked row is plainly another kind of control: dashed frame, grey fill, no switch; the live row is white with a solid frame and a switch', /dashed/.test(bl.bd) && bl.bg !== lv.bg && bl.sw === 'none' && /solid|none/.test(lv.bd) && lv.sw !== 'none', JSON.stringify([bl.bd, bl.bg, bl.sw, lv.bd, lv.bg, lv.sw]));
atk(0, 'nothing is cut or wrapped (name on one line, row not overflowing) and the row keeps the live row\'s height and width; note text contrast >= 4.5', !bl.cut && bl.spanH <= 44 && bl.h === lv.h && bl.w === lv.w && contrast(bl.afterCol, bl.afterBg) >= 4.5, JSON.stringify([bl.cut, bl.spanH, bl.h, lv.h, bl.w, lv.w, bl.afterCol, bl.afterBg]));

// ---- attack 2: one print button
await page.reload(); await readyAny(); await page.waitForTimeout(500);
await page.evaluate(() => { window.__pc = { print: 0, reprint: 0 }; const R = window.novaReceipt, p = R.print, r = R.reprint; R.print = () => { window.__pc.print++; return p(); }; R.reprint = () => { window.__pc.reprint++; return r(); }; });
await sale(); await page.mouse.move(W / 2, 200); await page.waitForFunction(() => !document.getElementById('novaSaleDone'), null, { timeout: 9000 }).catch(() => {}); await page.waitForTimeout(500);
await mclick('#nxRcpt'); await page.waitForTimeout(900); await shot('r14-receipt-window');
const rw = await page.evaluate(() => { const vis = e => e.getClientRects().length > 0 && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden'; const bs = [...document.querySelectorAll('#receiptModal .modal-footer button, #receiptModal .nx-rc4 button')].filter(vis); const names = bs.map(b => b.innerText.trim()); const pr = bs.filter(b => /طباعة|Print/i.test(b.innerText)); const p1 = document.getElementById('btnPrintReceiptBtn'), c = getComputedStyle(p1); return { names, prints: pr.map(b => b.innerText.trim()), reprintShown: vis(document.getElementById('btnReprintReceipt')), pBg: c.backgroundColor, pH: Math.round(p1.getBoundingClientRect().height), copyBanner: !!document.querySelector('#receiptSlipContent [data-receipt-copy]') }; });
atk(1, 'the receipt window shows exactly ONE print button («طباعة», green, 44px+), the «إعادة طباعة نسخة» button is gone', rw.prints.length === 1 && /^طباعة$/.test(rw.prints[0]) && !rw.reprintShown && /21, 122, 61/.test(rw.pBg) && rw.pH >= 43.5, JSON.stringify(rw));
await page.keyboard.press('Escape'); await page.waitForTimeout(500); if (await page.evaluate(() => document.getElementById('receiptModal').classList.contains('active'))) await page.locator('#btnCloseReceipt').click(); await page.waitForTimeout(500);
// a sale that was never printed (synthetic number): the first press prints the original, the next ones marked copies
await page.evaluate(() => { window.__pc = { print: 0, reprint: 0 }; const x = { ...window.novaSales.list().slice(-1)[0], number: 'S-R14-NEW' }; window.novaReceipt.open(x, { copy: false, fromCheckout: false }); });
await page.waitForTimeout(700);
const snap1 = () => page.evaluate(() => ({ c: { ...window.__pc }, copy: !!document.querySelector('#receiptSlipContent [data-receipt-copy]'), txt: (document.querySelector('#receiptSlipContent [data-receipt-copy]') || {}).textContent || '' }));
const p0 = await snap1(); await mclick('#btnPrintReceiptBtn'); await page.waitForTimeout(700); const p1 = await snap1();
await mclick('#btnPrintReceiptBtn'); await page.waitForTimeout(700); const p2 = await snap1();
await mclick('#btnPrintReceiptBtn'); await page.waitForTimeout(700); const p3 = await snap1(); await shot('r14-receipt-copy');
atk(1, 'a never-printed receipt: press 1 prints the original (no banner), press 2 a marked copy («نسخة مكررة»), press 3 copy #2', !p0.copy && p1.c.print === 1 && p1.c.reprint === 0 && !p1.copy && p2.c.reprint === 1 && p2.copy && /نسخة مكررة/.test(p2.txt) && p3.c.reprint === 2 && /#2/.test(p3.txt), JSON.stringify([p0, p1, p2, p3]));
await page.keyboard.press('Escape'); await page.waitForTimeout(500); if (await page.evaluate(() => document.getElementById('receiptModal').classList.contains('active'))) await page.locator('#btnCloseReceipt').click(); await page.waitForTimeout(500);
await page.evaluate(() => { window.__pc = { print: 0, reprint: 0 }; });
await mclick('#nxRcpt'); await page.waitForTimeout(900); const again = await page.evaluate(() => !!document.querySelector('#receiptSlipContent [data-receipt-copy]'));
await mclick('#btnPrintReceiptBtn'); await page.waitForTimeout(700); const p4 = await page.evaluate(() => ({ ...window.__pc }));
atk(1, 'the last sale (printed at confirm) opens as a copy and its one print button prints a marked copy, never a second original', again && p4.reprint === 1 && p4.print === 0, JSON.stringify([again, p4]));
await page.keyboard.press('Escape'); await page.waitForTimeout(500); if (await page.evaluate(() => document.getElementById('receiptModal').classList.contains('active'))) await page.locator('#btnCloseReceipt').click(); await page.waitForTimeout(500);

// ---- attack 3: dead space and mouse path
const lay = () => page.evaluate(() => { const r = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return b.width > 0 ? { l: Math.round(b.left), r: Math.round(b.right), t: Math.round(b.top), b: Math.round(b.bottom), w: Math.round(b.width), h: Math.round(b.height), cy: Math.round((b.top + b.bottom) / 2) } : null; }; return { ws: r('.main-workspace'), tc: r('.table-container'), tr: r('#invoiceTableBody tr[data-id]'), cash: r('#nxP_cash'), conf: r('#btnCheckout'), list: r('#nxSaleBar .nx-pp-list'), rem: r('#nxPayRem'), tile: r('#nxSaleBar .grand-total'), disc: r('#nxDiscBtn') || r('#discountControls'), ih: innerHeight, iw: innerWidth, sh: document.documentElement.scrollHeight }; });
await add('بنادول'); await page.waitForTimeout(900);
const heights = wide ? [1080, 960, 937, 900] : [H]; const res = [];
for (const h of heights) { await page.setViewportSize({ width: W, height: h }); await page.waitForTimeout(700); const g = await lay(); res.push([h, g]); await shot('r14-layout-' + h); }
await page.setViewportSize({ width: W, height: H }); await page.waitForTimeout(600);
const gm = res.find(x => x[0] === H || x[0] === 960)[1]; const dead = gm.tc.w - gm.tr.w;
if (wide) atk(2, `empty strip left of the item rows is ${dead}px (was 544) and the work area is ${gm.ws.w}px wide (was 1750)`, dead <= 430 && gm.ws.w <= 1650 && gm.ws.w >= 1500, JSON.stringify([gm.tc, gm.tr, gm.ws])); else atk(2, 'laptop keeps its 1200px block and 340px pay column (nothing zoomed)', gm.ws.w <= 1200 && gm.conf.b <= gm.ih, JSON.stringify([gm.ws, gm.conf]));
atk(2, 'the pay rows, summary, delivery and confirm are one group: no gap over 30px inside it, at ' + heights.join('/'), res.every(([h, g]) => g.rem.t - g.list.b <= 30), JSON.stringify(res.map(([h, g]) => [h, g.rem.t - g.list.b])));
atk(2, wide ? 'cash box -> confirm button is 300px or less at every height (was 382 at 960), nothing pushed off the window' : 'cash box -> confirm button stays inside the window with no page scroll', res.every(([h, g]) => (!wide || g.conf.cy - g.cash.cy <= 300) && g.conf.b <= g.ih && g.sh <= g.ih), JSON.stringify(res.map(([h, g]) => [h, g.conf.cy - g.cash.cy, g.conf.b, g.sh])));

// ---------------- scores
const base = !errors.length; if (!base) console.log('PAGE ERRORS', errors.slice(0, 3));
const pts = A.map(a => (a.length >= 3 && a.every(Boolean) ? 3 : 0)); const total = pts.reduce((a, b) => a + b, 0) + (base ? 1 : 0);
console.log(`\nRUBRIC: attack passed = 3 points (all its asserts hold, at least 3 per attack); baseline = 1; max 10; >= 9 needed.`);
console.log(`الفان بوي (شاشة البيع) at ${W}x${H}: ${total}/10  attacks [${pts.join(',')}] counts [${A.map(a => a.length).join(',')}] baseline ${base ? 1 : 0}`);
const pass = total >= 9 && A.every(a => a.length >= 3);
console.log(pass ? `FANBOY >= 9/10 at ${W}x${H}` : 'BELOW 9 (or an attack has fewer than 3 asserts)');
await browser.close(); process.exit(pass ? 0 : 1);
