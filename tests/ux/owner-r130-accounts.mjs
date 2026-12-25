// OWNER-R130 (built on the R129 harness): real mouse + real keyboard at FB_W x FB_H (1366 and 1920). Five items; every assert prints what it measured. NOT measured: real accounts, touch hardware, printing, server sync, English / dark themes, widths other than 1366 and 1920, a genuine redeploy under an open tab.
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

/* ====================== R130 sections ====================== */
const RAWRE = '\\b(?:pay|rev|rcp|rcv|inv|co|ch|po|exp|sret|crd|mv)-[A-Za-z0-9]';
const m2 = n => Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const EXPECT_BUILD = process.env.EXPECT_BUILD || '';

/* ---- C (3), unseeded: what the pharmacist sees on a fresh preview — the comparison and the offers/points are there, with explicit empty states ---- */
await sec(3, 'summary on empty data', async () => {
  await goAccounts(true); await goSec('الملخص'); await sleep(1500);
  const u = await ev(RCm + `const h=document.getElementById('nxSumR129'); if(!h) return null; const rg=R(h); const cells=[...h.querySelectorAll('[data-nx-cmp="period"] [data-nx-cell]')].map(c=>c.getAttribute('data-nx-cell')+':'+c.getAttribute('data-cur')+'/'+c.getAttribute('data-prev')+' '+c.querySelector('em').innerText.trim()); return {top:rg[1], h:rg[3], vh:innerHeight, cells, empty:!!h.querySelector('[data-nx-empty]'), offers:h.querySelector('[data-nx-offers]')?h.querySelector('[data-nx-offers]').getAttribute('data-nx-offers'):null, nooffer:!!h.querySelector('[data-nx-nooffer]'), pcard:h.querySelector('[data-nx-pcard]')?h.querySelector('[data-nx-pcard]').innerText.replace(/\\s+/g,' '):null, text:h.innerText.replace(/\\s+/g,' ').slice(0,400)}`);
  okk(3, `3.a ${W}: on a fresh preview the summary already shows the period comparison (${u && u.cells.join(' | ')}) with an explicit empty note (${u && u.empty}), the offers card (${u && (u.nooffer ? 'no active offers, said so' : u.offers)}) and the points card (${u && u.pcard})`, u && u.cells.length === 3 && u.empty && u.nooffer && /0\.00/.test(u.pcard || '') && /مفيش نقاط/.test(u.pcard || ''), JSON.stringify(u));
  okk(3, `3.b ${W}: it sits where the pharmacist looks — the comparison starts at y=${u && u.top}px of a ${u && u.vh}px screen, not below the fold`, u && u.top > 0 && u.top < u.vh - 140, JSON.stringify(u));
  await shotN('c-empty');
});

await seedAll(); await seedR129();
/* extra data of R130: Nova's phone example, a third test customer, a 5-day debt and an old one, many invoices of every method */
await ev(`const c=JSON.parse(localStorage.getItem('nova-rx-demo-customers-v1')); c.push({id:'DEMO-1700000000002-cc',name:'Test customer 3',phone:'01550000003',tier:'جديد',points:0,visits:0,pastInvoices:[]},{id:'DEMO-1700000000010-p1',name:'منى فتحي',phone:'01077776666',tier:'جديد',points:0,visits:0,pastInvoices:[]},{id:'DEMO-1700000000011-p2',name:'منى فتحى',phone:'1077776666',tier:'جديد',points:0,visits:0,pastInvoices:[],source:'import'},{id:'DEMO-r1',name:'عميل جديد خمس أيام',phone:'01222223333',tier:'جديد',points:0,visits:0,pastInvoices:[]}); localStorage.setItem('nova-rx-demo-customers-v1',JSON.stringify(c));
  const L=window.NovaCredit.createCreditLedger(localStorage,'nova.credit'); const D=864e5, t=Date.now();
  try{ L.charge({id:'t3-1',customerId:'DEMO-1700000000002-cc',amount:24.5}); }catch(e){}
  try{ L.charge({id:'five-1',customerId:'DEMO-r1',amount:80,at:t-5*D}); }catch(e){}
  try{ L.charge({id:'pm-1',customerId:'DEMO-1700000000010-p1',amount:30}); L.charge({id:'pm-2',customerId:'DEMO-1700000000011-p2',amount:10}); }catch(e){}
  return 1`);
await page.reload(); await page.waitForFunction(() => window.novaPay && window.novaSales && window.NovaCredit, null, { timeout: 30000 }); await sleep(2500);
/* 86 sales today: cash, card, wallet (vodafone), instapay, mixed (cash+card), credit — more than the 50 the list draws first */
await ev(`const now=Date.now(); const mk=(i,m,o)=>({ id:'R30-'+i, number:'R30-'+i, at:new Date(now-i*40e3).toISOString(), status:'final', payment:m, tenders:o.tenders, customer:o.customer||'', customerId:o.customerId||'', phone:'', credit:o.credit||0, collected:0, lines:[{name:'صنف '+i, barcode:'9900'+i, qty:1, price:o.total, lots:[{qty:1,cost:o.total*0.7}]}], total:o.total, subtotal:o.total });
  for(let i=1;i<=80;i++){ const k=i%8; let o; if(k===0||k===1||k===2||k===3) o={total:10+i,tenders:[{method:'cash',amount:10+i}]}; else if(k===4) o={total:20+i,tenders:[{method:'card',amount:20+i}]}; else if(k===5) o={total:15+i,tenders:[{method:'wallet',amount:15+i}]}; else if(k===6) o={total:12+i,tenders:[{method:'cash',amount:6},{method:'card',amount:6+i}]}; else o={total:30+i,tenders:[],credit:30+i,customerId:'DEMO-a4',customer:'سلمى كمال'}; window.novaSales.add(mk(i, k===5?'wallet':k===4?'card':k===6?'mixed':k===7?'credit':'cash', o),{skipSync:true}); }
  window.novaSales.add(mk(81,'instapay',{total:55,tenders:[{method:'instapay',amount:55}]}),{skipSync:true}); return 1`);

/* ---- A (1): no machine id on any Accounts screen; the reversal row reads like the others ---- */
await sec(1, 'raw refs', async () => {
  await goAccounts(); await goSec('الموردين'); await sleep(800);
  const sid = await ev(`const b=document.querySelector('[data-nsa-act="pay"][data-sid]'); return b? b.getAttribute('data-sid'):null`);
  await page.locator(`[data-nsa-act="pay"][data-sid="${sid}"]`).click(); await sleep(600);
  await page.fill('#nsaPayAmt', '7'); await page.fill('#nsaPayRef', ''); await page.click('[data-nsa-form] button[type=submit]'); await sleep(1100); await approveIf('هاني'); await sleep(600);
  const made = await ev(`const raw=JSON.parse(localStorage.getItem('nova.supplierAccounts')); const p=raw.moves.filter(m=>m.type==='payment').pop(); return p?{id:p.id,ref:p.ref}:null`);
  await page.keyboard.press('Control+z'); await sleep(1200);
  const rv = await ev(`const raw=JSON.parse(localStorage.getItem('nova.supplierAccounts')); const r=raw.moves.filter(m=>m.type==='reversal').pop(); return r?{id:r.id,target:r.target}:null`);
  okk(1, `1.a ${W}: made the case — a payment with a blank reference is stored as «${made && made.ref}» and its undo as «${rv && rv.id}» (the raw ids)`, made && /^pay-/.test(made.ref) && rv && /^rev-/.test(rv.id) && rv.target === made.id, JSON.stringify({ made, rv }));
  await page.locator(`[data-nsa-act="stmt"][data-sid="${sid}"]`).click(); await sleep(900);
  if (await page.locator('[data-nsa-fold-toggle]').count()) { await page.locator('[data-nsa-fold-toggle]').click(); await sleep(400); } /* R131: reversed pairs are folded by default; this check reads the reversal row, so it shows them */
  const st = await ev(`const dlg=[...document.querySelectorAll('[role=dialog],.nsa-dialog')].find(e=>/كشف حساب مورد/.test(e.innerText)); if(!dlg) return null; return {t:dlg.innerText.replace(/\\s+/g,' '), rows:[...dlg.querySelectorAll('tbody tr')].map(r=>[(r.children[1]||{}).innerText,(r.children[2]||{}).innerText])}`);
  const rawHit = new RegExp(RAWRE).test(st ? st.t : 'x');
  const payRows = st.rows.filter(r => /^سداد/.test(r[0]) ), revRow = st.rows.find(r => /^عكس/.test(r[0]));
  const nOf = s => (String(s).match(/رقم\s*(\d+)/) || [])[1];
  okk(1, `1.b ${W}: the statement has no pay-/rev- text; the reversal row reads «${revRow && revRow[0]}» | «${revRow && revRow[1]}» like the payment rows («${payRows.map(r => r[1]).join(' | ')}»)`, !rawHit && revRow && /^عكس حركة — سداد رقم \d+/.test(revRow[0]) && /^عكس رقم \d+$/.test(revRow[1].trim()) && payRows.length >= 1 && payRows.every(r => /^سداد رقم \d+$/.test(r[1].trim())) && payRows.some(r => nOf(r[1]) === nOf(revRow[0])), JSON.stringify(st));
  await page.keyboard.press('Escape'); await sleep(300);
  /* every Accounts screen + the activity log + customers + invoices, scanned for a machine id */
  const hits = {};
  for (const [lab, scan] of [['الملخص', 'sum'], ['المبيعات', 'sales'], ['الربح والراكد', 'profit'], ['قائمة الدخل', 'inc'], ['الفلوس', 'money'], ['المصروفات', 'exp'], ['الموردين', 'sup'], ['الاستلاف والتبديل', 'swap']]) { await goSec(lab); await approveIf('هاني'); await sleep(500); hits[scan] = await ev(`return document.getElementById('novaPageView').innerText.match(new RegExp(arg,'g'))`, RAWRE); }
  hits.body = await ev(`return document.body.innerText.match(new RegExp(arg,'g'))`, RAWRE); await goAccounts();
  await goCust(); hits.cust = await ev(`return document.getElementById('novaPageView').innerText.match(new RegExp(arg,'g'))`, RAWRE);
  await goInv(); hits.inv = await ev(`return document.getElementById('novaPageView').innerText.match(new RegExp(arg,'g'))`, RAWRE);
  okk(1, `1.c ${W}: no pay-/rev-/rcp- text on any Accounts screen (${JSON.stringify(hits)})`, Object.values(hits).every(v => !v), JSON.stringify(hits));
  await goAccounts(); await goSec('الموردين'); await ev(`window.__x1=1; return 1`);
  const direct = await ev(`const d=document.createElement('div'); d.setAttribute('role','dialog'); d.innerHTML='<h2>كشف حساب مورد</h2><table><tbody><tr><td>x</td><td>عكس حركة — سداد pay-1766000000000-k3x9a</td><td>rev-7</td></tr></tbody></table>'; document.body.appendChild(d); return new Promise(r=>setTimeout(()=>{ const t=d.innerText; d.remove(); r(t.replace(/\\s+/g,' ')); },300))`);
  okk(1, `1.d ${W}: even a raw id that gets past a screen is caught at the glass (${direct})`, !new RegExp(RAWRE).test(direct) && /سداد/.test(direct), direct);
});

/* ---- B (2): test customers out of the owed money everywhere; the real number is the headline ---- */
await sec(2, 'test debt out', async () => {
  await ev(`localStorage.removeItem('novaShowTestV1'); return 1`); await goAccounts(); await goSec('الفلوس'); await sleep(1200);
  const k = await ev(`const L=window.NovaCredit.createCreditLedger(localStorage,'nova.credit'); const isT=c=>c.isTest===true||c.test===true||/test|تجريب|[اإأآ]ختبار/i.test(c.name); const tid=new Set(window.NOVA_DEMO.customers.filter(isT).map(c=>String(c.id))); let real=0,test=0; L.customers().forEach(x=>{ if(tid.has(String(x.customerId))) test+=x.balance; else real+=x.balance; }); return {real:Math.round(real*100)/100, test:Math.round(test*100)/100}`);
  const card = await ev(`const c=[...document.querySelectorAll('#novaRepMoney .rep-mc')].find(e=>/الآجل برا|الأجل برا/.test(e.innerText)); if(!c) return null; const n=c.querySelector('[data-nx-testnote]'); return {big:c.querySelector('b').innerText.trim(), note:n?n.innerText:'', nv:n?Number(n.getAttribute('data-nx-v')):null}`);
  okk(2, `2.a ${W}: the cash page headline «آجل برا» is the REAL ${m2(k.real)} (shows ${card && card.big}); the test part ${m2(k.test)} is named beside it («${card && card.note}»)`, card && card.big.includes(m2(k.real)) && !card.big.includes(m2(k.real + k.test)) && k.test > 60 && Math.abs(card.nv - k.test) < 0.005 && /اختبار مستبعدين/.test(card.note), JSON.stringify({ k, card }));
  const od = await ev(`const c=window.novaOwnerDash.compute(Date.now()).credit; return {tot:c.totalOutstanding, test:c.testOutstanding, inc:c.includesTest}`);
  okk(2, `2.b ${W}: the owner dashboard data says the same (${JSON.stringify(od)})`, Math.abs(od.tot - k.real) < 0.005 && Math.abs(od.test - k.test) < 0.005 && od.inc === false, JSON.stringify(od));
  await goCust(); await sleep(900);
  const dt = await txt('#novaDebtTotal');
  okk(2, `2.c ${W}: the customers page total (${dt}) equals the cash page real number ${m2(k.real)}`, (dt || '').includes(m2(k.real)), dt);
  /* the credit part of sales to test customers is named too */
  await mkSale('R30-T1', { total: 40, o: { payment: 'credit', tenders: [], credit: 40, collected: 0, customerId: 'DEMO-1700000000002-cc', customer: 'Test customer 3' } });
  await goAccounts(); await goSec('الفلوس'); await sleep(1100);
  const cr = await ev(`const i=document.querySelector('#nxMoneyPay [data-nx-m="credit"]'); return i?{v:Number(i.getAttribute('data-nx-v')), t:i.innerText.replace(/\\s+/g,' ')}:null`);
  const exp = await ev(`let all=0,t=0; window.novaSales.list().forEach(s=>{ if(s.status!=='final') return; const d=new Date(s.at), n=new Date(); if(d.toDateString()!==n.toDateString()) return; const c=Number(s.credit)||0; all+=c; const cu=window.NOVA_DEMO.customers.find(x=>String(x.id)===String(s.customerId)); if(cu && /test|تجريب|[اإأآ]ختبار/i.test(cu.name)) t+=c; }); return {all:Math.round(all*100)/100,t:Math.round(t*100)/100}`);
  okk(2, `2.d ${W}: credit SALES to test customers are named in the sales split (${cr && cr.t}); all ${exp.all}, of it test ${exp.t}`, cr && /منه اختبار/.test(cr.t) && exp.t >= 40 && cr.t.includes(m2(exp.t)), JSON.stringify({ cr, exp }));
  /* the switch brings the test debt back into the headline */
  await ev(`localStorage.setItem('novaShowTestV1','1'); return 1`); await goAccounts(); await goSec('الفلوس'); await sleep(1100);
  const card2 = await ev(`const c=[...document.querySelectorAll('#novaRepMoney .rep-mc')].find(e=>/الآجل برا|الأجل برا/.test(e.innerText)); return c?{big:c.querySelector('b').innerText.trim(), note:(c.querySelector('[data-nx-testnote]')||{innerText:''}).innerText}:null`);
  okk(2, `2.e ${W}: with the show-test switch on the headline includes the tests (${card2 && card2.big}) and says so («${card2 && card2.note}»)`, card2 && card2.big.includes(m2(k.real + k.test)) && /شامل/.test(card2.note), JSON.stringify(card2));
  await ev(`localStorage.removeItem('novaShowTestV1'); return 1`);
});

/* ---- H (8): the phone number is written ONE way everywhere ---- */
await sec(8, 'phone in dialogs', async () => {
  await goAccounts(); await goCust(); await sleep(1000);
  const list = await ev(`return [...document.querySelectorAll('tr[data-cust-row]')].filter(r=>/منى/.test(r.innerText)).map(r=>r.querySelector('.nova-cust-phone').innerText.replace(/\\s+/g,' ').replace('رقم مكرر','').trim())`);
  okk(8, `8.a ${W}: the list writes both of Mona's numbers the same way (${list.join(' | ')})`, list.length === 2 && list.every(x => x === '01077776666'), JSON.stringify(list));
  const nums = await ev(`const g=window.__nx611.groupOf(window.NOVA_DEMO.customers.find(c=>c.id==='DEMO-1700000000010-p1')); return g.map(c=>c.id+':'+c.phone)`);
  const mb = page.locator('tr[data-cust-row="DEMO-1700000000011-p2"] [data-nx-merge]'); await mb.click(); await sleep(600);
  const dl = await ev(`const d=document.getElementById('novaMergeDlg'); return d? [...d.querySelectorAll('li bdi')].map(b=>b.innerText.trim()):null`);
  okk(8, `8.b ${W}: the merge window shows the number as it is written in the list, with its first 0 (${dl && dl.join(' | ')}; stored ${nums.join(' | ')})`, dl && dl.length === 2 && dl.every(x => x === '01077776666'), JSON.stringify({ dl, nums }));
  await page.keyboard.press('Escape'); await sleep(300); if (await ev(`return !!document.getElementById('novaMergeDlg')`)) { await page.locator('#novaMergeDlg [data-nx-mx], #novaMergeDlg .nova-dlg-x, #novaMergeDlg button', { hasText: /إلغاء|إغلاق|✕/ }).first().click(); await sleep(300); }
  await page.locator('[data-nx-follow]').first().click(); await sleep(500);
  const fp = await ev(`return [...document.querySelectorAll('#nxFollowDlg .nx-fr')].map(r=>r.querySelector('.nx-fn').innerText+':'+r.querySelector('.nx-fp').innerText.trim())`);
  okk(8, `8.c ${W}: the follow-up list writes every mobile with its 0 (${fp.filter(x => /منى|محمد/.test(x)).join(' | ')})`, fp.length >= 5 && fp.every(x => /:01[0125]\d{8}$/.test(x.replace(/\s/g, ''))), JSON.stringify(fp));
  await page.keyboard.press('Escape'); await sleep(300);
});

/* ---- E (5): one meaning of «late», named on the screen ---- */
await sec(5, 'late definition', async () => {
  await goAccounts(); await goCust(); await sleep(1000);
  const def = await txt('#nxLateDef');
  const rail = await ev(`const b=document.querySelector('[data-cust-filter="late"]'); return b? b.innerText.replace(/\\s+/g,' ').trim():null`);
  const railN = Number((rail || '').replace(/\D/g, ''));
  await page.locator('[data-nx-follow]').first().click(); await sleep(500);
  const f = await ev(`const rows=[...document.querySelectorAll('#nxFollowDlg .nx-fr')]; const h=document.querySelector('[data-nx-flate]'); return {n:rows.length, late:rows.filter(r=>r.querySelector('[data-nx-late]')).map(r=>r.querySelector('.nx-fn').innerText), grace:rows.filter(r=>r.querySelector('[data-nx-ingrace]')).map(r=>r.querySelector('.nx-fn').innerText+' '+r.querySelector('[data-nx-ingrace]').innerText), head:document.querySelector('[data-nx-latedef]').innerText.replace(/\\s+/g,' '), flate:Number(h.getAttribute('data-nx-flate'))}`);
  okk(5, `5.a ${W}: the customers screen says what late means («${def}») and the follow-up window says the same («${f.head}»)`, /متأخر = عدّى موعد السداد \(30 يوم من تاريخ الدين\)/.test(def || '') && f.head.includes('متأخر = عدّى موعد السداد (30 يوم من تاريخ الدين)'), JSON.stringify({ def, head: f.head }));
  okk(5, `5.b ${W}: the late count is the same in the rail filter «${rail}», in the follow-up header (${f.flate} late of ${f.n}) and in the rows marked late (${f.late.join('، ')})`, railN === f.flate && f.late.length === f.flate && f.flate >= 1, JSON.stringify({ rail, f }));
  okk(5, `5.c ${W}: a 5-day-old debt is not late and says how long it has left (${f.grace.filter(x => /خمس/.test(x)).join('')})`, f.grace.some(x => /عميل جديد خمس أيام/.test(x) && /في المهلة — باقي 25 يوم/.test(x)), JSON.stringify(f.grace));
  await page.keyboard.press('Escape'); await sleep(300);
  /* the filter lists exactly those customers */
  await page.locator('[data-cust-filter="late"]').click(); await sleep(800);
  const names = await ev(`return [...document.querySelectorAll('tr[data-cust-row]')].filter(r=>r.offsetParent!==null && !r.hidden && getComputedStyle(r).display!=='none').map(r=>(r.querySelector('.nova-cust-name,.nova-cust-ar,.nova-cust-namebox')||r.children[0]).innerText.split('\\n')[0].trim())`);
  okk(5, `5.d ${W}: pressing «متأخرون» lists the same customers as the follow-up marks late (${names.join('، ')} / ${f.late.join('، ')})`, names.length === f.late.length && f.late.every(n => names.includes(n)), JSON.stringify({ names, late: f.late }));
  await page.locator('[data-cust-filter="all"]').click().catch(() => {}); await sleep(400);
});

/* ---- G (7): the sales tab lists the wallets, from the same numbers as the cash page ---- */
await sec(7, 'sales tab wallets', async () => {
  await goAccounts(); await goSec('المبيعات'); await sleep(1300);
  const sales = await ev(`return [...document.querySelectorAll('#novaPayBreakdown [data-pay-row]')].map(r=>[r.getAttribute('data-pay-row'), Number(r.getAttribute('data-amount')), r.innerText.replace(/\\s+/g,' ')])`);
  const keys = sales.map(r => r[0]);
  await goSec('الفلوس'); await sleep(1200);
  const money = await ev(`return Object.fromEntries([...document.querySelectorAll('#nxMoneyPay [data-nx-m]')].map(i=>[i.getAttribute('data-nx-m'), Number(i.getAttribute('data-nx-v'))]))`);
  const brute = await ev(`const o={cash:0,card:0,wallet:0,instapay:0,fawry:0,credit:0}; const n=new Date(); window.novaSales.list().forEach(s=>{ if(s.status!=='final'||new Date(s.at).toDateString()!==n.toDateString()) return; (s.tenders||[]).forEach(t=>{ const m=t.method; o[m==='cash'?'cash':m==='card'?'card':m==='instapay'?'instapay':m==='fawry'?'fawry':m==='credit'?'credit':'wallet']+=Number(t.amount)||0 }); if(!(s.tenders||[]).length){ const p=s.payment; o[p==='card'?'card':p==='credit'?'credit':p==='instapay'?'instapay':p==='wallet'?'wallet':'cash']+=Number(s.total)||0 } if((s.tenders||[]).length && Number(s.credit)>0 && !(s.tenders||[]).some(t=>t.method==='credit')) o.credit+=Number(s.credit); }); Object.keys(o).forEach(k=>o[k]=Math.round(o[k]*100)/100); return o`);
  const amt = k => (sales.find(r => r[0] === k) || [0, 0])[1];
  okk(7, `7.a ${W}: the sales tab split lists cash, card, wallet, InstaPay and credit (${keys.join(', ')}) — wallet ${m2(amt('wallet'))} and InstaPay ${m2(amt('instapay'))}`, ['cash', 'card', 'wallet', 'instapay', 'credit'].every(k => keys.includes(k)) && amt('wallet') > 0 && amt('instapay') > 0, JSON.stringify(sales));
  okk(7, `7.b ${W}: every line equals the cash page (${JSON.stringify(money)}) and the invoices themselves (${JSON.stringify(brute)})`, ['cash', 'card', 'wallet', 'instapay', 'credit'].every(k => Math.abs(amt(k) - money[k]) < 0.005 && Math.abs(amt(k) - brute[k]) < 0.01), JSON.stringify({ sales, money, brute }));
  const pct = sales.map(r => Number((r[2].match(/\((\d+)%\)/) || [])[1] || 0)).reduce((a, b) => a + b, 0);
  okk(7, `7.c ${W}: the shares add up to 100% (${pct}%)`, Math.abs(pct - 100) <= 3, String(pct));
  await goSec('المبيعات'); await sleep(800);
  const again = await ev(`return document.querySelectorAll('#novaPayBreakdown [data-pay-row]').length`);
  okk(7, `7.d ${W}: coming back draws the same lines (${again} = ${sales.length}) — no doubled rows`, again === sales.length, String(again));
});

/* ---- D (4): invoice counters and totals are over the WHOLE list ---- */
await sec(4, 'invoice counters', async () => {
  await goInv(); await sleep(600);
  const all = await ev(`const n=new Date(); const l=window.novaSales.list().filter(s=>s.status==='final' && !(window.novaSales.isCancelled&&window.novaSales.isCancelled(s.id)) && new Date(s.at).toDateString()===n.toDateString()); const g=s=>{ const set=new Set(); (s.tenders||[]).forEach(t=>set.add(t.method==='cash'?'cash':t.method==='card'?'card':t.method==='credit'?'credit':'wallet')); if(!set.size){ const p=s.payment; set.add(p==='card'?'card':p==='credit'?'credit':p==='cash'||p==='mixed'?'cash':'wallet'); } if(Number(s.credit)>0) set.add('credit'); return set; }; const c={all:l.length,cash:0,card:0,wallet:0,credit:0}, sum={all:0,cash:0,card:0,wallet:0,credit:0}; let mix=0; l.forEach(s=>{ const set=g(s); if(set.size>1) mix++; sum.all+=s.total; set.forEach(k=>{ c[k]++; sum[k]+=s.total; }); }); Object.keys(sum).forEach(k=>sum[k]=Math.round(sum[k]*100)/100); return {c,sum,mix}`);
  const shown = await ev(`const g=k=>Number(document.querySelector('[data-nx-ic="'+k+'"]').textContent); const t=document.querySelector('[data-nx-itot]'); return {c:{all:g('all'),cash:g('cash'),card:g('card'),wallet:g('wallet'),credit:g('credit')}, n:Number(t.querySelector('[data-nx-icount]').getAttribute('data-nx-icount')), s:Number(t.querySelector('[data-nx-isum]').getAttribute('data-nx-isum')), note:(t.querySelector('[data-nx-inote]')||{innerText:''}).innerText, rows:document.querySelectorAll('#novaInvRows tr.nova-invoice-row').length}`);
  okk(4, `4.a ${W}: «الكل» counts the whole day (${shown.c.all} = ${all.c.all} invoices) though only ${shown.rows} rows are drawn, and the total ${m2(shown.s)} is the whole day's (${m2(all.sum.all)})`, shown.c.all === all.c.all && all.c.all >= 80 && shown.rows < all.c.all && Math.abs(shown.s - all.sum.all) < 0.01 && shown.n === all.c.all, JSON.stringify({ shown, all }));
  okk(4, `4.b ${W}: the page says «${shown.note}» — never a partial total posing as the whole`, new RegExp('معروض ' + shown.rows + ' من ' + all.c.all).test(shown.note), shown.note);
  okk(4, `4.c ${W}: each method counts over the whole day (cash ${shown.c.cash}/${all.c.cash}, card ${shown.c.card}/${all.c.card}, wallet ${shown.c.wallet}/${all.c.wallet}, credit ${shown.c.credit}/${all.c.credit})`, ['cash', 'card', 'wallet', 'credit'].every(k => shown.c[k] === all.c[k]), JSON.stringify({ shown: shown.c, all: all.c }));
  okk(4, `4.d ${W}: the split invoices are explained — ${all.mix} mixed (${shown.note})`, all.mix >= 10 && new RegExp(all.mix + ' فاتورة مقسومة بتتعد في كل طريقة دفعت بيها').test(shown.note) && (all.c.cash + all.c.card + all.c.wallet + all.c.credit) > all.c.all, JSON.stringify({ mix: all.mix, note: shown.note }));
  for (const k of ['card', 'wallet', 'credit', 'cash']) {
    await page.locator(`[data-nx-invpay="${k}"]`).click(); await sleep(1500); await approveIf('هاني');
    const r = await ev(`const vis=[...document.querySelectorAll('#novaInvRows tr.nova-invoice-row')].filter(r=>!r.classList.contains('nx-hide')); const t=document.querySelector('[data-nx-itot]'); return {vis:vis.length, n:Number(t.querySelector('[data-nx-icount]').getAttribute('data-nx-icount')), s:Number(t.querySelector('[data-nx-isum]').getAttribute('data-nx-isum')), note:(t.querySelector('[data-nx-inote]')||{innerText:''}).innerText}`);
    okk(4, `4.e ${W}: «${k}» shows every ${k} invoice of the day — ${r.vis} rows = ${all.c[k]} counted, total ${m2(r.s)} = ${m2(all.sum[k])}`, r.vis === all.c[k] && r.n === all.c[k] && Math.abs(r.s - all.sum[k]) < 0.01, JSON.stringify({ r, exp: [all.c[k], all.sum[k]] }));
  }
  await page.locator('[data-nx-invpay="all"]').click(); await sleep(600);
});

/* ---- C (3), seeded: the comparison follows the chosen period; credit and profit; points and offers ---- */
await sec(3, 'comparison seeded', async () => {
  const y = await ev(`return Date.now()`);
  await mkSale('R30-Y1', { at: y - 26 * 3600e3, total: 400 }); await mkSale('R30-Y2', { at: y - 27 * 3600e3, total: 100, o: { payment: 'credit', tenders: [], credit: 100, collected: 0, customerId: 'DEMO-a4', customer: 'سلمى كمال' } });
  await mkSale('R30-M1', { at: y - 40 * 864e5, total: 700 });
  await ev(`const isoD=n=>new Date(Date.now()+n*864e5).toISOString().slice(0,10); const s={offers:[{id:'o-30a',type:'pct',active:true,from:isoD(-3),to:isoD(10),items:[],categories:['فيتامينات'],pct:10},{id:'o-30c',type:'pct',active:false,from:'',to:'',items:[],categories:['x'],pct:5}],coupons:[]}; localStorage.setItem('nova-rx-offers-v1',JSON.stringify(s)); return 1`);
  await goAccounts(); await goSec('الملخص'); await sleep(1500);
  const read = () => ev(`const q=(id,k)=>{const c=document.querySelector('[data-nx-cmp="'+id+'"] [data-nx-cell="'+k+'"]'); return c?{cur:c.getAttribute('data-cur'),prev:c.getAttribute('data-prev'),d:c.querySelector('em').innerText.trim(),dir:c.querySelector('em').getAttribute('data-dir')}:null}; return {sales:q('period','sales'),profit:q('period','profit'),credit:q('period','credit'),msales:q('month','sales'),title:(document.querySelector('[data-nx-cmp="period"] h4')||{innerText:''}).innerText.replace(/\\s+/g,' ')}`);
  const exp = await ev(`const P=window.novaProfitSlow.profit; const n=new Date(), t0=new Date(n.getFullYear(),n.getMonth(),n.getDate()).getTime(), D=864e5; const cr=(a,b)=>{let c=0,t=0; window.novaSales.list().forEach(s=>{ if(s.status!=='final') return; const x=Date.parse(s.at); if(x<a||x>=b) return; const v=Number(s.credit)||0; if(!v) return; const cu=window.NOVA_DEMO.customers.find(q=>String(q.id)===String(s.customerId)); if(cu&&/test|تجريب|[اإأآ]ختبار/i.test(cu.name)) t+=v; else c+=v; }); return Math.round(c*100)/100}; const A=P(t0,t0+D-1), B=P(t0-D,t0-1); return {rev:[A.revenue,B.revenue], pr:[A.marginPct!=null?A.profit:null,B.marginPct!=null?B.profit:null], cr:[cr(t0,t0+D),cr(t0-D,t0)]}`);
  const u = await read(); const pc = (a, b) => b > 0 ? Math.round((a - b) / b * 1000) / 10 : null;
  const near = (v, x) => v == null ? x === '' || x == null : Math.abs(Number(x) - v) < 0.006;
  okk(3, `3.c ${W}: today vs yesterday — sales ${u.sales.cur}/${u.sales.prev} «${u.sales.d}» (expected ${exp.rev}, ${pc(exp.rev[0], exp.rev[1])}%), credit ${u.credit.cur}/${u.credit.prev} «${u.credit.d}» (expected ${exp.cr}), profit «${u.profit.d}» (${exp.pr}) — heading «${u.title}»`, near(exp.rev[0], u.sales.cur) && near(exp.rev[1], u.sales.prev) && u.sales.d.includes(Math.abs(pc(exp.rev[0], exp.rev[1])) + '%') && near(exp.cr[0], u.credit.cur) && near(exp.cr[1], u.credit.prev) && near(exp.pr[0], u.profit.cur) && near(exp.pr[1], u.profit.prev) && /أمس/.test(u.title), JSON.stringify({ u, exp }));
  okk(3, `3.d ${W}: arrows read the direction (sales ${u.sales.dir > 0 ? '▲' : u.sales.dir < 0 ? '▼' : '='}: «${u.sales.d}»); a month row (${u.msales && u.msales.d}) sits beside it while the period is today`, /[▲▼=]/.test(u.sales.d) && u.msales && /[▲▼]/.test(u.msales.d), JSON.stringify(u));
  await page.locator('.rep-top .rep-pill', { hasText: 'الشهر' }).click(); await sleep(1200);
  const m = await ev(`const h=document.querySelector('[data-nx-cmp="period"] h4'); return {t:h?h.innerText.replace(/\\s+/g,' '):null, month:!!document.querySelector('[data-nx-cmp="month"]')}`);
  okk(3, `3.e ${W}: choosing «الشهر» re-bases the comparison on last month's same days (${m.t}) and drops the duplicate month row (${m.month})`, /نفس الأيام من الشهر اللي فات/.test(m.t || '') && m.month === false, JSON.stringify(m));
  await page.locator('.rep-top .rep-pill', { hasText: 'اليوم' }).click(); await sleep(900);
  const o = await ev(`return {ids:[...document.querySelectorAll('[data-nx-offer]')].map(e=>e.getAttribute('data-nx-offer')), liab:Number(document.querySelector('[data-nx-liab]').getAttribute('data-nx-liab')), own:window.NOVA_DEMO.customers.reduce((t,c)=>t+(window.novaCustMemory(c).points||0),0)}`);
  okk(3, `3.f ${W}: seeded, the offers card lists only the active offer (${o.ids.join(',')}) and the points card owes ${m2(o.liab)} = the customers' points (${o.own})`, o.ids.length === 1 && o.ids[0] === 'o-30a' && Math.abs(o.liab - o.own) < 0.005 && o.liab > 0, JSON.stringify(o));
  await shotN('c-seeded');
});

/* ---- F (6) in the page: a cold load shows the current stamp and no old-build bar; the transition itself is tests/ux/owner-r130-update.mjs ---- */
await sec(6, 'cold load', async () => {
  const b = await ev(`return {build:document.documentElement.getAttribute('data-nx-build'), stamp:(document.getElementById('nxBuild')||{innerText:''}).innerText.trim(), old:!!document.getElementById('nxOldBuild')}`);
  okk(6, `6.a ${W}: a cold load (new browser profile) shows the current build ${b.build} / «${b.stamp}» and no old-build bar`, (!EXPECT_BUILD || b.build === EXPECT_BUILD) && !b.old && b.stamp.includes(b.build), JSON.stringify(b));
});

/* ====================== summary ====================== */
for (let i = 1; i <= 8; i++) { if (!A118[i - 1].length && run(i)) console.log('FAIL [item ' + i + '] no assertion ran'); }
const fails = A118.flat().filter(x => !x).length + errors.filter(e => !/ResizeObserver|Failed to load resource|net::/.test(e)).length;
console.log(fails ? 'FAIL ' + fails : 'ALL PASS ' + A118.flat().length);
console.log('console errors', JSON.stringify(errors.slice(0, 5)));
await browser.close();
process.exit(fails ? 1 : 0);
