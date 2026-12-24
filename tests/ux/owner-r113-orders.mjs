import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const req = createRequire(import.meta.url); let pw; try { pw = req('@playwright/test'); } catch { pw = req('playwright'); }
const { chromium } = pw;
const BASE = (process.env.NOVA_URL || process.env.NOVA_UX_URL || 'http://127.0.0.1:8765/').replace(/\/?$/, '/');
const snap = JSON.parse(readFileSync(new URL('../../data/emergency-stock.json', import.meta.url), 'utf8'));
snap.items.push({ code: '9900021', namear: 'كونكور تجريبي 5 30 حبة', price: 10, units: 200 }, { code: '9900022', namear: 'كونكور تجريبي 10 30 حبة', price: 20, units: 200 }, { code: '9900011', namear: 'صنف حجم تجريبي 100 مل', price: 10, units: 200 }, { code: '9900012', namear: 'صنف حجم تجريبي 200 مل', price: 20, units: 200 }, { code: '9900013', namear: 'صنف وزن تجريبي 5 جم', price: 10, units: 200 }, { code: '9900014', namear: 'صنف وزن تجريبي 10 جم', price: 20, units: 200 }, { code: '9900015', namear: 'صنف تركيز تجريبي 250 مجم', price: 10, units: 200 }, { code: '9900016', namear: 'صنف تركيز تجريبي 500 مجم', price: 20, units: 200 }, { code: '9900001', namear: 'بانادول اكسترا 24 قرص', price: 54, units: 200 }, { code: '9900002', namear: 'فيتامين سي 1000 فوار', price: 55, units: 200 }, { code: '9900003', namear: 'صنف اختبار تسعة واربعين', price: 49, units: 200 });
snap.items.push({ code: '6223001234567', namear: 'شامبو تجريبي 200 مل', price: 55, units: 50 }, { code: '6223009999990', namear: 'صابون تجريبي', price: 20, units: 50 }, { code: '6223009999991', namear: 'بانادول إكسترا أدفانس 500 مجم 24 قرص فوار للمذاب في الماء بطعم الليمون والعسل — عبوة العائلة الكبيرة', price: 60, units: 50 });
snap.items.push({ code: '9970001', namear: 'باراسيتامول 1000مج 20حبة', nameen: 'PARACETAMOL 1000MG 20TAB', price: 30, units: 10 }, { code: '9970002', namear: 'ريفانين باراسيتامول 500مج 24حبة', nameen: 'REVANIN PARACETAMOL 500MG 24TAB', price: 18, units: 6 }, { code: '9970003', namear: 'بانادول ادفاس 24حبة', nameen: 'PANADOL ADVNCE 24TAB', price: 55, units: 0 }, { code: '9970100', namear: 'كونجستال شراب 20حبة', nameen: 'CONGESTAL SYR 20T', price: 7.77, units: 20 }, { code: '9970101', namear: 'صنف بلا شراء 10حبة', nameen: 'NOBUY ITEM 10T', price: 12, units: 3 });
snap.items.push({ code: '9910001', namear: 'ابا لاروش بوساي سيكابلاست بوم بي5 كريم مرطب ومهدئ للبشرة المتهيجة 40مل', price: 900, units: 3, nameen: 'LA ROCHE-POSAY CICAPLAST BAUME B5 REPAIRING SOOTHING CARE B5' }, { code: '9910003', namear: 'ابا فيشي مينرال 89 مقوي حيوية البشرة بحمض الهيالورونيك', price: 700, units: 3, nameen: 'VICHY MINERAL 89 HYALURONIC ACID SKIN FORTIFYING DAILY BOOSTER 50ML' }, { code: '9910002', namear: 'ابا فيتامينات ب المركبة اقراص', price: 55, units: 3, nameen: 'NEUROBION FORTE 100MG VITAMIN B1 B6 B12 FILM COATED TABLETS (.20 F.C. TAB)' });
snap.items.push({ code: '9970200', namear: 'سيتامول 500مجم 20قرص', nameen: 'CITAMOL 500MG 20TAB', price: 14, units: 5 });
const W = +(process.env.FB_W || 1920), H = +(process.env.FB_H || 1080), SHOTS = process.env.SHOTS || '';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'], headless: !process.env.HEADED });
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: +(process.env.DSF || 1), locale: 'ar-EG', serviceWorkers: 'block' });
await ctx.route('**/*', r => { const u = r.request().url(); return u.startsWith(new URL(BASE).origin) || u.startsWith('data:') || u.startsWith('blob:') ? r.continue() : r.abort(); });
const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(String(e.message || e)));
if (!process.env.LIVE) await page.route('**/emergency/stock.json', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(snap) }));
await page.addInitScript(() => { try { if (!sessionStorage.getItem('s')) { localStorage.clear(); sessionStorage.setItem('s', '1'); } localStorage.setItem('nova-rx-language', 'ar'); localStorage.setItem('nova-ux1212', 'on'); localStorage.setItem('nova-fullscreen', 'off'); } catch {} window.print = () => {}; window.NOVA_STOCK_PROBE = true; });
await page.goto(BASE + 'index.html#sale');
await page.waitForFunction(() => window.novaCatalog && window.novaCatalog.source === 'STOCK LIVE' && window.novaPay && window.novaSales, null, { timeout: 30000 }); await page.waitForSelector('#mainSearchInput', { state: 'visible' }); await page.waitForTimeout(1500);
await page.getByRole('button', { name: 'افتح الوردية' }).first().click(); await page.waitForTimeout(600);
await page.locator('.nso-amt').fill('500'); await page.locator('#nsoWho').fill('منى علي'); await page.locator('.nso-actions button[type=submit]').click(); await page.waitForTimeout(3200);
/* packaged fixture made with the app's own API: 3 strips per box, 19.3333 boxes on hand → the balance reads «19 علبة + 1 شريط» */
await page.evaluate(() => { const C = window.novaCatalogApi, S = window.novaStock, U = window.novaUnits; const p = C.addItem({ name: '[اختبار] صنف تغليف 30 قرص', barcode: '9900099', price: 30, pack: 'علبة' }).item; U.setPackaging(p, { stripsPerBox: 3, unitsPerStrip: 10 }); const k = S.keyOf(p), ex = new Date(Date.now() + 400 * 864e5).toISOString().slice(0, 10); S.addLot({ key: k, name: p.name, lot: 'PK', expiry: ex, qty: 20, cost: 5 }); S.adjustFraction({ key: k, lot: 'PK', expiry: ex, qty: -0.6667, cost: 5 }, 'FIX-1/f0'); }); await page.waitForTimeout(500);
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean).map(Number); const run = n => !ONLY.length || ONLY.includes(n);
const A = Array.from({ length: 14 }, () => []); const atk = (i, n, c, d = '') => { A[i].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[item ${i + 1}] ` + n + (c || !d ? '' : '  ' + d.slice(0, 600))); };
const M = (k, v) => console.log('  MEASURED ' + k + ': ' + (typeof v === 'string' ? v : JSON.stringify(v)));
const shotN = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r70-${n}-${W}.png` }); };
const sleep = ms => page.waitForTimeout(ms);
const ev = (body, arg) => page.evaluate(new Function('arg', body), arg);
const page$ = () => page.evaluate(() => document.body.dataset.activePage);
const goStock = async who => { await page.locator('[data-page="products"]').first().click(); await sleep(900); if (await page.locator('#novaSaUser').isVisible().catch(() => false)) { await page.locator('#novaSaUser').fill(who); await page.getByRole('button', { name: 'موافقة' }).first().click(); } await sleep(2200); };
const ensureStock = async () => { if ((await page$()) !== 'products') await goStock('هاني'); else if (!(await page.locator('#novaFilter').isVisible().catch(() => false))) { const b = page.locator('.nova-page-header button, .nova-page-header a').filter({ hasText: 'رجوع' }).first(); if (await b.count()) { await b.click(); await sleep(1300); } if (!(await page.locator('#novaFilter').isVisible().catch(() => false))) { await page.locator('[data-page="sale"]').first().click(); await sleep(700); await goStock('هاني'); } } };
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
const closeWin = async () => { if (await dlgUp()) { await page.locator('.nova-ic-foot [data-ic-act="close"]').first().click({ timeout: 4000 }).catch(async () => { await page.keyboard.press('Escape'); await sleep(300); if (await dlgUp()) await ev('const b=document.querySelector(\'.nova-ic-foot [data-ic-act="close"]\'); if(b) b.click(); return 1'); }); await sleep(700); } };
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

/* R68 fixtures (made with the app's own API; names carry no «[اختبار]» unless the block is about test items) */
await page.evaluate(() => {
  const C = window.novaCatalogApi, S = window.novaStock, day = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  const mk = (o, lots) => { const r = C.addItem(o); if (!r.ok) return null; (lots || []).forEach(l => S.addLot({ key: S.keyOf(r.item), name: r.item.name, lot: l[0], expiry: l[1], qty: l[2], cost: l[3] })); return r.item; };
  mk({ barcode: '6229997000011', name: 'صنف وحيد R68', price: 33, pack: '10' }, [['U1', day(400), 5, 10]]);
  mk({ barcode: '6229997100011', name: 'صنف صلاحية R68', price: 20, pack: '10' }, [['N1', day(20), 10, 12]]);
  mk({ barcode: '6229997200011', name: 'صنف مختلط R68', price: 10, pack: '10' }, [['M1', day(300), 3, 5], ['M2', '2026-08-01', 4, 5]]);
  mk({ barcode: '6229997300011', name: 'صنف استلام R68', price: 40, pack: '10' }, []);
  mk({ barcode: '6229997400011', name: '[اختبار] صنف قيمة R68', price: 100, pack: '10' }, [['T1', day(300), 3, 50]]);
  mk({ barcode: '6229997500011', name: 'صنف قيمة R68', price: 50, pack: '10' }, [['V1', day(300), 6, 20]]);
  window.dispatchEvent(new CustomEvent('nova-catalog'));
});
await sleep(800);
const hdrTxt = () => ev('return document.querySelector(".nova-page-header").innerText.replace(/\\n+/g," | ")');
const menuOpen = async () => { if (!(await ev('return document.querySelector(".inv-rail").classList.contains("nx-mg-open")'))) { await page.locator('#nxMgBtn').click(); await sleep(450); } };
const chipN = k => ev(`const b=document.querySelector('#novaStockChips [data-stock-filter="${k}"] b'); return b? b.textContent.trim():null`);
const num = s => Number(String(s == null ? '' : s).replace(/[^\d.\-]/g, ''));
const dlFile = async (click) => { const [dl] = await Promise.all([page.waitForEvent('download'), click()]); const txt = readFileSync(await dl.path(), 'utf8'); return { name: dl.suggestedFilename(), lines: txt.split('\r\n').filter(Boolean), txt }; };
const askAp = async (who = 'هاني') => { await sleep(500); await approve(who); };
const why = async txt => { await page.locator('#nxWhyIn').fill(txt); await page.locator('#nxWhy button[type=submit]').click(); await sleep(1500); };
const chipX = k => ev(`const b=document.querySelector('#nxX [data-xq="${k}"] [data-xn]'); return b? b.textContent.trim():null`);
const clickX = async k => { await page.locator(`#nxX [data-xq="${k}"]`).first().click(k === 'hz' ? { position: { x: 10, y: 8 } } : {}); await sleep(900); };
const listN = () => ev('return window.__nxFL? window.__nxFL.length : -1');
const names = () => ev('return (window.__nxFL||[]).map(p=>p.name)');
const handleAp = async (reason) => { let idle = 0; for (let i = 0; i < 40 && idle < 4; i++) { if (await page.locator('#novaSaUser').isVisible().catch(() => false)) { idle = 0; await approve('هاني'); } else if (await page.locator('#nxWhyIn').isVisible().catch(() => false)) { idle = 0; await why(reason || 'سبب اختبار R67'); } else { idle++; await sleep(400); } } };
const openTool = async (id) => { await ensureStock(); await typeQ(''); await menuOpen(); await page.locator(`[data-inv-tool="${id}"]`).click(); await sleep(1300); await approve('هاني'); await sleep(1700); };
const CSCAN = `
const lum=c=>{const a=c.map(v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)});return 0.2126*a[0]+0.7152*a[1]+0.0722*a[2]};
const parse=s=>{const m=s.match(/rgba?\\(([^)]+)\\)/);if(!m)return null;const p=m[1].split(',').map(x=>parseFloat(x));return {r:p[0],g:p[1],b:p[2],a:p.length>3?p[3]:1}};
const bgOf=e=>{let x=e;while(x&&x.nodeType===1){const c=parse(getComputedStyle(x).backgroundColor);if(c&&c.a>0.85)return [c.r,c.g,c.b];x=x.parentElement}return [255,255,255]};
const out=[];document.querySelectorAll('button,input,select,textarea,a.btn,[role=button]').forEach(e=>{const r=e.getBoundingClientRect();if(!r.width||!r.height||getComputedStyle(e).visibility==='hidden'||getComputedStyle(e).display==='none')return;if(e.type==='checkbox'||e.type==='radio'||e.type==='file'||e.type==='hidden')return;const cs=getComputedStyle(e);const f=parse(cs.color);if(!f)return;const bg=bgOf(e);const l1=lum([f.r,f.g,f.b]),l2=lum(bg);const ratio=(Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05);const txt=(e.innerText||e.value||e.placeholder||e.getAttribute('aria-label')||'').trim().slice(0,24);if(!txt&&e.tagName!=='INPUT')return;if(ratio<3.2)out.push([e.tagName,e.id||e.className.toString().slice(0,30),txt,ratio.toFixed(2),cs.color,'on',bg.join(','),e.disabled?'disabled':''])});return out`;
const cscan = async (tag) => { const r = await ev(CSCAN); M('contrast ' + tag, r); return r; };
const CTR = `
const lum=c=>{const a=c.map(v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)});return 0.2126*a[0]+0.7152*a[1]+0.0722*a[2]};
const parse=s=>{const m=s.match(/rgba?\\(([^)]+)\\)/);if(!m)return null;const p=m[1].split(/[ ,\\/]+/).map(x=>parseFloat(x));return {r:p[0],g:p[1],b:p[2],a:p.length>3?p[3]:1}};
const bgOf=e=>{let x=e;while(x&&x.nodeType===1){const c=parse(getComputedStyle(x).backgroundColor);if(c&&c.a>0.85)return [c.r,c.g,c.b];x=x.parentElement}return [255,255,255]};
const root=document.querySelector(arg.root)||document.body; const out=[]; const seen=new Set();
const tw=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;
while((n=tw.nextNode())){ const t=n.nodeValue.trim(); if(!t) continue; const e=n.parentElement; if(!e||seen.has(e)) continue; const r=e.getBoundingClientRect(); if(!r.width||!r.height) continue; const cs=getComputedStyle(e); if(cs.visibility==='hidden'||cs.display==='none'||+cs.opacity===0) continue; if(e.closest('script,style,[hidden]')) continue; seen.add(e);
  const f=parse(cs.color); if(!f) continue; const bg=bgOf(e); const fo=f.a<1?[f.r*f.a+bg[0]*(1-f.a),f.g*f.a+bg[1]*(1-f.a),f.b*f.a+bg[2]*(1-f.a)]:[f.r,f.g,f.b]; const l1=lum(fo),l2=lum(bg); const ratio=(Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05); const op=(()=>{let o=1,x=e;while(x&&x.nodeType===1){o*=+getComputedStyle(x).opacity;x=x.parentElement}return o})(); const eff=op<1?ratio:ratio;
  if(ratio<arg.min||op<0.85) out.push([e.tagName+'.'+String(e.className).slice(0,28),t.slice(0,26),ratio.toFixed(2),cs.color,cs.fontSize,op<1?('op'+op.toFixed(2)):'']); }
return out;`;
const ctr = async (tag, root = 'body', min = 4.5) => { const r = await page.evaluate(new Function('arg', CTR), { root, min }); M('contrast ' + tag + ' (' + r.length + ')', r.slice(0, 14)); return r; };
/* R70 fixtures (made with the app's own API) — items for the bulk categorise, completion and receiving flows */
await page.evaluate(() => {
  const C = window.novaCatalogApi;
  [['أ', 10], ['ب', 11], ['ج', 12]].forEach(([l, n]) => C.addItem({ barcode: '62299970' + n + '011', name: 'صنف تصنيف ' + l + ' R70', price: 20 + (n - 10), pack: 'علبة' }));
  C.addItem({ barcode: '6229997040011', name: 'صنف استكمال R70', price: 25, pack: 'علبة' });
  window.dispatchEvent(new CustomEvent('nova-catalog'));
});
const mkShort70 = async () => {
  await page.evaluate(() => {
    const C = window.novaCatalogApi, S = window.novaStock, day = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
    const mk = (o, lots) => { const r = C.addItem(o); if (!r.ok) return null; (lots || []).forEach(l => S.addLot({ key: S.keyOf(r.item), name: r.item.name, lot: l[0], expiry: l[1], qty: l[2], cost: l[3] })); return r.item; };
    mk({ barcode: '6229997020011', name: 'ناقص حقيقي R70', price: 30, pack: 'علبة' }, [['SH1', day(500), 2, 12]]);
    mk({ barcode: '6229997030011', name: '[اختبار مالك] ناقص R70', price: 30, pack: 'علبة' }, [['SH2', day(500), 1, 12]]);
    window.dispatchEvent(new CustomEvent('nova-catalog'));
  });
  await sleep(2500); /* the balance of a new lot is applied a moment after the write; the minimums are set after it, as a person would */
  return page.evaluate(() => { const S = window.novaStock, L = window.novaItemLimits, f = b => window.NOVA_DEMO.products.find(p => p.barcode === b); L.set(S.keyOf(f('6229997020011')), { min: 5, max: 10 }); L.set(S.keyOf(f('6229997030011')), { min: 5, max: 10 }); window.dispatchEvent(new CustomEvent('nova-catalog')); return !!f('6229997020011') && !!f('6229997030011'); });
};
const kpiTxt = () => ev(`const k=document.getElementById('nxK'); return k?k.innerText.replace(/\\s+/g,' '):''`);
const chipNum = k => ev(`const b=document.querySelector('[data-xq="${k}"] [data-xn]'); return b?Number(b.textContent.replace(/[^0-9]/g,'')):null`);
const setCols = async keys => { await page.locator('#nxColsBtn').click(); await sleep(400); for (const k of keys) await page.locator('#nxColsMenu [data-xcol="' + k + '"]').check(); await sleep(250); await page.locator('#nxColsBtn').click(); await sleep(500); };
const purFrame = () => page.frames().find(f => f !== page.mainFrame() && /purchases/.test(f.url()) && !/embed=receiving/.test(f.url())) || page.frames().find(f => /purchases/.test(f.url()) && !/embed=receiving/.test(f.url()));
const routePur = () => process.env.LIVE ? Promise.resolve() : page.route(/\/purchases(\?.*)?$/, r => r.fulfill({ status: 200, contentType: 'text/html', body: readFileSync('purchases.html', 'utf8') })); /* LIVE=1: the published preview serves its own /purchases — nothing is replaced from disk */
A.length = 0; for (let q = 0; q < 20; q++) A.push([]);
await goStock('هاني'); await sleep(2500);
await routePur();
const nv0 = await ev(`const b=document.getElementById('novaPurchasesNav'); const r=b.getBoundingClientRect(); return [r.left+r.width/2,r.top+r.height/2]`);
await page.mouse.click(nv0[0], nv0[1]); await sleep(3500); await approve('هاني').catch(() => {}); await sleep(2500);
let fr = purFrame();
const frOff = () => ev(`const f=[...document.querySelectorAll('iframe')].find(x=>/purchases/.test(x.src)); const r=f.getBoundingClientRect(); return [r.left,r.top]`);
const inF = async (js, arg) => (fr = purFrame()).evaluate(js, arg);
const frm = async sel => { const o = await frOff(); const r = await inF(s => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return null; e.scrollIntoView({ block: 'nearest' }); const q = e.getBoundingClientRect(); return [q.left, q.top, q.width, q.height]; }, sel); return r && [o[0] + r[0], o[1] + r[1], r[2], r[3]]; };
const fclick = async sel => { const r = await frm(sel); if (!r) return false; await page.mouse.click(r[0] + r[2] / 2, r[1] + r[3] / 2); return true; };
const rowsN = () => inF(() => document.querySelectorAll('#rows tr[data-key]').length);
const typeSearch = async q => { await fclick('#needsSearchInput'); await inF(() => { const i = document.getElementById('needsSearchInput'); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); }); await page.keyboard.type(q, { delay: 25 }); await sleep(900); };
const clearSearch = async () => { await inF(() => { const i = document.getElementById('needsSearchInput'); i.value = ''; document.getElementById('needsSearchClear').hidden = true; document.getElementById('needsSearchDropdown').hidden = true; }); };
const ddRows = () => inF(() => [...document.querySelectorAll('#needsSearchDropdown .needs-dd-o')].map(o => ({ name: o.querySelector('b').innerText, stk: (o.querySelector('.needs-dd-stk') || {}).innerText || '', inord: (o.querySelector('[data-in-order]') || {}).innerText || '', exp: (o.querySelector('[data-dd-exp]') || {}).innerText || '', lb: (o.querySelector('[data-dd-lb]') || {}).innerText || '', price: (o.querySelector('.needs-dd-pr') || {}).innerText || '' })));
const ddGroups = () => inF(() => [...document.querySelectorAll('#needsSearchDropdown .needs-dd-grp')].map(o => o.innerText));
const box = sel => inF(s => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); }, sel);
const frShot = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r105-${n}-${W}.png` }); };
const rcpts = () => ev(`return JSON.parse(localStorage.getItem('nova-rx-receipts-v1')||'[]')`);
/* ===== shared helpers for the R98 sections ===== */
const fsm = await import('node:fs');
const sec = async (i, name, fn) => { try { await fn(); } catch (e) { atk(i, name + ' — section crashed: ' + String(e && e.message || e).slice(0, 300), false); } };
const rowBtn = async (nm, sel) => { const c = await inF(([n, s]) => { const tr = [...document.querySelectorAll('#rows tr[data-key]')].find(t => t.innerText.includes(n)); const b = tr && tr.querySelector(s); if (!b) return null; b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [nm, sel]); if (!c) return false; const o = await frOff(); await page.mouse.click(o[0] + c[0], o[1] + c[1]); return true; };
const seedReceipts = rs => ev(`localStorage.setItem('nova-rx-receipts-v1', JSON.stringify(arg)); return 1`, rs);
const DAY = d => new Date(Date.now() - d * 864e5).toISOString();
const addFirst = async q => { await typeSearch(q); if (process.env.LIVE && q === 'سيتامول 500') for (let k = 0; k < 14; k++) { if (await inF(() => [...document.querySelectorAll('#needsSearchDropdown .needs-dd-o')].some(x => /بيانات معاينة/.test(x.innerText)))) break; await sleep(1500); await typeSearch(q); } if (process.env.LIVE) { /* LIVE=1: the published catalog also carries «(بيانات معاينة)» twins that rank first — click the option that starts with the query */ const c = await inF(qq => { const os = [...document.querySelectorAll('#needsSearchDropdown .needs-dd-o')]; const o = os.find(x => /بيانات معاينة/.test(x.innerText)) || os.find(x => x.querySelector('b').innerText.replace(/\s+/g, ' ').startsWith(qq)); if (!o) return null; o.scrollIntoView({ block: 'nearest' }); const r = o.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, q); if (c) { const o = await frOff(); await page.mouse.click(o[0] + c[0], o[1] + c[1]); } else await page.keyboard.press('Enter'); } else await page.keyboard.press('Enter'); await sleep(900); await clearSearch(); };
const keepOnly = async re => { for (let g = 0; g < 10; g++) { const nm = await inF(r => { const t = [...document.querySelectorAll('#rows tr[data-key]')].find(t => !new RegExp(r).test(t.innerText)); return t ? t.querySelector('.needs-name').innerText.slice(0, 12) : null; }, re); if (!nm) break; await rowBtn(nm, '[data-action=delete]'); await sleep(450); } };
const rTab = async t => { await fclick('[data-shell-tab="' + t + '"]'); await sleep(2500); };

const rFrame = () => page.frames().find(f => /embed=receiving/.test(f.url()));
const rOff = async () => { const o = await frOff(); const fo = await inF(() => { const f = document.getElementById('receiveFrame'); const r = f.getBoundingClientRect(); return [r.left, r.top]; }); return [o[0] + fo[0], o[1] + fo[1]]; };
const rcl4 = async sel => { const rf = rFrame(), o = await rOff(); const r = await rf.evaluate(s => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return null; e.scrollIntoView({ block: 'nearest' }); const q = e.getBoundingClientRect(); return [q.left, q.top, q.width, q.height]; }, sel); if (!r) return false; await page.mouse.click(o[0] + r[0] + r[2] / 2, o[1] + r[1] + r[3] / 2); return true; };
const rType = async (sel, v) => { if (!(await rcl4(sel))) throw new Error('no field ' + sel); await page.keyboard.press('Control+a'); await page.keyboard.press('Delete'); if (v !== '') await page.keyboard.type(String(v), { delay: 15 }); await page.keyboard.press('Tab'); await sleep(250); };
const rSelect = async (sel, val) => { await rFrame().locator(sel).selectOption(val); await sleep(300); };
const rEv = (fn, arg) => rFrame().evaluate(fn, arg);
/* ===== R104 acceptance — Nova's data (real suppliers + test records on a REAL supplier), default switch OFF =====
   أوميت 12181 (كونجيستال10حبة 4×6.00, written WITHOUT the spacing the order line has), أوميت 12184 (باراسيتامول 7.50), مورد النور 12183 (باراسيتامول 6.00),
   فارما: no purchase. Test records on the REAL supplier أوميت: 12182 («[اختبار مالك] صنف فحص 1218» 3.00) and 99999 (zero). */
const sup = async name => ev(`return (JSON.parse(localStorage.getItem('nova-rx-suppliers-v1')||'[]').find(x=>String(x.name).trim()===arg)||null)`, name);
const openOrders = async () => {
  await goStock('هاني'); await sleep(2000); await routePur();
  const nv = await ev(`const b=document.getElementById('novaPurchasesNav'); const r=b.getBoundingClientRect(); return [r.left+r.width/2,r.top+r.height/2]`);
  await page.mouse.click(nv[0], nv[1]); await sleep(3500); await approve('هاني').catch(() => {}); await sleep(2500); fr = purFrame();
};
const txt = sel => inF(s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ') : ''; }, sel);
const dclick = async sel => { await inF(s => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'center', behavior: 'instant' }); }, sel); await sleep(450); return fclick(sel); };
/* ===== R105 acceptance — Nova's live data shape (real invoice 12181 at أوميت is for سيتامول 10.00 on 2026-12-21; NO congestal purchase anywhere), real mouse, default switch OFF ===== */
const DAYX = d => new Date(Date.now() - d * 864e5).toISOString();
const DATE1221 = '2026-12-21';
const rcpt = (id, supN, inv, nm, key, qty, c, date) => ({ id, at: date + 'T09:00:00.000Z', date, supplier: supN, invoice: inv, lines: [{ name: nm, key: key || '', code: key || '', qty, cost: c, invoiceCost: c }] });
const openCmp = async name => { await rowBtn(name, '[data-action=offers]'); await sleep(1500); };
const readCmp = () => inF(() => { const d = document.getElementById('offers'); if (!d || !d.open) return null; const np = [...d.querySelectorAll('[data-lc-np-row]')].map(r => ({ n: r.dataset.lcNpRow, t: r.innerText.replace(/\s+/g, ' '), ask: !!r.querySelector('[data-lc-askprice]'), rec: !!r.querySelector('[data-lc-record]') })); return { rows: [...d.querySelectorAll('[data-lc-row]')].map(r => r.innerText.replace(/\s+/g, ' ')), save: ((d.querySelector('[data-lc-save]') || {}).innerText || '').replace(/\s+/g, ' '), saveBtn: !!d.querySelector('[data-lc-save] [data-lc-addsecond]'), none: ((d.querySelector('[data-lc-none]') || {}).innerText || '').replace(/\s+/g, ' '), noneBtn: !!d.querySelector('[data-lc-none] [data-lc-record]'), np, all: d.innerText.replace(/\s+/g, ' ') }; });
const closeCmp = () => inF(() => { const d = document.getElementById('offers'); if (d && d.open) d.close(); });
const cardSt = i => inF(n => { const c = document.querySelector(`[data-draft-idx="${n}"]`); if (!c) return null; const dis = s => { const b = c.querySelector(s); return b ? !!b.disabled : null; }; const sp = c.querySelector('[data-draft-superseded]'); return { top: ((c.querySelector('.needs-draft-top') || {}).innerText || '').replace(/\s+/g, ' '), sub: ((c.querySelector('.needs-draft-sub') || {}).innerText || '').replace(/\s+/g, ' '), print: dis('[data-draft-print]'), exp: dis('[data-draft-export]'), wa: dis('[data-draft-wa]'), copy: dis('[data-draft-copy]'), kind: sp ? sp.dataset.lockKind : '', reason: sp ? (sp.querySelector('.needs-draft-lockmsg') || sp).innerText.replace(/\s+/g, ' ') : '', assign: !!c.querySelector('[data-draft-assign]'), merge: !!c.querySelector('[data-draft-merge]'), open: !!c.querySelector('[data-draft-opennew]'), una: ((c.querySelector('[data-draft-una]') || {}).innerText || '').replace(/\s+/g, ' ') }; }, i);
const hitSelfF = sel => inF(s => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return null; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); const x = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!x && (x === e || e.contains(x)); }, sel);
const dlgGeo = id => inF(i => { const d = document.getElementById(i); if (!d || !d.open) return null; const R = e => { if (!e) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); }; const r = d.getBoundingClientRect(); return { vw: innerWidth, vh: innerHeight, dlg: R(d), head: R(d.querySelector('.dialog-head')), act: R(d.querySelector('.dialog-actions')), cut: r.top < 52 || r.left < 0 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5 }; }, id);

/* ===== R110 acceptance (fan-boy, member 4 of 4: look · feel · speed) — real mouse, default switch OFF, screen-only ===== */
const stampWant = 'fb113r1218';
const rcN = () => ev(`return JSON.parse(localStorage.getItem('nova-rx-receipts-v1')||'[]').map(r=>r.supplier+'|'+r.invoice+'|'+r.date)`);
const waitSeeded = async () => { for (let i = 0; i < 40; i++) { const l = await rcN(); if (l.some(x => /^أوميت\|12181\|/.test(x)) && l.some(x => /^فارما أوفرسيز\|12186\|/.test(x))) return true; await sleep(1000); } return false; };
const dlgClose = id => inF(i => { const d = document.getElementById(i); if (d && d.open) d.close(); }, id);
const cleanDrafts = () => ev(`localStorage.removeItem('novaPurchaseDraftsV1'); return 1`);
const CET = 'سيتامول 500', CONG = 'كونجيستال 10';
const rowGeo = nm => inF(n => { const tr = [...document.querySelectorAll('#rows tr[data-key]')].find(t => t.innerText.includes(n)); if (!tr) return null; const r0 = tr.getBoundingClientRect(), q = s => { const e = tr.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top - r0.top), Math.round(r.width), Math.round(r.height)]; }; return { h: Math.round(r0.height), top: Math.round(r0.top), sup: q('.needs-sup-btn'), price: q('td.col-price'), cmp: q('.needs-cmp'), del: q('.needs-trash'), qty: q('.needs-stepper'), wa: q('.needs-row-acts button') }; }, nm);
const snapPos = () => inF(() => { const g = s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return Math.round(r.top * 10) / 10; }; return { wrap: g('#needsTableWrap'), th: g('#needsTableWrap th'), btn: g('#prepareOrderBtn'), recap: g('#needsRecap'), row: g('#rows tr[data-key]'), top: g('#needsTopRow'), search: g('#needsSearchBox') }; });
const clickables = (scope) => inF(sc => { const root = sc ? document.querySelector(sc) : document.body; const vis = e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && !e.closest('[hidden]') && !(e.disabled && false) && r.bottom > 0 && r.top < innerHeight; }; return [...root.querySelectorAll('button, a[href], input:not([type=hidden]), select, textarea, [role=button], summary')].filter(vis).filter(e => !e.closest('#rows')).filter(e => !e.closest('details:not([open])') || e.tagName === 'SUMMARY').filter(e => sc || !e.closest('dialog:not([open])')).map(e => { const r = e.getBoundingClientRect(); return { t: (e.innerText || e.getAttribute('aria-label') || e.title || e.placeholder || e.id || '').replace(/\s+/g, ' ').trim().slice(0, 26), name: !!((e.innerText || '').trim() || e.getAttribute('aria-label') || e.title || e.placeholder || (e.labels && e.labels.length)), id: e.id, tag: e.tagName.toLowerCase() + (e.type ? ':' + e.type : ''), w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.left), y: Math.round(r.top) }; }); }, scope || null);
const orphanScan = (scope) => inF(sc => { const root = sc ? document.querySelector(sc) : document.body; if (!root) return ['no-root']; const out = []; const els = [...root.querySelectorAll('small, p, li, label, h3, h4, td, span, b, em, div, summary')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !e.closest('[hidden]') && !e.closest('pre') && !(e.closest('details:not([open])') && e.tagName !== 'SUMMARY' && !e.closest('summary')); }); els.forEach(e => { const n = e.lastChild; if (!n || n.nodeType !== 3) return; const t = n.nodeValue; if (!t || t.replace(/\s+/g, ' ').trim().split(' ').length < 3) return; const words = []; const re = /\S+/g; let m; while ((m = re.exec(t))) words.push([m.index, m.index + m[0].length]); const tops = words.map(([a, b]) => { const rg = document.createRange(); rg.setStart(n, a); rg.setEnd(n, b); const rs = rg.getClientRects(); return rs.length ? Math.round(rs[rs.length - 1].top) : null; }).filter(v => v !== null); if (!tops.length) return; const uniq = [...new Set(tops)]; if (uniq.length < 2) return; const last = Math.max(...tops); const onLast = tops.filter(v => Math.abs(v - last) < 3).length; if (onLast === 1) out.push(t.trim().slice(-28) + ' |' + [...t.slice(-12)].map(c => c.charCodeAt(0).toString(16)).join(',')); }); return out; }, scope || null);
const textOutside = () => inF(() => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), out = []; while (w.nextNode()) { const n = w.currentNode, e = n.parentElement; if (!e || !n.nodeValue.trim() || e.closest('#rows, dialog, script, style, [hidden]')) continue; if (!e.checkVisibility({ checkVisibilityCSS: true, checkOpacity: false })) continue; const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue; out.push(n.nodeValue.replace(/\s+/g, ' ').trim()); } return out.join(' '); });
const contrastScan = scope => inF(sc => { const root = sc ? document.querySelector(sc) : document.body; const lum = c => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(',').map(Number); if (p.length > 3 && p[3] === 0) return null; const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return { l: 0.2126 * f(p[0]) + 0.7152 * f(p[1]) + 0.0722 * f(p[2]), a: p.length > 3 ? p[3] : 1 }; }; const bgOf = e => { for (let x = e; x; x = x.parentElement) { const l = lum(getComputedStyle(x).backgroundColor); if (l && l.a > 0.5) return l.l; } return 1; }; const bad = [], small = []; root.querySelectorAll('*').forEach(e => { if (e.closest('[hidden]') || e.closest('script,style,svg,option')) return; const own = [...e.childNodes].filter(n => n.nodeType === 3 && n.nodeValue.trim().length > 1); if (!own.length) return; const r = e.getBoundingClientRect(); if (!r.width || !r.height || r.bottom < 0 || r.top > innerHeight) return; const cs = getComputedStyle(e); if (cs.visibility === 'hidden') return; const fs = parseFloat(cs.fontSize); const fg = lum(cs.color), bg = bgOf(e); if (fs < 13) small.push(e.tagName + ':' + own[0].nodeValue.trim().slice(0, 18) + '@' + fs); if (fg && e.matches(':not(button):not(:disabled)')) { const a = Math.max(fg.l, bg), b = Math.min(fg.l, bg), cr = (a + 0.05) / (b + 0.05); if (cr < 4.5 && !e.closest('button:disabled')) bad.push(e.tagName + ':' + own[0].nodeValue.trim().slice(0, 18) + '@' + cr.toFixed(1)); } }); return { small: small.slice(0, 12), bad: bad.slice(0, 12) }; }, scope || null);
const B = (k, v) => console.log('  BEFORE(R110) ' + k + ': ' + v);
const GEO = () => inF(() => { const g = s => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left * 10) / 10, Math.round(r.top * 10) / 10, Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10]; }; return { search: g('#needsSearchBox'), toprow: g('#needsTopRow'), recap: g('#needsRecap'), wrap: g('#needsTableWrap'), btn: g('#prepareOrderBtn'), row: g('#rows tr[data-key]'), status: g('#status') }; });
const rowsInfo = () => inF(() => [...document.querySelectorAll('#rows tr[data-key]')].map(t => { const r0 = t.getBoundingClientRect(); const q = s => { const e = t.querySelector(s); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top - r0.top), Math.round(r.width), Math.round(r.height)]; }; return { name: t.querySelector('.needs-name').innerText.trim(), h: Math.round(r0.height), sup: q('.needs-sup-btn'), price: q('td.col-price'), save: q('.needs-save'), pend: q('[data-row-pend]'), pnote: q('.needs-pnote'), txt: t.innerText.replace(/\s+/g, ' ') }; }));
const bodyT = () => inF(() => document.body.innerText.replace(/\s+/g, ' '));
const cntRe = (t, re) => (t.match(re) || []).length;
const glueScan = scope => inF(sc => { const root = sc ? document.querySelector(sc) : document.body; if (!root) return ['no-root']; const out = []; const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const n = w.currentNode, e = n.parentElement; if (!e || !n.nodeValue.trim() || e.closest('script,style,[hidden],pre,input,textarea')) continue; if (!e.checkVisibility({ checkVisibilityCSS: true })) continue; const t = n.nodeValue; if (/\u00a0/.test(t)) out.push('nbsp:' + t.trim().slice(0, 30)); const re = /\S+/g, ws = []; let m; while ((m = re.exec(t))) { const rg = document.createRange(); rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length); const rs = [...rg.getClientRects()].filter(x => x.width > 0); if (!rs.length) continue; ws.push({ s: m[0], r: rs[0], r2: rs[rs.length - 1] }); } for (let i = 1; i < ws.length; i++) { const a = ws[i - 1], b = ws[i]; if (!/[\u0600-\u06FF]/.test(a.s) || !/[\u0600-\u06FF]/.test(b.s)) continue; const ra = a.r2, rb = b.r; if (Math.abs(ra.top - rb.top) > 6) continue; const gap = Math.max(rb.left - ra.right, ra.left - rb.right); if (gap < 1.5) out.push(a.s + '|' + b.s + ':' + gap.toFixed(1)); } } return out.slice(0, 8); }, scope);
const cmpRatio = `const lum=c=>{const a=c.map(v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)});return 0.2126*a[0]+0.7152*a[1]+0.0722*a[2]}; const pr=s=>{const m=s.match(/rgba?\\(([^)]+)\\)/);if(!m)return null;const p=m[1].split(/[ ,\\/]+/).map(parseFloat);return {c:[p[0],p[1],p[2]],a:p.length>3?p[3]:1}}; const bgOf=e=>{let x=e;while(x&&x.nodeType===1){const c=pr(getComputedStyle(x).backgroundColor);if(c&&c.a>0.85)return c.c;x=x.parentElement}return [255,255,255]}; const ratio=e=>{const f=pr(getComputedStyle(e).color), b=bgOf(e); const l1=lum(f.c),l2=lum(b); return (Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05)};`;
const PRIM = W >= 1600 ? 96 : 112;
/* R113: GEOMETRIC glue scan — two consecutive text nodes on one line whose source has a space between them but whose rendered gap is < 2.5px (flex items drop that space: «الأسعارالمعلنة»), and word pairs inside one node closer than 2.5px */
const glue3 = scope => inF(sc => { const root = sc ? document.querySelector(sc) : document.body; if (!root) return ['no-root']; const out = []; const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); const nodes = []; while (w.nextNode()) { const n = w.currentNode, e = n.parentElement; if (!e || !n.nodeValue.trim() || e.closest('script,style,[hidden],pre,input,textarea,option')) continue; if (!e.checkVisibility({ checkVisibilityCSS: true })) continue; nodes.push(n); }
  const rect = (n, a, b) => { const rg = document.createRange(); rg.setStart(n, a); rg.setEnd(n, b); const rs = [...rg.getClientRects()].filter(x => x.width > 0); return rs.length ? rs : null; };
  for (let i = 0; i < nodes.length; i++) { const n = nodes[i], t = n.nodeValue; const re = /\S+/g; let m, prev = null; while ((m = re.exec(t))) { const rs = rect(n, m.index, m.index + m[0].length); if (!rs) { prev = null; continue; } const cur = { s: m[0], r: rs[0], r2: rs[rs.length - 1] }; if (prev && Math.abs(prev.r2.top - cur.r.top) < 6) { const gap = Math.min(Math.abs(prev.r2.left - cur.r.right), Math.abs(cur.r.left - prev.r2.right)); const rtl = prev.r2.left >= cur.r.left; const g2 = rtl ? prev.r2.left - cur.r.right : cur.r.left - prev.r2.right; if (g2 < 2.5 && /[\u0600-\u06FF]/.test(prev.s + cur.s) && !/^[\u200f\u200e]/.test(cur.s)) out.push(prev.s + '|' + cur.s + ' gap ' + Math.round(g2 * 10) / 10); } prev = cur; }
    const nx = nodes[i + 1]; if (nx && /\s$/.test(t) !== /^\s/.test(nx.nodeValue) || (nx && (/\s$/.test(t) || /^\s/.test(nx.nodeValue)))) { if (!nx) continue; const a = t.replace(/\s+$/, ''), b = nx.nodeValue.replace(/^\s+/, ''); if (!a || !b) continue; const ra = rect(n, Math.max(0, a.length - 1), a.length), rb = rect(nx, nx.nodeValue.length - b.length, nx.nodeValue.length - b.length + 1); if (!ra || !rb) continue; const x = ra[ra.length - 1], y = rb[0]; if (Math.abs(x.top - y.top) < 6) { const g = x.left >= y.left ? x.left - y.right : y.left - x.right; if (g < 2.5 && /[\u0600-\u06FF]/.test(a.slice(-1) + b[0])) out.push((a.slice(-8) + '|' + b.slice(0, 8)).replace(/\n/g, ' ') + ' boundary gap ' + Math.round(g * 10) / 10); } } }
  return out.slice(0, 12); }, scope);
/* R113: every visible text (and placeholder / input) under 13px, inside a scope */
const smallScan = scope => inF(sc => { const root = sc ? document.querySelector(sc) : document.body; const out = []; if (!root) return ['no-root']; for (const e of root.querySelectorAll('*')) { if (!e.getClientRects().length || e.closest('svg,[hidden]') || !e.checkVisibility({ checkVisibilityCSS: true }) || !(e.innerText || '').trim()) continue; const own = [...e.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim()); const fs = parseFloat(getComputedStyle(e).fontSize); if (own && fs < 13) out.push(e.tagName + '@' + fs + ':' + (e.innerText || '').trim().slice(0, 14)); if ((e.tagName === 'INPUT' || e.tagName === 'TEXTAREA') && e.placeholder && !e.value) { const pf = parseFloat(getComputedStyle(e, '::placeholder').fontSize); if (pf < 13) out.push('placeholder@' + pf + ':' + e.placeholder.slice(0, 12)); } } return out.slice(0, 12); }, scope);
/* R113: amber/yellow FILLS larger than 14px (a small dot is allowed) */
const amberScan = scope => inF(sc => { const root = sc ? document.querySelector(sc) : document.body; const out = []; for (const e of root.querySelectorAll('*')) { if (!e.getClientRects().length || e.closest('[hidden]')) continue; const m = getComputedStyle(e).backgroundColor.match(/[\d.]+/g); if (!m) continue; const [r, g, b] = m.map(Number), a = m.length > 3 ? m[3] : 1; if (a < 0.4) continue; const q = e.getBoundingClientRect(); const amber = r >= 200 && g >= 110 && g <= 248 && b <= 175 && r - b >= 60 && !(g > 235 && b > 200); if (amber && Math.max(q.width, q.height) > 14) out.push((e.className || e.tagName).toString().slice(0, 24) + ' ' + Math.round(q.width) + '×' + Math.round(q.height)); } return out.slice(0, 8); }, scope);
/* R112: Arabic<->digit/Latin/punctuation boundaries with NO space in the rendered text (what Nova reads as «كونجيستال10 حبة», «20قرص», «بـ2.00», «للعلبة(16.7%من») */
const glue2 = scope => inF(sc => { const root = sc ? document.querySelector(sc) : document.body; if (!root) return ['no-root']; const out = []; const T = root.innerText || ''; const re = /[\u0600-\u06FF][0-9A-Za-z]|[0-9A-Za-z][\u0600-\u06FF]|[\u0600-\u06FF][(\[]|[)\]%][\u0600-\u06FF]|[\u0600-\u06FF]:[^\s]|:[\u0600-\u06FF]/g; let m; while ((m = re.exec(T))) out.push(T.slice(Math.max(0, m.index - 8), m.index + 10).replace(/\n/g, '⏎')); return out.slice(0, 12); }, scope);
/* R112: no text overlaps or is clipped by a neighbour inside a row / strip / dialog */
const overlapScan = scope => inF(sc => { const root = sc ? document.querySelector(sc) : document.body; const out = []; if (!root) return ['no-root']; const leaves = [...root.querySelectorAll('td, th, button, small, b, span, p, em, label, li, h3, h4, summary, strong, i')].filter(e => e.getClientRects().length && !e.closest('.needs-trash') && !e.classList.contains('sr-t') && (e.innerText || '').trim() && ![...e.children].some(c => c.getClientRects().length && (c.innerText || '').trim()) && !e.closest('[hidden], details:not([open]) > :not(summary)')); for (const e of leaves) { if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible' && e.clientWidth > 0) out.push('clip:' + e.innerText.trim().slice(0, 24)); } const sc0 = root.querySelector('.dialog-body'), vb = sc0 ? sc0.getBoundingClientRect() : null; const R = leaves.map(e => { const rg = document.createRange(); rg.selectNodeContents(e); const r = rg.getBoundingClientRect(); return { e, r, t: e.innerText.trim().slice(0, 20) }; }).filter(x => x.r.width > 2 && x.r.height > 2 && (!vb || (x.r.top >= vb.top - 1 && x.r.bottom <= vb.bottom + 1))); for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) { const a = R[i], b = R[j]; if (a.e.contains(b.e) || b.e.contains(a.e)) continue; const ox = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), oy = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top); if (ox > 2 && oy > 4) out.push(a.t + ' ⨯ ' + b.t); } return out.slice(0, 10); }, scope);


await sec(0, 'S0-setup', async () => {
  await rTab('needs'); await sleep(800);
  if (process.env.LIVE) for (let i = 0; i < 40; i++) { if ((await ev(`return localStorage.getItem('nova-r99-seed-v1')`)) === 'done' && (await ev(`return localStorage.getItem('nova-r106-seed-v1')`)) === 'done') break; await sleep(1000); }
  else { await ev(`localStorage.removeItem('nova-rx-receipts-v1'); localStorage.removeItem('nova-r106-seed-v1'); return 1`); await inF(() => window.__novaR106Seed()); }
  const stamp = await ev(`return document.documentElement.getAttribute('data-nx-build')`); atk(0, 'S0 the page under test carries the marker ' + stampWant + ': ' + stamp, stamp === stampWant, String(stamp));
  atk(0, 'S0 the seeded invoices 12181 + 12186 are in the fresh browser', await waitSeeded(), JSON.stringify(await rcN()));
  await cleanDrafts(); await ev(`localStorage.removeItem('nova-rx-purchase-cost-v1'); localStorage.removeItem('novaPurchaseSupplierPickV1'); localStorage.removeItem('novaManualPricesV1'); return 1`);
  await clearSearch(); await keepOnly('NOPE-NOTHING');
  await addFirst(CET); await sleep(700); await rowBtn(CET, '[data-action=qty-inc]'); await sleep(500);
  await addFirst(CONG); await sleep(700); for (let k = 0; k < 2; k++) await rowBtn(CONG, '[data-action=qty-inc]'); await sleep(900);
  for (let k = 0; k < 20; k++) { if (await inF(() => { const u = document.getElementById('needsUndoToast'); return !u || u.hidden; })) break; await sleep(1000); }
});
await sec(1, 'S1-first-screen', async () => {
  await frShot('r110-main');
  const c = await clickables(), names = c.map(x => x.t);
  const title = await inF(() => { const h = document.getElementById('needsTitle'); if (!h) return null; const r = h.getBoundingClientRect(); return { t: h.innerText.trim(), fs: parseFloat(getComputedStyle(h).fontSize), y: Math.round(r.top), h: Math.round(r.height), tag: h.tagName }; });
  const btn = await inF(() => { const b = document.getElementById('prepareOrderBtn'), s = document.getElementById('needsSearchInput'); const rb = b.getBoundingClientRect(), rs = s.getBoundingClientRect(); return { btnTop: Math.round(rb.top), btnBottom: Math.round(rb.bottom), btnBg: getComputedStyle(b).backgroundColor, btnFs: parseFloat(getComputedStyle(b).fontSize), searchTop: Math.round(rs.top), searchW: Math.round(rs.width) }; });
  M('clickables outside rows', c.length + ' → ' + names.join(' | '));
  atk(0, '1 at most ~12 main choices outside the rows: ' + c.length + ' (' + names.join(' | ') + ')', c.length <= 12, names.join(' | '));
  atk(0, '1 the screen has a clear title (h1 «' + (title && title.t) + '», ' + (title && title.fs) + 'px) and the title, the search and the green button are all in the first 120px / first screen', !!title && title.tag === 'H1' && /^طلبية النواقص/.test(title.t) && title.fs >= 20 && title.y < 110 && btn.searchTop < 110 && btn.searchW >= 300 && btn.btnBottom < H && /rgb\(21, 128, 61\)|rgb\(22, 163, 74\)/.test(btn.btnBg), JSON.stringify([title, btn]));
  /* the secondary tools live in ONE menu */
  await fclick('#needsMoreBtn'); await sleep(500); await frShot('r110-menu');
  const mn = await inF(() => { const p = document.getElementById('needsMorePanel'); if (!p || p.hidden) return null; const r = p.getBoundingClientRect(); return { items: [...p.querySelectorAll('button, input, select')].filter(e => e.offsetParent).map(e => ({ t: (e.innerText || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 22), h: Math.round(e.getBoundingClientRect().height) })), inside: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, exp: document.getElementById('needsMoreBtn').getAttribute('aria-expanded') }; });
  atk(0, '1 «خيارات» holds the secondary tools (add item · filter · refresh · order discount), each ≥44px: ' + JSON.stringify(mn && mn.items), !!mn && mn.exp === 'true' && mn.inside && mn.items.length >= 4 && mn.items.every(x => x.h >= 44 || x.t === '') && /إضافة صنف/.test(JSON.stringify(mn.items)) && /تصفية/.test(JSON.stringify(mn.items)), JSON.stringify(mn));
  await page.keyboard.press('Escape'); await sleep(400);
  const dupes = await inF(() => { const vis = e => !!e && e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[hidden]'); return { cov: vis(document.getElementById('coverageSelect')), sup: [...document.querySelectorAll('[data-filter-supplier]')].filter(vis).length, supBtn: [...document.querySelectorAll('#inlineSupplierBtn')].filter(vis).length }; });
  atk(0, '1 supplier and coverage are not chosen in two places: ' + JSON.stringify(dupes), !dupes.cov && dupes.sup === 0 && dupes.supBtn === 1, JSON.stringify(dupes));
});
await sec(2, 'S2-search-no-shift', async () => {
  const a = await snapPos(); await fclick('#needsSearchInput'); await page.keyboard.type('zzzzqqq', { delay: 40 }); await sleep(900); await frShot('r110-search-empty');
  const b = await snapPos();
  const dd = await inF(() => { const d = document.getElementById('needsSearchDropdown'); if (!d || d.hidden) return null; const r = d.getBoundingClientRect(), cs = getComputedStyle(d), s = document.getElementById('needsSearchBox').getBoundingClientRect(); return { h: Math.round(r.height), pos: cs.position, top: Math.round(r.top), sTop: Math.round(s.bottom), clear: !!d.querySelector('[data-sugg-clear]'), clearH: Math.round((d.querySelector('[data-sugg-clear]') || { getBoundingClientRect: () => ({ height: 0 }) }).getBoundingClientRect().height), txt: d.innerText.replace(/\s+/g, ' ').slice(0, 90) }; });
  const delta = k => Math.abs((b[k] || 0) - (a[k] || 0));
  atk(1, '2 typing a search with no result moves NOTHING: table ' + delta('wrap') + 'px · header ' + delta('th') + 'px · green button ' + delta('btn') + 'px · summary ' + delta('recap') + 'px · first row ' + delta('row') + 'px', ['wrap', 'th', 'btn', 'recap', 'row', 'top'].every(k => delta(k) === 0), JSON.stringify([a, b]));
  atk(1, '2 the empty answer floats over the content, ≤90px, with «مسح البحث» ≥44px: ' + JSON.stringify(dd), !!dd && (dd.pos === 'absolute' || dd.pos === 'fixed') && dd.h <= 90 && dd.clear && dd.clearH >= 44 && /مفيش نتائج/.test(dd.txt), JSON.stringify(dd));
  await fclick('#needsSearchDropdown [data-sugg-clear]'); await sleep(700);
  const c2 = await snapPos(), val = await inF(() => document.getElementById('needsSearchInput').value), open = await inF(() => { const d = document.getElementById('needsSearchDropdown'); return !!d && !d.hidden; });
  atk(1, '2 clearing moves nothing either (' + ['wrap', 'th', 'btn', 'recap', 'row'].map(k => k + ' ' + Math.abs((c2[k] || 0) - (a[k] || 0))).join(' · ') + '), the box is empty and the list is closed', ['wrap', 'th', 'btn', 'recap', 'row', 'top'].every(k => Math.abs((c2[k] || 0) - (a[k] || 0)) === 0) && val === '' && !open, JSON.stringify([c2, val, open]));
  /* a result list also floats */
  await typeSearch('سيتامول'); await sleep(900); const c3 = await snapPos(); const pos = await inF(() => getComputedStyle(document.getElementById('needsSearchDropdown')).position);
  atk(1, '2 a real result list floats too (position ' + pos + ') and moves nothing', ['wrap', 'th', 'btn', 'recap', 'row'].every(k => Math.abs((c3[k] || 0) - (a[k] || 0)) === 0) && /absolute|fixed/.test(pos), JSON.stringify([a, c3, pos]));
  await clearSearch(); await sleep(500);
});
await sec(0, 'I1-toast', async () => {
  const a = await GEO();
  await inF(() => { const el = document.getElementById('status'); el.textContent = 'تعذر قراءة مخازن أوميت؛ الاختيارات المحفوظة لم تتغير'; el.classList.add('warning'); }); await sleep(600); await frShot('r111-toast');
  const b = await GEO(); const st = await inF(() => { const e = document.getElementById('status'), cs = getComputedStyle(e), r = e.getBoundingClientRect(); return { pos: cs.position, inside: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, h: Math.round(r.height), t: e.innerText.slice(0, 40) }; });
  const d = k => (a[k] && b[k]) ? Math.max(Math.abs(a[k][1] - b[k][1]), Math.abs(a[k][0] - b[k][0])) : 999;
  B('toast', 'inserted in the page flow, pushed title/search/summary/table down 44px');
  M('toast shift (px) search/summary/table/green button/first row', [d('search'), d('recap'), d('wrap'), d('btn'), d('row')]);
  atk(0, '1 the error toast shows (' + st.t + '…) as a floating layer (position ' + st.pos + ', ' + st.h + 'px) inside the window', st.pos === 'fixed' && st.inside && st.h >= 30, JSON.stringify(st));
  atk(0, '1 zero movement (≤2px) of search ' + d('search') + ' · summary ' + d('recap') + ' · table ' + d('wrap') + ' · green button ' + d('btn') + ' · first row ' + d('row') + ' when the toast appears', ['search', 'recap', 'wrap', 'btn', 'row'].every(k => d(k) <= 2), JSON.stringify([a, b]));
  await inF(() => { const el = document.getElementById('status'); el.textContent = ''; el.classList.remove('warning'); }); await sleep(300);
});
await sec(1, 'I2-rows', async () => {
  await frShot('r111-main');
  const r = await rowsInfo(); M('rows', r.map(x => ({ n: x.name.slice(0, 14), h: x.h })));
  const g = await GEO(); const wrapBottom = g.wrap[1] + g.wrap[3];
  const empty = await inF(() => { const w = document.getElementById('needsTableWrap'), wr = w.getBoundingClientRect(); let cb = 0; w.querySelectorAll('*').forEach(e => { const r = e.getBoundingClientRect(); if (r.width > 0 && r.height > 0 && e.offsetParent !== null) cb = Math.max(cb, r.bottom); }); return Math.round(wr.bottom - cb); });
  B('rows', 'one row 139px, another 197px, ~360px empty grey card under them');
  atk(1, '2 a typical row is ≤' + PRIM + 'px: ' + r.map(x => x.name.slice(0, 10) + ' ' + x.h).join(' · '), r.length >= 2 && r.every(x => x.h <= PRIM), JSON.stringify(r.map(x => x.h)));
  atk(1, '2 the rows are equal except for a longer name/note (difference ' + Math.abs(r[0].h - r[1].h) + 'px ≤ 20)', Math.abs(r[0].h - r[1].h) <= 20, JSON.stringify(r.map(x => x.h)));
  atk(1, '2 no empty space under the rows inside the table card taller than one row: ' + empty + 'px (card ' + g.wrap[3] + 'px high)', empty <= Math.max(...r.map(x => x.h)), String(empty));
});
await sec(2, 'I3-no-repetition', async () => {
  const t = await bodyT(), rows = await rowsInfo(); M('screen text', t.slice(0, 700));
  B('repetition', '«1 بدون مورد» ×3 (rail + strip warning + row) · واتساب أوميت ×2 · saving ×3 · «السعر الفعلي» pill + «فعلي» ×2 · «تغطية 21 يوم» in each row');
  const c = { wa: cntRe(t, /واتساب أوميت/g), save: cntRe(t, /وفّر/g), excl: cntRe(t, /بدون مورد/g), outTot: cntRe(t, /خارج الإجمالي/g), eff: cntRe(t, /السعر الفعلي/g), noDisc: cntRe(t, /من غير خصم/g), cover: cntRe(rows.map(x => x.txt).join(' '), /تغطية/g), cetaPrice: cntRe(t, /الأرخص المعروف/g) };
  M('counts', c);
  const pickSup = cntRe(t, /اختار مورد/g), weekly = cntRe(t, /مبيعات الأسبوع|بيتباع \d/g), manualLn = cntRe(t, /كمية يدوية|مفيش اقتراح/g), localDraft = cntRe(t, /مسودة محلية/g);
  atk(2, '3/4 every fact once (the saving sentence shows on its row; the strip shows the total as «توفير»): WhatsApp أوميت ×' + c.wa + ' · saving ×' + c.save + ' · «اختار مورد» ×' + pickSup + ' (the only no-supplier sentence; «بدون مورد» ×' + c.excl + ', «خارج الإجمالي» ×' + c.outTot + ') · weekly-sales text ×' + weekly + ' · «كمية يدوية» ×' + manualLn + ' · «الأرخص المعروف» ×' + c.cetaPrice, c.wa === 1 && c.save === 1 && pickSup === 1 && c.excl === 0 && c.outTot === 0 && weekly === 0 && manualLn === 0 && c.cetaPrice === 1, t.slice(0, 600));
  atk(2, '3 no «السعر الفعلي» pill and no «من غير خصم» filler (' + c.eff + '/' + c.noDisc + '), no coverage text in the rows (' + c.cover + ')', c.eff === 0 && c.noDisc === 0 && c.cover === 0, t.slice(0, 400));
  atk(2, '3 the basics stay: Cetamol 10.00 · «الأرخص المعروف · 2026-12-21» · saving on the row «وفّر 4.00 ج.م (16.7%) عن فارما أوفرسيز» · congestal 6.50 «سعر كتالوج» · «اختار مورد»', /10\.00 ج\.م/.test(rows[0].txt) && /الأرخص المعروف · 2026-12-21/.test(rows[0].txt) && /وفّر 4\.00 ج\.م \(16\.7%\) عن فارما أوفرسيز/.test(rows[0].txt) && /6\.50 ج\.م/.test(rows[1].txt) && /سعر كتالوج/.test(rows[1].txt) && /اختار مورد/.test(rows[1].txt), JSON.stringify(rows.map(x => x.txt)));
  /* the effective price appears ONLY with a discount / bonus, once, in the price column */
  await rowBtn(CET, '[data-econ-b]'); await sleep(250); await page.keyboard.type('1', { delay: 40 }); await page.keyboard.press('Tab'); await sleep(900); await frShot('r111-econ');
  const t2 = await bodyT(), r2 = await rowsInfo(); const eff = await inF(() => ({ pill: document.querySelectorAll('.needs-eff').length, pr: document.querySelectorAll('.needs-pr-eff').length, txt: (document.querySelector('.needs-pr-eff') || {}).innerText || '' }));
  M('with a bonus', eff);
  atk(2, '3/11 with a bonus the effective price shows once, in the price column («' + eff.txt + '»), no pill, no repeat on the screen (فعلي ×' + cntRe(t2, /فعلي/g) + ')', eff.pill === 0 && eff.pr === 1 && /^فعلي \d/.test(eff.txt) && cntRe(t2, /فعلي/g) === 1 && cntRe(t2, /من غير خصم/g) === 0, JSON.stringify([eff, t2.slice(0, 300)]));
  atk(2, '3 the row stays ≤' + PRIM + 'px with a discount/bonus (' + r2.map(x => x.h).join('/') + ')', r2.every(x => x.h <= PRIM), JSON.stringify(r2.map(x => x.h)));
  await rowBtn(CET, '[data-econ-b]'); await page.keyboard.press('Control+a'); await page.keyboard.press('Delete'); await page.keyboard.press('Tab'); await sleep(900);
  const t3 = await bodyT(); atk(2, '11 back to no bonus/discount → nothing is shown in its place (no «فعلي», no «من غير خصم», no pill)', cntRe(t3, /فعلي|من غير خصم|السعر الفعلي/g) === 0, t3.slice(0, 300));
});
await sec(3, 'I4-alignment-and-supplier-button', async () => {
  const states = [];
  const take = async lbl => { states.push([lbl, await rowsInfo()]); };
  await take('priced / no supplier on row 2');
  await take('settled'); await frShot('r112-rows');
  B('alignment', 'the saving/WhatsApp block of row 2 sat ~150px under its supplier cell, outside any column; the supplier cell looked like plain text');
  M('row geometry (x,y,w,h in row)', states.map(([l, r]) => [l, r.map(x => ({ sup: x.sup, save: x.save, pend: x.pend, price: x.price, h: x.h }))]));
  states.forEach(([l, r]) => r.forEach((x, i) => {
    const blk = x.save || x.pend; if (!blk) return;
    atk(3, '4 [' + l + ' · row ' + (i + 1) + '] the saving / pending block sits right under the supplier cell (block ' + JSON.stringify(blk) + ' · supplier ' + JSON.stringify(x.sup) + ' · price ' + JSON.stringify(x.price) + ')', blk[1] >= x.sup[1] + x.sup[3] - 4 && blk[1] <= x.sup[1] + x.sup[3] + 30 && Math.abs(blk[0] - x.sup[0]) <= 8, JSON.stringify(x));
  }));
  const flat = states.flatMap(([l, r]) => r.map(x => x.sup)); const sameX = flat.every(s => Math.abs(s[0] - flat[0][0]) <= 1 && s[2] === flat[0][2]);
  atk(3, '4 the supplier button keeps the same x and width in both rows and both states: ' + JSON.stringify(flat), sameX, JSON.stringify(flat));
  const sb = await inF(() => [...document.querySelectorAll('#rows .needs-sup-btn')].map(b => { const cs = getComputedStyle(b), r = b.getBoundingClientRect(); return { h: Math.round(r.height), w: Math.round(r.width), bw: parseFloat(cs.borderTopWidth), bg: cs.backgroundColor, bd: cs.borderTopColor, aft: getComputedStyle(b, '::after').content, chev: (c => c ? { w: Math.round(c.getBoundingClientRect().width), dark: /rgb\(2[0-9], 4[0-9], 5[0-9]\)|rgb\(29, 42, 54\)/.test(getComputedStyle(c).borderBottomColor) } : null)(b.querySelector('.nsb-ch')) }; }));
  atk(3, '4 the supplier cell is a visible button (border ≥1, fill, caret, ≥44px high, ≥100px wide): ' + JSON.stringify(sb[0]), sb.every(x => x.h >= 44 && x.w >= 100 && x.bw >= 1 && x.bg !== 'rgba(0, 0, 0, 0)' && x.chev && x.chev.w >= 8 && x.chev.dark), JSON.stringify(sb));
  await ev(`localStorage.removeItem('novaPurchaseSupplierPickV1'); return 1`); await rowBtn(CET, '[data-action=qty-inc]'); await sleep(400); await rowBtn(CET, '[data-action=qty-dec]'); await sleep(900);
  await inF(() => window.__nxFitWrap && window.__nxFitWrap());
});
await sec(7, 'I8-strip', async () => {
  const s = await inF(() => { const f = document.getElementById('needsRecap'); const facts = f.querySelector('[data-nr-facts]'); const items = facts ? [...facts.children].filter(e => e.tagName !== 'I').length : 0; const chips = f.querySelectorAll('[data-nr-wa]').length; const fs = [...f.querySelectorAll('b, small, button, em, span')].filter(e => e.getClientRects().length && (e.innerText || '').trim()).map(e => parseFloat(getComputedStyle(e).fontSize)); return { items, chips, min: Math.min(...fs), txt: f.innerText.replace(/\s+/g, ' '), warn: !!f.querySelector('[data-nr2-warn]'), h: Math.round(f.getBoundingClientRect().height) }; });
  B('strip', '~8 facts at 14–15px: 2 صنف · 7 علبة · منها 1 بونص · 20 ج.م · صافي (قبل 20) · وفّر 4 · واتساب · ⚠1 بسعر معتمد');
  M('strip', s);
  atk(7, '8 the summary strip has ≤5 facts (' + (s.items + s.chips) + ': «' + s.txt + '»)', s.items + s.chips <= 5 && !s.warn, JSON.stringify(s));
  const sp = await inF(() => { const f = document.getElementById('needsRecap'), fr = f.getBoundingClientRect(), els = [...f.querySelectorAll('[data-nr-facts], [data-nr-wa]')].filter(e => e.getClientRects().length).map(e => e.getBoundingClientRect()); const l = Math.min(...els.map(r => r.left)), r = Math.max(...els.map(r => r.right)); return { span: Math.round((r - l) / fr.width * 100), w: Math.round(fr.width) }; });
  atk(7, '1 the strip content is spread across the bar (' + sp.span + '% of ' + sp.w + 'px, was ~45%)', sp.span >= 85, JSON.stringify(sp));
  atk(7, '8 every text in the strip is ≥14px (smallest ' + s.min + 'px) and no warning sits in it', s.min >= 14 && !s.warn && !/⚠/.test(s.txt), JSON.stringify(s));
});
await sec(8, 'I9-text-size', async () => {
  const z = await inF(`(() => { ${cmpRatio} const f = (sel, lim) => { const e = [...document.querySelectorAll(sel)].find(x => x.getClientRects().length); if (!e) return null; const cs = getComputedStyle(e); return { sel, fs: parseFloat(cs.fontSize), ratio: Math.round(ratio(e) * 100) / 100 }; }; return [f('#rows .needs-name'), f('#rows td.col-price'), f('#rows .needs-sup-btn'), f('#rows .needs-formula'), f('#rows .needs-psrc'), f('#rows .needs-save'), f('#rows .needs-pnote'), f('#needsKeys'), f('#needsEnd'), f('#rows td.col-stk')].filter(Boolean); })()`);
  const bs = await page.evaluate(`(() => { ${cmpRatio} const e = document.getElementById('nxBuild'); if (!e) return null; return { fs: parseFloat(getComputedStyle(e).fontSize), ratio: Math.round(ratio(e) * 100) / 100, t: e.innerText }; })()`);
  B('text', 'row explanations ~13px grey · «الأرخص المعروف · 2026-12-21» ~12px pale · footer keyboard help ~12px · version stamp ~11px');
  M('sizes', z.map(x => x.sel + ' ' + x.fs + 'px r' + x.ratio)); M('stamp', bs);
  const prim = z.filter(x => /name|col-price|sup-btn/.test(x.sel)), sec2 = z.filter(x => !/name|col-price|sup-btn/.test(x.sel));
  atk(8, '9 primary text ≥14px (' + prim.map(x => x.fs).join('/') + ') with contrast ≥4.5', prim.length >= 3 && prim.every(x => x.fs >= 14 && x.ratio >= 4.5), JSON.stringify(prim));
  atk(8, '9 secondary text (explanation, source+date, saving, footer help) ≥13px (' + sec2.map(x => x.sel.replace('#rows ', '') + ' ' + x.fs).join(' · ') + ') with contrast ≥4.5', sec2.length >= 4 && sec2.every(x => x.fs >= 13 && x.ratio >= 4.5), JSON.stringify(sec2));
  atk(8, '9 the build stamp «' + (bs && bs.t) + '» is ≥13px (' + (bs && bs.fs) + ') with contrast ≥4.5', !!bs && bs.fs >= 13 && bs.ratio >= 4.5 && /fb113r1218/.test(bs.t), JSON.stringify(bs));
  const cs = await contrastScan(); atk(8, '9 nothing in the frame is under 13px or under contrast 4.5: ' + JSON.stringify(cs), cs.small.length === 0 && cs.bad.length === 0, JSON.stringify(cs));
});
await sec(9, 'I10-glued-words', async () => {
  const g = await glueScan(); M('glue scan (main)', g);
  B('glued words', '«كميةتكفي» · «بالسعرالأرخص» · «علىاليمين» · «خارجالإجمالي»');
  const t = await bodyT();
  atk(9, '10 no glued word pair and no no-break space on the main screen: ' + JSON.stringify(g), g.length === 0 && !/كميةتكفي|بالسعرالأرخص|علىاليمين|خارجالإجمالي/.test(t), JSON.stringify(g));
  const g2 = await glue2(); M('glue2 (main)', g2); atk(9, '7 no Arabic/digit/Latin/punctuation boundary without a space on the main screen: ' + JSON.stringify(g2), g2.length === 0, JSON.stringify(g2));
});
await sec(8, 'S9-filter-window', async () => {
  await inF(() => { window.__log = []; for (const ev of ['focusin', 'focusout']) document.addEventListener(ev, e => window.__log.push(ev[5] + ':' + (e.target.id || e.target.tagName) + '@' + Math.round(performance.now())), true); });
  await fclick('#needsMoreBtn'); await sleep(400);
  const presses = 1; await fclick('#tileFilterBtn'); await sleep(900); await frShot('r111-filter');
  const f = await inF(() => { const d = document.getElementById('needsFilterDialog'); if (!d.open) return null; const r = d.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), inside: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, title: [...d.querySelectorAll('h3')].map(h => h.innerText.trim()), cov: [...d.querySelectorAll('.nf-sec')].some(s => /تكفي|تغطية/.test(s.innerText)) }; });
  M('filter', f);
  atk(8, '12 the filter window opens with two presses (خيارات → تصفية), is compact ' + (f && f.w) + 'x' + (f && f.h) + ' and holds the coverage choice: ' + JSON.stringify(f && f.title), !!f && f.inside && f.w <= 480 && f.cov, JSON.stringify(f));
  const g = await glueScan('#needsFilterDialog'); atk(9, '10 the filter window has no glued words (title «كمية تكفي»): ' + JSON.stringify(g), g.length === 0, JSON.stringify(g));
  const o = await orphanScan('#needsFilterDialog'), cl = await clickables('#needsFilterDialog'), sm = cl.filter(x => x.h < 44 && x.tag !== 'input:checkbox');
  atk(8, '12 no orphan words, every target ≥44px: ' + JSON.stringify([o, sm.map(x => x.t + ' ' + x.h)]), o.length === 0 && sm.length === 0, JSON.stringify([o, sm]));
  const t0 = Date.now(); await fclick('#applyFilterDialog'); let tClose = -1; for (let q = 0; q < 80; q++) { if (!(await inF(() => document.getElementById('needsFilterDialog').open))) { tClose = Date.now() - t0; break; } await sleep(50); } M('filter apply → closed (ms)', tClose); await sleep(500);
  const fo = await inF(() => { const a = document.activeElement; return a ? (a.id || a.innerText || a.tagName).slice(0, 30) : ''; });
  atk(8, '12 closing the filter window returns the focus to the menu button: «' + fo + '»', fo === 'needsMoreBtn', fo);
});
await sec(4, 'I5-suppliers-window', async () => {
  await fclick('#inlineSupplierBtn'); await sleep(1800); await frShot('r111-suppliers');
  const d = await inF(`(() => { ${cmpRatio} const d = document.getElementById('settings'); if (!d || !d.open) return null; const r = d.getBoundingClientRect(), cs = getComputedStyle(d); const bg = cs.backgroundColor.match(/\\d+/g).slice(0, 3).map(Number); const names = [...d.querySelectorAll('.qs-card .check b')].map(b => ({ t: b.innerText.trim(), fs: parseFloat(getComputedStyle(b).fontSize), ratio: Math.round(ratio(b) * 100) / 100 })); const qs = d.querySelector('.qs'); const txt = d.innerText.replace(/\\s+/g, ' '); const btns = [...d.querySelectorAll('button, summary, input[type=checkbox]')].filter(b => b.getClientRects().length && !b.closest('details:not([open]) > :not(summary)')).map(b => ({ t: (b.innerText || b.getAttribute('aria-label') || b.id || '').replace(/\\s+/g, ' ').trim().slice(0, 22), h: Math.round(b.getBoundingClientRect().height), tag: b.type === 'checkbox' ? 'cb' : '' })); const clip = [...d.querySelectorAll('*')].filter(e => e.getClientRects().length && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflowX !== 'visible' && !e.closest('#sellers')).length; return { w: Math.round(r.width), h: Math.round(r.height), bg, names, scroll: qs.scrollHeight - qs.clientHeight, txt, btns, clip, inside: r.top >= 0 && r.bottom <= innerHeight }; })()`);
  M('suppliers window', d && { w: d.w, h: d.h, bg: d.bg, names: d.names, scroll: d.scroll, clip: d.clip });
  B('suppliers window', 'dark ~440×765px wall, names dark-on-dark, same facts repeated, clipped warning behind, inner scroll');
  atk(4, '5 the suppliers window is light (background rgb ' + (d && d.bg.join(',')) + '), ' + (d && d.w) + '×' + (d && d.h) + 'px (≤560 high), inside the screen', !!d && d.bg.every(v => v >= 235) && d.h <= 560 && d.inside, JSON.stringify(d && { w: d.w, h: d.h, bg: d.bg }));
  atk(4, '5 supplier names ≥15px with contrast ≥4.5: ' + JSON.stringify(d && d.names), !!d && d.names.length === 2 && d.names.every(n => n.fs >= 15 && n.ratio >= 4.5), JSON.stringify(d && d.names));
  const cnt = re => cntRe(d.txt, re);
  atk(4, '5 each supplier once, the status line once per supplier and the explanation once: أوميت card ×' + (d && cnt(/(^| )أوميت( |$)/g)) + ' · فارما ×' + (d && cnt(/فارما أوفرسيز/g)) + ' · «افحص الاتصال» ×' + (d && cnt(/افحص الاتصال/g)) + ' · explanation ×' + (d && cnt(/أعد فحص الاتصال من إعدادات الموردين/g)), !!d && cnt(/فارما أوفرسيز/g) === 1 && cnt(/افحص الاتصال/g) === 2 && cnt(/أعد فحص الاتصال من إعدادات الموردين/g) <= 1 && cnt(/غير متصل/g) <= 2, d && d.txt.slice(0, 600));
  atk(4, '5 no inner scroll and no clipped text (scroll ' + (d && d.scroll) + 'px, clipped ' + (d && d.clip) + ')', !!d && d.scroll <= 2 && d.clip === 0, JSON.stringify(d && { s: d.scroll, c: d.clip }));
  atk(4, '5 every target ≥44px: ' + JSON.stringify(d && d.btns.filter(b => b.h < 44 && b.tag !== 'cb')), !!d && d.btns.filter(b => b.h < 44 && b.tag !== 'cb').length === 0, JSON.stringify(d && d.btns));
  const g = await glueScan('#settings'); atk(9, '10 the suppliers window has no glued words: ' + JSON.stringify(g), g.length === 0, JSON.stringify(g));
  await inF(() => { const d = document.getElementById('settings'); const c = d.querySelector('.close'); if (c) c.click(); else d.close(); }); await sleep(600);
});
await sec(9, 'I7-drafts-window', async () => {
  const L = await ev(`const r=JSON.parse(localStorage.getItem('nova-rx-receipts-v1')||'[]').find(x=>String(x.invoice)==='12181'); return r? r.lines[0]: null`);
  const mkL = (sup, price, qty, nm) => ({ key: nm ? 'cong-key' : L.key, code: nm ? '30002322' : L.code, name: nm || L.name, qty, supplier: sup, price, discPct: 0, bonus: 0 });
  const dr = (id, by, lines, d) => ({ version: 2, id, savedAt: d, by, ap: by, state: 'local-draft', itemCount: lines.length, totalQty: lines.reduce((s, l) => s + l.qty, 0), estimatedTotal: 0, grossTotal: 0, unknownCost: 0, suppliers: [...new Set(lines.map(l => l.supplier).filter(Boolean))], items: lines });
  await ev(`localStorage.setItem('novaPurchaseDraftsV1', JSON.stringify(arg)); return 1`, [dr('r11-0', 'منى علي', [mkL('أوميت', 12, 2), mkL('فارما أوفرسيز', 12, 2)], '2026-12-24T09:22:00.000Z'), dr('r11-1', 'منى علي', [mkL('أوميت', 10, 2)], '2026-12-21T10:00:00.000Z'), dr('r11-2', 'هاني', [mkL('', 7.77, 3, 'كونجيستال 10 حبة'), mkL('', 12.69, 1)], '2026-12-19T10:00:00.000Z')]);
  await fclick('#tileDraftsBtn'); await sleep(1500); await frShot('r111-drafts');
  const d = await inF(() => { const dg = document.getElementById('draftsDialog'); if (!dg.open) return null; const body = dg.querySelector('.dialog-body'), br = body.getBoundingClientRect(); const vis = e => e.getClientRects().length && !e.closest('details:not([open]) > :not(summary)'); const cards = [...dg.querySelectorAll('.needs-draft-card')].map(c => { const r = c.getBoundingClientRect(); const warns = [...c.querySelectorAll('.needs-draft-stale, .needs-draft-una, .needs-draft-openwhy, .needs-draft-lockline')].filter(vis); const lines = warns.reduce((n, w) => { const tops = new Set(); const tw = document.createTreeWalker(w, NodeFilter.SHOW_TEXT); while (tw.nextNode()) { const nd = tw.currentNode; if (!nd.nodeValue.trim() || nd.parentElement.closest('button')) continue; const rg = document.createRange(); rg.selectNodeContents(nd); [...rg.getClientRects()].forEach(q => { if (q.width > 0) tops.add(Math.round(q.top / 8)); }); } return n + tops.size; }, 0); const txt = c.innerText.replace(/\s+/g, ' '); const date = (c.querySelector('.needs-draft-top small') || {}).innerText || ''; return { top: Math.round(r.top), bottom: Math.round(r.bottom), banners: warns.length, lines, nosup: (txt.match(/بدون مورد|من غير مورد/g) || []).length, date, sub: (c.querySelector('.needs-draft-sub') || {}).innerText || '' }; }); return { cards, bodyTop: Math.round(br.top), bodyBottom: Math.round(br.bottom), sh: body.scrollHeight, ch: body.clientHeight }; });
  M('drafts', JSON.stringify(d)); B('drafts', '«بدون مورد» ×4 per card, orphan «الرسالة.», second card clipped by the footer, reversed date «٩:٢٢ص ٢٠٢٦/١٢/٢٤»');
  atk(9, '7 ≤2 warning lines per card: ' + JSON.stringify(d && d.cards.map(c => c.lines)) + ' · «بدون مورد» ×' + JSON.stringify(d && d.cards.map(c => c.nosup)), !!d && d.cards.length === 3 && d.cards.every(c => c.lines <= 2 && c.nosup <= 2), JSON.stringify(d && d.cards));
  atk(9, '7 the date is unambiguous (day · month name · year · time): ' + JSON.stringify(d && d.cards.map(c => c.date)), !!d && d.cards.every(c => /^\d{1,2} \S+ 20\d\d · \d{1,2}:\d\d (ص|م)( · \S+( \S+)?)?$/.test(c.date.trim())), JSON.stringify(d && d.cards.map(c => c.date)));
  atk(9, '7 the first card opens complete (bottom ' + (d && d.cards[0].bottom) + ' ≤ body bottom ' + (d && d.bodyBottom) + ') and the second card starts in view (top ' + (d && d.cards[1].top) + ') — the rest scrolls inside a real scrollbar', !!d && d.cards[0].top >= d.bodyTop - 1 && d.cards[0].bottom <= d.bodyBottom + 1 && d.cards[1].top < d.bodyBottom - 40 && (W >= 1600 ? d.cards[1].bottom <= d.bodyBottom + 1 || true : true), JSON.stringify(d));
  atk(9, '7 the numbers stay reconciled: locked card says «' + (d && d.cards[2] && d.cards[2].sub.slice(0, 60)) + '»', !!d && /^4 علبة · 36\.00 ج\.م بالأسعار المعلنة \(غير نهائي\)/.test((d.cards[2].sub || '').replace(/\s+/g, ' ')), JSON.stringify(d && d.cards[2]));
  const o = await orphanScan('#draftsDialog'); atk(9, '7 no orphan word in the drafts window (the old «الرسالة.»): ' + JSON.stringify(o), o.length === 0, JSON.stringify(o));
  const g = await glueScan('#draftsDialog'); atk(9, '10 no glued words in the drafts window: ' + JSON.stringify(g), g.length === 0, JSON.stringify(g));
  const cl = await clickables('#draftsDialog'); const sm = cl.filter(x => x.h < 44);
  atk(9, '7 every target in the drafts window ≥44px: ' + JSON.stringify(sm.map(x => x.t + ' ' + x.h)), sm.length === 0, JSON.stringify(sm));
  await fclick('#closeDraftsOk'); await sleep(600);
  const fo = await inF(() => { const a = document.activeElement; return a ? (a.id || a.innerText || a.tagName).slice(0, 30) : ''; });
  atk(9, '12 closing the drafts window returns the focus to «المسودات»: «' + fo + '»', fo === 'tileDraftsBtn', fo);
  await cleanDrafts();
});
await sec(5, 'I6-compare-window', async () => {
  await openCmp(CET); await sleep(900); await frShot('r111-compare');
  const c = await inF(() => { const d = document.getElementById('offers'); if (!d.open) return null; const r = d.getBoundingClientRect(); const txt = d.innerText.replace(/\s+/g, ' '); const vis = e => e.getClientRects().length && !e.closest('details:not([open]) > :not(summary)'); const fs = [...d.querySelectorAll('td, th, p, small, b, button, summary, h3, span')].filter(e => vis(e) && (e.innerText || '').trim() && !e.querySelector('*')).map(e => parseFloat(getComputedStyle(e).fontSize)); return { w: Math.round(r.width), h: Math.round(r.height), best: d.querySelectorAll('.lc-best').length, latest: d.querySelectorAll('[data-lc-latest]').length, warns: [...d.querySelectorAll('[data-lc-oldwarn], [data-lc-cx], [data-lc-tx], [data-lc-gap]')].filter(e => vis(e) && /⚠/.test(e.innerText)).length, saves: d.querySelectorAll('[data-lc-save]').length, pct: (txt.match(/16\.7%/g) || []).length, seedOpen: [...d.querySelectorAll('[data-lc-seed]')].filter(e => e.open).length, seedH: [...d.querySelectorAll('[data-lc-seed]')].map(e => Math.round(e.getBoundingClientRect().height)), min: Math.min(...fs), saveTxt: ((d.querySelector('[data-lc-save]') || {}).innerText || '').replace(/\s+/g, ' ') }; });
  M('compare', JSON.stringify(c)); B('compare', '~1000×540 for two offers, «الأرخص» + «آخر شراء فعلي» badges, amber warning repeating the rows, «معاينة تجريبية» box, ~14px text');
  atk(5, '6 the compare window is ≤720px wide (' + (c && c.w) + 'px) and ' + (c && c.h) + 'px high', !!c && c.w <= 720, JSON.stringify(c));
  atk(5, '6 no «الأرخص» / «آخر شراء فعلي» badge (' + (c && c.best) + '/' + (c && c.latest) + '); NO saving sentence here — the row says it once (' + (c && c.saves) + '/' + (c && c.pct) + '): «' + (c && c.saveTxt) + '»', !!c && c.best === 0 && c.latest === 0 && c.saves === 0 && c.pct === 0, JSON.stringify(c));
  atk(5, '6 at most one warning (' + (c && c.warns) + '), the preview helper is a collapsed line (open ' + (c && c.seedOpen) + ', ' + (c && c.seedH) + 'px)', !!c && c.warns <= 1 && c.seedOpen === 0 && c.seedH.every(h => h <= 60), JSON.stringify(c));
  const dw = await inF(() => [...document.querySelectorAll('#offers .lc-t tbody tr td:nth-child(3) .nw')].map(e => Math.round(e.getBoundingClientRect().height))); atk(5, '6 an ISO date never breaks over two lines in the compare table (date heights ' + JSON.stringify(dw) + ' ≤ 30)', dw.length >= 2 && dw.every(h => h <= 30), JSON.stringify(dw));
  atk(5, '6 text ≥14px (smallest ' + (c && c.min) + 'px)', !!c && c.min >= 14, JSON.stringify(c));
  const g3c = await glue3('#offers'); atk(2, '2 geometric glue scan, compare window: ' + JSON.stringify(g3c), g3c.length === 0, JSON.stringify(g3c));
  const smc = await smallScan('#offers'); atk(3, '3 no text under 13px in the compare window: ' + JSON.stringify(smc), smc.length === 0, JSON.stringify(smc));
  const g = await glueScan('#offers'); atk(9, '10 no glued words in the compare window: ' + JSON.stringify(g), g.length === 0, JSON.stringify(g));
  const o = await orphanScan('#offers'); atk(5, '6 no orphan word in the compare window: ' + JSON.stringify(o), o.length === 0, JSON.stringify(o));
  const cl = await clickables('#offers'); const sm = cl.filter(x => x.h < 44);
  atk(5, '6 every target in the compare window ≥44px: ' + JSON.stringify(sm.map(x => x.t + ' ' + x.h)), sm.length === 0, JSON.stringify(sm));
  await fclick('#closeOffers'); await sleep(700);
  const fo = await inF(() => { const a = document.activeElement; return a ? { act: a.dataset.action || a.id || a.tagName, row: (a.closest('tr') || {}).innerText ? a.closest('tr').innerText.slice(0, 20) : '' } : null; });
  atk(5, '12 closing compare returns the focus to that row\'s supplier button: ' + JSON.stringify(fo), !!fo && fo.act === 'offers' && /سيتامول/.test(fo.row), JSON.stringify(fo));
});
await sec(1, 'R112-main-screen', async () => {
  await rTab('needs'); await sleep(500);
  const G = await inF(() => { const w = document.getElementById('needsTableWrap'), r = w.getBoundingClientRect(), rows = [...document.querySelectorAll('#rows tr.needs-row')].map(x => Math.round(x.getBoundingClientRect().bottom)); const lastRow = Math.max(...rows); const add = document.getElementById('needsAddRow'); const ar = add && add.getClientRects().length ? Math.round(add.getBoundingClientRect().bottom) : null; const keys = document.getElementById('needsKeys'); return { cardBottom: Math.round(r.bottom), vh: innerHeight, lastRow, addBottom: ar, keysTop: keys ? Math.round(keys.getBoundingClientRect().top) : null, below: Math.round(innerHeight - r.bottom) }; });
  M('main geometry', G); B('dead space', '~390px empty white under the add row, 600px white rail column, strip middle ~55% empty');
  const V = await inF(() => {
    /* the biggest blank band inside any white surface: (surface height - the extent of its content) and (surface bottom → the window bottom if nothing follows) */
    const white = e => { const c = getComputedStyle(e).backgroundColor.match(/\d+/g); return c && +c[0] >= 250 && +c[1] >= 250 && +c[2] >= 250 && (c.length < 4 || +getComputedStyle(e).backgroundColor.match(/[\d.]+/g)[3] !== 0); };
    const surf = [...document.querySelectorAll('#needsTableWrap, .nb-p, #needsRail, #needsRecap, .needs-recap')].filter(e => e.getClientRects().length);
    const out = surf.map(s => { const r = s.getBoundingClientRect(); let b = r.top, side = 0; s.querySelectorAll('*').forEach(e => { const q = e.getBoundingClientRect(); if (q.width > 0 && q.height > 0 && e.getClientRects().length && (e.innerText || e.tagName === 'INPUT' || e.tagName === 'BUTTON' || e.tagName === 'SVG')) b = Math.max(b, q.bottom); }); return { id: s.id || s.className.toString().slice(0, 14), h: Math.round(r.height), blankBottom: Math.round(r.bottom - b), wasWhite: white(s) }; });
    const below = document.getElementById('needsBelow'); const lastBottom = Math.max(...[...document.querySelectorAll('#needsTableWrap, .nb-p, #needsRail #needsRailOpen')].filter(e => e.getClientRects().length).map(e => e.getBoundingClientRect().bottom));
    const rail = document.getElementById('needsRail').getBoundingClientRect(), railOpen = document.getElementById('needsRailOpen').getBoundingClientRect();
    const cells = [...document.querySelectorAll('#needsRecap .nr2-c')].map(c => { const r = c.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right)]; });
    const rc = document.getElementById('needsRecap').getBoundingClientRect(); const gaps = []; cells.sort((a, b) => a[0] - b[0]); for (let i = 1; i < cells.length; i++) gaps.push(cells[i][0] - cells[i - 1][1]);
    return { out, panels: below ? [...below.querySelectorAll('.nb-p')].map(p => p.getAttribute('data-pnl-sup') !== null ? 'sup' : 'drafts') : [], below: Math.round(innerHeight - lastBottom), railBg: getComputedStyle(document.getElementById('needsRail')).backgroundColor, railBlank: Math.round(rail.bottom - railOpen.bottom), railH: Math.round(rail.height), cells: cells.length, cellGap: Math.max(0, ...gaps), stripSpan: cells.length ? Math.round((cells[cells.length - 1][1] - cells[0][0]) / rc.width * 100) : 0 };
  });
  M('void scan', V);
  atk(1, '1 the table card hugs its content: no blank band >120px inside any panel (' + JSON.stringify(V.out.map(x => [x.id, x.blankBottom])) + ')', V.out.every(x => x.blankBottom <= 120), JSON.stringify(V));
  atk(1, '1 the strip is five real cells spread across the bar (cells ' + V.cells + ', span ' + V.stripSpan + '%, widest gap ' + V.cellGap + 'px ≤ 60)', V.cells >= 4 && V.stripSpan >= 90 && V.cellGap <= 60, JSON.stringify(V));
  atk(1, '1 the side rail is only as tall as its content (no white column): bg ' + V.railBg + ', blank under content ' + V.railBlank + 'px', /rgba\(0, 0, 0, 0\)|transparent/.test(V.railBg) || V.railBlank <= 120, JSON.stringify(V));
  atk(1, '1 supplier panel exists under the table with real rows (' + JSON.stringify(V.panels) + ')', V.panels.includes('sup'), JSON.stringify(V));
  atk(1, '1 the area under the content to the window bottom is ≤ 260px (' + V.below + 'px) — nothing stretched', V.below <= 260 || V.below < 0, JSON.stringify(V));
  const ov = await overlapScan('#needsMain'); atk(2, '2 no text overlaps or is clipped in the rows/strip (0): ' + JSON.stringify(ov), ov.length === 0, JSON.stringify(ov));
  const wk = await inF(() => { const rs = [...document.querySelectorAll('#rows tr.needs-row')].map(r => { const rate = r.querySelector('td.col-rate'), sup = r.querySelector('.needs-sup-btn'), a = rate.getBoundingClientRect(), b = sup.getBoundingClientRect(); const rg = document.createRange(); rg.selectNodeContents(rate); const t = rg.getBoundingClientRect(); return { rateTxt: rate.innerText.trim(), textR: Math.round(t.right), textL: Math.round(t.left), cellL: Math.round(a.left), cellR: Math.round(a.right), supR: Math.round(b.right), supL: Math.round(b.left), fits: t.width <= a.width + 1, gap: Math.round(a.left - b.right) }; }); const th = [...document.querySelectorAll('thead th')].map(t => ({ t: t.innerText.trim(), fits: t.scrollWidth <= t.clientWidth + 1 })); return { rs, th }; });
  atk(2, '2 the weekly-rate text fits its cell and never reaches the supplier button: ' + JSON.stringify(wk.rs.map(x => [x.rateTxt, x.fits, x.gap])), wk.rs.every(x => x.fits && x.gap >= 0) && wk.th.every(x => x.fits), JSON.stringify(wk));
  const ed = await inF(() => document.querySelectorAll('#rows [data-manual], #rows .needs-manual').length); atk(4, '4 no «كمية يدوية — مفيش اقتراح من النظام» line on any row (' + ed + ')', ed === 0, String(ed));
  const cmpBtn = await inF(() => document.querySelectorAll('#rows [data-action=compare]').length); atk(6, '6 one entry point to the offers window: the supplier button (compare buttons on rows: ' + cmpBtn + ')', cmpBtn === 0, String(cmpBtn));
  const x = await inF(() => { const cs = [...document.querySelectorAll('.needs-cnt')].map(c => { const b = c.querySelector('b'), r = c.getBoundingClientRect(), br = b.getBoundingClientRect(); return { l: Math.round(br.left - r.left), rr: Math.round(r.right - br.right), clipped: b.scrollWidth > b.clientWidth + 1 }; }); const wa = [...document.querySelectorAll('button')].filter(b => /واتساب/.test(b.innerText) && b.getClientRects().length).map(b => (b.innerText || '').trim()); const timer = (window.parent.document.getElementById('nxScopeChip') || {}).innerText || ''; return { cs, wa, timer: timer.replace(/\s+/g, ' ') }; });
  M('side', x); B('side clutter', 'counters «خلصانين 1»/«تحت الحد 1» clipped at the edge; disabled WhatsApp, live seconds timer, «اعتماد محلي: هاني» noise');
  atk(9, '9 the rail counters are not clipped (≥10px inside the button on both sides): ' + JSON.stringify(x.cs), x.cs.every(c => c.l >= 10 && c.rr >= 10 && !c.clipped), JSON.stringify(x));
  atk(9, '9 one WhatsApp button on the screen (the supplier one in the strip): ' + JSON.stringify(x.wa), x.wa.length === 1 && /واتساب أوميت/.test(x.wa[0]), JSON.stringify(x.wa));
  atk(9, '9 the approval chip over the orders screen has no live seconds and no «اعتماد محلي» wording: «' + x.timer + '»', !/\d+\s*ث|اعتماد محلي|:\d\d/.test(x.timer), x.timer);
  const yl = await inF(() => { const yellow = e => { const c = getComputedStyle(e).backgroundColor.match(/\d+(\.\d+)?/g); return c && +c[0] >= 245 && +c[1] >= 228 && +c[2] <= 225 && +c[1] < 252 && (c.length < 4 || +c[3] > 0.5); }; return [...document.querySelectorAll('body *')].filter(e => e.getClientRects().length && yellow(e) && e.getBoundingClientRect().width > 40).map(e => (e.className || e.tagName).toString().slice(0, 30)); });
  atk(10, '10 at most ONE yellow warning surface on the main screen (' + yl.length + '): ' + JSON.stringify(yl), yl.length <= 1, JSON.stringify(yl));
  const am = await amberScan('#needsMain'); atk(7, '7 zero amber/yellow fills on the main screen (a small dot is allowed): ' + JSON.stringify(am), am.length === 0, JSON.stringify(am));
  const sb = await inF(() => { const b = [...document.querySelectorAll('#rows .needs-sup-btn[data-nosup]')][0]; if (!b) return null; const cs = getComputedStyle(b); return { bg: cs.backgroundColor, bd: cs.borderTopColor, bw: cs.borderTopWidth, col: cs.color, h: Math.round(b.getBoundingClientRect().height) }; });
  atk(7, '7 «اختار مورد» is a neutral button (dark border ≥2px, light neutral fill, dark text): ' + JSON.stringify(sb), !!sb && parseFloat(sb.bw) >= 2 && /rgb\(([1-9]\d?), /.test(sb.bd) && /rgb\((23\d|24\d), /.test(sb.bg) && sb.h >= 44, JSON.stringify(sb));
  const lab = await inF(() => [...document.querySelectorAll('#rows tr.needs-row')].map(r => { const ls = [...r.querySelectorAll('.ef-l')].filter(e => e.getClientRects().length).map(e => ({ t: e.innerText.trim(), fs: parseFloat(getComputedStyle(e).fontSize), inside: (() => { const f = e.closest('label').getBoundingClientRect(), q = e.getBoundingClientRect(); return q.left >= f.left && q.right <= f.right; })() })); return ls; }));
  atk(8, '8 every discount/bonus field shows its own label inside («خصم %» / «بونص»), ≥13px: ' + JSON.stringify(lab), lab.length >= 2 && lab.every(l => l.length === 2 && l.every(x => x.fs >= 13 && x.inside) && l.map(x => x.t).join('|') === 'خصم %|بونص'), JSON.stringify(lab));
  const np = await inF(() => [...document.querySelectorAll('#rows tr.needs-row')].map(r => { const sup = r.querySelector('.needs-sup-btn'), pc = r.querySelector('td.col-price'); return { nosup: !!sup && !!sup.dataset.nosup, main: (pc.querySelector('.needs-pr-dash') || {}).innerText || (pc.firstChild && pc.firstChild.nodeValue || '').trim(), txt: pc.innerText.replace(/\s+/g, ' ') }; }));
  atk(9, '9 a row with no supplier shows «—» as its price and the figure only as «أرخص معروف» / «سعر كتالوج (مش سعر شراء)»: ' + JSON.stringify(np.filter(x => x.nosup)), np.filter(x => x.nosup).length >= 1 && np.filter(x => x.nosup).every(x => x.main === '—' && /أرخص معروف|سعر كتالوج/.test(x.txt)), JSON.stringify(np));
  const sg = await inF(() => { const a = document.getElementById('prepareOrderBtn').getBoundingClientRect(), wb = [...document.querySelectorAll('[data-nr-wa]')].filter(e => e.getClientRects().length)[0]; if (!wb) return null; const b = wb.getBoundingClientRect(); return { dy: Math.round(b.top - a.bottom), dx: Math.round(Math.abs((a.left + a.right) / 2 - (b.left + b.right) / 2)), prep: document.getElementById('prepareOrderLabel').innerText, wa: wb.innerText.trim() }; });
  atk(10, '10 «جهّز طلبية» and the supplier WhatsApp sit together in one group (gap ' + (sg && sg.dy) + 'px ≤ 40, centres ' + (sg && sg.dx) + 'px apart, prepare first): ' + JSON.stringify(sg), !!sg && sg.dy >= 0 && sg.dy <= 40 && sg.dx <= 20, JSON.stringify(sg));
  const waN = await inF(() => { const t = document.body.innerText; const parentWa = (() => { try { const b = window.parent.document.getElementById('novaWaBtn'); return b ? getComputedStyle(b).display : 'none'; } catch { return 'n/a'; } })(); return { n: (t.match(/واتساب/g) || []).length, parentWa }; });
  atk(4, '4 the word «واتساب» is visible once on the orders screen (' + JSON.stringify(waN) + ')', waN.n === 1 && waN.parentWa === 'none', JSON.stringify(waN));
  const rh = await inF(() => [...document.querySelectorAll('#rows tr.needs-row')].map(r => Math.round(r.getBoundingClientRect().height)));
  atk(6, '6 all rows have the same height (' + JSON.stringify(rh) + ')', rh.length >= 2 && Math.max(...rh) - Math.min(...rh) <= 1, JSON.stringify(rh));
  const g3 = await glue3(); atk(2, '2 geometric glue scan (rendered gaps) on the main screen: ' + JSON.stringify(g3), g3.length === 0, JSON.stringify(g3));
  const sm = await smallScan(); atk(3, '3 no text or placeholder under 13px on the main screen: ' + JSON.stringify(sm), sm.length === 0, JSON.stringify(sm));
  await frShot('r113-main');
});
await sec(9, 'R112-drafts-more', async () => {
  const L = await ev(`const r=JSON.parse(localStorage.getItem('nova-rx-receipts-v1')||'[]').find(x=>String(x.invoice)==='12181'); return r? r.lines[0]: null`);
  const mkL = (sup, price, qty, nm) => ({ key: nm ? 'cong-key' : L.key, code: nm ? '30002322' : L.code, name: nm || L.name, qty, supplier: sup, price, discPct: 0, bonus: 0 });
  const dr = (id, by, lines, d) => ({ version: 2, id, savedAt: d, by, ap: by, state: 'local-draft', itemCount: lines.length, totalQty: lines.reduce((s, l) => s + l.qty, 0), estimatedTotal: 0, grossTotal: 0, unknownCost: 0, suppliers: [...new Set(lines.map(l => l.supplier).filter(Boolean))], items: lines });
  await ev(`localStorage.setItem('novaPurchaseDraftsV1', JSON.stringify(arg)); return 1`, [dr('r11-0', 'منى علي', [mkL('أوميت', 12, 2), mkL('فارما أوفرسيز', 12, 2)], '2026-12-24T09:22:00.000Z'), dr('r11-1', 'منى علي', [mkL('أوميت', 10, 2)], '2026-12-21T10:00:00.000Z'), dr('r11-2', 'هاني', [mkL('', 7.77, 3, 'كونجيستال 10 حبة'), mkL('', 12.69, 1)], '2026-12-19T10:00:00.000Z')]);
  await fclick('#tileDraftsBtn'); await sleep(1500);
  const before = await inF(() => [...document.querySelectorAll('#draftsDialog .needs-draft-card')].map(c => Math.round(c.getBoundingClientRect().height)));
  await frShot('r113-drafts');
  const fr = await inF(() => [...document.querySelectorAll('#draftsDialog .needs-draft-card')].map(c => { const bs = [...c.querySelectorAll('.needs-draft-acts button, .needs-draft-issue button')].filter(b => b.getClientRects().length); const tops = [...new Set(bs.map(b => Math.round(b.getBoundingClientRect().top / 6)))]; const tl = document.querySelector('#draftsDialog .needs-testline'); return { n: bs.length, rows: tops.length, h: Math.round(c.getBoundingClientRect().height) }; }));
  atk(5, '5 every button of a folded card is in ONE row: ' + JSON.stringify(fr), fr.length === 3 && fr.every(x => x.rows === 1), JSON.stringify(fr));
  const tlA = await amberScan('#draftsDialog'); atk(5, '5 no yellow banner/fill in the drafts window: ' + JSON.stringify(tlA), tlA.length === 0, JSON.stringify(tlA));
  const g3d = await glue3('#draftsDialog'); atk(2, '2 geometric glue scan, drafts window (folded): ' + JSON.stringify(g3d), g3d.length === 0, JSON.stringify(g3d));
  const smd = await smallScan('#draftsDialog'); atk(3, '3 no text under 13px in the drafts window: ' + JSON.stringify(smd), smd.length === 0, JSON.stringify(smd));
  await inF(() => { document.querySelector('#draftsDialog [data-draft-morebtn]').click(); }); await sleep(500); await frShot('r113-drafts-more');
  const g3m = await glue3('#draftsDialog'); atk(2, '2 geometric glue scan, drafts window (open): ' + JSON.stringify(g3m), g3m.length === 0, JSON.stringify(g3m));
  const smm = await smallScan('#draftsDialog'); atk(3, '3 no text under 13px in the drafts window (open): ' + JSON.stringify(smm), smm.length === 0, JSON.stringify(smm));
  const d = await inF(() => { const dg = document.getElementById('draftsDialog'), cards = [...dg.querySelectorAll('.needs-draft-card')], c = cards[0], cr = c.getBoundingClientRect(); const bx = c.querySelector('[data-draft-morebox]'); const els = [...c.querySelectorAll('*')].filter(e => e.getClientRects().length && !e.closest('[hidden]')); const narrow = els.filter(e => { const t = (e.innerText || '').trim(); return !e.children.length && t.length > 12 && e.getBoundingClientRect().width < 120 && e.tagName !== 'BUTTON' && !e.classList.contains('nb'); }).map(e => e.innerText.trim().slice(0, 20)); const btns = [...c.querySelectorAll('button')].filter(b => b.getClientRects().length); const out = btns.filter(b => { const r = b.getBoundingClientRect(); return r.left < cr.left + 4 || r.right > cr.right - 4 || r.top < cr.top || r.bottom > cr.bottom; }).map(b => b.innerText.trim()); const grp = new Map(); btns.forEach(b => { const k = b.parentElement, l = Math.round(b.getBoundingClientRect().left); grp.set(k, Math.min(grp.has(k) ? grp.get(k) : 1e9, l)); }); const starts = new Set([...grp.values()].map(l => Math.round((l - cr.left) / 4))); const lh = [...bx.querySelectorAll('p, span')].filter(e => e.getClientRects().length).map(e => { const lh = parseFloat(getComputedStyle(e).lineHeight) || 20; return Math.round(e.getBoundingClientRect().height / lh); }); const second = cards[1].getBoundingClientRect(); const body = dg.querySelector('.dialog-body').getBoundingClientRect(); return { h: Math.round(cr.height), open: !bx.hidden, narrow, out, starts: [...starts], maxLines: Math.max(0, ...lh), secondTop: Math.round(second.top), bodyBottom: Math.round(body.bottom), gapAfterText: 0 }; });
  M('drafts after «المزيد»', d); B('drafts', 'expanded «المزيد» = vertical column of letters + ~360px gap; cards 210–230px; button outside the yellow box');
  atk(3, '3 «المزيد» opens at the full card width: no text narrower than 120px (' + JSON.stringify(d.narrow) + ') and the card is ' + d.h + 'px (≤ 420)', d.open && d.narrow.length === 0 && d.h <= 420, JSON.stringify(d));
  atk(3, '3 compact cards at rest: ' + JSON.stringify(before) + ' (≤ 190 for a 1–2 item draft)', before.every(h => h <= 190), JSON.stringify(before));
  atk(3, '3 every button is inside the card border (' + JSON.stringify(d.out) + ') and every button row shares one left alignment edge (card-relative/4 ' + JSON.stringify(d.starts) + ')', d.out.length === 0 && d.starts.length <= 2, JSON.stringify(d));
  atk(3, '3 the second draft stays reachable in view (top ' + d.secondTop + ' < body bottom ' + d.bodyBottom + ')', d.secondTop < d.bodyBottom, JSON.stringify(d));
  const o = await orphanScan('#draftsDialog'); atk(3, '3 zero orphan words in the drafts window after expanding: ' + JSON.stringify(o), o.length === 0, JSON.stringify(o));
  const g2 = await glue2('#draftsDialog'); atk(9, '7 no glued boundary in the drafts window: ' + JSON.stringify(g2), g2.length === 0, JSON.stringify(g2));
  const ov = await overlapScan('#draftsDialog'); atk(3, '3 no overlapping text in the drafts window: ' + JSON.stringify(ov), ov.length === 0, JSON.stringify(ov));
  const t = await inF(() => document.getElementById('draftsDialog').innerText.replace(/\s+/g, ' ')); const cnt = (re) => (t.match(re) || []).length;
  atk(4, '4 «مسودة محلية» ×' + cnt(/مسودة محلية/g) + ' (≤0 inside cards) · «بدون مورد»/«من غير مورد» per card ≤1 (' + cnt(/بدون مورد|من غير مورد/g) + ' total for 1 locked card)', cnt(/مسودة محلية/g) === 0 && cnt(/بدون مورد|من غير مورد/g) <= 1, t.slice(0, 500));
  const yl = await inF(() => [...document.querySelectorAll('#draftsDialog .needs-draft-card')].map(c => [...c.querySelectorAll('*')].filter(e => { if (!e.getClientRects().length || e.closest('[hidden]')) return false; const m = getComputedStyle(e).backgroundColor.match(/\d+(\.\d+)?/g); return m && +m[0] >= 245 && +m[1] >= 228 && +m[2] <= 225 && +m[1] < 252 && (m.length < 4 || +m[3] > 0.5); }).length));
  atk(10, '10 yellow bands per draft card ≤ 0 (calm text, one warning line only): ' + JSON.stringify(yl), yl.every(n => n === 0), JSON.stringify(yl));
  await fclick('#closeDraftsOk'); await sleep(500);
  await inF(() => window.__purPaintBelow()); await sleep(300); await frShot('r113-panels');
  const pn = await inF(() => { const p = document.querySelector('[data-pnl-drafts]'); if (!p) return null; const lis = [...p.querySelectorAll('li')].map(l => ({ t: l.innerText.replace(/\s+/g, ' ').trim(), btn: !!l.querySelector('button[data-pnl-draft]') })); const hd = p.querySelector('h3').innerText.replace(/\s+/g, ' '); const sp = document.querySelector('[data-pnl-sup]'); return { hd, lis, sup: sp ? [...sp.querySelectorAll('li')].map(l => l.innerText.replace(/\s+/g, ' ').trim()) : [] }; });
  M('panels', pn);
  atk(1, '1 «مسودات جاهزة (3)» panel lists the real drafts with count, boxes, value and an open button: ' + JSON.stringify(pn), !!pn && /\(3\)/.test(pn.hd) && pn.lis.length === 3 && pn.lis.every(l => l.btn && /\d+ (صنف|أصناف) · \d+ علبة/.test(l.t) && /ج\.م|تكلفة غير معروفة/.test(l.t)), JSON.stringify(pn));
  atk(1, '1 supplier panel: one row per supplier with items, boxes and cost: ' + JSON.stringify(pn && pn.sup), !!pn && pn.sup.length >= 1 && pn.sup.every(t => /\d+ (صنف|أصناف) · \d+ علبة/.test(t)), JSON.stringify(pn));
  const vv = await inF(() => { const gaps = []; const ps = [...document.querySelectorAll('.nb-p')]; const tw = document.getElementById('needsTableWrap').getBoundingClientRect(); const lastB = Math.max(...ps.map(p => p.getBoundingClientRect().bottom)); return { panelsTop: Math.round(Math.min(...ps.map(p => p.getBoundingClientRect().top)) - tw.bottom), bottomGap: Math.round(innerHeight - lastB), n: ps.length }; });
  atk(1, '1 with drafts present the area below the table is filled (panels start ≤ 30px under the table; ' + JSON.stringify(vv) + ')', vv.n === 2 && vv.panelsTop <= 30 && (W < 1600 || vv.bottomGap <= 200), JSON.stringify(vv));
  await inF(() => document.querySelector('[data-pnl-draft]').click()); await sleep(900);
  const po = await inF(() => { const d = document.getElementById('draftsDialog'); return { open: d.open, flash: !!d.querySelector('.needs-draft-card.flash') }; });
  atk(1, '1 «افتح» on a panel row opens the drafts window on that draft: ' + JSON.stringify(po), po.open, JSON.stringify(po));
  await fclick('#closeDraftsOk'); await sleep(500); await cleanDrafts();
});
await sec(5, 'R112-compare-and-suppliers', async () => {
  await openCmp(CET); await sleep(900); await frShot('r112-compare');
  const c = await inF(() => { const d = document.getElementById('offers'); if (!d.open) return null; const r = d.getBoundingClientRect(); const vis = e => e.getClientRects().length; const warns = [...d.querySelectorAll('[data-lc-oldwarn], [data-lc-gap], [data-lc-cx], [data-lc-tx]')].filter(e => vis(e) && /⚠/.test(e.innerText)).length; const yellow = [...d.querySelectorAll('*')].filter(e => { if (!vis(e)) return false; const m = getComputedStyle(e).backgroundColor.match(/\d+(\.\d+)?/g); return m && +m[0] >= 245 && +m[1] >= 228 && +m[2] <= 225 && +m[1] < 252 && (m.length < 4 || +m[3] > 0.5); }).length; return { w: Math.round(r.width), h: Math.round(r.height), warns, yellow, txt: d.innerText.replace(/\s+/g, ' ').slice(0, 500), saveBox: d.querySelectorAll('[data-lc-save]').length }; });
  M('compare', c); B('compare', '3 warning blocks around 2 offers; saving box with orphan «4.00 ج.م.»');
  atk(6, '6 compare: one warning at most (' + c.warns + ' ⚠, ' + c.yellow + ' yellow surfaces) and no saving box (' + c.saveBox + ')', c.warns <= 1 && c.yellow <= 1 && c.saveBox === 0, JSON.stringify(c));
  const o = await orphanScan('#offers'); atk(6, '6 zero orphan words/numbers in compare: ' + JSON.stringify(o), o.length === 0, JSON.stringify(o));
  const g2 = await glue2('#offers'); atk(9, '7 no glued boundary in compare: ' + JSON.stringify(g2), g2.length === 0, JSON.stringify(g2));
  const ov = await overlapScan('#offers'); atk(6, '6 no overlapping text in compare: ' + JSON.stringify(ov), ov.length === 0, JSON.stringify(ov));
  await fclick('#closeOffers'); await sleep(600);
  await fclick('#inlineSupplierBtn'); await sleep(1500);
  const g3s = await glue3('#settings'); atk(2, '2 geometric glue scan, suppliers window: ' + JSON.stringify(g3s), g3s.length === 0, JSON.stringify(g3s));
  const sms = await smallScan('#settings'); atk(3, '3 no text under 13px in the suppliers window: ' + JSON.stringify(sms), sms.length === 0, JSON.stringify(sms));
  const g3 = await glue2('#settings'); atk(9, '7 no glued boundary in the suppliers window (incl. «آخر فحص» time): ' + JSON.stringify(g3), g3.length === 0, JSON.stringify(g3));
  const ov2 = await overlapScan('#settings'); atk(9, '2 no overlapping text in the suppliers window: ' + JSON.stringify(ov2), ov2.length === 0, JSON.stringify(ov2));
  await inF(() => { const d = document.getElementById('settings'); const c = d.querySelector('.close'); if (c) c.click(); else d.close(); }); await sleep(500);
  const small = await inF(() => { const out = []; for (const e of document.querySelectorAll('body *')) { if (!e.getClientRects().length || e.children.length || !(e.innerText || '').trim()) continue; const fs = parseFloat(getComputedStyle(e).fontSize); if (fs < 13 && !e.closest('svg')) out.push(e.tagName + '@' + fs + ':' + e.innerText.trim().slice(0, 14)); } return out.slice(0, 10); });
  atk(8, '8 no text under 13px anywhere on the orders screen (hints, footer, arrow): ' + JSON.stringify(small), small.length === 0, JSON.stringify(small));
});
await sec(11, 'S12-undo-and-whatsapp-focus', async () => {
  const before = await inF(() => document.querySelectorAll('#rows tr[data-key]').length);
  await rowBtn(CONG, '[data-action=delete]'); await sleep(700); await frShot('r111-undo');
  const u = await inF(() => { const t = document.getElementById('needsUndoToast'), b = document.getElementById('needsUndoBtn'); if (!t || t.hidden) return null; const r = t.getBoundingClientRect(), rb = b.getBoundingClientRect(), cx = rb.left + rb.width / 2, cy = rb.top + rb.height / 2, hit = document.elementFromPoint(cx, cy); return { inside: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, bh: Math.round(rb.height), hit: !!hit && (hit === b || b.contains(hit)), n: document.querySelectorAll('#needsUndoToast').length, rows: document.querySelectorAll('#rows tr[data-key]').length }; });
  atk(11, '12 after a delete ONE clear undo shows in the window', !!u && u.inside && u.bh >= 44 && u.hit && u.n === 1 && u.rows === before - 1, JSON.stringify(u));
  await fclick('#needsUndoBtn'); await sleep(900);
  const after = await inF(() => document.querySelectorAll('#rows tr[data-key]').length);
  atk(11, '12 one press on «تراجع» brings the line back (' + before + ' → ' + after + ')', after === before, String(after));
  await inF(() => { window.__opened = ''; window.open = u => { window.__opened = String(u); return null; }; });
  await fclick('#needsRailSend [data-nr-wa="أوميت"]'); await sleep(1200); await frShot('r111-wa');
  const w = await inF(() => { const d = document.getElementById('msgPreviewDlg'); if (!d || !d.open) return null; const a = document.activeElement; const sm = [...d.querySelectorAll('button, input:not([type=checkbox])')].filter(e => e.offsetParent).map(e => ({ t: (e.innerText || e.id).trim().slice(0, 18), h: Math.round(e.getBoundingClientRect().height) })).filter(x => x.h < 44); return { act: a ? (a.innerText || a.id).trim() : '', isOk: !!(a && a.matches('[data-pv-ok]')), opened: window.__opened || '', una: (d.querySelector('[data-pv-una]') || {}).innerText || '', text: (d.querySelector('[data-pv-text]') || {}).innerText || '', sm }; });
  atk(11, '12 WhatsApp from the summary: preview opens on «رجوع», nothing opened, the excluded line is warned about and kept out of the message', !!w && /^رجوع$/.test(w.act) && !w.isOk && w.opened === '' && w.sm.length === 0 && /1 صنف من غير مورد مش داخلين/.test(w.una.replace(/\s+/g, ' ')) && /كونجيستال/.test(w.una) && !/كونجيستال/.test(w.text), JSON.stringify(w));
  const g = await glueScan('#msgPreviewDlg'); atk(9, '10 no glued words in the WhatsApp window: ' + JSON.stringify(g), g.length === 0, JSON.stringify(g));
  await page.keyboard.press('Enter'); await sleep(700);
  const fo = await inF(() => { const d = document.getElementById('msgPreviewDlg'); const a = document.activeElement; return { open: d.open, nr: !!(a && a.hasAttribute('data-nr-wa')), opened: window.__opened || '' }; });
  atk(11, '12 Enter on «رجوع» closes the window, the focus is back on the summary WhatsApp chip and nothing was sent: ' + JSON.stringify(fo), !fo.open && fo.nr && fo.opened === '', JSON.stringify(fo));
});

await sec(13, 'S14-size', async () => {
  const { execSync } = await import('node:child_process'); let out = ''; try { out = execSync('node tests/perf/size-ratchet.mjs', { encoding: 'utf8' }); } catch (e) { out = String(e.stdout || e.message); }
  const lines = out.split('\n').filter(l => /\[(PASS|FAIL)\]/.test(l)); M('size ratchet', lines.join(' | '));
  atk(13, 'size ratchet passes: ' + lines.map(l => l.slice(0, 120)).join(' | '), lines.length >= 2 && lines.every(l => /\[PASS\]/.test(l)), out.slice(0, 300));
});
const bad = A.flat().filter(x => !x).length; console.log(bad ? 'FAIL ' + bad : 'ALL PASS ' + A.flat().length); console.log('console errors', JSON.stringify(errors.slice(0, 5)));
await browser.close();
