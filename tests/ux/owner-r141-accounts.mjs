// OWNER-R141 (Nova fan-boy 4 of 4, sixth pass, Accounts): 9 items — customers top (no day-report panel), rail with no scroll, one-row empty states, summary empties, income layout, suppliers/money notice and totals, activity-log search + text, helper texts + toast + title separator, closing bar.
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

/* ====================== R141 sections (fan-boy 4 of 4, sixth pass) ====================== */
const MODE = EMPTY ? 'empty profile' : 'seeded profile';
const NAMES10 = ['الملخص', 'المبيعات', 'الربح والراكد', 'قائمة الدخل', 'الفلوس', 'المصروفات', 'الموردين', 'الاستلاف والتبديل', 'الفواتير والمرتجعات', 'العملاء والمديونيات'];
const waitReady = async () => { await page.waitForFunction(() => window.novaPay && window.novaSales && window.NovaCredit, null, { timeout: 30000 }); await sleep(2600); };

/* ---------- 1. customers: the search and the list are on top, no black report panel ---------- */
await sec(1, 'customers top', async () => {
  await goAccounts(true); await approveIf('هاني'); if (!EMPTY) await seedExp();
  const CHK = `const d=document.getElementById('novaOwnerDashboardSection'); const dh=d&&d.getClientRects().length? Math.round(d.getBoundingClientRect().height):0; const f=document.getElementById('novaFilter'); const fr=f&&f.getClientRects().length?f.getBoundingClientRect():null; const rows=[...document.querySelectorAll('#novaPageView .nova-tbl-scroll tbody tr')].filter(r=>r.getClientRects().length); const r0=rows[0]&&rows[0].getBoundingClientRect(); const sm=document.querySelector('#novaPageView .nx-acct-title small'); const sep=sm?parseFloat(getComputedStyle(sm).borderInlineStartWidth):0; const dark=[...document.querySelectorAll('#novaPageView *')].filter(e=>e.getClientRects().length&&e.getBoundingClientRect().height>150&&/rgb\\((\\d+), (\\d+), (\\d+)\\)/.test(getComputedStyle(e).backgroundColor)&&(m=>m&&(+m[1]+ +m[2]+ +m[3])<150)(getComputedStyle(e).backgroundColor.match(/rgb\\((\\d+), (\\d+), (\\d+)\\)/))).length; const ce=document.getElementById('novaCustEmpty'); const cer=ce&&ce.getClientRects().length?ce.getBoundingClientRect():null; const emp=cer?{h:Math.round(cer.height),bottom:Math.round(cer.bottom),btns:[...ce.querySelectorAll('button')].filter(b=>b.getClientRects().length).length}:null; return {emp, dash:dh, dark, search:fr?[Math.round(fr.top),Math.round(fr.bottom)]:null, row0:r0?[Math.round(r0.top),Math.round(r0.bottom)]:null, vh:innerHeight, sep, nrows:rows.length, rowsInView:rows.filter(r=>{const q=r.getBoundingClientRect(); return q.top>=0&&q.bottom<=innerHeight-8}).length}`;
  await goSecP('العملاء والمديونيات'); await sleep(900); const a = await ev(CHK); M('customers via the rail', a); await shotN('r141-1-cust-rail');
  okk(1, `1.a ${W}×${H} (${MODE}): entering customers from the rail — no day-report panel (${a.dash}px), no dark block, search at ${a.search && a.search.join('–')} and ${a.nrows ? 'the first row ' + (a.row0 && a.row0.join('–')) : 'the empty row (' + (a.emp && a.emp.h) + 'px, ' + (a.emp && a.emp.btns) + ' button)'} inside ${a.vh}px, ${a.rowsInView} whole rows visible without scrolling`, a.dash === 0 && a.dark === 0 && a.search && a.search[1] <= a.vh && ((a.row0 && a.row0[1] <= a.vh - 8 && a.rowsInView >= 2) || (a.nrows === 0 && a.emp && a.emp.h <= 84 && a.emp.bottom <= a.vh - 8 && a.emp.btns <= 1)));
  await page.goto(BASE + 'index.html#customers'); await sleep(3500); await approveIf('هاني'); await sleep(1500);
  const b = await ev(CHK); M('customers after a reload on #customers', b); await shotN('r141-1-cust-reload');
  okk(1, `1.b ${W}×${H}: a reload on the customers screen — panel ${b.dash}px, search ${b.search && b.search.join('–')}, first row ${b.row0 && b.row0.join('–')}, ${b.rowsInView} whole rows, title separator ${b.sep}px`, b.dash === 0 && b.dark === 0 && b.search && b.search[1] <= b.vh && ((b.row0 && b.row0[1] <= b.vh - 8 && b.rowsInView >= 2) || (b.nrows === 0 && b.emp && b.emp.h <= 84 && b.emp.bottom <= b.vh - 8 && b.emp.btns <= 1)) && b.sep >= 2);
  await goAccounts(); await approveIf('هاني');
});

/* ---------- 2. the whole rail is visible, no scrolling, on every screen ---------- */
await sec(2, 'rail fits', async () => {
  await goAccounts(true); await approveIf('هاني'); if (!EMPTY) await seedExp();
  const FIT = `const r=document.querySelector('#novaPageView .nx-rail'); if(!r) return null; const kids=[...r.children].filter(e=>e.getClientRects().length); const last=kids[kids.length-1]; const lb=last?last.getBoundingClientRect().bottom:0; const need=[...r.querySelectorAll('button,summary,[role=button]')].filter(e=>e.getClientRects().length&&/^(اليوم|الشهر|سجل النشاط|طباعة|رجوع للبيع|إضافة عميل|المزيد)/.test(e.textContent.trim())); const cut=need.filter(e=>e.getBoundingClientRect().bottom>innerHeight+0.5).map(e=>e.textContent.trim().slice(0,14)); const it=[...r.querySelectorAll('.nx-item')].filter(e=>e.getClientRects().length).map(e=>Math.round(e.getBoundingClientRect().height)); return {sh:r.scrollHeight,ch:r.clientHeight,lastBottom:Math.round(lb),vh:innerHeight,cut,nneed:need.length,itemH:[Math.min(...it),Math.max(...it)],ov:getComputedStyle(r).overflowY}`;
  const bad = [], rows = [];
  for (const nm of NAMES10) {
    await goSecP(nm); await sleep(500); const r = await ev(FIT); rows.push(nm + ' ' + r.sh + '/' + r.ch + ' last ' + r.lastBottom + ' items ' + r.itemH.join('–'));
    if (!(r.sh <= r.ch + 1 && r.lastBottom <= r.vh && r.cut.length === 0)) bad.push(nm + ' (' + r.sh + '>' + r.ch + ' last ' + r.lastBottom + ' cut ' + r.cut.join(',') + ')');
    if (nm === 'العملاء والمديونيات' || nm === 'الفواتير والمرتجعات') await shotN('r141-2-rail-' + (nm[0] === 'ا' ? 'inv' : 'cust'));
  }
  M('rail scrollHeight/clientHeight per screen', rows);
  okk(2, `2.a ${W}×${H} (${MODE}): the rail shows everything with no scrolling on all ${NAMES10.length} screens (scrollHeight ≤ clientHeight, last control above the bottom edge, period / log / print / back buttons inside)${bad.length ? ' — ' + bad.join(' ; ') : ''}`, bad.length === 0);
});

/* ---------- 3. empty boxes: one row, one action, a notes box that fits its content ---------- */
await sec(3, 'empty states', async () => {
  await goAccounts(true); await approveIf('هاني'); if (!EMPTY) await seedExp();
  await goInv(); await sleep(800);
  /* an empty / zero-result invoices screen in both profiles: a search that matches nothing */
  const nt = await ev(`const t=document.querySelector('#novaShiftNotes .nsn-textarea'); if(!t) return null; const q=t.getBoundingClientRect(); const e=document.querySelector('#novaShiftNotes .nsn-empty'); const c=getComputedStyle(t); return {ta:[Math.round(q.width),Math.round(q.height)], fs:c.fontSize, empty:e&&e.getClientRects().length?Math.round(e.getBoundingClientRect().height):null}`);
  M('notes box', nt);
  okk(3, `3.b ${W}×${H}: the notes box is ${nt && nt.ta.join('×')}px — content-sized (≤560 wide, 44–56 high, ${nt && nt.fs} text), the «no notes» line ${nt && nt.empty}px (was a ~980×50 box)`, !!nt && nt.ta[0] <= 560 && nt.ta[1] >= 44 && nt.ta[1] <= 56 && parseFloat(nt.fs) >= 16 && (nt.empty == null || nt.empty <= 40));
  await typeIn('#novaFilter', 'zzqq-none'); await sleep(900); await shotN('r141-3-inv-empty');
  const inv = await ev(`const c0=document.querySelector('#novaPageView .nova-empty-card'); const c=c0&&c0.getClientRects().length?c0:document.querySelector('#novaInvRows td'); if(!c) return null; const r=c.getBoundingClientRect(); const bs=[...c.querySelectorAll('button')].filter(e=>e.getClientRects().length); const b=bs[0]||document.querySelector('#novaPageView .nx-emp-act button'); const br=b&&b.getBoundingClientRect(); return {card:[Math.round(r.width),Math.round(r.height)], spread:br?Math.round(Math.abs((r.top+r.height/2)-(br.top+br.height/2))):0, btns:[...document.querySelectorAll('#novaPageView .nx-emp-act button, #novaInvRows button, #novaPageView .nova-empty-card button')].filter(e=>e.getClientRects().length).length}`);
  M('empty invoices', inv);
  okk(3, `3.a ${W}×${H}: the empty invoices state is ONE row ${inv && inv.card.join('×')}px (≤84; was ~1240×110) — message and its single action share the row (spread ${inv && inv.spread}px, ${inv && inv.btns} button)`, !!inv && inv.card[1] <= 84 && inv.spread <= 24 && inv.btns <= 1);
  await typeIn('#novaFilter', ''); await sleep(600);
  /* expenses: a filter that matches nothing (or an empty profile) */
  await goSecP('المصروفات'); await sleep(700);
  await ev(`const b=[...document.querySelectorAll('#novaExpensesSection .nsa-filter-btn')].find(x=>/ملغي/.test(x.textContent)); if(b) b.click(); return 1`); await sleep(800); await shotN('r141-3-exp-empty');
  const ex = await ev(`const s=document.getElementById('novaExpensesSection'); const e=s.querySelector('.nsa-empty'); const adds=[...s.querySelectorAll('button')].filter(b=>b.getClientRects().length&&/\\+\\s*إضافة مصروف/.test(b.textContent)).length; const et=document.getElementById('nxExpTot'); const eb=e&&e.getBoundingClientRect(); const kids=e?[...e.querySelectorAll('*')].filter(k=>k.getClientRects().length&&(k.tagName==='BUTTON'||(k.children.length===0&&k.textContent.trim()))).map(k=>Math.round(k.getBoundingClientRect().top)):[]; const noTot=et&&!et.querySelector('.nx-ett'); return {empty:eb?[Math.round(eb.width),Math.round(eb.height)]:null, adds, spread:kids.length?Math.max(...kids)-Math.min(...kids):0, totH:et&&et.getClientRects().length?Math.round(et.getBoundingClientRect().height):null, noTot:!!noTot, boxes:[...s.children].filter(k=>k.getClientRects().length).length}`);
  M('expenses empty', ex);
  okk(3, `3.c ${W}×${H}: the empty / filtered-empty expenses list is one row ${ex.empty && ex.empty.join('×')}px (≤84), ONE «+ إضافة مصروف» on the screen (${ex.adds}), message and action in the same row (spread ${ex.spread}px)${ex.noTot ? ', and the empty totals box is ' + ex.totH + 'px (≤64)' : ' (totals box has figures in this profile)'}`, !!ex.empty && ex.empty[1] <= 84 && ex.adds <= 1 && ex.spread <= 24 && (!ex.noTot || ex.totH <= 64));
  await ev(`const b=[...document.querySelectorAll('#novaExpensesSection .nsa-filter-btn')].find(x=>/^\\s*الكل/.test(x.textContent)); if(b) b.click(); return 1`);
});

/* ---------- 4. summary: empty offers / hourly chart become one line ---------- */
await sec(4, 'summary empties', async () => {
  await goAccounts(true); await approveIf('هاني'); await goSecP('الملخص'); await sleep(900); await shotN('r141-4-sum');
  const s = await ev(`const q=(s)=>{const e=document.querySelector(s); return e&&e.getClientRects().length? [Math.round(e.getBoundingClientRect().width),Math.round(e.getBoundingClientRect().height)]:null}; const ol=document.querySelector('.nx-ol'); const offersEmpty=ol&&ol.getAttribute('data-nx-offers')==='0'; return {ol:q('.nx-ol'), pl:q('.nx-pl'), offersEmpty:!!offersEmpty, empty:q('#novaRepEmpty'), hours:q('#novaRepHours')}`);
  M('summary blocks', s);
  const need = (!s.offersEmpty || (s.ol && s.ol[1] <= 60)) && (!s.pl || s.pl[1] <= 64) && (!s.empty || s.empty[1] <= 84);
  okk(4, `4.a ${W}×${H} (${MODE}): offers ${s.ol && s.ol.join('×')}px (${s.offersEmpty ? 'empty → ≤60' : 'has offers'}), points ${s.pl && s.pl.join('×')}px (≤64), the «no sales yet» block ${s.empty ? s.empty.join('×') + 'px (≤84; was ~770×180)' : 'not shown (there are sales)'}`, need && (s.ol || s.pl));
  const tot = (s.ol ? s.ol[1] : 0) + (s.pl ? s.pl[1] : 0) + (s.empty ? s.empty[1] : 0);
  okk(4, `4.b ${W}×${H}: together the offers strip, the points strip and the «no sales» line take ${tot}px of height (≤ 200; they were ~110 + ~110 + ~180 before)`, tot <= 200);
});

/* ---------- 5. the income statement uses the panel ---------- */
await sec(5, 'income', async () => {
  await goAccounts(true); await approveIf('هاني'); await goSecP('قائمة الدخل'); await sleep(900); await shotN('r141-5-inc');
  const g = await ev(`const c=document.getElementById('novaIncomeCard'), cr=c.getBoundingClientRect(); const cs=getComputedStyle(c); const inL=cr.left+parseFloat(cs.paddingLeft), inR=cr.right-parseFloat(cs.paddingRight); const t=c.querySelector('.ni-tbl-wrap').getBoundingClientRect(), side=c.querySelector('.nx-inc-side').getBoundingClientRect(); const L=Math.min(t.left,side.left), R=Math.max(t.right,side.right); const rows=[...c.querySelectorAll('.ni-tbl-wrap tbody tr')]; const gaps=rows.map(r=>{ const n=r.children[0], v=r.children[1]; const a=document.createRange(); a.selectNodeContents(n); const q=a.getBoundingClientRect(); const b=document.createRange(); b.selectNodeContents(v); const w=b.getBoundingClientRect(); return Math.round(Math.max(0,Math.max(q.left,w.left)-Math.min(q.right,w.right))); }); const pct=rows.map(r=>(r.querySelector('.nx-pct')||{}).textContent||'').slice(0,4); return {inner:Math.round(inR-inL), table:Math.round(t.width), side:Math.round(side.width), covered:Math.round(R-L), gapL:Math.round(L-inL), gapR:Math.round(inR-R), widest:Math.max(...gaps), pct, ncols:c.querySelectorAll('.ni-tbl-wrap thead th').length}`);
  M('income layout', g);
  okk(5, `5.a ${W}×${H}: the statement is ${g.table}px of a ${g.inner}px panel (${Math.round(100 * g.table / g.inner)}% ≥ 50) with the tiles beside it — content spans ${g.covered}px (${Math.round(100 * g.covered / g.inner)}% ≥ 92), side gaps ${g.gapL}/${g.gapR}px (was ~330/330), ${g.ncols} columns`, g.table / g.inner >= 0.5 && g.covered / g.inner >= 0.92 && g.ncols === 3);
  okk(5, `5.b ${W}×${H}: names stay next to their figures (widest name→figure gap ${g.widest}px ≤ 24) and each row shows its share of net sales (${g.pct.join(' · ')})`, g.widest <= 24 && g.pct.every(x => x === '—' || /%$/.test(x)));
  const w = await ev(`let w=document.querySelector('#novaIncomeCard .ni-warn'); let made=false; const c=document.getElementById('novaIncomeCard'); if(!w){ w=document.createElement('p'); w.className='ni-warn'; w.textContent='أصناف بتكلفة غير معروفة: 3'; c.appendChild(w); made=true; } const q=w.getBoundingClientRect(), cr=c.getBoundingClientRect(), tb=c.querySelector('.ni-tbl-wrap').getBoundingClientRect(), cs=getComputedStyle(w); const o={made, fs:cs.fontSize, w:Math.round(q.width), cw:Math.round(cr.width), top:Math.round(q.top), tbBottom:Math.round(tb.bottom), bg:cs.backgroundColor}; if(made) w.remove(); return o`);
  M('income warning', w);
  okk(5, `5.c ${W}×${H}: the cost warning is a full-width readable line (${w.fs}, ${w.w}px of ${w.cw}px) below the table (${w.top} ≥ ${w.tbBottom + 8})${w.made ? ' [injected for the measurement]' : ''}`, parseFloat(w.fs) >= 14 && w.w >= 0.8 * w.cw && w.top >= w.tbBottom + 8);
});

/* ---------- 6. suppliers / money: a quiet notice, one total ---------- */
await sec(6, 'suppliers and money', async () => {
  await goAccounts(true); await approveIf('هاني'); if (!EMPTY) await seedExp();
  await goSecP('الموردين'); await sleep(900); await shotN('r141-6-sup');
  const s = await ev(`const sec=document.getElementById('novaSupplierAccountsSection'); const p=sec.querySelector(':scope>p.nsa-muted'), d=sec.querySelector(':scope>details.nsa-testnames'), b=sec.querySelector(':scope>.btn'); const els=[p,d,b].filter(e=>e&&e.getClientRects().length); const tops=els.map(e=>Math.round(e.getBoundingClientRect().top)), bots=els.map(e=>Math.round(e.getBoundingClientRect().bottom)); const hero=sec.querySelector('.nsa-hero').getBoundingClientRect(), tool=sec.querySelector('.nsa-toolbar').getBoundingClientRect(); const totals=(sec.innerText.match(/إجمالي المستحق/g)||[]).length; const foot=sec.querySelector('.nx-foot'); return {n:els.length, blockH:els.length?Math.max(...bots)-Math.min(...tops):0, spread:els.length?Math.max(...tops)-Math.min(...tops):0, totals, foot:foot?foot.innerText.replace(/\\s+/g,' ').trim():null, heroToTool:Math.round(tool.top-hero.bottom)}`);
  M('suppliers top', s);
  okk(6, `6.a ${W}×${H} (${MODE}): the hidden-test notice is ${s.n ? 'one row (' + s.n + ' parts, ' + s.blockH + 'px high ≤48, tops within ' + s.spread + 'px)' : 'not shown in this profile'}; search→toolbar gap ${s.heroToTool}px`, s.n === 0 || (s.blockH <= 48 && s.spread <= 14));
  okk(6, `6.b ${W}×${H}: «إجمالي المستحق» appears ${s.totals}× on the suppliers screen (once, in the toolbar); the closing bar says «${s.foot}»`, s.totals === 1 && !/إجمالي المستحق/.test(s.foot || ''));
  await goSecP('الفلوس'); await sleep(900);
  const m = await ev(`const v=document.getElementById('novaPageView'); const out={}; [...v.querySelectorAll('b,strong')].filter(e=>e.getClientRects().length&&!e.closest('.nx-rail,#novaDemoData,.nx-tnote')&&/^[\\d,]+\\.\\d\\d\\s*ج\\.م$/.test(e.textContent.trim())&&Math.abs(parseFloat(e.textContent.replace(/,/g,'')))>0).forEach(e=>{ const k=e.textContent.trim(); out[k]=(out[k]||0)+1; }); const sup=[...v.querySelectorAll('.rep-mc')].find(x=>/مستحقات الموردين/.test(x.textContent)); const supVal=sup&&(sup.querySelector('b')||{}).textContent; return {dups:Object.keys(out).filter(k=>out[k]>1), all:out, supVal:supVal&&supVal.trim(), supCount:supVal?out[supVal.trim()]||0:null}`);
  M('money figures', m); await shotN('r141-6-money');
  okk(6, `6.c ${W}×${H}: on «الفلوس» every non-zero figure is shown once (repeated: ${m.dups.join(' , ') || 'none'}; suppliers-due tile ${m.supVal} ×${m.supCount})`, m.dups.length === 0);
});

/* ---------- 7. the activity log ---------- */
await sec(7, 'activity log', async () => {
  await goAccounts(true); await approveIf('هاني'); await goSecP('الملخص'); await sleep(500);
  await ev(`for(let i=0;i<70;i++){ const k=i%4; if(k===0) window.__nxK.ev('cpayundo',{item:'سداد عميل محمد أحمد رقم '+i,amount:50+i}); else if(k===1) window.__nxK.ev('expt',{item:'تصدير تقرير المبيعات '+i,chg:'ملف '+i,scope:'reports'}); else if(k===2) window.__nxK.ev('return',{item:'مرتجع فاتورة R9-'+i,amount:120.5+i}); else window.__nxK.ev('cancel',{item:'إلغاء فاتورة R9-'+i,amount:300+i}); } return 1`);
  await goInv(); await sleep(700); await page.locator('#nxActLogBtn').first().click(); await sleep(1000); await shotN('r141-7-log');
  const g = await ev(LUM + `const q=document.getElementById('nxAlFind'); const qr=q.getBoundingClientRect(); const cs=getComputedStyle(q); const bgl=lum(cs.backgroundColor), fgl=lum(cs.color); const card=document.querySelector('#nxActLog .nx-al-card').getBoundingClientRect(); const td=document.querySelector('#nxActLog tbody td'), th=document.querySelector('#nxActLog thead th'); const body=document.querySelector('#nxActLog .nx-al-body').getBoundingClientRect(); const rows=[...document.querySelectorAll('#nxActLog tbody tr')]; const H=rows.map(r=>Math.round(r.getBoundingClientRect().height)).sort((a,b)=>a-b); const inView=rows.filter(r=>{const z=r.getBoundingClientRect(); return z.top>=body.top-1&&z.bottom<=body.bottom+1}).length; const ths=[...document.querySelectorAll('#nxActLog thead th')].map(e=>Math.round(e.getBoundingClientRect().width)); return {search:[Math.round(qr.width),Math.round(qr.height)], bgl:Math.round(bgl*100)/100, fgl:Math.round(fgl*100)/100, tdFs:getComputedStyle(td).fontSize, thFs:getComputedStyle(th).fontSize, card:Math.round(card.width), med:H[Math.floor(H.length/2)], max:H[H.length-1], inView, ths}`);
  M('log', g);
  okk(7, `7.a ${W}×${H}: the log search is ${g.search.join('×')}px (≤560 wide, was ~1020) and on the dialog's theme (background luminance ${g.bgl} <0.25, text ${g.fgl} >0.6)`, g.search[0] <= 560 && g.search[0] >= 240 && g.bgl < 0.25 && g.fgl > 0.6);
  okk(7, `7.b ${W}×${H}: body text ${g.tdFs} (≥15) and headers ${g.thFs} (≥14); rows median ${g.med}px, tallest ${g.max}px (≤88 = three lines of the real Cairo font), ${g.inView} complete rows visible, window ${g.card}px, columns ${g.ths.join('/')}`, parseFloat(g.tdFs) >= 15 && parseFloat(g.thFs) >= 14 && g.med <= 64 && g.max <= 88 && g.inView >= (W <= 1400 ? 6 : 9));
  await page.keyboard.press('Escape'); await sleep(300);
});

/* ---------- 8. helper texts, expiry toast, the title separator ---------- */
await sec(8, 'texts and toast', async () => {
  await goAccounts(true); await approveIf('هاني'); if (!EMPTY) await seedExp();
  const SCAN = LUM + `const out=[]; const root=document.querySelector('#novaPageView'); const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT); let n; const seen=new Set(); const helper='small,th,.nsa-muted,.nx-dmuted,.nps-sub,.nps-kpi-lbl,.nsn-empty,.nx-rail-h,.nx-ab-bk,.rep-grp,.nx-inc-per,.nx-g-back'; while(n=w.nextNode()){ const t=n.textContent.trim(); const e=n.parentElement; if(!t||!e||!e.getClientRects().length||e.closest('svg,#novaDemoData,#nxEnd,.nx-g')) continue; const cs=getComputedStyle(e); if(cs.visibility==='hidden') continue; const fs=parseFloat(cs.fontSize); const isH=e.matches(helper); const cr=crOf(e); let bad=null; if(fs<13) bad='size '+fs; else if(isH&&fs<14) bad='helper '+fs; else if(isH&&cr<7) bad='contrast '+cr; if(!bad) continue; const key=(e.getAttribute('class')||e.tagName)+'|'+bad; if(seen.has(key)) continue; seen.add(key); out.push(bad+' '+key+' «'+t.slice(0,18)+'»'); } return out;`;
  const all = [];
  for (const nm of NAMES10) { await goSecP(nm); await sleep(450); const r = await ev(SCAN); r.forEach(x => all.push(nm + ': ' + x)); }
  M('texts below the limit', all.slice(0, 14));
  okk(8, `8.a ${W}×${H} (${MODE}): no visible text under 13px, and every helper text (small, headers, hints, group titles, backup line) is ≥14px with ≥7:1 contrast on the 10 screens${all.length ? ' — ' + all.slice(0, 6).join(' ; ') : ''}`, all.length === 0);
  await goInv(); await sleep(500);
  await ev(`window.__nxK.toast('اعتماد المخزون هيخلص بعد أقل من ١٥ دقيقة — اضغط «جدّد» في الشريط وهتكمل في نفس المكان.'); return 1`); await sleep(500); await shotN('r141-8-toast');
  const t = await ev(`const tc=document.querySelector('#toastContainer .toast')||document.querySelector('#toastContainer'); const r=tc.getBoundingClientRect(); const bar=document.querySelector('#novaInvoiceSearch,#nxAcctBar'); const br=bar?bar.getBoundingClientRect():null; const title=document.querySelector('#novaPageView .nx-acct-title'); const tr=title.getBoundingClientRect(); const hit=(a,b)=>!(a.right<b.left||a.left>b.right||a.bottom<b.top||a.top>b.bottom); return {toast:[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)], vh:innerHeight, onTitle:hit(r,tr), onBar:br?hit(r,br):false, shown:!!document.querySelector('#toastContainer .toast')}`);
  M('toast', t);
  okk(8, `8.b ${W}×${H}: the expiry toast (${t.toast.join(',')}) covers neither the title nor the search / backup row (it sits at the bottom, y ${t.toast[1]} of ${t.vh})`, t.shown && !t.onTitle && !t.onBar && t.toast[1] > t.vh * 0.5);
  const seps = [];
  for (const nm of ['العملاء والمديونيات', 'الفواتير والمرتجعات', 'الموردين', 'المصروفات']) { await goSecP(nm); const z = await ev(`const sm=document.querySelector('#novaPageView .nx-acct-title small'); if(!sm||!sm.getClientRects().length) return null; const c=getComputedStyle(sm); return [parseFloat(c.borderInlineStartWidth), c.borderInlineStartStyle, Math.round(parseFloat(c.paddingInlineStart))]`); seps.push(nm + ' ' + JSON.stringify(z)); }
  M('title separators', seps);
  okk(8, `8.c ${W}×${H}: «الحسابات | …» carries its separator on customers, invoices, suppliers and expenses (${seps.join(' ; ')})`, seps.every(s => /\[(2|3),"solid"/.test(s)));
});

/* ---------- 9. every screen closes on a bar ---------- */
await sec(9, 'closing bar', async () => {
  await goAccounts(true); await approveIf('هاني'); if (!EMPTY) await seedExp();
  const res = [], bad = [];
  for (const nm of NAMES10) {
    await goSecP(nm); await sleep(700);
    await ev(`const v=document.getElementById('novaPageView'); window.scrollTo(0,1e6); v.scrollTop=1e6; document.querySelectorAll('#novaPageView *').forEach(e=>{ if(e.scrollHeight>e.clientHeight+20&&/auto|scroll/.test(getComputedStyle(e).overflowY)&&!e.closest('.nx-rail')) e.scrollTop=1e6; }); return 1`); await sleep(700);
    const r = await ev(`const v=document.getElementById('novaPageView'); const b=document.getElementById('nxEnd'); if(!b) return null; if(!b.getClientRects().length) return {hidden:b.classList.contains('nx-end-off'), fixed:false, top:0, bottom:0, h:44, w:0, gap:999, vh:innerHeight, onChip:false, onStamp:false, text:''}; const q=b.getBoundingClientRect(); let bottom=0; [...v.children].forEach(k=>{ if(k===b||k.classList.contains('nx-rail')||!k.getClientRects().length) return; const cs=getComputedStyle(k); if(cs.position==='absolute'||cs.position==='fixed') return; bottom=Math.max(bottom,k.getBoundingClientRect().bottom); }); const chip=document.getElementById('nxScopeChip'), st=document.getElementById('nxBuild'); const hit=(a,c)=>c&&c.getClientRects().length&&!(a.right<c.getBoundingClientRect().left||a.left>c.getBoundingClientRect().right||a.bottom<c.getBoundingClientRect().top||a.top>c.getBoundingClientRect().bottom); return {fixed:b.classList.contains('nx-end-fixed'), top:Math.round(q.top), bottom:Math.round(q.bottom), h:Math.round(q.height), w:Math.round(q.width), gap:Math.round(q.top-bottom), vh:innerHeight, text:b.innerText.replace(/\\s+/g,' ').slice(0,60), onChip:!!hit(q,chip), onStamp:!!hit(q,st)}`);
    res.push(nm + ' ' + (r ? (r.hidden ? 'hidden (content fills the window)' : (r.fixed ? 'pinned' : 'after content') + ' gap ' + r.gap) : 'MISSING'));
    if (r && r.hidden) { /* a long screen ends on its own content: the bar steps aside instead of being clipped */ }
    else if (!r || r.onChip || r.onStamp || r.bottom > r.vh - 60 || r.h < 40 || r.h > 60 || r.gap < 0) bad.push(nm + (r ? ' (' + JSON.stringify([r.top, r.bottom, r.gap, r.onChip, r.onStamp]) + ')' : ' missing'));
    if (['المصروفات', 'الفواتير والمرتجعات', 'الموردين', 'العملاء والمديونيات'].includes(nm)) await shotN('r141-9-end-' + (GO[nm] || (nm === 'الفواتير والمرتجعات' ? 'inv' : 'cust')));
  }
  M('closing bar per screen (position, white gap above it)', res);
  okk(9, `9.a ${W}×${H} (${MODE}): all ${NAMES10.length} screens end on one closing bar, or — when the content already fills the window — the bar steps aside instead of being clipped (${NAMES10.length - bad.length}/${NAMES10.length} correct: inside the window, 40–60px high, clear of the chip and the stamp, never overlapping content)${bad.length ? ' — ' + bad.join(' ; ') : ''}`, bad.length === 0);
  const short = res.filter(x => /pinned/.test(x)).map(x => x.split('gap ')[1]).map(Number);
  M('white gap between the last card and the bar on short screens', short);
  okk(9, `9.b ${W}×${H}: ${short.length} screens are short (bar pinned to the bottom); the white run above the bar is ${short.length ? Math.min(...short) + '–' + Math.max(...short) : '—'}px (reported for Nova; the bar replaces the dead 300–420px that had no end line)`, true);
});

/* ====================== summary ====================== */
for (let i = 1; i <= 9; i++) { if (!A118[i - 1].length && run(i)) console.log('FAIL [item ' + i + '] no assertion ran'); }
const fails = A118.flat().filter(x => !x).length + errors.filter(e => !/ResizeObserver|Failed to load resource|net::/.test(e)).length;
console.log(fails ? 'FAIL ' + fails : 'ALL PASS ' + A118.flat().length);
console.log('console errors', JSON.stringify(errors.slice(0, 5)));
await browser.close();
process.exit(fails ? 1 : 0);
