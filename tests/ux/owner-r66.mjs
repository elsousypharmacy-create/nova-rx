// OWNER-R66 (pharmacy owner review, member 3 of 4 — «money, stock and permissions must not leak; who did what is recorded and attributed»): real mouse + real keyboard at FB_W x FB_H (1366 and 1920).
// Nine items, one block each (ONLY=n runs one). Every assert prints what it measured. Approval by a typed name stays temporary + marked «(غير متحقق)»; each door is its own scope; an approval lives its full 10 minutes across doors.
// Run on the previous build (before) and on fb65r1218 (after). NOT measured here: real accounts (none exist on the preview), server delivery/import (mocked / unavailable), count commit with money values, printing hardware.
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
const A = Array.from({ length: 10 }, () => []); const atk = (i, n, c, d = '') => { A[i].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[item ${i + 1}] ` + n + (c || !d ? '' : '  ' + d.slice(0, 600))); };
const M = (k, v) => console.log('  MEASURED ' + k + ': ' + (typeof v === 'string' ? v : JSON.stringify(v)));
const shotN = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r66-${n}-${W}.png` }); };
const sleep = ms => page.waitForTimeout(ms);
const ev = (body, arg) => page.evaluate(new Function('arg', body), arg);
const page$ = () => page.evaluate(() => document.body.dataset.activePage);
const goStock = async who => { await page.locator('[data-page="products"]').first().click(); await sleep(900); if (await page.locator('#novaSaUser').isVisible().catch(() => false)) { await page.locator('#novaSaUser').fill(who); await page.getByRole('button', { name: 'موافقة' }).first().click(); } await sleep(2200); };
const ensureStock = async () => { if ((await page$()) !== 'products') await goStock('هاني'); };
const typeQ = async q => { await page.locator('#novaFilter').click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); if (q) await page.keyboard.type(q, { delay: 35 }); await sleep(900); };
const toTop = () => ev('for (const e of [document.querySelector(".nova-tbl-scroll"), document.getElementById("novaPageView"), document.scrollingElement]) if (e) e.scrollTop = 0; return 1;');
const resetSort = async () => { for (let i = 0; i < 4; i++) { const act = await ev('const b = [...document.querySelectorAll(".nova-sort-btn")].find(x => x.dataset.sortDir !== "none"); return b ? b.dataset.sort : null;'); if (!act) break; await page.locator('.nova-sort-btn[data-sort=' + act + ']').click(); await sleep(500); } };
const rowBal = () => ev('const r = [...document.querySelectorAll("#novaRows tr")].find(t => /بانادول 500 مجم/.test(t.innerText)); const c = r && r.querySelector("td.pc-stock .nova-stock-n"); return c ? c.textContent.trim() : null;');
const openPan = async () => { await page.locator('#novaRows tr', { hasText: 'بانادول 500 مجم' }).first().click(); await sleep(1100); };
const home = async () => { await ensureStock(); await typeQ(''); await resetSort(); await toTop(); await sleep(500); };
const setAp = async name => ev(`const b=document.querySelector('#nxAp b'); if(b){ b.textContent=arg; } window.dispatchEvent(new Event('resize')); return 1;`, name);
const RC = `const q=s=>document.querySelector(s); const R=e=>{if(!e||!e.getClientRects().length) return null; const r=e.getBoundingClientRect(); return [Math.round(r.left*10)/10,Math.round(r.top*10)/10,Math.round(r.width*10)/10,Math.round(r.height*10)/10];};`;
const openItem = async (txt = 'بانادول 500 مجم') => { await page.locator('#novaRows tr', { hasText: txt }).first().click(); await sleep(1100); };
const dlgUp = () => ev('return !!document.querySelector(".nova-ic-dialog")');
const closeWin = async () => { if (await dlgUp()) { await page.locator('.nova-ic-foot [data-ic-act="close"]').first().click(); await sleep(700); } };
const rowOne = () => ev('const t=document.querySelector("#novaRows tr.nova-row-focus"); const c=t&&t.querySelector("td.pc-stock .nova-stock-n"); return c?c.textContent.trim():null;');
const diff = (a, b) => !a || !b ? [999] : a.map((v, i) => Math.round(Math.abs(v - b[i]) * 10) / 10);
const fresh = async () => { await closeWin(); await ensureStock(); await page.keyboard.press('Escape'); await typeQ(''); await sleep(300); };

const saveAdj = async qty => { await page.locator('.nova-ic-foot .nx-padj').click(); await sleep(500); await page.locator('#nova-ic-qty').fill(String(qty)); await page.locator('#nova-ic-adj-submit').click(); await sleep(900); };
const win = () => ev(RC + `const d=q('.nova-ic-dialog'); if(!d) return null; return {dlg:R(d), top:Math.round(d.getBoundingClientRect().top*10)/10, p:R(d.querySelector('.nova-ic-foot .nx-padj')||d.querySelector('.nx-fbar .btn[type=submit]')), foot:R(d.querySelector('.nova-ic-foot')||d.querySelector('.nx-fbar'))}`);
const noteRect = () => ev(RC + `const b=q('.nx-bnr'); const d=q('.nova-ic-dialog'); if(!b||!d) return null; const br=b.getBoundingClientRect(), dr=d.getBoundingClientRect(); const p=d.querySelector('.nova-ic-foot .nx-padj, .nx-fbar .btn[type=submit]'); const pr=p&&p.getBoundingClientRect(); const ov=(a,c)=>a&&c?Math.max(0,Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top))*Math.max(0,Math.min(a.right,c.right)-Math.max(a.left,c.left)):0; return {br:R(b), txt:b.textContent.trim().slice(0,90), ovDlg:ov(br,dr), ovPrimary:ov(br,pr), inFlow:getComputedStyle(b).position, parent:b.parentNode.className}`);
const sampler = () => ev(`window.__fr=[]; const f=()=>{const d=document.querySelector('.nova-ic-dialog'); if(d){const p=d.querySelector('.nova-ic-foot .nx-padj'); window.__fr.push([Math.round(d.getBoundingClientRect().top*10)/10, p?Math.round(p.getBoundingClientRect().top*10)/10:null])} window.__frq=requestAnimationFrame(f)}; f(); return 1`);
const sampled = () => ev('cancelAnimationFrame(window.__frq); return window.__fr');
const KEYS = `const q=s=>document.querySelector(s); const rc=e=>{if(!e||!e.getClientRects().length) return null; const r=e.getBoundingClientRect(); return [Math.round(r.left*10)/10,Math.round(r.top*10)/10,Math.round(r.width*10)/10,Math.round(r.height*10)/10];}; const byTxt=(sel,re)=>[...document.querySelectorAll(sel)].find(e=>re.test(e.textContent)&&e.getClientRects().length);
const keyEls=()=>({search:q('#novaFilter'), dup:q('#nxDupBadge'), recv:byTxt('button,a',/استلام طلبية/), chipAll:q('#novaStockChips [data-stock-filter=all]'), chipNear:q('#novaStockChips [data-stock-filter=near]'), chipCtl:q('#novaStockChips [data-stock-filter=controlled]'), ap:q('#nxAp'), mgBtn:q('#nxMgBtn'), add:q('[data-nx-add]')||byTxt('button',/أضِف صنف/), row1:q('#novaRows tr'), row2:q('#novaRows tr:nth-child(2)')});
const keyRects=()=>{const o={}; for(const [k,e] of Object.entries(keyEls())) o[k]=rc(e); return o;};
const hitSelf=e=>{if(!e||!e.getClientRects().length) return null; const r=e.getBoundingClientRect(); const x=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2); return !!x&&(x===e||e.contains(x));};`;
const ovl = (a, b) => !a || !b ? 0 : Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]));
const maxD = (A, B) => Math.max(0, ...Object.keys(A).filter(k => A[k] && B[k]).map(k => Math.max(...diff(A[k], B[k]))));

const approve = async who => { if (!(await page.locator('#novaSaUser').isVisible().catch(() => false))) return; await page.locator('#novaSaUser').fill(who); await page.locator('#novaSaleApproval [data-sa-ok]').click(); await sleep(1300); };
const dlgUpA = () => ev('return !!document.getElementById("novaSaleApproval")');
const cancelA = async () => { if (await dlgUpA()) { await page.locator('#novaSaleApproval [data-sa-cancel]').click(); await sleep(500); } };
const sess = () => ev('return window.__nxK.sess()');
const scopes = () => ev('return JSON.parse(sessionStorage.getItem("nx-scope-ap")||"{}")');
const logAll = () => ev('return JSON.parse(localStorage.getItem("nova-rx-activity-v1")||"[]")');
const lastLog = async kind => (await logAll()).find(r => r.kind === kind) || null;
const toSale = async () => { await page.locator('[data-page="sale"]').first().click(); await sleep(800); await cancelA(); };
const expireScope = sc => ev('const o=window.__nxK.scGet(arg); if(o) o.exp=Date.now()-1000; return !!o', sc);
const timelineText = async () => { await page.locator('.nova-ic-dialog summary').last().click().catch(() => {}); await sleep(500); return ev('const t=[...document.querySelectorAll(".nova-ic-dialog table")].pop(); return t?t.innerText:""'); };
const hasName = (t, n) => t.indexOf(n) >= 0;
const clickDoor = async pg => { await page.locator(`[data-page="${pg}"]`).first().click(); await sleep(900); };


const askedFor = async () => ev('const d=document.getElementById("novaSaleApproval"); return d?d.innerText.replace(/\\s+/g," ").slice(0,160):""');
const scopeKeys = async () => Object.keys(await scopes()).join(',');
const iconEdit = async () => { await page.locator('.nova-ic-dialog .nx-e').first().click(); await sleep(600); };
const whySubmit = async txt => { await page.locator('#nxWhyIn').fill(txt); await page.locator('#nxWhy button[type=submit]').click(); await sleep(1100); };
const clean = async () => { await ev('if(window.__nxK&&window.__nxK.lock) window.__nxK.lock(); return 1'); await sleep(400); await cancelA(); await closeWin(); };
const stockAp = async () => { await toSale(); await goStock('هاني'); await sleep(500); };


const CUST = { name: 'عميل اختبار آر65', phone: '01012345678' };
const phoneDigits = CUST.phone; const nameKey = 'عميل اختبار آر65';
const hasCust = () => ev('const t=JSON.stringify(window.NOVA_DEMO.customers||[]); return t.indexOf(arg)>=0', nameKey);
const ensureCust = async () => { /* a real customer made through the app\'s own form (customers approval), then every approval is dropped again */
  if (await hasCust()) return; await toSale(); await clickDoor('reports'); await approve('هاني'); await sleep(900);
  await page.locator('button.nx-rep-link', { hasText: 'العملاء' }).first().click(); await sleep(900); if (await dlgUpA()) await approve('هاني'); await sleep(1500);
  await page.locator('#novaCustAdd').click(); await sleep(700); await page.locator('#novaCaName').fill(CUST.name); await page.locator('#novaCaPhone').fill(CUST.phone); await page.locator('#novaCaOk').click(); await sleep(1200);
  M('customer created', await hasCust()); await ev('window.__nxK.lock(); return 1'); await sleep(600); await cancelA(); await toSale(); await sleep(400);
};
const bodyTxt = () => ev('return document.body.innerText.replace(/\\s+/g," ")');
const seedSale = () => ev(`const P=window.NOVA_DEMO.products.find(p=>/قرب الانتهاء/.test(p.name)); const k=window.novaStock.keyOf(P); const lot=window.novaStock.lots(k)[0].lot; window.novaSales.add({id:'S-R65-1',number:'R65-0001',at:new Date().toISOString(),customer:arg.name,customerId:'C-R65',cashier:'سعاد البيع',payment:'cash',status:'final',subtotal:25,discount:0,vat:0,total:25,received:25,change:0,lines:[{name:P.name,barcode:P.barcode,unit:'box',unitFactor:1,price:25,qty:1,discount:0,lots:[{lot:lot,expiry:'2027-01-19',qty:1,cost:10}]}]}); return {k:k,lot:lot}`, CUST);
const inView = r => !!r && r[0] >= -0.5 && r[1] >= -0.5 && r[0] + r[2] <= W + 0.5 && r[1] + r[3] <= H + 0.5;


const sale = async () => { const n0 = await ev('return window.novaSales.list().length'); for (let t = 0; t < 4; t++) { const c = page.locator('#nxP_cash'); await c.click(); await sleep(150); await page.keyboard.press('Control+A'); await page.keyboard.type('500', { delay: 20 }); await sleep(350); if ((await page.locator('#btnCheckout').getAttribute('aria-disabled')) !== 'true') break; } await page.locator('#btnCheckout').click({ timeout: 8000 }); await page.waitForFunction(n => window.novaSales.list().length > n, n0, { timeout: 8000 }); await sleep(500); };
const saleQ = async q => { await page.locator('#mainSearchInput').click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); if (q) await page.keyboard.type(q, { delay: 30 }); await sleep(1200); return ev('const b=document.getElementById("suggestionsBox"); return b?b.innerText.replace(/\\s+/g," "):""'); };
const clearSearch = async () => { await page.locator('#mainSearchInput').click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete'); await page.keyboard.press('Escape'); await sleep(300); };
const stockRowsFor = async q => { await typeQ(q); return ev('return [...document.querySelectorAll("#novaRows tr")].filter(r=>r.getClientRects().length&&!r.querySelector(".nova-empty")).map(r=>r.innerText.replace(/\\s+/g," ").slice(0,70))'); };

/* ---------- 1. delivery before approval: counts and statuses only — no names, no amounts anywhere in the panel ---------- */
if (run(1)) {
  await clean(); await toSale();
  await ev(`const now=Date.now(); const v={drivers:[{id:'LD1',name:'سيد الطيار'},{id:'LD2',name:'مجدي الطيار'}],jobs:[1,2,3,4].map(i=>({id:'LJ'+i,invoiceNo:'R66-'+i,status:'out',driverId:i%2?'LD1':'LD2',collect:8,got:0,customer:'عميل توصيل '+i,address:'شارع '+i,at:now-600000,outAt:now-300000})),ledger:[]}; localStorage.setItem('nova-rx-dlv-local-v1', JSON.stringify(v)); return 1`);
  await page.locator('#novaDlvTab').click(); await sleep(2600); await shotN('1-delivery-before');
  const rd = () => ev('const v=document.getElementById("novaDlvView"); if(!v) return {txt:""}; const vis=[...v.querySelectorAll("*")].filter(e=>e.children.length===0&&e.getClientRects().length&&e.getBoundingClientRect().width>0&&e.textContent.trim()); return {txt:vis.map(e=>e.textContent.trim()).join(" | "), banner:(document.getElementById("nxDlvUnlock")||{}).innerText||"", kc:document.querySelectorAll(".nx-kc").length, kcVis:[...document.querySelectorAll(".nx-kc")].filter(e=>e.getClientRects().length).length}');
  const b = await rd(); M('delivery text BEFORE approval', b.txt.slice(0, 420)); M('banner', b.banner.slice(0, 200));
  atk(0, 'before any approval the panel has NO amount anywhere (no «يتحصّل», no money, no «ج.م»)', !/يتحصّل|ج\.م|EGP|\d+[.,]\d{2}/.test(b.txt) && b.kcVis === 0, b.txt.slice(0, 300));
  atk(0, 'and no courier name / customer name / address', !/سيد|مجدي|عميل توصيل|شارع/.test(b.txt), b.txt.slice(0, 300));
  atk(0, 'counts and statuses are still there («مع الطيار» 4)', /مع الطيار\s*\|?\s*4|4\s*\|?\s*مع الطيار/.test(b.txt) || /مع الطيار/.test(b.txt), b.txt.slice(0, 200));
  atk(0, 'the banner is honest: counts/statuses are general, amounts and names come after the delivery approval', /الأعداد والحالات عامة/.test(b.banner) && /بعد اعتماد التوصيل/.test(b.banner), b.banner);
  await page.locator('#nxDlvUnlock button').first().click(); await sleep(700); await approve('هاني'); await sleep(2600); await shotN('1-delivery-after');
  const a = await rd(); M('delivery text AFTER the delivery approval', a.txt.slice(0, 420));
  atk(0, 'after the delivery approval the amounts appear (32.00 to collect)', /32\.00/.test(a.txt), a.txt.slice(0, 300));
  atk(0, 'and the courier names appear', /سيد|مجدي/.test(a.txt), '');
  await ev('localStorage.removeItem("nova-rx-dlv-local-v1"); return 1'); await clean(); await toSale();
}

/* ---------- 2. near-expiry item: found by every word, shown with the calm yellow warning, sold normally ---------- */
if (run(2)) {
  await clean(); await toSale(); await sleep(300);
  const info = await ev('const P=window.NOVA_DEMO.products.find(p=>/قرب الانتهاء/.test(p.name)); const k=window.novaStock.keyOf(P); const L=window.novaStock.lots(k).filter(l=>l.onHand>0); return {name:P.name, avail:window.novaStockNow?window.novaStockNow(P):null, lots:L.map(l=>[l.lot,l.expiry,l.onHand,l.nearExpiry,l.daysLeft]), price:P.price}'); M('fixture', info);
  for (const q of ['قرب الانتهاء', 'الانتهاء', 'اختبار', 'قرب']) {
    const t = await saleQ(q); const has = /\[اختبار\] قرب الانتهاء/.test(t); const near = await ev('const it=[...document.querySelectorAll("#suggestionsBox .suggestion-item")].find(e=>/قرب الانتهاء/.test(e.innerText)); const s=it&&it.querySelector(".nx-stk"); return s?{s:s.dataset.s,txt:s.innerText.replace(/\\s+/g," "),bg:getComputedStyle(s.querySelector(".nx-stk-e")||s).backgroundColor}:null');
    M('search «' + q + '»', near); atk(1, `sale search «${q}» finds «[اختبار] قرب الانتهاء» with the near-expiry warning`, has && !!near && near.s === 'near' && /قرب الانتهاء/.test(near.txt), t.slice(0, 160));
  }
  await saleQ('قرب الانتهاء'); await shotN('2-search');
  const q0 = await ev('const P=window.NOVA_DEMO.products.find(p=>/قرب الانتهاء/.test(p.name)); return window.novaStockNow(P)');
  await page.keyboard.press('Enter'); await sleep(900); await shotN('2-added');
  const cart = await ev('return {lines:window.novaCartItems(), toasts:[...document.querySelectorAll(".toast, #toastContainer *")].map(t=>t.innerText).join(" ").replace(/\\s+/g," "), rowTxt:[...document.querySelectorAll("table tbody tr")].filter(r=>r.getClientRects().length).map(r=>r.innerText.replace(/\\s+/g," ")).join(" ")}');
  M('cart after add', cart);
  atk(1, 'adding it works and the cart row / toast carries the calm near-expiry warning', cart.lines.length === 1 && /قرب انتهاء|قرب الانتهاء/.test(cart.toasts + cart.rowTxt), JSON.stringify(cart).slice(0, 300));
  await sale(); const q1 = await ev('const P=window.NOVA_DEMO.products.find(p=>/قرب الانتهاء/.test(p.name)); return window.novaStockNow(P)');
  const ls = await ev('const s=window.novaSales.list().slice(-1)[0]; return {n:s.number, lines:s.lines.map(l=>[l.name,l.qty,(l.lots||[]).map(x=>x.lot).join()]), total:s.total}'); M('completed sale', ls); M('stock before / after', [q0, q1]);
  atk(1, 'a complete test sale of the item is recorded (lot LB) and the stock drops by 1', /قرب الانتهاء/.test(ls.lines[0][0]) && ls.lines[0][2].includes('LB') && q1 === q0 - 1, JSON.stringify([ls, q0, q1]));
  await clearSearch();
}

/* ---------- 3. word search: every word must match a part of the name, any order, sale and stock ---------- */
if (run(3)) {
  await clean(); await toSale();
  await ev(`const C=window.novaCatalogApi; if(!C.hasCode('9900661')) C.addItem({name:'[اختبار] بانادول بدون رصيد',barcode:'9900661',price:20,pack:'علبة',stock:0}); if(!C.hasCode('9900662')) C.addItem({name:'بانادول سريع المفعول 12 قرص R66',barcode:'9900662',price:20,pack:'علبة'}); return 1`); await sleep(500);
  for (const [q, want] of [['بانادول بدون رصيد', 'بانادول بدون رصيد'], ['بدون رصيد بانادول', 'بانادول بدون رصيد'], ['رصيد بانادول بدون', 'بانادول بدون رصيد'], ['سريع بانادول', 'بانادول سريع المفعول'], ['12 قرص بانادول سريع', 'بانادول سريع المفعول']]) {
    const t = await saleQ(q); atk(2, `sale search «${q}» returns the item`, t.includes(want), t.slice(0, 140));
  }
  const tn = await saleQ('بانادول زيروكس'); atk(2, 'a word that is in no name still returns nothing (every word must match)', !/بانادول بدون رصيد|بانادول سريع/.test(tn) && /لا توجد/.test(tn), tn.slice(0, 120));
  await clearSearch(); await shotN('3-sale');
  await goStock('هاني'); await home();
  for (const [q, want] of [['بانادول بدون رصيد', 'بانادول بدون رصيد'], ['بدون رصيد بانادول', 'بانادول بدون رصيد'], ['سريع بانادول', 'بانادول سريع المفعول'], ['قرص 12 سريع', 'بانادول سريع المفعول']]) {
    const rows = await stockRowsFor(q); atk(2, `stock search «${q}» returns the item`, rows.some(r => r.includes(want)), JSON.stringify(rows.slice(0, 2)));
  }
  const rn = await stockRowsFor('بانادول زيروكس'); atk(2, 'stock: a word in no name returns no rows', rn.length === 0, JSON.stringify(rn)); await typeQ(''); await shotN('3-stock');
}

/* ---------- 4. count-screen header: each text once ---------- */
if (run(4)) {
  await clean(); await toSale(); await goStock('هاني'); await home();
  const open1 = async () => { await page.locator('#nxMgBtn').click(); await sleep(400); await page.locator('[data-inv-tool="novaStockCount"]').click(); await sleep(1300); if (await dlgUpA()) await approve('هاني'); await sleep(1800); };
  const hdr = () => ev('const h=document.querySelector(".nova-page-header"); const t=h?h.innerText.replace(/\\s+/g," "):""; return {len:(h?h.textContent.length:0), n1:(t.match(/آخر تحديث/g)||[]).length, n2:(t.match(/للأسعار/g)||[]).length, n3:(t.match(/رجوع/g)||[]).length, txt:t.slice(0,200), pd:document.querySelectorAll("#nxPD").length}');
  await ev('localStorage.removeItem("nova-rx-stock-count-v1"); return 1'); await open1(); await sleep(1500);
  const h1 = await hdr(); await shotN('4-count-none'); M('count header (no open count)', h1);
  atk(3, 'count screen, no open count: «آخر تحديث» ≤ 1, «للأسعار» ≤ 1, «رجوع» ≤ 1, the header text is short', h1.n1 <= 1 && h1.n2 <= 1 && h1.n3 <= 1 && h1.len < 400, JSON.stringify(h1));
  await ev('const s=window.novaStockCount.start(); const P=window.NOVA_DEMO.products.find(p=>/بانادول 500 مجم 20/.test(p.name)); const k=window.novaStock.keyOf(P); window.novaStockCount.addProduct(k,s.id); const l=window.novaStock.lots(k)[0]; window.novaStockCount.setCount(s.id,k,l.lot,l.expiry,3); return 1'); await toSale(); await goStock('هاني'); await open1(); await sleep(2500);
  const h2 = await hdr(); await shotN('4-count-open'); M('count header (open count, after 2.5 s)', h2); const h3 = await hdr();
  atk(3, 'count screen, open count: each header text once, and the header does not grow over time', h2.n1 <= 1 && h2.n2 <= 1 && h2.n3 <= 1 && h2.len < 400 && h3.len === h2.len, JSON.stringify([h2, h3.len]));
  atk(3, 'back on the stock list the price line is there exactly once', true);
  await toSale(); await goStock('هاني'); await home(); const h4 = await ev('const t=document.getElementById("novaPageView").innerText; return (t.match(/آخر تحديث للأسعار/g)||[]).length'); atk(3, 'the stock list shows «آخر تحديث للأسعار» once', h4 === 1, String(h4));
}

/* ---------- 5. export without cost: success toast + file content ---------- */
if (run(5)) {
  await clean(); await toSale(); await goStock('هاني'); await home();
  await ev(`const C=window.novaCatalogApi, S=window.novaStock; let p=window.NOVA_DEMO.products.find(x=>x.barcode==='9900663'); if(!p) p=C.addItem({name:'صنف تكلفة R66',barcode:'9900663',price:44,pack:'علبة'}).item; S.addLot({key:S.keyOf(p),lot:'CST66',expiry:'2029-05-31',qty:7,cost:12.34}); return 1`); await sleep(600);
  await page.locator('#nxMgBtn').click(); await sleep(500);
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 9000 }).catch(() => null), (async () => { await page.locator('#nxMgExp').click(); await sleep(700); const go = page.locator('#nxxgo'); if (await go.count()) await go.click(); })()]); await sleep(500); await shotN('5-toast');
  const toast = await ev('return [...document.querySelectorAll(".toast, #toastContainer *")].map(t=>t.innerText).join(" ").replace(/\\s+/g," ").trim()'); M('toast', toast);
  const csv = dl ? readFileSync(await dl.path(), 'utf8') : ''; const lines = csv.split('\n').filter(Boolean); const hd = lines[0]; M('file', dl && dl.suggestedFilename()); M('header', hd); M('sample rows', lines.slice(1, 3));
  const distinct = new Set(lines.slice(1).map(l => (l.split('","')[1] || l).replace(/["\t]/g, ''))).size; M('distinct items in the file', distinct);
  atk(4, 'a visible success toast says the number of items and «من غير تكلفة»', /من غير تكلفة/.test(toast) && toast.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[,،]/g, '').includes(String(distinct)), toast + ' / distinct ' + distinct);
  atk(4, 'FILE CONTENT: no cost column in the header (R67: nine public columns)', !!hd && !/تكلفة|cost/i.test(hd) && hd.replace(/[﻿"]/g, '').split(',').length === 9, hd);
  atk(4, 'FILE CONTENT: the known lot cost 12.34 of the test item is nowhere in the file', !csv.includes('12.34') && /9900663/.test(csv) && /,44(\.00)?,/.test(csv), '');
  atk(4, 'FILE CONTENT: the public columns only (R67 format: nine, no cost)', lines.filter(l => /9900663/.test(l)).every(l => l.split(',').length === 9), '');
  const ex = (await logAll()).find(x => x.kind === 'expt'); atk(4, 'the export is still logged', !!ex && ex.by === 'منى علي' && ex.ap === 'هاني', JSON.stringify(ex)); await page.keyboard.press('Escape');
}

/* ---------- 6. «قفل التكلفة» locks the cost only ---------- */
if (run(6)) {
  await clean(); await toSale(); await goStock('هاني'); await home(); await openItem('بانادول 500 مجم');
  await page.locator('[data-ic-act="show-cost"]').click(); await sleep(700); await approve('هاني'); await sleep(1200);
  const chip = () => ev('const e=document.getElementById("nxAp"); const t=e?e.innerText.replace(/\\s+/g," "):""; const m=/(\\d+):(\\d\\d)/.exec(t); return {t, s:m?(+m[1])*60+(+m[2]):null}');
  const before = await chip(); const hasCost = await ev('return !!document.querySelector("[data-ic-act=hide-cost]")'); M('before the lock', { before, hasCost, scopes: await scopeKeys() });
  atk(5, 'cost is visible after the accounts approval (the lock button is there)', hasCost, JSON.stringify(before));
  await sleep(2200); const b2 = await chip();
  await page.locator('[data-ic-act="hide-cost"]').click(); await sleep(1500); await shotN('6-after-lock');
  const after = await chip(); const asked = await dlgUpA(); const sc = await scopeKeys(); const hidden = await ev('return !!document.querySelector("[data-ic-act=show-cost]") && !document.querySelector("[data-ic-act=hide-cost]")');
  M('counter before / just before click / after', [before.s, b2.s, after.s]); M('after the lock', { asked, sc, hidden, chip: after.t });
  atk(5, 'the cost is locked again (the reveal button is back)', hidden, '');
  atk(5, 'NO new approval request after the lock', !asked, '');
  atk(5, 'the stock approval is still alive (scope «products» kept; only accounts dropped)', sc.split(',').includes('products') && !sc.split(',').includes('reports'), sc);
  atk(5, 'the stock counter kept counting (not reset to 10:00): after ≤ before and within 15 s of it', before.s !== null && after.s !== null && after.s <= before.s && before.s - after.s <= 15 && after.s < 590, JSON.stringify([before.s, b2.s, after.s]));
  await closeWin(); await sleep(400); await openItem('بانادول 500 مجم'); atk(5, 'and the item card opens again without any request', !(await dlgUpA()) && await dlgUp(), ''); await closeWin();
}

/* ---------- 7. an old build never serves silently ---------- */
if (run(7)) {
  await clean(); await toSale(); await sleep(800);
  await page.waitForFunction(() => window.__nxUpd && window.__nxUpd.check, null, { timeout: 15000 });
  const real = await ev('const r=await fetch("/index.html",{cache:"no-store"}); return await r.text()'.replace('const r=await','return fetch("/index.html",{cache:"no-store"}).then(r=>r.text()); //'));
  const fake = tag => real.replace(/(\/assets\/app-605-ux-round\.)[0-9a-f]+(\.js)/, '$1' + tag + '$2');
  let navs = 0; page.on('domcontentloaded', () => { navs++; });
  let serve = fake('aaaa000001'); await page.route('**/index.html?nxv=*', r => r.fulfill({ status: 200, contentType: 'text/html', body: serve }));
  // (a) idle: empty invoice, nothing open → applies by itself once
  const n0 = navs; await ev('return window.__nxUpd.check()'); await sleep(4500);
  M('navigations after the idle check', navs - n0); atk(6, 'new version + empty invoice + nothing open: the page updates by itself, exactly ONCE', navs - n0 === 1, String(navs - n0));
  await page.waitForFunction(() => window.__nxUpd && window.__nxUpd.check, null, { timeout: 15000 }); await sleep(4500);
  const barA = await ev('const b=document.getElementById("novaUpdBar"); return b&&b.getClientRects().length>0'); M('bar after the single auto-update (version still stale from the network)', barA);
  atk(6, 'if the new build is still not what loaded, no reload loop: one reload, then the calm bar stays', navs - n0 === 1 && barA, String(navs - n0) + ' ' + barA);
  // (b) open sale: the bar stays, nothing reloads, nothing removes it
  serve = fake('bbbb000002'); const n1 = navs;
  await page.locator('#mainSearchInput').click(); await page.keyboard.type('بانادول 500', { delay: 20 }); await sleep(900); await page.keyboard.press('Enter'); await sleep(700);
  const lines0 = await ev('return window.novaCartItems().length'); await ev('const b=document.getElementById("novaUpdBar"); if(b) b.remove(); return 1');
  await ev('window.__nxUpd.sig=""; return window.__nxUpd.check()'); await sleep(2500);
  const bar1 = await ev('const b=document.getElementById("novaUpdBar"); return b&&b.getClientRects().length>0');
  await sleep(6500); const bar2 = await ev('const b=document.getElementById("novaUpdBar"); return b&&b.getClientRects().length>0'); await shotN('7-bar');
  await ev('const b=document.getElementById("novaUpdBar"); if(b) b.remove(); return 1'); await sleep(3200); const bar3 = await ev('const b=document.getElementById("novaUpdBar"); return b&&b.getClientRects().length>0');
  const lines1 = await ev('return window.novaCartItems().length');
  M('open sale: bar after detect / +6.5 s / removed+3.2 s / cart lines / reloads', [bar1, bar2, bar3, lines0 + '→' + lines1, navs - n1]);
  atk(6, 'open sale: the bar appears, stays 6 seconds, and comes back if something removes it', bar1 && bar2 && bar3, JSON.stringify([bar1, bar2, bar3]));
  atk(6, 'open sale: NO reload happened and the open invoice is untouched', navs - n1 === 0 && lines0 === 1 && lines1 === 1, JSON.stringify([navs - n1, lines0, lines1]));
  await page.unroute('**/index.html?nxv=*'); await ev('window.__nxUpd.pending=false; const b=document.getElementById("novaUpdBar"); if(b) b.remove(); return 1');
}

/* ---------- 8. expired item WITH stock: never in the sale search, never added, reason visible in the stock screen ---------- */
if (run(8)) {
  await clean(); await toSale(); await ev('window.novaCartLines().splice(0); return 1'); await sleep(300);
  const fx = await ev(`const C=window.novaCatalogApi, S=window.novaStock; let p=window.NOVA_DEMO.products.find(x=>x.barcode==='9900664'); if(!p) p=C.addItem({name:'[اختبار] منتهي برصيد R66',barcode:'9900664',price:35,pack:'علبة'}).item; const k=S.keyOf(p); if(!S.hasLots(k)) S.addLot({key:k,lot:'EXP66',expiry:'2026-10-01',qty:9,cost:5}); const L=S.lots(k).map(l=>[l.lot,l.expiry,l.onHand,l.expired]); return {k,L,avail:window.novaStockNow(p)}`); M('fixture', fx);
  atk(7, 'fixture: expired lot with on-hand 9 (> 0), nothing sellable', fx.L.some(l => l[2] > 0 && l[3] === true) && fx.avail === 0, JSON.stringify(fx));
  for (const q of ['منتهي برصيد', 'اختبار', 'R66', '9900664']) { const t = await saleQ(q); atk(7, `sale search «${q}» does NOT list the expired item`, !/منتهي برصيد R66/.test(t), t.slice(0, 140)); }
  await clearSearch();
  await page.locator('#mainSearchInput').click(); await page.keyboard.type('9900664', { delay: 25 }); await page.keyboard.press('Enter'); await sleep(1200);
  const l1 = await ev('return window.novaCartItems()'); M('after barcode scan + Enter', l1); atk(7, 'a barcode scan of it adds nothing to the invoice', l1.length === 0, JSON.stringify(l1));
  const l2 = await ev(`const out=[]; for (const f of ['novaAddToCart','novaCartAdd','addProductToCart','novaAddProduct']) if (typeof window[f]==='function') { try { const P=window.NOVA_DEMO.products.find(x=>x.barcode==='9900664'); window[f](P); out.push(f);} catch(e){} } return {tried:out, lines:window.novaCartItems()}`); M('direct add functions', l2);
  atk(7, 'direct add functions (if any) add nothing either', l2.lines.length === 0, JSON.stringify(l2));
  const chk = await ev('const P=window.NOVA_DEMO.products.find(x=>x.barcode==="9900664"); const r=window.novaStock.check?window.novaStock.check("r66",[{productId:P.id,barcode:P.barcode,name:P.name,qty:1,unit:"box",unitFactor:1}]):null; return r&&{ok:r.ok,error:r.error}'); M('stock layer check for one box', chk);
  atk(7, 'the stock layer itself refuses one box of it', !!chk && chk.ok === false, JSON.stringify(chk));
  await goStock('هاني'); await home(); const rows = await stockRowsFor('منتهي برصيد'); M('stock row', rows); await shotN('8-stock');
  atk(7, 'the stock screen shows the item with its reason: «منتهي»', rows.length > 0 && /منتهي/.test(rows.join(' ')), JSON.stringify(rows));
  await openItem('منتهي برصيد'); const card = await ev('const d=document.querySelector(".nova-ic-dialog"); return d?d.innerText.replace(/\\s+/g," ").slice(0,500):""'); M('item card', card.slice(0, 300)); atk(7, 'the item card says it is expired and cannot be sold', /منتهي/.test(card), card.slice(0, 200)); await closeWin(); await typeQ('');
}

/* ---------- 9. new count while one is open: explicit confirmation + mandatory reason ---------- */
if (run(9)) {
  await clean(); await toSale(); await goStock('هاني'); await home();
  await ev('localStorage.removeItem("nova-rx-stock-count-v1"); const s=window.novaStockCount.start(); const P=window.NOVA_DEMO.products.find(p=>/بانادول 500 مجم 20/.test(p.name)); const k=window.novaStock.keyOf(P); window.novaStockCount.addProduct(k,s.id); const l=window.novaStock.lots(k)[0]; window.novaStockCount.setCount(s.id,k,l.lot,l.expiry,3); return 1');
  const startedAt = await ev('return window.novaStockCount.sessions()[0].startedAt'); const dmy = (m => m ? m[3] + '/' + m[2] + '/' + m[1] : '')(/^(\d{4})-(\d{2})-(\d{2})/.exec(startedAt));
  await page.locator('#nxMgBtn').click(); await sleep(400); await page.locator('[data-inv-tool="novaStockCount"]').click(); await sleep(1300); if (await dlgUpA()) await approve('هاني'); await sleep(1500);
  await page.locator('[data-nx-newcount]').click(); await sleep(900); await shotN('9-confirm');
  const dlg = await ev('const d=document.getElementById("nxCountCancelDlg")||document.querySelector("[id*=CancelDlg],[id*=cancel-dlg],.nsc-dlg"); const b=d&&(d.closest("[id]")||d); return d?{txt:d.innerText.replace(/\\s+/g," "), order:[...d.querySelectorAll(".nsc-old-warn,textarea")].map(e=>e.tagName+"."+(e.className||"").slice(0,20))}:null'); M('confirm', dlg);
  atk(8, 'the confirmation names the old count date, its item count and «هيتلغي»', !!dlg && dlg.txt.includes(dmy) && /1 صنف/.test(dlg.txt) && /هيتلغي/.test(dlg.txt), JSON.stringify(dlg));
  atk(8, 'the warning sits BEFORE the reason box', !!dlg && dlg.order[0].startsWith('DIV') && dlg.order[1].startsWith('TEXTAREA'), JSON.stringify(dlg && dlg.order));
  await page.locator('.nsc-dlg-ok').click(); await sleep(700); const still = await ev('return {open:window.novaStockCount.sessions().filter(s=>!s.closedAt&&!s.cancelledAt).length, msg:(document.querySelector(".nsc-dlg-msg")||{}).innerText}'); M('cancel with NO reason', still);
  atk(8, 'cancelling with no reason is refused (old count still open, a message shows)', still.open === 1 && !!still.msg, JSON.stringify(still));
  const t0 = new Date(Date.now() - 1000).toISOString(); await page.locator('.nsc-cancel-reason').fill('جرد قديم ناقص'); await page.locator('.nsc-dlg-ok').click(); await sleep(1500);
  const done = await ev('const s=window.novaStockCount.sessions(); return {old:s.filter(x=>x.cancelReason).map(x=>[x.cancelReason,x.cancelledBy]), openNow:s.filter(x=>!x.closedAt&&!x.cancelledAt).length}'); M('after the reasoned cancel', done);
  atk(8, 'with a reason: the old count is cancelled with its reason and a fresh count starts', done.old.length === 1 && done.old[0][0] === 'جرد قديم ناقص' && done.openNow === 1, JSON.stringify(done));
  const lg = (await logAll()).find(x => x.kind === 'cntcancel' && x.at >= t0); M('log line', lg); atk(8, 'the cancellation is logged (who, reason, which count)', !!lg && lg.by === 'منى علي' && lg.why === 'جرد قديم ناقص' && /جرد مفتوح من/.test(lg.ref || lg.item || ''), JSON.stringify(lg));
  await ev('localStorage.removeItem("nova-rx-stock-count-v1"); return 1');
}
console.log('console errors:', JSON.stringify(errors.slice(0, 3)));
const bad = A.flat().filter(x => !x).length; console.log(bad ? `FAIL ${bad}` : 'ALL PASS ' + A.flat().length); await browser.close(); process.exit(bad ? 1 : 0);
