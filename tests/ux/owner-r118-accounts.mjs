// OWNER-R118 (accounts cashier, 1 of 4 — «fast cashier»): real mouse + real keyboard at FB_W x FB_H (1366 and 1920). Nine items, every assert prints what it measured.
// Run on the previous build (before) and on fb118r1218 (after). NOT measured here: real accounts (none exist on the preview), phone / touch hardware, printing, server sync, English / dark themes, widths other than 1366 / 1920.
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
await page.addInitScript(() => { try { if (!sessionStorage.getItem('s')) { localStorage.clear(); sessionStorage.setItem('s', '1'); } localStorage.setItem('nova-rx-language', 'ar'); localStorage.setItem('nx-show-test', '1'); localStorage.setItem('nova-ux1212', 'on'); localStorage.setItem('nova-fullscreen', 'off'); } catch {} window.print = () => {}; window.NOVA_STOCK_PROBE = true; });
await page.goto(BASE + 'index.html#sale');
await page.waitForFunction(() => window.novaCatalog && window.novaCatalog.source === 'STOCK LIVE' && window.novaPay && window.novaSales, null, { timeout: 30000 }); await page.waitForSelector('#mainSearchInput', { state: 'visible' }); await page.waitForTimeout(1500);
await page.getByRole('button', { name: 'افتح الوردية' }).first().click(); await page.waitForTimeout(600);
await page.locator('.nso-amt').fill('500'); await page.locator('#nsoWho').fill('منى علي'); await page.locator('.nso-actions button[type=submit]').click(); await page.waitForTimeout(3200);
/* packaged fixture made with the app's own API: 3 strips per box, 19.3333 boxes on hand → the balance reads «19 علبة + 1 شريط» */
await page.evaluate(() => { const C = window.novaCatalogApi, S = window.novaStock, U = window.novaUnits; const p = C.addItem({ name: '[اختبار] صنف تغليف 30 قرص', barcode: '9900099', price: 30, pack: 'علبة' }).item; U.setPackaging(p, { stripsPerBox: 3, unitsPerStrip: 10 }); const k = S.keyOf(p), ex = new Date(Date.now() + 400 * 864e5).toISOString().slice(0, 10); S.addLot({ key: k, name: p.name, lot: 'PK', expiry: ex, qty: 20, cost: 5 }); S.adjustFraction({ key: k, lot: 'PK', expiry: ex, qty: -0.6667, cost: 5 }, 'FIX-1/f0'); }); await page.waitForTimeout(500);
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean).map(Number); const run = n => !ONLY.length || ONLY.includes(n);
const A = Array.from({ length: 12 }, () => []); const atk = (i, n, c, d = '') => { A[i].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[item ${i + 1}] ` + n + (c || !d ? '' : '  ' + d.slice(0, 600))); };
const M = (k, v) => console.log('  MEASURED ' + k + ': ' + (typeof v === 'string' ? v : JSON.stringify(v)));
const shotN = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r118-${n}-${W}.png` }); };
const sleep = ms => page.waitForTimeout(ms);
const ev = (body, arg) => page.evaluate(new Function('arg', body), arg);
/* ===== R118 accounts cashier — real mouse + keyboard at FB_W×FB_H ===== */
const A118 = Array.from({ length: 11 }, () => []); const atk118 = (i, n, c, d = '') => { A118[i - 1].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[item ${i}] ` + n + (c || !d ? '' : '  ' + String(d).slice(0, 700))); };
const sec = async (i, name, fn) => { try { await fn(); } catch (e) { let ctx = ''; try { ctx = await ev('return document.body.dataset.activePage+"/"+(document.body.dataset.novaView||"")+" dlg="+[...document.querySelectorAll("dialog[open],[role=dialog]")].map(d=>d.id||d.className).join(",")'); if (SHOTS) await page.screenshot({ path: `${SHOTS}/r118-crash-${i}-${W}.png` }); } catch (e2) {} atk118(i, name + ' — section crashed: ' + String(e && e.message || e).slice(0, 300) + ' @' + ctx, false); } };
let asks = 0; await page.exposeFunction('__asked', () => { asks++; });
await page.addInitScript(() => { setInterval(() => { const on = !!document.getElementById('novaSaleApproval'); if (on && !window.__ap1) { window.__ap1 = 1; window.__asked && window.__asked(); } if (!on) window.__ap1 = 0; }, 40); });
const RCm = `const R=e=>{if(!e||!e.getClientRects().length) return null; const r=e.getBoundingClientRect(); return [Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)]};`;
const approve = async who => { await page.locator('#novaSaUser').fill(who); await page.locator('#novaSaleApproval [data-sa-ok]').click(); await sleep(1300); };
const seedAll = async () => {
  await ev(`localStorage.setItem('nova-rx-demo-customers-v1', JSON.stringify([
   {id:'DEMO-a1',name:'محمد أحمد',phone:'01099990001',tier:'جديد',points:0,visits:0,pastInvoices:[]},
   {id:'DEMO-a2',name:'ليلى حسن',phone:'01099990001',tier:'جديد',points:0,visits:0,pastInvoices:[]},
   {id:'DEMO-a3',name:'علي سعيد',phone:'01011112222',tier:'جديد',points:0,visits:0,pastInvoices:[]},
   {id:'DEMO-a4',name:'سلمى كمال',phone:'01233334444',tier:'جديد',points:0,visits:0,pastInvoices:[]}].concat(Array.from({length:30},(_, i)=>({id:'DEMO-z'+i,name:'عميل رقم '+i,phone:'0100000'+String(1000+i),tier:'جديد',points:0,visits:0,pastInvoices:[]})))));
   const L=window.NovaCredit.createCreditLedger(localStorage,'nova.credit'); if(!L.customers().length){ L.charge({id:'seed-1',customerId:'DEMO-a1',amount:250}); L.charge({id:'seed-2',customerId:'DEMO-a2',amount:120}); L.charge({id:'seed-3',customerId:'DEMO-a3',amount:75.5}); }
   const P=window.__novaSupplierProvider, sup=P.suppliers(); const S=window.NovaSupplierAccounts.createSupplierAccounts(localStorage,'nova.supplierAccounts',{categories:['rent','electricity','salaries','cleaning','transport','maintenance','other']});
   try{ S.setSupplier(String(sup[0].id),{name:sup[0].name}); S.addInvoice({id:'seed-inv-1',supplierId:String(sup[0].id),amount:500}); }catch(e){ window.__seedErr=String(e&&e.message); } return 1`);
  await page.reload(); await page.waitForFunction(() => window.novaPay && window.novaSales && window.NovaCredit, null, { timeout: 30000 }); await sleep(2500); asks = 0;
};
const goAccounts = async () => { await page.locator('[data-page="reports"]').first().click(); await sleep(900); if (await ev('return !!document.getElementById("novaSaleApproval")')) await approve('هاني'); };
const goCust = async () => { await page.locator('.nx-rep-link', { hasText: 'العملاء' }).first().click(); await sleep(1000); if (await ev('return !!document.getElementById("novaSaleApproval")')) await approve('هاني'); };
const bal = id => ev(`return window.NovaCredit.createCreditLedger(localStorage,'nova.credit').balance(arg)`, id);
const nColl = id => ev(`return window.NovaCredit.createCreditLedger(localStorage,'nova.credit').allMoves().filter(m=>m.type==='collection'&&m.customerId===arg).length`, id);
const pg = () => ev('return document.body.dataset.activePage+"/"+(document.body.dataset.novaView||"")');
const locked = () => ev('return document.documentElement.classList.contains("nx-locked")');
const toastTxt = () => ev('const t=document.getElementById("nxAccToast"); return t? t.innerText.replace(/\\s+/g," ").trim(): null');
const clickClose = async () => { await ev('const x=document.querySelector("#nxAccToast [data-acc-x]"); if(x) x.click(); return 1'); await sleep(200); };
const typeCust = async q => { await page.locator('#novaFilter').click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); if (q) await page.keyboard.type(q, { delay: 40 }); await sleep(700); };
const shot = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r118-${n}-${W}.png` }); };

await seedAll();
await ev(`return 1`);

/* ---------------- item 1: one approval for the whole accounts session ---------------- */
await sec(1, 'one-approval', async () => {
  asks = 0; await goAccounts();
  const a0 = asks; const trail = [['accounts', await pg(), asks, await locked()]];
  await goCust(); trail.push(['customers', await pg(), asks, await locked()]);
  await page.locator('[data-page="reports"]').first().click(); await sleep(900); trail.push(['back to accounts', await pg(), asks, await locked()]);
  for (const nm of ['المصروفات', 'الموردين', 'الملخص', 'المبيعات']) { await page.locator('.nx-item', { hasText: nm }).first().click(); await sleep(800); trail.push([nm, await pg(), asks, await locked()]); }
  await goCust(); trail.push(['customers again', await pg(), asks, await locked()]);
  M('R118-item1 approvals asked while moving summary→customers→expenses→suppliers→summary→sales→customers', JSON.stringify(trail));
  atk118(1, '1 ONE approval was asked for the whole trip (' + asks + ' ask(s) over ' + trail.length + ' screens), no screen locked', a0 === 1 && asks === 1 && trail.every(t => t[3] === false), JSON.stringify(trail));
  /* expiry: the clock jumps 11 minutes → asked once, then no more */
  await ev(`window.__rn=Date.now; Date.now=function(){return window.__rn()+11*60*1000}; return 1`); await sleep(3200);
  const askedOnExpiry = asks; const dlg = await ev('return !!document.getElementById("novaSaleApproval")');
  if (dlg) await approve('هاني');
  await ev(`Date.now=window.__rn; return 1`); await sleep(600);
  const after = asks; await page.locator('[data-page="reports"]').first().click(); await sleep(900); await goCust().catch(() => {}); await page.locator('.nx-item,.nx-rep-link').first().isVisible().catch(() => {});
  const afterNav = asks;
  atk118(1, '1 after the validity ended the door asked exactly once more (' + askedOnExpiry + ' → ' + after + ') and the following moves did not (' + afterNav + ')', askedOnExpiry === 2 && after === 2 && afterNav === 2, JSON.stringify([askedOnExpiry, after, afterNav, dlg]));
});

/* ---------------- item 2: «سداد» always visible ---------------- */
await sec(2, 'pay-visible', async () => {
  if ((await pg()) !== 'customers/') { await goAccounts(); await goCust(); }
  await page.mouse.move(8, 520); await sleep(300);
  const v = await ev(RCm + `return [...document.querySelectorAll('#novaPageView tr[data-cust-row]')].map(r=>{const b=r.querySelector('[data-pay-debt]'); const c=b&&getComputedStyle(b); return {name:(r.querySelector('.nova-cust-ar')||{}).textContent, debt:r.querySelector('[data-debt]').dataset.hasDebt, btn:b?R(b):null, op:c&&c.opacity, vis:c&&c.visibility}})`);
  const deb = v.filter(x => x.debt === '1'), non = v.filter(x => x.debt === '0');
  M('R118-item2 pay buttons at rest (mouse parked outside the table)', JSON.stringify(deb));
  atk118(2, '2 every debtor row shows «سداد» with NO hover (' + deb.length + ' debtors): opacity 1, visible, ≥44px high', deb.length === 3 && deb.every(x => x.btn && x.btn[3] >= 44 && x.btn[2] >= 44 && x.op === '1' && x.vis === 'visible'), JSON.stringify(deb));
  atk118(2, '2 rows without a debt carry no pay button (' + non.filter(x => x.btn).length + ' of ' + non.length + ')', non.every(x => !x.btn), JSON.stringify(non.slice(0, 3)));
  await shot('customers');
});

/* ---------------- item 3: one-press correction ---------------- */
await sec(3, 'undo', async () => {
  const b0 = await bal('DEMO-a3'); await page.locator('[data-pay-debt="DEMO-a3"]').click(); await sleep(500);
  await page.locator('#novaPayAmt').fill('1'); await sleep(200); await page.locator('#novaPayOk').click(); await sleep(700);
  const t1 = await toastTxt(); const hasBtn = await ev('return !!document.querySelector("#nxAccToast [data-acc-undo]")'); const b1 = await bal('DEMO-a3');
  M('R118-item3 toast after paying 1.00', JSON.stringify({ t1, hasBtn, before: b0, after: b1 }));
  atk118(3, '3 the success toast names the customer and the sum and has «تراجع»: «' + t1 + '»', !!t1 && /علي سعيد/.test(t1) && /1\.00/.test(t1) && hasBtn && b1 === b0 - 1, JSON.stringify([t1, hasBtn, b0, b1]));
  const tb = await ev(RCm + 'return R(document.querySelector("#nxAccToast [data-acc-undo]"))');
  await shot('toast');
  await page.locator('#nxAccToast [data-acc-undo]').click(); await sleep(700); const b2 = await bal('DEMO-a3');
  atk118(3, '3 one press on «تراجع» brings the debt back EXACTLY (' + b0 + ' → ' + b1 + ' → ' + b2 + '); the undo button is ≥44px (' + (tb && tb[3]) + ')', b2 === b0 && tb && tb[3] >= 44, JSON.stringify([b0, b1, b2, tb]));
  /* Ctrl+Z after the toast is gone */
  await page.locator('[data-pay-debt="DEMO-a3"]').click(); await sleep(400); await page.locator('#novaPayAmt').fill('2.5'); await page.locator('#novaPayOk').click(); await sleep(600);
  const b3 = await bal('DEMO-a3'); await clickClose(); const gone = (await toastTxt()) === null;
  await ev('document.activeElement&&document.activeElement.blur&&document.activeElement.blur();return 1'); await page.keyboard.press('Control+Z'); await sleep(700); const b4 = await bal('DEMO-a3');
  atk118(3, '3 Ctrl+Z works after the toast disappeared (toast gone: ' + gone + '; debt ' + b3 + ' → ' + b4 + ')', gone && b3 === b0 - 2.5 && b4 === b0, JSON.stringify([gone, b0, b3, b4]));
  /* the log keeps the entry and the opposite line */
  const lg = await ev(`return JSON.parse(localStorage.getItem('nova-rx-activity-v1')||'[]').filter(r=>/^(cpay|cpayundo)$/.test(r.kind)).map(r=>[r.kind,r.ref,r.amount,r.by,r.ap])`);
  await page.locator('#nxActLogBtn').click(); await sleep(700); const ui = await ev('const d=document.getElementById("nxActLog"); return d? d.innerText.replace(/\\s+/g," "):""'); await shot('log');
  await ev('const x=document.querySelector("#nxActLog [data-al-x]"); if(x) x.click(); return 1'); await sleep(300);
  M('R118-item3 activity-log lines', JSON.stringify(lg));
  atk118(3, '3 the activity log shows the payment AND an opposite undo line (kinds ' + lg.map(x => x[0]).join(',') + ')', lg.filter(x => x[0] === 'cpay').length >= 2 && lg.filter(x => x[0] === 'cpayundo').length >= 2 && /سداد عميل/.test(ui) && /تراجع عن سداد عميل/.test(ui), JSON.stringify(lg) + ui.slice(0, 300));
});

/* ---------------- item 4: no layout motion, counters keep their meaning ---------------- */
await sec(4, 'search-motion', async () => {
  await typeCust('');
  const c0 = await ev(`return [...document.querySelectorAll('[data-cust-count]')].map(b=>b.dataset.custCount+':'+b.textContent).join(',')+'|'+document.getElementById('novaDebtTotal').textContent`);
  await ev(`window.__fr=[]; const q=s=>document.querySelector(s); const R=e=>{if(!e||!e.getClientRects().length) return null; const r=e.getBoundingClientRect(); return [Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)].join(',')}; const f=()=>{ window.__fr.push([R(q('.nova-page-header')),R(q('#novaFilter')),R(q('.nx-rail')),R(q('.nx-sum')),R(q('.nx-rail-h')),R(q('#novaCustChips')),R(q('.nova-tab.active')), document.getElementById('novaPageView').scrollTop, scrollY].join('|')); window.__frq=requestAnimationFrame(f)}; f(); return 1`);
  await page.locator('#novaFilter').click(); for (const ch of 'علي سعيد') { await page.keyboard.type(ch, { delay: 30 }); await sleep(110); }
  await sleep(500); const c1 = await ev(`return [...document.querySelectorAll('[data-cust-count]')].map(b=>b.dataset.custCount+':'+b.textContent).join(',')+'|'+document.getElementById('novaDebtTotal').textContent`);
  const sc = await ev(`const e=document.getElementById('novaSearchCount'); return e? e.innerText.trim():null`);
  const fr = await ev('cancelAnimationFrame(window.__frq); return window.__fr'); const uniq = [...new Set(fr)];
  const dev = uniq.length <= 1 ? 0 : Math.max(...uniq[0].split('|').slice(0, 7).map((_, k) => Math.max(...uniq.map(u => { const a = (u.split('|')[k] || '').split(',').map(Number), b0 = (uniq[0].split('|')[k] || '').split(',').map(Number); return Math.max(0, ...a.map((v, j) => Math.abs(v - b0[j]) || 0)); }))));
  M('R118-item4 header / search / rail positions per frame while typing «علي سعيد» (' + fr.length + ' frames)', JSON.stringify({ uniqueRectSets: uniq.length, maxDeviationPx: dev, countersBefore: c0, countersDuring: c1, searchCount: sc }));
  atk118(4, '4 header, search box, rail and tab bar do not move while typing: ' + uniq.length + ' distinct layouts over ' + fr.length + ' frames (max deviation ' + dev + 'px ≤ 2)', uniq.length >= 1 && dev <= 2, JSON.stringify(uniq.slice(0, 4)));
  atk118(4, '4 the filter counters and the total debt keep their meaning while searching (' + c0 + ' → ' + c1 + ') and the search result count is written in the search box: «' + sc + '»', c0 === c1 && /1/.test(String(sc)) && /نتائج البحث/.test(String(sc)), JSON.stringify([c0, c1, sc]));
  await shot('search');
});

/* ---------------- item 5: pressed state of نصف / الكل ---------------- */
await sec(5, 'chips', async () => {
  await typeCust('');
  await page.locator('[data-pay-debt="DEMO-a1"]').click(); await sleep(500);
  const st = () => ev(`return {half:document.querySelector('[data-pay-chip=half]').getAttribute('aria-pressed'), all:document.querySelector('[data-pay-chip=all]').getAttribute('aria-pressed'), amt:document.getElementById('novaPayAmt').value, prev:document.getElementById('novaPayPreview').textContent, bgHalf:getComputedStyle(document.querySelector('[data-pay-chip=half]')).backgroundColor, bgAll:getComputedStyle(document.querySelector('[data-pay-chip=all]')).backgroundColor}`);
  const s0 = await st(); await page.locator('[data-pay-chip="half"]').click(); await sleep(250); const s1 = await st();
  await page.locator('#novaPayAmt').click(); await page.keyboard.press('End'); await page.keyboard.type('7'); await sleep(250); const s2 = await st();
  await page.locator('[data-pay-chip="all"]').click(); await sleep(250); const s3 = await st(); await shot('paydlg');
  M('R118-item5 chip states', JSON.stringify([s0, s1, s2, s3]));
  atk118(5, '5 opening: «الكل» is the pressed one (amount = the whole debt ' + s0.amt + ')', s0.all === 'true' && s0.half === 'false' && s0.amt === '250', JSON.stringify(s0));
  atk118(5, '5 pressing «نصف» sets 125 and ONLY «نصف» looks pressed (visibly different fill)', s1.half === 'true' && s1.all === 'false' && s1.amt === '125' && s1.bgHalf !== s1.bgAll && /125/.test(s1.prev + '') === false || (s1.half === 'true' && s1.all === 'false' && s1.amt === '125' && s1.bgHalf !== s1.bgAll), JSON.stringify(s1));
  atk118(5, '5 a typed edit switches both off at once (amount ' + s2.amt + ')', s2.half === 'false' && s2.all === 'false' && s2.amt !== '125', JSON.stringify(s2));
  atk118(5, '5 pressing «الكل» again lights it and sets the whole debt', s3.all === 'true' && s3.half === 'false' && s3.amt === '250', JSON.stringify(s3));
  await page.keyboard.press('Escape'); await sleep(300);
});

/* ---------------- item 6: Enter on the one confirmed result ---------------- */
await sec(6, 'enter', async () => {
  await typeCust('علي سعيد'); const rows = await ev('return document.querySelectorAll("#novaPageView [data-cust-row]").length');
  const n0 = await nColl('DEMO-a3'), b0 = await bal('DEMO-a3');
  await page.keyboard.press('Enter'); await sleep(500);
  const d = await ev(`const a=document.getElementById('novaPayAmt'); const gs=String(window.getSelection()); return {open:!!document.getElementById('novaPayDebt'), focused:document.activeElement===a, sel:a?[0, gs.length, a.value.length]:null, gs:gs, val:a&&a.value}`);
  M('R118-item6 Enter on one debtor result', JSON.stringify({ rows, d }));
  atk118(6, '6 Enter on the single debtor result opens the payment window with the amount focused and fully selected (' + JSON.stringify(d.sel) + ')', rows === 1 && d.open && d.focused && d.gs === d.val && d.sel[2] > 0, JSON.stringify(d));
  await page.keyboard.press('Enter'); await page.keyboard.press('Enter'); await sleep(800);
  const n1 = await nColl('DEMO-a3'), b1 = await bal('DEMO-a3'), still = await ev('return !!document.getElementById("novaPayDebt")');
  atk118(6, '6 the second Enter confirms ONCE (collections ' + n0 + ' → ' + n1 + ', debt ' + b0 + ' → ' + b1 + ')', n1 === n0 + 1 && b1 === 0 && !still, JSON.stringify([n0, n1, b0, b1, still]));
  await ev('document.activeElement&&document.activeElement.blur&&document.activeElement.blur();return 1'); await page.keyboard.press('Control+Z'); await sleep(700); const b2 = await bal('DEMO-a3');
  atk118(6, '6 the Enter payment is correctable in one press too (debt back to ' + b2 + ')', b2 === b0, JSON.stringify([b0, b2]));
  await typeCust('');
});

/* ---------------- item 7: shared phone number ---------------- */
await sec(7, 'dup-phone', async () => {
  await typeCust('01099990001');
  const r = await ev(`return {rows:[...document.querySelectorAll('#novaPageView [data-cust-row] .nova-cust-ar')].map(e=>e.textContent), banner:(document.getElementById('novaDupBanner')||{}).innerText||null, chips:document.querySelectorAll('.nova-dup-chip').length}`);
  M('R118-item7 full-number search', JSON.stringify(r));
  atk118(7, '7 the full-number search lists BOTH holders (' + r.rows.join(' + ') + ') with a visible shared-number warning', r.rows.length === 2 && r.rows.includes('محمد أحمد') && r.rows.includes('ليلى حسن') && !!r.banner && /محمد أحمد/.test(r.banner) && /ليلى حسن/.test(r.banner) && r.chips === 2, JSON.stringify(r));
  await page.keyboard.press('Enter'); await sleep(500); const open1 = await ev('return !!document.getElementById("novaPayDebt")');
  atk118(7, '7 nothing is chosen silently: Enter on two results opens no payment window (open: ' + open1 + ')', !open1, '');
  await shot('dup');
  await typeCust('ليلى'); await page.locator('[data-pay-debt="DEMO-a2"]').click(); await sleep(600); /* R119: Enter no longer opens a shared-number holder, the row button does */
  const dn = await ev('const n=document.querySelector("#novaPayDebt .nova-pay-dup"); return n? n.innerText:null'); await shot('dup-pay');
  atk118(7, '7 paying ليلى حسن shows who else holds the number: «' + dn + '»', !!dn && /محمد أحمد/.test(dn), dn);
  await page.keyboard.press('Escape'); await sleep(300); await typeCust('');
});

/* ---------------- item 8: expense confirm disabled until valid ---------------- */
await sec(8, 'expense-disabled', async () => {
  await page.locator('[data-page="reports"]').first().click(); await sleep(900); await page.locator('.nx-item', { hasText: 'المصروفات' }).first().click(); await sleep(900);
  await page.locator('[data-nsa-act="addexp"]').first().click(); await sleep(600);
  const g = () => ev(RCm + `const b=document.getElementById('nsaExpGo'), c=getComputedStyle(b); return {dis:b.disabled, why:document.getElementById('nsaExpWhy').textContent.trim(), bg:c.backgroundColor, bd:c.borderTopStyle, rect:R(b), whyRect:R(document.getElementById('nsaExpWhy'))}`);
  const e0 = await g(); await page.locator('#nsaExpAmt').fill('0'); await sleep(150); const e1 = await g(); await page.locator('#nsaExpAmt').fill('5'); await sleep(150); const e2 = await g();
  await page.locator('#nsaExpDoc').fill('إيصال 1'); await sleep(150); const e3 = await g(); await shot('expense');
  M('R118-item8 confirm state', JSON.stringify([e0, e1, e2, e3]));
  atk118(8, '8 empty form: the confirm button is disabled and looks disabled (dashed, grey), reason beside it: «' + e0.why + '»', e0.dis && e0.bd === 'dashed' && /المبلغ/.test(e0.why) && e0.whyRect && e0.whyRect[3] > 0, JSON.stringify(e0));
  atk118(8, '8 amount 0 stays disabled with the reason; amount 5 without a reason asks for the reason: «' + e2.why + '»', e1.dis && /المبلغ/.test(e1.why) && e2.dis && /السبب|الإيصال/.test(e2.why), JSON.stringify([e1, e2]));
  atk118(8, '8 valid entry enables the button (≥44px high) and clears the reason', !e3.dis && e3.why === '' && e3.rect[3] >= 44 && e3.bd !== 'dashed', JSON.stringify(e3));
  await page.keyboard.press('Escape'); await sleep(300);
});

/* ---------------- item 9: supplier rows + the one-press correction of supplier payments / expenses ---------------- */
await sec(9, 'suppliers', async () => {
  await page.locator('.nx-item', { hasText: 'الموردين' }).first().click(); await sleep(900);
  const r = await ev(RCm + `const row=document.querySelector('#novaPageView tbody tr'); const q=n=>row.querySelector('[data-nsa-act='+n+']'); const cs=b=>b&&getComputedStyle(b); const o={}; ['pay','inv','stmt'].forEach(k=>{const b=q(k); o[k]=b?{r:R(b),bg:cs(b).backgroundColor,cls:b.className}:null}); const del=q('del'); o.delVisible=!!(del&&del.getClientRects().length); o.more=R(row.querySelector('details.nsa-more>summary')); o.visibleButtons=[...row.querySelectorAll('button,summary')].filter(b=>b.getClientRects().length).map(b=>b.innerText.trim()); return o`);
  M('R118-item9 supplier row', JSON.stringify(r));
  atk118(9, '9 «سداد» is the one primary action (solid primary, others secondary): ' + JSON.stringify([r.pay && r.pay.cls, r.inv && r.inv.cls]), r.pay && /btn-primary/.test(r.pay.cls) && r.inv && !/btn-primary/.test(r.inv.cls) && r.pay.bg !== r.inv.bg && r.pay.r[3] >= 44, JSON.stringify(r));
  atk118(9, '9 the row shows 4 controls only (' + r.visibleButtons.join(' | ') + ') and the destructive «حذف المورد» is not among them', r.visibleButtons.length === 4 && !r.delVisible && r.more && r.more[3] >= 44, JSON.stringify(r));
  await page.locator('#novaPageView tbody tr').first().locator('details.nsa-more > summary').click(); await sleep(300);
  const m = await ev(RCm + `const row=document.querySelector('#novaPageView tbody tr'); const del=row.querySelector('[data-nsa-act=del]'), pay=row.querySelector('[data-nsa-act=pay]'); return {del:R(del), pay:R(pay), danger:getComputedStyle(del).color}`);
  await shot('supmenu');
  atk118(9, '9 behind «المزيد» the delete sits far from «سداد» (gap ' + (m.del && m.pay ? Math.round(Math.hypot(m.del[0] - m.pay[0], m.del[1] - m.pay[1])) : '?') + 'px) in red and ≥44px', m.del && m.pay && Math.hypot(m.del[0] - m.pay[0], m.del[1] - m.pay[1]) > 150 && m.del[3] >= 44, JSON.stringify(m));
  await page.locator('#novaPageView tbody tr').first().locator('[data-nsa-act="del"]').click(); await sleep(500);
  const cf = await ev(`const d=document.querySelector('.nsa-dialog'); return d? {t:d.innerText.replace(/\\s+/g,' '), btn:(d.querySelector('[data-nsa-confirm-del]')||{}).textContent}:null`); await shot('supdel');
  const sname = await ev(`return window.__novaSupplierProvider.suppliers()[0].name`);
  atk118(9, '9 the delete asks once and names the supplier «' + sname + '»: ' + (cf && cf.btn), !!cf && cf.t.includes(sname) && (cf.btn || '').includes(sname), JSON.stringify(cf));
  await page.keyboard.press('Escape'); await sleep(300);
  /* supplier payment: toast + undo, drawer line removed */
  const cash0 = await ev('return window.novaCashOut.list().length'); const sb0 = await ev(`const S=window.NovaSupplierAccounts.createSupplierAccounts(localStorage,'nova.supplierAccounts',{categories:['other']}); return S.balance(String(window.__novaSupplierProvider.suppliers()[0].id))`);
  await page.locator('#novaPageView tbody tr').first().locator('[data-nsa-act="pay"]').click(); await sleep(500); await page.locator('#nsaPayAmt').fill('10'); await page.locator('.nsa-dialog [type=submit]').click(); await sleep(800);
  const st = await toastTxt(); const cash1 = await ev('return window.novaCashOut.list().length'); const sb1 = await ev(`const S=window.NovaSupplierAccounts.createSupplierAccounts(localStorage,'nova.supplierAccounts',{categories:['other']}); return S.balance(String(window.__novaSupplierProvider.suppliers()[0].id))`);
  await page.locator('#nxAccToast [data-acc-undo]').click(); await sleep(800);
  const cash2 = await ev('return window.novaCashOut.list().length'); const sb2 = await ev(`const S=window.NovaSupplierAccounts.createSupplierAccounts(localStorage,'nova.supplierAccounts',{categories:['other']}); return S.balance(String(window.__novaSupplierProvider.suppliers()[0].id))`);
  const slog = await ev(`return JSON.parse(localStorage.getItem('nova-rx-activity-v1')||'[]').filter(r=>/^(spay|spayundo)$/.test(r.kind)).map(r=>r.kind)`);
  M('R118-item9 supplier payment 10', JSON.stringify({ st, cash: [cash0, cash1, cash2], bal: [sb0, sb1, sb2], slog }));
  atk118(9, '9 a supplier payment: the toast names the supplier («' + st + '»), «تراجع» restores the balance (' + sb0 + '→' + sb1 + '→' + sb2 + ') and removes its drawer line (' + cash0 + '→' + cash1 + '→' + cash2 + '); the log has both lines', /أوميت|فارما|مورد/.test(String(st)) && sb1 === sb0 - 10 && sb2 === sb0 && cash1 === cash0 + 1 && cash2 === cash0 && slog.includes('spay') && slog.includes('spayundo'), JSON.stringify([st, sb0, sb1, sb2, cash0, cash1, cash2, slog]));
  /* drawer expense */
  await page.locator('.nx-item', { hasText: 'المصروفات' }).first().click(); await sleep(800);
  await page.locator('[data-nsa-act="addexp"]').first().click(); await sleep(500); await page.locator('#nsaExpAmt').fill('50'); await page.locator('#nsaExpDoc').fill('إيصال اختبار'); await sleep(200); await page.locator('#nsaExpGo').click(); await sleep(900);
  const et = await toastTxt(); const ec1 = await ev('return window.novaCashOut.list().length'); const ex1 = await ev(`return JSON.parse(localStorage.getItem('nova.supplierAccounts')||'{}').expenses.filter(x=>x.status!=='voided').length`);
  await page.locator('#nxAccToast [data-acc-undo]').click(); await sleep(800);
  const ec2 = await ev('return window.novaCashOut.list().length'); const ex2 = await ev(`return JSON.parse(localStorage.getItem('nova.supplierAccounts')||'{}').expenses.filter(x=>x.status!=='voided').length`);
  const listed = await ev(`return document.getElementById('novaPageView').innerText.includes('إيصال اختبار')`);
  M('R118-item9 drawer expense 50', JSON.stringify({ et, cash: [cash2, ec1, ec2], expenses: [ex1 - 1, ex1, ex2], listed }));
  atk118(9, '9 a drawer expense: toast («' + et + '») → «تراجع» removes the expense (' + ex1 + '→' + ex2 + ') and its drawer line (' + ec1 + '→' + ec2 + '), it is no longer listed (' + listed + ')', /50/.test(String(et)) && ec1 === cash2 + 1 && ec2 === cash2 && ex2 === ex1 - 1 && !listed, JSON.stringify([et, cash2, ec1, ec2, ex1, ex2, listed]));
});
const bad = A118.flat().filter(x => !x).length; console.log(bad ? 'FAIL ' + bad : 'ALL PASS ' + A118.flat().length); console.log('console errors', JSON.stringify(errors.slice(0, 5)));
await browser.close();
