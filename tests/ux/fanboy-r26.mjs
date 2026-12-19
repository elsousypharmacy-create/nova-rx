// SUPERSEDED IN PART (R27): empty cash no longer means «all cash» (confirm needs a paid amount), five quick buttons, unit slot always reserved, discount reason inside the discount card, 44px targets, sale-done card under the table; the pixel clip test tolerates <= 2/255 anti-alias noise.
// FANBOY-R26 (Nova 17th verdict on fb25r1218 = 8.7/10, hat = الكاشير المستعجل, sale screen, ALL remaining defects in one round): real mouse + REAL key-by-key typing at FB_W x FB_H (1366 and 1920). Run it against the PREVIOUS build to see each defect FAIL, then against the new build.
// A1 customer-search text survives leaving and coming back; A2 register window cancelled -> back in customer search with the number; A3 «المزيد» + Esc; A4 lists never cover headers / working row (5 lines); A5 top bar not clipped; A6 «عميل نقدي» clean; A7 «لسه ما اتدفعش» only with a total and nothing paid; A8 secondary texts >= 7:1 and nothing moved (RECTS_OUT / RECTS_IN compare two builds).
// RUBRIC: own, not independent. Run: python3 -m http.server 8766 &  NOVA_URL=http://127.0.0.1:8766/ FB_W=1920 FB_H=1080 SHOTS=preview-shots/r26 node tests/ux/fanboy-r26.mjs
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
const shotN = n => shot('r26-' + n);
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

const A5 = [[],[],[],[],[],[],[],[]]; const atk5 = (i, n, c, d = '') => { A5[i].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[attack ${i + 1}] ` + n + (d ? '  ' + d : '')); };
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
import { writeFileSync, readFileSync as rfs, existsSync } from 'node:fs';
const RECT_OUT = process.env.RECTS_OUT || '', RECT_IN = process.env.RECTS_IN || '';
const ALLR = () => page.evaluate(() => { const o = {}; for (const e of document.querySelectorAll('body [id]')) { if (/^(nxFlySum)$/.test(e.id) || e.closest('svg') || !e.getClientRects().length) continue; const b = e.getBoundingClientRect(); if (b.width < 1 || b.height < 1) continue; o[e.id] = [Math.round(b.left * 10) / 10, Math.round(b.top * 10) / 10, Math.round(b.width * 10) / 10, Math.round(b.height * 10) / 10]; } return o; });
const RECS = {};
const hitTop = (sel, sub) => page.evaluate(([sel, sub]) => { const e = document.querySelector(sel); if (!e) return false; const r = e.getBoundingClientRect(); const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!h && (e === h || e.contains(h) || h.contains(e)); }, [sel, sub]);
const lbl = ['', '', '', '', '', '', '', ''];
const cust = () => snapC();
const typeKeys = async (txt, ms = 110) => { for (const ch of txt) { await keyChar(ch); await page.waitForTimeout(ms); } };
const tagIsCust = s => /عميل/.test(s.tag);

await page.mouse.click(5, 300); await page.waitForTimeout(500);
await add('بنادول'); await page.waitForTimeout(900); await page.mouse.move(5, 700); await page.waitForTimeout(300);
console.log('BUILD', await page.evaluate(() => document.documentElement.dataset.nxBuild || 'none'));

// ================= ATTACK 1: the text typed in the customer search survives leaving and coming back
const keepCheck = async (txt, label, leave) => {
  await enterCust(); await typeKeys(txt); let s = await cust(); const typed = s.pv;
  await leave(); await page.waitForTimeout(500); const mid = await cust();
  await page.keyboard.type('x'); await page.keyboard.press('Backspace'); // the medicine box works in between
  await enterCust(); s = await cust(); await shotN('a1-' + label.replace(/\W+/g, '-').slice(0, 24));
  atk5(0, label + ': text typed char by char «' + txt + '», back to medicine, back to customer — the whole text is still there, focus in the customer box, results re-shown', typed === txt && !tagIsCust(mid) && s.open && tagIsCust(s) && s.pv === txt && s.act === 'uxCustPick' && s.mv === '' && !s.noProd, JSON.stringify({ typed, midTag: mid.tag, pv: s.pv, act: s.act, open: s.open, mv: s.mv, rows: s.rows }));
  await page.keyboard.press('Control+A'); await page.keyboard.press('Backspace'); await page.waitForTimeout(250); await leaveCust();
};
await keepCheck('أحمد محمد', 'name via the mode button', async () => { await mclick('#searchModeTag'); });
await keepCheck('محمد علي', 'name via Esc', async () => { await page.keyboard.press('Escape'); });
await keepCheck('01001234567', 'mobile via the mode button', async () => { await mclick('#searchModeTag'); });
// text survives two round trips and an added item; emptying it by hand empties it for good
await enterCust(); await typeKeys('سارة'); await mclick('#searchModeTag'); await page.waitForTimeout(400); await add('كونكور'); await page.waitForTimeout(500);
await enterCust(); let k2 = await cust(); await mclick('#searchModeTag'); await page.waitForTimeout(400); await enterCust(); const k3 = await cust();
atk5(0, 'two round trips and an item added in between: text «سارة» is still there', k2.pv === 'سارة' && k3.pv === 'سارة' && k3.open, JSON.stringify({ k2: k2.pv, k3: k3.pv }));
await page.keyboard.press('Control+A'); await page.keyboard.press('Backspace'); await page.waitForTimeout(250); await leaveCust(); await enterCust(); const k4 = await cust();
atk5(0, 'a text the cashier deleted by hand stays deleted', k4.pv === '', JSON.stringify({ pv: k4.pv })); await leaveCust();

// ================= ATTACK 2: cancelling the register window returns to customer search with the number
const regCancel = async (how) => {
  await enterCust(); await typeKeys('0507654321', 90); const n0 = await lines(); if (process.env.DBG) console.log('DBG reg', JSON.stringify(await cust()), await page.evaluate(() => document.querySelector('.ux-cpick-list') && document.querySelector('.ux-cpick-list').innerHTML.slice(0, 300)));
  await page.waitForSelector('.ux-cpick-list .ux-cpick-newc, .ux-cpick-list .ux-cpick-reg', { timeout: 4000 }); { const bb = await page.locator('.ux-cpick-list .ux-cpick-newc, .ux-cpick-list .ux-cpick-reg').first().boundingBox(); await page.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); } await page.waitForSelector('#novaQuickReg', { timeout: 4000 }); await page.waitForTimeout(400);
  const ph = await page.evaluate(() => document.getElementById('novaQrPhone').value); await shotN('a2-form-' + how);
  if (how === 'button') await mclick('#novaQrCancel'); else await page.keyboard.press('Escape');
  await page.waitForTimeout(1600); const s = await cust(), n1 = await lines(), gone = await page.evaluate(() => !document.getElementById('novaQuickReg'));
  await shotN('a2-back-' + how);
  atk5(1, 'register window cancelled with ' + (how === 'button' ? 'the «إلغاء» button' : 'Esc') + ': back in customer search, tag «عميل», the same number is in the box, focus in the box, the invoice item(s) intact', gone && ph.replace(/\D/g, '') === '0507654321' && s.open && tagIsCust(s) && s.pv === '0507654321' && s.act === 'uxCustPick' && s.mv === '' && n1 === n0 && !s.noProd, JSON.stringify({ gone, ph, pv: s.pv, open: s.open, tag: s.tag, act: s.act, n0, n1 }));
  await page.keyboard.press('Control+A'); await page.keyboard.press('Backspace'); await page.waitForTimeout(250); await leaveCust();
};
await regCancel('button'); await regCancel('esc');

// ================= ATTACK 3: «المزيد» then Esc
const moreState = () => page.evaluate(() => { const m = document.getElementById('novaSaleMoreMenu'), sb = document.getElementById('suggestionsBox'), a = document.activeElement, i = document.getElementById('uxCustPick'), pk = document.querySelector('.ux-cpick'); return { menu: !!m && !m.hidden && m.getClientRects().length > 0, sugg: !!sb && sb.classList.contains('open') && sb.getClientRects().length > 0, act: a && (a.id || a.tagName), mv: document.getElementById('mainSearchInput').value, pv: i ? i.value : null, pk: !!pk && !pk.hidden && pk.getClientRects().length > 0, noProd: /لا توجد منتجات/.test(document.body.innerText) }; });
const moreSeq = async (label, pre, wantInput) => {
  await page.mouse.click(5, 300); await page.waitForTimeout(300); await page.evaluate(() => { const m = document.getElementById('mainSearchInput'); m.value = ''; }); if (pre) await pre();
  await mclick('#btnSaleMore'); await page.waitForTimeout(600); const a = await moreState(); await shotN('a3-more-' + label.replace(/\W+/g, '-').slice(0, 14));
  await page.keyboard.press('Escape'); await page.waitForTimeout(500); const b = await moreState();
  atk5(2, label + ': after «المزيد» the focus is back in the search box (menu may stay open)', a.act === wantInput, JSON.stringify(a));
  atk5(2, label + ': ONE Esc closes the menu only — no search list opens, no mode change, no lost text, focus in the search box', !b.menu && !b.sugg && b.act === wantInput && !b.noProd && (wantInput !== 'uxCustPick' || b.pk), JSON.stringify(b));
  return b;
};
const b1 = await moreSeq('plain', null, 'mainSearchInput');
await page.keyboard.type('بن', { delay: 40 }); await page.waitForTimeout(500); const ty = await moreState(); atk5(2, 'plain: typing right after goes into the search box (list opens for the typed text)', ty.mv === 'بن' && ty.sugg, JSON.stringify(ty)); await page.keyboard.press('Control+A'); await page.keyboard.press('Backspace'); await page.keyboard.press('Escape'); await page.waitForTimeout(300);
await moreSeq('with-search-list-open', async () => { await mclick('#mainSearchInput'); await page.keyboard.type('بن', { delay: 30 }); await page.waitForTimeout(500); }, 'mainSearchInput');
await page.keyboard.press('Control+A'); await page.keyboard.press('Backspace'); await page.keyboard.press('Escape'); await page.waitForTimeout(300);
await moreSeq('in-customer-search', async () => { await enterCust(); await typeKeys('محم', 80); }, 'uxCustPick');
const st3 = await moreState(); await page.keyboard.type('x'); await page.keyboard.press('Backspace'); await page.waitForTimeout(200); const stT = await moreState();
atk5(2, 'in customer search: typing after the menu closed continues in the customer box', stT.pv === 'محم' && stT.pk, JSON.stringify(stT)); await page.keyboard.press('Control+A'); await page.keyboard.press('Backspace'); await leaveCust();
// focus lost (click on an empty area) then Esc: nothing open -> focus goes to the search box, no list
await page.mouse.click(5, 650); await page.waitForTimeout(300); await page.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); }); await page.waitForTimeout(200); const lost = await moreState(); await page.keyboard.press('Escape'); await page.waitForTimeout(400); const back = await moreState();
atk5(2, 'focus lost (clicked on the empty area), Esc with nothing open: focus returns to the search box, no search list opens', lost.act !== 'mainSearchInput' && back.act === 'mainSearchInput' && !back.sugg && !back.menu, JSON.stringify({ lost: lost.act, back }));
await page.keyboard.type('بن', { delay: 40 }); await page.waitForTimeout(400); const ty2 = await moreState(); atk5(2, 'and typing after that works at once', ty2.mv === 'بن', JSON.stringify(ty2)); await page.keyboard.press('Control+A'); await page.keyboard.press('Backspace'); await page.keyboard.press('Escape');
// «المزيد» pressed twice (open, close)
await mclick('#btnSaleMore'); await page.waitForTimeout(400); await mclick('#btnSaleMore'); await page.waitForTimeout(500); const tw = await moreState();
atk5(2, '«المزيد» pressed twice: menu closed, focus in the search box, no list', !tw.menu && tw.act === 'mainSearchInput' && !tw.sugg, JSON.stringify(tw));

// ================= ATTACK 4: lists never cover the price headers / the working row; total, confirm and cash stay visible (5 items)
await clearCart(); for (const q of ['بنادول', 'كونكور', 'فيتامين سي', 'شامبو', 'صابون']) await add(q); await page.waitForTimeout(700); await page.mouse.move(5, 700);
const n5 = await lines(); atk5(3, 'a 5-line invoice is on screen', n5 === 5, 'lines ' + n5);
const HEAD = () => page.evaluate(() => { const ths = [...document.querySelectorAll('#invoiceTableBody')[0].closest('table').querySelectorAll('thead th')].filter(t => t.getClientRects().length); return ths.map(t => { const r = t.getBoundingClientRect(); const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { t: t.textContent.trim().slice(0, 12), top: Math.round(r.top), bottom: Math.round(r.bottom), seen: !!h && t.contains(h) }; }); });
const covCheck = async (label, openFn, closeFn, tag) => {
  await openFn(); await page.waitForTimeout(650); await page.mouse.move(5, 700); await page.waitForTimeout(250);
  const hd = await HEAD(), ls = await linesSeen(), v = await fourVis(), lastN = ls.rows[ls.rows.length - 1];
  const lr = await page.evaluate(() => { const out = []; for (const s of ['#suggestionsBox.open', '.ux-cpick-list', '#nxDiscWhy', '#nxPayPop', '#novaSaleMoreMenu', '#nxDlvAddr']) { const e = document.querySelector(s); if (e && e.getClientRects().length && e.getBoundingClientRect().height > 8) { const r = e.getBoundingClientRect(); out.push([s, Math.round(r.top), Math.round(r.bottom), Math.round(r.left), Math.round(r.right)]); } } return out; });
  await shotN('a4-' + tag);
  atk5(3, label + ': column headers («الصنف» «الكمية» «السعر» «الإجمالي») all visible, nothing on top of them', hd.length >= 3 && hd.every(h => h.seen), JSON.stringify({ hd, lr }));
  atk5(3, label + ': every invoice line incl. the working (last) one is readable, total / confirm / cash visible', ls.rows.length === 5 && ls.rows.every(r => r.direct) && v.go && v.cash && v.tot, JSON.stringify({ rows: ls.rows.map(r => r.name + ':' + r.direct), v }));
  await closeFn(); await page.waitForTimeout(450);
};
await covCheck('medicine search list', async () => { await openSearch('ب'); }, async () => { await page.keyboard.press('Escape'); await page.mouse.click(5, 650); }, 'search');
await covCheck('customer list (empty)', async () => { await enterCust(); }, async () => { await leaveCust(); }, 'cust-empty');
await covCheck('customer list (results)', async () => { await enterCust(); await typeKeys('محم', 70); }, async () => { await page.keyboard.press('Control+A'); await page.keyboard.press('Backspace'); await leaveCust(); }, 'cust-results');
await covCheck('discount window', async () => { await mclick('#nxDiscBtn'); }, async () => { await closeAll(); }, 'disc');
await covCheck('other payment methods', async () => { await mclick('#nxPayMore'); }, async () => { await closeAll(); }, 'pay');
await covCheck('«المزيد» menu', async () => { await mclick('#btnSaleMore'); }, async () => { await page.keyboard.press('Escape'); await page.mouse.click(5, 650); }, 'more');

// ================= ATTACK 5 + 6: nothing is clipped in the top bar / button bar; «عميل نقدي» has no stray mark
await clearCart(); await page.waitForTimeout(400);
const clipTest = async (label, tag) => {
  await page.mouse.click(5, 650); await page.waitForTimeout(500); await page.mouse.move(5, 700); await page.waitForTimeout(300);
  const mr = await page.evaluate(() => Math.floor(document.getElementById('nxCustLine').getBoundingClientRect().right) - 10); const region = { x: 0, y: 0, width: mr, height: 122 }; /* the 1px antialias fringe of the search box focus ring at y=123 is outside this crop */
  const a = await page.screenshot({ clip: region });
  await page.addStyleTag({ content: '.nova-nav,.nova-nav-row,.nova-nav *,.nova-sale-actions,.nova-sale-actions *,#nxCustLine,#nxCustLine *,.search-container,.search-container *{overflow:visible!important;text-overflow:clip!important}.nova-sale-actions *::after,.nova-sale-actions *::before,.nova-sale-actions::after,#btnAddLoyalty::after{overflow:visible!important;text-overflow:clip!important}' });
  await page.waitForTimeout(250); const b = await page.screenshot({ clip: region });
  await page.evaluate(() => { for (const s of document.querySelectorAll('style')) if (/overflow:visible!important;text-overflow:clip!important/.test(s.textContent)) s.remove(); }); await page.waitForTimeout(250);
  if (SHOTS) { const { writeFileSync: w } = await import('node:fs'); w(`${SHOTS}/r26-a5-bar-${tag}-${W}.png`, a); }
  /* R27: sub-visible anti-aliasing noise (<= 2/255 on a rounded corner pixel) is not a clip: compare the two pictures pixel by pixel in the page */
  const maxDiff = await page.evaluate(async ([x, y]) => { const load = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + src; }); const [ia, ib] = await Promise.all([load(x), load(y)]); const g = i => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const t = c.getContext('2d'); t.drawImage(i, 0, 0); return t.getImageData(0, 0, i.width, i.height).data; }; const da = g(ia), db = g(ib); let m = 0; for (let k = 0; k < da.length; k++) m = Math.max(m, Math.abs(da[k] - db[k])); return m; }, [a.toString('base64'), b.toString('base64')]);
  const same = Buffer.compare(a, b) === 0 || maxDiff <= 2; if (!same && SHOTS) { const { writeFileSync: w } = await import('node:fs'); w(`${SHOTS}/r26-a5-bar-${tag}-${W}-NOCLIP.png`, b); }
  const geo = await page.evaluate(() => { const nav = document.querySelector('.nova-nav'), nr = nav.getBoundingClientRect(), cr = { top: nr.top, bottom: nr.top + nav.clientHeight }; const tabs = [...nav.children].filter(t => t.getClientRects().length).map(t => { const r = t.getBoundingClientRect(); return { t: t.textContent.trim().slice(0, 10), top: Math.round(r.top * 10) / 10, bottom: Math.round(r.bottom * 10) / 10, h: Math.round(r.height), outer: /\d+px \d+px \d+px (?!0px)\d+px/.test(getComputedStyle(t).boxShadow.replace(/rgba?\([^)]*\)/g, '')) && !/inset/.test(getComputedStyle(t).boxShadow) }; }); const btns = [...document.querySelectorAll('.nova-sale-actions>*')].filter(t => t.getClientRects().length && t.getBoundingClientRect().height > 0).map(t => { const r = t.getBoundingClientRect(); return { id: t.id || t.className.toString().slice(0, 12), h: Math.round(r.height), w: Math.round(r.width) }; }); return { navTop: Math.round(cr.top), navBottom: Math.round(cr.bottom), tabs, btns }; });
  const insideNav = geo.tabs.every(t => t.top >= geo.navTop - 0.5 && t.bottom <= geo.navBottom + 0.5), tall = geo.tabs.every(t => t.h >= 44) && geo.btns.filter(b => b.h > 20).every(b => b.h >= 44), outer = geo.tabs.some(t => t.outer);
  atk5(4, label + ': pixel test — drawing the top bar with every clipping switched off gives the SAME picture (no title, shadow or descender is cut)', same, 'clip test same=' + same);
  atk5(4, label + ': every top-bar tab sits inside the bar (no part cut) with no outer shadow that the bar would clip; tabs and bar buttons >= 44px high', insideNav && !outer && tall, JSON.stringify({ insideNav, outer, tall, navTop: geo.navTop, navBottom: geo.navBottom, tabs: geo.tabs.map(t => t.t + ':' + t.top + '-' + t.bottom + ':' + t.h), btns: geo.btns }));
  const chip = await page.evaluate(() => { const c = document.getElementById('btnAddLoyalty'), a = getComputedStyle(c, '::after'); const fs = parseFloat(a.fontSize); return { content: a.content, lh: a.lineHeight, fs, ov: a.overflow, h: a.height }; });
  const clean = chip.content.replace(/"/g, '');
  atk5(5, label + ': the customer chip reads exactly «' + clean + '» — no extra comma / mark, and its text box is tall enough not to cut the letter tails (line height ' + chip.lh + ' for ' + chip.fs + 'px)', /^[؀-ۿ ]+$/.test(clean) && !/[،,.·]/.test(clean) && (parseFloat(chip.lh) || chip.fs * 1.5) >= chip.fs * 1.45, JSON.stringify(chip));
};
await clipTest('empty invoice', 'empty'); await add('بنادول'); await page.waitForTimeout(800); await clipTest('invoice with an item', 'item');

// ================= ATTACK 7: «لسه ما اتدفعش» only when there is a total and nothing is paid
await clearCart(); await page.waitForTimeout(500); await page.mouse.click(5, 650); await page.waitForTimeout(400);
const payS = () => page.evaluate(() => { const c = document.getElementById('nxP_cash'); const sh = [...document.querySelectorAll('body *')].some(e => e.getClientRects().length && /لسه ما اتدفعش/.test(e.textContent) && e.children.length === 0); return { ph: c.placeholder, v: c.value, phVisible: !c.value && !!c.placeholder && c.getClientRects().length > 0, textShown: sh, rem: document.getElementById('nxPayRem').textContent.replace(/\s+/g, ' ').trim(), tot: document.getElementById('displayGrandTotal').textContent.trim() }; });
const e0 = await payS(), y0 = await Y(); await shotN('a7-empty');
await add('بنادول'); await page.waitForTimeout(700); await page.mouse.move(5, 700); await page.waitForTimeout(300); const e1 = await payS(), y1 = await Y(); await shotN('a7-unpaid');
await typeCash('20'); await page.waitForTimeout(400); const e2 = await payS(), y2 = await Y(); await shotN('a7-paid');
atk5(6, 'EMPTY invoice: no «لسه ما اتدفعش» (placeholder empty, nothing shown); total 0.00', !e0.phVisible && !/لسه ما اتدفعش/.test(e0.ph) && !e0.textShown && /0\.00/.test(e0.tot), JSON.stringify(e0));
atk5(6, 'ITEM added, nothing paid: «لسه ما اتدفعش» shown and «المتبقي» = the whole total', e1.phVisible && /لسه ما اتدفعش/.test(e1.ph) && e1.rem.includes('13.50'), JSON.stringify(e1));
atk5(6, 'PAID (20): the message is gone (box filled) and the change shows', !e2.phVisible && e2.v === '20' && /الباقي للعميل/.test(e2.rem), JSON.stringify(e2));
const dyy = Math.max(...['go', 'dlv', 'rc', 'rem', 'cash', 'tot'].flatMap(k => [Math.abs(y0[k][0] - y1[k][0]), Math.abs(y1[k][0] - y2[k][0]), Math.abs(y0[k][0] - y2[k][0])]));
atk5(6, 'zero movement: confirm / cash / total / remaining / delivery / receipt y identical (<= 2px) in empty / unpaid / paid  [' + ['go', 'cash', 'tot', 'rem'].map(k => k + ' ' + y0[k][0] + '/' + y1[k][0] + '/' + y2[k][0]).join(' | ') + ']', dyy <= 2, 'max ' + dyy);
console.log('CONFIRM-Y', y0.go[0], y1.go[0], y2.go[0]);
await typeCash(''); await page.waitForTimeout(300);

// ================= ATTACK 8: secondary texts readable (contrast >= 7:1) in the three sale states + nothing moved
const CT8 = async () => page.evaluate(() => { const parse = c => { const m = c.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m.length > 3 ? m[3] : 1 }; }; const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); }; const cr = (a, b) => (Math.max(lum(a), lum(b)) + .05) / (Math.min(lum(a), lum(b)) + .05);
  const bgOf = e => { while (e) { const c = parse(getComputedStyle(e).backgroundColor); if (c.a > 0.9) return c; e = e.parentElement; } return { r: 255, g: 255, b: 255, a: 1 }; };
  const out = {}; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const t = n.nodeValue.trim(); if (!t || !/[0-9A-Za-z\u0600-\u06FF]/.test(t)) continue; const e = n.parentElement; if (!e.getClientRects().length || e.closest('svg,script,style') || e.closest('#novaPageView:not([hidden])')) continue; const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || parseFloat(cs.fontSize) < 1) continue; if (e.closest('.nx-go')) continue;
    let op = 1, p = e; while (p) { op *= +getComputedStyle(p).opacity; p = p.parentElement; } if (op === 0) continue; const col = parse(cs.color), bg = bgOf(e); const eff = { r: col.r * op + bg.r * (1 - op), g: col.g * op + bg.g * (1 - op), b: col.b * op + bg.b * (1 - op) }; const c = Math.round(cr(eff, bg) * 10) / 10; if (c < 7) { const k = (e.id || e.className.toString().slice(0, 24)) + '|' + t.slice(0, 14); out[k] = { c, fs: cs.fontSize, col: cs.color, op: Math.round(op * 100) / 100 }; } }
  for (const i of document.querySelectorAll('input,textarea')) { if (i.value || !i.placeholder || !i.getClientRects().length) continue; const pc = getComputedStyle(i, '::placeholder'); const c = Math.round(cr(parse(pc.color), bgOf(i)) * 10) / 10; if (c < 7) out['PH:' + (i.id || i.className.toString().slice(0, 18))] = { c, fs: pc.fontSize, col: pc.color }; }
  return out; });
const st8 = {};
await clearCart(); await page.waitForTimeout(500); await page.mouse.click(5, 650); await page.waitForTimeout(400); st8.empty = await CT8(); RECS.empty = await ALLR(); await shotN('a8-empty');
await add('بنادول'); await page.waitForTimeout(800); await page.mouse.move(5, 700); await page.waitForTimeout(300); st8.item = await CT8(); RECS.item = await ALLR(); await shotN('a8-item');
await enterCust(); await typeKeys('محم', 70); await page.mouse.move(5, 700); await page.waitForTimeout(300); st8.cust = await CT8(); RECS.cust = await ALLR(); await shotN('a8-cust'); await page.keyboard.press('Control+A'); await page.keyboard.press('Backspace'); await leaveCust();
for (const k of ['empty', 'item', 'cust']) atk5(7, 'state «' + k + '»: every text on the sale screen (labels, helper, placeholders, tabs, bar buttons) has contrast >= 7:1', Object.keys(st8[k]).length === 0, JSON.stringify(st8[k]));
if (RECT_OUT) writeFileSync(RECT_OUT, JSON.stringify(RECS));
if (RECT_IN && existsSync(RECT_IN)) { const old = JSON.parse(rfs(RECT_IN, 'utf8')); for (const st of ['empty', 'item', 'cust']) { let m = 0, who = ''; for (const id of Object.keys(old[st] || {})) { const a = old[st][id], b = RECS[st][id]; if (!b) continue; for (let i = 0; i < 4; i++) { const d = Math.abs(a[i] - b[i]); if (d > m) { m = d; who = id; } } } atk5(7, 'state «' + st + '»: NOTHING moved or resized versus the previous build (every element with an id, max difference <= 2px)', m <= 2, 'max ' + Math.round(m * 10) / 10 + ' (' + who + ')'); } }

const pts = A5.map(a => a.length > 0 && a.every(Boolean)); const passed = pts.filter(Boolean).length; const base = errors.length === 0; if (!base) console.log('PAGE ERRORS', errors.slice(0, 3));
console.log('RUBRIC (own, not independent): an attack passes only when ALL its asserts hold; 8 attacks + a clean console.');
console.log(`الكاشير المستعجل R26 (شاشة البيع) at ${W}x${H}: attacks ${passed}/8 [${pts.map(Number).join(',')}] counts [${A5.map(a => a.length).join(',')}] console ${base ? 'clean' : 'ERRORS'}`);
await browser.close(); if (passed < 8 || !base) { console.log('URGENT-CASHIER R26 FAILED'); process.exit(1); } console.log(`URGENT-CASHIER R26 all attacks pass at ${W}x${H}`);
