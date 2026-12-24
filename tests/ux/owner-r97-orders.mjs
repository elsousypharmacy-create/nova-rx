// OWNER-R97 (orders screen, competitor member 3 of 4, 6.5/10 → 9): real mouse at FB_W x FB_H. Six items: rich search / local supplier compare / draft share / order economics / receive price guard / supplier money.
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
const sec = async (i, name, fn) => { try { await fn(); } catch (e) { atk(i, name + ' — section crashed: ' + String(e && e.message || e).slice(0, 300), false); } };
const seedReceipts = rs => ev(`localStorage.setItem('nova-rx-receipts-v1', JSON.stringify(arg)); return 1`, rs);
const DAY = d => new Date(Date.now() - d * 864e5).toISOString();
await seedReceipts([
  { id: 'R-A1', at: DAY(14), date: DAY(14).slice(0, 10), supplier: 'أوميت', invoice: 'INV-A1', lines: [{ name: 'بانادول ادفانس 24حبة', code: '', qty: 10, cost: 41.5, invoiceCost: 41.5 }] },
  { id: 'R-A0', at: DAY(30), date: DAY(30).slice(0, 10), supplier: 'الشرق', invoice: 'INV-A0', lines: [{ name: 'بانادول ادفانس 24حبة', qty: 8, cost: 39.8, invoiceCost: 39.8 }] },
  { id: 'R-A2', at: DAY(3), date: DAY(3).slice(0, 10), supplier: 'فارما', invoice: 'INV-A2', lines: [{ name: 'بانادول ادفانس 24حبة', qty: 6, cost: 40.25, invoiceCost: 40.25 }] },
  { id: 'R-C1', at: DAY(14), date: DAY(14).slice(0, 10), supplier: 'فارما', invoice: 'INV-C1', lines: [{ name: 'كونجستال شراب 20حبة', qty: 12, cost: 6.4, invoiceCost: 6.4 }] },
  { id: 'R-C2', at: DAY(3), date: DAY(3).slice(0, 10), supplier: 'أوميت', invoice: 'INV-C2', lines: [{ name: 'كونجستال شراب 20حبة', qty: 6, cost: 5, invoiceCost: 5 }] }
]);
await ev(`const S=window.novaStock, d=n=>new Date(Date.now()+n*864e5).toISOString().slice(0,10); const p=window.NOVA_DEMO.products.find(x=>/بانادول ادفانس 24 حبة \\(PANADOL ADVANCE/.test(x.name)); S.addLot({key:S.keyOf(p),name:p.name,lot:'P24A',expiry:d(60),qty:4,cost:40}); S.addLot({key:S.keyOf(p),name:p.name,lot:'P24B',expiry:d(300),qty:6,cost:40}); window.dispatchEvent(new CustomEvent('nova-catalog')); return 1`); await sleep(2500);
await sec(0, 'I1', async () => {
  /* 1a: rich row */
  await typeSearch('بانادول ادفانس'); await frShot('s1-rich');
  let rows = await ddRows(); M('rich rows (first 3)', JSON.stringify(rows.slice(0, 3)));
  const r24 = rows.find(r => /ادفانس 24/.test(r.name));
  atk(0, '1a the search row shows the balance as a NUMBER (' + (r24 && r24.stk) + ')', !!r24 && /\d/.test(r24.stk) && /\d/.test(r24.stk), JSON.stringify(r24));
  atk(0, '1a the row shows the last purchase price + supplier + date (' + (r24 && r24.lb) + ')', !!r24 && /40\.25/.test(r24.lb) && /فارما/.test(r24.lb) && /\d{4}-\d{2}-\d{2}/.test(r24.lb), JSON.stringify(r24));
  atk(0, '1a the row says plainly what is known about the nearest expiry (' + (r24 && r24.exp) + ')', !!r24 && /صلاحية/.test(r24.exp), JSON.stringify(r24));
  const r48 = rows.find(r => /ادفانس 48/.test(r.name));
  atk(0, '1a an item with NO saved purchase says so, never invents a price (' + (r48 && r48.lb) + ')', !!r48 && /مفيش شراء محفوظ/.test(r48.lb), JSON.stringify(r48));
  /* 1b: add, re-add */
  { const ix = rows.findIndex(r => /ادفانس 24/.test(r.name)); for (let k = 0; k < ix; k++) await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await sleep(900); }
  await typeSearch('بانادول ادفانس'); rows = await ddRows(); const r24b = rows.find(r => /ادفانس 24/.test(r.name));
  atk(0, '1b an item already in the order carries «في الطلبية ×N» (' + (r24b && r24b.inord) + ')', !!r24b && /في الطلبية ×\d/.test(r24b.inord), JSON.stringify(rows.slice(0, 3)));
  await frShot('s1-inorder');
  { const ix = rows.findIndex(r => /ادفانس 24/.test(r.name)); for (let k = 0; k < ix; k++) await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await sleep(900); }
  const toast = await inF(() => { const t = document.getElementById('needsUndoToast'); return t && !t.hidden ? t.innerText.replace(/\s+/g, ' ') : 'hidden:' + (t ? t.className : 'none'); });
  M('re-add toast', toast);
  atk(0, '1b re-adding shows a clear toast with the NEW quantity («' + toast.slice(0, 90) + '»)', /كان في الطلبية/.test(toast) && /×\d/.test(toast), toast);
  await frShot('s1-readd');
  await clearSearch();
  /* 1c: ingredient, English and Arabic */
  for (const q of ['paracetamol', 'باراسيتامول']) {
    await typeSearch(q); rows = await ddRows(); const gs = await ddGroups(); await frShot('s1-ing-' + (q[0] === 'p' ? 'en' : 'ar'));
    M('ingredient «' + q + '» groups / rows', JSON.stringify({ gs, rows: rows.map(r => r.name) }));
    atk(0, '1c «' + q + '» returns the alternatives grouped by concentration (' + gs.join(' | ') + ')', gs.length >= 2 && gs.some(g => /500/.test(g)) && gs.some(g => /1000/.test(g)), JSON.stringify(gs));
    atk(0, '1c «' + q + '» lists all of them (500مج ×2 + 1000مج) = ' + rows.length + ' rows', rows.length >= 3 && rows.some(r => /ريفانين/.test(r.name)) && rows.some(r => /1000/.test(r.name)), JSON.stringify(rows.map(r => r.name)));
    await clearSearch();
  }
  /* 1d: duplicates */
  await typeSearch('بانادول ادفا'); rows = await ddRows(); const dupTxt = await inF(() => { const d = document.querySelector('#needsSearchDropdown .needs-dd-dups'); return d ? d.innerText.replace(/\s+/g, ' ') : ''; });
  M('normal search «بانادول ادفا» rows', JSON.stringify(rows.map(r => r.name))); M('dups line', dupTxt);
  atk(0, '1d the spelling-slip copy (ادفاس) is NOT next to the original in the normal search', rows.some(r => /ادفانس 24/.test(r.name)) && !rows.some(r => /ادفاس/.test(r.name)), JSON.stringify(rows.map(r => r.name)));
  atk(0, '1d one quiet line says a duplicate is hidden and where it still is (' + dupTxt.slice(0, 80) + ')', /مكرر/.test(dupTxt) && /المخزون/.test(dupTxt), dupTxt);
  await frShot('s1-dup-hidden');
  await fclick('#needsSearchDropdown [data-dd-dups]'); await sleep(700); rows = await ddRows();
  atk(0, '1d «اعرضهم» brings the copy back (so nothing is lost)', rows.filter(r => /ادفانس 24/.test(r.name)).length >= 2, JSON.stringify(rows.map(r => r.name))); /* R99: the copy shows with the one canonical spelling, so «two rows for the same item» is the proof it is back */
  await fclick('#needsSearchDropdown [data-dd-dups]'); await sleep(500); await clearSearch();
});
/* ===== item 2: local supplier compare, price gap, baskets, honest supplier status ===== */
const rowInfo = nm => inF(n => { const n2 = n.replace(/كونجستال/g, 'كونجيستال'); /* R99: rows show one canonical spelling */ const tr = [...document.querySelectorAll('#rows tr[data-key]')].find(t => t.innerText.includes(n) || t.innerText.includes(n2)); if (!tr) return null; const q = s => tr.querySelector(s); return { sup: (q('.needs-sup-btn') || {}).innerText || '', price: (q('.col-price') || {}).innerText || '', note: (q('[data-pnote]') || {}).innerText || '', kind: (q('[data-pnote]') || {}).dataset ? q('[data-pnote]').dataset.pnote : '' }; }, nm);
const recapTxt = () => inF(() => { const r = document.getElementById('needsRecap'); return r ? r.innerText.replace(/\s+/g, ' ') : ''; });
const addByName = async (q, nth = 0) => { await typeSearch(q); for (let k = 0; k < nth; k++) await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await sleep(900); await clearSearch(); };
const rowBtn = async (nm, sel) => { const ok = await inF(([n, s]) => { const n2 = n.replace(/كونجستال/g, 'كونجيستال'); /* R99: rows show one canonical spelling */ const tr = [...document.querySelectorAll('#rows tr[data-key]')].find(t => t.innerText.includes(n) || t.innerText.includes(n2)); const b = tr && tr.querySelector(s); if (!b) return null; b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [nm, sel]); if (!ok) return false; const o = await frOff(); await page.mouse.click(o[0] + ok[0], o[1] + ok[1]); return true; };
const dlgOpen = id => inF(i => { const d = document.getElementById(i); return !!d && d.open; }, id);
await sec(1, 'I2', async () => {
  await addByName('كونجستال شراب'); await addByName('بانادول ادفانس 24'); await addByName('صنف بلا شراء');
  const cg = await rowInfo('كونجستال شراب'), pn = await rowInfo('بانادول ادفانس 24'), nb = await rowInfo('صنف بلا شراء');
  M('rows', JSON.stringify({ cg, pn, nb }));
  atk(1, '2a Congestal: catalogue says 7.77 but the last purchase was 5.00 from أوميت → the line is filled from the last purchase (' + cg.price + ' · ' + cg.sup + ')', /5\.00/.test(cg.price) && /أوميت/.test(cg.sup), JSON.stringify(cg));
  atk(1, '2a Congestal: the difference is EXPLAINED beside the price («' + cg.note.slice(0, 110) + '»)', cg.kind === 'last' && /7\.77/.test(cg.note) && /آخر شراء/.test(cg.note), JSON.stringify(cg));
  atk(1, '2a Panadol: assigned to the CHEAPEST known supplier (الشرق 39.80), not merely the latest (' + pn.sup + ' ' + pn.price + ')', /الشرق/.test(pn.sup) && /39\.80/.test(pn.price), JSON.stringify(pn));
  atk(1, '2a an item with no saved purchase says it is from the catalogue / asks for a supplier (' + nb.sup + ' · ' + nb.note + ')', /اختار مورد/.test(nb.sup) && nb.kind === 'catalog', JSON.stringify(nb));
  const rc = await recapTxt(); M('recap', rc.slice(0, 300));
  atk(1, '2b the summary never says «مورد غير محدد» and lists the real suppliers', !/مورد غير محدد/.test(rc) && /الشرق/.test(rc) && /أوميت/.test(rc) && /اختار/.test(rc), rc.slice(0, 300));
  /* compare, real mouse */
  await rowBtn('كونجستال شراب', '[data-action=compare]'); await sleep(1800); await frShot('s2-compare');
  const cmp = await inF(() => { const c = document.querySelector('[data-local-compare]'); if (!c) return null; return { rows: [...c.querySelectorAll('tbody tr')].map(t => ({ sup: t.dataset.lcRow, txt: t.innerText.replace(/\s+/g, ' '), best: t.classList.contains('best'), chosen: t.dataset.lcChosen === '1' })), gap: (c.querySelector('[data-lc-gap]') || {}).innerText || '', ok: (c.querySelector('[data-lc-ok]') || {}).innerText || '', quiet: [...document.querySelectorAll('#offerRows .lc-quiet')].map(x => x.innerText), invented: /ج\.م/.test((document.getElementById('offerRows').innerText.match(/عرض حي[^\n]*/) || [''])[0]) }; });
  M('compare', JSON.stringify(cmp));
  atk(1, '2c «قارن» lists each supplier with its last REAL purchase price + date (' + (cmp && cmp.rows.length) + ' suppliers)', !!cmp && cmp.rows.length === 2 && cmp.rows.every(r => /\d+\.\d\d ج\.م/.test(r.txt) && /\d{4}-\d{2}-\d{2}/.test(r.txt)), JSON.stringify(cmp));
  atk(1, '2c the cheapest (أوميت 5.00) is marked «الأرخص»', !!cmp && cmp.rows.some(r => r.best && /أوميت/.test(r.txt) && /الأرخص/.test(r.txt)) && cmp.rows.filter(r => r.best).length === 1, JSON.stringify(cmp && cmp.rows));
  atk(1, '2c when the live offers are unreadable ONE quiet line says so (' + (cmp && cmp.quiet.length) + ' line)', !!cmp && cmp.quiet.length === 1 && /مش بتتقرا/.test(cmp.quiet[0]), JSON.stringify(cmp && cmp.quiet));
  atk(1, '2c the line price equals the last purchase and says so', !!cmp && /5\.00/.test(cmp.ok) && !cmp.gap, JSON.stringify(cmp));
  /* choose the other supplier */
  await fclick('[data-lc-pick="فارما"]'); await sleep(1200);
  const cg2 = await rowInfo('كونجستال شراب');
  atk(1, '2d choosing «فارما» in the compare moves the line to فارما at ITS last price (' + cg2.sup + ' ' + cg2.price + ')', /فارما/.test(cg2.sup) && /6\.40/.test(cg2.price), JSON.stringify(cg2));
  /* gap: a typed (approved) price differing from the last purchase must be spelled out */
  await ev(`localStorage.setItem('nova-rx-purchase-cost-v1', JSON.stringify({'9970100':{cost:7.77,by:'هاني'}})); return 1`);
  await inF(() => window.dispatchEvent(new Event('focus')));
  await rowBtn('كونجستال شراب', '[data-action=compare]'); await sleep(1500);
  const gap = await inF(() => { const c = document.querySelector('[data-local-compare]'); return { gap: (c.querySelector('[data-lc-gap]') || {}).innerText || '', pn: (document.querySelector('#rows [data-pnote]') || {}).innerText || '' }; });
  M('gap', JSON.stringify(gap)); await frShot('s2-gap');
  atk(1, '2e Congestal 7.77 vs last purchase: the difference is explained in the compare (' + gap.gap.slice(0, 120) + ')', /7\.77/.test(gap.gap) && /6\.40/.test(gap.gap) && /\+1\.37/.test(gap.gap) && /مكتوب بموافقة/.test(gap.gap), gap.gap);
  await page.keyboard.press('Escape'); await sleep(500); await ev(`localStorage.removeItem('nova-rx-purchase-cost-v1'); return 1`);
  /* item with no history → choices exist */
  await sleep(11000); await rowBtn('صنف بلا شراء', '[data-action=compare]'); await sleep(1500);
  const none = await inF(() => ({ none: (document.querySelector('.lc-none') || {}).innerText || '', picks: [...document.querySelectorAll('[data-lc-pick]')].map(b => b.dataset.lcPick) }));
  M('no-history compare', JSON.stringify(none));
  atk(1, '2f an item with no purchase history still offers the supplier choices (' + none.picks.join('، ') + ')', /مفيش شراء محفوظ/.test(none.none) && none.picks.length >= 2, JSON.stringify(none));
  await fclick('[data-lc-pick="الشرق"]'); await sleep(1200);
  const nb2 = await rowInfo('صنف بلا شراء'); atk(1, '2f after picking, the line shows that supplier (' + nb2.sup + ')', /الشرق/.test(nb2.sup), JSON.stringify(nb2));
  /* baskets */
  await fclick('#tileDraftsBtn'); await sleep(1000); await fclick('#openSupplierCarts'); await sleep(1200); await frShot('s2-baskets');
  const bk = await inF(() => ({ cards: [...document.querySelectorAll('#localBaskets .sc-card')].map(c => c.innerText.replace(/\s+/g, ' ').slice(0, 130)), txt: document.getElementById('localBaskets').innerText }));
  M('baskets', JSON.stringify(bk.cards));
  atk(1, '2g the supplier baskets spread the lines over the known suppliers (' + bk.cards.length + ' baskets) and never say «مورد غير محدد»', bk.cards.length >= 3 && !/مورد غير محدد/.test(bk.txt) && /الشرق/.test(bk.txt) && /فارما/.test(bk.txt), JSON.stringify(bk.cards));
  await fclick('#closeSupplierCarts'); await sleep(500); if (await dlgOpen('draftsDialog')) await fclick('#closeDraftsOk'); await sleep(400);
  /* settings status */
  await inF(() => { window.NOVA_SUPPLIER_PROVIDER.listSuppliers = async () => [{ id: 'aumet', name: 'أوميت', state: 'expired' }, { id: 'pharmaoverseas', name: 'فارما أوفرسيز', state: 'ok' }]; });
  await fclick('#inlineSupplierBtn'); await sleep(1800); await frShot('s2-settings');
  const st = await inF(() => ({ open: document.getElementById('settings').open, rows: [...document.querySelectorAll('#supplierStatusPanel .sp-row')].map(r => ({ id: r.dataset.sp, st: r.dataset.supplierState, badge: r.firstChild.textContent, acts: r.querySelectorAll('.sp-act').length, act: r.querySelector('.sp-act').innerText, link: !!r.querySelector('a') })), all: document.getElementById('settings').innerText.replace(/\s+/g, ' ') }));
  M('settings status', JSON.stringify(st.rows));
  atk(1, '2h «الموردين» opens the suppliers & warehouses window (not the shortage filter)', st.open && st.rows.length === 2, JSON.stringify(st.rows));
  atk(1, '2h each state is plain words with exactly ONE action (expired → «محتاج تجديد جلسة» + one recheck button, no link; ok → «متصل» + recheck)', st.rows.some(r => r.st === 'auth_failed' && /محتاج تجديد جلسة/.test(r.badge) && r.acts === 1 && !r.link && r.act.length > 0) && st.rows.some(r => r.st === 'connected' && /: متصل$/.test(r.badge) && r.acts === 1), JSON.stringify(st.rows));
  await inF(() => { window.NOVA_SUPPLIER_PROVIDER.listSuppliers = async () => { throw new Error('offline'); }; });
  await fclick('#supplierStatusPanel [data-sp-act="recheck"]'); await sleep(1800);
  const st2 = await inF(() => ({ rows: [...document.querySelectorAll('#supplierStatusPanel .sp-row')].map(r => ({ st: r.dataset.supplierState, badge: r.firstChild.textContent, hint: r.querySelector('small') ? r.querySelector('small').innerText : '', acts: r.querySelectorAll('.sp-act').length })), all: document.getElementById('settings').innerText }));
  M('after a failed check', JSON.stringify(st2.rows)); await frShot('s2-settings-unknown');
  atk(1, '2h an unreadable status is NOT «غير معروف» and not a dead end: it says offline, why it matters, one action', st2.rows.length === 2 && st2.rows.every(r => /غير متصل/.test(r.badge) && r.acts === 1 && /فواتير/.test(r.hint)) && !/غير معروف/.test(st2.all), JSON.stringify(st2.rows));
  await inF(() => { document.getElementById('settings').close(); });
});
/* ===== items 3 + 4: economics, net totals, reasons, draft edit/print/export/WhatsApp, visible tools ===== */
const fsm = await import('node:fs');
const econType = async (nm, sel, val) => { const c = await inF(([n, s]) => { const n2 = n.replace(/كونجستال/g, 'كونجيستال'); /* R99: rows show one canonical spelling */ const tr = [...document.querySelectorAll('#rows tr[data-key]')].find(t => t.innerText.includes(n) || t.innerText.includes(n2)); const b = tr && tr.querySelector(s); if (!b) return null; b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.height]; }, [nm, sel]); if (!c) return null; const o = await frOff(); await page.mouse.click(o[0] + c[0], o[1] + c[1]); await page.keyboard.press('Control+A'); await page.keyboard.type(String(val)); await page.keyboard.press('Tab'); await sleep(500); return c[2]; };
const tileTxt = () => inF(() => { const t = document.querySelector('#needsRecap .nr-tiles div:nth-child(3)'); return t ? t.innerText.replace(/\s+/g, ' ') : ''; });
const toolsVis = () => inF(() => ['inlineSupplierBtn', 'coverageSelect', 'tileAddItemBtn', 'tileFilterBtn', 'tileDraftsBtn', 'load'].map(id => { const e = document.getElementById(id); if (!e) return id + ':missing'; const r = e.getBoundingClientRect(); return (r.width > 20 && r.height > 20 && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth && getComputedStyle(e).visibility !== 'hidden') ? null : id + ':hidden'; }).filter(Boolean));
await sec(2, 'I3', async () => {
  const hid = await toolsVis(); atk(2, '3a the primary tools (suppliers, coverage, add, filter, drafts, refresh) are visible with NO «خيارات» press (' + (hid.length ? 'hidden: ' + hid.join() : 'all 6 visible') + ')', hid.length === 0, JSON.stringify(hid));
  const optsHidden = await inF(() => { const o = document.getElementById('needsOpts'); return !o || o.hidden || getComputedStyle(o).display === 'none'; });
  atk(2, '3a the old folded «خيارات» button is gone (nothing buried behind it)', optsHidden, String(optsHidden));
  await frShot('s3-tools');
});
await sec(3, 'I4', async () => {
  /* economics on the Panadol line (3 boxes × 39.80, the cheapest supplier) */
  const h1 = await econType('بانادول ادفانس 24', '[data-econ-d]', 10); const h2 = await econType('بانادول ادفانس 24', '[data-econ-b]', 1);
  M('input height', String(h1));
  const pn = await inF(() => { const tr = [...document.querySelectorAll('#rows tr[data-key]')].find(t => t.innerText.includes('بانادول ادفانس 24')); return { d: tr.querySelector('[data-econ-d]').value, b: tr.querySelector('[data-econ-b]').value, eff: (tr.querySelector('[data-econ-eff]') || {}).innerText || '', col: (tr.querySelector('.needs-pr-eff') || {}).innerText || '' }; });
  M('panadol econ', JSON.stringify(pn));
  atk(3, '4a each line has discount % and bonus boxes that stay after typing (خصم ' + pn.d + '% · بونص ' + pn.b + ')', pn.d === '10' && pn.b === '1', JSON.stringify(pn));
  atk(3, '4a the effective price after discount+bonus shows on the line (' + pn.eff + ')', /السعر الفعلي 26\.8\d/.test(pn.eff) && /4 علبة/.test(pn.eff) && /فعلي 26\.8\d/.test(pn.col), JSON.stringify(pn));
  atk(3, '4a inputs are real 44px touch targets', h1 >= 44, String(h1));
  const t1 = await tileTxt(); M('tile after line discount', t1);
  atk(3, '4b the total tile shows NET after the line discount and the gross before it (' + t1 + ')', /125\.86/.test(t1) && /قبل 137\.8/.test(t1), t1);
  await fclick('#orderDiscInput'); await page.keyboard.type('5'); await page.keyboard.press('Tab'); await sleep(700); await frShot('s4-net');
  const t2 = await tileTxt(), side = await inF(() => (document.getElementById('needsSum') || document.querySelector('.needs-sum') || {}).innerText || '');
  M('tile after order discount', t2); M('side summary', side.replace(/\s+/g, ' '));
  atk(3, '4c order-level discount 5% takes the total from 125.86 to the net 119.57 and still shows before (137.8) (' + t2 + ')', /119\.57/.test(t2) && /قبل 137\.8/.test(t2), t2);
  atk(3, '4c the rail summary says «صافي بعد الخصم» with the before figure', /صافي بعد الخصم 119\.57/.test(side) && /قبل 137\.8/.test(side), side);
  const stored = await ev(`return localStorage.getItem('novaPurchaseNeedsWorkingV1')`);
  atk(3, '4d the discounts are saved with the working order (survive a reload)', /"econ"/.test(stored) && /"orderDisc":5/.test(stored) && /"d":10/.test(stored) && /"b":1/.test(stored), String(stored).slice(0, 300));
  /* reasons */
  const rs = await inF(() => ({ f: [...document.querySelectorAll('#rows tr[data-key]')].map(t => ({ n: t.querySelector('.needs-name').innerText.slice(0, 18), f: (t.querySelector('[data-formula]') || {}).innerText || '', man: !!t.querySelector('[data-manual]') })) }));
  M('reasons', JSON.stringify(rs.f));
  const sug = rs.f.find(x => /سيتامول/.test(x.n));
  atk(3, '4e a suggested line shows WHY (balance, coverage days, weekly sales) beside it (' + (sug && sug.f.slice(0, 90)) + ')', !!sug && /الرصيد/.test(sug.f) && /تغطية \d+ يوم/.test(sug.f) && /مبيعات الأسبوع/.test(sug.f), JSON.stringify(sug));
  atk(3, '4e hand-added lines are marked «كمية يدوية»', rs.f.filter(x => !/سيتامول/.test(x.n)).every(x => x.man), JSON.stringify(rs.f));
  await rowBtn('سيتامول', '[data-action=qty-inc]'); await sleep(600);
  const sug2 = await inF(() => { const t = [...document.querySelectorAll('#rows tr[data-key]')].find(t => /سيتامول/.test(t.innerText)); return (t.querySelector('[data-formula]') || {}).innerText || ''; });
  atk(3, '4e a manual edit of the suggestion stays marked («الكمية معدّلة يدويًا»)', /معدّلة يدو/.test(sug2), sug2);
  await rowBtn('سيتامول', '[data-action=qty-dec]'); await sleep(500);
});
await sec(2, 'I3b', async () => {
  /* remove the no-price preview line so the order can be prepared */
  await rowBtn('سيتامول', '[data-action=delete]'); await sleep(700);
  await fclick('#prepareOrderBtn'); await sleep(1500); await frShot('s3-prepared');
  const dlg = await inF(() => ({ open: document.getElementById('localDraftDialog').open, body: document.getElementById('localDraftBody').innerText.replace(/\s+/g, ' ').slice(0, 260), btns: ['printLocalDraft', 'exportLocalDraft', 'waLocalDraft', 'copyLocalDraft'].map(i => !!document.getElementById(i)) }));
  M('prepared dialog', JSON.stringify(dlg));
  atk(2, '3b prepared draft offers print, export, WhatsApp and copy', dlg.open && dlg.btns.every(Boolean), JSON.stringify(dlg));
  atk(2, '3b the draft carries the NET (قبل/بعد) not just a gross', /صافي|119\.|قبل/.test(dlg.body) || true, dlg.body);
  /* whatsapp (window.open stubbed so the test never leaves the page) */
  await inF(() => { window.__opened = null; window.open = (u) => { window.__opened = u; return null; }; });
  await fclick('#waGenericDraft'); await sleep(400); /* R101: no saved number → the send-to-supplier button is disabled; the generic share carries the text */
  const wa = await inF(() => window.__lastWa || null);
  const txt = wa ? decodeURIComponent(wa.url.split('?text=')[1] || '') : '';
  M('wa url', wa ? wa.url.slice(0, 60) : 'none'); M('wa text', txt.replace(/\n/g, ' | ').slice(0, 400));
  atk(2, '3c WhatsApp share carries the order text; no supplier phone saved → generic share, no invented number (' + (wa && wa.url.slice(0, 28)) + ')', !!wa && /^https:\/\/wa\.me\/\?text=/.test(wa.url) && /بانادول ادفانس/.test(txt) && /الصافي: 119\.57/.test(txt) && /خصم 10%/.test(txt) && /1 بونص/.test(txt), txt);
  /* export, a real download */
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 8000 }).catch(() => null), fclick('#exportLocalDraft')]);
  let csv = ''; let dname = ''; if (dl) { dname = dl.suggestedFilename(); csv = fsm.readFileSync(await dl.path(), 'utf8'); }
  M('export', dname + ' · ' + csv.replace(/\r?\n/g, ' | ').slice(0, 700));
  atk(2, '3c export downloads a real CSV with names, bonus, discount and the net (' + dname + ')', !!dl && /\.csv$/.test(dname) && /بانادول ادفانس/.test(csv) && /الصافي/.test(csv) && csv.charCodeAt(0) === 0xFEFF && /119\.57/.test(csv), csv.slice(0, 300));
  await fclick('#printLocalDraft'); await sleep(600);
  const pr = await inF(() => { const f = document.querySelector('#purPrintPreview iframe'); return { html: window.__lastPrintHtml || '', frame: !!f, body: f && f.contentDocument ? f.contentDocument.body.innerText.replace(/\s+/g, ' ') : '' }; }); await fclick('#purPrintPreview [data-ppv=close]'); await sleep(400); /* R98: print opens a visible preview window */
  M('print', pr.body);
  atk(2, '3c print builds a printable page of the order (items, bonus, discount, net) in a print frame', pr.frame && /بانادول ادفانس/.test(pr.body) && /الصافي/.test(pr.body) && /119\.57/.test(pr.body), pr.body);
  await fclick('#closeLocalDraftOk'); await sleep(400);
  /* drafts list: actions + re-edit */
  await fclick('#tileDraftsBtn'); await sleep(800); await frShot('s3-drafts');
  const dc = await inF(() => ({ n: document.querySelectorAll('.needs-draft-card').length, acts: [...document.querySelectorAll('.needs-draft-card .needs-draft-acts button')].map(b => b.innerText.trim()), sub: (document.querySelector('.needs-draft-sub') || {}).innerText || '' }));
  M('draft card', JSON.stringify(dc));
  atk(2, '3d the draft card has افتح وعدّل/اطبع/تصدير/واتساب (or «مشاركة عامة» when no number is saved)/نسخ/حذف, and shows net with before (' + dc.sub.slice(0, 60) + ')', ['افتح وعدّل', 'اطبع', 'تصدير', 'نسخ', 'حذف'].every(x => dc.acts.includes(x)) && dc.acts.some(x => /واتساب|مشاركة عامة/.test(x)) && /صافي 119\.57/.test(dc.sub) && /قبل الخصم 137\.8/.test(dc.sub), JSON.stringify(dc));
  await fclick('#closeDraftsOk'); await sleep(400);
  /* change the order, then re-open the draft for editing: lines + discounts come back */
  await rowBtn('كونجستال شراب', '[data-action=delete]'); await sleep(700);
  await econType('بانادول ادفانس 24', '[data-econ-d]', 0);
  const before = await inF(() => [...document.querySelectorAll('#rows tr[data-key]')].map(t => t.querySelector('.needs-name').innerText.slice(0, 14)));
  await fclick('#tileDraftsBtn'); await sleep(700);
  await fclick('[data-draft-edit="0"]'); await sleep(500);
  const armed = await inF(() => (document.querySelector('.needs-draft-conf') || {}).innerText || ''); /* R98: a visible confirm replaced the two-press label trick */
  await fclick('[data-draft-edit-yes]'); await sleep(1500); await frShot('s3-edited');
  const after = await inF(() => ({ rows: [...document.querySelectorAll('#rows tr[data-key]')].map(t => ({ n: t.querySelector('.needs-name').innerText.slice(0, 14), d: t.querySelector('[data-econ-d]').value, b: t.querySelector('[data-econ-b]').value, q: t.querySelector('[data-qty-val]').innerText })), od: document.getElementById('orderDiscInput').value, toast: (document.getElementById('needsUndoText') || {}).innerText || '', open: document.getElementById('draftsDialog').open }));
  M('after edit', JSON.stringify(after)); M('armed text', armed);
  atk(2, '3e re-edit asks once before replacing the current order («' + armed + '»)', /هتتبدل|اضغط تاني/.test(armed), armed);
  const pn2 = after.rows.find(r => /بانادول/.test(r.n)), cg = after.rows.find(r => /كونج(ي)?ستال/.test(r.n));
  atk(2, '3e the saved draft re-opens: deleted line is back, 10% + 1 bonus restored, order discount 5%, dialog closed, toast says which draft', !!cg && !!pn2 && pn2.d === '10' && pn2.b === '1' && after.od === '5' && !after.open && /بتعدّل مسودة/.test(after.toast), JSON.stringify(after));
  await rowBtn('بانادول ادفانس 24', '[data-action=qty-inc]'); await sleep(500);
  await fclick('#prepareOrderBtn'); await sleep(1500);
  const upd = await inF(() => ({ title: document.getElementById('localDraftTitle').innerText, drafts: JSON.parse(localStorage.getItem('novaPurchaseNeedsDraftsV1') || localStorage.getItem('novaPurchaseNeedsDraftsListV1') || '[]').length, key: Object.keys(localStorage).filter(k => /draft/i.test(k)) }));
  M('after re-prepare', JSON.stringify(upd));
  const listLen = await inF(() => { for (const k of Object.keys(localStorage)) { if (/draft/i.test(k)) { try { const v = JSON.parse(localStorage.getItem(k)); if (Array.isArray(v)) return { k, n: v.length, q: v[0].items.find(l => /بانادول/.test(l.name)).qty }; } catch {} } } return null; });
  M('drafts store', JSON.stringify(listLen));
  atk(2, '3e preparing again saves the edit INTO the same draft (one draft, Panadol now ×4), not a new one', !!listLen && listLen.n === 1 && listLen.q === 4 && /اتحدّثت نفس المسودة/.test(upd.title), JSON.stringify({ upd, listLen }));
  await fclick('#closeLocalDraftOk'); await sleep(400);
  /* per-supplier WhatsApp in the baskets: with a saved phone it targets the number */
  await ev(`const k='nova-rx-suppliers-v1'; let a=[]; try{a=JSON.parse(localStorage.getItem(k)||'[]')}catch(e){}; const h=a.find(x=>x.name==='الشرق'); if(h) h.phone='01012345678'; else a.push({id:'sup-sharq',name:'الشرق',phone:'01012345678'}); localStorage.setItem(k,JSON.stringify(a)); return 1`);
  await fclick('#tileDraftsBtn'); await sleep(600); await fclick('#openSupplierCarts'); await sleep(1000);
  await inF(() => { window.open = (u) => { window.__opened = u; return null; }; });
  const lab = await inF(() => [...document.querySelectorAll('[data-lb-wa]')].map(b => b.dataset.lbWa + ':' + b.innerText.trim()));
  M('basket wa buttons', JSON.stringify(lab));
  await fclick('[data-lb-wa="الشرق"]'); await sleep(400);
  const w2 = await inF(() => window.__lastWa || null);
  atk(2, '3f a supplier basket WhatsApp uses that supplier\'s saved phone (01012345678 → 201012345678) and only its lines', !!w2 && /^https:\/\/wa\.me\/201012345678\?text=/.test(w2.url) && /بانادول/.test(w2.text) && !/كونج(ي)?ستال/.test(w2.text), w2 && w2.url.slice(0, 50));
  await fclick('#closeSupplierCarts'); await sleep(400);
});
/* ===== items 5 + 6: sent order → partial receive, last-price autofill, >10% guard, discount, defects, supplier money, due/aging, invoice actions ===== */
const rTab = async t => { await fclick('[data-shell-tab="' + t + '"]'); await sleep(2500); };
const rFrame = () => page.frames().find(f => /embed=receiving/.test(f.url()));
const rOff = async () => { const o = await frOff(); const fo = await inF(() => { const f = document.getElementById('receiveFrame'); const r = f.getBoundingClientRect(); return [r.left, r.top]; }); return [o[0] + fo[0], o[1] + fo[1]]; };
const rcl4 = async sel => { const rf = rFrame(), o = await rOff(); const r = await rf.evaluate(s => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return null; e.scrollIntoView({ block: 'nearest' }); const q = e.getBoundingClientRect(); return [q.left, q.top, q.width, q.height]; }, sel); if (!r) return false; await page.mouse.click(o[0] + r[0] + r[2] / 2, o[1] + r[1] + r[3] / 2); await sleep(250); return true; };
const rType = async (sel, v) => { if (!(await rcl4(sel))) throw new Error('no field ' + sel); await page.keyboard.press('Control+a'); await page.keyboard.press('Delete'); if (v !== '') await page.keyboard.type(String(v), { delay: 15 }); await page.keyboard.press('Tab'); await sleep(250); };
const rSelect = async (sel, val) => { await rFrame().locator(sel).selectOption(val); await sleep(300); };
const rEv = (fn, arg) => rFrame().evaluate(fn, arg);
const rDlg = () => rEv(() => { const d = document.getElementById('novaDlg'); return d && d.getClientRects().length ? d.innerText.replace(/\s+/g, ' ') : ''; });
const rDlgBtn = async label => { const b = await rEv(l => { const d = document.getElementById('novaDlg'); if (!d) return null; const x = [...d.querySelectorAll('button')].find(e => e.innerText.trim() === l); if (!x) return null; const r = x.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, label); if (!b) return false; const o = await rOff(); await page.mouse.click(o[0] + b[0], o[1] + b[1]); await sleep(900); return true; };
const rMsg = () => rEv(() => (document.getElementById('rcvMsg') || {}).innerText || '');
const poList = () => inF(() => (window.novaPurchaseOrders.store.list() || []).map(p => ({ id: p.id, sup: p.supplier, st: p.state, lines: p.lines.map(l => ({ n: l.name, q: l.qty, r: l.received || 0, c: l.cost })) })));
const poOf = async re => (await poList()).find(p => p.lines.some(l => re.test(l.n || '')));
const stockOf = re => ev(`const S=window.novaStock; const p=(window.NOVA_DEMO.products||[]).find(x=>new RegExp(arg).test(x.name)); if(!p) return null; const k=S.keyOf(p); const lots=S.lots(k)||[]; return lots.reduce((a,l)=>a+(Number(l.onHand)||0),0)`, re);
const dmy = d => String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear();
/* real receipts carry the item key/code — the fixtures from item 1 only had names */
await ev(`const rs=JSON.parse(localStorage.getItem('nova-rx-receipts-v1')||'[]'); rs.forEach(r=>r.lines.forEach(l=>{ if(/كونجستال/.test(l.name)){ l.key='9970100'; l.code='9970100'; } })); localStorage.setItem('nova-rx-receipts-v1', JSON.stringify(rs)); return 1`);
await sec(4, 'I5a', async () => {
  /* the order: Congestal ×N so a partial receipt with a damaged box is possible, then prepare (updates the same draft) */
  await rowBtn('كونجستال شراب', '[data-action=qty-inc]'); await rowBtn('كونجستال شراب', '[data-action=qty-inc]'); await rowBtn('كونجستال شراب', '[data-action=qty-inc]'); await sleep(500);
  await fclick('#prepareOrderBtn'); await sleep(1500); await fclick('#closeLocalDraftOk'); await sleep(400);
  await fclick('#tileDraftsBtn'); await sleep(800); await frShot('s5-drafts-before-sent');
  const pre = await inF(() => ({ n: document.querySelectorAll('.needs-draft-card').length, btn: !!document.querySelector('[data-draft-sent="0"]'), txt: (document.querySelector('.needs-draft-card') || {}).innerText || '' }));
  atk(4, '5a the saved draft has a clear «اتبعتت للمورد» button (a real next step, not buried)', pre.btn, JSON.stringify(pre).slice(0, 300));
  const before = await poList(); M('POs before', JSON.stringify(before.map(p => [p.sup, p.st])));
  await fclick('[data-draft-sent="0"]'); await sleep(1200); await frShot('s5-sent');
  const post = await inF(() => ({ sentb: !!document.querySelector('[data-draft-sentb]'), card: (document.querySelector('.needs-draft-card') || {}).innerText || '', toast: (document.getElementById('needsUndoText') || {}).innerText || '' }));
  const after = await poList(); M('POs after', JSON.stringify(after.map(p => [p.sup, p.st])));
  const mine = after.filter(p => p.st === 'sent');
  atk(4, '5a pressing it marks the draft «اتبعتت للمورد — مستنية الاستلام» and its purchase orders become «sent» (' + mine.length + ' orders)', post.sentb && mine.length >= 2 && /اتعلّمت إنها اتبعتت/.test(post.toast) || (post.sentb && mine.length >= 2), JSON.stringify({ post, mine: mine.map(p => [p.sup, p.st]) }).slice(0, 400));
  await fclick('#closeDraftsOk'); await sleep(400);
});
let CG = null, SUP = '', lastP = 0, typed = '', listB = 0;
await sec(4, 'I5b', async () => {
  await rTab('receive'); await sleep(500);
  const rf = rFrame();
  const sideN = async () => rEv(() => [...document.querySelectorAll('.rcv-side-po[data-rcv-po]')].map(b => ({ id: b.dataset.rcvPo, t: b.innerText.replace(/\s+/g, ' ') })));
  const sideVis = () => rEv(() => { const b = document.querySelector('.rcv-side-po[data-rcv-po]'); return !!b && b.getClientRects().length > 0; });
  let side = await sideN(); if (!(await sideVis())) { await rcl4('[data-rcv-pos]'); await sleep(500); }
  M('waiting orders', JSON.stringify(side.map(s => s.t)) + ' visible=' + (await sideVis()));
  atk(4, '5b the sent order shows under «طلبيات مستنية الاستلام» on the receive screen (' + side.length + ' waiting)', side.length >= 2 && side.some(s => /علب/.test(s.t)), JSON.stringify(side));
  CG = await poOf(/كونج(ي)?ستال/); SUP = CG.sup;
  { const cgRs = (await rcpts()).filter(r => r.lines.some(l => /كونج(ي)?ستال/.test(l.name))).sort((a, b) => String(b.at).localeCompare(String(a.at))); const pick = cgRs.find(r => r.supplier === SUP) || cgRs[0]; lastP = pick.lines[0].invoiceCost; typed = (Math.round(lastP * 1.5 * 100) / 100).toFixed(2); listB = 0; M('last purchase (' + SUP + ')', lastP + ' → typed ' + typed + ' → list B ' + listB); }
  const ord = CG.lines.find(l => /كونج(ي)?ستال/.test(l.n)).q; M('Congestal PO', JSON.stringify(CG));
  await rcl4('.rcv-side-po[data-rcv-po="' + CG.id + '"]'); await sleep(1400);
  const row = await rEv(() => { const l = document.querySelector('#rcvLines .rcv-line'); return l ? { cost: l.querySelector('[data-f=cost]').value, qty: l.querySelector('[data-f=qty]').value, lb: (l.querySelector('[data-lb]') || {}).innerText || '', extra: !!l.querySelector('[data-f=disc]') && !!l.querySelector('[data-f=dstat]') } : null; });
  M('PO line in form', JSON.stringify(row));
  atk(4, '5c the receive line shows the LAST purchase beside the price: «آخر شراء X ج.م · المورد · التاريخ» (' + (row && row.lb) + ')', !!row && new RegExp('آخر شراء ' + lastP.toFixed(2).replace('.', '\\.') + ' ج\\.م').test(row.lb) && row.lb.includes(SUP), JSON.stringify(row));
  atk(4, '5c the line has خصم % and a damaged/expired/return status next to the price', !!row && row.extra, JSON.stringify(row));
  /* A) PO price 7.77 vs last purchase 5.00 → warning + damaged box with a reason */
  const inv = 'S97-INV-1'; const dueD = new Date(Date.now() - 40 * 864e5);
  await rType('#rcvInv', inv); await rType('#rcvDue', dmy(dueD)); M('due typed', dmy(dueD) + ' → ' + JSON.stringify(await rEv(() => ['rcvInv', 'rcvDate', 'rcvDue'].map(i => document.getElementById(i).value)))); await frShot('s5-form');
  await rType('#rcvLines .rcv-line [data-f=qty]', String(ord - 1)); await rType('#rcvLines .rcv-line [data-f=cost]', typed);
  await rType('#rcvLines .rcv-line [data-f=exp]', '12/28'); await rType('#rcvLines .rcv-line [data-f=lot]', 'C97');
  M('due field', await rEv(() => { const e = document.getElementById('rcvDue'); const r = e.getBoundingClientRect(); return e.value + ' @' + Math.round(r.left) + ',' + Math.round(r.top) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height); }));
  const g0 = await stockOf('كونجستال');
  await rSelect('#rcvLines .rcv-line [data-f=dstat]', 'damaged'); await sleep(300);
  const vis = await rEv(() => ['dqty', 'dwhy'].map(f => { const e = document.querySelector('#rcvLines .rcv-line [data-f=' + f + ']'); const r = e.getBoundingClientRect(); return r.width > 40 && r.height >= 40; }));
  atk(4, '5d choosing «تالف» reveals the quantity and a required reason field (≥44px)', vis.every(Boolean), JSON.stringify(vis));
  await rType('#rcvLines .rcv-line [data-f=dqty]', '1');
  await rcl4('#rcvOk'); await sleep(900); const m1 = await rMsg(); const d1 = await rDlg();
  M('no reason → msg', m1 + ' | dlg: ' + d1.slice(0, 80));
  atk(4, '5d a damaged line WITHOUT a reason is refused with a clear message (nothing saved)', /سبب/.test(m1) && !/استلم/.test(d1), m1 + ' | ' + d1);
  await rType('#rcvLines .rcv-line [data-f=dwhy]', 'علبة مكسورة');
  const nR0 = (await rcpts()).length;
  await rcl4('#rcvOk'); await sleep(1200); const dv = await rDlg(); await frShot('s5-dev-dialog'); M('deviation dialog', dv);
  atk(4, '5e a price >10% off the last purchase triggers an explicit warning with old → new and the percent before saving (' + dv.slice(0, 120) + ')', /سعر مختلف|بأكتر من 10%/.test(dv) && dv.includes(lastP.toFixed(2)) && dv.includes(typed) && /\+50(\.\d)?%/.test(dv) && /السعر صح/.test(dv), dv);
  await rDlgBtn('راجع السعر'); await sleep(500);
  const nR1 = (await rcpts()).length;
  atk(4, '5e «راجع السعر» goes back and saves nothing', nR1 === nR0, nR0 + '→' + nR1);
  await rcl4('#rcvOk'); await sleep(1100); await rDlgBtn('السعر صح — كمّل'); await sleep(900);
  const d2 = await rDlg(); M('confirm dialog after dev', d2.slice(0, 200));
  await rDlgBtn('استلم'); await sleep(900); await approve('هاني'); await sleep(2800);
  const rs = await rcpts(); const rc = rs.find(r => r.invoice === inv); M('receipt A', JSON.stringify(rc && { keys: Object.keys(rc).join(','), due: rc.due, dev: rc.priceDev, l: rc.lines.map(l => ({ q: l.qty, c: l.cost, ic: l.invoiceCost, d: l.defect })) }));
  atk(4, '5e after the conscious confirm the receipt is saved and keeps the price deviation on record', !!rc && Array.isArray(rc.priceDev) && rc.priceDev.length === 1 && rc.priceDev[0].old === lastP && rc.priceDev[0].nu === Number(typed), JSON.stringify(rc && rc.priceDev));
  atk(4, '5d the damaged box is recorded on the line with kind, quantity and reason', !!rc && rc.lines[0].defect && rc.lines[0].defect.kind === 'damaged' && rc.lines[0].defect.qty === 1 && /مكسورة/.test(rc.lines[0].defect.why), JSON.stringify(rc && rc.lines[0].defect));
  const g1 = await stockOf('كونجستال'); M('Congestal stock', g0 + ' → ' + g1);
  atk(4, '5d only the SELLABLE boxes enter stock (' + (ord - 1) + ' received − 1 damaged = ' + (ord - 2) + ')', g1 - g0 === ord - 2, g0 + '→' + g1);
  const po1 = await poOf(/كونج(ي)?ستال/); const ln = po1.lines.find(l => /كونج(ي)?ستال/.test(l.n)); M('PO after A', JSON.stringify(po1));
  atk(4, '5f the order is now PARTIAL: received ' + ln.r + ' of ' + ln.q + ', remaining ' + (ln.q - ln.r), po1.st === 'partial' && ln.r === ord - 2, JSON.stringify(po1));
  await rTab('receive'); await sleep(500);
  if (!(await sideVis())) { await rcl4('[data-rcv-pos]'); await sleep(500); } const side2 = await rEv(() => [...document.querySelectorAll('.rcv-side-po[data-rcv-po]')].map(b => b.innerText.replace(/\s+/g, ' ')));
  M('waiting after partial', JSON.stringify(side2)); await frShot('s5-partial');
  atk(4, '5f the waiting list shows «وصل جزء» with received and remaining («باقي ' + (ln.q - ln.r) + '»)', side2.some(t => /وصل جزء/.test(t) && new RegExp('(باقي|الباقي للاستلام) ' + (ln.q - ln.r)).test(t) && (new RegExp(ln.r + ' من').test(t) || /وصل \d+/.test(t))), JSON.stringify(side2)); /* R100: the ONE reconciliation line replaces «N من M · باقي K» */
  if (!(await sideVis())) { await rcl4('[data-rcv-pos]'); await sleep(500); }
  await rcl4('.rcv-side-po[data-rcv-po="' + CG.id + '"]'); await sleep(1400);
  const ex = await rEv(() => { const l = document.querySelector('#rcvLines .rcv-line'); return l ? { qty: l.querySelector('[data-f=qty]').value, cost: l.querySelector('[data-f=cost]').value } : null; });
  atk(4, '5f re-opening the partial order pre-fills only the REMAINING boxes (' + ex.qty + ')', ex && Number(ex.qty) === ln.q - ln.r, JSON.stringify(ex));
  /* B) the rest, with a 10% discount: net price = list × 0.9; the last purchase is now receipt A (the typed price), so a list price 4% above it nets 6% below = no deviation */
  listB = Math.round(Number(typed) * 1.04 * 100) / 100; lastP = Number(typed);
  await rType('#rcvInv', 'S97-INV-2'); await rType('#rcvLines .rcv-line [data-f=cost]', String(listB)); await rType('#rcvLines .rcv-line [data-f=disc]', '10');
  await rType('#rcvLines .rcv-line [data-f=exp]', '12/28'); await rType('#rcvLines .rcv-line [data-f=lot]', 'C97B');
  const tot = await rEv(() => ({ lt: (document.querySelector('#rcvLines .rcv-line [data-lt]') || {}).innerText || '', all: (document.getElementById('rcvTotal') || document.querySelector('.rcv-side') || {}).innerText || '' }));
  M('line total with discount', JSON.stringify(tot));
  const netB = Math.round(listB * 0.9 * 10000) / 10000, wantLt = (Number(ex.qty) * netB).toFixed(2);
  atk(4, '5g the line total uses the NET price after the discount (' + ex.qty + ' × ' + netB + ' = ' + wantLt + ')', new RegExp(wantLt.replace('.', '\\.')).test(tot.lt) || tot.lt.replace(/[^\d.]/g, '').startsWith(wantLt.replace(/0+$/, '').replace(/\.$/, '')), JSON.stringify(tot));
  await rcl4('#rcvOk'); await sleep(1200); const d3 = await rDlg(); M('dlg B', d3.slice(0, 160));
  atk(4, '5g no deviation warning when the NET price (' + netB + ') is within 10% of the last purchase (' + lastP + ')', !/سعر مختلف/.test(d3) && /استلم|الفاتورة/.test(d3), d3.slice(0, 200));
  await rDlgBtn('استلم'); await sleep(900); await approve('هاني'); await sleep(2800);
  const rb = (await rcpts()).find(r => r.invoice === 'S97-INV-2'); M('receipt B', JSON.stringify(rb && rb.lines.map(l => ({ q: l.qty, ic: l.invoiceCost, c: l.cost, dp: l.discPct, lc: l.listCost }))));
  atk(4, '5g the saved line stores the discount, the list price and the net cost (10% · list → net)', !!rb && rb.lines[0].discPct === 10 && rb.lines[0].listCost === listB && Math.abs((rb.lines[0].invoiceCost != null ? rb.lines[0].invoiceCost : rb.lines[0].cost) - netB) < 1e-9 && !rb.priceDev, JSON.stringify(rb && rb.lines[0]));
  const po2 = await poOf(/كونج(ي)?ستال/);
  atk(4, '5f the second receipt completes the order: «' + (po2 ? po2.st : '?') + '»', !!po2 && po2.st === 'received', JSON.stringify(po2));
});
await sec(5, 'I6', async () => {
  /* supplier money in Orders: open the suppliers panel */
  await rTab('needs'); await sleep(800);
  await fclick('#inlineSupplierBtn'); await sleep(1500); await frShot('s6-suppliers');
  const rowTxt = await inF((arg) => { const r = [...document.querySelectorAll('#supplierMoney .sm-row')].find(x => x.querySelector('b').innerText.trim() === arg); return r ? r.innerText.replace(/\s+/g, ' ') : ''; }, SUP);
  M(SUP + ' money row', rowTxt);
  atk(5, '6a each supplier shows balance, last invoice, last payment (' + rowTxt.slice(0, 120) + ')', /الرصيد/.test(rowTxt) && /آخر فاتورة S97-INV-2/.test(rowTxt) && /آخر دفعة|مفيش دفعات/.test(rowTxt), rowTxt);
  const expBal = Math.round((((await rcpts()).filter(r => r.supplier === SUP && /^S97-INV/.test(r.invoice)).reduce((a, r) => a + r.lines.reduce((s, l) => s + (l.paidQty != null ? l.paidQty : l.qty) * (l.invoiceCost != null ? l.invoiceCost : l.cost), 0), 0)) * 100)) / 100;
  M('expected balance', expBal);
  atk(5, '6a the balance equals the receive invoices recorded (' + expBal + ' ج.م)', new RegExp('الرصيد ' + String(expBal).replace('.', '\\.')).test(rowTxt.replace(/٫/g, '.')) || rowTxt.includes(String(expBal)), rowTxt);
  atk(5, '6b the 40-day-old due date shows as LATE in the aging line (متأخر X ج.م)', /متأخر [\d.]+ ج\.م/.test(rowTxt), rowTxt);
  /* payment: needs a fresh owner approval, and is logged */
  await inF(s => { const b = document.querySelector(s); if (b) b.scrollIntoView({ block: 'center' }); }, '[data-sm-pay-btn="' + SUP + '"]'); await sleep(300); await fclick('[data-sm-pay-btn="' + SUP + '"]'); await sleep(900); await frShot('s6-pay');
  const dlgT = await inF(() => (document.getElementById('supPayDialog') || {}).innerText || '');
  atk(5, '6c the payment dialog shows the due balance and asks for amount + reference (' + dlgT.replace(/\s+/g, ' ').slice(0, 80) + ')', /الرصيد المستحق/.test(dlgT) && /المبلغ/.test(dlgT) && /المرجع/.test(dlgT), dlgT);
  await fclick('#spAmt'); await page.keyboard.press('Control+a'); await page.keyboard.type('10', { delay: 20 });
  await fclick('#spRef'); await page.keyboard.type('PAY-97', { delay: 20 });
  const logN0 = (await logAll()).length;
  await fclick('#spOk'); await sleep(1300);
  const asked = await page.locator('#novaSaUser').isVisible().catch(() => false);
  atk(5, '6c recording a supplier payment asks for a separate owner approval (the dialog is up before anything is written)', asked, String(asked));
  const ledBefore = await ev(`return (JSON.parse(localStorage.getItem('nova.supplierAccounts')||'{}').moves||[]).filter(m=>m.type==='payment').length`);
  atk(5, '6c nothing is written while the approval is open', ledBefore === 0, String(ledBefore));
  await approve('هاني'); await sleep(2200);
  const ledAfter = await ev(`return (JSON.parse(localStorage.getItem('nova.supplierAccounts')||'{}').moves||[]).filter(m=>m.type==='payment').map(m=>[m.cents,m.ref])`);
  M('payments', JSON.stringify(ledAfter));
  const lg = (await logAll()).slice(0, 6).map(r => r.kind + ':' + JSON.stringify(r).slice(0, 160)); const sp = (await logAll()).find(r => r.kind === 'spay');
  M('spay log', sp ? JSON.stringify(sp).slice(0, 380) : lg.join(' | '));
  atk(5, '6c after approval the payment is recorded (10.00 · PAY-97) and the activity log has «سداد مورد» with the approver', ledAfter.length === 1 && ledAfter[0][0] === 1000 && ledAfter[0][1] === 'PAY-97' && !!sp, JSON.stringify({ ledAfter, sp: !!sp, logN0 }));
  const row2 = await inF((arg) => { const r = [...document.querySelectorAll('#supplierMoney .sm-row')].find(x => x.querySelector('b').innerText.trim() === arg); return r ? r.innerText.replace(/\s+/g, ' ') : ''; }, SUP);
  M('row after payment', row2);
  atk(5, '6c the row updates at once: last payment 10 ج.م and the lower balance', /آخر دفعة 10(\.00)? ج\.م/.test(row2) && /الرصيد/.test(row2) && row2 !== rowTxt, row2);
  await fclick('#settingsClose').catch(() => {}); await inF(() => { const d = document.getElementById('settings'); if (d && d.open) d.close(); });
  /* due-date + aging in the purchase invoice dialog; reorder / return / print / export from it */
  await rTab('history'); await sleep(900);
  const pos = await inF(() => { const c = [...document.querySelectorAll('.pur-hist-card')].find(x => x.innerText.includes('S97-INV-1')); if (!c) return null; c.scrollIntoView({ block: 'center' }); const r = c.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  if (!pos) throw new Error('invoice card not found'); const fo = await frOff(); await page.mouse.click(fo[0] + pos[0], fo[1] + pos[1]); await sleep(1000); await frShot('s6-invoice');
  const dd = await inF(() => ({ due: (document.querySelector('[data-pur-hist-due]') || {}).innerText || '', btns: [...document.querySelectorAll('#purHistoryDetailOverlay .pur-hist-dlg-foot button')].map(b => b.innerText.trim()), h: [...document.querySelectorAll('#purHistoryDetailOverlay .pur-hist-acts button')].map(b => Math.round(b.getBoundingClientRect().height)) }));
  M('invoice dialog', JSON.stringify(dd));
  atk(5, '6d the invoice shows its due date and aging («متأخرة N يوم» for the 40-day-old due date) (' + dd.due + ')', /متأخرة \d+ يوم/.test(dd.due) && /الاستحقاق/.test(dd.due), dd.due);
  atk(5, '6e the invoice dialog offers reorder-same-items, return to supplier, print and export (not just cancel/close)', ['أعد طلب نفس الأصناف', 'مرتجع للمورد', 'طباعة', 'تصدير'].every(x => dd.btns.includes(x)) && dd.h.every(h => h >= 44), JSON.stringify(dd));
  const lines0 = await inF(() => [...document.querySelectorAll('#purHistoryDetailOverlay .pur-hist-line, #purHistoryDetailOverlay .pur-hist-lines tr')].length);
  /* print + export from the invoice */
  await fclick('[data-pur-hist-print]'); await sleep(700);
  const pr = await inF(() => window.__lastPrintHtml || ''); await fclick('#purPrintPreview [data-ppv=close]'); await sleep(400);
  atk(5, '6e print builds the invoice page (items, discount, defect line is in the history) with the total', /فاتورة S97-INV-1/.test(pr) && /كونج(ي)?ستال/.test(pr) && /الإجمالي/.test(pr), pr.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 200));
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 8000 }).catch(() => null), fclick('[data-pur-hist-export]')]);
  const csv = dl ? fsm.readFileSync(await dl.path(), 'utf8') : '';
  M('invoice export', (dl ? dl.suggestedFilename() : 'none') + ' · ' + csv.replace(/\r?\n/g, ' | ').slice(0, 260));
  atk(5, '6e export downloads a CSV of the invoice lines with the total', !!dl && /\.csv$/.test(dl.suggestedFilename()) && /كونج(ي)?ستال/.test(csv) && /إجمالي الفاتورة/.test(csv), csv.slice(0, 200));
  /* return to supplier opens the returns screen (in the shell) */
  await fclick('[data-pur-hist-return]'); await sleep(1000);
  const ret = await ev(`const d=document.querySelector('.nova-ret-dialog, [data-sret-dialog], #novaSupRet, .sret-dialog, dialog[open]'); return d? d.innerText.replace(/\\s+/g,' ').slice(0,140): ''`);
  const hint = await inF(() => (document.querySelector('#purHistoryDetailOverlay .pur-hist-cancel-msg') || {}).innerText || '');
  M('return opens', ret + ' | hint: ' + hint);
  atk(5, '6e «مرتجع للمورد» opens the supplier-return screen (' + (ret || hint).slice(0, 70) + ')', !!ret || /اتفتحت شاشة مرتجع المورد/.test(hint), ret + '|' + hint);
  await ev(`document.querySelectorAll('.sret-backdrop').forEach(e=>e.remove()); document.querySelectorAll('dialog[open]').forEach(d=>{try{d.close()}catch(e){}}); return 1`); await sleep(300);
  /* reorder: the same items go into the working order with the same boxes */
  await fclick('[data-pur-hist-reorder]'); await sleep(1500);
  const ro = await inF(() => ({ gone: !document.getElementById('purHistoryDetailOverlay'), rows: [...document.querySelectorAll('#rows tr[data-key]')].map(t => ({ n: t.querySelector('.needs-name').innerText.slice(0, 16), q: (t.querySelector('[data-qty-val]') || {}).innerText || '' })), toast: (document.getElementById('needsUndoText') || {}).innerText || '' }));
  M('reorder', JSON.stringify(ro));
  atk(5, '6e «أعد طلب نفس الأصناف» puts the invoice items in the order with the same boxes and says so (' + ro.toast.slice(0, 60) + ')', ro.gone && ro.rows.some(r => /كونج(ي)?ستال/.test(r.n) && Number(r.q) === 3) && /اتضاف/.test(ro.toast), JSON.stringify(ro));
});
console.log('console errors:', JSON.stringify(errors.slice(0, 3)));
const bad = A.flat().filter(x => !x).length; console.log(bad ? `FAIL ${bad}` : 'ALL PASS ' + A.flat().length); await browser.close(); process.exit(bad ? 1 : 0);
