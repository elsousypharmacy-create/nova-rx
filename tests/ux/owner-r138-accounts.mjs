// OWNER-R138 (Nova fan-boy 4 of 4, third pass, Accounts): 6 items — activity-log columns inside the window, no half-empty card, short lists without filler, invoices notes box + toast, swaps, share in the period row + outlined add-customer; real mouse + keyboard at FB_W x FB_H (1366 and 1920).
// Run on the live preview (EXPECT_BUILD=fb137r1218) or on a local dev server. NOT measured here: real accounts (none exist on the preview), phone / touch hardware, printing, server sync, English / dark themes, widths other than 1366 / 1920.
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
 const leaves=(root)=>{ const out=[]; const w=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT); let n; while(n=w.nextNode()){ if(!vis(n)) continue; const r=n.getBoundingClientRect(); if(r.width<2||r.height<2) continue; const hasText=[...n.childNodes].some(c=>c.nodeType===3&&c.textContent.trim()); const isCtl=/^(BUTTON|INPUT|SELECT|TEXTAREA|IMG|CANVAS)$/i.test(n.tagName)||n.tagName==='svg'; const isBar=n.classList.contains('nx-mix')||n.classList.contains('nx-bar'); if(hasText||isCtl||isBar) out.push(r); } return out };
 const emptyRect=(root)=>{ const c=root.getBoundingClientRect(), G=8, cols=Math.ceil(c.width/G), rows=Math.ceil(c.height/G); const L=leaves(root); const occ=[]; for(let y=0;y<rows;y++){ occ.push(new Array(cols).fill(0)); } L.forEach(r=>{ const x0=Math.max(0,Math.floor((r.left-8-c.left)/G)), x1=Math.min(cols-1,Math.floor((r.right+8-c.left)/G)), y0=Math.max(0,Math.floor((r.top-8-c.top)/G)), y1=Math.min(rows-1,Math.floor((r.bottom+8-c.top)/G)); for(let y=y0;y<=y1;y++) for(let x=x0;x<=x1;x++) occ[y][x]=1; });
   const h=new Array(cols).fill(0); let best=0, bw=0, bh=0; for(let y=0;y<rows;y++){ for(let x=0;x<cols;x++) h[x]=occ[y][x]?0:h[x]+1; const st=[]; for(let x=0;x<=cols;x++){ const cur=x===cols?0:h[x]; let start=x; while(st.length&&st[st.length-1][1]>=cur){ const [sx,sh]=st.pop(); const area=sh*(x-sx); if(area>best){ best=area; bw=(x-sx)*G; bh=sh*G; } start=sx; } st.push([start,cur]); } }
   return {w:Math.round(c.width),h:Math.round(c.height),pct:Math.round(100*best/(cols*rows)), er:[bw,bh], n:L.length}; };`;
const emptyOf = sel => ev(EMPTYR + `const e=document.querySelector(arg); return e&&vis(e)? emptyRect(e): null`, sel);
const emptyAll = sel => ev(EMPTYR + `return [...document.querySelectorAll(arg)].filter(vis).map(e=>emptyRect(e))`, sel);
const EMPTYPILL = `const bad=[]; for(const e of document.querySelectorAll('#novaPageView *')){ if(!e.getClientRects().length||e.closest('svg,.nx-mix,.nx-bar,.nx-ledger,.rep-bars,[aria-hidden=true],.nova-tbl-scroll,table,textarea,input,select,#nxActLog')) continue; if(e.children.length||e.textContent.trim()) continue; const cs=getComputedStyle(e); const r=e.getBoundingClientRect(); if(r.width<6||r.height<6) continue; const m=cs.backgroundColor.match(/rgba?\\(([^)]+)\\)/); const a=m?(m[1].split(',').length>3?+m[1].split(',')[3]:1):0; if((a>0.3||(parseFloat(cs.borderTopWidth)>0&&cs.borderTopStyle!=='none'))&&cs.display!=='none') bad.push(e.tagName+'.'+String(e.className).slice(0,24)+' '+Math.round(r.width)+'x'+Math.round(r.height)); } return bad;`;

/* ---------- 1. the activity log: every column inside the window, no sideways scroll ---------- */
await sec(1, 'activity log columns', async () => {
  await goAccounts(true); await approveIf('هاني'); await goSec('الملخص'); await sleep(700);
  await ev(`const L='تصدير-تجريبي-nova-rx-report-with-a-very-long-unbroken-file-name-0123456789-abcdefghijklmnop.xlsx'; for(let i=0;i<10;i++) window.__nxK.ev('expt',{item:L+i+' (2.6 MB)',chg:'سطر '+i,scope:'reports'}); for(let i=0;i<6;i++){ window.__nxK.ev('return',{item:'مرتجع فاتورة R9-'+i+' لعميل باسم طويل جدا جدا جدا',amount:1234567.5+i}); window.__nxK.ev('cancel',{item:'إلغاء فاتورة R9-'+i,amount:300+i}); } return 1`);
  await page.locator('#nxActLogBtn').first().click(); await sleep(900); await shotN('r138-1-log');
  const g = await ev(`const ov=document.getElementById('nxActLog'), card=document.querySelector('#nxActLog .nx-al-card').getBoundingClientRect(), body=document.querySelector('#nxActLog .nx-al-body'), bb=body.getBoundingClientRect(); const R=e=>{const r=e.getBoundingClientRect(); return [Math.round(r.left),Math.round(r.right)]}; const th=[...document.querySelectorAll('#nxActLog thead th')].map(e=>({t:e.textContent.trim(), x:R(e), clipped:e.scrollWidth>e.clientWidth+1})); const rows=[...document.querySelectorAll('#nxActLog tbody tr')]; let outside=0, clippedCells=0, multi=0, amts=0; rows.forEach(r=>{ [...r.children].forEach(td=>{ const x=R(td); if(x[0]<Math.round(bb.left)-1||x[1]>Math.round(bb.right)+1) outside++; if(td.scrollWidth>td.clientWidth+1) clippedCells++; }); const td=r.children[4], b=td.querySelector('bdi'); if(b){ amts++; const g=document.createRange(); g.selectNodeContents(b); const rs=[...g.getClientRects()]; if(rs.length>1&&Math.max(...rs.map(x=>x.top))-Math.min(...rs.map(x=>x.top))>=4) multi++; } }); return {card:[Math.round(card.left),Math.round(card.right)], bodyBox:[Math.round(bb.left),Math.round(bb.right)], bodySW:body.scrollWidth, bodyCW:body.clientWidth, ovSW:ov.scrollWidth, ovCW:ov.clientWidth, docSW:document.documentElement.scrollWidth, docCW:document.documentElement.clientWidth, th, rows:rows.length, outside, clippedCells, multi, amts, hs:getComputedStyle(body).overflowX}`);
  M('log columns (x ranges)', g);
  okk(1, `1.a ${W}: all five column headings are visible and fully inside the window (${g.th.map(x => x.t + ' ' + x.x.join('→')).join(' | ')}; window ${g.card.join('→')})`, g.th.length === 5 && g.th.every(x => x.t && !x.clipped && x.x[0] >= g.card[0] && x.x[1] <= g.card[1]));
  okk(1, `1.b ${W}: no sideways scroll anywhere (table area ${g.bodySW}/${g.bodyCW}, overlay ${g.ovSW}/${g.ovCW}, page ${g.docSW}/${g.docCW})`, g.bodySW <= g.bodyCW + 1 && g.ovSW <= g.ovCW + 1 && g.docSW <= g.docCW + 1);
  okk(1, `1.c ${W}: in all ${g.rows} lines every cell sits inside the table area (${g.outside} outside), none is cut (${g.clippedCells}), and ${g.amts} amounts are each on ONE line (${g.multi} broken)`, g.rows >= 20 && g.outside === 0 && g.clippedCells === 0 && g.multi === 0 && g.amts >= 10);
  const amt = await ev(`const td=document.querySelector('#nxActLog tbody tr td:nth-child(5)'); const th=document.querySelector('#nxActLog thead th:nth-child(5)'); const a=td.getBoundingClientRect(), b=th.getBoundingClientRect(); return {w:Math.round(a.width), headX:[Math.round(b.left),Math.round(b.right)], cellX:[Math.round(a.left),Math.round(a.right)], txt:td.textContent.trim().slice(0,40)}`);
  M('amount column', amt);
  okk(1, `1.d ${W}: the «المبلغ» column is ${amt.w}px wide (≥130) and its cells sit exactly under the heading (${amt.cellX.join('→')} vs ${amt.headX.join('→')})`, amt.w >= 130 && Math.abs(amt.cellX[0] - amt.headX[0]) <= 2 && Math.abs(amt.cellX[1] - amt.headX[1]) <= 2);
  await page.keyboard.press('Escape'); await sleep(400);
});

/* ---------- 2. no half-empty card, no empty pill ---------- */
await sec(2, 'cards filled across their width', async () => {
  await goAccounts(true); await approveIf('هاني'); await seedExp(); const res = {};
  const LIM = 25;
  await goSec('الفلوس'); await approveIf('هاني'); await sleep(1100); await shotN('r138-2-money');
  res.money3 = await emptyAll('#novaRepMoney>.rep-mc:not(.nx-mc2)'); res.pay = await emptyOf('#nxMoneyPay'); res.dlv = await emptyOf('#nxMoneyDlv');
  const cellsPay = await ev(`return [...document.querySelectorAll('#nxMoneyPay .nx-split-l:not(.nx-split-c) i')].map(e=>{ const r=e.getBoundingClientRect(), c=e.querySelector('b').getBoundingClientRect(); const rg=document.createRange(); rg.selectNodeContents(e); const t=[...rg.getClientRects()].map(x=>x.top); const first=Math.min(...t.filter(x=>x>0)); return {h:Math.round(r.height), top:Math.round(first-r.top), w:Math.round(r.width), vEnd:Math.round(r.right-c.right), l:Math.round(c.left-r.left)} })`);
  const cellsDlv = await ev(`return [...document.querySelectorAll('#nxMoneyDlv .nx-dc')].map(e=>{ const r=e.getBoundingClientRect(), s=e.querySelector('small').getBoundingClientRect(), c=e.querySelector('b').getBoundingClientRect(); return {w:Math.round(r.width), h:Math.round(r.height), left:Math.round(c.left-r.left), right:Math.round(r.right-s.right)} })`);
  M('money cards (largest empty rectangle, % of the card)', res); M('payment cells', cellsPay); M('delivery cells', cellsDlv);
  okk(2, `2.a ${W}: the three money cards are used across their width — largest empty rectangle ${res.money3.map(x => x.pct + '%').join(' / ')} (≤${LIM}%)`, res.money3.length === 3 && res.money3.every(x => x.pct <= LIM));
  okk(2, `2.b ${W}: payment card ${res.pay.pct}% and delivery card ${res.dlv.pct}% empty at most (≤${LIM}%)`, res.pay.pct <= LIM && res.dlv.pct <= LIM);
  okk(2, `2.c ${W}: payment cells hold their content from the top (first line ${Math.max(...cellsPay.map(x => x.top))}px from the top, ≤18) and the figure sits at the far edge (${Math.max(...cellsPay.map(x => x.l))}px from the left, ≤20)`, cellsPay.length >= 4 && cellsPay.every(x => x.top <= 18 && x.l <= 20));
  okk(2, `2.d ${W}: delivery cells use both halves — figure ≤20px from the left edge, label ≤20px from the right edge (${JSON.stringify(cellsDlv.map(x => [x.left, x.right]))})`, cellsDlv.length === 4 && cellsDlv.every(x => x.left <= 20 && x.right <= 20));
  /* summary */
  await goSec('الملخص'); await approveIf('هاني'); await sleep(1000); await shotN('r138-2-sum-day');
  const SPREAD = `const vis=e=>e.getClientRects().length>0; return [...document.querySelectorAll('#novaKpiPeriod .nova-kpi')].filter(vis).map(c=>{ const r=c.getBoundingClientRect(); let l=1e9, rr=-1e9; c.querySelectorAll('*').forEach(n=>{ if(!vis(n)||n.children.length) return; if(!n.textContent.trim()) return; const q=n.getBoundingClientRect(); if(q.width<1) return; l=Math.min(l,q.left); rr=Math.max(rr,q.right); }); return {h:Math.round(r.height), w:Math.round(r.width), span:Math.round(100*(rr-l)/r.width), gl:Math.round(l-r.left), gr:Math.round(r.right-rr)}; })`;
  const sd0 = await ev(SPREAD);
  const sd = await emptyAll('#novaKpiPeriod .nova-kpi'); const pd1 = await ev(EMPTYPILL);
  await page.locator('#novaPageView .rep-top .rep-pill', { hasText: /^الشهر$/ }).click(); await sleep(1200); await shotN('r138-2-sum-month');
  const sm0 = await ev(SPREAD);
  const sm = await emptyAll('#novaKpiPeriod .nova-kpi'); const pd2 = await ev(EMPTYPILL);
  const rowsM = await ev(`const k=[...document.querySelectorAll('#novaKpiPeriod .nova-kpi')].filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect(); return [Math.round(r.left),Math.round(r.top),Math.round(r.width)]}); return k`);
  M('summary cards (day / month)', { day: sd.map(x => x.pct), month: sm.map(x => x.pct), spreadDay: sd0, spreadMonth: sm0, pills: [pd1, pd2], monthRects: rowsM });
  /* a card is "filled" when its content reaches both edges (label at one side, figure at the other) — and, when it is taller than one strip, no empty rectangle above the limit */
  const fillOk = (sp, em) => sp.every((x, i) => x.span >= 85 && x.gl <= 28 && x.gr <= 28 && (x.h <= 100 || em[i].pct <= LIM));
  okk(2, `2.e ${W}: summary cards — content reaches both edges of every card (span ${sd0.map(x => x.span + '%').join('/')} in day view, ${sm0.map(x => x.span + '%').join('/')} in month view; ≥85%, edge gaps ≤28px) and the tall cards have no empty rectangle above ${LIM}% (day ${sd.map(x => x.pct + '%').join('/')}, month ${sm.map(x => x.pct + '%').join('/')})`, sd.length >= 5 && sm.length >= 4 && fillOk(sd0, sd) && fillOk(sm0, sm));
  okk(2, `2.f ${W}: no grey/empty pill anywhere on the summary (day: ${pd1.join(',') || 'none'}; month: ${pd2.join(',') || 'none'})`, pd1.length === 0 && pd2.length === 0);
  const topRow = rowsM.filter(r => Math.abs(r[1] - rowsM[0][1]) < 6); const widthsOk = topRow.length >= 2 && new Set(topRow.map(r => r[2])).size === 1;
  okk(2, `2.g ${W}: in month view the first row holds only the hero cards at one equal width (${JSON.stringify(topRow.map(r => r[2]))})`, widthsOk);
  await page.locator('#novaPageView .rep-top .rep-pill', { hasText: /^اليوم$/ }).click(); await sleep(700);
  /* income */
  await goSec('قائمة الدخل'); await sleep(1000); await shotN('r138-2-inc');
  const ib = await emptyAll('#novaIncomeCard .nx-inc-side .nx-is'); const iw = await emptyOf('#novaIncomeCard');
  const ip = await ev(`const q=[...document.querySelectorAll('#novaIncomeCard .nx-inc-side .nx-is:not(.nx-isplit)')].map(e=>{const r=e.getBoundingClientRect(), b=e.querySelector('b').getBoundingClientRect(), s=e.querySelector('small').getBoundingClientRect(); return {w:Math.round(r.width), figL:Math.round(b.left-r.left), lblR:Math.round(r.right-s.right)}}); const bar=document.querySelector('#novaIncomeCard .nx-isplit .nx-mix'); return {q, bar: bar? Math.round(bar.getBoundingClientRect().width):0}`);
  M('income blocks', { empty: ib.map(x => x.pct), card: iw && iw.pct, ip });
  okk(2, `2.h ${W}: income side blocks — each ≤${LIM}% empty (${ib.map(x => x.pct + '%').join('/')}), label at the start and figure at the far edge (${JSON.stringify(ip.q.map(x => [x.figL, x.lblR]))}), split bar drawn (${ip.bar}px)`, ib.length === 4 && ib.every(x => x.pct <= LIM) && ip.q.every(x => x.figL <= 26 && x.lblR <= 26) && ip.bar >= 150);
  /* expenses totals */
  await goSec('المصروفات'); await approveIf('هاني'); await sleep(1100); await ev(`const b=document.querySelector('[data-nsa-filter=all]'); b&&b.click()`); await sleep(500); await shotN('r138-2-exp');
  const et = await emptyOf('#nxExpTot'); const ec = await ev(`const t=document.getElementById('nxExpTot'), r=t.getBoundingClientRect(), h=t.querySelector('.nx-et-h'), hb=h.getBoundingClientRect(), bar=t.querySelector('.nx-bar').getBoundingClientRect(), tt=t.querySelector('.nx-ett b').getBoundingClientRect(); return {w:Math.round(r.width), h:Math.round(r.height), headW:Math.round(hb.width), headH:Math.round(hb.height), barW:Math.round(bar.width), totR:Math.round(r.right-tt.right), totL:Math.round(tt.left-r.left)}`);
  M('expenses totals', { empty: et, ec });
  okk(2, `2.i ${W}: the expenses-totals card is one block across its width — ${et.pct}% empty (≤30% — a wide label ↔ figure row), header row ${ec.headW}px of ${ec.w}px, bar ${ec.barW}px`, et.pct <= 30 && ec.headW >= ec.w * 0.85 && ec.barW >= ec.w * 0.4);
  await goSec('الملخص'); await approveIf('هاني');
});

/* ---------- 3. customers and suppliers: no filler, a visible title, a drawn warning ---------- */
await sec(3, 'short lists', async () => {
  await goAccounts(true); await approveIf('هاني'); await goCust(); await sleep(1000);
  const led = await ev(`return document.querySelectorAll('.nx-ledger').length`);
  await typeIn('#novaFilter', 'محمد'); await shotN('r138-3-cust');
  const c1 = await ev(`const p=document.querySelector('#novaPageView>.nova-panel.nx-fill'); const pr=p.getBoundingClientRect(); const rows=[...p.querySelectorAll('tbody tr')].filter(r=>r.getClientRects().length); const last=rows[rows.length-1].getBoundingClientRect(); const v=document.getElementById('novaPageView').getBoundingClientRect(); return {rows:rows.length, below:Math.round(pr.bottom-last.bottom), panelH:Math.round(pr.height), vh:innerHeight, panelBottom:Math.round(pr.bottom), ledger:document.querySelectorAll('.nx-ledger').length, ruled:/repeating-linear/.test(getComputedStyle(p).backgroundImage)}`);
  M('customers short result', { led, c1 });
  okk(3, `3.a ${W}: a short customer list (${c1.rows} rows) ends right after its last row (${c1.below}px under it, ≤24) — no ruled filler (${c1.ledger} filler blocks)`, c1.rows >= 1 && c1.below <= 24 && c1.ledger === 0 && led === 0);
  await typeIn('#novaFilter', '');
  /* a long title is never covered by the search box */
  const tt = await ev(`const h=document.querySelector('#novaPageView .nx-hs h1'); const old=h.textContent; h.textContent='العملاء والمديونيات'; const r=h.getBoundingClientRect(), i=document.querySelector('#novaPageView .nx-hs input').getBoundingClientRect(); const o={title:h.textContent, h:[Math.round(r.left),Math.round(r.right)], input:[Math.round(i.left),Math.round(i.right)], clipped:h.scrollWidth>h.clientWidth+1, overlap:Math.round(Math.min(r.right,i.right)-Math.max(r.left,i.left))}; h.textContent=old; return o`);
  M('long title', tt);
  okk(3, `3.b ${W}: the long title «${tt.title}» is whole (not clipped: ${!tt.clipped}) and the search box starts after it (overlap ${tt.overlap}px)`, !tt.clipped && tt.overlap <= 0);
  await goAccounts(); await goSec('الموردين'); await approveIf('هاني'); await sleep(1100);
  const ic = await ev(`const e=document.querySelector('#novaPageView .nsa-ic .nx-g'); if(!e) return null; const c=getComputedStyle(e), r=e.getBoundingClientRect(); return {w:Math.round(r.width), h:Math.round(r.height), mask:/url\\(/.test(c.webkitMaskImage||c.maskImage||''), bg:c.backgroundColor, color:c.color, vis:c.visibility, op:c.opacity}`);
  M('supplier warning icon', ic);
  okk(3, `3.c ${W}: the warning icon of the hidden-tests line is drawn and visible (${ic && ic.w}×${ic && ic.h}, mask ${ic && ic.mask}, fill ${ic && ic.bg} = text colour ${ic && ic.color})`, !!ic && ic.w >= 10 && ic.h >= 10 && ic.mask && ic.bg === ic.color && ic.vis === 'visible');
  await typeIn('#nsaSupSearch', 'أوميت'); await shotN('r138-3-sup');
  const s1 = await ev(`const s=document.getElementById('novaSupplierAccountsSection'); const sr=s.getBoundingClientRect(); const rows=[...s.querySelectorAll('tbody tr')].filter(r=>r.getClientRects().length); const last=rows[rows.length-1].getBoundingClientRect(); return {rows:rows.length, below:Math.round(sr.bottom-last.bottom), ledger:document.querySelectorAll('.nx-ledger').length, bottom:Math.round(sr.bottom), vh:innerHeight}`);
  M('suppliers short result', s1);
  okk(3, `3.d ${W}: a short supplier list (${s1.rows} row) ends right after its last row (${s1.below}px under it, ≤24) — no ruled filler (${s1.ledger})`, s1.rows >= 1 && s1.below <= 24 && s1.ledger === 0);
  await typeIn('#nsaSupSearch', '');
  await goSec('المصروفات'); await approveIf('هاني'); await seedExp(); await sleep(900);
  okk(3, `3.e ${W}: no ruled filler on the expenses list either (${await ev(`return document.querySelectorAll('.nx-ledger').length`)} blocks)`, (await ev(`return document.querySelectorAll('.nx-ledger').length`)) === 0);
});

/* ---------- 4. invoices: a 3-line notes box, and no toast under the session bar ---------- */
await sec(4, 'invoices notes and toast', async () => {
  await goAccounts(true); await approveIf('هاني'); await goInv(); await sleep(1100); await shotN('r138-4-inv');
  const h0 = await ev(`const t=document.querySelector('#novaPageView textarea'); return t? {h:Math.round(t.getBoundingClientRect().height), rows:t.rows, lh:parseFloat(getComputedStyle(t).lineHeight)}:null`);
  M('notes box at rest', h0);
  okk(4, `4.a ${W}: the shift-notes box is 3 lines high at rest (${h0 && h0.h}px, 3 × ${h0 && Math.round(h0.lh)}px line + padding; was ~250px)`, !!h0 && h0.h >= 60 && h0.h <= 100);
  await page.locator('#novaPageView textarea').first().fill('سطر ١\nسطر ٢\nسطر ٣\nسطر ٤\nسطر ٥\nسطر ٦\nسطر ٧'); await sleep(500);
  const h1 = await ev(`const t=document.querySelector('#novaPageView textarea'); return Math.round(t.getBoundingClientRect().height)`);
  await page.locator('#novaPageView textarea').first().fill(''); await sleep(400);
  const h2 = await ev(`const t=document.querySelector('#novaPageView textarea'); return Math.round(t.getBoundingClientRect().height)`);
  M('notes box growing', { empty: h0.h, seven: h1, cleared: h2 });
  okk(4, `4.b ${W}: it grows with the text only (7 lines → ${h1}px) and goes back when cleared (${h2}px)`, h1 >= h0.h + 80 && h2 <= h0.h + 2);
  const lay = await ev(`const v=document.getElementById('novaPageView'), notes=document.querySelector('#novaPageView textarea').closest('section,div.nova-card,.nova-panel,div'); const nr=notes.getBoundingClientRect(); return {bottom:Math.round(nr.bottom), vh:innerHeight, scrolls:v.scrollHeight>v.clientHeight+2}`);
  M('invoices layout', lay);
  /* the toast never sits on the session bar */
  const t = await ev(`window.novaToast ? window.novaToast('اختبار: رسالة قصيرة') : 0; return 1`); await sleep(900);
  const ov = await ev(`const chip=document.getElementById('nxScopeChip'); const toast=document.querySelector('#toastContainer .toast'); if(!chip||!toast) return {chip:!!chip, toast:!!toast}; const a=chip.getBoundingClientRect(), b=toast.getBoundingClientRect(); const x=Math.min(a.right,b.right)-Math.max(a.left,b.left), y=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top); return {chip:[Math.round(a.left),Math.round(a.top),Math.round(a.right),Math.round(a.bottom)], toast:[Math.round(b.left),Math.round(b.top),Math.round(b.right),Math.round(b.bottom)], overlap: x>0&&y>0? Math.round(x*y):0, txt:toast.textContent.trim().slice(0,40)}`);
  M('toast vs session bar', ov);
  okk(4, `4.c ${W}: a toast (${ov.txt}) does not overlap the session bar (${JSON.stringify(ov.toast)} vs ${JSON.stringify(ov.chip)}, overlap ${ov.overlap}px²)`, !!ov.toast && ov.overlap === 0);
  await goAccounts(); await goCust(); await sleep(700); await ev(`window.novaToast && window.novaToast('رسالة ثانية'); return 1`); await sleep(900);
  const ov2 = await ev(`const chip=document.getElementById('nxScopeChip'); const toast=document.querySelector('#toastContainer .toast'); if(!chip||!toast) return {overlap:-1}; const a=chip.getBoundingClientRect(), b=toast.getBoundingClientRect(); const x=Math.min(a.right,b.right)-Math.max(a.left,b.left), y=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top); return {overlap: x>0&&y>0? Math.round(x*y):0}`);
  okk(4, `4.d ${W}: the same on the customers screen (overlap ${ov2.overlap}px²)`, ov2.overlap === 0);
});

/* ---------- 5. swaps ---------- */
await sec(5, 'swaps', async () => {
  await goAccounts(true); await approveIf('هاني'); await goSec('الاستلاف والتبديل'); await approveIf('هاني'); await sleep(1000); await shotN('r138-5-swap');
  const sw = await ev(`const q=s=>document.querySelector(s); const r=e=>{const b=e.getBoundingClientRect(); return [Math.round(b.left),Math.round(b.top),Math.round(b.width),Math.round(b.height)]}; const empty=q('#novaPharmacySwaps .nps-empty'), eb=empty&&empty.querySelector('button'); const di=q('#npsDirIn'), do_=q('#npsDirOut'), tg=q('#novaPharmacySwaps .nps-toggle-row'); const grids=[...document.querySelectorAll('#novaPharmacySwaps>.nps-grid')], acts=[...document.querySelectorAll('#novaPharmacySwaps>.nps-actions')]; const ctl=[...document.querySelectorAll('#novaPharmacySwaps input,#novaPharmacySwaps select,#novaPharmacySwaps button')].filter(e=>e.getClientRects().length).map(e=>Math.round(e.getBoundingClientRect().height)); const st=q('#npsStatusMsg'); return {empty:empty?r(empty):null, eb:eb?r(eb):null, di:r(di), do:r(do_), tg:r(tg), grids:grids.map(r), acts:acts.map(r), minCtl:Math.min(...ctl), sec:r(q('#novaPharmacySwaps')), status: st? st.getClientRects().length:0}`);
  M('swaps layout', sw);
  okk(5, `5.a ${W}: the empty pharmacies box is one row of ${sw.empty && sw.empty[3]}px (≤80) that carries its action (${sw.eb && sw.eb[3]}px button)`, !!sw.empty && sw.empty[3] <= 80 && !!sw.eb && sw.eb[3] >= 44);
  okk(5, `5.b ${W}: the two direction buttons are one equal segmented control (${sw.di[2]}×${sw.di[3]} and ${sw["do"][2]}×${sw["do"][3]}, same row ${sw.di[1] === sw["do"][1]})`, sw.di[1] === sw["do"][1] && Math.abs(sw.di[2] - sw["do"][2]) <= 1 && sw.di[3] === sw["do"][3] && sw.di[3] >= 44);
  const sameRow = sw.grids.every((g, i) => sw.acts[i] && sw.acts[i][1] + sw.acts[i][3] >= g[1] + g[3] - 4 && sw.acts[i][1] >= g[1]);
  okk(5, `5.c ${W}: each form's button sits in the same band as its fields (${sw.grids.length} forms; field rows ${JSON.stringify(sw.grids.map(g => [g[1], g[1] + g[3]]))}, buttons ${JSON.stringify(sw.acts.map(g => [g[1], g[1] + g[3]]))})`, sw.grids.length === 2 && sameRow);
  okk(5, `5.d ${W}: the card is compact — ${sw.sec[3]}px tall for the whole screen (≤620) and every control is ≥44px (min ${sw.minCtl}px); the empty status line takes no room (${sw.status})`, sw.sec[3] <= 620 && sw.minCtl >= 44 && sw.status === 0);
});

/* ---------- 6. share in the period row + the add-customer button ---------- */
await sec(6, 'share row and add customer', async () => {
  await goAccounts(true); await approveIf('هاني'); await goSec('الفلوس'); await approveIf('هاني'); await sleep(1100);
  const sh = await ev(`const q=s=>document.querySelector(s); const r=e=>{const b=e.getBoundingClientRect(); return [Math.round(b.left),Math.round(b.top),Math.round(b.width),Math.round(b.height)]}; const s=q('#novaRepMoney>.rep-share .rep-share-btn'), top=q('#novaPageView .rep-top'), first=q('#novaRepMoney>.rep-mc'); return {share:r(s), top:r(top), first:r(first)}`);
  M('share vs period row', sh);
  const mid = a => a[1] + a[3] / 2;
  okk(6, `6.a ${W}: the money share is in the period row itself — its centre ${Math.round(mid(sh.share))} within the row ${sh.top[1]}→${sh.top[1] + sh.top[3]} (${sh.share[2]}×${sh.share[3]})`, mid(sh.share) >= sh.top[1] && mid(sh.share) <= sh.top[1] + sh.top[3] && sh.share[3] >= 44 && sh.share[2] >= 44);
  okk(6, `6.b ${W}: no row of its own — the first card starts ${sh.first[1] - (sh.top[1] + sh.top[3])}px under the period row (≤32)`, sh.first[1] - (sh.top[1] + sh.top[3]) <= 32);
  const open = await ev(`document.querySelector('#novaRepMoney>.rep-share .rep-share-btn').click(); return 1`); await sleep(400);
  const pop = await ev(`const p=document.querySelector('#novaRepMoney>.rep-share .rep-share-pop'); if(!p) return null; const r=p.getBoundingClientRect(); return {vis:p.getClientRects().length>0, inView:r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight, w:Math.round(r.width), h:Math.round(r.height), n:p.querySelectorAll('button').length}`);
  M('share menu', pop);
  okk(6, `6.c ${W}: the share menu still opens from there, fully on screen (${JSON.stringify(pop)})`, !!pop && pop.vis && pop.inView && pop.n >= 2);
  await page.keyboard.press('Escape'); await sleep(300);
  await goInv(); await sleep(900);
  const ref = await ev(`const e=[...document.querySelectorAll('#novaPageView button')].find(x=>/إضافة ملاحظة/.test(x.textContent)&&x.getClientRects().length); if(!e) return null; const c=getComputedStyle(e), r=e.getBoundingClientRect(); const o={}; ['backgroundColor','color','borderTopWidth','borderTopColor','fontSize','fontWeight','borderTopLeftRadius'].forEach(k=>o[k]=c[k]); o.h=Math.round(r.height); return o`);
  await goAccounts(); await goCust(); await sleep(900); await shotN('r138-6-cust');
  const add = await cs1('#novaCustAdd', ['backgroundColor', 'color', 'borderTopWidth', 'borderTopColor', 'fontSize', 'fontWeight', 'borderTopLeftRadius']);
  M('add-customer vs another sub button', { add, ref });
  okk(6, `6.d ${W}: «إضافة عميل» is an outlined button — white fill (${add.backgroundColor}), green text (${add.color}) and border (${add.borderTopWidth} ${add.borderTopColor}), ${add.h}px tall`, add.backgroundColor === 'rgb(255, 255, 255)' && /rgb\(20, 105, 58\)/.test(add.color) && parseFloat(add.borderTopWidth) >= 1 && add.h >= 44);
  const same = ['backgroundColor', 'color', 'borderTopWidth', 'borderTopColor', 'fontWeight', 'borderTopLeftRadius'].every(k => add[k] === ref[k]);
  okk(6, `6.e ${W}: it matches the other sub-section buttons exactly (fill, text, border, radius, weight; ref ${ref.h}px / this ${add.h}px, font ${add.fontSize} vs ${ref.fontSize})`, same && Math.abs(add.h - ref.h) <= 2);
});
/* ====================== summary ====================== */
for (let i = 1; i <= 6; i++) { if (!A118[i - 1].length && run(i)) console.log('FAIL [item ' + i + '] no assertion ran'); }
const fails = A118.flat().filter(x => !x).length + errors.filter(e => !/ResizeObserver|Failed to load resource|net::/.test(e)).length;
console.log(fails ? 'FAIL ' + fails : 'ALL PASS ' + A118.flat().length);
console.log('console errors', JSON.stringify(errors.slice(0, 5)));
await browser.close();
process.exit(fails ? 1 : 0);
