// OWNER-R142 (Nova fan-boy 4 of 4, seventh pass, Accounts): dead space, empty strip, hours chart, clipping, small texts, one button language, chip & stamp — real mouse at 1366×768 and 1920×959, empty and seeded profiles
// Run on the live preview (EXPECT_BUILD=fb141r1218) or a local dev server; EMPTY=1 = a profile with no sales / customers / expenses (what the preview shows). Acceptance at 1366×768, 1920×959 (and 1920×1080). NOT measured here: phone / touch, printing, server sync, English / dark themes, other widths.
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
if (process.env.EMPTY) await page.addInitScript(() => { try { localStorage.setItem('nova-rx-demo-mode', '0'); } catch {} }); /* the preview has no demo customers */
await page.goto(BASE + 'index.html#sale');
await page.waitForFunction(() => window.novaCatalog && window.novaCatalog.source === 'STOCK LIVE' && window.novaPay && window.novaSales, null, { timeout: 30000 }); await page.waitForSelector('#mainSearchInput', { state: 'visible' }); await page.waitForTimeout(1500);
await page.getByRole('button', { name: 'افتح الوردية' }).first().click(); await page.waitForTimeout(600);
await page.locator('.nso-amt').fill('500'); await page.locator('#nsoWho').fill('منى علي'); await page.locator('.nso-actions button[type=submit]').click(); await page.waitForTimeout(3200);
/* packaged fixture made with the app's own API: 3 strips per box, 19.3333 boxes on hand → the balance reads «19 علبة + 1 شريط» */
await page.evaluate(() => { const C = window.novaCatalogApi, S = window.novaStock, U = window.novaUnits; const p = C.addItem({ name: '[اختبار] صنف تغليف 30 قرص', barcode: '9900099', price: 30, pack: 'علبة' }).item; U.setPackaging(p, { stripsPerBox: 3, unitsPerStrip: 10 }); const k = S.keyOf(p), ex = new Date(Date.now() + 400 * 864e5).toISOString().slice(0, 10); S.addLot({ key: k, name: p.name, lot: 'PK', expiry: ex, qty: 20, cost: 5 }); S.adjustFraction({ key: k, lot: 'PK', expiry: ex, qty: -0.6667, cost: 5 }, 'FIX-1/f0'); }); await page.waitForTimeout(500);
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean).map(Number); const run = n => !ONLY.length || ONLY.includes(n);
const A = Array.from({ length: 16 }, () => []); const atk = (i, n, c, d = '') => { A[i].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[item ${i + 1}] ` + n + (c || !d ? '' : '  ' + d.slice(0, 600))); };
const M = (k, v) => console.log('  MEASURED ' + k + ': ' + (typeof v === 'string' ? v : JSON.stringify(v)));
const shotN = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r129-${n}-${W}.png` }); };
const sleep = ms => page.waitForTimeout(ms);
const ev = (body, arg) => page.evaluate(new Function('arg', body), arg);
/* ===== R118 accounts cashier — real mouse + keyboard at FB_W×FB_H ===== */
const A118 = Array.from({ length: 16 }, () => []); const atk118 = (i, n, c, d = '') => { A118[i - 1].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[item ${i}] ` + n + (c || !d ? '' : '  ' + String(d).slice(0, 700))); };
const sec = async (i, name, fn) => { if (!run(i)) return; try { await fn(); } catch (e) { let ctx = ''; try { ctx = await ev('return document.body.dataset.activePage+"/"+(document.body.dataset.novaView||"")+" dlg="+[...document.querySelectorAll("dialog[open],[role=dialog]")].map(d=>d.id||d.className).join(",")'); if (SHOTS) await page.screenshot({ path: `${SHOTS}/r129-crash-${i}-${W}.png` }); } catch (e2) {} atk118(i, name + ' — section crashed: ' + String(e && e.message || e).slice(0, 300) + ' @' + ctx, false); } };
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
const shot = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r129-${n}-${W}.png` }); };

const EMPTY = !!process.env.EMPTY;
if (!EMPTY) await seedAll();
const pressUndo = async st => { const b = st && (st.btn || st.r); if (b) await page.mouse.click(b[0] + b[2] / 2, b[1] + b[3] / 2); };
const num = t => { const m = String(t || '').replace(/[٬,]/g, '').match(/-?\d+(?:\.\d+)?/g); return m ? m.map(Number) : []; };




const RR = RCm;
/* ---- helpers shared by the sections ---- */
const COVER = `const clipOf=e=>{let r=e.getBoundingClientRect(),a=e.parentElement; let L=r.left,T=r.top,Rr=r.right,B=r.bottom; while(a&&a!==document.body){const cs=getComputedStyle(a); if(cs.overflowY!=='visible'||cs.overflowX!=='visible'){const q=a.getBoundingClientRect(); L=Math.max(L,q.left);T=Math.max(T,q.top);Rr=Math.min(Rr,q.right);B=Math.min(B,q.bottom)} a=a.parentElement} return (Rr>L&&B>T)?[L,T,Rr,B]:null};
 const cover=()=>{const t=document.getElementById('nxAccToast'); if(!t) return {toast:null}; const tr=t.getBoundingClientRect(); const hits=[]; const pv=document.getElementById('novaPageView'); const pr=pv.getBoundingClientRect();
  document.querySelectorAll('#novaPageView td,#novaPageView th,#novaPageView button,#novaPageView h2,#novaPageView .nsa-muted,#novaPageView strong,#novaPageView input').forEach(e=>{ if(!e.getClientRects().length) return; if(!(e.innerText||e.value||'').toString().trim()) return; const c=clipOf(e); if(!c) return; const x=Math.min(c[2],tr.right)-Math.max(c[0],tr.left), y=Math.min(c[3],tr.bottom)-Math.max(c[1],tr.top); if(x>1&&y>1) hits.push(e.tagName+':'+(e.innerText||e.value||'').toString().trim().slice(0,12)+'@y'+Math.round(c[1])); });
  return {toast:[Math.round(tr.left),Math.round(tr.top),Math.round(tr.width),Math.round(tr.height)], pvBottom:Math.round(pr.bottom), n:hits.length, hits:hits.slice(0,5)}};`;
const coverNow = () => ev(COVER + ' return cover()');
const lastRowBox = sel => ev(RCm + `const rows=[...document.querySelectorAll(arg)].filter(r=>r.getClientRects().length); const l=rows[rows.length-1]; if(!l) return null; const bs=[...l.querySelectorAll('button')].filter(b=>b.getClientRects().length).map(b=>{const bb=R(b); const pts=[[bb[0]+8,bb[1]+8],[bb[0]+bb[2]-8,bb[1]+bb[3]-8],[bb[0]+bb[2]/2,bb[1]+bb[3]/2]]; const hit=pts.every(p=>{const el=document.elementFromPoint(p[0],p[1]); return el&&(el===b||b.contains(el))}); return {t:b.innerText.trim().slice(0,8),r:bb,hit,inView:bb[1]>=0&&bb[1]+bb[3]<=innerHeight}}); return {n:rows.length,row:R(l),bs}`, sel);
const scrollAll1 = (where) => ev(`const pv=document.getElementById('novaPageView'); const inner=document.querySelector('.nova-tbl-scroll'); const w=arg; for(const e of [pv,inner]){ if(!e) continue; e.scrollTop = w==='end'?e.scrollHeight: w==='mid'?Math.round((e.scrollHeight-e.clientHeight)/2):0 } return 1`, where);
const scrollAll = async (where) => { for (let i = 0; i < 4; i++) { await scrollAll1(where); await sleep(120); } };
const undoBtn = () => ev(RCm + `const b=document.querySelector('#nxAccToast [data-acc-undo]'); if(!b) return null; const bb=R(b); const el=document.elementFromPoint(bb[0]+bb[2]/2,bb[1]+bb[3]/2); return {r:bb, hit: !!el&&(el===b||b.contains(el))}`);
const descr = (sel) => ev(`const e=typeof arg==='string'?document.querySelector(arg):document.activeElement; return null`, sel);
const DESC = `const D=e=>{ if(!e) return null; const tr=e.closest&&e.closest('tr'); const rs=tr&&tr.querySelector('[data-sid]'); return {tag:e.tagName, id:e.id||'', act:e.getAttribute('data-nsa-act')||'', sid:e.getAttribute('data-sid')||'', eid:e.getAttribute('data-eid')||'', det:e.getAttribute('data-cust-detail')||'', pay:e.getAttribute('data-pay-debt')||'', rsid: rs?rs.getAttribute('data-sid'):''} };`;
const activeD = () => ev(DESC + ' return D(document.activeElement)');
const loc2D = async (locator) => locator.evaluate(new Function('e', DESC + ' return D(e)'));
const sameD = (a, b) => !!a && !!b && a.tag === b.tag && a.id === b.id && a.act === b.act && a.sid === b.sid && a.eid === b.eid && a.det === b.det && a.pay === b.pay && a.rsid === b.rsid;
const goSec = async name => { await page.locator('.nx-item', { hasText: name }).first().click(); await sleep(900); };
const toastNow = () => ev(`const t=document.getElementById('nxAccToast'); return t? t.innerText.replace(/\\s+/g,' ').trim():null`);
const mkDraft = (id, amt, doc) => ev(`const S=window.NovaSupplierAccounts.createSupplierAccounts(localStorage,'nova.supplierAccounts',{categories:['rent','electricity','salaries','cleaning','transport','maintenance','other']}); S.addExpense({id:arg[0],amount:arg[1],category:'other',document:arg[2],createdBy:'u-r123',note:''}); return 1`, [id, amt, doc]);
const reloadTo = async sect => { await page.reload(); await page.waitForFunction(() => window.novaPay && window.novaSales && window.NovaCredit, null, { timeout: 30000 }); await sleep(2600); await goAccounts(); if (sect) await goSec(sect); };
const paidN = () => ev(`return window.novaExpenses.list().filter(x=>x.status==='paid').length`);
const custCount = () => ev(`return window.NOVA_DEMO.customers.length`);


/* ====================== helpers for R124 ====================== */
const CLIP = `const clipOf=e=>{let r=e.getBoundingClientRect(),a=e.parentElement; let L=r.left,T=r.top,Rr=r.right,B=r.bottom; while(a&&a!==document.documentElement){const cs=getComputedStyle(a); if(cs.overflowY!=='visible'||cs.overflowX!=='visible'){const q=a.getBoundingClientRect(); L=Math.max(L,q.left);T=Math.max(T,q.top);Rr=Math.min(Rr,q.right);B=Math.min(B,q.bottom)} a=a.parentElement} return (Rr>L&&B>T)?[L,T,Rr,B]:null};`;
const approveIf = async who => { if (await ev('return !!document.getElementById("novaSaleApproval")')) await approve(who || 'هاني'); };
const delCust = async id => { await page.locator('[data-cust-detail="' + id + '"]').scrollIntoViewIfNeeded().catch(() => {}); await page.locator('[data-cust-detail="' + id + '"]').click(); await sleep(600); await page.locator('[data-cd-deldup]').click(); await sleep(450); await page.locator('[data-dd-yes]').click(); await sleep(800); };
const activeSel = () => ev(`const e=document.activeElement; if(!e) return null; return {tag:e.tagName,id:e.id||'',det:e.getAttribute('data-cust-detail')||'',act:e.getAttribute('data-nsa-act')||'',eid:e.getAttribute('data-eid')||'',pay:e.getAttribute('data-pay-debt')||''}`);
const chipBox = () => ev(RCm + `const c=document.getElementById('nxScopeChip'); const s=document.getElementById('nxBuild'); return {chip:R(c), chipClip:c? c.scrollWidth>c.clientWidth+1:null, text:c?c.innerText.replace(/\\s+/g,' ').trim():'', stamp:R(s), stampVis:s?getComputedStyle(s).visibility:null}`);
const wholeRows = (sc) => ev(`const sc=document.querySelector(arg); if(!sc) return null; const q=sc.getBoundingClientRect(); const th=sc.querySelector('thead'); const top=th?th.getBoundingClientRect().bottom:q.top; const rows=[...sc.querySelectorAll('tbody tr')].map(r=>r.getBoundingClientRect()).filter(r=>r.bottom>top+1&&r.top<q.bottom-1); const cut=rows.filter(r=>r.top<top-1||r.bottom>q.bottom+1); return {vis:rows.length, cut:cut.length, last:rows.length?[Math.round(rows[rows.length-1].top),Math.round(rows[rows.length-1].bottom)]:null, scBottom:Math.round(q.bottom)}`, sc);
const CHROME_TH = `const sc=document.querySelector('.nova-tbl-scroll'); const th=sc&&sc.querySelector('th'); const q=sc.getBoundingClientRect(); const top=th?th.getBoundingClientRect().bottom:q.top;`;
const halfRows = () => ev(CHROME_TH + ` const rows=[...sc.querySelectorAll('tbody tr')].map(r=>({r:r.getBoundingClientRect(),id:(r.querySelector('[data-cust-detail]')||{}).getAttribute&&r.querySelector('[data-cust-detail]').getAttribute('data-cust-detail')})); const half=rows.filter(o=>(o.r.top<top-1&&o.r.bottom>top+1)||(o.r.top<q.bottom-1&&o.r.bottom>q.bottom+1)); const vis=rows.filter(o=>o.r.bottom>top+1&&o.r.top<q.bottom-1); return {half:half.length, vis:vis.length, st:Math.round(sc.scrollTop), max:Math.round(sc.scrollHeight-sc.clientHeight), top:Math.round(top), bot:Math.round(q.bottom), ids:vis.map(o=>o.id)}`);
const rowsView = () => ev(CHROME_TH + ` const rows=[...sc.querySelectorAll('tbody tr')].map(r=>{const b=r.querySelector('[data-cust-detail]'); return {id:b&&b.getAttribute('data-cust-detail'), y:Math.round(r.getBoundingClientRect().top), vis:r.getBoundingClientRect().bottom>top-1&&r.getBoundingClientRect().top<q.bottom+1}}); return {st:Math.round(sc.scrollTop), max:Math.round(sc.scrollHeight-sc.clientHeight), rows}`);

const GLUE = /[\u0621-\u064A][0-9A-Za-z]|[0-9A-Za-z\)][\u0621-\u064A]|\)\s+\./;
const DESTR = `const D=e=>!!e&&e.matches&&e.matches('[data-nsa-act="cancelexp"],[data-nsa-act="del"],[data-nsa-act="reject"],[data-cust-del],[data-cd-deldup],[data-dd-yes],[data-nsa-cancel-yes]');`;
const actNow = () => ev(DESTR + ` const e=document.activeElement; if(!e) return null; return {tag:e.tagName, txt:(e.innerText||'').trim().slice(0,24), undo:e.hasAttribute('data-acc-undo'), act:e.getAttribute('data-nsa-act')||'', eid:e.getAttribute('data-eid')||'', det:e.getAttribute('data-cust-detail')||'', destructive:D(e), heading:/^H\\d$/.test(e.tagName), body:e===document.body}`);
const expRows = () => ev(`return [...document.querySelectorAll('#novaPageView .nsa-table-wrap tbody tr')].map(r=>({doc:(r.querySelector('td:nth-child(3)')||{}).innerText||'', st:(r.querySelector('.nsa-badge')||{}).innerText||'', h:Math.round(r.getBoundingClientRect().height)}))`);
const S_API = `const S=window.NovaSupplierAccounts.createSupplierAccounts(localStorage,'nova.supplierAccounts',{categories:['rent','electricity','salaries','cleaning','transport','maintenance','other']});`;


const stNow = () => ev(`const pv=document.getElementById('novaPageView'); const sc=document.querySelector('.nova-tbl-scroll'); const f=document.getElementById('novaFilter'); return {ap:document.body.dataset.activePage, hash:location.hash, nav:[...document.querySelectorAll('[data-page].active,[data-page][aria-selected=true],[data-page][aria-current]')].map(e=>(e.getAttribute('data-page')||'')).join('|'), rsec:pv?(pv.getAttribute('data-rsec')||''):'', q:f?f.value:null, sc:sc?Math.round(sc.scrollTop):null}`);
const sameSt = (a, b) => a.ap === b.ap && a.hash === b.hash && a.nav === b.nav && a.rsec === b.rsec && a.q === b.q && (a.sc == null || Math.abs(a.sc - b.sc) <= 2);
const DLG = '#novaDelDup,#novaCustDetail,#novaPayDebt,#novaCustAddDlg,#novaCustImpModal,#novaImportModal,#novaSupplierAccountsDialogHost .nsa-dialog,dialog[open],.rep-per-pop:not([hidden])';
const focOn = sel => ev(`const e=document.activeElement; return !!e&&!!e.matches&&e.matches(arg)`, sel);

/* ---------- pixel helper: colours of a screenshot band, read back in the page ---------- */
const bandCols = async clip => { const buf = await page.screenshot({ clip }); return page.evaluate(async b64 => { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data, m = {}; for (let i = 0; i < d.length; i += 4) { const k = d[i] + ',' + d[i + 1] + ',' + d[i + 2]; m[k] = (m[k] || 0) + 1; } return m; }, buf.toString('base64')); };
const parseRgb = s => (String(s).match(/\d+(\.\d+)?/g) || []).slice(0, 3).map(Number);
const near = (a, b, t = 6) => a.length === 3 && b.length === 3 && Math.max(...a.map((v, i) => Math.abs(v - b[i]))) <= t;
const ghostScan = async () => {
  const g = await ev(`const sc=document.querySelector('.nova-tbl-scroll'); if(!sc) return null; const th=sc.querySelector('thead th'); if(!th) return null; const q=sc.getBoundingClientRect(); const pn=sc.closest('.nova-panel')||sc; return {x:Math.round(q.left+24), w:Math.round(q.width-48), y:Math.round(q.top), thTop:Math.round(th.getBoundingClientRect().top*10)/10, bg:getComputedStyle(th).backgroundColor, pan:getComputedStyle(pn).borderTopColor, dupR:(()=>{const o=document.querySelector('.nova-dup-in.open'); if(!o) return null; const r=o.getBoundingClientRect(); return [Math.round(r.left+10),Math.round(r.top+8)]})(), vis:q.top>=0&&q.top+6<=innerHeight}`);
  if (!g || !g.vis) return null;
  const cols = await bandCols({ x: g.x, y: g.y, width: g.w, height: 6 }); const bg = parseRgb(g.bg), pan = parseRgb(g.pan); let dup = [-99, -99, -99]; if (g.dupR) { const c1 = await bandCols({ x: g.dupR[0], y: g.dupR[1], width: 1, height: 1 }); dup = Object.keys(c1)[0].split(',').map(Number); } let bad = 0, total = 0; const odd = [];
  for (const k of Object.keys(cols)) { total += cols[k]; const c = k.split(',').map(Number); if (!near(c, bg) && !near(c, pan) && !near(c, dup)) { bad += cols[k]; odd.push(k + 'x' + cols[k]); } }
  return { bad, total, thTop: g.thTop, bg: g.bg, odd: odd.slice(0, 4) };
};
const wheelTo = async (dy, n) => { for (let i = 0; i < n; i++) { await page.mouse.wheel(0, dy); await sleep(25); } };
const dupSeed = () => ev(`const a=JSON.parse(localStorage.getItem('nova-rx-demo-customers-v1')||'[]'); if(!a.some(x=>x.id==='DEMO-p1')) a.push({id:'DEMO-p1',name:'عميل تجريبي',phone:'1077776666',tier:'جديد',points:0,visits:0,pastInvoices:[]},{id:'DEMO-p2',name:'عميلة تجريبية',phone:'01077776666',tier:'جديد',points:0,visits:0,pastInvoices:[]}); localStorage.setItem('nova-rx-demo-customers-v1',JSON.stringify(a)); return 1`);
const posN = () => ev(RCm + `const g=s=>{const e=document.querySelector(s); return e?R(e):null}; const th=document.querySelector('.nova-tbl-scroll th'); return {scroller:g('.nova-tbl-scroll'), th:th?R(th):null, search:g('#novaFilter'), add:g('#novaCustAdd'), chips:g('#novaCustChips')}`);
const diffN = (a, b) => { const out = []; for (const k of Object.keys(a)) { if (!a[k] || !b[k]) continue; const d = Math.max(...a[k].map((v, i) => Math.abs(v - b[k][i]))); if (d > 2) out.push(k + ':' + d); } return out; };
const diffV = (a, b) => { const o = Object.assign({}, a, b); const fx = x => { const r = Object.assign({}, x); if (r.th) r.th = [0, r.th[1], 0, r.th[3]]; return r; }; return diffN(fx(a), fx(b)); }; /* a table whose rows change (a search) may re-flow its columns sideways; what must not move is every vertical position and every other control */

/* ====================== ITEM 1: no ghost row above the customers header ====================== */

/* ====================== R129 seed: real-shaped sales (points, payment methods) + a test customer + a duplicate ====================== */
const seedSales = () => ev(`
  const S = window.novaSales, now = Date.now(); const sm = now - new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()).getTime(); const tAgo = a => Math.min(a, Math.max(60e3, sm * 0.9 * (a / 18000e3))); const mk = (id, ago, total, o) => Object.assign({ id, number: id, at: new Date(now - ago).toISOString(), status: 'final', payment: 'cash', tenders: [{ method: 'cash', amount: total }], customer: '', phone: '', credit: 0, collected: total, lines: [{ name: 'صنف ' + id, barcode: '99000' + id.length, qty: 1, price: total, lots: [{ qty: 1, cost: total * 0.7 }] }], total, subtotal: total }, o || {});
  const list = [
    mk('R9-1', tAgo(3600e3), 120, { customerId: 'DEMO-a3', customer: 'علي سعيد', phone: '01011112222', pointsEarned: 12 }),
    mk('R9-2', tAgo(7200e3), 300, { customerId: 'DEMO-a3', customer: 'علي سعيد', phone: '01011112222', pointsEarned: 30, payment: 'card', tenders: [{ method: 'card', amount: 300 }] }),
    mk('R9-3', tAgo(10800e3), 80, { payment: 'wallet', tenders: [{ method: 'wallet', amount: 80, ref: 'W1' }] }),
    mk('R9-4', tAgo(14400e3), 150, { payment: 'instapay', tenders: [{ method: 'instapay', amount: 150, ref: 'I1' }] }),
    mk('R9-5', tAgo(18000e3), 200, { payment: 'mixed', tenders: [{ method: 'cash', amount: 100 }, { method: 'card', amount: 100 }] }),
    mk('R9-6', 86400e3 + 3600e3, 400, { customerId: 'DEMO-a4', customer: 'سلمى كمال', phone: '01233334444', pointsEarned: 40 }),
    mk('R9-7', 90000e3, 60, { payment: 'credit', credit: 60, collected: 0, tenders: [], customerId: 'DEMO-a1', customer: 'محمد أحمد', phone: '+20 109 999 0001' }),
  ];
  list.forEach(s => S.add(s, { skipSync: true })); return S.list().length;`);
const seedR129 = async () => {
  await ev(`const cs = JSON.parse(localStorage.getItem('nova-rx-demo-customers-v1') || '[]'); cs.push({ id: 'DEMO-1700000000000-aa', name: 'عميل اختبار قديم', phone: '01550000001', tier: 'جديد', points: 0, visits: 0, pastInvoices: [] }, { id: 'DEMO-1700000000001-bb', name: 'عميل تجريبي تاني', phone: '01550000002', tier: 'جديد', points: 0, visits: 0, pastInvoices: [] }); localStorage.setItem('nova-rx-demo-customers-v1', JSON.stringify(cs)); const L = window.NovaCredit.createCreditLedger(localStorage, 'nova.credit'); L.charge({ id: 'tst-1', customerId: 'DEMO-1700000000000-aa', amount: 33 }); L.charge({ id: 'tst-2', customerId: 'DEMO-1700000000001-bb', amount: 12 }); L.charge({ id: 'old-1', customerId: 'DEMO-a4', amount: 60, at: Date.now() - 45 * 864e5, due: Date.now() - 15 * 864e5 }); return 1`);
  await page.reload(); await page.waitForFunction(() => window.novaPay && window.novaSales && window.NovaCredit, null, { timeout: 30000 }); await sleep(2200);
  await seedSales(); await page.reload(); await page.waitForFunction(() => window.novaPay && window.novaSales && window.NovaCredit && window.novaCustMemory, null, { timeout: 30000 }); await sleep(2600); asks = 0;
};

/* ====================== R129 sections ====================== */
const okk = atk118;
const txt = sel => ev(`const e=document.querySelector(arg); return e? e.innerText.replace(/\\s+/g,' ').trim():null`, sel);
const rectOf = sel => ev(RCm + `const e=document.querySelector(arg); return e? R(e):null`, sel);
const rerenderNow = () => ev(`window.dispatchEvent(new StorageEvent('storage',{key:'nova.credit'})); return 1`);
const goInv = async () => { await goAccounts(); await page.locator('.nx-rep-link', { hasText: 'الفواتير' }).first().click(); await sleep(1100); await approveIf('هاني'); await sleep(700); };
const mkSale = (id, o) => ev(`const now=Date.now(); const s=Object.assign({ id: arg.id, number: arg.id, at: new Date(arg.at||now).toISOString(), status:'final', payment:'cash', tenders:[{method:'cash',amount:arg.total}], customer:'', phone:'', credit:0, collected:arg.total, lines:[{name:'صنف '+arg.id, barcode:'9900099', qty:1, price:arg.total, lots:[{qty:1,cost:arg.total*0.7}]}], total:arg.total, subtotal:arg.total }, arg.o||{}); window.novaSales.add(s,{skipSync:true}); return 1`, { id, ...o });

/* ====================== R131 sections ====================== */
const RAWRE = '\\b(?:pay|rev|rcp|rcv|inv|co|ch|po|exp|sret|crd|mv)-[A-Za-z0-9]';
const EXPECT_BUILD = process.env.EXPECT_BUILD || '';
if (!EMPTY) { await seedAll(); await seedR129(); }

/* ====================== R133 sections ====================== */
const sessNow = () => ev(`const s=window.__nxK.sess(); return {open:!!s.open,left:s.left,scope:s.scope,ap:s.ap}`);
const logRows = async () => { await page.locator('#nxActLogBtn').first().click(); await sleep(600); const r = await ev(`return [...document.querySelectorAll('#nxActLog tbody tr')].map(r=>r.innerText.replace(/\\s+/g,' ').trim())`); await page.keyboard.press('Escape'); await sleep(300); return r; };
const setToggle = async v => { await ev(v ? `localStorage.setItem('novaShowTestV1','1'); window.dispatchEvent(new StorageEvent('storage',{key:'novaShowTestV1'})); return 1` : `localStorage.removeItem('novaShowTestV1'); window.dispatchEvent(new StorageEvent('storage',{key:'novaShowTestV1'})); return 1`); await sleep(600); }; /* the shell clears the switch on every load, so it is set in the page, never across a reload */
const supBal = () => ev(`const r=document.querySelector('tr[data-sup-row]'); const t=document.querySelector('[data-nsa-tot]'); return {name:r&&r.getAttribute('data-sup-name'), bal:r&&r.getAttribute('data-sup-bal'), tot:t&&t.innerText.replace(/\\s+/g,' ').trim(), rows:[...document.querySelectorAll('tr[data-sup-row]')].map(x=>x.getAttribute('data-sup-name')+':'+x.getAttribute('data-sup-bal')+(x.hasAttribute('data-sup-test')?':T':'')), chips:document.querySelectorAll('[data-nsa-tchip]').length}`);
const custTot = () => ev(`const f=document.querySelector('[data-nx-follow] b'); const t=document.getElementById('novaDebtTotal'), c=document.getElementById('novaDebtorCount'); return {tot:t&&t.innerText.replace(/\\s+/g,' ').trim(), n:c&&c.innerText.trim(), follow:f&&f.innerText.trim(), testRows:document.querySelectorAll('tr[data-test]').length, chips:document.querySelectorAll('tr[data-test] .nx-tchip').length, chipTxt:(document.querySelector('tr[data-test] .nx-tchip')||{}).innerText||''}`);


const CONTRAST = `
 const parse=c=>{const m=c.match(/rgba?\\(([^)]+)\\)/); if(!m) return null; const p=m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return {r:p[0],g:p[1],b:p[2],a:p.length>3?p[3]:1}};
 const over=(f,b)=>({r:f.r*f.a+b.r*(1-f.a),g:f.g*f.a+b.g*(1-f.a),b:f.b*f.a+b.b*(1-f.a),a:1});
 const lum=c=>{const f=v=>{v/=255; return v<=0.03928? v/12.92: Math.pow((v+0.055)/1.055,2.4)}; return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b)};
 const bgOf=e=>{ const stack=[]; let unknown=false; for(let a=e;a;a=a.parentElement){ const cs=getComputedStyle(a); if(cs.backgroundImage&&cs.backgroundImage!=='none'&&!/^url/.test(cs.backgroundImage)){ unknown=true; } const c=parse(cs.backgroundColor); if(c&&c.a>0){ stack.push(c); if(c.a>=1) break; } } let b={r:255,g:255,b:255,a:1}; if(!stack.length||stack[stack.length-1].a<1){ b={r:255,g:255,b:255,a:1}; } for(let i=stack.length-1;i>=0;i--){ b=stack[i].a>=1?stack[i]:over(stack[i],b); } return {b,unknown}; };
 const root=arg&&document.querySelector(arg)||document.body; const out=[]; const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT); let n; const seen=new Set();
 while(n=w.nextNode()){ const t=n.textContent.trim(); const e=n.parentElement; if(!t||!e||!/[\\u0600-\\u06FFA-Za-z0-9]/.test(t)) continue; if(!e.getClientRects().length) continue; const cs=getComputedStyle(e); if(cs.visibility==='hidden'||+cs.opacity===0) continue; const r=e.getBoundingClientRect(); if(r.width<2||r.height<2||r.bottom<0||r.top>innerHeight*3) continue;
   const fg=parse(cs.color); if(!fg) continue; const {b,unknown}=bgOf(e); if(unknown) continue; const opa=(()=>{let o=1; for(let a=e;a;a=a.parentElement){o*=+getComputedStyle(a).opacity||1;} return o})(); const f=over({...fg,a:fg.a*opa},b); const L1=lum(f),L2=lum(b); const ratio=(Math.max(L1,L2)+0.05)/(Math.min(L1,L2)+0.05); const px=parseFloat(cs.fontSize), bold=+cs.fontWeight>=700; const big=px>=24||(px>=18.66&&bold); const need=big?3:(window.__needN||4.5);
   if(ratio<need){ const key=(e.className||e.tagName)+'|'+t.slice(0,20); if(seen.has(key)) continue; seen.add(key); out.push({t:t.slice(0,28), r:Math.round(ratio*100)/100, need, fg:cs.color, bg:'rgb('+Math.round(b.r)+','+Math.round(b.g)+','+Math.round(b.b)+')', cls:String(e.className||e.tagName).slice(0,30), op:Math.round(opa*100)/100, money:/\\d/.test(t)}); } }
 return out;`;
const scanC = async (sel, label) => { const o = await ev(CONTRAST, sel); M('contrast ' + label + ' (' + o.length + ' below the limit)', o.slice(0, 8)); return o; };

const bkStat = () => ev(`const b=document.getElementById('nxAbStatus'); const bar=document.getElementById('nxAcctBar'); return {bar:b?b.innerText.replace(/\\s+/g,' ').trim():null, bk:bar?bar.getAttribute('data-bk'):null, rec:localStorage.getItem('nova-rx-last-backup-v1')}`);


/* ====================== R138 sections (fan-boy 4 of 4, third pass): the log columns, half-empty cards, short lists, invoices, swaps, share row ====================== */
const topOf = sel => ev(`const e=document.querySelector(arg); if(!e||!e.getClientRects().length) return null; const r=e.getBoundingClientRect(); return [Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)]`, sel);
const seedExp = () => ev(`const A=window.NovaSupplierAccounts.createSupplierAccounts(localStorage,'nova.supplierAccounts',{categories:['rent','utilities','salaries','cleaning','transport','maintenance','other']});
  const mk=(id,amt,cat,doc,by)=>{ try{ A.addExpense({id,amount:amt,category:cat,document:doc,createdBy:by,note:''}); }catch(e){} };
  mk('r138-e1',420,'rent','إيصال-1','u-a'); mk('r138-e2',130,'utilities','فاتورة-كهرباء-2026-12','u-a'); mk('r138-e3',75,'cleaning','إيصال-3','u-a'); mk('r138-e4',60,'cleaning','إيصال-4','u-a');
  try{ A.rejectExpense('r138-e3','u-b','مرفوض لأن الإيصال غير واضح ومش مطابق للفئة المكتوبة — ارفع صورة أوضح وسجّله تاني'); }catch(e){}
  try{ A.approveExpense('r138-e2','u-b'); }catch(e){}
  return A.expenses().length`);
const cs1 = (sel, props) => ev(`const e=document.querySelector(arg.s); if(!e) return null; const c=getComputedStyle(e); const o={}; arg.p.forEach(k=>o[k]=c[k]); const r=e.getBoundingClientRect(); o.w=Math.round(r.width); o.h=Math.round(r.height); return o`, { s: sel, p: props });
const typeIn = async (sel, v) => { await page.locator(sel).first().fill(v); await sleep(700); };
/* the largest empty rectangle of a card, as a share of the card: text, controls and bars count as content (padded 8px) */
const EMPTYR = `
 const vis=e=>{ if(!e||!e.getClientRects().length) return false; const cs=getComputedStyle(e); return cs.visibility!=='hidden'&&cs.display!=='none'&&+cs.opacity>0 };
 const leaves=(root)=>{ const out=[]; const w=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT); let n; while(n=w.nextNode()){ if(!vis(n)) continue; const r=n.getBoundingClientRect(); if(r.width<2||r.height<2) continue; const tn=[...n.childNodes].filter(c=>c.nodeType===3&&c.textContent.trim()); const hasText=tn.length>0; if(hasText&&!/^(BUTTON|INPUT|SELECT|TEXTAREA)$/i.test(n.tagName)){ tn.forEach(t=>{ const rg=document.createRange(); rg.selectNodeContents(t); [...rg.getClientRects()].forEach(q=>{ if(q.width>=2&&q.height>=2) out.push(q); }); }); continue; } const isCtl=/^(BUTTON|INPUT|SELECT|TEXTAREA|IMG|CANVAS)$/i.test(n.tagName)||n.tagName==='svg'; const isBar=n.classList.contains('nx-mix')||n.classList.contains('nx-bar'); if(hasText||isCtl||isBar) out.push(r); } return out };
 const emptyRect=(root)=>{ const c=root.getBoundingClientRect(), G=8, cols=Math.ceil(c.width/G), rows=Math.ceil(c.height/G); const L=leaves(root); const occ=[]; for(let y=0;y<rows;y++){ occ.push(new Array(cols).fill(0)); } L.forEach(r=>{ const x0=Math.max(0,Math.floor((r.left-8-c.left)/G)), x1=Math.min(cols-1,Math.floor((r.right+8-c.left)/G)), y0=Math.max(0,Math.floor((r.top-8-c.top)/G)), y1=Math.min(rows-1,Math.floor((r.bottom+8-c.top)/G)); for(let y=y0;y<=y1;y++) for(let x=x0;x<=x1;x++) occ[y][x]=1; });
   const h=new Array(cols).fill(0); let best=0, bw=0, bh=0; for(let y=0;y<rows;y++){ for(let x=0;x<cols;x++) h[x]=occ[y][x]?0:h[x]+1; const st=[]; for(let x=0;x<=cols;x++){ const cur=x===cols?0:h[x]; let start=x; while(st.length&&st[st.length-1][1]>=cur){ const [sx,sh]=st.pop(); const area=sh*(x-sx); if(area>best){ best=area; bw=(x-sx)*G; bh=sh*G; } start=sx; } st.push([start,cur]); } }
   return {w:Math.round(c.width),h:Math.round(c.height),pct:Math.round(100*best/(cols*rows)), er:[bw,bh], n:L.length}; };`;
const emptyOf = sel => ev(EMPTYR + `const e=document.querySelector(arg); return e&&vis(e)? emptyRect(e): null`, sel);
const emptyAll = sel => ev(EMPTYR + `return [...document.querySelectorAll(arg)].filter(vis).map(e=>emptyRect(e))`, sel);
const EMPTYPILL = `const bad=[]; for(const e of document.querySelectorAll('#novaPageView *')){ if(!e.getClientRects().length||e.closest('svg,.nx-mix,.nx-bar,.nx-ledger,.rep-bars,[aria-hidden=true],.nova-tbl-scroll,table,textarea,input,select,#nxActLog')) continue; if(e.children.length||e.textContent.trim()) continue; const cs=getComputedStyle(e); const r=e.getBoundingClientRect(); if(r.width<6||r.height<6) continue; const m=cs.backgroundColor.match(/rgba?\\(([^)]+)\\)/); const a=m?(m[1].split(',').length>3?+m[1].split(',')[3]:1):0; if((a>0.3||(parseFloat(cs.borderTopWidth)>0&&cs.borderTopStyle!=='none'))&&cs.display!=='none') bad.push(e.tagName+'.'+String(e.className).slice(0,24)+' '+Math.round(r.width)+'x'+Math.round(r.height)); } return bad;`;

/* ====================== R140 sections (fan-boy 4 of 4, fifth pass) ====================== */
const GO = { 'الملخص': 'sum', 'المبيعات': 'sales', 'الربح والراكد': 'profit', 'قائمة الدخل': 'inc', 'الفلوس': 'money', 'المصروفات': 'exp', 'الموردين': 'sup', 'الاستلاف والتبديل': 'swap' };
const ALLSEC = Object.keys(GO);
const goSecP = async name => { await page.locator('#novaPageView .nx-rail .nx-item', { hasText: name }).first().click(); await sleep(1100); await approveIf('هاني'); await sleep(500); };
const LIM = 25;
const TXTR = `const leafRects=(root)=>{ const out=[]; const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT); let t; while(t=w.nextNode()){ if(!t.nodeValue.trim()) continue; const e=t.parentElement; if(!e||!e.getClientRects().length||e.closest('svg')) continue; const cs=getComputedStyle(e); if(cs.visibility==='hidden'||cs.display==='none') continue; const rg=document.createRange(); rg.selectNodeContents(t); for(const q of rg.getClientRects()){ if(q.width<1||q.height<1) continue; out.push({el:e,t:t.nodeValue.trim().slice(0,22),l:q.left,t0:q.top,r:q.right,b:q.bottom}); } } return out; };
 const inter=(a,b)=>Math.min(a.r,b.r)-Math.max(a.l,b.l)>3&&Math.min(a.b,b.b)-Math.max(a.t0,b.t0)>0.45*Math.min(a.b-a.t0,b.b-b.t0);`;
const PAIR = `const pairGap=(card)=>{ const L=[]; const w=document.createTreeWalker(card,NodeFilter.SHOW_TEXT); let t; while(t=w.nextNode()){ if(!t.nodeValue.trim()) continue; const e=t.parentElement; if(!e||!e.getClientRects().length||e.closest('svg,.rep-share')) continue; const rg=document.createRange(); rg.selectNodeContents(t); const q=rg.getBoundingClientRect(); if(q.width<1) continue; L.push({t:t.nodeValue.trim(),q,fs:parseFloat(getComputedStyle(e).fontSize),num:/\\d/.test(t.nodeValue),chip:!!e.closest('.nova-kpi-delta')}); }
 const nums=L.filter(x=>x.num).sort((a,b)=>b.fs-a.fs), names=L.filter(x=>!x.num&&x.t.length>1&&!x.chip); if(!nums.length||!names.length) return null; const n=nums[0].q, m=names[0].q;
 const dx=Math.max(0,Math.max(n.left,m.left)-Math.min(n.right,m.right)), dy=Math.max(0,Math.max(n.top,m.top)-Math.min(n.bottom,m.bottom)); return {gap:Math.round(Math.hypot(dx,dy)),name:names[0].t.slice(0,18),num:nums[0].t.slice(0,16)}; };`;
const pairs = (sel) => ev(PAIR + `const out=[]; for(const c of document.querySelectorAll(arg)){ if(!c.getClientRects().length) continue; const g=pairGap(c); if(g) out.push(g); } return out`, sel);
const frameNow = () => ev(`const h=[...document.querySelectorAll('#novaPageView .nx-acct-title')].find(e=>e.getClientRects().length), sm=h&&h.querySelector('small'); const tab=document.querySelector('.nova-nav .nova-tab[data-page=reports]'), sale=document.querySelector('.nova-nav .nova-tab[data-page=sale]'); const items=[...document.querySelectorAll('#novaPageView .nx-rail .rep-secs .nx-item')].filter(e=>e.getClientRects().length).map(e=>e.textContent.trim()); const hr=h&&h.getBoundingClientRect(); const act=document.querySelector('#novaPageView .nx-rail .rep-secs .nx-item.active'); const m=document.getElementById('novaPageView'); return {ap:document.body.dataset.activePage, rsec:m&&m.dataset.rsec||'', h:h&&h.firstChild&&h.firstChild.textContent.trim(), sm:sm&&sm.textContent.trim(), h1:hr&&[Math.round(hr.left),Math.round(hr.top),Math.round(hr.width)], tabW:+getComputedStyle(tab).fontWeight, tabBg:getComputedStyle(tab).backgroundColor, saleBg:getComputedStyle(sale).backgroundColor, saleShadow:getComputedStyle(sale).boxShadow, frame:!!(m&&m.classList.contains('nx-frame')), items:items.length, act:act&&act.textContent.trim(), railW:Math.round((document.querySelector('#novaPageView .nx-rail')||{getBoundingClientRect(){return {width:0}}}).getBoundingClientRect().width)}`);
const LUM = `const lum=s=>{const m=s.match(/[\\d.]+/g).map(Number); const f=v=>{v/=255; return v<=0.03928? v/12.92: Math.pow((v+0.055)/1.055,2.4)}; return 0.2126*f(m[0])+0.7152*f(m[1])+0.0722*f(m[2])};
 const crOf=e=>{ let bg='rgb(255, 255, 255)', a=e; while(a){ const b=getComputedStyle(a).backgroundColor; const m=b.match(/[\\d.]+/g); if(m&&(m.length===3||+m[3]>0.9)){bg=b;break;} a=a.parentElement;} const l1=lum(getComputedStyle(e).color), l2=lum(bg); return Math.round(100*(Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05))/100; };`;

/* ====================== R142 sections (fan-boy 4 of 4, seventh pass) ====================== */
const MODE = EMPTY ? 'empty profile' : 'seeded profile';
const NAMES10 = ['الملخص', 'المبيعات', 'الربح والراكد', 'قائمة الدخل', 'الفلوس', 'المصروفات', 'الموردين', 'الاستلاف والتبديل', 'الفواتير والمرتجعات', 'العملاء والمديونيات'];
const DEAD = `const v=document.getElementById('novaPageView'); const bar=document.getElementById('nxEnd'); const barOn=bar&&bar.getClientRects().length; const lim=barOn?bar.getBoundingClientRect().top:v.getBoundingClientRect().bottom; let cb=0, kb=0; const vis=e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'; [...v.children].forEach(k=>{ if(k===bar||k.classList.contains('nx-rail')||!vis(k)) return; const cs=getComputedStyle(k); if(cs.position==='absolute'||cs.position==='fixed') return; kb=Math.max(kb,k.getBoundingClientRect().bottom); }); v.querySelectorAll('*').forEach(e=>{ if(e.closest('.nx-rail,#nxEnd')||!vis(e)) return; const own=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()); const t=e.tagName; if(own||/^(INPUT|BUTTON|SVG|IMG|TEXTAREA|SELECT|CANVAS)$/i.test(t)||(t==='TR')){ const r=e.getBoundingClientRect(); if(r.height>0&&r.width>0) cb=Math.max(cb,r.bottom); } }); const rail=v.querySelector('.nx-rail'); const rk=[...rail.children].filter(vis); const rb=rk.length?rk[rk.length-1].getBoundingClientRect().bottom:0; const rr=rail.getBoundingClientRect(); return {scrolls:v.scrollHeight>v.clientHeight+2, lim:Math.round(lim), content:Math.round(cb), cards:Math.round(kb), deadText:Math.round(lim-cb), deadCards:Math.round(lim-kb), railLast:Math.round(rb), railBottom:Math.round(rr.bottom), bar:!!barOn}`;
const LUMF = `const lum=c=>{const m=c.match(/[\\d.]+/g).map(Number); const f=x=>{x/=255; return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4)}; return .2126*f(m[0])+.7152*f(m[1])+.0722*f(m[2])}; const bgOf=e=>{ while(e){ const b=getComputedStyle(e).backgroundColor; const m=b.match(/[\\d.]+/g); if(m&&(m.length<4||+m[3]>.5)) return b; e=e.parentElement;} return 'rgb(255,255,255)'; }; const ratio=e=>{ const a=lum(getComputedStyle(e).color), b=lum(bgOf(e)); return +((Math.max(a,b)+.05)/(Math.min(a,b)+.05)).toFixed(2); };`;

/* ---------- 1. no dead white space: per-screen gap below the content ---------- */
await sec(1, 'dead space', async () => {
  await goAccounts(true); await approveIf('هاني'); if (!EMPTY) await seedExp();
  const bad = [], tab = [];
  for (const nm of NAMES10) {
    await goSecP(nm); await sleep(800); const r = await ev(DEAD); tab.push(nm + ': ' + (r.scrolls ? 'scrolls (no gap)' : 'cards→bar ' + r.deadCards + 'px, text→bar ' + r.deadText + 'px') + ', rail last→bottom ' + (r.railBottom - r.railLast) + 'px');
    await shotN('r142-1-' + NAMES10.indexOf(nm) + (EMPTY ? 'e' : 's'));
    if (!r.scrolls && r.bar && r.deadCards > 80) bad.push(nm + ' cards ' + r.deadCards);
    if (r.railBottom - r.railLast > 80) bad.push(nm + ' rail ' + (r.railBottom - r.railLast));
  }
  tab.forEach(t => M('gap ' + t.split(':')[0], t.slice(t.indexOf(':') + 2)));
  okk(1, `1.a ${W}×${H} (${MODE}): on every screen that does not scroll the last card ends ≤80px above the closing bar and the rail's last item ends ≤80px above the bottom edge${bad.length ? ' — ' + bad.join(' ; ') : ''}`, bad.length === 0);
});

/* ---------- 2. empty invoices / customers: one strip ≤72px, shift notes folded ---------- */
await sec(2, 'empty strip', async () => {
  await goAccounts(true); await approveIf('هاني'); if (!EMPTY) await seedExp();
  for (const nm of ['الفواتير والمرتجعات', 'العملاء والمديونيات']) {
    await goSecP(nm); await sleep(900);
    const r = await ev(`const c=document.querySelector('#novaPageView .nova-empty-card'); const n=document.getElementById('novaShiftNotes'); const rc=c&&c.getClientRects().length?c.getBoundingClientRect():null; const rn=n&&n.getClientRects().length?n.getBoundingClientRect():null; const f=n&&n.querySelector('.nsn-form'); return {strip:rc?Math.round(rc.height):null, notes:rn?Math.round(rn.height):null, folded:!!(n&&n.classList.contains('nx-nc')), formShown:!!(f&&f.getClientRects().length), btn:!!(n&&n.querySelector('.nx-nc-btn')&&n.querySelector('.nx-nc-btn').getClientRects().length), btnHere:c?!!c.querySelector('button'):false}`);
    M('empty ' + nm, r); await shotN('r142-2-' + (nm[0] === 'ا' && nm[1] === 'ل' && nm[2] === 'ف' ? 'inv' : 'cust') + (EMPTY ? 'e' : 's'));
    if (r.strip !== null) okk(2, `2.a ${W}×${H} (${MODE}): ${nm} — the empty state is ONE strip ${r.strip}px (≤72) with its button inside, the shift notes are folded to ${r.notes}px (≤72) behind «+ إضافة ملاحظة», no form shown`, r.strip <= 72 && r.btnHere && r.folded && !r.formShown && r.notes <= 72 && r.btn, JSON.stringify(r));
    else okk(2, `2.b ${W}×${H} (${MODE}): ${nm} — has real rows, so there is no empty strip and the notes keep their full form (${r.formShown})`, r.formShown || !r.folded);
  }
});

/* ---------- 3. empty hourly chart is a short strip; KPI cards hug their numbers ---------- */
await sec(3, 'hours chart', async () => {
  await goAccounts(true); await approveIf('هاني'); if (!EMPTY) await seedExp();
  await goSecP('الملخص'); await sleep(1300);
  const before = await ev(`const h=document.getElementById('novaRepHours'); return h&&h.getClientRects().length?{h:Math.round(h.getBoundingClientRect().height), flat:h.classList.contains('nx-h0')}:null`);
  if (!before) { okk(3, `3.a ${W}×${H} (${MODE}): no hourly chart is built on this profile (nothing to measure)`, true); }
  else {
    let after = before;
    if (!before.flat) { await ev(`document.querySelectorAll('#novaRepHours .rep-bars>i').forEach(i=>i.style.height='0%'); window.__nx614pass&&window.__nx614pass(); return 1`); await sleep(700); after = await ev(`const h=document.getElementById('novaRepHours'); const m=h.querySelector('.nx-h0m'); return {h:Math.round(h.getBoundingClientRect().height), flat:h.classList.contains('nx-h0'), msg:m?m.textContent:'', bars:h.querySelector('.rep-bars')&&h.querySelector('.rep-bars').getClientRects().length>0}`); }
    else after = Object.assign({}, before, await ev(`const m=document.querySelector('#novaRepHours .nx-h0m'); return {msg:m?m.textContent:''}`));
    M('hours chart', { with_bars_px: before.flat ? 'n/a (already empty)' : before.h, empty_px: after.h }); await shotN('r142-3-hours' + (EMPTY ? 'e' : 's'));
    okk(3, `3.a ${W}×${H} (${MODE}): with no sales the hourly chart is ${after.h}px (≤90, was ${before.flat ? 'n/a' : before.h}) with a calm message «${after.msg}»`, after.flat && after.h <= 90 && !!after.msg && after.bars !== true);
  }
  await goSecP('الفلوس'); await sleep(900);
  const k = await ev(`return [...document.querySelectorAll('#novaRepMoney .rep-mc')].filter(e=>e.getClientRects().length).map(e=>{ const kids=[...e.children].filter(c=>c.getClientRects().length); const last=kids[kids.length-1].getBoundingClientRect().bottom; return {h:Math.round(e.getBoundingClientRect().height), slack:Math.round(e.getBoundingClientRect().bottom-last)}; })`);
  M('money cards (height / padding under the last line)', k);
  okk(3, `3.b ${W}×${H} (${MODE}): the money cards end right under their last line (slack ≤20px under the content; heights ${k.map(x => x.h).join('/')}px)`, k.length > 0 && k.every(x => x.slack <= 20));
});

/* ---------- 4. no clipped text: the customers note, the log window ---------- */
await sec(4, 'clipping', async () => {
  await goAccounts(true); await approveIf('هاني'); if (!EMPTY) await seedExp();
  await goSecP('العملاء والمديونيات'); await sleep(1000);
  const t = await ev(`const s=[...document.querySelectorAll('#novaPageView .nx-tnote>span')].filter(e=>e.getClientRects().length)[0]; if(!s) return null; return {txt:s.textContent, clip:getComputedStyle(s).overflow!=='visible'&&(s.scrollWidth>s.clientWidth+1||s.scrollHeight>s.clientHeight+3), title:(s.parentElement.getAttribute('title')||'').length}`);
  if (t) { M('customers test note', t); okk(4, `4.a ${W}×${H} (${MODE}): the hidden-tests line «${t.txt}» is fully visible (no ellipsis) and the full sentence is in the tooltip`, !t.clip && t.title > t.txt.length); } else okk(4, `4.a ${W}×${H} (${MODE}): no test customers → no test line to clip`, true);
  await ev(`const k='nova-rx-activity-v1'; let a=[]; try{a=JSON.parse(localStorage.getItem(k)||'[]')}catch(e){} const kinds=['adj','recv','sale','open']; for(let i=0;i<16;i++) a.unshift({at:new Date(Date.now()-i*3600e3).toISOString(), by:'هاني', kind:kinds[i%4], ref:'حركة اختبار رقم '+(i+1)+' — صنف تجريبي للسجل'}); localStorage.setItem(k, JSON.stringify(a)); return a.length`);
  await goInv(); await sleep(700); await page.locator('#nxActLogBtn').first().click(); await sleep(1100);
  const L = await ev(`const b=document.querySelector('#nxActLog .nx-al-body'); if(!b) return null; const bb=b.getBoundingClientRect(); const rows=[...b.querySelectorAll('tbody tr')].filter(r=>!r.hidden); let full=0, cut=0; rows.forEach(r=>{ const q=r.getBoundingClientRect(); if(q.top>=bb.top-1&&q.bottom<=bb.bottom+1) full++; else if(q.top<bb.bottom-2&&q.bottom>bb.bottom+2) cut++; }); return {rows:rows.length, full, cut, body:Math.round(bb.height), scroll:b.scrollHeight>b.clientHeight+2}`);
  M('activity log window', L); await shotN('r142-4-log' + (EMPTY ? 'e' : 's'));
  okk(4, `4.b ${W}×${H} (${MODE}): the log window shows ${L && L.full} whole rows of ${L && L.rows} and ${L && L.cut} cut rows (must be 0; a shadow / scrollbar says there is more)`, !!L && L.cut === 0 && (L.full >= Math.min(L.rows, 8)) && (L.full >= 10 || L.scroll));
  await page.keyboard.press('Escape'); await sleep(400);
});

/* ---------- 5. small texts ≥13px and readable ---------- */
await sec(5, 'small texts', async () => {
  await goAccounts(true); await approveIf('هاني'); if (!EMPTY) await seedExp();
  await goSecP('المصروفات'); await sleep(900);
  const rows = await ev(LUMF + `const q=(n,s)=>{ const e=document.querySelector(s); if(!e||!e.getClientRects().length) return [n,null]; const cs=getComputedStyle(e); return [n,{px:parseFloat(cs.fontSize), w:cs.fontWeight, color:cs.color, ratio:ratio(e)}]; }; return [q('backup line','#nxAbStatus'),q('closing bar','#nxEnd span'),q('closing bar bold','#nxEnd b'),q('rail group title','.nx-rail .rep-grp'),q('build stamp','#nxBuild'),q('session chip','#nxScopeChip')]`);
  await goInv(); await sleep(600); await page.locator('#nxActLogBtn').first().click(); await sleep(900);
  const lg = await ev(`const q=(n,s)=>{ const e=document.querySelector(s); if(!e||!e.getClientRects().length) return [n,null]; const cs=getComputedStyle(e); return [n,{px:parseFloat(cs.fontSize), w:cs.fontWeight, color:cs.color}]; }; return [q('log subtitle','#nxActLog .nx-al-sub'),q('log count','#nxActLog .nx-al-q small'),q('log header','#nxActLog th')]`);
  await page.keyboard.press('Escape'); await sleep(300);
  const all = rows.concat(lg); all.forEach(([n, v]) => M(n, v ? `${v.px}px / ${v.w} / ${v.color}${v.ratio ? ' / contrast ' + v.ratio + ':1' : ''}` : 'not on screen'));
  const bad = all.filter(([n, v]) => v && (v.px < 13 || (v.ratio && v.ratio < 7))).map(([n]) => n);
  okk(5, `5.a ${W}×${H} (${MODE}): backup line, closing bar, sidebar group titles, build stamp, session chip and the log texts are all ≥13px, and the light-theme ones have contrast ≥7:1${bad.length ? ' — ' + bad.join(', ') : ''}`, bad.length === 0);
});

/* ---------- 6. one button language; the undo button is quiet when there is nothing to undo ---------- */
await sec(6, 'buttons', async () => {
  await goAccounts(true); await approveIf('هاني'); if (!EMPTY) await seedExp();
  const BT = `return [...document.querySelectorAll('#novaPageView button.btn, #novaPageView #nxAcctBar button, #novaPageView .nsa-hero button')].filter(e=>e.getClientRects().length&&!e.closest('.nx-rail,table,#novaShiftNotes,.rep-share')).map(e=>{ const c=getComputedStyle(e); return {t:e.textContent.trim().slice(0,14), r:parseFloat(c.borderTopLeftRadius), h:Math.round(e.getBoundingClientRect().height), bg:c.backgroundColor, bd:c.borderTopColor, color:c.color}; })`;
  const seen = {};
  for (const nm of ['الملخص', 'الموردين', 'المصروفات']) {
    await goSecP(nm); await sleep(800); seen[nm] = await ev(BT); await shotN('r142-6-' + NAMES10.indexOf(nm) + (EMPTY ? 'e' : 's'));
    const undo = await ev(`const u=document.getElementById('nxUndoBtn'); return u?{shown:u.getClientRects().length>0, disabled:u.disabled}:null`);
    okk(6, `6.a ${W}×${H} (${MODE}): ${nm} — with nothing to undo the undo button is not on the header (${JSON.stringify(undo)})`, !undo || !undo.disabled || !undo.shown);
  }
  const flat = Object.values(seen).flat(), radii = [...new Set(flat.map(b => b.r))], prim = [...new Set(flat.filter(b => b.bg === 'rgb(21, 122, 61)').map(b => b.bd))], hs = flat.map(b => b.h);
  M('buttons in the headers', { radii, primaryBorders: prim, heights: [...new Set(hs)] });
  okk(6, `6.b ${W}×${H} (${MODE}): header buttons share one corner radius (${radii.join('/')}px, no pills), one primary green and heights within 32–44px (the small test-toggle is 34)`, radii.length === 1 && radii[0] < 20 && hs.every(h => h >= 32 && h <= 46) && prim.length <= 1, JSON.stringify(flat.slice(0, 8)));
});

/* ---------- 7. the session chip and the build stamp sit on the edge, off the content ---------- */
await sec(7, 'chip & stamp', async () => {
  await goAccounts(true); await approveIf('هاني'); if (!EMPTY) await seedExp();
  const bad = [];
  for (const nm of NAMES10) {
    await goSecP(nm); await sleep(700);
    const r = await ev(`const R=s=>{ const e=document.querySelector(s); if(!e||!e.getClientRects().length) return null; const q=e.getBoundingClientRect(); return {l:q.left,t:q.top,r:q.right,b:q.bottom}; }; const chip=R('#nxScopeChip'), st=R('#nxBuild'); const hit=[]; const vw=document.getElementById('novaPageView').getBoundingClientRect(), vb=vw.bottom, vt0=vw.top; const vis=e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'; document.querySelectorAll('#novaPageView *').forEach(e=>{ if(!vis(e)) return; const own=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()); if(!(own||/^(INPUT|BUTTON|TEXTAREA|SELECT)$/.test(e.tagName))) return; const q=e.getBoundingClientRect(); if(!q.width||!q.height||q.top>=vb||q.bottom<=vt0) return; [['chip',chip],['stamp',st]].forEach(([n,x])=>{ if(x&&q.left<x.r&&q.right>x.l&&q.top<x.b&&Math.min(q.bottom,vb)>x.t) hit.push(n+'×'+(e.textContent||e.tagName).trim().slice(0,14)); }); }); return {chip, st, hit:[...new Set(hit)], vh:innerHeight}`);
    if (r.hit.length) bad.push(nm + ': ' + r.hit.join(','));
    if (r.st && r.st.b < r.vh - 24) bad.push(nm + ': stamp floats ' + Math.round(r.vh - r.st.b) + 'px above the edge');
    if (r.chip && r.chip.b < r.vh - 24) bad.push(nm + ': chip floats ' + Math.round(r.vh - r.chip.b) + 'px above the edge');
    if (nm === NAMES10[5]) { M('chip / stamp rects (expenses)', r); await shotN('r142-7-chip' + (EMPTY ? 'e' : 's')); }
  }
  okk(7, `7.a ${W}×${H} (${MODE}): on all 10 screens neither the session chip nor the build stamp covers any text/control, and both sit within 24px of the bottom edge${bad.length ? ' — ' + bad.join(' ; ') : ''}`, bad.length === 0);
});

/* ====================== summary ====================== */
for (let i = 1; i <= 7; i++) { if (!A118[i - 1].length && run(i)) console.log('FAIL [item ' + i + '] no assertion ran'); }
const fails = A118.flat().filter(x => !x).length + errors.filter(e => !/ResizeObserver|Failed to load resource|net::/.test(e)).length;
console.log(fails ? 'FAIL ' + fails : 'ALL PASS ' + A118.flat().length);
console.log('console errors', JSON.stringify(errors.slice(0, 5)));
await browser.close();
process.exit(fails ? 1 : 0);
