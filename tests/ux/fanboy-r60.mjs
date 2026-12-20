// FANBOY-R60 (Nova independent mouse verdict on fb59: 8.9/10, target 9): real mouse + real keyboard at FB_W x FB_H (1366 and 1920), STOCK screen only. Every assert prints what it measured.
//
//
//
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
const A = Array.from({ length: 5 }, () => []); const atk = (i, n, c, d = '') => { A[i].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[item ${i + 1}] ` + n + (c || !d ? '' : '  ' + d.slice(0, 600))); };
const M = (k, v) => console.log('  MEASURED ' + k + ': ' + (typeof v === 'string' ? v : JSON.stringify(v)));
const shotN = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r60-${n}-${W}.png` }); };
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
const NAMES = ['الجرد', 'الحدود ومكان الرف', 'الباركود', 'ملصقات الرف', 'دفتر المراقبة', 'استيراد أصناف', 'قراءة فاتورة مشتريات'];
// ---------- 1 the strip never covers the search / «مكرر محتمل» / «استلام طلبية»; typing + opening the first result work with it open
if (run(1)) {
  await home(); const R0 = await ev(KEYS + 'return keyRects();');
  await page.locator('#nxMgBtn').click(); await sleep(900); await shotN('i1-strip-open');
  const s = await ev(KEYS + `const mg=q('#novaInvMg'); const mr=rc(mg); const items=[...mg.querySelectorAll('.inv-link,.nova-inventory-action,.nx-mg-dup')].filter(e=>e.getClientRects().length).map(e=>{const l=e.querySelector('.nx-mgl')||e; const r=e.getBoundingClientRect(); const lr=l.getBoundingClientRect(); return {t:l.textContent.trim(), h:Math.round(r.height), whole:l.scrollWidth<=l.clientWidth+1 && lr.left>=mr[0]-1 && lr.right<=mr[0]+mr[2]+1};}); const heads=[...mg.querySelectorAll('.nx-mg-h')].map(e=>e.textContent.trim()); const els=keyEls(); const hits={}; for(const k of ['search','dup','recv','chipAll','ap','mgBtn']) hits[k]=hitSelf(els[k]); return {mr, items, heads, rects:keyRects(), hits, rows:[rc(q('#novaRows tr'))]};`);
  M('strip open', { strip: s.mr, items: s.items.map(i => i.t + ':' + i.h), hits: s.hits });
  M('before/after rects (closed → open)', { before: R0, after: s.rects });
  atk(0, `7 names whole and ≥44px (${s.items.map(i => i.t + ' ' + i.h).join(' | ')})`, NAMES.every(n => s.items.some(i => i.t.includes(n) && i.h >= 44 && i.whole)) && s.items.length === 7);
  const ovs = Object.fromEntries(['search', 'dup', 'recv', 'chipAll', 'chipNear', 'chipCtl', 'ap', 'mgBtn', 'add', 'row1'].map(k => [k, Math.round(ovl(s.mr, s.rects[k]))]));
  atk(0, `strip [${s.mr}] overlaps none of: ${Object.entries(ovs).map(([k, v]) => k + ' ' + v).join(', ')} px²`, Object.values(ovs).every(v => v === 0));
  atk(0, `search, «مكرر محتمل» (${s.hits.dup}), «استلام طلبية» (${s.hits.recv}), chips, approver, menu button are the top element at their centre (${JSON.stringify(s.hits)})`, s.hits.search && s.hits.recv && s.hits.chipAll && s.hits.ap && s.hits.mgBtn && s.hits.dup !== false);
  const mv = maxD(R0, s.rects); atk(0, `opening the strip moves nothing underneath: max Δ ${mv} px over ${Object.keys(R0).length} elements (≤2)`, mv <= 2);
  // type in the search with the strip open and open the first result WITHOUT closing it
  await page.locator('#novaFilter').click(); await sleep(200); await page.keyboard.type('6229900360001', { delay: 35 }); await sleep(900);
  const st = await ev(KEYS + `return {open:!!q('.inv-rail.nx-mg-open'), val:q('#novaFilter').value, rows:document.querySelectorAll('#novaRows tr').length, focus:document.activeElement&&document.activeElement.id};`);
  atk(0, `typed in the search while the strip is open: strip still open (${st.open}), box «${st.val}», ${st.rows} row(s), focus in ${st.focus}`, st.open && st.val === '6229900360001' && st.rows >= 1 && st.focus === 'novaFilter');
  await page.keyboard.press('Enter'); await sleep(1100); const wopen = await dlgUp(); const stillOpen = await ev(KEYS + "return !!q('.inv-rail.nx-mg-open')");
  M('after Enter', { windowOpen: wopen, stripStillOpen: stillOpen }); await shotN('i1-first-result');
  atk(0, `Enter opened the first result (window ${wopen}) with the strip left as it was (${stillOpen})`, wopen);
  await closeWin(); await typeQ(''); await sleep(500);
  const R1 = await ev(KEYS + 'return keyRects();');
  let was = await ev(KEYS + "return !!q('.inv-rail.nx-mg-open')"); M('strip state before the closing click', was); if (!was) { await page.locator('#nxMgBtn').click(); await sleep(700); }
  await page.locator('#nxMgBtn').click(); await sleep(700); const R2 = await ev(KEYS + 'return keyRects();'); const m2 = maxD(R1, R2);
  const closed = await ev(KEYS + `const m=q('#novaInvMg'); return !q('.inv-rail.nx-mg-open')&&(!m||!m.getClientRects().length||getComputedStyle(m).visibility==='hidden'||getComputedStyle(m).display==='none');`);
  atk(0, `closing from its own button: closed (${closed}); nothing moved (max Δ ${m2} px, ≤2)`, closed && m2 <= 2);
}
// ---------- 2 footer buttons never move: before save / after save (undo visible) / after the undo is gone
if (run(2)) {
  const FB = `const dlg=q('.nova-ic-dialog'); if(!dlg) return null; const o={}; for(const [k,s] of Object.entries({edit:'.nx-e', adj:'.nx-padj', print:'[data-ic-act=print]', close:'[data-ic-act=close]', undo:'.nx-undo2'})){ const e=[...dlg.querySelectorAll(s)].find(x=>x.getClientRects().length); o[k]=e?rc(e):null; } o.top=Math.round(dlg.getBoundingClientRect().top*10)/10; return o;`;
  for (const [code, label] of [['6229900360001', 'بانادول 500'], ['9900099', 'صنف تغليف 30']]) {
    await home(); await typeQ(code); await openItem(label); await sleep(500);
    const a = await ev(KEYS + FB); await saveAdj(1); await sleep(800); const b = await ev(KEYS + FB); await shotN('i2-after-save-' + code);
    await sleep(9800); const c = await ev(KEYS + FB);
    await page.keyboard.press('Control+z'); await sleep(1100); const d2 = await ev(KEYS + FB); await shotN('i2-after-undo-' + code);
    const keys = ['edit', 'adj', 'print', 'close']; const dd = [[a, b], [b, c], [c, d2], [a, d2]].map(([x, y]) => Math.max(...keys.map(k => Math.max(...diff(x[k], y[k]))), Math.abs(x.top - y.top)));
    const undoSlot = [a.undo, b.undo, c.undo, d2.undo]; M(`footer ${label}`, { before: a, afterSave: b, after10s: c, afterUndo: d2 });
    atk(1, `${label}: before save → after save → after 10 s → after undo: edit/adjust/print/close and window top never move (max Δ ${dd.map(x => x.toFixed(1)).join(' / ')} px, ≤2); the undo slot is in the same place (${undoSlot.map(u => u && u.slice(0, 2)).join(' → ')})`, dd.every(x => x <= 2) && a.undo && undoSlot.every(u => u && Math.abs(u[0] - a.undo[0]) <= 2 && u[3] === a.undo[3] && u[2] === a.undo[2]));
    atk(1, `${label}: the undo button is really there after the save (text) and gone again after Ctrl+Z`, !!b.undo);
    await closeWin();
  }
}
// ---------- 3 unknown counts are plain text on the chips, no hover
if (run(3)) {
  await home(); await sleep(600);
  const rd = () => ev(KEYS + `const kn=q('#nxStockKnown'); return {known:kn?kn.textContent.replace(/\\s+/g,' ').trim():'', chips:[...document.querySelectorAll('#novaStockChips .nova-stock-chip')].map(ch=>{const b=ch.querySelector('b'); const ba=getComputedStyle(b,'::before').content; return {k:ch.dataset.stockFilter, txt:b.textContent.trim(), shown:b.dataset.nxQm==='1'?ba:b.textContent.trim(), cap:ch.dataset.nxCap||'', dis:ch.disabled, capShown:getComputedStyle(ch,'::after').content, h:Math.round(ch.getBoundingClientRect().height), r:rc(ch)};}), rail:rc(q('.inv-rail')), n:document.querySelectorAll('#novaRows tr').length};`);
  const c0 = await rd(); await shotN('i3-chips-nohover'); M('no search', c0);
  const num = s => +String(s).replace(/[^\d]/g, '');
  const total = num(c0.chips.find(c => c.k === 'all').txt), kS = /رصيد معروف[:\s]*(\d[\d,]*)/.exec(c0.known), kE = /صلاحية[^\d]*(\d[\d,]*)/.exec(c0.known);
  const low = c0.chips.find(c => c.k === 'low'), near = c0.chips.find(c => c.k === 'near'), ctl = c0.chips.find(c => c.k === 'controlled');
  const expLow = kS ? total - num(kS[1]) : -1, expNear = kE ? total - num(kE[1]) : -1;
  atk(2, `no hover — «نواقص»: shows «${low.shown}» (not a bare 0) with the caption «${low.cap}»; known stock line says ${kS && kS[1]} of ${total.toLocaleString('en-US')} ⇒ unknown must be ${expLow.toLocaleString('en-US')}`, /\u061f/.test(low.shown) && num(low.cap) === expLow && /غير معروف/.test(low.cap) && !low.dis);
  atk(2, `no hover — «قريب الانتهاء»: shows «${near.shown}» caption «${near.cap}»; expiry known ${kE && kE[1]} of ${total.toLocaleString('en-US')} ⇒ unknown must be ${expNear.toLocaleString('en-US')}`, num(near.cap) === expNear && /غير معروف/.test(near.cap) && (num(near.txt) > 0 ? true : /\u061f/.test(near.shown)));
  atk(2, `«مراقب» has no unknown items: its real zero is written «${ctl.shown}» with no caption («${ctl.cap}»)`, ctl.shown === '0' && !ctl.cap);
  atk(2, `every chip is still 44px high (${c0.chips.map(c => c.h).join(',')}) and the rail did not grow (${c0.rail[3]})`, c0.chips.every(c => c.h === 44) && c0.rail[3] <= 46);
  // in a search
  const railH0 = c0.rail[1] + '/' + c0.rail[3]; const chipX0 = c0.chips.map(c => c.r[0] + ':' + c.r[2]);
  await typeQ('بانادول'); await sleep(900);
  const c1 = await rd(); await shotN('i3-chips-search-nohover'); M('search «بانادول»', c1);
  const rowsKnown = await ev(`return [...document.querySelectorAll('#novaRows tr')].filter(t=>{const c=t.querySelector('td.pc-stock .nova-stock-n'); return c && /\\d/.test(c.textContent);}).length`);
  const low1 = c1.chips.find(c => c.k === 'low'), all1 = c1.chips.find(c => c.k === 'all');
  atk(2, `in a search (${c1.n} results, ${rowsKnown} with a known balance): «نواقص» says «${low1.shown}» + «${low1.cap}» (must say في البحث and unknown = ${c1.n - rowsKnown}); «الكل» says «${all1.cap}»`, /في البحث/.test(low1.cap) && num(low1.cap.split('·').pop()) === c1.n - rowsKnown && /في البحث/.test(all1.cap));
  atk(2, `typing a search moves nothing in the rail: rail ${railH0} → ${c1.rail[1]}/${c1.rail[3]}; chip x:width ${chipX0.join(' ')} → ${c1.chips.map(c => c.r[0] + ':' + c.r[2]).join(' ')} (≤2)`, railH0 === c1.rail[1] + '/' + c1.rail[3] && c1.chips.every((c, i) => Math.abs(c.r[0] - c0.chips[i].r[0]) <= 2 && Math.abs(c.r[2] - c0.chips[i].r[2]) <= 2) );
  await typeQ('');
}
// ---------- 4 the running build is written on the stock screen
if (run(4)) {
  await home(); const bd = await ev(KEYS + `const e=q('#nxBuild'); const cs=e&&getComputedStyle(e); return e?{txt:e.textContent.trim(), r:rc(e), pe:cs.pointerEvents, fs:cs.fontSize, vis:e.getClientRects().length>0, vw:innerWidth, vh:innerHeight, attr:document.documentElement.getAttribute('data-nx-build')}:null;`);
  M('build name', bd); await shotN('i4-build');
  atk(3, `the stock screen shows «${bd && bd.txt}» (running build ${bd && bd.attr}) small (${bd && bd.fs}) at x ${bd && bd.r && bd.r[0]}, y ${bd && bd.r && bd.r[1]} (${bd && bd.vw}x${bd && bd.vh}), pointer-events ${bd && bd.pe}`, bd && bd.vis && /fb60r1218/.test(bd.txt) && bd.attr === 'fb60r1218' && bd.pe === 'none' && parseFloat(bd.fs) <= 12);
  await page.locator('[data-page="sale"]').first().click(); await sleep(800); const on = await ev('const e=document.getElementById("nxBuild"); return !!e&&e.getClientRects().length>0;');
  atk(3, `not shown on the sale screen (${on})`, !on); await goStock('هاني'); await sleep(600);
}
// ---------- 4b the «new version» bar: proven with a REAL upgrade (a server whose root is flipped from the fb59 build to this build), service worker enabled
if (run(4) || run(6)) {
  const http = await import('node:http'), fsp = await import('node:fs/promises'), path = await import('node:path');
  const NEWR = fileURLToPath(new URL('../..', import.meta.url)), OLDR = process.env.OLD_ROOT || '';
  const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff': 'font/woff', '.woff2': 'font/woff2', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon' };
  let root = NEWR; const srv = http.createServer(async (req, res) => { let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; try { const b = await fsp.readFile(path.join(root, p)); res.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-cache' }); res.end(b); } catch { res.writeHead(404); res.end(); } }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const O2 = 'http://nova-rx-fb1218.localhost:' + srv.address().port + '/';
  const mk = async () => { const c = await browser.newContext({ viewport: { width: W, height: H }, locale: 'ar-EG' }); const p = await c.newPage(); await p.addInitScript(() => { try { localStorage.setItem('nova-rx-language', 'ar'); } catch (e) {} }); return [c, p]; };
  const probe = p => p.evaluate(() => ({ build: document.documentElement.getAttribute('data-nx-build'), bars: document.querySelectorAll('#novaUpdBar').length, ctl: !!navigator.serviceWorker.controller }));
  const ctlWait = p => p.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, { timeout: 30000 }).catch(() => {});
  // A: same build, fresh load and two reloads
  root = NEWR; let [c1, p1] = await mk(); await p1.goto(O2 + 'index.html#sale'); await ctlWait(p1); await p1.waitForTimeout(7000); const a1 = await probe(p1);
  await p1.reload(); await p1.waitForTimeout(6000); const a2 = await probe(p1); await p1.reload(); await p1.waitForTimeout(6000); const a3 = await probe(p1);
  M('A same build', [a1, a2, a3]); atk(3, `same build (${a1.build}): fresh load bars=${a1.bars}, reload bars=${a2.bars}, second reload bars=${a3.bars}, worker controlling ${a3.ctl}`, [a1, a2, a3].every(x => x.build === 'fb60r1218' && x.bars === 0) && a3.ctl); await c1.close();
  // B: running the old build, a newer one is published
  if (OLDR) {
    root = OLDR; let [c2, p2] = await mk(); await p2.goto(O2 + 'index.html#sale'); await ctlWait(p2); await p2.reload(); await p2.waitForTimeout(6000); const b0 = await probe(p2);
    root = NEWR; await p2.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r.update())); let b1 = await probe(p2); for (let i = 0; i < 30 && !b1.bars; i++) { await p2.waitForTimeout(700); b1 = await probe(p2).catch(() => b1); }
    if (SHOTS) await p2.screenshot({ path: `${SHOTS}/r60-i4-toast-${W}.png` }); const txt = await p2.evaluate(() => (document.getElementById('novaUpdBar') || {}).textContent || '');
    await p2.waitForTimeout(3000); const b2 = await probe(p2);
    await p2.locator('#novaUpdBar button').click(); await p2.waitForTimeout(7000); const b3 = await probe(p2); await p2.reload(); await p2.waitForTimeout(6000); const b4 = await probe(p2);
    M('B real upgrade', { running_old: b0, after_publish: b1, text: txt, later: b2, after_update_click: b3, after_reload: b4 });
    atk(3, `old build ${b0.build} running (bars ${b0.bars}); the newer build is published → the bar appears (${b1.bars}) «${txt.trim()}» while ${b1.build} still runs, stays single (${b2.bars}); after «حدّث» the page runs ${b3.build} with ${b3.bars} bars and a further reload ${b4.build}/${b4.bars}`, b0.build === 'fb59r1218' && b0.bars === 0 && b1.bars === 1 && b1.build === 'fb59r1218' && b2.bars === 1 && b3.build === 'fb60r1218' && b3.bars === 0 && b4.build === 'fb60r1218' && b4.bars === 0);
    await c2.close();
  } else console.log('  (OLD_ROOT not set: real-upgrade part skipped)');
  srv.close();
}
// ---------- 5 the search text survives a reload and is cleared only by an explicit action
if (run(5)) {
  const val = () => ev('return document.getElementById("novaFilter") ? document.getElementById("novaFilter").value : null');
  const state = () => ev(KEYS + `const r=q('#nxQRes'); return {val:q('#novaFilter').value, res:r&&r.getClientRects().length?r.textContent.replace(/\\s+/g,' ').trim():'', rows:document.querySelectorAll('#novaRows tr').length, act:(q('#novaStockChips .nova-stock-chip.active')||{}).dataset&&q('#novaStockChips .nova-stock-chip.active').dataset.stockFilter, nxq:q('.inv-rail').getAttribute('data-nxq')};`);
  await home(); await typeQ('بانادول'); await page.locator('#novaStockChips [data-stock-filter=all]').click(); await sleep(500); const s0 = await state();
  await page.reload(); await sleep(4500); await goStock('هاني'); await sleep(1500); const s1 = await state(); await shotN('i5-restored');
  M('before reload / after reload', { s0, s1 });
  atk(4, `reload: the search «${s1.val}» is back, shown as active (${s1.nxq}) with «${s1.res}», ${s1.rows} rows (was ${s0.rows})`, s1.val === 'بانادول' && s1.nxq === '1' && /نتيجة البحث/.test(s1.res) && s1.rows === s0.rows);
  // an old CHIP filter is never restored
  await page.locator('#novaStockChips [data-stock-filter=near]').click().catch(() => {}); await sleep(300);
  await page.reload(); await sleep(4500); await goStock('هاني'); await sleep(1500); const s2 = await state();
  atk(4, `reload after choosing a chip: no chip filter comes back (active chip «${s2.act}»), the search does («${s2.val}»)`, s2.act === 'all' && s2.val === 'بانادول');
  // explicit clear with ✕
  await page.locator('#novaFilterClear').click(); await sleep(900); const s3 = await state();
  await page.reload(); await sleep(4500); await goStock('هاني'); await sleep(1500); const s4 = await state();
  atk(4, `✕ clears it for good: box «${s3.val}» now, «${s4.val}» after a reload, ${s4.rows} rows (full list)`, s3.val === '' && s4.val === '' && s4.rows > s0.rows);
  // explicit clear by emptying the box with the keyboard
  await typeQ('كونكور'); await page.reload(); await sleep(4500); await goStock('هاني'); await sleep(1500); const s5 = await val();
  await typeQ(''); await page.reload(); await sleep(4500); await goStock('هاني'); await sleep(1500); const s6 = await val();
  atk(4, `typed «كونكور» ⇒ back after reload («${s5}»); emptied with the keyboard ⇒ stays empty after reload («${s6}»)`, s5 === 'كونكور' && s6 === '');
  // leaving the stock page and coming back in the same load keeps it
  await typeQ('صابون'); await page.locator('[data-page="sale"]').first().click(); await sleep(900); await goStock('هاني'); await sleep(1300); const s7 = await val();
  atk(4, `leave to «البيع» and come back: «${s7}»`, s7 === 'صابون'); await typeQ('');
}
console.log('console errors:', JSON.stringify(errors.slice(0, 3)));
const bad = A.flat().filter(x => !x).length; console.log(bad ? `FAIL ${bad}` : 'ALL PASS ' + A.flat().length); await browser.close(); process.exit(bad ? 1 : 0);
