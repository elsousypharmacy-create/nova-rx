// FANBOY-R28 (Nova's independent verdict on fb27br1218 = 8.9/10, hat = الكاشير المستعجل, sale screen, all remaining defects in one round): real mouse + REAL typing at FB_W x FB_H (1366 and 1920).
// A1 kind switch (amount <-> percent) keeps the same pounds + closed-button icon; A2 opening/closing the discount panel moves nothing; A3 «مضبوط» whole + as big as the digits; A4 «طرق تانية» covers no line/header/confirm/cash/total; A5 sale-done card whole, near confirm, covers nothing.
// RUBRIC: own, not independent. Run: python3 -m http.server 8766 &  NOVA_URL=http://127.0.0.1:8766/ FB_W=1920 FB_H=1080 SHOTS=preview-shots/r28 node tests/ux/fanboy-r28.mjs
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
const BASE = (process.env.NOVA_URL || process.env.NOVA_UX_URL || 'http://127.0.0.1:8765/').replace(/\/?$/, '/');
const snap = JSON.parse(readFileSync(new URL('../../data/emergency-stock.json', import.meta.url), 'utf8'));
snap.items.push({ code: '9900021', namear: 'كونكور تجريبي 5 30 حبة', price: 10, units: 200 }, { code: '9900022', namear: 'كونكور تجريبي 10 30 حبة', price: 20, units: 200 }, { code: '9900011', namear: 'صنف حجم تجريبي 100 مل', price: 10, units: 200 }, { code: '9900012', namear: 'صنف حجم تجريبي 200 مل', price: 20, units: 200 }, { code: '9900013', namear: 'صنف وزن تجريبي 5 جم', price: 10, units: 200 }, { code: '9900014', namear: 'صنف وزن تجريبي 10 جم', price: 20, units: 200 }, { code: '9900015', namear: 'صنف تركيز تجريبي 250 مجم', price: 10, units: 200 }, { code: '9900016', namear: 'صنف تركيز تجريبي 500 مجم', price: 20, units: 200 }, { code: '9900001', namear: 'بانادول اكسترا 24 قرص', price: 54, units: 200 }, { code: '9900002', namear: 'فيتامين سي 1000 فوار', price: 55, units: 200 }, { code: '9900003', namear: 'صنف اختبار تسعة واربعين', price: 49, units: 200 });
snap.items.push({ code: '6223001234567', namear: 'شامبو تجريبي 200 مل', price: 55, units: 50 }, { code: '6223009999990', namear: 'صابون تجريبي', price: 20, units: 50 });
const W = +(process.env.FB_W || 1920), H = +(process.env.FB_H || 1080), SHOTS = process.env.SHOTS || '';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'], headless: !process.env.HEADED });
const ctx = await browser.newContext({ viewport: { width: W, height: H }, locale: 'ar-EG', serviceWorkers: 'block' });
await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(BASE).origin }).catch(() => {});
await ctx.route('**/*', r => { const u = r.request().url(); return u.startsWith(new URL(BASE).origin) || u.startsWith('data:') || u.startsWith('blob:') ? r.continue() : r.abort(); });
const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(String(e.message || e)));
await page.route('**/emergency/stock.json', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(snap) }));
await page.addInitScript(fs => { window.__FS = fs; try { if (!sessionStorage.getItem('s')) { localStorage.clear(); sessionStorage.setItem('s', '1'); } localStorage.setItem('nova-rx-language', 'ar'); localStorage.setItem('nova-ux1212', 'on'); localStorage.setItem('nova-fullscreen', window.__FS || 'off'); } catch {} window.print = () => {}; window.NOVA_STOCK_PROBE = true; }, process.env.FS || 'off');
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




const openSearch = async q => { const s0 = page.locator('#mainSearchInput'); await s0.click(); await s0.fill(''); await s0.type(q, { delay: 10 }); await page.waitForSelector('#suggestionsBox .suggestion-item', { state: 'visible' }); await page.waitForTimeout(800); };

const clearCart = async () => { await mclick('#btnSaleMore'); await page.waitForTimeout(300); await mclick('.nova-clear-invoice'); await page.waitForTimeout(500); const ok = page.getByRole('button', { name: 'امسح الفاتورة' }).last(); if (await ok.isVisible().catch(() => false)) { const bb = await ok.boundingBox(); await page.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); } await page.waitForTimeout(600); await page.mouse.click(5, 650); await page.waitForTimeout(300); return await lines(); };
const typeCash = async v => { for (let t = 0; t < 4; t++) { await page.locator('#nxP_cash').click(); await page.waitForTimeout(150); await page.keyboard.press('Control+A'); await page.keyboard.type(v, { delay: 30 }); await page.waitForTimeout(450); if ((await page.locator('#nxP_cash').inputValue()) === v) break; } await page.mouse.move(5, 650); await page.waitForTimeout(300); };

const Y = () => page.evaluate(() => { const o = {}; for (const [k, s] of Object.entries({ conf: '#btnCheckout', dlv: '#nxDlv', rc: '#nxRcpt', rem: '#nxPayRem' })) { const e = document.querySelector(s); const b = e.getBoundingClientRect(); o[k] = [Math.round(b.top * 10) / 10, Math.round(b.bottom * 10) / 10]; } return o; });
const dmax = (a, b) => Math.max(...Object.keys(a).flatMap(k => [Math.abs(a[k][0] - b[k][0]), Math.abs(a[k][1] - b[k][1])]));
const fmtY = y => Object.entries(y).map(([k, v]) => k + ' ' + v[0]).join(' | ');
const totalNow = () => page.evaluate(() => parseFloat(document.getElementById('displayGrandTotal').textContent.replace(/[^0-9.]/g, '')));
const remTxt = () => page.evaluate(() => document.getElementById('nxPayRem').textContent.replace(/\s+/g, ' ').trim());
const R = sel => page.evaluate(sel => { const e = document.querySelector(sel); if (!e || !e.getClientRects().length) return null; const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; }, sel);
const active = () => page.evaluate(() => document.activeElement && (document.activeElement.id || document.activeElement.tagName));
const inside = (a, c, m = 1) => a && c && a.l >= c.l - m && a.r <= c.r + m;
const noOverlap = (a, b) => a && b && (a.r <= b.l + 1 || b.r <= a.l + 1 || a.b <= b.t + 1 || b.b <= a.t + 1);
const pay = async () => { for (let t = 0; t < 4; t++) { const c = page.locator('#nxP_cash'); await c.click(); await page.waitForTimeout(150); await page.keyboard.press('Control+A'); await page.keyboard.type('500', { delay: 20 }); await page.waitForTimeout(350); if (await page.locator('#btnCheckout').getAttribute('aria-disabled') !== 'true') break; } const n0 = await nSales(); await page.locator('#btnCheckout').click({ timeout: 8000 }); await page.waitForFunction(n => window.novaSales.list().length > n, n0, { timeout: 8000 }); await page.waitForTimeout(300); };
const lastNos = n => page.evaluate(n => window.novaSales.list().slice().sort((a, b) => Date.parse(a.at) - Date.parse(b.at) || String(a.number).localeCompare(String(b.number))).slice(-n).map(x => x.number), n);
await page.mouse.click(5, 300); await page.waitForTimeout(500);// ---------- R29 helpers ----------
const SHOTS_DIR = SHOTS || ''; const shotN = async n => { if (SHOTS_DIR) await page.screenshot({ path: `${SHOTS_DIR}/r28-${n}-${W}.png` }); };
const fmt = n => Math.round(n * 10) / 10;
const A8 = [[], [], [], [], [], []]; const at = (i, n, c, d = '') => { A8[i].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[attack ${i + 1}] ` + n + (d ? '  ' + d : '')); };
const cdpS = await ctx.newCDPSession(page);
const AR = { 'م': 'KeyM', 'ح': 'KeyH', 'د': 'KeyO', 'أ': 'KeyH', 'س': 'KeyS', 'ي': 'KeyD', 'ع': 'KeyU', 'ل': 'KeyG' };
const keyChar = async ch => { if (/[0-9]/.test(ch) || ch === ' ') { await page.keyboard.press(ch === ' ' ? 'Space' : ch); return; } await cdpS.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: ch, code: AR[ch] || 'KeyA', windowsVirtualKeyCode: 65 }); await cdpS.send('Input.dispatchKeyEvent', { type: 'char', text: ch, key: ch, code: AR[ch] || 'KeyA', windowsVirtualKeyCode: 65 }); await cdpS.send('Input.dispatchKeyEvent', { type: 'keyUp', key: ch, code: AR[ch] || 'KeyA', windowsVirtualKeyCode: 65 }); };
const typeKeys = async (txt, ms = 110) => { for (const ch of txt) { await keyChar(ch); await page.waitForTimeout(ms); } };
const enterCust = async () => { await mclick('#searchModeTag'); await page.waitForTimeout(500); };
const leaveCust = async () => { await page.keyboard.press('Escape'); await page.waitForTimeout(500); };
await page.evaluate(() => {
  const parse = c => { const m = c.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m.length > 3 ? m[3] : 1 }; };
  const over = (f, b) => ({ r: f.r * f.a + b.r * (1 - f.a), g: f.g * f.a + b.g * (1 - f.a), b: f.b * f.a + b.b * (1 - f.a), a: 1 });
  const lum = c => { const x = [c.r, c.g, c.b].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * x[0] + 0.7152 * x[1] + 0.0722 * x[2]; };
  window.__eff = (el, pseudo) => { /* effective contrast: opacity chain x text colour over the composited background (own background of the pseudo-element on top when it has one) */
    let op = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) op *= parseFloat(getComputedStyle(e).opacity);
    const layers = []; for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const b = parse(getComputedStyle(e).backgroundColor); if (b.a > 0) { layers.push(b); if (b.a >= 1) break; } }
    let bg = { r: 255, g: 255, b: 255, a: 1 }; for (let i = layers.length - 1; i >= 0; i--) bg = over(layers[i], bg);
    const cs = getComputedStyle(el, pseudo || null); if (pseudo && pseudo !== '::placeholder') { const pb = parse(cs.backgroundColor); if (pb.a > 0) bg = over(pb, bg); }
    const txt = over(parse(cs.color), bg), fin = over({ ...txt, a: op }, bg), L1 = lum(fin), L2 = lum(bg);
    return { ratio: (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05), fg: `${Math.round(fin.r)},${Math.round(fin.g)},${Math.round(fin.b)}`, bg: `${Math.round(bg.r)},${Math.round(bg.g)},${Math.round(bg.b)}`, op };
  };
});
const EFF = (sel, pseudo, txt) => page.evaluate(([sel, pseudo, txt]) => { const els = [...document.querySelectorAll(sel)].filter(e => e.getClientRects().length && (!txt || e.textContent.replace(/\s+/g, ' ').includes(txt))); let e = els.sort((a, b) => a.textContent.length - b.textContent.length)[0]; if (!e) return null; if (txt && !pseudo) { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let n, hit = null; while ((n = w.nextNode())) { if (n.nodeValue.replace(/\s+/g, ' ').includes(txt) && n.parentElement.getClientRects().length) { hit = n.parentElement; break; } } if (hit) e = hit; } /* the element that really holds the text */ const m = window.__eff(e, pseudo); return { ratio: Math.round(m.ratio * 100) / 100, fg: m.fg, bg: m.bg, op: m.op }; }, [sel, pseudo || null, txt || null]);
const Q = () => page.evaluate(() => { const o = {}; for (const [k, s] of Object.entries({ go: '#btnCheckout', cash: '#nxP_cash', tot: '#displayGrandTotal', more: '#nxPayMore', rem: '#nxPayRem', dlv: '#nxDlv', rc: '#nxRcpt', disc: '#discountControls' })) { const e = document.querySelector(s); if (!e || !e.getClientRects().length) { o[k] = null; continue; } const b = e.getBoundingClientRect(); o[k] = Math.round(b.top * 10) / 10; } return o; });
const dQ = (a, b) => Math.max(...['go', 'cash', 'tot', 'rem', 'dlv', 'rc'].map(k => (a[k] == null || b[k] == null) ? 0 : Math.abs(a[k] - b[k])));
const goState = () => page.evaluate(() => { const b = document.getElementById('btnCheckout'), cs = getComputedStyle(b); return { dis: b.disabled, aria: b.getAttribute('aria-disabled'), why: b.getAttribute('data-why') || '', bg: cs.backgroundColor, txt: (b.querySelector('.nx-why') || {}).textContent || '' }; });
const isGreen = bg => { const m = bg.match(/[\d.]+/g).map(Number); return m[1] > m[0] + 40 && m[1] > m[2] + 40; };
const rowsInfo = () => page.evaluate(() => [...document.querySelectorAll('#invoiceTableBody tr[data-id]')].map(tr => { const c = e => { if (!e) return null; const r = e.getBoundingClientRect(); return Math.round((r.left + r.width / 2) * 10) / 10; }; const qc = tr.querySelector('.qty-control'); const fr = tr.querySelector('.nova-frac-btn'); return { name: tr.children[0].textContent.trim().slice(0, 18), unit: fr && !fr.classList.contains('nx-one-unit') ? fr.textContent.trim() : '(none)', dec: c(qc.querySelector('.qty-btn')), qty: c(qc.querySelector('.qty-input')), inc: c([...qc.querySelectorAll('.qty-btn')][1]), frac: c(fr), del: c(qc.querySelector('.btn-icon-del')), cells: [...tr.children].map(td => Math.round(td.getBoundingClientRect().left * 10) / 10), fracVis: fr ? getComputedStyle(fr).visibility : null, fracW: fr ? Math.round(fr.getBoundingClientRect().width * 10) / 10 : null }; }));
const headInfo = () => page.evaluate(() => { const th = [...document.querySelector('#invoiceTableBody').closest('table').querySelectorAll('thead th')].filter(t => t.getClientRects().length).map(t => { const r = t.getBoundingClientRect(); const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); const full = (() => { const rg = document.createRange(); rg.selectNodeContents(t); const q = rg.getBoundingClientRect(); const pts = [[q.left + 2, q.top + q.height / 2], [q.right - 2, q.top + q.height / 2], [q.left + q.width / 2, q.top + q.height / 2]]; return pts.every(([x, y]) => { const h = document.elementFromPoint(x, y); return h && (t === h || t.contains(h)); }); })(); return { txt: t.textContent.trim(), l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), b: Math.round(r.bottom), cx: Math.round((r.left + r.width / 2) * 10) / 10, hit: !!hit && (t === hit || t.contains(hit)), full }; }); return th; });
const listRect = sel => R(sel);
const clearAll = async () => { await page.keyboard.press('Escape'); await page.mouse.click(5, 650); await page.waitForTimeout(300); const n = await lines(); if (n) await clearCart(); await page.waitForTimeout(400); };
const clrCash = async () => { await page.locator('#nxP_cash').click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Backspace'); await page.waitForTimeout(350); await page.mouse.move(5, 650); };
const closeList = async () => { await page.keyboard.press('Escape'); await page.waitForTimeout(250); const s = page.locator('#mainSearchInput'); await s.fill(''); await page.waitForTimeout(200); };


// ================= ATTACK 1: switching amount <-> percent keeps the SAME discount in pounds; the closed button's icon follows the kind
const gt = () => page.evaluate(() => ({ tot: document.getElementById('displayGrandTotal').textContent.replace(/\s+/g, ' ').trim(), dsc: document.getElementById('displayDiscount').textContent.replace(/[\u2066\u2069]/g, '').replace(/\s+/g, ' ').trim(), sub: parseFloat(document.getElementById('displaySubtotal').textContent.replace(/[^\d.]/g, '')), val: document.getElementById('uxDiscOne').value, pr: [...document.querySelectorAll('#nxSaleBar .nx-seg button')].map(b => b.dataset.k + ':' + b.getAttribute('aria-pressed')).join(' '), btn: document.getElementById('nxDiscBtn').textContent.replace(/\s+/g, ' ').trim() }));
const iconOf = () => page.evaluate(() => { const cs = getComputedStyle(document.getElementById('nxDiscBtn'), '::before'); return (cs.webkitMaskImage || cs.maskImage || '').slice(0, 400); });
const dataK = () => page.evaluate(() => document.getElementById('nxDiscBtn').getAttribute('data-k') || '');
const trim0 = x => x.toFixed(2).replace(/\.?0+$/, '');
const switchTo = async k => { await mclick('#nxSaleBar .nx-seg button[data-k=' + k + ']'); await page.waitForTimeout(450); };
const newInv = async () => { await clearAll(); await add('بنادول'); await page.waitForTimeout(800); await add('كونكور 5'); await page.waitForTimeout(900); await page.mouse.move(5, 700); await page.waitForTimeout(300); };
// 1a: 10% -> amount -> percent -> amount -> percent (round trip)
await newInv(); const g0 = await gt(); await mclick('#nxDiscBtn'); await page.waitForTimeout(450); await switchTo('p'); await page.keyboard.press('Control+A'); await page.keyboard.type('10', { delay: 70 }); await page.waitForTimeout(500);
const gP1 = await gt(); const expAmt = trim0(Math.round(g0.sub * 10) / 100); await shotN('a1-pct10');
await switchTo('f'); const gF1 = await gt(); await shotN('a1-pct-to-amount'); await switchTo('p'); const gP2 = await gt(); await switchTo('f'); const gF2 = await gt(); await switchTo('p'); const gP3 = await gt();
at(0, '10% of ' + g0.sub.toFixed(2) + ' typed, then switched to «جنيه»: the field becomes ' + expAmt + ' (not 10) and the total does not change  [' + gP1.val + ' -> ' + gF1.val + ' | total ' + gP1.tot + ' -> ' + gF1.tot + ' | discount ' + gP1.dsc + ' -> ' + gF1.dsc + ']', gP1.val === '10%' && gF1.val === expAmt && gF1.tot === gP1.tot && gF1.dsc === gP1.dsc, JSON.stringify({ gP1, gF1 }));
at(0, 'amount -> percent gives the percent back (' + gF1.val + ' -> ' + gP2.val + '), round trip x3 never changes the invoice total (' + [gP1.tot, gF1.tot, gP2.tot, gF2.tot, gP3.tot].join(' | ') + ')', gP2.val === '10%' && gP3.val === '10%' && gF2.val === expAmt && [gF1, gP2, gF2, gP3].every(x => x.tot === gP1.tot && x.dsc === gP1.dsc), JSON.stringify({ gP2, gF2, gP3 }));
at(0, 'the pressed kind button follows the switch (p -> f -> p)', /p:true/.test(gP1.pr) && /f:true/.test(gF1.pr) && /p:true/.test(gP2.pr), JSON.stringify([gP1.pr, gF1.pr, gP2.pr]));
// 1b: amount first (10), then to percent and back; plus two odd numbers
await newInv(); const h0 = await gt(); await mclick('#nxDiscBtn'); await page.waitForTimeout(450); await switchTo('f'); await page.keyboard.press('Control+A'); await page.keyboard.type('10', { delay: 70 }); await page.waitForTimeout(500);
const hF1 = await gt(); await switchTo('p'); const hP1 = await gt(); await shotN('a1-amount-to-pct'); await switchTo('f'); const hF2 = await gt(); await switchTo('p'); const hP2 = await gt(); await switchTo('f'); const hF3 = await gt();
const expPct = String(Math.min(100, Math.round(10 / h0.sub * 10000) / 100)) + '%';
at(0, 'amount 10 of ' + h0.sub.toFixed(2) + ' switched to «نسبة»: the field becomes ' + expPct + ' and the total does not change; back to «جنيه» gives 10 again  [' + [hF1.val, hP1.val, hF2.val, hP2.val, hF3.val].join(' -> ') + ' | totals ' + [hF1.tot, hP1.tot, hF2.tot, hP2.tot, hF3.tot].join(' | ') + ']', hF1.val === '10' && hP1.val === expPct && hF2.val === '10' && hF3.val === '10' && [hP1, hF2, hP2, hF3].every(x => x.tot === hF1.tot && x.dsc === hF1.dsc), JSON.stringify({ hF1, hP1, hF2 }));
for (const [kind, num] of [['p', '33.33'], ['f', '7.25'], ['p', '12.5']]) {
  await newInv(); await mclick('#nxDiscBtn'); await page.waitForTimeout(450); await switchTo(kind); await page.keyboard.press('Control+A'); await page.keyboard.type(num, { delay: 60 }); await page.waitForTimeout(500);
  const s0 = await gt(); const seq = [kind === 'p' ? 'f' : 'p', kind, kind === 'p' ? 'f' : 'p', kind]; const out = [s0]; for (const k of seq) { await switchTo(k); out.push(await gt()); }
  at(0, 'odd number ' + num + (kind === 'p' ? '%' : ' ج.م') + ': 4 switches back and forth keep the total ' + s0.tot + ' and the discount ' + s0.dsc + '  [' + out.map(x => x.val).join(' -> ') + ']', out.every(x => x.tot === s0.tot && x.dsc === s0.dsc), JSON.stringify(out.map(x => [x.val, x.tot, x.dsc])));
}
// 1c: nothing typed yet = the old behaviour (the kind is just chosen), no number invented
await newInv(); await mclick('#nxDiscBtn'); await page.waitForTimeout(450); await switchTo('p'); const e1 = await gt(); await switchTo('f'); const e2 = await gt(); await page.mouse.click(5, 650); await page.waitForTimeout(500);
at(0, 'empty field: switching only chooses the kind, no discount appears (field «' + e1.val + '» / «' + e2.val + '», total unchanged ' + e2.tot + ')', e2.tot === (await gt()).tot && !/خصم \d/.test((await gt()).btn), JSON.stringify([e1.val, e2.val]));
// 1d: closed button: icon + text follow the kind
await newInv(); await mclick('#nxDiscBtn'); await page.waitForTimeout(450); await switchTo('p'); await page.keyboard.press('Control+A'); await page.keyboard.type('10', { delay: 70 }); await page.waitForTimeout(400); await page.mouse.click(5, 650); await page.waitForTimeout(600);
const cP = await gt(), kP = await dataK(), iP = await iconOf(); await shotN('a1-closed-pct');
await mclick('#nxDiscBtn'); await page.waitForTimeout(450); await switchTo('f'); await page.mouse.click(5, 650); await page.waitForTimeout(600);
const cF = await gt(), kF = await dataK(), iF = await iconOf(); await shotN('a1-closed-amount');
const bR = await R('#nxDiscBtn');
at(0, 'closed «خصم» button: % icon only for a percent discount (data-k ' + kP + '), a different (cash) icon when the discount is an amount (data-k ' + kF + '); text «' + cF.btn + '»', kP === 'p' && kF === 'f' && !!iP && !!iF && iP !== iF && /خصم/.test(cF.btn) && /ج\.م/.test(cF.btn) && cF.tot === cP.tot, JSON.stringify({ iconSame: iP === iF, cP: cP.btn, cF: cF.btn, bR }));
await clearAll();

// ================= ATTACK 2: opening / closing the discount panel moves NOTHING (cash, notes, confirm, total, remaining, delivery, receipt)
const posAll = () => page.evaluate(() => { const o = {}; for (const [k, s] of Object.entries({ card: '#discountControls', cash: '#nxP_cash', den: '#nxPayDen', exact: '#nxPayDen button[data-exact]', more: '#nxPayMore', rem: '#nxPayRem', dlv: '#nxDlv', rc: '#nxRcpt', go: '#btnCheckout', tot: '#displayGrandTotal' })) { const e = document.querySelector(s); if (e && e.getClientRects().length) { const r = e.getBoundingClientRect(); o[k] = [Math.round(r.top * 10) / 10, Math.round(r.left * 10) / 10, Math.round(r.height * 10) / 10]; } } return o; });
const dPos = (a, b) => Math.max(0, ...Object.keys(a).filter(k => b[k]).flatMap(k => [Math.abs(a[k][0] - b[k][0]), (k === 'tot' || k === 'rem') ? 0 : Math.abs(a[k][1] - b[k][1]), Math.abs(a[k][2] - b[k][2])])); /* the total / remaining TEXT is centred in its box, so its left edge follows the number of digits: only top + height count for those two */
const discMove = async (name, setup) => {
  await clearAll(); await setup(); await page.mouse.move(5, 700); await page.waitForTimeout(400);
  const p0 = await posAll(); await mclick('#nxDiscBtn'); await page.waitForTimeout(600); const p1 = await posAll(); await shotN('a2-' + name.replace(/\W+/g, '') + '-open');
  await switchTo('p'); await page.keyboard.press('Control+A'); await page.keyboard.type('10', { delay: 60 }); await page.waitForTimeout(500); const p2 = await posAll();
  await page.mouse.click(5, 650); await page.waitForTimeout(600); const p3 = await posAll(); await mclick('#nxDiscBtn'); await page.waitForTimeout(500); const p4 = await posAll(); await switchTo('f'); const p5 = await posAll(); await page.mouse.click(5, 650); await page.waitForTimeout(600); const p6 = await posAll();
  const mv = Math.max(dPos(p0, p1), dPos(p0, p2), dPos(p0, p3), dPos(p0, p4), dPos(p0, p5), dPos(p0, p6));
  at(1, name + ': cash box, quick notes, «مضبوط», confirm, total, remaining, delivery, receipt AND the discount card keep their place (top / left / height <= 2px) through closed -> open -> typed -> closed -> reopen -> kind switch -> closed  [cash ' + [p0, p1, p2, p3, p4, p5, p6].map(p => p.cash && p.cash[0]).join('/') + ' | den ' + [p0, p1, p2, p3, p4, p5, p6].map(p => p.den && p.den[0]).join('/') + ' | go ' + [p0, p1, p6].map(p => p.go && p.go[0]).join('/') + ']', mv <= 2, 'max ' + fmt(mv));
};
await discMove('2 items', async () => { await add('بنادول'); await page.waitForTimeout(800); await add('كونكور 5'); await page.waitForTimeout(900); });
await discMove('5 items', async () => { for (const n of ['بنادول', 'فيتامين سي', 'كونكور 5', 'كونكور 10', 'شامبو']) { await add(n); await page.waitForTimeout(600); } });
await discMove('cash typed 5', async () => { await add('بنادول'); await page.waitForTimeout(800); await typeCash('5'); await page.waitForTimeout(300); });
await discMove('exact paid', async () => { await add('بنادول'); await page.waitForTimeout(800); await mclick('#nxPayDen button[data-exact]'); await page.waitForTimeout(400); });
await discMove('customer attached', async () => { await add('بنادول'); await page.waitForTimeout(800); await enterCust(); await typeKeys('محم', 80); await page.waitForTimeout(700); const cr = page.locator('.ux-cpick-list .ux-cpick-row, .ux-cpick-list [data-id], .ux-cpick-list .ux-cpick-item').first(); if (await cr.count()) { await cr.click(); await page.waitForTimeout(900); } await page.mouse.click(5, 650); await page.waitForTimeout(300); });
await clearAll();

// ================= ATTACK 3: «مضبوط» is whole, with clear margins, as big and as heavy as the digits, and pushes nothing
const denInfo = () => page.evaluate(() => [...document.querySelectorAll('#nxPayDen button')].map(b => { const cs = getComputedStyle(b), rg = document.createRange(); rg.selectNodeContents(b); const tr = rg.getBoundingClientRect(), r = b.getBoundingClientRect(); return { t: b.textContent.trim(), l: r.left, r: r.right, top: r.top, bot: r.bottom, w: r.width, h: r.height, tl: tr.left, tr: tr.right, fs: parseFloat(cs.fontSize), fw: +cs.fontWeight, sw: b.scrollWidth, cw: b.clientWidth, ov: cs.overflow }; }));
await add('بنادول'); await page.waitForTimeout(900); await page.mouse.move(5, 700); await page.waitForTimeout(300);
const dn = await denInfo(), ex = dn.find(x => x.t === 'مضبوط'), dg = dn.filter(x => x.t !== 'مضبوط'), z = (await R('#nxPayDen')).h / 56 || 1; const bar3 = await R('#nxSaleBar'); const denR = await R('#nxPayDen'); await shotN('a3-den');
{ const sc = Math.max(1, Math.round(denR.w / 316 * 10) / 10); await page.screenshot({ path: SHOTS_DIR ? `${SHOTS_DIR}/r28-a3-den-closeup-${W}.png` : undefined, clip: { x: denR.l - 6, y: denR.t - 4, width: denR.w + 12, height: denR.h + 8 } }).catch(() => { }); }
const mL = ex ? ex.tl - ex.l : 0, mR = ex ? ex.r - ex.tr : 0;
at(2, '«مضبوط» fits whole with clear side margins: text ' + (ex && fmt(ex.tr - ex.tl)) + 'px wide in a ' + (ex && fmt(ex.w)) + 'px button, margins ' + fmt(mL) + ' / ' + fmt(mR) + 'px (>= 10 drawn px), nothing scrolls or is clipped (scrollWidth ' + (ex && ex.sw) + ' <= ' + (ex && ex.cw) + ')', !!ex && mL >= 10 && mR >= 10 && ex.sw <= ex.cw + 1, JSON.stringify(ex));
at(2, '«مضبوط» is at least as big and as heavy as the digit buttons (font ' + (ex && ex.fs) + ' vs ' + dg.map(x => x.fs).join('/') + ', weight ' + (ex && ex.fw) + ' vs ' + dg.map(x => x.fw).join('/') + ')', !!ex && dg.length === 4 && dg.every(x => ex.fs >= x.fs - 0.01 && ex.fw >= x.fw), '');
at(2, 'same height as the digits (' + (ex && fmt(ex.h)) + ' vs ' + dg.map(x => fmt(x.h)).join('/') + ') and no neighbour is squeezed or touched: gaps >= 4px, digit text keeps >= 6px margins, all five inside the pay column', !!ex && dg.every(x => Math.abs(x.h - ex.h) <= 1) && (() => { const all = dn.slice().sort((a, b) => a.l - b.l); for (let i = 1; i < all.length; i++) if (all[i].l - all[i - 1].r < 4 * z - 0.5) return false; return all.every(x => x.l >= bar3.l && x.r <= bar3.r); })() && dg.every(x => x.tl - x.l >= 6 && x.r - x.tr >= 6 && x.sw <= x.cw + 1), JSON.stringify(dn.map(x => [x.t, fmt(x.l), fmt(x.r), fmt(x.tl - x.l), fmt(x.r - x.tr)])));
const q3a = await posAll(); await clrCash(); await mclick('#nxPayDen button[data-exact]'); await page.waitForTimeout(400); const q3b = await posAll();
at(2, 'pressing «مضبوط» moves nothing (max ' + fmt(dPos(q3a, q3b)) + 'px) and fills the exact total', dPos(q3a, q3b) <= 2 && /^\d+\.\d\d$/.test(await page.locator('#nxP_cash').inputValue()), '');
await clearAll();

// ================= ATTACK 4: «طرق تانية» opens WITHOUT covering invoice lines, headers, confirm, cash or total (5 and 6 lines)
const popCover = () => page.evaluate(() => { const p = document.getElementById('nxPayPop'); if (!p || !p.getClientRects().length) return { open: false }; const pr = p.getBoundingClientRect(); const hitR = (a, b) => a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1; const rs = [...document.querySelectorAll('#invoiceTableBody tr[data-id]')]; const covRows = rs.filter(r => hitR(r.getBoundingClientRect(), pr)).length; const ths = [...document.querySelectorAll('#invoiceTableBody')][0].closest('table').querySelectorAll('thead th'); const covHead = [...ths].filter(t => t.getClientRects().length && hitR(t.getBoundingClientRect(), pr)).length; const others = ['btnCheckout', 'nxP_cash', 'displayGrandTotal', 'nxPayRem', 'mainSearchInput'].filter(i => { const e = document.getElementById(i); return e && e.getClientRects().length && hitR(e.getBoundingClientRect(), pr); }); const lastB = rs.length ? rs[rs.length - 1].getBoundingClientRect().bottom : 0; return { open: true, covRows, covHead, others, rows: rs.length, lastB: Math.round(lastB), top: Math.round(pr.top), bot: Math.round(pr.bottom), ih: innerHeight, fly: !!document.querySelector('#nxFlySum:not([hidden])') }; });
const popRun = async (name, items, cust) => {
  await clearAll(); for (const n of items) { await add(n); await page.waitForTimeout(550); }
  if (cust) { await enterCust(); await typeKeys('محم', 80); await page.waitForTimeout(700); const cr = page.locator('.ux-cpick-list .ux-cpick-row, .ux-cpick-list [data-id], .ux-cpick-list .ux-cpick-item').first(); if (await cr.count()) { await cr.click(); await page.waitForTimeout(900); } await page.mouse.click(5, 650); await page.waitForTimeout(300); }
  await page.mouse.move(5, 700); await page.waitForTimeout(300);
  await page.evaluate(() => { window.__tl = []; const t0 = performance.now(), hitR = (a, b) => a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1; const f = () => { const p = document.getElementById('nxPayPop'); if (p && p.getClientRects().length) { const pr = p.getBoundingClientRect(); const cv = [...document.querySelectorAll('#invoiceTableBody tr[data-id]')].filter(r => hitR(r.getBoundingClientRect(), pr)).length; window.__tl.push(cv); } if (performance.now() - t0 < 1800) requestAnimationFrame(f); }; requestAnimationFrame(f); });
  await mclick('#nxPayMore'); await page.waitForTimeout(1900); const c = await popCover(), fr = await page.evaluate(() => window.__tl); await shotN('a4-' + name.replace(/\W+/g, ''));
  at(3, name + ': «طرق تانية» open (' + c.rows + ' lines, last line ends ' + c.lastB + ', window ' + c.top + '-' + c.bot + ' of ' + c.ih + '): covers 0 invoice lines, 0 headers, none of confirm / cash / total / remaining / search, stays inside the screen; ' + fr.length + ' frames sampled, ' + fr.filter(x => x > 0).length + ' with a covered line', c.open && c.covRows === 0 && c.covHead === 0 && !c.others.length && c.bot <= c.ih && fr.length > 10 && fr.every(x => x === 0), JSON.stringify(c));
  await page.keyboard.press('Escape'); await page.mouse.click(5, 650); await page.waitForTimeout(400);
};
await popRun('5 lines', ['بنادول', 'فيتامين سي', 'كونكور 5', 'كونكور 10', 'شامبو'], false);
await popRun('5 lines + customer', ['بنادول', 'فيتامين سي', 'كونكور 5', 'كونكور 10', 'شامبو'], true);
await popRun('6 lines', ['بنادول', 'فيتامين سي', 'كونكور 5', 'كونكور 10', 'شامبو', 'صنف حجم'], false);
await clearAll();

// ================= ATTACK 5: the sale-done card: whole text (no clipped glyph), close to confirm / pay, covers nothing
const saleCard = async (name, denSel) => {
  await clearAll(); await add('بنادول'); await page.waitForTimeout(800); await add('كونكور 5'); await page.waitForTimeout(900); await page.mouse.move(5, 700); await page.waitForTimeout(300);
  const b4 = await posAll(); const tc = await R('.pos-root .table-container'), srch = await R('#mainSearchInput');
  await mclick(denSel); await page.waitForTimeout(400); await mclick('#btnCheckout'); await page.waitForTimeout(900);
  const info = await page.evaluate(() => { const rr = e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; }; const c = document.getElementById('novaSaleDone'); if (!c || !c.classList.contains('show')) return { shown: false }; const kids = [...c.querySelectorAll('b,small,button')].filter(e => e.getClientRects().length).map(e => ({ t: e.textContent.trim().slice(0, 24), ...rr(e), fs: parseFloat(getComputedStyle(e).fontSize) })); const amt = c.querySelector('.nsd-change b'); const lab = c.querySelector('.nsd-change small'); return { shown: true, card: rr(c), kids, sh: c.scrollHeight, ch: c.clientHeight, sw: c.scrollWidth, cw: c.clientWidth, amt: amt ? amt.textContent.trim() : '', amtR: amt ? rr(amt) : null, labR: lab ? rr(lab) : null, iw: innerWidth, ih: innerHeight }; });
  await shotN('a5-' + name.replace(/\W+/g, ''));
  const go = await R('#btnCheckout'), bar = await R('#nxSaleBar'), cash = await R('#nxP_cash'), tot = await R('#displayGrandTotal'), rc = await R('#nxRcpt'), dlv = await R('#nxDlv'), dsc = await R('#discountControls');
  if (!info.shown) { at(4, name + ': the sale card shows after the sale', false, JSON.stringify(info)); return; }
  const c = info.card, cr = { l: c.l, t: c.t, r: c.r, b: c.b, w: c.r - c.l, h: c.b - c.t }, zz = (go.h / 64) || 1;
  const topM = Math.min(...info.kids.map(k => k.t - c.t)), botM = Math.min(...info.kids.map(k => c.b - k.b)), sideM = Math.min(...info.kids.map(k => Math.min(k.l - c.l, c.r - k.r)));
  at(4, name + ': every text / button inside the card keeps clear margins (top ' + fmt(topM) + ', bottom ' + fmt(botM) + ', sides ' + fmt(sideM) + ' px) and nothing overflows (scrollH ' + info.sh + ' <= clientH ' + info.ch + '); card ' + fmt(cr.w) + 'x' + fmt(cr.h) + (info.amt ? ', amount «' + info.amt + '»' : ''), topM >= 3 && botM >= 3 && sideM >= 3 && info.sh <= info.ch + 1 && info.sw <= info.cw + 1 && c.l >= 0 && c.r <= info.iw && c.b <= info.ih, JSON.stringify({ topM, botM, sideM, sh: info.sh, ch: info.ch }));
  const near = c.t >= go.b && (c.t - go.b) <= 140 * zz && c.r >= bar.r - 24 * zz && c.r <= bar.r + 24 * zz;
  at(4, name + ': it sits right under the pay column, close to «تأكيد البيع»: ' + fmt(c.t - go.b) + 'px below the confirm button, its right edge ' + fmt(c.r - bar.r) + 'px from the column edge', near, JSON.stringify({ card: cr, go, bar }));
  const hit2 = (a, b) => a && b && a.l < b.r - 1 && a.r > b.l + 1 && a.t < b.b - 1 && a.b > b.t + 1;
  const cov = ['table', 'search', 'cash', 'tot', 'go', 'bar', 'rc', 'dlv', 'disc'].filter(k => hit2(cr, { table: tc, search: srch, cash, tot, go, bar, rc, dlv, disc: dsc }[k]));
  const aft = await posAll(); const mvv = dPos(b4, aft);
  at(4, name + ': it covers none of table / search / cash / total / confirm / pay column / receipt / delivery / discount' + (cov.length ? ' — COVERS ' + cov : '') + ', and nothing moves (' + fmt(mvv) + 'px)', !cov.length && mvv <= 2, JSON.stringify({ cov, mv: mvv }));
  return info;
};
const infoChange = await saleCard('sale with change (200 paid)', '#nxPayDen button[data-den="200"]');
const infoExact = await saleCard('exact sale', '#nxPayDen button[data-exact]');
at(4, 'the amount line of the card is whole: «' + (infoChange && infoChange.amt) + '» fully inside, its line box taller than its 26px font (' + (infoChange && infoChange.amtR ? fmt(infoChange.amtR.b - infoChange.amtR.t) : '?') + 'px)', !!(infoChange && infoChange.amtR && /ج\.م/.test(infoChange.amt) && (infoChange.amtR.b - infoChange.amtR.t) >= 26 * 1.3 * (infoChange.amtR.b - infoChange.amtR.t > 0 ? 1 : 1)), '');

// ---------- summary
const pts = A8.map(a => a.length > 0 && a.every(Boolean)); const passed = pts.filter(Boolean).length; const base = errors.length === 0; if (!base) console.log('PAGE ERRORS', errors.slice(0, 3));
console.log('RUBRIC (own, not independent): an attack passes only when ALL its asserts hold; 5 attacks + a clean console.');
console.log(`الكاشير المستعجل R28 (شاشة البيع) at ${W}x${H}: attacks ${passed}/5 [${pts.map(Number).join(',')}] counts [${A8.map(a => a.length).join(',')}] console ${base ? 'clean' : 'ERRORS'}`);
await browser.close(); if (passed < 5 || !base) { console.log('URGENT-CASHIER R28 FAILED'); process.exit(1); } console.log(`URGENT-CASHIER R28 all attacks pass at ${W}x${H}`);
