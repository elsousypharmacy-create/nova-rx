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
const ctx = await browser.newContext({ viewport: { width: W, height: H }, locale: 'ar-EG', serviceWorkers: 'block' });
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
const A = Array.from({ length: 12 }, () => []); const atk = (i, n, c, d = '') => { A[i].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[item ${i + 1}] ` + n + (c || !d ? '' : '  ' + d.slice(0, 600))); };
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
const openCmp = async name => { await rowBtn(name, '[data-action=compare]'); await sleep(1500); };
const readCmp = () => inF(() => { const d = document.getElementById('offers'); if (!d || !d.open) return null; const np = [...d.querySelectorAll('[data-lc-np-row]')].map(r => ({ n: r.dataset.lcNpRow, t: r.innerText.replace(/\s+/g, ' '), ask: !!r.querySelector('[data-lc-askprice]'), rec: !!r.querySelector('[data-lc-record]') })); return { rows: [...d.querySelectorAll('[data-lc-row]')].map(r => r.innerText.replace(/\s+/g, ' ')), save: ((d.querySelector('[data-lc-save]') || {}).innerText || '').replace(/\s+/g, ' '), saveBtn: !!d.querySelector('[data-lc-save] [data-lc-addsecond]'), none: ((d.querySelector('[data-lc-none]') || {}).innerText || '').replace(/\s+/g, ' '), noneBtn: !!d.querySelector('[data-lc-none] [data-lc-record]'), np, all: d.innerText.replace(/\s+/g, ' ') }; });
const closeCmp = () => inF(() => { const d = document.getElementById('offers'); if (d && d.open) d.close(); });
const cardSt = i => inF(n => { const c = document.querySelector(`[data-draft-idx="${n}"]`); if (!c) return null; const dis = s => { const b = c.querySelector(s); return b ? !!b.disabled : null; }; const sp = c.querySelector('[data-draft-superseded]'); return { top: ((c.querySelector('.needs-draft-top') || {}).innerText || '').replace(/\s+/g, ' '), sub: ((c.querySelector('.needs-draft-sub') || {}).innerText || '').replace(/\s+/g, ' '), print: dis('[data-draft-print]'), exp: dis('[data-draft-export]'), wa: dis('[data-draft-wa]'), copy: dis('[data-draft-copy]'), kind: sp ? sp.dataset.lockKind : '', reason: sp ? (sp.querySelector('.needs-draft-lockmsg') || sp).innerText.replace(/\s+/g, ' ') : '', assign: !!c.querySelector('[data-draft-assign]'), merge: !!c.querySelector('[data-draft-merge]'), open: !!c.querySelector('[data-draft-opennew]'), una: ((c.querySelector('[data-draft-una]') || {}).innerText || '').replace(/\s+/g, ' ') }; }, i);
const hitSelfF = sel => inF(s => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return null; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); const x = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!x && (x === e || e.contains(x)); }, sel);
const dlgGeo = id => inF(i => { const d = document.getElementById(i); if (!d || !d.open) return null; const R = e => { if (!e) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); }; const r = d.getBoundingClientRect(); return { vw: innerWidth, vh: innerHeight, dlg: R(d), head: R(d.querySelector('.dialog-head')), act: R(d.querySelector('.dialog-actions')), cut: r.top < 52 || r.left < 0 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5 }; }, id);

/* ===== R109 acceptance (Nova's verdict on fb108r1218 = 8.9/10, target 9) — real mouse, default switch OFF, screen-only ===== */
const stampWant = 'fb109r1218';
const rcN = () => ev(`return JSON.parse(localStorage.getItem('nova-rx-receipts-v1')||'[]').map(r=>r.supplier+'|'+r.invoice+'|'+r.date)`);
const waitSeeded = async () => { for (let i = 0; i < 40; i++) { const l = await rcN(); if (l.some(x => /^أوميت\|12181\|/.test(x)) && l.some(x => /^فارما أوفرسيز\|12186\|/.test(x))) return true; await sleep(1000); } return false; };
const money = t => { const m = String(t || '').match(/(\d[\d,]*(?:\.\d+)?)\s*ج\.م/); return m ? Number(m[1].replace(/,/g, '')) : null; };
const rowInfo = nm => inF(n => { const tr = [...document.querySelectorAll('#rows tr[data-key]')].find(t => t.innerText.includes(n)); if (!tr) return null; const g = s => { const e = tr.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }; const ps = tr.querySelector('[data-psrc]'), pn = tr.querySelector('[data-pnote]'); return { key: tr.dataset.key, price: g('.col-price'), psrc: ps ? ps.dataset.psrc : '', sup: g('.col-sup .needs-sup-btn'), supCls: (tr.querySelector('.needs-sup-btn') || {}).className || '', save: g('[data-row-save]'), wa: !!tr.querySelector('[data-action=wa-row]'), pend: g('[data-row-pend]'), recPend: !!tr.querySelector('[data-action=rec-pend]'), pnote: g('[data-pnote]'), pnoteKind: pn ? pn.dataset.pnote : '', all: tr.innerText.replace(/\s+/g, ' ') }; }, nm);
const recapRd = () => inF(() => { const r = document.querySelector('.needs-recap'); if (!r) return null; const tiles = [...r.querySelectorAll('.nr-tiles > div')].map(x => x.innerText.replace(/\s+/g, ' ')); const sups = [...r.querySelectorAll('.nr-sup li')].map(x => ({ t: x.innerText.replace(/\s+/g, ' '), name: x.dataset.supLi || '', save: ((x.querySelector('[data-sup-save]') || {}).innerText || '').replace(/\s+/g, ' '), wa: !!x.querySelector('[data-nr-wa]') })); const u = r.querySelector('[data-nr-una]'); return { tiles, sups, chk: [...r.querySelectorAll('.nr-chk li')].map(l => l.innerText.replace(/\s+/g, ' ')), una: u ? u.innerText.replace(/\s+/g, ' ') : '', assign: !!(u && u.querySelector('[data-nr-assign]')), recprice: !!(u && u.querySelector('[data-nr-recprice]')), boxSplit: ((r.querySelector('[data-box-split]') || {}).innerText || '').replace(/\s+/g, ' '), h: r.clientHeight, sh: r.scrollHeight }; });
const refresh = async nm => { await rowBtn(nm, '[data-action=qty-inc]'); await sleep(500); await rowBtn(nm, '[data-action=qty-dec]'); await sleep(700); };
const cleanDrafts = async () => { await ev(`localStorage.removeItem('novaPurchaseDraftsV1'); return 1`); };
const CET = 'سيتامول 500';
const stubOpen = () => inF(() => { window.__opened = ''; window.open = u => { window.__opened = String(u); return null; }; });
const pvText = () => inF(() => { const d = document.getElementById('msgPreviewDlg'); return d && d.open ? { text: d.querySelector('[data-pv-text]').innerText, to: d.querySelector('[data-pv-to]').innerText, una: d.querySelector('[data-pv-una]').hidden ? '' : d.querySelector('[data-pv-una]').innerText.replace(/\s+/g, ' '), opened: window.__opened || '' } : null; });
const pvClose = () => inF(() => { const d = document.getElementById('msgPreviewDlg'); if (d && d.open) d.close(); });
const dlgClose = id => inF(i => { const d = document.getElementById(i); if (d && d.open) d.close(); }, id);
const seedLine = () => ev(`const r=JSON.parse(localStorage.getItem('nova-rx-receipts-v1')||'[]').find(x=>String(x.invoice)==='12181'); return r? r.lines[0]: null`);
await sec(0, 'S0-setup', async () => {
  await rTab('needs'); await sleep(800);
  if (process.env.LIVE) for (let i = 0; i < 40; i++) { if ((await ev(`return localStorage.getItem('nova-r99-seed-v1')`)) === 'done' && (await ev(`return localStorage.getItem('nova-r106-seed-v1')`)) === 'done') break; await sleep(1000); }
  else { await ev(`localStorage.removeItem('nova-rx-receipts-v1'); localStorage.removeItem('nova-r106-seed-v1'); return 1`); await inF(() => window.__novaR106Seed()); }
  const stamp = await ev(`return document.documentElement.getAttribute('data-nx-build')`); atk(0, 'S0 the page under test carries the marker ' + stampWant + ' (' + BASE + '): ' + stamp, stamp === stampWant, String(stamp));
  const ok = await waitSeeded(); atk(0, 'S0 the seeded invoices 12181 + 12186 are in the fresh browser', ok, JSON.stringify(await rcN()));
});
await sec(0, 'S1-honest-price-labels', async () => {
  await rTab('needs'); await sleep(900); await clearSearch(); await keepOnly('NOPE-NOTHING'); await ev(`localStorage.removeItem('nova-rx-purchase-cost-v1'); return 1`);
  await addFirst(CET); await sleep(700); await rowBtn('سيتامول 500', '[data-action=qty-inc]'); await sleep(700);
  const r = await rowInfo('سيتامول 500'), rc = await recapRd(); M('cetamol row', JSON.stringify(r)); await frShot('r108-price-labels');
  atk(0, '1 the price is labelled by its REAL source and date: «الأرخص المعروف · 2026-12-21» (not «آخر شراء»): «' + (r && r.price) + '»', !!r && /^10\.00 ج\.م/.test(r.price) && r.psrc === 'cheapest' && /الأرخص المعروف · 2026-12-21/.test(r.price) && !/آخر شراء/.test(r.price), JSON.stringify(r));
  atk(0, '1 the note says the TRUE last purchase is newer (فارما أوفرسيز 12.00 · 2026-12-22) and the cheaper price may be old: «' + (r && r.pnote) + '»', !!r && r.pnoteKind === 'old' && /الأرخص المعروف: أوميت · 2026-12-21 10\.00/.test(r.pnote) && /آخر شراء فعلي أحدث: فارما أوفرسيز 12\.00 · 2026-12-22/.test(r.pnote) && /احتمال إن سعر أوميت قديم/.test(r.pnote), JSON.stringify(r && r.pnote));
  atk(0, '1 the note no longer calls the catalogue «قديم» next to a price that IS the last purchase (12.00): no «الكتالوج … قديم»', !!r && !/الكتالوج[^.]*قديم/.test(r.all), r && r.all);
  atk(0, '1 the saving is NOT hidden by the warning: «' + (r && r.save) + '»', !!r && /وفّر 2\.00 ج\.م للعلبة \(16\.7% من الأغلى\) عن فارما أوفرسيز \(12\.00\)/.test(r.save) && /4\.00 ج\.م على 2 علبة/.test(r.save), JSON.stringify(r && r.save));
  atk(0, '1 the order total still uses the cheapest known price (the owner\'s decision): 2 boxes = 20.00 (' + (rc && rc.tiles[2]) + ')', !!rc && money(rc.tiles[2]) === 20, JSON.stringify(rc && rc.tiles));
  /* compare: the newest real purchase is marked, the old-cheapest warning shows, ONE percent basis everywhere */
  await openCmp('سيتامول 500'); const a = await readCmp(); await frShot('r108-compare');
  const lc = await inF(() => { const d = document.getElementById('offers'); return d ? { latest: [...d.querySelectorAll('[data-lc-latest]')].map(x => x.closest('tr').dataset.lcRow), warn: ((d.querySelector('[data-lc-oldwarn]') || {}).innerText || '').replace(/\s+/g, ' '), deltas: [...d.querySelectorAll('[data-lc-delta]')].map(x => x.innerText.replace(/\s+/g, ' ')), save: ((d.querySelector('[data-lc-save]') || {}).innerText || '').replace(/\s+/g, ' '), all: d.innerText.replace(/\s+/g, ' ') } : null; });
  atk(0, '1 the compare marks فارما أوفرسيز as the newest real purchase and warns the cheapest is older: «' + (lc && lc.warn.slice(0, 120)) + '»', !!lc && lc.latest.length === 1 && lc.latest[0] === 'فارما أوفرسيز' && /الأرخص \(أوميت 10\.00 · 2026-12-21\) أقدم من آخر شراء فعلي \(فارما أوفرسيز 12\.00 · 2026-12-22\)/.test(lc.warn), JSON.stringify(lc));
  atk(0, '1 ONE percent basis on the whole screen: the same 2.00 reads «16.7% من الأغلى» in the row, the compare rows and the saving line — and «20%» appears nowhere', !!lc && lc.deltas.length === 2 && lc.deltas.every(x => /16\.7% من الأغلى/.test(x)) && /16\.7% من الأغلى/.test(lc.save) && !/\b20(\.0)?%/.test(lc.all) && !/\b20(\.0)?%/.test(r.all), JSON.stringify([lc && lc.deltas, lc && lc.save]));
  await closeCmp();
  /* a typed approved price keeps its own label and the same percent basis */
  await ev(`const k='nova-rx-purchase-cost-v1', m=JSON.parse(localStorage.getItem(k)||'{}'); m[arg]={cost:12,prev:10,by:'منى علي',ap:'هاني',at:new Date().toISOString(),name:'x',src:'typed',invoice:''}; localStorage.setItem(k, JSON.stringify(m)); return 1`, r.key);
  await refresh('سيتامول 500'); const r3 = await rowInfo('سيتامول 500');
  atk(0, '1 a typed approved 12.00 stays «سعر معتمد مكتوب» (manual) and its gap reads on the same basis: «' + (r3 && r3.pnote) + '»', !!r3 && r3.psrc === 'approved' && /سعر معتمد مكتوب/.test(r3.price) && /\+2\.00 \(16\.7% من الأغلى\)/.test(r3.pnote) && !/\b20(\.0)?%/.test(r3.all), JSON.stringify(r3));
  await ev(`const k='nova-rx-purchase-cost-v1', m=JSON.parse(localStorage.getItem(k)||'{}'); delete m[arg]; localStorage.setItem(k, JSON.stringify(m)); return 1`, r.key);
  /* when the cheapest IS the newest purchase the label is «آخر شراء» again */
  await ev(`const rc=JSON.parse(localStorage.getItem('nova-rx-receipts-v1')||'[]'); const l=rc.find(x=>String(x.invoice)==='12181').lines[0]; rc.push({id:'R108-NEW',at:'2026-12-23T09:00:00.000Z',date:'2026-12-23',supplier:'أوميت',invoice:'12199',lines:[{name:l.name,key:l.key,code:l.code,qty:1,cost:10,invoiceCost:10}]}); localStorage.setItem('nova-rx-receipts-v1', JSON.stringify(rc)); return 1`);
  await refresh('سيتامول 500'); const r4 = await rowInfo('سيتامول 500');
  atk(0, '1 when the cheapest price is ALSO the newest purchase the label is «آخر شراء · 2026-12-23»: «' + (r4 && r4.price) + '»', !!r4 && r4.psrc === 'purchase' && /آخر شراء · 2026-12-23/.test(r4.price) && r4.pnoteKind === 'last', JSON.stringify(r4));
  await ev(`const rc=JSON.parse(localStorage.getItem('nova-rx-receipts-v1')||'[]').filter(x=>x.id!=='R108-NEW'); localStorage.setItem('nova-rx-receipts-v1', JSON.stringify(rc)); return 1`);
  await refresh('سيتامول 500'); const r5 = await rowInfo('سيتامول 500'); atk(0, '1 back to the seeded shape after the check (10.00 الأرخص المعروف)', !!r5 && r5.psrc === 'cheapest' && /^10\.00/.test(r5.price), JSON.stringify(r5));
});
await sec(1, 'S2-one-card-per-supplier', async () => {
  await rTab('needs'); await sleep(600);
  await fclick('#tileDraftsBtn'); await sleep(1200); await fclick('#openSupplierCarts'); await sleep(1500); await frShot('r108-carts');
  const c = await inF(() => { const d = document.getElementById('supplierCarts'); if (!d || !d.open) return null; const cards = [...d.querySelectorAll('.sc-card')].map(x => ({ name: x.querySelector('h3').innerText.trim(), bal: !!x.querySelector('[data-sm-bal]'), none: ((x.querySelector('[data-sm-none]') || {}).innerText || '').replace(/\s+/g, ' '), balTxt: ((x.querySelector('[data-sm-bal]') || {}).innerText || ''), stats: !!x.querySelector('.sc-stats'), empty: !!x.querySelector('[data-sc-empty]'), review: !!x.querySelector('[data-review-order]'), conn: (x.querySelector('[data-sc-conn]') || {}).hidden === false ? x.querySelector('[data-sc-conn]').innerText : '', tag: !!x.querySelector('[data-sc-tag]'), t: x.innerText.replace(/\s+/g, ' ') })); return { cards, all: d.innerText.replace(/\s+/g, ' '), old: !!d.querySelector('#scCards'), h: d.clientHeight, sh: d.scrollHeight, geo: (() => { const r = d.getBoundingClientRect(); return [r.top, r.bottom, innerHeight]; })() }; });
  M('carts', JSON.stringify(c));
  const names = c ? c.cards.map(x => x.name) : [];
  atk(1, '2 every supplier is ONE card — no duplicate أوميت, no empty second فارما card under it: ' + JSON.stringify(names), !!c && names.length === new Set(names).size && names.includes('أوميت') && names.includes('فارما أوفرسيز') && !c.old, JSON.stringify(names));
  atk(1, '2 no alarming «تعذر فحص الاتصال» / «مختار» tag / «مفيش أصناف» dead text anywhere in the window', !!c && !/تعذر فحص الاتصال/.test(c.all) && c.cards.every(x => !x.tag) && !/مختار/.test(c.all) && !/مفيش أصناف\./.test(c.all.replace(/مفيش أصناف متوزعة/g, '')), c && c.all.slice(0, 400));
  atk(1, '2 each card states its balance or says «مفيش رصيد» plainly, فارما the same way as أوميت: ' + JSON.stringify(c && c.cards.map(x => [x.name, x.bal ? x.balTxt : x.none.slice(0, 20)])), !!c && c.cards.every(x => x.bal || /^مفيش رصيد/.test(x.none)), JSON.stringify(c && c.cards));
  const acc = await ev(`const bal={}; JSON.parse(localStorage.getItem('nova-rx-receipts-v1')||'[]').filter(r=>!r.cancelled && /^(12181|12186)$/.test(String(r.invoice))).forEach(r=>{ bal[r.supplier]=(bal[r.supplier]||0)+r.lines.reduce((s,l)=>s+l.qty*l.cost,0); }); return bal`);
  M('ledger balances', JSON.stringify(acc));
  atk(1, '2 a supplier that HAS a ledger balance shows it (فارما أوفرسيز ' + (acc && acc['فارما أوفرسيز']) + ' / أوميت ' + (acc && acc['أوميت']) + ')', !!c && ['أوميت', 'فارما أوفرسيز'].every(n => { const x = c.cards.find(y => y.name === n); const b = acc && acc[n]; return b > 0.004 ? (x.bal && Math.abs(money(x.balTxt) - b) < 0.006) : !x.bal; }), JSON.stringify([acc, c && c.cards.map(x => [x.name, x.balTxt])]));
  atk(1, '2 the window fits the screen @' + W + ' (' + JSON.stringify(c && c.geo) + ')', !!c && c.geo[0] >= 0 && c.geo[1] <= c.geo[2] + 1, JSON.stringify(c && c.geo));
  await dlgClose('supplierCarts'); await fclick('#closeDraftsOk').catch(() => {}); await sleep(400); await dlgClose('draftsDialog');
});
await sec(2, 'S3-no-unknown-price-order', async () => {
  await rTab('needs'); await sleep(600); await stubOpen();
  await addFirst('كونجيستال 10'); await sleep(700); for (let k = 0; k < 2; k++) await rowBtn('كونجيستال 10', '[data-action=qty-inc]'); await sleep(600);
  const c0 = await rowInfo('كونجيستال 10');
  await openCmp('كونجيستال 10'); const a = await readCmp(); const picks = await inF(() => document.querySelectorAll('#offers .lc-np [data-lc-pick]').length); await frShot('r108-compare-congestal');
  atk(2, '3 the back door is gone: «اختاره من غير سعر» does not exist in the compare (' + picks + ' pick buttons on supplier rows with no price); only «اطلب سعر» + «سجّل سعر» remain', !!a && picks === 0 && a.np.length >= 1 && a.np.every(x => x.ask && x.rec) && !/اختاره من غير سعر/.test(a.all), JSON.stringify(a && a.np));
  await closeCmp();
  /* the same door through «عيّن مورد» / a stored pick: the supplier is named but the unknown price keeps the line OUT */
  await dclick('.needs-recap [data-nr-assign]'); await sleep(700);
  await inF(() => { const s = document.querySelector('#assignSupDlg [data-as-sel]'); s.value = 'أوميت'; s.dispatchEvent(new Event('change', { bubbles: true })); }); await fclick('#assignSupDlg [data-as-ok]'); await sleep(1200);
  const c1 = await rowInfo('كونجيستال 10'), rc = await recapRd(); M('congestal pending', JSON.stringify([c1, rc])); await frShot('r108-pending');
  atk(2, '3 after «عيّن مورد» أوميت the line shows the truth on its row: supplier named, price unknown, out of the order until a price is recorded: «' + (c1 && c1.pend) + '»', !!c1 && /المورد: أوميت/.test(c1.sup) && /سعر أوميت للصنف ده مجهول/.test(c1.pend) && c1.recPend, JSON.stringify(c1));
  atk(2, '3 nothing with an unknown price enters the total: tile ' + (rc && rc.tiles[2]) + ' (= 20 for the one priced line), the supplier split shows only the priced one', !!rc && money(rc.tiles[2]) === 20 && rc.sups.length === 1 && /1 صنف/.test(rc.sups[0].t) && /20(\.00)? ج\.م/.test(rc.sups[0].t), JSON.stringify(rc && [rc.tiles, rc.sups]));
  atk(2, '3 the warning names it and the way out: «' + (rc && rc.una.slice(0, 150)) + '»', !!rc && /كونجيستال 10\s?حبة/.test(rc.una) && /مورده أوميت بس وسعره مجهول/.test(rc.una) && rc.recprice && rc.assign, JSON.stringify(rc && rc.una));
  atk(2, '3 the checklist says it too: ' + JSON.stringify(rc && rc.chk), !!rc && rc.chk.some(l => /بدون مورد أو بسعر مجهول/.test(l) && /مورده معيّن بس سعره مجهول/.test(l)) && !rc.chk.some(l => /✓ كل الأصناف/.test(l)), JSON.stringify(rc && rc.chk));
  atk(2, '3 the box tile gives the unit in EVERY number: «' + (rc && rc.boxSplit) + '»', !!rc && /^2 علبة بمورد \+ 3 علبة بدون مورد$/.test(rc.boxSplit), rc && rc.boxSplit);
  /* WhatsApp from the summary warns EXACTLY like «جهّز» */
  await fclick('.needs-recap [data-nr-wa="أوميت"]'); await sleep(900); const p1 = await pvText(); await frShot('r108-wa-summary');
  atk(2, '3 the direct preview warns: «' + (p1 && p1.una.slice(0, 140)) + '»', !!p1 && /^⚠ 1 صنف بدون مورد مش داخلين في الرسالة ولا الإجمالي: كونجيستال 10\s?حبة/.test(p1.una) && /مورده أوميت بس وسعره مجهول/.test(p1.una) && !/كونجيستال/.test(p1.text) && /طلبية NOVA Rx \(1 صنف/.test(p1.text) && p1.opened === '', JSON.stringify(p1));
  await pvClose(); await sleep(300);
  /* the button and the prepared window count the same orderable number */
  const cta = await inF(() => { const l = document.getElementById('prepareOrderLabel'), b = document.getElementById('prepareOrderBtn'), e = document.querySelector('[data-cta-excl]'); if (!l || !b) return null; const br = b.getBoundingClientRect(), er = e ? e.getBoundingClientRect() : null, cs = e ? getComputedStyle(e) : null; let vis = false; if (e && er && er.width > 0 && er.height > 0) { const x = er.left + er.width / 2, y = er.top + Math.min(er.height - 1, 6); const hit = document.elementFromPoint(x, y); vis = !!hit && (hit === e || e.contains(hit)) && er.right <= innerWidth + 1 && er.bottom <= innerHeight + 1 && cs.visibility !== 'hidden' && cs.opacity !== '0'; } return { t: l.innerText.replace(/\s+/g, ' '), btn: b.innerText.replace(/\s+/g, ' '), ex: e ? e.innerText.replace(/\s+/g, ' ') : '', vis, below: er ? Math.round(er.top - br.bottom) : null, geo: er ? [Math.round(er.left), Math.round(er.top), Math.round(er.width), Math.round(er.height), Math.round(br.bottom)] : null, clipped: e ? e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2 : null, inBtn: e ? b.contains(e) : null }; });
  M('cta', JSON.stringify(cta)); await frShot('r109-cta');
  atk(3, '3 the button counts what can be ordered: «' + (cta && cta.btn) + '»', !!cta && /^جهّز طلبية 1 صنف/.test(cta.t), JSON.stringify(cta));
  atk(3, '3 the excluded-line sentence is VISIBLE right under the green button (not inside it, not clipped, hit-tested): «' + (cta && cta.ex.slice(0, 130)) + '» gap ' + (cta && cta.below) + 'px', !!cta && cta.vis && cta.inBtn === false && cta.below >= 0 && cta.below <= 24 && !cta.clipped && /^⚠ 1 صنف بدون مورد — خارج الإجمالي والرسالة: «كونجيستال 10\s?حبة»: مورده أوميت بس وسعره مجهول \(سجّل سعر\)/.test(cta.ex), JSON.stringify(cta));
  await fclick('#prepareOrderBtn'); await sleep(2500); await frShot('r108-prepared');
  const dd = await inF(() => { const d = [...document.querySelectorAll('dialog')].find(x => x.open && x.querySelector('#localDraftBody')); if (!d) return null; return { title: (d.querySelector('#localDraftTitle') || {}).innerText || '', kpi: [...d.querySelectorAll('[data-draft-kpis] > div')].map(x => x.innerText.replace(/\s+/g, ' ')), una: ((d.querySelector('[data-draft-una]') || {}).innerText || '').replace(/\s+/g, ' ') }; });
  atk(3, '4 the prepared window title and body say the SAME number: «' + (dd && dd.title) + '» / items ' + (dd && dd.kpi[0]), !!dd && /\(1 صنف قابل للطلب \+ 1 بدون مورد خارجها\)/.test(dd.title) && /^الأصناف 1$/.test(dd.kpi[0]) && /كونجيستال/.test(dd.una), JSON.stringify(dd));
  /* «جهّز» path and the direct path: the SAME warning sentence */
  atk(3, '4 the line under the button and the «جهّز» window use the SAME sentence: «' + (dd && dd.una.slice(0, 120)) + '»', !!dd && !!cta && dd.una.startsWith(cta.ex.replace(/ · [\d.,]+ ج\.م خارج الإجمالي$/, '')) && /خارج الإجمالي والرسالة/.test(dd.una), JSON.stringify([dd && dd.una, cta && cta.ex]));
  await inF(() => { const d = [...document.querySelectorAll('dialog')].find(x => x.open && x.querySelector('#localDraftBody')); if (d) d.close(); });
  /* record the price from the row → the line enters */
  await dclick('#rows tr[data-key] [data-action=rec-pend]'); await sleep(700);
  M('open dialogs after rec-pend', JSON.stringify(await inF(() => [...document.querySelectorAll('dialog')].filter(x => x.open).map(x => x.id))));
  const q0 = await inF(() => { const d = document.getElementById('quickPriceDlg'); const s = d && d.querySelector('[data-qp-sup]'); return d && d.open ? { v: s.value } : null; });
  atk(2, '3 «سجّل سعر أوميت» on the row opens the form with أوميت already chosen: ' + JSON.stringify(q0), !!q0 && q0.v === 'أوميت', JSON.stringify(q0));
  await fclick('#qpPrice'); await page.keyboard.type('5.00', { delay: 20 }); await fclick('#quickPriceDlg [data-qp-ok]'); await sleep(1500);
  const c2 = await rowInfo('كونجيستال 10'), rc2 = await recapRd(); M('congestal priced', JSON.stringify([c2, rc2])); await frShot('r108-priced');
  atk(2, '3 once the price is recorded the line enters: price ' + (c2 && c2.price) + ', total ' + (rc2 && rc2.tiles[2]) + ' (20 + 3×5 = 35), no warning', !!c2 && !c2.pend && /^5\.00 ج\.م/.test(c2.price) && !!rc2 && money(rc2.tiles[2]) === 35 && !rc2.una, JSON.stringify([c2, rc2 && rc2.tiles]));
  await ev(`localStorage.removeItem('novaManualPricesV1'); localStorage.removeItem('novaPurchaseSupplierPickV1'); return 1`); await cleanDrafts(); await refresh('كونجيستال 10');
});
await sec(4, 'S4-drafts', async () => {
  await rTab('needs'); await sleep(700); M('open dialogs at S4 start', JSON.stringify(await inF(() => [...document.querySelectorAll('dialog')].filter(x => x.open).map(x => x.id)))); await dlgClose('offers'); await clearSearch(); await keepOnly('سيتامول 500');
  const L = await seedLine(); const mkL = (sup, price, qty, nm) => ({ key: nm ? 'cong-key' : L.key, code: nm ? '30002322' : L.code, name: nm || L.name, qty, supplier: sup, price, discPct: 0, bonus: 0 });
  const dr = (id, by, state, lines, d) => ({ version: 2, id, savedAt: d, by, ap: by, state, itemCount: lines.length, totalQty: lines.reduce((s, l) => s + l.qty, 0), estimatedTotal: 0, grossTotal: 0, unknownCost: 0, suppliers: [...new Set(lines.map(l => l.supplier).filter(Boolean))], items: lines });
  const list = [dr('r8-0', 'منى علي', 'local-draft', [mkL('أوميت', 12, 2), mkL('فارما أوفرسيز', 12, 2)], '2026-12-22T10:00:00.000Z'), dr('r8-1', 'منى علي', 'local-draft', [mkL('أوميت', 10, 2)], '2026-12-21T10:00:00.000Z'), dr('r8-2', 'هاني', 'local-draft', [mkL('', 7.77, 3, 'كونجيستال 10 حبة'), mkL('', 12.69, 1)], '2026-12-19T10:00:00.000Z')];
  await ev(`localStorage.setItem('novaPurchaseDraftsV1', JSON.stringify(arg)); return 1`, list);
  await fclick('#tileDraftsBtn'); await sleep(1500);
  const q = i => inF(n => { const c = document.querySelector(`[data-draft-idx="${n}"]`); if (!c) return null; const st = s => { const b = c.querySelector(s); return b ? !!b.disabled : null; }; return { sub: ((c.querySelector('.needs-draft-sub') || {}).innerText || '').replace(/\s+/g, ' '), top: ((c.querySelector('.needs-draft-top b') || {}).innerText || '').replace(/\s+/g, ' '), lock: ((c.querySelector('[data-draft-superseded]') || {}).innerText || '').replace(/\s+/g, ' '), kind: ((c.querySelector('[data-draft-superseded]') || {}).dataset || {}).lockKind || '', lockline: ((c.querySelector('[data-draft-lockline]') || {}).innerText || '').replace(/\s+/g, ' '), edit: st('[data-draft-edit]'), reprice: st('.needs-draft-acts [data-draft-reprice]'), print: st('[data-draft-print]'), exp: st('[data-draft-export]'), wa: st('[data-draft-wa]'), copy: st('[data-draft-copy]'), assign: !!c.querySelector('[data-draft-assign]') && !c.querySelector('[data-draft-assign]').disabled, merge: !!c.querySelector('[data-draft-merge]'), del: st('[data-draft-del]'), view: !!c.querySelector('[data-draft-view]'), viewTxt: ((c.querySelector('[data-draft-view]') || {}).textContent || '').replace(/\s+/g, ' '), drift: !!c.querySelector('[data-draft-pricedrift]') }; }, i);
  M('drafts dlg', JSON.stringify(await inF(() => { const d = document.getElementById('draftsDialog'); return [d && d.open, document.querySelectorAll('[data-draft-idx]').length, (d ? d.innerText : '').slice(0, 200), [...document.querySelectorAll('dialog')].filter(x => x.open).map(x => x.id)]; })));
  const c = []; for (let i = 0; i < 3; i++) c.push(await q(i)); M('cards', JSON.stringify(c)); await frShot('r108-drafts');
  atk(4, '5 the old supplier-less draft #1 (congestal 7.77 × 3 + Cetamol 12.69 × 1) is LOCKED and says exactly what is allowed: «' + (c[2] && c[2].lockline) + '»', !!c[2] && c[2].kind === 'nosup' && /مسودة مقفولة — المتاح: عرض · دمج · حذف · تعيين مورد/.test(c[2].lockline), JSON.stringify(c[2]));
  atk(4, '5 its edit / re-price / print / export / WhatsApp / copy are OFF; only view · merge · delete · assign are live', !!c[2] && c[2].edit === true && c[2].reprice === true && c[2].print === true && c[2].exp === true && c[2].wa === true && c[2].copy === true && c[2].assign && c[2].merge && c[2].del === false && c[2].view, JSON.stringify(c[2]));
  atk(4, '5 no false 0.00 and no «تكلفة غير معروفة»: the card shows what the draft DECLARES (3 × 7.77 + 12.69 = 36.00), not final: «' + (c[2] && c[2].sub) + '»', !!c[2] && /إجمالي بالأسعار المعلنة 36\.00 ج\.م \(غير نهائي/.test(c[2].sub) && !/0\.00/.test(c[2].sub) && !/تكلفة غير معروفة/.test(c[2].sub), JSON.stringify(c[2] && c[2].sub));
  atk(4, '2 the boxes reconcile with the items and the total — no «0 علبة»: «' + (c[2] && c[2].top) + ' / ' + (c[2] && c[2].sub.slice(0, 40)) + '»', !!c[2] && /^مسودة #1 · 2 صنف$/.test(c[2].top) && /^4 علبة — كلها بدون مورد/.test(c[2].sub) && !/(^|[^\d])0 علبة/.test(c[2].sub) && /2 بدون مورد \(خارج الإجمالي\)/.test(c[2].sub), JSON.stringify([c[2] && c[2].top, c[2] && c[2].sub]));
  atk(4, '5 «عرض» lists the lines with their declared price: «' + (c[2] && c[2].viewTxt.slice(0, 110)) + '»', !!c[2] && /كونجيستال 10\s?حبة × 3/.test(c[2].viewTxt) && /7\.77 ج\.م للعلبة \(سعر معلن في المسودة\)/.test(c[2].viewTxt), JSON.stringify(c[2] && c[2].viewTxt));
  atk(4, '5 the older same-supplier draft #2 is locked the same way (view · merge · delete) and the newest one is fully live (edit + re-price)', !!c[1] && c[1].edit === true && c[1].reprice === true && c[1].wa === true && /مسودة مقفولة/.test(c[1].lockline) && !!c[0] && c[0].edit === false && c[0].reprice === false, JSON.stringify([c[1], c[0]]));
  /* assigning a supplier that has no price for the line does not let it out */
  await fclick('[data-draft-idx="2"] [data-draft-assign]'); await sleep(700);
  await inF(() => { const s = document.querySelector('#assignSupDlg [data-as-sel]'); s.value = 'أوميت'; s.dispatchEvent(new Event('change', { bubbles: true })); }); await fclick('#assignSupDlg [data-as-ok]'); await sleep(1500);
  const c2 = await q(2); const sv = await ev(`return JSON.parse(localStorage.getItem('novaPurchaseDraftsV1')||'[]').map(d=>d.items.map(l=>[l.name, l.supplier, l.pendSup||'']))`);
  atk(4, '5 assigning أوميت (no price for congestal there) leaves the draft line OUT, with the reason on the card: ' + JSON.stringify(sv[2]), !!c2 && sv[2] && sv[2].find(x => /كونجيستال/.test(x[0])) && sv[2].find(x => /كونجيستال/.test(x[0]))[1] === '' && sv[2].find(x => /كونجيستال/.test(x[0]))[2] === 'أوميت' && /مورده أوميت بس وسعره مجهول/.test(c2.viewTxt), JSON.stringify([c2, sv]));
  await fclick('#closeDraftsOk'); await sleep(500); await cleanDrafts();
});
await sec(5, 'S5-units-and-text', async () => {
  await rTab('needs'); await sleep(700);
  /* the suggestion line + the manual-edit note are two FULL lines (checked with the page's own builder) */
  const f = await inF(() => { const b = window.__purFormulaLine; if (!b) return null; const h = b({ suggested: true, manuallyAdded: false, qty: 2, stock: 2, target: 20, minLimit: 5, dailyRate: null }); const c = document.querySelector('#rows tr[data-key] .col-name'); const wrap = document.createElement('div'); wrap.innerHTML = h; wrap.dataset.tst = '1'; c.appendChild(wrap); const out = [...wrap.querySelectorAll('small')].map(x => { const r = x.getBoundingClientRect(), cs = getComputedStyle(x), cr = c.getBoundingClientRect(); return { t: x.innerText.replace(/\s+/g, ' '), clipped: x.scrollWidth > x.clientWidth + 1 || cs.textOverflow === 'ellipsis' && x.scrollWidth > x.clientWidth, inside: r.left >= cr.left - 1 && r.right <= cr.right + 1, wraps: r.height }; }); wrap.remove(); return out; });
  M('formula', JSON.stringify(f));
  atk(5, '6 the suggestion line is complete and the manual-edit note is its own full line: ' + JSON.stringify(f && f.map(x => x.t.slice(0, 60))), !!f && f.length === 2 && /^الاقتراح 18 = المستهدف 20 \(تغطية 21 يوم\) − الرصيد 2 · الحد الأدنى 5 · مبيعات الأسبوع غير معروفة/.test(f[0].t) && /^⚠ الكمية معدّلة يدويًا: 2 علبة بدل الاقتراح 18$/.test(f[1].t) && f.every(x => !x.clipped && x.inside), JSON.stringify(f));
  /* ONE approval pill */
  const ap = await page.evaluate(() => [...document.querySelectorAll('#nxAp, #nxScopeChip')].filter(e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; }).map(e => [e.id, Math.round(e.getBoundingClientRect().left), Math.round(e.getBoundingClientRect().top), e.innerText.replace(/\s+/g, ' ').slice(0, 60)]));
  atk(5, '6 ONE «اعتماد محلي» pill on the orders screen (the bottom-left chip), next to the build stamp: ' + JSON.stringify(ap), ap.length === 1 && ap[0][0] === 'nxScopeChip' && (await page.evaluate(() => (document.getElementById('nxBuild') || {}).innerText || '')).includes('fb109r1218'), JSON.stringify(ap));
  /* nothing clipped anywhere in the frame (text clipped by an overflow:hidden box, incl. the search suggestions) */
  await typeSearch('سيتامول 500'); await sleep(900);
  const scan = await inF(() => { const bad = []; document.querySelectorAll('body *').forEach(e => { if (!(e.offsetWidth || e.offsetHeight) || e.clientWidth <= 2) return; const cs = getComputedStyle(e), t = (e.innerText || '').trim(); if (!t) return; if (/hidden|clip/.test(cs.overflow + cs.overflowX) && !/auto|scroll/.test(cs.overflow) && e.scrollWidth > e.clientWidth + 1 && e.children.length === 0) bad.push('X:' + t.slice(0, 40)); if (cs.display === '-webkit-box' && cs.webkitLineClamp !== 'none' && e.scrollHeight > e.clientHeight + 1) bad.push('L:' + t.slice(0, 40)); if (cs.textOverflow === 'ellipsis' && e.scrollWidth > e.clientWidth + 1) bad.push('E:' + t.slice(0, 40)); }); return bad; });
  atk(5, '6 no text cut by a box, a line-clamp or an ellipsis anywhere on the orders screen at ' + W + ': ' + JSON.stringify(scan), scan.length === 0, JSON.stringify(scan));
  await clearSearch();
});
await sec(7, 'S7-stale-approval-pill', async () => {
  const st = () => page.evaluate(() => { const l = localStorage.getItem('nx-scope-ap'); if (l != null) return ['l', l]; const s = sessionStorage.getItem('nx-scope-ap'); return s != null ? ['s', s] : null; });
  const chip = () => page.evaluate(() => { const e = document.getElementById('nxScopeChip'); const all = document.body.innerText + ' ' + [...document.querySelectorAll('iframe')].map(f => { try { return f.contentDocument.body.innerText; } catch (x) { return ''; } }).join(' '); return { chip: e ? e.innerText.replace(/\s+/g, ' ') : null, anywhere: /R102/.test(all), ap: [...document.querySelectorAll('#nxAp,#nxScopeChip')].map(x => x.innerText.replace(/\s+/g, ' ')) }; });
  await rTab('needs'); await sleep(600);
  const b0 = await chip(); const raw0 = await st(); M('pill before', JSON.stringify([b0, raw0 && raw0[1].slice(0, 160)]));
  atk(7, '1 baseline: the pill shows the real approver (هاني): ' + JSON.stringify(b0), !!b0.chip && /اعتماد محلي: هاني/.test(b0.chip) && !b0.anywhere, JSON.stringify(b0));
  await page.evaluate(([kind, js]) => { const o = JSON.parse(js); Object.keys(o).forEach(k => { o[k].ap = 'حكم R102'; }); (kind === 'l' ? localStorage : sessionStorage).setItem('nx-scope-ap', JSON.stringify(o)); window.dispatchEvent(new StorageEvent('storage', { key: 'nx-scope-ap' })); }, raw0);
  await sleep(2500); await frShot('r109-pill');
  const b1 = await chip(), raw1 = await st();
  atk(7, '1 the old-verdict approval is gone from the screen and from the device: pill ' + JSON.stringify(b1.chip) + ', «R102» on screen: ' + b1.anywhere + ', stored: ' + JSON.stringify(raw1 && raw1[1].slice(0, 60)), (b1.chip === null || !/R102|حكم/.test(b1.chip)) && !b1.anywhere && (!raw1 || !/R102/.test(raw1[1])), JSON.stringify([b1, raw1]));
  atk(7, '1 no «اعتماد محلي» pill carries a test / verdict label (stock-rail pill + bottom pill): ' + JSON.stringify(b1.ap), b1.ap.every(x => !/R\d{2,3}|حكم/.test(x)), JSON.stringify(b1.ap));
  const askShown = await page.locator('#novaSaUser').isVisible().catch(() => false); atk(7, '1 with the old approval gone the screen asks for a fresh one (name box shown)', askShown, String(askShown)); await approve('هاني'); await sleep(2500);
  const b2 = await chip(); M('pill after re-approve', JSON.stringify(b2));
  atk(7, '1 a real name is shown as before after approving again: ' + JSON.stringify(b2.chip), !!b2.chip && /اعتماد محلي: هاني/.test(b2.chip), JSON.stringify(b2));
});
await sec(6, 'S6-size', async () => {
  const { execSync } = await import('node:child_process'); let out = ''; try { out = execSync('node tests/perf/size-ratchet.mjs', { encoding: 'utf8' }); } catch (e) { out = String(e.stdout || e.message); }
  const lines = out.split('\n').filter(l => /\[(PASS|FAIL)\]/.test(l)); M('size ratchet', lines.join(' | '));
  atk(6, 'size ratchet passes (budget ceiling untouched): ' + lines.map(l => l.slice(0, 150)).join(' | '), lines.length >= 2 && lines.every(l => /\[PASS\]/.test(l)), out.slice(0, 300));
});
const bad = A.flat().filter(x => !x).length; console.log(bad ? 'FAIL ' + bad : 'ALL PASS ' + A.flat().length); console.log('console errors', JSON.stringify(errors.slice(0, 5)));
await browser.close();
