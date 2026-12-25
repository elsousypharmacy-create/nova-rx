// OWNER-R121 (built on the R120 harness) // OWNER-R119 (accounts cashier, 1 of 4 — second pass after Nova's 7.8): real mouse + real keyboard at FB_W x FB_H (1366 and 1920). Seven items, every assert prints what it measured.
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
const shotN = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r121-${n}-${W}.png` }); };
const sleep = ms => page.waitForTimeout(ms);
const ev = (body, arg) => page.evaluate(new Function('arg', body), arg);
/* ===== R118 accounts cashier — real mouse + keyboard at FB_W×FB_H ===== */
const A118 = Array.from({ length: 11 }, () => []); const atk118 = (i, n, c, d = '') => { A118[i - 1].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[item ${i}] ` + n + (c || !d ? '' : '  ' + String(d).slice(0, 700))); };
const sec = async (i, name, fn) => { try { await fn(); } catch (e) { let ctx = ''; try { ctx = await ev('return document.body.dataset.activePage+"/"+(document.body.dataset.novaView||"")+" dlg="+[...document.querySelectorAll("dialog[open],[role=dialog]")].map(d=>d.id||d.className).join(",")'); if (SHOTS) await page.screenshot({ path: `${SHOTS}/r121-crash-${i}-${W}.png` }); } catch (e2) {} atk118(i, name + ' — section crashed: ' + String(e && e.message || e).slice(0, 300) + ' @' + ctx, false); } };
let asks = 0; await page.exposeFunction('__asked', () => { asks++; });
await page.addInitScript(() => { setInterval(() => { const on = !!document.getElementById('novaSaleApproval'); if (on && !window.__ap1) { window.__ap1 = 1; window.__asked && window.__asked(); } if (!on) window.__ap1 = 0; }, 40); });
const RCm = `const R=e=>{if(!e||!e.getClientRects().length) return null; const r=e.getBoundingClientRect(); return [Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)]};`;
const approve = async who => { await page.locator('#novaSaUser').fill(who); await page.locator('#novaSaleApproval [data-sa-ok]').click(); await sleep(1300); };
const seedAll = async () => {
  await ev(`localStorage.setItem('nova-rx-demo-customers-v1', JSON.stringify([
   {id:'DEMO-imp-1099990001',name:'نجلاء إبراهيم',phone:'1099990001',tier:'جديد',points:0,visits:0,pastInvoices:[],source:'import'},
   {id:'DEMO-imp-01099990001',name:'هدى مصطفى',phone:'01099990001',tier:'جديد',points:0,visits:0,pastInvoices:[],source:'import'},
   {id:'DEMO-a1',name:'محمد أحمد',phone:'+20 109 999 0001',tier:'جديد',points:0,visits:0,pastInvoices:[]},
   {id:'DEMO-imp-1155550002',name:'ماجد فتحي',phone:'1155550002',tier:'جديد',points:0,visits:0,pastInvoices:[],source:'import'},
   {id:'DEMO-imp-01155550002',name:'ماجد فتحي الثاني',phone:'01155550002',tier:'جديد',points:0,visits:0,pastInvoices:[],source:'import'},
   {id:'DEMO-imp-1177770004',name:'رنا خالد',phone:'1177770004',tier:'جديد',points:0,visits:0,pastInvoices:[],source:'import'},
   {id:'DEMO-imp-01177770004',name:'رنا خالد المكررة',phone:'01177770004',tier:'جديد',points:0,visits:0,pastInvoices:[],source:'import'},
   {id:'DEMO-a3',name:'علي سعيد',phone:'01011112222',tier:'جديد',points:0,visits:0,pastInvoices:[]},
   {id:'DEMO-a4',name:'سلمى كمال',phone:'01233334444',tier:'جديد',points:0,visits:0,pastInvoices:[]}].concat(Array.from({length:30},(_, i)=>({id:'DEMO-z'+i,name:'عميل رقم '+i,phone:'0100000'+String(1000+i),tier:'جديد',points:0,visits:0,pastInvoices:[]})))));
   const L=window.NovaCredit.createCreditLedger(localStorage,'nova.credit'); if(!L.customers().length){ L.charge({id:'seed-1',customerId:'DEMO-a1',amount:250}); L.charge({id:'seed-2',customerId:'DEMO-imp-1099990001',amount:90}); L.charge({id:'seed-3',customerId:'DEMO-imp-01099990001',amount:40}); L.charge({id:'seed-4',customerId:'DEMO-a3',amount:75.5}); L.charge({id:'seed-5',customerId:'DEMO-imp-1177770004',amount:20}); L.collect({id:'co-seed-5',customerId:'DEMO-imp-1177770004',amount:20}); for(let k=0;k<12;k++){ try{ window.__novaSupplierProvider.addSupplier({name:'شركة الندى '+(k+1)}); }catch(e){} } }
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
const shot = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r121-${n}-${W}.png` }); };

await seedAll();
const pressUndo = async st => { const b = st && st.btn; if (b) await page.mouse.click(b[0] + b[2] / 2, b[1] + b[3] / 2); };
const num = t => { const m = String(t || '').replace(/[٬,]/g, '').match(/-?\d+(?:\.\d+)?/g); return m ? m.map(Number) : []; };


const geoOf = (sel) => ev(RCm + `const e=document.querySelector(arg); return R(e)`, sel);
const lastRowCheck = async (kind) => {
  const r = await ev(RCm + `const chip=R(document.getElementById('nxScopeChip')), st=R(document.getElementById('nxBuild')), tz=R(document.getElementById('nxAccToast')); const inter=(a,b)=>!!a&&!!b&&a[0]<b[0]+b[2]&&b[0]<a[0]+a[2]&&a[1]<b[1]+b[3]&&b[1]<a[1]+a[3]; const rows=arg==='cust'?[...document.querySelectorAll('[data-cust-row]')]:[...document.querySelectorAll('tr[data-sup-row]')].filter(r=>!r.hidden); const last=rows[rows.length-1]; const btns=[...last.querySelectorAll(arg==='cust'?'[data-cust-detail],[data-pay-debt]':'.nsa-actions > button, .nsa-actions > details > summary')].map(b=>{const bb=R(b); const pts=[[bb[0]+8,bb[1]+8],[bb[0]+bb[2]-8,bb[1]+8],[bb[0]+8,bb[1]+bb[3]-8],[bb[0]+bb[2]-8,bb[1]+bb[3]-8],[bb[0]+bb[2]/2,bb[1]+bb[3]/2]]; const hit=pts.every(p=>{const el=document.elementFromPoint(p[0],p[1]); return el&&(el===b||b.contains(el))}); return {t:b.innerText.trim().slice(0,8), r:bb, inView:bb[1]>=0&&bb[1]+bb[3]<=innerHeight&&bb[0]>=0&&bb[0]+bb[2]<=innerWidth, hit, chip:inter(bb,chip), stamp:inter(bb,st), toast:inter(bb,tz)}}); const pv=document.getElementById('novaPageView'); return {n:rows.length, btns, chip, st, toast:tz, vh:innerHeight, pvOverflow:pv.scrollHeight-pv.clientHeight, pvTop:pv.scrollTop}`, kind);
  return r;
};
const scrollEnd = (innerOnly) => ev(`const sel=document.querySelector('.nova-tbl-scroll'); if(sel) sel.scrollTop=sel.scrollHeight; if(!arg){ const pv=document.getElementById('novaPageView'); pv.scrollTop=pv.scrollHeight; window.scrollTo(0,document.documentElement.scrollHeight);} return 1`, !!innerOnly);

/* ---------------- item 1: the last row is never covered ---------------- */
await sec(1, 'last-row', async () => {
  await goAccounts(true); await goCust(); await sleep(900);
  const pv0 = await ev(`const pv=document.getElementById('novaPageView'); return {over:pv.scrollHeight-pv.clientHeight, ch:pv.clientHeight}`);
  const panel = await ev(RCm + `return {p:R(document.querySelector('.nx-fill')), vh:innerHeight}`);
  M('R121-item1 customers panel vs screen', JSON.stringify({ pv0, panel }));
  atk118(1, '1 customers: the list panel ends inside the screen (' + (panel.p[1] + panel.p[3]) + ' ≤ ' + panel.vh + '; page overflow ' + pv0.over + 'px is the 14px page margin that every page has)', panel.p[1] + panel.p[3] <= panel.vh && pv0.over <= 14, JSON.stringify({ pv0, panel }));
  await scrollEnd(true); await sleep(400);
  const c1 = await lastRowCheck('cust'); M('R121-item1 customers last row, no toast', JSON.stringify(c1)); await shot('last-cust');
  atk118(1, '1 customers: the last row (' + c1.n + ') buttons are fully inside the screen, fully hit-testable and clear of the approval chip and the build stamp', c1.btns.length >= 1 && c1.btns.every(b => b.inView && b.hit && !b.chip && !b.stamp), JSON.stringify(c1));
  /* a toast: pay a debt row, then scroll to the end again */
  await page.locator('[data-pay-debt="DEMO-a3"]').click(); await sleep(500); await page.locator('#novaPayDebt [data-pd-ok], #novaPayDebt .btn-primary').last().click().catch(() => {}); await sleep(900);
  let tz = await toastTxt();
  if (!tz) { await page.keyboard.press('Enter'); await sleep(900); tz = await toastTxt(); }
  await scrollEnd(true); await sleep(400);
  const c2 = await lastRowCheck('cust'); M('R121-item1 customers last row WITH the undo toast', JSON.stringify({ tz, c2 })); await shot('last-cust-toast');
  atk118(1, '1 customers: the undo toast is up («' + String(tz).slice(0, 40) + '») and covers no button of the last row', !!tz && !!c2.toast && c2.btns.every(b => b.inView && b.hit && !b.toast && !b.chip && !b.stamp), JSON.stringify(c2));
  await clickClose();
  /* suppliers */
  await goAccounts(); await page.locator('.nx-item', { hasText: 'الموردين' }).first().click(); await sleep(900);
  await scrollEnd(); await sleep(400);
  const s1 = await lastRowCheck('sup'); M('R121-item1 suppliers last row, no toast', JSON.stringify(s1)); await shot('last-sup');
  atk118(1, '1 suppliers: the last of ' + s1.n + ' rows has all its buttons fully inside, hit-testable and clear of the chip / stamp', s1.n >= 12 && s1.btns.length >= 3 && s1.btns.every(b => b.inView && b.hit && !b.chip && !b.stamp), JSON.stringify(s1));
  await page.locator('tr[data-sup-row] [data-nsa-act="pay"]:not([disabled])').first().click(); await sleep(600);
  await page.locator('.nsa-dialog [type=submit], .nsa-dialog .btn-primary').last().click().catch(() => {}); await sleep(900);
  const ts = await toastTxt(); await scrollEnd(); await sleep(400);
  const s2 = await lastRowCheck('sup'); M('R121-item1 suppliers last row WITH toast', JSON.stringify({ ts, s2 }));
  atk118(1, '1 suppliers: with the undo toast up («' + String(ts).slice(0, 40) + '») no button of the last row is covered', !!ts && !!s2.toast && s2.btns.every(b => b.inView && b.hit && !b.toast && !b.chip && !b.stamp), JSON.stringify(s2));
  await clickClose();
});

/* ---------------- items 2 + 3: details dialog focus, Esc, shared-number warning ---------------- */
await sec(2, 'focus', async () => {
  await goAccounts(); await goCust(); await sleep(800);
  await ev(`window.__wa=0; window.__open=0; const w=document.getElementById('novaWaBtn'); if(w) w.addEventListener('click',()=>{window.__wa++},true); const o=window.open; window.open=function(){window.__open++; return null}; return 1`);
  await page.locator('[data-cust-detail="DEMO-imp-1099990001"]').click(); await sleep(500);
  const f = await ev(`const a=document.activeElement; return {lbl:a&&a.getAttribute('aria-label'), x:a&&a.hasAttribute('data-dlg-close'), wa:a&&a.hasAttribute('data-cd-wa'), txt:a&&a.innerText}`);
  M('R121-item2 first focus', JSON.stringify(f));
  atk118(2, '2 the dialog opens with the focus on «إغلاق» (' + JSON.stringify(f) + '), not on «واتساب»', f.x && f.lbl === 'إغلاق' && !f.wa, JSON.stringify(f));
  await page.keyboard.press('Enter'); await sleep(500);
  const e1 = await ev(`return {dlg:!!document.getElementById('novaCustDetail'), wa:window.__wa, open:window.__open, waPanel:location.hash==='#wa'||document.documentElement.classList.contains('app-whatsapp')}`);
  atk118(2, '2 Enter right after opening only closes the window — WhatsApp clicks ' + e1.wa + ', window.open calls ' + e1.open + ', dialog still open: ' + e1.dlg, !e1.dlg && e1.wa === 0 && e1.open === 0 && !e1.waPanel, JSON.stringify(e1));
  const f2 = await ev(`const a=document.activeElement; return {det:a&&a.getAttribute('data-cust-detail')}`);
  atk118(2, '2 after Enter-close the focus is back on that row\'s «تفاصيل» button (' + JSON.stringify(f2) + ')', f2.det === 'DEMO-imp-1099990001', JSON.stringify(f2));
  await page.locator('[data-cust-detail="DEMO-a3"]').click(); await sleep(450); await page.keyboard.press('Escape'); await sleep(400);
  const f3 = await ev(`const a=document.activeElement; return {dlg:!!document.getElementById('novaCustDetail'), det:a&&a.getAttribute('data-cust-detail')}`);
  atk118(2, '2 Esc closes the window and returns the focus to the row\'s «تفاصيل» button (' + JSON.stringify(f3) + ')', !f3.dlg && f3.det === 'DEMO-a3', JSON.stringify(f3));
  /* opened by clicking the row itself */
  await page.locator('[data-cust-row="DEMO-a3"] td').first().click({ position: { x: 10, y: 10 } }); await sleep(450);
  const f4 = await ev(`return !!document.getElementById('novaCustDetail')`); await page.keyboard.press('Escape'); await sleep(350);
  const f5 = await ev(`const a=document.activeElement; return {det:a&&a.getAttribute('data-cust-detail'), row:a&&a.getAttribute('data-cust-row')}`);
  atk118(2, '2 opened from the row body: Esc returns the focus to the row/its button (' + JSON.stringify(f5) + ') [opened: ' + f4 + ']', f4 && (f5.det === 'DEMO-a3' || f5.row === 'DEMO-a3'), JSON.stringify(f5));
  const wa2 = await ev(`return {wa:window.__wa, open:window.__open}`);
  atk118(2, '2 through all of that WhatsApp was never started (' + JSON.stringify(wa2) + ')', wa2.wa === 0 && wa2.open === 0, JSON.stringify(wa2));
});

await sec(3, 'dup-detail', async () => {
  await goAccounts(); await goCust(); await sleep(800);
  await ev(`window.__fr=[]; const tick=()=>{ const d=document.getElementById('novaCustDetail'); if(d){ window.__fr.push([...d.querySelectorAll('button')].map(b=>{const r=b.getBoundingClientRect(); return [Math.round(r.left*10)/10,Math.round(r.top*10)/10,Math.round(r.width*10)/10,Math.round(r.height*10)/10]})) } window.__raf=requestAnimationFrame(tick)}; tick(); return 1`);
  await page.locator('[data-cust-detail="DEMO-imp-1099990001"]').click(); await sleep(900);
  const d1 = await ev(`const d=document.getElementById('novaCdDup'); return {txt:d?d.innerText.replace(/\\s+/g,' '):null, chip:!!(d&&d.querySelector('.nova-dup-chip'))}`); await shot('detail-dup');
  atk118(3, '3 the details of a shared-number customer show the warning and name the OTHER holders (' + d1.txt + ')', !!d1.txt && d1.chip && d1.txt.includes('هدى مصطفى') && d1.txt.includes('محمد أحمد') && !d1.txt.includes('نجلاء'), JSON.stringify(d1));
  const fr = await ev(`cancelAnimationFrame(window.__raf); return window.__fr`);
  let dev = 0; const nb = fr[1] ? fr[1].length : 0; /* frame 0 is sampled before the same-frame enhancement (credit-limit section) and is never painted */ for (const f of fr.slice(1)) { if (f.length !== nb) { dev = 999; break; } for (let i = 0; i < nb; i++) for (let k = 0; k < 4; k++) dev = Math.max(dev, Math.abs(f[i][k] - fr[1][i][k])); }
  M('R121-item3 dialog buttons while opening', JSON.stringify({ frames: fr.length, buttons: nb, maxDeviation: dev }));
  atk118(3, '3 the dialog\'s buttons do not move after it opens (' + fr.length + ' frames, ' + nb + ' buttons, max deviation ' + dev + 'px ≤2)', fr.length > 20 && nb >= 5 && dev <= 2, JSON.stringify({ fr: fr.length, dev }));
  await page.keyboard.press('Escape'); await sleep(300);
  await page.locator('[data-cust-detail="DEMO-a3"]').click(); await sleep(500);
  const d2 = await ev(`return !!document.getElementById('novaCdDup')`); atk118(3, '3 a customer with a unique number has no warning (' + d2 + ')', !d2, '');
  await page.keyboard.press('Escape'); await sleep(300);
});

/* ---------------- item 4: removing a duplicate ---------------- */
await sec(4, 'delete-dup', async () => {
  await goAccounts(); await goCust(); await sleep(800);
  const chipsBefore = await ev(`return [...document.querySelectorAll('[data-cust-row] .nova-dup-chip')].length`);
  const banBefore = await ev(`const b=document.getElementById('novaDupBanner'); return b?b.innerText.replace(/\\s+/g,' '):null`);
  /* blocked: with a balance */
  await page.locator('[data-cust-detail="DEMO-imp-1099990001"]').click(); await sleep(450);
  const b1 = await ev(`return {btn:!!document.querySelector('[data-cd-deldup]'), why:(document.getElementById('novaCdNoDel')||{}).innerText||null}`);
  atk118(4, '4 a duplicate WITH a balance has no delete action and says why («' + b1.why + '»)', !b1.btn && !!b1.why && /رصيد/.test(b1.why), JSON.stringify(b1)); await page.keyboard.press('Escape'); await sleep(300);
  /* blocked: zero balance but it has ledger moves */
  await page.locator('[data-cust-detail="DEMO-imp-1177770004"]').click(); await sleep(450);
  const b2 = await ev(`return {btn:!!document.querySelector('[data-cd-deldup]'), why:(document.getElementById('novaCdNoDel')||{}).innerText||null}`);
  atk118(4, '4 a duplicate with zero balance but MOVEMENTS is blocked too («' + b2.why + '»)', !b2.btn && !!b2.why && /حركة/.test(b2.why), JSON.stringify(b2)); await page.keyboard.press('Escape'); await sleep(300);
  /* allowed: the clean pair */
  await page.locator('[data-cust-detail="DEMO-imp-01155550002"]').click(); await sleep(450);
  const a1 = await ev(`const b=document.querySelector('[data-cd-deldup]'); return {btn:!!b, txt:b&&b.innerText.trim(), h:b&&Math.round(b.getBoundingClientRect().height)}`);
  atk118(4, '4 a clean duplicate (zero balance, no movements) shows «حذف المكرر» (' + JSON.stringify(a1) + ')', a1.btn && a1.h >= 44, JSON.stringify(a1));
  await page.locator('[data-cd-deldup]').click(); await sleep(450);
  const c1 = await ev(`const d=document.getElementById('novaDelDup'); const a=document.activeElement; return {txt:d?d.innerText.replace(/\\s+/g,' '):null, focus:a&&a.hasAttribute('data-dd-no')}`); await shot('del-confirm');
  atk118(4, '4 the confirmation names BOTH customers and the number (' + c1.txt + ') and opens on «إلغاء»', !!c1.txt && c1.txt.includes('ماجد فتحي الثاني') && c1.txt.includes('ماجد فتحي') && c1.txt.includes('01155550002') && c1.focus, JSON.stringify(c1));
  await page.keyboard.press('Escape'); await sleep(350);
  const still = await ev(`return !!document.querySelector('[data-cust-row="DEMO-imp-01155550002"]')`);
  atk118(4, '4 Esc on the confirmation deletes nothing (customer still listed: ' + still + ')', still, '');
  await page.keyboard.press('Escape'); await sleep(300);
  await page.locator('[data-cust-detail="DEMO-imp-01155550002"]').click(); await sleep(450); await page.locator('[data-cd-deldup]').click(); await sleep(400);
  await page.locator('#novaDelDup [data-dd-yes]').click(); await sleep(900);
  const gone = await ev(`const rows=[...document.querySelectorAll('[data-cust-row]')].map(r=>r.getAttribute('data-cust-row')); const b=document.getElementById('novaDupBanner'); return {removed:!rows.includes('DEMO-imp-01155550002'), partner:rows.includes('DEMO-imp-1155550002'), partnerChip:!!(document.querySelector('[data-cust-row="DEMO-imp-1155550002"] .nova-dup-chip')), banner:b?b.innerText.replace(/\\s+/g,' '):null, chips:document.querySelectorAll('[data-cust-row] .nova-dup-chip').length, stored:JSON.parse(localStorage.getItem('nova-rx-demo-customers-v1')||'[]').some(c=>c.id==='DEMO-imp-01155550002'), toast:(document.getElementById('nxAccToast')||{}).innerText||null, focus:document.activeElement&&document.activeElement.id}`);
  M('R121-item4 after deleting', JSON.stringify({ chipsBefore, banBefore, gone })); await shot('after-del');
  atk118(4, '4 after «حذف المكرر»: the duplicate is gone from the list and storage, its partner stays WITHOUT the badge, the warning no longer mentions that number (chips ' + chipsBefore + ' → ' + gone.chips + ')', gone.removed && gone.partner && !gone.partnerChip && !gone.stored && gone.chips === chipsBefore - 2 && !!gone.banner && !gone.banner.includes('1155550002') && !gone.banner.includes('ماجد'), JSON.stringify(gone));
  atk118(4, '4 an undo toast names what was removed («' + gone.toast + '») and the search field has the focus (' + gone.focus + ')', !!gone.toast && gone.toast.includes('ماجد فتحي الثاني') && /تراجع/.test(gone.toast) && gone.focus === 'novaFilter', JSON.stringify(gone));
  const ub = await ev(`const b=document.querySelector('#nxAccToast [data-acc-undo]'); if(!b) return null; const r=b.getBoundingClientRect(); return [r.left,r.top,r.width,r.height]`);
  await page.mouse.click(ub[0] + ub[2] / 2, ub[1] + ub[3] / 2); await sleep(900);
  const back = await ev(`const rows=[...document.querySelectorAll('[data-cust-row]')].map(r=>r.getAttribute('data-cust-row')); return {back:rows.includes('DEMO-imp-01155550002'), chips:document.querySelectorAll('[data-cust-row] .nova-dup-chip').length, stored:JSON.parse(localStorage.getItem('nova-rx-demo-customers-v1')||'[]').some(c=>c.id==='DEMO-imp-01155550002'), toast:(document.getElementById('nxAccToast')||{}).innerText||null}`);
  atk118(4, '4 pressing «تراجع» on the toast brings the customer back (list + storage) and the badge returns (chips ' + back.chips + ')', back.back && back.stored && back.chips === chipsBefore, JSON.stringify(back));
  /* delete again, close the toast, undo with Ctrl+Z */
  await page.locator('[data-cust-detail="DEMO-imp-01155550002"]').click(); await sleep(450); await page.locator('[data-cd-deldup]').click(); await sleep(400); await page.locator('#novaDelDup [data-dd-yes]').click(); await sleep(700);
  await clickClose(); await page.locator('#novaFilter').focus().catch(() => {}); await page.keyboard.press('Control+z'); await sleep(900);
  const back2 = await ev(`return {back:[...document.querySelectorAll('[data-cust-row]')].some(r=>r.getAttribute('data-cust-row')==='DEMO-imp-01155550002')}`);
  atk118(4, '4 Ctrl+Z after the toast is gone brings it back (' + back2.back + ')', back2.back, JSON.stringify(back2));
  /* logged */
  const lg = await ev(`let hit=0; for(let i=0;i<localStorage.length;i++){const v=localStorage.getItem(localStorage.key(i))||''; if(v.indexOf('custdel')>=0) hit++} return hit`);
  atk118(4, '4 the removal and its undo are written to the activity log (' + lg + ' store(s) carry them)', lg >= 1, '');
  /* persists across a reload */
  await page.locator('[data-cust-detail="DEMO-imp-01155550002"]').click(); await sleep(450); await page.locator('[data-cd-deldup]').click(); await sleep(400); await page.locator('#novaDelDup [data-dd-yes]').click(); await sleep(700);
  await page.reload(); await page.waitForFunction(() => window.novaPay && window.novaSales && window.NovaCredit, null, { timeout: 30000 }); await sleep(2600);
  const rl = await ev(`return {inData:(window.NOVA_DEMO.customers||[]).some(c=>c.id==='DEMO-imp-01155550002'), partner:(window.NOVA_DEMO.customers||[]).some(c=>c.id==='DEMO-imp-1155550002')}`);
  atk118(4, '4 after a reload the removed duplicate stays removed and its partner is kept (' + JSON.stringify(rl) + ')', !rl.inData && rl.partner, JSON.stringify(rl));
});

/* ---------------- item 5: supplier counter while searching ---------------- */
await sec(5, 'sup-counter', async () => {
  await goAccounts(); await page.locator('.nx-item', { hasText: 'الموردين' }).first().click(); await sleep(900);
  const cnt = () => ev(`const c=document.querySelector('#novaSupplierAccountsSection [data-nsa-count]'); const sm=document.querySelector('#novaSupplierAccountsSection .nsa-summary'); return {c:c.innerText.trim(), sum:sm.innerText.replace(/\\s+/g,' ').trim()}`);
  const n0 = await cnt(); const total = await ev(`return document.querySelectorAll('tr[data-sup-row]').length`);
  atk118(5, '5 without a search the counter is the plain total (' + n0.sum + ')', n0.c === String(total), JSON.stringify(n0));
  await ev(`window.__fr=[]; const R=e=>{const r=e.getBoundingClientRect(); return [Math.round(r.left*10)/10,Math.round(r.top*10)/10,Math.round(r.width*10)/10,Math.round(r.height*10)/10]}; const tick=()=>{ const s=document.getElementById('novaSupplierAccountsSection'); window.__fr.push({bar:R(s.querySelector('.nsa-toolbar')),sum:R(s.querySelector('.nsa-summary')),find:R(s.querySelector('.nsa-sup-find')),add:R(s.querySelector('[data-nsa-act=addsup]')),th:R(s.querySelector('thead'))}); window.__raf=requestAnimationFrame(tick)}; tick(); return 1`);
  await page.locator('#nsaSupSearch').click(); await page.keyboard.type('أوم', { delay: 90 }); await sleep(450);
  const n1 = await cnt(); const shown = await ev(`return [...document.querySelectorAll('tr[data-sup-row]')].filter(r=>!r.hidden).length`);
  M('R121-item5 counter', JSON.stringify({ n0, n1, shown, total })); await shot('sup-counter');
  atk118(5, '5 with a search on, the counter says shown-of-all («' + n1.c + '»; shown ' + shown + ' of ' + total + ')', n1.c === shown + ' من ' + total, JSON.stringify(n1));
  await page.keyboard.type('zzz', { delay: 70 }); await sleep(350); const n2 = await cnt();
  atk118(5, '5 with no match it says «0 من ' + total + '» (' + n2.c + ')', n2.c === '0 من ' + total, JSON.stringify(n2));
  await page.locator('#novaSupplierAccountsSection [data-nsa-supclr]').click(); await sleep(350); const n3 = await cnt();
  atk118(5, '5 after clearing the search the counter is the plain total again (' + n3.c + ')', n3.c === String(total), JSON.stringify(n3));
  const fr = await ev(`cancelAnimationFrame(window.__raf); return window.__fr`);
  const dev = k => { let m = 0; for (const f of fr) for (let i = 0; i < 4; i++) m = Math.max(m, Math.abs(f[k][i] - fr[0][k][i])); return Math.round(m * 10) / 10; };
  const D = { frames: fr.length, bar: dev('bar'), sum: dev('sum'), find: dev('find'), add: dev('add'), th: dev('th') };
  M('R121-item5 toolbar deviation while typing/clearing', JSON.stringify(D));
  atk118(5, '5 zero layout motion in the bar while the counter changes (summary/search/add button/table head max ' + Math.max(D.sum, D.find, D.add, D.th, D.bar) + 'px ≤2 over ' + fr.length + ' frames)', fr.length > 60 && Math.max(D.sum, D.find, D.add, D.th, D.bar) <= 2, JSON.stringify(D));
});

const bad = A118.flat().filter(x => !x).length; console.log(bad ? 'FAIL ' + bad : 'ALL PASS ' + A118.flat().length); console.log('console errors', JSON.stringify(errors.slice(0, 5)));
await browser.close();
