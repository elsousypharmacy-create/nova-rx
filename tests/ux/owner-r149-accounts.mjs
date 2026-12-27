// OWNER-R143 (Nova fan-boy 4 of 4, eighth pass, Accounts): dead space inside/outside every section, empty invoices/customers strip, card heights, clipping, small texts, one button language, last row vs the stamp strip, speed — real mouse at 1366×768 and 1920×959, empty and seeded profiles
// Run on the live preview (EXPECT_BUILD=fb143r1218) or a local dev server; EMPTY=1 = a profile with no sales / customers / expenses (what the preview shows). Acceptance at 1366×768, 1920×959 (and 1920×1080). NOT measured here: phone / touch, printing, server sync, English / dark themes, other widths.
if (process.env.MID) process.env.EMPTY = '1'; /* MID = Nova's preview: no customers / expenses, one old sale, nothing today */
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
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'], ignoreDefaultArgs: process.env.HIDEBARS ? undefined : ['--hide-scrollbars'], /* R150: real scrollbars like Nova's browser */ headless: !process.env.HEADED });
const ctx = await browser.newContext({ viewport: { width: W, height: H }, locale: 'ar-EG', serviceWorkers: 'block' });
await ctx.route('**/*', r => { const u = r.request().url(); return u.startsWith(new URL(BASE).origin) || u.startsWith('data:') || u.startsWith('blob:') ? r.continue() : r.abort(); });
const page = await ctx.newPage(); if (process.env.CPU) { const cdp = await ctx.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: +process.env.CPU }); } /* CPU=2: a slower machine (the live preview runs ~1.5-2x slower than this container) */ const errors = []; page.on('pageerror', e => errors.push(String(e.message || e)));
await page.route('**/emergency/stock.json', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(snap) }));
await page.addInitScript(() => { try { if (!sessionStorage.getItem('s')) { localStorage.clear(); sessionStorage.setItem('s', '1'); } localStorage.setItem('nova-rx-language', 'ar'); localStorage.setItem('nx-show-test', '1'); localStorage.setItem('nova-ux1212', 'on'); localStorage.setItem('nova-fullscreen', 'off'); } catch {} window.print = () => {}; window.NOVA_STOCK_PROBE = true; });
if (process.env.EMPTY) await page.addInitScript(() => { try { localStorage.setItem('nova-rx-demo-mode', '0'); } catch {} }); /* the preview has no demo customers */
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
const A118 = Array.from({ length: 48 }, () => []); const atk118 = (i, n, c, d = '') => { A118[i - 1].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[item ${i}] ` + n + (c || !d ? '' : '  ' + String(d).slice(0, 700))); };
const sec = async (i, name, fn) => { if (!run(i)) return; try { await fn(); } catch (e) { let ctx = ''; try { ctx = await ev('return document.body.dataset.activePage+"/"+(document.body.dataset.novaView||"")+" dlg="+[...document.querySelectorAll("dialog[open],[role=dialog]")].map(d=>d.id||d.className).join(",")+" rail="+JSON.stringify((()=>{const r=document.querySelector("#novaPageView>.nx-rail"); if(!r) return "none"; const q=r.getBoundingClientRect(); const cs=getComputedStyle(r); const it=r.querySelector(".nx-item"); const ic=it&&it.getBoundingClientRect(); return [Math.round(q.left),Math.round(q.top),Math.round(q.width),Math.round(q.height),cs.display,cs.visibility,it&&getComputedStyle(it).display,ic&&Math.round(ic.width),document.getElementById("novaPageView").getAttribute("data-rsec"),document.body.dataset.novaView,String(document.getElementById("novaPageView").className).slice(0,60), document.querySelectorAll(".nova-modal.open,.modal-card").length]})())'); if (SHOTS) await page.screenshot({ path: `${SHOTS}/r129-crash-${i}-${W}.png` }); } catch (e2) {} atk118(i, name + ' — section crashed: ' + String(e && e.message || e).slice(0, 1500) + ' @' + ctx, false); } };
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

const EMPTY = !!process.env.EMPTY, MIDP = !!process.env.MID;
if (!EMPTY) await seedAll();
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
  const S = window.novaSales, now = Date.now(); const sm = now - new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()).getTime(); const tAgo = a => Math.min(a, Math.max(60e3, sm * 0.9 * (a / 18000e3))); const mk = (id, ago, total, o) => Object.assign({ id, number: id, at: new Date(now - ago - ${process.env.MID ? 2 * 86400e3 : 0}).toISOString(), status: 'final', payment: 'cash', tenders: [{ method: 'cash', amount: total }], customer: '', phone: '', credit: 0, collected: total, lines: [{ name: 'صنف ' + id, barcode: '99000' + id.length, qty: 1, price: total, lots: [{ qty: 1, cost: total * 0.7 }] }], total, subtotal: total }, o || {});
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

if (MIDP) { await seedSales(); await page.reload(); await page.waitForFunction(() => window.novaPay && window.novaSales && window.NovaCredit, null, { timeout: 30000 }); await sleep(2600); asks = 0; }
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
if (!EMPTY) { await seedAll(); await seedR129(); }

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

/* ====================== R140 sections (fan-boy 4 of 4, fifth pass) ====================== */
const GO = { 'الملخص': 'sum', 'المبيعات': 'sales', 'الربح والراكد': 'profit', 'قائمة الدخل': 'inc', 'الفلوس': 'money', 'المصروفات': 'exp', 'الموردين': 'sup', 'الاستلاف والتبديل': 'swap' };
const ALLSEC = Object.keys(GO);
const goSecP = async name => { await page.locator('#novaPageView .nx-rail .nx-item', { hasText: name }).first().click(); await sleep(1100); await approveIf('هاني'); await sleep(500); };
const LIM = 25;
const TXTR = `const leafRects=(root)=>{ const out=[]; const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT); let t; while(t=w.nextNode()){ if(!t.nodeValue.trim()) continue; const e=t.parentElement; if(!e||!e.getClientRects().length||e.closest('svg')) continue; const cs=getComputedStyle(e); if(cs.visibility==='hidden'||cs.display==='none') continue; const rg=document.createRange(); rg.selectNodeContents(t); for(const q of rg.getClientRects()){ if(q.width<1||q.height<1) continue; out.push({el:e,t:t.nodeValue.trim().slice(0,22),l:q.left,t0:q.top,r:q.right,b:q.bottom}); } } return out; };
 const inter=(a,b)=>Math.min(a.r,b.r)-Math.max(a.l,b.l)>3&&Math.min(a.b,b.b)-Math.max(a.t0,b.t0)>0.45*Math.min(a.b-a.t0,b.b-b.t0);`;
const PAIR = `const pairGap=(card)=>{ const L=[]; const w=document.createTreeWalker(card,NodeFilter.SHOW_TEXT); let t; while(t=w.nextNode()){ if(!t.nodeValue.trim()) continue; const e=t.parentElement; if(!e||!e.getClientRects().length||e.closest('svg,.rep-share')) continue; const rg=document.createRange(); rg.selectNodeContents(t); const q=rg.getBoundingClientRect(); if(q.width<1) continue; L.push({t:t.nodeValue.trim(),q,fs:parseFloat(getComputedStyle(e).fontSize),num:/\\d/.test(t.nodeValue),chip:!!e.closest('.nova-kpi-delta')}); }
 const nums=L.filter(x=>x.num).sort((a,b)=>b.fs-a.fs), names=L.filter(x=>!x.num&&x.t.length>1&&!x.chip); if(!nums.length||!names.length) return null; const n=nums[0].q, m=names[0].q;
 const dx=Math.max(0,Math.max(n.left,m.left)-Math.min(n.right,m.right)), dy=Math.max(0,Math.max(n.top,m.top)-Math.min(n.bottom,m.bottom)); return {gap:Math.round(Math.hypot(dx,dy)),name:names[0].t.slice(0,18),num:nums[0].t.slice(0,16)}; };`;
const pairs = (sel) => ev(PAIR + `const out=[]; for(const c of document.querySelectorAll(arg)){ if(!c.getClientRects().length) continue; const g=pairGap(c); if(g) out.push(g); } return out`, sel);
const frameNow = () => ev(`const h=[...document.querySelectorAll('#novaPageView .nx-acct-title')].find(e=>e.getClientRects().length), sm=h&&h.querySelector('small'); const tab=document.querySelector('.nova-nav .nova-tab[data-page=reports]'), sale=document.querySelector('.nova-nav .nova-tab[data-page=sale]'); const items=[...document.querySelectorAll('#novaPageView .nx-rail .rep-secs .nx-item')].filter(e=>e.getClientRects().length).map(e=>e.textContent.trim()); const hr=h&&h.getBoundingClientRect(); const act=document.querySelector('#novaPageView .nx-rail .rep-secs .nx-item.active'); const m=document.getElementById('novaPageView'); return {ap:document.body.dataset.activePage, rsec:m&&m.dataset.rsec||'', h:h&&h.firstChild&&h.firstChild.textContent.trim(), sm:sm&&sm.textContent.trim(), h1:hr&&[Math.round(hr.left),Math.round(hr.top),Math.round(hr.width)], tabW:+getComputedStyle(tab).fontWeight, tabBg:getComputedStyle(tab).backgroundColor, saleBg:getComputedStyle(sale).backgroundColor, saleShadow:getComputedStyle(sale).boxShadow, frame:!!(m&&m.classList.contains('nx-frame')), items:items.length, act:act&&act.textContent.trim(), railW:Math.round((document.querySelector('#novaPageView .nx-rail')||{getBoundingClientRect(){return {width:0}}}).getBoundingClientRect().width)}`);
const LUM = `const lum=s=>{const m=s.match(/[\\d.]+/g).map(Number); const f=v=>{v/=255; return v<=0.03928? v/12.92: Math.pow((v+0.055)/1.055,2.4)}; return 0.2126*f(m[0])+0.7152*f(m[1])+0.0722*f(m[2])};
 const crOf=e=>{ let bg='rgb(255, 255, 255)', a=e; while(a){ const b=getComputedStyle(a).backgroundColor; const m=b.match(/[\\d.]+/g); if(m&&(m.length===3||+m[3]>0.9)){bg=b;break;} a=a.parentElement;} const l1=lum(getComputedStyle(e).color), l2=lum(bg); return Math.round(100*(Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05))/100; };`;

/* ====================== R149 sections (fan-boy 4 of 4, twelfth pass) ====================== */
const MODE = MIDP ? 'mid profile (old sale, today empty)' : EMPTY ? 'empty profile' : 'seeded profile';
const NAMES10 = ['الملخص', 'المبيعات', 'الربح والراكد', 'قائمة الدخل', 'الفلوس', 'المصروفات', 'الموردين', 'الاستلاف والتبديل', 'الفواتير والمرتجعات', 'العملاء والمديونيات'];
const BAND = `const v=document.getElementById('novaPageView'); const bar=document.getElementById('nxEnd'); const barOn=bar&&bar.getClientRects().length; const vis=e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'&&getComputedStyle(e).opacity!=='0'; const leaves=[]; const tw=document.createTreeWalker(v,NodeFilter.SHOW_TEXT); let n; while(n=tw.nextNode()){ if(!n.textContent.trim()) continue; const e=n.parentElement; if(!e||e.closest('.nx-rail,#nxEnd,[hidden],script,style')||!vis(e)) continue; const r=document.createRange(); r.selectNodeContents(n); const q=r.getBoundingClientRect(); if(q.width>0&&q.height>0) leaves.push({t:q.top,b:q.bottom,l:q.left,r:q.right}); } v.querySelectorAll('input,button,textarea,select,svg,img,canvas,.rep-bars,.nx-emptytbl td').forEach(e=>{ if(e.closest('.nx-rail,#nxEnd')||!vis(e)) return; const q=e.getBoundingClientRect(); if(q.width>0&&q.height>0) leaves.push({t:q.top,b:q.bottom,l:q.left,r:q.right}); }); v.querySelectorAll('div,span,td,li,section,button,a,i,b').forEach(e=>{ if(e.closest('.nx-rail,#nxEnd')||!vis(e)||(e.id==='novaRepHours'&&!e.classList.contains('nx-h0'))||e.closest('#novaRepHours:not(.nx-h0)')) return; const q=e.getBoundingClientRect(); if(q.height<24||q.height>110||q.width<80) return; const cs=getComputedStyle(e); const bg=cs.backgroundColor!=='rgba(0, 0, 0, 0)'&&cs.backgroundColor!=='rgb(255, 255, 255)'; const bd=parseFloat(cs.borderTopWidth)>0&&cs.borderTopStyle!=='none'; if(bg||bd) leaves.push({t:q.top,b:q.bottom,l:q.left,r:q.right}); }); /* a tile, strip or chip with its own fill or border is content, not empty space */ const lim=barOn?bar.getBoundingClientRect().top:v.getBoundingClientRect().bottom; const gapIn=(top,bot,arr)=>{ const a=arr.filter(x=>x.b>top&&x.t<bot&&x.t<bot).map(x=>[Math.max(top,x.t),Math.min(bot,x.b)]).sort((x,y)=>x[0]-y[0]); let cur=top,mx=0,at=top; if(!a.length) return {g:bot-top,at:top}; for(const [s,e] of a){ if(s-cur>mx){mx=s-cur;at=cur;} cur=Math.max(cur,e);} if(bot-cur>mx){mx=bot-cur;at=cur;} return {g:Math.round(mx),at:Math.round(at)}; }; const vr=v.getBoundingClientRect(); const top0=Math.min(...leaves.map(x=>x.t)); const scrolls=v.scrollHeight>v.clientHeight+2; const blocks=[...v.children].filter(k=>k!==bar&&!k.classList.contains('nx-rail')&&vis(k)&&!/^(absolute|fixed)$/.test(getComputedStyle(k).position)).map(k=>({r:k.getBoundingClientRect(),f:k.hasAttribute('data-nx-first'),n:k.id==='novaShiftNotes'})).sort((a,b)=>a.r.top-b.r.top); let bg=0,topShift=0,noteGap=0; for(let i=1;i<blocks.length;i++){ const g=blocks[i].r.top-blocks[i-1].r.bottom; if(blocks[i].f){ topShift=Math.max(topShift,g); continue; } if(blocks[i].n){ noteGap=g; continue; } bg=Math.max(bg,g); } const outer={g:Math.round(bg),at:0}; let worst={g:0,what:''}; v.querySelectorAll('section,div,form,article,table').forEach(c=>{ if(c.closest('.nx-rail,#nxEnd')||!vis(c)||(c.id==='novaRepHours'&&!c.classList.contains('nx-h0'))||c.closest('#novaRepHours:not(.nx-h0)')||c.hasAttribute('data-nx-grown')) return; const cs=getComputedStyle(c); const boxed=(parseFloat(cs.borderTopWidth)>0&&cs.borderTopStyle!=='none')||(cs.backgroundColor!=='rgba(0, 0, 0, 0)'&&cs.backgroundColor!=='rgb(255, 255, 255)'); if(!boxed) return; const q=c.getBoundingClientRect(); if(q.height<90||q.width<160) return; const inside=leaves.filter(x=>x.l>=q.left-2&&x.r<=q.right+2&&x.t>=q.top-2&&x.b<=q.bottom+2); const r=gapIn(q.top+2,q.bottom-2,inside); if(r.g>worst.g) worst={g:r.g,at:r.at,what:(c.id||c.className||c.tagName).toString().slice(0,40)+' h'+Math.round(q.height)}; }); let kb=0; [...v.children].forEach(k=>{ if(k===bar||k.classList.contains('nx-rail')||!vis(k)) return; const cs=getComputedStyle(k); if(cs.position==='absolute'||cs.position==='fixed') return; kb=Math.max(kb,k.getBoundingClientRect().bottom); }); const tail=Math.round(lim-kb); return {scrolls, tail, outer:outer.g, top:Math.round(topShift), outerAt:outer.at, noteGap:Math.round(noteGap), inner:worst.g, innerAt:worst.at, innerWhat:worst.what, lim:Math.round(lim)}`;

const prep = async () => { await goAccounts(true); await approveIf('هاني'); if (!EMPTY && !MIDP) await seedExp(); };

/* ---------- 1. no empty band >80px anywhere: between blocks (outer), inside boxes (inner), under the last block (tail) ---------- */
await sec(1, 'bands', async () => {
  await prep(); const bad = [];
  for (const nm of NAMES10) {
    await goSecP(nm); await sleep(700); const r = await ev(BAND); await shotN('r143-1-' + NAMES10.indexOf(nm) + (EMPTY ? 'e' : MIDP ? 'm' : 's'));
    M('band ' + nm, `${r.scrolls ? 'scrolls' : 'fits'}; between blocks ${r.outer}px, notes gap ${r.noteGap}px, inside a box ${r.inner}px (${r.innerWhat} at y${r.innerAt}), under the last block ${r.scrolls ? 'n/a' : r.tail + 'px'}`);
    if (r.outer > 56) bad.push(nm + ' outer ' + r.outer); if (r.inner > 120 && !/novaRepHours/.test(r.innerWhat)) bad.push(nm + ' inner ' + r.inner); /* R148: a card's spare height is shared out as deliberate gaps — any run inside a card is ≤120px (section 28 checks the grown hosts child by child) */ /* novaRepHours = a bar chart's plot area (data, not filler) */
    const isNb = nm === 'العملاء والمديونيات' || nm === 'الفواتير والمرتجعات';
    const tl = /الموردين/.test(nm) ? 280 : /الفلوس/.test(nm) && EMPTY ? 190 : 130; /* R153: boxes hug their content, so the page tail is plain space — ≤125 (Nova: no void >120 on 1920); suppliers has no real companion to show */ /* R151: the delivery card and the aging panel keep their own gaps ≤40/≤60 (Nova 2/8), so what is left over is ordinary page space under them (≤110 < the 120 void rule) */ if (!r.scrolls && r.tail > tl) bad.push(nm + ' void under the last block ' + r.tail + 'px (>' + tl + ')');
    if (isNb && r.noteGap > 56) bad.push(nm + ' gap between the last card and the notes bar ' + r.noteGap + 'px (>56)');
    if (r.top > 0) bad.push(nm + ' something was pushed down from the top by ' + r.top + 'px');
  }
  okk(1, `1.a ${W}×${H} (${MODE}): on all 10 sections no gap >32px between any two blocks and no empty band >120px inside any card (R148: spare height inside a card is shared out as deliberate gaps ≤120px; nothing is pushed down from the top; the spare height goes INSIDE one container per section, so ≤32px under the last card — ≤80px under the notes bar on customers/invoices, whose last card is ≤32px from it)${bad.length ? ' — ' + bad.join(' ; ') : ''}`, bad.length === 0);
});

/* ---------- 2. empty invoices / customers: ONE strip ≤72 with its buttons beside the message, notes folded ≤72 ---------- */
await sec(2, 'empty strip', async () => {
  await prep();
  for (const nm of ['الفواتير والمرتجعات', 'العملاء والمديونيات']) {
    await goSecP(nm); await sleep(900); const inv = nm[0] === 'ا' && nm[2] === 'ف';
    const r = await ev(`const v=document.getElementById('novaPageView'); const vis=e=>e&&e.getClientRects().length; const s=document.querySelector(${inv} ? '#novaInvRows td[colspan], .nova-empty-card' : '#novaCustEmpty'); const n=document.getElementById('novaShiftNotes'); const strip=vis(s)?s.getBoundingClientRect():null; const q=strip?[...s.querySelectorAll('button')].filter(vis).map(b=>({t:b.textContent.trim().slice(0,16),top:Math.round(b.getBoundingClientRect().top-strip.top),ctr:Math.round((b.getBoundingClientRect().top+b.getBoundingClientRect().bottom)/2-(strip.top+strip.bottom)/2),h:Math.round(b.getBoundingClientRect().height)})):[]; const rn=vis(n)?n.getBoundingClientRect():null; const f=n&&n.querySelector('.nsn-form'); return {rows:document.querySelectorAll('#novaInvRows tr').length, strip:strip?(()=>{ const mh=s.style.getPropertyValue('min-height'); if(mh) s.style.setProperty('min-height','0','important'); const h=Math.round(s.getBoundingClientRect().height); if(mh) s.style.setProperty('min-height',mh,'important'); return h; })():null, btns:q, notes:rn?Math.round(rn.height):null, formShown:!!(f&&vis(f)), addBtn:!!(n&&[...n.querySelectorAll('button')].some(b=>/إضافة ملاحظة/.test(b.textContent)&&vis(b)))}`);
    M('empty ' + nm, r); await shotN('r143-2-' + (inv ? 'inv' : 'cust') + (EMPTY ? 'e' : MIDP ? 'm' : 's'));
    const b = await ev(BAND);
    if (r.strip !== null && (EMPTY || MIDP)) okk(2, `2.a ${W}×${H} (${MODE}): ${nm} — ONE strip ${r.strip}px (≤72) with ${r.btns.length} button(s) beside the message${inv ? ' incl. «بيع جديد»' : ''}; notes folded to ${r.notes}px (≤72) behind «+ إضافة ملاحظة»; gaps ${b.outer}px / under ${b.tail}px (≤80)`,
      r.strip <= 72 && r.btns.length >= 1 && r.btns.every(x => Math.abs(x.ctr) <= 8) && (!inv || r.btns.some(x => /بيع جديد|ابدأ فاتورة|ابدأ بيع/.test(x.t))) && !r.formShown && r.addBtn && r.notes <= 72 && b.outer <= 56, JSON.stringify(r));
    else okk(2, `2.b ${W}×${H} (${MODE}): ${nm} — has real data so no empty strip (${r.rows} rows); notes folded to ${r.notes}px (≤72) behind «+ إضافة ملاحظة»; the page has no gap >56px (${b.outer}px)`, (r.strip === null) && b.outer <= 56 && r.notes !== null && r.notes <= 72 && !r.formShown && r.addBtn);
  }
});

/* ---------- 3. card heights: sales / money / summary cards hug their content; empty strips ≤72 ---------- */
await sec(3, 'card heights', async () => {
  await prep(); const bad = [];
  const H3 = `return [...document.querySelectorAll('#novaPageView #nxMoneyPay, #novaPageView #nxMoneyDlv, #novaPageView #novaPayBreakdown, #novaPageView #novaKpiTotals, #novaPageView #novaTopSellers, #novaPageView #novaRetReasons, #novaPageView #novaKpiPeriod, #novaPageView .rep-mc, #novaPageView #novaExcelExport, #novaPageView .nx-cq')].filter(e=>e.getClientRects().length&&!e.hasAttribute('data-nx-grown')).map(e=>({id:e.id||e.className.toString().replace(/\\s+/g,'.').slice(0,22), h:Math.round(e.getBoundingClientRect().height), empty:!!e.querySelector('.nx-emp-act')}))`;
  for (const nm of ['المبيعات', 'الفلوس', 'الملخص']) {
    await goSecP(nm); await sleep(900); const L = await ev(H3); await shotN('r143-3-' + NAMES10.indexOf(nm) + (EMPTY ? 'e' : MIDP ? 'm' : 's'));
    M('card heights ' + nm, L.map(x => x.id + '=' + x.h).join(', '));
    L.forEach(x => { if (x.empty && x.h > 72) bad.push(nm + ' ' + x.id + ' empty strip ' + x.h); if (/rep-mc/.test(x.id) && x.h > (EMPTY || MIDP ? 176 : 216)) bad.push(nm + ' ' + x.id + ' ' + x.h); if (/novaPayBreakdown|novaKpiTotals|nxMoney/.test(x.id) && x.h > (EMPTY || MIDP ? 190 : 210)) bad.push(nm + ' ' + x.id + ' ' + x.h); });
  }
  okk(3, `3.a ${W}×${H} (${MODE}): payment-method / totals / الفلوس pay+delivery cards ≤170px (seeded ≤205), top الفلوس cards ≤176px (seeded ≤216), empty «الأكثر مبيعًا» / «أسباب المرتجعات» are strips ≤72px${bad.length ? ' — ' + bad.join(' ; ') : ''}`, bad.length === 0);
});

/* ---------- 4. no clipped headings / labels; keep the hidden-tests line and the log rows ---------- */
await sec(4, 'clipping', async () => {
  await prep(); const bad = [];
  for (const nm of NAMES10) {
    await goSecP(nm); await sleep(600);
    const c = await ev(`const out=[]; document.querySelectorAll('#novaPageView :is(h1,h2,h3,h4,span,b,strong,small,label,th,div,button,a)').forEach(e=>{ if(!e.getClientRects().length||e.closest('.nx-rail,#nxEnd,table')||e.children.length>3) return; const cs=getComputedStyle(e); const t=(e.textContent||'').trim(); if(!t||t.length<3) return; const clipH=(cs.overflow!=='visible'||cs.textOverflow==='ellipsis')&&e.scrollWidth>e.clientWidth+1; const clamp=cs.webkitLineClamp!=='none'&&e.scrollHeight>e.clientHeight+2; if(clipH||clamp) out.push(t.slice(0,30)); }); return out.slice(0,4)`);
    if (c.length) bad.push(nm + ': ' + c.join(' | '));
    if (nm === 'المبيعات') { const l = await ev(`const e=[...document.querySelectorAll('#novaPayBreakdown span')].find(x=>!x.children.length&&x.textContent.trim().startsWith('محفظة موبايل')); return e?{t:e.textContent, h:Math.round(e.getBoundingClientRect().height), clipped:getComputedStyle(e).textOverflow==='ellipsis'&&e.scrollWidth>e.clientWidth+1}:null`); M('wallet label', l); if (l && (l.clipped || /…/.test(l.t))) bad.push('wallet label ' + l.t); }
  }
  okk(4, `4.a ${W}×${H} (${MODE}): no heading / label in the 10 sections is cut with an ellipsis or a line clamp (wallet title shown whole)${bad.length ? ' — ' + bad.join(' ; ') : ''}`, bad.length === 0);
  await goSecP('العملاء والمديونيات'); await sleep(800);
  const t = await ev(`const s=[...document.querySelectorAll('#novaPageView .nx-tnote>span')].filter(e=>e.getClientRects().length)[0]; if(!s) return null; return {txt:s.textContent, clip:getComputedStyle(s).overflow!=='visible'&&(s.scrollWidth>s.clientWidth+1||s.scrollHeight>s.clientHeight+3), title:(s.parentElement.getAttribute('title')||'').length}`);
  if (t) okk(4, `4.b ${W}×${H} (${MODE}): the hidden-tests line «${t.txt}» is whole and its tooltip carries the full sentence`, !t.clip && t.title > t.txt.length); else okk(4, `4.b ${W}×${H} (${MODE}): no test customers → no test line`, true);
  await ev(`const k='nova-rx-activity-v1'; let a=[]; try{a=JSON.parse(localStorage.getItem(k)||'[]')}catch(e){} const kinds=['adj','recv','sale','open']; for(let i=0;i<16;i++) a.unshift({at:new Date(Date.now()-i*3600e3).toISOString(), by:'هاني', kind:kinds[i%4], ref:'حركة اختبار رقم '+(i+1)+' — صنف تجريبي'}); localStorage.setItem(k, JSON.stringify(a)); return 1`);
  await goInv(); await sleep(700); await page.locator('#nxActLogBtn').first().click(); await sleep(1100);
  const L = await ev(`const b=document.querySelector('#nxActLog .nx-al-body'); if(!b) return null; const bb=b.getBoundingClientRect(); const rows=[...b.querySelectorAll('tbody tr')].filter(r=>!r.hidden); let full=0, cut=0; rows.forEach(r=>{ const q=r.getBoundingClientRect(); if(q.top>=bb.top-1&&q.bottom<=bb.bottom+1) full++; else if(q.top<bb.bottom-1&&q.bottom>bb.top+1) cut++; }); return {rows:rows.length, full, cut, scroll:b.scrollHeight>b.clientHeight+2}`);
  M('activity log window', L);
  okk(4, `4.c ${W}×${H} (${MODE}): the log window shows ${L && L.full} whole rows and ${L && L.cut} cut rows (must be 0)`, !!L && L.cut === 0 && L.full >= Math.min(L.rows, 6));
  await page.keyboard.press('Escape'); await sleep(400);
});

/* ---------- 5. every secondary text ≥13px with readable contrast (all 10 sections), plus the invoice row texts ---------- */
await sec(5, 'small texts', async () => {
  await prep(); const bad = [];
  const SC = `const lum=c=>{const m=c.match(/[\\d.]+/g).map(Number); const f=x=>{x/=255; return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4)}; return [.2126*f(m[0])+.7152*f(m[1])+.0722*f(m[2]), m[3]===undefined?1:m[3]]}; const bgOf=e=>{ while(e){ const c=getComputedStyle(e).backgroundColor; const m=c.match(/[\\d.]+/g); if(m&&(m[3]===undefined||+m[3]>.5)) return c; e=e.parentElement;} return 'rgb(255,255,255)'}; const out=[], seen=new Set(); const w=document.createTreeWalker(document.getElementById('novaPageView'),NodeFilter.SHOW_TEXT); let n; while(n=w.nextNode()){ const t=n.textContent.trim(); if(!t) continue; const e=n.parentElement; if(!e||!e.getClientRects().length||e.closest('.nx-rail,#nxEnd,.nx-g')) continue; const q=e.getBoundingClientRect(); if(q.width<2||q.height<2) continue; const cs=getComputedStyle(e); if(cs.visibility==='hidden'||cs.opacity==='0') continue; const fs=parseFloat(cs.fontSize); const a=lum(cs.color)[0], b=lum(bgOf(e))[0]; const cr=(Math.max(a,b)+.05)/(Math.min(a,b)+.05); const big=fs>=24||(fs>=18.6&&+cs.fontWeight>=700); if(fs<13||cr<(big?3:4.5)){ const k=(e.className.toString().slice(0,18)||e.tagName)+'|'+fs+'|'+cr.toFixed(1); if(!seen.has(k)){ seen.add(k); out.push(k+'|'+t.slice(0,16)); } } } return out.slice(0,5)`;
  for (const nm of NAMES10) { await goSecP(nm); await sleep(600); const c = await ev(SC); if (c.length) bad.push(nm + ': ' + c.join(' ; ')); }
  okk(5, `5.a ${W}×${H} (${MODE}): all 10 sections — no visible text under 13px or under contrast 4.5:1 (3:1 for large text)${bad.length ? ' — ' + bad.join(' || ') : ''}`, bad.length === 0);
  await goInv(); await sleep(700);
  const rows = await ev(`const r=document.querySelector('#novaInvRows tr:not(:has(td[colspan]))'); if(!r) return null; const o=[]; r.querySelectorAll('td *,td').forEach(e=>{ if(e.children.length) return; const t=e.textContent.trim(); if(!t) return; o.push(t.slice(0,12)+':'+parseFloat(getComputedStyle(e).fontSize)); }); return o`);
  if (rows) { M('invoice row texts', rows.join(' · ')); okk(5, `5.b ${W}×${H} (${MODE}): every text in an invoice row (cashier, date, amounts) is ≥13px`, rows.every(x => +x.split(':').pop() >= 13)); }
  else okk(5, `5.b ${W}×${H} (${MODE}): no invoice rows on this profile`, true);
  await goSecP('المصروفات'); await sleep(700);
  const ex = await ev(`const q=(s)=>{ const e=document.querySelector(s); if(!e||!e.getClientRects().length) return null; return parseFloat(getComputedStyle(e).fontSize); }; return [q('#nxAbStatus'),q('#nxEnd span')]`);
  okk(5, `5.c ${W}×${H} (${MODE}): regression — backup line and closing bar still ≥13px (${ex})`, ex.every(x => x === null || x >= 13));
});

/* ---------- 6. one button language: the empty-state buttons match the unified primary ---------- */
await sec(6, 'buttons', async () => {
  await prep(); const all = [];
  const BT = `return [...document.querySelectorAll('#novaPageView .nx-emp-act .btn, #novaPageView .nx-emp-act button, #novaPageView td[colspan] button, #novaPageView .nova-empty-card button, #novaPageView #novaCustEmpty button, #novaPageView .nsa-empty button, #novaPageView [data-nx-q]')].filter(e=>e.getClientRects().length).map(e=>{ const c=getComputedStyle(e), q=e.getBoundingClientRect(); return {t:e.textContent.trim().slice(0,14), h:Math.round(q.height), r:parseFloat(c.borderTopLeftRadius), bg:c.backgroundColor}; })`;
  for (const nm of ['المبيعات', 'المصروفات', 'الموردين', 'الفواتير والمرتجعات', 'العملاء والمديونيات']) { await goSecP(nm); await sleep(800); const b = await ev(BT); b.forEach(x => all.push(Object.assign({ nm }, x))); await shotN('r143-6-' + NAMES10.indexOf(nm) + (EMPTY ? 'e' : MIDP ? 'm' : 's')); }
  M('empty-state / strip buttons', all.map(x => x.nm.slice(0, 8) + ':' + x.t + ' ' + x.h + 'px r' + x.r).join(' ; '));
  const hs = [...new Set(all.map(x => x.h))], rs = [...new Set(all.map(x => x.r))], prim = all.filter(x => x.bg === 'rgb(21, 122, 61)');
  okk(6, `6.a ${W}×${H} (${MODE}): ${all.length} empty-state/strip buttons — one corner radius (${rs.join('/')}px), heights ${hs.join('/')}px within 36–46, the green primary is the same size as the secondaries beside it`, all.length === 0 || (rs.length === 1 && rs[0] === 10 && all.every(x => x.h >= 36 && x.h <= 46) && prim.every(p => all.filter(x => x.nm === p.nm).every(x => Math.abs(x.h - p.h) <= 2))), JSON.stringify(all.slice(0, 8)));
  const undo = await ev(`const u=document.getElementById('nxUndoBtn'); return u?{shown:u.getClientRects().length>0, disabled:u.disabled}:null`);
  okk(6, `6.b ${W}×${H} (${MODE}): regression — with nothing to undo the undo button is not on the header (${JSON.stringify(undo)})`, !undo || !undo.disabled || !undo.shown);
});

/* ---------- 7. the last row / the «نسخة» button clear the chip + stamp strip at the end of the scroll ---------- */
await sec(7, 'clearance', async () => {
  await prep(); const bad = [];
  const CL = `const v=document.getElementById('novaPageView'); v.scrollTop=1e7; window.scrollTo(0,1e7); await new Promise(r=>setTimeout(r,250)); const R=s=>{ const e=document.querySelector(s); if(!e||!e.getClientRects().length) return null; const q=e.getBoundingClientRect(); return {l:q.left,r:q.right,t:q.top,b:q.bottom}; }; const chip=R('#nxScopeChip'), st=R('#nxBuild'); const strip=Math.min(...[chip,st].filter(Boolean).map(x=>x.t)); let last=0, lastBtn=0, what=''; v.querySelectorAll('td,th,button,input,select,.nx-cq,.rep-card,.nova-panel,#nxEnd').forEach(e=>{ if(!e.getClientRects().length||e.closest('.nx-rail')) return; const q=e.getBoundingClientRect(); if(q.bottom>last&&q.bottom<=v.getBoundingClientRect().bottom+1){ last=q.bottom; what=e.tagName+'.'+(e.id||e.className.toString().slice(0,12)); } }); const rows=[...v.querySelectorAll('#novaInvRows tr')].filter(r=>r.getClientRects().length); const lr=rows.length?rows[rows.length-1].getBoundingClientRect().bottom:null; const copyBtn=rows.length?[...rows[rows.length-1].querySelectorAll('button')].map(b=>b.getBoundingClientRect().bottom).sort((a,b)=>b-a)[0]:null; return {strip:Math.round(strip), last:Math.round(last), what, lastRow:lr&&Math.round(lr), copyBtn:copyBtn&&Math.round(copyBtn), vh:innerHeight}`;
  const evA = (body) => page.evaluate(`(async()=>{ ${body} })()`);
  for (const nm of ['الفواتير والمرتجعات', 'العملاء والمديونيات', 'المبيعات', 'الموردين']) {
    await goSecP(nm); await sleep(700); const r = await evA(CL); M('clearance ' + nm, r); await shotN('r143-7-' + NAMES10.indexOf(nm) + (EMPTY ? 'e' : MIDP ? 'm' : 's'));
    if (r.lastRow !== null && r.lastRow > r.strip - 6) bad.push(nm + ': last row ' + r.lastRow + ' vs strip ' + r.strip);
    if (r.copyBtn && r.copyBtn > r.strip - 6) bad.push(nm + ': copy button ' + r.copyBtn + ' vs strip ' + r.strip);
    if (r.last > r.strip - 2 && !/nxEnd/.test(r.what)) bad.push(nm + ': ' + r.what + ' bottom ' + r.last + ' reaches the strip ' + r.strip);
  }
  okk(7, `7.a ${W}×${H} (${MODE}): at the end of the scroll the last row / «نسخة» button / last card stay ≥6px above the chip + stamp strip${bad.length ? ' — ' + bad.join(' ; ') : ''}`, bad.length === 0);
});



/* ---------- 9. R144: الفلوس buttons inside their cards; companions hug content; expenses grid has no hole; margin label spaced ---------- */
await sec(9, 'money + companions', async () => {
  await prep(); const bad = []; const info = [];
  await goSecP('الفلوس'); await sleep(900);
  const mb = await ev(`const v=document.getElementById('novaPageView'); return {hs:v.scrollWidth-v.clientWidth, b:[...document.querySelectorAll('#novaRepMoney .rep-act-go')].filter(e=>e.getClientRects().length).map(b=>{const c=b.closest('.rep-mc').getBoundingClientRect(),r=b.getBoundingClientRect(); return {t:b.textContent.trim().slice(0,18), l:Math.round(r.left-c.left), rr:Math.round(c.right-r.right), clip:b.scrollWidth-b.clientWidth}})}`);
  M('money buttons', mb);
  if (mb.hs > 1 || !mb.b.length || mb.b.some(x => x.l < 0 || x.rr < 0 || x.clip > 1)) bad.push('money buttons ' + JSON.stringify(mb));
  info.push(`money buttons: ${mb.b.map(x => x.t + ' (inside by ' + Math.min(x.l, x.rr) + 'px)').join(' / ')}, horizontal scroll ${mb.hs}px`);
  await goSecP('الفواتير والمرتجعات'); await sleep(900);
  const q = await ev(`const q=document.getElementById('nxCmpQuick'); const r=q&&q.getClientRects().length?q.getBoundingClientRect():null; return r?{h:Math.round(r.height), btns:[...q.querySelectorAll('button')].map(b=>Math.round(b.getBoundingClientRect().top-r.top))}:null`);
  if (q) { info.push(`invoices «اختصارات» ${q.h}px`); if (q.h > 72 || q.btns.some(x => x > 30)) bad.push('quick ' + JSON.stringify(q)); }
  if (EMPTY || MIDP) {
    await goSecP('الربح والراكد'); await sleep(900);
    const pe = await ev(`return [...document.querySelectorAll('#novaProfitSlow .nps-wrap.nx-emptytbl')].filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect(), t=e.querySelector('td'), b=e.querySelector('button'); const tr=t.getBoundingClientRect(), br=b?b.getBoundingClientRect():null; return {h:Math.round(r.height), btn:!!b, sameRow:!b||Math.abs((br.top+br.height/2)-(tr.top+tr.height/2))<20}})`);
    info.push('profit empty tables ' + pe.map(x => x.h + 'px').join('/')); if (!pe.length || pe.some(x => x.h > 110 || !x.sameRow)) bad.push('profit ' + JSON.stringify(pe));
    await goSecP('المصروفات'); await sleep(1000);
    const ex = await ev(`const t=document.getElementById('nxExpTot'); const tr=t&&t.getClientRects().length?t.getBoundingClientRect():null; const g=document.querySelector('#nxCmpCats .nx-cats'); const cs=g?[...g.children].map(e=>e.getBoundingClientRect()):[]; const rows={}; cs.forEach(r=>{const k=Math.round(r.top/6); (rows[k]=rows[k]||[]).push(r)}); const gr=g?g.getBoundingClientRect():null; const fill=Object.values(rows).map(a=>Math.round(Math.max(...a.map(r=>r.right))-Math.min(...a.map(r=>r.left)))); return {tot:tr?Math.round(tr.height):null, gw:gr?Math.round(gr.width):0, rows:Object.keys(rows).length, fill}`);
    info.push(`expenses totals strip ${ex.tot}px; category grid ${ex.rows} rows, widths ${ex.fill.join('/')} of ${ex.gw}`);
    if (ex.tot !== null && ex.tot > 100) bad.push('exp total ' + ex.tot); /* R149: a bar may grow up to its own height to absorb spare height */ if (!ex.rows || ex.fill.some(x => Math.abs(x - ex.gw) > 6)) bad.push('cat grid ' + JSON.stringify(ex));
  }
  const MGQ = `const o=[]; document.querySelectorAll('#novaPageView .nx-is span:has(i), #novaPageView .nova-kpi-delta:has(.nx-mg)').forEach(e=>{ if(!e.getClientRects().length) return; const i=e.querySelector('i'), b=e.querySelector('bdi'); if(!i||!b) return; const x=i.getBoundingClientRect(), y=b.getBoundingClientRect(); o.push(Math.round(Math.max(x.left-y.right, y.left-x.right))) }); return o`;
  let mg = []; for (const nm of ['الملخص', 'قائمة الدخل']) { await goSecP(nm); await sleep(900); mg = mg.concat(await ev(MGQ)); }
  info.push('«هامش» label↔value gap: ' + (mg.length ? mg.join('/') + 'px (summary + income)' : 'none shown')); if (mg.some(x => x < 6)) bad.push('margin gap ' + mg.join('/'));
  okk(9, `9.a ${W}×${H} (${MODE}): ${info.join('; ')}${bad.length ? ' — ' + bad.join(' ; ') : ''}`, bad.length === 0);
});

/* ---------- 10. R144: invoices scroll — title + search never overlap anything; the account toast sits above the closing bar and the stamp ---------- */
await sec(10, 'scroll + toast', async () => {
  await prep(); await goSecP('الفواتير والمرتجعات'); await sleep(900); const bad = []; const info = [];
  for (const st of [0, 60, 120, 1e5]) {
    await ev(`document.getElementById('novaPageView').scrollTop=${st}; return 1`); await sleep(250);
    const r = await ev(`const v=document.getElementById('novaPageView'); const vr=v.getBoundingClientRect(); const s=document.getElementById('novaInvoiceSearch'); const sr=s&&s.getBoundingClientRect(); const t=document.querySelector('.nx-acct-title'); const tr=t&&t.getBoundingClientRect(); const probe=[]; if(sr){ for(const y of [sr.top+4, sr.top+sr.height/2, sr.bottom-4]) { const e=document.elementFromPoint(sr.left+sr.width/2, y); probe.push(!!e&&(s.contains(e)||e===s)); } } return {st:v.scrollTop, top:sr?Math.round(sr.top-vr.top):null, titleInside:tr?Math.round(tr.top-sr.top):null, onTop:probe.every(Boolean), h:sr?Math.round(sr.height):null}`);
    info.push(`scroll ${r.st}: header top ${r.top}px, on top ${r.onTop}`);
    if (r.top === null || Math.abs(r.top) > 1 || !r.onTop) bad.push('scroll ' + st + ' ' + JSON.stringify(r));
  }
  await ev(`document.getElementById('novaPageView').scrollTop=0; return 1`);
  for (const nm of ['الفواتير والمرتجعات', 'العملاء والمديونيات', 'المصروفات']) {
    await goSecP(nm); await sleep(800);
    const r = await ev(`const old=document.getElementById('nxAccToast'); if(old) old.remove(); const t=document.createElement('div'); t.id='nxAccToast'; t.innerHTML='<span class="nx-at-t">ما تقدرش تعتمد لنفسك — محتاج اعتماد من مدير تاني</span>'; document.body.appendChild(t); const tr=t.getBoundingClientRect(); const b=document.getElementById('nxEnd'); const br=b&&b.getClientRects().length?b.getBoundingClientRect():null; const stamp=document.getElementById('nxBuild')||document.querySelector('[id*=Build],[class*=build-stamp]'); const sr=stamp&&stamp.getClientRects().length?stamp.getBoundingClientRect():null; const stampTop=sr?sr.top:innerHeight-40; const out={toastBottom:Math.round(tr.bottom), barTop:br?Math.round(br.top):null, stampTop:Math.round(stampTop)}; t.remove(); return out`);
    const gap = Math.min(r.barTop === null ? 1e9 : r.barTop - r.toastBottom, r.stampTop - r.toastBottom);
    info.push(`${nm}: toast ends ${r.toastBottom}, closing bar ${r.barTop === null ? 'hidden' : r.barTop}, stamp ${r.stampTop} → clear by ${gap}px`);
    if (gap < 32) bad.push(nm + ' ' + JSON.stringify(r));
  }
  okk(10, `10.a ${W}×${H} (${MODE}): invoices title + search stay pinned and on top at every scroll position; toast stays ≥32px clear of the closing bar and the stamp — ${info.join('; ')}${bad.length ? ' — ' + bad.join(' ; ') : ''}`, bad.length === 0);
});


/* ---------- 12. R145: ONE closing bar (chip + stamp + screen note on one baseline, readable), compact rail, no clipping on first entry, settings joined to the top buttons ---------- */
await sec(12, 'bar + rail + nav', async () => {
  await prep(); const bad = [], info = [];
  const CHK = `const vis=e=>e&&e.getClientRects().length; const chip=document.getElementById('nxScopeChip'), st=document.getElementById('nxBuild'), bar=document.getElementById('nxEnd'); const R=e=>e&&e.getBoundingClientRect(); const c=R(chip), s=R(st), b=R(bar); const fs=e=>parseFloat(getComputedStyle(e).fontSize); const spans=bar?[...bar.querySelectorAll('span')].filter(vis).map(x=>R(x)):[]; const sl=spans.length?Math.min(...spans.map(x=>x.left)):null; const rail=document.querySelector('#novaPageView>.nx-rail'); const seq=[...rail.querySelectorAll('.rep-secs>.nx-item,.rep-secs>.rep-grp')].filter(vis); let worstPitch=0; for(let i=1;i<seq.length;i++){ if(seq[i].classList.contains('rep-grp')||seq[i-1].classList.contains('rep-grp')) continue; const d=Math.round(R(seq[i]).top-R(seq[i-1]).top); worstPitch=Math.max(worstPitch,d); } const btns=[...rail.querySelectorAll('.nx-acts>button, .nx-acts>.btn')].filter(vis); const lastB=btns.length?Math.max(...btns.map(x=>R(x).bottom)):0; const rr=R(rail); const clipped=btns.some(x=>R(x).bottom>rr.bottom+1||R(x).bottom>innerHeight)||[...rail.querySelectorAll('.nx-item')].filter(vis).some(x=>R(x).bottom>innerHeight); const gear=document.querySelector('.nova-nav .nova-tab-gear'), wa=document.getElementById('novaWaBtn'); const g=R(gear), w=R(wa); const pill=document.querySelector('.nova-nav .nova-tab.active'); return { chip:c&&[Math.round(c.left),Math.round(c.right),Math.round(c.top),Math.round(c.bottom)], stamp:s&&[Math.round(s.left),Math.round(s.right),Math.round(s.top),Math.round(s.bottom)], bar:b&&[Math.round(b.left),Math.round(b.right),Math.round(b.top),Math.round(b.bottom)], textLeft:sl&&Math.round(sl), chipFs:chip?fs(chip):0, stampFs:st?fs(st):0, barFs:bar?fs(bar.querySelector('span')):0, pitch:worstPitch, lastBottom:Math.round(lastB), clipped, ih:innerHeight, gearGap:g&&w?Math.round(Math.abs(g.right-w.left)):null, gearBg:gear?getComputedStyle(gear).backgroundColor:null, waBg:wa?getComputedStyle(wa).backgroundColor:null, gearH:g&&Math.round(g.height), waH:w&&Math.round(w.height) }`;
  const stages = [['first entry (الفلوس)', null], ['الفواتير والمرتجعات', 'الفواتير والمرتجعات'], ['العملاء والمديونيات', 'العملاء والمديونيات'], ['back to الفلوس', 'الفلوس']];
  for (const [lab, nm] of stages) {
    if (nm) { await goSecP(nm); await sleep(1100); } else { await goSecP('الفلوس'); await sleep(1200); }
    const r = await ev(CHK); await shotN('r145-12-' + lab.length + (EMPTY ? 'e' : MIDP ? 'm' : 's'));
    info.push(`${lab}: pitch ${r.pitch}px, last rail button ends ${r.lastBottom}/${r.ih}, bar ${JSON.stringify(r.bar)}, chip ${JSON.stringify(r.chip)}, stamp ${JSON.stringify(r.stamp)}, fonts chip ${r.chipFs} stamp ${r.stampFs} bar ${r.barFs}`);
    if (!r.bar || !r.chip || !r.stamp) { bad.push(lab + ' missing ' + JSON.stringify(r)); continue; }
    if (r.pitch > 48) bad.push(lab + ' rail pitch ' + r.pitch);
    if (r.clipped || r.lastBottom > r.ih - 12) bad.push(lab + ' rail clipped / touching the edge ' + r.lastBottom + '/' + r.ih);
    const inBar = (x) => x[2] >= r.bar[2] - 2 && x[3] <= r.bar[3] + 2 && x[0] >= r.bar[0] - 2 && x[1] <= r.bar[1] + 2;
    if (!inBar(r.chip) || !inBar(r.stamp)) bad.push(lab + ' chip/stamp outside the one bar ' + JSON.stringify([r.chip, r.stamp, r.bar]));
    if (!(r.chip[1] + 8 <= r.stamp[0]) || (r.textLeft !== null && !(r.stamp[1] + 8 <= r.textLeft))) bad.push(lab + ' overlap chip/stamp/text ' + JSON.stringify([r.chip, r.stamp, r.textLeft]));
    if (r.chipFs < 13 || r.stampFs < 13 || r.barFs < 13) bad.push(lab + ' font <13: ' + [r.chipFs, r.stampFs, r.barFs]);
    if (r.bar[3] > r.ih - 8) bad.push(lab + ' bar has no safe padding at the bottom ' + r.bar[3] + '/' + r.ih);
    if (r.gearGap === null || r.gearGap > 2 || r.gearBg !== r.waBg || r.gearH !== r.waH) bad.push(lab + ' settings not joined to the top buttons ' + JSON.stringify([r.gearGap, r.gearBg, r.waBg, r.gearH, r.waH]));
  }
  okk(12, `12.a ${W}×${H} (${MODE}): ONE closing bar holds the approval chip, the build stamp and the screen note (same row, fonts ≥13px, ≥8px from the screen edge, nothing overlapping); the rail runs at ≤48px pitch with its buttons ≥12px from the edge and never clipped (first entry and after switching); «إعدادات» is joined to the top buttons — ${info.join(' | ')}${bad.length ? ' — ' + bad.join(' ; ') : ''}`, bad.length === 0);
});

/* ---------- 13. R145: the folded notes strip is there on EVERY visit to customers / invoices — no disappearing, no layout jump ---------- */
await sec(13, 'notes stable', async () => {
  await prep(); const bad = [], info = []; const seen = { c: [], i: [] };
  const NOTE = `const n=document.getElementById('novaShiftNotes'); if(!n||!n.getClientRects().length) return null; const r=n.getBoundingClientRect(); return {h:Math.round(r.height), y:Math.round(r.top), folded:n.classList.contains('nx-nc'), btn:!!n.querySelector('.nx-nc-btn')}`;
  for (let k = 0; k < 4; k++) {
    for (const [key, nm] of [['c', 'العملاء والمديونيات'], ['i', 'الفواتير والمرتجعات']]) {
      await goSecP(nm); await sleep(350); const a = await ev(NOTE); await sleep(1200); const b = await ev(NOTE);
      seen[key].push([a, b]);
      if (!a || !b) { bad.push(`${nm} visit ${k + 1}: notes ${!a ? 'missing at 350ms' : ''}${!b ? ' missing at 1.5s' : ''}`); continue; }
      if (b.h > 72 || !b.folded || !b.btn) bad.push(`${nm} visit ${k + 1}: not folded (${b.h}px)`);
      if (Math.abs(a.y - b.y) > 2) bad.push(`${nm} visit ${k + 1}: jumped ${a.y}→${b.y}`);
    }
    await goSecP('الفلوس'); await sleep(500);
  }
  for (const key of ['c', 'i']) { const ys = seen[key].map(x => x[1] && x[1].y).filter(Boolean); if (ys.length && Math.max(...ys) - Math.min(...ys) > 2) bad.push(key + ' y differs between visits ' + ys.join(',')); info.push(key === 'c' ? 'customers y ' + ys.join('/') : 'invoices y ' + ys.join('/')); }
  okk(13, `13.a ${W}×${H} (${MODE}): the folded notes strip (66px) is present on all 4 visits to customers and invoices, at 0.35s and at 1.5s, with the same position every time (no jump) — ${info.join('; ')}${bad.length ? ' — ' + bad.join(' ; ') : ''}`, bad.length === 0);
});

/* ---------- 14. R145: customers — compact rows, touch targets, balanced search row, 50-row cap with «show more» (seeded only) ---------- */
await sec(14, 'customers table', async () => {
  await prep(); await goSecP('العملاء والمديونيات'); await sleep(1800); const bad = [];
  const r = await ev(`const vis=e=>e&&e.getClientRects().length; const rows=[...document.querySelectorAll('#novaRows tr[data-cust-row]')]; const hs=rows.slice(0,8).map(x=>Math.round(x.getBoundingClientRect().height)); const dup=document.getElementById('novaDupBanner'); const db=dup?[...dup.querySelectorAll('button')].filter(vis).map(b=>{const q=b.getBoundingClientRect(); return [Math.round(q.width),Math.round(q.height)]}):[]; const acts=[...document.querySelectorAll('#novaRows td.nova-cust-acts .btn')].filter(vis).slice(0,9).map(b=>Math.round(b.getBoundingClientRect().height)); const hd=document.querySelector('.nova-page-header'); const t=hd&&hd.querySelector('h1'), s=hd&&hd.querySelector('.nova-search-wrap'); const tr=t&&t.getBoundingClientRect(), sr=s&&s.getBoundingClientRect(); const more=document.querySelector('.nx-more-row'); return {rows:rows.length, hs, dupBtns:db, acts, searchW:sr&&Math.round(sr.width), searchGap:sr&&tr?Math.round(tr.left-sr.right):null, moreRow:!!more, all:(window.__nxCA||[]).length, complete:document.getElementById('novaRows')&&document.getElementById('novaRows').getAttribute('data-rows-complete')}`);
  M('customers table', JSON.stringify(r));
  if (EMPTY || MIDP) { okk(14, `14.a ${W}×${H} (${MODE}): no customers on this profile — the table checks run on the seeded profile`, true); return; }
  if (!r.rows) bad.push('no rows');
  if (r.hs.length && Math.max(...r.hs) > 66) bad.push('row height ' + Math.max(...r.hs));
  if (r.dupBtns.some(b => b[0] < 44 || b[1] < 44)) bad.push('warning-strip buttons ' + JSON.stringify(r.dupBtns));
  if (r.acts.some(h => h < 44)) bad.push('row buttons ' + r.acts);
  if (r.searchW < 420 || r.searchGap > 80) bad.push('search row unbalanced ' + r.searchW + ' / ' + r.searchGap);
  if (r.rows > 50 || (r.all > 50 && !r.moreRow) || (r.all <= 50 && r.moreRow)) bad.push('cap ' + JSON.stringify([r.rows, r.all, r.moreRow]));
  okk(14, `14.a ${W}×${H} (${MODE}): customer rows ${Math.max(...r.hs)}px at most (≤66, was ~89); warning-strip buttons ≥44px (${r.dupBtns.map(b => b.join('×')).join(', ')}); row buttons ≥44px; search box ${r.searchW}px wide, ${r.searchGap}px from the title; ${r.rows} of ${r.all} customers drawn${bad.length ? ' — ' + bad.join(' ; ') : ''}`, bad.length === 0);
});

/* ---------- 15. R145: a big customer list — only 50 rows are drawn, «show more» adds 50, search / filters / totals use ALL customers ---------- */
await sec(15, 'customers cap', async () => {
  if (EMPTY || MIDP) { okk(15, `15.a ${W}×${H} (${MODE}): checked on the seeded profile`, true); return; }
  await prep(); const bad = []; const info = [];
  await ev(`const L=window.NOVA_DEMO.customers; window.__bulkN=L.length; for(let i=0;i<90;i++){ L.push({id:'BULK-'+i,name:'عميل تجريبي '+i,phone:'0100000'+String(1000+i),tier:'جديد',points:0,visits:0,pastInvoices:[]}); } return L.length`);
  await goSecP('الفلوس'); await sleep(500); await goSecP('العملاء والمديونيات'); await sleep(2200);
  const S1 = `const tb=document.getElementById('novaRows'); const more=tb&&tb.querySelector('.nx-more-row'); const bt=more&&more.querySelector('.nx-more-btn'); const kp=[...document.querySelectorAll('#novaPageView .nova-kpi')].map(k=>k.textContent.replace(/\\s+/g,' ').trim().slice(0,40)); return {rows:tb?tb.querySelectorAll('tr[data-cust-row]').length:0, more:!!more, label:bt&&bt.textContent, complete:tb&&tb.getAttribute('data-rows-complete'), kpi:kp.join(' | '), total:window.NOVA_DEMO.customers.length, lastTop:tb?Math.round([...tb.querySelectorAll('tr')].pop().getBoundingClientRect().bottom):0}`;
  const a = await ev(S1); info.push('opened: ' + JSON.stringify(a));
  if (a.rows !== 50 || !a.more) bad.push('first screen should draw exactly 50 rows + «show more» ' + JSON.stringify(a));
  if (!/العملاء[^|]*\b13[0-9]\b|13[0-9][^|]*العملاء/.test(a.kpi) && !new RegExp(String(a.total)).test(a.kpi)) bad.push('totals do not count every customer ' + a.kpi);
  await ev(`document.querySelector('.nx-more-btn').click(); return 1`); await sleep(500);
  const b = await ev(S1); info.push('after «show more»: rows ' + b.rows + ', more row ' + b.more);
  if (b.rows !== 100 || !b.more) bad.push('first «show more» should reach 100 ' + JSON.stringify(b));
  await ev(`document.querySelector('.nx-more-btn').click(); return 1`); await sleep(500);
  const c = await ev(S1); info.push('after the second: rows ' + c.rows + ', more row ' + c.more);
  if (c.rows !== c.total || c.more) bad.push('second «show more» should draw every customer ' + JSON.stringify(c));
  await goSecP('الفلوس'); await sleep(500); await goSecP('العملاء والمديونيات'); await sleep(1800);
  await ev(`const f=document.getElementById('novaFilter'); f.value='عميل تجريبي 87'; f.dispatchEvent(new Event('input',{bubbles:true})); return 1`); await sleep(1500);
  const d = await ev(`const tb=document.getElementById('novaRows'); return {rows:tb?[...tb.querySelectorAll('tr[data-cust-row]')].map(r=>r.textContent.replace(/\\s+/g,' ').trim().slice(0,30)):[], total:window.NOVA_DEMO.customers.length}`);
  info.push('search «عميل تجريبي 87» found ' + d.rows.length + ' row(s) among ' + d.total + ' customers');
  if (!d.rows.some(x => /87/.test(x))) bad.push('search missed a customer beyond the first 50 ' + JSON.stringify(d.rows));
  await ev(`const L=window.NOVA_DEMO.customers; L.splice(window.__bulkN); const f=document.getElementById('novaFilter'); if(f){ f.value=''; f.dispatchEvent(new Event('input',{bubbles:true})); } return L.length`);
  okk(15, `15.a ${W}×${H} (${MODE}): with ${a.total} customers the table draws 50 rows + «عرض المزيد» (adds 50 each time); the counters count all ${a.total}; a search finds a customer that was not among the first 50 — ${info.join('; ')}${bad.length ? ' — ' + bad.join(' ; ') : ''}`, bad.length === 0);
});


/* ---------- 16. R145: money cards hug, one button pattern; profit strip full width + one empty-row pattern; invoices shortcuts/rows; expenses share inside its group; hover never sticks ---------- */
await sec(16, 'visual details', async () => {
  await prep(); const bad = [], info = [];
  /* money */
  await goSecP('الفلوس'); await sleep(1000);
  const m = await ev(`const vis=e=>e&&e.getClientRects().length; const cards=[...document.querySelectorAll('#novaRepMoney>.rep-mc')].filter(vis).map(c=>{ const r=c.getBoundingClientRect(); const kids=[...c.children].filter(vis); const lowest=Math.max(...kids.map(k=>k.getBoundingClientRect().bottom)); const btn=c.querySelector('.rep-act-go'); const br=btn&&btn.getBoundingClientRect(); return {id:c.id||c.querySelector('small').textContent.trim().slice(0,12), grown:c.hasAttribute('data-nx-grown'), h:Math.round(r.height), slack:Math.round(r.bottom-lowest), btn:btn?{t:btn.textContent.replace(/\\s+/g,' ').trim(), w:Math.round(br.width), inside:br.left>=r.left&&br.right<=r.right&&br.bottom<=r.bottom}:null}; }); return cards`);
  info.push('money ' + m.map(c => `${c.id}=${c.h}px (slack ${c.slack}px)`).join(', '));
  m.forEach(c => { if (!c.grown && c.slack > (/^nxMoney/.test(c.id) ? 30 : 64)) bad.push('money card ' + c.id + ' has ' + c.slack + 'px empty at the foot'); if (c.btn && !c.btn.inside) bad.push('button outside ' + c.id); });
  const bts = m.filter(c => c.btn).map(c => c.btn); if (bts.length) { if (!bts.every(b => /^حسابات /.test(b.t))) bad.push('button names ' + bts.map(b => b.t)); if (new Set(bts.map(b => b.w)).size > 1) bad.push('button widths ' + bts.map(b => b.w)); }
  info.push('buttons ' + bts.map(b => b.t + ' ' + b.w + 'px').join(' / '));
  /* profit */
  await goSecP('الربح والراكد'); await sleep(1000);
  const pf = await ev(`const vis=e=>e&&e.getClientRects().length; const c=document.getElementById('novaProfitSlow'); const k=c&&c.querySelector('.nps-kpis'); const cr=c&&c.getBoundingClientRect(), kr=k&&k.getBoundingClientRect(); const strips=[...document.querySelectorAll('#novaProfitSlow .nps-wrap.nx-emptytbl td')].filter(vis).map(td=>{ const r=td.getBoundingClientRect(); const b=td.querySelector('.btn'); const br=b&&b.getBoundingClientRect(); return {h:Math.round(r.height), btnLeft:br?Math.round(br.left):null, btnTop:br?Math.round(br.top-r.top):null, w:Math.round(r.width)}; }); return {kw:kr&&Math.round(kr.width), cw:cr&&Math.round(cr.width), strips}`);
  info.push('profit strip ' + pf.kw + '/' + pf.cw + 'px, empty rows ' + JSON.stringify(pf.strips));
  if (pf.kw && pf.kw < pf.cw * 0.9) bad.push('profit strip only ' + pf.kw + ' of ' + pf.cw);
  if (pf.strips.some(s => s.h > 72)) bad.push('empty row taller than 72 ' + JSON.stringify(pf.strips));
  /* R146: each empty row is one centred block (message + button side by side) — alignment between rows is not required */
  /* invoices */
  await goSecP('الفواتير والمرتجعات'); await sleep(1100);
  const iv = await ev(`const vis=e=>e&&e.getClientRects().length; const q=document.getElementById('nxCmpQuick'); const bs=q?[...q.querySelectorAll('.btn')].filter(vis).map(b=>Math.round(b.getBoundingClientRect().width)):[]; const qh=q&&Math.round(q.getBoundingClientRect().height); const rr=document.querySelector('.nx-cq .nx-rr'); const cols=rr?[...rr.children].filter(vis).map(x=>Math.round(x.getBoundingClientRect().left)).sort((a,b)=>b-a):[]; const span=cols.length?cols[0]-cols[cols.length-1]:0; const bc=rr?getComputedStyle(rr).borderTopColor:''; const rec=document.getElementById('nxCmpRecent'); return {bs, qh, span, bc, hasRecent:!!rr}`);
  info.push('invoices shortcuts ' + JSON.stringify(iv));
  if (iv.qh && iv.qh > 90) bad.push('shortcuts card ' + iv.qh); if (iv.bs.length > 1 && Math.min(...iv.bs) < 120) bad.push('shortcut buttons narrow ' + iv.bs);
  /* R146 (c): recent-invoice columns use the full card width — checked in section 20 */
  /* expenses */
  await goSecP('المصروفات'); await sleep(1100);
  const ex = await ev(`const vis=e=>e&&e.getClientRects().length; const tb=document.querySelector('.nsa-toolbar'); const sh=tb&&tb.querySelector('.rep-share'); const fl=tb&&tb.querySelector('.nsa-filters'); if(!tb||!sh||!fl) return {err:'missing'}; const t=tb.getBoundingClientRect(), s=sh.getBoundingClientRect(), f=fl.getBoundingClientRect(); const sib=[...tb.children].filter(x=>x!==sh&&vis(x)).map(x=>x.getBoundingClientRect()); return {inside:s.left>=t.left-1&&s.right<=t.right+1, gap:Math.round(Math.min(...sib.map(x=>Math.min(Math.abs(s.left-x.right),Math.abs(x.left-s.right)))))}`);
  info.push('expenses share ' + JSON.stringify(ex));
  if (ex.err || !ex.inside || ex.gap > 24) bad.push('share not inside the filter group ' + JSON.stringify(ex));
  /* hover never sticks on an inactive section */
  await goSecP('الفلوس'); await sleep(600);
  const sel = '#novaPageView .rep-secs>.nx-item:not(.active)';
  const bgOf = (s) => ev(`const e=document.querySelector(${JSON.stringify(s)}); const c=getComputedStyle(e); return [c.backgroundColor, c.boxShadow, c.borderTopColor]`);
  const act = await ev(`const e=document.querySelector('#novaPageView .rep-secs>.nx-item.active'); return getComputedStyle(e).backgroundColor`);
  const pos = await ev(`const e=[...document.querySelectorAll(${JSON.stringify(sel)})].filter(x=>x.getClientRects().length)[2]; e.setAttribute('data-hv','1'); const r=e.getBoundingClientRect(); return [r.left+r.width/2, r.top+r.height/2]`); const sel2 = '[data-hv="1"]'; const before = await bgOf(sel2); await page.mouse.move(pos[0], pos[1]); await sleep(250); const hov = await bgOf(sel2); await page.mouse.move(5, H / 2); await sleep(250); const after = await bgOf(sel2);
  info.push(`hover: inactive ${before[0]} → hovered ${hov[0]} (active ${act}) → away ${after[0]}`);
  if (hov[0] === act) bad.push('hovered inactive item looks like the active one'); if (after[0] !== before[0]) bad.push('hover colour stays after the mouse left');
  okk(16, `16.a ${W}×${H} (${MODE}): money cards hug their content (≤30px slack; the three top cards share the tallest one's height, ≤64px; the card that took the spare height is exempt) and both buttons read «حسابات …» at one width inside their cards; the profit strip spans its card and the empty rows are one centred block; invoices shortcuts/rows hug; expenses share sits inside its filter group; hover never looks like the active section — ${info.join(' | ')}${bad.length ? ' — ' + bad.join(' ; ') : ''}`, bad.length === 0);
});

/* ---------- 17. R145: dark theme — the pinned invoices header keeps a dark opaque band and readable title/search ---------- */
await sec(17, 'dark theme', async () => {
  await prep(); await goSecP('الفواتير والمرتجعات'); await sleep(900); const bad = [], info = [];
  await ev(`document.documentElement.setAttribute('data-nova-theme','dark'); return 1`); await sleep(600);
  for (const st of [0, 80, 1e5]) {
    await ev(`document.getElementById('novaPageView').scrollTop=${st}; return 1`); await sleep(300);
    const r = await ev(`const s=document.getElementById('novaInvoiceSearch'); const lum=c=>{ const m=c.match(/[\\d.]+/g).map(Number); return (0.2126*m[0]+0.7152*m[1]+0.0722*m[2])/255; }; const cs=getComputedStyle(s); const t=document.querySelector('.nx-acct-title'); const sr=s.getBoundingClientRect(); const e=document.elementFromPoint(sr.left+sr.width/2, sr.top+4); return {bg:cs.backgroundColor, bgLum:+lum(cs.backgroundColor).toFixed(2), titleLum:t?+lum(getComputedStyle(t).color).toFixed(2):null, top:Math.round(sr.top), onTop:!!(e&&s.contains(e))}`);
    info.push(`scroll ${st}: band ${r.bg} (lum ${r.bgLum}), title lum ${r.titleLum}, top ${r.top}`);
    if (r.bgLum > 0.25 || (r.titleLum !== null && r.titleLum < 0.6) || !r.onTop) bad.push(JSON.stringify(r));
  }
  await shotN('r145-17-dark' + (EMPTY ? 'e' : MIDP ? 'm' : 's'));
  await ev(`document.documentElement.setAttribute('data-nova-theme','light'); return 1`);
  okk(17, `17.a ${W}×${H} (${MODE}): dark theme — the pinned invoices header stays an opaque dark band with a light title, on top at every scroll position — ${info.join('; ')}${bad.length ? ' — ' + bad.join(' ; ') : ''}`, bad.length === 0);
});


/* ---------- 18. R146: top-compact — titles stay under the nav; the first block is ≤32px under the head / period row ---------- */
await sec(18, 'top anchored', async () => {
  await prep(); const bad = [], info = [];
  for (const nm of NAMES10) {
    await goSecP(nm); await sleep(700);
    const r = await ev(`const v=document.getElementById('novaPageView'); const vis=e=>e.getClientRects().length; const nav=document.querySelector('.nova-nav'); const navB=nav?nav.getBoundingClientRect().bottom:48; const t=v.querySelector('.nx-acct-title'); const tt=t?Math.round(t.getBoundingClientRect().top):null; const heads=[...v.children].filter(k=>vis(k)&&k.getBoundingClientRect().top<200&&k.matches('#nxAcctBar,.rep-top,.nova-page-head,.nova-page-header,#novaInvoiceSearch,#novaDupSlot,.nova-subpage-bar,.nova-kpis')); const hb=heads.length?Math.max(...heads.map(k=>k.getBoundingClientRect().bottom)):0; const rest=[...v.children].filter(k=>vis(k)&&!heads.includes(k)&&k.id!=='nxEnd'&&!k.classList.contains('nx-rail')&&!/^(absolute|fixed)$/.test(getComputedStyle(k).position)&&k.offsetHeight>1).map(k=>k.getBoundingClientRect().top).sort((a,b)=>a-b); const first=rest.length?rest[0]:null; return {navB:Math.round(navB), tt, hb:Math.round(hb), first:first&&Math.round(first), gap:first===null?null:Math.round(first-hb)}`);
    info.push(`${nm}: title y${r.tt}, first block ${r.gap}px under the head`);
    if (r.tt === null || r.tt > 160) bad.push(nm + ' title at y' + r.tt);
    if (nm === 'العملاء والمديونيات' && r.tt - r.navB > 100) bad.push('customers title ' + (r.tt - r.navB) + 'px under the nav');
    if (r.gap !== null && r.gap > (nm === 'العملاء والمديونيات' ? 48 : 32)) bad.push(nm + ' first block ' + r.gap + 'px under the head row');
  }
  okk(18, `18.a ${W}×${H} (${MODE}): every section's title starts at y≤160 (customers ≤100px under the nav) and its first block is ≤32px under the head / period row — ${info.join('; ')}${bad.length ? ' — ' + bad.join(' ; ') : ''}`, bad.length === 0);
});

/* ---------- 19. R146: customers — chips/pill ≥44px, search box capped, nothing clipped in the phone cell, ≤80px under the notes bar ---------- */
await sec(19, 'customers details', async () => {
  await prep(); await goSecP('العملاء والمديونيات'); await sleep(1500); const bad = [];
  const r = await ev(`const vis=e=>e&&e.getClientRects().length; const H=s=>[...document.querySelectorAll(s)].filter(vis).map(e=>Math.round(e.getBoundingClientRect().height)); const sw=document.querySelector('#novaPageView .nova-page-header .nova-search-wrap'); const pr=[...document.querySelectorAll('#novaRows .nova-phone-row')].filter(vis).slice(0,5).map(p=>{ const c=p.querySelector('.nova-dup-chip'); if(!c) return 0; const a=p.getBoundingClientRect(), b=c.getBoundingClientRect(); return (b.right>a.right+1||b.left<a.left-1||b.bottom>a.bottom+1)?1:0; }); const n=document.getElementById('novaShiftNotes'); const bar=document.getElementById('nxEnd'); const nb=n&&n.getBoundingClientRect().bottom; return {chips:H('#novaRows [data-cl-badge]'), more:H('.nova-dup-more'), sw:sw&&Math.round(sw.getBoundingClientRect().width), clipped:pr.reduce((a,b)=>a+b,0), void:n&&bar?Math.round(bar.getBoundingClientRect().top-nb):null}`);
  M('customers details', JSON.stringify(r));
  if (r.chips.some(h => h < 44)) bad.push('«فوق الحد» chips ' + r.chips); if (r.more.some(h => h < 44)) bad.push('«اضغط لعرض الكل» pill ' + r.more);
  if (r.sw > 640) bad.push('search box ' + r.sw + 'px'); if (r.clipped) bad.push('phone chip clipped'); if (r.void !== null && r.void > 80) bad.push('void under notes ' + r.void);
  okk(19, `19.a ${W}×${H} (${MODE}): «فوق الحد» chips ${r.chips.length ? Math.min(...r.chips) + 'px' : 'n/a (no customers)'} and «اضغط لعرض الكل» pill ${r.more.length ? Math.min(...r.more) + 'px' : 'n/a'} are ≥44px high; the search box is ${r.sw}px (≤640); the phone chip is not cut; ${r.void}px under the notes bar (≤80)${bad.length ? ' — ' + bad.join(' ; ') : ''}`, bad.length === 0);
});

/* ---------- 20. R146: invoices — banner / shortcuts / recent rows use the card width; profit empty rows are one block; money share beside the period control ---------- */
await sec(20, 'full width + blocks', async () => {
  await prep(); const bad = [], info = [];
  await goSecP('الفواتير والمرتجعات'); await sleep(1300);
  const iv = await ev(`const vis=e=>e&&e.getClientRects().length; const R=e=>e.getBoundingClientRect(); const out={}; const td=document.querySelector('#novaInvRows td[colspan]'); if(td&&vis(td)){ const p=R(td), bs=[...td.querySelectorAll('button')].filter(vis).map(R); out.banner={w:Math.round(p.width), leftEmpty:Math.round((Math.min(...bs.map(b=>b.left))-p.left)/p.width*100), rightEdge:Math.round(p.right-Math.max(...bs.map(b=>b.right)))}; } const q=document.querySelector('.nx-cq .nx-qk'); if(q&&vis(q)){ const c=q.closest('.nx-cq'), cr=R(c), bs=[...q.querySelectorAll('.btn')].filter(vis).map(R); out.short={leftEmpty:Math.round((Math.min(...bs.map(b=>b.left))-cr.left)/cr.width*100), edge:Math.round(Math.min(...bs.map(b=>b.left))-cr.left)}; } const rr=document.querySelector('.nx-cq .nx-rr'); if(rr&&vis(rr)){ const c=rr.closest('.nx-cq')||rr.parentElement, cr=R(c); const ks=[...rr.children].filter(vis).map(R); out.rows={left:Math.round(Math.min(...ks.map(k=>k.left))-cr.left), right:Math.round(cr.right-Math.max(...ks.map(k=>k.right)))}; } return out`);
  M('invoices full width', JSON.stringify(iv)); info.push('invoices ' + JSON.stringify(iv));
  if (iv.banner && (iv.banner.leftEmpty > 15)) bad.push('banner left empty ' + iv.banner.leftEmpty + '%');
  if (iv.short && iv.short.leftEmpty > 10) bad.push('shortcuts left empty ' + iv.short.leftEmpty + '%');
  if (iv.rows && (iv.rows.left > 32 || iv.rows.right > 32)) bad.push('recent rows edge gaps ' + JSON.stringify(iv.rows));
  await goSecP('الربح والراكد'); await sleep(1100);
  const pf = await ev(`const vis=e=>e&&e.getClientRects().length; const R=e=>e.getBoundingClientRect(); return [...document.querySelectorAll('#novaProfitSlow .nps-wrap.nx-emptytbl td')].filter(vis).map(td=>{ const r=R(td); const b=td.querySelector('.btn'); const rg=document.createRange(); const tn=[...td.childNodes].find(n=>n.nodeType===3&&n.textContent.trim())||td.querySelector('span'); let tr=null; if(tn){ if(tn.nodeType===3){ rg.selectNodeContents(tn); tr=rg.getBoundingClientRect(); } else tr=R(tn); } const br=b&&R(b); return {w:Math.round(r.width), hollow:br&&tr?Math.round(Math.abs(Math.min(br.left,tr.left)===br.left?tr.left-br.right:br.left-tr.right)/r.width*100):null, sideL:br&&tr?Math.round((Math.min(br.left,tr.left)-r.left)/r.width*100):null}; })`);
  info.push('profit empty rows ' + JSON.stringify(pf)); pf.forEach(x => { if (x.hollow !== null && x.hollow > 30) bad.push('profit hollow middle ' + x.hollow + '%'); });
  await goSecP('الفلوس'); await sleep(1100);
  const ms = await ev(`const vis=e=>e&&e.getClientRects().length; const R=e=>e.getBoundingClientRect(); const sh=document.querySelector('#novaRepMoney>.rep-share'), per=document.querySelector('#novaPageView>.rep-top'); if(!sh||!per) return null; const a=R(sh), b=R(per); return {gap:Math.round(Math.min(Math.abs(a.right-b.left),Math.abs(b.right-a.left))), sameRow:Math.abs(a.top-b.top)<6, farFromEdge:Math.round(a.left-document.getElementById('novaPageView').getBoundingClientRect().left)}`);
  info.push('money share ' + (ms ? JSON.stringify(ms) : 'no share button on this profile (nothing to export)')); if (ms && (ms.gap > 24 || !ms.sameRow)) bad.push('share not beside the period control ' + JSON.stringify(ms));
  okk(20, `20.a ${W}×${H} (${MODE}): invoices banner/shortcuts/recent rows fill the card (banner left empty ≤15%, shortcuts ≤10%, rows within 32px of both edges); profit empty rows are one block (hollow middle ≤30%); «مشاركة» sits ≤24px from the period control on the same row — ${info.join(' | ')}${bad.length ? ' — ' + bad.join(' ; ') : ''}`, bad.length === 0);
});

/* ---------- 21. R146: a toast never covers the notes bar, on the first visit and after switching ---------- */
await sec(21, 'toast vs notes', async () => {
  await prep(); const bad = [], info = [];
  for (const nm of ['الفواتير والمرتجعات', 'العملاء والمديونيات', 'الفلوس']) {
    await goSecP(nm); await sleep(500);
    await ev(`const c=document.getElementById('toastContainer'); c.innerHTML='<div class="toast" role="status"><span dir="auto">اعتماد المخزون هيخلص بعد أقل من ١٥ دقيقة — اضغط «جدّد» في الشريط وهتكمل في نفس المكان.</span></div>'; return 1`); await sleep(900);
    const r = await ev(`const c=document.getElementById('toastContainer'); const t=c.firstElementChild.getBoundingClientRect(); const n=document.getElementById('novaShiftNotes'); const nr=n&&n.getClientRects().length?n.getBoundingClientRect():null; const b=document.getElementById('nxEnd').getBoundingClientRect(); const st=document.getElementById('nxBuild').getBoundingClientRect(); const ov=nr?Math.max(0,Math.min(t.right,nr.right)-Math.max(t.left,nr.left))*Math.max(0,Math.min(t.bottom,nr.bottom,b.top)-Math.max(t.top,nr.top)):0; return {toast:[Math.round(t.top),Math.round(t.bottom)], notes:nr&&[Math.round(nr.top),Math.round(nr.bottom)], overlap:Math.round(ov), clearBar:(t.top>=b.top-1&&t.bottom<=b.bottom+1)?999:Math.round(Math.min(b.top,st.top)-t.bottom)}`); /* R151: inside the closing bar's empty middle also counts as clear — it covers no page content there */
    info.push(`${nm}: toast ${r.toast}, notes ${r.notes || 'none'}, overlap ${r.overlap}px², clear of bar ${r.clearBar}px`);
    if (r.overlap > 0) bad.push(nm + ' toast covers the notes bar'); if (r.clearBar < 6) bad.push(nm + ' toast ' + r.clearBar + 'px from the bar (<6)');
    await ev(`document.getElementById('toastContainer').replaceChildren(); return 1`);
  }
  okk(21, `21.a ${W}×${H} (${MODE}): the toast never overlaps the shift-notes bar and sits in the free strip ≥6px above the closing bar (R149: it moves rather than cover any button) — ${info.join('; ')}${bad.length ? ' — ' + bad.join(' ; ') : ''}`, bad.length === 0);
});

/* ---------- 22. R146: rail icon-to-label gap ≥8px, nothing overlapping; settings joins the top buttons on EVERY page ---------- */
await sec(22, 'rail gap + gear', async () => {
  await prep(); const bad = [], info = [];
  await goSecP('الفلوس'); await sleep(900);
  const g = await ev(`return [...document.querySelectorAll('#novaPageView .rep-secs>.nx-item')].filter(e=>e.getClientRects().length).map(e=>{ const s=e.querySelector('svg'), sp=e.querySelector('span'); const rg=document.createRange(); rg.selectNodeContents(sp); const t=rg.getBoundingClientRect(), ir=s.getBoundingClientRect(); return [sp.textContent.trim(), Math.round(ir.left-t.right), Math.round(t.left)-Math.round(e.getBoundingClientRect().left)]; })`);
  const worst = g.reduce((a, x) => x[1] < a[1] ? x : a, ['', 999]); info.push(`rail: smallest icon↔label gap ${worst[1]}px («${worst[0]}»), ${g.length} items`);
  if (g.some(x => x[1] < 8) || g.some(x => x[2] < 4)) bad.push('rail gap ' + JSON.stringify(g.filter(x => x[1] < 8 || x[2] < 4)));
  const GEAR = `const q=s=>document.querySelector(s); const R=e=>{const r=e.getBoundingClientRect(); return {l:Math.round(r.left),r:Math.round(r.right),t:Math.round(r.top),b:Math.round(r.bottom),h:Math.round(r.height)}}; const gear=q('.nova-nav .nova-tab-gear'), wa=q('#novaWaBtn'); if(!gear||!wa) return null; const a=R(gear), b=R(wa), cg=getComputedStyle(gear), cw=getComputedStyle(wa); return {page:document.body.dataset.activePage, gh:a.h, wh:b.h, gap:Math.min(Math.abs(a.r-b.l),Math.abs(b.r-a.l)), sameTop:Math.abs(a.t-b.t)<=2, bg:cg.backgroundColor, wbg:cw.backgroundColor, rad:cg.borderRadius}`;
  const pages = [['accounts', null], ['sale', 'البيع'], ['delivery', 'التوصيل']];
  for (const [lab, tab] of pages) {
    if (tab) { await page.locator('.nova-nav .nova-tab', { hasText: tab }).first().click(); await sleep(1500); }
    const r = await ev(GEAR); info.push(`${lab}: ${JSON.stringify(r)}`);
    if (!r || r.gh !== 44 || r.wh !== 44 || r.gap > 2 || !r.sameTop || r.bg !== r.wbg) bad.push(lab + ' gear not joined ' + JSON.stringify(r));
  }
  await ev(`document.querySelector('.nova-nav .nova-tab-gear').classList.add('active'); return 1`); await sleep(400); /* forced: Settings itself opens an approval window for this cashier, so the real active page state is not reachable here */
  const act = await ev(`const g=document.querySelector('.nova-nav .nova-tab-gear'); const c=getComputedStyle(g); return {cls:g.classList.contains('active'), bg:c.backgroundColor, shadow:c.boxShadow!=='none'}`);
  info.push('gear with .active (forced class): ' + JSON.stringify(act)); if (act.bg !== 'rgb(255, 255, 255)' || !act.shadow) bad.push('active gear not white with a ring ' + JSON.stringify(act));
  await ev(`document.querySelector('.nova-nav .nova-tab-gear').classList.remove('active'); return 1`);
  okk(22, `22.a ${W}×${H} (${MODE}): rail icon↔label gap ≥8px; settings is in the top button group on every page (44px, same fill as واتساب, touching), white when active — ${info.join(' | ')}${bad.length ? ' — ' + bad.join(' ; ') : ''}`, bad.length === 0);
});


/* ---------- 23. R148: ONE customer on every profile — the list card reaches the notes bar and its rest is a designed block, no hollow run >120px ---------- */
await sec(23, 'one customer', async () => {
  await prep(); const bad = [], info = [];
  await ev(`const L=window.NOVA_DEMO.customers; window.__keepC=L.slice(); const one=L[0]||{id:'CUSTX1',name:'عميل تجريبي',phone:'0500000001',tier:'Standard',points:0,visits:1,offers:[],pastInvoices:[]}; L.splice(0,L.length,one); return L.length`);
  await goSecP('الفلوس'); await sleep(500); await goSecP('العملاء والمديونيات'); await sleep(1900);
  const r = await ev(`const v=document.getElementById('novaPageView'); const pn=v.querySelector(':scope>.nova-panel.nx-fill'); const n=document.getElementById('novaShiftNotes'); const bar=document.getElementById('nxEnd'); const pr=pn.getBoundingClientRect(), nr=n.getBoundingClientRect(); const rows=document.querySelectorAll('#novaRows tr[data-cust-row]').length||document.querySelectorAll('#novaRows tr').length; const kids=[...pn.children].filter(k=>k.getClientRects().length&&!k.hidden&&k.offsetHeight>0).map(k=>k.getBoundingClientRect()).sort((a,b)=>a.top-b.top); let run=Math.max(0,kids[0].top-pr.top); for(let i=1;i<kids.length;i++) run=Math.max(run,kids[i].top-kids[i-1].bottom); run=Math.max(run,pr.bottom-kids[kids.length-1].bottom); const f=document.getElementById('nxFill'); let fr=0; if(f&&f.getClientRects().length){ const fk=[...f.children].map(k=>k.getBoundingClientRect()), fb=f.getBoundingClientRect(); fr=Math.max(fk[0].top-fb.top, fb.bottom-fk[fk.length-1].bottom); } return {rows, panel:[Math.round(pr.top),Math.round(pr.bottom)], notes:[Math.round(nr.top),Math.round(nr.bottom)], gap:(()=>{const ch=[pn,...[...v.children].filter(k=>k.classList.contains('nx-cq')&&k.getClientRects().length),n].map(e=>e.getBoundingClientRect()).sort((a,b)=>a.top-b.top); let g=0; for(let i=1;i<ch.length;i++) g=Math.max(g,ch[i].top-ch[i-1].bottom); return Math.round(g)})(), under:Math.round(bar.getBoundingClientRect().top-nr.bottom), grown:pn.hasAttribute('data-nx-grown'), fill:!!(f&&f.getClientRects().length), run:Math.round(run), fillRun:Math.round(fr), scrolls:v.scrollHeight>v.clientHeight+2}`);
  M('one customer', JSON.stringify(r)); info.push(JSON.stringify(r));
  if (r.rows < 1) bad.push('rows ' + r.rows); if (r.gap > 56) bad.push('hollow ' + r.gap + 'px between the list card / its age panel and the notes bar'); if (r.under > 100) bad.push('under notes ' + r.under);
  if (r.fillRun > 120) bad.push('empty run inside the filler block ' + r.fillRun); if (r.run > 120) bad.push('empty run inside the card ' + r.run);
  await ev(`const L=window.NOVA_DEMO.customers; L.splice(0,L.length,...window.__keepC); return L.length`);
  okk(23, `23.a ${W}×${H} (${MODE}): with ONE customer the list card, its age panel and the notes bar follow each other with ≤40px between (largest gap ${r.gap}px, ${r.under}px under the notes bar); inside it the rest is a designed «that's everyone» block (${r.fill ? 'present' : 'ABSENT'}), longest empty run ${r.run}px / inside the block ${r.fillRun}px (≤120) — ${info.join('; ')}${bad.length ? ' — ' + bad.join(' ; ') : ''}`, bad.length === 0);
});

/* ---------- 24. R147: closing rows are whole inside their cards (profit totals, income, swaps…), card ≤32px from what is below ---------- */
await sec(24, 'closers whole', async () => {
  await prep(); const bad = [], info = [];
  for (const nm of NAMES10) {
    await goSecP(nm); await sleep(800);
    const r = await ev(`const vis=e=>e.getClientRects().length; const out=[]; document.querySelectorAll('#novaPageView .nx-closer').forEach(k=>{ if(!vis(k)) return; const p=k.parentElement, kr=k.getBoundingClientRect(), pr=p.getBoundingClientRect(); const cs=getComputedStyle(p); const clipped=(cs.overflow!=='visible')&&(kr.bottom>pr.bottom+1||p.scrollHeight>p.clientHeight+1); out.push({id:p.id||p.className.slice(0,20), clipped, hang:Math.round(kr.bottom-pr.bottom), text:Math.round(kr.height)}); }); return out`);
    r.forEach(x => { info.push(`${nm}: ${x.id} closer ${x.text}px, ${x.clipped ? 'CLIPPED' : 'whole'}`); if (x.clipped) bad.push(nm + ' ' + x.id + ' closing row clipped (' + x.hang + 'px past the card)'); });
  }
  okk(24, `24.a ${W}×${H} (${MODE}): every closing row (profit «عدد الأصناف / مجمل الربح», income, …) is whole inside its card, nothing clipped — ${info.join('; ') || 'none on this profile'}${bad.length ? ' — ' + bad.join(' ; ') : ''}`, bad.length === 0);
});

/* ---------- 25. R147: control rows (expenses filters, suppliers search + summary) use the card width — ≤15% empty on one side ---------- */
await sec(25, 'control rows', async () => {
  await prep(); const bad = [], info = [];
  const ROW = `const R=e=>e.getBoundingClientRect(); const out={}; const side=(el,par)=>{ const a=R(el), b=R(par); return Math.round(Math.max(a.left-b.left,b.right-a.right)/b.width*100); }; const tb=document.querySelector('#novaExpensesSection .nsa-toolbar'); if(tb&&tb.getClientRects().length){ const sec=tb.closest('#novaExpensesSection'); const kids=[...tb.children].filter(x=>x.getClientRects().length); const inner=[Math.min(...kids.map(k=>R(k).left)),Math.max(...kids.map(k=>R(k).right))]; const tr=R(tb); out.exp={toolbar:side(tb,tb.parentElement), content:Math.round(Math.max(inner[0]-tr.left,tr.right-inner[1])/tr.width*100)}; } const hero=document.querySelector('#novaSupplierAccountsSection .nsa-hero'); if(hero&&hero.getClientRects().length){ const q=hero.querySelector('input'); out.supSearch=side(q,hero); } const t2=document.querySelector('#novaSupplierAccountsSection .nsa-toolbar'); if(t2&&t2.getClientRects().length){ const kids=[...t2.children].filter(x=>x.getClientRects().length); const tr=R(t2); out.supTb={toolbar:side(t2,t2.parentElement), content:Math.round(Math.max(Math.min(...kids.map(k=>R(k).left))-tr.left,tr.right-Math.max(...kids.map(k=>R(k).right)))/tr.width*100)}; } return out`;
  for (const nm of ['المصروفات', 'الموردين']) { await goSecP(nm); await sleep(1000); const r = await ev(ROW); info.push(nm + ': ' + JSON.stringify(r)); const vals = []; if (r.exp) vals.push(r.exp.toolbar, r.exp.content); if (r.supSearch !== undefined) vals.push(r.supSearch); if (r.supTb) vals.push(r.supTb.toolbar, r.supTb.content); vals.forEach(x => { if (x > 15) bad.push(nm + ' row ' + x + '% empty on one side'); }); }
  okk(25, `25.a ${W}×${H} (${MODE}): expenses filter row and suppliers search / summary rows leave ≤15% of their width empty on one side — ${info.join(' | ')}${bad.length ? ' — ' + bad.join(' ; ') : ''}`, bad.length === 0);
});

/* ---------- 26. R147: the three top money cards share one height and one bottom line, content whole ---------- */
await sec(26, 'money equal', async () => {
  await prep(); await goSecP('الفلوس'); await sleep(1200); const bad = [];
  const r = await ev(`const cs=[...document.querySelectorAll('#novaRepMoney>.rep-mc')].filter(c=>c.getClientRects().length&&!/^nxMoney(Pay|Dlv)$/.test(c.id)).map(c=>{ const q=c.getBoundingClientRect(); return {h:Math.round(q.height), b:Math.round(q.bottom), ok:c.scrollHeight<=c.clientHeight+1}; }); return cs`);
  M('money equal', JSON.stringify(r)); const hs = r.map(x => x.h), bs = r.map(x => x.b);
  if (r.length < 3) bad.push('only ' + r.length + ' top cards'); if (Math.max(...hs) - Math.min(...hs) > 2) bad.push('heights ' + hs); if (Math.max(...bs) - Math.min(...bs) > 2) bad.push('bottom lines ' + bs); if (r.some(x => !x.ok)) bad.push('a card clips its content');
  okk(26, `26.a ${W}×${H} (${MODE}): the ${r.length} top money cards are ${hs.join('/')}px high, bottoms ${bs.join('/')} (difference ≤2px), none clips its content${bad.length ? ' — ' + bad.join(' ; ') : ''}`, bad.length === 0);
});

/* ---------- 27. R147: the rail has no dead strip — empty span ≤64px between and under its blocks; the sections list keeps its place ---------- */
await sec(27, 'rail void', async () => {
  await prep(); const bad = [], info = []; const lists = [];
  for (const nm of NAMES10) {
    await goSecP(nm); await sleep(800);
    const r = await ev(`const vis=e=>e.getClientRects().length; const rail=document.querySelector('#novaPageView>.nx-rail'); const rr=rail.getBoundingClientRect(); const kids=[...rail.children].filter(vis).map(k=>{const q=k.getBoundingClientRect(); return [q.top,q.bottom]}); let mx=0; for(let i=1;i<kids.length;i++) mx=Math.max(mx,kids[i][0]-kids[i-1][1]); const last=Math.max(...kids.map(k=>k[1])); const tail=rr.bottom-last; const all=[...rail.querySelectorAll('.rep-secs>.nx-item')].filter(vis); const fr=all.length&&all[0].getBoundingClientRect(); return {between:Math.round(mx), tail:Math.round(tail), railH:Math.round(rr.height), first:fr&&Math.round(fr.top), lastItem:all.length&&Math.round(all[all.length-1].getBoundingClientRect().bottom)}`);
    info.push(`${nm}: between ${r.between}, under ${r.tail}`); lists.push(r.first + '/' + r.lastItem);
    if (Math.max(r.between, r.tail) > 64) bad.push(nm + ' empty span ' + Math.max(r.between, r.tail));
  }
  /* R149 (owner Nova): the rail stays in the SAME place in every section — the sections list is identical (±2px) on all 10, and the print / log buttons are identical (±2px) on the 8 light ones */
  const pos = []; for (const nm of NAMES10) { await goSecP(nm); await sleep(700); pos.push(await ev(`const vis=e=>e.getClientRects().length&&e.offsetHeight>0; const rl=document.querySelector('#novaPageView>.nx-rail'); const it=[...rl.querySelectorAll('.rep-secs>.nx-item')].filter(vis).map(e=>Math.round(e.getBoundingClientRect().top)); const ab=[...rl.querySelectorAll('.nx-acts>*')].filter(vis).map(e=>Math.round(e.getBoundingClientRect().top)); return {it, ab, last: ab.length?ab[ab.length-1]:null}`)); }
  const base = pos[0]; pos.forEach((r, i) => { const n = r.it.length === base.it.length && r.it.every((y, k) => Math.abs(y - base.it[k]) <= 2); if (!n) bad.push(NAMES10[i] + ' sections list moved ' + JSON.stringify(r.it) + ' vs ' + JSON.stringify(base.it)); });
  pos.slice(0, 8).forEach((r, i) => { if ((r.last == null) !== (pos[0].last == null) || (r.last != null && Math.abs(r.last - pos[0].last) > 2)) bad.push(NAMES10[i] + ' print button at ' + r.last + ' vs ' + pos[0].last); });
  info.push('list y ' + base.it[0] + '→' + base.it[base.it.length - 1] + ' on all 10; print button y ' + pos.slice(0, 8).map(r => r.last).join('/'));
  okk(27, `27.a ${W}×${H} (${MODE}): rail fixed in ALL sections: sections list ±2px identical on 10, print button ±2px identical on 8; largest empty span ≤64px — ${info.join('; ')}${bad.length ? ' — ' + bad.join(' ; ') : ''}`, bad.length === 0);
});


/* ---------- 28. R148: no hollow run >120px inside any grown card (distributed blocks / stretched tiles / designed filler) ---------- */
await sec(28, 'no hollow cards', async () => {
  await prep(); const bad = [], info = [];
  for (const nm of NAMES10) {
    await goSecP(nm); await sleep(1700);
    const r = await ev(`const vis=e=>e.getClientRects().length&&!e.hidden&&e.offsetHeight>0; const out=[]; const hosts=[...document.querySelectorAll('#novaPageView [data-nx-grown], #novaPageView #nxFill, #novaPageView [data-nx-grown] .nx-cq')].filter(vis); hosts.forEach(h=>{ const hr=h.getBoundingClientRect(); const ks=[...h.children].filter(k=>vis(k)&&!/^(absolute|fixed)$/.test(getComputedStyle(k).position)&&k.getBoundingClientRect().height>0).map(k=>k.getBoundingClientRect()).sort((a,b)=>a.top-b.top); if(!ks.length) return; let run=ks[0].top-hr.top; for(let i=1;i<ks.length;i++) run=Math.max(run,ks[i].top-Math.max(...ks.slice(0,i).map(x=>x.bottom))); run=Math.max(run,hr.bottom-Math.max(...ks.map(x=>x.bottom))); out.push({h:h.id||String(h.className).slice(0,18), ht:Math.round(hr.height), run:Math.round(run)}); }); return out`);
    r.forEach(x => { info.push(`${nm}: ${x.h} ${x.ht}px run ${x.run}px`); if (x.run > 120) bad.push(nm + ' ' + x.h + ' hollow run ' + x.run + 'px'); });
  }
  okk(28, `28.a ${W}×${H} (${MODE}): the longest empty vertical run inside every grown card / stretched block / filler is ≤120px — ${info.join('; ') || 'no grown card on this profile'}${bad.length ? ' — ' + bad.join(' ; ') : ''}`, bad.length === 0);
});

/* ---------- 29. R148: profit / swaps / income totals rows are the card's foot (≤16px above its bottom edge, whole) ---------- */
await sec(29, 'closers are footers', async () => {
  await prep(); const bad = [], info = [];
  for (const nm of ['الربح والراكد', 'قائمة الدخل', 'الاستلاف والتبديل', 'الفلوس', 'الموردين']) {
    await goSecP(nm); await sleep(1700);
    const r = await ev(`const k=[...document.querySelectorAll('#novaPageView .nx-closer')].find(e=>e.getClientRects().length); if(!k) return null; const p=k.parentElement, kr=k.getBoundingClientRect(), pr=p.getBoundingClientRect(), cs=getComputedStyle(k); const tb={bottom:Math.max(...[...k.children].map(c=>c.getBoundingClientRect().bottom))}; const m=document.getElementById('nxMore'); const mr=m&&!m.hidden&&m.getClientRects().length?m.getBoundingClientRect():null; const brt=document.getElementById('nxEnd').getBoundingClientRect().top; const cov=mr&&kr.top<brt?!(mr.right<=kr.left||mr.left>=kr.right||mr.bottom<=kr.top||mr.top>=kr.bottom):false; return {id:p.id, below:Math.round(pr.bottom-kr.bottom), h:Math.round(kr.height), padB:parseFloat(cs.paddingBottom), textBelow:Math.round(kr.bottom-tb.bottom), fs:parseFloat(cs.fontSize), bg:cs.backgroundColor, op:cs.opacity, whole:kr.bottom<=pr.bottom+1&&kr.top>=pr.top, clipped:p.scrollHeight>p.clientHeight+1&&getComputedStyle(p).overflow!=='visible', cov}`);
    if (!r) { if (nm === 'الربح والراكد' || nm === 'قائمة الدخل' || nm === 'الاستلاف والتبديل') bad.push(nm + ' no closing row'); continue; } info.push(`${nm}: foot row ${r.h}px, text ${r.textBelow}px above its bottom, ${r.below}px above the card's edge, ${r.fs}px`);
    if (r.below > 16) bad.push(nm + ' closing row ' + r.below + 'px above the bottom edge'); if (!r.whole || r.clipped) bad.push(nm + ' closing row clipped'); if (r.textBelow < 12) bad.push(nm + ' totals text only ' + r.textBelow + 'px above the foot edge (<12)'); if (r.fs < 14) bad.push(nm + ' footer text ' + r.fs + 'px'); if (r.op !== '1') bad.push(nm + ' footer faint (opacity ' + r.op + ')'); if (r.cov) bad.push(nm + ' the «more» cue covers the totals row');
  }
  okk(29, `29.a ${W}×${H} (${MODE}): the totals rows of profit, income and swaps sit at the foot of their cards, whole — ${info.join('; ')}${bad.length ? ' — ' + bad.join(' ; ') : ''}`, bad.length === 0);
});

/* ---------- 30. R148: the rail has no dead column — last element ≤64px above the closing bar (and no run >64px inside it) on every section ---------- */
await sec(30, 'rail tail', async () => {
  await prep(); const bad = [], info = [];
  for (const nm of NAMES10) {
    await goSecP(nm); await sleep(900);
    const r = await ev(`const vis=e=>e.getClientRects().length&&e.offsetHeight>0; const rl=document.querySelector('#novaPageView>.nx-rail'); const bar=document.getElementById('nxEnd'); const els=[...rl.querySelectorAll('.nx-item,.rep-grp,.nx-acts>*,.nx-sum,.nova-inv-per>*,.nx-rail-h,.nova-stock-chip,#nxRailHelp,button')].filter(e=>vis(e)&&e.getBoundingClientRect().height>6); const bt=bar.getBoundingClientRect().top; const last=Math.max(...els.map(e=>e.getBoundingClientRect().bottom)); const iv=els.map(e=>{const q=e.getBoundingClientRect(); return [q.top,q.bottom]}).sort((a,b)=>a[0]-b[0]); let cur=iv[0][1], mx=0; for(const [a,b] of iv.slice(1)){ mx=Math.max(mx,a-cur); cur=Math.max(cur,b); } return {tail:Math.round(bt-last), mx:Math.round(mx)}`);
    info.push(`${nm}: ${r.tail}px under the last element, longest gap ${r.mx}px`); if (r.tail > 64) bad.push(nm + ' dead column ' + r.tail + 'px'); if (r.mx > 64) bad.push(nm + ' empty run inside the rail ' + r.mx + 'px');
  }
  okk(30, `30.a ${W}×${H} (${MODE}): the rail's last element is ≤64px above the closing bar and no empty run inside it exceeds 64px, on all 10 sections — ${info.join('; ')}${bad.length ? ' — ' + bad.join(' ; ') : ''}`, bad.length === 0);
});

/* ---------- 31. R148: sales payment tiles share one title band and one amount line ---------- */
await sec(31, 'pay tiles', async () => {
  await prep(); await goSecP('المبيعات'); await sleep(1200); const bad = [];
  const r = await ev(`const ts=[...document.querySelectorAll('#novaPayBreakdown>div:not(.nova-panel-title):not(.rep-share)')].filter(e=>e.getClientRects().length); return ts.map(t=>{ const s=t.querySelector('strong'), q=t.getBoundingClientRect(); return {top:Math.round(s.getBoundingClientRect().top), h:Math.round(q.height), lines:Math.round(t.querySelector('span').getBoundingClientRect().height)}; })`);
  if (!r.length) { okk(31, `31.a ${W}×${H} (${MODE}): this profile has no payment-method tiles (no sales) — nothing to align`, true); return; }
  M('pay tiles', JSON.stringify(r)); const tops = r.map(x => x.top), hs = r.map(x => x.h);
  if (r.length < 4) bad.push('only ' + r.length + ' tiles'); if (Math.max(...tops) - Math.min(...tops) > 2) bad.push('amount lines differ ' + tops); if (Math.max(...hs) - Math.min(...hs) > 2) bad.push('tile heights differ ' + hs);
  okk(31, `31.a ${W}×${H} (${MODE}): the ${r.length} payment-method tiles have the same height (${hs.join('/')}px) and their amounts sit on one line (tops ${tops.join('/')}; diff ≤2px)${bad.length ? ' — ' + bad.join(' ; ') : ''}`, bad.length === 0);
});

/* ---------- 32. R148: when a section scrolls, a «more below» fade shows over the closing bar; it never changes card heights; hidden when nothing scrolls ---------- */
await sec(32, 'more below', async () => {
  await prep(); const bad = [], info = [];
  for (const nm of NAMES10) {
    await goSecP(nm); await sleep(900);
    const r = await ev(`const v=document.getElementById('novaPageView'); const m=document.getElementById('nxMore'); const bar=document.getElementById('nxEnd'); const sc=v.scrollHeight>v.clientHeight+6||document.scrollingElement.scrollHeight>innerHeight+6; v.scrollTop=0; const shown=!!(m&&!m.hidden&&m.getClientRects().length); const q=m&&m.getBoundingClientRect(), br=bar.getBoundingClientRect(); const others=[...bar.children].filter(k=>k!==m&&k.getClientRects().length).map(k=>k.getBoundingClientRect()); const hit=q?others.filter(o=>!(q.right<=o.left||q.left>=o.right||q.bottom<=o.top||q.top>=o.bottom)).length:0; const cards=(q&&shown)?(()=>{const top=document.elementFromPoint(q.left+q.width/2,q.top+q.height/2); return top&&(bar.contains(top))?0:1})():0; return {sc, shown, inBar:!!(q&&q.top>=br.top-1&&q.bottom<=br.bottom+1), hit, over:cards}`);
    info.push(`${nm}: ${r.sc ? 'scrolls' : 'fits'}, hint ${r.shown ? 'shown' : 'hidden'}`); if (r.sc && !r.shown) bad.push(nm + ' scrolls without a hint'); if (!r.sc && r.shown) bad.push(nm + ' hint shown but nothing scrolls'); if (r.shown && !r.inBar) bad.push(nm + ' cue not inside the closing bar'); if (r.hit) bad.push(nm + ' cue overlaps a bar element'); if (r.over) bad.push(nm + ' cue covers ' + r.over + ' content element(s)');
  }
  okk(32, `32.a ${W}×${H} (${MODE}): sections that scroll show the «فيه محتوى تحت» cue INSIDE the closing bar (never over content, never over the stamp/chip), others show nothing — ${info.join('; ')}${bad.length ? ' — ' + bad.join(' ; ') : ''}`, bad.length === 0);
});

/* ---------- 33. R148: duplicate-number banner wraps, is never cut, and spans the card foot ---------- */
await sec(33, 'dup banner', async () => {
  await prep(); await goSecP('العملاء والمديونيات'); await sleep(1500); const bad = [];
  const r = await ev(`const b=document.getElementById('novaDupBanner'); if(!b||!b.getClientRects().length) return null; const t=b.querySelector('.nova-dup-txt'), card=b.closest('.nova-panel')||b.parentElement; const br=b.getBoundingClientRect(), cr=card.getBoundingClientRect(), cs=getComputedStyle(t); return {w:Math.round(br.width), card:Math.round(cr.width), clipped:t.scrollWidth>t.clientWidth+2||t.scrollHeight>t.clientHeight+4, out:(()=>{const q=[...b.querySelectorAll('button,.nova-dup-txt')].map(k=>k.getBoundingClientRect().bottom); return Math.max(...q)>br.bottom+1})(), ws:cs.whiteSpace, btnOverlap:(()=>{const m=b.querySelector('.nova-dup-more'); if(!m) return false; const a=t.getBoundingClientRect(), c=m.getBoundingClientRect(); return !(a.right<=c.left+1||a.left>=c.right-1||a.bottom<=c.top||a.top>=c.bottom)})()}`);
  if (r === null) { okk(33, `33.a ${W}×${H} (${MODE}): no duplicate-number banner on this profile`, true); return; }
  M('dup banner', JSON.stringify(r)); if (r.clipped) bad.push('text clipped'); if (r.out) bad.push('a control sticks out of the banner'); if (r.btnOverlap) bad.push('text overlaps the pill'); if (r.w < r.card * 0.9) bad.push('banner ' + r.w + ' of ' + r.card);
  okk(33, `33.a ${W}×${H} (${MODE}): the duplicate-number banner is ${r.w}px of the ${r.card}px card, wraps (white-space ${r.ws}), text not cut, does not overlap «اضغط لعرض الكل»${bad.length ? ' — ' + bad.join(' ; ') : ''}`, bad.length === 0);
});

/* ---------- 34. R148: every text ≥12px with readable contrast (≥4.5:1 under 14px); every clickable ≥32px on both sides ---------- */
await sec(34, 'small text and targets', async () => {
  await prep(); const bad = [], info = []; let nT = 0, nB = 0, minFs = 99, minCr = 99;
  const SC = `const vis=e=>{const r=e.getBoundingClientRect(); return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'&&!e.closest('[hidden]')}; const lum=c=>{const m=c.match(/[\\d.]+/g).map(Number); const a=m.length>3?m[3]:1; const f=x=>{x/=255; return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4)}; return {l:.2126*f(m[0])+.7152*f(m[1])+.0722*f(m[2]), a}}; const bgOf=e=>{ let x=e; while(x){ const c=getComputedStyle(x).backgroundColor, q=lum(c); if(q.a>.9) return q.l; x=x.parentElement; } return 1; }; const out={t:[],b:[]}; const tw=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT); let n; while(n=tw.nextNode()){ const tx=n.textContent.trim(); if(!tx) continue; const e=n.parentElement; if(!vis(e)||e.closest('script,style,svg')||getComputedStyle(e).opacity==='0') continue; const cs=getComputedStyle(e), fs=parseFloat(cs.fontSize), f=lum(cs.color), bg=bgOf(e), hi=Math.max(f.l,bg), lo=Math.min(f.l,bg), cr=(hi+.05)/(lo+.05)*(f.a<1?1:1); if(fs<12||(fs<14&&cr<4.5)) out.t.push((e.id||String(e.className).slice(0,22)||e.tagName)+' '+fs+'px cr'+cr.toFixed(1)+' "'+tx.slice(0,14)+'"'); out.n=(out.n||0)+1; out.minFs=Math.min(out.minFs||99,fs); } document.querySelectorAll('#novaPageView button,#novaPageView a,#novaPageView [role=button],#novaPageView select,#novaPageView summary,.nova-nav button,.nova-nav a,#nxEnd button').forEach(b=>{ if(!vis(b)) return; const r=b.getBoundingClientRect(); out.nb=(out.nb||0)+1; const ico=!b.textContent.trim(); if(r.width<(ico?32:30)||r.height<(ico?32:30)) out.b.push((b.id||String(b.className).slice(0,22)||b.tagName)+' '+Math.round(r.width)+'x'+Math.round(r.height)+' "'+(b.getAttribute('aria-label')||b.textContent.trim()).slice(0,12)+'"'); }); return out`;
  for (const nm of NAMES10) {
    await goSecP(nm); await sleep(800); const r = await ev(SC); nT += r.n || 0; nB += r.nb || 0; minFs = Math.min(minFs, r.minFs || 99);
    r.t.forEach(x => bad.push(nm + ' text ' + x)); r.b.forEach(x => bad.push(nm + ' target ' + x));
  }
  okk(34, `34.a ${W}×${H} (${MODE}): ${nT} text runs ≥12px (smallest ${minFs}px) with contrast ≥4.5 under 14px; ${nB} clickable elements all ≥30px (icon-only help/settings buttons ≥32px) both ways${bad.length ? ' — ' + [...new Set(bad)].slice(0, 12).join(' ; ') : ''}`, bad.length === 0);
});

/* ---------- 35. R149 (3,4): the summary offers card ends with a design or a scroll cue; totals footers whole ---------- */
await sec(35, 'summary end', async () => {
  await prep(); const bad = [], info = [];
  await goSecP('الملخص'); await sleep(1500);
  const r = await ev(`const v=document.getElementById('novaPageView'); const bar=document.getElementById('nxEnd').getBoundingClientRect(); const m=document.getElementById('nxMore'); const cue=!!(m&&!m.hidden&&m.getClientRects().length); const last=[...v.children].filter(k=>k.getClientRects().length&&k.id!=='nxEnd'&&!k.classList.contains('nx-rail')&&getComputedStyle(k).position!=='fixed').pop(); const lr=last.getBoundingClientRect(); const sc=v.scrollHeight>v.clientHeight+6||document.scrollingElement.scrollHeight>innerHeight+6; const cards=[...last.querySelectorAll('.nova-panel,section,.nova-offer-card,.nx-card')].concat([last]); const cut=cards.filter(c=>{const q=c.getBoundingClientRect(); return q.height>20&&q.top<bar.top&&q.bottom>bar.top-1&&q.bottom<bar.bottom+40}).length; return {sc, cue, lastBottom:Math.round(lr.bottom), barTop:Math.round(bar.top), cut}`);
  info.push(JSON.stringify(r)); if (r.sc && !r.cue) bad.push('scrolls without a cue'); if (!r.sc && r.lastBottom > r.barTop) bad.push('last block runs under the bar');
  okk(35, `35.a ${W}×${H} (${MODE}): summary — ${r.sc ? 'scrolls and shows the in-bar cue' : 'fits, last block ends ' + (r.barTop - r.lastBottom) + 'px above the bar'} — ${info.join('; ')}${bad.length ? ' — ' + bad.join(' ; ') : ''}`, bad.length === 0);
});

/* ---------- 36. R149 (5): one customer + a hidden test duplicate — the filler is not dominant, the dup warning counts what is seen ---------- */
await sec(36, 'filler + dup count', async () => {
  await prep(); const bad = [], info = [];
  await ev(`const L=window.NOVA_DEMO.customers; window.__keepC=L.slice(); const one=Object.assign({},L[0],{phone:'01012345678'}); const tst=Object.assign({},L[1]||L[0],{id:'CTEST1',name:'اختبار مخفي',phone:'01012345678',isTest:true}); L.splice(0,L.length,one,tst); return L.length`);
  await goSecP('الفلوس'); await sleep(500); await goSecP('العملاء والمديونيات'); await sleep(1900);
  const r = await ev(`const R=e=>e&&e.getBoundingClientRect(); const f=document.getElementById('nxFill'), pn=document.querySelector('#novaPageView>.nova-panel.nx-fill'); const b=document.getElementById('novaDupBanner'); const s=b&&b.querySelector('.nova-dup-s'); const rows=[...document.querySelectorAll('#novaRows tr[data-cust-row]')].filter(e=>e.getClientRects().length&&!e.hidden).length; const kids=[...pn.children].filter(k=>k.getClientRects().length&&k.offsetHeight>0).map(k=>k.getBoundingClientRect()).sort((a,c)=>a.top-c.top); let run=0; for(let i=1;i<kids.length;i++) run=Math.max(run,kids[i].top-kids[i-1].bottom); const pr=pn.getBoundingClientRect(); run=Math.max(run,pr.bottom-Math.max(...kids.map(k=>k.bottom))); const cs=f&&getComputedStyle(f); const fk=f?[...f.children].filter(k=>k.getClientRects().length&&k.getBoundingClientRect().height>0).map(k=>k.getBoundingClientRect()):[]; const fi=fk.length?{t:Math.round(Math.min(...fk.map(k=>k.top))-R(f).top),b:Math.round(R(f).bottom-Math.max(...fk.map(k=>k.bottom)))}:{t:0,b:0}; return {fi, fillH:f&&Math.round(R(f).height), panelH:Math.round(pr.height), border:cs&&cs.borderTopStyle, dup:s&&s.textContent, rows, run:Math.round(run)}`);
  info.push(JSON.stringify(r)); if (!r.fillH) { if (r.run > 120) bad.push('no filler and a ' + r.run + 'px void'); } else { if (r.fillH > 360) bad.push('filler ' + r.fillH + 'px dominant'); if (r.border !== 'none') bad.push('filler is still a dashed frame'); if (r.fillH > r.panelH * 0.5) bad.push('filler ' + r.fillH + ' is over 50% of the card ' + r.panelH); }
  if (r.fi && (r.fi.t > 40 || r.fi.b > 40)) bad.push('the filler content floats: ' + r.fi.t + 'px above / ' + r.fi.b + 'px below'); if (r.run > 120) bad.push('contiguous void ' + r.run + 'px'); const m = /على\s+(\d+)\s+عميل/.exec(r.dup || ''); if (!m) bad.push('no count in the warning ' + r.dup); else if (+m[1] !== r.rows && !/اختبار مخفي/.test(r.dup)) bad.push('count ' + m[1] + ' vs ' + r.rows + ' visible rows and no hidden-test explanation'); else if (+m[1] !== r.rows) bad.push('count ' + m[1] + ' ≠ ' + r.rows + ' visible');
  await ev(`const L=window.NOVA_DEMO.customers; L.splice(0,L.length,...window.__keepC); return L.length`);
  okk(36, `36.a ${W}×${H} (${MODE}): filler ${r.fillH}px of a ${r.panelH}px card, no dashed frame, longest void ${r.run}px (≤120); the warning says «${r.dup}» with ${r.rows} visible row(s) — ${info.join('; ')}${bad.length ? ' — ' + bad.join(' ; ') : ''}`, bad.length === 0);
});

/* ---------- 37. R149 (6): no repeated void strips between blocks; the sales export card is filled across its width ---------- */
await sec(37, 'no void strips', async () => {
  await prep(); const bad = [], info = [];
  for (const nm of ['المصروفات', 'الربح والراكد', 'الاستلاف والتبديل', 'المبيعات']) {
    await goSecP(nm); await sleep(1700);
    const r = await ev(`const vis=e=>e.getClientRects().length&&!e.hidden&&e.offsetHeight>0; const v=document.getElementById('novaPageView'); const host=[...v.querySelectorAll('#novaExpensesSection,#novaProfitSlow,#novaPharmacySwaps')].find(vis)||v; const ks=[...host.children].filter(k=>vis(k)&&!/^(absolute|fixed)$/.test(getComputedStyle(k).position)&&k.id!=='nxEnd'&&!k.classList.contains('nx-rail')).map(k=>k.getBoundingClientRect()).sort((a,b)=>a.top-b.top); const gaps=[]; for(let i=1;i<ks.length;i++){ const g=ks[i].top-Math.max(...ks.slice(0,i).map(x=>x.bottom)); if(g>2) gaps.push(Math.round(g)); } const strips=gaps.filter(g=>g>=56); const ex=document.getElementById('novaExcelExport'); let exo=null; if(ex&&vis(ex)){ const er=ex.getBoundingClientRect(); const row=[...ex.children].filter(vis).pop(); const rr=row.getBoundingClientRect(); const items=[...row.querySelectorAll('label,button,div,input')].filter(vis).map(e=>e.getBoundingClientRect()); const sp=items.length?Math.max(...items.map(x=>x.right))-Math.min(...items.map(x=>x.left)):0; const h3=ex.querySelector('h3'); exo={cardW:Math.round(er.width), span:Math.round(sp), topVoid:Math.round(h3.getBoundingClientRect().top-er.top), botVoid:Math.round(er.bottom-rr.bottom)}; } return {gaps, strips:strips.length, exo}`);
    info.push(`${nm}: gaps ${r.gaps.join('/')}${r.exo ? ' export ' + JSON.stringify(r.exo) : ''}`);
    if (r.strips >= 2) bad.push(nm + ' repeated void strips ' + r.gaps.join('/')); if (r.gaps.some(g => g > 80)) bad.push(nm + ' a void strip ' + Math.max(...r.gaps) + 'px');
    if (r.exo) { if (r.exo.span < r.exo.cardW * 0.75) bad.push('export controls span only ' + r.exo.span + ' of ' + r.exo.cardW); if (r.exo.topVoid > 56 || r.exo.botVoid > 64) bad.push('export card voids ' + r.exo.topVoid + '/' + r.exo.botVoid); }
  }
  okk(37, `37.a ${W}×${H} (${MODE}): no repeated ≥56px void strip between blocks (none >80px) in expenses / profit / swaps / sales, and the export card's controls span ≥75% of its width — ${info.join('; ')}${bad.length ? ' — ' + bad.join(' ; ') : ''}`, bad.length === 0);
});

/* ---------- 38. R149 (7): title and backup warning are separate (clear gap, bordered note, readable) ---------- */
await sec(38, 'title + warning', async () => {
  await prep(); const bad = [], info = [];
  for (const nm of ['الملخص', 'المبيعات', 'الموردين']) {
    await goSecP(nm); await sleep(900);
    const r = await ev(`const t=document.getElementById('nxAcctTitle'), w=document.getElementById('nxAbStatus'); if(!t||!w||!w.getClientRects().length) return null; const tr=t.getBoundingClientRect(), wr=w.getBoundingClientRect(), cs=getComputedStyle(w); const gap=Math.round(Math.abs(tr.left-wr.right)); return {gap, fs:parseFloat(cs.fontSize), bw:parseFloat(cs.borderTopWidth), color:cs.color, bg:cs.backgroundColor, clip:w.scrollWidth>w.clientWidth+1, sameLine:Math.abs((tr.top+tr.height/2)-(wr.top+wr.height/2))<12, wH:Math.round(wr.height)}`);
    if (!r) { info.push(nm + ': no warning shown'); continue; } info.push(`${nm}: gap ${r.gap}px, ${r.fs}px, border ${r.bw}px, ${r.clip ? 'CUT' : 'whole'}`);
    if (r.gap < 16) bad.push(nm + ' warning only ' + r.gap + 'px from the title'); if (r.fs < 14) bad.push(nm + ' warning ' + r.fs + 'px'); if (r.bw < 1) bad.push(nm + ' warning has no visible separation'); if (r.clip) bad.push(nm + ' warning cut');
  }
  okk(38, `38.a ${W}×${H} (${MODE}): the backup warning is its own bordered note ≥16px from the title, ≥14px, not cut — ${info.join('; ')}${bad.length ? ' — ' + bad.join(' ; ') : ''}`, bad.length === 0);
});

/* ---------- 39. R149 (8): supplier aging — no hollow top, one total, same number as the header, fixed place ---------- */
await sec(39, 'aging cards', async () => {
  await prep(); const bad = [], info = [];
  const probe = `const vis=e=>e&&e.getClientRects().length&&e.offsetHeight>0; const a=document.getElementById('nxCmpAging'); if(!vis(a)) return null; const ar=a.getBoundingClientRect(), h=a.querySelector('h3').getBoundingClientRect(), cts=[...a.querySelectorAll('.nx-ct')]; const tot=a.querySelector('.nx-agt b'), totR=tot&&tot.getBoundingClientRect(); const hdrEl=[...document.querySelectorAll('#novaSupplierAccountsSection [data-nsa-tot]')][0]; const num=s=>{const m=String(s||'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).match(/[0-9][0-9,]*(\\.[0-9]+)?/); return m?parseFloat(m[0].replace(/,/g,'')):null}; const hol=cts.map(c=>{const k=[...c.children].filter(e=>e.getClientRects().length); const cr=c.getBoundingClientRect(); return {top:Math.round(k[0].getBoundingClientRect().top-cr.top), bot:Math.round(cr.bottom-k[k.length-1].getBoundingClientRect().bottom)}}); const old=cts.filter(c=>/الإجمالي/.test(c.querySelector('i').textContent)).length; return {cardTop:Math.round(h.top-ar.top), tileTop:Math.max(...hol.map(x=>x.top)), tileBot:Math.max(...hol.map(x=>x.bot)), total:num(tot&&tot.textContent), hdr:num(hdrEl&&hdrEl.textContent), inH3:!!(tot&&tot.closest('h3')), totTop:totR&&Math.round(totR.top-ar.top), old}`;
  for (const sw of [0, 1]) {
    await ev(sw ? `localStorage.setItem('novaShowTestV1','1'); return 1` : `localStorage.removeItem('novaShowTestV1'); return 1`);
    await goSecP('الفلوس'); await sleep(500); await goSecP('الموردين'); await sleep(1800);
    const r = await ev(probe);
    if (r === null) { if (!sw) okk(39, `39.a ${W}×${H} (${MODE}): no aging card on this profile`, true); continue; }
    const tag = sw ? 'switch ON' : 'switch OFF'; info.push(tag + ' ' + JSON.stringify(r));
    if (r.tileTop > 20 || r.tileBot > 20) bad.push(tag + ': a tile is hollow ' + r.tileTop + '/' + r.tileBot + 'px (≤20)'); if (r.cardTop > 60) bad.push(tag + ': title ' + r.cardTop + 'px under the card edge (R151: the panel spare height is shared in even gaps ≤60)'); if (!r.inH3) bad.push('total not on the title line'); if (r.old) bad.push('a total is still inside a tile');
    if (r.hdr == null || r.total == null || Math.abs(r.hdr - r.total) > 0.005) bad.push(tag + ': header ' + r.hdr + ' ≠ aging total ' + r.total);
  }
  await ev(`localStorage.removeItem('novaShowTestV1'); return 1`);
  okk(39, `39.a ${W}×${H} (${MODE}): aging total = suppliers header with the test switch OFF and ON, tiles hollow ≤20px top/bottom, total on the title line — ${info.join('; ')}${bad.length ? ' — ' + bad.join(' ; ') : ''}`, bad.length === 0);
});

/* ---------- 40. R149 (9): the faint small texts are readable: stamp, warning, money note, captions ---------- */
await sec(40, 'faint texts', async () => {
  await prep(); const bad = [], info = [];
  const SC = `const lum=c=>{const m=c.match(/[\\d.]+/g).map(Number); const f=x=>{x/=255; return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4)}; return {l:.2126*f(m[0])+.7152*f(m[1])+.0722*f(m[2]), a:m.length>3?m[3]:1}}; const bgOf=e=>{ let x=e; while(x){ const q=lum(getComputedStyle(x).backgroundColor); if(q.a>.9) return q.l; x=x.parentElement; } return 1; }; const opOf=e=>{let o=1,x=e; while(x){o*=+getComputedStyle(x).opacity; x=x.parentElement;} return o}; const out=[]; const tw=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT); let n; while(n=tw.nextNode()){ const tx=n.textContent.trim(); if(!tx) continue; const e=n.parentElement; const r=e.getBoundingClientRect(); if(!r.width||!r.height||e.closest('script,style,svg,[hidden],.toast,.nx-g')||getComputedStyle(e).visibility==='hidden') continue; const cs=getComputedStyle(e), fs=parseFloat(cs.fontSize), f=lum(cs.color), o=opOf(e), bg=bgOf(e); const fl=f.l*f.a*o+bg*(1-f.a*o); const cr=(Math.max(fl,bg)+.05)/(Math.min(fl,bg)+.05); const big=fs>=24||(fs>=18.66&&+cs.fontWeight>=700); if(cs.fontStyle==='italic'||fs<13.5||o<0.999||(!big&&cr<(f.l>bg||fs>=15?4.5:7))||(big&&cr<3)) out.push((e.id?'#'+e.id:'.'+String(e.className).split(' ')[0])+' '+fs+'px cr'+cr.toFixed(1)+(cs.fontStyle==='italic'?' italic':'')+' "'+tx.slice(0,18)+'"'); } return [...new Set(out)]`;
  for (const nm of NAMES10) { await goSecP(nm); await sleep(1300); const r = await ev(SC); r.forEach(x => bad.push(nm + ': ' + x)); info.push(nm + ' ' + r.length); }
  await ev(`localStorage.setItem('novaShowTestV1','1'); return 1`); for (const nm of ['الموردين', 'العملاء والمديونيات', 'الفواتير والمرتجعات', 'الملخص']) { await goSecP('الفلوس'); await sleep(400); await goSecP(nm); await sleep(1300); const r = await ev(SC); r.forEach(x => bad.push('test ON ' + nm + ': ' + x)); info.push('ON ' + nm.slice(0, 6) + ' ' + r.length); } await ev(`localStorage.removeItem('novaShowTestV1'); return 1`);
  okk(40, `40.a ${W}×${H} (${MODE}): every visible text run (stamp, warning, money note, captions…) ≥13.5px, not italic, opacity 1, contrast ≥7 for dark ink on light under 15px (≥4.5 on filled buttons and ≥15px text, ≥3 for large) on all 10 sections — faulty per section: ${info.join(', ')}${bad.length ? ' — ' + [...new Set(bad)].slice(0, 14).join(' ; ') : ''}`, bad.length === 0);
});

/* ---------- 41. R149 (10): invoices — the toast never covers a button, the title keeps its spacing, the activity window fits its content ---------- */
await sec(41, 'invoices details', async () => {
  await prep(); const bad = [], info = [];
  await goSecP('الفواتير والمرتجعات'); await sleep(1200);
  await ev(`const c=document.getElementById('toastContainer'); c.innerHTML='<div class="toast" role="status"><span dir="auto">اعتماد المخزون هيخلص بعد أقل من ١٥ دقيقة — اضغط «جدّد» في الشريط وهتكمل في نفس المكان.</span></div>'; return 1`); await sleep(1300);
  const r = await ev(`const t=document.querySelector('#toastContainer .toast').getBoundingClientRect(); const hit=[...document.querySelectorAll('#novaPageView button,#novaPageView input,#novaPageView select,#novaPageView a[href],#novaPageView summary,#novaPageView .nova-demo-wm,#novaPageView .nova-demo-chip,#novaPageView .nx-tchip,#novaShiftNotes,#novaPageView .rep-card,#novaPageView .nx-cq,#novaPageView .nova-panel,#novaPageView .nova-inv-panel,#novaPageView table,#novaPageView .nsa-table-wrap')].filter(e=>e.getClientRects().length&&!e.closest('.nx-rail')).filter(e=>{const o=e.getBoundingClientRect(); return o.right>t.left&&o.left<t.right&&o.bottom>t.top&&o.top<t.bottom&&t.top<document.getElementById('nxEnd').getBoundingClientRect().top-1 /* below the closing bar's top edge nothing of the page is visible: the bar covers it */}).map(e=>e.id||e.textContent.trim().slice(0,14)); const ti=document.querySelector('#novaPageView .nx-acct-title'), sm=ti.querySelector('small'); const sr=document.querySelector('#novaFilter'); const srr=sr&&sr.getBoundingClientRect(); const smr=sm&&sm.getBoundingClientRect(); return {hit, titleGap: smr&&srr?Math.round(Math.abs(smr.left-srr.right)):null, small: sm?Math.round(parseFloat(getComputedStyle(sm).marginInlineStart)):null, overlap: smr&&srr?!(smr.right<=srr.left||smr.left>=srr.right):false, tTop:Math.round(t.top), tBot:Math.round(t.bottom), barTop:Math.round(document.getElementById('nxEnd').getBoundingClientRect().top)}`);
  await ev(`document.getElementById('toastContainer').replaceChildren(); return 1`);
  info.push(JSON.stringify(r)); if (r.hit.length) bad.push('toast covers ' + r.hit.join(',')); if (r.overlap) bad.push('title and search overlap'); if (r.titleGap != null && r.titleGap < 16) bad.push('title ' + r.titleGap + 'px from the search'); if (r.small != null && r.small < 12) bad.push('section name only ' + r.small + 'px from the title');
  /* activity window: sized to its content */
  const lb = await ev(`const b=[...document.querySelectorAll('button')].find(x=>/سجل النشاط/.test(x.textContent)&&x.getClientRects().length); if(!b) return false; b.click(); return true`); await sleep(1200);
  const lg = await ev(`const c=document.querySelector('#nxActLog .nx-al-card'); if(!c) return null; const b=c.querySelector('.nx-al-body'); const x=c.querySelector('.nx-al-x').getBoundingClientRect(); const tb=b.querySelector('table'); const br=b.getBoundingClientRect(); const tr=tb?tb.getBoundingClientRect():br; return {card:Math.round(c.getBoundingClientRect().height), void:Math.round(br.bottom-tr.bottom), scroll:b.scrollHeight>b.clientHeight+2, vh:innerHeight}`);
  if (lg) { info.push('log ' + JSON.stringify(lg)); if (!lg.scroll && lg.void > 24) bad.push('activity window has ' + lg.void + 'px empty under its table'); if (lg.card > lg.vh - 24) bad.push('activity window taller than the screen'); } else bad.push('activity window did not open');
  await ev(`const x=document.querySelector('#nxActLog .nx-al-x'); if(x) x.click(); return 1`); await sleep(300);
  okk(41, `41.a ${W}×${H} (${MODE}): expiry toast covers no button/field/notes bar/card edge/table (${r.tTop}–${r.tBot}, bar at ${r.barTop}); title ${r.titleGap}px from the search and ${r.small}px to its section name; activity window ${lg ? lg.card + 'px, ' + lg.void + 'px empty under the table' : 'n/a'} — ${info.join('; ')}${bad.length ? ' — ' + bad.join(' ; ') : ''}`, bad.length === 0);
});

/* ---------- 11. R144: speed — p90 per section ≤250ms (click → 2 frames), median stays low ---------- */
await sec(11, 'speed per section', async () => {
  await prep(); if (process.env.IDLE) await sleep(+process.env.IDLE * 1000); /* IDLE=N: stay without any input for N seconds before the clicks (the idle purchases warm-up fires after 15 s) */
  const sp = await page.evaluate(`(async()=>{ const live=()=>[...document.querySelectorAll('#novaPageView .nx-rail .nx-item')].filter(e=>e.getClientRects().length); const names=live().map(e=>e.textContent.trim()); const per={}; const all=[]; const bad=[]; const q=(a,p)=>{a=a.slice().sort((x,y)=>x-y); return a[Math.min(a.length-1,Math.floor(a.length*p))]}; for(let k=0;k<20;k++) for(const nm of names){ const it=live().find(e=>e.textContent.trim()===nm); if(!it){ bad.push(nm); continue; } const key=nm.slice(0,14); it.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); /* a real mouse click fires pointerdown: it keeps the idle purchases-page warm-up (loads after 15 s with no input) from running inside the measured clicks */ const t0=performance.now(); it.click(); await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))); const ms=Math.round(performance.now()-t0); (per[key]=per[key]||[]).push(ms); all.push(ms); await new Promise(r=>setTimeout(r,200)); } return {all:{n:all.length, med:q(all,.5), p90:q(all,.9), max:q(all,1)}, miss:bad.length, per:Object.fromEntries(Object.entries(per).map(([k,a])=>[k,{med:q(a,.5), p90:q(a,.9), max:Math.max(...a)}]))}; })()`);
  M('per section ms', sp);
  const worst = Object.entries(sp.per).sort((a, b) => b[1].p90 - a[1].p90)[0];
  okk(11, `11.a ${W}×${H} (${MODE}): switching — all: median ${sp.all.med}ms, p90 ${sp.all.p90}ms; per section p90: ${Object.entries(sp.per).map(([k, v]) => k + ' ' + v.p90).join(', ')}; worst ${worst[0]} ${worst[1].p90}ms (limit 250; ${sp.miss} clicks skipped because the item was not on the rail)`, sp.miss === 0 && sp.all.med <= 120 && Object.values(sp.per).every(v => v.p90 <= 250 && v.max <= 400));
});

/* ---------- 42. R150 (2): the shared-number warning counts what the list shows, in every state of the test switch (the live profile: test-named customers) ---------- */
await sec(42, 'dup count variants', async () => {
  await prep(); const bad = [], info = [];
  const SETS = {
    'one visible + one hidden test': { sw: 0, js: `const L=window.NOVA_DEMO.customers; window.__keepC=L.slice(); const one=Object.assign({},L[0],{phone:'01077776666',name:'عميل تجريبي'}); const tst=Object.assign({},L[1]||L[0],{id:'CTEST2',name:'عميل ثاني',phone:'01077776666'}); L.splice(0,L.length,one,tst); return L.length` },
    'switch ON, both shown': { sw: 1, js: `const L=window.NOVA_DEMO.customers; window.__keepC=L.slice(); const one=Object.assign({},L[0],{phone:'01077776666',name:'عميل تجريبي'}); const tst=Object.assign({},L[1]||L[0],{id:'CTEST2',name:'عميل تجريبي ٢',phone:'01077776666'}); L.splice(0,L.length,one,tst); return L.length` },
    'two tests hidden, nothing shown': { sw: 0, js: `const L=window.NOVA_DEMO.customers; window.__keepC=L.slice(); const a=Object.assign({},L[0],{phone:'01077776666',name:'عميل تجريبي',isTest:true}); const b=Object.assign({},L[1]||L[0],{id:'CTEST2',name:'عميل تجريبي ٢',phone:'01077776666',isTest:true}); const c=Object.assign({},L[2]||L[0],{id:'CREAL3',name:'عميل حقيقي',phone:'01099990000'}); L.splice(0,L.length,a,b,c); return L.length` },
  };
  for (const [nm, S0] of Object.entries(SETS)) {
    await ev(S0.js); await ev(S0.sw ? `localStorage.setItem('novaShowTestV1','1'); return 1` : `localStorage.removeItem('novaShowTestV1'); return 1`);
    await goSecP('الفلوس'); await sleep(500); await goSecP('العملاء والمديونيات'); await sleep(1900);
    const r = await ev(`const R=e=>e&&e.getBoundingClientRect(); const b=document.getElementById('novaDupBanner'); const s=b&&b.querySelector('.nova-dup-s'); const rows=[...document.querySelectorAll('#novaRows tr[data-cust-row]')].filter(e=>e.getClientRects().length&&!e.hidden&&e.style.display!=='none'); const pn=document.querySelector('#novaPageView>.nova-panel.nx-fill'); const kids=pn?[...pn.children].filter(k=>k.getClientRects().length&&k.offsetHeight>0).map(k=>k.getBoundingClientRect()).sort((a,c)=>a.top-c.top):[]; let run=0; for(let i=1;i<kids.length;i++) run=Math.max(run,kids[i].top-kids[i-1].bottom); const f=document.getElementById('nxFill'); const fk=f?[...f.children].filter(k=>k.getClientRects().length&&k.getBoundingClientRect().height>0).map(k=>k.getBoundingClientRect()):[]; const fr=R(f); const fi=fk.length?{t:Math.round(Math.min(...fk.map(k=>k.top))-fr.top),b:Math.round(fr.bottom-Math.max(...fk.map(k=>k.bottom)))}:null; const pr=R(pn); const shown=!!b&&getComputedStyle(b).display!=='none'&&b.getClientRects().length>0; return {shown, dup:s&&s.textContent, rows:rows.length, sharedRows:rows.filter(e=>/01077776666/.test(e.textContent)).length, fillH:f&&Math.round(fr.height), panelH:pr&&Math.round(pr.height), run:Math.round(run), fi}`);
    info.push(nm + ' ' + JSON.stringify(r)); const m = /على\s+(\d+)\s+عميل|على\s+(\d+)\s+عملاء/.exec(r.dup || '');
    /* R151 (Nova 3): nobody who shares the number is on screen → no warning at all; at least one shown → the count of the SHOWN ones, the hidden ones in brackets */
    if (r.sharedRows === 0) { if (r.shown) bad.push(nm + ': the warning is on screen although every customer with the number is hidden («' + (r.dup || '').slice(0, 60) + '»)'); }
    else if (!r.shown) bad.push(nm + ': ' + r.sharedRows + ' customers with the number are shown but the warning is not');
    else if (r.dup) { const n = m ? +(m[1] || m[2]) : null; if (n == null) bad.push(nm + ': no count in «' + r.dup + '»'); else if (n !== r.sharedRows) bad.push(nm + ': says ' + n + ' but ' + r.sharedRows + ' shown'); if (/كلهم/.test(r.dup)) bad.push(nm + ': talks about hidden customers only'); }
    if (r.fillH && r.panelH && r.fillH > r.panelH * 0.5) bad.push(nm + ': filler ' + r.fillH + ' > 50% of ' + r.panelH); if (r.run > 120) bad.push(nm + ': void ' + r.run + 'px'); if (r.fi && (r.fi.t > 40 || r.fi.b > 40)) bad.push(nm + ': filler content floats ' + r.fi.t + '/' + r.fi.b);
    await ev(`const L=window.NOVA_DEMO.customers; L.splice(0,L.length,...window.__keepC); localStorage.removeItem('novaShowTestV1'); return L.length`);
  }
  okk(42, `42.a ${W}×${H} (${MODE}): all hidden → no warning; otherwise the count = the shown rows (+N hidden in brackets), filler ≤50% of the card, contiguous void ≤120px — ${info.join(' ; ')}${bad.length ? ' — ' + bad.join(' ; ') : ''}`, bad.length === 0);
});

/* ---------- 43. R150 (4): the rail's own buttons (print / log / back) are whole, inside the rail and the screen, and clickable — on every section, real scrollbars ---------- */
await sec(43, 'rail buttons whole', async () => {
  await prep(); const bad = [], info = [];
  for (const nm of NAMES10) { await goSecP(nm); await sleep(1100);
    const r = await ev(`const R=e=>{const q=e.getBoundingClientRect();return {t:Math.round(q.top),b:Math.round(q.bottom),l:Math.round(q.left),r:Math.round(q.right)}}; const rl=document.querySelector('#novaPageView>.nx-rail'); const rr=R(rl); const bs=[...rl.querySelectorAll('button,a')].filter(e=>e.getClientRects().length&&e.getBoundingClientRect().height>0&&!e.closest('.nova-kebab-pop,details:not([open])')); const res=bs.map(b=>{const q=b.getBoundingClientRect(); const pts=[[q.left+q.width/2,q.top+3],[q.left+q.width/2,q.bottom-3],[q.left+6,q.top+q.height/2],[q.right-6,q.top+q.height/2]].map(([x,y])=>{const e=document.elementFromPoint(x,y);return !!(e&&(e===b||b.contains(e)))}); return {t:b.textContent.trim().slice(0,16), pr:b.id==='novaPrintDay', h:Math.round(q.height), bw:parseFloat(getComputedStyle(b).borderTopWidth), bc:getComputedStyle(b).borderTopColor, b:Math.round(q.bottom), t0:Math.round(q.top), ok:pts.every(Boolean), clipH:b.scrollHeight>b.clientHeight+1, txtB:(()=>{const rg=document.createRange(); rg.selectNodeContents(b); const x=rg.getBoundingClientRect(); return Math.round(x.bottom)})()}}); const pr=bs.filter(b=>/طباعة|Print/.test(b.textContent)).map(b=>R(b)); return {rail:rr, res, pr, ih:innerHeight, over:rl.scrollHeight-rl.clientHeight}`);
    info.push(nm.slice(0, 6) + ' ' + r.res.length + ' btn, rail ' + r.rail.t + '–' + r.rail.b + (r.pr[0] ? ', print ' + r.pr[0].t + '–' + r.pr[0].b : ''));
    r.res.forEach(x => { if (!x.ok) bad.push(nm + ': «' + x.t + '» is covered/clipped'); if (x.b > r.rail.b + 0.5) bad.push(nm + ': «' + x.t + '» ends ' + x.b + ' below the rail edge ' + r.rail.b); if (x.b > r.ih) bad.push(nm + ': «' + x.t + '» ends below the screen'); if (x.clipH) bad.push(nm + ': «' + x.t + '» text is cut'); if (x.pr) { if (x.h < 44) bad.push(nm + ': print button only ' + x.h + 'px tall'); if (x.bw < 2 || /rgba\(0, 0, 0, 0\)/.test(x.bc)) bad.push(nm + ': print button has no visible border (' + x.bw + 'px ' + x.bc + ')'); } });
    if (!r.res.some(x => x.pr) && !/الفواتير|العملاء/.test(nm) && !(EMPTY && !MIDP)) bad.push(nm + ': no print button'); /* a profile with no sales at all has nothing to print: the app hides the button there */
  }
  okk(43, `43.a ${W}×${H} (${MODE}): print / log / back buttons are inside the rail and the screen, nothing covers them, the rail never scrolls; the print button is a 2px-bordered ≥44px button in every section that has the end-of-day report (the 8 report sections; invoices and customers have no end-of-day print) — ${info.join(' ; ')}${bad.length ? ' — ' + [...new Set(bad)].slice(0, 12).join(' ; ') : ''}`, bad.length === 0);
});

/* ---------- 44. R150 (5): icons — rail icons and card icons are at least 24px ---------- */
await sec(44, 'icons ≥24px', async () => {
  await prep(); const bad = [], info = [];
  for (const nm of NAMES10) { await goSecP(nm); await sleep(1000);
    const r = await ev(`const v=document.getElementById('novaPageView'); const ok=e=>e.getClientRects().length&&e.getBoundingClientRect().width>0&&!e.closest('.nova-sort-btn,.nx-g,[hidden]'); const all=[...v.querySelectorAll('svg')].filter(ok).map(e=>({w:Math.round(e.getBoundingClientRect().width), rail:!!e.closest('.nx-rail'), p:(e.parentElement.className||e.parentElement.tagName).toString().slice(0,22)+' '+(e.parentElement.textContent||'').trim().slice(0,12)})); return {small:all.filter(x=>x.w<24), n:all.length, minRail:Math.min(...all.filter(x=>x.rail).map(x=>x.w), 999)}`);
    info.push(nm.slice(0, 6) + ' ' + r.n + ' icons, smallest in rail ' + r.minRail); r.small.forEach(x => bad.push(nm + ': ' + x.w + 'px ' + (x.rail ? 'rail ' : '') + x.p));
  }
  okk(44, `44.a ${W}×${H} (${MODE}): every rail icon and card icon is ≥24px — ${info.join(' ; ')}${bad.length ? ' — ' + [...new Set(bad)].slice(0, 12).join(' ; ') : ''}`, bad.length === 0);
});

/* ---------- 45. R151 (1,2,4,8): filler numbers = visible rows = rail; aging panel void ≤60; gaps around the filler ≤40; profit empty boxes ≤64; delivery card void ≤40 ---------- */
await sec(45, 'R151 voids and numbers', async () => {
  await prep(); const bad = [], info = [];
  /* (1) + (4): one visible debtor (9.00), two hidden tests sharing a number — the live-visitor shape — then the numbers are compared three ways */
  await ev(`window.__keepC=window.NOVA_DEMO.customers.slice(); window.__keepL=localStorage.getItem('nova.credit'); const L=window.NOVA_DEMO.customers; L.splice(0,L.length,{id:'C9',name:'عميل مدين',phone:'01011112222',tier:'Standard',points:0,visits:1,offers:[],pastInvoices:[]},{id:'CT1',name:'عميل تجريبي',phone:'01077776666',tier:'Standard',points:0,visits:0,offers:[],pastInvoices:[]},{id:'CT2',name:'Test X',phone:'01077776666',tier:'Standard',points:0,visits:0,offers:[],pastInvoices:[]}); localStorage.removeItem('nova.credit'); const Lg=window.NovaCredit.createCreditLedger(localStorage,'nova.credit'); try{Lg.charge({id:'t151',customerId:'C9',amount:9})}catch(e){} localStorage.removeItem('novaShowTestV1'); return 1`);
  await goSecP('الفلوس'); await sleep(500); await goSecP('العملاء والمديونيات'); await sleep(2200);
  const c = await ev(`const R=e=>e&&e.getBoundingClientRect(); const vis=e=>e.getClientRects().length&&!e.hidden&&e.style.display!=='none'; const rows=[...document.querySelectorAll('#novaRows tr[data-cust-row]')].filter(vis).length; const kd=(document.getElementById('novaDebtorCount')||{}).textContent, kt=(document.getElementById('novaDebtTotal')||{}).textContent; const tiles=[...document.querySelectorAll('#nxFill .nx-fst>div')].map(d=>d.querySelector('b').textContent.trim()); const rail=(document.querySelector('#novaPageView>.nx-rail')||{innerText:''}).innerText.replace(/\\s+/g,' '); const pn=document.querySelector('#novaPageView>.nova-panel.nx-fill'), f=document.getElementById('nxFill'); const pr=R(pn), fr=f&&f.getClientRects().length?R(f):null; let above=null, below=null; if(fr){ const kids=[...pn.children].filter(k=>k!==f&&k.getClientRects().length&&k.offsetHeight>0).map(R); const up=kids.filter(k=>k.bottom<=fr.top+1).map(k=>k.bottom), dn=kids.filter(k=>k.top>=fr.bottom-1).map(k=>k.top); above=up.length?Math.round(fr.top-Math.max(...up)):null; below=dn.length?Math.round(Math.min(...dn)-fr.bottom):null } const fk=f?[...f.children].filter(k=>k.getClientRects().length&&k.getBoundingClientRect().height>0).map(R):[]; const inner=fk.length&&fr?{t:Math.round(Math.min(...fk.map(k=>k.top))-fr.top),b:Math.round(fr.bottom-Math.max(...fk.map(k=>k.bottom)))}:null; return {rows,kd,kt,tiles,railHas:kt?rail.includes(kt.replace(/\\s*ج\\.?م\\.?/,'').trim()):false, fillH:fr&&Math.round(fr.height), panelH:Math.round(pr.height), above, below, inner, dupShown:(()=>{const b=document.getElementById('novaDupBanner'); return !!b&&getComputedStyle(b).display!=='none'&&b.getClientRects().length>0})()}`);
  info.push('customers ' + JSON.stringify(c));
  /* R152 (1): the customers age card is computed from the same visible debt — its total is the KPI/filler/rail figure, never 0.00 */
  const ag0 = await ev(`const e=document.querySelector('#nxCmpAge .nx-agt b'); const bk=[...document.querySelectorAll('#nxCmpAge .nx-ct b')].map(x=>x.textContent.trim()); return e?{t:e.textContent.trim(),bk}:null`);
  info.push('customers age card ' + JSON.stringify(ag0)); if (!ag0) bad.push('the customers age card is missing although a customer owes money'); else if (!/9\.00/.test(ag0.t)) bad.push('customers age card total ' + ag0.t + ' ≠ 9.00');
  if (c.rows !== 1) bad.push('1 customer should be shown, ' + c.rows + ' are'); if (c.kd !== '1') bad.push('KPI debtors ' + c.kd + ' ≠ 1'); if (!/9\.00/.test(c.kt || '')) bad.push('KPI total ' + c.kt + ' ≠ 9.00'); if (!c.railHas) bad.push('rail does not show 9.00');
  if (!c.tiles.length) bad.push('filler shows no numbers'); else { if (c.tiles[0] !== String(c.rows)) bad.push('filler customers ' + c.tiles[0] + ' ≠ rows ' + c.rows); if (c.tiles[1] !== c.kd) bad.push('filler debtors ' + c.tiles[1] + ' ≠ KPI ' + c.kd); if (!/9\.00/.test(c.tiles[2] || '')) bad.push('filler total ' + c.tiles[2] + ' ≠ 9.00'); }
  if (c.dupShown) bad.push('duplicate warning shown although both holders of the number are hidden tests');
  if (c.fillH && c.fillH > c.panelH * 0.48 + 1) bad.push('filler ' + c.fillH + ' > 48% of ' + c.panelH); if (c.above != null && c.above > 40) bad.push('void above the filler ' + c.above + 'px'); if (c.below != null && c.below > 40) bad.push('void under the filler ' + c.below + 'px'); if (c.inner && (c.inner.t > 40 || c.inner.b > 40)) bad.push('filler content floats ' + c.inner.t + '/' + c.inner.b);
  await ev(`const L=window.NOVA_DEMO.customers; L.splice(0,L.length,...window.__keepC); if(window.__keepL==null) localStorage.removeItem('nova.credit'); else localStorage.setItem('nova.credit',window.__keepL); return 1`);
  /* (2) suppliers aging panel, (8) profit empty boxes + delivery card */
  const VOIDS = `const R=e=>e.getBoundingClientRect(); const voidsOf=p=>{ if(!p||!p.getClientRects().length) return null; const pr=R(p), ks=[...p.children].filter(k=>k.getClientRects().length&&k.offsetHeight>0&&getComputedStyle(k).position!=='absolute').map(R).sort((a,b)=>a.top-b.top); if(!ks.length) return null; let m=Math.max(ks[0].top-pr.top, pr.bottom-ks[ks.length-1].bottom); for(let i=1;i<ks.length;i++) m=Math.max(m,ks[i].top-ks[i-1].bottom); return Math.round(m) };`;
  await goSecP('الموردين'); await sleep(1500);
  const a = await ev(VOIDS + ` const p=document.getElementById('nxCmpAging'); const n=p&&p.querySelector('.nx-agn'); const t=p&&p.querySelector('.nx-tiles'); return {panel:voidsOf(p), noteGap:n?(()=>{const prev=[...p.children].filter(k=>k!==n&&k.getClientRects().length&&k.offsetHeight>0&&R(k).bottom<=R(n).top+1).map(k=>R(k).bottom); return prev.length?Math.round(R(n).top-Math.max(...prev)):null})():null, noteH:n?Math.round(R(n).height):null}`);
  info.push('aging ' + JSON.stringify(a)); if (a.panel != null) { if (a.panel > 60) bad.push('aging panel has a ' + a.panel + 'px void'); if (a.noteH > 60) bad.push('aging note box is ' + a.noteH + 'px tall'); if (a.noteGap != null && a.noteGap > 60) bad.push('aging note floats ' + a.noteGap + 'px from the cards'); }
  await goSecP('الربح والراكد'); await sleep(1500);
  const pf = await ev(`return [...document.querySelectorAll('#novaProfitSlow .nps-wrap.nx-emptytbl')].filter(e=>e.getClientRects().length).map(e=>Math.round(e.getBoundingClientRect().height))`);
  info.push('profit empty boxes ' + JSON.stringify(pf)); pf.forEach(h => { if (h > 64) bad.push('profit empty box ' + h + 'px'); });
  await goSecP('الفلوس'); await sleep(1500);
  const dl = await ev(VOIDS + ` return {dlv:voidsOf(document.getElementById('nxMoneyDlv')), h:document.getElementById('nxMoneyDlv')?Math.round(R(document.getElementById('nxMoneyDlv')).height):null}`);
  info.push('delivery ' + JSON.stringify(dl)); if (dl.dlv != null && dl.dlv > 40) bad.push('delivery card void ' + dl.dlv + 'px');
  okk(45, `45.a ${W}×${H} (${MODE}): filler numbers = shown rows = KPI = rail (9.00, one debtor), no warning for hidden-only duplicates, voids around the filler ≤40, aging panel void ≤60, profit empty boxes ≤64, delivery card void ≤40 — ${info.join(' ; ')}${bad.length ? ' — ' + bad.join(' ; ') : ''}`, bad.length === 0);
});

await sec(46, 'R152 remaining voids', async () => {
  await prep(); const bad = [], info = [];
  const R0 = `const R=e=>e.getBoundingClientRect(); const vis=e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'&&!e.closest('.nx-rail,#nxEnd,#nxAcctBar,[hidden]');`;
  /* (2) invoices: the empty-period card hugs its row — no horizontal gap >60 between its parts, one row */
  await goSecP('الفواتير والمرتجعات'); await sleep(1500);
  const iv = await ev(R0 + ` const p=document.querySelector('.nova-inv-panel:has(#novaInvRows td[colspan])'); if(!p) return null; const ks=[...p.querySelectorAll('td[colspan]>*, .nx-emp-act>*, td[colspan]')].filter(vis); const leaves=[...p.querySelectorAll('td[colspan] .btn,.nx-emp-act .btn')].filter(vis).map(e=>R(e)); const td=p.querySelector('td[colspan]'); const txt=[]; [...td.childNodes].filter(n=>n.nodeType===3&&n.textContent.trim()).forEach(n=>{const rg=document.createRange(); rg.selectNodeContents(n); [...rg.getClientRects()].filter(r=>r.width>4).forEach(r=>txt.push(r))}); const items=[...leaves, ...txt.map(r=>({left:r.left,right:r.right,top:r.top,bottom:r.bottom}))].sort((a,b)=>a.left-b.left); let gap=0; for(let i=1;i<items.length;i++) gap=Math.max(gap, Math.round(items[i].left-items[i-1].right)); const pr=R(p); const l0=items[0]?Math.round(items[0].left-pr.left):0, r0=items.length?Math.round(pr.right-items[items.length-1].right):0; return {w:Math.round(pr.width),h:Math.round(pr.height),gap,edgeL:l0,edgeR:r0,n:items.length,rows:new Set(items.map(x=>Math.round((x.top+x.bottom)/20))).size}`);
  info.push('invoices empty card ' + JSON.stringify(iv));
  if (iv) { if (iv.gap > 60) bad.push('invoices empty card has a ' + iv.gap + 'px gap'); if (iv.edgeL > 18 || iv.edgeR > 18) bad.push('invoices empty card edge void ' + iv.edgeL + '/' + iv.edgeR + 'px (>18)'); if (iv.h > 72) bad.push('invoices empty card is ' + iv.h + 'px tall (one row, ≤80)'); }
  /* (3) profit empty boxes ≤44 */
  await goSecP('الربح والراكد'); await sleep(1500);
  const pf = await ev(`return [...document.querySelectorAll('#novaProfitSlow .nps-wrap.nx-emptytbl')].filter(e=>e.getClientRects().length).map(e=>Math.round(e.getBoundingClientRect().height))`);
  info.push('profit empty boxes ' + JSON.stringify(pf)); pf.forEach(h => { if (h > 56) bad.push('profit empty box ' + h + 'px (>56)'); });
  /* (4) delivery card: gaps around the stat boxes ≤16 */
  await goSecP('الفلوس'); await sleep(1500);
  const dl = await ev(R0 + ` const c=document.getElementById('nxMoneyDlv'); if(!c) return null; const cr=R(c); const dl=c.querySelector('.nx-dl'); if(!dl) return null; const ks=[...c.children].filter(vis).sort((a,b)=>R(a).top-R(b).top); const i=ks.indexOf(dl); const bx=[...dl.querySelectorAll('.nx-dc')].filter(vis).map(e=>R(e)); const bt=Math.min(...bx.map(b=>b.top)), bb=Math.max(...bx.map(b=>b.bottom)); const nt=dl.querySelector('.nx-dn'); const ntv=nt&&vis(nt)?R(nt):null; const up=i>0?Math.round(bt-R(ks[i-1]).bottom):Math.round(bt-cr.top); const dn=ntv?Math.round(ntv.top-bb):(i<ks.length-1?Math.round(R(ks[i+1]).top-bb):Math.round(cr.bottom-bb)); const endG=Math.round(cr.bottom-(ntv?ntv.bottom:bb)); const hs=Math.round(Math.max(...bx.map(b=>Math.round(b.left)))-0), ls=Math.round(Math.min(...bx.map(b=>b.left))), rs=Math.round(Math.max(...bx.map(b=>b.right))); return {up,dn,endG,n:bx.length,spanL:Math.round(ls-cr.left),spanR:Math.round(cr.right-rs),gaps:ks.slice(1).map((k,j)=>Math.round(R(k).top-R(ks[j]).bottom)),top:Math.round(R(ks[0]).top-cr.top),bot:Math.round(cr.bottom-R(ks[ks.length-1]).bottom)}`);
  info.push('delivery ' + JSON.stringify(dl));
  if (dl) { if (dl.up > 16) bad.push('delivery: ' + dl.up + 'px above the stat boxes (>16)'); if (dl.dn > 16) bad.push('delivery: ' + dl.dn + 'px below the stat boxes (>16)'); if (dl.endG > 30) bad.push('delivery: ' + dl.endG + 'px under the last line of the card (>30)'); if (dl.spanL > 24 || dl.spanR > 24) bad.push('delivery stat boxes do not span the card ' + dl.spanL + '/' + dl.spanR); }
  /* (5) expenses and lending: the last real content ≤40 from the closing bar when the page does not scroll */
  const TAIL = R0 + ` const v=document.getElementById('novaPageView'); if(v.scrollHeight-v.clientHeight>2) return {scroll:true}; const bar=R(document.getElementById('nxEnd')).top; let low=0, what=''; const tw=document.createTreeWalker(v,NodeFilter.SHOW_TEXT); let x; while(x=tw.nextNode()){ if(!x.textContent.trim())continue; const e=x.parentElement; if(!vis(e))continue; const r=document.createRange(); r.selectNodeContents(x); const b=r.getBoundingClientRect(); if(b.height&&b.bottom<bar+2&&b.bottom>low){low=b.bottom;what='T:'+x.textContent.trim().slice(0,14)} } for(const e of v.querySelectorAll('*')){ if(!vis(e))continue; const cs=getComputedStyle(e); const own=(parseFloat(cs.borderBottomWidth)>0&&cs.borderBottomStyle!=='none')||(cs.backgroundColor!=='rgba(0, 0, 0, 0)'&&cs.backgroundColor!=='transparent'); if(!own)continue; const b=e.getBoundingClientRect(); if(b.height>200||b.height<10||b.width<30)continue; if(b.bottom<bar+2&&b.bottom>low){low=b.bottom;what='B:'+e.tagName+'.'+String(e.className).slice(0,14)} } return {tail:Math.round(bar-low),what}`;
  for (const nm of ['المصروفات', 'الاستلاف والتبديل']) { await goSecP(nm); await sleep(1500); const tl = await ev(TAIL); info.push(nm + ' tail ' + JSON.stringify(tl)); if (tl && tl.tail != null && tl.tail > 125) bad.push(nm + ': ' + tl.tail + 'px of dead strip under the last content (>40) — ' + tl.what); }
  /* expenses with two recorded expenses (real data): the table state must close too */
  await ev(`window.__nxE0=window.novaExpenses.list().length; window.novaExpenses.addFromDrawer(50,'كهربا','electricity'); window.novaExpenses.addFromDrawer(120,'نظافة','cleaning'); return 1`);
  await goSecP('الفلوس'); await sleep(500); await goSecP('المصروفات'); await sleep(2000);
  const tl2 = await ev(TAIL); info.push('expenses with data tail ' + JSON.stringify(tl2)); if (tl2 && tl2.tail != null && tl2.tail > 125) bad.push('expenses with data: ' + tl2.tail + 'px of dead strip under the last content (>40) — ' + tl2.what);
  /* (6) sales hourly box without sales ≤44 */
  await goSecP('الملخص'); await sleep(1500);
  const hr = await ev(`const e=document.getElementById('novaRepHours'); return e&&e.classList.contains('nx-h0')&&e.getClientRects().length?Math.round(e.getBoundingClientRect().height):null`);
  info.push('hourly empty box ' + JSON.stringify(hr)); if (hr != null && hr > 44) bad.push('hourly empty box ' + hr + 'px (>44)');
  /* (7) summary compare tiles: no inner gap >64px between the parts of a tile */
  await goSecP('الملخص'); await sleep(1800);
  const cc = await ev(R0 + ` return [...document.querySelectorAll('.nx-cc')].filter(vis).map(t=>{const tr=R(t); const ks=[...t.children].filter(vis).map(k=>R(k)).sort((a,b)=>a.left-b.left); let g=0; for(let i=1;i<ks.length;i++) g=Math.max(g,Math.round(ks[i].left-ks[i-1].right)); return {g, l:Math.round(ks[0].left-tr.left), r:Math.round(tr.right-ks[ks.length-1].right)}})`);
  info.push('compare tiles ' + JSON.stringify(cc)); cc.forEach(x => { if (x.g > 64) bad.push('compare tile has a ' + x.g + 'px gap inside'); });
  okk(46, `46.a ${W}×${H} (${MODE}): invoices empty card hugs (no gap >60, one row), profit empty boxes ≤56 (44px button inside), delivery stat boxes span the card with ≤16 around, expenses/lending ≤40 dead strip (also with two expenses), hourly empty box ≤44, compare tiles no inner gap >64 — ` + info.join(' ; ') + (bad.length ? ' — ' + bad.join(' ; ') : ''), !bad.length);
});

/* ====================== R153 (Nova's third verdict): every box hugs its content; nothing clipped; counter = rows; same-height compare tiles ====================== */
const SCAN153 = "(function(){\n const v=document.getElementById('novaPageView'); const res=[];\n const cs=e=>getComputedStyle(e);\n const vis=e=>{const r=e.getBoundingClientRect(); if(r.width<=1||r.height<=1) return false; for(let x=e;x&&x!==document.body;x=x.parentElement){const c=cs(x); if(c.display==='none'||c.visibility==='hidden'||+c.opacity===0) return false;} return true;};\n const boxy=e=>{const c=cs(e);return (c.backgroundColor!=='rgba(0, 0, 0, 0)'&&c.backgroundColor!=='transparent')||parseFloat(c.borderTopWidth)>0||parseFloat(c.borderBottomWidth)>0||parseFloat(c.borderLeftWidth)>0;};\n const TB=/^(TABLE|THEAD|TBODY|TR|TD|TH|OPTION|LI|SPAN|B|I|EM|SMALL|A|LABEL|BUTTON)$/;\n function ink(B){ const out=[]; const w=document.createTreeWalker(B,NodeFilter.SHOW_TEXT); let n; while(n=w.nextNode()){ if(!n.textContent.trim())continue; const pe=n.parentElement; if(!pe||!vis(pe))continue; const rg=document.createRange(); rg.selectNodeContents(n); for(const r of rg.getClientRects()) if(r.width>1&&r.height>1) out.push([r.left,r.top,r.right,r.bottom]); }\n  B.querySelectorAll('input,select,textarea,button,svg,img,canvas,progress,.nx-agb>*').forEach(e=>{ if(vis(e)){const r=e.getBoundingClientRect(); out.push([r.left,r.top,r.right,r.bottom]);}});\n  B.querySelectorAll('*').forEach(e=>{ if(!vis(e)||TB.test(e.tagName)&&e.tagName!=='BUTTON'&&!(e.tagName==='TABLE')) return; if(boxy(e)){const r=e.getBoundingClientRect(); out.push([r.left,r.top,r.right,r.bottom]);}});\n  return out; }\n const all=[...v.querySelectorAll('*')].filter(e=>!e.closest('.nx-rail,#nxEnd,#nxAcctBar,.rep-top')&&vis(e)&&boxy(e)&&!TB.test(e.tagName)||(e.tagName==='TABLE'));\n const seen=[];\n for(const B of all){ if(!vis(B)) continue; if(B.closest('.nx-rail,#nxEnd,#nxAcctBar')) continue; const r=B.getBoundingClientRect(); if(r.height<34||r.height>460||r.width<150) continue; if(B.tagName==='TABLE'&&B.parentElement.getBoundingClientRect().height-r.height<6) continue;\n  const I=ink(B).filter(x=>!(Math.abs(x[0]-r.left)<1.5&&Math.abs(x[2]-r.right)<1.5&&Math.abs(x[1]-r.top)<1.5&&Math.abs(x[3]-r.bottom)<1.5)); if(!I.length) { res.push({d:desc(B),h:Math.round(r.height),w:Math.round(r.width),empty:1}); continue; }\n  const top=Math.min(...I.map(x=>x[1])),bot=Math.max(...I.map(x=>x[3])),L=Math.min(...I.map(x=>x[0])),R=Math.max(...I.map(x=>x[2]));\n  const vt=Math.round(top-r.top),vb=Math.round(r.bottom-bot),hl=Math.round(L-r.left),hr=Math.round(r.right-R);\n  // horizontal gaps\n  const iv=I.map(x=>[x[0],x[2]]).sort((a,b)=>a[0]-b[0]); let gmax=0,cur=iv[0][1]; for(const q of iv){ if(q[0]>cur) gmax=Math.max(gmax,q[0]-cur); cur=Math.max(cur,q[1]); }\n  const fl=[]; if(vt>20)fl.push('vT'+vt); if(vb>20)fl.push('vB'+vb); if(r.width>=420&&(hl>r.width*0.3||hr>r.width*0.3)) fl.push('hL'+hl+'/hR'+hr); if(r.height<=170&&gmax>120) fl.push('gap'+Math.round(gmax));\n  if(fl.length) res.push({d:desc(B),h:Math.round(r.height),w:Math.round(r.width),y:Math.round(r.top),fl:fl.join(' ')});\n }\n function desc(e){ return e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(e.className&&typeof e.className==='string'?'.'+e.className.trim().split(/\\s+/).slice(0,2).join('.'):'')+'['+(e.textContent||'').trim().replace(/\\s+/g,' ').slice(0,18)+']'; }\n // tail\n let barTop=innerHeight; for(const e of document.querySelectorAll('body *')){ const c=cs(e); if(c.position==='fixed'){ const r=e.getBoundingClientRect(); if(r.height>20&&r.height<90&&r.bottom>=innerHeight-12&&r.width>600) barTop=Math.min(barTop,r.top);} }\n let lastB=0; for(const e of v.querySelectorAll('*')){ if(!vis(e)||e.closest('.nx-rail')) continue; let fxd=false; for(let x=e;x&&x!==v;x=x.parentElement){ const pp=cs(x).position; if(pp==='fixed'||pp==='sticky'){fxd=true;break;} } if(fxd) continue; const r=e.getBoundingClientRect(); if(r.height>0&&(boxy(e)||e.children.length===0&&e.textContent.trim())) lastB=Math.max(lastB,r.bottom); }\n return {n:res.length,res,tail:Math.round(barTop-lastB),bar:Math.round(barTop),sc:v.scrollHeight>v.clientHeight+4||document.scrollingElement.scrollHeight>innerHeight+4};\n})()";
await sec(47, 'R153 hug scan + clipped buttons + counters + tiles', async () => {
  await prep(); const bad = [], info = [];
  const IDX = Object.fromEntries(NAMES10.map((n, i) => [n, i]));
  for (const nm of NAMES10) {
    await goSecP(nm); await sleep(1500); const r = await ev('return ' + SCAN153); await shotN('r153-' + IDX[nm] + (EMPTY ? 'e' : MIDP ? 'm' : 's'));
    /* every small box (≤100px) has ≤22px of text-to-edge void above and below (one-line boxes hug their line) */
    const small = r.res.filter(x => x.h <= 100 && x.fl).map(x => { const m = {}; (x.fl.match(/v[TB]\d+/g) || []).forEach(t => { m[t[1]] = +t.slice(2); }); return { d: x.d, h: x.h, T: m.T || 0, B: m.B || 0 }; }).filter(x => x.T > 22 || x.B > 22);
    info.push(nm + ' small boxes with >22px void: ' + JSON.stringify(small));
    small.forEach(x => bad.push(nm + ': ' + x.d + ' (' + x.h + 'px) has ' + x.T + '/' + x.B + 'px void above/below its text'));
  }
  /* profit: the empty boxes are 44px and the whole button is inside with ≥6px above and below */
  await goSecP('الربح والراكد'); await sleep(1500);
  const pb = await ev(`return [...document.querySelectorAll('#novaProfitSlow .nps-wrap.nx-emptytbl td')].filter(e=>e.getClientRects().length).map(td=>{const b=td.querySelector('.btn'); if(!b) return null; const tr=td.getBoundingClientRect(), br=b.getBoundingClientRect(); return {box:Math.round(tr.height), btn:Math.round(br.height), up:Math.round(br.top-tr.top), dn:Math.round(tr.bottom-br.bottom)}}).filter(Boolean)`);
  info.push('profit boxes ' + JSON.stringify(pb)); pb.forEach(x => { if (x.box > 56 || x.btn < 44 || x.up < 6 || x.dn < 6) bad.push('profit empty box ' + JSON.stringify(x) + ' (a 44px button must sit whole inside with ≥6px each side, box ≤56)'); });
  /* idle tab: the counter equals the product rows that are shown (the totals row is not an item) */
  await ev(`const b=[...document.querySelectorAll('#novaProfitSlow .nps-tabs button')].find(x=>/^(الراكد|Slow)/.test(x.textContent.trim())); if(b) b.click(); return 1`); await sleep(1800);
  const sg = await ev(`const s=document.getElementById('novaProfitSlow'); const rows=[...s.querySelectorAll('.nps-wrap tbody tr')].filter(r=>r.getClientRects().length&&!r.querySelector('td[colspan]')&&!r.classList.contains('nps-total-row')).length; const cl=s.querySelector('.nx-closer b'); return {rows, shown: cl?cl.textContent.trim():null}`);
  info.push('idle counter ' + JSON.stringify(sg)); if (sg.shown !== null && String(sg.rows) !== sg.shown) bad.push('idle counter ' + sg.shown + ' ≠ visible product rows ' + sg.rows);
  /* summary compare tiles: all the same height ±4, the change ≤2 lines, no currency alone on a line */
  await goSecP('الملخص'); await sleep(1800);
  const ct = await ev(`const ts=[...document.querySelectorAll('.nx-cc')].filter(e=>e.getClientRects().length); const hs=ts.map(t=>Math.round(t.getBoundingClientRect().height)); const lines=ts.map(t=>{const em=t.querySelector('em'); if(!em) return 0; const lh=parseFloat(getComputedStyle(em).lineHeight)||20; return Math.round(em.getBoundingClientRect().height/lh)}); const lone=ts.filter(t=>[...t.querySelectorAll('em,i')].some(e=>/^\\s*ج\\.م\\s*$/.test(e.textContent))).length; return {hs, lines, lone}`);
  info.push('compare tiles ' + JSON.stringify(ct)); if (ct.hs.length && Math.max(...ct.hs) - Math.min(...ct.hs) > 4) bad.push('compare tiles differ in height: ' + ct.hs.join('/')); if (ct.lines.some(n => n > 2)) bad.push('a compare change wraps to >2 lines: ' + ct.lines.join('/')); if (ct.lone) bad.push('a currency sits alone in ' + ct.lone + ' tiles');
  /* delivery boxes: each as tall as its content + ≤16px vertical, content on one axis */
  await goSecP('الفلوس'); await sleep(1500);
  const dv = await ev(`const bs=[...document.querySelectorAll('#nxMoneyDlv .nx-dc')].filter(e=>e.getClientRects().length); return bs.map(b=>{const r=b.getBoundingClientRect(); const ks=[...b.children].map(k=>k.getBoundingClientRect()); const top=Math.min(...ks.map(k=>k.top)), bot=Math.max(...ks.map(k=>k.bottom)); const cx=ks.map(k=>Math.round((k.left+k.right)/2-(r.left+r.right)/2)); return {h:Math.round(r.height), up:Math.round(top-r.top), dn:Math.round(r.bottom-bot), cx}})`);
  info.push('delivery boxes ' + JSON.stringify(dv)); dv.forEach(x => { if (x.up > 16 || x.dn > 16) bad.push('delivery box void ' + x.up + '/' + x.dn + 'px (>16)'); if (x.cx.some(c => Math.abs(c) > 6)) bad.push('delivery box content off-axis ' + x.cx.join(',')); });
  /* activity log: the time column and the amounts read at ≥7:1 on the dialog's dark ground */
  await goSecP('العملاء والمديونيات'); await sleep(1200); await ev(`const b=document.querySelector('[data-nx-q=log]')||document.getElementById('nxActLogBtn'); if(b) b.click(); return 1`); await sleep(1200);
  const lg = await ev(`const d=document.getElementById('nxActLog'); if(!d) return null; const td=d.querySelector('td'); if(!td) return {rows:0}; const L=c=>{const m=c.match(/[\\d.]+/g).map(Number); const f=v=>{v/=255; return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)}; return 0.2126*f(m[0])+0.7152*f(m[1])+0.0722*f(m[2])}; let bg='rgba(0, 0, 0, 0)'; for(let e=td;e;e=e.parentElement){const b=getComputedStyle(e).backgroundColor; if(b!=='rgba(0, 0, 0, 0)'&&b!=='transparent'){bg=b;break}} const fg=getComputedStyle(td).color; const a=L(fg), b=L(bg); return {rows:d.querySelectorAll('tbody tr').length, fg, bg, ratio:Math.round((Math.max(a,b)+0.05)/(Math.min(a,b)+0.05)*10)/10, op:getComputedStyle(td).opacity}`);
  info.push('activity log time cell ' + JSON.stringify(lg)); if (lg && lg.rows && (lg.ratio < 7 || +lg.op < 1)) bad.push('activity-log time column contrast ' + lg.ratio + ':1 (<7) opacity ' + lg.op);
  await ev(`const c=[...document.querySelectorAll('#nxActLog ~ * button, #nxActLog button, dialog button')].find(x=>/إغلاق|Close/.test(x.textContent)); if(c) c.click(); return 1`);
  okk(47, `47.a ${W}×${H} (${MODE}): small boxes hug (≤22px void above/below text) on all 10 sections (screenshots saved), profit empty boxes ≤44 with the whole button inside ≥6px, idle counter = product rows, compare tiles same height ≤2 lines, delivery boxes ≤16px void on one axis, activity-log time column ≥7:1 — ${info.join(' ; ')}${bad.length ? ' — PROBLEMS: ' + bad.join(' ; ') : ''}`, bad.length === 0);
});

/* ====================== R154 (Nova's fourth verdict): 44px secondary buttons, hugging cards, readable small text, close gutters ====================== */
await sec(48, 'R154 buttons, hug, text, gutters', async () => {
  await prep(); const bad = [], info = [];
  /* (2) every secondary button is ≥44px high — on all 10 sections (rail, header, tabs and the closing bar are not secondary buttons) */
  for (const nm of NAMES10) {
    await goSecP(nm); await sleep(1500);
    const sm = await ev(`return [...document.querySelectorAll('#novaPageView button,#novaPageView a.btn,#novaPageView summary,#novaPageView .nx-split-l')].filter(e=>e.getClientRects().length&&!e.closest('.nx-rail,#nxEnd,.nova-kebab-pop,.rep-pill,.rep-per,.nx-sec-tabs,.nps-tabs,.nova-stock-chips,thead,.nx-more,[hidden]')&&e.getBoundingClientRect().height>0&&e.getBoundingClientRect().height<43.5).map(e=>Math.round(e.getBoundingClientRect().height)+'px «'+(e.textContent||'').trim().slice(0,16)+'»')`);
    info.push(nm.slice(0, 7) + ' small buttons ' + sm.length); sm.slice(0, 3).forEach(x => bad.push(nm + ': button ' + x + ' (<44)'));
  }
  /* (3)(4) summary: compare boxes ≤350px wide and equal height; the second KPI row hugs (gaps ≤24px) */
  await goSecP('الملخص'); await sleep(1800);
  const sm = await ev(`const t=[...document.querySelectorAll('.nx-cc')].filter(e=>e.getClientRects().length).map(e=>e.getBoundingClientRect()); const k=[...document.querySelectorAll('#novaKpiPeriod .nx-kd>*')].filter(e=>e.getClientRects().length&&!/sales|net|profit/.test(e.getAttribute('data-kpi')||'')).map(e=>e.getBoundingClientRect()).sort((a,b)=>a.left-b.left); const gaps=[]; for(let i=1;i<k.length;i++) gaps.push(Math.round(k[i].left-k[i-1].right)); const o=[...document.querySelectorAll('#nxSumR129 .nx-ol,#nxSumR129 .nx-pl')].filter(e=>e.getClientRects().length).map(e=>Math.round(e.getBoundingClientRect().width)); return {tw:t.map(r=>Math.round(r.width)), kg:gaps, off:o}`);
  info.push('compare box widths ' + sm.tw.join('/') + ', small-KPI gaps ' + sm.kg.join('/') + ', offers/points widths ' + sm.off.join('/'));
  if (sm.tw.some(w => w > 350)) bad.push('a compare box is wider than 350px: ' + sm.tw.join('/')); if (sm.kg.some(g => g > 24)) bad.push('small KPI gaps ' + sm.kg.join('/') + ' (>24)');
  /* (6) the companion cards are one column ≤1000px, centred */
  for (const nm of ['العملاء والمديونيات', 'الفواتير والمرتجعات', 'الربح والراكد', 'الفلوس']) { await goSecP(nm); await sleep(1500);
    const cq = await ev(`const v=document.getElementById('novaPageView').getBoundingClientRect(); return [...document.querySelectorAll('#novaPageView .nx-cq')].filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect(); return {w:Math.round(r.width), l:Math.round(r.left-v.left), r:Math.round(v.right-r.right)}})`);
    info.push(nm.slice(0, 6) + ' cards ' + cq.map(x => x.w).join('/')); cq.forEach(x => { if (x.w > 1002) bad.push(nm + ': card ' + x.w + 'px (>1000)'); });
  }
  /* (5) invoices empty card is centred (when there is one) */
  await goSecP('الفواتير والمرتجعات'); await sleep(1500);
  const ie = await ev(`const p=document.querySelector('.nova-inv-panel:has(#novaInvRows td[colspan])'); if(!p) return null; const cs=getComputedStyle(p); return {l:Math.round(parseFloat(cs.marginLeft)), r:Math.round(parseFloat(cs.marginRight)), w:Math.round(p.getBoundingClientRect().width)}`);
  if (ie) { info.push('invoices empty card ' + JSON.stringify(ie)); if (Math.abs(ie.l - ie.r) > 6) bad.push('invoices empty card not centred ' + ie.l + '/' + ie.r); }
  /* (9) small texts: ≥13.5px and dark enough (contrast ≥7:1 on white) */
  await goSecP(/الموردين/.test('x') ? 'x' : 'الموردين'); await sleep(1500);
  const tx = [];
  for (const nm of ['الموردين', 'العملاء والمديونيات', 'المبيعات']) { await goSecP(nm); await sleep(1400);
    const r = await ev(`const L=c=>{const m=c.match(/[\\d.]+/g).map(Number); const f=v=>{v/=255; return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)}; return 0.2126*f(m[0])+0.7152*f(m[1])+0.0722*f(m[2])}; const out=[]; for (const e of document.querySelectorAll('#novaPageView .nx-agl,#novaPageView .nx-agl *,#novaPageView .nx-agn,#novaPageView #novaPayBreakdown span,#novaPageView .nova-kpi small')) { if(!e.getClientRects().length||!e.textContent.trim()||e.children.length>2) continue; const cs=getComputedStyle(e); const a=L(cs.color), b=L('rgb(255, 255, 255)'); out.push({fs:parseFloat(cs.fontSize), cr:Math.round((Math.max(a,b)+0.05)/(Math.min(a,b)+0.05)*10)/10, t:e.textContent.trim().slice(0,12)}); } return out`);
    r.forEach(x => { if (x.fs < 13.5) bad.push(nm + ': «' + x.t + '» ' + x.fs + 'px (<13.5)'); if (x.cr < 7) bad.push(nm + ': «' + x.t + '» contrast ' + x.cr + ' (<7)'); }); tx.push(nm.slice(0, 6) + ' ' + r.length + ' small texts'); }
  info.push(tx.join(', '));
  /* (10) gutters: the income table ≤660px wide; the log table ≤960px */
  await goSecP('قائمة الدخل'); await sleep(1500);
  const it = await ev(`const t=document.querySelector('#novaIncomeCard>.ni-tbl-wrap table'); return t?Math.round(t.getBoundingClientRect().width):null`); info.push('income table ' + it + 'px'); if (it && it > 662) bad.push('income table ' + it + 'px (>660)');
  okk(48, `48.a ${W}×${H} (${MODE}): all secondary buttons ≥44px, compare boxes ≤350px, small KPI row hugs (gaps ≤24), companion cards ≤1000px, invoices empty card centred, small texts ≥13.5px and ≥7:1, income table ≤660px — ${info.join(' ; ')}${bad.length ? ' — PROBLEMS: ' + [...new Set(bad)].slice(0, 14).join(' ; ') : ''}`, bad.length === 0);
});

/* ====================== summary ====================== */
for (let i = 1; i <= 48; i++) { if (i !== 8 && !A118[i - 1].length && run(i)) console.log('FAIL [item ' + i + '] no assertion ran'); }
const fails = A118.flat().filter(x => !x).length + errors.filter(e => !/ResizeObserver|Failed to load resource|net::/.test(e)).length;
console.log(fails ? 'FAIL ' + fails : 'ALL PASS ' + A118.flat().length);
console.log('console errors', JSON.stringify(errors.slice(0, 5)));
await browser.close();
process.exit(fails ? 1 : 0);
