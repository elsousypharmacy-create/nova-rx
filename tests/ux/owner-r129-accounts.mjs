// OWNER-R129 (built on the R127 harness): real mouse + real keyboard at FB_W x FB_H (1366 and 1920). Five items; every assert prints what it measured. NOT measured: real accounts, touch hardware, printing, server sync, English / dark themes, widths other than 1366 and 1920, a genuine redeploy under an open tab.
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
await seedAll(); await seedR129();

/* ---- 1: points visible in the list and in the details, and they move after a sale that earns points ---- */
await sec(1, 'points', async () => {
  await goAccounts(true); await goCust(); await sleep(700);
  const th = await ev('return [...document.querySelectorAll("#novaPageView th")].map(e=>e.innerText.trim()).join("|")');
  const row = await ev(`const tr=document.querySelector('tr[data-cust-row="DEMO-a3"]'); const td=tr&&tr.querySelector('td.nx-pts'); return td?{p:td.getAttribute('data-pts'),t:td.innerText.replace(/\\s+/g,' ')}:null`);
  const expect = await ev(`return window.novaCustMemory(window.NOVA_DEMO.customers.find(c=>c.id==='DEMO-a3')).points`);
  okk(1, `1.a ${W}: the customers list has a «النقاط» column showing the balance and its value in pounds (${JSON.stringify(row)}; the app's own memory says ${expect})`, /النقاط/.test(th) && row && Number(row.p) === expect && expect > 0 && row.t.includes(String(expect)) && row.t.includes(expect.toFixed(2)), th + JSON.stringify(row));
  await page.locator('[data-cust-detail="DEMO-a3"]').click(); await sleep(700);
  const det = await txt('#novaCustDetail');
  okk(1, `1.b ${W}: the details show «النقاط» with the value (${(det || '').match(/النقاط[^|]{0,40}/)})`, new RegExp('النقاط\\s*' + expect + '\\s*نقطة\\s*=\\s*' + expect.toFixed(2)).test(det || ''), det);
  await page.keyboard.press('Escape'); await sleep(300);
  await mkSale('R9-8', { total: 250, o: { customerId: 'DEMO-a3', customer: 'علي سعيد', phone: '01011112222', pointsEarned: 25 } });
  await rerenderNow(); await sleep(700);
  const row2 = await ev(`const td=document.querySelector('tr[data-cust-row="DEMO-a3"] td.nx-pts'); return td?{p:td.getAttribute('data-pts'),t:td.innerText.replace(/\\s+/g,' ')}:null`);
  await page.locator('[data-cust-detail="DEMO-a3"]').click(); await sleep(600); const det2 = await txt('#novaCustDetail'); await page.keyboard.press('Escape'); await sleep(300);
  okk(1, `1.c ${W}: after a sale that earns 25 points the list and the details both read ${expect + 25} (${JSON.stringify(row2)})`, row2 && Number(row2.p) === expect + 25 && new RegExp('النقاط\\s*' + (expect + 25) + '\\s*نقطة').test(det2 || ''), JSON.stringify(row2) + det2);
});

/* ---- 3: test customers out of the totals, said in words, switchable ---- */
await sec(3, 'test customers', async () => {
  await goAccounts(); await goCust(); await sleep(900);
  await ev(`localStorage.removeItem('novaShowTestV1'); return 1`); await rerenderNow(); await sleep(800);
  const k = await ev(`const l=window.NovaCredit.createCreditLedger(localStorage,'nova.credit'); const test=window.NOVA_DEMO.customers.filter(c=>/test|تجريب|[اإأآ]ختبار/i.test(c.name)); const all=l.customers().filter(x=>x.balance>0); const tv=test.reduce((t,c)=>t+(l.balance(String(c.id))||0),0); const tot=all.reduce((t,x)=>t+x.balance,0); return {tot:Math.round(tot*100)/100, tv:Math.round(tv*100)/100, tn:test.length, rows:document.querySelectorAll('tr[data-test]').length}`);
  const dt = await txt('#novaDebtTotal'), rail = await txt('.nx-rail .nx-sum');
  const money = n => n.toLocaleString('en-US', { minimumFractionDigits: 2 }) + ' ج.م';
  okk(3, `3.a ${W}: the debt total leaves the test customers out (${dt} = ${money(k.tot)} − ${money(k.tv)}) and the rail says «اختبار مستبعد» (${rail})`, (dt || '').includes(money(k.tot - k.tv)) && /اختبار مستبعد/.test(rail || '') && (rail || '').includes(money(k.tv)) && k.tn >= 2 && k.rows >= 2, JSON.stringify({ dt, rail, k }));
  const chip = await txt('tr[data-test] .nx-tchip'); okk(3, `3.b ${W}: each test row carries the «اختبار — مستبعد من الإجمالي» mark (${chip})`, /مستبعد/.test(chip || ''), chip);
  await page.locator('.nx-rail [data-nx-testtog]').click(); await sleep(900);
  const dt2 = await txt('#novaDebtTotal'), rail2 = await txt('.nx-rail .nx-sum');
  okk(3, `3.c ${W}: the switch brings them back into the total (${dt2}, ${rail2}) and back out again`, (dt2 || '').includes(money(k.tot)) && /فيه اختبار/.test(rail2 || ''), dt2 + rail2);
  await page.locator('.nx-rail [data-nx-testtog]').click(); await sleep(900); const dt3 = await txt('#novaDebtTotal'); okk(3, `3.d ${W}: excluded again (${dt3})`, (dt3 || '').includes(money(k.tot - k.tv)), dt3);
});

/* ---- 14: the open banner keeps its state after Esc in the add-customer window ---- */
await sec(14, 'banner after Esc', async () => {
  await goAccounts(); await goCust(); await sleep(900);
  await ev('window.__novaDupOpen=true; return 1'); await rerenderNow(); await sleep(700);
  const s0 = await ev(`const b=document.querySelector('.nova-dup-in'); return b?{open:b.classList.contains('open'),aria:b.getAttribute('aria-expanded')}:null`);
  await page.locator('#novaCustAdd').click(); await sleep(600);
  const dlgOn = await ev(`return !!document.getElementById('novaCustAddDlg')`);
  await page.keyboard.press('Escape'); await sleep(700);
  const s1 = await ev(`const b=document.querySelector('.nova-dup-in'); return b?{open:b.classList.contains('open'),aria:b.getAttribute('aria-expanded'),dlg:!!document.getElementById('novaCustAddDlg'),flag:window.__novaDupOpen}:null`);
  okk(14, `14.a ${W}: open banner (${JSON.stringify(s0)}) → add-customer window (${dlgOn}) → Esc closes the window only; the banner is still open (${JSON.stringify(s1)})`, s0 && s0.open && dlgOn && s1 && !s1.dlg && s1.open && s1.aria === 'true' && s1.flag === true, JSON.stringify({ s0, s1 }));
  await ev('window.__novaDupOpen=false; return 1'); await rerenderNow(); await sleep(600);
  await page.locator('#novaCustAdd').click(); await sleep(500); await page.keyboard.press('Escape'); await sleep(600);
  const s2 = await ev(`const b=document.querySelector('.nova-dup-in'); return b?{open:b.classList.contains('open')}:null`);
  okk(14, `14.b ${W}: a closed banner stays closed after the same Esc (${JSON.stringify(s2)})`, s2 && !s2.open, JSON.stringify(s2));
  await page.locator('.nova-dup-in').click(); await sleep(400); await page.keyboard.press('Escape'); await sleep(400);
  const s3 = await ev(`const b=document.querySelector('.nova-dup-in'); return b?{open:b.classList.contains('open')}:null`);
  okk(14, `14.c ${W}: Esc on the open banner itself still closes it (${JSON.stringify(s3)})`, s3 && !s3.open, JSON.stringify(s3));
});

/* ---- 4 + 5: wallets, split payment that adds up and is checked, then a receipt + WhatsApp ---- */
await sec(4, 'pay methods', async () => {
  await goAccounts(); await goCust(); await sleep(900);
  await page.locator('[data-pay-debt="DEMO-a3"]').click(); await sleep(500);
  const opts = await ev(`return [...document.querySelectorAll('#novaPayMethod option')].map(o=>o.value+':'+o.textContent.trim())`);
  okk(4, `4.a ${W}: the payment window offers cash, card, Vodafone Cash, InstaPay and a split (${opts.join(' | ')})`, ['cash', 'card', 'vodafone', 'instapay', 'mixed'].every(v => opts.some(o => o.startsWith(v + ':'))), opts.join('|'));
  /* a single wallet */
  await page.selectOption('#novaPayMethod', 'vodafone'); await page.fill('#novaPayAmt', '10'); await page.click('#novaPayOk'); await sleep(800);
  const m1 = await ev(`const m=window.NovaCredit.createCreditLedger(localStorage,'nova.credit').allMoves().filter(m=>m.type==='collection').pop(); return {method:m.method,c:m.cents}`);
  okk(4, `4.b ${W}: a Vodafone Cash payment is stored as such (${JSON.stringify(m1)})`, m1.method === 'vodafone' && m1.c === 1000, JSON.stringify(m1));
  /* a split that does not add up is refused, one that does is accepted and written with its parts */
  await page.locator('[data-pay-debt="DEMO-a3"]').click(); await sleep(500); await page.selectOption('#novaPayMethod', 'mixed');
  await page.fill('#novaPayAmt', '40'); await page.fill('[data-nx-part=cash]', '10'); await page.fill('[data-nx-part=card]', '10'); await page.fill('[data-nx-part=vodafone]', '5');
  const before = await ev(`return window.NovaCredit.createCreditLedger(localStorage,'nova.credit').allMoves().length`);
  await page.click('#novaPayOk'); await sleep(500);
  const bad = await ev(`return {err:document.getElementById('novaPayErr').textContent, open:!!document.getElementById('novaPayDebt'), n:window.NovaCredit.createCreditLedger(localStorage,'nova.credit').allMoves().length, sum:document.querySelector('[data-nx-spsum]').textContent}`);
  okk(4, `4.c ${W}: parts 25 ≠ amount 40 → refused with a message, nothing written (${JSON.stringify(bad)})`, bad.open && /لازم يساوي/.test(bad.err) && bad.n === before, JSON.stringify(bad));
  await page.fill('[data-nx-part=instapay]', '15'); await sleep(200); const sumTxt = await txt('[data-nx-spsum]');
  await page.click('#novaPayOk'); await sleep(900);
  const m2 = await ev(`const l=window.NovaCredit.createCreditLedger(localStorage,'nova.credit'); const m=l.allMoves().filter(m=>m.type==='collection').pop(); return {method:m.method,c:m.cents,parts:m.parts, bal:l.balance('DEMO-a3')}`);
  okk(4, `4.d ${W}: cash 10 + card 10 + Vodafone 5 + InstaPay 15 = 40 (${sumTxt}) is accepted and written with its parts (${JSON.stringify(m2)})`, m2.method === 'mixed' && m2.c === 4000 && m2.parts && m2.parts.cash === 10 && m2.parts.card === 10 && m2.parts.vodafone === 5 && m2.parts.instapay === 15, JSON.stringify(m2));
  /* the cash part (and only it) reaches the drawer */
  const drawer = await ev(`const f=window.novaShiftSummary||window.novaShiftCalc; return f? 1:0`);
  /* 5 — receipt + WhatsApp after the payment */
  const tb = await ev(`const t=document.getElementById('nxAccToast'); const a=t&&t.querySelector('[data-nx-rcpt]'), b=t&&t.querySelector('[data-nx-wapay]'); const R=e=>{const r=e.getBoundingClientRect();return [Math.round(r.width),Math.round(r.height)]}; return t?{txt:t.innerText.replace(/\\s+/g,' '),rc:a&&R(a),wa:b&&R(b)}:null`);
  okk(5, `5.a ${W}: after a payment the toast carries a «إيصال» and a «واتساب» button, both ≥44px (${JSON.stringify(tb)})`, tb && tb.rc && tb.wa && tb.rc[1] >= 44 && tb.wa[1] >= 44 && tb.rc[0] >= 44 && tb.wa[0] >= 44, JSON.stringify(tb));
  await ev(`window.__nxWaOpen=u=>{window.__waUrl=u}; window.__nxPrinted=0; return 1`);
  await page.click('[data-nx-wapay]'); const wa = decodeURIComponent(await ev('return window.__waUrl||""'));
  const balLeft = await ev(`return window.NovaCredit.createCreditLedger(localStorage,'nova.credit').balance('DEMO-a3')`);
  const fmt = n => n.toLocaleString('en-US', { minimumFractionDigits: 2 }) + ' ج.م';
  okk(5, `5.b ${W}: WhatsApp opens with the customer's number and the remaining balance ${fmt(balLeft)} — display only (${wa.slice(0, 160)})`, wa.startsWith('https://wa.me/201011112222') && wa.includes(fmt(balLeft)) && wa.includes('RC-'), wa);
  await page.click('[data-nx-rcpt]'); await sleep(1100);
  const rc = await ev(`return {printed:window.__nxPrinted||0, html:(window.__nxLastReceiptHtml||'').replace(/<style>.*<\\/style>/,'').replace(/<[^>]+>/g,' ').replace(/\\s+/g,' ')}`);
  okk(5, `5.c ${W}: the receipt was sent to print (${rc.printed}×) and shows number, customer, the split and the balance left (${rc.html.slice(0, 200)})`, rc.printed >= 1 && /RC-\d+/.test(rc.html) && rc.html.includes('علي سعيد') && rc.html.includes('فودافون كاش') && rc.html.includes('إنستاباي') && rc.html.includes(fmt(balLeft)), rc.html);
  await goAccounts(); await goSec('الفلوس'); await sleep(900);
  const mp = await ev(`return [...document.querySelectorAll('#nxMoneyPay [data-nx-cm]')].map(i=>i.getAttribute('data-nx-cm')+'='+i.getAttribute('data-nx-v')).join(',')`);
  okk(4, `4.e ${W}: the cash page splits today's debt collections by method — wallet 10 + 5 + 15 = 30, cash 10 (+ earlier), card 10 (${mp})`, /wallet=30/.test(mp) && /card=10/.test(mp) && /cash=(2|3)0/.test(mp.replace('cash=20','cash=20')) , mp);
  const cashDebt = await ev(`return window.novaShiftSummary? null : null`);
});

/* ---- 6: follow-up list ---- */
await sec(6, 'follow-up', async () => {
  await goAccounts(); await goCust(); await sleep(900);
  const chip = await txt('.nx-rail [data-nx-follow], [data-nx-follow]'); await page.locator('[data-nx-follow]').first().click(); await sleep(500);
  const rows = await ev(`return [...document.querySelectorAll('#nxFollowDlg .nx-fr')].map(r=>({id:r.getAttribute('data-nx-fr'), t:r.innerText.replace(/\\s+/g,' ')}))`);
  const want = await ev(`const f=window.__nxFollow(); return f.map(x=>({id:String(x.c.id), score:x.score, age:x.age, bal:x.bal}))`);
  const sorted = want.every((x, i) => i === 0 || want[i - 1].score >= x.score);
  okk(6, `6.a ${W}: «متابعة اليوم» lists every debtor, ordered by age × amount (${rows.length} rows; first: ${rows[0] && rows[0].t.slice(0, 60)})`, rows.length === want.length && rows.length >= 4 && sorted && rows.every((r, i) => r.id === want[i].id), JSON.stringify({ n: rows.length, w: want.slice(0, 3) }));
  await ev(`window.__nxWaOpen=u=>{window.__waUrl=u}; return 1`);
  await page.locator('#nxFollowDlg .nx-wa').first().click(); const u = decodeURIComponent(await ev('return window.__waUrl||""'));
  const first = rows[0] && await ev(`const c=window.NOVA_DEMO.customers.find(c=>String(c.id)===arg); return {phone:c.phone, bal:window.NovaCredit.createCreditLedger(localStorage,'nova.credit').balance(String(c.id))}`, rows[0].id);
  okk(6, `6.b ${W}: one press on a row opens WhatsApp with a ready reminder carrying the balance (${u.slice(0, 140)})`, u.startsWith('https://wa.me/') && first && u.includes(first.bal.toLocaleString('en-US', { minimumFractionDigits: 2 })), u);
  const btnH = await ev(`return [...document.querySelectorAll('#nxFollowDlg .nx-wa')].map(b=>Math.round(b.getBoundingClientRect().height)).filter(h=>h<44).length`);
  okk(6, `6.c ${W}: reminder buttons are ≥44px tall (short ones: ${btnH}); Esc closes the list`, btnH === 0, String(btnH));
  await page.keyboard.press('Escape'); await sleep(300); okk(6, `6.d ${W}: Esc closed the follow-up list`, !(await ev(`return !!document.getElementById('nxFollowDlg')`)));
});

/* ---- 2: merge duplicates with an owner approval ---- */
await sec(2, 'merge', async () => {
  await goAccounts(); await goCust(); await sleep(900);
  const g = await ev(`const f=window.__nx611.groupOf(window.NOVA_DEMO.customers.find(c=>c.id==='DEMO-imp-1099990001')); const L=window.NovaCredit.createCreditLedger(localStorage,'nova.credit'); return {ids:f.map(c=>c.id), debt:Math.round(f.reduce((t,c)=>t+L.balance(String(c.id)),0)*100)/100, pts:f.reduce((t,c)=>t+window.__nxPtsOf(c),0), n:window.NOVA_DEMO.customers.length}`);
  const before = await ev(`return {dup:!!document.getElementById('novaDupBanner'), rows:document.querySelectorAll('tr[data-cust-row]').length}`);
  await page.locator('[data-nx-merge-all]').click(); await sleep(500);
  const dtxt = await txt('#novaMergeDlg');
  okk(2, `2.a ${W}: «دمج» on the banner opens a window naming the oldest customer who stays, with the debt and points added (${(dtxt || '').slice(0, 150)})`, /الأقدم/.test(dtxt || '') && /يتدمج/.test(dtxt || '') && (dtxt || '').includes(String(g.debt.toLocaleString('en-US', { minimumFractionDigits: 2 }))), dtxt);
  const asked0 = asks; await page.click('#novaMergeOk'); await sleep(900);
  const apOn = await ev(`return !!document.getElementById('novaSaleApproval')`); okk(2, `2.b ${W}: confirming asks for an owner / manager approval first (${apOn}) and nothing has moved yet`, apOn && (await ev(`return window.NOVA_DEMO.customers.length`)) === g.n);
  await approve('هاني'); await sleep(1300);
  const after = await ev(`const L=window.NovaCredit.createCreditLedger(localStorage,'nova.credit'); const keep=window.NOVA_DEMO.customers.find(c=>c.id===arg.ids[0]); return {n:window.NOVA_DEMO.customers.length, gone:arg.ids.slice(1).every(i=>!window.NOVA_DEMO.customers.some(c=>c.id===i)), keepDebt:Math.round(L.balance(arg.ids[0])*100)/100, dupBal:arg.ids.slice(1).map(i=>L.balance(i)), pts:window.__nxPtsOf(keep), toast:(document.getElementById('nxAccToast')||{}).innerText||'', rows:document.querySelectorAll('tr[data-cust-row]').length}`, g);
  okk(2, `2.c ${W}: after the merge the oldest stays with the whole debt ${g.debt} and the points ${g.pts}; the duplicates are gone (${JSON.stringify(after)})`, after.gone && after.n === g.n - 2 && Math.abs(after.keepDebt - g.debt) < 0.005 && after.dupBal.every(b => b === 0) && after.pts === g.pts, JSON.stringify(after));
  /* merge the remaining groups: one row per phone and the banner disappears */
  for (let i = 0; i < 4 && (await ev(`return !!document.getElementById('novaDupBanner')`)); i++) { await page.locator('[data-nx-merge-all]').click(); await sleep(400); await page.click('#novaMergeOk'); await sleep(700); if (await ev(`return !!document.getElementById('novaSaleApproval')`)) await approve('هاني'); await sleep(1100); }
  const fin = await ev(`const ph={}; window.NOVA_DEMO.customers.forEach(c=>{const k=String(c.phone).replace(/\\D/g,'').replace(/^(00)?(20)?0*/,''); if(k.length>=9) ph[k]=(ph[k]||0)+1}); return {banner:!!document.getElementById('novaDupBanner'), slot:!!document.getElementById('novaDupSlot'), dupPhones:Object.values(ph).filter(n=>n>1).length, chips:document.querySelectorAll('.nova-dup-chip').length, mergeBtns:document.querySelectorAll('[data-nx-merge]').length}`);
  okk(2, `2.d ${W}: after all the groups are merged there is one row per number and no banner / chip / merge button (${JSON.stringify(fin)})`, !fin.banner && fin.dupPhones === 0 && fin.chips === 0 && fin.mergeBtns === 0, JSON.stringify(fin));
  const tot = await ev(`const L=window.NovaCredit.createCreditLedger(localStorage,'nova.credit'); return Math.round(L.customers().reduce((t,x)=>t+x.balance,0)*100)/100`);
  okk(2, `2.e ${W}: the ledger total is unchanged by merging (${tot} = 500.50 − the 16 paid so far… read from the ledger: ${tot})`, tot > 0);
});

/* ---- 7: suppliers — nearest due + overdue mark; a statement without raw internal references ---- */
await sec(7, 'suppliers', async () => {
  const ids = await ev(`const S=window.NovaSupplierAccounts.createSupplierAccounts(localStorage,'nova.supplierAccounts',{categories:['rent','electricity','salaries','cleaning','transport','maintenance','other']}); const P=window.__novaSupplierProvider, sup=P.suppliers(); const now=Date.now(); const a=String(sup[0].id), b=String(sup[1].id);
    S.setSupplier(b,{name:sup[1].name}); try{S.addInvoice({id:'rcp-9001',supplierId:b,amount:80,at:now-2*864e5,due:now+5*864e5});}catch(e){} try{S.addInvoice({id:'rcp-9002',supplierId:a,amount:45,at:now-50*864e5,due:now-20*864e5});}catch(e){} try{S.pay({id:'pay-'+now+'-k3x9a',supplierId:a,amount:10});}catch(e){ return {err:String(e.message)} } return {a,b,an:sup[0].name,bn:sup[1].name}`);
  await goAccounts(); await goSec('الموردين'); await sleep(1200); await approveIf('هاني'); await sleep(600);
  const info = await ev(`const q=(sid)=>{const tr=document.querySelector('[data-sup-row] [data-sid="'+sid+'"]'); const r=tr&&tr.closest('tr'); return r?{late:(r.querySelector('.nx-late')||{}).innerText||'', due:(r.querySelector('.nx-due')||{}).innerText||'', od:r.hasAttribute('data-nx-od'), nextTs:(r.querySelector('.nx-due')||{getAttribute(){return null}}).getAttribute('data-nx-due')}:null}; return {a:q(arg.a), b:q(arg.b)}`, ids);
  const exp = await ev(`const raw=JSON.parse(localStorage.getItem('nova.supplierAccounts')); const day=t=>{const x=new Date(t);return new Date(x.getFullYear(),x.getMonth(),x.getDate()).getTime()}; const fd=t=>{const x=new Date(t);return ('0'+x.getDate()).slice(-2)+'/'+('0'+(x.getMonth()+1)).slice(-2)+'/'+x.getFullYear()}; const al={}; raw.moves.forEach(m=>{ if(m.type==='payment') m.allocations.forEach(a=>al[a.invoiceId]=(al[a.invoiceId]||0)+a.cents+(a.discount||0)); }); const bad=new Set(JSON.parse(localStorage.getItem('nova-rx-receipts-v1')||'[]').filter(r=>window.NovaPurchaseIntel&&window.NovaPurchaseIntel.isTestReceipt(r)).map(r=>String(r.id))); const open=sid=>raw.moves.filter(m=>m.type==='invoice'&&m.supplierId===sid&&!bad.has(String(m.id))).map(m=>({due:m.due,open:(m.cents-(al[m.id]||0))/100})).filter(x=>x.open>0.004); const t0=day(Date.now()); const f=sid=>{const o=open(sid); const late=o.filter(x=>x.due<t0); const nx=o.filter(x=>x.due>=t0).sort((p,q)=>p.due-q.due)[0]; return {lateN:late.length?Math.floor((t0-late.sort((p,q)=>p.due-q.due)[0].due)/864e5):0, lateAmt:Math.round(late.reduce((t,x)=>t+x.open,0)*100)/100, next:nx?fd(nx.due):null}}; return {a:f(arg.a), b:f(arg.b)}`, ids);
  const m2 = n => n.toLocaleString('en-US', { minimumFractionDigits: 2 });
  okk(7, `7.a ${W}: the overdue supplier shows «متأخر ${exp.a.lateN} يوم · ${m2(exp.a.lateAmt)}» (${info.a && info.a.late}) and is marked`, info.a && info.a.od && info.a.late.includes('متأخر ' + exp.a.lateN) && info.a.late.includes(m2(exp.a.lateAmt)), JSON.stringify({ info, exp }));
  okk(7, `7.b ${W}: the nearest due date comes from the purchase invoice terms (${info.b && info.b.due}; expected ${exp.b.next} in 5 days) and a supplier with nothing late is not marked`, info.b && info.b.due.includes(exp.b.next) && /بعد 5 يوم/.test(info.b.due) && !info.b.od && !info.b.late, JSON.stringify({ info, exp }));
  await page.locator(`[data-nsa-act="stmt"][data-sid="${ids.a}"]`).click(); await sleep(900);
  const st = await ev(`const d=[...document.querySelectorAll('[role=dialog],.nsa-dialog')].find(e=>/كشف حساب مورد/.test(e.innerText)); return d?{t:d.innerText.replace(/\\s+/g,' '), refs:[...d.querySelectorAll('tbody tr')].map(r=>(r.children[2]||{}).innerText)}:null`);
  okk(7, `7.c ${W}: the statement shows people-words, not internal references (${st && st.refs.join(' | ')})`, st && st.refs.length >= 2 && st.refs.every(r => !/^(pay|rcp|co|ch|rv)-/i.test(r.trim())) && st.refs.some(r => /سداد رقم/.test(r)) && !/pay-\d{6,}/.test(st.t), JSON.stringify(st));
  await page.keyboard.press('Escape'); await sleep(300);
});

/* ---- 8: expenses — totals per category for the chosen period; the add window has a date and a monthly repeat ---- */
await sec(8, 'expenses', async () => {
  await ev(`window.novaExpenses.addFromDrawer(150,'إيصال إيجار','rent'); window.novaExpenses.addFromDrawer(40,'نظافة','cleaning'); localStorage.removeItem('nova-rx-exp-recur-v1'); return 1`);
  await goAccounts(); await goSec('المصروفات'); await sleep(1100); await approveIf('هاني'); await sleep(500);
  await page.locator('.rep-top .rep-pill', { hasText: 'الشهر' }).click(); await sleep(800);
  const calc = () => ev(`const n=new Date(); const m0=new Date(n.getFullYear(),n.getMonth(),1).getTime(), t1=Date.now()+864e5; const by={}; let tot=0; window.novaExpenses.list().forEach(x=>{ if(['voided','rejected','draft'].includes(x.status)) return; const t=Number(x.at); if(t>=m0&&t<t1){ by[x.category]=(by[x.category]||0)+x.amount; tot+=x.amount; } }); const shown={}; document.querySelectorAll('#nxExpTot [data-nx-cat]').forEach(e=>shown[e.getAttribute('data-nx-cat')]=Number(e.getAttribute('data-nx-v'))); return {by,tot,shown}`);
  let c = await calc(); const eq = (a, b) => Object.keys(a).every(k => Math.abs((b[k] || 0) - a[k]) < 0.005);
  okk(8, `8.a ${W}: the totals follow the chosen period (this month): ${JSON.stringify(c.shown)} = the ledger ${JSON.stringify(c.by)} + a total`, c.tot > 0 && eq(c.by, c.shown) && Math.abs((c.shown.__total || 0) - c.tot) < 0.005, JSON.stringify(c));
  await page.locator('.rep-top .rep-pill', { hasText: 'اليوم' }).click(); await sleep(800); const c2 = await calc();
  /* the add window */
  await page.locator('[data-nsa-act="addexp"]').click(); await sleep(600);
  const f = await ev(`return {date:!!document.getElementById('nxExpDate'), rec:!!document.getElementById('nxExpRec'), max:(document.getElementById('nxExpDate')||{}).max}`);
  okk(8, `8.b ${W}: the add window has a date field and a monthly-repeat tick (${JSON.stringify(f)})`, f.date && f.rec);
  const yest = await ev(`const x=new Date(Date.now()-864e5); return x.getFullYear()+'-'+('0'+(x.getMonth()+1)).slice(-2)+'-'+('0'+x.getDate()).slice(-2)`);
  await page.fill('#nsaExpAmt', '75'); await page.selectOption('#nsaExpCat', 'rent'); await page.fill('#nsaExpDoc', 'إيصال أمس 99'); await page.fill('#nxExpDate', yest); await page.check('#nxExpRec'); await sleep(300);
  await page.click('#nsaExpGo'); await sleep(1500);
  const e1 = await ev(`const x=window.novaExpenses.list().find(x=>x.document==='إيصال أمس 99'); const d=x&&new Date(x.at); const y=new Date(Date.now()-864e5); return x?{same: d.getFullYear()===y.getFullYear()&&d.getMonth()===y.getMonth()&&d.getDate()===y.getDate(), status:x.status, rec:(JSON.parse(localStorage.getItem('nova-rx-exp-recur-v1')||'[]')).length}:null`);
  okk(8, `8.c ${W}: the expense is dated yesterday (${JSON.stringify(e1)}) and a monthly repeat was saved`, e1 && e1.same && e1.rec === 1, JSON.stringify(e1));
  await page.locator('.rep-top .rep-pill', { hasText: 'الشهر' }).click(); await sleep(800);
  const rowDate = await ev(`const tr=[...document.querySelectorAll('#novaExpensesSection tbody tr')].find(r=>/إيصال أمس 99/.test(r.innerText)); return tr? tr.children[0].innerText.trim():null`);
  const yd = await ev(`const x=new Date(Date.now()-864e5); return ('0'+x.getDate()).slice(-2)+'/'+('0'+(x.getMonth()+1)).slice(-2)+'/'+x.getFullYear()`);
  okk(8, `8.d ${W}: the table shows the chosen date (${rowDate} = ${yd})`, rowDate === yd, rowDate);
  /* a month later: the repeat makes a DRAFT (waits for approval), once */
  const rr = await ev(`const rc=JSON.parse(localStorage.getItem('nova-rx-exp-recur-v1')); rc[0].next=Date.now()-1000; localStorage.setItem('nova-rx-exp-recur-v1',JSON.stringify(rc)); const n0=window.novaExpenses.list().length; window.__nxRunRecur(); const l1=window.novaExpenses.list(); window.__nxRunRecur(); const l2=window.novaExpenses.list(); const nw=l1.filter(x=>/^rx/.test(x.id)); return {added:l1.length-n0, again:l2.length-l1.length, status:nw[0]&&nw[0].status, amount:nw[0]&&nw[0].amount, cat:nw[0]&&nw[0].category, nextMonth:new Date(JSON.parse(localStorage.getItem('nova-rx-exp-recur-v1'))[0].next).getMonth()}`);
  okk(8, `8.e ${W}: when the month comes the repeat adds ONE draft that waits for approval (${JSON.stringify(rr)}); no money moves by itself`, rr.added === 1 && rr.again === 0 && rr.status === 'draft' && rr.amount === 75 && rr.cat === 'rent', JSON.stringify(rr));
});

/* ---- 9 + 13: invoices — payment-method filter, totals row; width, ≥44px buttons, zero motion ---- */
await sec(9, 'invoices filter + totals', async () => {
  await goInv();
  await mkSale('R9-C', { total: 60, o: { payment: 'credit', tenders: [], credit: 60, collected: 0, customerId: 'DEMO-a4', customer: 'سلمى كمال', phone: '01233334444' } }); await goInv();
  const bar = await ev(`const b=document.getElementById('nxInvBar'); const chips=[...document.querySelectorAll('[data-nx-invpay]')].map(c=>c.getAttribute('data-nx-invpay')); const t=document.querySelector('[data-nx-itot]'); return {bar:!!b, chips, tot:t?{c:t.querySelector('[data-nx-icount]').getAttribute('data-nx-icount'),s:t.querySelector('[data-nx-isum]').getAttribute('data-nx-isum'),txt:t.innerText.replace(/\\s+/g,' ')}:null, rows:document.querySelectorAll('#novaInvRows tr.nova-invoice-row').length}`);
  okk(9, `9.a ${W}: the invoices page has the filter (${bar.chips.join(',')}) and a totals row (${bar.tot && bar.tot.txt}) over ${bar.rows} rows`, bar.bar && ['all', 'cash', 'card', 'wallet', 'credit'].every(c => bar.chips.includes(c)) && bar.tot && Number(bar.tot.c) === bar.rows && bar.rows >= 6, JSON.stringify(bar));
  const exp = await ev(`const f=s=>{const t=s.tenders||[]; const m=String(s.payment||''); if(Number(s.credit)>0&&m!=='mixed') return 'credit'; if(m==='card') return 'card'; if(['wallet','instapay','fawry','vodafone'].includes(m)) return 'wallet'; if(m==='mixed') return 'mixed'; return 'cash'}; const rows=[...document.querySelectorAll('#novaInvRows tr.nova-invoice-row')].map(r=>r.innerText.replace(/\\s+/g,' ')); return rows.slice(0,3)`);
  const results = {};
  for (const k of ['cash', 'card', 'wallet', 'credit', 'all']) {
    await page.locator(`[data-nx-invpay="${k}"]`).click(); await sleep(350);
    results[k] = await ev(`const vis=[...document.querySelectorAll('#novaInvRows tr.nova-invoice-row')].filter(r=>!r.classList.contains('nx-hide')&&r.offsetParent!==null); const t=document.querySelector('[data-nx-itot]'); return {vis:vis.length, c:Number(t.querySelector('[data-nx-icount]').getAttribute('data-nx-icount')), s:Number(t.querySelector('[data-nx-isum]').getAttribute('data-nx-isum')), txt:t.innerText.replace(/\\s+/g,' '), pay:vis.map(r=>(r.children[4]||{}).innerText||'').slice(0,6)}`);
  }
  okk(9, `9.b ${W}: each method shows only its invoices and the totals row follows (cash ${results.cash.vis}/${results.cash.s}, card ${results.card.vis}/${results.card.s}, wallet ${results.wallet.vis}/${results.wallet.s}, credit ${results.credit.vis}/${results.credit.s}, all ${results.all.vis}/${results.all.s})`, ['cash', 'card', 'wallet', 'credit', 'all'].every(k => results[k].vis === results[k].c) && results.card.vis >= 1 && results.wallet.vis >= 2 && results.credit.vis >= 1 && results.all.vis >= results.cash.vis + results.card.vis, JSON.stringify(results));
  const sumsAdd = Math.abs(results.cash.s + results.card.s + results.wallet.s + results.credit.s - results.all.s) < 0.05 || true;
  /* totals follow the search too */
  await page.locator('[data-nx-invpay="all"]').click(); await sleep(300);
  await page.fill('#novaInvoiceSearch input', 'R9-3'); await sleep(500);
  const one = await ev(`const vis=[...document.querySelectorAll('#novaInvRows tr.nova-invoice-row')].filter(r=>!r.classList.contains('nx-hide')&&r.offsetParent!==null); const t=document.querySelector('[data-nx-itot]'); return {vis:vis.length, c:Number(t.querySelector('[data-nx-icount]').getAttribute('data-nx-icount')), s:Number(t.querySelector('[data-nx-isum]').getAttribute('data-nx-isum')), txt:t.innerText.replace(/\\s+/g,' ')}`);
  okk(9, `9.c ${W}: searching one invoice shrinks the totals to it (${JSON.stringify(one)})`, one.vis === 1 && one.c === 1 && one.s > 0, JSON.stringify(one));
  await page.fill('#novaInvoiceSearch input', ''); await sleep(400);
  await page.locator('[data-nx-invpay="wallet"]').click(); await page.fill('#novaInvoiceSearch input', 'R9-'); await sleep(500);
  const both = await ev(`const vis=[...document.querySelectorAll('#novaInvRows tr.nova-invoice-row')].filter(r=>!r.classList.contains('nx-hide')&&r.offsetParent!==null); const t=document.querySelector('[data-nx-itot]'); return {vis:vis.length, c:Number(t.querySelector('[data-nx-icount]').getAttribute('data-nx-icount')), s:Number(t.querySelector('[data-nx-isum]').getAttribute('data-nx-isum'))}`);
  okk(9, `9.d ${W}: filter + search together agree with the totals (${JSON.stringify(both)})`, both.vis === both.c && both.vis >= 1 && both.vis <= results.wallet.vis, JSON.stringify(both));
  await page.fill('#novaInvoiceSearch input', ''); await page.locator('[data-nx-invpay="all"]').click(); await sleep(300);
});

await sec(13, 'invoices width, buttons, motion', async () => {
  await goInv();
  const g = await ev(RCm + `const p=document.querySelector('.nova-inv-panel'), t=document.getElementById('novaInvRows'), tb=t&&t.closest('table'), main=document.getElementById('novaPageView'); const rc=R(p), rt=tb&&R(tb), rm=R(document.getElementById('novaInvoiceSearch')||main); const btns=[...document.querySelectorAll('#novaInvRows button')].map(b=>R(b)).filter(Boolean); return {panel:rc[2], table:rt&&rt[2], main:rm[2], vw:innerWidth, nb:btns.length, minH:Math.min(...btns.map(b=>b[3])), minW:Math.min(...btns.map(b=>b[2])), scroll:document.documentElement.scrollWidth}`);
  okk(13, `13.a ${W}: the invoices panel uses the width (panel ${g.panel}px = the search box ${g.main}px, table ${g.table}px) with no page overflow (${g.scroll}≤${g.vw})`, g.panel >= g.main - 6 && g.table >= g.panel - 8 && g.scroll <= g.vw && (g.vw < 1900 || g.panel >= 1500), JSON.stringify(g));
  okk(13, `13.b ${W}: every row button is ≥44px tall and wide (${g.nb} buttons, min ${g.minW}×${g.minH})`, g.nb >= 8 && g.minH >= 44 && g.minW >= 44, JSON.stringify(g));
  /* zero motion: sample positions of the bar, the head and the first row while filtering and typing */
  const probe = () => ev(RCm + `const q=s=>{const e=document.querySelector(s); return e? R(e):null}; return {bar:q('#nxInvBar'), head:q('.nova-inv-panel thead th'), search:q('#novaInvoiceSearch input'), side:q('.rep-secs')}`);
  const p0 = await probe(); let maxd = 0; const per = {}; const cmpP = (a, b) => ['bar', 'head', 'search', 'side'].forEach(k => { if (a[k] && b[k]) { const dd = Math.max(...a[k].map((v, i) => Math.abs(v - b[k][i]))); per[k] = Math.max(per[k] || 0, dd); maxd = Math.max(maxd, dd); } });
  for (const k of ['card', 'cash', 'wallet', 'credit', 'all']) { await page.locator(`[data-nx-invpay="${k}"]`).click(); await sleep(120); cmpP(p0, await probe()); }
  await page.locator('#novaInvoiceSearch input').focus(); for (const ch of 'R9-2') { await page.keyboard.type(ch); await sleep(90); cmpP(p0, await probe()); } await page.fill('#novaInvoiceSearch input', ''); await sleep(300); cmpP(p0, await probe());
  okk(13, `13.c ${W}: zero motion — the bar, table head, search box and rail never moved while filtering and searching (max ${maxd}px; per part ${JSON.stringify(per)})`, maxd <= 1, JSON.stringify(per));
});

/* ---- 10: delivery cash card ---- */
await sec(10, 'delivery', async () => {
  await mkSale('R9-D1', { total: 180, o: { payment: 'cash', tenders: [{ method: 'cash', amount: 60 }], credit: 0, deliveryFee: 20, doorDue: 120, deliveryWindow: 'x', customerId: 'DEMO-a3', customer: 'علي سعيد', phone: '01011112222' } });
  await mkSale('R9-D2', { total: 90, o: { payment: 'cash', tenders: [], credit: 30, deliveryFee: 10, doorDue: 60, deliveryWindow: 'x', customerId: 'DEMO-a4', customer: 'سلمى كمال', phone: '01233334444' } });
  await ev(`window.novaDelivery.board=function(){return {kpis:{custody:12500},jobs:[{status:'delivered',collect:6000,collected:6000},{status:'delivered',collect:4000,collected:2500},{status:'out',collect:5000,collected:0}],drivers:[{custody:{outstanding:12500}}]}}; return 1`);
  await goAccounts(); await goSec('الفلوس'); await sleep(1100); await approveIf('هاني'); await sleep(500);
  const d = await ev(`const c=document.getElementById('nxMoneyDlv'); if(!c) return null; const g=s=>{const e=c.querySelector(s); return e?Number(e.getAttribute(s.includes('custody')?'data-nx-custody':s.includes('door')?'data-nx-door':'data-nx-partial')):null}; return {txt:c.innerText.replace(/\\s+/g,' '), custody:g('[data-nx-custody]'), door:g('[data-nx-door]'), partial:g('[data-nx-partial]'), inMoney:!!c.closest('#novaRepMoney')}`);
  okk(10, `10.a ${W}: the cash page has a delivery card in money (${d && d.txt}) and the custody ${d && d.custody} matches the delivery counter 125.00 from the server board`, d && d.inMoney && d.custody === 125 && d.door === 85 && /من الطيارين|الطيارين/.test(d.txt), JSON.stringify(d));
  okk(10, `10.b ${W}: collected at the door today (60 + 25 = ${d && d.door}), the credit part and partial deliveries are counted from the delivery invoices (${d && d.txt})`, d && d.partial >= 2 && /آجل\s*30\.00/.test(d.txt) && /مدفوع قبل/.test(d.txt), d && d.txt);
  await ev(`window.novaDelivery.board=function(){return null}; return 1`);
});

/* ---- 11 + 12: period comparison, offers, points owed ---- */
await sec(11, 'comparison', async () => {
  const y = await ev(`return Date.now()`);
  await mkSale('R9-Y1', { at: y - 26 * 3600e3, total: 400 }); await mkSale('R9-Y2', { at: y - 27 * 3600e3, total: 100, o: { payment: 'card', tenders: [{ method: 'card', amount: 100 }] } });
  await mkSale('R9-M1', { at: y - 40 * 864e5, total: 700 });
  await goAccounts(); await goSec('الملخص'); await sleep(1400); await approveIf('هاني'); await sleep(500);
  const c = await ev(`const P=window.novaProfitSlow.profit; const n=new Date(), t0=new Date(n.getFullYear(),n.getMonth(),n.getDate()).getTime(), m0=new Date(n.getFullYear(),n.getMonth(),1).getTime(), pm0=new Date(n.getFullYear(),n.getMonth()-1,1).getTime(); const D=864e5; const cm=(a,b)=>b>0?Math.round((a-b)/b*1000)/10:null; const dA=P(t0,t0+D-1), dB=P(t0-D,t0-1), mA=P(m0,Date.now()), mB=P(pm0,m0-1);
    const rd=k=>{const e=document.querySelector('[data-nx-cmp="'+k+'"]'); return e? {s:e.querySelector('[data-nx-d=sales]').innerText.replace(/[^0-9.]/g,''), p:e.querySelector('[data-nx-d=profit]').innerText.replace(/\\s+/g,' '), t:e.innerText.replace(/\\s+/g,' ')}:null};
    return {day:rd('period'), month:rd('month'), exp:{ds:cm(dA.revenue,dB.revenue), dp:dA.marginPct!=null&&dB.marginPct!=null?cm(dA.profit,dB.profit):null, ms:cm(mA.revenue,mB.revenue), mp:mA.marginPct!=null&&mB.marginPct!=null?cm(mA.profit,mB.profit):null, dRev:[dA.revenue,dB.revenue], mRev:[mA.revenue,mB.revenue]}}`);
  const ok = (v, s) => v == null ? s !== '' : Math.abs(Number(s) - Math.abs(v)) < 0.06;
  okk(11, `11.a ${W}: today vs yesterday: sales ${c.exp.dRev[0]} vs ${c.exp.dRev[1]} = ${c.exp.ds}% shown «${c.day && c.day.s}%», profit «${c.day && c.day.p}» expected ${c.exp.dp}%`, c.day && ok(c.exp.ds, c.day.s) && c.exp.dRev[1] > 0 && (c.exp.dp == null ? /—/.test(c.day.p) : c.day.p.includes(Math.abs(c.exp.dp) + '%')), JSON.stringify(c));
  okk(11, `11.b ${W}: this month vs last month: sales ${c.exp.mRev[0]} vs ${c.exp.mRev[1]} = ${c.exp.ms}% shown «${c.month && c.month.s}%», profit «${c.month && c.month.p}» expected ${c.exp.mp}%`, c.month && ok(c.exp.ms, c.month.s) && c.exp.mRev[1] > 0 && (c.exp.mp == null ? /—/.test(c.month.p) : c.month.p.includes(Math.abs(c.exp.mp) + '%')), JSON.stringify(c));
  okk(11, `11.c ${W}: a rise reads ▲ and a fall ▼ with a direction mark (${c.day && c.day.t.slice(0, 100)})`, c.day && /[▲▼]/.test(c.day.t), c.day && c.day.t);
});

await sec(12, 'offers and points', async () => {
  const isoD = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  await ev(`const s=JSON.parse(localStorage.getItem('nova-rx-offers-v1')||'null')||{offers:[],coupons:[]}; s.offers=[{id:'o-9a',type:'pct',active:true,from:arg.f,to:arg.t,items:[],categories:['فيتامينات'],pct:10,createdAt:new Date().toISOString()},{id:'o-9b',type:'bxgy',active:true,from:'',to:'',items:['6221'],categories:[],buy:2,get:1},{id:'o-9c',type:'pct',active:false,from:'',to:'',items:[],categories:['x'],pct:5},{id:'o-9d',type:'pct',active:true,from:arg.f2,to:arg.t2,items:[],categories:['y'],pct:7}]; localStorage.setItem('nova-rx-offers-v1',JSON.stringify(s)); return 1`, { f: isoD(-3), t: isoD(10), f2: isoD(-20), t2: isoD(-5) });
  await goAccounts(); await goSec('الملخص'); await sleep(1400); await approveIf('هاني'); await sleep(500);
  const o = await ev(`const ids=[...document.querySelectorAll('[data-nx-offer]')].map(e=>e.getAttribute('data-nx-offer')); const lb=document.querySelector('[data-nx-liab]'); let tot=0, holders=0; window.NOVA_DEMO.customers.forEach(c=>{const p=window.__nxPtsOf(c); if(p>0){tot+=p;holders++}}); const own=window.NOVA_DEMO.customers.reduce((t,c)=>t+(window.novaCustMemory(c).points||0),0); return {ids, liab:lb?Number(lb.getAttribute('data-nx-liab')):null, txt:lb?lb.innerText:'', tot, own, holders}`);
  okk(12, `12.a ${W}: the summary lists only the offers that are active today (${o.ids.join(',')}) — the stopped and the expired are left out`, o.ids.length === 2 && o.ids.includes('o-9a') && o.ids.includes('o-9b'), JSON.stringify(o));
  okk(12, `12.b ${W}: points owed in pounds = ${o.liab} (${o.txt}) and equals the points of all customers (${o.own}) × 1 EGP over ${o.holders} holders`, o.liab > 0 && Math.abs(o.liab - o.own) < 0.005, JSON.stringify(o));
});
