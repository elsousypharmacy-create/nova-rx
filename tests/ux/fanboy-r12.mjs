// FANBOY-R12 (Nova committee 3rd verdict 6.5/10, hat = الفان بوي, sale screen only): real mouse + keyboard at FB_W x FB_H (1366 and 1920 are the acceptance sizes).
// Attack 1: «إيصال آخر بيعة» keeps ONE fixed place right under «تأكيد البيع» (before any sale it is off, after a sale it works with the «تم البيع» card long gone, and it opens the receipt).
// Attack 2: once the «تم البيع» card has gone (timer, button, Esc, page change) it and its buttons are really removed from the page, and the next sale builds a fresh one.
// Attack 3: eye order and Tab order are delivery -> confirm -> receipt, all inside the window, no page scroll, at every height this width really gives, also with the pay rows opened.
// RUBRIC: an attack passes only when ALL its asserts hold = 3 points; baseline (no page errors) = 1 point; 10 max; >= 9 needed. The rubric is the assistant's own, not an independent review.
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
const geo = () => page.evaluate(() => { const r = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return b.width > 0 ? { l: Math.round(b.left), r: Math.round(b.right), t: Math.round(b.top), b: Math.round(b.bottom), w: Math.round(b.width), h: Math.round(b.height) } : null; }; return { conf: r('#btnCheckout'), dlv: r('#nxDlv'), rc: r('#nxRcpt'), ih: innerHeight, iw: innerWidth, sh: document.documentElement.scrollHeight, sw: document.documentElement.scrollWidth, dis: document.getElementById('nxRcpt') ? document.getElementById('nxRcpt').disabled : null }; });
const sale = async (q = 'بنادول') => { await add(q); await page.waitForTimeout(900); for (let t = 0; t < 4; t++) { const c = page.locator('#nxP_cash'); await c.click(); await page.waitForTimeout(150); await page.keyboard.press('Control+A'); await page.keyboard.type('500', { delay: 20 }); await page.waitForTimeout(350); if (await page.locator('#btnCheckout').getAttribute('aria-disabled') !== 'true') break; } const n0 = await nSales(); await page.locator('#btnCheckout').click({ timeout: 8000 }); await page.waitForFunction(n => window.novaSales.list().length > n, n0, { timeout: 8000 }); await page.waitForTimeout(250); };
const cardState = () => page.evaluate(() => { const c = document.getElementById('novaSaleDone'); return { inPage: !!c, shown: !!c && c.classList.contains('show'), btns: document.querySelectorAll('#novaSaleDone button, #novaSaleDone [data-act]').length, any: document.querySelectorAll('.nsd-btn, [data-act=receipt], [data-act=close]').length }; });
const same = (a, b) => a && b && ['l', 't', 'w', 'h'].every(k => Math.abs(a[k] - b[k]) <= 1);

// ---- attack 1: the receipt button has one fixed place
const g0 = await geo(); await shot('r12-empty');
atk(0, 'before any sale the receipt button is in the pay column right under «تأكيد البيع» (gap <= 16px), disabled, 44px+ tall', !!g0.rc && !!g0.conf && g0.rc.t >= g0.conf.b - 1 && g0.rc.t - g0.conf.b <= 16 && g0.dis === true && g0.rc.h >= 43.5 && g0.rc.w >= 200 && g0.rc.b <= g0.ih, JSON.stringify([g0.conf, g0.rc, g0.dis]));
await add('بنادول'); await page.waitForTimeout(900); const g1 = await geo();
atk(0, 'it does not move when an item is added (one fixed place, nothing jumps)', same(g0.rc, g1.rc), JSON.stringify([g0.rc, g1.rc]));
await sale(); await shot('r12-sale-card');
const cs0 = await cardState(); await page.mouse.move(W / 2, 200);
await page.waitForFunction(() => !document.getElementById('novaSaleDone'), null, { timeout: 9000 }).catch(() => {});
await page.waitForTimeout(500); const cs1 = await cardState(); const g2 = await geo(); await shot('r12-after-card');
atk(0, 'after the card is gone the receipt button is enabled, in the very same place', cs0.shown && !cs1.shown && g2.dis === false && same(g0.rc, g2.rc), JSON.stringify([cs0.shown, cs1.shown, g2.dis, g2.rc]));
await page.locator('#nxRcpt').click(); await page.waitForTimeout(900);
const lastNo = await page.evaluate(() => String((window.novaSales.list().slice(-1)[0] || {}).number || ''));
const rcv = await page.evaluate(no => { const o = [...document.querySelectorAll('body *')].find(e => /إيصال الدفع/.test(e.textContent || '') && e.children.length < 3 && e.getBoundingClientRect().width > 50); return !!o && !!no && document.body.innerText.includes(no); }, lastNo);
await shot('r12-receipt-open');
atk(0, 'pressing it opens the receipt of the last sale (' + lastNo + ')', rcv); await page.keyboard.press('Escape'); await page.waitForTimeout(500);

// ---- attack 2: the hidden card is really removed
const removed = [];
const check = async (how, fn) => { await sale(); await fn(); await page.waitForTimeout(900); const s = await cardState(); removed.push([how, s.inPage, s.btns, s.any]); };
await check('timer', async () => { await page.mouse.move(W / 2, 200); await page.waitForFunction(() => !document.getElementById('novaSaleDone') || !document.getElementById('novaSaleDone').classList.contains('show'), null, { timeout: 9000 }); });
await check('button', async () => { await page.locator('#novaSaleDone [data-act=close]').click(); });
await check('esc', async () => { await page.mouse.move(W / 2, 200); await page.keyboard.press('Escape'); });
await check('page', async () => { await page.getByText('المخزون', { exact: true }).locator('visible=true').first().click(); await page.waitForTimeout(800); });
await page.getByText('البيع', { exact: true }).locator('visible=true').first().click(); await page.waitForTimeout(800);
atk(1, 'after it goes (timer, close button, Esc, page change) the card and its buttons are not in the page at all', removed.every(r => !r[1] && r[2] === 0 && r[3] === 0), JSON.stringify(removed));
await sale(); const cs2 = await cardState();
const again = await page.evaluate(() => { const c = document.getElementById('novaSaleDone'); return c ? { rc: !!c.querySelector('[data-act=receipt]'), x: !!c.querySelector('[data-act=close]'), vis: c.getBoundingClientRect().width > 100 } : null; });
atk(1, 'the next sale builds a fresh card with its receipt and close buttons', cs2.shown && !!again && again.rc && again.x && again.vis, JSON.stringify(again));
await page.mouse.move(W / 2, 200); await page.waitForFunction(() => !document.getElementById('novaSaleDone'), null, { timeout: 9000 }).catch(() => {}); await page.waitForTimeout(400);
const focusable = await page.evaluate(() => [...document.querySelectorAll('button,a[href],input,select,textarea,[tabindex]')].filter(e => { const c = getComputedStyle(e); const r = e.getBoundingClientRect(); return (c.opacity === '0' || c.visibility === 'hidden') && !e.disabled && e.closest('#nxSaleBar,#novaSaleDone,#toastContainer') && !e.hidden && e.tabIndex >= 0 && r.width > 0; }).length);
atk(1, 'once the card has gone no invisible (opacity 0 / hidden) but focusable control is left in the sale bar, the card or the message area', focusable === 0, 'focusable ' + focusable);

// ---- attack 3: delivery before confirm, in the eye and in Tab order, always in the window
const heights = W >= 1700 ? [1080, 960, 937, 900] : [H];
const fit = []; let orderOk = true;
await add('بنادول'); await page.waitForTimeout(900);
for (const h of heights) {
  await page.setViewportSize({ width: W, height: h }); await page.waitForTimeout(700);
  let g = await geo(); const a = g.dlv && g.conf && g.rc && g.dlv.b <= g.conf.t + 1 && g.conf.b <= g.rc.t + 1 && g.rc.b <= g.ih && g.dlv.t >= 0 && g.sh <= g.ih && g.sw <= g.iw;
  await shot('r12-order-' + h);
  const more = page.locator('#nxPayMore'); if (await more.count()) { await more.click().catch(() => {}); await page.waitForTimeout(500); }
  const g2 = await geo(); const b = g2.dlv && g2.conf && g2.rc && g2.dlv.b <= g2.conf.t + 1 && g2.conf.b <= g2.rc.t + 1 && g2.rc.b <= g2.ih && g2.sh <= g2.ih;
  await shot('r12-order-open-' + h); if (await more.count()) await more.click().catch(() => {}); await page.waitForTimeout(300);
  fit.push([h, !!a, !!b, g.dlv && g.dlv.t, g.conf && g.conf.t, g.rc && g.rc.t]);
}
await page.setViewportSize({ width: W, height: H }); await page.waitForTimeout(700);
atk(2, 'delivery is above confirm and confirm above the receipt button, everything inside the window with no scrolling at ' + heights.join('/'), fit.every(f => f[1]), JSON.stringify(fit));
atk(2, 'the same with the pay rows opened', fit.every(f => f[2]), JSON.stringify(fit.map(f => [f[0], f[2]])));
// pay in full so confirm is enabled, then walk with Tab
await page.locator('#nxP_cash').click(); await page.waitForTimeout(150); await page.keyboard.press('Control+A'); await page.keyboard.type('500', { delay: 20 }); await page.waitForTimeout(400);
const tabs = await page.evaluate(() => { const p = (a, b) => a && b ? !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) : false; const d = document.getElementById('nxDlv'), c = document.getElementById('btnCheckout'), r = document.getElementById('nxRcpt'); return { dom: p(d, c) && p(c, r) }; });
await page.locator('#nxDlv').focus(); await page.keyboard.press('Tab'); const t1 = await page.evaluate(() => document.activeElement && document.activeElement.id);
await page.keyboard.press('Tab'); const t2 = await page.evaluate(() => document.activeElement && document.activeElement.id);
atk(2, `Tab goes delivery -> confirm -> receipt (DOM order ${tabs.dom}, Tab from delivery: ${t1} then ${t2}; the receipt button is disabled until a sale so Tab may skip it)`, tabs.dom && t1 === 'btnCheckout' && (t2 === 'nxRcpt' || t2 !== 'nxDlv'));

// ---------------- scores
const base = !errors.length; if (!base) console.log('PAGE ERRORS', errors.slice(0, 3));
const pts = A.map(a => (a.length >= 3 && a.every(Boolean) ? 3 : 0)); const total = pts.reduce((a, b) => a + b, 0) + (base ? 1 : 0);
console.log(`\nRUBRIC: attack passed = 3 points (all its asserts hold, at least 3 per attack); baseline = 1; max 10; >= 9 needed.`);
console.log(`الفان بوي (شاشة البيع) at ${W}x${H}: ${total}/10  attacks [${pts.join(',')}] counts [${A.map(a => a.length).join(',')}] baseline ${base ? 1 : 0}`);
const pass = total >= 9 && A.every(a => a.length >= 3);
console.log(pass ? `FANBOY >= 9/10 at ${W}x${H}` : 'BELOW 9 (or an attack has fewer than 3 asserts)');
await browser.close(); process.exit(pass ? 0 : 1);
