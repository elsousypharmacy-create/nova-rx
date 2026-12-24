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
/* ===== R99 item 1 + 5: cancelled trust, test-record names, price source labels (order screen) ===== */
const SNAP = [
  { code: '99900001', namear: 'كونجيستال 10 حبة (JHCGHTYHRH)', nameen: 'JHCGHTYHRH', price: 6.5, stock: 10 },
  { code: '99900002', namear: 'ديكونجيستيل 12 تحميلة.', nameen: 'DECONGESTYL', price: 18, stock: 7 },
  { code: '99900003', namear: 'باراسبيمول 20 قرص', nameen: 'PARACPIMOL', price: 12, stock: 40 },
  { code: '99900004', namear: 'باراكبيمول 20 قرص', nameen: 'PARACPIMOL', price: 12, stock: 27 }
];
await sec(0, 'C1-seed', async () => {
  await rTab('needs'); await sleep(800);
  const T0 = Date.now();
  await seedReceipts([
    { id: 'S99-A', at: DAY(20), date: DAY(20).slice(0, 10), supplier: 'مورد النور', invoice: 'S99-OLD-1', lines: [{ name: 'كونجيستال 10 حبة (JHCGHTYHRH)', key: '30002322', code: '30002322', qty: 6, cost: 6, invoiceCost: 6 }] },
    { id: 'S99-B', at: DAY(1), date: DAY(1).slice(0, 10), supplier: 'مورد الشرق', invoice: 'S99-CX-1', cancelled: { at: DAY(0), by: 'اختبار', ap: 'اختبار', reason: 'فاتورة غلط' }, lines: [{ name: 'كونجيستال 10 حبة (JHCGHTYHRH)', key: '30002322', code: '30002322', qty: 6, cost: 4, invoiceCost: 4 }] },
    { id: 'S99-C', at: DAY(3), date: DAY(3).slice(0, 10), supplier: 'أوميت', invoice: 'R90-CANCEL-1', lines: [{ name: 'كونجيستال 10 حبة (JHCGHTYHRH)', key: '30002322', code: '30002322', qty: 2, cost: 5, invoiceCost: 5 }] },
    { id: 'S103-OM', at: DAY(4), date: DAY(4).slice(0, 10), supplier: 'أوميت', invoice: 'INV-OM-1', lines: [{ name: 'كونجيستال 10 حبة (JHCGHTYHRH)', key: '30002322', code: '30002322', qty: 2, cost: 5, invoiceCost: 5 }] }
  ]);
  await inF(([t0]) => { const AC = window.NovaSupplierAccounts.createSupplierAccounts(localStorage, 'nova.supplierAccounts'); const raw = JSON.parse(localStorage.getItem('nova.supplierAccounts') || 'null') || { suppliers: {} };
    const sid = Object.keys(raw.suppliers || {}).find(k => /أوميت/.test((raw.suppliers[k] || {}).name || '')) || 'r99-omit'; if (!raw.suppliers[sid]) AC.setSupplier(sid, { name: 'أوميت', termDays: 30 });
    AC.addInvoice({ id: 'S99-C', supplierId: sid, amount: 10, at: t0 - 3 * 864e5, ref: 'R90-CANCEL-1' });
    AC.addInvoice({ id: 'S99-B', supplierId: sid, amount: 24, at: t0 - 1 * 864e5, ref: 'S99-CX-1' }); }, [T0]);
  await inF(() => location.reload()); await sleep(4500); await rTab('needs'); await sleep(1500);
});
await sec(0, 'C1-search', async () => {
  await typeSearch('كونجيستال 10'); await sleep(600);
  const dd = await ddRows(); M('dd rows', JSON.stringify(dd.map(r => r.name + ' | ' + r.price + ' | ' + r.lb)));
  const jr = dd.find(r => /كونجيستال 10/.test(r.name));
  atk(0, '1 the search row is clean: no machine code, one clean name («' + (jr && jr.name) + '»)', !!jr && !/JHCGH|[A-Z]{6,}/.test(jr.name) && !/\.$/.test(jr.name.trim()), JSON.stringify(jr));
  atk(0, '1 the search row cites the last REAL purchase: 5.00 (never the cancelled 4.00) and the invoice name has no CANCEL', !!jr && /آخر شراء/.test(jr.lb) && /5(\.00)?/.test(jr.lb) && !/4\.00/.test(jr.lb) && !/CANCEL/i.test(jr.lb), JSON.stringify(jr));
  atk(4, '5 the catalogue price in the search row is labelled «سعر الكتالوج» (' + (jr && jr.price.replace(/\s+/g, ' ')) + ')', !!jr && /سعر الكتالوج/.test(jr.price), JSON.stringify(jr));
  await page.keyboard.press('Enter'); await sleep(900); await clearSearch();
  const nm = await inF(() => [...document.querySelectorAll('#rows .needs-name')].map(e => e.innerText.replace(/\s+/g, ' ')));
  atk(0, '1 the order row shows the clean name (' + nm.join(' / ') + ')', nm.length >= 1 && !/JHCGH/.test(nm.join('')), JSON.stringify(nm));
  M('order row C10', await inF(() => { const t = [...document.querySelectorAll('#rows tr[data-key]')].find(x => /كونجيستال 10/.test(x.innerText)); return t ? t.innerText.replace(/\s+/g, ' ') : ''; }));
  await rowBtn('كونجيستال 10', '[data-action=compare]'); await sleep(1800); await frShot('r99-1-compare');
  const cmp = await inF(() => { const d = document.getElementById('offers'); return d ? { open: d.open, head: (document.getElementById('offerTitle') || {}).innerText || '', txt: d.innerText.replace(/\s+/g, ' ') } : null; });
  M('compare', (cmp && cmp.txt || '').slice(0, 500));
  const tbl = ((cmp && cmp.txt) || '').split(/موردين (?:تانيين|من غير سعر معروف)/)[0];
  atk(0, '1 the comparison heading has no machine code («' + (cmp && cmp.head) + '»)', !!cmp && cmp.open && !/JHCGH/.test(cmp.head) && /كونجيستال 10/.test(cmp.head), JSON.stringify(cmp && cmp.head));
  atk(0, '1 the comparison table: أوميت 5.00 (cheapest) + مورد النور 6.00; the cancelled-only supplier is NOT in it and nothing says CANCEL', /أوميت/.test(tbl) && /5\.00/.test(tbl) && /مورد النور/.test(tbl) && !/مورد الشرق/.test(tbl) && !/CANCEL/i.test(String(cmp.txt).replace(/⚠[^]*?إظهار الاختبار»?[^.]*\.?/, '')) && !/4\.00/.test(tbl), tbl);
  atk(0, '1 (decision a) the cancelled-only supplier appears only under «موردين تانيين (مفيش شراء محفوظ)»', /(?:موردين تانيين \(مفيش شراء محفوظ\)|موردين من غير سعر معروف)/.test(cmp.txt) && !/بدون شراء محفوظ/.test(cmp.txt), (cmp.txt.split('موردين تانيين')[1] || '').slice(0, 160));
  await page.keyboard.press('Escape'); await sleep(500); await inF(() => { const d = document.getElementById('offers'); if (d && d.open) d.close(); });
});
await sec(0, 'C1-order-text', async () => {
  /* the order carries machine-made junk in names (as Nova's live catalogue does): the screen, WhatsApp, print and export show the CLEAN name */
  await addFirst('ديكونجيستيل 12'); await sleep(600);
  await ev(`const k = 'novaPurchaseNeedsWorkingV1'; const w = JSON.parse(localStorage.getItem(k) || '{}'); const L = (w.items || w.rows || []); L.forEach(i => { if (/كونجيستال 10/.test(i.name)) i.name = 'كونجيستال 10 حبة (JHCGHTYHRH)'; if (/ديكونجيستيل/.test(i.name)) i.name = 'ديكونجيستيل 12 تحميلة.'; }); localStorage.setItem(k, JSON.stringify(w)); return Object.keys(w).join(',')`);
  await inF(() => location.reload()); await sleep(4000); await rTab('needs'); await sleep(900);
  const nm = await inF(() => [...document.querySelectorAll('#rows .needs-name')].map(e => e.innerText.replace(/\s+/g, ' ')));
  M('row names', JSON.stringify(nm));
  atk(0, '2 the order rows show clean names even when the stored name carries a code / dot (' + nm.join(' / ') + ')', nm.length >= 2 && !nm.some(x => /JHCGH|\.$/.test(x.trim())), JSON.stringify(nm));
  await keepOnly('كونجيستال 10|ديكونجيستيل'); await fclick('#prepareOrderBtn'); await sleep(1500); await frShot('r99-prep'); M('prep state', await inF(() => JSON.stringify({ dlg: [...document.querySelectorAll('dialog[open]')].map(d => d.id), btn: (document.getElementById('prepareOrderBtn') || {}).disabled, txt: (document.querySelector('dialog[open]') || { innerText: '' }).innerText.replace(/\s+/g, ' ').slice(0, 300) })));
  await inF(() => { window.open = u => { window.__opened = u; return null; }; });
  await fclick('#waGenericDraft'); await sleep(500);
  const wa = await inF(() => window.__lastWa || null); M('whatsapp', JSON.stringify(wa && wa.text));
  atk(0, '2 the WhatsApp order text has no machine code, no trailing dot, no CANCEL', !!wa && !/JHCGH|CANCEL/i.test(wa.text) && !/[ء-ي]\.\s*(×|\n|$)/.test(wa.text) && /ديكونجيستيل 12 تحميلة(?!\.)/.test(wa.text), JSON.stringify(wa && wa.text));
  await fclick('#printLocalDraft'); await sleep(1300);
  const pr = await inF(() => { const d = document.getElementById('purPrintPreview'); return { open: !!d && d.open, html: window.__lastPrintHtml || '' }; });
  const body = pr.html.replace(/<style[\s\S]*?<\/style>/g, '');
  atk(0, '2 the print preview text has no machine code, no trailing dot, no CANCEL', pr.open && !/JHCGH|CANCEL/i.test(body) && /ديكونجيستيل 12 تحميلة(?!\.)/.test(body), body.slice(0, 400));
  atk(5, '6 the print page carries its own Arabic font (@font-face NovaPrintAr → /fonts/cairo.woff)', /NovaPrintAr/.test(pr.html) && /fonts\/cairo\.woff/.test(pr.html), pr.html.slice(0, 200));
  const glyph = await inF(async () => { const d = document.getElementById('purPrintPreview'); const f = d && d.querySelector('iframe'); if (!f) return null; await new Promise(r => setTimeout(r, 900)); const doc = f.contentDocument; await doc.fonts.ready; return { ok: doc.fonts.check('16px NovaPrintAr', 'طلبية'), loaded: [...doc.fonts].filter(x => x.status === 'loaded').map(x => x.family), ff: f.contentWindow.getComputedStyle(doc.body).fontFamily.slice(0, 50) }; });
  M('print font', JSON.stringify(glyph));
  atk(5, '6 the Arabic print font is actually LOADED in the preview frame (' + (glyph && glyph.ff) + ')', !!glyph && glyph.ok && glyph.loaded.some(x => /NovaPrintAr/.test(x)), JSON.stringify(glyph));
  await frShot('r99-6-print');
  await inF(() => { const d = document.getElementById('purPrintPreview'); if (d) { try { d.close(); } catch (e) {} d.remove(); } });
  await fclick('#exportLocalDraft'); await sleep(700);
  const ex = await inF(() => window.__lastExport || null); M('export', JSON.stringify(ex && ex.csv && ex.csv.slice(0, 200)));
  atk(0, '2 the export rows carry clean names', !ex || !/JHCGH|CANCEL/i.test(JSON.stringify(ex)), JSON.stringify(ex).slice(0, 300));
  await fclick('#closeLocalDraftOk'); await sleep(400);
});
/* ===== R99 items 7 + 5 + 2 on the receive screen: twin merge with combined stock, labelled prices, Latin alias ===== */
await sec(6, 'C2-twins', async () => {
  await rTab('receive'); await sleep(1500);
  const found = await rEv(() => { const S = window.novaStock, r = window.novaSearch ? window.novaSearch.search('بانادول ادفانس', 60) : []; return (r || []).slice(0, 14).map(p => ({ n: p.name, k: S.keyOf(p), av: S.available(S.keyOf(p)) })); });
  M('novaSearch بانادول ادفانس', JSON.stringify(found));
  const tw = found.filter(x => /ادفا?ن?س 24/.test(x.n)); M('twins', JSON.stringify(tw));
  if (tw.length >= 2) await rEv(([a, b]) => { const S = window.novaStock; [[a, 5], [b, 3]].forEach(([x, q], i) => { S.addLot({ key: x.k, code: x.k, name: x.n, qty: q, lot: 'TW' + i, autoLot: false, expiry: '2029-01-31', cost: 30 }, 'r99tw/' + i, { opening: true }); }); }, [tw[0], tw[1]]);
  await rEv(() => { const l = document.querySelector('#rcvLines .rcv-line [data-rcv-del]'); if (l) l.click(); });
  await rcl4('#rcvScan'); await page.keyboard.press('Control+a'); await page.keyboard.type('بانادول ادفانس 24', { delay: 25 }); await sleep(1100); await frShot('r99-7-twins');
  const sr = await rEv(() => [...document.querySelectorAll('#rcvScanSug button')].map(b => ({ n: (b.querySelector('.rcv-sug-n') || {}).innerText || '', price: (b.querySelector('[data-rs-price]') || {}).innerText || '', meta: (b.querySelector('[data-rs-meta]') || {}).innerText || '' })));
  M('receive search twins', JSON.stringify(sr));
  const adv = sr.filter(x => /ادفانس 24|ADVANCE 24/.test(x.n));
  atk(6, '7 the receive search shows ONE row for the spelling twins «ادفانس 24» / «ادفاس 24» (' + adv.length + ')', adv.length === 1, JSON.stringify(sr.map(x => x.n)));
  atk(6, '7 (decision b) that merged row carries the COMBINED stock (5 + 3 = 8) and a visible note naming the twin', tw.length >= 2 && adv.length === 1 && /الرصيد 8/.test(adv[0].meta) && /(?:الرصيد مجموع \(5 \+ 3\)|8 = 5 \(.+\) \+ 3 \()/.test(adv[0].meta), JSON.stringify(adv));
  atk(6, '7 no name in the receive search ends with a dot or carries a code', !sr.some(x => /\.\s*$/.test(x.n.trim()) || /JHCGH/.test(x.n)), JSON.stringify(sr.map(x => x.n)));
  atk(4, '5 the price shown in the receive search row is labelled «كتالوج» and the last purchase is labelled «آخر شراء»', sr.length > 0 && sr.every(x => !x.price || /كتالوج/.test(x.price)) && sr.every(x => /آخر شراء|مفيش شراء محفوظ/.test(x.meta)), JSON.stringify(sr.slice(0, 3)));
  await rEv(() => { const s = document.getElementById('rcvScan'); s.value = ''; s.dispatchEvent(new Event('input', { bubbles: true })); });
  /* Latin alias in the receive search too */
  await rcl4('#rcvScan'); await page.keyboard.press('Control+a'); await page.keyboard.type('Vitamont', { delay: 25 }); await sleep(1100);
  const lv = await rEv(() => [...document.querySelectorAll('#rcvScanSug button .rcv-sug-n')].map(b => b.innerText.replace(/\s+/g, ' ')));
  M('receive search Vitamont', JSON.stringify(lv));
  atk(1, '2 «Vitamont» (Latin) finds the same item as the Arabic spelling in the RECEIVE search (' + lv.join(' / ') + ')', lv.some(n => /فيتا?مو+نت/.test(n)), JSON.stringify(lv));
  await rEv(() => { const s = document.getElementById('rcvScan'); s.value = ''; s.dispatchEvent(new Event('input', { bubbles: true })); });
});
await sec(4, 'C2-prices', async () => {
  /* every price of Congestal 10 on the receive screen carries its source */
  await rcl4('#rcvScan'); await page.keyboard.press('Control+a'); await page.keyboard.type('كونجيستال 10', { delay: 25 }); await sleep(1100);
  const sr = await rEv(() => [...document.querySelectorAll('#rcvScanSug button')].map(b => ({ n: (b.querySelector('.rcv-sug-n') || {}).innerText.replace(/\s+/g, ' '), meta: (b.querySelector('[data-rs-meta]') || {}).innerText || '' })));
  const c10 = sr.find(x => /كونجيستال 10/.test(x.n)); M('receive search row', JSON.stringify(c10));
  atk(4, '5 receive search row for Congestal 10: «كتالوج 6.50» + «آخر شراء 5.00 · أوميت»', !!c10 && /كتالوج\s*6\.50/.test(c10.n) && /آخر شراء 5\.00/.test(c10.meta), JSON.stringify(c10));
  await page.keyboard.press('Enter'); await sleep(900);
  const pre = await rEv(() => { const l = document.querySelector('#rcvLines .rcv-line'); return l ? { cost: l.querySelector('[data-f=cost]').value, tag: (l.querySelector('[data-csrc]') || {}).innerText || '', lb: (l.querySelector('[data-lb]') || {}).innerText || '' } : null; });
  M('receive prefill', JSON.stringify(pre));
  atk(4, '5 the receive prefill is 5.00 and says «آخر شراء» beside the price (' + (pre && pre.tag) + ')', !!pre && /^5(\.00?)?$/.test(pre.cost) && /آخر شراء/.test(pre.tag), JSON.stringify(pre));
  await rEv(() => { const l = document.querySelector('#rcvLines .rcv-line [data-f=cost]'); l.focus(); });
  await rType('#rcvLines .rcv-line [data-f=cost]', '5.5');
  const pre2 = await rEv(() => { const l = document.querySelector('#rcvLines .rcv-line'); return (l.querySelector('[data-csrc]') || {}).innerText || ''; });
  atk(4, '5 a price you type yourself is labelled «سعر الإدخال» (' + pre2 + ')', /سعر الإدخال/.test(pre2), pre2);
  await rEv(() => { const l = document.querySelector('#rcvLines .rcv-line [data-rcv-del]'); if (l) l.click(); });
});
/* ===== R99 item 3: the named R99-TEST partial-receipt scenario (left visible on the preview) + payable math + credit-note draft ===== */
const R99 = {};
await sec(2, 'C3-seed', async () => {
  await rTab('needs'); await sleep(800);
  await ev(`localStorage.removeItem('nova-r99-seed-v1'); return 1`);
  await inF(() => window.__novaR99Seed());
  let done = false; for (let k = 0; k < 40 && !done; k++) { await sleep(1000); done = (await ev(`return localStorage.getItem('nova-r99-seed-v1')`)) === 'done'; }
  atk(2, '3 the R99-TEST scenario is created through the real receive pipeline (flag set)', done, String(done));
  await sleep(1500);
  const rs = await rcpts(); const r = rs.find(x => x.invoice === 'R99-TEST-INV-1'); R99.r = r;
  M('R99 receipt', JSON.stringify(r && { id: r.id, sup: r.supplier, pending: r.pending, po: r.poId, lines: (r.lines || []).map(l => ({ n: l.name, q: l.qty, c: l.cost, d: l.defect })) }));
  atk(2, '3 the partial receipt exists: 3 boxes arrived on invoice R99-TEST-INV-1, 1 of them damaged (reason kept), not pending', !!r && !r.pending && r.lines[0].qty === 3 && r.lines[0].defect && r.lines[0].defect.qty === 1 && r.lines[0].cost === 7, JSON.stringify(r && r.lines));
  const po = await ev(`return (JSON.parse(localStorage.getItem('nova.purchase.orders')||'[]')).find(p => p.id === arg) || null`, r && r.poId);
  M('R99 PO', JSON.stringify(po && { id: po.id, st: po.state, lines: po.lines }));
  atk(2, '3 the order is still OPEN: 4 ordered at 7.77, 2 sellable received, 2 remaining (state partial)', !!po && po.state === 'partial' && po.lines[0].qty === 4 && po.lines[0].received === 2 && Math.abs(po.lines[0].cost - 7.77) < 0.001, JSON.stringify(po));
  const cds = await ev(`return JSON.parse(localStorage.getItem('novaSupplierCreditDraftsV1')||'[]')`); const cd = cds.find(x => x.invoice === 'R99-TEST-INV-1'); R99.cd = cd;
  atk(2, '3 (decision c) a DRAFT credit note of 7.00 was created for the damaged box — status draft, never auto-posted', !!cd && cd.status === 'draft' && Math.abs(cd.amount - 7) < 0.001, JSON.stringify(cd));
  const led = await ev(`const a = JSON.parse(localStorage.getItem('nova.supplierAccounts')||'{}'); return { mv: (a.moves||[]).filter(m => m.ref === 'R99-TEST-INV-1' || m.type === 'credit' && /R99/.test(m.ref||'')).map(m => ({ t: m.type, c: m.cents })) }`);
  atk(2, '3 the supplier ledger holds ONLY the received invoice 21.00 (no credit posted before approval, nothing for the 2 not yet arrived)', led.mv.length === 1 && led.mv[0].t === 'invoice' && led.mv[0].c === 2100, JSON.stringify(led));
});
await sec(2, 'C3-supplier', async () => {
  await fclick('#inlineSupplierBtn'); await sleep(1800); await frShot('r99-3-suppliers');
  const row = await inF(() => { const r = [...document.querySelectorAll('#supplierMoney .sm-row')].find(x => /R99-TEST/.test(x.innerText)); return r ? { txt: r.innerText.replace(/\s+/g, ' '), cn: [...r.querySelectorAll('[data-sm-cn]')].map(c => ({ t: c.innerText.replace(/\s+/g, ' '), st: c.dataset.cnStatus, btns: [...c.querySelectorAll('button')].map(b => b.innerText.trim()) })), bal: (r.querySelector('[data-sm-bal]') || {}).innerText || '', why: (r.querySelector('[data-sm-why]') || {}).innerText || '' } : null; });
  M('R99 supplier row', JSON.stringify(row));
  atk(2, '3 the suppliers window shows «مورد R99-TEST» with balance 21.00 = 1 invoice 21.00 − payments 0.00 (' + (row && row.bal.replace(/\s+/g, ' ')) + ')', !!row && /21\.00/.test(row.bal) && /21\.00/.test(row.why), JSON.stringify(row));
  atk(2, '3 the damaged-box credit note is listed as a DRAFT with 7.00, the item name and the owner-approval buttons', !!row && row.cn.length === 1 && row.cn[0].st === 'draft' && /7\.00/.test(row.cn[0].t) && /مسودة/.test(row.cn[0].t) && row.cn[0].btns.length === 2, JSON.stringify(row && row.cn));
  await inF(() => { const d = document.getElementById('settings'); if (d && d.open) d.close(); });
});
await sec(2, 'C3-history', async () => {
  await rTab('history'); await sleep(1500);
  await inF(() => { const c = [...document.querySelectorAll('.pur-hist-card')].find(x => /R99-TEST-INV-1/.test(x.innerText)); if (c) c.click(); }); await sleep(900);
  const hp = await inF(() => { const p = document.querySelector('[data-hist-pay]'); return p ? { rows: [...p.querySelectorAll('[data-hist-pay-row]')].map(x => x.innerText.replace(/\s+/g, ' ')), total: (p.querySelector('[data-hist-pay-total]') || {}).innerText || '', cn: (p.querySelector('[data-hist-pay-cn]') || {}).innerText || '', owed: (p.querySelector('[data-hist-pay-owed]') || {}).innerText.replace(/\s+/g, ' ') } : null; });
  M('history payable block', JSON.stringify(hp)); await frShot('r99-3-history');
  atk(2, '3 invoice details explain the payable line by line: 3 × 7.00 = 21.00, 1 damaged (7.00, not in stock), total 21.00, credit note −7.00 draft (not yet deducted), owed now 21.00, after approval 14.00', !!hp && /3 × 7\.00[^=]*= 21\.00/.test(hp.rows[0]) && /1 تالف/.test(hp.rows[0]) && /21\.00/.test(hp.total) && /7\.00/.test(hp.cn) && /مسودة/.test(hp.cn) && /21\.00/.test(hp.owed) && /14\.00/.test(hp.owed), JSON.stringify(hp));
  const ids = await inF(() => { const d = document.querySelector('.pur-hist-ov'); return !!d; }); 
  await page.keyboard.press('Escape'); await sleep(500); await inF(() => { document.querySelectorAll('.pur-hist-ov').forEach(o => o.remove()); });
});
await sec(2, 'C3-approve', async () => {
  await rTab('needs'); await sleep(800); await fclick('#inlineSupplierBtn'); await sleep(1800);
  /* the owner approves the draft: only now the balance moves (21.00 → 14.00) */
  await fclick('#supplierMoney [data-cn-act=approve]'); await sleep(1200); await approve('هاني').catch(() => {}); await sleep(1500);
  await page.screenshot({ path: SHOTS ? `${SHOTS}/r97-r99-3-approve-${W}.png` : undefined }).catch(() => {});
  const aft = await inF(() => { const r = [...document.querySelectorAll('#supplierMoney .sm-row')].find(x => /R99-TEST/.test(x.innerText)); return r ? { bal: (r.querySelector('[data-sm-bal]') || {}).innerText || '', cn: (r.querySelector('[data-sm-cn]') || {}).innerText.replace(/\s+/g, ' '), st: (r.querySelector('[data-sm-cn]') || {}).dataset.cnStatus, msg: (document.querySelector('[data-cn-msg]') || {}).innerText || '' } : null; });
  M('after approval', JSON.stringify(aft));
  atk(2, '3 approving the draft credit note (fresh approval) moves the balance 21.00 → 14.00 and marks it approved', !!aft && aft.st === 'approved' && /14\.00/.test(aft.bal), JSON.stringify(aft));
  await inF(() => { const d = document.getElementById('settings'); if (d && d.open) d.close(); });
});
await sec(2, 'C3-receive-waiting', async () => {
  await rTab('receive'); await sleep(1500);
  await rcl4('[data-rcv-pos]'); await sleep(700);
  const side = await rEv(() => [...document.querySelectorAll('.rcv-side-po[data-rcv-po]')].map(b => b.innerText.replace(/\s+/g, ' ')));
  M('waiting orders', JSON.stringify(side));
  const mine = side.find(t => /R99-TEST/.test(t));
  atk(2, '3 the waiting-orders list still shows the R99-TEST order: «وصل 3 · الباقي للاستلام 2 · 1 تالف» (' + mine + ')', !!mine && /(2 من 4|وصل 3)/.test(mine) && /(باقي 2|الباقي للاستلام 2)/.test(mine) && /1 تالف/.test(mine), JSON.stringify(side)); /* R100: the same facts now come from the ONE reconciliation line */
  await rcl4('.rcv-side-po[data-rcv-po]'); await sleep(1200);
  const pre = await rEv(() => { const l = document.querySelector('#rcvLines .rcv-line'); return l ? { qty: l.querySelector('[data-f=qty]').value, cost: l.querySelector('[data-f=cost]').value, tag: (l.querySelector('[data-csrc]') || {}).innerText || '' } : null; });
  M('remaining line prefill', JSON.stringify(pre));
  atk(2, '3 opening it again offers the REMAINING 2 boxes at the order price 7.77 labelled «سعر الطلب المعتمد»', !!pre && pre.qty === '2' && /^7\.77$/.test(pre.cost) && /سعر الطلب المعتمد/.test(pre.tag), JSON.stringify(pre));
});
/* ===== R99 item 4: zero overlap — due-date field vs receive button, search list attached under the box, warning banner vs tabs ===== */
const ovlR = (a, b) => !a || !b ? false : !(a.r <= b.l || b.r <= a.l || a.b <= b.t || b.b <= a.t);
await sec(3, 'C4-due', async () => {
  await rTab('receive'); await sleep(1500);
  const g = await rEv(() => { const q = s => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom) }; }; return { dueLbl: q('label[for=rcvDue]'), due: q('#rcvDue'), ok: q('#rcvOk'), missing: q('#rcvMissing'), inv: q('#rcvInv'), date: q('#rcvDate'), sup: q('.rcv-supbox') }; });
  M('receive column boxes', JSON.stringify(g)); await frShot('r99-4-due');
  atk(3, '4 the due-date field («الاستحقاق / اختياري») is fully visible and does NOT touch the receive button (due bottom ' + (g.dueLbl && g.dueLbl.b) + ' ≤ button top ' + (g.ok && g.ok.t) + ')', !!g.dueLbl && !!g.ok && !ovlR(g.dueLbl, g.ok) && !ovlR(g.due, g.ok) && g.dueLbl.b <= g.ok.t, JSON.stringify(g));
  atk(3, '4 none of the invoice fields overlap each other or the button', !ovlR(g.inv, g.date) && !ovlR(g.sup, g.inv) && !ovlR(g.sup, g.date) && !ovlR(g.date, g.dueLbl) && !ovlR(g.inv, g.dueLbl) && !ovlR(g.sup, g.dueLbl), JSON.stringify(g));
  const hit = await rEv(() => { const e = document.getElementById('rcvDue'); e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(), x = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!x && (x === e || e.contains(x)); });
  atk(3, '4 a click on the due-date field reaches the field (nothing covers it)', hit, String(hit));
});
await sec(3, 'C4-banner', async () => {
  await rTab('needs'); await sleep(900);
  await inF(() => { const s = document.getElementById('status'); s.textContent = 'تعذر قراءة مخازن أوميت؛ الاختيارات المحفوظة لم تتغير'; s.classList.add('warning'); }); await sleep(400);
  const g = await inF(() => { const q = e => { if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom) }; }; const s = document.getElementById('status'); const rg = document.createRange(); rg.selectNodeContents(s); const tr = rg.getBoundingClientRect(); const strip = document.querySelector('.pur-shell-strip'); return { text: q({ getClientRects: () => [1], getBoundingClientRect: () => tr }), strip: q(strip), box: q(s), clipped: s.scrollWidth > s.clientWidth + 1, txt: s.innerText }; });
  M('banner', JSON.stringify(g)); await frShot('r99-4-banner');
  atk(3, '4 the top warning banner shows in full: its text does not touch the طلب/استلام/سجل الفواتير tabs and is not clipped', !!g.text && !!g.strip && !ovlR(g.text, g.strip) && !g.clipped && /لم تتغير/.test(g.txt), JSON.stringify(g));
  await inF(() => { const s = document.getElementById('status'); s.textContent = ''; s.classList.remove('warning'); });
});
await sec(3, 'C4-dd', async () => {
  await addFirst('كونجيستال 10'); await addFirst('ديكونجيستيل 12'); await typeSearch('كونجيستال'); await sleep(700); await frShot('r99-4-dd');
  const g = await inF(() => { const q = e => { if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom) }; }; const dd = q(document.getElementById('needsSearchDropdown')), sf = q(document.getElementById('needsSearchField')), rows = [...document.querySelectorAll('#rows tr[data-key]')].map(q); return { dd, sf, rows, vh: innerHeight }; });
  M('search list geometry', JSON.stringify(g));
  atk(3, '4 the search list is ATTACHED under the search box (gap ' + (g.dd && g.sf ? g.dd.t - g.sf.b : '?') + ' px ≤ 12)', !!g.dd && !!g.sf && g.dd.t - g.sf.b >= 0 && g.dd.t - g.sf.b <= 12, JSON.stringify(g));
  atk(3, '4 the search list covers NO order row (rows are pushed below it: every row top ≥ list bottom)', !!g.dd && g.rows.length >= 1 && g.rows.every(r => r.t >= g.dd.b - 1), JSON.stringify(g));
  await clearSearch();
});
console.log('console errors:', JSON.stringify(errors.slice(0, 3)));
const bad = A.flat().filter(x => !x).length; console.log(bad ? `FAIL ${bad}` : 'ALL PASS ' + A.flat().length); await browser.close(); process.exit(bad ? 1 : 0);
