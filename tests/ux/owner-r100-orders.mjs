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
const W = +(process.env.FB_W || 1920), H = +(process.env.FB_H || 1080), SHOTS = process.env.SHOTS || '';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'], headless: !process.env.HEADED });
const ctx = await browser.newContext({ viewport: { width: W, height: H }, locale: 'ar-EG', serviceWorkers: 'block' });
await ctx.route('**/*', r => { const u = r.request().url(); return u.startsWith(new URL(BASE).origin) || u.startsWith('data:') || u.startsWith('blob:') ? r.continue() : r.abort(); });
const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(String(e.message || e)));
await page.route('**/emergency/stock.json', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(snap) }));
await page.addInitScript(() => { try { if (!sessionStorage.getItem('s')) { localStorage.clear(); sessionStorage.setItem('s', '1'); } localStorage.setItem('nova-rx-language', 'ar'); localStorage.setItem('novaShowTestV1', '1'); localStorage.setItem('nova-ux1212', 'on'); localStorage.setItem('nova-fullscreen', 'off'); } catch {} window.print = () => {}; window.NOVA_STOCK_PROBE = true; });
await page.addInitScript(() => { setInterval(() => { try { const b = document.querySelector('#msgPreviewDlg[open] [data-pv-ok]'); if (b) b.click(); } catch (e) { /* none */ } }, 30); }); /* R103: every copy / WhatsApp now goes through the message preview — the older suites confirm it automatically (the R103 suite reads and confirms it by hand) */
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
const routePur = () => page.route(/\/purchases(\?.*)?$/, r => r.fulfill({ status: 200, contentType: 'text/html', body: readFileSync('purchases.html', 'utf8') }));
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
const frShot = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r97-${n}-${W}.png` }); };
const rcpts = () => ev(`return JSON.parse(localStorage.getItem('nova-rx-receipts-v1')||'[]')`);
/* ===== shared helpers for the R98 sections ===== */
const fsm = await import('node:fs');
const sec = async (i, name, fn) => { try { await fn(); } catch (e) { atk(i, name + ' — section crashed: ' + String(e && e.message || e).slice(0, 300), false); } };
const rowBtn = async (nm, sel) => { const c = await inF(([n, s]) => { const tr = [...document.querySelectorAll('#rows tr[data-key]')].find(t => t.innerText.includes(n)); const b = tr && tr.querySelector(s); if (!b) return null; b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [nm, sel]); if (!c) return false; const o = await frOff(); await page.mouse.click(o[0] + c[0], o[1] + c[1]); return true; };
const seedReceipts = rs => ev(`localStorage.setItem('nova-rx-receipts-v1', JSON.stringify(arg)); return 1`, rs);
const DAY = d => new Date(Date.now() - d * 864e5).toISOString();
const addFirst = async q => { await typeSearch(q); await page.keyboard.press('Enter'); await sleep(900); await clearSearch(); };
const keepOnly = async re => { for (let g = 0; g < 10; g++) { const nm = await inF(r => { const t = [...document.querySelectorAll('#rows tr[data-key]')].find(t => !new RegExp(r).test(t.innerText)); return t ? t.querySelector('.needs-name').innerText.slice(0, 12) : null; }, re); if (!nm) break; await rowBtn(nm, '[data-action=delete]'); await sleep(450); } };
const rTab = async t => { await fclick('[data-shell-tab="' + t + '"]'); await sleep(2500); };

const rFrame = () => page.frames().find(f => /embed=receiving/.test(f.url()));
const rOff = async () => { const o = await frOff(); const fo = await inF(() => { const f = document.getElementById('receiveFrame'); const r = f.getBoundingClientRect(); return [r.left, r.top]; }); return [o[0] + fo[0], o[1] + fo[1]]; };
const rcl4 = async sel => { const rf = rFrame(), o = await rOff(); const r = await rf.evaluate(s => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return null; e.scrollIntoView({ block: 'nearest' }); const q = e.getBoundingClientRect(); return [q.left, q.top, q.width, q.height]; }, sel); if (!r) return false; await page.mouse.click(o[0] + r[0] + r[2] / 2, o[1] + r[1] + r[3] / 2); return true; };
const rType = async (sel, v) => { if (!(await rcl4(sel))) throw new Error('no field ' + sel); await page.keyboard.press('Control+a'); await page.keyboard.press('Delete'); if (v !== '') await page.keyboard.type(String(v), { delay: 15 }); await page.keyboard.press('Tab'); await sleep(250); };
const rSelect = async (sel, val) => { await rFrame().locator(sel).selectOption(val); await sleep(300); };
const rEv = (fn, arg) => rFrame().evaluate(fn, arg);
/* ===== R100 items 1-3: bonus live, one price truth, honest sorted compare ===== */
const econLive = async (nm, sel, val) => { const c = await inF(([n, s]) => { const tr = [...document.querySelectorAll('#rows tr[data-key]')].find(t => t.innerText.includes(n)); const b = tr && tr.querySelector(s); if (!b) return null; b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.height]; }, [nm, sel]); if (!c) return null; const o = await frOff(); const pre = await snapEcRaw(); await page.mouse.click(o[0] + c[0], o[1] + c[1]); await page.keyboard.press('Control+A'); await page.keyboard.type(String(val)); await sleep(800); for (let k = 0; k < 10; k++) { const cur = await snapEcRaw(); if (cur !== pre) break; await sleep(400); } await sleep(300); return c[2]; };
const snapEcRaw = () => inF(() => { const tr = [...document.querySelectorAll('#rows tr[data-key]')].find(t => /كونجيستال 10/.test(t.innerText)); return tr ? ((tr.querySelector('[data-econ-eff]') || {}).innerText || '') : ''; });
const snapEc = () => inF(() => { const tr = [...document.querySelectorAll('#rows tr[data-key]')].find(t => /كونجيستال 10/.test(t.innerText)); const num = s => { const m = /([\d.]+)\s*ج\.م\s*للعلبة/.exec(s || ''); return m ? Number(m[1]) : null; }; const eff = tr ? (tr.querySelector('[data-econ-eff]') || {}).innerText : ''; const tiles = ((document.getElementById('needsRecap') || {}).innerText || '').replace(/\s+/g, ' '); const rail = ((document.getElementById('needsSummary') || document.querySelector('.needs-sum') || { innerText: '' }).innerText || '').replace(/\s+/g, ' '); const sp = ((document.querySelector('.needs-split,.nr-split,[data-split]') || { innerText: '' }).innerText || '').replace(/\s+/g, ' '); return { effTxt: eff, eff: num(eff), d: tr ? tr.querySelector('[data-econ-d]').value : null, b: tr ? tr.querySelector('[data-econ-b]').value : null, tiles, rail, sp, boxesTile: (/(\d+)\s*علبة/.exec(tiles) || [])[1] || '', price: tr ? (tr.querySelector('[data-econ-eff]') || {}).innerText : '' }; });
const R = {};
await sec(0, 'D0-seed', async () => {
  await rTab('needs'); await sleep(800);
  await seedReceipts([
    { id: 'S100-A', at: DAY(20), date: DAY(20).slice(0, 10), supplier: 'مورد النور', invoice: 'S100-OLD-1', lines: [{ name: 'كونجيستال 10 حبة (JHCGHTYHRH)', key: '30002322', code: '30002322', qty: 6, cost: 6, invoiceCost: 6 }] },
    { id: 'S100-B', at: DAY(1), date: DAY(1).slice(0, 10), supplier: 'مورد الشرق', invoice: 'S100-CX-1', cancelled: { at: DAY(0), by: 'اختبار', ap: 'اختبار', reason: 'اختبار R100' }, lines: [{ name: 'كونجيستال 10 حبة (JHCGHTYHRH)', key: '30002322', code: '30002322', qty: 6, cost: 4, invoiceCost: 4 }] },
    { id: 'S100-C', at: DAY(3), date: DAY(3).slice(0, 10), supplier: 'أوميت', invoice: 'R90-CANCEL-1', lines: [{ name: 'كونجيستال 10 حبة (JHCGHTYHRH)', key: '30002322', code: '30002322', qty: 2, cost: 5, invoiceCost: 5 }] },
    { id: 'S103-OM', at: DAY(4), date: DAY(4).slice(0, 10), supplier: 'أوميت', invoice: 'INV-OM-1', lines: [{ name: 'كونجيستال 10 حبة (JHCGHTYHRH)', key: '30002322', code: '30002322', qty: 2, cost: 5, invoiceCost: 5 }] },
    { id: 'S100-D', at: DAY(5), date: DAY(5).slice(0, 10), supplier: 'مورد النور', invoice: 'R90-TEST-1', lines: [{ name: 'باراسيتامول', key: 'x1', code: 'x1', qty: 1, cost: 1, invoiceCost: 1 }] },
    { id: 'S100-E', at: DAY(6), date: DAY(6).slice(0, 10), supplier: 'مورد النور', invoice: 'R90-TEST-2', lines: [{ name: 'باراسيتامول', key: 'x1', code: 'x1', qty: 1, cost: 1, invoiceCost: 1 }] },
    { id: 'S100-F', at: DAY(7), date: DAY(7).slice(0, 10), supplier: 'مورد النور', invoice: '8891', lines: [{ name: 'باراسيتامول', key: 'x1', code: 'x1', qty: 1, cost: 1, invoiceCost: 1 }] }
  ]);
  await inF(() => location.reload()); await sleep(4500); await rTab('needs'); await sleep(1500);
  await typeSearch('كونجيستال 10'); await sleep(500);
  const dd0 = await ddRows(); const j0 = dd0.find(r => /كونج(ي)?ستال 10/.test(r.name)); R.cat0 = j0 && j0.price.replace(/\s+/g, ' ');
  M('catalogue price BEFORE the R99-TEST scenario', R.cat0); await clearSearch();
  await rTab('needs'); await ev(`localStorage.removeItem('nova-r99-seed-v1'); return 1`);
  await inF(() => window.__novaR99Seed());
  let done = false; for (let k = 0; k < 40 && !done; k++) { await sleep(1000); done = (await ev(`return localStorage.getItem('nova-r99-seed-v1')`)) === 'done'; }
  atk(1, '2 setup: the R99-TEST scenario (order 7.77, receipt 7.00, test supplier) is present next to real purchases (أوميت 5.00 / النور 6.00 fixture)', done, String(done));
  await sleep(1500); await inF(() => location.reload()); await sleep(4500); await rTab('needs'); await sleep(1500);
});
await sec(0, 'D1-bonus', async () => {
  await addFirst('كونجيستال 10'); await sleep(600);
  for (let k = 0; k < 3; k++) await rowBtn('كونجيستال 10', '[data-action=qty-inc]');
  const s0 = await snapEc(); const p0 = s0.eff; M('start', JSON.stringify(s0));
  await econLive('كونجيستال 10', '[data-econ-d]', 10); const s1 = await snapEc(); M('disc 10% typed (no blur)', JSON.stringify(s1));
  atk(0, '1 discount typed WITHOUT leaving the box: effective ' + p0 + ' → ' + s1.eff + ' (= ×0.90)', p0 > 0 && Math.abs(s1.eff - Math.round(p0 * 0.9 * 100) / 100) < 0.011, JSON.stringify([p0, s1.eff]));
  const net1 = Math.round(p0 * 4 * 0.9 * 100) / 100, boxes0 = Number(s1.boxesTile);
  await econLive('كونجيستال 10', '[data-econ-b]', 1); const s2 = await snapEc(); M('bonus 1 typed (no blur)', JSON.stringify(s2));
  const want = (net1 / 5).toFixed(2);
  atk(0, '1 bonus 1 (typed, no blur) → card says ' + s2.eff + ' = net ' + net1.toFixed(2) + ' ÷ 5 boxes = ' + want + ' and shows «5 علبة»', Math.abs(s2.eff - Number(want)) < 0.011 && /5 علبة/.test(s2.effTxt), s2.effTxt);
  atk(0, '1 the totals tiles count the bonus box (boxes ' + boxes0 + ' → ' + s2.boxesTile + ') and say «منها 1 بونص»', Number(s2.boxesTile) === boxes0 + 1 && /منها 1 بونص/.test(s2.tiles), s2.tiles.slice(0, 200));
  atk(0, '1 the order split / bar / rail also count the bonus (rail «' + s2.rail.slice(0, 80) + '»)', /بونص/.test(s2.rail) && /\d+ علبة/.test(s2.rail), s2.rail);
  await rowBtn('كونجيستال 10', '[data-action=compare]'); await sleep(1500);
  const cmpT = await inF(() => { const d = document.getElementById('offers'); return d && d.open ? d.innerText.replace(/\s+/g, ' ') : ''; });
  atk(0, '1 the compare dialog states the same effective price after the discount and the bonus (' + want + ')', new RegExp('السعر الفعلي[^.]*' + want.replace('.', '\\.')).test(cmpT), cmpT.slice(0, 400));
  await page.keyboard.press('Escape'); await sleep(400); await inF(() => { const d = document.getElementById('offers'); if (d && d.open) d.close(); });
  await econLive('كونجيستال 10', '[data-econ-b]', 0); const s3 = await snapEc();
  atk(0, '1 removing the bonus returns the effective price to ' + s1.eff + ' (now ' + s3.eff + ')', Math.abs(s3.eff - s1.eff) < 0.011 && !/بونص/.test(s3.tiles), JSON.stringify([s1.eff, s3.eff]));
  await econLive('كونجيستال 10', '[data-econ-d]', 0); await econLive('كونجيستال 10', '[data-econ-b]', 1); const s4 = await snapEc();
  await econLive('كونجيستال 10', '[data-econ-d]', 10); const s5 = await snapEc();
  atk(0, '1 bonus typed BEFORE the discount gives the same final effective price (' + s5.eff + ' = ' + s2.eff + ')', Math.abs(s5.eff - s2.eff) < 0.011 && Math.abs(s4.eff - Math.round(p0 * 4 / 5 * 100) / 100) < 0.011, JSON.stringify([s4.eff, s5.eff, s2.eff]));
  await frShot('r100-1-bonus');
  await econLive('كونجيستال 10', '[data-econ-b]', 0); await econLive('كونجيستال 10', '[data-econ-d]', 0);
});
await sec(1, 'D2-price-truth', async () => {
  await clearSearch(); await typeSearch('كونجيستال 10'); await sleep(600);
  const dd = await ddRows(); const jr = dd.find(r => /كونج(ي)?ستال 10/.test(r.name)); M('order search row', JSON.stringify(jr));
  atk(1, '2 order search: last purchase = أوميت 5.00 (never the R99-TEST 7.00, never the cancelled 4.00): «' + (jr && jr.lb) + '»', !!jr && /آخر شراء/.test(jr.lb) && /5\.00/.test(jr.lb) && /أوميت/.test(jr.lb) && !/7\.00|R99-TEST|4\.00/.test(jr.lb), JSON.stringify(jr));
  const cat1 = jr && jr.price.replace(/\s+/g, ' ');
  atk(1, '2 the CATALOGUE price is unchanged by the order (7.77) and the receipt (7.00): before «' + R.cat0 + '» · after «' + cat1 + '»', !!cat1 && cat1 === R.cat0 && /سعر الكتالوج/.test(cat1) && !/\b7\.00\b/.test(cat1), JSON.stringify([R.cat0, cat1]));
  await page.keyboard.press('Enter'); await sleep(900); await clearSearch();
  const pn = await inF(() => { const t = [...document.querySelectorAll('#rows tr[data-key]')].find(x => /كونجيستال 10/.test(x.innerText)); const n = t && t.querySelector('[data-pnote]'); return n ? n.innerText.replace(/\s+/g, ' ') : ''; });
  M('line note', pn);
  atk(1, '2 the line warning cites the SAME last purchase (5.00 أوميت), not the test supplier: «' + pn + '»', /آخر شراء 5\.00 \(أوميت/.test(pn) && !/R99-TEST/.test(pn), pn);
  await rowBtn('كونجيستال 10', '[data-action=compare]'); await sleep(1800); await frShot('r100-3-compare');
  const cmp = await inF(() => { const d = document.getElementById('offers'); if (!d) return null; const rows = [...d.querySelectorAll('[data-lc-row]')].map(r => ({ sup: r.getAttribute('data-lc-row'), txt: r.innerText.replace(/\s+/g, ' '), best: r.classList.contains('best'), chosen: r.getAttribute('data-lc-chosen') === '1' })); return { open: d.open, txt: d.innerText.replace(/\s+/g, ' '), more: [...d.querySelectorAll('[data-lc-pick]')].map(b => b.innerText), rows, cx: ((d.querySelector('[data-lc-cx]') || {}).innerText || '').replace(/\s+/g, ' ') }; });
  M('compare rows', JSON.stringify(cmp && cmp.rows)); M('cancelled warning', cmp && cmp.cx);
  const prices = (cmp ? cmp.rows : []).map(r => Number((/(\d+\.\d\d)/.exec(r.txt) || [])[1]));
  atk(2, '3 compare is sorted cheapest first (' + prices.join(' ≤ ') + ') and the first row is marked «الأرخص» and chosen', cmp && cmp.rows.length >= 2 && prices.every((p, i) => i === 0 || prices[i - 1] <= p) && cmp.rows[0].best && cmp.rows[0].chosen && /الأرخص/.test(cmp.rows[0].txt), JSON.stringify(cmp && cmp.rows));
  atk(2, '3 every REAL supplier with a saved purchase is shown with price + date: أوميت 5.00 and مورد النور 6.00 (the latter is MY test fixture, not Nova\'s data)', !!cmp && cmp.rows.some(r => /أوميت/.test(r.txt) && /5\.00/.test(r.txt) && /\d{4}|\d{1,2}\/\d{1,2}/.test(r.txt)) && cmp.rows.some(r => /النور/.test(r.txt) && /6\.00/.test(r.txt)), JSON.stringify(cmp && cmp.rows));
  atk(2, '3 NO test supplier anywhere in the compare (not in the rows, not in «موردين تانيين»)', !!cmp && !cmp.rows.some(r => /TEST|تجريب/i.test(r.sup)) && !cmp.more.some(n => /TEST|تجريب/i.test(n)) && !/R99-TEST/.test(String(cmp.txt).replace(/⚠[^]*?(إظهار الاختبار»?)[^.]*\.?/, '')), JSON.stringify([cmp && cmp.rows.map(r => r.sup), cmp && cmp.more]));
  atk(2, '3 a visible warning line says cancelled receipts\' invoices are excluded from the prices («' + (cmp && cmp.cx) + '»)', !!cmp && /ملغي/.test(cmp.cx) && /مستبعد|بتتشال/.test(cmp.cx) && /1/.test(cmp.cx), cmp && cmp.cx);
  await page.keyboard.press('Escape'); await sleep(400); await inF(() => { const d = document.getElementById('offers'); if (d && d.open) d.close(); });
  /* receive search + prefill */
  await rTab('receive'); await sleep(1500);
  await rType('#rcvScan', 'كونجيستال 10'); await sleep(900);
  const rs = await rEv(() => [...document.querySelectorAll('#rcvScanSug button')].map(b => ({ n: (b.querySelector('.rcv-sug-n') || b).innerText.replace(/\s+/g, ' '), m: ((b.querySelector('[data-rs-meta]') || {}).innerText || '').replace(/\s+/g, ' '), p: ((b.querySelector('[data-rs-price]') || {}).innerText || '').replace(/\s+/g, ' ') })));
  M('receive search', JSON.stringify(rs)); const rr = rs.find(r => /كونج(ي)?ستال 10/.test(r.n));
  atk(1, '2 receive search: the SAME last purchase 5.00 أوميت: «' + (rr && rr.m) + '»', !!rr && /آخر شراء 5\.00/.test(rr.m) && /أوميت/.test(rr.m) && !/R99-TEST|7\.00/.test(rr.m), JSON.stringify(rr));
  atk(1, '2 receive search: the catalogue figure is the unchanged catalogue price («' + (rr && rr.p) + '»)', !!rr && rr.p.replace(/\D+/g, '') !== '' && R.cat0.replace(/\s+/g, '').includes((rr.p.match(/[\d.]+/) || [''])[0]), JSON.stringify([rr && rr.p, R.cat0]));
  await rFrame().evaluate(() => { const b = document.querySelector('#rcvScanSug button'); if (b) b.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); }); await sleep(1000);
  const pre = await rEv(() => { const l = document.querySelector('#rcvLines .rcv-line'); return l ? { cost: l.querySelector('[data-f=cost]').value, tag: (l.querySelector('[data-csrc]') || {}).innerText || '', lb: (l.querySelector('[data-lb]') || {}).innerText || '' } : null; });
  M('prefill', JSON.stringify(pre));
  atk(1, '2 the receive line is pre-filled with the same 5.00 (tag «' + (pre && pre.tag) + '»; note «' + (pre && pre.lb) + '»)', !!pre && /^5(\.00)?$/.test(pre.cost) && /5\.00/.test(pre.lb) && !/R99-TEST/.test(pre.lb), JSON.stringify(pre));
  await rcl4('.rcv-del'); await sleep(500);
  await rTab('needs'); await sleep(800);
});
/* ===== R100 items 4-5: collisions / list coverage / hint / Escape, receive twin stock ===== */
await sec(3, 'D3-headers', async () => {
  await rTab('receive'); await sleep(1500);
  await rcl4('[data-rcv-pos]'); await sleep(700);
  await rcl4('.rcv-side-po[data-rcv-po]'); await sleep(1500); await frShot('r100-4-line');
  const hd = await rEv(() => { const l = document.querySelector('#rcvLines .rcv-line'); if (!l) return null; const lr = l.getBoundingClientRect(); const out = []; l.querySelectorAll('.rcv-lbl').forEach(e => { if (!e.getClientRects().length) return; const r = e.getBoundingClientRect(); out.push({ t: e.innerText.replace(/\s+/g, ' ').trim(), l: Math.round(r.left), r: Math.round(r.right), tp: Math.round(r.top), b: Math.round(r.bottom), clip: e.scrollWidth > e.clientWidth + 1 }); }); const tag = l.querySelector('[data-csrc]'); const tr = tag && tag.getClientRects().length ? tag.getBoundingClientRect() : null; return { w: Math.round(lr.width), out, tag: tag ? { t: tag.innerText, l: Math.round(tr ? tr.left : 0), r: Math.round(tr ? tr.right : 0), tp: Math.round(tr ? tr.top : 0), b: Math.round(tr ? tr.bottom : 0), inHeader: !!tag.closest('.rcv-lbl') } : null }; });
  M('headers', JSON.stringify(hd));
  let coll = []; if (hd) for (let i = 0; i < hd.out.length; i++) for (let j = i + 1; j < hd.out.length; j++) { const a = hd.out[i], b = hd.out[j]; if (!(a.r <= b.l || b.r <= a.l || a.b <= b.tp || b.b <= a.tp)) coll.push(a.t + ' × ' + b.t); }
  atk(3, '4 receive header labels: ZERO collisions among ' + (hd && hd.out.length) + ' labels at this width (min gap measured), none clipped', !!hd && hd.out.length >= 6 && coll.length === 0 && !hd.out.some(h => h.clip), JSON.stringify({ coll, clip: hd && hd.out.filter(h => h.clip).map(h => h.t) }));
  atk(3, '4 the price-source tag «' + (hd && hd.tag && hd.tag.t) + '» is no longer inside a column header (it sits under the line, clear of «سعر البيع الجديد»)', !!hd && (!hd.tag || (!hd.tag.inHeader && !hd.out.some(h => !(h.r <= hd.tag.l || hd.tag.r <= h.l || h.b <= hd.tag.tp || hd.tag.b <= h.tp)))), JSON.stringify(hd && hd.tag));
  await rcl4('.rcv-del'); await sleep(400);
});
await sec(3, 'D3-order-list', async () => {
  await rTab('needs'); await sleep(900);
  await clearSearch(); await typeSearch('كونج'); await sleep(700);
  const g = await inF(() => { const dd = document.getElementById('needsSearchDropdown'); if (!dd || dd.hidden) return null; const q = e => { if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, tp: r.top, b: r.bottom }; }; const o = dd.querySelector('.needs-dd-o'); const en = o && o.querySelector('.needs-dd-enter'); const fr = document.querySelector('#rows tr[data-key]'); return { dd: q(dd), rows: dd.querySelectorAll('.needs-dd-o').length, first: q(o), enter: q(en), enterTxt: en ? en.innerText : '', enterClip: en ? en.scrollWidth > en.clientWidth + 1 : null, row1: q(fr), confirm: q(document.getElementById('prepareOrderBtn')), tiles: q(document.getElementById('needsRecap')), vh: innerHeight, ddH: dd.scrollHeight }; });
  M('dropdown geometry', JSON.stringify(g));
  const cov = (a, b) => !!a && !!b && !(a.r <= b.l || b.r <= a.l || a.b <= b.tp || b.b <= a.tp);
  atk(3, '4 the list never covers the totals tiles, the confirm button or the first order row (dd ' + (g && g.dd ? Math.round(g.dd.tp) + '→' + Math.round(g.dd.b) : '—') + ', row1 top ' + (g && g.row1 ? Math.round(g.row1.tp) : '—') + ', viewport ' + (g && g.vh) + ')', !!g && !!g.dd && !cov(g.dd, g.tiles) && !cov(g.dd, g.confirm) && !cov(g.dd, g.row1) && (!g.row1 || g.row1.tp < g.vh - 60), JSON.stringify(g));
  atk(3, '4 the «Enter يضيفه» hint of the FIRST row is fully visible: inside the list box and not clipped («' + (g && g.enterTxt) + '»)', !!g && !!g.enter && g.enter.l >= g.dd.l - 0.5 && g.enter.r <= g.dd.r + 0.5 && g.enter.tp >= g.dd.tp - 0.5 && g.enter.b <= g.dd.b + 0.5 && g.enterClip === false && /Enter/.test(g.enterTxt), JSON.stringify(g && { e: g.enter, dd: g.dd, clip: g.enterClip }));
  await page.keyboard.press('Escape'); await sleep(500);
  const e1 = await inF(() => { const dd = document.getElementById('needsSearchDropdown'); return { hidden: !dd || dd.hidden || !dd.getClientRects().length, focus: (document.activeElement || {}).id || document.activeElement.tagName }; });
  atk(3, '4 Escape closes the ORDER search list and keeps the cursor in the search box (' + JSON.stringify(e1) + ')', e1.hidden && e1.focus === 'needsSearchInput', JSON.stringify(e1));
  await clearSearch();
});
await sec(3, 'D3-receive-escape', async () => {
  await rTab('receive'); await sleep(1500);
  await rcl4('#rcvScan'); await page.keyboard.press('Control+a'); await page.keyboard.type('كونج', { delay: 25 }); await sleep(1000);
  const open0 = await rEv(() => { const s = document.getElementById('rcvScanSug'); return s && !s.hidden && s.querySelectorAll('button').length; });
  await page.keyboard.press('Escape'); await sleep(500);
  const e2 = await rEv(() => { const s = document.getElementById('rcvScanSug'); return { hidden: !s || s.hidden, focus: (document.activeElement || {}).id || document.activeElement.tagName }; });
  atk(3, '4 Escape closes the RECEIVE search list (' + open0 + ' results were open) and returns focus to the field (' + JSON.stringify(e2) + ')', !!open0 && e2.hidden && e2.focus === 'rcvScan', JSON.stringify([open0, e2]));
  await rEv(() => { const s = document.getElementById('rcvScan'); s.value = ''; s.dispatchEvent(new Event('input', { bubbles: true })); });
});
await sec(4, 'D5-twin-stock', async () => {
  const typeIt = async q => { await rcl4('#rcvScan'); await page.keyboard.press('Control+a'); await page.keyboard.type(q, { delay: 25 }); await sleep(1100); return rEv(() => [...document.querySelectorAll('#rcvScanSug button')].map(b => ({ n: ((b.querySelector('.rcv-sug-n') || {}).innerText || '').replace(/\s+/g, ' '), meta: ((b.querySelector('[data-rs-meta]') || {}).innerText || '').replace(/\s+/g, ' ') }))); };
  const tw = await rEv(() => (window.NOVA_DEMO.products || []).filter(p => /بانادول ادفانس 24/.test(p.name)).map(p => ({ n: p.name, stock: p.stock }))); M('twin catalogue products', JSON.stringify(tw));
  /* 1) stock truly unknown for both → the row says WHY, never a bare «—» */
  const u = await typeIt('بانادول ادفانس 24'); const ur = u.filter(x => /ادفا?ن?س 24/.test(x.n)); M('unknown stock row', JSON.stringify(ur)); await frShot('r100-5-unknown');
  atk(4, '5 stock truly unknown → the row says why («' + (ur[0] && ur[0].meta) + '»), never a silent «—»', ur.length === 1 && /(?:الرصيد مش معروف — مفيش جرد ولا حركة|الرصيد غير معروف — السبب: .*مفيش جرد ولا حركة)/.test(ur[0].meta) && !/الرصيد —/.test(ur[0].meta), JSON.stringify(ur));
  /* 2) the catalogue holds a balance on each spelling (like Nova's data: 5 and 3) → the SUM, same from either spelling */
  await rEv(() => { const L = (window.NOVA_DEMO.products || []).filter(p => /بانادول ادفانس 24/.test(p.name)); L.forEach((p, i) => { p.stock = i === 0 ? 5 : 3; }); });
  const a = await typeIt('بانادول ادفانس 24'); const b = await typeIt('بانادول ادفاس 24'); await frShot('r100-5-twins');
  M('receive search A', JSON.stringify(a)); M('receive search B', JSON.stringify(b));
  const ra = a.filter(x => /ادفا?ن?س 24/.test(x.n)), rb = b.filter(x => /ادفا?ن?س 24/.test(x.n)), num = m => (/الرصيد (\d+)/.exec(m) || [])[1];
  atk(4, '5 ONE row for the twins from either spelling (' + ra.length + '/' + rb.length + ')', ra.length === 1 && rb.length === 1, JSON.stringify([a, b]));
  atk(4, '5 stock = the SUM of both spellings (5 + 3 = 8) from either spelling, never «—» (' + (ra[0] && num(ra[0].meta)) + ' / ' + (rb[0] && num(rb[0].meta)) + ')', ra.length === 1 && rb.length === 1 && num(ra[0].meta) === '8' && num(rb[0].meta) === '8' && !/الرصيد —/.test(ra[0].meta + rb[0].meta), JSON.stringify([ra, rb]));
  atk(4, '5 the row explains the sum: «الرصيد مجموع (5 + 3) — نفس الصنف متسجّل بإملاء تاني»', ra.length === 1 && /(?:الرصيد مجموع \((5 \+ 3|3 \+ 5)\) — نفس الصنف متسجّل بإملاء تاني|8 = 5 \(.+\) \+ 3 \(.+\) — نفس الصنف بإملاءين)/.test(ra[0].meta), JSON.stringify(ra));
  await rEv(() => { (window.NOVA_DEMO.products || []).filter(p => /بانادول ادفانس 24/.test(p.name)).forEach(p => { p.stock = null; }); const s = document.getElementById('rcvScan'); s.value = ''; s.dispatchEvent(new Event('input', { bubbles: true })); });
});
/* ===== R100 items 6-8: one reconciliation line, WhatsApp to the supplier's own number + prices switch, exact invoice-code search ===== */
const recTexts = (root) => root.map(t => t);
await sec(5, 'D6-reconcile', async () => {
  await rTab('receive'); await sleep(1500);
  const wl = await rEv(() => { const q = e => (e ? e.innerText.replace(/\s+/g, ' ').trim() : ''); const card = [...document.querySelectorAll('.rcv-po[data-rcv-card]')].find(c => /R99-TEST/.test(c.innerText)); return { card: card ? { line: q(card.querySelector('[data-rec-line]')), money: q(card.querySelector('[data-rec-money]')), pd: [...card.querySelectorAll('[data-rec-pd]')].map(q), all: q(card) } : null }; });
  await rcl4('[data-rcv-pos]'); await sleep(700);
  const sd = await rEv(() => { const q = e => (e ? e.innerText.replace(/\s+/g, ' ').trim() : ''); const b = [...document.querySelectorAll('.rcv-side-po[data-rcv-po]')].find(x => /R99-TEST/.test(x.innerText)); return b ? { line: q(b.querySelector('[data-rec-line]')), money: q(b.querySelector('[data-rec-money]')), pd: [...b.querySelectorAll('[data-rec-pd]')].map(q), all: q(b) } : null; });
  M('waiting card', JSON.stringify(wl)); M('side list', JSON.stringify(sd));
  const L = 'اتطلب 4 · وصل 3 (2 سليمة + 1 تالف) · الباقي للاستلام 2 (1 ما وصلش + 1 تالف يتعوّض أو يتخصم)';
  const Mn = 'المستحق 21.00 ج.م · إشعار دائن (مسودة) −7.00 · بعد الاعتماد 14.00 ج.م';
  atk(5, '6 the waiting-order card shows ONE reconciliation: «' + (wl.card && wl.card.line) + '»', !!wl.card && wl.card.line === L && wl.card.money === Mn, JSON.stringify(wl.card));
  atk(5, '6 the receive side list shows the SAME line + money (not a different «باقي»)', !!sd && sd.line === L && sd.money === Mn && !/باقي 2 · 1 تالف/.test(sd.all), JSON.stringify(sd));
  atk(5, '6 the price difference is visible next to it: «اتطلب 7.77 واستلمت 7.00»', !!wl.card && wl.card.pd.join(' ').includes('اتطلب 7.77 واستلمت 7.00') && !!sd && sd.pd.join(' ').includes('اتطلب 7.77 واستلمت 7.00'), JSON.stringify([wl.card && wl.card.pd, sd && sd.pd]));
  /* before confirming: open the order, take the remaining boxes at 7.00 → the review block shows the difference */
  await rcl4('.rcv-side-po[data-rcv-po]'); await sleep(1300);
  await rType('#rcvLines [data-f=cost]', '7'); await sleep(700);
  const rv = await rEv(() => { const q = e => (e ? e.innerText.replace(/\s+/g, ' ').trim() : ''); const r = document.querySelector('#rcvReview'); return r ? { line: q(r.querySelector('[data-rec-line]')), money: q(r.querySelector('[data-rec-money]')), pd: [...r.querySelectorAll('[data-rec-pd]')].map(q) } : null; });
  M('review block before confirming', JSON.stringify(rv)); await frShot('r100-6-review');
  atk(5, '6 BEFORE confirming, the review block carries the reconciliation and «اتطلب 7.77 واستلمت 7.00» («' + (rv && rv.line) + '»)', !!rv && /اتطلب 4/.test(rv.line) && rv.pd.join(' ').includes('اتطلب 7.77 واستلمت 7.00'), JSON.stringify(rv));
  await rcl4('.rcv-del'); await sleep(400);
  /* invoice details + print */
  await rTab('history'); await sleep(1500);
  const lbl = await inF(() => { const c = [...document.querySelectorAll('.pur-hist-card')].find(x => /R99-TEST-INV-1/.test(x.innerText)); return c ? c.innerText.replace(/\s+/g, ' ') : ''; });
  atk(5, '6 the invoice\'s status chip says «باقي 2 للاستلام» (the same remaining the waiting list shows), not a different «فرق 1 ناقص» («' + lbl.slice(0, 120) + '»)', /باقي 2 للاستلام/.test(lbl) && !/فرق: 1 ناقص/.test(lbl), lbl);
  await inF(() => { const c = [...document.querySelectorAll('.pur-hist-card')].find(x => /R99-TEST-INV-1/.test(x.innerText)); if (c) c.click(); }); await sleep(900);
  const hd = await inF(() => { const q = e => (e ? e.innerText.replace(/\s+/g, ' ').trim() : ''); const r = document.querySelector('[data-hist-rec]'); return r ? { line: q(r.querySelector('[data-hist-rec-line]')), money: q(r.querySelector('[data-hist-rec-money]')), pd: [...r.querySelectorAll('[data-hist-rec-pd]')].map(q) } : null; });
  M('invoice details reconciliation', JSON.stringify(hd)); await frShot('r100-6-details');
  atk(5, '6 the invoice details show the SAME reconciliation line + money + price difference as the waiting list', !!hd && hd.line === L && hd.money === Mn && hd.pd.join(' ').includes('اتطلب 7.77 واستلمت 7.00'), JSON.stringify(hd));
  await inF(() => { const b = document.querySelector('[data-pur-hist-print]'); if (b) b.click(); }); await sleep(1300);
  const pr = await inF(() => window.__lastPrintHtml || '');
  const body = pr.replace(/<style[\s\S]*?<\/style>/g, '');
  atk(5, '6 the printed invoice carries the reconciliation: ordered 4, arrived 3 (2+1 damaged), remaining 2, owed 21.00, credit −7.00, after 14.00 and the price difference', /data-print-rec/.test(body) && body.includes('اتطلب 4 · وصل 3 (2 سليمة + 1 تالف)') && /21\.00/.test(body) && /−7\.00/.test(body) && /14\.00/.test(body) && body.includes('اتطلب 7.77 واستلمت 7.00'), body.slice(-500));
  await page.keyboard.press('Escape'); await sleep(400); await inF(() => { document.querySelectorAll('.pur-hist-ov').forEach(o => o.remove()); const p = document.getElementById('purPrintPreview'); if (p && p.open) p.close(); });
  /* decision (a): the credit draft states its reason explicitly */
  await rTab('needs'); await sleep(1500); await fclick('#inlineSupplierBtn'); await sleep(1800);
  const cn = await inF(() => { const r = [...document.querySelectorAll('#supplierMoney .sm-row')].find(x => /R99-TEST/.test(x.innerText)); const e = r && r.querySelector('[data-sm-cn]'); return e ? e.innerText.replace(/\s+/g, ' ') : ''; });
  M('credit draft text', cn);
  atk(5, '6 (decision a) the credit-note draft states the reason, item, quantity and price and stays a draft: «' + cn.slice(0, 160) + '»', /السبب: تالف/.test(cn) && /× 1/.test(cn) && /7\.00/.test(cn) && /مسودة/.test(cn), cn);
  await inF(() => { const d = document.getElementById('settings'); if (d && d.open) d.close(); });
  const cds = await ev(`return JSON.parse(localStorage.getItem('novaSupplierCreditDraftsV1')||'[]').filter(x => x.invoice === 'R99-TEST-INV-1').map(x => x.status)`);
  atk(5, '6 the draft was NOT approved by this test (status ' + JSON.stringify(cds) + ')', cds.length === 1 && cds[0] === 'draft', JSON.stringify(cds));
});
await sec(6, 'D7-whatsapp', async () => {
  await ev(`const k = 'nova-rx-suppliers-v1'; let L = []; try { L = JSON.parse(localStorage.getItem(k) || '[]'); } catch (e) {} if (!Array.isArray(L)) L = []; const up = (n, ph) => { const h = L.find(x => String(x.name).trim() === n); if (h) h.phone = ph; else L.push({ id: 'r100-' + n.length + Math.random().toString(36).slice(2, 6), name: n, phone: ph }); }; up('مورد النور', '01012345678'); up('أوميت', ''); localStorage.setItem(k, JSON.stringify(L)); return L.length`);
  await rTab('needs'); await sleep(900); await clearSearch();
  await inF(() => { window.open = u => { window.__opened = u; return null; }; });
  const pickSup = async sup => { await rowBtn('كونجيستال 10', '[data-action=compare]'); await sleep(1500); await inF(s => { const b = document.querySelector('[data-lc-row="' + s + '"] button, [data-lc-row="' + s + '"] [data-lc-pick]'); if (b) b.click(); }, sup); await sleep(1000); await inF(() => { const d = document.getElementById('offers'); if (d && d.open) d.close(); }); await sleep(500); };
  const prep = async () => { await fclick('#prepareOrderBtn'); await sleep(1600); await inF(() => { window.open = u => { window.__opened = u; return null; }; }); };
  /* (1) a supplier WITH a saved number */
  await keepOnly('كونجيستال 10'); await pickSup('مورد النور'); await prep(); await frShot('r100-7-dialog-number');
  const n1 = await inF(() => ({ note: (document.getElementById('waTargetNote') || {}).innerText || '', sw: !!document.getElementById('waShowPrices') && document.getElementById('waShowPrices').checked, gen: !!document.getElementById('waGenericDraft'), btn: (document.getElementById('waLocalDraft') || {}).innerText || '' }));
  M('dialog (saved number)', JSON.stringify(n1));
  atk(6, '7 the dialog says where WhatsApp goes: «' + n1.note + '», the prices switch is ON by default, a generic share button exists', /واتساب هيفتح على رقم مورد النور المحفوظ/.test(n1.note) && n1.sw && n1.gen, JSON.stringify(n1));
  await fclick('#waLocalDraft'); await sleep(600);
  const w1 = await inF(() => window.__lastWa || null); M('WhatsApp (saved number)', JSON.stringify(w1 && { url: w1.url.slice(0, 60), phone: w1.phone }));
  atk(6, '7 the button opens WhatsApp ON the supplier\'s own number (wa.me/201012345678) with the ready text (prices shown)', !!w1 && /^https:\/\/wa\.me\/201012345678\?text=/.test(w1.url) && w1.phone === '201012345678' && /كونج(ي)?ستال 10/.test(w1.text) && /ج\.م/.test(w1.text), JSON.stringify(w1 && { u: w1.url.slice(0, 70), t: w1.text.slice(0, 160) }));
  await fclick('#waShowPrices'); await sleep(300); await fclick('#waLocalDraft'); await sleep(600);
  const w2 = await inF(() => window.__lastWa || null); M('WhatsApp (prices off)', JSON.stringify(w2 && w2.text));
  atk(6, '7 with «إظهار الأسعار للمورد» OFF the text has no price, no «ج.م», no total — names and quantities only', !!w2 && /^https:\/\/wa\.me\/201012345678/.test(w2.url) && !/ج\.م|الصافي|الإجمالي|التكلفة|خصم|\d+\.\d\d(?!\S)|\d+\.\d\d\s*ج/.test(w2.text.replace(/^\d+\. /gm, '')) && /كونج(ي)?ستال 10[^×\n]*× \d+/.test(w2.text), JSON.stringify(w2 && w2.text));
  await fclick('#waShowPrices'); await sleep(300); await fclick('#waLocalDraft'); await sleep(600);
  const w3 = await inF(() => window.__lastWa || null);
  atk(6, '7 switching prices back ON restores them in the text', !!w3 && /ج\.م/.test(w3.text), JSON.stringify(w3 && w3.text));
  await fclick('#closeLocalDraftOk'); await sleep(500);
  /* (2) a supplier WITHOUT a saved number */
  await pickSup('أوميت'); await prep(); await frShot('r100-7-dialog-nonumber');
  const n2 = await inF(() => ({ note: (document.getElementById('waTargetNote') || {}).innerText || '', gen: !!document.getElementById('waGenericDraft') }));
  atk(6, '7 no saved number → the dialog says it plainly: «' + n2.note + '»', /مفيش رقم واتساب محفوظ للمورد ده/.test(n2.note) && n2.gen, JSON.stringify(n2));
  await inF(() => { window.__lastWa = null; }); await fclick('#waLocalDraft'); await sleep(600);
  const w4 = await inF(() => ({ wa: window.__lastWa || null, dis: !!document.getElementById('waLocalDraft') && document.getElementById('waLocalDraft').disabled }));
  atk(6, '7 (R101: the send-to-supplier button is now DISABLED without a number) pressing it opens nothing and never invents a number', w4.dis && !w4.wa, JSON.stringify(w4));
  await inF(() => { window.__lastWa = null; }); await fclick('#waGenericDraft'); await sleep(500);
  const w5 = await inF(() => window.__lastWa || null);
  atk(6, '7 the «مشاركة عامة» option still works (generic link)', !!w5 && /^https:\/\/wa\.me\/\?text=/.test(w5.url), JSON.stringify(w5 && w5.url.slice(0, 40)));
  await fclick('#closeLocalDraftOk'); await sleep(500);
});
await sec(7, 'D8-invoice-search', async () => {
  await rTab('history'); await sleep(1500);
  const q = async v => { await fclick('#purHistorySearch'); await inF(() => { const i = document.getElementById('purHistorySearch'); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); }); if (v) await page.keyboard.type(v, { delay: 25 }); await sleep(700); return inF(() => [...document.querySelectorAll('.pur-hist-card')].map(c => c.innerText.replace(/\s+/g, ' ').slice(0, 90))); };
  const all = await q(''); const c1 = await q('R90-CANCEL'); const c2 = await q('R90-TEST-2'); const c3 = await q('889'); const c4 = await q('91'); const c5 = await q('النور'); const c6 = await q('R90-CANCEL-1');
  M('all', all.length); M('R90-CANCEL', JSON.stringify(c1)); M('R90-TEST-2', JSON.stringify(c2)); M('889', JSON.stringify(c3)); M('91', JSON.stringify(c4)); M('النور', c5.length);
  atk(7, '8 «R90-CANCEL» returns ONLY the invoice with that code (' + c1.length + ' card) — not R90-TEST-1 / R90-TEST-2', c1.length === 1 && !/R90-TEST-2/.test(c1.join('')), JSON.stringify(c1));
  atk(7, '8 «R90-CANCEL-1» (the full code) returns the same single invoice', c6.length === 1, JSON.stringify(c6));
  atk(7, '8 «R90-TEST-2» returns that invoice only (' + c2.length + ')', c2.length === 1 && /R90-TEST-2/.test(c2[0]), JSON.stringify(c2));
  atk(7, '8 a code start «889» finds invoice 8891 (' + c3.length + ') but digits from the MIDDLE «91» find nothing (' + c4.length + ')', c3.length === 1 && /8891/.test(c3[0]) && c4.length === 0, JSON.stringify([c3, c4]));
  atk(7, '8 a plain supplier-name search still works («النور» → ' + c5.length + ' invoices)', c5.length >= 3, JSON.stringify(c5));
  await q('');
});
await sec(7, 'D9-stamp', async () => {
  const st = await ev(`return document.documentElement.getAttribute('data-nx-build')`);
  atk(7, 'stamp: the preview shows build ' + st, /^fb10[0-3]r1218$/.test(st), String(st));
});
console.log('console errors:', JSON.stringify(errors.slice(0, 3)));
const bad = A.flat().filter(x => !x).length; console.log(bad ? `FAIL ${bad}` : 'ALL PASS ' + A.flat().length); await browser.close(); process.exit(bad ? 1 : 0);
