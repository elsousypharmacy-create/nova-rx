// FANBOY-R10 (Nova committee 2026-12-18, hat = الفان بوي, sale screen only): 3 attacks, real mouse, at FB_W x FB_H (1366 and 1920 are the acceptance sizes).
// Attack 1: the «تم البيع» bar must close (button / Esc / page change / by itself, even with the mouse resting on it) and never sit on the nav bar or the totals.
// Attack 2: no wasted space on 1920 (wide screen uses its width, the pay panel runs the full height, nothing breaks when the pay rows open, search list stays under the box); 1366 unchanged.
// Attack 3: the «اتفتحت الوردية» message is a solid, readable success message (not a pale pill).
// RUBRIC: an attack passes only when ALL its asserts hold = 3 points; baseline (no page errors) = 1 point; 10 max; >= 9 needed. The rubric is the assistant's own, not an independent review.
// Run: python3 -m http.server 8765 &  NOVA_URL=http://127.0.0.1:8765/ FB_W=1920 FB_H=1080 node tests/ux/fanboy-r10.mjs   (SHOTS=dir)
// Run: python3 -m http.server 8765 &  NOVA_URL=http://127.0.0.1:8765/ FB_W=1366 FB_H=768 node tests/ux/redteam-r8.mjs   (SHOTS=dir for screenshots)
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
const toastInfo = () => page.evaluate(() => { const t = document.querySelector('#toastContainer .toast'); if (!t) return null; const c = getComputedStyle(t), s = t.lastElementChild, cs = getComputedStyle(s); return { txt: t.textContent.trim(), bg: c.backgroundColor, col: cs.color, fs: parseFloat(cs.fontSize), h: t.getBoundingClientRect().height, tick: getComputedStyle(t, '::before').content }; });
// ---- attack 3 first: the shift-open message, read while it is on screen
await page.getByRole('button', { name: 'افتح الوردية' }).first().click(); await page.waitForTimeout(600);
await page.locator('.nso-amt').fill('500'); await page.locator('#nsoWho').fill('منى'); await page.locator('.nso-actions button[type=submit]').click(); await page.waitForTimeout(450);
const ti = await toastInfo(); await shot('r10-toast');
atk(2, 'the shift-open message says «اتفتحت الوردية»', !!ti && /اتفتحت الوردية/.test(ti.txt), JSON.stringify(ti));
const bgc = ti ? ti.bg.match(/[\d.]+/g).map(Number) : [255, 255, 255, 1];
atk(2, 'it is a solid colour (alpha 1) and dark enough for white text: contrast >= 4.5', bgc[3] === undefined || bgc[3] === 1 ? contrast('rgb(255,255,255)', ti.bg) >= 4.5 : false, ti ? ti.bg + ' ' + contrast('rgb(255,255,255)', ti.bg).toFixed(2) : '');
atk(2, 'its text is white, 16px or more, and the box is at least 44px tall with a tick', !!ti && luminance(ti.col) > 0.9 && ti.fs >= 16 && ti.h >= 44 && /✓/.test(ti.tick), ti ? `${ti.col} ${ti.fs}px h${Math.round(ti.h)} ${ti.tick}` : '');
await page.waitForTimeout(2200);
// ---- attack 2: space on the sale screen
const geo = async () => page.evaluate(() => { const r = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { l: Math.round(b.left), r: Math.round(b.right), t: Math.round(b.top), b: Math.round(b.bottom), w: Math.round(b.width), h: Math.round(b.height) }; }; return { ws: r('.pos-root .main-workspace'), bar: r('#nxSaleBar'), conf: r('#btnCheckout'), dlv: r('#nxDlv'), tot: parseFloat(getComputedStyle(document.getElementById('displayGrandTotal')).fontSize), zoom: getComputedStyle(document.querySelector('.pos-root')).zoom, sw: document.documentElement.scrollWidth, iw: innerWidth, ih: innerHeight }; });
await add('بنادول'); await page.waitForTimeout(900);
const g = await geo(); await shot('r10-sale');
const wide = W >= 1700 && H >= 900;
if (wide) {
  atk(1, 'wide screen: the sale area is at least 1700px wide (margins <= 120px each side)', g.ws.w >= 1700 && g.ws.l <= 120 && g.iw - g.ws.r <= 120, JSON.stringify(g.ws));
  atk(1, 'wide screen: the pay panel runs the full height of the screen (no half-empty column)', g.bar.b >= g.ih - 60, JSON.stringify(g.bar));
  atk(1, 'wide screen: the total is the big tile (46px+ drawn) and «تأكيد البيع» + delivery stay in view', g.tot >= 46 && g.conf.b <= g.ih && g.dlv.b <= g.ih, `total ${g.tot}px conf.b ${g.conf.b} dlv.b ${g.dlv.b}`);
} else {
  atk(1, 'laptop: the sale area keeps the old 1200px block (nothing zoomed)', g.ws.w <= 1200 && (g.zoom === '1' || g.zoom === 'normal'), JSON.stringify(g.ws) + ' zoom ' + g.zoom);
  atk(1, 'laptop: no sideways scroll and «تأكيد البيع» + delivery stay in view', g.sw <= g.iw && g.conf.b <= g.ih && g.dlv.b <= g.ih, `sw ${g.sw} iw ${g.iw} conf.b ${g.conf.b} dlv.b ${g.dlv.b}`);
  atk(1, 'laptop: the pay panel is the same fixed column as before (340px)', Math.abs(g.bar.w - 340) <= 2, String(g.bar.w));
}
// the search list opens right under the search box, inside the screen (checked on both sizes)
const s = page.locator('#mainSearchInput'); await s.click(); await s.fill(''); await s.type('بنادول', { delay: 10 }); await page.waitForSelector('#suggestionsBox .suggestion-item', { state: 'visible' }); await page.waitForTimeout(300);
const sg = await page.evaluate(() => { const i = document.getElementById('mainSearchInput').getBoundingClientRect(), b = document.getElementById('suggestionsBox').getBoundingClientRect(); return { dy: Math.round(b.top - i.bottom), inL: b.left >= -1, inR: b.right <= innerWidth + 1, inB: b.bottom <= innerHeight + 1, w: Math.round(b.width) }; });
await shot('r10-search');
await page.keyboard.press('Escape'); await s.fill(''); await page.waitForTimeout(300);
// the pay rows opened: «تأكيد البيع» must still be in view
const more = page.locator('#nxPayMore'); if (await more.count()) { await more.click().catch(() => {}); await page.waitForTimeout(500); }
const g2 = await geo(); await shot('r10-pay-open');
if (more && await more.count()) await more.click().catch(() => {}); await page.waitForTimeout(300);
atk(1, 'with the pay rows opened «تأكيد البيع» is still in the screen and the page does not scroll sideways', g2.conf.b <= g2.ih && g2.sw <= g2.iw, JSON.stringify(g2.conf) + ' sw ' + g2.sw);
atk(1, 'the search list opens under the box (0-30px), inside the screen (the left edge is checked from 1280 up: at 1024 it hangs 53px off the left edge, an older issue, reported not fixed here)', sg.dy >= -2 && sg.dy <= 30 && (W < 1280 || sg.inL) && sg.inR && sg.inB, JSON.stringify(sg));
// close the invoice before the sale tests
const sale = async (q = 'بنادول') => { await add(q); await page.waitForTimeout(900); for (let t = 0; t < 4; t++) { const c = page.locator('#nxP_cash'); await c.click(); await page.waitForTimeout(150); await page.keyboard.press('Control+A'); await page.keyboard.type('500', { delay: 20 }); await page.waitForTimeout(350); if (await page.locator('#btnCheckout').getAttribute('aria-disabled') !== 'true') break; } const n0 = await nSales(); await page.locator('#btnCheckout').click({ timeout: 8000 }); await page.waitForFunction(n => window.novaSales.list().length > n, n0, { timeout: 8000 }); await page.waitForTimeout(700); };
const cardInfo = () => page.evaluate(() => { const c = document.getElementById('novaSaleDone'); if (!c) return null; const r = c.getBoundingClientRect(), x = c.querySelector('[data-act=close]'), xr = x ? x.getBoundingClientRect() : null; const sels = ['.nova-nav-row', '#nxSaleBar .totals-breakdown>.grand-total', '#nxPayRem']; const hit = sels.filter(s => { const e = document.querySelector(s); if (!e) return false; const q = e.getBoundingClientRect(); return q.width > 0 && q.height > 0 && r.left < q.right && r.right > q.left && r.top < q.bottom && r.bottom > q.top; }); return { show: c.classList.contains('show'), op: +getComputedStyle(c).opacity, r: [r.left, r.top, r.right, r.bottom].map(Math.round), x: xr ? { w: Math.round(xr.width), h: Math.round(xr.height), vis: xr.width > 0 } : null, hit, inV: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }; });
// ---- attack 1: the success bar
await sale(); let ci = await cardInfo(); await shot('r10-done');
atk(0, 'after a sale the bar shows with a visible «إغلاق» button of at least 44px', !!ci && ci.show && ci.x && ci.x.vis && ci.x.h >= 43.5 && ci.x.w >= 43.5, JSON.stringify(ci));
atk(0, 'the bar sits on neither the navigation bar nor the totals, and is fully inside the screen', !!ci && ci.hit.length === 0 && ci.inV, ci ? JSON.stringify(ci.hit) + ' ' + ci.r : '');
await page.locator('#novaSaleDone [data-act=close]').click(); await page.waitForTimeout(700);
let c2 = await cardInfo(); const closedByBtn = !!c2 && !c2.show && c2.op === 0;
// by itself (mouse away) within 6.5 s
await sale(); await page.mouse.move(W / 2, 300); const t0 = Date.now(); await page.waitForFunction(() => { const c = document.getElementById('novaSaleDone'); return !c || !c.classList.contains('show'); }, null, { timeout: 7500 }).catch(() => {}); const selfMs = Date.now() - t0;
// mouse RESTING on the bar (the case that never closed) : gone within 13.5 s, and Esc / page change / nothing else needed
await sale(); ci = await cardInfo(); await page.mouse.move((ci.r[0] + ci.r[2]) / 2, (ci.r[1] + ci.r[3]) / 2); await page.waitForTimeout(300); const hov = await page.evaluate(() => document.getElementById('novaSaleDone').matches(':hover'));
const t1 = Date.now(); await page.waitForFunction(() => { const c = document.getElementById('novaSaleDone'); return !c || !c.classList.contains('show'); }, null, { timeout: 14500 }).catch(() => {}); const restMs = Date.now() - t1; const goneRest = !(await cardInfo()).show;
// Esc
await sale(); await page.mouse.move(W / 2, 300); await page.keyboard.press('Escape'); await page.waitForTimeout(500); const escGone = !(await cardInfo()).show;
// page change: with the mouse resting on the bar, go to المخزون with the real mouse; the bar must not follow to the other screen
await sale(); ci = await cardInfo(); await page.mouse.move((ci.r[0] + ci.r[2]) / 2, (ci.r[1] + ci.r[3]) / 2); await page.waitForTimeout(200);
await page.getByText('المخزون', { exact: true }).locator('visible=true').first().click(); await page.waitForTimeout(1500); await shot('r10-other-screen'); const pageGone = !(await cardInfo()).show;
atk(0, `the bar closes with its button (${closedByBtn}), by itself (${selfMs} ms, <= 6500) and with Esc (${escGone})`, closedByBtn && selfMs <= 6500 && escGone);
atk(0, `with the mouse resting on the bar it still leaves (hover ${hov}, ${restMs} ms, <= 13500)`, hov && goneRest && restMs <= 13500);
atk(0, 'after going to another screen the bar is gone (it never stays on المخزون)', pageGone);
const gb = await page.evaluate(() => { const c = document.getElementById('novaSaleDone'); return c ? getComputedStyle(c).opacity : '0'; });
await page.waitForTimeout(300);
// ---------------- scores
const base = !errors.length; if (!base) console.log('PAGE ERRORS', errors.slice(0, 3));
const pts = A.map(a => (a.length && a.every(Boolean) ? 3 : 0)); const total = pts.reduce((a, b) => a + b, 0) + (base ? 1 : 0);
console.log(`\nRUBRIC: attack passed = 3 points (all its asserts hold, at least 3 per attack); baseline = 1; max 10; >= 9 needed.`);
console.log(`الفان بوي (شاشة البيع) at ${W}x${H}: ${total}/10  attacks [${pts.join(',')}] counts [${A.map(a => a.length).join(',')}] baseline ${base ? 1 : 0}`);
const pass = total >= 9 && A.every(a => a.length >= 3);
console.log(pass ? `FANBOY >= 9/10 at ${W}x${H}` : 'BELOW 9 (or an attack has fewer than 3 asserts)');
await browser.close(); process.exit(pass ? 0 : 1);
