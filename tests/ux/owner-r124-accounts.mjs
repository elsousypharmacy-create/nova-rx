// OWNER-R124 (built on the R123 harness) // OWNER-R119 (accounts cashier, 1 of 4 — second pass after Nova's 7.8): real mouse + real keyboard at FB_W x FB_H (1366 and 1920). Seven items, every assert prints what it measured.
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
const shotN = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r124-${n}-${W}.png` }); };
const sleep = ms => page.waitForTimeout(ms);
const ev = (body, arg) => page.evaluate(new Function('arg', body), arg);
/* ===== R118 accounts cashier — real mouse + keyboard at FB_W×FB_H ===== */
const A118 = Array.from({ length: 11 }, () => []); const atk118 = (i, n, c, d = '') => { A118[i - 1].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[item ${i}] ` + n + (c || !d ? '' : '  ' + String(d).slice(0, 700))); };
const sec = async (i, name, fn) => { try { await fn(); } catch (e) { let ctx = ''; try { ctx = await ev('return document.body.dataset.activePage+"/"+(document.body.dataset.novaView||"")+" dlg="+[...document.querySelectorAll("dialog[open],[role=dialog]")].map(d=>d.id||d.className).join(",")'); if (SHOTS) await page.screenshot({ path: `${SHOTS}/r124-crash-${i}-${W}.png` }); } catch (e2) {} atk118(i, name + ' — section crashed: ' + String(e && e.message || e).slice(0, 300) + ' @' + ctx, false); } };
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
const shot = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r124-${n}-${W}.png` }); };

await seedAll();
const pressUndo = async st => { const b = st && st.btn; if (b) await page.mouse.click(b[0] + b[2] / 2, b[1] + b[3] / 2); };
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
const DESC = `const D=e=>{ if(!e) return null; const tr=e.closest&&e.closest('tr'); const rs=tr&&tr.querySelector('[data-sid]'); return {tag:e.tagName, id:e.id||'', act:e.getAttribute('data-nsa-act')||'', sid:e.getAttribute('data-sid')||'', eid:e.getAttribute('data-eid')||'', det:e.getAttribute('data-cust-detail')||'',del:e.getAttribute('data-cust-del')||'', pay:e.getAttribute('data-pay-debt')||'', rsid: rs?rs.getAttribute('data-sid'):''} };`;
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
const activeSel = () => ev(`const e=document.activeElement; if(!e) return null; return {tag:e.tagName,id:e.id||'',det:e.getAttribute('data-cust-detail')||'',del:e.getAttribute('data-cust-del')||'',act:e.getAttribute('data-nsa-act')||'',eid:e.getAttribute('data-eid')||'',pay:e.getAttribute('data-pay-debt')||''}`);
const chipBox = () => ev(RCm + `const c=document.getElementById('nxScopeChip'); const s=document.getElementById('nxBuild'); return {chip:R(c), chipClip:c? c.scrollWidth>c.clientWidth+1:null, text:c?c.innerText.replace(/\\s+/g,' ').trim():'', stamp:R(s), stampVis:s?getComputedStyle(s).visibility:null}`);
const wholeRows = (sc) => ev(`const sc=document.querySelector(arg); if(!sc) return null; const q=sc.getBoundingClientRect(); const th=sc.querySelector('thead'); const top=th?th.getBoundingClientRect().bottom:q.top; const rows=[...sc.querySelectorAll('tbody tr')].map(r=>r.getBoundingClientRect()).filter(r=>r.bottom>top+1&&r.top<q.bottom-1); const cut=rows.filter(r=>r.top<top-1||r.bottom>q.bottom+1); return {vis:rows.length, cut:cut.length, last:rows.length?[Math.round(rows[rows.length-1].top),Math.round(rows[rows.length-1].bottom)]:null, scBottom:Math.round(q.bottom)}`, sc);
await seedAll();

/* ====================== DEFECT 1: entering «العملاء» — heading + focused search + first row in the first frame ====================== */
await sec(1, 'entry', async () => {
  const sample = async (name, doEnter) => {
    await ev(`window.__es=[]; const t=()=>{const pv=document.getElementById('novaPageView'); const inn=document.querySelector('.nova-tbl-scroll'); const f=document.getElementById('novaFilter'); const h=pv&&pv.querySelector('.nx-top h1,.nova-page-header h1'); const row=document.querySelector('[data-cust-row]'); const r=e=>e&&e.getClientRects().length?e.getBoundingClientRect():null; const hr=r(h), fr=r(f), rr=r(row); const hc=h&&hr?getComputedStyle(h):null; let hHit=false; if(hr&&hr.width>2){const el=document.elementFromPoint(hr.left+hr.width/2,hr.top+hr.height/2); hHit=!!el&&(el===h||h.contains(el)||el.contains(h))} window.__es.push({pg:document.body.dataset.activePage, pv:pv?pv.scrollTop:null, inn:inn?inn.scrollTop:null, doc:document.scrollingElement.scrollTop, hy:hr?Math.round(hr.top):null, hw:hr?Math.round(hr.width):0, hh:hr?Math.round(hr.height):0, hHit, fy:fr?Math.round(fr.top):null, fb:fr?Math.round(fr.bottom):null, ry:rr?Math.round(rr.top):null, rb:rr?Math.round(rr.bottom):null, ae:document.activeElement===f}); window.__er=requestAnimationFrame(t)}; t(); return 1`);
    await doEnter(); if (SHOTS) await page.screenshot({ path: `${SHOTS}/r124-entry-first-${name.replace(/[^a-z0-9]+/gi, '-').slice(0, 30)}-${W}.png` }); await sleep(2000);
    const fr = await ev(`cancelAnimationFrame(window.__er); return window.__es`);
    const cu = fr.filter(f => f.pg === 'customers' && f.fy != null && f.ry != null); const first = cu[0], last = cu[cu.length - 1];
    const inView = f => f && f.hw >= 40 && f.hh >= 12 && f.hHit && f.hy >= 44 && f.hy + f.hh <= H && f.fy >= 44 && f.fb <= H && f.ry >= f.fb && f.rb <= H;
    const allIn = cu.every(inView), maxScroll = Math.max(...cu.map(f => Math.max(f.pv || 0, f.inn || 0, f.doc || 0)));
    const jump = k => Math.max(...cu.map(f => f[k])) - Math.min(...cu.map(f => f[k]));
    M('R124-item1 ' + name, JSON.stringify({ frames: fr.length, customersFrames: cu.length, first, last, maxScroll, hJump: jump('hy'), fJump: jump('fy'), rJump: jump('ry') }));
    atk118(1, '1 ' + name + ': FIRST frame shows heading «العملاء» (' + (first && first.hw) + '×' + (first && first.hh) + ' at y=' + (first && first.hy) + '), search (y=' + (first && first.fy) + ') and first row (y=' + (first && first.ry) + ') together; all ' + cu.length + ' frames keep them in view; max scrollTop ' + maxScroll + ' (zero scroll); heading/search/row moved ' + jump('hy') + '/' + jump('fy') + '/' + jump('ry') + ' px; search focused ' + (last && last.ae), !!first && inView(first) && allIn && maxScroll === 0 && jump('hy') <= 1 && jump('fy') <= 1 && jump('ry') <= 1 && !!last && last.ae, JSON.stringify({ first, last }));
  };
  await goAccounts(true);
  await sample('entry 1 from the accounts summary (rail link)', async () => { await page.locator('.nx-rep-link', { hasText: 'العملاء' }).first().click(); });
  await shot('entry-customers');
  await goAccounts();
  await sample('entry 2 again from the summary (second time in a row)', async () => { await page.locator('.nx-rep-link', { hasText: 'العملاء' }).first().click(); });
  await goAccounts(); await goSec('الموردين'); await ev(`document.getElementById('novaPageView').scrollTop=99999; return 1`); await sleep(300);
  await sample('entry 3 from suppliers scrolled to the end (rail item)', async () => { await page.locator('.nx-item', { hasText: 'العملاء' }).first().click().catch(async () => { await page.locator('.nx-rep-link', { hasText: 'العملاء' }).first().click(); }); });
  await goAccounts(); await goSec('المصروفات'); await ev(`document.getElementById('novaPageView').scrollTop=99999; return 1`); await sleep(300);
  await sample('entry 4 from expenses scrolled to the end', async () => { await page.locator('.nx-item', { hasText: 'العملاء' }).first().click().catch(async () => { await page.locator('.nx-rep-link', { hasText: 'العملاء' }).first().click(); }); });
  await goAccounts();
  await sample('entry 5 keyboard (focus the link, Enter)', async () => { await page.locator('.nx-rep-link', { hasText: 'العملاء' }).first().focus(); await page.keyboard.press('Enter'); });
  await page.locator('[data-page="sale"]').first().click(); await sleep(600); await goAccounts();
  await sample('entry 6 after visiting the sale screen', async () => { await page.locator('.nx-rep-link', { hasText: 'العملاء' }).first().click(); });
});

/* ====================== DEFECT 2: the supplier counter's first line is ONLY the meaning ====================== */
await sec(2, 'sup-line', async () => {
  await ev(`localStorage.setItem('novaShowTestV1','0'); return 1`); await reloadTo('الموردين');
  const read = () => ev(`const s=document.getElementById('novaSupplierAccountsSection'); const cnt=s.querySelector('[data-nsa-count]'); const line=s.querySelector('[data-nsa-testline]'); const dtl=s.querySelector('[data-nsa-testnames]'); const btn=line?line.querySelector('[data-nsa-showtest]'):null; const lineText=line?line.innerText.replace(/\\s+/g,' ').trim():null; const sum=dtl?dtl.querySelector('summary'):null; const head=lineText&&sum?lineText.split(sum.innerText.trim())[0].trim():lineText; const full=line?line.textContent.replace(/\\s+/g,' ').trim():''; const r=e=>{const q=e.getBoundingClientRect();return [Math.round(q.left),Math.round(q.top),Math.round(q.width),Math.round(q.height)]}; return {count:cnt.innerText.trim(), total:cnt.getAttribute('data-total'), head, lineText, full, detOpen:dtl?dtl.open:null, lineBox:line?r(line):null, lineH:line?Math.round(line.getBoundingClientRect().height):null, body:dtl?dtl.querySelector('.nsa-tn-body').textContent.replace(/\\s+/g,' ').trim():'', bodyVisible:dtl?dtl.querySelector('.nsa-tn-body').getClientRects().length>0:null, rows:[...s.querySelectorAll('tr[data-sup-row]')].filter(r=>!r.hidden).length}`);
  const reg = await ev(`return window.__novaSupplierProvider.suppliers().length`); const tst = await ev(`return window.__novaSupplierProvider.suppliers().filter(x=>/test|تجريب|[اإأآ]ختبار/i.test(x.name)).length`);
  const h = await read(); M('R124-item2 hidden', JSON.stringify(h));
  atk118(2, '2 hidden: the first line is ONLY «' + h.head + '» (' + (reg - tst) + ' معروض من ' + reg + ' — ' + tst + ' اختبار مستبعد); line height ' + h.lineH + 'px', new RegExp('^⚠ ' + (reg - tst) + ' معروض من ' + reg + ' — ' + tst + ' اختبار مستبعد$').test(h.head || '') && h.lineH <= 60, JSON.stringify(h));
  atk118(2, '2 hidden: test invoices, the totals split and the names are inside the folded element (closed: ' + (h.detOpen === false) + ', body visible ' + h.bodyVisible + ') and are NOT in the visible line; it holds «' + h.body.slice(0, 150) + '»', h.detOpen === false && h.bodyVisible === false && /فاتورة اختبار/.test(h.body) && /الإجمالي كله/.test(h.body) && /مورد اختبار 1/.test(h.body) && !/فاتورة اختبار|الإجمالي|مورد اختبار 1/.test(h.lineText), JSON.stringify(h));
  await shot('sup-line-hidden');
  await page.locator('#novaSupplierAccountsSection [data-nsa-testnames] summary').click(); await sleep(300);
  const o = await read(); await shot('sup-line-open');
  atk118(2, '2 opening «تفاصيل الاختبار» shows the other clauses (' + (o.bodyVisible) + ')', o.detOpen === true && o.bodyVisible === true, JSON.stringify(o));
  await page.locator('#novaSupplierAccountsSection [data-nsa-testnames] summary').click(); await sleep(200);
  atk118(2, '2 counters stay consistent: «' + h.count + '» = register ' + reg + ' − ' + tst + ' test = ' + (reg - tst) + ' and rows ' + h.rows, h.count === String(reg - tst) && h.rows === reg - tst, JSON.stringify(h));
  await page.locator('[data-nsa-showtest="1"]').click(); await sleep(900);
  const s2 = await read(); M('R124-item2 shown', JSON.stringify(s2));
  atk118(2, '2 shown: first line «' + s2.head + '» only; counter ' + s2.count, new RegExp('^✓ ' + reg + ' معروض من ' + reg + ' — منهم ' + tst + ' اختبار$').test(s2.head || '') && s2.count === String(reg), JSON.stringify(s2));
  await shot('sup-line-shown');
  await page.locator('[data-nsa-showtest="0"]').click(); await sleep(600);
  await page.locator('#nsaSupSearch').click(); await page.keyboard.type('شركة', { delay: 50 }); await sleep(400); const q = await read();
  atk118(2, '2 search «شركة» with test hidden: counter «' + q.count + '» of ' + (reg - tst) + ' and the line still says «' + q.head + '»', q.count === q.rows + ' من ' + (reg - tst) && new RegExp('^⚠ ' + (reg - tst) + ' معروض من ' + reg).test(q.head || ''), JSON.stringify(q));
  await page.locator('#novaSupplierAccountsSection [data-nsa-supclr]').click(); await sleep(300);
});

/* ====================== DEFECT 3: every expense row has a cancel or a visible reason ====================== */
await sec(3, 'old-paid', async () => {
  await goAccounts(); await goSec('المصروفات');
  /* an OLD paid expense: paid through the drawer BEFORE the per-expense drawer record existed (its record is removed to imitate it) */
  await ev(`window.novaExpenses.addFromDrawer(70,'مستند قديم مدفوع','other'); const m=JSON.parse(localStorage.getItem('nova-rx-exp-cash-v1')||'{}'); const id=Object.keys(m).pop(); delete m[id]; localStorage.setItem('nova-rx-exp-cash-v1',JSON.stringify(m)); return id`);
  /* an orphan paid expense: paid but with no drawer line at all, and a rejected one */
  await ev(`const S=window.NovaSupplierAccounts.createSupplierAccounts(localStorage,'nova.supplierAccounts',{categories:['rent','electricity','salaries','cleaning','transport','maintenance','other']}); S.addExpense({id:'r124-orph',amount:33,category:'other',document:'مستند بلا درج',createdBy:'u-r124',note:''}); S.approveExpense('r124-orph','u-appr'); S.payExpense('r124-orph'); S.addExpense({id:'r124-rej',amount:44,category:'other',document:'مستند مرفوض',createdBy:'u-r124',note:''}); S.rejectExpense('r124-rej','u-appr','سبب'); return 1`);
  await reloadTo('المصروفات');
  const rowsInfo = await ev(`return [...document.querySelectorAll('#novaExpensesSection tbody tr')].map(r=>({doc:(r.innerText||'').replace(/\\s+/g,' ').slice(0,60), cancel:!!r.querySelector('[data-nsa-act="cancelexp"]'), why:(r.querySelector('[data-nsa-noact]')||{}).innerText||'', bare: /^\\s*—\\s*$/.test((r.lastElementChild||{innerText:''}).innerText||'')}))`);
  const bad = rowsInfo.filter(r => !r.cancel && !r.why);
  atk118(3, '3 every expense row (' + rowsInfo.length + ') has either «إلغاء المصروف» or a visible one-line reason — rows with neither: ' + bad.length, rowsInfo.length >= 3 && bad.length === 0, JSON.stringify(bad.slice(0, 3)));
  const rej = rowsInfo.find(r => /مستند مرفوض/.test(r.doc));
  atk118(3, '3 the rejected row says why instead of a bare «—»: «' + (rej && rej.why) + '»', !!rej && !rej.cancel && /مفيش إجراء/.test(rej.why), JSON.stringify(rej));
  const dr = () => ev(`const d=window.novaDrawerExpected(); return d.expected!=null? d.expected : d.cash`);
  const d0 = await dr();
  const row = page.locator('#novaExpensesSection tr', { hasText: 'مستند قديم مدفوع' });
  atk118(3, '3 the OLD paid row has a working «إلغاء المصروف» button', await row.locator('[data-nsa-act="cancelexp"]').count() === 1, '');
  await row.locator('[data-nsa-act="cancelexp"]').click(); await sleep(600);
  const dt = await ev(`const d=document.querySelector('.nsa-dialog'); return {txt:d?d.innerText.replace(/\\s+/g,' '):'', ae:document.activeElement.innerText.trim()}`);
  atk118(3, '3 the confirmation shows amount, category and date («' + dt.txt.slice(0, 130) + '») and the focus starts on «رجوع» (' + dt.ae + ')', /70\.00/.test(dt.txt) && /أخرى/.test(dt.txt) && /\d{2}\/\d{2}\/\d{4}/.test(dt.txt) && /هترجع للدرج/.test(dt.txt) && dt.ae === 'رجوع', dt.txt);
  await page.locator('[data-nsa-cancel-yes]').click(); await sleep(900);
  const d1 = await dr(); const gone = await ev(`const r=[...document.querySelectorAll('#novaExpensesSection tbody tr')].find(r=>/مستند قديم مدفوع/.test(r.innerText)); return !!r&&!!r.querySelector('.nsa-badge-voided')`); /* R125 (Nova 3): the cancelled row now STAYS in «الكل» as a «ملغي» row (it used to leave the list) */
  atk118(3, '3 confirming returns the 70 to the drawer (expected cash ' + d0 + ' → ' + d1 + ') and the row stays as «ملغي» (' + gone + ')', Math.abs((d1 - d0) - 70) < 0.01 && gone, JSON.stringify({ d0, d1, gone }));
  await page.keyboard.press('Control+z'); await sleep(900); const d2 = await dr();
  atk118(3, '3 undo takes the 70 from the drawer again (' + d1 + ' → ' + d2 + ') and the row is back', Math.abs(d2 - d0) < 0.01 && await ev(`return [...document.querySelectorAll('#novaExpensesSection tbody tr')].some(r=>/مستند قديم مدفوع/.test(r.innerText))`), '');
  const orph = page.locator('#novaExpensesSection tr', { hasText: 'مستند بلا درج' });
  await orph.locator('[data-nsa-act="cancelexp"]').click(); await sleep(600);
  const ot = await ev(`const d=document.querySelector('.nsa-dialog'); return d?d.innerText.replace(/\\s+/g,' '):''`);
  atk118(3, '3 a paid row with NO drawer line says so in the confirmation («' + ot.slice(40, 190) + '») and leaves the drawer alone', /الدرج مش هيتغيّر/.test(ot) && /33\.00/.test(ot), ot);
  await page.keyboard.press('Escape'); await sleep(400);
  await shot('old-paid');
});

/* ====================== DEFECT 4: 11 undoable operations, all undone, then the explicit end ====================== */
await sec(4, 'undo-11', async () => {
  await goAccounts(); await goSec('المصروفات');
  await ev(`document.activeElement&&document.activeElement.blur&&document.activeElement.blur(); return 1`);
  for (let i = 0; i < 400 && !/وصلت لآخر عملية|مفيش حاجة/.test((await toastNow()) || ''); i++) { await page.keyboard.press('Control+z'); await sleep(25); }
  await sleep(300); const L0 = await ev(`return window.novaAccUndo.lost()`);
  const p0 = await paidN(); const c0 = await custCount();
  await mkDraft('r124-u11', 380, 'مصروف للتراجع الأخير'); await reloadTo('المصروفات');
  await ev(`for(let i=0;i<9;i++){ window.novaExpenses.addFromDrawer(12+i,'عملية تراجع '+(i+1),'other') } return 1`); await sleep(500);          /* 9 */
  await page.locator('#novaExpensesSection tr', { hasText: 'مصروف للتراجع الأخير' }).locator('[data-nsa-act="cancelexp"]').click(); await sleep(500); await page.locator('[data-nsa-cancel-yes]').click(); await sleep(700); /* 10 */
  await goCust(); await sleep(600); await delCust('DEMO-z8');                                                                                           /* 11 */
  const depth = await ev(`return window.novaAccUndo.count()`);
  const log = [];
  for (let i = 1; i <= 11; i++) { await page.keyboard.press('Control+z'); await sleep(220); log.push(i + ': ' + (((await toastNow()) || '').slice(0, 70))); }
  const p1 = await paidN(), c1 = await custCount(); const dstat = await ev(`const e=window.novaExpenses.list().find(x=>x.id==='r124-u11'); return e&&e.status`);
  M('R124-item4 live undo log', JSON.stringify(log));
  atk118(4, '4 11 operations done (history depth ' + depth + '), 11 Ctrl+Z: every press undid one (paid ' + (p1 + 9) + ' → ' + p1 + ', customers ' + (c0 - 1) + ' → ' + c1 + ', cancelled draft is «' + dstat + '» again), none stopped early; last undo toast «' + log[10] + '»', depth === 11 && p1 === p0 && c1 === c0 && dstat === 'draft' && /فاضل 0|^11:/.test(log[10]) && log.every((l, i) => !/وصلت لآخر/.test(l)), JSON.stringify({ depth, p0, p1, c0, c1, dstat, log }));
  await page.keyboard.press('Control+z'); await sleep(400);
  const end = (await toastNow()) || ''; const L1 = await ev(`return window.novaAccUndo.lost()`);
  M('R124-item4 end message', end);
  atk118(4, '4 the 12th press shows the explicit end message with counts: «' + end + '»', /وصلت لآخر عملية تتراجع \(اتراجع عن 11\)/.test(end) && (L1 === L0 ? /مفيش حاجة تانية في الجلسة/.test(end) : /فاضل \d+ عملية أقدم/.test(end)), JSON.stringify({ end, L0, L1 }));
  await shot('undo-end');
});

/* ====================== DEFECT 5: toast vs the approval badge + stamp, and the last row whole ====================== */
await sec(5, 'toast-badge', async () => {
  await goAccounts(); await goCust(); await sleep(800);
  /* also with a LONG approver name so the badge is wide */
  await ev(`const c=document.getElementById('nxScopeChip'); const b=c&&c.querySelector('b,strong'); if(b) b.textContent='د. أحمد محمود عبد الرحيم السيد الشناوي'; return 1`);
  await delCust('DEMO-z9'); await sleep(300);
  const bx = await chipBox(); const tb = await ev(RCm + `return R(document.getElementById('nxAccToast'))`);
  const sepX = tb && bx.chip && tb[0] >= bx.chip[0] + bx.chip[2] + 8;
  M('R124-item5 customers', JSON.stringify({ chip: bx.chip, toast: tb, stampVisibility: bx.stampVis, chipText: bx.text }));
  atk118(5, '5 customers: toast [' + tb + '] starts ' + (tb && bx.chip ? tb[0] - (bx.chip[0] + bx.chip[2]) : '?') + 'px to the right of the approval badge [' + bx.chip + '] (wide name too) — badge text fully readable: «' + bx.text.slice(0, 50) + '», not clipped (' + (bx.chipClip === false) + ')', !!sepX && bx.chipClip === false && /اعتماد محلي/.test(bx.text), JSON.stringify(bx));
  atk118(5, '5 customers: the build stamp state is explicit — hidden while the toast is up (visibility «' + bx.stampVis + '»), back after it closes', bx.stampVis === 'hidden', '');
  const wr = {}; for (const w of ['top', 'mid', 'end']) { await scrollAll(w); await sleep(300); wr[w] = await wholeRows('.nova-tbl-scroll'); }
  atk118(5, '5 customers: rows are never half-cut at the list bottom — cut rows top/mid/end: ' + ['top', 'mid', 'end'].map(k => k + ':' + wr[k].cut + ' of ' + wr[k].vis).join(' '), ['top', 'mid', 'end'].every(k => wr[k].cut === 0 && wr[k].vis >= 5), JSON.stringify(wr));
  await scrollAll('end'); await sleep(250);
  const lr = await lastRowBox('tr[data-cust-row]'); const ub = await undoBtn(); const cv = await coverNow();
  atk118(5, '5 customers: toast up at the list end — last row ' + JSON.stringify(lr && lr.row) + ' whole, its buttons visible+clickable without scrolling (' + (lr && lr.bs.map(b => b.t + ':' + b.hit).join(',')) + '), «تراجع» hit-testable, cells covered ' + cv.n, !!lr && lr.bs.length >= 1 && lr.bs.every(b => b.hit && b.inView) && !!ub && ub.hit && cv.n === 0, JSON.stringify({ lr, ub, cv }));
  await shot('toast-badge-cust');
  await clickClose(); await sleep(300);
  const bx2 = await chipBox(); atk118(5, '5 customers: after the toast closes the stamp is back (' + bx2.stampVis + ')', bx2.stampVis === 'visible', '');
  await page.keyboard.press('Control+z'); await sleep(300);
  /* expenses */
  await goAccounts(); await goSec('المصروفات');
  await ev(`const c=document.getElementById('nxScopeChip'); const b=c&&c.querySelector('b,strong'); if(b) b.textContent='د. أحمد محمود عبد الرحيم السيد الشناوي'; for(let i=0;i<12;i++){ window.novaExpenses.addFromDrawer(21+i,'صف '+(i+1),'other') } return 1`); await sleep(900);
  const eb = await chipBox(); const et = await ev(RCm + `return R(document.getElementById('nxAccToast'))`);
  atk118(5, '5 expenses: toast [' + et + '] clear of the badge [' + eb.chip + '], badge readable «' + eb.text.slice(0, 40) + '», stamp ' + eb.stampVis, !!et && eb.chip && et[0] >= eb.chip[0] + eb.chip[2] + 8 && eb.chipClip === false && eb.stampVis === 'hidden', JSON.stringify({ eb, et }));
  await scrollAll('end'); await sleep(300);
  const elr = await lastRowBox('#novaExpensesSection tbody tr'); const eub = await undoBtn(); const ecv = await coverNow();
  atk118(5, '5 expenses: at the list end the last row ' + JSON.stringify(elr && elr.row) + ' is whole and ends above the toast (' + (et && et[1]) + '), its buttons clickable (' + (elr && elr.bs.map(b => b.t + ':' + b.hit).join(',')) + '), «تراجع» hit-testable, covered cells ' + ecv.n, !!elr && elr.row[1] + elr.row[3] <= et[1] && elr.bs.every(b => b.hit && b.inView) && !!eub && eub.hit && ecv.n === 0, JSON.stringify({ elr, eub, ecv }));
  await shot('toast-badge-exp');
});

/* ====================== DEFECT 6: the shared-number warning never covers headers or rows ====================== */
await sec(6, 'banner', async () => {
  await goAccounts(); await goCust(); await sleep(800);
  const probe = async tag => ev(RCm + `const b=document.querySelector('.nova-dup-in'); const sc=document.querySelector('.nova-tbl-scroll'); const th=sc.querySelector('thead'); const bb=R(b), tb=R(th.querySelector('th')), sb=R(sc); const rows=[...sc.querySelectorAll('tbody tr')].map(r=>r.getBoundingClientRect()).filter(r=>r.bottom>tb[1]+tb[3]+2&&r.top<sb[1]+sb[3]); const rowTop=rows.length?Math.min(...rows.map(r=>r.top)):null; const hits=[...th.querySelectorAll('th')].filter(t=>t.getClientRects().length).map(t=>{const q=t.getBoundingClientRect(); const e=document.elementFromPoint(q.left+q.width/2,q.top+q.height/2); return !!e&&(t===e||t.contains(e))}); return {open:b.classList.contains('open'), banner:bb, head:tb, scroller:sb, bannerBottom:bb[1]+bb[3], headTop:tb[1], rowTop, thHit:hits.every(Boolean), pv:document.getElementById('novaPageView').scrollTop, inn:sc.scrollTop}`);
  const out = {};
  for (const open of [false, true]) {
    if (open) { await page.locator('.nova-dup-in').first().click(); await sleep(400); }
    for (const w of ['top', 'mid', 'end']) { await scrollAll(w); await sleep(350); const r = await probe(); out[(open ? 'open-' : 'closed-') + w] = r; }
    if (!open) await shot('banner-closed-mid');
  }
  await page.locator('.nova-dup-in').first().click(); await sleep(300);
  M('R124-item6 banner', JSON.stringify(out));
  const names = Object.keys(out).filter(k => /^closed-/.test(k)); /* R127: the open banner is an overlay that sits on the list's top rows (nothing moves) — the «ends above the headers» rule is for the folded banner */
  atk118(6, '6 banner closed/open × top/mid/end: it ends above the column headers (banner bottom ≤ header top) and all headers are clickable-through: ' + names.map(k => k + ' ' + out[k].bannerBottom + '≤' + out[k].headTop).join(' | '), names.every(k => out[k].bannerBottom <= out[k].headTop + 1 && out[k].thHit), JSON.stringify(out));
  atk118(6, '6 the first visible row starts below the headers at every scroll position (' + names.map(k => out[k].rowTop).join(',') + ')', names.every(k => out[k].rowTop == null || out[k].rowTop >= out[k].headTop + out[k].head[3] - 1), '');
  await page.locator('.nova-dup-in').first().click(); await sleep(400); await scrollAll('mid'); await sleep(350); await shot('banner-open-mid');
  const om = await probe(); await page.locator('.nova-dup-in').first().click(); await sleep(300);
  atk118(6, '6 screenshot state (open, mid-scroll): banner ' + om.banner + ' above header ' + om.head, !!om.head, JSON.stringify(om));
  await scrollAll('top');
});

/* ====================== DEFECT 7: focus after undo = the restored row's opener button ====================== */
await sec(7, 'undo-focus', async () => {
  await goAccounts(); await goCust(); await sleep(800);
  await ev(`const c=document.getElementById('nxScopeChip'); return 1`);
  await delCust('DEMO-z10'); await ev(`document.activeElement&&document.activeElement.blur&&document.activeElement.blur(); return 1`);
  await page.keyboard.press('Control+z'); await sleep(500);
  let a = await activeSel();
  atk118(7, '7 customers (keyboard Ctrl+Z): focus is on the restored row\'s «تفاصيل» → ' + JSON.stringify(a), a && (a.det === 'DEMO-z10' || a.del === 'DEMO-z10'), JSON.stringify(a));
  await delCust('DEMO-z11'); await pressUndo(await ev(RCm + `const b=document.querySelector('#nxAccToast [data-acc-undo]'); return {btn:R(b)}`)); await sleep(500);
  a = await activeSel();
  atk118(7, '7 customers (mouse on «تراجع»): focus is on the restored row\'s «تفاصيل» → ' + JSON.stringify(a), a && (a.det === 'DEMO-z11' || a.del === 'DEMO-z11'), JSON.stringify(a));
  await goAccounts(); await goSec('المصروفات');
  await mkDraft('r124-f1', 410, 'مصروف تركيز'); await reloadTo('المصروفات');
  await page.locator('#novaExpensesSection tr', { hasText: 'مصروف تركيز' }).locator('[data-nsa-act="cancelexp"]').click(); await sleep(500); await page.locator('[data-nsa-cancel-yes]').click(); await sleep(700);
  await page.keyboard.press('Control+z'); await sleep(600);
  a = await activeSel();
  atk118(7, '7 expenses (keyboard Ctrl+Z after cancelling): focus is on that row\'s «إلغاء المصروف» → ' + JSON.stringify(a), a && a.act === 'cancelexp' && a.eid === 'r124-f1', JSON.stringify(a));
  await page.locator('#novaExpensesSection tr', { hasText: 'مصروف تركيز' }).locator('[data-nsa-act="cancelexp"]').click(); await sleep(500); await page.locator('[data-nsa-cancel-yes]').click(); await sleep(700);
  await pressUndo(await ev(RCm + `const b=document.querySelector('#nxAccToast [data-acc-undo]'); return {btn:R(b)}`)); await sleep(600);
  a = await activeSel();
  atk118(7, '7 expenses (mouse on «تراجع»): focus is on that row\'s «إلغاء المصروف» → ' + JSON.stringify(a), a && a.act === 'cancelexp' && a.eid === 'r124-f1', JSON.stringify(a));
});

/* ====================== DEFECT 8: the stamp never covers a table row, data or button, on any screen ====================== */
await sec(8, 'stamp', async () => {
  const check = async (name, scrollEnd) => {
    if (scrollEnd) { await ev(`document.querySelectorAll('*').forEach(e=>{const cs=getComputedStyle(e);if((cs.overflowY==='auto'||cs.overflowY==='scroll')&&e.scrollHeight>e.clientHeight+2&&e.getClientRects().length)e.scrollTop=99999}); return 1`); await sleep(700); await ev(`document.querySelectorAll('*').forEach(e=>{const cs=getComputedStyle(e);if((cs.overflowY==='auto'||cs.overflowY==='scroll')&&e.scrollHeight>e.clientHeight+2&&e.getClientRects().length)e.scrollTop=99999}); return 1`); await sleep(500); }
    const r = await ev(CLIP + RCm + `const s=document.getElementById('nxBuild'); const sr=R(s); const hits=[...document.querySelectorAll('tr,td,th,button,a[href],input,select,textarea,[role=row],[role=button],iframe,.nova-kpi,label')].filter(e=>e.getClientRects().length&&!e.closest('#nxScopeChip')&&e.id!=='nxBuild').filter(e=>{ const cs=getComputedStyle(e); if(cs.visibility==='hidden'||cs.opacity==='0'||cs.pointerEvents==='none'&&e.tagName==='IFRAME') return false; if(e.tagName!=='IFRAME'&&!((e.innerText||e.value||'')+'').trim()&&e.tagName!=='INPUT') return false; const c=clipOf(e); return sr&&c&&c[0]<sr[0]+sr[2]&&sr[0]<c[2]&&c[1]<sr[1]+sr[3]&&sr[1]<c[3]}).map(e=>e.tagName+':'+((e.innerText||e.value||e.id||'')+'').trim().slice(0,14)); return {stamp:sr, vis:s&&getComputedStyle(s).visibility, hits:hits.slice(0,6), n:hits.length, page:document.body.dataset.activePage}`);
    M('R124-item8 ' + name, JSON.stringify(r));
    atk118(8, '8 «' + name + '»' + (scrollEnd ? ' (scrolled to the end)' : '') + ': stamp ' + JSON.stringify(r.stamp) + ' covers ' + r.n + ' rows/data/buttons' + (r.n ? ' (' + r.hits.join('|') + ')' : ''), r.vis === 'visible' && r.n === 0 && !!r.stamp, JSON.stringify(r));
    return r;
  };
  const tab = async (sel, wait) => { await ev('const x=document.querySelector("#nxAccToast [data-acc-x]"); if(x) x.click(); return 1'); await page.locator(sel).first().evaluate(e => e.click()); await sleep(wait || 1200); await approveIf('هاني'); await sleep(wait ? wait : 1200); };
  await clickClose(); await page.locator('[data-page="sale"]').first().click(); await sleep(900); await check('sale', false);
  await tab('[data-page="products"]', 1500); await check('inventory (top)', false); await shot('inventory-top'); await check('inventory (list bottom)', true); await shot('inventory-bottom');
  await tab('[data-page="invoices"]', 1200); await check('invoices (top)', false); await check('invoices (end)', true);
  await tab('[data-page="settings"]', 1200); await check('settings (end)', true);
  await tab('#novaPurchasesNav', 5200); await check('orders', false); await shot('orders');
  await goAccounts(); await check('accounts summary (end)', true);
  await goCust(); await check('customers', false); await check('customers (end)', true);
  await goAccounts(); await goSec('الموردين'); await check('suppliers (end)', true);
  await goSec('المصروفات'); await check('expenses (end)', true);
});

/* ====================== summary ====================== */
for (let i = 1; i <= 8; i++) { if (!A118[i - 1].length && run(i)) console.log('FAIL [item ' + i + '] no assertion ran'); }
const fails = A118.flat().filter(x => !x).length + errors.filter(e => !/ResizeObserver|Failed to load resource|net::/.test(e)).length;
console.log(fails ? 'FAIL ' + fails : 'ALL PASS ' + A118.flat().length);
console.log('console errors', JSON.stringify(errors.slice(0, 5)));
await browser.close();
process.exit(fails ? 1 : 0);
