// FANBOY-R43 (Nova's independent verdict on R42: 8/10, target 9; look, feel and speed of work only): real mouse + real typing at FB_W x FB_H (1366 and 1920), the STOCK screen only.
// 1 no dead column (the side card became one strip, content centred); 2 empty search / empty filters give a card with working buttons; 3 the table follows a saved quantity change at once; 4 «عدّل الكمية» both ways + undo from «حركة الصنف»;
// 5 nothing repeated in the item window; 6 the duplicate badge is there from the start and the search box never moves; 7 the «مراقب» box is a 44px target; 8 a quieter row.
//   python3 -m http.server 8766 &  NOVA_URL=http://nova-rx-fb1218.localhost:8766/ FB_W=1920 FB_H=1080 SHOTS=preview-shots/r43 node tests/ux/fanboy-r43.mjs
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


await page.getByRole('button', { name: 'افتح الوردية' }).first().click(); await page.waitForTimeout(600);
await page.locator('.nso-amt').fill('500'); await page.locator('#nsoWho').fill('منى'); await page.locator('.nso-actions button[type=submit]').click(); await page.waitForTimeout(700);
await page.waitForTimeout(2500);
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean).map(Number); const run = n => !ONLY.length || ONLY.includes(n);
const A9 = [[], [], [], [], [], [], [], []]; const atk = (i, n, c, d = '') => { A9[i].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[item ${i + 1}] ` + n + (d ? '  ' + d : '')); };
const shotN = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r43-${n}-${W}.png` }); };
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
// ---------- 1 no dead column: one strip under the title, the content centred, the table at its natural width
let first = null;
if (run(1)) {
await page.locator('[data-page="products"]').first().click(); await sleep(900); if (await asked()) { await page.locator('#novaSaUser').fill('هاني'); await page.getByRole('button', { name: 'موافقة' }).first().click(); } await sleep(350); first = await ev(`const r = document.getElementById("novaFilter").getBoundingClientRect(); const b = document.getElementById("nxDupBadge"); return { l: Math.round(r.left), w: Math.round(r.width), t: Math.round(r.top), badge: !!b && vis(b) };`);
await sleep(2600); const first2 = await ev(`const r = document.getElementById("novaFilter").getBoundingClientRect(); const b = document.getElementById("nxDupBadge"); return { l: Math.round(r.left), w: Math.round(r.width), t: Math.round(r.top), badge: !!b && vis(b) };`);
first.after = first2; await shotN('r1-open');
const m = await ev(`
  const v = document.getElementById("novaPageView"), p = document.querySelector(".nova-prod-panel").getBoundingClientRect(), rl = document.querySelector(".inv-rail"), r = rl.getBoundingClientRect(), h = document.querySelector("#novaPageView .nova-page-header").getBoundingClientRect();
  const fixed = [...v.querySelectorAll("*")].filter(e => vis(e) && getComputedStyle(e).position === "fixed").map(e => e.className || e.id);
  const right = [...v.querySelectorAll("*")].filter(e => vis(e) && !e.closest("#novaRows") && e.getBoundingClientRect().left >= p.right + 2 && e.getBoundingClientRect().top > 56).map(e => e.tagName + "." + e.className).slice(0, 5);
  const ch = [...v.querySelectorAll("button, a[href], input, select")].filter(vis).filter(e => !e.closest("#novaRows") && !e.closest("thead") && !e.closest(".nova-stock-more-bar")).map(e => (e.innerText || e.placeholder || e.getAttribute("aria-label") || "").replace(/\\s+/g, " ").trim().slice(0, 18));
  return { W: innerWidth, panel: [Math.round(p.left), Math.round(p.right), Math.round(p.width), Math.round(p.top)], marginL: Math.round(p.left), marginR: Math.round(innerWidth - p.right), rail: [Math.round(r.left), Math.round(r.right), Math.round(r.top), Math.round(r.bottom)], head: [Math.round(h.left), Math.round(h.right)], pos: getComputedStyle(rl).position, fixed, right, ch };
`);
atk(0, 'no side column: the old fixed card is now one strip under the title (position not fixed, nothing fixed on the page, nothing to the right of the table)', m.pos !== 'fixed' && m.fixed.length === 0 && m.right.length === 0, JSON.stringify([m.pos, m.fixed, m.right]));
atk(0, 'the content is centred and balanced: margins left = right (±6px), the table takes ≥72% of the screen width, title row, strip and table share the same edges', Math.abs(m.marginL - m.marginR) <= 6 && m.panel[2] >= 0.72 * m.W && Math.abs(m.rail[0] - m.panel[0]) <= 2 && Math.abs(m.rail[1] - m.panel[1]) <= 2 && Math.abs(m.head[0] - m.panel[0]) <= 2 && m.rail[3] <= m.panel[3], JSON.stringify([m.marginL, m.marginR, m.panel, m.rail, m.head]));
atk(0, '≤11 stock choices on opening (10 + the duplicate badge)', m.ch.length <= 11 && m.ch.length >= 9, m.ch.length + ' ' + JSON.stringify(m.ch));
await page.locator('#nxMgBtn').click(); await sleep(400);
const mo = await ev(`const mg = document.getElementById("novaInvMg").getBoundingClientRect(), p = document.querySelector(".nova-prod-panel").getBoundingClientRect(); const its = [...document.querySelectorAll(".inv-rail .inv-mg button")].filter(vis).map(b => [b.textContent.replace(/\\s+/g, " ").trim().slice(0, 14), Math.round(b.getBoundingClientRect().height)]); return { bottom: Math.round(mg.bottom), ptop: Math.round(p.top), its };`);
await shotN('r1-menu');
atk(0, 'the open menu pushes the table down instead of covering it (menu bottom ≤ table top) and lists the 8 items, each ≥44px', mo.bottom <= mo.ptop + 1 && mo.its.length === 8 && mo.its.every(x => x[1] >= 44), JSON.stringify(mo));
await page.locator('#nxMgBtn').click(); await sleep(300);
}
// ---------- 6 the duplicate badge is there from the start; the search box never moves
if (run(6)) {
if ((await page$()) !== 'products') await goStock('هاني');
await goSale(); await page.locator('[data-page="products"]').first().click(); await sleep(300);
const sr = () => ev(`const r = document.getElementById("novaFilter").getBoundingClientRect(); const b = document.getElementById("nxDupBadge"); return { l: Math.round(r.left), w: Math.round(r.width), t: Math.round(r.top), badge: !!b && vis(b) };`);
const a0 = await sr(); await sleep(2500); const a1 = await sr();
await page.locator('#novaFilter').click(); await page.keyboard.type('بانادول', { delay: 60 }); await sleep(500); const a2 = await sr();
await page.locator('#novaFilterClear').click(); await sleep(500); const a3 = await sr();
await page.keyboard.type('x', { delay: 40 }); await sleep(300); const a4 = await sr(); await page.locator('#novaFilterClear').click(); await sleep(400);
const mv = [a1, a2, a3, a4].map(a => Math.max(Math.abs(a.l - a0.l), Math.abs(a.w - a0.w), Math.abs(a.t - a0.t)));
atk(5, 'on a later visit the badge is already visible when the screen opens (250 ms) and has the same count', a0.badge === true && a1.badge === true, JSON.stringify([a0, a1]));
atk(5, 'the search box does not move or shrink: left/width/top differ ≤2px between opening, +2.5 s, typing «بانادول», after «مسح البحث» and after one more letter', mv.every(x => x <= 2), JSON.stringify({ opening: a0, later: a1, typing: a2, cleared: a3, onechar: a4, maxDiff: mv }));
atk(5, 'on the very first visit (empty cache) the badge slot is reserved: the search box moved ≤2px when the badge appeared', !first || (Math.abs(first.l - first.after.l) <= 2 && Math.abs(first.w - first.after.w) <= 2), JSON.stringify(first));
}
// ---------- 2 empty search / empty filters: a card with working buttons; no misleading totals
if (run(2)) {
if ((await page$()) !== 'products') await goStock('هاني');
await page.locator('[data-stock-filter=all]').click(); await sleep(500);
await page.locator('#novaFilter').click(); await page.keyboard.type('زززززز', { delay: 40 }); await sleep(900);
const c = await ev(`const e = document.querySelector(".nova-prod-panel > .nova-empty.nx-ec"); if (!e || !vis(e)) return null; const bs = [...e.querySelectorAll("button")].map(b => [b.textContent.trim(), Math.round(b.getBoundingClientRect().height), vis(b)]); const kn = document.getElementById("nxStockKnown"); const kv = kn ? getComputedStyle(kn).visibility : "none"; return { txt: e.querySelector("span").textContent.trim(), h: Math.round(e.getBoundingClientRect().height), bs, known: kv, kText: kn ? kn.innerText.replace(/\\s+/g, " ").trim().slice(0, 80) : "", rows: document.querySelectorAll("#novaRows tr").length, chips: [...document.querySelectorAll("#novaStockChips .nova-stock-chip")].map(b => b.innerText.replace(/\\s+/g, " ").trim()) };`);
await shotN('r2-search');
atk(1, 'a search with no result shows «لا توجد أصناف مطابقة لبحثك» with two visible ≥44px buttons: «امسح البحث» and «+ أضِف صنف» inside the card (≤200px)', !!c && c.h <= 200 && c.bs.length === 2 && c.bs.some(b => b[0] === 'امسح البحث' && b[1] >= 44 && b[2]) && c.bs.some(b => /أضِف صنف/.test(b[0]) && b[1] >= 44 && b[2]) && /لا توجد أصناف مطابقة/.test(c.txt), JSON.stringify(c));
atk(1, 'the side totals do not turn into misleading «0 من 0» lines (they are hidden while nothing matches)', !!c && c.known === 'hidden' && c.rows === 0, JSON.stringify([c && c.known, c && c.kText]));
await page.locator('.nx-ec [data-nx-add]').click(); await sleep(700);
const addOn = await ev('const m = document.getElementById("novaProductModal"); return !!m && vis(m) && !!document.getElementById("novaNpName");');
atk(1, '«+ أضِف صنف» opens the add-item form', addOn === true, String(addOn));
await page.keyboard.press('Escape'); await sleep(300); await ev('const m = document.getElementById("novaProductModal"); if (m) { const x = m.querySelector("[data-close],button[aria-label]"); if (x) x.click(); } return 1;'); await sleep(300);
const still = await ev('return !!document.getElementById("novaProductModal");'); if (still) { await page.evaluate(() => { const m = document.getElementById('novaProductModal'); if (m) m.remove(); }); }
await page.locator('.nx-ec [data-nx-clear]').click(); await sleep(900);
const cl = await ev('return { q: document.getElementById("novaFilter").value, rows: document.querySelectorAll("#novaRows tr").length, empty: !!document.querySelector(".nova-prod-panel > .nova-empty.nx-ec") && vis(document.querySelector(".nova-prod-panel > .nova-empty.nx-ec")) };');
atk(1, '«امسح البحث» clears the box and brings the table back', cl.q === '' && cl.rows >= 10 && !cl.empty, JSON.stringify(cl));
await page.locator('[data-stock-filter=controlled]').click(); await sleep(900);
const co = await ev('const e = document.querySelector(".nova-prod-panel > .nova-empty.nx-ec"); if (!e || !vis(e)) return null; const b = e.querySelector("button"); return { t: e.querySelector("span").textContent.trim(), b: b.textContent.trim(), h: Math.round(b.getBoundingClientRect().height), card: Math.round(e.getBoundingClientRect().height), pick: !!e.querySelector("[data-nx-pick]"), count: !!e.querySelector("[data-nx-count]") };');
await shotN('r2-controlled');
atk(1, '«مراقب» (empty): the action is about marking an item (not «ابدأ جرد») with the text that says how, ≥44px', !!co && co.pick && !co.count && /علّم «صنف مراقب»/.test(co.t) && co.h >= 44 && co.card <= 200, JSON.stringify(co));
await page.locator('.nx-ec [data-nx-pick]').click(); await sleep(800);
const pk = await ev('const a = document.querySelector("#novaStockChips .nova-stock-chip.active"); return { chip: a ? a.getAttribute("data-stock-filter") : "", focus: document.activeElement && document.activeElement.id, rows: document.querySelectorAll("#novaRows tr").length };');
atk(1, 'the action works: the whole list is back (الكل) and the search box has the cursor', pk.chip === 'all' && pk.focus === 'novaFilter' && pk.rows >= 10, JSON.stringify(pk));
await page.locator('[data-stock-filter=low]').click(); await sleep(800);
const lo = await ev('const e = document.querySelector(".nova-prod-panel > .nova-empty.nx-ec"); return e && vis(e) ? [...e.querySelectorAll("button")].map(b => b.textContent.trim()) : null;');
atk(1, '«نواقص» and «قريب الانتهاء» keep «ابدأ جرد» (the real action there)', !!lo && lo.length === 1 && lo[0] === 'ابدأ جرد', JSON.stringify(lo));
await page.locator('[data-stock-filter=all]').click(); await sleep(600);
}
// ---------- 8 a quieter row
if (run(8)) {
if ((await page$()) !== 'products') await goStock('هاني');
await page.locator('#novaFilterClear').click().catch(() => {}); await page.locator('[data-stock-filter=all]').click(); await sleep(900);
const r = await ev(`
  const rows = [...document.querySelectorAll("#novaRows tr")].slice(0, 40), lum = c => { const [r, g, b] = c.match(/[\\d.]+/g).slice(0, 3).map(Number).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const lots = rows.flatMap(t => [...t.querySelectorAll("[data-lot-count]")]).filter(vis), single = rows.flatMap(t => [...t.querySelectorAll('[data-lot-count="1"]')]), dots = rows.flatMap(t => [...t.querySelectorAll(".nova-stock, .nova-exp-date")]).filter(vis).filter(e => getComputedStyle(e, "::before").content !== "none" && getComputedStyle(e, "::before").display !== "none");
  const dash = rows.flatMap(t => [...t.querySelectorAll(".nova-muted:not([data-lot-count])")]).filter(e => e.textContent.trim() === "—"), loud = dash.filter(e => { const c = getComputedStyle(e).color.match(/[\\d.]+/g); return !(c.length > 3 && +c[3] === 0) && c.join(",") !== "0,0,0,0"; });
  const en = document.querySelector("#novaRows .nova-product-en-name"), ecs = en ? getComputedStyle(en) : null, fg = ecs ? lum(ecs.color) : 0;
  const nums = rows.filter(t => t.querySelector(".nova-stock-n")).length, dates = rows.filter(t => t.querySelector(".nova-exp-date")).length;
  return { n: rows.length, lotVisible: lots.length, lotSingleHidden: single.every(e => getComputedStyle(e).display === "none"), singles: single.length, dots: dots.length, dash: dash.length, loud: loud.length, en: en ? { fs: parseFloat(ecs.fontSize), ratio: Math.round((1.05) / (fg + 0.05) * 10) / 10 } : null, nums, dates };
`);
await shotN('r8-table');
atk(7, '«تشغيلة» does not repeat on rows with a single lot (hidden); no green/red dots next to the numbers and dates (the colour stays on the text)', (r.singles === 0 || r.lotSingleHidden) && r.dots === 0, JSON.stringify(r));
atk(7, 'the «—» cells are an empty calm space (transparent), the English line is ≤12px and still readable (contrast ≥4.5)', r.dash >= 3 && r.loud === 0 && !!r.en && r.en.fs <= 12 && r.en.ratio >= 4.5, JSON.stringify([r.dash, r.loud, r.en]));
atk(7, 'no information lost: the balance numbers and expiry dates are still in the rows', r.nums >= 8 && r.dates >= 8, JSON.stringify([r.nums, r.dates]));
}
// ---------- 3 the table follows a saved quantity change at once
const rowBal = () => ev('const r = [...document.querySelectorAll("#novaRows tr")].find(t => /بانادول 500 مجم/.test(t.innerText)); const c = r && r.querySelector("td.pc-stock .nova-stock-n"); return c ? c.textContent.trim() : null;');
const openPan = async () => { await page.locator('#novaRows tr', { hasText: 'بانادول 500 مجم' }).first().click(); await sleep(1100); };
const saveQty = async (dir, qty, reason) => { await page.locator('.nova-ic-dialog .nx-q').click(); await sleep(500); if (dir === 'in') { await page.locator('#nova-ic-dir').selectOption('in'); await sleep(200); } if (reason) await page.locator('#nova-ic-reason').selectOption(reason); await page.locator('#nova-ic-qty').fill(String(qty)); await page.locator('#nova-ic-adj-submit').click(); await sleep(1300); };
if (run(3)) {
if ((await page$()) !== 'products') await goStock('هاني');
await page.locator('[data-stock-filter=all]').click().catch(() => {}); await page.locator('#novaFilter').click(); await page.keyboard.type('بانادول 500', { delay: 40 }); await sleep(1000);
const b0 = await rowBal(); await openPan(); await saveQty('out', 1, null);
const ban = await ev('const b = document.querySelector(".nova-ic-banner-ok"); return b ? b.textContent.trim() : null;'); const inWin = await ev('const o = document.querySelector("[data-ic-onhand]"); return o ? o.textContent.trim() : null;');
await page.locator('.nova-ic-dialog .nova-ic-close').click(); await sleep(500);
const b1 = await rowBal(); const q = await ev('return document.getElementById("novaFilter").value;');
atk(2, 'edit the quantity 40 → 39 and close the window: the row shows 39 at once, the search is still «بانادول 500» (no «مسح البحث» needed)', b0 === '40' && inWin === '39' && b1 === '39' && /بانادول 500/.test(q) && /اتسجلت/.test(ban || ''), JSON.stringify({ before: b0, window: inWin, rowAfter: b1, q, ban }));
await openPan(); await shotN('r3-lots');
const lt = await ev('const t = [...document.querySelectorAll(".nova-ic-dialog table")].find(x => /المستلم/.test(x.innerText)); const h = [...t.querySelectorAll("thead th")].map(x => x.textContent.trim()), r = [...t.querySelectorAll("tbody tr")][0], c = r ? [...r.children].map(x => x.textContent.trim()) : []; const g = n => c[h.indexOf(n)]; return { rec: g("المستلم"), avail: g("المتاح"), h: h.join("|") };');
atk(2, 'the lot row stays consistent: «المستلم» is still 40 (what came in) and «المتاح» is 39', lt.rec === '40' && lt.avail === '39', JSON.stringify(lt));
await page.locator('.nova-ic-dialog .nova-ic-close').click(); await sleep(400);
}
// ---------- 4 «عدّل الكمية» both ways + undo from «حركة الصنف»
if (run(4)) {
if ((await page$()) !== 'products') await goStock('هاني');
if (!(await ev('return /بانادول 500/.test(document.getElementById("novaFilter").value);'))) { await page.locator('#novaFilter').click(); await page.keyboard.type('بانادول 500', { delay: 40 }); await sleep(1000); }
const bal0 = await rowBal();
if (bal0 !== '39') { await openPan(); await saveQty('out', 1, null); await page.locator('.nova-ic-dialog .nova-ic-close').click(); await sleep(400); }
await openPan();
await page.locator('.nova-ic-dialog .nx-q').click(); await sleep(500);
const fm = await ev('const d = document.getElementById("nova-ic-dir"), r = document.getElementById("nova-ic-reason"); const vis2 = [...r.options].filter(o => !o.hidden && !o.disabled).map(o => o.textContent.trim()); return { dir: [...d.options].map(o => o.textContent.trim()), reasonsOut: vis2 };');
await page.locator('#nova-ic-dir').selectOption('in'); await sleep(250);
const fm2 = await ev('const r = document.getElementById("nova-ic-reason"); return { reasonsIn: [...r.options].filter(o => !o.hidden && !o.disabled).map(o => o.textContent.trim()), cur: r.value };');
await page.locator('#nova-ic-qty').fill('1'); await page.locator('#nova-ic-adj-submit').click(); await sleep(1300);
const inW = await ev('const o = document.querySelector("[data-ic-onhand]"); return o ? o.textContent.trim() : null;');
await page.locator('.nova-ic-dialog .nova-ic-close').click(); await sleep(500); const rb = await rowBal();
atk(3, 'the form offers نقص and زيادة with their own reasons; 39 → 40 by «زيادة» works (window and row)', fm.dir.length === 2 && /نقص/.test(fm.dir[0]) && /زيادة/.test(fm.dir[1]) && fm.reasonsOut.length === 5 && fm2.reasonsIn.length === 2 && /تصحيح رصيد/.test(fm2.reasonsIn[0]) && inW === '40' && rb === '40', JSON.stringify({ fm, fm2, window: inW, row: rb }));
await openPan(); await page.locator('.nova-ic-dialog .nx-led > summary').click(); await sleep(300);
const lg = await ev('const t = document.querySelector(".nova-ic-dialog .nx-led table"); return [...t.querySelectorAll("tbody tr")].slice(0, 4).map(r => r.innerText.replace(/\\s+/g, " ").trim());');
atk(3, 'the movement book shows both: the +1 «تصحيح رصيد» and the −1 «تالف أو كسر»', lg.some(x => /تصحيح رصيد/.test(x) && /\+?1/.test(x)) && lg.some(x => /تالف|كسر/.test(x)), JSON.stringify(lg));
await page.locator('.nova-ic-dialog .nova-ic-close').click(); await sleep(300);
await openPan(); await saveQty('out', 1, null); // 39 again: this change is the one we undo
const midBal = await ev('const o = document.querySelector("[data-ic-onhand]"); return o ? o.textContent.trim() : null;');
await page.locator('.nova-ic-dialog .nx-led > summary').click(); await sleep(300);
const ub = await ev('const b = document.querySelector(".nova-ic-dialog .nx-undo"); if (!b) return null; const r = b.getBoundingClientRect(); return { t: b.textContent.replace(/\\s+/g, " ").trim(), h: Math.round(r.height), vis: vis(b) };');
await shotN('r4-undo');
await page.locator('.nova-ic-dialog .nx-undo').click(); await sleep(1700);
const after = await ev('const o = document.querySelector("[data-ic-onhand]"); const b = document.querySelector(".nova-ic-banner-ok"); return { bal: o ? o.textContent.trim() : null, banner: b ? b.textContent.trim() : null };');
await page.locator('.nova-ic-dialog .nx-led > summary').click(); await sleep(300);
const lg2 = await ev('const t = document.querySelector(".nova-ic-dialog .nx-led table"); return [...t.querySelectorAll("tbody tr")].slice(0, 3).map(r => r.innerText.replace(/\\s+/g, " ").trim());');
const st = await ev('const a = JSON.parse(localStorage.getItem("nova-rx-stock-adjust-v1") || "[]"); return { n: a.length, undo: a.filter(x => x.undoOf).length };');
await page.locator('.nova-ic-dialog .nova-ic-close').click(); await sleep(500); const rb2 = await rowBal();
atk(3, 'undo from «حركة الصنف»: 39 → 40 with one press on «↩ تراجع عن آخر تعديل كمية» (≥44px), the row follows, the undo is a recorded movement', midBal === '39' && !!ub && ub.vis && ub.h >= 44 && after.bal === '40' && /اتسجل التراجع/.test(after.banner || '') && rb2 === '40' && lg2.some(x => /تراجع/.test(x)) && st.undo >= 1, JSON.stringify({ midBal, ub, after, rowAfter: rb2, lg2, st }));
atk(3, 'the whole path 40 → 39 → 40 by mouse is recorded: ≥4 movements stored (out, in, out, undo)', st.n >= 4, JSON.stringify(st));
}
// ---------- 5 nothing is repeated in the item window
if (run(5)) {
if ((await page$()) !== 'products') await goStock('هاني');
if (!(await ev('return /بانادول 500/.test(document.getElementById("novaFilter").value);'))) { await page.locator('#novaFilter').click(); await page.keyboard.type('بانادول 500', { delay: 40 }); await sleep(1000); }
await openPan(); await page.locator('.nova-ic-dialog .nx-q').click(); await sleep(600); await shotN('r5-form');
const f = await ev(`
  const d = document.querySelector(".nova-ic-dialog"), t = e => e.textContent.replace(/\\s+/g, " ").trim();
  const btns = [...d.querySelectorAll("button")].filter(vis).map(t), meta = [...d.querySelectorAll(".nova-ic-meta > span")].filter(vis).map(t), sum = d.querySelector(".nx-sum") ? t(d.querySelector(".nx-sum")) : "";
  const labels = (d.innerText.match(/الرصيد/g) || []).length;
  return { btns, meta, sum, labels, formOpen: !!d.querySelector("#nova-ic-adj-form"), edits: btns.filter(x => /تعديل الصنف/.test(x)).length, tasweya: btns.filter(x => /تسوية/.test(x)).length };
`);
atk(4, 'with the quantity form open the footer is only «طباعة الكارت» + «إغلاق» (no «تسوية», no «تعديل الصنف» twice), no «تسوية» button anywhere', f.formOpen && f.tasweya === 0 && f.edits === 0 && f.btns.indexOf('طباعة الكارت') >= 0 && f.btns.indexOf('إغلاق') >= 0, JSON.stringify(f.btns));
atk(4, 'the balance / expiry / lots appear once (the summary strip); the header keeps only the barcode and the price', f.meta.length === 2 && f.meta.every(x => /الباركود|السعر/.test(x)) && /الرصيد/.test(f.sum) && /أقرب صلاحية/.test(f.sum) && /التشغيلات/.test(f.sum) && f.labels === 1, JSON.stringify({ meta: f.meta, sum: f.sum, labels: f.labels }));
await page.locator('.nova-ic-dialog [data-ic-act=cancel-adj]').first().click(); await sleep(500);
await page.locator('.nova-ic-dialog .nx-e').click(); await sleep(600);
const e2 = await ev('const d = document.querySelector(".nova-ic-dialog"); const btns = [...d.querySelectorAll("button")].filter(vis).map(b => b.textContent.replace(/\\s+/g, " ").trim()); return { btns, tasweya: btns.filter(x => /تسوية|عدّل الكمية/.test(x)).length, form: !!d.querySelector("#nova-ic-edit-form") };');
await shotN('r5-edit');
atk(4, 'with the edit form open there is no quantity/«تسوية» button duplicated in the footer either', e2.form && e2.tasweya === 0, JSON.stringify(e2.btns));
await page.locator('.nova-ic-dialog [data-ic-act=cancel-edit]').first().click(); await sleep(400);
await page.locator('.nova-ic-dialog .nova-ic-close').click(); await sleep(300);
}
// ---------- 7 the «مراقب» box is a 44px target
if (run(7)) {
if ((await page$()) !== 'products') await goStock('هاني');
if (!(await ev('return /بانادول 500/.test(document.getElementById("novaFilter").value);'))) { await page.locator('#novaFilter').click(); await page.keyboard.type('بانادول 500', { delay: 40 }); await sleep(1000); }
await openPan();
const k = await ev('const d = document.querySelector(".nova-ic-dialog"), cb = d.querySelector("input[type=checkbox]"), r = cb.getBoundingClientRect(), row = (cb.closest(".nx-ctl") || cb.parentNode).getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), rowH: Math.round(row.height), vis: vis(cb) };');
await shotN('r7-ctl');
await page.locator('.nova-ic-dialog input[type=checkbox]').click(); await sleep(300);
const on = await ev('const d = document.querySelector(".nova-ic-dialog"), cb = d.querySelector("input[type=checkbox]"), n = d.querySelector(".nx-ctl input[type=text]"); return { checked: cb.checked, note: n ? vis(n) : null };');
await page.locator('.nova-ic-dialog input[type=checkbox]').click(); await sleep(300);
const off = await ev('const cb = document.querySelector(".nova-ic-dialog input[type=checkbox]"); return cb.checked;');
atk(6, 'the «صنف مراقب» box measures ≥44×44 (was 24px), visible, in a row ≥44px; it still ticks (note box appears) and unticks', k.w >= 44 && k.h >= 44 && k.vis && k.rowH >= 44 && on.checked && on.note === true && off === false, JSON.stringify({ k, on, off }));
await page.locator('.nova-ic-dialog .nova-ic-close').click(); await sleep(300);
}
const pts = A9.map(a => a.length > 0 && a.every(Boolean)); const passed = pts.filter(Boolean).length;
const base = errors.length === 0; if (!base) console.log('PAGE ERRORS: ' + errors.slice(0, 5).join(' | '));
console.log('RUBRIC (own, not independent): an item passes only when ALL its asserts hold; 8 items + a clean console.');
console.log(`الفان بوي R43 (شاشة المخزون) at ${W}x${H}: items ${passed}/8 [${pts.map(Number).join(',')}] counts [${A9.map(a => a.length).join(',')}] console ${base ? 'clean' : 'ERRORS'}`);
await browser.close(); if ((!ONLY.length && passed < 8) || !base) { console.log('FANBOY R43 FAILED'); process.exit(1); } console.log(`FANBOY R43 all items pass at ${W}x${H}`);
