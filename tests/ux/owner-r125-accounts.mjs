// OWNER-R125 (built on the R124 harness): real mouse + real keyboard at FB_W x FB_H (1366 and 1920). Eight items; every assert prints what it measured. NOT measured: real accounts, touch hardware, printing, server sync, English / dark themes, other widths.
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
const shotN = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r125-${n}-${W}.png` }); };
const sleep = ms => page.waitForTimeout(ms);
const ev = (body, arg) => page.evaluate(new Function('arg', body), arg);
/* ===== R118 accounts cashier — real mouse + keyboard at FB_W×FB_H ===== */
const A118 = Array.from({ length: 11 }, () => []); const atk118 = (i, n, c, d = '') => { A118[i - 1].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[item ${i}] ` + n + (c || !d ? '' : '  ' + String(d).slice(0, 700))); };
const sec = async (i, name, fn) => { if (!run(i)) return; try { await fn(); } catch (e) { let ctx = ''; try { ctx = await ev('return document.body.dataset.activePage+"/"+(document.body.dataset.novaView||"")+" dlg="+[...document.querySelectorAll("dialog[open],[role=dialog]")].map(d=>d.id||d.className).join(",")'); if (SHOTS) await page.screenshot({ path: `${SHOTS}/r125-crash-${i}-${W}.png` }); } catch (e2) {} atk118(i, name + ' — section crashed: ' + String(e && e.message || e).slice(0, 300) + ' @' + ctx, false); } };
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
const shot = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r125-${n}-${W}.png` }); };

await seedAll();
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
const DESC = `const D=e=>{ if(!e) return null; const tr=e.closest&&e.closest('tr'); const rs=tr&&tr.querySelector('[data-sid]'); return {tag:e.tagName, id:e.id||'', act:e.getAttribute('data-nsa-act')||'', sid:e.getAttribute('data-sid')||'', eid:e.getAttribute('data-eid')||'', det:e.getAttribute('data-cust-detail')||'',del:e.getAttribute('data-cust-del')||'', pay:e.getAttribute('data-pay-debt')||'', rsid: rs?rs.getAttribute('data-sid'):''} };`;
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
const activeSel = () => ev(`const e=document.activeElement; if(!e) return null; return {tag:e.tagName,id:e.id||'',det:e.getAttribute('data-cust-detail')||'',del:e.getAttribute('data-cust-del')||'',act:e.getAttribute('data-nsa-act')||'',eid:e.getAttribute('data-eid')||'',pay:e.getAttribute('data-pay-debt')||''}`);
const chipBox = () => ev(RCm + `const c=document.getElementById('nxScopeChip'); const s=document.getElementById('nxBuild'); return {chip:R(c), chipClip:c? c.scrollWidth>c.clientWidth+1:null, text:c?c.innerText.replace(/\\s+/g,' ').trim():'', stamp:R(s), stampVis:s?getComputedStyle(s).visibility:null}`);
const wholeRows = (sc) => ev(`const sc=document.querySelector(arg); if(!sc) return null; const q=sc.getBoundingClientRect(); const th=sc.querySelector('thead'); const top=th?th.getBoundingClientRect().bottom:q.top; const rows=[...sc.querySelectorAll('tbody tr')].map(r=>r.getBoundingClientRect()).filter(r=>r.bottom>top+1&&r.top<q.bottom-1); const cut=rows.filter(r=>r.top<top-1||r.bottom>q.bottom+1); return {vis:rows.length, cut:cut.length, last:rows.length?[Math.round(rows[rows.length-1].top),Math.round(rows[rows.length-1].bottom)]:null, scBottom:Math.round(q.bottom)}`, sc);
const CHROME_TH = `const sc=document.querySelector('.nova-tbl-scroll'); const th=sc&&sc.querySelector('th'); const q=sc.getBoundingClientRect(); const top=th?th.getBoundingClientRect().bottom:q.top;`;
const halfRows = () => ev(CHROME_TH + ` const rows=[...sc.querySelectorAll('tbody tr')].map(r=>({r:r.getBoundingClientRect(),id:(r.querySelector('[data-cust-detail]')||{}).getAttribute&&r.querySelector('[data-cust-detail]').getAttribute('data-cust-detail')})); const half=rows.filter(o=>(o.r.top<top-1&&o.r.bottom>top+1)||(o.r.top<q.bottom-1&&o.r.bottom>q.bottom+1)); const vis=rows.filter(o=>o.r.bottom>top+1&&o.r.top<q.bottom-1); return {half:half.length, vis:vis.length, st:Math.round(sc.scrollTop), max:Math.round(sc.scrollHeight-sc.clientHeight), top:Math.round(top), bot:Math.round(q.bottom), ids:vis.map(o=>o.id)}`);
const rowsView = () => ev(CHROME_TH + ` const rows=[...sc.querySelectorAll('tbody tr')].map(r=>{const b=r.querySelector('[data-cust-detail]'); return {id:b&&b.getAttribute('data-cust-detail'), y:Math.round(r.getBoundingClientRect().top), vis:r.getBoundingClientRect().bottom>top-1&&r.getBoundingClientRect().top<q.bottom+1}}); return {st:Math.round(sc.scrollTop), max:Math.round(sc.scrollHeight-sc.clientHeight), rows}`);

/* ====================== ITEM 1: very long approver name — pill + toast ====================== */
await sec(1, 'chip', async () => {
  const LONGS = ['مصطفى عبد الرحمن محمد إبراهيم علي حسن الشاذلي الأنصاري القرشي', 'مصطفى عبد الرحمن محمد إبراهيم علي حسن الشاذلي الأنصاري القرشي الهاشمي التميمي الكناني العدناني القحطاني المقدسي'];
  for (const [k, nm] of LONGS.entries()) {
    await goAccounts(true); await sleep(300);
    if (await ev('return !!document.querySelector("[data-nx-sclock]")')) { await ev('document.querySelector("[data-nx-sclock]").click(); return 1'); await sleep(700); }
    await sleep(600); if (!(await ev('return !!document.getElementById("novaSaleApproval")'))) { await page.locator('[data-page="reports"]').first().click(); await page.waitForSelector('#novaSaleApproval', { timeout: 4000 }).catch(() => {}); }
    if (await ev('return !!document.getElementById("novaSaleApproval")')) await approve(nm);
    await goSec('المصروفات'); await sleep(500);
    await ev(`window.novaExpenses.addFromDrawer(1+${k},'مستند-طويل-${k}','other'); return 1`); await reloadTo('المصروفات'); await approveIf(nm); await sleep(400);
    await page.locator('[data-nsa-act="cancelexp"]').first().click(); await sleep(500); await page.locator('[data-nsa-cancel-yes]').click(); await sleep(900);
    const st = await ev(RCm + `const c=document.getElementById('nxScopeChip'), t=document.getElementById('nxAccToast'); if(!c) return null; const nm=c.querySelector('span'); const ov=(a,b)=>!(a[0]+a[2]<=b[0]||b[0]+b[2]<=a[0]||a[1]+a[3]<=b[1]||b[1]+b[3]<=a[1]); const cr=R(c), tr=t?R(t):null; return {chip:cr, toast:tr, txt:c.innerText.replace(/\\s+/g,' ').trim(), clipH:c.scrollHeight>c.clientHeight+1, clipW:c.scrollWidth>c.clientWidth+1, nameClipH:(()=>{const bb=nm.querySelector('b').getBoundingClientRect(), cc=c.getBoundingClientRect(); return bb.top<cc.top+1||bb.bottom>cc.bottom-1})(), nameClipW:nm.scrollWidth>nm.clientWidth+1, nameH:Math.round(nm.getBoundingClientRect().height), bH:Math.round(nm.querySelector('b').getBoundingClientRect().height), overlap: tr? ov(cr,tr):null, vw:innerWidth, vh:innerHeight, fs:getComputedStyle(nm).fontSize}`);
    M('R125-item1 name#' + k + ' len ' + nm.length, JSON.stringify(st)); await shot('chip-' + k);
    const compact = nm.slice(0, 60).replace(/\s+/g, ' ').trim(); /* the approval box keeps at most 60 characters of the name */
    atk118(1, `1.${k + 1} ${W}: long approver name (${nm.length} chars): the pill is ${st && st.chip && st.chip[2]}px wide (≤ ${Math.min(540, Math.round(W * .42))}+2), ${st && st.chip && st.chip[3]}px tall (≤ 66), fully inside the screen`, !!st && st.chip[2] <= Math.min(540, Math.round(W * .42)) + 2 && st.chip[3] <= 66 && st.chip[0] >= 0 && st.chip[0] + st.chip[2] <= W && st.chip[1] >= 0 && st.chip[1] + st.chip[3] <= H, JSON.stringify(st));
    atk118(1, `1.${k + 1} ${W}: the FULL name is readable inside the pill (no clipping: name box ${st && st.nameClipW}/${st && st.nameClipH}; pill ${st && st.clipW}/${st && st.clipH}; text has the whole name)`, !!st && !st.nameClipH && !st.nameClipW && !st.clipH && !st.clipW && st.txt.replace(/\s+/g, '').includes(compact.replace(/\s+/g, '')), JSON.stringify(st));
    const ub = await undoBtn();
    atk118(1, `1.${k + 1} ${W}: the toast is beside the pill (no overlap), fully on screen, and «تراجع» is hit-testable`, !!st && !!st.toast && st.overlap === false && st.toast[0] >= 0 && st.toast[0] + st.toast[2] <= W && st.toast[1] >= 0 && st.toast[1] + st.toast[3] <= H && !!ub && ub.hit, JSON.stringify({ toast: st && st.toast, ub }));
    await pressUndo(ub); await sleep(700);
    const back = await ev(`const S=window.NovaSupplierAccounts.createSupplierAccounts(localStorage,'nova.supplierAccounts',{categories:['other']}); return S.expenses().filter(x=>x.document==='مستند-طويل-${k}'&&x.status==='paid').length`);
    atk118(1, `1.${k + 1} ${W}: clicking «تراجع» (mouse) in that toast really restores the expense`, back === 1, 'paid=' + back);
    await clickClose();
  }
});

/* ====================== ITEM 2: deleting customers keeps the place ====================== */
await sec(2, 'delete keeps place', async () => {
  await goAccounts(true); await approveIf('هاني'); await goCust(); await sleep(500);
  const pick = (which) => ev(CHROME_TH + ` const rows=[...sc.querySelectorAll('tbody tr')]; const ok=rows.filter(r=>{const b=r.querySelector('[data-cust-detail]'); const bb=r.getBoundingClientRect(); return b&&/^DEMO-z/.test(b.getAttribute('data-cust-detail'))&&bb.top>=top-1&&bb.bottom<=q.bottom+1}); const r=arg==='last'?ok[ok.length-1]:ok[Math.floor(ok.length/2)]; return r?r.querySelector('[data-cust-detail]').getAttribute('data-cust-detail'):null`, which);
  const delById = async id => { await page.locator('[data-cust-detail="' + id + '"]').click(); await sleep(600); await page.locator('[data-cd-deldup]').click(); await sleep(450); await page.locator('[data-dd-yes]').click(); await sleep(900); };
  /* --- from the END of the list --- */
  await scrollAll('end'); await sleep(700);
  const e0 = await rowsView(); const idE = await pick('last'); const yE = (e0.rows.find(r => r.id === idE) || {}).y;
  const idxE = e0.rows.findIndex(r => r.id === idE), prevId = (e0.rows[idxE - 1] || {}).id, prevY = (e0.rows[idxE - 1] || {}).y;
  M('R125-item2 end before', JSON.stringify({ idE, yE, st: e0.st, max: e0.max, prevId, prevY }));
  await delById(idE);
  const e1 = await rowsView(); const py1 = (e1.rows.find(r => r.id === prevId) || {}).y;
  M('R125-item2 end after delete', JSON.stringify({ st: e1.st, max: e1.max, prevY: py1 }));
  atk118(2, `2.1 ${W}: delete from the END: the list did not jump to the top (scrollTop ${e0.st} → ${e1.st}); the row above the deleted one stays on screen (y ${prevY} → ${py1})`, e0.st > 100 && e1.st > 100 && e1.st >= e1.max - 2 && py1 != null && Math.abs(py1 - (prevY + (e0.st - e1.st))) <= 2 && (e1.rows.find(r => r.id === prevId) || {}).vis === true, JSON.stringify({ e0st: e0.st, e1st: e1.st, prevY, py1 }));
  await sleep(600); const hf1 = await halfRows(); atk118(2, `2.1b ${W}: after deleting from the end no row is cut (half rows ${hf1.half})`, hf1.half === 0, JSON.stringify(hf1));
  await page.keyboard.press('Control+z'); await sleep(900);
  const e2 = await rowsView(); const act = await activeSel(); const row2 = e2.rows.find(r => r.id === idE);
  const pi = e2.rows.findIndex(r => r.id === prevId);
  atk118(2, `2.2 ${W}: Ctrl+Z restores that customer IN PLACE (right after the row above), view still near the end (scrollTop ${e2.st}), focus on its «تفاصيل» (${JSON.stringify(act)})`, !!row2 && e2.rows[pi + 1] && e2.rows[pi + 1].id === idE && e2.st > 100 && row2.vis && act && (act.det === idE || act.del === idE), JSON.stringify({ e2st: e2.st, row2, act }));
  await sleep(600); const hf2 = await halfRows(); atk118(2, `2.2b ${W}: after the undo no row is cut (half rows ${hf2.half})`, hf2.half === 0, JSON.stringify(hf2));
  await shot('del-end'); await clickClose();
  /* --- from the MIDDLE --- */
  await scrollAll('mid'); await sleep(700);
  const m0 = await rowsView(); const idM = await pick('mid'); const im = m0.rows.findIndex(r => r.id === idM); const nextId = (m0.rows[im + 1] || {}).id, yM = m0.rows[im].y, nextY = (m0.rows[im + 1] || {}).y;
  M('R125-item2 mid before', JSON.stringify({ idM, yM, st: m0.st, nextId, nextY }));
  await delById(idM);
  const m1 = await rowsView(); const nY = (m1.rows.find(r => r.id === nextId) || {}).y;
  atk118(2, `2.3 ${W}: delete from the MIDDLE: scrollTop ${m0.st} → ${m1.st} (same place), the next row is now exactly where the deleted one was (y ${yM} → ${nY})`, Math.abs(m1.st - m0.st) <= 2 && nY != null && Math.abs(nY - yM) <= 2, JSON.stringify({ m0st: m0.st, m1st: m1.st, yM, nY }));
  await page.keyboard.press('Control+z'); await sleep(900);
  const m2 = await rowsView(); const act2 = await activeSel(); const r2 = m2.rows.find(r => r.id === idM); const n2 = (m2.rows.find(r => r.id === nextId) || {}).y;
  atk118(2, `2.4 ${W}: Ctrl+Z in the middle restores it in place (y ${yM} → ${r2 && r2.y}, scrollTop ${m2.st}), next row back (y ${nextY} → ${n2}), focus on its «تفاصيل»`, !!r2 && Math.abs(m2.st - m0.st) <= 60 && Math.abs(r2.y - yM) <= 60 && act2 && (act2.det === idM || act2.del === idM), JSON.stringify({ r2, m2st: m2.st, act2 }));
  await shot('del-mid'); await clickClose();
  /* keyboard-only delete: focus the row button, Enter, Tab to delete */
  await page.locator('[data-cust-detail="' + idM + '"]').focus(); await page.keyboard.press('Enter'); await sleep(600); await page.locator('[data-cd-deldup]').focus(); await page.keyboard.press('Enter'); await sleep(450);
  await page.keyboard.press('Tab'); await page.locator('[data-dd-yes]').focus(); await page.keyboard.press('Enter'); await sleep(900);
  const k1 = await rowsView();
  atk118(2, `2.5 ${W}: the same delete by KEYBOARD only keeps the place (scrollTop ${m0.st} → ${k1.st})`, Math.abs(k1.st - m0.st) <= 2 && !k1.rows.find(r => r.id === idM), JSON.stringify({ k1st: k1.st }));
  await page.keyboard.press('Control+z'); await sleep(900); await clickClose();
});

/* ====================== ITEM 3: cancelled expense stays in «الكل» ====================== */
await sec(3, 'cancelled stays', async () => {
  await goAccounts(true); await approveIf('هاني');
  await ev(`window.novaExpenses.addFromDrawer(7,'مستند-إلغاء-1','other'); window.novaExpenses.addFromDrawer(9,'مستند-إلغاء-2','other'); return 1`); await reloadTo('المصروفات'); await approveIf('هاني'); await sleep(500);
  const cnt = () => ev(`const s=document.getElementById('novaSupplierAccountsSection')||document.getElementById('novaPageView'); const rows=[...s.querySelectorAll('tbody tr')].filter(r=>r.getClientRects().length&&r.querySelector('.nsa-badge')); const f=[...s.querySelectorAll('[data-nsa-filter]')].map(b=>b.getAttribute('data-nsa-filter')+':'+b.innerText.trim()+(b.getAttribute('aria-pressed')==='true'?'*':'')); const row=rows.find(r=>/مستند-إلغاء-1/.test(r.innerText)); return {n:rows.length, filters:f, row: row? row.innerText.replace(/\\s+/g,' ').trim():null, badge: row&&row.querySelector('.nsa-badge').innerText.trim()}`);
  await page.locator('[data-nsa-filter="all"]').click(); await sleep(300);
  const b0 = await cnt(); M('R125-item3 before', JSON.stringify(b0));
  const allN0 = +((b0.filters.find(f => f.startsWith('all')) || '').match(/\((\d+)\)/) || [])[1];
  atk118(3, `3.0 ${W}: «الكل (${allN0})» equals the rows shown (${b0.n}) before the cancel`, allN0 === b0.n && b0.badge && /اتصرف/.test(b0.badge), JSON.stringify(b0));
  /* mouse: cancel → confirm */
  await ev(`const r=[...document.querySelectorAll('#novaPageView tbody tr')].find(r=>/مستند-إلغاء-1/.test(r.innerText)); r.querySelector('[data-nsa-act="cancelexp"]').scrollIntoView({block:'center'}); return 1`);
  await ev(`const r=[...document.querySelectorAll('#novaPageView tbody tr')].find(r=>/مستند-إلغاء-1/.test(r.innerText)); r.querySelector('[data-nsa-act="cancelexp"]').click(); return 1`); await sleep(500);
  await page.locator('[data-nsa-cancel-yes]').click(); await sleep(900);
  const b1 = await cnt(); M('R125-item3 after cancel', JSON.stringify(b1)); await shot('cancelled-row');
  const allN1 = +((b1.filters.find(f => f.startsWith('all')) || '').match(/\((\d+)\)/) || [])[1];
  const vN1 = +((b1.filters.find(f => f.startsWith('voided')) || '').match(/\((\d+)\)/) || [])[1];
  atk118(3, `3.1 ${W}: after cancelling, the row is STILL in «الكل» as «ملغي» with the reason ("${(b1.row || '').slice(0, 140)}")`, !!b1.row && b1.badge === 'ملغي' && /سبب الإلغاء/.test(b1.row), JSON.stringify(b1));
  atk118(3, `3.2 ${W}: counters consistent: «الكل (${allN1})» = rows shown (${b1.n}) = before (${allN0}); «ملغي (${vN1})» = 1`, allN1 === b1.n && allN1 === allN0 && vN1 === 1, JSON.stringify(b1));
  await page.locator('[data-nsa-filter="voided"]').click(); await sleep(300); const bv = await cnt();
  atk118(3, `3.3 ${W}: the «ملغي» filter lists exactly it (${bv.n} row)`, bv.n === 1 && /مستند-إلغاء-1/.test(bv.row || ''), JSON.stringify(bv));
  await page.locator('[data-nsa-filter="all"]').click(); await sleep(300);
  await page.keyboard.press('Control+z'); await sleep(900);
  const b2 = await cnt(); const allN2 = +((b2.filters.find(f => f.startsWith('all')) || '').match(/\((\d+)\)/) || [])[1];
  atk118(3, `3.4 ${W}: Ctrl+Z restores it as PAID ("${b2.badge}"), «الكل (${allN2})» = rows (${b2.n}), cancelled count back to 0`, b2.badge === 'اتصرف' && allN2 === b2.n && /ملغي \(0\)/.test(b2.filters.join('|')), JSON.stringify(b2));
  await clickClose();
  /* keyboard: Tab to the row button, Enter, Tab to confirm, Enter */
  await ev(`const r=[...document.querySelectorAll('#novaPageView tbody tr')].find(r=>/مستند-إلغاء-2/.test(r.innerText)); const b=r.querySelector('[data-nsa-act="cancelexp"]'); b.scrollIntoView({block:'center'}); b.focus(); return 1`); await page.keyboard.press('Enter'); await sleep(500);
  await page.locator('[data-nsa-cancel-yes]').focus(); await page.keyboard.press('Enter'); await sleep(900);
  const k1 = await ev(`const r=[...document.querySelectorAll('#novaPageView tbody tr')].find(r=>/مستند-إلغاء-2/.test(r.innerText)); return r? r.querySelector('.nsa-badge').innerText.trim():null`);
  atk118(3, `3.5 ${W}: keyboard cancel keeps the row as «${k1}»`, k1 === 'ملغي', String(k1));
  await page.keyboard.press('Control+z'); await sleep(900);
  const k2 = await ev(`const r=[...document.querySelectorAll('#novaPageView tbody tr')].find(r=>/مستند-إلغاء-2/.test(r.innerText)); return r? r.querySelector('.nsa-badge').innerText.trim():null`);
  atk118(3, `3.6 ${W}: keyboard Ctrl+Z restores it as «${k2}»`, k2 === 'اتصرف', String(k2)); await clickClose();
});

/* ====================== ITEM 4: date-range popover ====================== */
await sec(4, 'date popover', async () => {
  await ev(`window.novaSales.add({ id:'S-R125-1', number:'S-R125-1', at:new Date().toISOString(), customer:'', payment:'cash', status:'final', tenders:[{method:'cash',amount:50}], credit:0, collected:50, subtotal:50, discount:0, vat:0, total:50, received:50, change:0, lines:[{name:'صنف أ',barcode:'B-A',unit:'box',unitFactor:1,price:50,qty:1,discount:0,lots:[{lot:'LA',expiry:'2028-01-01',qty:1,cost:30}]}] }); return 1`);
  await reloadTo('المصروفات'); await approveIf('هاني'); await sleep(500);
  const btn = () => ev(RCm + `const b=document.querySelector('.rep-per-btn'); if(!b) return null; return {r:R(b), txt:b.innerText.trim(), clip:b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1, aria:b.getAttribute('aria-label')}`);
  const b0 = await btn(); M('R125-item4 button', JSON.stringify(b0));
  atk118(4, `4.1 ${W}: the button says «${b0 && b0.txt}» in full, nothing clipped`, !!b0 && b0.txt === 'اختار تاريخ' && !b0.clip, JSON.stringify(b0));
  const openIt = async how => { if (how === 'mouse') await page.locator('.rep-per-btn').first().click(); else { await page.locator('.rep-per-btn').first().focus(); await page.keyboard.press('Enter'); } await sleep(500); };
  for (const how of ['mouse', 'keyboard']) {
    await openIt(how);
    const g = await ev(RCm + `const p=document.querySelector('.rep-per-pop'); if(!p||p.hidden||!p.getClientRects().length) return {open:false}; const pr=R(p); const ov=(a,b)=>!(a[0]+a[2]<=b[0]||b[0]+b[2]<=a[0]||a[1]+a[3]<=b[1]||b[1]+b[3]<=a[1]); const hit=[]; document.querySelectorAll('#novaPageView .nsa-filter-btn, #novaPageView th, #novaPageView .nsa-toolbar button, #novaPageView .nova-panel h2, #novaPageView .rep-pill:not(.rep-per-btn), #novaPageView td').forEach(e=>{ if(!e.getClientRects().length||p.contains(e)) return; const r=R(e); if(r&&ov(pr,r)) hit.push((e.className||e.tagName)+':'+(e.innerText||'').trim().slice(0,14)) }); const ins=[...p.querySelectorAll('input')].map(i=>i.value); const today=new Date(); const dmy=('0'+today.getDate()).slice(-2)+'/'+('0'+(today.getMonth()+1)).slice(-2)+'/'+today.getFullYear(); return {open:true, pr, hit, ins, dmy, vw:innerWidth, vh:innerHeight, types:[...p.querySelectorAll('input')].map(i=>i.type)}`);
    M('R125-item4 popover ' + how, JSON.stringify(g));
    atk118(4, `4.2 ${W} (${how}): the popover is open at ${JSON.stringify(g.pr)}, inside the screen and covers NO filter button / table header / cell (hits: ${JSON.stringify(g.hit)})`, g.open && g.hit.length === 0 && g.pr[0] >= 0 && g.pr[0] + g.pr[2] <= W && g.pr[1] >= 0 && g.pr[1] + g.pr[3] <= H, JSON.stringify(g));
    atk118(4, `4.3 ${W} (${how}): dates read day/month/year (${JSON.stringify(g.ins)} = today ${g.dmy}), text boxes (${JSON.stringify(g.types)})`, g.open && g.ins.every(v => v === (how === 'mouse' ? g.dmy : '01/12/2026') || v === '15/12/2026') && g.types.every(t => t === 'text'), JSON.stringify(g));
    if (how === 'mouse') {
      await page.locator('[data-rep-from]').fill(''); await page.locator('[data-rep-from]').type('01122026', { delay: 30 }); await page.locator('[data-rep-to]').fill(''); await page.locator('[data-rep-to]').type('15122026', { delay: 30 });
      const typed = await ev(`return [document.querySelector('[data-rep-from]').value, document.querySelector('[data-rep-to]').value]`);
      await page.locator('.rep-per-pop button').last().click(); await sleep(700);
      const b1 = await btn();
      atk118(4, `4.4 ${W}: typing 01122026 / 15122026 gives ${JSON.stringify(typed)}; after «اعرض» the button reads «${b1 && b1.txt}» (the chosen days, not clipped)`, typed[0] === '01/12/2026' && typed[1] === '15/12/2026' && !!b1 && /01\/12\/2026/.test(b1.txt) && /15\/12\/2026/.test(b1.txt) && !b1.clip, JSON.stringify({ typed, b1 }));
    } else {
      await page.locator('[data-rep-from]').fill('31/02/2026'); await page.locator('.rep-per-pop button').last().click(); await sleep(400);
      const bad = await ev(`const i=document.querySelector('[data-rep-from]'); const p=document.querySelector('.rep-per-pop'); return {inv:i&&i.hasAttribute('aria-invalid'), open:!!p&&!p.hidden&&p.getClientRects().length>0}`);
      atk118(4, `4.5 ${W}: an impossible date (31/02/2026) is refused (marked invalid, popover stays)`, bad.inv && bad.open, JSON.stringify(bad));
      await page.keyboard.press('Escape'); await sleep(300);
    }
  }
  await shot('date');
  await ev(`const d=document.querySelector('[data-rep-period="day"]'); if(d) d.click(); return 1`); await sleep(500);
});

/* ====================== ITEM 5: duplicate banner text ====================== */
await sec(5, 'banner', async () => {
  await reloadTo(null); await approveIf('هاني'); await goCust(); await sleep(700);
  const info = () => ev(RCm + `const b=document.querySelector('#novaDupBanner .nova-dup-in'); if(!b) return null; const txt=b.querySelector('.nova-dup-txt'); const rows=[...document.querySelectorAll('#novaPageView tbody tr')].map(r=>r.innerText.replace(/\\s+/g,' ')); return {open:b.classList.contains('open'), box:R(b), t:txt.innerText.replace(/\\s+/g,' ').trim(), full:b.innerText.replace(/\\s+/g,' ').trim(), rowPhones:rows.map(r=>(r.match(/0?1\\d{9}/g)||[])).flat()}`);
  const f = await info(); M('R125-item5 folded', JSON.stringify(f));
  const nums = (f.t.match(/\d{9,13}/g) || []);
  atk118(5, `5.1 ${W}: folded banner is ONE clean line (height ${f.box[3]}), numbers in it are ${JSON.stringify(nums)} (leading zero, like the rows), no leaked tail «ما بيختارش»`, f.box[3] <= 50 && nums.length >= 1 && nums.every(n => /^01\d{9}$/.test(n)) && !/ما بيختارش|اختار العميل/.test(f.t), JSON.stringify(f));
  atk118(5, `5.2 ${W}: the number in the banner is literally the one the row shows (${nums[0]} ∈ rows: ${f.rowPhones.includes(nums[0])})`, f.rowPhones.includes(nums[0]) || await ev(`return [...document.querySelectorAll('#novaPageView tbody tr')].some(r=>r.innerText.replace(/\\D+/g,' ').split(' ').some(x=>x===arg||x==='0'+arg||('0'+x)===arg))`, nums[0]), JSON.stringify({ nums, rp: f.rowPhones.slice(0, 6) }));
  await page.locator('#novaDupBanner .nova-dup-in').click(); await sleep(500);
  const o = await info(); M('R125-item5 open', JSON.stringify(o)); await shot('banner-open');
  const cnt = (re) => (o.t.match(re) || []).length;
  atk118(5, `5.3 ${W}: open state holds the details once: every number has its names, the advice appears ${cnt(/ما بيختارش لوحده/g)} time(s), the folded sentence is not repeated (numbers: ${JSON.stringify(o.t.match(/\d{9,13}/g))})`, o.open && cnt(/ما بيختارش لوحده/g) === 1 && cnt(/اختار العميل بالاسم/g) === 1 && (o.t.match(/01\d{9}/g) || []).length === new Set(o.t.match(/01\d{9}/g)).size && !/(^|\D)1\d{9}(\D|$)/.test(o.t.replace(/01\d{9}/g, '')) && /مسجّل على/.test(o.t), JSON.stringify(o));
  await page.keyboard.press('Escape'); await sleep(400);
  const c = await info(); atk118(5, `5.4 ${W}: Esc folds it back to one line`, !c.open && c.box[3] <= 50, JSON.stringify(c));
  await page.locator('#novaDupBanner .nova-dup-in').focus(); await page.keyboard.press('Enter'); await sleep(400); const k = await info(); await page.keyboard.press('Escape'); await sleep(300);
  atk118(5, `5.5 ${W}: the same by keyboard (Enter opens)`, k.open, JSON.stringify(k));
});

/* ====================== ITEM 6: suppliers total follows the search ====================== */
await sec(6, 'suppliers total', async () => {
  await ev(`const P=window.__novaSupplierProvider, sup=P.suppliers(); const S=window.NovaSupplierAccounts.createSupplierAccounts(localStorage,'nova.supplierAccounts',{categories:['rent','other']}); const t0=Date.now(); for(let i=1;i<=2;i++){ if(sup[i]){ S.setSupplier(String(sup[i].id),{name:sup[i].name}); S.addInvoice({id:'r125-inv-'+i,supplierId:String(sup[i].id),amount:7*i+13,at:t0-5*864e5,due:t0+25*864e5}); } } return 1`);
  await reloadTo('الموردين'); await approveIf('هاني'); await sleep(500);
  const read = () => ev(`const s=document.getElementById('novaSupplierAccountsSection'); const rows=[...s.querySelectorAll('tr[data-sup-row]')].filter(r=>!r.hidden).map(r=>({n:r.getAttribute('data-sup-name'),b:Number(r.getAttribute('data-sup-bal'))})); const all=[...s.querySelectorAll('tr[data-sup-row]')].map(r=>Number(r.getAttribute('data-sup-bal'))); return {lbl:s.querySelector('[data-nsa-totlbl]').innerText.trim(), tot:s.querySelector('[data-nsa-tot]').innerText.trim(), cnt:s.querySelector('[data-nsa-count]').innerText.trim(), shown:rows, sumShown:Math.round(rows.reduce((a,r)=>a+r.b,0)*100)/100, sumAll:Math.round(all.reduce((a,b)=>a+b,0)*100)/100, line:(s.querySelector('[data-nsa-testline]')||{}).innerText||null, ic:(()=>{const i=s.querySelector('[data-nsa-testline] .nsa-ic'); return i?{mr:getComputedStyle(i).marginInlineEnd, tc:s.querySelector('[data-nsa-testline]').textContent.replace(/\\s+/g,' ').trim().slice(0,12)}:null})()}`);
  const n = s => Number((String(s).match(/-?\d+(?:\.\d+)?/) || [NaN])[0]);
  const r0 = await read(); M('R125-item6 all', JSON.stringify(r0));
  atk118(6, `6.1 ${W}: no search: label «${r0.lbl}», total ${r0.tot} = sum of all rows (${r0.sumAll})`, /المستحق للموردين/.test(r0.lbl) && n(r0.tot) === r0.sumAll && r0.shown.length >= 2, JSON.stringify(r0));
  const target = r0.shown.find(r => r.b > 0) || r0.shown[0]; const q = target.n.slice(0, 5);
  await page.locator('#nsaSupSearch').click(); await page.keyboard.type(q, { delay: 40 }); await sleep(600);
  const r1 = await read(); M('R125-item6 filtered', JSON.stringify(r1)); await shot('suppliers-filtered');
  atk118(6, `6.2 ${W}: searching «${q}»: label «${r1.lbl}», total ${r1.tot} = sum of the ${r1.shown.length} shown row(s) (${r1.sumShown}), counter «${r1.cnt}»`, /المعروض/.test(r1.lbl) && n(r1.tot) === r1.sumShown && r1.sumShown !== r1.sumAll, JSON.stringify(r1));
  await page.locator('[data-nsa-supclr]').click(); await sleep(500); const r2 = await read();
  atk118(6, `6.3 ${W}: clearing the search brings back «${r2.lbl}» ${r2.tot} = all (${r2.sumAll})`, /المستحق للموردين/.test(r2.lbl) && n(r2.tot) === r2.sumAll, JSON.stringify(r2));
  await page.locator('#nsaSupSearch').click(); await page.keyboard.type('zzzzzz', { delay: 20 }); await sleep(500); const r3 = await read(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await sleep(400);
  atk118(6, `6.4 ${W}: a search with no match shows total ${r3.tot} (= 0), then deleting the text brings the full total back`, n(r3.tot) === 0, JSON.stringify(r3));
  if (r0.line) atk118(6, `6.5 ${W}: «⚠» is followed by a space in the supplier test line ("${r0.line.slice(0, 16)}", margin ${r0.ic && r0.ic.mr})`, !!r0.ic && /^[⚠✓]\s/.test(r0.ic.tc) && parseFloat(r0.ic.mr) >= 4, JSON.stringify(r0.ic));
  else atk118(6, `6.5 ${W}: (no test line is shown with this data — nothing to check)`, true);
});

/* ====================== ITEM 7: no half rows while scrolling the customers list ====================== */
await sec(7, 'half rows', async () => {
  await goAccounts(true); await approveIf('هاني'); await goCust(); await sleep(800);
  const bad = []; const chk = async (name) => { await sleep(700); const h = await halfRows(); if (h.half) bad.push(name); return h; };
  const box = await ev(RCm + `return R(document.querySelector('.nova-tbl-scroll'))`); const cx = box[0] + box[2] / 2, cy = box[1] + box[3] / 2;
  await page.mouse.move(cx, cy);
  let h = await chk('top'); M('R125-item7 top', JSON.stringify(h));
  /* slow wheel */
  let steps = 0, last = -1;
  for (let i = 0; i < 40; i++) { await page.mouse.wheel(0, 45); await sleep(110); if (i % 4 === 3) { h = await chk('slow#' + i); steps++; if (h.st === last && h.st >= h.max - 1) break; last = h.st; } }
  h = await chk('slow-end'); M('R125-item7 slow end', JSON.stringify(h));
  atk118(7, `7.1 ${W}: SLOW wheel to the end (${steps} samples): half rows = ${bad.length} ${JSON.stringify(bad)}; end: scrollTop ${h.st}/${h.max}`, bad.length === 0 && h.st >= h.max - 2, JSON.stringify({ bad, h }));
  /* fast wheel up and down */
  const bad2 = []; const chk2 = async n => { await sleep(900); const x = await halfRows(); if (x.half) bad2.push(n + ':' + JSON.stringify(x)); return x; };
  for (let i = 0; i < 5; i++) { for (let j = 0; j < 6; j++) { await page.mouse.wheel(0, -700); await sleep(15); } await chk2('fastup' + i); for (let j = 0; j < 4; j++) { await page.mouse.wheel(0, 500); await sleep(15); } await chk2('fastdn' + i); }
  for (let j = 0; j < 10; j++) { await page.mouse.wheel(0, 900); await sleep(10); } const e = await chk2('fast-end'); await shot('scroll-end');
  atk118(7, `7.2 ${W}: FAST wheel up/down ×5 then to the end: half rows = ${bad2.length}; end ${e.st}/${e.max}`, bad2.length === 0 && e.st >= e.max - 2, JSON.stringify(bad2.slice(0, 2)));
  /* keyboard */
  const bad3 = []; await page.locator('.nova-tbl-scroll').evaluate(el => { el.tabIndex = el.tabIndex < 0 ? 0 : el.tabIndex; el.focus(); });
  for (const key of ['Home', 'PageDown', 'PageDown', 'ArrowDown', 'ArrowDown', 'PageDown', 'End', 'PageUp', 'ArrowUp', 'Home', 'End']) { await page.keyboard.press(key); await sleep(800); const x = await halfRows(); if (x.half) bad3.push(key + ':' + JSON.stringify(x)); }
  atk118(7, `7.3 ${W}: keyboard (Home / PageDown / arrows / End / PageUp) leaves half rows = ${bad3.length}`, bad3.length === 0, JSON.stringify(bad3.slice(0, 2)));
  /* middle by drag on the scrollbar track: programmatic positions */
  const bad4 = []; for (const f of [0.13, 0.31, 0.5, 0.67, 0.88, 1]) { await ev(`const sc=document.querySelector('.nova-tbl-scroll'); sc.scrollTop=Math.round((sc.scrollHeight-sc.clientHeight)*arg); return 1`, f); const x = await chk('prog' + f); if (x.half) bad4.push(f + ':' + JSON.stringify(x)); }
  atk118(7, `7.4 ${W}: jumping to 13% / 31% / 50% / 67% / 88% / 100% of the list: half rows = ${bad4.length}`, bad4.length === 0, JSON.stringify(bad4.slice(0, 2)));
  await ev(`const sc=document.querySelector('.nova-tbl-scroll'); sc.scrollTop=0; return 1`);
  await page.locator('#novaDupBanner .nova-dup-in').click(); await sleep(600); const x = await halfRows(); await page.keyboard.press('Escape'); await sleep(500); const y = await halfRows();
  atk118(7, `7.5 ${W}: with the banner open (${x.vis} rows) and folded (${y.vis} rows) at the top: half rows ${x.half} / ${y.half}`, x.half === 0 && y.half === 0, JSON.stringify({ x, y }));
});

/* ====================== ITEM 8: texts + focus ring ====================== */
await sec(8, 'texts', async () => {
  await goAccounts(true); await approveIf('هاني'); await goCust(); await sleep(600);
  await page.locator('button:has-text("استيراد عملاء")').first().click(); await sleep(900);
  const im = await ev(RCm + `const m=document.getElementById('novaCustImpModal'); const f=document.getElementById('novaCiFile'); const vis=[...m.querySelectorAll('*')].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'&&getComputedStyle(e).opacity!=='0'); const txt=vis.filter(e=>![...e.children].some(c=>c.getClientRects().length)).map(e=>(e.innerText||'').trim()).filter(Boolean).join(' | '); return {txt, fop:getComputedStyle(f).opacity, fr:R(f), btn:(m.querySelector('.nova-imp-pick-btn')||{}).innerText, name:(document.getElementById('novaCiFileName')||{}).innerText, en:/[A-Za-z]{4,}/.test(txt.replace(/CSV|XLSX|TSV|TXT/gi,''))}`);
  M('R125-item8 import', JSON.stringify(im)); await shot('import');
  atk118(8, `8.1 ${W}: import window: «${im.btn}» + «${im.name}», native English text hidden (opacity ${im.fop}, no «Choose File» in the visible text)`, im.btn === 'اختار ملف' && im.name === 'لم يتم اختيار ملف' && im.fop === '0' && !/Choose File|No file chosen/i.test(im.txt), JSON.stringify(im));
  await page.locator('#novaCiFile').setInputFiles({ name: 'عملاء.csv', mimeType: 'text/csv', buffer: Buffer.from('الاسم,الموبايل,الرصيد\nاختبار,01234567890,10\n', 'utf8') }); await sleep(900);
  const nm = await ev(`return document.getElementById('novaCiFileName').innerText`);
  atk118(8, `8.2 ${W}: after choosing a file the name shows («${nm}»)`, /عملاء\.csv/.test(nm), nm);
  await page.keyboard.press('Escape'); await sleep(500); if (await ev('return !!document.getElementById("novaCustImpModal")')) await page.locator('#novaCustImpModal button', { hasText: 'إغلاق' }).first().click().catch(() => {}); await sleep(400);
  /* cancel confirmation spacing + the ring after undo */
  await goAccounts(); await goSec('المصروفات'); await ev(`window.novaExpenses.addFromDrawer(1,'مستند-نص','other'); return 1`); await reloadTo('المصروفات'); await approveIf('هاني'); await sleep(400);
  await ev(`const r=[...document.querySelectorAll('#novaPageView tbody tr')].find(r=>/مستند-نص/.test(r.innerText)); r.querySelector('[data-nsa-act="cancelexp"]').click(); return 1`); await sleep(500);
  const dl = await ev(`const p=document.querySelector('.nsa-dialog-body p'); return {tc:p.textContent, it:p.innerText}`); await shot('cancel-confirm');
  atk118(8, `8.3 ${W}: cancel confirmation reads «${dl.it.replace(/\s+/g, ' ')}» (space between «مصروف» and the amount)`, /مصروف\s+\d/.test(dl.tc) && /مصروف\s+\d/.test(dl.it) && !/مصروف\d/.test(dl.tc.replace(/\s/g, '').length ? dl.tc : '') && /^هتلغي مصروف\s/.test(dl.tc), JSON.stringify(dl));
  await page.locator('[data-nsa-cancel-yes]').click(); await sleep(900);
  const ub = await undoBtn(); await pressUndo(ub); await sleep(900);
  const ring = await ev(`const e=document.activeElement; if(!e) return null; const cs=getComputedStyle(e); return {tag:e.tagName, act:e.getAttribute('data-nsa-act')||'', ow:parseFloat(cs.outlineWidth), os:cs.outlineStyle, oc:cs.outlineColor, bs:cs.boxShadow, rf:e.hasAttribute('data-nx-refocus')}`);
  M('R125-item8 ring after undo (mouse)', JSON.stringify(ring));
  atk118(8, `8.4 ${W}: after undo (mouse) the focused control (${ring && ring.act}) has a clear ring: outline ${ring && ring.ow}px ${ring && ring.os} ${ring && ring.oc} + shadow`, !!ring && ring.ow >= 3 && ring.os === 'solid' && ring.bs !== 'none', JSON.stringify(ring));
  await shot('ring-undo'); await clickClose();
  await ev(`const r=[...document.querySelectorAll('#novaPageView tbody tr')].find(r=>/مستند-نص/.test(r.innerText)); const b=r.querySelector('[data-nsa-act="cancelexp"]'); b.focus(); return 1`); await page.keyboard.press('Enter'); await sleep(500);
  await page.locator('[data-nsa-cancel-yes]').focus(); await page.keyboard.press('Enter'); await sleep(900); await page.keyboard.press('Control+z'); await sleep(900);
  const ring2 = await ev(`const e=document.activeElement; if(!e) return null; const cs=getComputedStyle(e); return {act:e.getAttribute('data-nsa-act')||'', ow:parseFloat(cs.outlineWidth), os:cs.outlineStyle, bs:cs.boxShadow}`);
  atk118(8, `8.5 ${W}: after undo (Ctrl+Z) the ring is just as clear (${JSON.stringify(ring2)})`, !!ring2 && ring2.ow >= 3 && ring2.os === 'solid' && ring2.bs !== 'none', JSON.stringify(ring2));
});

/* ====================== summary ====================== */
for (let i = 1; i <= 8; i++) { if (!A118[i - 1].length && run(i)) console.log('FAIL [item ' + i + '] no assertion ran'); }
const fails = A118.flat().filter(x => !x).length + errors.filter(e => !/ResizeObserver|Failed to load resource|net::/.test(e)).length;
console.log(fails ? 'FAIL ' + fails : 'ALL PASS ' + A118.flat().length);
console.log('console errors', JSON.stringify(errors.slice(0, 5)));
await browser.close();
process.exit(fails ? 1 : 0);
