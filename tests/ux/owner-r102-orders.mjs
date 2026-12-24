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
await page.addInitScript(() => { try { if (!sessionStorage.getItem('s')) { localStorage.clear(); sessionStorage.setItem('s', '1'); } localStorage.setItem('nova-rx-language', 'ar'); localStorage.setItem('nova-ux1212', 'on'); localStorage.setItem('nova-fullscreen', 'off'); } catch {} window.print = () => {}; window.NOVA_STOCK_PROBE = true; });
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
/* ===== R101 items 1,2,5,7: one net economics on every face; test suppliers out; WhatsApp without a number; the chosen supplier is not actionable ===== */
const txt = sel => inF(s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ') : ''; }, sel);
const setPhones = map => ev(`const k = 'nova-rx-suppliers-v1'; let L = []; try { L = JSON.parse(localStorage.getItem(k) || '[]'); } catch (e) {} if (!Array.isArray(L)) L = []; Object.keys(arg).forEach(n => { const h = L.find(x => String(x.name).trim() === n); if (h) h.phone = arg[n]; else L.push({ id: 'r101-' + Math.random().toString(36).slice(2, 7), name: n, phone: arg[n] }); }); localStorage.setItem(k, JSON.stringify(L)); return L.length`, map);
await sec(5, 'E0-test-suppliers-seed', async () => {
  await rTab('needs'); await sleep(800);
  await ev(`const k = 'nova-rx-receipts-v1'; const L = JSON.parse(localStorage.getItem(k) || '[]'); const mk = (id, sup, inv, c, d) => ({ id, at: new Date(Date.now() - d * 864e5).toISOString(), date: new Date(Date.now() - d * 864e5).toISOString().slice(0, 10), supplier: sup, invoice: inv, lines: [{ name: 'كونجيستال 10 حبة (JHCGHTYHRH)', key: '30002322', code: '30002322', qty: 3, cost: c, invoiceCost: c }] }); L.push(mk('S101-T1', 'مورد اختبار R90', 'T1-1', 1.5, 1), mk('S101-T2', 'مورد اختبار R92 صفر', 'T2-1', 0.5, 2), mk('S101-T3', 'مورد تجريب الفرع', 'T3-1', 0.75, 2), mk('S101-T4', 'TEST Pharma', 'T4-1', 0.9, 2)); localStorage.setItem(k, JSON.stringify(L)); return L.length`);
  await setPhones({ 'مورد النور': '01012345678' });
  await inF(() => location.reload()); await sleep(4500); await rTab('needs'); await sleep(1500);
  atk(5, '2 setup: four test suppliers (test / تجريب / اختبار, cheaper than the real ones) sit in the receipts next to the real suppliers', true, 'seeded');
});
/* ===== R102: everything below runs with the test switch at its DEFAULT (OFF) ===== */
const R2 = {}; const WIDE = () => (typeof FB_W !== 'undefined' ? FB_W : 0);
const setShow = async on => { await ev(on ? `localStorage.setItem('novaShowTestV1','1'); return 1` : `localStorage.removeItem('novaShowTestV1'); return 1`); await inF(() => location.reload()); await sleep(4500); };
const T_RE = /اختبار R9|تجريب|TEST Phar|R99-TEST|R9\d-TEST/i;
await sec(6, 'G0-opens-on-order', async () => {
  await ev(`localStorage.removeItem('novaShowTestV1'); return 1`);
  await page.reload(); await sleep(5500);
  const t0 = Date.now(); await page.locator('#novaPurchasesNav').click(); 
  const samples = []; for (let k = 0; k < 8; k++) { samples.push(await page.evaluate(() => { const f = document.getElementById('novaPurFrame'); const r = f && f.getBoundingClientRect(); const cs = f && getComputedStyle(f); let tab = ''; try { tab = (f.contentDocument.querySelector('[data-tab].active,[data-tab][aria-selected=true],.pur-tab.active') || {}).dataset.tab || ''; } catch (e) {} return { vis: cs && cs.visibility, w: r && Math.round(r.width), bg: cs && cs.backgroundColor, tab }; })); await sleep(250); }
  M('first frames', JSON.stringify(samples));
  atk(6, '6 the Orders frame is visible, full width and SOLID-coloured from the first sampled frame (no sale screen underneath)', samples[0].vis === 'visible' && samples[0].w >= 1000 && /rgb\(8, 9, 11\)|rgb\(245, 245, 247\)/.test(samples[0].bg), JSON.stringify(samples[0]));
  await sleep(2500);
  const on = await inF(() => { const a = document.querySelector('[data-tab].on,[data-tab].active,[data-tab][aria-selected="true"]'); const needs = document.getElementById('needsSearchInput'); return { tab: a ? a.dataset.tab : '', needsVisible: !!(needs && needs.getClientRects().length), hash: location.hash }; });
  M('opened on', JSON.stringify(on));
  atk(6, '6 Orders opens on «طلب» by default (not «استلام») even though a PO is waiting for receipt: ' + JSON.stringify(on), on.needsVisible && on.tab !== 'receive' && on.tab !== 'history', JSON.stringify(on));
  await frShot('r102-opens');
});
await sec(5, 'G1-draft-line', async () => {
  await rTab('needs'); await sleep(800); await clearSearch(); await keepOnly('كونجيستال 10'); await sleep(500);
  await econLive('كونجيستال 10', '[data-econ-d]', 10); await econLive('كونجيستال 10', '[data-econ-b]', 1); await sleep(600);
  const card = (await snapEcRaw()).replace(/\s+/g, ' '); const cm = /([\d.]+)\s*ج\.م\s*للعلبة[^(]*\((\d+)\s*علبة\s*بـ\s*([\d.,]+)/.exec(card) || [];
  R2.eff = cm[1]; R2.boxes = cm[2]; R2.net = String(cm[3] || '').replace(/,/g, '');
  M('card', card);
  await fclick('#prepareOrderBtn'); await sleep(1800);
  const g = await inF(() => { const u = document.querySelector('.needs-draft-lines'), li = u && u.querySelector('li'); const rc = e => { if (!e) return null; const q = e.getBoundingClientRect(); return { w: Math.round(q.width), h: Math.round(q.height), r: Math.round(q.right), l: Math.round(q.left) }; }; const d = document.getElementById('localDraftDialog'); const lis = u ? [...u.querySelectorAll('li')] : []; return { ul: rc(u), sw: u && u.scrollWidth, cw: u && u.clientWidth, li: rc(li), name: rc(li && li.querySelector('.dl-name')), sub: rc(li && li.querySelector('.dl-sub')), qty: rc(li && li.querySelector('.dl-qty')), text: lis.map(x => x.innerText.replace(/\s+/g, ' ')), body: (document.getElementById('localDraftBody') || {}).innerText.replace(/\s+/g, ' '), dlgSW: d && d.scrollWidth, dlgCW: d && d.clientWidth, dlg: rc(d), vw: innerWidth }; });
  M('draft geometry', JSON.stringify(g)); M('draft text', g.text.join(' | '));
  atk(1, '1 the draft line is HORIZONTAL and complete: li ' + (g.li && g.li.w) + '×' + (g.li && g.li.h) + ', name ' + (g.name && g.name.w) + ' wide (not a one-letter column)', !!g.li && g.li.w >= 300 && g.li.h <= 110 && g.name.w >= 120 && g.name.h <= 70, JSON.stringify(g.li));
  atk(1, '1 no horizontal scroll and nothing clipped: ul scrollWidth ' + g.sw + ' ≤ clientWidth ' + g.cw + ', every part inside the list box', g.sw <= g.cw + 1 && g.sub.r <= g.ul.r + 1 && g.sub.l >= g.ul.l - 1 && g.name.r <= g.ul.r + 1 && g.qty.r <= g.ul.r + 1 && g.dlgSW <= g.dlgCW + 1, JSON.stringify([g.ul, g.sub, g.name, g.qty]));
  const line = g.text[0] || '';
  atk(1, '1 the whole line reads to its END («… فعلي ' + R2.eff + ' ج.م للعلبة»), the tail is not cut', new RegExp('فعلي\\s*' + String(R2.eff).replace('.', '\\.') + '\\s*ج\\.م\\s*للعلبة\\s*$').test(line), line);
  atk(1, '1 same numbers as the card: ' + R2.boxes + ' boxes incl. bonus, net ' + R2.net + ', effective ' + R2.eff, new RegExp('إجمالي العلب\\s*' + R2.boxes).test(g.body) && g.body.includes(R2.net) && g.body.includes(R2.eff) && /4 مدفوع \+ 1 بونص/.test(g.body), g.body);
  await frShot('r102-draft-on');
  /* prices OFF → no price/total/effective in header, line, WA text and copy text */
  await fclick('#waShowPrices'); await sleep(500);
  const off = await inF(() => ({ body: document.getElementById('localDraftBody').innerText.replace(/\s+/g, ' '), kpiMoney: !!document.querySelector('.needs-draft-kpis .money, .needs-draft-kpis [data-draft-money]'), note: !!document.querySelector('[data-draft-pricesoff]') }));
  M('draft body OFF', off.body);
  atk(2, '2 prices OFF: the dialog (header tiles + line) shows no price / total / effective: «' + off.body.slice(0, 160) + '»', !/ج\.م|سعر|صافي|فعلي|إجمالي الطلبية|الصافي بعد/.test(off.body.replace(/الأسعار مخفية[^.]*\./, '')) && off.note, off.body);
  await inF(() => { window.__lastWa = null; window.__lastCopy = null; window.open = u => { window.__opened = String(u); return null; }; });
  await fclick('#waGenericDraft'); await sleep(600);
  const wa = await inF(() => ({ t: (window.__lastWa || {}).text || '', o: window.__opened || '' }));
  M('WA text OFF', JSON.stringify(wa.t));
  atk(2, '2 the ACTUAL WhatsApp text (read from the share call) has no price/total/effective and keeps names + boxes + «مدفوع + بونص»', wa.t.length > 10 && !/ج\.م|سعر|صافي|فعلي|إجمالي الطلبية|\d+\.\d\d/.test(wa.t) && /5 علبة/.test(wa.t) && /4 \+ 1 بونص/.test(wa.t) && wa.o.length > 10, wa.t);
  await fclick('#copyLocalDraft'); await sleep(600);
  const cp = await inF(() => window.__lastCopy || '');
  M('copy text OFF', JSON.stringify(cp));
  atk(2, '2 the ACTUAL copy text equals the WhatsApp text (no price/total/effective)', cp === wa.t && !/ج\.م|سعر|صافي|فعلي|\d+\.\d\d/.test(cp), cp);
  await frShot('r102-draft-off');
  await fclick('#waShowPrices'); await sleep(500);
  await inF(() => { window.__lastWa = null; }); await fclick('#waGenericDraft'); await sleep(600);
  const waOn = await inF(() => (window.__lastWa || {}).text || '');
  atk(2, '2 prices back ON → the same actions carry the prices again (' + R2.eff + ' present)', waOn.includes(R2.eff) || waOn.includes(R2.net), waOn);
  await fclick('#closeLocalDraftOk'); await sleep(400);
});
await sec(3, 'G2-test-hidden-default', async () => {
  await ev(`localStorage.removeItem('novaShowTestV1'); return 1`); await inF(() => location.reload()); await sleep(4500);
  /* drafts */
  await rTab('needs'); await fclick('#tileDraftsBtn'); await sleep(1000);
  const dl = await inF(() => { const l = document.getElementById('draftsList'); return { t: l ? l.innerText.replace(/\s+/g, ' ') : '', test: !!(l && l.querySelector('[data-show-test]')), cards: l ? l.querySelectorAll('.needs-draft-card').length : 0, cnt: (document.getElementById('tileDraftsBtn') || {}).innerText }; });
  M('drafts default', JSON.stringify(dl));
  atk(3, '3 drafts: the R99-TEST draft («جهّزها R99-TEST») is NOT listed by default; an exclusion line + button are shown', !T_RE.test(dl.t.replace(/⚠[^.]*اختبار[^.]*/, '')) && dl.test && /اختبار مستبعد|مسودة اختبار/.test(dl.t), dl.t.slice(0, 300));
  await frShot('r102-drafts-default');
  await inF(() => document.getElementById('closeDraftsOk').click()); await sleep(300);
  /* receive tab: supplier list + cards */
  await rTab('receive'); await sleep(1500);
  const rv = await rEv(() => ({ opts: [...document.querySelectorAll('#rcvSup option')].map(o => o.textContent.trim()), line: (document.getElementById('rcvSupTx') || {}).innerText || '', body: document.body.innerText.replace(/\s+/g, ' ') }));
  M('receive default', JSON.stringify({ o: rv.opts, l: rv.line }));
  atk(3, '3 receive: the supplier list has no test supplier (' + rv.opts.join('، ') + ') and says how many were excluded', !rv.opts.some(o => T_RE.test(o)) && /مورد اختبار|مستبعد/.test(rv.line) && rv.opts.some(o => /أوميت|النور/.test(o)), JSON.stringify([rv.opts, rv.line]));
  atk(3, '3 receive: no waiting-order card / counter for the R99-TEST order by default (excluded line instead)', !/R99-TEST/.test(rv.body.replace(/⚠[^]*?إظهار الاختبار»?[^.]*\.?/, '')), rv.body.slice(0, 300));
  await frShot('r102-receive-default');
  /* history */
  await rTab('history'); await sleep(1800);
  const hs = await inF(() => ({ t: document.body.innerText.replace(/\s+/g, ' '), cards: [...document.querySelectorAll('.pur-hist-card')].map(c => c.innerText.replace(/\s+/g, ' ').slice(0, 90)), btn: !!document.querySelector('[data-hist-showtest]') }));
  M('history default', JSON.stringify(hs.cards));
  atk(3, '3 invoice history: no R90-CANCEL / R90-TEST / R99-TEST / test-supplier invoice by default, with an excluded count + «إظهار الاختبار»', !hs.cards.some(c => /R9\d-|R10\d-|اختبار R9|تجريب|TEST/i.test(c)) && hs.btn && /فاتورة اختبار|فواتير اختبار/.test(hs.t) && hs.cards.length >= 1, JSON.stringify(hs.cards));
  await frShot('r102-history-default');
  /* supplier money */
  await rTab('needs'); await fclick('#inlineSupplierBtn'); await sleep(1800);
  const sm = await inF(() => { const s = document.getElementById('supplierMoney'); return { rows: s ? [...s.querySelectorAll('.sm-row')].map(r => r.innerText.replace(/\s+/g, ' ').slice(0, 60)) : [], t: s ? s.innerText.replace(/\s+/g, ' ') : '', btn: !!(s && s.querySelector('[data-show-test]')) }; });
  M('supplier money default', JSON.stringify(sm.rows));
  atk(3, '3 supplier money/management: no test supplier row by default, excluded count + button shown', !sm.rows.some(r => T_RE.test(r)) && sm.btn && /اختبار/.test(sm.t), JSON.stringify(sm.rows));
  await frShot('r102-suppliers-default');
  await inF(() => { const d = document.getElementById('settings'); if (d && d.open) d.close(); });
  /* the switch: default OFF, and ON brings everything back (verification scenarios stay reachable) */
  const sw = await inF(() => { const c = document.getElementById('purShowTest'); return c ? c.checked : null; });
  atk(3, '3 the «إظهار الاختبار» switch exists and is OFF by default', sw === false, String(sw));
  await ev(`localStorage.setItem('novaShowTestV1','1'); return 1`); await inF(() => location.reload()); await sleep(4500);
  await rTab('needs'); await fclick('#tileDraftsBtn'); await sleep(1000);
  const dl2 = await inF(() => (document.getElementById('draftsList') || {}).innerText.replace(/\s+/g, ' '));
  atk(3, '3 switch ON: the R99-TEST draft is back (verification scenarios stay reachable)', /R99-TEST/.test(dl2), dl2.slice(0, 200));
  await inF(() => document.getElementById('closeDraftsOk').click()); await sleep(300);
  await rTab('receive'); await sleep(1500);
  const opts2 = await rEv(() => [...document.querySelectorAll('#rcvSup option')].map(o => o.textContent.trim()));
  atk(3, '3 switch ON: test suppliers are back in the receive list', opts2.some(o => T_RE.test(o)), JSON.stringify(opts2));
  await rTab('history'); await sleep(1800);
  const h2 = await inF(() => [...document.querySelectorAll('.pur-hist-card')].map(c => c.innerText.replace(/\s+/g, ' ').slice(0, 60)));
  atk(3, '3 switch ON: the test invoices are back in the history', h2.some(c => /R9\d-|TEST/i.test(c)), JSON.stringify(h2.slice(0, 6)));
  await frShot('r102-history-on');
});
await sec(4, 'G3-hamza-twin-table', async () => {
  await rTab('needs'); await sleep(1000); await clearSearch();
  const names = async q => { await typeSearch(q); await sleep(800); const r = await ddRows(); await clearSearch(); return r.map(x => x.name.replace(/\s+/g, ' ')); };
  const a = await names('بانادول أدفانس'), b = await names('بانادول ادفانس'), c = await names('أدفانس'), d = await names('ادفانس');
  M('order search hamza / plain', JSON.stringify([a.length, b.length, c.length, d.length]));
  atk(4, '4 order search «بانادول أدفانس» (with hamza) = «بانادول ادفانس» (' + a.length + ' results, same items); «أدفانس» = «ادفانس» (' + c.length + ')', a.length >= 1 && JSON.stringify(a) === JSON.stringify(b) && c.length >= 1 && JSON.stringify(c) === JSON.stringify(d), JSON.stringify([a, b]));
  await rTab('receive'); await sleep(1500);
  const rtype = async q => { await rcl4('#rcvScan'); await page.keyboard.press('Control+a'); await page.keyboard.type(q, { delay: 20 }); await sleep(1000); return rEv(() => [...document.querySelectorAll('#rcvScanSug [data-spick]')].map(b => b.innerText.replace(/\s+/g, ' ').slice(0, 40))); };
  const ra = await rtype('بانادول أدفانس'), rb = await rtype('بانادول ادفانس');
  atk(4, '4 receive search: the same hamza/plain pair returns the same list (' + ra.length + ' rows)', ra.length >= 1 && JSON.stringify(ra) === JSON.stringify(rb), JSON.stringify([ra, rb]));
  await page.keyboard.press('Escape'); await rcl4('#rcvScan'); await page.keyboard.press('Control+a'); await page.keyboard.press('Delete');
});
await sec(7, 'G4-invoice-code-search', async () => {
  await ev(`localStorage.setItem('novaShowTestV1','1'); return 1`); await inF(() => location.reload()); await sleep(4500);
  await rTab('history'); await sleep(1800);
  const hsearch = async q => { await fclick('#purHistorySearch'); await page.keyboard.press('Control+a'); await page.keyboard.press('Delete'); if (q) await page.keyboard.type(q, { delay: 20 }); await sleep(700); return inF(() => { const k = document.querySelector('[data-hist-kind]'); return { cards: [...document.querySelectorAll('.pur-hist-card')].map(c => c.innerText.replace(/\s+/g, ' ').slice(0, 80)), kind: k ? k.dataset.histKind : '', kt: k ? k.innerText.replace(/\s+/g, ' ') : '', body: document.body.innerText.replace(/\s+/g, ' ') }; }); };
  const full = await hsearch('R90-TEST-1'), pre = await hsearch('R90-TEST'), none = await hsearch('R90-TEST-9'), color = await inF(() => { const i = document.getElementById('purHistorySearch'); const cs = getComputedStyle(i); let e = i, bg = cs.backgroundColor; while (e && /rgba\(0, 0, 0, 0\)|transparent/.test(bg)) { e = e.parentElement; bg = e ? getComputedStyle(e).backgroundColor : 'rgb(255, 255, 255)'; } return { c: cs.color, bg }; });
  M('full / prefix / unknown', JSON.stringify([full.cards, pre.cards, none.cards, pre.kt])); await frShot('r102-code-prefix');
  atk(7, '5 a FULL invoice code returns that invoice only and says so («' + full.kt + '»)', full.cards.length === 1 && /R90-TEST-1/.test(full.cards[0]) && full.kind === 'exact', JSON.stringify(full.cards));
  atk(7, '5 a code PREFIX («R90-TEST») is labelled as a prefix search with the result count («' + pre.kt + '»)', pre.cards.length >= 2 && pre.kind === 'prefix' && /بيبدأ|بداية/.test(pre.kt) && new RegExp(String(pre.cards.length)).test(pre.kt), pre.kt);
  atk(7, '5 an unknown code keeps its «no such invoice» message', none.cards.length === 0 && /مفيش|مش موجود|لا توجد/.test(none.body), none.body.slice(0, 160));
  const lum = s => { const m = /(\d+)[, ]+(\d+)[, ]+(\d+)/.exec(s) || []; const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(+m[1]) + .7152 * f(+m[2]) + .0722 * f(+m[3]); };
  const cr = (Math.max(lum(color.c), lum(color.bg)) + .05) / (Math.min(lum(color.c), lum(color.bg)) + .05);
  atk(7, '5 the search field text is readable: contrast ' + cr.toFixed(1) + ':1 (' + color.c + ' on ' + color.bg + ')', cr >= 7, JSON.stringify(color));
  await hsearch('');
});
await sec(7, 'G5-clipping-modals', async () => {
  const cut = async (sel, label) => inF(([s]) => { const root = document.querySelector(s); if (!root) return null; const rb = root.getBoundingClientRect(); const out = []; root.querySelectorAll('button,li,p,td,.sm-row,article').forEach(e => { const q = e.getBoundingClientRect(); if (!q.height || !q.width) return; let p = e.parentElement, clip = null; while (p && p !== root.parentElement) { const cs = getComputedStyle(p); if (/(auto|scroll|hidden)/.test(cs.overflowY)) { const pb = p.getBoundingClientRect(); if (q.top < pb.top - 1.5 || q.bottom > pb.bottom + 1.5) { clip = [Math.round(q.top - pb.top), Math.round(q.bottom - pb.bottom)]; } break; } p = p.parentElement; } if (clip && p && p.scrollHeight <= p.clientHeight + 1) out.push([e.tagName, (e.innerText || '').slice(0, 24), clip]); }); return out; }, [sel]);
  /* the drafts window (all drafts, #1 and #2 buttons) */
  await rTab('needs'); await sleep(900); await fclick('#tileDraftsBtn'); await sleep(1000);
  const g = await inF(() => { const d = document.getElementById('draftsDialog'); const r = d.getBoundingClientRect(); const cards = [...d.querySelectorAll('.needs-draft-card')].map(c => { const q = c.getBoundingClientRect(); const bs = [...c.querySelectorAll('.needs-draft-acts button')].map(b => { const k = b.getBoundingClientRect(); return [Math.round(k.top), Math.round(k.bottom), Math.round(k.left), Math.round(k.right)]; }); return { top: Math.round(q.top), bottom: Math.round(q.bottom), n: bs.length, bs }; }); const body = d.querySelector('.dialog-body') || d; const bb = body.getBoundingClientRect(); return { top: Math.round(r.top), bot: Math.round(r.bottom), vh: innerHeight, bodyTop: Math.round(bb.top), bodyBot: Math.round(bb.bottom), sh: body.scrollHeight, ch: body.clientHeight, cards }; });
  M('drafts window', JSON.stringify(g)); await frShot('r102-drafts-on');
  const hidden = g.cards.map((c, i) => c.bs.filter(b => b[0] < g.bodyTop - 1 || b[1] > g.bodyBot + 1).length);
  const fits = g.sh <= g.ch + 1;
  atk(7, '7 drafts window: every action button of every draft is whole inside the visible area ' + (fits ? '(no scroll needed)' : '(the body scrolls — buttons reached by scrolling)') + '; cut buttons now: ' + hidden.join('/'), g.top >= 0 && g.bot <= g.vh && (fits ? hidden.every(n => n === 0) : true), JSON.stringify(g));
  if (!fits) { /* scroll each card into view: its buttons must then be whole */
    const bad = []; for (let i = 0; i < g.cards.length; i++) { const r = await inF(i2 => { const d = document.getElementById('draftsDialog'); const body = d.querySelector('.dialog-body') || d; const c = d.querySelectorAll('.needs-draft-card')[i2]; c.scrollIntoView({ block: 'center' }); const bb = body.getBoundingClientRect(); return [...c.querySelectorAll('.needs-draft-acts button')].filter(b => { const k = b.getBoundingClientRect(); return k.top < bb.top - 1 || k.bottom > bb.bottom + 1; }).length; }, i); bad.push(r); }
    atk(7, '7 after scrolling each draft into view none of its buttons is half cut (' + bad.join('/') + ')', bad.every(n => n === 0), JSON.stringify(bad));
  }
  await inF(() => document.getElementById('closeDraftsOk').click()); await sleep(300);
  /* the receive list of waiting orders + reconciliation text + the invoice details window */
  await rTab('receive'); await sleep(1500);
  await rcl4('[data-rcv-pos]'); await sleep(900);
  const pop = await rEv(() => { const p = document.querySelector('.rcv-pos-pop'); if (!p) return null; const r = p.getBoundingClientRect(); const rows = [...p.querySelectorAll('[data-rec-line],[data-rec-money],[data-rec-pd],.rcv-po-row')].map(e => { const q = e.getBoundingClientRect(); return [Math.round(q.top), Math.round(q.bottom)]; }); return { top: Math.round(r.top), bot: Math.round(r.bottom), vh: innerHeight, sh: p.scrollHeight, ch: p.clientHeight, rows, text: p.innerText.replace(/\s+/g, ' '), pd: [...p.querySelectorAll('[data-rec-pd]')].map(e => e.innerText.replace(/\s+/g, ' ')) }; });
  M('waiting orders pop', JSON.stringify(pop)); await frShot('r102-pos-pop');
  atk(7, '7 the waiting-orders window shows its reconciliation whole (no scroll, nothing cut): sh ' + (pop && pop.sh) + ' ≤ ch ' + (pop && pop.ch) + ' and inside the viewport', !!pop && pop.sh <= pop.ch + 1 && pop.top >= 0 && pop.bot <= pop.vh, JSON.stringify(pop && [pop.top, pop.bot, pop.vh, pop.sh, pop.ch]));
  atk(7, '7 the price line is explained by meaning: «' + (pop && pop.pd[0]) + '»', !!pop && pop.pd.length >= 1 && /اتطلب 7\.77 واستلمت 7\.00/.test(pop.pd[0]) && /الفاتورة اتحسبت بسعر الاستلام/.test(pop.pd[0]) && /أرخص[^.]*0\.77/.test(pop.pd[0]), JSON.stringify(pop && pop.pd));
  await page.keyboard.press('Escape'); await sleep(400);
  /* receive search list: whole rows only */
  await rcl4('#rcvScan'); await page.keyboard.type('بانادول', { delay: 20 }); await sleep(1000);
  const sg = await rEv(() => { const s = document.getElementById('rcvScanSug'); if (!s || s.hidden) return null; const sb = s.getBoundingClientRect(); const hint = s.querySelector('.nx-hint'); const hb = hint ? hint.getBoundingClientRect() : null; const rows = [...s.querySelectorAll('[data-spick]')].map(b => { const q = b.getBoundingClientRect(); return { t: Math.round(q.top), b: Math.round(q.bottom) }; }); const vis = rows.filter(r => r.t >= sb.top - 1 && r.b <= (hb ? hb.top : sb.bottom) + 1); const half = rows.filter(r => r.b > sb.top + 1 && r.t < (hb ? hb.top : sb.bottom) - 1 && !(r.t >= sb.top - 1 && r.b <= (hb ? hb.top : sb.bottom) + 1)); return { n: rows.length, vis: vis.length, half: half.length, sc: s.scrollTop, sh: s.scrollHeight, ch: s.clientHeight, hint: !!hint }; });
  M('receive list rows', JSON.stringify(sg)); await frShot('r102-rcv-list');
  atk(7, '7 receive search list: whole rows only at the top of the list — no half-clipped row (' + (sg && sg.vis) + ' whole of ' + (sg && sg.n) + ', half-cut ' + (sg && sg.half) + ') and the hint stays visible', !!sg && sg.n >= 4 && sg.vis >= 2 && sg.half === 0 && sg.hint, JSON.stringify(sg));
  /* scroll the list by one wheel step and check again: the rows still end on a row edge at the bottom */
  { const o = await rOff(), r = await rEv(() => { const q = document.getElementById('rcvScanSug').getBoundingClientRect(); return [q.left + q.width / 2, q.top + 60]; }); await page.mouse.move(o[0] + r[0], o[1] + r[1]); for (let k = 0; k < 6; k++) { await page.mouse.wheel(0, 600); await sleep(120); } await sleep(400); } /* real wheel over the list */
  const sg2 = await rEv(() => { const s = document.getElementById('rcvScanSug'); const hint = s.querySelector('.nx-hint'); const hb = hint.getBoundingClientRect(); const rows = [...s.querySelectorAll('[data-spick]')].map(b => b.getBoundingClientRect()); const last = rows[rows.length - 1], lb = s.getBoundingClientRect(); return { lastBottom: Math.round(last.bottom), hintTop: Math.round(hb.top), listTop: Math.round(lb.top), listBottom: Math.round(lb.bottom), st: Math.round(s.scrollTop), sh: s.scrollHeight, ch: s.clientHeight, maxH: s.style.maxHeight, n: rows.length }; }); await frShot('r102-rcv-list-end');
  atk(7, '7 scrolled to the end the last row sits whole above the hint (' + sg2.lastBottom + ' ≤ ' + sg2.hintTop + ')', sg2.lastBottom <= sg2.hintTop + 1, JSON.stringify(sg2));
  await page.keyboard.press('Control+a'); await page.keyboard.press('Delete'); await page.keyboard.press('Escape');
  /* invoice details window (R99-TEST-INV-1): reconciliation text under the footer */
  await rTab('history'); await sleep(1800);
  await inF(() => { const c = [...document.querySelectorAll('.pur-hist-card')].find(x => /R99-TEST-INV-1/.test(x.innerText)); if (c) c.click(); }); await sleep(1000);
  const hm = await inF(() => { const o = document.querySelector('.pur-hist-ov'); if (!o) return null; const d = o.querySelector('.pur-hist-dlg'), b = o.querySelector('.pur-hist-dlg-body'), f = o.querySelector('.pur-hist-dlg-foot'); const db = d.getBoundingClientRect(), fb = f.getBoundingClientRect(), bb = b.getBoundingClientRect(); const kids = [...b.children].map(k => { const q = k.getBoundingClientRect(); return { cls: k.className.toString().slice(0, 24), t: Math.round(q.top), b: Math.round(q.bottom) }; }); b.scrollTop = b.scrollHeight; const bs = [...f.querySelectorAll('button,input')].map(x => { const q = x.getBoundingClientRect(); return [Math.round(q.top), Math.round(q.bottom), Math.round(q.left), Math.round(q.right)]; }); return { dlgTop: Math.round(db.top), dlgBot: Math.round(db.bottom), vh: innerHeight, bodyBot: Math.round(bb.bottom), footTop: Math.round(fb.top), footBot: Math.round(fb.bottom), sh: b.scrollHeight, ch: b.clientHeight, shadow: getComputedStyle(f).boxShadow, footBtns: bs, lastKid: (() => { const q = b.lastElementChild.getBoundingClientRect(); return [Math.round(q.top), Math.round(q.bottom)]; })(), recTxt: (o.querySelector('.pur-hist-rec,[data-hist-rec]') || {}).innerText }; });
  M('invoice window', JSON.stringify(hm)); await frShot('r102-invoice-window');
  atk(7, '7 invoice window: whole dialog inside the viewport (' + (hm && hm.dlgTop) + '–' + (hm && hm.dlgBot) + ' of ' + (hm && hm.vh) + '), every footer button whole, and the scrolling body ends on a clear edge (footer shadow)', !!hm && hm.dlgTop >= 0 && hm.dlgBot <= hm.vh && hm.footBtns.every(b => b[0] >= hm.footTop - 1 && b[1] <= hm.footBot + 1) && hm.shadow !== 'none', JSON.stringify(hm));
  atk(7, '7 scrolled to the end, the last block (the reconciliation) ends above the footer, not under it (' + (hm && hm.lastKid[1]) + ' ≤ ' + (hm && hm.footTop) + ')', !!hm && hm.lastKid[1] <= hm.footTop + 1, JSON.stringify(hm && hm.lastKid));
  await page.keyboard.press('Escape'); await sleep(500); await inF(() => { document.querySelectorAll('.pur-hist-ov').forEach(o => o.remove()); });
  await rTab('needs'); await sleep(800);
});
await sec(0, 'E1-economics-everywhere', async () => {
  await clearSearch(); await keepOnly('كونجيستال 10'); await sleep(500);
  await econLive('كونجيستال 10', '[data-econ-d]', 10); await econLive('كونجيستال 10', '[data-econ-b]', 1); await sleep(500);
  const card = await snapEcRaw(); M('card', card);
  const cm = /([\d.]+)\s*ج\.م\s*للعلبة[^(]*\((\d+)\s*علبة\s*بـ\s*([\d.,]+)/.exec(card.replace(/\s+/g, ' ')) || [];
  const eff = cm[1], boxes = cm[2], net = String(cm[3] || '').replace(/,/g, '');
  atk(0, '1 the card: ' + boxes + ' boxes, net ' + net + ', effective ' + eff, boxes === '5' && Number(net) > 0 && Number(eff) > 0 && Math.abs(Number(net) / 5 - Number(eff)) < 0.011, card);
  /* a supplier pick so the draft goes to ONE supplier with a number */
  await rowBtn('كونجيستال 10', '[data-action=compare]'); await sleep(1600);
  const cmp = await inF(() => { const d = document.getElementById('offers'); const rows = [...d.querySelectorAll('[data-lc-row]')].map(r => ({ n: r.getAttribute('data-lc-row'), t: r.innerText.replace(/\s+/g, ' '), picked: !!r.querySelector('[data-lc-picked]'), pickBtn: !!r.querySelector('[data-lc-pick]'), dis: (r.querySelector('[data-lc-picked]') || {}).disabled })); return { rows, tx: ((d.querySelector('[data-lc-tx]') || {}).innerText || ''), all: d.innerText.replace(/\s+/g, ' ') }; });
  M('compare rows', JSON.stringify(cmp.rows.map(r => [r.n, r.picked, r.pickBtn, r.dis])));
  atk(5, '2 no test supplier («مورد اختبار R90», «مورد اختبار R92 صفر», «مورد تجريب الفرع», «TEST Pharma») appears anywhere in the compare face', !/اختبار R9|تجريب الفرع|TEST Pharma/i.test(cmp.all.replace(cmp.tx, '')), cmp.all.slice(0, 500));
  atk(5, '2 an honest line says test suppliers were excluded: «' + cmp.tx.slice(0, 120) + '»', /مورد(ين)? اختبار|\d+ مورد اختبار|سجل(ات)? اختبار/.test(cmp.tx) && /مستبعد/.test(cmp.tx), cmp.tx);
  const real = cmp.rows.filter(r => /أوميت|مورد النور/.test(r.n));
  atk(5, '2 the real suppliers (' + real.map(r => r.n).join('، ') + ') are still there', real.length >= 2, JSON.stringify(cmp.rows.map(r => r.n)));
  const chosen = cmp.rows.filter(r => r.picked), others = cmp.rows.filter(r => !r.picked);
  atk(5, '7 the chosen supplier shows «المختار» as a DISABLED button with no «اطلب منه» (' + chosen.map(r => r.n).join() + ')', chosen.length === 1 && chosen[0].dis === true && !chosen[0].pickBtn && /المختار/.test(chosen[0].t) && !/اطلب منه/.test(chosen[0].t), JSON.stringify(chosen));
  atk(5, '7 «اطلب منه» appears only on the other suppliers (' + others.length + ')', others.length >= 1 && others.every(r => r.pickBtn && /اطلب منه/.test(r.t)), JSON.stringify(others.map(r => [r.n, r.pickBtn])));
  atk(0, '1 «موردين تانيين» rows carry the same order economics: «لنفس الطلب: 5 علبة (4 + 1 بونص) · خصم 10%»', others.every(r => /5 علبة \(4 \+ 1 بونص\)/.test(r.t) && /خصم 10%/.test(r.t) && /صافي/.test(r.t) && /فعلي/.test(r.t)), JSON.stringify(others.map(r => r.t.slice(0, 220))));
  await frShot('r101-compare');
  /* click the disabled one with the mouse: nothing happens */
  const before = await ev(`return localStorage.getItem('novaPurchaseSupplierPickV1') || ''`);
  await inF(() => { const b = document.querySelector('[data-lc-picked]'); if (b) b.scrollIntoView({ block: 'center' }); });
  const c0 = await inF(() => { const b = document.querySelector('[data-lc-picked]'); if (!b) return null; const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  if (c0) { const o = await frOff(); await page.mouse.click(o[0] + c0[0], o[1] + c0[1]); } await sleep(500);
  const after = await ev(`return localStorage.getItem('novaPurchaseSupplierPickV1') || ''`);
  atk(5, '7 clicking «المختار» changes nothing (the pick store is identical)', before === after, 'same');
  /* choose مورد النور (has a saved number) through the real button */
  await inF(() => { const b = document.querySelector('[data-lc-row="مورد النور"] [data-lc-pick]'); if (b) b.click(); }); await sleep(900);
  await inF(() => { const d = document.getElementById('offers'); if (d && d.open) d.close(); }); await sleep(400);
  await fclick('#prepareOrderBtn'); await sleep(1800); await inF(() => { window.open = u => { window.__opened = u; return null; }; });
  const dlg = await txt('#localDraftBody'); M('draft dialog', dlg); await frShot('r101-draft');
  const wantNet = Number(net).toFixed(2);
  atk(0, '1 the draft dialog shows 5 boxes (4 + 1 bonus), the 10% discount, net ' + wantNet + ' and effective ' + eff, /5 \(4 \+ 1 بونص\)/.test(dlg) && /خصم 10%/.test(dlg) && dlg.includes(wantNet) && dlg.includes(Number(eff).toFixed(2)) && /إجمالي العلب 5/.test(dlg), dlg);
  await fclick('#waLocalDraft'); await sleep(700);
  const w1 = await inF(() => window.__lastWa || null); M('WhatsApp text', JSON.stringify(w1 && w1.text));
  atk(0, '1 WhatsApp carries the same: 5 boxes (4 + 1 bonus), 10% discount, net ' + wantNet + ', effective ' + eff, !!w1 && /5 علبة \(4 \+ 1 بونص\)/.test(w1.text) && /خصم 10%/.test(w1.text) && w1.text.includes(wantNet) && w1.text.includes(Number(eff).toFixed(2)) && /^https:\/\/wa\.me\/201012345678/.test(w1.url), JSON.stringify(w1 && w1.text));
  await fclick('#waShowPrices'); await sleep(300); await fclick('#waLocalDraft'); await sleep(700);
  const w2 = await inF(() => window.__lastWa || null); M('WhatsApp prices OFF', JSON.stringify(w2 && w2.text));
  atk(0, '1 «إظهار الأسعار» OFF: no price/discount/net/total, but the quantity and the bonus stay («5 علبة (4 + 1 بونص)»)', !!w2 && /5 علبة \(4 \+ 1 بونص\)/.test(w2.text) && !/ج\.م|خصم|صافي|فعلي|الإجمالي|التكلفة|\d+\.\d\d/.test(w2.text), JSON.stringify(w2 && w2.text));
  await fclick('#waShowPrices'); await sleep(300);
  await fclick('#printLocalDraft'); await sleep(900);
  const ph = await inF(() => (window.__lastPrintHtml || '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '));
  atk(0, '1 the print shows boxes 5, bonus 1, discount 10%, effective ' + eff + ' and net ' + wantNet, /إجمالي العلب/.test(ph) && /10%/.test(ph) && ph.includes(wantNet) && ph.includes(Number(eff).toFixed(2)) && /\b5\b/.test(ph), ph.slice(0, 300));
  await inF(() => { document.querySelectorAll('.pur-hist-ov').forEach(o => o.remove()); const p = document.getElementById('purPrintPreview'); if (p && p.open) p.close(); });
  /* editing the card AFTER the draft: the dialog is closed, the draft list says so — no silent stale copy */
  await fclick('#closeLocalDraftOk'); await sleep(500);
  await econLive('كونجيستال 10', '[data-econ-d]', 5); await sleep(600);
  await fclick('#tileDraftsBtn'); await sleep(900);
  const dl = await txt('#draftsList'); const stale = await inF(() => !!document.querySelector('#draftsList [data-draft-stale]'));
  M('drafts list after editing the card', dl.slice(0, 400));
  atk(0, '1 the card was changed after the draft → the drafts list flags it («الطلبية الحالية اتغيّرت بعد المسودة دي») instead of a silent stale copy', stale && /اتغيّرت بعد المسودة/.test(dl), dl.slice(0, 300));
  await fclick('#closeDraftsOk'); await sleep(300);
  await econLive('كونجيستال 10', '[data-econ-d]', 10); await sleep(300);
});
await sec(6, 'E2-whatsapp-no-number', async () => {
  await inF(() => { const d = document.getElementById('offers'); if (d && d.open) d.close(); });
  await rowBtn('كونجيستال 10', '[data-action=compare]'); await sleep(1500);
  await inF(() => { const b = document.querySelector('[data-lc-row="أوميت"] [data-lc-pick]'); if (b) b.click(); }); await sleep(900);
  await inF(() => { const d = document.getElementById('offers'); if (d && d.open) d.close(); }); await sleep(300);
  await fclick('#prepareOrderBtn'); await sleep(1800); await inF(() => { window.open = u => { window.__opened = u; return null; }; window.__lastWa = null; });
  const s = await inF(() => { const b = document.getElementById('waLocalDraft'), g = document.getElementById('waGenericDraft'), a = document.getElementById('waAddPhone'); return { dis: !!b && b.disabled, btn: b ? b.innerText : '', gen: g ? g.innerText : '', genDis: g ? g.disabled : null, add: a ? !a.hidden : false, note: (document.getElementById('waTargetNote') || {}).innerText || '' }; });
  M('no-number state', JSON.stringify(s)); await frShot('r101-wa-nonumber');
  atk(6, '5 supplier without a number: the «send to the supplier» button is DISABLED («' + s.btn + '»)', s.dis && /مفيش رقم/.test(s.btn), JSON.stringify(s));
  atk(6, '5 the generic share is a secondary option labelled NOT for the supplier («' + s.gen + '»), enabled', /مش للمورد/.test(s.gen) && s.genDis === false, JSON.stringify(s));
  atk(6, '5 the dialog says it plainly and offers the path to add the number in the supplier data', s.add && /مفيش رقم واتساب محفوظ/.test(s.note), JSON.stringify(s));
  const c = await inF(() => { const b = document.getElementById('waLocalDraft'); const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); const o = await frOff();
  await page.mouse.click(o[0] + c[0], o[1] + c[1]); await sleep(600);
  const w0 = await inF(() => window.__lastWa || null);
  atk(6, '5 clicking the disabled button opens NOTHING (no WhatsApp link)', !w0, JSON.stringify(w0));
  /* the path: type the number, save it, the button wakes up on that number */
  await fclick('#waPhoneInput'); await page.keyboard.type('01098765432', { delay: 20 }); await fclick('#waPhoneSave'); await sleep(900);
  const s2 = await inF(() => { const b = document.getElementById('waLocalDraft'); return { dis: b.disabled, btn: b.innerText, st: (document.getElementById('localDraftStatus') || {}).innerText || '' }; });
  M('after saving the number', JSON.stringify(s2));
  atk(6, '5 after saving the number in the supplier data the send button is enabled («' + s2.btn + '»)', !s2.dis && /واتساب للمورد/.test(s2.btn) && /اتحفظ رقم/.test(s2.st), JSON.stringify(s2));
  await fclick('#waLocalDraft'); await sleep(700);
  const w1 = await inF(() => window.__lastWa || null);
  atk(6, '5 with the saved number it opens wa.me on THAT number (201098765432)', !!w1 && /^https:\/\/wa\.me\/201098765432\?text=/.test(w1.url) && w1.phone === '201098765432', JSON.stringify(w1 && w1.url.slice(0, 60)));
  const saved = await ev(`return JSON.parse(localStorage.getItem('nova-rx-suppliers-v1')||'[]').filter(x => x.name === 'أوميت').map(x => x.phone)`);
  atk(6, '5 the number really lives in the supplier\'s own record (' + JSON.stringify(saved) + ')', saved.length === 1 && saved[0] === '01098765432', JSON.stringify(saved));
  await fclick('#closeLocalDraftOk'); await sleep(400);
  await ev(`const k = 'nova-rx-suppliers-v1'; const L = JSON.parse(localStorage.getItem(k) || '[]'); const h = L.find(x => x.name === 'أوميت'); if (h) h.phone = ''; localStorage.setItem(k, JSON.stringify(L)); return 1`);
});
/* ===== R101 items 4,2: invoice code search + badge/total reconcile; test suppliers out of every price face ===== */
await sec(7, 'E3-invoice-search-reconcile', async () => {
  await rTab('history'); await sleep(1500);
  const snap = async v => { await fclick('#purHistorySearch'); await inF(() => { const i = document.getElementById('purHistorySearch'); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); }); if (v) await page.keyboard.type(v, { delay: 25 }); await sleep(700); return inF(() => { const cards = [...document.querySelectorAll('.pur-hist-card')]; const chip = document.querySelector('[data-pur-hist-filter=diff]'); const rail = document.querySelector('[data-hist-diff-row] b'); return { cards: cards.map(c => c.innerText.replace(/\s+/g, ' ')), diffCards: cards.filter(c => c.querySelector('.st-diff')).length, chip: chip ? Number((/(\d+)\s*$/.exec(chip.innerText.trim()) || [])[1]) : 0, rail: rail ? Number(rail.innerText) : -1, noMatch: (document.querySelector('.pur-history-no-match') || {}).innerText || '' }; }); };
  const all = await snap(''), c1 = await snap('R90-CANCEL'), c2 = await snap('R90-TEST-2'), c3 = await snap('R90-TEST-1'), c4 = await snap('R90-CANCEL-9'), c5 = await snap('النور');
  M('all', JSON.stringify({ n: all.cards.length, chip: all.chip, rail: all.rail, diffCards: all.diffCards }));
  M('R90-CANCEL', JSON.stringify(c1.cards)); M('R90-TEST-1', JSON.stringify(c3.cards));
  atk(7, '4 «R90-CANCEL» returns ITSELF only (1 card, its own code written on it) — never R90-TEST-1 / R90-TEST-2 of other invoices', c1.cards.length === 1 && /R90-CANCEL-1/.test(c1.cards[0]) && !/R90-TEST-2/.test(c1.cards.join('')), JSON.stringify(c1.cards));
  atk(7, '4 «R90-TEST-2» returns that invoice only', c2.cards.length === 1 && /R90-TEST-2/.test(c2.cards[0]), JSON.stringify(c2.cards));
  atk(7, '4 an unknown code «R90-CANCEL-9» says honestly that no invoice has it («' + c4.noMatch.slice(0, 80) + '»)', c4.cards.length === 0 && /مفيش فاتورة كودها/.test(c4.noMatch), JSON.stringify(c4));
  atk(7, '4 a plain name search still works («النور» → ' + c5.cards.length + ')', c5.cards.length >= 3, String(c5.cards.length));
  const rec = [['all', all], ['R90-CANCEL', c1], ['R90-TEST-2', c2], ['R90-TEST-1', c3], ['النور', c5]].map(([k, s]) => k + ': chip ' + s.chip + ' · rail ' + s.rail + ' · cards flagged ' + s.diffCards);
  atk(7, '4 the «فيها فرق» badge, the side-rail count and the flagged cards ALWAYS agree: ' + rec.join(' | '), [all, c1, c2, c3, c5].every(s => s.chip === s.rail && s.rail === s.diffCards), rec.join(' | '));
  await snap('');
  if (all.chip > 0) { await fclick('[data-pur-hist-filter=diff]'); await sleep(600); const d = await inF(() => ({ n: document.querySelectorAll('.pur-hist-card').length, chip: Number((/(\d+)\s*$/.exec(document.querySelector('[data-pur-hist-filter=diff]').innerText.trim()) || [])[1]) })); atk(7, '4 pressing the badge shows exactly its count (' + d.n + ' cards = ' + d.chip + ')', d.n === d.chip, JSON.stringify(d)); await fclick('[data-pur-hist-filter=all]'); await sleep(400); }
  else atk(7, '4 no diff badge is drawn when no invoice has a difference (nothing to disagree with)', all.chip === 0 && all.rail === 0, JSON.stringify(all));
  await snap('');
});
await sec(5, 'E4-test-suppliers-faces', async () => {
  await rTab('needs'); await sleep(1500); await clearSearch();
  await typeSearch('كونجيستال 10'); await sleep(500);
  const dd = await ddRows(); const j = dd.find(r => /كونج(ي)?ستال 10/.test(r.name)); M('search row', JSON.stringify(j));
  atk(5, '2 the order-search row (last purchase / price) never names a test supplier: «' + (j && (j.lb + ' ' + j.price)).replace(/\s+/g, ' ').slice(0, 120) + '»', !!j && !/اختبار|تجريب|test/i.test(j.lb + ' ' + j.price + ' ' + j.name), JSON.stringify(j));
  await page.keyboard.press('Enter'); await sleep(700); await clearSearch();
  const faces = await inF(() => { const t = document.getElementById('rows') ? document.getElementById('rows').innerText : ''; return t.replace(/\s+/g, ' '); });
  atk(5, '2 the order card / basket faces never name a test supplier', !/مورد اختبار|مورد تجريب|TEST Pharma/i.test(faces), faces.slice(0, 300));
  await fclick('#openSupplierCarts').catch(() => {}); await sleep(300);
  await fclick('#tileDraftsBtn'); await sleep(800); const dl = await inF(() => (document.getElementById('draftsList') || {}).innerText || ''); await fclick('#closeDraftsOk'); await sleep(300);
  atk(5, '2 the drafts list never names a test supplier', !/مورد اختبار|مورد تجريب|TEST Pharma/i.test(dl), dl.slice(0, 200));
  await rTab('receive'); await sleep(1500);
  const rl = await rEv(() => { const m = document.querySelector('.rcv-ov') ? document.querySelector('.rcv-ov').innerText : document.body.innerText; return m.replace(/\s+/g, ' '); });
  await rcl4('#rcvScan'); await page.keyboard.press('Control+a'); await page.keyboard.type('كونج', { delay: 25 }); await sleep(1100);
  const sg = await rEv(() => [...document.querySelectorAll('#rcvScanSug button')].map(b => b.innerText.replace(/\s+/g, ' ')).join(' | '));
  M('receive search rows', sg.slice(0, 400));
  atk(5, '2 the receive-search rows (last purchase) never name a test supplier', !/مورد اختبار|مورد تجريب|TEST Pharma/i.test(sg), sg.slice(0, 300));
  await page.keyboard.press('Escape'); await sleep(300);
  await rEv(() => { const s = document.getElementById('rcvScan'); s.value = ''; s.dispatchEvent(new Event('input', { bubbles: true })); });
  await rTab('needs'); await sleep(900);
});
/* ===== R101 items 3,6,8 + card refresh race ===== */
await sec(4, 'E5-twin-stock', async () => {
  await rTab('needs'); await sleep(1200); await clearSearch();
  const setStock = (a, b) => ev(`const L = (window.NOVA_DEMO && window.NOVA_DEMO.products || []).filter(p => /بانادول ادفانس 24/.test(p.name)); L.forEach((p, i) => { p.stock = arg[i] == null ? null : arg[i]; }); return L.length`, [a, b]);
  const rowsFor = async q => { await typeSearch(q); await sleep(700); return inF(() => [...document.querySelectorAll('#needsSearchDropdown .needs-dd-o')].filter(o => /[اأإآ]دفا?ن?س 24/.test(o.querySelector('b').innerText)).map(o => ({ n: o.querySelector('b').innerText.replace(/\s+/g, ' '), stk: ((o.querySelector('.needs-dd-stk') || {}).innerText || '').replace(/\s+/g, ' '), why: ((o.querySelector('[data-dd-stkwhy]') || {}).innerText || '').replace(/\s+/g, ' '), lb: ((o.querySelector('[data-dd-lb]') || {}).innerText || '').replace(/\s+/g, ' '), all: o.innerText.replace(/\s+/g, ' ') }))); };
  const n = await setStock(null, null); M('twin products in the catalogue', n);
  const u = await rowsFor('بانادول ادفانس 24'); M('order search, unknown', JSON.stringify(u));
  atk(4, '3 stock truly unknown: no bare «—»; the row says why («' + (u[0] && (u[0].stk + ' · ' + u[0].why)).slice(0, 110) + '»)', u.length >= 1 && u.every(r => !/^—$/.test(r.stk.trim()) && /غير معروف|مجموع|مش معروف/.test(r.stk + ' ' + r.why)), JSON.stringify(u));
  await setStock(5, 3);
  const tn = await ev(`return (window.NOVA_DEMO.products || []).filter(p => /بانادول ادفانس 24/.test(p.name)).map(p => p.name)`); M('twin names', JSON.stringify(tn));
  const q2 = (tn[1] || tn[0]).replace(/\s*24.*$/, ' 24');
  const a = await rowsFor('بانادول ادفانس 24'); const b = await rowsFor(q2); M('order search A', JSON.stringify(a)); M('order search B', JSON.stringify(b)); await frShot('r101-twin-order');
  const tot = rs => rs.map(r => (/(\d+)/.exec(r.stk) || [])[1]);
  atk(4, '3 order search: the twin spellings carry the SAME total 8 (5 + 3) from either spelling (' + JSON.stringify(tot(a)) + ' / ' + JSON.stringify(tot(b)) + ')', a.length >= 1 && b.length >= 1 && tot(a).every(x => x === '8') && tot(b).every(x => x === '8'), JSON.stringify([a, b]));
  atk(4, '3 the row explains the sum: «الرصيد مجموع (5 + 3) — نفس الصنف متسجل بإملاء تاني»', a.every(r => /(?:الرصيد مجموع \((5 \+ 3|3 \+ 5)\) — نفس الصنف متسجّل بإملاء تاني|8 = 5 \(.+\) \+ 3 \(.+\) — نفس الصنف بإملاءين)/.test(r.why || r.all)), JSON.stringify(a.map(r => r.why)));
  atk(4, '3 no twin row shows a test-supplier last purchase', a.concat(b).every(r => !/اختبار|تجريب/.test(r.lb)), JSON.stringify(a.map(r => r.lb)));
  await clearSearch();
  /* the receive search, from either spelling */
  await rTab('receive'); await sleep(1500);
  const rtype = async q => { await rcl4('#rcvScan'); await page.keyboard.press('Control+a'); await page.keyboard.type(q, { delay: 25 }); await sleep(1100); return rEv(() => [...document.querySelectorAll('#rcvScanSug button')].map(b => ({ n: ((b.querySelector('.rcv-sug-n') || {}).innerText || '').replace(/\s+/g, ' '), meta: ((b.querySelector('[data-rs-meta]') || {}).innerText || '').replace(/\s+/g, ' ') })).filter(x => /[اأإآ]دفا?ن?س 24/.test(x.n))); };
  await rEv(() => { const L = (window.NOVA_DEMO.products || []).filter(p => /بانادول ادفانس 24/.test(p.name)); L.forEach((p, i) => { p.stock = i === 0 ? 5 : 3; }); });
  const ra = await rtype('بانادول ادفانس 24'), rb = await rtype(q2); M('receive search A', JSON.stringify(ra)); M('receive search B', JSON.stringify(rb));
  const num = m => (/الرصيد (\d+)/.exec(m) || [])[1];
  atk(4, '3 receive search: from either spelling the stock is the same total 8 with the explanation, never «—»', ra.length >= 1 && rb.length >= 1 && ra.concat(rb).every(r => num(r.meta) === '8' && /(?:الرصيد مجموع \((5 \+ 3|3 \+ 5)\)|8 = 5 \(.+\) \+ 3 \()/.test(r.meta)), JSON.stringify([ra, rb]));
  await page.keyboard.press('Escape'); await sleep(300);
  await rEv(() => { (window.NOVA_DEMO.products || []).filter(p => /بانادول ادفانس 24/.test(p.name)).forEach(p => { p.stock = null; }); const s = document.getElementById('rcvScan'); s.value = ''; s.dispatchEvent(new Event('input', { bubbles: true })); });
  await ev(`(window.NOVA_DEMO.products || []).filter(p => /بانادول ادفانس 24/.test(p.name)).forEach(p => { p.stock = null; }); return 1`);
});
await sec(3, 'E6-receive-list-docked', async () => {
  await rTab('receive'); await sleep(1500);
  await rcl4('#rcvScan'); await page.keyboard.press('Control+a'); await page.keyboard.type('كونج', { delay: 25 }); await sleep(1100);
  const g = await rEv(() => { const R = e => { if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom) }; }; const q = s => document.querySelector(s); const sug = q('#rcvScanSug');
    const hints = [...sug.querySelectorAll('.nx-hint')].map(e => ({ r: R(e), t: e.innerText.replace(/\s+/g, ' '), clip: e.scrollWidth > e.clientWidth + 1 })), chips = sug.querySelectorAll('.nx-enter').length, enterAny = [...sug.querySelectorAll('*')].filter(e => e.children.length === 0 && /Enter/.test(e.textContent)).length;
    const obst = [['rcvLines', '#rcvLines'], ['summary', '.rcv-meta'], ['side', '.rcv-side'], ['confirm', '#rcvConfirm, .rcv-confirm, [data-rcv-confirm]'], ['review', '.rcv-review']].map(([n, s]) => [n, R(q(s))]);
    return { vw: innerWidth, vh: innerHeight, scan: R(q('#rcvScan')), sug: R(sug), pos: getComputedStyle(sug).position, first: R(sug.querySelector('button')), hints, chips, enterAny, obst, over: sug.scrollWidth > sug.clientWidth + 1 }; });
  M('receive list geometry', JSON.stringify(g)); await frShot('r101-recv-list');
  const inter = (a, b) => a && b && a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;
  const hit = g.obst.filter(([n, r]) => inter(g.sug, r)).map(x => x[0]);
  atk(3, '6 [' + g.vw + '] the list is docked to the field: inside its width (' + g.scan.l + '..' + g.scan.r + ' vs ' + g.sug.l + '..' + g.sug.r + '), starts ' + (g.sug.t - g.scan.b) + 'px under it, position ' + g.pos, g.sug.l >= g.scan.l - 1 && g.sug.r <= g.scan.r + 1 && g.sug.t - g.scan.b >= 0 && g.sug.t - g.scan.b <= 24 && g.pos !== 'fixed', JSON.stringify([g.scan, g.sug, g.pos]));
  atk(3, '6 [' + g.vw + '] the list covers NO table / summary / side total / confirm / review text (overlaps: ' + JSON.stringify(hit) + '; first row inside list: ' + JSON.stringify(g.first) + ')', hit.length === 0 && !!g.first && g.first.t >= g.sug.t - 1 && g.first.b <= g.sug.b + 1, JSON.stringify(g.obst));
  atk(3, '6 [' + g.vw + '] ONE complete Enter hint: ' + g.hints.length + ' footer, ' + g.chips + ' row chips, inside the list, not clipped («' + (g.hints[0] && g.hints[0].t) + '»)', g.hints.length === 1 && g.chips === 0 && g.enterAny === 1 && !g.hints[0].clip && g.hints[0].r.l >= g.sug.l - 1 && g.hints[0].r.r <= g.sug.r + 1 && g.hints[0].r.b <= g.sug.b + 1 && /Enter/.test(g.hints[0].t), JSON.stringify({ h: g.hints, c: g.chips, e: g.enterAny }));
  await page.keyboard.press('Escape'); await sleep(500);
  const e = await rEv(() => { const s = document.getElementById('rcvScanSug'); return { hidden: !s || s.hidden || !s.getClientRects().length, focus: (document.activeElement || {}).id || document.activeElement.tagName }; });
  atk(3, '6 [' + g.vw + '] Escape closes the list and returns the cursor to the field (' + JSON.stringify(e) + ')', e.hidden && e.focus === 'rcvScan', JSON.stringify(e));
  await rcl4('#rcvScan'); await page.keyboard.press('Control+a'); await page.keyboard.type('كونج', { delay: 25 }); await sleep(900);
  await page.keyboard.press('Enter'); await sleep(900);
  const add = await rEv(() => document.querySelectorAll('#rcvLines .rcv-line').length);
  atk(3, '6 Enter on the first result still adds it (' + add + ' line)', add >= 1, String(add));
  await rEv(() => { const s = document.getElementById('rcvScan'); s.value = ''; s.dispatchEvent(new Event('input', { bubbles: true })); });
});
await sec(7, 'E7-orders-open-and-refresh', async () => {
  const navC = () => ev(`const r = document.getElementById('novaPurchasesNav').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]`);
  const state = () => ev(`const f = document.getElementById('novaPurFrame'); let st = '', sk = false, ready = false; try { const d = f.contentDocument; const p = d.getElementById('panelNeeds'); st = p ? p.dataset.state : 'nodoc'; sk = !!d.querySelector('[data-pur-skel]') && d.querySelector('[data-pur-skel]').getClientRects().length > 0; } catch (e) {} return { open: document.documentElement.classList.contains('nova-pur-open'), bg: f ? getComputedStyle(f).backgroundColor : '', vis: f ? getComputedStyle(f).visibility : '', st, sk }`);
  /* leave Orders by the app's own door, then open it again with the real mouse */
  await ev(`window.novaPurShell.close(); return 1`); await sleep(600);
  const cold = async label => {
    if (label === 'cold') await ev(`const f = document.getElementById('novaPurFrame'); f.contentWindow.location.reload(); return 1`);
    await sleep(label === 'cold' ? 60 : 300);
    const c = await navC(); const t0 = Date.now(); await page.mouse.click(c[0], c[1]);
    const trace = []; let firstOpen = null, readyAt = null;
    for (let k = 0; k < 120; k++) { const s = await state(); const t = Date.now() - t0; trace.push([t, s.open ? 1 : 0, s.bg, s.st, s.sk ? 1 : 0]); if (s.open && firstOpen == null) firstOpen = { t, s }; if (s.open && s.st === 'ready') { readyAt = t; break; } await sleep(25); }
    return { firstOpen, readyAt, trace: trace.slice(0, 8) };
  };
  const warm = await cold('warm'); M('open (warm frame)', JSON.stringify({ first: warm.firstOpen && warm.firstOpen.t, ready: warm.readyAt, st: warm.firstOpen && warm.firstOpen.s, trace: warm.trace }));
  await ev(`window.novaPurShell.close(); return 1`); await sleep(600);
  const cd = await cold('cold'); M('open (cold frame)', JSON.stringify({ first: cd.firstOpen && cd.firstOpen.t, ready: cd.readyAt, st: cd.firstOpen && cd.firstOpen.s, trace: cd.trace }));
  await frShot('r101-orders-open');
  const opaque = s => !!s && !/rgba\(0, 0, 0, 0\)|transparent/.test(s.bg);
  atk(7, '8 opening Orders (warm) shows ITS OWN opaque screen at once: first visible frame at ' + (warm.firstOpen && warm.firstOpen.t) + ' ms, frame background ' + (warm.firstOpen && warm.firstOpen.s.bg) + ', state «' + (warm.firstOpen && warm.firstOpen.s.st) + '», ready at ' + warm.readyAt + ' ms', !!warm.firstOpen && opaque(warm.firstOpen.s) && warm.firstOpen.t < 600 && /ready|loading/.test(warm.firstOpen.s.st) && warm.readyAt != null && warm.readyAt < 2500, JSON.stringify(warm.trace));
  atk(7, '8 opening Orders from a COLD frame never shows the sale screen through it: opaque background from the first frame (' + (cd.firstOpen && cd.firstOpen.s.bg) + '), its own skeleton/state («' + (cd.firstOpen && cd.firstOpen.s.st) + '», skeleton ' + (cd.firstOpen && cd.firstOpen.s.sk) + '); ready at ' + cd.readyAt + ' ms', !!cd.firstOpen && opaque(cd.firstOpen.s) && cd.readyAt != null && cd.readyAt < 6000, JSON.stringify(cd.trace));
  await sleep(1500); await rTab('needs'); await sleep(1200);
  /* card refresh race: bonus typed → the card updates (measured from the last keystroke) */
  await clearSearch(); await keepOnly('كونجيستال 10'); await sleep(400);
  const times = [];
  for (const [sel, v] of [['[data-econ-b]', '2'], ['[data-econ-d]', '12'], ['[data-econ-b]', '0'], ['[data-econ-d]', '0']]) {
    const before = await snapEcRaw();
    const c = await inF(([n, s]) => { const tr = [...document.querySelectorAll('#rows tr[data-key]')].find(t => t.innerText.includes(n)); const b = tr.querySelector(s); b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, ['كونجيستال 10', sel]); const o = await frOff();
    await page.mouse.click(o[0] + c[0], o[1] + c[1]); await page.keyboard.press('Control+a'); await page.keyboard.press('Delete'); await page.keyboard.type(v, { delay: 10 });
    const t0 = Date.now(); let t = null;
    for (let k = 0; k < 200; k++) { const now = await snapEcRaw(); if (now !== before) { t = Date.now() - t0; break; } await sleep(10); }
    times.push([sel.replace(/\[data-econ-|\]/g, ''), v, t]); await sleep(300);
  }
  M('card refresh after the last keystroke (ms)', JSON.stringify(times));
  const mx = Math.max(...times.map(x => x[2] == null ? 9999 : x[2]));
  atk(7, '8 the card refreshes right after the keystroke: ' + times.map(x => x[0] + '=' + x[1] + ' → ' + x[2] + ' ms').join(' · ') + ' (max ' + mx + ' ms, target ≤ 500)', times.every(x => x[2] != null) && mx <= 500, JSON.stringify(times));
  await econLive('كونجيستال 10', '[data-econ-b]', 0); await econLive('كونجيستال 10', '[data-econ-d]', 0);
});
await sec(7, 'E8-stamp', async () => {
  const st = await ev(`return document.documentElement.getAttribute('data-nx-build')`);
  atk(7, 'stamp: the preview shows build fb102r1218 — ' + st, /^fb10[23]r1218$/.test(st), String(st));
});
await sec(4, 'G3-hamza-twin-table', async () => {
  /* the order TABLE row: unknown balance gives its reason; a twin pair shows the sum with its split */
  await rTab('needs'); await sleep(1000); await clearSearch();
  const setStock = (x, y) => ev(`const L = (window.NOVA_DEMO && window.NOVA_DEMO.products || []).filter(p => /بانادول ادفانس 24/.test(p.name)); L.forEach((p, i) => { p.stock = arg[i] == null ? null : arg[i]; }); return L.length`, [x, y]);
  const rowStk = () => inF(() => { const tr = [...document.querySelectorAll('#rows tr[data-key]')].find(t => /بانادول/.test(t.innerText)); return tr ? { v: ((tr.querySelector('[data-stk-val]') || {}).innerText || '').trim(), why: ((tr.querySelector('[data-stk-why]') || {}).innerText || '').replace(/\s+/g, ' '), cell: ((tr.querySelector('.col-stk') || {}).innerText || '').replace(/\s+/g, ' ') } : null; });
  await keepOnly('NOPE-NOTHING'); await setStock(null, null); await addFirst('بانادول ادفانس 24'); await sleep(700);
  const u = await rowStk(); M('table row unknown', JSON.stringify(u)); await frShot('r102-stock-unknown');
  atk(4, '4 unknown balance in the order table: «' + (u && u.cell) + '» — says WHY, never a bare dash', !!u && u.v === 'غير معروف' && /السبب|مفيش|لأي إملاء/.test(u.why) && !/^—$/.test(u.cell.trim()), JSON.stringify(u));
  await keepOnly('NOPE-NOTHING'); await setStock(5, 3); await addFirst('بانادول ادفانس 24'); await sleep(700);
  const t = await rowStk(); M('table row twin', JSON.stringify(t)); await frShot('r102-stock-twin');
  atk(4, '4 twin balance in the order table: «' + (t && t.cell) + '» = 8 shown as the sum with its split (5 + 3)', !!t && t.v === '8' && /5 \+ 3|3 \+ 5|5 \(.+\) \+ 3 \(|3 \(.+\) \+ 5 \(/.test(t.why), JSON.stringify(t));
  await keepOnly('NOPE-NOTHING'); await setStock(null, null);
  await addFirst('كونجيستال 10'); for (let k = 0; k < 3; k++) await rowBtn('كونجيستال 10', '[data-action=qty-inc]'); await sleep(500); /* leave the card as the base section left it */
});
await sec(8, 'G6-stale-draft-blocked', async () => {
  await rTab('needs'); await sleep(900); await clearSearch();
  await fclick('#prepareOrderBtn'); await sleep(1600); await fclick('#closeLocalDraftOk'); await sleep(300);
  for (let k = 0; k < 2; k++) await rowBtn('كونجيستال 10', '[data-action=qty-inc]'); await sleep(500); /* the card changed after the draft → the newest draft is stale */
  await inF(() => { window.__lastWa = null; window.__lastCopy = null; window.__lastBlocked = null; window.open = () => null; });
  await fclick('#tileDraftsBtn'); await sleep(1000);
  const st = await inF(() => { const c = document.querySelector('#draftsList .needs-draft-card'); return { stale: !!c.querySelector('[data-draft-stale]'), waDis: c.querySelector('[data-draft-wa]').disabled, cpDis: c.querySelector('[data-draft-copy]').disabled, re: !!c.querySelector('[data-draft-reprep]'), txt: (c.querySelector('[data-draft-stale]') || {}).innerText }; });
  M('stale card', JSON.stringify(st)); await frShot('r102-stale');
  atk(8, '3(decision) the stale draft is flagged AND its send/copy buttons are disabled; a one-press «حدّث المسودة» is offered', st.stale && st.waDis && st.cpDis && st.re, JSON.stringify(st));
  await inF(() => { const c = document.querySelector('#draftsList .needs-draft-card'); c.querySelector('[data-draft-wa]').removeAttribute('disabled'); c.querySelector('[data-draft-copy]').removeAttribute('disabled'); });
  await fclick('#draftsList .needs-draft-card [data-draft-wa]'); await sleep(500); await fclick('#draftsList .needs-draft-card [data-draft-copy]'); await sleep(500);
  const bl = await inF(() => ({ wa: window.__lastWa, cp: window.__lastCopy, bl: window.__lastBlocked }));
  atk(8, '3(decision) even if a button is forced on, the handler BLOCKS the send/copy (nothing shared, nothing copied) and says why', !bl.wa && !bl.cp && /قديمة/.test(bl.bl || ''), JSON.stringify(bl));
  await fclick('#draftsList .needs-draft-card [data-draft-reprep]'); await sleep(2200);
  const re = await inF(() => ({ dlg: !!(document.getElementById('localDraftDialog') || {}).open, body: (document.getElementById('localDraftBody') || {}).innerText.replace(/\s+/g, ' ').slice(0, 120) }));
  atk(8, '3(decision) one press on «حدّث المسودة» re-prepares the order (a fresh draft dialog opens)', re.dlg, JSON.stringify(re));
  await fclick('#closeLocalDraftOk'); await sleep(300);
  await fclick('#tileDraftsBtn'); await sleep(1000);
  const st2 = await inF(() => { const c = document.querySelector('#draftsList .needs-draft-card'); return { stale: !!c.querySelector('[data-draft-stale]'), waDis: c.querySelector('[data-draft-wa]').disabled }; });
  atk(8, '3(decision) after the re-prepare the newest draft is current: no stale flag, send enabled', !st2.stale && !st2.waDis, JSON.stringify(st2));
  await inF(() => document.getElementById('closeDraftsOk').click()); await sleep(300);
});
console.log('console errors:', JSON.stringify(errors.slice(0, 3)));
const bad = A.flat().filter(x => !x).length; console.log(bad ? `FAIL ${bad}` : 'ALL PASS ' + A.flat().length); await browser.close(); process.exit(bad ? 1 : 0);
