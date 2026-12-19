// FANBOY-R29 (Nova's independent verdict on fb28r1218 = 8.9/10, hat = الكاشير المستعجل, sale screen): real mouse + REAL typing at FB_W x FB_H (1366 and 1920).
// A1 discount opens on the announced kind; A2 search text survives an add (selected, Enter/ArrowDown reopen, Esc clears); A3 «مضبوط» follows invoice edits; A4 delete-undo toast under the pay column; A5 «طرق تانية» with 6/8 lines; A6 percent shown with 2 decimals (internal exact).
// RUBRIC: own, not independent. Run: python3 -m http.server 8766 &  NOVA_URL=http://127.0.0.1:8766/ FB_W=1920 FB_H=1080 SHOTS=preview-shots/r29 node tests/ux/fanboy-r29.mjs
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
const SHOTS_DIR = SHOTS || ''; const shotN = async n => { if (SHOTS_DIR) await page.screenshot({ path: `${SHOTS_DIR}/r29-${n}-${W}.png` }); };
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

const gt = () => page.evaluate(() => ({ tot: document.getElementById('displayGrandTotal').textContent.replace(/\s+/g, ' ').trim(), dsc: document.getElementById('displayDiscount').textContent.replace(/[\u2066\u2069]/g, '').replace(/\s+/g, ' ').trim(), sub: parseFloat(document.getElementById('displaySubtotal').textContent.replace(/[^\d.]/g, '')), val: document.getElementById('uxDiscOne').value, pr: [...document.querySelectorAll('#nxSaleBar .nx-seg button')].map(b => b.dataset.k + ':' + b.getAttribute('aria-pressed')).join(' '), btn: document.getElementById('nxDiscBtn').textContent.replace(/\s+/g, ' ').trim() }));
const trim0 = x => x.toFixed(2).replace(/\.?0+$/, '');
const switchTo = async k => { await mclick('#nxSaleBar .nx-seg button[data-k=' + k + ']'); await page.waitForTimeout(450); };
const newInv = async () => { await clearAll(); await add('بنادول'); await page.waitForTimeout(800); await add('كونكور 5'); await page.waitForTimeout(900); await page.mouse.move(5, 700); await page.waitForTimeout(300); };
const posAll = () => page.evaluate(() => { const o = {}; for (const [k, s] of Object.entries({ card: '#discountControls', cash: '#nxP_cash', den: '#nxPayDen', exact: '#nxPayDen button[data-exact]', more: '#nxPayMore', rem: '#nxPayRem', dlv: '#nxDlv', rc: '#nxRcpt', go: '#btnCheckout', tot: '#displayGrandTotal' })) { const e = document.querySelector(s); if (e && e.getClientRects().length) { const r = e.getBoundingClientRect(); o[k] = [Math.round(r.top * 10) / 10, Math.round(r.left * 10) / 10, Math.round(r.height * 10) / 10]; } } return o; });
const dPos = (a, b) => Math.max(0, ...Object.keys(a).filter(k => b[k]).flatMap(k => [Math.abs(a[k][0] - b[k][0]), (k === 'tot' || k === 'rem') ? 0 : Math.abs(a[k][1] - b[k][1]), Math.abs(a[k][2] - b[k][2])])); /* the total / remaining TEXT is centred in its box, so its left edge follows the number of digits: only top + height count for those two */
const popCover = () => page.evaluate(() => { const p = document.getElementById('nxPayPop'); if (!p || !p.getClientRects().length) return { open: false }; const pr = p.getBoundingClientRect(); const hitR = (a, b) => a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1; const rs = [...document.querySelectorAll('#invoiceTableBody tr[data-id]')]; const covRows = rs.filter(r => hitR(r.getBoundingClientRect(), pr)).length; const ths = [...document.querySelectorAll('#invoiceTableBody')][0].closest('table').querySelectorAll('thead th'); const covHead = [...ths].filter(t => t.getClientRects().length && hitR(t.getBoundingClientRect(), pr)).length; const others = ['btnCheckout', 'nxP_cash', 'displayGrandTotal', 'mainSearchInput'].filter(i => { const e = document.getElementById(i); return e && e.getClientRects().length && hitR(e.getBoundingClientRect(), pr); }); const lastB = rs.length ? rs[rs.length - 1].getBoundingClientRect().bottom : 0; return { open: true, covRows, covHead, others, rows: rs.length, lastB: Math.round(lastB), top: Math.round(pr.top), bot: Math.round(pr.bottom), ih: innerHeight, fly: !!document.querySelector('#nxFlySum:not([hidden])') }; });

// ================= ATTACK 1: the discount panel ALWAYS opens on the kind the closed button announces
const clickAway = async () => { await page.mouse.click(5, 700); await page.waitForTimeout(500); };
const openDisc = async () => { await mclick('#nxDiscBtn'); await page.waitForTimeout(500); };
const dk = () => page.evaluate(() => ({ k: document.getElementById('nxDiscBtn').getAttribute('data-k') || '', open: document.getElementById('nxSaleBar').classList.contains('nx-disc-open') }));
const dnum = s => parseFloat(String(s).replace(/[^\d.]/g, '')) || 0;
await newInv(); const a0 = await gt(); const posA = await posAll();
await openDisc(); const a1o = await gt(); const a1k = await dk();
at(0, 'no discount: the panel opens on «نسبة» (closed button announces %)  [' + a1o.pr + ' | data-k=' + a1k.k + ']', /p:true/.test(a1o.pr) && a1k.open && (a1k.k === 'p' || a1k.k === ''), JSON.stringify([a1o.pr, a1k]));
await page.keyboard.type('10', { delay: 90 }); await page.waitForTimeout(600); const a1t = await gt(); await shotN('a1-open-typed-10');
const expD = Math.round(a0.sub * 10) / 100, gotD = dnum(a1t.dsc), gotT = dnum(a1t.tot);
at(0, 'typing 10 without touching the kind switch = 10% (sub ' + a0.sub.toFixed(2) + ': discount ' + gotD.toFixed(2) + ', total ' + gotT.toFixed(2) + ' ; expected ' + expD.toFixed(2) + ' / ' + (a0.sub - expD).toFixed(2) + ')', Math.abs(gotD - expD) < 0.011 && Math.abs(gotT - (a0.sub - expD)) < 0.011, JSON.stringify(a1t));
await clickAway(); const a1c = await gt(); const a1ck = await dk();
await openDisc(); const a1r = await gt();
at(0, 'applied percent -> close -> reopen: still on «نسبة» with ' + a1r.val + ' visible (data-k ' + a1ck.k + ')', /p:true/.test(a1r.pr) && /10/.test(a1r.val) && a1ck.k === 'p', JSON.stringify([a1r.pr, a1r.val, a1ck]));
await switchTo('f'); await page.keyboard.press('Control+A'); await page.keyboard.type('5', { delay: 90 }); await page.waitForTimeout(500); await clickAway(); const a1fk = await dk();
await openDisc(); const a1f = await gt(); await shotN('a1-reopen-amount');
at(0, 'applied amount 5 -> close -> reopen: opens on «جنيه» with 5 visible (data-k ' + a1fk.k + ')', /f:true/.test(a1f.pr) && String(a1f.val).trim() === '5' && a1fk.k === 'f', JSON.stringify([a1f.pr, a1f.val, a1fk]));
await switchTo('p'); await page.keyboard.press('Control+A'); await page.keyboard.type('20', { delay: 90 }); await page.waitForTimeout(500); await clickAway();
await openDisc(); const a1p = await gt();
at(0, 'amount then percent 20 -> close -> reopen: opens on «نسبة» with 20% visible', /p:true/.test(a1p.pr) && /20/.test(a1p.val), JSON.stringify([a1p.pr, a1p.val]));
await page.keyboard.press('Control+A'); await page.keyboard.press('Backspace'); await page.waitForTimeout(500); await clickAway(); await openDisc(); const a1z = await gt();
at(0, 'discount cleared -> close -> reopen: back on «نسبة», no discount (total ' + a1z.tot + ')', /p:true/.test(a1z.pr) && dnum(a1z.tot) === a0.sub, JSON.stringify([a1z.pr, a1z.val, a1z.tot]));
await clickAway(); const posA2 = await posAll();
at(0, 'whole scenario: confirm/cash/pay column move ' + fmt(dPos(posA, posA2)) + 'px (<= 2)', dPos(posA, posA2) <= 2, JSON.stringify([posA, posA2]));

// ================= ATTACK 2: search text survives an add (selected), results reopen with Enter/ArrowDown, typing replaces, Esc clears
const sst = () => page.evaluate(() => { const i = document.getElementById('mainSearchInput'), sb = document.getElementById('suggestionsBox'); const L = window.novaCartLines(); return { v: i.value, s: i.selectionStart, e: i.selectionEnd, act: document.activeElement === i, open: !!sb && sb.classList.contains('open') && sb.querySelectorAll('.suggestion-item').length > 0, n: sb ? sb.querySelectorAll('.suggestion-item').length : 0, q: L.reduce((a, l) => a + (+l.qty || 0), 0), ln: L.length }; });
await clearAll(); await page.waitForTimeout(500); const pS0 = await posAll(); let mvS = 0; const mvTrack = async () => { mvS = Math.max(mvS, dPos(pS0, await posAll())); };
await page.locator('#mainSearchInput').click(); await page.keyboard.type('بنادول', { delay: 70 }); await page.waitForSelector('#suggestionsBox .suggestion-item'); await page.waitForTimeout(400); await mvTrack(); const s0 = await sst(); await shotN('a2-typed');
await page.keyboard.press('Enter'); await page.waitForTimeout(1000); await mvTrack(); const s1 = await sst(); await shotN('a2-after-add');
at(1, 'after the add the typed text stays «' + s1.v + '», selected (' + s1.s + '-' + s1.e + ' of ' + s1.v.length + '), list closed, focus still in the search box, cart ' + s1.ln + ' line / qty ' + s1.q, s1.v === 'بنادول' && s1.s === 0 && s1.e === s1.v.length && !s1.open && s1.act && s1.q === 1, JSON.stringify([s0.n, s1]));
await page.keyboard.press('ArrowDown'); await page.waitForTimeout(700); await mvTrack(); const s2 = await sst(); await shotN('a2-reopened-enter');
at(1, 'ArrowDown reopens the SAME results (R30: Enter now goes to payment) (' + s2.n + ' items) without retyping, text intact, focus kept, nothing added yet (qty ' + s2.q + ')', s2.open && s2.n >= 1 && s2.v === 'بنادول' && s2.act && s2.q === 1, JSON.stringify(s2));
await page.keyboard.press('ArrowDown'); await page.waitForTimeout(250); await page.keyboard.press('Enter'); await page.waitForTimeout(1000); await mvTrack(); const s3 = await sst();
at(1, 'a second item added from the reopened list (qty ' + s2.q + ' -> ' + s3.q + '), text + selection + focus kept, list closed', s3.q === 2 && s3.v === 'بنادول' && s3.s === 0 && s3.e === s3.v.length && s3.act && !s3.open, JSON.stringify(s3));
await page.keyboard.press('ArrowDown'); await page.waitForTimeout(600); await mvTrack(); const s4 = await sst();
at(1, 'ArrowDown also reopens the results (' + s4.n + ') with the text kept', s4.open && s4.v === 'بنادول' && s4.act, JSON.stringify(s4));
await page.keyboard.press('ArrowDown'); await page.waitForTimeout(150); await page.keyboard.press('ArrowDown'); await page.waitForTimeout(150); await page.keyboard.press('Enter'); await page.waitForTimeout(1000); const s4b = await sst();
await page.keyboard.type('كونكور', { delay: 80 }); await page.waitForTimeout(600); await mvTrack(); const s5 = await sst(); await shotN('a2-new-word');
at(1, 'typing a new word replaces the selected text at once: «' + s5.v + '» (no leftover of the old text), results open (' + s5.n + ')', s5.v === 'كونكور' && s5.open && s5.act, JSON.stringify([s4b, s5]));
await page.keyboard.press('Escape'); await page.waitForTimeout(500); await mvTrack(); const s6 = await sst(); await shotN('a2-esc');
at(1, 'Esc empties the box in one press, list closed, focus kept: value «' + s6.v + '»', s6.v === '' && !s6.open && s6.act, JSON.stringify(s6));
await page.keyboard.type('بنادول', { delay: 70 }); await page.waitForSelector('#suggestionsBox .suggestion-item', { timeout: 4000 }).catch(() => {}); await page.waitForTimeout(300); await page.keyboard.press('Enter'); await page.waitForTimeout(900);
await mclick('#mainSearchInput'); await page.waitForTimeout(200); await page.keyboard.type('شامبو', { delay: 80 }); await page.waitForTimeout(500); const s7 = await sst(); await mvTrack();
at(1, 'after an add, a MOUSE click back into the box keeps the old text selected: the next word replaces it («' + s7.v + '», never appended to the old query)', s7.v === 'شامبو' && s7.act, JSON.stringify(s7));
await page.keyboard.press('Escape'); await page.waitForTimeout(400);
at(1, 'the whole search scenario moves confirm / cash / total / pay column at most ' + fmt(mvS) + 'px (<= 2)', mvS <= 2, String(mvS));

// ================= ATTACK 3: «مضبوط» follows invoice edits until a manual number is typed
const cashNow = () => page.evaluate(() => ({ cash: document.getElementById('nxP_cash').value, tot: document.getElementById('displayGrandTotal').textContent.replace(/[^\d.]/g, ''), rem: document.getElementById('nxPayRem').textContent.replace(/\s+/g, ' ').trim() }));
const incQty = async () => { await mclick('#invoiceTableBody tr[data-id]:nth-child(1) .qty-btn[data-act="inc"]'); await page.waitForTimeout(700); };
await newInv(); await clrCash(); const t0 = await cashNow(); await mclick('#nxPayDen button[data-exact]'); await page.waitForTimeout(500); const e0 = await cashNow(); const g0b = await goState(); await shotN('a3-exact');
at(2, '«مضبوط» fills the total: cash ' + e0.cash + ' for total ' + t0.tot + ', remaining «' + e0.rem + '»', Math.abs(parseFloat(e0.cash) - parseFloat(t0.tot)) < 0.006 && !g0b.dis, JSON.stringify([e0, g0b.dis]));
const pA3 = await posAll(); await incQty(); const e1 = await cashNow(); const g1 = await goState(); await shotN('a3-follow-qty');
at(2, 'quantity +1: total ' + e0.tot + ' -> ' + e1.tot + ', cash follows to ' + e1.cash + ', remaining «' + e1.rem + '», confirm ' + (g1.dis ? 'DISABLED' : 'enabled'), parseFloat(e1.tot) > parseFloat(e0.tot) && Math.abs(parseFloat(e1.cash) - parseFloat(e1.tot)) < 0.006 && !g1.dis, JSON.stringify([e1, g1.dis]));
await incQty(); const e2 = await cashNow(); const g2 = await goState();
at(2, 'a second +1: cash follows again (' + e1.cash + ' -> ' + e2.cash + ' for total ' + e2.tot + '), confirm enabled', Math.abs(parseFloat(e2.cash) - parseFloat(e2.tot)) < 0.006 && parseFloat(e2.tot) > parseFloat(e1.tot) && !g2.dis, JSON.stringify([e2, g2.dis]));
await mclick('#invoiceTableBody tr[data-id]:nth-child(1) .qty-btn[data-act="dec"]'); await page.waitForTimeout(700); const e2b = await cashNow();
at(2, 'quantity -1: cash follows DOWN too (' + e2.cash + ' -> ' + e2b.cash + ' for total ' + e2b.tot + ')', Math.abs(parseFloat(e2b.cash) - parseFloat(e2b.tot)) < 0.006 && parseFloat(e2b.tot) < parseFloat(e2.tot), JSON.stringify(e2b));
await typeCash('200'); const m0 = await cashNow(); await incQty(); const m1 = await cashNow(); await shotN('a3-manual-kept');
at(2, 'manual cash 200 typed: +1 qty (total ' + m0.tot + ' -> ' + m1.tot + ') leaves the cash at ' + m1.cash + ' (never touched)', m0.cash === '200' && m1.cash === '200' && parseFloat(m1.tot) > parseFloat(m0.tot), JSON.stringify([m0, m1]));
const pA3b = await posAll(); at(2, 'confirm / cash / pay column moved ' + fmt(dPos(pA3, pA3b)) + 'px through the scenario (<= 2)', dPos(pA3, pA3b) <= 2, JSON.stringify([pA3, pA3b]));
// «مضبوط» again, then a DISCOUNT changes the total -> cash follows too
await clrCash(); await mclick('#nxPayDen button[data-exact]'); await page.waitForTimeout(500); const d0 = await cashNow(); await openDisc(); await page.keyboard.type('10', { delay: 90 }); await page.waitForTimeout(700); await clickAway(); const d1 = await cashNow();
at(2, 'a discount that changes the total: cash ' + d0.cash + ' -> ' + d1.cash + ' for total ' + d1.tot, Math.abs(parseFloat(d1.cash) - parseFloat(d1.tot)) < 0.006 && parseFloat(d1.tot) < parseFloat(d0.tot), JSON.stringify([d0, d1]));

// ================= ATTACK 4: delete-undo toast sits in the sale-card place (under the pay column), whole, covering nothing
const fiveNames = ['بنادول', 'كونكور 5', 'كونكور 10', 'فيتامين سي', 'شامبو'];
const fiveInv = async () => { await clearAll(); for (const nm of fiveNames) { await add(nm); await page.waitForTimeout(500); } await page.mouse.move(5, 700); await page.waitForTimeout(500); };
const snapL = () => page.evaluate(() => window.novaCartLines().map(l => [l.id || l.code || l.name, +l.qty, +(l.price != null ? l.price : l.unitPrice)].join('|')).sort());
const hit4 = (a, b) => a && b && a.l < b.r - 1 && a.r > b.l + 1 && a.t < b.b - 1 && a.b > b.t + 1;
const toastInfo = async name => {
  const tc = await R('#toastContainer'), tb = await R('#btnUndoToast'), bar = await R('#nxSaleBar'), table = await R('#invoiceTableBody');
  const tbl = await page.evaluate(() => { const t = document.getElementById('invoiceTableBody').closest('table').getBoundingClientRect(); return { l: t.left, t: t.top, r: t.right, b: t.bottom }; });
  const o = {}; for (const [k, s] of Object.entries({ search: '#mainSearchInput', cash: '#nxP_cash', tot: '#displayGrandTotal', go: '#btnCheckout', rc: '#nxRcpt', dlv: '#nxDlv', disc: '#discountControls' })) o[k] = await R(s);
  const toastEl = await page.evaluate(() => { const e = document.querySelector('#toastContainer > *'); if (!e) return null; const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height, cls: e.className }; });
  const box = toastEl || tc; const zz = ((o.go && o.go.h) || 64) / 64;
  at(3, name + ': the toast is whole inside the screen (' + fmt(box.l) + ',' + fmt(box.t) + ' -> ' + fmt(box.r) + ',' + fmt(box.b) + ' of ' + W + 'x' + H + ') and its «تراجع» is ' + fmt(tb ? tb.h : 0) + 'px high', !!tb && box.l >= 0 && box.t >= 0 && box.r <= W && box.b <= H && tb.h >= 44 && tb.l >= box.l - 1 && tb.r <= box.r + 1, JSON.stringify({ box, tb }));
  at(3, name + ': it sits under the pay column — right edge ' + fmt(box.r - bar.r) + 'px from the column edge, top ' + fmt(box.t - Math.max(bar.b, tbl.b)) + 'px under max(column, table)', bar && box.r >= bar.r - 24 * zz && box.r <= bar.r + 24 * zz && box.t >= Math.max(bar.b, tbl.b) - 1, JSON.stringify({ bar, tbl, box }));
  const cov = Object.entries({ table: { l: tbl.l, t: tbl.t, r: tbl.r, b: tbl.b }, bar, ...o }).filter(([k, v]) => v && hit4(box, v)).map(([k]) => k);
  at(3, name + ': it covers none of table / search / cash / total / confirm / pay column / receipt / delivery / discount' + (cov.length ? ' — COVERS ' + cov : ''), !cov.length, JSON.stringify(cov));
  return { box, tb };
};
await fiveInv(); const l0 = await snapL(); at(3, 'five lines on the invoice (' + l0.length + ')', l0.length === 5, JSON.stringify(l0)); const pT0 = await posAll();
await page.locator('#invoiceTableBody tr[data-id] .btn-icon-del').nth(2).scrollIntoViewIfNeeded(); await mclick('#invoiceTableBody tr[data-id]:nth-child(3) .btn-icon-del'); await page.waitForTimeout(450); await shotN('a4-toast');
const l1 = await snapL(); await toastInfo('delete (mouse)'); const pT1 = await posAll();
at(3, 'a row was deleted (' + l0.length + ' -> ' + l1.length + ') and nothing in the pay column moved (' + fmt(dPos(pT0, pT1)) + 'px)', l1.length === 4 && dPos(pT0, pT1) <= 2, '');
await mclick('#btnUndoToast'); await page.waitForTimeout(700); const l2 = await snapL(); await shotN('a4-undone');
at(3, 'a mouse click on «تراجع» restores the row with the same quantity and price', l2.length === 5 && JSON.stringify(l2) === JSON.stringify(l0), JSON.stringify([l0, l2]));
await mclick('#invoiceTableBody tr[data-id]:nth-child(2) .btn-icon-del'); await page.waitForTimeout(500); const l3 = await snapL(); await page.mouse.click(5, 700); await page.waitForTimeout(200); await page.keyboard.press('Control+Z'); await page.waitForTimeout(700); const l4 = await snapL();
at(3, 'Ctrl+Z still restores the deleted row (' + l3.length + ' -> ' + l4.length + ', identical to before the delete)', l3.length === 4 && JSON.stringify(l4) === JSON.stringify(l0), JSON.stringify([l3, l4]));

// ================= ATTACK 5: «طرق تانية» with long invoices (6 and 8 lines)
const longNames = ['بنادول', 'كونكور 5', 'كونكور 10', 'فيتامين سي', 'شامبو', 'صنف حجم', 'ابيمول', 'اشتينون'];
const longInv = async n => { await clearAll(); for (const nm of longNames.slice(0, n)) { await add(nm); await page.waitForTimeout(450); } await page.mouse.move(5, 700); await page.waitForTimeout(500); return await lines(); };
for (const n of [6, 8]) {
  const got = await longInv(n); const nm = n + ' lines';
  const p0 = await posAll(); await mclick('#nxPayMore'); await page.waitForTimeout(700); const c1 = await popCover(); await shotN('a5-more-' + n);
  const smp = []; for (let i = 0; i < 6; i++) { smp.push(await popCover()); await page.waitForTimeout(70); }
  const pr = await page.evaluate(() => { const p = document.getElementById('nxPayPop'); if (!p) return null; const cs = getComputedStyle(p); return { sh: p.scrollHeight, ch: p.clientHeight, oy: cs.overflowY, mh: cs.maxHeight }; });
  const p1 = await posAll();
  at(4, nm + ' (cart ' + got + '): the panel is whole and keeps >= 12px from the screen bottom (bottom ' + c1.bot + ' of ' + c1.ih + ' = ' + (c1.ih - c1.bot) + 'px), top ' + c1.top + ', height ' + (c1.bot - c1.top) + (pr ? ' (scroll inside: ' + (pr.sh > pr.ch + 1 ? 'yes ' : 'no ') + pr.sh + '/' + pr.ch + ')' : ''), got === n && c1.open && c1.bot <= c1.ih - 12 && c1.top >= 0 && (!pr || pr.sh <= pr.ch + 1 || /auto|scroll/.test(pr.oy)), JSON.stringify([c1, pr]));
  at(4, nm + ': it covers no line (' + c1.covRows + ' of ' + c1.rows + ') and no header (' + c1.covHead + '), and none of confirm / cash / total / remaining / search (' + (c1.others.join(',') || 'none') + ')', c1.covRows === 0 && c1.covHead === 0 && !c1.others.length, JSON.stringify(c1));
  at(4, nm + ': 6 sampled frames stay identical (no jump): all open ' + smp.every(s => s.open) + ', max top spread ' + (Math.max(...smp.map(s => s.top)) - Math.min(...smp.map(s => s.top))), smp.every(s => s.open && s.covRows === 0 && s.covHead === 0 && !s.others.length) && (Math.max(...smp.map(s => s.top)) - Math.min(...smp.map(s => s.top))) <= 2, JSON.stringify(smp.map(s => s.top)));
  at(4, nm + ': opening it moves confirm / cash / pay column ' + fmt(dPos(p0, p1)) + 'px (<= 2) and confirm/cash/total stay visible', dPos(p0, p1) <= 2, JSON.stringify([p0, p1]));
  await page.keyboard.press('Escape'); await page.waitForTimeout(400); if ((await popCover()).open) { await mclick('#nxPayMore'); await page.waitForTimeout(400); }
}

// ================= ATTACK 6 (Nova's decision أ): percent converted from an amount is shown with 2 decimals, internal value exact
await newInv(); const q0 = await gt(); await openDisc(); await switchTo('f'); await page.keyboard.press('Control+A'); await page.keyboard.type('10', { delay: 90 }); await page.waitForTimeout(500); const q1 = await gt();
await switchTo('p'); const q2 = await gt(); await shotN('a6-pct-2dec'); const expP2 = (Math.round(10 / q0.sub * 10000) / 100) + '%';
const internalP = await page.evaluate(() => document.getElementById('inputPercentDiscount').value);
at(5, 'amount 10 of ' + q0.sub.toFixed(2) + ' -> «نسبة»: the field shows ' + q2.val + ' (expected ' + expP2 + ', never more than 2 decimals); internal percent ' + internalP + '; total ' + q1.tot + ' -> ' + q2.tot + ' unchanged', q2.val === expP2 && q1.tot === q2.tot && /^\d+(\.\d{1,2})?%$/.test(q2.val), JSON.stringify([q1, q2, internalP]));
await switchTo('f'); const q3 = await gt(); await switchTo('p'); await switchTo('f'); const q4 = await gt();
at(5, 'back to amount gives exactly 10 to the milli (' + q3.val + ' / ' + q4.val + '), total ' + q4.tot + ' unchanged', String(q3.val).trim() === '10' && String(q4.val).trim() === '10' && q3.tot === q1.tot && q4.tot === q1.tot, JSON.stringify([q3, q4]));
await switchTo('p'); await page.keyboard.press('Control+A'); await page.keyboard.type('12.5', { delay: 90 }); await page.waitForTimeout(600); const q5 = await gt(); const expD5 = Math.round(q0.sub * 12.5) / 100;
at(5, 'the cashier edits the shown percent to 12.5: computed from what was typed (discount ' + dnum(q5.dsc).toFixed(2) + ' vs ' + expD5.toFixed(2) + ', field ' + q5.val + ')', Math.abs(dnum(q5.dsc) - expD5) < 0.011 && Math.abs(dnum(q5.tot) - (q0.sub - expD5)) < 0.011, JSON.stringify(q5));
await clickAway();

// ---------- summary
const pts = A8.map(a => a.length > 0 && a.every(Boolean)); const passed = pts.filter(Boolean).length; const base = errors.length === 0; if (!base) console.log('PAGE ERRORS', errors.slice(0, 3));
console.log('RUBRIC (own, not independent): an attack passes only when ALL its asserts hold; 6 attacks + a clean console.');
console.log(`الكاشير المستعجل R29 (شاشة البيع) at ${W}x${H}: attacks ${passed}/6 [${pts.map(Number).join(',')}] counts [${A8.map(a => a.length).join(',')}] console ${base ? 'clean' : 'ERRORS'}`);
await browser.close(); if (passed < 6 || !base) { console.log('URGENT-CASHIER R29 FAILED'); process.exit(1); } console.log(`URGENT-CASHIER R29 all attacks pass at ${W}x${H}`);
