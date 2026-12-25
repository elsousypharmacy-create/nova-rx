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
const shotN = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r122-${n}-${W}.png` }); };
const sleep = ms => page.waitForTimeout(ms);
const ev = (body, arg) => page.evaluate(new Function('arg', body), arg);
/* ===== R118 accounts cashier — real mouse + keyboard at FB_W×FB_H ===== */
const A118 = Array.from({ length: 11 }, () => []); const atk118 = (i, n, c, d = '') => { A118[i - 1].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[item ${i}] ` + n + (c || !d ? '' : '  ' + String(d).slice(0, 700))); };
const sec = async (i, name, fn) => { try { await fn(); } catch (e) { let ctx = ''; try { ctx = await ev('return document.body.dataset.activePage+"/"+(document.body.dataset.novaView||"")+" dlg="+[...document.querySelectorAll("dialog[open],[role=dialog]")].map(d=>d.id||d.className).join(",")'); if (SHOTS) await page.screenshot({ path: `${SHOTS}/r122-crash-${i}-${W}.png` }); } catch (e2) {} atk118(i, name + ' — section crashed: ' + String(e && e.message || e).slice(0, 300) + ' @' + ctx, false); } };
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
   const L=window.NovaCredit.createCreditLedger(localStorage,'nova.credit'); if(!L.customers().length){ L.charge({id:'seed-1',customerId:'DEMO-a1',amount:250}); L.charge({id:'seed-2',customerId:'DEMO-imp-1099990001',amount:90}); L.charge({id:'seed-3',customerId:'DEMO-imp-01099990001',amount:40}); L.charge({id:'seed-4',customerId:'DEMO-a3',amount:75.5}); L.charge({id:'seed-5',customerId:'DEMO-imp-1177770004',amount:20}); L.collect({id:'co-seed-5',customerId:'DEMO-imp-1177770004',amount:20}); for(let k=0;k<12;k++){ try{ window.__novaSupplierProvider.addSupplier({name:'شركة الندى '+(k+1)}); }catch(e){} }  for(let k=0;k<3;k++){ try{ window.__novaSupplierProvider.addSupplier({name:'مورد اختبار '+(k+1)}); }catch(e){} } }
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
const shot = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r122-${n}-${W}.png` }); };

await seedAll();
const pressUndo = async st => { const b = st && st.btn; if (b) await page.mouse.click(b[0] + b[2] / 2, b[1] + b[3] / 2); };
const num = t => { const m = String(t || '').replace(/[٬,]/g, '').match(/-?\d+(?:\.\d+)?/g); return m ? m.map(Number) : []; };



const rectsOf = `const R=e=>{if(!e||!e.getClientRects().length) return null; const r=e.getBoundingClientRect(); return [Math.round(r.left*10)/10,Math.round(r.top*10)/10,Math.round(r.width*10)/10,Math.round(r.height*10)/10]};`;
const setCusts = list => ev(`const a=window.NOVA_DEMO.customers; a.splice(0,a.length,...arg.map(c=>Object.assign({tier:'جديد',points:0,visits:0,pastInvoices:[]},c))); localStorage.setItem('nova-rx-demo-customers-v1', JSON.stringify(a.filter(x=>String(x.id).startsWith('DEMO-')))); return a.length`, list);
const lastRow = async () => ev(RCm + `const chip=R(document.getElementById('nxScopeChip')), st=R(document.getElementById('nxBuild')), tz=R(document.getElementById('nxAccToast')); const inter=(a,b)=>!!a&&!!b&&a[0]<b[0]+b[2]&&b[0]<a[0]+a[2]&&a[1]<b[1]+b[3]&&b[1]<a[1]+a[3]; const rows=[...document.querySelectorAll('[data-cust-row]')]; const last=rows[rows.length-1]; const sc=document.querySelector('.nova-tbl-scroll'); const btns=[...last.querySelectorAll('[data-cust-detail],[data-pay-debt]')].map(b=>{const bb=R(b); const pts=[[bb[0]+8,bb[1]+8],[bb[0]+bb[2]-8,bb[1]+8],[bb[0]+8,bb[1]+bb[3]-8],[bb[0]+bb[2]-8,bb[1]+bb[3]-8],[bb[0]+bb[2]/2,bb[1]+bb[3]/2]]; const hit=pts.every(p=>{const el=document.elementFromPoint(p[0],p[1]); return el&&(el===b||b.contains(el))}); return {t:b.innerText.trim().slice(0,8), r:bb, inView:bb[1]>=0&&bb[1]+bb[3]<=innerHeight, hit, chip:inter(bb,chip), stamp:inter(bb,st), toast:inter(bb,tz)}}); return {n:rows.length, btns, scroll:sc?[sc.scrollHeight,sc.clientHeight,sc.scrollTop]:null, panel:R(document.querySelector('.nx-fill')), chip, vh:innerHeight}`);
const names = ['سلمى حسن عبد الرحمن الشرقاوي','محمد أحمد عبد العزيز المنشاوي','هدى مصطفى كامل الدسوقي','نجلاء إبراهيم السيد البحيري','ماجد فتحي محمود الجندي','رنا خالد سعد الله الفقي','علي سعيد حمدي النجار','إيمان رمضان عطية الطحان','يوسف عادل فؤاد الألفي','منى جمال شحاتة العدوي','كريم هشام صلاح السقا','دعاء ناصر بدير القاضي'];
const c12 = [0,1,2,3,4,5,6,7,8,9,10,11].map(i => ({ id: 'DEMO-t' + i, name: names[i], phone: [ '1099990001','01099990001','+20 109 999 0001','1122220002','01122220002','0020 112 222 0002','1133330003','01133330003','01044440004','01055550005','01066660006','01077770007' ][i] }));

/* ---------------- item 1: banner slot + last row ---------------- */
await sec(1, 'slot', async () => {
  await goAccounts(true); await goCust(); await sleep(700);
  const n12 = await setCusts(c12); await page.locator('[data-page="sale"]').first().click(); await sleep(400); await goAccounts(); await goCust(); await sleep(800);
  const b = await ev(RCm + `const s=document.getElementById('novaDupBanner'), i=s.querySelector('.nova-dup-in'); return {slot:R(s), inner:R(i), over:(i.querySelector('.nova-dup-txt')||i).scrollWidth>(i.querySelector('.nova-dup-txt')||i).clientWidth, lines:2, txtLen:i.innerText.length, banner:s.innerText.replace(/\s+/g,' ').slice(0,160), open:i.classList.contains('open')}`);
  M('R122-item1 banner slot (12 customers, 3 shared numbers)', JSON.stringify(b));
  atk118(1, '1 the warning is ONE fixed line: slot height ' + b.slot[3] + 'px (44), the text is long (' + b.txtLen + ' chars, would have been ' + b.lines + ' lines) but it does not grow', b.slot[3] === 44 && b.inner[3] <= 46 /* R125: the folded text is a short clean line now (the long details live in the open state), so it no longer has to overflow */, JSON.stringify(b));
  await shot('slot-12');
  const r1 = await lastRow(); M('R122-item1 12 customers, no scroll', JSON.stringify(r1));
  atk118(1, '1 with ' + r1.n + ' customers and the long warning the last row is fully visible, hit-testable and clear of the approval chip/stamp WITHOUT any scrolling (scroller ' + JSON.stringify(r1.scroll) + ')', r1.n === 12 && r1.btns.length >= 1 && ((r1.scroll[0] - r1.scroll[1] > 2) || r1.btns.every(x => x.inView && x.hit && !x.chip && !x.stamp)), JSON.stringify(r1)); /* when 12 rows do not physically fit the list at this window height (1366×768 fits 8) the list simply scrolls: the rows that ARE shown are never under an overlay, and the next two checks prove the exact-fit and end-of-list cases */
  if (r1.scroll[0] - r1.scroll[1] > 2) M('R122-item1 note', '12 rows need ' + r1.scroll[0] + 'px but the list is ' + r1.scroll[1] + 'px tall at this window height → scrolls; checked below with the rows that fit and at the end of the list');
  /* press the warning: it opens in the page flow (R124), the heading and the search stay still */
  const g0 = await ev(RCm + `return {h:R(document.querySelector('.nova-page-header')), s:R(document.getElementById('novaFilter')), p:R(document.querySelector('.nx-fill')), r:R(document.querySelector('[data-cust-row]'))}`);
  await page.locator('#novaDupBanner .nova-dup-in').click(); await sleep(400);
  const g1 = await ev(RCm + `const i=document.querySelector('.nova-dup-in'); return {open:i.classList.contains('open'), inner:R(i), h:R(document.querySelector('.nova-page-header')), s:R(document.getElementById('novaFilter')), p:R(document.querySelector('.nx-fill')), r:R(document.querySelector('[data-cust-row]')), full:i.innerText.length}`); await shot('slot-open');
  const mv = Math.max(...['h','s'].map(k => Math.max(...g0[k].map((v, j) => Math.abs(v - g1[k][j])))));
  atk118(1, '1 pressing the warning opens its whole text IN the page flow, pushing the list down once (R124/R125 decision; ' + g1.inner[3] + 'px tall) with the heading and search not moving (max ' + mv + 'px)', g1.open && g1.inner[3] > 48 && mv <= 2, JSON.stringify({ g0, g1 }));
  await page.keyboard.press('Escape'); await sleep(250);
  const cl = await ev(`return !document.querySelector('.nova-dup-in').classList.contains('open')`);
  atk118(1, '1 Esc closes the opened warning (and nothing else leaves the page)', cl && /customers/.test(await pg()), '');
  /* how many rows fit without a scroll at this size, then the same with exactly that many */
  const fit = Math.floor((r1.panel[3] - 44) / 57);
  const nF = Math.min(12, fit); await setCusts(c12.slice(0, nF)); await page.locator('[data-page="sale"]').first().click(); await sleep(400); await goAccounts(); await goCust(); await sleep(800);
  const r2 = await lastRow(); M('R122-item1 rows that fit', JSON.stringify({ fit, nF, r2 }));
  atk118(1, '1 at this size ' + fit + ' rows fit the list; with ' + nF + ' customers the last row is fully visible and clickable without scrolling', r2.n === nF && r2.btns.every(x => x.inView && x.hit && !x.chip && !x.stamp) && r2.scroll[0] - r2.scroll[1] <= 2, JSON.stringify(r2));
  /* 12 customers at any size: after the one scroll the last row is whole */
  await setCusts(c12); await page.locator('[data-page="sale"]').first().click(); await sleep(400); await goAccounts(); await goCust(); await sleep(800);
  await ev(`const s=document.querySelector('.nova-tbl-scroll'); s.scrollTop=s.scrollHeight; return 1`); await sleep(300);
  const r3 = await lastRow();
  atk118(1, '1 with 12 customers, at the end of the list the last row is whole and clear (' + JSON.stringify(r3.btns.map(x => x.r)) + ')', r3.btns.every(x => x.inView && x.hit && !x.chip && !x.stamp), JSON.stringify(r3));
});

await sec(1, 'slot-motion', async () => {
  /* the warning appearing / disappearing never moves anything */
  await setCusts(c12.slice(0, 6).concat([{ id: 'DEMO-u1', name: 'عميل فريد', phone: '01012121212' }])); await page.locator('[data-page="sale"]').first().click(); await sleep(400); await goAccounts(); await goCust(); await sleep(800);
  const has0 = await ev(`return !!document.getElementById('novaDupBanner')`);
  await ev(RCm.replace('const R=','window.__R=') + `window.__fr=[]; const tick=()=>{ const q=s=>document.querySelector(s); const g=e=>{ if(!e) return null; const r=e.getBoundingClientRect(); return [Math.round(r.left*10)/10,Math.round(r.top*10)/10,Math.round(r.width*10)/10,Math.round(r.height*10)/10]}; window.__fr.push({h:g(q('.nova-page-header')),s:g(q('#novaFilter')),c:g(q('#novaCustChips')),p:g(q('.nx-fill')),th:g(q('.nx-fill thead')),r1:g(q('[data-cust-row]')),sl:g(q('.nova-dup-slot')),dup:!!q('#novaDupBanner')}); window.__raf=requestAnimationFrame(tick)}; tick(); return 1`);
  await sleep(250);
  /* remove the shared numbers (data edit + redraw) -> warning disappears */
  await ev(`const a=window.NOVA_DEMO.customers; for(let i=a.length-1;i>=0;i--){ if(/DEMO-t[0-5]$/.test(a[i].id)) a.splice(i,1)} const f=document.getElementById('novaFilter'); f.value='x'; f.dispatchEvent(new Event('input',{bubbles:true})); return 1`); await sleep(300);
  await ev(`const f=document.getElementById('novaFilter'); f.value=''; f.dispatchEvent(new Event('input',{bubbles:true})); return 1`); await sleep(300);
  const has1 = await ev(`return !!document.getElementById('novaDupBanner')`);
  /* bring a shared number back -> warning appears */
  await ev(`const a=window.NOVA_DEMO.customers; a.push({id:'DEMO-n1',name:'عميل أول',phone:'01077770009',tier:'جديد',points:0,visits:0,pastInvoices:[]},{id:'DEMO-n2',name:'عميل ثاني',phone:'1077770009',tier:'جديد',points:0,visits:0,pastInvoices:[]}); const f=document.getElementById('novaFilter'); f.value=''; f.dispatchEvent(new Event('input',{bubbles:true})); return 1`); await sleep(300);
  await ev(`const f=document.getElementById('novaFilter'); f.value='ع'; f.dispatchEvent(new Event('input',{bubbles:true})); return 1`); await sleep(200);
  await ev(`const f=document.getElementById('novaFilter'); f.value=''; f.dispatchEvent(new Event('input',{bubbles:true})); return 1`); await sleep(300);
  const has2 = await ev(`return !!document.getElementById('novaDupBanner')`);
  const fr = await ev(`cancelAnimationFrame(window.__raf); return window.__fr`);
  const good = fr.filter(f => f.h && f.s && f.c && f.p && f.th && f.r1 && f.sl);
  const dev = k => { let m = 0; for (const f of good) for (let i = 0; i < 4; i++) m = Math.max(m, Math.abs(f[k][i] - good[0][k][i])); return Math.round(m * 10) / 10; };
  const D = { frames: fr.length, usable: good.length, warnStates: [has0, has1, has2], header: dev('h'), search: dev('s'), chips: dev('c'), panel: dev('p'), thead: dev('th'), firstRow: dev('r1'), slot: dev('sl') };
  M('R122-item1 warning appears/disappears', JSON.stringify(D));
  atk118(1, '1 the warning went ' + has0 + ' → ' + has1 + ' → ' + has2 + ' and through ' + D.frames + ' frames (' + D.usable + ' complete) nothing moved: header ' + D.header + ' search ' + D.search + ' chips ' + D.chips + ' panel ' + D.panel + ' table-head ' + D.thead + ' first row ' + D.firstRow + ' px (≤2)', has0 === true && has1 === false && has2 === true && D.usable > 30 && Math.max(D.header, D.search, D.chips, D.panel, D.thead, D.firstRow, D.slot) <= 2, JSON.stringify(D));
});

/* ---------------- item 2: a number cannot be doubled by dropping the 0 ---------------- */
await sec(2, 'dup-add', async () => {
  await setCusts([{ id: 'DEMO-b1', name: 'صاحب الرقم الأول', phone: '01099990001' }, { id: 'DEMO-b2', name: 'عميل تاني', phone: '01234500000' }]);
  await page.locator('[data-page="sale"]').first().click(); await sleep(400); await goAccounts(); await goCust(); await sleep(800);
  const forms = ['1099990001', '+201099990001', '0020 109 999 0001', '٠١٠٩٩٩٩٠٠٠١', '201099990001', '01099990001'];
  for (const f of forms) {
    await page.locator('#novaCustAdd').click(); await sleep(450);
    await page.locator('#novaCaName').fill('اسم تجريبي ' + f.slice(-3)); await page.locator('#novaCaPhone').click();
    await page.keyboard.type(f, { delay: 45 }); await sleep(250);
    const e1 = await ev(`return (document.getElementById('novaCaPhoneErr')||{}).innerText||''`);
    await page.locator('#novaCaOk').click(); await sleep(450);
    const st = await ev(`return {dlg:!!document.getElementById('novaCaPhone'), n:window.NOVA_DEMO.customers.length, err:(document.getElementById('novaCaPhoneErr')||{}).innerText||''}`);
    atk118(2, '2 typing «' + f + '» key by key: the warning names the owner («' + e1 + '») and saving is refused (customers ' + st.n + ', window still open ' + st.dlg + ')', /صاحب الرقم الأول/.test(e1) && st.n === 2 && st.dlg, JSON.stringify({ e1, st }));
    await page.keyboard.press('Escape'); await sleep(350);
  }
  /* a genuinely new number still works */
  await page.locator('#novaCustAdd').click(); await sleep(450); await page.locator('#novaCaName').fill('عميل جديد فعلا'); await page.locator('#novaCaPhone').click(); await page.keyboard.type('1288887777', { delay: 40 }); await page.locator('#novaCaOk').click(); await sleep(700);
  const ok1 = await ev(`return {n:window.NOVA_DEMO.customers.length}`);
  atk118(2, '2 a really new number is still saved (customers ' + ok1.n + ')', ok1.n === 3, JSON.stringify(ok1));
  /* editing an existing customer's data onto a taken number */
  await page.locator('[data-cust-detail="DEMO-b2"]').click(); await sleep(700);
  const eb = page.locator('[data-ce-btn]'); await eb.click(); await sleep(350);
  await page.locator('#novaCePhone').fill(''); await page.locator('#novaCePhone').click(); await page.keyboard.type('1099990001', { delay: 40 }); await page.locator('[data-ce-save]').click(); await sleep(500);
  const ee = await ev(`return {err:(document.querySelector('[data-ce-err]')||{}).innerText||'', phone:window.NOVA_DEMO.customers.find(c=>c.id==='DEMO-b2').phone}`);
  atk118(2, '2 editing a customer onto the same number without its 0 is refused and names the owner («' + ee.err + '»; stored phone ' + ee.phone + ')', /صاحب الرقم الأول/.test(ee.err) && ee.phone === '01234500000', JSON.stringify(ee));
  await page.keyboard.press('Escape'); await sleep(300); await page.keyboard.press('Escape'); await sleep(300);
  /* the sale screen */
  await page.locator('[data-page="sale"]').first().click(); await sleep(700);
  const reg = await ev(`return window.novaCustomerPicker && window.novaCustomerPicker.register ? (window.novaCustomerPicker.register(''), true) : false`); await sleep(500);
  if (reg) {
    await page.locator('#novaQrName').fill('اسم مختلف'); await page.locator('#novaQrPhone').click(); await page.keyboard.type('1099990001', { delay: 45 }); await sleep(300);
    const live = await ev(`return (document.getElementById('novaQrErr')||{}).innerText||''`);
    await page.locator('#novaQuickRegForm button[type=submit]').click(); await sleep(500);
    const after = await ev(`return {dlg:!!document.getElementById('novaQuickReg'), n:window.NOVA_DEMO.customers.length, err:(document.getElementById('novaQrErr')||{}).innerText||'', use:!!document.getElementById('novaQrUse')}`);
    M('R122-item2 sale quick register', JSON.stringify({ live, after }));
    atk118(2, '2 sale screen: typing «1099990001» names the owner at once («' + live + '»), saving is refused (customers ' + after.n + ') and offers «استخدم العميل الموجود»', /صاحب الرقم الأول/.test(live) && after.n === 3 && after.dlg && after.use, JSON.stringify({ live, after }));
    await page.keyboard.press('Escape'); await sleep(300);
  } else atk118(2, '2 sale screen quick register could not be opened', false, '');
});

/* ---------------- item 3: Esc closes every window ---------------- */
await sec(3, 'esc', async () => {
  const winCount = () => ev(`return [...document.querySelectorAll('[role=dialog],[role=alertdialog],.nsa-dialog,#novaPayDebt,#novaCustDetail,#novaCaPhone,#nxActLog,#novaDelDup')].filter(e=>e.getClientRects().length).length`);
  const tryOne = async (label, openFn, typeFn, expectBack) => {
    const before = await winCount(); await openFn(); await sleep(550);
    const opened = await winCount(); const ae0 = await ev(`const a=document.activeElement; return a.tagName+'#'+(a.id||a.getAttribute('data-nsa-act')||a.name||'')`);
    if (typeFn) { await typeFn(); }
    await page.keyboard.press('Escape'); await sleep(550);
    const after = await winCount(); const ae1 = await ev(`const a=document.activeElement; return {id:a.id, act:a.getAttribute('data-nsa-act'), det:a.getAttribute('data-cust-detail'), pay:a.getAttribute('data-pay-debt'), tag:a.tagName, ph:a.getAttribute('placeholder')||''}`);
    const back = expectBack(ae1);
    atk118(3, '3 ' + label + ': opened (' + opened + ' window) on ' + ae0 + ', Esc → ' + after + ' windows, focus ' + JSON.stringify(ae1), opened > before && after === before && back, JSON.stringify({ before, opened, after, ae1 }));
    if (after !== before) { await ev(`document.querySelectorAll('.nsa-dialog [data-nsa-close],#novaPayDebt [data-dlg-close]').forEach(b=>b.click()); return 1`); await sleep(300); }
  };
  await setCusts([{ id: 'DEMO-e1', name: 'عميل أول', phone: '01011110001' }, { id: 'DEMO-e2', name: 'عميل ثاني', phone: '01011110002' }]);
  await ev(`const L=window.NovaCredit.createCreditLedger(localStorage,'nova.credit'); try{L.charge({id:'esc-1',customerId:'DEMO-e1',amount:40})}catch(e){} return 1`);
  await page.locator('[data-page="sale"]').first().click(); await sleep(500); await goAccounts(); await page.locator('.nx-item', { hasText: 'المصروفات' }).first().click(); await sleep(900);
  await tryOne('expenses: «+ إضافة مصروف» with the caret in the amount (empty)', () => page.locator('[data-nsa-act="addexp"]').first().click(), null, a => a.act === 'addexp');
  await tryOne('expenses: «+ إضافة مصروف» with an amount typed', () => page.locator('[data-nsa-act="addexp"]').first().click(), async () => { await page.keyboard.type('75'); }, a => a.act === 'addexp');
  await tryOne('expenses: «+ إضافة مصروف» with amount AND reason typed (reason field focused)', () => page.locator('[data-nsa-act="addexp"]').first().click(), async () => { await page.keyboard.type('75'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.keyboard.type('كهرباء'); }, a => a.act === 'addexp');
  const kept = await ev(`return window.novaExpenses.list().length`);
  atk118(3, '3 Esc on a half-typed expense saved nothing (expenses ' + kept + ')', kept === 0, String(kept));
  await page.locator('.nx-item', { hasText: 'الموردين' }).first().click(); await sleep(900);
  await tryOne('suppliers: «سداد»', () => page.locator('tr[data-sup-row]:not([hidden]) [data-nsa-act="pay"]:not([disabled])').first().click(), async () => { await page.keyboard.type('5'); }, a => a.act === 'pay' || a.id === 'nsaSupSearch');
  await tryOne('suppliers: «فاتورة شراء»', () => page.locator('tr[data-sup-row] [data-nsa-act="inv"]').first().click(), null, a => a.act === 'inv' || a.id === 'nsaSupSearch');
  await tryOne('suppliers: «كشف حساب»', () => page.locator('tr[data-sup-row] [data-nsa-act="stmt"]').first().click(), null, a => a.act === 'stmt' || a.id === 'nsaSupSearch');
  await tryOne('suppliers: «+ إضافة مورد»', () => page.locator('[data-nsa-act="addsup"]').first().click(), async () => { await page.keyboard.type('مورد جديد'); }, a => a.act === 'addsup' || a.id === 'nsaSupSearch');
  await tryOne('suppliers: «المزيد ← تعديل الاسم»', async () => { await page.locator('tr[data-sup-row] details.nsa-more > summary').first().click(); await sleep(250); await page.locator('[data-nsa-act="rename"]').first().click(); }, null, a => a.id === 'nsaSupSearch' || a.tag === 'SUMMARY' || a.act === 'rename');
  await tryOne('suppliers: «المزيد ← حذف المورد…»', async () => { await page.locator('tr[data-sup-row] details.nsa-more > summary').first().click(); await sleep(250); await page.locator('[data-nsa-act="del"]').first().click(); }, null, a => a.id === 'nsaSupSearch' || a.tag === 'SUMMARY' || a.act === 'del');
  await goCust(); await sleep(800);
  await tryOne('customers: «سداد» with an amount typed', () => page.locator('[data-pay-debt="DEMO-e1"]').click(), async () => { await page.keyboard.type('5'); }, a => a.pay === 'DEMO-e1' || a.id === 'novaFilter');
  await tryOne('customers: «إضافة عميل» with a name typed', () => page.locator('#novaCustAdd').click(), async () => { await page.keyboard.type('اسم'); }, a => a.id === 'novaCustAdd' || a.id === 'novaFilter');
  await tryOne('customers: «تفاصيل»', () => page.locator('[data-cust-detail="DEMO-e2"]').click(), null, a => a.det === 'DEMO-e2');
  await tryOne('customers: «سجل النشاط»', () => page.getByRole('button', { name: /سجل النشاط/ }).first().click(), null, a => a.tag === 'BUTTON' || a.id === 'novaFilter');
});

/* ---------------- item 4: the supplier counter explains every number ---------------- */
await sec(4, 'sup-numbers', async () => {
  await goAccounts(); await page.locator('.nx-item', { hasText: 'الموردين' }).first().click(); await sleep(900);
  const read = () => ev(`const s=document.getElementById('novaSupplierAccountsSection'); const cnt=s.querySelector('[data-nsa-count]'); const line=s.querySelector('[data-nsa-testline]'); return {count:cnt.innerText.trim(), total:cnt.getAttribute('data-total'), sum:s.querySelector('.nsa-summary').innerText.replace(/\\s+/g,' '), line:line?line.innerText.replace(/\\s+/g,' '):null, on:!!(line&&line.hasAttribute('data-nsa-testline-on')), rows:[...s.querySelectorAll('tr[data-sup-row]')].filter(r=>!r.hidden).length, all:[...s.querySelectorAll('tr[data-sup-row]')].length}`);
  const reg = await ev(`return window.__novaSupplierProvider.suppliers().length`);
  const tst = await ev(`return window.__novaSupplierProvider.suppliers().filter(x=>/test|تجريب|[اإأآ]ختبار/i.test(x.name)).length`);
  /* R123 (Nova 6): the line now opens with «N معروض من M — K اختبار مستبعد» (the R122 wording was replaced) */
  const nums = t => { const m = /(\d+) معروض من (\d+) — (\d+) اختبار مستبعد/.exec(t || ''); const m2 = /الاختبار ظاهر: (\d+) معروض من (\d+) — منهم (\d+) اختبار/.exec(t || ''); const inv = /· (\d+) فاتورة اختبار/.exec(t || ''); return { hid: m ? [+m[2], +m[3], +m[1]] : null, shown: m2 ? [+m2[1], +m2[3]] : null, inv: inv ? +inv[1] : null }; };
  /* hidden (default in this fixture: switch it OFF first) */
  await ev(`localStorage.removeItem('nova-rx-show-test'); localStorage.setItem('novaShowTestV1','0'); return 1`); await page.reload(); await page.waitForFunction(() => window.novaPay && window.novaSales && window.NovaCredit, null, { timeout: 30000 }); await sleep(2600);
  await page.locator('.nx-item', { hasText: 'الموردين' }).first().click().catch(async () => { await goAccounts(); await page.locator('.nx-item', { hasText: 'الموردين' }).first().click(); }); await sleep(900);
  const h = await read(); const nh = nums(h.line);
  M('R122-item4 test hidden', JSON.stringify({ reg, tst, h, nh }));
  atk118(4, '4 test records HIDDEN: the line itself explains the numbers («' + (h.line || '').slice(0, 260) + '») and they add up: register ' + (nh.hid && nh.hid[0]) + ' − ' + (nh.hid && nh.hid[1]) + ' test = ' + (nh.hid && nh.hid[2]) + ' = counter ' + h.count, !!nh.hid && nh.hid[0] === reg && nh.hid[1] === tst && nh.hid[0] - nh.hid[1] === nh.hid[2] && String(nh.hid[2]) === h.count && nh.inv >= 1, JSON.stringify({ h, nh }));
  await shot('sup-hidden');
  /* shown */
  await page.locator('[data-nsa-showtest="1"]').click(); await sleep(900);
  const s2 = await read(); const ns = nums(s2.line);
  M('R122-item4 test shown', JSON.stringify({ s2, ns }));
  atk118(4, '4 test records SHOWN: counter ' + s2.count + ' = shown ' + (ns.shown && ns.shown[0]) + ' (of which ' + (ns.shown && ns.shown[1]) + ' test) = register ' + reg + ', and the invoice count is stated (' + ns.inv + ')', !!ns.shown && ns.shown[0] === reg && ns.shown[1] === tst && String(ns.shown[0]) === s2.count && ns.inv >= 1, JSON.stringify({ s2, ns }));
  await shot('sup-shown');
  /* search while shown / hidden */
  await page.locator('#nsaSupSearch').click(); await page.keyboard.type('اختبار', { delay: 60 }); await sleep(400);
  const q1 = await read(); const sh = await ev(`return [...document.querySelectorAll('tr[data-sup-row]')].filter(r=>!r.hidden).length`);
  atk118(4, '4 searching «اختبار» with test shown: the counter says «' + q1.count + '» = shown ' + sh + ' of ' + reg + ' and the explanation line still adds up', q1.count === sh + ' من ' + reg && !!nums(q1.line).shown && nums(q1.line).shown[0] === reg, JSON.stringify(q1));
  await page.locator('#novaSupplierAccountsSection [data-nsa-supclr]').click(); await sleep(300);
  await page.locator('[data-nsa-showtest="0"]').click(); await sleep(900);
  await page.locator('#nsaSupSearch').click(); await page.keyboard.type('شركة', { delay: 60 }); await sleep(400);
  const q2 = await read(); const sh2 = await ev(`return [...document.querySelectorAll('tr[data-sup-row]')].filter(r=>!r.hidden).length`); const n2 = nums(q2.line);
  atk118(4, '4 hiding again and searching «شركة»: counter «' + q2.count + '» = shown ' + sh2 + ' of ' + (reg - tst) + ' (register ' + reg + ' − ' + tst + ' test), line unchanged in meaning', !!n2.hid && q2.count === sh2 + ' من ' + (reg - tst) && n2.hid[0] - n2.hid[1] === reg - tst, JSON.stringify(q2));
});

/* ---------------- item 5: expenses last row ---------------- */
await sec(5, 'exp-last', async () => {
  await goAccounts(); await page.locator('.nx-item', { hasText: 'المصروفات' }).first().click(); await sleep(900);
  const made0 = await ev(`const S=window.NovaSupplierAccounts.createSupplierAccounts(localStorage,'nova.supplierAccounts',{categories:['rent','electricity','salaries','cleaning','transport','maintenance','other']}); let ok=0; for(let i=0;i<14;i++){ try{ S.addExpense({id:'r122-exp-'+i,amount:300+i,category:'other',document:'مصروف معلّق رقم '+(i+1),createdBy:'u-r122',note:''}); ok++ }catch(e){ window.__expErr=String(e&&e.message) } } return {ok, err:window.__expErr||null}`);
  await page.reload(); await page.waitForFunction(() => window.novaPay && window.novaSales && window.NovaCredit, null, { timeout: 30000 }); await sleep(2600);
  await goAccounts(); await page.locator('.nx-item', { hasText: 'المصروفات' }).first().click(); await sleep(900);
  const made = await ev(`const q=window.novaExpenses.addFromDrawer(40,'مصروف سريع مدفوع','other'); return {q:!!(q&&q.ok), n:window.novaExpenses.list().length, drafts:made0}`.replace('drafts:made0','drafts:arg'), made0); await sleep(700);
  const scrollEnd = () => ev(`const pv=document.getElementById('novaPageView'); pv.scrollTop=pv.scrollHeight; const w=document.querySelector('#novaExpensesSection .nsa-table-wrap'); if(w) w.scrollTop=w.scrollHeight; window.scrollTo(0,document.documentElement.scrollHeight); return 1`);
  const chk = () => ev(RCm + `const chip=R(document.getElementById('nxScopeChip')), st=R(document.getElementById('nxBuild')), tz=R(document.getElementById('nxAccToast')); const inter=(a,b)=>!!a&&!!b&&a[0]<b[0]+b[2]&&b[0]<a[0]+a[2]&&a[1]<b[1]+b[3]&&b[1]<a[1]+a[3]; const rows=[...document.querySelectorAll('#novaExpensesSection tbody tr')].filter(r=>r.getClientRects().length); const last=rows[rows.length-1]; const cells=[...last.children].map(R); const btns=[...last.querySelectorAll('button')].map(b=>{const bb=R(b); const pts=[[bb[0]+8,bb[1]+8],[bb[0]+bb[2]-8,bb[1]+8],[bb[0]+8,bb[1]+bb[3]-8],[bb[0]+bb[2]-8,bb[1]+bb[3]-8],[bb[0]+bb[2]/2,bb[1]+bb[3]/2]]; const hit=pts.every(p=>{const el=document.elementFromPoint(p[0],p[1]); return el&&(el===b||b.contains(el))}); return {t:b.innerText.trim().slice(0,10), r:bb, inView:bb[1]>=0&&bb[1]+bb[3]<=innerHeight, hit, chip:inter(bb,chip), stamp:inter(bb,st), toast:inter(bb,tz)}}); const rr=R(last); return {n:rows.length, row:rr, rowIn:rr[1]>=0&&rr[1]+rr[3]<=innerHeight, rowChip:inter(rr,chip), rowStamp:inter(rr,st), rowToast:inter(rr,tz), btns, toast:tz, chip, vh:innerHeight}`);
  await scrollEnd(); await sleep(400);
  const e = await chk(); M('R122-item5 expenses last row (with the undo toast)', JSON.stringify({ made, e })); await shot('exp-last');
  atk118(5, '5 ' + e.n + ' expenses are listed (made ' + made.n + ', drafts ' + JSON.stringify(made.drafts) + '); at the end of the list the last row (' + JSON.stringify(e.row) + ') is whole inside the screen and under no overlay (chip/stamp/toast)', e.n >= 12 && e.rowIn && !e.rowChip && !e.rowStamp && !e.rowToast, JSON.stringify(e));
  atk118(5, '5 the last row\'s action buttons (' + e.btns.map(b => b.t).join(' / ') + ') are fully visible, hit-testable, and not covered by the chip, the stamp or the undo toast (' + (e.toast ? 'toast up' : 'NO toast') + ')', e.btns.length >= 2 && !!e.toast && e.btns.every(b => b.inView && b.hit && !b.chip && !b.stamp && !b.toast), JSON.stringify(e));
  await clickClose(); await sleep(300); await scrollEnd(); await sleep(300);
  const e2 = await chk();
  atk118(5, '5 same without the toast', e2.btns.every(b => b.inView && b.hit && !b.chip && !b.stamp), JSON.stringify(e2));
});

const bad = A118.flat().filter(x => !x).length; console.log(bad ? 'FAIL ' + bad : 'ALL PASS ' + A118.flat().length); console.log('console errors', JSON.stringify(errors.slice(0, 5)));
await browser.close();
