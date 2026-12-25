// OWNER-R128 (built on the R127 harness): real mouse + real keyboard at FB_W x FB_H (1366 and 1920). Five items; every assert prints what it measured. NOT measured: real accounts, touch hardware, printing, server sync, English / dark themes, widths other than 1366 and 1920, a genuine redeploy under an open tab.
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
const shotN = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r128-${n}-${W}.png` }); };
const sleep = ms => page.waitForTimeout(ms);
const ev = (body, arg) => page.evaluate(new Function('arg', body), arg);
/* ===== R118 accounts cashier — real mouse + keyboard at FB_W×FB_H ===== */
const A118 = Array.from({ length: 11 }, () => []); const atk118 = (i, n, c, d = '') => { A118[i - 1].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[item ${i}] ` + n + (c || !d ? '' : '  ' + String(d).slice(0, 700))); };
const sec = async (i, name, fn) => { if (!run(i)) return; try { await fn(); } catch (e) { let ctx = ''; try { ctx = await ev('return document.body.dataset.activePage+"/"+(document.body.dataset.novaView||"")+" dlg="+[...document.querySelectorAll("dialog[open],[role=dialog]")].map(d=>d.id||d.className).join(",")'); if (SHOTS) await page.screenshot({ path: `${SHOTS}/r128-crash-${i}-${W}.png` }); } catch (e2) {} atk118(i, name + ' — section crashed: ' + String(e && e.message || e).slice(0, 300) + ' @' + ctx, false); } };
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
const shot = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r128-${n}-${W}.png` }); };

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
await sec(1, 'ghost header', async () => {
  await goAccounts(true); await approveIf('هاني'); await dupSeed(); await reloadTo(null); await approveIf('هاني'); await goCust(); await sleep(1500);
  const bn = await ev(RCm + `return R(document.getElementById('novaDupBanner'))`);
  atk118(1, `1.0 ${W}: the duplicate-number banner is above the list (${JSON.stringify(bn)}) — the scene of the report`, !!bn, '');
  await page.mouse.move(Math.round(W / 2), Math.round(H / 2));
  const rest = async (name) => { await sleep(900); const s = await ghostScan(); M('R128-item1 ' + name, JSON.stringify(s)); atk118(1, `1.${name} ${W}: header band clean (${s && s.bad} stray pixels of ${s && s.total} in the 6px at the list top; header top ${s && s.thTop})`, !!s && s.bad === 0, JSON.stringify(s)); };
  await rest('top');
  for (const [label, fn] of [['wheel-mid', async () => wheelTo(120, 8)], ['wheel-end', async () => wheelTo(240, 40)], ['wheel-up', async () => wheelTo(-120, 6)], ['End key', async () => { await page.locator('.nova-tbl-scroll tbody tr').nth(2).hover(); await page.keyboard.press('End'); }], ['Home key', async () => { await page.keyboard.press('Home'); }]]) { await fn(); await rest(label); }
  /* in motion: sample while a fast wheel runs */
  const mid = []; const run = wheelTo(160, 22); const t0 = Date.now(); while (Date.now() - t0 < 1500) { const s = await ghostScan(); if (s) mid.push(s.bad); } await run; await sleep(700);
  M('R128-item1 in-motion samples', JSON.stringify({ n: mid.length, maxBad: Math.max(...mid) }));
  atk118(1, `1.motion ${W}: ${mid.length} screenshots taken while a fast wheel scrolled the list — stray pixels at most ${Math.max(...mid)}`, mid.length >= 4 && Math.max(...mid) === 0, JSON.stringify(mid));
  /* after adding a customer (the list drops to the end) */
  await ev(`const sc=document.querySelector('.nova-tbl-scroll'); sc.scrollTop=0; return 1`); await sleep(500);
  await page.locator('#novaCustAdd').click(); await sleep(500); await page.locator('#novaCaName').fill('عميل-شبح'); await page.locator('#novaCaPhone').fill('01234500099'); await page.locator('#novaCaOk').click();
  const post = []; for (let i = 0; i < 14; i++) { await sleep(150); const s = await ghostScan(); if (s) post.push(s.bad); } await sleep(900); const fin = await ghostScan();
  M('R128-item1 after add', JSON.stringify({ samples: post.length, maxBad: Math.max(...post), final: fin }));
  atk118(1, `1.add ${W}: after saving a new customer (list drops to his row) ${post.length} samples + final scan: stray pixels at most ${Math.max(...post, fin ? fin.bad : 0)}`, Math.max(...post, fin ? fin.bad : 0) === 0, JSON.stringify({ post, fin }));
  await shot('ghost-after-add');
  /* the invoices list (same kind of table) */
  const go = await ev(`const b=[...document.querySelectorAll('.nx-rep-link,[data-page="invoices"]')].find(x=>/الفواتير/.test(x.textContent)); return !!b`);
  if (go) { await page.locator('[data-page="invoices"]').first().click().catch(() => {}); await sleep(1200); await approveIf('هاني'); await sleep(900); const ap = await ev(`return document.body.dataset.activePage`); M('R128-item1 invoices page', ap); if (ap === 'invoices') { const sh = await ev(`const t=document.querySelector('#novaPageView table'); const sc=t&&t.closest('div'); return {tbl:!!t, sc:sc&&sc.className, sticky:t?getComputedStyle(t.querySelector('th')).position:null, scr:[...document.querySelectorAll('#novaPageView *')].filter(e=>/(auto|scroll)/.test(getComputedStyle(e).overflowY)&&e.scrollHeight>e.clientHeight+5).map(e=>e.className||e.id).slice(0,4)}`); M('R128-item1 invoices structure', JSON.stringify(sh)); await wheelTo(240, 30); await sleep(900); const si = await ghostScan(); M('R128-item1 invoices', JSON.stringify(si)); /* informational only: the invoices page's first .nova-tbl-scroll is a different, lower table (not the header the report is about) — measured, not asserted */ } }
});

/* ====================== ITEM 2: the «older build» bar ====================== */
await sec(2, 'stale bar', async () => {
  await goAccounts(true); await approveIf('هاني'); await reloadTo('المصروفات'); await approveIf('هاني'); await sleep(400);
  /* 2.a it does NOT appear on the newest build: real service worker, first load and second load, with the cache holding an older index (the root cause: the page asked the cached index) */
  const c2 = await browser.newContext({ viewport: { width: W, height: H }, locale: 'ar-EG', serviceWorkers: 'allow' }); const p2 = await c2.newPage();
  await p2.addInitScript(() => { try { localStorage.setItem('nova-rx-language', 'ar'); } catch (e) {} });
  await p2.goto(BASE + 'index.html#sale'); await p2.waitForTimeout(14000);
  const f1 = await p2.evaluate(async () => ({ bar: !!document.getElementById('novaUpdBar'), newer: await window.__nxNewer(), stamp: document.documentElement.getAttribute('data-nx-build'), sw: !!navigator.serviceWorker.controller }));
  await p2.reload(); await p2.waitForTimeout(14000);
  const f2 = await p2.evaluate(async () => ({ bar: !!document.getElementById('novaUpdBar'), newer: await window.__nxNewer(), sw: !!navigator.serviceWorker.controller }));
  /* the scene that made the false alarm: the worker's cache still holds an older index while the page itself is the newest */
  const poisoned = await p2.evaluate(async () => { const ks = (await caches.keys()).filter(k => k.indexOf('nova-rx-shell-') === 0); if (!ks.length) return 'nocache'; const c = await caches.open(ks[0]); const r = await c.match('/index.html') || await c.match('/'); if (!r) return 'noindex'; const t = (await r.text()).replace(/app-605-ux-round\.[0-9a-f]+\.js/, 'app-605-ux-round.0ldbuild00.js'); await c.put('/index.html', new Response(t, { headers: { 'content-type': 'text/html' } })); return 'ok'; });
  await p2.evaluate(() => { window.__nxStaleCheck && window.__nxStaleCheck(); }); await p2.waitForTimeout(12500);
  const f3 = await p2.evaluate(() => ({ bar: !!document.getElementById('novaUpdBar') }));
  M('R128-item2 newest build', JSON.stringify({ f1, f2, poisoned, f3 }));
  atk118(2, `2.a ${W}: on the newest build (stamp ${f1.stamp}) no bar after the first load (${!f1.bar}) nor the second, worker-controlled load (${!f2.bar}); the network says «no newer» (${JSON.stringify(f1.newer)} / ${JSON.stringify(f2.newer)})`, !f1.bar && !f2.bar && f1.newer === '' && f2.newer === '', JSON.stringify({ f1, f2 }));
  atk118(2, `2.b ${W}: even with an OLDER index sitting in the worker's cache (${poisoned}) the bar does not appear on the newest page (${!f3.bar})`, poisoned === 'ok' && !f3.bar, JSON.stringify({ poisoned, f3 }));
  await c2.close();
  /* 2.c a real older build: the network names a different entry script (what a deploy under an open tab looks like) */
  await ctx.route('**/index.html*', async r => { const resp = await r.fetch(); const body = await resp.text(); await r.fulfill({ response: resp, body: body.replace(/app-605-ux-round\.[0-9a-f]+\.js/, 'app-605-ux-round.deadbeef00.js') }); });
  const before = await ev(RCm + `const g=s=>{const e=document.querySelector(s); return e?R(e):null}; return {nav:g('.nova-nav'), side:g('.nx-rail,.nova-page-rail'), wrap:g('.nsa-table-wrap'), h:document.documentElement.scrollHeight}`);
  await ev(`sessionStorage.removeItem('nx-upd-off'); window.__nxStaleCheck && window.__nxStaleCheck(); return 1`); await sleep(1500);
  const early = await ev(`return !!document.getElementById('novaUpdBar')`); await sleep(8500);
  const info = () => ev(RCm + `const b=document.getElementById('novaUpdBar'); if(!b) return null; const br=R(b); const ov=(a,c)=>!(a[0]+a[2]<=c[0]||c[0]+c[2]<=a[0]||a[1]+a[3]<=c[1]||c[1]+c[3]<=a[1]); const hits=[]; let n=0; document.querySelectorAll('button,a,input,select,textarea,tr,th,td,h1,h2,h3,[role=tab],.nsa-filters,.nova-nav *').forEach(e=>{ if(b.contains(e)||!e.getClientRects().length) return; if(getComputedStyle(e).visibility==='hidden') return; const r=R(e); n++; if(r&&ov(br,r)) hits.push((e.id||e.className||e.tagName).toString().slice(0,24)+':'+(e.innerText||e.placeholder||'').trim().slice(0,12)) }); const sp=b.querySelector('span'), ub=b.querySelector('button:not([data-nx-updx])'), xb=b.querySelector('[data-nx-updx]'); const lh=parseFloat(getComputedStyle(sp).lineHeight)||parseFloat(getComputedStyle(sp).fontSize)*1.2; return {bar:br, hits, checked:n, txt:b.innerText.replace(/\\s+/g,' ').trim(), lines:Math.round(R(sp)[3]/lh), spanClip:sp.scrollWidth>sp.clientWidth+1, upd:R(ub), x:R(xb), updTxt:ub.innerText.trim(), role:b.getAttribute('role'), clip:b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1, pos:getComputedStyle(b).position, h:document.documentElement.scrollHeight}`);
  const i0 = await info(); M('R128-item2 stale bar (live=' + /workers\.dev/.test(BASE) + ')', JSON.stringify(i0)); await shot('stale-bar');
  atk118(2, `2.c ${W}: with a really different entry script the bar appears only after the second confirmation (not at 1.5 s: ${!early}; at 10 s: ${!!i0}) as ONE line «${i0 && i0.txt}» (${i0 && i0.lines} line)`, !early && !!i0 && i0.lines <= 1 && !i0.clip && !i0.spanClip, JSON.stringify(i0));
  atk118(2, `2.d ${W}: close «×» ${i0 && JSON.stringify(i0.x)} and update «${i0 && i0.updTxt}» ${i0 && JSON.stringify(i0.upd)} targets are both ≥44×44 px; the bar is ${i0 && i0.bar[3]}px tall and fixed (${i0 && i0.pos})`, !!i0 && i0.x[2] >= 44 && i0.x[3] >= 44 && i0.upd[2] >= 44 && i0.upd[3] >= 44 && i0.pos === 'fixed' && i0.bar[3] >= 44, JSON.stringify(i0));
  const after = await ev(RCm + `const g=s=>{const e=document.querySelector(s); return e?R(e):null}; return {nav:g('.nova-nav'), side:g('.nx-rail,.nova-page-rail'), wrap:g('.nsa-table-wrap'), h:document.documentElement.scrollHeight}`); const pk = o => ({ nav: o.nav, side: o.side, wrap: o.wrap }); const dm = diffN(pk(before), pk(after));
  atk118(2, `2.e ${W}: showing the bar moves no layout (nav / rail / table / page height moved: ${JSON.stringify(dm)}, ${before.h} → ${after.h})`, dm.length === 0 && before.h === after.h, JSON.stringify({ before, after }));
  for (const where of ['top', 'mid', 'end']) {
    await ev(`const w=document.querySelector('.nsa-table-wrap'); if(w) w.scrollTop = arg==='top'?0:arg==='mid'?Math.round((w.scrollHeight-w.clientHeight)/2):w.scrollHeight; return 1`, where); await sleep(700);
    const i = await info(); M('R128-item2 expenses ' + where, JSON.stringify({ checked: i && i.checked, hits: i && i.hits }));
    atk118(2, `2.f ${W}: expenses at ${where}: ${i && i.checked} elements measured, the bar covers none (hits ${JSON.stringify(i && i.hits)})`, !!i && i.hits.length === 0, JSON.stringify(i));
  }
  await goCust(); await sleep(700);
  for (const where of ['top', 'mid', 'end']) {
    await ev(`const w=document.querySelector('.nova-tbl-scroll'); if(w) w.scrollTop = arg==='top'?0:arg==='mid'?Math.round((w.scrollHeight-w.clientHeight)/2):w.scrollHeight; return 1`, where); await sleep(700);
    const i = await info(); const ph = await ev(RCm + `const f=document.getElementById('novaFilter'); const r=R(f); const e=document.elementFromPoint(r[0]+r[2]/2, r[1]+r[3]/2); return e===f`);
    M('R128-item2 customers ' + where, JSON.stringify({ checked: i && i.checked, hits: i && i.hits, searchHit: ph }));
    atk118(2, `2.g ${W}: customers at ${where}: ${i && i.checked} elements measured, the bar covers none (hits ${JSON.stringify(i && i.hits)}), search box reachable (${ph})`, !!i && i.hits.length === 0 && ph, JSON.stringify(i));
  }
  await page.mouse.click(i0.x[0] + i0.x[2] / 2, i0.x[1] + i0.x[3] / 2); await sleep(500); const gone = await ev(`return !document.getElementById('novaUpdBar')`);
  await ev(`window.__nxStaleCheck && window.__nxStaleCheck(); return 1`); await sleep(1500); const again = await ev(`return !!document.getElementById('novaUpdBar')`);
  await goAccounts(); await sleep(900); const again2 = await ev(`return !!document.getElementById('novaUpdBar')`);
  atk118(2, `2.h ${W}: a press in the middle of «×» closes it (${gone}); a new check and a page change in the same session do not bring it back (${!again}, ${!again2})`, gone && !again && !again2, '');
  await ev(`sessionStorage.removeItem('nx-upd-off'); return 1`); await ctx.unroute('**/index.html*');
});

/* ====================== ITEM 3: the shared-number banner keeps the cashier's state while searching ====================== */
await sec(3, 'banner state', async () => {
  await goAccounts(true); await approveIf('هاني'); await dupSeed(); await reloadTo(null); await approveIf('هاني'); await goCust(); await sleep(1200);
  const st = () => ev(`const b=document.querySelector('#novaDupBanner .nova-dup-in'); return {has:!!b, open:!!b&&b.classList.contains('open'), aria:b&&b.getAttribute('aria-expanded'), q:(document.getElementById('novaFilter')||{}).value}`);
  for (const startOpen of [true, false]) {
    await reloadTo(null); await approveIf('هاني'); await goCust(); await sleep(900);
    let cur = await st(); if (cur.open !== startOpen) { await page.locator('#novaDupBanner .nova-dup-in').click(); await sleep(450); }
    cur = await st(); const p0 = await posN();
    await page.locator('#novaFilter').click(); await sleep(300); const c1 = await st();
    const seen = []; const moved = [];
    for (const ch of 'عميل') { await page.keyboard.type(ch, { delay: 30 }); await sleep(260); const s = await st(); seen.push(s.has ? s.open : 'nobanner'); const d = diffV(p0, await posN()); if (d.length) moved.push(d.join(',')); }
    await sleep(500); const c2 = await st();
    await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await sleep(700); const c3 = await st(); const d3 = diffV(p0, await posN());
    M('R128-item3 ' + (startOpen ? 'open' : 'closed'), JSON.stringify({ cur, c1, seen, c2, c3, moved, d3 }));
    atk118(3, `3.${startOpen ? 'open' : 'closed'} ${W}: banner left ${startOpen ? 'OPEN' : 'CLOSED'}: clicking the search keeps it (${c1.open}); typing 4 letters keeps it after every key (${JSON.stringify(seen)}); clearing the search keeps it (${c3.open}); aria-expanded ${c3.aria}`, c1.open === startOpen && seen.every(x => x === startOpen || x === 'nobanner') && c3.has && c3.open === startOpen && c3.aria === String(startOpen), JSON.stringify({ c1, seen, c2, c3 }));
    atk118(3, `3.${startOpen ? 'open' : 'closed'}.motion ${W}: table / header / search / buttons / chips moved at most 2px through the whole search and clear (moved: ${JSON.stringify(moved)}, after clear: ${JSON.stringify(d3)})`, moved.length === 0 && d3.length === 0, JSON.stringify({ moved, d3, p0 }));
  }
  /* a press inside the list it covers still folds it (so rows under it stay reachable) */
  await typeCust(''); await sleep(400); let s0 = await st(); if (!s0.open) { await page.locator('#novaDupBanner .nova-dup-in').click(); await sleep(450); }
  const row = await ev(RCm + `const r=document.querySelectorAll('.nova-tbl-scroll tbody tr')[4]; return R(r)`); await page.mouse.click(row[0] + 6, row[1] + row[3] / 2); await sleep(400); const s1 = await st();
  atk118(3, `3.fold ${W}: a press on a list row folds the open banner (${!s1.open}), Esc and a press on the banner remain the other ways`, !s1.open, JSON.stringify(s1));
});

/* ====================== ITEM 4: a restored customer stays marked until the cashier moves ====================== */
await sec(4, 'undo mark', async () => {
  await reloadTo(null); await approveIf('هاني'); await goCust(); await sleep(900);
  const rowState = id => ev(RCm + `const r=document.querySelector('tr[data-cust-row="${id}"]'); if(!r) return null; const b=r.querySelector('[data-cust-del]'); const cs=getComputedStyle(b); const bg=getComputedStyle(r.querySelector('td')).backgroundColor; return {marked:r.classList.contains('nx-newrow'), bg, focused:document.activeElement===b, ring:cs.outlineWidth+' '+cs.outlineStyle, ringAttr:b.hasAttribute('data-nx-refocus'), txt:b.innerText.trim()}`);
  for (const [how, where] of [['mouse', 'mid'], ['keyboard', 'end'], ['mouse', 'end']]) {
    const id = await ev(`const sc=document.querySelector('.nova-tbl-scroll'); const rows=[...sc.querySelectorAll('tbody tr')].filter(r=>r.querySelector('[data-cust-del]')); const r=arg==='end'?rows[rows.length-2]:rows[Math.min(5,rows.length-1)]; r.scrollIntoView({block:arg==='end'?'end':'center'}); return r.querySelector('[data-cust-del]').getAttribute('data-cust-del')`, where); await sleep(500);
    const delSel = `[data-cust-del="${id}"]`;
    if (how === 'mouse') { await page.locator(delSel).click(); await sleep(500); await page.locator('[data-dd-yes]').click(); } else { await page.locator(delSel).focus(); await page.keyboard.press('Enter'); await sleep(500); await page.locator('[data-dd-yes]').focus(); await page.keyboard.press('Enter'); }
    await sleep(1700);
    if (how === 'mouse') { const u = await undoBtn(); await pressUndo(u); } else await page.keyboard.press('Control+z');
    await sleep(1400); const a = await rowState(id); await shot('undo-mark-' + how + '-' + where);
    await sleep(5000); const b = await rowState(id);
    M('R128-item4 ' + how + ' ' + where, JSON.stringify({ a, b }));
    atk118(4, `4.${how}.${where} ${W}: right after the undo the restored row is marked (${a && a.marked}, ${a && a.bg}) and the ring is still on its own «${a && a.txt}» (${a && a.focused}, ${a && a.ring}, mark ${a && a.ringAttr})`, !!a && a.marked && a.bg === 'rgb(217, 238, 251)' && a.focused && a.txt === 'حذف' && (a.ringAttr || parseFloat(a.ring) >= 3), JSON.stringify(a));
    atk118(4, `4.${how}.${where}.wait ${W}: 6.5 s later with no action it is still marked (${b && b.marked}) and focused (${b && b.focused})`, !!b && b.marked && b.focused, JSON.stringify(b));
    /* any press / key / scroll lets go of the mark */
    if (how === 'mouse') { const h1 = await ev(RCm + `return R(document.querySelector('#novaPageView h1, #novaPageView .nova-page-header'))`); await page.mouse.click(h1[0] + h1[2] / 2, h1[1] + h1[3] / 2); } else await page.keyboard.press('Tab');
    await sleep(500); const c = await rowState(id);
    atk118(4, `4.${how}.${where}.release ${W}: after the cashier ${how === 'mouse' ? 'presses elsewhere' : 'presses a key'} the mark is gone (${c && !c.marked})`, !!c && !c.marked, JSON.stringify(c));
    await clickClose();
  }
  /* the wheel lets go as well */
  { const id = await ev(`const sc=document.querySelector('.nova-tbl-scroll'); const rows=[...sc.querySelectorAll('tbody tr')].filter(r=>r.querySelector('[data-cust-del]')); const r=rows[3]; r.scrollIntoView({block:'center'}); return r.querySelector('[data-cust-del]').getAttribute('data-cust-del')`); await sleep(500);
    await page.locator(`[data-cust-del="${id}"]`).click(); await sleep(500); await page.locator('[data-dd-yes]').click(); await sleep(1700); await pressUndo(await undoBtn()); await sleep(1300);
    const a = await rowState(id); await page.mouse.move(Math.round(W / 2), Math.round(H / 2)); await page.mouse.wheel(0, 120); await sleep(600); const c = await rowState(id);
    atk118(4, `4.wheel ${W}: marked after the undo (${a && a.marked}); a wheel turn lets go (${c && !c.marked})`, !!a && a.marked && !!c && !c.marked, JSON.stringify({ a, c })); }
});

/* ====================== ITEM 5: one owner approval covers the whole accounts session (invoices included) ====================== */
await sec(5, 'one approval', async () => {
  await ev(`sessionStorage.clear(); return 1`); await page.reload(); await page.waitForFunction(() => window.novaPay && window.novaSales && window.NovaCredit, null, { timeout: 30000 }); await sleep(2600);
  asks = 0; const dlg = () => ev('return !!document.getElementById("novaSaleApproval")');
  await page.locator('[data-page="reports"]').first().click(); await page.waitForSelector('#novaSaleApproval', { timeout: 4000 }).catch(() => {}); const askedAcc = await dlg();
  if (askedAcc) await approve('هاني'); await sleep(600);
  const page1 = await pg(); const inv = [];
  const invOpen = async () => { if (await ev(`return document.body.dataset.activePage==='sale'`)) { await page.locator('#btnSaleMore').click(); await sleep(600); await page.locator('#nxInvBtn').click({ timeout: 4000 }); return '#btnSaleMore > #nxInvBtn'; } await page.locator('.nx-item', { hasText: 'الفواتير والمرتجعات' }).first().click(); return 'rail'; };
  const toInv = async how => { if (how === 'rail') await page.locator('.nx-item', { hasText: 'الفواتير والمرتجعات' }).first().click(); else await invOpen(); await sleep(1300); return { asked: await dlg(), page: await ev('return document.body.dataset.activePage'), locked: await locked(), tbl: await ev(`const v=document.getElementById('novaPageView'); return !!v&&v.innerText.trim().length>20&&!v.querySelector('.nx-locked,[data-nx-locked]')`) }; };
  const a1 = await toInv('rail'); await goAccounts(); await sleep(500);
  const a2 = await toInv('rail').catch(() => null);
  M('R128-item5', JSON.stringify({ askedAcc, page1, a1, a2, asks }));
  atk118(5, `5.1 ${W}: entering Accounts asks once (${askedAcc}); then opening the invoices list asks NOT again (asked ${a1.asked}, now on «${a1.page}», locked ${a1.locked}, page content shown ${a1.tbl})`, askedAcc && !a1.asked && a1.page === 'invoices' && !a1.locked && a1.tbl, JSON.stringify(a1));
  if (a2) atk118(5, `5.2 ${W}: back in Accounts and out to the invoices list again (via the rail link): still no second question (asked ${a2.asked}, page «${a2.page}»)`, !a2.asked, JSON.stringify(a2));
  await goAccounts(); await sleep(500); await goSec('المصروفات'); await sleep(400); await goSec('الموردين'); await sleep(400);
  const toCust = await ev(`return true`); await goCust(); await sleep(500);
  atk118(5, `5.3 ${W}: expenses, suppliers and customers sections inside the same session: dialogs shown in the whole session = ${asks} (one)`, asks === 1, String(asks));
  /* the door is not weaker: «قفل» ends it for invoices too */
  await ev(`const b=document.querySelector('[data-nx-sclock]'); if(b) b.click(); return 1`); await sleep(900);
  const lockClosed = await locked();
  await invOpen().catch(() => {}); await page.waitForSelector('#novaSaleApproval', { timeout: 3500 }).catch(() => {}); const askAfterLock = await dlg();
  atk118(5, `5.4 ${W}: after «قفل» the invoices list asks again (${askAfterLock})`, askAfterLock, '');
  if (askAfterLock) { await page.keyboard.press('Escape'); await sleep(500); }
  /* a new accounts session (its approval gone, the shift still open): both doors ask again; an invoices-only approval never opens Accounts */
    await ev(`sessionStorage.removeItem('nx-scope-acc'); sessionStorage.removeItem('nx-scope-ap'); return 1`); await page.goto(BASE + 'index.html#sale'); await page.reload(); await page.waitForFunction(() => window.novaPay && window.novaSales && window.NovaCredit, null, { timeout: 30000 }); await sleep(2600);
  /* the invoices door on its own (asked through the same function the door button calls): its approval is for invoices only */
  await ev(`window.__t5 = window.__nxK.askOwner(['قائمة الفواتير', 'Invoices list'], 1, 'invoices', true).then(function (ok) { window.__ok5 = ok; return ok; }); return 1`); await page.waitForSelector('#novaSaleApproval', { timeout: 4000 }).catch(() => {}); const invFresh = await dlg(); if (invFresh) await approve('هاني'); await sleep(700);
  const sc5 = await ev(`const K=window.__nxK; return {inv:K.scOk('invoices'), rep:K.scOk('reports'), cust:K.scOk('customers'), ok:window.__ok5}`);
  await page.locator('[data-page="reports"]').first().click(); await page.waitForSelector('#novaSaleApproval', { timeout: 4000 }).catch(() => {}); const accAfterInv = await dlg();
  atk118(5, `5.5 ${W}: a new session asks for the invoices list on its own (${invFresh}) and approves only invoices (${JSON.stringify(sc5)}); that invoices-only approval does NOT open Accounts (the Accounts door asks: ${accAfterInv})`, invFresh && sc5.inv && !sc5.rep && !sc5.cust && accAfterInv, JSON.stringify({ invFresh, sc5, accAfterInv }));
  if (accAfterInv) { await approve('هاني'); await sleep(500); }
});

/* ====================== summary ====================== */
for (let i = 1; i <= 5; i++) { if (!A118[i - 1].length && run(i)) console.log('FAIL [item ' + i + '] no assertion ran'); }
const fails = A118.flat().filter(x => !x).length + errors.filter(e => !/ResizeObserver|Failed to load resource|net::/.test(e)).length;
console.log(fails ? 'FAIL ' + fails : 'ALL PASS ' + A118.flat().length);
console.log('console errors', JSON.stringify(errors.slice(0, 5)));
await browser.close();
process.exit(fails ? 1 : 0);
