// FANBOY-R59 (Nova independent mouse verdict on fb57: 8.8/10, target 9): real mouse + REAL KEYBOARD + real typing at FB_W x FB_H (1366 and 1920), the STOCK screen only. Every assert prints its own measurement definition.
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
const A = Array.from({ length: 5 }, () => []); const atk = (i, n, c, d = '') => { A[i].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[item ${i + 1}] ` + n + (c || !d ? '' : '  ' + d.slice(0, 600))); };
const M = (k, v) => console.log('  MEASURED ' + k + ': ' + (typeof v === 'string' ? v : JSON.stringify(v)));
const shotN = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r59-${n}-${W}.png` }); };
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
const NAMES = ['الجرد', 'ملصقات الرف', 'دفتر المراقبة', 'استيراد وفواتير', 'استيراد أصناف', 'قراءة فاتورة مشتريات'];
// ---------- 1 the management strip: whole names, ≥44 px targets, never over the filter row / approver / data rows, closes from its own button
if (run(1)) {
  await home();
  const base = await ev(RC + `const rows=[...document.querySelectorAll('#novaRows tr')].slice(0,3).map(t=>R(t)); return {rows, rail:R(q('.inv-rail')), btn:R(q('#nxMgBtn')), ap:R(q('#nxAp')), chips:[...document.querySelectorAll('#novaStockChips .nova-stock-chip')].map(c=>R(c))};`);
  await page.locator('#nxMgBtn').click(); await sleep(900); await shotN('i1-strip-open');
  const s = await ev(RC + `const mg=q('#novaInvMg'); const mr=R(mg); const items=[...mg.querySelectorAll('.inv-link,.nova-inventory-action,.nx-mg-dup,.nx-mg-h')].filter(e=>e.getClientRects().length).map(e=>{const l=e.querySelector('.nx-mgl')||e; const r=e.getBoundingClientRect(); const lr=l.getBoundingClientRect(); return {t:l.textContent.trim(), w:Math.round(r.width), h:Math.round(r.height), whole:l.scrollWidth<=l.clientWidth+1 && lr.left>=mr[0]-1 && lr.right<=mr[0]+mr[2]+1, inside:r.left>=mr[0]-1&&r.right<=mr[0]+mr[2]+1&&r.top>=mr[1]-1&&r.bottom<=mr[1]+mr[3]+1, head:e.classList.contains('nx-mg-h')};});
    const ov=(a,b)=>!a||!b?0:Math.max(0,Math.min(a[0]+a[2],b[0]+b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[1]+a[3],b[1]+b[3])-Math.max(a[1],b[1]));
    const rows=[...document.querySelectorAll('#novaRows tr')].slice(0,3).map(t=>R(t)); const hit=s=>{const e=q(s); if(!e) return null; const r=e.getBoundingClientRect(); const x=document.elementFromPoint(r.left+r.width/2, r.top+r.height/2); return !!x&&(x===e||e.contains(x));};
    return {mr, items, ovRows:rows.reduce((a,r)=>a+ov(mr,r),0), ovRail:ov(mr,R(q('.inv-rail'))), ovAp:ov(mr,R(q('#nxAp'))), ovBtn:ov(mr,R(q('#nxMgBtn'))), ovChips:[...document.querySelectorAll('#novaStockChips .nova-stock-chip')].reduce((a,c)=>a+ov(mr,R(c)),0), hitAp:hit('#nxAp'), hitBtn:hit('#nxMgBtn'), hitAll:hit('#novaStockChips .nova-stock-chip'), hitLow:[...document.querySelectorAll('#novaStockChips .nova-stock-chip:not(:disabled)')].map(c=>{const r=c.getBoundingClientRect(); const x=document.elementFromPoint(r.left+r.width/2, r.top+r.height/2); return !!x&&(x===c||c.contains(x));}).every(Boolean), rows};`);
  M('strip', s);
  const labs = s.items.map(i => i.t).join(' | '); M('strip labels', labs);
  atk(0, `all names present and whole (${labs})`, NAMES.every(n => s.items.some(i => i.t.includes(n))) && s.items.every(i => i.whole), JSON.stringify(s.items.filter(i => !i.whole)));
  atk(0, `every target ≥44px tall (${s.items.filter(i => !i.head).map(i => i.h).join(',')})`, s.items.filter(i => !i.head).every(i => i.h >= 44));
  atk(0, `strip overlaps no filter chip (${s.ovChips} px²), not the approver (${s.ovAp}), not the menu button (${s.ovBtn}), not the rail (${s.ovRail}), no data row (${s.ovRows})`, !s.ovChips && !s.ovAp && !s.ovBtn && !s.ovRail && !s.ovRows);
  atk(0, `filters + approver + menu button are the top element at their centre while the strip is open (chip all ${s.hitAll}, every enabled chip ${s.hitLow}, approver ${s.hitAp}, button ${s.hitBtn})`, s.hitAll && s.hitLow && s.hitAp && s.hitBtn);
  const mv = s.rows.map((r, i) => Math.max(...diff(r, base.rows[i]))); atk(0, `table rows did not move (max Δ ${Math.max(...mv)} px)`, Math.max(...mv) <= 2);
  await page.locator('#nxMgBtn').click(); await sleep(600); const closed = await ev(`const m=document.getElementById('novaInvMg'); return !m||!m.getClientRects().length||getComputedStyle(m).display==='none'||getComputedStyle(m).visibility==='hidden';`);
  atk(0, 'the strip closes from its own button', closed); await shotN('i1-strip-closed');
}
// ---------- 2 one window height: primary button at the same x/y in item / quantity / edit and for every item
if (run(2)) {
  const items = [['بانادول 500 مجم', '6229900360001'], ['بانادول إكسترا أدفانس', null], ['صنف تغليف 30 قرص', null], ['شامبو تجريبي', null]];
  const table = [];
  for (const [txt] of items) {
    await home(); await typeQ(txt.split(' ').slice(0, 2).join(' ')); await openItem(txt);
    const a = await win(); if (!a) { atk(1, `${txt}: window opened`, false); continue; }
    await page.locator('.nova-ic-foot .nx-padj').click(); await sleep(600); const b = await win(); const qOK = await ev('return !!document.querySelector("#nova-ic-adj-sec, .nova-ic-adj-btns")');
    await page.locator('[data-ic-act="cancel-adj"]').first().click().catch(() => {}); await sleep(500);
    await page.locator('.nova-ic-dialog .nx-e').first().click(); await sleep(700); const c = await win(); const ed = await ev('return !!document.querySelector("#nova-ic-edit-form")'); if (!ed) c.p = null;
    table.push({ item: txt, forms: [qOK, !!c.p], item_x_y: a.p && a.p.slice(0, 2), qty_x_y: b && b.p && b.p.slice(0, 2), edit_x_y: c && c.p && c.p.slice(0, 2), dlgH: [a.dlg[3], b && b.dlg[3], c && c.dlg[3]], top: [a.top, b && b.top, c && c.top] });
    await shotN('i2-' + table.length + '-edit'); await page.locator('[data-ic-act="cancel-edit"]').first().click().catch(() => {}); await sleep(400); await closeWin();
  }
  M('primary button x/y table', table); console.log(table.map(r => `  ${r.item} (forms open: ${r.forms}): item ${r.item_x_y} qty ${r.qty_x_y} edit ${r.edit_x_y} | window height ${r.dlgH} | top ${r.top}`).join('\n'));
  const all = table.flatMap(r => [r.item_x_y, r.qty_x_y, r.edit_x_y]).filter(Boolean); const spread = [0, 1].map(k => Math.max(...all.map(p => p[k])) - Math.min(...all.map(p => p[k])));
  atk(1, `primary button across 3 states × ${table.length} items: x spread ${spread[0]} px, y spread ${spread[1]} px (≤2)`, all.length === table.length * 3 && table.every(r => r.forms[0] && r.forms[1]) && spread[0] <= 2 && spread[1] <= 2);
  const hs = table.flatMap(r => r.dlgH); atk(1, `window height is one value (${Math.min(...hs)}–${Math.max(...hs)})`, Math.max(...hs) - Math.min(...hs) <= 2);
}
// ---------- 3 the filter row + approver stay reachable after scrolling two pages (without and with an active filter)
if (run(3)) {
  await page.evaluate(() => { const C = window.novaCatalogApi, S = window.novaStock; if (window.__r59) return; window.__r59 = 1; for (let i = 0; i < 45; i++) { const p = C.addItem({ name: '[اختبار] قريب ' + i, barcode: '99300' + String(i).padStart(2, '0'), price: 10 + i, pack: 'علبة' }).item; S.addLot({ key: S.keyOf(p), name: p.name, lot: 'NX' + i, expiry: new Date(Date.now() + 20 * 864e5).toISOString().slice(0, 10), qty: 5, cost: 3 }); } }); await sleep(800);
  const probe = async tag => { const r = await ev(RC + `const v=q('#novaPageView'); const h=v.clientHeight; v.scrollTop=h*2; return h;`); await sleep(1500); const m = await ev(RC + `const hit=s=>{const e=q(s); if(!e) return null; const r=e.getBoundingClientRect(); const x=document.elementFromPoint(r.left+r.width/2, r.top+r.height/2); return !!x&&(x===e||e.contains(x));}; const v=q('#novaPageView'); return {sc:Math.round(v.scrollTop), vh:v.clientHeight, hdr:R(q('.nova-page-header')), rail:R(q('.inv-rail')), ap:R(q('#nxAp')), act:R(q('#novaStockChips .nova-stock-chip.active')), hitAp:hit('#nxAp'), hitChip:hit('#novaStockChips .nova-stock-chip.active')||hit('#novaStockChips [data-stock-filter=all]'), hitLow:hit('#novaStockChips [data-stock-filter=low]'), hitBtn:hit('#nxMgBtn')};`); await shotN('i3-' + tag); return m; };
  await home(); const m1 = await probe('nofilter'); M('no filter', m1);
  atk(2, `no filter, scrolled ${m1.sc}px (~${(m1.sc / m1.vh).toFixed(1)} pages): filter row top ${m1.rail && m1.rail[1]} is right under the header (bottom ${m1.hdr && m1.hdr[1] + m1.hdr[3]}), chips ${m1.hitChip}, approver ${m1.hitAp}, menu button ${m1.hitBtn} clickable`, m1.sc > m1.vh * 1.5 && m1.rail && m1.rail[1] < 140 && m1.hitChip && m1.hitAp && m1.hitBtn);
  await ev(`document.getElementById('novaPageView').scrollTop=0; return 1`); await sleep(900); await page.locator('#novaStockChips [data-stock-filter=near]').click(); await sleep(1200); const rn = await ev('return document.querySelectorAll("#novaRows tr").length');
  const m2 = await probe('filter'); M('active filter near-expiry; rows ' + rn, m2);
  atk(2, `active filter «قريب الانتهاء» (${rn} rows), scrolled ${m2.sc}px: the active chip (${m2.act && m2.act[1]}) and approver stay on screen, clickable (chip ${m2.hitChip}, approver ${m2.hitAp})`, m2.sc > m2.vh * 1.5 && m2.act && m2.act[1] < 140 && m2.hitChip && m2.hitAp);
  await ev(`document.getElementById('novaPageView').scrollTop=0; return 1`); await sleep(700); await page.locator('#novaStockChips [data-stock-filter=near]').click(); await sleep(900);
}
// ---------- 5 counts while searching are labelled «في البحث»; a zero never looks global
if (run(5)) {
  await home(); await typeQ('بانادول'); await sleep(900); await shotN('i5-search');
  const c = await ev(RC + `return {nxq:q('.inv-rail').getAttribute('data-nxq'), chips:[...document.querySelectorAll('#novaStockChips .nova-stock-chip')].map(ch=>{const b=ch.querySelector('b'); const a=getComputedStyle(b,'::after'); return {k:ch.dataset.stockFilter, n:b.textContent.trim(), lab:a.content, dis:ch.disabled, title:ch.title, r:R(ch), br:R(b)};}), res:(q('#nxQRes')||{}).textContent};`);
  M('chips in search', c);
  atk(4, `while searching, every chip count carries the visible label «في البحث» (${c.chips.map(x => x.k + '=' + x.n + ' ' + x.lab).join('; ')})`, c.chips.length >= 4 && c.chips.every(x => /في البحث/.test(x.lab)));
  atk(4, `zero chips (${c.chips.filter(x => /^[0٠]$/.test(x.n)).map(x => x.k).join(',') || 'none'}) say they are inside the search: ${c.chips.filter(x => x.dis).map(x => x.title).join(' / ') || 'n/a'}`, c.chips.filter(x => x.dis).every(x => /نتائج البحث/.test(x.title)));
  atk(4, 'the labelled counts fit the chip (label inside the chip box)', c.chips.every(x => x.br[1] >= x.r[1] - 1 && x.br[1] + x.br[3] <= x.r[1] + x.r[3] + 1));
  await typeQ(''); await sleep(700);
  const g = await ev(`return [...document.querySelectorAll('#novaStockChips .nova-stock-chip b')].map(b=>getComputedStyle(b,'::after').content)`);
  atk(4, `no search: no label (${g.join(',')})`, g.every(x => x === 'none' || x === 'normal' || x === '""'));
}
// ---------- 4 the «new version» bar: never on a fresh load of the same build; once when a newer build really arrives (service worker ENABLED, own context)
if (run(4)) {
  const sctx = await browser.newContext({ viewport: { width: W, height: H }, locale: 'ar-EG' }); const sp = await sctx.newPage();
  await sp.addInitScript(() => { try { localStorage.setItem('nova-rx-language', 'ar'); } catch (e) {} });
  const O = new URL(BASE).origin; let mode = 'same'; const ver = 'x' + Date.now();
  await sctx.route('**/*', async r => { const u = r.request().url(); if (!u.startsWith(O) && !u.startsWith('data:') && !u.startsWith('blob:')) return r.abort(); const p = new URL(u).pathname;
    if (process.env.DBG && /sw\.js$|index\.html$/.test(p)) console.log('  route', mode, p);
    if (mode !== 'same' && /\/sw\.js$/.test(p)) { const res = await r.fetch({ url: u.replace('.localhost', '.localhost').replace(/\/\/[^/]+/, '//127.0.0.1:' + new URL(u).port) }); const hh = res.headers(), tx = await res.text(); return r.fulfill({ status: 200, body: (mode === 'newer' ? tx.replace(/nova-rx-shell-v7-[0-9a-f]+/, 'nova-rx-shell-v7-' + ver) : tx) + '\n// ' + mode + ver, headers: (() => { const h = { ...hh, 'cache-control': 'no-store' }; delete h['content-length']; delete h['content-encoding']; return h; })() }); }
    if (mode === 'newer' && (p === '/' || /\/index\.html$/.test(p))) { const res = await r.fetch({ url: u.replace('.localhost', '.localhost').replace(/\/\/[^/]+/, '//127.0.0.1:' + new URL(u).port) }); const hh2 = res.headers(); let b = await res.text(); b = b.replace(/\/assets\/app-(\d+-[a-z0-9-]+)\.([0-9a-f]+)\.js/, (m, a, h) => '/assets/app-' + a + '.' + h + '.js?newbuild=' + ver); return r.fulfill({ status: 200, body: b, headers: (() => { const h = { ...hh2 }; delete h['content-length']; delete h['content-encoding']; return h; })() }); }
    return r.continue(); });
  await sp.goto(BASE + 'index.html#sale'); await sp.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, { timeout: 30000 }).catch(() => {});
  await sp.reload(); await sp.waitForTimeout(6000);
  const bars = () => sp.evaluate(() => document.querySelectorAll('#novaUpdBar').length);
  const ctl = await sp.evaluate(() => !!navigator.serviceWorker.controller); const b0 = await bars();
  atk(3, `fresh load of the same build (service worker controlling: ${ctl}): no update bar (${b0})`, b0 === 0);
  // a new service worker taking over fires «controllerchange» (the update bar's only trigger). Same build in the cache → nothing; a newer index.html in the cache (what a new worker precaches) → the bar, once.
  await sp.evaluate(() => navigator.serviceWorker.dispatchEvent(new Event('controllerchange'))); await sp.waitForTimeout(2500); const b1 = await bars();
  atk(3, `a worker takeover with the SAME app files (cache holds the same index.html): still no bar (${b1})`, b1 === 0);
  await sp.evaluate(async ver => { const k = (await caches.keys()).find(x => x.indexOf('nova-rx-shell-') === 0); const c = await caches.open(k); const r = await c.match('/index.html'); let h = await r.text(); h = h.replace(/\/assets\/app-(\d+-[a-z0-9-]+)\.([0-9a-f]+)\.js/, (m, a, x) => '/assets/app-' + a + '.' + x + 'n.js'); await c.put('/index.html', new Response(h, { headers: { 'content-type': 'text/html' } })); }, ver);
  await sp.evaluate(() => navigator.serviceWorker.dispatchEvent(new Event('controllerchange'))); await sp.waitForTimeout(2500); const b2 = await bars(); if (SHOTS) await sp.screenshot({ path: `${SHOTS}/r59-i4-bar-${W}.png` });
  await sp.evaluate(() => navigator.serviceWorker.dispatchEvent(new Event('controllerchange'))); await sp.waitForTimeout(1500); const b3 = await bars();
  atk(3, `a newer build in the cache (other app file hash): the bar appears (${b2}) and stays single after another takeover (${b3})`, b2 === 1 && b3 === 1);
  await sctx.close();
}
console.log('console errors:', JSON.stringify(errors.slice(0, 3)));
const bad = A.flat().filter(x => !x).length; console.log(bad ? `FAIL ${bad}` : 'ALL PASS ' + A.flat().length); await browser.close(); process.exit(bad ? 1 : 0);
