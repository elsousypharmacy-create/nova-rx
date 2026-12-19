// SUPERSEDED IN PART (R24): the credit limit is no longer folded behind «خيارات إضافية» — R24 item 3 shows name, mobile, address and credit limit together (see fanboy-r24.mjs).
// FANBOY-R23 (Nova 14th verdict on R22 = 8.5/10, hat = الكاشير المستعجل, sale screen, ALL remaining defects in one round): real mouse + keyboard at FB_W x FB_H (1366 and 1920 are the acceptance sizes).
// Attack 1 (item 1): the discount reason, the other pay methods and the delivery address windows never hide the name / quantity / line total of what is being sold (1 line, and 6 lines = strip fallback), confirm + cash + total stay visible and the confirm button does not move.
// Attack 2 (item 2): the customer slot is reserved (quiet «بدون عميل» line, same height): the first invoice line does not move when a customer is attached or removed (<= 2px).
// Attack 3 (item 3): in customer search a press anywhere on the search box (3 presses, 3 places) and typing keep the customer search; only the mode button / Esc change the mode.
// Attack 4 (item 4): register-customer window: white address field with contrast >= 4.5 (text + placeholder + labels), credit limit folded behind «خيارات إضافية», saving works without touching it.
// Attack 5 (item 5): banknote buttons 20/50/100/200 under the cash box: one press fills «المدفوع», change shows, confirm ready, nothing moves (the row is drawn from the empty invoice), sale goes through.
// Attack 6 (item 6): the search list starts under the invoice lines, never covers the lines / total / confirm, stays inside the screen, and every result is reachable with a clear «more results» line.
// Attack 7 (item 7): small texts: column headers, F9 chip, supplier button (>= 44px high, narrow), discount box placeholder + kind labels; no enabled text below contrast 4.5.
// RUBRIC: own, not independent: an attack passes only when ALL its asserts hold; 7 attacks + a clean console.
// Run: python3 -m http.server 8765 &  NOVA_URL=http://127.0.0.1:8765/ FB_W=1920 FB_H=1080 SHOTS=preview-shots/r23 node tests/ux/fanboy-r23.mjs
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
  atk(atkIx, label + ': confirm, cash and total stay visible (nothing on top of them) and the window is inside the screen (other pay methods: under their button in the pay column, R30; delivery address: beside the column)', vis.go && vis.cash && vis.tot && (/^discount/.test(label) ? !fr /* R27 correction (owner 08:52): a discount has NO reason window */ : (/^other pay/.test(label) ? (fr && fr.l >= col.l - 1 && fr.r <= col.r + 1 && fr.b <= H - 12) : (fr && fr.r <= col.l + 1 && fr.l >= 0 && fr.b <= H))), JSON.stringify({ vis, fr, colL: col.l }));
  atk(atkIx, label + ': confirm / cash / total / remaining / delivery / receipt do not move (<= 2px)', mv <= 2, 'moved ' + mv);
  await closeFn(); await page.waitForTimeout(450);
};
const fmt = n => Math.round(n * 10) / 10;

// ================= EMPTY invoice: reserved customer slot + banknote row are already drawn
const slotE = await rectOf('#nxCustLine'), denE = await rectOf('#nxPayDen'), YE = await YY(); await shot('r23-a2-empty');
const slotTxtE = await page.evaluate(() => getComputedStyle(document.getElementById('nxCustLine'), '::before').content);
await add('بنادول'); await page.waitForTimeout(900); await page.mouse.move(5, 700); await page.waitForTimeout(300);
const y0 = await firstY(), slot0 = await rectOf('#nxCustLine'), den0 = await rectOf('#nxPayDen'), Y0 = await YY(); await shot('r23-a2-no-customer');

// ================= ATTACK 1 (1 line): discount reason + other methods
await flyCheck(0, 'discount panel, no reason window (1 line)', async () => { await mclick('#nxDiscBtn'); }, closeAll, 'discount-1line');
await flyCheck(0, 'other pay methods window (1 line)', async () => { await mclick('#nxPayMore'); }, closeAll, 'more-1line');

// ================= ATTACK 4: register window
await mclick('#btnAddLoyalty'); await page.waitForTimeout(450); await page.keyboard.type('منى السيد', { delay: 20 }); await page.waitForTimeout(450);
await page.keyboard.press('Enter'); await page.waitForTimeout(700); await shot('r23-a4-register');
const reg = await page.evaluate(() => {
  const parse = c => { const m = c.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m.length > 3 ? m[3] : 1 }; };
  const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const bgOf = e => { while (e) { const c = parse(getComputedStyle(e).backgroundColor); if (c.a > 0.9) return c; e = e.parentElement; } return { r: 255, g: 255, b: 255, a: 1 }; };
  const vis = e => !!e && e.getClientRects().length > 0;
  const a = document.getElementById('novaQrAddr'), n = document.getElementById('novaQrName'), p = document.getElementById('novaQrPhone'), l = document.getElementById('novaQrLimit'), mb = document.getElementById('novaQrMoreBtn');
  const acs = getComputedStyle(a), abg = parse(acs.backgroundColor), ph = getComputedStyle(a, '::placeholder');
  const labels = [...document.querySelectorAll('#novaQuickRegForm label')].filter(vis).map(x => ({ t: x.textContent.trim().slice(0, 14), c: Math.round(cr(parse(getComputedStyle(x).color), bgOf(x)) * 10) / 10 }));
  return { addrBg: acs.backgroundColor, addrWhite: abg.r > 245 && abg.g > 245 && abg.b > 245, addrText: Math.round(cr(parse(acs.color), abg) * 10) / 10, addrPh: Math.round(cr(parse(ph.color), abg) * 10) / 10, labels, lowLabel: labels.filter(x => x.c < 4.5), nameVal: n.value, vis: { name: vis(n), phone: vis(p), addr: vis(a), limit: vis(l) }, moreBtn: mb ? mb.textContent.trim() : null, moreH: mb ? mb.getBoundingClientRect().height : 0 };
});
console.log('REG', JSON.stringify(reg));
atk(3, 'register window: the address field is WHITE (like the others) with text contrast >= 4.5 and a placeholder contrast >= 4.5; every visible label >= 4.5', reg.addrWhite && reg.addrText >= 4.5 && reg.addrPh >= 4.5 && reg.lowLabel.length === 0, JSON.stringify({ bg: reg.addrBg, t: reg.addrText, ph: reg.addrPh, low: reg.lowLabel }));
atk(3, 'register window (R24: superseded fold): name, mobile, address and the credit limit are all visible', reg.vis.name && reg.vis.phone && reg.vis.addr && reg.vis.limit, JSON.stringify({ vis: reg.vis }));
await page.keyboard.type('01098765432', { delay: 15 }); await page.locator('#novaQrAddr').fill('شارع الثورة 3'); await shot('r23-a4-register-filled'); await page.locator('#novaQrAddr').press('Enter'); await page.waitForTimeout(900);
const CU = await page.evaluate(() => ({ att: window.novaAttachedCustomer && window.novaAttachedCustomer.name, addr: window.novaAttachedCustomer && window.novaAttachedCustomer.address, lim: window.novaAttachedCustomer && window.novaAttachedCustomer.creditLimit, act: document.activeElement.id, dlg: !!document.getElementById('novaQuickReg') }));
console.log('SAVED', JSON.stringify(CU));
atk(3, 'saving works without ever touching the credit limit: window closed, customer attached with the typed name + address, cursor back in the search', CU.att === 'منى السيد' && CU.addr === 'شارع الثورة 3' && !CU.dlg && CU.act === 'mainSearchInput', JSON.stringify(CU));
await page.waitForTimeout(500); await page.mouse.move(5, 700); await page.waitForTimeout(300);
const y1 = await firstY(), slot1 = await rectOf('#nxCustLine'), Y1c = await YY(); await shot('r23-a2-with-customer');

// ================= ATTACK 1: delivery address window (needs the customer)
await flyCheck(0, 'delivery address window (1 line)', async () => { await mclick('#nxDlv'); }, async () => { await mclick('#nxDlv'); await page.waitForTimeout(300); }, 'delivery-1line');

// ================= ATTACK 2: remove the customer
await page.evaluate(() => { const b = document.querySelector('#nxCustLine #novaCustCardX'); b && b.click(); }); await page.waitForTimeout(800); await page.mouse.move(5, 700); await page.waitForTimeout(300);
const y2 = await firstY(), slot2 = await rectOf('#nxCustLine'); await shot('r23-a2-customer-removed');
const hs = (a, b) => a && b ? Math.max(Math.abs(a.t - b.t), Math.abs(a.b - b.b), Math.abs(a.l - b.l), Math.abs(a.r - b.r)) : 999;
console.log('SLOT', JSON.stringify({ slotE, slot0, slot1, slot2, y0, y1, y2, txt: slotTxtE }));
atk(1, 'the customer slot is drawn from the empty invoice as a quiet «بدون عميل · بيع نقدي» line with the SAME rect as with a customer (<= 2px)', !!slotE && hs(slotE, slot0) <= 2 && hs(slot0, slot1) <= 2 && hs(slot1, slot2) <= 2 && /بدون عميل/.test(slotTxtE), JSON.stringify({ e: slotE && [slotE.t, slotE.b], s0: slot0 && [slot0.t, slot0.b], s1: slot1 && [slot1.t, slot1.b], s2: slot2 && [slot2.t, slot2.b], txt: slotTxtE }));
atk(1, 'first invoice line y: no customer -> customer attached -> customer removed: <= 2px each way', Math.abs(y1 - y0) <= 2 && Math.abs(y2 - y0) <= 2, `y ${y0} -> ${y1} -> ${y2} (diff ${fmt(y1 - y0)} / ${fmt(y2 - y0)})`);
atk(1, 'the pay column does not move when the customer is attached / removed (confirm, cash, total, remaining, delivery, receipt <= 2px)', dmax(Y0, Y1c) <= 2 && dmax(Y1c, await YY()) <= 2, 'moved ' + dmax(Y0, Y1c));

// ================= ATTACK 3: presses inside the customer search never flip it
await mclick('#searchModeTag'); await page.waitForTimeout(500);
const mst = () => page.evaluate(() => ({ tag: getComputedStyle(document.getElementById('searchModeTag'), '::after').content, cp: document.body.classList.contains('nx-cpick'), pick: !!document.querySelector('.ux-cpick:not([hidden])'), act: document.activeElement.id }));
const gm = await page.evaluate(() => { const r = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; }; return { cont: r('.search-container'), pk: r('#uxCustPick'), box: r('.ux-cpick-box'), inp: r('#mainSearchInput'), tag: r('#searchModeTag') }; });
const m0 = await mst(); await shot('r23-a3-customer-mode');
const spots = [['inside the customer field', (gm.pk.l + gm.pk.r) / 2, (gm.pk.t + gm.pk.b) / 2], ['left edge of the search box', gm.cont.l + 7, (gm.cont.t + gm.cont.b) / 2], ['blank part right of the field', gm.box.r - 3, (gm.cont.t + gm.cont.b) / 2]];
const pressed = [];
for (const [nm, x, y] of spots) { await page.mouse.click(x, y); await page.waitForTimeout(350); pressed.push({ nm, ...(await mst()) }); }
await page.keyboard.type('من', { delay: 40 }); await page.waitForTimeout(500);
const m1 = await mst(), listRows = await page.evaluate(() => document.querySelectorAll('.ux-cpick-list [data-i], .ux-cpick-list .ux-cpick-row').length), pv = await page.evaluate(() => document.getElementById('uxCustPick').value);
await shot('r23-a3-after-presses');
console.log('PRESS', JSON.stringify({ m0, pressed, m1, listRows, pv }));
atk(2, 'customer search is on («بحث: عميل») before the presses and the customer field has focus', m0.tag.includes('عميل') && m0.cp && m0.pick && m0.act === 'uxCustPick', JSON.stringify(m0));
atk(2, 'three presses in three places of the search box never change the mode: tag still «بحث: عميل», customer field still open and focused', pressed.every(p => p.tag.includes('عميل') && p.cp && p.pick && p.act === 'uxCustPick'), JSON.stringify(pressed));
atk(2, 'typing after the presses goes to the customer search: the text is in the customer field and the customer results show', m1.tag.includes('عميل') && pv === 'من' && listRows >= 1, JSON.stringify({ m1, pv, listRows }));
await page.keyboard.press('Escape'); await page.waitForTimeout(400); const m2 = await mst();
atk(2, 'Esc is still the way back: «بحث: دواء» and the cursor in the medicine search', m2.tag.includes('دواء') && !m2.pick && m2.act === 'mainSearchInput', JSON.stringify(m2));

// ================= ATTACK 6: result list with an item in the invoice
await page.locator('#mainSearchInput').click(); await page.locator('#mainSearchInput').fill(''); await page.locator('#mainSearchInput').type('بانادول', { delay: 10 }); await page.waitForSelector('#suggestionsBox .suggestion-item', { state: 'visible' }); await page.waitForTimeout(1000); await page.mouse.move(5, 700); await page.waitForTimeout(200);
const sl = await page.evaluate(() => {
  const b = document.getElementById('suggestionsBox'), r = b.getBoundingClientRect(), rows = [...document.querySelectorAll('#invoiceTableBody tr[data-id]')].map(x => x.getBoundingClientRect()), last = rows[rows.length - 1];
  const rc = s => { const e = document.querySelector(s); if (!e) return null; const q = e.getBoundingClientRect(); return { l: q.left, t: q.top, r: q.right, b: q.bottom }; };
  const hit = (a, c) => a && c && a.l < c.right && a.r > c.left && a.t < c.bottom && a.b > c.top;
  const box = { l: r.left, t: r.top, r: r.right, b: r.bottom }, items = [...b.querySelectorAll('.suggestion-item')];
  const lastItem = items[items.length - 1]; b.scrollTop = b.scrollHeight; const li = lastItem.getBoundingClientRect(), after = b.getBoundingClientRect(); b.scrollTop = 0;
  const hint = b.querySelector('.nx-more-hint');
  return { box, lastRowBottom: last.bottom, cover: { rows: rows.some(q => q.bottom > r.top + 1 && q.top < r.bottom), go: hit(box, { left: rc('#btnCheckout').l, right: rc('#btnCheckout').r, top: rc('#btnCheckout').t, bottom: rc('#btnCheckout').b }), tot: hit(box, { left: rc('#displayGrandTotal').l, right: rc('#displayGrandTotal').r, top: rc('#displayGrandTotal').t, bottom: rc('#displayGrandTotal').b }), cash: hit(box, { left: rc('#nxP_cash').l, right: rc('#nxP_cash').r, top: rc('#nxP_cash').t, bottom: rc('#nxP_cash').b }) }, n: items.length, scrollable: b.scrollHeight > b.clientHeight + 1, lastReach: li.top >= after.top - 1 && li.bottom <= after.bottom + 1, hint: hint && !hint.hidden ? hint.textContent : '', hintVisible: !!(hint && !hint.hidden && hint.getBoundingClientRect().height > 10), vh: innerHeight, inside: box.b <= innerHeight && box.l >= 0 && box.r <= innerWidth };
});
await shot('r23-a6-search-with-item');
console.log('SEARCHLIST', JSON.stringify(sl));
atk(5, 'search list with an item in the invoice: it starts UNDER the invoice line (does not cover any line) and sits inside the screen', sl.box.t >= sl.lastRowBottom - 1 && !sl.cover.rows && sl.inside, JSON.stringify({ top: sl.box.t, lastRowBottom: sl.lastRowBottom, bottom: sl.box.b, vh: sl.vh }));
atk(5, 'the list does not touch the total, the cash box or the confirm button', !sl.cover.go && !sl.cover.tot && !sl.cover.cash, JSON.stringify(sl.cover));
atk(5, 'all ' + sl.n + ' results are reachable (scroll to the end shows the last one fully inside the list) and, when not all fit, a clear «نتائج أكتر» line is visible', sl.n >= 8 && sl.lastReach && (!sl.scrollable || sl.hintVisible), JSON.stringify({ n: sl.n, lastReach: sl.lastReach, scrollable: sl.scrollable, hint: sl.hint, hintVisible: sl.hintVisible }));
// supplier button + list texts (item 7)
const sup = await page.evaluate(() => { const e = document.querySelector('#suggestionsBox .su-btn'), r = e.getBoundingClientRect(), z = document.getElementById('nxSaleBar').getBoundingClientRect().width / document.getElementById('nxSaleBar').offsetWidth; return { w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10, z, wc: Math.round(r.width / z * 10) / 10, hc: Math.round(r.height / z * 10) / 10, all: [...document.querySelectorAll('#suggestionsBox .su-btn')].every(b => { const q = b.getBoundingClientRect(); return q.height / z >= 43.5 && q.width / z <= 64; }) }; });
console.log('SUPPLIER', JSON.stringify(sup));
await shot('r23-a7-supplier-row');
atk(6, 'supplier button: >= 44px high and narrow (<= 64px css = <= 80 drawn at 1920; was 92x48) on every row', sup.all && sup.h >= 44, JSON.stringify(sup));
await page.keyboard.press('Escape'); await page.locator('#mainSearchInput').fill(''); await page.waitForTimeout(300);

// ================= ATTACK 5: banknote buttons (invoice 13.50)
const den1 = await page.evaluate(() => { const g = document.getElementById('nxPayDen'); return { btns: [...g.querySelectorAll('button')].map(b => ({ t: b.textContent.trim(), h: Math.round(b.getBoundingClientRect().height * 10) / 10, w: Math.round(b.getBoundingClientRect().width * 10) / 10 })), vis: g.getClientRects().length > 0 }; });
const YB = await YY(); await shot('r23-a5-before');
await mclick('.nx-pp-den [data-den="20"]'); await page.waitForTimeout(600); await page.mouse.move(5, 700); await page.waitForTimeout(300);
const YA = await YY(), pay1 = await page.evaluate(() => ({ cash: document.getElementById('nxP_cash').value, rem: document.getElementById('nxPayRem').textContent.replace(/\s+/g, ' ').trim(), dis: document.getElementById('btnCheckout').getAttribute('aria-disabled'), why: document.getElementById('btnCheckout').getAttribute('data-why') || '', tot: document.getElementById('displayGrandTotal').textContent.trim(), act: document.activeElement.id }));
await shot('r23-a5-after-20'); console.log('DEN', JSON.stringify({ den1, denE: !!denE, YB, YA, pay1 }));
atk(4, 'the banknote row 20 / 50 / 100 / 200 is drawn from the EMPTY invoice (same rect empty / with item), each button >= 44px high', !!denE && hs(denE, den0) <= 2 && den1.btns.map(b => b.t).join() === '20,50,100,200,مضبوط' /* R27: five buttons */ && den1.btns.every(b => b.h >= 44), JSON.stringify({ denE, den0, btns: den1.btns }));
atk(4, 'invoice 13.50 + ONE press on «20»: paid = 20 and the change row reads 6.50, confirm ready', pay1.cash === '20' && /6\.50/.test(pay1.rem) && /الباقي للعميل/.test(pay1.rem) && pay1.dis !== 'true' && !pay1.why, JSON.stringify(pay1));
atk(4, 'nothing moves on the press (confirm, cash, total, remaining, delivery, receipt, banknote row <= 2px)', dmax(YB, YA) <= 2, 'moved ' + dmax(YB, YA));
const n0 = await nSales(); await mclick('#btnCheckout'); await page.waitForFunction(n => window.novaSales.list().length > n, n0, { timeout: 8000 }).catch(() => {}); await page.waitForTimeout(800);
const soldBn = (await nSales()) - n0; const lastS = await page.evaluate(() => { const s = window.novaSales.list().slice().sort((a, b) => Date.parse(a.at) - Date.parse(b.at)).slice(-1)[0]; return JSON.stringify({ total: s.total, tenders: s.tenders || s.payment, change: s.change }); });
console.log('SOLD', soldBn, lastS);
atk(4, 'the sale confirmed with the banknote goes through (1 sale, 13.50)', soldBn === 1 && /13\.5/.test(lastS), lastS);
await shot('r23-a5-sold'); await page.keyboard.press('Escape'); await page.waitForTimeout(500); await page.mouse.click(5, 700); await page.waitForTimeout(400);

// ================= ATTACK 1 + 6 with 6 lines (summary strip fallback at the short screen)
for (const q of ['بنادول', 'كونكور تجريبي 5', 'كونكور تجريبي 10', 'شامبو', 'صابون', 'صنف حجم']) { await add(q); await page.waitForTimeout(700); }
await page.mouse.move(5, 700); await page.waitForTimeout(300); console.log('LINES', await lines());
await flyCheck(0, 'discount panel, no reason window (6 lines)', async () => { await mclick('#nxDiscBtn'); }, closeAll, 'discount-6lines');
await flyCheck(0, 'other pay methods window (6 lines)', async () => { await mclick('#nxPayMore'); }, closeAll, 'more-6lines');
await page.locator('#mainSearchInput').click(); await page.locator('#mainSearchInput').fill(''); await page.locator('#mainSearchInput').type('بانادول', { delay: 10 }); await page.waitForSelector('#suggestionsBox .suggestion-item', { state: 'visible' }); await page.waitForTimeout(1000); await page.mouse.move(5, 700); await page.waitForTimeout(200);
const sl6 = await page.evaluate(() => { const b = document.getElementById('suggestionsBox'), r = b.getBoundingClientRect(), rows = [...document.querySelectorAll('#invoiceTableBody tr[data-id]')].map(x => x.getBoundingClientRect()); const go = document.getElementById('btnCheckout').getBoundingClientRect(); const hint = b.querySelector('.nx-more-hint'); b.scrollTop = b.scrollHeight; const items = [...b.querySelectorAll('.suggestion-item')], li = items[items.length - 1].getBoundingClientRect(), af = b.getBoundingClientRect(); b.scrollTop = 0; return { top: r.top, bottom: r.bottom, lastRowBottom: rows[rows.length - 1].bottom, coversRows: rows.some(q => q.bottom > r.top + 1 && q.top < r.bottom), lastReach: li.top >= af.top - 1 && li.bottom <= af.bottom + 1, hintVisible: !!(hint && !hint.hidden && hint.getBoundingClientRect().height > 10), scrollable: b.scrollHeight > b.clientHeight + 1, inside: r.bottom <= innerHeight && r.left >= 0, vh: innerHeight, goHit: r.left < go.right && r.right > go.left && r.top < go.bottom && r.bottom > go.top, n: items.length }; });
await shot('r23-a6-search-6lines'); console.log('SEARCH6', JSON.stringify(sl6));
atk(5, '6 lines in the invoice: the list still starts under the last line, sits inside the screen, never touches the confirm button, every result is reachable and a «نتائج أكتر» line is visible when it scrolls', sl6.inside && !sl6.goHit && !sl6.coversRows && sl6.lastReach && (!sl6.scrollable || sl6.hintVisible), JSON.stringify(sl6));
await page.keyboard.press('Escape'); await page.locator('#mainSearchInput').fill(''); await page.waitForTimeout(300);

// ================= ATTACK 7: small texts
const small = await page.evaluate(() => {
  const parse = c => { const m = c.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m.length > 3 ? m[3] : 1 }; };
  const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const cr = (a, b) => { const x = lum(a), y = lum(b); return Math.round((Math.max(x, y) + .05) / (Math.min(x, y) + .05) * 10) / 10; };
  const bgOf = (e, skip) => { while (e) { const c = parse(getComputedStyle(e).backgroundColor); if (c.a > 0.9) return c; e = e.parentElement; } return { r: 255, g: 255, b: 255, a: 1 }; };
  const th = [...document.querySelectorAll('.invoice-table thead th')].filter(e => e.getClientRects().length && e.textContent.trim()).map(e => { const c = getComputedStyle(e); return { t: e.textContent.trim(), fs: parseFloat(c.fontSize), cr: cr(parse(c.color), bgOf(e)) }; });
  const go = document.getElementById('btnCheckout'), ac = getComputedStyle(go, '::after'), abg = parse(ac.backgroundColor), gbg = parse(getComputedStyle(go).backgroundColor), mix = { r: gbg.r * (1 - abg.a) + abg.r * abg.a, g: gbg.g * (1 - abg.a) + abg.g * abg.a, b: gbg.b * (1 - abg.a) + abg.b * abg.a, a: 1 };
  const f9 = { fs: parseFloat(ac.fontSize), cr: cr(parse(ac.color), mix) };
  const nm = go.querySelector('.nx-go'), nmc = nm ? cr(parse(getComputedStyle(nm).color), gbg) : 0;
  const rc = document.getElementById('nxRcpt'), rcc = cr(parse(getComputedStyle(rc).color), bgOf(rc));
  const cnt = document.getElementById('nxCnt'), cc = cnt ? { fs: parseFloat(getComputedStyle(cnt).fontSize), cr: cr(parse(getComputedStyle(cnt).color), bgOf(cnt)) } : null;
  return { th, f9, nmc, rcc, cc };
});
console.log('SMALL', JSON.stringify(small));
atk(6, 'column headers (الصنف والوصف / الكمية / السعر / الإجمالي) are >= 15px with contrast >= 4.5', small.th.length >= 3 && small.th.every(x => x.fs >= 15 && x.cr >= 4.5), JSON.stringify(small.th));
atk(6, 'the F9 hint chip: >= 15px, text contrast >= 4.5 over its own background; «تأكيد البيع» >= 4.5; receipt button >= 4.5; item count line >= 13px and >= 4.5', small.f9.fs >= 15 && small.f9.cr >= 4.5 && small.nmc >= 4.5 && small.rcc >= 4.5 && small.cc && small.cc.fs >= 13 && small.cc.cr >= 4.5, JSON.stringify(small));
// discount box texts (kind labels + placeholder)
await mclick('#nxDiscBtn'); await page.waitForTimeout(450);
const dsc = await page.evaluate(() => { const parse = c => { const m = c.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m.length > 3 ? m[3] : 1 }; }; const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); }; const cr = (a, b) => { const x = lum(a), y = lum(b); return Math.round((Math.max(x, y) + .05) / (Math.min(x, y) + .05) * 10) / 10; };
  const i = document.getElementById('uxDiscOne'), ph = getComputedStyle(i, '::placeholder'), bg = parse(getComputedStyle(i).backgroundColor), r = i.getBoundingClientRect();
  const probe = document.createElement('span'); probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;font:' + ph.font; probe.textContent = i.placeholder; document.body.appendChild(probe); const tw = probe.getBoundingClientRect().width; probe.remove();
  const cs = getComputedStyle(i), room = r.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const segs = [...document.querySelectorAll('.nx-seg button')].map(b => { const c = getComputedStyle(b); return { t: b.textContent.trim(), fs: parseFloat(c.fontSize), cr: cr(parse(c.color), parse(getComputedStyle(b).backgroundColor).a > .5 ? parse(getComputedStyle(b).backgroundColor) : { r: 255, g: 255, b: 255, a: 1 }), pressed: b.getAttribute('aria-pressed') }; });
  return { ph: i.placeholder, phFs: parseFloat(ph.fontSize), phCr: cr(parse(ph.color), bg), fits: tw <= room, tw: Math.round(tw), room: Math.round(room), segs }; });
await shot('r23-a7-discount-box'); await page.keyboard.press('Escape'); await page.mouse.click(5, 700); await page.waitForTimeout(300);
console.log('DISCBOX', JSON.stringify(dsc));
atk(6, 'discount box: placeholder fully inside the box (not cut), >= 15px, contrast >= 4.5; «مبلغ» / «نسبة %» labels >= 15px, contrast >= 4.5', dsc.fits && dsc.phFs >= 15 && dsc.phCr >= 4.5 && dsc.segs.length === 2 && dsc.segs.every(s => s.fs >= 15 && s.cr >= 4.5), JSON.stringify(dsc));
// contrast scan of enabled texts
const lowItems = await low(); console.log('LOW CONTRAST (6 lines):', JSON.stringify(lowItems));
atk(6, 'no visible enabled text on the sale screen (invoice with lines) is below contrast 4.5', lowItems.length === 0, JSON.stringify(lowItems));

// ---------------- scores
const base = !errors.length; if (!base) console.log('PAGE ERRORS', errors.slice(0, 3));
const pts = A.map(a => a.length > 0 && a.every(Boolean)); const passed = pts.filter(Boolean).length;
console.log(`\nRUBRIC (own, not independent): an attack passes only when ALL its asserts hold; 7 attacks + a clean console.`);
console.log(`الكاشير المستعجل R23 (شاشة البيع) at ${W}x${H}: attacks ${passed}/7 [${pts.map(Number).join(',')}] counts [${A.map(a => a.length).join(',')}] console ${base ? 'clean' : 'ERRORS'}`);
const pass = passed === 7 && base;
console.log(pass ? `URGENT-CASHIER R23 all attacks pass at ${W}x${H}` : 'SOME ATTACK FAILS');
await browser.close(); process.exit(pass ? 0 : 1);
