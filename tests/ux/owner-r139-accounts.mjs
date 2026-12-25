// OWNER-R139 (Nova fan-boy 4 of 4, fourth pass, Accounts): 9 items — section leak, half-empty cards, short lists + rail gap, log row height, titles/notes, tool sizes, empty invoices, share menu, build stamp. Measured at 1366 and 1920.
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
 const leaves=(root)=>{ const out=[]; const w=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT); let n; while(n=w.nextNode()){ if(!vis(n)) continue; const r=n.getBoundingClientRect(); if(r.width<2||r.height<2) continue; const tn=[...n.childNodes].filter(c=>c.nodeType===3&&c.textContent.trim()); const hasText=tn.length>0; if(hasText&&!/^(BUTTON|INPUT|SELECT|TEXTAREA)$/i.test(n.tagName)){ tn.forEach(t=>{ const rg=document.createRange(); rg.selectNodeContents(t); [...rg.getClientRects()].forEach(q=>{ if(q.width>=2&&q.height>=2) out.push(q); }); }); continue; } const isCtl=/^(BUTTON|INPUT|SELECT|TEXTAREA|IMG|CANVAS)$/i.test(n.tagName)||n.tagName==='svg'; const isBar=n.classList.contains('nx-mix')||n.classList.contains('nx-bar'); if(hasText||isCtl||isBar) out.push(r); } return out };
 const emptyRect=(root)=>{ const c=root.getBoundingClientRect(), G=8, cols=Math.ceil(c.width/G), rows=Math.ceil(c.height/G); const L=leaves(root); const occ=[]; for(let y=0;y<rows;y++){ occ.push(new Array(cols).fill(0)); } L.forEach(r=>{ const x0=Math.max(0,Math.floor((r.left-8-c.left)/G)), x1=Math.min(cols-1,Math.floor((r.right+8-c.left)/G)), y0=Math.max(0,Math.floor((r.top-8-c.top)/G)), y1=Math.min(rows-1,Math.floor((r.bottom+8-c.top)/G)); for(let y=y0;y<=y1;y++) for(let x=x0;x<=x1;x++) occ[y][x]=1; });
   const h=new Array(cols).fill(0); let best=0, bw=0, bh=0; for(let y=0;y<rows;y++){ for(let x=0;x<cols;x++) h[x]=occ[y][x]?0:h[x]+1; const st=[]; for(let x=0;x<=cols;x++){ const cur=x===cols?0:h[x]; let start=x; while(st.length&&st[st.length-1][1]>=cur){ const [sx,sh]=st.pop(); const area=sh*(x-sx); if(area>best){ best=area; bw=(x-sx)*G; bh=sh*G; } start=sx; } st.push([start,cur]); } }
   return {w:Math.round(c.width),h:Math.round(c.height),pct:Math.round(100*best/(cols*rows)), er:[bw,bh], n:L.length}; };`;
const emptyOf = sel => ev(EMPTYR + `const e=document.querySelector(arg); return e&&vis(e)? emptyRect(e): null`, sel);
const emptyAll = sel => ev(EMPTYR + `return [...document.querySelectorAll(arg)].filter(vis).map(e=>emptyRect(e))`, sel);
const EMPTYPILL = `const bad=[]; for(const e of document.querySelectorAll('#novaPageView *')){ if(!e.getClientRects().length||e.closest('svg,.nx-mix,.nx-bar,.nx-ledger,.rep-bars,[aria-hidden=true],.nova-tbl-scroll,table,textarea,input,select,#nxActLog')) continue; if(e.children.length||e.textContent.trim()) continue; const cs=getComputedStyle(e); const r=e.getBoundingClientRect(); if(r.width<6||r.height<6) continue; const m=cs.backgroundColor.match(/rgba?\\(([^)]+)\\)/); const a=m?(m[1].split(',').length>3?+m[1].split(',')[3]:1):0; if((a>0.3||(parseFloat(cs.borderTopWidth)>0&&cs.borderTopStyle!=='none'))&&cs.display!=='none') bad.push(e.tagName+'.'+String(e.className).slice(0,24)+' '+Math.round(r.width)+'x'+Math.round(r.height)); } return bad;`;

/* ====================== R139 sections (fan-boy 4 of 4, fourth pass): the leaking section, half-empty cards, short lists, log rows, titles, tools, invoices, share menu, stamp ====================== */
const LIM = 25;
const goSecP = async name => { await page.locator('.nx-item', { hasText: name }).first().click(); await sleep(1100); await approveIf('هاني'); await sleep(500); };
const SECIDS = ['novaPharmacySwaps', 'novaProfitSlow', 'novaIncomeCard', 'novaExpensesSection', 'novaSupplierAccountsSection', 'novaRepMoney', 'novaKpiPeriod'];
const EXPECT = { 'الاستلاف والتبديل': ['novaPharmacySwaps'], 'الربح والراكد': ['novaProfitSlow'], 'الملخص': ['novaKpiPeriod'], 'قائمة الدخل': ['novaIncomeCard'], 'الفلوس': ['novaRepMoney'], 'المصروفات': ['novaExpensesSection'], 'الموردين': ['novaSupplierAccountsSection'] };
const visSecs = () => ev(`const out=[]; for(const id of arg){ const e=document.getElementById(id); if(e&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden') out.push(id); } const v=document.getElementById('novaPageView'); return {vis:out, sh:v.scrollHeight, ch:v.clientHeight, doc:document.documentElement.scrollHeight}`, SECIDS);

/* ---------- 1. no old section leaking under/over the new one ---------- */
await sec(1, 'section leak', async () => {
  await goAccounts(true); await approveIf('هاني');
  const seq = ['الاستلاف والتبديل', 'الربح والراكد', 'الملخص', 'العملاء', 'الاستلاف والتبديل'];
  const log = [], heights = {};
  let bad = 0;
  for (let cycle = 0; cycle < 3; cycle++) {
    for (const n of seq) {
      if (n === 'العملاء') { await goCust(); await sleep(900); log.push('عملاء'); continue; }
      const onAcc = await ev(`return document.body.dataset.activePage==='reports'`); if (!onAcc) await goAccounts();
      await goSecP(n); const r = await visSecs(); const exp = EXPECT[n];
      const foreign = r.vis.filter(x => !exp.includes(x)); if (foreign.length || !exp.every(x => r.vis.includes(x))) bad++;
      (heights[n] = heights[n] || []).push(r.sh); log.push(n + ':' + r.vis.join('+') + '@' + r.sh);
    }
  }
  /* the screen's own order: the leak report was «الربح والراكد» → «الملخص» */
  M('navigation sequence (section: visible known sections @ page height)', log.join(' | '));
  M('page height per section over 3 cycles', heights);
  okk(1, `1.a ${W}: in 3 cycles of استلاف ← ربح وراكد ← ملخص ← عملاء ← استلاف, only the chosen section is on screen every time (${bad} wrong screens)`, bad === 0);
  const grow = Object.entries(heights).filter(([k, v]) => Math.max(...v) - Math.min(...v) > 2);
  okk(1, `1.b ${W}: the page height does not grow with repeated navigation (${JSON.stringify(heights)})`, grow.length === 0);
  const all = ['الملخص', 'المبيعات', 'الربح والراكد', 'قائمة الدخل', 'الفلوس', 'المصروفات', 'الموردين', 'الاستلاف والتبديل'];
  const orders = [all, [...all].reverse(), ['الاستلاف والتبديل', 'الموردين', 'الملخص', 'المصروفات', 'الربح والراكد', 'قائمة الدخل', 'الفلوس', 'الملخص']];
  let badAll = 0; const seen = [];
  await goAccounts();
  for (const o of orders) for (const n of o) { await goSecP(n); const r = await visSecs(); const exp = EXPECT[n] || []; const foreign = r.vis.filter(x => !exp.includes(x)); if (foreign.length) { badAll++; seen.push(n + '→' + foreign.join('+')); } }
  okk(1, `1.c ${W}: every one of the 8 sections in three different orders shows no foreign section (${badAll} leaks${seen.length ? ': ' + seen.join(', ') : ''})`, badAll === 0);
});

/* ---------- 2. cards: height of their content, filled, ≤25% empty ---------- */
await sec(2, 'cards', async () => {
  await goAccounts(true); await approveIf('هاني'); await seedExp(); const R = {};
  await goSecP('قائمة الدخل'); await shotN('r139-2-inc');
  R.inc = await emptyAll('#novaIncomeCard .nx-inc-side .nx-is'); R.incCard = await emptyOf('#novaIncomeCard');
  const incm = await ev(`const t=[...document.querySelectorAll('#novaIncomeCard .nx-inc-side .nx-is:not(.nx-isplit)')].map(e=>{const r=e.getBoundingClientRect(); return {w:Math.round(r.width),h:Math.round(r.height)}}); const side=document.querySelector('#novaIncomeCard .nx-inc-side').getBoundingClientRect(), tb=document.querySelector('#novaIncomeCard .ni-tbl-wrap').getBoundingClientRect(); return {t, sideH:Math.round(side.height), tableH:Math.round(tb.height), minH:getComputedStyle(document.getElementById('novaIncomeCard')).minHeight}`);
  M('income tiles', { empty: R.inc.map(x => x.pct), card: R.incCard.pct, incm });
  okk(2, `2.a ${W}: the three big income tiles are filled — empty ${R.inc.slice(0, 3).map(x => x.pct + '%').join(' / ')} (≤${LIM}%), ${incm.t.map(x => x.w + '×' + x.h).join(' / ')}, split tile ${R.inc[3] && R.inc[3].pct}%`, R.inc.length === 4 && R.inc.every(x => x.pct <= LIM));
  await goSecP('المصروفات'); await ev(`const b=document.querySelector('[data-nsa-filter=all]'); b&&b.click()`); await sleep(500); await shotN('r139-2-exp');
  const et = await emptyOf('#nxExpTot'); const ec = await ev(`const r=document.getElementById('nxExpTot').getBoundingClientRect(); return {w:Math.round(r.width), h:Math.round(r.height)}`);
  M('expenses total card', { et, ec });
  okk(2, `2.b ${W}: the expenses-total card is ${ec.w}×${ec.h}px and ${et.pct}% empty (≤${LIM}%, was 27%)`, et.pct <= LIM);
  await goSecP('المبيعات'); await shotN('r139-2-sales');
  await page.locator('#novaPageView .rep-top .rep-pill', { hasText: 'اختار تاريخ' }).click(); await sleep(400);
  await page.locator('[data-rep-from]').fill('01/01/2026'); await page.locator('[data-rep-to]').fill('02/01/2026'); await page.locator('.rep-per-ok').click(); await sleep(1200); await shotN('r139-2-sales-empty');
  const ret = await emptyOf('#novaRetReasons'), top = await emptyOf('#novaTopSellers');
  const rt = await ev(`const q=id=>{const e=document.getElementById(id), r=e.getBoundingClientRect(), b=e.querySelector('[data-nx-emp] button'), br=b&&b.getBoundingClientRect(); return {h:Math.round(r.height), w:Math.round(r.width), btn:br?[Math.round(br.width),Math.round(br.height)]:null, row:/لا مرتجعات|لا مبيعات/.test(e.textContent)}}; const pay=document.querySelector('#novaPageView .nova-rep-bento>.nova-panel:not(#novaRetReasons):not(#novaTopSellers)'); return {ret:q('novaRetReasons'), top:q('novaTopSellers'), pay:pay?Math.round(pay.getBoundingClientRect().height):null}`);
  M('empty returns / top sellers', { ret, top, rt });
  okk(2, `2.c ${W}: the returns card (${rt.ret.w}×${rt.ret.h}, was ~70% empty) is ${ret.pct}% empty and the top-sellers card (${rt.top.w}×${rt.top.h}) ${top.pct}% (≤${LIM}%)`, ret.pct <= LIM && top.pct <= LIM && rt.ret.btn && rt.top.btn && rt.ret.btn[1] >= 44 && rt.top.btn[1] >= 44);
  okk(2, `2.d ${W}: the returns card is as tall as the payments card beside it (${rt.ret.h} vs ${rt.pay}) — no hole under it`, Math.abs(rt.ret.h - rt.pay) <= 4);
  await goSecP('الفلوس'); await shotN('r139-2-money');
  const sup = await ev(`const t=[...document.querySelectorAll('#novaRepMoney>.rep-mc')].find(e=>/مستحقات الموردين/.test(e.textContent)); const b=t.querySelector('.nx-mr b'); const r=t.getBoundingClientRect(), br=b&&b.getBoundingClientRect(), mr=t.querySelector('.nx-mr').getBoundingClientRect(); return {txt:t.querySelector('.nx-mr').textContent.replace(/\\s+/g,' ').trim(), count:b?b.textContent.trim():null, attr:b?b.getAttribute('data-nx-openinv'):null, cnt:br?[Math.round(br.width),Math.round(br.height)]:null, rowW:Math.round(mr.width), tileW:Math.round(r.width)}`);
  const supE = await emptyAll('#novaRepMoney>.rep-mc:not(.nx-mc2)'); const truth = await ev(`const st=JSON.parse(localStorage.getItem('nova.supplierAccounts')||'{}'); return (st.moves||[]).filter(m=>m&&m.type==='invoice').length`);
  M('suppliers box in money', { sup, empties: supE.map(x => x.pct), ledgerInvoices: truth });
  okk(2, `2.e ${W}: the suppliers box shows the number of open invoices («${sup.txt}», value «${sup.count}») and each money tile is ≤${LIM}% empty (${supE.map(x => x.pct + '%').join(' / ')})`, /^فواتير مفتوحة\s*\d+$/.test(sup.txt) && sup.cnt && sup.cnt[0] > 6 && supE.every(x => x.pct <= LIM));
  await goSecP('الملخص'); await page.locator('#novaPageView .rep-top .rep-pill', { hasText: /^اليوم$/ }).click().catch(() => {}); await sleep(900); await shotN('r139-2-sum');
  const cc = await emptyAll('#nxSumR129 .nx-cc'); const ccm = await ev(`return [...document.querySelectorAll('#nxSumR129 .nx-cc')].filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect(); return [Math.round(r.width),Math.round(r.height)]})`);
  M('summary comparison boxes', { empty: cc.map(x => x.pct), size: ccm });
  okk(2, `2.f ${W}: the grey comparison boxes are ${ccm.map(x => x.join('×')).join(' / ')} (was ~110px tall) and ${cc.map(x => x.pct + '%').join(' / ')} empty (≤${LIM}%)`, cc.length >= 3 && cc.every(x => x.pct <= LIM) && ccm.every(x => x[1] <= 100));
});

/* ---------- 3. short lists close cleanly; the rail has no dead gap ---------- */
await sec(3, 'short lists and rail', async () => {
  await goAccounts(true); await approveIf('هاني');
  const gap = async lbl => { const g = await ev(`const rail=document.querySelector('#novaPageView .nx-rail'); const acts=rail.querySelector('.nx-acts'); const kids=[...rail.children].filter(e=>e.getClientRects().length); const before=kids[kids.indexOf(acts)-1]; const a=acts.getBoundingClientRect(), b=before.getBoundingClientRect(); return {gap:Math.round(a.top-b.bottom), railH:Math.round(rail.getBoundingClientRect().height), actsTop:Math.round(a.top)}`); return g; };
  await goSecP('الاستلاف والتبديل'); const g1 = await gap('acc'); await shotN('r139-3-swap');
  const swap = await ev(`const e=document.getElementById('novaPharmacySwaps').getBoundingClientRect(); const v=document.getElementById('novaPageView').getBoundingClientRect(); return {cardBottom:Math.round(e.bottom), viewBottom:Math.round(v.bottom), under:Math.round(innerHeight-e.bottom)}`);
  M('swaps: space under the card', swap); M('accounts rail gap', g1);
  okk(3, `3.a ${W}: the rail's action group (سجل النشاط…) sits ${g1.gap}px under the section list — no dead gap (was ~220px)`, g1.gap <= 48);
  await goCust(); await sleep(900); const g2 = await gap('cust');
  M('customers rail gap', g2);
  okk(3, `3.b ${W}: the same on the customers rail — ${g2.gap}px between the last filter/notice and the action group`, g2.gap <= 48);
  await typeIn('#novaFilter', 'محمد'); await shotN('r139-3-cust');
  const c = await ev(`const p=document.querySelector('#novaPageView>.nova-panel.nx-fill'); const pr=p.getBoundingClientRect(); const f=p.querySelector('.nx-foot'); const fr=f&&f.getBoundingClientRect(); const rows=[...p.querySelectorAll('tbody tr')].filter(r=>r.getClientRects().length); const last=rows[rows.length-1].getBoundingClientRect(); return {rows:rows.length, foot:f?f.textContent.replace(/\\s+/g,' ').trim():null, footGap:fr?Math.round(fr.top-last.bottom):null, footInside:fr?(fr.bottom<=pr.bottom+1&&fr.left>=pr.left-1&&fr.right<=pr.right+1):false, cardBottom:Math.round(pr.bottom), under:Math.round(innerHeight-pr.bottom), radius:getComputedStyle(f).borderEndEndRadius}`);
  M('customers short result', c);
  okk(3, `3.c ${W}: a short customer list (${c.rows} rows) ends with a counter bar inside the card — «${c.foot}» ${c.footGap}px under the last row; ${c.under}px of screen remain under the card`, c.rows >= 1 && !!c.foot && /\d/.test(c.foot) && c.footInside && c.footGap <= 24 && /يعرض\s*\d+\s*من\s*\d+/.test(c.foot));
  await typeIn('#novaFilter', '');
  await goAccounts(); await goSecP('الموردين'); await typeIn('#nsaSupSearch', 'أوميت'); await shotN('r139-3-sup');
  const s = await ev(`const sec=document.getElementById('novaSupplierAccountsSection'); const w=sec.querySelector('.nsa-table-wrap'), wr=w.getBoundingClientRect(); const f=w.querySelector('.nx-foot'); const fr=f&&f.getBoundingClientRect(); const rows=[...w.querySelectorAll('tbody tr')].filter(r=>r.getClientRects().length); const last=rows[rows.length-1].getBoundingClientRect(); return {rows:rows.length, foot:f?f.textContent.replace(/\\s+/g,' ').trim():null, footGap:fr?Math.round(fr.top-last.bottom):null, inside:fr?(fr.bottom<=wr.bottom+1):false, under:Math.round(innerHeight-wr.bottom)}`);
  M('suppliers short result', s);
  okk(3, `3.d ${W}: a short supplier list (${s.rows} row) ends with its counter bar — «${s.foot}», ${s.footGap}px under the row; ${s.under}px of screen remain under the card`, s.rows >= 1 && !!s.foot && /يعرض\s*\d+\s*من\s*\d+/.test(s.foot) && s.inside && s.footGap <= 24);
  await typeIn('#nsaSupSearch', '');
  const unders = { swaps: swap.under, customers: c.under, suppliers: s.under }; M('screen space left under each short section (px)', unders);
  okk(3, `3.e ${W}: no filler rows anywhere (${await ev(`return document.querySelectorAll('.nx-ledger').length`)} filler blocks)`, (await ev(`return document.querySelectorAll('.nx-ledger').length`)) === 0);
});

/* ---------- 5. titles and wrapped notes ---------- */
await sec(5, 'titles and notes', async () => {
  await goAccounts(true); await approveIf('هاني'); await goSecP('الملخص');
  const t = await ev(`const h=document.getElementById('nxAcctTitle'), s=h.querySelector('small'); const cs=getComputedStyle(s); const hr=h.getBoundingClientRect(), sr=s.getBoundingClientRect(); const rg=document.createRange(); rg.setStart(h.firstChild,0); rg.setEnd(h.firstChild,h.firstChild.textContent.length); const tr=rg.getBoundingClientRect(); return {text:h.textContent, border:cs.borderInlineStartWidth+' '+cs.borderInlineStartStyle, gap:Math.round(tr.left-sr.right), hasSpace:/\\s/.test(h.textContent.trim()), fs:cs.fontSize}`);
  M('accounts title + section name', t);
  okk(5, `5.a ${W}: the page title and the section name are separated — text «${t.text}», divider ${t.border}, ${t.gap}px clear space`, t.hasSpace && /^[1-9]/.test(t.border) && /solid/.test(t.border) && t.gap >= 12);
  await goSecP('قائمة الدخل');
  const i = await ev(`const a=document.querySelector('#novaIncomeCard .ni-title').getBoundingClientRect(), b=document.querySelector('#novaIncomeCard .nx-inc-per').getBoundingClientRect(); const c=document.querySelector('#novaIncomeCard .ni-bar').getBoundingClientRect(); return {gap1:Math.round(b.top-a.bottom), gap2:Math.round(c.top-b.bottom)}`);
  M('income title / subtitle / buttons gaps', i);
  okk(5, `5.b ${W}: the income title, its explanation and the buttons each have clear space (${i.gap1}px and ${i.gap2}px, ≥6)`, i.gap1 >= 6 && i.gap2 >= 6);
  await goCust(); await sleep(900);
  const l = await ev(`const n=document.getElementById('nxLateDef'), p=n.closest('.nova-panel'), nr=n.getBoundingClientRect(), pr=p.getBoundingClientRect(); const rg=document.createRange(); rg.selectNodeContents(n); const rr=[...rg.getClientRects()]; const minL=Math.min(...rr.map(x=>x.left)), maxR=Math.max(...rr.map(x=>x.right)); return {lines:Math.round(nr.height/ (parseFloat(getComputedStyle(n).lineHeight)||22)), textL:Math.round(minL-pr.left), textR:Math.round(pr.right-maxR), clipped:n.scrollWidth>n.clientWidth+1, padL:getComputedStyle(n).paddingLeft, padR:getComputedStyle(n).paddingRight}`);
  M('customers legend line', l);
  okk(5, `5.c ${W}: the customers explanation wraps whole inside its card — ${l.textL}px from the left edge and ${l.textR}px from the right (≥10), not clipped (${!l.clipped})`, l.textL >= 10 && l.textR >= 10 && !l.clipped);
  await goInv(); await sleep(700);
});

/* ---------- 6. tools sized to their text ---------- */
await sec(6, 'tools', async () => {
  await goAccounts(true); await approveIf('هاني'); await seedExp(); await goSecP('المصروفات'); await ev(`const b=document.querySelector('[data-nsa-filter=all]'); b&&b.click()`); await sleep(500); await shotN('r139-6-exp');
  const f = await ev(`const bs=[...document.querySelectorAll('#novaExpensesSection .nsa-filters .nsa-filter-btn')].filter(e=>e.getClientRects().length); return bs.map(b=>{const r=b.getBoundingClientRect(); const rg=document.createRange(); rg.selectNodeContents(b); const t=rg.getBoundingClientRect(); return {t:b.textContent.trim().slice(0,14), w:Math.round(r.width), h:Math.round(r.height), pad:Math.round(r.width-t.width)}})`);
  M('expense filter buttons', f);
  okk(6, `6.a ${W}: the filter buttons are as wide as their label plus a comfortable margin (widths ${f.map(x => x.w).join('/')}px; margin ${Math.min(...f.map(x => x.pad))}–${Math.max(...f.map(x => x.pad))}px, ≤64) and 44px+ high`, f.length === 6 && f.every(x => x.pad >= 24 && x.pad <= 64 && x.h >= 44));
  await goCust(); await sleep(800);
  const s1 = await ev(`const r=document.querySelector('#novaPageView .nx-hs input').getBoundingClientRect(); return [Math.round(r.width),Math.round(r.height),innerWidth]`);
  await goAccounts(); await goSecP('الموردين');
  const s2 = await ev(`const r=document.querySelector('#nsaSupSearch').getBoundingClientRect(); return [Math.round(r.width),Math.round(r.height)]`);
  M('search boxes', { customers: s1, suppliers: s2 });
  okk(6, `6.b ${W}: the customers search is ${s1[0]}×${s1[1]} and the suppliers search ${s2[0]}×${s2[1]} — reasonable width (240–600), 44px+ high (was ~1120 wide)`, s1[0] >= 240 && s1[0] <= 600 && s1[1] >= 44 && s2[0] >= 240 && s2[0] <= 600 && s2[1] >= 44);
});

/* ---------- 7. invoices: a compact empty state, a deliberate notes box ---------- */
await sec(7, 'invoices', async () => {
  await goAccounts(true); await approveIf('هاني'); await goInv(); await sleep(900); await shotN('r139-7-inv');
  const n = await ev(`const t=document.querySelector('#novaShiftNotes .nsn-textarea'), c=document.querySelector('#novaShiftNotes .nsn-form>.nsn-controls'); const tr=t.getBoundingClientRect(), cr=c.getBoundingClientRect(); const ph=getComputedStyle(t,'::placeholder'); const p=document.querySelector('#novaShiftNotes').getBoundingClientRect(); const lum=s=>{const m=s.match(/[\\d.]+/g).map(Number); const f=v=>{v/=255; return v<=0.03928? v/12.92: Math.pow((v+0.055)/1.055,2.4)}; return 0.2126*f(m[0])+0.7152*f(m[1])+0.0722*f(m[2])}; const bg=getComputedStyle(t).backgroundColor; const l1=lum(ph.color), l2=lum(bg); const cr2=(Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05); return {ta:[Math.round(tr.width),Math.round(tr.height)], controls:[Math.round(cr.width),Math.round(cr.height)], sameRow: cr.top>=tr.top-2&&cr.bottom<=tr.bottom+2, ph:t.placeholder.slice(0,24), phColor:ph.color, bg, contrast:Math.round(cr2*10)/10, card:[Math.round(p.width),Math.round(p.height)], border:getComputedStyle(t).borderTopWidth}`);
  M('notes box', n);
  okk(7, `7.a ${W}: the notes box is a writing box — ${n.ta[0]}×${n.ta[1]}px with the controls on its row (${n.sameRow}), a drawn border, placeholder «${n.ph}…» at contrast ${n.contrast}:1 (≥4.5)`, n.ta[1] >= 60 && n.ta[1] <= 100 && n.sameRow && n.contrast >= 4.5 && parseFloat(n.border) >= 1);
  await page.locator('#novaFilter').fill('zzzz'); await sleep(1000); await shotN('r139-7-inv-empty');
  const e = await ev(`const p=document.querySelector('#novaPageView .nova-inv-panel'), pr=p.getBoundingClientRect(); const td=p.querySelector('#novaInvRows td'), b=p.querySelector('.nx-emp-act button'); const tr=td.getBoundingClientRect(), br=b.getBoundingClientRect(); const th=p.querySelector('thead'); return {panel:[Math.round(pr.width),Math.round(pr.height)], thead:th.getClientRects().length, msgTop:Math.round(tr.top), btnTop:Math.round(br.top), btn:[Math.round(br.width),Math.round(br.height)], sameRow:Math.abs((tr.top+tr.height/2)-(br.top+br.height/2))<=6}`);
  M('empty invoices', e);
  okk(7, `7.b ${W}: the empty invoice state is one compact block ${e.panel[0]}×${e.panel[1]}px (≤190, was ~420) with no column heads (${e.thead}) and the action in the message's row (${e.sameRow}, button ${e.btn[0]}×${e.btn[1]})`, e.panel[1] <= 190 && e.thead === 0 && e.sameRow && e.btn[1] >= 44);
  await page.locator('#novaFilter').fill(''); await sleep(500);
});

/* ---------- 8. the share menu never covers a figure ---------- */
await sec(8, 'share menu', async () => {
  await goAccounts(true); await approveIf('هاني'); const res = [];
  const probe = async name => {
    await goSecP(name); const n = await ev(`return [...document.querySelectorAll('#novaPageView .rep-share-btn')].filter(e=>e.getClientRects().length).length`);
    for (let k = 0; k < n; k++) {
      await ev(`document.querySelectorAll('#novaPageView .rep-share-pop').forEach(p=>p.hidden=true); return 1`);
      await ev(`const b=[...document.querySelectorAll('#novaPageView .rep-share-btn')].filter(e=>e.getClientRects().length)[arg]; b.scrollIntoView({block:'center',behavior:'instant'}); return 1`, k); await sleep(700);
      const r = await ev(`const b=[...document.querySelectorAll('#novaPageView .rep-share-btn')].filter(e=>e.getClientRects().length)[arg]; b.click(); const pop=b.closest('.rep-share').querySelector('.rep-share-pop'); if(!pop||pop.hidden) return {err:'closed'}; const pr=pop.getBoundingClientRect(); const hits=[]; const w=document.createTreeWalker(document.getElementById('novaPageView'),NodeFilter.SHOW_TEXT); let t; while(t=w.nextNode()){ if(!t.nodeValue.trim()) continue; const e=t.parentElement; if(!e||e.closest('.rep-share')||!e.getClientRects().length) continue; const rg=document.createRange(); rg.selectNodeContents(t); for(const q of rg.getClientRects()){ if(q.width<2||q.height<2) continue; const x=Math.min(q.right,pr.right)-Math.max(q.left,pr.left), y=Math.min(q.bottom,pr.bottom)-Math.max(q.top,pr.top); if(x>1&&y>1){ hits.push(t.nodeValue.trim().slice(0,18)); break; } } } const tp=document.elementFromPoint(pr.left+pr.width/2,pr.top+pr.height/2); const onTop=!!(tp&&pop.contains(tp)); return {onTop, pop:[Math.round(pr.left),Math.round(pr.top),Math.round(pr.width),Math.round(pr.height)], inView:pr.left>=0&&pr.right<=innerWidth&&pr.top>=0&&pr.bottom<=innerHeight, hits}`, k);
      res.push(Object.assign({ sec: name, k }, r)); await page.keyboard.press('Escape'); await sleep(150);
    }
  };
  for (const n of ['الفلوس', 'المبيعات', 'الربح والراكد']) await probe(n);
  await goSecP('المبيعات'); await shotN('r139-8-share');
  await ev(`document.querySelector('#novaRetReasons .rep-share-btn, #novaPageView .rep-share-btn').click(); return 1`); await sleep(300); await shotN('r139-8-share-open');
  M('share menus', res);
  okk(8, `8.a ${W}: every share menu (${res.length}) opens fully on screen (${res.filter(x => x.inView).length}/${res.length})`, res.length >= 4 && res.every(x => x.inView));
  okk(8, `8.c ${W}: each menu is the top layer where it opens — nothing is drawn over it (${res.filter(x => x.onTop).length}/${res.length})`, res.every(x => x.onTop));
  okk(8, `8.b ${W}: none of them covers any text or figure underneath (${res.filter(x => x.hits && x.hits.length).map(x => x.sec + '#' + x.k + ':' + x.hits.join('|')).join(' ; ') || 'no overlaps'})`, res.every(x => x.hits && x.hits.length === 0));
});

/* ---------- 9. the build stamp ---------- */
await sec(9, 'build stamp', async () => {
  await goAccounts(true); await approveIf('هاني'); await goSecP('الملخص');
  const meas = () => ev(`const b=document.getElementById('nxBuild'); const cs=getComputedStyle(b), r=b.getBoundingClientRect(); const lum=s=>{const m=s.match(/[\\d.]+/g).map(Number); const f=v=>{v/=255; return v<=0.03928? v/12.92: Math.pow((v+0.055)/1.055,2.4)}; return 0.2126*f(m[0])+0.7152*f(m[1])+0.0722*f(m[2])}; const l1=lum(cs.color), l2=lum(cs.backgroundColor); const chip=document.getElementById('nxScopeChip'), cr=chip&&chip.getBoundingClientRect(); const x=chip? Math.min(r.right,cr.right)-Math.max(r.left,cr.left):-1, y=chip? Math.min(r.bottom,cr.bottom)-Math.max(r.top,cr.top):-1; return {fs:cs.fontSize, color:cs.color, bg:cs.backgroundColor, contrast:Math.round((Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05)*10)/10, rect:[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)], centre:Math.round(r.left+r.width/2), vw:innerWidth, chipOverlap:x>0&&y>0, txt:b.textContent.trim()}`);
  const light = await meas(); await ev(`document.documentElement.setAttribute('data-nova-theme','dark'); return 1`); await sleep(400); const dark = await meas(); await shotN('r139-9-stamp-dark'); await ev(`document.documentElement.setAttribute('data-nova-theme','light'); return 1`); await sleep(300);
  M('build stamp', { light, dark });
  okk(9, `9.a ${W}: the stamp «${light.txt}» is ${light.fs} with contrast ${light.contrast}:1 in the light theme and ${dark.fs} / ${dark.contrast}:1 in the dark one (≥12px, ≥4.5:1)`, parseFloat(light.fs) >= 12 && light.contrast >= 4.5 && parseFloat(dark.fs) >= 12 && dark.contrast >= 4.5);
  okk(9, `9.b ${W}: it stays bottom-centre (centre ${light.centre} of ${light.vw}) and does not touch the session bar (overlap ${light.chipOverlap})`, Math.abs(light.centre - light.vw / 2) <= 6 && !light.chipOverlap);
  await ev(`window.novaToast && window.novaToast('رسالة اختبار الختم'); return 1`); await sleep(800);
  const o = await ev(`const b=document.getElementById('nxBuild').getBoundingClientRect(), t=document.querySelector('#toastContainer .toast'); if(!t) return {ov:-1}; const q=t.getBoundingClientRect(); const x=Math.min(b.right,q.right)-Math.max(b.left,q.left), y=Math.min(b.bottom,q.bottom)-Math.max(b.top,q.top); return {ov:x>0&&y>0?Math.round(x*y):0, toast:[Math.round(q.left),Math.round(q.top),Math.round(q.right),Math.round(q.bottom)]}`);
  okk(9, `9.c ${W}: a toast does not overlap the stamp (${JSON.stringify(o)})`, o.ov === 0);
});
/* ---------- 4. the activity log: shorter rows, a dash for "no amount", more lines on the screen ---------- */
await sec(4, 'activity log rows', async () => {
  await goAccounts(true); await approveIf('هاني'); await goSec('الملخص'); await sleep(700);
  await ev(`for(let i=0;i<70;i++){ const k=i%4; if(k===0) window.__nxK.ev('cpayundo',{item:'سداد عميل محمد أحمد رقم '+i,amount:50+i}); else if(k===1) window.__nxK.ev('expt',{item:'تصدير تقرير المبيعات '+i,chg:'ملف '+i,scope:'reports'}); else if(k===2) window.__nxK.ev('return',{item:'مرتجع فاتورة R9-'+i,amount:120.5+i}); else window.__nxK.ev('cancel',{item:'إلغاء فاتورة R9-'+i,amount:300+i}); } return 1`);
  await page.locator('#nxActLogBtn').first().click(); await sleep(1000); await shotN('r139-4-log');
  const g = await ev(`const body=document.querySelector('#nxActLog .nx-al-body'), bb=body.getBoundingClientRect(); const rows=[...document.querySelectorAll('#nxActLog tbody tr')]; const H=rows.map(r=>Math.round(r.getBoundingClientRect().height)); const inView=rows.filter(r=>{const q=r.getBoundingClientRect(); return q.top>=bb.top-1&&q.bottom<=bb.bottom+1}).length; const sorted=[...H].sort((a,b)=>a-b); const th=[...document.querySelectorAll('#nxActLog thead th')].map(e=>[Math.round(e.getBoundingClientRect().left),Math.round(e.getBoundingClientRect().right)]); const na=[...document.querySelectorAll('#nxActLog tbody td:nth-child(5)')].filter(td=>td.querySelector('small.nx-na')||/^—/.test(td.textContent.trim())&&!td.querySelector('bdi')); const naBad=na.filter(td=>td.getBoundingClientRect().height>0&&[...td.querySelectorAll('small')].some(s=>s.getClientRects().length)).length; const mv=rows.find(r=>/تراجع عن سداد/.test(r.children[2].textContent)); const mvh=mv?Math.round(mv.getBoundingClientRect().height):null; const mvLines=mv?Math.round(mv.children[2].getBoundingClientRect().height/ (parseFloat(getComputedStyle(mv.children[2]).lineHeight)||21)):null; const dashOnly=na.length&&na.every(td=>td.textContent.replace(/\\s+/g,' ').trim().startsWith('—')); const sw={sw:body.scrollWidth,cw:body.clientWidth}; return {rows:rows.length, med:sorted[Math.floor(sorted.length/2)], max:sorted[sorted.length-1], inView, bodyH:Math.round(bb.height), th, naN:na.length, naBad, mvh, mvLines, sw, w3:Math.round(rows[0].children[2].getBoundingClientRect().width), w4:Math.round(rows[0].children[3].getBoundingClientRect().width), w5:Math.round(rows[0].children[4].getBoundingClientRect().width), tipOk: na.length>0 && na.every(td=>/لا مبلغ/.test(td.title||''))}`);
  M('log rows', g);
  okk(4, `4.a ${W}: the movement column is wider (${g.w3}px, was 92) and the flexible item column is ${g.w4}px; amount ${g.w5}px`, g.w3 >= 190 && g.w4 >= 240 && g.w5 >= 118);
  okk(4, `4.b ${W}: a typical row is ≤64px — median ${g.med}px, tallest ${g.max}px (rows ${g.rows})`, g.med <= 64 && g.max <= 90);
  okk(4, `4.c ${W}: the movement «تراجع عن سداد عميل (سطر عكسي)» row is ${g.mvh}px (${g.mvLines} line(s) in its cell), ≤72`, g.mvh != null && g.mvh <= 72);
  okk(4, `4.d ${W}: lines with no amount show only «—» (${g.naN} cells, ${g.naBad} still show the explanation) and the explanation is in the tooltip (${g.tipOk})`, g.naN >= 10 && g.naBad === 0 && g.tipOk);
  okk(4, `4.e ${W}: ${g.inView} complete rows are visible at once in the ${g.bodyH}px list`, g.inView >= (W <= 1400 ? 7 : 10));
  okk(4, `4.f ${W}: the amount column stays whole — no sideways scroll (${g.sw.sw}/${g.sw.cw}), all five headings inside the window`, g.sw.sw <= g.sw.cw + 1 && g.th.length === 5);
  await page.keyboard.press('Escape'); await sleep(300);
});
/* ====================== summary ====================== */
for (let i = 1; i <= 9; i++) { if (!A118[i - 1].length && run(i)) console.log('FAIL [item ' + i + '] no assertion ran'); }
const fails = A118.flat().filter(x => !x).length + errors.filter(e => !/ResizeObserver|Failed to load resource|net::/.test(e)).length;
console.log(fails ? 'FAIL ' + fails : 'ALL PASS ' + A118.flat().length);
console.log('console errors', JSON.stringify(errors.slice(0, 5)));
await browser.close();
process.exit(fails ? 1 : 0);
