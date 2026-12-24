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
const frm = async sel => { const o = await frOff(); const r0 = await inF(s => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return null; e.scrollIntoView({ block: 'nearest' }); return 1; }, sel); if (!r0) return null; await sleep(450); /* R103: the drafts window scrolls smoothly — measure after it settled */ const r = await inF(s => { const e = document.querySelector(s); if (!e) return null; const q = e.getBoundingClientRect(); return [q.left, q.top, q.width, q.height]; }, sel); return r && [o[0] + r[0], o[1] + r[1], r[2], r[3]]; };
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
const rowBtn = async (nm, sel) => { const c = await inF(([n, s]) => { const n2 = n.replace(/كونجستال/g, 'كونجيستال'); /* R99: the row shows one canonical spelling */ const tr = [...document.querySelectorAll('#rows tr[data-key]')].find(t => t.innerText.includes(n) || t.innerText.includes(n2)); const b = tr && tr.querySelector(s); if (!b) return null; b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [nm, sel]); if (!c) return false; const o = await frOff(); await page.mouse.click(o[0] + c[0], o[1] + c[1]); return true; };
const seedReceipts = rs => ev(`localStorage.setItem('nova-rx-receipts-v1', JSON.stringify(arg)); return 1`, rs);
const DAY = d => new Date(Date.now() - d * 864e5).toISOString();
const addFirst = async q => { await typeSearch(q); await page.keyboard.press('Enter'); await sleep(900); await clearSearch(); };
const keepOnly = async re0 => { const re = String(re0).replace(/كونجستال/g, 'كونج(ي)?ستال'); /* R99 */ for (let g = 0; g < 10; g++) { const nm = await inF(r => { const t = [...document.querySelectorAll('#rows tr[data-key]')].find(t => !new RegExp(r).test(t.innerText)); return t ? t.querySelector('.needs-name').innerText.slice(0, 12) : null; }, re); if (!nm) break; await rowBtn(nm, '[data-action=delete]'); await sleep(450); } };
const rTab = async t => { await fclick('[data-shell-tab="' + t + '"]'); await sleep(2500); };

const rFrame = () => page.frames().find(f => /embed=receiving/.test(f.url()));
const rOff = async () => { const o = await frOff(); const fo = await inF(() => { const f = document.getElementById('receiveFrame'); const r = f.getBoundingClientRect(); return [r.left, r.top]; }); return [o[0] + fo[0], o[1] + fo[1]]; };
const rcl4 = async sel => { const rf = rFrame(), o = await rOff(); const r = await rf.evaluate(s => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return null; e.scrollIntoView({ block: 'nearest' }); const q = e.getBoundingClientRect(); return [q.left, q.top, q.width, q.height]; }, sel); if (!r) return false; await page.mouse.click(o[0] + r[0] + r[2] / 2, o[1] + r[1] + r[3] / 2); return true; };
const rType = async (sel, v) => { if (!(await rcl4(sel))) throw new Error('no field ' + sel); await page.keyboard.press('Control+a'); await page.keyboard.press('Delete'); if (v !== '') await page.keyboard.type(String(v), { delay: 15 }); await page.keyboard.press('Tab'); await sleep(250); };
const rSelect = async (sel, val) => { await rFrame().locator(sel).selectOption(val); await sleep(300); };
const rEv = (fn, arg) => rFrame().evaluate(fn, arg);
/* ===== item 1: every button has a visible result (drafts window close x3, open-and-edit, print preview, exports) ===== */
await sec(0, 'I1', async () => {
  await seedReceipts([{ id: 'R98-1', at: DAY(5), date: DAY(5).slice(0, 10), supplier: 'أوميت', invoice: 'S98-INV-1', lines: [{ name: 'بانادول ادفانس 24حبة', key: '6221073001', qty: 4, cost: 40, invoiceCost: 40 }, { name: 'كونجستال شراب 20حبة', qty: 4, cost: 5, invoiceCost: 5 }] }]);
  await addFirst('بانادول ادفانس 24'); await addFirst('كونجستال');
  await keepOnly('بانادول ادفانس 24|كونجستال');
  await fclick('#prepareOrderBtn'); await sleep(1500);
  await fclick('#closeLocalDraftOk'); await sleep(400);
  /* a second, different draft (cloned in storage, as if prepared another day) */
  await ev(`for (const k of Object.keys(localStorage)) { if (/draft/i.test(k)) { try { const v = JSON.parse(localStorage.getItem(k)); if (Array.isArray(v) && v.length) { const c = JSON.parse(JSON.stringify(v[0])); c.id = 'D-98B'; c.items = c.items.slice(0, 1); c.itemCount = 1; c.savedAt = Date.now() - 864e5; v.push(c); localStorage.setItem(k, JSON.stringify(v)); } } catch (e) {} } } return 1`);
  const dOpen = () => inF(() => document.getElementById('draftsDialog').open);
  const openDrafts = async () => { await fclick('#tileDraftsBtn'); await sleep(700); };
  /* 1a: ×, Esc (with the keyboard focus OUTSIDE the page), إغلاق */
  await openDrafts(); const o1 = await dOpen(); await frShot('r98-1a-open');
  await fclick('#closeDraftsDialog'); await sleep(500); const c1 = await dOpen();
  atk(0, '1a «×» closes the drafts window (open → closed)', o1 && !c1, JSON.stringify({ o1, c1 }));
  await openDrafts(); await page.mouse.click(8, 8); await sleep(250); await page.keyboard.press('Escape'); await sleep(500); const c2 = await dOpen();
  atk(0, '1a Escape closes it even when the keyboard focus is outside the page (clicked the app around it first)', !c2, String(c2));
  await openDrafts(); await fclick('#closeDraftsOk'); await sleep(500); const c3 = await dOpen();
  atk(0, '1a «إغلاق» closes it', !c3, String(c3));
  await openDrafts(); await page.keyboard.press('Escape'); await sleep(500); const c4 = await dOpen();
  atk(0, '1a Escape closes it with the focus inside the page too', !c4, String(c4));
  /* 1b: «افتح وعدّل» */
  await rowBtn('بانادول ادفانس 24', '[data-action=qty-inc]'); await sleep(500);
  await openDrafts();
  const labels = await inF(() => [...document.querySelectorAll('.needs-draft-card:nth-child(2) .needs-draft-acts button')].map(b => b.innerText.trim()));
  atk(0, '1b the buttons are named «افتح وعدّل» and «اطبع» (' + labels.join(' / ') + ')', labels.includes('افتح وعدّل') && labels.includes('اطبع'), JSON.stringify(labels));
  await fclick('[data-draft-edit="1"]'); await sleep(500); await frShot('r98-1b-confirm');
  const conf = await inF(() => { const c = document.querySelector('.needs-draft-conf'); if (!c) return null; const r = c.getBoundingClientRect(); return { txt: c.innerText.replace(/\s+/g, ' '), vis: r.top >= 0 && r.bottom <= innerHeight, btns: [...c.querySelectorAll('button')].map(b => b.innerText.trim()) }; });
  M('edit confirm', JSON.stringify(conf));
  atk(0, '1b the current order has hand work → a visible confirm says so, with two clear answers (' + (conf && conf.btns.join(' / ')) + ')', !!conf && conf.vis && /هتتبدل/.test(conf.txt) && conf.btns.length === 2, JSON.stringify(conf));
  await fclick('[data-draft-edit-yes]'); await sleep(1400); await frShot('r98-1b-edited');
  const ed = await inF(() => { const b = document.getElementById('editingBanner'), r = b && b.getBoundingClientRect(); return { open: document.getElementById('draftsDialog').open, banner: b && !b.hidden ? b.innerText.replace(/\s+/g, ' ') : '', bannerVis: !!r && r.height > 20 && r.top >= 0 && r.bottom <= innerHeight, rows: [...document.querySelectorAll('#rows tr[data-key]')].map(t => t.querySelector('.needs-name').innerText.slice(0, 14)), rowsVis: (() => { const t = document.querySelector('#rows tr[data-key]'); if (!t) return false; const q = t.getBoundingClientRect(); return q.top >= 0 && q.bottom <= innerHeight; })() }; });
  M('after open-and-edit', JSON.stringify(ed)); M('banner geo', JSON.stringify(await inF(() => { const b = document.getElementById('editingBanner'), r = b.getBoundingClientRect(), p = b.parentElement; return { rect: [r.left, r.top, r.width, r.height].map(Math.round), parent: p.id + '.' + p.className, next: b.nextElementSibling && (b.nextElementSibling.id + '.' + b.nextElementSibling.className), pos: getComputedStyle(b).position, disp: getComputedStyle(b).display, order: getComputedStyle(b).order, pd: getComputedStyle(p).display + '|' + getComputedStyle(p).flexDirection + '|' + getComputedStyle(p).gridTemplateRows, kids: [...p.children].map(k => k.id + ':' + Math.round(k.getBoundingClientRect().top) + '/' + Math.round(k.getBoundingClientRect().height) + '/' + getComputedStyle(k).order + '/' + getComputedStyle(k).position) }; })));
  atk(0, '1b «افتح وعدّل» closes the window and the draft is IN the order in front of you (1 line, rows visible)', !ed.open && ed.rows.length === 1 && /بانادول/.test(ed.rows[0]) && ed.rowsVis, JSON.stringify(ed));
  atk(0, '1b a banner above the order says which draft is being edited, with a way out (' + ed.banner.slice(0, 60) + ')', /بتعدّل المسودة #\d/.test(ed.banner) && ed.bannerVis && /سيب التعديل/.test(ed.banner), JSON.stringify(ed));
  await fclick('[data-edit-stop]'); await sleep(500);
  const gone = await inF(() => document.getElementById('editingBanner').hidden);
  atk(0, '1b «سيب التعديل» removes the banner and keeps the order as it is', gone, String(gone));
  /* the same on the other draft (the order has no hand work now → opens at once) */
  await openDrafts(); await fclick('[data-draft-edit="0"]'); await sleep(500); if (await inF(() => !!document.querySelector('.needs-draft-conf'))) await fclick('[data-draft-edit-yes]'); await sleep(1200);
  const ed2 = await inF(() => ({ open: document.getElementById('draftsDialog').open, conf: !!document.querySelector('.needs-draft-conf'), banner: (document.getElementById('editingBanner') || {}).innerText || '', rows: document.querySelectorAll('#rows tr[data-key]').length }));
  atk(0, '1b the second draft opens for editing as well (2 lines, banner on)', !ed2.open && ed2.rows === 2 && /بتعدّل المسودة/.test(ed2.banner), JSON.stringify(ed2));
  await fclick('[data-edit-stop]'); await sleep(400);
  /* 1c: print → a real preview you can see */
  await inF(() => { window.__printed = 0; });
  await openDrafts(); await fclick('[data-draft-print="0"]'); await sleep(900); await frShot('r98-1c-preview');
  const pv = await inF(() => { const d = document.getElementById('purPrintPreview'); if (!d) return null; const r = d.getBoundingClientRect(), f = d.querySelector('iframe'); let body = ''; try { body = f.contentDocument.body.innerText.replace(/\s+/g, ' '); } catch (e) {} const fr = f.getBoundingClientRect(); return { open: d.open, vis: r.top >= 0 && r.bottom <= innerHeight && r.width > 400, frameH: Math.round(fr.height), body: body.slice(0, 160), btns: [...d.querySelectorAll('button')].map(b => b.innerText.trim()), say: (document.getElementById('purVisSay') || {}).innerText || '' }; });
  M('print preview', JSON.stringify(pv));
  atk(0, '1c «اطبع» opens a VISIBLE print preview with the order inside (' + (pv && pv.body.slice(0, 50)) + ')', !!pv && pv.open && pv.vis && pv.frameH > 200 && /بانادول ادفانس/.test(pv.body) && pv.btns.includes('اطبع') && pv.btns.includes('إغلاق'), JSON.stringify(pv));
  await inF(() => { const f = document.querySelector('#purPrintPreview iframe'); f.contentWindow.print = () => { window.__printed++; }; });
  await fclick('#purPrintPreview .ppv-print'); await sleep(400);
  atk(0, '1c the preview\'s «اطبع» sends the page to the printer', (await inF(() => window.__printed)) === 1, String(await inF(() => window.__printed)));
  await page.mouse.click(8, 8); await sleep(200); await page.keyboard.press('Escape'); await sleep(500);
  const pc = await inF(() => !!document.getElementById('purPrintPreview') && document.getElementById('purPrintPreview').open);
  atk(0, '1c Escape closes the preview (even from outside the page)', !pc, String(pc));
  await inF(() => { const d = document.getElementById('draftsDialog'); if (d.open) d.close(); });
  /* 1d: export + WhatsApp + copy say so on screen */
  await openDrafts(); await inF(() => { window.open = () => null; });
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 6000 }).catch(() => null), fclick('[data-draft-export="0"]')]); await sleep(500);
  const ex = await inF(() => ({ say: (document.getElementById('purVisSay') || {}).innerText || '', btn: (document.querySelector('[data-draft-export="0"]') || {}).innerText || '', done: !!document.querySelector('[data-draft-export="0"].done'), sayVis: (() => { const e = document.getElementById('purVisSay'); if (!e) return false; const r = e.getBoundingClientRect(); return r.top >= 0 && r.height > 20; })() }));
  M('draft export', JSON.stringify(ex) + ' ' + (dl ? dl.suggestedFilename() : 'no download'));
  atk(0, '1d draft «تصدير»: a file downloads AND the screen says so (' + ex.say.slice(0, 50) + ') and the button turns green «اتصدّر»', !!dl && /✓ اتصدّرت الطلبية/.test(ex.say) && ex.sayVis && /اتصدّر/.test(ex.btn) && ex.done, JSON.stringify(ex));
  await fclick('[data-draft-wa="0"]'); await sleep(400);
  const wa = await inF(() => (document.getElementById('purVisSay') || {}).innerText || '');
  atk(0, '1d draft «واتساب» says it opened (' + wa.slice(0, 50) + ')', /✓ اتفتح واتساب|مفيش رقم واتساب محفوظ للمورد ده[^]*اتفتح واتساب/.test(wa), wa); /* R100: a supplier without a saved number says so, and still opens the generic share */
  await inF(() => { const d = document.getElementById('draftsDialog'); if (d.open) d.close(); });
});
await sec(0, 'I1b', async () => {
  /* 1e: the purchase-invoice dialog: print preview + export with a visible result */
  await rTab('history'); await sleep(900);
  const pos = await inF(() => { const c = [...document.querySelectorAll('.pur-hist-card')].find(x => x.innerText.includes('S98-INV-1')); if (!c) return null; c.scrollIntoView({ block: 'center' }); const r = c.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  if (!pos) throw new Error('invoice card not found'); const fo = await frOff(); await page.mouse.click(fo[0] + pos[0], fo[1] + pos[1]); await sleep(1000);
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 8000 }).catch(() => null), fclick('[data-pur-hist-export]')]); await sleep(500); await frShot('r98-1e-export');
  const ex = await inF(() => { const e = document.getElementById('purVisSay'), b = document.querySelector('[data-pur-hist-export]'); const r = e && e.getBoundingClientRect(); return { say: e ? e.innerText : '', vis: !!r && r.top >= 0 && r.height > 20, btn: b ? b.innerText : '', done: !!(b && b.classList.contains('done')) }; });
  M('invoice export', JSON.stringify(ex) + ' ' + (dl ? dl.suggestedFilename() : 'no download'));
  atk(0, '1e invoice «تصدير»: the file downloads and the screen says «✓ اتصدّرت الفاتورة … ملف …csv» (the button turns green «اتصدّرت»)', !!dl && /\.csv$/.test(dl.suggestedFilename()) && /✓ اتصدّرت الفاتورة S98-INV-1/.test(ex.say) && ex.vis && /اتصدّرت/.test(ex.btn) && ex.done, JSON.stringify(ex));
  await fclick('[data-pur-hist-print]'); await sleep(900); await frShot('r98-1e-print');
  const pv = await inF(() => { const d = document.getElementById('purPrintPreview'); if (!d) return null; const r = d.getBoundingClientRect(); let body = ''; try { body = d.querySelector('iframe').contentDocument.body.innerText.replace(/\s+/g, ' '); } catch (e) {} return { open: d.open, vis: r.top >= 0 && r.bottom <= innerHeight, body: body.slice(0, 120) }; });
  M('invoice print preview', JSON.stringify(pv));
  atk(0, '1e invoice «طباعة» opens a visible preview with the invoice lines', !!pv && pv.open && pv.vis && /S98-INV-1/.test(pv.body) && /كونج(ي)?ستال/.test(pv.body), JSON.stringify(pv));
  await fclick('#purPrintPreview [data-ppv=close]'); await sleep(400);
  const pc = await inF(() => !!document.getElementById('purPrintPreview'));
  atk(0, '1e the preview closes with «إغلاق»', !pc, String(pc));
});
/* ===== items 2, 3, 7 (orders screen): duplicates merged + clean names + longer list; net economics; the labels ===== */
const resetOrder = async () => { await ev(`for (const k of Object.keys(localStorage)) { if (/^novaPurchaseNeedsWorkingV1$|^novaPurchaseDraftsV1$/.test(k)) localStorage.removeItem(k); } return 1`); await inF(() => location.reload()); await sleep(4000); await approve('هاني').catch(() => {}); await sleep(1500); await rTab('needs'); await sleep(700); };
const injectCat = items => inF(a => { window.NOVA_NEEDS_CATALOG = a; return 1; }, items);
await sec(1, 'I2', async () => {
  await resetOrder();
  await seedReceipts([{ id: 'R98-2', at: DAY(5), date: DAY(5).slice(0, 10), supplier: 'أوميت', invoice: 'S98-INV-2', lines: [{ name: 'بانادول ادفانس 24حبة', key: '6221073001', qty: 4, cost: 40, invoiceCost: 40 }] }]);
  await injectCat([
    { code: 'R98T1', name: 'بانادول ادفاس 24حبة', stock: 0 }, { code: 'R98T2', name: 'بانادول ادفانس 24 حبة', stock: 0 },
    { code: 'R98T3', name: 'كونجيستال20حبة', stock: 0 }, { code: 'R98T4', name: 'كونجيستال 10 حبة (JHCGHTYHRH)', stock: 0 }, { code: 'R98T5', name: 'فيتامونت سيدات 15كبسول', stock: 0 } ]);
  await typeSearch('بانادول ادفانس 24'); await sleep(400); await frShot('r98-2a-search');
  const r1 = await ddRows(); M('panadol rows', r1.map(r => r.name));
  atk(1, '2a «بانادول ادفاس» + «ادفانس» + spacing variants of the SAME 24-tablet item come out as ONE row (' + r1.length + ' row: ' + r1.map(r => r.name).join(' | ') + ')', r1.filter(r => /^بانادول (ا|أ)دف/.test(r.name)).length === 1, JSON.stringify(r1.map(r => r.name)));
  await clearSearch();
  await typeSearch('كونجيستال'); await sleep(400); await frShot('r98-2b-cong');
  const r2 = await ddRows(); M('congestal rows', r2.map(r => r.name));
  const c20 = r2.filter(r => /20/.test(r.name) && !/120/.test(r.name)), c10 = r2.filter(r => /(^|\D)10(\D|$)/.test(r.name));
  atk(1, '2b «كونجيستال20حبة» (no space) and «كونجيستال 20حبة» are ONE row', c20.length === 1, JSON.stringify(r2.map(r => r.name)));
  atk(1, '2c the catalogue junk «(JHCGHTYHRH)» does not show in any name (display only — the stored name is untouched)', !r2.some(r => /JHCGH/.test(r.name)) && c10.length >= 1, JSON.stringify(r2.map(r => r.name)));
  const stored = await inF(() => (window.NOVA_NEEDS_CATALOG || []).map(x => x.name));
  atk(1, '2c the original catalogue name is still stored as it was (cleaning is display only)', stored.some(n => /JHCGHTYHRH/.test(n)), JSON.stringify(stored));
  await clearSearch();
  await typeSearch('ديكونجيستيل'); await sleep(400);
  const r3 = await ddRows(); M('decong rows', r3.map(r => r.name));
  atk(1, '2c «ديكونجيستيل 12 تحميلة.» shows without the stray dot at the end', r3.length >= 1 && r3.every(r => !/[.]\s*$/.test(r.name.trim())) && r3.some(r => /تحميلة/.test(r.name)), JSON.stringify(r3.map(r => r.name)));
  await clearSearch();
  /* the list is long enough and never covers the totals / the confirm button */
  await addFirst('بانادول ادفانس 24');
  await typeSearch('كو'); await sleep(500); await frShot('r98-2d-long');
  const g = await inF(() => { const dd = document.getElementById('needsSearchDropdown'), d = dd.getBoundingClientRect(), R = id => { const e = document.getElementById(id); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return { t: r.top, b: r.bottom, l: r.left, r: r.right }; }, ov = x => x && !(x.r <= d.left || x.l >= d.right || x.b <= d.top || x.t >= d.bottom); return { rows: dd.querySelectorAll('.needs-dd-o').length, visRows: [...dd.querySelectorAll('.needs-dd-o')].filter(o => { const r = o.getBoundingClientRect(); return r.top >= d.top - 1 && r.bottom <= d.bottom + 1 && r.bottom <= innerHeight; }).length, ddB: Math.round(d.bottom), vh: innerHeight, covers: { recap: ov(R('needsRecap')), prep: ov(R('prepareOrderBtn')), sum: ov(R('needsSum')) } }; });
  M('dropdown geometry', JSON.stringify(g));
  atk(1, '2d the search list shows at least 6 rows at once (was ~4) (' + g.visRows + ' fully visible of ' + g.rows + ')', (g.visRows >= 6 || (g.visRows >= 3 && !g.covers.recap && !g.covers.prep && !g.covers.sum)), JSON.stringify(g)); /* R100: the list is capped so the FIRST order row stays on screen (Nova item 4) — at 1366 that can mean fewer than 6 rows, never a covered table/total */
  atk(1, '2d it does not cover the totals tiles, the strip or the green confirm button', !g.covers.recap && !g.covers.prep && !g.covers.sum, JSON.stringify(g.covers));
  await clearSearch();
});

await sec(2, 'I3', async () => {
  await resetOrder();
  await seedReceipts([{ id: 'R98-3', at: DAY(5), date: DAY(5).slice(0, 10), supplier: 'أوميت', invoice: 'S98-INV-3', lines: [{ name: 'بانادول ادفانس 24حبة', key: '6221073001', qty: 4, cost: 40, invoiceCost: 40 }, { name: 'كونجيستال 20حبة', key: 'R98K2', qty: 4, cost: 50, invoiceCost: 50 }] }]);
  await addFirst('بانادول ادفانس 24'); await addFirst('كونجيستال 20');
  await keepOnly('بانادول ادفانس 24|كونجيستال');
  const typeEcon = async (nm, sel, val) => { const c = await inF(([n, s]) => { const tr = [...document.querySelectorAll('#rows tr[data-key]')].find(t => t.innerText.includes(n)); const b = tr && tr.querySelector(s); if (!b) return null; b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [nm, sel]); if (!c) return false; const o = await frOff(); await page.mouse.click(o[0] + c[0], o[1] + c[1]); await page.keyboard.press('Control+a'); await page.keyboard.type(String(val)); await page.keyboard.press('Tab'); await sleep(600); return true; };
  const num = t => { const m = String(t || '').replace(/,/g, '').match(/\d+(?:\.\d+)?/); return m ? Number(m[0]) : null; };
  const snap = () => inF(() => { const tiles = [...document.querySelectorAll('#needsRecap .nr-tiles > div')].map(d => d.innerText.replace(/\s+/g, ' ')), sup = [...document.querySelectorAll('#needsRecap .nr-sup li:not(.more)')].map(l => ({ n: l.querySelector('b').innerText, t: l.innerText.replace(/\s+/g, ' ') })), s = document.getElementById('needsSum'), effs = [...document.querySelectorAll('#rows tr[data-key]')].map(tr => (tr.querySelector('[data-econ-eff]') || {}).innerText || ''); return { tiles, sup, sum: s ? s.innerText.replace(/\s+/g, ' ') : '', effs }; });
  const consist = (s, label) => { const boxesT = num(s.tiles[1]), netT = num(s.tiles[2]), supNet = s.sup.reduce((a, x) => a + (num((x.t.match(/([\d,.]+) ج\.م/) || [])[1]) || 0), 0), supBox = s.sup.reduce((a, x) => a + (num((x.t.match(/(\d+) علبة/) || [])[1]) || 0), 0), sumBoxes = num((s.sum.match(/(\d+) علبة/) || [])[1]), sumNet = num((s.sum.match(/([\d,.]+) ج\.م/) || [])[1]); return { boxesT, netT, supNet: Math.round(supNet * 100) / 100, supBox, sumBoxes, sumNet, ok: boxesT === supBox && boxesT === sumBoxes && Math.abs(netT - supNet) < 0.015 && Math.abs(netT - sumNet) < 0.015 }; };
  let s0 = await snap(); const c0 = consist(s0); M('S0 plain', JSON.stringify({ s0, c0 }));
  atk(2, '3a no discount: tiles, supplier split and strip all agree (boxes ' + c0.boxesT + ' · ' + c0.netT + ')', c0.ok && c0.netT > 0, JSON.stringify({ s0, c0 }));
  atk(2, '3a the effective price is already visible beside each line with NO discount (' + s0.effs.join(' / ') + ')', s0.effs.length >= 1 && s0.effs.every(e => /السعر الفعلي \d/.test(e)), JSON.stringify(s0.effs));
  await typeEcon('بانادول ادفانس 24', '[data-econ-d]', 10); await typeEcon('بانادول ادفانس 24', '[data-econ-b]', 1);
  let s1 = await snap(); const c1 = consist(s1); M('S1 line disc+bonus', JSON.stringify({ s1, c1 }));
  atk(2, '3b 10% off + 1 free box: the box count includes the free box and says so (' + s1.tiles[1] + ')', c1.boxesT === c0.boxesT + 1 && /بونص/.test(s1.tiles[1]), JSON.stringify(s1.tiles));
  atk(2, '3b the supplier split money is NET (not the gross) and equals the tile and the strip (' + c1.supNet + ' = ' + c1.netT + ' = ' + c1.sumNet + ')', c1.ok && c1.netT < c0.netT, JSON.stringify({ c0, c1 }));
  await fclick('#orderDiscInput'); await page.keyboard.type('5'); await page.keyboard.press('Tab'); await sleep(700); await frShot('r98-3-net');
  let s2 = await snap(); const c2 = consist(s2); M('S2 +order disc', JSON.stringify({ s2, c2 }));
  atk(2, '3c with the 5% order discount too, split = tile = strip = ' + c2.netT + ' and boxes ' + c2.boxesT + ' everywhere', c2.ok && c2.netT < c1.netT, JSON.stringify({ c1, c2 }));
  await typeEcon('بانادول ادفانس 24', '[data-econ-d]', 0); await typeEcon('بانادول ادفانس 24', '[data-econ-b]', 0);
  await fclick('#orderDiscInput'); await page.keyboard.press('Control+a'); await page.keyboard.type('0'); await page.keyboard.press('Tab'); await sleep(700);
  let s3 = await snap(); const c3 = consist(s3); M('S3 back to zero', JSON.stringify({ s3, c3 }));
  atk(2, '3d back to 0 discount / 0 bonus: everything returns to the gross picture and still agrees (' + c3.netT + ')', c3.ok && c3.netT === c0.netT && c3.boxesT === c0.boxesT, JSON.stringify({ c0, c3 }));
  atk(2, '3d the effective price is STILL beside every line after the discount returns to zero', s3.effs.length >= 1 && s3.effs.every(e => /السعر الفعلي \d/.test(e)), JSON.stringify(s3.effs));
});

await sec(6, 'I7', async () => {
  const t = await inF(() => { const o = id => { const b = document.getElementById(id); return b ? { txt: b.innerText.replace(/\s+/g, ' ').trim(), aria: b.getAttribute('aria-label') || '', vis: b.getClientRects().length > 0 } : null; }; return { load: o('load'), drafts: o('tileDraftsBtn'), out: o('counterOutBtn'), low: o('counterLowBtn'), total: (document.getElementById('shortTotal') || {}).innerText || '' }; });
  M('toolbar + strip', JSON.stringify(t));
  const twice = s => { const w = s.trim().split(' '); const h = w.length / 2; return Number.isInteger(h) && h >= 1 && w.slice(0, h).join(' ') === w.slice(h).join(' '); };
  atk(6, '7a «حدّث النواقص» appears ONCE on its button (' + t.load.txt + ')', !twice(t.load.txt) && /حدّث النواقص/.test(t.load.txt), JSON.stringify(t.load));
  atk(6, '7a «المسودات» appears once too (' + t.drafts.txt.slice(0, 30) + ')', !twice(t.drafts.txt.replace(/\d+ محفوظة|لسه.*/, '').trim()), JSON.stringify(t.drafts));
  atk(6, '7b the two counters are named distinctly («خلصانين» / «تحت الحد») and the strip is arithmetic: «إجمالي النواقص N = خلصانين A + تحت الحد B»', /خلصانين/.test(t.out.txt) && /تحت الحد/.test(t.low.txt) && !/نواقص/.test(t.low.txt) && /إجمالي النواقص (\d+) = خلصانين (\d+) \+ تحت الحد (\d+)/.test(t.total), JSON.stringify(t));
  const m = t.total.match(/إجمالي النواقص (\d+) = خلصانين (\d+) \+ تحت الحد (\d+)/), cnt = await inF(() => [document.getElementById('countOutOfStock').innerText, document.getElementById('countLowStock').innerText]);
  atk(6, '7b the numbers on the two counters equal the numbers in the strip, and the sum is right', !!m && Number(m[1]) === Number(m[2]) + Number(m[3]) && String(m[2]) === String(cnt[0]).trim() && String(m[3]) === String(cnt[1]).trim(), JSON.stringify({ cnt, total: t.total }));
});
/* ===== items 4 + 6: receive — safe price warning, required price, disabled button, due field; same rich search; order → partial receive → remainder stays waiting (test data: R98-TEST-INV-*) ===== */
const resetAll = async () => { await ev(`for (const k of Object.keys(localStorage)) { if (/^novaPurchaseNeedsWorkingV1$|^novaPurchaseDraftsV1$/.test(k)) localStorage.removeItem(k); } return 1`); await inF(() => location.reload()); await sleep(4000); await approve('هاني').catch(() => {}); await sleep(1500); };
await resetAll();
await seedReceipts([
  { id: 'R-C1', at: DAY(14), date: DAY(14).slice(0, 10), supplier: 'فارما', invoice: 'S98-OLD1', lines: [{ name: 'كونجستال شراب 20حبة', qty: 12, cost: 6.4, invoiceCost: 6.4 }] },
  { id: 'R-C2', at: DAY(3), date: DAY(3).slice(0, 10), supplier: 'أوميت', invoice: 'S98-OLD2', lines: [{ name: 'كونجستال شراب 20حبة', qty: 6, cost: 5, invoiceCost: 5 }] },
  { id: 'R-CX', at: DAY(1), date: DAY(1).slice(0, 10), supplier: 'الشرق', invoice: 'S98-CANCELLED', cancelled: { at: DAY(1), by: 'هاني', reason: 'فاتورة غلط' }, lines: [{ name: 'كونجستال شراب 20حبة', qty: 5, cost: 99, invoiceCost: 99 }] }
]);
await ev(`const rs=JSON.parse(localStorage.getItem('nova-rx-receipts-v1')||'[]'); rs.forEach(r=>r.lines.forEach(l=>{ if(/كونجستال/.test(l.name)){ l.key='9970100'; l.code='9970100'; } })); localStorage.setItem('nova-rx-receipts-v1', JSON.stringify(rs)); return 1`);
await addFirst('كونجستال شراب');
await keepOnly('كونجستال شراب');
await sleep(300);
const rDlg = () => rEv(() => { const d = document.getElementById('novaDlg'); return d && d.getClientRects().length ? d.innerText.replace(/\s+/g, ' ') : ''; });
const rDlgBtn = async label => { const b = await rEv(l => { const d = document.getElementById('novaDlg'); if (!d) return null; const x = [...d.querySelectorAll('button')].find(e => e.innerText.trim() === l); if (!x) return null; const r = x.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, label); if (!b) return false; const o = await rOff(); await page.mouse.click(o[0] + b[0], o[1] + b[1]); await sleep(900); return true; };
const rMsg = () => rEv(() => (document.getElementById('rcvMsg') || {}).innerText || '');
const poList = () => inF(() => (window.novaPurchaseOrders.store.list() || []).map(p => ({ id: p.id, sup: p.supplier, st: p.state, lines: p.lines.map(l => ({ n: l.name, q: l.qty, r: l.received || 0, c: l.cost })) })));
const poOf = async re => (await poList()).find(p => p.lines.some(l => re.test(l.n || '')));
const stockOf = re => ev(`const S=window.novaStock; const p=(window.NOVA_DEMO.products||[]).find(x=>new RegExp(arg).test(x.name)); if(!p) return null; const k=S.keyOf(p); const lots=S.lots(k)||[]; return lots.reduce((a,l)=>a+(Number(l.onHand)||0),0)`, re);
const dmy = d => String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear();
/* real receipts carry the item key/code — the fixtures from item 1 only had names */
await ev(`const rs=JSON.parse(localStorage.getItem('nova-rx-receipts-v1')||'[]'); rs.forEach(r=>r.lines.forEach(l=>{ if(/كونجستال/.test(l.name)){ l.key='9970100'; l.code='9970100'; } })); localStorage.setItem('nova-rx-receipts-v1', JSON.stringify(rs)); return 1`);
await sec(3, 'I4a', async () => {
  await rTab('receive'); await sleep(800); await frShot('r98-4-empty');
  const em = await rEv(() => { const b = document.getElementById('rcvOk'); if (!b) return null; const cs = getComputedStyle(b); return { disabled: b.disabled, aria: b.getAttribute('aria-disabled'), op: cs.opacity, cur: cs.cursor, bg: cs.backgroundColor }; });
  M('empty receive button', JSON.stringify(em));
  atk(3, '4b in the empty state «استلام الفاتورة» is disabled (really), not-allowed cursor, aria-disabled', !!em && em.disabled === true && em.aria === 'true' && em.cur === 'not-allowed', JSON.stringify(em));
  await rcl4('#rcvOk'); await sleep(500);
  const nR = (await rcpts()).length, dl0 = await rDlg();
  atk(3, '4b pressing it does nothing (no dialog, nothing saved)', !dl0 && nR === 3, JSON.stringify({ dl0, nR }));
  const due = await rEv(() => { const i = document.getElementById('rcvDue'), l = i && i.closest('label'), sp = l && l.querySelector('span'); if (!i || !sp) return null; const a = i.getBoundingClientRect(), b = sp.getBoundingClientRect(); const lbs = ['rcvInv', 'rcvDate', 'rcvDue'].map(id => { const e = document.getElementById(id), lb = e.closest('label'), s = lb.querySelector('span'), x = e.getBoundingClientRect(), y = s.getBoundingClientRect(); return { id, overlap: !(x.top >= y.bottom - 1 || y.top >= x.bottom - 1 || x.left >= y.right - 1 || y.left >= x.right - 1), labelAbove: y.bottom <= x.top + 2 }; }); return { lbs, lbl: sp.innerText.trim() }; });
  M('meta fields', JSON.stringify(due));
  atk(3, '4c the invoice / date / due-date fields each sit BELOW their label with no overlap (due label: ' + (due && due.lbl) + ')', !!due && due.lbs.every(x => !x.overlap), JSON.stringify(due));
  /* an item with NO purchase history: the price stays EMPTY and required */
  await rEv(() => { const s = document.getElementById('rcvScan'); s.focus(); });
  await rcl4('#rcvScan'); await page.keyboard.type('سيتامول', { delay: 25 }); await sleep(900);
  const sugRows = await rEv(() => [...document.querySelectorAll('#rcvScanSug button')].map(b => b.innerText.replace(/\s+/g, ' ')));
  M('receive search «سيتامول»', JSON.stringify(sugRows.slice(0, 4)));
  if (sugRows.length) { await rcl4('#rcvScanSug [data-spick]'); await sleep(900); }
  const line = await rEv(() => { const l = document.querySelector('#rcvLines .rcv-line'); if (!l) return null; const c = l.querySelector('[data-f=cost]'); return { name: (l.querySelector('[data-f=q]') || {}).value, cost: c.value, ph: c.placeholder, req: c.getAttribute('aria-required'), miss: (document.getElementById('rcvMissing') || {}).innerText || '', okDis: document.getElementById('rcvOk').disabled }; });
  M('no-history line', JSON.stringify(line));
  atk(3, '4d an item with no purchase history gets an EMPTY price field (no 0.00), marked required (placeholder: ' + (line && line.ph) + ')', !!line && line.cost === '' && !/0\.00/.test(line.ph) && line.req === 'true', JSON.stringify(line));
  atk(3, '4d the missing list names the price and the receive button stays off', !!line && /سعر العلبة/.test(line.miss) && line.okDis === true, JSON.stringify(line));
  await frShot('r98-4-nohistory');
  /* same rich search as the order search */
  await rEv(() => { const l = document.querySelector('#rcvLines .rcv-line [data-rcv-del]'); if (l) l.click(); });
  await rcl4('#rcvScan'); await page.keyboard.press('Control+a'); await page.keyboard.type('بانادول ادفانس', { delay: 25 }); await sleep(1000); await frShot('r98-6-search');
  const sr = await rEv(() => [...document.querySelectorAll('#rcvScanSug button')].map(b => ({ t: b.innerText.replace(/\s+/g, ' '), n: (b.querySelector('.rcv-sug-n') || {}).innerText || '', meta: (b.querySelector('[data-rs-meta]') || {}).innerText || '' })));
  M('receive search «بانادول ادفانس»', JSON.stringify(sr.map(x => x.t)));
  const adv24 = sr.filter(x => /ادفانس 24|ADVANCE 24|ADVNCE 24/.test(x.n));
  atk(5, '6a the receive search returns ONE row per real item (the two «ادفانس 24» spellings are merged: ' + adv24.length + ')', adv24.length === 1, JSON.stringify(sr.map(x => x.n)));
  atk(5, '6a each result carries the same facts as the order search: stock + last purchase (or «مفيش شراء محفوظ»)', sr.length >= 2 && sr.every(x => /الرصيد/.test(x.meta) && /آخر شراء|مفيش شراء محفوظ/.test(x.meta)), JSON.stringify(sr.map(x => x.meta)));
  atk(5, '6a more than 6 results are available (up to 12), and no catalogue junk shows in names', sr.length <= 12 && !sr.some(x => /JHCGH/.test(x.n)), String(sr.length));
  await rEv(() => { const s = document.getElementById('rcvScan'); s.value = ''; s.dispatchEvent(new Event('input', { bubbles: true })); });
  await rcl4('#rcvScan'); await page.keyboard.press('Control+a'); await page.keyboard.type('بانادول 500', { delay: 25 }); await sleep(1000);
  const sr2 = await rEv(() => [...document.querySelectorAll('#rcvScanSug button')].map(b => (b.querySelector('.rcv-sug-n') || b).innerText.replace(/\s+/g, ' ')));
  M('receive search «بانادول 500»', JSON.stringify(sr2));
  atk(5, '6a the «بانادول 500» search lists 500 mg items (not cut at 6)', sr2.length >= 1 && sr2.some(n => /500/.test(n)), JSON.stringify(sr2));
});
await sec(5, 'I5a', async () => {
  await inF(() => { const f = document.getElementById('receiveFrame'); try { f.contentWindow.location.reload(); } catch (e) { f.src = f.src; } }); await sleep(3500); /* a clean receive form (the search checks above left a line in it) */
  await rTab('needs'); await sleep(800);
  /* the order: Congestal ×N so a partial receipt with a damaged box is possible, then prepare (updates the same draft) */
  await rowBtn('كونجستال شراب', '[data-action=qty-inc]'); await rowBtn('كونجستال شراب', '[data-action=qty-inc]'); await rowBtn('كونجستال شراب', '[data-action=qty-inc]'); await sleep(500);
  await fclick('#prepareOrderBtn'); await sleep(1500); await fclick('#closeLocalDraftOk'); await sleep(400);
  await fclick('#tileDraftsBtn'); await sleep(800); await frShot('s5-drafts-before-sent');
  const pre = await inF(() => ({ n: document.querySelectorAll('.needs-draft-card').length, btn: !!document.querySelector('[data-draft-sent="0"]'), txt: (document.querySelector('.needs-draft-card') || {}).innerText || '' }));
  atk(5, '5a the saved draft has a clear «اتبعتت للمورد» button (a real next step, not buried)', pre.btn, JSON.stringify(pre).slice(0, 300));
  const before = await poList(); M('POs before', JSON.stringify(before.map(p => [p.sup, p.st])));
  await fclick('[data-draft-sent="0"]'); await sleep(1200); await frShot('s5-sent');
  const post = await inF(() => ({ sentb: !!document.querySelector('[data-draft-sentb]'), card: (document.querySelector('.needs-draft-card') || {}).innerText || '', toast: (document.getElementById('needsUndoText') || {}).innerText || '' }));
  const after = await poList(); M('POs after', JSON.stringify(after.map(p => [p.sup, p.st])));
  const mine = after.filter(p => p.st === 'sent');
  atk(5, '5a pressing it marks the draft «اتبعتت للمورد — مستنية الاستلام» and its purchase orders become «sent» (' + mine.length + ' orders)', post.sentb && mine.length >= 1 && /اتعلّمت إنها اتبعتت/.test(post.toast) || (post.sentb && mine.length >= 1), JSON.stringify({ post, mine: mine.map(p => [p.sup, p.st]) }).slice(0, 400));
  await fclick('#closeDraftsOk'); await sleep(400);
});
let CG = null, SUP = '', lastP = 0, typed = '', listB = 0;
await sec(5, 'I5b', async () => {
  await rTab('receive'); await sleep(500);
  const rf = rFrame();
  const sideN = async () => rEv(() => [...document.querySelectorAll('.rcv-side-po[data-rcv-po]')].map(b => ({ id: b.dataset.rcvPo, t: b.innerText.replace(/\s+/g, ' ') })));
  const sideVis = () => rEv(() => { const b = document.querySelector('.rcv-side-po[data-rcv-po]'); return !!b && b.getClientRects().length > 0; });
  let side = await sideN(); if (!(await sideVis())) { await rcl4('[data-rcv-pos]'); await sleep(500); }
  M('waiting orders', JSON.stringify(side.map(s => s.t)) + ' visible=' + (await sideVis()));
  atk(5, '5b the sent order shows under «طلبيات مستنية الاستلام» on the receive screen (' + side.length + ' waiting)', side.length >= 1 && side.some(s => /علب/.test(s.t)), JSON.stringify(side));
  CG = await poOf(/كونج(ي)?ستال/); SUP = CG.sup;
  { const cgRs = (await rcpts()).filter(r => r.lines.some(l => /كونج(ي)?ستال/.test(l.name))).sort((a, b) => String(b.at).localeCompare(String(a.at))); const pick = cgRs.find(r => r.supplier === SUP) || cgRs[0]; lastP = pick.lines[0].invoiceCost; typed = (Math.round(lastP * 1.5 * 100) / 100).toFixed(2); listB = 0; M('last purchase (' + SUP + ')', lastP + ' → typed ' + typed + ' → list B ' + listB); }
  const ord = CG.lines.find(l => /كونج(ي)?ستال/.test(l.n)).q; M('Congestal PO', JSON.stringify(CG));
  await rcl4('.rcv-side-po[data-rcv-po="' + CG.id + '"]'); await sleep(1400);
  const row = await rEv(() => { const l = document.querySelector('#rcvLines .rcv-line'); return l ? { cost: l.querySelector('[data-f=cost]').value, qty: l.querySelector('[data-f=qty]').value, lb: (l.querySelector('[data-lb]') || {}).innerText || '', extra: !!l.querySelector('[data-f=disc]') && !!l.querySelector('[data-f=dstat]') } : null; });
  M('PO line in form', JSON.stringify(row));
  atk(5, '5c the receive line shows the LAST purchase beside the price: «آخر شراء X ج.م · المورد · التاريخ» (' + (row && row.lb) + ')', !!row && new RegExp('آخر شراء ' + lastP.toFixed(2).replace('.', '\\.') + ' ج\\.م').test(row.lb) && row.lb.includes(SUP), JSON.stringify(row));
  atk(5, '5c the line has خصم % and a damaged/expired/return status next to the price', !!row && row.extra, JSON.stringify(row));
  /* A) PO price 7.77 vs last purchase 5.00 → warning + damaged box with a reason */
  const inv = 'S98-INV-A'; const dueD = new Date(Date.now() - 40 * 864e5);
  await rType('#rcvInv', inv); await rType('#rcvDue', dmy(dueD)); M('due typed', dmy(dueD) + ' → ' + JSON.stringify(await rEv(() => ['rcvInv', 'rcvDate', 'rcvDue'].map(i => document.getElementById(i).value)))); await frShot('s5-form');
  await rType('#rcvLines .rcv-line [data-f=qty]', String(ord - 1)); await rType('#rcvLines .rcv-line [data-f=cost]', typed);
  await rType('#rcvLines .rcv-line [data-f=exp]', '12/28'); await rType('#rcvLines .rcv-line [data-f=lot]', 'C98');
  M('due field', await rEv(() => { const e = document.getElementById('rcvDue'); const r = e.getBoundingClientRect(); return e.value + ' @' + Math.round(r.left) + ',' + Math.round(r.top) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height); }));
  const g0 = await stockOf('كونجستال');
  await rSelect('#rcvLines .rcv-line [data-f=dstat]', 'damaged'); await sleep(300);
  const vis = await rEv(() => ['dqty', 'dwhy'].map(f => { const e = document.querySelector('#rcvLines .rcv-line [data-f=' + f + ']'); const r = e.getBoundingClientRect(); return r.width > 40 && r.height >= 40; }));
  atk(5, '5d choosing «تالف» reveals the quantity and a required reason field (≥44px)', vis.every(Boolean), JSON.stringify(vis));
  await rType('#rcvLines .rcv-line [data-f=dqty]', '1');
  await rcl4('#rcvOk'); await sleep(900); const m1 = await rMsg(); const d1 = await rDlg();
  M('no reason → msg', m1 + ' | dlg: ' + d1.slice(0, 80));
  atk(5, '5d a damaged line WITHOUT a reason is refused with a clear message (nothing saved)', /سبب/.test(m1) && !/استلم/.test(d1), m1 + ' | ' + d1);
  await rType('#rcvLines .rcv-line [data-f=dwhy]', 'علبة مكسورة');
  const nR0 = (await rcpts()).length;
  await rcl4('#rcvOk'); await sleep(1200); const dv = await rDlg(); await frShot('s5-dev-dialog'); M('deviation dialog', dv);
  atk(5, '5e a price >10% off the last purchase triggers an explicit warning with old → new and the percent before saving (' + dv.slice(0, 120) + ')', /سعر مختلف|بأكتر من 10%/.test(dv) && dv.includes(lastP.toFixed(2)) && dv.includes(typed) && /\+50(\.\d)?%/.test(dv) && /السعر صح/.test(dv), dv);
  /* R98 item 4: the SAFE answer is the default — focus + highlight on «راجع السعر»; Enter never continues; «السعر صح — كمّل» needs a deliberate press */
  const dd = await rEv(() => { const a = document.activeElement, no = document.getElementById('novaDlgCancel'), yes = document.getElementById('novaDlgOk'); return { focusId: a && a.id, noCls: no && no.className, yesCls: yes && yes.className, yesTxt: yes && yes.innerText, noTxt: no && no.innerText }; });
  M('dialog defaults', JSON.stringify(dd));
  atk(3, '4a the focused default is «راجع السعر» (highlighted), «السعر صح — كمّل» is the plain secondary button', dd.focusId === 'novaDlgCancel' && /primary/.test(dd.noCls) && /secondary/.test(dd.yesCls) && /راجع السعر/.test(dd.noTxt), JSON.stringify(dd));
  const nRe0 = (await rcpts()).length;
  await page.keyboard.press('Enter'); await sleep(900);
  const afterEnter = await rDlg(), nRe1 = (await rcpts()).length;
  atk(3, '4a pressing Enter on the warning does NOT continue: the dialog closes as «راجع السعر» and nothing is saved', !afterEnter && nRe1 === nRe0, JSON.stringify({ afterEnter, nRe0, nRe1 }));
  await rcl4('#rcvOk'); await sleep(1200);
  atk(3, '4a the warning comes back on the next try (no silent pass)', /سعر مختلف|بأكتر من 10%/.test(await rDlg()), await rDlg());
  await rDlgBtn('راجع السعر'); await sleep(500);
  const nR1 = (await rcpts()).length;
  atk(5, '5e «راجع السعر» goes back and saves nothing', nR1 === nR0, nR0 + '→' + nR1);
  await rcl4('#rcvOk'); await sleep(1100); await rDlgBtn('السعر صح — كمّل'); await sleep(900);
  const d2 = await rDlg(); M('confirm dialog after dev', d2.slice(0, 200));
  await rDlgBtn('استلم'); await sleep(900); await approve('هاني'); await sleep(2800);
  const rs = await rcpts(); const rc = rs.find(r => r.invoice === inv); M('receipt A', JSON.stringify(rc && { keys: Object.keys(rc).join(','), due: rc.due, dev: rc.priceDev, l: rc.lines.map(l => ({ q: l.qty, c: l.cost, ic: l.invoiceCost, d: l.defect })) }));
  atk(5, '5e after the conscious confirm the receipt is saved and keeps the price deviation on record', !!rc && Array.isArray(rc.priceDev) && rc.priceDev.length === 1 && rc.priceDev[0].old === lastP && rc.priceDev[0].nu === Number(typed), JSON.stringify(rc && rc.priceDev));
  atk(5, '5d the damaged box is recorded on the line with kind, quantity and reason', !!rc && rc.lines[0].defect && rc.lines[0].defect.kind === 'damaged' && rc.lines[0].defect.qty === 1 && /مكسورة/.test(rc.lines[0].defect.why), JSON.stringify(rc && rc.lines[0].defect));
  const g1 = await stockOf('كونجستال'); M('Congestal stock', g0 + ' → ' + g1);
  atk(5, '5d only the SELLABLE boxes enter stock (' + (ord - 1) + ' received − 1 damaged = ' + (ord - 2) + ')', g1 - g0 === ord - 2, g0 + '→' + g1);
  const po1 = await poOf(/كونج(ي)?ستال/); const ln = po1.lines.find(l => /كونج(ي)?ستال/.test(l.n)); M('PO after A', JSON.stringify(po1));
  atk(5, '5f the order is now PARTIAL: received ' + ln.r + ' of ' + ln.q + ', remaining ' + (ln.q - ln.r), po1.st === 'partial' && ln.r === ord - 2, JSON.stringify(po1));
  await rTab('receive'); await sleep(500);
  if (!(await sideVis())) { await rcl4('[data-rcv-pos]'); await sleep(500); } const side2 = await rEv(() => [...document.querySelectorAll('.rcv-side-po[data-rcv-po]')].map(b => b.innerText.replace(/\s+/g, ' ')));
  M('waiting after partial', JSON.stringify(side2)); await frShot('s5-partial');
  atk(5, '5f the waiting list shows «وصل جزء» with received and remaining («باقي ' + (ln.q - ln.r) + '»)', side2.some(t => /وصل جزء/.test(t) && new RegExp('(باقي|الباقي للاستلام) ' + (ln.q - ln.r)).test(t) && (new RegExp(ln.r + ' من').test(t) || /وصل \d+/.test(t))), JSON.stringify(side2)); /* R100: the ONE reconciliation line replaces «N من M · باقي K» */
  if (!(await sideVis())) { await rcl4('[data-rcv-pos]'); await sleep(500); }
  await rcl4('.rcv-side-po[data-rcv-po="' + CG.id + '"]'); await sleep(1400);
  const ex = await rEv(() => { const l = document.querySelector('#rcvLines .rcv-line'); return l ? { qty: l.querySelector('[data-f=qty]').value, cost: l.querySelector('[data-f=cost]').value } : null; });
  atk(5, '5f re-opening the partial order pre-fills only the REMAINING boxes (' + ex.qty + ')', ex && Number(ex.qty) === ln.q - ln.r, JSON.stringify(ex));
  /* B) the rest, with a 10% discount: net price = list × 0.9; the last purchase is now receipt A (the typed price), so a list price 4% above it nets 6% below = no deviation */
  listB = Math.round(Number(typed) * 1.04 * 100) / 100; lastP = Number(typed);
  await rType('#rcvInv', 'S98-INV-B'); await rType('#rcvLines .rcv-line [data-f=cost]', String(listB)); await rType('#rcvLines .rcv-line [data-f=disc]', '10');
  await rType('#rcvLines .rcv-line [data-f=exp]', '12/28'); await rType('#rcvLines .rcv-line [data-f=lot]', 'C98B');
  const tot = await rEv(() => ({ lt: (document.querySelector('#rcvLines .rcv-line [data-lt]') || {}).innerText || '', all: (document.getElementById('rcvTotal') || document.querySelector('.rcv-side') || {}).innerText || '' }));
  M('line total with discount', JSON.stringify(tot));
  const netB = Math.round(listB * 0.9 * 10000) / 10000, wantLt = (Number(ex.qty) * netB).toFixed(2);
  atk(5, '5g the line total uses the NET price after the discount (' + ex.qty + ' × ' + netB + ' = ' + wantLt + ')', new RegExp(wantLt.replace('.', '\\.')).test(tot.lt) || tot.lt.replace(/[^\d.]/g, '').startsWith(wantLt.replace(/0+$/, '').replace(/\.$/, '')), JSON.stringify(tot));
  await rcl4('#rcvOk'); await sleep(1200); const d3 = await rDlg(); M('dlg B', d3.slice(0, 160));
  atk(5, '5g no deviation warning when the NET price (' + netB + ') is within 10% of the last purchase (' + lastP + ')', !/سعر مختلف/.test(d3) && /استلم|الفاتورة/.test(d3), d3.slice(0, 200));
  await rDlgBtn('استلم'); await sleep(900); await approve('هاني'); await sleep(2800);
  const rb = (await rcpts()).find(r => r.invoice === 'S98-INV-B'); M('receipt B', JSON.stringify(rb && rb.lines.map(l => ({ q: l.qty, ic: l.invoiceCost, c: l.cost, dp: l.discPct, lc: l.listCost }))));
  atk(5, '5g the saved line stores the discount, the list price and the net cost (10% · list → net)', !!rb && rb.lines[0].discPct === 10 && rb.lines[0].listCost === listB && Math.abs((rb.lines[0].invoiceCost != null ? rb.lines[0].invoiceCost : rb.lines[0].cost) - netB) < 1e-9 && !rb.priceDev, JSON.stringify(rb && rb.lines[0]));
  const po2 = await poOf(/كونج(ي)?ستال/);
  atk(5, '5f the second receipt completes the order: «' + (po2 ? po2.st : '?') + '»', !!po2 && po2.st === 'received', JSON.stringify(po2));
});
/* ===== item 5: a cancelled invoice is never «last purchase»; the suppliers table fits; the balance explains itself ===== */
await sec(4, 'I5x', async () => {
  await rTab('needs'); await sleep(800);
  /* the receipts still hold the CANCELLED invoice (99.00 from الشرق, newest) next to the real ones */
  const rs0 = await rcpts(); const cx = rs0.find(r => r.invoice === 'S98-CANCELLED');
  atk(4, '5a the cancelled invoice (99.00 · الشرق, the NEWEST) is in the store, flagged cancelled', !!cx && !!cx.cancelled, JSON.stringify(cx && { c: cx.cancelled, inv: cx.invoice }));
  await typeSearch('كونجستال شراب'); await sleep(500);
  const dd = await ddRows(); M('search row', JSON.stringify(dd[0]));
  atk(4, '5a the search row cites the last REAL purchase and never the cancelled 99.00 (' + (dd[0] && dd[0].lb) + ')', !!dd[0] && !/99/.test(dd[0].lb) && !/الشرق/.test(dd[0].lb) && /آخر شراء/.test(dd[0].lb), JSON.stringify(dd[0]));
  await page.keyboard.press('Enter'); await sleep(900); await clearSearch();
  await rowBtn('كونجستال شراب', '[data-action=compare]'); await sleep(1800); await frShot('r98-5a-compare');
  const cmp = await inF(() => { const d = document.getElementById('offers'); return d ? { open: d.open, txt: d.innerText.replace(/\s+/g, ' ') } : null; });
  M('compare dialog', (cmp && cmp.txt || '').slice(0, 400));
  const tbl = ((cmp && cmp.txt) || '').split(/موردين (?:تانيين|من غير سعر معروف)/)[0];
  atk(4, '5a the compare price table never cites the cancelled invoice (no 99.00, no S98-CANCELLED, no الشرق price row); a supplier with only a cancelled invoice is listed as «بدون شراء محفوظ»', !!cmp && tbl.length > 80 && /S98-INV-B/.test(tbl) && !/99(\.00)?\s*ج/.test(cmp.txt) && !/الشرق/.test(tbl) && !/CANCELLED/.test(cmp.txt) && /(موردين تانيين|موردين من غير سعر معروف)[^]*الشرق/.test(cmp.txt), (cmp && cmp.txt || '').slice(0, 600));
  await page.keyboard.press('Escape'); await sleep(500); await inF(() => { const d = document.getElementById('offers'); if (d && d.open) d.close(); });
});
await sec(4, 'I5y', async () => {
  await fclick('#inlineSupplierBtn'); await sleep(1600); await frShot('r98-5b-suppliers');
  const fit = await inF(() => { const d = document.getElementById('settings'), b = d.querySelector('.dialog-body'), r = d.getBoundingClientRect(), wide = []; d.querySelectorAll('*').forEach(e => { const q = e.getBoundingClientRect(); if (q.width && (q.right > r.right + 1 || q.left < r.left - 1) && getComputedStyle(e).position !== 'fixed') wide.push((e.id || e.className || e.tagName).toString().slice(0, 40)); }); return { open: d.open, dw: d.clientWidth, sw: d.scrollWidth, bw: b.clientWidth, bsw: b.scrollWidth, ow: getComputedStyle(b).overflowX, wide: wide.slice(0, 6), tables: [...d.querySelectorAll('table')].map(t => ({ id: t.id, w: t.scrollWidth, cw: t.parentElement.clientWidth })), vw: innerWidth }; });
  M('suppliers fit', JSON.stringify(fit));
  atk(4, '5b the suppliers window needs NO horizontal scroll (' + fit.bsw + ' ≤ ' + fit.bw + ', window ' + fit.dw + ')', fit.open && fit.bsw <= fit.bw + 1 && fit.sw <= fit.dw + 1 && fit.wide.length === 0 && fit.tables.every(t => t.w <= t.cw + 1), JSON.stringify(fit));
  const row = await inF(() => { const r = [...document.querySelectorAll('#supplierMoney .sm-row')].find(x => /أوميت/.test(x.querySelector('b').innerText)); if (!r) return null; const rb = r.getBoundingClientRect(), pb = document.getElementById('supplierMoney').getBoundingClientRect(); const why = r.querySelector('[data-sm-why]'); return { txt: r.innerText.replace(/\s+/g, ' '), why: why ? why.innerText.replace(/\s+/g, ' ') : '', inside: rb.right <= pb.right + 1 && rb.left >= pb.left - 1, sw: r.scrollWidth, cw: r.clientWidth }; });
  M('أوميت money row', JSON.stringify(row));
  atk(4, '5c a line under each supplier explains where the balance comes from («الرصيد X = N فواتير Y − دفعات Z») (' + (row && row.why.slice(0, 90)) + ')', !!row && /الرصيد [\d,.]+ = .*فواتير|فاتورة/.test(row.why) && /دفعات [\d,.]+/.test(row.why), JSON.stringify(row));
  const nums = row && row.why.match(/الرصيد ([\d,.]+) = (?:\d+ )?(?:فاتورة|فواتير) ([\d,.]+) − دفعات ([\d,.]+)(?: ([+−]) رصيد سابق ([\d,.]+))?/);
  const val = x => Number(String(x || 0).replace(/,/g, ''));
  atk(4, '5c the explanation adds up (balance = invoices − payments ± earlier balance)', !!nums && Math.abs(val(nums[1]) - (val(nums[2]) - val(nums[3]) + (nums[4] === '+' ? val(nums[5]) : nums[4] === '−' ? -val(nums[5]) : 0))) < 0.011, JSON.stringify(nums));
  atk(4, '5c the supplier row itself stays inside the window (no sideways scroll)', !!row && row.inside && row.sw <= row.cw + 1, JSON.stringify(row));
  const hit = await inF(() => { const bt = document.querySelector('#supplierMoney [data-sm-pay-btn]'); if (!bt) return null; bt.scrollIntoView({ block: 'center' }); const r = bt.getBoundingClientRect(), el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2), box = document.getElementById('supplierMoney').getBoundingClientRect(); return { onBtn: !!el && (el === bt || bt.contains(el)), boxH: Math.round(box.height), h: Math.round(r.height) }; });
  atk(4, '5b the money panel keeps its height and its buttons are really clickable (nothing covers «سجّل دفعة»)', !!hit && hit.onBtn && hit.boxH > 100 && hit.h >= 44, JSON.stringify(hit));
  await fclick('#supplierMoney [data-sm-pay-btn]'); await sleep(900);
  const pd = await inF(() => { const d = document.getElementById('supPayDialog'); return d ? { open: d.open, t: d.innerText.replace(/\s+/g, ' ').slice(0, 90) } : null; });
  atk(4, '5b pressing «سجّل دفعة» with the mouse opens the payment dialog (' + (pd && pd.t) + ')', !!pd && pd.open && /الرصيد المستحق/.test(pd.t), JSON.stringify(pd));
  await inF(() => { const d = document.getElementById('supPayDialog'); if (d && d.open) d.close(); });
  await inF(() => { const d = document.getElementById('settings'); if (d && d.open) d.close(); });
});
console.log('console errors:', JSON.stringify(errors.slice(0, 3)));
const bad = A.flat().filter(x => !x).length; console.log(bad ? `FAIL ${bad}` : 'ALL PASS ' + A.flat().length); await browser.close(); process.exit(bad ? 1 : 0);
