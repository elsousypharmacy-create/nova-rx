// FANBOY-R10 + R11 (Nova committee 2026-12-18, hat = الفان بوي, sale screen only): real mouse, at FB_W x FB_H (1366 and 1920 are the acceptance sizes).
// Attack 1 (R11): «تأكيد البيع» (and the delivery switch) fully inside the window, no scrolling, at every window height a 1920 screen really gives (1080, 960, 937, 900), also with the pay rows opened;
//           and the R10 space rules (1920 uses its width; laptops unchanged; search list under its box).
// Attack 2 (R11): the shift-open message is clearly readable (white on dark green, contrast >= 7, 18px+), 80px+ above the bottom edge, whole inside the window, not on the pay column / nav / search box.
// Attack 3 (R11 + R10): the «تم البيع» card is gone within 5 s even with the mouse resting on it, never covers the pay column / confirm button / nav, and still closes with its button / Esc / page change.
// RUBRIC: an attack passes only when ALL its asserts hold = 3 points; baseline (no page errors) = 1 point; 10 max; >= 9 needed. The rubric is the assistant's own, not an independent review.
// Run: python3 -m http.server 8765 &  NOVA_URL=http://127.0.0.1:8765/ FB_W=1920 FB_H=1080 node tests/ux/fanboy-r10.mjs   (SHOTS=dir)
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
// ---- attack 2: the shift-open message, read while it is on screen (the whole run starts with the shift closed)
await page.getByRole('button', { name: 'افتح الوردية' }).first().click(); await page.waitForTimeout(600);
await page.locator('.nso-amt').fill('500'); await page.locator('#nsoWho').fill('منى'); await page.locator('.nso-actions button[type=submit]').click(); await page.waitForTimeout(700);
const ti = await page.evaluate(() => { const t = document.querySelector('#toastContainer .toast'); if (!t) return null; const c = getComputedStyle(t), s = t.lastElementChild, cs = getComputedStyle(s), r = t.getBoundingClientRect(); return { txt: t.textContent.trim(), bg: c.backgroundColor, col: cs.color, fs: parseFloat(cs.fontSize), op: +c.opacity, r: { l: r.left, t: r.top, r: r.right, b: r.bottom }, ih: innerHeight, iw: innerWidth }; });
await shot('r11-toast');
const nav = await rectOf('.nova-nav-row'), bar = await rectOf('#nxSaleBar'), srch = await rectOf('#mainSearchInput');
atk(1, 'the message says «اتفتحت الوردية», fully opaque, white text 18px or more on a solid dark green with contrast >= 7', !!ti && /اتفتحت الوردية/.test(ti.txt) && ti.op === 1 && luminance(ti.col) > 0.9 && ti.fs >= 18 && contrast('rgb(255,255,255)', ti.bg) >= 7, ti ? `${ti.bg} ${contrast('rgb(255,255,255)', ti.bg).toFixed(2)} ${ti.fs}px op ${ti.op}` : 'no toast');
atk(1, 'it is wholly inside the window and at least 80px above the bottom edge', !!ti && ti.r.l >= 0 && ti.r.r <= ti.iw && ti.r.t >= 0 && ti.r.b <= ti.ih - 80, ti ? JSON.stringify(ti.r) + ' ih ' + ti.ih : '');
atk(1, 'it sits on neither the pay column, the navigation bar nor the search box', !!ti && !hit(ti.r, bar) && !hit(ti.r, nav) && !hit(ti.r, srch), JSON.stringify([bar, nav, srch].map(x => x && [x.l, x.t, x.r, x.b].map(Math.round))));
await page.waitForTimeout(2500);

// ---- attack 1: confirm fully visible at every window height a screen of this width gives
const geo = () => page.evaluate(() => { const r = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { l: Math.round(b.left), r: Math.round(b.right), t: Math.round(b.top), b: Math.round(b.bottom), w: Math.round(b.width), h: Math.round(b.height) }; }; return { ws: r('.pos-root .main-workspace'), bar: r('#nxSaleBar'), conf: r('#btnCheckout'), dlv: r('#nxDlv'), tot: parseFloat(getComputedStyle(document.getElementById('displayGrandTotal')).fontSize), zoom: getComputedStyle(document.querySelector('.pos-root')).zoom, sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight, iw: innerWidth, ih: innerHeight }; });
await add('بنادول'); await page.waitForTimeout(900);
const heights = W >= 1700 ? [1080, 960, 937, 900] : [H];
const fit = []; let openMore = false;
for (const h of heights) {
  await page.setViewportSize({ width: W, height: h }); await page.waitForTimeout(700);
  let g = await geo(); const okA = g.conf && g.dlv && g.conf.t >= 0 && g.conf.b <= g.ih && g.dlv.b <= g.ih && g.sh <= g.ih && g.sw <= g.iw;
  await shot('r11-confirm-' + h);
  const more = page.locator('#nxPayMore'); if (await more.count()) { await more.click().catch(() => {}); await page.waitForTimeout(500); openMore = true; }
  const g2 = await geo(); const okB = g2.conf && g2.conf.t >= 0 && g2.conf.b <= g2.ih && g2.dlv.b <= g2.ih && g2.sh <= g2.ih;
  await shot('r11-confirm-open-' + h);
  if (await more.count()) await more.click().catch(() => {}); await page.waitForTimeout(300);
  fit.push([h, okA, okB, g.conf && g.conf.b, g.dlv && g.dlv.b]);
}
await page.setViewportSize({ width: W, height: H }); await page.waitForTimeout(700);
atk(0, 'the «تأكيد البيع» button and the delivery switch are fully inside the window, page not scrolling, at every height ' + heights.join('/'), fit.every(f => f[1]), JSON.stringify(fit.map(f => [f[0], f[1], f[3], f[4]])));
atk(0, 'the same with the pay rows opened (nothing pushed below the window)', fit.every(f => f[2]), JSON.stringify(fit.map(f => [f[0], f[2]])));
const g = await geo(); await shot('r10-sale');
const wide = W >= 1700 && H >= 900;
if (wide) atk(0, 'wide screen keeps the R10 layout (R14: 1625px work area), pay panel full height, big total tile', g.ws.w >= 1600 && g.ws.l <= 160 && g.bar.b >= g.ih - 60 && g.tot >= 46, JSON.stringify(g.ws) + ' bar.b ' + g.bar.b + ' tot ' + g.tot);
else atk(0, 'laptop keeps the old 1200px block and the 340px pay column (nothing zoomed)', g.ws.w <= 1200 && Math.abs(g.bar.w - 340) <= 2 && (g.zoom === '1' || g.zoom === 'normal') && g.conf.b <= g.ih, JSON.stringify(g.ws) + ' bar.w ' + g.bar.w + ' zoom ' + g.zoom);
const s = page.locator('#mainSearchInput'); await s.click(); await s.fill(''); await s.type('بنادول', { delay: 10 }); await page.waitForSelector('#suggestionsBox .suggestion-item', { state: 'visible' }); await page.waitForTimeout(300);
const sg = await page.evaluate(() => { const i = document.getElementById('mainSearchInput').getBoundingClientRect(), b = document.getElementById('suggestionsBox').getBoundingClientRect(); return { dy: Math.round(b.top - i.bottom), inL: b.left >= -1, inR: b.right <= innerWidth + 1, inB: b.bottom <= innerHeight + 1 }; });
await shot('r10-search'); await page.keyboard.press('Escape'); await s.fill(''); await page.waitForTimeout(300);
atk(0, 'the search list opens under its box, inside the window (left edge checked from 1280 up; at 1024 it hangs 53px off the left edge: an older issue, reported not fixed)', sg.dy >= -2 && sg.dy <= 30 && (W < 1280 || sg.inL) && sg.inR && sg.inB, JSON.stringify(sg));

// ---- attack 3: the sale card
const sale = async (q = 'بنادول') => { await add(q); await page.waitForTimeout(900); for (let t = 0; t < 4; t++) { const c = page.locator('#nxP_cash'); await c.click(); await page.waitForTimeout(150); await page.keyboard.press('Control+A'); await page.keyboard.type('500', { delay: 20 }); await page.waitForTimeout(350); if (await page.locator('#btnCheckout').getAttribute('aria-disabled') !== 'true') break; } const n0 = await nSales(); await page.locator('#btnCheckout').click({ timeout: 8000 }); await page.waitForFunction(n => window.novaSales.list().length > n, n0, { timeout: 8000 }); await page.waitForTimeout(250); };
// in-page stopwatch: when the card got «show» and when it lost it
await page.evaluate(() => { window.__sd = { on: 0, off: 0 }; const c = () => document.getElementById('novaSaleDone'); const tick = () => { const e = c(); if (!e) return; const s = e.classList.contains('show'); if (s && !window.__sd.on) { window.__sd.on = performance.now(); window.__sd.off = 0; } if (!s && window.__sd.on && !window.__sd.off) window.__sd.off = performance.now(); }; setInterval(tick, 20); window.__sdReset = () => { window.__sd = { on: 0, off: 0 }; }; });
const cardInfo = () => page.evaluate(() => { const c = document.getElementById('novaSaleDone'); if (!c) return null; const r = c.getBoundingClientRect(), x = c.querySelector('[data-act=close]'), xr = x ? x.getBoundingClientRect() : null; const q = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return b.width > 0 ? { l: b.left, t: b.top, r: b.right, b: b.bottom } : null; }; const cr = { l: r.left, t: r.top, r: r.right, b: r.bottom }; const ov = ['#nxSaleBar', '#btnCheckout', '#nxDlv', '.nova-nav-row'].filter(s => { const o = q(s); return o && cr.l < o.r && cr.r > o.l && cr.t < o.b && cr.b > o.t; }); return { show: c.classList.contains('show'), op: +getComputedStyle(c).opacity, r: [r.left, r.top, r.right, r.bottom].map(Math.round), x: xr ? { w: Math.round(xr.width), h: Math.round(xr.height) } : null, ov, inV: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }; });
const life = async () => { await page.waitForFunction(() => window.__sd.off > 0, null, { timeout: 9000 }).catch(() => {}); return page.evaluate(() => Math.round(window.__sd.off - window.__sd.on)); };
// (a) mouse away
await page.evaluate(() => window.__sdReset()); await sale(); await page.mouse.move(W / 2, 200); let ci = await cardInfo(); await shot('r10-done');
const lifeAway = await life();
// (b) mouse RESTING on the card
await page.evaluate(() => window.__sdReset()); await sale(); ci = await cardInfo(); const covB = ci.ov; await page.mouse.move((ci.r[0] + ci.r[2]) / 2, (ci.r[1] + ci.r[3]) / 2); await page.waitForTimeout(250);
const hov = await page.evaluate(() => document.getElementById('novaSaleDone').matches(':hover')); const lifeRest = await life();
atk(2, `the card is gone within 5 s of showing: mouse away ${lifeAway} ms, mouse resting on it ${lifeRest} ms (hover ${hov})`, lifeAway > 0 && lifeAway <= 5000 && hov && lifeRest > 0 && lifeRest <= 5000);
await page.evaluate(() => window.__sdReset()); await sale(); ci = await cardInfo();
atk(2, 'the card covers neither the pay column, «تأكيد البيع», the delivery switch nor the navigation bar, and is wholly inside the window', !!ci && ci.ov.length === 0 && covB.length === 0 && ci.inV, ci ? JSON.stringify(ci.ov) + ' ' + ci.r : '');
await page.locator('#novaSaleDone [data-act=close]').click(); await page.waitForTimeout(700); const byBtn = !((await cardInfo()) || {}).show;
await sale(); await page.mouse.move(W / 2, 200); await page.keyboard.press('Escape'); await page.waitForTimeout(500); const byEsc = !((await cardInfo()) || {}).show;
await sale(); ci = await cardInfo(); await page.getByText('المخزون', { exact: true }).locator('visible=true').first().click(); await page.waitForTimeout(1500); await shot('r10-other-screen'); const byPage = !((await cardInfo()) || {}).show;
atk(2, `it still closes with its button (${byBtn}, ${ci.x ? ci.x.w + 'x' + ci.x.h : 'no button'}), with Esc (${byEsc}) and when the page changes (${byPage})`, byBtn && byEsc && byPage && ci.x && ci.x.h >= 43.5);

// ---------------- scores
const base = !errors.length; if (!base) console.log('PAGE ERRORS', errors.slice(0, 3));
const pts = A.map(a => (a.length >= 3 && a.every(Boolean) ? 3 : 0)); const total = pts.reduce((a, b) => a + b, 0) + (base ? 1 : 0);
console.log(`\nRUBRIC: attack passed = 3 points (all its asserts hold, at least 3 per attack); baseline = 1; max 10; >= 9 needed.`);
console.log(`الفان بوي (شاشة البيع) at ${W}x${H}: ${total}/10  attacks [${pts.join(',')}] counts [${A.map(a => a.length).join(',')}] baseline ${base ? 1 : 0}`);
const pass = total >= 9 && A.every(a => a.length >= 3);
console.log(pass ? `FANBOY >= 9/10 at ${W}x${H}` : 'BELOW 9 (or an attack has fewer than 3 asserts)');
await browser.close(); process.exit(pass ? 0 : 1);
