// SUPERSEDED IN PART (R18): the pay-column position/gap asserts of this file no longer hold (the block is now top-anchored, see tests/ux/fanboy-r18.mjs); do not re-run it as a gate.
// FANBOY-R17 (Nova 8th verdict 7.5/10, hat = الفان بوي, sale screen, ALL remaining look-and-feel defects in one round): real mouse + keyboard at FB_W x FB_H (1366 and 1920 are the acceptance sizes).
// Attack 1: search: ONE shading per row (name only), the same-name-other-strength warning once above the list and only for the same product with another concentration.
// Attack 2: windows and messages: suppliers window (Arabic title, readable failure line, retry), customer list solid and inside the bar (also on 1920), success card next to «تأكيد البيع».
// Attack 3: layout: small dead strip on 1920, names on one line, total card contents inside it, delivery button states react (hover / press / on).
// RUBRIC: an attack passes only when ALL its asserts hold = 3 points; baseline (no page errors) = 1 point; 10 max; >= 9 needed. The rubric is the assistant's own, not an independent review.
// Run: python3 -m http.server 8765 &  NOVA_URL=http://127.0.0.1:8765/ FB_W=1920 FB_H=960 node tests/ux/fanboy-r15.mjs   (SHOTS=dir)
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
const BASE = (process.env.NOVA_URL || process.env.NOVA_UX_URL || 'http://127.0.0.1:8765/').replace(/\/?$/, '/');
const snap = JSON.parse(readFileSync(new URL('../../data/emergency-stock.json', import.meta.url), 'utf8'));
snap.items.push({ code: '9900021', namear: 'كونكور تجريبي 5 30 حبة', price: 10, units: 200 }, { code: '9900022', namear: 'كونكور تجريبي 10 30 حبة', price: 20, units: 200 }, { code: '9900011', namear: 'صنف حجم تجريبي 100 مل', price: 10, units: 200 }, { code: '9900012', namear: 'صنف حجم تجريبي 200 مل', price: 20, units: 200 }, { code: '9900013', namear: 'صنف وزن تجريبي 5 جم', price: 10, units: 200 }, { code: '9900014', namear: 'صنف وزن تجريبي 10 جم', price: 20, units: 200 }, { code: '9900015', namear: 'صنف تركيز تجريبي 250 مجم', price: 10, units: 200 }, { code: '9900016', namear: 'صنف تركيز تجريبي 500 مجم', price: 20, units: 200 }, { code: '9900001', namear: 'بانادول اكسترا 24 قرص', price: 54, units: 200 }, { code: '9900002', namear: 'فيتامين سي 1000 فوار', price: 55, units: 200 }, { code: '9900003', namear: 'صنف اختبار تسعة واربعين', price: 49, units: 200 });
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




const geo = () => page.evaluate(() => { const r = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return b.width > 0 ? { l: Math.round(b.left), t: Math.round(b.top), b: Math.round(b.bottom), w: Math.round(b.width), h: Math.round(b.height) } : null; }; return { conf: r('#btnCheckout'), dlv: r('#nxDlv'), rc: r('#nxRcpt'), ih: innerHeight }; });
const same = (a, b) => a && b && ['l', 't', 'w', 'h'].every(k => Math.abs(a[k] - b[k]) <= 1);
const dlvState = () => page.evaluate(() => { const k = document.getElementById('nxDlv'), sw = document.getElementById('novaDlvSwitch'); return { dis: k.getAttribute('aria-disabled') === 'true', on: k.classList.contains('on'), swOn: !!sw && sw.classList.contains('on'), op: +getComputedStyle(k).opacity, title: k.title }; });
const toastTxt = () => page.evaluate(() => [...document.querySelectorAll('#toastContainer .toast')].map(t => t.textContent).join('|'));
const sale = async (q = 'بنادول') => { await add(q); await page.waitForTimeout(900); for (let t = 0; t < 4; t++) { const c = page.locator('#nxP_cash'); await c.click(); await page.waitForTimeout(150); await page.keyboard.press('Control+A'); await page.keyboard.type('500', { delay: 20 }); await page.waitForTimeout(350); if (await page.locator('#btnCheckout').getAttribute('aria-disabled') !== 'true') break; } const n0 = await nSales(); await page.locator('#btnCheckout').click({ timeout: 8000 }); await page.waitForFunction(n => window.novaSales.list().length > n, n0, { timeout: 8000 }); await page.waitForTimeout(250); };
const mclick = async sel => { const b = await page.locator(sel).boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); };
const lines = () => page.evaluate(() => window.novaCartLines().length);




const openSearch = async q => { const s0 = page.locator('#mainSearchInput'); await s0.click(); await s0.fill(''); await s0.type(q, { delay: 10 }); await page.waitForSelector('#suggestionsBox .suggestion-item', { state: 'visible' }); await page.waitForTimeout(800); };
const rowInfo = () => page.evaluate(() => { const box = document.getElementById('suggestionsBox'); return { rows: [...box.querySelectorAll('.suggestion-item')].map(it => ({ t: (it.querySelector('.nx-nm') || {}).textContent, nm: it.querySelectorAll('.nx-nm mark').length, other: it.querySelectorAll('mark:not(.nova-hl), .ux-diff').length, clash: it.classList.contains('nx-clash'), warn: [...it.querySelectorAll('.ux-lasa')].filter(e => getComputedStyle(e).display !== 'none').length })), notes: box.querySelectorAll('.nx-clash-note').length, noteTxt: (box.querySelector('.nx-clash-note') || {}).textContent }; });

// ---- attack 1: search
const sh = []; for (const q of ['بانادول 24', '48 حبة', '24', 'فيتامين']) { await openSearch(q); sh.push([q, (await rowInfo()).rows.filter(r => r.nm > 0 && r.other > 0).length]); }
await openSearch('كونكور تجريبي'); const kc = await rowInfo(); await shot('r17-clash');
await openSearch('فيتامين'); const vt = await rowInfo();
await openSearch('صنف حجم'); const sz = await rowInfo(); await openSearch('صنف وزن'); const wt = await rowInfo();
atk(0, 'one shading per row: when the Arabic name is shaded nothing else in the row (English line, hidden parts) is shaded again (queries: بانادول 24 / 48 حبة / 24 / فيتامين)', sh.every(x => x[1] === 0), JSON.stringify(sh));
atk(0, 'same name with another concentration (كونكور 5 / 10): both rows get the amber edge, the warning is written ONCE above the list and no row carries its own warning line', kc.rows.length === 2 && kc.rows.every(r => r.clash && r.warn === 0) && kc.notes === 1, JSON.stringify(kc));
atk(0, 'brand siblings (فيتامين دي 3 / فيتامين سي / E 1000 vs E 400) only mark the real same-name pair; the D3 and C rows stay unmarked and there is still one note', vt.rows.filter(r => /^فيتامين (دي|سي)/.test(r.t)).every(r => !r.clash) && vt.notes === 1 && vt.rows.every(r => r.warn === 0), JSON.stringify(vt.rows.slice(0, 5).map(r => [r.t, r.clash])));
atk(0, 'sizes (مل) and weights (جم) of the same name: no amber edge, no note', sz.notes === 0 && wt.notes === 0 && sz.rows.every(r => !r.clash) && wt.rows.every(r => !r.clash), JSON.stringify({ sz: sz.rows.map(r => r.clash), wt: wt.rows.map(r => r.clash) }));
await page.keyboard.press('Escape'); await page.locator('#mainSearchInput').fill('');

// ---- attack 2: windows and messages
await openSearch('بنادول'); await mclick('#suggestionsBox .suggestion-item.selected .su-btn'); await page.waitForSelector('#novaSupplierBackdrop .modal-card', { timeout: 8000 }); await page.waitForTimeout(1800);
const lum = `const lum = col => { const [r, g, b] = col.match(/[\\d.]+/g).slice(0, 3).map(Number).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }; const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };`;
const SW = await page.evaluate(new Function('return (async () => { ' + lum + ` const c = document.querySelector('#novaSupplierBackdrop .modal-card'), h = c.querySelector('h3'), e = c.querySelector('.sp-err'); const hd = getComputedStyle(c.querySelector('.modal-header')).backgroundColor; return { title: h.textContent.trim(), latin: /[A-Za-z]/.test(h.textContent), tc: cr(getComputedStyle(h).color, hd), err: e ? e.textContent.trim() : '', ec: e ? cr(getComputedStyle(e).color, getComputedStyle(e).backgroundColor) : 0, retry: !!c.querySelector('[data-sp-retry]') }; })()`));
await shot('r17-suppliers');
atk(1, 'suppliers window: the title is the Arabic name + «عند الموردين» (no English text mixed in) and readable', /عند الموردين/.test(SW.title) && !SW.latin && SW.tc >= 4.5, JSON.stringify(SW));
atk(1, 'suppliers window: the failure line is readable (contrast >= 4.5) and has «إعادة المحاولة» that searches again', SW.retry && SW.ec >= 4.5, JSON.stringify(SW));
await mclick('#novaSupplierBackdrop [data-close]'); await page.waitForTimeout(400); await page.locator('#mainSearchInput').fill(''); await page.keyboard.press('Escape');
await add('بنادول'); await mclick('#btnAddLoyalty'); await page.waitForTimeout(500); await page.keyboard.type('0', { delay: 30 }); await page.waitForTimeout(900);
const CL = await page.evaluate(() => { const l = document.getElementById('uxCustPickList'), i = document.getElementById('uxCustPick'), s = document.getElementById('nxSaleBar'); if (!l || !i) return null; const lr = l.getBoundingClientRect(), ir = i.getBoundingClientRect(), sr = s.getBoundingClientRect(); const mid = document.elementFromPoint(lr.left + lr.width / 2, lr.top + Math.min(40, lr.height / 2)); return { bg: getComputedStyle(l).backgroundColor, op: getComputedStyle(l).opacity, top: !!mid && l.contains(mid), inBar: ir.right <= sr.left + 1 && ir.left >= 0, listInBar: lr.right <= sr.left + 1, rows: l.querySelectorAll('.ux-cpick-row').length, ir: [ir.left, ir.right].map(Math.round), lr: [lr.left, lr.right].map(Math.round), sl: Math.round(sr.left) }; });
await shot('r17-custlist');
atk(1, 'customer list: solid white (alpha 1), the topmost layer at its middle, with rows', CL && /^rgb\(255, 255, 255\)$/.test(CL.bg) && CL.op === '1' && CL.top && CL.rows >= 2, JSON.stringify(CL));
atk(1, 'customer field and list stay inside the work area (they never reach the pay column), also on 1920', CL && CL.inBar && CL.listInBar, JSON.stringify(CL));
await page.keyboard.press('Escape'); await page.waitForTimeout(300);
await page.reload(); await readyAny(); await page.waitForTimeout(500);
await add('بنادول'); for (let t = 0; t < 4; t++) { const c = page.locator('#nxP_cash'); await c.click(); await page.waitForTimeout(150); await page.keyboard.press('Control+A'); await page.keyboard.type('500', { delay: 20 }); await page.waitForTimeout(350); if (await page.locator('#btnCheckout').getAttribute('aria-disabled') !== 'true') break; }
const nS = await nSales(); await mclick('#btnCheckout'); await page.waitForFunction(n => window.novaSales.list().length > n, nS, { timeout: 8000 }); await page.waitForTimeout(1200);
const SC = await page.evaluate(() => { const c = document.getElementById('novaSaleDone'), cf = document.getElementById('btnCheckout'), b = document.getElementById('nxSaleBar'); if (!c) return null; const r = c.getBoundingClientRect(), f = cf.getBoundingClientRect(), br = b.getBoundingClientRect(); return { r: [r.left, r.top, r.right, r.bottom].map(Math.round), f: [f.left, f.top, f.right, f.bottom].map(Math.round), barL: Math.round(br.left), gapX: Math.round(br.left - r.right), dy: Math.round(r.bottom - f.bottom) }; });
await shot('r17-success');
atk(1, 'success card is next to «تأكيد البيع»: <= 40px from the pay column, its bottom edge within 24px of the confirm button bottom, never over the pay column', SC && SC.gapX >= 0 && SC.gapX <= 40 && Math.abs(SC.dy) <= 24, JSON.stringify(SC));
await page.mouse.move(W / 2, 200); await page.waitForFunction(() => !document.getElementById('novaSaleDone'), null, { timeout: 9000 }).catch(() => {});

// ---- attack 3: layout + delivery
await page.reload(); await readyAny(); await page.waitForTimeout(500);
await add('بنادول'); await add('فيتامين دي'); await page.waitForTimeout(800); await page.mouse.move(W / 2, 500);
const L3 = await page.evaluate(() => { const card = document.querySelector('#invoiceTableBody').closest('.table-container'), cr = card.getBoundingClientRect(), mw = document.querySelector('.pos-root .main-workspace').getBoundingClientRect(); const rows = [...document.querySelectorAll('#invoiceTableBody tr[data-id]')]; const lefts = rows.map(r => Math.min(...[...r.children].filter(c => c.getBoundingClientRect().width > 0).map(c => c.getBoundingClientRect().left))); const names = rows.map(r => { const g = document.createRange(); g.selectNodeContents(r.querySelector('.item-title, .item-name')); return new Set([...g.getClientRects()].map(x => Math.round(x.top / 4))).size; }); const tile = document.querySelector('#nxSaleBar .totals-breakdown>.grand-total'), tr = tile.getBoundingClientRect(); const inside = [...tile.querySelectorAll('*')].filter(e => e.getBoundingClientRect().height > 0 && e.textContent.trim()).map(e => { const r = e.getBoundingClientRect(); return [e.id || e.className.toString().slice(0, 12), Math.round(r.top - tr.top), Math.round(tr.bottom - r.bottom)]; }); return { strip: Math.round(Math.min(...lefts) - cr.left), mwW: Math.round(mw.width), names, tileH: Math.round(tr.height), inside }; });
await shot('r17-layout');
atk(2, `dead strip left of the rows is <= ${W >= 1700 ? 160 : 170}px and the 1920 work area is <= 1450px drawn; every item name on one line`, L3.strip <= (W >= 1700 ? 160 : 170) && (W < 1700 || L3.mwW <= 1450) && L3.names.every(n => n === 1), JSON.stringify({ strip: L3.strip, mw: L3.mwW, names: L3.names }));
atk(2, `total card: label, number and count sit fully inside it (>= 0px from its top and bottom edge), tile <= ${W >= 1700 ? 128 : 96}px`, L3.inside.every(x => x[1] >= 0 && x[2] >= 0) && L3.tileH <= (W >= 1700 ? 128 : 96), JSON.stringify(L3));
const CUSTB = async () => { await mclick('#btnAddLoyalty'); await page.waitForTimeout(400); await page.keyboard.type('01012345679'); await page.waitForTimeout(500); await page.keyboard.press('Enter'); await page.waitForTimeout(600); await page.locator('#novaQrName').fill('عميل اختبار'); await page.locator('#novaQuickRegForm button[type=submit]').click(); await page.waitForTimeout(1500); };
// delivery: blocked reaction, live states
const dv = () => page.evaluate(() => { const k = document.getElementById('nxDlv'), c = getComputedStyle(k); const sp = k.querySelector('span'); return { bg: c.backgroundColor, bd: c.borderTopColor, bw: c.borderTopWidth, st: c.borderTopStyle, tf: c.transform, after: sp ? getComputedStyle(sp, '::after').content : '', cls: k.className }; });
const bb = await page.locator('#nxDlv').boundingBox(); await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await page.waitForTimeout(250); const dHb = await dv();
await CUSTB(); const bb2 = await page.locator('#nxDlv').boundingBox(); await page.mouse.move(W / 2, 600); await page.waitForTimeout(300); const dIdle = await dv();
await page.mouse.move(bb2.x + bb2.width / 2, bb2.y + bb2.height / 2); await page.waitForTimeout(300); const dHover = await dv();
await page.mouse.down(); await page.waitForTimeout(150); const dPress = await dv(); await page.mouse.up(); await page.waitForTimeout(400); const dOn = await dv(); await shot('r17-dlv-on');
atk(2, 'delivery live: hover changes its look, pressing it moves/darkens it at once (visible reaction)', dHover.bg !== dIdle.bg && dPress.bg !== dHover.bg && dPress.tf !== 'none', JSON.stringify({ dIdle, dHover, dPress }));
atk(2, 'delivery on: clearly green (tinted background + 2px green border) and says «شغّال»; the blocked state (before a customer) is still dashed grey', /شغّال/.test(dOn.after) && /^rgb\(228, 244, 234\)$/.test(dOn.bg) && parseFloat(dOn.bw) > parseFloat(dIdle.bw) && /21, 128, 61/.test(dOn.bd) && dHb.st === 'dashed', JSON.stringify({ dOn, dHb }));

// ---------------- scores
const base = !errors.length; if (!base) console.log('PAGE ERRORS', errors.slice(0, 3));
const pts = A.map(a => (a.length >= 3 && a.every(Boolean) ? 3 : 0)); const total = pts.reduce((a, b) => a + b, 0) + (base ? 1 : 0);
console.log(`\nRUBRIC: attack passed = 3 points (all its asserts hold, at least 3 per attack); baseline = 1; max 10; >= 9 needed.`);
console.log(`الفان بوي (شاشة البيع) at ${W}x${H}: ${total}/10  attacks [${pts.join(',')}] counts [${A.map(a => a.length).join(',')}] baseline ${base ? 1 : 0}`);
const pass = total >= 9 && A.every(a => a.length >= 3);
console.log(pass ? `FANBOY >= 9/10 at ${W}x${H}` : 'BELOW 9 (or an attack has fewer than 3 asserts)');
await browser.close(); process.exit(pass ? 0 : 1);
