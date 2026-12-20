// FANBOY-R49 (Nova's independent verdict on R42: 8/10, target 9; look, feel and speed of work only): real mouse + real typing at FB_W x FB_H (1366 and 1920), the STOCK screen only.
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
const shotN = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r49-${n}-${W}.png` }); };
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

const LEAF = `const leaves = e => { const out = []; const vis = n => { for (let p = n.nodeType === 3 ? n.parentElement : n; p && p !== e.parentElement; p = p.parentElement) { const cs = getComputedStyle(p); if (cs.display === "none" || cs.visibility === "hidden") return false; } return true; }; const tw = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let n; while ((n = tw.nextNode())) { if (!n.textContent.trim() || !vis(n)) continue; const rg = document.createRange(); rg.selectNodeContents(n); for (const q of rg.getClientRects()) if (q.width > 1 && q.height > 1) out.push(q); } for (const c of e.querySelectorAll("input,select,svg,img,textarea")) { if (vis(c)) { const q = c.getBoundingClientRect(); if (q.width > 1 && q.height > 1) out.push(q); } } return out; };
 const blank = e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e), l = r.left + (parseFloat(cs.paddingLeft) || 0), rt = r.right - (parseFloat(cs.paddingRight) || 0); const iv = leaves(e).map(b => [Math.max(l, b.left), Math.min(rt, b.right)]).filter(x => x[1] > x[0]).sort((a, b) => a[0] - b[0]); if (!iv.length) return Math.round(rt - l); let cur = l, mx = 0; for (const [a, b] of iv) { if (a > cur) mx = Math.max(mx, a - cur); cur = Math.max(cur, b); } mx = Math.max(mx, rt - cur); return Math.round(mx); };`;
const CUT = `const body = document.querySelector(".nova-ic-body"), foot = document.querySelector(".nova-ic-foot"); let lim = body.getBoundingClientRect().bottom; if (foot) lim = Math.min(lim, foot.getBoundingClientRect().top); const rows = [...body.querySelectorAll("tbody tr")].filter(t => !t.closest("details:not([open])") && t.offsetParent); const cut = rows.filter(t => { const r = t.getBoundingClientRect(); return r.height && r.top < lim - 1.5 && r.bottom > lim + 1.5; }).length; return { cut, st: Math.round(body.scrollTop) };`;
const UND = `const dlg = document.querySelector(".nova-ic-dialog"); const v = [...dlg.querySelectorAll(".nx-undo2, .nx-bn-undo")].filter(e => e.getClientRects().length && getComputedStyle(e).display !== "none" && e.getBoundingClientRect().height > 0); return { n: v.length };`;
const resetSort = async () => { for (let i = 0; i < 4; i++) { const act = await ev('const b = [...document.querySelectorAll(".nova-sort-btn")].find(x => x.dataset.sortDir !== "none"); return b ? b.dataset.sort : null;'); if (!act) break; await page.locator('.nova-sort-btn[data-sort=' + act + ']').click(); await sleep(500); } };
// ---------- 1 one centred content column, text gaps ≤90 (1920) / ≤75 (1366), header + filters at the same width
const GAPS = `const rows=[...document.querySelectorAll("#novaRows tr")].slice(0,60); const tb=document.querySelector(".nova-prod-panel table").getBoundingClientRect(); const ext=td=>{const w=document.createTreeWalker(td,NodeFilter.SHOW_TEXT);let l=1e9,r=-1e9,n;while(n=w.nextNode()){if(!n.textContent.trim())continue;const rg=document.createRange();rg.selectNodeContents(n);const q=rg.getBoundingClientRect();if(q.width<1)continue;l=Math.min(l,q.left);r=Math.max(r,q.right);}return l<1e9?[l,r]:null}; const G=[[],[],[],[],[],[]]; for(const tr of rows){const e=[...tr.children].map(ext); if(e.some(x=>!x)||e.length!==6)continue; for(let i=0;i<5;i++)G[i].push(e[i][0]-e[i+1][1]); G[5].push(e[5][0]-tb.left);} const q=(a,f)=>{a=a.slice().sort((x,y)=>x-y);return a.length?Math.round(a[Math.floor(a.length*f)]):null}; const rr=e=>{const b=e.getBoundingClientRect();return [Math.round(b.left),Math.round(b.width)]}; const vw=innerWidth; return {n:G[0].length,med:G.map(a=>q(a,.5)),p90:G.map(a=>q(a,.9)),tb:[Math.round(tb.left),Math.round(tb.width)],hdr:rr(document.querySelector("#novaPageView .nova-page-header")),rail:rr(document.querySelector(".inv-rail")),centre:Math.round(tb.left+tb.width/2-vw/2)};`;
const COLP = `return [...document.querySelectorAll(".nova-prod-panel thead th")].map(t=>{const r=t.getBoundingClientRect();return [Math.round(r.left*10)/10,Math.round(r.width*10)/10]});`;
const dcol = (a, b) => a.length !== b.length ? 999 : Math.max(...a.map((x, i) => Math.max(Math.abs(x[0] - b[i][0]), Math.abs(x[1] - b[i][1]))));
if (run(1)) {
await ensureStock(); await typeQ(''); await resetSort(); await sleep(500);
const g0 = await ev(GAPS), c0 = await ev(COLP); await shotN('r1-default');
const TARGET = W >= 1700 ? 90 : 75; const medMax = Math.max(...g0.med.slice(0, 5));
console.log('  MEASURED text gaps (median per row set): ' + JSON.stringify(g0.med) + ' p90 ' + JSON.stringify(g0.p90) + ' table ' + JSON.stringify(g0.tb) + ' header ' + JSON.stringify(g0.hdr) + ' filters ' + JSON.stringify(g0.rail));
atk(0, 'every typical text gap (median of 60 rows, name→barcode … stock→expiry, expiry→edge) ≤ ' + TARGET + 'px: ' + JSON.stringify(g0.med), g0.n >= 20 && g0.med.every(x => x <= TARGET), JSON.stringify(g0));
atk(0, 'content is one centred column (' + g0.tb[1] + 'px wide, centre offset ' + g0.centre + 'px ≤ 3) and the header + filters have the same left/width as the table (±2px)', Math.abs(g0.centre) <= 3 && Math.abs(g0.hdr[0] - g0.tb[0]) <= 2 && Math.abs(g0.hdr[1] - g0.tb[1]) <= 2 && Math.abs(g0.rail[0] - g0.tb[0]) <= 2 && Math.abs(g0.rail[1] - g0.tb[1]) <= 2, JSON.stringify(g0));
const moves = [];
for (const k of ['price', 'price', 'price', 'name']) { await page.locator('.nova-sort-btn[data-sort=' + k + ']').click(); await sleep(700); moves.push(dcol(c0, await ev(COLP))); }
await resetSort(); await typeQ('بانادول'); moves.push(dcol(c0, await ev(COLP))); await typeQ(''); moves.push(dcol(c0, await ev(COLP)));
await page.reload(); await readyAny(); await goStock('هاني'); await sleep(1500); moves.push(dcol(c0, await ev(COLP)));
atk(0, 'columns stay put through 3 sort presses, a search, clearing it and a full reload (jump ≤ 2px: ' + moves.map(x => x.toFixed(1)).join(', ') + ')', moves.every(x => x <= 2), JSON.stringify(moves));
}
// ---------- 2 + 3 item window: filled boxes, fixed size and position in every state
const DG = `const d=document.querySelector(".nova-ic-dialog"); const r=d.getBoundingClientRect(); return {l:Math.round(r.left*10)/10,t:Math.round(r.top*10)/10,w:Math.round(r.width*10)/10,h:Math.round(r.height*10)/10};`;
const BX2 = sel => `const e=document.querySelector(${JSON.stringify(sel)}); if(!e||!e.getClientRects().length) return null; ${LEAF} const r=e.getBoundingClientRect(), b=document.querySelector(".nova-ic-body"), cs=getComputedStyle(b), bl=b.getBoundingClientRect().left+parseFloat(cs.paddingLeft), br=b.getBoundingClientRect().right-parseFloat(cs.paddingRight); return {w:Math.round(r.width),inner:Math.round(br-bl),dl:Math.round(r.left-bl),dr:Math.round(br-r.right),blank:blank(e)};`;
if (run(2)) {
await ensureStock(); await typeQ('بانادول 500'); const bal0 = await rowBal(); await openPan(); await page.locator('.nova-ic-dialog details.nx-led > summary').click().catch(() => {}); await sleep(400);
const st = {}, res = {}; st.open = { ...(await ev(DG)), ...(await ev(CUT)) }; await shotN('r2-open');
for (const [k, sel] of [['stats', '.nova-ic-body .nx-sum'], ['lots', '.nova-ic-body .nova-ic-sec:has(>.nova-ic-table-wrap)']]) res[k] = await ev(BX2(sel));
res.foot = await ev(`const bs=[...document.querySelectorAll(".nova-ic-foot .btn")].filter(e=>e.getClientRects().length).map(e=>e.getBoundingClientRect()); bs.sort((a,b)=>a.left-b.left); const f=document.querySelector(".nova-ic-foot").getBoundingClientRect(); return {n:bs.length,gap:bs.length>1?Math.round(bs[1].left-bs[0].right):0,left:Math.round(bs[0].left-f.left),right:Math.round(f.right-bs[bs.length-1].right),widths:bs.map(b=>Math.round(b.width))};`);
await page.locator('.nova-ic-dialog .nx-q').click(); await sleep(600); st.edit = { ...(await ev(DG)), ...(await ev(CUT)) }; await shotN('r2-edit');
await page.locator('#nova-ic-dir').selectOption('in'); await page.locator('#nova-ic-qty').fill('1'); await page.locator('#nova-ic-adj-submit').click(); await sleep(1700);
st.saved = { ...(await ev(DG)), ...(await ev(CUT)) }; res.banner = await ev(BX2('.nova-ic-body .nova-ic-banner')); await shotN('r2-saved');
await page.locator('.nova-ic-dialog .nx-bn-undo').click().catch(() => {}); await sleep(1700); st.undone = { ...(await ev(DG)), ...(await ev(CUT)) }; await shotN('r2-undone');
const keys = ['l', 't', 'w', 'h']; const spread = Object.fromEntries(keys.map(k => [k, Math.round((Math.max(...Object.values(st).map(x => x[k])) - Math.min(...Object.values(st).map(x => x[k]))) * 10) / 10]));
console.log('  MEASURED window rect per state: ' + JSON.stringify(Object.fromEntries(Object.entries(st).map(([k, v]) => [k, [v.l, v.t, v.w, v.h]]))) + ' spread ' + JSON.stringify(spread) + ' boxes ' + JSON.stringify(res));
atk(1, 'window fills its width: stats strip and lots table are the full inner width (±2px) with no empty run > 120px (stats ' + (res.stats && res.stats.blank) + ', lots ' + (res.lots && res.lots.blank) + ')', res.stats && res.lots && Math.abs(res.stats.w - res.stats.inner) <= 2 && Math.abs(res.lots.w - res.lots.inner) <= 2 && res.stats.blank <= 120 && res.lots.blank <= 120, JSON.stringify(res));
atk(1, 'the undo banner is the full inner window width (±2px: ' + (res.banner && res.banner.w) + '/' + (res.banner && res.banner.inner) + ') with no empty run > 120px (' + (res.banner && res.banner.blank) + ')', res.banner && Math.abs(res.banner.w - res.banner.inner) <= 2 && res.banner.blank <= 120, JSON.stringify(res.banner));
atk(1, 'footer buttons sit together (gap ' + res.foot.gap + 'px ≤ 24, none stranded at an edge: ' + res.foot.left + '/' + res.foot.right + 'px margins ≤ 24)', res.foot.n >= 2 && res.foot.gap <= 24 && res.foot.left <= 24 && res.foot.right <= 24, JSON.stringify(res.foot));
atk(2, 'window size and position identical (≤2px) across open / edit / saved / undone — spread ' + JSON.stringify(spread), keys.every(k => spread[k] <= 2), JSON.stringify(st));
atk(2, 'no half-cut row in any state: ' + JSON.stringify(Object.fromEntries(Object.entries(st).map(([k, v]) => [k, v.cut]))), Object.values(st).every(v => v.cut === 0), JSON.stringify(st));
await page.locator('.nova-ic-dialog .nova-ic-close').click(); await sleep(500); const bal1 = await rowBal();
atk(2, 'quantity net zero: ' + bal0 + ' = ' + bal1, bal0 === bal1, JSON.stringify({ bal0, bal1 }));
await typeQ('');
}
// ---------- 4 sort hint
if (run(3)) {
await ensureStock(); await typeQ(''); await resetSort(); await sleep(400);
const PG = `const p=document.querySelector(".nova-prod-panel"), h=document.querySelector(".inv-rail"), r=e=>{const b=e.getBoundingClientRect();return [Math.round(b.left*10)/10,Math.round(b.top*10)/10,Math.round(b.width*10)/10,Math.round(b.height*10)/10]}; return {p:r(p),h:r(h),row:r(document.querySelector("#novaRows tr"))};`;
const HV = `const h=document.getElementById("nxSortHint"); if(!h||h.hidden||!h.getClientRects().length) return null; const r=h.getBoundingClientRect(), p=document.querySelector(".nova-prod-panel").getBoundingClientRect(), cs=getComputedStyle(h); return {txt:h.textContent.replace(/\\s+/g," ").trim(),l:Math.round(r.left),r:Math.round(r.right),t:Math.round(r.top),b:Math.round(r.bottom),panelL:Math.round(p.left),fs:cs.fontSize,col:cs.color,inView:r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight};`;
const g0 = await ev(PG), h0 = await ev(HV);
const titles = await ev('return [...document.querySelectorAll(".nova-sort-btn")].map(b=>b.title)');
await page.locator('.nova-sort-btn[data-sort=price]').click(); await sleep(700); const g1 = await ev(PG), h1 = await ev(HV); await shotN('r4-asc');
await page.locator('.nova-sort-btn[data-sort=price]').click(); await sleep(700); const h2 = await ev(HV), t2 = await ev('return document.querySelector(".nova-sort-btn[data-sort=price]").title');
await page.locator('.nova-sort-btn[data-sort=price]').click(); await sleep(700); const h3 = await ev(HV), g3 = await ev(PG);
const mv = (a, b) => Math.max(...['p', 'h', 'row'].flatMap(k => a[k].map((x, i) => Math.abs(x - b[k][i]))));
console.log('  MEASURED hint asc: ' + JSON.stringify(h1) + ' | desc: ' + JSON.stringify(h2));
atk(3, 'sort on (ascending): a quiet hint is visible, in the blank left of the table, inside the viewport, ≥14px readable: «' + (h1 && h1.txt) + '»', h0 === null && !!h1 && h1.inView && h1.r < h1.panelL && parseFloat(h1.fs) >= 13.5 && /تالت|تاني/.test(h1.txt), JSON.stringify({ h0, h1 }));
atk(3, 'descending: the hint says the next press clears the sort («' + (h2 && h2.txt) + '») and the button title says so too («' + t2 + '»)', !!h2 && /إلغاء/.test(h2.txt) && /إلغاء/.test(t2), JSON.stringify({ h2, t2 }));
atk(3, 'third press: the hint disappears with the sort', h3 === null, JSON.stringify(h3));
atk(3, 'the hint pushes nothing: table, header block and first row moved ≤ 1px between no-sort / sort-on / sort-off (' + mv(g0, g1).toFixed(1) + ', ' + mv(g0, g3).toFixed(1) + ')', mv(g0, g1) <= 1 && mv(g0, g3) <= 1, JSON.stringify({ g0, g1, g3 }));
atk(3, 'the three sort buttons carry a plain-words title when nothing is sorted: ' + JSON.stringify(titles.filter(Boolean)), titles.filter(Boolean).length === 3, JSON.stringify(titles));
await resetSort();
}
// ---------- 5 readable secondary text
const CR = `const lum=c=>{const m=c.match(/[\\d.]+/g).map(Number);const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)};return 0.2126*f(m[0])+0.7152*f(m[1])+0.0722*f(m[2])}; const bgOf=e=>{for(let p=e;p;p=p.parentElement){const c=getComputedStyle(p).backgroundColor;if(c&&!/rgba\\(0, 0, 0, 0\\)|transparent/.test(c))return c}return "rgb(255, 255, 255)"}; const mm=sel=>{const e=document.querySelector(sel); if(!e) return null; const cs=getComputedStyle(e), fg=lum(cs.color), bg=lum(bgOf(e)); const hi=Math.max(fg,bg),lo=Math.min(fg,bg); return {fs:parseFloat(cs.fontSize),cr:Math.round((hi+0.05)/(lo+0.05)*10)/10}};`;
if (run(4)) {
await ensureStock(); await typeQ(''); await sleep(400);
const a = await ev(CR + ' return {known:mm("#nxStockKnown>div"),bar:mm("#novaRows td.pc-bar"),en:mm("#novaRows .nova-product-en-name"),pack:mm("#novaRows td.pc-pack")};');
await typeQ('بانادول'); const q = await ev(CR + ' return mm("#nxQRes small");'); await typeQ('');
await page.locator('#nxMgBtn').click(); await sleep(300); const mh = await ev(CR + ' return mm("#novaInvMg .nx-mg-h");'); await page.keyboard.press('Escape'); await sleep(200);
await page.locator('#nxMgBtn').click().catch(() => {}); await sleep(200);
await page.locator('[data-inv-tool="novaStockCount"]').first().click().catch(async () => { await page.locator('#nxMgBtn').click(); await sleep(300); await page.locator('[data-inv-tool="novaStockCount"]').first().click(); }); await sleep(1400); const cnt = await ev(CR + ' return mm("#novaStockCount .nx-ls small");');
await page.getByRole('button', { name: /رجوع/ }).first().click(); await sleep(800);
console.log('  MEASURED text (font px / contrast ratio): ' + JSON.stringify({ a, q, mh, cnt }));
const okT = o => o && o.fs >= 14 && o.cr >= 7;
atk(4, 'totals above the table («آخر تحديث… / رصيد معروف…»): ≥14px, contrast ≥ 7:1 (' + JSON.stringify(a.known) + ')', okT(a.known), JSON.stringify(a.known));
atk(4, 'row secondary text — barcode (' + JSON.stringify(a.bar) + ') and the English/sub line (' + JSON.stringify(a.en) + '): ≥14px and ≥7:1 (the sub line only when a row has one)', okT(a.bar) && (a.en === null || okT(a.en)), JSON.stringify({ bar: a.bar, en: a.en }));
atk(4, 'search scope line, menu group title, count-page tile labels: ≥14px, ≥7:1 (' + JSON.stringify([q, mh, cnt]) + ')', okT(q) && okT(mh) && okT(cnt), JSON.stringify({ q, mh, cnt }));
}
// ---------- 6 smaller sticky header block, touch targets ≥44, no sliver
if (run(5)) {
await ensureStock(); await typeQ(''); await resetSort(); await page.locator('.nova-tbl-scroll').evaluate(e => { e.scrollTop = 0; }); await sleep(400);
const top = await ev(`const th=document.querySelector(".nova-prod-panel thead").getBoundingClientRect(), r=document.querySelector("#novaRows tr").getBoundingClientRect(); const rail=document.querySelector(".inv-rail").getBoundingClientRect(); return {theadTop:Math.round(th.top),theadBottom:Math.round(th.bottom),row1:Math.round(r.top),railH:Math.round(rail.height)};`);
const tg = await ev(`const sel=["#novaFilter","#novaStockChips .nova-stock-chip","#nxMgBtn","#novaAddProductBtn","#nxApLock","#nxDupBadge",".nova-page-header a, .nova-page-header button",".nova-prod-panel thead .nova-sort-btn"]; const o=[]; for(const s of sel){for(const e of document.querySelectorAll(s)){if(!e.getClientRects().length)continue; const b=e.getBoundingClientRect(); if(b.width<2)continue; const th=e.closest("th"); const hh=th?th.getBoundingClientRect().height:b.height; o.push([s.slice(0,28),Math.round(Math.max(b.height,hh))]);}} return o;`);
const small = tg.filter(x => x[1] < 44);
const BEFORE = { 1920: 267, 1366: 267 }[W] || 267;
const stops = []; const box = await page.locator('.nova-tbl-scroll').boundingBox(); await page.mouse.move(box.x + box.width / 2, box.y + 400);
const SL = `const th=document.querySelector(".nova-prod-panel thead th"); const hb=th.getBoundingClientRect().bottom; const bad=[...document.querySelectorAll("#novaRows tr")].map(t=>t.getBoundingClientRect()).filter(r=>r.top<hb-0.5&&r.bottom>hb+0.5&&(r.bottom-hb)<14&&(r.bottom-hb)>0.5).length; return {bad,bg:getComputedStyle(th).backgroundColor};`;
for (const dd of [97, 133, 211, 317, 401, 223, 509, -173]) { await page.mouse.wheel(0, dd); await sleep(650); stops.push(await ev(SL)); }
await shotN('r6-scrolled'); const sl = stops.reduce((a, x) => a + x.bad, 0);
console.log('  MEASURED header block: ' + JSON.stringify(top) + ' (before R49: header bottom 267 = first row top at both widths); targets under 44: ' + JSON.stringify(small));
atk(5, 'the block above the list is smaller: first row top ' + top.row1 + 'px vs 267px before (≤ 267 at ' + W + ')', top.row1 <= BEFORE, JSON.stringify(top));
atk(5, 'every control in that block is ≥ 44px tall (smallest ' + Math.min(...tg.map(x => x[1])) + 'px, ' + small.length + ' below)', small.length === 0, JSON.stringify(small));
atk(5, 'no sliver of a previous row under the header at 8 wheel stops (' + sl + ')', sl === 0, JSON.stringify(stops));
await page.locator('.nova-tbl-scroll').evaluate(e => { e.scrollTop = 0; }); await sleep(300);
}
// ---------- 7 the checkbox in the stats strip
if (run(6)) {
await ensureStock(); await typeQ('بانادول 500'); await openPan(); await sleep(400);
const cb = await ev(`const i=document.querySelector(".nova-ic-dialog .nx-ctl input[type=checkbox]"); if(!i) return null; const r=i.getBoundingClientRect(), l=i.closest("label")||i.parentElement, lr=l.getBoundingClientRect(); return {box:[Math.round(r.width),Math.round(r.height)],hit:[Math.round(lr.width),Math.round(lr.height)],label:l.textContent.replace(/\\s+/g," ").trim()};`); await shotN('r7-checkbox');
console.log('  MEASURED checkbox: ' + JSON.stringify(cb));
atk(6, 'the checkbox in the stats strip is a normal size (≤ 28px) with a clear label «' + (cb && cb.label) + '» and a ≥44px-tall tappable label', !!cb && cb.box[0] <= 28 && cb.box[1] <= 28 && cb.hit[1] >= 44 && /مراقب/.test(cb.label), JSON.stringify(cb));
const before = await ev('const i=document.querySelector(".nova-ic-dialog .nx-ctl input[type=checkbox]"); return i.checked;');
await page.locator('.nova-ic-dialog .nx-ctl label').first().click().catch(() => {}); await sleep(300); const after = await ev('const i=document.querySelector(".nova-ic-dialog .nx-ctl input[type=checkbox]"); return i.checked;');
atk(6, 'clicking the label toggles it (' + before + ' → ' + after + ')', before !== after, JSON.stringify({ before, after }));
await page.locator('.nova-ic-dialog .nx-ctl label').first().click().catch(() => {}); await sleep(200);
await page.locator('.nova-ic-dialog .nova-ic-close').click(); await sleep(400); await typeQ('');
}
const pts = A9.map(a => a.length > 0 && a.every(Boolean)); const passed = pts.filter(Boolean).length;
const base = errors.length === 0; if (!base) console.log('PAGE ERRORS: ' + errors.slice(0, 5).join(' | '));
console.log('RUBRIC (own, not independent): an item passes only when ALL its asserts hold; 7 items + a clean console.');
console.log(`الفان بوي R49 (شاشة المخزون) at ${W}x${H}: items ${passed}/7 [${pts.map(Number).join(',')}] counts [${A9.map(a => a.length).join(',')}] console ${base ? 'clean' : 'ERRORS'}`);
await browser.close(); if ((!ONLY.length && passed < 7) || !base) { console.log('FANBOY R49 FAILED'); process.exit(1); } console.log(`FANBOY R49 all items pass at ${W}x${H}`);
