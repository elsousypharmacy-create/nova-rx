// FANBOY-R58 (Nova independent mouse verdict on fb57: 8.8/10, target 9): real mouse + REAL KEYBOARD + real typing at FB_W x FB_H (1366 and 1920), the STOCK screen only. Every assert prints its own measurement definition.
//
//
//
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const req = createRequire(import.meta.url); let pw; try { pw = req('@playwright/test'); } catch { pw = req('playwright'); }
const { chromium } = pw;
const BASE = (process.env.NOVA_URL || process.env.NOVA_UX_URL || 'http://127.0.0.1:8765/').replace(/\/?$/, '/');
const snap = JSON.parse(readFileSync(new URL('../../data/emergency-stock.json', import.meta.url), 'utf8'));
snap.items.push({ code: '9900021', namear: 'كونكور تجريبي 5 30 حبة', price: 10, units: 200 }, { code: '9900022', namear: 'كونكور تجريبي 10 30 حبة', price: 20, units: 200 }, { code: '9900011', namear: 'صنف حجم تجريبي 100 مل', price: 10, units: 200 }, { code: '9900012', namear: 'صنف حجم تجريبي 200 مل', price: 20, units: 200 }, { code: '9900013', namear: 'صنف وزن تجريبي 5 جم', price: 10, units: 200 }, { code: '9900014', namear: 'صنف وزن تجريبي 10 جم', price: 20, units: 200 }, { code: '9900015', namear: 'صنف تركيز تجريبي 250 مجم', price: 10, units: 200 }, { code: '9900016', namear: 'صنف تركيز تجريبي 500 مجم', price: 20, units: 200 }, { code: '9900001', namear: 'بانادول اكسترا 24 قرص', price: 54, units: 200 }, { code: '9900002', namear: 'فيتامين سي 1000 فوار', price: 55, units: 200 }, { code: '9900003', namear: 'صنف اختبار تسعة واربعين', price: 49, units: 200 });
snap.items.push({ code: '6223001234567', namear: 'شامبو تجريبي 200 مل', price: 55, units: 50 }, { code: '6223009999990', namear: 'صابون تجريبي', price: 20, units: 50 }, { code: '6223009999991', namear: 'بانادول إكسترا أدفانس 500 مجم 24 قرص فوار للمذاب في الماء بطعم الليمون والعسل — عبوة العائلة الكبيرة', price: 60, units: 50 });
snap.items.push({ code: '9910001', namear: 'ابا لاروش بوساي سيكابلاست بوم بي5 كريم مرطب ومهدئ للبشرة المتهيجة 40مل', price: 900, units: 3, nameen: 'LA ROCHE-POSAY CICAPLAST BAUME B5 REPAIRING SOOTHING CARE B5' }, { code: '9910003', namear: 'ابا فيشي مينرال 89 مقوي حيوية البشرة بحمض الهيالورونيك', price: 700, units: 3, nameen: 'VICHY MINERAL 89 HYALURONIC ACID SKIN FORTIFYING DAILY BOOSTER 50ML' }, { code: '9910002', namear: 'ابا فيتامينات ب المركبة اقراص', price: 55, units: 3, nameen: 'NEUROBION FORTE 100MG VITAMIN B1 B6 B12 FILM COATED TABLETS (.20 F.C. TAB)' });
const W = +(process.env.FB_W || 1920), H = +(process.env.FB_H || 1080), SHOTS = process.env.SHOTS || '';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'], headless: !process.env.HEADED });
const ctx = await browser.newContext({ viewport: { width: W, height: H }, locale: 'ar-EG', serviceWorkers: 'block' });
await ctx.route('**/*', r => { const u = r.request().url(); return u.startsWith(new URL(BASE).origin) || u.startsWith('data:') || u.startsWith('blob:') ? r.continue() : r.abort(); });
const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(String(e.message || e)));
await page.route('**/emergency/stock.json', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(snap) }));
await page.addInitScript(() => { try { if (!sessionStorage.getItem('s')) { localStorage.clear(); sessionStorage.setItem('s', '1'); } localStorage.setItem('nova-rx-language', 'ar'); localStorage.setItem('nova-ux1212', 'on'); localStorage.setItem('nova-fullscreen', 'off'); } catch {} window.print = () => {}; window.NOVA_STOCK_PROBE = true; });
await page.goto(BASE + 'index.html#sale');
await page.waitForFunction(() => window.novaCatalog && window.novaCatalog.source === 'STOCK LIVE' && window.novaPay && window.novaSales, null, { timeout: 30000 }); await page.waitForSelector('#mainSearchInput', { state: 'visible' }); await page.waitForTimeout(1500);
await page.getByRole('button', { name: 'افتح الوردية' }).first().click(); await page.waitForTimeout(600);
await page.locator('.nso-amt').fill('500'); await page.locator('#nsoWho').fill('منى'); await page.locator('.nso-actions button[type=submit]').click(); await page.waitForTimeout(3200);
/* packaged fixture made with the app's own API: 3 strips per box, 19.3333 boxes on hand → the balance reads «19 علبة + 1 شريط» */
await page.evaluate(() => { const C = window.novaCatalogApi, S = window.novaStock, U = window.novaUnits; const p = C.addItem({ name: '[اختبار] صنف تغليف 30 قرص', barcode: '9900099', price: 30, pack: 'علبة' }).item; U.setPackaging(p, { stripsPerBox: 3, unitsPerStrip: 10 }); const k = S.keyOf(p), ex = new Date(Date.now() + 400 * 864e5).toISOString().slice(0, 10); S.addLot({ key: k, name: p.name, lot: 'PK', expiry: ex, qty: 20, cost: 5 }); S.adjustFraction({ key: k, lot: 'PK', expiry: ex, qty: -0.6667, cost: 5 }, 'FIX-1/f0'); }); await page.waitForTimeout(500);
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean).map(Number); const run = n => !ONLY.length || ONLY.includes(n);
const A = Array.from({ length: 7 }, () => []); const atk = (i, n, c, d = '') => { A[i].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[item ${i + 1}] ` + n + (c || !d ? '' : '  ' + d.slice(0, 600))); };
const M = (k, v) => console.log('  MEASURED ' + k + ': ' + (typeof v === 'string' ? v : JSON.stringify(v)));
const shotN = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r58-${n}-${W}.png` }); };
const sleep = ms => page.waitForTimeout(ms);
const ev = (body, arg) => page.evaluate(new Function('arg', body), arg);
const page$ = () => page.evaluate(() => document.body.dataset.activePage);
const goStock = async who => { await page.locator('[data-page="products"]').first().click(); await sleep(900); if (await page.locator('#novaSaUser').isVisible().catch(() => false)) { await page.locator('#novaSaUser').fill(who); await page.getByRole('button', { name: 'موافقة' }).first().click(); } await sleep(2200); };
const ensureStock = async () => { if ((await page$()) !== 'products') await goStock('هاني'); };
const typeQ = async q => { await page.locator('#novaFilter').click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); if (q) await page.keyboard.type(q, { delay: 35 }); await sleep(900); };
const toTop = () => ev('for (const e of [document.querySelector(".nova-tbl-scroll"), document.getElementById("novaPageView"), document.scrollingElement]) if (e) e.scrollTop = 0; return 1;');
const resetSort = async () => { for (let i = 0; i < 4; i++) { const act = await ev('const b = [...document.querySelectorAll(".nova-sort-btn")].find(x => x.dataset.sortDir !== "none"); return b ? b.dataset.sort : null;'); if (!act) break; await page.locator('.nova-sort-btn[data-sort=' + act + ']').click(); await sleep(500); } };
const rowBal = () => ev('const r = [...document.querySelectorAll("#novaRows tr")].find(t => /بانادول 500 مجم/.test(t.innerText)); const c = r && r.querySelector("td.pc-stock .nova-stock-n"); return c ? c.textContent.trim() : null;');
const openPan = async () => { await page.locator('#novaRows tr', { hasText: 'بانادول 500 مجم' }).first().click(); await sleep(1100); };
const home = async () => { await ensureStock(); await typeQ(''); await resetSort(); await toTop(); await sleep(500); };
const setAp = async name => ev(`const b=document.querySelector('#nxAp b'); if(b){ b.textContent=arg; } window.dispatchEvent(new Event('resize')); return 1;`, name);
const RC = `const q=s=>document.querySelector(s); const R=e=>{if(!e||!e.getClientRects().length) return null; const r=e.getBoundingClientRect(); return [Math.round(r.left*10)/10,Math.round(r.top*10)/10,Math.round(r.width*10)/10,Math.round(r.height*10)/10];};`;
const openItem = async (txt = 'بانادول 500 مجم') => { await page.locator('#novaRows tr', { hasText: txt }).first().click(); await sleep(1100); };
const dlgUp = () => ev('return !!document.querySelector(".nova-ic-dialog")');
const closeWin = async () => { if (await dlgUp()) { await page.locator('.nova-ic-foot [data-ic-act="close"]').first().click(); await sleep(700); } };
const rowOne = () => ev('const t=document.querySelector("#novaRows tr.nova-row-focus"); const c=t&&t.querySelector("td.pc-stock .nova-stock-n"); return c?c.textContent.trim():null;');
const diff = (a, b) => a.map((v, i) => Math.round(Math.abs(v - b[i]) * 10) / 10);
const fresh = async () => { await closeWin(); await ensureStock(); await page.keyboard.press('Escape'); await typeQ(''); await sleep(300); };

const saveAdj = async qty => { await page.locator('.nova-ic-foot .nx-padj').click(); await sleep(500); await page.locator('#nova-ic-qty').fill(String(qty)); await page.locator('#nova-ic-adj-submit').click(); await sleep(900); };
const win = () => ev(RC + `const d=q('.nova-ic-dialog'); if(!d) return null; return {dlg:R(d), top:Math.round(d.getBoundingClientRect().top*10)/10, p:R(d.querySelector('.nova-ic-foot .nx-padj')||d.querySelector('.nx-fbar .btn[type=submit]')), foot:R(d.querySelector('.nova-ic-foot')||d.querySelector('.nx-fbar'))}`);
const noteRect = () => ev(RC + `const b=q('.nx-bnr'); const d=q('.nova-ic-dialog'); if(!b||!d) return null; const br=b.getBoundingClientRect(), dr=d.getBoundingClientRect(); const p=d.querySelector('.nova-ic-foot .nx-padj, .nx-fbar .btn[type=submit]'); const pr=p&&p.getBoundingClientRect(); const ov=(a,c)=>a&&c?Math.max(0,Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top))*Math.max(0,Math.min(a.right,c.right)-Math.max(a.left,c.left)):0; return {br:R(b), txt:b.textContent.trim().slice(0,90), ovDlg:ov(br,dr), ovPrimary:ov(br,pr), inFlow:getComputedStyle(b).position, parent:b.parentNode.className}`);
const sampler = () => ev(`window.__fr=[]; const f=()=>{const d=document.querySelector('.nova-ic-dialog'); if(d){const p=d.querySelector('.nova-ic-foot .nx-padj'); window.__fr.push([Math.round(d.getBoundingClientRect().top*10)/10, p?Math.round(p.getBoundingClientRect().top*10)/10:null])} window.__frq=requestAnimationFrame(f)}; f(); return 1`);
const sampled = () => ev('cancelAnimationFrame(window.__frq); return window.__fr');
// ---------- 1 the note (draft / saved) never moves the window
if (run(1)) {
  await home(); await typeQ('6229900360001'); await openItem(); const w0 = await win();
  await page.locator('.nova-ic-foot .nx-padj').click(); await sleep(500); await page.locator('#nova-ic-qty').fill('2'); await sampler(); await page.keyboard.press('Escape'); await sleep(600);
  const w1 = await win(), n1 = await noteRect(); const f1 = await sampled(); await shotN('i1-draft-note');
  const dd = ['top', 'p'].map(k => k === 'top' ? Math.abs(w0.top - w1.top) : Math.max(Math.abs(w0.p[0] - w1.p[0]), Math.abs(w0.p[1] - w1.p[1])));
  M('draft state — window top / primary button before → after the note', { before: [w0.top, w0.p], after: [w1.top, w1.p], note: n1 });
  atk(0, `DRAFT note: window top ${w0.top}→${w1.top} (Δ ${dd[0]} px), primary button ${JSON.stringify(w0.p)}→${JSON.stringify(w1.p)} (Δ ${dd[1]} px), both ≤2; the note is out of flow (${n1 && n1.inFlow}) and overlaps neither the window (${n1 && n1.ovDlg} px²) nor the primary button (${n1 && n1.ovPrimary} px²)`, dd[0] <= 2 && dd[1] <= 2 && n1 && n1.inFlow === 'fixed' && n1.ovDlg === 0 && n1.ovPrimary === 0);
  const tops = f1.map(x => x[0]); const spread = Math.max(...tops) - Math.min(...tops); atk(0, `every animation frame while the draft note appears keeps the window top within ${spread} px (${f1.length} frames)`, spread <= 2);
  // the draft is still there; now save
  await page.locator('.nova-ic-foot .nx-padj').click(); await sleep(500); await page.locator('#nova-ic-qty').fill('1'); await page.keyboard.press('Escape'); await sleep(300); await page.locator('.nova-ic-foot .nx-padj').click(); await sleep(500);
  await sampler(); await page.locator('#nova-ic-adj-submit').click(); await sleep(900);
  const w2 = await win(), n2 = await noteRect(); const f2 = await sampled(); await shotN('i1-saved-note');
  const sd = [Math.abs(w0.top - w2.top), Math.max(Math.abs(w0.p[0] - w2.p[0]), Math.abs(w0.p[1] - w2.p[1]))];
  M('saved state — window top / primary before → after the banner', { before: [w0.top, w0.p], after: [w2.top, w2.p], banner: n2 });
  atk(0, `SAVED banner: window top ${w0.top}→${w2.top} (Δ ${sd[0]} px), primary button Δ ${sd[1]} px, both ≤2; the banner overlaps neither the window (${n2 && n2.ovDlg} px²) nor the primary button (${n2 && n2.ovPrimary} px²) and is not in the window flow (${n2 && n2.inFlow}, child of ${n2 && n2.parent})`, sd[0] <= 2 && sd[1] <= 2 && n2 && n2.ovDlg === 0 && n2.ovPrimary === 0 && n2.inFlow === 'fixed');
  const tops2 = f2.map(x => x[0]); const sp2 = Math.max(...tops2) - Math.min(...tops2); atk(0, `every animation frame around the save keeps the window top within ${sp2} px (${f2.length} frames)`, sp2 <= 2);
  await page.keyboard.press('Control+z'); await sleep(900); await closeWin();
  // quiet undo (window closed): the confirmation never covers the search, a button or a row
  await typeQ('6229900360001'); await openItem(); await saveAdj(1); await closeWin(); await page.locator('#novaRows tr.nova-row-focus').first().hover(); await page.keyboard.press('Control+z'); await sleep(500);
  const qn = await ev(RC + `const e=q('#nxQuiet'); if(!e||e.hidden) return null; const r=e.getBoundingClientRect(); const hit=s=>{const x=q(s); if(!x) return 0; const b=x.getBoundingClientRect(); return Math.max(0,Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top))*Math.max(0,Math.min(r.right,b.right)-Math.max(r.left,b.left));}; const rows=[...document.querySelectorAll('#novaRows tr')].reduce((t,x)=>{const b=x.getBoundingClientRect(); return t+Math.max(0,Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top))*Math.max(0,Math.min(r.right,b.right)-Math.max(r.left,b.left))},0); return {r:R(e), txt:e.textContent, search:hit('#novaFilter'), hdr:hit('.nova-page-header'), rail:hit('.inv-rail'), rows, pe:getComputedStyle(e).pointerEvents}`);
  M('quiet confirmation (window closed)', qn);
  atk(0, `window closed + Ctrl+Z: the confirmation «${qn && qn.txt}» is a strip over the top bar only — overlap with the search ${qn && qn.search} px², the title/search header ${qn && qn.hdr} px², the filter row ${qn && qn.rail} px², table rows ${qn && qn.rows} px²; clicks pass through (${qn && qn.pe})`, !!qn && qn.search === 0 && qn.hdr === 0 && qn.rail === 0 && qn.rows === 0 && qn.pe === 'none');
  await typeQ('');
}
// ---------- 2 the management strip: whole names
if (run(2)) {
  await home(); await sleep(1200); const G = RC + `const rows=[...document.querySelectorAll('#novaRows tr')].slice(0,16).map(R); return {rows, th:R(q('.nova-prod-panel thead')), tbl:R(q('.nova-prod-panel')), search:R(q('#novaFilter')), menu:R(q('#novaInvMg .inv-links')), items:[...document.querySelectorAll('#novaInvMg .inv-links>*')].filter(e=>e.getClientRects().length).map(e=>{const l=e.querySelector('.nx-mgl'); const sp=document.createElement('span'); const cs=getComputedStyle(l||e); sp.style.cssText='position:absolute;visibility:hidden;white-space:nowrap;font:'+cs.font; sp.textContent=(l||e).textContent.trim(); document.body.appendChild(sp); const nat=sp.getBoundingClientRect().width; sp.remove(); const lr=(l||e).getBoundingClientRect(); return {r:R(e), h:e.classList.contains('nx-mg-h'), t:(l||e).textContent.trim(), nat:Math.round(nat), shown:Math.round(lr.width), clip:(l||e).scrollWidth>(l||e).clientWidth+1}}), strip:{sw:q('#novaInvMg .inv-links').scrollWidth, cw:q('#novaInvMg .inv-links').clientWidth}, hs:document.documentElement.scrollWidth>document.documentElement.clientWidth+1};`;
  const g0 = await ev(G); await page.locator('#nxMgBtn').click(); await sleep(500); const g1 = await ev(G); await shotN('i2-menu-open');
  M('menu items (label, natural text width, shown width, clipped)', g1.items.map(i => [i.t, i.nat, i.shown, i.clip]));
  atk(1, `all ${g1.items.filter(i => !i.h).length} Arabic names are whole: every label shows at least its natural text width (${g1.items.filter(i => !i.h).map(i => i.shown + '/' + i.nat).join(' ')}), none clipped, none an icon alone`, g1.items.filter(i => !i.h).length >= 5 && g1.items.every(i => i.shown + 1 >= i.nat && !i.clip && i.t.length >= 4));
  atk(1, `no horizontal scroll: strip scrollWidth ${g1.strip.sw} ≤ clientWidth ${g1.strip.cw}, page ${g1.hs ? 'scrolls' : 'does not scroll'} sideways; every target ≥44px high (${g1.items.filter(i => !i.h).map(i => i.r[3]).join(',')})`, g1.strip.sw <= g1.strip.cw + 1 && !g1.hs && g1.items.filter(i => !i.h).every(i => i.r[3] >= 44));
  const m = g1.menu || g1.items[0] && null; const mn = g1.menu; const hit = g1.rows.filter(r => r && mn && !(r[0] + r[2] <= mn[0] || mn[0] + mn[2] <= r[0] || r[1] + r[3] <= mn[1] || mn[1] + mn[3] <= r[1])).length;
  M('table/header/first row/search rects before → open', { before: [g0.tbl, g0.th, g0.rows[0], g0.search], open: [g1.tbl, g1.th, g1.rows[0], g1.search] }); const mv = [diff(g0.tbl, g1.tbl), diff(g0.th, g1.th), diff(g0.rows[0], g1.rows[0]), diff(g0.search, g1.search)]; const mx1 = Math.max(...mv.flat());
  await page.keyboard.press('Escape'); await sleep(400); const g2 = await ev(G); const mv2 = [diff(g0.tbl, g2.tbl), diff(g0.th, g2.th), diff(g0.rows[0], g2.rows[0])]; const mx2 = Math.max(...mv2.flat());
  atk(1, `the strip covers ${hit} table rows (menu ${JSON.stringify(mn)}, header ${JSON.stringify(g1.th)}); the table/header/first row/search move at most ${mx1} px when it opens and ${mx2} px after it closes (≤2)`, hit === 0 && mx1 <= 2 && mx2 <= 2 && mn[1] + mn[3] <= g1.th[1] + 1);
}
// ---------- 3 the primary button: same x and y in the item view and the quantity panel
if (run(3)) {
  await home(); await typeQ('6229900360001'); await openItem();
  const s0 = await win(); await page.locator('.nova-ic-foot .nx-padj').click(); await sleep(600); const s1 = await win(); await shotN('i3-adjust'); await page.locator('.nova-ic-foot [data-ic-act="cancel-adj"], .nx-fbar [data-ic-act="cancel-adj"]').first().click(); await sleep(500); const s2 = await win();
  await page.locator('.nx-e').click(); await sleep(600); const s3 = await win(); await shotN('i3-edit');
  const d01 = [Math.abs(s0.p[0] - s1.p[0]), Math.abs(s0.p[1] - s1.p[1]), Math.abs(s0.p[2] - s1.p[2]), Math.abs(s0.p[3] - s1.p[3])], d02 = [Math.abs(s0.p[0] - s2.p[0]), Math.abs(s0.p[1] - s2.p[1])];
  M('primary button [x, y, w, h] and window [x, y, w, h] per state', { view: [s0.p, s0.dlg], adjust: [s1.p, s1.dlg], back: [s2.p, s2.dlg], edit: [s3.p, s3.dlg] });
  atk(2, `item view → quantity panel: primary button x Δ ${d01[0]} px, y Δ ${d01[1]} px (view y ${s0.p[1]} / adjust y ${s1.p[1]}), size Δ ${d01[2]}×${d01[3]}; window top ${s0.dlg[1]} vs ${s1.dlg[1]}; all ≤2`, d01.every(v => v <= 2) && Math.abs(s0.dlg[1] - s1.dlg[1]) <= 2);
  atk(2, `and back to the item view: x Δ ${d02[0]} px, y Δ ${d02[1]} px (≤2)`, d02.every(v => v <= 2));
  M('edit panel (grows downward from the same top edge; primary at the same x)', { x: s3.p[0], y: s3.p[1], top: s3.dlg[1] }); atk(2, `edit panel: same window top (${s3.dlg[1]} vs ${s0.dlg[1]}) and the primary button at the same x (${s3.p[0]} vs ${s0.p[0]}); y differs by ${Math.abs(s3.p[1] - s0.p[1])} px because the form is taller (open question for Nova)`, Math.abs(s3.dlg[1] - s0.dlg[1]) <= 2 && Math.abs(s3.p[0] - s0.p[0]) <= 2);
  await page.keyboard.press('Escape'); await sleep(500); await page.keyboard.press('Escape'); await sleep(700); await closeWin(); await typeQ('');
}
// ---------- 4 the filter row stays under the search bar
if (run(4)) {
  await home(); const P = RC + `const v=document.getElementById('novaPageView'); const ap=q('#nxAp'), lock=q('#nxApLock'), add=q('#novaAddProductBtn')||q('[data-nx-add]')||q('.inv-acts .nova-inventory-action'), act=q('#novaStockChips .nova-stock-chip.active'); const hit=e=>{if(!e||!e.getClientRects().length) return null; const r=e.getBoundingClientRect(); const x=document.elementFromPoint(r.left+r.width/2, r.top+r.height/2); return !!x&&(x===e||e.contains(x))}; const rows=[...document.querySelectorAll('#novaRows tr')].filter(t=>t.getClientRects().length); return {st:v.scrollTop, hdr:R(q('.nova-page-header')), rail:R(q('.inv-rail')), th:R(q('.nova-prod-panel thead')), first:R(rows.find(t=>t.getBoundingClientRect().top>=q('.nova-prod-panel thead').getBoundingClientRect().bottom-1)), act:act&&[act.dataset.stockFilter, act.textContent.trim().slice(0,20), R(act), hit(act)], ap:[ap&&ap.textContent.trim().slice(0,24), R(ap), hit(ap)], lock:[R(lock), hit(lock)], add:[add&&add.textContent.trim().slice(0,14), R(add), hit(add)], search:R(q('#novaFilter'))}`;
  await page.locator('#novaStockChips [data-stock-filter=near]').click(); await sleep(700); await page.locator('#novaStockChips [data-stock-filter=all]').click(); await sleep(500);
  const a0 = await ev(P); await page.mouse.move(W / 2, H * 0.6); await page.mouse.wheel(0, 2 * H); await sleep(700); const a1 = await ev(P); await shotN('i4-scrolled');
  M('filter row at scroll 0 vs after two pages', { before: a0, after: a1 });
  const vis = k => a1[k] && a1[k][a1[k].length - 1] === true;
  atk(3, `after scrolling two pages (scrollTop ${a1.st}) the active filter chip ${JSON.stringify(a1.act && a1.act.slice(0, 2))}, the approver «${a1.ap[0]}», «قفل» and «${a1.add[0]}» are all visible and the click lands on them (${a1.act && a1.act[3]}, ${a1.ap[2]}, ${a1.lock[1]}, ${a1.add[2]})`, a1.st > H && a1.act && a1.act[3] === true && a1.ap[2] === true && a1.lock[1] === true && a1.add[2] === true);
  const hb = a1.hdr[1] + a1.hdr[3], rd = Math.abs(a1.rail[1] - a0.rail[1]), gap = a1.th[1] - (a1.rail[1] + a1.rail[3]);
  atk(3, `the row sits directly under the search header (rail top ${a1.rail[1]} vs rest ${a0.rail[1]}, Δ ${rd} px; header bottom ${hb}) and the table header sticks right under it (gap ${gap} px)`, rd <= 2 && gap >= 0 && gap <= 8);
  await toTop(); await sleep(1800); const a2 = await ev(P); M('after scrolling back to the top', a2); const dtb = [diff(a0.th, a2.th), diff(a0.rail, a2.rail), diff(a0.hdr, a2.hdr), diff(a0.first, a2.first)].flat();
  atk(3, `back at the top (scrollTop ${a2.st}) nothing was pushed: table header, first row and filter row are within ${Math.max(...dtb)} px of where they started (≤2); rest positions: header ${JSON.stringify(a0.th)} → ${JSON.stringify(a2.th)}`, Math.max(...dtb) <= 2);
  await page.locator('#novaStockChips [data-stock-filter=near]').click(); await sleep(600); await page.mouse.wheel(0, 0); await toTop(); await page.locator('#novaStockChips [data-stock-filter=all]').click(); await sleep(400);
}
// ---------- 5 Enter opens the first result
if (run(5)) {
  await home(); await typeQ('بانادول'); const first = await ev('const r=document.querySelector("#novaRows tr.nova-row-focus"); return {bc:r.querySelector("td.pc-bar").textContent.trim(), st:r.querySelector("td.pc-stock .nova-stock-n").dataset.stockState||"known", n:document.querySelectorAll("#novaRows tr.nova-row-focus").length}');
  const before = await ev('return JSON.stringify([(window.novaSales&&window.novaSales.list?window.novaSales.list().length:0), document.body.dataset.activePage])');
  await page.keyboard.press('Enter'); await sleep(900); const o = await ev(`const d=document.querySelector(".nova-ic-dialog"); return d?d.querySelector(".nova-ic-meta strong").textContent.trim():null`); const after = await ev('return JSON.stringify([(window.novaSales&&window.novaSales.list?window.novaSales.list().length:0), document.body.dataset.activePage])'); await shotN('i5-enter-first');
  M('«بانادول» + Enter at once', { results: first.n, firstRow: first, opened: o });
  atk(4, `type «بانادول» (${first.n} results) and press Enter right away: the window of the FIRST result opens (first row ${first.bc} [${first.st}], window ${o}); first row has a known balance (${first.st !== 'unknown'}); nothing added (${before} → ${after})`, !!o && o === first.bc && first.st !== 'unknown' && before === after);
  await closeWin(); await typeQ('بانادول'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown'); await sleep(200); const sel = await ev('const rows=[...document.querySelectorAll("#novaRows tr.nova-row-focus")]; const r=rows.find(x=>x.classList.contains("nx-rsel")); return r&&r.querySelector("td.pc-bar").textContent.trim()'); await page.keyboard.press('Enter'); await sleep(900); const o2 = await ev(`const d=document.querySelector(".nova-ic-dialog"); return d?d.querySelector(".nova-ic-meta strong").textContent.trim():null`);
  atk(4, `with the arrows the selected row still opens (selected ${sel}, window ${o2})`, !!o2 && o2 === sel); await closeWin();
  await typeQ(''); await page.keyboard.press('Enter'); await sleep(500); atk(4, `Enter in an empty search opens nothing (${await dlgUp()})`, !(await dlgUp()));
}
// ---------- decision 3: approval bound to the shift
const decA = [[], []];
if (run(6)) {
  await home(); const stored = await ev('return localStorage.getItem("nx-shift-ap")'); const shiftOpen = await ev('const s=JSON.parse(localStorage.getItem("nova-rx-shift-v1")||"{}"); return String(s.openedAt||"")'); M('stored approval / shift openedAt', stored + ' | ' + shiftOpen);
  await ev('sessionStorage.removeItem("nx-shift-ap"); return 1'); await page.reload(); await sleep(4000); await page.locator('[data-page="products"]').first().click().catch(() => {}); await sleep(1800); const g2 = await page.locator('#novaSaUser').isVisible().catch(() => false); const on2 = await page$();
  atk(5, `[decision 3] reload in the same shift (session storage gone): no approval box (${g2}), stock open (${on2})`, !g2 && on2 === 'products');
  const p2 = await ctx.newPage(); await p2.route('**/emergency/stock.json', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(snap) })); await p2.goto(BASE + 'index.html#products'); await p2.waitForTimeout(5000);
  const t2 = await p2.evaluate(() => ({ page: document.body.dataset.activePage, gate: !!document.querySelector('#novaSaUser') })); await p2.close();
  atk(5, `[decision 3] a NEW tab in the same shift opens the stock with no box (page ${t2.page}, box ${t2.gate})`, t2.page === 'products' && !t2.gate);
  await ensureStock(); await ev('const s=JSON.parse(localStorage.getItem("nova-rx-shift-v1")||"{}"); s.openedAt=Date.now()+5; localStorage.setItem("nova-rx-shift-v1", JSON.stringify(s)); return 1'); await sleep(1500); let g4 = await page.locator('#novaSaUser').isVisible().catch(() => false); if (!g4) { await page.locator('[data-page="sale"]').first().click(); await sleep(800); await page.locator('[data-page="products"]').first().click(); await sleep(1500); g4 = await page.locator('#novaSaUser').isVisible().catch(() => false); } const ls4 = await ev('return localStorage.getItem("nx-shift-ap")');
  atk(5, `[decision 3] a DIFFERENT shift (openedAt changed): the box asks again (${g4}) and the old approval is wiped from storage (${ls4})`, g4 && ls4 === null);
  if (g4) { await page.locator('#novaSaUser').fill('هاني'); await page.getByRole('button', { name: 'موافقة' }).first().click(); await sleep(1500); }
  await ensureStock(); await page.locator('#nxApLock').click(); await sleep(1200); await page.locator('[data-page="products"]').first().click(); await sleep(1200); const g3 = await page.locator('#novaSaUser').isVisible().catch(() => false); const ls = await ev('return localStorage.getItem("nx-shift-ap")');
  atk(5, `[decision 3] the manual «قفل» brings the box back (${g3}) and clears the stored approval (${ls})`, g3 && ls === null);
  if (g3) { await page.locator('#novaSaUser').fill('هاني'); await page.getByRole('button', { name: 'موافقة' }).first().click(); await sleep(1500); }
}
// ---------- decision 5: drafts survive the window
if (run(7)) {
  await home(); await typeQ('6229900360001'); await openItem(); await page.locator('.nova-ic-foot .nx-padj').click(); await sleep(500); await page.locator('#nova-ic-qty').fill('3'); await page.locator('#nova-ic-note').fill('ملحوظة مسودة اختبار'); await sleep(200);
  await page.keyboard.press('Escape'); await sleep(500); await page.keyboard.press('Escape'); await sleep(700); const closed = !(await dlgUp());
  await openItem(); await sleep(600); const v = await ev('const q=document.getElementById("nova-ic-qty"), n=document.getElementById("nova-ic-note"); return {adj:!!document.getElementById("nova-ic-adj-sec"), qty:q&&q.value, note:n&&n.value, bal:(document.querySelector("[data-ic-onhand]")||{}).textContent}'); await shotN('d5-draft-back');
  M('draft after Esc + closing the window + reopening the item', v);
  atk(6, `[decision 5] draft typed, Esc, window closed (${closed}), item reopened: the panel is back with qty «${v.qty}» and note «${v.note}»`, closed && v.adj && v.qty === '3' && v.note === 'ملحوظة مسودة اختبار');
  await page.locator('[data-ic-act="cancel-adj"]').first().click(); await sleep(500); await closeWin(); await openItem(); await sleep(500); const v2 = await ev('return !!document.getElementById("nova-ic-adj-sec")');
  atk(6, `[decision 5] an explicit «إلغاء» clears the draft: reopening shows the plain item view (panel open: ${v2})`, !v2);
  await page.locator('.nova-ic-foot .nx-padj').click(); await sleep(500); const q3 = await ev('return document.getElementById("nova-ic-qty").value'); atk(6, `[decision 5] and the quantity box is fresh (${q3})`, q3 === '1' || q3 === '');
  await page.locator('#nova-ic-qty').fill('1'); await page.locator('#nova-ic-note').fill('مسودة تتحفظ'); await page.locator('#nova-ic-adj-submit').click(); await sleep(900); await closeWin(); await openItem(); await sleep(500); const v3 = await ev('return !!document.getElementById("nova-ic-adj-sec")'); atk(6, `[decision 5] after a SAVE the draft is gone (panel open: ${v3})`, !v3);
  await page.keyboard.press('Control+z'); await sleep(900); await closeWin(); await typeQ('');
}

const pts = A.map(a => a.length > 0 && a.every(Boolean)); const passed = pts.filter(Boolean).length, ran = A.filter(a => a.length).length;
const base = errors.length === 0; if (!base) console.log('PAGE ERRORS: ' + errors.slice(0, 5).join(' | '));
console.log('RUBRIC (own, not independent): an item passes only when ALL its asserts hold; 5 items + 2 decisions (7 rows) + a clean console.');
console.log(`كاشير مستعجل R58 (شاشة المخزون) at ${W}x${H}: items ${passed}/${ran} [${pts.map(Number).join(',')}] counts [${A.map(a => a.length).join(',')}] console ${base ? 'clean' : 'ERRORS'}`);
await browser.close(); if ((!ONLY.length && passed < 7) || !base) { console.log('FANBOY R58 FAILED'); process.exit(1); } console.log(`FANBOY R58 all items pass at ${W}x${H}`);
