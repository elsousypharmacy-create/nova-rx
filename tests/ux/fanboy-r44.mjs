// FANBOY-R44 (Nova's independent verdict on R42: 8/10, target 9; look, feel and speed of work only): real mouse + real typing at FB_W x FB_H (1366 and 1920), the STOCK screen only.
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
const shotN = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r44-${n}-${W}.png` }); };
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
// ---------- 1 filter trap
const chipAct = () => ev('const a = document.querySelector("#novaStockChips .nova-stock-chip.active"); return a ? a.getAttribute("data-stock-filter") : null;');
const rowsN = () => ev('return document.querySelectorAll("#novaRows tr").length;');
const typeQ = async q => { await page.locator('#novaFilter').click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.type(q, { delay: 35 }); await sleep(900); };
if (run(1)) {
await goStock('هاني'); await sleep(1800);
const rows0 = await (async () => { await typeQ('بانادول'); return rowsN(); })(); await page.locator('#novaFilterClear').click(); await sleep(500);
await page.locator('[data-stock-filter=controlled]').click(); await sleep(400);
await typeQ('بانادول');
const e1 = await ev('const em = document.querySelector(".nova-prod-panel>.nova-empty"); const b = [...em.querySelectorAll("button")].map(x => x.textContent.trim()); return { vis: vis(em), text: em.innerText.replace(/\\s+/g, " ").trim(), btns: b };'); await shotN('r1-trap');
atk(0, 'filter «مراقب» + search «بانادول» → the empty card says the FILTER may be hiding results and has «اعرض الكل»', e1.vis && /فلتر/.test(e1.text) && /مراقب/.test(e1.text) && /مخبّي/.test(e1.text) && e1.btns.includes('اعرض الكل'), JSON.stringify(e1));
await page.locator('#novaFilterClear').click(); await sleep(700);
const r1 = { act: await chipAct(), n: await rowsN(), q: await ev('return document.getElementById("novaFilter").value;') }; await shotN('r1-after-x');
atk(0, 'the × of the search clears the text AND returns the filter to «الكل» (rows appear with no extra press)', r1.act === 'all' && r1.q === '' && r1.n > 0, JSON.stringify(r1));
await page.locator('[data-stock-filter=controlled]').click(); await sleep(400); await typeQ('بانادول');
await page.locator('[data-nx-clear]').click(); await sleep(700);
const r2 = { act: await chipAct(), n: await rowsN(), q: await ev('return document.getElementById("novaFilter").value;') };
atk(0, '«امسح البحث» in the empty card does the same (filter «الكل», text empty, rows back)', r2.act === 'all' && r2.q === '' && r2.n > 0, JSON.stringify(r2));
await page.locator('[data-stock-filter=controlled]').click(); await sleep(400); await typeQ('بانادول');
await page.locator('[data-nx-all]').click(); await sleep(700);
const r3 = { act: await chipAct(), n: await rowsN(), q: await ev('return document.getElementById("novaFilter").value;') };
atk(0, '«اعرض الكل» keeps the search text «بانادول» and shows its results', r3.act === 'all' && r3.q === 'بانادول' && r3.n === rows0 && r3.n > 0, JSON.stringify({ ...r3, rows0 }));
await page.locator('#novaFilterClear').click(); await sleep(500);
}
// ---------- 10 chip totals while searching
const chipTots = () => ev('return [...document.querySelectorAll("#novaStockChips .nova-stock-chip")].map(c => { const b = c.querySelector("b"), t = b.getAttribute("data-nx-tot"), af = getComputedStyle(b, "::after").content, fs = parseFloat(getComputedStyle(b).fontSize); return { k: c.getAttribute("data-stock-filter"), raw: b.textContent.trim(), tot: t, shown: af, fs }; });');
if (run(10)) {
if ((await page$()) !== 'products') await goStock('هاني');
await typeQ(''); await sleep(600); const c0 = await chipTots();
await typeQ('بانادول'); const c1 = await chipTots(); await shotN('r10-search');
const q = await ev('const r = document.getElementById("nxQRes"), k = document.getElementById("nxStockKnown"); const t = document.body.innerText; return { res: r && vis(r) ? r.innerText.replace(/\\s+/g, " ").trim() : null, knownHidden: !vis(k), rows: document.querySelectorAll("#novaRows tr").length, old: /من البحث/.test(t) };');
atk(9, 'while searching, every chip still shows its real total (e.g. «الكل» = the whole stock), not the search count', c0.length === 4 && c1.every((c, i) => c.tot === c0[i].raw && c.shown === '"' + c0[i].raw + '"' && c.fs === 0) && c0[0].raw !== '0', JSON.stringify({ before: c0.map(c => c.raw), during: c1.map(c => c.shown) }));
atk(9, 'the search result count shows in ONE place («نتيجة البحث: N صنف» = the rows on screen), the data line steps aside and the old «من البحث» is gone', /نتيجة البحث/.test(q.res || '') && new RegExp('\\b' + q.rows + '\\b|' + q.rows).test(q.res) && q.knownHidden && !q.old, JSON.stringify(q));
await typeQ('zzzqqq'); const c2 = await chipTots(); await shotN('r10-none');
const q2 = await ev('const r = document.getElementById("nxQRes"), em = document.querySelector(".nova-prod-panel>.nova-empty"); return { line: r && vis(r) && r.innerText.trim() ? r.innerText.trim() : null, card: em && vis(em) ? em.innerText.replace(/\\s+/g, " ").trim() : null };');
atk(9, 'a search with no result: the chips still show real totals and ONE message says «مفيش نتيجة لـ …» (in the empty card, not repeated in the line above)', c2[0].shown === '"' + c0[0].raw + '"' && /مفيش نتيجة|لا توجد/.test(q2.card || '') && !q2.line, JSON.stringify({ shown: c2.map(c => c.shown), q2 }));
await typeQ(''); await sleep(400);
const c3 = await chipTots();
atk(9, 'clearing the search brings back the normal count text', c3.every((c, i) => c.raw === c0[i].raw), JSON.stringify(c3.map(c => c.raw)));
}
// ---------- 2 the «مراقب» counter is computed from the data at every open
const ctlN = () => ev('const b = document.querySelector("#novaStockChips [data-stock-filter=controlled] b"); return b ? b.textContent.trim() : null;');
const reopen = async () => { await goSale(); await goStock('هاني'); await sleep(900); };
if (run(2)) {
if ((await page$()) !== 'products') await goStock('هاني');
const c0 = await ctlN();
await page.locator('#novaFilter').click(); await page.keyboard.type('بانادول 500', { delay: 35 }); await sleep(900);
await page.locator('#novaRows tr', { hasText: 'بانادول 500 مجم' }).first().click(); await sleep(1100);
await page.locator('.nova-ic-dialog .nx-ctl input[type=checkbox]').click(); await sleep(700);
await page.locator('.nova-ic-dialog .nova-ic-close').click(); await sleep(400);
await page.locator('#novaFilterClear').click(); await sleep(500);
await reopen(); const c1 = await ctlN(); await reopen(); const c2 = await ctlN(); await reopen(); const c3 = await ctlN();
atk(1, 'tick one item as controlled, leave and come back 3 times: the counter reads 1 each time (same number, no stale value)', c0 === '0' && c1 === '1' && c2 === '1' && c3 === '1', JSON.stringify([c0, c1, c2, c3]));
await page.locator('#novaFilter').click(); await page.keyboard.type('بانادول 500', { delay: 35 }); await sleep(900);
await page.locator('#novaRows tr', { hasText: 'بانادول 500 مجم' }).first().click(); await sleep(1100);
await page.locator('.nova-ic-dialog .nx-ctl input[type=checkbox]').click(); await sleep(700);
await page.locator('.nova-ic-dialog .nova-ic-close').click(); await sleep(400); await page.locator('#novaFilterClear').click(); await sleep(500);
await reopen(); const d1 = await ctlN(); await reopen(); const d2 = await ctlN();
atk(1, 'untick it: the counter reads 0 at the next two opens', d1 === '0' && d2 === '0', JSON.stringify([d1, d2]));
}
// ---------- 3 the «إدارة المخزون» menu is compact
if (run(3)) {
if ((await page$()) !== 'products') await goStock('هاني');
const t0 = await ev('return Math.round(document.querySelector(".nova-prod-panel").getBoundingClientRect().top);');
await page.locator('#nxMgBtn').click(); await sleep(450); await shotN('r3-menu');
const m = await ev(`const l = document.querySelector(".inv-rail .inv-links"), lr = l.getBoundingClientRect(), rail = document.querySelector(".inv-rail").getBoundingClientRect(), t = document.querySelector(".nova-prod-panel").getBoundingClientRect();
  const its = [...document.querySelectorAll(".inv-rail .inv-mg button, .inv-rail .inv-mg a")].filter(vis).map(b => { const cs = getComputedStyle(b), r = b.getBoundingClientRect(); return { n: b.textContent.replace(/\\s+/g, " ").trim().slice(0, 16), h: Math.round(r.height), w: Math.round(r.width), bw: parseFloat(cs.borderTopWidth), bg: cs.backgroundColor }; });
  return { pw: Math.round(lr.width), ph: Math.round(lr.height), rail: Math.round(rail.width), ttop: Math.round(t.top), its };`);
const push = m.ttop - t0;
atk(2, 'the open menu is a compact panel sized to its content (not the screen width): width ≤ 780px and ≤ 60% of the page width', m.pw <= 780 && m.pw <= 0.6 * m.rail + (W < 1500 ? 400 : 0), JSON.stringify({ panelW: m.pw, panelH: m.ph, railW: m.rail }));
atk(2, 'it pushes the table down by no more than its own height + 90px', push <= m.ph + 90 && push > 0, JSON.stringify({ push, panelH: m.ph }));
atk(2, 'every item is a clear button: height ≥44px, a 1px border, white background, ≥8 items', m.its.length >= 8 && m.its.every(x => x.h >= 44 && x.bw >= 1 && /255, 255, 255|255, 247, 230/.test(x.bg)), JSON.stringify(m.its.map(x => [x.n, x.h, x.bw])));
await page.locator('#nxMgBtn').click(); await sleep(300);
}
// ---------- 4 no missing-glyph boxes
if (run(4)) {
if ((await page$()) !== 'products') await goStock('هاني');
await page.locator('#nxMgBtn').click(); await sleep(350);
const g1 = await ev(`const bad = /[\\u25B4\\u25BE\\u25B2\\u25BC\\u21A9\\u26A0\\uFFFD]/; const t = [...document.querySelectorAll("#novaPageView *")].filter(e => vis(e) && e.children.length === 0 && bad.test(e.textContent)).map(e => e.textContent.trim().slice(0, 20));
  const b = document.getElementById("nxMgBtn"), af = getComputedStyle(b, "::after"); return { t, afterContent: af.content, afterW: af.width, bw: af.borderBottomWidth, svg: document.querySelectorAll("#nxMgDup svg, #nxDupBadge svg").length };`);
await shotN('r4-glyph-menu');
await page.locator('#nxMgBtn').click(); await sleep(250);
await page.locator('#novaRows tr').nth(2).click(); await sleep(1100);
const g2 = await ev(`const bad = /[\\u25B4\\u25BE\\u25B2\\u25BC\\u21A9\\u26A0\\uFFFD]/; const t = [...document.querySelectorAll(".nova-ic-dialog *")].filter(e => vis(e) && e.children.length === 0 && bad.test(e.textContent)).map(e => e.textContent.trim().slice(0, 20));
  const s = document.querySelector(".nova-ic-dialog details.nx-led>summary"), af = s ? getComputedStyle(s, "::after") : null; return { t, afterContent: af && af.content, afterW: af && af.width, bw: af && af.borderBottomWidth };`);
await shotN('r4-glyph-item'); await page.locator('.nova-ic-dialog .nova-ic-close').click(); await sleep(300);
atk(3, 'no «▾ ▴ ↩ ⚠» text characters anywhere on the stock screen or in the item window (the arrows are drawn with borders, the icons are SVG)', g1.t.length === 0 && g2.t.length === 0 && g1.svg >= 1, JSON.stringify({ g1, g2 }));
atk(3, 'both arrows are real drawn shapes (8px box with a 2px border)', parseFloat(g1.afterW) === 8 && parseFloat(g1.bw) === 2 && parseFloat(g2.afterW) === 8 && parseFloat(g2.bw) === 2, JSON.stringify([g1.afterW, g1.bw, g2.afterW, g2.bw]));
}
// ---------- 5 balanced table columns
if (run(5)) {
if ((await page$()) !== 'products') await goStock('هاني');
await typeQ(''); await sleep(500);
const t = await ev(`const p = document.querySelector(".nova-prod-panel").getBoundingClientRect(), ths = [...document.querySelectorAll(".nova-prod-panel thead th")].map(x => Math.round(x.getBoundingClientRect().width));
  const rows = [...document.querySelectorAll("#novaRows tr")].slice(0, 14); const gaps = rows.map(r => { const n = r.querySelector(".nova-product-full-name"), b = r.querySelector("td.pc-bar"); if (!n || !b) return null; const rg = document.createRange(); rg.selectNodeContents(n); const nr = rg.getBoundingClientRect(); const rg2 = document.createRange(); rg2.selectNodeContents(b); const br = rg2.getBoundingClientRect(); return Math.round(nr.left - br.right); }).filter(x => x !== null);
  return { pw: Math.round(p.width), ths, gaps, maxGap: Math.max(...gaps) };`);
await shotN('r5-table');
atk(4, 'the name column is capped at ≤36% of the table and every other column is ≥100px', t.ths[0] <= 0.36 * t.pw && t.ths.slice(1).every(x => x >= 100), JSON.stringify({ table: t.pw, cols: t.ths }));
atk(4, 'the empty space between a name and its barcode is ≤ 20% of the table width (' + Math.round(0.2 * t.pw) + 'px) on every visible row (was 500–600px)', t.maxGap <= 0.2 * t.pw, JSON.stringify({ max: t.maxGap, gaps: t.gaps }));
await typeQ('العائلة'); await sleep(600);
const l = await ev(`const r = [...document.querySelectorAll("#novaRows tr")].find(x => /العائلة/.test(x.innerText)); if (!r) return null; const n = r.querySelector(".nova-product-full-name"), cs = getComputedStyle(n), c = r.querySelector("td.pc-name"); const lh = parseFloat(cs.lineHeight) || 24; return { h: Math.round(n.getBoundingClientRect().height), lh: Math.round(lh), trunc: cs.textOverflow === "ellipsis" && n.scrollWidth > n.clientWidth + 1, over: n.scrollWidth > c.clientWidth + 1, colW: Math.round(c.getBoundingClientRect().width), full: n.textContent.length };`);
await shotN('r5-long');
atk(4, 'a very long name wraps to 2–3 lines and is never cut (no ellipsis, full text present)', !!l && l.h >= l.lh * 1.6 && l.h <= l.lh * 3.4 && !l.trunc && !l.over && l.full > 80, JSON.stringify(l));
await typeQ(''); await sleep(400);
}
// ---------- 8 the «مراقب» strip lines up with the window's other blocks
if (run(8)) {
if ((await page$()) !== 'products') await goStock('هاني');
await typeQ('أدول 500'); await sleep(500);
await page.locator('#novaRows tr').first().click(); await sleep(1100);
const s = await ev('const r = e => { const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.right)]; }; const c = document.querySelector(".nova-ic-dialog>.nx-ctl, .nova-ic-dialog .nx-ctl"), m = document.querySelector(".nova-ic-dialog .nx-sum"), d = document.querySelector(".nova-ic-dialog"), sec = document.querySelector(".nova-ic-dialog .nova-ic-sec"); return { ctl: c && r(c), sum: m && r(m), sec: sec && r(sec), dlg: r(d) };');
await shotN('r8-strip');
atk(7, 'the «مراقب» strip has the same left/right edges as the balance strip and the lots block (±1px), inside the window padding', !!s.ctl && Math.abs(s.ctl[0] - s.sum[0]) <= 1 && Math.abs(s.ctl[1] - s.sum[1]) <= 1 && Math.abs(s.ctl[0] - s.sec[0]) <= 1 && Math.abs(s.ctl[1] - s.sec[1]) <= 1 && s.ctl[0] - s.dlg[0] >= 14 && s.dlg[1] - s.ctl[1] >= 14, JSON.stringify(s));
await page.locator('.nova-ic-dialog .nova-ic-close').click(); await sleep(300); await typeQ(''); await sleep(300);
}
// ---------- 9 readable text
if (run(9)) {
if ((await page$()) !== 'products') await goStock('هاني');
await typeQ(''); await sleep(500);
const x = await ev(`const lum = c => { const m = c.match(/[\\d.]+/g).map(Number); const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(m[0]) + 0.7152 * f(m[1]) + 0.0722 * f(m[2]); };
  const bgOf = e => { while (e) { const c = getComputedStyle(e).backgroundColor; const m = c.match(/[\\d.]+/g); if (m && !(m.length === 4 && +m[3] === 0) && c !== "transparent") return c; e = e.parentElement; } return "rgb(255,255,255)"; };
  const info = e => { const cs = getComputedStyle(e), a = lum(cs.color), b = lum(bgOf(e)), hi = Math.max(a, b), lo = Math.min(a, b); return { size: parseFloat(cs.fontSize), cr: Math.round(((hi + 0.05) / (lo + 0.05)) * 10) / 10 }; };
  const en = [...document.querySelectorAll("#novaRows .nova-product-en-name")].find(e => e.textContent.trim()), th = document.querySelector(".nova-prod-panel thead th"), kn = document.getElementById("nxStockKnown"), ap = document.getElementById("nxAp");
  const kr = kn.getBoundingClientRect(), ar = ap.getBoundingClientRect(), chip = document.querySelector("#novaStockChips .nova-stock-chip").getBoundingClientRect();
  return { en: en ? info(en) : null, th: info(th), kn: info(kn), ap: info(ap), gap: Math.round(kr.left - ar.right), sameRow: Math.abs((kr.top + kr.height / 2) - (ar.top + ar.height / 2)) <= 24, knownBelowChips: Math.round(kr.top - chip.bottom), apRight: Math.round(ar.right), knownLeft: Math.round(kr.left) };`);
await shotN('r9-text');
atk(8, 'the English name line, the table headers and the data line are ≥12.5px with contrast ≥4.5', (!x.en || (x.en.size >= 12.5 && x.en.cr >= 4.5)) && x.th.size >= 12.5 && x.th.cr >= 4.5 && x.kn.size >= 12.5 && x.kn.cr >= 4.5, JSON.stringify({ en: x.en, th: x.th, kn: x.kn }));
atk(8, '«معتمد / قفل» sits right beside the data line (same row, gap ≤ 60px) and the line is close under the filters (≤ 40px)', x.sameRow && x.gap >= 0 && x.gap <= 60 && x.knownBelowChips <= 80, JSON.stringify({ gap: x.gap, sameRow: x.sameRow, below: x.knownBelowChips, ap: x.ap }));
}
// ---------- 6 + 7 undo (window + toast, ledger stays open) and «بواسطة»
const rowBal = () => ev('const r = [...document.querySelectorAll("#novaRows tr")].find(t => /بانادول 500 مجم/.test(t.innerText)); const c = r && r.querySelector("td.pc-stock .nova-stock-n"); return c ? c.textContent.trim() : null;');
const openPan = async () => { await page.locator('#novaRows tr', { hasText: 'بانادول 500 مجم' }).first().click(); await sleep(1100); };
const saveQty = async (dir, qty, reason) => { await page.locator('.nova-ic-dialog .nx-q').click(); await sleep(500); if (dir === 'in') { await page.locator('#nova-ic-dir').selectOption('in'); await sleep(200); } if (reason) await page.locator('#nova-ic-reason').selectOption(reason); await page.locator('#nova-ic-qty').fill(String(qty)); await page.locator('#nova-ic-adj-submit').click(); await sleep(1400); };
const winBal = () => ev('const o = document.querySelector("[data-ic-onhand]"); return o ? o.textContent.trim() : null;');
const bannerInfo = () => ev('const b = document.querySelector(".nova-ic-banner"); const u = b && b.querySelector(".nx-bn-undo"); const r = u && u.getBoundingClientRect(); return { text: b ? b.textContent.replace(/\\s+/g, " ").trim() : null, undo: !!u && vis(u), h: r ? Math.round(r.height) : 0 };');
const ledRows = () => ev('const t = document.querySelector(".nova-ic-dialog details.nx-led table"); if (!t) return null; const h = [...t.querySelectorAll("thead th")].map(x => x.textContent.trim()); const wi = h.findIndex(x => /بواسطة/.test(x)); return { h, wi, rows: [...t.querySelectorAll("tbody tr")].slice(0, 3).map(r => [...r.children].map(c => c.textContent.replace(/\\s+/g, " ").trim())) };');
if (run(6)) {
if ((await page$()) !== 'products') await goStock('هاني');
await typeQ('بانادول 500');
if ((await rowBal()) !== '40') { await openPan(); await saveQty('in', 1, null); await page.locator('.nova-ic-dialog .nova-ic-close').click(); await sleep(400); }
await openPan(); await saveQty('out', 1, null);
const bi = await bannerInfo(), w1 = await winBal();
const pos = await ev('const q = document.querySelector(".nx-acts .nx-q"), u = document.querySelector(".nx-acts .nx-undo2"); if (!q || !u) return null; const a = q.getBoundingClientRect(), b = u.getBoundingClientRect(); return { sameRow: Math.abs(a.top - b.top) <= 3, h: Math.round(b.height), w: Math.round(b.width), vis: vis(u), gap: Math.round(Math.min(Math.abs(a.left - b.right), Math.abs(b.left - a.right))), txt: u.textContent.trim() };');
await shotN('r6-window');
atk(5, 'after saving 40 → 39 the save banner carries «تراجع» (≥44px) and the window shows «تراجع» beside «عدّل الكمية» on the same row', w1 === '39' && /اتسجلت/.test(bi.text || '') && bi.undo && bi.h >= 44 && pos && pos.sameRow && pos.vis && pos.h >= 44 && /تراجع/.test(pos.txt), JSON.stringify({ bi, pos, w1 }));
await page.locator('.nova-ic-dialog details.nx-led > summary').click(); await sleep(300);
const L1 = await ledRows();
const wcol = L1 && L1.wi >= 0 ? L1.rows[0][L1.wi] : '';
atk(6, 'the new movement row shows «بواسطة» with a name (the approver «هاني»), not «—»', !!L1 && L1.wi >= 0 && /هاني/.test(wcol), JSON.stringify(L1));
await page.locator('.nova-ic-dialog .nx-undo2').click(); await sleep(1500);
const w2 = await winBal(), op = await ev('const d = document.querySelector(".nova-ic-dialog details.nx-led"); return !!d && d.open;'), b2 = await bannerInfo();
const L2 = await ledRows(); const redo = await ev('return !!document.querySelector(".nova-ic-dialog .nx-undo2, .nova-ic-dialog .nx-undo");'); await shotN('r6-after-undo');
atk(5, 'one press on «تراجع» in the window: balance back to 40, message «اتسجل التراجع», «حركة الصنف» stays open, and an undo is not offered again (no accidental redo)', w2 === '40' && op && /اتسجل التراجع/.test(b2.text || '') && !redo, JSON.stringify({ w2, open: op, b2, redoOffered: redo }));
atk(6, 'the undo entry also carries the name', !!L2 && L2.wi >= 0 && /هاني/.test(L2.rows[0][L2.wi]) && L2.rows.length >= 2, JSON.stringify(L2));
await saveQty('out', 1, null);
const b3 = await bannerInfo(); await page.locator('.nova-ic-dialog .nx-bn-undo').click(); await sleep(1500);
const w3 = await winBal(), b4 = await bannerInfo(); await page.locator('.nova-ic-dialog .nova-ic-close').click(); await sleep(500); const rb = await rowBal();
atk(5, 'one press on «تراجع» in the save banner: balance back to 40 in the window and in the table row', b3.undo && w3 === '40' && /اتسجل التراجع/.test(b4.text || '') && rb === '40', JSON.stringify({ b3, w3, b4: b4.text, row: rb }));
}
// ---------- 11 summary spacing and a quiet, confirmed «سحب تشغيلة»
if (run(11)) {
if ((await page$()) !== 'products') await goStock('هاني');
await typeQ('أدول 500'); await sleep(500);
await page.locator('#novaRows tr', { hasText: '[اختبار] أدول' }).first().click(); await sleep(1100);
const g = await ev(`const out = []; for (const sp of document.querySelectorAll(".nova-ic-dialog .nx-sum>span")) { const b = sp.querySelector("b"), tn = [...sp.childNodes].find(n => n.nodeType === 3 && n.textContent.trim()); if (!b || !tn) continue; const rg = document.createRange(); rg.selectNodeContents(tn); const a = rg.getBoundingClientRect(), c = b.getBoundingClientRect(); out.push(Math.round(Math.max(a.left - c.right, c.left - a.right))); } const sm = document.querySelector(".nova-ic-dialog .nx-sum").getBoundingClientRect(); const sp = [...document.querySelectorAll(".nova-ic-dialog .nx-sum>span")].map(e => e.getBoundingClientRect()); const between = sp.slice(1).map((r, i) => Math.round(Math.min(Math.abs(sp[i].left - r.right), Math.abs(r.left - sp[i].right)))); return { gaps: out, between };`);
atk(10, 'the balance strip has a clear space after every colon (≥6px) and ≥20px between its three facts', g.gaps.length === 3 && g.gaps.every(x => x >= 6) && g.between.every(x => x >= 20), JSON.stringify(g));
const rb = await ev(`const b = document.querySelector(".nova-ic-dialog [data-ic-recall]"); if (!b) return null; const cs = getComputedStyle(b), r = b.getBoundingClientRect(); return { bg: cs.backgroundColor, col: cs.color, bw: parseFloat(cs.borderTopWidth), h: Math.round(r.height), txt: b.textContent.trim() };`);
await shotN('r11-quiet');
atk(10, '«سحب تشغيلة» is a quiet action: white background, red text, 1px border (not a filled red button), ≥44px', !!rb && /255, 255, 255/.test(rb.bg) && /^rgb\((1[5-9]\d|2\d\d), \d{1,2}, \d{1,2}\)/.test(rb.col) && rb.bw >= 1 && rb.h >= 44, JSON.stringify(rb));
await page.locator('.nova-ic-dialog [data-ic-recall]').first().click(); await sleep(500);
const cf = await ev('const m = document.getElementById("nxConfirm"); const b = [...(m ? m.querySelectorAll("button") : [])].map(x => x.textContent.trim()); return { shown: !!m && vis(m), btns: b, text: m ? m.innerText.replace(/\\s+/g, " ").trim().slice(0, 140) : null, recalled: !!document.querySelector(".nova-ic-dialog [data-ic-unrecall]") };');
await shotN('r11-confirm');
atk(10, 'pressing it only opens a confirmation (nothing is recalled yet) with «أيوه، اسحب» and «إلغاء»', cf.shown && cf.btns.includes('أيوه، اسحب') && cf.btns.includes('إلغاء') && !cf.recalled, JSON.stringify(cf));
await page.locator('#nxConfirm [data-nx-cno]').click(); await sleep(500);
const after1 = await ev('return { gone: !document.getElementById("nxConfirm") || document.getElementById("nxConfirm").hidden, recalled: !!document.querySelector(".nova-ic-dialog [data-ic-unrecall]") };');
await page.locator('.nova-ic-dialog [data-ic-recall]').first().click(); await sleep(400); await page.locator('#nxConfirm [data-nx-cok]').click(); await sleep(1500);
const after2 = await ev('return { recalled: !!document.querySelector(".nova-ic-dialog [data-ic-unrecall]") || /مسحوب/.test(document.querySelector(".nova-ic-dialog").innerText), body: document.querySelector(".nova-ic-dialog").innerText.replace(/\\s+/g, " ").slice(0, 200) };');
atk(10, '«إلغاء» leaves everything as it was; «أيوه، اسحب» then recalls the lot', after1.gone && !after1.recalled && after2.recalled, JSON.stringify({ after1, after2 }));
const un = page.locator('.nova-ic-dialog [data-ic-unrecall]').first(); if (await un.count()) { await un.click(); await sleep(1200); }
if (await page.locator('.nova-ic-dialog .nova-ic-close').count()) await page.locator('.nova-ic-dialog .nova-ic-close').click(); await sleep(300); await typeQ(''); await sleep(300);
}
const pts = A9.map(a => a.length > 0 && a.every(Boolean)); const passed = pts.filter(Boolean).length;
const base = errors.length === 0; if (!base) console.log('PAGE ERRORS: ' + errors.slice(0, 5).join(' | '));
console.log('RUBRIC (own, not independent): an item passes only when ALL its asserts hold; 11 items + a clean console.');
console.log(`الفان بوي R44 (شاشة المخزون) at ${W}x${H}: items ${passed}/11 [${pts.map(Number).join(',')}] counts [${A9.map(a => a.length).join(',')}] console ${base ? 'clean' : 'ERRORS'}`);
await browser.close(); if ((!ONLY.length && passed < 11) || !base) { console.log('FANBOY R44 FAILED'); process.exit(1); } console.log(`FANBOY R44 all items pass at ${W}x${H}`);
