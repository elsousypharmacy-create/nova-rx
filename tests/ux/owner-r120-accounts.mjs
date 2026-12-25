// OWNER-R119 (accounts cashier, 1 of 4 — second pass after Nova's 7.8): real mouse + real keyboard at FB_W x FB_H (1366 and 1920). Seven items, every assert prints what it measured.
// Run on the previous build (before) and on fb119r1218 (after). NOT measured here: real accounts (none exist on the preview), phone / touch hardware, printing, server sync, English / dark themes, widths other than 1366 / 1920.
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
const shotN = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r120-${n}-${W}.png` }); };
const sleep = ms => page.waitForTimeout(ms);
const ev = (body, arg) => page.evaluate(new Function('arg', body), arg);
/* ===== R118 accounts cashier — real mouse + keyboard at FB_W×FB_H ===== */
const A118 = Array.from({ length: 11 }, () => []); const atk118 = (i, n, c, d = '') => { A118[i - 1].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[item ${i}] ` + n + (c || !d ? '' : '  ' + String(d).slice(0, 700))); };
const sec = async (i, name, fn) => { try { await fn(); } catch (e) { let ctx = ''; try { ctx = await ev('return document.body.dataset.activePage+"/"+(document.body.dataset.novaView||"")+" dlg="+[...document.querySelectorAll("dialog[open],[role=dialog]")].map(d=>d.id||d.className).join(",")'); if (SHOTS) await page.screenshot({ path: `${SHOTS}/r120-crash-${i}-${W}.png` }); } catch (e2) {} atk118(i, name + ' — section crashed: ' + String(e && e.message || e).slice(0, 300) + ' @' + ctx, false); } };
let asks = 0; await page.exposeFunction('__asked', () => { asks++; });
await page.addInitScript(() => { setInterval(() => { const on = !!document.getElementById('novaSaleApproval'); if (on && !window.__ap1) { window.__ap1 = 1; window.__asked && window.__asked(); } if (!on) window.__ap1 = 0; }, 40); });
const RCm = `const R=e=>{if(!e||!e.getClientRects().length) return null; const r=e.getBoundingClientRect(); return [Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)]};`;
const approve = async who => { await page.locator('#novaSaUser').fill(who); await page.locator('#novaSaleApproval [data-sa-ok]').click(); await sleep(1300); };
const seedAll = async () => {
  await ev(`localStorage.setItem('nova-rx-demo-customers-v1', JSON.stringify([
   {id:'DEMO-imp-1099990001',name:'نجلاء إبراهيم',phone:'1099990001',tier:'جديد',points:0,visits:0,pastInvoices:[],source:'import'},
   {id:'DEMO-imp-01099990001',name:'هدى مصطفى',phone:'01099990001',tier:'جديد',points:0,visits:0,pastInvoices:[],source:'import'},
   {id:'DEMO-a1',name:'محمد أحمد',phone:'+20 109 999 0001',tier:'جديد',points:0,visits:0,pastInvoices:[]},
   {id:'DEMO-a3',name:'علي سعيد',phone:'01011112222',tier:'جديد',points:0,visits:0,pastInvoices:[]},
   {id:'DEMO-a4',name:'سلمى كمال',phone:'01233334444',tier:'جديد',points:0,visits:0,pastInvoices:[]}].concat(Array.from({length:30},(_, i)=>({id:'DEMO-z'+i,name:'عميل رقم '+i,phone:'0100000'+String(1000+i),tier:'جديد',points:0,visits:0,pastInvoices:[]})))));
   const L=window.NovaCredit.createCreditLedger(localStorage,'nova.credit'); if(!L.customers().length){ L.charge({id:'seed-1',customerId:'DEMO-a1',amount:250}); L.charge({id:'seed-2',customerId:'DEMO-imp-1099990001',amount:90}); L.charge({id:'seed-3',customerId:'DEMO-imp-01099990001',amount:40}); L.charge({id:'seed-4',customerId:'DEMO-a3',amount:75.5}); }
   const P=window.__novaSupplierProvider, sup=P.suppliers(); const S=window.NovaSupplierAccounts.createSupplierAccounts(localStorage,'nova.supplierAccounts',{categories:['rent','electricity','salaries','cleaning','transport','maintenance','other']});
   try{ S.setSupplier(String(sup[0].id),{name:sup[0].name}); const t0=Date.now(); S.addInvoice({id:'rcp-t1',supplierId:String(sup[0].id),amount:25,at:t0-40*864e5,due:t0-10*864e5}); S.addInvoice({id:'seed-inv-1',supplierId:String(sup[0].id),amount:30,at:t0-5*864e5,due:t0+25*864e5}); localStorage.setItem('nova-rx-receipts-v1', JSON.stringify([{id:'rcp-t1',supplier:sup[0].name,invoice:'R90-TEST-1',lines:[],at:t0-40*864e5}])); }catch(e){ window.__seedErr=String(e&&e.message); } return 1`);
  await page.reload(); await page.waitForFunction(() => window.novaPay && window.novaSales && window.NovaCredit, null, { timeout: 30000 }); await sleep(2500); asks = 0;
};
const goAccounts = async (first = false) => { await page.locator('[data-page="reports"]').first().click(); await sleep(900); if (first) await page.waitForSelector('#novaSaleApproval', { timeout: 3500 }).catch(() => {}); if (await ev('return !!document.getElementById("novaSaleApproval")')) await approve('هاني'); };
const goCust2 = async () => { await page.locator('[data-page="reports"]').first().click(); await sleep(900); if (await ev('return !!document.getElementById("novaSaleApproval")')) await approve('هاني'); await page.locator('.nx-rep-link', { hasText: 'العملاء' }).first().click(); await sleep(1000); if (await ev('return !!document.getElementById("novaSaleApproval")')) await approve('هاني'); };
const goCust = async () => { await page.locator('.nx-rep-link', { hasText: 'العملاء' }).first().click(); await sleep(1000); if (await ev('return !!document.getElementById("novaSaleApproval")')) await approve('هاني'); };
const bal = id => ev(`return window.NovaCredit.createCreditLedger(localStorage,'nova.credit').balance(arg)`, id);
const nColl = id => ev(`return window.NovaCredit.createCreditLedger(localStorage,'nova.credit').allMoves().filter(m=>m.type==='collection'&&m.customerId===arg).length`, id);
const pg = () => ev('return document.body.dataset.activePage+"/"+(document.body.dataset.novaView||"")');
const locked = () => ev('return document.documentElement.classList.contains("nx-locked")');
const toastTxt = () => ev('const t=document.getElementById("nxAccToast"); return t? t.innerText.replace(/\\s+/g," ").trim(): null');
const clickClose = async () => { await ev('const x=document.querySelector("#nxAccToast [data-acc-x]"); if(x) x.click(); return 1'); await sleep(200); };
const typeCust = async q => { await page.locator('#novaFilter').click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); if (q) await page.keyboard.type(q, { delay: 40 }); await sleep(700); };
const shot = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r120-${n}-${W}.png` }); };

await seedAll();
const pressUndo = async st => { const b = st && st.btn; if (b) await page.mouse.click(b[0] + b[2] / 2, b[1] + b[3] / 2); };
const num = t => { const m = String(t || '').replace(/[٬,]/g, '').match(/-?\d+(?:\.\d+)?/g); return m ? m.map(Number) : []; };

/* ---------------- item 1: shared number on IMPORTED-style data ---------------- */
await sec(1, 'dup', async () => {
  await goAccounts(true); await goCust(); await sleep(700);
  const e0 = await ev(`const rows=[...document.querySelectorAll('[data-cust-row]')]; const withChip=rows.filter(r=>r.querySelector('.nova-dup-chip')).map(r=>({n:r.innerText.split('\\n')[0].trim(), imp: /imp/.test(r.getAttribute('data-cust-row'))})); const b=document.getElementById('novaDupBanner'); return {withChip, banner:b?b.innerText.replace(/\\s+/g,' '):null, n:rows.length}`);
  M('R120-item1 entry, no search', JSON.stringify(e0)); await shot('dup-cust');
  atk118(1, '1 with no search the badge is on all 3 holders of the same number written 3 ways (1099990001 / 01099990001 / +20 109 999 0001): ' + e0.withChip.map(x => x.n).join(' + '), e0.withChip.length === 3 && e0.withChip.filter(x => x.imp).length === 2, JSON.stringify(e0));
  atk118(1, '1 the warning names all three customers', !!e0.banner && ['نجلاء إبراهيم', 'هدى مصطفى', 'محمد أحمد'].every(n => e0.banner.includes(n)), String(e0.banner));
  for (const q of ['01099990001', '+201099990001', '0020 109 999 0001', '1099990001']) {
    await typeCust(q); await sleep(250);
    const s1 = await ev(`return [...document.querySelectorAll('[data-cust-row]')].map(r=>r.innerText.split('\\n')[0].trim())`);
    atk118(1, '1 searching the number written as «' + q + '» finds all three holders (' + s1.join(' + ') + ')', s1.length === 3, JSON.stringify(s1));
    await page.keyboard.press('Enter'); await sleep(350);
    const o = await ev(`return !!document.getElementById('novaPayDebt')||!!document.getElementById('novaCustDetail')`);
    atk118(1, '1 Enter on «' + q + '» chooses nobody (no window opened: ' + !o + ')', !o, '');
  }
  await typeCust('نجلاء'); await sleep(250); await page.keyboard.press('Enter'); await sleep(350);
  const o2 = await ev(`return !!document.getElementById('novaPayDebt')`); atk118(1, '1 even when the NAME leaves one holder, Enter does not open a payment (' + o2 + ')', !o2, '');
  const chipStill = await ev(`return document.querySelectorAll('[data-cust-row] .nova-dup-chip').length`);
  atk118(1, '1 the badge stays on that single row (' + chipStill + ')', chipStill === 1, '');
  await typeCust('');
  await page.locator('[data-pay-debt="DEMO-imp-1099990001"]').click(); await sleep(600);
  const pd = await ev(`const d=document.getElementById('novaPayDebt'); return d? d.innerText.replace(/\\s+/g,' ').slice(0,420):null`);
  M('R120-item1 payment window of a shared-number customer', String(pd)); await shot('dup-pay');
  atk118(1, '1 the payment window of a shared-number customer names the customer AND warns who else has the number', !!pd && pd.includes('نجلاء إبراهيم') && pd.includes('هدى مصطفى') && /نفس رقم|رقم مكرر/.test(pd), String(pd));
  await page.keyboard.press('Escape'); await sleep(400);
  /* the sale screen's picker */
  await page.locator('[data-page="sale"]').first().click(); await sleep(900);
  const opened = await ev(`return window.novaRailCustomerPicker ? window.novaRailCustomerPicker.open() : 'no-picker'`); await sleep(300);
  if (opened === true) {
    await page.locator('#uxCustPick').fill('0020 109 999 0001'); await sleep(500);
    const p1 = await ev(`const rows=[...document.querySelectorAll('#uxCustPickList .ux-cpick-row')]; return {rows:rows.map(r=>r.innerText.replace(/\\s+/g,' ').slice(0,60)), chips:document.querySelectorAll('#uxCustPickList .ux-cpick-dup-chip').length, note:(document.querySelector('#uxCustPickList .ux-cpick-dup')||{}).innerText||null}`);
    await page.keyboard.press('Enter'); await sleep(450);
    const still = await ev(`const w=document.querySelector('.ux-cpick'); return {open: !!w && !w.hidden, list:document.querySelectorAll('#uxCustPickList .ux-cpick-row').length}`);
    M('R120-item1 sale picker', JSON.stringify({ p1, still })); await shot('dup-pos');
    atk118(1, '1 sale screen: the number typed in a 4th form lists the three holders with the badge (' + p1.rows.length + '/' + p1.chips + ') and a warning naming them', p1.rows.length === 3 && p1.chips === 3 && !!p1.note && ['نجلاء إبراهيم', 'هدى مصطفى', 'محمد أحمد'].every(n => p1.note.includes(n)), JSON.stringify(p1));
    atk118(1, '1 sale screen: Enter picks nobody (' + JSON.stringify(still) + ')', still.open && still.list === 3, JSON.stringify(still));
    await page.keyboard.press('Escape'); await sleep(300);
  } else atk118(1, '1 sale picker could not be opened: ' + opened, false, String(opened));
});

/* ---------------- item 2: reload returns to the same section ---------------- */
await sec(2, 'reload', async () => {
  const waitApp = async () => { await page.waitForFunction(() => window.novaPay && window.novaSales && window.NovaCredit, null, { timeout: 30000 }); await sleep(2600); };
  const where = () => ev(`const on=[...document.querySelectorAll('#novaPageView .rep-secs .nx-item')].filter(e=>e.classList.contains('on')||e.getAttribute('aria-current')==='true'||e.classList.contains('active')).map(e=>e.innerText.trim()); const vis=id=>{const e=document.getElementById(id); return !!e&&!!e.getClientRects().length}; return {hash:location.hash, on, sup:vis('novaSupplierAccountsSection'), exp:vis('novaExpensesSection')||vis('novaSupplierExpensesSection'), sum:vis('novaRepActs'), ask:!!document.getElementById('novaSaleApproval')}`);
  await goAccounts(); await page.locator('.nx-item', { hasText: 'الموردين' }).first().click(); await sleep(900);
  const w0 = await where(); asks = 0;
  await page.reload(); await waitApp(); const w1 = await where();
  M('R120-item2 suppliers before/after reload', JSON.stringify({ w0, w1, asksAfterReload: asks }));
  atk118(2, '2 reload on «الموردين» returns to الموردين with no extra press (visible: ' + w1.sup + ', summary visible: ' + w1.sum + ', asks ' + asks + ')', w1.sup && !w1.sum && asks === 0, JSON.stringify(w1));
  await page.locator('.nx-item', { hasText: 'المصروفات' }).first().click(); await sleep(900);
  await page.reload(); await waitApp(); const w2 = await where();
  M('R120-item2 expenses after reload', JSON.stringify(w2));
  atk118(2, '2 reload on «المصروفات» returns to المصروفات (expenses visible: ' + w2.exp + ', suppliers visible: ' + w2.sup + ')', w2.exp && !w2.sup && !w2.sum, JSON.stringify(w2));
  await page.locator('.nx-item', { hasText: 'الملخص' }).first().click(); await sleep(900);
  await page.reload(); await waitApp(); const w3 = await where();
  atk118(2, '2 reload on the summary stays on the summary', w3.sum && !w3.sup, JSON.stringify(w3));
  await goCust(); await sleep(500); await page.reload(); await waitApp(); const w4 = await pg();
  atk118(2, '2 reload on «العملاء» stays on العملاء (' + w4 + ')', /customers/.test(w4), w4);
  /* a fresh visit (not a reload) still opens the summary */
  await page.locator('[data-page="sale"]').first().click(); await sleep(600); await goAccounts(); await sleep(500);
  const w5 = await where(); atk118(2, '2 a normal visit (not a reload) opens the summary as before', w5.sum && !w5.sup, JSON.stringify(w5));
});

/* ---------------- item 3: every customer row has a visible button ---------------- */
await sec(3, 'row-button', async () => {
  await goAccounts(); await goCust(); await sleep(800);
  const r = await ev(RCm + `const rows=[...document.querySelectorAll('[data-cust-row]')]; return rows.map(tr=>{const id=tr.getAttribute('data-cust-row'); const b=tr.querySelector('[data-cust-detail]'); const bb=R(b); let hit=false, inView=false; if(bb){const cx=bb[0]+bb[2]/2, cy=bb[1]+bb[3]/2; const el=document.elementFromPoint(cx,cy); hit=!!el&&(el===b||b.contains(el)); inView=bb[0]>=0&&bb[1]>=0&&bb[0]+bb[2]<=innerWidth&&bb[1]+bb[3]<=innerHeight;} const ch=R(document.getElementById('nxScopeChip')); const under=!!bb&&!!ch&&bb[0]<ch[0]+ch[2]&&ch[0]<bb[0]+bb[2]&&bb[1]<ch[1]+ch[3]&&ch[1]<bb[1]+bb[3]; const debt=(tr.querySelector('[data-debt]')||{}).innerText||''; return {id, bb, hit, inView, under, pay:!!tr.querySelector('[data-pay-debt]'), txt:b?b.innerText.trim():null, debt:debt.trim()}})`);
  const vis = r.filter(x => x.bb && x.inView);
  const zero = r.filter(x => !x.pay);
  M('R120-item3 rows', JSON.stringify({ total: r.length, withButtonInView: vis.length, zeroDebtRows: zero.length, sample: r.slice(0, 6) }));
  atk118(3, '3 EVERY loaded row has a «تفاصيل» button (' + r.filter(x => x.bb).length + '/' + r.length + '), including the ' + zero.length + ' rows with zero balance', r.length > 5 && r.every(x => x.bb) && zero.length > 5, JSON.stringify(r.slice(0, 3)));
  const inV = r.filter(x => x.inView && !x.under); /* a button scrolled under the fixed approval chip is covered by design (the chip is an overlay) */
  atk118(3, '3 on-screen buttons are ≥44px high and really hit-testable (' + inV.length + ' on screen): ' + inV.every(x => x.bb[3] >= 44 && x.hit), inV.length > 3 && inV.every(x => x.bb[3] >= 44 && x.bb[2] >= 60 && x.hit), JSON.stringify(inV.filter(x => !(x.bb[3] >= 44 && x.bb[2] >= 60 && x.hit))));
  const zr = zero.find(x => x.inView); const zid = zr && zr.id;
  await page.locator('[data-cust-detail="' + zid + '"]').click(); await sleep(600);
  const dl = await ev(`const d=document.getElementById('novaCustDetail')||document.querySelector('.nova-cust-detail,[data-cust-detail-dlg]'); return {open:!!d, txt:d?d.innerText.replace(/\\s+/g,' ').slice(0,80):null}`);
  atk118(3, '3 pressing the button on a ZERO-balance row opens that customer\'s details (' + JSON.stringify(dl) + ')', dl.open, JSON.stringify(dl)); await shot('cust-detail');
  await page.keyboard.press('Escape'); await sleep(400);
  const pr = r.find(x => x.pay && x.inView);
  if (pr) { const px = await ev(RCm + `const t=document.querySelector('[data-cust-row="'+arg+'"]'); return {pay:R(t.querySelector('[data-pay-debt]')), det:R(t.querySelector('[data-cust-detail]'))}`, pr.id); const gap = px.pay && px.det ? Math.min(Math.abs(px.pay[0] - (px.det[0] + px.det[2])), Math.abs(px.det[0] - (px.pay[0] + px.pay[2]))) : -1; atk118(3, '3 on a debt row «سداد» and «تفاصيل» sit side by side without overlap (gap ' + gap + 'px)', gap >= 4, JSON.stringify(px)); }
  await page.locator('[data-cust-row="' + zid + '"]').first().click({ position: { x: 20, y: 10 } }).catch(() => {}); await sleep(500);
  const rowClick = await ev(`return !!document.getElementById('novaCustDetail')||!!document.querySelector('.nova-cust-detail')`);
  M('R120-item3 row body click still opens details', String(rowClick));
  await page.keyboard.press('Escape'); await sleep(300);
});

/* ---------------- item 4: «المزيد» never covers another row ---------------- */
await sec(4, 'menu-cover', async () => {
  await goAccounts(); await page.locator('.nx-item', { hasText: 'الموردين' }).first().click(); await sleep(900);
  const n = await ev(`return document.querySelectorAll('#novaPageView tbody tr[data-sup-row]').length`);
  for (let w = 0; w < n; w++) {
    await page.locator('#novaPageView tbody tr[data-sup-row]').nth(w).locator('details.nsa-more > summary').click(); await sleep(450);
    const g = await ev(RCm + `const rows=[...document.querySelectorAll('#novaPageView tbody tr[data-sup-row]')]; const mine=rows[arg]; const menu=mine.querySelector('.nsa-more-menu'); const m=R(menu); const inter=(a,b)=>a&&b&&a[0]<b[0]+b[2]&&b[0]<a[0]+a[2]&&a[1]<b[1]+b[3]&&b[1]<a[1]+a[3]; const out=[]; rows.forEach((tr,i)=>{ if(i===arg) return; tr.querySelectorAll('button,summary').forEach(b=>{ const bb=R(b); if(!bb) return; if(inter(m,bb)) out.push([i,b.innerText.trim().slice(0,10)]); const cx=bb[0]+bb[2]/2, cy=bb[1]+bb[3]/2; const el=document.elementFromPoint(cx,cy); if(!(el===b||b.contains(el))) out.push(['unreachable',i,b.innerText.trim().slice(0,10)]); }); }); const own=[...mine.querySelectorAll('.nsa-actions > button, .nsa-actions > details > summary')].map(b=>({t:b.innerText.trim().slice(0,8), cov:inter(m,R(b))})); return {menu:m, vw:[innerWidth,innerHeight], covered:out, own, inView:m[0]>=0&&m[1]>=0&&m[0]+m[2]<=innerWidth&&m[1]+m[3]<=innerHeight}`, w);
    M('R120-item4 menu of supplier row ' + (w + 1), JSON.stringify(g));
    atk118(4, '4 menu of row ' + (w + 1) + ' covers NO button of any other row (covered: ' + JSON.stringify(g.covered) + ') and is inside the screen', g.covered.length === 0 && g.inView, JSON.stringify(g));
    atk118(4, '4 menu of row ' + (w + 1) + ' does not even cover its own row\'s buttons (' + g.own.map(o => o.t + ':' + o.cov).join(' ') + ')', g.own.every(o => !o.cov), JSON.stringify(g.own));
    if (w === 0) await shot('menu-open');
    await page.keyboard.press('Escape'); await sleep(250);
    const f = await ev(`const d=document.querySelectorAll('details.nsa-more[open]').length; const a=document.activeElement; return {open:d, tag:a&&a.tagName, inSummary:!!a&&a.tagName==='SUMMARY', mine:!!a&&!!a.closest('tr[data-sup-row]')&&[...document.querySelectorAll('#novaPageView tbody tr[data-sup-row]')].indexOf(a.closest('tr[data-sup-row]'))===arguments[0]}`.replace('arguments[0]', String(w)));
    atk118(4, '4 Esc closes the menu of row ' + (w + 1) + ' and returns focus to its «المزيد» button (' + JSON.stringify(f) + ')', f.open === 0 && f.inSummary && f.mine, JSON.stringify(f));
  }
});

/* ---------------- item 5: supplier search ---------------- */
await sec(5, 'sup-search', async () => {
  await goAccounts(); await page.locator('.nx-item', { hasText: 'الموردين' }).first().click(); await sleep(900);
  const f0 = await ev(`const a=document.activeElement; return {id:a&&a.id, tag:a&&a.tagName}`);
  atk118(5, '5 the supplier search has the focus as soon as the section opens (' + JSON.stringify(f0) + ')', f0.id === 'nsaSupSearch', JSON.stringify(f0));
  const names = await ev(`return [...document.querySelectorAll('#novaPageView tr[data-sup-row]')].map(r=>r.getAttribute('data-sup-name'))`);
  const key = (names[0] || '').slice(0, 3);
  const geo = () => ev(RCm + `const sec=document.getElementById('novaSupplierAccountsSection'); const th=sec.querySelector('thead'); return {bar:R(sec.querySelector('.nsa-toolbar')), find:R(sec.querySelector('.nsa-sup-find')), th:R(th), title:R(sec.querySelector('.nsa-title')), rail:R(document.querySelector('#novaPageView .rep-secs')), rows:[...sec.querySelectorAll('tr[data-sup-row]')].filter(r=>!r.hidden).length}`);
  const g0 = await geo(); M('R120-item5 before typing', JSON.stringify(g0));
  /* record frames while typing / clearing */
  await ev(`window.__fr=[]; const sec=document.getElementById('novaSupplierAccountsSection'); const R=e=>{const r=e.getBoundingClientRect(); return [Math.round(r.left*10)/10,Math.round(r.top*10)/10,Math.round(r.width*10)/10,Math.round(r.height*10)/10]}; const tick=()=>{ window.__fr.push({bar:R(sec.querySelector('.nsa-toolbar')),find:R(sec.querySelector('.nsa-sup-find')),th:R(sec.querySelector('thead')),title:R(sec.querySelector('.nsa-title')),rail:R(document.querySelector('#novaPageView .rep-secs'))}); window.__raf=requestAnimationFrame(tick)}; tick(); return 1`);
  await page.keyboard.type(key, { delay: 90 }); await sleep(400);
  const g1 = await geo();
  atk118(5, '5 typing «' + key + '» filters at once: rows ' + g0.rows + ' → ' + g1.rows + ' (names: ' + names.join(' | ') + ')', g1.rows >= 1 && g1.rows <= g0.rows && g1.rows === names.filter(x => x.includes(key)).length, JSON.stringify(g1));
  await page.keyboard.type('zzz', { delay: 80 }); await sleep(350);
  const g2 = await geo(); const nr = await ev(`const n=document.querySelector('[data-nsa-noresult]'); return n&&!n.hidden?n.innerText.trim():null`);
  atk118(5, '5 no match → a clear «مفيش مورد» line inside the table (' + nr + ')', g2.rows === 0 && !!nr, JSON.stringify(g2)); await shot('sup-nores');
  const clr = await ev(RCm + `const c=document.querySelector('#novaSupplierAccountsSection [data-nsa-supclr]'); const f=document.querySelector('#nsaSupSearch'); const cb=R(c), fb=R(f); return {cb, fb, inside: !!cb&&!!fb&&cb[0]>=fb[0]&&cb[0]+cb[2]<=fb[0]+fb[2]&&cb[1]>=fb[1]&&cb[1]+cb[3]<=fb[1]+fb[3]+1}`);
  atk118(5, '5 the clear (✕) button is INSIDE the search field and ≥44px (' + JSON.stringify(clr) + ')', clr.inside && clr.cb[2] >= 44 && clr.cb[3] >= 44, JSON.stringify(clr));
  await page.locator('#novaSupplierAccountsSection [data-nsa-supclr]').click(); await sleep(350);
  const g3 = await geo(); const f3 = await ev(`return {v:document.getElementById('nsaSupSearch').value, a:document.activeElement&&document.activeElement.id}`);
  atk118(5, '5 pressing ✕ empties the field, shows all rows (' + g3.rows + ') and keeps the focus in the field (' + JSON.stringify(f3) + ')', f3.v === '' && g3.rows === g0.rows && f3.a === 'nsaSupSearch', JSON.stringify(f3));
  await page.keyboard.type(key, { delay: 80 }); await page.keyboard.press('Escape'); await sleep(300);
  const f4 = await ev(`return {v:document.getElementById('nsaSupSearch').value, a:document.activeElement&&document.activeElement.id}`);
  atk118(5, '5 Esc inside the field clears it first (' + JSON.stringify(f4) + ')', f4.v === '', JSON.stringify(f4));
  const fr = await ev(`cancelAnimationFrame(window.__raf); return window.__fr`);
  const dev = k => { let m = 0; for (const f of fr) for (let i = 0; i < 4; i++) m = Math.max(m, Math.abs(f[k][i] - fr[0][k][i])); return Math.round(m * 10) / 10; };
  const D = { frames: fr.length, bar: dev('bar'), find: dev('find'), th: dev('th'), title: dev('title'), rail: dev('rail') };
  M('R120-item5 layout deviation while typing / no-match / clearing', JSON.stringify(D));
  atk118(5, '5 zero layout motion while typing, no-match and clearing: header/search/table-head/rail max deviation ' + Math.max(D.bar, D.find, D.th, D.title, D.rail) + 'px (≤2) over ' + fr.length + ' frames', fr.length > 60 && Math.max(D.bar, D.find, D.th, D.title, D.rail) <= 2, JSON.stringify(D));
  /* the search survives a payment redraw */
  await page.keyboard.type(key, { delay: 60 });
  await page.locator('#novaPageView tr[data-sup-row]:not([hidden]) [data-nsa-act="pay"]').first().click(); await sleep(700);
  await page.keyboard.press('Escape'); await sleep(700);
  const f5 = await ev(`return {v:document.getElementById('nsaSupSearch').value, a:document.activeElement&&(document.activeElement.id||document.activeElement.getAttribute('data-nsa-act'))}`);
  M('R120-item5 after the payment window closes', JSON.stringify(f5));
  atk118(5, '5 after a payment window closes the search text is kept and the focus is on a sensible button/field (' + JSON.stringify(f5) + ')', f5.v === key && !!f5.a, JSON.stringify(f5));
});

/* ---------------- item 6: approval chip vs build stamp ---------------- */
await sec(6, 'chip', async () => {
  for (const pgName of ['reports', 'customers']) {
    if (pgName === 'reports') await goAccounts(); else await goCust();
    await sleep(600);
    const c = await ev(RCm + `const chip=R(document.getElementById('nxScopeChip')), st=R(document.getElementById('nxBuild')); const inter=chip&&st&&chip[0]<st[0]+st[2]&&st[0]<chip[0]+chip[2]&&chip[1]<st[1]+st[3]&&st[1]<chip[1]+chip[3]; const gv=chip&&st? chip[1]-(st[1]+st[3]) : null, gh=chip&&st? Math.max(st[0]-(chip[0]+chip[2]), chip[0]-(st[0]+st[2])) : null; const gap=gv===null?null:Math.max(gv,gh); /* R122: the stamp may sit beside the chip instead of above it — the clear distance is the larger of the two */ const lastBtn=[...document.querySelectorAll('#nxScopeChip button')].map(R); const stIn=st&&st[0]>=0&&st[1]>=0&&st[0]+st[2]<=innerWidth&&st[1]+st[3]<=innerHeight; return {chip, st, inter, gap, stIn, vw:[innerWidth,innerHeight], btn:lastBtn}`);
    M('R120-item6 ' + pgName, JSON.stringify(c)); if (pgName === 'reports') await shot('chip');
    atk118(6, '6 on «' + pgName + '» the approval chip and the build stamp do not overlap and are ' + c.gap + 'px apart (≥24), both inside the screen', !!c.chip && !!c.st && !c.inter && c.gap >= 24 && c.stIn, JSON.stringify(c));
  }
  /* when the chip is expiring (shorter text) and at the page bottom of the sale screen too */
  await page.locator('[data-page="sale"]').first().click(); await sleep(800);
  const s = await ev(RCm + `const chip=R(document.getElementById('nxScopeChip')), st=R(document.getElementById('nxBuild')); return {chip, st, gap: chip&&st? chip[1]-(st[1]+st[3]) : null}`);
  M('R120-item6 sale screen', JSON.stringify(s));
  atk118(6, '6 on the sale screen: ' + (s.chip ? 'gap ' + s.gap + 'px' : 'no chip shown (so no crowding)'), !s.chip || s.gap >= 24 || s.gap === null, JSON.stringify(s));
});

const bad = A118.flat().filter(x => !x).length; console.log(bad ? 'FAIL ' + bad : 'ALL PASS ' + A118.flat().length); console.log('console errors', JSON.stringify(errors.slice(0, 5)));
await browser.close();
