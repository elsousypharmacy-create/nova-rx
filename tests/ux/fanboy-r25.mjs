// SUPERSEDED IN PART (R26): customer-search text is now kept across leaving the mode (each fault run clears the box first); see fanboy-r26.mjs.
// FANBOY-R25 (Nova 16th verdict on fb24r1218 = 8.5/10 steady, hat = الكاشير المستعجل, sale screen, ALL remaining defects in one round): real mouse + REAL key-by-key typing (Arabic through raw key events, digits through the keyboard) at FB_W x FB_H (1366 and 1920).
// Attack 1: customer search is locked while typing «محمد», «أحمد محمد السيد علي» and 01001234567 char by char, and survives injected faults (focus lost, silent close with the text pushed into the medicine box, viewport resize that rebuilds the rail, «المزيد» / discount panel opened while typing). Run it against the PREVIOUS build to see which faults it fails.
// Attack 2: zero movement entering / leaving customer search; the «بدون عميل · بيع نقدي» strip stays visible in every state without a customer.
// Attack 3: «عميل جديد» entry from the customer search (empty and with results), full form, saving returns to the same invoice, delivery stays a MANUAL switch.
// Attack 4: empty / partial / over cash states (placeholder says not paid yet, «المتبقي» = whole total until an amount is typed).
// Attack 5: helper texts readable (contrast >= 4.5, >= 14px) and the discount placeholder whole inside its box.
// Attack 6: 5-item invoice: customer list, delivery panel (and the other windows) never cover an item name, confirm, cash or total.
// RUBRIC: own, not independent. Run: python3 -m http.server 8765 &  NOVA_URL=http://127.0.0.1:8765/ FB_W=1920 FB_H=1080 SHOTS=preview-shots/r25 node tests/ux/fanboy-r25.mjs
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
const shotN = n => shot('r25-' + n);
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

const A5 = [[], [], [], [], [], []]; const atk5 = (i, n, c, d = '') => { A5[i].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[attack ${i + 1}] ` + n + (d ? '  ' + d : '')); };
const snapC = () => page.evaluate(() => { const pk = document.querySelector('.ux-cpick'), i = document.getElementById('uxCustPick'), m = document.getElementById('mainSearchInput'), t = document.getElementById('searchModeTag'), sb = document.getElementById('suggestionsBox'); const a = getComputedStyle(t, '::after').content, b = getComputedStyle(t, '::before').content; return { open: !!pk && !pk.hidden && pk.getClientRects().length > 0, pv: i ? i.value : null, mv: m ? m.value : null, tag: (b !== 'none' ? b : '') + (a !== 'none' ? a : ''), noProd: /لا توجد منتجات/.test(document.body.innerText), sugg: !!sb && sb.classList.contains('open'), rows: document.querySelectorAll('.ux-cpick-row').length, note: (document.querySelector('.ux-cpick-note') || {}).textContent || '' , act: document.activeElement && (document.activeElement.id || document.activeElement.tagName) }; });
const custTag = s => /عميل/.test(s.tag);
const cdpS = await ctx.newCDPSession(page);
const AR = { 'م': 'KeyM', 'ح': 'KeyH', 'د': 'KeyO', 'أ': 'KeyH', 'س': 'KeyS', 'ي': 'KeyD', 'ع': 'KeyU', 'ل': 'KeyG' };
const keyChar = async ch => { if (/[0-9]/.test(ch) || ch === ' ') { await page.keyboard.press(ch === ' ' ? 'Space' : ch); return; } await cdpS.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: ch, code: AR[ch] || 'KeyA', windowsVirtualKeyCode: 65 }); await cdpS.send('Input.dispatchKeyEvent', { type: 'char', text: ch, key: ch, code: AR[ch] || 'KeyA', windowsVirtualKeyCode: 65 }); await cdpS.send('Input.dispatchKeyEvent', { type: 'keyUp', key: ch, code: AR[ch] || 'KeyA' }); };
const enterCust = async () => { await mclick('#searchModeTag'); await page.waitForTimeout(500); };
const leaveCust = async () => { await page.keyboard.press('Escape'); await page.waitForTimeout(500); };
const typeCheck = async (txt, label, atkIx, expectRows) => {
  await enterCust(); const log = [];
  for (const ch of txt) { await keyChar(ch); await page.waitForTimeout(130); const s = await snapC(); log.push({ ch, open: s.open, tag: custTag(s), pv: s.pv, mv: s.mv, noProd: s.noProd, sugg: s.sugg, rows: s.rows }); }
  const last = log[log.length - 1], bad = log.filter(x => !x.open || !x.tag || x.noProd || x.sugg || x.mv);
  await shotN('a1-' + label); const s = await snapC();
  atk5(atkIx, label + ': typed char by char — customer search open, tag «بحث: عميل», no medicine list, never «لا توجد منتجات», medicine box empty at EVERY character', bad.length === 0 && last.pv === txt, JSON.stringify({ chars: log.length, bad: bad.slice(0, 3), last: last.pv }));
  if (expectRows != null) atk5(atkIx, label + ': results are customers (' + (expectRows ? 'a match is listed' : 'the no-match note + register offer, not medicines') + ')', expectRows ? s.rows >= 1 : (s.rows === 0 && /مش مسجل|مش مسجّل|مفيش عميل/.test(s.note) && !s.noProd), JSON.stringify({ rows: s.rows, note: s.note.slice(0, 50) }));
  await page.keyboard.press('Control+A'); await page.keyboard.press('Backspace'); await page.waitForTimeout(200); await leaveCust();
};

await page.mouse.click(5, 300); await page.waitForTimeout(500);
await add('بنادول'); await page.waitForTimeout(900); await page.mouse.move(5, 700); await page.waitForTimeout(300);
console.log('BUILD', await page.evaluate(() => document.documentElement.dataset.nxBuild || 'none'));

// ================= ATTACK 1: real key-by-key typing + injected faults
await typeCheck('محمد', 'name «محمد»', 0, true);
await typeCheck('أحمد محمد السيد علي', 'full name «أحمد محمد السيد علي»', 0, false);
await typeCheck('01001234567', 'mobile 01001234567', 0, false);
await typeCheck('0501234567', 'registered mobile 0501234567', 0, true);
const fault = async (label, doIt, expectTxt = 'محمد', elsewhere = false) => {
  await enterCust(); await page.keyboard.press('Control+A'); await page.keyboard.press('Backspace'); await page.waitForTimeout(150); for (const ch of 'محم') { await keyChar(ch); await page.waitForTimeout(90); }
  await doIt(); await page.waitForTimeout(1300); let s = await snapC();
  for (const ch of 'د') { await keyChar(ch); await page.waitForTimeout(150); }
  await page.waitForTimeout(300); s = await snapC(); await shotN('a1-fault-' + label.replace(/\W+/g, '-').slice(0, 24));
  atk5(0, 'FAULT «' + label + '»: customer search is still (or again) open with the typed text, tag «عميل», customers listed, no «لا توجد منتجات»', s.open && custTag(s) && s.pv === expectTxt && !s.noProd && !s.sugg && s.mv === '' && s.rows >= 1, JSON.stringify({ open: s.open, pv: s.pv, mv: s.mv, tag: s.tag, rows: s.rows, noProd: s.noProd, act: s.act }));
  await page.keyboard.press('Control+A'); await page.keyboard.press('Backspace'); await page.keyboard.press('Escape'); await page.waitForTimeout(500); await page.mouse.click(5, 700); await page.waitForTimeout(200); /* R26: the typed text is now kept across leaving the mode, so each fault starts from an emptied box */
};
await fault('focus moves to the medicine box and the medicine text is typed there', async () => { await page.evaluate(() => { const m = document.getElementById('mainSearchInput'); m.focus(); }); await page.keyboard.type('x'); await page.keyboard.press('Backspace'); });
await fault('picker closed silently and the text pushed into the medicine search', async () => { await page.evaluate(() => { window.novaRailCustomerPicker.close(false); const m = document.getElementById('mainSearchInput'); m.value = 'محم'; m.dispatchEvent(new Event('input', { bubbles: true })); }); });
await fault('viewport shrinks and returns (rail rebuilt, e.g. full screen change)', async () => { await page.setViewportSize({ width: 800, height: H }); await page.waitForTimeout(700); await page.setViewportSize({ width: W, height: H }); });
await fault('«المزيد» opened while typing', async () => { await mclick('#btnSaleMore'); await page.waitForTimeout(500); }, 'محمد');
await fault('discount window opened while typing (focus is in the discount box by the cashier\'s own click: the search stays open with its text; the next key goes to the discount box, not the medicine search)', async () => { await mclick('#nxDiscBtn'); await page.waitForTimeout(500); }, 'محم');
await closeAll(); await page.waitForTimeout(300);
await fault('click on an empty area then typing continues', async () => { await page.mouse.click(5, 650); await page.waitForTimeout(300); });
await closeAll(); await page.waitForTimeout(300);
// leaving is still possible and explicit: the mode button, Esc
await enterCust(); await mclick('#searchModeTag'); await page.waitForTimeout(1200); let sx = await snapC();
atk5(0, 'explicit exit: pressing the mode button again leaves customer search (medicine mode) and it STAYS left', !sx.open && !custTag(sx), JSON.stringify({ open: sx.open, tag: sx.tag }));
await enterCust(); await page.keyboard.press('Escape'); await page.waitForTimeout(1500); sx = await snapC();
atk5(0, 'explicit exit: Esc leaves customer search and it STAYS left', !sx.open && !custTag(sx), JSON.stringify({ open: sx.open, tag: sx.tag }));

// ================= ATTACK 2: zero movement + the strip
const stripState = () => page.evaluate(() => { const l = document.getElementById('nxCustLine'), b = getComputedStyle(l, '::before'), r = l.getBoundingClientRect(), card = document.getElementById('novaCustCard'); return { content: b.content, line: [Math.round(r.top), Math.round(r.height)], vis: r.height > 20 && getComputedStyle(l).display !== 'none', cardVis: !!card && card.getClientRects().length > 0 }; });
await page.evaluate(() => { const b = document.querySelector('#nxCustLine #novaCustCardX'); b && b.click(); }); await page.waitForTimeout(700); await page.mouse.move(5, 700); await page.waitForTimeout(300);
const M0 = await POSALL(), S0 = await stripState(); await shotN('a2-medicine');
await enterCust(); await page.mouse.move(5, 700); const M1 = await POSALL(), S1 = await stripState(); await shotN('a2-custmode');
for (const ch of 'مح') { await keyChar(ch); await page.waitForTimeout(100); } const M2 = await POSALL(), S2 = await stripState(); await shotN('a2-custmode-typed');
await leaveCust(); await page.mouse.move(5, 700); await page.waitForTimeout(300); const M3 = await POSALL(), S3 = await stripState();
console.log('A2 DIFFS', JSON.stringify([pdiff(M0, M1), pdiff(M0, M2), pdiff(M0, M3)])); console.log('A2 MEASURE medicine', JSON.stringify({ row1: M0.row1, go: M0.go, search: M0.searchBox, slot: M0.slot, held: M0.held })); console.log('A2 MEASURE customer-search', JSON.stringify({ row1: M1.row1, go: M1.go, search: M1.searchBox, slot: M1.slot, held: M1.held })); console.log('A2 STRIPS', JSON.stringify([S0, S1, S2, S3]));
atk5(1, 'every measured rect (first invoice line y, search box, confirm y, cash, total, customer strip, all bar buttons, «معلقة») differs by <= 2px between medicine / entering customer search / typing / leaving', [pdiff(M0, M1), pdiff(M0, M2), pdiff(M0, M3)].every(x => x.m <= 2), JSON.stringify([pdiff(M0, M1), pdiff(M0, M2), pdiff(M0, M3)]));
atk5(1, 'the «بدون عميل · بيع نقدي» strip stays visible in its place in every state (medicine, customer search, typing, after leaving)', [S0, S1, S2, S3].every(x => /بدون عميل/.test(x.content) && x.vis), JSON.stringify([S0, S1, S2, S3].map(x => x.content)));
atk5(1, '«معلقة» is shown in all four states', [M0, M1, M2, M3].every(p => p.held), JSON.stringify([M0, M1, M2, M3].map(p => !!p.held)));
atk5(1, 'first invoice line y: before ' + (M0.row1 && M0.row1[1]) + ' / inside ' + (M1.row1 && M1.row1[1]) + ' / after ' + (M3.row1 && M3.row1[1]) + ' (<= 2px)', M0.row1 && M1.row1 && M3.row1 && Math.abs(M0.row1[1] - M1.row1[1]) <= 2 && Math.abs(M0.row1[1] - M3.row1[1]) <= 2);

// ================= ATTACK 3: register a customer from the sale screen
await typeCash('100'); const snap3 = await snapAll(); const cash3 = await page.locator('#nxP_cash').inputValue();
await enterCust(); await shotN('a3-entry-empty');
const entry0 = await page.evaluate(() => { const b = document.querySelector('.ux-cpick-list .ux-cpick-newc, .ux-cpick-list .ux-cpick-reg'); if (!b) return null; const r = b.getBoundingClientRect(); return { t: b.textContent.trim(), h: r.height, w: r.width, inScreen: r.bottom <= innerHeight && r.top >= 0 && r.left >= 0 }; });
atk5(2, 'entering customer search (nothing typed yet) already shows a «تسجيل عميل جديد» button (>= 44px, inside the screen)', !!entry0 && /تسجيل عميل جديد/.test(entry0.t) && entry0.h >= 44 && entry0.inScreen, JSON.stringify(entry0));
for (const ch of 'منى') { await keyChar(ch); await page.waitForTimeout(100); } await page.waitForTimeout(300); await shotN('a3-entry-results');
const entry1 = await page.evaluate(() => { const b = document.querySelector('.ux-cpick-list .ux-cpick-newc, .ux-cpick-list .ux-cpick-reg'); return b ? { t: b.textContent.trim(), h: b.getBoundingClientRect().height } : null; });
atk5(2, 'with a name typed the button is still there', !!entry1 && /تسجيل عميل جديد/.test(entry1.t) && entry1.h >= 44, JSON.stringify(entry1));
await mclick('.ux-cpick-list .ux-cpick-newc, .ux-cpick-list .ux-cpick-reg'); await page.waitForTimeout(700); await shotN('a3-form');
const F = await page.evaluate(() => { const parse = c => { const m = c.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m.length > 3 ? m[3] : 1 }; }; const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); }; const cr = (a, b) => Math.round((Math.max(lum(a), lum(b)) + .05) / (Math.min(lum(a), lum(b)) + .05) * 10) / 10; const bgOf = e => { while (e) { const c = parse(getComputedStyle(e).backgroundColor); if (c.a > 0.9) return c; e = e.parentElement; } return { r: 255, g: 255, b: 255, a: 1 }; }; const o = { vis: {}, white: {}, txt: {}, ph: {} }; for (const id of ['novaQrPhone', 'novaQrName', 'novaQrAddr', 'novaQrLimit']) { const e = document.getElementById(id); o.vis[id] = !!e && e.getClientRects().length > 0; if (!e) continue; const cs = getComputedStyle(e), bg = parse(cs.backgroundColor); o.white[id] = bg.r > 245 && bg.g > 245 && bg.b > 245; o.txt[id] = cr(parse(cs.color), bg); o.ph[id] = cr(parse(getComputedStyle(e, '::placeholder').color), bg); } const h = document.getElementById('novaQrLimitHelp'); o.help = h ? { clipped: h.scrollHeight > h.clientHeight + 1, cr: cr(parse(getComputedStyle(h).color), bgOf(h)), fs: parseFloat(getComputedStyle(h).fontSize), lines: Math.round(h.getBoundingClientRect().height / parseFloat(getComputedStyle(h).lineHeight)) } : null; const f = document.getElementById('novaQuickRegForm').getBoundingClientRect(); o.inScreen = f.top >= 0 && f.bottom <= innerHeight; return o; });
atk5(2, 'the form shows name, mobile, address and credit limit, all white (text and placeholder >= 4.5), helper text complete / readable, whole window inside the screen', Object.values(F.vis).every(Boolean) && Object.values(F.white).every(Boolean) && Object.values(F.txt).every(x => x >= 4.5) && Object.values(F.ph).every(x => x >= 4.5) && F.help && !F.help.clipped && F.help.cr >= 4.5 && F.help.fs >= 14 && F.inScreen, JSON.stringify(F));
await page.locator('#novaQrPhone').fill('01055512345'); await page.locator('#novaQrName').fill('حسن الجديد'); await page.locator('#novaQrAddr').fill('٧ شارع النصر، المعادي'); await page.locator('#novaQrLimit').fill('1500');
await mclick('#novaQuickRegForm button[type=submit]'); await page.waitForTimeout(1200); await page.mouse.move(5, 700); await page.waitForTimeout(300);
const CU = await page.evaluate(() => ({ att: window.novaAttachedCustomer && window.novaAttachedCustomer.name, addr: window.novaAttachedCustomer && window.novaAttachedCustomer.address, dlg: !!document.getElementById('novaQuickReg'), dlvOn: document.getElementById('novaDlvSwitch').classList.contains('on'), pk: !!document.querySelector('.ux-cpick:not([hidden])') }));
const snap3b = await snapAll(); await shotN('a3-saved');
atk5(2, 'saving returns to the SAME invoice with the customer attached: window closed, customer search closed, item lines / total / cash (100) unchanged', CU.att === 'حسن الجديد' && !CU.dlg && !CU.pk && snap3b.lines === snap3.lines && snap3b.tot === snap3.tot && (await page.locator('#nxP_cash').inputValue()) === cash3, JSON.stringify({ CU, l: [snap3.lines, snap3b.lines], cash: [cash3, await page.locator('#nxP_cash').inputValue()] }));
atk5(2, 'delivery stays a MANUAL switch: it is OFF after attaching a customer who has an address', CU.addr === '٧ شارع النصر، المعادي' && CU.dlvOn === false, JSON.stringify({ addr: CU.addr, dlvOn: CU.dlvOn }));
await mclick('#nxDlv'); await page.waitForTimeout(700); await page.mouse.move(5, 700); await page.waitForTimeout(300);
const DL = await page.evaluate(() => ({ lbl: document.getElementById('nxDlv').textContent.replace(/\s+/g, ' ').trim(), inp: (document.getElementById('nxDlvAddr') || {}).value, on: document.getElementById('novaDlvSwitch').classList.contains('on') })); await shotN('a3-delivery-manual');
atk5(2, 'switching delivery on by hand works with the saved address', DL.on && DL.inp === '٧ شارع النصر، المعادي' && DL.lbl.includes('النصر'), JSON.stringify(DL));
await mclick('#nxDlv'); await page.waitForTimeout(400);

// ================= ATTACK 4: empty / partial / over
await closeAll(); await clearCart(); await add('بنادول'); await page.waitForTimeout(900); await page.mouse.move(5, 700); await page.waitForTimeout(300);
const cashState = () => page.evaluate(() => { const c = document.getElementById('nxP_cash'), r = document.getElementById('nxPayRem'); return { v: c.value, ph: c.placeholder, rem: r.textContent.replace(/\s+/g, ' ').trim(), cls: r.className, go: document.getElementById('btnCheckout').getAttribute('aria-disabled'), tot: document.getElementById('displayGrandTotal').textContent.trim() }; });
const Ce = await cashState(); await shotN('a4-empty');
atk5(3, 'EMPTY: the cash box is empty with the placeholder «لسه ما اتدفعش» (not the total) and «المتبقي» shows the WHOLE total', Ce.v === '' && Ce.ph === 'لسه ما اتدفعش' && /المتبقي/.test(Ce.rem) && Ce.rem.includes('13.50'), JSON.stringify(Ce));
await typeCash('5'); const Cp = await cashState(); await shotN('a4-partial');
atk5(3, 'PARTIAL (5 paid): «المتبقي 8.50»', /المتبقي/.test(Cp.rem) && Cp.rem.includes('8.50') && /short/.test(Cp.cls), JSON.stringify(Cp));
await typeCash('20'); const Co = await cashState(); await shotN('a4-over');
atk5(3, 'OVER (20 paid): «الباقي للعميل 6.50»', /الباقي للعميل/.test(Co.rem) && Co.rem.includes('6.50'), JSON.stringify(Co));
await page.locator('#nxP_cash').click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Backspace'); await page.waitForTimeout(400); const Cb = await cashState();
atk5(3, 'clearing the box returns to the empty state (placeholder + whole total remaining)', Cb.v === '' && Cb.ph === 'لسه ما اتدفعش' && Cb.rem.includes('13.50'), JSON.stringify(Cb));
await mclick('#nxPayDen button[data-den="50"]'); await page.waitForTimeout(500); const Cq = await cashState(); await shotN('a4-banknote');
atk5(3, 'a quick banknote (50) fills the paid amount and shows the change (36.50)', /^50/.test(Cq.v) && Cq.rem.includes('36.50'), JSON.stringify(Cq));
console.log('A4 note: confirm aria-disabled in the empty state =', Ce.go, '(unchanged rule: an empty box means all cash)');
await page.locator('#nxP_cash').click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Backspace'); await page.waitForTimeout(300);

// ================= ATTACK 5: contrast + discount placeholder
await openSearch('ب'); await page.waitForTimeout(700); await shotN('a5-results');
const CT = await page.evaluate(() => { const parse = c => { const m = c.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m.length > 3 ? m[3] : 1 }; }; const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); }; const cr = (a, b) => Math.round((Math.max(lum(a), lum(b)) + .05) / (Math.min(lum(a), lum(b)) + .05) * 10) / 10; const bgOf = e => { while (e) { const c = parse(getComputedStyle(e).backgroundColor); if (c.a > 0.9) return c; e = e.parentElement; } return { r: 255, g: 255, b: 255, a: 1 }; };
  const b = document.getElementById('suggestionsBox'), bad = [], seen = {}; const w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const t = n.nodeValue.trim(); if (!t) continue; const e = n.parentElement; if (!e.getClientRects().length || e.closest('mark')) continue; const cs = getComputedStyle(e); const c = cr(parse(cs.color), bgOf(e)), fs = parseFloat(cs.fontSize); const k = e.className + '|' + cs.color + '|' + fs; if (!seen[k]) seen[k] = { cls: e.className.toString().slice(0, 24), t: t.slice(0, 18), c, fs }; if (c < 4.5 || fs < 14) bad.push({ cls: e.className.toString().slice(0, 24), t: t.slice(0, 18), c, fs }); }
  const h = b.querySelector('.nx-more-hint'), note = b.querySelector('.nx-unk-note'); return { bad: bad.slice(0, 10), kinds: Object.values(seen).slice(0, 14), hint: h && !h.hidden ? { t: h.textContent.trim(), c: cr(parse(getComputedStyle(h).color), bgOf(h)), fs: parseFloat(getComputedStyle(h).fontSize) } : null, note: note ? { t: note.textContent.trim().slice(0, 30), c: cr(parse(getComputedStyle(note).color), bgOf(note)), fs: parseFloat(getComputedStyle(note).fontSize) } : null }; });
console.log('A5', JSON.stringify(CT));
atk5(4, 'result list: EVERY text (rows, English line, stock note, descriptions) has contrast >= 4.5 and size >= 14px', CT.bad.length === 0, JSON.stringify(CT.bad));
atk5(4, '«نتائج أكتر تحت (N)» bar: contrast >= 4.5 and >= 14px; the «المخزون والصلاحية…» line too', !!CT.hint && CT.hint.c >= 4.5 && CT.hint.fs >= 14 && (!CT.note || (CT.note.c >= 4.5 && CT.note.fs >= 14)), JSON.stringify({ hint: CT.hint, note: CT.note }));
await page.keyboard.press('Escape'); await page.waitForTimeout(300);
await mclick('#nxDiscBtn'); await page.waitForTimeout(500);
const DP = await page.evaluate(() => { const i = document.getElementById('uxDiscOne'), cs = getComputedStyle(i), ph = getComputedStyle(i, '::placeholder'), cv = document.createElement('canvas').getContext('2d'); cv.font = ph.fontStyle + ' ' + ph.fontWeight + ' ' + ph.fontSize + ' ' + ph.fontFamily; const tw = cv.measureText(i.placeholder).width, bw = i.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight); const r = i.getBoundingClientRect(); return { ph: i.placeholder, tw: Math.round(tw), box: Math.round(bw), clientW: i.clientWidth, w: Math.round(r.width), fs: ph.fontSize, ti: cs.textIndent, ovf: cs.textOverflow }; });
await shotN('a5-discount'); console.log('A5 DISC', JSON.stringify(DP));
atk5(4, 'the discount placeholder «' + DP.ph + '» is complete inside its box (text ' + DP.tw + 'px <= room ' + DP.box + 'px)', DP.tw <= DP.box - 4, JSON.stringify(DP));

// ================= ATTACK 6: 5 items, nothing covers an item name
await clearCart(); for (const q of ['بنادول', 'كونكور', 'فيتامين سي', 'شامبو', 'صابون']) await add(q);
await page.waitForTimeout(800); await page.mouse.move(5, 700); await page.waitForTimeout(300);
const covered = async (label, tag) => { await page.waitForTimeout(500); await page.mouse.move(5, H - 4); await page.waitForTimeout(250); const ns = await nameShown(), v = await fourVis(); await shotN('a6-' + tag); atk5(5, label + ': all 5 item names visible, nothing on top of them', ns.length === 5 && ns.every(x => x.vis && x.inScreen), JSON.stringify(ns.map(x => x.n + ':' + (x.vis ? 'ok' : 'COVERED')))); atk5(5, label + ': confirm, cash, total visible', v.go && v.cash && v.tot, JSON.stringify(v)); };
await enterCust(); await covered('customer list (nothing typed)', 'custlist-empty');
await keyChar('ا'); await page.waitForTimeout(500); await covered('customer list (results)', 'custlist');
await page.keyboard.press('Control+A'); for (const ch of 'سارة') { await keyChar(ch); await page.waitForTimeout(80); } await page.waitForTimeout(400);
const rb = await page.locator('.ux-cpick-row').first().boundingBox(); await page.mouse.click(rb.x + rb.width / 2, rb.y + rb.height / 2); await page.waitForTimeout(900);
await mclick('#nxDlv'); await page.waitForTimeout(700); await covered('delivery panel (customer without address)', 'delivery'); await mclick('#nxDlv'); await page.waitForTimeout(400);
await mclick('#nxDiscBtn'); await page.waitForTimeout(500); await covered('discount window', 'discount'); await closeAll();
await mclick('#nxPayMore'); await page.waitForTimeout(500); await covered('other pay methods', 'more'); await closeAll();
await openSearch('ا'); await covered('search result list', 'searchlist'); await page.keyboard.press('Escape');

// ---------------- scores
const base = !errors.length; if (!base) console.log('PAGE ERRORS', errors.slice(0, 3));
const pts = A5.map(a => a.length > 0 && a.every(Boolean)); const passed = pts.filter(Boolean).length;
console.log(`\nRUBRIC (own, not independent): an attack passes only when ALL its asserts hold; 6 attacks + a clean console.`);
console.log(`الكاشير المستعجل R25 (شاشة البيع) at ${W}x${H}: attacks ${passed}/6 [${pts.map(Number).join(',')}] counts [${A5.map(a => a.length).join(',')}] console ${base ? 'clean' : 'ERRORS'}`);
const pass = passed === 6 && base;
console.log(pass ? `URGENT-CASHIER R25 all attacks pass at ${W}x${H}` : 'SOME ATTACK FAILS');
await browser.close(); process.exit(pass ? 0 : 1);
