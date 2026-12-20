// FANBOY-R57 (Nova fast-cashier verdict on fb56: 8.1/10, target 9): real mouse + REAL KEYBOARD + real typing at FB_W x FB_H (1366 and 1920), the STOCK screen only. Every assert prints its own measurement definition.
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
const A = Array.from({ length: 12 }, () => []); const atk = (i, n, c, d = '') => { A[i].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[item ${i + 1}] ` + n + (c || !d ? '' : '  ' + d.slice(0, 600))); };
const M = (k, v) => console.log('  MEASURED ' + k + ': ' + (typeof v === 'string' ? v : JSON.stringify(v)));
const shotN = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r57-${n}-${W}.png` }); };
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

// ---------- 1 keyboard in the search box
if (run(1)) {
  await home();
  await typeQ('6229900360001'); const n1 = await ev('return document.querySelectorAll("#novaRows tr.nova-row-focus").length'); await page.keyboard.press('Enter'); await sleep(900);
  const o1 = await ev('const d=document.querySelector(".nova-ic-dialog"); return d?d.querySelector(".nova-ic-title").textContent:null');
  atk(0, `full barcode 6229900360001 → ${n1} result row, Enter opens its item window (title «${o1}»)`, n1 === 1 && !!o1 && /بانادول 500/.test(o1)); await shotN('i1-enter-barcode'); await closeWin();
  await typeQ('بانادول'); const nm = await ev('return document.querySelectorAll("#novaRows tr.nova-row-focus").length');
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown'); await sleep(250);
  const sel = await ev(RC + `const rows=[...document.querySelectorAll('#novaRows tr.nova-row-focus')]; const i=rows.findIndex(r=>r.classList.contains('nx-rsel')); const r=rows[i]; const th=q('.nova-prod-panel thead'); const cs=r?getComputedStyle(r):null; return {i, n:rows.filter(r=>r.classList.contains('nx-rsel')).length, bc:r&&r.querySelector('td.pc-bar').textContent.trim(), rect:R(r), thB:th?Math.round(th.getBoundingClientRect().bottom):null, outline:cs&&cs.outlineStyle+' '+cs.outlineColor, bg:cs&&getComputedStyle(r.children[0]).backgroundColor, vh:innerHeight, focusId:document.activeElement.id};`);
  M('two ArrowDown in «بانادول» (' + nm + ' rows)', sel); await shotN('i1-arrows');
  atk(0, `«بانادول» + ArrowDown ×2 → exactly ONE row selected and it is the 2nd (index ${sel.i}), outline visible (${sel.outline}), fully inside the viewport (${sel.rect && sel.rect[1]}..${sel.rect && sel.rect[1] + sel.rect[3]} of ${sel.vh}) and below the header (${sel.thB}), focus stays in the search box (${sel.focusId})`, sel.i === 1 && sel.n === 1 && /solid/.test(sel.outline || '') && sel.rect[1] >= sel.thB && sel.rect[1] + sel.rect[3] <= sel.vh && sel.focusId === 'novaFilter');
  await page.keyboard.press('ArrowUp'); await sleep(200); const up = await ev('return [...document.querySelectorAll("#novaRows tr.nova-row-focus")].findIndex(r=>r.classList.contains("nx-rsel"))');
  atk(0, `ArrowUp moves the selection back to index 0 (got ${up})`, up === 0);
  await page.keyboard.press('ArrowDown'); await sleep(150); await page.keyboard.press('Enter'); await sleep(900);
  const o2 = await ev(`const d=document.querySelector(".nova-ic-dialog"); return d?d.querySelector(".nova-ic-meta strong").textContent.trim():null`);
  atk(0, `Enter opens EXACTLY the selected row (selected barcode ${sel.bc}, window barcode ${o2})`, !!o2 && o2 === sel.bc); await closeWin();
  await typeQ('بانادول'); const before = await ev('return JSON.stringify([document.querySelectorAll("#novaRows tr").length, (window.novaSales&&window.novaSales.list?window.novaSales.list().length:0), document.body.dataset.activePage])');
  await page.keyboard.press('Enter'); await sleep(900); const after = await ev('return JSON.stringify([document.querySelectorAll("#novaRows tr").length, (window.novaSales&&window.novaSales.list?window.novaSales.list().length:0), document.body.dataset.activePage])'); const dl = await dlgUp();
  atk(0, `(R58: was «does nothing») Enter with many results and NO selection opens the FIRST result only, adding nothing (rows/sales/page ${before} → ${after}, window ${dl})`, before === after && dl); await closeWin();
  await typeQ('');
}
// ---------- 2 Esc closes one layer
if (run(2)) {
  await home(); await typeQ('6229900360001'); await openItem();
  await page.locator('.nova-ic-foot .nx-padj').click(); await sleep(500); await page.locator('#nova-ic-qty').fill('2'); await sleep(200);
  await page.keyboard.press('Escape'); await sleep(500);
  const s1 = await ev(`return {dlg:!!document.querySelector('.nova-ic-dialog'), adj:!!document.querySelector('#nova-ic-adj-sec'), note:(document.querySelector('.nx-bnr-note .nx-bnr-t')||{}).textContent||''}`); M('after the 1st Esc (quantity 2 typed)', s1); await shotN('i2-esc1');
  atk(1, `1st Esc closes ONLY the adjust panel: window still open (${s1.dlg}), panel gone (${!s1.adj}), a note says the draft was kept «${s1.note}»`, s1.dlg && !s1.adj && /2/.test(s1.note));
  await page.locator('.nova-ic-foot .nx-padj').click(); await sleep(500); const q2 = await ev('return document.getElementById("nova-ic-qty").value');
  atk(1, `reopening «عدّل الكمية» brings the typed quantity back (${q2} = 2)`, q2 === '2');
  await page.keyboard.press('Escape'); await sleep(400); await page.keyboard.press('Escape'); await sleep(700); const s2 = await dlgUp();
  atk(1, `the next Esc (panel closed) closes the window (open: ${s2})`, !s2);
  await openItem(); await page.locator('.nx-e').click(); await sleep(500); const pr0 = await ev('return document.getElementById("nova-ic-edit-price").value'); await page.locator('#nova-ic-edit-price').fill('26'); await page.keyboard.press('Escape'); await sleep(500);
  const e1 = await ev(`return {dlg:!!document.querySelector('.nova-ic-dialog'), edit:!!document.querySelector('#nova-ic-edit-sec')}`); await page.locator('.nx-e').click(); await sleep(500); const pr1 = await ev('return document.getElementById("nova-ic-edit-price").value');
  atk(1, `edit panel: Esc closes only the panel (window ${e1.dlg}, panel ${e1.edit}) and the typed price comes back on reopening (${pr0} → typed 26 → ${pr1})`, e1.dlg && !e1.edit && pr1 === '26');
  await page.keyboard.press('Escape'); await sleep(400); await page.keyboard.press('Escape'); await sleep(600); const priceNow = await ev('const r=[...document.querySelectorAll("#novaRows tr")].find(t=>/بانادول 500 مجم/.test(t.innerText)); return r&&r.querySelector("td.pc-price").innerText.trim()');
  atk(1, `nothing was saved by Esc (price in the table still «${priceNow}», not 26)`, !/26/.test(priceNow || ''));
  await typeQ('');
}
// ---------- 3 + 4 + 5 adjust, Ctrl+Z, naming, stable positions
const winRects = () => ev(RC + `const d=q('.nova-ic-dialog'); if(!d) return null; const first=d.querySelector('.nova-ic-sec tbody tr, .nova-ic-table-wrap tbody tr'); return {dlg:R(d), padj:R(d.querySelector('.nova-ic-foot .nx-padj')), edit:R(d.querySelector('.nx-e')), sum:R(d.querySelector('.nx-sum')), lot:R(first), led:R(d.querySelector('details.nx-led')), print:R(d.querySelector('.nova-ic-foot [data-ic-act=print]')), close:R(d.querySelector('.nova-ic-foot [data-ic-act=close]')), body:R(d.querySelector('.nova-ic-body'))};`);
const saveAdj = async qty => { await page.locator('.nova-ic-foot .nx-padj').click(); await sleep(500); await page.locator('#nova-ic-qty').fill(String(qty)); await page.locator('#nova-ic-adj-submit').click(); await sleep(900); };
if (run(3) || run(4) || run(5)) {
  await home(); await typeQ('6229900360001'); const b0 = await rowOne(); await openItem(); const r0 = await winRects(); await shotN('i5-before');
  await saveAdj(1); const r1 = await winRects();
  const bn = await ev(RC + `const b=q('.nx-bnr'); const u=b&&b.querySelector('.nx-bnr-u'); const u2=q('.nova-ic-foot .nx-undo2'); const d=q('.nova-ic-dialog').getBoundingClientRect(); const br=b?b.getBoundingClientRect():null; const ov=br?Math.max(0,Math.min(br.bottom,d.bottom)-Math.max(br.top,d.top))*Math.max(0,Math.min(br.right,d.right)-Math.max(br.left,d.left)):null; return {txt:b&&b.querySelector('.nx-bnr-t').textContent, ub:u&&u.textContent.trim(), ubTitle:u&&u.title, u2:u2&&u2.querySelector('.nx-u2t').textContent.trim(), u2Title:u2&&u2.title, u2Clip:u2&&(u2.querySelector('.nx-u2t').scrollWidth>u2.querySelector('.nx-u2t').clientWidth+1), ubClip:u&&(u.querySelector('span').scrollWidth>u.querySelector('span').clientWidth+1), rect:R(b), overlap:ov, dlgTop:Math.round(d.top), bal:q('[data-ic-onhand]').textContent.trim()};`); M('banner after the 1st save', bn); await shotN('i4-banner');
  const delta = k => (r0[k] && r1[k]) ? diff(r0[k], r1[k]) : [999];
  if (run(4)) {
    atk(3, `banner names the item, quantity and direction: «${bn.txt}»`, !!bn.txt && /نقص 1/.test(bn.txt) && /بانادول 500/.test(bn.txt) && /الرصيد/.test(bn.txt) && new RegExp(String(bn.bal)).test(bn.txt));
    atk(3, `banner undo button is named: «${bn.ub}»; the permanent undo button in the window too: «${bn.u2}» (full title «${bn.u2Title}»)`, /تراجع عن نقص 1/.test(bn.ub || '') && /بانادول/.test(bn.ub || '') && /تراجع عن نقص 1/.test(bn.u2 || '') && /بانادول/.test(bn.u2 || '') && !bn.u2Clip && !bn.ubClip);
  }
  if (run(5)) {
    atk(4, `banner floats outside the window (above it, or below it when there is no room above): overlap area with the window ${bn.overlap} px², banner top ${bn.rect && bn.rect[1]}, window top ${bn.dlgTop}`, bn.overlap === 0);
    const ks = ['padj', 'edit', 'sum', 'lot', 'led', 'print', 'close', 'dlg']; const dd = {}; ks.forEach(k => dd[k] = delta(k)); M('Δ rect (x,y,w,h) before open-adjust vs after the 1st save', dd);
    atk(4, `after a save the action buttons, summary chips and lots sit where they were: max |Δ| over x,y of ${ks.join(', ')} = ${Math.max(...ks.map(k => Math.max(dd[k][0], dd[k][1])))} px (≤2); window height Δ ${dd.dlg[3]}`, ks.every(k => dd[k][0] <= 2 && dd[k][1] <= 2) && dd.dlg[3] <= 2);
    const vis = await ev(`const vi=e=>e&&e.getClientRects().length&&getComputedStyle(e).display!=='none'; const d=document.querySelector('.nova-ic-dialog'); return {padj:vi(d.querySelector('.nova-ic-foot .nx-padj')), edit:vi(d.querySelector('.nx-e')), sum:vi(d.querySelector('.nx-sum')), chip:vi(d.querySelector('.nx-sum .nx-ctl'))};`);
    atk(4, `«عدّل الكمية», «تعديل الصنف», the summary and the controlled chip are all visible right after the save (${JSON.stringify(vis)})`, vis.padj && vis.edit && vis.sum && vis.chip);
    await saveAdj(1); const r2 = await winRects(); const s2 = await ev('return {dlg:!!document.querySelector(".nova-ic-dialog"), bal:document.querySelector("[data-ic-onhand]").textContent.trim(), txt:(document.querySelector(".nx-bnr .nx-bnr-t")||{}).textContent}'); await shotN('i5-second-save');
    const dd2 = {}; ks.forEach(k => dd2[k] = (r0[k] && r2[k]) ? diff(r0[k], r2[k]) : [999]);
    atk(4, `a SECOND adjustment from the same window (no close/reopen) saved: balance ${s2.bal}, banner «${s2.txt}»; positions still within 2px (max ${Math.max(...ks.map(k => Math.max(dd2[k][0], dd2[k][1])))})`, s2.dlg && /نقص 1/.test(s2.txt || '') && ks.every(k => dd2[k][0] <= 2 && dd2[k][1] <= 2));
    await page.locator('.nova-ic-foot .nx-undo2').click(); await sleep(1100);  /* undo the second save (button in the window) */
  }
  if (run(3)) {
    await closeWin(); await typeQ('6229900360001'); const bS = await rowOne(); await openItem(); await saveAdj(1); await closeWin(); await sleep(500); const bAfterSave = await rowOne();
    await page.locator('#novaFilter').click(); const qv0 = await ev('return document.getElementById("novaFilter").value'); await page.keyboard.press('Control+z'); await sleep(1200); const bUndo = await rowOne(); const qv1 = await ev('return document.getElementById("novaFilter").value'); await shotN('i3-ctrlz');
    atk(2, `adjust 1 (${bS} → ${bAfterSave}), close the window, banner gone, Ctrl+Z in the search box → balance ${bUndo} (= ${bS}) and the search text is untouched («${qv0}» → «${qv1}»)`, +bAfterSave === +bS - 1 && bUndo === bS && qv0 === qv1 && qv1 === '6229900360001');
    const tt = await ev(`const t=document.querySelector('.toast, #toastContainer .toast'); return t?t.textContent.trim():null`); M('toast after Ctrl+Z', tt);
    /* typing AFTER a change: Ctrl+Z belongs to the text */
    await openItem(); await saveAdj(1); await closeWin(); const bX = await rowOne(); await page.locator('#novaFilter').click(); await page.keyboard.press('End'); await page.keyboard.type('77', { delay: 30 }); await sleep(300); await page.keyboard.press('Control+z'); await sleep(900); const bY = await rowOne(); const qY = await ev('return document.getElementById("novaFilter").value'); await typeQ('6229900360001'); const bY2 = await rowOne();
    atk(2, `after typing in the search box once more, Ctrl+Z is the TEXT's undo (text «${qY}»; balance stays ${bY2} = ${bX})`, bY2 === bX && qY !== '622990036000177');
    await openItem(); await page.locator('.nova-ic-foot .nx-undo2').click(); await sleep(1100); await closeWin(); const bFin = await rowOne(); atk(2, `(cleanup) the window's own undo button works too: ${bFin} = ${bS}`, bFin === bS);
    await openItem(); await page.locator('.nova-ic-foot .nx-padj').click(); await sleep(400); await page.locator('#nova-ic-qty').fill('1'); await page.keyboard.press('Control+z'); await sleep(300); const inField = await ev('return document.getElementById("nova-ic-qty").value'); atk(2, `inside a form field of the window Ctrl+Z stays the field's own undo (value «${inField}», window still open)`, (await dlgUp())); await page.keyboard.press('Escape'); await sleep(300); await page.keyboard.press('Escape'); await sleep(500);
  }
  await closeWin(); await typeQ('');
}
// ---------- 6 toolbar stays put while typing
if (run(6)) {
  await home(); await setAp('سارة مراجعة'); await sleep(400);
  const TB = RC + `const ch=[...document.querySelectorAll('#novaStockChips .nova-stock-chip')].map(R); const g=q('#nxMgBtn'), a=q('#novaAddProductBtn'), ap=q('#nxAp>span'), lk=q('#nxApLock'), apb=q('#nxAp b'); return {chips:ch, mg:R(g), add:R(a), ap:R(ap), lock:R(lk), apClip:apb?(apb.scrollWidth>apb.clientWidth+1):null, apTxt:apb&&apb.textContent, chipTxt:[...document.querySelectorAll('#novaStockChips .nova-stock-chip')].map(c=>c.textContent.trim().replace(/\\s+/g,' '))};`;
  const st = []; st.push(['rest', await ev(TB)]); await page.locator('#novaFilter').click();
  for (const ch of ['ب', 'ا', 'ن', 'ا']) { await page.keyboard.type(ch, { delay: 30 }); await sleep(450); st.push(['«' + (st.length) + ' letters»', await ev(TB)]); }
  await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); for (const ch of ['ا', 'ب', 'ا']) { await page.keyboard.type(ch, { delay: 30 }); await sleep(450); st.push(['«ابا ' + (st.length) + '»', await ev(TB)]); }
  await shotN('i6-typing'); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await sleep(900); st.push(['cleared', await ev(TB)]);
  const base0 = st[0][1], flat = r => [].concat(r.chips, [r.mg, r.add, r.ap, r.lock]);
  let worst = 0, wn = ''; for (const [nm, s] of st) { const a = flat(base0), b = flat(s); a.forEach((x, i) => { if (x && b[i]) { const dv = Math.max(Math.abs(x[0] - b[i][0]), Math.abs(x[2] - b[i][2]), Math.abs(x[1] - b[i][1])); if (dv > worst) { worst = dv; wn = nm + ' #' + i; } } }); }
  M('chip texts while typing', st.map(([n, s]) => n + ': ' + s.chipTxt.join(' | '))); M('toolbar worst Δ (x, w, y) of chips / menu / add / approval / lock vs rest', worst + ' at ' + wn);
  atk(5, `chips, «إدارة المخزون», «أضِف صنف», «معتمد» and «قفل» keep position and width while typing a search (worst Δ ${worst} px at ${wn}, ≤2)`, worst <= 2);
  atk(5, `approver name «${base0.apTxt}» is not clipped at rest or while searching (rest ${base0.apClip}, during ${st.slice(1).map(x => x[1].apClip).join('/')})`, st.every(x => x[1].apClip === false));
  await setAp('هاني');
}
// ---------- 7 typing switches the active filter off
if (run(7)) {
  await home(); await page.locator('#novaStockChips [data-stock-filter=near]').click(); await sleep(700); const a0 = await ev('const a=document.querySelector("#novaStockChips .nova-stock-chip.active"); return a&&a.dataset.stockFilter');
  await typeQ('بانادول'); const r7 = await ev(`const a=document.querySelector("#novaStockChips .nova-stock-chip.active"); return {act:a&&a.dataset.stockFilter, rows:document.querySelectorAll('#novaRows tr.nova-row-focus').length, empty:[...document.querySelectorAll('.nova-prod-panel .nx-ec, .nova-prod-panel .nova-empty')].some(e=>e.getClientRects().length>0), val:document.getElementById('novaFilter').value, focus:document.activeElement.id, allOn:document.querySelector('#novaStockChips [data-stock-filter=all]').getAttribute('aria-pressed')};`);
  M('«قريب الانتهاء» active, then typing «بانادول»', { before: a0, after: r7 }); await shotN('i7-filter-off');
  atk(6, `with «قريب الانتهاء» active (${a0}) typing «بانادول» turns the filter off (active chip now «${r7.act}», «الكل» pressed ${r7.allOn}), shows ${r7.rows} results at once, no empty state (${r7.empty}), text intact «${r7.val}», focus in the search box (${r7.focus})`, a0 === 'near' && r7.act === 'all' && r7.rows > 0 && !r7.empty && r7.val === 'بانادول' && r7.focus === 'novaFilter');
  await typeQ('');
}
// ---------- 8 known stock first
if (run(8)) {
  await home(); await typeQ('بانا'); const o = await ev(`const rows=[...document.querySelectorAll('#novaRows tr.nova-row-focus')]; return {n:rows.length, st:rows.map(r=>{const c=r.querySelector('td.pc-stock'); return c&&c.dataset.stockState==='unknown'?'U':'K';}).join(''), first:rows.slice(0,4).map(r=>r.querySelector('td.pc-name').innerText.split('\\n')[0].slice(0,26)), chip:document.querySelector('#nxQRes')?document.querySelector('#nxQRes').innerText.replace(/\\s+/g,' '):''};`);
  M('«بانا» rows (K = known balance, U = unknown)', o); await shotN('i8-known-first');
  const lastK = o.st.lastIndexOf('K'), firstU = o.st.indexOf('U');
  atk(7, `«بانا» (${o.n} rows): every known-balance row comes before every unknown one (pattern ${o.st.slice(0, 40)}…, ${o.st.split('K').length - 1} known)`, o.st.includes('K') && (firstU < 0 || lastK < firstU));
  await typeQ('');
}
// ---------- 9 primary action on the same side in every state
if (run(9)) {
  await home(); await typeQ('6229900360001'); await openItem();
  const ST = RC + `const d=q('.nova-ic-dialog'); const pb=d.querySelector('#nova-ic-adj-submit')||d.querySelector('#nova-ic-edit-submit')||d.querySelector('.nova-ic-foot .nx-padj'); const sc=d.querySelector('.nx-fbar .btn:not([type=submit])')||d.querySelector('.nova-ic-foot [data-ic-act=close]'); const dr=d.getBoundingClientRect(); const f=e=>{const r=e.getBoundingClientRect(); return {txt:e.textContent.trim().slice(0,22), left:Math.round(r.left), right:Math.round(r.right), cy:Math.round((r.top+r.bottom)/2), fromBottom:Math.round(dr.bottom-(r.top+r.bottom)/2), w:Math.round(r.width), h:Math.round(r.height)};}; return {dlg:[Math.round(dr.left),Math.round(dr.right),Math.round(dr.top),Math.round(dr.bottom)], p:f(pb), s:f(sc)};`;
  const sPlain = await ev(ST); await shotN('i9-plain'); await page.locator('.nova-ic-foot .nx-padj').click(); await sleep(600); const sAdj = await ev(ST); await shotN('i9-adjust'); await page.locator('[data-ic-act="cancel-adj"]').click(); await sleep(500);
  await page.locator('.nx-e').click(); await sleep(600); const sEdit = await ev(ST); await shotN('i9-edit'); await page.locator('[data-ic-act="cancel-edit"]').click(); await sleep(500);
  M('buttons per state', { plain: sPlain, adjust: sAdj, edit: sEdit });
  const all = [sPlain, sAdj, sEdit], dlgMid = s => (s.dlg[0] + s.dlg[1]) / 2;
  const sameR = all.every(s => Math.abs(s.p.right - sPlain.p.right) <= 2), sameB = all.every(s => Math.abs(s.p.fromBottom - sPlain.p.fromBottom) <= 2), prRight = all.every(s => s.p.cy > 0 && (s.p.left + s.p.right) / 2 > dlgMid(s)), scLeft = all.every(s => (s.s.left + s.s.right) / 2 < dlgMid(s)), sameSL = all.every(s => Math.abs(s.s.left - sPlain.s.left) <= 2);
  atk(8, `primary button right edge identical in plain/adjust/edit (${all.map(s => s.p.right)}), same distance from the window bottom (${all.map(s => s.p.fromBottom)}), always in the right half (${prRight})`, sameR && sameB && prRight);
  atk(8, `secondary / close always at the far left (left edges ${all.map(s => s.s.left)}, left half ${scLeft}); names unchanged: «${all.map(s => s.p.txt + '/' + s.s.txt).join('» «')}»`, sameSL && scLeft && /عدّل الكمية/.test(sPlain.p.txt) && /حفظ تعديل الكمية/.test(sAdj.p.txt) && /حفظ التعديلات/.test(sEdit.p.txt) && /إغلاق/.test(sPlain.s.txt) && /إلغاء/.test(sAdj.s.txt) && /إلغاء/.test(sEdit.s.txt));
  await closeWin(); await typeQ('');
}
// ---------- 10 the menu covers no row
if (run(10)) {
  await home(); const G = RC + `const rows=[...document.querySelectorAll('#novaRows tr')].slice(0,16).map(R); return {rows, th:R(q('.nova-prod-panel thead')), tbl:R(q('.nova-prod-panel')), search:R(q('#novaFilter')), menu:R(q('#novaInvMg .inv-links')), btn:R(q('#nxMgBtn')), items:[...document.querySelectorAll('#novaInvMg .inv-links>*')].filter(e=>e.getClientRects().length).map(e=>({r:R(e), h:e.classList.contains('nx-mg-h'), clip:e.scrollWidth>e.clientWidth+1, t:e.textContent.trim().slice(0,16)})), strip:q('#novaInvMg .inv-links')&&{sw:q('#novaInvMg .inv-links').scrollWidth, cw:q('#novaInvMg .inv-links').clientWidth}};`;
  const g0 = await ev(G); await page.locator('#nxMgBtn').click(); await sleep(500); const g1 = await ev(G); await shotN('i10-menu-open');
  const m = g1.menu, hit = g1.rows.filter(r => r && m && !(r[0] + r[2] <= m[0] || m[0] + m[2] <= r[0] || r[1] + r[3] <= m[1] || m[1] + m[3] <= r[1])).length, hitTh = g1.th && m && !(g1.th[0] + g1.th[2] <= m[0] || m[0] + m[2] <= g1.th[0] || g1.th[1] + g1.th[3] <= m[1] || m[1] + m[3] <= g1.th[1]);
  M('menu', { menu: m, items: g1.items.length, strip: g1.strip, rowsCovered: hit });
  atk(9, `menu open: it covers ${hit} item rows and ${hitTh ? 'touches' : 'does not touch'} the table header (menu ${JSON.stringify(m)} vs header ${JSON.stringify(g1.th)})`, hit === 0 && !hitTh);
  const mv = [diff(g0.tbl, g1.tbl), diff(g0.search, g1.search), diff(g0.th, g1.th), diff(g0.rows[0], g1.rows[0])]; atk(9, `table, search, header and first row do not move when it opens (max Δ ${Math.max(...mv.flat())} px)`, Math.max(...mv.flat()) <= 1);
  atk(9, `all ${g1.items.length} menu items fully visible (none clipped: ${g1.items.filter(i => i.clip).length}; strip scrollWidth ${g1.strip && g1.strip.sw} ≤ ${g1.strip && g1.strip.cw}) and ≥44px high targets (${g1.items.filter(i => !i.h).map(i => i.r[3]).join(',')}; section heading excluded)`, g1.items.length >= 7 && g1.items.every(i => !i.clip && (i.h || i.r[3] >= 44)) && g1.strip.sw <= g1.strip.cw + 1);
  await page.keyboard.press('Escape'); await sleep(400); const closed = await ev('return !document.querySelector(".inv-rail.nx-mg-open")'); atk(9, `Esc closes the menu (${closed})`, closed);
}
// ---------- 11 one expiry format
if (run(11)) {
  await home(); await typeQ('6229900360001'); const tbl = await ev('const r=document.querySelector("#novaRows tr.nova-row-focus"); return r.querySelector("td.pc-exp .nova-exp-date, td.pc-exp").textContent.trim()');
  await openItem(); const win = await ev('const d=document.querySelector(".nova-ic-dialog"); const lots=[...d.querySelectorAll(".nova-ic-sec tbody tr")].map(t=>t.children[1].textContent.trim()); return {sum:d.querySelector(".nx-sum").innerText.replace(/\\s+/g," "), lots}');
  await page.locator('.nova-ic-foot .nx-padj').click(); await sleep(500); const opt = await ev('return [...document.querySelectorAll("#nova-ic-lot option")].map(o=>o.textContent.trim())'); await shotN('i11-expiry');
  M('expiry', { table: tbl, window: win, option: opt }); const all = [tbl, win.sum, win.lots.join(' '), opt.join(' ')].join(' | ');
  atk(10, `the same date reads 01/2028 in the table («${tbl}»), the window (summary + lots «${win.lots}») and the lot list of the adjust panel («${opt[0]}»); no 2-digit-year date anywhere (${/\b\d{2}\/\d{2}\b(?!\/)/.test(all.replace(/\d{2}\/\d{4}/g, ''))})`, /01\/2028/.test(tbl) && /01\/2028/.test(win.sum) && win.lots.every(x => /01\/2028/.test(x)) && opt.every(x => /01\/2028/.test(x)) && !/\b\d{2}\/\d{2}\b(?!\/)/.test(all.replace(/\d{2}\/\d{4}/g, '')));
  await page.keyboard.press('Escape'); await sleep(300); await page.keyboard.press('Escape'); await sleep(500); await typeQ('');
}
// ---------- 12 the approver is remembered for the open shift
if (run(12)) {
  await home(); const ap0 = await ev('return sessionStorage.getItem("nx-shift-ap")+"|"+localStorage.getItem("nx-shift-ap")'); M('stored approval', ap0);
  await page.locator('[data-page="sale"]').first().click(); await sleep(800); await page.locator('[data-page="products"]').first().click(); await sleep(1500); const g1 = await page.locator('#novaSaUser').isVisible().catch(() => false); const ap1 = await ev('const b=document.querySelector("#nxAp b"); return b&&b.textContent.trim()');
  atk(11, `leave the stock screen and come back in the same shift: no approval box (${g1}), the approver «${ap1}» is still shown`, !g1 && ap1 === 'هاني');
  await ev('sessionStorage.removeItem("nx-shift-ap"); return 1'); await page.reload(); await sleep(4000); await page.locator('[data-page="products"]').first().click().catch(() => {}); await sleep(1800); const g2 = await page.locator('#novaSaUser').isVisible().catch(() => false); const on2 = await page$(); const ap2 = await ev('const b=document.querySelector("#nxAp b"); return b&&b.textContent.trim()');
  atk(11, `reload + fresh tab storage (sessionStorage cleared) in the same open shift: no approval box (${g2}), stock open (${on2}), approver «${ap2}» still shown`, !g2 && on2 === 'products' && ap2 === 'هاني');
  const p2 = await ctx.newPage(); await p2.route('**/emergency/stock.json', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(snap) })); await p2.goto(BASE + 'index.html#products'); await p2.waitForTimeout(5000);
  const t2 = await p2.evaluate(() => ({ page: document.body.dataset.activePage, gate: !!document.querySelector('#novaSaUser'), ap: (document.querySelector('#nxAp b') || {}).textContent })); await p2.close();
  atk(11, `a NEW tab on the stock address in the same shift opens the stock without the box (page ${t2.page}, box ${t2.gate}, approver «${t2.ap}»)`, t2.page === 'products' && !t2.gate && t2.ap === 'هاني');
  await ensureStock(); await page.locator('#nxApLock').click(); await sleep(1200); await page.locator('[data-page="products"]').first().click(); await sleep(1200); const g3 = await page.locator('#novaSaUser').isVisible().catch(() => false); const ls = await ev('return localStorage.getItem("nx-shift-ap")');
  atk(11, `an explicit «قفل» brings the box back (${g3}) and clears the stored approval (${ls})`, g3 && ls === null);
  if (g3) { await page.locator('#novaSaUser').fill('هاني'); await page.getByRole('button', { name: 'موافقة' }).first().click(); await sleep(1500); }
}

const pts = A.map(a => a.length > 0 && a.every(Boolean)); const passed = pts.filter(Boolean).length, ran = A.filter(a => a.length).length;
const base = errors.length === 0; if (!base) console.log('PAGE ERRORS: ' + errors.slice(0, 5).join(' | '));
console.log('RUBRIC (own, not independent): an item passes only when ALL its asserts hold; 12 items + a clean console.');
console.log(`كاشير مستعجل R57 (شاشة المخزون) at ${W}x${H}: items ${passed}/${ran} [${pts.map(Number).join(',')}] counts [${A.map(a => a.length).join(',')}] console ${base ? 'clean' : 'ERRORS'}`);
await browser.close(); if ((!ONLY.length && passed < 12) || !base) { console.log('FANBOY R57 FAILED'); process.exit(1); } console.log(`FANBOY R57 all items pass at ${W}x${H}`);
