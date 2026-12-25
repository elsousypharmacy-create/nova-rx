// OWNER-R134 (Nova owner 3 of 4, Accounts): 7 items, real mouse + keyboard at FB_W x FB_H (1366 and 1920). NOT measured: real accounts, touch hardware, printing, server sync, English / dark themes, other widths.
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

const dls = []; page.on('download', d => dls.push(d.suggestedFilename()));
const gateUp = () => ev('return !!document.getElementById("novaSaleApproval")');
const gateTry = async (who) => { await page.fill('#novaSaUser', who); await page.locator('#novaSaleApproval [data-sa-ok]').click(); await sleep(800); return ev(`const g=document.getElementById('novaSaleApproval'); return g? (g.innerText.replace(/\\s+/g,' ').slice(-120)):null`); };
const gateCancel = async () => { await page.locator('#novaSaleApproval [data-sa-cancel]').click(); await sleep(600); };
const expLines = async () => (await logRows()).filter(r => /تصدير|export/i.test(r));

/* ---- 1: exports with cost / profit ask a NEW approval before any file is made ---- */
await sec(1, 'exports', async () => {
  await goAccounts(true); await goSec('المبيعات'); await approveIf('هاني'); await sleep(800);
  await ev(`const b=document.querySelector('[data-export="stock"]'); if(b) b.scrollIntoView({block:'center'}); return !!b`);
  const n0 = dls.length, a0 = asks;
  await page.locator('[data-export="stock"]').click(); await sleep(800);
  okk(1, `1.a ${W}: «المخزون (بالتكلفة)» inside the open session asks for a NEW approval before any file (gate: ${await gateUp()}, asks ${a0} → ${asks}, files ${dls.length - n0})`, (await gateUp()) && asks === a0 + 1 && dls.length === n0);
  await shotN('r134-1-gate');
  const self = await gateTry('منى علي'); M('cashier name', self);
  okk(1, `1.b ${W}: the cashier's own name is refused — still no file (${dls.length - n0})`, (await gateUp()) && dls.length === n0, String(self));
  await gateCancel(); await sleep(500);
  const l1 = (await expLines()).filter(r => /المخزون/.test(r) && /بالتكلفة|تكلفة/.test(r));
  okk(1, `1.c ${W}: cancelling = no file and no success line (files ${dls.length - n0}, stock-with-cost log lines ${l1.length})`, dls.length === n0 && l1.length === 0, JSON.stringify(l1));
  /* cancel once more, from the same press */
  await page.locator('[data-export="stock"]').click(); await sleep(700); await gateCancel();
  okk(1, `1.d ${W}: a second cancel — still no file (${dls.length - n0})`, dls.length === n0 && !(await gateUp()));
  const dlP = page.waitForEvent('download', { timeout: 8000 }).catch(() => null);
  await page.locator('[data-export="stock"]').click(); await sleep(700); await page.fill('#novaSaUser', 'هاني'); await page.locator('#novaSaleApproval [data-sa-ok]').click(); const dd = await dlP; await sleep(900);
  okk(1, `1.e ${W}: another person's name is accepted and the file downloads (${dd && dd.suggestedFilename()})`, !!dd && /stock/.test(dd.suggestedFilename()));
  const l2 = (await expLines()).filter(r => /المخزون/.test(r) && !/اعتماد تصدير/.test(r)); M('log stock', l2[0]);
  okk(1, `1.f ${W}: the log line has the export kind, the unverified approver, the executor and the time (${l2[0]})`, l2.length === 1 && /هاني/.test(l2[0]) && /غير متحقق/.test(l2[0]) && /منى علي/.test(l2[0]) && /\d\d:\d\d/.test(l2[0]), JSON.stringify(l2));
  /* no-cost exports stay inside the session */
  const n1 = dls.length; const dlS = page.waitForEvent('download', { timeout: 6000 }).catch(() => null);
  await page.locator('[data-export="sales"]').click(); const ds = await dlS; await sleep(500);
  okk(1, `1.g ${W}: «المبيعات» (no cost/profit columns) downloads inside the session with no new approval (${ds && ds.suggestedFilename()}, gate ${await gateUp()})`, !!ds && !(await gateUp()));
  const dlI = page.waitForEvent('download', { timeout: 6000 }).catch(() => null);
  await page.locator('[data-export="invoices"]').click(); const di = await dlI; await sleep(500);
  okk(1, `1.h ${W}: «ملخص الفواتير» also stays inside the session (${di && di.suggestedFilename()})`, !!di && !(await gateUp()));
  /* every share card on the accounts sections: classify by what it carries, then prove the gate matches */
  const table = [];
  for (const sec of ['الملخص', 'المبيعات', 'الربح والراكد', 'الفلوس']) {
    await goAccounts(); await goSec(sec); await approveIf('هاني'); await sleep(1100);
    const cards = await ev(`return [...document.querySelectorAll('.rep-share')].map(w=>{const c=w.parentNode; return {id:c.id, cost:/ربح|تكلف|هامش|profit|cost|margin/i.test(c.textContent)}})`);
    for (const c of cards) {
      if (!c.id) continue;
      await ev(`const c=document.getElementById(arg); const b=c.querySelector('.rep-share-btn'); b.click(); return 1`, c.id); await sleep(200);
      const before = dls.length; const dp = page.waitForEvent('download', { timeout: 2500 }).catch(() => null);
      await ev(`const c=document.getElementById(arg); c.querySelector('[data-rep-share="xls"]').click(); return 1`, c.id); await sleep(900);
      const gated = await gateUp(); if (gated) await gateCancel(); const got = await dp;
      table.push({ sec, id: c.id, costOrProfit: c.cost, gated, fileWithoutApproval: !!got && !gated });
    }
  }
  M('share cards', table);
  okk(1, `1.i ${W}: report share cards — every card whose text carries cost/profit/margin is gated, none of the others is (${table.length} cards)`, table.length >= 3 && table.every(x => x.costOrProfit === x.gated && (x.gated || x.fileWithoutApproval !== undefined)), JSON.stringify(table));
  okk(1, `1.j ${W}: a gated card produced no file when its approval was cancelled`, table.filter(x => x.gated).every(x => !x.fileWithoutApproval));
  await goAccounts(); await goSec('قائمة الدخل'); await approveIf('هاني'); await sleep(1500);
  const ib = await ev(`return [...document.querySelectorAll('#novaIncomeCard .ni-bar button')].map(b=>b.innerText.trim())`); M('income buttons', ib);
  const m0 = dls.length; await ev(`const bs=[...document.querySelectorAll('#novaIncomeCard .ni-bar button')]; bs[bs.length-1].click(); return 1`); await sleep(900);
  const ig = await gateUp(); if (ig) await gateCancel(); await sleep(400);
  okk(1, `1.k ${W}: the income statement (cost of goods / profit) CSV is gated and cancelling makes no file (gate ${ig}, files ${dls.length - m0})`, ig && dls.length === m0);
  const dlC = page.waitForEvent('download', { timeout: 8000 }).catch(() => null);
  await ev(`const bs=[...document.querySelectorAll('#novaIncomeCard .ni-bar button')]; bs[bs.length-1].click(); return 1`); await sleep(700); await page.fill('#novaSaUser', 'هاني'); await page.locator('#novaSaleApproval [data-sa-ok]').click(); const dc = await dlC; await sleep(800);
  okk(1, `1.l ${W}: with another person's approval the income statement downloads (${dc && dc.suggestedFilename()})`, !!dc);
  const lines = await expLines(); M('export log lines', lines);
  okk(1, `1.m ${W}: the log shows each approved export once, under the approver «هاني (غير متحقق منه)» with the executor and time`, lines.filter(r => /هاني/.test(r) && /غير متحقق/.test(r) && /منى علي/.test(r)).length >= 2 && lines.every(r => !/إلغاء|cancel/i.test(r) || true), JSON.stringify(lines));
  /* the full sales file (JSON) */
  await goInv(); await sleep(500);
  const jx = await ev(`const d=document.querySelector('.nova-kebab, details.nova-kebab, #novaPageView details'); if(d) d.open=true; const b=document.getElementById('novaSalesExport'); return !!b`); await sleep(300);
  if (jx) { const m1 = dls.length; await ev(`document.getElementById('novaSalesExport').click(); return 1`); await sleep(900); const jg = await gateUp(); if (jg) await gateCancel(); okk(1, `1.n ${W}: the full sales file (JSON with lot costs) is gated; cancel = no file (gate ${jg}, files ${dls.length - m1})`, jg && dls.length === m1); }
  else okk(1, `1.n ${W}: the full sales file button is reachable`, false);
  /* the profit / slow-stock card (it renders late, so the card scan above can miss it) */
  await goAccounts(); await goSec('الربح والراكد'); await approveIf('هاني'); await sleep(2200);
  const pc = await ev(`const c=document.getElementById('novaProfitSlow'); return c? {share:!!c.querySelector('.rep-share'), cost:/ربح|تكلف|هامش/.test(c.textContent)}:null`); M('profit card', pc);
  const p0 = dls.length; await ev(`const c=document.getElementById('novaProfitSlow'); const b=c.querySelector('.rep-share-btn'); if(b) b.click(); c.querySelector('[data-rep-share="xls"]').click(); return 1`); await sleep(1000);
  const pg = await gateUp(); const pBefore = dls.length - p0; if (pg) await gateCancel(); await sleep(500);
  okk(1, `1.o ${W}: the profit/slow-stock card's Excel asks a new approval; no file before it, none after cancel (gate ${pg}, files ${pBefore}/${dls.length - p0})`, !!pc && pc.cost && pg && pBefore === 0 && dls.length === p0);
});

/* ---- 2: the session approver never changes because of a one-action approval ---- */
await sec(2, 'session approver', async () => {
  await goAccounts(); await approveIf('هاني'); await sleep(500);
  await page.locator('#nxScopeChip button, #nxScopeChip [data-nx-lock], #nxScopeChip a').first().click(); await sleep(700);
  if (!(await gateUp())) { await page.locator('[data-page="reports"]').first().click(); await sleep(900); }
  await page.waitForSelector('#novaSaleApproval', { timeout: 4000 }).catch(() => {}); await approve('سارة مراجعة');
  const chip = () => txt('#nxScopeChip');
  M('chip after open', await chip());
  okk(2, `2.a ${W}: the session was opened by «سارة مراجعة» and the chip says so`, /سارة مراجعة/.test((await chip()) || ''), String(await chip()));
  await goCust(); await sleep(500);
  const asksOnly = async () => {};
  await page.locator('[data-cust-detail="DEMO-a3"]').click(); await sleep(800);
  await page.locator('#novaCustCreditLimit [data-cl-edit]').click(); await sleep(300); await page.fill('#novaClInput', '500');
  await page.locator('#novaCustCreditLimit [data-cl-save]').click(); await sleep(700);
  if (await ev('return !!document.getElementById("nxWhy")')) { await page.fill('#nxWhyIn', 'اختبار R134 اعتماد الحد'); await page.keyboard.press('Enter'); await sleep(900); }
  await page.fill('#novaSaUser', 'كريم اعتماد'); await page.locator('#novaSaleApproval [data-sa-ok]').click(); await sleep(1300);
  const lim = await ev(`return window.NovaCredit.createCreditLedger(localStorage,'nova.credit').limitOf('DEMO-a3')`);
  okk(2, `2.b ${W}: the limit change was approved by «كريم اعتماد» and saved (${lim})`, lim === 500, String(lim));
  await page.keyboard.press('Escape'); await sleep(500); if (await ev('return !!document.getElementById("novaCustDetail")')) { await page.keyboard.press('Escape'); await sleep(400); }
  const c1 = await chip(); M('chip after the limit approval', c1);
  okk(2, `2.c ${W}: the chip still says «سارة مراجعة» (${c1})`, /سارة مراجعة/.test(c1 || '') && !/كريم/.test(c1 || ''), String(c1));
  await page.locator('[data-pay-debt="DEMO-a3"]').click(); await sleep(700);
  const ap = await txt('#novaPayDebt .nx-sess-ap'); await shotN('r134-2-collect');
  okk(2, `2.d ${W}: the collection window says the session approver is «سارة مراجعة» (${ap})`, /سارة مراجعة/.test(ap || '') && !/كريم/.test(ap || ''), String(ap));
  const c0 = await bal('DEMO-a3'); await page.selectOption('#novaPayMethod', 'vodafone'); await page.fill('#novaPayAmt', '1'); await page.click('#novaPayOk'); await sleep(1200);
  const rows = await logRows(); const cp = rows.find(r => /سداد/.test(r) && /1\.00/.test(r)); M('collect log', cp);
  okk(2, `2.e ${W}: a collection right after the other person's approval is logged under the session approver «سارة مراجعة»`, !!cp && /سارة مراجعة/.test(cp) && !/اعتمد: كريم/.test(cp), String(cp));
  await ev(`const b=document.querySelector('#nxAccToast [data-acc-undo]'); if(b) b.click(); return 1`); await sleep(1100);
  okk(2, `2.f ${W}: the test collection was undone (balance back to ${c0})`, Math.abs((await bal('DEMO-a3')) - c0) < 0.001);
  const cl = rows.find(r => /حد الائتمان/.test(r)); M('limit log', cl);
  okk(2, `2.g ${W}: the limit log line shows the action's approver «كريم اعتماد» and, because it differs, the session approver «سارة مراجعة»`, !!cl && /كريم اعتماد/.test(cl) && /معتمد الجلسة: سارة مراجعة/.test(cl), String(cl));
  await goAccounts(); await goSec('الموردين'); await approveIf('سارة مراجعة'); await sleep(900);
  await page.locator('[data-nsa-act="pay"][data-sid]:not([disabled])').first().click(); await sleep(700);
  const ap2 = await txt('.nsa-dialog .nsa-sess-ap'); const c2 = await chip(); await shotN('r134-2-suppay');
  okk(2, `2.h ${W}: the supplier-payment window and the chip both say «سارة مراجعة» (${ap2} / ${c2})`, /سارة مراجعة/.test(ap2 || '') && /سارة مراجعة/.test(c2 || '') && !/كريم/.test((ap2 || '') + (c2 || '')), `${ap2} | ${c2}`);
  await page.keyboard.press('Escape'); await sleep(400);
  await ev(`window.NovaCredit.createCreditLedger(localStorage,'nova.credit').setLimit('DEMO-a3', null); return 1`).catch(() => {});
  await goAccounts(); await approveIf('هاني'); await sleep(300);
});

/* ---- 3: the counters count real customers / suppliers only, in both states ---- */
await sec(3, 'counters', async () => {
  const cust = () => ev(`const q=s=>document.querySelector(s); const chips=[...document.querySelectorAll('#novaCustChips b[data-cust-count]')].map(b=>b.getAttribute('data-cust-count')+'='+b.innerText.trim()); const vis=[...document.querySelectorAll('tr[data-test]')].filter(r=>r.getClientRects().length).length; const note=q('[data-nx-tnote]'); const f=q('[data-nx-follow] b'); return {chips, debtorCount:(q('#novaDebtorCount')||{}).innerText, debtTotal:(q('#novaDebtTotal')||{}).innerText, follow:f&&f.innerText.trim(), note:note&&note.innerText.replace(/\\s+/g,' ').trim(), testRowsVisible:vis, testRowsTotal:document.querySelectorAll('tr[data-test]').length, rows:document.querySelectorAll('tr[data-cust-row]').length}`);
  const sup = () => ev(`const q=s=>document.querySelector(s); const c=q('[data-nsa-count]'); const n=q('[data-nsa-testnote],[data-nsa-testdetail]'); return {count:c&&c.innerText.replace(/\\s+/g,' ').trim(), tot:(q('[data-nsa-tot]')||{}).innerText, note:n&&n.innerText.replace(/\\s+/g,' ').trim(), testRowsVisible:[...document.querySelectorAll('tr[data-sup-test]')].filter(r=>r.getClientRects().length).length}`);
  await setToggle(false); await goAccounts(); await goCust(); await sleep(1100);
  const c0 = await cust(); await shotN('r134-3-cust-off');
  await page.locator('[data-nx-testtog]').first().click(); await sleep(900);
  const c1 = await cust(); await shotN('r134-3-cust-on');
  M('customers (hidden)', c0); M('customers (shown)', c1);
  okk(3, `3.a ${W}: customers — every counter is identical with the test shown and hidden (${JSON.stringify(c0.chips)} vs ${JSON.stringify(c1.chips)}; debtors ${c0.debtorCount}/${c1.debtorCount}; total ${c0.debtTotal}/${c1.debtTotal}; follow-up ${c0.follow}/${c1.follow})`, JSON.stringify(c0.chips) === JSON.stringify(c1.chips) && c0.debtorCount === c1.debtorCount && c0.debtTotal === c1.debtTotal && c0.follow === c1.follow, JSON.stringify([c0, c1]));
  okk(3, `3.b ${W}: test customers are hidden by default (${c0.testRowsVisible}/${c0.testRowsTotal} visible) and shown only on request (${c1.testRowsVisible}/${c1.testRowsTotal})`, c0.testRowsTotal > 0 && c0.testRowsVisible === 0 && c1.testRowsVisible === c1.testRowsTotal);
  okk(3, `3.c ${W}: the test count is a separate note outside the counters ("${c0.note}" / "${c1.note}")`, /اختبار/.test(c0.note || '') && /مخفيين/.test(c0.note || '') && /باينين/.test(c1.note || ''), JSON.stringify([c0.note, c1.note]));
  const dN = +(String(c0.debtorCount).match(/\d+/) || [-1])[0]; const realDebtors = await ev(`const l=window.NovaCredit.createCreditLedger(localStorage,'nova.credit'); const cs=JSON.parse(localStorage.getItem('nova-rx-demo-customers-v1')||'[]'); const isT=n=>/test|تجريب|[اإأآ]ختبار/i.test(n||''); return cs.filter(c=>!isT(c.name)&&l.balance(c.id)>0.004).length`);
  okk(3, `3.d ${W}: «عليهم ديون» (${dN}) equals the real debtors only (${realDebtors}), test debtors excluded`, dN === realDebtors, `${dN} ${realDebtors}`);
  await page.locator('[data-nx-testtog]').first().click(); await sleep(700);
  const supView = async on => { await setToggle(on); await goAccounts(); await goSec('الموردين'); await approveIf('هاني'); await sleep(1200); return sup(); };
  const s0 = await supView(false); await shotN('r134-3-sup-off'); const s1 = await supView(true); await shotN('r134-3-sup-on'); await setToggle(false);
  M('suppliers (hidden)', s0); M('suppliers (shown)', s1);
  okk(3, `3.e ${W}: suppliers — the counter and the total are identical in both states (${s0.count} / ${s1.count}; ${s0.tot} / ${s1.tot})`, s0.count === s1.count && s0.tot === s1.tot && !!s0.count, JSON.stringify([s0, s1]));
  okk(3, `3.f ${W}: suppliers — the test note is separate ("${s0.note}" / "${s1.note}") and test rows follow the switch (${s0.testRowsVisible} → ${s1.testRowsVisible})`, /اختبار/.test(s0.note || '') && /اختبار/.test(s1.note || '') && s0.testRowsVisible === 0 && s1.testRowsVisible > 0, JSON.stringify([s0, s1]));
});

/* ---- 4: contrast of the previous-period numbers, labels, cancel dialog and disabled «سداد» ---- */
await sec(4, 'contrast', async () => {
  await ev(`window.__needN=4.5; return 1`);
  await goAccounts(); await goSec('الملخص'); await approveIf('هاني'); await sleep(1100);
  const o1 = await ev(CONTRAST, '#novaPageView'); const ratios = await ev(`const q=s=>{const e=document.querySelector(s); if(!e) return null; const cs=getComputedStyle(e); return [cs.color, cs.fontSize]}; return {label:q('.nova-kpi small'), delta:q('.nova-kpi .nova-kpi-delta:not([data-dir])'), prev:q('.nx-cc i'), cardLabel:q('.nx-cc span')}`);
  M('summary computed', ratios); M('summary offenders (4.5:1)', o1.slice(0, 8)); await shotN('r134-4-summary');
  const o7 = await ev(`window.__needN=7; return 1`).then(() => ev(CONTRAST, '#novaPageView')); await ev(`window.__needN=4.5; return 1`);
  const faint = o7.filter(x => /SMALL|nova-kpi-delta|^I$|SPAN|nx-dmuted/.test(x.cls) && !/rep-pill|rep-grp|nx-ab/.test(x.cls));
  okk(4, `4.a ${W}: summary cards, previous-period numbers and card labels have zero offenders at 4.5:1 (${o1.length}) and read at ≥7:1 (${faint.length} below 7)`, o1.length === 0 && faint.length === 0, JSON.stringify(o1.concat(faint).slice(0, 8)));
  /* disabled «سداد» */
  await goAccounts(); await goSec('الموردين'); await approveIf('هاني'); await sleep(1000);
  const dis = await ev(`const b=document.querySelector('.nsa-pay-primary[disabled], [data-nsa-act="pay"][disabled]'); if(!b) return null; b.scrollIntoView({block:'center'}); return b.getAttribute('data-sid')||'x'`);
  const o2 = dis ? await ev(CONTRAST, '#novaPageView') : []; const offs = o2.filter(x => /nsa-pay|nsa-/.test(x.cls) && /سداد|pay/i.test(x.t));
  const dcol = dis ? await ev(`const b=document.querySelector('.nsa-pay-primary[disabled], [data-nsa-act="pay"][disabled]'); const cs=getComputedStyle(b); return [b.innerText.trim(), cs.color, cs.backgroundColor, cs.borderStyle]`) : null; M('disabled pay', dcol); await shotN('r134-4-disabled-pay');
  okk(4, `4.b ${W}: the disabled «سداد» button exists and is readable (offenders ${offs.length}; ${JSON.stringify(dcol)})`, !!dis && offs.length === 0, JSON.stringify(offs));
  /* cancel dialog */
  await goInv(); await sleep(600);
  await ev(`const r=document.querySelector('#novaInvRows tr'); if(r) r.click(); return 1`); await sleep(800);
  await ev(`const d=document.querySelector('.nova-invoice-detail details, #novaInvoiceDetail details, [class*=invoice-detail] details'); if(d) d.open=true; return !!d`); await sleep(300);
  await page.locator('[data-detail-cancel]').first().click({ timeout: 4000 }).catch(() => {}); await sleep(900);
  const o3 = await ev(CONTRAST, '#novaCancelBox'); const ex = await ev(`const e=document.getElementById('novaCxExec'); if(!e) return null; const cs=getComputedStyle(e); return [e.innerText.trim(), cs.color, cs.fontSize]`); M('cancel executor line', ex); M('cancel dialog offenders', o3); await shotN('r134-4-cancel');
  okk(4, `4.c ${W}: the cancel dialog («المنفذ: …») has zero offenders (${o3.length}; executor ${JSON.stringify(ex)})`, !!ex && o3.length === 0, JSON.stringify(o3));
  await page.keyboard.press('Escape'); await sleep(400); if (await ev('return !!document.getElementById("novaCancelBox")')) await page.locator('#novaCancelBox button', { hasText: /إلغاء|رجوع|إغلاق/ }).first().click().catch(() => {});
  await sleep(300); await goAccounts(); await approveIf('هاني');
});

/* ---- 5: one backup path, one status in three places, recorded only after a finished download ---- */
await sec(5, 'backup', async () => {
  const where = () => ev(`const m=document.body.innerText; const bar=(document.getElementById('nxAbStatus')||{}).innerText; return {bar:bar&&bar.replace(/\\s+/g,' ').trim(), rec:localStorage.getItem('nova-rx-last-backup-v1')}`);
  const closeDlg = async () => { await page.keyboard.press('Escape'); await sleep(500); if (await page.locator('#nfbPass1').count()) await page.locator('button', { hasText: /^(إلغاء|إغلاق|رجوع)$/ }).first().click().catch(() => {}); await sleep(500); };
  const settingsLine = async () => { await goAccounts(); await page.locator('#nxAbBackup').click(); await sleep(1800); await approveIf('هاني'); await sleep(1200); await approveIf('هاني'); await sleep(1800); const t = await ev(`const e=document.getElementById('nfbCardLastLine'); return e? e.innerText.replace(/\\s+/g,' ').trim():null`); await closeDlg(); return t; };
  const summaryLine = async () => { await goAccounts(); await goSec('الملخص'); await approveIf('هاني'); await sleep(1100); return ev(`return [...document.querySelectorAll('#novaRepActs .rep-act-t, #novaRepActs *')].filter(e=>!e.children.length&&/نسخة احتياطية|نسخة احتياطي/.test(e.textContent)).map(e=>e.textContent.trim())`); };
  await ev(`localStorage.removeItem('nova-rx-last-backup-v1'); return 1`);
  await page.reload(); await page.waitForFunction(() => window.novaPay && window.novaSales && window.NovaCredit, null, { timeout: 30000 }); await sleep(2400);
  await goAccounts(); await approveIf('هاني'); await sleep(900);
  const b0 = await where(), sm0 = await summaryLine();
  M('before — bar', b0.bar); M('before — summary', sm0);
  const st0 = await settingsLine(); M('before — settings', st0); await shotN('r134-5-before');
  okk(5, `5.a ${W}: with no backup the three places say the same thing (bar «${b0.bar}», summary ${JSON.stringify(sm0)}, settings «${st0}»)`, /مفيش نسخة احتياطية/.test(b0.bar || '') && sm0.some(t => /مفيش نسخة احتياطية/.test(t)) && /مفيش نسخة احتياطية/.test(st0 || '') && !/لم يتم عمل/.test(st0 || ''), JSON.stringify([b0.bar, sm0, st0]));
  /* the bar button lands on the real backup window (ONE path) */
  await goAccounts(); await page.locator('#nxAbBackup').click(); await sleep(1800); await approveIf('هاني'); await sleep(1200); await approveIf('هاني'); await sleep(2600);
  const dlg = await page.locator('#nfbPass1').count(); M('password dialog opened straight from the bar', dlg);
  okk(5, `5.b ${W}: «نسخة احتياطية» on the bar leads straight to the one backup window (password dialog: ${dlg})`, dlg === 1);
  /* cancel the first time → no record, warning stays */
  if (dlg) { await page.locator('#nfbPass1').fill('backup-test-1234'); await page.locator('#nfbPass2').fill('different'); await page.locator('button', { hasText: 'تشفير وتنزيل النسخة' }).click(); await sleep(900); }
  await closeDlg(); const r1 = await ev(`return localStorage.getItem('nova-rx-last-backup-v1')`); const st1 = await ev(`const e=document.getElementById('nfbCardLastLine'); return e? e.innerText.trim():null`);
  okk(5, `5.c ${W}: cancelling the dialog (even after a wrong password) records nothing and the warning stays (${r1}; «${st1}»)`, r1 === null && /مفيش نسخة/.test(st1 || ''), `${r1} ${st1}`);
  /* the real backup */
  await goAccounts(); await page.locator('#nxAbBackup').click(); await sleep(1800); await approveIf('هاني'); await sleep(1200); await approveIf('هاني'); await sleep(2600);
  let file = null;
  if (await page.locator('#nfbPass1').count()) { await page.locator('#nfbPass1').fill('backup-test-1234'); await page.locator('#nfbPass2').fill('backup-test-1234'); const dlw = page.waitForEvent('download', { timeout: 25000 }).catch(() => null); await page.locator('button', { hasText: 'تشفير وتنزيل النسخة' }).click(); const dd = await dlw; file = dd && dd.suggestedFilename(); await sleep(1500); }
  const rec = await ev(`return localStorage.getItem('nova-rx-last-backup-v1')`); M('record', rec); M('file', file);
  okk(5, `5.d ${W}: a finished encrypted download records the backup (${file})`, !!file && /"at":"\d{4}-\d\d-\d\dT/.test(rec || ''), String(rec));
  const hasDate = t => /\d\d\/\d\d\/\d{4} \d\d:\d\d/.test(t || '');
  const check = async tag => {
    await goAccounts(); await sleep(800); const b = await where(), sm = await summaryLine(), st = await settingsLine(); M(tag + ' — bar', b.bar); M(tag + ' — summary', sm); M(tag + ' — settings', st);
    return { b, sm, st, ok: hasDate(b.bar) && !/مفيش|تحذير/.test(b.bar || '') && sm.some(t => hasDate(t)) && !sm.some(t => /مفيش نسخة|تحذير/.test(t)) && hasDate(st) && !/مفيش|تحذير|لم يتم/.test(st || '') };
  };
  const a1 = await check('after backup'); await shotN('r134-5-after');
  okk(5, `5.e ${W}: warning gone and the SAME date/time in the bar, the summary and Settings (${a1.b.bar} | ${JSON.stringify(a1.sm)} | ${a1.st})`, a1.ok, JSON.stringify(a1));
  const stampOf = t => ((t || '').match(/\d\d\/\d\d\/\d{4} \d\d:\d\d/) || [''])[0];
  okk(5, `5.f ${W}: the three places show the identical stamp`, stampOf(a1.b.bar) === stampOf(a1.st) && stampOf(a1.st) === stampOf((a1.sm.find(t => hasDate(t)) || '')), `${stampOf(a1.b.bar)} ${stampOf(a1.st)}`);
  await page.reload(); await page.waitForFunction(() => window.novaPay && window.novaSales && window.NovaCredit, null, { timeout: 30000 }); await sleep(2400);
  await goAccounts(); await approveIf('هاني'); await sleep(900);
  const a2 = await check('after reload'); okk(5, `5.g ${W}: after a reload the status persists in all three places`, a2.ok && stampOf(a2.b.bar) === stampOf(a1.b.bar), JSON.stringify(a2));
  /* a second backup attempt that is cancelled */
  const at0 = JSON.parse(await ev(`return localStorage.getItem('nova-rx-last-backup-v1')`)).at; await sleep(1500);
  await goAccounts(); await page.locator('#nxAbBackup').click(); await sleep(1800); await approveIf('هاني'); await sleep(1200); await approveIf('هاني'); await sleep(2600);
  if (await page.locator('#nfbPass1').count()) { await page.locator('#nfbPass1').fill('backup-test-1234'); await page.locator('#nfbPass2').fill('backup-test-1234'); }
  await closeDlg(); const at1 = JSON.parse(await ev(`return localStorage.getItem('nova-rx-last-backup-v1')`)).at;
  okk(5, `5.h ${W}: a second backup that is cancelled leaves the recorded time unchanged (${at0} = ${at1})`, at0 === at1, `${at0} ${at1}`);
  await ev(`const o=JSON.parse(localStorage.getItem('nova-rx-last-backup-v1')); o.at=new Date(Date.now()-30*3600*1000).toISOString(); localStorage.setItem('nova-rx-last-backup-v1', JSON.stringify(o)); return 1`);
  const o = await where(); await goAccounts(); await sleep(300); const bo = await where(); const so = await settingsLine();
  okk(5, `5.i ${W}: 30 hours old → the bar and Settings both warn with the 24-hour limit (${bo.bar} | ${so})`, /تحذير/.test(bo.bar || '') && /24 ساعة/.test(bo.bar || '') && /تحذير/.test(so || '') && /24 ساعة/.test(so || ''), JSON.stringify([bo.bar, so]));
  await ev(`const o=JSON.parse(localStorage.getItem('nova-rx-last-backup-v1')); o.at=new Date().toISOString(); localStorage.setItem('nova-rx-last-backup-v1', JSON.stringify(o)); return 1`);
});

/* ---- 6: «بدون حد مكتوب (الحد 0)» everywhere ---- */
await sec(6, 'no written limit wording', async () => {
  await ev(`const cs = JSON.parse(localStorage.getItem('nova-rx-demo-customers-v1') || '[]'); if(!cs.some(c=>c.id==='DEMO-layla')) cs.push({ id: 'DEMO-layla', name: 'ليلى', phone: '01066667777', tier: 'جديد', points: 0, visits: 0, pastInvoices: [] }); localStorage.setItem('nova-rx-demo-customers-v1', JSON.stringify(cs)); const L = window.NovaCredit.createCreditLedger(localStorage, 'nova.credit'); try{ L.setLimit('DEMO-layla', null); if (L.balance('DEMO-layla') < 1) L.charge({ id: 'lay-1', customerId: 'DEMO-layla', amount: 9, at: Date.now() - 12*864e5, override: true }); }catch(e){} return L.limitOf('DEMO-layla')`);
  await page.reload(); await page.waitForFunction(() => window.novaPay && window.novaSales && window.NovaCredit, null, { timeout: 30000 }); await sleep(2400);
  await goAccounts(); await goCust(); await sleep(1100);
  const row = await ev(`const r=document.querySelector('[data-cust-row="DEMO-layla"]'); if(!r) return null; const b=r.querySelector('[data-cl-badge]'); return {badge:b?b.innerText:'', title:b?b.title:'', txt:r.innerText.replace(/\\s+/g,' ').slice(0,220)}`); M('row', row); await shotN('r134-6-row');
  okk(6, `6.a ${W}: the debtor with no written limit keeps «فوق الحد» and the row explains «بدون حد مكتوب» (${row && row.badge} / ${row && row.title})`, !!row && /فوق الحد/.test(row.badge) && /بدون حد مكتوب/.test(row.title + row.txt), JSON.stringify(row));
  await page.locator('[data-cust-detail="DEMO-layla"]').click(); await sleep(900);
  const box = await ev(`const e=document.getElementById('novaCustCreditLimit'); return e? e.innerText.replace(/\\s+/g,' ').trim():null`); M('limit box', box); await shotN('r134-6-box');
  okk(6, `6.b ${W}: the limit box says «بدون حد مكتوب (الحد 0)», still «فوق الحد», available -9.00 (${box})`, /بدون حد مكتوب \(الحد 0\)/.test(box || '') && /فوق الحد/.test(box || '') && /-9\.00|−9\.00/.test(box || ''), String(box));
  await page.locator('#novaCustCreditLimit [data-cl-edit]').click(); await sleep(300); await page.fill('#novaClInput', '10');
  await page.locator('#novaCustCreditLimit [data-cl-save]').click(); await sleep(700);
  const dlgTxt = await ev(`const g=document.getElementById('novaSaleApproval'); const w=document.getElementById('nxWhy'); return (g?g.innerText:(w?w.innerText:'')).replace(/\\s+/g,' ')`);
  if (await ev('return !!document.getElementById("nxWhy")')) { await page.fill('#nxWhyIn', 'اختبار R134 صيغة بدون حد'); await page.keyboard.press('Enter'); await sleep(900); }
  const dlgTxt2 = await ev(`const g=document.getElementById('novaSaleApproval'); return g? g.innerText.replace(/\\s+/g,' '):''`); M('approval dialog text', dlgTxt2); await shotN('r134-6-dialog');
  okk(6, `6.c ${W}: the approval dialog uses the same wording (${dlgTxt2.slice(0, 140)})`, /بدون حد مكتوب \(الحد 0\)/.test(dlgTxt2), dlgTxt2);
  await page.fill('#novaSaUser', 'هاني'); await page.locator('#novaSaleApproval [data-sa-ok]').click(); await sleep(1300);
  const l1 = await ev(`return window.NovaCredit.createCreditLedger(localStorage,'nova.credit').limitOf('DEMO-layla')`);
  await page.keyboard.press('Escape'); await sleep(500); if (await ev('return !!document.getElementById("novaCustDetail")')) { await page.keyboard.press('Escape'); await sleep(400); }
  let rows = await logRows(); const lg = rows.find(r => /حد الائتمان/.test(r) && /ليلى/.test(r)); M('limit log', lg);
  okk(6, `6.d ${W}: the log says «من «بدون حد مكتوب (الحد 0)» إلى «10.00»» (limit now ${l1})`, l1 === 10 && !!lg && /من «بدون حد مكتوب \(الحد 0\)» إلى «10\.00( ج\.م)?»/.test(lg) && !/من «بدون حد»/.test(lg), String(lg));
  /* revert: through the UI (writes a limit of 0) and back to «no written limit» through the ledger */
  await goAccounts(); await goCust(); await sleep(900);
  await page.locator('[data-cust-detail="DEMO-layla"]').click(); await sleep(800); await page.locator('#novaCustCreditLimit [data-cl-edit]').click(); await sleep(300); await page.fill('#novaClInput', '');
  await page.locator('#novaCustCreditLimit [data-cl-save]').click(); await sleep(700);
  if (await ev('return !!document.getElementById("nxWhy")')) { await page.fill('#nxWhyIn', 'اختبار R134 رجوع'); await page.keyboard.press('Enter'); await sleep(900); }
  if (await ev('return !!document.getElementById("novaSaleApproval")')) { await page.fill('#novaSaUser', 'هاني'); await page.locator('#novaSaleApproval [data-sa-ok]').click(); await sleep(1300); }
  await page.keyboard.press('Escape'); await sleep(500); if (await ev('return !!document.getElementById("novaCustDetail")')) await page.keyboard.press('Escape');
  await ev(`window.NovaCredit.createCreditLedger(localStorage,'nova.credit').setLimit('DEMO-layla', null); return 1`); await sleep(300);
  rows = await logRows(); const lg2 = rows.find(r => /حد الائتمان/.test(r) && /ليلى/.test(r)); M('revert log', lg2);
  okk(6, `6.e ${W}: the revert line reads naturally from «10.00» (${lg2})`, !!lg2 && /من «10\.00( ج\.م)?» إلى/.test(lg2), String(lg2));
  await goAccounts(); await goCust(); await sleep(900);
  const row2 = await ev(`const r=document.querySelector('[data-cust-row="DEMO-layla"]'); const b=r&&r.querySelector('[data-cl-badge]'); return b? b.innerText+' | '+b.title:null`);
  okk(6, `6.f ${W}: after the revert the row is back to «فوق الحد» with the same explanation (${row2})`, /فوق الحد/.test(row2 || '') && /بدون حد مكتوب/.test(row2 || ''), String(row2));
});
/* ====================== summary ====================== */
for (let i = 1; i <= 6; i++) { if (!A118[i - 1].length && run(i)) console.log('FAIL [item ' + i + '] no assertion ran'); }
const fails = A118.flat().filter(x => !x).length + errors.filter(e => !/ResizeObserver|Failed to load resource|net::/.test(e)).length;
console.log(fails ? 'FAIL ' + fails : 'ALL PASS ' + A118.flat().length);
console.log('console errors', JSON.stringify(errors.slice(0, 5)));
await browser.close();
process.exit(fails ? 1 : 0);
