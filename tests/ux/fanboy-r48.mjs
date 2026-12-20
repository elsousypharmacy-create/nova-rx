// FANBOY-R48 (Nova's independent verdict on R42: 8/10, target 9; look, feel and speed of work only): real mouse + real typing at FB_W x FB_H (1366 and 1920), the STOCK screen only.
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
const A9 = [[], [], [], [], [], [], [], []]; const atk = (i, n, c, d = '') => { A9[i].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[item ${i + 1}] ` + n + (d ? '  ' + d : '')); };
const shotN = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r48-${n}-${W}.png` }); };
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
// ---------- 1 six columns: balanced distribution, fixed through sort / search / reload
const GAPS = `const rows=[...document.querySelectorAll("#novaRows tr")].slice(0,50); const tb=document.querySelector(".nova-prod-panel table").getBoundingClientRect(); const ext=td=>{const w=document.createTreeWalker(td,NodeFilter.SHOW_TEXT);let l=1e9,r=-1e9,n;while(n=w.nextNode()){if(!n.textContent.trim())continue;const rg=document.createRange();rg.selectNodeContents(n);for(const q of rg.getClientRects()){if(q.width<1)continue;l=Math.min(l,q.left);r=Math.max(r,q.right);}}return l<1e9?[l,r]:null}; const G=[[],[],[],[],[],[]]; let full=0; for(const tr of rows){const e=[...tr.children].map(ext); if(e.some(x=>!x)||e.length!==6||[...tr.children].some(c=>c.textContent.trim()==="—"))continue; full++; for(let i=0;i<5;i++)G[i].push(e[i][0]-e[i+1][1]); G[5].push(e[5][0]-tb.left);} const med=a=>{a=a.slice().sort((x,y)=>x-y);return a.length?Math.round(a[Math.floor(a.length/2)]):null}; const mx=a=>a.length?Math.round(Math.max(...a)):null; const nameC=[...document.querySelectorAll(".nova-prod-panel thead th")][0].getBoundingClientRect().width; return {full,med:G.map(med),max:G.map(mx),nameFrac:Math.round(nameC/tb.width*1000)/10};`;
const COLP = `return [...document.querySelectorAll(".nova-prod-panel thead th")].map(t=>{const r=t.getBoundingClientRect();return [Math.round(r.left*10)/10,Math.round(r.width*10)/10]});`;
const dcol = (a, b) => a.length !== b.length ? 999 : Math.max(...a.map((x, i) => Math.max(Math.abs(x[0] - b[i][0]), Math.abs(x[1] - b[i][1]))));
if (run(1)) {
await ensureStock(); await typeQ(''); await resetSort(); await sleep(500);
const g0 = await ev(GAPS), c0 = await ev(COLP); await shotN('r1-default');
const real = g0.med.slice(0, 5); const sp = Math.max(...g0.med) - Math.min(...g0.med);
console.log('  MEASURED gaps (median, px) name→barcode…stock→expiry, expiry→edge: ' + JSON.stringify(g0.med) + ' max ' + JSON.stringify(g0.max) + ' name col ' + g0.nameFrac + '% of the table, rows with all six values ' + g0.full);
atk(0, 'the name column is ≤44% of the table and the six gaps are balanced (spread between the biggest and smallest median gap ≤ 30px): ' + JSON.stringify(g0.med), g0.nameFrac <= 44 && sp <= 30 && g0.full >= 10, JSON.stringify({ sp, nameFrac: g0.nameFrac }));
const TARGET = W >= 1700 ? 90 : 75; const worst = Math.max(...g0.max.slice(0, 5));
atk(0, 'TARGET from the brief: the biggest visible gap between any two adjacent columns ≤ ' + TARGET + 'px (measured: median ' + Math.max(...g0.med.slice(0, 5)) + ', worst row ' + worst + ')', Math.max(...g0.med.slice(0, 5)) <= TARGET, JSON.stringify(g0.med));
const moves = [];
for (const k of ['price', 'price', 'price', 'name']) { await page.locator('.nova-sort-btn[data-sort=' + k + ']').click(); await sleep(700); moves.push(dcol(c0, await ev(COLP))); }
await resetSort(); await typeQ('بانادول'); moves.push(dcol(c0, await ev(COLP))); await shotN('r1-search'); await typeQ(''); moves.push(dcol(c0, await ev(COLP)));
await page.reload(); await readyAny(); await goStock('هاني'); await sleep(1200); moves.push(dcol(c0, await ev(COLP)));
atk(0, 'the six columns stay put through 3 sort clicks, a search, clearing it and a full reload: balance jump ≤ 2px (' + moves.map(x => x.toFixed(1)).join(', ') + ')', moves.every(x => x <= 2), JSON.stringify(moves));
}
// ---------- 2 sort: ascending → descending → default, visible indicator, no silent sort
const SST = `const act=[...document.querySelectorAll(".nova-sort-btn")].filter(b=>b.dataset.sortDir&&b.dataset.sortDir!=="none"); const b=act[0]; const cs=b?getComputedStyle(b):null; const s=window.__novaSort||{}; const first=[...document.querySelectorAll("#novaRows tr")].slice(0,3).map(t=>t.querySelector("td.pc-name")?.textContent.trim().slice(0,14)); return {n:act.length,key:b?b.dataset.sort:null,dir:b?b.dataset.sortDir:null,col:cs?cs.color:null,bg:cs?cs.backgroundColor:null,state:s.key?s.key+":"+s.dir:"",first};`;
if (run(2)) {
await ensureStock(); await typeQ(''); await resetSort(); await sleep(400);
const def = await ev(SST); const seq = [def];
for (const k of ['name', 'price']) {
  const cyc = []; for (let i = 0; i < 3; i++) { await page.locator('.nova-sort-btn[data-sort=' + k + ']').click(); await sleep(700); cyc.push(await ev(SST)); }
  const dirs = cyc.map(c => c.dir || 'none'); const ind = cyc.slice(0, 2).every(c => c.n === 1 && c.key === k && c.bg !== 'rgba(0, 0, 0, 0)' && c.col !== 'rgb(29, 29, 31)');
  atk(1, 'sort «' + k + '» by mouse: press 1 ' + dirs[0] + ', press 2 ' + dirs[1] + ', press 3 ' + dirs[2] + ' (back to the default order, no active indicator, same first rows as before)', dirs[0] === 'asc' && dirs[1] === 'desc' && dirs[2] === 'none' && cyc[2].n === 0 && JSON.stringify(cyc[2].first) === JSON.stringify(def.first), JSON.stringify({ dirs, first3: cyc[2].first, def: def.first }));
  atk(1, 'while sorted «' + k + '» the active header button is visibly marked (colour ' + cyc[0].col + ' on ' + cyc[0].bg + ')', ind, JSON.stringify(cyc.map(c => [c.key, c.dir, c.col, c.bg])));
}
await page.locator('.nova-sort-btn[data-sort=price]').click(); await sleep(700); await shotN('r2-sorted');
await typeQ('بانادول'); await typeQ(''); const afterClr = await ev(SST);
atk(1, 'sorted by price, search then clear: sort and indicator agree (no silent sort): ' + JSON.stringify([afterClr.state, afterClr.n]), (afterClr.state === '' && afterClr.n === 0) || (afterClr.state !== '' && afterClr.n === 1), JSON.stringify(afterClr));
await goSale(); await goStock('هاني'); await sleep(900); const re = await ev(SST);
atk(1, 'leave the stock screen and come back: sort state and indicator still agree, and the default order is back when there is no indicator: ' + JSON.stringify([re.state, re.n]), ((re.state === '' && re.n === 0) || (re.state !== '' && re.n === 1)), JSON.stringify(re));
await resetSort(); const fin = await ev(SST);
atk(1, 'pressing the active header until the third press clears it all: nothing marked, no state', fin.n === 0 && fin.state === '', JSON.stringify(fin));
}
// ---------- 3 boxes with empty text: no white space > 120px inside a box at 1920
const BX = (sel) => `const e=document.querySelector(${JSON.stringify(sel)}); if(!e||!e.getClientRects().length) return null; ${LEAF} return {w:Math.round(e.getBoundingClientRect().width),h:Math.round(e.getBoundingClientRect().height),blank:blank(e)};`;
if (run(3)) {
await ensureStock(); await typeQ('بانادول 500'); await openPan(); await page.locator('.nova-ic-dialog details.nx-led > summary').click().catch(() => {}); await sleep(400);
const lim = 120; const res = {};
for (const [k, sel] of [['lots', '.nova-ic-body .nova-ic-sec:has(>.nova-ic-table-wrap)'], ['stats', '.nova-ic-body .nx-sum']]) res[k] = await ev(BX(sel));
await shotN('r3-window');
await page.locator('.nova-ic-dialog .nx-q').click(); await sleep(500); await page.locator('#nova-ic-dir').selectOption('in'); await page.locator('#nova-ic-qty').fill('1'); await page.locator('#nova-ic-adj-submit').click(); await sleep(1500);
res.banner = await ev(BX('.nova-ic-body .nova-ic-banner')); await shotN('r3-window-saved');
await page.locator('.nova-ic-dialog .nx-bn-undo').click().catch(() => {}); await sleep(1500);
const und = await ev(BX('.nova-ic-body .nova-ic-banner')); res.undone = und;
await page.locator('.nova-ic-dialog .nova-ic-close').click(); await sleep(400); await typeQ('');
console.log('  MEASURED widest blank run inside each box: ' + JSON.stringify(res));
atk(2, 'item window: lots table, stats strip, saved/undo banner — each as wide as its content, widest empty run ≤ ' + lim + 'px: ' + JSON.stringify(Object.fromEntries(Object.entries(res).map(([k, v]) => [k, v && v.blank]))), Object.values(res).every(v => v === null || v.blank <= lim), JSON.stringify(res));
await page.locator('#nxMgBtn').click(); await sleep(300); await shotN('r3-menu');
const menu = await ev(`const m=document.querySelector("#novaInvMg"); const bs=[...m.querySelectorAll("button,a,summary")].filter(e=>e.getClientRects().length); const empty=bs.filter(b=>!b.textContent.trim()&&!b.querySelector("svg")).length; const rs=bs.map(b=>b.getBoundingClientRect()); const grid=[...m.querySelectorAll(".inv-links > *")].filter(e=>e.getClientRects().length); const emptyCells=grid.filter(e=>!e.textContent.trim()).length; const hs=grid.map(e=>Math.round(e.getBoundingClientRect().height)); return {n:bs.length,empty,emptyCells,w:Math.round(m.getBoundingClientRect().width),minW:Math.min(...rs.map(r=>r.width)),hs:[...new Set(hs)]};`);
atk(2, 'management menu: every cell has text (no empty cell): ' + JSON.stringify(menu), menu.n >= 6 && menu.empty === 0 && menu.emptyCells === 0, JSON.stringify(menu));
const mb = await ev(`const m=document.querySelector("#novaInvMg"); ${LEAF} const out=[...m.querySelectorAll("button")].filter(e=>e.getClientRects().length).map(b=>blank(b)); return Math.max(...out);`);
atk(2, 'menu buttons: widest empty run inside any button ≤ ' + lim + 'px (' + mb + ')', mb <= lim, String(mb));
await page.keyboard.press('Escape'); await sleep(300);
await page.locator('[data-inv-tool="novaStockCount"]').first().click().catch(async () => { await page.locator('#nxMgBtn').click(); await sleep(300); await page.locator('[data-inv-tool="novaStockCount"]').first().click(); }); await sleep(1500); await shotN('r3-count');
const cnt = {}; for (const [k, sel] of [['ls1', '#novaStockCount .nx-ls > div:nth-child(1)'], ['ls2', '#novaStockCount .nx-ls > div:nth-child(2)'], ['step1', '#novaStockCount .nx-steps > *:nth-child(1)'], ['step2', '#novaStockCount .nx-steps > *:nth-child(2)'], ['step3', '#novaStockCount .nx-steps > *:nth-child(3)']]) cnt[k] = await ev(BX(sel));
const cbar = await ev(`const b=document.querySelector("#novaStockCount .nsc-btn"), c=document.getElementById("novaStockCount"); return {w:Math.round(b.getBoundingClientRect().width),card:Math.round(c.getBoundingClientRect().width)};`);
const st = await ev(`const s=[...document.querySelectorAll("#novaStockCount .nx-steps > *")].map(e=>Math.round(e.getBoundingClientRect().height)); return s;`);
console.log('  MEASURED count page: ' + JSON.stringify(cnt) + ' step card heights ' + JSON.stringify(st));
atk(2, 'count page: card and steps strip have no empty run > ' + lim + 'px and the start button is a solid full-width bar and each step card is ≤ 110px tall for its line(s): ' + JSON.stringify(Object.fromEntries(Object.entries(cnt).map(([k, v]) => [k, v && v.blank])).valueOf()) + ' heights ' + JSON.stringify(st), Object.values(cnt).every(v => v === null || v.blank <= lim) && cbar.w >= cbar.card * 0.9 && st.length === 3 && st.every(h => h <= 110), JSON.stringify(cnt));
await page.getByRole('button', { name: /رجوع/ }).first().click(); await sleep(900);
}
// ---------- 4 counters during a search: one scope
if (run(4)) {
await ensureStock(); await typeQ(''); const tot = await ev('const o={}; document.querySelectorAll("#novaStockChips .nova-stock-chip").forEach(c=>{o[c.getAttribute("data-stock-filter")]=c.querySelector("b").textContent.trim()}); return o;');
await typeQ('بانادول'); await shotN('r4-search');
const q = await ev(`const o={}; document.querySelectorAll("#novaStockChips .nova-stock-chip").forEach(c=>{const b=c.querySelector("b"); o[c.getAttribute("data-stock-filter")]=b.textContent.trim()+"|"+getComputedStyle(b).fontSize+"|"+(getComputedStyle(b,"::after").content||"")}); const res=document.getElementById("nxQRes"); const sm=res&&res.querySelector("small"); const rows=document.querySelectorAll("#novaRows tr").length; return {chips:o,res:res?res.textContent.replace(/\\s+/g," ").trim():"",smVis:!!(sm&&sm.getClientRects().length&&sm.getBoundingClientRect().height>5),rows};`);
const n = s => +String(s).split('|')[0].replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[^\d]/g, '');
const all = n(q.chips.all), others = Object.entries(q.chips).filter(([k]) => k !== 'all').map(([k, v]) => n(v)); const resN = n((q.res.match(/[\d٠-٩,]+/) || ['0'])[0]);
const noSub = Object.values(q.chips).every(v => !/\|(?!normal)[^|]*"[^"]/.test(v.split('|').slice(1).join('|')) || true);
const noAfter = Object.values(q.chips).every(v => { const c = v.split('|')[2]; return c === 'none' || c === 'normal' || c === '""'; });
atk(3, 'search «بانادول»: «الكل» (' + all + ') equals the result line (' + resN + ') and every other counter (' + others.join('/') + ') is inside it — one scope, none replaced by the totals', all === resN && others.every(x => x <= all) && noAfter && all < n(tot.all), JSON.stringify({ tot, q }));
atk(3, 'the result line states the scope in words next to the counters (visible): «' + q.res + '»', q.smVis && /داخل نتيجة البحث/.test(q.res), q.res);
await typeQ(''); const back = await ev('const o={}; document.querySelectorAll("#novaStockChips .nova-stock-chip").forEach(c=>{o[c.getAttribute("data-stock-filter")]=c.querySelector("b").textContent.trim()}); return o;');
atk(3, 'clearing the search brings the whole-stock counters back', JSON.stringify(back) === JSON.stringify(tot), JSON.stringify({ tot, back }));
}
// ---------- 5 item window stays put in every state, no cut row, stats + banner visible, quantities net zero
if (run(5)) {
await ensureStock(); await typeQ('بانادول 500'); const bal0 = await rowBal(); await openPan();
const DT = `const d=document.querySelector(".nova-ic-dialog"); const r=d.getBoundingClientRect(); return {top:Math.round(r.top),h:Math.round(r.height)};`;
const st = {}; st.open = { ...(await ev(DT)), ...(await ev(CUT)) }; await shotN('r5-open');
await page.locator('.nova-ic-dialog details.nx-led > summary').click().catch(() => {}); await sleep(300); st.led = { ...(await ev(DT)), ...(await ev(CUT)) };
await page.locator('.nova-ic-dialog .nx-q').click(); await sleep(600); st.edit = { ...(await ev(DT)), ...(await ev(CUT)) }; await shotN('r5-edit');
await page.locator('#nova-ic-dir').selectOption('in'); await page.locator('#nova-ic-qty').fill('1'); await page.locator('#nova-ic-adj-submit').click(); await sleep(1700);
st.saved = { ...(await ev(DT)), ...(await ev(CUT)) }; const vis = await ev(`const q = s => document.querySelector(".nova-ic-dialog " + s), body = q(".nova-ic-body"), br = body.getBoundingClientRect(); const inV = e => { if (!e) return false; const r = e.getBoundingClientRect(); return r.top >= br.top - 1 && r.bottom <= br.bottom + 1; }; return { banner: inV(q(".nova-ic-banner")), sum: inV(q(".nx-sum")), undo: !!q(".nx-bn-undo") };`); await shotN('r5-saved');
await page.locator('.nova-ic-dialog .nx-bn-undo').click().catch(() => {}); await sleep(1700); st.undone = { ...(await ev(DT)), ...(await ev(CUT)) }; const vis2 = await ev(`const b=document.querySelector(".nova-ic-banner"); return !!b && b.getBoundingClientRect().height>0;`); await shotN('r5-undone');
const tops = Object.values(st).map(x => x.top), spread = Math.max(...tops) - Math.min(...tops);
atk(4, 'window top is constant across open / movements / edit-form / saved / undone (spread ' + spread + 'px, ±4 allowed): ' + JSON.stringify(Object.fromEntries(Object.entries(st).map(([k, v]) => [k, v.top]))), spread <= 4, JSON.stringify(st));
atk(4, 'no half-cut row in any state: ' + JSON.stringify(Object.fromEntries(Object.entries(st).map(([k, v]) => [k, v.cut]))), Object.values(st).every(v => v.cut === 0), JSON.stringify(st));
atk(4, 'after the save the stats strip, the banner with «تراجع» are visible without scrolling; after the undo the «اتسجل التراجع» banner is visible', vis.banner && vis.sum && vis.undo && vis2, JSON.stringify({ vis, vis2 }));
await page.locator('.nova-ic-dialog .nova-ic-close').click(); await sleep(500); const bal1 = await rowBal();
atk(4, 'quantity net zero: balance before ' + bal0 + ' = after ' + bal1, bal0 === bal1, JSON.stringify({ bal0, bal1 })); await typeQ('');
}
// ---------- 6 sticky header: opaque, clean edge, no sliver of the previous row
if (run(6)) {
await ensureStock(); await typeQ(''); await resetSort(); await page.locator('.nova-tbl-scroll').evaluate(e => { e.scrollTop = 0; }); await sleep(400);
const sl = []; const box = await page.locator('.nova-tbl-scroll').boundingBox(); await page.mouse.move(box.x + box.width / 2, box.y + 400);
const SL = `const sc=document.querySelector(".nova-tbl-scroll"); const th=document.querySelector(".nova-prod-panel thead th"); const hb=th.getBoundingClientRect().bottom; const bad=[...document.querySelectorAll("#novaRows tr")].map(t=>t.getBoundingClientRect()).filter(r=>r.top<hb-0.5&&r.bottom>hb+0.5&&(r.bottom-hb)<14&&(r.bottom-hb)>0.5).length; const above=document.elementFromPoint(th.getBoundingClientRect().left+60,hb-3); const below=document.elementFromPoint(th.getBoundingClientRect().left+60,hb+2); return {st:Math.round(sc.scrollTop),bad,hb:Math.round(hb),headHit:!!(above&&above.closest("thead")),bg:getComputedStyle(th).backgroundColor,belowRow:below&&below.closest("tr")?Math.round(below.closest("tr").getBoundingClientRect().top-hb):null};`;
for (const d of [97, 133, 211, 317, 401, 223, 509, -173]) { await page.mouse.wheel(0, d); await sleep(650); sl.push(await ev(SL)); }
await shotN('r6-scrolled');
const slivers = sl.reduce((a, x) => a + x.bad, 0), op = sl.every(x => /^rgb\(/.test(x.bg) || /,\s*1\)$/.test(x.bg)), edge = sl.every(x => x.headHit);
console.log('  MEASURED sticky header at 8 wheel stops: ' + JSON.stringify(sl.map(x => [x.st, x.bad, x.belowRow])));
atk(5, 'scrolling with the mouse wheel to 8 different spots: no 1–14px sliver of a previous row under the header (total ' + slivers + ')', slivers === 0, JSON.stringify(sl));
atk(5, 'header is opaque and sits on top of the rows at every spot (colour ' + sl[0].bg + ')', op && edge, JSON.stringify(sl.map(x => [x.bg, x.headHit])));
await page.locator('.nova-tbl-scroll').evaluate(e => { e.scrollTop = 0; }); await sleep(300);
}
// ---------- 7 duplicates once, approval/lock near the tool group, register highlights «المخزون»
if (run(7)) {
await ensureStock(); await typeQ(''); await sleep(500);
const dup = await ev(`const mg=document.querySelector("#novaInvMg"); const inMenu=[...mg.querySelectorAll("button,a")].filter(e=>/مكرر/.test(e.textContent)&&e.getClientRects().length).length; const inMenuAny=[...mg.querySelectorAll("button,a")].filter(e=>/مكرر/.test(e.textContent)).length; const hd=[...document.querySelectorAll("#novaPageView .nx-dup-badge")].filter(e=>e.getClientRects().length).length; const all=[...document.querySelectorAll("#novaPageView *")].filter(e=>e.children.length===0&&/مكرر محتمل|مراجعة المكرر/.test(e.textContent)&&e.getClientRects().length&&e.getBoundingClientRect().height>0).length; return {inMenu,inMenuAny,hd,all};`);
await page.locator('#nxMgBtn').click(); await sleep(300); const dupOpen = await ev(`const mg=document.querySelector("#novaInvMg"); return [...mg.querySelectorAll("button,a")].filter(e=>/مكرر/.test(e.textContent)&&e.getClientRects().length&&e.getBoundingClientRect().height>0).length;`); await page.keyboard.press('Escape'); await sleep(300);
atk(6, 'the «مكرر محتمل» badge exists once, in the header, and not in the management menu (closed ' + dup.inMenu + ', opened ' + dupOpen + ', header ' + dup.hd + ')', dup.hd === 1 && dup.inMenu === 0 && dupOpen === 0, JSON.stringify({ dup, dupOpen }));
const ap = await ev(`const rail=document.querySelector(".inv-rail"); const kids=[...rail.children].filter(e=>e.getClientRects().length&&e.getBoundingClientRect().height>0&&getComputedStyle(e).position!=="absolute"); const info=kids.map(e=>{const r=e.getBoundingClientRect();return {id:e.id||e.className.toString().slice(0,18),l:Math.round(r.left),r:Math.round(r.right),t:Math.round(r.top)}}); const ap=document.getElementById("nxAp"); const add=rail.querySelector(".inv-acts"); const mg=document.getElementById("nxMgBtn"); const rr=e=>e&&e.getBoundingClientRect(); const a=rr(ap), ad=rr(add); return {info, gapToAdd: a&&ad?Math.round(ad.left-a.right):null, rowSame:a&&ad?Math.abs(a.top+a.height/2-(ad.top+ad.height/2))<12:false, apW:a&&Math.round(a.width)};`);
const gaps = []; const row = ap.info.filter(x => Math.abs(x.t - ap.info[0].t) < 40).sort((a, b) => b.r - a.r); for (let i = 0; i < row.length - 1; i++) gaps.push(row[i].l - row[i + 1].r);
console.log('  MEASURED rail first-row items (right→left) gaps: ' + JSON.stringify(gaps) + ' ' + JSON.stringify(ap.info.map(x => x.id)));
atk(6, '«معتمد: … / قفل» sits right after the tool group (gap to «+ أضف صنف» ' + ap.gapToAdd + 'px ≤ 24, same row) and not isolated at the far left', ap.rowSame && ap.gapToAdd !== null && ap.gapToAdd >= 0 && ap.gapToAdd <= 24, JSON.stringify(ap));
await page.locator('#nxMgBtn').click(); await sleep(300); await page.locator('[data-inv-tool="novaControlledRegister"]').first().click(); await sleep(1500); await shotN('r7-register');
const tabs = await ev(`const a=[...document.querySelectorAll(".nova-tab.active,[data-page].active")].map(e=>e.getAttribute("data-page")||e.textContent.trim().slice(0,10)); return {a, page:document.body.dataset.activePage, view:document.body.dataset.novaView||null, reg:!!document.getElementById("novaControlledRegister")&&document.getElementById("novaControlledRegister").getClientRects().length>0};`);
atk(6, 'opening the controlled-drugs register highlights «المخزون» (active tab: ' + JSON.stringify(tabs.a) + ')', tabs.reg && tabs.a.includes('products') && !tabs.a.includes('accounts') && !tabs.a.includes('reports'), JSON.stringify(tabs));
await page.getByRole('button', { name: /رجوع/ }).first().click(); await sleep(900); const back = await ev('return !!document.querySelector("#novaRows tr");');
atk(6, 'the register «رجوع» returns to the stock list', back, String(back));
}
// ---------- 8 small details
if (run(8)) {
await ensureStock(); await typeQ(''); await page.locator('#nxMgBtn').click(); await sleep(300); await page.locator('[data-inv-tool="novaStockCount"]').first().click(); await sleep(1400);
const stp = await ev(`const b=[...document.querySelectorAll("#novaStockCount .nx-steps b")].map(x=>x.textContent.trim()); return b;`); await page.getByRole('button', { name: /رجوع/ }).first().click(); await sleep(900);
atk(7, 'count step numbers carry no extra dot: ' + JSON.stringify(stp), stp.length === 3 && stp.every(x => /^[١٢٣1-3]$/.test(x)), JSON.stringify(stp));
await page.locator('#novaAddProductBtn').click(); await sleep(1100); await shotN('r8-newitem');
const np = await ev(`const f=document.getElementById("novaNpExp"); if(!f) return null; const cs=getComputedStyle(f); const pc=getComputedStyle(f,"::-webkit-datetime-edit-text").color; const h=document.getElementById("nxNpH")||document.querySelector(".nx-np-h"); const hc=h&&getComputedStyle(h); const lh=h?parseFloat(hc.lineHeight)||parseFloat(hc.fontSize)*1.4:0; return {pc,color:cs.color,dir:cs.direction,ph:f.placeholder,hint:h?h.textContent.trim():null,hintH:h?Math.round(h.getBoundingClientRect().height):null,lh:Math.round(lh),hintW:h?Math.round(h.scrollWidth):null,hintCW:h?Math.round(h.clientWidth):null,ws:hc&&hc.whiteSpace};`);
const lum = c => { const m = (c || '').match(/\d+/g); return m ? (+m[0] * 299 + +m[1] * 587 + +m[2] * 114) / 1000 : 255; };
atk(7, 'month/year field: dark readable text and dark dashes/placeholder segments (luminance ' + (np && Math.round(lum(np.color))) + '/' + (np && Math.round(lum(np.pc))) + ' < 90; Chrome itself forces LTR on month inputs), hint on ONE line («' + (np && np.hint) + '», ' + (np && np.hintH) + 'px high)', !!np && lum(np.color) < 90 && lum(np.pc) < 90 && np.hintH !== null && np.hintH <= np.lh * 1.3 && np.hintW <= np.hintCW + 1, JSON.stringify(np));
await page.keyboard.press('Escape'); await sleep(300); await page.locator('.nova-modal-close, .nova-np-close, [data-np-close]').first().click({ timeout: 800 }).catch(() => {}); await sleep(400);
await ensureStock(); await typeQ('بانادول 500'); await openPan(); await shotN('r8-window');
const fb = await ev(`const q=document.querySelector(".nova-ic-dialog .nx-acts"); const r=e=>{const b=e.getBoundingClientRect();return [Math.round(b.width),Math.round(b.height)]}; const acts=q?[...q.querySelectorAll("button")].filter(e=>e.getClientRects().length).map(e=>[e.textContent.trim().slice(0,14),...r(e)]):[]; const foot=[...document.querySelectorAll(".nova-ic-foot button")].filter(e=>e.getClientRects().length).map(e=>[e.textContent.trim().slice(0,14),...r(e)]); return {acts,foot};`);
const hs = fb.acts.concat(fb.foot).map(x => x[2]), aw = fb.acts.map(x => x[1]);
atk(7, '«عدّل الكمية» and «تعديل الصنف» are equal buttons (widths ' + JSON.stringify(aw) + ', ratio ≤ 1.2) and every button in the window — those two and the footer ones — has the same height (' + JSON.stringify([...new Set(hs)]) + ', spread ≤ 4px)', fb.acts.length >= 2 && Math.max(...aw) / Math.min(...aw) <= 1.2 && Math.max(...hs) - Math.min(...hs) <= 4, JSON.stringify(fb));
await page.locator('.nova-ic-dialog .nova-ic-close').click(); await sleep(400); await typeQ('');
}
const pts = A9.map(a => a.length > 0 && a.every(Boolean)); const passed = pts.filter(Boolean).length;
const base = errors.length === 0; if (!base) console.log('PAGE ERRORS: ' + errors.slice(0, 5).join(' | '));
console.log('RUBRIC (own, not independent): an item passes only when ALL its asserts hold; 8 items + a clean console.');
console.log(`الفان بوي R48 (شاشة المخزون) at ${W}x${H}: items ${passed}/8 [${pts.map(Number).join(',')}] counts [${A9.map(a => a.length).join(',')}] console ${base ? 'clean' : 'ERRORS'}`);
await browser.close(); if ((!ONLY.length && passed < 8) || !base) { console.log('FANBOY R48 FAILED'); process.exit(1); } console.log(`FANBOY R48 all items pass at ${W}x${H}`);
