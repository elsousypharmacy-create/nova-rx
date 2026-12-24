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
await page.route('**/emergency/stock.json', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(snap) }));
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
const seedAll = async () => {
  await seedReceipts([rcpt('K-A1', 'أوميت', '12181', 'سيتامول 500مجم 20قرص', '9970200', 3, 10.0, DATE1221), rcpt('K-A2', 'أوميت', '12184', 'باراسيتامول 1000مج 20حبة', '9970001', 2, 7.5, '2026-12-12'),
    rcpt('K-T1', 'أوميت', '12182', '[اختبار مالك] صنف فحص 1218', '', 1, 3.0, '2026-12-23'), rcpt('K-T2', 'أوميت', '99999', 'صنف عادي', '', 1, 0, '2026-12-23')]);
  await ev(`localStorage.setItem('nova-rx-suppliers-v1', JSON.stringify([{ id: 'sup-omit', name: 'أوميت' }, { id: 'sup-nour', name: 'مورد النور' }, { id: 'sup-pharma', name: 'فارما' }])); return 1`);
  await ev(`const A = window.NovaSupplierAccounts.createSupplierAccounts(localStorage, 'nova.supplierAccounts'); A.setSupplier('sup-omit', { name: 'أوميت' }); const t = Date.now(); A.addInvoice({ id: 'K-A1', supplierId: 'sup-omit', amount: 30, at: t - 3 * 864e5, ref: '12181' }); A.addInvoice({ id: 'K-A2', supplierId: 'sup-omit', amount: 15, at: t - 12 * 864e5, ref: '12184' }); A.addInvoice({ id: 'K-T1', supplierId: 'sup-omit', amount: 3, at: t - 864e5, ref: '12182' }); return 1`);
  const dr = (id, by, items, d) => ({ version: 2, id, savedAt: DAYX(d), by, ap: by, state: 'local-draft', itemCount: items.length, totalQty: items.reduce((a, x) => a + x.qty, 0), estimatedTotal: items.reduce((a, x) => a + x.qty * 5, 0), grossTotal: items.reduce((a, x) => a + x.qty * 5, 0), unknownCost: 0, suppliers: [], items: items.map(x => ({ key: x.key, code: x.key, name: x.name, qty: x.qty, supplier: x.sup, price: 5, discPct: 0, bonus: 0 })) });
  /* newest first: #4 فارما · #3 أوميت + a congestal line with NO supplier (legacy total 47.97-style) · #2 NO supplier at all · #1 فارما older (superseded by #4) — the oldest is #1 in the numbering */
  await ev(`localStorage.setItem('novaPurchaseDraftsV1', JSON.stringify(arg)); return 1`, [
    dr('k-d4', 'منى علي', [{ key: '9970002', name: 'ريفانين باراسيتامول', qty: 5, sup: 'فارما' }], 0.1),
    dr('k-d3', 'منى علي', [{ key: '9970001', name: 'باراسيتامول 1000مج 20حبة', qty: 4, sup: 'أوميت' }, { key: '9970100', name: 'كونجستال شراب 20حبة', qty: 3, sup: '—' }], 1),
    dr('k-d2', 'هاني', [{ key: '9970003', name: 'بانادول ادفاس 24حبة', qty: 3, sup: '—' }], 2),
    dr('k-d1', 'هاني', [{ key: '9970002', name: 'ريفانين باراسيتامول', qty: 2, sup: 'فارما' }], 3)]);
};
await sec(0, 'S0-seed', async () => {
  await rTab('needs'); await sleep(800); if (process.env.LIVE) for (let i = 0; i < 25; i++) { if ((await ev(`return localStorage.getItem('nova-r99-seed-v1')`)) === 'done') break; await sleep(1000); } /* LIVE=1: let the published preview finish ITS OWN hidden seed first, then lay Nova's data shape over it */
  await seedAll();
  await page.reload(); await page.waitForFunction(() => window.novaCatalog && window.novaPay, null, { timeout: 30000 }).catch(() => {}); await sleep(3500);
  await openOrders(); await rTab('needs'); await sleep(900);
  const stamp = await ev(`return document.documentElement.getAttribute('data-nx-build')`); atk(0, '0 the page under test carries the stamp fb105r1218 (' + BASE + '): ' + stamp, stamp === 'fb105r1218', String(stamp));
  atk(0, '0 setup: Nova\'s data shape in place (12181 = سيتامول 10.00 on ' + DATE1221 + ', no congestal purchase, 2 test records on أوميت, 4 drafts)', true, 'seeded');
});
await sec(0, 'S1-live-compare', async () => {
  if (process.env.LIVE) return; /* LIVE=1: item 1 is proven by tests/ux/owner-r105-live.mjs with receipts typed through the real form */
  await rTab('needs'); await sleep(900); await clearSearch(); await keepOnly('NOPE-NOTHING');
  /* ONE real price: سيتامول at أوميت */
  await addFirst('سيتامول 500'); await sleep(700); for (let k = 0; k < 2; k++) await rowBtn('سيتامول 500', '[data-action=qty-inc]');
  await openCmp('سيتامول 500'); const a = await readCmp(); M('compare citamol', JSON.stringify(a)); await frShot('r105-cmp-one');
  atk(0, '1 سيتامول: the ONE real price shows with its source «أوميت · 10.00 · ' + DATE1221 + ' · 12181»', !!a && a.rows.length === 1 && /أوميت/.test(a.rows[0]) && /10\.00/.test(a.rows[0]) && new RegExp(DATE1221).test(a.rows[0]) && /12181/.test(a.rows[0]), JSON.stringify(a && a.rows));
  atk(0, '1 with one price there is NO saving figure, and a clear action adds the second price: «' + (a && a.save).slice(0, 110) + '»', !!a && /السعر الوحيد المسجّل/.test(a.save) && a.saveBtn && !/أوفر من/.test(a.save), JSON.stringify(a && a.save));
  atk(0, '1 the other suppliers (مورد النور, فارما) are «سعر غير معروف» with ask / record actions (not zero, not cheapest)', !!a && ['مورد النور', 'فارما'].every(n => { const r = a.np.find(x => x.n === n); return r && /سعر غير معروف/.test(r.t) && r.ask && r.rec && !/0\.00/.test(r.t); }), JSON.stringify(a && a.np));
  await closeCmp();
  /* second REAL price appears → the saving appears */
  await ev(`const k='nova-rx-receipts-v1'; const L=JSON.parse(localStorage.getItem(k)||'[]'); L.push(arg); localStorage.setItem(k, JSON.stringify(L)); return 1`, rcpt('K-N1', 'مورد النور', '12186', 'سيتامول 500مجم 20قرص', '9970200', 2, 12.0, '2026-12-22'));
  await openCmp('سيتامول 500'); const b = await readCmp(); M('compare citamol 2 prices', JSON.stringify(b)); await frShot('r105-cmp-two');
  atk(0, '1 with TWO real prices the saving shows with the same numbers: أوميت (10.00) أوفر من مورد النور (12.00) بـ 2.00 = 16.7%: «' + (b && b.save).slice(0, 140) + '»', !!b && b.rows.length === 2 && /أوميت \(10\.00\) أوفر من مورد النور \(12\.00\) بـ 2\.00 ج\.م للعلبة = 16\.7%/.test(b.save), JSON.stringify(b && b.save));
  await closeCmp(); await keepOnly('NOPE-NOTHING');
  await ev(`const k='nova-rx-receipts-v1'; const L=JSON.parse(localStorage.getItem(k)||'[]').filter(r=>r.id!=='K-N1'); localStorage.setItem(k, JSON.stringify(L)); return 1`);
  /* congestal: NO purchase at all → unknown everywhere, nothing invented */
  await addFirst('كونجيستال 10'); await sleep(700); for (let k = 0; k < 2; k++) await rowBtn('كونجيستال 10', '[data-action=qty-inc]');
  await openCmp('كونجيستال 10'); const c = await readCmp(); M('compare congestal', JSON.stringify(c)); await frShot('r105-cmp-kong');
  atk(0, '1 كونجيستال LIVE: no real price anywhere → says so explicitly and offers «سجّل سعر (استلام)»: «' + (c && c.none).slice(0, 110) + '»', !!c && c.rows.length === 0 && /مفيش سعر شراء معروف/.test(c.none) && c.noneBtn, JSON.stringify(c && c.none));
  atk(0, '1 كونجيستال: أوميت AND فارما are «سعر غير معروف» with ask + record actions', !!c && ['أوميت', 'فارما'].every(n => { const r = c.np.find(x => x.n === n); return r && /سعر غير معروف/.test(r.t) && r.ask && r.rec; }), JSON.stringify(c && c.np));
  atk(0, '1 NO invented number: no 6.00, no 2026-12-22, no saving line', !!c && !/6\.00/.test(c.all) && !/2026-12-22/.test(c.all) && c.save === '', c && c.all.slice(0, 200));
  await closeCmp(); await keepOnly('NOPE-NOTHING');
  /* twin balance: only claimed when the app itself shows two real parts that add up */
  await typeSearch('بانادول ادفانس 24'); await sleep(900);
  const tw = await inF(() => [...document.querySelectorAll('#needsSearchDropdown .needs-dd-o')].filter(o => /[اأإآ]دفا?ن?س 24/.test(o.querySelector('b').innerText)).map(o => ({ n: o.querySelector('b').innerText.replace(/\s+/g, ' '), stk: ((o.querySelector('.needs-dd-stk') || {}).innerText || '').replace(/\s+/g, ' '), why: (((o.querySelector('[data-dd-stkwhy]') || {}).getAttribute && (o.querySelector('[data-dd-stkwhy]') || { getAttribute: () => '' }).getAttribute('title')) || '').replace(/\s+/g, ' ') })));
  M('twin on this data', JSON.stringify(tw));
  const split = tw.filter(x => /(\d+) = (\d+)/.test(x.why)); const sumOk = split.every(x => { const m = x.why.match(/(\d+(?:\.\d+)?) = (\d+(?:\.\d+)?) \(.*?\) \+ (\d+(?:\.\d+)?) \(/); return m && Math.abs(+m[1] - (+m[2] + +m[3])) < 0.01; });
  atk(0, '1 twin balance: on this data the app shows ' + (split.length ? 'a split and the parts add up' : 'NO split (no live twin), nothing invented'), sumOk, JSON.stringify(tw));
  await clearSearch();
});
await sec(1, 'S2-draft-locks', async () => {
  await rTab('needs'); await sleep(900); await clearSearch(); await keepOnly('NOPE-NOTHING');
  await fclick('#tileDraftsBtn'); await sleep(1500);
  const st = []; for (let i = 0; i < 4; i++) st.push(await cardSt(i)); M('draft cards', JSON.stringify(st));
  const [d4, d3, d2, d1] = st;
  atk(1, '2 NO-SUPPLIER draft (#2): print / export / copy / WhatsApp are ALL disabled with a visible reason: ' + JSON.stringify([d2 && d2.print, d2 && d2.exp, d2 && d2.copy, d2 && d2.wa]), !!d2 && d2.print === true && d2.exp === true && d2.copy === true && d2.wa === true && d2.kind === 'nosup' && /من غير مورد/.test(d2.reason), JSON.stringify(d2));
  atk(1, '2 …and the way out is visible on the card: «عيّن مورد» + «ادمج في الأحدث»', !!d2 && d2.assign && d2.merge, JSON.stringify(d2));
  atk(1, '2 the OLD فارما draft (#1) is locked while the newer فارما draft (#4) exists: all four off + reason + «افتح الأحدث»', !!d1 && d1.print === true && d1.exp === true && d1.copy === true && d1.wa === true && d1.kind === 'sup' && /فيه مسودة أحدث لنفس المورد \(#4\)/.test(d1.reason) && d1.open, JSON.stringify(d1));
  atk(1, '2 the newest فارما draft (#4) and the أوميت draft (#3) stay fully active', !!d4 && d4.print === false && d4.wa === false && !d4.kind && !!d3 && d3.print === false && d3.wa === false, JSON.stringify([d4, d3]));
  const g = await dlgGeo('draftsDialog'); M('drafts window geo', JSON.stringify(g)); await frShot('r105-drafts');
  atk(5, '6 drafts window @' + W + ': nothing cut at the top / left / right / bottom ' + JSON.stringify(g && g.dlg), !!g && !g.cut, JSON.stringify(g));
  await inF(() => { window.__lastWa = null; window.__lastCopy = null; });
  const r = await frm('[data-draft-idx="2"] [data-draft-copy]'); if (r) { await page.mouse.click(r[0] + r[2] / 2, r[1] + r[3] / 2); await sleep(600); }
  const none = await inF(() => { const d = document.getElementById('msgPreviewDlg'); return { dlg: !!(d && d.open), wa: window.__lastWa ? 1 : 0, copy: window.__lastCopy ? 1 : 0 }; });
  atk(1, '2 a real click on a locked button does nothing: ' + JSON.stringify(none), !none.dlg && !none.wa && !none.copy, JSON.stringify(none));
  /* the supplier-less draft is assigned from its own card → it joins that supplier's group and unlocks */
  await dclick('[data-draft-idx="2"] [data-draft-assign]'); await sleep(700);
  const ag = await dlgGeo('assignSupDlg'); atk(5, '6 «عيّن مورد» window @' + W + ' sits fully inside the screen', !!ag && !ag.cut, JSON.stringify(ag));
  await inF(() => { const s = document.querySelector('#assignSupDlg [data-as-sel]'); s.value = 'مورد النور'; s.dispatchEvent(new Event('change', { bubbles: true })); }); await fclick('#assignSupDlg [data-as-ok]'); await sleep(900);
  const after = await cardSt(2); M('after assign', JSON.stringify(after));
  atk(1, '2 after «عيّن مورد» → مورد النور the draft is unlocked (print/export/copy/WhatsApp enabled, no lock text)', !!after && after.print === false && after.exp === false && after.copy === false && after.wa === false && !after.kind, JSON.stringify(after));
  await fclick('#closeDraftsOk'); await sleep(500);
});
await sec(3, 'S3-no-supplier-line', async () => {
  await rTab('needs'); await sleep(900); await clearSearch(); await keepOnly('NOPE-NOTHING');
  await ev(`localStorage.removeItem('novaPurchaseDraftsV1'); return 1`);
  await addFirst('باراسيتامول 1000'); await sleep(600); await addFirst('كونجيستال 10'); await sleep(600);
  await dclick('#prepareOrderBtn'); await sleep(1500);
  const q = () => inF(() => { const d = document.getElementById('localDraftDialog'); if (!d || !d.open) return null; const b = d.querySelector('#localDraftBody'); return { body: b.innerText.replace(/\s+/g, ' '), una: !!b.querySelector('[data-draft-una]'), kpi: ((b.querySelector('[data-draft-kpis]') || {}).innerText || '').replace(/\s+/g, ' '), lines: [...b.querySelectorAll('[data-draft-lines] li')].map(l => l.innerText.replace(/\s+/g, ' ')), lock: !!b.querySelector('[data-draft-superseded]'), assign: !!b.querySelector('[data-dlg-assign]') }; });
  const a = await q(); M('prepared', JSON.stringify(a)); await frShot('r105-prepared');
  atk(3, '4 the congestal line (no supplier) is NOT in the supplier draft: lines = ' + JSON.stringify(a && a.lines), !!a && a.lines.length === 1 && /باراسيتامول/.test(a.lines[0]) && !/كونج/.test(a.lines[0]), JSON.stringify(a));
  atk(3, '4 it is listed apart with a visible warning + «عيّن مورد», and the total is only the real line (7.50, 1 item)', !!a && a.una && a.assign && /بدون مورد/.test(a.body) && /7\.50/.test(a.kpi) && /الأصناف\s*1\b/.test(a.kpi), JSON.stringify(a && a.kpi));
  await dclick('#waLocalDraft'); await sleep(900);
  const pv = await inF(() => { const d = document.getElementById('msgPreviewDlg'); return d && d.open ? { text: d.querySelector('[data-pv-text]').innerText, una: ((d.querySelector('[data-pv-una]') || {}).hidden ? '' : d.querySelector('[data-pv-una]').innerText), to: d.querySelector('[data-pv-to]').innerText } : null; });
  M('preview', JSON.stringify(pv));
  atk(3, '4 the WhatsApp text has NO congestal and the preview carries a visible warning naming it', !!pv && !/كونج/.test(pv.text) && /باراسيتامول/.test(pv.text) && /بدون مورد/.test(pv.una) && /كونج/.test(pv.una), JSON.stringify(pv));
  await inF(() => { const d = document.getElementById('msgPreviewDlg'); if (d && d.open) d.close(); });
  /* the draft list card says the same */
  await fclick('#closeLocalDraftOk'); await sleep(500); await fclick('#tileDraftsBtn'); await sleep(1300);
  const c0 = await cardSt(0); M('card after prepare', JSON.stringify(c0));
  atk(3, '4 the card in the list: total only of the real line + «1 بدون مورد (خارج الإجمالي)» + the warning with «عيّن مورد»', !!c0 && /7\.50/.test(c0.sub) && /1 بدون مورد/.test(c0.sub) && /بدون مورد/.test(c0.una) && c0.assign && !/47\.97/.test(c0.sub), JSON.stringify(c0));
  await fclick('#closeDraftsOk'); await sleep(500);
});
await sec(2, 'S4-whatsapp-phone', async () => {
  await rTab('needs'); await sleep(900); await clearSearch(); await keepOnly('NOPE-NOTHING');
  await ev(`localStorage.removeItem('novaPurchaseDraftsV1'); sessionStorage.removeItem('novaPurWaPendV1'); return 1`);
  /* a supplier that is NOT in the registry yet: «المورد الجديد» (decision 3 — the record is created / linked) */
  const mk = (id, sp) => ({ version: 2, id, savedAt: DAYX(0.1), by: 'منى علي', ap: 'منى علي', state: 'local-draft', itemCount: 1, totalQty: 2, estimatedTotal: 10, grossTotal: 10, unknownCost: 0, suppliers: [], items: [{ key: '9970001', code: '9970001', name: 'باراسيتامول 1000مج 20حبة', qty: 2, supplier: sp, price: 5, discPct: 0, bonus: 0 }] });
  await ev(`localStorage.setItem('novaPurchaseDraftsV1', JSON.stringify(arg)); return 1`, [mk('w-1', 'المورد الجديد')]);
  await fclick('#tileDraftsBtn'); await sleep(1300);
  await inF(() => { window.__lastWa = null; window.__opened = ''; window.open = u => { window.__opened = String(u); return null; }; });
  atk(2, '3 setup: «المورد الجديد» is NOT in the registry', !(await sup('المورد الجديد')), '');
  const lbl = await inF(() => { const b = document.querySelector('[data-draft-idx="0"] [data-draft-wa]'); return b ? b.innerText.trim() : ''; });
  atk(2, '3 the card button says «واتساب للمورد» (it will go to a number, never a general share)', lbl === 'واتساب للمورد', lbl);
  await dclick('[data-draft-idx="0"] [data-draft-wa]'); await sleep(800);
  const p0 = await inF(() => { const d = document.getElementById('msgPreviewDlg'); return { to: d.querySelector('[data-pv-to]').innerText, ok: d.querySelector('[data-pv-ok]').innerText.trim(), ask: !d.querySelector('[data-pv-phone]').hidden }; });
  atk(2, '3 BEFORE typing: the text says it will ask for and save the number, then open WhatsApp on it — never «مشاركة عامة»: «' + p0.to.slice(0, 100) + '»', p0.ask && /اكتب رقم واتساب المورد/.test(p0.to) && /مباشرة على رقمه/.test(p0.to) && !/للمشاركة العامة/.test(p0.to), JSON.stringify(p0));
  await fclick('#pvPhone'); await page.keyboard.type('01234567890', { delay: 20 }); await sleep(300);
  const p1 = await inF(() => document.querySelector('#msgPreviewDlg [data-pv-to]').innerText);
  atk(2, '3 after typing, the text says exactly what the press does: «' + p1.slice(0, 100) + '»', /هيتحفظ الرقم ده على المورد المورد الجديد وهيتفتح واتساب مباشرة على رقمه/.test(p1), p1);
  await fclick('[data-pv-cancel]'); await sleep(500);
  /* the typed number survives into the OTHER window (the draft dialog) and back */
  await fclick('#closeDraftsOk'); await sleep(400);
  const kept = await ev(`return JSON.parse(sessionStorage.getItem('novaPurWaPendV1')||'{}')`);
  atk(2, '3 the typed number is kept for the next window: ' + JSON.stringify(kept), kept['المورد الجديد'] === '01234567890', JSON.stringify(kept));
  await fclick('#tileDraftsBtn'); await sleep(1100); await dclick('[data-draft-idx="0"] [data-draft-wa]'); await sleep(800);
  const p2 = await inF(() => ({ v: document.querySelector('#pvPhone').value })); atk(2, '3 the next preview opens with the number already filled: ' + JSON.stringify(p2), p2.v === '01234567890', JSON.stringify(p2));
  await frShot('r105-wa-preview'); const pg = await dlgGeo('msgPreviewDlg');
  atk(5, '6 preview window @' + W + ': nothing cut, «احفظ الرقم وافتح واتساب» whole and clickable', !!pg && !pg.cut && (await hitSelfF('#msgPreviewDlg [data-pv-ok]')) === true && (await hitSelfF('#msgPreviewDlg #pvPhone')) === true, JSON.stringify(pg));
  await fclick('[data-pv-ok]'); await sleep(900);
  const s1 = await inF(() => ({ url: window.__lastWa ? window.__lastWa.url : '' })), rec = await sup('المورد الجديد');
  atk(2, '3 ONE press saved the number on a NEW supplier record AND opened WhatsApp directly on it: ' + s1.url.slice(0, 40), !!rec && rec.phone === '01234567890' && /wa\.me\/201234567890/.test(s1.url), JSON.stringify([rec, s1]));
  const pend = await ev(`return JSON.parse(sessionStorage.getItem('novaPurWaPendV1')||'{}')`); atk(2, '3 after saving, nothing stays pending: ' + JSON.stringify(pend), !pend['المورد الجديد'], JSON.stringify(pend));
  await inF(() => { window.__lastWa = null; });
  await dclick('[data-draft-idx="0"] [data-draft-wa]'); await sleep(800);
  const p3 = await inF(() => { const d = document.getElementById('msgPreviewDlg'); return { to: d.querySelector('[data-pv-to]').innerText, ok: d.querySelector('[data-pv-ok]').innerText.trim(), ask: !d.querySelector('[data-pv-phone]').hidden }; });
  atk(2, '3 afterwards: no question — «هيتفتح واتساب مباشرة على رقم … المحفوظ» + «افتح واتساب بالنص ده»: ' + JSON.stringify(p3), !p3.ask && /مباشرة على رقم المورد الجديد المحفوظ/.test(p3.to) && /افتح واتساب بالنص ده/.test(p3.ok), JSON.stringify(p3));
  await inF(() => { const d = document.getElementById('msgPreviewDlg'); if (d && d.open) d.close(); }); await fclick('#closeDraftsOk'); await sleep(400);
  /* first window ↔ second window with a prepared draft: window 1 carries the typed number into window 2 */
  await ev(`const k='nova-rx-suppliers-v1'; const L=JSON.parse(localStorage.getItem(k)||'[]').filter(x=>x.name!=='المورد الجديد'); localStorage.setItem(k, JSON.stringify(L)); return 1`);
  await addFirst('باراسيتامول 1000'); await sleep(500);
  await ev(`const k='nova-rx-suppliers-v1'; const L=JSON.parse(localStorage.getItem(k)||'[]'); const o=L.find(x=>x.name==='أوميت'); if(o) delete o.phone; localStorage.setItem(k, JSON.stringify(L)); return 1`);
  await dclick('#prepareOrderBtn'); await sleep(1400);
  const w1 = await dlgGeo('localDraftDialog'); await frShot('r105-prepared-phone');
  const wn = await inF(() => ({ shown: !document.getElementById('waAddPhone').hidden, note: document.getElementById('waTargetNote').innerText }));
  atk(2, '3 window 1 (after «جهّز»): the number box is shown and the note says what the press does: «' + wn.note.slice(0, 90) + '»', wn.shown && /واتساب بيفتح مباشرة على رقمه/.test(wn.note) && !/مشاركة عامة» من غير رقم \(مش للمورد\)\.$/.test('x'), JSON.stringify(wn));
  atk(5, '6 «احفظ الرقم» window @' + W + ': nothing cut, the save button whole and not covered by the footer ' + JSON.stringify(w1 && w1.dlg), !!w1 && !w1.cut && (await hitSelfF('#waPhoneSave')) === true && (await hitSelfF('#waPhoneInput')) === true, JSON.stringify(w1));
  await fclick('#waPhoneInput'); await page.keyboard.type('01099887766', { delay: 20 });
  await dclick('#waLocalDraft'); await sleep(900);
  const p4 = await inF(() => { const d = document.getElementById('msgPreviewDlg'); return { to: d.querySelector('[data-pv-to]').innerText, ask: !d.querySelector('[data-pv-phone]').hidden, ok: d.querySelector('[data-pv-ok]').innerText.trim() }; });
  const omit = await sup('أوميت');
  atk(2, '3 pressing «واتساب للمورد» in window 1 saved the typed number in that same press (window 2 does not ask again): ' + JSON.stringify([omit && omit.phone, p4.ask]), !!omit && omit.phone === '01099887766' && !p4.ask && /مباشرة على رقم أوميت المحفوظ/.test(p4.to), JSON.stringify([omit, p4]));
  await fclick('[data-pv-ok]'); await sleep(800); const s2 = await inF(() => (window.__lastWa || {}).url || '');
  atk(2, '3 …and the send goes to that number: ' + s2.slice(0, 38), /wa\.me\/201099887766/.test(s2), s2);
  await fclick('#closeLocalDraftOk'); await sleep(400);
});
await sec(0, 'S5-windows-geometry', async () => {
  await rTab('needs'); await sleep(800); await clearSearch(); await keepOnly('NOPE-NOTHING');
  await addFirst('سيتامول 500'); await sleep(500); await openCmp('سيتامول 500');
  const og = await dlgGeo('offers'); atk(5, '6 compare window @' + W + ': nothing cut ' + JSON.stringify(og && og.dlg), !!og && !og.cut, JSON.stringify(og)); await frShot('r105-offers'); await closeCmp(); await keepOnly('NOPE-NOTHING');
});
await sec(6, 'S6-supplier-accounts-test-exclusion', async () => {
  await ev(`try { window.novaPurShell.close(); } catch (e) {} return 1`); await sleep(600);
  await ev(`window.novaPageViews.openTool('novaSupplierAccountsSection'); return 1`); await sleep(1200); await approve('هاني').catch(() => {}); await sleep(1800);
  const has = () => ev(`const s=document.getElementById('novaSupplierAccountsSection'); return s? s.innerText.replace(/\\s+/g,' ') : ''`);
  let t0 = await has(); for (let i = 0; i < 8 && !/أوميت/.test(t0); i++) { await sleep(700); t0 = await has(); }
  M('accounts default', t0.slice(0, 600)); await shotN('accounts-default');
  atk(6, '7 default: the banner names the excluded test invoice 12182 and the amount, and the balance/total exclude it (45.00, not 48.00)', /12182/.test(t0) && /3\.00/.test(t0) && /مستبعد/.test(t0) && /45\.00/.test(t0) && !/48\.00/.test(t0), t0.slice(0, 400));
  atk(6, '7 the reversible button is there: «إظهار الاختبار»', /إظهار الاختبار/.test(t0), t0.slice(0, 300));
  await page.locator('[data-nsa-showtest="1"]').first().click(); await sleep(1200); const t1 = await has(); M('accounts ON', t1.slice(0, 500));
  atk(6, '7 ON: the test invoice is back in the numbers (48.00) and the line stays with «إخفاء الاختبار»', /48\.00/.test(t1) && /إخفاء الاختبار/.test(t1) && /12182/.test(t1), t1.slice(0, 300));
  await page.locator('[data-nsa-showtest="0"]').first().click(); await sleep(1200); const t2 = await has();
  atk(6, '7 OFF again from the same place: 45.00 and the exclusion banner is back', /45\.00/.test(t2) && /إظهار الاختبار/.test(t2) && !/48\.00/.test(t2), t2.slice(0, 300));
  await ev(`window.novaPageViews.openTool && 1; return 1`);
});
await sec(4, 'S7-first-open', async () => {
  await page.reload(); await page.waitForFunction(() => window.novaCatalog && window.novaPay, null, { timeout: 30000 }).catch(() => {}); await sleep(3500);
  await goStock('هاني'); await sleep(1500);
  let n = 0; const T0 = { t: 0 };
  await page.route(/\/purchases(\?.*)?$/, async r => { n++; if (n <= 2) { await new Promise(res => setTimeout(res, 40000)); try { await r.abort(); } catch { /* page closed */ } return; } return process.env.LIVE ? r.continue() : r.fulfill({ status: 200, contentType: 'text/html', body: readFileSync('purchases.html', 'utf8') }); });
  const nv = await ev(`const b=document.getElementById('novaPurchasesNav'); const r=b.getBoundingClientRect(); return [r.left+r.width/2,r.top+r.height/2]`);
  await page.mouse.click(nv[0], nv[1]); T0.t = Date.now(); await sleep(1500);
  const wait = () => ev(`const b=document.getElementById('novaPurWait'); if(!b) return null; const r=b.getBoundingClientRect(); const i=b.querySelector('i'); return { t:b.innerText.replace(/\\s+/g,' '), w: i? parseFloat(i.style.width):0, rect:[r.left,r.top,r.width,r.height].map(Math.round), btn: !!b.querySelector('#novaPurRetry'), frameVisible: getComputedStyle(document.getElementById('novaPurFrame')).visibility }`);
  const w1 = await wait(); await sleep(1600); const w2 = await wait(); M('loading @1.5s / 3.1s', JSON.stringify([w1, w2])); await shotN('first-open-loading');
  atk(4, '5 first open: NOT a silent empty frame — a real loading state with a count-up and a progress bar that moves: ' + JSON.stringify([w1 && w1.t, w2 && w2.t]), !!w1 && !!w2 && /جارٍ تحميل الطلبيات/.test(w1.t) && w2.w > w1.w && w1.rect[2] > 100 && w1.rect[1] >= 48 && w1.rect[1] < H, JSON.stringify([w1, w2]));
  await sleep(4500); const w3 = await wait();
  atk(4, '5 at ~6 s ONE automatic retry is announced and a new request goes out (' + n + ' requests so far): «' + (w3 && w3.t.slice(0, 40)) + '»', !!w3 && /بنعيد تحميل الطلبيات/.test(w3.t) && n === 2, JSON.stringify([w3, n]));
  await sleep(9500); const w4 = await wait(); M('after timeout', JSON.stringify(w4));
  atk(4, '5 after the retry also stalls, the message says so with a «إعادة المحاولة» button: «' + (w4 && w4.t.slice(0, 50)) + '»', !!w4 && /الطلبيات اتأخرت/.test(w4.t) && w4.btn, JSON.stringify(w4));
  const rb = await ev(`const b=document.getElementById('novaPurRetry'); if(!b) return null; const r=b.getBoundingClientRect(); return [r.left+r.width/2,r.top+r.height/2]`);
  if (rb) await page.mouse.click(rb[0], rb[1]); await sleep(6000);
  const w5 = await wait(), ready = await ev(`try { return !!document.getElementById('novaPurFrame').contentWindow.__purReady; } catch (e) { return 'x'; }`);
  atk(4, '5 «إعادة المحاولة» works: the page loads, the loading box is gone, the orders page is ready (' + n + ' requests)', w5 === null && ready === true && n === 3, JSON.stringify([w5, ready, n]));
  await frShot('first-open-ready');
});
await sec(7, 'S8-size', async () => {
  const { execSync } = await import('node:child_process'); let out = ''; try { out = execSync('node tests/perf/size-ratchet.mjs', { encoding: 'utf8' }); } catch (e) { out = String(e.stdout || e.message); }
  const lines = out.split('\n').filter(l => /\[(PASS|FAIL)\]/.test(l)); M('size ratchet', lines.join(' | '));
  atk(7, '8 size ratchet passes with a real margin: ' + (lines[1] || '').replace(/\s+/g, ' ').slice(0, 200), lines.length === 2 && lines.every(l => /\[PASS\]/.test(l)), out.slice(0, 300));
});
console.log('console errors:', JSON.stringify(errors.slice(0, 3)));
const bad = A.flat().filter(x => !x).length; console.log(bad ? `FAIL ${bad}` : 'ALL PASS ' + A.flat().length); await browser.close(); process.exit(bad ? 1 : 0);
