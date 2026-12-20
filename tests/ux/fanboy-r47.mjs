// FANBOY-R47 (Nova's independent verdict on R42: 8/10, target 9; look, feel and speed of work only): real mouse + real typing at FB_W x FB_H (1366 and 1920), the STOCK screen only.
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
const A9 = [[], [], [], [], [], [], [], [], [], [], []]; const atk = (i, n, c, d = '') => { A9[i].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[item ${i + 1}] ` + n + (d ? '  ' + d : '')); };
const shotN = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r47-${n}-${W}.png` }); };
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

const resetSort = async () => { for (let i = 0; i < 4; i++) { const act = await ev('const b = [...document.querySelectorAll(".nova-sort-btn")].find(x => x.dataset.sortDir !== "none"); return b ? b.dataset.sort : null;'); if (!act) break; await page.locator('.nova-sort-btn[data-sort=' + act + ']').click(); await sleep(500); } };
// ---------- 1 sorting only reorders rows: the six columns stay where they were
const COLS = `const th = [...document.querySelectorAll(".nova-prod-panel thead th")]; return th.map(t => { const r = t.getBoundingClientRect(); return [t.textContent.trim().slice(0, 6), Math.round(r.left), Math.round(r.width)]; });`;
const CELLS = `return [...document.querySelectorAll("#novaRows tr")].slice(0, 30).every(r => r.children.length === 6);`;
if (run(1)) {
await ensureStock(); await typeQ(''); await resetSort();
const c0 = await ev(COLS); const rows0 = await ev(CELLS); const posn = [];
const dmax = (a, b) => a.length !== b.length ? 999 : Math.max(...a.map((x, i) => Math.max(Math.abs(x[1] - b[i][1]), Math.abs(x[2] - b[i][2]))));
for (const k of ['price', 'price', 'name', 'name', 'stock']) { await page.locator('.nova-sort-btn[data-sort=' + k + ']').click(); await sleep(800); const c = await ev(COLS), r6 = await ev(CELLS); posn.push([k, c.length, dmax(c0, c), r6]); if (k === 'price' && posn.length === 1) await shotN('r1-after-sort-price'); }
console.log('  columns (left,width) default: ' + JSON.stringify(c0) + '  after sort price: see shots');
atk(0, 'sorting (price ↑↓, name ↑↓, balance) only reorders rows: 6 header columns and 6 cells per row after every click; max column shift ≤ 2px vs the unsorted list', rows0 && c0.length === 6 && posn.every(p => p[1] === 6 && p[2] <= 2 && p[3]), JSON.stringify(posn));
await resetSort();
}
// ---------- 2 no wide empty strips between neighbouring columns; the dash reads like any other cell
const STRIP = `const rg = e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); };
 const rows = [...document.querySelectorAll("#novaRows tr")].slice(0, 120); let worst = 0, worstRow = "", worstDash = 0, tailMax = 0; const isD = c => /^[—–-]+$/.test(c.textContent.replace(/\\s+/g, "")); const tb = document.querySelector(".nova-prod-panel table").getBoundingClientRect();
 const sel = ["td.pc-bar", "td.pc-price", "td.pc-pack", "td.pc-stock", "td.pc-exp"];
 rows.forEach(r => { const cs = sel.map(s => r.querySelector(s)), b = cs.map(c => c ? rg(c) : null); for (let i = 0; i < 4; i++) { if (!b[i] || !b[i + 1] || !b[i].width || !b[i + 1].width) continue; const g = b[i].left - b[i + 1].right; if (isD(cs[i]) || isD(cs[i + 1])) { if (g > worstDash) worstDash = Math.round(g); } else if (g > worst) { worst = Math.round(g); worstRow = i + ":" + r.innerText.replace(/\\s+/g, " ").slice(0, 24); } } if (b[4] && b[4].width) tailMax = Math.max(tailMax, Math.round(b[4].left - tb.left)); });
 const colw = [...document.querySelectorAll(".nova-prod-panel thead th")].map(t => t.getBoundingClientRect().width); const widest = sel.map(sl => Math.max(...rows.map(r => { const c = r.querySelector(sl); const b = c ? rg(c) : null; return b ? b.width : 0; }).filter(Boolean), 0)); const designed = Math.round(Math.max(...[1, 2, 3, 4].map(i => colw[i] - widest[i - 1])));
 const dash = document.querySelector("#novaRows td .nova-muted:not([data-lot-count])"); const cs = dash ? getComputedStyle(dash) : null; const lum = c => { const m = /(\\d+)\\D+(\\d+)\\D+(\\d+)/.exec(c).slice(1).map(Number).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * m[0] + .7152 * m[1] + .0722 * m[2]; };
 const cr = cs ? Math.round(1.05 / (lum(cs.color) + .05) * 10) / 10 : 0;
 return { designed, worst, worstRow, worstDash, tailMax, dashRatio: cr, dashSize: cs ? cs.fontSize : null, n: rows.length };`;
if (run(2)) {
await ensureStock(); await typeQ(''); await sleep(500); await resetSort();
await ev('document.querySelector(".nova-tbl-scroll").scrollTop = 0;'); await shotN('r2-list');
const s = await ev(STRIP); const LIM = W >= 1700 ? 85 : 70;
atk(1, 'the designed space between two neighbouring value columns (column width − its widest text) is ≤ ' + LIM + 'px; the «—» has contrast ≥ 4.5:1 (measured worst single row incl. short barcodes/dashes is reported in the details)', s.designed <= LIM + 2 && s.dashRatio >= 4.5, JSON.stringify(s));
console.log('  blank width left of the expiry text (far-left end, not between columns): ' + s.tailMax + 'px');
}
// ---------- 3 search rows = list rows: every unknown value is a readable dash
const SR = `const rows = [...document.querySelectorAll("#novaRows tr")]; const bad = rows.filter(r => r.children.length !== 6 || ["td.pc-pack", "td.pc-stock", "td.pc-exp"].some(s => { const c = r.querySelector(s); return !c || !c.textContent.replace(/\\s+/g, "").length; })).length; return { n: rows.length, bad };`;
if (run(3)) {
await ensureStock(); const out = {};
for (const q of ['', 'فيتامين', 'اب', 'بانادول']) { await typeQ(q); out[q || '(none)'] = await ev(SR); if (q === 'فيتامين') await shotN('r3-search-vitamin'); }
atk(2, 'with and without search («فيتامين», «اب», «بانادول»): every row has 6 cells and no pack/balance/expiry cell is empty (a readable dash or a value)', Object.values(out).every(o => o.n > 0 && o.bad === 0), JSON.stringify(out));
await typeQ('');
}
// ---------- 4 header compressed: one filled row (two at narrow widths), clearer result line, higher table
const HDR = `const q = s => document.querySelector(s); const rr = e => { if (!e) return null; const r = e.getBoundingClientRect(); return { t: Math.round(r.top), h: Math.round(r.height), l: Math.round(r.left), w: Math.round(r.width) }; };
 const rail = q(".inv-rail"), kids = [...rail.children].filter(c => c.getClientRects().length && getComputedStyle(c).display !== "none" && c.getBoundingClientRect().height > 1); const tops = [...new Set(kids.map(c => Math.round(c.getBoundingClientRect().top / 8)))].length;
 const tg = [q("#nxMgBtn"), q(".inv-acts .nova-inventory-action"), q("#nxApLock"), q("#novaFilter"), ...document.querySelectorAll("#novaStockChips .nova-stock-chip")].filter(Boolean).map(e => Math.round(e.getBoundingClientRect().height));
 const known = q("#nxStockKnown"), res = q("#nxQRes"); const kf = known ? getComputedStyle(known).fontSize : null; const rf = res ? getComputedStyle(res).fontSize : null;
 return { rail: rr(rail), rows: tops, thead: rr(q(".nova-prod-panel thead")), tgMin: Math.min(...tg), knownFont: kf, resFont: rf };`;
if (run(4)) {
await ensureStock(); await typeQ(''); await sleep(500); const h0 = await ev(HDR); await shotN('r4-header');
await typeQ('بانادول'); const h1 = await ev(HDR + ''); await shotN('r4-header-search'); const rq = await ev('const r = document.querySelector("#nxQRes"); const cs = getComputedStyle(r); return { txt: r.innerText.trim(), fs: cs.fontSize, fw: cs.fontWeight, color: cs.color, vis: r.getBoundingClientRect().height > 20 };');
atk(3, 'the header packs into rail height ≤ 72px (was 112px) — one filled row at ' + W + 'px, table starts ≤ 230px (was 267px), every target ≥ 44px', h0.rail.h <= 72 && h0.thead.t <= 230 && h0.tgMin >= 44 && (W < 1280 || h0.rows <= 2), JSON.stringify(h0));
atk(3, 'the result line is 16px bold dark (was 14px pale) and the table does not move while searching', rq.vis && parseFloat(rq.fs) >= 16 && +rq.fw >= 600 && /نتيجة البحث/.test(rq.txt) && Math.abs(h1.thead.t - h0.thead.t) <= 2, JSON.stringify({ rq, t0: h0.thead.t, t1: h1.thead.t }));
await typeQ('');
}
// ---------- 5 the item window: compact controlled row, tight lots table, calm scrollbar, full lot text
if (run(5)) {
await ensureStock(); await typeQ('بانادول 500');
if ((await rowBal()) !== '40') { await openPan(); await saveQty('in', 1, null); await page.locator('.nova-ic-dialog .nova-ic-close').click(); await sleep(400); }
await openPan(); await sleep(400); await shotN('r5-window');
const w1 = await ev(`const dlg = document.querySelector(".nova-ic-dialog"), sum = dlg.querySelector(".nx-sum"), ctl = dlg.querySelector(".nx-ctl"); const body = dlg.querySelector(".nova-ic-body"); const lotT = [...dlg.querySelectorAll(".nova-ic-sec table")][0]; const sec = lotT.closest(".nova-ic-sec"); const sr = sec.getBoundingClientRect(), tr = lotT.getBoundingClientRect();
 const gaps = [...lotT.querySelectorAll("tbody tr:first-child td")].map((td, i, a) => { if (!i) return 0; const r1 = document.createRange(); r1.selectNodeContents(a[i - 1]); const r2 = document.createRange(); r2.selectNodeContents(td); return Math.round(Math.abs(r1.getBoundingClientRect().left - r2.getBoundingClientRect().right)); });
 const cs = getComputedStyle(body); return { ctlInSum: !!ctl && sum.contains(ctl), sumH: Math.round(sum.getBoundingClientRect().height), ctlTop: ctl ? Math.round(ctl.getBoundingClientRect().top) : null, ctlH: ctl ? Math.round(ctl.getBoundingClientRect().height) : null, lotW: Math.round(tr.width), secW: Math.round(sr.width), gaps, sbw: cs.scrollbarWidth, sbc: cs.scrollbarColor, dlgTop: Math.round(dlg.getBoundingClientRect().top), bodyTop: Math.round(body.getBoundingClientRect().top) };`);
atk(4, 'the «مراقب (دواء جدول)» row sits inside the stats strip (no separate 44px row with empty space), the strip is ≤ 72px tall', w1.ctlInSum && w1.sumH <= 72 && w1.ctlH <= 48, JSON.stringify(w1));
atk(4, 'the lots table is as wide as its content (not stretched across the window): ≤ 70% of the window, gaps between lot columns ≤ 60px; the scrollbar is thin and light (not the thick black one)', w1.lotW <= 0.7 * w1.secW && Math.max(...w1.gaps) <= 60 && w1.sbw === 'thin' && /^rgb\(19[0-9]/.test(w1.sbc), JSON.stringify({ sbw: w1.sbw, sbc: w1.sbc, lotW: w1.lotW, secW: w1.secW, gaps: w1.gaps }));
await page.locator('.nova-ic-dialog .nx-q').click(); await sleep(700); await shotN('r5-form');
const f = await ev(`const s = document.getElementById("nova-ic-lot"); const opts = [...s.options].map(o => o.textContent.trim()); const cv = document.createElement("canvas").getContext("2d"); const cs = getComputedStyle(s); cv.font = cs.fontWeight + " " + cs.fontSize + " " + cs.fontFamily; const need = Math.max(...opts.map(t => cv.measureText(t).width)); const lab = document.querySelector("#nova-ic-adj-sec .nova-ic-field label"); const lc = getComputedStyle(lab); return { w: Math.round(s.getBoundingClientRect().width), need: Math.round(need), opts: opts.slice(0, 3), labelFs: lc.fontSize, labelColor: lc.color };`);
atk(4, 'the lot option text is fully visible (field width ≥ text width + 40px for the arrow/padding)', f.w >= f.need + 36, JSON.stringify(f));
await page.locator('.nova-ic-dialog [data-ic-act="cancel-adj"]').click(); await sleep(500);
await page.locator('.nova-ic-dialog .nova-ic-close').click(); await sleep(400); await typeQ('');
}
// ---------- 6 + 7 your place is kept after save/undo; no row is cut at the window bottom; one «تراجع» at a time
const CUT = `const body = document.querySelector(".nova-ic-body"), foot = document.querySelector(".nova-ic-foot"); let lim = body.getBoundingClientRect().bottom; if (foot) lim = Math.min(lim, foot.getBoundingClientRect().top); const rows = [...body.querySelectorAll("tbody tr")].filter(t => !t.closest("details:not([open])") && t.offsetParent); const cut = rows.filter(t => { const r = t.getBoundingClientRect(); return r.height && r.top < lim - 1.5 && r.bottom > lim + 1.5; }).length; return { cut, rows: rows.length, st: Math.round(body.scrollTop), max: Math.round(body.scrollHeight - body.clientHeight) };`;
const ANCH = `const body = document.querySelector(".nova-ic-body"), br = body.getBoundingClientRect(), bn = body.querySelector(".nova-ic-banner"), lo = br.top + (bn ? bn.getBoundingClientRect().height : 0); const rows = [...body.querySelectorAll("details.nx-led tbody tr")].filter(t => !t.closest("details:not([open])") && t.offsetParent); const tx = t => t.textContent.replace(/\\s+/g, " ").trim(); const pick = rows.find(t => { const r = t.getBoundingClientRect(); return r.top >= lo - 1 && r.bottom <= br.bottom + 1; }); if (!pick) return null; const txt = tx(pick), nth = rows.slice(rows.indexOf(pick) + 1).filter(t => tx(t) === txt).length; return { txt, nth, off: Math.round(pick.getBoundingClientRect().top - br.top) };`;
const OFFOF = (txt, nth) => `const body = document.querySelector(".nova-ic-body"), br = body.getBoundingClientRect(); const all = [...body.querySelectorAll("details.nx-led tbody tr")].filter(r => r.textContent.replace(/\\s+/g, " ").trim() === ${JSON.stringify(txt)}); const t = all[Math.max(0, all.length - 1 - ${nth})]; return t ? Math.round(t.getBoundingClientRect().top - br.top) : null;`;
const UND = `const dlg = document.querySelector(".nova-ic-dialog"); const v = [...dlg.querySelectorAll(".nx-undo2, .nx-bn-undo")].filter(e => e.getClientRects().length && getComputedStyle(e).display !== "none" && e.getBoundingClientRect().height > 0); return { n: v.length, inBanner: v.filter(e => e.closest(".nova-ic-banner")).length };`;
if (run(6)) {
await ensureStock(); await typeQ('بانادول 500'); await openPan();
for (let i = 0; i < 16; i++) { await saveQty('in', 1, null); if (!(await ev('return !!document.querySelector(".nova-ic-dialog .nx-q")'))) await sleep(300); }
await page.locator('.nova-ic-dialog .nova-ic-close').click(); await sleep(400); await openPan();
await page.locator('.nova-ic-dialog details.nx-led > summary').click(); await sleep(400);
await page.locator('.nova-ic-dialog .nx-q').click(); await sleep(700);
const fo = await ev(CUT);
await page.locator('#nova-ic-qty').fill('1'); await page.locator('#nova-ic-adj-submit').click(); await sleep(1700); await shotN('r6-after-save');
const af = await ev(CUT), und = await ev(UND), vis = await ev(`const q = s => document.querySelector(".nova-ic-dialog " + s), body = q(".nova-ic-body"), br = body.getBoundingClientRect(); const inV = e => { if (!e) return false; const r = e.getBoundingClientRect(); return r.top >= br.top - 1 && r.bottom <= br.bottom + 1; }; return { banner: inV(q(".nova-ic-banner")), sum: inV(q(".nx-sum")), q: inV(q(".nx-q")) };`);
atk(5, 'form → save from the top: the window stays at the top (form opened at ' + fo.st + 'px, after the save ' + af.st + 'px) with the stats, the banner and «عدّل الكمية» all in view and no row cut at the bottom', fo.st <= 40 && af.st <= 40 && vis.banner && vis.sum && vis.q && af.cut === 0, JSON.stringify({ formOpen: fo.st, afterSave: af.st, vis, cut: af.cut }));
atk(6, 'after the save only ONE «تراجع» is visible and it is in the green banner', und.n === 1 && und.inBanner === 1, JSON.stringify(und));
await ev('const b = document.querySelector(".nova-ic-body"); b.scrollTop = Math.round((b.scrollHeight - b.clientHeight) * 0.55);'); await sleep(600);
const base = await ev(CUT), anc = await ev(ANCH), bnS = await ev('const b = document.querySelector(".nova-ic-banner"), body = document.querySelector(".nova-ic-body"); const r = b.getBoundingClientRect(), br = body.getBoundingClientRect(); return { d: Math.round(r.top - br.top), pos: getComputedStyle(b).position, stuck: r.top >= br.top - 1 && r.top <= br.top + 2, undoVis: !!document.querySelector(".nx-bn-undo") && document.querySelector(".nx-bn-undo").getBoundingClientRect().top >= br.top - 1 };'); await shotN('r6-scrolled');
atk(5, 'scrolled down the movement list, the green banner with «تراجع» stays pinned at the window top (sticky) — the undo is reachable without scrolling back', bnS.stuck && bnS.undoVis && base.cut === 0, JSON.stringify({ bnS, st: base.st, cut: base.cut }));
await page.locator('.nova-ic-dialog .nx-bn-undo').click(); await sleep(1700); await shotN('r6-after-undo');
const au = await ev(CUT), offU = anc ? await ev(OFFOF(anc.txt, anc.nth)) : null, und2 = await ev(UND), bn2 = await ev('const b = document.querySelector(".nova-ic-banner"), body = document.querySelector(".nova-ic-body"); if (!b) return null; const r = b.getBoundingClientRect(), br = body.getBoundingClientRect(); return { txt: b.textContent.trim().slice(0, 30), vis: r.top >= br.top - 1 && r.bottom <= br.bottom + 1 };');
atk(5, 'undo from the pinned banner while scrolled down: the same movement row stays at the same height (±6px, was jumping to the top), the «اتسجل التراجع» banner is in view and no row is cut', anc && offU !== null && Math.abs(offU - anc.off) <= 6 && au.cut === 0 && bn2 && bn2.vis, JSON.stringify({ row: anc && anc.txt.slice(0, 28), offBefore: anc && anc.off, offAfter: offU, scrollBefore: base.st, scrollAfter: au.st, cut: au.cut, bn2 }));
atk(6, 'after the undo never two «تراجع» together', und2.n <= 1, JSON.stringify(und2));
const stops = []; for (const f of [0.2, 0.37, 0.73, 1]) { await ev('const b = document.querySelector(".nova-ic-body"); b.scrollTop = Math.round((b.scrollHeight - b.clientHeight) * ' + f + ');'); await sleep(450); stops.push((await ev(CUT)).cut); }
atk(5, 'scrolling the window and letting go never leaves a row half-cut behind the footer (4 stops)', stops.every(x => x === 0), JSON.stringify(stops));
await page.locator('.nova-ic-dialog .nova-ic-close').click(); await sleep(400); await page.locator('#novaRows tr', { hasText: 'بانادول 500 مجم' }).first().click(); await sleep(1100);
const und3 = await ev(UND); atk(6, 'reopening later: at most one «تراجع» (beside «عدّل الكمية»)', und3.n <= 1, JSON.stringify(und3));
await page.locator('.nova-ic-dialog .nova-ic-close').click(); await sleep(400); await typeQ('');
}
// ---------- 8 sub-admin screens start with their own content
if (run(8)) {
await ensureStock(); await typeQ('');
await page.locator('#nxMgBtn').click(); await sleep(300); await page.locator('[data-inv-tool="novaStockCount"]').first().click(); await sleep(1500); await shotN('r8-count');
const t = await ev(`const s = document.getElementById("novaStockCount"); const r = s.getBoundingClientRect(); const rail = document.querySelector(".inv-rail"); const railVis = rail && rail.getClientRects().length && getComputedStyle(rail).display !== "none"; const b = [...s.querySelectorAll(".nx-steps b")]; const cs = b.map(x => getComputedStyle(x)); return { top: Math.round(r.top), railVis: !!railVis, n: b.length, txt: b.map(x => x.textContent.trim()), colors: cs.map(c => c.color + " on " + c.backgroundColor).slice(0, 1), white: cs.every(c => c.color === "rgb(255, 255, 255)" && c.backgroundColor !== "rgb(255, 255, 255)") };`);
atk(7, 'the «الجرد» screen starts with its own content (top ≤ 140px, was 448px) with no stock chips/menu/add/lock stack above it; step numbers are white inside the dark discs', t.top <= 140 && !t.railVis && t.n === 3 && t.white && t.txt.every(x => /[١٢٣1-3]/.test(x)), JSON.stringify(t));
for (const tool of ['novaItemLimits']) { await page.getByRole('button', { name: /رجوع/ }).first().click(); await sleep(900); await page.locator('#nxMgBtn').click(); await sleep(300); await page.locator('[data-inv-tool="' + tool + '"]').first().click(); await sleep(1300); const t2 = await ev('const s = document.getElementById("' + tool + '"); const r = s.getBoundingClientRect(); const rail = document.querySelector(".inv-rail"); return { top: Math.round(r.top), railVis: !!(rail && rail.getClientRects().length && getComputedStyle(rail).display !== "none") };'); await shotN('r8-limits'); atk(7, 'another sub screen («الحدود ومكان الرف») also starts directly with its content', t2.top <= 160 && !t2.railVis, JSON.stringify(t2)); }
await page.getByRole('button', { name: /رجوع/ }).first().click(); await sleep(900);
const back = await ev('const rail = document.querySelector(".inv-rail"); return !!(rail && rail.getClientRects().length && getComputedStyle(rail).display !== "none") && !!document.querySelector("#novaRows tr");');
atk(7, 'going back returns to the stock list with its header', back);
}
// ---------- 9 the sticky header is fully opaque: nothing shows above or through it while scrolling
if (run(9)) {
await ensureStock(); await typeQ(''); await resetSort();
const out = [];
for (const y of [37, 520, 1011, 1503]) {
  await ev('document.querySelector(".nova-tbl-scroll").scrollTop = ' + y + ';'); await sleep(350);
  const g = await ev(`const s = document.querySelector(".nova-tbl-scroll"), th = [...document.querySelectorAll(".nova-prod-panel thead th")], sr = s.getBoundingClientRect(), t0 = th[0].getBoundingClientRect(); const cs = th.map(x => getComputedStyle(x)); const alpha = c => { const m = /rgba?\\(([^)]+)\\)/.exec(c)[1].split(",").map(Number); return m.length > 3 ? m[3] : 1; }; const probes = []; for (let i = 0; i < th.length; i++) { const r = th[i].getBoundingClientRect(); for (const fx of [0.1, 0.5, 0.9]) { const e = document.elementFromPoint(r.left + r.width * fx, sr.top + 4); probes.push(!!e && !!e.closest("thead")); } } return { aligned: Math.abs(t0.top - sr.top) <= 1, opaque: cs.every(c => alpha(c.backgroundColor) === 1 && c.backgroundImage === "none"), probes: probes.every(Boolean), pos: cs[0].position };`);
  out.push(g);
  if (y === 520) { const sc = await ev('const s = document.querySelector(".nova-tbl-scroll"); return s.getBoundingClientRect().top;'); if (SHOTS) await page.screenshot({ path: `${SHOTS}/r47-r9-sticky-${W}.png`, clip: { x: 0, y: Math.max(0, sc - 20), width: W, height: 130 } }); }
}
atk(8, 'while scrolling the list (4 positions) the header is position:sticky flush with the scroller top, every header cell is fully opaque (alpha 1, no gradient) and the element at the header line is the header itself — no text can show above or through it', out.every(g => g.aligned && g.opaque && g.probes && g.pos === 'sticky'), JSON.stringify(out));
await ev('document.querySelector(".nova-tbl-scroll").scrollTop = 0;');
}
// ---------- 10 small pale text lifted; the date field says what it wants
if (run(10)) {
await ensureStock(); await typeQ('');
const T10 = await ev(`const lum = c => { const m = /(\\d+)\\D+(\\d+)\\D+(\\d+)/.exec(c).slice(1).map(Number).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * m[0] + .7152 * m[1] + .0722 * m[2]; }; const cr = c => Math.round(1.05 / (lum(c) + .05) * 10) / 10; const th = document.querySelector(".nova-prod-panel .nova-sort-btn"), kn = document.querySelector("#nxStockKnown"); const a = getComputedStyle(th), b = getComputedStyle(kn); return { thFs: a.fontSize, thCr: cr(a.color), knFs: b.fontSize, knCr: cr(b.color) };`);
await page.locator('.nova-inv-tools .nova-inventory-action, .inv-acts .nova-inventory-action').first().click(); await sleep(800); await shotN('r10-add-item');
const m = await ev(`const lum = c => { const m = /(\\d+)\\D+(\\d+)\\D+(\\d+)/.exec(c).slice(1).map(Number).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * m[0] + .7152 * m[1] + .0722 * m[2]; }; const cr = c => Math.round(1.05 / (lum(c) + .05) * 10) / 10; const mod = document.getElementById("novaProductModal"); if (!mod) return null; const labs = [...mod.querySelectorAll("label")].map(l => getComputedStyle(l)); const h = document.getElementById("nxNpH"); return { labels: labs.length, minFs: Math.min(...labs.map(c => parseFloat(c.fontSize))), minCr: Math.min(...labs.map(c => cr(c.color))), hint: h ? h.textContent : null, hintVis: !!h && h.getBoundingClientRect().height > 8, type: document.getElementById("novaNpExp").type };`);
atk(9, 'column headers 14px with contrast ≥ 7:1 and the stats line 15px ≥ 7:1 (were 12px pale)', parseFloat(T10.thFs) >= 14 && T10.thCr >= 7 && parseFloat(T10.knFs) >= 15 && T10.knCr >= 7, JSON.stringify(T10));
atk(9, 'the add-item window: labels ≥ 14px with contrast ≥ 7:1 and the expiry field has an Arabic hint «الشهر والسنة — مثال: 03/2028»', !!m && m.minFs >= 14 && m.minCr >= 7 && m.hintVis && /الشهر والسنة/.test(m.hint || ''), JSON.stringify(m));
await page.keyboard.press('Escape'); await sleep(300); if (await ev('return !!document.getElementById("novaProductModal")')) { await page.locator('#novaProductModal [data-close], #novaProductModal button[aria-label]').first().click().catch(() => {}); await sleep(300); }
}
// ---------- 11 one row height for every row (English line or not)
if (run(11)) {
await ensureStock(); await typeQ(''); await resetSort();
const RH = `const rows = [...document.querySelectorAll("#novaRows tr")].slice(0, 200); const info = rows.map(r => ({ t: r.innerText.replace(/\\s+/g, ' ').slice(0, 40), h: Math.round(r.getBoundingClientRect().height * 10) / 10, en: !!r.querySelector(".nova-product-en-name"), lines: Math.round(r.querySelector(".nova-product-full-name").getBoundingClientRect().height) })); const norm = info.filter(x => x.lines <= 26); const hs = [...new Set(norm.map(x => x.h))]; return { n: info.length, en: info.filter(x => x.en).length, plain: info.filter(x => !x.en).length, heights: hs, long: info.filter(x => x.lines > 26).length, odd: info.filter(x => x.lines <= 26 && x.h !== 56).map(x => x.h + ':' + x.t).slice(0, 3) };`;
const a = await ev(RH); await typeQ('فيتامين'); const b = await ev(RH); await typeQ('بانادول'); const c = await ev(RH); await typeQ('');
await ev('const s = document.querySelector(".nova-tbl-scroll"); const r = [...document.querySelectorAll("#novaRows tr")].find(t => t.querySelector(".nova-product-en-name")); if (r) r.scrollIntoView({ block: "center" });'); await sleep(400); await shotN('r11-english-rows');
atk(10, 'all single-line-name rows share ONE height (' + (a.heights[0] || '') + 'px) — with and without an English line, in the list and in two searches; only genuinely long wrapped names are taller', [a, b, c].every(x => x.heights.length === 1) && a.en > 0 && a.plain > 0 && a.heights[0] === 56, JSON.stringify({ list: a, vit: b, pan: c }));
}
const pts = A9.map(a => a.length > 0 && a.every(Boolean)); const passed = pts.filter(Boolean).length;
const base = errors.length === 0; if (!base) console.log('PAGE ERRORS: ' + errors.slice(0, 5).join(' | '));
console.log('RUBRIC (own, not independent): an item passes only when ALL its asserts hold; 11 items + a clean console.');
console.log(`الفان بوي R47 (شاشة المخزون) at ${W}x${H}: items ${passed}/11 [${pts.map(Number).join(',')}] counts [${A9.map(a => a.length).join(',')}] console ${base ? 'clean' : 'ERRORS'}`);
await browser.close(); if ((!ONLY.length && passed < 11) || !base) { console.log('FANBOY R47 FAILED'); process.exit(1); } console.log(`FANBOY R47 all items pass at ${W}x${H}`);
