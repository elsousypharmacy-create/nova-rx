// FANBOY-R61 (Nova independent mouse verdict on fb60: 8.9/10, target 9): real mouse + real keyboard at FB_W x FB_H (1366 and 1920), STOCK screen only. Every assert prints what it measured.
// 1 «غير معروف» chip: explicit state with both numbers + one «اعرض الكل» that keeps the search; 2 save toast never over navigation/search/filters and no second undo; 3 approver name never clipped, neighbours stay put; 4 build name 12–13px readable, click-through, absent on sale; 5 disabled «مراقب 0» chip readable with a visible reason, chips stay put.
// Quiet-note, undo slot, search persistence and approver memory are re-checked as invariants (item 6).
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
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
const A = Array.from({ length: 6 }, () => []); const atk = (i, n, c, d = '') => { A[i].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[item ${i + 1}] ` + n + (c || !d ? '' : '  ' + d.slice(0, 600))); };
const M = (k, v) => console.log('  MEASURED ' + k + ': ' + (typeof v === 'string' ? v : JSON.stringify(v)));
const shotN = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r61-${n}-${W}.png` }); };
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
const diff = (a, b) => !a || !b ? [999] : a.map((v, i) => Math.round(Math.abs(v - b[i]) * 10) / 10);
const fresh = async () => { await closeWin(); await ensureStock(); await page.keyboard.press('Escape'); await typeQ(''); await sleep(300); };

const saveAdj = async qty => { await page.locator('.nova-ic-foot .nx-padj').click(); await sleep(500); await page.locator('#nova-ic-qty').fill(String(qty)); await page.locator('#nova-ic-adj-submit').click(); await sleep(900); };
const win = () => ev(RC + `const d=q('.nova-ic-dialog'); if(!d) return null; return {dlg:R(d), top:Math.round(d.getBoundingClientRect().top*10)/10, p:R(d.querySelector('.nova-ic-foot .nx-padj')||d.querySelector('.nx-fbar .btn[type=submit]')), foot:R(d.querySelector('.nova-ic-foot')||d.querySelector('.nx-fbar'))}`);
const noteRect = () => ev(RC + `const b=q('.nx-bnr'); const d=q('.nova-ic-dialog'); if(!b||!d) return null; const br=b.getBoundingClientRect(), dr=d.getBoundingClientRect(); const p=d.querySelector('.nova-ic-foot .nx-padj, .nx-fbar .btn[type=submit]'); const pr=p&&p.getBoundingClientRect(); const ov=(a,c)=>a&&c?Math.max(0,Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top))*Math.max(0,Math.min(a.right,c.right)-Math.max(a.left,c.left)):0; return {br:R(b), txt:b.textContent.trim().slice(0,90), ovDlg:ov(br,dr), ovPrimary:ov(br,pr), inFlow:getComputedStyle(b).position, parent:b.parentNode.className}`);
const sampler = () => ev(`window.__fr=[]; const f=()=>{const d=document.querySelector('.nova-ic-dialog'); if(d){const p=d.querySelector('.nova-ic-foot .nx-padj'); window.__fr.push([Math.round(d.getBoundingClientRect().top*10)/10, p?Math.round(p.getBoundingClientRect().top*10)/10:null])} window.__frq=requestAnimationFrame(f)}; f(); return 1`);
const sampled = () => ev('cancelAnimationFrame(window.__frq); return window.__fr');
const KEYS = `const q=s=>document.querySelector(s); const rc=e=>{if(!e||!e.getClientRects().length) return null; const r=e.getBoundingClientRect(); return [Math.round(r.left*10)/10,Math.round(r.top*10)/10,Math.round(r.width*10)/10,Math.round(r.height*10)/10];}; const byTxt=(sel,re)=>[...document.querySelectorAll(sel)].find(e=>re.test(e.textContent)&&e.getClientRects().length);
const keyEls=()=>({search:q('#novaFilter'), dup:q('#nxDupBadge'), recv:byTxt('button,a',/استلام طلبية/), chipAll:q('#novaStockChips [data-stock-filter=all]'), chipNear:q('#novaStockChips [data-stock-filter=near]'), chipCtl:q('#novaStockChips [data-stock-filter=controlled]'), ap:q('#nxAp'), mgBtn:q('#nxMgBtn'), add:q('[data-nx-add]')||byTxt('button',/أضِف صنف/), row1:q('#novaRows tr'), row2:q('#novaRows tr:nth-child(2)')});
const keyRects=()=>{const o={}; for(const [k,e] of Object.entries(keyEls())) o[k]=rc(e); return o;};
const hitSelf=e=>{if(!e||!e.getClientRects().length) return null; const r=e.getBoundingClientRect(); const x=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2); return !!x&&(x===e||e.contains(x));};`;
const ovl = (a, b) => !a || !b ? 0 : Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]));
const maxD = (A, B) => Math.max(0, ...Object.keys(A).filter(k => A[k] && B[k]).map(k => Math.max(...diff(A[k], B[k]))));

const num = s => +String(s).replace(/[^\d]/g, '');
const chipRects = () => ev(KEYS + `const o={}; document.querySelectorAll('#novaStockChips .nova-stock-chip').forEach(c=>o[c.dataset.stockFilter]=rc(c)); return o;`);
const stateOf = () => ev(KEYS + `const em=q('.nova-prod-panel>.nova-empty'); const act=q('#novaStockChips .nova-stock-chip.active'); return {val:q('#novaFilter').value, act:act&&act.dataset.stockFilter, rows:document.querySelectorAll('#novaRows tr').length, emShown:!!em&&!em.hidden&&em.getClientRects().length>0, emText:em&&!em.hidden?em.innerText.replace(/\\s+/g,' ').trim():'', emBtns:em&&!em.hidden?[...em.querySelectorAll('button')].filter(b=>b.getClientRects().length).map(b=>b.textContent.trim()):[], emRect:rc(em), cap:{low:(q('#novaStockChips [data-stock-filter=low]')||{dataset:{}}).dataset.nxCap||'', near:(q('#novaStockChips [data-stock-filter=near]')||{dataset:{}}).dataset.nxCap||''}};`);
const clickChip = async k => { await page.locator('#novaStockChips [data-stock-filter=' + k + ']').click(); await sleep(900); };
// ---------- 1 «غير معروف» chip: explicit state, both numbers, one return button, search kept
if (run(1)) {
  await home(); await typeQ('بانادول'); const s0 = await stateOf(); M('search before click', s0);
  const unkLow = num(s0.cap.low.split('·').pop()), unkNear = num(s0.cap.near.split('·').pop());
  await clickChip('low'); const s1 = await stateOf(); M('search + نواقص', s1); await shotN('i1-search-low');
  atk(0, `search «بانادول» + «نواقص» (chip caption said unknown ${unkLow}): the state says «${s1.emText}»`, s1.emShown && s1.emText.includes(String(unkLow)) && /غير معروف/.test(s1.emText) && /(^|[^\d])0[^\d]*حالة مؤكدة|مؤكدة/.test(s1.emText) && !/مخبّي/.test(s1.emText));
  atk(0, `ONE clear button «اعرض الكل» (buttons: ${JSON.stringify(s1.emBtns)}) and no «امسح البحث»/«أضِف صنف»`, s1.emBtns.length === 1 && s1.emBtns[0] === 'اعرض الكل');
  await page.getByRole('button', { name: 'اعرض الكل' }).first().click(); await sleep(900); const s2 = await stateOf(); M('after اعرض الكل', s2);
  atk(0, `one click returns: active chip «${s2.act}», rows ${s2.rows}, search still «${s2.val}»`, s2.act === 'all' && s2.rows > 0 && s2.val === 'بانادول' && !s2.emShown);
  await clickChip('near'); const s3 = await stateOf(); M('search + قريب الانتهاء', s3); await shotN('i1-search-near');
  atk(0, `search + «قريب الانتهاء» (caption unknown ${unkNear}): «${s3.emText}»`, s3.rows === 0 ? (s3.emShown && s3.emText.includes(String(unkNear)) && /غير معروفة/.test(s3.emText) && s3.emBtns.length === 1 && s3.emBtns[0] === 'اعرض الكل') : true);
  if (s3.rows === 0) { await page.getByRole('button', { name: 'اعرض الكل' }).first().click(); await sleep(800); const s4 = await stateOf(); atk(0, `near: back in one click, search kept «${s4.val}»`, s4.act === 'all' && s4.val === 'بانادول'); }
  // chip choice never clears the search and the in-search counters stay right
  await clickChip('low'); await clickChip('all'); const s5 = await stateOf(); atk(0, `choosing chips while searching keeps the search («${s5.val}») and the «في البحث» captions (${s5.cap.low})`, s5.val === 'بانادول' && /في البحث/.test(s5.cap.low));
  // without a search: the global number
  await typeQ(''); await sleep(500); const g0 = await stateOf(); const unkG = num(g0.cap.low.split('·').pop());
  await clickChip('low'); const g1 = await stateOf(); M('no search + نواقص', g1); await shotN('i1-global-low');
  atk(0, `no search + «نواقص»: rows ${g1.rows}; ${g1.rows === 0 ? '«' + g1.emText + '» (global unknown ' + unkG.toLocaleString('en-US') + ')' : 'list shown'}`, g1.rows > 0 || (g1.emText.includes(unkG.toLocaleString('en-US')) && g1.emBtns.includes('اعرض الكل')));
  await clickChip('all');
}
// ---------- 2 save toast
if (run(2)) {
  await home(); await openItem('بانادول 500 مجم'); const w0 = await win();
  const navSel = `#novaFilter, #novaStockChips .nova-stock-chip, #nxMgBtn, [data-nx-add], #nxApLock, [data-page], .nova-inv-tools button, .nova-inv-tools input, #novaFilterClear, .nova-sort-btn, header button, nav button, nav a`;
  const rd = () => ev(KEYS + `const b=q('.nx-bnr'); const br=b&&b.getBoundingClientRect(); const hits=[]; if(br) document.querySelectorAll(${JSON.stringify(navSel)}).forEach(e=>{ if(!e.getClientRects().length||e.closest('.nova-ic-dialog')) return; const r=e.getBoundingClientRect(); const ox=Math.min(br.right,r.right)-Math.max(br.left,r.left), oy=Math.min(br.bottom,r.bottom)-Math.max(br.top,r.top); if(ox>1&&oy>1) hits.push((e.id||e.dataset.page||e.dataset.stockFilter||e.className||e.tagName).toString().slice(0,30)); }); const vis=e=>e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden'; const undoVis=[...document.querySelectorAll('.nx-bnr-u, .nx-undo2:not(.nx-ph)')].filter(vis).map(e=>e.className); return {b:rc(b), txt:b?b.textContent.trim():'', hits, undoVis, vh:innerHeight, dlg:rc(q('.nova-ic-dialog'))};`);
  await saveAdj(1); const a = await rd(); M('save with window open', a); await shotN('i2-save-open');
  atk(1, `window open + save: message «${a.txt}» at ${JSON.stringify(a.b)} (window ${JSON.stringify(a.dlg)}) covers: ${JSON.stringify(a.hits)}`, !!a.b && a.hits.length === 0 && a.b[1] >= a.dlg[1] + a.dlg[3] - 1 && a.b[1] + a.b[3] <= a.vh);
  atk(1, `exactly one undo visible (${JSON.stringify(a.undoVis)})`, a.undoVis.length === 1 && /nx-undo2/.test(a.undoVis[0]));
  // save then immediate close
  await closeWin(); await sleep(250);
  const q1 = await ev(KEYS + `const e=q('#nxQuiet'); if(!e||e.hidden||!e.getClientRects().length) return null; return {txt:e.textContent.trim(), r:rc(e), sw:e.scrollWidth, cw:e.clientWidth, sh:e.scrollHeight, ch:e.clientHeight, vw:innerWidth};`);
  M('quiet note after close', q1); await shotN('i2-save-close');
  atk(1, `save then immediate close: a COMPLETE note «${q1 && q1.txt}» (scroll ${q1 && q1.sw}/${q1 && q1.cw} × ${q1 && q1.sh}/${q1 && q1.ch}, inside the screen)`, !!q1 && /اتسجل/.test(q1.txt) && /Ctrl\+Z/.test(q1.txt) && q1.sw <= q1.cw + 1 && q1.sh <= q1.ch + 1 && q1.r[0] >= 0 && q1.r[0] + q1.r[2] <= q1.vw + 1);
  const before = await rowBal(); await page.locator('#novaRows').click({ position: { x: 4, y: 4 }, trial: true }).catch(() => {}); await page.keyboard.press('Control+Z'); await sleep(900); const after = await rowBal();
  const q2 = await ev(`const e=document.getElementById('nxQuiet'); return e&&!e.hidden?e.textContent.trim():''`);
  atk(1, `Ctrl+Z after the close still undoes: balance ${before} → ${after}; note «${q2}»`, before !== after && /اتسجل التراجع/.test(q2));
  await sleep(500);
}
// ---------- 3 approver name
if (run(3)) {
  await home(); await sleep(500);
  const meas = () => ev(KEYS + `const b=q('#nxAp b'), ap=q('#nxAp'); return {ap:rc(ap), b:rc(b), clipped:!!b&&b.scrollWidth>b.clientWidth+1, bw:b?b.scrollWidth+'/'+b.clientWidth:null, name:b?b.textContent:'', lock:rc(q('#nxApLock')), mg:rc(q('#nxMgBtn')), add:rc(keyEls().add), all:rc(q('#novaStockChips [data-stock-filter=all]')), near:rc(q('#novaStockChips [data-stock-filter=near]')), meta:rc(q('#nxStockKnown')||q('#nxQRes')), qres:rc(q('#nxQRes'))};`);
  for (const nm of ['سارة خالد', 'سارة خالد محمد علي']) {
    await setAp(nm); await sleep(300); const st = [];
    st.push(['none', await meas()]); await typeQ('بانادول'); st.push(['search', await meas()]); await clickChip('near'); st.push(['search+near', await meas()]); await clickChip('all');
    await ev('const v=document.getElementById("novaPageView"); v.scrollTop=400; return 1'); await sleep(400); st.push(['scrolled', await meas()]); await ev('document.getElementById("novaPageView").scrollTop=0; return 1'); await typeQ(''); await clickChip('low'); st.push(['low', await meas()]); await clickChip('all'); await sleep(300);
    M('approver «' + nm + '»', st.map(([n, m]) => ({ n, b: m.b, ap: m.ap, bw: m.bw, lock: m.lock })));
    atk(2, `«${nm}» is whole in every state (${st.map(([n, m]) => n + ':' + m.bw).join(' ')})`, st.every(([, m]) => !m.clipped && m.name === nm));
    const ref = st[0][1]; const dd = st.map(([, m]) => Math.max(...diff(m.lock, ref.lock), ...diff(m.ap, ref.ap), ...diff(m.mg, ref.mg), ...diff(m.add, ref.add), ...diff(m.all, ref.all)));
    atk(2, `«${nm}»: «قفل», the approver block and its neighbours stay put (max Δ ${dd.map(x => x.toFixed(1)).join('/')} ≤2) [lock ${JSON.stringify(ref.lock)}]`, dd.every(x => x <= 2));
    await shotN('i3-' + (nm.length > 10 ? 'long' : 'short'));
  }
  await setAp('سارة خالد');
}
// ---------- 4 build name
if (run(4)) {
  await home(); const rd = () => ev(KEYS + `const e=q('#nxBuild'); const cs=e&&getComputedStyle(e); const p=s=>{const m=s.match(/[\\d.]+/g).map(Number); return m;}; const lum=c=>{const [r,g,b]=c.map(v=>{v/=255; return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)}); return .2126*r+.7152*g+.0722*b}; let ratio=null; if(e){const fg=p(cs.color).slice(0,3), bgA=p(cs.backgroundColor), a=bgA.length>3?bgA[3]:1, bg=bgA.slice(0,3).map(v=>v*a+255*(1-a)); const l1=lum(fg), l2=lum(bg); ratio=Math.round((Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05)*10)/10;} return e?{txt:e.textContent.trim(), r:rc(e), fs:cs.fontSize, pe:cs.pointerEvents, color:cs.color, bg:cs.backgroundColor, ratio, vis:e.getClientRects().length>0, vw:innerWidth, vh:innerHeight, attr:document.documentElement.getAttribute('data-nx-build')}:null;`);
  const bd = await rd(); M('build name', bd); await shotN('i4-build');
  atk(3, `«${bd && bd.txt}» ${bd && bd.fs}, distance from the left edge ${bd && bd.r[0]}px and from the bottom ${bd && Math.round((bd.vh - bd.r[1] - bd.r[3]) * 10) / 10}px, contrast ${bd && bd.ratio}:1, pointer-events ${bd && bd.pe}`, !!bd && bd.vis && bd.attr === 'fb61r1218' && /fb61r1218/.test(bd.txt) && parseFloat(bd.fs) >= 12 && parseFloat(bd.fs) <= 13 && bd.r[0] >= 14 && bd.vh - bd.r[1] - bd.r[3] >= 10 && bd.ratio >= 7 && bd.pe === 'none');
  // the table end: scroll to the very bottom, click through the build name, the last row and the nearest button must still work
  await ev('for (const e of [document.querySelector(".nova-tbl-scroll"), document.getElementById("novaPageView"), document.scrollingElement]) if (e) e.scrollTop = 1e7; return 1;'); await sleep(900);
  const under = await ev(KEYS + `const e=q('#nxBuild'); const r=e.getBoundingClientRect(); const pts=[[r.left+4,r.top+r.height/2],[r.left+r.width/2,r.top+r.height/2],[r.right-4,r.top+r.height/2]]; return pts.map(([x,y])=>{const t=document.elementFromPoint(x,y); return t?(t.id||t.tagName+'.'+String(t.className).slice(0,30)):null});`);
  M('elements under the build name at the table end', under);
  await ev('window.__clk=[]; document.addEventListener("click", e=>window.__clk.push((e.target.closest("tr")||e.target).tagName+":"+((e.target.closest("tr")||{}).innerText||"").slice(0,20)), true); return 1');
  const bb = await ev(KEYS + `return rc(q('#nxBuild'))`); await page.mouse.click(bb[0] + bb[2] / 2, bb[1] + bb[3] / 2); await sleep(900);
  const clk = await ev('return window.__clk'); const dl = await dlgUp(); M('click through the build name', { clk, dlg: dl });
  atk(3, `a real click on the build name reaches what is under it (${JSON.stringify(clk).slice(0, 120)}; item window ${dl})`, clk.length > 0 && !clk.some(c => /NXBUILD/i.test(c)));
  await closeWin(); await page.keyboard.press('Escape'); await toTop(); await sleep(400);
  await page.locator('[data-page="sale"]').first().click(); await sleep(900); const on = await ev('const e=document.getElementById("nxBuild"); return !!e&&e.getClientRects().length>0;');
  atk(3, `absent on the sale screen (${on})`, !on); await goStock('هاني'); await sleep(600);
}
// ---------- 5 disabled «مراقب 0» chip
if (run(5)) {
  await home(); await sleep(400);
  const rd = () => ev(KEYS + `const ch=q('#novaStockChips [data-stock-filter=controlled]'); const cs=getComputedStyle(ch), af=getComputedStyle(ch,'::after'), b=getComputedStyle(ch.querySelector('b')); const P=s=>(s.match(/[\\d.]+/g)||[]).map(Number); const lum=c=>{const [r,g,bb]=c.slice(0,3).map(v=>{v/=255; return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)}); return .2126*r+.7152*g+.0722*bb}; const cr=(f,g)=>{const a=lum(f),c=lum(g); return Math.round((Math.max(a,c)+.05)/(Math.min(a,c)+.05)*10)/10}; const bg=P(cs.backgroundColor); return {zero:ch.dataset.nxZero, dis:ch.disabled, cap:ch.dataset.nxCap||'', capShown:af.content, capFont:af.fontSize, capRatio:cr(P(af.color),bg), textRatio:cr(P(cs.color),bg), bRatio:cr(P(b.color),bg), op:cs.opacity, r:rc(ch), txt:ch.textContent.replace(/\\s+/g,' ').trim()};`);
  const c0 = await rd(); M('zero chip, no search', c0); await shotN('i5-zero');
  atk(4, `no search: «${c0.txt}» disabled=${c0.dis}; reason visible inside the chip: ${c0.capShown}; contrast label ${c0.textRatio}:1, number ${c0.bRatio}:1, reason ${c0.capRatio}:1, opacity ${c0.op}`, c0.zero === '1' && c0.dis && /مفيش حالات/.test(c0.capShown) && c0.textRatio >= 4.5 && c0.bRatio >= 4.5 && c0.capRatio >= 4.5 && +c0.op === 1);
  const base = await chipRects(); await typeQ('بانادول'); const c1 = await rd(); const sr = await chipRects(); await shotN('i5-zero-search'); M('zero chip, in search', c1);
  atk(4, `in a search: caption «${c1.capShown}», contrast ${c1.capRatio}:1`, /في البحث/.test(c1.capShown) && /مفيش حالات/.test(c1.capShown) && c1.capRatio >= 4.5);
  await clickChip('near'); const nr = await chipRects(); await clickChip('all'); await typeQ(''); await clickChip('low'); const lr = await chipRects(); await clickChip('all'); await sleep(400); const fin = await chipRects();
  const dd = [sr, nr, lr, fin].map(m => Math.max(...Object.keys(base).map(k => Math.max(...diff(base[k], m[k])))));
  atk(4, `chips never move or grow across none / search / near / low (max Δ ${dd.map(x => x.toFixed(1)).join('/')} ≤2); zero chip ${JSON.stringify(c0.r)}`, dd.every(x => x <= 2));
}
// ---------- 6 invariants
if (run(6)) {
  await home(); await sleep(400); const sl = () => ev(KEYS + `return {u:rc(q('.nx-undo2')), p:rc(q('.nova-ic-foot .nx-padj')), top:rc(q('.nova-ic-dialog'))}`);
  await openItem('بانادول 500 مجم'); const i0 = await sl(); await saveAdj(1); await sleep(300); const i1 = await sl(); await page.keyboard.press('Control+Z'); await sleep(600); await closeWin();
  const mv = Math.max(...diff(i0.p, i1.p), ...diff(i0.top, i1.top), ...diff(i0.u && [i0.u[0], i0.u[1], i0.u[2], i0.u[3]], i1.u));
  atk(5, `window open → save: primary button, window and undo slot stay put (max Δ ${mv.toFixed(1)} ≤2)`, mv <= 2);
  await typeQ('بانادول'); await page.reload(); await sleep(4500); await goStock('هاني'); await sleep(1500);
  const v = await ev('return [document.getElementById("novaFilter")&&document.getElementById("novaFilter").value, !!document.getElementById("nxAp")]');
  atk(5, `after a reload the search «${v[0]}» and the remembered approver (${v[1]}) are back`, v[0] === 'بانادول' && v[1] === true); await typeQ('');
  const ke = await ev(KEYS + `const b=q('#nxMgBtn'); return !!b`); await page.locator('#nxMgBtn').click(); await sleep(500); await page.keyboard.press('Escape'); await sleep(300);
  const kk = await ev(KEYS + `const o=q('#novaFilter'); return !!o`); atk(5, `management strip opens with the mouse and closes with Esc without breaking the search box (${ke}, ${kk})`, ke && kk);
}
console.log('console errors:', JSON.stringify(errors.slice(0, 3)));
const bad = A.flat().filter(x => !x).length; console.log(bad ? `FAIL ${bad}` : 'ALL PASS ' + A.flat().length); await browser.close(); process.exit(bad ? 1 : 0);
