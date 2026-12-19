// FANBOY-R30 (Nova's independent verdict on fb29r1218 = 8.9/10, hat = الكاشير المستعجل, sale screen): real mouse + REAL typing at FB_W x FB_H (1366 and 1920).
// A1 «طرق تانية» under its own button, all rows whole; A2 Enter goes to payment and never adds; A3 undo toast names the item, >= 8 s, Ctrl+Z after it is gone; A4 toast + sale card together; A5 closed discount button shows kind + value; A6 «مضبوط» ON state; A7 readable small texts.
// RUBRIC: own, not independent. Run: python3 -m http.server 8766 &  NOVA_URL=http://127.0.0.1:8766/ FB_W=1920 FB_H=1080 SHOTS=preview-shots/r30 node tests/ux/fanboy-r30.mjs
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
const SHOTS_DIR = SHOTS || ''; const shotN = async n => { if (SHOTS_DIR) await page.screenshot({ path: `${SHOTS_DIR}/r30-${n}-${W}.png` }); };
const fmt = n => Math.round(n * 10) / 10;
const A8 = [[], [], [], [], [], [], []]; const at = (i, n, c, d = '') => { A8[i].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[attack ${i + 1}] ` + n + (d ? '  ' + d : '')); };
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

const gt = () => page.evaluate(() => ({ tot: document.getElementById('displayGrandTotal').textContent.replace(/\s+/g, ' ').trim(), dsc: document.getElementById('displayDiscount').textContent.replace(/[\u2066\u2069]/g, '').replace(/\s+/g, ' ').trim(), sub: parseFloat(document.getElementById('displaySubtotal').textContent.replace(/[^\d.]/g, '')), val: document.getElementById('uxDiscOne').value, pr: [...document.querySelectorAll('#nxSaleBar .nx-seg button')].map(b => b.dataset.k + ':' + b.getAttribute('aria-pressed')).join(' '), btn: document.getElementById('nxDiscBtn').textContent.replace(/\s+/g, ' ').trim() }));
const trim0 = x => x.toFixed(2).replace(/\.?0+$/, '');
const switchTo = async k => { await mclick('#nxSaleBar .nx-seg button[data-k=' + k + ']'); await page.waitForTimeout(450); };
const newInv = async () => { await clearAll(); await add('بنادول'); await page.waitForTimeout(800); await add('كونكور 5'); await page.waitForTimeout(900); await page.mouse.move(5, 700); await page.waitForTimeout(300); };
const posAll = () => page.evaluate(() => { const o = {}; for (const [k, s] of Object.entries({ card: '#discountControls', cash: '#nxP_cash', den: '#nxPayDen', exact: '#nxPayDen button[data-exact]', more: '#nxPayMore', rem: '#nxPayRem', dlv: '#nxDlv', rc: '#nxRcpt', go: '#btnCheckout', tot: '#displayGrandTotal' })) { const e = document.querySelector(s); if (e && e.getClientRects().length) { const r = e.getBoundingClientRect(); o[k] = [Math.round(r.top * 10) / 10, Math.round(r.left * 10) / 10, Math.round(r.height * 10) / 10]; } } return o; });
const dPos = (a, b) => Math.max(0, ...Object.keys(a).filter(k => b[k]).flatMap(k => [Math.abs(a[k][0] - b[k][0]), (k === 'tot' || k === 'rem') ? 0 : Math.abs(a[k][1] - b[k][1]), Math.abs(a[k][2] - b[k][2])])); /* the total / remaining TEXT is centred in its box, so its left edge follows the number of digits: only top + height count for those two */
const popCover = () => page.evaluate(() => { const p = document.getElementById('nxPayPop'); if (!p || !p.getClientRects().length) return { open: false }; const pr = p.getBoundingClientRect(); const hitR = (a, b) => a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1; const rs = [...document.querySelectorAll('#invoiceTableBody tr[data-id]')]; const covRows = rs.filter(r => hitR(r.getBoundingClientRect(), pr)).length; const ths = [...document.querySelectorAll('#invoiceTableBody')][0].closest('table').querySelectorAll('thead th'); const covHead = [...ths].filter(t => t.getClientRects().length && hitR(t.getBoundingClientRect(), pr)).length; const others = ['btnCheckout', 'nxP_cash', 'displayGrandTotal', 'mainSearchInput'].filter(i => { const e = document.getElementById(i); return e && e.getClientRects().length && hitR(e.getBoundingClientRect(), pr); }); const lastB = rs.length ? rs[rs.length - 1].getBoundingClientRect().bottom : 0; return { open: true, covRows, covHead, others, rows: rs.length, lastB: Math.round(lastB), top: Math.round(pr.top), bot: Math.round(pr.bottom), ih: innerHeight, fly: !!document.querySelector('#nxFlySum:not([hidden])') }; });

// ---------- shared (R30)
const sst = () => page.evaluate(() => { const i = document.getElementById('mainSearchInput'), sb = document.getElementById('suggestionsBox'); const L = window.novaCartLines(); return { v: i.value, s: i.selectionStart, e: i.selectionEnd, act: document.activeElement === i, open: !!sb && sb.classList.contains('open') && sb.querySelectorAll('.suggestion-item').length > 0, n: sb ? sb.querySelectorAll('.suggestion-item').length : 0, q: L.reduce((a, l) => a + (+l.qty || 0), 0), ln: L.length }; });
const cashNow = () => page.evaluate(() => ({ cash: document.getElementById('nxP_cash').value, tot: document.getElementById('displayGrandTotal').textContent.replace(/[^\d.]/g, ''), rem: document.getElementById('nxPayRem').textContent.replace(/\s+/g, ' ').trim() }));
const clickAway = async () => { await page.mouse.click(5, 700); await page.waitForTimeout(500); };
const openDisc = async () => { await mclick('#nxDiscBtn'); await page.waitForTimeout(500); };
const dnum = s => parseFloat(String(s).replace(/[^\d.]/g, '')) || 0;
const zf = async () => { const g = await R('#btnCheckout'); return g ? g.h / 64 : 1; };
const hitR = (a, b) => a && b && a.l < b.r - 1 && a.r > b.l + 1 && a.t < b.b - 1 && a.b > b.t + 1;
const longNames = ['بنادول', 'كونكور 5', 'كونكور 10', 'فيتامين سي', 'شامبو', 'صنف حجم', 'ابيمول', 'اشتينون'];
const longInv = async n => { await clearAll(); for (const nm of longNames.slice(0, n)) { await add(nm); await page.waitForTimeout(450); } await page.mouse.move(5, 700); await page.waitForTimeout(500); return await lines(); };
const kindsOf = () => page.evaluate(() => { const L = window.novaCartLines(); return { q: L.reduce((a, l) => a + (+l.qty || 0), 0), n: L.length, tot: document.getElementById('displayGrandTotal').textContent.replace(/[^\d.]/g, '') }; });

// ================= ATTACK 1: «طرق تانية» opens right under its own button, every row whole, no scroll, nothing important covered
for (const n of [6, 7, 8]) {
  const got = await longInv(n), nm = n + ' lines'; const zz = await zf();
  const p0 = await posAll(); await mclick('#nxPayMore'); await page.waitForTimeout(700); await shotN('a1-more-' + n);
  const m = await page.evaluate(() => {
    const rc = e => { if (!e || !e.getClientRects().length) return null; const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; };
    const pop = document.getElementById('nxPayPop'), q = s => rc(document.querySelector(s));
    const o = { pop: rc(pop), more: q('#nxPayMore'), col: q('#nxSaleBar'), go: q('#btnCheckout'), cash: q('#nxP_cash'), den: q('#nxPayDen'), tot: q('#displayGrandTotal'), search: q('#mainSearchInput'), disc: q('#discountControls'), rem: q('#nxPayRem'), dlv: q('#nxDlv'), rc: q('#nxRcpt'), ih: innerHeight };
    o.sh = pop ? pop.scrollHeight : 0; o.ch = pop ? pop.clientHeight : 0;
    o.parts = {}; for (const [k, s] of Object.entries({ card: '#nxP_card', credit: '#nxP_credit,#nxPayCust', cashw: '#nxW_wallet', insta: '#nxW_instapay', popRem: '#nxPopRem' })) { const es = [...document.querySelectorAll(s)].filter(e => e.getClientRects().length); o.parts[k] = es.length ? rc(es[0]) : null; }
    o.rows = [...document.querySelectorAll('#invoiceTableBody tr[data-id]')].map(rc).filter(Boolean); const th = [...document.querySelectorAll('#invoiceTableBody')][0].closest('table').querySelectorAll('thead th'); o.heads = [...th].map(rc).filter(Boolean);
    o.fly = !!document.querySelector('#nxFlySum:not([hidden])'); o.cust = !!document.querySelector('#nxPayCust') && document.querySelector('#nxPayCust').getClientRects().length > 0;
    return o;
  });
  const gap = m.pop.t - m.more.b, inCol = m.pop.l >= m.col.l - 1 && m.pop.r <= m.col.r + 1;
  at(0, nm + ' (cart ' + got + ', ' + W + 'x' + H + '): the panel is stuck to its button — ' + fmt(gap) + 'px under «طرق تانية» (button ' + fmt(m.more.l) + '-' + fmt(m.more.r) + ' x ' + fmt(m.more.t) + '-' + fmt(m.more.b) + ', panel ' + fmt(m.pop.l) + '-' + fmt(m.pop.r) + ' x ' + fmt(m.pop.t) + '-' + fmt(m.pop.b) + '), inside the pay column (' + fmt(m.col.l) + '-' + fmt(m.col.r) + ')', got === n && gap >= 0 && gap <= 8 * zz && inCol, JSON.stringify({ gap, m: m.pop, more: m.more, col: m.col }));
  const partsIn = Object.entries(m.parts).filter(([k, v]) => !v || v.l < m.pop.l - 1 || v.r > m.pop.r + 1 || v.t < m.pop.t - 1 || v.b > m.pop.b + 1).map(([k]) => k);
  at(0, nm + ': ALL rows are whole and visible without scrolling (card, credit' + (m.cust ? ' [«اختر عميل»]' : '') + ', cash wallet, InstaPay, remaining) — scrollHeight ' + m.sh + ' <= clientHeight ' + m.ch + (partsIn.length ? '; NOT inside: ' + partsIn : ''), m.sh <= m.ch + 1 && !partsIn.length, JSON.stringify({ sh: m.sh, ch: m.ch, parts: m.parts, partsIn }));
  at(0, nm + ': bottom margin ' + fmt(m.ih - m.pop.b) + 'px from the screen bottom (>= 12) and the panel ends ' + fmt(m.go.t - m.pop.b) + 'px above «تأكيد البيع»', m.ih - m.pop.b >= 12 && m.pop.b <= m.go.t, JSON.stringify({ ih: m.ih, pb: m.pop.b, go: m.go }));
  const covRows = m.rows.filter(r => hitR(r, m.pop)).length, covHead = m.heads.filter(r => hitR(r, m.pop)).length, bad = ['cash', 'den', 'go', 'tot', 'search', 'disc', 'more'].filter(k => hitR(m[k], m.pop));
  at(0, nm + ': covers no invoice row (' + covRows + ' of ' + m.rows.length + '), no header (' + covHead + '), and none of cash / quick amounts / confirm / total / search / discount / its own button' + (bad.length ? ' — COVERS ' + bad : '') + '  [covers (allowed): remaining ' + hitR(m.rem, m.pop) + ', delivery ' + hitR(m.dlv, m.pop) + ', receipt ' + hitR(m.rc, m.pop) + ']', covRows === 0 && covHead === 0 && !bad.length && !m.fly, JSON.stringify({ covRows, covHead, bad }));
  const p1 = await posAll(); await page.keyboard.press('Escape'); await page.waitForTimeout(500); const p2 = await posAll(); const gone = !(await R('#nxPayPop'));
  at(0, nm + ': confirm / cash / pay column move ' + fmt(dPos(p0, p1)) + 'px on open and ' + fmt(dPos(p0, p2)) + 'px after close (<= 2), the panel closes with Esc', dPos(p0, p1) <= 2 && dPos(p0, p2) <= 2 && gone, JSON.stringify([p0, p1, p2]));
  if (n === 8) { // real typing inside the panel
    await mclick('#nxPayMore'); await page.waitForTimeout(500); await mclick('#nxP_card'); await page.keyboard.type('10', { delay: 90 }); await page.waitForTimeout(500);
    const pr = await page.evaluate(() => ({ rem: document.getElementById('nxPopRem').textContent.trim(), btn: document.getElementById('nxPayMore').textContent.trim(), card: document.getElementById('nxP_card').value }));
    await shotN('a1-typed-card'); await page.keyboard.press('Control+A'); await page.keyboard.press('Backspace'); await page.waitForTimeout(300); await page.keyboard.press('Escape'); await page.waitForTimeout(400);
    at(0, nm + ': typing in the panel works (card 10 -> «' + pr.rem + '», button «' + pr.btn + '»)', pr.card === '10' && /167\.00/.test(pr.rem) && /بطاقة\s*10/.test(pr.btn), JSON.stringify(pr));
  }
}

// ================= ATTACK 2: Enter on the kept text goes to payment and NEVER adds; ArrowDown reopens; Enter on an open list adds the highlighted one
await clearAll(); await page.waitForTimeout(400); const sales0 = await nSales();
await page.locator('#mainSearchInput').click(); await page.keyboard.type('بنادول', { delay: 80 }); await page.waitForSelector('#suggestionsBox .suggestion-item'); await page.waitForTimeout(400);
await page.keyboard.press('Enter'); await page.waitForTimeout(1000); const k1 = await kindsOf(); const s1 = await sst();
at(1, 'add «بنادول» (Enter with the list open adds the highlighted one): qty ' + k1.q + ', total ' + k1.tot + ', text kept & selected (' + s1.s + '-' + s1.e + '), list closed', k1.q === 1 && s1.v === 'بنادول' && s1.e === s1.v.length && !s1.open, JSON.stringify([k1, s1]));
await page.keyboard.press('Enter'); await page.waitForTimeout(700); const k2 = await kindsOf(); const f2 = await page.evaluate(() => ({ id: document.activeElement.id, op: document.getElementById('suggestionsBox').classList.contains('open') })); await shotN('a2-enter-to-pay');
at(1, 'Enter #1 (list closed, kept text): goes to payment — focus «' + f2.id + '», list stays closed ' + !f2.op + ', qty ' + k1.q + ' -> ' + k2.q + ' (unchanged), total ' + k1.tot + ' -> ' + k2.tot, f2.id === 'nxP_cash' && !f2.op && k2.q === k1.q && k2.tot === k1.tot, JSON.stringify([k2, f2]));
await page.keyboard.press('Enter'); await page.waitForTimeout(700); const k3 = await kindsOf(); const n3 = await nSales();
at(1, 'Enter #2 (the double Enter a cashier types): still no silent add — qty ' + k3.q + ', total ' + k3.tot + ', sales made ' + (n3 - sales0) + ' (no sale with an empty cash box)', k3.q === 1 && k3.tot === k1.tot && n3 === sales0, JSON.stringify([k3, n3 - sales0]));
await page.locator('#mainSearchInput').focus(); await page.waitForTimeout(300); const r0 = await sst();
await page.keyboard.press('ArrowDown'); await page.waitForTimeout(700); const r1 = await sst(); const k4 = await kindsOf(); await shotN('a2-arrow-reopen');
at(1, 'back in the search box: ArrowDown reopens the SAME results (' + r1.n + ') with the text intact, nothing added (qty ' + k4.q + ')', r1.open && r1.n >= 1 && r1.v === 'بنادول' && k4.q === 1, JSON.stringify([r0, r1, k4]));
await page.keyboard.press('Enter'); await page.waitForTimeout(1000); const k5 = await kindsOf(); const s5 = await sst();
at(1, 'Enter with the list open adds the highlighted one: qty ' + k4.q + ' -> ' + k5.q + ', total ' + k4.tot + ' -> ' + k5.tot + ' (exactly one more), list closed, text kept', k5.q === 2 && parseFloat(k5.tot) > parseFloat(k4.tot) && !s5.open && s5.v === 'بنادول', JSON.stringify([k5, s5]));
await page.keyboard.press('Enter'); await page.waitForTimeout(500); await page.keyboard.press('Enter'); await page.waitForTimeout(500); const k6 = await kindsOf();
at(1, 'Enter, Enter again after the second add: qty stays ' + k6.q + ' (never a third add), sales made ' + ((await nSales()) - sales0), k6.q === 2 && (await nSales()) === sales0, JSON.stringify(k6));
await mclick('#mainSearchInput'); await page.waitForTimeout(500); const c1 = await sst(); await page.keyboard.press('ArrowDown'); await page.waitForTimeout(400); const c2 = await sst(); const k7 = await kindsOf();
at(1, 'back by a mouse click: the click reopens the list (' + c1.open + '), ArrowDown keeps it open (' + c2.open + ') and adds nothing (qty ' + k7.q + ')', c2.open && k7.q === 2, JSON.stringify([c1, c2, k7]));
await page.keyboard.press('Escape'); await page.waitForTimeout(300);

// ================= ATTACK 3: the delete-undo toast says WHAT was deleted, stays >= 8 s, and Ctrl+Z works after it has gone
const snapL = () => page.evaluate(() => window.novaCartLines().map(l => [l.id || l.code || l.name, +l.qty, +(l.price != null ? l.price : l.unitPrice)].join('|')).sort());
const toastNow = () => page.evaluate(() => { const c = document.getElementById('toastContainer'), t = c && c.querySelector('.toast'), b = document.getElementById('btnUndoToast'); const r = e => { if (!e) return null; const x = e.getBoundingClientRect(); return { l: x.left, t: x.top, r: x.right, b: x.bottom, w: x.width, h: x.height }; }; return { txt: t ? t.textContent.replace(/\s+/g, ' ').trim() : '', btn: !!b, tr: r(t), br: r(b) }; });
const undoSetup = async () => { await clearAll(); await add('بنادول'); await page.waitForTimeout(500); await mclick('#invoiceTableBody tr[data-id]:nth-child(1) .qty-btn[data-act="inc"]'); await page.waitForTimeout(300); await mclick('#invoiceTableBody tr[data-id]:nth-child(1) .qty-btn[data-act="inc"]'); await page.waitForTimeout(400); await add('كونكور 5'); await page.waitForTimeout(500); await add('شامبو'); await page.waitForTimeout(500); await page.mouse.move(5, 700); await page.waitForTimeout(400); };
await undoSetup(); const u0 = await snapL(); const q3 = await page.evaluate(() => window.novaCartLines().map(l => l.qty)); const nameRow = await page.evaluate(() => { const l = window.novaCartLines()[0]; return l.name; });
const tdel = Date.now(); await mclick('#invoiceTableBody tr[data-id]:nth-child(1) .btn-icon-del'); await page.waitForTimeout(400); const ts0 = await toastNow(); await shotN('a3-toast-named');
const short = String(nameRow).split(/[\s(]/).filter(Boolean)[0];
at(2, 'the toast names the item and the quantity: «' + ts0.txt + '» (item «' + short + '», qty 3)', ts0.txt.includes('×3') && ts0.txt.includes(short) && !/^●?\s*تم حذف الصنف$/.test(ts0.txt), JSON.stringify([ts0, nameRow]));
at(2, '«تراجع» is ' + fmt(ts0.br ? ts0.br.h : 0) + 'px high (>= 44) and ' + fmt(ts0.br ? ts0.br.w : 0) + 'px wide', !!ts0.br && ts0.br.h >= 44 - 0.5 && ts0.br.w >= 88 - 0.5, JSON.stringify(ts0.br));
let gone = 0; for (let i = 0; i < 40; i++) { const t = await toastNow(); if (!t.btn) { gone = Date.now() - tdel; break; } await page.waitForTimeout(250); }
at(2, 'the toast stays visible ' + fmt(gone / 1000) + ' s before it goes (>= 8 s)', gone >= 8000 && gone <= 13000, String(gone));
const lGone = await snapL(); await page.mouse.click(5, 700); await page.waitForTimeout(200); await page.keyboard.press('Control+Z'); await page.waitForTimeout(800); const u1 = await snapL();
at(2, 'Ctrl+Z AFTER the toast has gone brings back the same line with the same quantity and price (' + lGone.length + ' -> ' + u1.length + ' lines)', lGone.length === u0.length - 1 && JSON.stringify(u1) === JSON.stringify(u0), JSON.stringify([u0, lGone, u1]));
// again, with the focus in the search box holding the kept text (what Nova actually does)
await page.locator('#mainSearchInput').click(); await page.keyboard.type('بنادول', { delay: 70 }); await page.waitForSelector('#suggestionsBox .suggestion-item'); await page.waitForTimeout(300); await page.keyboard.press('Enter'); await page.waitForTimeout(900); await page.keyboard.press('Escape'); await page.waitForTimeout(300); await page.keyboard.press('Escape'); await page.waitForTimeout(300);
const u2 = await snapL(); await mclick('#invoiceTableBody tr[data-id]:nth-child(2) .btn-icon-del'); await page.waitForTimeout(400); const l2 = await snapL();
for (let i = 0; i < 40; i++) { const t = await toastNow(); if (!t.btn) break; await page.waitForTimeout(250); }
await page.locator('#mainSearchInput').click(); await page.keyboard.type('كونك', { delay: 70 }); await page.keyboard.press('Control+A'); await page.waitForTimeout(300); const stx = await sst(); await page.keyboard.press('Control+Z'); await page.waitForTimeout(800); const u3 = await snapL();
at(2, 'Ctrl+Z with the cursor in a search box that holds text: typing is undone as before (cart untouched ' + l2.length + ' lines)', u3.length === l2.length, JSON.stringify([l2, u3, stx]));
await page.keyboard.press('Control+A'); await page.keyboard.press('Backspace'); await page.keyboard.press('Escape'); await page.mouse.click(5, 700); await page.waitForTimeout(300); await page.keyboard.press('Control+Z'); await page.waitForTimeout(800); const u4 = await snapL();
at(2, 'then Ctrl+Z from the page restores the deleted row (' + l2.length + ' -> ' + u4.length + ' lines, identical to before the delete)', JSON.stringify(u4) === JSON.stringify(u2), JSON.stringify([u2, l2, u4]));
// a NEW item makes the old undo void (nothing resurrected after an add)
await mclick('#invoiceTableBody tr[data-id]:nth-child(1) .btn-icon-del'); await page.waitForTimeout(400); const l5 = await snapL(); await add('ابيمول'); await page.waitForTimeout(500); const l6 = await snapL(); await page.mouse.click(5, 700); await page.keyboard.press('Control+Z'); await page.waitForTimeout(800); const l7 = await snapL();
at(2, 'after a NEW item is added Ctrl+Z undoes only that add (never resurrects the older deleted line): ' + l5.length + ' -> ' + l6.length + ' -> ' + l7.length + ' lines', l6.length === l5.length + 1 && l7.length === l5.length, JSON.stringify([l5, l6, l7]));

// ================= ATTACK 4: undo toast + sale-done card together: stacked / side by side, never overlapping, never on confirm
const stackScenario = async () => {
  await clearAll(); await add('بنادول'); await page.waitForTimeout(400); await add('كونكور 5'); await page.waitForTimeout(400); await add('شامبو'); await page.waitForTimeout(400);
  await mclick('.nova-hold-action'); await page.waitForTimeout(900); await add('بنادول'); await page.waitForTimeout(400);
  await mclick('#nxPayDen button[data-exact]'); await page.waitForTimeout(300); await mclick('#btnCheckout'); await page.waitForTimeout(250);
  await mclick('.nova-held-action'); await page.waitForTimeout(120); const rb = await page.getByRole('button', { name: 'استرجاع' }).first().boundingBox(); await page.mouse.click(rb.x + rb.width / 2, rb.y + rb.height / 2); await page.waitForTimeout(120);
  await mclick('#invoiceTableBody tr[data-id]:nth-child(1) .btn-icon-del'); await page.waitForTimeout(250);
  return await page.evaluate(() => { const rc = e => { if (!e || !e.getClientRects().length) return null; const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; }; const c = document.getElementById('novaSaleDone'); const t = document.querySelector('#toastContainer .toast'); const o = { card: c && c.classList.contains('show') ? rc(c) : null, toast: rc(t), btn: rc(document.getElementById('btnUndoToast')), tc: rc(document.getElementById('toastContainer')) }; for (const [k, s] of Object.entries({ bar: '#nxSaleBar', go: '#btnCheckout', cash: '#nxP_cash', tot: '#displayGrandTotal', rc: '#nxRcpt', dlv: '#nxDlv', disc: '#discountControls', search: '#mainSearchInput', den: '#nxPayDen', more: '#nxPayMore', rem: '#nxPayRem', table: '.pos-root .table-container' })) o[k] = rc(document.querySelector(s)); o.rows = [...document.querySelectorAll('#invoiceTableBody tr[data-id]')].map(rc).filter(Boolean); o.ih = innerHeight; return o; });
};
const sc = await stackScenario(); await shotN('a4-both');
if (!sc.card || !sc.toast) at(3, 'both the sale-done card and the undo toast are on screen together', false, JSON.stringify({ card: !!sc.card, toast: !!sc.toast }));
else {
  const zz = (sc.go.h / 64) || 1, box = sc.toast;
  const sepX = Math.max(box.l - sc.card.r, sc.card.l - box.r), sepY = Math.max(box.t - sc.card.b, sc.card.t - box.b), sep = Math.max(sepX, sepY);
  at(3, 'both are on screen: card ' + fmt(sc.card.l) + ',' + fmt(sc.card.t) + ' -> ' + fmt(sc.card.r) + ',' + fmt(sc.card.b) + '  |  toast ' + fmt(box.l) + ',' + fmt(box.t) + ' -> ' + fmt(box.r) + ',' + fmt(box.b) + '  |  clear gap between them ' + fmt(sep) + 'px (>= 8, no overlap)', sep >= 8, JSON.stringify({ card: sc.card, toast: box, sepX, sepY }));
  const named = { bar: sc.bar, go: sc.go, cash: sc.cash, tot: sc.tot, rc: sc.rc, dlv: sc.dlv, disc: sc.disc, search: sc.search, den: sc.den, more: sc.more, rem: sc.rem, table: sc.table };
  const covT = Object.entries(named).filter(([k, v]) => hitR(box, v)).map(([k]) => k), covC = Object.entries(named).filter(([k, v]) => hitR(sc.card, v)).map(([k]) => k), covRows = sc.rows.filter(r => hitR(r, box) || hitR(r, sc.card)).length;
  at(3, 'neither covers the confirm button, the receipt, cash, total, discount, delivery, search, the pay column or the table (toast covers [' + covT + '], card covers [' + covC + '], rows ' + covRows + ')', !covT.length && !covC.length && covRows === 0, JSON.stringify({ covT, covC, covRows }));
  at(3, 'both are whole inside the screen with >= 8px margins (toast bottom ' + fmt(box.b) + ', card bottom ' + fmt(sc.card.b) + ' of ' + sc.ih + '; right edges ' + fmt(box.r) + ' / ' + fmt(sc.card.r) + ' of ' + W + '); undo button ' + fmt(sc.btn ? sc.btn.h : 0) + 'px high', box.l >= 8 && box.t >= 0 && box.r <= W - 4 && box.b <= sc.ih - 8 && sc.card.b <= sc.ih - 8 && sc.btn && sc.btn.h >= 43.5, JSON.stringify({ box, card: sc.card, btn: sc.btn }));
  const arr = sepY >= 8 ? 'stacked (toast under the card)' : 'side by side (not enough height under the column)';
  at(3, 'layout: ' + arr + '; the group stays under the pay column band (top ' + fmt(Math.min(box.t, sc.card.t) - Math.max(sc.bar.b, sc.table.b)) + 'px under max(column, table))', Math.min(box.t, sc.card.t) >= Math.max(sc.bar.b, sc.table.b) - 1, JSON.stringify({ barB: sc.bar.b, tableB: sc.table.b }));
}
await page.waitForTimeout(6000); await clearAll();
// a toast whose undo died with the sale is removed (delete a line, then confirm the sale at once)
await clearAll(); await add('بنادول'); await page.waitForTimeout(400); await add('شامبو'); await page.waitForTimeout(400); await mclick('#invoiceTableBody tr[data-id]:nth-child(1) .btn-icon-del'); await page.waitForTimeout(400); const stT0 = await toastNow();
await mclick('#nxPayDen button[data-exact]'); await page.waitForTimeout(300); await mclick('#btnCheckout'); await page.waitForTimeout(1200); const stT1 = await toastNow(); const stCard = await page.evaluate(() => { const c = document.getElementById('novaSaleDone'); return !!c && c.classList.contains('show'); });
at(3, 'delete a line then confirm the sale at once: the dead «تراجع» toast is removed (before ' + stT0.btn + ', after the sale ' + stT1.btn + ') while the sale card shows (' + stCard + ')', stT0.btn && !stT1.btn && stCard, JSON.stringify([stT0, stT1, stCard]));
await page.waitForTimeout(5000); await clearAll();

// ================= ATTACK 5: the closed discount button shows the kind AND the value
const btnTxt = () => page.evaluate(() => { const b = document.getElementById('nxDiscBtn'); const r = b.getBoundingClientRect(); return { t: b.textContent.replace(/\s+/g, ' ').trim(), w: r.width, h: r.height, sw: b.scrollWidth, cw: b.clientWidth }; });
await newInv(); const d0 = await gt(); const bt0 = await btnTxt(); const pd0 = await posAll();
await openDisc(); await page.keyboard.type('20', { delay: 90 }); await page.waitForTimeout(600); await clickAway(); const bt1 = await btnTxt(); const g1 = await gt(); const pd1 = await posAll(); await shotN('a5-closed-percent');
const expA = (Math.round(d0.sub * 20) / 100).toFixed(2);
at(4, 'percent 20 on ' + d0.sub.toFixed(2) + ': the closed button reads «' + bt1.t + '» (expected «خصم 20% · ' + expA + ' ج.م»)', bt1.t.replace(/\s+/g, '') === ('خصم20%·' + expA + 'ج.م'), JSON.stringify([bt1, g1.dsc]));
at(4, 'the button keeps its size (' + fmt(bt0.w) + 'x' + fmt(bt0.h) + ' -> ' + fmt(bt1.w) + 'x' + fmt(bt1.h) + ') with the text whole (scrollW ' + bt1.sw + ' <= clientW ' + bt1.cw + ') and nothing moves (' + fmt(dPos(pd0, pd1)) + 'px)', Math.abs(bt0.w - bt1.w) < 1 && Math.abs(bt0.h - bt1.h) < 1 && bt1.sw <= bt1.cw + 1 && dPos(pd0, pd1) <= 2, JSON.stringify([bt0, bt1, pd0, pd1]));
await openDisc(); await switchTo('f'); await page.keyboard.press('Control+A'); await page.keyboard.type('5', { delay: 90 }); await page.waitForTimeout(600); await clickAway(); const bt2 = await btnTxt(); const pd2 = await posAll(); await shotN('a5-closed-amount');
at(4, 'amount 5: the closed button reads «' + bt2.t + '» (expected «خصم 5.00 ج.م»)', bt2.t.replace(/\s+/g, '') === 'خصم5.00ج.م', JSON.stringify(bt2));
at(4, 'amount case: size ' + fmt(bt2.w) + 'x' + fmt(bt2.h) + ', text whole, movement ' + fmt(dPos(pd0, pd2)) + 'px (<= 2)', Math.abs(bt0.w - bt2.w) < 1 && Math.abs(bt0.h - bt2.h) < 1 && bt2.sw <= bt2.cw + 1 && dPos(pd0, pd2) <= 2, JSON.stringify([bt2, pd2]));
await openDisc(); await switchTo('p'); await page.keyboard.press('Control+A'); await page.keyboard.press('Backspace'); await page.waitForTimeout(500); await clickAway(); const bt3 = await btnTxt();
at(4, 'discount cleared: the button is back to «' + bt3.t + '»', bt3.t === 'خصم', JSON.stringify(bt3));

// ================= ATTACK 6: «مضبوط» has a clear ON state while the cash follows the total, OFF the moment the cash is typed
const exS = () => page.evaluate(() => { const b = document.querySelector('#nxPayDen button[data-exact]'), cs = getComputedStyle(b), r = b.getBoundingClientRect(); return { on: b.classList.contains('nx-on'), ap: b.getAttribute('aria-pressed'), bg: cs.backgroundColor, fg: cs.color, w: r.width, h: r.height, cash: document.getElementById('nxP_cash').value }; });
await newInv(); await clrCash(); const x0 = await exS(); const pe0 = await posAll(); await mclick('#nxPayDen button[data-exact]'); await page.waitForTimeout(500); const x1 = await exS(); await shotN('a6-on');
at(5, '«مضبوط» pressed: state ON (class ' + x1.on + ', aria-pressed ' + x1.ap + '), background ' + x1.bg + ' (dark green) text ' + x1.fg + ' — before: ' + x0.bg, x1.on && x1.ap === 'true' && isGreen(x1.bg) && !isGreen(x0.bg) && !x0.on, JSON.stringify([x0, x1]));
await mclick('#invoiceTableBody tr[data-id]:nth-child(1) .qty-btn[data-act="inc"]'); await page.waitForTimeout(700); const x2 = await exS(); const tt = await cashNow();
at(5, 'quantity +1: still ON and the cash follows the total (cash ' + x2.cash + ' = total ' + tt.tot + ')', x2.on && Math.abs(parseFloat(x2.cash) - parseFloat(tt.tot)) < 0.006, JSON.stringify([x2, tt]));
await typeCash('200'); const x3 = await exS(); await shotN('a6-off');
at(5, 'cash typed by hand (200): OFF at once (class ' + x3.on + ', aria-pressed ' + x3.ap + ', background ' + x3.bg + ')', !x3.on && x3.ap === 'false' && !isGreen(x3.bg) && x3.cash === '200', JSON.stringify(x3));
await mclick('#invoiceTableBody tr[data-id]:nth-child(1) .qty-btn[data-act="inc"]'); await page.waitForTimeout(700); const x4 = await exS(); const pe1 = await posAll();
at(5, 'after the manual number a quantity change leaves the cash at ' + x4.cash + ' and the state OFF; button size ' + fmt(x1.w) + 'x' + fmt(x1.h) + ' in every state, movement ' + fmt(dPos(pe0, pe1)) + 'px', x4.cash === '200' && !x4.on && x0.w === x1.w && x1.w === x3.w && x0.h === x4.h && dPos(pe0, pe1) <= 2, JSON.stringify([x4, pe0, pe1]));

// ================= ATTACK 7: faint texts are readable (size + contrast), no card grows, nothing moves
await newInv(); await page.mouse.move(5, 700); await page.waitForTimeout(300);
const fsOf = (sel, ps) => page.evaluate(([sel, ps]) => { const e = document.querySelector(sel); if (!e) return null; const cs = getComputedStyle(e, ps || null); return { fs: parseFloat(cs.fontSize), fw: cs.fontWeight, op: parseFloat(cs.opacity), lh: cs.lineHeight }; }, [sel, ps || null]);
const hts = () => page.evaluate(() => { const h = s => { const e = document.querySelector(s); return e ? Math.round(e.getBoundingClientRect().height * 10) / 10 : null; }; const ck = s => { const e = document.querySelector(s); return e ? e.scrollHeight <= e.clientHeight + 1 : null; }; return { totCard: h('#nxSaleBar .grand-total'), strip: h('#nxCustLine'), rc: h('#nxRcpt'), ckTot: ck('#nxSaleBar .grand-total'), ckStrip: ck('#nxCustLine'), ckRc: ck('#nxRcpt') }; });
const oldCss = '<style id="abOld">' + [`html body #nxSaleBar #nxCnt:not(${Array.from({ length: 45 }, (_, i) => '#a' + i).join('')}){font-size:13px!important;font-weight:400!important;color:#4b5563!important;line-height:16px!important}`, `html body .pos-root .main-workspace>#nxCustLine:not(:has(.is-on)):not(${Array.from({ length: 45 }, (_, i) => '#a' + i).join('')})::before{font:600 14px Cairo,sans-serif!important;color:#4b5563!important}`, `html body #nxSaleBar #nxRcpt>.nx-rc-s:not(${Array.from({ length: 45 }, (_, i) => '#a' + i).join('')}){font:600 13px/1.15 Cairo,sans-serif!important;color:#566270!important}`].join('') + '</style>';
// a quick sale first so the «إيصال آخر بيعة» sub-line exists
await mclick('#nxPayDen button[data-exact]'); await page.waitForTimeout(400); await mclick('#btnCheckout'); await page.waitForTimeout(1500); await page.mouse.click(5, 700); await page.waitForTimeout(800); await newInv(); await page.waitForTimeout(300);
const after = { cnt: await fsOf('#nxCnt'), strip: await fsOf('#nxCustLine', '::before'), rcs: await fsOf('.nx-rc-s'), h: await hts(), pos: await posAll() };
const cr = { cnt: await EFF('#nxCnt', null, null), strip: await EFF('#nxCustLine', '::before', null), rcs: await EFF('.nx-rc-s', null, null) };
await shotN('a7-after'); await page.evaluate(h => document.head.insertAdjacentHTML('beforeend', h), oldCss); await page.waitForTimeout(400);
const before = { cnt: await fsOf('#nxCnt'), strip: await fsOf('#nxCustLine', '::before'), rcs: await fsOf('.nx-rc-s'), h: await hts(), pos: await posAll() }; const crB = { cnt: await EFF('#nxCnt', null, null), strip: await EFF('#nxCustLine', '::before', null), rcs: await EFF('.nx-rc-s', null, null) };
await shotN('a7-before'); await page.evaluate(() => document.getElementById('abOld').remove()); await page.waitForTimeout(300);
const fmtR = o => o ? o.ratio : '?';
at(6, 'items/units line under the total: ' + before.cnt.fs + 'px -> ' + after.cnt.fs + 'px (contrast ' + fmtR(crB.cnt) + ' -> ' + fmtR(cr.cnt) + ')', after.cnt.fs >= 15 && cr.cnt && cr.cnt.ratio >= 7, JSON.stringify([before.cnt, after.cnt, crB.cnt, cr.cnt]));
at(6, '«بدون عميل · بيع نقدي»: ' + before.strip.fs + 'px -> ' + after.strip.fs + 'px (contrast ' + fmtR(crB.strip) + ' -> ' + fmtR(cr.strip) + ')', after.strip.fs >= 15 && cr.strip && cr.strip.ratio >= 7, JSON.stringify([before.strip, after.strip, crB.strip, cr.strip]));
at(6, 'last-sale receipt sub-line: ' + (before.rcs && before.rcs.fs) + 'px -> ' + (after.rcs && after.rcs.fs) + 'px (contrast ' + fmtR(crB.rcs) + ' -> ' + fmtR(cr.rcs) + ')', !!after.rcs && after.rcs.fs >= 14 && cr.rcs && cr.rcs.ratio >= 7, JSON.stringify([before.rcs, after.rcs, crB.rcs, cr.rcs]));
at(6, 'no card grows and nothing is clipped: total card ' + before.h.totCard + ' -> ' + after.h.totCard + ', strip ' + before.h.strip + ' -> ' + after.h.strip + ', receipt button ' + before.h.rc + ' -> ' + after.h.rc + '; scroll fits ' + [after.h.ckTot, after.h.ckStrip, after.h.ckRc], after.h.totCard === before.h.totCard && after.h.strip === before.h.strip && after.h.rc === before.h.rc && after.h.ckTot && after.h.ckStrip !== false && after.h.ckRc !== false, JSON.stringify([before.h, after.h]));
at(6, 'confirm / cash / pay column move ' + fmt(dPos(before.pos, after.pos)) + 'px between the old and the new text sizes (<= 2)', dPos(before.pos, after.pos) <= 2, JSON.stringify([before.pos, after.pos]));
// the Ctrl+Z hint inside the undo button (a toast is needed)
await mclick('#invoiceTableBody tr[data-id]:nth-child(1) .btn-icon-del'); await page.waitForTimeout(500);
const hint = await page.evaluate(() => { const b = document.getElementById('btnUndoToast'); if (!b) return null; const cs = getComputedStyle(b, '::after'); return { fs: parseFloat(cs.fontSize), fw: cs.fontWeight, op: parseFloat(cs.opacity), col: cs.color }; }); const hr = await EFF('#btnUndoToast', '::after', null);
at(6, 'the «Ctrl+Z» hint inside «تراجع»: size ' + (hint && hint.fs) + 'px (was 12), opacity ' + (hint && hint.op) + ' (was .75), contrast ' + fmtR(hr), !!hint && hint.fs >= 13 && hint.op === 1 && hr && hr.ratio >= 4.5, JSON.stringify([hint, hr]));
await shotN('a7-toast-hint');

// ---------- summary
const pts = A8.map(a => a.length > 0 && a.every(Boolean)); const passed = pts.filter(Boolean).length; const base = errors.length === 0; if (!base) console.log('PAGE ERRORS', errors.slice(0, 3));
console.log('RUBRIC (own, not independent): an attack passes only when ALL its asserts hold; 7 attacks + a clean console.');
console.log(`الكاشير المستعجل R30 (شاشة البيع) at ${W}x${H}: attacks ${passed}/7 [${pts.map(Number).join(',')}] counts [${A8.map(a => a.length).join(',')}] console ${base ? 'clean' : 'ERRORS'}`);
await browser.close(); if (passed < 7 || !base) { console.log('URGENT-CASHIER R30 FAILED'); process.exit(1); } console.log(`URGENT-CASHIER R30 all attacks pass at ${W}x${H}`);
