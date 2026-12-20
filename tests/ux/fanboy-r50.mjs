// FANBOY-R50 (Nova independent verdict on R50: 8.9/10, target 9): real mouse + real typing at FB_W x FB_H (1366 and 1920), the STOCK screen only.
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
const shotN = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r50-${n}-${W}.png` }); };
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
// ---------- helpers for R50
const toTop = () => ev('for (const e of [document.querySelector(".nova-tbl-scroll"), document.getElementById("novaPageView"), document.scrollingElement]) if (e) e.scrollTop = 0; return 1;');
const wheelList = async dy => { const b = await page.locator('.nova-prod-panel thead').boundingBox(); await page.mouse.move(b.x + b.width / 2, Math.min(H - 80, b.y + 300)); await page.mouse.wheel(0, dy); await sleep(700); };
const GAPS = `const rows=[...document.querySelectorAll("#novaRows tr")].slice(0,60); const tb=document.querySelector(".nova-prod-panel table").getBoundingClientRect(); const ext=td=>{const w=document.createTreeWalker(td,NodeFilter.SHOW_TEXT);let l=1e9,r=-1e9,n;while(n=w.nextNode()){if(!n.textContent.trim())continue;const rg=document.createRange();rg.selectNodeContents(n);const q=rg.getBoundingClientRect();if(q.width<1)continue;l=Math.min(l,q.left);r=Math.max(r,q.right);}return l<1e9?[l,r]:null}; const G=[[],[],[],[],[],[]]; for(const tr of rows){const e=[...tr.children].map(ext); if(e.some(x=>!x)||e.length!==6)continue; for(let i=0;i<5;i++)G[i].push(e[i][0]-e[i+1][1]); G[5].push(e[5][0]-tb.left);} const q=(a,f)=>{a=a.slice().sort((x,y)=>x-y);return a.length?Math.round(a[Math.floor(a.length*f)]):null}; const rr=e=>{const b=e.getBoundingClientRect();return [Math.round(b.left),Math.round(b.width)]}; return {n:G[0].length,med:G.map(a=>q(a,.5)),p90:G.map(a=>q(a,.9)),tb:[Math.round(tb.left),Math.round(tb.width)]};`;
const COLP = `return [...document.querySelectorAll(".nova-prod-panel thead th")].map(t=>{const r=t.getBoundingClientRect();return [Math.round(r.left*10)/10,Math.round(r.width*10)/10]});`;
const dcol = (a, b) => a.length !== b.length ? 999 : Math.max(...a.map((x, i) => Math.max(Math.abs(x[0] - b[i][0]), Math.abs(x[1] - b[i][1]))));
const ROWM = `const th=document.querySelector(".nova-prod-panel thead").getBoundingClientRect(); const rows=[...document.querySelectorAll("#novaRows tr")]; const first=rows.slice(0,60); const hs=first.map(t=>Math.round(t.getBoundingClientRect().height)); const med=a=>{a=a.slice().sort((x,y)=>x-y);return a[Math.floor(a.length/2)]}; let orphan=[], multi=0, three=0; for(const t of first){const sp=t.querySelector(".nova-product-full-name"); if(!sp)continue; const tn=[...sp.childNodes].filter(n=>n.nodeType===3); const lines=new Map(); for(const n of tn){const s=n.textContent; const re=/\\S+/g; let m; while((m=re.exec(s))){const rg=document.createRange(); rg.setStart(n,m.index); rg.setEnd(n,m.index+m[0].length); const rcs=[...rg.getClientRects()].filter(q=>q.width>0.5); if(!rcs.length)continue; for(const k of new Set(rcs.map(q=>Math.round(q.top/4)))) lines.set(k,(lines.get(k)||0)+1);} } const ln=[...lines.entries()].sort((a,b)=>a[0]-b[0]).map(x=>x[1]); if(ln.length>1)multi++; if(ln.length>2)three++; if(ln.length>1&&ln[ln.length-1]===1)orphan.push(sp.textContent.trim().slice(0,40));} const nvis=rows.filter(t=>{const r=t.getBoundingClientRect();return r.top>=th.bottom-1&&r.bottom<=innerHeight+1}).length; return {rowH:med(hs),maxH:Math.max(...hs),sum60:hs.reduce((a,b)=>a+b,0),multi,three,orphans:orphan.length,orphanList:orphan.slice(0,6),vis:nvis,theadBottom:Math.round(th.bottom),firstTop:Math.round(rows[0].getBoundingClientRect().top)};`;
// ---------- 1 name column: single-line names, no orphan word, row height / visible rows, gaps ≤ 90 / 75
if (run(1)) {
await ensureStock(); await typeQ(''); await resetSort(); await toTop(); await sleep(500);
const rm = await ev(ROWM), g0 = await ev(GAPS), c0 = await ev(COLP); await shotN('r1-default');
const TARGET = W >= 1700 ? 90 : 75;
console.log('  MEASURED rows: ' + JSON.stringify(rm) + ' gaps median ' + JSON.stringify(g0.med) + ' p90 ' + JSON.stringify(g0.p90) + ' table ' + JSON.stringify(g0.tb));
atk(0, 'no orphan word: no name wraps with one lonely word on its last line (' + rm.orphans + ' of 60: ' + JSON.stringify(rm.orphanList) + ')', rm.orphans === 0, JSON.stringify(rm));
atk(0, 'typical name is one line: ≤ 25% of the first 60 rows wrap (' + rm.multi + '/60), at most the one deliberately long fixture takes 3 lines (' + rm.three + ')', rm.multi <= 15 && rm.three <= 1, JSON.stringify(rm));
atk(0, 'rows are shorter: typical row ' + rm.rowH + 'px, 60 rows ' + rm.sum60 + 'px, ' + rm.vis + ' rows fully visible at ' + W + 'x' + H, rm.rowH <= 58, JSON.stringify(rm));
atk(0, 'column gaps stay ≤ ' + TARGET + 'px (median of 60 rows; name→barcode ≤ 90, the table-edge blank beside the expiry column excluded): ' + JSON.stringify(g0.med), g0.n >= 20 && g0.med.slice(1, 5).every(x => x <= TARGET) && g0.med[0] <= 90, JSON.stringify(g0));
const moves = [];
for (const k of ['price', 'price', 'price', 'name']) { await page.locator('.nova-sort-btn[data-sort=' + k + ']').click(); await sleep(700); moves.push(dcol(c0, await ev(COLP))); }
await resetSort(); await typeQ('بانادول'); moves.push(dcol(c0, await ev(COLP))); await typeQ(''); moves.push(dcol(c0, await ev(COLP)));
atk(0, 'columns do not jump through sort / search / clear (≤ 2px: ' + moves.map(x => x.toFixed(1)).join(', ') + ')', moves.every(x => x <= 2), JSON.stringify(moves));
}
// ---------- 2 + 7 item window: dead space ≤ 40px, no jump, no half-cut title
const DG = `const d=document.querySelector(".nova-ic-dialog"); const r=d.getBoundingClientRect(); return {l:Math.round(r.left*10)/10,t:Math.round(r.top*10)/10,w:Math.round(r.width*10)/10,h:Math.round(r.height*10)/10};`;
const DEAD = `const body=document.querySelector(".nova-ic-body"), foot=document.querySelector(".nova-ic-foot"); const fr=foot.getBoundingClientRect(); const kids=[...body.children].filter(k=>k.getClientRects().length&&getComputedStyle(k).display!=="none"&&k.getBoundingClientRect().height>0); const last=kids.length?Math.max(...kids.map(k=>k.getBoundingClientRect().bottom)):body.getBoundingClientRect().top; const scr=body.scrollHeight>body.clientHeight+1; return {dead:scr?0:Math.max(0,Math.round(fr.top-last)),scr,bodyH:body.clientHeight,content:body.scrollHeight};`;
const TCUT = `const body=document.querySelector(".nova-ic-body"), foot=document.querySelector(".nova-ic-foot"); let lim=body.getBoundingClientRect().bottom; if(foot) lim=Math.min(lim,foot.getBoundingClientRect().top); const out=[]; for(const e of body.querySelectorAll("*")){ if(!e.getClientRects().length) continue; const cs=getComputedStyle(e); if(cs.display==="none"||cs.visibility==="hidden") continue; const own=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()); if(!own) continue; if(e.closest("details:not([open])")&&e.tagName!=="SUMMARY"&&!e.closest("summary")) continue; const r=e.getBoundingClientRect(); if(r.height>0&&r.top<lim-1&&r.bottom>lim+1) out.push(e.textContent.trim().slice(0,24)); } return out;`;
if (run(2)) {
await ensureStock(); await typeQ('بانادول 500'); const bal0 = await rowBal(); await openPan(); await sleep(500);
const st = {}; const snap = async k => { st[k] = { ...(await ev(DG)), ...(await ev(DEAD)), tcut: await ev(TCUT), ...(await ev(CUT)) }; await shotN('r2-' + k); };
await snap('open');
await page.locator('.nova-ic-dialog .nx-q').click(); await sleep(700); await snap('edit');
await page.locator('#nova-ic-dir').selectOption('in'); await page.locator('#nova-ic-qty').fill('1'); await page.locator('#nova-ic-adj-submit').click(); await sleep(1800); await snap('saved');
await page.locator('.nova-ic-dialog .nx-bn-undo').click().catch(() => {}); await sleep(1800); await snap('undone');
const keys = ['l', 't', 'w', 'h']; const spread = Object.fromEntries(keys.map(k => [k, Math.round((Math.max(...Object.values(st).map(x => x[k])) - Math.min(...Object.values(st).map(x => x[k]))) * 10) / 10]));
console.log('  MEASURED window per state [l,t,w,h,dead,scrolls,bodyH,content,cutTitles]: ' + JSON.stringify(Object.fromEntries(Object.entries(st).map(([k, v]) => [k, [v.l, v.t, v.w, v.h, v.dead, v.scr, v.bodyH, v.content, v.tcut]]))) + ' spread ' + JSON.stringify(spread));
atk(1, 'dead white space between the last content and the footer ≤ 40px in all four states: ' + JSON.stringify(Object.fromEntries(Object.entries(st).map(([k, v]) => [k, v.dead]))), Object.values(st).every(v => v.dead <= 40), JSON.stringify(st));
atk(1, 'window size and position identical (≤ 2px) across open / edit / saved / undone — spread ' + JSON.stringify(spread), keys.every(k => spread[k] <= 2), JSON.stringify(st));
atk(1, 'no half-cut table row in any state: ' + JSON.stringify(Object.fromEntries(Object.entries(st).map(([k, v]) => [k, v.cut]))), Object.values(st).every(v => v.cut === 0), JSON.stringify(st));
atk(6, 'no half-cut title/text at the footer edge in any state (edit: ' + JSON.stringify(st.edit.tcut) + '; others ' + JSON.stringify([st.open.tcut, st.saved.tcut, st.undone.tcut]) + ')', Object.values(st).every(v => v.tcut.length === 0), JSON.stringify(st));
await page.locator('.nova-ic-dialog .nova-ic-close').click(); await sleep(500); const bal1 = await rowBal();
atk(1, 'quantity net zero: ' + bal0 + ' = ' + bal1, bal0 === bal1, JSON.stringify({ bal0, bal1 }));
await typeQ('');
}
// ---------- 3 sort hint inside the table's bar, one line, pushes nothing
if (run(3)) {
await ensureStock(); await typeQ(''); await resetSort(); await toTop(); await sleep(400);
const PG = `const p=document.querySelector(".nova-prod-panel"), h=document.querySelector(".inv-rail"), ph=document.querySelector(".nova-page-header"), r=e=>{const b=e.getBoundingClientRect();return [Math.round(b.left*10)/10,Math.round(b.top*10)/10,Math.round(b.width*10)/10,Math.round(b.height*10)/10]}; return {p:r(p),h:r(h),ph:r(ph),row:r(document.querySelector("#novaRows tr")),th:r(document.querySelector(".nova-prod-panel thead"))};`;
const HV = `const h=document.getElementById("nxSortHint"); if(!h||h.hidden||!h.getClientRects().length) return null; const r=h.getBoundingClientRect(), p=document.querySelector(".nova-prod-panel").getBoundingClientRect(), th=document.querySelector(".nova-prod-panel thead").getBoundingClientRect(), rail=document.querySelector(".inv-rail").getBoundingClientRect(), cs=getComputedStyle(h); const rg=document.createRange(); rg.selectNodeContents(h); const tops=new Set([...rg.getClientRects()].map(x=>Math.round(x.top/4))); return {txt:h.textContent.replace(/\\s+/g," ").trim(),l:Math.round(r.left),r:Math.round(r.right),t:Math.round(r.top),b:Math.round(r.bottom),h:Math.round(r.height),panelL:Math.round(p.left),panelR:Math.round(p.right),thTop:Math.round(th.top),railTop:Math.round(rail.top),fs:cs.fontSize,lines:tops.size,inside:r.left>=p.left-2&&r.right<=p.right+2,band:r.top>=rail.top-2&&r.bottom<=th.bottom+2};`;
const g0 = await ev(PG), h0 = await ev(HV);
await page.locator('.nova-sort-btn[data-sort=price]').click(); await sleep(700); const g1 = await ev(PG), h1 = await ev(HV); await shotN('r3-asc');
await page.locator('.nova-sort-btn[data-sort=price]').click(); await sleep(700); const h2 = await ev(HV); await shotN('r3-desc');
await page.locator('.nova-sort-btn[data-sort=price]').click(); await sleep(700); const h3 = await ev(HV), g3 = await ev(PG);
const mv = (a, b) => Math.max(...Object.keys(a).flatMap(k => a[k].slice(0, 3).map((x, i) => Math.abs(x - b[k][i]))));
console.log('  MEASURED hint asc: ' + JSON.stringify(h1) + ' | desc: ' + JSON.stringify(h2));
atk(2, 'sort on: a quiet one-line hint sits inside the table bar (within the table edges, between the filter strip and the header), ≥ 13.5px, one line: «' + (h2 && h2.txt) + '»', !!h2 && h2.lines === 1 && h2.inside && h2.band && parseFloat(h2.fs) >= 13.5 && /إلغاء/.test(h2.txt), JSON.stringify({ h0, h1, h2 }));
atk(2, 'aligned to the table edge: hint left or right edge within 2px of the table edge (asc: l ' + (h1 && h1.l) + '/r ' + (h1 && h1.r) + ', table ' + (h1 && h1.panelL) + '–' + (h1 && h1.panelR) + ')', !!h1 && (Math.abs(h1.l - h1.panelL) <= 2 || Math.abs(h1.r - h1.panelR) <= 2), JSON.stringify(h1));
atk(2, 'sort off: the hint is gone and nothing moved (≤ 0.5px: ' + mv(g0, g1).toFixed(1) + ' on, ' + mv(g0, g3).toFixed(1) + ' off)', h0 === null && h3 === null && mv(g0, g1) <= 0.5 && mv(g0, g3) <= 0.5, JSON.stringify({ g0, g1, g3 }));
await resetSort();
}
// ---------- 4 sticky block while scrolling: search + table header only
if (run(4)) {
await ensureStock(); await typeQ(''); await resetSort(); await toTop(); await sleep(500);
const SK = `const th=document.querySelector(".nova-prod-panel thead"), hb=th.getBoundingClientRect().bottom; const rows=[...document.querySelectorAll("#novaRows tr")]; const nvis=rows.filter(t=>{const r=t.getBoundingClientRect();return r.top>=hb-1&&r.bottom<=innerHeight+1}).length; const f=document.getElementById("novaFilter").getBoundingClientRect(); const chips=document.getElementById("novaStockChips").getBoundingClientRect(); const rail=document.querySelector(".inv-rail").getBoundingClientRect(); const bad=rows.map(t=>t.getBoundingClientRect()).filter(r=>r.top<hb-0.5&&r.bottom>hb+0.5&&(r.bottom-hb)<14).length; const pageTop=document.getElementById("novaPageView").getBoundingClientRect().top; return {pile:Math.round(hb),pileInPage:Math.round(hb-pageTop),vis:nvis,searchTop:Math.round(f.top),searchBottom:Math.round(f.bottom),searchVisible:f.top>=0&&f.bottom<=innerHeight&&f.height>0,chipsGone:chips.bottom<=0||chips.top>=innerHeight,railGone:rail.bottom<=pageTop+2,bad};`;
const s0 = await ev(SK); await shotN('r4-top');
const stops = [];
await wheelList(1400); const s1 = await ev(SK); await shotN('r4-scrolled');
for (const dd of [97, 133, 211, 317, 401, -223, 509, -173]) { await wheelList(dd); stops.push(await ev(SK)); }
const sl = stops.reduce((a, x) => a + x.bad, 0);
console.log('  MEASURED at top: ' + JSON.stringify(s0) + ' | scrolled: ' + JSON.stringify(s1));
atk(3, 'scrolled: only the search + table header stay (pile ' + s1.pile + 'px from the viewport top, ' + s1.pileInPage + 'px inside the page ≤ 120), search still reachable', s1.pileInPage <= 120 && s1.searchVisible, JSON.stringify(s1));
atk(3, 'scrolled: the filter chips and status strip scrolled away (not stuck)', s1.chipsGone && s1.railGone, JSON.stringify(s1));
atk(3, 'scrolled: ' + s1.vis + ' rows fully visible (before ' + (W >= 1700 ? '8-11' : '≈6') + ') and no sliver of a row under the header at 8 wheel stops (' + sl + ')', sl === 0 && s1.vis >= (W >= 1700 ? 13 : 8), JSON.stringify({ s1, stops }));
await toTop(); await sleep(300);
}
// ---------- 5 expiry: the status word and the date together in one line, row not taller
if (run(5)) {
await ensureStock(); await typeQ(''); await resetSort(); await toTop(); await sleep(500);
const EX = `const rows=[...document.querySelectorAll("#novaRows tr")].filter(t=>t.querySelector(".nova-exp-date")); const med=a=>{a=a.slice().sort((x,y)=>x-y);return a[Math.floor(a.length/2)]}; const allH=[...document.querySelectorAll("#novaRows tr")].slice(0,60).map(t=>Math.round(t.getBoundingClientRect().height)); const out=rows.slice(0,12).map(t=>{const td=t.querySelector("td.pc-exp"), d=td.querySelector(".nova-exp-date"), b=td.querySelector(".nova-exp-badge"); const dr=d.getBoundingClientRect(), br=b.getBoundingClientRect(), cs=getComputedStyle(b); const nm=t.querySelector(".nova-product-full-name"); const rg=document.createRange(); rg.selectNodeContents(nm); const nl=new Set([...rg.getClientRects()].map(x=>Math.round(x.top/4))).size; const rg2=document.createRange(); rg2.selectNodeContents(td); const cy=[...rg2.getClientRects()].filter(x=>x.width>0).map(x=>x.top+x.height/2); const lines=cy.length&&Math.max(...cy)-Math.min(...cy)>8?2:1; return {txt:b.textContent.trim(), st:td.dataset.expState, shown:br.width>8&&br.height>8&&cs.visibility!=="hidden"&&cs.clip==="auto", sameLine:Math.abs((dr.top+dr.height/2)-(br.top+br.height/2))<6, lines, ovf:td.scrollWidth>td.clientWidth+1, rowH:Math.round(t.getBoundingClientRect().height), nameLines:nl, fs:cs.fontSize, col:cs.color};}); return {out,medH:med(allH),n:rows.length};`;
const ex = await ev(EX); await shotN('r5-expiry');
console.log('  MEASURED expiry cells: ' + JSON.stringify(ex));
const withData = ex.out;
atk(4, 'the status word is visible next to the date (' + withData.length + ' rows with data; words: ' + JSON.stringify([...new Set(withData.map(x => x.txt))]) + ')', withData.length >= 3 && withData.every(x => x.shown && x.txt), JSON.stringify(ex));
atk(4, 'word and date share one line in every row, no overflow out of the cell', withData.every(x => x.sameLine && x.lines === 1 && !x.ovf), JSON.stringify(ex));
atk(4, 'rows with data are not taller than a normal row of the same name length (max ' + Math.max(...withData.map(x => x.rowH)) + 'px vs typical ' + ex.medH + 'px)', withData.every(x => x.rowH <= ex.medH + 4 || x.nameLines > 1), JSON.stringify(ex));
}
// ---------- 6 balanced title bar / status strip: no orphan meta line, nothing crowding
if (run(6)) {
await ensureStock(); await typeQ(''); await resetSort(); await toTop(); await sleep(500);
const MT = `const rail=document.querySelector(".inv-rail"), tb=document.querySelector(".nova-prod-panel").getBoundingClientRect(); const kn=document.getElementById("nxStockKnown"), ap=document.getElementById("nxAp"); const lineCount=e=>{const rg=document.createRange(); rg.selectNodeContents(e); return new Set([...rg.getClientRects()].filter(x=>x.width>0).map(x=>Math.round(x.top/5))).size}; const r=e=>{const b=e.getBoundingClientRect();return [Math.round(b.left),Math.round(b.top),Math.round(b.right),Math.round(b.bottom)]}; const items=[...kn.children].map(c=>({t:c.textContent.replace(/\\s+/g," ").trim().slice(0,30),lines:lineCount(c),r:r(c)})); const kids=[...rail.children].filter(e=>e.getClientRects().length&&getComputedStyle(e).display!=="none"&&!e.id.startsWith("nxSortHint")).map(e=>({id:e.id||e.className.split(" ")[0],r:r(e)})); const hdr=document.querySelector(".nova-page-header").getBoundingClientRect(); let overlap=[]; const all=[...items.map(i=>({id:i.t,r:i.r})),{id:"ap",r:r(ap)},...kids.filter(k=>k.id!=="nxStockKnown"&&k.id!=="nxAp")]; for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){const a=all[i].r,b=all[j].r; if(a[0]<b[2]-1&&b[0]<a[2]-1&&a[1]<b[3]-1&&b[1]<a[3]-1)overlap.push(all[i].id+"×"+all[j].id);} const outside=all.filter(x=>x.r[0]<tb.left-2||x.r[2]>tb.right+2).map(x=>x.id); const heights=items.map(i=>i.r[3]-i.r[1]); return {items,ap:r(ap),railH:Math.round(rail.getBoundingClientRect().height),hdrBottom:Math.round(hdr.bottom),tbl:[Math.round(tb.left),Math.round(tb.right)],overlap,outside,firstRow:Math.round(document.querySelector("#novaRows tr").getBoundingClientRect().top)};`;
const mt = await ev(MT); await shotN('r6-meta');
console.log('  MEASURED meta: ' + JSON.stringify(mt));
atk(5, 'every status line is ONE line (no wrapped orphan): ' + JSON.stringify(mt.items.map(i => i.lines)), mt.items.length >= 3 && mt.items.every(i => i.lines === 1), JSON.stringify(mt));
atk(5, 'nothing overlaps or crowds: no overlapping blocks (' + JSON.stringify(mt.overlap) + '), all inside the table width (outside: ' + JSON.stringify(mt.outside) + ')', mt.overlap.length === 0 && mt.outside.length === 0, JSON.stringify(mt));
atk(5, 'balanced bar: the three status lines share the same right edge and the approval cluster is vertically centred on them (item edges ' + JSON.stringify(mt.items.map(i => i.r[2])) + ', cluster ' + JSON.stringify(mt.ap) + ')', new Set(mt.items.map(i => Math.round(i.r[2] / 6))).size <= 2 && Math.abs(((mt.ap[1] + mt.ap[3]) / 2) - ((Math.min(...mt.items.map(i => i.r[1])) + Math.max(...mt.items.map(i => i.r[3]))) / 2)) <= 10, JSON.stringify(mt));
}
const pts = A9.map(a => a.length > 0 && a.every(Boolean)); const passed = pts.filter(Boolean).length;
const base = errors.length === 0; if (!base) console.log('PAGE ERRORS: ' + errors.slice(0, 5).join(' | '));
console.log('RUBRIC (own, not independent): an item passes only when ALL its asserts hold; 7 items + a clean console.');
console.log(`الفان بوي R50 (شاشة المخزون) at ${W}x${H}: items ${passed}/7 [${pts.map(Number).join(',')}] counts [${A9.map(a => a.length).join(',')}] console ${base ? 'clean' : 'ERRORS'}`);
await browser.close(); if ((!ONLY.length && passed < 7) || !base) { console.log('FANBOY R50 FAILED'); process.exit(1); } console.log(`FANBOY R50 all items pass at ${W}x${H}`);
