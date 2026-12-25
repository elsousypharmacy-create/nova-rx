// OWNER-R133 (Nova owner 3 of 4, Accounts): 7 items, real mouse + keyboard at FB_W x FB_H (1366 and 1920). NOT measured: real accounts, touch hardware, printing, server sync, English / dark themes, other widths.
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
await seedAll(); await seedR129();

/* ====================== R133 sections ====================== */
const sessNow = () => ev(`const s=window.__nxK.sess(); return {open:!!s.open,left:s.left,scope:s.scope,ap:s.ap}`);
const logRows = async () => { await page.locator('#nxActLogBtn').first().click(); await sleep(600); const r = await ev(`return [...document.querySelectorAll('#nxActLog tbody tr')].map(r=>r.innerText.replace(/\\s+/g,' ').trim())`); await page.keyboard.press('Escape'); await sleep(300); return r; };
const setToggle = async v => { await ev(v ? `localStorage.setItem('novaShowTestV1','1'); window.dispatchEvent(new StorageEvent('storage',{key:'novaShowTestV1'})); return 1` : `localStorage.removeItem('novaShowTestV1'); window.dispatchEvent(new StorageEvent('storage',{key:'novaShowTestV1'})); return 1`); await sleep(600); }; /* the shell clears the switch on every load, so it is set in the page, never across a reload */
const supBal = () => ev(`const r=document.querySelector('tr[data-sup-row]'); const t=document.querySelector('[data-nsa-tot]'); return {name:r&&r.getAttribute('data-sup-name'), bal:r&&r.getAttribute('data-sup-bal'), tot:t&&t.innerText.replace(/\\s+/g,' ').trim(), rows:[...document.querySelectorAll('tr[data-sup-row]')].map(x=>x.getAttribute('data-sup-name')+':'+x.getAttribute('data-sup-bal')+(x.hasAttribute('data-sup-test')?':T':'')), chips:document.querySelectorAll('[data-nsa-tchip]').length}`);
const custTot = () => ev(`const f=document.querySelector('[data-nx-follow] b'); const t=document.getElementById('novaDebtTotal'), c=document.getElementById('novaDebtorCount'); return {tot:t&&t.innerText.replace(/\\s+/g,' ').trim(), n:c&&c.innerText.trim(), follow:f&&f.innerText.trim(), testRows:document.querySelectorAll('tr[data-test]').length, chips:document.querySelectorAll('tr[data-test] .nx-tchip').length, chipTxt:(document.querySelector('tr[data-test] .nx-tchip')||{}).innerText||''}`);

/* ---- 1: the accounts session does not survive a reload ---- */
await sec(1, 'session and reload', async () => {
  await goAccounts(true); await sleep(600);
  const a0 = asks; const s0 = await sessNow();
  okk(1, `1.a ${W}: after one approval the session is open (${Math.round(s0.left/1000)}s left, approver ${JSON.stringify(s0.ap)})`, s0.open && s0.left > 0 && !!s0.scope, JSON.stringify(s0));
  await goSec('الموردين'); await goAccounts(); await goSec('الفلوس'); await goInv(); await goAccounts(); await goCust();
  const s1 = await sessNow();
  okk(1, `1.b ${W}: moving between the accounts sections without a reload asks NOTHING again (asks ${a0} → ${asks}); session still open`, asks === a0 && s1.open, JSON.stringify(s1));
  const stored = await ev(`return sessionStorage.getItem('nx-scope-acc')`);
  okk(1, `1.c ${W}: the accounts session is not stored in the tab (a reload cannot restore it)`, stored === null, String(stored));
  const chip = await txt('#nxScopeChip'); M('chip', chip);
  await shotN('r133-1-open');
  await page.reload(); await page.waitForFunction(() => window.novaPay && window.novaSales && window.NovaCredit, null, { timeout: 30000 }); await sleep(2600);
  const s2 = await sessNow();
  okk(1, `1.d ${W}: after a reload the accounts session is LOCKED (open=${s2.open})`, !s2.open, JSON.stringify(s2));
  const a1 = asks; await page.locator('[data-page="reports"]').first().click(); await sleep(1100);
  const gate = await ev(`const g=document.getElementById('novaSaleApproval'); const pv=document.getElementById('novaPageView'); const vis=[...document.querySelectorAll('#novaPageView *')].filter(e=>e.getClientRects().length&&/\\d/.test(e.children.length?'':e.textContent||'')&&e.closest('#novaPageView')&&!g.contains(e)).map(e=>e.textContent.trim().slice(0,30)).slice(0,6); return {gate:!!g, top:g?getComputedStyle(g).zIndex:null, bg:g?getComputedStyle(g).backgroundColor:null, leak:vis, n:document.querySelectorAll('#novaDebtTotal,[data-nsa-tot]').length}`);
  okk(1, `1.e ${W}: the opaque approval gate comes back (asks ${a1} → ${asks}), no account number readable behind it`, gate.gate && asks === a1 + 1 && gate.leak.length === 0 && /rgb\(\d+, \d+, \d+\)$/.test(gate.bg), JSON.stringify(gate));
  await shotN('r133-1-gate');
  await approve('هاني'); await sleep(900);
  const s3 = await sessNow(); const left = s3.left;
  okk(1, `1.f ${W}: approving again opens a new 10-minute session (${Math.round(left/1000)}s)`, s3.open && left > 550000, JSON.stringify(s3));
  const lk = page.locator('#nxScopeChip button, #nxScopeChip [data-nx-lock], #nxScopeChip a').first();
  const lkTxt = await lk.innerText().catch(() => '');
  await lk.click().catch(() => {}); await sleep(900);
  const s4 = await sessNow(); okk(1, `1.g ${W}: the «قفل» on the chip (${lkTxt}) locks the session`, !s4.open, JSON.stringify(s4));
  await shotN('r133-1-locked'); await approveIf('هاني'); await sleep(600);
});

/* ---- 2: money actions show the session approver and are logged under that name ---- */
await sec(2, 'money actions', async () => {
  await goAccounts(); await goSec('الموردين'); await approveIf('هاني'); await sleep(800);
  const sid = await ev(`const b=document.querySelector('[data-nsa-act="pay"][data-sid]:not([disabled])'); return b? b.getAttribute('data-sid'):null`);
  const balS = () => ev(`const S=window.NovaSupplierAccounts.createSupplierAccounts(localStorage,'nova.supplierAccounts',{categories:['rent','electricity','salaries','cleaning','transport','maintenance','other']}); return S.balance(arg)`, sid);
  const b0 = await balS();
  await page.locator(`[data-nsa-act="pay"][data-sid="${sid}"]`).click(); await sleep(700);
  const ap = await txt('.nsa-dialog .nsa-sess-ap'); await shotN('r133-2-supplier-pay');
  okk(2, `2.a ${W}: the supplier-payment window shows the approver (${ap})`, /هاني/.test(ap || '') && /غير متحقق/.test(ap || ''), String(ap));
  await page.fill('#nsaPayAmt', '1'); await page.locator('.nsa-dialog button[type=submit]').click(); await sleep(1200);
  const b1 = await balS();
  okk(2, `2.b ${W}: a small TEST payment of 1.00 was recorded (${b0} → ${b1})`, Math.abs((b0 - b1) - 1) < 0.001, `${b0} ${b1}`);
  let rows = await logRows(); const spay = rows.find(r => /سداد|spay|payment/i.test(r) && /1\.00|1 ج/.test(r) && /هاني/.test(r));
  M('log spay', spay || rows.slice(0, 3));
  okk(2, `2.c ${W}: the activity log has the payment under the approver name «هاني» with the amount and method`, !!spay && /الطريقة|method/.test(spay || '') && /غير متحقق/.test(spay || ''), JSON.stringify(rows.slice(0, 3)));
  await sleep(200);
  const ub = await ev(`const b=document.querySelector('#nxAccToast [data-acc-undo]'); if(b){ b.click(); return true } return false`); await sleep(1200);
  const b2 = await balS();
  okk(2, `2.d ${W}: undo works (${b1} → ${b2}) and is logged`, ub && Math.abs(b2 - b0) < 0.001, `${ub} ${b0} ${b2}`);
  rows = await logRows(); const und = rows.find(r => /تراجع|undo/i.test(r) && /هاني|1\.00/.test(r)); M('log undo', und || rows.slice(0, 3));
  okk(2, `2.e ${W}: the undo line is in the log`, !!und, JSON.stringify(rows.slice(0, 3)));
  await shotN('r133-2-log');
  /* customer collection */
  await goCust(); await sleep(500);
  const c0 = await bal('DEMO-a3'), n0 = await nColl('DEMO-a3');
  await page.locator('[data-pay-debt="DEMO-a3"]').click(); await sleep(600);
  const ap2 = await txt('#novaPayDebt .nx-sess-ap'); await shotN('r133-2-cust-pay');
  okk(2, `2.f ${W}: the customer-collection window shows the approver (${ap2})`, /هاني/.test(ap2 || '') && /غير متحقق/.test(ap2 || ''), String(ap2));
  await page.selectOption('#novaPayMethod', 'vodafone'); await page.fill('#novaPayAmt', '1'); await page.click('#novaPayOk'); await sleep(1200);
  const c1 = await bal('DEMO-a3');
  okk(2, `2.g ${W}: a small TEST collection of 1.00 was recorded (${c0} → ${c1})`, Math.abs((c0 - c1) - 1) < 0.001 && (await nColl('DEMO-a3')) === n0 + 1, `${c0} ${c1}`);
  rows = await logRows(); const cp = rows.find(r => /سداد عميل|سداد من|collect/i.test(r) && /هاني/.test(r) && /1\.00/.test(r)); M('log cpay', cp || rows.slice(0, 3));
  okk(2, `2.h ${W}: the log has the collection under «هاني», with the amount and the method`, !!cp && /الطريقة|method/.test(cp || ''), JSON.stringify(rows.slice(0, 3)));
  await ev(`const b=document.querySelector('#nxAccToast [data-acc-undo]'); if(b) b.click(); return 1`); await sleep(1200);
  const c2 = await bal('DEMO-a3'); okk(2, `2.i ${W}: undo restores the customer balance (${c1} → ${c2})`, Math.abs(c2 - c0) < 0.001, `${c0} ${c2}`);
  /* credit limit: a NEW approval at save time, from someone other than the cashier */
  await page.locator('[data-cust-detail="DEMO-a3"]').click(); await sleep(800);
  await page.locator('#novaCustCreditLimit [data-cl-edit]').click(); await sleep(300); await page.fill('#novaClInput', '500'); const k0 = asks;
  await page.locator('#novaCustCreditLimit [data-cl-save]').click(); await sleep(700);
  if (await ev('return !!document.getElementById("nxWhy")')) { await page.fill('#nxWhyIn', 'اختبار تعديل الحد'); await page.keyboard.press('Enter'); await sleep(900); }
  const fresh = await ev('return !!document.getElementById("novaSaleApproval")');
  okk(2, `2.j ${W}: saving a new credit limit asks for a NEW approval (gate shown: ${fresh}, asks ${k0} → ${asks})`, fresh && asks === k0 + 1);
  await page.fill('#novaSaUser', 'منى علي'); await page.locator('#novaSaleApproval [data-sa-ok]').click(); await sleep(700);
  const selfMsg = await ev(`const g=document.getElementById('novaSaleApproval'); return g? g.innerText.replace(/\\s+/g,' ').slice(0,200):null`);
  const lim1 = await ev(`return window.NovaCredit.createCreditLedger(localStorage,'nova.credit').limitOf('DEMO-a3')`);
  okk(2, `2.k ${W}: the cashier's own name is refused and the limit did not change (${lim1})`, !!selfMsg && lim1 !== 500, String(selfMsg));
  await page.fill('#novaSaUser', 'هاني'); await page.locator('#novaSaleApproval [data-sa-ok]').click(); await sleep(1200);
  const lim2 = await ev(`return window.NovaCredit.createCreditLedger(localStorage,'nova.credit').limitOf('DEMO-a3')`);
  okk(2, `2.l ${W}: with another person's name the limit is saved (${lim2})`, lim2 === 500, String(lim2));
  await page.keyboard.press('Escape'); await sleep(500); if (await ev('return !!document.getElementById("novaCustDetail")')) { await page.keyboard.press('Escape'); await sleep(400); }
  rows = await logRows(); const cl = rows.find(r => /حد الائتمان|crlimit|credit limit/i.test(r)); M('log crlimit', cl || rows.slice(0, 3));
  okk(2, `2.m ${W}: the limit change is in the log with the new approver`, !!cl && /هاني/.test(cl), JSON.stringify(rows.slice(0, 2)));
  await ev(`window.NovaCredit.createCreditLedger(localStorage,'nova.credit').setLimit('DEMO-a3', null); return 1`).catch(() => {});
});

/* ---- 3: voiding an invoice: no self-chosen role ---- */
await sec(3, 'cancel invoice', async () => {
  await goInv(); await sleep(600);
  const opened = await ev(`const r=document.querySelector('#novaInvRows tr'); if(!r) return false; r.click(); return true`); await sleep(800);
  await ev(`const d=document.querySelector('.nova-invoice-detail details, #novaInvoiceDetail details, [class*=invoice-detail] details'); if(d) d.open=true; return !!d`); await sleep(300);
  await page.locator('[data-detail-cancel]').first().click({ timeout: 4000 }).catch(() => {}); await sleep(900);
  const box = await ev(`const b=document.getElementById('novaCancelBox'); if(!b) return null; return {role:!!document.getElementById('novaCxRole'), by:!!document.getElementById('novaCxBy'), exec:(document.getElementById('novaCxExec')||{}).innerText||'', appr:(document.querySelector('label[for=novaCxApprover]')||{}).innerText||'', ownerOpt:/المالك/.test(b.innerText), txt:b.innerText.replace(/\\s+/g,' ').slice(0,300)}`);
  M('cancel box', box); await shotN('r133-3-dialog');
  okk(3, `3.a ${W}: no role list in the cancel window (and no «المالك» choice)`, !!box && !box.role && !box.by && !box.ownerOpt, JSON.stringify(box));
  okk(3, `3.b ${W}: the executor is the current cashier by name (${box && box.exec})`, !!box && /منى علي/.test(box.exec), JSON.stringify(box));
  okk(3, `3.c ${W}: the approver field says «غير متحقق منه» (${box && box.appr})`, !!box && /غير متحقق/.test(box.appr), JSON.stringify(box));
  await page.fill('#novaRetReason', 'اختبار الإلغاء R133');
  const tryApprover = async v => { await page.fill('#novaCxApprover', v); await page.click('#novaCxOk'); await sleep(700); return ev(`return (document.getElementById('novaCxErr')||{}).innerText||''`); };
  const e1 = await tryApprover(''); const e2 = await tryApprover('منى علي'); const e3 = await tryApprover('مدير');
  M('errors', [e1, e2, e3]);
  okk(3, `3.d ${W}: an empty approver, the cashier's own name and a generic word are refused`, !!e1 && !!e2 && !!e3 && (await ev(`return !!document.getElementById('novaCancelBox')`)), JSON.stringify([e1, e2, e3]));
  const cn0 = await ev(`return window.novaSales.returns().filter(r=>r.kind==='cancel').length`);
  await page.fill('#novaCxApprover', 'هاني'); await page.click('#novaCxOk'); await sleep(1500);
  const rec = await ev(`const r=window.novaSales.returns().filter(r=>r.kind==='cancel'); const x=r[r.length-1]; return {n:r.length, role:x&&x.role, by:x&&x.by, ap:x&&x.approvedBy, unv:x&&x.unverifiedApproval}`);
  M('cancel record', rec);
  okk(3, `3.e ${W}: the cancel went through; the record keeps the executor by name, the approver by name, NO role, flagged unverified`, rec.n === cn0 + 1 && !rec.role && rec.by === 'منى علي' && rec.ap === 'هاني' && rec.unv === true, JSON.stringify(rec));
  const rows = await logRows(); const cx = rows.find(r => /إلغاء|cancel/i.test(r) && /هاني/.test(r)); M('log cancel', cx || rows.slice(0, 3));
  okk(3, `3.f ${W}: the log shows the cancel with the approver marked «غير متحقق منه»`, !!cx && /غير متحقق/.test(cx), JSON.stringify(rows.slice(0, 3)));
});


/* ---- 4: the show-test switch never changes a real balance or total ---- */
await sec(4, 'test switch', async () => {
  const snapS = async on => { await setToggle(on); await goAccounts(); await goSec('الموردين'); await approveIf('هاني'); await sleep(1100); const r = await supBal(); r.ls = await ev(`return localStorage.getItem('novaShowTestV1')`); await shotN('r133-4-sup-' + (on ? 'on' : 'off')); return r; };
  const snapC = async on => { await goAccounts(); await goCust(); await sleep(1100); const r = await custTot(); await shotN('r133-4-cust-' + (on ? 'on' : 'off')); return r; };
  await ev(`try{ const P=window.__novaSupplierProvider; const sp=P.addSupplier({name:'مورد اختبار R133'}); const id=String((sp&&sp.id)||P.suppliers().find(x=>/R133/.test(x.name)).id); const S=window.NovaSupplierAccounts.createSupplierAccounts(localStorage,'nova.supplierAccounts',{categories:['rent']}); S.setSupplier(id,{name:'مورد اختبار R133'}); S.addInvoice({id:'r133-t1',supplierId:id,amount:50,at:Date.now()-3*864e5,due:Date.now()+20*864e5}); }catch(e){ window.__seedErr=String(e&&e.message) } return window.__seedErr||1`);
  await page.reload(); await page.waitForFunction(() => window.novaPay && window.novaSales && window.NovaCredit, null, { timeout: 30000 }); await sleep(2000);
  M('seed', await ev(`return [window.__seedErr||null, window.__novaSupplierProvider.suppliers().map(x=>x.name).slice(-4)]`));
  const s0 = await snapS(false), c0 = await snapC(false);
  const s1 = await snapS(true), c1 = await snapC(true);
  M('suppliers off', s0); M('suppliers on', s1); M('customers off', c0); M('customers on', c1);
  const first = s => s.rows.find(r => !/:T$/.test(r)) || '';
  okk(4, `4.a ${W}: the real supplier (${s0.name}) balance is identical with the switch off and on (${s0.bal} / ${s1.bal})`, s0.bal === s1.bal && s0.name === s1.name && +s0.bal === 30, `${s0.bal} ${s1.bal}`);
  okk(4, `4.b ${W}: the suppliers total is identical (${s0.tot} | ${s1.tot})`, s0.tot === s1.tot, `${s0.tot} | ${s1.tot}`);
  okk(4, `4.c ${W}: with the switch on, the test supplier rows that appear carry the mark and are not in the total (${s1.chips} marks, ${s1.rows.filter(r => /:T$/.test(r)).length} test rows; off: ${s0.rows.filter(r => /:T$/.test(r)).length})`, s1.chips >= 1 && s1.chips === s1.rows.filter(r => /:T$/.test(r)).length && s1.rows.length >= s0.rows.length, JSON.stringify([s0.rows, s1.rows]));
  okk(4, `4.d ${W}: customers debt total and debtor count identical (${c0.tot} / ${c0.n} | ${c1.tot} / ${c1.n})`, c0.tot === c1.tot && c0.n === c1.n, `${c0.tot} ${c0.n} | ${c1.tot} ${c1.n}`);
  okk(4, `4.e ${W}: the follow-up count is identical (${c0.follow} | ${c1.follow})`, c0.follow === c1.follow && c0.follow != null, `${c0.follow} ${c1.follow}`);
  okk(4, `4.f ${W}: every test customer row shown carries «اختبار — مستبعد من الإجمالي» (${c1.chips}/${c1.testRows}); the badge never contradicts the total`, c1.testRows === c1.chips && /مستبعد/.test(c1.chipTxt || 'مستبعد'), JSON.stringify(c1));
  /* a test movement on a real supplier moves nothing in either state */
  const real = await ev(`const S=window.NovaSupplierAccounts.createSupplierAccounts(localStorage,'nova.supplierAccounts',{categories:['rent']}); return S.balance(String(window.__novaSupplierProvider.suppliers()[0].id))`);
  okk(4, `4.g ${W}: the raw ledger still holds the test invoice (${real}) while the screens show 30.00 — the test movement is out of the real balance in both states`, real > 30 && +s0.bal === 30 && +s1.bal === 30, `${real}`);
  await setToggle(false);
});

/* ---- 5: the credit face never contradicts itself ---- */
await sec(5, 'credit face', async () => {
  await ev(`const cs = JSON.parse(localStorage.getItem('nova-rx-demo-customers-v1') || '[]'); if(!cs.some(c=>c.id==='DEMO-layla')) cs.push({ id: 'DEMO-layla', name: 'ليلى', phone: '01066667777', tier: 'جديد', points: 0, visits: 0, pastInvoices: [] }, { id: 'DEMO-hoda2', name: 'منى عبدالله', phone: '01066668888', tier: 'جديد', points: 0, visits: 0, pastInvoices: [] }); localStorage.setItem('nova-rx-demo-customers-v1', JSON.stringify(cs)); const L = window.NovaCredit.createCreditLedger(localStorage, 'nova.credit'); try{ L.setLimit('DEMO-layla', 0); L.charge({ id: 'lay-1', customerId: 'DEMO-layla', amount: 9, at: Date.now() - 12*864e5, override: true }); }catch(e){} try{ L.setLimit('DEMO-hoda2', 100); L.charge({ id: 'hd-1', customerId: 'DEMO-hoda2', amount: 30 }); }catch(e){} return 1`);
  await page.reload(); await page.waitForFunction(() => window.novaPay && window.novaSales && window.NovaCredit, null, { timeout: 30000 }); await sleep(2400);
  await goAccounts(); await goCust(); await sleep(900);
  const row = id => ev(`const r=document.querySelector('[data-cust-row="'+arg+'"]'); if(!r) return null; const b=r.querySelector('[data-cl-badge]'); return {badge:b?b.innerText:'', title:b?b.title:'', txt:r.innerText.replace(/\\s+/g,' ').slice(0,200)}`, id);
  const rl = await row('DEMO-layla'), rh = await row('DEMO-hoda2'); M('rows', [rl, rh]); await shotN('r133-5-list');
  okk(5, `5.a ${W}: the over-limit customer row is marked «فوق الحد» with the debt date (${rl && rl.badge})`, !!rl && /فوق الحد/.test(rl.badge) && /\d\d\/\d\d/.test(rl.badge), JSON.stringify(rl));
  okk(5, `5.b ${W}: a customer inside the limit has no over-limit mark`, !!rh && !/فوق الحد/.test(rh.badge), JSON.stringify(rh));
  await page.locator('[data-cust-detail="DEMO-layla"]').click(); await sleep(900);
  const dl = await ev(`const e=document.getElementById('novaCustCreditLimit'); return e? e.innerText.replace(/\\s+/g,' ').trim():null`); M('limit box', dl); await shotN('r133-5-detail');
  okk(5, `5.c ${W}: «available» is a number, negative when over, never a dash (${dl})`, !!dl && /-9\.00|−9\.00|9\.00-/.test(dl) && !/المتاح[^\d-−]*—/.test(dl), String(dl));
  okk(5, `5.d ${W}: the over-limit box says «فوق الحد» with the date and the reason of the debt`, !!dl && /فوق الحد/.test(dl) && /\d\d\/\d\d\/\d{4}/.test(dl) && /(فاتورة|دين آجل|رصيد افتتاحي)/.test(dl), String(dl));
  await page.keyboard.press('Escape'); await sleep(500);
  await page.locator('[data-cust-detail="DEMO-hoda2"]').click(); await sleep(900);
  const dh = await ev(`const e=document.getElementById('novaCustCreditLimit'); return e? e.innerText.replace(/\\s+/g,' ').trim():null`); M('limit box inside', dh);
  okk(5, `5.e ${W}: inside the limit the available amount is 70.00 and there is no over-limit line`, !!dh && /70\.00/.test(dh) && !/فوق الحد/.test(dh), String(dh));
  await page.keyboard.press('Escape'); await sleep(300);
});

/* ---- 6: money numbers and explanation lines are readable ---- */
const CONTRAST = `
 const parse=c=>{const m=c.match(/rgba?\\(([^)]+)\\)/); if(!m) return null; const p=m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return {r:p[0],g:p[1],b:p[2],a:p.length>3?p[3]:1}};
 const over=(f,b)=>({r:f.r*f.a+b.r*(1-f.a),g:f.g*f.a+b.g*(1-f.a),b:f.b*f.a+b.b*(1-f.a),a:1});
 const lum=c=>{const f=v=>{v/=255; return v<=0.03928? v/12.92: Math.pow((v+0.055)/1.055,2.4)}; return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b)};
 const bgOf=e=>{ const stack=[]; let unknown=false; for(let a=e;a;a=a.parentElement){ const cs=getComputedStyle(a); if(cs.backgroundImage&&cs.backgroundImage!=='none'&&!/^url/.test(cs.backgroundImage)){ unknown=true; } const c=parse(cs.backgroundColor); if(c&&c.a>0){ stack.push(c); if(c.a>=1) break; } } let b={r:255,g:255,b:255,a:1}; if(!stack.length||stack[stack.length-1].a<1){ b={r:255,g:255,b:255,a:1}; } for(let i=stack.length-1;i>=0;i--){ b=stack[i].a>=1?stack[i]:over(stack[i],b); } return {b,unknown}; };
 const root=arg&&document.querySelector(arg)||document.body; const out=[]; const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT); let n; const seen=new Set();
 while(n=w.nextNode()){ const t=n.textContent.trim(); const e=n.parentElement; if(!t||!e||!/[\\u0600-\\u06FFA-Za-z0-9]/.test(t)) continue; if(!e.getClientRects().length) continue; const cs=getComputedStyle(e); if(cs.visibility==='hidden'||+cs.opacity===0) continue; const r=e.getBoundingClientRect(); if(r.width<2||r.height<2||r.bottom<0||r.top>innerHeight*3) continue;
   const fg=parse(cs.color); if(!fg) continue; const {b,unknown}=bgOf(e); if(unknown) continue; const opa=(()=>{let o=1; for(let a=e;a;a=a.parentElement){o*=+getComputedStyle(a).opacity||1;} return o})(); const f=over({...fg,a:fg.a*opa},b); const L1=lum(f),L2=lum(b); const ratio=(Math.max(L1,L2)+0.05)/(Math.min(L1,L2)+0.05); const px=parseFloat(cs.fontSize), bold=+cs.fontWeight>=700; const big=px>=24||(px>=18.66&&bold); const need=big?3:4.5;
   if(ratio<need){ const key=(e.className||e.tagName)+'|'+t.slice(0,20); if(seen.has(key)) continue; seen.add(key); out.push({t:t.slice(0,28), r:Math.round(ratio*100)/100, need, fg:cs.color, bg:'rgb('+Math.round(b.r)+','+Math.round(b.g)+','+Math.round(b.b)+')', cls:String(e.className||e.tagName).slice(0,30), op:Math.round(opa*100)/100, money:/\\d/.test(t)}); } }
 return out;`;
const scanC = async (sel, label) => { const o = await ev(CONTRAST, sel); M('contrast ' + label + ' (' + o.length + ' below the limit)', o.slice(0, 8)); return o; };
await sec(6, 'contrast', async () => {
  const all = [];
  await goAccounts(); await sleep(800); all.push(['summary', await scanC('#novaPageView', 'summary')]); await shotN('r133-6-summary');
  await goSec('الموردين'); await approveIf('هاني'); await sleep(900); all.push(['suppliers', await scanC('#novaPageView', 'suppliers')]); await shotN('r133-6-suppliers');
  await page.locator('[data-nsa-act="stmt"][data-sid]').first().click(); await sleep(900); all.push(['statement', await scanC('.nsa-dialog', 'statement')]); await shotN('r133-6-statement');
  await page.keyboard.press('Escape'); await sleep(400);
  await page.locator('[data-nsa-act="pay"][data-sid]:not([disabled])').first().click(); await sleep(700); all.push(['pay dialog', await scanC('.nsa-dialog', 'pay dialog')]); await shotN('r133-6-paydlg');
  await page.keyboard.press('Escape'); await sleep(400);
  await goAccounts(); await goCust(); await sleep(900); all.push(['customers', await scanC('#novaPageView', 'customers')]); await shotN('r133-6-customers');
  await page.locator('[data-cust-detail="DEMO-a3"]').click(); await sleep(900); all.push(['customer dialog', await scanC('#novaCustDetail', 'customer dialog')]); await shotN('r133-6-custdlg');
  await page.keyboard.press('Escape'); await sleep(300);
  await goInv(); await sleep(1400); all.push(['invoices', await scanC('#novaPageView', 'invoices')]); await shotN('r133-6-invoices');
  const bad = all.flatMap(([n, o]) => o.filter(x => x.money || /nsa-muted|nsa-aging|nx-|nova-/.test(x.cls)).map(x => n + ':' + x.t + ' ' + x.r));
  okk(6, `6.a ${W}: no money number or explanation line is below the readable limit on any accounts view (${bad.length} offenders; all views: ${all.map(([n, o]) => n + '=' + o.length).join(', ')})`, bad.length === 0, JSON.stringify(bad.slice(0, 12)));
});

/* ---- 7: the backup warning follows the real backup ---- */
const bkStat = () => ev(`const b=document.getElementById('nxAbStatus'); const bar=document.getElementById('nxAcctBar'); return {bar:b?b.innerText.replace(/\\s+/g,' ').trim():null, bk:bar?bar.getAttribute('data-bk'):null, rec:localStorage.getItem('nova-rx-last-backup-v1')}`);
await sec(7, 'backup', async () => {
  await ev(`localStorage.removeItem('nova-rx-last-backup-v1'); return 1`);
  await page.reload(); await page.waitForFunction(() => window.novaPay && window.novaSales && window.NovaCredit, null, { timeout: 30000 }); await sleep(2400);
  await goAccounts(); await approveIf('هاني'); await sleep(900);
  const s0 = await bkStat(); M('no backup', s0); await shotN('r133-7-none');
  okk(7, `7.a ${W}: with no backup the bar says so and names the limit (${s0.bar})`, s0.bk === 'none' && /مفيش نسخة احتياطية/.test(s0.bar || '') && /24/.test(s0.bar || ''), JSON.stringify(s0));
  await goSec('الملخص'); await sleep(900); const fu0 = await ev(`const m=document.body.innerText.match(/[^\\n]*مفيش نسخة احتياطية[^\\n]*/g); return m`);
  okk(7, `7.a2 ${W}: the summary follow-up also says it and names the limit (${JSON.stringify(fu0)})`, !!fu0 && fu0.some(t => /24 ساعة/.test(t)), JSON.stringify(fu0));
  await page.locator('#nxAbBackup').click(); await sleep(1800); await approveIf('هاني'); await sleep(1200); await approveIf('هاني'); await sleep(1500); await shotN('r133-7-settings'); M('buttons', await ev(`return [...document.querySelectorAll('#novaPageView button')].filter(b=>b.getClientRects().length).map(b=>b.innerText.trim()).filter(Boolean).slice(0,40).join(' | ')`));
  await ev(`const b=[...document.querySelectorAll('#novaPageView button, #novaPageView a, #novaPageView [role=button]')].find(x=>x.textContent.trim()==='النسخ الاحتياطي'||x.textContent.trim()==='النسخ الاحتياطي ←'); if(b) b.click(); return !!b`); await sleep(1200); await approveIf('هاني'); await sleep(800); await shotN('r133-7-backup-card');
  M('card buttons', await ev(`return [...document.querySelectorAll('#novaPageView button')].filter(b=>b.getClientRects().length).map(b=>b.innerText.trim()).filter(Boolean).join(' | ')`));
  await ev(`const b=[...document.querySelectorAll('#novaPageView button')].find(x=>/^(عمل نسخة|اعمل نسخة|عمل نسخة احتياطية|نسخة كاملة)/.test(x.textContent.trim())||/نسخة احتياطية كاملة|إنشاء نسخة/.test(x.textContent)); if(b) b.click(); return !!b`); await sleep(1200); await approveIf('هاني'); await sleep(900);
  const p1 = page.locator('#nfbPass1'); M('password dialog', await p1.count());
  if (await p1.count()) { await p1.fill('backup-test-1234'); await page.locator('#nfbPass2').fill('backup-test-1234'); const dlw = page.waitForEvent('download', { timeout: 25000 }).catch(() => null); await page.locator('button', { hasText: 'تشفير وتنزيل النسخة' }).click(); const dd = await dlw; M('download', dd ? dd.suggestedFilename() : null); await sleep(1800); }
  const rec = await ev(`return localStorage.getItem('nova-rx-last-backup-v1')`); M('stored record', rec);
  okk(7, `7.b ${W}: completing the real backup records its date and time`, !!rec && /"at":"\d{4}-\d\d-\d\dT/.test(rec), String(rec));
  await goAccounts(); await sleep(900); const s1 = await bkStat(); M('after backup', s1); await shotN('r133-7-ok');
  okk(7, `7.c ${W}: the warning is gone; the bar shows the exact date and time (${s1.bar})`, s1.bk === 'ok' && !/مفيش|تحذير/.test(s1.bar || '') && /\d\d\/\d\d\/\d{4} \d\d:\d\d/.test(s1.bar || ''), JSON.stringify(s1));
  const sm = await ev(`const r=[...document.querySelectorAll('#novaPageView *')].filter(e=>!e.children.length&&/نسخة احتياطية/.test(e.textContent)&&e.getClientRects().length).map(e=>e.textContent.trim()); return r`);
  okk(7, `7.d ${W}: nowhere on the Accounts screen does the «مفيش نسخة» warning remain`, !sm.some(t => /مفيش نسخة/.test(t)), JSON.stringify(sm));
  /* a fresh backup also clears the summary follow-up row */
  await goSec('الملخص'); await sleep(900);
  const fu = await ev(`return document.body.innerText.includes('مفيش نسخة احتياطية')`);
  okk(7, `7.e ${W}: the summary follow-up has no backup warning either`, !fu);
  /* the same backup, made 30 hours ago: the warning returns, with the limit written beside it */
  await ev(`const o=JSON.parse(localStorage.getItem('nova-rx-last-backup-v1')); o.at=new Date(Date.now()-30*3600*1000).toISOString(); localStorage.setItem('nova-rx-last-backup-v1', JSON.stringify(o)); return 1`);
  await page.reload(); await page.waitForFunction(() => window.novaPay && window.novaSales && window.NovaCredit, null, { timeout: 30000 }); await sleep(2400);
  await goAccounts(); await approveIf('هاني'); await sleep(900); const s2 = await bkStat(); M('30 h old', s2); await shotN('r133-7-old');
  okk(7, `7.f ${W}: older than the limit → the warning is back and the limit is written (${s2.bar})`, s2.bk === 'old' && /تحذير/.test(s2.bar || '') && /24 ساعة/.test(s2.bar || ''), JSON.stringify(s2));
  await goSec('الملخص'); await sleep(900); const fu2 = await ev(`const m=document.body.innerText.match(/[^\\n]*نسخة احتياطية[^\\n]*/g); return m`);
  okk(7, `7.f2 ${W}: the summary follow-up warns too, with the 24-hour limit (${JSON.stringify(fu2)})`, !!fu2 && fu2.some(t => /24 ساعة/.test(t)), JSON.stringify(fu2));
  await ev(`const o=JSON.parse(localStorage.getItem('nova-rx-last-backup-v1')); o.at=new Date(Date.now()-20*3600*1000).toISOString(); localStorage.setItem('nova-rx-last-backup-v1', JSON.stringify(o)); return 1`);
  await page.reload(); await page.waitForFunction(() => window.novaPay && window.novaSales && window.NovaCredit, null, { timeout: 30000 }); await sleep(2400);
  await goAccounts(); await approveIf('هاني'); await sleep(900); const s3 = await bkStat();
  okk(7, `7.g ${W}: 20 hours old → still no warning (${s3.bar})`, s3.bk === 'ok' && !/تحذير/.test(s3.bar || ''), JSON.stringify(s3));
});

/* ====================== summary ====================== */
for (let i = 1; i <= 7; i++) { if (!A118[i - 1].length && run(i)) console.log('FAIL [item ' + i + '] no assertion ran'); }
const fails = A118.flat().filter(x => !x).length + errors.filter(e => !/ResizeObserver|Failed to load resource|net::/.test(e)).length;
console.log(fails ? 'FAIL ' + fails : 'ALL PASS ' + A118.flat().length);
console.log('console errors', JSON.stringify(errors.slice(0, 5)));
await browser.close();
process.exit(fails ? 1 : 0);
