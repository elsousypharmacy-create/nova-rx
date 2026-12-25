// OWNER-R127 (built on the R125 harness): real mouse + real keyboard at FB_W x FB_H (1366 and 1920). Eight items; every assert prints what it measured. NOT measured: real accounts, touch hardware, printing, server sync, English / dark themes, other widths.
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
const shotN = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r127-${n}-${W}.png` }); };
const sleep = ms => page.waitForTimeout(ms);
const ev = (body, arg) => page.evaluate(new Function('arg', body), arg);
/* ===== R118 accounts cashier — real mouse + keyboard at FB_W×FB_H ===== */
const A118 = Array.from({ length: 11 }, () => []); const atk118 = (i, n, c, d = '') => { A118[i - 1].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[item ${i}] ` + n + (c || !d ? '' : '  ' + String(d).slice(0, 700))); };
const sec = async (i, name, fn) => { if (!run(i)) return; try { await fn(); } catch (e) { let ctx = ''; try { ctx = await ev('return document.body.dataset.activePage+"/"+(document.body.dataset.novaView||"")+" dlg="+[...document.querySelectorAll("dialog[open],[role=dialog]")].map(d=>d.id||d.className).join(",")'); if (SHOTS) await page.screenshot({ path: `${SHOTS}/r127-crash-${i}-${W}.png` }); } catch (e2) {} atk118(i, name + ' — section crashed: ' + String(e && e.message || e).slice(0, 300) + ' @' + ctx, false); } };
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
const shot = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r127-${n}-${W}.png` }); };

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

/* ====================== ITEM 1: Esc closes the window only ====================== */
await sec(1, 'esc', async () => {
  await goAccounts(true); await approveIf('هاني'); await goCust(); await sleep(700);
  await typeCust('عميل رقم 1'); await sleep(700);
  const id = await ev(`const r=[...document.querySelectorAll('.nova-tbl-scroll tbody tr')].find(r=>r.querySelector('[data-cust-del]')); return r?r.querySelector('[data-cust-del]').getAttribute('data-cust-del'):null`);
  await ev(`const sc=document.querySelector('.nova-tbl-scroll'); sc.scrollTop=Math.min(sc.scrollHeight, 120); return 1`); await sleep(500);
  for (const how of ['mouse', 'keyboard']) {
    const delSel = `[data-cust-del="${id}"]`;
    await ev(`document.querySelector(arg).scrollIntoView({block:'center'}); return 1`, delSel); await sleep(500); const s0 = await stNow();
    if (how === 'mouse') { const bb = await ev(RCm + `return R(document.querySelector(arg))`, delSel); await page.mouse.click(bb[0] + bb[2] / 2, bb[1] + bb[3] / 2); } else { await page.locator(delSel).focus(); await page.keyboard.press('Enter'); }
    await sleep(500); const up = await ev(`return !!document.getElementById('novaDelDup')`);
    await page.keyboard.press('Escape'); await sleep(700);
    const s1 = await stNow(); const gone = await ev(`return !document.getElementById('novaDelDup')`); const fo = await focOn(delSel);
    atk118(1, `1.${how} ${W}: customers → search «${s0.q}» → «حذف» (window ${up}) → Esc: window closed (${gone}); still customers, same tab/search/scroll (${JSON.stringify(s1)} vs ${JSON.stringify(s0)}); focus back on that customer's «حذف» (${fo})`, up && gone && sameSt(s0, s1) && s1.ap === 'customers' && fo, JSON.stringify({ s0, s1 }));
  }
  const escCase = async (label, open, dlgSel, openerSel) => {
    const s0 = await stNow(); await open(); await sleep(600);
    const present = await ev(`return !!document.querySelector(arg)`, dlgSel);
    await page.keyboard.press('Escape'); await sleep(700);
    const s1 = await stNow(); const gone = await ev(`return !document.querySelector(arg)`, dlgSel); const fo = await focOn(openerSel);
    atk118(1, `1.${label} ${W}: window opens (${present}); Esc closes only it (${gone}); screen/tab/search/scroll unchanged (${sameSt(s0, s1)}: ${s1.ap}/${s1.nav}/«${s1.q}»/${s1.sc}); focus back on the opener (${fo})`, present && gone && sameSt(s0, s1) && fo, JSON.stringify({ s0, s1 }));
  };
  await typeCust(''); await sleep(500);
  await escCase('add-customer', () => page.locator('#novaCustAdd').click(), '#novaCustAddDlg', '#novaCustAdd');
  const did = await ev(`return document.querySelector('.nova-tbl-scroll [data-cust-detail]').getAttribute('data-cust-detail')`);
  await escCase('details', () => page.locator(`[data-cust-detail="${did}"]`).first().click(), '#novaCustDetail', `[data-cust-detail="${did}"]`);
  const deb = await ev(`const b=document.querySelector('.nova-tbl-scroll [data-pay-debt]'); return b?b.getAttribute('data-pay-debt'):null`);
  if (deb) await escCase('pay-debt', () => page.locator(`[data-pay-debt="${deb}"]`).first().click(), '#novaPayDebt', `[data-pay-debt="${deb}"]`);
  const imp = page.locator('button:has-text("استيراد عملاء")').first(); const impSel = await ev(`const b=[...document.querySelectorAll('#novaPageView button')].find(b=>/استيراد عملاء/.test(b.innerText)); if(!b) return null; b.setAttribute('data-r127-imp','1'); return '[data-r127-imp]'`);
  if (await imp.count()) await escCase('import', () => imp.click(), '#novaCustImpModal,#novaImportModal', impSel);
  /* detail → remove: first Esc closes only the confirmation, the second closes the details, never the screen */
  { const zid = await ev(`const r=[...document.querySelectorAll('.nova-tbl-scroll tbody tr')].find(r=>r.querySelector('[data-cust-del]')); return r.querySelector('[data-cust-detail]').getAttribute('data-cust-detail')`);
    await ev(`document.querySelector('[data-cust-detail="'+arg+'"]').scrollIntoView({block:'center'}); return 1`, zid); await sleep(500); const s0 = await stNow(); { const bb = await ev(RCm + `return R(document.querySelector('[data-cust-detail="'+arg+'"]'))`, zid); await page.mouse.click(bb[0] + bb[2] / 2, bb[1] + bb[3] / 2); } await sleep(500); await page.locator('[data-cd-deldup]').click(); await sleep(500);
    await page.keyboard.press('Escape'); await sleep(500); const a = await ev(`return {del:!!document.getElementById('novaDelDup'), det:!!document.getElementById('novaCustDetail')}`); const s1 = await stNow();
    await page.keyboard.press('Escape'); await sleep(600); const b = await ev(`return {del:!!document.getElementById('novaDelDup'), det:!!document.getElementById('novaCustDetail')}`); const s2 = await stNow(); const fo = await focOn(`[data-cust-detail="${zid}"]`);
    atk118(1, `1.details→remove ${W}: 1st Esc closes only the confirmation (${JSON.stringify(a)}), 2nd closes the details (${JSON.stringify(b)}); screen unchanged (${sameSt(s0, s1) && sameSt(s0, s2)}); focus on «تفاصيل» (${fo})`, !a.del && a.det && !b.del && !b.det && sameSt(s0, s1) && sameSt(s0, s2) && fo, JSON.stringify({ s0, s1, s2 })); }
  /* the shared-number banner: Esc folds it, screen unchanged */
  /* expenses */
  await goAccounts(); await goSec('المصروفات'); await sleep(500);
  await ev(`for(let i=0;i<3;i++) window.novaExpenses.addFromDrawer(1+i,'مستند هـ'+i,'other'); return 1`); await ev(S_API + ` S.addExpense({id:'r127-d1',amount:5,category:'other',document:'طلب ه1',createdBy:'u',note:''}); return 1`); await reloadTo('المصروفات'); await approveIf('هاني'); await sleep(500);
  await escCase('add-expense', () => page.locator('[data-nsa-act="addexp"]').first().click(), '#novaSupplierAccountsDialogHost .nsa-dialog', '[data-nsa-act="addexp"]');
  const eid = await ev(`return document.querySelector('[data-nsa-act="cancelexp"]').getAttribute('data-eid')`);
  await escCase('cancel-expense', () => page.locator(`[data-nsa-act="cancelexp"][data-eid="${eid}"]`).click(), '#novaSupplierAccountsDialogHost .nsa-dialog', `[data-nsa-act="cancelexp"][data-eid="${eid}"]`);
  await page.locator('[data-nsa-filter="draft"]').click(); await sleep(300);
  const rid = await ev(`const b=document.querySelector('[data-nsa-act="reject"]'); return b?b.getAttribute('data-eid')||b.getAttribute('data-sid'):null`);
  if (rid) await escCase('reject-expense', () => page.locator('[data-nsa-act="reject"]').first().click(), '#novaSupplierAccountsDialogHost .nsa-dialog', '[data-nsa-act="reject"]');
  await page.locator('[data-nsa-filter="all"]').click(); await sleep(300);
  await ev(`window.novaSales.add({ id:'S-R127-1', number:'S-R127-1', at:new Date().toISOString(), customer:'', payment:'cash', status:'final', tenders:[{method:'cash',amount:50}], credit:0, collected:50, subtotal:50, discount:0, vat:0, total:50, received:50, change:0, lines:[{name:'صنف أ',barcode:'B-A',unit:'box',unitFactor:1,price:50,qty:1,discount:0,lots:[{lot:'LA',expiry:'2028-01-01',qty:1,cost:30}]}] }); return 1`); await reloadTo('الملخص'); await approveIf('هاني'); await sleep(700);
  await escCase('date-popover', () => page.locator('.rep-per-btn').first().click(), '.rep-per-pop:not([hidden])', '.rep-per-btn');
  /* suppliers */
  await goSec('الموردين'); await sleep(700);
  await escCase('add-supplier', () => page.locator('[data-nsa-act="addsup"]').first().click(), '#novaSupplierAccountsDialogHost .nsa-dialog', '[data-nsa-act="addsup"]');
  const sact = await ev(`const b=document.querySelector('#novaSupplierAccountsSection tbody [data-nsa-act="pay"]'); return b?{sid:b.getAttribute('data-sid')}:null`);
  if (sact) await escCase('supplier-pay', () => page.locator(`#novaSupplierAccountsSection [data-nsa-act="pay"][data-sid="${sact.sid}"]`).first().click(), '#novaSupplierAccountsDialogHost .nsa-dialog', `[data-nsa-act="pay"][data-sid="${sact.sid}"]`);
});

/* ====================== ITEM 2: the expenses header stays clean while scrolling ====================== */
await sec(2, 'header', async () => {
  await goAccounts(true); await approveIf('هاني');
  await ev(`if(window.novaExpenses.list().length<22) for(let i=0;i<22;i++) window.novaExpenses.addFromDrawer(1+i,'مستند ج'+i,'other'); return 1`);
  await reloadTo('المصروفات'); await approveIf('هاني'); await sleep(900);
  const geo = () => ev(RCm + `const w=document.querySelector('#novaExpensesSection .nsa-table-wrap'); if(!w) return {err:'nowrap'}; const ths=[...w.querySelectorAll('th')]; const wr=R(w); const t0=R(ths[0]); if(!wr||!t0||!R(document.querySelector('#novaExpensesSection .nsa-filters'))) return {err:'norect '+!!wr+!!t0, vis:getComputedStyle(w).display, ap:document.body.dataset.activePage}; const cs=getComputedStyle(ths[0]); const mm=/rgba?\\(([^)]*)\\)/.exec(cs.backgroundColor); const m=mm?mm[1].split(/[ ,\\/]+/).map(Number):[0,0,0,0]; const opaque=!!mm&&(m.length<4||m[3]===1); const cov=ths.every(th=>{const r=th.getBoundingClientRect(); const e=document.elementFromPoint(r.left+r.width/2, r.top+r.height/2); return e===th||th.contains(e)}); const rows=[...w.querySelectorAll('tbody tr')].map(r=>r.getBoundingClientRect()); const hb=t0[1]+t0[3]; const clipped=rows.filter(r=>r.top<hb-1&&r.bottom>hb+1).length; const hh=new Set(rows.map(r=>Math.round(r.height))); const fr=R(document.querySelector('#novaExpensesSection .nsa-filters')); return {st:Math.round(w.scrollTop), thTop:t0[1]-wr[1], thH:t0[3], opaque, cov, clipped, rowH:[...hh].join('/'), filtersTop:fr[1], pv:document.getElementById('novaPageView').scrollTop, bg:cs.backgroundColor}`);
  const g0 = await geo(); M('R127-item2 header', JSON.stringify(g0)); if (g0.err) throw new Error('geo ' + JSON.stringify(g0));
  atk118(2, `2.1 ${W}: header cell background is solid (${g0.bg}), header on top at every cell (${g0.cov}), rows all ${g0.rowH}px`, g0.opaque && g0.cov && /^\d+$/.test(g0.rowH), JSON.stringify(g0));
  const box = await ev(RCm + `return R(document.querySelector('#novaExpensesSection .nsa-table-wrap'))`); await page.mouse.move(box[0] + box[2] / 2, box[1] + box[3] / 2);
  const bad = []; const chk = async (n, settleMs) => { await sleep(settleMs); const g = await geo(); if (!g.opaque || !g.cov || Math.abs(g.thTop) > 2 || g.pv || g.filtersTop < 40) bad.push(n + ':' + JSON.stringify(g)); return g; };
  /* mid-motion samples every 40 ms: the header must be clean even while rows move under it */
  for (let i = 0; i < 12; i++) { await page.mouse.wheel(0, 35); for (let k = 0; k < 4; k++) await chk('slow' + i + '.' + k, 40); }
  for (let r = 0; r < 3; r++) { for (let j = 0; j < 6; j++) { await page.mouse.wheel(0, -500); await sleep(10); } await chk('fastup' + r, 30); await chk('fastup-s' + r, 600); for (let j = 0; j < 6; j++) { await page.mouse.wheel(0, 500); await sleep(10); } await chk('fastdn' + r, 30); await chk('fastdn-s' + r, 600); }
  atk118(2, `2.2 ${W}: slow + fast wheel, sampled mid-motion: header solid, on top of every cell, fixed at the box top, filters never move, page never scrolls (${bad.length} problems)`, bad.length === 0, JSON.stringify(bad.slice(0, 2)));
  /* rest positions: whole rows only */
  const rest = []; for (const to of [0, 100, 250, 400, 100000]) { await ev(`document.querySelector('#novaExpensesSection .nsa-table-wrap').scrollTop=arg; return 1`, to); await sleep(800); const g = await geo(); if (g.clipped > 0 && g.st % 60 > 2 && (g.st % 60) < 58) rest.push(to + ':' + JSON.stringify(g)); }
  atk118(2, `2.3 ${W}: after the scroll settles the box rests on whole rows (${rest.length} half-row rests)`, rest.length === 0, JSON.stringify(rest.slice(0, 2)));
  /* smoothness: one wheel notch → the scroll position moves in one direction, no jump bigger than a row, no back-and-forth */
  await ev(`document.querySelector('#novaExpensesSection .nsa-table-wrap').scrollTop=0; return 1`); await sleep(700);
  const s2 = await (async () => { const p = page.evaluate(async () => { const w = document.querySelector('#novaExpensesSection .nsa-table-wrap'); const out = []; const t0 = performance.now(); return await new Promise(res => { const tick = () => { out.push(Math.round(w.scrollTop)); if (performance.now() - t0 < 1100) setTimeout(tick, 16); else res(out); }; tick(); }); }); await sleep(30); await page.mouse.wheel(0, 35); return await p; })();
  const mx = await ev(`const w=document.querySelector('#novaExpensesSection .nsa-table-wrap'); return Math.round(w.scrollHeight-w.clientHeight)`);
  let rev = 0, maxJ = 0; for (let i = 1; i < s2.length; i++) { const d = s2[i] - s2[i - 1]; if (d < 0) rev++; maxJ = Math.max(maxJ, Math.abs(d)); }
  M('R127-item2 scroll series (one notch)', JSON.stringify([...new Set(s2)]));
  atk118(2, `2.4 ${W}: one wheel notch glides in one direction to a whole row or the end (max ${mx}; positions ${[...new Set(s2)].join('→')}; reversals ${rev}; biggest single step ${maxJ}px ≤ 60)`, rev === 0 && maxJ <= 60 && (s2[s2.length - 1] % 60 <= 2 || Math.abs(s2[s2.length - 1] - mx) <= 2), JSON.stringify(s2));
  await shot('exp-header');
});

/* ====================== ITEM 3: a new customer is revealed ====================== */
await sec(3, 'new customer', async () => {
  await goAccounts(true); await approveIf('هاني'); await goCust(); await sleep(800);
  const addCust = async (name, phone, how) => {
    if (how === 'mouse') await page.locator('#novaCustAdd').click(); else { await page.locator('#novaCustAdd').focus(); await page.keyboard.press('Enter'); }
    await sleep(500); await page.locator('#novaCaName').fill(name); await page.locator('#novaCaPhone').fill(phone);
    if (how === 'mouse') await page.locator('#novaCaOk').click(); else { await page.locator('#novaCaPhone').press('Enter'); }
    await sleep(120);
  };
  const look = id => ev(RCm + `const r=document.querySelector('tr[data-cust-row="${id}"]'); if(!r) return {row:false}; const sc=document.querySelector('.nova-tbl-scroll'), q=R(sc), th=sc.querySelector('th').getBoundingClientRect().bottom, rr=R(r); const b=r.querySelector('[data-cust-detail]'); const bg=getComputedStyle(r.querySelector('td')).backgroundColor; return {row:true, inBox: rr[1]>=th-1&&rr[1]+rr[3]<=q[1]+q[3]+1, inScreen: rr[1]>=0&&rr[1]+rr[3]<=innerHeight, focused:document.activeElement===b, hl:r.classList.contains('nx-newrow'), bg, q:(document.getElementById('novaFilter')||{}).value, toast:(document.getElementById('novaToast')||{innerText:''}).innerText}`);
  const newest = () => ev(`const l=JSON.parse(localStorage.getItem('nova-rx-demo-customers-v1')||'[]'); return l.length?l[l.length-1].id:null`);
  /* (a) no search: the list jumps to the new row at the end */
  for (const how of ['mouse', 'keyboard']) {
    await ev(`const sc=document.querySelector('.nova-tbl-scroll'); if(sc) sc.scrollTop=0; return 1`); await sleep(300);
    const nm = 'عميل-جديد-' + how, ph = how === 'mouse' ? '01234567801' : '01234567802';
    await addCust(nm, ph, how); await sleep(1800);
    const id = await newest(); const l = await look(id);
    M('R127-item3 ' + how, JSON.stringify(l)); await shot('newcust-' + how);
    atk118(3, `3.a.${how} ${W}: new customer saved at the list end — the list went to his row (in the list box ${l.inBox}, on screen ${l.inScreen}), focus on his «تفاصيل» (${l.focused}); highlight on (${l.hl}, ${l.bg})`, l.row && l.inBox && l.inScreen && l.focused && l.hl, JSON.stringify(l));
    await sleep(4300); const l2 = await look(id); atk118(3, `3.a.${how} ${W}: the mark fades after a few seconds (class ${l2.hl})`, !l2.hl, JSON.stringify(l2));
  }
  /* (b) a search is in force and matches him: search text kept, row revealed */
  await typeCust('عميل-جديد'); await sleep(700);
  await addCust('عميل-جديد-بحث', '01234567803', 'mouse'); await sleep(1800); { const id = await newest(); const l = await look(id);
    atk118(3, `3.b ${W}: search «عميل-جديد» in force: kept («${l.q}»), new row visible + focused + marked`, l.q === 'عميل-جديد' && l.row && l.inBox && l.inScreen && l.focused && l.hl, JSON.stringify(l)); }
  /* (c) a search that hides him: search kept, message says saved but hidden */
  await typeCust('بحث-ما-بيطابقش'); await sleep(700); await ev(`window.__t127=[]; const o=window.novaToast; window.novaToast=function(m){window.__t127.push(String(m)); return o&&o.apply(this,arguments)}; return 1`);
  await addCust('عميل-مخفي', '01234567804', 'mouse'); await sleep(2000);
  const msgs = await ev(`return window.__t127`); const q2 = await ev(`return (document.getElementById('novaFilter')||{}).value`); const id3 = await newest(); const rowHidden = await ev(`return !document.querySelector('tr[data-cust-row="${id3}"]')`);
  M('R127-item3 hidden messages', JSON.stringify(msgs));
  atk118(3, `3.c ${W}: search that hides him: search kept («${q2}»), row not shown (${rowHidden}), message «${msgs.join(' | ')}» says saved but hidden by the search`, q2 === 'بحث-ما-بيطابقش' && rowHidden && msgs.some(m => /اتحفظ/.test(m) && /مش ظاهر/.test(m) && /البحث/.test(m)), JSON.stringify(msgs));
  /* (d) a chip filter («مدينون») hides him: filter kept, message says so */
  await typeCust(''); await sleep(500); await page.locator('[data-cust-filter="debtors"]').click(); await sleep(600); await ev(`window.__t127=[]; return 1`);
  await addCust('عميل-مخفي-فلتر', '01234567805', 'mouse'); await sleep(2000);
  const m4 = await ev(`return window.__t127`); const act = await ev(`return document.querySelector('[data-cust-filter="debtors"]').getAttribute('aria-pressed')`);
  atk118(3, `3.d ${W}: chip filter «مدينون» hides him: filter kept (pressed ${act}), message «${m4.join(' | ')}» says saved but hidden by the filter`, act === 'true' && m4.some(m => /اتحفظ/.test(m) && /مش ظاهر/.test(m) && /الفلتر/.test(m)), JSON.stringify(m4));
  await page.locator('[data-cust-filter="all"]').click(); await sleep(400);
});

/* ====================== ITEM 4: the shared-number banner opens with zero motion ====================== */
await sec(4, 'banner motion', async () => {
  await ev(`const a=JSON.parse(localStorage.getItem('nova-rx-demo-customers-v1')||'[]'); if(!a.some(x=>x.id==='DEMO-p1')) a.push({id:'DEMO-p1',name:'عميل تجريبي',phone:'1077776666',tier:'جديد',points:0,visits:0,pastInvoices:[]},{id:'DEMO-p2',name:'عميلة تجريبية',phone:'01077776666',tier:'جديد',points:0,visits:0,pastInvoices:[]}); localStorage.setItem('nova-rx-demo-customers-v1',JSON.stringify(a)); return 1`);
  await reloadTo(null); await approveIf('هاني'); await goCust(); await sleep(900);
  const pos = () => ev(RCm + `const g=s=>{const e=document.querySelector(s); return e?R(e):null}; const th=document.querySelector('.nova-tbl-scroll th'); const r1=document.querySelector('.nova-tbl-scroll tbody tr'); return {scroller:g('.nova-tbl-scroll'), th:th?R(th):null, row1:r1?R(r1):null, search:g('#novaFilter'), add:g('#novaCustAdd'), chips:g('#novaCustChips'), banner:g('#novaDupBanner'), slot:g('#novaDupBanner'), kpis:g('.nova-kpis'), imp:(()=>{const b=[...document.querySelectorAll('#novaPageView button')].find(b=>/استيراد/.test(b.innerText)); return b?R(b):null})()}`);
  const diff = (a, b) => { const out = []; for (const k of Object.keys(a)) { if (!a[k] || !b[k]) continue; const d = Math.max(...a[k].map((v, i) => Math.abs(v - b[k][i]))); if (d > 2) out.push(k + ':' + d); } return out; };
  const p0 = await pos();
  atk118(4, `4.0 ${W}: the banner exists with the shared number`, !!p0.banner, JSON.stringify(p0.banner));
  for (const how of ['mouse', 'keyboard']) {
    if (how === 'mouse') await page.locator('#novaDupBanner .nova-dup-in').click(); else { await page.locator('#novaDupBanner .nova-dup-in').focus(); await page.keyboard.press('Enter'); }
    await sleep(500); const p1 = await pos(); const open = await ev(`return document.querySelector('#novaDupBanner .nova-dup-in').classList.contains('open')`);
    const d1 = diff(p0, p1); M('R127-item4 open ' + how, JSON.stringify({ open, moved: d1, banner: p1.banner, scroller: p1.scroller }));
    await shot('banner-open-' + how);
    atk118(4, `4.1.${how} ${W}: banner opens (${open}); scroller / header / first row / search / buttons / chips move at most 2px (moved: ${JSON.stringify(d1)})`, open && d1.length === 0, JSON.stringify({ p0, p1 }));
    if (how === 'mouse') await page.locator('#novaDupBanner .nova-dup-in').click(); else await page.keyboard.press('Escape');
    await sleep(500); const p2 = await pos(); const d2 = diff(p0, p2); const cl = await ev(`return !document.querySelector('#novaDupBanner .nova-dup-in').classList.contains('open')`);
    atk118(4, `4.2.${how} ${W}: closing it (${cl}) also moves nothing (moved: ${JSON.stringify(d2)}); still the customers screen`, cl && d2.length === 0 && (await ev(`return document.body.dataset.activePage`)) === 'customers', JSON.stringify({ p0, p2 }));
  }
});

/* ====================== ITEM 5: undo of a customer delete returns to «حذف» ====================== */
await sec(5, 'undo focus', async () => {
  await goAccounts(true); await approveIf('هاني'); await goCust(); await sleep(800);
  for (const [how, where] of [['mouse', 'mid'], ['keyboard', 'mid'], ['mouse', 'end'], ['keyboard', 'end']]) {
    const id = await ev(`const sc=document.querySelector('.nova-tbl-scroll'); const rows=[...sc.querySelectorAll('tbody tr')].filter(r=>r.querySelector('[data-cust-del]')); const r=arg==='end'?rows[rows.length-1]:rows[Math.min(3,rows.length-1)]; r.scrollIntoView({block:arg==='end'?'end':'center'}); return r.querySelector('[data-cust-del]').getAttribute('data-cust-del')`, where); await sleep(500);
    const delSel = `[data-cust-del="${id}"]`;
    if (how === 'mouse') { await page.locator(delSel).click(); await sleep(500); await page.locator('[data-dd-yes]').click(); } else { await page.locator(delSel).focus(); await page.keyboard.press('Enter'); await sleep(500); await page.locator('[data-dd-yes]').focus(); await page.keyboard.press('Enter'); }
    await sleep(1700); const a = await actNow();
    if (how === 'mouse') { const u = await undoBtn(); await pressUndo(u); } else await page.keyboard.press('Enter');
    await sleep(1200);
    const f = await ev(RCm + `const b=document.querySelector('${delSel}'); if(!b) return null; const sc=document.querySelector('.nova-tbl-scroll'), q=R(sc), th=sc.querySelector('th').getBoundingClientRect().bottom, r=R(b); const cs=getComputedStyle(b); return {r, q, th:Math.round(th), st:Math.round(sc.scrollTop), mx:Math.round(sc.scrollHeight-sc.clientHeight), focused:document.activeElement===b, inBox:r[1]>=th&&r[1]+r[3]<=q[1]+q[3], inScreen:r[1]>=0&&r[1]+r[3]<=innerHeight, outline:cs.outlineWidth+' '+cs.outlineStyle, ringAttr:b.hasAttribute('data-nx-refocus'), txt:b.innerText.trim()}`);
    M('R127-item5 ' + how + ' ' + where, JSON.stringify({ afterDelete: a, f })); await shot('undo-' + how + '-' + where);
    atk118(5, `5.${how}.${where} ${W}: after delete focus on «تراجع» (${a && a.undo}); after the undo focus is back on that customer's own «${f && f.txt}» button (${f && f.focused}), in the list box (${f && f.inBox}) and on screen (${f && f.inScreen}), visible ring (${f && f.outline}, mark ${f && f.ringAttr})`, !!a && a.undo && !!f && f.focused && f.inBox && f.inScreen && f.txt === 'حذف' && (f.ringAttr || parseFloat(f.outline) >= 3), JSON.stringify({ a, f }));
    await clickClose();
  }
});

/* ====================== ITEM 6: the «older build» bar — LIVE measurement ====================== */
await sec(6, 'stale bar', async () => {
  await goAccounts(true); await approveIf('هاني');
  await ev(`if(window.novaExpenses.list().length<14) for(let i=0;i<14;i++) window.novaExpenses.addFromDrawer(1+i,'مستند ب'+i,'other'); return 1`); await reloadTo('المصروفات'); await approveIf('هاني'); await sleep(500);
  /* how it is forced: the page re-reads /index.html; the test serves it with one asset hash the open page does not have — exactly what a new deploy under an open tab looks like */
  await ctx.route('**/index.html*', async r => { const resp = await r.fetch(); const body = await resp.text(); await r.fulfill({ response: resp, body: body.replace(/app-605-ux-round\.[0-9a-f]+\.js/, 'app-605-ux-round.deadbeef00.js') }); });
  await ev(`sessionStorage.removeItem('nx-upd-off'); window.__nxStaleCheck && window.__nxStaleCheck(); return 1`); await sleep(10500); /* R128: the bar shows after the second confirmation (8 s) */
  const info = () => ev(RCm + `const b=document.getElementById('novaUpdBar'); if(!b) return null; const br=R(b); const ov=(a,c)=>!(a[0]+a[2]<=c[0]||c[0]+c[2]<=a[0]||a[1]+a[3]<=c[1]||c[1]+c[3]<=a[1]); const hits=[]; let n=0; document.querySelectorAll('button,a,input,select,textarea,tr,th,td,h1,h2,h3,[role=tab],.nsa-filters,.nova-nav *').forEach(e=>{ if(b.contains(e)||!e.getClientRects().length) return; if(getComputedStyle(e).visibility==='hidden') return; const r=R(e); n++; if(r&&ov(br,r)) hits.push((e.id||e.className||e.tagName).toString().slice(0,24)+':'+(e.innerText||e.placeholder||'').trim().slice(0,12)) }); return {bar:br, hits, checked:n, txt:b.innerText.replace(/\\s+/g,' ').trim(), hasX:!!b.querySelector('[data-nx-updx]'), clip:b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1}`);
  const i0 = await info(); M('R127-item6 bar (live=' + /workers\.dev/.test(BASE) + ')', JSON.stringify(i0)); await shot('stale-bar');
  atk118(6, `6.1 ${W}: bar shows on ${BASE} («${i0 && i0.txt}») at ${i0 && JSON.stringify(i0.bar)} with ×`, !!i0 && i0.hasX && !i0.clip && i0.bar[1] <= 10, JSON.stringify(i0));
  for (const where of ['top', 'mid', 'end']) {
    await ev(`const w=document.querySelector('.nsa-table-wrap'); if(w) w.scrollTop = arg==='top'?0:arg==='mid'?Math.round((w.scrollHeight-w.clientHeight)/2):w.scrollHeight; return 1`, where); await sleep(900);
    const i = await info(); M('R127-item6 expenses ' + where, JSON.stringify({ checked: i && i.checked, hits: i && i.hits }));
    atk118(6, `6.2 ${W}: expenses at ${where}: ${i && i.checked} elements measured, bar covers none (hits ${JSON.stringify(i && i.hits)})`, !!i && i.hits.length === 0, JSON.stringify(i));
  }
  await goCust(); await sleep(700);
  for (const where of ['top', 'mid', 'end']) {
    await ev(`const w=document.querySelector('.nova-tbl-scroll'); if(w) w.scrollTop = arg==='top'?0:arg==='mid'?Math.round((w.scrollHeight-w.clientHeight)/2):w.scrollHeight; return 1`, where); await sleep(900);
    const i = await info(); const ph = await ev(RCm + `const f=document.getElementById('novaFilter'); const r=R(f); const e=document.elementFromPoint(r[0]+r[2]/2, r[1]+r[3]/2); return e===f`);
    M('R127-item6 customers ' + where, JSON.stringify({ checked: i && i.checked, hits: i && i.hits, searchHit: ph }));
    atk118(6, `6.3 ${W}: customers at ${where}: ${i && i.checked} elements measured, bar covers none (hits ${JSON.stringify(i && i.hits)}), search box reachable (${ph})`, !!i && i.hits.length === 0 && ph, JSON.stringify(i));
  }
  await page.locator('#novaUpdBar [data-nx-updx]').click(); await sleep(500); const gone = await ev(`return !document.getElementById('novaUpdBar')`);
  await ev(`window.__nxStaleCheck && window.__nxStaleCheck(); return 1`); await sleep(1800); const again = await ev(`return !!document.getElementById('novaUpdBar')`);
  await goAccounts(); await sleep(900); const again2 = await ev(`return !!document.getElementById('novaUpdBar')`);
  atk118(6, `6.4 ${W}: × closes it (${gone}); a new check and a page change in the same session do not bring it back (${!again}, ${!again2})`, gone && !again && !again2, '');
  await ev(`sessionStorage.removeItem('nx-upd-off'); return 1`); await ctx.unroute('**/index.html*');
});

/* ====================== ITEM 7: disabled «confirm import» button — measured ====================== */
await sec(7, 'disabled import', async () => {
  await goAccounts(true); await approveIf('هاني'); await goCust(); await sleep(700);
  await page.locator('button:has-text("استيراد عملاء")').first().click(); await sleep(900);
  const dis = await ev(`const b=document.getElementById('novaCiOk'); if(!b) return null; const cs=getComputedStyle(b); const L=c=>{const m=c.match(/[\\d.]+/g).map(Number).slice(0,3).map(v=>{v/=255; return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)}); return .2126*m[0]+.7152*m[1]+.0722*m[2]}; const l1=L(cs.color), l2=L(cs.backgroundColor); const ratio=(Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05); const r=b.getBoundingClientRect(); const en=document.querySelector('#novaCustImpModal .btn-secondary,#novaCustImpModal [data-ci-cancel]'); return {dis:b.disabled, txt:b.innerText.trim(), color:cs.color, bg:cs.backgroundColor, ratio:Math.round(ratio*100)/100, op:cs.opacity, bs:cs.borderTopStyle, bw:cs.borderTopWidth, bc:cs.borderTopColor, cur:cs.cursor, w:Math.round(r.width), h:Math.round(r.height), vis:r.top>=0&&r.bottom<=innerHeight}`);
  M('R127-item7 disabled import button', JSON.stringify(dis)); await shot('import-disabled');
  atk118(7, `7.1 ${W}: disabled «${dis && dis.txt}»: text ${dis && dis.color} on ${dis && dis.bg} = ${dis && dis.ratio}:1 (needs ≥ 4.5), opacity ${dis && dis.op}`, !!dis && dis.dis && dis.ratio >= 4.5 && dis.op === '1', JSON.stringify(dis));
  atk118(7, `7.2 ${W}: its border is ${dis && dis.bs} ${dis && dis.bw} ${dis && dis.bc} (dashed, ≥ 2px), cursor ${dis && dis.cur}, ${dis && dis.w}×${dis && dis.h}px fully on screen (${dis && dis.vis})`, !!dis && dis.bs === 'dashed' && parseFloat(dis.bw) >= 2 && dis.cur === 'not-allowed' && dis.vis, JSON.stringify(dis));
  await page.keyboard.press('Escape'); await sleep(400);
});

/* ====================== summary ====================== */
for (let i = 1; i <= 7; i++) { if (!A118[i - 1].length && run(i)) console.log('FAIL [item ' + i + '] no assertion ran'); }
const fails = A118.flat().filter(x => !x).length + errors.filter(e => !/ResizeObserver|Failed to load resource|net::/.test(e)).length;
console.log(fails ? 'FAIL ' + fails : 'ALL PASS ' + A118.flat().length);
console.log('console errors', JSON.stringify(errors.slice(0, 5)));
await browser.close();
process.exit(fails ? 1 : 0);
