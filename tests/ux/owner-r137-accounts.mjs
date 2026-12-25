// OWNER-R137 (Nova fan-boy 4 of 4, second pass, Accounts): 8 items — composed short screens, no tofu, share as a button, empty top sellers, quiet green buttons, income title, expense reason in full, breathing room; real mouse + keyboard at FB_W x FB_H (1366 and 1920).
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


/* ====================== R137 sections (fan-boy 4 of 4, second pass): composed short screens, no tofu, buttons, empty states, wording, crowding ====================== */
const topOf = sel => ev(`const e=document.querySelector(arg); if(!e||!e.getClientRects().length) return null; const r=e.getBoundingClientRect(); return [Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)]`, sel);
const cs1 = (sel, props) => ev(`const e=document.querySelector(arg.s); if(!e) return null; const c=getComputedStyle(e); const o={}; arg.p.forEach(k=>o[k]=c[k]); const r=e.getBoundingClientRect(); o.w=Math.round(r.width); o.h=Math.round(r.height); return o`, { s: sel, p: props });
const seedExp = () => ev(`const A=window.NovaSupplierAccounts.createSupplierAccounts(localStorage,'nova.supplierAccounts',{categories:['rent','utilities','salaries','cleaning','transport','maintenance','other']});
  const mk=(id,amt,cat,doc,by)=>{ try{ A.addExpense({id,amount:amt,category:cat,document:doc,createdBy:by,note:''}); }catch(e){} };
  mk('r137-e1',420,'rent','إيصال-1','u-a'); mk('r137-e2',130,'utilities','فاتورة-كهرباء-2026-12','u-a'); mk('r137-e3',75,'cleaning','إيصال-3','u-a'); mk('r137-e4',60,'cleaning','إيصال-4','u-a');
  try{ A.rejectExpense('r137-e3','u-b','مرفوض لأن الإيصال غير واضح ومش مطابق للفئة المكتوبة — ارفع صورة أوضح وسجّله تاني'); }catch(e){}
  try{ A.approveExpense('r137-e2','u-b'); }catch(e){}
  return A.expenses().length`);
/* the blank under the last block of the screen (the part of the page the content does not reach) */
const BLANK = `const v=document.getElementById('novaPageView'); const vr=v.getBoundingClientRect(); const reserve=(vr.bottom>innerHeight-20?70:14); let last=0; for(const c of v.children){ if(!c.getClientRects().length||c.classList.contains('nx-rail')) continue; const cs=getComputedStyle(c); if(cs.position==='fixed'||cs.position==='absolute') continue; const r=c.getBoundingClientRect(); if(r.height>0&&r.bottom>last) last=r.bottom; } return {blank:Math.max(0,Math.round(vr.bottom-reserve-last)), over:Math.round(last-(vr.bottom-reserve)), vh:innerHeight};`;
const blankNow = () => ev(BLANK);
const typeIn = async (sel, v) => { await page.locator(sel).first().fill(v); await sleep(700); };

/* ---------- 1. the short screens are composed, not abandoned ---------- */
await sec(1, 'composed screens', async () => {
  await goAccounts(true); await approveIf('هاني'); await seedExp(); await sleep(300);
  await goSec('الملخص'); await sleep(1000); await shotN('r137-1-summary');
  const hk = await ev(`const tr=e=>{const r=document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect()}; return ['net','sales','profit'].map(k=>{ const c=document.querySelector('#novaKpiPeriod .nova-kpi[data-kpi='+k+']'); if(!c) return null; const r=c.getBoundingClientRect(), ch=c.querySelector('.nova-kpi-delta'), f=tr(c.querySelector('strong')); const cr=ch?ch.getBoundingClientRect():null; return {k, w:Math.round(r.width), chipFromLeft: cr?Math.round(cr.left-r.left):null, chipH: cr?Math.round(cr.height):0, gap: cr?Math.round(f.left-cr.right):Math.round(f.left-r.left), figFromRight: Math.round(r.right-f.right)} })`);
  M('hero cards (figure group on the start side, change chip on the other)', hk);
  okk(1, `1.a ${W}: every hero card is two-sided — the change chip sits at the far edge (≤40px from it) and the empty run between chip and figure is ≤45% of the card (${JSON.stringify(hk.map(x => x && [x.chipFromLeft, x.gap, x.w]))})`, hk.every(x => x && x.chipFromLeft !== null && x.chipFromLeft <= 40 && x.gap <= x.w * 0.45));
  /* money */
  await goSec('الفلوس'); await approveIf('هاني'); await sleep(1100); await shotN('r137-1-money');
  const mn = await ev(`const q=s=>document.querySelector(s); const r=e=>{const b=e.getBoundingClientRect(); return [Math.round(b.left),Math.round(b.top),Math.round(b.width),Math.round(b.height)]}; const pay=q('#nxMoneyPay'), dl=q('#nxMoneyDlv'); const chips=[...pay.querySelectorAll('.nx-split-l:not(.nx-split-c) i')].map(r), cells=[...dl.querySelectorAll('.nx-dc')].map(r), bar=pay.querySelector('.nx-mix'); const pr=r(pay); const gaps=a=>a.slice(1).map((x,i)=>Math.round(Math.abs(a[i][0]-(x[0]+x[2])))); return {pay:pr, chipsW:[...new Set(chips.map(c=>c[2]))], chips:chips.length, chipGap:gaps(chips), cells:cells.length, cellW:[...new Set(cells.map(c=>c[2]))], cellGap:gaps(cells), bar: bar?r(bar):null, padL:Math.round(chips[0][0]-pr[0]), tiles:[...document.querySelectorAll('#novaRepMoney>.rep-mc:not(.nx-mc2)')].map(r)}`);
  M('money layout', mn);
  okk(1, `1.b ${W}: payment methods are equal cells (${mn.chips} cells, widths ${JSON.stringify(mn.chipsW)}) under a mix bar that spans the card (${mn.bar && mn.bar[2]} of ${mn.pay[2]}px); the delivery line is ${mn.cells} equal cells (${JSON.stringify(mn.cellW)})`, mn.chips >= 4 && mn.chipsW.length === 1 && !!mn.bar && mn.bar[2] >= mn.pay[2] * 0.9 && mn.cells === 4 && mn.cellW.length === 1);
  const b1 = await blankNow(); M('blank under the money screen', b1);
  okk(1, `1.c ${W}: the money screen reaches the bottom of the screen (blank under it ${b1.blank}px; was 300–500px)`, b1.blank <= 48);
  /* income statement */
  await goSec('قائمة الدخل'); await sleep(1000); await shotN('r137-1-income');
  const inc = await ev(`const q=s=>document.querySelector(s); const r=e=>{const b=e.getBoundingClientRect(); return [Math.round(b.left),Math.round(b.top),Math.round(b.width),Math.round(b.height)]}; const c=q('#novaIncomeCard'); const t=c.querySelector('.ni-tbl-wrap'), s=c.querySelector('.nx-inc-side'); return {card:r(c), table:t&&r(t), side:s&&r(s), tiles:s?s.querySelectorAll('.nx-is').length:0, bars:s?s.querySelectorAll('.nx-mix').length:0}`);
  M('income statement layout', inc);
  okk(1, `1.d ${W}: the statement card fills the column (${inc.card[2]}px) — the table takes ${inc.table && Math.round(100 * inc.table[2] / inc.card[2])}% and the figures panel ${inc.side && Math.round(100 * inc.side[2] / inc.card[2])}% (${inc.tiles} blocks, split bar ${inc.bars})`, inc.card[2] >= (W >= 1900 ? 1200 : 1000) && inc.table && inc.side && inc.table[2] >= inc.card[2] * 0.4 && inc.side[2] >= inc.card[2] * 0.3 && inc.tiles >= 4 && inc.bars === 1);
  const b2 = await blankNow(); M('blank under the income screen', b2);
  okk(1, `1.e ${W}: nothing is left blank under it (${b2.blank}px)`, b2.blank <= 48);
  /* expenses */
  await goSec('المصروفات'); await approveIf('هاني'); await sleep(1100); await ev(`const b=document.querySelector('[data-nsa-filter=all]'); b&&b.click()`); await sleep(500); await shotN('r137-1-exp');
  const ex = await ev(`const q=s=>document.querySelector(s); const r=e=>{const b=e.getBoundingClientRect(); return [Math.round(b.left),Math.round(b.top),Math.round(b.width),Math.round(b.height)]}; const sct=q('#novaExpensesSection'), tot=q('#nxExpTot'); const bars=[...tot.querySelectorAll('.nx-bar')].map(r); return {sec:r(sct), tot:r(tot), bars, filters:[...sct.querySelectorAll('.nsa-filters .nsa-filter-btn')].map(e=>Math.round(e.getBoundingClientRect().width))}`);
  M('expenses layout', ex);
  okk(1, `1.f ${W}: the totals card spans the section (${ex.tot[2]} of ${ex.sec[2]}px) with a bar per category (${ex.bars.length} bar, ${ex.bars[0] && ex.bars[0][2]}px wide) and the six filters share the row (${JSON.stringify([...new Set(ex.filters)])})`, ex.tot[2] >= ex.sec[2] * 0.9 && ex.bars.length >= 1 && ex.bars[0][2] >= ex.tot[2] * 0.35 && new Set(ex.filters).size <= 2);
  const b3 = await blankNow(); M('blank under the expenses screen', b3);
  okk(1, `1.g ${W}: the expenses screen reaches the bottom (${b3.blank}px)`, b3.blank <= 48);
  /* suppliers with a short result */
  await goSec('الموردين'); await sleep(1100); await typeIn('#nsaSupSearch', 'أوميت'); await shotN('r137-1-sup');
  const b4 = await blankNow(); M('blank under suppliers (one result)', b4);
  okk(1, `1.h ${W}: a short supplier result still ends at the bottom of the screen (${b4.blank}px under it)`, b4.blank <= 48);
  await typeIn('#nsaSupSearch', '');
  /* customers with a short result */
  await goAccounts(); await goCust(); await sleep(900); await typeIn('#novaFilter', 'محمد'); await shotN('r137-1-cust');
  const b5 = await blankNow(); const rows = await ev(`return document.querySelectorAll('#novaPageView .nova-panel.nx-fill tbody tr').length`); M('blank under customers (short result)', { rows, ...b5 });
  okk(1, `1.i ${W}: a short customer list (${rows} rows) ends at the bottom of the screen (${b5.blank}px under it)`, b5.blank <= 48);
  await typeIn('#novaFilter', '');
  /* invoices */
  await goInv(); await sleep(1100); await shotN('r137-1-inv');
  const b6 = await blankNow(); M('blank under invoices', b6);
  okk(1, `1.j ${W}: the invoices screen ends at the bottom of the screen (${b6.blank}px under it)`, b6.blank <= 48);
  await goAccounts(); await approveIf('هاني');
});

/* ---------- 2. no empty squares (tofu) anywhere ---------- */
await sec(2, 'no tofu', async () => {
  const SCAN = `const any=/[\\u2190-\\u21FF\\u2300-\\u23FF\\u25A0-\\u27BF\\u2900-\\u2BFF\\u{1F000}-\\u{1FAFF}\\uFE0F]/u; const bad=[]; const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT); let t; while(t=w.nextNode()){ const e=t.parentElement; if(!e||!e.getClientRects().length||e.closest('script,style,svg')||!e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})) continue; if(e.classList.contains('nx-g')) continue; const m=t.textContent.match(any); if(m) bad.push((e.id?'#'+e.id:e.tagName.toLowerCase()+'.'+((typeof e.className==='string'&&e.className.trim().split(/\\s+/)[0])||''))+' «'+t.textContent.trim().slice(0,30)+'»'); } const drawn=[...document.querySelectorAll('.nx-g')].filter(e=>e.getClientRects().length).map(e=>{ const cs=getComputedStyle(e); const r=e.getBoundingClientRect(); return {c:e.textContent, mask:/url\\(/.test(cs.webkitMaskImage||cs.maskImage||''), w:Math.round(r.width)} }); const pseudo=[]; for(const e of document.querySelectorAll('#novaPageView *,.nx-rail *')){ for(const p of ['::before','::after']){ const c=getComputedStyle(e,p).content; if(c&&c!=='none'&&c!=='normal'&&any.test(c)&&e.getClientRects().length) pseudo.push(e.tagName+p) } } return {bad, drawn:drawn.length, undrawn:drawn.filter(x=>!x.mask||x.w<6).length, pseudo}`;
  let all = []; let drawn = 0, undrawn = 0, pseudo = [];
  const scan = async lab => { const o = await ev(SCAN); drawn += o.drawn; undrawn += o.undrawn; pseudo = pseudo.concat(o.pseudo); if (o.bad.length) all.push(lab + ': ' + o.bad.join(' | ')); };
  await goAccounts(true); await approveIf('هاني'); await seedExp();
  for (const n of ['الملخص', 'المبيعات', 'الربح والراكد', 'قائمة الدخل', 'الفلوس', 'المصروفات', 'الموردين', 'الاستلاف والتبديل']) { await goSec(n); await approveIf('هاني'); await sleep(900); await scan(n); }
  const u1 = await ev(`const b=document.getElementById('nxUndoBtn'); return b?{svg:!!b.querySelector('svg'), chars:/[\\u21b6]/.test(b.textContent), w:Math.round(b.getBoundingClientRect().width)}:null`);
  M('undo button', u1);
  okk(2, `2.a ${W}: the undo button draws its arrow (svg ${u1 && u1.svg}) and carries no ↶ character (${u1 && u1.chars})`, !!u1 && u1.svg && !u1.chars);
  await goAccounts(); await goCust(); await sleep(900); await scan('customers');
  await goInv(); await sleep(900); await scan('invoices');
  /* windows */
  await goAccounts(); await goCust(); await sleep(700);
  await ev(`for(let i=0;i<6;i++) window.__nxK.ev('expt',{item:'سطر '+i,chg:'تجربة',scope:'reports'}); return 1`);
  await page.locator('#nxActLogBtn').first().click(); await sleep(700); await scan('log window'); await page.keyboard.press('Escape'); await sleep(400);
  await page.locator('[data-cust-detail="DEMO-a3"]').first().click(); await sleep(800); await scan('customer detail'); await page.keyboard.press('Escape'); await sleep(500);
  if (await ev('return !!document.getElementById("novaCustDetail")')) { await page.keyboard.press('Escape'); await sleep(400); }
  await page.locator('[data-pay-debt="DEMO-a3"]').first().click(); await sleep(700); await scan('pay window'); await page.keyboard.press('Escape'); await sleep(500);
  M('symbols drawn as icons / not drawn / left as text', { drawn, undrawn, left: all });
  okk(2, `2.b ${W}: every symbol on all 8 sections, customers, invoices and 3 windows is a drawn icon (${drawn} drawn, ${undrawn} undrawn) — none is left as a character that a font may not carry (${all.length ? all.join(' ;; ') : 'none left'})`, all.length === 0 && undrawn === 0 && drawn >= 8 && pseudo.length === 0);
  await goAccounts(); await approveIf('هاني');
});

/* ---------- 3. the share control is a button ---------- */
await sec(3, 'share looks like a button', async () => {
  await goAccounts(true); await approveIf('هاني'); const res = [];
  for (const n of ['المبيعات', 'الربح والراكد', 'الفلوس', 'الاستلاف والتبديل']) {
    await goSec(n); await approveIf('هاني'); await sleep(900);
    const o = await ev(`return [...document.querySelectorAll('#novaPageView .rep-share-btn')].filter(b=>b.getClientRects().length).map(b=>{ const c=getComputedStyle(b), r=b.getBoundingClientRect(); const a=s=>{const m=s.match(/rgba?\\(([^)]+)\\)/); if(!m) return 0; const p=m[1].split(',').map(Number); return p.length>3?p[3]:1}; return {t:b.textContent.trim(), w:Math.round(r.width), h:Math.round(r.height), bw:parseFloat(c.borderTopWidth), border:a(c.borderTopColor), bg:a(c.backgroundColor)} })`);
    o.forEach(x => res.push({ sec: n, ...x }));
  }
  M('share buttons', res);
  okk(3, `3.a ${W}: ${res.length} share controls in 4 sections are ≥44×44 with a visible name, a visible border (1.5px declared, drawn as ≥1 device px) and a fill (${JSON.stringify(res.map(x => [x.w, x.h, x.bw, x.bg]))})`, res.length >= 4 && res.every(x => x.w >= 44 && x.h >= 44 && /مشاركة/.test(x.t) && x.bw >= 1 && x.border > 0.5 && x.bg > 0.5));
  await shotN('r137-3-share');
});

/* ---------- 4. top sellers, empty ---------- */
await sec(4, 'top sellers empty', async () => {
  await goAccounts(true); await approveIf('هاني'); await goSec('المبيعات'); await approveIf('هاني'); await sleep(800);
  await page.locator('#novaPageView .rep-top .rep-pill', { hasText: 'اختار تاريخ' }).click(); await sleep(400);
  await page.locator('[data-rep-from]').fill('01/01/2026'); await page.locator('[data-rep-to]').fill('02/01/2026'); await page.locator('.rep-per-ok').click(); await sleep(1100);
  const e = await ev(`const t=document.getElementById('novaTopSellers'); const b=t&&t.querySelector('[data-nx-emp=top] button'); const r=b&&b.getBoundingClientRect(); return {msg:t?/لا مبيعات في هذه الفترة/.test(t.textContent):false, btn:b?b.textContent.trim():null, h:r?Math.round(r.height):0, w:r?Math.round(r.width):0}`);
  M('top sellers empty state', e); await shotN('r137-4-empty');
  okk(4, `4.a ${W}: the empty top-sellers state («لا مبيعات في هذه الفترة») carries a ≥44px button («${e.btn}», ${e.w}×${e.h})`, e.msg && !!e.btn && e.h >= 44);
  await page.locator('#novaTopSellers [data-nx-emp=top] button').click(); await sleep(1100);
  const a = await ev(`const t=document.getElementById('novaTopSellers'); return {rows:t?t.querySelectorAll('[data-top-row]').length:0, active:(document.querySelector('#novaPageView .rep-top .rep-pill.active')||{}).textContent}`);
  okk(4, `4.b ${W}: the button widens the period («${a.active}») and the top sellers appear (${a.rows} rows)`, /الشهر/.test(a.active || '') && a.rows >= 1);
  await goSec('الملخص'); await approveIf('هاني');
});

/* ---------- 5. the green fills step back ---------- */
await sec(5, 'quiet buttons', async () => {
  await goAccounts(true); await approveIf('هاني'); await seedExp(); const found = [];
  const BTN = `const lum=c=>{const m=c.match(/rgba?\\(([^)]+)\\)/); const p=m[1].split(',').map(Number); const f=v=>{v/=255; return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)}; return {l:0.2126*f(p[0])+0.7152*f(p[1])+0.0722*f(p[2]), a:p.length>3?p[3]:1, rgb:p.slice(0,3)}}; const ratio=(a,b)=>{const x=Math.max(a,b), y=Math.min(a,b); return (x+0.05)/(y+0.05)}; return [...document.querySelectorAll('#novaPageView .btn-primary, #novaPageView .nx-emp-act .btn, #novaPageView .ni-bar button, #novaPageView [data-nsa-act=addexp], #novaPageView [data-nsa-act=addsup]')].filter(b=>b.getClientRects().length&&b.getBoundingClientRect().height>0).map(b=>{ const c=getComputedStyle(b), bg=lum(c.backgroundColor), fg=lum(c.color); return {t:b.textContent.trim().slice(0,24), h:Math.round(b.getBoundingClientRect().height), solid: bg.a>0.5 && bg.l<0.6 && bg.rgb[1]>bg.rgb[0]+30, bgL:+bg.l.toFixed(2), ratio:+ratio(bg.a>0.5?bg.l:1, fg.l).toFixed(1), border:c.borderTopColor, bw:c.borderTopWidth, fs:parseFloat(c.fontSize)} })`;
  for (const n of ['الملخص', 'المبيعات', 'الربح والراكد', 'قائمة الدخل', 'الفلوس', 'المصروفات', 'الموردين', 'الاستلاف والتبديل']) { await goSec(n); await approveIf('هاني'); await sleep(900); (await ev(BTN)).forEach(x => found.push({ sec: n, ...x })); }
  await goSec('المصروفات'); await page.locator('[data-nsa-filter=paid]').first().click(); await sleep(500); (await ev(BTN)).forEach(x => found.push({ sec: 'مصروفات (فاضي)', ...x }));
  await goAccounts(); await goInv(); await sleep(800); await typeIn('#novaFilter', 'zzzz-لا-يوجد'); (await ev(BTN)).forEach(x => found.push({ sec: 'فواتير (فاضي)', ...x })); await typeIn('#novaFilter', '');
  M('primary / call-to-action buttons', found);
  const solid = found.filter(x => x.solid);
  okk(5, `5.a ${W}: ${found.length} call-to-action buttons seen in the sub screens, none is a solid green fill (${solid.length}: ${solid.map(x => x.sec + '/' + x.t).join(', ') || 'none'})`, found.length >= 6 && solid.length === 0);
  okk(5, `5.b ${W}: they all keep a ≥44px touch target and ≥4.5:1 text (min height ${Math.min(...found.map(x => x.h))}px, min ratio ${Math.min(...found.map(x => x.ratio))})`, found.every(x => x.h >= 44 && x.ratio >= 4.5));
  await goAccounts(); await approveIf('هاني'); await goSec('الملخص'); await sleep(900); const k = await cs1('#novaKpiPeriod .nova-kpi[data-kpi=net] strong', ['fontSize']);
  okk(5, `5.c ${W}: the hero figure (${k && k.fontSize}) is bigger than any button text (${Math.max(...found.map(x => x.fs))}px)`, !!k && parseFloat(k.fontSize) >= 30 && found.every(x => x.fs <= 16));
});

/* ---------- 6. the income statement names the period ---------- */
await sec(6, 'income title', async () => {
  await goAccounts(true); await approveIf('هاني'); await goSec('قائمة الدخل'); await approveIf('هاني'); await sleep(1000);
  const MONS = 'يناير|فبراير|مارس|أبريل|مايو|يونيو|يوليو|أغسطس|سبتمبر|أكتوبر|نوفمبر|ديسمبر';
  const t1 = await ev(`return {title:document.querySelector('#novaIncomeCard .ni-title').textContent.trim(), note:(document.querySelector('#novaIncomeCard .nx-inc-per')||{}).textContent||'', active:(document.querySelector('#novaPageView .rep-top .rep-pill.active')||{}).textContent}`);
  M('income title with «اليوم» selected', t1); await shotN('r137-6-today');
  okk(6, `6.a ${W}: with «${t1.active}» selected the title names the month it covers («${t1.title}», no «شهرية») and a line says the statement is the whole month and the selected period is part of it («${t1.note.slice(0, 70)}»)`, /اليوم/.test(t1.active) && new RegExp('^قائمة الدخل — (' + MONS + ') \\d{4}$').test(t1.title) && !/شهرية/.test(t1.title) && /اليوم/.test(t1.note) && /للشهر كله/.test(t1.note));
  await page.locator('#novaPageView .rep-top .rep-pill', { hasText: /^الشهر$/ }).click(); await sleep(1100);
  const t2 = await ev(`return {title:document.querySelector('#novaIncomeCard .ni-title').textContent.trim(), note:!!document.querySelector('#novaIncomeCard .nx-inc-per'), active:(document.querySelector('#novaPageView .rep-top .rep-pill.active')||{}).textContent}`);
  M('income title with «الشهر» selected', t2);
  okk(6, `6.b ${W}: with «${t2.active}» selected the title is the same month («${t2.title}») and the explanatory line is gone (${t2.note})`, /الشهر/.test(t2.active) && t2.title === t1.title && t2.note === false);
  await page.locator('#novaPageView .rep-top .rep-pill', { hasText: /^اليوم$/ }).click(); await sleep(700);
});

/* ---------- 7. the reason of an expense is shown in full ---------- */
await sec(7, 'expense reason in full', async () => {
  await goAccounts(true); await approveIf('هاني'); await seedExp(); await goSec('المصروفات'); await approveIf('هاني'); await sleep(1000);
  await ev(`const b=document.querySelector('[data-nsa-filter=all]'); b&&b.click()`); await sleep(500); await shotN('r137-7-exp');
  const g = await ev(`const rows=[...document.querySelectorAll('#novaExpensesSection tbody tr')]; const out=rows.map(tr=>{ const td=tr.children[4], el=td&&td.querySelector('.nsa-1l'); const r=tr.getBoundingClientRect(); const o={h:Math.round(r.height)}; if(el){ const cs=getComputedStyle(el); o.reason=el.textContent.trim().slice(0,30); const g=document.createRange(); g.selectNodeContents(el); const tb=g.getBoundingClientRect(), rb=tr.getBoundingClientRect(); o.overflowX=el.scrollWidth>el.clientWidth+1; o.overflowY=tb.bottom>rb.bottom||tb.top<rb.top; o.ellipsis=cs.textOverflow==='ellipsis'&&cs.overflow!=='visible'; o.lines=Math.round(el.getBoundingClientRect().height/parseFloat(cs.lineHeight)); o.full=el.textContent.trim().length; } return o; }); return out;`);
  M('expense rows', g);
  const rj = g.find(x => x.reason);
  okk(7, `7.a ${W}: the rejection reason shows in full — not cut by dots (ellipsis ${rj && rj.ellipsis}), not clipped (${rj && (rj.overflowX || rj.overflowY)}), on ${rj && rj.lines} lines`, !!rj && !rj.ellipsis && !rj.overflowX && !rj.overflowY && rj.lines >= 2 && rj.lines <= 4);
  okk(7, `7.b ${W}: the row grows with the text but stays a row (heights ${g.map(x => x.h).join('/')}; ≤140px, others ≥56px)`, g.every(x => x.h <= 140 && x.h >= 56));
});

/* ---------- 8. room to breathe: money chips, delivery line, the log table ---------- */
await sec(8, 'crowding', async () => {
  await goAccounts(true); await approveIf('هاني'); await goSec('الفلوس'); await approveIf('هاني'); await sleep(1100);
  const mg = await ev(`const q=s=>document.querySelector(s); const rr=e=>e.getBoundingClientRect(); const pay=q('#nxMoneyPay'), dl=q('#nxMoneyDlv'); const rowGap=els=>{ const r=els.map(rr); let min=1e9; for(let i=0;i<r.length;i++) for(let j=i+1;j<r.length;j++){ const sameRow=Math.abs(r[i].top-r[j].top)<6; const g=sameRow?Math.max(r[j].left-r[i].right, r[i].left-r[j].right): Math.max(r[j].top-r[i].bottom, r[i].top-r[j].bottom); if(g>=-1 && g<min) min=g; } return Math.round(min)}; const chips=[...pay.querySelectorAll('.nx-split-l:not(.nx-split-c) i')], cells=[...dl.querySelectorAll('.nx-dc')]; const cp=getComputedStyle(chips[0]); return {chipGap:rowGap(chips), cellGap:rowGap(cells), chipPad:cp.paddingTop+' '+cp.paddingLeft, cardPad:getComputedStyle(pay).paddingLeft, chipH:Math.round(rr(chips[0]).height), cellH:Math.round(rr(cells[0]).height), dlvNote:!!dl.querySelector('.nx-dn')}`);
  M('money breathing room', mg);
  okk(8, `8.a ${W}: payment-method cells are ≥12px apart (${mg.chipGap}px), ≥56px tall (${mg.chipH}px), the delivery cells ≥12px apart (${mg.cellGap}px), ≥56px tall (${mg.cellH}px)`, mg.chipGap >= 12 && mg.cellGap >= 12 && mg.chipH >= 56 && mg.cellH >= 56);
  await ev(`for(let i=0;i<30;i++) window.__nxK.ev('expt',{item:'تصدير تجريبي رقم '+i+' (nova-rx-report-'+i+'.xlsx 2.6 MB)',chg:'سطر '+i,scope:'reports'}); return 1`);
  await page.locator('#nxActLogBtn').first().click(); await sleep(800); await shotN('r137-8-log');
  const lg = await ev(`const rows=[...document.querySelectorAll('#nxActLog tbody tr')].filter(r=>r.getClientRects().length); const th=[...document.querySelectorAll('#nxActLog thead th')].map(e=>Math.round(e.getBoundingClientRect().left)); const lastTh=th[th.length-1]; const amt=rows.map(r=>{ const td=r.children[r.children.length-1]; const b=td.querySelector('bdi'); const rg=document.createRange(); if(b) rg.selectNodeContents(b); const lh=parseFloat(getComputedStyle(td).lineHeight)||20; const rs=[...rg.getClientRects()]; return {oneLine: b? (rs.length<=1 || Math.max(...rs.map(x=>x.top))-Math.min(...rs.map(x=>x.top))<4) : true, left:Math.round(td.getBoundingClientRect().left), w:Math.round(td.getBoundingClientRect().width), h:Math.round(r.getBoundingClientRect().height), padT:parseFloat(getComputedStyle(td).paddingTop)} }); const cols=[0,1,2,3,4].map(i=>[...new Set(rows.map(r=>Math.round(r.children[i].getBoundingClientRect().left)))].length); return {n:rows.length, amtOne:amt.every(x=>x.oneLine), amtLeft:[...new Set(amt.map(x=>x.left))], thLast:lastTh, amtW:Math.min(...amt.map(x=>x.w)), rowH:[Math.min(...amt.map(x=>x.h)), Math.max(...amt.map(x=>x.h))], padT:Math.min(...amt.map(x=>x.padT)), colAlign:cols}`);
  M('log table', lg);
  okk(8, `8.b ${W}: the amount is on one line in all ${lg.n} lines (${lg.amtOne}) in a column ≥110px wide (${lg.amtW}px), aligned under its heading (${JSON.stringify(lg.amtLeft)} vs ${lg.thLast})`, lg.n >= 20 && lg.amtOne && lg.amtW >= 110 && lg.amtLeft.length === 1 && Math.abs(lg.amtLeft[0] - lg.thLast) <= 2);
  okk(8, `8.c ${W}: every column starts at one x in every row (${JSON.stringify(lg.colAlign)}) and the rows have ≥14px padding (${lg.padT}px) — heights ${lg.rowH[0]}–${lg.rowH[1]}px`, lg.colAlign.every(x => x === 1) && lg.padT >= 14);
  await page.keyboard.press('Escape'); await sleep(400);
});
/* ====================== summary ====================== */
for (let i = 1; i <= 8; i++) { if (!A118[i - 1].length && run(i)) console.log('FAIL [item ' + i + '] no assertion ran'); }
const fails = A118.flat().filter(x => !x).length + errors.filter(e => !/ResizeObserver|Failed to load resource|net::/.test(e)).length;
console.log(fails ? 'FAIL ' + fails : 'ALL PASS ' + A118.flat().length);
console.log('console errors', JSON.stringify(errors.slice(0, 5)));
await browser.close();
process.exit(fails ? 1 : 0);
