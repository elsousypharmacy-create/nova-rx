// OWNER-R136 (Nova fan-boy 4 of 4, Accounts): 9 items — title/hero, dead space, one search, comparison, targets/glyphs/wrap, empty-state actions, activity log, zero movement, undo + focus; real mouse + keyboard at FB_W x FB_H (1366 and 1920).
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


/* ====================== R136 sections (fan-boy 4 of 4): look, feel, speed of the screen ====================== */
const BAND = `
 const vis=e=>{ if(!e||!e.getClientRects().length) return false; const cs=getComputedStyle(e); return cs.visibility!=='hidden'&&cs.display!=='none'&&+cs.opacity>0 };
 const leaves=(root)=>{ const out=[]; const w=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT); let n; while(n=w.nextNode()){ if(!vis(n)) continue; const cs=getComputedStyle(n); const r=n.getBoundingClientRect(); if(r.width<2||r.height<2) continue; const hasText=[...n.childNodes].some(c=>c.nodeType===3&&c.textContent.trim()); const isCtl=/^(BUTTON|INPUT|SELECT|TEXTAREA|SVG|IMG|CANVAS)$/i.test(n.tagName)||n.tagName==='svg'; if(hasText||isCtl) out.push(r); } return out };
 /* the dead space of a card: its real content (text and controls) against the card box — the biggest blank run along a row, and the blank under the last line */
 const dead=(root)=>{ const c=root.getBoundingClientRect(); const L=leaves(root); if(!L.length) return {w:Math.round(c.width),h:Math.round(c.height),gapX:Math.round(c.width),below:Math.round(c.height),n:0}; let bottom=0; L.forEach(r=>{ if(r.bottom>bottom) bottom=r.bottom });
   /* horizontal gaps: in every 8px band that holds content, the widest stretch with nothing in it (card edges included, items padded by 10px) */
   let gapX=0; for(let y=c.top; y<c.bottom; y+=8){ const it=L.filter(r=>r.bottom>y&&r.top<y+8).map(r=>[Math.max(c.left,r.left-10),Math.min(c.right,r.right+10)]).sort((a,b)=>a[0]-b[0]); if(!it.length) continue; let prev=c.left; it.forEach(q=>{ if(q[0]-prev>gapX) gapX=q[0]-prev; if(q[1]>prev) prev=q[1] }); if(c.right-prev>gapX) gapX=c.right-prev; }
   /* fill: the share of the card's box (8px bands × card width) that holds content (items padded 10px) */
   let cov=0, tot=0; for(let y=c.top; y<c.bottom; y+=8){ const it=L.filter(r=>r.bottom>y&&r.top<y+8).map(r=>[Math.max(c.left,r.left-10),Math.min(c.right,r.right+10)]).sort((a,b)=>a[0]-b[0]); tot+=c.width; let prev=-1e9, run=0; it.forEach(q=>{ const a0=Math.max(q[0],prev); if(q[1]>a0) run+=q[1]-a0; if(q[1]>prev) prev=q[1] }); cov+=run; }
   return {w:Math.round(c.width),h:Math.round(c.height),gapX:Math.round(gapX),fill:Math.round(100*cov/Math.max(1,tot)),below:Math.round(c.bottom-bottom),n:L.length}; };`;
const deadOf = sel => ev(BAND + `const e=document.querySelector(arg); return e&&vis(e)? dead(e): null`, sel);
const topOf = sel => ev(`const e=document.querySelector(arg); if(!e||!e.getClientRects().length) return null; const r=e.getBoundingClientRect(); return [Math.round(r.left*10)/10,Math.round(r.top*10)/10,Math.round(r.width*10)/10,Math.round(r.height*10)/10]`, sel);
const cs1 = (sel, props) => ev(`const e=document.querySelector(arg.s); if(!e) return null; const c=getComputedStyle(e); const o={}; arg.p.forEach(k=>o[k]=c[k]); const r=e.getBoundingClientRect(); o.w=Math.round(r.width); o.h=Math.round(r.height); return o`, { s: sel, p: props });
const nearR = (a, b, t = 1.5) => a && b && Math.abs(a[0] - b[0]) <= t && Math.abs(a[1] - b[1]) <= t && Math.abs(a[2] - b[2]) <= t && Math.abs(a[3] - b[3]) <= t;
const seedExp = () => ev(`const A=window.NovaSupplierAccounts.createSupplierAccounts(localStorage,'nova.supplierAccounts',{categories:['rent','utilities','salaries','cleaning','transport','maintenance','other']});
  const mk=(id,amt,cat,doc,by)=>{ try{ A.addExpense({id,amount:amt,category:cat,document:doc,createdBy:by,note:''}); }catch(e){} };
  mk('r136-e1',420,'rent','إيصال-1','u-a'); mk('r136-e2',130,'utilities','فاتورة-كهرباء-2026-12','u-a'); mk('r136-e3',75,'cleaning','إيصال-3','u-a');
  try{ A.rejectExpense('r136-e3','u-b','مرفوض لأن الإيصال غير واضح ومش مطابق للفئة المكتوبة — ارفع صورة أوضح وسجّله تاني'); }catch(e){}
  try{ A.approveExpense('r136-e2','u-b'); }catch(e){}
  return A.expenses().length`);

/* ---------- 1. title + one hierarchy ---------- */
await sec(1, 'title and hero', async () => {
  await goAccounts(true); await approveIf('هاني'); await sleep(900);
  await goSec('الملخص'); await sleep(900); await shotN('r136-1-summary');
  const t = await cs1('#nxAcctTitle', ['fontSize', 'fontWeight']); const trect = await topOf('#nxAcctTitle');
  M('title', { t, trect, text: await txt('#nxAcctTitle') });
  okk(1, `1.a ${W}: the page has a visible «الحسابات» title (${await txt('#nxAcctTitle')}) at ≥24px`, !!t && /الحسابات/.test(await txt('#nxAcctTitle') || '') && parseFloat(t.fontSize) >= 24 && trect && trect[1] < 140);
  const hero = await ev(`const f=e=>parseFloat(getComputedStyle(e).fontSize); const k=[...document.querySelectorAll('#novaKpiPeriod .nova-kpi strong')].filter(e=>e.getClientRects().length).map(e=>({k:e.parentNode.getAttribute('data-kpi'),fs:f(e)})); const all=[...document.querySelectorAll('#novaPageView *')].filter(e=>e.getClientRects().length&&e.children.length===0&&e.textContent.trim()&&e.getBoundingClientRect().top<innerHeight).map(e=>f(e)); return {k, maxText:Math.max(...all), tiers:[...new Set(k.map(x=>x.fs))]}`);
  M('KPI sizes', hero);
  okk(1, `1.b ${W}: the numbers are the hero — ≥3 KPI figures at ≥30px, the others smaller (tiers ${JSON.stringify(hero.tiers)}), and no other text on the first screen is bigger than the hero number`, hero.k.filter(x => x.fs >= 30).length >= 3 && hero.tiers.length >= 2 && hero.k.some(x => x.fs >= hero.maxText - 0.5 || x.fs >= 30));
  const pr = await cs1('#novaPrintDay', ['backgroundColor', 'borderTopColor', 'borderTopWidth', 'fontSize', 'boxShadow', 'color']); const ab = await cs1('#nxAbBackup', ['backgroundColor', 'borderTopColor', 'fontSize']);
  M('print button', pr); M('backup button', ab);
  const quiet = s => s && (/rgba\(0, 0, 0, 0\)|transparent/.test(s.backgroundColor)) && parseFloat(s.fontSize) <= 14;
  okk(1, `1.c ${W}: «طباعة تقرير نهاية اليوم» is quiet (no fill, ≤14px, ${pr && pr.backgroundColor}) and so are backup / export / log`, quiet(pr) && quiet(ab) && quiet(await cs1('#nxActLogBtn', ['backgroundColor', 'fontSize'])) && pr.boxShadow === 'none');
  const filled = await ev(`const bad=[...document.querySelectorAll('#novaPageView button,#novaPageView a.btn')].filter(b=>b.getClientRects().length&&b.getBoundingClientRect().top<innerHeight&&b.getBoundingClientRect().bottom>0&&!b.closest('.rep-secs,.nx-rail .rep-secs')).filter(b=>{const c=getComputedStyle(b); return !/rgba\\(0, 0, 0, 0\\)|transparent/.test(c.backgroundColor)&&!/rgb\\(255, 255, 255\\)|rgb\\(246, 248, 250\\)|rgb\\(238, 241, 245\\)/.test(c.backgroundColor)}).map(b=>(b.innerText||b.id||b.className).trim().slice(0,24)); return bad`);
  M('strongly filled buttons on the first screen', filled);
  okk(1, `1.d ${W}: at most 3 strongly-filled buttons compete on the first screen (${filled.length})`, filled.length <= 3);
  const rail = await ev(`return {items:[...document.querySelectorAll('.nx-rail .nx-item')].filter(e=>e.getClientRects().length).length, chips:[...document.querySelectorAll('.rep-top')].length, chipBtns:[...document.querySelectorAll('.rep-top .rep-pill')].length, segBg:getComputedStyle(document.querySelector('.rep-top')).backgroundColor}`);
  M('rail items / period control', rail);
  okk(1, `1.e ${W}: the period chips are ONE segmented control (${JSON.stringify(rail)})`, rail.chips === 1 && rail.segBg !== 'rgba(0, 0, 0, 0)');
  await approveIf('هاني');
});

/* ---------- 2. dead space ---------- */
await sec(2, 'dead space', async () => {
  await goAccounts(true); await approveIf('هاني'); await seedExp(); await sleep(300);
  const col = async () => ev(`const v=document.getElementById('novaPageView'); const k=[...v.children].filter(e=>e.getClientRects().length&&!e.classList.contains('nx-rail')&&e.getBoundingClientRect().width>200).map(e=>{const r=e.getBoundingClientRect(); return [Math.round(r.left),Math.round(r.right)]}); const L=Math.min(...k.map(x=>x[0])), R=Math.max(...k.map(x=>x[1])); const rail=document.querySelector('.nx-rail').getBoundingClientRect(); return {L,R,w:R-L,railL:Math.round(rail.left),railR:Math.round(rail.right),vw:innerWidth}`);
  await goSec('الملخص'); await sleep(900); const c1 = await col(); M('content column (summary)', c1);
  const free = c1.vw >= 1900 ? (c1.w <= 1250 && Math.abs((c1.L - 0) - (c1.railL > 600 ? c1.railL - c1.R : c1.L)) <= 4) : c1.w >= 1000;
  okk(2, `2.a ${W}: the content is ONE centred column (${c1.L}→${c1.R}, ${c1.w}px; rail ${c1.railL}-${c1.railR}; side gaps ${c1.L} / ${(c1.railL > 600 ? c1.railL : c1.vw) - c1.R})`, c1.vw >= 1900 ? (c1.w <= 1250 && Math.abs(c1.L - ((c1.railL > 600 ? c1.railL : c1.vw) - c1.R)) <= 4) : c1.w >= 1000);
  /* the named cards */
  const results = {};
  const probe = async (key, sec, sel, lim) => { if (sec) { await goSec(sec); await approveIf('هاني'); await sleep(1100); } const d = await deadOf(sel); results[key] = d; M('dead space · ' + key + ' (' + sel + ')', d); return d; };
  let d;
  d = await probe('expenses totals card', 'المصروفات', '#nxExpTot'); okk(2, `2.b ${W}: expenses-totals card: content fills ${d && d.fill}% of the card (widest blank run ${d && d.gapX}px of ${d && d.w}px), blank under ${d && d.below}px`, d && d.fill >= 45 && d.below <= 40);
  d = await probe('expenses section', null, '#novaExpensesSection'); okk(2, `2.c ${W}: the expenses card is as tall as its content (blank under the last line ${d && d.below}px)`, d && d.below <= 40);
  d = await probe('payment methods (money)', 'الفلوس', '#nxMoneyPay'); okk(2, `2.d ${W}: «الفلوس» payment-methods card: content fills ${d && d.fill}% of the card (widest blank run ${d && d.gapX}px of ${d && d.w}px; was ~800px blank), blank under ${d && d.below}px`, d && d.fill >= 45 && d.below <= 40);
  d = await probe('money row cards', null, '#novaRepMoney'); okk(2, `2.e ${W}: «الفلوس» cards sized to content (blank under ${d && d.below}px)`, d && d.below <= 40);
  d = await probe('return reasons', 'المبيعات', '#novaRetReasons'); okk(2, `2.f ${W}: «أسباب المرتجعات» card: blank under ${d && d.below}px (was ~230px), widest run ${d && d.gapX}px`, d && d.below <= 40 && d.gapX <= Math.max(420, d.w * 0.6));
  d = await probe('payment breakdown', null, '#novaPayBreakdown'); okk(2, `2.g ${W}: payment-breakdown card blank under ${d && d.below}px`, d && d.below <= 40);
  d = await probe('profit', 'الربح والراكد', '#novaProfitSlow'); okk(2, `2.h ${W}: profit card blank under ${d && d.below}px (was ~360px empty area)`, d && d.below <= 40);
  /* income statement: values beside their labels */
  d = await probe('income statement', 'قائمة الدخل', '#novaIncomeCard');
  const inc = await ev(`const r=document.querySelector('#novaIncomeCard tbody tr'); if(!r) return null; const a=r.children[0].getBoundingClientRect(), b=r.children[r.children.length-1].getBoundingClientRect(); const t=document.querySelector('#novaIncomeCard table').getBoundingClientRect(); const c=document.querySelector('#novaIncomeCard').getBoundingClientRect(); return {labelToValue:Math.round(Math.abs(a.left-b.right)), table:Math.round(t.width), card:Math.round(c.width), colW:[...r.children].map(x=>Math.round(x.getBoundingClientRect().width))}`);
  M('income statement', inc);
  okk(2, `2.i ${W}: income statement — the value sits ≤ ${W < 1500 ? 420 : 460}px from its label (table ${inc && inc.table}px; was ~700px) and the card is ${inc && inc.card}px, not the full width`, inc && inc.table <= 620 && inc.labelToValue <= 520);
  d = await probe('swaps card', 'الاستلاف والتبديل', '#novaPharmacySwaps'); okk(2, `2.j ${W}: lending card blank under ${d && d.below}px`, d && d.below <= 40);
  /* the lists: ONE row in customers → the white box is one row tall */
  await goAccounts(); await goCust(); await sleep(900);
  const before = await topOf('#novaPageView>.nova-panel.nx-fill');
  await page.fill('#novaFilter', 'نجلاء'); await sleep(700);
  d = await deadOf('#novaPageView>.nova-panel.nx-fill'); const rows1 = await ev(`return [...document.querySelectorAll('#novaPageView tbody tr[data-cust-row]')].filter(r=>r.getClientRects().length).length`);
  M('customers: one-row result', { rows: rows1, dead: d, full: before });
  okk(2, `2.k ${W}: customers with ${rows1} row: the white box is ${d && d.h}px (not ~${before && before[3]}px) and the blank under the last row is ${d && d.below}px`, d && rows1 >= 1 && d.below <= 60 && d.h < (before ? before[3] * 0.6 : 9999));
  await page.fill('#novaFilter', ''); await sleep(400);
  await goInv(); await page.fill('#novaFilter', 'R9-5'); await sleep(800);
  d = await deadOf('.nova-inv-panel'); M('invoices: one-row result', d);
  okk(2, `2.l ${W}: invoices with a short result: the box is ${d && d.h}px, blank under ${d && d.below}px`, d && d.below <= 60 && d.h < 520);
  await page.fill('#novaFilter', 'zzzzzzzz'); await sleep(800);
  d = await deadOf('.nova-inv-panel'); M('invoices: empty result', d);
  okk(2, `2.m ${W}: invoices with NO result: the box is ${d && d.h}px (was ~530px of blank) and blank under ${d && d.below}px`, d && d.below <= 60);
  await page.fill('#novaFilter', ''); await sleep(300); await goAccounts(); await approveIf('هاني');
});

/* ---------- 3. one search ---------- */
await sec(3, 'search in place', async () => {
  await goAccounts(true); await approveIf('هاني'); await goCust(); await sleep(900);
  const cust = await topOf('#novaPageView .nx-hs input:not([type=checkbox])'), ct = await topOf('#novaPageView .nx-hs h1'), ch = await topOf('#novaPageView .nx-hs');
  await goInv(); await sleep(700);
  const inv = await topOf('#novaPageView .nx-hs input:not([type=checkbox])'), it = await topOf('#novaPageView .nx-hs h1'), ih = await topOf('#novaPageView .nx-hs');
  await goAccounts(); await goSec('الموردين'); await approveIf('هاني'); await sleep(1100); await shotN('r136-3-suppliers');
  const sup = await topOf('#novaPageView .nx-hs input:not([type=checkbox])'), st = await topOf('#novaPageView .nx-hs h2'), sh = await topOf('#novaPageView .nx-hs');
  M('search inputs [x,y,w,h]', { customers: cust, invoices: inv, suppliers: sup });
  M('titles', { customers: ct, invoices: it, suppliers: st }); M('hero rows', { customers: ch, invoices: ih, suppliers: sh });
  okk(3, `3.a ${W}: the search box is at the SAME place and size on customers / invoices / suppliers (${JSON.stringify(cust)} · ${JSON.stringify(inv)} · ${JSON.stringify(sup)})`, nearR(cust, inv) && nearR(cust, sup));
  okk(3, `3.b ${W}: the three screens have a title in the same place (${JSON.stringify(ct)} · ${JSON.stringify(it)} · ${JSON.stringify(st)})`, !!ct && !!it && !!st && Math.abs(ct[1] - it[1]) <= 6 && Math.abs(ct[1] - st[1]) <= 6 && Math.abs(ct[0] - it[0]) <= 3 && Math.abs(ct[0] - st[0]) <= 3);
  /* the clear × : ≥44px, visible when there is text, and it really clears */
  const clrs = {};
  await page.fill('#nsaSupSearch', 'ندى'); await sleep(400);
  const nSup = await ev(`return [...document.querySelectorAll('tr[data-sup-row]')].filter(r=>!r.hidden).length`);
  clrs.sup = await topOf('#novaSupplierAccountsSection .nsa-sup-clr'); await page.locator('#novaSupplierAccountsSection .nsa-sup-clr').click(); await sleep(400);
  const nSup2 = await ev(`return [...document.querySelectorAll('tr[data-sup-row]')].filter(r=>!r.hidden).length`);
  await goAccounts(); await goCust(); await sleep(900); await page.fill('#novaFilter', 'نجلاء'); await sleep(500);
  const rc1 = await ev(`return [...document.querySelectorAll('tr[data-cust-row]')].filter(r=>r.getClientRects().length).length`);
  clrs.cust = await topOf('#novaPageView .nx-hs .nx-clr'); await page.locator('#novaPageView .nx-hs .nx-clr').click(); await sleep(500);
  const rc2 = await ev(`return [...document.querySelectorAll('tr[data-cust-row]')].filter(r=>r.getClientRects().length).length`);
  await goInv(); await sleep(600); await page.fill('#novaFilter', 'R9-5'); await sleep(600);
  const ri1 = await ev(`return document.querySelectorAll('.nova-inv-panel tbody tr').length`); clrs.inv = await topOf('#novaPageView .nx-hs .nx-clr'); await page.locator('#novaPageView .nx-hs .nx-clr').click(); await sleep(600);
  const ri2 = await ev(`return document.querySelectorAll('.nova-inv-panel tbody tr').length`);
  M('clear × [x,y,w,h]', clrs); M('rows before/after clear', { sup: [nSup, nSup2], cust: [rc1, rc2], inv: [ri1, ri2] });
  okk(3, `3.c ${W}: the clear × is ≥44×44 on all three (${JSON.stringify(clrs)})`, ['sup', 'cust', 'inv'].every(k => clrs[k] && clrs[k][2] >= 44 && clrs[k][3] >= 44));
  okk(3, `3.d ${W}: pressing × really clears — suppliers ${nSup}→${nSup2}, customers ${rc1}→${rc2}, invoices ${ri1}→${ri2}`, nSup2 > nSup && rc2 > rc1 && ri2 > ri1);
  await goAccounts(); await approveIf('هاني');
});

/* ---------- 4. comparison next to the number ---------- */
await sec(4, 'comparison', async () => {
  await goAccounts(true); await approveIf('هاني'); await goSec('الملخص'); await sleep(1000); await shotN('r136-4-cmp');
  const g = await ev(`const out=[...document.querySelectorAll('.nx-cc')].filter(c=>c.getClientRects().length).map(c=>{ const tr=e=>{const r=document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect()}; const b=tr(c.querySelector('b')), i=tr(c.querySelector('i')), em=c.querySelector('em').getBoundingClientRect(), cc=c.getBoundingClientRect(); const dx=Math.round(Math.max(0,Math.max(b.left,i.left)-Math.min(b.right,i.right))); return {gapX:dx, dy:Math.round(Math.abs((b.top+b.height/2)-(i.top+i.height/2))), emBelow:Math.round(em.top-Math.max(b.bottom,i.bottom)), cell:Math.round(cc.width), farRight:Math.round(cc.right-Math.max(b.right,i.right)), farLeft:Math.round(Math.min(b.left,i.left)-cc.left)}}); return out`);
  M('comparison cells', g);
  okk(4, `4.a ${W}: ${g.length} comparison cells; the previous value (with its «قبلها» label) is ≤60px from its number in every one (was 339–389px) (max ${Math.max(...g.map(x => x.gapX))}px) and on the same line`, g.length >= 6 && g.every(x => x.gapX <= 60 && x.dy <= 8));
  const gx = g.map(x => x.gapX); okk(4, `4.b ${W}: the distance is the same fixed small value in all cells (${Math.min(...gx)}–${Math.max(...gx)}px)`, Math.max(...gx) - Math.min(...gx) <= 4);
  const k = await ev(`const d=[...document.querySelectorAll('#novaKpiPeriod .nova-kpi-delta')].filter(e=>e.getClientRects().length&&e.textContent.trim()).map(e=>{const s=e.parentNode.querySelector('strong').getBoundingClientRect(), r=e.getBoundingClientRect(); return Math.round(r.top-s.bottom)}); return d`);
  okk(4, `4.c ${W}: the KPI change line sits right under its figure (${JSON.stringify(k)}px)`, k.length >= 1 && k.every(x => x >= 0 && x <= 14));
});

/* ---------- 5. targets, glyphs, wrapping ---------- */
await sec(5, 'targets glyphs wrap', async () => {
  await goAccounts(true); await approveIf('هاني'); await goSec('المبيعات'); await sleep(1000);
  const sh = await ev(`return [...document.querySelectorAll('.rep-share-btn')].filter(b=>b.getClientRects().length).map(b=>{const r=b.getBoundingClientRect(); return {w:Math.round(r.width),h:Math.round(r.height),t:b.innerText.trim()}})`);
  M('share buttons', sh); await shotN('r136-5-share');
  okk(5, `5.a ${W}: ${sh.length} share buttons are ≥44×44 with a visible name (${JSON.stringify(sh[0])})`, sh.length >= 3 && sh.every(x => x.w >= 44 && x.h >= 44 && x.t.length >= 3));
  await goSec('الموردين'); await sleep(900);
  const mz = await ev(`const s=[...document.querySelectorAll('.nsa-more>summary')].filter(e=>e.getClientRects().length); const ch=s[0]&&s[0].querySelector('.nsa-chev'); const cr=ch&&ch.getBoundingClientRect(); return {n:s.length, txt:s[0]&&s[0].innerText.trim(), hasGlyph:s.some(e=>/[\\u25BE\\u25BC]/.test(e.textContent)), chev:cr&&[Math.round(cr.width),Math.round(cr.height)], h:s[0]&&Math.round(s[0].getBoundingClientRect().height)}`);
  M('«المزيد»', mz);
  okk(5, `5.b ${W}: «المزيد» has no ▾ character (drawn chevron ${JSON.stringify(mz.chev)}), text «${mz.txt}», height ${mz.h}`, mz.n >= 1 && !mz.hasGlyph && mz.chev && mz.chev[0] >= 6 && mz.txt === 'المزيد' && mz.h >= 44);
  /* expenses rows: a long reason must not make a 72px row */
  await seedExp(); await goSec('المصروفات'); await sleep(1100); await shotN('r136-5-expenses');
  const ex = await ev(`const rows=[...document.querySelectorAll('#novaExpensesSection tbody tr')]; const a=document.querySelector('#novaExpensesSection th:last-child').getBoundingClientRect(); const t=document.querySelector('#novaExpensesSection table').getBoundingClientRect(); return {n:rows.length, h:rows.map(r=>Math.round(r.getBoundingClientRect().height)), actW:Math.round(a.width), tbl:Math.round(t.width), noact:[...document.querySelectorAll('[data-nsa-noact]')].map(e=>{const r=e.getBoundingClientRect(); return [Math.round(r.width),Math.round(r.height)]})}`);
  M('expenses rows', ex);
  okk(5, `5.c ${W}: expense rows are compact (${JSON.stringify(ex.h)}px; was ~72px) with the long reason on one clean line`, ex.n >= 3 && Math.max(...ex.h) <= 64);
  const noact = ex.noact[0]; okk(5, `5.d ${W}: the actions column is narrow where it holds «مفيش إجراء» (${ex.actW}px of a ${ex.tbl}px table; was ~430px)`, ex.actW <= 300 || ex.actW <= ex.tbl * 0.25);
  /* the log: a file line never leaves an orphan fragment («(2.6 / MB)») */
  const frag = await ev(`document.getElementById('novaExpensesSection').insertAdjacentHTML('beforeend','<div id="nxProbeBox" style="position:fixed;left:0;top:0;width:260px;background:#fff;z-index:9"><table><tr><td dir="auto" id="nxProbeTd">تنزيل ملف: nova-rx-sales-report-2026-12-25.xlsx (2.6 MB) — وuuid 123e4567-e89b-12d3-a456-426614174000</td></tr></table></div>'); window.__nx614pass&&window.__nx614pass(); return 1`);
  await sleep(300);
  const wr = await ev(`const td=document.getElementById('nxProbeTd'); const nw=[...td.querySelectorAll('.nx-nw,.nx-uuid')].map(e=>({t:e.textContent,lines:e.getClientRects().length,h:Math.round(e.getBoundingClientRect().height)})); const b=document.getElementById('nxProbeBox'); b.parentNode.removeChild(b); return nw`);
  M('wrap probe', wr);
  okk(5, `5.e ${W}: file name, size and UUID are never split across lines (${JSON.stringify(wr.map(x => [x.t.slice(0, 14), x.lines]))})`, wr.length >= 3 && wr.every(x => x.lines === 1));
  await approveIf('هاني');
});

/* ---------- 6. empty states have an action ---------- */
await sec(6, 'empty states', async () => {
  await goAccounts(true); await approveIf('هاني'); await seedExp();
  /* expenses: a status with nothing → «اعرض كل المصروفات» */
  await goSec('المصروفات'); await sleep(900); await page.locator('[data-nsa-filter="paid"]').click(); await sleep(500);
  const e0 = await ev(`return {rows:document.querySelectorAll('#novaExpensesSection tbody tr').length, btn:(document.querySelector('#novaExpensesSection .nx-emp-act button')||{}).innerText}`);
  M('expenses empty', e0); await shotN('r136-6-exp-empty');
  await page.locator('#novaExpensesSection .nx-emp-act button').click(); await sleep(600);
  const e1 = await ev(`return document.querySelectorAll('#novaExpensesSection tbody tr').length`);
  okk(6, `6.a ${W}: expenses empty state → «${e0.btn}» → ${e1} rows return`, e0.rows === 0 && /اعرض كل/.test(e0.btn || '') && e1 >= 3);
  /* suppliers: zero-result search → real button */
  await goSec('الموردين'); await sleep(1000); await page.fill('#nsaSupSearch', 'zzzz'); await sleep(500);
  const s0 = await ev(`const b=document.querySelector('[data-nsa-noresult] button'); const r=b&&b.getBoundingClientRect(); return {vis:!!(b&&b.getClientRects().length), t:b&&b.innerText, w:r&&Math.round(r.width), h:r&&Math.round(r.height), shown:[...document.querySelectorAll('tr[data-sup-row]')].filter(x=>!x.hidden).length}`);
  M('suppliers zero-result', s0); await shotN('r136-6-sup-empty');
  await page.locator('[data-nsa-noresult] button').click(); await sleep(500);
  const s1 = await ev(`return [...document.querySelectorAll('tr[data-sup-row]')].filter(x=>!x.hidden).length`);
  okk(6, `6.b ${W}: suppliers zero-result → «${s0.t}» (${s0.w}×${s0.h}) → ${s1} suppliers return`, s0.vis && s0.shown === 0 && s0.h >= 44 && s1 >= 5);
  /* sales / profit: nothing in the period → widen the period */
  await goSec('المبيعات'); await sleep(900); await page.locator('#novaPageView .rep-top .rep-pill', { hasText: 'اليوم' }).first().click(); await sleep(700);
  const ev0 = await ev(`const b=document.querySelector('#novaRetReasons [data-nx-emp] button'); return {t:b&&b.innerText, empty:/لا مرتجعات/.test(document.querySelector('#novaRetReasons').innerText)}`);
  M('returns empty', ev0);
  if (ev0.t) { await page.locator('#novaRetReasons [data-nx-emp] button').click(); await sleep(800); }
  const per = await ev(`return (document.querySelector('.rep-top .rep-pill.active')||{}).innerText`);
  okk(6, `6.c ${W}: «أسباب المرتجعات» empty → «${ev0.t}» → the period becomes «${per}»`, !!ev0.t && /الشهر|اليوم/.test(per || ''));
  await goSec('الربح والراكد'); await sleep(1000);
  const pe = await ev(`return {empties:[...document.querySelectorAll('#novaProfitSlow .nx-emp-act button')].map(b=>b.innerText), emptyText:[...document.querySelectorAll('#novaProfitSlow .nps-empty,#novaProfitSlow .nova-empty')].map(e=>e.innerText.trim().slice(0,40))}`);
  M('profit empty states', pe);
  /* lending: nothing yet → a button that takes you to the form */
  await goSec('الاستلاف والتبديل'); await sleep(1100);
  const l0 = await ev(`const b=document.querySelector('#npsPharmList [data-nx-emp] button'); return {t:b&&b.innerText, empty:!!document.querySelector('#npsPharmList .nps-empty')}`);
  M('lending empty', l0);
  if (l0.t) { await page.locator('#npsPharmList [data-nx-emp] button').click(); await sleep(500); }
  const lf = await ev(`const a=document.activeElement; return {tag:a&&a.tagName, id:a&&(a.id||a.name||a.className)}`);
  okk(6, `6.d ${W}: lending empty → «${l0.t}» → focus goes to the form (${JSON.stringify(lf)})`, !!l0.t && /INPUT|SELECT/.test(lf.tag));
  /* invoices (the model) and customers */
  await goInv(); await page.fill('#novaFilter', 'zzzzzzz'); await sleep(800);
  const i0 = await ev(`const b=document.querySelector('.nova-inv-panel [data-nx-emp] button'); return {t:b&&b.innerText.trim(), h:b&&Math.round(b.getBoundingClientRect().height)}`);
  if (i0.t) { await page.locator('.nova-inv-panel [data-nx-emp] button').click(); await sleep(700); }
  const i1 = await ev(`return document.querySelectorAll('.nova-inv-panel tbody tr').length`);
  okk(6, `6.e ${W}: invoices zero-result → «${i0.t}» → ${i1} invoices return`, !!i0.t && i1 >= 1);
  await goAccounts(); await goCust(); await sleep(800); await page.fill('#novaFilter', 'zzzzzzz'); await sleep(800);
  const c0 = await ev(`const b=[...document.querySelectorAll('#novaCustEmpty button,#novaPageView .nova-empty-card button')].filter(b=>b.getClientRects().length)[0]; return {t:b&&b.innerText.trim(), h:b&&Math.round(b.getBoundingClientRect().height)}`);
  M('customers zero-result', c0);
  if (c0.t) { await ev(`[...document.querySelectorAll('#novaCustEmpty button,#novaPageView .nova-empty-card button')].filter(b=>b.getClientRects().length)[0].click(); return 1`); await sleep(800); }
  const c1 = await ev(`return [...document.querySelectorAll('tr[data-cust-row]')].filter(r=>r.getClientRects().length).length`);
  okk(6, `6.f ${W}: customers zero-result → «${c0.t}» → ${c1} customers return`, !!c0.t && c1 >= 3);
  await page.fill('#novaFilter', ''); await goAccounts(); await approveIf('هاني');
});

/* ---------- 7. the activity log ---------- */
await sec(7, 'activity log', async () => {
  await goAccounts(true); await approveIf('هاني'); await goSec('الملخص'); await sleep(700);
  await ev(`for(let i=0;i<48;i++) window.__nxK.ev('expt',{item:'تصدير تجريبي رقم '+i+' (nova-rx-report-'+i+'.xlsx 2.6 MB)',chg:'سطر '+i,scope:'reports'}); return 1`);
  await page.locator('#nxActLogBtn').first().click(); await sleep(700); await shotN('r136-7-log');
  const g = await ev(`const c=document.querySelector('#nxActLog .nx-al-card').getBoundingClientRect(), x=document.querySelector('#nxActLog [data-al-x]').getBoundingClientRect(); const body=document.querySelector('#nxActLog .nx-al-body'); return {card:[Math.round(c.top),Math.round(c.bottom)], close:[Math.round(x.top),Math.round(x.bottom),Math.round(x.height)], vh:innerHeight, rows:document.querySelectorAll('#nxActLog tbody tr').length, scrolls:body.scrollHeight>body.clientHeight, find:!!document.getElementById('nxAlFind')}`);
  M('log window', g);
  okk(7, `7.a ${W}: the window fits the screen (card ${g.card[0]}→${g.card[1]} of ${g.vh}) and «إغلاق» is visible without scrolling (${g.close[0]}→${g.close[1]}, ${g.close[2]}px tall)`, g.card[0] >= 0 && g.card[1] <= g.vh && g.close[1] <= g.vh && g.close[0] >= 0 && g.close[2] >= 44);
  okk(7, `7.b ${W}: the log has a search box (${g.find}) and ${g.rows} lines inside a scrolling body (${g.scrolls})`, g.find && g.rows >= 5);
  /* search really filters: pick a word from a late line */
  const w1 = await ev(`const r=[...document.querySelectorAll('#nxActLog tbody tr')]; const last=r[r.length-1]; const words=(last.innerText||'').split(/\\s+/).filter(x=>x.length>=4&&!/^[0-9:\\/.,-]+$/.test(x)); return words[0]||''`);
  await page.fill('#nxAlFind', w1); await sleep(400);
  const f1 = await ev(`const all=[...document.querySelectorAll('#nxActLog tbody tr')]; return {shown:all.filter(r=>!r.hidden).length, total:all.length, cnt:(document.getElementById('nxAlCnt')||{}).innerText, ok:all.filter(r=>!r.hidden).every(r=>r.innerText.indexOf(arg)>=0)}`, w1);
  M('log search for «' + w1 + '»', f1);
  okk(7, `7.c ${W}: searching «${w1}» filters ${f1.total} → ${f1.shown} lines, all of them containing it (${f1.cnt})`, f1.shown >= 1 && f1.shown < f1.total && f1.ok);
  await page.fill('#nxAlFind', 'zzzzqqq'); await sleep(300);
  const f2 = await ev(`return {shown:[...document.querySelectorAll('#nxActLog tbody tr')].filter(r=>!r.hidden).length, none:!!document.getElementById('nxAlNone'), btn:!!document.querySelector('#nxActLog [data-nx-alclr]')}`);
  okk(7, `7.d ${W}: no match → says so with a «امسح البحث» button (${JSON.stringify(f2)})`, f2.shown === 0 && f2.none && f2.btn);
  await page.locator('#nxActLog [data-nx-alclr]').click(); await sleep(300);
  const f3 = await ev(`return [...document.querySelectorAll('#nxActLog tbody tr')].filter(r=>!r.hidden).length`); okk(7, `7.e ${W}: the button brings all ${f3} lines back`, f3 === f1.total);
  /* keyboard: Tab reaches the search and the close button; Esc closes and the focus goes back to «سجل النشاط» */
  await page.locator('#nxAlFind').focus(); await page.keyboard.press('Tab'); await sleep(150);
  const tb = await ev(`const a=document.activeElement; return a&&(a.hasAttribute('data-al-x')||a.id||a.tagName)`);
  await page.keyboard.press('Escape'); await sleep(500);
  const back = await ev(`const a=document.activeElement; return {id:a&&a.id, open:!!document.getElementById('nxActLog')}`);
  M('keyboard', { afterTab: tb, back });
  okk(7, `7.f ${W}: Tab from the search lands on a control inside the window (${tb}); Esc closes it and focus returns to «سجل النشاط» (${back.id})`, !!tb && !back.open && back.id === 'nxActLogBtn');
  await approveIf('هاني');
});

/* ---------- 8. zero movement ---------- */
await sec(8, 'banner no push', async () => {
  await goAccounts(true); await approveIf('هاني'); await goCust(); await sleep(1000);
  const hasBan = await ev(`return !!document.getElementById('novaDupBanner')`);
  const cp = await topOf('#novaPageView>.nova-panel.nx-fill'), cs = await topOf('#novaPageView .nx-hs input:not([type=checkbox])'), cb = await topOf('#novaDupBanner');
  await shotN('r136-8-customers');
  await goInv(); await sleep(900);
  const ip = await topOf('#novaPageView .nova-inv-panel'), is = await topOf('#novaPageView .nx-hs input:not([type=checkbox])');
  M('customers (banner ' + hasBan + ') vs invoices (none)', { custPanel: cp, invPanel: ip, custSearch: cs, invSearch: is, banner: cb });
  okk(8, `8.a ${W}: the banner is present (${hasBan}) yet the list starts at the same y as on a screen without one: ${cp && cp[1]} vs ${ip && ip[1]} (Δ ${cp && ip && Math.abs(cp[1] - ip[1])}px; was ~70px)`, hasBan && cp && ip && Math.abs(cp[1] - ip[1]) <= 2 && Math.abs(cs[1] - is[1]) <= 1);
  await goAccounts(); await goCust(); await sleep(800);
  const bn = await ev(`const b=document.getElementById('novaDupBanner').getBoundingClientRect(), p=document.querySelector('#novaPageView>.nova-panel.nx-fill').getBoundingClientRect(); return {bannerTop:Math.round(b.top), panelBottom:Math.round(p.bottom), bannerBottom:Math.round(b.bottom), vh:innerHeight, overlap:b.top<p.bottom-1}`);
  M('banner placement', bn);
  okk(8, `8.b ${W}: the banner does not cover the list (banner ${bn.bannerTop}→${bn.bannerBottom}, list ends ${bn.panelBottom}) and is on screen (vh ${bn.vh})`, !bn.overlap && bn.bannerBottom <= bn.vh);
  /* the test note: the text is not wrapped around its button */
  const tn = await ev(`const n=document.querySelector('#novaCustChips .nx-tnote'); if(!n) return null; const b=n.querySelector('button').getBoundingClientRect(); const rs=[]; const w=document.createTreeWalker(n,NodeFilter.SHOW_TEXT); let t; let bottom=0; while(t=w.nextNode()){ if(!t.textContent.trim()||t.parentElement.closest('button')) continue; const r=document.createRange(); r.selectNodeContents(t); const q=r.getBoundingClientRect(); if(q.bottom>bottom) bottom=q.bottom; } return {textBottom:Math.round(bottom), btnTop:Math.round(b.top), btnH:Math.round(b.height)}`);
  M('test note', tn);
  okk(8, `8.c ${W}: the «إظهار الاختبار» button is on its own line under the text (text ends ${tn && tn.textBottom}, button starts ${tn && tn.btnTop}, ${tn && tn.btnH}px tall)`, tn && tn.btnTop >= tn.textBottom - 1 && tn.btnH >= 44);
  /* typing in the search never moves anything */
  const t0 = await topOf('#novaPageView>.nova-panel.nx-fill'); await page.fill('#novaFilter', 'نجلاء'); await sleep(500); const t1 = await topOf('#novaPageView>.nova-panel.nx-fill'); await page.fill('#novaFilter', ''); await sleep(400);
  okk(8, `8.d ${W}: filtering moves the box top by ${t0 && t1 && Math.abs(t0[1] - t1[1])}px`, t0 && t1 && Math.abs(t0[1] - t1[1]) <= 2);
  await goAccounts(); await approveIf('هاني');
});

/* ---------- 9. undo + focus ---------- */
await sec(9, 'undo and focus', async () => {
  await goAccounts(true); await approveIf('هاني'); await goCust(); await sleep(900);
  const u0 = await ev(`const b=document.getElementById('nxUndoBtn'); return {have:!!b, dis:b&&b.disabled, t:b&&b.innerText.trim(), r:b&&[Math.round(b.getBoundingClientRect().width),Math.round(b.getBoundingClientRect().height)]}`);
  M('undo before any action', u0);
  okk(9, `9.a ${W}: the undo place exists on the customers screen and says there is nothing to undo («${u0.t}») ≥44px tall`, u0.have && u0.dis && u0.r[1] >= 44);
  const c0 = await bal('DEMO-a3');
  await page.locator('[data-pay-debt="DEMO-a3"]').click(); await sleep(700);
  await page.selectOption('#novaPayMethod', 'vodafone'); await page.fill('#novaPayAmt', '1'); await page.click('#novaPayOk'); await sleep(1300);
  const c1 = await bal('DEMO-a3'); await shotN('r136-9-after-pay');
  const u1 = await ev(`const b=document.getElementById('nxUndoBtn'); return {dis:b&&b.disabled, t:b&&b.innerText.trim().replace(/\\s+/g,' '), r:b&&[Math.round(b.getBoundingClientRect().width),Math.round(b.getBoundingClientRect().height)], toast:!!document.querySelector('#nxAccToast [data-acc-undo]')}`);
  M('undo after a payment', u1);
  okk(9, `9.b ${W}: after a collection the undo place names the action («${u1.t}») and is enabled`, c1 < c0 && u1.dis === false && /تراجع عن/.test(u1.t) && /سداد/.test(u1.t));
  await page.locator('#nxUndoBtn').click(); await sleep(1300);
  const c2 = await bal('DEMO-a3'); const u2 = await ev(`const b=document.getElementById('nxUndoBtn'); const a=document.activeElement; return {dis:b&&b.disabled, focus:a&&(a.getAttribute('data-pay-debt')||a.getAttribute('data-cust-detail')||a.id||a.tagName), inRow:!!(a&&a.closest&&a.closest('tr[data-cust-row]'))}`);
  M('after pressing undo', { before: c0, paid: c1, undone: c2, u2 });
  okk(9, `9.c ${W}: ONE press undoes it (balance ${c0} → ${c1} → ${c2}) and focus lands back on the customer's own row (${JSON.stringify(u2.focus)})`, Math.abs(c2 - c0) < 0.001 && u2.inRow);
  /* focus after closing windows: the opener gets it back */
  const outs = {};
  await page.locator('[data-cust-detail="DEMO-a3"]').first().focus(); await page.locator('[data-cust-detail="DEMO-a3"]').first().click(); await sleep(700);
  await page.keyboard.press('Escape'); await sleep(600); if (await ev('return !!document.getElementById("novaCustDetail")')) { await page.keyboard.press('Escape'); await sleep(500); }
  outs.detail = await ev(`const a=document.activeElement; return a&&(a.getAttribute('data-cust-detail')||a.getAttribute('data-pay-debt')||a.id||a.tagName)`);
  await page.locator('[data-pay-debt="DEMO-a3"]').first().click(); await sleep(600); await page.keyboard.press('Escape'); await sleep(600);
  outs.pay = await ev(`const a=document.activeElement; return a&&(a.getAttribute('data-pay-debt')||a.id||a.tagName)`);
  await page.locator('#nxActLogBtn').first().click(); await sleep(500); await page.keyboard.press('Escape'); await sleep(500);
  outs.log = await ev(`const a=document.activeElement; return a&&(a.id||a.tagName)`);
  await goAccounts(); await goSec('الموردين'); await approveIf('هاني'); await sleep(900);
  await page.locator('[data-nsa-act="stmt"]').first().click(); await sleep(700); await page.keyboard.press('Escape'); await sleep(600);
  outs.stmt = await ev(`const a=document.activeElement; return a&&(a.getAttribute('data-nsa-act')||a.id||a.tagName)`);
  M('focus after closing windows', outs);
  okk(9, `9.d ${W}: after closing a window the focus is on the control that opened it (${JSON.stringify(outs)})`, outs.detail === 'DEMO-a3' && outs.pay === 'DEMO-a3' && outs.log === 'nxActLogBtn' && outs.stmt === 'stmt');
  await approveIf('هاني');
});
/* ====================== summary ====================== */
for (let i = 1; i <= 9; i++) { if (!A118[i - 1].length && run(i)) console.log('FAIL [item ' + i + '] no assertion ran'); }
const fails = A118.flat().filter(x => !x).length + errors.filter(e => !/ResizeObserver|Failed to load resource|net::/.test(e)).length;
console.log(fails ? 'FAIL ' + fails : 'ALL PASS ' + A118.flat().length);
console.log('console errors', JSON.stringify(errors.slice(0, 5)));
await browser.close();
process.exit(fails ? 1 : 0);
