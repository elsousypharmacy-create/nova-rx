// OWNER-R119 (accounts cashier, 1 of 4 — second pass after Nova's 7.8): real mouse + real keyboard at FB_W x FB_H (1366 and 1920). Seven items, every assert prints what it measured.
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
const shotN = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r119-${n}-${W}.png` }); };
const sleep = ms => page.waitForTimeout(ms);
const ev = (body, arg) => page.evaluate(new Function('arg', body), arg);
/* ===== R118 accounts cashier — real mouse + keyboard at FB_W×FB_H ===== */
const A118 = Array.from({ length: 11 }, () => []); const atk118 = (i, n, c, d = '') => { A118[i - 1].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[item ${i}] ` + n + (c || !d ? '' : '  ' + String(d).slice(0, 700))); };
const sec = async (i, name, fn) => { try { await fn(); } catch (e) { let ctx = ''; try { ctx = await ev('return document.body.dataset.activePage+"/"+(document.body.dataset.novaView||"")+" dlg="+[...document.querySelectorAll("dialog[open],[role=dialog]")].map(d=>d.id||d.className).join(",")'); if (SHOTS) await page.screenshot({ path: `${SHOTS}/r119-crash-${i}-${W}.png` }); } catch (e2) {} atk118(i, name + ' — section crashed: ' + String(e && e.message || e).slice(0, 300) + ' @' + ctx, false); } };
let asks = 0; await page.exposeFunction('__asked', () => { asks++; });
await page.addInitScript(() => { setInterval(() => { const on = !!document.getElementById('novaSaleApproval'); if (on && !window.__ap1) { window.__ap1 = 1; window.__asked && window.__asked(); } if (!on) window.__ap1 = 0; }, 40); });
const RCm = `const R=e=>{if(!e||!e.getClientRects().length) return null; const r=e.getBoundingClientRect(); return [Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)]};`;
const approve = async who => { await page.locator('#novaSaUser').fill(who); await page.locator('#novaSaleApproval [data-sa-ok]').click(); await sleep(1300); };
const seedAll = async () => {
  await ev(`localStorage.setItem('nova-rx-demo-customers-v1', JSON.stringify([
   {id:'DEMO-a1',name:'محمد أحمد',phone:'01099990001',tier:'جديد',points:0,visits:0,pastInvoices:[]},
   {id:'DEMO-a2',name:'ليلى حسن',phone:'01099990001',tier:'جديد',points:0,visits:0,pastInvoices:[]},
   {id:'DEMO-a3',name:'علي سعيد',phone:'01011112222',tier:'جديد',points:0,visits:0,pastInvoices:[]},
   {id:'DEMO-a4',name:'سلمى كمال',phone:'01233334444',tier:'جديد',points:0,visits:0,pastInvoices:[]}].concat(Array.from({length:30},(_, i)=>({id:'DEMO-z'+i,name:'عميل رقم '+i,phone:'0100000'+String(1000+i),tier:'جديد',points:0,visits:0,pastInvoices:[]})))));
   const L=window.NovaCredit.createCreditLedger(localStorage,'nova.credit'); if(!L.customers().length){ L.charge({id:'seed-1',customerId:'DEMO-a1',amount:250}); L.charge({id:'seed-2',customerId:'DEMO-a2',amount:120}); L.charge({id:'seed-3',customerId:'DEMO-a3',amount:75.5}); }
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
const shot = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r119-${n}-${W}.png` }); };

await seedAll();
const pressUndo = async st => { const b = st && st.btn; if (b) await page.mouse.click(b[0] + b[2] / 2, b[1] + b[3] / 2); };
const num = t => { const m = String(t || '').replace(/[٬,]/g, '').match(/-?\d+(?:\.\d+)?/g); return m ? m.map(Number) : []; };

/* ---------------- item 1: the «المزيد» menu is fully visible ---------------- */
await sec(1, 'menu', async () => {
  await goAccounts(); await page.locator('.nx-item', { hasText: 'الموردين' }).first().click(); await sleep(900);
  const sname = await ev(`return window.__novaSupplierProvider.suppliers()[0].name`);
  for (const which of [0, 1]) {
    await page.locator('#novaPageView tbody tr').nth(which).locator('details.nsa-more > summary').click(); await sleep(450);
    const m = await ev(RCm + `const row=document.querySelectorAll('#novaPageView tbody tr')[arg]; const menu=row.querySelector('.nsa-more-menu'); const lum=c=>{const m=String(c).match(/[\\d.]+/g).map(Number); const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)}; return 0.2126*f(m[0])+0.7152*f(m[1])+0.0722*f(m[2])}; const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05)}; const bgOf=e=>{for(let n=e;n;n=n.parentElement){const c=getComputedStyle(n).backgroundColor; if(c&&!/rgba\\(0, 0, 0, 0\\)|transparent/.test(c)) return c} return 'rgb(255,255,255)'}; const items=[...menu.querySelectorAll('button')].map(b=>{const r=b.getBoundingClientRect(); const cx=Math.round(r.left+r.width/2), cy=Math.round(r.top+r.height/2); const hit=document.elementFromPoint(cx,cy); const cs=getComputedStyle(b); return {t:b.innerText.trim(), r:R(b), hit:!!hit&&(hit===b||b.contains(hit)), color:cs.color, cr:Math.round(ratio(cs.color,bgOf(b))*10)/10, fs:cs.fontSize, vis:cs.visibility, op:cs.opacity}}); const mr=menu.getBoundingClientRect(); return {menu:R(menu), inView: mr.left>=0&&mr.top>=0&&mr.right<=innerWidth&&mr.bottom<=innerHeight, vw:[innerWidth,innerHeight], items}`, which);
    M('R119-item1 menu of row ' + which, JSON.stringify(m));
    atk118(1, '1 row ' + (which + 1) + ': the menu is inside the screen (' + JSON.stringify(m.menu) + ' in ' + m.vw.join('×') + ') and shows ' + m.items.map(i => '«' + i.t + '»').join(' ، '), m.inView && m.items.length === 3 && m.items.every(i => i.t.length > 1), JSON.stringify(m));
    atk118(1, '1 row ' + (which + 1) + ': every item is readable (text contrast ≥4.5: ' + m.items.map(i => i.cr).join('/') + ', font ' + m.items[0].fs + '), ≥44px high (' + m.items.map(i => i.r[3]).join('/') + ') and really hit-testable (not clipped): ' + m.items.map(i => i.hit).join('/'), m.items.every(i => i.cr >= 4.5 && i.r[3] >= 44 && i.hit && parseFloat(i.fs) >= 14), JSON.stringify(m));
    if (which === 0) await shot('menu');
    await page.keyboard.press('Escape'); await ev(`document.querySelectorAll('details.nsa-more[open]').forEach(d=>d.removeAttribute('open')); return 1`); await sleep(200);
  }
  await page.locator('#novaPageView tbody tr').first().locator('details.nsa-more > summary').click(); await sleep(400);
  const g = await ev(RCm + `const row=document.querySelector('#novaPageView tbody tr'); const d=row.querySelector('[data-nsa-act=del]'), p=row.querySelector('[data-nsa-act=pay]'); return {d:R(d),p:R(p),c:getComputedStyle(d).color}`);
  atk118(1, '1 «حذف المورد» stays far from «سداد» (' + Math.round(Math.hypot(g.d[0] - g.p[0], g.d[1] - g.p[1])) + 'px) and red (' + g.c + ')', Math.hypot(g.d[0] - g.p[0], g.d[1] - g.p[1]) > 150 && /^rgb\((1[6-9]\d|2\d\d), ?\d{1,2}, ?\d{1,2}\)$/.test(g.c), JSON.stringify(g));
  await page.locator('#novaPageView tbody tr').first().locator('[data-nsa-act="del"]').click(); await sleep(500);
  const cf = await ev(`const d=document.querySelector('.nsa-dialog'); return d? {t:d.innerText.replace(/\\s+/g,' '), btn:(d.querySelector('[data-nsa-confirm-del]')||{}).textContent}:null`);
  atk118(1, '1 the delete asks and names the supplier «' + sname + '»: ' + (cf && cf.btn), !!cf && cf.t.includes(sname) && (cf.btn || '').includes(sname), JSON.stringify(cf));
  await page.keyboard.press('Escape'); await sleep(300);
});

/* ---------------- item 2: one number for the supplier balance everywhere ---------------- */
await sec(2, 'balance', async () => {
  await page.locator('.nx-item', { hasText: 'الموردين' }).first().click(); await sleep(900);
  const sname = await ev(`return window.__novaSupplierProvider.suppliers()[0].name`);
  const snap = async () => ev(`const rows=[...document.querySelectorAll('#novaPageView tbody tr')]; const r=rows.find(x=>x.innerText.includes(arg)); const tot=document.querySelector('.nsa-summary'); const tl=document.querySelector('[data-nsa-testline]'); return {row:r?r.children[1].innerText.trim():null, total:tot?tot.innerText.replace(/\\s+/g,' ').trim():null, banner:tl?tl.innerText.replace(/\\s+/g,' ').trim():null}`, sname);
  const allBal = () => ev(`const S=window.NovaSupplierAccounts.createSupplierAccounts(localStorage,'nova.supplierAccounts',{categories:['other']}); return S.balance(String(window.__novaSupplierProvider.suppliers()[0].id))`);
  const b0 = await snap(); const all0 = await allBal();
  const row = () => page.locator('#novaPageView tbody tr', { hasText: sname }).first();
  await row().locator('[data-nsa-act="pay"]').click(); await sleep(500);
  const dlg = await ev(`const d=document.querySelector('.nsa-dialog'); return {t:d.innerText.replace(/\\s+/g,' '), v:d.querySelector('#nsaPayAmt').value}`);
  await page.locator('#nsaPayAmt').fill('1'); await page.locator('.nsa-dialog [type=submit]').click(); await sleep(900);
  const toast = await toastTxt(); const b1 = await snap(); const all1 = await allBal();
  const lg = await ev(`const L=JSON.parse(localStorage.getItem('nova-rx-activity-v1')||'[]').filter(r=>r.kind==='spay'); const r=L[L.length-1]; return r?{item:r.item, chg:r.chg, amount:r.amount}:null`);
  await page.locator('#nxAccToast [data-acc-undo]').click(); await sleep(900);
  const ut = await toastTxt(); const b2 = await snap(); const all2 = await allBal();
  const ulg = await ev(`const L=JSON.parse(localStorage.getItem('nova-rx-activity-v1')||'[]').filter(r=>r.kind==='spayundo'); const r=L[L.length-1]; return r?{item:r.item, chg:r.chg}:null`);
  const N = x => num(x)[0];
  M('R119-item2 supplier «' + sname + '» (a REAL invoice 30 + a hidden TEST invoice 25 = 55 in the ledger)', JSON.stringify({ before: { row: b0.row, total: b0.total, banner: b0.banner, dialog: dlg.t.match(/الرصيد المستحق حالياً:\s*[\d.,]+/)?.[0], ledgerAll: all0 }, afterPay1: { row: b1.row, total: b1.total, toast, log: lg, ledgerAll: all1 }, afterUndo: { row: b2.row, total: b2.total, toast: ut, log: ulg, ledgerAll: all2 } }));
  const dlgBal = num(dlg.t.split('الرصيد المستحق حالياً:')[1])[0];
  atk118(2, '2 BEFORE the payment the row (' + b0.row + '), the page total (' + (num((b0.total || '').split('إجمالي')[1])[0]) + ') and the payment window (' + dlgBal + ') say the same number (30)', N(b0.row) === 30 && dlgBal === 30 && num((b0.total || '').split('إجمالي')[1])[0] === 30 && dlg.v === '30', JSON.stringify([b0, dlg]));
  const toastRem = num(String(toast).split('المتبقي')[1])[0], logRem = num(String((lg || {}).chg))[0];
  atk118(2, '2 AFTER paying 1.00: row ' + b1.row + ', total, toast remaining ' + toastRem + ' and the log remaining ' + logRem + ' all say 29 (the hidden test invoice never takes the payment)', N(b1.row) === 29 && toastRem === 29 && logRem === 29 && num((b1.total || '').split('إجمالي')[1])[0] === 29, JSON.stringify([b1, toast, lg]));
  atk118(2, '2 the banner arithmetic stays true (all − hidden test = shown): ' + (b1.banner || '').slice(0, 160), /55|54/.test(String(b0.banner)) && (/54/.test(String(b1.banner)) && /29/.test(String(b1.banner))), JSON.stringify([b0.banner, b1.banner]));
  atk118(2, '2 AFTER the undo the row (' + b2.row + '), the undo toast («' + ut + '») and the log («' + (ulg && ulg.chg) + '») are back to the same 30', N(b2.row) === 30 && num(String(ut).split('رجع')[1])[0] === 30 && num(String((ulg || {}).chg))[0] === 30 && all2 === all0 && all1 === all0 - 1, JSON.stringify([b2, ut, ulg, all0, all1, all2]));
});

/* ---------------- item 3: zero motion from the very first press ---------------- */
await sec(3, 'first-search', async () => {
  const run = async (label, empty) => {
    await goAccounts();
    if (empty) await ev(`window.__keep=window.NOVA_DEMO.customers.slice(); window.NOVA_DEMO.customers.length=0; return 1`);
    await ev(`window.__smp=[]; window.__stop=false; const f=()=>{const q=s=>{const e=document.querySelector(s);if(!e||!e.getClientRects().length)return null;const r=e.getBoundingClientRect();return [Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)]}; if(document.body.dataset.activePage==='customers') window.__smp.push([performance.now(), q('#novaFilter'), q('#novaCustChips'), q('.nx-rail'), q('#novaPageView h1'), q('#novaPageView tbody tr'), q('.nova-kpis')]); if(!window.__stop) requestAnimationFrame(f)}; requestAnimationFrame(f); return 1`);
    await page.locator('.nx-rep-link', { hasText: 'العملاء' }).first().click(); await sleep(900);
    const hasWho = await ev(`return !!document.querySelector('#novaFilter')`);
    if (empty) await shot('empty-entry');
    if (empty) { await ev(`window.__keep.forEach(c=>window.NOVA_DEMO.customers.push(c)); return 1`); }
    await page.locator('#novaFilter').click(); await sleep(300);
    await page.keyboard.type('علي سعيد', { delay: 70 }); await sleep(600);
    await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await sleep(700);
    await page.keyboard.type('01099990001', { delay: 40 }); await sleep(500); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await sleep(600);
    await ev(`window.__stop=true; return 1`); await sleep(100);
    const d = await ev(`const S=window.__smp.filter(s=>s[1]); const dev=(k)=>{const v=S.map(s=>s[k]).filter(Boolean); if(!v.length) return null; let m=0; for(const r of v){ for(let i=0;i<2;i++) m=Math.max(m,Math.abs(r[i]-v[0][i])) } return m}; const uniq=(k)=>new Set(S.map(s=>JSON.stringify(s[k]))).size; return {frames:S.length, search:dev(1), chips:dev(2), rail:dev(3), h1:dev(4), kpis:dev(6), first:S[0]&&S[0][1], last:S[S.length-1]&&S[S.length-1][1], searchUniq:uniq(1)}`);
    M('R119-item3 ' + label, JSON.stringify(d));
    return d;
  };
  const A = await run('customers present at entry', false);
  atk118(3, '3 search box / counters / rail / title do not move from the first frame, through the first press, while typing a name and a phone and after clearing (frames ' + A.frames + '; max deviation search ' + A.search + ', counters ' + A.chips + ', rail ' + A.rail + ', title ' + A.h1 + ')', A.frames > 60 && [A.search, A.chips, A.rail, A.h1].every(v => v == null || v <= 2), JSON.stringify(A));
  const B = await run('EMPTY list at entry, customers appear at the first press (the layout Nova measured: search y 162 → 62)', true);
  atk118(3, '3 same with the list empty at entry and filled at the first press: search y ' + (B.first && B.first[1]) + ' → ' + (B.last && B.last[1]) + ', max deviation search ' + B.search + ', counters ' + B.chips + ', rail ' + B.rail, B.frames > 60 && [B.search, B.chips, B.rail, B.h1].every(v => v == null || v <= 2) && B.searchUniq === 1, JSON.stringify(B));
  await shot('search-empty-state');
});

/* ---------------- item 4: shared number — badge + warning always, never auto-picked, also in the sale screen ---------------- */
await sec(4, 'dup-phone', async () => {
  await goAccounts(); await goCust(); await sleep(700);
  const e0 = await ev(`const rows=[...document.querySelectorAll('[data-cust-row]')]; const withChip=rows.filter(r=>r.querySelector('.nova-dup-chip')).map(r=>r.innerText.split('\\n')[0].trim()); const b=document.getElementById('novaDupBanner'); return {withChip, banner:b?b.innerText.replace(/\\s+/g,' '):null, q:document.getElementById('novaFilter').value}`);
  M('R119-item4 customers page at entry (no search)', JSON.stringify(e0));
  atk118(4, '4 with NO search the badge is on both holders (' + e0.withChip.join(' + ') + ') and the warning names both', e0.withChip.length === 2 && !!e0.banner && e0.banner.includes('محمد أحمد') && e0.banner.includes('ليلى حسن'), JSON.stringify(e0));
  await typeCust('01099990001');
  const s1 = await ev(`const rows=[...document.querySelectorAll('[data-cust-row]')].map(r=>r.innerText.split('\\n')[0].trim()); const b=document.getElementById('novaDupBanner'); return {rows, banner:b?b.innerText.replace(/\\s+/g,' '):null}`);
  await page.keyboard.press('Enter'); await sleep(500);
  const open1 = await ev(`return !!document.getElementById('novaPayDebt')`);
  atk118(4, '4 the full-number search lists ALL holders (' + s1.rows.join(' + ') + ') with the warning, and Enter chooses nobody (payment window opened: ' + open1 + ')', s1.rows.length === 2 && !!s1.banner && !open1, JSON.stringify(s1)); await shot('dup-cust');
  await typeCust('محمد أحمد'); await page.keyboard.press('Enter'); await sleep(500);
  const open2 = await ev(`return !!document.getElementById('novaPayDebt')`);
  atk118(4, '4 even when a NAME leaves only one of the two holders, Enter does not open a payment for it (' + open2 + ') — the row button does', !open2, '');
  await typeCust(''); 
  /* the sale screen's customer picker */
  await page.locator('[data-page="sale"]').first().click(); await sleep(900);
  const opened = await ev(`return window.novaRailCustomerPicker ? window.novaRailCustomerPicker.open() : 'no-picker'`); await sleep(300);
  if (opened === true) {
    await page.locator('#uxCustPick').fill('01099990001'); await sleep(500);
    const p1 = await ev(`const rows=[...document.querySelectorAll('#uxCustPickList .ux-cpick-row')]; return {rows:rows.map(r=>r.innerText.replace(/\\s+/g,' ')), chips:document.querySelectorAll('#uxCustPickList .ux-cpick-dup-chip').length, note:(document.querySelector('#uxCustPickList .ux-cpick-dup')||{}).innerText||null, sel:rows.filter(r=>r.classList.contains('on')).length}`);
    await page.keyboard.press('Enter'); await sleep(500);
    const still = await ev(`const w=document.querySelector('.ux-cpick'); return {open: !!w && !w.hidden, list:document.querySelectorAll('#uxCustPickList .ux-cpick-row').length}`);
    M('R119-item4 sale-screen picker', JSON.stringify({ p1, still })); await shot('dup-pos');
    atk118(4, '4 sale screen: the phone search shows both holders with the badge (' + p1.chips + ') and a warning naming them, nothing pre-selected (' + p1.sel + ')', p1.rows.length === 2 && p1.chips === 2 && !!p1.note && p1.note.includes('محمد أحمد') && p1.note.includes('ليلى حسن') && p1.sel === 0, JSON.stringify(p1));
    atk118(4, '4 sale screen: Enter picks nobody — the picker is still open with the list (' + JSON.stringify(still) + ')', still.open && still.list === 2, JSON.stringify(still));
    await page.keyboard.press('Escape'); await sleep(300);
  } else atk118(4, '4 sale screen picker could not be opened: ' + opened, false, String(opened));
});

/* ---------------- item 5: the search has the keyboard ---------------- */
await sec(5, 'autofocus', async () => {
  await goAccounts(); await goCust(); await sleep(700);
  const f1 = await ev(`return document.activeElement&&document.activeElement.id`);
  atk118(5, '5 the customers search has the focus as soon as the page is open (active element «' + f1 + '»)', f1 === 'novaFilter', String(f1));
  await page.locator('[data-pay-debt="DEMO-a3"]').click(); await sleep(500);
  await page.locator('#novaPayAmt').fill('1'); await page.locator('#novaPayOk').click(); await sleep(900);
  const f2 = await ev(`return document.activeElement&&document.activeElement.id`);
  atk118(5, '5 after a payment window closes with «تأكيد» the focus is back on the search («' + f2 + '»)', f2 === 'novaFilter', String(f2));
  await clickClose(); await page.keyboard.press('Control+Z'); await sleep(700); await clickClose();
  await page.locator('[data-pay-debt="DEMO-a3"]').click(); await sleep(500); await page.keyboard.press('Escape'); await sleep(700);
  /* R123 (Nova 2): Esc now gives the keyboard back to the button that opened the window (the row's «سداد»), not to the search; one click on the search then types */
  const f3 = await ev(`return document.activeElement&&document.activeElement.getAttribute('data-pay-debt')`);
  atk118(5, '5 after the window is cancelled with Esc the focus is on the row\'s «سداد» («' + f3 + '»)', f3 === 'DEMO-a3', String(f3));
  await page.locator('#novaFilter').click(); await page.keyboard.type('علي'); await sleep(400);
  const typed = await ev(`return document.getElementById('novaFilter').value`);
  atk118(5, '5 one click on the search and typing works («' + typed + '»)', typed === 'علي', typed);
  await typeCust('');
  /* supplier / expense windows: focus never falls to the page body */
  await page.locator('[data-page="reports"]').first().click(); await sleep(800);
  await page.locator('.nx-item', { hasText: 'المصروفات' }).first().click(); await sleep(800);
  await page.locator('[data-nsa-act="addexp"]').first().click(); await sleep(500);
  await page.locator('#nsaExpAmt').fill('3'); await page.locator('#nsaExpDoc').fill('تركيز'); await page.locator('#nsaExpGo').click(); await sleep(1200);
  const f4 = await ev(`const a=document.activeElement; return a?{tag:a.tagName, act:a.getAttribute&&a.getAttribute('data-nsa-act')}:null`);
  atk118(5, '5 after an expense window closes the focus sits on «' + JSON.stringify(f4) + '», not on the page body', !!f4 && f4.tag !== 'BODY', JSON.stringify(f4));
  await page.keyboard.press('Control+Z'); await sleep(600); await clickClose();
  await page.locator('.nx-item', { hasText: 'الموردين' }).first().click(); await sleep(800);
  const sname = await ev(`return window.__novaSupplierProvider.suppliers()[0].name`);
  await page.locator('#novaPageView tbody tr', { hasText: sname }).first().locator('[data-nsa-act="pay"]').click(); await sleep(500); await page.keyboard.press('Escape'); await sleep(500);
  const f5 = await ev(`const a=document.activeElement; return a?{tag:a.tagName, act:a.getAttribute&&a.getAttribute('data-nsa-act')}:null`);
  atk118(5, '5 after a supplier payment window is cancelled the focus is back on its «سداد» (' + JSON.stringify(f5) + ')', !!f5 && (f5.act === 'pay' || f5.tag === 'INPUT') /* R120: now the supplier search field, like the customers page */, JSON.stringify(f5));
});

/* ---------------- item 6: the approval lives through a reload for its 10 minutes ---------------- */
await sec(6, 'reload', async () => {
  await page.locator('[data-page="sale"]').first().click(); await sleep(700); /* leave the gated page first: a reload on it would (rightly) ask at boot */
  await ev(`localStorage.removeItem('nx-scope-ap'); sessionStorage.removeItem('nx-scope-acc'); return 1`);
  await page.reload(); await page.waitForFunction(() => window.novaPay && window.novaSales && window.NovaCredit, null, { timeout: 30000 }); await sleep(2500); asks = 0;
  await goAccounts(true); const a1 = asks;
  const trail = [['asked at first entry', a1]];
  await page.reload(); await page.waitForFunction(() => window.novaPay && window.novaSales && window.NovaCredit, null, { timeout: 30000 }); await sleep(2500); asks = 0;
  await goAccounts(); trail.push(['accounts after reload', asks, await locked()]);
  await goCust(); trail.push(['customers after reload', asks, await locked()]);
  await page.reload(); await page.waitForFunction(() => window.novaPay && window.novaSales && window.NovaCredit, null, { timeout: 30000 }); await sleep(2500); asks = 0;
  await goCust2();
  trail.push(['customers straight after a 2nd reload', asks, await locked()]);
  M('R119-item6 approvals asked', JSON.stringify(trail));
  atk118(6, '6 asked once at the start (' + a1 + '), then NOT again after a reload for accounts and customers (asks after reload: ' + asks + ')', a1 === 1 && asks === 0 && trail.every(t => t[2] !== true), JSON.stringify(trail));
  await page.reload(); await page.waitForFunction(() => window.novaPay && window.novaSales && window.NovaCredit, null, { timeout: 30000 }); await sleep(2500); asks = 0;
  await goAccounts(); const still = asks;
  await ev(`window.__rn=Date.now; Date.now=function(){return window.__rn()+11*60*1000}; return 1`); await sleep(3200);
  const e1 = asks; if (await ev('return !!document.getElementById("novaSaleApproval")')) await approve('هاني');
  await goCust(); const e2 = asks;
  atk118(6, '6 after a reload the page is open without asking (' + still + '); once the 10 minutes end (clock +11 min) it asks exactly once (' + e1 + ') and not again for customers (' + e2 + ')', still === 0 && e1 === 1 && e2 === 1, JSON.stringify([still, e1, e2]));
  await ev(`Date.now=window.__rn; return 1`);
});

/* ---------------- item 7: every undo toast lives its full 20 s ---------------- */
await sec(7, 'toast-20s', async () => {
  await page.locator('[data-page="sale"]').first().click(); await sleep(700); /* leave the gated page first: a reload on it would (rightly) ask at boot */
  await ev(`localStorage.removeItem('nx-scope-ap'); sessionStorage.removeItem('nx-scope-acc'); return 1`);
  await page.reload(); await page.waitForFunction(() => window.novaPay && window.novaSales && window.NovaCredit, null, { timeout: 30000 }); await sleep(2500); asks = 0;
  await goAccounts(true); await goCust(); await sleep(600);
  let T0 = 0; /* the clock starts at the confirm press, so the toast has really lived ≥18.8 s when it is checked */
  const t19 = async (what) => {
    const first = await toastTxt();
    await sleep(Math.max(0, 19000 - (Date.now() - T0)));
    const st = await ev(RCm + `const t=document.getElementById('nxAccToast'); const b=t&&t.querySelector('[data-acc-undo]'); return {on:!!t, btn:b?R(b):null}`);
    return { first, st };
  };
  /* customer */
  const c0 = await bal('DEMO-a3');
  await page.locator('[data-pay-debt="DEMO-a3"]').click(); await sleep(400); await page.locator('#novaPayAmt').fill('1'); T0 = Date.now(); await page.locator('#novaPayOk').click(); await sleep(500);
  const rc = await t19('customer');
  const okC = rc.st.on && rc.st.btn && rc.st.btn[3] >= 44;
  await pressUndo(rc.st); await sleep(700);
  atk118(7, '7 CUSTOMER payment toast is still on screen at 19 s with a ≥44px «تراجع», and pressing it restores the debt (' + c0 + ' → ' + (await bal('DEMO-a3')) + ')', okC && (await bal('DEMO-a3')) === c0, JSON.stringify(rc));
  /* supplier */
  await page.locator('[data-page="reports"]').first().click(); await sleep(800); await page.locator('.nx-item', { hasText: 'الموردين' }).first().click(); await sleep(800);
  const sname = await ev(`return window.__novaSupplierProvider.suppliers()[0].name`);
  const sb = () => ev(`const S=window.NovaSupplierAccounts.createSupplierAccounts(localStorage,'nova.supplierAccounts',{categories:['other']}); return S.balance(String(window.__novaSupplierProvider.suppliers()[0].id))`);
  const s0 = await sb();
  await page.locator('#novaPageView tbody tr', { hasText: sname }).first().locator('[data-nsa-act="pay"]').click(); await sleep(500); await page.locator('#nsaPayAmt').fill('1'); T0 = Date.now(); await page.locator('.nsa-dialog [type=submit]').click(); await sleep(500);
  const rs = await t19('supplier');
  const lastPay = await ev(`const m=JSON.parse(localStorage.getItem('nova.supplierAccounts')).moves.filter(x=>x.type==='payment'); return m.length?m[m.length-1].id:null`);
  await pressUndo(rs.st); await sleep(700);
  const undone = await ev(`return JSON.parse(localStorage.getItem('nova.supplierAccounts')).moves.some(x=>x.type==='reversal'&&x.target===arg)`, lastPay); /* the live preview keeps syncing other receipts into the ledger, so the proof is the reversal of THIS payment, not the whole balance */
  atk118(7, '7 SUPPLIER payment toast is still there at 19 s and «تراجع» reverses that payment (' + lastPay + ': ' + undone + ')', rs.st.on && rs.st.btn && rs.st.btn[3] >= 44 && !!lastPay && undone, JSON.stringify(rs));
  /* expense */
  await page.locator('.nx-item', { hasText: 'المصروفات' }).first().click(); await sleep(800);
  const ex = () => ev(`return JSON.parse(localStorage.getItem('nova.supplierAccounts')||'{}').expenses.filter(x=>x.status!=='voided').length`);
  const x0 = await ex();
  await page.locator('[data-nsa-act="addexp"]').first().click(); await sleep(500); await page.locator('#nsaExpAmt').fill('9'); await page.locator('#nsaExpDoc').fill('مصروف 20 ثانية'); T0 = Date.now(); await page.locator('#nsaExpGo').click(); await sleep(500);
  const x1 = await ex();
  const re = await t19('expense');
  await sleep(Math.max(0, 21500 - (Date.now() - T0)));
  const gone = await ev(`return !document.getElementById('nxAccToast')`);
  atk118(7, '7 EXPENSE toast is still there at 19 s (' + re.st.on + ') with a ≥44px button, and goes away after the 20 s (' + gone + ')', re.st.on && re.st.btn && re.st.btn[3] >= 44 && gone, JSON.stringify(re));
  await page.keyboard.press('Control+Z'); await sleep(900);
  atk118(7, '7 Ctrl+Z still undoes the expense after the toast is gone (' + x0 + ' → ' + x1 + ' → ' + (await ex()) + ')', x1 === x0 + 1 && (await ex()) === x0, '');
  /* Escape does not take a toast away */
  await page.locator('[data-nsa-act="addexp"]').first().click(); await sleep(500); await page.locator('#nsaExpAmt').fill('4'); await page.locator('#nsaExpDoc').fill('Esc'); await page.locator('#nsaExpGo').click(); await sleep(500);
  await page.keyboard.press('Escape'); await sleep(300);
  const still = await ev(`return !!document.getElementById('nxAccToast')`);
  atk118(7, '7 pressing Escape does not remove an undo toast (' + still + ')', still, '');
  await page.keyboard.press('Control+Z'); await sleep(500);
});
const bad = A118.flat().filter(x => !x).length; console.log(bad ? 'FAIL ' + bad : 'ALL PASS ' + A118.flat().length); console.log('console errors', JSON.stringify(errors.slice(0, 5)));
await browser.close();
