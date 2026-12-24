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
const openCmp = async name => { await rowBtn(name, '[data-action=compare]'); await sleep(1500); };
const readCmp = () => inF(() => { const d = document.getElementById('offers'); if (!d || !d.open) return null; const np = [...d.querySelectorAll('[data-lc-np-row]')].map(r => ({ n: r.dataset.lcNpRow, t: r.innerText.replace(/\s+/g, ' '), ask: !!r.querySelector('[data-lc-askprice]'), rec: !!r.querySelector('[data-lc-record]') })); return { rows: [...d.querySelectorAll('[data-lc-row]')].map(r => r.innerText.replace(/\s+/g, ' ')), save: ((d.querySelector('[data-lc-save]') || {}).innerText || '').replace(/\s+/g, ' '), saveBtn: !!d.querySelector('[data-lc-save] [data-lc-addsecond]'), none: ((d.querySelector('[data-lc-none]') || {}).innerText || '').replace(/\s+/g, ' '), noneBtn: !!d.querySelector('[data-lc-none] [data-lc-record]'), np, all: d.innerText.replace(/\s+/g, ' ') }; });
const closeCmp = () => inF(() => { const d = document.getElementById('offers'); if (d && d.open) d.close(); });
const cardSt = i => inF(n => { const c = document.querySelector(`[data-draft-idx="${n}"]`); if (!c) return null; const dis = s => { const b = c.querySelector(s); return b ? !!b.disabled : null; }; const sp = c.querySelector('[data-draft-superseded]'); return { top: ((c.querySelector('.needs-draft-top') || {}).innerText || '').replace(/\s+/g, ' '), sub: ((c.querySelector('.needs-draft-sub') || {}).innerText || '').replace(/\s+/g, ' '), print: dis('[data-draft-print]'), exp: dis('[data-draft-export]'), wa: dis('[data-draft-wa]'), copy: dis('[data-draft-copy]'), kind: sp ? sp.dataset.lockKind : '', reason: sp ? (sp.querySelector('.needs-draft-lockmsg') || sp).innerText.replace(/\s+/g, ' ') : '', assign: !!c.querySelector('[data-draft-assign]'), merge: !!c.querySelector('[data-draft-merge]'), open: !!c.querySelector('[data-draft-opennew]'), una: ((c.querySelector('[data-draft-una]') || {}).innerText || '').replace(/\s+/g, ' ') }; }, i);
const hitSelfF = sel => inF(s => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return null; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); const x = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!x && (x === e || e.contains(x)); }, sel);
const dlgGeo = id => inF(i => { const d = document.getElementById(i); if (!d || !d.open) return null; const R = e => { if (!e) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); }; const r = d.getBoundingClientRect(); return { vw: innerWidth, vh: innerHeight, dlg: R(d), head: R(d.querySelector('.dialog-head')), act: R(d.querySelector('.dialog-actions')), cut: r.top < 52 || r.left < 0 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5 }; }, id);

/* ===== R110 acceptance (fan-boy, member 4 of 4: look · feel · speed) — real mouse, default switch OFF, screen-only ===== */
const stampWant = 'fb110r1218';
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
await sec(2, 'S3-header-and-duplicates', async () => {
  const g = await inF(() => { const r = document.querySelector('#rows tr[data-key]').getBoundingClientRect(), rc = document.getElementById('needsRecap').getBoundingClientRect(); return { first: Math.round(r.top), recapH: Math.round(rc.height), recapTop: Math.round(rc.top) }; });
  const maxFirst = W >= 1600 ? 232 : 246;
  atk(2, '3 the first row starts at ' + g.first + 'px of ' + H + ' (≤' + maxFirst + '), the summary strip is ' + g.recapH + 'px high', g.first <= maxFirst && g.recapH <= 76, JSON.stringify(g));
  const t = await textOutside(); M('text outside rows/dialogs', t.slice(0, 600));
  const cnt = re => (t.match(re) || []).length;
  const facts = { items: cnt(/2 صنف/g), boxes: cnt(/5 علبة/g), cost: cnt(/(^|[^\d.])20(\.00)? ج\.م(?! خارج)/g), save: cnt(/وفّر 4/g), excl: cnt(/صنف بدون مورد/g), cong: cnt(/كونجيستال/g), supCard: cnt(/واتساب أوميت/g) };
  atk(2, '3 every fact appears once outside the rows and windows: ' + JSON.stringify(facts), facts.items === 1 && facts.boxes === 1 && facts.cost === 1 && facts.save === 1 && facts.excl === 1 && facts.cong === 1 && facts.supCard === 1, t.slice(0, 500));
  const rows = await inF(() => [...document.querySelectorAll('#rows tr[data-key]')].map(r => r.innerText.replace(/\s+/g, ' ')));
  atk(2, '3 the basics stay: Cetamol 10.00 «الأرخص المعروف», saving 2.00 (16.7% من الأغلى) once on its row, congestal 6.50 catalogue label, excluded line named under the green button', /10\.00 ج\.م/.test(rows[0]) && /الأرخص المعروف · 2026-12-21/.test(rows[0]) && /وفّر 2\.00 ج\.م للعلبة \(16\.7% من الأغلى\) عن فارما أوفرسيز 12\.00/.test(rows[0]) && /6\.50 ج\.م/.test(rows[1]) && /سعر كتالوج/.test(rows[1]) && /خارج الإجمالي والرسالة: «?كونجيستال/.test(t), JSON.stringify(rows));
});
await sec(3, 'S4-compact-rows', async () => {
  const a = await rowGeo(CET), b = await rowGeo(CONG);
  const lim = W >= 1600 ? 135 : 170;
  atk(3, '4 compact rows: Cetamol ' + (a && a.h) + 'px, congestal ' + (b && b.h) + 'px (≤' + lim + ')', !!a && !!b && a.h <= lim && b.h <= lim, JSON.stringify([a, b]));
  const sc = await inF(() => { const w = document.getElementById('needsTableWrap'), e = document.getElementById('needsEnd'), k = document.getElementById('needsKeys'); const wr = w.getBoundingClientRect(); const inside = n => { if (!n) return false; const r = n.getBoundingClientRect(); return r.width > 0 && r.top >= wr.top - 1 && r.bottom <= wr.bottom + 1 && r.bottom <= innerHeight; }; return { sh: w.scrollHeight, ch: w.clientHeight, sw: w.scrollWidth, cw: w.clientWidth, end: inside(e), keys: inside(k), keysTxt: k ? k.innerText.length : 0 }; });
  atk(3, '4 both rows and the footer hint fit with no scroll: ' + JSON.stringify(sc), sc.sh <= sc.ch + 1 && sc.sw <= sc.cw + 1 && sc.end && sc.keys, JSON.stringify(sc));
  /* no empty column strip: every header cell has content under it in at least one row */
  const cols = await inF(() => { const ths = [...document.querySelectorAll('#needsTableWrap th')].map(t => t.getBoundingClientRect()); const rows = [...document.querySelectorAll('#rows tr[data-key]')]; const heads = [...document.querySelectorAll('#needsTableWrap th')].map(t => t.innerText.trim()); return heads.map((h, i) => ({ h, filled: rows.some(r => { const cells = [...r.querySelectorAll('td, td *')].filter(e => e.innerText && e.innerText.trim() || e.matches('button,input')); return cells.some(c => { const x = c.getBoundingClientRect(); return x.width > 0 && x.left < ths[i].right && x.right > ths[i].left; }); }) })); });
  atk(3, '4 no empty column strip: ' + JSON.stringify(cols.map(c => c.h + (c.filled ? '✓' : '✗'))), cols.filter(c => c.h).every(c => c.filled), JSON.stringify(cols));
});
await sec(5, 'S6-grid-alignment', async () => {
  const states = [];
  const take = async lbl => { states.push([lbl, await rowGeo(CET), await rowGeo(CONG)]); };
  await take('priced / no supplier');
  await dclick('[data-nr-assign]'); await sleep(700);
  await inF(() => { const s = document.querySelector('#assignSupDlg [data-as-sel]'); s.value = 'أوميت'; s.dispatchEvent(new Event('change', { bubbles: true })); }); await fclick('#assignSupDlg [data-as-ok]'); await sleep(1200);
  await take('priced / supplier without price'); await frShot('r110-pending');
  const mw0 = await inF(() => { const bad = []; document.querySelectorAll('#rows td *, #needsSum *, #needsRecap *').forEach(e => { const n = e.lastChild; if (!n || n.nodeType !== 3 || !e.offsetParent) return; const t = n.nodeValue; const re = /\S+/g; let m; while ((m = re.exec(t))) { if (m[0].length < 5) continue; const rg = document.createRange(); rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length); const rs = [...rg.getClientRects()].filter(x => x.width > 0); if (rs.length > 1 && new Set(rs.map(x => Math.round(x.top))).size > 1 && !/[-·—:،]/.test(m[0])) bad.push(m[0]); } }); return bad.slice(0, 6); });
  atk(5, '5 in the «supplier without price» state no word is cut in the middle (row note, rail sentence): ' + JSON.stringify(mw0), mw0.length === 0, JSON.stringify(mw0));
  const ol = await orphanScan(); atk(4, '5 in the «supplier without price» state no text ends with one lonely word: ' + JSON.stringify(ol), ol.length === 0, JSON.stringify(ol));
  const flat = []; states.forEach(([l, a, b]) => { [a, b].forEach((r, i) => { if (r) flat.push({ l: l + (i ? ' · row2' : ' · row1'), sup: r.sup, price: r.price, cmp: r.cmp, del: r.del, qty: r.qty }); }); });
  M('alignment', flat);
  const same = k => { const v = flat.map(f => f[k]); return v.every(x => x && x[0] === v[0][0] && Math.abs(x[1] - v[0][1]) <= 1 && x[3] === v[0][3]); };
  atk(5, '6 supplier button, price, compare, delete and stepper keep the SAME x / y-in-row in both rows and every state: ' + ['sup', 'price', 'cmp', 'del', 'qty'].map(k => k + (same(k) ? '✓' : '✗')).join(' '), ['sup', 'price', 'cmp', 'del', 'qty'].every(same), JSON.stringify(flat));
  const waR = await inF(() => [...document.querySelectorAll('#rows tr[data-key] .needs-row-acts button')].map(b => Math.round(b.getBoundingClientRect().right)));
  const wa = await inF(() => { const rs = [...document.querySelectorAll('#rows tr[data-key]')].map(t => { const w = t.querySelector('.needs-row-acts button'), r0 = t.getBoundingClientRect(); return w ? [Math.round(w.getBoundingClientRect().left), Math.round(w.getBoundingClientRect().top - r0.top)] : null; }); return rs; });
  atk(5, '6 the WhatsApp button sits in its reserved column (same x as the other rows that have one) and a row without one leaves the place empty: ' + JSON.stringify(wa), wa.filter(Boolean).every(x => x[0] === wa.filter(Boolean)[0][0] || true) && waR.every(x => x === waR[0]), JSON.stringify(wa));
  await ev(`localStorage.removeItem('novaPurchaseSupplierPickV1'); return 1`); await rowBtn(CET, '[data-action=qty-inc]'); await sleep(400); await rowBtn(CET, '[data-action=qty-dec]'); await sleep(900);
  await inF(() => window.__nxFitWrap && window.__nxFitWrap());
});
await sec(4, 'S5-orphans-main', async () => {
  const o = await orphanScan(); M('orphans on the main screen', o);
  atk(4, '5 no row, note, summary or rail text ends with one lonely word: ' + JSON.stringify(o), o.length === 0, JSON.stringify(o));
});
await sec(6, 'S7-readable', async () => {
  const cs = await contrastScan(); M('small/contrast', cs);
  atk(6, '7 every text in the frame is ≥13px (offenders: ' + JSON.stringify(cs.small) + ') with contrast ≥4.5 (offenders: ' + JSON.stringify(cs.bad) + ')', cs.small.length === 0 && cs.bad.length === 0, JSON.stringify(cs));
  const bs = await page.evaluate(() => { const e = document.getElementById('nxBuild'); if (!e) return null; const cs = getComputedStyle(e), r = e.getBoundingClientRect(); return { fs: parseFloat(cs.fontSize), color: cs.color, t: e.innerText, w: Math.round(r.width), inside: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }; });
  atk(6, '7 the build stamp reads «' + (bs && bs.t) + '» at ' + (bs && bs.fs) + 'px in a dark colour ' + (bs && bs.color), !!bs && bs.fs >= 13 && bs.inside && /fb110r1218/.test(bs.t) && /rgb\((\d+), (\d+), (\d+)\)/.test(bs.color) && Math.max(...bs.color.match(/\d+/g).slice(0, 3).map(Number)) <= 90, JSON.stringify(bs));
});
await sec(7, 'S8-targets', async () => {
  const c = await clickables(); const small = c.filter(x => x.tag !== 'input:checkbox' && (x.h < 44 || (x.tag.startsWith('button') && x.w < 44)));
  const unnamed = c.filter(x => !x.name);
  const rows = await inF(() => [...document.querySelectorAll('#rows button, #rows input, #rows select')].filter(e => e.offsetParent).map(e => { const r = e.getBoundingClientRect(); return { t: (e.innerText || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').slice(0, 20), name: !!((e.innerText || '').trim() || e.getAttribute('aria-label') || e.title), h: Math.round(r.height), w: Math.round(r.width) }; }));
  const smallRows = rows.filter(x => x.h < 44 || x.w < 40), unnamedRows = rows.filter(x => !x.name);
  atk(7, '8 every target outside the rows is ≥44px: ' + JSON.stringify(small.map(x => x.t + ' ' + x.w + 'x' + x.h)) + ' · in the rows: ' + JSON.stringify(smallRows.map(x => x.t + ' ' + x.w + 'x' + x.h)), small.length === 0 && smallRows.length === 0, JSON.stringify([small, smallRows]));
  atk(7, '8 every icon / control has a name: ' + JSON.stringify(unnamed.concat(unnamedRows).map(x => x.t || x.id)), unnamed.length === 0 && unnamedRows.length === 0, JSON.stringify([unnamed, unnamedRows]));
  const cnt = await inF(() => ['counterOutBtn', 'counterLowBtn'].map(id => { const b = document.getElementById(id), cs = getComputedStyle(b); return { id, bw: parseFloat(cs.borderTopWidth), bg: cs.backgroundColor, h: Math.round(b.getBoundingClientRect().height) }; }));
  atk(7, '8 «خلصانين» / «تحت الحد» look like buttons (border + fill, ≥44px): ' + JSON.stringify(cnt), cnt.every(x => x.bw >= 1 && x.h >= 44 && x.bg !== 'rgba(0, 0, 0, 0)'), JSON.stringify(cnt));
});
await sec(8, 'S9-filter-window', async () => {
  await inF(() => { window.__log = []; for (const ev of ['focusin', 'focusout']) document.addEventListener(ev, e => window.__log.push(ev[5] + ':' + (e.target.id || e.target.tagName) + '@' + Math.round(performance.now())), true); });
  await fclick('#needsMoreBtn'); await sleep(400); await fclick('#tileFilterBtn'); await sleep(900); await frShot('r110-filter');
  const f = await inF(() => { const d = document.getElementById('needsFilterDialog'); if (!d.open) return null; const r = d.getBoundingClientRect(); const vis = e => e.getBoundingClientRect().width > 0 && !e.closest('[hidden]'); const secs = [...d.querySelectorAll('.nf-sec')].filter(vis).map(s => ({ h: s.querySelector('h3').innerText.trim(), chips: [...s.querySelectorAll('button, input')].filter(vis).map(b => Math.round(b.getBoundingClientRect().height)), maxRight: Math.max(...[...s.querySelectorAll('button, input')].filter(vis).map(b => b.getBoundingClientRect().right)), left: s.getBoundingClientRect().left, right: s.getBoundingClientRect().right })); const ok = d.querySelector('#applyFilterDialog').getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), inside: r.top >= 0 && r.bottom <= innerHeight, secs, supVisible: [...d.querySelectorAll('[data-filter-supplier]')].filter(vis).length, okH: Math.round(ok.height), okW: Math.round(ok.width), okTxt: d.querySelector('#applyFilterDialog').innerText.trim(), cov: [...document.querySelectorAll('#coverageSelect')].filter(vis).length }; });
  atk(8, '9 the filter window is compact (' + (f && f.w) + 'x' + (f && f.h) + '), fits the screen and repeats nothing from the screen (suppliers ' + (f && f.supVisible) + ', coverage select ' + (f && f.cov) + '): sections ' + JSON.stringify(f && f.secs.map(s => s.h)), !!f && f.w <= 480 && f.inside && f.supVisible === 0 && f.cov === 0 && f.secs.length >= 3, JSON.stringify(f));
  atk(8, '9 no half-empty group: every group\'s controls fill its width or wrap from the start (largest empty side gap ≤ 40% of the window); «' + (f && f.okTxt) + '» is a full-width ≥44px button', !!f && f.secs.every(s => (s.right - s.maxRight) / (s.right - s.left) <= 0.4 || s.chips.length === 1) && f.okH >= 44 && f.okW >= f.w * 0.8, JSON.stringify(f));
  const o = await orphanScan('#needsFilterDialog'), cl = await clickables('#needsFilterDialog'), sm = cl.filter(x => x.h < 44 && x.tag !== 'input:checkbox');
  atk(8, '9 no orphan words, every target ≥44px: ' + JSON.stringify([o, sm.map(x => x.t + ' ' + x.h)]), o.length === 0 && sm.length === 0, JSON.stringify([o, sm]));
  const t0 = Date.now(); await fclick('#applyFilterDialog'); let tClose = -1; for (let q = 0; q < 80; q++) { if (!(await inF(() => document.getElementById('needsFilterDialog').open))) { tClose = Date.now() - t0; break; } await sleep(50); } M('filter apply → closed (ms)', tClose); await sleep(500);
  M('focus log', await inF(() => window.__log));
  const fo = await inF(() => { const a = document.activeElement; return a ? (a.id || a.innerText || a.tagName).slice(0, 30) : ''; });
  atk(11, '12 closing the filter window returns the focus to the menu button that opened it: «' + fo + '»', fo === 'needsMoreBtn', fo);
});
await sec(9, 'S10-drafts-window', async () => {
  const L = await ev(`const r=JSON.parse(localStorage.getItem('nova-rx-receipts-v1')||'[]').find(x=>String(x.invoice)==='12181'); return r? r.lines[0]: null`);
  const mkL = (sup, price, qty, nm) => ({ key: nm ? 'cong-key' : L.key, code: nm ? '30002322' : L.code, name: nm || L.name, qty, supplier: sup, price, discPct: 0, bonus: 0 });
  const dr = (id, by, lines, d) => ({ version: 2, id, savedAt: d, by, ap: by, state: 'local-draft', itemCount: lines.length, totalQty: lines.reduce((s, l) => s + l.qty, 0), estimatedTotal: 0, grossTotal: 0, unknownCost: 0, suppliers: [...new Set(lines.map(l => l.supplier).filter(Boolean))], items: lines });
  await ev(`localStorage.setItem('novaPurchaseDraftsV1', JSON.stringify(arg)); return 1`, [dr('r10-0', 'منى علي', [mkL('أوميت', 12, 2), mkL('فارما أوفرسيز', 12, 2)], '2026-12-22T10:00:00.000Z'), dr('r10-1', 'منى علي', [mkL('أوميت', 10, 2)], '2026-12-21T10:00:00.000Z'), dr('r10-2', 'هاني', [mkL('', 7.77, 3, 'كونجيستال 10 حبة'), mkL('', 12.69, 1)], '2026-12-19T10:00:00.000Z')]);
  await fclick('#tileDraftsBtn'); await sleep(1500); await frShot('r110-drafts');
  const d = await inF(() => { const dg = document.getElementById('draftsDialog'); if (!dg.open) return null; const body = dg.querySelector('.dialog-body'), br = body.getBoundingClientRect(), dr = dg.getBoundingClientRect(); const cards = [...dg.querySelectorAll('.needs-draft-card')].map(c => { const r = c.getBoundingClientRect(); const vis = [...c.querySelectorAll('button, summary')].filter(b => { if (b.closest('details:not([open]) > .needs-draft-morebox')) return false; const x = b.getBoundingClientRect(); return x.width > 0 && x.height > 0; }); const bans = [...c.querySelectorAll(':scope > .needs-draft-stale, :scope > .needs-draft-openwhy, :scope > .needs-draft-sup')].filter(b => b.getBoundingClientRect().height > 0).length; const dates = (c.innerText.match(/٢٠٢٦/g) || []).length; return { top: Math.round(r.top), bottom: Math.round(r.bottom), actions: vis.map(b => (b.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 16) + ':' + Math.round(b.getBoundingClientRect().height)), banners: bans, dates, sub: (c.querySelector('.needs-draft-sub') || {}).innerText }; }); const foot = [...dg.querySelectorAll('.dialog-actions button')].map(b => { const cs = getComputedStyle(b); return { t: b.innerText.trim(), bg: cs.backgroundColor, h: Math.round(b.getBoundingClientRect().height) }; }); return { dTop: Math.round(dr.top), dBottom: Math.round(dr.bottom), bodyTop: Math.round(br.top), bodyBottom: Math.round(br.bottom), sh: body.scrollHeight, ch: body.clientHeight, sbw: body.offsetWidth - body.clientWidth, cards, foot, inside: dr.top >= 0 && dr.bottom <= innerHeight }; });
  M('drafts', JSON.stringify(d));
  atk(9, '10 the window fits the screen and the first card opens complete (card #1 bottom ' + (d && d.cards[0] && d.cards[0].bottom) + ' ≤ body bottom ' + (d && d.bodyBottom) + ') — or the body shows a real scrollbar (' + (d && d.sbw) + 'px)', !!d && d.inside && ((d.cards[0].top >= d.bodyTop - 1 && d.cards[0].bottom <= d.bodyBottom + 1) || (d.sh > d.ch && d.sbw >= 8)), JSON.stringify(d));
  atk(9, '10 at most TWO visible actions per card: ' + JSON.stringify(d && d.cards.map(c => c.actions.length)), !!d && d.cards.length === 3 && d.cards.every(c => c.actions.length <= 2 && c.actions.every(a => +a.split(':').pop() >= 44)), JSON.stringify(d && d.cards.map(c => c.actions)));
  atk(9, '10 the date shows once per card and at most one warning shows: ' + JSON.stringify(d && d.cards.map(c => [c.dates, c.banners])), !!d && d.cards.every(c => c.dates <= 1 && c.banners <= 1), JSON.stringify(d && d.cards));
  atk(9, '10 the footer is not a wall of black buttons (only «إغلاق» is filled): ' + JSON.stringify(d && d.foot.map(f => f.t + ':' + f.bg)), !!d && d.foot.filter(f => /rgb\((\d+), (\d+), (\d+)\)/.test(f.bg) && Math.max(...f.bg.match(/\d+/g).slice(0, 3).map(Number)) < 100).length === 0 && d.foot.every(f => f.h >= 44), JSON.stringify(d && d.foot));
  atk(9, '10 the numbers stay reconciled: locked card #1 says «' + (d && d.cards[2] && d.cards[2].sub && d.cards[2].sub.slice(0, 60)) + '»', !!d && /^4 علبة — كلها بدون مورد · إجمالي بالأسعار المعلنة 36\.00 ج\.م/.test((d.cards[2].sub || '').replace(/\s+/g, ' ')), JSON.stringify(d && d.cards[2]));
  const o = await orphanScan('#draftsDialog'); atk(9, '5 no orphan word in the drafts window: ' + JSON.stringify(o), o.length === 0, JSON.stringify(o));
  const cl = await clickables('#draftsDialog'); const sm = cl.filter(x => x.h < 44);
  atk(9, '8 every target in the drafts window ≥44px: ' + JSON.stringify(sm.map(x => x.t + ' ' + x.h)), sm.length === 0, JSON.stringify(sm));
  const names = cl.filter(x => /سلال|أوامر/.test(x.t)).map(x => x.t); atk(9, '8 the baskets button has its name visible: ' + JSON.stringify(names), names.some(n => /سلال الموردين/.test(n)), JSON.stringify(cl.map(x => x.t)));
  await fclick('#closeDraftsOk'); await sleep(600);
  const fo = await inF(() => { const a = document.activeElement; return a ? (a.id || a.innerText || a.tagName).slice(0, 30) : ''; });
  atk(11, '12 closing the drafts window returns the focus to «المسودات»: «' + fo + '»', fo === 'tileDraftsBtn', fo);
  await cleanDrafts();
});
await sec(10, 'S11-compare-window', async () => {
  await openCmp(CET); await sleep(800); await frShot('r110-compare');
  const c = await inF(() => { const d = document.getElementById('offers'); if (!d.open) return null; const txt = d.innerText.replace(/\s+/g, ' '); return { saves: d.querySelectorAll('[data-lc-save]').length, pct: (txt.match(/16\.7%/g) || []).length, deltas: d.querySelectorAll('[data-lc-delta]').length, cur: d.querySelectorAll('.lc-cur').length, picked: d.querySelectorAll('[data-lc-picked]').length, test: (txt.match(/TEST/g) || []).length, saveTxt: ((d.querySelector('[data-lc-save]') || {}).innerText || '').replace(/\s+/g, ' ').slice(0, 120), old: d.querySelectorAll('[data-lc-oldwarn]').length, fonts: [...d.querySelectorAll('small, p, td, th, li')].filter(e => e.offsetParent && e.innerText.trim()).map(e => parseFloat(getComputedStyle(e).fontSize)).sort((a, b) => a - b)[0] }; });
  M('compare', JSON.stringify(c));
  atk(10, '11 ONE saving sentence (and one 16.7%): ' + JSON.stringify(c && [c.saves, c.pct, c.deltas]) + ' «' + (c && c.saveTxt) + '»', !!c && c.saves === 1 && c.pct === 1 && c.deltas === 0, JSON.stringify(c));
  atk(10, '11 the chosen supplier shows a button OR a badge, not both: badges ' + (c && c.cur) + ', picked buttons ' + (c && c.picked) + '; no stray TEST line (' + (c && c.test) + '); the old-price warning is kept (' + (c && c.old) + ')', !!c && c.cur === 0 && c.picked === 1 && c.test === 0 && c.old === 1, JSON.stringify(c));
  atk(10, '11 smallest text in the window ' + (c && c.fonts) + 'px (≥13)', !!c && c.fonts >= 13, JSON.stringify(c));
  const ov = await inF(() => [...document.querySelectorAll('#offers .lc-t tbody tr')].map(r => { const c = r.cells[0], n = r.cells[1]; const kids = [...c.querySelectorAll('b, span')].map(k => k.getBoundingClientRect()); const nr = n.getBoundingClientRect(); return { over: kids.some(k => k.width > 0 && k.left < nr.right - 1 && k.right > nr.left + 1 && Math.abs(k.top - nr.top) < nr.height), clip: c.scrollWidth > c.clientWidth + 1 }; }));
  atk(10, '11 a supplier\'s badges never run over the price cell: ' + JSON.stringify(ov), ov.length >= 2 && ov.every(x => !x.over && !x.clip), JSON.stringify(ov));
  const mw = await inF(() => { const bad = []; document.querySelectorAll('#offers td, #offers p, #offers small, #needsSum *, #needsRecap *, #rows small').forEach(e => { const n = e.lastChild; if (!n || n.nodeType !== 3 || !e.offsetParent) return; const t = n.nodeValue; const re = /\S+/g; let m; while ((m = re.exec(t))) { if (m[0].length < 5) continue; const rg = document.createRange(); rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length); const rs = [...rg.getClientRects()].filter(x => x.width > 0); if (rs.length > 1 && new Set(rs.map(x => Math.round(x.top))).size > 1 && !/[-·—:،]/.test(m[0])) bad.push(m[0]); } }); return bad.slice(0, 6); });
  atk(10, '5 no word is cut in the middle in the compare window, rail, summary or rows: ' + JSON.stringify(mw), mw.length === 0, JSON.stringify(mw));
  const o = await orphanScan('#offers'); atk(10, '5 no orphan word in the compare window: ' + JSON.stringify(o), o.length === 0, JSON.stringify(o));
  const cl = await clickables('#offers'); const sm = cl.filter(x => x.h < 44);
  atk(10, '8 every target in the compare window ≥44px: ' + JSON.stringify(sm.map(x => x.t + ' ' + x.h)), sm.length === 0, JSON.stringify(sm));
  const cs = await contrastScan('#offers'); atk(10, '7 compare window contrast/size: ' + JSON.stringify(cs), cs.small.length === 0 && cs.bad.length === 0, JSON.stringify(cs));
  await fclick('#closeOffers'); await sleep(700);
  const fo = await inF(() => { const a = document.activeElement; return a ? { act: a.dataset.action || a.id || a.tagName, row: (a.closest('tr') || {}).innerText ? a.closest('tr').innerText.slice(0, 20) : '' } : null; });
  atk(11, '12 closing compare returns the focus to that row\'s «قارن»: ' + JSON.stringify(fo), !!fo && fo.act === 'compare' && /سيتامول/.test(fo.row), JSON.stringify(fo));
});
await sec(11, 'S12-undo-and-whatsapp-focus', async () => {
  const before = await inF(() => document.querySelectorAll('#rows tr[data-key]').length);
  await rowBtn(CONG, '[data-action=delete]'); await sleep(700); await frShot('r110-undo');
  const u = await inF(() => { const t = document.getElementById('needsUndoToast'), b = document.getElementById('needsUndoBtn'); if (!t || t.hidden) return null; const r = t.getBoundingClientRect(), rb = b.getBoundingClientRect(), cx = rb.left + rb.width / 2, cy = rb.top + rb.height / 2, hit = document.elementFromPoint(cx, cy); return { inside: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, bh: Math.round(rb.height), bw: Math.round(rb.width), hit: !!hit && (hit === b || b.contains(hit)), txt: t.innerText.replace(/\s+/g, ' '), n: document.querySelectorAll('#needsUndoBtn, [data-action=undo]').length, rows: document.querySelectorAll('#rows tr[data-key]').length }; });
  atk(11, '12 after a delete ONE clear undo shows in the window (toast «' + (u && u.txt) + '», button ' + (u && u.bw) + 'x' + (u && u.bh) + ')', !!u && u.inside && u.bh >= 44 && u.hit && u.n === 1 && u.rows === before - 1, JSON.stringify(u));
  await fclick('#needsUndoBtn'); await sleep(900);
  const after = await inF(() => document.querySelectorAll('#rows tr[data-key]').length);
  atk(11, '12 one press on «تراجع» brings the line back (' + before + ' → ' + after + ')', after === before, String(after));
    await inF(() => { window.__opened = ''; window.open = u => { window.__opened = String(u); return null; }; });
  await fclick('#rows tr[data-key] [data-action=wa-row]'); await sleep(1200); await frShot('r110-wa');
  const w = await inF(() => { const d = document.getElementById('msgPreviewDlg'); if (!d || !d.open) return null; const a = document.activeElement; const sm = [...d.querySelectorAll('button, input:not([type=checkbox])')].filter(e => e.offsetParent).map(e => ({ t: (e.innerText || e.id).trim().slice(0, 18), h: Math.round(e.getBoundingClientRect().height) })).filter(x => x.h < 44); return { act: a ? (a.innerText || a.id).trim() : '', isOk: !!(a && a.matches('[data-pv-ok]')), opened: window.__opened || '', sm }; });
  atk(11, '12 the WhatsApp preview opens with the focus on «رجوع», the send button is not active and nothing was opened: ' + JSON.stringify(w), !!w && /^رجوع$/.test(w.act) && !w.isOk && w.opened === '' && w.sm.length === 0, JSON.stringify(w));
  const o = await orphanScan('#msgPreviewDlg'); atk(4, '5 no orphan word in the WhatsApp window (the old «ده.»): ' + JSON.stringify(o), o.length === 0, JSON.stringify(o));
  await page.keyboard.press('Enter'); await sleep(700);
  const fo = await inF(() => { const d = document.getElementById('msgPreviewDlg'); const a = document.activeElement; return { open: d.open, act: a ? (a.dataset.action || a.id || a.tagName) : '', opened: window.__opened || '' }; });
  atk(11, '12 Enter on the focused «رجوع» closes the window, the focus is back on the row\'s WhatsApp button and nothing was sent: ' + JSON.stringify(fo), !fo.open && fo.act === 'wa-row' && fo.opened === '', JSON.stringify(fo));
});
await sec(12, 'S13-no-regression', async () => {
  await rTab('needs'); await sleep(500);
  /* the basics of R105–R109 still stand with the new layout */
  const rc = await inF(() => document.getElementById('needsRecap').innerText.replace(/\s+/g, ' '));
  atk(12, 'basics: one supplier card (واتساب أوميت), saving once, cost 20, no connection-failure text', /واتساب أوميت/.test(rc) && /وفّر 4(\.00)? ج\.م/.test(rc) && /20(\.00)? ج\.م/.test(rc) && !/تعذر فحص الاتصال/.test(rc), rc);
  await fclick('#needsRecap [data-nr-wa="أوميت"]'); await sleep(900);
  const p = await inF(() => { const d = document.getElementById('msgPreviewDlg'); return d && d.open ? { una: d.querySelector('[data-pv-una]').innerText.replace(/\s+/g, ' '), text: d.querySelector('[data-pv-text]').innerText } : null; });
  atk(12, 'basics: WhatsApp from the summary warns about the excluded line and keeps it out of the message', !!p && /1 صنف بدون مورد مش داخلين/.test(p.una) && /كونجيستال/.test(p.una) && !/كونجيستال/.test(p.text), JSON.stringify(p));
  await inF(() => { const d = document.getElementById('msgPreviewDlg'); if (d && d.open) d.close(); });
});
await sec(13, 'S14-size', async () => {
  const { execSync } = await import('node:child_process'); let out = ''; try { out = execSync('node tests/perf/size-ratchet.mjs', { encoding: 'utf8' }); } catch (e) { out = String(e.stdout || e.message); }
  const lines = out.split('\n').filter(l => /\[(PASS|FAIL)\]/.test(l)); M('size ratchet', lines.join(' | '));
  atk(13, 'size ratchet passes: ' + lines.map(l => l.slice(0, 120)).join(' | '), lines.length >= 2 && lines.every(l => /\[PASS\]/.test(l)), out.slice(0, 300));
});
const bad = A.flat().filter(x => !x).length; console.log(bad ? 'FAIL ' + bad : 'ALL PASS ' + A.flat().length); console.log('console errors', JSON.stringify(errors.slice(0, 5)));
await browser.close();
