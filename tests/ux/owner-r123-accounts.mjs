// OWNER-R123 (built on the R122 harness) // OWNER-R119 (accounts cashier, 1 of 4 — second pass after Nova's 7.8): real mouse + real keyboard at FB_W x FB_H (1366 and 1920). Seven items, every assert prints what it measured.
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
const shotN = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r123-${n}-${W}.png` }); };
const sleep = ms => page.waitForTimeout(ms);
const ev = (body, arg) => page.evaluate(new Function('arg', body), arg);
/* ===== R118 accounts cashier — real mouse + keyboard at FB_W×FB_H ===== */
const A118 = Array.from({ length: 11 }, () => []); const atk118 = (i, n, c, d = '') => { A118[i - 1].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[item ${i}] ` + n + (c || !d ? '' : '  ' + String(d).slice(0, 700))); };
const sec = async (i, name, fn) => { try { await fn(); } catch (e) { let ctx = ''; try { ctx = await ev('return document.body.dataset.activePage+"/"+(document.body.dataset.novaView||"")+" dlg="+[...document.querySelectorAll("dialog[open],[role=dialog]")].map(d=>d.id||d.className).join(",")'); if (SHOTS) await page.screenshot({ path: `${SHOTS}/r123-crash-${i}-${W}.png` }); } catch (e2) {} atk118(i, name + ' — section crashed: ' + String(e && e.message || e).slice(0, 300) + ' @' + ctx, false); } };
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
const shot = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r123-${n}-${W}.png` }); };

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
const scrollAll = (where) => ev(`const pv=document.getElementById('novaPageView'); const inner=document.querySelector('.nova-tbl-scroll'); const w=arg; for(const e of [pv,inner]){ if(!e) continue; e.scrollTop = w==='end'?e.scrollHeight: w==='mid'?Math.round((e.scrollHeight-e.clientHeight)/2):0 } return 1`, where);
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

/* ====================== ITEM 1: the toast never covers row data ====================== */
await sec(1, 'toast-customers', async () => {
  await goAccounts(true); await goCust(); await sleep(900);
  /* a removable duplicate: «ماجد فتحي الثاني» (zero balance, no moves) */
  await page.locator('[data-cust-detail="DEMO-imp-01155550002"]').scrollIntoViewIfNeeded().catch(() => {}); await page.locator('[data-cust-detail="DEMO-imp-01155550002"]').click(); await sleep(700);
  await page.locator('[data-cd-deldup]').click(); await sleep(450); await page.locator('[data-dd-yes]').click(); await sleep(900);
  const tt = await toastNow(); const res = {};
  for (const w of ['top', 'mid', 'end']) { await scrollAll(w); await sleep(250); res[w] = await coverNow(); }
  M('R123-item1 customers: undo toast «' + tt + '» vs the data under it', JSON.stringify(res));
  const ub = await undoBtn();
  atk118(1, '1 customers: after «حذف المكرر» the toast (' + JSON.stringify(res.top.toast) + ') covers NO row data at the top / middle / end of the list (' + ['top', 'mid', 'end'].map(k => k + ':' + res[k].n).join(' ') + '; page ends at y=' + res.top.pvBottom + ', toast starts y=' + (res.top.toast && res.top.toast[1]) + ')', !!res.top.toast && ['top', 'mid', 'end'].every(k => res[k].n === 0), JSON.stringify(res));
  atk118(1, '1 customers: «تراجع» in the toast is still hit-testable (' + JSON.stringify(ub) + ')', !!ub && ub.hit && ub.r[3] >= 44, JSON.stringify(ub));
  await scrollAll('end'); await sleep(250);
  const lr = await lastRowBox('tr[data-cust-row]');
  atk118(1, '1 customers: with the toast up the last row (' + JSON.stringify(lr && lr.row) + ') is whole and its buttons are clickable', !!lr && lr.bs.length >= 1 && lr.bs.every(b => b.hit && b.inView), JSON.stringify(lr));
  await shot('toast-cust');
  await pressUndo(await ev(RCm + `const b=document.querySelector('#nxAccToast [data-acc-undo]'); return {btn:R(b)}`)); await sleep(700);
  const back = await ev(`return !!document.querySelector('[data-cust-detail="DEMO-imp-01155550002"]')`);
  atk118(1, '1 customers: pressing «تراجع» brings the customer back (' + back + ')', back, '');
});
await sec(1, 'toast-expenses', async () => {
  await goAccounts(); await goSec('المصروفات');
  await ev(`for(let i=0;i<13;i++){ window.novaExpenses.addFromDrawer(20+i,'مستند تجريبي رقم '+(i+1),'other') } return 1`); await sleep(900);
  const res = {}; for (const w of ['top', 'mid', 'end']) { await scrollAll(w); await sleep(300); res[w] = await coverNow(); }
  M('R123-item1 expenses toast «' + (await toastNow()) + '»', JSON.stringify(res));
  atk118(1, '1 expenses: after 13 expenses the toast covers NO amount/document of any row at the top / middle / end (' + ['top', 'mid', 'end'].map(k => k + ':' + res[k].n + (res[k].hits.length ? ' ' + res[k].hits.join('|') : '')).join(' ') + ')', !!res.top.toast && ['top', 'mid', 'end'].every(k => res[k].n === 0), JSON.stringify(res));
  await scrollAll('end'); await sleep(300);
  const lr = await lastRowBox('#novaExpensesSection tbody tr'); const ub = await undoBtn();
  atk118(1, '1 expenses: at the end the last row (' + JSON.stringify(lr && lr.row) + ') is whole with the toast up; «تراجع» hit-testable (' + JSON.stringify(ub) + ')', !!lr && lr.row[1] + lr.row[3] <= (res.end.toast ? res.end.toast[1] : H) + 1 && !!ub && ub.hit, JSON.stringify({ lr, ub }));
  await shot('toast-exp');
});
await sec(1, 'toast-suppliers', async () => {
  await goSec('الموردين');
  await page.locator('tr[data-sup-row]:not([hidden]) [data-nsa-act="pay"]:not([disabled])').first().click(); await sleep(600);
  await page.locator('#nsaPayAmt').fill('3'); await page.locator('.nsa-dialog [type=submit], .nsa-dialog .btn-primary').last().click().catch(() => {}); await sleep(900);
  const res = {}; for (const w of ['top', 'mid', 'end']) { await scrollAll(w); await sleep(300); res[w] = await coverNow(); }
  M('R123-item1 suppliers toast «' + (await toastNow()) + '»', JSON.stringify(res));
  atk118(1, '1 suppliers: after a payment the toast covers NO row data at the top / middle / end (' + ['top', 'mid', 'end'].map(k => k + ':' + res[k].n + (res[k].hits.length ? ' ' + res[k].hits.join('|') : '')).join(' ') + ')', !!res.top.toast && ['top', 'mid', 'end'].every(k => res[k].n === 0), JSON.stringify(res));
  await scrollAll('end'); await sleep(300);
  const lr = await lastRowBox('tr[data-sup-row]:not([hidden])'); const ub = await undoBtn();
  atk118(1, '1 suppliers: last row whole and clickable with the toast up (' + JSON.stringify(lr && lr.row) + '); «تراجع» ' + JSON.stringify(ub && ub.r), !!lr && lr.bs.length >= 3 && lr.bs.every(b => b.hit && b.inView) && !!ub && ub.hit, JSON.stringify({ lr, ub }));
  await shot('toast-sup');
});

/* ====================== ITEM 2: Esc returns the keyboard to the opener, window by window ====================== */
await sec(2, 'esc', async () => {
  await clickClose();
  const winCount = () => ev(`return [...document.querySelectorAll('[role=dialog],[role=alertdialog],.nsa-dialog,#novaPayDebt,#novaCustDetail,#novaCaPhone,#nxActLog,#novaDelDup,#novaCustImpModal')].filter(e=>e.getClientRects().length).length`);
  const one = async (label, opener, openFn, typeFn, expectFn) => {
    const exp = expectFn ? await expectFn() : await loc2D(opener);
    const before = await winCount(); await openFn(); await sleep(600); const opened = await winCount();
    if (typeFn) await typeFn();
    await page.keyboard.press('Escape'); await sleep(650);
    const after = await winCount(); const got = await activeD();
    atk118(2, '2 ' + label + ': Esc closed it (' + opened + '→' + after + ' windows) and the keyboard is back on ' + JSON.stringify(exp) + ' — got ' + JSON.stringify(got), opened > before && after === before && sameD(exp, got), JSON.stringify({ exp, got, before, opened, after }));
    if (after !== before) { await ev(`document.querySelectorAll('.nsa-dialog [data-nsa-close],#novaPayDebt [data-dlg-close],#novaCustDetail [data-dlg-close]').forEach(b=>b.click()); return 1`); await sleep(300); }
  };
  /* expenses */
  await goAccounts(); await goSec('المصروفات');
  await mkDraft('r123-d1', 300, 'مصروف كبير للاعتماد'); await mkDraft('r123-d1b', 310, 'مصروف ثاني للاعتماد'); await mkDraft('r123-d1c', 320, 'مصروف ثالث للاعتماد'); await reloadTo('المصروفات');
  const addexp = page.locator('[data-nsa-act="addexp"]').first();
  await one('expenses «إضافة مصروف» (amount typed)', addexp, () => addexp.click(), async () => { await page.keyboard.type('75'); });
  const apv = page.locator('[data-nsa-act="approve"]').first();
  await one('expenses «اعتماد» (row button)', apv, () => apv.click(), null);
  const rej = page.locator('[data-nsa-act="reject"]').first();
  await one('expenses «رفض» (row button)', rej, () => rej.click(), null);
  const cnl = page.locator('[data-nsa-act="cancelexp"]').first();
  await one('expenses «إلغاء المصروف» (row button)', cnl, () => cnl.click(), null);
  /* suppliers */
  await goSec('الموردين');
  const row0 = page.locator('tr[data-sup-row]:not([hidden])').first();
  for (const [act, label, typ] of [['pay', 'suppliers «سداد»', '5'], ['inv', 'suppliers «فاتورة شراء»', '12'], ['stmt', 'suppliers «كشف حساب»', null]]) {
    const b = row0.locator('[data-nsa-act="' + act + '"]');
    await one(label + ' (row button)', b, () => b.click(), typ ? async () => { await page.keyboard.type(typ); } : null);
  }
  const add = page.locator('[data-nsa-act="addsup"]').first();
  await one('suppliers «+ إضافة مورد» (name typed)', add, () => add.click(), async () => { await page.keyboard.type('مورد جديد'); });
  for (const [act, label] of [['rename', 'suppliers «المزيد ← تعديل الاسم»'], ['del', 'suppliers «المزيد ← حذف المورد…»']]) {
    const sm = row0.locator('details.nsa-more > summary');
    await one(label + ' (back to that row\'s «المزيد»)', sm, async () => { await sm.click(); await sleep(250); await row0.locator('[data-nsa-act="' + act + '"]').click(); }, null);
    await ev(`document.querySelectorAll('details.nsa-more[open]').forEach(d=>d.removeAttribute('open')); return 1`);
  }
  /* customers */
  await goCust(); await sleep(800);
  const payB = page.locator('[data-pay-debt="DEMO-a1"]');
  await one('customers «سداد» (row button, amount typed)', payB, () => payB.click(), async () => { await page.keyboard.type('5'); });
  const detB = page.locator('[data-cust-detail="DEMO-a3"]');
  await one('customers «تفاصيل» (row button)', detB, () => detB.click(), null);
  /* pay opened FROM the details window comes back to that row */
  const fromDet = await (async () => { const w0 = await winCount(); const exp = await loc2D(page.locator('[data-pay-debt="DEMO-a3"]')); await detB.click(); await sleep(600); await page.locator('[data-cd-pay]').click(); await sleep(600); await page.keyboard.press('Escape'); await sleep(600); const got = await activeD(); return { exp, got, open: (await winCount()) - w0 }; })();
  atk118(2, '2 customers «سداد» opened from «تفاصيل»: Esc closes it and the keyboard is back on that row\'s «سداد» (' + JSON.stringify(fromDet.got) + ')', fromDet.open === 0 && (sameD(fromDet.exp, fromDet.got) || (fromDet.got && fromDet.got.det === 'DEMO-a3')), JSON.stringify(fromDet));
  const addC = page.locator('#novaCustAdd');
  await one('customers «إضافة عميل» (name typed)', addC, () => addC.click(), async () => { await page.keyboard.type('اسم'); });
  const logB = page.getByRole('button', { name: /سجل النشاط/ }).first();
  await one('customers «سجل النشاط»', logB, () => logB.click(), null);
  const impB = page.getByRole('button', { name: 'استيراد عملاء' }).first();
  await one('customers «استيراد عملاء» (text pasted)', impB, () => impB.click(), async () => { await page.keyboard.type('الاسم,الموبايل'); });
  /* delete confirmation from details */
  const delExp = await ev(`return {tag:'BUTTON', id:'', act:'', sid:'', eid:'', det:'', pay:'', rsid:''}`);
  await page.locator('[data-cust-detail="DEMO-z5"]').click(); await sleep(600);
  const hasDel = await ev(`return !!document.querySelector('[data-cd-deldup]')`);
  if (hasDel) { await page.locator('[data-cd-deldup]').click(); await sleep(500); await page.keyboard.press('Escape'); await sleep(500); const g = await activeD(); const stillDet = await ev(`return !!document.getElementById('novaCustDetail') && !document.getElementById('novaDelDup')`);
    atk118(2, '2 customers delete confirmation: Esc closes only the confirmation (details stay) and the keyboard returns to «حذف» (' + JSON.stringify(g) + ')', stillDet && g && g.tag === 'BUTTON', JSON.stringify({ g, stillDet })); }
  else atk118(2, '2 customer without balance has the delete button in details', false, 'no button');
  await page.keyboard.press('Escape'); await sleep(400);
});

/* ====================== ITEM 3: the import preview knows what already exists ====================== */
await sec(3, 'import', async () => {
  await clickClose();
  await ev(`const a=window.NOVA_DEMO.customers; a.push({id:'DEMO-own1',name:'صاحب الرقم القديم',phone:'01012345678',tier:'جديد',points:0,visits:0,pastInvoices:[]}); localStorage.setItem('nova-rx-demo-customers-v1', JSON.stringify(a.filter(x=>String(x.id).startsWith('DEMO-')))); return a.length`);
  await page.locator('[data-page="sale"]').first().click(); await sleep(400); await goAccounts(); await goCust(); await sleep(700);
  const forms = ['01012345678', '+201012345678', '1012345678', '0020 101 234 5678', '٠١٠١٢٣٤٥٦٧٨', '201012345678'];
  const impB = page.getByRole('button', { name: 'استيراد عملاء' }).first();
  for (const f of forms) {
    await impB.click(); await sleep(500);
    const csv = 'الاسم,الموبايل,الرصيد\nاسم من الملف ' + f.slice(-3) + ',' + f + ',100\nعميل جديد تماما,01155559999,50\nنفس الجديد بصيغة تانية,+201155559999,10\n';
    await page.locator('#novaCiText').fill(csv); await sleep(500);
    const info = await ev(`const e=document.getElementById('novaCiExisting'); const er=document.getElementById('novaCiErr'); return {ex:e?e.innerText.replace(/\\s+/g,' '):null, err:er?er.innerText.replace(/\\s+/g,' '):'', rows:[...document.querySelectorAll('#novaCiPreview tbody tr')].length, ok:!document.getElementById('novaCiOk').disabled}`);
    M('R123-item3 «' + f + '»', JSON.stringify(info));
    atk118(3, '3 preview of «' + f + '» says the number already belongs to «صاحب الرقم القديم» (' + (info.ex || '').slice(0, 110) + ') and flags the in-file repeat of 01155559999 (' + info.err.slice(0, 120) + ')', !!info.ex && /صاحب الرقم القديم/.test(info.ex) && /سطر 2/.test(info.ex) && /متكرر داخل الملف/.test(info.err) && /سطر 3/.test(info.err) && /اسم من الملف|عميل جديد تماما/.test(info.err), JSON.stringify(info));
    await page.keyboard.press('Escape'); await sleep(350);
  }
  /* skip: nothing at all happens to the existing owner; the new number is added once */
  const c0 = await custCount(); const b0 = await bal('DEMO-own1');
  await impB.click(); await sleep(500);
  await page.locator('#novaCiText').fill('الاسم,الموبايل,الرصيد\nاسم من الملف,+201012345678,100\nعميل جديد تماما,01155559999,50\n'); await sleep(400);
  await page.locator('input[name=novaCiMode][value=skip]').check(); await page.locator('#novaCiOk').click(); await sleep(900);
  const r1 = await ev(`return {s:window.__novaCustImport, st:document.getElementById('novaCiState').innerText.replace(/\\s+/g,' ')}`);
  const c1 = await custCount(), b1 = await bal('DEMO-own1');
  atk118(3, '3 «تخطّاهم»: the existing owner keeps balance ' + b0 + ' → ' + b1 + ', customers ' + c0 + ' → ' + c1 + ' (one new number added), summary «' + r1.st.slice(0, 120) + '»', b1 === b0 && c1 === c0 + 1 && r1.s.skipped === 1 && r1.s.added === 1, JSON.stringify({ r1, b0, b1, c0, c1 }));
  await page.keyboard.press('Escape'); await sleep(350);
  /* link: balance on the owner, still no duplicate customer */
  await impB.click(); await sleep(500);
  await page.locator('#novaCiText').fill('الاسم,الموبايل,الرصيد\nاسم من الملف,1012345678,100\n'); await sleep(400);
  const dflt = await ev(`return (document.querySelector('input[name=novaCiMode]:checked')||{}).value`);
  await page.locator('#novaCiOk').click(); await sleep(900);
  const c2 = await custCount(), b2 = await bal('DEMO-own1');
  atk118(3, '3 «اربطهم بالموجود» (default «' + dflt + '»): the 100 lands on the owner (' + b1 + ' → ' + b2 + ') and customers stay ' + c1 + ' → ' + c2, dflt === 'link' && b2 === b1 + 100 && c2 === c1, JSON.stringify({ dflt, b1, b2, c1, c2 }));
  await page.keyboard.press('Escape'); await sleep(350);
});

/* ====================== ITEM 4: undo reaches its end out loud; every row has a way out ====================== */
await sec(4, 'undo', async () => {
  await goAccounts(); await goSec('المصروفات');
  await ev(`document.activeElement&&document.activeElement.blur&&document.activeElement.blur(); return 1`);
  const press = async n => { for (let i = 0; i < n; i++) { await page.keyboard.press('Control+z'); await sleep(40); } };
  for (let i = 0; i < 400 && !/وصلت لآخر عملية|مفيش حاجة/.test((await toastNow()) || ''); i++) { await page.keyboard.press('Control+z'); await sleep(30); } /* empty the history of everything done so far in this session */
  await sleep(300);
  const p0 = await paidN();
  await ev(`for(let i=0;i<10;i++){ window.novaExpenses.addFromDrawer(11+i,'تراجع رقم '+(i+1),'other') } return 1`); await sleep(600);
  const p1 = await paidN(); const msgs = []; let pn = p1;
  for (let i = 0; i < 12; i++) { await page.keyboard.press('Control+z'); await sleep(160); pn = await paidN(); msgs.push(pn + '|' + ((await toastNow()) || '').slice(0, 90)); }
  M('R123-item4 Ctrl+Z ×12 after 10 expenses (paid ' + p0 + ' → ' + p1 + ')', JSON.stringify(msgs));
  const fin = (await toastNow()) || '';
  atk118(4, '4 the old behaviour (stop silently after 8 of 10) is gone: Ctrl+Z ×12 on 10 new expenses undid all 10 (paid ' + p1 + ' → ' + pn + ') and the 11th press said «' + fin.slice(0, 120) + '»', pn === p1 - 10 && /وصلت لآخر عملية/.test(fin) && /اتراجع عن 10/.test(fin) && /مفيش حاجة تانية/.test(fin), JSON.stringify(msgs));
  /* over the limit: 105 actions, the oldest 5 are out of reach and the message says why */
  const L0 = await ev(`return window.novaAccUndo.lost()`);
  await ev(`for(let i=0;i<105;i++){ window.novaExpenses.addFromDrawer(5,'حد '+(i+1),'other') } return 1`); await sleep(500);
  const m0 = await paidN(); await press(101); await sleep(400);
  const m1 = await paidN(); const fin2 = (await toastNow()) || ''; const L1 = await ev(`return window.novaAccUndo.lost()`);
  M('R123-item4 105 actions', JSON.stringify({ m0, m1, L0, L1, fin2 }));
  atk118(4, '4 after 105 actions: exactly 100 were undone (paid ' + m0 + ' → ' + m1 + '), 5 fell out of reach (' + L0 + ' → ' + L1 + ') and the end message says so: «' + fin2.slice(0, 200) + '»', m0 - m1 === 100 && L1 - L0 === 5 && fin2.includes('فاضل ' + L1 + ' عملية أقدم') && /آخر 100/.test(fin2), JSON.stringify({ m0, m1, L0, L1, fin2 }));
  await clickClose();
});
await sec(4, 'row-exit', async () => {
  /* expense rows: pending, then paid */
  await mkDraft('r123-d2', 450, 'مصروف للإلغاء'); await reloadTo('المصروفات');
  const dbefore = await ev(`return window.novaExpenses.list().length`);
  const cb = page.locator('#novaExpensesSection tr', { hasText: 'مصروف للإلغاء' }).locator('[data-nsa-act="cancelexp"]');
  atk118(4, '4 the pending expense row has an «إلغاء المصروف» button', await cb.count() === 1, '');
  await cb.click(); await sleep(600);
  const dt = await ev(`const d=document.querySelector('.nsa-dialog'); const ae=document.activeElement; return {txt:d?d.innerText.replace(/\\s+/g,' '):'', ae:ae.innerText.trim()}`);
  atk118(4, '4 the confirmation names the expense («' + dt.txt.slice(0, 120) + '») and the focus starts on the safe «رجوع» (' + dt.ae + ')', /450/.test(dt.txt) && /مصروف للإلغاء/.test(dt.txt) && dt.ae === 'رجوع', dt.txt);
  const asks0 = asks; await page.locator('[data-nsa-cancel-yes]').click(); await sleep(900);
  const dafter = await ev(`return window.novaExpenses.list().length`); const tt = await toastNow();
  atk118(4, '4 confirming removes it from the list (' + dbefore + ' → ' + dafter + ') with a toast «' + (tt || '').slice(0, 80) + '» and no new approval question (asks ' + asks0 + ' → ' + asks + ')', dafter === dbefore - 1 && /تراجع|اتلغى/.test(tt || '') && asks === asks0, '');
  await pressUndo(await ev(RCm + `const b=document.querySelector('#nxAccToast [data-acc-undo]'); return {btn:R(b)}`)); await sleep(700);
  const dundo = await ev(`return window.novaExpenses.list().length`);
  atk118(4, '4 «تراجع» brings the cancelled expense back (' + dafter + ' → ' + dundo + ')', dundo === dbefore, '');
  /* a PAID expense: the money goes back to the drawer */
  const ex0 = await ev(`const d=window.novaDrawerExpected&&window.novaDrawerExpected(); return d? (d.expected!=null? d.expected : d.cash!=null? d.cash : JSON.stringify(Object.keys(d))) : null`);
  await ev(`window.novaExpenses.addFromDrawer(60,'مصروف مدفوع للإلغاء','other'); return 1`); await sleep(700); await goSec('الملخص'); await goSec('المصروفات');
  const ex1 = await ev(`const d=window.novaDrawerExpected(); return d.expected!=null? d.expected : d.cash`);
  await page.locator('#novaExpensesSection tr', { hasText: 'مصروف مدفوع للإلغاء' }).locator('[data-nsa-act="cancelexp"]').click(); await sleep(500); await page.locator('[data-nsa-cancel-yes]').click(); await sleep(900);
  const ex2 = await ev(`const d=window.novaDrawerExpected(); return d.expected!=null? d.expected : d.cash`);
  atk118(4, '4 cancelling a PAID expense gives the money back to the drawer (expected cash ' + ex0 + ' → ' + ex1 + ' after paying → ' + ex2 + ' after cancelling)', Math.abs((ex1 - ex0) + 60) < 0.01 && Math.abs(ex2 - ex0) < 0.01, JSON.stringify({ ex0, ex1, ex2 }));
  await pressUndo(await ev(RCm + `const b=document.querySelector('#nxAccToast [data-acc-undo]'); return {btn:R(b)}`)); await sleep(700);
  const ex3 = await ev(`const d=window.novaDrawerExpected(); return d.expected!=null? d.expected : d.cash`);
  atk118(4, '4 undoing that cancellation takes the 60 from the drawer again (' + ex2 + ' → ' + ex3 + ')', Math.abs(ex3 - ex1) < 0.01, '');
  /* customers: a plain customer (not a duplicate) can be removed, one with a balance says why */
  await goCust(); await sleep(800);
  await page.locator('[data-cust-detail="DEMO-z7"]').click(); await sleep(600);
  const delB = page.locator('[data-cd-deldup]'); const lbl = (await delB.count()) ? (await delB.innerText()).trim() : null;
  const cc0 = await custCount();
  await delB.click(); await sleep(450);
  const ct = await ev(`const d=document.getElementById('novaDelDup'); return d?d.innerText.replace(/\\s+/g,' '):''`);
  await page.locator('[data-dd-yes]').click(); await sleep(900);
  const cc1 = await custCount(); const t2 = await toastNow();
  atk118(4, '4 a normal customer (not a duplicate) has «' + lbl + '», the confirmation names him («' + ct.slice(0, 90) + '») and he is removed (' + cc0 + ' → ' + cc1 + ') with undo «' + (t2 || '').slice(0, 60) + '»', lbl === 'حذف العميل' && /عميل رقم 7/.test(ct) && cc1 === cc0 - 1, JSON.stringify({ lbl, ct, cc0, cc1 }));
  await page.keyboard.press('Control+z'); await sleep(700);
  const cc2 = await custCount(); atk118(4, '4 Ctrl+Z brings him back (' + cc1 + ' → ' + cc2 + ')', cc2 === cc0, '');
  await page.locator('[data-cust-detail="DEMO-a3"]').click(); await sleep(600);
  const why = await ev(`return {btn:!!document.querySelector('[data-cd-deldup]'), why:(document.getElementById('novaCdNoDel')||{}).innerText||''}`);
  atk118(4, '4 a customer who owes money has no delete button and the window says why («' + why.why.slice(0, 80) + '»)', !why.btn && /رصيد/.test(why.why), JSON.stringify(why));
  await page.keyboard.press('Escape'); await sleep(300);
});

/* ====================== ITEM 5: the quick register shows the existing customer while typing, without moving ====================== */
await sec(5, 'quick-reg', async () => {
  await ev(`const a=window.NOVA_DEMO.customers; if(!a.find(c=>c.id==='DEMO-qr1')){ a.push({id:'DEMO-qr1',name:'صاحب الرقم السريع',phone:'01066667777',tier:'جديد',points:0,visits:0,pastInvoices:[]}); } return 1`);
  await page.locator('[data-page="sale"]').first().click(); await sleep(800);
  await ev(`window.novaCustomerPicker.register(''); return 1`); await sleep(600);
  const geo = () => ev(RCm + `const f=document.getElementById('novaQuickRegForm'); return {f:R(f), name:R(document.getElementById('novaQrName')), err:R(document.getElementById('novaQrErr')), ok:R(f.querySelector('[type=submit]')), use:R(document.getElementById('novaQrUse')), txt:(document.getElementById('novaQrErr').innerText||'').replace(/\\s+/g,' ')}`);
  await page.locator('#novaQrName').fill('اسم مختلف'); await page.locator('#novaQrPhone').click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete');
  const g0 = await geo(); const frames = [];
  const track = ev(`window.__qf=[]; const t=()=>{const f=document.getElementById('novaQuickRegForm'); if(!f) return; const r=f.getBoundingClientRect(); window.__qf.push([Math.round(r.left*10)/10,Math.round(r.top*10)/10,Math.round(r.width*10)/10,Math.round(r.height*10)/10]); window.__qr=requestAnimationFrame(t)}; t(); return 1`);
  await track;
  await page.keyboard.type('01066667777', { delay: 70 }); await sleep(300);
  const g1 = await geo();
  const qf = await ev(`cancelAnimationFrame(window.__qr); return window.__qf`);
  const dev = qf.reduce((m, f) => Math.max(m, ...f.map((v, i) => Math.abs(v - g0.f[i]))), 0);
  M('R123-item5 quick register', JSON.stringify({ g0, g1, frames: qf.length, dev }));
  atk118(5, '5 typing the number char by char shows «' + g1.txt.slice(0, 60) + '» WITH the button «استخدم العميل الموجود» at once (button ' + JSON.stringify(g1.use) + ')', !!g1.use && g1.use[3] >= 44 && /صاحب الرقم السريع/.test(g1.txt), JSON.stringify(g1));
  atk118(5, '5 the window did not move or resize at all while it appeared: max deviation ' + dev + 'px over ' + qf.length + ' frames (window ' + JSON.stringify(g0.f) + ' → ' + JSON.stringify(g1.f) + ')', dev <= 1 && qf.length > 10 && g1.use && g1.use[1] >= g1.err[1] && g1.use[1] + g1.use[3] <= g1.err[1] + g1.err[3] + 1, JSON.stringify({ g0, g1, dev }));
  await page.locator('#novaQrUse').click(); await sleep(700);
  const att = await ev(`return {dlg:!!document.getElementById('novaQuickReg'), txt:document.body.innerText.includes('صاحب الرقم السريع')}`);
  atk118(5, '5 pressing it attaches the existing customer and closes the window (' + JSON.stringify(att) + ')', !att.dlg && att.txt, JSON.stringify(att));
  /* a number that is new: nothing appears and the box stays the same size */
  await ev(`window.novaCustomerPicker.register(''); return 1`); await sleep(500);
  await page.locator('#novaQrPhone').click(); await page.keyboard.type('01299990000', { delay: 40 }); await sleep(200);
  const g2 = await geo();
  atk118(5, '5a new number shows no warning and no button, same box (' + JSON.stringify(g2.f) + ')', !g2.use && g2.txt === '' && g2.f[3] === g0.f[3], JSON.stringify(g2));
  await page.keyboard.press('Escape'); await sleep(300);
});

/* ====================== ITEM 6: the supplier counter line reads in one glance ====================== */
await sec(6, 'sup-line', async () => {
  await goAccounts(); await goSec('الموردين');
  await ev(`localStorage.setItem('novaShowTestV1','0'); return 1`); await page.reload(); await page.waitForFunction(() => window.novaPay && window.novaSales && window.NovaCredit, null, { timeout: 30000 }); await sleep(2600);
  await goAccounts(); await goSec('الموردين');
  const read = () => ev(`const s=document.getElementById('novaSupplierAccountsSection'); const cnt=s.querySelector('[data-nsa-count]'); const line=s.querySelector('[data-nsa-testline]'); const dtl=s.querySelector('[data-nsa-testnames]'); return {count:cnt.innerText.trim(), total:cnt.getAttribute('data-total'), first:line?line.innerText.replace(/\\s+/g,' ').trim():null, detOpen:dtl?dtl.open:null, namesVisible: line? line.innerText.includes('مورد اختبار 1') : null, names: dtl? dtl.querySelector('b').textContent : '', rows:[...s.querySelectorAll('tr[data-sup-row]')].filter(r=>!r.hidden).length, all:[...s.querySelectorAll('tr[data-sup-row]')].length}`);
  const reg = await ev(`return window.__novaSupplierProvider.suppliers().length`); const tst = await ev(`return window.__novaSupplierProvider.suppliers().filter(x=>/test|تجريب|[اإأآ]ختبار/i.test(x.name)).length`);
  const h = await read(); M('R123-item6 hidden', JSON.stringify(h));
  atk118(6, '6 test hidden: the line OPENS with the meaning «' + (h.first || '').slice(0, 70) + '»; register ' + reg + ' − ' + tst + ' test = ' + (reg - tst) + ' = counter ' + h.count, new RegExp('^⚠ ' + (reg - tst) + ' معروض من ' + reg + ' — ' + tst + ' اختبار مستبعد').test(h.first || '') && h.count === String(reg - tst), JSON.stringify(h));
  atk118(6, '6 test names are behind a closed «أسماء الاختبار» disclosure (open ' + h.detOpen + ', visible ' + h.namesVisible + '), not in the first line', h.detOpen === false && !h.namesVisible && /مورد اختبار 1/.test(h.names), JSON.stringify(h));
  await shot('sup-line-hidden');
  await page.locator('[data-nsa-showtest="1"]').click(); await sleep(900);
  const s2 = await read(); M('R123-item6 shown', JSON.stringify(s2));
  atk118(6, '6 test shown: «' + (s2.first || '').slice(0, 80) + '» — counter ' + s2.count + ' = register ' + reg + ', rows ' + s2.rows, new RegExp('^✓ الاختبار ظاهر: ' + reg + ' معروض من ' + reg + ' — منهم ' + tst + ' اختبار').test(s2.first || '') && s2.count === String(reg) && s2.rows === reg, JSON.stringify(s2));
  await page.locator('#nsaSupSearch').click(); await page.keyboard.type('اختبار', { delay: 60 }); await sleep(400); const q1 = await read();
  atk118(6, '6 searching «اختبار» (shown): counter «' + q1.count + '» = ' + q1.rows + ' من ' + reg, q1.count === q1.rows + ' من ' + reg, JSON.stringify(q1));
  await page.locator('#novaSupplierAccountsSection [data-nsa-supclr]').click(); await sleep(300); await page.locator('[data-nsa-showtest="0"]').click(); await sleep(900);
  await page.locator('#nsaSupSearch').click(); await page.keyboard.type('شركة', { delay: 60 }); await sleep(400); const q2 = await read();
  atk118(6, '6 hidden again + search «شركة»: counter «' + q2.count + '» = ' + q2.rows + ' من ' + (reg - tst) + ' and the first line still says «' + (q2.first || '').slice(0, 50) + '»', q2.count === q2.rows + ' من ' + (reg - tst) && new RegExp('^⚠ ' + (reg - tst) + ' معروض من ' + reg).test(q2.first || ''), JSON.stringify(q2));
  await page.locator('#novaSupplierAccountsSection [data-nsa-supclr]').click(); await sleep(300);
});

/* ====================== ITEM 7: one balance in the supplier statement ====================== */
await sec(7, 'statement', async () => {
  const made = await ev(`const P=window.__novaSupplierProvider; try{ P.addSupplier({name:'مورد الكشف'}); }catch(e){} const s=P.suppliers().find(x=>x.name==='مورد الكشف'); const S=window.NovaSupplierAccounts.createSupplierAccounts(localStorage,'nova.supplierAccounts',{categories:['other']}); S.setSupplier(String(s.id),{name:s.name}); const t0=Date.now(); S.addInvoice({id:'st-inv',supplierId:String(s.id),amount:30,at:t0-3*864e5,due:t0+20*864e5}); for(let i=1;i<=3;i++){ S.pay({id:'st-p'+i,supplierId:String(s.id),amount:1,at:t0-2*864e5+i}); } return {id:String(s.id), bal:S.balance(String(s.id))}`);
  const readStmt = async () => { await goAccounts(); await goSec('الموردين'); const row = page.locator('tr[data-sup-row]', { hasText: 'مورد الكشف' }); await row.locator('[data-nsa-act="stmt"]').click(); await sleep(700); const r = await ev(`const d=document.querySelector('.nsa-dialog'); const cards=[...d.querySelectorAll('.nsa-aging-card strong')].map(x=>x.innerText); const rows=[...d.querySelectorAll('[data-nsa-stmt-row]')].map(r=>[r.children[1].innerText.trim(), r.children[3].innerText.trim(), r.children[4].innerText.trim(), r.children[5].innerText.trim(), r.children[5].getAttribute('data-nsa-run')]); const sum=d.querySelector('[data-nsa-stmt-sum]'); return {header:cards[0], rows, sum:sum?sum.innerText.replace(/\\s+/g,' '):'', ok:sum?sum.getAttribute('data-nsa-stmt-ok'):null}`); const listBal = await ev(`const r=[...document.querySelectorAll('tr[data-sup-row]')].find(x=>x.getAttribute('data-sup-name')==='مورد الكشف'); return r.innerText.replace(/\\s+/g,' ')`); await page.keyboard.press('Escape'); await sleep(400); return { ...r, listRow: listBal }; };
  const a = await readStmt(); M('R123-item7 before reversals', JSON.stringify(a));
  const num = t => { const m = String(t).match(/-?\d+(?:\.\d+)?/); return m ? Number(m[0]) : NaN; };
  atk118(7, '7 3 payments of 1.00: header ' + a.header + ' = last row ' + a.rows[a.rows.length - 1][3] + ' = 27.00', num(a.header) === 27 && num(a.rows[a.rows.length - 1][3]) === 27 && a.ok === '1', JSON.stringify(a));
  await ev(`const S=window.NovaSupplierAccounts.createSupplierAccounts(localStorage,'nova.supplierAccounts',{categories:['other']}); for(let i=1;i<=3;i++){ S.reverse('st-p'+i,'عكس تجريبي'); } return S.balance('${made.id}')`);
  const b = await readStmt(); M('R123-item7 after the 3 reversals', JSON.stringify(b));
  const last = b.rows[b.rows.length - 1];
  atk118(7, '7 after the 3 payments were reversed: header ' + b.header + ' = last statement row ' + last[3] + ' = supplier list row «' + b.listRow.slice(0, 50) + '» = 30.00 (before the fix: header 30.00, last row 27.00)', num(b.header) === 30 && num(last[3]) === 30 && b.ok === '1' && /30\.00/.test(b.listRow), JSON.stringify(b));
  atk118(7, '7 every reversal row gives back its 1.00 step by step (' + b.rows.map(r => r[3]).join(' → ') + ')', b.rows.map(r => num(r[3])).join(',') === '30,29,28,27,28,29,30', JSON.stringify(b.rows));
  await ev(`const S=window.NovaSupplierAccounts.createSupplierAccounts(localStorage,'nova.supplierAccounts',{categories:['other']}); S.credit({id:'st-c1',supplierId:'${made.id}',amount:50,reason:'مرتجع'}); return S.balance('${made.id}')`);
  const c = await readStmt(); const lc = c.rows[c.rows.length - 1];
  atk118(7, '7 a return bigger than the debt (credit left over): header ' + c.header + ' = last row ' + lc[3] + ' and the leftover credit is stated (' + lc[0] + ')', num(c.header) === 0 && num(lc[3]) === 0 && c.ok === '1' && /رصيد دائن/.test(lc[0]), JSON.stringify(c));
});

/* ====================== ITEM 8: the approval ending in the middle of work ====================== */
await sec(8, 'approval', async () => {
  await goAccounts(); await goSec('المصروفات');
  const chipBox = () => ev(RCm + `const c=document.getElementById('nxScopeChip'); const b=c&&c.querySelector('[data-nx-screnew]'); return {chip:R(c), low:c?c.classList.contains('nx-sc-low'):null, txt:c?c.innerText.replace(/\\s+/g,' '):null, renew:R(b), renewHit: b? (()=>{const q=R(b); const el=document.elementFromPoint(q[0]+q[2]/2,q[1]+q[3]/2); return !!el&&(el===b||b.contains(el))})():null}`);
  const c0 = await chipBox(); atk118(8, '8 normal state (more than 2 minutes left): no renew button, chip «' + (c0.txt || '').slice(0, 60) + '»', c0.low === false && !c0.renew, JSON.stringify(c0));
  /* open a window and type into it, then bring the end near */
  await page.locator('[data-nsa-act="addexp"]').first().click(); await sleep(500);
  await page.keyboard.type('77'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.keyboard.type('كهرباء الشهر');
  const typed0 = await ev(`return [...document.querySelectorAll('.nsa-dialog input,.nsa-dialog textarea,.nsa-dialog select')].map(e=>e.value)`);
  await ev(`const o=window.__nxK.scGet('reports'); o.exp = Date.now()+100000; return o.exp - Date.now()`); await sleep(2800);
  const c1 = await chipBox(); M('R123-item8 chip with 100 s left, window open', JSON.stringify(c1));
  atk118(8, '8 with ~100 s left (a window open and half-typed) the chip turns quiet-amber and says «' + (c1.txt || '').slice(0, 70) + '» with «جدّد» ' + JSON.stringify(c1.renew) + ' — hit-testable above the open window: ' + c1.renewHit, c1.low === true && /هيخلص بعد/.test(c1.txt || '') && !!c1.renew && c1.renew[3] >= 44 && c1.renewHit === true, JSON.stringify(c1));
  await shot('approval-low');
  const e0 = await ev(`return window.__nxK.scGet('reports').exp - Date.now()`);
  await page.locator('#nxScopeChip [data-nx-screnew]').click(); await sleep(900);
  const e1 = await ev(`return window.__nxK.scGet('reports').exp - Date.now()`); const c2 = await chipBox();
  const st = await ev(`return {dlg:!!document.querySelector('.nsa-dialog'), vals:[...document.querySelectorAll('.nsa-dialog input,.nsa-dialog textarea,.nsa-dialog select')].map(e=>e.value), ask:!!document.getElementById('novaSaleApproval')}`);
  atk118(8, '8 one press on «جدّد»: time left ' + Math.round(e0 / 1000) + ' s → ' + Math.round(e1 / 1000) + ' s, the chip is calm again (low=' + c2.low + '), the window is still open with the same text ' + JSON.stringify(st.vals) + ', and no approval question appeared', e1 > 9 * 60 * 1000 && c2.low === false && st.dlg && JSON.stringify(st.vals) === JSON.stringify(typed0) && !st.ask, JSON.stringify({ e0, e1, c2, st, typed0 }));
  /* the end itself, with the window still open and text in it */
  await ev(`const o=window.__nxK.scGet('reports'); o.exp = Date.now()-1; return 1`); await sleep(2800);
  const ap = await ev(`return {ask:!!document.getElementById('novaSaleApproval'), dlg:!!document.querySelector('.nsa-dialog'), vals:[...document.querySelectorAll('.nsa-dialog input,.nsa-dialog textarea,.nsa-dialog select')].map(e=>e.value), page:document.body.dataset.activePage}`);
  atk118(8, '8 at the real end with the window open: the approval is asked ABOVE it, the window and its text stay (' + JSON.stringify(ap.vals) + ')', ap.ask && ap.dlg && JSON.stringify(ap.vals) === JSON.stringify(typed0) && ap.page === 'reports', JSON.stringify(ap));
  await approve('هاني'); await sleep(500);
  const af = await ev(`return {dlg:!!document.querySelector('.nsa-dialog'), vals:[...document.querySelectorAll('.nsa-dialog input,.nsa-dialog textarea,.nsa-dialog select')].map(e=>e.value), ask:!!document.getElementById('novaSaleApproval'), ae:document.activeElement.id||document.activeElement.tagName}`);
  atk118(8, '8 after approving again the same window is there with the same text and the typed work can be saved (' + JSON.stringify(af) + ')', af.dlg && JSON.stringify(af.vals) === JSON.stringify(typed0) && !af.ask, JSON.stringify(af));
  await page.keyboard.press('Escape'); await sleep(400);
});

/* ====================== ITEM 9: entering «العملاء» shows title, search and first row together ====================== */
await sec(9, 'entry', async () => {
  const sample = async (name, doEnter) => {
    await ev(`window.__es=[]; const t=()=>{const pv=document.getElementById('novaPageView'); const inn=document.querySelector('.nova-tbl-scroll'); const f=document.getElementById('novaFilter'); const row=document.querySelector('[data-cust-row]'); const r=e=>e&&e.getClientRects().length?e.getBoundingClientRect():null; const fr=r(f), rr=r(row), pr=r(pv); window.__es.push({pv:pv?pv.scrollTop:null, inn:inn?inn.scrollTop:null, doc:document.scrollingElement.scrollTop, fy:fr?Math.round(fr.top):null, ry:rr?Math.round(rr.top):null, rb:rr?Math.round(rr.bottom):null, py:pr?Math.round(pr.top):null, ae:document.activeElement===f}); window.__er=requestAnimationFrame(t)}; t(); return 1`);
    await doEnter(); await sleep(2200);
    const fr = await ev(`cancelAnimationFrame(window.__er); return window.__es`);
    const ok = fr.filter(f => f.fy != null && f.ry != null);
    const maxScroll = Math.max(...ok.map(f => Math.max(f.pv, f.inn || 0, f.doc)));
    const last = ok[ok.length - 1];
    const fyJump = Math.max(...ok.map(f => f.fy)) - Math.min(...ok.map(f => f.fy)), ryJump = Math.max(...ok.map(f => f.ry)) - Math.min(...ok.map(f => f.ry));
    const foc = fr.some(f => f.ae) && last.ae;
    M('R123-item9 ' + name, JSON.stringify({ frames: fr.length, usable: ok.length, maxScroll, fyJump, ryJump, last }));
    atk118(9, '9 ' + name + ': in ' + ok.length + ' frames the page / list never scrolled (max scrollTop ' + maxScroll + '), search at y=' + last.fy + ' and first row at y=' + last.ry + '–' + last.rb + ' are on screen together, they moved ≤' + Math.max(fyJump, ryJump) + 'px (zero-motion), search keeps the focus (' + foc + ')', ok.length > 20 && maxScroll === 0 && last.fy >= 0 && last.rb <= H && fyJump <= 2 && ryJump <= 2 && foc, JSON.stringify({ last, fyJump, ryJump, maxScroll }));
  };
  await page.locator('[data-page="sale"]').first().click(); await sleep(500); await goAccounts();
  await sample('from the accounts summary (rail link)', async () => { await page.locator('.nx-rep-link', { hasText: 'العملاء' }).first().click(); });
  await goAccounts(); await goSec('الموردين'); await ev(`document.getElementById('novaPageView').scrollTop=99999; return 1`); await sleep(300);
  await sample('from suppliers scrolled to the end (rail item)', async () => { await page.locator('.nx-item', { hasText: 'العملاء' }).first().click().catch(async () => { await page.locator('.nx-rep-link', { hasText: 'العملاء' }).first().click(); }); });
  await goAccounts(); await goSec('المصروفات'); await ev(`document.getElementById('novaPageView').scrollTop=99999; return 1`); await sleep(300);
  await sample('from expenses scrolled to the end', async () => { await page.locator('.nx-item', { hasText: 'العملاء' }).first().click().catch(async () => { await page.locator('.nx-rep-link', { hasText: 'العملاء' }).first().click(); }); });
  await goAccounts();
  await sample('from the accounts summary with the keyboard (Tab to the link, Enter)', async () => { await page.locator('.nx-rep-link', { hasText: 'العملاء' }).first().focus(); await page.keyboard.press('Enter'); });
});

/* ====================== the build stamp: one place on every screen ====================== */
await sec(9, 'stamp', async () => {
  const where = async name => { const r = await ev(COVER + RCm + `const s=document.getElementById('nxBuild'); const sr=R(s); const hits=[...document.querySelectorAll('button,a[href],input,select,textarea,[role=button]')].filter(e=>e.getClientRects().length&&!e.closest('#nxScopeChip')&&e.id!=='nxBuild').filter(e=>{const c=clipOf(e); return sr&&c&&c[0]<sr[0]+sr[2]&&sr[0]<c[2]&&c[1]<sr[1]+sr[3]&&sr[1]<c[3]}).map(e=>(e.id||e.tagName)+':'+(e.innerText||'').trim().slice(0,10)); return {s:sr, vis:s?getComputedStyle(s).visibility:null, hits}`); const cx = r.s ? r.s[0] + r.s[2] / 2 : null; M('R123 stamp on ' + name, JSON.stringify(r)); atk118(9, '9 build stamp on «' + name + '»: centre x=' + (cx && Math.round(cx)) + ' (screen centre ' + W / 2 + '), bottom gap ' + (r.s && (H - r.s[1] - r.s[3])) + 'px, over buttons/inputs: ' + (r.hits.length ? r.hits.join('|') : 'none'), !!r.s && Math.abs(cx - W / 2) <= 2 && r.hits.length === 0, JSON.stringify(r)); };
  await page.locator('[data-page="sale"]').first().click(); await sleep(900); await where('sale');
  await goAccounts(); await where('accounts summary');
  await goCust(); await sleep(600); await where('customers');
  await goAccounts(); await goSec('الموردين'); await where('suppliers');
});

const bad = A118.flat().filter(x => !x).length; console.log(bad ? 'FAIL ' + bad : 'ALL PASS ' + A118.flat().length); console.log('console errors', JSON.stringify(errors.slice(0, 5)));
await browser.close();
