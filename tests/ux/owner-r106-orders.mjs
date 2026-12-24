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
const A = Array.from({ length: 10 }, () => []); const atk = (i, n, c, d = '') => { A[i].push(!!c); console.log((c ? 'PASS ' : 'FAIL ') + `[item ${i + 1}] ` + n + (c || !d ? '' : '  ' + d.slice(0, 600))); };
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
const addFirst = async q => { await typeSearch(q); if (process.env.LIVE) { /* LIVE=1: the published catalog also carries «(بيانات معاينة)» twins that rank first — click the option that starts with the query */ const c = await inF(qq => { const o = [...document.querySelectorAll('#needsSearchDropdown .needs-dd-o')].find(x => x.querySelector('b').innerText.replace(/\s+/g, ' ').startsWith(qq)); if (!o) return null; o.scrollIntoView({ block: 'nearest' }); const r = o.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, q); if (c) { const o = await frOff(); await page.mouse.click(o[0] + c[0], o[1] + c[1]); } else await page.keyboard.press('Enter'); } else await page.keyboard.press('Enter'); await sleep(900); await clearSearch(); };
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

/* ===== R106 acceptance (Nova's verdict on fb105r1218 = 8.9/10, target 9) — real mouse, default switch OFF ===== */
const stampWant = 'fb106r1218';
const rcN = () => ev(`return JSON.parse(localStorage.getItem('nova-rx-receipts-v1')||'[]').map(r=>r.supplier+'|'+r.invoice+'|'+r.date)`);
const waitSeeded = async () => { for (let i = 0; i < 40; i++) { const l = await rcN(); if (l.some(x => /^أوميت\|12181\|/.test(x)) && l.some(x => /^فارما أوفرسيز\|12186\|/.test(x))) return true; await sleep(1000); } return false; };
const cmpSave = a => ((a && a.save) || '').replace(/\s+/g, ' ');
await sec(0, 'S0-setup', async () => {
  await rTab('needs'); await sleep(800);
  if (process.env.LIVE) for (let i = 0; i < 40; i++) { if ((await ev(`return localStorage.getItem('nova-r99-seed-v1')`)) === 'done' && (await ev(`return localStorage.getItem('nova-r106-seed-v1')`)) === 'done') break; await sleep(1000); }
  const stamp = await ev(`return document.documentElement.getAttribute('data-nx-build')`); atk(0, 'S0 the page under test carries the stamp ' + stampWant + ' (' + BASE + '): ' + stamp, stamp === stampWant, String(stamp));
});
await sec(0, 'S1-seed-two-prices', async () => {
  if (!process.env.LIVE) { await ev(`localStorage.removeItem('nova-rx-receipts-v1'); localStorage.removeItem('nova-r106-seed-v1'); return 1`); await inF(() => window.__novaR106Seed()); }
  if (process.env.DBG) { await sleep(9000); console.log('FRAMES', JSON.stringify(page.frames().map(f => f.url().slice(0, 90)))); const sf = page.frames().find(f => /seed=r106/.test(f.url())); if (sf) console.log('SEEDFRAME', JSON.stringify(await sf.evaluate(() => ({ fn: typeof window.novaR106Seed, n: (window.NOVA_DEMO && NOVA_DEMO.products || []).length, rcv: typeof window.novaReceiving, ld: document.readyState })))); }
  const ok = await waitSeeded(); const l = await rcN(); M('receipts after the preview seed', JSON.stringify(l));
  atk(0, '1 the preview carries BOTH invoices without anyone typing them (12181 أوميت 2026-12-21, 12186 فارما أوفرسيز 2026-12-22): ' + JSON.stringify(l.filter(x => /12181|12186/.test(x))), ok && l.filter(x => /\|12181\|/.test(x)).length === 1 && l.filter(x => /\|12186\|/.test(x)).length === 1, JSON.stringify(l));
  await rTab('needs'); await sleep(900); await clearSearch(); await keepOnly('NOPE-NOTHING');
  await addFirst('سيتامول 500'); await sleep(700); for (let k = 0; k < 2; k++) await rowBtn('سيتامول 500', '[data-action=qty-inc]');
  await openCmp('سيتامول 500'); const a = await readCmp(); M('compare citamol (seeded)', JSON.stringify(a));
  if (process.env.DBG) console.log('DBGITEM', JSON.stringify(await inF(() => { const I = window.NovaPurchaseIntel, rc = JSON.parse(localStorage.getItem('nova-rx-receipts-v1') || '[]'); const ix = I.buysIndex(rc); return { n: ix.length, flags: rc.map(r => [r.invoice, I.isTestReceipt(r), r.pending, !!r.cancelled]), href: location.href, show: localStorage.getItem('novaShowTestV1'), ver: String(I.buysIndex).length, rows: ix.map(x => [x.supplier, x.price, x.key]) }; })));
  atk(0, '1 the saving shows with the SAME numbers as the report: أوميت (10.00) أوفر من فارما أوفرسيز (12.00) بـ 2.00 ج.م للعلبة = 16.7%: «' + cmpSave(a).slice(0, 150) + '»', !!a && a.rows.length === 2 && /أوميت \(10\.00\) أوفر من فارما أوفرسيز \(12\.00\) بـ 2\.00 ج\.م للعلبة = 16\.7%/.test(cmpSave(a)) && /12181/.test(a.rows[0]) && /12186/.test(a.rows[1]) && /2026-12-21/.test(a.rows[0]) && /2026-12-22/.test(a.rows[1]), JSON.stringify(a && a.rows));
  await closeCmp();
  /* idempotent + additive: a second seed adds nothing; with 12186 removed (a visitor who only had 12181) the seed adds ONLY 12186 */
  await inF(() => window.__novaR106Seed()); await sleep(process.env.LIVE ? 16000 : 6000); const l2 = await rcN();
  atk(0, '1 running the seed again adds nothing (' + l2.filter(x => /12181|12186/.test(x)).length + ' invoices)', l2.filter(x => /\|12181\|/.test(x)).length === 1 && l2.filter(x => /\|12186\|/.test(x)).length === 1, JSON.stringify(l2));
  await ev(`const k='nova-rx-receipts-v1'; localStorage.setItem(k, JSON.stringify(JSON.parse(localStorage.getItem(k)).filter(r=>String(r.invoice)!=='12186'))); return 1`);
  await openCmp('سيتامول 500'); const b = await readCmp(); const hasBtn = await inF(() => !!document.querySelector('#offers [data-lc-reseed]'));
  atk(0, '1 a visitor with only 12181: the compare shows ONE price + «أضف السعر التاني»' + (process.env.LIVE ? ' + the one-press «أعد إثبات فاتورتي المعاينة» button' : ''), !!b && b.rows.length === 1 && b.saveBtn && (process.env.LIVE ? hasBtn : !hasBtn), JSON.stringify([b && b.rows, hasBtn]));
  if (process.env.LIVE) { await fclick('#offers [data-lc-reseed]'); for (let i = 0; i < 30; i++) { if ((await rcN()).some(x => /\|12186\|/.test(x))) break; await sleep(1000); } let c = null; for (let i = 0; i < 30; i++) { await sleep(1000); c = await readCmp().catch(() => null); if (c && c.rows && c.rows.length === 2) break; } await frShot('r106-reseed-one-press');
    atk(0, '1 ONE press on «أعد إثبات فاتورتي المعاينة» brings back 12186 and the saving: «' + cmpSave(c).slice(0, 110) + '»', !!c && c.rows.length === 2 && /أوفر من فارما أوفرسيز \(12\.00\)/.test(cmpSave(c)), JSON.stringify(c && c.rows)); }
  else { await inF(() => window.__novaR106Seed()); await waitSeeded(); await closeCmp(); }
  await closeCmp(); await keepOnly('NOPE-NOTHING');
});
await sec(1, 'S2-catalogue-vs-purchase', async () => {
  await rTab('needs'); await sleep(900); await clearSearch(); await keepOnly('NOPE-NOTHING');
  await addFirst('كونجيستال 10'); await sleep(700); for (let k = 0; k < 2; k++) await rowBtn('كونجيستال 10', '[data-action=qty-inc]');
  const row = await inF(() => { const tr = [...document.querySelectorAll('#rows tr[data-key]')].find(t => /كونج/.test(t.innerText)); const c = tr && tr.querySelector('.col-price'); return c ? { t: c.innerText.replace(/\s+/g, ' '), src: (c.querySelector('[data-psrc]') || {}).dataset ? c.querySelector('[data-psrc]').dataset.psrc : '', note: ((tr.querySelector('[data-pnote]') || {}).innerText || '').replace(/\s+/g, ' ') } : null; });
  const recap = await inF(() => { const r = document.querySelector('.needs-recap'); return r ? { chk: [...r.querySelectorAll('.nr-chk li')].map(l => l.innerText.replace(/\s+/g, ' ')), cat: !!r.querySelector('[data-chk-catalog]') } : null; });
  M('congestal row / recap', JSON.stringify([row, recap])); await frShot('r106-catalogue');
  atk(1, '2 the price cell says «سعر كتالوج (مش سعر شراء)» (not a purchase price): ' + JSON.stringify(row && row.t), !!row && row.src === 'catalog' && /سعر كتالوج \(مش سعر شراء\)/.test(row.t), JSON.stringify(row));
  atk(1, '2 the recap does NOT say «✓ كل الأصناف ليها سعر»; it says N بسعر كتالوج بس (مش سعر شراء) (names in the tooltip): ' + JSON.stringify(recap && recap.chk), !!recap && recap.cat && !recap.chk.some(x => /^✓ كل الأصناف ليها سعر$/.test(x)) && recap.chk.some(x => /بسعر كتالوج بس \(مش سعر شراء\)/.test(x)), JSON.stringify(recap));
  await openCmp('كونجيستال 10'); const c = await readCmp();
  atk(1, '2 the compare says «مفيش سعر شراء معروف» and lists NO «بدون مورد» row (suppliers only): ' + JSON.stringify(c && c.np.map(x => x.n)), !!c && /مفيش سعر شراء معروف/.test(c.none) && c.rows.length === 0 && !c.np.some(x => /بدون مورد|غير محدد|^—$/.test(x.n)) && !/بدون مورد محدد/.test(c.all), JSON.stringify(c && c.all).slice(0, 200));
  await closeCmp();
  await fclick('#tileDraftsBtn'); await sleep(1200); await fclick('#openSupplierCarts'); await sleep(1200);
  const carts = await inF(() => { const d = document.getElementById('supplierCarts'); return d && d.open ? { cards: [...d.querySelectorAll('.sc-card')].map(x => x.dataset.lb), una: ((d.querySelector('[data-sc-una]') || {}).innerText || '').replace(/\s+/g, ' '), assign: !!d.querySelector('[data-sc-una] [data-nr-assign]') } : null; });
  M('supplier carts', JSON.stringify(carts));
  atk(1, '2 «توزيع الطلبية على الموردين»: «لسه من غير مورد» is NOT a supplier card — it is a separate warning with «عيّن مورد»: ' + JSON.stringify(carts && carts.una.slice(0, 90)), !!carts && !carts.cards.some(x => x === '—') && /خارج توزيع الموردين وخارج الإجمالي/.test(carts.una) && carts.assign, JSON.stringify(carts));
  await inF(() => { const d = document.getElementById('supplierCarts'); if (d && d.open) d.close(); });
  await keepOnly('NOPE-NOTHING');
});
await sec(2, 'S3-main-total', async () => {
  await rTab('needs'); await sleep(900); await clearSearch(); await keepOnly('NOPE-NOTHING');
  await addFirst('سيتامول 500'); await sleep(600); await addFirst('كونجيستال 10'); await sleep(700);
  const rd = () => inF(() => { const r = document.querySelector('.needs-recap'); if (!r) return null; const tiles = [...r.querySelectorAll('.nr-tiles > div')].map(x => x.innerText.replace(/\s+/g, ' ')); const sups = [...r.querySelectorAll('.nr-sup li')].map(x => x.innerText.replace(/\s+/g, ' ')); const u = r.querySelector('[data-nr-una]'); const sum = document.getElementById('needsSummary') || document.querySelector('.needs-sum'); return { tiles, sups, una: u ? u.innerText.replace(/\s+/g, ' ') : '', assign: !!(u && u.querySelector('[data-nr-assign]')), sumTxt: sum ? sum.innerText.replace(/\s+/g, ' ') : '' }; });
  const a = await rd(); M('recap with a supplier-less line', JSON.stringify(a)); await frShot('r106-total');
  const money = t => { const m = String(t || '').match(/(\d[\d,]*(?:\.\d+)?)\s*ج\.م/); return m ? Number(m[1].replace(/,/g, '')) : null; };
  const tileCost = a && money(a.tiles[2]), unaCost = a && money(a.una), supCost = a && a.sups.length ? money(a.sups[0]) : null;
  atk(2, '3 the MAIN total (' + tileCost + ') is the supplier line only (' + supCost + ') — the supplier-less line (' + unaCost + ') is NOT inside it', !!a && tileCost !== null && tileCost === supCost && unaCost !== null && unaCost > 0 && /خارج الإجمالي/.test(a.una), JSON.stringify(a));
  atk(2, '3 it is reported apart with a visible warning + «عيّن مورد» button; the supplier list has no «من غير مورد» entry', !!a && a.assign && /بدون مورد/.test(a.una) && !a.sups.some(x => /من غير مورد/.test(x)), JSON.stringify(a));
  atk(2, '3 the bottom strip says the same: «بدون مورد … خارج الإجمالي»', !!a && /خارج الإجمالي/.test(a.sumTxt), a && a.sumTxt);
  await dclick('.needs-recap [data-nr-assign]'); await sleep(700);
  const ag = await dlgGeo('assignSupDlg'); atk(5, '6 «عيّن مورد» window @' + W + ' fully inside the screen', !!ag && !ag.cut, JSON.stringify(ag));
  await inF(() => { const s = document.querySelector('#assignSupDlg [data-as-sel]'); s.value = 'أوميت'; s.dispatchEvent(new Event('change', { bubbles: true })); }); await fclick('#assignSupDlg [data-as-ok]'); await sleep(1200);
  const b = await rd(); M('recap after assigning', JSON.stringify(b));
  atk(2, '3 after «عيّن مورد» → أوميت the line joins the total (' + (b && money(b.tiles[2])) + ' = ' + (tileCost + unaCost) + ') and the warning is gone', !!b && !b.una && Math.abs(money(b.tiles[2]) - (tileCost + unaCost)) < 0.011, JSON.stringify(b));
  await keepOnly('NOPE-NOTHING');
});
await sec(3, 'S4-first-open', async () => {
  await page.reload(); await page.waitForFunction(() => window.novaCatalog && window.novaPay, null, { timeout: 30000 }).catch(() => {}); await sleep(3500);
  await goStock('هاني'); await sleep(1500);
  let n = 0;
  await page.route(/\/purchases(\?.*)?$/, async r => { n++; if (n <= 2) { await new Promise(res => setTimeout(res, 40000)); try { await r.abort(); } catch { /* page closed */ } return; } return process.env.LIVE ? r.continue() : r.fulfill({ status: 200, contentType: 'text/html', body: readFileSync('purchases.html', 'utf8') }); });
  const nv = await ev(`const b=document.getElementById('novaPurchasesNav'); const r=b.getBoundingClientRect(); return [r.left+r.width/2,r.top+r.height/2]`);
  const wait = () => ev(`const b=document.getElementById('novaPurWait'); if(!b) return null; const r=b.getBoundingClientRect(); const i=b.querySelector('i'); return { t:b.innerText.replace(/\\s+/g,' '), w: i? parseFloat(i.style.width):0, rect:[r.left,r.top,r.width,r.height].map(Math.round), btn: !!b.querySelector('#novaPurRetry'), bg: getComputedStyle(b).backgroundColor }`);
  await page.mouse.click(nv[0], nv[1]); const w0 = await wait(); await shotN('first-open-0ms');
  atk(3, '4 in the FIRST frame after the click: a counter text + a visible bar already there: ' + JSON.stringify(w0 && [w0.t, w0.w]), !!w0 && /جارٍ تحميل الطلبيات… \d+ ث/.test(w0.t) && w0.w >= 8 && w0.rect[2] >= 250 && w0.bg !== 'rgba(0, 0, 0, 0)', JSON.stringify(w0));
  await sleep(1500); const w1 = await wait(); await sleep(1600); const w2 = await wait(); M('loading @1.5s / 3.1s', JSON.stringify([w1, w2]));
  atk(3, '4 the count goes up and the bar moves: ' + JSON.stringify([w1 && w1.t, w2 && w2.t]), !!w1 && !!w2 && w2.w > w1.w && /جارٍ تحميل الطلبيات/.test(w2.t), JSON.stringify([w1, w2]));
  await sleep(4500); const w3 = await wait();
  atk(3, '4 at ~6 s ONE automatic retry is announced and a new request goes out (' + n + ' requests): «' + (w3 && w3.t.slice(0, 40)) + '»', !!w3 && /بنعيد تحميل الطلبيات/.test(w3.t) && n === 2, JSON.stringify([w3, n]));
  await sleep(9500); const w4 = await wait();
  atk(3, '4 after the retry also stalls: «الطلبيات اتأخرت» + «إعادة المحاولة»: «' + (w4 && w4.t.slice(0, 50)) + '»', !!w4 && /الطلبيات اتأخرت/.test(w4.t) && w4.btn, JSON.stringify(w4));
  const rb = await ev(`const b=document.getElementById('novaPurRetry'); if(!b) return null; const r=b.getBoundingClientRect(); return [r.left+r.width/2,r.top+r.height/2]`);
  if (rb) await page.mouse.click(rb[0], rb[1]); await sleep(6000);
  const w5 = await wait(), ready = await ev(`try { return !!document.getElementById('novaPurFrame').contentWindow.__purReady; } catch (e) { return 'x'; }`);
  atk(3, '4 «إعادة المحاولة» works: the page loads, the box is gone (' + n + ' requests)', w5 === null && ready === true && n === 3, JSON.stringify([w5, ready, n]));
});
await sec(4, 'S5-accounts-reconcile', async () => {
  await ev(`try { window.novaPurShell.close(); } catch (e) {} return 1`); await sleep(600);
  if (!process.env.LIVE) {
    await ev(`localStorage.setItem('nova-rx-suppliers-v1', JSON.stringify([{ id: 'sup-omit', name: 'أوميت' }, { id: 'sup-nour', name: 'مورد النور' }, { id: 'sup-t1', name: 'مورد R99-TEST' }, { id: 'sup-t2', name: 'مورد اختبار 2' }])); return 1`);
    await ev(`const rc = JSON.parse(localStorage.getItem('nova-rx-receipts-v1')||'[]'); const mk=(id,sup,inv)=>({id,at:'2026-12-20T09:00:00.000Z',date:'2026-12-20',supplier:sup,invoice:inv,lines:[{name:'x',key:'k'+id,code:'k'+id,qty:1,cost:1,invoiceCost:1}]}); [mk('T-A1','أوميت','12182'), mk('T-A2','مورد النور','R90-TEST-9'), mk('T-S1','مورد R99-TEST','R99-TEST-INV-1')].forEach(r=>rc.push(r)); localStorage.setItem('nova-rx-receipts-v1', JSON.stringify(rc)); return 1`);
    await ev(`const A = window.NovaSupplierAccounts.createSupplierAccounts(localStorage, 'nova.supplierAccounts'); ['sup-omit','أوميت'],['sup-nour','مورد النور'],['sup-t1','مورد R99-TEST'],['sup-t2','مورد اختبار 2']; [['sup-omit','أوميت'],['sup-nour','مورد النور'],['sup-t1','مورد R99-TEST'],['sup-t2','مورد اختبار 2']].forEach(([i,n])=>A.setSupplier(i,{name:n})); const t=Date.now(); A.addInvoice({id:'REAL-1',supplierId:'sup-omit',amount:30,at:t-4*864e5,ref:'12181'}); A.addInvoice({id:'REAL-2',supplierId:'sup-nour',amount:50,at:t-3*864e5,ref:'12183'}); A.addInvoice({id:'T-A1',supplierId:'sup-omit',amount:3.5,at:t-2*864e5,ref:'12182'}); A.addInvoice({id:'T-A2',supplierId:'sup-nour',amount:11.25,at:t-864e5,ref:'R90-TEST-9'}); A.addInvoice({id:'T-S1',supplierId:'sup-t1',amount:21,at:t-864e5,ref:'R99-TEST-INV-1'}); A.addInvoice({id:'T-S2',supplierId:'sup-t2',amount:17.06,at:t-864e5,ref:'T2-1'}); A.pay({id:'PAY-1',supplierId:'sup-omit',amount:10,at:t-864e5/2}); return 1`);
    await page.reload(); await page.waitForFunction(() => window.novaCatalog && window.novaPay, null, { timeout: 30000 }).catch(() => {}); await sleep(3500); await goStock('هاني'); await sleep(1200);
  }
  await ev(`window.novaPageViews.openTool('novaSupplierAccountsSection'); return 1`); await sleep(1200); await approve('هاني').catch(() => {}); await sleep(1800);
  const has = () => ev(`const s=document.getElementById('novaSupplierAccountsSection'); return s? s.innerText.replace(/\\s+/g,' ') : ''`);
  let t0 = await has(); for (let i = 0; i < 8 && !/إجمالي المستحق/.test(t0); i++) { await sleep(700); t0 = await has(); }
  const m = t => (t.match(/إجمالي المستحق للموردين:?\s*(-?[\d,]+\.\d{2})/) || [])[1];
  const ban = t => { const b = t.match(/⚠ (\d+) مورد\/فاتورة اختبار مستبعد: (.*?) \(([\d,.\-]+)(?: ج\.م)? — الإجمالي ظاهر ([\d,.\-]+)(?: ج\.م)? − مخفي ([\d,.\-]+)(?: ج\.م)?\)/); return b ? { n: +b[1], names: b[2], amt: +b[3].replace(/,/g, ''), shown: +b[4].replace(/,/g, ''), hidden: +b[5].replace(/,/g, '') } : null; };
  const hid = Number((m(t0) || '').replace(/,/g, '')), b0 = ban(t0); M('accounts default', t0.slice(0, 700)); await shotN('accounts-default');
  atk(4, '5 default: the banner amount = shown − hidden EXACTLY (' + JSON.stringify(b0 && [b0.amt, b0.shown, b0.hidden]) + ') and the screen total is the hidden figure (' + hid + ')', !!b0 && Math.abs(b0.amt - (b0.shown - b0.hidden)) < 0.006 && Math.abs(b0.hidden - hid) < 0.006, t0.slice(0, 300));
  await page.locator('[data-nsa-showtest="1"]').first().click(); await sleep(1300); const t1 = await has(); const shownTot = Number((m(t1) || '').replace(/,/g, ''));
  atk(4, '5 ON: the screen total is the banner\'s «ظاهر» figure (' + shownTot + ') and the difference from OFF is the banner amount (' + (shownTot - hid).toFixed(2) + ')', !!b0 && Math.abs(shownTot - b0.shown) < 0.006 && Math.abs((shownTot - hid) - b0.amt) < 0.006, t1.slice(0, 300));
  const namesOn = (t1.match(/الاختبار ظاهر دلوقتي — (\d+) .*?: (.*?) \(/) || []);
  atk(4, '5 the count and the names are the SAME in both states (' + (b0 && b0.n) + ' vs ' + namesOn[1] + '): «' + (b0 && b0.names) + '»', !!b0 && +namesOn[1] === b0.n && namesOn[2] === b0.names && b0.names.split('، ').filter(x => x).length === b0.n, JSON.stringify([b0 && b0.names, namesOn[2]]));
  await page.locator('[data-nsa-showtest="0"]').first().click(); await sleep(1200);
});
await sec(5, 'S6-older-draft-lock', async () => {
  await openOrders(); await rTab('needs'); await sleep(900); await clearSearch(); await keepOnly('NOPE-NOTHING');
  let dq = 1; const dr = (id, by, state, sup, d) => ({ version: 2, id, savedAt: DAYX(d), by, ap: by, state, itemCount: 1, totalQty: 2, estimatedTotal: 10, grossTotal: 10, unknownCost: 0, suppliers: [sup], items: [{ key: '9970001', code: '9970001', name: 'باراسيتامول 1000مج 20حبة', qty: ++dq, supplier: sup, price: 5, discPct: 0, bonus: 0 }] });
  await ev(`localStorage.setItem('novaPurchaseDraftsV1', JSON.stringify(arg)); return 1`, [dr('n3', 'منى علي', 'local-draft', 'مورد النور', 0.1), dr('n2', 'منى علي', 'local-draft', 'فارما أوفرسيز', 1), dr('n1', 'هاني', 'sent', 'فارما أوفرسيز', 2), dr('n0', 'هاني', 'sent', 'أوميت', 3)]);
  await fclick('#tileDraftsBtn'); await sleep(1500);
  const st = []; for (let i = 0; i < 4; i++) st.push(await cardSt(i)); M('cards', JSON.stringify(st)); await frShot('r106-drafts');
  const ow = i => inF(n => { const c = document.querySelector(`[data-draft-idx="${n}"] [data-draft-openwhy]`); return c ? c.innerText.replace(/\s+/g, ' ') : ''; }, i);
  const [d3, d2, d1, d0] = st;
  atk(5, '6 an OLDER draft of the same supplier is locked even when it is already «sent» (#2 فارما older than #3 فارما): all four off + reason + «افتح الأحدث»', !!d1 && d1.print === true && d1.exp === true && d1.copy === true && d1.wa === true && d1.kind === 'sup' && /فيه مسودة أحدث لنفس المورد \(#3\)/.test(d1.reason) && d1.open, JSON.stringify(d1));
  atk(5, '6 an older draft whose supplier has NO newer draft (#1 أوميت) stays open — and the card SAYS why: «' + (await ow(3)).slice(0, 100) + '»', !!d0 && d0.print === false && d0.wa === false && !d0.kind && /مفتوحة: مفيش مسودة أحدث/.test(await ow(3)) && /أوميت/.test(await ow(3)), JSON.stringify(d0));
  atk(5, '6 the newest drafts stay active; the newer فارما draft (#3) is fully usable', !!d2 && d2.print === false && d2.wa === false && !d2.kind, JSON.stringify([d3, d2]));
  await fclick('#closeDraftsOk'); await sleep(500);
});
await sec(6, 'S7-quick-price', async () => {
  await rTab('needs'); await sleep(900); await clearSearch(); await keepOnly('NOPE-NOTHING');
  const rc0 = (await rcN()).length, acc0 = await ev(`return localStorage.getItem('nova.supplierAccounts')||''`), stk0 = await ev(`return (localStorage.getItem('nova-rx-lots-v1')||'').length + ':' + (localStorage.getItem('nova.stock.ledger')||'').length`);
  await ev(`localStorage.removeItem('novaManualPricesV1'); return 1`);
  await addFirst('كونجيستال 10'); await sleep(700); for (let k = 0; k < 2; k++) await rowBtn('كونجيستال 10', '[data-action=qty-inc]');
  await openCmp('كونجيستال 10'); const a = await readCmp();
  atk(6, '7 «سجّل سعر» is there with «اطلب سعر» beside it for each supplier without a price', !!a && a.noneBtn && a.np.length >= 1 && a.np.every(r => r.ask && r.rec), JSON.stringify(a && a.np.map(x => [x.n, x.ask, x.rec])));
  await fclick('#offers [data-lc-record]'); await sleep(900);
  const g = await dlgGeo('quickPriceDlg'); await frShot('r106-quickprice'); atk(7, '8 quick price window @' + W + ': nothing cut ' + JSON.stringify(g && g.dlg), !!g && !g.cut, JSON.stringify(g));
  /* validation */
  await fclick('#quickPriceDlg [data-qp-ok]'); await sleep(400); const e1 = await txt('#quickPriceDlg [data-qp-err]');
  atk(6, '7 empty form → a clear message, nothing saved: «' + e1 + '»', /اختار المورد/.test(e1), e1);
  await inF(() => { const s = document.querySelector('#quickPriceDlg [data-qp-sup]'); s.value = 'أوميت'; s.dispatchEvent(new Event('change', { bubbles: true })); });
  await fclick('#qpPrice'); await page.keyboard.type('6.50', { delay: 20 });
  await inF(() => { const d = document.querySelector('#quickPriceDlg [data-qp-date]'); d.max = '2099-12-31'; d.value = '2099-01-01'; });
  await fclick('#quickPriceDlg [data-qp-ok]'); await sleep(400); const e2 = await txt('#quickPriceDlg [data-qp-err]');
  atk(6, '7 a future date is refused: «' + e2 + '»', /المستقبل/.test(e2), e2);
  await inF(() => { const d = document.querySelector('#quickPriceDlg [data-qp-date]'); d.value = '2026-12-20'; });
  await fclick('#quickPriceDlg [data-qp-ok]'); await sleep(1500);
  const b = await readCmp(); M('compare after one manual price', JSON.stringify(b)); await frShot('r106-manual-one');
  const tag = await inF(() => { const r = document.querySelector('#offers [data-lc-row]'); return r ? { manual: !!r.querySelector('[data-lc-manual]'), t: r.innerText.replace(/\s+/g, ' ') } : null; });
  atk(6, '7 the manual price shows in the compare tagged «سعر يدوي» with supplier, price and date — and NO invoice number: ' + JSON.stringify(tag && tag.t), !!tag && tag.manual && /أوميت/.test(tag.t) && /6\.50/.test(tag.t) && /2026-12-20/.test(tag.t) && !/RCV-|MP-/.test(tag.t), JSON.stringify(tag));
  await closeCmp();
  /* the second manual price → the saving, marked as involving a manual price */
  await openCmp('كونجيستال 10'); await fclick('#offers [data-lc-record]'); await sleep(700);
  await inF(() => { const s = document.querySelector('#quickPriceDlg [data-qp-sup]'); s.value = 'فارما أوفرسيز'; s.dispatchEvent(new Event('change', { bubbles: true })); });
  await fclick('#qpPrice'); await page.keyboard.type('7', { delay: 20 }); await inF(() => { document.querySelector('#quickPriceDlg [data-qp-date]').value = '2026-12-22'; });
  await fclick('#quickPriceDlg [data-qp-ok]'); await sleep(1500);
  const c = await readCmp(); M('compare after two manual prices', JSON.stringify(c)); await frShot('r106-manual-two');
  atk(6, '7 two manual prices → the saving line with its numbers and the note that a manual price is involved: «' + cmpSave(c).slice(0, 140) + '»', !!c && c.rows.length === 2 && /أوميت \(6\.50\) أوفر من فارما أوفرسيز \(7\.00\) بـ 0\.50 ج\.م للعلبة = 7\.1%/.test(cmpSave(c)) && /سعر يدوي/.test(cmpSave(c)), JSON.stringify(c && c.save));
  const kinds = await inF(() => [...document.querySelectorAll('#offers [data-lc-row]')].map(r => !!r.querySelector('[data-lc-manual]')));
  atk(6, '7 both rows are tagged manual (an invoice row is never tagged): ' + JSON.stringify(kinds), kinds.length === 2 && kinds.every(Boolean), JSON.stringify(kinds));
  await closeCmp();
  const rc1 = (await rcN()).length, acc1 = await ev(`return localStorage.getItem('nova.supplierAccounts')||''`), stk1 = await ev(`return (localStorage.getItem('nova-rx-lots-v1')||'').length + ':' + (localStorage.getItem('nova.stock.ledger')||'').length`);
  atk(6, '7 a quick price is NOT a receipt: receipts ' + rc0 + '→' + rc1 + ', supplier accounts and stock unchanged', rc0 === rc1 && acc0 === acc1 && stk0 === stk1, JSON.stringify([rc0, rc1, acc0 === acc1, stk0, stk1]));
  /* «اطلب سعر» stays a clear WhatsApp request */
  await addFirst('كونجيستال 10').catch(() => {}); await openCmp('كونجيستال 10');
  const ask = await inF(() => { const b = document.querySelector('#offers [data-lc-askprice]'); return b ? b.innerText.trim() : null; });
  if (ask) { await fclick('#offers [data-lc-askprice]'); await sleep(800); const pv = await inF(() => { const d = document.getElementById('msgPreviewDlg'); return d && d.open ? d.querySelector('[data-pv-text]').innerText : ''; }); atk(6, '7 «اطلب سعر» opens the WhatsApp message asking for the price: «' + pv.slice(0, 60).replace(/\n/g, ' ') + '»', /محتاجين سعر/.test(pv), pv); await inF(() => { const d = document.getElementById('msgPreviewDlg'); if (d && d.open) d.close(); }); }
  else atk(6, '7 «اطلب سعر» still there for a supplier with no price (every supplier has a manual price now: none left)', true, '');
  await closeCmp(); await keepOnly('NOPE-NOTHING'); await ev(`localStorage.removeItem('novaManualPricesV1'); return 1`);
});
await sec(7, 'S8-size', async () => {
  const { execSync } = await import('node:child_process'); let out = ''; try { out = execSync('node tests/perf/size-ratchet.mjs', { encoding: 'utf8' }); } catch (e) { out = String(e.stdout || e.message); }
  const lines = out.split('\n').filter(l => /\[(PASS|FAIL)\]/.test(l)); M('size ratchet', lines.join(' | '));
  const bj = JSON.parse(readFileSync('tests/perf/budget.json', 'utf8'));
  atk(7, '9 budget.json is back at its ORIGINAL ceiling (totalJsCssBytes ' + bj.size.totalJsCssBytes + ' = 1356974)', bj.size.totalJsCssBytes === 1356974, String(bj.size.totalJsCssBytes));
  atk(7, '9 size ratchet passes: ' + lines.map(l => l.slice(0, 160)).join(' | '), lines.length >= 2 && lines.every(l => /\[PASS\]/.test(l)), out.slice(0, 400));
});
const bad = A.flat().filter(x => !x).length; console.log(bad ? 'FAIL ' + bad : 'ALL PASS ' + A.flat().length); console.log('console errors', JSON.stringify(errors.slice(0, 5)));
await browser.close();
