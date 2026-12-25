// OWNER-R126 (built on the R125 harness): real mouse + real keyboard at FB_W x FB_H (1366 and 1920). Eight items; every assert prints what it measured. NOT measured: real accounts, touch hardware, printing, server sync, English / dark themes, other widths.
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
const shotN = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r126-${n}-${W}.png` }); };
const sleep = ms => page.waitForTimeout(ms);
const ev = (body, arg) => page.evaluate(new Function('arg', body), arg);
/* ===== R118 accounts cashier — real mouse + keyboard at FB_W×FB_H ===== */
const A118 = Array.from({ length: 11 }, () => []); const atk118 = (i, n, c, d = '') => { A118[i - 1].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[item ${i}] ` + n + (c || !d ? '' : '  ' + String(d).slice(0, 700))); };
const sec = async (i, name, fn) => { if (!run(i)) return; try { await fn(); } catch (e) { let ctx = ''; try { ctx = await ev('return document.body.dataset.activePage+"/"+(document.body.dataset.novaView||"")+" dlg="+[...document.querySelectorAll("dialog[open],[role=dialog]")].map(d=>d.id||d.className).join(",")'); if (SHOTS) await page.screenshot({ path: `${SHOTS}/r126-crash-${i}-${W}.png` }); } catch (e2) {} atk118(i, name + ' — section crashed: ' + String(e && e.message || e).slice(0, 300) + ' @' + ctx, false); } };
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
const shot = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r126-${n}-${W}.png` }); };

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

/* ====================== ITEM 1: focus never lands on another row's destructive button ====================== */
await sec(1, 'safe focus', async () => {
  await goAccounts(true); await approveIf('هاني');
  await ev(`for (const [a,d] of [[3,'ف-أ'],[4,'ف-ب'],[5,'ف-ج'],[6,'ف-د']]) window.novaExpenses.addFromDrawer(a,'مستند '+d,'other'); return 1`);
  await reloadTo('المصروفات'); await approveIf('هاني'); await sleep(400);
  const paidOf = () => ev(S_API + ` return S.expenses().filter(x=>x.status==='paid'&&/^مستند ف-/.test(x.document)).map(x=>x.document).sort()`);
  const p0 = await paidOf();
  for (const filt of ['paid', 'all']) {
    await page.locator('[data-nsa-filter="' + filt + '"]').click(); await sleep(400);
    for (const how of ['mouse', 'keyboard']) {
      const doc = how === 'mouse' ? 'مستند ف-ب' : 'مستند ف-ج';
      const rowSel = `#novaPageView tbody tr:has(td:nth-child(3):text("${doc}"))`;
      if (how === 'mouse') { await page.locator(`#novaPageView tbody tr`, { hasText: doc }).locator('[data-nsa-act="cancelexp"]').click(); await sleep(500); await page.locator('[data-nsa-cancel-yes]').click(); }
      else { await page.locator(`#novaPageView tbody tr`, { hasText: doc }).locator('[data-nsa-act="cancelexp"]').focus(); await page.keyboard.press('Enter'); await sleep(500); await page.locator('[data-nsa-cancel-yes]').focus(); await page.keyboard.press('Enter'); }
      await sleep(1700);
      const a = await actNow(); M('R126-item1 focus after cancel (' + filt + ' ' + how + ')', JSON.stringify(a));
      atk118(1, `1.${filt}.${how} ${W}: after cancelling «${doc}» (filter ${filt}) focus is on a safe named control (${JSON.stringify(a)}), not on another row's destructive button`, !!a && !a.destructive && !a.body && (a.undo || a.heading || (a.act === 'cancelexp' && a.eid === 'x')), JSON.stringify(a));
      /* pressing Enter now must only undo (never cancel another row) */
      await page.keyboard.press('Enter'); await sleep(900);
      const p1 = await paidOf(); const a2 = await actNow();
      atk118(1, `1.${filt}.${how} ${W}: Enter right after the cancel restores exactly that one (paid ${p0.length} → ${p1.length}, same set: ${JSON.stringify(p1) === JSON.stringify(p0)}), focus then on its own row button (${JSON.stringify(a2)})`, JSON.stringify(p1) === JSON.stringify(p0) && !!a2 && !a2.body, JSON.stringify({ p0, p1, a2 }));
      await clickClose();
    }
  }
  /* approve / reject rows: reject is destructive too — after the dialog closes focus is on the same row or the section, never another row's */
  await ev(S_API + ` S.addExpense({id:'r126-d1',amount:5,category:'other',document:'طلب ر1',createdBy:'u',note:''}); S.addExpense({id:'r126-d2',amount:6,category:'other',document:'طلب ر2',createdBy:'u',note:''}); return 1`); await reloadTo('المصروفات'); await approveIf('هاني'); await sleep(300);
  await page.locator('[data-nsa-filter="draft"]').click(); await sleep(300);
  await page.locator('#novaPageView tbody tr', { hasText: 'طلب ر1' }).locator('[data-nsa-act="reject"]').click(); await sleep(600);
  await page.keyboard.press('Escape'); await sleep(700); const rj = await actNow();
  atk118(1, `1.5 ${W}: Esc out of the reject window returns to that row's own «رفض» (${JSON.stringify(rj)})`, !!rj && rj.act === 'reject' && (await ev(`return !!document.activeElement.closest('tr')&&/طلب ر1/.test(document.activeElement.closest('tr').innerText)`)), JSON.stringify(rj));
  /* customers delete + undo */
  await goAccounts(); await goCust(); await sleep(700);
  const id = await ev(`const r=[...document.querySelectorAll('.nova-tbl-scroll tbody tr')].find(r=>{const b=r.querySelector('[data-cust-del]'); return b&&/^DEMO-z1\\d$/.test(b.getAttribute('data-cust-del'))}); return r? r.querySelector('[data-cust-del]').getAttribute('data-cust-del'):null`);
  await page.locator('[data-cust-del="' + id + '"]').click(); await sleep(500); await page.locator('[data-dd-yes]').click(); await sleep(1700);
  const c1 = await actNow(); atk118(1, `1.6 ${W}: after deleting a customer focus is on «تراجع» (${JSON.stringify(c1)}), not on another row / the search box`, !!c1 && c1.undo && !c1.destructive, JSON.stringify(c1));
  await page.keyboard.press('Enter'); await sleep(1000); const c2 = await actNow();
  atk118(1, `1.7 ${W}: Enter on «تراجع» brings the customer back and focus is its own row button (${JSON.stringify(c2)})`, !!c2 && (c2.det === id || (c2.tag === 'BUTTON' && !c2.destructive)) && (await ev(`return !!document.querySelector('[data-cust-del="${id}"]')`)), JSON.stringify(c2));
});

/* ====================== ITEM 2: the approval pill with 61 / 66 / 111-character names ====================== */
await sec(2, 'chip names', async () => {
  const NAMES = ['د. مصطفى عبد الرحمن محمد إبراهيم علي حسن الشاذلي القرشي الهاشمي التميمي', 'مصطفى عبد الرحمن محمد إبراهيم علي حسن الشاذلي فرع مدينة نصر القاهرة الجديدة', 'مصطفى عبد الرحمن محمد إبراهيم علي حسن الشاذلي الأنصاري القرشي الهاشمي التميمي الكناني العدناني القحطاني فرع مدينة نصر'];
  for (const [k, nm] of NAMES.entries()) {
    await goAccounts(true); await sleep(300);
    if (await ev('return !!document.querySelector("[data-nx-sclock]")')) { await ev('document.querySelector("[data-nx-sclock]").click(); return 1'); await sleep(700); }
    await sleep(500); if (!(await ev('return !!document.getElementById("novaSaleApproval")'))) { await page.locator('[data-page="reports"]').first().click(); await page.waitForSelector('#novaSaleApproval', { timeout: 4000 }).catch(() => {}); }
    if (await ev('return !!document.getElementById("novaSaleApproval")')) await approve(nm);
    await goSec('المصروفات'); await ev(`window.novaExpenses.addFromDrawer(1+${k},'مستند-اسم-${k}','other'); return 1`); await reloadTo('المصروفات'); await approveIf(nm); await sleep(400);
    await page.locator('[data-nsa-act="cancelexp"]').first().click(); await sleep(500); await page.locator('[data-nsa-cancel-yes]').click(); await sleep(900);
    const st = await ev(RCm + `const c=document.getElementById('nxScopeChip'), t=document.getElementById('nxAccToast'); if(!c) return null; const nmE=c.querySelector('span'), b=nmE.querySelector('b'); const ov=(a,b)=>!(a[0]+a[2]<=b[0]||b[0]+b[2]<=a[0]||a[1]+a[3]<=b[1]||b[1]+b[3]<=a[1]); const cr=R(c), tr=t?R(t):null; const bb=b.getBoundingClientRect(), cc=c.getBoundingClientRect(); const btns=[...document.querySelectorAll('#novaPageView button,#nxAccToast button')].filter(e=>e.getClientRects().length&&!c.contains(e)&&(()=>{const r=e.getBoundingClientRect(); const x=r.left+r.width/2,y=r.top+r.height/2; const h=document.elementFromPoint(x,y); const hit=h&&(c.contains(h)||c===h); if(!hit) return false; c.style.pointerEvents='none'; const h2=document.elementFromPoint(x,y); c.style.pointerEvents=''; return !!h2&&(e===h2||e.contains(h2))})()).map(e=>R(e)); return {chip:cr, toast:tr, name:b.innerText.replace(/\\s+/g,' ').trim(), title:c.title, clipV:bb.top<cc.top+1||bb.bottom>cc.bottom-1, clipH:c.scrollWidth>c.clientWidth+1||nmE.scrollWidth>nmE.clientWidth+1, over: tr? ov(cr,tr):null, overBtn: btns.length>0, hscroll: document.documentElement.scrollWidth>innerWidth+1, ell:getComputedStyle(nmE).textOverflow}`);
    M('R126-item2 name#' + k + ' len ' + nm.length, JSON.stringify(st)); await shot('chip-' + k);
    const want = nm.replace(/\s+/g, ' ').trim();
    atk118(2, `2.${k + 1} ${W}: a ${nm.length}-character approver name shows COMPLETE in the pill («${(st && st.name || '').slice(-18)}»), pill ${st && st.chip[2]}×${st && st.chip[3]}, no clipping`, !!st && st.name === want && !st.clipV && !st.clipH && st.chip[3] <= 66 && st.chip[2] <= Math.min(540, Math.round(W * .42)) + 2, JSON.stringify(st));
    atk118(2, `2.${k + 1} ${W}: full name also in the pill's tooltip; pill covers neither the toast nor any button; no horizontal scroll`, !!st && st.title === want && st.over === false && !st.overBtn && !st.hscroll, JSON.stringify(st));
    await pressUndo(await undoBtn()); await sleep(600); await clickClose();
  }
});

/* ====================== ITEM 3: the «older build» bar covers nothing ====================== */
await sec(3, 'stale bar', async () => {
  await goAccounts(true); await approveIf('هاني');
  await ev(`for(let i=0;i<14;i++) window.novaExpenses.addFromDrawer(1+i,'مستند ب'+i,'other'); return 1`); await reloadTo('المصروفات'); await approveIf('هاني'); await sleep(500);
  await ctx.route('**/index.html*', async r => { const resp = await r.fetch(); const body = await resp.text(); await r.fulfill({ response: resp, body: body.replace('</head>', '<script src="/assets/app-999-fake.js"></script></head>') }); });
  await ev(`window.__nxStale=1; sessionStorage.removeItem('nx-upd-off'); window.__nxStaleCheck && window.__nxStaleCheck(); return 1`); await sleep(1500);
  const info = () => ev(RCm + `const b=document.getElementById('novaUpdBar'); if(!b) return null; const br=R(b); const ov=(a,c)=>!(a[0]+a[2]<=c[0]||c[0]+c[2]<=a[0]||a[1]+a[3]<=c[1]||c[1]+c[3]<=a[1]); const hits=[]; document.querySelectorAll('button,a,input,select,textarea,tr,th,td,h1,h2,[role=tab],.nova-tab').forEach(e=>{ if(b.contains(e)||!e.getClientRects().length) return; const cs=getComputedStyle(e); if(cs.visibility==='hidden') return; const r=R(e); if(r&&ov(br,r)) hits.push((e.id||e.className||e.tagName).toString().slice(0,24)+':'+(e.innerText||e.placeholder||'').trim().slice(0,12)) }); const bt=b.querySelector('button'); const x=b.querySelector('[data-nx-updx]'); return {bar:br, hits, txt:b.innerText.replace(/\\s+/g,' ').trim(), clip:b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1, hasX:!!x}`);
  const i0 = await info(); M('R126-item3 bar', JSON.stringify(i0)); await shot('stale-bar');
  atk118(3, `3.1 ${W}: the older-build bar shows (${i0 && i0.txt}) at ${i0 && JSON.stringify(i0.bar)} in the top bar row, with its own ×`, !!i0 && i0.bar[1] <= 10 && i0.bar[3] <= 44 && i0.hasX && !i0.clip, JSON.stringify(i0));
  for (const where of ['top', 'mid', 'end']) {
    await ev(`const w=document.querySelector('.nsa-table-wrap'); if(w) w.scrollTop = arg==='top'?0:arg==='mid'?Math.round((w.scrollHeight-w.clientHeight)/2):w.scrollHeight; return 1`, where); await sleep(700);
    const i = await info(); atk118(3, `3.2 ${W}: expenses scrolled to ${where}: the bar covers no button / row / cell / heading (hits ${JSON.stringify(i && i.hits)})`, !!i && i.hits.length === 0, JSON.stringify(i));
  }
  await goAccounts(); await goCust(); await sleep(600);
  const j = await info(); const ph = await ev(RCm + `const f=document.getElementById('novaFilter'); const r=R(f); const e=document.elementFromPoint(r[0]+r[2]/2, r[1]+r[3]/2); return {r, hit:e===f, ph:f.placeholder}`);
  atk118(3, `3.3 ${W}: customers: the search placeholder («${ph.ph}») is fully visible/hit-testable and the bar covers nothing (hits ${JSON.stringify(j && j.hits)})`, ph.hit && !!j && j.hits.length === 0, JSON.stringify({ ph, j }));
  await page.locator('#novaUpdBar [data-nx-updx]').click(); await sleep(400);
  const gone = await ev(`return !document.getElementById('novaUpdBar')`);
  await ev(`window.__nxStaleCheck && window.__nxStaleCheck(); return 1`); await sleep(1500); const again = await ev(`return !!document.getElementById('novaUpdBar')`);
  atk118(3, `3.4 ${W}: pressing × closes it (${gone}) and it does not come back in the same session (${!again})`, gone && !again, '');
  await ev(`sessionStorage.removeItem('nx-upd-off'); return 1`);
  await ctx.unroute('**/index.html*');
});

/* ====================== ITEM 4: expenses = its own scroller ====================== */
await sec(4, 'expenses frame', async () => {
  await goAccounts(true); await approveIf('هاني'); await ev(`if(window.novaExpenses.list().length<14) for(let i=0;i<14;i++) window.novaExpenses.addFromDrawer(1+i,'مستند ج'+i,'other'); const S=window.NovaSupplierAccounts.createSupplierAccounts(localStorage,'nova.supplierAccounts',{categories:['rent','other']}); for(let i=0;i<5;i++) S.addExpense({id:'r126-v'+i,amount:5+i,category:'other',document:'طلب '+i,createdBy:'u',note:''}); S.approveExpense('r126-v1','م'); S.approveExpense('r126-v2','م'); return 1`); await reloadTo('المصروفات'); await approveIf('هاني'); await sleep(600);
  const geo = () => ev(RCm + `const pv=document.getElementById('novaPageView'), w=document.querySelector('.nsa-table-wrap'); if(!w) return null; const th=w.querySelector('th'); const thB=th.getBoundingClientRect().bottom, wq=w.getBoundingClientRect(); const rows=[...w.querySelectorAll('tbody tr')].map(r=>r.getBoundingClientRect()); const half=rows.filter(r=>(r.top<thB-1&&r.bottom>thB+1)||(r.top<wq.bottom-1&&r.bottom>wq.bottom+1)).length; const f=document.querySelector('.nsa-filters'); const fr=R(f), tr=R(th); return {pvScroll:pv.scrollTop, pvOver:pv.scrollHeight-pv.clientHeight, wst:Math.round(w.scrollTop), wmax:Math.round(w.scrollHeight-w.clientHeight), half, filters:fr, th:tr, wrap:R(w), vh:innerHeight, rows:rows.length, docScroll:document.scrollingElement.scrollTop}`);
  const g0 = await geo(); M('R126-item4 geometry', JSON.stringify(g0)); await shot('exp-frame');
  atk118(4, `4.1 ${W}: the page itself does not scroll (page overflow ${g0.pvOver}px), the table has its own scroller (${g0.wmax}px of scroll, ${g0.rows} rows)`, g0.pvOver <= 2 && g0.wmax > 100, JSON.stringify(g0));
  const bad = []; const chk = async n => { await sleep(700); const g = await geo(); if (g.half || g.pvScroll || g.filters[1] < 40 || g.th[1] < g.wrap[1] - 1 || g.th[1] > g.wrap[1] + 2 || g.wrap[1] + g.wrap[3] > g.vh) bad.push(n + ':' + JSON.stringify(g)); return g; };
  const box = await ev(RCm + `return R(document.querySelector('.nsa-table-wrap'))`); await page.mouse.move(box[0] + box[2] / 2, box[1] + box[3] / 2);
  for (let i = 0; i < 14; i++) { await page.mouse.wheel(0, 50); await sleep(100); if (i % 3 === 2) await chk('slow' + i); }
  let g = await chk('slow-end');
  for (let r = 0; r < 4; r++) { for (let j = 0; j < 6; j++) { await page.mouse.wheel(0, -600); await sleep(12); } await chk('fastup' + r); for (let j = 0; j < 6; j++) { await page.mouse.wheel(0, 600); await sleep(12); } await chk('fastdn' + r); }
  atk118(4, `4.2 ${W}: wheel slow + fast: filters and header stay visible and fixed, no half row, page never scrolls (problems ${bad.length}); end ${g.wst}/${g.wmax}`, bad.length === 0, JSON.stringify(bad.slice(0, 2)));
  const bad2 = []; await ev(`document.querySelector('.nsa-table-wrap').focus && 0; const b=document.querySelector('.nsa-table-wrap [data-nsa-act="cancelexp"]'); b.focus(); return 1`);
  for (const k of ['PageDown', 'End', 'Home', 'PageDown', 'ArrowDown', 'ArrowDown', 'End', 'PageUp']) { await page.keyboard.press(k); await sleep(700); const x = await geo(); if (x.half || x.pvScroll) bad2.push(k + ':' + JSON.stringify(x)); }
  atk118(4, `4.3 ${W}: keyboard (PageDown/End/Home/arrows) never leaves a half row or scrolls the page (${bad2.length})`, bad2.length === 0, JSON.stringify(bad2.slice(0, 2)));
  /* Tab walk: from the first filter through the rows */
  await ev(`document.querySelector('.nsa-table-wrap').scrollTop=0; document.querySelector('[data-nsa-filter="all"]').focus(); return 1`); await sleep(300);
  const walk = []; for (let i = 0; i < 22; i++) { await page.keyboard.press('Tab'); await sleep(120); walk.push(await ev(RCm + `const e=document.activeElement, w=document.querySelector('.nsa-table-wrap'), pv=document.getElementById('novaPageView'); const r=e?R(e):null, wr=R(w), th=R(w.querySelector('th')); return {t:(e.innerText||e.tagName).trim().slice(0,14), in:!!w&&w.contains(e), top:r&&r[1], under:r&&w.contains(e)&&r[1]<th[1]+th[3]-1, outB:r&&w.contains(e)&&r[1]+r[3]>wr[1]+wr[3]+1, pv:pv.scrollTop, doc:document.scrollingElement.scrollTop, rail:(document.querySelector('.nx-rail')||{scrollTop:0}).scrollTop}`)); }
  const jumped = walk.filter(x => x.pv || x.doc || x.rail || x.under || x.outB);
  M('R126-item4 tab walk', JSON.stringify(walk.map(x => x.t + (x.in ? '' : '*')).join(' | ')));
  atk118(4, `4.4 ${W}: Tab ×22 from the filters through the rows: the page/rail never jump (pv/doc/rail scroll 0), the focused control is never under the sticky header or below the box (${jumped.length} problems)`, jumped.length === 0 && walk.some(x => x.in), JSON.stringify(jumped.slice(0, 2)));
});

/* ====================== ITEM 5: one form for every mobile number ====================== */
await sec(5, 'phones', async () => {
  await ev(`const a=JSON.parse(localStorage.getItem('nova-rx-demo-customers-v1')||'[]'); a.push({id:'DEMO-p1',name:'عميل تجريبي',phone:'1077776666',tier:'جديد',points:0,visits:0,pastInvoices:[]},{id:'DEMO-p2',name:'عميلة تجريبية',phone:'01077776666',tier:'جديد',points:0,visits:0,pastInvoices:[]},{id:'DEMO-p3',name:'عميل ثالث',phone:'+20 107 777 6666',tier:'جديد',points:0,visits:0,pastInvoices:[]}); localStorage.setItem('nova-rx-demo-customers-v1',JSON.stringify(a)); return 1`);
  await reloadTo(null); await approveIf('هاني'); await goCust(); await sleep(800);
  const rd = await ev(`const rows=[...document.querySelectorAll('.nova-tbl-scroll tbody tr')]; const ph=rows.map(r=>({n:(r.querySelector('.nova-cust-name')||{}).innerText||'', p:((r.querySelector('.nova-phone-row')||{}).childNodes||[])[0]?r.querySelector('.nova-phone-row').childNodes[0].textContent.trim():''})); const b=document.querySelector('#novaDupBanner .nova-dup-in'); const bn=b?(b.querySelector('.nova-dup-s').innerText.match(/\\d{9,13}/g)||[]):[]; return {ph, bn}`);
  const eg = rd.ph.filter(x => /تجريبي|تجريبية|ثالث/.test(x.n));
  M('R126-item5 rows', JSON.stringify(eg)); M('R126-item5 banner', JSON.stringify(rd.bn));
  atk118(5, `5.1 ${W}: the three «تجريبي» rows all show the same 01077776666 (${JSON.stringify(eg.map(x => x.p))})`, eg.length === 3 && eg.every(x => x.p === '01077776666'), JSON.stringify(eg));
  const egMob = rd.ph.filter(x => /^[+\d][\d ]+$/.test(x.p) && !/^05/.test(x.p));
  atk118(5, `5.2 ${W}: every Egyptian mobile in the list is written 01xxxxxxxxx (${egMob.filter(x => !/^01\d{9}$/.test(x.p)).length} odd)`, egMob.filter(x => /^(1|\+20|0020)/.test(x.p.replace(/\s/g, ''))).length === 0, JSON.stringify(egMob.filter(x => !/^01\d{9}$/.test(x.p)).slice(0, 3)));
  atk118(5, `5.3 ${W}: the banner numbers ${JSON.stringify(rd.bn)} are literally what the rows show (each is in a row; 01077776666 among them)`, rd.bn.length >= 1 && rd.bn.every(n => rd.ph.some(x => x.p === n)) && rd.bn.includes('01077776666'), JSON.stringify(rd));
  await page.locator('#novaDupBanner .nova-dup-in').click(); await sleep(400); const full = await ev(`return document.querySelector('#novaDupBanner .nova-dup-in').innerText.replace(/\\s+/g,' ')`); await page.keyboard.press('Escape');
  atk118(5, `5.4 ${W}: open banner also uses the same form (${(full.match(/\d{9,13}/g) || []).join(',')})`, (full.match(/\d{9,13}/g) || []).every(n => /^0\d{10}$/.test(n)), full.slice(0, 200));
  await page.locator('[data-cust-detail="DEMO-p1"]').click(); await sleep(600);
  const dt = await ev(`const m=document.getElementById('novaCustDetail'); return m.innerText.replace(/\\s+/g,' ')`);
  atk118(5, `5.5 ${W}: the details window shows 01077776666 too`, /01077776666/.test(dt) && !/(^|\D)1077776666/.test(dt.replace(/01077776666/g, '')), dt.slice(0, 200));
  await page.keyboard.press('Escape'); await sleep(400);
});

/* ====================== ITEM 6: date range — paste formats + visible errors ====================== */
await sec(6, 'date input', async () => {
  await ev(`window.novaSales.add({ id:'S-R126-1', number:'S-R126-1', at:new Date().toISOString(), customer:'', payment:'cash', status:'final', tenders:[{method:'cash',amount:50}], credit:0, collected:50, subtotal:50, discount:0, vat:0, total:50, received:50, change:0, lines:[{name:'صنف أ',barcode:'B-A',unit:'box',unitFactor:1,price:50,qty:1,discount:0,lots:[{lot:'LA',expiry:'2028-01-01',qty:1,cost:30}]}] }); return 1`);
  await reloadTo('المصروفات'); await approveIf('هاني'); await sleep(500);
  const label = () => ev(`return document.querySelector('.rep-per-btn').innerText.trim()`);
  const l0 = await label();
  await page.locator('.rep-per-btn').first().click(); await sleep(400);
  const paste = (sel, txt) => ev(`const el=document.querySelector(arg[0]); el.value=''; el.focus(); const dt=new DataTransfer(); dt.setData('text',arg[1]); el.dispatchEvent(new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true})); return el.value`, [sel, txt]);
  const outs = {};
  for (const f of ['2026-12-01', '01-12-2026', '1/12/2026', '01122026', '20261201', '01.12.2026', '٠١/١٢/٢٠٢٦', ' 2026/12/01 ']) outs[f] = await paste('[data-rep-from]', f);
  M('R126-item6 pastes', JSON.stringify(outs));
  atk118(6, `6.1 ${W}: pasting the day in 8 known forms always gives 01/12/2026 (${JSON.stringify(Object.values(outs))})`, Object.values(outs).every(v => v === '01/12/2026'), JSON.stringify(outs));
  /* typed digits still mask */
  await page.locator('[data-rep-to]').fill(''); await page.locator('[data-rep-to]').type('15122026', { delay: 25 }); const tv = await ev(`return document.querySelector('[data-rep-to]').value`);
  atk118(6, `6.2 ${W}: typing 15122026 shows ${tv}`, tv === '15/12/2026', tv);
  const tryApply = async (from, to) => { await page.locator('[data-rep-from]').fill(from); await page.locator('[data-rep-to]').fill(to); await page.locator('.rep-per-ok').click(); await sleep(400); return ev(`const m=document.querySelector('.rep-per-err'); const p=document.querySelector('.rep-per-pop'); const e=m&&!m.hidden?m.innerText.trim():''; const inv=[...document.querySelectorAll('.rep-per-pop input[aria-invalid]')].map(i=>i.hasAttribute('data-rep-from')?'from':'to'); const R=e=>{const r=e.getBoundingClientRect();return [Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)]}; return {err:e, inv, open:!!p&&!p.hidden&&p.getClientRects().length>0, label:document.querySelector('.rep-per-btn').innerText.trim(), pop:p?R(p):null, vw:innerWidth, errBox:m&&!m.hidden?R(m):null}`); };
  const cases = [['99/99/2026', '15/12/2026', /مش موجود/, 'from'], ['abc', '15/12/2026', /اكتب التاريخ/, 'from'], ['01/12/2026', '01/01/2030', /لسه ما جاش/, 'to'], ['20/12/2026', '10/12/2026', /بعد/, 'to'], ['31/02/2026', '', /مش موجود/, 'from']];
  for (const [f, t, re, which] of cases) {
    const r = await tryApply(f, t);
    atk118(6, `6.3 ${W}: «${f}» → «${t}» shows the Arabic message «${r.err}» next to the field (${JSON.stringify(r.inv)}), the popover stays open and the filter is unchanged («${r.label}»)`, re.test(r.err) && r.inv.includes(which) && r.open && r.label === l0 && r.pop[0] >= 0 && r.errBox && r.errBox[0] >= 0 && r.errBox[0] + r.errBox[2] <= r.vw, JSON.stringify({ r, l0 }));
    if (f === '99/99/2026') await shot('date-error');
  }
  const ok = await tryApply('2026-12-01', '15-12-2026');
  atk118(6, `6.4 ${W}: a mix of ISO and day-first (2026-12-01 → 15-12-2026) is accepted and applied (button «${ok.label}»)`, !ok.open && /01\/12\/2026/.test(ok.label) && /15\/12\/2026/.test(ok.label), JSON.stringify(ok));
});

/* ====================== ITEM 7: delete customers in ≤ 2 presses, clean text, right focus ====================== */
await sec(7, 'delete flow', async () => {
  await goAccounts(true); await approveIf('هاني'); await goCust(); await sleep(800);
  const pick = async (which) => { const id = await ev(`const sc=document.querySelector('.nova-tbl-scroll'); const rows=[...sc.querySelectorAll('tbody tr')].filter(r=>r.querySelector('[data-cust-del]')); const r=arg==='last'?rows[rows.length-1]:rows[Math.min(3,rows.length-1)]; return r? r.querySelector('[data-cust-del]').getAttribute('data-cust-del'):null`, which); if (id) { await ev(`const b=document.querySelector('[data-cust-del="'+arg+'"]'); if(!b) return 0; b.closest('tr').scrollIntoView({block:arg2==='last'?'end':'center'}); return 1`.replace('arg2', JSON.stringify(which)), id); await sleep(500); } return id; };
  const inView = id => ev(RCm + `const b=document.querySelector('[data-cust-detail="${id}"]'); if(!b) return null; const sc=document.querySelector('.nova-tbl-scroll'); const q=sc.getBoundingClientRect(), th=sc.querySelector('th').getBoundingClientRect().bottom, r=R(b); return {r, inScroller:r[1]>=th&&r[1]+r[3]<=q.bottom&&r[0]>=q.left&&r[0]+r[2]<=q.right, inScreen:r[1]>=0&&r[1]+r[3]<=innerHeight, focused:document.activeElement===b, ring:getComputedStyle(b).outlineWidth, ringOn:b.hasAttribute('data-nx-refocus')}`);
  for (const [how, where] of [['mouse', 'mid'], ['mouse', 'end'], ['keyboard', 'mid']]) {
    if (where === 'end') { await scrollAll('end'); await sleep(900); } else { await scrollAll('top'); await sleep(500); }
    const id = await pick(where === 'end' ? 'last' : 'mid'); const ph = await ev(`const c=window.NOVA_DEMO.customers.find(x=>String(x.id)===arg); return c?c.phone:''`, id);
    let presses = 0;
    if (how === 'mouse') { await page.locator('[data-cust-del="' + id + '"]').click(); presses++; await sleep(500); }
    else { await page.locator('[data-cust-del="' + id + '"]').focus(); await page.keyboard.press('Enter'); presses++; await sleep(500); }
    const dlg = await ev(`const p=document.querySelector('#novaDelDup p'); return p?{tc:p.textContent, it:p.innerText}:null`);
    M('R126-item7 confirm text', JSON.stringify(dlg));
    atk118(7, `7.${how}.${where} ${W}: row «حذف» opens the confirmation in ONE press; text «${dlg && dlg.it.replace(/\s+/g, ' ')}» has clean spaces, one period, the number as 0…`, !!dlg && /^هتحذف\s/.test(dlg.tc) && /\(رقم\s\d/.test(dlg.tc) && !/\)\s+\./.test(dlg.tc) && !GLUE.test(dlg.tc.replace(/\([^)]*\)/g, m => m.replace(/رقم\s/, 'رقم ')).replace(/[A-Za-z0-9.\-]+/g, ' ')) && (!ph || /01\d{9}/.test(dlg.tc) || !/^1\d{9}$/.test(ph.replace(/\D/g, ''))), JSON.stringify(dlg));
    if (how === 'mouse') await page.locator('[data-dd-yes]').click(); else { await page.locator('[data-dd-yes]').focus(); await page.keyboard.press('Enter'); } presses++;
    await sleep(1700);
    const a = await actNow(); const tt = await toastNow();
    atk118(7, `7.${how}.${where} ${W}: ${presses} presses delete it; focus is on «تراجع» (${JSON.stringify(a)}); toast «${(tt || '').slice(0, 70)}» has clean spacing`, presses === 2 && !!a && a.undo && !GLUE.test((tt || '').split('Ctrl+Z')[0].replace(/[A-Za-z0-9.\-]+/g, ' ').replace(/\([^)]*\)/g, ' ')), JSON.stringify({ a, tt }));
    await page.keyboard.press('Enter'); await sleep(1100);
    const v = await inView(id); const a2 = await actNow();
    M('R126-item7 after undo', JSON.stringify({ v, a2 }));
    atk118(7, `7.${how}.${where} ${W}: after the undo the restored row's «تفاصيل» is inside the list box and the screen, focused, ring on (${JSON.stringify(v)})`, !!v && v.inScroller && v.inScreen && v.focused && (v.ringOn || parseFloat(v.ring) >= 3), JSON.stringify({ v, a2 }));
    await shot('del-undo-' + how + '-' + where); await clickClose();
  }
});

/* ====================== ITEM 8: counters, compact cancelled row, disabled button, supplier banner ====================== */
await sec(8, 'counters etc', async () => {
  await goAccounts(true); await approveIf('هاني');
  await ev(S_API + ` const ids=['x1','x2','x3','x4','x5','x6']; ids.forEach((id,i)=>S.addExpense({id:'r126-'+id,amount:10+i,category:'other',document:'عدّاد '+id,createdBy:'u',note:''})); S.approveExpense('r126-x2','مدير'); S.approveExpense('r126-x3','مدير'); S.payExpense('r126-x3'); S.approveExpense('r126-x4','مدير'); S.payExpense('r126-x4'); S.rejectExpense('r126-x5','مدير','سبب'); S.voidExpense('r126-x4','إلغاء من شاشة الحسابات'); window.novaExpenses.addFromDrawer(2,'سريع','other'); return 1`);
  await reloadTo('المصروفات'); await approveIf('هاني'); await sleep(500);
  const lab = () => ev(`return [...document.querySelectorAll('[data-nsa-filter]')].map(b=>({id:b.getAttribute('data-nsa-filter'), t:b.innerText.trim(), n:(b.innerText.match(/\\((\\d+)\\)/)||[])[1]}))`);
  const labs = await lab(); M('R126-item8 filters', JSON.stringify(labs));
  const bad = []; for (const f of labs) { await page.locator('[data-nsa-filter="' + f.id + '"]').click(); await sleep(350); const rows = await expRows(); if (f.n == null || +f.n !== rows.length) bad.push(f.id + ':' + f.t + ' vs ' + rows.length); }
  atk118(8, `8.1 ${W}: every filter wears its own count and it equals the rows it shows (${labs.map(x => x.t).join(' | ')}) — mismatches ${bad.length}`, labs.length === 6 && bad.length === 0, JSON.stringify(bad));
  await page.locator('[data-nsa-filter="all"]').click(); await sleep(300);
  const vr = await ev(`const r=document.querySelector('tr[data-nsa-voided]'); if(!r) return null; const w=r.querySelector('[data-nsa-voidwhy]'); const q=[...document.querySelectorAll('#novaPageView .nsa-table-wrap tbody tr')].map(x=>x.innerText); return {h:Math.round(r.getBoundingClientRect().height), why:w.innerText.trim(), whyH:Math.round(w.getBoundingClientRect().height), lat:/[A-Za-z]{3,}/.test(r.innerText.replace(/Ctrl\\+Z/g,'')), hasQuick:q.some(t=>/quick/i.test(t)), txt:r.innerText.replace(/\\s+/g,' ')}`);
  M('R126-item8 voided row', JSON.stringify(vr));
  atk118(8, `8.2 ${W}: the cancelled row is compact (${vr && vr.h}px = same as the others), ONE reason line (${vr && vr.whyH}px «${vr && vr.why}»), no English («quick» → Arabic: ${vr && !vr.hasQuick})`, !!vr && vr.h <= 66 && vr.whyH <= 24 && !vr.lat && !vr.hasQuick, JSON.stringify(vr));
  const rh = (await expRows()).map(r => r.h); atk118(8, `8.3 ${W}: all rows have one height (${[...new Set(rh)].join('/')}px)`, new Set(rh).size === 1, JSON.stringify(rh));
  /* disabled import button */
  await goCust(); await sleep(500); await page.locator('button:has-text("استيراد عملاء")').first().click(); await sleep(800);
  const dis = await ev(`const b=document.getElementById('novaCiOk'); const cs=getComputedStyle(b); const L=c=>{const m=c.match(/[\\d.]+/g).map(Number).slice(0,3).map(v=>{v/=255; return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)}); return .2126*m[0]+.7152*m[1]+.0722*m[2]}; let bg=cs.backgroundColor; const l1=L(cs.color), l2=L(bg); const ratio=(Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05); return {dis:b.disabled, color:cs.color, bg, ratio:Math.round(ratio*10)/10, op:cs.opacity, txt:b.innerText.trim()}`);
  atk118(8, `8.4 ${W}: the disabled «${dis.txt}» button is readable (contrast ${dis.ratio}:1 ≥ 4.5, opacity ${dis.op}) and visibly off (dashed)`, dis.dis && dis.ratio >= 4.5 && dis.op === '1', JSON.stringify(dis));
  await shot('disabled-btn'); await page.keyboard.press('Escape'); await sleep(400);
  /* supplier banner follows the search */
  await goAccounts(); await goSec('الموردين'); await sleep(600);
  const sb = () => ev(`const s=document.getElementById('novaSupplierAccountsSection'); return {cnt:s.querySelector('[data-nsa-count]').innerText.trim(), line:(s.querySelector('[data-nsa-testdetail]')||{}).innerText||null}`);
  const s0 = await sb();
  if (s0.line) {
    const first = await ev(`return document.querySelector('#novaSupplierAccountsSection tr[data-sup-row]').getAttribute('data-sup-name')`);
    await page.locator('#nsaSupSearch').click(); await page.keyboard.type(first.slice(0, 4), { delay: 40 }); await sleep(500); const s1 = await sb(); const n1 = +(s1.cnt.match(/^\d+/) || [])[0];
    atk118(8, `8.5 ${W}: searching «${first.slice(0, 4)}»: the warning line follows live («${s1.line}» vs counter «${s1.cnt}»); cleared it returns to «${s0.line}»`, +(s1.line.match(/^\d+/) || [])[0] === n1, JSON.stringify({ s0, s1 }));
    await page.locator('[data-nsa-supclr]').click(); await sleep(400); const s2 = await sb();
    atk118(8, `8.6 ${W}: after clearing the search the line is «${s2.line}»`, s2.line === s0.line, JSON.stringify({ s0, s2 }));
  } else atk118(8, `8.5 ${W}: (no test line with this data)`, true);
});

/* ====================== summary ====================== */
for (let i = 1; i <= 8; i++) { if (!A118[i - 1].length && run(i)) console.log('FAIL [item ' + i + '] no assertion ran'); }
const fails = A118.flat().filter(x => !x).length + errors.filter(e => !/ResizeObserver|Failed to load resource|net::/.test(e)).length;
console.log(fails ? 'FAIL ' + fails : 'ALL PASS ' + A118.flat().length);
console.log('console errors', JSON.stringify(errors.slice(0, 5)));
await browser.close();
process.exit(fails ? 1 : 0);
