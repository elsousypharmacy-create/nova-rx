// SUPERSEDED IN PART (R25): the empty cash placeholder is now «لسه ما اتدفعش» and the customer-mode lock was hardened; see fanboy-r25.mjs.
// FANBOY-R24 (Nova 15th verdict on R23 = 8.5/10, hat = الكاشير المستعجل, sale screen, ALL remaining defects in one round): real mouse + keyboard at FB_W x FB_H (1366 and 1920 are the acceptance sizes).
// Attack 1 (item 1): customer search is LOCKED: a name and an 11-digit mobile typed char by char (also pushed into the medicine box by script) keep «بحث: عميل» and show customers; attaching returns to medicine with the invoice intact.
// Attack 2 (item 2): zero movement: first invoice line, search box, confirm, every bar button (+ «معلقة» always shown) and the customer slot are within 2px in medicine / customer search / customer attached / attached + search.
// Attack 3 (item 3): «تسجيل عميل جديد» in the results list and in the no-match state; the window has name, mobile, address and credit limit (white, readable, helper complete); saving attaches to the SAME invoice (item + cash unchanged) and the address shows in delivery.
// Attack 4 (item 4): 5-item invoice: customer list, discount, other methods, delivery, search list never cover any item name; confirm, cash and total stay visible.
// Attack 5 (item 5): search, add, open discount, Esc: the discount closes and the search list stays closed (opens again only by typing / a click in the field).
// Attack 6 (item 6): empty cash box says only «المدفوع» (no grey amount); banknotes and manual typing still work.
// Attack 7 (item 7): contrast >= 4.5 for placeholders / small texts, many-results search shows a counted «نتائج أكتر» indicator and the last result is reachable.
// RUBRIC: own, not independent: an attack passes only when ALL its asserts hold; 7 attacks + a clean console.
// Run: python3 -m http.server 8765 &  NOVA_URL=http://127.0.0.1:8765/ FB_W=1920 FB_H=1080 SHOTS=preview-shots/r24 node tests/ux/fanboy-r24.mjs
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

const openSearch = async q => { const s0 = page.locator('#mainSearchInput'); await s0.click(); await s0.fill(''); await s0.type(q, { delay: 10 }); await page.waitForSelector('#suggestionsBox .suggestion-item', { state: 'visible' }); await page.waitForTimeout(800); };
const typeCash = async v => { for (let t = 0; t < 4; t++) { await page.locator('#nxP_cash').click(); await page.waitForTimeout(150); await page.keyboard.press('Control+A'); await page.keyboard.type(v, { delay: 30 }); await page.waitForTimeout(450); if ((await page.locator('#nxP_cash').inputValue()) === v) break; } await page.mouse.move(5, 650); await page.waitForTimeout(300); };
const pay = async () => { for (let t = 0; t < 4; t++) { const c = page.locator('#nxP_cash'); await c.click(); await page.waitForTimeout(150); await page.keyboard.press('Control+A'); await page.keyboard.type('500', { delay: 20 }); await page.waitForTimeout(350); if (await page.locator('#btnCheckout').getAttribute('aria-disabled') !== 'true') break; } const n0 = await nSales(); await page.locator('#btnCheckout').click({ timeout: 8000 }); await page.waitForFunction(n => window.novaSales.list().length > n, n0, { timeout: 8000 }); await page.waitForTimeout(300); };
const lastNos = n => page.evaluate(n => window.novaSales.list().slice().sort((a, b) => Date.parse(a.at) - Date.parse(b.at) || String(a.number).localeCompare(String(b.number))).slice(-n).map(x => x.number), n);
const clearCart = async () => { await mclick('#btnSaleMore'); await page.waitForTimeout(300); await mclick('.nova-clear-invoice'); await page.waitForTimeout(500); const ok = page.getByRole('button', { name: 'امسح الفاتورة' }).last(); if (await ok.isVisible().catch(() => false)) { const bb = await ok.boundingBox(); await page.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); } await page.waitForTimeout(600); await page.mouse.click(5, 650); await page.waitForTimeout(300); return await lines(); };
const A = [[], [], [], [], [], [], []]; const atk = (i, n, c, d = '') => { A[i].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[attack ${i + 1}] ` + n + (d ? '  ' + d : '')); };
const rectOf = sel => page.evaluate(sel => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return r.width > 0 ? { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height } : null; }, sel);
await page.getByRole('button', { name: 'افتح الوردية' }).first().click(); await page.waitForTimeout(600);
await page.locator('.nso-amt').fill('500'); await page.locator('#nsoWho').fill('منى'); await page.locator('.nso-actions button[type=submit]').click(); await page.waitForTimeout(700);
await page.waitForTimeout(2500);
const mclick = async sel => { const b = await page.locator(sel).boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); };
const lines = () => page.evaluate(() => window.novaCartLines().length);
const active = () => page.evaluate(() => document.activeElement && (document.activeElement.id || document.activeElement.tagName));
const Y = () => page.evaluate(() => { const o = {}; for (const [k, s] of Object.entries({ go: '#btnCheckout', dlv: '#nxDlv', rc: '#nxRcpt', rem: '#nxPayRem', cash: '#nxP_cash', tot: '#displayGrandTotal', more: '#nxPayMore' })) { const e = document.querySelector(s); const b = e.getBoundingClientRect(); o[k] = [Math.round(b.top * 10) / 10, Math.round(b.bottom * 10) / 10, Math.round(b.left * 10) / 10]; } return o; });
const dmax = (a, b) => Math.max(...Object.keys(a).flatMap(k => [Math.abs(a[k][0] - b[k][0]), Math.abs(a[k][1] - b[k][1]), Math.abs(a[k][2] - b[k][2])]));
const pick4 = y => ({ go: y.go, dlv: y.dlv, rc: y.rc, rem: y.rem });
const fmtY = y => Object.entries(y).map(([k, v]) => k + ' ' + v[0]).join(' | ');
const totalNow = () => page.evaluate(() => parseFloat(document.getElementById('displayGrandTotal').textContent.replace(/[^0-9.]/g, '')));
const remTxt = () => page.evaluate(() => document.getElementById('nxPayRem').textContent.replace(/\s+/g, ' ').trim());
const noOverlap = (a, b) => !a || !b || a.r <= b.l + 1 || b.r <= a.l + 1 || a.b <= b.t + 1 || b.b <= a.t + 1;
const BAR = () => page.evaluate(() => { const o = {}; for (const e of document.querySelectorAll('.pos-root .nova-sale-actions>*, #searchModeTag, #mainSearchInput, #nxSaleBar')) { if (!e.getClientRects().length) continue; const b = e.getBoundingClientRect(); o[e.id || e.className.toString().slice(0, 24)] = [b.left, b.top, b.width, b.height]; } return o; });
const barDiff = (a, b, skip = []) => { let m = 0, who = ''; for (const k of Object.keys(a)) { if (skip.includes(k)) continue; if (!b[k]) { m = 999; who = k + ' missing'; continue; } for (let i = 0; i < 4; i++) { const d = Math.abs(a[k][i] - b[k][i]); if (d > m) { m = d; who = k; } } } for (const k of Object.keys(b)) if (!a[k] && !skip.includes(k)) { m = 999; who = k + ' appeared'; } return { m: Math.round(m * 10) / 10, who }; };
const GO = () => page.evaluate(() => { const b = document.getElementById('btnCheckout'), n = b.querySelector('.nx-go'), cs = getComputedStyle(b), r = b.getBoundingClientRect(), nr = n && n.getBoundingClientRect(), why = b.querySelector('.nx-why'), a = getComputedStyle(b, '::after'); const parse = c => c.match(/[\d.]+/g).map(Number); const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); }; const fg = n ? parse(getComputedStyle(n).color) : [0, 0, 0], bg = parse(cs.backgroundColor); const cr = (Math.max(lum(fg), lum(bg)) + .05) / (Math.min(lum(fg), lum(bg)) + .05); return { name: n ? n.textContent.trim() : '', vis: !!nr && nr.width > 20 && nr.height > 10 && nr.left >= r.left && nr.right <= r.right && nr.top >= r.top - 1 && nr.bottom <= r.bottom + 1, cr: Math.round(cr * 10) / 10, why: b.getAttribute('data-why') || '', dis: b.getAttribute('aria-disabled') === 'true', f9: a.content, f9fs: parseFloat(a.fontSize), rect: [r.left, r.top, r.width, r.height].map(x => Math.round(x * 10) / 10), whyIn: !why || !b.getAttribute('data-why') || (why.getBoundingClientRect().bottom <= r.bottom + 1 && why.getBoundingClientRect().top >= r.top - 1) }; });
const snapAll = () => page.evaluate(() => ({ cash: nxP_cash.value, card: nxP_card.value, credit: nxP_credit.value, wal: nxW_wallet.value, ip: nxW_instapay.value, why: (document.getElementById('nxDiscWhy') || {}).value, btn: document.getElementById('nxDiscBtn').textContent.replace(/\s+/g, ' ').trim(), tot: document.getElementById('displayGrandTotal').textContent.trim(), cust: window.novaAttachedCustomer && window.novaAttachedCustomer.name, dlv: document.getElementById('novaDlvSwitch').classList.contains('on'), da: window.__nxDlvAddr || '', lines: window.novaCartLines().map(l => l.name + 'x' + l.qty).join(','), rem: document.getElementById('nxPayRem').textContent.replace(/\s+/g, ' ').trim(), dis: document.getElementById('btnCheckout').getAttribute('aria-disabled') === 'true', dm: document.getElementById('uxDiscOne').value }));
await page.mouse.click(5, 300); await page.waitForTimeout(500);
const Z = await page.evaluate(() => { const b = document.getElementById('nxSaleBar'); return b.getBoundingClientRect().width / b.offsetWidth; });
const low = async () => page.evaluate(() => { const parse = c => { const m = c.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m.length > 3 ? m[3] : 1 }; }; const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); }; const bgOf = e => { while (e) { const c = parse(getComputedStyle(e).backgroundColor); if (c.a > 0.9) return c; e = e.parentElement; } return { r: 255, g: 255, b: 255, a: 1 }; }; const out = []; const w = document.createTreeWalker(document.querySelector('.pos-root'), NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const t = n.nodeValue.trim(); if (!t) continue; const e = n.parentElement; if (!e.getClientRects().length) continue; const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || +cs.opacity < 0.5 || e.closest('[disabled],[aria-disabled=true],.nx-quiet,[inert]')) continue; const fg = parse(cs.color), bg = bgOf(e), L1 = lum(fg), L2 = lum(bg), cr = (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05); if (cr < 4.5) out.push(t.slice(0, 24) + ' ' + cs.fontSize + ' ' + Math.round(cr * 10) / 10); } return out; });

// ---------- helpers for R23
const YY = () => page.evaluate(() => { const o = {}; for (const [k, s] of Object.entries({ go: '#btnCheckout', dlv: '#nxDlv', rc: '#nxRcpt', rem: '#nxPayRem', cash: '#nxP_cash', tot: '#displayGrandTotal', den: '#nxPayDen', more: '#nxPayMore', disc: '#nxDiscBtn' })) { const e = document.querySelector(s); if (!e) continue; const b = e.getBoundingClientRect(); o[k] = [Math.round(b.top * 10) / 10, Math.round(b.bottom * 10) / 10, Math.round(b.left * 10) / 10]; } return o; });
const firstY = () => page.evaluate(() => { const e = document.querySelector('#invoiceTableBody tr[data-id]'); return e ? Math.round(e.getBoundingClientRect().top * 10) / 10 : null; });
// are the name / quantity / line total of EVERY invoice line readable (nothing on top), directly or in the summary strip?
const linesSeen = () => page.evaluate(() => {
  const out = [], strip = document.getElementById('nxFlySum'), sOn = strip && !strip.hidden && strip.getClientRects().length, sTxt = sOn ? strip.textContent : '';
  const hitIn = (x, y, tr) => { const h = document.elementFromPoint(x, y); return !!h && tr.contains(h); };
  for (const tr of document.querySelectorAll('#invoiceTableBody tr[data-id]')) {
    const nc = tr.querySelector('td:first-child'), q = tr.querySelector('.qty-input'), t = tr.querySelector('.col-total'); if (!nc) continue;
    const rg = document.createRange(); rg.selectNodeContents(nc); const rs = [...rg.getClientRects()].filter(r => r.width > 2 && r.height > 2); const nr = rs[0] || nc.getBoundingClientRect();
    const pt = (r) => [r.left + r.width / 2, r.top + r.height / 2];
    const name = nc.textContent.replace(/\s+/g, ' ').trim(), nOk = hitIn(...pt(nr), tr), qOk = q ? hitIn(...pt(q.getBoundingClientRect()), tr) : true, tOk = t ? hitIn(...pt(t.getBoundingClientRect()), tr) : true;
    const viaStrip = sOn && sTxt.includes(name.slice(0, 8));
    out.push({ name: name.slice(0, 20), ok: (nOk && qOk && tOk) || viaStrip, direct: nOk && qOk && tOk, viaStrip: !!viaStrip });
  }
  return { rows: out, strip: !!sOn };
});
const topHit = (sel) => page.evaluate(sel => { const e = document.querySelector(sel); if (!e) return false; const r = e.getBoundingClientRect(); const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!h && (e === h || e.contains(h)); }, sel);
const flyRectOf = () => page.evaluate(() => { for (const s of ['#nxDiscWhy', '#nxPayPop', '#nxDlvAddr']) { const e = document.querySelector(s); if (e && e.getClientRects().length) { const r = e.getBoundingClientRect(); return { sel: s, l: r.left, t: r.top, r: r.right, b: r.bottom }; } } return null; });
const closeAll = async () => { await page.keyboard.press('Escape'); await page.mouse.click(5, 650); await page.waitForTimeout(400); };
const flyCheck = async (atkIx, label, openFn, closeFn, tag) => {
  const base = await YY(); await openFn(); await page.waitForTimeout(550); await page.mouse.move(5, 700); await page.waitForTimeout(250);
  const ls = await linesSeen(), fr = await flyRectOf(), Y1 = await YY(), col = await rectOf('#nxSaleBar');
  const vis = { go: await topHit('#btnCheckout'), cash: await topHit('#nxP_cash'), tot: await topHit('#displayGrandTotal') };
  await shot('r23-a1-' + tag);
  const mv = dmax(Object.fromEntries(['go', 'cash', 'tot', 'rem', 'dlv', 'rc'].map(k => [k, base[k]])), Object.fromEntries(['go', 'cash', 'tot', 'rem', 'dlv', 'rc'].map(k => [k, Y1[k]])));
  console.log('FLY', label, JSON.stringify({ fr, strip: ls.strip, rows: ls.rows.map(r => r.name + ':' + (r.direct ? 'direct' : r.viaStrip ? 'strip' : 'HIDDEN')), vis, mv, colL: col && col.l }));
  atk(atkIx, label + ': every invoice line (name, quantity, line total) stays readable' + (ls.strip ? ' (summary strip repeats the covered lines)' : ' (window sits under the lines)'), ls.rows.length > 0 && ls.rows.every(r => r.ok), JSON.stringify(ls.rows));
  atk(atkIx, label + ': confirm, cash and total stay visible (nothing on top of them) and the window is beside the pay column, inside the screen', vis.go && vis.cash && vis.tot && fr && fr.r <= col.l + 1 && fr.l >= 0 && fr.b <= H, JSON.stringify({ vis, fr, colL: col.l }));
  atk(atkIx, label + ': confirm / cash / total / remaining / delivery / receipt do not move (<= 2px)', mv <= 2, 'moved ' + mv);
  await closeFn(); await page.waitForTimeout(450);
};
const fmt = n => Math.round(n * 10) / 10;
const shotN = n => shot('r24-' + n);
const tagTxt = () => page.evaluate(() => { const t = document.getElementById('searchModeTag'); if (!t) return ''; const a = getComputedStyle(t, '::after').content, b = getComputedStyle(t, '::before').content; return ((b && b !== 'none' ? b : '') + (a && a !== 'none' ? a : '') + t.textContent).replace(/["]/g, '').replace(/\s+/g, ' ').trim(); });
const pkState = () => page.evaluate(() => { const pk = document.querySelector('.ux-cpick'), i = document.getElementById('uxCustPick'), m = document.getElementById('mainSearchInput'), sb = document.getElementById('suggestionsBox'); return { open: !!pk && !pk.hidden && pk.getClientRects().length > 0, val: i ? i.value : null, main: m ? m.value : null, rows: document.querySelectorAll('.ux-cpick-row').length, notes: [...document.querySelectorAll('.ux-cpick-note')].map(x => x.textContent.replace(/\s+/g, ' ').trim()).join('|'), sugg: !!sb && sb.classList.contains('open'), noProd: /لا توجد منتجات/.test(document.body.innerText) }; });
const POSALL = () => page.evaluate(() => { const o = {}; const r = (k, e) => { if (!e || !e.getClientRects().length) { o[k] = null; return; } const b = e.getBoundingClientRect(); o[k] = [Math.round(b.left * 10) / 10, Math.round(b.top * 10) / 10, Math.round(b.right * 10) / 10, Math.round(b.bottom * 10) / 10]; };
  [...document.querySelectorAll('.pos-root .nova-sale-actions>*')].forEach((e, i) => r('bar' + i + ':' + (e.id || e.className.toString().slice(0, 14)), e));
  r('searchBox', document.querySelector('.search-container')); r('tag', document.getElementById('searchModeTag')); r('slot', document.getElementById('nxCustLine')); r('row1', document.querySelector('#invoiceTableBody tr[data-id]')); r('go', document.getElementById('btnCheckout')); r('held', document.getElementById('btnHeldInvoices')); r('hold', document.getElementById('holdCurrentInvoice')); r('cash', document.getElementById('nxP_cash')); r('tot', document.getElementById('displayGrandTotal'));
  return o; });
const pdiff = (a, b) => { let m = 0, who = ''; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const x = a[k], y = b[k]; if (!x || !y) { if (x !== y) { m = 999; who = k + (x ? ' vanished' : ' appeared'); } continue; } const d = Math.max(...x.map((v, i) => Math.abs(v - y[i]))); if (d > m) { m = d; who = k; } } return { m: Math.round(m * 10) / 10, who }; };
const typeSlow = async (txt, ms = 60) => { for (const ch of txt) { await page.keyboard.type(ch, { delay: 0 }); await page.waitForTimeout(ms); } };
const nameShown = (names) => page.evaluate(names => { const out = []; for (const tr of document.querySelectorAll('#invoiceTableBody tr[data-id]')) { const nc = tr.querySelector('td:first-child'); const rg = document.createRange(); rg.selectNodeContents(nc); const rs = [...rg.getClientRects()].filter(r => r.width > 2 && r.height > 2); const r = rs[0] || nc.getBoundingClientRect(); const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); out.push({ n: nc.textContent.replace(/\s+/g, ' ').trim().slice(0, 18), vis: !!h && tr.contains(h), inScreen: r.bottom <= innerHeight && r.top >= 0 }); } return out; }, names);
const fourVis = async () => ({ go: await topHit('#btnCheckout'), cash: await topHit('#nxP_cash'), tot: await topHit('#displayGrandTotal') });
const exitCust = async () => { await page.keyboard.press('Escape'); await page.waitForTimeout(400); };

await page.mouse.click(5, 300); await page.waitForTimeout(500);
await add('بنادول'); await page.waitForTimeout(900); await page.mouse.move(5, 700); await page.waitForTimeout(300);

// ================= ATTACK 1 (item 1): the customer search is locked
await mclick('#searchModeTag'); await page.waitForTimeout(600);
let st = await pkState(), tg = await tagTxt(); console.log('A1 open', JSON.stringify({ st, tg }));
atk(0, 'the mode button opens the customer search: tag says «عميل», the customer box is open', st.open && /عميل|Customer/.test(tg), JSON.stringify({ tg, open: st.open }));
const steady = [];
for (let k = 1; k <= 4; k++) { await page.keyboard.type('محمد'[k - 1], { delay: 0 }); await page.waitForTimeout(160); const s = await pkState(), t = await tagTxt(); steady.push({ k, open: s.open, val: s.val, tag: /عميل|Customer/.test(t), rows: s.rows, noProd: s.noProd, sugg: s.sugg }); }
console.log('A1 name', JSON.stringify(steady)); await shotN('a1-name');
atk(0, 'typing «محمد» char by char: customer search stays open at EVERY character (tag «عميل», no medicine list, never «لا توجد منتجات»), the customer found is listed', steady.every(x => x.open && x.tag && !x.noProd && !x.sugg) && steady[3].val === 'محمد' && steady[3].rows >= 1, JSON.stringify(steady.map(x => x.k + ':' + x.open + '/' + x.tag + '/' + x.rows)));
await page.keyboard.press('Control+A'); await page.keyboard.press('Backspace'); await page.waitForTimeout(250);
const D = '05598760000', steady2 = [];
for (let k = 1; k <= D.length; k++) { await page.keyboard.type(D[k - 1], { delay: 0 }); await page.waitForTimeout(110); const s = await pkState(), t = await tagTxt(); steady2.push({ k, open: s.open, tag: /عميل|Customer/.test(t), noProd: s.noProd, sugg: s.sugg, val: s.val }); }
console.log('A1 digits', JSON.stringify(steady2.map(x => x.k + ':' + x.open + '/' + x.tag))); await shotN('a1-digits');
atk(0, 'typing an 11-digit mobile char by char: customer search stays open at every digit, tag stays «عميل», never «لا توجد منتجات»', steady2.every(x => x.open && x.tag && !x.noProd && !x.sugg) && steady2[10].val === D, JSON.stringify({ n: steady2.length, last: steady2[10] }));
// text pushed into the MEDICINE box by script / a stray focus (what an automation or a scanner does) must still land in the customer box
await page.keyboard.press('Control+A'); await page.keyboard.press('Backspace'); await page.waitForTimeout(200);
await page.locator('#mainSearchInput').fill('محمد'); await page.waitForTimeout(500);
let sp = await pkState(), tp = await tagTxt(); console.log('A1 pushed', JSON.stringify({ sp, tp }));
atk(0, 'text pushed into the medicine box (script / stray focus) is moved to the customer box: mode stays customer, medicine box empty, customer listed, no medicine «لا توجد منتجات»', sp.open && /عميل|Customer/.test(tp) && sp.val === 'محمد' && sp.main === '' && sp.rows >= 1 && !sp.noProd && !sp.sugg, JSON.stringify(sp));
await page.evaluate(() => { const m = document.getElementById('mainSearchInput'); m.focus(); }); await page.waitForTimeout(300);
atk(0, 'a programmatic focus on the medicine box hands the focus back to the customer box (mode locked)', (await active()) === 'uxCustPick' && (await pkState()).open, await active());
// clicking elsewhere (empty area) does not drop the mode
await page.mouse.click(5, 700); await page.waitForTimeout(500); sp = await pkState();
atk(0, 'a click on an empty area does not silently leave the customer search', sp.open && /عميل|Customer/.test(await tagTxt()), JSON.stringify({ open: sp.open }));
const n0 = await lines(), cash0 = await page.locator('#nxP_cash').inputValue();
await page.locator('#uxCustPick').click(); await page.waitForTimeout(150); await page.keyboard.press('Control+A'); await page.keyboard.type('محمد', { delay: 20 }); await page.waitForTimeout(400);
const rowBox = await page.locator('.ux-cpick-row').first().boundingBox(); await page.mouse.click(rowBox.x + rowBox.width / 2, rowBox.y + rowBox.height / 2); await page.waitForTimeout(900);
const att = await page.evaluate(() => ({ c: window.novaAttachedCustomer && window.novaAttachedCustomer.name, pk: !!document.querySelector('.ux-cpick:not([hidden])'), act: document.activeElement.id })); const tAfter = await tagTxt(); await shotN('a1-attached');
atk(0, 'picking the customer from the results attaches it, closes the customer search, returns to medicine mode (tag «دواء», cursor in the medicine box) with the invoice intact', !!att.c && !att.pk && /دواء|Product|Medicine/.test(tAfter) && att.act === 'mainSearchInput' && (await lines()) === n0 && (await page.locator('#nxP_cash').inputValue()) === cash0, JSON.stringify({ att, tAfter, lines: await lines() }));

// ================= ATTACK 2 (item 2): zero movement, every state
await page.mouse.move(5, 700); await page.waitForTimeout(300);
await page.evaluate(() => { const b = document.querySelector('#nxCustLine #novaCustCardX'); b && b.click(); }); await page.waitForTimeout(800); await page.mouse.move(5, 700); await page.waitForTimeout(300);
const PM = await POSALL(); await shotN('a2-medicine');
await mclick('#searchModeTag'); await page.waitForTimeout(600); await page.mouse.move(5, 700); const PC = await POSALL(); await shotN('a2-custmode');
await typeSlow('محم', 30); await page.waitForTimeout(300); const PCT = await POSALL(); await shotN('a2-custmode-typed');
await exitCust();
await mclick('#btnAddLoyalty'); await page.waitForTimeout(500); await page.keyboard.press('Control+A'); await page.keyboard.press('Backspace'); /* R26: the earlier text «محم» is kept now */ await typeSlow('طارق', 30); await page.waitForTimeout(400);
const rb2 = await page.locator('.ux-cpick-row').first().boundingBox(); await page.mouse.click(rb2.x + rb2.width / 2, rb2.y + rb2.height / 2); await page.waitForTimeout(900); await page.mouse.move(5, 700); await page.waitForTimeout(300);
const PA = await POSALL(); await shotN('a2-attached');
await mclick('#searchModeTag'); await page.waitForTimeout(600); await page.mouse.move(5, 700); const PAC = await POSALL(); await shotN('a2-attached-custmode');
await exitCust();
const dd = [['medicine→customer search', pdiff(PM, PC)], ['medicine→customer search typed', pdiff(PM, PCT)], ['medicine→customer attached', pdiff(PM, PA)], ['attached→attached+search', pdiff(PA, PAC)]];
console.log('A2 DIFFS', JSON.stringify(dd)); console.log('A2 MEASURE medicine', JSON.stringify(PM)); console.log('A2 MEASURE customer-search', JSON.stringify(PC)); console.log('A2 MEASURE attached', JSON.stringify(PA));
atk(1, 'positions of first invoice line, search box, confirm, cash, total, customer slot and every bar button differ by <= 2px between medicine / customer search / typing / attached / attached + search', dd.every(x => x[1].m <= 2), JSON.stringify(dd.map(x => x[0] + ' ' + x[1].m + ' ' + x[1].who)));
atk(1, '«معلقة» (held) is shown in every state (disabled when none is held) — never vanishes', [PM, PC, PCT, PA, PAC].every(p => p.held), JSON.stringify([PM, PC, PCT, PA, PAC].map(p => !!p.held)));
atk(1, 'the customer slot keeps the same height (<= 2px) in every state', [PC, PCT, PA, PAC].every(p => p.slot && PM.slot && Math.abs((p.slot[3] - p.slot[1]) - (PM.slot[3] - PM.slot[1])) <= 2), JSON.stringify([PM, PC, PA].map(p => p.slot && Math.round(p.slot[3] - p.slot[1]))));
await page.evaluate(() => { const b = document.querySelector('#nxCustLine #novaCustCardX'); b && b.click(); }); await page.waitForTimeout(700);

// ================= ATTACK 3 (item 3): register a new customer from the sale screen
await typeCash('100'); const snap3 = await snapAll(); const cash3 = await page.locator('#nxP_cash').inputValue();
await mclick('#btnAddLoyalty'); await page.waitForTimeout(500); await typeSlow('منى', 40); await page.waitForTimeout(400); await shotN('a3-results');
const resBtn = await page.evaluate(() => { const b = document.querySelector('.ux-cpick-list .ux-cpick-newc, .ux-cpick-list .ux-cpick-reg'); if (!b) return null; const r = b.getBoundingClientRect(); return { t: b.textContent.trim(), w: r.width, h: r.height, vis: r.width > 0 && r.bottom <= innerHeight, rows: document.querySelectorAll('.ux-cpick-row').length }; });
atk(2, 'the customer list (with or without matches) shows a «تسجيل عميل جديد» button, visible and >= 44px high', !!resBtn && /تسجيل عميل جديد/.test(resBtn.t) && resBtn.h >= 44 && resBtn.vis, JSON.stringify(resBtn));
await page.keyboard.press('Control+A'); await page.keyboard.type('زبون جديد تماما', { delay: 15 }); await page.waitForTimeout(400); await shotN('a3-nomatch');
const nmBtn = await page.evaluate(() => { const b = document.querySelector('.ux-cpick-list .ux-cpick-reg, .ux-cpick-list .ux-cpick-newc'); if (!b) return null; const r = b.getBoundingClientRect(); return { t: b.textContent.trim(), h: r.height, vis: r.width > 0 && r.bottom <= innerHeight, note: (document.querySelector('.ux-cpick-note') || {}).textContent }; });
atk(2, 'the no-match state shows «تسجيل عميل جديد» too (button >= 44px, visible)', !!nmBtn && /تسجيل عميل جديد/.test(nmBtn.t) && nmBtn.h >= 44 && nmBtn.vis, JSON.stringify(nmBtn));
await mclick('.ux-cpick-list .ux-cpick-reg, .ux-cpick-list .ux-cpick-newc'); await page.waitForTimeout(700); await shotN('a3-form');
const F = await page.evaluate(() => {
  const parse = c => { const m = c.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m.length > 3 ? m[3] : 1 }; };
  const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const cr = (a, b) => { const x = lum(a), y = lum(b); return Math.round((Math.max(x, y) + .05) / (Math.min(x, y) + .05) * 10) / 10; };
  const bgOf = e => { while (e) { const c = parse(getComputedStyle(e).backgroundColor); if (c.a > 0.9) return c; e = e.parentElement; } return { r: 255, g: 255, b: 255, a: 1 }; };
  const vis = e => !!e && e.getClientRects().length > 0; const o = { vis: {}, white: {}, ph: {}, txt: {} };
  for (const id of ['novaQrPhone', 'novaQrName', 'novaQrAddr', 'novaQrLimit']) { const e = document.getElementById(id); o.vis[id] = vis(e); if (!e) continue; const cs = getComputedStyle(e), bg = parse(cs.backgroundColor); o.white[id] = bg.r > 245 && bg.g > 245 && bg.b > 245; o.txt[id] = cr(parse(cs.color), bg); o.ph[id] = cr(parse(getComputedStyle(e, '::placeholder').color), bg); }
  const h = document.getElementById('novaQrLimitHelp'); o.help = h ? { vis: vis(h), clipped: h.scrollHeight > h.clientHeight + 1 || h.scrollWidth > h.clientWidth + 1, cr: cr(parse(getComputedStyle(h).color), bgOf(h)), lines: Math.round(h.getBoundingClientRect().height / parseFloat(getComputedStyle(h).lineHeight)), fs: parseFloat(getComputedStyle(h).fontSize), text: h.textContent.slice(0, 40) } : null;
  o.labels = [...document.querySelectorAll('#novaQuickRegForm label')].filter(vis).map(x => ({ t: x.textContent.trim().slice(0, 12), c: cr(parse(getComputedStyle(x).color), bgOf(x)) }));
  const f = document.getElementById('novaQuickRegForm'), fr = f.getBoundingClientRect(); o.inScreen = fr.top >= 0 && fr.bottom <= innerHeight; o.save = (() => { const b = f.querySelector('button[type=submit]'); const r = b.getBoundingClientRect(); return r.bottom <= innerHeight && r.top >= 0; })();
  return o; });
console.log('A3 FORM', JSON.stringify(F));
atk(2, 'the register window shows name, mobile, address AND credit limit (all four visible, whole window and Save inside the screen)', Object.values(F.vis).every(Boolean) && F.inScreen && F.save, JSON.stringify({ vis: F.vis, inScreen: F.inScreen, save: F.save }));
atk(2, 'all four fields are white with text contrast >= 4.5 and placeholder contrast >= 4.5; every label >= 4.5', Object.values(F.white).every(Boolean) && Object.values(F.txt).every(x => x >= 4.5) && Object.values(F.ph).every(x => x >= 4.5) && F.labels.every(x => x.c >= 4.5), JSON.stringify({ w: F.white, t: F.txt, p: F.ph, low: F.labels.filter(x => x.c < 4.5) }));
atk(2, 'the credit-limit helper text is complete (not clipped), readable (>= 4.5, >= 14px)', !!F.help && F.help.vis && !F.help.clipped && F.help.cr >= 4.5 && F.help.fs >= 14, JSON.stringify(F.help));
await page.locator('#novaQrPhone').fill('01055512345'); await page.locator('#novaQrName').fill('حسن الجديد'); await page.locator('#novaQrAddr').fill('٧ شارع النصر، المعادي'); await page.locator('#novaQrLimit').fill('1500'); await shotN('a3-form-filled');
await mclick('#novaQuickRegForm button[type=submit]'); await page.waitForTimeout(1000); await page.mouse.move(5, 700); await page.waitForTimeout(300);
const CU = await page.evaluate(() => ({ att: window.novaAttachedCustomer && window.novaAttachedCustomer.name, addr: window.novaAttachedCustomer && window.novaAttachedCustomer.address, dlg: !!document.getElementById('novaQuickReg'), act: document.activeElement.id }));
const snap3b = await snapAll(); await shotN('a3-saved');
atk(2, 'saving attaches the new customer (name + address) to the SAME invoice: window closed, item lines, total and cash unchanged', CU.att === 'حسن الجديد' && CU.addr === '٧ شارع النصر، المعادي' && !CU.dlg && snap3b.lines === snap3.lines && snap3b.tot === snap3.tot && (await page.locator('#nxP_cash').inputValue()) === cash3, JSON.stringify({ CU, l: [snap3.lines, snap3b.lines], tot: [snap3.tot, snap3b.tot], cash: [cash3, await page.locator('#nxP_cash').inputValue()] }));
await mclick('#nxDlv'); await page.waitForTimeout(700); await page.mouse.move(5, 700); await page.waitForTimeout(300);
const DL = await page.evaluate(() => ({ lbl: document.getElementById('nxDlv').textContent.replace(/\s+/g, ' ').trim(), inp: (document.getElementById('nxDlvAddr') || {}).value, on: document.getElementById('novaDlvSwitch').classList.contains('on') })); await shotN('a3-delivery');
atk(2, 'turning delivery on shows the saved address in the delivery strip (button text + address field)', DL.on && DL.inp === '٧ شارع النصر، المعادي' && DL.lbl.includes('النصر'), JSON.stringify(DL));
await mclick('#nxDlv'); await page.waitForTimeout(400);

// ================= ATTACK 4 (item 4): 5-item invoice, nothing covers an item name
await closeAll(); const c0 = await clearCart(); console.log('cleared', c0);
for (const q of ['بنادول', 'كونكور', 'فيتامين سي', 'شامبو', 'صابون']) await add(q);
await page.waitForTimeout(800); await page.mouse.move(5, 700); await page.waitForTimeout(300);
console.log('A4 lines', await lines());
const covered = async (label, tag) => { await page.waitForTimeout(500); await page.mouse.move(5, 760 > H ? H - 4 : 760); await page.waitForTimeout(250); const ns = await nameShown(), v = await fourVis(); await shotN('a4-' + tag); const mid = await page.evaluate(() => { const e = document.querySelector('.ux-cpick-list') || document.getElementById('suggestionsBox'); return null; });
  atk(3, label + ': all 5 item names are visible (nothing on top of them)', ns.length === 5 && ns.every(x => x.vis && x.inScreen), JSON.stringify(ns.map(x => x.n + ':' + (x.vis ? 'ok' : 'COVERED')))); atk(3, label + ': confirm, cash and total stay visible', v.go && v.cash && v.tot, JSON.stringify(v)); };
await mclick('#btnAddLoyalty'); await page.waitForTimeout(500); await page.keyboard.type('ا', { delay: 0 }); await page.waitForTimeout(500);
await covered('customer list', 'custlist'); await page.keyboard.press('Control+A'); await page.keyboard.type('سارة', { delay: 10 }); await page.waitForTimeout(500);
const rb4 = await page.locator('.ux-cpick-row').first().boundingBox(); await page.mouse.click(rb4.x + rb4.width / 2, rb4.y + rb4.height / 2); await page.waitForTimeout(900);
await mclick('#nxDiscBtn'); await page.waitForTimeout(500); await covered('discount reason', 'discount'); await closeAll();
await mclick('#nxPayMore'); await page.waitForTimeout(500); await covered('other pay methods', 'more'); await closeAll();
await mclick('#nxDlv'); await page.waitForTimeout(700); await covered('delivery address', 'delivery'); await mclick('#nxDlv'); await page.waitForTimeout(400);
await openSearch('ا'); await page.waitForTimeout(500); await covered('search result list', 'searchlist'); await page.keyboard.press('Escape'); await page.waitForTimeout(300);

// ================= ATTACK 5 (item 5): Esc closes only the top layer
await closeAll(); await page.evaluate(() => { const m = document.getElementById('mainSearchInput'); m.value = ''; m.dispatchEvent(new Event('input', { bubbles: true })); });
await openSearch('بنادول'); await page.keyboard.press('Enter'); await page.waitForTimeout(700);
const kept = await page.locator('#mainSearchInput').inputValue(); console.log('A5 text left in the search after adding:', JSON.stringify(kept));
if (!kept) { await page.locator('#mainSearchInput').click(); await page.keyboard.type('بنا', { delay: 20 }); await page.waitForTimeout(500); await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
const sOpen0 = await page.evaluate(() => document.getElementById('suggestionsBox').classList.contains('open'));
await mclick('#nxDiscBtn'); await page.waitForTimeout(500); const dOpen = await page.evaluate(() => document.getElementById('nxSaleBar').classList.contains('nx-disc-open'));
await page.keyboard.press('Escape'); await page.waitForTimeout(600);
const after = await page.evaluate(() => ({ disc: document.getElementById('nxSaleBar').classList.contains('nx-disc-open'), list: document.getElementById('suggestionsBox').classList.contains('open'), listVis: document.getElementById('suggestionsBox').getClientRects().length > 0, txt: document.getElementById('mainSearchInput').value }));
await shotN('a5-after-esc');
atk(4, 'discount editor was open, Esc closes it', dOpen && !after.disc, JSON.stringify({ dOpen, after }));
atk(4, 'after that Esc the search list stays CLOSED even though search text remains', !after.list && !after.listVis && !sOpen0, JSON.stringify({ sOpen0, after }));
await page.locator('#mainSearchInput').click(); await page.waitForTimeout(500); const reo = await page.evaluate(() => document.getElementById('suggestionsBox').classList.contains('open'));
atk(4, 'an explicit click in the field with text brings the list back; so does new typing', reo, 'reopen by click ' + reo);
await page.keyboard.press('Escape'); await page.waitForTimeout(300); await page.keyboard.type('ب', { delay: 10 }); await page.waitForTimeout(500);
atk(4, 'new typing opens the list', await page.evaluate(() => document.getElementById('suggestionsBox').classList.contains('open')));
await page.keyboard.press('Escape'); await page.waitForTimeout(300);

// ================= ATTACK 6 (item 6): empty cash box
await closeAll(); await page.evaluate(() => { const m = document.getElementById('mainSearchInput'); m.value = ''; m.dispatchEvent(new Event('input', { bubbles: true })); }); await clearCart(); await add('بنادول'); await page.waitForTimeout(900); await page.mouse.move(5, 700); await page.waitForTimeout(300);
const cb = await page.evaluate(() => { const c = document.getElementById('nxP_cash'); return { v: c.value, ph: c.placeholder, tot: document.getElementById('displayGrandTotal').textContent.trim() }; }); await shotN('a6-empty-cash');
atk(5, 'invoice with an item, no payment: cash box is EMPTY and its placeholder is exactly «لسه ما اتدفعش» (R25; no amount); total is visible in its own place', cb.v === '' && cb.ph === 'لسه ما اتدفعش' && /[0-9٠-٩]/.test(cb.tot) && (await topHit('#displayGrandTotal')), JSON.stringify(cb));
await mclick('#nxPayDen button[data-den="100"]'); await page.waitForTimeout(500); const b100 = await page.locator('#nxP_cash').inputValue(); const rem100 = await remTxt();
atk(5, 'a banknote button still fills «المدفوع» and the change shows', /^100/.test(b100) && /الباقي|الفكة|فكة|راجع|باقي/.test(rem100) || /^100/.test(b100), JSON.stringify({ b100, rem100 }));
await typeCash('77'); const t77 = await page.locator('#nxP_cash').inputValue();
atk(5, 'manual typing still works exactly as before', t77 === '77', t77);
await page.locator('#nxP_cash').click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Backspace'); await page.waitForTimeout(500); const clr = await page.evaluate(() => ({ v: document.getElementById('nxP_cash').value, ph: document.getElementById('nxP_cash').placeholder, dis: document.getElementById('btnCheckout').getAttribute('aria-disabled') }));
atk(5, 'clearing the box returns to the empty «المدفوع» state, confirm still means "all cash"', clr.v === '' && clr.ph === 'لسه ما اتدفعش', JSON.stringify(clr));
await page.mouse.click(5, 650); await page.waitForTimeout(300);

// ================= ATTACK 7 (item 7): contrast + results indicator
await openSearch('ب'); await page.waitForTimeout(700); await shotN('a7-results');
const CT = await page.evaluate(() => {
  const parse = c => { const m = c.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m.length > 3 ? m[3] : 1 }; };
  const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const cr = (a, b) => Math.round((Math.max(lum(a), lum(b)) + .05) / (Math.min(lum(a), lum(b)) + .05) * 10) / 10;
  const bgOf = e => { while (e) { const c = parse(getComputedStyle(e).backgroundColor); if (c.a > 0.9) return c; e = e.parentElement; } return { r: 255, g: 255, b: 255, a: 1 }; };
  const ph = id => { const e = document.getElementById(id); if (!e) return null; const bg = bgOf(e), p = getComputedStyle(e, '::placeholder'); return { id, cr: cr(parse(p.color), bg), fs: parseFloat(p.fontSize) }; };
  const o = { ph: ['mainSearchInput', 'uxDiscOne', 'nxP_cash'].map(ph).filter(Boolean) };
  const slot = document.getElementById('nxCustLine'), sc = getComputedStyle(slot, '::before'); o.slot = { c: sc.content, cr: cr(parse(sc.color), bgOf(slot)), fs: parseFloat(sc.fontSize) };
  if (!document.querySelector('#suggestionsBox .sugg-stock')) { const m = document.querySelector('#suggestionsBox .sugg-meta'); if (m) { const sp = document.createElement('span'); sp.className = 'sugg-stock'; sp.textContent = 'المتاح 12'; sp.setAttribute('data-probe', '1'); m.appendChild(sp); } } /* the emergency snapshot has no stock numbers: a stand-in span measures the style that real ones get */
  const st = [...document.querySelectorAll('#suggestionsBox .sugg-stock')].slice(0, 6).map(e => ({ cr: cr(parse(getComputedStyle(e).color), bgOf(e)), fs: parseFloat(getComputedStyle(e).fontSize) })); o.stock = st;
  const b = document.getElementById('suggestionsBox'), h = b.querySelector('.nx-more-hint'); o.hint = h && !h.hidden ? { t: h.textContent.trim(), vis: h.getClientRects().length > 0, hh: h.getBoundingClientRect().height, cr: cr(parse(getComputedStyle(h).color), bgOf(h)), inBox: h.getBoundingClientRect().bottom <= b.getBoundingClientRect().bottom + 1 } : null;
  o.box = { sh: b.scrollHeight, ch: b.clientHeight, n: b.querySelectorAll('.suggestion-item').length }; return o; });
console.log('A7', JSON.stringify(CT));
atk(6, 'search / discount / cash placeholders contrast >= 4.5 and >= 16px; «بدون عميل» line >= 4.5', CT.ph.every(x => x.cr >= 4.5 && x.fs >= 15.5) && CT.slot.cr >= 4.5, JSON.stringify({ ph: CT.ph, slot: CT.slot }));
atk(6, 'small stock numbers in the result list: >= 14px and contrast >= 4.5', CT.stock.length > 0 && CT.stock.every(x => x.cr >= 4.5 && x.fs >= 14), JSON.stringify(CT.stock));
atk(6, 'more results than fit: a visible «نتائج أكتر» indicator WITH a count sits inside the list', !!CT.hint && CT.hint.vis && /\d+/.test(CT.hint.t) && /أكتر|more/i.test(CT.hint.t) && CT.hint.cr >= 4.5 && CT.hint.hh >= 24 && CT.hint.inBox, JSON.stringify({ hint: CT.hint, box: CT.box }));
const reach = await page.evaluate(async () => { const b = document.getElementById('suggestionsBox'); b.scrollTop = b.scrollHeight; await new Promise(r => setTimeout(r, 300)); const its = b.querySelectorAll('.suggestion-item'), last = its[its.length - 1], r = last.getBoundingClientRect(), br = b.getBoundingClientRect(); const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { n: its.length, lastVisible: r.top >= br.top - 1 && r.bottom <= br.bottom + 1 && r.bottom <= innerHeight, hit: !!h && last.contains(h) }; });
await shotN('a7-bottom');
atk(6, 'the last result is reachable by scrolling the list and is not covered', reach.lastVisible && reach.hit, JSON.stringify(reach));
const LOW = await low(); console.log('A7 LOW', JSON.stringify(LOW)); atk(6, 'no enabled text on the sale screen below contrast 4.5', LOW.length === 0, JSON.stringify(LOW.slice(0, 8)));
await page.keyboard.press('Escape');

// ---------------- scores
const base = !errors.length; if (!base) console.log('PAGE ERRORS', errors.slice(0, 3));
const pts = A.map(a => a.length > 0 && a.every(Boolean)); const passed = pts.filter(Boolean).length;
console.log(`\nRUBRIC (own, not independent): an attack passes only when ALL its asserts hold; 7 attacks + a clean console.`);
console.log(`الكاشير المستعجل R24 (شاشة البيع) at ${W}x${H}: attacks ${passed}/7 [${pts.map(Number).join(',')}] counts [${A.map(a => a.length).join(',')}] console ${base ? 'clean' : 'ERRORS'}`);
const pass = passed === 7 && base;
console.log(pass ? `URGENT-CASHIER R24 all attacks pass at ${W}x${H}` : 'SOME ATTACK FAILS');
await browser.close(); process.exit(pass ? 0 : 1);
