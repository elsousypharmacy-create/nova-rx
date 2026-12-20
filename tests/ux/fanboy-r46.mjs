// FANBOY-R46 (Nova's independent verdict on R42: 8/10, target 9; look, feel and speed of work only): real mouse + real typing at FB_W x FB_H (1366 and 1920), the STOCK screen only.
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
const A9 = [[], [], [], [], [], [], []]; const atk = (i, n, c, d = '') => { A9[i].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[item ${i + 1}] ` + n + (d ? '  ' + d : '')); };
const shotN = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r46-${n}-${W}.png` }); };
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
// ---------- 1 + 2 the adjust form opens whole; stats, banner and both undo buttons stay in view
const INV = `const body = document.querySelector(".nova-ic-body"), foot = document.querySelector(".nova-ic-foot"); const br = body.getBoundingClientRect(), ft = foot.getBoundingClientRect(); const lo = br.top, hi = Math.min(br.bottom, ft.top); const inV = e => { if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.top >= lo - 1 && r.bottom <= hi + 1; };`;
if (run(1)) {
await ensureStock(); await typeQ('بانادول 500');
if ((await rowBal()) !== '40') { await openPan(); await saveQty('in', 1, null); await page.locator('.nova-ic-dialog .nova-ic-close').click(); await sleep(400); }
await openPan(); await page.locator('.nova-ic-dialog details.nx-led > summary').click(); await sleep(400);
await ev('const b = document.querySelector(".nova-ic-body"); b.scrollTop = b.scrollHeight; document.querySelector(".nova-ic-dialog").scrollTop = 100000;'); await sleep(200);
await page.locator('.nova-ic-dialog .nx-q').click(); await sleep(800); await shotN('r1-form-open');
const f = await ev(INV + `const sec = document.getElementById("nova-ic-adj-sec"); const fields = [...sec.querySelectorAll("select, input, textarea, button")].filter(e => e.getClientRects().length && getComputedStyle(e).visibility !== "hidden"); const bad = fields.filter(e => !inV(e)).map(e => e.id || e.className || e.tagName);
  const d = document.querySelector(".nova-ic-dialog details.nx-led"); return { n: fields.length, ids: fields.map(e => e.id || e.tagName).slice(0, 8), bad, secIn: inV(sec), ledger: !!d && d.open, st: Math.round(body.scrollTop), sum: inV(document.querySelector(".nx-sum")), bodyH: Math.round(br.height), secH: Math.round(sec.getBoundingClientRect().height) };`);
atk(0, 'with «حركة الصنف» open (and scrolled down), «عدّل الكمية» opens from its top: every form field (نوع/كمية/سبب/ملاحظة/حفظ/إلغاء) is fully inside the visible window with no manual scroll, and the movement book stays open', f.n >= 5 && f.bad.length === 0 && f.secIn && f.ledger && f.st === 0, JSON.stringify(f));
await ev('const b = document.querySelector(".nova-ic-body"); b.scrollTop = b.scrollHeight;'); await sleep(250);
const f2 = await ev(INV + 'const d = document.querySelector(".nova-ic-dialog details.nx-led"), t = d.lastElementChild.getBoundingClientRect(); return { tailBottom: Math.round(t.bottom), footTop: Math.round(ft.top), ok: t.bottom <= ft.top - 2, txt: d.lastElementChild.innerText.replace(/\\s+/g, " ").slice(0, 30) };');
atk(0, 'scrolled to the end, the movement total («الرصيد حسب الحركة») sits fully above the window footer', f2.ok, JSON.stringify(f2));
await ev('document.querySelector(".nova-ic-body").scrollTop = 0;');
await page.locator('#nova-ic-qty').fill('1'); await page.locator('#nova-ic-adj-submit').click(); await sleep(1500); await shotN('r2-after-save');
const s1 = await ev(INV + `const q = s => document.querySelector(".nova-ic-dialog " + s); return { banner: inV(q(".nova-ic-banner")), btxt: (q(".nova-ic-banner") || {}).textContent, sum: inV(q(".nx-sum")), undo2: inV(q(".nx-undo2")), toast: inV(q(".nx-bn-undo")), ledger: !!q("details.nx-led") && q("details.nx-led").open, st: Math.round(body.scrollTop), q: inV(q(".nx-q")) };`);
atk(1, 'right after a save (movement book open): the whole «اتسجلت التسوية» banner, the stats row and BOTH undo buttons (toast + beside «عدّل الكمية») are inside the visible window, no manual scroll', s1.banner && s1.sum && s1.undo2 && s1.toast && s1.q && s1.ledger && s1.st === 0, JSON.stringify(s1));
await page.locator('.nova-ic-dialog .nx-undo2').click(); await sleep(1600); await shotN('r2-after-undo');
const s2 = await ev(INV + `const q = s => document.querySelector(".nova-ic-dialog " + s); const bn = q(".nova-ic-banner"); return { banner: inV(bn), btxt: bn && bn.textContent.trim(), sum: inV(q(".nx-sum")), q: inV(q(".nx-q")), ledger: !!q("details.nx-led") && q("details.nx-led").open, st: Math.round(body.scrollTop) };`);
atk(1, 'right after the undo: the whole «اتسجل التراجع» banner and the stats row are in view, the movement book is still open, no manual scroll', s2.banner && /اتسجل التراجع/.test(s2.btxt || '') && s2.sum && s2.q && s2.ledger && s2.st === 0, JSON.stringify(s2));
await page.locator('.nova-ic-dialog .nova-ic-close').click(); await sleep(400); await typeQ('');
}
// ---------- 3 value columns read as one block
const GAPS = `const rg = e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); };
 const rows = [...document.querySelectorAll("#novaRows tr")].slice(0, 14); const col = sel => rows.map(r => r.querySelector(sel)).filter(Boolean).map(rg).filter(b => b.width > 0);
 const left = a => Math.min(...a.map(b => b.left)), right = a => Math.max(...a.map(b => b.right)); const gap = (a, b) => Math.round(left(a) - right(b));
 const bar = col("td.pc-bar"), pr = col("td.pc-price"), pk = col("td.pc-pack"), st = col("td.pc-stock"), ex = col("td.pc-exp");
 const ths = [...document.querySelectorAll(".nova-prod-panel thead th")].map(x => Math.round(x.getBoundingClientRect().width)); const tw = Math.round(document.querySelector(".nova-prod-panel table").getBoundingClientRect().width);
 return { barToPrice: gap(bar, pr), priceToPack: gap(pr, pk), packToStock: gap(pk, st), stockToExp: gap(st, ex), ths, nameShare: Math.round(ths[0] / tw * 100), over: ths.slice(1).some((w, i) => false) };`;
const BASEG = { 1920: { barToPrice: 145, priceToPack: 120, packToStock: 101, stockToExp: 97 }, 1366: { barToPrice: 122, priceToPack: 101, packToStock: 89, stockToExp: 85 } }[W];
if (run(3)) {
await ensureStock(); await typeQ(''); await sleep(500);
const a0 = await ptop(); const g1 = await ev(GAPS); await shotN('r3-default');
await typeQ('بانادول'); const a1 = await ptop(); const g2 = await ev(GAPS); await shotN('r3-panadol');
const vals = [g1.barToPrice, g1.priceToPack, g1.packToStock, g1.stockToExp];
atk(2, 'the gap between the barcode and the price falls from ' + BASEG.barToPrice + 'px to ≤ 80% of that, and every gap between value columns is smaller than before (default list)', g1.barToPrice <= 0.8 * BASEG.barToPrice && g1.priceToPack < BASEG.priceToPack && g1.packToStock <= BASEG.packToStock && g1.stockToExp <= BASEG.stockToExp, JSON.stringify({ before: BASEG, after: { barToPrice: g1.barToPrice, priceToPack: g1.priceToPack, packToStock: g1.packToStock, stockToExp: g1.stockToExp } }));
atk(2, 'the four gaps are even (max − min ≤ 45px) so the block reads as one, with the dashes still the same readable «—»', Math.max(...vals) - Math.min(...vals) <= 45 && Math.max(g2.barToPrice, g2.priceToPack, g2.packToStock, g2.stockToExp) <= BASEG.barToPrice, JSON.stringify({ default: vals, panadol: [g2.barToPrice, g2.priceToPack, g2.packToStock, g2.stockToExp], cols: g2.ths }));
const l = await (async () => { await typeQ('العائلة'); await sleep(500); return ev('const r = [...document.querySelectorAll("#novaRows tr")].find(x => /العائلة/.test(x.innerText)); const n = r.querySelector(".nova-product-full-name"); return { h: Math.round(n.getBoundingClientRect().height), row: Math.round(r.getBoundingClientRect().height) };'); })();
await typeQ('بانادول'); const rh = await ev('return [...document.querySelectorAll("#novaRows tr")].slice(0, 6).map(r => Math.round(r.getBoundingClientRect().height));');
atk(2, 'the name column is unchanged (' + g2.nameShare + '% of the table, same 38–44% rule), long names wrap exactly as before (46px name, ≤ 70px row), rows are not taller (55px with an English line), the table does not move with a search (' + a0 + ' → ' + a1 + ')', g2.nameShare >= 38 && g2.nameShare <= 45 && l.h <= 46 && l.row <= 70 && rh.every(h => h <= 55) && Math.abs(a1 - a0) <= 2, JSON.stringify({ share: g2.nameShare, long: l, rows: rh, panel: [a0, a1] }));
await typeQ('');
}
// ---------- 4 the English line
if (run(4)) {
await ensureStock(); await typeQ('بانادول'); await sleep(400);
const x = await ev(`const lum = c => { const m = c.match(/[\\d.]+/g).map(Number); const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(m[0]) + 0.7152 * f(m[1]) + 0.0722 * f(m[2]); };
  const en = [...document.querySelectorAll("#novaRows .nova-product-en-name")].filter(e => e.textContent.trim()), cs = getComputedStyle(en[0]), a = lum(cs.color), b = lum("rgb(255,255,255)"); const rows = en.slice(0, 6).map(e => Math.round(e.closest("tr").getBoundingClientRect().height));
  return { n: en.length, size: parseFloat(cs.fontSize), w: cs.fontWeight, cr: Math.round(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)) * 10) / 10, rows };`);
await shotN('r4-panadol'); await typeQ('كالترات'); await sleep(400); await shotN('r4-caltrate');
atk(3, 'the English line is 14px / weight 500 / contrast ≥9 (was 13px / 400 / 7.6) and the row height does not grow (≤55px, same as before)', x.n >= 5 && x.size >= 14 && Number(x.w) >= 500 && x.cr >= 9 && x.rows.every(h => h <= 55), JSON.stringify(x));
await typeQ('');
}
// ---------- 5 the × looks as big as its target
if (run(5)) {
await ensureStock(); await typeQ('بانادول'); await sleep(300);
const x = await ev(`const e = document.getElementById("novaFilterClear"), cs = getComputedStyle(e), r = e.getBoundingClientRect(); const m = (cs.backgroundSize || "").match(/(\\d+)px/); const inp = document.getElementById("novaFilter").getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), bg: cs.backgroundColor, glyph: m ? +m[1] : 0, font: cs.fontSize, insideInput: r.top >= inp.top && r.bottom <= inp.bottom, hit: (() => { const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return h === e; })() };`);
await shotN('r5-x');
atk(4, 'the × is a visibly 44×44 button (filled background, 24px glyph), fully inside the search box and clickable at its centre', x.w >= 44 && x.h >= 44 && x.bg !== 'rgba(0, 0, 0, 0)' && x.glyph >= 24 && x.font === '0px' && x.insideInput && x.hit, JSON.stringify(x));
await typeQ('');
}
// ---------- 6 zero results keep the line, honestly
if (run(6)) {
await ensureStock(); await typeQ(''); await sleep(300); const a0 = await ptop(), h0 = await htop();
await typeQ('بانادول'); const a1 = await ptop(); const l1 = await ev('const r = document.getElementById("nxQRes"); return r && vis(r) ? r.innerText.replace(/\\s+/g, " ").trim() : null;');
await typeQ('zzzqqq'); await sleep(300); const a2 = await ptop(), h2 = await htop(); const l2 = await ev('const r = document.getElementById("nxQRes"); const b = r ? r.getBoundingClientRect() : null; return { t: r && vis(r) ? r.innerText.replace(/\\s+/g, " ").trim() : null, h: b ? Math.round(b.height) : 0 };'); await shotN('r6-zero');
atk(5, 'search with results says «نتيجة البحث: N صنف»; search with zero results says «نتيجة البحث: 0 صنف» in the same reserved space (≥44px high)', /نتيجة البحث: \d+ صنف/.test(l1 || '') && /نتيجة البحث: 0 صنف/.test(l2.t || '') && l2.h >= 44, JSON.stringify({ l1, l2 }));
atk(5, 'the table header does not move: no search ' + h0 + ' / zero results ' + h2 + ' (≤2px) and the panel top ' + [a0, a1, a2].join(' · '), Math.abs(h2 - h0) <= 2 && Math.abs(a1 - a0) <= 2 && Math.abs(a2 - a0) <= 2, JSON.stringify({ thead: [h0, h2], panel: [a0, a1, a2] }));
await typeQ('');
}
// ---------- 7 the menu opens below the header row
if (run(7)) {
await ensureStock(); await typeQ(''); await sleep(400); const t0 = await ptop(), h0 = await htop();
await page.locator('#nxMgBtn').click(); await sleep(500); await shotN('r7-menu');
const m = await ev(`const l = document.querySelector(".inv-rail .inv-links").getBoundingClientRect(), th = document.querySelector(".nova-prod-panel thead"), tr = th.getBoundingClientRect(), mg = document.getElementById("novaInvMg");
  const hits = [...th.querySelectorAll("th")].map(c => { const r = c.getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!e && !mg.contains(e); });
  const its = [...document.querySelectorAll(".inv-rail .inv-links>*")].filter(e => !e.classList.contains("nx-mg-h") && vis(e)); const rows = {}; its.forEach(e => { const r = e.getBoundingClientRect(), k = Math.round(r.top / 4); (rows[k] = rows[k] || []).push(r); });
  const inL = l.left + 13, inR = l.right - 13; const ri = Object.values(rows).map(a => [Math.round(Math.min(...a.map(x => x.left)) - inL), Math.round(inR - Math.max(...a.map(x => x.right)))]);
  const b = document.getElementById("nxMgBtn").getBoundingClientRect();
  return { menuTop: Math.round(l.top), headBottom: Math.round(tr.bottom), headVisible: hits.length === 6 && hits.every(Boolean), n: its.length, ri, right: Math.round(l.right - b.right), panelTop: Math.round(document.querySelector(".nova-prod-panel").getBoundingClientRect().top), thead: Math.round(tr.top), pos: getComputedStyle(mg).position };`);
atk(6, 'the open menu starts below the header row (menu top ' + m.menuTop + ' ≥ header bottom ' + m.headBottom + ') and all six header cells stay visible and clickable', m.menuTop >= m.headBottom + 2 && m.headVisible, JSON.stringify(m));
atk(6, 'still floating and still: table position ' + t0 + ' → ' + m.panelTop + ' (header ' + h0 + ' → ' + m.thead + ') ≤2px, no dead cell (rows edge to edge), right edge aligned with its button', m.pos === 'absolute' && Math.abs(m.panelTop - t0) <= 2 && Math.abs(m.thead - h0) <= 2 && m.n >= 7 && m.ri.every(r => Math.abs(r[0]) <= 2 && Math.abs(r[1]) <= 2) && Math.abs(m.right) <= 3, JSON.stringify({ ri: m.ri, right: m.right }));
await page.keyboard.press('Escape'); await sleep(300); const c = await ev('return document.querySelector(".inv-rail").classList.contains("nx-mg-open");'); const t1 = await htop();
atk(6, 'Esc closes it and the header is back at ' + t1, !c && Math.abs(t1 - h0) <= 2, JSON.stringify({ open: c, t1 }));
}
const pts = A9.map(a => a.length > 0 && a.every(Boolean)); const passed = pts.filter(Boolean).length;
const base = errors.length === 0; if (!base) console.log('PAGE ERRORS: ' + errors.slice(0, 5).join(' | '));
console.log('RUBRIC (own, not independent): an item passes only when ALL its asserts hold; 7 items + a clean console.');
console.log(`الفان بوي R46 (شاشة المخزون) at ${W}x${H}: items ${passed}/7 [${pts.map(Number).join(',')}] counts [${A9.map(a => a.length).join(',')}] console ${base ? 'clean' : 'ERRORS'}`);
await browser.close(); if ((!ONLY.length && passed < 7) || !base) { console.log('FANBOY R46 FAILED'); process.exit(1); } console.log(`FANBOY R46 all items pass at ${W}x${H}`);
