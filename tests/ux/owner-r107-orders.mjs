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

/* ===== R107 acceptance (Nova's verdict on fb106r1218 = 8.8/10, target 9) — real mouse, default switch OFF, screen-only ===== */
const stampWant = 'fb107r1218';
const rcN = () => ev(`return JSON.parse(localStorage.getItem('nova-rx-receipts-v1')||'[]').map(r=>r.supplier+'|'+r.invoice+'|'+r.date)`);
const waitSeeded = async () => { for (let i = 0; i < 40; i++) { const l = await rcN(); if (l.some(x => /^أوميت\|12181\|/.test(x)) && l.some(x => /^فارما أوفرسيز\|12186\|/.test(x))) return true; await sleep(1000); } return false; };
const money = t => { const m = String(t || '').match(/(\d[\d,]*(?:\.\d+)?)\s*ج\.م/); return m ? Number(m[1].replace(/,/g, '')) : null; };
const rowInfo = nm => inF(n => { const tr = [...document.querySelectorAll('#rows tr[data-key]')].find(t => t.innerText.includes(n)); if (!tr) return null; const g = s => { const e = tr.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }; return { key: tr.dataset.key, price: g('.col-price'), psrc: (tr.querySelector('[data-psrc]') || {}).dataset ? tr.querySelector('[data-psrc]').dataset.psrc : '', sup: g('.col-sup .needs-sup-btn'), save: g('[data-row-save]'), wa: !!tr.querySelector('[data-action=wa-row]'), pnote: g('[data-pnote]'), pnoteKind: (tr.querySelector('[data-pnote]') || {}).dataset ? tr.querySelector('[data-pnote]').dataset.pnote : '' }; }, nm);
const recapRd = () => inF(() => { const r = document.querySelector('.needs-recap'); if (!r) return null; const tiles = [...r.querySelectorAll('.nr-tiles > div')].map(x => x.innerText.replace(/\s+/g, ' ')); const sups = [...r.querySelectorAll('.nr-sup li')].map(x => ({ t: x.innerText.replace(/\s+/g, ' '), name: x.dataset.supLi || '', save: ((x.querySelector('[data-sup-save]') || {}).innerText || '').replace(/\s+/g, ' '), wa: !!x.querySelector('[data-nr-wa]') })); const u = r.querySelector('[data-nr-una]'); return { tiles, sups, chk: [...r.querySelectorAll('.nr-chk li')].map(l => l.innerText.replace(/\s+/g, ' ')), una: u ? u.innerText.replace(/\s+/g, ' ') : '', assign: !!(u && u.querySelector('[data-nr-assign]')), boxSplit: ((r.querySelector('[data-box-split]') || {}).innerText || '').replace(/\s+/g, ' '), h: r.clientHeight, sh: r.scrollHeight }; });
const CET = 'سيتامول 500';
const cleanDrafts = async () => { await ev(`localStorage.removeItem('novaPurchaseDraftsV1'); return 1`); };
const refresh = async nm => { await rowBtn(nm, '[data-action=qty-inc]'); await sleep(500); await rowBtn(nm, '[data-action=qty-dec]'); await sleep(700); };

const stubOpen = () => inF(() => { window.__opened = ''; window.open = u => { window.__opened = String(u); return null; }; });
const pvText = () => inF(() => { const d = document.getElementById('msgPreviewDlg'); return d && d.open ? { text: d.querySelector('[data-pv-text]').innerText, to: d.querySelector('[data-pv-to]').innerText, opened: window.__opened || '' } : null; });
const pvClose = () => inF(() => { const d = document.getElementById('msgPreviewDlg'); if (d && d.open) d.close(); });
const seedLine = () => ev(`const r=JSON.parse(localStorage.getItem('nova-rx-receipts-v1')||'[]').find(x=>String(x.invoice)==='12181'); return r? r.lines[0]: null`);
await sec(0, 'S0-setup', async () => {
  await rTab('needs'); await sleep(800);
  if (process.env.LIVE) for (let i = 0; i < 40; i++) { if ((await ev(`return localStorage.getItem('nova-r99-seed-v1')`)) === 'done' && (await ev(`return localStorage.getItem('nova-r106-seed-v1')`)) === 'done') break; await sleep(1000); }
  const stamp = await ev(`return document.documentElement.getAttribute('data-nx-build')`); atk(0, 'S0 the page under test carries the marker ' + stampWant + ' (' + BASE + '): ' + stamp, stamp === stampWant, String(stamp));
  if (!process.env.LIVE) { await ev(`localStorage.removeItem('nova-rx-receipts-v1'); localStorage.removeItem('nova-r106-seed-v1'); return 1`); await inF(() => window.__novaR106Seed()); }
  const ok = await waitSeeded(); atk(0, 'S0 the seeded invoices 12181 + 12186 are in the fresh browser', ok, JSON.stringify(await rcN()));
});
await sec(0, 'S1-best-price', async () => {
  await rTab('needs'); await sleep(900); await clearSearch(); await keepOnly('NOPE-NOTHING'); await ev(`localStorage.removeItem('nova-rx-purchase-cost-v1'); return 1`);
  const pc = await ev(`return JSON.stringify(Object.values(JSON.parse(localStorage.getItem('nova-rx-purchase-cost-v1')||'{}')).map(r=>[r.cost,r.src,r.invoice]))`); M('approved receive costs after the seed (fresh browser)', pc);
  await addFirst(CET); await sleep(700); await rowBtn('سيتامول 500', '[data-action=qty-inc]'); await sleep(700);
  const r = await rowInfo('سيتامول 500'), rc = await recapRd(); M('cetamol row', JSON.stringify(r)); M('recap', JSON.stringify(rc)); await frShot('r107-best-price');
  atk(1, '1 the row orders at the BEST known price 10.00 under أوميت, labelled «آخر شراء» (not 12.00): ' + JSON.stringify([r && r.price, r && r.sup]), !!r && /^10\.00 ج\.م/.test(r.price) && r.psrc === 'purchase' && /آخر شراء/.test(r.price) && r.sup === 'أوميت', JSON.stringify(r));
  atk(1, '1 the «أرخص مورد» column shows the supplier + the saving: «' + (r && r.save) + '»', !!r && /وفّر 2\.00 ج\.م للعلبة \(16\.7%\) عن فارما أوفرسيز/.test(r.save) && /4\.00 ج\.م على 2 علبة/.test(r.save), JSON.stringify(r && r.save));
  atk(1, '1 the total uses it: 2 boxes = 20.00 (tile ' + (rc && rc.tiles[2]) + ', split card ' + (rc && rc.sups[0] && rc.sups[0].t) + ')', !!rc && money(rc.tiles[2]) === 20 && rc.sups.length === 1 && /أوميت/.test(rc.sups[0].t) && /20(\.00)? ج\.م/.test(rc.sups[0].t), JSON.stringify(rc));
  atk(1, '1 the split card shows the saving too, without opening قارن: «' + (rc && rc.sups[0] && rc.sups[0].save) + '»', !!rc && /وفّر 4(\.00)? ج\.م/.test(rc.sups[0].save), JSON.stringify(rc && rc.sups));
  /* deterministic: same numbers after a reload of the whole app (fresh state of the seeded data) */
  await page.reload(); await page.waitForFunction(() => window.novaCatalog && window.novaPay, null, { timeout: 30000 }).catch(() => {}); await sleep(3500); await openOrders(); await rTab('needs'); await sleep(900); await clearSearch(); await sleep(1500);
  if (!(await rowInfo('سيتامول 500'))) { await addFirst(CET); await sleep(700); await rowBtn('سيتامول 500', '[data-action=qty-inc]'); await sleep(700); }
  const r2 = await rowInfo('سيتامول 500'), rc2 = await recapRd();
  atk(9, '9 after a full reload the SAME numbers: price ' + (r2 && r2.price) + ', total ' + (rc2 && rc2.tiles[2]), !!r2 && /^10\.00 ج\.م/.test(r2.price) && r2.sup === 'أوميت' && money(rc2.tiles[2]) === 10 * Number((rc2.tiles[1].match(/^(\d+)/) || [])[1]), JSON.stringify([r2, rc2 && rc2.tiles]));
  /* a higher APPROVED price kept on purpose: labelled, never «آخر شراء», saving still visible */
  await ev(`const k='nova-rx-purchase-cost-v1', m=JSON.parse(localStorage.getItem(k)||'{}'); const rec={cost:12,prev:10,by:'منى علي',ap:'هاني',at:new Date().toISOString(),name:'x',src:'typed',invoice:''}; m[arg]=rec; localStorage.setItem(k, JSON.stringify(m)); return 1`, r2.key);
  await refresh('سيتامول 500');
  const r3 = await rowInfo('سيتامول 500'), rc3 = await recapRd(); M('typed approved 12', JSON.stringify([r3, rc3 && rc3.tiles]));
  atk(1, '1 a typed approved 12.00 is labelled «سعر معتمد مكتوب» (never «آخر شراء») with the 2.00/box (16.7%) saving still visible', !!r3 && /^12\.00 ج\.م/.test(r3.price) && r3.psrc === 'approved' && /سعر معتمد مكتوب/.test(r3.price) && !/آخر شراء/.test(r3.price) && /2\.00 ج\.م للعلبة \(16\.7%\)/.test(r3.save) && r3.pnoteKind === 'approved' && /غير آخر شراء 10\.00/.test(r3.pnote), JSON.stringify(r3));
  await ev(`const k='nova-rx-purchase-cost-v1', m=JSON.parse(localStorage.getItem(k)||'{}'); delete m[arg]; localStorage.setItem(k, JSON.stringify(m)); return 1`, r2.key);
  await refresh('سيتامول 500'); await keepOnly('سيتامول 500');
});
await sec(1, 'S2-supplier-accounts', async () => {
  await ev(`try { window.novaPurShell.close(); } catch (e) {} return 1`); await sleep(600);
  if (!process.env.LIVE) {
    await ev(`localStorage.setItem('nova-rx-suppliers-v1', JSON.stringify([{ id: 'sup-omit', name: 'أوميت' }, { id: 'sup-nour', name: 'مورد النور' }, { id: 'sup-t1', name: 'مورد R99-TEST' }, { id: 'sup-t2', name: 'مورد اختبار 2' }])); return 1`);
    await ev(`const rc = JSON.parse(localStorage.getItem('nova-rx-receipts-v1')||'[]'); const mk=(id,sup,inv)=>({id,at:'2026-12-20T09:00:00.000Z',date:'2026-12-20',supplier:sup,invoice:inv,lines:[{name:'x',key:'k'+id,code:'k'+id,qty:1,cost:1,invoiceCost:1}]}); [mk('T-A1','أوميت','12182'), mk('T-A2','مورد النور','R90-TEST-9'), mk('T-S1','مورد R99-TEST','R99-TEST-INV-1')].forEach(r=>rc.push(r)); localStorage.setItem('nova-rx-receipts-v1', JSON.stringify(rc)); return 1`);
    await ev(`const A = window.NovaSupplierAccounts.createSupplierAccounts(localStorage, 'nova.supplierAccounts'); [['sup-omit','أوميت'],['sup-nour','مورد النور'],['sup-t1','مورد R99-TEST'],['sup-t2','مورد اختبار 2']].forEach(([i,n])=>A.setSupplier(i,{name:n})); const t=Date.now(); A.addInvoice({id:'REAL-1',supplierId:'sup-omit',amount:30,at:t-4*864e5,ref:'12181'}); A.addInvoice({id:'REAL-2',supplierId:'sup-nour',amount:24,at:t-3*864e5,ref:'12183'}); A.addInvoice({id:'T-A1',supplierId:'sup-omit',amount:3.5,at:t-2*864e5,ref:'12182'}); A.addInvoice({id:'T-A2',supplierId:'sup-nour',amount:11.25,at:t-864e5,ref:'R90-TEST-9'}); A.addInvoice({id:'T-S1',supplierId:'sup-t1',amount:21,at:t-864e5,ref:'R99-TEST-INV-1'}); A.addInvoice({id:'T-S2',supplierId:'sup-t2',amount:20.19,at:t-864e5,ref:'T2-1'}); return 1`);
  }
  /* the «no supplier» wording that was stored as a supplier record (Nova's browser) — it must never be a supplier anywhere */
  await ev(`const k='nova-rx-suppliers-v1', L=JSON.parse(localStorage.getItem(k)||'[]'); if(!L.some(x=>x.name==='بدون مورد محدد')) L.push({id:'sup-nosup',name:'بدون مورد محدد',phone:''}); localStorage.setItem(k, JSON.stringify(L)); return 1`);
  await goStock('هاني'); await sleep(1200);
  await ev(`window.novaPageViews.openTool('novaSupplierAccountsSection'); return 1`); await sleep(1200); await approve('هاني').catch(() => {}); await sleep(1800);
  const has = () => ev(`const s=document.getElementById('novaSupplierAccountsSection'); return s? s.innerText.replace(/\\s+/g,' ') : ''`);
  let t0 = await has(); for (let i = 0; i < 8 && !/إجمالي المستحق/.test(t0); i++) { await sleep(700); t0 = await has(); }
  const m = t => (t.match(/إجمالي المستحق للموردين:?\s*(-?[\d,]+\.\d{2})/) || [])[1];
  const ban = t => { const b = t.match(/⚠ (\d+) مورد\/فاتورة اختبار مستبعد: (.*?) \(الإجمالي كله ([\d,.\-]+)(?: ج\.م)? − الاختبار المستبعد ([\d,.\-]+)(?: ج\.م)? = الظاهر ([\d,.\-]+)(?: ج\.م)?\)/); return b ? { n: +b[1], names: b[2], all: +b[3].replace(/,/g, ''), ex: +b[4].replace(/,/g, ''), vis: +b[5].replace(/,/g, '') } : null; };
  const head0 = Number((m(t0) || '').replace(/,/g, '')), b0 = ban(t0); M('accounts default', t0.slice(0, 760)); await shotN('r107-accounts-default');
  atk(1, '2 default: the banner reads ALL − hidden-test = SHOWN (' + JSON.stringify(b0 && [b0.all, b0.ex, b0.vis]) + '), and the headline total (' + head0 + ') IS the shown figure', !!b0 && Math.abs(b0.all - b0.ex - b0.vis) < 0.006 && Math.abs(b0.vis - head0) < 0.006, t0.slice(0, 300));
  const real = await ev(`return JSON.parse(localStorage.getItem('nova-rx-suppliers-v1')||'[]').map(x=>x.name).filter(n=>n && !/test|تجريب|[اإأآ]ختبار/i.test(n) && n!=='بدون مورد محدد').length`);
  const cnt = (t0.match(/عدد الموردين:?\s*(\d+)/) || [])[1]; M('registry', await ev(`return localStorage.getItem('nova-rx-suppliers-v1')`)); M('accounts text', t0);
  atk(2, '3 «بدون مورد محدد» (a stored supplier record in this browser) is NOT a supplier: count ' + cnt + ' = ' + real + ' real suppliers, no card, no actions', +cnt === real && !/بدون مورد محدد/.test(t0), 'count=' + cnt + ' real=' + real + ' ' + t0.slice(0, 400));
  await page.locator('[data-nsa-showtest="1"]').first().click(); await sleep(1300); const t1 = await has(); const headOn = Number((m(t1) || '').replace(/,/g, ''));
  const on = t1.match(/الاختبار ظاهر دلوقتي — (\d+) .*?: (.*?) \(الإجمالي الظاهر ([\d,.\-]+)(?: ج\.م)? منه اختبار ([\d,.\-]+)(?: ج\.م)? — من غيره ([\d,.\-]+)/);
  atk(1, '2 ON: the headline (' + headOn + ') = the banner «الإجمالي الظاهر» (' + (on && on[3]) + '), «منه اختبار» ' + (on && on[4]) + ', «من غيره» ' + (on && on[5]) + ' = the OFF headline ' + head0, !!on && Math.abs(headOn - Number(on[3].replace(/,/g, ''))) < 0.006 && Math.abs(Number(on[3].replace(/,/g, '')) - Number(on[4].replace(/,/g, '')) - Number(on[5].replace(/,/g, ''))) < 0.006 && Math.abs(Number(on[5].replace(/,/g, '')) - head0) < 0.006, t1.slice(0, 300));
  atk(1, '2 the same count and names in both states (' + (b0 && b0.n) + ' vs ' + (on && on[1]) + '): «' + (b0 && b0.names) + '»', !!b0 && !!on && +on[1] === b0.n && on[2] === b0.names, JSON.stringify([b0 && b0.names, on && on[2]]));
  atk(2, '3 still no «بدون مورد محدد» row with the test records shown', !/بدون مورد محدد/.test(t1), t1.slice(0, 300));
  await page.locator('[data-nsa-showtest="0"]').first().click(); await sleep(1200);
});
await sec(3, 'S3-congestal-provenance-and-clipping', async () => {
  await openOrders(); await rTab('needs'); await sleep(900); await clearSearch(); await keepOnly('سيتامول 500'); await cleanDrafts(); await ev(`localStorage.removeItem('nova-rx-purchase-cost-v1'); return 1`);
  if (!(await rowInfo('سيتامول 500'))) { await addFirst(CET); await sleep(600); await rowBtn('سيتامول 500', '[data-action=qty-inc]'); await sleep(600); } await addFirst('كونجيستال 10'); await sleep(700); for (let k = 0; k < 2; k++) await rowBtn('كونجيستال 10', '[data-action=qty-inc]');
  const c0 = await rowInfo('كونجيستال 10'), rc0 = await recapRd(); M('congestal catalogue-only', JSON.stringify([c0, rc0])); await frShot('r107-congestal-catalog');
  const allOk = x => x.chk.some(l => /✓ كل الأصناف ليها سعر/.test(l));
  atk(3, '4 catalogue-only congestal: price cell «سعر كتالوج (مش سعر شراء)» and the note under the name says the same (' + JSON.stringify(c0 && [c0.psrc, c0.pnoteKind]) + ')', !!c0 && c0.psrc === 'catalog' && /سعر كتالوج \(مش سعر شراء\)/.test(c0.price) && c0.pnoteKind === 'catalog' && /سعر كتالوج \(مش سعر شراء\)/.test(c0.pnote), JSON.stringify(c0));
  atk(3, '4 the checklist never says «✓ كل الأصناف ليها سعر» while a catalogue-only / no-supplier line exists: ' + JSON.stringify(rc0 && rc0.chk), !!rc0 && !allOk(rc0) && rc0.chk.some(l => /بسعر كتالوج بس \(مش سعر شراء\)/.test(l)) && rc0.chk.some(l => /بدون مورد/.test(l)), JSON.stringify(rc0 && rc0.chk));
  const nb = n => String(n);
  atk(3, '4 header counts reconcile on screen: boxes ' + (rc0 && rc0.tiles[1]) + ' = split «' + (rc0 && rc0.boxSplit) + '», money only for the assigned part (' + (rc0 && rc0.tiles[2]) + ')', !!rc0 && /(\d+) بمورد \+ (\d+) بدون/.test(rc0.boxSplit) && (() => { const [, a, b] = rc0.boxSplit.match(/(\d+) بمورد \+ (\d+) بدون/); return Number(a) + Number(b) === Number((rc0.tiles[1].match(/^(\d+)/) || [])[1]) && /\(بمورد فقط\)/.test(rc0.tiles[2]) && new RegExp('\\(' + b + ' علبة\\)').test(rc0.una); })(), JSON.stringify([rc0 && rc0.tiles, rc0 && rc0.boxSplit, rc0 && rc0.una]));
  /* a typed approved price on congestal (Nova's 7.77 / 5.59 case): one label everywhere */
  await ev(`const k='nova-rx-purchase-cost-v1', m=JSON.parse(localStorage.getItem(k)||'{}'); m[arg]={cost:7.77,prev:6.5,by:'منى علي',ap:'هاني',at:new Date().toISOString(),name:'x',src:'typed',invoice:''}; localStorage.setItem(k, JSON.stringify(m)); return 1`, c0.key);
  await refresh('كونجيستال 10');
  const c1 = await rowInfo('كونجيستال 10'), rc1 = await recapRd(); M('congestal typed approved', JSON.stringify([c1, rc1 && rc1.chk])); await frShot('r107-congestal-approved');
  atk(3, '4 typed approved 7.77: price cell «سعر معتمد مكتوب», the note says «سعر معتمد مكتوب بإيدك … مفيش شراء محفوظ يأكده» — one provenance (' + JSON.stringify(c1 && [c1.psrc, c1.pnoteKind]) + ')', !!c1 && /^7\.77 ج\.م/.test(c1.price) && c1.psrc === 'approved' && /سعر معتمد مكتوب/.test(c1.price) && c1.pnoteKind === 'approved' && /سعر معتمد مكتوب بإيدك/.test(c1.pnote) && /مفيش شراء محفوظ يأكده/.test(c1.pnote) && !/سعر كتالوج/.test(c1.pnote + c1.price), JSON.stringify(c1));
  atk(3, '4 checklist: no «✓ كل الأصناف…» and a line for «سعر معتمد مكتوب من غير شراء محفوظ»: ' + JSON.stringify(rc1 && rc1.chk), !!rc1 && !allOk(rc1) && rc1.chk.some(l => /بسعر معتمد مكتوب من غير شراء محفوظ يأكده/.test(l)), JSON.stringify(rc1 && rc1.chk));
  /* clipping: full names, nothing cut, at this width */
  const scan = await inF(() => {
    const bad = [], seen = e => !!(e.offsetWidth || e.offsetHeight || e.getClientRects().length);
    const roots = [...document.querySelectorAll('.needs-recap, .needs-recap *, #rows .col-name *, #rows .col-sup *, #rows .col-price *, .needs-toast *')];
    roots.forEach(e => { if (!seen(e)) return; const cs = getComputedStyle(e), t = (e.innerText || '').trim(); if (!t) return; if (cs.textOverflow === 'ellipsis' && e.scrollWidth > e.clientWidth + 1) bad.push('ellipsis:' + t.slice(0, 40)); if ((cs.overflow === 'hidden' || cs.overflowX === 'hidden') && e.scrollWidth > e.clientWidth + 1 && e.children.length === 0) bad.push('clipX:' + t.slice(0, 40)); if (/…$|\.\.\.$/.test(t) && e.closest('.needs-recap')) bad.push('dots:' + t.slice(0, 40)); });
    const rc = document.querySelector('.needs-recap'); if (rc && rc.scrollHeight > rc.clientHeight + 1) bad.push('recap-scroll');
    return bad;
  });
  atk(4, '5 no truncated name / text in the recap, the warning, the rows and the toast at ' + W + ': ' + JSON.stringify(scan), scan.length === 0, JSON.stringify(scan));
  const w = await inF(() => { const r = document.querySelector('[data-nr-una]'); return r ? r.innerText.replace(/\s+/g, ' ') : ''; });
  atk(4, '5 the supplier-less warning names the FULL item: «' + w.slice(0, 120) + '»', /كونجيستال 10\s?حبة/.test(w) && !/…/.test(w), w);
  await typeSearch('سيتامول 500'); await sleep(900);
  const dd = await inF(() => [...document.querySelectorAll('#needsSearchDropdown .needs-dd-o b')].map(b => ({ t: b.innerText.replace(/\s+/g, ' '), cut: b.scrollWidth > b.clientWidth + 1 || getComputedStyle(b).textOverflow === 'ellipsis' && b.scrollWidth > b.clientWidth })));
  M('dropdown suggestions', JSON.stringify(dd)); await frShot('r107-dropdown');
  atk(4, '5 the search suggestions show the whole product name (' + dd.length + ' options, none cut)', dd.length > 0 && dd.every(x => !x.cut), JSON.stringify(dd));
  await clearSearch();
  await ev(`const k='nova-rx-purchase-cost-v1', m=JSON.parse(localStorage.getItem(k)||'{}'); delete m[arg]; localStorage.setItem(k, JSON.stringify(m)); return 1`, c0.key); await refresh('كونجيستال 10');
});
await sec(5, 'S4-compare-no-dead-ends', async () => {
  await rTab('needs'); await sleep(700); await openCmp('كونجيستال 10'); const a = await readCmp(); await frShot('r107-compare-congestal');
  const names = a ? a.np.map(x => x.n) : [];
  atk(5, '6 the compare of a no-supplier item lists only REAL suppliers (' + JSON.stringify(names) + ') — «بدون مورد محدد» is not there and has no request / record / choose actions', !!a && names.length >= 1 && !names.some(n => /بدون مورد|^—$/.test(n)) && !/بدون مورد محدد/.test(a.all) && a.np.every(x => x.ask && x.rec), JSON.stringify(a && a.np.map(x => [x.n, x.ask, x.rec])));
  await fclick('#offers [data-lc-record=""]'); await sleep(800);
  const q0 = await inF(() => { const d = document.getElementById('quickPriceDlg'); const s = d && d.querySelector('[data-qp-sup]'); return d && d.open ? { v: s.value, shown: s.options[s.selectedIndex].text, opts: [...s.options].map(o => o.text) } : null; });
  atk(5, '6 «سجّل سعر» from a no-supplier context pre-selects NO supplier (explicit choice): ' + JSON.stringify(q0 && q0.shown), !!q0 && q0.v === '' && /اختار المورد/.test(q0.shown) && !q0.opts.some(o => /بدون مورد/.test(o)), JSON.stringify(q0));
  await inF(() => { const d = document.getElementById('quickPriceDlg'); if (d && d.open) d.close(); }); await sleep(300);
  await fclick('#offers [data-lc-np-row] [data-lc-record]'); await sleep(800);
  const q1 = await inF(() => { const d = document.getElementById('quickPriceDlg'); const s = d && d.querySelector('[data-qp-sup]'); return d && d.open ? { v: s.value } : null; });
  atk(5, '6 «سجّل سعر» from a REAL supplier row pre-selects exactly that supplier: ' + JSON.stringify(q1), !!q1 && q1.v === names[0], JSON.stringify([q1, names]));
  await inF(() => { const d = document.getElementById('quickPriceDlg'); if (d && d.open) d.close(); }); await closeCmp();
  await dclick('.needs-recap [data-nr-assign]'); await sleep(700);
  const ao = await inF(() => { const s = document.querySelector('#assignSupDlg [data-as-sel]'); return s ? [...s.options].map(o => o.text) : null; });
  atk(5, '3 the assign window never offers «بدون مورد محدد»: ' + JSON.stringify(ao), !!ao && !ao.some(o => /بدون مورد/.test(o)), JSON.stringify(ao));
  await inF(() => { const d = document.getElementById('assignSupDlg'); if (d && d.open) d.close(); });
});
await sec(6, 'S5-whatsapp-one-click', async () => {
  await rTab('needs'); await sleep(700); await stubOpen();
  const before = await rowInfo('سيتامول 500');
  atk(6, '7 the row carries a WhatsApp action and the saving (no قارن needed): ' + JSON.stringify(before && [before.wa, before.save.slice(0, 50)]), !!before && before.wa && /وفّر/.test(before.save), JSON.stringify(before));
  await rowBtn('سيتامول 500', '[data-action=wa-row]'); await sleep(900); const p1 = await pvText(); await frShot('r107-wa-row');
  atk(6, '7 ONE click from the row opens the SAME preview window with the item and the supplier; nothing is sent: «' + (p1 && p1.text.slice(0, 70).replace(/\n/g, ' ')) + '»', !!p1 && /سيتامول 500/.test(p1.text) && /أوميت/.test(p1.to + p1.text) && p1.opened === '', JSON.stringify(p1));
  const g1 = await dlgGeo('msgPreviewDlg'); atk(6, '7 the preview window @' + W + ' is fully inside the screen', !!g1 && !g1.cut, JSON.stringify(g1)); await pvClose(); await sleep(300);
  await fclick('.needs-recap [data-nr-wa="أوميت"]'); await sleep(900); const p2 = await pvText(); await frShot('r107-wa-split');
  atk(6, '7 ONE click from the supplier split card opens the same preview with the supplier\'s lines; nothing is sent: «' + (p2 && p2.text.slice(0, 70).replace(/\n/g, ' ')) + '»', !!p2 && /سيتامول 500/.test(p2.text) && !/كونجيستال/.test(p2.text) && p2.opened === '', JSON.stringify(p2));
  await pvClose();
});
await sec(7, 'S6-drafts', async () => {
  await rTab('needs'); await sleep(700); await clearSearch(); await keepOnly('NOPE-NOTHING');
  const L = await seedLine(); const mkL = (sup, price, qty) => ({ key: L.key, code: L.code, name: L.name, qty, supplier: sup, price, discPct: 0, bonus: 0 });
  let dq = 1; const dr = (id, by, state, sups, price, d) => ({ version: 2, id, savedAt: d, by, ap: by, state, itemCount: 1, totalQty: 2, estimatedTotal: 24, grossTotal: 24, unknownCost: 0, suppliers: sups, items: sups.map(s => mkL(s, price, ++dq)) });
  const list = [dr('r7-0', 'منى علي', 'local-draft', ['أوميت', 'فارما أوفرسيز'], 12, '2026-12-22T10:00:00.000Z'), dr('r7-1', 'منى علي', 'local-draft', ['أوميت'], 10, '2026-12-21T10:00:00.000Z'), dr('r7-2', 'هاني', 'sent', ['أوميت', 'مورد النور'], 10, '2026-12-20T10:00:00.000Z'), dr('r7-3', 'هاني', 'local-draft', ['مورد الأمل'], 9, '2026-12-19T10:00:00.000Z')];
  await ev(`localStorage.setItem('novaPurchaseDraftsV1', JSON.stringify(arg)); return 1`, list);
  await fclick('#tileDraftsBtn'); await sleep(1500);
  const q = i => inF(n => { const c = document.querySelector(`[data-draft-idx="${n}"]`); if (!c) return null; const dis = s => { const b = c.querySelector(s); return b ? !!b.disabled : null; }; return { top: (c.querySelector('.needs-draft-top') || {}).innerText || '', locked: !!c.querySelector('[data-draft-superseded]'), lockTxt: ((c.querySelector('[data-draft-superseded]') || {}).innerText || '').replace(/\s+/g, ' '), openNew: !!c.querySelector('[data-draft-opennew]'), why: ((c.querySelector('[data-draft-openwhy]') || {}).innerText || '').replace(/\s+/g, ' '), drift: ((c.querySelector('[data-draft-pricedrift]') || {}).innerText || '').replace(/\s+/g, ' '), driftBtn: !!c.querySelector('[data-draft-pricedrift] [data-draft-reprice]'), reprice: !!c.querySelector('.needs-draft-acts [data-draft-reprice]'), checked: ((c.querySelector('[data-draft-pricechecked]') || {}).innerText || '').replace(/\s+/g, ' '), wa: dis('[data-draft-wa]'), sub: ((c.querySelector('.needs-draft-sub') || {}).innerText || '').replace(/\s+/g, ' ') }; }, i);
  const c = []; for (let i = 0; i < 4; i++) c.push(await q(i)); M('cards', JSON.stringify(c)); await frShot('r107-drafts');
  atk(7, '8 older draft #3 {أوميت} is COVERED by the newer #4 {أوميت + فارما}: closed with the reason + «افتح الأحدث (#4)»: «' + (c[1] && c[1].lockTxt.slice(0, 80)) + '»', !!c[1] && c[1].locked && c[1].openNew && c[1].wa === true && /فيه مسودة أحدث لنفس المورد \(#4\)/.test(c[1].lockTxt), JSON.stringify(c[1]));
  atk(7, '8 older SENT draft #2 {أوميت + النور} is only partly covered → open, and the card says exactly why: «' + (c[2] && c[2].why) + '»', !!c[2] && !c[2].locked && /مفتوحة: المسودة الأحدث #4/.test(c[2].why) && /مورد النور/.test(c[2].why) && /تدمجها في الأحدث/.test(c[2].why), JSON.stringify(c[2]));
  atk(7, '8 an older draft whose supplier nobody newer has stays open and says so: «' + (c[3] && c[3].why) + '»', !!c[3] && !c[3].locked && /مفيش مسودة أحدث \(غير ملغية\) فيها المورد «مورد الأمل»/.test(c[3].why), JSON.stringify(c[3]));
  atk(7, '8 the newest draft (saved 2026-12-22 at 12.00) warns its prices differ from the last purchase: «' + (c[0] && c[0].drift.slice(0, 110)) + '» with ONE button «حدّث الأسعار» + «راجع الأسعار» on the card', !!c[0] && /اتجهّزت 2026-12-22/.test(c[0].drift) && /12\.00 ← 10\.00/.test(c[0].drift) && c[0].driftBtn && c[0].reprice, JSON.stringify(c[0]));
  await fclick('[data-draft-idx="0"] [data-draft-pricedrift] [data-draft-reprice]'); await sleep(1200);
  const c0b = await q(0), saved = await ev(`return JSON.parse(localStorage.getItem('novaPurchaseDraftsV1')||'[]')[0].items.map(l=>[l.supplier,l.price])`);
  atk(7, '8 ONE press re-checks and updates: the warning is gone, the card says «✓ راجعت الأسعار … اتحدّثت: … 12.00 ← 10.00», saved line prices ' + JSON.stringify(saved), !!c0b && !c0b.drift && /✓ راجعت الأسعار/.test(c0b.checked) && /12\.00 ← 10\.00/.test(c0b.checked) && saved.some(x => x[0] === 'أوميت' && x[1] === 10), JSON.stringify([c0b, saved]));
  await fclick('[data-draft-idx="0"] .needs-draft-acts [data-draft-reprice]'); await sleep(900); const c0c = await q(0);
  atk(7, '8 «راجع الأسعار» again: all match → «كلها مطابقة لآخر شراء»', !!c0c && /كلها مطابقة لآخر شراء/.test(c0c.checked), JSON.stringify(c0c));
  const dg = await dlgGeo('draftsDialog'); atk(7, '8 the drafts window @' + W + ' fully inside the screen', !!dg && !dg.cut, JSON.stringify(dg));
  await fclick('#closeDraftsOk'); await sleep(500); await cleanDrafts();
});
await sec(8, 'S7-size', async () => {
  const { execSync } = await import('node:child_process'); let out = ''; try { out = execSync('node tests/perf/size-ratchet.mjs', { encoding: 'utf8' }); } catch (e) { out = String(e.stdout || e.message); }
  const lines = out.split('\n').filter(l => /\[(PASS|FAIL)\]/.test(l)); M('size ratchet', lines.join(' | '));
  atk(8, 'size ratchet passes (budget ceiling untouched): ' + lines.map(l => l.slice(0, 150)).join(' | '), lines.length >= 2 && lines.every(l => /\[PASS\]/.test(l)), out.slice(0, 300));
});
const bad = A.flat().filter(x => !x).length; console.log(bad ? 'FAIL ' + bad : 'ALL PASS ' + A.flat().length); console.log('console errors', JSON.stringify(errors.slice(0, 5)));
await browser.close();
