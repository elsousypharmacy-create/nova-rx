// FANBOY-R45 (Nova's independent verdict on R42: 8/10, target 9; look, feel and speed of work only): real mouse + real typing at FB_W x FB_H (1366 and 1920), the STOCK screen only.
// 1 no dead column (the side card became one strip, content centred); 2 empty search / empty filters give a card with working buttons; 3 the table follows a saved quantity change at once; 4 «عدّل الكمية» both ways + undo from «حركة الصنف»;
// 5 nothing repeated in the item window; 6 the duplicate badge is there from the start and the search box never moves; 7 the «مراقب» box is a 44px target; 8 a quieter row.
//   python3 -m http.server 8766 &  NOVA_URL=http://nova-rx-fb1218.localhost:8766/ FB_W=1920 FB_H=1080 SHOTS=preview-shots/r43 node tests/ux/fanboy-r43.mjs
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
const BASE = (process.env.NOVA_URL || process.env.NOVA_UX_URL || 'http://127.0.0.1:8765/').replace(/\/?$/, '/');
const snap = JSON.parse(readFileSync(new URL('../../data/emergency-stock.json', import.meta.url), 'utf8'));
snap.items.push({ code: '9900021', namear: 'كونكور تجريبي 5 30 حبة', price: 10, units: 200 }, { code: '9900022', namear: 'كونكور تجريبي 10 30 حبة', price: 20, units: 200 }, { code: '9900011', namear: 'صنف حجم تجريبي 100 مل', price: 10, units: 200 }, { code: '9900012', namear: 'صنف حجم تجريبي 200 مل', price: 20, units: 200 }, { code: '9900013', namear: 'صنف وزن تجريبي 5 جم', price: 10, units: 200 }, { code: '9900014', namear: 'صنف وزن تجريبي 10 جم', price: 20, units: 200 }, { code: '9900015', namear: 'صنف تركيز تجريبي 250 مجم', price: 10, units: 200 }, { code: '9900016', namear: 'صنف تركيز تجريبي 500 مجم', price: 20, units: 200 }, { code: '9900001', namear: 'بانادول اكسترا 24 قرص', price: 54, units: 200 }, { code: '9900002', namear: 'فيتامين سي 1000 فوار', price: 55, units: 200 }, { code: '9900003', namear: 'صنف اختبار تسعة واربعين', price: 49, units: 200 });
snap.items.push({ code: '6223001234567', namear: 'شامبو تجريبي 200 مل', price: 55, units: 50 }, { code: '6223009999990', namear: 'صابون تجريبي', price: 20, units: 50 }, { code: '6223009999991', namear: 'بانادول إكسترا أدفانس 500 مجم 24 قرص فوار للمذاب في الماء بطعم الليمون والعسل — عبوة العائلة الكبيرة', price: 60, units: 50 });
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


await page.getByRole('button', { name: 'افتح الوردية' }).first().click(); await page.waitForTimeout(600);
await page.locator('.nso-amt').fill('500'); await page.locator('#nsoWho').fill('منى'); await page.locator('.nso-actions button[type=submit]').click(); await page.waitForTimeout(700);
await page.waitForTimeout(2500);
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean).map(Number); const run = n => !ONLY.length || ONLY.includes(n);
const A9 = [[], [], [], [], [], [], [], [], []]; const atk = (i, n, c, d = '') => { A9[i].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[item ${i + 1}] ` + n + (d ? '  ' + d : '')); };
const shotN = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r45-${n}-${W}.png` }); };
const sleep = ms => page.waitForTimeout(ms);
const asked = () => page.locator('#novaSaUser').isVisible().catch(() => false);
const goStock = async who => { await page.locator('[data-page="products"]').first().click(); await sleep(900); const a = await asked(); if (a) { if (!who) return 'asked'; await page.locator('#novaSaUser').fill(who); await page.getByRole('button', { name: 'موافقة' }).first().click(); } await sleep(2200); return a ? 'asked' : 'direct'; };
const goSale = async () => { await page.locator('[data-page="sale"]').first().click(); await sleep(700); };
const page$ = () => page.evaluate(() => document.body.dataset.activePage);
const VIS = 'const vis = e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return e.getClientRects().length > 0 && r.width > 1 && r.height > 1 && cs.visibility !== "hidden" && cs.display !== "none" && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };';
const ev = (body, arg) => page.evaluate(new Function('arg', VIS + body), arg);
const R = e => e;
const geo = () => ev('const p = document.querySelector(".nova-prod-panel"), h = document.querySelector("#novaPageView .nova-page-header"), t = document.querySelector("#novaPageView .nova-inv-tools"); const rr = e => { if (!e) return null; const r = e.getBoundingClientRect(); return { t: Math.round(r.top * 10) / 10, l: Math.round(r.left * 10) / 10, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 }; }; return { panel: rr(p), head: rr(h), tools: rr(t), rail: rr(document.querySelector(".inv-rail")), thead: rr(document.querySelector(".nova-prod-panel thead")) };');
const same = (a, b, k = ["t", "l", "w", "h"], tol = 1) => a && b && k.every(x => Math.abs(a[x] - b[x]) <= tol);
const typeQ = async q => { await page.locator('#novaFilter').click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); if (q) await page.keyboard.type(q, { delay: 35 }); await sleep(900); };
const ptop = () => ev('return Math.round(document.querySelector(".nova-prod-panel").getBoundingClientRect().top);');
const htop = () => ev('const h = document.querySelector(".nova-prod-panel thead"); return h ? Math.round(h.getBoundingClientRect().top) : null;');
const rowBal = () => ev('const r = [...document.querySelectorAll("#novaRows tr")].find(t => /بانادول 500 مجم/.test(t.innerText)); const c = r && r.querySelector("td.pc-stock .nova-stock-n"); return c ? c.textContent.trim() : null;');
const openPan = async () => { await page.locator('#novaRows tr', { hasText: 'بانادول 500 مجم' }).first().click(); await sleep(1100); };
const saveQty = async (dir, qty, reason) => { await page.locator('.nova-ic-dialog .nx-q').click(); await sleep(500); if (dir === 'in') { await page.locator('#nova-ic-dir').selectOption('in'); await sleep(200); } if (reason) await page.locator('#nova-ic-reason').selectOption(reason); await page.locator('#nova-ic-qty').fill(String(qty)); await page.locator('#nova-ic-adj-submit').click(); await sleep(1400); };
const winBal = () => ev('const o = document.querySelector("[data-ic-onhand]"); return o ? o.textContent.trim() : null;');
const ensureStock = async () => { if ((await page$()) !== 'products') await goStock('هاني'); };
// ---------- 1 the management menu floats (the table never moves)
if (run(1)) {
await ensureStock(); await typeQ(''); await sleep(400);
const t0 = await htop(), p0 = await ptop();
await page.locator('#nxMgBtn').click(); await sleep(500);
const t1 = await htop(), p1 = await ptop(); await shotN('r1-menu');
const m = await ev(`const l = document.querySelector(".inv-rail .inv-links"), lr = l.getBoundingClientRect(), b = document.getElementById("nxMgBtn").getBoundingClientRect(), th = document.querySelector(".nova-prod-panel thead").getBoundingClientRect();
  const its = [...l.children].filter(e => !e.classList.contains("nx-mg-h") && vis(e)); const rows = {}; its.forEach(e => { const r = e.getBoundingClientRect(), k = Math.round(r.top / 4); (rows[k] = rows[k] || []).push(r); });
  const inL = lr.left + 13, inR = lr.right - 13; const rowInfo = Object.values(rows).map(a => ({ n: a.length, l: Math.round(Math.min(...a.map(x => x.left)) - inL), r: Math.round(inR - Math.max(...a.map(x => x.right))) }));
  const cs = getComputedStyle(document.getElementById("novaInvMg"));
  return { pos: cs.position, n: its.length, rowInfo, gapBelowBtn: Math.round(lr.top - b.bottom), rightAlign: Math.round(lr.right - b.right), overTable: lr.bottom > th.top, panelW: Math.round(lr.width), panelH: Math.round(lr.height), z: cs.zIndex };`);
atk(0, 'opening the menu does not move the table: the header position is the same closed vs open (≤2px) — closed ' + t0 + ' / open ' + t1, Math.abs(t1 - t0) <= 2 && Math.abs(p1 - p0) <= 2, JSON.stringify({ closed: t0, open: t1, panel: [p0, p1] }));
atk(0, 'the menu is a floating popover (position absolute) anchored under its own button (gap ≤14px, edges aligned ±3px) and drawn over the table', m.pos === 'absolute' && m.gapBelowBtn >= 2 && m.gapBelowBtn <= 14 && Math.abs(m.rightAlign) <= 3 && m.overTable, JSON.stringify(m));
atk(0, 'no dead cell: 7–8 buttons fill every row edge to edge (left/right slack ≤2px per row)', m.n >= 7 && m.rowInfo.every(r => Math.abs(r.l) <= 2 && Math.abs(r.r) <= 2), JSON.stringify({ n: m.n, rows: m.rowInfo }));
await page.locator('#novaPageView h1').first().click({ force: true }); await sleep(300);
const c1 = await ev('return { open: document.querySelector(".inv-rail").classList.contains("nx-mg-open"), top: Math.round(document.querySelector(".nova-prod-panel thead").getBoundingClientRect().top) };');
await page.locator('#nxMgBtn').click(); await sleep(300); await page.keyboard.press('Escape'); await sleep(300);
const c2 = await ev('return document.querySelector(".inv-rail").classList.contains("nx-mg-open");');
await page.locator('#nxMgBtn').click(); await sleep(300); await page.locator('#nxMgDup').click(); await sleep(500);
const c3 = await ev('return { open: document.querySelector(".inv-rail").classList.contains("nx-mg-open"), dup: !!document.getElementById("nxDupModal") && !document.getElementById("nxDupModal").hidden };'); await page.keyboard.press('Escape'); await sleep(300);
atk(0, 'it closes by a click outside, by Esc, and by choosing an action; after closing the header is back (≤2px: ' + c1.top + ' vs ' + t0 + ')', !c1.open && !c2 && !c3.open && c3.dup && Math.abs(c1.top - t0) <= 2, JSON.stringify({ outside: c1, esc: c2, action: c3 }));
}
// ---------- 8 the result line has its space reserved
if (run(8)) {
await ensureStock(); await typeQ(''); await sleep(400);
const a0 = await ptop(), h0 = await htop();
await typeQ('بانادول'); const a1 = await ptop(), h1 = await htop(); await shotN('r8-search');
const line = await ev('const r = document.getElementById("nxQRes"); return r && vis(r) ? r.innerText.trim() : null;');
await typeQ('zzzqqq'); const a2 = await ptop();
await typeQ(''); await sleep(400); const a3 = await ptop(), h3 = await htop();
atk(7, 'the table does not move between no search / search with results / search with none / cleared (panel top ≤2px): ' + [a0, a1, a2, a3].join(' · '), [a1, a2, a3].every(v => Math.abs(v - a0) <= 2) && Math.abs(h1 - h0) <= 2 && Math.abs(h3 - h0) <= 2 && /نتيجة البحث/.test(line || ''), JSON.stringify({ panel: [a0, a1, a2, a3], thead: [h0, h1, h3], line }));
}
// ---------- 2 balanced columns, readable dashes
if (run(2)) {
await ensureStock(); await typeQ('بانادول'); await sleep(400);
const t = await ev(`const lum = c => { const m = c.match(/[\\d.]+/g).map(Number); const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(m[0]) + 0.7152 * f(m[1]) + 0.0722 * f(m[2]); };
  const p = document.querySelector(".nova-prod-panel").getBoundingClientRect(), ths = [...document.querySelectorAll(".nova-prod-panel thead th")].map(x => Math.round(x.getBoundingClientRect().width));
  const rows = [...document.querySelectorAll("#novaRows tr")].slice(0, 12); const dash = rows.map(r => r.querySelector("td.pc-pack .nova-muted, td.pc-stock .nova-muted, td.pc-exp .nova-muted")).filter(Boolean);
  const dcs = dash.length ? getComputedStyle(dash[0]) : null; let cr = 0; if (dcs) { const a = lum(dcs.color), b = lum("rgb(255,255,255)"); cr = Math.round(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)) * 10) / 10; }
  const emptyCells = rows.filter(r => ["td.pc-pack", "td.pc-stock", "td.pc-exp"].some(s => { const c = r.querySelector(s); return !c || !c.textContent.replace(/\\s+/g, ""); })).length;
  const gaps = rows.map(r => { const n = r.querySelector(".nova-product-full-name"), b = r.querySelector("td.pc-bar"); if (!n || !b) return null; const g1 = document.createRange(); g1.selectNodeContents(n); const g2 = document.createRange(); g2.selectNodeContents(b); return Math.round(g1.getBoundingClientRect().left - g2.getBoundingClientRect().right); }).filter(x => x !== null);
  return { pw: Math.round(p.width), ml: Math.round(p.left), mr: Math.round(innerWidth - p.right), ths, dashN: dash.length, cr, op: dcs ? dcs.opacity : null, emptyCells, maxGap: Math.max(...gaps), fs: dcs ? dcs.fontSize : null };`);
await shotN('r2-table');
atk(1, 'the name column is clearly wider: ≥40% of the table while the three value columns are mostly unknown (each ≤ 150px)', t.ths[0] >= 0.4 * t.pw && t.ths.slice(3).every(x => x <= 150), JSON.stringify({ table: t.pw, cols: t.ths }));
atk(1, 'every value cell reads something: no empty cells, and the «—» is readable (contrast ≥4.5, full opacity)', t.emptyCells === 0 && t.dashN >= 6 && t.cr >= 4.5 && t.op === '1', JSON.stringify({ dashes: t.dashN, contrast: t.cr, opacity: t.op, emptyCells: t.emptyCells, size: t.fs }));
atk(1, 'the content stays centred at ≤1480 (margins equal ±6px)', t.pw <= 1482 && Math.abs(t.ml - t.mr) <= 6, JSON.stringify({ w: t.pw, l: t.ml, r: t.mr }));
await typeQ('العائلة'); await sleep(500);
const l = await ev(`const r = [...document.querySelectorAll("#novaRows tr")].find(x => /العائلة/.test(x.innerText)); if (!r) return null; const n = r.querySelector(".nova-product-full-name"), cs = getComputedStyle(n), c = r.querySelector("td.pc-name"); return { h: Math.round(n.getBoundingClientRect().height), lh: Math.round(parseFloat(cs.lineHeight) || 23), trunc: cs.textOverflow === "ellipsis" && n.scrollWidth > n.clientWidth + 1, over: n.scrollWidth > c.clientWidth + 1, full: n.textContent.length };`);
atk(1, 'the longest name is never cut (full text, no ellipsis, wraps)', !!l && !l.trunc && !l.over && l.full > 80 && l.h <= l.lh * 3.4, JSON.stringify({ l, gapMax: t.maxGap }));
await typeQ('');
}
// ---------- 9 the English line
if (run(9)) {
await ensureStock(); await typeQ('بانادول'); await sleep(400);
const x = await ev(`const lum = c => { const m = c.match(/[\\d.]+/g).map(Number); const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(m[0]) + 0.7152 * f(m[1]) + 0.0722 * f(m[2]); };
  const en = [...document.querySelectorAll("#novaRows .nova-product-en-name")].filter(e => e.textContent.trim()), e0 = en[0], ar = e0.closest("td").querySelector(".nova-product-full-name"), cs = getComputedStyle(e0), a = lum(cs.color), b = lum("rgb(255,255,255)");
  return { n: en.length, size: parseFloat(cs.fontSize), op: cs.opacity, cr: Math.round(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)) * 10) / 10, arSize: parseFloat(getComputedStyle(ar).fontSize), arW: getComputedStyle(ar).fontWeight, enW: cs.fontWeight };`);
await shotN('r9-english');
atk(8, 'the English line is 13px, full opacity, contrast ≥4.5, and still clearly below the Arabic name (Arabic ≥ English+2px)', x.n >= 5 && x.size >= 13 && x.op === '1' && x.cr >= 4.5 && x.arSize >= x.size + 2, JSON.stringify(x));
await typeQ('');
}
// ---------- 3 the undo exists in exactly two places
if (run(3)) {
await ensureStock(); await typeQ('بانادول 500');
if ((await rowBal()) !== '40') { await openPan(); await saveQty('in', 1, null); await page.locator('.nova-ic-dialog .nova-ic-close').click(); await sleep(400); }
await openPan(); await saveQty('out', 1, null);
await page.locator('.nova-ic-dialog details.nx-led > summary').click(); await sleep(350);
const u = await ev('const q = s => [...document.querySelectorAll(".nova-ic-dialog " + s)].filter(vis).length; return { win: q(".nx-undo2"), toast: q(".nx-bn-undo"), ledger: q(".nx-led .nx-undo"), anyText: [...document.querySelectorAll(".nova-ic-dialog button")].filter(vis).filter(b => /تراجع/.test(b.textContent)).length };');
await shotN('r3-two-undos');
atk(2, 'after a change only two «تراجع» are visible (beside «عدّل الكمية» + in the toast) — even with «حركة الصنف» open; none inside the movement book', u.win === 1 && u.toast === 1 && u.ledger === 0 && u.anyText === 2, JSON.stringify(u));
await page.locator('.nova-ic-dialog .nx-undo2').click(); await sleep(1500); const w1 = await winBal();
await saveQty('out', 1, null); await page.locator('.nova-ic-dialog .nx-bn-undo').click(); await sleep(1500); const w2 = await winBal();
atk(2, 'both work with one press (40 → 39 → 40 twice)', w1 === '40' && w2 === '40', JSON.stringify([w1, w2]));
await page.locator('.nova-ic-dialog .nova-ic-close').click(); await sleep(400); await typeQ('');
}
// ---------- 5 «حركة الصنف» keeps its state; the last line stays above the footer
if (run(5)) {
await ensureStock(); await typeQ('بانادول 500');
if ((await rowBal()) !== '40') { await openPan(); await saveQty('in', 1, null); await page.locator('.nova-ic-dialog .nova-ic-close').click(); await sleep(400); }
await openPan(); await page.locator('.nova-ic-dialog details.nx-led > summary').click(); await sleep(400);
await page.locator('.nova-ic-dialog .nx-q').click(); await sleep(600);
const f1 = await ev('const d = document.querySelector(".nova-ic-dialog details.nx-led"); return { exists: !!d, open: !!d && d.open, form: !!document.getElementById("nova-ic-adj-sec") };');
await page.locator('#nova-ic-qty').fill('1'); await page.locator('#nova-ic-adj-submit').click(); await sleep(1500);
const tailVis = () => ev('const d = document.querySelector(".nova-ic-dialog details.nx-led"), f = document.querySelector(".nova-ic-dialog .nova-ic-foot"); if (!d || !d.open) return { open: false }; const t = d.lastElementChild.getBoundingClientRect(), fr = f.getBoundingClientRect(), dr = document.querySelector(".nova-ic-dialog").getBoundingClientRect(); return { open: true, tailBottom: Math.round(t.bottom), footTop: Math.round(fr.top), ok: t.bottom <= fr.top - 2 && t.top >= dr.top, txt: d.lastElementChild.innerText.replace(/\\s+/g, " ").slice(0, 40) };');
const f2 = await tailVis(); await shotN('r5-after-save');
await page.locator('.nova-ic-dialog .nx-undo2').click(); await sleep(1600);
const f3 = await tailVis(); await shotN('r5-after-undo');
atk(4, 'with «حركة الصنف» open, opening «عدّل الكمية» keeps it open (and after saving too)', f1.exists && f1.open && f1.form && f2.open, JSON.stringify({ f1, f2: f2.open }));
atk(4, 'after saving and after undoing, the last line of the movement book («الرصيد حسب الحركة») is fully visible above the footer', f2.ok && f3.open && f3.ok, JSON.stringify({ f2, f3 }));
await page.locator('.nova-ic-dialog .nova-ic-close').click(); await sleep(400); await typeQ('');
}
// ---------- 4 the duplicates dialog opens items
if (run(4)) {
await ensureStock(); await typeQ(''); await sleep(300);
await page.locator('#nxDupBadge').click(); await sleep(500);
const m = await ev(`const mo = document.getElementById("nxDupModal"); const rows = [...mo.querySelectorAll(".nx-di")], bs = [...mo.querySelectorAll(".nx-do")].map(b => Math.round(b.getBoundingClientRect().height)), x = mo.querySelector(".nx-dx"); return { shown: vis(mo), groups: mo.querySelectorAll(".nx-dg").length, rows: rows.length, btnH: bs, names: rows.map(r => r.querySelector("b").textContent.trim().slice(0, 30)), back: x ? [x.textContent.trim(), Math.round(x.getBoundingClientRect().height)] : null };`);
await shotN('r4-dup');
atk(3, 'every item in the dialog is a row with its name and a ≥44px «افتح الصنف» button, plus a clear «رجوع» button', m.shown && m.groups >= 1 && m.rows >= 2 && m.btnH.length === m.rows && m.btnH.every(h => h >= 44) && m.back && m.back[1] >= 44, JSON.stringify(m));
await page.locator('#nxDupModal .nx-do').first().click(); await sleep(1200);
const o = await ev('const d = document.querySelector(".nova-ic-dialog"); const mo = document.getElementById("nxDupModal"); return { dlg: !!d && vis(d), title: d ? d.querySelector(".nova-ic-title, h2, h3").textContent.trim().slice(0, 40) : null, modalGone: !mo || mo.hidden };');
atk(3, 'badge → «افتح الصنف» = 2 presses and the item window is open (the dialog closed itself)', o.dlg && o.modalGone, JSON.stringify({ m: m.names, o }));
await page.keyboard.press('Escape'); await sleep(500);
if (await page.locator('.nova-ic-dialog').count()) { await page.locator('.nova-ic-dialog .nova-ic-close').click(); await sleep(400); }
}
// ---------- 6 focus returns to the search box
if (run(6)) {
await ensureStock(); await typeQ('');
const tryClose = async (how) => {
  await page.locator('#novaRows tr').nth(3).click(); await sleep(1000);
  if (how === 'x') await page.locator('.nova-ic-dialog .nova-ic-close').click();
  else if (how === 'esc') await page.keyboard.press('Escape');
  else await page.mouse.click(8, 8);
  await sleep(900);
  const open = await page.locator('.nova-ic-dialog').count();
  await page.keyboard.type('abc', { delay: 30 }); await sleep(300);
  const v = await ev('return { val: document.getElementById("novaFilter").value, focus: document.activeElement && document.activeElement.id };');
  await page.locator('#novaFilter').fill(''); await sleep(400);
  return { how, open, ...v };
};
const rs = []; for (const h of ['x', 'esc', 'outside']) rs.push(await tryClose(h));
atk(5, 'closing the item window by ✕, Esc or a click outside puts the cursor in the search box: typing at once lands there', rs.every(r => r.open === 0 && r.val === 'abc' && r.focus === 'novaFilter'), JSON.stringify(rs));
await typeQ('');
}
// ---------- 7 targets
if (run(7)) {
await ensureStock(); await typeQ('بانادول'); await sleep(300);
const t = await ev(`const r = e => { const b = e.getBoundingClientRect(); return [Math.round(b.width), Math.round(b.height)]; }; const x = document.getElementById("novaFilterClear"), cs = getComputedStyle(x), lock = document.getElementById("nxApLock");
  const hit = (e) => { const b = e.getBoundingClientRect(); const pts = [[b.left + 9, b.top + 9], [b.right - 9, b.bottom - 9], [b.left + b.width / 2, b.top + b.height / 2]]; return pts.every(([px, py]) => { const h = document.elementFromPoint(px, py); return h === e || e.contains(h); }); };
  const sw = [...document.querySelectorAll(".nova-sort-btn")]; const ico = document.querySelector(".nova-sort-ico").getBoundingClientRect();
  const sweep = [...document.querySelectorAll("#novaPageView button, #novaPageView a[href], #novaPageView input, #novaPageView summary, #novaPageView select")].filter(vis).filter(e => !e.closest("#novaRows") && !e.closest(".nova-more-wrap")).map(e => { const b = e.getBoundingClientRect(); return { id: (e.id || e.className || e.tagName).toString().slice(0, 28), w: Math.round(b.width), h: Math.round(b.height) }; }).filter(o => o.w < 44 || o.h < 44);
  return { x: r(x), xBg: cs.backgroundImage.slice(0, 24), xBgSize: cs.backgroundSize, xFont: cs.fontSize, xHit: hit(x), lock: r(lock), lockHit: hit(lock), sorts: sw.map(r), sortHit: sw.every(hit), icon: [Math.round(ico.width), Math.round(ico.height)], small: sweep };`);
await shotN('r7-targets');
atk(6, '× (clear search): a ≥44×44 target with a drawn 26px glyph (not a 12px pale text)', t.x[0] >= 44 && t.x[1] >= 44 && /svg/.test(t.xBg) && /26px/.test(t.xBgSize) && t.xFont === '0px' && t.xHit, JSON.stringify({ size: t.x, bg: t.xBgSize }));
atk(6, '«قفل» is ≥44px tall (and wide) and the three sort headers are ≥44×44 with a 16px arrow', t.lock[1] >= 44 && t.lock[0] >= 44 && t.lockHit && t.sorts.length >= 3 && t.sorts.every(s => s[0] >= 44 && s[1] >= 44) && t.sortHit && t.icon[0] >= 16, JSON.stringify({ lock: t.lock, sorts: t.sorts, icon: t.icon }));
atk(6, 'a sweep of every clickable control on the stock screen (outside the rows) finds none under 44px in either direction', t.small.length === 0, JSON.stringify(t.small));
await typeQ('');
}
const pts = A9.map(a => a.length > 0 && a.every(Boolean)); const passed = pts.filter(Boolean).length;
const base = errors.length === 0; if (!base) console.log('PAGE ERRORS: ' + errors.slice(0, 5).join(' | '));
console.log('RUBRIC (own, not independent): an item passes only when ALL its asserts hold; 9 items + a clean console.');
console.log(`الفان بوي R45 (شاشة المخزون) at ${W}x${H}: items ${passed}/9 [${pts.map(Number).join(',')}] counts [${A9.map(a => a.length).join(',')}] console ${base ? 'clean' : 'ERRORS'}`);
await browser.close(); if ((!ONLY.length && passed < 9) || !base) { console.log('FANBOY R45 FAILED'); process.exit(1); } console.log(`FANBOY R45 all items pass at ${W}x${H}`);
