// FANBOY-R27 (Nova's eighteenth verdict on fb26r1218 = 8.8/10, hat = الكاشير المستعجل, sale screen, ALL remaining defects in one round): real mouse + REAL typing at FB_W x FB_H (1366 and 1920). Run it against the PREVIOUS build to see each defect fail, then against this build.
// A1 confirm never closes an unpaid cash sale + «مضبوط»; A2 row alignment (unit slot reserved); A3 lists start under the header row; A4 cash box is a visible 44px box; A5 (corrected 08:52) a discount asks NO reason anywhere, pay + confirm completes the sale; A6 target sizes, full rows, highlight; A7 real buttons + contrast numbers; A8 the sale card covers nothing and moves nothing.
// RUBRIC: own, not independent. Run: python3 -m http.server 8766 &  NOVA_URL=http://127.0.0.1:8766/ FB_W=1920 FB_H=1080 SHOTS=preview-shots/r27 node tests/ux/fanboy-r27.mjs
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
await page.mouse.click(5, 300); await page.waitForTimeout(500);// ---------- R27 helpers ----------
const SHOTS_DIR = SHOTS || ''; const shotN = async n => { if (SHOTS_DIR) await page.screenshot({ path: `${SHOTS_DIR}/r27-${n}-${W}.png` }); };
const fmt = n => Math.round(n * 10) / 10;
const A8 = [[], [], [], [], [], [], [], []]; const at = (i, n, c, d = '') => { A8[i].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[attack ${i + 1}] ` + n + (d ? '  ' + d : '')); };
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

// ================= ATTACK 1: «تأكيد البيع» never closes an unpaid cash sale; «مضبوط»
await clearAll(); const a1y0 = await Q();
await add('بنادول'); await page.waitForTimeout(900); await page.mouse.move(5, 700); await page.waitForTimeout(300);
const exactR = await R('#nxPayDen button[data-exact]'), d20R = await R('#nxPayDen button[data-den="20"]'), d200R = await R('#nxPayDen button[data-den="200"]');
const g0 = await goState(), ns0 = await nSales(); const q0 = await Q(); await shotN('a1-unpaid');
const goR = await R('#btnCheckout'); await page.mouse.click(goR.l + goR.w / 2, goR.t + goR.h / 2); await page.waitForTimeout(700);
const ns0b = await nSales(), l0b = await lines();
at(0, 'ITEM 13.50, cash EMPTY: confirm is disabled (aria-disabled, says «باقي 13.50», NOT green) and pressing it makes NO sale', g0.aria === 'true' && /باقي/.test(g0.why) && !isGreen(g0.bg) && ns0b === ns0 && l0b === 1, JSON.stringify({ aria: g0.aria, why: g0.why, bg: g0.bg, sales: [ns0, ns0b], lines: l0b }));
await page.keyboard.press('F9'); await page.waitForTimeout(300); await page.keyboard.press('F9'); await page.waitForTimeout(500);
at(0, 'F9 (twice) on the unpaid form makes no sale either', (await nSales()) === ns0, 'sales ' + (await nSales()));
at(0, '«مضبوط» exists next to 20/50/100/200 with the SAME height and top (R28: it is WIDER than the digit buttons so its word fits with clear margins; its width is checked in fanboy-r28)', !!exactR && !!d20R && Math.abs(exactR.h - d20R.h) <= 1 && exactR.w >= d20R.w - 2 && Math.abs(exactR.t - d20R.t) <= 1, JSON.stringify({ exactR, d20R }));
await typeCash('5'); await page.waitForTimeout(300); const gP = await goState(), qP = await Q(), remP = await remTxt(); await shotN('a1-partial');
const goR2 = await R('#btnCheckout'); await page.mouse.click(goR2.l + goR2.w / 2, goR2.t + goR2.h / 2); await page.waitForTimeout(600);
at(0, 'PARTIAL cash 5: confirm disabled («باقي 8.50»), pressing it makes no sale', gP.aria === 'true' && /8\.50/.test(gP.why) && !isGreen(gP.bg) && (await nSales()) === ns0, JSON.stringify({ aria: gP.aria, why: gP.why, rem: remP, sales: await nSales() }));
await clrCash();
await mclick('#nxPayDen button[data-exact]'); await page.waitForTimeout(500); await page.mouse.move(5, 700); await page.waitForTimeout(300);
const gE = await goState(), qE = await Q(), remE = await remTxt(), cashE = await page.locator('#nxP_cash').inputValue(); await shotN('a1-exact');
at(0, '«مضبوط» pressed: cash = exactly the total (13.50), shows «الباقي للعميل 0.00», confirm ENABLED (green)', cashE === '13.50' && /الباقي للعميل/.test(remE) && /0\.00/.test(remE) && gE.aria !== 'true' && isGreen(gE.bg), JSON.stringify({ cash: cashE, rem: remE, aria: gE.aria, bg: gE.bg }));
await typeCash('20'); await page.waitForTimeout(300); const gO = await goState(), qO = await Q(), remO = await remTxt(); await shotN('a1-over');
at(0, 'OVER (20): correct change «الباقي للعميل 6.50», confirm enabled', /6\.50/.test(remO) && /الباقي للعميل/.test(remO) && gO.aria !== 'true' && isGreen(gO.bg), JSON.stringify({ rem: remO, aria: gO.aria }));
const mv1 = Math.max(...['go', 'cash'].flatMap(k => [qP[k], qE[k], qO[k]].map(v => Math.abs(v - q0[k])))); const mv1t = Math.max(...[qP, qE, qO].map(q => Math.abs(q.tot - q0.tot)));
at(0, 'confirm / cash / total y identical (<= 2px) across empty-cash, partial, exact and over  [go ' + [q0.go, qP.go, qE.go, qO.go].join('/') + ' | cash ' + [q0.cash, qP.cash, qE.cash, qO.cash].join('/') + ']', mv1 <= 2 && mv1t <= 2, 'max ' + Math.max(mv1, mv1t));
await clrCash();
// credit with a customer keeps working through its own path
await enterCust(); await typeKeys('محم', 80); await page.waitForTimeout(700);
const cr = page.locator('.ux-cpick-list .ux-cpick-row, .ux-cpick-list [data-id], .ux-cpick-list .ux-cpick-item').first(); let crOk = false;
if (await cr.count()) { await cr.click(); await page.waitForTimeout(900); }
const att = await page.evaluate(() => !!window.novaAttachedCustomer && window.novaAttachedCustomer.name);
if (att) { await mclick('#nxPayMore'); await page.waitForTimeout(400); await mclick('#nxP_credit'); await page.waitForTimeout(500); }
const gC = await goState(), creV = att ? await page.locator('#nxP_credit').inputValue() : ''; await shotN('a1-credit');
at(0, 'CREDIT with an attached customer: «آجل» takes the rest in one press (13.50) and confirm is enabled through its own path', !!att && creV === '13.50' && gC.aria !== 'true', JSON.stringify({ att, credit: creV, aria: gC.aria, why: gC.why }));
await page.keyboard.press('Escape'); await page.mouse.click(5, 650); await page.waitForTimeout(300);
if (att) { await page.evaluate(() => { const b = document.querySelector('#nxCustLine #novaCustCardX'); b && b.click(); }); await page.waitForTimeout(600); }
await clearAll();
// a real exact sale goes through
await add('بنادول'); await page.waitForTimeout(800); await mclick('#nxPayDen button[data-exact]'); await page.waitForTimeout(400); const nsX = await nSales(); await mclick('#btnCheckout'); await page.waitForTimeout(1200);
at(0, 'exact payment: confirm completes exactly ONE sale (sales +1, invoice cleared)', (await nSales()) === nsX + 1 && (await lines()) === 0, 'sales ' + nsX + ' -> ' + (await nSales()));

// ================= ATTACK 2: invoice row alignment (mixed unit / no-unit rows)
await clearAll();
for (const q of ['بنادول', 'فيتامين سي 1000 فوار', 'كونكور', 'شامبو']) await add(q);
await page.waitForTimeout(900); await page.mouse.move(5, 700); await page.waitForTimeout(300);
const ri = await rowsInfo(), hd = await headInfo(); await shotN('a2-rows');
console.log('ROWS', W, JSON.stringify(ri.map(r => ({ n: r.name, unit: r.unit, dec: r.dec, qty: r.qty, inc: r.inc, frac: r.frac, del: r.del, fracW: r.fracW, vis: r.fracVis }))));
console.log('HEADERS', W, JSON.stringify(hd.map(h => h.txt + ' cx ' + h.cx + ' [' + h.l + '-' + h.r + ']')));
const spread = k => Math.max(...ri.map(r => r[k])) - Math.min(...ri.map(r => r[k]));
at(1, 'mixed invoice (' + ri.map(r => r.name + ':' + r.unit).join(' | ') + '): the unit slot exists in EVERY row with the same width (' + ri.map(r => r.fracW).join('/') + ')', ri.length === 4 && ri.some(r => r.unit === '(none)') && ri.some(r => r.unit !== '(none)') && spread('fracW') <= 1, '');
for (const k of ['dec', 'qty', 'inc', 'frac', 'del']) at(1, 'x of «' + k + '» is the same in every row (diff <= 2px): ' + ri.map(r => r[k]).join(' / '), spread(k) <= 2, 'diff ' + fmt(spread(k)));
const cellsSame = ri[0].cells.every((_, i) => Math.max(...ri.map(r => r.cells[i])) - Math.min(...ri.map(r => r.cells[i])) <= 1);
at(1, 'the other columns (name, price, total) did not move: cell x equal in every row', cellsSame, JSON.stringify(ri.map(r => r.cells)));
const qh = hd.find(h => /الكمية/.test(h.txt)); const grp = ri[0] && { l: Math.min(...ri.map(r => Math.min(r.dec, r.qty, r.inc, r.del))), r: Math.max(...ri.map(r => Math.max(r.dec, r.qty, r.inc, r.del))) };
const gcx = (grp.l + grp.r) / 2; at(1, 'the «الكمية» header sits over its controls (header centre ' + qh.cx + ' vs controls centre ' + fmt(gcx) + ', offset <= 40px)', Math.abs(qh.cx - gcx) <= 40, 'offset ' + fmt(Math.abs(qh.cx - gcx)));
const hdrOk = hd.every(h => h.hit && h.full); at(1, 'all column headers fully readable', hdrOk, JSON.stringify(hd.map(h => [h.txt, h.hit, h.full])));
await clearAll();

// ================= ATTACK 3: lists start under the header row (empty) / under the last line; never over total/cash/confirm
const ListChk = async (label, open) => {
  await open(); await page.waitForTimeout(700); await page.mouse.move(5, 700); await page.waitForTimeout(200);
  const hd2 = await headInfo(), lr = await R('#suggestionsBox.open') || await R('#suggestionsBox') || await R('.ux-cpick-list'); const cl = await R('.ux-cpick-list');
  const L = (cl && cl.w > 0) ? cl : lr; const n = await lines(); const lastRow = n ? await page.evaluate(() => { const rs = document.querySelectorAll('#invoiceTableBody tr[data-id]'); return rs[rs.length - 1].getBoundingClientRect().bottom; }) : null;
  const hb = Math.max(...hd2.map(h => h.b)); const go = await R('#btnCheckout'), cash = await R('#nxP_cash'), tot = await R('#displayGrandTotal');
  const startsOk = L && (n ? L.t >= lastRow - 1 : L.t >= hb - 1); const covered = hd2.filter(h => !(h.hit && h.full)).map(h => h.txt);
  await shotN('a3-' + label);
  at(2, label + ': the list starts under the ' + (n ? 'last invoice line (' + fmt(lastRow) + ')' : 'header row (' + hb + ')') + ' — list top ' + (L ? fmt(L.t) : 'none'), !!startsOk, '');
  at(2, label + ': every column header fully readable with the list open (' + hd2.map(h => h.txt).join('، ') + ')', covered.length === 0, covered.length ? 'covered: ' + covered.join('،') : '');
  at(2, label + ': the list never covers total / cash / confirm', L && noOverlap(L, go) && noOverlap(L, cash) && noOverlap(L, tot), JSON.stringify({ L, go: go && [go.l, go.t] }));
  await closeList(); await page.keyboard.press('Escape'); await page.waitForTimeout(300);
};
await clearAll();
await ListChk('empty-medicine-ب', async () => { const s = page.locator('#mainSearchInput'); await s.click(); await s.type('ب', { delay: 30 }); await page.waitForSelector('#suggestionsBox .suggestion-item'); });
await ListChk('empty-medicine-بانادول', async () => { const s = page.locator('#mainSearchInput'); await s.click(); await s.type('بانادول', { delay: 30 }); await page.waitForSelector('#suggestionsBox .suggestion-item'); });
await ListChk('empty-customer', async () => { await enterCust(); await typeKeys('محم', 70); });
await leaveCust(); await clearAll();
for (const q of ['بنادول', 'فيتامين سي 1000 فوار', 'كونكور', 'شامبو', 'صابون']) await add(q); await page.waitForTimeout(700);
at(2, '5 lines on the invoice', (await lines()) === 5, 'lines ' + (await lines()));
await ListChk('items5-medicine-ب', async () => { const s = page.locator('#mainSearchInput'); await s.click(); await s.type('ب', { delay: 30 }); await page.waitForSelector('#suggestionsBox .suggestion-item'); });
await ListChk('items5-medicine-بانادول', async () => { const s = page.locator('#mainSearchInput'); await s.click(); await s.type('بانادول', { delay: 30 }); await page.waitForSelector('#suggestionsBox .suggestion-item'); });
await ListChk('items5-customer', async () => { await enterCust(); await typeKeys('محم', 70); });
await leaveCust();

// ================= ATTACK 6 (part 1, uses the 5-line invoice): list rows, targets, highlight
const fullRows = () => page.evaluate(() => { const b = document.getElementById('suggestionsBox'); if (!b) return null; const br = b.getBoundingClientRect(), hint = b.querySelector('.nx-more-hint'), hr = hint && !hint.hidden ? hint.getBoundingClientRect() : null; const lim = hr ? hr.top : br.bottom; const rows = [...b.querySelectorAll('.suggestion-item')]; const full = rows.filter(r => { const q = r.getBoundingClientRect(); return q.top >= br.top - 1 && q.bottom <= lim + 1; }); return { total: rows.length, full: full.length, listTop: Math.round(br.top), listBottom: Math.round(br.bottom), hint: !!hr, rowH: rows[0] ? Math.round(rows[0].getBoundingClientRect().height * 10) / 10 : 0, rowsH: rows.slice(0, 6).map(r => Math.round(r.getBoundingClientRect().height)) }; });
const targetsH = () => page.evaluate(() => { const o = {}; const t = document.getElementById('searchModeTag'); o.tag = t ? Math.round(t.getBoundingClientRect().height * 10) / 10 : null; const sb = [...document.querySelectorAll('#suggestionsBox .su-btn')].filter(e => e.getClientRects().length); o.sup = sb.length ? Math.min(...sb.map(e => e.getBoundingClientRect().height)) : null; o.supN = sb.length; const rows = [...document.querySelectorAll('#suggestionsBox .suggestion-item')]; o.row = rows.length ? Math.min(...rows.map(e => e.getBoundingClientRect().height)) : null; o.hintH = (() => { const h = document.querySelector('#suggestionsBox .nx-more-hint'); return h && !h.hidden ? Math.round(h.getBoundingClientRect().height) : null; })(); return o; });
const markGeo = () => page.evaluate(() => { const out = []; const lb = document.getElementById('suggestionsBox').getBoundingClientRect(); for (const m of [...document.querySelectorAll('#suggestionsBox .sugg-primary mark.nova-hl')].filter(m => { const q = m.closest('.suggestion-item').getBoundingClientRect(); return q.top >= lb.top && q.bottom <= lb.bottom - 26; }).slice(0, 6)) { const fs = parseFloat(getComputedStyle(m).fontSize); const rg = document.createRange(); rg.selectNodeContents(m); const tx = rg.getBoundingClientRect(), mb = m.getBoundingClientRect(); const cs = getComputedStyle(m); const padL = parseFloat(cs.paddingLeft), padR = parseFloat(cs.paddingRight), padT = parseFloat(cs.paddingTop), padB = parseFloat(cs.paddingBottom); let clip = null; for (let p = m.parentElement; p && p !== document.body; p = p.parentElement) { const c = getComputedStyle(p); if (p.id !== 'suggestionsBox' && !p.closest('#suggestionsBox')) break; if (c.overflow !== 'visible' || c.overflowX !== 'visible' || c.overflowY !== 'visible') { const pr = p.getBoundingClientRect(); if (mb.left < pr.left - 0.5 || mb.right > pr.right + 0.5 || mb.top < pr.top - 0.5 || mb.bottom > pr.bottom + 0.5) { clip = (p.id || p.className || p.tagName).toString().slice(0, 30); break; } } if (p.id === 'suggestionsBox') break; } out.push({ txt: m.textContent, fs, ex: { l: Math.round((tx.left - mb.left) * 10) / 10, r: Math.round((mb.right - tx.right) * 10) / 10, t: Math.round((tx.top - mb.top) * 10) / 10, b: Math.round((mb.bottom - tx.bottom) * 10) / 10 }, pad: [padL, padR, padT, padB].map(v => Math.round(v * 10) / 10), clip, blend: cs.mixBlendMode }); } return out; });
for (const q of ['بانادول', 'ب']) {
  const s = page.locator('#mainSearchInput'); await s.click(); await s.fill(''); await s.type(q, { delay: 30 }); await page.waitForSelector('#suggestionsBox .suggestion-item'); await page.waitForTimeout(700); await page.mouse.move(5, 700); await page.waitForTimeout(250);
  const fr = await fullRows(), th = await targetsH(), mg = await markGeo(); await shotN('a6-list-' + (q === 'ب' ? 'ba' : 'panadol'));
  const need = W >= 1700 ? 5 : 4; console.log('LIST', W, q, JSON.stringify({ fr, th }));
  at(5, '5-line invoice, search «' + q + '»: at least ' + need + ' FULL rows before «نتائج أكتر» (full rows ' + fr.full + ' of ' + fr.total + ', row height ' + fr.rowH + ')', fr.full >= need, JSON.stringify(fr));
  at(5, 'search «' + q + '»: every clickable target >= 44px high (mode pill ' + th.tag + ', supplier pill ' + th.sup + ' ×' + th.supN + ', result row ' + th.row + ')', th.tag >= 44 && (th.sup == null || th.sup >= 44) && th.row >= 44, JSON.stringify(th));
  const bad = mg.filter(m => m.clip || m.ex.l < 0.1 * m.fs || m.ex.r < 0.1 * m.fs || m.ex.t < 0.1 * m.fs || m.ex.b < 0.1 * m.fs);
  at(5, 'search «' + q + '»: the highlight reaches >= 0.1em beyond the letters on every side and is not cut by any container (' + mg.length + ' marks checked)', mg.length > 0 && bad.length === 0, JSON.stringify(bad.slice(0, 2).length ? bad.slice(0, 2) : mg.slice(0, 1)));
  await closeList(); await page.keyboard.press('Escape'); await page.waitForTimeout(300);
}
await clearAll();
{ const s = page.locator('#mainSearchInput'); await s.click(); await s.type('بانادول', { delay: 30 }); await page.waitForSelector('#suggestionsBox .suggestion-item'); await page.waitForTimeout(600); const fr = await fullRows(); const need = W >= 1700 ? 5 : 4; at(5, 'EMPTY invoice, search «بانادول»: at least ' + need + ' full rows (' + fr.full + ' of ' + fr.total + ')', fr.full >= need, JSON.stringify(fr)); await shotN('a6-list-empty-panadol'); await closeList(); await page.keyboard.press('Escape'); }
// the customer-list rows are targets too
await enterCust(); await typeKeys('محم', 70); await page.waitForTimeout(600);
const cRows = await page.evaluate(() => [...document.querySelectorAll('.ux-cpick-list .ux-cpick-row, .ux-cpick-list [role=option], .ux-cpick-list button')].filter(e => e.getClientRects().length).map(e => Math.round(e.getBoundingClientRect().height * 10) / 10));
at(5, 'customer list: every row/button >= 44px (' + cRows.join(',') + ')', cRows.length > 0 && Math.min(...cRows) >= 44, '');
await page.keyboard.press('Control+A'); await page.keyboard.press('Backspace'); await leaveCust();

// ================= ATTACK 4: cash box is a visible box (empty / item / partial / over), 44px+, click anywhere = focus + caret
const boxInfo = () => page.evaluate(() => { const e = document.getElementById('nxP_cash'), cs = getComputedStyle(e), r = e.getBoundingClientRect(); return { h: Math.round(r.height * 10) / 10, w: Math.round(r.width), bw: cs.borderTopWidth, bc: cs.borderTopColor, bs: cs.borderTopStyle, bg: cs.backgroundColor, ph: e.placeholder, v: e.value }; });
const boxChk = async (label, setup) => {
  await setup(); await page.mouse.move(5, 700); await page.waitForTimeout(300); const bi = await boxInfo(); const r = await R('#nxP_cash'); await shotN('a4-' + label);
  const bc = bi.bc.match(/[\d.]+/g).map(Number); const visBorder = bi.bs !== 'none' && parseFloat(bi.bw) >= 0.75 && (bc.length < 4 || bc[3] > 0.2) && !(bc[0] > 235 && bc[1] > 235 && bc[2] > 235);
  const fx = []; for (const [fx0, fy0] of [[0.1, 0.5], [0.5, 0.5], [0.9, 0.5], [0.5, 0.12], [0.5, 0.88]]) { await page.mouse.click(5, 650); await page.waitForTimeout(100); await page.mouse.click(r.l + r.w * fx0, r.t + r.h * fy0); await page.waitForTimeout(150); fx.push(await page.evaluate(() => ({ id: document.activeElement.id, car: document.activeElement.selectionStart !== null && document.activeElement.selectionStart !== undefined }))); }
  const vis = await EFF('#nxP_cash'); const ph = await EFF('#nxP_cash', '::placeholder'); const txtC = bi.v ? await EFF('#nxP_cash') : null;
  at(3, label + ': the cash box has a visible border (' + bi.bw + ' ' + bi.bs + ' ' + bi.bc + ') and a white background (' + bi.bg + ')', visBorder && /255, 255, 255/.test(bi.bg), JSON.stringify(bi));
  at(3, label + ': height >= 44px (' + bi.h + ')' + (label === 'empty' ? ' (empty invoice: the box is drawn but inactive by design — a click focuses nothing: ' + JSON.stringify(fx.map(f => f.id)) + ')' : ' and click anywhere inside (5 points) focuses it with a caret'), bi.h >= 44 && (label === 'empty' || fx.every(f => f.id === 'nxP_cash' && f.car)), JSON.stringify({ h: bi.h, w: bi.w, fx }));
  at(3, label + ': ' + (bi.v ? 'value' : 'placeholder «' + bi.ph + '»') + ' readable (contrast ' + (bi.v ? (txtC && txtC.ratio) : (ph && ph.ratio)) + ' >= 4.5)', bi.v ? txtC && txtC.ratio >= 4.5 : (!bi.ph || (ph && ph.ratio >= 4.5)), '');
  await page.mouse.click(5, 650); await page.waitForTimeout(200);
};
await clearAll();
await boxChk('empty', async () => { });
await boxChk('item', async () => { await add('بنادول'); await page.waitForTimeout(800); });
await boxChk('partial', async () => { await typeCash('5'); });
await boxChk('over', async () => { await typeCash('20'); });
await clrCash(); await clearAll();

// ================= ATTACK 5 (CORRECTED by the owner 08:52): a discount needs NO reason: no field, no required text, no question at any step
await page.evaluate(() => {
  window.__ask = []; const RX = /سبب|reason/i;
  const hit = (n, how) => { try { const t = n.nodeType === 3 ? n.textContent : (n.nodeType === 1 ? (n.textContent || '') + ' ' + (n.getAttribute('placeholder') || '') + ' ' + (n.getAttribute('aria-label') || '') + ' ' + (n.getAttribute('data-why') || '') + ' ' + (n.getAttribute('title') || '') : ''); const el = n.nodeType === 1 ? n : n.parentElement; if (RX.test(t) && el && !el.closest('#suggestionsBox,#invoiceTableBody')) window.__ask.push(how + ': ' + t.replace(/\s+/g, ' ').slice(0, 90)); } catch (e) { } };
  new MutationObserver(ms => { for (const m of ms) { if (m.type === 'attributes') hit(m.target, 'attr ' + m.attributeName); else if (m.type === 'characterData') hit(m.target, 'text'); else m.addedNodes.forEach(n => hit(n, 'added')); } }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'aria-label', 'data-why', 'title'] });
});
const askNow = () => page.evaluate(() => { const vis = e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden'; const out = []; document.querySelectorAll('#page-sale *, #nxSaleBar *, #discountControls *, #btnCheckout, #nxPayBox *, #novaToast, .toast, [role=dialog], [role=alert]').forEach(e => { if (!vis(e) || e.children.length > 3) return; const t = (e.textContent || '') + ' ' + (e.getAttribute('placeholder') || '') + ' ' + (e.getAttribute('aria-label') || ''); if (/سبب|reason/i.test(t) && !e.closest('#suggestionsBox,#invoiceTableBody')) out.push(e.id || e.className || e.tagName); }); return { out, field: !!document.getElementById('nxDiscWhy'), ids: [...document.querySelectorAll('input,textarea')].filter(i => /سبب|reason/i.test((i.placeholder || '') + (i.getAttribute('aria-label') || '') + i.id)).map(i => i.id || i.name), act: (document.activeElement && (document.activeElement.id || document.activeElement.tagName)) || '' }; });
const discSnap = () => page.evaluate(() => { const dc = document.getElementById('discountControls'), v = document.getElementById('uxDiscOne'); const r = e => { if (!e || !e.getClientRects().length) return null; const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, h: b.height }; }; return { dc: r(dc), val: r(v), vv: v ? v.value : '', act: (document.activeElement && (document.activeElement.id || document.activeElement.tagName)) || '' }; });
const lastSale = () => page.evaluate(() => { try { const L = (window.novaSales.listRO || window.novaSales.list)(); const s = L.slice().sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')))[0] || {}; return { n: L.length, keys: Object.keys(s).filter(k => /disc/i.test(k)), reason: s.discountReason || '', disc: s.discount != null ? s.discount : (s.discountAmount != null ? s.discountAmount : null) }; } catch (e) { return { err: String(e) }; } });
const discFlow = async (mode) => {
  await clearAll(); await page.evaluate(() => { window.__ask.length = 0; });
  await add('بنادول'); await page.waitForTimeout(800); await add('كونكور'); await page.waitForTimeout(900); await page.mouse.move(5, 700); await page.waitForTimeout(300); const qA = await Q(), nA = await lines(); const ns = await nSales();
  await mclick('#nxDiscBtn'); await page.waitForTimeout(500);
  if (mode === 'pct') { await mclick('#nxSaleBar .nx-seg button[data-k=p]'); await page.waitForTimeout(250); }
  await page.keyboard.press('Control+A'); await page.keyboard.type('10', { delay: 70 }); await page.waitForTimeout(1300); const qB = await Q(), sB = await discSnap(), kB = await askNow(), gB = await goState(); await shotN('a5-' + mode + '-typed');
  at(4, mode + ' discount typed on a ' + nA + '-line invoice: NO reason field, NO reason text, NO required-reason ask anywhere on the sale screen (field ' + kB.field + ', inputs [' + kB.ids + '], texts [' + kB.out + '])', nA >= 2 && !kB.field && !kB.ids.length && !kB.out.length, JSON.stringify(kB));
  at(4, mode + ' discount: the cursor stays in the discount value (it is not pulled anywhere), confirm does not talk about a reason (' + (gB.why || gB.txt) + ')', sB.act === 'uxDiscOne' && !/سبب/.test(gB.why + gB.txt), 'active ' + sB.act);
  at(4, mode + ' discount: the value is inside the discount card (card ' + (sB.dc && fmt(sB.dc.t)) + '-' + (sB.dc && fmt(sB.dc.b)) + ', value ' + (sB.val && fmt(sB.val.t)) + '-' + (sB.val && fmt(sB.val.b)) + '), card height ' + (sB.dc && fmt(sB.dc.h)), !!(sB.dc && sB.val && sB.val.t >= sB.dc.t - 1 && sB.val.b <= sB.dc.b + 1 && sB.val.l >= sB.dc.l - 1 && sB.val.r <= sB.dc.r + 1));
  await page.keyboard.press('Enter'); await page.waitForTimeout(500); const kE = await askNow();
  await page.mouse.click(5, 650); await page.waitForTimeout(500); const qE = await Q(); await shotN('a5-' + mode + '-closed');
  await mclick('#nxPayMore'); await page.waitForTimeout(500); const qF = await Q(), kF = await askNow(), gF = await goState(); await shotN('a5-' + mode + '-more');
  await mclick('#nxPayMore'); await page.waitForTimeout(400); await page.mouse.click(5, 650); await page.waitForTimeout(400); const qG = await Q();
  await mclick('#nxDiscBtn').catch(() => { }); await page.waitForTimeout(450); const sH = await discSnap(), qH = await Q(), kH = await askNow(); await shotN('a5-' + mode + '-reopened'); await page.mouse.click(5, 650); await page.waitForTimeout(300);
  at(4, mode + ' discount → Enter / close / «طرق تانية» / reopen: still no reason ask at any step; value kept (' + sH.vv + ')', !kE.out.length && !kF.out.length && !kH.out.length && !kE.field && !kF.field && !kH.field && !!sH.vv, JSON.stringify({ kE: kE.out, kF: kF.out, kH: kH.out }));
  const mv = Math.max(dQ(qA, qB), dQ(qA, qE), dQ(qA, qF), dQ(qA, qG), dQ(qA, qH));
  at(4, mode + ' discount: confirm / cash / total / remaining / delivery / receipt y do not move (<= 2px) through closed → open → typed → other methods → reopened  [go ' + [qA.go, qB.go, qE.go, qF.go, qG.go, qH.go].join('/') + ' | cash ' + [qA.cash, qB.cash, qE.cash, qF.cash, qG.cash, qH.cash].join('/') + ' | tot ' + [qA.tot, qB.tot, qE.tot, qF.tot, qG.tot, qH.tot].join('/') + ']', mv <= 2, 'max ' + fmt(mv));
  // now PAY and CONFIRM: no reason is asked on the way, the sale is completed
  await page.waitForTimeout(200); const gU = await goState();
  await mclick('#nxPayDen button[data-exact]'); await page.waitForTimeout(500); const gP = await goState(), cashV = await page.locator('#nxP_cash').inputValue(), kP = await askNow(); await shotN('a5-' + mode + '-paid');
  await mclick('#btnCheckout'); await page.waitForTimeout(250); const kC = await askNow(); await page.waitForTimeout(1200);
  const ns1 = await nSales(), l1 = await lines(), ls = await lastSale(), kD = await askNow(), asks = await page.evaluate(() => window.__ask.slice()); await shotN('a5-' + mode + '-sold');
  at(4, mode + ' discount: unpaid confirm only says what is left to pay (' + (gU.why || '-') + '), «مضبوط» fills the discounted total (' + cashV + '), confirm becomes enabled', /باقي/.test(gU.why) && !/سبب/.test(gU.why) && gP.aria !== 'true' && isGreen(gP.bg) && Number(cashV) > 0, JSON.stringify({ unpaid: gU.why, cash: cashV, aria: gP.aria }));
  at(4, mode + ' discount: confirm completes the sale (sales ' + ns + ' → ' + ns1 + ', invoice cleared) with NO reason asked on the way and none saved (' + JSON.stringify(ls) + ')', ns1 === ns + 1 && l1 === 0 && !kP.out.length && !kC.out.length && !kD.out.length && !ls.reason && Number(ls.disc) > 0, JSON.stringify({ ns, ns1, l1, ls }));
  at(4, mode + ' discount: from the first digit to the sold card, NOT ONE reason text / field / toast appeared in the page (mutation log: ' + asks.length + ' hits)', asks.length === 0, JSON.stringify(asks.slice(0, 5)));
  await page.waitForTimeout(500); await page.mouse.click(5, 650); await page.waitForTimeout(300);
};
await discFlow('amount'); await discFlow('pct'); await clearAll();

// ================= ATTACK 7: real buttons + contrast numbers for every named text
const btnInfo = sel => page.evaluate(sel => { const e = document.querySelector(sel); if (!e || !e.getClientRects().length) return null; const cs = getComputedStyle(e), r = e.getBoundingClientRect(); const par = (() => { let p = e.parentElement; while (p) { const c = getComputedStyle(p).backgroundColor; if (!/rgba\(0, 0, 0, 0\)/.test(c)) return c; p = p.parentElement; } return ''; })(); return { h: Math.round(r.height * 10) / 10, w: Math.round(r.width), x: Math.round(r.left), y: Math.round(r.top), bw: cs.borderTopWidth, bs: cs.borderTopStyle, bc: cs.borderTopColor, bg: cs.backgroundColor, par }; }, sel);
const asBtn = (b) => b && b.bs !== 'none' && parseFloat(b.bw) >= 0.75 && b.h >= 44 && b.bg !== 'rgba(0, 0, 0, 0)' && b.bg !== b.par;
await clearAll(); await add('بنادول'); await page.waitForTimeout(900); await page.mouse.move(5, 700); await page.waitForTimeout(300);
const bDisc = await btnInfo('#nxDiscBtn'), bMore = await btnInfo('#nxPayMore'); await shotN('a7-buttons');
at(6, '«خصم» is a real button: border ' + (bDisc && bDisc.bw + ' ' + bDisc.bc) + ', background ' + (bDisc && bDisc.bg) + ' (on ' + (bDisc && bDisc.par) + '), height ' + (bDisc && bDisc.h) + ' >= 44', asBtn(bDisc), JSON.stringify(bDisc));
at(6, '«طرق تانية» is a real button: border ' + (bMore && bMore.bw + ' ' + bMore.bc) + ', background ' + (bMore && bMore.bg) + ', height ' + (bMore && bMore.h) + ' >= 44', asBtn(bMore), JSON.stringify(bMore));
const CS = { WA: ['#novaWaBtn,.nova-refresh-icon,.nova-nav>*', null, 'واتساب'], PRINT: ['#btnSaleLabels', null, 'طباعة الاستعمال'], HOLD: ['.nova-hold-action', null, 'تعليق'], DLV: ['#nxDlv', '::after', null], DLVT: ['#nxDlv span', null, 'توصيل'], MORE: ['#nxPayMore', null, 'طرق تانية'], DISC: ['#nxDiscBtn', null, 'خصم'], HELD: ['.nova-held-action', null, 'معلّقة'] };
const contrastAll = async (state) => { const o = {}; for (const [k, a] of Object.entries(CS)) o[k] = await EFF(a[0], a[1], a[2]); const dlvPill = await page.evaluate(() => { const k = document.getElementById('nxDlv'); if (!k) return null; const e = [...k.querySelectorAll('*')].find(x => /اختار عميل/.test(x.textContent) || x.getAttribute('data-why')) || k; const cs = getComputedStyle(k, '::after'); const bgc = cs.backgroundColor; const m = (c) => c.match(/[\d.]+/g).map(Number); const lum = c => { const x = c.slice(0, 3).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * x[0] + 0.7152 * x[1] + 0.0722 * x[2]; }; const fg = m(cs.color); let bg = m(bgc); if (bg.length === 4 && bg[3] === 0 || bgc === 'rgba(0, 0, 0, 0)') { let p = k; bg = [255, 255, 255]; while (p) { const c = getComputedStyle(p).backgroundColor; if (!/rgba\(0, 0, 0, 0\)/.test(c)) { bg = m(c); break; } p = p.parentElement; } } let op = 1; for (let p = k; p; p = p.parentElement) op *= +getComputedStyle(p).opacity; const l1 = lum(fg), l2 = lum(bg); return { ratio: Math.round((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05) * 100) / 100, txt: cs.content, op, fg: cs.color, bg: bgc }; }); o.DLVPILL = dlvPill; const sup = await EFF('#suggestionsBox .su-btn.nx-su-named', null, 'الموردين'); o.SUP = sup; return o; };
const st7 = {};
st7.item = await contrastAll('item');
await page.evaluate(() => 0); const s = page.locator('#mainSearchInput'); await s.click(); await s.type('بانادول', { delay: 30 }); await page.waitForSelector('#suggestionsBox .suggestion-item'); await page.waitForTimeout(500); st7.item.SUP = await EFF('#suggestionsBox .su-btn.nx-su-named', null, 'الموردين'); await shotN('a7-contrast-list'); await closeList(); await page.keyboard.press('Escape');
await clearAll(); await page.mouse.move(5, 700); await page.waitForTimeout(400); st7.empty = await contrastAll('empty');
{ const s2 = page.locator('#mainSearchInput'); await s2.click(); await s2.type('بانادول', { delay: 30 }); await page.waitForSelector('#suggestionsBox .suggestion-item'); await page.waitForTimeout(500); st7.empty.SUP = await EFF('#suggestionsBox .su-btn.nx-su-named', null, 'الموردين'); await closeList(); await page.keyboard.press('Escape'); }
await shotN('a7-empty-state');
for (const st of ['empty', 'item']) for (const [k, v] of Object.entries(st7[st])) { if (st === 'empty' && ['DISC', 'MORE'].includes(k) === false && k === 'SUP' && false) continue; console.log('CONTRAST', W, st, k, v ? v.ratio + ' (' + (v.fg || '') + ' on ' + (v.bg || '') + ' op ' + (v.op) + ')' : 'n/a'); }
for (const st of ['empty', 'item']) { const lowK = Object.entries(st7[st]).filter(([k, v]) => v && v.ratio < 4.5).map(([k, v]) => k + ' ' + v.ratio); const miss = Object.entries(st7[st]).filter(([k, v]) => !v).map(([k]) => k);
  at(6, 'state «' + st + '»: contrast measured >= 4.5 for واتساب ' + (st7[st].WA && st7[st].WA.ratio) + ' | طباعة الاستعمال ' + (st7[st].PRINT && st7[st].PRINT.ratio) + ' | تعليق ' + (st7[st].HOLD && st7[st].HOLD.ratio) + ' | اختار عميل الأول ' + (st7[st].DLVPILL && st7[st].DLVPILL.ratio) + ' | الموردين ' + (st7[st].SUP && st7[st].SUP.ratio) + ' | طرق تانية ' + (st7[st].MORE && st7[st].MORE.ratio) + ' | خصم ' + (st7[st].DISC && st7[st].DISC.ratio), lowK.length === 0 && !['WA', 'PRINT', 'HOLD', 'DLVPILL', 'SUP', 'MORE', 'DISC'].some(k => miss.includes(k)), JSON.stringify({ low: lowK, miss })); }
// disabled things still LOOK disabled (not green, not the enabled look)
const dis = await page.evaluate(() => { const c = id => { const e = document.getElementById(id); return e ? getComputedStyle(e).backgroundColor : null; }; const go = document.getElementById('btnCheckout'); return { goDis: go.disabled, goAria: go.getAttribute('aria-disabled'), goBg: getComputedStyle(go).backgroundColor, goWhy: go.getAttribute('data-why') }; });
at(6, 'empty invoice: «تأكيد البيع» still looks disabled (grey, not green) and says why (' + dis.goWhy + ')', (dis.goAria === 'true' || dis.goDis) && !isGreen(dis.goBg), JSON.stringify(dis));
await clearAll();

// ================= ATTACK 8: the «تم البيع» card sits where it covers nothing and moves nothing
await add('بنادول'); await page.waitForTimeout(900); await mclick('#nxPayDen button[data-exact]'); await page.waitForTimeout(400); await page.mouse.move(5, 720); await page.waitForTimeout(200);
const ALL = () => page.evaluate(() => { const o = {}; for (const [k, s] of Object.entries({ go: '#btnCheckout', cash: '#nxP_cash', tot: '#displayGrandTotal', search: '#mainSearchInput', table: '.pos-root .table-container', bar: '#nxSaleBar', dlv: '#nxDlv', rc: '#nxRcpt', more: '#nxPayMore', disc: '#discountControls', cust: '#nxCustLine' })) { const e = document.querySelector(s); if (!e || !e.getClientRects().length) { o[k] = null; continue; } const b = e.getBoundingClientRect(); o[k] = { l: Math.round(b.left * 10) / 10, t: Math.round(b.top * 10) / 10, r: Math.round(b.right * 10) / 10, b: Math.round(b.bottom * 10) / 10 }; } return o; });
const before8 = await ALL(); await shotN('a8-before');
await mclick('#btnCheckout'); await page.waitForTimeout(1000); const tShow = await page.evaluate(() => { const c = document.getElementById('novaSaleDone'); if (!c) return null; const r = c.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height, show: c.classList.contains('show'), op: +getComputedStyle(c).opacity }; });
const during8 = await ALL(); await shotN('a8-toast'); const tc = await page.evaluate(() => [...document.querySelectorAll('#toastContainer .toast')].map(t => { const r = t.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, txt: t.textContent.trim().slice(0, 30) }; }));
console.log('TOAST', W, JSON.stringify({ card: tShow, toasts: tc }));
at(7, 'the sale card is visible after the sale (shown, ' + (tShow && fmt(tShow.w)) + '×' + (tShow && fmt(tShow.h)) + ' at ' + (tShow && Math.round(tShow.l)) + ',' + (tShow && Math.round(tShow.t)) + ')', !!tShow && tShow.show && tShow.op > 0.8 && tShow.b <= H + 1 && tShow.t >= 0 && tShow.l >= 0 && tShow.r <= W + 1, JSON.stringify(tShow));
for (const k of ['table', 'search', 'go', 'cash', 'tot', 'bar', 'dlv', 'rc', 'more', 'disc', 'cust']) { const ob = during8[k]; at(7, 'the card covers nothing of «' + k + '»', !tShow || !ob || noOverlap(tShow && { l: tShow.l, t: tShow.t, r: tShow.r, b: tShow.b }, ob), JSON.stringify({ card: tShow && [fmt(tShow.l), fmt(tShow.t), fmt(tShow.r), fmt(tShow.b)], el: ob })); }
let mv8 = 0, who8 = ''; for (const k of Object.keys(before8)) { const a = before8[k], b = during8[k]; if (!a || !b) continue; for (const e of (k === 'tot' ? ['t', 'b'] : ['l', 't', 'r', 'b'])) { const dd = Math.abs(a[e] - b[e]); if (dd > mv8) { mv8 = dd; who8 = k + '.' + e; } } }
at(7, 'before / during the card: confirm, cash, total, search, table, delivery, receipt rects move <= 2px (max ' + fmt(mv8) + ' ' + who8 + ')', mv8 <= 2, who8);
await page.waitForTimeout(5200); const gone = await page.evaluate(() => { const c = document.getElementById('novaSaleDone'); return !c || !c.classList.contains('show'); }); const after8 = await ALL();
let mvA = 0; for (const k of ['go', 'cash', 'tot', 'search', 'table', 'dlv', 'rc']) { const a = before8[k], b = after8[k]; if (!a || !b) continue; for (const e of (k === 'tot' ? ['t', 'b'] : ['l', 't', 'r', 'b'])) mvA = Math.max(mvA, Math.abs(a[e] - b[e])); }
at(7, 'the card goes away by itself and nothing moves when it does (<= 2px: ' + fmt(mvA) + ')', gone && mvA <= 2, 'gone ' + gone);

// ---------- summary
const pts = A8.map(a => a.length > 0 && a.every(Boolean)); const passed = pts.filter(Boolean).length; const base = errors.length === 0; if (!base) console.log('PAGE ERRORS', errors.slice(0, 3));
console.log('RUBRIC (own, not independent): an attack passes only when ALL its asserts hold; 8 attacks + a clean console.');
console.log(`الكاشير المستعجل R27 (شاشة البيع) at ${W}x${H}: attacks ${passed}/8 [${pts.map(Number).join(',')}] counts [${A8.map(a => a.length).join(',')}] console ${base ? 'clean' : 'ERRORS'}`);
await browser.close(); if (passed < 8 || !base) { console.log('URGENT-CASHIER R27 FAILED'); process.exit(1); } console.log(`URGENT-CASHIER R27 all attacks pass at ${W}x${H}`);
