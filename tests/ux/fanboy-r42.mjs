// FANBOY-R42 (Nova's verdict: Fanboy 7.5/10 on the stock screen, target 9; look, feel and speed of work only): real mouse + real typing at FB_W x FB_H (1366 and 1920), the STOCK screen only.
// 1 one decision on opening; 2 zero layout movement while searching; 3 the item window (one press to «عدّل الكمية»); 4 every target 44px+; 5 empty filters give a card + a working «ابدأ جرد»;
// 6 no dead strips; 7 every control has a name + the duplicate badge; 8 one approval per shift + «قفل»; 9 a calm table.
//   python3 -m http.server 8766 &  NOVA_URL=http://nova-rx-fb1218.localhost:8766/ FB_W=1920 FB_H=1080 SHOTS=preview-shots/r42 node tests/ux/fanboy-r42.mjs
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
const A9 = [[], [], [], [], [], [], [], [], []]; const atk = (i, n, c, d = '') => { A9[i].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[item ${i + 1}] ` + n + (d ? '  ' + d : '')); };
const shotN = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r42-${n}-${W}.png` }); };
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
// ---------- 1 one decision when the screen opens
if (run(1)) {
const first = await goStock('هاني'); await sleep(600);
const o = await ev(`
  const v = document.getElementById("novaPageView"), h1 = v.querySelector(".nova-page-header h1"), hr = h1.getBoundingClientRect(), cs = getComputedStyle(h1), mid = document.elementFromPoint(hr.left + hr.width / 2, hr.top + hr.height / 2);
  const tbl = v.querySelector(".nova-prod-panel"), tr = tbl.getBoundingClientRect(), search = document.getElementById("novaFilter").getBoundingClientRect();
  const nm = e => (e.innerText || e.value || e.getAttribute("aria-label") || e.placeholder || "").replace(/\\s+/g, " ").trim().slice(0, 28);
  const ctrls = [...v.querySelectorAll("button, a[href], input, select, summary, [role=button]")].filter(e => vis(e) && !e.closest("#novaRows") && !e.closest(".nova-prod-panel thead")).map(e => nm(e));
  const mg = document.getElementById("nxMgBtn"), mr = mg.getBoundingClientRect();
  const links = ["الجرد","الحدود ومكان الرف","الباركود","ملصقات الرف","دفتر المراقبة","استيراد أصناف","قراءة فاتورة مشتريات"].map(t => { const b = [...document.querySelectorAll(".inv-rail .inv-mg button")].find(x => x.textContent.trim().indexOf(t) === 0); return b ? vis(b) : false; });
  const more = document.querySelector(".nova-inv-more"), mvis = more ? vis(more) : false;
  return { h1: { txt: h1.textContent.trim(), fs: parseFloat(cs.fontSize), top: Math.round(hr.top), right: Math.round(hr.right), onTop: h1.contains(mid) || mid === h1, vis: vis(h1) }, tblTop: Math.round(tr.top), searchTop: Math.round(search.top), ctrls, mg: { txt: mg.textContent.trim(), h: Math.round(mr.height), w: Math.round(mr.width) }, linksVisClosed: links, mvis };
`);
atk(0, 'the title «المخزون» is VISIBLE (≥24px) above the content on the right, on top of everything at its own point', o.h1.vis && o.h1.txt === 'المخزون' && o.h1.fs >= 24 && o.h1.onTop && o.h1.top < o.tblTop && o.h1.right > W * 0.5, JSON.stringify(o.h1));
atk(0, `≤10 visible choices when the screen opens (not counting the top navigation, the table rows and its column headers): ${o.ctrls.length}`, o.ctrls.length <= 10 && o.ctrls.length >= 7, JSON.stringify(o.ctrls));
atk(0, 'the five management links + import + purchase invoice + duplicates are NOT on the screen; ONE «إدارة المخزون» button (≥44px) stands for them; the old «⋯» is gone', o.mg.txt === 'إدارة المخزون' && o.mg.h >= 44 && o.linksVisClosed.every(x => !x) && !o.mvis, JSON.stringify([o.mg, o.linksVisClosed, o.mvis]));
await shotN('g1-open');
await page.locator('#nxMgBtn').click(); await sleep(500);
const m = await ev(`
  const its = [...document.querySelectorAll(".inv-rail .inv-mg button")].filter(vis).map(b => ({ t: b.textContent.replace(/\\s+/g, " ").trim().slice(0, 30), h: Math.round(b.getBoundingClientRect().height) }));
  const hd = [...document.querySelectorAll(".inv-rail .inv-mg .nx-mg-h")].filter(vis).map(x => x.textContent.trim());
  const rl = document.querySelector(".inv-rail").getBoundingClientRect(), tp = document.querySelector(".nova-prod-panel").getBoundingClientRect(), fr = document.querySelector("#novaRows tr").getBoundingClientRect(), mm = document.querySelector(".inv-rail .inv-mg").getBoundingClientRect();
  return { its, hd, noCover: mm.right <= tp.left + 1 || mm.left >= tp.right - 1, firstRowFree: !(mm.left < fr.right && mm.right > fr.left) };
`);
const names = m.its.map(x => x.t).join(' | ');
atk(0, 'the menu lists الجرد · الحدود ومكان الرف · الباركود · ملصقات الرف · دفتر المراقبة, then the group «استيراد وفواتير» (استيراد أصناف · قراءة فاتورة مشتريات · مراجعة المكرر المحتمل), every item ≥44px', ['الجرد', 'الحدود', 'الباركود', 'ملصقات', 'دفتر', 'استيراد أصناف', 'قراءة فاتورة', 'مراجعة المكرر'].every(t => m.its.some(x => x.t.indexOf(t) === 0 || x.t.indexOf('⚠ ' + t) === 0)) && m.hd.some(x => x === 'استيراد وفواتير') && m.its.every(x => x.h >= 44), names + ' / ' + m.hd + ' / ' + m.its.map(x => x.h));
atk(0, 'the open menu covers no data row of the table (it lives in the side card)', m.firstRowFree, JSON.stringify(m));
await shotN('g1-menu'); await page.locator('#nxMgBtn').click(); await sleep(300);
}
// ---------- 2 zero layout movement while searching; counts say they are from the search
if (run(2)) {
if ((await page$()) !== 'products') await goStock('هاني');
await page.locator('#nxMgBtn').click().catch(() => {}); await page.locator('#nxMgBtn').click().catch(() => {}); await sleep(300);
const chipTxt = () => ev('return [...document.querySelectorAll("#novaStockChips .nova-stock-chip")].map(b => { const a = b.querySelector("b"); const aft = a ? getComputedStyle(a, "::after").content.replace(/^"|"$/g, "") : ""; return (b.innerText.replace(/\\s+/g, " ").trim() + (aft && aft !== "none" ? aft : "")); })');
const g0 = await geo(), c0 = await chipTxt();
await page.locator('#novaFilter').click(); await page.keyboard.type('بانادول', { delay: 70 }); await sleep(1200);
const g1 = await geo(), c1 = await chipTxt(); await shotN('g2-search');
await page.locator('#novaFilterClear').click(); await sleep(900);
const g2 = await geo(), c2 = await chipTxt();
await page.locator('[data-stock-filter=near]').click(); await sleep(900); const g3 = await geo();
await page.locator('[data-stock-filter=all]').click(); await sleep(900); const g4 = await geo();
const ds = [g1, g2, g3, g4].map(g => Math.max(Math.abs(g.panel.t - g0.panel.t), Math.abs(g.head.t - g0.head.t), Math.abs(g.head.h - g0.head.h)));
atk(1, 'the top edge of the table is at the same pixel before typing «بانادول», while typing, after «مسح البحث», on a filter and back (≤1px)', ds.every(x => x <= 1) && !!g0.panel, `panel.top ${g0.panel.t} → ${g1.panel.t} → ${g2.panel.t} → ${g3.panel.t} → ${g4.panel.t} ; head ${g0.head.t}/${g0.head.h} → ${g1.head.t}/${g1.head.h}`);
atk(1, 'the table header row (column titles) does not move either (≤1px)', [g1, g2, g3, g4].every(g => Math.abs(g.thead.t - g0.thead.t) <= 1), `thead.top ${g0.thead.t} → ${g1.thead.t}`);
atk(1, 'while searching every filter count says «من البحث» («الكل 12 من البحث»); with no search it does not', c1.every(t => /من البحث/.test(t)) && /^الكل 12 من البحث/.test(c1[0]) && c0.every(t => !/من البحث/.test(t)) && c2.every(t => !/من البحث/.test(t)), JSON.stringify([c0, c1, c2]));
}
// ---------- 3 the item window: balance / expiry summary, «عدّل الكمية» one press away, the movement book folded
if (run(3)) {
if ((await page$()) !== 'products') await goStock('هاني');
await page.locator('#novaFilter').click(); await page.keyboard.type('بانادول 500', { delay: 40 }); await sleep(1000);
let clicks = 0;
await page.locator('#novaRows tr', { hasText: 'بانادول 500 مجم' }).first().click(); clicks++; await sleep(1300);
const o = await ev(`
  const d = document.querySelector(".nova-ic-dialog"); if (!d) return null; const dr = d.getBoundingClientRect();
  const q = d.querySelector(".nx-q"), e = d.querySelector(".nx-e"), qr = q && q.getBoundingClientRect(), er = e && e.getBoundingClientRect();
  const sum = d.querySelector(".nx-sum"), led = d.querySelector("details.nx-led");
  const foot = [...d.querySelectorAll(".nova-ic-foot .btn")].filter(vis).map(b => b.textContent.replace(/\\s+/g, " ").trim());
  const ledTbl = led && led.querySelector("table"), lotTbl = d.querySelector(".nova-ic-sec table");
  const allBtn = [...d.querySelectorAll("button")].filter(vis).map(b => b.textContent.replace(/\\s+/g, " ").trim());
  return { inScreen: dr.left >= 0 && dr.right <= innerWidth && dr.top >= 0 && dr.bottom <= innerHeight, sum: sum ? sum.innerText.replace(/\\s+/g, " ").trim() : null, q: q ? { t: q.textContent.trim(), h: Math.round(qr.height), w: Math.round(qr.width), vis: vis(q) } : null, e: e ? { t: e.textContent.trim(), h: Math.round(er.height), sameRow: Math.abs(er.top + er.height / 2 - (qr.top + qr.height / 2)) <= 4 } : null, ledPresent: !!led, ledOpen: led ? led.open : null, ledTableVisible: ledTbl ? (() => { const r = ledTbl.getBoundingClientRect(); const el = document.elementFromPoint(r.left + r.width / 2, Math.min(innerHeight - 2, r.top + r.height / 2)); return !!el && ledTbl.contains(el); })() : null, foot, allBtn, qFirst: !!(q && sum && (q.compareDocumentPosition(d.querySelector(".nova-ic-sec")) & 4)) };
`);
await shotN('g3-item');
atk(2, 'the window opens whole inside the screen with a summary line: balance + nearest expiry + lots', !!o && o.inScreen && !!o.sum && /الرصيد: 40/.test(o.sum) && /أقرب صلاحية: \d\d\/\d\d/.test(o.sum) && /التشغيلات: 1/.test(o.sum), JSON.stringify(o && o.sum));
atk(2, '«عدّل الكمية» is the main button (≥48px high, wide, green) with «تعديل الصنف» beside it on the same row, both above the lots', !!o && !!o.q && o.q.t === 'عدّل الكمية' && o.q.h >= 48 && o.q.w >= 240 && o.e && o.e.t === 'تعديل الصنف' && o.e.sameRow && o.qFirst, JSON.stringify([o && o.q, o && o.e]));
atk(2, '«تعديل الصنف» is not repeated in the footer (footer = طباعة الكارت + إغلاق) and the word «تسوية» is on no visible button', !!o && !o.foot.some(t => /تعديل الصنف|تسوية/.test(t)) && !o.allBtn.some(t => /تسوية/.test(t)), JSON.stringify([o && o.foot, o && o.allBtn]));
atk(2, 'the movement book is folded under «حركة الصنف ▾»: its table is not visible when the window opens, opens with one press', !!o && o.ledPresent && o.ledOpen === false && o.ledTableVisible === false, JSON.stringify([o && o.ledPresent, o && o.ledOpen, o && o.ledTableVisible]));
await page.locator('.nova-ic-dialog .nx-led > summary').click(); await sleep(400); const lv = await ev('const t = document.querySelector(".nova-ic-dialog .nx-led table"); return t ? vis(t) : null;'); await shotN('g3-ledger');
atk(2, '…and its table shows after the press', lv === true, String(lv)); await page.locator('.nova-ic-dialog .nx-led > summary').click(); await sleep(200);
const ck = await ev(`
  const d = document.querySelector(".nova-ic-dialog"), cb = d.querySelector("input[type=checkbox]"), row = cb.closest(".nx-ctl") || cb.parentNode, note = row.querySelector("input[type=text]"), cr = cb.getBoundingClientRect(), rr = row.getBoundingClientRect(); return { cb: Math.round(cr.width) + "x" + Math.round(cr.height), rowH: Math.round(rr.height), noteVisible: note ? vis(note) : null, noteDisabled: note ? note.disabled : null };
`);
await page.locator('.nova-ic-dialog input[type=checkbox]').click(); await sleep(300); const ck2 = await ev('const n = document.querySelector(".nova-ic-dialog .nx-ctl input[type=text]"); return n ? vis(n) : null;');
atk(2, 'the disabled note box is not shown while «صنف مراقب» is unticked, and appears (enabled) once it is ticked', ck.noteVisible === false && ck2 === true, JSON.stringify([ck, ck2]));
await page.locator('.nova-ic-dialog input[type=checkbox]').click(); await sleep(200);
await page.locator('.nova-ic-dialog .nx-q').click(); clicks++; await sleep(700);
const adj = await ev('const q = document.getElementById("nova-ic-qty"); const t = document.querySelector("#nova-ic-adj-sec h3"); const s = document.getElementById("nova-ic-adj-submit"); return { qty: q ? vis(q) : false, title: t ? t.textContent.trim() : "", submit: s ? s.textContent.trim() : "", foot: [...document.querySelectorAll(".nova-ic-foot .btn")].filter(vis).length };');
await shotN('g3-adjust');
atk(2, 'from the search row to the quantity box: 2 presses (row, «عدّل الكمية»); the form speaks plain words', clicks === 2 && adj.qty && /^عدّل الكمية/.test(adj.title) && /احفظ تعديل الكمية/.test(adj.submit) && !/تسوية/.test(adj.title + adj.submit), JSON.stringify([clicks, adj]));
await page.locator('#nova-ic-qty').fill('1'); await page.locator('#nova-ic-adj-submit').click(); await sleep(1200);
const after = await ev('const s = document.querySelector(".nova-ic-dialog .nx-sum"); const b = document.querySelector("[data-ic-onhand]"); return { sum: s ? s.innerText.replace(/\\s+/g, " ") : null, onhand: b ? b.textContent.trim() : null, banner: (document.querySelector(".nova-ic-banner") || {}).textContent || "" };');
atk(2, 'the quantity change really saves (balance 40 → 39) and the summary follows', /39/.test(after.onhand || '') && /الرصيد: 39/.test(after.sum || ''), JSON.stringify(after));
await page.locator('.nova-ic-dialog .nova-ic-close').click(); await sleep(500);
await page.locator('#novaFilterClear').click().catch(() => {}); await sleep(700);
}
// ---------- 4 every target is 44px or more
if (run(4)) {
if ((await page$()) !== 'products') await goStock('هاني');
await page.locator('#novaFilter').click(); await page.keyboard.type('بانادول', { delay: 40 }); await sleep(900);
const t = await ev(`
  const h = sel => [...document.querySelectorAll(sel)].filter(vis).map(e => Math.round(e.getBoundingClientRect().height));
  const w = sel => [...document.querySelectorAll(sel)].filter(vis).map(e => Math.round(e.getBoundingClientRect().width));
  const rows = h("#novaRows tr").slice(0, 12), sorts = [...document.querySelectorAll(".nova-sort-btn")].filter(vis).map(e => [Math.round(e.getBoundingClientRect().width), Math.round(e.getBoundingClientRect().height)]);
  const one = sel => { const e = document.querySelector(sel); if (!e || !vis(e)) return null; const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; };
  return { rows, sorts, chips: h("#novaStockChips .nova-stock-chip"), clear: one("#novaFilterClear"), mg: one("#nxMgBtn"), add: one("#novaAddProductBtn"), lock: one("#nxApLock"), dup: one("#nxDupBadge"), recv: one(".inv-go-receive"), search: one("#novaFilter") };
`);
const ge = a => a && a.length && a.every(x => x >= 44);
atk(3, 'table rows are ≥44px (first 12 rows)', ge(t.rows), JSON.stringify(t.rows));
atk(3, 'the sort buttons are ≥44px both ways', t.sorts.length >= 3 && t.sorts.every(s => s[0] >= 44 && s[1] >= 44), JSON.stringify(t.sorts));
atk(3, 'filters, «مسح البحث ×», «إدارة المخزون», «+ أضِف صنف», «قفل», the duplicate badge, «استلام طلبية», the search box: all ≥44px', ge(t.chips) && t.clear && t.clear[0] >= 44 && t.clear[1] >= 44 && t.mg[1] >= 44 && t.add[1] >= 44 && t.lock[1] >= 44 && t.dup[1] >= 44 && t.recv[1] >= 44 && t.search[1] >= 44, JSON.stringify(t));
await page.locator('#novaFilterClear').click(); await sleep(500);
await page.locator('#novaRows tr', { hasText: 'بانادول 500 مجم' }).first().click().catch(async () => { await page.locator('#novaFilter').click(); await page.keyboard.type('بانادول 500', { delay: 30 }); await sleep(900); await page.locator('#novaRows tr', { hasText: 'بانادول 500 مجم' }).first().click(); }); await sleep(1200);
const dd = await ev(`
  const d = document.querySelector(".nova-ic-dialog"); if (!d) return null; const r = e => { const b = e.getBoundingClientRect(); return [Math.round(b.width), Math.round(b.height)]; };
  const cb = d.querySelector("input[type=checkbox]"); const row = cb.closest(".nx-ctl") || cb.parentNode; return { close: r(d.querySelector(".nova-ic-close")), cb: r(cb), row: r(row), btns: [...d.querySelectorAll(".btn")].filter(vis).map(b => r(b)[1]), lot: [...d.querySelectorAll("[data-ic-recall]")].filter(vis).map(b => r(b)) };
`);
atk(3, 'the window «×» is 44×44 or more; the «صنف مراقب» box is 24px inside a row ≥44px; every button of the window is ≥44px', !!dd && dd.close[0] >= 44 && dd.close[1] >= 44 && dd.cb[0] >= 24 && dd.cb[1] >= 24 && dd.row[1] >= 44 && dd.btns.every(x => x >= 44) && dd.lot.every(b => b[1] >= 44), JSON.stringify(dd));
await shotN('g4-targets');
await page.locator('.nova-ic-dialog .nova-ic-close').click(); await sleep(400);
await page.locator('#novaFilterClear').click().catch(() => {}); await sleep(500);
}
// ---------- 5 empty filters: a compact card with a working «ابدأ جرد»; no stray line under «الكل»
if (run(5)) {
if ((await page$()) !== 'products') await goStock('هاني');
await page.locator('#novaFilterClear').click().catch(() => {}); await page.locator('[data-stock-filter=all]').click(); await sleep(900);
const stray = await ev('const e = document.querySelector(".nova-prod-panel > .nova-empty"); return e ? vis(e) : false;');
atk(4, 'the «الكل» table has no stray empty-state line under it', stray === false, String(stray));
await page.locator('[data-stock-filter=low]').click(); await sleep(1100);
const lo = await ev('const e = document.querySelector(".nova-prod-panel > .nova-empty.nx-ec"); if (!e || !vis(e)) return null; const r = e.getBoundingClientRect(), b = e.querySelector("button"), br = b.getBoundingClientRect(), p = document.querySelector(".nova-prod-panel").getBoundingClientRect(); return { txt: e.innerText.replace(/\\s+/g, " ").trim(), h: Math.round(r.height), btn: b.textContent.trim(), bh: Math.round(br.height), bw: Math.round(br.width), panelH: Math.round(p.height), fs: parseFloat(getComputedStyle(e.querySelector("span")).fontSize) };');
await shotN('g5-low');
atk(4, '«نواقص 0»: one compact card (≤200px) says «مفيش نواقص مؤكدة لسه — الرصيد مش محسوب لمعظم الأصناف» in plain readable type (≥16px)', !!lo && lo.h <= 200 && /^مفيش نواقص مؤكدة لسه — الرصيد مش محسوب لمعظم الأصناف/.test(lo.txt) && lo.fs >= 16, JSON.stringify(lo));
atk(4, '…with a «ابدأ جرد» button ≥44px; the table panel is the size of its content (no empty white screen)', !!lo && lo.btn === 'ابدأ جرد' && lo.bh >= 44 && lo.panelH <= 400, JSON.stringify([lo && lo.btn, lo && lo.bh, lo && lo.panelH]));
await page.locator('.nx-ec button').click(); await sleep(1200);
const cnt = await ev('const s = document.getElementById("novaStockCount"); return { on: !!s && vis(s), btn: s ? [...s.querySelectorAll("button")].filter(vis).map(b => b.textContent.trim()) : [] };');
atk(4, 'the button works: the count page opens with «ابدأ جرد جديد»', cnt.on && cnt.btn.some(t => /ابدأ جرد جديد/.test(t)), JSON.stringify(cnt));
await page.getByRole('button', { name: /رجوع/ }).first().click().catch(() => {}); await sleep(900);
await page.locator('[data-stock-filter=near]').click(); await sleep(1000);
const ne = await ev('const e = document.querySelector(".nova-prod-panel > .nova-empty.nx-ec"); const rows = document.querySelectorAll("#novaRows tr").length; return e && vis(e) ? e.innerText.replace(/\\s+/g, " ").trim() : "rows:" + rows;');
atk(4, '«قريب الانتهاء» and «مراقب» follow the same rule when they are empty (the near-expiry filter here has real rows, so it shows them; «مراقب» is empty and shows the card)', /^rows:\d+/.test(ne) || /قريبة الانتهاء/.test(ne), ne);
await page.locator('[data-stock-filter=controlled]').click(); await sleep(1000);
const co = await ev('const e = document.querySelector(".nova-prod-panel > .nova-empty.nx-ec"); return e && vis(e) ? { t: e.innerText.replace(/\\s+/g, " ").trim(), h: Math.round(e.getBoundingClientRect().height), b: Math.round(e.querySelector("button").getBoundingClientRect().height) } : null;');
atk(4, '«مراقب 0»: the same card (≤200px) with a ≥44px «ابدأ جرد»', !!co && co.h <= 200 && co.b >= 44, JSON.stringify(co));
await page.locator('[data-stock-filter=all]').click(); await sleep(800);
}
// ---------- 6 no dead strips: side card packed at the top, small result lists the size of their content, the count page filled
if (run(6)) {
if ((await page$()) !== 'products') await goStock('hani'.length ? 'هاني' : '');
await page.locator('#novaFilterClear').click().catch(() => {}); await page.locator('[data-stock-filter=all]').click(); await sleep(800);
const rail = await ev(`
  const rl = document.querySelector(".inv-rail"), rr = rl.getBoundingClientRect(), kids = [...rl.children].filter(vis).map(k => { const r = k.getBoundingClientRect(); return { n: k.id || k.className, t: r.top, b: r.bottom }; });
  let maxGap = 0; for (let i = 1; i < kids.length; i++) maxGap = Math.max(maxGap, kids[i].t - kids[i - 1].b);
  const add = document.getElementById("novaAddProductBtn").getBoundingClientRect(), mg = document.getElementById("nxMgBtn").getBoundingClientRect();
  return { top: Math.round(rr.top), bottom: Math.round(rr.bottom), h: Math.round(rr.height), maxGap: Math.round(maxGap), tail: Math.round(rr.bottom - kids[kids.length - 1].b), addGap: Math.round(add.top - mg.bottom), addInView: add.bottom <= innerHeight };
`);
atk(5, 'the side card is packed at the top: no gap between its blocks above 24px, «+ أضِف صنف» sits right under «إدارة المخزون» (gap ≤24px), nothing stuck to the screen bottom', rail.maxGap <= 24 && rail.addGap <= 24 && rail.tail <= 24 && rail.addInView, JSON.stringify(rail));
await page.locator('#novaFilter').click(); await page.keyboard.type('سيتامول', { delay: 40 }); await sleep(1000);
const few = await ev(`
  const p = document.querySelector(".nova-prod-panel"), pr = p.getBoundingClientRect(), rows = [...document.querySelectorAll("#novaRows tr")], last = rows[rows.length - 1].getBoundingClientRect();
  return { rows: rows.length, gap: Math.round(pr.bottom - last.bottom), panelH: Math.round(pr.height) };
`);
await shotN('g6-few');
atk(5, `a short result list (${few.rows} rows) leaves no empty white strip under its last row (≤160px)`, few.rows >= 1 && few.gap <= 160, JSON.stringify(few));
await page.locator('#novaFilterClear').click(); await sleep(500);
await page.locator('#nxMgBtn').click(); await sleep(300); await page.locator('[data-inv-tool=novaStockCount]').click(); await sleep(1300);
const cn = await ev(`
  const s = document.getElementById("novaStockCount"), r = s.getBoundingClientRect(), kids = [...s.children].filter(vis).map(k => { const b = k.getBoundingClientRect(); return { n: k.className, t: b.top, b: b.bottom }; });
  let maxGap = 0; for (let i = 1; i < kids.length; i++) maxGap = Math.max(maxGap, kids[i].t - kids[i - 1].b);
  const steps = s.querySelector(".nx-steps"), sr = steps ? steps.getBoundingClientRect() : null, stepKids = steps ? [...steps.children].map(k => k.getBoundingClientRect()) : [];
  const inner = sr ? Math.max(stepKids[0].top - sr.top, sr.bottom - stepKids[stepKids.length - 1].bottom) : 0;
  const ls = [...s.querySelectorAll(".nx-ls > div")].map(d => d.innerText.replace(/\\s+/g, " ").trim());
  return { cx: Math.round((r.left + r.right) / 2), W: innerWidth, top: Math.round(r.top), bottom: Math.round(r.bottom), H: innerHeight, maxGap: Math.round(maxGap), innerEmpty: Math.round(inner), tail: Math.round(r.bottom - kids[kids.length - 1].b), ls, startH: Math.round(s.querySelector(".nsc-btn").getBoundingClientRect().height) };
`);
await shotN('g6-count');
atk(5, 'the count card is centred on the screen and filled: a last-count summary (3 tiles) + the 3 steps; no empty strip inside it above 160px; the card ends near the bottom of the screen', Math.abs(cn.cx - cn.W / 2) <= 3 && cn.ls.length === 3 && cn.maxGap <= 160 && cn.innerEmpty <= 160 && cn.tail <= 160 && cn.H - cn.bottom <= 160, JSON.stringify(cn));
atk(5, '«ابدأ جرد جديد» is ≥44px', cn.startH >= 44, String(cn.startH));
await page.getByRole('button', { name: /رجوع/ }).first().click().catch(() => {}); await sleep(900);
}
// ---------- 7 every icon has its name; the duplicate warning is a visible badge; menus cover no data row
if (run(7)) {
if ((await page$()) !== 'products') await goStock('هاني');
await page.locator('#novaFilterClear').click().catch(() => {}); await sleep(400);
const nm = await ev(`
  const v = document.getElementById("novaPageView");
  const bad = [...v.querySelectorAll("button, a[href], summary, [role=button]")].filter(vis).filter(e => !e.closest("#novaRows")).filter(e => { const t = (e.innerText || "").replace(/\\s+/g, "").replace(/[×⋯←→▾▴⚠]/g, ""); const a = e.getAttribute("aria-label") || e.getAttribute("title") || ""; return !t && !a.trim(); }).map(e => e.outerHTML.slice(0, 80));
  const iconOnly = [...v.querySelectorAll("button, a[href], summary")].filter(vis).filter(e => !e.closest("#novaRows")).filter(e => { const t = (e.innerText || "").replace(/\\s+/g, "").replace(/[⚠←→▾▴]/g, ""); return t.length <= 1; }).map(e => (e.innerText || "").trim() + "|" + (e.getAttribute("aria-label") || ""));
  const more = [...document.querySelectorAll(".nova-inv-more, .nova-inv-more > summary")].some(vis);
  const b = document.getElementById("nxDupBadge"), r = b ? b.getBoundingClientRect() : null, dn = document.querySelector("#novaDupes summary b");
  const mg = document.querySelector(".inv-rail .inv-mg"), mgv = mg ? vis(mg) : false, orange = [...document.querySelectorAll(".inv-n")].some(vis);
  return { bad, iconOnly, more, badge: b ? { txt: b.innerText.replace(/\\s+/g, " ").trim(), vis: vis(b), top: Math.round(r.top), h: Math.round(r.height) } : null, dn: dn ? dn.textContent.trim() : null, menuOpen: mgv, orange };
`);
atk(6, 'no icon-only button without a name (every visible control has text or an aria-label), no unexplained «⋯» with an orange number', nm.bad.length === 0 && !nm.more && !nm.orange, JSON.stringify([nm.bad, nm.iconOnly, nm.more, nm.orange]));
atk(6, 'the duplicate warning is a visible badge beside the search (without opening any menu) and carries the count', !!nm.badge && nm.badge.vis && !nm.menuOpen && new RegExp('مكرر محتمل ' + nm.dn).test(nm.badge.txt) && nm.badge.h >= 44, JSON.stringify([nm.badge, nm.dn, nm.menuOpen]));
await page.locator('#nxDupBadge').click(); await sleep(500);
const dm = await ev('const m = document.getElementById("nxDupModal"); if (!m || m.hidden) return null; return { groups: m.querySelectorAll(".nx-dg").length, close: Math.round(m.querySelector(".nx-dx").getBoundingClientRect().height), txt: m.innerText.replace(/\\s+/g, " ").slice(0, 80) };');
await shotN('g7-dup');
atk(6, 'pressing the badge shows the duplicate groups (review only) with a ≥44px «إغلاق»', !!dm && dm.groups >= 1 && dm.close >= 44, JSON.stringify(dm));
await page.locator('#nxDupModal .nx-dx').click(); await sleep(300);
const gone = await ev('const m = document.getElementById("nxDupModal"); return !m || m.hidden;');
atk(6, '…and it closes', gone === true, String(gone));
await page.locator('#nxMgBtn').click(); await sleep(300); await page.locator('#nxMgDup').click(); await sleep(400);
const dm2 = await ev('const m = document.getElementById("nxDupModal"); return m && !m.hidden;');
atk(6, 'the «مراجعة المكرر المحتمل» item of the management menu opens the same review', dm2 === true, String(dm2));
await page.locator('#nxDupModal .nx-dx').click(); await sleep(300);
}
// ---------- 9 a calm table: matched part bold (not a yellow block), narrow quiet barcode, readable «تشغيلة»
if (run(9)) {
if ((await page$()) !== 'products') await goStock('هاني');
await page.locator('#novaFilter').click(); await page.keyboard.type('بانادول', { delay: 40 }); await sleep(1100);
const c = await ev(`
  const marks = [...document.querySelectorAll("#novaRows .nova-hl")], m0 = marks[0], mc = m0 ? getComputedStyle(m0) : null;
  const yellow = [...document.querySelectorAll("#novaRows *")].filter(e => { const b = getComputedStyle(e).backgroundColor.match(/[\\d.]+/g); if (!b) return false; const [r, g, bl] = b.map(Number), a = b.length > 3 ? b[3] : 1; return a > 0.12 && r > 150 && g > 110 && bl < 120 && r - bl > 80; }).length;
  const bar = [...document.querySelectorAll("#novaRows td.pc-bar")].filter(vis), bw = bar.map(x => Math.round(x.getBoundingClientRect().width)), bs = bar.length ? getComputedStyle(bar[0]) : null;
  const tr0 = document.querySelector("#novaRows tr"), nameCell = tr0.querySelector(".pc-name"), nr = nameCell.getBoundingClientRect(), tb = document.querySelector(".nova-prod-panel table").getBoundingClientRect();
  return { marks: marks.length, bg: mc && mc.backgroundColor, fw: mc && mc.fontWeight, yellow, bw: Math.max.apply(null, bw), bfs: bs && parseFloat(bs.fontSize), bcol: bs && bs.color, nameShare: Math.round(nr.width / tb.width * 100) };
`);
await shotN('g9-search');
atk(8, 'the matched part of «بانادول» is bold on a clear background (no yellow block) and there is no yellow-filled element in any of the rows', c.marks >= 10 && /rgba\(0, 0, 0, 0\)|transparent/.test(c.bg) && +c.fw >= 700 && c.yellow === 0, JSON.stringify(c));
atk(8, 'the barcode column is narrow (≤150px) and quiet (13px, grey)', c.bw <= 150 && c.bfs <= 13.5 && !/rgb\(29, 29, 31\)/.test(c.bcol), JSON.stringify([c.bw, c.bfs, c.bcol]));
await page.locator('#novaFilterClear').click(); await sleep(700);
const lt = await ev(`
  const e = [...document.querySelectorAll("#novaRows .nova-muted[data-lot-count]")].filter(vis)[0]; if (!e) return null; const cs = getComputedStyle(e), bg = getComputedStyle(e.closest("td")).backgroundColor;
  const lum = c => { const [r, g, b] = c.match(/[\\d.]+/g).slice(0, 3).map(Number).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const fg = lum(cs.color), bgc = /rgba\\(0, 0, 0, 0\\)/.test(bg) ? lum("rgb(255,255,255)") : lum(bg);
  return { txt: e.textContent.trim(), fs: parseFloat(cs.fontSize), ratio: Math.round((Math.max(fg, bgc) + 0.05) / (Math.min(fg, bgc) + 0.05) * 10) / 10 };
`);
await shotN('g9-table');
atk(8, '«تشغيلة» is ≥12px with contrast ≥4.5:1', !!lt && lt.fs >= 12 && lt.ratio >= 4.5, JSON.stringify(lt));
}
// ---------- 8 one approval per shift; the approver's name is on the side with «قفل»
if (run(8)) {
await goSale(); await page.evaluate(() => window.__nxK && window.__nxK.lock()); await sleep(300);
const a1 = await goStock('هاني');
const chip = () => ev('const c = document.getElementById("nxAp"); const b = document.getElementById("nxApLock"); return { txt: c && vis(c) ? c.innerText.replace(/\\s+/g, " ").trim() : null, lockH: b && vis(b) ? Math.round(b.getBoundingClientRect().height) : null };');
const c1 = await chip();
atk(7, 'the FIRST entry asks for the approver\'s name; then the side card shows «معتمد: هاني» with a ≥44px «قفل»', a1 === 'asked' && /معتمد: هاني/.test(c1.txt || '') && c1.lockH >= 44, JSON.stringify([a1, c1]));
await shotN('g8-chip');
await goSale();
const blindSale = await page.evaluate(() => window.__nxK.blind());
const t0 = Date.now(); const a2 = await goStock(null); const dt = Date.now() - t0; const c2 = await chip(); const pg2 = await page$();
atk(7, 'a second entry in the same shift opens at once (no name window) and the name is still on the side', a2 === 'direct' && pg2 === 'products' && /معتمد: هاني/.test(c2.txt || ''), JSON.stringify([a2, pg2, c2, dt + 'ms']));
atk(7, 'the sale screen itself stays locked for owner-only actions (the approval is for the owner screens only)', blindSale === true, String(blindSale));
await page.locator('#nxApLock').click(); await sleep(900);
const afterLock = await page.evaluate(() => ({ pg: document.body.dataset.activePage, sh: window.__nxK.sess().shAp, st: sessionStorage.getItem('nx-shift-ap') }));
const a3 = await goStock(null);
atk(7, '«قفل» cancels the approval at once (back on the sale screen, nothing stored) and the next entry asks again', afterLock.pg === 'sale' && !afterLock.sh && !afterLock.st && a3 === 'asked', JSON.stringify([afterLock, a3]));
await page.locator('#novaSaUser').fill('هاني'); await page.getByRole('button', { name: 'موافقة' }).first().click(); await sleep(2000);
await goSale();
await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('nova-rx-shift-v1') || '{}'); s.closedAt = Date.now() + 5; localStorage.setItem('nova-rx-shift-v1', JSON.stringify(s)); });
const a4 = await goStock(null);
atk(7, 'a closed shift ends the approval (the next entry asks again)', a4 === 'asked', a4);
await page.getByRole('button', { name: /إلغاء/ }).first().click().catch(() => {}); await sleep(400);
}
const pts = A9.map(a => a.length > 0 && a.every(Boolean)); const passed = pts.filter(Boolean).length;
const base = errors.length === 0; if (!base) console.log('PAGE ERRORS: ' + errors.slice(0, 5).join(' | '));
console.log('RUBRIC (own, not independent): an item passes only when ALL its asserts hold; 9 items + a clean console.');
console.log(`الفان بوي R42 (شاشة المخزون) at ${W}x${H}: items ${passed}/9 [${pts.map(Number).join(',')}] counts [${A9.map(a => a.length).join(',')}] console ${base ? 'clean' : 'ERRORS'}`);
await browser.close(); if ((!ONLY.length && passed < 9) || !base) { console.log('FANBOY R42 FAILED'); process.exit(1); } console.log(`FANBOY R42 all items pass at ${W}x${H}`);
